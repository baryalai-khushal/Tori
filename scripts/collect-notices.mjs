import { mkdir, readFile, readdir, writeFile } from 'node:fs/promises'
import { builtinModules, createRequire } from 'node:module'
import { dirname, join } from 'node:path'

const require = createRequire(import.meta.url)
const roots = ['electron', 'react', 'react-dom', 'i18next', 'react-i18next', 'zod', 'better-sqlite3',
  '@fontsource/noto-sans', '@fontsource/noto-sans-arabic']
const visited = new Set()
const sections = []

async function collect(name, from = require) {
  if (builtinModules.includes(name)) return
  let path
  try { path = dirname(from.resolve(name + '/package.json')) }
  catch {
    try { path = dirname(from.resolve(name)) }
    catch { return }
  }
  while (path !== dirname(path)) {
    const raw = await readFile(join(path, 'package.json'), 'utf8').catch(() => '')
    if (raw && JSON.parse(raw).name === name) break
    path = dirname(path)
  }
  if (path === dirname(path) || visited.has(path)) return
  visited.add(path)
  const manifest = JSON.parse(await readFile(join(path, 'package.json'), 'utf8'))
  const files = (await readdir(path)).filter(file => /^(licen[cs]e|copying|ofl|notice)(\.[a-z]+)?$/i.test(file))
  const notices = await Promise.all(files.map(file => readFile(join(path, file), 'utf8')))
  sections.push([name + ' ' + manifest.version + ' · ' + (manifest.license ?? ''), ...notices].join('\n\n'))
  const dependencyRequire = createRequire(join(path, 'package.json'))
  for (const dependency of Object.keys(manifest.dependencies ?? {})) await collect(dependency, dependencyRequire)
}

for (const root of roots) await collect(root)
await mkdir('build', { recursive: true })
await writeFile('build/THIRD-PARTY-LICENSES.txt', sections.join('\n\n' + '='.repeat(70) + '\n\n') + '\n', 'utf8')
