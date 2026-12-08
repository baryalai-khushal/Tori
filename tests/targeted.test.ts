import { expect, it } from 'vitest'
import { targetedDrill } from '../src/renderer/src/drills'
import { bests } from '../src/shared/progress'
import type { Result } from '../src/shared/contracts'

const history: Result = {
  id: '89ed51da-bf9b-4ab8-ad56-649849e6ea62', profileId: null, language: 'ps-AF',
  source: 'passage', contentId: 'ps-AF-P02', mode: 'scored', condition: 'v1/passage/passage',
  reason: 'passage', date: '2026-12-09', time: 35_000, wpm: 22, cpm: 110, accuracy: 95,
  correct: 80, incorrect: 4, fixed: 2, remaining: 2, highest: null, lowest: null, mistakes: []
}

it('distinguishes recent substitutions from adequately sampled slow keys', () => {
  const other: Result = { ...history, language: 'fa-AF', mistakes: [{ expected: 'ش', entered: 'س', count: 70 }] }
  const slow: Result = { ...history, keyTimings: [{ key: 'ک', count: 6, totalMs: 3900 }, { key: 'پ', count: 2, totalMs: 1600 }] }
  const wrong: Result = { ...history, mistakes: [{ expected: 'ښ', entered: 'ش', word: 'ښه', count: 3 }] }
  const targeted = targetedDrill('ps-AF', [slow, wrong, other])
  expect(targeted.advice).toEqual({ key: 'mistakeReason', values: { entered: 'ش', expected: 'ښ', count: 3 } })
  expect(targeted.text).toContain('ښه')
  expect(targeted.next?.text).not.toBe(targeted.text)
  expect(targetedDrill('ps-AF', [slow, other]).advice).toEqual({ key: 'slowReason', values: { key: 'ک', time: 650 } })
  expect(targetedDrill('ps-AF', [other]).advice?.key).toBe('starterReason')
})

it('keeps personal bests distinct across policy versions and correction gates', () => {
  const differs = (condition: string, wpm: number): Result => ({ ...history, condition, wpm })
  expect(bests([history, differs('v2/word/passage/passage', 25), differs('v2/keep/passage/passage', 30)])).toHaveLength(3)
})
