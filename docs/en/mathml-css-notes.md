# MathML CSS Notes

Use this guide to choose a stylesheet and adjust browser-rendered `<math>` to fit the surrounding text. [日本語](../ja/mathml-css-notes.md)

## Where the stylesheets help and what to check

**We recommend the distributed CSS for numbered equations and math in Japanese prose.** It reserves room for labels and limits the effects of letter spacing and hanging punctuation on formulas. The browser and math font still determine glyph shapes and script sizes.

For MathML, load one of [math-newcm.css](../../style/math-newcm.css) or [math-stix2.css](../../style/math-stix2.css). Both declare the same `custom-math` family. Fonts are supplied separately. If the local font is unavailable, the browser falls back to its math font. See the [font notes](mathjax-font-notes.md) for font selection and self-hosting.

Use [math-svg.css](../../style/math-svg.css) for SVG. Pages with both formats can load it alongside the chosen MathML stylesheet. MathJax CHTML is outside the scope of this guide.

The plugin loads no CSS automatically. Starting with 0.5.0, the package lists these three paths in `exports`. With a CSS-aware bundler, import the stylesheet you need in your client entry. In static HTML, keep using a `<link>` to your hosted copy.

```js
import '@peaceroad/markdown-it-math-tex-to-mathml/style/math-newcm.css'
```

### Layout assessment

With 16 px Yu Mincho for prose and either NewCM or STIX Two Math, we found **1.05em for inline MathML and 1.2em for display MathML** easy to read. In Japanese, a gap of 0.125em on each side helps short variables stand out while keeping the sentence together. Adding spaces in the source made the gap look too wide. When changing the text font, compare variables, upright units and digits with the surrounding text in [sample 07](../../examples/index.html#07).

| Check | Assessment and limitations | Samples |
| --- | --- | --- |
| Superscripts and subscripts | The exponents in `a^b` and `a^{b}` look the same size. In NewCM, `j^2` and `k^j` are still close at the upper right. Increasing the gap across all identifiers pushes the upper script in `x_i^j` too far to the right of the lower one. Nested exponents can be hard to read in small text. | [19](../../examples/index.html#19) |
| Primes and integrals | Single, double and triple primes were distinct. The integral limits cleared the following character. Tightening the gap after every integral risks overlap with long lower limits. | [08](../../examples/index.html#08), [20](../../examples/index.html#20), [21](../../examples/index.html#21) |
| Fractions, radicals and matrices | Fractions cleared adjacent lines. Radical signs and matrix delimiters stretched to fit their contents. Fractions with scripts in both the numerator and denominator are easier to read in display math. | [03](../../examples/index.html#03), [22](../../examples/index.html#22) |
| Equation numbers | In single equations and two-column `align`, labels move to a separate line below 24em. With multiple alignment pairs, numbers follow each row and some columns may differ across rows. | [01](../../examples/index.html#01), [02](../../examples/index.html#02), [18](../../examples/index.html#18) |
| Multiline equations | Equals signs aligned even with left sides of different lengths. In narrow columns, check that scrolling the equation reveals both ends while the surrounding page stays in place. SVG numbers are part of the image. | [04](../../examples/index.html#04), [13](../../examples/index.html#13), [14](../../examples/index.html#14) |
| Spacing in numbered equations | In Firefox, formatting whitespace can appear around absolute value bars and parentheses. Try `mathml.block.compact: true` with 「独立式の整形用空白」. The default is `false`. | [05](../../examples/index.html#05), [15](../../examples/index.html#15), [17](../../examples/index.html#17) |
| Inline line breaks | The long sum overflowed the text column in Chrome. In Firefox, even a short expression can wrap just before a closing delimiter. When the break affects the meaning, use display math with an environment such as `aligned`. | [20](../../examples/index.html#20), [23](../../examples/index.html#23) |
| Cancellation | The stroke in `\cancel{x}` depends on browser support for `menclose`. A missing stroke can change the meaning even when all CSS checks pass. Compare with SVG. | [12](../../examples/index.html#12) |

The [browser checks](manual-rendering-checks.md) record the test environment and vendor changes. See the [MathML Core implementation references](manual-rendering-checks.md#mathml-core-implementation-references) when reviewing math fonts and superscript positioning.

On macOS and iOS Safari, recheck [double vertical lines](../../examples/index.html#03), [parentheses after function names](../../examples/index.html#09) and [long aligned equations](../../examples/index.html#14).

## Adjusting sizes and spacing

Inline MathML uses `1.05em` to keep digits and lower-case Latin letters close to the surrounding text. The visual match depends on both fonts. In [sample 07](../../examples/index.html#07), compare the text with the upright x and the digits in the formula. Changing the size of the whole expression also changes its scripts.

In Japanese prose, write `変数$x$と` without spaces as in [sample 07](../../examples/index.html#07). Inside `<html lang="ja">` or `<p lang="ja-JP">`, inline MathML and SVG have a gap of `0.125em` on each side to help distinguish short variables from the text. With 16 px body text this is about 2.1 px per side for MathML and 2 px for SVG.

The styles check `:lang(ja)` on each expression. A paragraph marked `lang="en"` within a Japanese page gets no extra space. The same applies when the language is unknown. The gap also applies at line starts and before punctuation. Spaces in the source add to it. Choose 「行内式の前後の余白」 to compare wrapping.

The gap normally uses `margin-inline`. In Firefox, the trailing margin alone can extend beyond the end of a line. Under `@supports (-moz-appearance: none)`, Japanese inline MathML uses `padding-inline` instead, so a background color also covers the gap. For SVG, only the outer container gets the margin, even if the formula spans multiple images.

If the source already includes spaces, you can adjust the spacing on an ancestor. This example removes the extra space throughout the article, regardless of language.

```css
article {
  --math-inline-margin-inline: 0;
  --math-svg-inline-margin-inline: 0;
}
```

| Setting | Custom property | Default |
| --- | --- | --- |
| Inline font size | `--math-inline-font-size` | `1.05em` |
| Space before and after inline MathML | `--math-inline-margin-inline` | `0.125em` in Japanese, otherwise `0` |
| Extra space before a superscript on an identifier (with `display: math` support) | `--math-superscript-gap` | `0.18em` for NewCM, `0.1em` for STIX Two Math |
| Display font size | `--math-block-font-size` | `1.2em` |
| Space above and below display math | `--math-block-margin-block` | `1.5em` |
| Block padding in each outer table cell | `--math-block-line-margin-block` | `0.5em` |
| Space after an equation number | `--math-block-label-margin-inline-end` | `0.15em` |
| Space before and after inline SVG | `--math-svg-inline-margin-inline` | `0.125em` in Japanese, otherwise `0` |
| Space above and below display SVG | `--math-svg-block-margin-block` | `1.5em` |

To restore the 0.4.0 spacing, set the inline MathML size to `1.15em`, both inline margins to `0.15em` and both display margins to `2em`. The inline margin uses the size of the formula itself. Adjust spacing *inside* a formula in the source. For instance, `12\,\text{m/s}` keeps the unit together, while `12\,\mathrm{m}/\mathrm{s}` gives the browser a division operator to space.

For single equations and two-column `align`, the label moves below the formula when the outer `mtable` is **narrower than 24em**. The query uses the [container’s computed font size (CSS Conditional Rules, section 6.1)](https://www.w3.org/TR/css-conditional-5/). With 16 px body text and a display size of 1.2em, the threshold is 460.8 px. Check labels in narrow columns whenever you change the display font size.

## MathML Core Baseline

MathML Core explicitly defines user-agent stylesheet defaults for the top-level `<math>` element. In particular, the specification resets text-oriented properties that should not leak from surrounding prose into math layout.

The MathML Core user-agent stylesheet sets these defaults on `<math>`:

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

Why this matters:

- Math layout should not inherit prose indentation and spacing rules.
- Good math rendering depends on math-capable fonts.
- Parent typography often makes sense for paragraphs, but not for mathematical layout.

References:

- MathML Core, top-level `<math>` discussion: <https://www.w3.org/TR/mathml-core/#the-top-level-math-element>
- MathML Core, user-agent stylesheet: <https://www.w3.org/TR/mathml-core/#user-agent-stylesheet>

MathML Core also defines `dir` as a presentational hint for the CSS `direction`
property on MathML elements. That matters because a blanket author rule such as
`math { direction: ltr; }` can accidentally override explicit `dir="rtl"` on a
formula. In this project, the author baseline therefore mirrors the Core
default only when `dir` is absent, and adds explicit `math[dir="ltr"]` /
`math[dir="rtl"]` rules so author CSS still respects the MathML attribute.

MathML Core also maps the `<math display>` attribute to `math-style`:

- default / `display="inline"` -> `math-style: compact`
- `display="block"` -> `math-style: normal`

This project mirrors that mapping at author level because it is part of the
math layout model rather than a visual theme preference.

## Need for an Author-Level Baseline

In theory, browser user-agent styles should already protect MathML from surrounding text typography.

In practice, author CSS can still interfere in several ways:

- broad selectors such as `article * { ... }`
- inherited text typography from site-wide styles
- browser bugs or incomplete MathML/CSS interactions
- font-specific behavior on Safari/WebKit

Because of that, this project keeps two shared MathML source layers:

- `style-src/math-mathml-base.css`
- `style-src/math-mathml-presentation.css`

That baseline is then bundled into:

- `style/math-newcm.css`
- `style/math-stix2.css`

The build step is:

```sh
npm run build:styles
```

## The iOS/WebKit parenthesis bug we ran into

One concrete bug we observed on iOS Safari and iOS Chrome was this:

- formulas such as `\text{MSA}(` or `\operatorname{MSA}(` could render with the opening parenthesis visually overlapping the previous letters

After testing reduced MathML samples, the key trigger turned out to be:

- `hanging-punctuation`

Setting this on the MathML subtree fixed the issue:

```css
math,
math * {
  hanging-punctuation: none;
}
```

Why this happens:

- `hanging-punctuation` is inherited
- it applies broadly
- its `first` behavior can hang opening punctuation or brackets
- MathML layout can make that hanging behavior look like overlap instead of pleasing optical alignment

References:

- MDN `hanging-punctuation`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/hanging-punctuation>

## Baseline rules we consider important

The current baseline uses three layers:

1. MathML Core-like resets
2. additional author-level guards for modern typography leakage
3. shared project theme/layout defaults

### Core-like resets

These are close to the MathML Core user-agent stylesheet:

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

The public `math-newcm.css` / `math-stix2.css` bundles then add a shared
presentation layer that pins `font-family: custom-math, math;`, keeps a
slightly stronger article-oriented `font-size` / margin setup, and carries the
project's shared layout/workaround rules.

### Inherited text styles and automatic italics

After clearing inherited case transformations, the stylesheet restores MathML Core automatic italics on eligible `mi` elements.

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

Why these help:

- `hanging-punctuation: none`
  prevents punctuation hanging from prose typography rules
- `text-transform: none`
  Clears case transformations inherited from prose. If small caps persist, also check [`font-variant-caps`](https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-variant-caps).
- `math mi { text-transform: math-auto; }`
  Applies mathematical italics to eligible single-character identifiers. Multi-character function names are unaffected. [MathML Core, section 4.2](https://www.w3.org/TR/mathml-core/)
- `math mi[mathvariant="normal" i] { text-transform: none; }`
  Turns off automatic italics for explicitly upright identifiers such as `\mathrm{x}`. Compare the two forms of `x` in [sample 07](../../examples/index.html#07).
- `font-kerning: auto`
  restores font-default kerning behavior
- `font-feature-settings: normal`
  avoids site-specific OpenType features leaking into math
- `font-variant-ligatures: normal`
  avoids unexpected ligature policies from prose styles
- `text-autospace: no-autospace`
  reduces interactions with automatic text spacing systems; this is worth
  guarding at subtree level because `text-autospace` is inherited and broad
  prose selectors can otherwise target MathML descendants directly
- `hyphens: manual`
  avoids automatic hyphenation behavior in math-adjacent text handling; keeping
  it on the subtree follows the same defensive pattern as `text-autospace`

### Shared presentation/layout layer

The public stylesheets also include a separate shared presentation/layout layer from:

- `style-src/math-mathml-presentation.css`

That layer is intentionally **not** a MathML Core reset. It contains project
visual defaults and layout/workaround rules such as:

- `font-family: custom-math, math`
- inline/block font-size and margin defaults
- tagged-equation layout rules
- horizontal scrolling for wide display equations

For legacy attributes remaining in modes such as `mathml.mode: 'mathjax'`, the stylesheet sets bold weight and `text-transform: none` for `mathvariant="bold"`, and bold weight and italic style for `mathvariant="bold-italic"`. The CSS alone cannot reproduce double-struck or script letters. Compare the [math alphabets in each mode](mathml-core-interop-notes.md#current-status-by-variant).

The browser and math font determine script sizes and integral spacing. The previous `--math-letter-spacing` adjustment, browser-specific scaling and negative margins after integrals have been removed. Use `mathml.layoutClass` to target local adjustments in your own CSS.

In `a^b` the exponent is an `mi` directly inside `msup`. In `a^{b}` an `mrow` wraps the same `mi`. Styling only the direct child makes equivalent input produce different script sizes. The clearance in `x_i^2` and the size of the second exponent in `x^{i^2}` can vary with the font and browser. Check the glyphs alongside the computed sizes in [sample 19](../../examples/index.html#19).

In Chrome, a slanted identifier can touch its superscript. Under `@supports (display: math)` the stylesheet gives the upper slot of an `msup` or `msubsup` a leading margin relative to the script's font size. This applies only to an `mi` base without a `mathvariant`. It leaves subscripts, number and operator bases, and explicitly upright units alone.

The chosen stylesheet determines the default gap, including when a fallback font is used. The feature query cannot detect collisions. When switching fonts or testing a new engine, use 「上付きの前余白」 in [sample 19](../../examples/index.html#19) to compare the two layouts. Set `--math-superscript-gap: 0` on the article to turn the adjustment off.

Count the primes and check the vertical bars in [sample 20](../../examples/index.html#20). In [sample 21](../../examples/index.html#21), look at the space after the integral, including its limits. Pulling the next character toward the integral can put a letter or parenthesis on top of a limit. For small scripts inside fractions, compare inline `\frac` and `\dfrac` in [sample 22](../../examples/index.html#22) and consider display math. Fixed-height lines can clip tall expressions.

In Chrome, enabling horizontal scrolling can also trigger a small vertical scrollbar when glyph bounds extend beyond the math box. For display equations without a direct `mtable` child, 0.5em of the default space on each side of the block axis moves into padding. Setting `--math-block-margin-block` to zero still leaves 0.5em of padding above and below these equations. Equations with a direct `mtable` child use padding on the outer table cells instead.

### Aligning two columns and placing labels

For an outer `mtable[columnalign="right left"]`, the left expression ends at the column boundary and the right one starts there. A browser may align math inside a cell independently of `text-align`, so the rules also set `justify-items`. Compare the short and long left sides in [sample 14](../../examples/index.html#14). Even perfectly aligned equals signs can hide an excessive gap.

When MathJax also emits `columnspacing="0em"` or `"0"`, the two facing cell paddings can add a second gap to the operator spacing. The CSS clears those insets only between two formula cells. A leading label, a single cell, nonzero column spacing and nested matrices keep their own spacing. This applies to the generated structure regardless of the original TeX environment.

In Firefox 162, a long unnumbered `align` could widen the page even with `overflow-x: auto` on `math`. The stylesheet gives the table its own scroll box with `display: block` and `overflow-x: auto` when an `mtable[columnalign="right left"]` is the sole child of display math and has no direct `mlabeledtr` child. This leaves nested matrices and numbered equations alone.

In [sample 14](../../examples/index.html#14) with NewCM at 240 px, horizontal page overflow dropped from 86 px to 0 px. The equation scrolls as a unit, keeping the equals signs aligned. See the [browser results and verification steps](manual-rendering-checks.md).

An outer `mlabeledtr` places the equation number in its first cell. The stylesheet reserves a separate track for it. For a single equation or two-column `align`, the number moves below the formula when the available width is less than 24em. With additional alignment pairs, cells stay in source order with the number at the end. Columns may differ across those rows.

If a label consists entirely of adjacent `mtext` elements, a flex container keeps formatting indentation between them from showing up as extra spaces. The text inside each element stays intact. Labels containing math retain math layout. If indentation still affects spacing in the equation itself, compare `mathml.block.compact` on and off.

References:

- MDN `letter-spacing`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/letter-spacing>
- MDN `word-spacing`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/word-spacing>
- MDN `font-kerning`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/font-kerning>
- MDN `text-autospace`: <https://developer.mozilla.org/en-US/docs/Web/CSS/Reference/Properties/text-autospace>

## Recommended author baseline

If you are not using this project's bundled baseline stylesheets and want a good starting point for raw MathML in prose-heavy pages, this is the smallest practical baseline we recommend:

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

This is intentionally explicit. For the problem class we hit in practice, clear per-property resets were easier to reason about and debug than large “reset everything” declarations.

## Avoiding Full Reset on `math`

A blanket reset can undo useful styles, such as the text color inherited from the surrounding paragraph.

MathML Core does not say “reset all properties”. It defines a targeted
user-agent baseline for properties that are known to interfere with math
layout, such as `direction`, `text-indent`, `letter-spacing`, `word-spacing`,
`line-height`, `font-family`, `font-style`, and `font-weight`.

There are also properties that should generally *not* be force-reset at author
level:

- `color`
  MathML formulas are expected to inherit surrounding text color unless the
  author intentionally styles them otherwise. MathML Core explicitly shows
  examples where a formula inherits its parent color.
- `display`, `math-style`, `math-depth` and `math-shift`
  The stylesheet sets `math-style` on `math` to reflect inline or display layout and adjusts `display` for specific tables and cells. It avoids a blanket override and leaves `math-depth` and `math-shift` to the browser.
- `direction`
  This should not be blanket-reset in a way that overrides explicit
  `dir="rtl"` on a formula. Mirror the Core default only when `dir` is absent.

In practice, “reset everything” approaches such as `all: initial`,
`all: unset`, or `all: revert` are too blunt:

- they can wipe out useful inherited styling such as color
- they can diverge from the MathML Core user-agent stylesheet rather than
  mirror it
- `all` does not even affect `direction`, so it is not a complete solution
- they make debugging harder because too many unrelated properties change at once

The better pattern is:

- reset only the properties that commonly break math layout
- preserve useful inheritance where the platform expects it
- add browser-specific guards only when there is a demonstrated rendering issue

## Use of `unset` and `all: revert`

Using `unset` on text properties is usually the wrong tool here.

For inherited properties, `unset` behaves like `inherit`, which is exactly what we are trying to prevent.

Using `all: revert` or similarly broad resets also tends to be too aggressive:

- it can remove useful author styling we intentionally want
- it can obscure which properties actually matter
- it makes debugging harder

For this project, the better approach is:

- keep a small, explicit list of text-oriented resets
- add browser-workaround properties only when there is a concrete rendering problem

One practical example from this project is `text-transform`:

- Start with `text-transform: none` to clear case transformations inherited from prose.
- Restore `math-auto` on `mi` elements as specified by MathML Core.
- Keep `text-transform: none` for identifiers marked `mathvariant="normal"`.

## Reset Target Scope: `math, math *`

Resetting only the `<math>` element is not always enough.

A page can contain selectors such as:

```css
article * {
  hanging-punctuation: first;
}
```

That would apply directly to descendants like `<mo>` or `<mtext>`, even if `<math>` itself was reset.

That is why the baseline uses both:

- `math`
- `math *`

This is defensive, but deliberate.

## Targeting individual elements with `mathml.layoutClass`

The default output omits layout classes. Set `mathml: { layoutClass: true }` to add classes to existing elements that match these structures after TeX expansion. Both MathML modes support the option.

- `math-layout-prime` targets an `<mo>` containing one of `′`, `″`, `‴` or `⁗`.
- `math-layout-msup-bar` targets an `<msup>` with a vertical bar `|` in the base `<mo>` and an `<mn>` exponent, as in `|x|^2`. It skips `|x|^n`.
- `math-layout-integral` targets an `<msubsup>` whose base is an `<mo>` containing `∫`, as in `\int_0^1`. A single lower limit or an `<munderover>` does not match.

A single string names the prime class. In a comma-separated string, empty slots keep their position. For example, `',bar,integral'` skips primes and names the other two classes. An object accepts `prime`, `msupBar` and `integral`. Set an individual value to `true` to use its default class name.

The distributed stylesheets leave these classes unstyled. The yellow highlighting in pane B of [sample 08](../../examples/index.html#08) under 「クラスの有無」 belongs to the example. Class selectors work directly on the MathML elements without extra wrappers or `data-mjx-*` attributes.

## When equation numbers disappear or move to the left

The stylesheet matches `mtd[id^="mjx-eqn"]` in the first cell of an `mlabeledtr` in the outer display table. Compare the output of `\tag{1}` in [sample 01](../../examples/index.html#01) with the DOM after the host page has processed it.

1. Check that the output contains the label cell and its text. The [MathML Core notes](mathml-core-interop-notes.md) explain why `mathml.report` may flag `mlabeledtr`.
2. If post-processing removes the `id` or prepends another string, the selector no longer matches. The `mathjax.setDataAttrs` option controls MathJax `data-*` attributes. Equation numbering works with its default value.
3. If the label cell is intact, check the applied stylesheet and the width available to the formula. The optional `mathml.layoutClass` hooks target primes, integrals and similar details. Labels work independently of these classes.

## Troubleshooting order

When native MathML looks wrong, debug CSS before debugging the MathML tree itself.

Recommended order:

1. Check punctuation/layout-affecting text properties:
   - `hanging-punctuation`
   - `letter-spacing`
   - `word-spacing`
   - `line-height`
2. Check typography policies that often leak from prose:
   - `text-transform`
   - `font-feature-settings`
   - `font-variant-ligatures`
   - `font-kerning`
3. Check whether your page applies broad selectors such as `article *`, `.content *`, or utility classes to every descendant.
4. Check font selection:
   - whether the intended math font is actually installed or loaded
   - whether the browser falls back to a different math-capable font
5. Only after that, inspect the MathML structure itself.

This order matters because many visible MathML bugs in real pages are caused by surrounding typography rules, not by the serialized MathML markup.

## Native MathML vs SVG

Native MathML and MathJax SVG have very different CSS needs.

### Native MathML

Needs protection from surrounding text typography because the browser is still doing the layout.

That is why the MathML baseline includes:

- text-spacing resets
- punctuation-hanging reset
- font control
- upright identifiers and equation number placement

### SVG

MathJax usually represents math glyphs as SVG paths. When input such as `\text{日本語}` produces SVG `<text>`, fonts on the viewing device also affect the result.

That means `style/math-svg.css` only needs simple container layout rules such as:

- inline vs block display
- margins
- centering block formulas
- horizontal scrolling for wide formulas. When MathJax gives both the wrapper and SVG a minimum width, only the wrapper shrinks to the column.

With `svg.inline.linebreak` enabled, one `mjx-container` can hold several SVGs. The stylesheet makes the inline wrapper an `inline-block`. For display math, `svg.block.linebreak` controls automatic wrapping at conversion time and defaults to `false`. Changing the column width in CSS leaves the computed rows intact.

An `mjx-break` containing a space separates adjacent inline SVGs. Prose letter and word spacing can widen the gap before an operator or unit. For this separator alone, `math-svg.css` uses a monospace font and subtracts the space's `1ch` advance to apply the width indicated by MathJax's `size`. A separator with `size="0"` adds nothing to spacing already drawn inside an SVG, such as `\,`. The `newline` attribute marks a forced break. Preserve the separators and their spaces when minifying HTML.

In the last expression of [sample 23](../../examples/index.html#23), check that `a=b` and `c=d` appear on separate lines. Browsers that ignore `mspace[linebreak="newline"]` in MathML join the two expressions. If the distinction matters, use rows in a display environment such as `aligned` or use SVG with the distributed stylesheet.

## Verifying CSS in a browser

Open [examples/index.html](../../examples/index.html). The default view uses identical markup in separate documents. Only B loads the distributed stylesheet. Check the stylesheet load, computed values, equation number position and font availability separately. The [examples README](../../examples/README.md) describes the controls and sources.

## File layout in this project

Source CSS:

- `style-src/math-mathml-base.css`
- `style-src/math-mathml-presentation.css`
- `style-src/math-mathml-newcm-font.css`
- `style-src/math-mathml-stix2-font.css`
- `style-src/math-svg.css`

Generated public CSS:

- `style/math-newcm.css`
- `style/math-stix2.css`
- `style/math-svg.css`

Rationale:

- `style-src/` is for maintainers
- `style/` is for consumers and npm package contents
- examples can keep linking a single stylesheet per output mode

## Practical recommendation

If you ship raw MathML in prose-heavy pages, start from this mindset:

- treat MathML as needing a small typography firewall
- mirror the MathML Core reset at author level
- add `hanging-punctuation: none` unless you know your page typography is safe
- keep SVG CSS separate and much smaller

If you are debugging a visual MathML issue, check text typography first:

- `hanging-punctuation`
- `letter-spacing`
- `word-spacing`
- `text-transform`
- `font-feature-settings`
- `font-kerning`
- `text-autospace`

Those are often more important than the MathML markup itself.
