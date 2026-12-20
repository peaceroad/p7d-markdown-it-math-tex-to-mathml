import assert from 'assert'
import mdit from 'markdown-it'

import mditMathTexToMathML from '../index.js'

for (const font of ['unknown-font', 'constructor', '__proto__']) {
  assert.throws(
    () => mdit().use(mditMathTexToMathML, { mathjax: { output: 'svg' }, svg: { font } }),
    /Unknown SVG font name/i
  )
}

console.log('Passed svg.font name validation test.')
