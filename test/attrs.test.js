import assert from 'node:assert/strict'
import MarkdownIt from 'markdown-it'
import fork from '@peaceroad/markdown-it-attrs'
import upstream from 'markdown-it-attrs'
import nodeMath from '../index.js'
import browserMath from '../script/math-tex-to-mathml.js'

const tex = '\\frac{x^{2}}{\\frac{a}{b}} + \\text{a\\{.note\\}b} + \\$5'
const inline = '$' + tex + '$'
const block = '$$\n' + tex + '\n$$'

function createParser(attrs, math, options, mathFirst, filters) {
  const errors = []
  const md = new MarkdownIt()
  if (math && mathFirst) md.use(math, options)
  md.use(attrs, {
    ...filters,
    errorHandler: (error, pattern) => errors.push([pattern, error.message]),
  })
  if (math && !mathFirst) md.use(math, options)
  return { md, errors }
}

for (const math of [nodeMath, browserMath]) {
  for (const output of ['mathml', 'svg']) {
    // Emit paths directly so repeated SVGs can be compared without changing IDs.
    const options = { mathjax: { output }, svg: { fontCache: 'none' } }
    const solo = new MarkdownIt().use(math, options)
    const formula = solo.renderInline(inline)
    const display = solo.render(block)
    for (const html of [formula, display]) {
      assert.match(html, output === 'svg' ? /<svg\b/ : /<mtext>a\{\.note\}b<\/mtext>/)
      assert.doesNotMatch(html, /merror/)
    }
    assert.equal(solo.render(inline + '{.eq}'), '<p>' + formula + '{.eq}</p>\n')

    for (const attrs of [fork, upstream]) {
      const control = createParser(attrs)

      for (const mathFirst of [true, false]) {
        const { md, errors } = createParser(attrs, math, options, mathFirst)
        const [p, body] = md.parse(inline + '{.eq}', {})
        assert.equal(p.attrGet('class'), 'eq')
        assert.deepEqual(body.children[0], solo.parseInline(inline, {})[0].children[0])
        assert.equal(md.render(inline + '{.eq}'), '<p class="eq">' + formula + '</p>\n')
        assert.equal(md.renderInline(inline + '{.eq}'), formula + '{.eq}')
        assert.equal(md.render(block + '\n{.eq}'), display + '<p class="eq"></p>\n')
        const [token, next] = md.parse(block + '\n{.eq}', {})
        assert.deepEqual(token, solo.parse(block, {})[0])
        assert.deepEqual(token.map, [0, 3])
        assert.equal(next.attrGet('class'), 'eq')
        assert.equal(md.render('$$x$${.eq}'), '<p class="eq">$$x$$</p>\n')
        assert.deepEqual(errors, [])

        // Keep the host's own suffix and quoting behavior, including diagnostics
        // when renderInline has no paragraph to receive an attribute line.
        for (const suffix of [
          '{.eq} after', '  {.eq}', '\n{.eq}', '  \n{.eq}', '\n\n{.eq}',
          ' {.one}\n{.two}', ' 27" monitor {.wide}', ' \\{.escaped\\}',
          ' *e*{data-a="x}y"} [link](/){.link}',
        ]) {
          for (const method of ['render', 'renderInline']) {
            const expected = control.md[method]('FORMULA' + suffix)
            assert.equal(md[method](inline + suffix), expected.replace('FORMULA', () => formula))
            assert.deepEqual(errors.splice(0), control.errors.splice(0))
          }
        }

        const filtered = createParser(attrs, math, options, mathFirst, {
          allowedAttributes: ['id'], allowedAttributeValues: ['keep'],
        })
        const source = inline + ' *e*{.bad #drop} [L](/){.bad} {.bad #keep}'
        assert.equal(filtered.md.render(source),
          '<p id="keep">' + formula + ' <em>e</em> <a href="/">L</a></p>\n')
        assert.deepEqual(filtered.errors, [])
      }
    }
  }
}

console.log('Passed attrs and math integration tests.')
