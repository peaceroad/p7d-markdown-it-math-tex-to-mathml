import assert from 'assert'
import mdit from 'markdown-it'

import mditMathTexToMathML from '../index.js'

const normalizeTrailing = (s) => `${s.replace(/[ \t]+$/gm, '').trimEnd()}\n`

const md = mdit({ html: true }).use(mditMathTexToMathML)

const [blockToken] = md.parse('$$x+y$$', {})
assert.strictEqual(blockToken.type, 'html_block', 'Block math should use markdown-it\'s HTML block token type.')
assert.strictEqual(blockToken.block, true, 'StateBlock.push() should mark the block math token as block-level.')
assert.strictEqual(blockToken.level, 0, 'StateBlock.push() should assign the current block nesting level.')
assert.deepStrictEqual(blockToken.map, [0, 1], 'Block math should preserve its source-line map.')

for (const source of ['$$x+y$$', '$$\r\nx+y\r\n$$']) {
  const input = '前文\r\n' + source + '\r\n後文'
  const tokens = md.parse(input, {})
  const end = source.split('\n').length + 1
  assert.deepStrictEqual(tokens.filter(t => t.map && t.type !== 'inline').map(t => [t.type, t.map]), [
    ['paragraph_open', [0, 1]], ['html_block', [1, end]], ['paragraph_open', [end, end + 1]],
  ])
  assert.strictEqual(md.render(input), '<p>前文</p>\n' + blockToken.content + '<p>後文</p>\n')
}

const plain = mdit({ html: true })
for (const source of [
  '前文\n$$\nx\n後文',
  '前文\n$$x$$ trailing',
  '前文\n$$$$',
  '前文\n\\$$x$$',
  '前文\n    $$x$$',
  '    $$\n    x\n    $$',
  '- 前文\n  $$\n- 本文\n$$',
  '> 前文\n> $$\n> x\n$$',
]) {
  assert.strictEqual(md.render(source), plain.render(source), source)
}

for (const [source, level] of [
  ['> 前文\n> $$\n> x+y\n> $$', 1],
  ['- 前文\n  $$\n  x+y\n  $$', 2],
  ['> 前文\n$$\nx+y\n$$', 0],
  ['- 前文\n$$\nx+y\n$$', 0],
]) {
  const token = md.parse(source, {}).find(t => t.type === 'html_block')
  assert.strictEqual(token.level, level, source)
  assert.deepStrictEqual(token.map, [1, 4], source)
  assert.strictEqual(token.content, blockToken.content, source)
}

const reporting = mdit().use(mditMathTexToMathML, { mathml: { report: true } })
for (const expression of ['$$\\cancel{x}$$', '$$\n\\cancel{x}\n$$']) {
  const env = {}
  reporting.render('前文\n' + expression + '\n後文', env)
  assert.strictEqual(env.mathmlReport.length, 1, 'Silent block probes must not convert TeX.')
  assert.strictEqual(env.mathmlReport[0].display, true)
}

assert.strictEqual(
  normalizeTrailing(md.render('$$x+y$$')),
  normalizeTrailing(`<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">
  <mi>x</mi>
  <mo>+</mo>
  <mi>y</mi>
</math>`),
  'Single-line $$...$$ should render as a block math token.'
)

assert.strictEqual(
  normalizeTrailing(md.render('$$\r\nx+y\r\n$$')),
  normalizeTrailing(`<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">
  <mi>x</mi>
  <mo>+</mo>
  <mi>y</mi>
</math>`),
  'CRLF block math should normalize and render correctly.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Text $$x$$ more')),
  '<p>Text $$x$$ more</p>\n',
  '$$...$$ inside a paragraph should remain literal text, not partial inline math.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`Price is \$5 and math $x$`)),
  normalizeTrailing(`<p>Price is $5 and math <math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'Escaped dollar text should survive while normal inline math still renders.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`Escaped inline marker: \$x$`)),
  '<p>Escaped inline marker: $x$</p>\n',
  'Escaped inline $ should not open inline math.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`Escaped block marker: \$$x$$`)),
  '<p>Escaped block marker: $$x$$</p>\n',
  'Escaped $$ inside a paragraph should remain literal text.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`\$$
x
$$`)),
  '<p>$$\nx\n$$</p>\n',
  'An escaped $$ line should not open a block math region.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`Even slashes inline: \\$x$`)),
  normalizeTrailing(`<p>Even slashes inline: \\<math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'An even number of backslashes should leave one literal backslash and still allow inline math.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`Odd slashes inline: \\\$x$`)),
  '<p>Odd slashes inline: \\$x$</p>\n',
  'An odd number of backslashes should keep the inline marker escaped.'
)

assert.strictEqual(
  normalizeTrailing(md.render('A $x and text')),
  '<p>A $x and text</p>\n',
  'Unclosed inline math should pass through as literal text.'
)

assert.strictEqual(
  normalizeTrailing(md.render('$x')),
  '<p>$x</p>\n',
  'A two-character trailing candidate cannot contain a closing delimiter and should stay literal.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Price is $5 and $6')),
  '<p>Price is $5 and $6</p>\n',
  'Currency-like dollar text should not be consumed as inline math.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Price is $5:')),
  '<p>Price is $5:</p>\n',
  'A currency-like dollar amount followed by a colon should stay literal text.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Price is $5.')),
  '<p>Price is $5.</p>\n',
  'A currency-like dollar amount followed by a period should stay literal text.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Price is $5, and math $x$')),
  normalizeTrailing(`<p>Price is $5, and math <math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'A currency-like dollar amount followed by a comma should stay literal text.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Price is $5.20 and math $x$')),
  normalizeTrailing(`<p>Price is $5.20 and math <math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'A decimal currency-like dollar amount should stay literal text.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Price is $5,000 and math $x$')),
  normalizeTrailing(`<p>Price is $5,000 and math <math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'A grouped currency-like dollar amount should stay literal text.'
)

assert.strictEqual(
  normalizeTrailing(md.render('Price is $5:$x$')),
  normalizeTrailing(`<p>Price is $5:<math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'A literal currency-like dollar amount should not prevent a later inline math span from opening.'
)

assert.strictEqual(
  normalizeTrailing(md.render('USD $5 and math $x$')),
  normalizeTrailing(`<p>USD $5 and math <math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'A currency-like dollar amount should not swallow later inline math.'
)

assert.strictEqual(
  normalizeTrailing(md.render('$5$')),
  normalizeTrailing(`<p><math xmlns="http://www.w3.org/1998/Math/MathML">
  <mn>5</mn>
</math></p>`),
  'A closed numeric-only inline math span should still render as math.'
)

assert.strictEqual(
  normalizeTrailing(md.render('$5^2$')),
  normalizeTrailing(`<p><math xmlns="http://www.w3.org/1998/Math/MathML">
  <msup>
    <mn>5</mn>
    <mn>2</mn>
  </msup>
</math></p>`),
  'A numeric-leading inline math span should still render when it has a normal closing delimiter.'
)

assert.strictEqual(
  normalizeTrailing(md.render('$5 $x$')),
  normalizeTrailing(`<p>$5 <math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
</math></p>`),
  'An invalid numeric-leading close should not absorb a later inline math span.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`$x+\$+y$`)),
  normalizeTrailing(`<p><math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>x</mi>
  <mo>+</mo>
  <mi mathvariant="normal">$</mi>
  <mo>+</mo>
  <mi>y</mi>
</math></p>`),
  'An escaped dollar inside inline math should not terminate the formula.'
)

assert.strictEqual(
  normalizeTrailing(md.render(String.raw`$\text{price \$5}$`)),
  normalizeTrailing(`<p><math xmlns="http://www.w3.org/1998/Math/MathML">
  <mtext>price $5</mtext>
</math></p>`),
  'An escaped dollar inside \\text should remain part of the MathJax input.'
)

// Count dollar searches, not elapsed time, for a paragraph with no valid close.
const scanMd = mdit().use(mditMathTexToMathML)
scanMd.inline.ruler.enableOnly(['math_inline'])
const [scanMath] = scanMd.inline.ruler.getRules('')
const count = 500
const raw = '$x '.repeat(count)
let probes = 0
const src = {
  charCodeAt: (pos) => raw.charCodeAt(pos),
  indexOf: (needle, pos) => {
    probes++
    return raw.indexOf(needle, pos)
  },
}
const state = { src, posMax: raw.length }
for (let pos = 0; pos < raw.length; pos += 3) {
  state.pos = pos
  assert.strictEqual(scanMath(state, true), false)
}
assert.ok(probes <= count, 'Unclosed candidates should not rescan the same suffix.')
assert.strictEqual(md.renderInline(raw), raw)

// The same state may be revisited with a narrower link label or new input.
const range = { src: '$x$1', pos: 0, posMax: 4 }
assert.strictEqual(scanMath(range, true), false)
range.posMax = 3
assert.strictEqual(scanMath(range, true), true)
assert.strictEqual(range.pos, 3)
range.pos = 0
range.src = '$xy'
assert.strictEqual(scanMath(range, true), false)
range.src = '$y$'
assert.strictEqual(scanMath(range, true), true)
assert.strictEqual(range.pos, 3)

assert.strictEqual(md.renderInline('$5x $y$'), '$5x ' + md.renderInline('$y$'),
  'An early rejection is not an exhaustive search.')
assert.strictEqual(md.renderInline('[$x$](url) $y'), '<a href="url">' + md.renderInline('$x$') + '</a> $y')

console.log('Passed parser boundary tests.')
