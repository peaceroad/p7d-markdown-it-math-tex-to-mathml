# MathJax Font Notes

The place to select a font depends on `mathjax.output`. The plugin loads no page CSS or browser fonts automatically. [日本語](../ja/mathjax-font-notes.md)

- **MathML (default).** The browser lays out `<math>` using local fonts or self-hosted OTF or WOFF2 files selected by page CSS. The plugin ignores `svg.font`.
- **SVG.** MathJax selects glyphs and computes the layout at conversion time. Use `svg.font` to select a MathJax SVG font. Installing `@mathjax/mathjax-stix2-font` alone has no effect on the browser’s choice of font for native MathML.

On the [comparison page](../../examples/index.html), select 「フォント」 and switch output formats to compare NewCM in A with STIX Two Math in B. The MathML status shows whether the font loaded. Check individual glyphs in the browser’s developer tools. The SVG samples were generated with the two MathJax fonts.

## MathML Font Choice

Load one of [math-newcm.css](../../style/math-newcm.css) or [math-stix2.css](../../style/math-stix2.css). Both define `custom-math`. Each looks for a local installation and falls back to the generic `math` family. The package ships no browser font files.

For self-hosting, edit `@font-face` in your copy of the CSS. This example tries a local installation of STIX Two Math first. Omit the `local()` sources to always use the hosted file. You can also substitute names and a URL for another math font such as XITS Math or Libertinus Math.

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

See the [MathML CSS notes](mathml-css-notes.md) for stylesheet sources and spacing adjustments.

## NewCM Math WOFF2 regeneration

The [converter](../../tools/convert-newcm-woff2.py) reads a local `NewCMMath-Regular.otf` and performs no downloads. Obtain the ZIP from [NewComputerModern on CTAN](https://ctan.org/pkg/newcomputermodern) or the [upstream release site](https://download.gnu.org.ua/release/newcm/). Licenses vary within the collection. Check `License.txt` in the distribution you use.

Locate `NewCMMath-Regular.otf` in the extracted archive and place it in `assets/fonts/newcm/`. Git ignores the local `assets/` directory. Run the following commands from the repository root.

```bash
python -m pip install fonttools brotli
python tools/convert-newcm-woff2.py --input assets/fonts/newcm/NewCMMath-Regular.otf --output assets/fonts/newcm/NewCMMathCustom-Regular.woff2
```

Use `python3` instead of `python` on systems where the Python 3 executable is named `python3`.

The converter checks for an OpenType font with CFF and MATH tables and the internal names and style of NewCM Math Regular. With this input filename, omitting `--output` creates `NewCMMath-Regular.woff2` next to the input. The explicit output above uses `NewCMMathCustom-Regular.woff2`.

The destination must end in `.woff2`. Replacing an existing file requires `--force`. The converter rejects the input file itself, symbolic links and existing files without the WOFF2 signature as destinations.

In a repository checkout you can also run the npm script.

```bash
npm run build:newcm-woff2 -- --input assets/fonts/newcm/NewCMMath-Regular.otf --output assets/fonts/newcm/NewCMMathCustom-Regular.woff2
```

The npm script expects `python` on `PATH`. After a local npm install, you can also run `node_modules/@peaceroad/markdown-it-math-tex-to-mathml/tools/convert-newcm-woff2.py` directly with Python.

The output family is `NewCMMathCustom` and the PostScript name is `NewCMMathCustom-Regular` regardless of filename. A digest of the input identifies the derived font. The converter preserves copyright, license, version and the modification timestamp inside the font. It leaves absent license records absent.

On the [comparison page](../../examples/index.html), select 「CSS の有無」, MathML and 「手元のフォント」 to try the WOFF2 in pane B. For a website, copy the WOFF2 to a public directory and point `url()` in `@font-face` at it. Run `npm run test:font` in the repository to test the converter with synthetic fonts.

If you have several Python installations, run the converter and tests with the interpreter that has FontTools and Brotli. For example, on Windows with both dependencies in Python 3.13, use `py -3.13 tools/convert-newcm-woff2.py` with the arguments above and run `py -3.13 test/test_newcm_woff2.py`.

## SVG Font Choice

With `mathjax: { output: 'svg' }`, omitting `svg.font` or passing an empty string selects New Computer Modern, a dependency of `@mathjax/src`. For the STIX Two Math examples below, run `npm install @mathjax/mathjax-stix2-font` first.

### Browser bundles

Use the `browser` export condition or import the [browser entry](../../README.md#browser-bundles) directly. Pass a font class or instance as `svg.font`. Font names cause an error at setup in a browser bundle.

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'
import { MathJaxStix2Font } from '@mathjax/mathjax-stix2-font/mjs/svg.js'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
  svg: { font: MathJaxStix2Font, fontCache: 'local' },
})
```

`md.render()` returns a string synchronously. Load extra glyphs in advance. For example, `★` needs the NewCM `shapes` module. The [README example](../../README.md#svg-fonts) passes an instance with those glyphs installed.

### Node

Node accepts classes, instances, the names `'newcm'`, `'stix2'`, `'pagella'` and `'termes'`, and the corresponding full `@mathjax/mathjax-…-font` package names. Unresolvable names fail at setup.

```js
import mdit from 'markdown-it'
import plugin from '@peaceroad/markdown-it-math-tex-to-mathml'

const md = mdit().use(plugin, {
  mathjax: { output: 'svg' },
  svg: { font: 'stix2', fontCache: 'local' },
})
```

Node uses the matching CommonJS package for known fonts, preserves glyphs on a supplied instance and loads additional ranges synchronously. At the first SVG conversion the plugin composes its loader with any existing synchronous MathJax `asyncLoad` bridge. An existing asynchronous bridge causes a rendering error.

### Related options

- `svg.fontCache` accepts `'local'` (default) and `'none'`. Each expression is serialized independently, so setup rejects the page-wide `'global'` cache.
- `svg.scale` defaults to `1`. The defaults for `svg.inline.linebreak` and `svg.block.linebreak` are `true` and `false` respectively. See [SVG options](../../README.md#svg-options) for width settings.
- Characters outside the MathJax font’s glyph data can appear as SVG `<text>`. For example, `\text{日本語}` can depend on fonts available to the viewer.

The [MathJax font guide](https://docs.mathjax.org/en/latest/upgrading/whats-new-4.0/fonts.html) describes `output.font` and `output.fontPath` for standalone MathJax. This plugin exposes `svg.font`. With MathJax 4.1.3 the font’s `dynamicPrefix` determines the location of additional glyph modules. Remove the obsolete `svgFontPath` option from existing configurations.

For standalone MathJax, see the [output options](https://docs.mathjax.org/en/latest/options/output/index.html), [SVG options](https://docs.mathjax.org/en/latest/options/output/svg.html), [web demos](https://github.com/mathjax/MathJax-demos-web) and [Node demos](https://github.com/mathjax/MathJax-demos-node).
