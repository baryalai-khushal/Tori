import { describe, expect, it } from 'vitest'
import { changedRange, TypingSession, units } from '../src/shared/typing'

describe('committed-text scoring', () => {
  it('keeps corrected attempts in accuracy and avoids scoring navigation', () => {
    const run = new TypingSession('abc', 'free', { kind: 'passage' })
    expect(run.stats(5000)).toMatchObject({ accuracy: null, time: 0, wpm: null })
    run.edit(0, 0, 'a', 6000)
    run.edit(1, 1, 'x', 6500)
    run.edit(1, 2, '', 6800)
    run.edit(1, 1, 'y', 7000)
    run.edit(1, 2, 'b', 8000)
    expect(run.stats(8000)).toMatchObject({ correct: 2, incorrect: 2, fixed: 1, accuracy: 50, cpm: 60, wpm: 12 })
  })

  it('corrects an outstanding error in guided mode', () => {
    const run = new TypingSession('cat dog', 'guided', { kind: 'passage' })
    run.edit(0, 0, 'cax extra', 1)
    expect(run.inputText).toBe('cax')
    expect(run.alignment.input).toEqual(['correct', 'correct', 'wrong'])
    expect(run.alignment.groups[0]).toMatchObject({ word: 'cat', bad: true })
    run.edit(2, 3, '', 300)
    expect(run.stats(300)).toMatchObject({ incorrect: 1, remaining: 0, fixed: 0 })
    run.edit(2, 2, 't dog', 600)
    expect(run.stats(4000)).toMatchObject({ correct: 7, incorrect: 1, fixed: 1, accuracy: 87.5, wpm: null })
    expect(run.reason).toBe('passage')
  })

  it('preserves significant Unicode distinctions and canonical equivalents', () => {
    expect(units('e\u0301\r\n\u00a0')).toEqual(['é', '\n', ' '])
    const pashto = new TypingSession('ښ', 'guided', { kind: 'passage' })
    pashto.edit(0, 0, 'ش', 0)
    expect(pashto.incorrect).toBe(1)
    const dari = new TypingSession('می‌روم', 'free', { kind: 'passage' })
    dari.edit(0, 0, 'میروم', 0)
    expect(dari.incorrect).toBeGreaterThan(0)
    expect(units('۱')).not.toEqual(units('1'))
  })

  it('uses the native selection to disambiguate repeated letters', () => {
    expect(changedRange('aaa', 'aba', 1, 2)).toEqual({ start: 1, end: 2, text: 'b' })
    expect(changedRange('a', 'aب', 1, 1)).toEqual({ start: 1, end: 1, text: 'ب' })
  })

  it('waits for a trailing join control before scoring a Dari grapheme', () => {
    const run = new TypingSession('ی‌ر', 'scored', { kind: 'passage' })
    run.edit(0, 0, 'ی', 100)
    expect(run.inputText).toBe('ی')
    expect(run.started).toBe(false)
    run.edit(0, 0, 'ی‌', 200)
    run.edit(1, 1, 'ر', 1200)
    expect(run.stats(2000)).toMatchObject({ correct: 2, incorrect: 0, accuracy: 100 })
  })

  it('allows a selection replacement in free and scored modes', () => {
    for (const mode of ['free', 'scored'] as const) {
      const run = new TypingSession('abcd', mode, { kind: 'passage' })
      run.edit(0, 0, 'axc', 0)
      run.edit(1, 2, 'b', 1000)
      expect(run.text).toBe('abc')
      expect(run.remaining).toBe(0)
      expect(run.incorrect).toBe(1)
    }
  })

  it('blocks a wrong final word until it is repaired and finishes once', () => {
    const run = new TypingSession('cat dog', 'scored', { kind: 'passage' }, false, 'word')
    run.edit(0, 0, 'cat dox', 0)
    expect(run.text).toBe('cat dox')
    run.edit(7, 7, ' ', 400)
    run.finish(450)
    expect(run.inputText).toBe('cat dox')
    expect(run.reason).toBeNull()
    run.edit(6, 7, 'g', 500)
    const finished = run.stats(800)
    run.edit(6, 7, 'z', 1800)
    expect(run.stats(1800)).toEqual(finished)
    expect(run.reason).toBe('passage')
  })

  it.each(['caat', 'ct'])('realigns following words after the length error %s', word => {
    const run = new TypingSession('cat dog sun', 'free', { kind: 'passage' })
    run.edit(0, 0, word + ' dog ', 0)
    expect(run.alignment.groups.filter(group => group.word).map(group => group.bad)).toEqual([true, false])
    expect(run.remaining).toBe(1)
    expect(run.target[run.targetAt(run.typed.length)]).toBe('s')
  })

  it('records timed correct keys without turning a deletion into a timing sample', () => {
    const run = new TypingSession('abc d', 'free', { kind: 'passage' })
    run.edit(0, 0, 'a', 100)
    run.edit(1, 1, 'b', 350)
    run.edit(1, 2, '', 500)
    run.edit(1, 1, 'b', 750)
    expect(run.keyTimings.get('b')).toEqual({ key: 'b', count: 2, totalMs: 650 })
    expect(run.stats(900)).toMatchObject({ correct: 3, incorrect: 0, fixed: 0 })
  })
})

describe('active clock and completion', () => {
  it('samples completed active windows across a pause and includes zero', () => {
    const run = new TypingSession('a'.repeat(100), 'free', { kind: 'unlimited' }, true)
    run.edit(0, 0, 'a'.repeat(24), 0)
    run.pause(5000)
    expect(run.stats(60_000)).toMatchObject({ time: 5000, highest: null, lowest: null })
    run.resume(65_000)
    expect(run.stats(70_000)).toMatchObject({ time: 10_000, wpm: 28.8, highest: 28.8, lowest: 28.8 })
    run.edit(24, 24, 'a'.repeat(30), 70_000)
    expect(run.stats(80_000)).toMatchObject({ highest: 36, lowest: 28.8 })
    expect(run.stats(90_000)).toMatchObject({ highest: 36, lowest: 0 })
    run.edit(54, 54, 'a'.repeat(5), 91_000)
    run.finish(95_000)
    expect(run.stats(100_000)).toMatchObject({ highest: 36, lowest: 0, time: 35_000 })
  })

  it('takes each sample before boundary edits and excludes deleted units', () => {
    const run = new TypingSession('abcdef', 'free', { kind: 'passage' })
    run.edit(0, 0, 'ab', 0)
    run.edit(1, 2, 'x', 5000)
    run.edit(1, 2, 'b', 10_000)
    run.edit(0, 1, 'z', 15_000)
    expect(run.stats(20_000)).toMatchObject({ highest: 1.2, lowest: 1.2, fixed: 1 })
  })

  it('starts on first input and freezes at the configured timeout', () => {
    const run = new TypingSession('ab', 'scored', { kind: 'time', value: 2 }, true)
    run.edit(0, 0, '', 10_000)
    expect(run.stats(15_000).time).toBe(0)
    run.edit(0, 0, 'a', 21_000)
    run.pause(22_000)
    run.resume(30_000)
    run.edit(1, 1, 'b', 31_000)
    expect(run.text).toBe('a')
    expect(run.reason).toBe('timeout')
    expect(run.stats(80_000).time).toBe(2000)
  })

  it('completes fixed character and word targets and extends repeated drills', () => {
    const length = new TypingSession('a b', 'free', { kind: 'characters', value: 9 }, true)
    length.edit(0, 0, 'a b a b a x', 0)
    expect(length.reason).toBe('target')
    expect(length.typed).toHaveLength(9)
    const words = new TypingSession('one two', 'free', { kind: 'words', value: 3 }, true)
    words.edit(0, 0, 'one two one', 0)
    expect(words.reason).toBe('target')
    const loop = new TypingSession('ab', 'free', { kind: 'unlimited' }, true)
    for (let index = 0; index < 800; index++) loop.edit(index, index, loop.target[index], index)
    expect(loop.correct).toBe(800)
    expect(loop.reason).toBeNull()
  })
})
