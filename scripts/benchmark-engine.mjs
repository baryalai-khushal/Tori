import { performance } from 'node:perf_hooks'
import { cpus, platform, release } from 'node:os'
import { version } from 'node:process'
import { log } from 'node:console'
import { createServer } from 'vite'

const loader = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } })
const { TypingSession } = await loader.ssrLoadModule('/src/shared/typing.ts')
await loader.close()

const passage = 'ab '.repeat(20_000)
const session = new TypingSession(passage, 'free', { kind: 'passage' })
for (let cursor = 0; cursor < 10_000; cursor++) session.edit(cursor, cursor, passage[cursor], cursor * 100)
const samples = []
for (let cursor = 10_000; cursor < 20_000; cursor++) {
  const started = performance.now()
  session.edit(cursor, cursor, passage[cursor], cursor * 100)
  session.stats(cursor * 100)
  samples.push(performance.now() - started)
}
samples.sort((left, right) => left - right)
log(JSON.stringify({ node: version, os: platform() + ' ' + release(), cpu: cpus()[0]?.model,
  targetUnits: passage.length, measuredCommits: samples.length, p50Ms: samples[4999],
  p95Ms: samples[9499], maxMs: samples.at(-1) }, null, 2))
