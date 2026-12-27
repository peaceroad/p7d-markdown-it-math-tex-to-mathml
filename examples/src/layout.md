# 配置と行幅

## 式番号と本文幅

> 式番号（1）に注目してください。MathML に配布 CSS を適用すると、本文幅が 24em 未満で番号が式の下に移ります。

整数 $n\geq 0$ に対して、次の式が成り立ちます。

$$
\int_0^1 x^n\,\mathrm{d}x = \frac{1}{n+1} \tag{1}
$$

## 複数行の等号

> 片方の行だけに番号を付けています。2 行の等号の位置と、番号が式の文字に重ならないことを確かめます。

$$
\begin{align}
(a+b)^2 &= a^2+2ab+b^2 \tag{13}\\
(a-b)^2 &= a^2-2ab+b^2
\end{align}
$$

## 行列と括弧

> 式番号を付けた行列の列が揃うか、最後の列ベクトルを囲む二重縦線が上下に同じだけ伸びるかを見比べます。

$$
A=\begin{pmatrix} a & b \\ c & d \end{pmatrix}\tag{14}
$$

2 つの行列の積も見てみましょう。

$$
C = AB = \begin{pmatrix}
a & b \\
c & d
\end{pmatrix}
\begin{pmatrix}
e & f \\
g & h
\end{pmatrix} = \begin{pmatrix}
ae + bg & af + bh \\
ce + dg & cf + dh
\end{pmatrix}
$$

列ベクトルの長さを求めます。

$$
\left\|\begin{pmatrix}3\\4\end{pmatrix}\right\| = \sqrt{3^2 + 4^2} = 5
$$

## 長い式のスクロール

> 本文幅を 320 px にします。式が折り返されるか、式だけを横にスクロールして両端まで読めるかを確かめます。

指数関数 $e^x$ を展開します。

$$
e^x = 1+x+\frac{x^2}{2!}+\frac{x^3}{3!}+\frac{x^4}{4!}+\cdots=\sum_{n=0}^{\infty}\frac{x^n}{n!}
$$

一般に、テイラー展開は次のように書けます。

$$
f(x) = f(a) + f'(a)(x - a) + \frac{f''(a)}{2!}(x - a)^2 + \frac{f'''(a)}{3!}(x - a)^3 + \cdots
$$

$$
f(x) = \sum_{n=0}^{\infty} \frac{f^{(n)}(a)}{n!} (x - a)^n
$$

## 長い式と式番号

> 最後の式を 320 px で表示します。SVG では外枠に収まりきらない部分をスクロールして、式番号（6）まで読めるか確認します。

状態の内積を次のように定義します。

$$
\langle \psi | \phi \rangle = \int \psi^*(\mathbf{r}) \phi(\mathbf{r}) \, d\mathbf{r} \tag{5}
$$

遷移確率は内積の絶対値の二乗です。

$$
P(\phi) = |\langle \phi | \psi \rangle|^2 = \left| \int \phi^*(\mathbf{r}) \psi(\mathbf{r}) \, d\mathbf{r} \right|^2 \tag{6}
$$
