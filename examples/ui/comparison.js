const byId = id => document.getElementById(id)
const controls = byId('controls')
const compare = byId('compare')
const format = byId('format')
const font = byId('font')
const picker = byId('case')
const number = i => String(i + 1).padStart(2, '0')
const labels = { newcm: 'NewCM', stix2: 'STIX Two Math', system: '既定フォント', file: '手元のフォント' }
const comparisonNames = {
  css: ['配布 CSS なし', '配布 CSS あり'],
  font: [labels.newcm, labels.stix2],
  output: ['MathML', 'SVG'],
  spacing: ['前後の余白なし', '配布 CSS の既定値'],
  superscript: ['上付きの前余白なし', '配布 CSS の既定値'],
  mode: ['browser', 'mathjax'],
  compact: ['整形用空白あり', '整形用空白なし'],
  classes: ['クラスなし', 'クラスあり'],
}
const letters = ['A', 'B']
let panes = []
let ready = false
let pending
let current = 0

function element(tag, text) {
  const node = document.createElement(tag)
  node.textContent = text
  return node
}

// Use the same numbering in the wide navigation, mobile picker and local URL.
const links = mathSamples.map(({ title, group }, i) => {
  if (mathSamples[i - 1]?.group !== group) {
    byId('contents').append(element('h2', group), document.createElement('ol'))
    const options = document.createElement('optgroup')
    options.label = group
    picker.append(options)
  }
  const link = element('a', title)
  link.href = '#' + number(i)
  link.prepend(element('span', number(i)))
  const item = document.createElement('li')
  item.append(link)
  byId('contents').lastElementChild.append(item)
  picker.lastElementChild.append(new Option(number(i) + ' ' + title, i))
  return link
})

function settings() {
  const mode = compare.value
  const canSelectFormat = ['css', 'font', 'spacing'].includes(mode)
  const svg = canSelectFormat && format.value === 'svg'
  const chooseFont = mode !== 'font'
  const mathOnly = !svg && mode !== 'output'
  byId('format-field').hidden = !canSelectFormat
  byId('font-field').hidden = !chooseFont
  for (const option of font.options) {
    option.disabled = !mathOnly && ['system', 'file'].includes(option.value)
  }
  if (font.selectedOptions[0].disabled) font.value = 'newcm'
  byId('local').hidden = !chooseFont || font.value !== 'file'
  const name = font.value
  const contexts = {
    spacing: '和文の行内式の前後を A では 0、B では配布 CSS の 0.125em にします。見本 07 の変数の両側と、見本 19 の行頭や読点の直前を比べてください。',
    superscript: CSS.supports('display', 'math')
      ? '同じ書体と文字サイズで、A だけ上付きの前余白を 0 にします。見本 19 の F の右肩と指数、T の上下の添字を比べてください。'
      : 'このブラウザーでは配布 CSS の上付きの補正が働かないため、A と B の位置は同じです。',
    classes: 'B の黄色は見本用の強調です。配布 CSS だけではクラスに色や拡大率は付きません。見本 08 で 3 種類の対象を確認できます。',
    compact: 'B だけ mathml.block.compact を true にして、独立式の整形用の改行と字下げを省きます。見本 05 で式の字間と横スクロール量を比べてください。',
    mode: '同じ CSS を適用し、MathML の出力方法だけを変えます。見本 10 では数式用の文字と属性の違いを確認できます。',
    output: 'MathML はブラウザーが組版します。SVG の字形と改行位置は変換時に決まります。',
  }
  byId('context').textContent = contexts[mode] || (svg
    ? 'SVG の字形は生成済みです。CSS は外枠の配置と、行内式の画像どうしの空きや改行を制御します。'
    : chooseFont && ['file', 'system'].includes(name)
      ? 'math-newcm.css を読み込み、見本用の CSS で font-family のみ変更します。' : '')

  const variant = { mode: 'mathjax', compact: 'compact', classes: 'classes' }[mode] ?? 'mathml'
  return letters.map((letter, i) => {
    const isSVG = mode === 'output' ? i === 1 : svg
    const face = chooseFont ? name : ['newcm', 'stix2'][i]
    const withCSS = mode !== 'css' || i === 1
    const sheet = !withCSS ? '' : 'math-' + (isSVG ? 'svg' : face === 'stix2' ? 'stix2' : 'newcm') + '.css'
    const key = isSVG ? face : i === 0 ? 'mathml' : variant
    return {
      letter, name: comparisonNames[mode][i], sheet, svg: isSVG, font: face, classes: mode === 'classes',
      zeroMargin: mode === 'spacing' && i === 0,
      noScriptGap: mode === 'superscript' && i === 0,
      html: mathSamples[current][key] ?? mathSamples[current].mathml,
    }
  })
}

function spacingOverride(config) {
  if (config.noScriptGap) return '--math-superscript-gap'
  if (config.zeroMargin) return config.svg ? '--math-svg-inline-margin-inline' : '--math-inline-margin-inline'
}

async function loadFont(doc, config, selected) {
  const { font, svg, sheet } = config
  if (svg) return labels[font] + ' の SVG パスを使用'
  if (!sheet) return 'ブラウザーの既定フォント'
  if (font === 'system') return '既定フォントに変更'
  if (font === 'file') {
    if (!selected) throw new Error('ファイル未選択・既定フォントで表示')
    const face = new doc.defaultView.FontFace('preview-math', await selected.arrayBuffer())
    doc.fonts.add(await face.load())
    return selected.name + ' を読み込み済み'
  }
  const faces = await doc.fonts.load('20px custom-math', 'x')
  if (!faces.length) throw new Error('No matching font')
  return labels[font] + ' を読み込み済み'
}

// Each iframe is a fresh document. The page CSS cannot select its math nodes.
// Only the project's pre-rendered fixture HTML goes into srcdoc.
async function renderPane(pane) {
  const { el, frame, config } = pane
  const { sheet, svg, font, letter, name, classes } = config
  const selected = byId('file').files[0]
  el.querySelector('.letter').textContent = letter
  el.querySelector('.name').textContent = name
  byId('col' + letter).textContent = letter + '　' + name
  const caption = letter + ' ' + name + ' ｜ ' + mathSamples[current].title
  frame.title = caption
  const override = sheet && !svg && ['file', 'system'].includes(font)
    ? 'body math { font-family: ' + (font === 'file' ? 'preview-math, math' : 'math') + ' }' : ''
  const highlight = classes ? '.math-layout-prime, .math-layout-integral, .math-layout-msup-bar { background: #ffe599 }' : ''
  const loaded = new Promise(resolve => { frame.onload = resolve })
  frame.srcdoc = `<!doctype html><html lang="ja"><head><meta charset="utf-8"><style>
    /* Use the same black on white in both panes so thin scripts and SVG
       strokes stay legible without changing the fonts or their metrics. */
    body { margin: 0; color: #000; background: #fff; font: 1rem/1.9 "Yu Mincho", "Hiragino Mincho ProN", serif; hanging-punctuation: first }
    main { display: flow-root; padding-block: 1px }
    p { margin-block: .4rem }
    ul { padding-inline-start: 1.4rem }
    :where(.tracking, .tracking *) { letter-spacing: .16em }
    ${override}
    ${highlight}
  </style></head><body><main>${config.html}</main></body></html>`
  await loaded
  const doc = frame.contentDocument
  doc.title = caption
  const spacing = spacingOverride(config)
  if (spacing) doc.body.style.setProperty(spacing, '0')
  doc.body.classList.toggle('tracking', byId('tracking').checked)
  const info = el.querySelector('.font-info')
  if (sheet) {
    const link = doc.createElement('link')
    link.rel = 'stylesheet'
    link.href = new URL('../style/' + sheet, location.href).href
    pane.loaded = await new Promise(resolve => {
      link.onload = () => resolve(true)
      link.onerror = () => resolve(false)
      doc.head.append(link)
    })
    if (!pane.loaded) {
      info.textContent = 'CSS ファイルのパスを確認してください。'
      return
    }
  }
  try {
    info.textContent = await loadFont(doc, config, selected)
  } catch {
    info.textContent = (font === 'file' && !selected ? 'ファイル未選択' : labels[font] + ' を読み込めません') + '・既定フォントで表示'
    info.dataset.state = 'warn'
  }
  await doc.fonts.ready
}

function measure(pane) {
  const { frame, el, config } = pane
  const doc = frame.contentDocument
  const main = doc.querySelector('main')
  // Descenders in unstyled fractions can extend below the main box.
  // Measure the body so a vertical scrollbar doesn't narrow just one pane.
  const height = Math.max(Math.ceil(main.getBoundingClientRect().height), doc.body.scrollHeight)
  const extra = doc.documentElement.scrollWidth > doc.body.clientWidth ? 20 : 0
  frame.style.blockSize = height + extra + 2 + 'px'
  pane.rows = inspectSample(doc, config)
  el.querySelector('.pixels').textContent = pane.rows.get('本文幅').value
  const status = el.querySelector('.status')
  if (!config.sheet) {
    status.textContent = doc.querySelector('mlabeledtr')
      ? '比較用・式番号の配置が崩れる場合があります' : '比較用・数式用の CSS なし'
    return
  }
  const checked = [...pane.rows.values()].filter(row => row.checked)
  const ok = checked.filter(row => !row.error).length
  const success = pane.loaded && checked.length > 0 && ok === checked.length
  status.dataset.state = success ? 'ok' : 'warn'
  const link = element('a', config.sheet)
  link.href = '../style/' + config.sheet
  link.target = '_blank'
  link.rel = 'noopener'
  const result = !pane.loaded ? '読み込み失敗' : (success ? '適用を確認' : '要確認') + ' ' + ok + '/' + checked.length
  status.replaceChildren(link, '　' + result)
}

function showReadings() {
  const [a, b] = panes.map(pane => pane.rows)
  const body = byId('rows')
  const differencesOnly = byId('diff').checked
  const keys = new Set([...a.keys(), ...b.keys()])
  body.replaceChildren()
  for (const key of keys) {
    const values = [a.get(key), b.get(key)]
    const changed = values[0]?.value !== values[1]?.value
    if (!changed && differencesOnly && !values.some(row => row?.error)) continue
    const tr = body.insertRow()
    tr.classList.toggle('changed', changed)
    const heading = element('th', key)
    heading.scope = 'row'
    const prop = (values[0] || values[1]).property
    if (prop) heading.append(element('small', prop))
    tr.append(heading)
    for (const row of values) {
      const td = tr.insertCell()
      td.textContent = row?.value ?? '—'
      if (row?.error) td.append(element('small', '期待値　' + row.error))
      else if (row?.checked) {
        const tick = element('span', '✓')
        tick.setAttribute('aria-hidden', 'true')
        tick.className = 'tick'
        const text = element('span', '（期待値と一致）')
        text.className = 'sr'
        td.append(tick, text)
      }
    }
  }
  const message = !body.rows.length ? '計測値に差はありません。' :
    panes.some(p => p.config.sheet && !p.loaded) ? 'CSS を読み込めません。style フォルダーを確認してください。' :
    panes.some(p => [...p.rows.values()].some(row => row.error)) ? '期待値と異なる項目があります。' : ''
  if (byId('message').textContent !== message) byId('message').textContent = message
}

function showMarkup() {
  if (!byId('markup').open) return
  const config = panes[byId('side').selectedIndex].config
  const { sheet, html } = config
  const link = sheet ? `<link rel="stylesheet" href="../style/${sheet}">\n\n` : ''
  const spacing = spacingOverride(config)
  const override = spacing ? `<style>body { ${spacing}: 0; }</style>\n\n` : ''
  byId('html').textContent = link + override + '<main lang="ja">\n' + html + '</main>'
}

function updateLayout() {
  const slider = byId('width')
  const width = slider.value + ' px'
  byId('value').textContent = width
  slider.setAttribute('aria-valuetext', width)
  byId('panes').style.setProperty('--measure', slider.value + 'px')
  byId('panes').classList.toggle('stack', byId('stack').checked)
  scheduleMeasurement()
}

// Font loads and window resizes can change geometry without changing controls.
function scheduleMeasurement() {
  if (!ready) return
  cancelAnimationFrame(pending)
  pending = requestAnimationFrame(() => {
    if (!ready) return
    const tracking = byId('tracking').checked
    for (const pane of panes) {
      pane.frame.contentDocument.body.classList.toggle('tracking', tracking)
    }
    for (const pane of panes) measure(pane)
    showReadings()
  })
}

async function render() {
  ready = false
  observer.disconnect()
  const sample = mathSamples[current]
  document.title = sample.title + ' ｜ 数式の組版比較'
  picker.value = current
  links.forEach((link, i) => {
    if (i === current) link.setAttribute('aria-current', 'page')
    else link.removeAttribute('aria-current')
  })
  byId('previous').disabled = current === 0
  byId('next').disabled = current === links.length - 1
  byId('number').textContent = number(current)
  byId('title').textContent = sample.title
  byId('note').textContent = sample.note
  byId('source').textContent = sample.source
  const next = settings().map(config => {
    const el = byId('pane').content.firstElementChild.cloneNode(true)
    return { el, frame: el.querySelector('iframe'), config }
  })
  panes = next
  byId('message').textContent = ''
  byId('rows').replaceChildren()
  byId('panes').replaceChildren(...panes.map(pane => pane.el))
  showMarkup()
  updateLayout()
  try {
    await Promise.all(next.map(renderPane))
    if (next !== panes) return
    ready = true
    for (const { frame } of panes) observer.observe(frame.contentDocument.querySelector('main'))
    scheduleMeasurement()
  } catch {
    if (next === panes) byId('message').textContent = '表示に失敗しました。原稿を再生成してページを読み直してください。'
  }
}

const observer = new ResizeObserver(scheduleMeasurement)
function navigate() {
  current = Number(location.hash.slice(1)) - 1
  if (!links[current]) current = 0
  render()
  // Keep the selected entry in view when opening a late sample by URL
  // or following the arrows through the scrollable list.
  links[current].scrollIntoView({ block: 'nearest' })
  window.scrollTo(0, 0)
}
picker.onchange = () => { location.hash = number(Number(picker.value)) }
byId('previous').onclick = () => { location.hash = number(current - 1) }
byId('next').onclick = () => { location.hash = number(current + 1) }
byId('reset').onclick = () => {
  controls.reset()
  byId('diff').checked = false
  byId('side').selectedIndex = 0
  render()
}
byId('diff').onchange = () => { if (ready) showReadings() }
byId('markup').ontoggle = showMarkup
byId('side').onchange = showMarkup
for (const control of [compare, format, font, byId('file')]) control.onchange = render
for (const id of ['width', 'stack', 'tracking']) byId(id).oninput = updateLayout
window.addEventListener('resize', scheduleMeasurement)
window.addEventListener('hashchange', navigate)
navigate()
