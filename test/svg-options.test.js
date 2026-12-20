import assert from 'node:assert/strict'
import MarkdownIt from 'markdown-it'

import plugin from '../index.js'

const mathjax = { output: 'svg' }
const makeSvg = (svg, metrics) => new MarkdownIt().use(plugin, { mathjax: { ...mathjax, ...metrics }, svg })

const local = makeSvg({ fontCache: 'local' }).renderInline('$x$')
assert.match(local, /<defs>/)
assert.match(local, /<use /)
const paths = makeSvg({ fontCache: 'none' }).renderInline('$x$')
assert.doesNotMatch(paths, /<defs>|<use /)
assert.match(paths, /<path /)

const retry = new MarkdownIt()
assert.throws(() => retry.use(plugin, { mathjax, svg: { block: { width: '10em' } } }),
  /svg\.block\.width has been removed.*svg\.block\.linebreak/)
for (const linebreak of [null, 240, '', '  ', '0px', '-5em', '10', '1rem', '12em extra', 'true']) {
  assert.throws(() => retry.use(plugin, { mathjax, svg: { block: { linebreak } } }),
    /Unsupported svg\.block\.linebreak/)
}
assert.throws(() => retry.use(plugin, { mathjax, svg: { fontCache: 'global' } }),
  /Unsupported svg\.fontCache: global/)
retry.use(plugin, { mathjax, svg: { fontCache: 'none' } })
assert.match(retry.renderInline('$x$'), /<path /)
assert.throws(() => makeSvg({ fontCache: 'invalid' }), /Unsupported svg\.fontCache: invalid/)
assert.match(makeSvg({ scale: 2 }).renderInline('$x$'), /style="font-size: 200%;"/)

const env = { mathmlReport: [{ stale: true }] }
new MarkdownIt().use(plugin, { mathjax, mathml: { report: true } }).renderInline('$x$', env)
assert.deepEqual(env.mathmlReport, [], 'SVG rendering should reset but not populate mathmlReport.')

const expression = 'a+b+c+d+e+f+g+h+i+j+k+l+m+n+o+p'
const block = '$$' + expression + '$$'
const dimensions = (html) => {
  const [, , width, height] = html.match(/viewBox="([^"]+)"/)[1].split(' ').map(Number)
  return { width, height }
}

// Installation snapshots nested settings before the lazy MathJax document exists.
const options = {
  mathjax: { output: 'svg', em: 21, ex: 11, containerWidth: 321, setDataAttrs: true },
  svg: { inline: { linebreak: false }, block: { linebreak: '12em' } },
}
const md = new MarkdownIt().use(plugin, options)
options.mathjax.em = 17
options.svg.inline.linebreak = true
options.svg.block.linebreak = '8em'
assert.deepEqual(dimensions(md.renderInline('${}$')), { width: 21, height: 21 })
const inline = md.renderInline('$x+y$')
assert.equal(inline.match(/<svg\b/g).length, 1)
assert.match(inline, /data-mml-node=/)
const installed = dimensions(md.render(block))
assert.deepEqual(installed, dimensions(makeSvg({ block: { linebreak: '12em' } }).render(block)))
assert.notDeepEqual(installed, dimensions(makeSvg({ block: { linebreak: '8em' } }).render(block)))

const plain = makeSvg({ fontCache: 'none' })
const unwrapped = plain.render(block)
assert.match(unwrapped, /overflow="overflow"/)
const full = dimensions(unwrapped)
const source = '$' + expression + '$'
for (const linebreak of [true, false]) {
  const svg = { fontCache: 'none', inline: { linebreak } }
  const original = makeSvg(svg)
  assert.equal(original.render(block), unwrapped)
  const expected = original.renderInline(source)
  assert.equal(expected.match(/<svg\b/g).length > 1, linebreak)
  const wrapped = makeSvg({ ...svg, block: { linebreak: '6em' } })
  assert.equal(wrapped.renderInline(source), expected)
  const output = wrapped.render(block)
  assert.match(output, /overflow="linebreak"/)
  assert.equal(output.match(/<svg\b/g).length, 1)
  const size = dimensions(output)
  assert.ok(size.width < full.width && size.height > full.height, 'The SVG should contain multiple rows.')
  assert.equal(output.match(/<path /g).length, unwrapped.match(/<path /g).length)
  assert.equal(wrapped.renderInline(source), expected, 'Block wrapping must not affect the next inline formula.')
  assert.equal(wrapped.render('$$\n' + expression + '\n$$'), output)
}

const relative = { block: { linebreak: '50%' } }
const narrow = dimensions(makeSvg(relative, { containerWidth: 240 }).render(block))
const wide = dimensions(makeSvg(relative, { containerWidth: 1500 }).render(block))
assert.ok(narrow.width < wide.width && narrow.height > wide.height, 'Percentages use the container width.')
assert.deepEqual(wide, full)
assert.deepEqual(narrow, dimensions(makeSvg(relative, { containerWidth: 480, ex: 16 }).render(block)))

const renderBlock = (linebreak, containerWidth) => makeSvg({
  fontCache: 'none', block: { linebreak },
}, { containerWidth }).render(block)
assert.equal(renderBlock(false, 120), unwrapped)
assert.equal(renderBlock(true), renderBlock('100%', 680))
assert.equal(renderBlock(true, '120px'), renderBlock(true))
assert.equal(renderBlock(true, Infinity), renderBlock(true))
assert.equal(renderBlock(true, 120), renderBlock('100%', 120))
assert.deepEqual(dimensions(renderBlock(true, 120)), narrow)
assert.deepEqual(dimensions(renderBlock(true, 1500)), full)
assert.equal(renderBlock(' 120px ', 1500), renderBlock(true, 120))
assert.equal(renderBlock('12.5em', 120), renderBlock('12.5em', 1500))

assert.equal(makeSvg({ fontCache: 'none', inline: { linebreak: 'false' } }).renderInline(source), plain.renderInline(source))
assert.equal(new MarkdownIt().use(plugin, { svg: { fontCache: 'global', ...relative } }).render(block),
  new MarkdownIt().use(plugin).render(block))

console.log('Passed SVG option flow tests.')
