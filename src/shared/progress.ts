import { passages } from './passages'
import { course, rowKeys } from './course'
import type { Result } from './contracts'
import type { Language } from './passages'

export function mastery(result: Result) {
  if (result.source !== 'lesson' || result.reason !== 'passage') return false
  const lesson = course(result.language).find(item => item.id === result.contentId)
  return !!lesson && (result.accuracy ?? 0) >= lesson.accuracy && (!lesson.maxSeconds || result.time <= lesson.maxSeconds * 1000)
}
export const qualifies = (result: Result) => result.source === 'passage' && result.mode !== 'guided' &&
  result.reason === 'passage' && (result.accuracy ?? 0) >= 95 &&
  passages.some(passage => passage.id === result.contentId && passage.language === result.language)

export function milestonesFor(results: Result[], language: Language) {
  const subset = results.filter(result => result.language === language)
  const completed = new Set(subset.filter(mastery).map(result => result.contentId))
  const passageCount = new Set(subset.filter(qualifies).map(result => result.contentId)).size
  const lessons = course(language)
  const earned = rowKeys.filter(row => {
    const required = lessons.filter(lesson => lesson.row === row)
    return required.length > 0 && required.every(lesson => completed.has(lesson.id))
  }).map(row => 'row-' + row)
  if (passageCount >= 3) earned.push('accuracy-three')
  return { earned, passages: passageCount }
}

export const comparable = (result: Result) => result.mode === 'scored' && result.time >= 1000 &&
  result.reason !== 'early' && result.wpm !== null && (result.accuracy ?? 0) >= 90

export function bests(results: Result[]) {
  const best = new Map<string, Result>()
  for (const result of results.filter(comparable)) {
    const key = [result.language, result.source, result.condition,
      result.reason, result.source === 'drill' ? '' : result.contentId].join('|')
    if ((result.wpm ?? 0) > (best.get(key)?.wpm ?? -1)) best.set(key, result)
  }
  return [...best.values()]
}
