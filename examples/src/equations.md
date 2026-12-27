# 数式の実例

## マクスウェル方程式

> 4 行の等号が縦に揃っているか、分数を含む行に十分な高さがあるかを確認します。

$$
\begin{align}
\nabla \cdot \mathbf{E} &= \frac{\rho}{\epsilon_0} \\
\nabla \cdot \mathbf{B} &= 0 \\
\nabla \times \mathbf{E} &= -\frac{\partial \mathbf{B}}{\partial t} \\
\nabla \times \mathbf{B} &= \mu_0 \mathbf{J} + \mu_0 \epsilon_0 \frac{\partial \mathbf{E}}{\partial t} \\
\end{align}
$$

## リーマンゼータ関数

> 本文幅を 240 px にし、等号が縦に揃っているかを見ます。式だけを右端までスクロールして 3 行目の閉じ括弧が読めるか、「本文からのはみ出し」が 0 px かを確認します。

$$
\begin{align}
\zeta(s) &= \sum_{n=1}^{\infty} \frac{1}{n^s} \\
n &= p_1^{k_1} p_2^{k_2} \cdots p_m^{k_m} \\
\zeta(s) &= \sum_{n=1}^{\infty} \frac{1}{n^s} = \prod_{p \, \text{prime}} \left( \sum_{k=0}^{\infty} \frac{1}{p^{ks}} \right) \\
\sum_{k=0}^{\infty} \frac{1}{p^{ks}} &= \frac{1}{1 - \frac{1}{p^s}} \\
\zeta(s) &= \prod_{p \, \text{prime}} \left( 1 - \frac{1}{p^s} \right)^{-1}
\end{align}
$$

## 波動関数と確率密度

> 縦棒、上付きの 2、積分の上下限がどのように並ぶかを見ます。フォントを変えて式番号の位置も比べてください。

波動関数の規格化

$$
\int_{-\infty}^{\infty} |\Psi(\mathbf{r}, t)|^2 \, d\mathbf{r} = 1 \tag{1}
$$

確率密度

$$
P(\mathbf{r}, t) = |\Psi(\mathbf{r}, t)|^2 \tag{2}
$$

規格化条件

$$
\int_{-\infty}^{\infty} P(\mathbf{r}, t) \, d\mathbf{r} = 1 \tag{3}
$$

## フーリエ変換

> 実数・複素数を表す二重線と、ハット記号、積分の下限と指数部分の文字サイズに注目します。

$$
f : \mathbb{R} \to \mathbb{C}, \qquad \widehat{f}(\xi) = \int_{\mathbb{R}} f(x) e^{-2 \pi i x \xi} \, dx
$$

## 因数分解と行揃え

> 同じ変形に番号を付けた場合と付けない場合で、等号の揃い方と行間を比べます。

$$
\begin{align}
f(x) &= x^3 - 3x^2 + 4 \\
  &= (x - 2)(x^2 - x - 2) \\
  &= (x - 2)(x - 2)(x + 1) \\
  &= (x - 2)^2(x + 1)
\end{align}
$$

$$
\begin{align}
f(x) &= x^3 - 3x^2 + 4 \\
  &= (x - 2)(x^2 - x - 2) \tag{2}\\
  &= (x - 2)(x - 2)(x + 1) \\
  &= (x - 2)^2(x + 1)
\end{align}
$$

## 1 列の式番号

> 1 行だけの式と、等号の位置を指定しない複数行の式で、式の中心と番号の位置を見比べます。

$$
a = b \tag{A}
$$

$$
\begin{align}
a = b\tag{1}\\
b = c\tag{2}
\end{align}
$$
