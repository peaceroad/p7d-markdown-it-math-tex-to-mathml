import assert from 'assert'
import fs from 'fs'
import mdit from 'markdown-it'

import mditMathTexToMathML from '../index.js'

// Ignore trailing whitespace differences when fixtures are hand-formatted.
const normalizeTrailing = (s) => `${s.replace(/[ \t]+$/gm, '').trimEnd()}\n`

const configs = [
  {
    name: 'MathML defaults',
    option: {},
    file: 'examples.txt',
  },
  {
    name: 'mathjax.setDataAttrs=true',
    option: { mathjax: { setDataAttrs: true } },
    file: 'examples-with-data.txt',
  },
  {
    name: 'SVG',
    option: { mathjax: { output: 'svg' }, svg: { block: { linebreak: '6em' }, inline: { linebreak: true } } },
    file: 'examples-svg.txt',
  },
  {
    name: 'SVG (named font)',
    option: {
      mathjax: { output: 'svg' },
      svg: { font: 'newcm', block: { linebreak: '6em' }, inline: { linebreak: true } },
    },
    file: 'examples-svg.txt',
  },
  {
    name: 'mathml.inline.compact+mathml.block.compact',
    option: { mathml: { inline: { compact: true }, block: { compact: true } } },
    file: 'examples-compact.txt',
  },
]

for (const { name, option, file } of configs) {
  const md = mdit({ html: true }).use(mditMathTexToMathML, option)
  const source = fs.readFileSync(new URL(file, import.meta.url), 'utf8').replace(/\r\n?/g, '\n')
  const cases = source.split(/^\[Markdown\]\n/m).slice(1)
  assert.ok(cases.length, `No Markdown fixtures in ${file}`)
  for (const [index, example] of cases.entries()) {
    const label = `${name}, ${file} #${index + 1}`
    const parts = example.split(/\n+\[HTML[^\]]*\]\n/)
    assert.strictEqual(parts.length, 2, `Missing or duplicate HTML section in ${label}`)
    const [markdown, expected] = parts
    assert.strictEqual(normalizeTrailing(md.render(markdown)), normalizeTrailing(expected), label)
  }
  console.log(`Passed ${cases.length} fixtures for ${name}.`)
}
