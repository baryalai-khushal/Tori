import { describe, expect, it } from 'vitest'
import { auditCurriculum } from '../src/shared/curriculum-audit'
import { course, unitKeys } from '../src/shared/course'
import { languages } from '../src/shared/passages'
import { resources } from '../src/renderer/src/i18n'

describe('bundled 1.1 curriculum', () => {
  it.each(languages)('validates lessons, checkpoints, passages, layout layers, and coverage for %s', language => {
    const audit = auditCurriculum(language, new Set(Object.keys(resources[language].translation)))
    expect(audit.issues).toEqual([])
    expect(audit.guided).toBeGreaterThanOrEqual(60)
    expect(audit.checkpoints).toBe(6)
    expect(audit.library).toHaveLength(30)
    for (const difficulty of ['beginner', 'intermediate', 'advanced']) {
      expect(audit.library.filter(passage => passage.difficulty === difficulty)).toHaveLength(10)
    }
    if (language !== 'en-US') {
      expect(audit.library.filter(passage => passage.mixed)).toHaveLength(3)
      expect([...audit.layerCounts.keys()].some(layer => layer.startsWith('US '))).toBe(true)
    }
  })

  it('teaches the Pashto contrast and the Dari half-space in context', () => {
    expect(course('ps-AF').some(lesson => /ش/.test(lesson.text) && /ښ/.test(lesson.text))).toBe(true)
    expect(course('fa-AF').some(lesson => lesson.text.includes('می‌روم'))).toBe(true)
  })

  it('defines the same nonempty translations in all languages', () => {
    const baseline = Object.keys(resources['en-US'].translation)
    for (const language of languages) {
      expect(Object.keys(resources[language].translation)).toEqual(baseline)
      expect(Object.values(resources[language].translation).every(Boolean)).toBe(true)
      for (const key of unitKeys) expect(resources[language].translation[key]).toBeTruthy()
    }
  })
})
