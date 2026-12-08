import { alphabet, keyFor, keyRows, longestWords } from '../../shared/course'
import { passages, type Difficulty, type Language } from '../../shared/passages'
import type { Result } from '../../shared/contracts'
import { units, type End, type Mode } from '../../shared/typing'

export const materials = ['single', 'selected', 'pairs', 'row', 'hand', 'finger', 'words', 'difficult', 'sentences', 'paragraphs', 'numbers', 'punctuation', 'custom'] as const
export type Material = typeof materials[number]
export type Exercise = {
  language: Language; source: Result['source']; id: string; title: string; text: string;
  mode: Mode; end: End; repeat: boolean; material?: Material; next?: Exercise
  generation?: { difficulty: Difficulty; selection: string }
}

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
