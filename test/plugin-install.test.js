import assert from 'assert'
import MarkdownIt from 'markdown-it'

import plugin from '../index.js'
import browserPlugin from '../script/math-tex-to-mathml.js'

const removed = {
  useSvg: 'mathjax.output',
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
  svgFontPath: 'Delete it',
}
for (const entry of [plugin, browserPlugin]) {
  const retry = new MarkdownIt()
  for (const output of ['html', 'SVG', '', false, null]) {
    assert.throws(() => retry.use(entry, { mathjax: { output } }), /Unsupported mathjax\.output/)
  }
  const defaults = new MarkdownIt().use(entry).renderInline('$x+y$')
  retry.use(entry, { mathjax: { output: 'mathml' } })
  assert.strictEqual(retry.renderInline('$x+y$'), defaults)

  for (const output of ['mathml', 'svg']) {
    const parser = new MarkdownIt()
    for (const [name, hint] of Object.entries(removed)) {
      assert.throws(() => parser.use(entry, { mathjax: { output }, [name]: undefined }),
        error => error.message.includes(name + ' has been removed') && error.message.includes(hint))
    }
    parser.use(entry, { mathjax: { output } })
    parser.use(entry, { svgFont: 'ignored' })
    assert.match(parser.renderInline('$x$'), output === 'svg' ? /<svg\b/ : /<math\b/)
  }
}

const md = new MarkdownIt({ html: true })

const initialBlockRules = md.block.ruler.getRules('').length
const initialInlineRules = md.inline.ruler.getRules('').length

md.use(plugin, { mathml: { inline: { compact: true } } })

const firstBlockRules = md.block.ruler.getRules('').length
const firstInlineRules = md.inline.ruler.getRules('').length

assert.strictEqual(firstBlockRules, initialBlockRules + 1, 'Expected one block rule on first install.')
assert.strictEqual(firstInlineRules, initialInlineRules + 1, 'Expected one inline rule on first install.')

const firstRender = md.render('Inline $x$')

md.use(plugin, { mathjax: { output: 'svg' } })
md.use(plugin, { get mathjax() { throw new Error('Duplicate install read its options') } })

assert.strictEqual(md.block.ruler.getRules('').length, firstBlockRules, 'Repeated install must not add another block rule.')
assert.strictEqual(md.inline.ruler.getRules('').length, firstInlineRules, 'Repeated install must not add another inline rule.')

const secondRender = md.render('Inline $x$')

assert.strictEqual(secondRender, firstRender, 'Repeated install should keep the first option set.')
assert.ok(secondRender.includes('<math'), 'Expected first-install-wins semantics for repeated .use() calls.')

const inactive = new MarkdownIt().use(plugin, {
  mathjax: { setDataAttrs: 'true' },
  mathml: { inline: { compact: 1 }, report: 'false' },
  get svg() { throw new Error('MathML must ignore SVG settings') },
})
const env = { mathmlReport: ['caller'] }
assert.strictEqual(inactive.renderInline('$x+y$', env), new MarkdownIt().use(plugin).renderInline('$x+y$'))
assert.deepStrictEqual(env.mathmlReport, ['caller'])
const svg = new MarkdownIt().use(plugin, {
  mathjax: { output: 'svg' },
  mathml: {
    get block() { throw new Error('SVG must ignore MathML formatting') },
    get layoutClass() { throw new Error('SVG must ignore MathML classes') },
  },
})
assert.match(svg.render('$$x$$'), /<svg\b/)

const invalidMathmlModeMd = new MarkdownIt({ html: true })
assert.throws(
  () => invalidMathmlModeMd.use(plugin, { mathml: { mode: 'invalid-mode' } }),
  /Unsupported mathml\.mode/,
  'Invalid options should fail before marking the MarkdownIt instance as installed.'
)
invalidMathmlModeMd.use(plugin)
assert.ok(
  invalidMathmlModeMd.render('Inline $x$').includes('<math'),
  'A failed setup should not poison the MarkdownIt instance for a later valid install.'
)

const invalidSvgFontMd = new MarkdownIt({ html: true })
assert.throws(
  () => invalidSvgFontMd.use(plugin, { mathjax: { output: 'svg' }, svg: { font: 'unknown-font' } }),
  /Unknown SVG font name/,
  'Invalid SVG font options should fail before marking the MarkdownIt instance as installed.'
)
invalidSvgFontMd.use(plugin)
assert.ok(
  invalidSvgFontMd.render('Inline $x$').includes('<math'),
  'A failed SVG setup should not poison the MarkdownIt instance for a later valid install.'
)

const mutableOptions = { mathjax: { output: 'svg' }, svg: { fontCache: 'none' } }
const mutableOptionsMd = new MarkdownIt({ html: true }).use(plugin, mutableOptions)
mutableOptions.mathjax.output = 'mathml'
mutableOptions.svg.fontCache = 'local'
assert.match(mutableOptionsMd.renderInline('$x$'), /<svg\b/)
assert.ok(
  !mutableOptionsMd.render('Inline $x$').includes('<defs>'),
  'Options should be captured at setup instead of reading later caller mutations.'
)

const mathml = { inline: { compact: true }, layoutClass: { prime: 'original' }, report: true }
const snapshot = new MarkdownIt().use(plugin, { mathml })
mathml.inline.compact = false
mathml.layoutClass.prime = 'changed'
mathml.report = false
const result = snapshot.renderInline("$f'+\\cancel{x}$", env)
assert.doesNotMatch(result, /\n/)
assert.match(result, /class="original"/)
assert.strictEqual(env.mathmlReport[0].issues[0].element, 'menclose')
assert.match(snapshot.render("$$f'$$"), />\n  </)

const registrationFailureMd = new MarkdownIt({ html: true })
const originalBlockAfter = registrationFailureMd.block.ruler.after
registrationFailureMd.block.ruler.after = () => {
  throw new Error('simulated block-rule registration failure')
}
assert.throws(
  () => registrationFailureMd.use(plugin),
  /simulated block-rule registration failure/,
  'Rule-registration failures should remain visible to the caller.'
)
registrationFailureMd.block.ruler.after = originalBlockAfter
registrationFailureMd.use(plugin)
assert.ok(
  registrationFailureMd.render('Inline $x$').includes('<math'),
  'A failed rule registration should not mark the MarkdownIt instance as installed.'
)

for (const preset of ['default', 'commonmark', 'zero']) {
  const presetMd = new MarkdownIt(preset).use(plugin, {
    mathml: { inline: { compact: true }, block: { compact: true } },
  })
  const output = presetMd.render('Inline $x$.\n\n$$y$$')
  assert.strictEqual(
    output.match(/<math\b/g)?.length,
    2,
    `The ${preset} preset should keep both inline and block math rules available.`
  )
}

for (const output of ['mathml', 'svg']) {
  const options = { mathjax: { output, texPackages: ['newcommand'] }, svg: { fontCache: 'none' } }
  const a = new MarkdownIt().use(plugin, options)
  const b = new MarkdownIt().use(plugin, options)
  const command = '$\\localmacro$'
  const undefinedOutput = b.renderInline(command)
  const definedOutput = a.renderInline('$X$')
  assert.notStrictEqual(undefinedOutput, definedOutput)
  a.renderInline('$\\newcommand{\\localmacro}{X}$')
  assert.strictEqual(a.renderInline(command), definedOutput, 'The same parser should retain its own macros.')
  assert.strictEqual(b.renderInline(command), undefinedOutput, 'A macro must not leak to another parser.')
  b.renderInline('$\\newcommand{\\localmacro}{Y}$')
  assert.strictEqual(b.renderInline(command), b.renderInline('$Y$'))
  assert.strictEqual(a.renderInline(command), definedOutput)
}

console.log('Passed plugin installation and isolation tests.')
