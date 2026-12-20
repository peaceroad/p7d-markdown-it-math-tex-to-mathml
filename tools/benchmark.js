import { performance } from 'node:perf_hooks'

import mdit from 'markdown-it'

import mditMathTexToMathML from '../index.js'

const DEFAULT_ROUNDS = 9
const DEFAULT_WARMUP = 2
const DEFAULT_INIT_BATCH = 5
const DEFAULT_RENDER_BATCH = 3

const inlineCorpus = Array.from(
  { length: 180 },
  (_, i) => `Inline ${i}: $x_${i}+y_${i}=z_${i}$.`
).join('\n')

const layoutTargetCorpus = Array.from(
  { length: 160 },
  (_, i) => `Layout ${i}: $f'(x)+|x|^2+\\int_0^1 x^{${i % 4}}\\,dx$.`
).join('\n')

const blockCorpus = Array.from(
  { length: 80 },
  (_, i) => `$$\n\\sum_{k=0}^{${(i % 6) + 2}} a_k x^k = \\frac{x^2+${i + 1}}{${(i % 5) + 2}}\n$$`
).join('\n\n')

const svgOptions = {
  mathjax: { output: 'svg', containerWidth: 120 },
  svg: { block: { linebreak: true } },
}

const benchmarkCases = {
  init: [
    { name: 'mathml-default', options: {} },
    { name: 'mathml-layoutclass', options: { mathml: { layoutClass: true } } },
    { name: 'svg-linebreaks', options: svgOptions },
  ],
  render: [
    {
      name: 'mathml-new-instance-first-render',
      options: {},
      fresh: true,
      source: 'Inline $x+y$.',
    },
    {
      name: 'unclosed-inline-dollars',
      options: {},
      source: 'foo $x '.repeat(4000),
    },
    {
      name: 'mathml-inline-default',
      options: {},
      source: inlineCorpus,
    },
    {
      name: 'mathml-inline-compact',
      options: { mathml: { inline: { compact: true } } },
      source: inlineCorpus,
    },
    {
      name: 'mathml-inline-report',
      options: { mathml: { report: true } },
      source: inlineCorpus,
    },
    {
      name: 'mathml-block-default',
      options: {},
      source: blockCorpus,
    },
    {
      name: 'mathml-layoutclass-no-targets',
      options: { mathml: { layoutClass: true } },
      source: inlineCorpus,
    },
    {
      name: 'mathml-layoutclass-targets',
      options: { mathml: { layoutClass: true } },
      source: layoutTargetCorpus,
    },
    {
      name: 'svg-inline-linebreaks',
      options: svgOptions,
      source: layoutTargetCorpus,
    },
    {
      name: 'svg-block-linebreaks',
      options: svgOptions,
      source: blockCorpus,
    },
  ],
}

const parseIntegerFlag = (name, fallback) => {
  const prefix = `--${name}=`
  const arg = process.argv.find((entry) => entry.startsWith(prefix))
  if (!arg) return fallback
  const value = Number.parseInt(arg.slice(prefix.length), 10)
  return Number.isFinite(value) && value > 0 ? value : fallback
}

const median = (values) => {
  const sorted = [...values].sort((a, b) => a - b)
  const middle = Math.floor(sorted.length / 2)
  return sorted.length % 2 === 0
    ? (sorted[middle - 1] + sorted[middle]) / 2
    : sorted[middle]
}

const formatMs = (value) => `${value.toFixed(2)} ms`

const createMd = (options) => mdit({ html: true }).use(mditMathTexToMathML, options)

const benchmarkInit = (definition, rounds, batchSize) => {
  const samples = []
  for (let round = 0; round < rounds; round++) {
    const start = performance.now()
    for (let i = 0; i < batchSize; i++) {
      createMd(definition.options)
    }
    const end = performance.now()
    samples.push((end - start) / batchSize)
  }
  return median(samples)
}

const benchmarkRender = (definition, rounds, warmupRounds, batchSize) => {
  const md = definition.fresh ? null : createMd(definition.options)
  const render = () => (md ?? createMd(definition.options)).render(definition.source)
  for (let round = 0; round < warmupRounds; round++) {
    render()
  }

  const samples = []
  for (let round = 0; round < rounds; round++) {
    const start = performance.now()
    for (let i = 0; i < batchSize; i++) {
      render()
    }
    const end = performance.now()
    samples.push((end - start) / batchSize)
  }
  return median(samples)
}

const rounds = parseIntegerFlag('rounds', DEFAULT_ROUNDS)
const warmupRounds = parseIntegerFlag('warmup', DEFAULT_WARMUP)
const initBatchSize = parseIntegerFlag('init-batch', DEFAULT_INIT_BATCH)
const renderBatchSize = parseIntegerFlag('render-batch', DEFAULT_RENDER_BATCH)

console.log(`Benchmark config: rounds=${rounds}, warmup=${warmupRounds}, initBatch=${initBatchSize}, renderBatch=${renderBatchSize}`)

console.log('\n[init]')
for (const definition of benchmarkCases.init) {
  const result = benchmarkInit(definition, rounds, initBatchSize)
  console.log(`${definition.name}: median ${formatMs(result)} per md.use()`)
}

console.log('\n[render]')
for (const definition of benchmarkCases.render) {
  const result = benchmarkRender(definition, rounds, warmupRounds, renderBatchSize)
  console.log(`${definition.name}: median ${formatMs(result)} per render`)
}
