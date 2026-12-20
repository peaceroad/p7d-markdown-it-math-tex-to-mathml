import assert from 'assert'
import MarkdownIt from 'markdown-it'

import plugin from '../index.js'

const md = MarkdownIt({ html: true }).use(plugin)

const mathbb = md.render(String.raw`$\mathbb{R}$`)
const mathbf = md.render(String.raw`$\mathbf{E}$`)
const mathcal = md.render(String.raw`$\mathcal{A}$`)
const mathfrak = md.render(String.raw`$\mathfrak{g}$`)
const plain = md.render(String.raw`$x$`)
const cancel = md.render(String.raw`$$\cancel{x}$$`)
const tagged = md.render(String.raw`$$\tag{1} x$$`)

assert.match(
  mathbb,
  /<mi>&#x211D;<\/mi>/,
  'Expected \\mathbb to use Unicode double-struck characters for MathML Core/browser compatibility.'
)
assert.doesNotMatch(
  mathbb,
  /mathvariant="double-struck"/,
  'Expected default MathML to normalize \\mathbb instead of relying on legacy mathvariant="double-struck".'
)

assert.match(
  mathbf,
  /<mi>&#x1D404;<\/mi>/,
  'Expected default MathML to normalize explicit \\mathbf output to Unicode bold.'
)
assert.match(
  mathcal,
  /<mi>&#x1D49C;&#xFE00;<\/mi>/,
  'Expected default MathML to normalize explicit \\mathcal output to Unicode script.'
)
assert.match(
  mathfrak,
  /<mi>&#x1D524;<\/mi>/,
  'Expected default MathML to normalize explicit \\mathfrak output to Unicode fraktur.'
)
assert.match(
  plain,
  /<mi>x<\/mi>/,
  'Expected ordinary identifiers to stay plain in default MathML mode.'
)
assert.doesNotMatch(
  plain,
  /&#x1D465;/,
  'Expected ordinary identifiers not to be rewritten to Unicode italic by default.'
)

assert.match(
  cancel,
  /<menclose notation="updiagonalstrike">/,
  'Expected default MathML mode to preserve non-Core Presentation MathML constructs such as <menclose>.'
)
assert.match(
  tagged,
  /<mlabeledtr>/,
  'Expected default MathML mode to preserve non-Core Presentation MathML constructs such as <mlabeledtr>.'
)

const spaced = '\\text{ a b }+\\text{ }+\\text{　}+\\verb|a  b|+x\\quad y+\\frac{x}{2}'
for (const mode of ['browser', 'mathjax']) {
  for (const setDataAttrs of [false, true]) {
    const mathml = { mode, report: true }
    const mathjax = { setDataAttrs }
    const pretty = MarkdownIt().use(plugin, { mathjax, mathml })
    const compactInline = MarkdownIt().use(plugin, { mathjax, mathml: { ...mathml, inline: { compact: true } } })
    const compactBlock = MarkdownIt().use(plugin, { mathjax, mathml: { ...mathml, block: { compact: true } } })
    const inline = '$' + spaced + '$'
    const block = '$$\n' + spaced + '\n$$'
    const env = {}
    const compactEnv = {}
    const formatted = pretty.renderInline(inline, env)
    const compact = compactInline.renderInline(inline, compactEnv)
    assert.match(formatted, />\n  </)
    assert.strictEqual(compact, formatted.replace(/>\n *</g, '><'))
    assert.match(compact, />&#xA0;a b&#xA0;<\/mtext>/)
    assert.match(compact, />&#xA0;<\/mtext>/)
    assert.match(compact, />&#x3000;<\/mtext>/)
    assert.match(compact, />a&#xA0;&#xA0;b<\/mtext>/)
    assert.match(compact, /<mspace width="1em"/)
    assert.strictEqual(compact.includes('data-latex='), setDataAttrs)
    assert.deepStrictEqual(compactEnv.mathmlReport, env.mathmlReport)
    assert.strictEqual(compactBlock.render(block), pretty.render(block).replace(/>\n *</g, '><'))
    assert.strictEqual(compactInline.render(block), pretty.render(block))
    assert.strictEqual(compactBlock.renderInline(inline), formatted)
    const multiline = compactInline.renderInline('$x+\r\ny$')
    assert.strictEqual(multiline.includes('data-latex="x+\ny"'), setDataAttrs)
    assert.doesNotMatch(multiline, />\n *</)

    const data = compactInline.renderInline(
      '$\\tiny\\data{mathvariant=bold,mathsize=big,custom=abc,mjx-extra=hidden}{x}$', compactEnv
    )
    assert.match(data, / data-custom="abc"/)
    assert.match(data, / data-mathvariant="bold"/)
    assert.match(data, / data-mathsize="big"/)
    assert.strictEqual(data.includes(' data-mjx-extra="hidden"'), setDataAttrs)
    assert.deepStrictEqual(compactEnv.mathmlReport, [], 'Custom data attributes are not MathML layout attributes.')
    const quoted = compactInline.renderInline('$\\class{test " & <foo>}{x}$')
    assert.match(quoted, / class="test &quot; &amp; &lt;foo&gt;"/)
  }
}

console.log('Passed MathML interoperability and whitespace tests.')
