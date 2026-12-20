import assert from 'assert'
import MarkdownIt from 'markdown-it'

import plugin from '../index.js'

const render = (src, option = {}) => MarkdownIt({ html: true }).use(plugin, option).render(src)

const defaultCancel = render(String.raw`$$\cancel{x}$$`)
const baseOnlyCancel = render(String.raw`$$\cancel{x}$$`, { mathjax: { texPackages: ['base'] } })
const emptyListCancel = render(String.raw`$$\cancel{x}$$`, { mathjax: { texPackages: [] } })
const amsTag = render(String.raw`$$\tag{1} x$$`, { mathjax: { texPackages: ['ams'] } })
const baseOnlyTag = render(String.raw`$$\tag{1} x$$`, { mathjax: { texPackages: ['base'] } })
const defaultLarge = render(String.raw`$\large x$`, { mathml: { inline: { compact: true } } })
assert.strictEqual(render('$$\\tag{1} x$$', { mathjax: { texPackages: ' ams, base, ams, ' } }), amsTag)
const packages = ['base']
const installed = MarkdownIt().use(plugin, { mathjax: { texPackages: packages } })
packages.push('cancel')
assert.strictEqual(installed.render('$$\\cancel{x}$$'), baseOnlyCancel)
const fontsizeV3Large = render(String.raw`$\large x$`, {
  mathml: { inline: { compact: true } },
  mathjax: { texPackages: ['base', 'fontsizev3'] },
})

assert.match(
  defaultCancel,
  /<menclose notation="updiagonalstrike">/,
  'Default package set should keep extension macros like \\cancel available.'
)
assert.match(
  baseOnlyCancel,
  /<merror>\s*<mtext>Undefined control sequence \\cancel<\/mtext>/,
  'Restricting mathjax.texPackages to base should disable \\cancel.'
)
assert.match(
  emptyListCancel,
  /<merror>\s*<mtext>Undefined control sequence \\cancel<\/mtext>/,
  'Passing mathjax.texPackages: [] should narrow the active package set to base only.'
)
assert.match(
  amsTag,
  /<mlabeledtr>/,
  'mathjax.texPackages should enable requested packages in addition to base.'
)
assert.match(
  baseOnlyTag,
  /<merror>\s*<mtext>Undefined control sequence \\tag<\/mtext>/,
  'mathjax.texPackages should disable macros from omitted packages.'
)
assert.match(
  defaultLarge,
  /mathsize="1\.095em"/,
  'Default package set should use the corrected font-size macro values introduced in MathJax 4.1.2.'
)
assert.match(
  fontsizeV3Large,
  /mathsize="1\.2em"/,
  'mathjax.texPackages should allow opting into the MathJax fontsizev3 compatibility package.'
)

console.log('Passed mathjax.texPackages option test.')
