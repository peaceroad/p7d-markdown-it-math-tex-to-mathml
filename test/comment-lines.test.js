import assert from 'node:assert/strict'
import MarkdownIt from 'markdown-it'
import rendererInlineText from '@peaceroad/markdown-it-renderer-inline-text'
import math from '../index.js'

const comments = {
  starComment: true, starCommentLine: true, starCommentDelete: true,
  percentComment: true, percentCommentLine: true, percentCommentDelete: true,
  commentDeleteDiagnostics: 'strict',
}

for (const options of [
  {},
  { mathml: { inline: { compact: true }, block: { compact: true } }, mathjax: { setDataAttrs: true } },
  { mathjax: { output: 'svg' }, svg: { fontCache: 'none' } },
]) {
  const useSvg = options.mathjax?.output === 'svg'
  const plain = new MarkdownIt().use(math, options)
  const block = '$$\n★A = B\n%% TeX comment\n$$'
  const expectedBlock = plain.render(block)
  assert.match(expectedBlock, useSvg ? /<svg\b/ : /<math\b[^>]* display="block"/)

  for (const mathFirst of [true, false]) {
    const md = mathFirst
      ? new MarkdownIt().use(math, options).use(rendererInlineText, comments)
      : new MarkdownIt().use(rendererInlineText, comments).use(math, options)

    for (const marker of ['★', '%%']) {
      const note = marker + '非公開'
      const env = {}
      const expectedInline = plain.render('本文 $x+\ny$')
      assert.match(expectedInline, useSvg ? /<svg\b/ : /<math\b/)
      assert.equal(md.render(note + '\n本文 $x+\ny$', env), expectedInline)
      assert.equal(md.render('本文 $x+\n' + note + '\ny$', env), expectedInline)
      assert.equal(md.render(note + ' $x+\ny$\n本文', env), '<p>y$\n本文</p>\n')
      assert.deepEqual(env.rendererInlineTextDiagnostics, [])

      const source = note + '\n' + block + '\n本文'
      assert.equal(md.render(source, env), expectedBlock + '<p>本文</p>\n')
      const mathBlock = md.parse(source, env).find(token => token.type === 'html_block')
      assert.deepEqual(mathBlock.map, [1, 5])
      assert.equal(md.render(note + '\n$$x$$'), plain.render('$$x$$'))
      assert.deepEqual(env.rendererInlineTextDiagnostics, [])
      const code = '~~~\n' + note + '\n$$x$$\n~~~'
      assert.equal(md.render(code), plain.render(code))
    }
  }
}

console.log('Passed renderer-inline-text line deletion and math block tests.')
