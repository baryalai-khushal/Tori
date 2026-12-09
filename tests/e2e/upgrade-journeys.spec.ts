import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { course } from '../../src/shared/course'
import { languages } from '../../src/shared/passages'
import { units } from '../../src/shared/typing'

function desktopOptions(directory: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    name !== 'ELECTRON_RUN_AS_NODE' && name !== 'CHROME_CRASHPAD_PIPE_NAME'))
  return { args: process.env.TORI_PACKAGED_EXE ? [] : [resolve('out/main/index.js')],
    executablePath: process.env.TORI_PACKAGED_EXE ?? process.env.TORI_ELECTRON_EXE, env: { ...env, TORI_DATA_DIRECTORY: directory } }
}

async function profile(page: Page, language: string) {
  await page.context().setOffline(true)
  await page.getByLabel('Profile name').fill('Tori 1.1 verification')
  await page.getByLabel('Practice language').selectOption(language)
  await page.getByRole('button', { name: 'Create profile' }).click()
  await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
}

async function scaleFixture(app: ElectronApplication) {
  return app.evaluate(({ BrowserWindow, screen }) => {
    const window = BrowserWindow.getAllWindows()[0]
    const scaleFactor = screen.getDisplayMatching(window.getBounds()).scaleFactor
    window.setContentSize(Math.floor(1366 / scaleFactor), Math.floor(768 / scaleFactor))
    return scaleFactor
  })
}

async function custom(page: Page, prompt: string, mode = 'guided', correction?: string) {
  await page.getByRole('button', { name: 'Practice', exact: true }).click()
  await page.getByLabel('Material').selectOption('custom')
  await page.getByLabel('Feedback').selectOption(mode)
  if (correction) await page.getByLabel('Correction policy').selectOption(correction)
  await page.getByRole('textbox', { name: 'Custom text' }).fill(prompt)
  await page.getByRole('button', { name: 'Start', exact: true }).click()
  const editor = page.getByRole('textbox', { name: 'Type the passage here' })
  await expect(editor).toBeFocused()
  return editor
}

async function marks(page: Page, count: number) {
  await expect(page.locator('.passage')).toHaveAttribute('data-error-count', String(count))
  if (count) {
    await expect(page.locator('.entered-text')).toBeVisible()
    await expect.poll(() => page.evaluate(() => CSS.highlights.get('input-wrong')?.size ?? 0)).toBeGreaterThan(0)
    await expect.poll(() => page.evaluate(() => CSS.highlights.get('target-word')?.size ?? 0)).toBeGreaterThan(0)
  }
}

test('English visible mistake, one native Backspace, word gate and scored editing', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const app = await _electron.launch(desktopOptions(directory))
  try {
    const page = await app.firstWindow()
    const scale = await scaleFixture(app)
    expect(scale).toBeGreaterThanOrEqual(1)
    await profile(page, 'en-US')
    const field = await custom(page, 'cat dog')
    await page.getByRole('checkbox', { name: 'Detailed statistics' }).check()
    await field.focus()
    await page.keyboard.insertText('cax')
    await expect(field).toHaveValue('cax')
    await marks(page, 1)
    await expect(page.getByRole('status')).toContainText('Entered character x')
    await page.screenshot({ path: info.outputPath('english-error.png') })
    await field.press('Backspace')
    await expect(field).toHaveValue('ca')
    await marks(page, 0)
    await page.keyboard.insertText('t')
    await expect(field).toHaveValue('cat')
    await page.screenshot({ path: info.outputPath('english-repaired.png') })
    await page.keyboard.insertText(' dog')
    await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
    await expect(page.getByText('87.5%')).toBeVisible()
    const scored = await custom(page, 'cat dog', 'scored', 'word')
    await expect(page.getByText('Correct before next word', { exact: true })).toBeVisible()
    await page.keyboard.insertText('cat dox')
    await marks(page, 1)
    await page.keyboard.insertText(' ')
    await expect(scored).toHaveValue('cat dox')
    await page.getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(scored).toBeVisible()
    await scored.press('Backspace')
    await page.keyboard.insertText('g')
    await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
    await expect(page.getByText('87.5%')).toBeVisible()
    await page.getByRole('button', { name: 'Progress', exact: true }).click()
    await expect(page.locator('tbody tr').filter({ hasText: 'Scored test' })).toHaveCount(1)
  } finally { await app.close() }
})

test('Pashto keeps the joined wrong word visible and offers substitution review', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const app = await _electron.launch(desktopOptions(directory))
  try {
    const page = await app.firstWindow()
    await scaleFixture(app)
    await profile(page, 'ps-AF')
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByLabel('Appearance').selectOption('dark')
    const field = await custom(page, 'ښه ورځ')
    await expect(field).toHaveAttribute('dir', 'rtl')
    await page.keyboard.insertText('ش')
    await marks(page, 1)
    await expect(field).toHaveValue('ش')
    await expect(page.locator('.passage')).toHaveText('ښه ورځ')
    await expect(page.locator('.passage').locator('span')).toHaveCount(0)
    await page.screenshot({ path: info.outputPath('pashto-error-dark.png') })
    await field.press('Backspace')
    await expect(field).toHaveValue('')
    await page.keyboard.insertText('ښ')
    await marks(page, 0)
    await page.screenshot({ path: info.outputPath('pashto-repaired-dark.png') })
    await page.keyboard.insertText('ه ورځ')
    await page.getByRole('button', { name: 'Practice my mistakes' }).click()
    await expect(page.getByText(/You typed ش .+ target was ښ/)).toBeVisible()
    await expect(page.locator('.passage')).toContainText('ښه')
    for (const unit of units(await page.locator('.passage').innerText())) await page.keyboard.insertText(unit)
    await page.getByRole('button', { name: 'Try a fresh example' }).click()
    await expect(page.getByRole('heading', { name: 'Try a fresh example' })).toBeVisible()
  } finally { await app.close() }
})

test('Dari free correction, half-space and editing across words and repeats', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const app = await _electron.launch(desktopOptions(directory))
  try {
    const page = await app.firstWindow()
    await scaleFixture(app)
    await profile(page, 'fa-AF')
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByLabel('Appearance').selectOption('contrast')
    const field = await custom(page, 'من کتاب دارم', 'free')
    await page.keyboard.insertText('من کباب')
    await marks(page, 1)
    await expect(page.locator('.entered-text')).toContainText('کباب')
    await page.screenshot({ path: info.outputPath('dari-error-contrast.png') })
    for (let index = 0; index < 3; index++) await page.keyboard.down('Backspace')
    await page.keyboard.up('Backspace')
    await expect(field).toHaveValue('من ک')
    await page.keyboard.insertText('تاب')
    await marks(page, 0)
    await page.screenshot({ path: info.outputPath('dari-repaired-contrast.png') })
    await page.keyboard.insertText(' دارم')
    await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
    await expect(page.getByText('93.3%')).toBeVisible()

    const half = await custom(page, 'می‌روم خانه', 'free')
    await page.keyboard.insertText('می‌')
    await half.press('Backspace')
    await expect(half).toHaveValue('م')
    await page.keyboard.insertText('ی‌روم خانه')
    await expect(page.getByText('100.0%')).toBeVisible()

    const extra = await custom(page, 'cat dog sun', 'free')
    await page.keyboard.insertText('caat dog ')
    await marks(page, 1)
    await expect(page.locator('.keyboard-caption')).toContainText('s')
    await extra.press('Backspace')
    await extra.press('Backspace')
    await expect(extra).toHaveValue('caat do')
    await extra.evaluate(element => (element as HTMLTextAreaElement).setSelectionRange(0, 7))
    await page.keyboard.insertText('ct dog ')
    await expect(extra).toHaveValue('ct dog ')
    await expect(page.locator('.passage')).toHaveAttribute('data-error-count', '1')
    await expect(page.locator('.keyboard-caption')).toContainText('s')
  } finally { await app.close() }
})

test('sound previews reach a real Web Audio analyser, error suppresses click and mute persists', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const options = desktopOptions(directory)
  const app = await _electron.launch(options)
  try {
    const page = await app.firstWindow()
    await profile(page, 'en-US')
    await page.evaluate(() => {
      const captured = { starts: 0, nonSilent: 0 }
      Object.defineProperty(window, '__toriAudioProbe', { value: captured })
      const start = OscillatorNode.prototype.start
      OscillatorNode.prototype.start = function (when) { captured.starts++; return start.call(this, when) }
      const connect = AudioNode.prototype.connect as (destination: AudioNode, output?: number, input?: number) => AudioNode
      AudioNode.prototype.connect = function (this: AudioNode, destination: AudioNode, output?: number, input?: number) {
        if (destination instanceof AudioDestinationNode) {
          const analyser = this.context.createAnalyser()
          // Retain a short cue across the coarser timer ticks on Windows CI.
          analyser.fftSize = 4096
          connect.call(this, analyser)
          const samples = new Float32Array(analyser.fftSize)
          const tick = window.setInterval(() => {
            analyser.getFloatTimeDomainData(samples)
            if (samples.some(sample => Math.abs(sample) > 0.00002)) {
              captured.nonSilent++
              window.clearInterval(tick)
              this.disconnect(analyser)
            }
          }, 10)
          window.setTimeout(() => window.clearInterval(tick), 800)
        }
        return connect.call(this, destination, output, input)
      } as typeof AudioNode.prototype.connect
    })
    const audio = () => page.evaluate(() => (window as unknown as { __toriAudioProbe: { starts: number; nonSilent: number } }).__toriAudioProbe)
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('checkbox', { name: 'Sound on' })).toBeChecked()
    const volume = page.getByRole('slider', { name: 'Sound volume' })
    await volume.press('Home')
    for (let index = 0; index < 8; index++) await volume.press('ArrowRight')
    const volumeValue = await volume.inputValue()
    expect(Number(volumeValue)).toBeGreaterThan(0)
    await page.getByRole('checkbox', { name: 'Key click' }).check()
    for (const [index, cue] of ['Key click', 'Error cue', 'Lesson completion cue'].entries()) {
      await page.getByRole('button', { name: 'Preview ' + cue }).click()
      await expect.poll(async () => (await audio()).nonSilent).toBeGreaterThan(index)
    }
    const field = await custom(page, 'cat dog', 'free')
    const priorSound = await audio()
    await page.keyboard.insertText('x')
    await expect.poll(async () => (await audio()).starts).toBe(priorSound.starts + 1)
    await expect.poll(async () => (await audio()).nonSilent).toBeGreaterThan(priorSound.nonSilent)
    const prior = (await audio()).starts
    await page.keyboard.insertText('yz')
    expect((await audio()).starts - prior).toBeLessThanOrEqual(1)
    await page.getByRole('button', { name: 'Mute practice sounds' }).click()
    await field.focus()
    const muted = await audio()
    await page.keyboard.insertText('z')
    await expect(field).toHaveValue('xyzz')
    expect(await audio()).toEqual(muted)
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('checkbox', { name: 'Sound on' })).not.toBeChecked()
  } finally { await app.close() }
  const restarted = await _electron.launch(options)
  try {
    const page = await restarted.firstWindow()
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('checkbox', { name: 'Sound on' })).not.toBeChecked()
    await expect(page.getByRole('checkbox', { name: 'Key click' })).toBeChecked()
    await expect(page.getByRole('slider', { name: 'Sound volume' })).not.toHaveValue('30')
  } finally { await restarted.close() }
})

test('six units in every language, placement, checkpoint, and Continue after restart', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const options = desktopOptions(directory)
  const app = await _electron.launch(options)
  try {
    const page = await app.firstWindow()
    await profile(page, 'en-US')
    await page.getByRole('button', { name: 'Courses' }).click()
    for (const language of languages) {
      await page.getByLabel('Practice language').selectOption(language)
      for (let unit = 1; unit <= 6; unit++) {
        await page.getByRole('button', { name: new RegExp('^' + unit + ' ·') }).click()
        expect(await page.getByRole('article').count()).toBeGreaterThanOrEqual(11)
        await expect(page.getByRole('heading', { name: 'Checkpoint ' + unit, exact: true })).toBeVisible()
      }
    }
    await page.getByLabel('Practice language').selectOption('en-US')
    await page.getByRole('button', { name: 'Placement exercise' }).click()
    await expect(page.getByRole('heading', { name: 'Placement exercise' })).toBeVisible()
    await page.getByRole('button', { name: 'Finish', exact: true }).click()
    await expect(page.getByText(/Suggested starting unit/)).toBeVisible()
    await page.getByRole('main').getByRole('button', { name: 'Courses', exact: true }).click()
    const first = course('en-US')[0]
    await page.getByRole('article').first().getByRole('button', { name: 'Start' }).click()
    await page.keyboard.insertText(first.text)
    await page.getByRole('button', { name: 'Courses', exact: true }).click()
    const checkpoint = course('en-US').find(lesson => lesson.checkpoint === 1)!
    await page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Checkpoint 1', exact: true }) }).getByRole('button', { name: 'Start' }).click()
    await page.keyboard.insertText(checkpoint.text)
    await expect(page.getByText(/Checkpoint passed/)).toBeVisible()
  } finally { await app.close() }
  const restarted = await _electron.launch(options)
  try {
    const page = await restarted.firstWindow()
    await page.getByRole('button', { name: 'Courses', exact: true }).click()
    const first = page.getByRole('article').first()
    await expect(first).toContainText('Completed')
    await expect(page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Checkpoint 1', exact: true }) })).toContainText('Completed')
    await page.getByRole('button', { name: 'Continue learning' }).click()
    await expect(page.locator('.passage')).toHaveText(course('en-US')[1].text)
  } finally { await restarted.close() }
})

async function tabTo(page: Page, label: string, tag = 'BUTTON') {
  for (let attempt = 0; attempt < 35; attempt++) {
    const focused = await page.evaluate(() => ({
      tag: document.activeElement?.tagName,
      label: document.activeElement?.getAttribute('aria-label') ?? document.activeElement?.textContent
    }))
    if (focused.tag === tag && focused.label?.trim().includes(label)) return
    await page.keyboard.press('Tab')
  }
  throw new Error('Tab could not reach ' + label)
}

test('keyboard journeys, independent languages, exact lesson resume and dialog focus', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const options = desktopOptions(directory)
  const app = await _electron.launch(options)
  try {
    const page = await app.firstWindow()
    await scaleFixture(app)
    await profile(page, 'ps-AF')
    await tabTo(page, 'Start first lesson')
    await page.keyboard.press('Enter')
    const input = page.getByRole('textbox', { name: 'Type the passage here' })
    await expect(input).toBeFocused()
    await expect(page.locator('.keyboard kbd.needed')).toHaveCount(1)
    await expect(page.locator('.keyboard-caption')).toContainText(course('ps-AF')[0].text[0])
    await page.keyboard.insertText('X')
    await marks(page, 1)
    await page.keyboard.press('Backspace')
    await marks(page, 0)
    await expect(input).toBeFocused()
    await page.keyboard.insertText(course('ps-AF')[0].text)
    await tabTo(page, 'Practice my mistakes')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('heading', { name: 'Difficult words' })).toBeVisible()
    await tabTo(page, 'Home')
    await page.keyboard.press('Enter')
    const languages = page.getByRole('combobox', { name: 'Practice language' })
    await languages.focus()
    await page.keyboard.press('Home')
    await page.keyboard.press('Enter')
    await expect(languages).toHaveValue('en-US')
    await tabTo(page, 'Quick test')
    await page.keyboard.press('Enter')
    await expect(input).toBeFocused()
    await expect(page.locator('.live-status')).toContainText('1:00')
    await expect(page.getByText('Start typing to begin the timer.')).toBeVisible()
    await page.keyboard.insertText('a')
    await tabTo(page, 'Pause')
    await page.keyboard.press('Enter')
    await expect(input).toHaveAttribute('readonly', '')
    await page.screenshot({ path: info.outputPath('en-US-paused.png') })
    await page.keyboard.press('Enter')
    await expect(input).toBeFocused()
    await tabTo(page, 'Focus mode')
    await page.keyboard.press('Enter')
    await expect(page.locator('.keyboard')).toHaveCount(0)
    await expect(page.getByRole('checkbox', { name: 'Detailed statistics' })).toHaveCount(0)
    await page.keyboard.press('Enter')
    await expect(page.locator('.keyboard')).toBeVisible()
    await tabTo(page, 'Courses')
    await page.keyboard.press('Enter')
    await page.getByLabel('Practice language').focus()
    await page.keyboard.press('End')
    await page.keyboard.press('Enter')
    await expect(page.getByLabel('Practice language')).toHaveValue('fa-AF')
    await tabTo(page, '4 ·')
    await page.keyboard.press('Enter')
    await tabTo(page, 'Start')
    await page.keyboard.press('Enter')
    await expect(page.locator('.passage')).toHaveText(course('fa-AF').find(lesson => lesson.unit === 4)!.text.slice(0, 240))
  } finally { await app.close() }
  const reopened = await _electron.launch(options)
  try {
    const page = await reopened.firstWindow()
    await tabTo(page, 'Continue lesson')
    await page.keyboard.press('Enter')
    await expect(page.locator('.passage')).toHaveText(course('fa-AF').find(lesson => lesson.unit === 4)!.text.slice(0, 240))
    await tabTo(page, 'Courses')
    await page.keyboard.press('Enter')
    await expect(page.getByRole('button', { name: /^4 ·/ })).toHaveAttribute('aria-pressed', 'true')
    await expect(page.getByText('Current lesson', { exact: true })).toBeVisible()
    await tabTo(page, 'Settings')
    await page.keyboard.press('Enter')
    await tabTo(page, 'Delete selected profile')
    const remove = page.getByRole('button', { name: 'Delete selected profile' })
    await page.keyboard.press('Enter')
    await expect(page.getByRole('dialog').getByRole('button', { name: 'Close' }).first()).toBeFocused()
    await page.screenshot({ path: info.outputPath('settings-dialog.png') })
    await page.keyboard.press('Escape')
    await expect(remove).toBeFocused()
  } finally { await reopened.close() }
})

test('visual evidence, offline font loading, contrast, zoom and forced colors', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  test.setTimeout(90_000)
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const app = await _electron.launch(desktopOptions(directory))
  const dimensions = () => app.evaluate(({ BrowserWindow, screen }) => {
    const window = BrowserWindow.getAllWindows()[0]
    const display = screen.getDisplayMatching(window.getBounds())
    return {
      scale: display.scaleFactor, display: display.size, client: window.getContentSize(), zoom: window.webContents.getZoomFactor(),
      availableScales: screen.getAllDisplays().map(item => item.scaleFactor)
    }
  })
  try {
    const page = await app.firstWindow()
    await scaleFixture(app)
    const laptop = await dimensions()
    await profile(page, 'ps-AF')
    const capture = async (name: string) => {
      await page.evaluate(() => document.fonts.ready.then(() => undefined))
      await page.screenshot({ path: info.outputPath(name + '.png') })
    }
    const settings = async (label = 'Settings') => page.getByRole('button', { name: label, exact: true }).click()
    const theme = async (name: string, navigation = 'Settings', label = 'Appearance') => {
      await settings(navigation)
      await page.getByLabel(label).selectOption(name)
    }
    await theme('light')
    await capture('ps-AF-settings')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await capture('ps-AF-home')
    await page.getByRole('button', { name: 'Courses', exact: true }).click()
    await capture('ps-AF-courses')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await page.getByRole('button', { name: 'Start first lesson' }).click()
    await capture('ps-AF-active')
    await page.keyboard.insertText('ښ')
    await capture('ps-AF-error')
    await page.keyboard.press('Backspace')
    await page.keyboard.insertText(course('ps-AF')[0].text)
    await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
    await capture('ps-AF-results')
    await page.getByRole('button', { name: 'Home', exact: true }).click()
    await capture('ps-AF-populated-home')
    const colors: Record<string, unknown> = {}
    for (const appearance of ['light', 'dark']) {
      await theme(appearance)
      colors[appearance] = await page.evaluate(() => {
        const probe = document.createElement('span')
        document.querySelector('.app-shell')!.append(probe)
        const luminance = (role: string) => {
          probe.style.color = 'var(--' + role + ')'
          return getComputedStyle(probe).color.match(/\d+/g)!.slice(0, 3).map(channel => {
            const level = Number(channel) / 255
            return level <= 0.04045 ? level / 12.92 : ((level + 0.055) / 1.055) ** 2.4
          }).reduce((sum, level, index) => sum + level * [0.2126, 0.7152, 0.0722][index], 0)
        }
        const pairs = [['text', 'surface'], ['muted', 'canvas'], ['muted', 'surface'], ['on-action', 'action'],
          ['action', 'selected'], ['error', 'word-error'], ['success', 'surface'], ['boundary', 'surface'], ['boundary', 'canvas'], ['action', 'canvas']]
        const ratios = Object.fromEntries(pairs.map(([foreground, background]) => {
          const values = [foreground, background].map(luminance).sort((a, b) => a - b)
          return [foreground + '/' + background, (values[1] + 0.05) / (values[0] + 0.05)]
        }))
        probe.remove()
        return ratios
      })
      for (const [pair, ratio] of Object.entries(colors[appearance] as Record<string, number>)) expect(ratio, pair).toBeGreaterThanOrEqual(pair.startsWith('boundary') ? 3 : 4.5)
      const field = await custom(page, 'ښه ورځ')
      await capture('ps-AF-' + appearance + '-en-ui')
      await page.keyboard.insertText('ش')
      await marks(page, 1)
      await capture('ps-AF-' + appearance + '-error')
      await field.press('Backspace')
      await page.keyboard.insertText('ښ')
      await marks(page, 0)
      await capture('ps-AF-' + appearance + '-repaired')
      if (appearance === 'dark') await expect(page.locator('.live-status > div:last-child dd')).not.toHaveText('—')
      await page.keyboard.insertText('ه ورځ')
      await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
      if (appearance === 'dark') {
        const output = info.outputPath('ps-AF-anonymous-card.png')
        await app.evaluate(({ dialog }, path) => { dialog.showSaveDialog = async () => ({ canceled: false, filePath: path }) }, output)
        await page.getByRole('button', { name: 'Result card' }).click()
        await expect(page.getByRole('checkbox', { name: 'Show name' })).not.toBeChecked()
        await capture('ps-AF-card-dialog')
        await page.getByRole('button', { name: 'Export PNG' }).click()
        await expect(page.getByRole('status').getByText('Saved')).toBeVisible()
        await page.keyboard.press('Escape')
      }
      await settings()
      await page.getByLabel('Practice language').selectOption('fa-AF')
      await custom(page, 'من کتاب دارم. هر روز می‌روم. (PDF 2026-12-09)')
      await capture('fa-AF-' + appearance + '-mixed-en-ui')
      await page.keyboard.insertText('من کباب')
      await capture('fa-AF-' + appearance + '-error')
      await settings()
      await page.getByLabel('Practice language').selectOption('en-US')
      await custom(page, 'Read the page, then write one clear sentence.')
      await capture('en-US-' + appearance)
      await settings()
      await page.getByLabel('Practice language').selectOption('ps-AF')
    }
    await theme('dark')
    await page.getByLabel('Interface language').selectOption('ps-AF')
    await expect(page.locator('html')).toHaveAttribute('dir', 'rtl')
    await capture('ps-AF-localized-settings')
    await page.getByRole('button', { name: 'کور', exact: true }).click()
    await capture('ps-AF-localized-home')
    await page.getByRole('button', { name: 'کورسونه', exact: true }).click()
    await capture('ps-AF-localized-courses')
    await page.getByRole('article').first().getByRole('button').click()
    await expect(page.locator('.keyboard')).toHaveAttribute('dir', 'ltr')
    await capture('ps-AF-localized-active')
    await theme('light', 'امستنې', 'بڼه')
    await page.getByRole('button', { name: 'کورسونه', exact: true }).click()
    await page.getByRole('article').first().getByRole('button').click()
    await capture('ps-AF-localized-active-light')
    await theme('dark', 'امستنې', 'بڼه')
    await page.getByLabel('د تمرین ژبه', { exact: true }).selectOption('fa-AF')
    await page.getByLabel('د مخ ژبه', { exact: true }).selectOption('fa-AF')
    await expect(page.locator('html')).toHaveAttribute('lang', 'fa-AF')
    await capture('fa-AF-localized-settings')
    await page.getByRole('button', { name: 'درس‌ها', exact: true }).click()
    await capture('fa-AF-localized-courses')
    await page.getByRole('article').first().getByRole('button').click()
    await expect(page.locator('.passage')).toHaveAttribute('dir', 'rtl')
    await capture('fa-AF-localized-active')
    await theme('light', 'تنظیمات', 'ظاهر')
    await page.getByRole('button', { name: 'درس‌ها', exact: true }).click()
    await page.getByRole('article').first().getByRole('button').click()
    await capture('fa-AF-localized-active-light')
    await theme('dark', 'تنظیمات', 'ظاهر')
    await page.getByLabel('زبان تمرین', { exact: true }).selectOption('en-US')
    await page.getByRole('button', { name: 'درس‌ها', exact: true }).click()
    await page.getByRole('article').first().getByRole('button').click()
    await expect(page.locator('.passage')).toHaveAttribute('dir', 'ltr')
    await capture('en-US-fa-ui')
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].setContentSize(1472, 850))
    const large = await dimensions()
    await capture('en-US-fa-ui-large')
    await scaleFixture(app)
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].webContents.setZoomFactor(2))
    const zoom = await dimensions()
    await page.emulateMedia({ forcedColors: 'active', reducedMotion: 'reduce' })
    await expect.poll(() => page.evaluate(() => matchMedia('(forced-colors: active)').matches && matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true)
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true)
    await expect.poll(() => page.evaluate(() => innerWidth)).toBeLessThanOrEqual(Math.ceil(zoom.client[0] / zoom.zoom) + 1)
    const forced = await app.evaluate(async ({ BrowserWindow }) => Array.from((await BrowserWindow.getAllWindows()[0].capturePage()).toPNG()))
    await writeFile(info.outputPath('en-US-fa-ui-forced-colors-zoom-200.png'), Uint8Array.from(forced))
    await page.locator('.typing-field').focus()
    await page.locator('.typing-field').evaluate(field => field.scrollIntoView({ block: 'center' }))
    await expect.poll(() => page.locator('.typing-field').evaluate(field => {
      const bounds = field.getBoundingClientRect()
      return bounds.top >= 0 && bounds.bottom <= innerHeight
    })).toBe(true)
    await page.evaluate(() => new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve))))
    const zoomedPractice = await app.evaluate(async ({ BrowserWindow }) => Array.from((await BrowserWindow.getAllWindows()[0].capturePage()).toPNG()))
    await writeFile(info.outputPath('en-US-fa-ui-forced-colors-zoom-200-typing.png'), Uint8Array.from(zoomedPractice))
    await expect.poll(() => page.evaluate(async () => (await document.fonts.load('400 30px "Noto Sans Arabic"', 'ښ ږ ړ ڼ ټ ډ ځ می‌روم')).length)).toBeGreaterThan(0)
    await writeFile(info.outputPath('display-and-contrast.json'), JSON.stringify({ laptop, large, zoom, colors }, null, 2))
  } finally { await app.close() }
})
