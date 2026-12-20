import assert from 'assert'
import { createRequire } from 'node:module'
import mdit from 'markdown-it'
import { MathJaxStix2Font } from '@mathjax/mathjax-stix2-font/mjs/svg.js'

import mditMathTexToMathML from '../index.js'

const MARKDOWN = 'Inline $x+y$.\n\n$$x^2+y^2=z^2$$\n'

const normalizeTrailing = (s) => `${s.replace(/[ \t]+$/gm, '').trimEnd()}\n`

const renderSvg = (svg, source = MARKDOWN) => {
  const md = mdit({ html: true }).use(mditMathTexToMathML, {
    mathjax: { output: 'svg' },
    svg,
  })
  return normalizeTrailing(md.render(source))
}

const assertSvgOutput = (html) => {
  assert.ok(html.includes('<svg'), 'Expected SVG output.')
}

const compareFontNameToClass = (label, name, FontClass) => {
  const byName = renderSvg({ font: name })
  const byClass = renderSvg({ font: FontClass })
  assertSvgOutput(byName)
  assertSvgOutput(byClass)
  assert.strictEqual(byName, byClass, `SVG output mismatch for ${label}.`)
}

const defaultSvg = renderSvg({})
const newcmSvg = renderSvg({ font: 'newcm' })
assertSvgOutput(defaultSvg)
assertSvgOutput(newcmSvg)
assert.strictEqual(defaultSvg, newcmSvg, 'Default SVG output should match newcm.')

compareFontNameToClass('stix2', 'stix2', MathJaxStix2Font)
assert.strictEqual(renderSvg({ font: ' @mathjax/mathjax-STIX2-font ' }), renderSvg({ font: 'stix2' }))

const require = createRequire(import.meta.url)
const cjsFont = require('@mathjax/mathjax-stix2-font/js/svg.js').MathJaxStix2Font
for (const Font of [MathJaxStix2Font, cjsFont]) {
  const font = new Font()
  const load = font.loadDynamicFileSync
  font.defineChars('normal', { 0x2B: [0.5, 0, 0.5, { p: '123 456L444 222L333 0' }] })
  const output = renderSvg({ font, fontCache: 'none' }, '$★+\\mathscr{A}$')
  assert.match(output, /d="M123 456L444 222L333 0Z"/, 'Keep the configured glyph on the supplied instance.')
  assert.doesNotMatch(output, /<text\b/, 'Dynamic ranges should still produce SVG paths.')
  assert.strictEqual(font.loadDynamicFileSync, load, 'The plugin must not replace the caller’s loader.')
}

console.log('Passed svg font package tests.')
