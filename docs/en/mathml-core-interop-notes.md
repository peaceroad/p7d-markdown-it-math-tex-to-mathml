# MathML Core Interop Notes

This plugin emits **Presentation MathML** by default. It converts some math alphabets to Unicode for native browser rendering. The output can still contain elements outside MathML Core. Use `mathml.report` to find cases that need review. [日本語](../ja/mathml-core-interop-notes.md)

## Output formats and modes

- `mathjax.output` selects the format for both inline and display math. The default `'mathml'` produces `<math>`. With `'svg'`, MathJax wraps SVG output in `<mjx-container>`.
- `mathml.mode` controls how MathML represents math alphabets. Both `'browser'` (the default) and `'mathjax'` work in Node and browser bundles. Setting it to `'strict'` throws during setup.
- `mathml.report` enables diagnostics independently of the mode. It defaults to `false`.

Both MathML modes omit selected MathJax metadata and indent the markup by default. See the [README options](../../README.md#options) for `mathjax.setDataAttrs`, `mathml.inline.compact`, `mathml.block.compact` and `mathml.layoutClass`.

## Math alphabets in MathML Core

The [published MathML Core specification](https://www.w3.org/TR/mathml-core/) and [editor’s draft](https://w3c.github.io/mathml-core/) use `mathvariant="normal"` to cancel automatic italics on `<mi>`. They recommend the corresponding Unicode characters for other math alphabets.

For background on browser differences in legacy `mathvariant` handling, see the W3C minutes and the WebKit report in the [MathML Core implementation references](manual-rendering-checks.md#mathml-core-implementation-references).

## Current status by variant

Use the MathML mode comparison in [sample 10](../../examples/index.html#10) to inspect the generated HTML and the rendered glyphs. The table shows the relevant parts of each result with character references decoded.

| TeX | `browser` (default) | `mathjax` |
| --- | --- | --- |
| `x` | `<mi>x</mi>` | Same |
| `\mathrm{x}` | `<mi mathvariant="normal">x</mi>` | Same |
| `\mathbb{R}` | `ℝ` | `R` with `mathvariant="double-struck"` |
| `\mathbf{F}` | `𝐅` | `<mi mathvariant="bold">F</mi>` |
| `\mathcal{A}` | `𝒜` followed by variation selector U+FE00 | `A` with `mathvariant="script"` |
| `\mathfrak{g}` | `𝔤` | `g` with `mathvariant="fraktur"` |
| `\mathit{h}` | `ℎ` | `h` with `mathvariant="italic"` |

### `mathml: { mode: 'browser' }`

The serializer converts tokens that carry an explicit math variant. For example, the markup for `\mathbb{R}` contains `<mi>&#x211D;</mi>`. The browser handles automatic italics for plain `x`.

- Successful conversion removes `mathvariant`, `data-mjx-variant` and `data-mjx-mathvariant` from the token, even with `mathjax.setDataAttrs: true`.
- For a single-character italic `<mi>` without a Unicode mapping, the serializer clears the variant and leaves styling to the browser.
- Where CSS can approximate a variant, the serializer adds an inline style. For example, `\mathbf{+}` retains `mathvariant="bold"` and gains `style="font-weight: bold"`.
- Where neither conversion nor approximation is available, the serializer keeps the variant. For example, `\mathbb{+}` produces `<mo mathvariant="double-struck">+</mo>`. The resulting glyph depends on the browser and font.

### `mathml: { mode: 'mathjax' }`

This mode skips the variant conversion and keeps MathJax’s `mathvariant` attributes. The distributed CSS provides limited styling for `bold` and `bold-italic`. Check the markup and the visual result separately.

## TeX packages and Core elements

`mathjax.texPackages` selects the TeX packages active on a MarkdownIt instance. A supplied list replaces the defaults. The plugin always adds `base`. With `[]`, for example, `\cancel{x}` produces an `<merror>`. The list leaves the preloaded modules unchanged and does not restrict the output to Core elements.

With the default TeX packages, both MathML modes preserve the following structures.

- `\tag{1}` puts the label in an `<mlabeledtr>`. The [distributed CSS](mathml-css-notes.md) positions labels in the outer table.
- `\cancel{x}` uses `<menclose>`. The distributed CSS leaves the stroke to the browser. If the stroke carries meaning, compare the SVG rendering in [sample 12](../../examples/index.html#12).

Reproducing these structures would require more than character substitution. See the [security boundary](../../README.md#security-boundary) when processing untrusted input.

## `mathml.report`

Pass an `env` object to `md.render()` or `md.renderInline()`. The plugin adds one entry to `env.mathmlReport` for each formula with findings. The `tex` field contains the input passed to MathJax without delimiters, `display` is `true` for display math, and `issues` lists the findings for the formula.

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

| `type` | What to check |
| --- | --- |
| `math-error` | MathJax emitted `<merror>`. Check TeX syntax and enabled packages. |
| `non-core-element` | The element name falls outside the plugin’s Core element list. Check labels and cancellation strokes. |
| `nested-mathsize` | A `mathsize` occurs inside another one. The issue records the inner `value` and the nearest enclosing `ancestorValue`. |
| `legacy-mathvariant` | A `mathvariant` value other than `normal` remains in the output. |
| `style-fallback-mathvariant` | The `browser` mode added inline CSS to approximate the variant. |
| `unsupported-mathvariant` | The `browser` mode has no mapping for this variant name. |
| `unconverted-mathvariant` | The `browser` mode recognizes the variant but could neither map these characters to Unicode nor approximate them with CSS. |

- Consecutive size declarations such as `$\tiny x, \small x, \large x$` nest relative sizes. Group them as `${\tiny x}, {\small x}, {\large x}$` to compare sizes against the same parent. See [sample 11](../../examples/index.html#11).
- The report groups repeated findings within a formula and lists variant conversion issues first. If an internal variant and its emitted value differ, both may appear. For example, `\mathcal{+}` can report `-tex-calligraphic` and `script`.
- Entries follow conversion order. Markdown-it processes blocks before inline content, so a display equation may precede an earlier inline formula in the report.
- When enabled, reporting resets the array on every parse. SVG output leaves it empty. When disabled, the plugin leaves the caller’s `env.mathmlReport` untouched.

An empty report cannot guarantee correct TeX or rendering. For example, the default packages can leave an unknown command in `<mtext>` without an `<merror>`.

## Source and attribution

The [plugin implementation](../../script/math-tex-to-mathml-core.js) adapts the Unicode mappings and CSS fallbacks from MathJax’s [Convert Mathvariant to Unicode](https://docs.mathjax.org/en/v4.0/advanced/synchronize/filters.html#convert-mathvariant-to-unicode) example. The plugin implements the tables and conversion locally. Both [MathJax](https://github.com/mathjax/MathJax-src) and its [documentation](https://github.com/mathjax/MathJax-docs) use the Apache-2.0 license.
