import assert from 'assert'
import MarkdownIt from 'markdown-it'

import plugin from '../index.js'

const md = new MarkdownIt({ html: true }).use(plugin, {
  mathml: { mode: 'mathjax', report: true },
})

const env = {}

const html = md.render([
  String.raw`Inline $\mathbb{R}$ and $\mathbf{E}$.`,
  '',
  String.raw`$$\cancel{x}$$`,
  '',
  String.raw`$$\tag{1} x$$`,
].join('\n'), env)

assert.ok(html.includes('<math'), 'Expected MathML output in report-enabled MathJax mode.')
assert.ok(Array.isArray(env.mathmlReport), 'Expected env.mathmlReport to be initialized.')
assert.strictEqual(env.mathmlReport.length, 4, 'Expected one finding entry per interoperability-relevant expression in MathJax mode.')

const reportByTex = new Map(env.mathmlReport.map((entry) => [entry.tex, entry]))
const doubleStruckReport = reportByTex.get(String.raw`\mathbb{R}`)
const boldReport = reportByTex.get(String.raw`\mathbf{E}`)
const cancelReport = reportByTex.get(String.raw`\cancel{x}`)
const tagReport = reportByTex.get(String.raw`\tag{1} x`)

assert.ok(doubleStruckReport, 'Expected a report entry for \\mathbb{R} in MathJax mode.')
assert.ok(boldReport, 'Expected a report entry for \\mathbf{E}.')
assert.ok(cancelReport, 'Expected a report entry for \\cancel{x}.')
assert.ok(tagReport, 'Expected a report entry for \\tag{1} x.')

assert.strictEqual(doubleStruckReport.display, false, 'Expected inline \\mathbb report to be marked as non-display.')
assert.strictEqual(doubleStruckReport.tex, String.raw`\mathbb{R}`, 'Expected the original TeX content in the \\mathbb report entry.')
assert.deepStrictEqual(
  doubleStruckReport.issues,
  [{ type: 'legacy-mathvariant', element: 'mi', value: 'double-struck' }],
  'Expected MathJax mode to report legacy double-struck mathvariant usage.'
)

assert.strictEqual(boldReport.display, false, 'Expected inline math report to be marked as non-display.')
assert.strictEqual(boldReport.tex, String.raw`\mathbf{E}`, 'Expected the original TeX content in the report entry.')
assert.deepStrictEqual(
  boldReport.issues,
  [{ type: 'legacy-mathvariant', element: 'mi', value: 'bold' }],
  'Expected \\mathbf to report legacy mathvariant usage.'
)

assert.strictEqual(cancelReport.display, true, 'Expected block math report to be marked as display.')
assert.strictEqual(cancelReport.tex, String.raw`\cancel{x}`, 'Expected the original block TeX content in the report entry.')
assert.deepStrictEqual(
  cancelReport.issues,
  [{ type: 'non-core-element', element: 'menclose' }],
  'Expected \\cancel to report non-Core element usage.'
)

assert.strictEqual(tagReport.display, true, 'Expected tagged block math to be marked as display.')
assert.strictEqual(tagReport.tex, String.raw`\tag{1} x`, 'Expected the original tagged TeX content in the report entry.')
assert.deepStrictEqual(
  tagReport.issues,
  [{ type: 'non-core-element', element: 'mlabeledtr' }],
  'Expected \\tag to report non-Core element usage.'
)

const fontSizeMd = new MarkdownIt({ html: true }).use(plugin, {
  mathml: { report: true },
})

const nestedFontSizeEnv = {}
fontSizeMd.render(String.raw`$\tiny x, \small x, x, \large x, \Large x$`, nestedFontSizeEnv)

assert.deepStrictEqual(
  nestedFontSizeEnv.mathmlReport,
  [
    {
      tex: String.raw`\tiny x, \small x, x, \large x, \Large x`,
      display: false,
      issues: [
        { type: 'nested-mathsize', element: 'mstyle', value: '0.9em', ancestorValue: '0.6em' },
        { type: 'nested-mathsize', element: 'mstyle', value: '1.095em', ancestorValue: '0.9em' },
        { type: 'nested-mathsize', element: 'mstyle', value: '1.2em', ancestorValue: '1.095em' },
      ],
    },
  ],
  'Expected ungrouped font-size declarations to report nested relative mathsize values.'
)

const groupedFontSizeEnv = {}
fontSizeMd.render('${\\tiny x}, {\\small x}, x, {\\large x}, {\\Large x}$', groupedFontSizeEnv)

assert.deepStrictEqual(
  groupedFontSizeEnv.mathmlReport,
  [],
  'Expected grouped font-size declarations to avoid nested relative mathsize reports.'
)

const mathErrorMd = new MarkdownIt({ html: true }).use(plugin, {
  mathml: { report: true },
  mathjax: { texPackages: ['base'] },
})

const mathErrorEnv = {}
mathErrorMd.render(String.raw`$$\cancel{x}$$`, mathErrorEnv)

assert.deepStrictEqual(
  mathErrorEnv.mathmlReport,
  [
    {
      tex: String.raw`\cancel{x}`,
      display: true,
      issues: [{ type: 'math-error', element: 'merror' }],
    },
  ],
  'Expected MathJax merror output to be reported for production diagnostics.'
)

const resetMd = new MarkdownIt({ html: true }).use(plugin, { mathml: { report: true } })
const parseErrorEnv = {}
const parseErrorHtml = resetMd.render(String.raw`$\frac{x}{$`, parseErrorEnv)
assert.ok(parseErrorHtml.includes('<merror'), 'Expected malformed TeX to produce MathJax merror output.')
assert.ok(
  parseErrorEnv.mathmlReport.some((entry) => entry.issues.some((issue) => issue.type === 'math-error')),
  'Expected malformed TeX to be reported before testing parser reset.'
)
const recoveredEnv = {}
const recoveredHtml = resetMd.render('$y$', recoveredEnv)
assert.ok(recoveredHtml.includes('<mi>y</mi>'), 'A later render should recover after malformed TeX.')
assert.ok(!recoveredHtml.includes('<merror'), 'TeX parser state should not leak an earlier parse error.')
assert.deepStrictEqual(recoveredEnv.mathmlReport, [], 'A recovered render should have no stale findings.')

assert.throws(
  () => new MarkdownIt({ html: true }).use(plugin, { mathml: { mode: 'strict' } }),
  /Unsupported mathml\.mode/i,
  'Unsupported mathml.mode values should fail loudly for now.'
)

const repeatedEnv = {}
resetMd.renderInline('$\\cancel{\\mathbf{+}}+\\cancel{\\mathbf{+}}$', repeatedEnv)
assert.deepStrictEqual(repeatedEnv.mathmlReport[0].issues, [
  { type: 'style-fallback-mathvariant', element: 'mo', value: 'bold' },
  { type: 'non-core-element', element: 'menclose' },
], 'Repeated findings should appear once, with variant-specific diagnostics first.')
resetMd.renderInline('$x$', repeatedEnv)
assert.deepStrictEqual(repeatedEnv.mathmlReport, [], 'A reused environment should not retain findings.')

let reportReads = 0
let findings
const trackedEnv = {
  set mathmlReport(value) { findings = value },
  get mathmlReport() {
    reportReads++
    return findings
  },
}
resetMd.renderInline('$x^2$ and $\\large \\frac{x}{y}$', trackedEnv)
assert.deepStrictEqual(findings, [], 'Inherited sizes and default variants are not serialized attributes.')
assert.strictEqual(reportReads, 0, 'Clean formulas should only need the per-render report reset.')
resetMd.renderInline('$x$ and $\\cancel{y}$ and $z$', trackedEnv)
assert.deepStrictEqual(findings, [{
  tex: '\\cancel{y}', display: false, issues: [{ type: 'non-core-element', element: 'menclose' }],
}])
assert.strictEqual(reportReads, 1, 'Only the formula with a finding needs to access the report.')

for (const setDataAttrs of [true, false]) {
  const mathjax = { setDataAttrs }
  const mathml = { inline: { compact: true } }
  const withReport = new MarkdownIt().use(plugin, { mathjax, mathml: { ...mathml, report: true } })
  const withoutReport = new MarkdownIt().use(plugin, { mathjax, mathml })
  const source = '$\\mathcal{+}+\\cancel{x}+\\mathcal{+}$'
  const html = withReport.renderInline(source, repeatedEnv)
  assert.strictEqual(html, withoutReport.renderInline(source))
  assert.match(html, /mathvariant="script"/)
  assert.deepStrictEqual(repeatedEnv.mathmlReport[0].issues, [
    { type: 'unconverted-mathvariant', element: 'mo', value: '-tex-calligraphic' },
    { type: 'legacy-mathvariant', element: 'mo', value: 'script' },
    { type: 'non-core-element', element: 'menclose' },
  ], 'Track the original variant and the name MathJax actually writes.')
  withReport.renderInline('$\\tiny {\\small x}+{\\large y}$', repeatedEnv)
  assert.deepStrictEqual(repeatedEnv.mathmlReport[0].issues, [
    { type: 'nested-mathsize', element: 'mstyle', value: '0.9em', ancestorValue: '0.6em' },
    { type: 'nested-mathsize', element: 'mstyle', value: '1.095em', ancestorValue: '0.6em' },
  ], 'A sibling must restore the enclosing math size.')
}

console.log('Passed MathML report test.')
