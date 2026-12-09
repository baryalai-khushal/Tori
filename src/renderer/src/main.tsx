import { useEffect, useRef, useState } from 'react'
import { createRoot } from 'react-dom/client'
import { useTranslation } from 'react-i18next'
import '@fontsource/noto-sans/400.css'
import '@fontsource/noto-sans/600.css'
import '@fontsource/noto-sans-arabic/400.css'
import '@fontsource/noto-sans-arabic/600.css'
import './i18n'
import './style.css'

import { defaults, type CustomText, type Desktop, type Preferences, type ProfileData, type Result, type Snapshot } from '../../shared/contracts'
import { course, direction } from '../../shared/course'
import { mastery } from '../../shared/progress'
import { languages, languageNames, passages, type Language } from '../../shared/passages'
import { TypingSession } from '../../shared/typing'
import { drill, fromPassage, targetedDrill, type Exercise } from './drills'
import { IssueReport } from './Modal'
import { Practice } from './Practice'
import { unlockAudio } from './sound'
import { asLesson, Courses, emptyData, Help, Home, Library, PracticeSetup, Progress, Results, Settings, Setup } from './views'

declare global {
  interface Window { tori: Desktop }
}
const navigation = [['home', '\uE80F'], ['courses', '\uE8A5'], ['practice', '\uE765'], ['library', '\uE8F1'], ['progress', '\uE9D2'],
  ['settings', '\uE713'], ['help', '\uE897']] as const
type Page = typeof navigation[number][0] | 'setup' | 'typing' | 'results'
type Run = { id: string; exercise: Exercise; engine: TypingSession; profileId: string | null }
const overlay = (navigator as Navigator & { windowControlsOverlay?: EventTarget & { visible: boolean } }).windowControlsOverlay

function App() {
  const { t, i18n } = useTranslation()
  const [snapshot, setSnapshot] = useState<Snapshot>({ profiles: [], activeId: null })
  const [ready, setReady] = useState(false)
  const [guest, setGuest] = useState<Preferences>(defaults)
  const [setupPreferences, setSetupPreferences] = useState<Preferences>(defaults)
  const [courseUnit, setCourseUnit] = useState<number>()
  const [data, setData] = useState<ProfileData>(emptyData)
  const [guestData, setGuestData] = useState<ProfileData>(emptyData)
  const [page, setPage] = useState<Page>('home')
  const [run, setRun] = useState<Run>()
  const [result, setResult] = useState<Result>()
  const [saved, setSaved] = useState(true)
  const [issue, setIssue] = useState(false)
  const [message, setMessage] = useState('')
  const [captionVisible, setCaptionVisible] = useState(Boolean(overlay?.visible))
  const profile = snapshot.profiles.find(item => item.id === snapshot.activeId)
  const prefs = profile?.preferences ?? guest
  const displayPreferences = page === 'setup' ? setupPreferences : prefs
  const activeData = profile ? data : guestData
  const focus = useRef<HTMLElement>(null)
  const selectedProfile = useRef<string | null>(null)
  selectedProfile.current = snapshot.activeId

  function fail(error: unknown) {
    const value = error instanceof Error ? error.message.replace(/^Error invoking remote method '[^']+': (Error: )?/, '') : t('error')
    setMessage(value)
  }

  useEffect(() => {
    let active = true
    void window.tori.snapshot().then(value => {
      if (!active) return
      setSnapshot(value)
      setPage(value.profiles.length || localStorage.getItem('tori.setup') ? 'home' : 'setup')
      setReady(true)
    }).catch(error => { if (active) { fail(error); setReady(true) } })
    return () => { active = false }
  }, [])

  useEffect(() => {
    const id = snapshot.activeId
    if (!id) return
    let active = true
    void window.tori.data(id).then(value => { if (active) setData(value) }).catch(error => { if (active) fail(error) })
    return () => { active = false }
  }, [snapshot.activeId])

  useEffect(() => {
    document.documentElement.lang = displayPreferences.interface
    document.documentElement.dir = direction(displayPreferences.interface)
    void i18n.changeLanguage(displayPreferences.interface)
  }, [i18n, displayPreferences.interface])

  useEffect(() => {
    if (page !== 'typing') focus.current?.focus({ preventScroll: true })
  }, [page])

  useEffect(() => {
    if (!overlay) return
    const synchronize = () => setCaptionVisible(overlay.visible)
    overlay.addEventListener('geometrychange', synchronize)
    synchronize()
    return () => overlay.removeEventListener('geometrychange', synchronize)
  }, [])

  useEffect(() => {
    if (ready) void window.tori.windowTheme(displayPreferences.theme).catch(fail)
  }, [ready, displayPreferences.theme])

  function go(value: Page) {
    setMessage('')
    setIssue(false)
    focus.current?.scrollTo(0, 0)
    focus.current?.parentElement?.scrollTo(0, 0)
    if (value === 'courses' && (page === 'typing' || page === 'results') && run?.exercise.source === 'lesson' &&
      run.exercise.language === prefs.practice && run.profileId === (profile?.id ?? null)) {
      setCourseUnit(course(prefs.practice).find(lesson => lesson.id === run.exercise.id)?.unit)
    } else if (value === 'courses') setCourseUnit(undefined)
    setPage(value)
  }

  function update(changes: Partial<Preferences>) {
    const updated = { ...prefs, ...changes }
    if (!profile) { setGuest(updated); return }
    setSnapshot(current => ({ ...current, profiles: current.profiles.map(item =>
      item.id === profile.id ? { ...item, preferences: updated } : item) }))
    void window.tori.preferences(profile.id, updated).catch(fail)
  }

  function language(practice: Language) {
    setCourseUnit(undefined)
    update({ practice })
  }

  function select(id: string | null) {
    void window.tori.select(id).then(() => {
      setData(emptyData)
      setSnapshot(previous => ({ ...previous, activeId: id }))
      go('home')
    }).catch(fail)
  }

  function create(name: string) {
    void window.tori.create(name, setupPreferences).then(created => {
      setData(emptyData)
      setSnapshot(previous => ({ profiles: [...previous.profiles, created], activeId: created.id }))
      localStorage.setItem('tori.setup', '1')
      go('home')
    }).catch(fail)
  }

  function start(exercise: Exercise) {
    try {
      if (prefs.sound) unlockAudio()
      const engine = new TypingSession(exercise.text, exercise.mode, exercise.end, exercise.repeat, exercise.correction)
      if (exercise.source === 'lesson' && prefs.resumeLessons[exercise.language] !== exercise.id) {
        update({ resumeLessons: { ...prefs.resumeLessons, [exercise.language]: exercise.id } })
      }
      setRun({ id: crypto.randomUUID(), exercise, engine, profileId: profile?.id ?? null })
      go('typing')
    } catch (error) { fail(error) }
  }

  function saveResult(session: Result) {
    if (!session.profileId) {
      setGuestData(previous => ({ ...previous, results: [session, ...previous.results.filter(item => item.id !== session.id)] }))
      setSaved(true)
      return
    }
    void window.tori.saveResult(session).then(async () => {
      const refreshed = await window.tori.data(session.profileId!)
      if (selectedProfile.current === session.profileId) setData(refreshed)
      setSaved(true)
      setMessage('')
    }).catch(fail)
  }

  function done(session: Result) {
    if (session.source === 'lesson' && mastery(session) && prefs.resumeLessons[session.language] === session.contentId) {
      const resumeLessons = { ...prefs.resumeLessons }
      delete resumeLessons[session.language]
      update({ resumeLessons })
    }
    setResult(session)
    setSaved(false)
    go('results')
    saveResult(session)
  }

  function saveText(text: CustomText) {
    void window.tori.saveText(text).then(() => window.tori.data(text.profileId)).then(refreshed => {
      if (selectedProfile.current === text.profileId) setData(refreshed)
    }).catch(fail)
  }

  function another() {
    if (!run) return
    const { exercise } = run
    if (exercise.material && exercise.material !== 'custom' && exercise.generation) {
      start({ ...drill(exercise.language, exercise.material, exercise.generation.difficulty, exercise.generation.selection,
        exercise.end, exercise.mode, activeData.results), correction: exercise.correction })
    } else if (exercise.source === 'passage') {
      const current = passages.find(passage => passage.id === exercise.id)
      if (!current) { go('library'); return }
      const comparable = passages.filter(passage => passage.language === current.language && passage.difficulty === current.difficulty)
      start({ ...fromPassage(comparable[(comparable.indexOf(current) + 1) % comparable.length], exercise.mode), correction: exercise.correction })
    } else if (exercise.source === 'lesson') {
      const lessons = course(exercise.language)
      const index = lessons.findIndex(lesson => lesson.id === exercise.id)
      start(asLesson(lessons[(index + 1) % lessons.length]))
    } else go('practice')
  }

  const exercise = run?.exercise
  const finishedLesson = exercise?.source === 'lesson' && result && mastery(result)
  const nextLesson = exercise && finishedLesson && course(exercise.language).find((_, index, lessons) =>
    index > 0 && lessons[index - 1].id === exercise.id)
  const nextExercise = exercise?.next ?? (nextLesson ? asLesson(nextLesson) : undefined)
  const placement = result?.contentId === 'placement' ? {
    unit: (result.accuracy ?? 0) < 80 ? 1 : (result.accuracy ?? 0) < 95 ? 2 : (result.wpm ?? 0) < 25 ? 3 : 5,
    open() {
      go('courses')
      setCourseUnit(this.unit)
    }
  } : undefined

  const openSettings = page !== 'setup'
  return <div className="app-shell" data-theme={displayPreferences.theme}>
    {captionVisible && <div className="window-titlebar" dir="ltr" aria-hidden="true">
      <div className="window-drag-area">Tori <span>|</span> <bdi lang="ps-AF">توري</bdi></div>
    </div>}
    <aside>
      <div className="brand" dir="ltr"><strong>Tori</strong><span aria-hidden="true">|</span><bdi lang="ps-AF">توري</bdi></div>
      {openSettings && <nav aria-label={t('navigation')}>{navigation.map(([key, icon]) => {
        const active = key === page || key === 'practice' && ['typing', 'results'].includes(page)
        return <button key={key} className={active ? 'active' : ''} aria-current={active ? 'page' : undefined} onClick={() => go(key)}>
          <span className="nav-icon" aria-hidden="true">{icon}</span>{t(key)}
        </button>
      })}</nav>}
    </aside>
    <main ref={focus} tabIndex={-1}>
      {openSettings && page === 'home' && <header className="topbar">
        <label>{t('profile')}<select value={profile?.id ?? ''} onChange={event => select(event.target.value || null)}>
          <option value="">{t('guest')}</option>{snapshot.profiles.map(item => <option dir="auto" key={item.id} value={item.id}>{item.name}</option>)}
        </select></label>
        <label>{t('interface')}<select value={prefs.interface} onChange={event => update({ interface: event.target.value as Language })}>
          {languages.map(value => <option key={value} lang={value} value={value}>{languageNames[value]}</option>)}
        </select></label>
        <label>{t('language')}<select value={prefs.practice} onChange={event => language(event.target.value as Language)}>
          {languages.map(value => <option key={value} lang={value} value={value}>{languageNames[value]}</option>)}
        </select></label>
      </header>}
      <div className="content">
        {message && <div className="banner" role="status"><span>{message}</span><button aria-label={t('close')} onClick={() => setMessage('')}>×</button></div>}
        {!ready && <p role="status">{t('loading')}</p>}
        {ready && <>
          {page === 'setup' && <Setup prefs={setupPreferences} change={changes => setSetupPreferences(value => ({ ...value, ...changes }))}
            create={create} guest={() => { setGuest(setupPreferences); localStorage.setItem('tori.setup', '1'); select(null) }} />}
          {page === 'home' && <Home prefs={prefs} data={activeData} start={start} quick={() => start(drill(prefs.practice, 'words',
            'beginner', '', { kind: 'time', value: 60 }, 'scored', activeData.results))}
            targeted={() => start(targetedDrill(prefs.practice, activeData.results))} />}
          {page === 'courses' && <Courses language={prefs.practice} change={language} results={activeData.results} start={start}
            resumeId={prefs.resumeLessons[prefs.practice]} initialUnit={courseUnit} />}
          {page === 'practice' && <PracticeSetup language={prefs.practice} change={language} results={activeData.results} start={start} />}
          {page === 'typing' && run && <Practice key={run.id} exercise={run.exercise} engine={run.engine} preferences={prefs}
            profileId={run.profileId} update={update} done={done} restart={() => start(run.exercise)} report={() => {
              run.engine.pause(performance.now()); setIssue(true)
            }} />}
          {page === 'typing' && run && issue && <IssueReport exercise={run.exercise} close={() => setIssue(false)} />}
          {page === 'results' && run && result && <Results result={result} first={() => start(run.exercise)} another={another}
            saved={saved} save={() => saveResult(result)} startReview={start} name={profile?.name ?? ''}
            next={nextExercise ? () => start(nextExercise) : undefined} nextLabel={run.exercise.nextLabel}
            checkpoint={Boolean(run.exercise.checkpoint)} placement={placement} />}
          {page === 'library' && <Library key={prefs.practice} language={prefs.practice} change={language} profile={profile} data={activeData}
            start={start} save={saveText} importText={() => window.tori.importText().catch(error => { fail(error); return null })}
            favorites={prefs.favorites} toggleFavorite={id => update({ favorites: prefs.favorites.includes(id) ? prefs.favorites.filter(value => value !== id) : [...prefs.favorites, id] })} />}
          {page === 'progress' && <Progress language={prefs.practice} change={language} data={activeData} />}
          {page === 'settings' && <Settings prefs={prefs} profile={profile} profiles={snapshot.profiles} update={update}
            select={select} newProfile={() => {
              setSetupPreferences({ ...defaults, interface: prefs.interface, practice: prefs.practice })
              go('setup')
            }} remove={() => {
              if (!profile) return
              const id = profile.id
              void window.tori.deleteProfile(id).then(() => {
                setData(emptyData)
                setSnapshot(previous => ({ profiles: previous.profiles.filter(item => item.id !== id), activeId: null }))
              }).catch(fail)
            }} backup={() => { void window.tori.backup().then(operation => { if (operation.status === 'saved') setMessage(t('saved')) }).catch(fail) }}
            restore={() => { void window.tori.restore().then(async operation => {
              if (operation.status !== 'saved') return
              const restored = await window.tori.snapshot()
              setData(restored.activeId ? await window.tori.data(restored.activeId) : emptyData)
              setSnapshot(restored)
              setMessage(t('saved'))
            }).catch(fail) }} />}
          {page === 'help' && <Help />}
        </>}
      </div>
    </main>
  </div>
}

createRoot(document.getElementById('root')!).render(<App />)
