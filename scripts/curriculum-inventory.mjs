import { createServer } from 'vite'
import { writeFile } from 'node:fs/promises'
import { log } from 'node:console'

const vite = await createServer({ configFile: false, server: { middlewareMode: true, hmr: false } })
try {
  const { auditCurriculum, auditLanguages } = await vite.ssrLoadModule('/src/shared/curriculum-audit.ts')
  const { alphabet, layoutNames, unitKeys } = await vite.ssrLoadModule('/src/shared/course.ts')
  const { resources } = await vite.ssrLoadModule('/src/renderer/src/i18n.ts')
  const { languageNames } = await vite.ssrLoadModule('/src/shared/passages.ts')
  const labels = resources['en-US'].translation
  const audits = auditLanguages.map(language => [language, auditCurriculum(language, new Set(Object.keys(resources[language].translation)))])
  const issues = audits.flatMap(([, audit]) => audit.issues)
  if (issues.length) throw new Error(issues.join('\n'))
  const text = ['# Tori 1.1 curriculum inventory', '',
    'The 1.0.0 totals were observed in the running desktop build. Checkpoints are counted separately from guided lessons and standalone passages.',
    '', '| Language | 1.0 guided | 1.0 checkpoints | 1.0 passages | 1.1 guided | 1.1 checkpoints | 1.1 passages |',
    '| --- | ---: | ---: | ---: | ---: | ---: | ---: |']
  const review = ['# Bundled passage review', '', 'Independent native-reader review remains pending. Record spelling, punctuation, register, typing difficulty, and a suggested correction for each stable ID. Inspect the [baseline passage pack](../src/shared/passages.ts) and the [1.1 additions](../src/shared/additional-passages.ts).', '']
  for (const [language, audit] of audits) {
    const { baseline, guided, checkpoints, library } = audit
    text.push(`| ${languageNames[language]} | ${baseline.guided} | ${baseline.checkpoints} | ${baseline.passages} | ${guided} | ${checkpoints} | ${library.length} |`)
    review.push('## ' + languageNames[language], '', '| ID | Passage | US layout needed | Reviewer notes |', '| --- | --- | --- | --- |',
      ...library.map(passage => `| ${passage.id} | ${passage.title} | ${passage.mixed ? 'For Latin abbreviations' : ''} | |`), '')
  }
  for (const [language, audit] of audits) {
    text.push('', '## ' + languageNames[language], '', 'Windows guide layout is ' + layoutNames[language] + '.',
      '', '| Unit | Example ID | Objective | Checkpoint |', '| --- | --- | --- | --- |')
    for (const [index, unit] of unitKeys.entries()) {
      const selected = audit.lessons.filter(lesson => lesson.unit === index + 1)
      const sample = selected.find(item => item.mixed) ?? selected.find(item => item.id.includes('-D')) ?? selected[0]
      const point = selected.find(item => item.checkpoint)
      text.push(`| ${labels[unit]} | ${sample.id} | ${labels[sample.objective]} | ${point.id} |`)
    }
    text.push('', '| Alphabet key | First lesson | Later appearances |', '| --- | --- | ---: |')
    for (const key of alphabet[language]) {
      const entry = audit.coverage.get(key)
      text.push(`| ${key} | ${entry.first} | ${entry.reviews} |`)
    }
    text.push('', '| Layout layer in bundled content | Distinct characters |', '| --- | ---: |')
    for (const [layer, distinct] of audit.layerCounts) text.push(`| ${layer} | ${distinct.size} |`)
  }
  text.push('', 'The course validator verifies physical mappings and shift layers against the checked-in source tables. Native review, hands-on verification of Windows layouts, and independent acceptance remain pending.', '')
  await writeFile('docs/curriculum-inventory.md', text.join('\n'), 'utf8')
  await writeFile('docs/content-review.md', review.join('\n'), 'utf8')
  for (const [language, audit] of audits) log(`${language}: ${audit.guided} guided / ${audit.checkpoints} checkpoints / ${audit.library.length} passages`)
} finally { await vite.close() }
