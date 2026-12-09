import { useEffect, useId, useRef, useState, type ReactNode } from 'react'
import { useTranslation } from 'react-i18next'
import { languageNames, direction } from '../../shared/passages'
import type { Result } from '../../shared/contracts'
import { displayNumber, displayTime, type Exercise } from './drills'

export function Modal({ title, close, children }: { title: string; close(): void; children: ReactNode }) {
  const { t } = useTranslation()
  const ref = useRef<HTMLDialogElement>(null)
  const id = useId()
  useEffect(() => {
    const dialog = ref.current
    const invoker = document.activeElement
    dialog?.showModal()
    return () => {
      dialog?.close()
      if (invoker instanceof HTMLElement && invoker.isConnected) invoker.focus({ preventScroll: true })
    }
  }, [])
  return <dialog ref={ref} aria-labelledby={id} onCancel={event => { event.preventDefault(); close() }}>
    <div className="view-header"><h2 id={id}>{title}</h2><button onClick={close} type="button" aria-label={t('close')}>×</button></div>
    {children}
  </dialog>
}

export function IssueReport({ exercise, close }: { exercise: Exercise; close(): void }) {
  const { t } = useTranslation()
  const [selection, setSelection] = useState('')
  const [status, setStatus] = useState('')
  return <Modal title={t('report')} close={close}>
    <dl className="report-meta"><div><dt>{t('contentId')}</dt><dd><bdi>{exercise.id}</bdi></dd></div>
      <div><dt>{t('language')}</dt><dd><bdi lang={exercise.language}>{languageNames[exercise.language]}</bdi></dd></div></dl>
    <label className="field"><span>{t('selectExcerpt')}</span>
      <textarea dir={direction(exercise.language)} lang={exercise.language} readOnly value={exercise.text}
        onSelect={event => {
          const field = event.currentTarget
          setSelection(field.value.slice(field.selectionStart, field.selectionEnd))
          setStatus('')
        }} />
    </label>
    <button className="primary" disabled={!selection.length} onClick={() => {
      const payload = `${t('contentId')}: ${exercise.id}\n${t('language')}: ${languageNames[exercise.language]} (${exercise.language})\n${t('selection')}: ${selection}`
      void window.tori.copy(payload).then(() => setStatus(t('copied')), () => setStatus(t('error')))
    }}>{t('copy')}</button>
    <p role="status">{status}</p>
  </Modal>
}

function cardValues(result: Result) {
  return [['language', languageNames[result.language]], ['time', displayTime(result.time)],
    ['speed', displayNumber(result.wpm)], ['accuracy', displayNumber(result.accuracy, '%')], ['date', result.date]]
}

export async function createCardImage(result: Result, name: string, translate: (key: string) => string, rtl: boolean) {
  await document.fonts.load('400 34px "Noto Sans Arabic"', ['پښتو دری', name, ...cardValues(result).map(([key]) => translate(key))].join(' '))
  await document.fonts.load('600 34px "Noto Sans Arabic"', 'توري پښتو دری ' + name)
  await document.fonts.load('600 34px "Noto Sans"', 'Tori ' + name)
  const canvas = document.createElement('canvas')
  canvas.width = 1200
  canvas.height = 700
  const context = canvas.getContext('2d')
  if (!context) throw new Error('Image rendering is unavailable.')
  const theme = getComputedStyle(document.querySelector('.app-shell')!)
  const color = (role: string) => theme.getPropertyValue('--' + role).trim()
  context.fillStyle = color('surface')
  context.fillRect(0, 0, 1200, 700)
  context.fillStyle = color('text')
  context.font = '600 58px "Noto Sans", "Noto Sans Arabic"'
  context.fillText('Tori | توري', 68, 146, 1064)
  context.strokeStyle = color('boundary')
  context.beginPath()
  context.moveTo(68, 180)
  context.lineTo(1132, 180)
  context.stroke()
  for (const [[label, value], index] of cardValues(result).map((pair, index) => [pair, index] as const)) {
    const y = 245 + 66 * index
    context.fillStyle = color('muted')
    context.textAlign = rtl ? 'right' : 'left'
    context.direction = rtl ? 'rtl' : 'ltr'
    context.font = '400 31px "Noto Sans", "Noto Sans Arabic"'
    context.fillText(translate(label), rtl ? 1132 : 68, y, 480)
    context.fillStyle = color('text')
    context.textAlign = rtl ? 'left' : 'right'
    context.direction = label === 'language' ? direction(result.language) : 'ltr'
    context.font = '600 37px "Noto Sans", "Noto Sans Arabic"'
    context.fillText(value, rtl ? 68 : 1132, y, 480)
  }
  if (name) {
    context.textAlign = rtl ? 'right' : 'left'
    context.direction = /\p{Script=Arabic}/u.test(name) ? 'rtl' : 'ltr'
    context.fillStyle = color('text')
    context.font = '600 34px "Noto Sans", "Noto Sans Arabic"'
    context.fillText(name, rtl ? 1132 : 68, 625, 1064)
  }
  const blob = await new Promise<Blob>((resolve, reject) => canvas.toBlob(value => value ? resolve(value) : reject(new Error('PNG encoding failed.')), 'image/png'))
  return new Uint8Array(await blob.arrayBuffer())
}

export function ResultCard({ result, name, close }: { result: Result; name: string; close(): void }) {
  const { t, i18n } = useTranslation()
  const [show, setShow] = useState(false)
  const [status, setStatus] = useState('')
  const [busy, setBusy] = useState(false)
  async function save() {
    setBusy(true)
    setStatus('')
    try {
      const png = await createCardImage(result, show ? name : '', t, i18n.language !== 'en-US')
      if ((await window.tori.exportCard(png)).status === 'saved') setStatus(t('saved'))
    } catch (error) { setStatus(error instanceof Error ? error.message : t('error')) }
    finally { setBusy(false) }
  }
  return <Modal title={t('card')} close={close}>
    <div className="result-card">
      <strong dir="ltr">Tori | <bdi lang="ps-AF">توري</bdi></strong>
      <dl>{cardValues(result).map(([label, value]) => <div key={label}><dt>{t(label)}</dt><dd><bdi>{value}</bdi></dd></div>)}</dl>
      {show && name && <bdi>{name}</bdi>}
    </div>
    <div className="button-row">
      {name && <label className="check"><input type="checkbox" checked={show} onChange={event => setShow(event.target.checked)} />{t('showName')}</label>}
      <button className="primary" onClick={() => { void save() }} disabled={busy}>{t('export')}</button>
    </div>
    <p role="status">{status}</p>
  </Modal>
}
