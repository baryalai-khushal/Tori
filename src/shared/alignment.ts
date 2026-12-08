export type Mark = 'correct' | 'wrong' | 'word' | 'upcoming'
type Entry = { value: string }
type Group = { start: number; end: number; targetStart: number; targetEnd: number; wordEnd: number;
  bad: boolean; sealed: boolean; word: string; correct: number; errors: number }
export type Alignment = {
  positions: number[]; input: Mark[]; target: Mark[]; groups: Group[]; frontier: number; errors: number; correct: number
}

const separator = (value: string | undefined) => !!value && /^\s$/u.test(value)
export const emptyAlignment = (): Alignment => ({ positions: [], input: [], target: [], groups: [], frontier: 0, errors: 0, correct: 0 })

// Align one completed word. Preserve the visible prefix and bound the edit matrix for unusual long tokens.
function matchWord(actual: string[], target: string[], sealed: boolean) {
  const positions = actual.map((_, index) => index < target.length ? index : -1)
  if (!sealed || actual.every((value, index) => value === target[index]) || actual.length * target.length > 40_000) return positions
  const width = target.length + 1
  const distances = new Uint16Array((actual.length + 1) * width)
  for (let column = 0; column < width; column++) distances[column] = column
  for (let row = 1; row <= actual.length; row++) {
    distances[row * width] = row
    for (let column = 1; column < width; column++) {
      const at = row * width + column
      distances[at] = Math.min(distances[at - width] + 1, distances[at - 1] + 1,
        distances[at - width - 1] + Number(actual[row - 1] !== target[column - 1]))
    }
  }
  let row = actual.length
  let column = target.length
  while (row > 0) {
    const at = row * width + column
    if (column > 0 && distances[at] === distances[at - width - 1] + Number(actual[row - 1] !== target[column - 1])) {
      positions[--row] = --column
    } else if (distances[at] === distances[at - width] + 1) positions[--row] = -1
    else column--
  }
  return positions
}

export function alignBuffer(actual: Entry[], expected: string[], previous = emptyAlignment(), changed = 0): Alignment {
  let reused = previous.groups.length
  while (reused > 0 && (!previous.groups[reused - 1].sealed || previous.groups[reused - 1].end >= changed)) reused--
  const groups = previous.groups.slice(0, reused)
  let i = groups.at(-1)?.end ?? 0
  let j = groups.at(-1)?.targetEnd ?? 0
  const input = previous.input.slice(0, i)
  const target = previous.target.slice(0, j)
  const positions = previous.positions.slice(0, i)
  // Prefix totals are stored on groups to avoid rescanning earlier errors and matches.
  let correct = groups.at(-1)?.correct ?? 0
  let errors = groups.at(-1)?.errors ?? 0

  while (i < actual.length) {
    const start = i
    const targetStart = j
    if (separator(actual[i].value) && separator(expected[j])) {
      const mark = actual[i].value === expected[j] ? 'correct' : 'wrong'
      positions[i++] = j
      input.push(mark)
      target[j++] = mark
      if (mark === 'correct') correct++
      else errors++
      groups.push({ start, end: i, targetStart, targetEnd: j, wordEnd: j, bad: mark === 'wrong', sealed: true, word: '', correct, errors })
      continue
    }
    while (i < actual.length && !separator(actual[i].value)) i++
    let expectedEnd = j
    while (expectedEnd < expected.length && !separator(expected[expectedEnd])) expectedEnd++
    // A premature separator closes a short word. A printable in place of a
    // separator stays attached to its current word until the next boundary.
    if (i === start && j === expectedEnd) {
      positions[i++] = -1
      input.push('wrong')
      errors++
      groups.push({ start, end: i, targetStart, targetEnd: j, wordEnd: j, bad: true, sealed: true, word: '', correct, errors })
      continue
    }
    if (i === start) i++
    const actualWord = actual.slice(start, i).map(unit => unit.value)
    const targetWord = expected.slice(j, expectedEnd)
    const sealed = separator(actual[i]?.value) || (i === start + 1 && separator(actual[start].value))
    const mapping = matchWord(actualWord, targetWord, sealed || actualWord.length > targetWord.length)
    const paired = new Set<number>()
    let bad = false
    mapping.forEach((offset, index) => {
      const mark = offset >= 0 && actualWord[index] === targetWord[offset] ? 'correct' : 'wrong'
      positions[start + index] = offset >= 0 ? j + offset : -1
      input.push(mark)
      if (offset >= 0) { target[j + offset] = mark; paired.add(offset) }
      if (mark === 'correct') correct++
      else { errors++; bad = true }
    })
    if (sealed) {
      targetWord.forEach((_, offset) => {
        if (!paired.has(offset)) { target[j + offset] = 'wrong'; errors++; bad = true }
      })
    }
    const covered = sealed ? targetWord.length : mapping.reduce((maximum, index) => Math.max(maximum, index + 1), 0)
    j += covered
    if (i === start + 1 && separator(actual[start].value) && separator(expected[j])) j++
    groups.push({ start, end: i, targetStart, targetEnd: j, wordEnd: expectedEnd, bad, sealed, word: targetWord.join(''), correct, errors })
  }
  return { positions, input, target, groups, frontier: j, errors, correct }
}
