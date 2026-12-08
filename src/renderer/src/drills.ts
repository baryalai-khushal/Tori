import { alphabet, keyFor, keyRows, longestWords } from '../../shared/course'
import { passages, type Difficulty, type Language } from '../../shared/passages'
import type { Result } from '../../shared/contracts'
import { units, type Correction, type End, type Mode } from '../../shared/typing'

export const materials = ['single', 'selected', 'pairs', 'row', 'hand', 'finger', 'words', 'difficult', 'sentences', 'paragraphs', 'numbers', 'punctuation', 'custom'] as const
export type Material = typeof materials[number]
export type Exercise = {
  language: Language; source: Result['source']; id: string; title: string; text: string;
  mode: Mode; end: End; repeat: boolean; material?: Material; next?: Exercise
  generation?: { difficulty: Difficulty; selection: string }
  correction?: Correction; objective?: string; maxSeconds?: number; mixed?: true; checkpoint?: number;
  advice?: { key: string; values: Record<string, string | number> }; nextLabel?: string
}

export const correctionLabels: Record<Correction, string> = { correct: 'correctionCorrect', word: 'correctionWord', keep: 'correctionKeep' }

export function fromPassage(passage: typeof passages[number], mode: Mode = 'free'): Exercise {
  return { ...passage, source: 'passage', mode, end: { kind: 'passage' }, repeat: false }
}

export function frequentMistakes(results: Result[], language: Language) {
  const totals = new Map<string, number>()
  for (const result of results.filter(value => value.language === language)) {
    for (const mistake of result.mistakes) {
      totals.set(mistake.expected, (totals.get(mistake.expected) ?? 0) + mistake.count)
    }
  }
  return [...totals].sort((a, b) => b[1] - a[1])
}

export function targetedDrill(language: Language, results: Result[]): Exercise {
  const recent = results.filter(result => result.language === language).slice(0, 12)
  const substitutions = new Map<string, Result['mistakes'][number]>()
  const timings = new Map<string, { count: number; totalMs: number }>()
  for (const result of recent) {
    for (const mistake of result.mistakes) {
      if (!mistake.expected.trim()) continue
      const key = JSON.stringify([mistake.expected, mistake.entered])
      const previous = substitutions.get(key)
      substitutions.set(key, { ...mistake, word: previous?.word || mistake.word, count: (previous?.count ?? 0) + mistake.count })
    }
    for (const timing of result.keyTimings ?? []) {
      const previous = timings.get(timing.key)
      timings.set(timing.key, { count: (previous?.count ?? 0) + timing.count, totalMs: (previous?.totalMs ?? 0) + timing.totalMs })
    }
  }
  const substitution = [...substitutions.values()].sort((a, b) => b.count - a.count)[0]
  const wrongKeys = new Set([...substitutions.values()].map(value => value.expected))
  const slow = [...timings].filter(([key, value]) => value.count >= 5 && value.totalMs / value.count >= 450 && !wrongKeys.has(key))
    .sort(([, a], [, b]) => b.totalMs / b.count - a.totalMs / a.count)[0]
  const advice: Exercise['advice'] = substitution ? { key: 'mistakeReason', values: { entered: substitution.entered, expected: substitution.expected, count: substitution.count } }
    : slow ? { key: 'slowReason', values: { key: slow[0], time: Math.round(slow[1].totalMs / slow[1].count) } }
      : { key: 'starterReason', values: {} }
  const key = substitution?.expected ?? slow?.[0] ?? (language === 'en-US' ? 'f' : 'ش')
  const corpus = passages.filter(passage => passage.language === language && !passage.mixed)
  const sentences = corpus.flatMap(passage => passage.text.split(/(?<=[.!?؟])\s+/u))
  const word = substitution?.word || longestWords(sentences.join(' ')).find(candidate => candidate.length >= 3 && candidate.includes(key)) || key
  const fresh = sentences.find(sentence => sentence.includes(key) && !sentence.includes(word)) ?? sentences.find(sentence => sentence.includes(key)) ?? sentences[0]
  const typedKeys = substitution && keyFor(language, substitution.entered) ? [substitution.entered, key] : [key, key]
  const main: Exercise = { language, source: 'drill', id: 'targeted', title: 'difficult', text: [...typedKeys, word, key, word].join(' '),
    mode: 'guided', correction: 'correct', end: { kind: 'passage' }, repeat: false, advice }
  return { ...main, nextLabel: 'freshCheck', next: { ...main, id: 'targeted-check', title: 'freshCheck', text: fresh } }
}

export function drill(language: Language, material: Material, difficulty: Difficulty, selection: string, end: End, mode: Mode, results: Result[]): Exercise {
  const corpus = passages.filter(item => item.language === language && item.difficulty === difficulty)
  const content = corpus[Math.floor(Math.random() * corpus.length)]
  const letters = Array.from(alphabet[language])
  const sample = (values: string[], count: number) =>
    Array.from({ length: count }, () => values[Math.floor(Math.random() * values.length)]).join(' ')
  let text = content.text
  switch (material) {
    case 'single': {
      const value = units(selection.trim())[0] ?? letters[0]
      text = sample([value], 24)
      break
    }
    case 'selected': {
      const selected = units(selection).filter(value => value.trim())
      text = sample(selected.length ? [...new Set(selected)] : letters.slice(0, 6), 30)
      break
    }
    case 'pairs': text = sample(Array.from({ length: 25 }, () => sample(letters, 2).replace(' ', '')), 22); break
    case 'row': {
      const index = selection === 'top' ? 1 : selection === 'bottom' ? 3 : 2
      text = sample(keyRows(language)[index].flatMap(([, [value]]) => value ? [value] : []), 28)
      break
    }
    case 'hand':
    case 'finger': {
      const finger = selection || 'left index'
      const values = letters.filter(value => keyFor(language, value)?.finger.startsWith(finger))
      text = sample(values.length ? values : letters, 28)
      break
    }
    case 'words': text = sample(longestWords(content.text), 25); break
    case 'difficult': {
      const wanted = frequentMistakes(results, language).slice(0, 4).map(([value]) => value)
      const matching = longestWords(passages.filter(item => item.language === language).map(item => item.text).join(' '))
        .filter(word => wanted.some(value => word.includes(value)))
      const pool = [...wanted.filter(value => value.trim()), ...matching]
      text = sample(pool.length ? pool : longestWords(content.text), 30)
      break
    }
    case 'sentences': text = content.text.split('.')[0] + '.'; break
    case 'paragraphs': text = content.text; break
    case 'numbers': text = sample(keyRows(language)[0].map(([, [value]]) => value).filter(value => /\p{Nd}/u.test(value)), 36); break
    case 'punctuation': {
      const values = [...new Set(keyRows(language).flatMap(row => row.flatMap(([, layers]) => layers)).filter(value => /^\p{P}$/u.test(value)))].sort()
      text = sample(values, 32)
      break
    }
    case 'custom': text = selection.trim(); break
  }
  return { language, id: material + '-' + difficulty, source: material === 'custom' ? 'custom' : 'drill',
    title: material, text, mode, end, repeat: material !== 'custom' && end.kind !== 'passage', material,
    generation: { difficulty, selection } }
}

export const displayNumber = (value: number | null, suffix = '') => value === null ? '—' : value.toFixed(1) + suffix
export const displayTime = (ms: number) => {
  const seconds = Math.floor(ms / 1000)
  return Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0')
}
