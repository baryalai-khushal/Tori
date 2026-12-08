import { alphabet, course, keyFor, keyRows, unitKeys } from './course'
import { languages, passages, type Language } from './passages'
import { units } from './typing'

export const baselineCounts: Record<Language, { guided: number; checkpoints: number; passages: number }> = {
  'en-US': { guided: 19, checkpoints: 3, passages: 15 },
  'ps-AF': { guided: 24, checkpoints: 3, passages: 15 },
  'fa-AF': { guided: 20, checkpoints: 3, passages: 15 }
}

const tokens = (text: string) => text.normalize('NFC').toLowerCase().match(/[\p{L}\p{N}\p{M}\u200c]+/gu) ?? []
const signature = (text: string) => tokens(text).join(' ')

export function auditCurriculum(language: Language, translationKeys: Set<string>) {
  const lessons = course(language)
  const library = passages.filter(item => item.language === language)
  const seen = new Set<string>()
  const effectiveKeys = new Set([' '])
  const issues: string[] = []
  const coverage = new Map<string, { first: string; reviews: number }>()
  const layerCounts = new Map<string, Set<string>>()
  const signatures = new Map<string, string>()
  const home = new Set(keyRows(language)[2].flatMap(([, values]) => values.slice(0, 1)))

  function checkItem(item: { id: string; text: string; mixed?: true }) {
    if (seen.has(item.id)) issues.push(item.id + ' duplicates an ID')
    seen.add(item.id)
    const ordered = signature(item.text)
    const words = tokens(item.text)
    const sorted = words.length >= 4 ? [...words].sort().join(' ') : ordered
    const previous = signatures.get(sorted)
    if (previous) issues.push(item.id + ' duplicates or reorders ' + previous)
    signatures.set(sorted, item.id)
    for (const glyph of new Set(item.text.normalize('NFC'))) {
      const native = keyFor(language, glyph)
      const hint = native ?? (item.mixed ? keyFor('en-US', glyph) : null)
      if (!hint) issues.push(item.id + ' has unmapped ' + JSON.stringify(glyph))
      else {
        const layer = (native ? '' : 'US ') + (hint.modifier || 'Base')
        const mapped = layerCounts.get(layer) ?? new Set<string>()
        mapped.add(glyph)
        layerCounts.set(layer, mapped)
      }
    }
  }

  for (const lesson of lessons) {
    if (lesson.prerequisite && !seen.has(lesson.prerequisite)) issues.push(lesson.id + ' has a broken prerequisite')
    if (!translationKeys.has(lesson.objective) || !translationKeys.has(lesson.stage)) issues.push(lesson.id + ' has an untranslated objective or title')
    checkItem(lesson)
    const characters = [...new Set(units(lesson.text))]
    if (lesson.unit === 1) {
      for (const char of lesson.text) {
        if (char !== ' ' && !home.has(char)) issues.push(lesson.id + ' uses ' + char + ' outside the declared home-row stage')
      }
    }
    for (const char of characters) {
      if (!effectiveKeys.has(char) && !lesson.newKeys.includes(char)) issues.push(lesson.id + ' uses undeclared key ' + char)
      if (effectiveKeys.has(char) && char.trim() && !lesson.reviewKeys.includes(char)) issues.push(lesson.id + ' omits a reviewed key')
      if (lesson.newKeys.includes(char) && effectiveKeys.has(char)) issues.push(lesson.id + ' introduces a previously taught key')
    }
    lesson.newKeys.forEach(char => effectiveKeys.add(char))
    for (const character of new Set(lesson.text)) {
      const known = coverage.get(character)
      if (known) known.reviews++
      else coverage.set(character, { first: lesson.id, reviews: 0 })
    }
  }
  library.forEach(checkItem)
  for (const unit of unitKeys.keys()) {
    const subset = lessons.filter(lesson => lesson.unit === unit + 1)
    if (subset.filter(lesson => !lesson.checkpoint).length < 10 || subset.filter(lesson => lesson.checkpoint).length !== 1)
      issues.push('Unit ' + (unit + 1) + ' lacks ten guided lessons and one checkpoint')
  }
  for (const char of alphabet[language]) if (!coverage.get(char)?.reviews) issues.push(char + ' is missing teaching or review')
  if (library.length < 30) issues.push('Fewer than 30 standalone passages')
  const baseline = baselineCounts[language]
  for (let number = 1; number <= baseline.guided + baseline.checkpoints; number++) {
    const id = `${language}-L${String(number).padStart(2, '0')}`
    if (!seen.has(id)) issues.push(id + ' baseline ID is missing')
  }
  return { issues: [...new Set(issues)], coverage, layerCounts, lessons, library, baseline,
    guided: lessons.filter(lesson => !lesson.checkpoint).length, checkpoints: lessons.filter(lesson => lesson.checkpoint).length }
}

export const auditLanguages = languages
