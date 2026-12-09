import { useMemo, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { calibration, course, direction, keyFor, layoutNames, longestWords, rowKeys, unitKeys } from '../../shared/course'
import { languageNames, languages, passages, type Difficulty, type Language } from '../../shared/passages'
import { localDate, type CustomText, type Preferences, type Profile, type ProfileData, type Result } from '../../shared/contracts'
import { bests, mastery, milestonesFor } from '../../shared/progress'
import type { Correction, End, Mode } from '../../shared/typing'
import { correctionLabels, displayNumber, displayTime, drill, frequentMistakes, fromPassage, materials, targetedDrill, type Exercise, type Material } from './drills'
import { IssueReport, Modal, ResultCard } from './Modal'
import { cueKeys, playCue, silenceCue } from './sound'
import { version } from '../../../package.json'

export const emptyData: ProfileData = { results: [], texts: [], milestones: [] }
const difficulties = ['beginner', 'intermediate', 'advanced'] as const
const rowLabel = { top: 'top', home: 'homeRow', bottom: 'bottom' }

export function View({ title, actions, children }: { title: string; actions?: ReactNode; children: ReactNode }) {
  return <section><header className="view-header"><h1>{title}</h1>{actions}</header>{children}</section>
}

export function LanguageSelect({ value, change, label }: { value: Language; change(language: Language): void; label?: string }) {
  const { t } = useTranslation()
  return <label className="field"><span>{label ?? t('language')}</span><select aria-label={label ?? t('language')} value={value} onChange={event => change(event.target.value as Language)}>
    {languages.map(language => <option key={language} value={language} lang={language}>{languageNames[language]}</option>)}
  </select></label>
}

function LayoutSelect({ prefs, change }: { prefs: Preferences; change(update: Partial<Preferences>): void }) {
  const { t } = useTranslation()
  return <label className="field"><span>{t('guideLayout')}</span><select aria-label={t('guideLayout')} value={prefs.layout}
    onChange={event => change({ layout: event.target.value as Preferences['layout'] })}>
    <option value="auto">{t('layoutAuto')}</option>
    {languages.map(language => <option key={language} value={language}>{layoutNames[language]}</option>)}
  </select></label>
}

function SoundControls({ prefs, update, setup = false }: { prefs: Preferences; update(changes: Partial<Preferences>): void; setup?: boolean }) {
  const { t } = useTranslation()
  return <fieldset className="panel sound-controls"><legend>{t('soundControls')}</legend>
    <label className="check"><input type="checkbox" checked={prefs.sound} onChange={event => {
      if (!event.target.checked) silenceCue()
      update({ sound: event.target.checked })
    }} />{t('soundEnabled')}</label>
    {!setup && <>
      <label className="field"><span>{t('soundVolume')}</span><input type="range" min="0" max="100" value={prefs.soundVolume}
        onChange={event => update({ soundVolume: Number(event.target.value) })} /></label>
      <div className="cue-controls">{cueKeys.map(key => <div key={key} className="button-row">
        <label className="check"><input type="checkbox" checked={prefs[key]} onChange={event => update({ [key]: event.target.checked })} />{t(key)}</label>
        <button type="button" disabled={!prefs.sound || prefs.soundVolume === 0} onClick={() => playCue(key, prefs, true)}>{t('previewCue', { cue: t(key) })}</button>
      </div>)}</div></>}
  </fieldset>
}

export function Setup({ prefs, change, create, guest }: { prefs: Preferences; change(update: Partial<Preferences>): void; create(name: string): void; guest(): void }) {
  const { t } = useTranslation()
  const [name, setName] = useState('')
  const [sample, setSample] = useState('')
  const [calibrate, setCalibrate] = useState(false)
  const selectedLayout = prefs.layout === 'auto' ? prefs.practice : prefs.layout
  const target = calibration(selectedLayout)
  return <View title={t('welcome')}><div className="setup panel">
    <LanguageSelect value={prefs.interface} change={value => change({ interface: value })} label={t('interface')} />
    <LanguageSelect value={prefs.practice} change={value => { change({ practice: value }); setSample('') }} />
    <LayoutSelect prefs={prefs} change={changes => { change(changes); setSample('') }} />
    <div><strong>{t('layout')}</strong> <bdi>{layoutNames[selectedLayout]}</bdi></div>
    <button onClick={() => setCalibrate(value => !value)} aria-expanded={calibrate}>{t('calibrate')}</button>
    {calibrate && <div><p className="muted">{t('calibrateHint')}</p><p className="calibration-text" dir={direction(selectedLayout)}>{target}</p>
      <label className="field"><span>{t('typingInput')}</span><input autoComplete="off" dir={direction(selectedLayout)}
        value={sample} onChange={event => setSample(event.target.value)} /></label>
      <p role="status">{sample === target ? t('matched') : sample && !target.startsWith(sample) ? t('mismatch') : ''}</p></div>}
    <SoundControls prefs={prefs} update={change} setup />
    <form className="field" onSubmit={event => { event.preventDefault(); if (name.trim()) create(name) }}>
      <label className="field"><span>{t('name')}</span><input maxLength={60} value={name} onChange={event => setName(event.target.value)} /></label>
      <div className="button-row"><button className="primary" disabled={!name.trim()}>{t('create')}</button>
        <button type="button" onClick={guest}>{t('continueGuest')}</button></div>
    </form>
  </div></View>
}

export function asLesson(lesson: ReturnType<typeof course>[number]): Exercise {
  return { ...lesson, title: lesson.stage, source: 'lesson', mode: 'guided', correction: lesson.checkpoint ? 'word' : 'correct',
    end: { kind: 'passage' }, repeat: false }
}

export function Home({ prefs, data, start, quick, targeted }: { prefs: Preferences; data: ProfileData; start(exercise: Exercise): void; quick(): void; targeted(): void }) {
  const { t } = useTranslation()
  const language = prefs.practice
  const sessions = data.results.filter(result => result.language === language)
  const lessons = course(language)
  const completed = new Set(sessions.filter(mastery).map(result => result.contentId))
  const resume = lessons.find(lesson => lesson.id === prefs.resumeLessons[language])
  const next = resume ?? lessons.find(lesson => !completed.has(lesson.id)) ?? lessons[0]
  const today = sessions.filter(result => result.date === localDate()).reduce((total, result) => total + result.time, 0)
  const review = () => {
    const exercise = frequentMistakes(sessions, language).length ? drill(language, 'difficult', 'beginner', '', { kind: 'characters', value: 25 }, 'guided', sessions)
      : asLesson(lessons.find(lesson => lesson.id === [...completed].at(-1)) ?? lessons[0])
    start({ ...exercise, next: asLesson(next) })
  }
  return <View title={t('home')}>
    <div className="panel home-lesson">
      <p className="muted"><bdi lang={language}>{languageNames[language]}</bdi> · {t(unitKeys[next.unit - 1])}</p>
      <h2>{t(next.stage)}</h2>
      <p>{t(next.objective)}</p>
      <button className="primary" onClick={() => start(asLesson(next))}>{t(resume || completed.size ? 'continueLesson' : 'firstLesson')}</button>
    </div>
    <div className="action-grid">
      <button className="action-card" onClick={quick}>{t('quick')}<span>60 {t('seconds').toLowerCase()}</span></button>
      <button className="action-card" onClick={targeted}>{t('mistakes')}<span>{t(frequentMistakes(sessions, language).length ? 'reviewRecent' : 'starterReason')}</span></button>
      {sessions.length > 0 && <button className="action-card" onClick={review}>{t('review')}<span><bdi>{displayTime(today)} / {prefs.dailyMinutes}:00</bdi></span></button>}
    </div>
    {sessions.length > 0 && <><h2>{t('recent')}</h2><History results={sessions.slice(0, 5)} /></>}
  </View>
}

export function Courses({ language, change, results, start, initialUnit, resumeId }: { language: Language; change(language: Language): void;
  results: Result[]; start(exercise: Exercise): void; initialUnit?: number; resumeId?: string }) {
  const { t } = useTranslation()
  const [chosen, choose] = useState<number | undefined>(initialUnit)
  const completed = new Set(results.filter(mastery).map(result => result.contentId))
  const lessons = course(language)
  const next = lessons.find(lesson => lesson.id === resumeId) ?? lessons.find(lesson => !completed.has(lesson.id)) ?? lessons[0]
  const unit = chosen ?? next.unit
  const items = lessons.filter(lesson => lesson.unit === unit)
  const done = items.filter(lesson => !lesson.checkpoint && completed.has(lesson.id)).length
  const placement = passages.find(passage => passage.language === language && passage.difficulty === 'beginner')!
  return <View title={t('courses')} actions={<LanguageSelect value={language} change={value => { choose(undefined); change(value) }} />}>
    <div className="button-row"><button className="primary" onClick={() => start(asLesson(next))}>{t('continue')}</button>
      <button onClick={() => start({ ...fromPassage(placement, 'scored'), id: 'placement', source: 'drill', title: 'placement', correction: 'keep' })}>{t('placement')}</button></div>
    <p className="muted">{t('placementHelp')}</p>
    <div className="course-outline"><nav className="course-units" aria-label={t('units')}>{unitKeys.map((key, index) => <button key={key}
      aria-pressed={unit === index + 1} onClick={() => choose(index + 1)}><bdi>{index + 1}</bdi> · {t(key)}
      {next.unit === index + 1 && <span className="current-unit" aria-label={t('currentLesson')}>●</span>}</button>)}</nav>
    <section><h2>{t(unitKeys[unit - 1])}</h2>
    <p>{t('unitProgress', { done, all: items.filter(item => !item.checkpoint).length })}</p>
    <div className="list">{items.map((lesson, index) => <article className="panel list-item" key={lesson.id}>
      <div><h2>{lesson.checkpoint ? t('checkpoint') + ' ' + lesson.checkpoint : t('lesson') + ' ' + (index + 1)}</h2>
        <p className="lesson-objective">{t(lesson.stage)} · {t(lesson.objective)}</p>
        <p className="muted">{lesson.newKeys.length > 0 && <>{t('introduced')} <bdi>{lesson.newKeys.filter(key => key.trim()).slice(0, 20).join(' · ')}</bdi> · </>}
          {lesson.reviewKeys.length > 0 && <>{t('reviewed')} <bdi>{lesson.reviewKeys.slice(0, 12).join(' · ')}</bdi> · </>}
          {t('accuracy')} ≥ {lesson.accuracy}% {lesson.maxSeconds && <> · {t('timeGoal')} ≤ {lesson.maxSeconds} {t('seconds')}</>}
          </p>
        <p className={lesson.id === next.id ? 'lesson-current' : completed.has(lesson.id) ? 'lesson-complete' : 'muted'}>
          {t(lesson.id === next.id ? 'currentLesson' : completed.has(lesson.id) ? 'completed' : 'availableLesson')}</p>
      </div>
      <button onClick={() => start(asLesson(lesson))}>{t('start')}</button>
    </article>)}</div></section></div>
  </View>
}

export function PracticeSetup({ language, change, results, start }: { language: Language; change(language: Language): void; results: Result[]; start(exercise: Exercise): void }) {
  const { t } = useTranslation()
  const [material, setMaterial] = useState<Material>('paragraphs')
  const [difficulty, setDifficulty] = useState<Difficulty>('beginner')
  const [kind, setKind] = useState<End['kind']>('passage')
  const [value, setValue] = useState(60)
  const [mode, setMode] = useState<Mode>('free')
  const [correction, setCorrection] = useState<Correction>('keep')
  const [selection, setSelection] = useState('')
  function submit(event: FormEvent) {
    event.preventDefault()
    const end = kind === 'passage' || kind === 'unlimited' ? { kind } as End : { kind, value }
    const exercise = drill(language, material, difficulty, selection, end, mode, results)
    if (exercise.text.trim()) start({ ...exercise, correction })
  }
  return <View title={t('practice')}><form onSubmit={submit} className="panel form-grid">
    <LanguageSelect value={language} change={change} />
    <label className="field"><span>{t('material')}</span><select value={material} onChange={event => {
      const next = event.target.value as Material
      setMaterial(next)
      setSelection(next === 'row' ? 'home' : next === 'hand' ? 'left' : next === 'finger' ? 'left index' : '')
    }}>{materials.map(option => <option key={option} value={option}>{t(option)}</option>)}</select></label>
    <label className="field"><span>{t('difficulty')}</span><select value={difficulty} onChange={event => setDifficulty(event.target.value as Difficulty)}>
      {difficulties.map(option => <option key={option} value={option}>{t(option)}</option>)}</select></label>
    <label className="field"><span>{t('mode')}</span><select value={mode} onChange={event => {
      const value = event.target.value as Mode
      setMode(value)
      setCorrection(value === 'free' ? 'keep' : value === 'scored' ? 'word' : 'correct')
    }}>
      {(['guided', 'free', 'scored'] as const).map(option => <option key={option} value={option}>{t(option)}</option>)}</select></label>
    <label className="field"><span>{t('correctionPolicy')}</span><select value={correction} onChange={event => setCorrection(event.target.value as Correction)}>
      {Object.entries(correctionLabels).map(([value, label]) => <option key={value} value={value}>{t(label)}</option>)}
    </select><small>{t(correctionLabels[correction] + 'Help')}</small></label>
    <label className="field"><span>{t('condition')}</span><select value={kind} onChange={event => {
      const next = event.target.value as End['kind']
      setKind(next)
      setValue(next === 'time' ? 60 : next === 'words' ? 25 : 100)
    }}>{(['passage', 'unlimited', 'time', 'words', 'characters'] as const).map(option => <option value={option} key={option}>{t(option)}</option>)}</select></label>
    {kind !== 'passage' && kind !== 'unlimited' && <label className="field"><span>{t(kind === 'time' ? 'seconds' : kind)}</span>
      <input required type="number" min={1} max={3600} list={kind === 'time' ? 'time-presets' : undefined}
        value={value || ''} onChange={event => setValue(Number(event.target.value))} />
      {kind === 'time' && <datalist id="time-presets"><option value="30" /><option value="60" /><option value="120" /></datalist>}
    </label>}
    {(material === 'single' || material === 'selected') && <label className="field"><span>{t(material)}</span><input maxLength={100} value={selection} onChange={event => setSelection(event.target.value)} /></label>}
    {(material === 'row' || material === 'hand' || material === 'finger') && <label className="field"><span>{t(material)}</span><select value={selection} onChange={event => setSelection(event.target.value)}>
      {(material === 'row' ? rowKeys : material === 'hand' ? ['left', 'right'] : ['left little', 'left ring', 'left middle', 'left index', 'right index', 'right middle', 'right ring', 'right little']).map(item =>
        <option key={item} value={item}>{material === 'row' ? t(rowLabel[item as keyof typeof rowLabel]) : item}</option>)}</select></label>}
    {material === 'custom' && <label className="field wide"><span>{t('custom')}</span><textarea required maxLength={60_000} dir={direction(language)} value={selection} onChange={event => setSelection(event.target.value)} /></label>}
    <div className="wide"><button className="primary" disabled={material === 'custom' && !selection.trim()}>{t('start')}</button></div>
  </form></View>
}

export function Library({ language, change, data, profile, start, save, importText, favorites, toggleFavorite }: {
  language: Language; change(language: Language): void; data: ProfileData; profile: Profile | undefined;
  start(exercise: Exercise): void; save(text: CustomText): void; importText(): Promise<{ title: string; text: string } | null>;
  favorites: string[]; toggleFavorite(id: string): void
}) {
  const { t } = useTranslation()
  const [query, setQuery] = useState('')
  const search = useRef<HTMLInputElement>(null)
  const [filter, setFilter] = useState('all')
  const [title, setTitle] = useState('')
  const [text, setText] = useState('')
  const [preview, setPreview] = useState<Exercise>()
  const [report, setReport] = useState<Exercise>()
  const selected = [...passages.filter(item => item.language === language).map(item => ({ ...fromPassage(item), difficulty: item.difficulty })),
    ...data.texts.filter(item => item.language === language).map(item => ({ ...item, source: 'custom' as const, mode: 'free' as const,
      repeat: false, end: { kind: 'passage' as const }, difficulty: 'custom' }))]
  const shown = selected.filter(item => (filter === 'all' || filter === 'favorites' && favorites.includes(item.id) || item.difficulty === filter) &&
    (item.title + ' ' + item.text).toLocaleLowerCase().includes(query.toLocaleLowerCase()))
  const hard = frequentMistakes(data.results, language).slice(0, 5).map(([letter]) => letter)
  const notebook = hard.length ? longestWords(selected.map(item => item.text).join(' ')).filter(word => hard.some(letter => word.includes(letter))).slice(0, 20) : []
  return <View title={t('library')} actions={<LanguageSelect value={language} change={change} />}>
    <div className="button-row">
      <label className="field"><span>{t('search')}</span><input ref={search} value={query} onChange={event => setQuery(event.target.value)} /></label>
      <label className="field"><span>{t('difficulty')}</span><select value={filter} onChange={event => setFilter(event.target.value)}>
        {['all', ...difficulties, 'favorites', 'custom'].map(item => <option key={item} value={item}>{t(item)}</option>)}</select></label>
    </div>
    <details className="panel"><summary>{t('custom')}</summary>
      <form className="form-grid" onSubmit={event => {
        event.preventDefault()
        if (!text.trim() || !title.trim()) return
        if (!profile) { start({ source: 'custom', id: crypto.randomUUID(), language, title, text, mode: 'free', end: { kind: 'passage' }, repeat: false }); return }
        save({ id: crypto.randomUUID(), profileId: profile.id, language, title, text, favorite: false })
        setTitle(''); setText('')
      }}>
        <label className="field"><span>{t('title')}</span><input value={title} onChange={event => setTitle(event.target.value)} required maxLength={100} /></label>
        <div><button type="button" onClick={() => { void importText().then(value => { if (value) { setTitle(value.title); setText(value.text) } }) }}>{t('import')}</button></div>
        <label className="field wide"><span>{t('text')}</span><textarea required maxLength={60_000} value={text} onChange={event => setText(event.target.value)} /></label>
        <div><button className="primary">{t(profile ? 'saveText' : 'start')}</button></div>
      </form>
    </details>
    {notebook.length > 0 && <details className="panel"><summary>{t('notebook')}</summary><p dir={direction(language)}>{notebook.join(' · ')}</p></details>}
    {preview && <article className="panel preview" lang={language}>
      <h2 dir="auto">{preview.title}</h2><p dir={direction(language)}>{preview.text}</p><div className="button-row">
        <button className="primary" onClick={() => start(preview)}>{t('start')}</button>
        {preview.source === 'passage' && <><button onClick={() => start({ ...preview, mode: 'scored' })}>{t('scored')}</button>
          <button onClick={() => setReport(preview)}>{t('report')}</button></>}
        <button onClick={() => setPreview(undefined)}>{t('close')}</button>
      </div></article>}
    <div className="list">{shown.map(item => <article key={item.id} className="panel list-item">
      <div><h2 dir="auto">{item.title}</h2><span className="muted">{t(item.difficulty)}</span></div>
      <div className="button-row"><button onClick={() => setPreview(item)}>{t('text')}</button><button onClick={() => start(item)}>{t('start')}</button>
        <button aria-pressed={favorites.includes(item.id)} onClick={() => toggleFavorite(item.id)}>{t('favorite')}</button></div>
    </article>)}</div>
    {!shown.length && <div className="panel"><p>{t('noTexts')}</p>
      <button onClick={() => { setQuery(''); setFilter('all'); search.current?.focus() }}>{t('clearFilters')}</button></div>}
    {report && <IssueReport exercise={report} close={() => setReport(undefined)} />}
  </View>
}

export function History({ results }: { results: Result[] }) {
  const { t } = useTranslation()
  if (!results.length) return <p className="panel muted">{t('noSessions')}</p>
  return <div className="table-wrap"><table><thead><tr>{['date', 'mode', 'time', 'speed', 'accuracy'].map(key => <th key={key}>{t(key)}</th>)}</tr></thead>
    <tbody>{results.map(result => <tr key={result.id}><td><bdi>{result.date}</bdi></td><td>{t(result.mode)}</td><td><bdi>{displayTime(result.time)}</bdi></td>
      <td><bdi>{displayNumber(result.wpm)}</bdi></td><td><bdi>{displayNumber(result.accuracy, '%')}</bdi></td></tr>)}</tbody></table></div>
}

export function Progress({ language, change, data }: { language: Language; change(language: Language): void; data: ProfileData }) {
  const { t } = useTranslation()
  const results = data.results.filter(result => result.language === language)
  const milestones = milestonesFor(results, language)
  const best = bests(results)
  const trends = results.filter(result => result.wpm !== null).slice(0, 8).reverse()
  const ceiling = Math.max(1, ...trends.map(result => result.wpm ?? 0))
  const strikes = frequentMistakes(results, language)
  return <View title={t('progress')} actions={<LanguageSelect value={language} change={change} />}>
    <h2>{t('milestones')}</h2>
    <dl className="metric-grid milestone-grid">{[...rowKeys.map(row => ({ id: 'row-' + row, label: t(rowLabel[row]) })),
      { id: 'accuracy-three', label: '95% · 3 ' + t('passage').toLowerCase() }].map(item => {
      const earned = data.milestones.find(value => value.id === item.id && value.language === language)
      return <div key={item.id}><dt>{item.label}</dt><dd>{earned ? t('earned') + ' · ' + earned.date : milestones.earned.includes(item.id) ? t('earned') :
        item.id === 'accuracy-three' ? Math.min(3, milestones.passages) + ' / 3' : t('pending')}</dd></div>
    })}</dl>
    <h2>{t('trend')}</h2>
    {trends.length > 1 ? <ol className="trend" aria-label={t('trend')}>{trends.map(result => <li key={result.id}>
      <bdi>{displayNumber(result.wpm)} WPM</bdi><div aria-hidden="true" style={{ height: (result.wpm ?? 0) / ceiling * 70 + '%' }} />
      <bdi>{result.date}</bdi>
    </li>)}</ol> : <p className="muted">{t('trendNeedsTwo')}</p>}
    <h2>{t('heatmap')}</h2>
    {strikes.length ? <div className="heatmap">{strikes.slice(0, 40).map(([key, count]) => <span key={key}
      style={{ '--heat': Math.max(0.15, count / strikes[0][1]) } as React.CSSProperties}><bdi>{key === ' ' ? '␣' : key}</bdi> {count}</span>)}</div>
      : <p className="muted">{t('noMistakes')}</p>}
    <h2>{t('bests')}</h2>{best.length ? <History results={best} /> : <p className="muted">{t('noscore')}</p>}
    <h2>{t('history')}</h2><History results={results} />
  </View>
}

export function Results({ result, first, another, name, saved, save, startReview, next, nextLabel, checkpoint, placement }: {
  result: Result; first(): void; another(): void; name: string; saved: boolean; save(): void; startReview(exercise: Exercise): void; next?: () => void;
  nextLabel?: string; checkpoint?: boolean; placement?: { unit: number; open(): void }
}) {
  const { t } = useTranslation()
  const [card, setCard] = useState(false)
  const mistakes = [...result.mistakes].sort((a, b) => b.count - a.count)
  const review = useMemo(() => targetedDrill(result.language, [result]), [result])
  const advice = review.advice
  const reviewKey = advice?.key === 'mistakeReason' ? String(advice.values.expected)
    : advice?.key === 'slowReason' ? String(advice.values.key) : undefined
  const entered = advice?.key === 'mistakeReason' ? String(advice.values.entered) : ''
  const openReview = () => startReview(review)
  const recommendation = placement ? { action: () => placement.open(), label: 'courses' }
    : reviewKey ? { action: openReview, label: 'mistakes' }
      : next ? { action: next, label: nextLabel ?? 'continue' }
        : result.source === 'custom' ? { action: first, label: 'replay' }
          : { action: another, label: 'another' }
  return <View title={t('results')} actions={<p className="muted"><bdi lang={result.language}>{languageNames[result.language]}</bdi> · {t(result.mode)} · <bdi>{result.date}</bdi></p>}>
    <dl className="metric-grid results-grid">
      {Object.entries({ speed: displayNumber(result.wpm), accuracy: displayNumber(result.accuracy, '%') }).map(([key, value]) =>
        <div key={key}><dt>{t(key)}</dt><dd><bdi>{value}</bdi></dd></div>)}
    </dl>
    {!saved && <button onClick={save}>{t('saveResult')}</button>}
    {checkpoint && <p role="status">{t(mastery(result) ? 'checkpointPassed' : 'checkpointReview')}</p>}
    <section className="panel next-action">
      <h2>{t('nextStep')}</h2>
      <p className="muted"><bdi lang={result.language}>{languageNames[result.language]}</bdi> · {t(placement || next || reviewKey ? 'guided' : result.mode)}</p>
      {placement && <p>{t('placementResult', { unit: t(unitKeys[placement.unit - 1]) })}</p>}
      {reviewKey && !placement && <p>{t('reviewCharacter')} <bdi lang={result.language}>{reviewKey}</bdi>
        {entered.trim() && keyFor(result.language, entered) && <> · <bdi lang={result.language}>{entered}</bdi></>}</p>}
      <button className="primary" onClick={recommendation.action}>{t(recommendation.label)}</button>
    </section>
    <div className="button-row">
      {next && recommendation.action !== next && <button onClick={next}>{t(nextLabel ?? 'continue')}</button>}
      {recommendation.label !== 'replay' && <button onClick={first}>{t('replay')}</button>}
      {recommendation.label !== 'another' && <button onClick={another}>{t('another')}</button>}
      {recommendation.label !== 'mistakes' && <button onClick={openReview}>{t('mistakes')}</button>}
      <button onClick={() => setCard(true)}>{t('card')}</button>
    </div>
    <dl className="metric-grid detail">
      {Object.entries({ cpm: displayNumber(result.cpm), time: displayTime(result.time), fixed: result.fixed, remaining: result.remaining }).map(([key, value]) =>
        <div key={key}><dt>{t(key)}</dt><dd><bdi>{value}</bdi></dd></div>)}
    </dl>
    {result.mistakes.length > 0 && <div className="panel"><h2>{t('heatmap')}</h2><div className="heatmap">
      {mistakes.slice(0, 12).map(item => <span
        key={JSON.stringify([item.expected, item.entered, item.word])}><bdi>{item.entered} → {item.expected}</bdi> × {item.count}</span>)}
    </div></div>}
    {card && <ResultCard result={result} name={name} close={() => setCard(false)} />}
  </View>
}

export function Settings({ prefs, profile, profiles, update, select, newProfile, remove, backup, restore }: {
  prefs: Preferences; profile?: Profile; profiles: Profile[]; update(preferences: Partial<Preferences>): void;
  select(id: string | null): void; newProfile(): void; remove(): void; backup(): void; restore(): void
}) {
  const { t } = useTranslation()
  const [deleting, setDeleting] = useState(false)
  const preview = { 'en-US': 'The quick brown fox jumps over the lazy dog.', 'ps-AF': 'ښه ورځ! پښتو توري: ښ، ږ، ړ، ڼ، ټ، ډ، ځ', 'fa-AF': 'من کتاب دارم. هر روز به مکتب می‌روم.' }[prefs.practice]
  return <View title={t('settings')}><div className="settings-groups"><fieldset className="panel form-grid">
    <legend>{t('languageKeyboard')}</legend>
    <LanguageSelect value={prefs.interface} label={t('interface')} change={value => update({ interface: value })} />
    <LanguageSelect value={prefs.practice} change={value => update({ practice: value })} />
    <LayoutSelect prefs={prefs} change={update} />
    <label className="check"><input type="checkbox" checked={prefs.guide} onChange={event => update({ guide: event.target.checked })} />{t('guide')}</label>
  </fieldset><fieldset className="panel form-grid">
    <legend>{t('readingAppearance')}</legend>
    <label className="field"><span>{t('appearance')}</span><select value={prefs.theme} onChange={event => update({ theme: event.target.value as Preferences['theme'] })}>
      {['light', 'dark', 'contrast', 'system'].map(option => <option key={option} value={option}>{t(option)}</option>)}</select></label>
    <label className="field"><span>{t('size')} · {prefs.textSize}</span><input type="range" min="20" max="44" value={prefs.textSize}
      onChange={event => update({ textSize: Number(event.target.value) })} /></label>
    <label className="field"><span>{t('daily')}</span><input type="number" min="1" max="120" value={prefs.dailyMinutes}
      onChange={event => { if (event.target.validity.valid && event.target.value) update({ dailyMinutes: Number(event.target.value) }) }} /></label>
    <label className="check"><input type="checkbox" checked={prefs.stats} onChange={event => update({ stats: event.target.checked })} />{t('stats')}</label>
    <div className="wide"><strong>{t('readingPreview')}</strong><p className="passage reading-preview" style={{ fontSize: prefs.textSize }}
      lang={prefs.practice} dir={direction(prefs.practice)}>{preview}</p></div>
  </fieldset><SoundControls prefs={prefs} update={update} /><fieldset className="panel form-grid">
    <legend>{t('profilesData')}</legend>
    <label className="field"><span>{t('profile')}</span><select value={profile?.id ?? ''} onChange={event => select(event.target.value || null)}>
      <option value="">{t('guest')}</option>{profiles.map(item => <option key={item.id} value={item.id} dir="auto">{item.name}</option>)}</select></label>
    <div className="button-row"><button onClick={newProfile}>{t('create')}</button>
      {profile && <button onClick={() => setDeleting(true)}>{t('delete')}</button>}</div>
    <p className="wide muted">{t('backupRestoreHelp')}</p>
    <div className="button-row wide"><button onClick={backup}>{t('backup')}</button><button onClick={restore}>{t('restore')}</button></div>
  </fieldset></div>{deleting && <Modal title={t('delete')} close={() => setDeleting(false)}>
    <p>{t('confirmDelete')} {profile && <bdi>{profile.name}</bdi>}</p><p>{t('deleteHelp')}</p>
    <div className="button-row"><button onClick={() => setDeleting(false)}>{t('close')}</button>
      <button className="danger-action" onClick={() => { setDeleting(false); remove() }}>{t('delete')}</button></div>
  </Modal>}</View>
}

export function Help() {
  const { t } = useTranslation()
  return <View title={t('help')}>
    <article className="panel"><h2>{t('layout')}</h2><p>{t('calibrateHint')}</p>
      <ul>{languages.map(language => <li key={language}>{languageNames[language]} · {layoutNames[language]}</li>)}</ul></article>
    <article className="panel"><h2>{t('stats')}</h2><p>{t('scoringHelp')}</p><p>{t('timingHelp11')}</p><p>{t('unicodeHelp')}</p><p>{t('compare')}</p></article>
    <article className="panel"><h2>{t('licenses')}</h2><p>Tori {version} · Infinya</p>
      <p>Electron · React · i18next · better-sqlite3 · Zod</p><p>Noto Sans · Noto Sans Arabic · SIL Open Font License 1.1</p></article>
  </View>
}
