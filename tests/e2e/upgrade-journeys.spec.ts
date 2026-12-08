import { test, expect, _electron, type ElectronApplication, type Page } from '@playwright/test'
import { mkdir } from 'node:fs/promises'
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
          analyser.fftSize = 128
          connect.call(this, analyser)
          const samples = new Float32Array(128)
          const tick = window.setInterval(() => {
            analyser.getFloatTimeDomainData(samples)
            if (samples.some(sample => Math.abs(sample) > 0.00002)) {
              captured.nonSilent++
              window.clearInterval(tick)
              this.disconnect(analyser)
            }
          }, 3)
          window.setTimeout(() => window.clearInterval(tick), 260)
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
