# Math rendering across browsers

Open the local [comparison page](../../examples/index.html). See the [examples README](../../examples/README.md) for the controls in Japanese and [MathML CSS notes](mathml-css-notes.md) for the stylesheet design. [日本語](../ja/manual-rendering-checks.md)

## What we observed on Windows

On December 27, 2026, we ran Chrome 159.0.8154.113 and Firefox 162.0.2 headless on Windows. We compared all 18 samples using MathML and SVG, NewCM and STIX Two Math, and column widths of 680, 470, 460, 320 and 240 px. We have yet to check Safari on macOS and iOS.

| Check | Chrome 159 | Firefox 162 |
| --- | --- | --- |
| MathML equation numbers without the stylesheet at 680 px | All 14 appeared on the left. Characters overlapped in sample 01. | All 14 were hidden. |
| MathML equation numbers with the stylesheet | All 14 moved from the right at 470 px to a separate line at 460 px. | The same positions. In sample 05, NewCM required horizontal scrolling to see all of (6) at 470 px. |
| [04 Long equations](../../examples/index.html#04) in MathML at 320 px | Wide equations scrolled horizontally. | Long equations wrapped onto multiple lines. |
| [12 Cancellation](../../examples/index.html#12) with `\cancel{x}` | MathML showed only `x`. SVG showed the diagonal stroke. | Both formats showed the stroke. |
| [14 Zeta function](../../examples/index.html#14) in MathML at 240 px | Scrolling the equation revealed the closing parenthesis on line 3. | Scrolling the equation revealed the closing parenthesis on line 3. |

With the distributed CSS, all 360 combinations per browser had zero horizontal page overflow. All equation numbers were readable after scrolling the equation where necessary. An SVG number is part of the artwork. For example, in sample 05 with NewCM at 320 px, only part of (6) is visible initially. Moving the number to a separate line is a MathML layout feature.

If a numbered equation looks too widely spaced in Firefox, select 「独立式の整形用空白」 in [sample 05](../../examples/index.html#05). A uses the defaults. B omits formatting newlines and indentation with `mathml: { block: { compact: true } }`. For the second equation with NewCM at 320 px, the horizontal scroll distance dropped from about 107 px to 25 px. The comparison page reports the maximum horizontal overflow across the measured equations and their outer tables in each pane.

## Reproducing the checks

1. After editing sample sources run `npm run build:examples`. After editing CSS run `npm run build:styles`. Use `npm test` to verify the generated files, then check the layout in the browser.
2. Compare A (no math stylesheet) with B (distributed CSS) in the default view. Check font loading separately from the computed style table. A check mark verifies a measured value. Inspect individual glyphs and strokes visually.
3. Select the stacking option (「縦に並べる」) and vary the width limit. Record the actual width shown at the top right of each pane. Compare fonts (「フォント」) and output formats (「MathML と SVG」).
4. Expand the generated HTML and stylesheet links to inspect the output. The page displays HTML generated at build time. To inspect diagnostics, render the same source using the [`mathml.report` example](mathml-core-interop-notes.md#mathmlreport). If it flags `mlabeledtr` or `menclose`, look for the number or cancellation stroke in the rendered equation.

### Alignment and scrolling

- In [01 Equation numbers](../../examples/index.html#01) and [02 Aligned equations](../../examples/index.html#02), check that numbers clear the formula and equals signs line up. For single equations and two-column `align`, numbers move below the formula when the math container is narrower than 24em. The table checks only the first number. Inspect (A), (1) and (2) in [sample 18](../../examples/index.html#18).
- In [05 Long numbered equations](../../examples/index.html#05), check both ends of each formula, including (6). Scrolling one equation should leave the surrounding paragraphs in place.
- In pane B of [14 Zeta function](../../examples/index.html#14) at 240 px, check that 「番号なしの複数行式」 reads `auto` and 「本文からのはみ出し」 reads 0 px. Check the equals signs first, then scroll just the equation to the right to see the closing parenthesis on line 3. Restore 680 px and check centering in [13](../../examples/index.html#13) and [17](../../examples/index.html#17) as well.

### Characters and symbols

- In the final equation of [03 Matrices and delimiters](../../examples/index.html#03), both double vertical lines `‖` (U+2016) around the column vector should extend equally above and below the math axis.
- In [08 Superscripts and integrals](../../examples/index.html#08), compare the first two exponents. Use the class comparison to locate the optional styling hooks.
- In [09 Functions and parentheses](../../examples/index.html#09), check that the opening parenthesis clears the preceding letters in `\text{MSA}(LN)` and `\operatorname{MSA}(LN)`. Check inline and display math. On iOS Safari, compare normal rendering with Reader mode when available. If Reader mode helps, inspect inherited styles such as `hanging-punctuation`.
- In [10 Math alphabets](../../examples/index.html#10), compare the glyphs and markup for `\mathbb`, `\mathbf`, `\mathcal` and `\mathfrak` in `browser` and `mathjax` modes.

## Browser changes, September–December 2026

These notes summarize vendor reports. Repeat the relevant checks once preview fixes reach a stable browser.

- The Chrome release notes for [155](https://chromestatus.com/release-notes/155), [156](https://chromestatus.com/release-notes/156), [157](https://chromestatus.com/release-notes/157), [158](https://chromestatus.com/release-notes/158) and [159](https://chromestatus.com/release-notes/159) list no changes specific to MathML layout.
- [Firefox 160](https://www.firefox.com/en-US/firefox/160.0/releasenotes/) preserves accessible math structure in saved PDFs. [Firefox 162](https://bugzilla.mozilla.org/show_bug.cgi?id=2091120) exposes MathML through Windows UI Automation. A [fix for Firefox 163](https://bugzilla.mozilla.org/show_bug.cgi?id=2097408) addresses shadows and text decorations influencing MathML layout.
- [Safari 27.0](https://webkit.org/blog/18325/webkit-features-for-safari-27-0/) improved multi-character operators and limits on grouped operators. [Safari 27.3](https://webkit.org/blog/18661/webkit-features-for-safari-27-3/) corrected the symmetry of the double vertical line. Check sample 03.
- [Safari Technology Preview 257](https://webkit.org/blog/18652/release-notes-for-safari-technology-preview-257/) fixed minimum and maximum widths on MathML elements. [Preview 259](https://webkit.org/blog/18688/release-notes-for-safari-technology-preview-259/) corrected centering and overflow in display math. Check both ends of the equations and the scroll range in samples 04, 05 and 14.

When reporting a problem, include the browser version, device and OS, sample number, actual column width, font, output format and stylesheet. Record any effect of scrolling or switching to Reader mode.

## MathML Core implementation references

Browser engines sometimes implement features before stable releases enable them by default. When revisiting the stylesheets or the generated markup, compare these reports with the samples in the target browser.

- **Interoperability.** Eri Pazos of Igalia published *Interop and MathML Core* as a [blog post (November 27, 2025)](https://conflor.es/blog/2025-11-27-interop-and-mathml/) and gave a [FOSDEM talk (January 31, 2026, video and slides)](https://archive.fosdem.org/2026/schedule/event/NJM3KB-mathml-core/). The talk traces nested exponents and right-to-left notation from specification to implementation.
- **Positioning and legacy attributes.** The [W3C MathML Core meeting minutes (July 27, 2026)](https://lists.w3.org/Archives/Public/www-math/2026Aug/0000.html) cover `float` and `position` inside formulas and the transition away from legacy `mathvariant` values.
- **Math fonts and superscripts.** The MathML-Core section of [Igalia’s progress report (October 29, 2026)](https://www.igalia.com/2026/10/29/Celebrating-STF-Funded-Improvements-to-Web-Interoperability.html) covers `font-family: math`, `math-depth`, `math-shift` and `font-size: math`. Compare exponent size and placement in [sample 08](../../examples/index.html#08).
- **Math alphabets in Safari.** In [Igalia and WebKit (November 25, 2026)](https://mariospr.org/2026/11/25/igalia-and-webkit-status-update-and-plans-2026/), Mario Sánchez Prada lists enabling the new `mathvariant` behavior by default as a next step for WebKit. Compare `browser` and `mathjax` output in [sample 10](../../examples/index.html#10).
