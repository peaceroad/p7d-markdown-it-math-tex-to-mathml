# MathJax フォントノート

数式の書体を変える場所は `mathjax.output` で決まります。プラグインは CSS やブラウザー用のフォントを自動で読み込みません。[English](../en/mathjax-font-notes.md)

- **MathML（既定）**　ブラウザーが `<math>` を組版します。ページの CSS でローカルフォントや自前で配信する OTF、WOFF2 を指定します。`svg.font` は使いません。
- **SVG**　MathJax が変換時に字形と配置を決めます。`svg.font` で MathJax の SVG 用フォントを選びます。たとえば `@mathjax/mathjax-stix2-font` をインストールしても、ブラウザーで表示する MathML に STIX Two Math が適用されるわけではありません。

[数式の組版比較](../../examples/index.html) で「フォント」を選び、出力形式を切り替えると、A の NewCM と B の STIX Two Math を比較できます。MathML の読み込み結果は各文字に実際に使われたフォントまでは示しません。SVG の見本は 2 種類の MathJax フォントで生成済みです。

## MathML で使うフォント

[math-newcm.css](../../style/math-newcm.css) と [math-stix2.css](../../style/math-stix2.css) はどちらも `custom-math` を定義します。どちらか 1 枚を読み込んでください。既定では `local()` で書体を探し、見つからなければ `font-family: custom-math, math` の後者を使います。ブラウザー用フォントのファイルは配布物に含まれません。

自前で配信する場合は、コピーした CSS の `@font-face` でファイルの URL を指定します。次の例ではローカルの STIX Two Math を優先します。常に配信ファイルを使う場合は `local()` を省きます。XITS Math や Libertinus Math を使う場合も、書体名と URL を変更してください。

```css
@font-face {
  font-family: custom-math;
  src: local('STIXTwoMath-Regular'),
       local('STIX Two Math Regular'),
       url('/fonts/STIXTwoMath-Regular.woff2') format('woff2');
  font-style: normal;
  font-weight: 400;
}

math {
  font-family: custom-math, math;
}
```

配布 CSS の構成と余白の調整方法は [MathML CSS ノート](mathml-css-notes.md) にあります。

## NewCM Math の WOFF2 を作る

[変換スクリプト](../../tools/convert-newcm-woff2.py) は手元の `NewCMMath-Regular.otf` を使います。フォントのダウンロードは行いません。[CTAN の NewComputerModern](https://ctan.org/pkg/newcomputermodern) から ZIP を入手できます。[開発元の配布ページ](https://download.gnu.org.ua/release/newcm/)もあります。書体によってライセンスが異なるため、使用する版に付属する `License.txt` を確認してください。

展開したフォルダーで `NewCMMath-Regular.otf` を探し、作業用の `assets/fonts/newcm/` に置きます。`assets/` は Git の追跡対象から除外されています。リポジトリのルートで次のコマンドを実行します。

```bash
python -m pip install fonttools brotli
python tools/convert-newcm-woff2.py --input assets/fonts/newcm/NewCMMath-Regular.otf --output assets/fonts/newcm/NewCMMathCustom-Regular.woff2
```

Python 3 の実行ファイル名が `python3` の環境では、`python` の代わりに `python3` を使ってください。

変換できるのは、CFF と MATH テーブルを持ち、内部の書体名とウェイトが NewCM Math Regular に一致する OpenType フォントです。`--output` を省略すると、入力ファイルと同じディレクトリに `NewCMMath-Regular.woff2` を作ります。上の例では `--output` で `NewCMMathCustom-Regular.woff2` を指定しています。

出力先には拡張子 `.woff2` を指定します。既存のファイルを置き換えるには `--force` が必要です。入力と同じファイル、シンボリックリンク、WOFF2 の識別子を持たない既存ファイルは指定できません。

リポジトリのルートからは次のコマンドでも実行できます。

```bash
npm run build:newcm-woff2 -- --input assets/fonts/newcm/NewCMMath-Regular.otf --output assets/fonts/newcm/NewCMMathCustom-Regular.woff2
```

npm スクリプトは `PATH` 上の `python` を使います。npm からインストールしたプラグインでも、`node_modules/@peaceroad/markdown-it-math-tex-to-mathml/tools/convert-newcm-woff2.py` を Python で直接実行できます。

変換後のフォントのファミリー名は `NewCMMathCustom`、PostScript 名は `NewCMMathCustom-Regular` です。ファイル名を変えても内部名は同じです。元ファイルのハッシュを識別子に使い、元の著作権、ライセンス、版、フォント内部の更新日時を保ちます。元にないライセンス記述は追加しません。

[組版見本](../../examples/index.html) で「CSS の有無」、出力形式「MathML」、数式フォント「手元のフォント」を選ぶと、B で変換した WOFF2 を試せます。Web ページで使うときはファイルを配信先に置き、`@font-face` の `url()` を合わせてください。変換処理はリポジトリで `npm run test:font` を実行すると、テスト用に作成したフォントで確認できます。

複数の Python がある場合は、FontTools と Brotli を導入した環境を変換とテストの両方に使います。たとえば Windows で Python 3.13 に導入済みなら、`py -3.13 tools/convert-newcm-woff2.py` に上記の引数を渡し、テストは `py -3.13 test/test_newcm_woff2.py` で実行できます。

## SVG で使うフォント

`mathjax: { output: 'svg' }` を指定し、`svg.font` を省略するか空文字列を渡すと、`@mathjax/src` が依存する New Computer Modern を使います。以下の例では別途 `npm install @mathjax/mathjax-stix2-font` を実行しておきます。

### ブラウザーとバンドラー

`browser` エクスポート条件を使うか、[README のブラウザー版](../../README.md#browser-bundles)を直接読み込みます。`svg.font` にはフォントクラスかインスタンスを渡します。フォント名の文字列は登録時にエラーになります。

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'
import { MathJaxStix2Font } from '@mathjax/mathjax-stix2-font/mjs/svg.js'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
  svg: { font: MathJaxStix2Font, fontCache: 'local' },
})
```

`md.render()` は同期的に文字列を返します。追加の字形は呼び出し前に読み込んでください。たとえば `★` には NewCM の `shapes` が必要です。[README の例](../../README.md#svg-fonts)では字形を登録したインスタンスを渡しています。

### Node

クラスやインスタンスのほか、`'newcm'`、`'stix2'`、`'pagella'`、`'termes'` と、対応する `@mathjax/mathjax-…-font` パッケージ名も使えます。パッケージを解決できなければ登録時にエラーになります。

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
  svg: { font: 'stix2', fontCache: 'local' },
})
```

Node では既知のフォントに対応する CommonJS パッケージを使い、指定したインスタンスの字形を保ちながら、追加の字形を同期的に読み込みます。最初の SVG 変換時に MathJax の既存の同期 `asyncLoad` と組み合わせます。既存の `asyncLoad` が非同期なら変換時にエラーになります。

### 設定の範囲

- `svg.fontCache` は `'local'`（既定）か `'none'` です。数式ごとに出力するため、ページ全体で共有する `'global'` は使えません。
- `svg.scale` の既定値は `1` です。`svg.inline.linebreak` の既定値は `true`、`svg.block.linebreak` の既定値は `false` です。幅の指定方法は [README の SVG 設定](../../README.md#svg-options)にあります。
- MathJax の字形データに含まれない文字は SVG の `<text>` になることがあります。たとえば `\text{日本語}` の表示には閲覧環境のフォントも関係します。

[MathJax 本体のフォント設定](https://docs.mathjax.org/en/latest/upgrading/whats-new-4.0/fonts.html)にある `output.font` と `output.fontPath` はプラグインの設定項目にはありません。このプラグインでは `svg.font` を使います。MathJax 4.1.3 で追加の字形モジュールを探す場所はフォントの `dynamicPrefix` で決まります。旧設定の `svgFontPath` は削除してください。

MathJax 本体の使い方は[出力全般](https://docs.mathjax.org/en/latest/options/output/index.html)、[SVG 設定](https://docs.mathjax.org/en/latest/options/output/svg.html)、[Web のデモ](https://github.com/mathjax/MathJax-demos-web)、[Node のデモ](https://github.com/mathjax/MathJax-demos-node)を参照してください。
