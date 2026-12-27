# MathML Core 整合ノート

このプラグインは既定で **Presentation MathML** を出力します。ブラウザーで書体を再現しやすいよう、一部の文字を Unicode に変換します。MathML Core の範囲を超える要素も出力に残るため、必要に応じて `mathml.report` で調べます。[English](../en/mathml-core-interop-notes.md)

## 出力形式とモード

- `mathjax.output` は行内式と独立式に共通です。既定の `'mathml'` で `<math>` を、`'svg'` で MathJax の `<mjx-container>` に入った SVG を出力します。
- `mathml.mode` で MathML の書体の扱いを選びます。`'browser'`（既定）と `'mathjax'` の 2 種類です。どちらも Node とブラウザーで使えます。`'strict'` を指定すると登録時にエラーになります。
- `mathml.report` は診断を有効にする独立した設定です。既定では無効です。

MathML の両モードで、既定では特定の MathJax メタデータを取り除き、読みやすいように改行と字下げを入れます。`mathjax.setDataAttrs`、`mathml.inline.compact`、`mathml.block.compact`、`mathml.layoutClass` で各処理を調整できます。[README のオプション一覧](../../README.md#options)も参照してください。

## MathML Core と書体の関係

[MathML Core の公開仕様](https://www.w3.org/TR/mathml-core/)と[編集草案](https://w3c.github.io/mathml-core/)では、`<mi>` の自動斜体を解除するために `mathvariant="normal"` を使います。それ以外の数学用の書体には、対応する Unicode 文字を使う方法が示されています。

従来の `mathvariant` の扱いがブラウザーによって異なる背景は、[MathML Core の実装に関する参考資料](manual-rendering-checks.md#mathml-core-の実装に関する参考資料)にある W3C の議事録と WebKit の開発報告を参照してください。

## 書体の変換例

[見本 10](../../examples/index.html#10) の「MathML のモード」で、同じ原稿から生成した HTML と画面上の字形を比較できます。以下では文字参照を復号し、書体に関係する部分だけを示します。

| TeX | `browser`（既定） | `mathjax` |
| --- | --- | --- |
| `x` | `<mi>x</mi>` | 同左 |
| `\mathrm{x}` | `<mi mathvariant="normal">x</mi>` | 同左 |
| `\mathbb{R}` | `ℝ` | `R` に `mathvariant="double-struck"` |
| `\mathbf{F}` | `𝐅` | `<mi mathvariant="bold">F</mi>` |
| `\mathcal{A}` | `𝒜` に異体字セレクター U+FE00 を付加 | `A` に `mathvariant="script"` |
| `\mathfrak{g}` | `𝔤` | `g` に `mathvariant="fraktur"` |
| `\mathit{h}` | `ℎ` | `h` に `mathvariant="italic"` |

### `mathml: { mode: 'browser' }`

MathJax が生成したトークンに明示的な書体の指定があるときに、シリアライズ中に変換します。たとえば `\mathbb{R}` の出力には `<mi>&#x211D;</mi>` が含まれます。通常の `x` の自動斜体はブラウザーに任せます。

- 変換できたトークンからは `mathvariant`、`data-mjx-variant`、`data-mjx-mathvariant` を外します。`mathjax.setDataAttrs: true` でもこの処理を行います。
- 斜体を指定した 1 文字の `<mi>` に対応する Unicode 文字がない場合は、書体指定を外してブラウザーの処理に任せます。
- CSS で近似できるときは、たとえば `\mathbf{+}` なら `mathvariant="bold"` を残し、`style="font-weight: bold"` を加えます。
- 近似できない場合は従来の指定を残します。たとえば `\mathbb{+}` は `<mo mathvariant="double-struck">+</mo>` になります。実際の字形はブラウザーとフォントによって異なります。

### `mathml: { mode: 'mathjax' }`

このモードは上記の書体変換を省き、MathJax が出力する `mathvariant` を残します。配布 CSS は `bold` と `bold-italic` の表示を補います。書体の指定と表示結果は別々に確認してください。

## TeX パッケージと Core の範囲

`mathjax.texPackages` はその MarkdownIt インスタンスで使う TeX パッケージを選びます。指定したリストは既定のリストを置き換え、`base` は常に有効です。たとえば `[]` では `\cancel{x}` は `<merror>` になります。読み込み済みの拡張モジュールや、出力できる要素の種類を制限する設定ではありません。

既定の TeX パッケージでは、どちらの MathML モードでも次の構造が残ります。

- `\tag{1}` による式番号は `<mlabeledtr>` に入ります。[配布 CSS](mathml-css-notes.md) は外側の表で番号の位置を調整します。
- `\cancel{x}` には `<menclose>` を使います。配布 CSS は斜線を描き足しません。斜線が意味を持つ式では[見本 12](../../examples/index.html#12) で SVG と比較してください。

これらの構造は、文字の置き換えだけでは再現できません。信頼できない入力を変換するときは [README の安全対策](../../README.md#security-boundary)も参照してください。

## `mathml.report`

`md.render()` や `md.renderInline()` に渡した `env` の `mathmlReport` に、指摘のある式ごとに 1 件ずつ記録します。`tex` は区切り記号を除いて変換に渡した TeX、`display` は独立式なら `true`、`issues` はその式の指摘の配列です。

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'

const md = mdit().use(plugin, { mathml: { report: true } })
const env = {}
md.render('$\\mathbf{+}$', env)

console.log(env.mathmlReport)
/*
[
  {
    tex: '\\mathbf{+}',
    display: false,
    issues: [
      { type: 'style-fallback-mathvariant', element: 'mo', value: 'bold' }
    ]
  }
]
*/
```

| `type` | 確認すること |
| --- | --- |
| `math-error` | MathJax が `<merror>` を出力しました。TeX の構文と有効な TeX パッケージを確認します。 |
| `non-core-element` | 要素名がプラグインの Core 要素一覧にありません。式番号や取り消し線の表示を確認します。 |
| `nested-mathsize` | `mathsize` を持つ要素の内側で、さらに `mathsize` が指定されています。`value` は内側、`ancestorValue` は最も近い外側の指定です。 |
| `legacy-mathvariant` | 出力に `normal` 以外の `mathvariant` が残っています。 |
| `style-fallback-mathvariant` | `browser` で Unicode の代わりにインライン CSS を加えました。 |
| `unsupported-mathvariant` | `browser` の変換表に書体名がありません。 |
| `unconverted-mathvariant` | `browser` が認識する書体ですが、対象の文字に Unicode 変換も CSS による近似も適用できませんでした。 |

- `$\tiny x, \small x, \large x$` のように文字サイズを続けて指定すると、相対サイズが入れ子になります。同じ基準で大きさを比べるには `${\tiny x}, {\small x}, {\large x}$` のようにグループを分けます。[見本 11](../../examples/index.html#11) も参照してください。
- 同じ式で同じ指摘が繰り返される場合はまとめます。書体変換の指摘は先に並びます。元の書体名と出力された値が異なる場合は両方を記録することがあります。たとえば `\mathcal{+}` では `-tex-calligraphic` と `script` です。
- 式ごとの記録は変換順に並びます。ブロック解析が行内解析より先なので、独立式が原稿の先頭にある行内式より先に記録されることがあります。
- 有効時は解析のたびに配列を初期化します。SVG では空の配列になります。無効時は呼び出し側の `env.mathmlReport` を変更しません。

指摘が空でも、TeX や表示の正しさを保証するわけではありません。たとえば既定のパッケージでは、未定義の命令が `<merror>` を伴わず `<mtext>` に残ることがあります。

## 変換処理の出典

[プラグインの実装](../../script/math-tex-to-mathml-core.js)の Unicode 対応表と CSS による近似は、MathJax 公式の [Convert Mathvariant to Unicode](https://docs.mathjax.org/en/v4.0/advanced/synchronize/filters.html#convert-mathvariant-to-unicode) の例を基にしています。対応表と変換処理はプラグイン内に実装しています。[MathJax 本体](https://github.com/mathjax/MathJax-src)と[公式文書](https://github.com/mathjax/MathJax-docs)のライセンスは Apache-2.0 です。
