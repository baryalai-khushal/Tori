import { useEffect, useLayoutEffect, useRef, useState, type ChangeEvent } from 'react'
import { useTranslation } from 'react-i18next'
import { direction, keyFor, keyRows } from '../../shared/course'
import { localDate, type Preferences, type Result } from '../../shared/contracts'
import { changedRange, TypingSession, units } from '../../shared/typing'
import { displayNumber, displayTime, type Exercise } from './drills'

type PracticeProps = {
  exercise: Exercise; engine: TypingSession; preferences: Preferences; profileId: string | null;
  update(preferences: Partial<Preferences>): void; done(result: Result): void; restart(): void; report(): void;
}

export function Practice({ exercise, engine, preferences, profileId, update, done, restart, report }: PracticeProps) {
  const { t } = useTranslation()
  const input = useRef<HTMLTextAreaElement>(null)
  const passage = useRef<HTMLParagraphElement>(null)
  const initialSelection = useRef([0, 0])
  const composing = useRef(false)
  const submitted = useRef(false)
  const [tick, setTick] = useState(() => performance.now())
  const [position, setPosition] = useState(0)
  const [physical, setPhysical] = useState('')
  const [modifier, setModifier] = useState(0)
  const [notice, setNotice] = useState('')
  const [lastError, setLastError] = useState('')
  const stats = engine.stats(tick)
  const bump = () => setTick(performance.now())

  useEffect(() => {
    const field = input.current
    if (!field) return
    const remember = (event: InputEvent) => {
      if (composing.current) return
      let { selectionStart: start, selectionEnd: end } = field
      if (start === end && event.inputType === 'deleteContentBackward') start -= units(field.value.slice(0, start)).at(-1)?.length ?? 0
      else if (start === end && event.inputType === 'deleteContentForward') end += units(field.value.slice(end))[0]?.length ?? 0
      initialSelection.current = [start, end]
    }
    field.addEventListener('beforeinput', remember)
    field.focus()
    const clock = window.setInterval(() => setTick(performance.now()), 125)
    function suspend() {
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
    const condition = 'v1/' + (exercise.material ?? exercise.source) + '/' + exercise.end.kind +
      ('value' in exercise.end ? '/' + exercise.end.value : '')
    done({ id: crypto.randomUUID(), profileId, language: exercise.language, source: exercise.source,
      contentId: exercise.id, mode: exercise.mode, condition, reason: engine.reason, date: localDate(),
      ...stats, time: Math.round(stats.time), mistakes: [...engine.mistakes.values()] })
  }, [engine, exercise, profileId, done, stats])

  const cursor = Math.min(position, engine.target.length - 1)
  const pageStart = Math.floor(Math.max(0, cursor - 20) / 160) * 160
  const text = engine.target.slice(pageStart, pageStart + 240).join('')
  const before = engine.target.slice(pageStart, cursor).join('').length
  const expected = engine.target[cursor]
  const hint = keyFor(exercise.language, expected) ?? keyFor(exercise.language,
    [...expected.normalize('NFD').slice(engine.partialUnit.normalize('NFD').length)][0] ?? expected)

  useLayoutEffect(() => {
    const node = passage.current?.firstChild
    if (!node || !CSS.highlights || before >= text.length) return
    const range = new Range()
    range.setStart(node, before)
    range.setEnd(node, Math.min(text.length, before + expected.length))
    CSS.highlights.set('current-key', new Highlight(range))
    const element = passage.current
    if (element) {
      const bounds = element.getBoundingClientRect()
      const current = range.getBoundingClientRect()
      if (current.bottom > bounds.bottom) element.scrollTop += current.bottom - bounds.bottom + 6
      if (current.top < bounds.top) element.scrollTop -= bounds.top - current.top + 6
    }
    return () => { CSS.highlights.delete('current-key') }
  }, [before, expected, text])

  function commit(field: HTMLTextAreaElement) {
    const actual = field.value
    if (actual === engine.inputText) return
    const [start, end] = initialSelection.current
    const edit = changedRange(engine.text, actual, start, end)
    const errors = engine.incorrect
    const at = engine.edit(edit.start, edit.end, edit.text, performance.now())
    const canonical = engine.inputText
    if (canonical !== actual) {
      field.value = canonical
      const caret = engine.typed.slice(0, at).reduce((offset, entry) => offset + entry.value.length, 0) + engine.partialUnit.length
      field.setSelectionRange(caret, caret)
    }
    setPosition(at)
    if (engine.incorrect > errors) {
      const latest = [...engine.mistakes.values()].find(error => error.expected === expected && edit.text.includes(error.entered))
      setLastError(latest ? latest.entered + ' → ' + latest.expected : edit.text + ' → ' + expected)
      if (preferences.sound) {
        const context = new AudioContext()
        const oscillator = context.createOscillator()
        const gain = context.createGain()
        oscillator.frequency.value = 190
        gain.gain.value = 0.08
        oscillator.connect(gain).connect(context.destination)
        oscillator.start()
        oscillator.stop(context.currentTime + 0.08)
        oscillator.onended = () => { void context.close() }
      }
    } else if (edit.text) setLastError('')
    setNotice('')
    bump()
  }

  function change(event: ChangeEvent<HTMLTextAreaElement>) {
    if (composing.current || (event.nativeEvent as InputEvent).isComposing) return
    commit(event.currentTarget)
  }

  function pause() {
    if (engine.paused) {
      engine.resume(performance.now())
      input.current?.focus()
    } else engine.pause(performance.now())
    bump()
  }

  const count = Math.min(engine.typed.length, exercise.repeat ? engine.typed.length + 80 : engine.target.length)
  const progress = exercise.end.kind === 'time' ? 100 * stats.time / (exercise.end.value * 1000)
    : exercise.end.kind === 'characters' ? 100 * count / exercise.end.value
      : exercise.repeat ? undefined : 100 * count / engine.target.length

  return <section className="practice-screen">
    <header className="view-header">
      <div><h1>{t(exercise.title)}</h1><div className="muted">{t(exercise.mode)} · {displayTime(stats.time)}</div></div>
      <div className="button-row"><button onClick={() => { void window.tori.fullscreen() }}>{t('fullscreen')}</button>
        {(exercise.source === 'lesson' || exercise.source === 'passage') && <button onClick={report}>{t('report')}</button>}</div>
    </header>
    <progress aria-label={t('progress')} max={100} value={progress} />
    <div className="practice-sheet">
      <p ref={passage} className="passage" lang={exercise.language} dir={direction(exercise.language)} style={{ fontSize: preferences.textSize }}>{text}</p>
      <label className="field">
        <span>{t('typingInput')}</span>
        <textarea ref={input} className="typing-field" lang={exercise.language} dir={direction(exercise.language)}
          spellCheck={false} autoComplete="off" autoCapitalize="off" readOnly={engine.paused || engine.reason !== null}
          onChange={change}
          onCompositionStart={event => {
            composing.current = true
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
      <div className="practice-feedback">
        <span aria-live="polite">{notice || (engine.paused ? t('pause') : !engine.started ? t('ready') : '')}</span>
        <span className="error-text" dir="auto">{lastError}</span>
      </div>
    </div>
    <div className="controls button-row">
      <button onClick={pause} disabled={!engine.started}>{t(engine.paused ? 'resume' : 'pause')}</button>
      <button onClick={restart}>{t('restart')}</button>
      <button className="primary" onClick={() => { engine.finish(performance.now()); bump() }}>{t('finish')}</button>
      <label className="check"><input type="checkbox" checked={preferences.stats} onChange={event => update({ stats: event.target.checked })} />{t('stats')}</label>
      <label className="check"><input type="checkbox" checked={preferences.guide} onChange={event => update({ guide: event.target.checked })} />{t('guide')}</label>
    </div>
    {preferences.stats && <dl className="metric-grid detail">
      {Object.entries({ correct: stats.correct, incorrect: stats.incorrect, fixed: stats.fixed,
        wpm: displayNumber(stats.wpm), highest: displayNumber(stats.highest), lowest: displayNumber(stats.lowest),
        accuracy: displayNumber(stats.accuracy, '%'), time: displayTime(stats.time) }).map(([key, value]) =>
        <div key={key}><dt>{t(key)}</dt><dd>{value}</dd></div>)}
    </dl>}
    {preferences.guide && <div className="keyboard-wrap">
      <div className="keyboard-caption"><strong>{t('nextKey')}</strong> <bdi>{expected === ' ' ? '␣' : expected === '\n' ? '↵' : expected}</bdi>
        {hint && <span className="muted" dir="ltr">{[hint.modifier, hint.code.replace(/^(Key|Digit)/, ''), hint.finger].filter(Boolean).join(' · ')}</span>}</div>
      <div className="keyboard" dir="ltr" aria-hidden="true">
        {keyRows(exercise.language).map((row, index) => <div key={index}>
          {row.filter(([key]) => key !== 'IntlBackslash').map(([key, layers]) => <kbd key={key} className={physical === key ? 'pressed' : hint?.code === key ? 'needed' : ''}>
            {layers[modifier] || layers[0] || '·'}</kbd>)}</div>)}
        <div><kbd className={hint?.code === 'Space' ? 'needed space' : 'space'}>␣</kbd></div>
      </div>
    </div>}
  </section>
}
