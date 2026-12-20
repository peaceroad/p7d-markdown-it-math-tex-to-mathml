import { createRequire } from 'node:module'
import path from 'node:path'
import { mathjax } from '@mathjax/src/mjs/mathjax.js'
import { source } from '@mathjax/src/components/mjs/source.js'
import createMathTexToMathML from './script/math-tex-to-mathml-core.js'

const PRELOAD_EXCLUDED_TEX_PACKAGES = new Set(['bussproofs', 'bboldx'])
const DEFAULT_INACTIVE_TEX_PACKAGES = new Set(['fontsizev3'])

const texExtensionNames = Object.keys(source)
  .filter((name) => name.startsWith('[tex]/'))
  .map((name) => name.substring(6))
  .filter((name) => !PRELOAD_EXCLUDED_TEX_PACKAGES.has(name))

const texPackages = ['base', ...texExtensionNames.filter((name) => !DEFAULT_INACTIVE_TEX_PACKAGES.has(name))]

// Load TeX extensions once so md.render() can stay synchronous.
await Promise.all(texExtensionNames.map(
  (name) => import(`@mathjax/src/components/mjs/input/tex/extensions/${name}/${name}.js`)
))

const nodeRequire = createRequire(import.meta.url)
let mathjaxRequire
let mathjaxCjsRoot
let syncSvgMathJaxPrepared = false

const resolveMathjaxRequire = () => {
  if (mathjaxRequire !== undefined) return mathjaxRequire
  try {
    const mathjaxPkg = nodeRequire.resolve('@mathjax/src/package.json')
    mathjaxRequire = createRequire(mathjaxPkg)
  } catch {
    mathjaxRequire = null
  }
  return mathjaxRequire
}

const isModuleNotFound = (error, modulePath) => {
  const code = error?.code
  if (code !== 'MODULE_NOT_FOUND' && code !== 'ERR_MODULE_NOT_FOUND') return false
  const message = error.message ?? ''
  return (
    message.includes(modulePath)
    || message.includes('Cannot find module')
    || message.includes('Cannot find package')
  )
}

const resolveFromNodeOrMathJax = (modulePath) => {
  try {
    return nodeRequire(modulePath)
  } catch (error) {
    if (!isModuleNotFound(error, modulePath)) {
      throw error
    }
    const fallback = resolveMathjaxRequire()
    if (!fallback) {
      throw error
    }
    return fallback(modulePath)
  }
}

const resolveMathjaxCjsRoot = () => {
  if (mathjaxCjsRoot !== undefined) return mathjaxCjsRoot
  try {
    const mathjaxCjsPath = nodeRequire.resolve('@mathjax/src/cjs/mathjax.js')
    mathjaxCjsRoot = path.dirname(mathjaxCjsPath)
  } catch (error) {
    if (!isModuleNotFound(error, '@mathjax/src/cjs/mathjax.js')) {
      throw error
    }
    mathjaxCjsRoot = null
  }
  return mathjaxCjsRoot
}

const createSynchronousSvgLoader = (existingLoaders) => (modulePath) => {
  for (const load of existingLoaders) {
    try {
      return load(modulePath)
    } catch (error) {
      if (!isModuleNotFound(error, modulePath)) {
        throw error
      }
    }
  }

  if (typeof modulePath === 'string' && modulePath.startsWith('.')) {
    const root = resolveMathjaxCjsRoot()
    if (!root) {
      throw new Error(`MathJax CJS root could not be resolved for ${modulePath}`)
    }
    return nodeRequire(path.resolve(root, modulePath))
  }

  return resolveFromNodeOrMathJax(modulePath)
}

const setupSynchronousSvgMathJax = () => {
  if (syncSvgMathJaxPrepared) return

  let mathjaxCjs
  try {
    mathjaxCjs = resolveFromNodeOrMathJax('@mathjax/src/cjs/mathjax.js')?.mathjax
  } catch (error) {
    if (!isModuleNotFound(error, '@mathjax/src/cjs/mathjax.js')) throw error
  }

  // Validate both bridges before changing either one.
  const owners = { MJS: mathjax, CJS: mathjaxCjs }
  const loaders = new Set()
  for (const [name, owner] of Object.entries(owners)) {
    if (typeof owner?.asyncLoad !== 'function') continue
    if (owner.asyncIsSynchronous !== true) {
      throw new Error(
        `Synchronous SVG output requires a synchronous MathJax asyncLoad bridge, `
        + `but MathJax ${name} already has a non-synchronous asyncLoad configured. `
        + `Use a dedicated process or configure a synchronous loader before enabling SVG output.`
      )
    }
    loaders.add(owner.asyncLoad)
  }

  const load = createSynchronousSvgLoader(loaders)
  for (const owner of Object.values(owners)) {
    if (!owner) continue
    owner.asyncLoad = load
    owner.asyncIsSynchronous = true
  }
  syncSvgMathJaxPrepared = true
}

const SVG_FONT_EXPORTS = {
  newcm: 'MathJaxNewcmFont',
  stix2: 'MathJaxStix2Font',
  pagella: 'MathJaxPagellaFont',
  termes: 'MathJaxTermesFont',
}

const resolveSvgFont = (value) => {
  const instance = value && typeof value === 'object' ? value : null
  let Font = instance ? instance.constructor : value
  let name
  if (!value || typeof value === 'string') {
    name = (value || 'newcm').trim().toLowerCase()
      .replace(/^(?:@mathjax\/)?(?:mathjax-)?/, '').replace(/-font$/, '')
    if (!Object.hasOwn(SVG_FONT_EXPORTS, name)) throw new Error(`Unknown SVG font name: ${value}`)
  } else {
    name = Object.keys(SVG_FONT_EXPORTS).find(key => SVG_FONT_EXPORTS[key] === Font?.name)
    if (instance && !name) return instance
  }
  if (name) {
    const modulePath = `@mathjax/mathjax-${name}-font/js/svg.js`
    const exportName = SVG_FONT_EXPORTS[name]
    Font = resolveFromNodeOrMathJax(modulePath)?.[exportName]
    if (!Font) throw new Error(`SVG font export '${exportName}' was not found in ${modulePath}`)
  }
  if (typeof Font?.prototype?.loadDynamicFileSync !== 'function') return value

  return class extends Font {
    constructor(options) {
      if (!instance) {
        super(options)
        return
      }
      // Preserve configured glyphs without replacing the caller's loader.
      const font = Object.create(instance)
      font.loadDynamicFileSync = new.target.prototype.loadDynamicFileSync
      return font
    }

    // MathJax shares the file promise, but installs glyphs on one font at a
    // time. An MJS instance must use the range registered by the CJS loader.
    loadDynamicFileSync(dynamic) {
      if (instance && name && !dynamic.extension) dynamic = Font.dynamicFiles[dynamic.file] ?? dynamic
      if (!dynamic.promise) super.loadDynamicFileSync(dynamic)
      else if (!dynamic.failed) dynamic.setup(this)
      if (dynamic.failed) throw new Error(`Could not load SVG font file '${dynamic.file}'`)
    }
  }
}

export default createMathTexToMathML({
  texPackages,
  resolveSvgFont,
  prepareSynchronousSvg: setupSynchronousSvgMathJax,
})
