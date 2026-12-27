# MathML CSS ノート

ブラウザーが `<math>` を組版するページで、配布 CSS を選び、本文のデザインに合わせて調整するためのノートです。[English](../en/mathml-css-notes.md)

## 配布 CSS の評価と懸案

**和文中の数式や式番号を含むページでは、配布 CSS の使用を勧めます。** 本文の字間や句読点のぶら下げが数式に及ぶのを抑え、式番号の領域を確保します。文字の形や上付き文字の大きさは、主にブラウザーと数式フォントが決めます。

MathML には [math-newcm.css](../../style/math-newcm.css) と [math-stix2.css](../../style/math-stix2.css) のどちらか一方を読み込みます。両方とも同じ `custom-math` という名前でフォントを定義します。フォント本体は同梱していません。ローカルのフォントを利用できない場合はブラウザーの数式用フォントに切り替わります。[フォントの選び方と自前配信](mathjax-font-notes.md)も参照してください。

SVG を使うページには [math-svg.css](../../style/math-svg.css) を読み込みます。MathML と SVG が混在するページでは MathML 用の 1 枚と併用できます。MathJax の CHTML 出力は対象外です。

プラグインを登録しても CSS は自動で読み込まれません。0.5.0 からは、この 3 枚のパスをパッケージの `exports` に明記しています。CSS に対応したバンドラーでは、画面側の JavaScript から必要なものを読み込めます。静的な HTML では従来どおり、配信先の CSS を `<link>` で指定します。

```js
import '@peaceroad/markdown-it-math-tex-to-mathml/style/math-newcm.css'
```

### 組版の評価

游明朝 16 px の本文に NewCM と STIX Two Math を合わせた見本では、**行内の MathML は本文の 1.05 倍、独立式は 1.2 倍**が読みやすいと判断しました。和文では式の前後をそれぞれ 0.125em 空けると、短い変数を見分けやすく、文のつながりも保てます。原稿に半角空白を入れると広く感じます。本文の書体を変えたら、[見本 07](../../examples/index.html#07) で変数、立体の単位、数字を本文と比べてください。

| 確認したいこと | 評価と残る制約 | 見本 |
| --- | --- | --- |
| 上付き・下付き | `a^b` と `a^{b}` の指数は同じ大きさに見えます。NewCM の `j^2` や `k^j` は右肩が近いものの、すべての指数をさらに離すと `x_i^j` の上下の添字が横にずれて見えます。小さい本文では入れ子の指数が読みづらくなります。 | [19](../../examples/index.html#19) |
| プライム・積分 | プライムは 1 本から 3 本まで判別でき、積分の上下限と次の文字にも空きがあります。積分の後ろを一律に詰めると、長い下限に文字が重なるおそれがあります。 | [08](../../examples/index.html#08)・[20](../../examples/index.html#20)・[21](../../examples/index.html#21) |
| 分数・根号・行列 | 分数と前後の行の間に空きがあり、根号と行列の括弧は中身の高さに合わせて伸びました。分子と分母の両方に添字がある場合は、独立式のほうが読みやすくなります。 | [03](../../examples/index.html#03)・[22](../../examples/index.html#22) |
| 式番号 | 単独の式と 2 列の `align` では、幅が 24em 未満になると番号を下段に移します。揃え位置が複数組ある場合は番号を各行の末尾に置くため、行をまたいで全列が揃うとは限りません。 | [01](../../examples/index.html#01)・[02](../../examples/index.html#02)・[18](../../examples/index.html#18) |
| 複数行の式 | 左辺の長さが異なる見本でも等号が縦に揃いました。幅の狭い段では、式だけを横にスクロールして両端まで読めるかを確認します。SVG は番号も画像の一部です。 | [04](../../examples/index.html#04)・[13](../../examples/index.html#13)・[14](../../examples/index.html#14) |
| 番号付きの式の字間 | Firefox では、絶対値の縦棒や括弧の周囲に出力整形用の空白が見えることがあります。「独立式の整形用空白」で `mathml.block.compact: true` を試してください。既定値は `false` です。 | [05](../../examples/index.html#05)・[15](../../examples/index.html#15)・[17](../../examples/index.html#17) |
| 行内式の改行 | 長い和は Chrome で本文幅を超えました。Firefox では短い式でも閉じ記号の直前で改行されることがあります。式の切れ目が意味を左右するときは、独立式で `aligned` などを使います。 | [20](../../examples/index.html#20)・[23](../../examples/index.html#23) |
| 取り消し線 | `\cancel{x}` の斜線はブラウザーの `menclose` 対応に依存します。CSS の判定がすべて通っても斜線が見えない場合があるので、式の意味に関わる場合は SVG と見比べます。 | [12](../../examples/index.html#12) |

[ブラウザー別の実測結果と確認手順](manual-rendering-checks.md)に、検証環境とブラウザー各社の変更点を記録しています。数式フォントや上付き文字の調整を見直すときは、[MathML Core の実装に関する参考資料](manual-rendering-checks.md#mathml-core-の実装に関する参考資料)も参照してください。

macOS と iOS の Safari では、[二重縦線](../../examples/index.html#03)、[関数名の直後の括弧](../../examples/index.html#09)、[長い複数行の式](../../examples/index.html#14) が再確認の対象です。

## 本文に合わせた調整

行内の MathML は、数字や欧文小文字の高さを本文に近づけるため、既定で `1.05em` にしています。釣り合いは本文と数式の書体の組み合わせで変わります。[見本 07](../../examples/index.html#07) の立体の x と数字を本文と見比べてください。式全体の倍率を変えると上付き・下付き文字の大きさも変わります。

和文では [見本 07](../../examples/index.html#07) の `変数$x$と` のように、行内式の前後を空けずに書きます。`<html lang="ja">` や `<p lang="ja-JP">` の中では、短い変数を本文から読み分けやすいように、MathML と SVG の行内式の両側にそれぞれ `0.125em` の空きを取ります。本文が 16 px なら、片側は MathML で約 2.1 px、SVG で 2 px です。

判定には式ごとに `:lang(ja)` を使います。日本語のページでも `lang="en"` と指定した段落では空きを足しません。言語の指定がない場合も同様です。行頭や句読点の直前にも余白が付き、原稿に半角空白があればその分も加わります。「行内式の前後の余白」で折り返しを比較できます。

通常は `margin-inline` で余白を取ります。Firefox では行末の MathML の後ろにマージンだけがはみ出すことがあるため、`@supports (-moz-appearance: none)` の中で日本語の行内 MathML に限って `padding-inline` に切り替えます。背景色を指定した場合はこの空きにも色が付きます。SVG の余白は、画像が複数に分かれても式全体の外枠にだけ付きます。

原稿にすでに空白を入れている場合などは、記事側で余白を調整できます。次の指定は、記事内のどの言語でも追加の空きをなくします。

```css
article {
  --math-inline-margin-inline: 0;
  --math-svg-inline-margin-inline: 0;
}
```

| 調整箇所 | カスタムプロパティ | 既定値 |
| --- | --- | --- |
| 行内式の文字サイズ | `--math-inline-font-size` | `1.05em` |
| MathML の行内式の前後の余白 | `--math-inline-margin-inline` | 日本語 `0.125em`、その他 `0` |
| 識別子の上付きに足す横の空き（`display: math` 対応時） | `--math-superscript-gap` | NewCM 用 `0.18em`、STIX Two Math 用 `0.1em` |
| 独立式の文字サイズ | `--math-block-font-size` | `1.2em` |
| 独立式の上下の余白 | `--math-block-margin-block` | `1.5em` |
| 外側の数式表の各セルの上下の余白 | `--math-block-line-margin-block` | `0.5em` |
| 式番号の後ろの余白 | `--math-block-label-margin-inline-end` | `0.15em` |
| SVG の行内式の前後の余白 | `--math-svg-inline-margin-inline` | 日本語 `0.125em`、その他 `0` |
| SVG の独立式の上下の余白 | `--math-svg-block-margin-block` | `1.5em` |

0.4.0 の設定に戻す場合は、行内の MathML を `1.15em`、両形式の行内式の前後を `0.15em`、独立式の上下を `2em` にします。行内式の余白の基準は式自身の文字サイズです。式の内側の空きは原稿で調整します。たとえば `12\,\text{m/s}` では単位を一続きに組みます。`12\,\mathrm{m}/\mathrm{s}` ではブラウザーが除算記号の前後にも空きを入れます。

単独の式と 2 列の `align` では、外側の `mtable` の幅が **24em 未満**になると式番号が下段に移ります。`em` の基準はコンテナー自身の文字サイズです。[CSS Conditional Rules 6.1 節](https://www.w3.org/TR/css-conditional-5/) でこの規則を確認できます。本文が 16 px、独立式が 1.2 倍の場合は 460.8 px が境目です。独立式の文字サイズを変えたときは、狭い段組みでも番号の位置を確認してください。

## MathML Core の既定のスタイル

MathML Core は、トップレベルの `<math>` 要素に対して user-agent stylesheet の既定値を定義しています。そこでは、周囲の本文から漏れてくると困る text 系プロパティが reset されます。

MathML Core の UA stylesheet は、`<math>` に対して少なくとも次を設定します。

- `direction: ltr`
- `text-indent: 0`
- `letter-spacing: normal`
- `line-height: normal`
- `word-spacing: normal`
- `font-family: math`
- `font-size: inherit`
- `font-style: normal`
- `font-weight: normal`
- `math-style: compact`

これが重要な理由は次のとおりです。

- 数式レイアウトに本文用の indentation や spacing が漏れるべきではない
- 数学フォントを使うことが良い数式描画に重要
- 段落では自然な typography が、数式では不自然になることが多い

参照:

- MathML Core, top-level `<math>`: <https://www.w3.org/TR/mathml-core/#the-top-level-math-element>
- MathML Core, user-agent stylesheet: <https://www.w3.org/TR/mathml-core/#user-agent-stylesheet>

MathML Core は、MathML 要素上の `dir` 属性を CSS の `direction`
プロパティに対応づける presentational hint としても定義しています。
このため、author CSS で単純に `math { direction: ltr; }` と固定すると、
明示的な `dir="rtl"` を持つ数式を潰しうります。

このプロジェクトでは、Core の既定値は `dir` が無いときだけ mirror し、
`math[dir="ltr"]` / `math[dir="rtl"]` を明示して、MathML 側の属性を
author CSS でも尊重する形にしています。

MathML Core は、`<math display>` と `math-style` の対応も定義しています。

- 既定 / `display="inline"` -> `math-style: compact`
- `display="block"` -> `math-style: normal`

このプロジェクトでは、ここも視覚テーマではなく math layout model の一部と
考えて、author level で mirror しています。

## author-level baseline がなお必要な理由

理屈の上では、ブラウザの UA stylesheet が MathML を本文 typography から守ってくれるはずです。

ただし実際には、次のような理由でまだ崩れます。

- `article * { ... }` のような広い author CSS
- サイト全体の inherited typography
- ブラウザごとの MathML/CSS 相互作用の差
- Safari / WebKit とフォントの組み合わせによる問題

そのため、このプロジェクトでは shared な MathML source を 2 層に分けています。

- `style-src/math-mathml-base.css`
- `style-src/math-mathml-presentation.css`

これを元に、公開用の次の CSS を生成します。

- `style/math-newcm.css`
- `style/math-stix2.css`

build は以下です。

```sh
npm run build:styles
```

## iOS / WebKit の括弧問題で分かったこと

iOS Safari / iOS Chrome で、次のような式が崩れる問題に遭遇しました。

- `\text{MSA}(`
- `\operatorname{MSA}(`

症状は、開き括弧 `(` が前の文字にめり込んで見える、というものです。

切り分けを進めた結果、トリガーとしてかなり強かったのがこれでした。

- `hanging-punctuation`

MathML subtree にこれを入れると、症状が止まりました。

```css
math,
math * {
  hanging-punctuation: none;
}
```

なぜ効くのか:

- `hanging-punctuation` は継承プロパティ
- 適用対象が広い
- `first` では開き括弧や引用符を hanging 対象にできる
- MathML ではその hanging が「見た目上の重なり」として現れやすい

参照:

- MDN `hanging-punctuation`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/hanging-punctuation>

## baseline として重要だと考えているルール

このプロジェクトの baseline は大きく 3 層です。

1. MathML Core に近い reset
2. 現代の本文 typography leakage を止める追加ガード
3. 共通の project theme / layout defaults

### MathML Core に近い reset

次の reset は、MathML Core の UA stylesheet とかなり近いものです。

```css
math {
  math-style: compact;
  text-indent: 0;
  line-height: normal;
  font-family: math;
  font-size: inherit;
  font-style: normal;
  font-weight: normal;
}

math:not([dir]),
math[dir="ltr" i] {
  direction: ltr;
}

math[dir="rtl" i] {
  direction: rtl;
}

math[display="block" i] {
  math-style: normal;
}

math[display="inline" i] {
  math-style: compact;
}

math,
math * {
  letter-spacing: normal;
  word-spacing: normal;
}
```

公開用の `math-newcm.css` / `math-stix2.css` では、この Core-aligned layer の上に
shared presentation layer を重ねて、`font-family: custom-math, math;` や少し強めの
font-size / margin、共有の layout/workaround を与えています。

### 本文からの継承と識別子の斜体

本文用の指定を数式内で解除した後、`mi` では MathML Core の自動斜体を復元します。

```css
math,
math * {
  hanging-punctuation: none;
  text-transform: none;
  text-autospace: no-autospace;
  font-kerning: auto;
  font-feature-settings: normal;
  font-variant-ligatures: normal;
  hyphens: manual;
}

math mi {
  text-transform: math-auto;
}

math mi[mathvariant="normal" i] {
  text-transform: none;
}
```

それぞれの意図:

- `hanging-punctuation: none`
  本文側の hanging punctuation を数式へ持ち込まない
- `text-transform: none`
  本文に指定した大文字・小文字への変換を数式内で解除します。スモールキャップの指定が残る場合は [`font-variant-caps`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-variant-caps) も確認します。
- `math mi { text-transform: math-auto; }`
  対応する 1 文字の識別子を数式用の斜体にします。複数文字の関数名には作用しません。[MathML Core 4.2 節](https://www.w3.org/TR/mathml-core/)
- `math mi[mathvariant="normal" i] { text-transform: none; }`
  `\mathrm{x}` のように立体を指定した識別子では自動斜体を解除します。[見本 07](../../examples/index.html#07) の 2 種類の `x` を比較してください。
- `font-kerning: auto`
  font 既定の kerning 挙動へ戻す
- `font-feature-settings: normal`
  本文用 OpenType feature が数式へ漏れるのを防ぐ
- `font-variant-ligatures: normal`
  ligature 方針の漏れを防ぐ
- `text-autospace: no-autospace`
  自動 spacing 系との相互作用を抑える。`text-autospace` は継承されるので、
  broad な本文 selector が MathML の子要素へ直接刺さるケースまで考えると、
  subtree guard にしておく価値があります
- `hyphens: manual`
  数式まわりでの自動 hyphenation の影響を避ける。これも
  `text-autospace` と同じく subtree 側で守る形にしてあります

### 共通の presentation / layout layer

公開用 stylesheet には、次の shared presentation/layout layer も入っています。

- `style-src/math-mathml-presentation.css`

これは MathML Core reset ではなく、project の visual default と
layout/workaround をまとめたものです。たとえば:

- `font-family: custom-math, math`
- inline/block の font-size と margin
- `\tag{}` 用の layout
- 本文幅を超えるブロック数式の横スクロール

`mathml.mode: 'mathjax'` などで残った `mathvariant="bold"` には太字と `text-transform: none`、`mathvariant="bold-italic"` には太字と斜体を指定します。二重線や花文字のような書体は、この CSS だけでは再現できません。[書体の変換例](mathml-core-interop-notes.md#書体の変換例)で両モードの出力を確認できます。

上付き文字の大きさと積分の前後の間隔はブラウザーと数式フォントに任せます。以前の `--math-letter-spacing`、ブラウザー別の倍率調整、積分後の負の余白を廃止しました。個別の調整が必要なら、`mathml.layoutClass` が出力するクラスにサイト側でスタイルを指定してください。

たとえば `a^b` の指数は `msup` 直下の `mi`、`a^{b}` では `mrow` 内の `mi` です。直下の文字にだけ倍率を指定すると、同じ指数でも原稿の書き方で大きさが変わります。`x_i^2` の上下の間隔や `x^{i^2}` の 2 段目の縮小率も書体やブラウザーで異なります。

Chrome で斜体の右肩と上付きが接することがあるため、`@supports (display: math)` の範囲で `msup` と `msubsup` の上付きに小さな横の空きを加えます。底が `mathvariant` のない `mi` の場合に限り、上付き側の文字サイズを基準にします。下付き、数字や演算子を底とする式、立体指定のある単位には加えません。

空きの既定値は読み込んだ CSS で決まります。フォールバックが起きても値は自動で変わりません。`display: math` への対応だけでは字形の接触の有無は分かりません。新しいブラウザーや別のフォントでは [見本 19](../../examples/index.html#19) の「上付きの前余白」で比べ、必要なら記事側で `--math-superscript-gap: 0` に戻せます。

[見本 20](../../examples/index.html#20) ではプライムの本数と縦棒の高さ、[見本 21](../../examples/index.html#21) では積分の上下限とその隣の文字を見ます。積分後の空きは上下限も含めた幅で決まります。上下限の短い式に合わせて後ろの文字を引き寄せると、別の式で数字や括弧に重なることがあります。[見本 22](../../examples/index.html#22) のように添字が分数の中で小さくなる場合は、行内に置く `\frac` と `\dfrac`、独立式を見比べます。行の高さを固定すると背の高い式の上下が欠けることがあります。

Chrome では、独立式に横スクロールを設定すると文字の上下が数式のボックスからはみ出し、縦スクロールも発生することがあります。直下に `mtable` がない式では上下の余白のうち 0.5em ずつを内側に確保します。この場合は `--math-block-margin-block` を 0 にしても、上下のパディングが 0.5em ずつ残ります。直下に `mtable` がある式では外側の表のセルに余白を取ります。

### 2 列の式の揃え方と式番号

外側の表に `columnalign="right left"` がある場合、左辺を右に、右辺を左に寄せます。ブラウザーによっては `text-align` だけではセル内の数式が動かないため、`justify-items` も指定します。[見本 14](../../examples/index.html#14) で長さの違う左辺を比べてください。等号が縦に揃っていても、短い左辺だけが離れて見えることがあります。

さらに MathJax が `columnspacing="0em"` または `"0"` を出力しているときは、演算子の空きに両側のセルのパディングが重なるため、隣り合う数式セルの向かい合う余白だけを取り除きます。先頭の番号、数式セルが 1 つの行、列間隔がゼロ以外の表、入れ子の行列の余白は保ちます。原稿の TeX 環境名が違っても、同じ構造なら同じ指定が効きます。

Firefox 162 では、番号のない長い `align` が `math` の `overflow-x: auto` だけでは収まらず、本文全体が横にスクロールしました。そこで、独立式の唯一の子が `mtable[columnalign="right left"]` で、直下に `mlabeledtr` がない場合に限り、表に `display: block` と `overflow-x: auto` を指定しています。入れ子の行列や番号付きの式には、この指定は及びません。

[見本 14](../../examples/index.html#14) の NewCM では、本文幅 240 px で本文のはみ出しが 86 px から 0 px に減りました。等号を揃えたまま式の中を横にスクロールできます。[ブラウザー別の実測結果と再確認の手順](manual-rendering-checks.md)も参照してください。

外側の `mlabeledtr` の先頭にある式番号には、式と別の領域を確保します。単独の式と 2 列の `align` では、式の表示領域が 24em 未満になると番号を次の行に移します。複数の揃え位置を持つ式では各行のセルを原稿順に並べ、番号は行末に置きます。行間での全列の位置合わせは保証しません。

番号が複数の `mtext` だけで構成される場合は、フレックス配置で要素間の字下げが余分な空白として見えるのを防ぎます。各要素内の文字列はそのままです。数式を含む番号は数式として組みます。式本体の字間に字下げが影響する場合は `mathml.block.compact` の有無を比較してください。

参照:

- MDN `letter-spacing`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/letter-spacing>
- MDN `word-spacing`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/word-spacing>
- MDN `font-kerning`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-kerning>
- MDN `text-autospace`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-autospace>

## 推奨 baseline

このプロジェクトの同梱 CSS を使わず、自前で raw MathML の baseline を引きたいなら、最小限の出発点としては次を勧めます。

```css
math,
math * {
  hanging-punctuation: none;
  letter-spacing: normal;
  word-spacing: normal;
  text-transform: none;
  text-autospace: no-autospace;
  font-kerning: auto;
  font-feature-settings: normal;
  font-variant-ligatures: normal;
  hyphens: manual;
}

math mi {
  text-transform: math-auto;
}

math mi[mathvariant="normal" i] {
  text-transform: none;
}

math {
  text-indent: 0;
  line-height: normal;
  font-family: custom-math, math;
  font-style: normal;
  font-weight: normal;
}

math:not([dir]) {
  direction: ltr;
}

math[dir="ltr" i] {
  direction: ltr;
}

math[dir="rtl" i] {
  direction: rtl;
}
```

ここで重要なのは、「大きな reset を 1 つ当てる」のではなく、問題になりやすいプロパティを明示的に止めることです。このほうが、何が効いているかを追いやすく、ブラウザ差の切り分けもしやすいです。

## `math` に対して全部を初期化しない理由

結論から言うと、`math` に対して全 CSS プロパティを一括で初期化するのは、良い baseline ではありません。

MathML Core は「すべてを reset しろ」とは言っておらず、数式レイアウトを壊しやすい text 系プロパティに絞って UA baseline を定義しています。たとえば `direction`, `text-indent`, `letter-spacing`, `word-spacing`, `line-height`, `font-family`, `font-style`, `font-weight` などです。

逆に、author level で一律に reset しないほうがよいものもあります。

- `color`
  数式は、特に明示しなければ周囲の本文色を継承してよいです。MathML Core でも、親の `color` を継承する例が示されています。
- `display`、`math-style`、`math-depth`、`math-shift`
  配布 CSS は `math` の `math-style` を行内式と独立式で切り替え、特定の表やセルの `display` を調整します。数式全体への一括指定は避け、`math-depth` と `math-shift` はブラウザーに任せています。
- `direction`
  `dir="rtl"` を持つ数式まで潰すような blanket reset は避けるべきです。Core の既定値を mirror するなら、`dir` が無いときだけに留めるのがよいです。

実務上も、`all: initial`, `all: unset`, `all: revert` のような一括 reset は blunt すぎます。

- `color` のように残したい継承まで消しやすい
- MathML Core の UA stylesheet を mirror するというより、別の reset ルールを上から押しつける形になりやすい
- `all` は `direction` すら対象にしないので、完全な解決にはならない
- 何が本当に効いているのかが分かりにくく、切り分けしづらい

このプロジェクトでよいと考えている方針は次です。

- 数式を壊しやすいプロパティだけを明示的に reset する
- プラットフォームが継承を期待しているものは残す
- browser-specific workaround は、実害が確認できたものだけを追加する

## `unset` や `all: revert` を使わない理由

この用途では `unset` はあまり良い道具ではありません。

継承プロパティに対して `unset` を使うと、実質的に `inherit` 側へ寄るため、「親の悪い値を受け継がないようにしたい」という目的に合いません。

また `all: revert` のような広い reset も、このプロジェクトではやりすぎです。

- 意図して残したい author styling まで消しやすい
- 何が本当に効いているのか分かりにくくなる
- デバッグしづらい

このプロジェクトでは、次の方針のほうが良いと判断しています。

- text 系で問題になりやすいプロパティだけを明示的に reset する
- browser workaround は、実際に症状が確認できたときだけ追加する

このプロジェクトでの具体例が `text-transform` です。

- まず `text-transform: none` で本文から継承した大文字・小文字への変換を解除する
- MathML Core に合わせて `mi` に `math-auto` を指定する
- `mathvariant="normal"` を指定した識別子には `text-transform: none` を適用する

## `math, math *` まで reset する理由

`math` だけ reset しても足りないことがあります。

たとえばページ側に次のような CSS があるとします。

```css
article * {
  hanging-punctuation: first;
}
```

この場合、`<math>` 自体を reset しても、`<mo>` や `<mtext>` に直接その値が刺さります。

そのため、このプロジェクトでは

- `math`
- `math *`

の両方を対象にしています。これは防御的ですが、意図的です。

## `mathml.layoutClass` で個別に調整する

既定では調整用のクラスを出力しません。`mathml: { layoutClass: true }` で、TeX の展開後に次の構造がある場合だけ既存の要素にクラスを追加します。両方の MathML モードで使えます。

- `math-layout-prime` は `′`、`″`、`‴`、`⁗` のいずれか 1 文字の `<mo>` に付きます。
- `math-layout-msup-bar` は `|x|^2` のように、底が縦棒 `|` の `<mo>`、上付きが `<mn>` の `<msup>` に付きます。`|x|^n` は対象外です。
- `math-layout-integral` は `\int_0^1` のように、底が `∫` の `<mo>` である `<msubsup>` に付きます。下限だけの積分や `<munderover>` は対象外です。

単一の文字列はプライム用です。カンマ区切りで位置を指定する場合、`',bar,integral'` ならプライムを省いて後の 2 種類だけにクラスを付けます。オブジェクトのキーは `prime`、`msupBar`、`integral` です。各値を `true` にするとその項目に既定名を使います。

配布 CSS はこれらのクラスにスタイルを指定しません。[見本 08](../../examples/index.html#08) の「クラスの有無」で B に付く黄色は見本専用です。クラスは既存の MathML 要素に追加するため、ラッパー要素や `data-mjx-*` は不要です。

## 式番号が消えたり左に寄ったりしたとき

配布 CSS は、独立式の外側の `mtable` にある `mlabeledtr` の先頭セルを `mtd[id^="mjx-eqn"]` で識別します。[見本 01](../../examples/index.html#01) で `\tag{1}` の出力と、実際のページに組み込まれた後の DOM を比べてください。

1. 式番号のセルと番号の文字列が出力されているかを確認します。`mathml.report` が `mlabeledtr` を報告する理由は [MathML Core 整合ノート](mathml-core-interop-notes.md) にあります。
2. HTML の後処理で `id` が削除されたり、先頭に別の文字列が付いたりすると、このセレクターは一致しません。`mathjax.setDataAttrs` が制御するのは MathJax の `data-*` です。番号の配置にこのオプションを有効にする必要はありません。
3. セルが残っている場合は、実際に適用された CSS と式の表示幅を確認します。`mathml.layoutClass` が追加するクラスはプライムや積分などの調整用で、式番号には不要です。

## トラブルシュートの順番

native MathML が崩れて見えるときは、MathML の木構造より先に CSS を疑うほうが効率的です。

見る順番としては次を勧めます。

1. まず punctuation/layout に直結する text 系
   - `hanging-punctuation`
   - `letter-spacing`
   - `word-spacing`
   - `line-height`
2. 次に本文から漏れやすい typography policy
   - `text-transform`
   - `font-feature-settings`
   - `font-variant-ligatures`
   - `font-kerning`
3. `article *` や `.content *` のような広い selector が当たっていないか
4. font 選択
   - 想定している数学フォントが本当に入っているか
   - browser が別の math-capable font へ fallback していないか
5. そのあとで MathML の構造を見る

実際には、serialized MathML 自体よりも、周囲の typography leakage のほうが支配的なことが珍しくありません。

## native MathML と SVG は CSS の責務が違う

MathML と SVG は、見た目上は同じ数式でも、CSS に求められる役割がだいぶ違います。

### native MathML

ブラウザがまだ layout を担当しているので、本文 typography から守る必要があります。

そのため MathML baseline には、

- spacing reset
- punctuation hanging の reset
- font control
- 立体指定の保持と式番号の配置

が入ります。

### SVG

MathJax は通常、数式の字形を SVG のパスで表します。`\text{日本語}` などが `<text>` で出力された場合は、閲覧環境のフォントも表示に影響します。

そのため `style/math-svg.css` がやるべきことは主に wrapper layout だけです。

- inline / block の切り替え
- margin
- block 数式の中央寄せ
- 長い数式の横スクロール。MathJax が外枠と SVG の両方に最小幅を指定する場合は、外枠だけを本文幅に収める

`svg.inline.linebreak` が有効な場合、1 つの `mjx-container` に複数の SVG が入ることがあります。配布 CSS は行内式の外枠を `inline-block` にします。独立式の自動折り返しは既定で無効です。`svg.block.linebreak` で有効にすると、改行位置は変換時に決まります。CSS で本文幅を変えても再計算されません。

分割された SVG の間には、半角空白を含む `mjx-break` があります。この空白に本文の字間や単語間隔が効くと、演算子や単位の前が余計に空きます。`math-svg.css` はこの区切りだけに等幅フォントを指定し、空白 1 文字の幅 `1ch` を差し引いて MathJax の `size` に応じた幅を取ります。`size="0"` は画像内にある `\,` などの空きに何も足しません。`newline` は明示的な改行です。HTML の圧縮時にも区切り要素と中の空白を残してください。

[見本 23](../../examples/index.html#23) の最後の式で `a=b` と `c=d` が 2 行になるか確認します。MathML の `mspace[linebreak="newline"]` を無視するブラウザーでは 2 つの式がつながります。行の区切りが意味を持つ場合は、独立式の `aligned` などで行を分けるか、配布 CSS と SVG を組み合わせます。

## CSS の適用を確認する

[数式の組版比較](../../examples/index.html) の「CSS の有無」では、同じ出力を別々の文書に入れ、B にだけ配布 CSS を読み込みます。ファイルの読み込み、CSS の計算値、式番号の位置、フォントの読み込みを区別できます。

[見本の README](../../examples/README.md) に操作方法と原稿の追加手順があります。

## このプロジェクトでのファイル構成

source CSS:

- `style-src/math-mathml-base.css`
- `style-src/math-mathml-presentation.css`
- `style-src/math-mathml-newcm-font.css`
- `style-src/math-mathml-stix2-font.css`
- `style-src/math-svg.css`

公開用 CSS:

- `style/math-newcm.css`
- `style/math-stix2.css`
- `style/math-svg.css`

この構成にしている理由:

- `style-src/` は保守者向け
- `style/` は consumer 向け、npm package 向け
- sample HTML からは従来どおり 1 枚の CSS を読むだけでよい

## 実務的なおすすめ

raw MathML を prose-heavy なページへ載せるなら、基本姿勢はこうです。

- MathML には小さな typography firewall が必要だと考える
- MathML Core の reset を author level でもなぞる
- `hanging-punctuation: none` は基本で入れる
- SVG 側の CSS は別物として小さく保つ

MathML 表示崩れを調べるときは、markup そのものより先に次を疑う価値があります。

- `hanging-punctuation`
- `letter-spacing`
- `word-spacing`
- `text-transform`
- `font-feature-settings`
- `font-kerning`
- `text-autospace`

実際には、MathML のタグ構造よりこれらの typography leakage のほうが支配的なことが少なくありません。
