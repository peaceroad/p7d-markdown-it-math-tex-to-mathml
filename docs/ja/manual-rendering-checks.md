# ブラウザー別の数式表示と確認手順

[数式の組版比較](../../examples/index.html) をローカルで開きます。操作方法は[見本の README](../../examples/README.md)、配布 CSS の設計は [MathML CSS ノート](mathml-css-notes.md) にあります。[English](../en/manual-rendering-checks.md)

## Windows での確認結果

2026 年 12 月 27 日に Windows 版 Chrome 159.0.8154.113 と Firefox 162.0.2 をヘッドレスモードで使用しました。配布 CSS を読み込み、23 件の見本を MathML と SVG、NewCM と STIX Two Math で比較しました。本文幅は 680、580、470、461、460、420、375、320、280、240 px です。macOS と iOS の Safari は今回の実測に含みません。

| 確認項目 | Chrome 159 | Firefox 162 |
| --- | --- | --- |
| 配布 CSS なしの式番号（MathML、680 px） | 14 個とも式の左側に出て、見本 01 では文字が重なった | 14 個とも表示されなかった |
| 配布 CSS ありの式番号（MathML） | 14 個とも 461 px で右側、460 px で下段 | 同じ配置。470 px の見本 05 では NewCM の (6) を最後まで読むのに約 4 px の横スクロールが必要 |
| [04 長い式](../../examples/index.html#04)（MathML、320 px） | 長い式を横にスクロールできた | 長い式が複数行に折り返された |
| [12 取り消し線](../../examples/index.html#12) の `\cancel{x}` | MathML は `x` だけ。SVG では斜線も表示 | MathML、SVG ともに斜線を表示 |
| [14 リーマンゼータ関数](../../examples/index.html#14)（MathML、240 px） | 式の中で 3 行目の閉じ括弧まで読めた | 式の中で 3 行目の閉じ括弧まで読めた |

配布 CSS を使った各ブラウザー 920 条件で、独立式の縦スクロール量はすべて 0 px でした。本文幅を超えたのは Chrome の [見本 23](../../examples/index.html#23) の長い行内 MathML です。両書体とも 375、320、280、240 px の計 8 条件で、240 px では NewCM が 154 px、STIX Two Math が 141 px はみ出しました。前後の余白を 0 にしても、それぞれ 150 px、137 px はみ出します。Firefox では和の途中で折り返しました。Chrome で行内式すべてに横スクロールを付ける案は、短い式で斜体の端が欠けたため採用していません。長い式には独立式を勧めます。

式番号は、必要に応じて式を右端までスクロールするとすべて読めました。SVG では番号も画像の一部です。たとえば見本 05 の NewCM では、320 px で (6) が最初は一部しか見えません。式番号が下段に移るのは配布 CSS を使う MathML の動作です。

### 添字と行間の再確認

Chrome では、底と上付きの字形を別々に描き、同じ画素に線が出る組み合わせを調べました。底は英大文字と `f j k x y t` の 32 種類、上付きは `a b i j m p y x A 2 1 n ′` の 13 種類です。上付きだけ、上下付き、上付きが 2 文字の上下付きの 3 通りを、本文 16 px と 22 px、2 書体、画面倍率 2 倍で比べました。

全 4,992 件のうち、字形の重なりの候補は前余白なしで 423 件、現在の設定で 26 件でした。残ったのは NewCM の `j` と `k` を底にした式で、重なりは 1～2 画素です。アンチエイリアスや描画位置にも左右されるため、この件数は見た目の不具合の数とは一致しません。通常の和文中で上付きが離れすぎないことも判断に含めました。

- [見本 19](../../examples/index.html#19) で「上付きの前余白」を選び、`a^b` と `a^{b}` を比べます。本文 16 px、行内式 16.8 px にそろえた Chrome では、0.4.0 の CSS で指数が 14.28 px と 11.76 px、現在はどちらも 11.76 px です。波括弧の有無で大きさが変わらず、`F^a` や `T_{ij}^{ab}` の右肩が読み分けられるかを見ます。Firefox では前余白を加えていません。
- `x^{i^2}` の最も小さい 2 は、本文 16 px の Chrome で NewCM が 8.4 px、STIX Two Math が 9.24 px、Firefox で両書体とも約 10.67 px でした。数値は CSS の文字サイズです。本文 14、16、18、20、24 px でも字形を比較しました。小さな本文では入れ子の数字や [見本 22](../../examples/index.html#22) の行内分数が読みにくくなるため、独立式でも確認します。
- [見本 20](../../examples/index.html#20) と [21](../../examples/index.html#21) で「クラスの有無」を選びます。0.4.0 の CSS では `mathml.layoutClass: true` の積分で、上下限に次の文字が重なる例がありました。現在はクラスを付けてもプライム、縦棒、積分に続く文字の位置は変わりません。
- [見本 23](../../examples/index.html#23) の SVG で「本文の字間を広げる」を切り替えます。Chrome、NewCM、本文 16 px では、以前の `a+b=c+d` は約 97.0 px から 104.7 px に広がりました。現在は約 96.1 px のままです。最後の `a=b` と `c=d` は両ブラウザーの SVG で 2 行に分かれ、MathML では `mspace` の改行指定が効かず 1 行につながりました。

### 余白と列揃えの再確認

- [見本 07](../../examples/index.html#07) で「行内式の前後の余白」を選びます。游明朝 16 px の `変数$x$と` で「数」「と」から式の内容領域までの距離は、両ブラウザーとも A が 0 px、B が MathML で約 2.1 px、SVG で 2 px でした。原稿を `変数 $x$ と` とすると、B の MathML は片側約 6.25 px まで広がりました。字形の輪郭どうしの距離はこの値と異なります。
- `lang="ja"` と `lang="ja-JP"` は同じ余白になり、日本語の文書内で `lang="en"` を指定した段落や言語未指定の文書では 0 px でした。記事側での上書きも確認しました。行頭と読点の直前の空きは [見本 19](../../examples/index.html#19) で確認できます。
- Firefox で日本語の行内 MathML に `margin-inline: 0.125em` を使うと、本文幅 240 px で見本 19 の STIX Two Math と [見本 20](../../examples/index.html#20) の NewCM が 2 px はみ出しました。`padding-inline` に切り替えると収まりました。短い式でも、行末に来るとノルムの閉じ記号と指数が次の行に送られることがあります。
- [見本 14](../../examples/index.html#14) の Chrome、NewCM、680 px で、2 行目の n の右端から等号までの距離は約 72.9 px から約 5.3 px になりました。5 行とも等号が揃い、左辺との空きも揃いました。比較画面では「左辺の右端の空き」と「列間のセル余白」を別々に見ます。演算子自体の空きはどちらにも含みません。
- 独立式の外側の余白は 1.5em に縮めました。セル内の上下も 0.3em にすると Chrome の STIX Two Math で [見本 13](../../examples/index.html#13) に縦スクロールが出たため、セル内は 0.5em を保っています。Firefox では文字だけの番号をフレックス配置にした際、ベースライン揃えで [見本 12](../../examples/index.html#12) と [18](../../examples/index.html#18) に縦スクロールが出ました。番号を行の高さの中央に置いて解消しました。

Firefox で番号付きの式の字間が広い場合は、[見本 05](../../examples/index.html#05) で「独立式の整形用空白」を選びます。A は既定の出力、B は `mathml: { block: { compact: true } }` で整形用の改行と字下げを省いた出力です。NewCM、320 px では、2 番目の式の横スクロール量が約 107 px から約 25 px に減りました。比較画面の「式内の横スクロール量」は、各欄で測った独立式とその直下の表のうち最大の値です。

[見本 15](../../examples/index.html#15) の (1) でも、絶対値の縦棒や括弧の周囲を比べてください。本文幅 680 px、NewCM で式本体の先頭から末尾までの幅は Firefox で A が約 285 px、B が約 202 px、Chrome では両方とも約 188 px でした。行内式の前後の余白はこの差に関係しません。

## 同じ条件で確認するには

1. 原稿を変更したら `npm run build:examples`、CSS を変更したら `npm run build:styles` で再生成し、`npm test` で同期を確認します。ブラウザーでの配置は次の手順で別に確認します。
2. 「CSS の有無」で A（配布 CSS なし）と B（あり）を比べます。フォントの読み込み結果と「CSS と配置の実測値」を確認します。✓ が付いても、個々の字形や線の描画までは保証されません。
3. 「縦に並べる」をオンにして本文幅の上限を変更します。見本の右上に出る実際の幅を記録してください。「フォント」で両書体を、「MathML と SVG」で同じ式の描画を比べます。
4. 「生成された HTML と CSS の読み込み例」を開き、意図した要素が出力されているかを調べます。見本はビルド時に生成した HTML を表示します。変換時の指摘を調べるには、[`mathml.report` の使用例](mathml-core-interop-notes.md#mathmlreport)に従って同じ原稿を変換してください。`mlabeledtr` や `menclose` が報告された場合は、番号や斜線が実際に見えるかを確認します。

### 配置とスクロール

- [01 式番号と本文幅](../../examples/index.html#01) と [02 複数行の等号](../../examples/index.html#02) では、式と番号が重ならず、等号が縦に揃うかを見ます。単独の式と 2 列の `align` では、数式の表示領域が 24em 未満になると番号が下段に移ります。[18 1 列の式番号](../../examples/index.html#18) では、実測表の (A)、(1)、(2) の各行と表示を照合します。
- [05 長い式と式番号](../../examples/index.html#05) は式の両端と末尾の (6) を確認します。長い式が収まらない場合も、ほかの段落は動かないのが期待する動作です。
- [14 リーマンゼータ関数](../../examples/index.html#14) の B で、本文幅を 240 px にします。「番号なしの複数行式」が `auto`、「本文からのはみ出し」が 0 px であることを確認します。等号が縦に揃うことを確かめてから、式だけを右端までスクロールし、3 行目の閉じ括弧を確認します。680 px に戻し、[13](../../examples/index.html#13) と [17](../../examples/index.html#17) でも中央揃えが保たれるかを見ます。

### 文字と記号

- [03 行列と括弧](../../examples/index.html#03) の最後の式で、列ベクトルを囲む二重縦線 `‖`（U+2016）が左右とも数式の軸から上下に均等に伸びるかを見ます。
- [08 上付き文字と積分](../../examples/index.html#08) の最初の 2 式で指数の大きさを比べます。「クラスの有無」で調整箇所を特定できます。
- [09 関数名と開き括弧](../../examples/index.html#09) では `\text{MSA}(LN)` や `\operatorname{MSA}(LN)` の開き括弧が直前の文字に重ならないか、行内式と独立式で確認します。iOS Safari では通常表示と、利用できる場合はリーダー表示を比べます。リーダーで改善するなら、本文から継承した `hanging-punctuation` などを調べます。
- [10 数学用の書体](../../examples/index.html#10) では「MathML のモード」で `browser` と `mathjax` を切り替え、`\mathbb`、`\mathbf`、`\mathcal`、`\mathfrak` の字形と HTML を見比べます。

## ブラウザーの変更点（2026 年 9 月〜12 月）

以下は各プロジェクトの公開情報です。開発版の修正については、安定版に反映された時点で該当する見本を再確認します。

- **Chrome**　[155](https://chromestatus.com/release-notes/155)・[156](https://chromestatus.com/release-notes/156)・[157](https://chromestatus.com/release-notes/157)・[158](https://chromestatus.com/release-notes/158)・[159](https://chromestatus.com/release-notes/159) のリリースノートでは、MathML の組版に関する変更の記載を確認できませんでした。
- **Firefox**　[160](https://www.firefox.com/en-US/firefox/160.0/releasenotes/) は PDF 保存時に数式の構造を支援技術へ伝えられるようになりました。[162](https://bugzilla.mozilla.org/show_bug.cgi?id=2091120) は Windows の UI Automation 経由で MathML を公開します。[163 向けの修正](https://bugzilla.mozilla.org/show_bug.cgi?id=2097408) は影や文字装飾の描画範囲が数式の配置に影響する問題を扱っています。
- **Safari**　[27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/) では複数文字の演算子や、グループ化された演算子の上下限の扱いが改善されました。[27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/) では二重縦線の対称性が修正されました。見本 03 で確認できます。
- **Safari Technology Preview**　[257](https://webkit.org/blog/18652/release-notes-for-safari-technology-preview-257/) は MathML の最小幅と最大幅、[259](https://webkit.org/blog/18688/release-notes-for-safari-technology-preview-259/) は独立式の中央揃えと幅を超えたときの配置を修正しました。見本 04、05、14 で式の両端とスクロール範囲を確認します。

再現記録には、ブラウザーの版、端末と OS、見本番号、実際の本文幅、フォント、出力形式、CSS の有無を残してください。スクロール位置やリーダー表示で変わる場合は、その条件も添えます。

## MathML Core の実装に関する参考資料

ブラウザーの実装と、安定版で既定の設定のまま使える機能には差があります。配布 CSS や出力の見直しには、以下の資料と対象ブラウザーでの表示を照らし合わせてください。

- **ブラウザー間の違い**　Igalia の Eri Pazos による「Interop and MathML Core」の[記事（2025 年 11 月 27 日）](https://conflor.es/blog/2025-11-27-interop-and-mathml/)と [FOSDEM での講演（2026 年 1 月 31 日、動画・スライド）](https://archive.fosdem.org/2026/schedule/event/NJM3KB-mathml-core/)。講演では入れ子の指数や右から左に書く数式を例に、仕様がブラウザーに実装されるまでを解説しています。
- **配置と従来の属性**　[W3C MathML Core 会議の議事録（2026 年 7 月 27 日）](https://lists.w3.org/Archives/Public/www-math/2026Aug/0000.html)には、数式内の `float` や `position` の扱い、従来の `mathvariant` からの移行に関する報告があります。
- **数式フォントと上付き文字**　[Igalia の開発成果報告（2026 年 10 月 29 日）](https://www.igalia.com/2026/10/29/Celebrating-STF-Funded-Improvements-to-Web-Interoperability.html)の「MathML-Core」節は、`font-family: math`、`math-depth`、`math-shift`、`font-size: math` の実装状況をまとめています。[見本 08](../../examples/index.html#08) で指数の大きさと位置を比べられます。
- **Safari での書体の確認**　Mario Sánchez Prada の [Igalia and WebKit（2026 年 11 月 25 日）](https://mariospr.org/2026/11/25/igalia-and-webkit-status-update-and-plans-2026/) では、WebKit で新しい `mathvariant` の挙動を既定にすることが今後の課題に挙がっています。[見本 10](../../examples/index.html#10) で `browser` と `mathjax` の出力を比べてください。
