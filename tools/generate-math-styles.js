import fs from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const __dirname = path.dirname(fileURLToPath(import.meta.url))
const styleSrcDir = path.join(__dirname, '..', 'style-src')
const styleDir = path.join(__dirname, '..', 'style')

const buildTargets = [
  {
    output: 'math-newcm.css',
    sources: ['math-mathml-newcm-font.css', 'math-mathml-base.css', 'math-mathml-presentation.css'],
  },
  {
    output: 'math-stix2.css',
    sources: ['math-mathml-stix2-font.css', 'math-mathml-base.css', 'math-mathml-presentation.css'],
  },
  {
    output: 'math-svg.css',
    sources: ['math-svg.css'],
  },
]

const readSource = async (filename) => {
  const filePath = path.join(styleSrcDir, filename)
  const content = await fs.readFile(filePath, 'utf8')
  return content.replace(/\r\n/g, '\n').trim()
}

const check = process.argv.includes('--check')

for (const target of buildTargets) {
  const parts = await Promise.all(target.sources.map(readSource))
  // Keep the rationale next to the rules in the standalone stylesheets.
  const output = parts.join('\n\n') + '\n'
  const file = path.join(styleDir, target.output)
  if (check) {
    const specifier = '@peaceroad/markdown-it-math-tex-to-mathml/style/' + target.output
    if (fileURLToPath(import.meta.resolve(specifier)) !== file) {
      throw new Error('Unexpected stylesheet export: ' + specifier)
    }
    if ((await fs.readFile(file, 'utf8')).replace(/\r\n/g, '\n') !== output) {
      throw new Error('Out of sync: style/' + target.output + '. Run npm run build:styles.')
    }
    continue
  }
  await fs.writeFile(file, output, 'utf8')
  console.log(`Wrote style/${target.output}`)
}
