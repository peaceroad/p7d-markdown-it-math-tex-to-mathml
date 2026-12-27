# 文字と記号

## 和文と行内数式

> 和文と数式の境目を見比べます。「本文の字間を広げる」をオンにすると、本文用の文字間隔が式の中に及ぶか試せます。

半径$r$の円の面積は$S=\pi r^2$です。直径を$d$とすると、円周の長さは$\pi d$になります。

直角三角形の 3 辺の長さを$x$、$y$、$z$とすると、斜辺$z$について次の関係があります。

$$
x^2+y^2=z^2
$$

## 変数と立体の単位

> 最初の x は変数で斜体、次の x は立体です。原稿では和文と数式の間に空白を入れていません。最初の x の両側の空きと、数式内の 12 と単位 m/s の間の空きを見比べます。

変数$x$と立体の$\mathrm{x}$を比べる。速さは$v=12\,\text{m/s}$と書く。

$$
v=\frac{\mathrm{d}x}{\mathrm{d}t}
$$

## 上付き文字と積分

> 最初の 2 つの指数は同じ大きさです。「クラスの有無」に切り替えると、プライム、縦棒の上付き文字、積分の調整対象を色で示します。

$a^b$と$a^{b}$の指数は同じ大きさになる。$a^2$、$f'(x)$、$|x|^2$も見比べる。

$$
\int_0^1 f(x)\,\mathrm{d}x = F(1)-F(0)
$$

$$
\int f(g(x)) g'(x) \, dx = \int f(u) \, du
$$

## 関数名と開き括弧

> MSA、Tr、sgn の末尾と開き括弧の間隔を確認します。特に Safari では、和文のぶら下げ設定による重なりに注意します。

$\operatorname{MSA}(LN)$、$\text{MSA}(LN)$、$\operatorname{Tr}(A)$の括弧は直前の文字と重ならない。

- $\text{Tr}(A)$
- $\operatorname{Tr}(A)$
- $\text{sgn}(x)$
- $\operatorname{sgn}(x)$

$$
\text{Tr}(A^2) = \sum_{i=1}^{n} \lambda_i^2
$$

$$
\operatorname{Tr}(A^2) = \sum_{i=1}^{n} \lambda_i^2
$$

$$
\text{sgn}(x) = \frac{x}{|x|}
$$

$$
\operatorname{sgn}(x) = \frac{x}{|x|}
$$

## 数学用の書体

> 「MathML のモード」で出力を比較します。二重線、太字、筆記体、フラクトゥールの字形と、生成された文字や mathvariant 属性に注目してください。

- $\mathbb{R}, \mathbf{r}, \mathbf{F}, \mathcal{L}, \mathfrak{g}$

$$
\mathbf{L} = \mathbf{r} \times \mathbf{p}
$$

$$
\mathbf{F} = q(\mathbf{E} + \mathbf{v} \times \mathbf{B})
$$

$$
\mathcal{L}(q, \dot{q}, t) = T - V
$$

$$
X, Y \in \mathfrak{g}, \qquad [X, Y] = XY - YX
$$

## 文字サイズの指定

> それぞれの文字サイズを波括弧で区切っています。サイズの変化と本文の行の高さを MathML と SVG で比べます。

- ${\tiny x}, {\small x}, x, {\large x}, {\Large x}$
- ${\footnotesize x}, {\HUGE x}$

$$
{\tiny x} \quad {\small x} \quad x \quad {\large x} \quad {\Large x}
$$

## 取り消し線と式番号

> 「MathML と SVG」で、最初の x に取り消し線があるか見比べます。CSS の適用を確認できてもブラウザーによっては線が出ません。続く 2 つの式番号の位置も確認します。

$$
\cancel{x}
$$

$$
\tag{1} x
$$

$$
a+b+c+d+e=f\tag{12.3}
$$
