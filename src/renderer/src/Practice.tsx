import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { direction, keyFor, keyRows, layoutNames } from '../../shared/course'
import { localDate, type Preferences, type Result } from '../../shared/contracts'
import { changedRange, TypingSession, units } from '../../shared/typing'
import { correctionLabels, displayNumber, displayTime, type Exercise } from './drills'
import { playCue, silenceCue } from './sound'

function highlightLine(node: ChildNode, glyphs: string[], start: number, end: number,
  marks: (index: number) => string[], cursor?: number) {
  const highlights = new Map<string, Highlight>()
  let current: Range | undefined
  let offset = 0
  for (let index = start; index < end; index++) {
    const names = marks(index)
    if (index === cursor) names.push('current-key')
    if (names.length) {
      const range = new Range()
      range.setStart(node, offset)
      range.setEnd(node, offset + glyphs[index].length)
      for (const name of names) {
        let highlight = highlights.get(name)
        if (!highlight) { highlight = new Highlight(); highlights.set(name, highlight) }
        highlight.add(range)
      }
      if (index === cursor) current = range
    }
    offset += glyphs[index].length
  }
  for (const [name, highlight] of highlights) {
    highlight.priority = name.endsWith('wrong') ? 3 : name === 'current-key' ? 2 : name.endsWith('word') ? 0 : 1
    CSS.highlights.set(name, highlight)
  }
  return { current, clear: () => { for (const name of highlights.keys()) CSS.highlights.delete(name) } }
}

type PracticeProps = {
  exercise: Exercise; engine: TypingSession; preferences: Preferences; profileId: string | null;
  update(preferences: Partial<Preferences>): void; done(result: Result): void; restart(): void; report(): void;
}

export function Practice({ exercise, engine, preferences, profileId, update, done, restart, report }: PracticeProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLTextAreaElement>(null)
  const passage = useRef<HTMLParagraphElement>(null)
  const typedLine = useRef<HTMLParagraphElement>(null)
  const initialSelection = useRef([0, 0])
  const inputType = useRef('')
  const composing = useRef(false)
  const submitted = useRef(false)
  const [tick, setTick] = useState(() => performance.now())
  const [position, setPosition] = useState(0)
  const [physical, setPhysical] = useState('')
  const [modifier, setModifier] = useState(0)
  const [notice, setNotice] = useState('')
  const [focusMode, setFocusMode] = useState(false)
  const [focusLost, setFocusLost] = useState(false)
  const stats = engine.stats(tick)
  const bump = () => setTick(performance.now())

  useEffect(() => {
    const field = input.current
    if (!field) return
    const remember = (event: InputEvent) => {
      if (composing.current) return
      let { selectionStart: start, selectionEnd: end } = field
      inputType.current = event.inputType
      if (start === end && event.inputType === 'deleteContentBackward') start -= units(field.value.slice(0, start)).at(-1)?.length ?? 0
      else if (start === end && event.inputType === 'deleteContentForward') end += units(field.value.slice(end))[0]?.length ?? 0
      initialSelection.current = [start, end]
    }
    field.addEventListener('beforeinput', remember)
    field.focus()
    const clock = window.setInterval(() => setTick(performance.now()), 125)
    function suspend() {
      if (engine.started && !engine.paused) setFocusLost(true)
      engine.pause(performance.now())
      setTick(performance.now())
    }
    const unsubscribe = window.tori.onSuspend(suspend)
    window.addEventListener('blur', suspend)
    return () => {
      field.removeEventListener('beforeinput', remember)
      window.clearInterval(clock)
      window.removeEventListener('blur', suspend)
      unsubscribe()
    }
  }, [engine])

  useEffect(() => {
    if (!engine.reason || submitted.current) return
    submitted.current = true
    const condition = 'v2/' + engine.correction + '/' + (exercise.material ?? exercise.source) + '/' + exercise.end.kind +
      ('value' in exercise.end ? '/' + exercise.end.value : '')
    if (exercise.source === 'lesson' && engine.reason === 'passage') playCue('completionSound', preferences)
    done({ id: crypto.randomUUID(), profileId, language: exercise.language, source: exercise.source,
      contentId: exercise.id, mode: exercise.mode, condition, reason: engine.reason, date: localDate(),
      ...stats, time: Math.round(stats.time), mistakes: [...engine.mistakes.values()].map(mistake => ({ ...mistake,
        expected: mistake.expected.slice(0, 100), entered: mistake.entered.slice(0, 100), word: mistake.word?.slice(0, 200) })).slice(0, 10_000),
      keyTimings: [...engine.keyTimings.values()].filter(timing => timing.key.length <= 100).slice(0, 2000) })
  }, [engine, exercise, preferences, profileId, done, stats])

  const alignment = engine.alignment
  const cursor = Math.min(engine.targetAt(position), engine.target.length - 1)
  const pageStart = Math.floor(Math.max(0, cursor - 20) / 160) * 160
  const text = engine.target.slice(pageStart, pageStart + 240).join('')
  const expected = engine.target[cursor]
  const selectedLayout = preferences.layout === 'auto' ? exercise.language : preferences.layout
  const hintFor = (layout: typeof exercise.language) => keyFor(layout, expected) ?? keyFor(layout,
    [...expected.normalize('NFD').slice(engine.partialUnit.normalize('NFD').length)][0] ?? expected)
  const hintLayout = hintFor(selectedLayout) ? selectedLayout : hintFor(exercise.language) ? exercise.language : 'en-US'
  const hint = hintFor(hintLayout)
  const actualStart = Math.max(0, Math.min(position, engine.typed.length) - 100)
  const actualEnd = Math.min(engine.typed.length, actualStart + 140)
  const actualText = engine.typed.slice(actualStart, actualEnd).map(unit => unit.value).join('')
  const problem = alignment.groups.find(group => group.bad && position >= group.start && position <= group.end) ??
    alignment.groups.find(group => group.bad)
  const wrongIndex = problem ? alignment.input.indexOf('wrong', problem.start) : -1
  const wrongTarget = problem && alignment.target.findIndex((mark, index) => mark === 'wrong' && index >= problem.targetStart && index < problem.wordEnd)

  useLayoutEffect(() => {
    const node = passage.current?.firstChild
    if (!node || !CSS.highlights) return
    const targetPreview = highlightLine(node, engine.target, pageStart, Math.min(engine.target.length, pageStart + 240), index => {
      const mark = alignment.target[index]
      const names = mark === 'correct' || mark === 'wrong' ? ['target-' + mark] : []
      if (alignment.groups.some(group => group.bad && index >= group.targetStart && index < group.wordEnd)) names.push('target-word')
      return names
    }, cursor)
    const typedNode = typedLine.current?.firstChild
    const inputPreview = typedNode && highlightLine(typedNode, engine.typed.map(unit => unit.value), actualStart, actualEnd, index => {
      const names = ['input-' + alignment.input[index]]
      if (alignment.groups.some(group => group.bad && index >= group.start && index < group.end)) names.push('input-word')
      return names
    })
    const element = passage.current
    if (element && targetPreview.current && element.scrollHeight > element.clientHeight + 1) {
      const bounds = element.getBoundingClientRect()
      const current = targetPreview.current.getBoundingClientRect()
      if (current.bottom > bounds.bottom) element.scrollTop += current.bottom - bounds.bottom + 6
      if (current.top < bounds.top) element.scrollTop -= bounds.top - current.top + 6
    }
    return () => { targetPreview.clear(); inputPreview?.clear() }
  }, [cursor, text, actualText, actualStart, actualEnd, pageStart, engine, alignment])

  function commit(field: HTMLTextAreaElement) {
    const actual = field.value
    if (actual === engine.inputText) return
    const [start, end] = initialSelection.current
    const nativeType = inputType.current
    inputType.current = ''
    const nativeDeletion = nativeType === 'deleteContentBackward' || nativeType === 'deleteContentForward'
    const edit = nativeDeletion ? { start: Math.min(engine.typed.length, units(engine.inputText.slice(0, start)).length),
      end: Math.min(engine.typed.length, units(engine.inputText.slice(0, end)).length), text: '' }
      : changedRange(engine.text, actual, start, end)
    const errors = engine.incorrect
    const correct = engine.correct
    const at = engine.edit(edit.start, edit.end, edit.text, performance.now())
    const canonical = engine.inputText
    if (canonical !== actual) {
      field.value = canonical
      const caret = engine.typed.slice(0, at).reduce((offset, entry) => offset + entry.value.length, 0) + engine.partialUnit.length
      field.setSelectionRange(caret, caret)
    }
    initialSelection.current = [field.selectionStart, field.selectionEnd]
    setPosition(at)
    if (engine.incorrect > errors) playCue('errorSound', preferences)
    else if (engine.correct > correct && !(exercise.source === 'lesson' && engine.reason === 'passage' && preferences.completionSound)) playCue('keySound', preferences)
    setNotice(canonical !== actual && engine.remaining && engine.correction !== 'keep' ? t('repairRequired') : '')
    bump()
  }

  function change(event: ChangeEvent<HTMLTextAreaElement>) {
    if (composing.current || (event.nativeEvent as InputEvent).isComposing) return
    commit(event.currentTarget)
  }

  function pause() {
    if (engine.paused) {
      engine.resume(performance.now())
      setFocusLost(false)
      input.current?.focus()
    } else engine.pause(performance.now())
    bump()
  }

  const count = Math.min(engine.typed.length, exercise.repeat ? engine.typed.length + 80 : engine.target.length)
  const progress = exercise.end.kind === 'time' ? 100 * stats.time / (exercise.end.value * 1000)
    : exercise.end.kind === 'characters' ? 100 * count / exercise.end.value
      : exercise.repeat ? undefined : 100 * count / engine.target.length

  return <section className="practice-screen" data-focus-mode={focusMode}>
    <header className="view-header">
      <div><h1>{t(exercise.title)}</h1><div className="muted">{t(exercise.mode)}
        {exercise.maxSeconds && <> · {t('timeGoal')} {exercise.maxSeconds} {t('seconds')}</>}</div></div>
      <div className="button-row"><button aria-pressed={focusMode} onClick={() => setFocusMode(value => !value)}>{t('focusMode')}</button>
        <button onClick={() => { void window.tori.fullscreen() }}>{t('fullscreen')}</button></div>
    </header>
    {!focusMode && <div className="policy-note practice-policy">
      <details><summary>{t(correctionLabels[engine.correction])}</summary>
        <p>{t(correctionLabels[engine.correction] + 'Help')}</p></details>
      {exercise.objective && <span>{t(exercise.objective)}</span>}
      {exercise.advice && <span>{t(exercise.advice.key, exercise.advice.values)}</span>}
    </div>}
    <dl className="live-status">
      <div><dt>{t('time')}</dt><dd><bdi>{displayTime(stats.time)}{exercise.end.kind === 'time' && ' / ' + displayTime(exercise.end.value * 1000)}</bdi></dd></div>
      <div><dt>{t('wpm')}</dt><dd><bdi>{displayNumber(stats.wpm)}</bdi></dd></div>
    </dl>
    <progress aria-label={t('progress')} max={100} value={progress} />
    <div className="practice-sheet">
      <p ref={passage} className="passage" data-error-count={alignment.errors} lang={exercise.language} dir={direction(exercise.language)} style={{ fontSize: preferences.textSize }}>{text}</p>
      <label className="field">
        <span>{t('typingInput')}</span>
        <textarea ref={input} className="typing-field" lang={exercise.language} dir={direction(exercise.language)}
          spellCheck={false} autoComplete="off" autoCapitalize="off" aria-invalid={alignment.errors > 0} readOnly={engine.paused || engine.reason !== null}
          onChange={change}
          onCompositionStart={event => {
            composing.current = true
            inputType.current = ''
            initialSelection.current = [event.currentTarget.selectionStart, event.currentTarget.selectionEnd]
          }}
          onCompositionEnd={event => {
            composing.current = false
            const field = event.currentTarget
            queueMicrotask(() => commit(field))
          }}
          onKeyDown={event => {
            setPhysical(event.code)
            setModifier(Number(event.shiftKey) + 2 * Number(event.getModifierState('AltGraph')))
          }}
          onKeyUp={event => { setPhysical(''); setModifier(Number(event.shiftKey) + 2 * Number(event.getModifierState('AltGraph'))) }}
          onBlur={() => { setPhysical(''); setModifier(0) }}
          onSelect={event => {
            const field = event.currentTarget
            if (!composing.current && field.value === engine.text) {
              let offset = 0
              let index = 0
              while (offset < field.selectionEnd && index < engine.typed.length) offset += engine.typed[index++].value.length
              setPosition(index)
            }
          }}
          onDrop={event => { event.preventDefault(); setNotice(t('pasteBlocked')) }}
          onPaste={event => { event.preventDefault(); setNotice(t('pasteBlocked')) }} />
      </label>
      {problem && <div className="entered-review"><span>{t('enteredText')}</span>
        <p ref={typedLine} className="entered-text" lang={exercise.language} dir={direction(exercise.language)}>{actualText}</p></div>}
      <div className="practice-feedback">
        <span aria-live="polite">{notice || (engine.paused ? t(focusLost ? 'focusLost' : 'pausedState') : !engine.started ? t('typingWaiting') : '')}</span>
        {problem && <span className="error-text" role="status">
          {wrongTarget !== undefined && wrongTarget >= 0 ? <>{t('expectedCharacter')} <bdi lang={exercise.language}>{engine.target[wrongTarget].trim() || '␣'}</bdi></> : t('wrongWord')}
          {wrongIndex >= problem.start && wrongIndex < problem.end && <> · {t('enteredCharacter')} <bdi lang={exercise.language}>{engine.typed[wrongIndex].value.trim() || '␣'}</bdi></>}</span>}
      </div>
    </div>
    <div className="controls button-row">
      <button onClick={pause} disabled={!engine.started}>{t(engine.paused ? 'resume' : 'pause')}</button>
      <button onClick={restart}>{t('restart')}</button>
      <button onClick={() => { engine.finish(performance.now()); if (!engine.reason) setNotice(t('repairRequired')); bump() }}>{t('finish')}</button>
      <button aria-label={t(preferences.sound ? 'mute' : 'unmute')} onClick={() => { if (preferences.sound) silenceCue(); update({ sound: !preferences.sound }) }}>
        {t(preferences.sound ? 'mute' : 'unmute')}</button>
    </div>
    {!focusMode && preferences.guide && <div className="keyboard-wrap">
      <div className="keyboard-caption"><strong>{t('nextKey')}</strong> <bdi lang={exercise.language}>{expected === ' ' ? '␣' : expected === '\n' ? '↵' : expected}</bdi>
        {hint && <span className="muted"><bdi className="physical-key">{[hint.modifier, hint.code.replace(/^(Key|Digit)/, '')].filter(Boolean).join(' + ')}</bdi> · {t('finger:' + hint.finger)}</span>}</div>
      {hintLayout !== selectedLayout && hint && <p className="muted">{t('switchLayout', { layout: layoutNames[hintLayout] })}</p>}
      <div className="keyboard" dir="ltr" lang={hintLayout} aria-hidden="true">
        {keyRows(hintLayout).map((row, index) => <div key={index}>
          {row.filter(([key]) => key !== 'IntlBackslash').map(([key, layers]) => <kbd key={key} className={physical === key ? 'pressed' : hint?.code === key ? 'needed' : ''}>
            {layers[modifier] || layers[0] || '·'}</kbd>)}</div>)}
        <div><kbd className={hint?.code === 'Space' ? 'needed space' : 'space'}>␣</kbd></div>
      </div>
    </div>}
    {!focusMode && <div className="button-row practice-options">
      <label className="check"><input type="checkbox" checked={preferences.stats} onChange={event => update({ stats: event.target.checked })} />{t('stats')}</label>
      <label className="check"><input type="checkbox" checked={preferences.guide} onChange={event => update({ guide: event.target.checked })} />{t('guide')}</label>
      {(exercise.source === 'lesson' || exercise.source === 'passage') && <button onClick={report}>{t('report')}</button>}
    </div>}
    {!focusMode && preferences.stats && <><dl className="metric-grid detail">
      {Object.entries({ correct: stats.correct, incorrect: stats.incorrect, fixed: stats.fixed,
        wpm: displayNumber(stats.wpm), highest: displayNumber(stats.highest), lowest: displayNumber(stats.lowest),
        accuracy: displayNumber(stats.accuracy, '%'), time: displayTime(stats.time) }).map(([key, value]) =>
        <div key={key}><dt>{t(key)}</dt><dd><bdi>{value}</bdi></dd></div>)}
    </dl><p className="policy-note">{t('wpmInterval')}</p></>}
  </section>
}
