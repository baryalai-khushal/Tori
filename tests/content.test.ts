import { describe, expect, it } from 'vitest'
import { alphabet, course, keyFor } from '../src/shared/course'
import { languages, passages } from '../src/shared/passages'
import { units } from '../src/shared/typing'
import { resources } from '../src/renderer/src/i18n'

describe('bundled curriculum', () => {
  it.each(languages)('validates layout, lesson order, coverage, and passages for %s', language => {
    const lessons = course(language)
    const bundle = passages.filter(passage => passage.language === language)
    expect(lessons.length).toBeGreaterThanOrEqual(20)
    expect(lessons.filter(lesson => lesson.checkpoint)).toHaveLength(3)
    expect(new Set([...lessons, ...bundle].map(value => value.id)).size).toBe(lessons.length + bundle.length)
    expect(new Set(bundle.map(value => value.text)).size).toBe(15)
    expect(new Set(lessons.map(value => value.text)).size).toBe(lessons.length)
    for (const difficulty of ['beginner', 'intermediate', 'advanced']) {
      expect(bundle.filter(value => value.difficulty === difficulty)).toHaveLength(5)
    }
    const introduced = new Set([' '])
    const repeats = new Set<string>()
    for (const lesson of lessons) {
      const mapped = new Set(units(lesson.text))
      if (lesson.beginner) {
        expect([...mapped].filter(value => !introduced.has(value))).toEqual(lesson.newKeys)
      }
      for (const value of mapped) if (introduced.has(value)) repeats.add(value)
      lesson.newKeys.forEach(value => introduced.add(value))
    }
    expect([...alphabet[language]].filter(value => !introduced.has(value) || !repeats.has(value))).toEqual([])
    const raw = [...lessons, ...bundle].map(item => item.text).join('')
    const untypeable = [...new Set(units(raw))].filter(unit => ![...unit].every(value => keyFor(language, value)))
    expect(untypeable).toEqual([])
  })

  it('defines the same nonempty translations in all languages', () => {
    const baseline = Object.keys(resources['en-US'].translation)
    for (const language of languages) {
      expect(Object.keys(resources[language].translation)).toEqual(baseline)
      expect(Object.values(resources[language].translation).every(Boolean)).toBe(true)
    }
  })
})
