import assert from 'assert'
import { createRequire } from 'node:module'
import mdit from 'markdown-it'
import { MathJaxStix2Font } from '@mathjax/mathjax-stix2-font/mjs/svg.js'

import mditMathTexToMathML from '../index.js'

const require = createRequire(import.meta.url)
const { MathJaxNewcmFont } = require('@mathjax/mathjax-newcm-font/js/svg.js')

const getDynamicFontFiles = (FontClass) => {
  const files = [...Object.values(FontClass.dynamicFiles ?? {})]
  for (const extension of FontClass.dynamicExtensions?.values?.() ?? []) {
    files.push(...Object.values(extension.files ?? {}))
  }
  return files
}

const DYNAMIC_MARKDOWN = String.raw`Inline $\mathscr{ABC}$.

$$\mathscr{ABC}+\mathbb{R}$$
`

const normalizeTrailing = (s) => `${s.replace(/[ \t]+$/gm, '').trimEnd()}\n`

const renderSvg = (svg, markdown = DYNAMIC_MARKDOWN) => {
  const md = mdit({ html: true }).use(mditMathTexToMathML, {
    mathjax: { output: 'svg' },
    svg,
  })
  return normalizeTrailing(md.render(markdown))
}

const assertSvgOutput = (html) => {
  assert.ok(html.includes('<svg'), 'Expected SVG output.')
}

const renderRepeatedInstances = (options, times = 3) =>
  Array.from({ length: times }, () => renderSvg(options))

const newcmDynamicFiles = getDynamicFontFiles(MathJaxNewcmFont)
assert.ok(newcmDynamicFiles.length > 0, 'Expected NewCM to expose dynamic font ranges.')
assert.strictEqual(
  newcmDynamicFiles.filter((dynamic) => dynamic.promise).length,
  0,
  'Dynamic NewCM ranges should be unloaded before the first SVG conversion.'
)

// Initialize both fonts before either loads the dynamic script range.
const first = mdit().use(mditMathTexToMathML, { mathjax: { output: 'svg' } })
const second = mdit().use(mditMathTexToMathML, { mathjax: { output: 'svg' }, svg: { font: 'newcm' } })
first.render('$x$')
second.render('$x$')
assert.strictEqual(first.render(DYNAMIC_MARKDOWN), second.render(DYNAMIC_MARKDOWN),
  'An existing font must receive ranges loaded later by another instance.')
const fraktur = '$\\mathfrak{R}$'
assert.strictEqual(second.render(fraktur), first.render(fraktur),
  'Interleaved font loads should work in both directions.')
const defaultSvg = renderSvg({})
const loadedNewcmFiles = newcmDynamicFiles.filter((dynamic) => dynamic.promise).length
assert.ok(loadedNewcmFiles > 0, 'SVG conversion should load the dynamic ranges required by the formula.')
assert.ok(
  loadedNewcmFiles < newcmDynamicFiles.length,
  'SVG conversion should not eagerly load unrelated dynamic font ranges.'
)
const newcmSvg = renderSvg({ font: 'newcm' })
class CustomNewcm extends MathJaxNewcmFont {}
assert.strictEqual(renderSvg({ font: CustomNewcm }), defaultSvg,
  'A custom font subclass should also be able to use previously loaded ranges.')
const repeatedDefaultSvg = renderRepeatedInstances({})
const repeatedNewcmSvg = renderRepeatedInstances({ font: 'newcm' })

assertSvgOutput(defaultSvg)
assertSvgOutput(newcmSvg)
assert.strictEqual(defaultSvg, newcmSvg, 'Dynamic SVG output should match the explicit newcm font.')
for (const html of repeatedDefaultSvg) {
  assertSvgOutput(html)
  assert.strictEqual(html, defaultSvg, 'Dynamic SVG output should stay stable across MarkdownIt instances.')
}
for (const html of repeatedNewcmSvg) {
  assertSvgOutput(html)
  assert.strictEqual(html, newcmSvg, 'Explicit newcm SVG output should stay stable across MarkdownIt instances.')
}

const byName = renderSvg({ font: 'stix2' })
const byClass = renderSvg({ font: MathJaxStix2Font })
const repeatedByName = renderRepeatedInstances({ font: 'stix2' })
assertSvgOutput(byName)
assertSvgOutput(byClass)
assert.strictEqual(byName, byClass, 'Dynamic SVG output mismatch for stix2.')
for (const html of repeatedByName) {
  assertSvgOutput(html)
  assert.strictEqual(html, byName, 'stix2 SVG output should stay stable across MarkdownIt instances.')
}

console.log('Passed dynamic SVG font tests.')
