import { alignBuffer, emptyAlignment } from './alignment'

export type Mode = 'guided' | 'free' | 'scored'
export type Correction = 'correct' | 'word' | 'keep'
export type End = { kind: 'passage' | 'unlimited' } | { kind: 'time' | 'words' | 'characters'; value: number }
export type Finish = 'passage' | 'target' | 'timeout' | 'early'
export type Mistake = { expected: string; entered: string; count: number; word?: string }
export type KeyTiming = { key: string; count: number; totalMs: number }
type Unit = { value: string }

const segmenter = new Intl.Segmenter(undefined, { granularity: 'grapheme' })

export function normalize(value: string): string {
  return value.replace(/\r\n?/g, '\n').replace(/\u00a0/g, ' ').normalize('NFC')
}

export function units(value: string): string[] {
  return Array.from(segmenter.segment(normalize(value)), ({ segment }) => segment)
}

export function changedRange(before: string, after: string, start: number, end: number) {
  const left = units(before.slice(0, start))
  const right = units(before.slice(end))
  const next = units(after)
  if (next.length >= left.length + right.length &&
      left.every((value, index) => value === next[index]) &&
      right.every((value, index) => value === next[next.length - right.length + index])) {
    return { start: left.length, end: units(before).length - right.length, text: next.slice(left.length, next.length - right.length).join('') }
  }
  const previous = units(before)
  let first = 0
  while (first < previous.length && first < next.length && previous[first] === next[first]) first++
  let last = previous.length
  let nextLast = next.length
  while (last > first && nextLast > first && previous[last - 1] === next[nextLast - 1]) {
    last--
    nextLast--
  }
  return { start: first, end: last, text: next.slice(first, nextLast).join('') }
}

export class TypingSession {
  readonly target: string[]
  readonly typed: Unit[] = []
  readonly mistakes = new Map<string, Mistake>()
  readonly keyTimings = new Map<string, KeyTiming>()
  readonly pending = new Set<number>()
  alignment = emptyAlignment()
  correct = 0
  incorrect = 0
  fixed = 0
  lowest: number | null = null
  highest: number | null = null
  reason: Finish | null = null
  started = false
  paused = false
  private active = 0
  private resumedAt = 0
  private nextBoundary = 10_000
  private previousCommit: number | null = null
  private partial = ''
  private readonly intervalUnits = new Set<Unit>()
  private readonly fullTarget: string[]
  private readonly chunk: string[]

  constructor(text: string, readonly mode: Mode, readonly end: End, readonly repeat = false,
    readonly correction: Correction = mode === 'guided' ? 'correct' : 'keep') {
    this.fullTarget = units(text)
    this.chunk = units(' ' + text)
    this.target = [...this.fullTarget]
    if (this.target.length === 0) throw new Error('Practice text is empty.')
    if (repeat) this.extend()
  }

  get text() { return this.typed.map(unit => unit.value).join('') }
  get inputText() { return this.text + this.partial }
  get partialUnit() { return this.partial }
  get remaining() { return this.alignment.errors }
  get accuracy() { return this.correct + this.incorrect ? 100 * this.correct / (this.correct + this.incorrect) : null }

  elapsed(now: number) {
    return this.active + (this.started && !this.paused && !this.reason ? Math.max(0, now - this.resumedAt) : 0)
  }

  private extend() {
    while (this.target.length < this.typed.length + 80) {
      for (const unit of this.chunk) this.target.push(unit)
    }
  }

  advance(now: number) {
    const deadline = this.end.kind === 'time' ? this.end.value * 1000 : Infinity
    const time = Math.min(this.elapsed(now), deadline)
    while (this.nextBoundary <= time) {
      let count = 0
      for (const unit of this.intervalUnits) {
        const index = this.typed.indexOf(unit)
        if (index >= 0 && this.alignment.input[index] === 'correct') count++
      }
      this.intervalUnits.clear()
      const sample = count * 60 / 50
      this.lowest = this.lowest === null ? sample : Math.min(this.lowest, sample)
      this.highest = this.highest === null ? sample : Math.max(this.highest, sample)
      this.nextBoundary += 10_000
    }
    if (!this.reason && time >= deadline) this.close(time, 'timeout')
    return time
  }

  pause(now: number) {
    if (!this.started || this.paused || this.reason) return
    this.active = this.advance(now)
    if (!this.reason) this.paused = true
  }

  resume(now: number) {
    if (!this.paused || this.reason) return
    this.resumedAt = now
    this.paused = false
  }

  private close(time: number, reason: Finish) {
    this.active = time
    this.reason = reason
    this.paused = false
  }

  finish(now: number) {
    const time = this.advance(now)
    if (this.correction !== 'keep' && this.remaining > 0 && this.alignment.frontier >= this.target.length) return
    if (!this.reason) this.close(time, 'early')
  }

  targetAt(caret: number) {
    if (caret < this.typed.length) return Math.max(0, this.alignment.positions[caret] >= 0 ? this.alignment.positions[caret] :
      this.alignment.groups.find(group => caret >= group.start && caret < group.end)?.wordEnd ?? this.alignment.frontier)
    const firstWrong = this.alignment.target.findIndex(mark => mark === 'wrong')
    if (this.correction !== 'keep' && this.remaining > 0 && firstWrong >= 0) return firstWrong
    return this.alignment.frontier
  }

  private record(position: number, value: string, correct: boolean, word: string, time: number) {
    const expected = this.target[position] ?? ''
    const delay = this.previousCommit === null ? 0 : time - this.previousCommit
    this.previousCommit = time
    if (!correct) {
      this.incorrect++
      this.pending.add(position)
      const key = JSON.stringify([expected, value, word])
      const mistake = this.mistakes.get(key)
      if (mistake) mistake.count++
      else this.mistakes.set(key, { expected, entered: value, count: 1, word })
      return
    }
    this.correct++
    if (this.pending.delete(position)) this.fixed++
    if (delay > 0 && delay <= 3000 && value.trim()) {
      const timing = this.keyTimings.get(value)
      if (timing) { timing.count++; timing.totalMs += delay }
      else this.keyTimings.set(value, { key: value, count: 1, totalMs: delay })
    }
  }

  edit(start: number, end: number, text: string, now: number) {
    if (this.reason || this.paused) return start
    const entries = units(text)
    const time = this.advance(now)
    if (this.reason) return start
    this.partial = ''
    if (!this.started && !entries.length) return start
    const removed = this.typed.splice(start, end - start)
    for (const unit of removed) this.intervalUnits.delete(unit)
    if (removed.length) this.alignment = alignBuffer(this.typed, this.target, this.alignment, start)
    let caret = start
    for (const [index, value] of entries.entries()) {
      if (this.correction === 'correct' && this.remaining > 0) break
      const last = this.alignment.groups.at(-1)
      if (this.correction === 'word' && caret === this.typed.length && /^\s$/u.test(value) && last?.word &&
          (last.bad || last.targetEnd < last.wordEnd)) break
      const expectedPosition = this.targetAt(caret)
      const expected = this.target[expectedPosition]
      if (index === entries.length - 1 && caret === this.typed.length && expected && value !== expected &&
          expected.normalize('NFD').startsWith(value.normalize('NFD'))) {
        this.partial = value
        break
      }
      if (!this.started) {
        this.started = true
        this.resumedAt = now
      }
      const unit = { value }
      this.typed.splice(caret, 0, unit)
      this.alignment = alignBuffer(this.typed, this.target, this.alignment, caret)
      const position = this.alignment.positions[caret]
      const group = this.alignment.groups.find(item => caret >= item.start && caret < item.end)
      this.record(position >= 0 ? position : expectedPosition, value, this.alignment.input[caret] === 'correct', group?.word ?? '', time)
      caret++
      this.intervalUnits.add(unit)
      if (this.repeat) this.extend()
      if (this.complete(time)) break
    }
    if (!this.reason && !this.partial) this.complete(time)
    return caret
  }

  private complete(time: number) {
    if (this.partial || (this.correction !== 'keep' && this.remaining > 0)) return false
    const frontier = this.alignment.frontier
    if (this.end.kind === 'characters' && this.typed.length >= this.end.value) this.close(time, 'target')
    else if (this.end.kind === 'words' && frontier > 0 &&
        (frontier === this.target.length || /^\s$/u.test(this.target[frontier] ?? '')) &&
        this.alignment.groups.filter(group => group.word).length >= this.end.value) this.close(time, 'target')
    else if (!this.repeat && frontier >= this.fullTarget.length) this.close(time, 'passage')
    return this.reason !== null
  }

  stats(now: number) {
    const time = this.advance(now)
    const cpm = time >= 1000 ? this.alignment.correct * 60_000 / time : null
    return { time, cpm, wpm: cpm === null ? null : cpm / 5, accuracy: this.accuracy,
      correct: this.correct, incorrect: this.incorrect, fixed: this.fixed, remaining: this.remaining,
      highest: this.highest, lowest: this.lowest }
  }
}
