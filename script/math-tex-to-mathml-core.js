import { TeX } from '@mathjax/src/mjs/input/tex.js'
import { HTMLDocument } from '@mathjax/src/mjs/handlers/html/HTMLDocument.js'
import { liteAdaptor } from '@mathjax/src/mjs/adaptors/liteAdaptor.js'
import { STATE } from '@mathjax/src/mjs/core/MathItem.js'
import { SerializedMmlVisitor } from '@mathjax/src/mjs/core/MmlTree/SerializedMmlVisitor.js'

import { SVG } from '@mathjax/src/mjs/output/svg.js'

const MATHJAX_DATA_NAME = 'data-(?:latex(?:-item)?|mjx-[a-z0-9_-]+|semantic-[a-z0-9_-]+|break-align|mml-node|c|cramped|speech-node)'
const MATHJAX_DATA_NAME_RE = new RegExp('^' + MATHJAX_DATA_NAME + '$', 'i')
const STRIP_SVG_DATA_RE = new RegExp('\\s' + MATHJAX_DATA_NAME + '="[^"]*"', 'gi')
const MATHML_ESCAPE_RE = /[&<>"\u0080-\uFFFF]/
const DOLLAR_CHAR_CODE = 0x24
const BACKSLASH_CHAR_CODE = 0x5C
const PERIOD_CHAR_CODE = 0x2E
const COMMA_CHAR_CODE = 0x2C
const COLON_CHAR_CODE = 0x3A
const MDIT_INSTALL_STATE = Symbol('math-tex-to-mathml.installState')
const NO_INLINE_CLOSE = Symbol('math-tex-to-mathml.noInlineClose')
const BASE_TEX_PACKAGE = 'base'
const PRIME_MO_CONTENT = new Set([
  '\u2032', // U+2032 PRIME
  '\u2033', // U+2033 DOUBLE PRIME
  '\u2034', // U+2034 TRIPLE PRIME
  '\u2057', // U+2057 QUADRUPLE PRIME
])
const DEFAULT_PRIME_CLASS = 'math-layout-prime'
const DEFAULT_MSUP_BAR_CLASS = 'math-layout-msup-bar'
const DEFAULT_INTEGRAL_CLASS = 'math-layout-integral'
const MATHML_MODE_BROWSER = 'browser'
const MATHML_MODE_MATHJAX = 'mathjax'
const MATHML_REPORT_ENV_KEY = 'mathmlReport'
const SVG_FONT_CACHE_LOCAL = 'local'
const SVG_FONT_CACHE_NONE = 'none'
const SVG_LINEBREAK_LENGTH = /^(?:\d+(?:\.\d*)?|\.\d+)(?:em|ex|px|pt|pc|in|mm|cm|mu|%)$/
const REMOVED_OPTIONS = Object.entries({
  useSvg: "mathjax.output ('svg' or 'mathml')",
  setMathJaxDataAttrs: 'mathjax.setDataAttrs',
  texPackages: 'mathjax.texPackages',
  em: 'mathjax.em',
  ex: 'mathjax.ex',
  containerWidth: 'mathjax.containerWidth',
  compactInlineMathML: 'mathml.inline.compact',
  compactBlockMathML: 'mathml.block.compact',
  mathmlLayoutClass: 'mathml.layoutClass',
  mathmlMode: 'mathml.mode',
  mathmlReport: 'mathml.report',
  svgFont: 'svg.font',
  svgFontCache: 'svg.fontCache',
  svgScale: 'svg.scale',
  svgLinebreaks: 'svg.block.linebreak and svg.inline.linebreak',
  svgFontPath: null,
})

// The Unicode ranges, variant starts, and style fallbacks below are adapted from
// MathJax's official "Convert Mathvariant to Unicode" filter example.
// Source:
//   https://docs.mathjax.org/en/v4.0/advanced/synchronize/filters.html#convert-mathvariant-to-unicode
// MathJax and its documentation are Apache-2.0 licensed; project docs record the
// provenance for this adapted local implementation.
const MATHML_CORE_VARIANT_RANGES = Object.freeze([
  Object.freeze([0x30, 0x39]),
  Object.freeze([0x41, 0x5A]),
  Object.freeze([0x61, 0x7A]),
  Object.freeze([0x391, 0x3A9, Object.freeze({ 0x3F4: 0x3A2, 0x2207: 0x3AA })]),
  Object.freeze([
    0x3B1,
    0x3C9,
    Object.freeze({
      0x2202: 0x3CA,
      0x3F5: 0x3CB,
      0x3D1: 0x3CC,
      0x3F0: 0x3CD,
      0x3D5: 0x3CE,
      0x3F1: 0x3CF,
      0x3D6: 0x3D0,
    }),
  ]),
])

const ITALIC_VARIANT = Object.freeze([0, 0x1D434, 0x1D44E, 0x1D6E2, 0x1D6FC, Object.freeze({ 0x68: 0x210E })])
const SCRIPT_VARIANT = Object.freeze([
  0,
  0x1D49C,
  0x1D4B6,
  0,
  0,
  Object.freeze({
    0x42: 0x212C,
    0x45: 0x2130,
    0x46: 0x2131,
    0x48: 0x210B,
    0x49: 0x2110,
    0x4C: 0x2112,
    0x4D: 0x2133,
    0x52: 0x211B,
    0x65: 0x212F,
    0x67: 0x210A,
    0x6F: 0x2134,
  }),
])

const MATHML_CORE_VARIANTS = Object.freeze({
  bold: Object.freeze([0x1D7CE, 0x1D400, 0x1D41A, 0x1D6A8, 0x1D6C2]),
  italic: ITALIC_VARIANT,
  'bold-italic': Object.freeze([0, 0x1D468, 0x1D482, 0x1D71C, 0x1D736]),
  script: SCRIPT_VARIANT,
  'bold-script': Object.freeze([0, 0x1D4D0, 0x1D4EA, 0, 0]),
  fraktur: Object.freeze([
    0,
    0x1D504,
    0x1D51E,
    0,
    0,
    Object.freeze({
      0x43: 0x212D,
      0x48: 0x210C,
      0x49: 0x2111,
      0x52: 0x211C,
      0x5A: 0x2128,
    }),
  ]),
  'bold-fraktur': Object.freeze([0, 0x1D56C, 0x1D586, 0, 0]),
  'double-struck': Object.freeze([
    0x1D7D8,
    0x1D538,
    0x1D552,
    0,
    0,
    Object.freeze({
      0x43: 0x2102,
      0x48: 0x210D,
      0x4E: 0x2115,
      0x50: 0x2119,
      0x51: 0x211A,
      0x52: 0x211D,
      0x5A: 0x2124,
      0x393: 0x213E,
      0x3A0: 0x213F,
      0x3B3: 0x213D,
      0x3C0: 0x213C,
    }),
  ]),
  'sans-serif': Object.freeze([0x1D7E2, 0x1D5A0, 0x1D5BA, 0, 0]),
  'bold-sans-serif': Object.freeze([0x1D7EC, 0x1D5D4, 0x1D5EE, 0x1D756, 0x1D770]),
  'sans-serif-italic': Object.freeze([0, 0x1D608, 0x1D622, 0, 0]),
  'sans-serif-bold-italic': Object.freeze([0, 0x1D63C, 0x1D656, 0x1D790, 0x1D7AA]),
  monospace: Object.freeze([0x1D7F6, 0x1D670, 0x1D68A, 0, 0]),
  '-tex-calligraphic': Object.freeze([...SCRIPT_VARIANT, '\uFE00']),
  '-tex-bold-calligraphic': Object.freeze([0, 0x1D4D0, 0x1D4EA, 0, 0, null, '\uFE00']),
  '-tex-mathit': ITALIC_VARIANT,
})

const MATHML_CORE_VARIANT_STYLES = Object.freeze({
  bold: 'font-weight: bold',
  italic: 'font-style: italic',
  'bold-italic': 'font-weight: bold; font-style: italic',
  script: 'font-family: cursive',
  'bold-script': 'font-family: cursive; font-weight: bold',
  'sans-serif': 'font-family: sans-serif',
  'bold-sans-serif': 'font-family: sans-serif; font-weight: bold',
  'sans-serif-italic': 'font-family: sans-serif; font-style: italic',
  'sans-serif-bold-italic': 'font-family: sans-serif; font-weight: bold; font-style: italic',
  monospace: 'font-family: monospace',
  '-tex-mathit': 'font-style: italic',
})

const MATHML_CORE_ELEMENTS = new Set([
  'a',
  'annotation',
  'annotation-xml',
  'maction',
  'math',
  'merror',
  'mfrac',
  'mi',
  'mmultiscripts',
  'mn',
  'mo',
  'mover',
  'mpadded',
  'mphantom',
  'mprescripts',
  'mroot',
  'mrow',
  'ms',
  'mspace',
  'msqrt',
  'mstyle',
  'msub',
  'msubsup',
  'msup',
  'mtable',
  'mtd',
  'mtext',
  'mtr',
  'munder',
  'munderover',
  'semantics',
])

const normalizeClassList = (value) => {
  if (typeof value !== 'string') return []
  return value.split(/\s+/).filter(Boolean)
}

const finiteOr = (value, fallback) => Number.isFinite(value) ? value : fallback

const normalizeMathmlMode = (value) => {
  if (value == null || value === '') return MATHML_MODE_BROWSER
  if (value === MATHML_MODE_BROWSER || value === MATHML_MODE_MATHJAX) return value
  throw new Error(`Unsupported mathml.mode: ${value}`)
}

const svgBlockLinebreakWidth = (block) => {
  if (block && typeof block === 'object' && 'width' in block) {
    throw new Error('svg.block.width has been removed. Use svg.block.linebreak.')
  }
  const value = block?.linebreak
  if (value === undefined || value === false) return null
  if (value === true) return '100%'
  if (typeof value === 'string') {
    const width = value.trim()
    const amount = Number.parseFloat(width)
    if (Number.isFinite(amount) && amount > 0 && SVG_LINEBREAK_LENGTH.test(width)) return width
  }
  throw new Error("Unsupported svg.block.linebreak. Use true, false, or a positive length such as '24em' or '80%'.")
}

const normalizeSvgFontCache = (value) => {
  if (value == null || value === '') return SVG_FONT_CACHE_LOCAL
  if (value === SVG_FONT_CACHE_LOCAL || value === SVG_FONT_CACHE_NONE) return value
  if (value === 'global') {
    throw new Error(
      "Unsupported svg.fontCache: global. Each SVG is serialized independently. Use 'local' or 'none'."
    )
  }
  throw new Error(`Unsupported svg.fontCache: ${value}`)
}

const normalizeTexPackageList = (value, fallback = [BASE_TEX_PACKAGE]) => {
  const entries = typeof value === 'string' ? value.split(',') : value
  if (!Array.isArray(entries)) return [...fallback]

  const packages = new Set([BASE_TEX_PACKAGE])
  for (const entry of entries) {
    if (typeof entry !== 'string') continue
    const name = entry.trim()
    if (name) packages.add(name)
  }
  return [...packages]
}

const isWhitespaceCharCode = (charCode) =>
  charCode === 0x20 || charCode === 0x09 || charCode === 0x0A || charCode === 0x0D

const isDigitCharCode = (charCode) => charCode >= 0x30 && charCode <= 0x39

const isEscapedCharacter = (src, pos) => {
  let count = 0
  for (let i = pos - 1; i >= 0 && src.charCodeAt(i) === BACKSLASH_CHAR_CODE; i--) {
    count++
  }
  return (count % 2) === 1
}

const canCloseInlineMathDelimiter = (src, pos, max) => {
  const prev = src.charCodeAt(pos - 1)
  return prev !== DOLLAR_CHAR_CODE
    && !isWhitespaceCharCode(prev)
    && (pos + 1 === max || !isDigitCharCode(src.charCodeAt(pos + 1)))
}

// The opening dollar is at a word boundary and followed by a digit.
const hasCurrencyBoundary = (src, pos, max) => {
  let cursor = pos + 2
  while (cursor < max) {
    const charCode = src.charCodeAt(cursor)
    if (isDigitCharCode(charCode)) {
      cursor++
      continue
    }

    const nextChar = cursor + 1 < max ? src.charCodeAt(cursor + 1) : -1
    if ((charCode === PERIOD_CHAR_CODE || charCode === COMMA_CHAR_CODE) && isDigitCharCode(nextChar)) {
      cursor++
      continue
    }

    break
  }

  const boundaryChar = cursor < max ? src.charCodeAt(cursor) : -1
  return (
    boundaryChar < 0 ||
    isWhitespaceCharCode(boundaryChar) ||
    boundaryChar === PERIOD_CHAR_CODE ||
    boundaryChar === COMMA_CHAR_CODE ||
    boundaryChar === COLON_CHAR_CODE
  )
}

const resolveLayoutClasses = (value, defaultName) => {
  if (value === true) return [defaultName]
  const classes = normalizeClassList(value)
  return classes.length ? classes : null
}

const normalizeMathmlClassMap = (value) => {
  if (!value) return null
  if (typeof value === 'string') {
    const [prime, msupBar, integral] = value.split(',')
    value = { prime, msupBar, integral }
  }
  const prime = resolveLayoutClasses(value === true || value.prime, DEFAULT_PRIME_CLASS)
  const msupBar = resolveLayoutClasses(value === true || value.msupBar, DEFAULT_MSUP_BAR_CLASS)
  const integral = resolveLayoutClasses(value === true || value.integral, DEFAULT_INTEGRAL_CLASS)
  return prime || msupBar || integral ? { prime, msupBar, integral } : null
}

const appendStyleAttribute = (node, styleText) => {
  const attributes = node.attributes
  const current = attributes.get('style') || ''
  if (!current) {
    attributes.set('style', styleText)
    return
  }
  attributes.set('style', `${current.trim().replace(/;$/, '')}; ${styleText}`)
}

const appendClassAttribute = (node, additions) => {
  const attributes = node.attributes
  const current = attributes.get('class') || ''
  if (!current) {
    attributes.set('class', additions.join(' '))
    return
  }
  const existing = new Set(normalizeClassList(current))
  let changed = false
  for (const cls of additions) {
    if (!existing.has(cls)) {
      existing.add(cls)
      changed = true
    }
  }
  if (changed) {
    attributes.set('class', Array.from(existing).join(' '))
  }
}

const applyMathmlLayoutClass = (node, classes) => {
  if (classes.prime && node.kind === 'mo' && PRIME_MO_CONTENT.has(node.getText().trim())) {
    appendClassAttribute(node, classes.prime)
  } else if (classes.msupBar && node.kind === 'msup') {
    const [base, sup] = node.childNodes
    if (base?.kind === 'mo' && sup?.kind === 'mn' && base.getText().trim() === '|') {
      appendClassAttribute(node, classes.msupBar)
    }
  } else if (classes.integral && node.kind === 'msubsup') {
    const base = node.childNodes[0]
    if (base?.kind === 'mo' && base.getText().trim() === '\u222B') {
      appendClassAttribute(node, classes.integral)
    }
  }
}

const convertMathmlVariantText = (text, starts) => {
  const remap = starts[5]
  const modifier = starts[6] || ''
  let converted = ''
  for (const char of text) {
    const codePoint = char.codePointAt(0)
    let mapped = remap?.[codePoint]
    for (let i = 0; !mapped && i < MATHML_CORE_VARIANT_RANGES.length; i++) {
      if (!starts[i]) continue
      const [first, last, exceptions] = MATHML_CORE_VARIANT_RANGES[i]
      if (codePoint < first) break
      const alternate = exceptions?.[codePoint]
      if (alternate || codePoint <= last) mapped = starts[i] + (alternate ?? codePoint) - first
    }
    if (!mapped) return null
    converted += String.fromCodePoint(mapped) + modifier
  }
  return converted
}

const clearMathmlVariantAttributes = (attributes) => {
  attributes.unset('mathvariant')
  clearMathJaxVariantMetadata(attributes)
}

const clearMathJaxVariantMetadata = (attributes) => {
  attributes.unset('data-mjx-variant')
  attributes.unset('data-mjx-mathvariant')
}

const hasSingleCodePoint = (text) =>
  typeof text === 'string'
  && text.length > 0
  && (text.length === 1 || (text.length === 2 && text.codePointAt(0) > 0xFFFF))

const shouldSkipMathmlCoreVariantStyleFallback = (variant, node) =>
  (variant === 'italic' || variant === '-tex-mathit') && node.isKind('mi') && hasSingleCodePoint(node.getText())

const applyMathmlCoreVariantTransform = (node, report) => {
  const { attributes } = node
  const variant = attributes.getExplicit('data-mjx-variant')
    || attributes.getExplicit('data-mjx-mathvariant')
    || attributes.getExplicit('mathvariant')
  if (!variant || variant === 'normal') return

  if (!Object.hasOwn(MATHML_CORE_VARIANTS, variant)) {
    report?.variant('unsupported-mathvariant', node.kind, variant)
    return
  }

  const starts = MATHML_CORE_VARIANTS[variant]
  const textUpdates = []
  let converted = true

  for (const child of node.childNodes) {
    if (child.isKind('text')) {
      const convertedText = convertMathmlVariantText(child.getText(), starts)
      if (convertedText == null) {
        converted = false
        break
      }
      textUpdates.push([child, convertedText])
    }
  }

  if (converted) {
    clearMathmlVariantAttributes(attributes)
    for (const [child, convertedText] of textUpdates) {
      child.setText(convertedText)
    }
    return
  }

  if (shouldSkipMathmlCoreVariantStyleFallback(variant, node)) {
    clearMathmlVariantAttributes(attributes)
    return
  }

  const fallbackStyle = MATHML_CORE_VARIANT_STYLES[variant] || ''
  if (fallbackStyle) {
    clearMathJaxVariantMetadata(attributes)
    appendStyleAttribute(node, fallbackStyle)
    report?.variant('style-fallback-mathvariant', node.kind, variant)
    return
  }

  report?.variant('unconverted-mathvariant', node.kind, variant)
}

// Check the projected MathJax attributes once, before visiting the children.
// Keep variant conversion findings first, even when their parent is non-Core.
class MathmlReport {
  variants
  issues
  mathsize = null

  variant(type, element, value) {
    const key = element + ':' + value
    this.issues?.delete(key)
    this.variants ??= new Map()
    this.variants.set(key, { type, element, value })
  }

  add(key, issue) {
    this.issues ??= new Map()
    this.issues.set(key, issue)
  }

  check(element, attributes) {
    if (!MATHML_CORE_ELEMENTS.has(element)) {
      this.add(element, { type: 'non-core-element', element })
    }
    if (element === 'merror') {
      this.add(element, { type: 'math-error', element })
    }
    // MathJax's explicit attribute list inherits defaults and ancestor values.
    // Only own properties appear in the serialized MathML.
    const variant = Object.hasOwn(attributes, 'mathvariant') && attributes.mathvariant
    if (variant && variant !== 'normal') {
      const key = element + ':' + variant
      if (!this.variants?.has(key)) this.add(key, { type: 'legacy-mathvariant', element, value: variant })
    }
    const size = Object.hasOwn(attributes, 'mathsize') && attributes.mathsize
    if (size) {
      if (this.mathsize) {
        const key = `${element}:${size}:${this.mathsize}`
        this.add(key, { type: 'nested-mathsize', element, value: size, ancestorValue: this.mathsize })
      }
      this.mathsize = size
    }
  }

  appendTo(env, tex, display) {
    if (!this.variants && !this.issues) return
    const report = env?.[MATHML_REPORT_ENV_KEY]
    if (!Array.isArray(report)) return
    const issues = [...(this.variants?.values() ?? []), ...(this.issues?.values() ?? [])]
    report.push({ tex, display, issues })
  }
}

// Transform tokens as MathJax visits them. A visitor belongs to one MarkdownIt
// instance and never holds the caller's env or a previous formula's report.
class MathmlVisitor extends SerializedMmlVisitor {
  getDataAttributes(node) {
    return this.stripData ? {} : super.getDataAttributes(node)
  }

  quoteHTML(value) {
    return MATHML_ESCAPE_RE.test(value) ? super.quoteHTML(value) : value
  }

  getAttributes(node, tag = this.getKind(node)) {
    // With no generated attributes, use the explicit list directly. MathJax
    // still owns default attributes and the mapping of internal variants.
    const direct = this.stripData
      && !Object.hasOwn(this.constructor.defaultAttributes, node.kind)
      && !node.attributes.hasExplicit('mathvariant')
    const attributes = direct ? node.attributes.getAllAttributes() : this.getAttributeList(node)
    this.report?.check(tag, attributes)
    let result = ''
    for (const name of Object.keys(attributes)) {
      if (this.stripData && MATHJAX_DATA_NAME_RE.test(name)) continue
      result += ` ${name}="${this.quoteHTML(String(attributes[name]))}"`
    }
    return result
  }

  visitDefault(node, space) {
    if (this.normalizeVariants && node.isToken) applyMathmlCoreVariantTransform(node, this.report)
    if (this.classes) applyMathmlLayoutClass(node, this.classes)

    const tag = this.getKind(node)
    const ancestorSize = this.report?.mathsize
    const attributes = this.getAttributes(node, tag)
    const multiline = !this.compact && !node.isToken
    let content = this.childNodeMml(node, this.compact ? '' : space + '  ', multiline ? '\n' : '')
    if (this.report) this.report.mathsize = ancestorSize
    // Match SerializedMmlVisitor's treatment of empty and all-blank children.
    if (multiline) content = /\S/.test(content) ? '\n' + content + space : ''
    else if (node.isToken && !/\S/.test(content)) content = ''
    return `${space}<${tag}${attributes}>${content}</${tag}>`
  }

  visitInferredMrowNode(node, space) {
    return this.compact ? this.childNodeMml(node, '', '') : super.visitInferredMrowNode(node, space)
  }
}

const findInlineMathEnd = (state) => {
  const { src, pos: start, posMax: max } = state
  // A link label can temporarily change posMax and the last dollar's eligibility.
  const miss = state[NO_INLINE_CLOSE]
  if (miss && start >= miss.start && max === miss.max && src === miss.src) return -1

  const prev = src.charCodeAt(start - 1)
  const next = src.charCodeAt(start + 1)
  if (prev === DOLLAR_CHAR_CODE || next === DOLLAR_CHAR_CODE) return -1
  if (isWhitespaceCharCode(next) || isDigitCharCode(prev)) return -1
  if (isEscapedCharacter(src, start)) return -1
  const digitLeading = isDigitCharCode(next)
  if (digitLeading && (start === 0 || isWhitespaceCharCode(prev)) && hasCurrencyBoundary(src, start, max)) return -1

  for (let pos = src.indexOf('$', start + 1); pos !== -1 && pos < max; pos = src.indexOf('$', pos + 1)) {
    if (isEscapedCharacter(src, pos)) continue
    if (canCloseInlineMathDelimiter(src, pos, max)) return pos
    if (digitLeading) return -1
  }
  // Only an exhaustive search rules out all subsequent openers in this range.
  state[NO_INLINE_CLOSE] = { src, start, max }
  return -1
}

const browserSvgFont = (value) => {
  if (typeof value === 'string' && value) {
    throw new Error('svg.font name resolution is only available in Node.js. Pass a font class or instance in browser bundles.')
  }
  return value
}

// A global displayOverflow also changes inline SVG containers. Set overflow
// only on the current display formula and let MathJax resolve the width.
const wrapSvgBlock = ({ math }) => {
  if (math.display && !math.root.attributes.hasExplicit('overflow')) {
    math.root.attributes.set('overflow', 'linebreak')
  }
}

const createMathTexToMathML = ({
  texPackages,
  resolveSvgFont = browserSvgFont,
  prepareSynchronousSvg,
} = {}) => {
  const defaultPackages = normalizeTexPackageList(texPackages)
  // Share only MathJax's fixed node handlers. Options and report state are
  // own properties on a separate visitor for each MarkdownIt installation.
  let visitorTemplate

  // Each parser owns its TeX definitions. Reuse the document only within that install.
  const createDocument = (packages, svgOptions) => {
    const adaptor = liteAdaptor()
    const options = { InputJax: new TeX({ packages }) }
    if (svgOptions) {
      prepareSynchronousSvg?.()
      options.OutputJax = new SVG(svgOptions)
    }
    return new HTMLDocument(adaptor.parse('', 'text/html'), adaptor, options)
  }

  const normalizeSvgOptions = (svg) => {
    const svgOptions = {
      fontCache: normalizeSvgFontCache(svg?.fontCache),
      scale: finiteOr(svg?.scale, 1),
      linebreaks: { inline: svg?.inline?.linebreak !== false },
    }
    const width = svgBlockLinebreakWidth(svg?.block)
    if (width) {
      svgOptions.linebreaks.width = width
      svgOptions.preFilters = [wrapSvgBlock]
    }
    const fontData = resolveSvgFont(svg?.font)
    if (fontData) svgOptions.fontData = fontData
    return svgOptions
  }

  const mditMathTexToMathML = (md, options = {}) => {
    if (md[MDIT_INSTALL_STATE]) return
    if (!options || typeof options !== 'object') {
      options = {}
    }
    for (const [name, replacement] of REMOVED_OPTIONS) {
      if (name in options) {
        const hint = replacement ? `Use ${replacement}.` : 'Delete it from the plugin options.'
        throw new Error(`${name} has been removed. ${hint}`)
      }
    }

    const mathjax = options.mathjax ?? {}
    const { output = 'mathml' } = mathjax
    if (output !== 'mathml' && output !== 'svg') {
      throw new Error("Unsupported mathjax.output. Use 'mathml' or 'svg'.")
    }
    const stripMathJaxData = mathjax.setDataAttrs !== true
    const useSvg = output === 'svg'
    const mathml = options.mathml
    const normalizeVariants = normalizeMathmlMode(mathml?.mode) === MATHML_MODE_BROWSER
    const reportEnabled = mathml?.report === true
    const resolvedPackages = normalizeTexPackageList(mathjax.texPackages, defaultPackages)
    const svgOptions = useSvg ? normalizeSvgOptions(options.svg) : null
    const compactInline = !useSvg && mathml?.inline?.compact === true
    const compactBlock = !useSvg && mathml?.block?.compact === true
    const mathmlClassMap = useSvg ? null : normalizeMathmlClassMap(mathml?.layoutClass)
    const metrics = {
      em: finiteOr(mathjax.em, 16),
      ex: finiteOr(mathjax.ex, 8),
      containerWidth: finiteOr(mathjax.containerWidth, 680),
    }
    if (!useSvg) metrics.end = STATE.CONVERT
    const inlineOptions = { ...metrics, display: false }
    const blockOptions = { ...metrics, display: true }

    if (reportEnabled) {
      md.core.ruler.before('block', 'mathml_report_reset', (state) => {
        if (!state.env || typeof state.env !== 'object') {
          state.env = {}
        }
        state.env[MATHML_REPORT_ENV_KEY] = []
      })
    }

    let html
    let visitor
    const convert = (texContent, convertOptions, env) => {
      html ??= createDocument(resolvedPackages, svgOptions)
      try {
        const node = html.convert(texContent, convertOptions)
        if (useSvg) {
          const svg = html.adaptor.outerHTML(node)
          return stripMathJaxData ? svg.replace(STRIP_SVG_DATA_RE, '') : svg
        }
        if (!visitor) {
          visitorTemplate ??= new MathmlVisitor(html.mmlFactory)
          visitor = Object.create(visitorTemplate)
          visitor.stripData = stripMathJaxData
          visitor.normalizeVariants = normalizeVariants
          visitor.classes = mathmlClassMap
        }
        visitor.compact = convertOptions.display ? compactBlock : compactInline
        if (reportEnabled) visitor.report = new MathmlReport()
        const mathML = visitor.visitTree(node)
        if (reportEnabled) visitor.report.appendTo(env, texContent, convertOptions.display)
        return mathML
      } finally {
        if (visitor && reportEnabled) visitor.report = null
        html.clear()
      }
    }

    const pushMathBlockToken = (state, content, start, end) => {
      const markup = convert(content, blockOptions, state.env) + '\n'
      state.line = end
      const token = state.push('html_block', '', 0)
      token.content = markup
      token.map = [start, end]
    }

    md.block.ruler.after('blockquote', 'math_block', (state, startLine, endLine, silent) => {
      const startPos = state.bMarks[startLine] + state.tShift[startLine]
      const endPos = state.eMarks[startLine]
      if (
        endPos - startPos < 2
        || state.src.charCodeAt(startPos) !== DOLLAR_CHAR_CODE
        || state.src.charCodeAt(startPos + 1) !== DOLLAR_CHAR_CODE
        || state.sCount[startLine] - state.blkIndent >= 4
      ) {
        return false
      }
      const firstLine = state.src.slice(startPos, endPos).trimEnd()
      // Only a complete block interrupts a paragraph. Silent probes must
      // neither convert TeX nor advance the block parser.
      if (firstLine === '$$') {
        // A probe from inside a list can also see an opener outside the list.
        const indent = state.sCount[startLine] < state.blkIndent ? 0 : state.blkIndent
        let nextLine = startLine + 1
        while (nextLine < endLine) {
          const nextStartPos = state.bMarks[nextLine] + state.tShift[nextLine]
          const nextEndPos = state.eMarks[nextLine]
          if (nextStartPos < nextEndPos && state.sCount[nextLine] < indent) return false
          if (
            nextEndPos - nextStartPos >= 2
            && state.src.charCodeAt(nextStartPos) === DOLLAR_CHAR_CODE
            && state.src.charCodeAt(nextStartPos + 1) === DOLLAR_CHAR_CODE
            && state.src.slice(nextStartPos, nextEndPos).trim() === '$$'
          ) {
            break
          }
          nextLine++
        }
        if (nextLine >= endLine) return false
        if (silent) return true
        const content = state.getLines(startLine + 1, nextLine, state.tShift[startLine], false)
        pushMathBlockToken(state, content, startLine, nextLine + 1)
        return true
      }

      if (firstLine.length <= 4 || !firstLine.endsWith('$$')) return false
      if (silent) return true
      pushMathBlockToken(state, firstLine.slice(2, -2).trim(), startLine, startLine + 1)
      return true
    }, { alt: ['paragraph', 'reference', 'blockquote', 'list'] })

    md.inline.ruler.before('text', 'math_inline', (state, silent) => {
      const start = state.pos
      const max = state.posMax
      if (state.src.charCodeAt(start) !== DOLLAR_CHAR_CODE || start + 2 >= max) return false
      const end = findInlineMathEnd(state)
      if (end === -1) return false

      if (!silent) {
        const content = state.src.slice(start + 1, end)
        const token = state.push('math_inline', 'math', 0)
        token.content = convert(content, inlineOptions, state.env)
        token.markup = '$'
      }
      state.pos = end + 1
      return true
    })

    md.renderer.rules.math_inline = (tokens, idx) => tokens[idx].content
    md[MDIT_INSTALL_STATE] = true
  }

  return mditMathTexToMathML
}

export default createMathTexToMathML
