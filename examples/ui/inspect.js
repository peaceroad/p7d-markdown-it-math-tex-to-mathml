// Read the sample document, never the styles of the comparison UI.
// An expected value tests the distributed defaults, independently of the link load event.
function inspectSample(doc, config) {
  const rows = new Map()
  // Read each element's computed style once. Never reuse it after a resize,
  // a change of font or a new sample document.
  const styles = new Map()
  function style(node) {
    if (!styles.has(node)) styles.set(node, doc.defaultView.getComputedStyle(node))
    return styles.get(node)
  }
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
    else length('行内の文字サイズ', inline, 'font-size', size(inline.parentElement), 1.05)
    const ja = inline.matches(':lang(ja)')
    const spacing = !config.zeroMargin && ja ? 0.125 : 0
    const edge = !svg && ja && CSS.supports('-moz-appearance', 'none') ? 'padding' : 'margin'
    length('行内の前余白', inline, edge + '-inline-start', size(inline), spacing)
    length('行内の後余白', inline, edge + '-inline-end', size(inline), spacing)
    // Measure to the formula's content edge, including source spaces and
    // padding. A wrapped formula only has these edges on its outer fragments.
    // Glyphs can have side bearings even when the boxes meet.
    const fragments = Array.from(inline.getClientRects())
    function measureGap(node, before) {
      if (node?.nodeType !== Node.TEXT_NODE || !node.data.trim()) return
      const range = doc.createRange()
      range.setStart(node, before ? 0 : node.length - node.data.trimStart().length)
      range.setEnd(node, before ? node.data.trimEnd().length : node.length)
      const text = Array.from(range.getClientRects()).at(before ? -1 : 0)
      const math = fragments.at(before ? 0 : -1)
      if (text && math && text.bottom > math.top && text.top < math.bottom) {
        const css = style(inline)
        if (before) add('直前の文字からの空き', '', px(math.left + parseFloat(css.paddingLeft) - text.right))
        else add('直後の文字までの空き', '', px(text.left - math.right + parseFloat(css.paddingRight)))
      }
    }
    measureGap(inline.previousSibling, true)
    measureGap(inline.nextSibling, false)
  }
  if (block) {
    if (svg) add('独立式の配置', 'display', style(block).display, 'block')
    else length('独立式の文字サイズ', block, 'font-size', size(block.parentElement), 1.2)
    const inset = !svg && !block.querySelector(':scope > mtable') ? 0.5 : 0
    length('独立式の上余白', block, 'margin-block-start', size(block), 1.5 - inset)
    if (!svg) length('独立式の上パディング', block, 'padding-block-start', size(block), inset)
    add('横スクロールの設定', 'overflow-x', style(block).overflowX, 'auto')
    const full = first('mjx-container[width="full"][display="true"]')
    if (full) length('SVG 外枠の最小幅', full, 'min-inline-size', 1, 0)
  }

  if (svg) {
    const separator = first('mjx-container:not([display]) > mjx-break[size]')
    if (separator) add('SVG の分割点の字間', 'letter-spacing', style(separator).letterSpacing, 'normal')
    const zero = doc.querySelectorAll('mjx-container:not([display]) > mjx-break[size="0"]')
    if (zero.length) {
      const widest = Math.max(...[...zero].map(node => node.getBoundingClientRect().width))
      add('空きなしの分割点の幅', 'mjx-break', px(widest), '0 px', widest < 0.15)
    }
    const breaks = doc.querySelectorAll('mjx-container:not([display]) > mjx-break[newline]')
    if (breaks.length) {
      const count = [...breaks].filter(node => {
        const prev = node.previousElementSibling
        const before = prev?.matches('[prebreak]') ? prev.previousElementSibling : prev
        const after = node.nextElementSibling
        return before && after && before.getBoundingClientRect().top < after.getBoundingClientRect().top
      }).length
      add('明示した改行', 'mjx-break', count + ' 件', breaks.length + ' 件')
    }
  } else {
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
    // Report actual script sizes without assuming a particular font's
    // scaling factors or the browser's minimum readable size.
    const power = 'math:not([display="block"]) > msup:only-child'
    const exponent = first(power + ' > mi:not([mathvariant]) + mi')
    const grouped = first(power + ' > mi:not([mathvariant]) + mrow > mi:only-child')
    const nested = first(power + ' > mrow:last-child > msup > :last-child')
    const gap = config.noScriptGap || !CSS.supports('display', 'math')
      ? 0 : sheet === 'math-stix2.css' ? 0.1 : 0.18
    if (exponent) {
      add('指数の文字', 'font-size', px(size(exponent)))
      length('指数の前余白', exponent, 'margin-inline-start', size(exponent), gap)
    }
    if (grouped) {
      const row = grouped.parentElement
      add('波括弧で囲んだ指数の文字', 'font-size', px(size(grouped)))
      length('波括弧で囲んだ指数の前余白', row, 'margin-inline-start', size(row), gap)
    }
    if (nested) add('指数の中の上付き文字', 'font-size', px(size(nested)))
    if (CSS.supports('hanging-punctuation', 'none')) {
      add('句読点のぶら下げ', 'hanging-punctuation', style(root).hangingPunctuation, 'none')
    }
    const hooks = doc.querySelectorAll('.math-layout-prime, .math-layout-msup-bar, .math-layout-integral')
    if (config.classes || hooks.length) add('対象クラス', 'layoutClass', hooks.length + ' 件')
    const labeled = doc.querySelectorAll('math[display="block"] > mtable > mlabeledtr')
    for (const [index, row] of labeled.entries()) {
      const [number, ...cells] = [...row.children].map(td => td.getBoundingClientRect())
      const below = number.top >= Math.max(...cells.map(r => r.bottom)) - 1
      const after = number.left >= Math.max(...cells.map(r => r.right)) - 1
      const before = number.right <= Math.min(...cells.map(r => r.left)) + 1
      const position = !number.width ? '非表示' : below ? '下段' : after ? '右側' : before ? '左側' : '重なり'
      const narrow = row.parentElement.getBoundingClientRect().width < 24 * size(row.parentElement)
      const label = [...row.firstElementChild.children].map(cell => cell.textContent).join('').trim()
      const key = '式番号 ' + (label || (index + 1) + ' 件目')
      add(rows.has(key) ? key + '（' + (index + 1) + ' 件目）' : key, 'mlabeledtr', position, narrow ? '下段' : '右側')
    }
    const tables = doc.querySelectorAll('math[display="block"] > mtable[columnalign="right left"]')
    for (const [index, aligned] of tables.entries()) {
      const suffix = tables.length === 1 ? '' : '（' + (index + 1) + ' 式目）'
      if (aligned.matches('math[display="block"] > :only-child:not(:has(> mlabeledtr))')) {
        add('番号なしの複数行式' + suffix, 'overflow-x', style(aligned).overflowX, 'auto')
      }
      const right = [...aligned.querySelectorAll(':scope > :is(mtr, mlabeledtr) > mtd:last-child')]
        .filter(td => td.previousElementSibling && !td.previousElementSibling.matches('[id^="mjx-eqn"]'))
      if (right.length > 1) {
        const starts = right.map(td => td.getBoundingClientRect().left)
        const delta = Math.max(...starts) - Math.min(...starts)
        add('右列の開始位置の差' + suffix, 'mtd', px(delta), '0 px', delta <= 1)
        // Equal column starts alone can miss a short expression aligned
        // to the wrong side. Ignore empty left cells in continuation rows.
        const ends = right.map(td => td.previousElementSibling).filter(td => td.childElementCount)
        const unused = ends.map(td => {
          const edge = td.getBoundingClientRect().right - parseFloat(style(td).paddingInlineEnd)
          return edge - Math.max(...[...td.children].map(child => child.getBoundingClientRect().right))
        })
        if (unused.length) add('左辺の右端の空き' + suffix, 'mtd', px(Math.max(0, ...unused)))
      }
      if (right.length && aligned.matches('[columnspacing="0em"], [columnspacing="0"]')) {
        const gaps = right.map(td => parseFloat(style(td.previousElementSibling).paddingInlineEnd) +
          parseFloat(style(td).paddingInlineStart))
        add('列間のセル余白' + suffix, 'padding-inline', px(Math.max(...gaps)), '0 px')
      }
    }
  }
  if (block) {
    const targets = [...doc.querySelectorAll(svg ? 'mjx-container[display="true"]' : 'math[display="block"], math > mtable')]
    const excess = Math.max(...targets.map(node => node.scrollWidth - node.clientWidth))
    add('式内の横スクロール量', '', px(excess))
    const vertical = Math.max(...targets.map(node => node.scrollHeight - node.clientHeight))
    add('式内の縦スクロール量', '', px(vertical), '0 px', vertical <= 1)
  }
  const pageExcess = Math.max(0, doc.documentElement.scrollWidth - bodyWidth)
  add('本文からのはみ出し', '', px(pageExcess), '0 px', pageExcess <= 1)
  return rows
}
