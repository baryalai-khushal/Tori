import { test, expect, _electron } from '@playwright/test'
import { mkdir, readFile, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'
import { course } from '../../src/shared/course'
import { units } from '../../src/shared/typing'

function desktopOptions(directory: string) {
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    name !== 'ELECTRON_RUN_AS_NODE' && name !== 'CHROME_CRASHPAD_PIPE_NAME'))
  return { args: process.env.TORI_PACKAGED_EXE ? [] : [resolve('out/main/index.js')],
    executablePath: process.env.TORI_PACKAGED_EXE ?? process.env.TORI_ELECTRON_EXE,
    env: { ...env, TORI_DATA_DIRECTORY: directory } }
}

test('offline profile, corrected input, result card, issue report, and persisted progress', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const options = desktopOptions(directory)
  const app = await _electron.launch(options)
  try {
    const page = await app.firstWindow()
    await page.context().setOffline(true)
    await page.getByLabel('Profile name').fill('Tori Verification')
    await page.getByRole('button', { name: 'Create profile' }).click()
    await expect(page.getByRole('heading', { name: 'Home', exact: true })).toBeVisible()
    await page.screenshot({ path: info.outputPath('home.png') })
    await page.getByRole('button', { name: 'Start first lesson' }).click()
    const field = page.getByRole('textbox', { name: 'Type the passage here' })
    await expect(field).toBeFocused()
    await page.keyboard.insertText('!')
    await page.getByRole('checkbox', { name: 'Detailed statistics' }).check()
    await expect(page.getByText('Highest WPM')).toBeVisible()
    await field.focus()
    await expect(field).toHaveValue('!')
    await field.press('Backspace')
    const lesson = course('en-US')[0]
    for (const unit of units(lesson.text)) await page.keyboard.insertText(unit)
    await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
    await expect(page.getByRole('button', { name: 'Practice my mistakes' })).toBeVisible()
    const output = info.outputPath('card.png')
    await app.evaluate(async ({ dialog }, path) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: path })
    }, output)
    await page.getByRole('button', { name: 'Result card' }).click()
    await expect(page.getByRole('checkbox', { name: 'Show name' })).not.toBeChecked()
    await page.getByRole('button', { name: 'Export PNG' }).click()
    await expect(page.getByRole('status').getByText('Saved')).toBeVisible()
    expect((await readFile(output)).subarray(0, 8)).toEqual(Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]))
    await page.screenshot({ path: info.outputPath('results.png') })
    await page.getByRole('dialog').press('Escape')
    await page.getByRole('button', { name: 'Practice my mistakes' }).click()
    await expect(page.getByRole('heading', { name: 'Difficult words' })).toBeVisible()
    await page.getByRole('button', { name: 'Text library' }).click()
    await page.getByRole('button', { name: 'Text', exact: true }).first().click()
    await page.getByRole('button', { name: 'Report a text issue' }).click()
    const source = page.getByRole('dialog').getByRole('textbox')
    await source.focus()
    await source.press('Control+a')
    await page.getByRole('button', { name: 'Copy details' }).click()
    await expect(page.getByText('Copied', { exact: true })).toBeVisible()
    const clipboard = await app.evaluate(({ clipboard }) => clipboard.readText())
    expect(clipboard).toContain('en-US-P01')
    expect(clipboard).toContain('I return the book')
  } finally { await app.close() }

  const restarted = await _electron.launch(options)
  try {
    const page = await restarted.firstWindow()
    await expect(page.getByLabel('Local profile').locator('option:checked')).toHaveText('Tori Verification')
    await page.getByRole('button', { name: 'Courses' }).click()
    const firstLesson = page.getByRole('article').filter({ has: page.getByRole('heading', { name: /^Lesson 1\b/ }) })
    await expect(firstLesson).toContainText('Completed')
    await page.getByRole('button', { name: 'Settings' }).click()
    await expect(page.getByRole('checkbox', { name: 'Detailed statistics' })).toBeChecked()
  } finally { await restarted.close() }
})

test('RTL composition and malformed UTF-8 import recovery', async ({ browserName }, info) => {
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const app = await _electron.launch(desktopOptions(directory))
  try {
    const page = await app.firstWindow()
    await page.getByLabel('Profile name').fill('RTL Check')
    await page.getByLabel('Practice language').selectOption('ps-AF')
    await page.getByRole('button', { name: 'Create profile' }).click()
    await page.getByRole('button', { name: 'Start first lesson' }).click()
    const field = page.getByRole('textbox', { name: 'Type the passage here' })
    await expect(field).toHaveAttribute('dir', 'rtl')
    const target = units(course('ps-AF')[0].text)
    await field.evaluate((element, first) => {
      const input = element as HTMLTextAreaElement
      input.dispatchEvent(new CompositionEvent('compositionstart', { bubbles: true }))
      input.value = first
      input.dispatchEvent(new InputEvent('input', { bubbles: true, isComposing: true, data: first }))
      input.dispatchEvent(new CompositionEvent('compositionend', { bubbles: true, data: first }))
    }, target[0])
    for (const unit of target.slice(1)) await page.keyboard.insertText(unit)
    await expect(page.getByRole('heading', { name: 'Results', exact: true })).toBeVisible()
    await expect(page.getByText('100.0%')).toBeVisible()
    await page.getByRole('button', { name: 'Text library' }).click()
    await page.getByText('Custom text', { exact: true }).last().click()
    const invalid = info.outputPath('malformed.txt')
    await writeFile(invalid, Buffer.from([0xff, 0xff]))
    await app.evaluate(async ({ dialog }, path) => {
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
    }, invalid)
    await page.getByRole('button', { name: 'Import UTF-8 text' }).click()
    await expect(page.getByRole('status')).toContainText('Choose a nonempty UTF-8 text file')
    await page.getByLabel('Practice language').selectOption('fa-AF')
    await page.getByRole('button', { name: 'Courses' }).click()
    const lesson = page.getByRole('button', { name: 'Start', exact: true }).first()
    await lesson.click()
    await expect(page.getByRole('textbox', { name: 'Type the passage here' })).toHaveAttribute('lang', 'fa-AF')
    await page.screenshot({ path: info.outputPath('dari-practice.png') })
  } finally { await app.close() }
})
