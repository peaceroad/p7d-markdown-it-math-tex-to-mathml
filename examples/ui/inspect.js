// Read the sample document, never the styles of the comparison UI.
// An expected value tests the distributed defaults, independently of the link load event.
function inspectSample(doc, config) {
  const rows = new Map()
  const style = node => doc.defaultView.getComputedStyle(node)
  const px = value => Number(Number.parseFloat(value).toFixed(2)) + ' px'
  const size = node => Number.parseFloat(style(node).fontSize)
  const first = selector => doc.querySelector(selector)
  const { svg, sheet, font } = config
  const inline = first(svg ? 'mjx-container:not([display])' : 'math:not([display="block"])')
  const block = first(svg ? 'mjx-container[display="true"]' : 'math[display="block"]')
  const root = inline || block
  const bodyWidth = doc.body.clientWidth

  function add(label, property, value, expected, passed = value === expected) {
    const checked = Boolean(sheet && expected !== undefined)
    rows.set(label, { property, value, checked, error: checked && !passed ? expected : '' })
  }
  function length(label, node, property, basis, factor) {
    const value = Number.parseFloat(style(node).getPropertyValue(property))
    const target = basis * factor
    add(label, property, px(value), px(target), Math.abs(value - target) < 0.15)
  }

  add('本文幅', '', px(bodyWidth))
  add('本文の字間', 'letter-spacing', style(doc.body).letterSpacing)
  if (!root) {
    add('数式', '', '見つかりません', '数式あり')
    return rows
  }
  if (inline) {
    if (svg) add('行内の配置', 'display', style(inline).display, 'inline-block')
    else length('行内の文字サイズ', inline, 'font-size', size(inline.parentElement), 1.15)
    length('行内の前余白', inline, 'margin-inline-start', size(inline), 0.15)
  }
  if (block) {
    if (svg) add('独立式の配置', 'display', style(block).display, 'block')
    else length('独立式の文字サイズ', block, 'font-size', size(block.parentElement), 1.2)
    const inset = !svg && !block.querySelector(':scope > mtable') ? 0.5 : 0
    length('独立式の上余白', block, 'margin-block-start', size(block), 2 - inset)
    if (!svg) length('独立式の上パディング', block, 'padding-block-start', size(block), inset)
    add('横スクロールの設定', 'overflow-x', style(block).overflowX, 'auto')
    const full = first('mjx-container[width="full"][display="true"]')
    if (full) length('SVG 外枠の最小幅', full, 'min-inline-size', 1, 0)
  }

  if (!svg) {
    const expected = { system: 'math', file: 'preview-math, math' }[font] || 'custom-math, math'
    const family = style(root).fontFamily
    add('フォント指定', 'font-family', family, expected, family.replaceAll('"', '') === expected)
    const mi = first('math mi:not([mathvariant])')
    const normal = first('math mi[mathvariant="normal"]')
    if (mi && CSS.supports('text-transform', 'math-auto')) {
      add('変数', 'text-transform', style(mi).textTransform, 'math-auto')
    }
    if (normal) add('立体の指定', 'text-transform', style(normal).textTransform, 'none')
    add('数式内の字間', 'letter-spacing', style(mi || root).letterSpacing, 'normal')
    if (CSS.supports('hanging-punctuation', 'none')) {
      add('句読点のぶら下げ', 'hanging-punctuation', style(root).hangingPunctuation, 'none')
    }
    const hooks = doc.querySelectorAll('.math-layout-prime, .math-layout-msup-bar, .math-layout-integral')
    if (config.classes || hooks.length) add('対象クラス', 'layoutClass', hooks.length + ' 件')
    const row = first('math[display="block"] > mtable > mlabeledtr')
    if (row) {
      const [number, ...cells] = [...row.children].map(td => td.getBoundingClientRect())
      const below = number.top >= Math.max(...cells.map(r => r.bottom)) - 1
      const after = number.left >= Math.max(...cells.map(r => r.right)) - 1
      const before = number.right <= Math.min(...cells.map(r => r.left)) + 1
      const position = !number.width ? '非表示' : below ? '下段' : after ? '右側' : before ? '左側' : '重なり'
      const narrow = row.parentElement.getBoundingClientRect().width < 24 * size(row.parentElement)
      add('最初の式番号', 'mlabeledtr', position, narrow ? '下段' : '右側')
    }
    const aligned = first('math > mtable[columnalign="right left"]')
    if (aligned) {
      if (aligned.matches('math[display="block"] > :only-child:not(:has(> mlabeledtr))')) {
        add('番号なしの複数行式', 'overflow-x', style(aligned).overflowX, 'auto')
      }
      const starts = [...aligned.querySelectorAll(':scope > :is(mtr, mlabeledtr) > mtd:last-child')]
        .map(td => td.getBoundingClientRect().left)
      if (starts.length > 1) add('右列の開始位置の差', 'mtd', px(Math.max(...starts) - Math.min(...starts)))
    }
  }
  if (block) {
    const targets = doc.querySelectorAll(svg ? 'mjx-container[display="true"]' : 'math[display="block"], math > mtable')
    const excess = Math.max(...[...targets].map(node => node.scrollWidth - node.clientWidth))
    add('式内の横スクロール量', '', px(excess))
    const vertical = Math.max(...[...targets].map(node => node.scrollHeight - node.clientHeight))
    add('式内の縦スクロール量', '', px(vertical), '0 px', vertical <= 1)
    const pageExcess = Math.max(0, doc.documentElement.scrollWidth - bodyWidth)
    add('本文からのはみ出し', '', px(pageExcess), '0 px', pageExcess <= 1)
  }
  return rows
}
