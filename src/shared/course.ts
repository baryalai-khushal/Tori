import layouts from './layouts.json'
import { direction, passages, type Language } from './passages'
import { units } from './typing'
import { lessonSamples, newCheckpoints, objectives, revisedLegacyText, unitKeys } from './lesson-samples'

export { unitKeys }

export const layoutNames: Record<Language, string> = {
  'en-US': 'US', 'ps-AF': 'Pashto (Afghanistan)', 'fa-AF': 'Persian (Standard)'
}
export const rowNames = ['numbers', 'top', 'home', 'bottom'] as const
export type Row = typeof rowNames[number]
export const rowKeys = ['home', 'top', 'bottom'] as const
export const alphabet: Record<Language, string> = {
  'en-US': 'abcdefghijklmnopqrstuvwxyz',
  'ps-AF': 'ابتټثجځچڅحخدډذرړزژږسشښصضطظعغفقکګلمنڼوهیېۍيئپ',
  'fa-AF': 'ابپتثجچحخدذرزژسشصضطظعغفقکگلمنوهی'
}

export function keyRows(language: Language) {
  return layouts[language].map(row => Object.entries(row).filter((entry): entry is [string, string[]] => Array.isArray(entry[1])))
}

const fingerKeys = {
  'left little': 'Backquote Digit1 KeyQ KeyA KeyZ IntlBackslash',
  'left ring': 'Digit2 KeyW KeyS KeyX',
  'left middle': 'Digit3 KeyE KeyD KeyC',
  'left index': 'Digit4 Digit5 KeyR KeyT KeyF KeyG KeyV KeyB',
  'right index': 'Digit6 Digit7 KeyY KeyU KeyH KeyJ KeyN KeyM',
  'right middle': 'Digit8 KeyI KeyK Comma',
  'right ring': 'Digit9 KeyO KeyL Period',
  'right little': 'Digit0 Minus Equal KeyP BracketLeft BracketRight Backslash Semicolon Quote Slash'
}

export function keyFor(language: Language, value: string) {
  if (value === ' ') return { code: 'Space', modifier: '', finger: 'thumb' }
  if (value === '\n') return { code: 'Enter', modifier: '', finger: 'right little' }
  for (const row of keyRows(language)) {
    for (const [code, layers] of row) {
      const layer = layers.indexOf(value)
      if (layer < 0 || value === '') continue
      const finger = Object.entries(fingerKeys).find(([, keys]) => keys.split(' ').includes(code))?.[0] ?? 'right little'
      return { code, modifier: ['', 'Shift', 'AltGr', 'Shift + AltGr'][layer], finger }
    }
  }
  return null
}

type LegacyLesson = {
  id: string; language: Language; stage: string; text: string; newKeys: string[];
  row?: Row; beginner: boolean; checkpoint?: number; accuracy: number
}
export type Lesson = LegacyLesson & { unit: number; objective: string; reviewKeys: string[];
  prerequisite: string | null; mixed?: true; maxSeconds?: number }
const paired = (letters: string[]) => letters.map((letter, index) => letter + letters[(index + 1) % letters.length]).join(' ')

function legacyCourse(language: Language): LegacyLesson[] {
  const lessons: LegacyLesson[] = []
  const learned = new Set([' '])
  const rows = keyRows(language)
  const core = new Set(Array.from(alphabet[language]))
  function add(stage: string, text: string, beginner: boolean, row?: Row, checkpoint?: number) {
    const newKeys = [...new Set(units(text))].filter(value => !learned.has(value))
    newKeys.forEach(value => learned.add(value))
    lessons.push({ id: `${language}-L${String(lessons.length + 1).padStart(2, '0')}`, language, stage, text, newKeys,
      row, beginner, checkpoint, accuracy: checkpoint ? 90 : 80 })
  }
  function steps(keys: string[], physicalRow: Row) {
    for (let index = 0; index < keys.length; index += 4) {
      const group = keys.slice(index, index + 4)
      add('locate keys', group.join(' ') + ' ' + paired(group.slice().reverse()), true, physicalRow)
    }
  }
  for (const row of rowKeys) {
    const keys = rows[rowNames.indexOf(row)].flatMap(([, [base]]) => core.has(base) ? [base] : [])
    steps(keys, row)
    add('review row', paired(keys), true, row)
  }
  add('checkpoint', paired([...learned].filter(value => value !== ' ')), true, undefined, 1)
  for (const row of rowKeys) {
    const shifted = [...new Set(rows[rowNames.indexOf(row)].flatMap(([, layers]) => layers.slice(1)))]
      .filter(value => core.has(value) && !learned.has(value))
    if (shifted.length) steps(shifted, row)
  }
  const words = passages.filter(item => item.language === language)
  add('letter pairs', paired([...core].reverse()), true)
  add('words', words[0].text.split(/\s+/u).slice(0, 7).join(' '), false)
  add('sentence', words[1].text.split('.')[0] + '.', false)
  add('numbers', rows[0].map(([, [value]]) => value).filter(value => /\p{Decimal_Number}/u.test(value)).join(' '), false, 'numbers')
  add('punctuation', [words[2].text, words[3].text].join(' '), false)
  add('checkpoint', revisedLegacyText[language].editingCheckpoint, false, undefined, 2)
  add('accuracy', revisedLegacyText[language].accuracy, false)
  add('mixed text', words[6].text + ' ' + rows[0][1][1][0] + rows[0][2][1][0], false)
  add('sustained practice', [words[7].text, words[8].text].join('\n'), false)
  add('checkpoint', [words[9].text, words[10].text].join('\n'), false, undefined, 3)
  return lessons
}

function legacyUnit(lesson: LegacyLesson) {
  if (lesson.checkpoint) return lesson.checkpoint * 2
  if (lesson.row === 'home' && !lesson.newKeys.some(value => [...value].some(key => keyFor(lesson.language, key)?.modifier))) return 1
  if (lesson.stage === 'locate keys' || lesson.stage === 'review row') return 2
  if (lesson.stage === 'letter pairs' || lesson.stage === 'words') return 3
  if (['numbers', 'sentence', 'punctuation'].includes(lesson.stage)) return 4
  return 6
}

const stageObjectives: Record<string, string> = {
  'locate keys': 'preciseKey', 'review row': 'homeReview', 'letter pairs': 'keyPair', words: 'shortWords',
  sentence: 'sentenceEnd', numbers: 'numberLine', punctuation: 'punctuationPause', checkpoint: 'checkpointObjective',
  accuracy: 'accuracy', 'mixed text': 'mixedTokens', 'sustained practice': 'sustainedReview'
}

const cache = new Map<Language, Lesson[]>()
export function course(language: Language): Lesson[] {
  const existing = cache.get(language)
  if (existing) return existing
  const legacy = legacyCourse(language)
  const learned = new Set([' '])
  const ordered: Lesson[] = []
  function add(lesson: LegacyLesson, unit: number, objective: string, maxSeconds?: number) {
    const used = [...new Set(units(lesson.text))]
    const newKeys = used.filter(value => !learned.has(value))
    const reviewKeys = used.filter(value => learned.has(value) && value.trim())
    newKeys.forEach(value => learned.add(value))
    const mixed = language !== 'en-US' && /[A-Za-z]/.test(lesson.text) ? true : undefined
    ordered.push({ ...lesson, beginner: unit <= 2, unit, objective, newKeys, reviewKeys,
      prerequisite: ordered.at(-1)?.id ?? null, mixed, maxSeconds })
  }
  for (let unit = 1; unit <= 6; unit++) {
    const inUnit = legacy.filter(lesson => legacyUnit(lesson) === unit)
    const guided = inUnit.filter(lesson => !lesson.checkpoint)
    for (const lesson of guided) add(lesson, unit, stageObjectives[lesson.stage])
    const added = Math.max(0, 10 - guided.length)
    for (let index = 0; index < added; index++) {
      const stage = objectives[unit - 1][index]
      const text = lessonSamples[language][unit - 1][index]
      add({ id: `${language}-U${unit}-D${String(index + 1).padStart(2, '0')}`, language, stage, text, newKeys: [],
        accuracy: unit === 6 ? 90 : 80, beginner: unit <= 2 }, unit, stage, unit === 6 ? 65 : undefined)
    }
    const checkpoint = inUnit.find(lesson => lesson.checkpoint) ?? {
      id: `${language}-U${unit}-C`, language, stage: 'checkpoint', text: newCheckpoints[language][(unit - 1) / 2],
      newKeys: [], accuracy: 90, beginner: unit <= 2
    }
    add({ ...checkpoint, checkpoint: unit }, unit, 'checkpointObjective')
  }
  cache.set(language, ordered)
  return ordered
}

export function calibration(language: Language) {
  return keyRows(language)[2].slice(0, 5).map(([, [base]]) => base).join('')
}

export const localeHints = { 'en-US': 'en-US', 'ps-AF': 'ps-AF', 'fa-AF': 'fa-AF' }

export function longestWords(text: string) {
  return [...new Set(text.match(/[\p{L}\p{M}\u200c]+/gu) ?? [])]
}
export { direction }
