export type Mode = 'guided' | 'free' | 'scored'
export type End = { kind: 'passage' | 'unlimited' } | { kind: 'time' | 'words' | 'characters'; value: number }
export type Finish = 'passage' | 'target' | 'timeout' | 'early'
export type Mistake = { expected: string; entered: string; count: number }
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
  readonly pending = new Set<number>()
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
  private correctRetained = 0
  private partial = ''
  private readonly intervalUnits = new Set<Unit>()
  private readonly fullTarget: string[]
  private readonly chunk: string[]

  constructor(text: string, readonly mode: Mode, readonly end: End, readonly repeat = false) {
    this.fullTarget = units(text)
    this.chunk = units(' ' + text)
    this.target = [...this.fullTarget]
    if (this.target.length === 0) throw new Error('Practice text is empty.')
    if (repeat) this.extend()
  }

  get text() { return this.typed.map(unit => unit.value).join('') }
  get inputText() { return this.text + this.partial }
  get partialUnit() { return this.partial }
  get remaining() { return this.typed.length - this.correctRetained }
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
        if (index >= 0 && unit.value === this.target[index]) count++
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
    if (!this.reason) this.close(time, 'early')
  }

  private record(position: number, value: string) {
    const expected = this.target[position]
    if (value !== expected) {
      this.incorrect++
      this.pending.add(position)
      const key = JSON.stringify([expected, value])
      const mistake = this.mistakes.get(key)
      if (mistake) mistake.count++
      else this.mistakes.set(key, { expected, entered: value, count: 1 })
      return false
    }
    this.correct++
    if (this.pending.delete(position)) this.fixed++
    return true
  }

  edit(start: number, end: number, text: string, now: number) {
    if (this.reason || this.paused) return start
    const entries = units(text)
    const time = this.advance(now)
    if (this.reason) return start
    if (this.mode === 'scored' && (start !== this.typed.length || end !== start)) return this.typed.length
    this.partial = ''
    if (!this.started && !entries.length) return start

    if (this.mode === 'guided') {
      start = this.typed.length
      end = start
    }
    const inserted: Unit[] = []
    for (const [index, value] of entries.entries()) {
      const position = start + inserted.length
      if (position >= this.target.length) break
      if (this.end.kind === 'characters' && position >= this.end.value) break
      if (index === entries.length - 1 && end === this.typed.length && value !== this.target[position] &&
          this.target[position].normalize('NFD').startsWith(value.normalize('NFD'))) {
        this.partial = value
        break
      }
      if (!this.started) {
        this.started = true
        this.resumedAt = now
      }
      const correct = this.record(position, value)
      if (!correct && this.mode === 'guided') continue
      const unit = { value }
      inserted.push(unit)
      this.intervalUnits.add(unit)
      if (this.end.kind === 'words' && this.target[position + 1]?.match(/\s/u) &&
          this.target.slice(0, position + 1).join('').trim().split(/\s+/u).length >= this.end.value) break
    }
    const affected = Math.max(start, Math.min(end, start + inserted.length))
    const lengthChanged = end - start !== inserted.length
    const previousEnd = lengthChanged ? this.typed.length : affected
    for (let index = start; index < previousEnd; index++) {
      if (this.typed[index]?.value === this.target[index]) this.correctRetained--
    }
    const removed = this.typed.splice(start, end - start, ...inserted)
    for (const unit of removed) this.intervalUnits.delete(unit)
    const nextEnd = lengthChanged ? this.typed.length : start + inserted.length
    for (let index = start; index < nextEnd; index++) {
      if (this.typed[index]?.value === this.target[index]) this.correctRetained++
    }
    if (this.repeat) this.extend()
    if (this.end.kind === 'characters' && this.typed.length >= this.end.value) this.close(time, 'target')
    else if (this.end.kind === 'words' && this.typed.length > 0 &&
        (this.typed.length === this.target.length || /^\s$/u.test(this.target[this.typed.length] ?? '')) &&
        this.target.slice(0, this.typed.length).join('').trim().split(/\s+/u).length >= this.end.value) this.close(time, 'target')
    else if (!this.repeat && this.typed.length >= this.fullTarget.length) this.close(time, 'passage')
    return start + inserted.length
  }

  stats(now: number) {
    const time = this.advance(now)
    const cpm = time >= 1000 ? this.correctRetained * 60_000 / time : null
    return { time, cpm, wpm: cpm === null ? null : cpm / 5, accuracy: this.accuracy,
      correct: this.correct, incorrect: this.incorrect, fixed: this.fixed, remaining: this.remaining,
      highest: this.highest, lowest: this.lowest }
  }
}
