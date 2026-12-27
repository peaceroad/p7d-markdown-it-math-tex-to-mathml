# p7d-markdown-it-math-tex-to-mathml

This markdown-it plugin uses MathJax v4 to convert inline (`$...$`) and block (`$$...$$`) TeX expressions to MathML or SVG. MathML is the default.

**Upgrading from 0.4.0** — Version 0.5.0 exports the [stylesheets](#styling-mathml) for CSS-aware bundlers. If you use these styles, check the new inline size and spacing, superscripts and equation numbers on narrow pages. Remove overrides of the retired `--math-letter-spacing` property. Scripts that replace an existing NewCM WOFF2 file now need `--force`. Plugin options and generated markup are unchanged.

**Upgrading from 0.3.x or earlier** — If you pass options to `.use()`, see the [migration guide](#migrating-from-the-flat-options). Since 0.4.0 the plugin rejects the old top-level keys. Calls without options need no changes.

## Install

```sh
npm install markdown-it @peaceroad/markdown-it-math-tex-to-mathml
```

The plugin installs `@mathjax/src` as a dependency. The examples here use markdown-it 15 and MathJax 4.1.3. You can leave markdown-it’s `html` option at its default of `false`.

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

The first formula on each `MarkdownIt` instance initializes its MathJax document. TeX definitions such as `\newcommand` persist across renders on that instance. Use separate instances for independent documents that need separate macro definitions.

Conversion happens during parsing. In `md.parse()`, display math becomes an `html_block` token with a source-line `map`. Inline math becomes a `math_inline` child with `markup` set to `'$'`. Both tokens store the generated markup in `content`. Markdown-it processes blocks before inline content. A display formula cannot rely on a macro defined earlier in an inline formula in the same render.

### Output contract

The default output is Presentation MathML. Choose how the plugin serializes it with `mathml.mode`.

- The default MathML mode is `mathml: { mode: 'browser' }`.
- Browser mode converts characters in `\mathbb`, `\mathbf`, `\mathcal`, `\mathfrak` and `\mathit` to Unicode where possible. For some unmapped symbols it adds inline CSS. For example, `\mathbf{+}` keeps `mathvariant="bold"` and gains `style="font-weight: bold"`.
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

The report remains at `env.mathmlReport`. For SVG output, setup also rejects `svg.block.width`. Use `svg.block.linebreak` for the target width. Moving a width to `svg.block.linebreak` **enables block wrapping**. To keep the single-line behavior of 0.3.4, omit it. To wrap at the full container width, use `true`. See the [SVG example](#svg-options).

### Shared MathJax settings

- `mathjax.output` accepts `'mathml'` (default) or `'svg'`. The choice applies to both inline and block math.
- `mathjax.setDataAttrs` defaults to `false`. The plugin filters `data-latex`, `data-latex-item`, `data-mjx-*`, `data-semantic-*`, `data-break-align`, `data-mml-node`, `data-c`, `data-cramped` and `data-speech-node`. Other attributes can remain, including `data-table` and `data-labels` in numbered SVG output. Set it to `true` to keep MathJax metadata for debugging or reprocessing. In `browser` mode a successful Unicode conversion still removes the original variant markers.
- `mathjax.em` (16), `mathjax.ex` (8) and `mathjax.containerWidth` (680) are pixel metrics passed to MathJax. Non-numeric or non-finite values fall back to the defaults. The browser lays out native MathML. For SVG, `containerWidth` provides the reference width for percentage calculations. Setting it alone leaves automatic block wrapping off.
- `mathjax.texPackages` takes an array or a comma-separated string of TeX package names. A supplied list replaces the default set. Omit it for the broad default set. The plugin always includes `base`, so `[]` selects only `base`. For example, `mathjax: { texPackages: ['ams', 'newcommand'] }` enables those two extensions. Include `fontsizev3` explicitly if you need pre-4.1.2 font-size macro values.

### MathML options

- `mathml.inline.compact` (default `false`) omits formatting whitespace in inline MathML.
- `mathml.block.compact` (default `false`) does the same for block MathML. The block token keeps its final newline.
  Both options preserve the text and attributes serialized by MathJax, including spaces in `<mtext>` and line breaks in retained `data-latex` values. The number of newlines in `math_inline.content` cannot tell a downstream plugin how many source lines the formula spans.
- `mathml.layoutClass` (default `''`) adds classes to prime operators and layout helpers. Set it to `true` to enable default class names (`math-layout-prime`, `math-layout-msup-bar`, `math-layout-integral`). Pass a single string to style prime operators only, pass a comma-separated string (`"prime,msupBar,integral"`) to set all three slots positionally, or pass an object with the keys `{ prime, msupBar, integral }`.
- `mathml.mode` controls [MathML serialization](#output-contract). The default `'browser'` mode normalizes explicit variants for native MathML. The `'mathjax'` mode skips that normalization and still emits MathML. To switch formats, set `mathjax.output`.
- `mathml.report` defaults to `false`. When enabled, it resets `env.mathmlReport` to an empty array at the start of each parse, including calls through `render()` and `renderInline()`. MathML serialization adds one entry per formula with findings. SVG leaves the array empty. When disabled, the plugin leaves the caller's field untouched. Findings can include `math-error`, `non-core-element`, `legacy-mathvariant`, `style-fallback-mathvariant`, `unsupported-mathvariant`, `unconverted-mathvariant`, or `nested-mathsize`.
  `math-error` reports MathJax `<merror>` output. With the default packages, an unknown command can appear as `<mtext>` without a finding. See the [report examples](docs/en/mathml-core-interop-notes.md#mathmlreport) for the issue fields and limits of this check.
  `nested-mathsize` reports a `mathsize` attribute inside another element with `mathsize`. This can happen with consecutive TeX size declarations, such as `$\tiny x, \small x, \large x$`. For native MathML output, group size changes (`${\tiny x}, {\small x}, {\large x}$`) when you need side-by-side size comparisons, because CSS `em` values are relative to the current parent size.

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
- `svg.inline.linebreak` defaults to `true`, allowing an inline expression such as `$x+y$` to split into multiple SVGs at possible line breaks. Set it to `false` to keep each inline expression together. The distributed SVG stylesheet uses an `inline-block` wrapper. Keep the `mjx-break` elements and their spaces between SVGs. The stylesheet uses them for operator spacing and explicit line breaks. Automatic wrapping depends on the available space and page CSS.

MathJax lays out the rows of a block inside one outer SVG at conversion time. A numbered equation can contain nested SVGs. An indivisible expression can exceed the target width. Resizing the page does not recalculate the rows. Inline segmentation is independent of the block width.

- `svg.font` accepts a MathJax SVG font class or instance such as `MathJaxStix2Font`. Omitting it or passing `''` selects New Computer Modern. In Node, use `'newcm'`, `'stix2'`, `'pagella'` or `'termes'`, or their full package names such as `'@mathjax/mathjax-stix2-font'`. A missing font package causes setup to fail, including for the default `@mathjax/mathjax-newcm-font` dependency.
  Node resolves known font names and classes to the matching CommonJS package for synchronous glyph loading. A supplied font instance keeps its configured glyphs. Each SVG font loads the ranges it needs on demand. The plugin composes with an existing synchronous `asyncLoad` bridge. A non-synchronous bridge causes a render error.
- `svg.scale` defaults to `1` and sets MathJax's SVG scale factor.
- `svg.fontCache` defaults to `'local'`, embedding `<defs>` and `<use>` references in each expression. Use `'none'` to emit glyph paths directly. In either mode, characters missing from the math font can use SVG `<text>` and depend on the viewer’s fonts. The plugin serializes each SVG independently, so there is no shared page-level cache. Setup rejects `'global'` and other unsupported values.

## Markdown syntax

### Block math and line comments

A complete `$$x+y$$` on its own line or a pair of `$$` delimiter lines can start a math block immediately after a paragraph. No blank line is required. An unmatched opening `$$` leaves the paragraph intact. In `Text $$x+y$$ more`, the double dollars stay literal.

With line deletion enabled in `@peaceroad/markdown-it-renderer-inline-text` 0.12.1, markdown-it recognizes code and math blocks before the renderer removes literal `★` and `%%` comment lines from inline input. This works in either plugin order.

```markdown
★Editor note
$$
★A = B
%% TeX comment
$$
```

The renderer removes the editor note. MathJax receives both lines inside the block and interprets them as TeX. For browser SVG output, [preload the glyph for `★`](#svg-fonts). With `mathjax: { setDataAttrs: true }`, even TeX comments can remain in the output metadata.

In a paragraph, the renderer deletes comment lines before inline math parsing. Given the following input, the first line disappears and `y$` remains as text.

```markdown
★Note $x+
y$
```

### Inline dollar parsing

- Inline math uses single-dollar delimiters only.
- An opening `$` must be unescaped, outside a run of dollar signs, with no digit immediately before it and no whitespace immediately after it.
- A closing `$` must be unescaped, with no whitespace or `$` immediately before it and no digit immediately after it. A line break inside the same inline input is allowed. These delimiter checks use ASCII digits, spaces, tabs, CR and LF.
- Currency-like prose is left literal when `$` appears at the start of the line or after whitespace, is followed by a number-like token (`5`, `5.20`, `5,000`), and that token is immediately followed by whitespace, end of line, `.`, `,`, or `:`.
- A digit-leading candidate still needs a valid closing `$`; the parser will not skip an invalid close delimiter just to absorb a later `$...$` span.
- Closed numeric formulas such as `$5$` and `$5^2$` still render as math.
- If you want numeric-leading inline math that should not look like currency prose, continue the TeX expression immediately after the number. Examples: `$5\,a$`, `$5\,\mathrm{kg}$`, `$5\text{ apples}$`. `$5\ a$` also works, but `\,`, `\mathrm{}`, or `\text{}` are clearer in source.

### Attributes next to math

Register your chosen attrs plugin on the MarkdownIt instance. This plugin does not register one. With `@peaceroad/markdown-it-attrs` 5.0.1-p7d.2 or `markdown-it-attrs` 5.0.1, either registration order works. TeX braces inside a recognized formula stay part of the formula.

- In `$x^{2}${.eq}` at the end of a paragraph, `eq` goes on the paragraph. In `$x${.eq} more` or `renderInline('$x${.eq}')`, the suffix stays visible.
- Keep the closing `$$` at the end of its line. Adding `{.eq}` on that line prevents block recognition. On a separate line immediately after a math block, `{.eq}` produces an empty paragraph with that class.

Neither attrs plugin applies these suffixes directly to the generated MathML or SVG.

## Styling MathML

This plugin does not force a MathML font by itself. For MathML output, the browser will use whatever math-capable font your page selects, so use CSS to pin one and to style the `math-layout-*` classes emitted by `mathml.layoutClass`.

The bundled styles leave script sizes and integral spacing to the browser and math font. In browsers that support `display: math`, the styles add a small gap before superscripts on identifiers, including primes. To tune the gap, set `--math-superscript-gap` on the article. To target primes, superscripted bars or integrals individually, enable `mathml.layoutClass` and style the resulting classes.

```js
const md = mdit().use(mditMathTexToMathML, {
  mathml: { layoutClass: true },
})
```

The plugin loads no CSS automatically. With a CSS-aware bundler, import one of the three public stylesheets in your application's client entry. For example, to use NewCM with MathML, add the following import.

```js
import '@peaceroad/markdown-it-math-tex-to-mathml/style/math-newcm.css'
```

For MathML, choose either `style/math-newcm.css` or `style/math-stix2.css`. Both define the same `custom-math` family, look up locally installed fonts by PostScript name and full name, then fall back to the browser's math font. Replace the `@font-face` source in your copy to self-host the font. For SVG, use `style/math-svg.css`. On a page with both formats, load the SVG stylesheet alongside the chosen MathML stylesheet.

Inline MathML uses `1.05em`. In Japanese text (`:lang(ja)`, including `ja-JP`), the styles add `0.125em` on each side of inline MathML and SVG. Write `変数$x$と` without spaces and set `lang="ja"` on the document or passage. Other languages and unmarked documents get no extra space. To turn off the gap in an article that already uses spaces, set `--math-inline-margin-inline` and `--math-svg-inline-margin-inline` to `0` on that article. Display equations have `1.5em` of vertical spacing on each side by default.

Explicitly upright identifiers such as `\mathrm{x}` stay upright. For a single numbered equation or two-column `align`, the styles reserve space for the number and move it below the formula when the outer table is narrower than 24em. Preserve the `mjx-eqn` prefix on label cell IDs when processing the HTML. Long display equations can scroll horizontally. This does not re-run MathJax line breaking.

See the [MathML CSS notes](docs/en/mathml-css-notes.md) ([日本語](docs/ja/mathml-css-notes.md)) for the stylesheet settings, layout trade-offs and known limitations.

The repository keeps the shared MathML baseline in `style-src/math-mathml-base.css` and the layout rules in `style-src/math-mathml-presentation.css`. The font definitions and SVG stylesheet source also live in `style-src/`.
The public `style/math-newcm.css`, `style/math-stix2.css`, and `style/math-svg.css` files are generated standalone bundles so sample HTML and consumer `<link>` tags can keep pointing at a single stylesheet.

The shared baseline mirrors the MathML Core user-agent reset for text-oriented properties such as `direction`, `text-indent`, `letter-spacing`, `word-spacing`, `line-height`, `font-family`, `font-style`, and `font-weight`.
It also adds a few author-level guards that MathML Core does not explicitly list, such as `hanging-punctuation: none`, because modern article typography can visibly break native MathML on some browsers.

To try a local font first and fall back to a hosted copy, replace the font definition in your stylesheet with the following rules.

```css
@font-face {
  font-family: custom-math;
  src: local('NewCMMath-Regular'),
       local('NewComputerModernMath-Regular'),
       url('/fonts/math/NewCMMathCustom-Regular.woff2') format('woff2');
  font-style: normal;
  font-weight: 400;
}

math {
  font-family: custom-math, math;
}
```

In a repository checkout, rebuild the standalone stylesheets after editing `style-src/`.

```sh
npm run build:styles
```

To prepare a local webfont from your own NewCM Math Regular OpenType file, use Python 3 with FontTools and Brotli.

```sh
python -m pip install fonttools brotli
python tools/convert-newcm-woff2.py --input NewCMMath-Regular.otf --output NewCMMathCustom-Regular.woff2
```

The command uses the script path in a repository checkout. For a local npm installation, run `node_modules/@peaceroad/markdown-it-math-tex-to-mathml/tools/convert-newcm-woff2.py` with the same Python interpreter and arguments. See the [font notes](docs/en/mathjax-font-notes.md) for the input font and naming details.

The converter checks the font identity and MATH table, gives the webfont a distinct family name, and preserves the original copyright, license and version records. It leaves existing files alone unless you pass `--force` to replace a WOFF2. No fonts are downloaded or bundled.

In a repository checkout, open [examples/index.html](examples/index.html) for a side-by-side comparison, including unstyled output, the shipped CSS, computed styles, local OTF or WOFF2 files, and SVG. See [examples/README.md](examples/README.md) for the Japanese walkthrough. Run `npm run build:examples` to refresh the samples. The optional `npm run test:font` uses Python and synthetic fonts. The regular `npm test` verifies the generated CSS and samples without requiring Python.

## SVG fonts

For browser bundles, install any optional font packages you import.

- Use the browser entry (or a bundler that honors the `browser` export condition).
- Omit `svg.font` for the base New Computer Modern glyphs. Pass a font class or instance to select another font or supply additional glyphs. String names are available only in Node.
- Synchronous `md.render()` requires any additional glyph data to be ready before rendering.

To use the default New Computer Modern glyphs, select SVG output.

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

In Node, you can also select the installed STIX Two Math font package by name.

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
  svg: { font: 'stix2' }, // newcm, stix2, pagella, termes
})
```

## Project references

The guides, sample pages and build scripts live in the [source repository](https://github.com/peaceroad/p7d-markdown-it-math-tex-to-mathml). The npm package includes the runtime entries, three stylesheets and the optional Python converter.

- [MathML CSS notes](docs/en/mathml-css-notes.md) / [MathML CSS ノート](docs/ja/mathml-css-notes.md)
- [MathML Core interoperability](docs/en/mathml-core-interop-notes.md) / [MathML Core 整合ノート](docs/ja/mathml-core-interop-notes.md)
- [MathJax font notes](docs/en/mathjax-font-notes.md) / [MathJax フォントノート](docs/ja/mathjax-font-notes.md)
- [Browser results and rendering checks](docs/en/manual-rendering-checks.md) / [ブラウザー別の数式表示と確認手順](docs/ja/manual-rendering-checks.md)
