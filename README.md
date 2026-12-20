# p7d-markdown-it-math-tex-to-mathml

This markdown-it plugin uses MathJax v4 to convert inline (`$...$`) and block (`$$...$$`) TeX expressions to MathML or SVG. MathML is the default.

**Upgrading to 0.4.0** — If you pass options to `.use()`, see the [migration guide](#migrating-from-the-flat-options). Version 0.4.0 rejects the old top-level keys. Calls without options need no changes.

## Install

```sh
npm install markdown-it @peaceroad/markdown-it-math-tex-to-mathml
```

The plugin installs `@mathjax/src` as a dependency.

## Use

Use an ES module. The Node entry uses top-level `await` to preload TeX extensions so that `md.render()` can run synchronously. For untrusted input, review the [security boundary](#security-boundary) before displaying the result.

```js
import mdit from 'markdown-it'
import mditMathTexToMathML from '@peaceroad/markdown-it-math-tex-to-mathml'

const md = mdit().use(mditMathTexToMathML)
let html = md.render('Here is an example of an inline formula $E=mc^2$.')
/* Output:
<p>Here is an example of an inline formula <math xmlns="http://www.w3.org/1998/Math/MathML">
  <mi>E</mi>
  <mo>=</mo>
  <mi>m</mi>
  <msup>
    <mi>c</mi>
    <mn>2</mn>
  </msup>
</math>.</p>
*/

html = md.render('$$\nx^2+y^2=z^2\n$$')
/* Output:
<math xmlns="http://www.w3.org/1998/Math/MathML" display="block">
  <msup>
    <mi>x</mi>
    <mn>2</mn>
  </msup>
  <mo>+</mo>
  <msup>
    <mi>y</mi>
    <mn>2</mn>
  </msup>
  <mo>=</mo>
  <msup>
    <mi>z</mi>
    <mn>2</mn>
  </msup>
</math>
*/
```

### Browser bundles

Use a bundler that resolves the `browser` export condition and MathJax's internal imports. If the bundler skips that condition, import the browser entry explicitly.

```js
import mdit from 'markdown-it'
import mditMathTexToMathML from '@peaceroad/markdown-it-math-tex-to-mathml/script/math-tex-to-mathml.js'

const md = mdit().use(mditMathTexToMathML)
document.querySelector('#preview').innerHTML = md.render('Inline $E=mc^2$.')
```

### TeX packages

By default, the plugin preloads MathJax TeX extensions from `@mathjax/src`, excluding `bussproofs` and `bboldx`. `bboldx` is intentionally left out so `\mathbb` does not become a MathJax-private variant that depends on `data-mjx-*` metadata. The `fontsizev3` compatibility package is preloaded for opt-in use, but is excluded from the default active package set so the corrected font-size macro values introduced in MathJax v4.1.2 are used by default.

The default package set is intentionally broad for compatibility. If you want stricter TeX support, pass `mathjax.texPackages` to limit the active MathJax TeX packages for that `MarkdownIt` instance. The entry still preloads the default extension modules at startup for synchronous conversion.

### Parser lifetime

The first formula on each `MarkdownIt` instance initializes its MathJax document. Reuse the instance for related input to amortize this cost. TeX definitions such as `\newcommand` persist across renders on that instance. Use separate instances for independent documents that need separate macro definitions.

### Output contract

The default output is Presentation MathML. Choose how the plugin serializes it with `mathml.mode`.

- The default MathML mode is `mathml: { mode: 'browser' }`.
- Browser mode applies project-level normalization to **explicit variant-origin tokens** such as `\mathbb`, `\mathbf`, `\mathcal`, `\mathfrak`, and `\mathit`, using Unicode mathematical alphanumeric output where possible and limited inline-style fallback where Unicode is not available.
  - When browser mode falls back to inline style (for example `\mathbf{+}`), it keeps the legacy `mathvariant` attribute and adds presentational style so current browsers still render while future browsers can take advantage of the preserved attribute.
- Ordinary identifiers such as plain `$x$` are left alone.
- Non-Core constructs such as `\cancel` / `<menclose>` and `\tag` / `<mlabeledtr>` are preserved as Presentation MathML structures.
- `mathml: { mode: 'mathjax' }` is the opt-out that keeps output closer to MathJax's broader Presentation MathML serialization.
- Neither mode is a strict MathML Core-only subset.
- `mathjax.texPackages` controls TeX parser behavior for a given `MarkdownIt` instance. It does **not** guarantee that the resulting MathML is limited to MathML Core constructs.

For production native MathML output, use `mathml: { report: true }` in preview or CI and treat `math-error`, `non-core-element`, `nested-mathsize`, and residual `mathvariant` findings according to your browser-support policy. If visual fidelity must match MathJax layout for broad TeX input, use `mathjax: { output: 'svg' }` for that surface.

### Security boundary

The default TeX packages can preserve author-supplied attributes such as `href`, `style` and `class`. Both markdown-it's `html: false` and the plugin's `mathjax: { setDataAttrs: false }` leave this generated markup unsanitized.

For untrusted Markdown or TeX input, use an explicit `mathjax.texPackages` allowlist that omits packages you do not need (for example, start with `['base', 'ams']`), and sanitize the final rendered HTML with a sanitizer configured to preserve the MathML or SVG elements and attributes you intentionally support. Apply this policy to the complete HTML so it also covers markup from markdown-it and other plugins.

## Options

With no options, the plugin emits MathML. Set `mathjax: { output: 'svg' }` to select SVG. Use `mathjax` for shared conversion settings, `mathml` for MathML formatting and diagnostics, and `svg` for SVG layout and fonts.

```js
const md = mdit().use(mditMathTexToMathML, {
  mathjax: {
    output: 'mathml',
    setDataAttrs: false,
    em: 16,
    ex: 8,
    containerWidth: 680,
    // Omit texPackages for the default set. Use [] for base only.
  },
  mathml: {
    mode: 'browser',
    layoutClass: '',
    report: false,
    block: { compact: false },
    inline: { compact: false },
  },
  svg: {
    font: '',
    fontCache: 'local',
    scale: 1,
    block: { linebreak: false },
    inline: { linebreak: true },
  },
})
```

The first successful `.use()` captures the settings for that MarkdownIt instance. Subsequent calls are ignored. Supply only the fields you need. Setup validates `mathjax.output` and `mathml.mode` for both formats and reads `svg` only when SVG output is selected.

### Migrating from the flat options

Remove the previous top-level keys even if their values are empty. The first registration rejects each removed key with a migration hint. Use nested objects as shown above. The paths below refer to properties inside those objects.

| Previous option | New setting |
| --- | --- |
| `useSvg: true` | `mathjax.output` set to `'svg'` |
| `useSvg: false` | Omit `mathjax.output` or set it to `'mathml'` |
| `setMathJaxDataAttrs` | `mathjax.setDataAttrs` |
| `texPackages` | `mathjax.texPackages` |
| `em`, `ex`, `containerWidth` | `mathjax.em`, `mathjax.ex`, `mathjax.containerWidth` |
| `mathmlMode` | `mathml.mode` |
| `mathmlLayoutClass` | `mathml.layoutClass` |
| `mathmlReport` | `mathml.report` |
| `compactBlockMathML` | `mathml.block.compact` |
| `compactInlineMathML` | `mathml.inline.compact` |
| `svgFont` | `svg.font` |
| `svgFontCache` | `svg.fontCache` |
| `svgScale` | `svg.scale` |
| `svgLinebreaks.width` | `svg.block.linebreak` |
| `svgLinebreaks.inline` | `svg.inline.linebreak` |
| `svgFontPath` | Removed. Delete the key. |

The report remains at `env.mathmlReport`. The plugin now exposes two SVG line break settings. Moving a width to `svg.block.linebreak` **enables block wrapping**. To keep the single-line behavior of 0.3.4, omit it. To wrap at the full container width, use `true`. See the [SVG example](#svg-options).

### Shared MathJax settings

- `mathjax.output` accepts `'mathml'` (default) or `'svg'`. The choice applies to both inline and block math.
- `mathjax.setDataAttrs` defaults to `false` and omits MathJax metadata such as `data-latex`, `data-latex-item`, `data-mjx-*`, `data-semantic-*`, `data-break-align`, `data-mml-node`, `data-c`, `data-cramped` and `data-speech-node`. Set it to `true` to retain metadata for debugging, MathJax reprocessing or exploration tools. Other `data-*` attributes and attributes such as `xmlns`, `display`, `viewBox`, `role` and `aria-*` are preserved.
- `mathjax.em` (16), `mathjax.ex` (8) and `mathjax.containerWidth` (680) are pixel metrics passed to MathJax. Non-numeric or non-finite values fall back to the defaults. The browser lays out native MathML. For SVG, `containerWidth` provides the reference width for percentage calculations. Setting it alone leaves automatic block wrapping off.
- `mathjax.texPackages` takes an array or a comma-separated string of TeX package names. Omit it for the broad default set. The plugin always includes `base`, so `[]` selects only `base`. For example, `mathjax: { texPackages: ['ams', 'newcommand'] }` enables those two extensions. Include `fontsizev3` explicitly if you need pre-4.1.2 font-size macro values.

### MathML options

- `mathml.inline.compact` (default `false`) omits formatting whitespace in inline MathML.
- `mathml.block.compact` (default `false`) does the same for block MathML. The block token keeps its final newline.
  Both options preserve the text and attributes serialized by MathJax, including spaces in `<mtext>` and line breaks in retained `data-latex` values. The number of newlines in `math_inline.content` cannot tell a downstream plugin how many source lines the formula spans.
- `mathml.layoutClass` (default `''`) adds classes to prime operators and layout helpers. Set it to `true` to enable default class names (`math-layout-prime`, `math-layout-msup-bar`, `math-layout-integral`). Pass a single string to style prime operators only, pass a comma-separated string (`"prime,msupBar,integral"`) to set all three slots positionally, or pass an object with the keys `{ prime, msupBar, integral }`.
- `mathml.mode` controls [MathML serialization](#output-contract). The default `'browser'` mode normalizes explicit variants for native MathML. The `'mathjax'` mode skips that normalization and still emits MathML. To switch formats, set `mathjax.output`.
- `mathml.report` (default `false`) resets `env.mathmlReport` to an empty array at the start of each render when enabled. MathML serialization adds one entry per formula with findings. SVG leaves the array empty. When disabled, the plugin leaves the caller's field untouched. Findings can include `math-error`, `non-core-element`, `legacy-mathvariant`, `style-fallback-mathvariant`, `unsupported-mathvariant`, `unconverted-mathvariant`, or `nested-mathsize`.
  `math-error` reports MathJax `<merror>` output, which usually means a TeX input/package error such as a macro that is unavailable under the selected `mathjax.texPackages`.
  `nested-mathsize` reports TeX font-size declarations that became nested relative `mathsize` values, such as `$\tiny x, \small x, \large x$`. For native MathML output, group size changes (`${\tiny x}, {\small x}, {\large x}$`) when you need side-by-side size comparisons, because CSS `em` values are relative to the current parent size.

### SVG options

To wrap display equations at 480 pixels and keep each inline formula together, set the container width once and enable block line breaking.

```js
const md = mdit().use(mditMathTexToMathML, {
  mathjax: { output: 'svg', containerWidth: 480 },
  svg: {
    block: { linebreak: true },
    inline: { linebreak: false },
  },
})
```

- `svg.block.linebreak` defaults to `false`. Set it to `true` to wrap at `100%` of `mathjax.containerWidth`. For a different target, use a positive percentage such as `'80%'` (384 pixels in this example) or a length such as `'24em'` or `'360px'`. Supported units are `%`, `em`, `ex`, `px`, `pt`, `pc`, `in`, `mm`, `cm` and `mu`. Bare numbers and invalid lengths fail at setup.
- `svg.inline.linebreak` defaults to `true`, allowing an inline expression such as `$x+y$` to split into multiple SVGs at possible line breaks. Set it to `false` to keep each inline expression in one SVG.

MathJax lays out a block inside a single SVG at conversion time. An indivisible expression can exceed the target width. Resizing the page does not recalculate the rows. Inline segmentation is independent of the block width.

- `svg.font` accepts a MathJax SVG font class or instance such as `MathJaxStix2Font`. Omitting it or passing `''` selects New Computer Modern. In Node, string names such as `'stix2'` or `'@mathjax/mathjax-stix2-font'` also work. A missing font package causes setup to fail, including for the default `@mathjax/mathjax-newcm-font` dependency.
  Node resolves known font names and classes to the matching CommonJS package for synchronous glyph loading. A supplied font instance keeps its configured glyphs. Each SVG font loads the ranges it needs on demand. The plugin composes with an existing synchronous `asyncLoad` bridge. A non-synchronous bridge causes a render error.
- `svg.scale` defaults to `1` and sets MathJax's SVG scale factor.
- `svg.fontCache` defaults to `'local'`, embedding `<defs>` and `<use>` references in each expression. Use `'none'` to emit paths directly. The plugin serializes each SVG independently, so there is no shared page-level cache. Setup rejects `'global'` and other unsupported values.

## Markdown syntax

### Block math and line comments

A complete `$$x+y$$` on its own line or a pair of `$$` delimiter lines can start a math block immediately after a paragraph. No blank line is required. An unmatched opening `$$` leaves the paragraph intact. In `Text $$x+y$$ more`, the double dollars stay literal.

With line deletion enabled in `@peaceroad/markdown-it-renderer-inline-text` 0.12.0, markdown-it recognizes code and math blocks before the renderer removes literal `★` and `%%` comment lines from inline input. This works in either plugin order.

```markdown
★Editor note
$$
★A = B
%% TeX comment
$$
```

The renderer removes the editor note. MathJax receives both lines inside the block and interprets them as TeX. With `mathjax: { setDataAttrs: true }`, even TeX comments can remain in the output metadata.

In a paragraph, the renderer deletes comment lines before inline math parsing. Given the following input, the first line disappears and `y$` remains as text.

```markdown
★Note $x+
y$
```

### Inline dollar parsing

- Inline math uses single-dollar delimiters only.
- An opening `$` is considered only when it is not escaped, is not part of `$$`, is not followed by whitespace or another `$`, and is not preceded by a digit.
- Currency-like prose is left literal when `$` appears at the start of the line or after whitespace, is followed by a number-like token (`5`, `5.20`, `5,000`), and that token is immediately followed by whitespace, end of line, `.`, `,`, or `:`.
- A digit-leading candidate still needs a valid closing `$`; the parser will not skip an invalid close delimiter just to absorb a later `$...$` span.
- Closed numeric formulas such as `$5$` and `$5^2$` still render as math.
- If you want numeric-leading inline math that should not look like currency prose, continue the TeX expression immediately after the number. Examples: `$5\,a$`, `$5\,\mathrm{kg}$`, `$5\text{ apples}$`. `$5\ a$` also works, but `\,`, `\mathrm{}`, or `\text{}` are clearer in source.

## Styling MathML

This plugin does not force a MathML font by itself. For MathML output, the browser will use whatever math-capable font your page selects, so use CSS to pin one and to style the `math-layout-*` classes emitted by `mathml.layoutClass`.

If prime symbols or `|^2` style superscripts look too small in MathML output, enable `mathml.layoutClass` and add CSS.

```js
const md = mdit().use(mditMathTexToMathML, {
  mathml: { layoutClass: true },
})
```

See `style/math-newcm.css` (and `style/math-stix2.css`) for the full baseline styles.
Both baseline styles assume a locally installed math font by default.
Replace the `@font-face` source if you want to host the font files yourself.
The shared MathML source is split into a Core-aligned baseline (`style-src/math-mathml-base.css`) and a shared presentation/layout layer (`style-src/math-mathml-presentation.css`); the font-specific fragments and the SVG stylesheet source also live in `style-src/`.
The public `style/math-newcm.css`, `style/math-stix2.css`, and `style/math-svg.css` files are generated standalone bundles so sample HTML and consumer `<link>` tags can keep pointing at a single stylesheet.

The shared baseline mirrors the MathML Core user-agent reset for text-oriented properties such as `direction`, `text-indent`, `letter-spacing`, `word-spacing`, `line-height`, `font-family`, `font-style`, and `font-weight`.
It also adds a few author-level guards that MathML Core does not explicitly list, such as `hanging-punctuation: none`, because modern article typography can visibly break native MathML on some browsers.

Minimal example:

```css
@font-face {
  font-family: custom-math;
  src: local('NewCMMath-Regular'),
       url('/fonts/math/NewCMMath-Regular.otf') format('opentype');
  font-style: normal;
  font-weight: 400;
}

math {
  font-family: custom-math, math;
}
```

When editing the shared baseline or any CSS source under `style-src/`, rebuild the standalone CSS files with:

```sh
npm run build:styles
```

## SVG fonts

For browser bundles, install any optional font packages you import.

- Use the browser entry (or a bundler that honors the `browser` export condition).
- Omit `svg.font` for the base New Computer Modern glyphs. Pass a font class or instance to select another font or supply additional glyphs. String names are available only in Node.
- Synchronous `md.render()` requires any additional glyph data to be ready before rendering.

The default New Computer Modern font provides the base glyphs.

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
})
```

For a literal `★` in a math block, New Computer Modern needs its `shapes` module. In a browser bundle using MathJax 4.1.3, install `@mathjax/mathjax-newcm-font` and load the shapes into the font instance. The Node entry loads these glyphs automatically. MathML output requires no SVG font setup.

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'
import { MathJaxNewcmFont } from '@mathjax/mathjax-newcm-font/mjs/svg.js'
import '@mathjax/mathjax-newcm-font/mjs/svg/dynamic/shapes.js'

const font = new MathJaxNewcmFont()
MathJaxNewcmFont.dynamicFiles.shapes.setup(font)
const md = mdit().use(plugin, { mathjax: { output: 'svg' }, svg: { font } })
md.render('$$★A=B$$')
```

To use STIX Two Math, install `@mathjax/mathjax-stix2-font` and pass its font class.

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'
import { MathJaxStix2Font } from '@mathjax/mathjax-stix2-font/mjs/svg.js'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
  svg: { font: MathJaxStix2Font },
})
```

In Node, you can also select an installed font by name.

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
  svg: { font: 'stix2' }, // newcm, stix2, pagella, termes
})
```

## Project references

The repository includes these guides and tools.

- `docs/en/mathml-css-notes.md` / `docs/ja/mathml-css-notes.md`: CSS baseline for native MathML
- `docs/en/mathml-core-interop-notes.md` / `docs/ja/mathml-core-interop-notes.md`: MathML Core interoperability
- `docs/en/mathjax-font-notes.md` / `docs/ja/mathjax-font-notes.md`: MathML/SVG font setup
- `docs/en/manual-rendering-checks.md` / `docs/ja/manual-rendering-checks.md`: manual browser-rendering checks
- `python tools/convert-newcm-woff2.py --input <path-to-NewCMMath-Regular.otf> [--output <path-to-output.woff2>]`: convert a user-supplied local NewCM Math OTF into a WOFF2 asset with project metadata (use `python3` instead if that is how your environment exposes Python 3; the npm script is only a thin wrapper around `python`)
