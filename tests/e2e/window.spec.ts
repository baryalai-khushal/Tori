import { expect, test, _electron, type Page } from '@playwright/test'
import { mkdir, writeFile } from 'node:fs/promises'
import { resolve } from 'node:path'

const layouts = {
  'en-US': { settings: 'Settings', courses: 'Courses' },
  'ps-AF': { settings: 'امستنې', courses: 'کورسونه' },
  'fa-AF': { settings: 'تنظیمات', courses: 'درس‌ها' }
}

async function geometry(page: Page) {
  return page.evaluate(() => {
    const overlay = Reflect.get(navigator, 'windowControlsOverlay') as { visible: boolean; getTitlebarAreaRect(): DOMRect }
    const rect = overlay?.getTitlebarAreaRect()
    const drag = document.querySelector('.window-drag-area')?.getBoundingClientRect()
    const main = document.querySelector('main')!
    return { visible: overlay?.visible, headerWidth: rect?.width ?? 0, viewportWidth: innerWidth,
      dragRight: drag?.right ?? 0, safeRight: rect?.right ?? 0, mainTop: main.getBoundingClientRect().top,
      barHeight: rect?.height ?? 0, rootOverscroll: document.documentElement.scrollHeight - innerHeight,
      rootOverflow: document.documentElement.scrollWidth - innerWidth }
  })
}

test('Windows caption overlay and scrolling surfaces stay usable offline', async ({ browserName }, info) => {
  test.skip(process.platform !== 'win32', 'Windows caption overlay')
  expect(browserName).toBe('chromium')
  const directory = info.outputPath('profile')
  await mkdir(directory, { recursive: true })
  const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
    name !== 'ELECTRON_RUN_AS_NODE' && name !== 'CHROME_CRASHPAD_PIPE_NAME'))
  const app = await _electron.launch({
    args: process.env.TORI_PACKAGED_EXE ? [] : [resolve('out/main/index.js')],
    executablePath: process.env.TORI_PACKAGED_EXE ?? process.env.TORI_ELECTRON_EXE,
    env: { ...env, TORI_DATA_DIRECTORY: directory }
  })
  try {
    const page = await app.firstWindow()
    await page.context().setOffline(true)
    const initial = await app.evaluate(({ BrowserWindow, screen }) => {
      const window = BrowserWindow.getAllWindows()[0]
      window.setContentSize(1092, 615)
      return { client: window.getContentSize(), scale: screen.getDisplayMatching(window.getBounds()).scaleFactor }
    })
    await page.getByLabel('Profile name').fill('Tori desktop verification')
    await page.getByRole('button', { name: 'Create profile' }).click()
    await expect.poll(async () => (await geometry(page)).visible).toBe(true)
    const title = await geometry(page)
    expect(title.headerWidth).toBeLessThan(title.viewportWidth)
    expect(title.dragRight).toBeLessThanOrEqual(title.safeRight + 1)
    expect(title.mainTop).toBeGreaterThanOrEqual(title.barHeight - 1)
    await page.getByRole('button', { name: 'Courses', exact: true }).click()
    const scroll = () => page.locator('main').evaluate(element => element.scrollTop)
    const main = (await page.locator('main').boundingBox())!
    await page.mouse.move(main.x + 90, main.y + 140)
    await page.mouse.wheel(0, 550)
    await expect.poll(scroll).toBeGreaterThan(100)
    await page.locator('main').focus()
    await page.keyboard.press('End')
    await expect.poll(() => page.locator('main').evaluate(element =>
      element.scrollHeight - element.clientHeight - element.scrollTop)).toBeLessThan(3)
    await page.getByRole('article').last().getByRole('button').focus()
    await expect(page.getByRole('article').last().getByRole('button')).toBeInViewport()
    expect((await geometry(page)).rootOverscroll).toBe(0)
    expect((await geometry(page)).rootOverflow).toBe(0)
    await page.getByRole('button', { name: 'Text library', exact: true }).click()
    await expect.poll(scroll).toBe(0)
    await page.getByRole('article').last().getByRole('button', { name: 'Text', exact: true }).click()
    await page.getByRole('button', { name: 'Report a text issue', exact: true }).click()
    const dialog = page.getByRole('dialog')
    await expect(dialog).toBeInViewport()
    await expect(dialog.getByRole('textbox')).toHaveJSProperty('readOnly', true)
    await page.keyboard.press('Escape')
    await expect(page.getByRole('button', { name: 'Report a text issue', exact: true })).toBeFocused()
    await page.getByRole('button', { name: 'Practice', exact: true }).click()
    await page.getByLabel('Material').selectOption('custom')
    await page.getByRole('textbox', { name: 'Custom text' }).fill('The next line stays in the passage. '.repeat(25))
    await page.getByRole('button', { name: 'Start', exact: true }).click()
    const longPassage = page.locator('.passage')
    expect(await longPassage.evaluate(element => element.scrollHeight - element.clientHeight)).toBeGreaterThan(5)
    await longPassage.hover({ position: { x: 10, y: 10 } })
    await page.mouse.wheel(0, 32)
    await expect.poll(() => longPassage.evaluate(element => element.scrollTop)).toBeGreaterThan(0)
    await page.getByRole('button', { name: 'Settings', exact: true }).click()
    await page.getByLabel('Appearance').selectOption('light')
    await expect.poll(() => app.evaluate(({ nativeTheme }) => nativeTheme.shouldUseDarkColors)).toBe(false)
    await page.screenshot({ path: info.outputPath('light-settings.png') })
    await page.getByLabel('Appearance').selectOption('dark')
    await expect.poll(() => app.evaluate(({ nativeTheme }) => nativeTheme.shouldUseDarkColors)).toBe(true)
    for (const language of ['ps-AF', 'fa-AF'] as const) {
      const previous = language === 'ps-AF' ? 'en-US' : 'ps-AF'
      await page.getByRole('button', { name: layouts[previous].settings, exact: true }).click()
      await page.getByLabel(language === 'ps-AF' ? 'Practice language' : 'د تمرین ژبه', { exact: true }).selectOption(language)
      await page.getByLabel(language === 'ps-AF' ? 'Interface language' : 'د مخ ژبه', { exact: true }).selectOption(language)
      await expect(page.locator('html')).toHaveAttribute('lang', language)
      await page.getByRole('button', { name: layouts[language].courses, exact: true }).click()
      const rtl = await geometry(page)
      expect(rtl.dragRight).toBeLessThanOrEqual(rtl.safeRight + 1)
      expect(rtl.rootOverflow).toBe(0)
      await page.screenshot({ path: info.outputPath(language + '-courses.png') })
    }
    const restored = await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getBounds())
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].maximize())
    await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isMaximized())).toBe(true)
    await page.screenshot({ path: info.outputPath('dari-maximized.png') })
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].unmaximize())
    await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].getBounds())).toEqual(restored)
    await page.getByRole('article').first().getByRole('button').click()
    const editor = page.locator('.typing-field')
    await expect(editor).toBeFocused()
    const passage = page.locator('.passage')
    await expect(passage).toHaveAttribute('dir', 'rtl')
    expect(await passage.evaluate(element => element.scrollHeight - element.clientHeight)).toBeLessThan(2)
    const text = await passage.innerText()
    await page.keyboard.insertText(text[0])
    await expect(editor).toHaveValue(text[0])
    await editor.press('Home')
    expect(await editor.evaluate(input => (input as HTMLTextAreaElement).selectionStart)).toBe(0)
    await app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].minimize())
    await expect.poll(() => app.evaluate(({ BrowserWindow }) => BrowserWindow.getAllWindows()[0].isMinimized())).toBe(true)
    await app.evaluate(({ BrowserWindow }) => {
      const window = BrowserWindow.getAllWindows()[0]
      window.restore()
      window.focus()
    })
    await expect(editor).toHaveValue(text[0])
    await page.screenshot({ path: info.outputPath('dari-restored.png') })
    await page.emulateMedia({ forcedColors: 'active' })
    await expect.poll(() => page.evaluate(() => getComputedStyle(document.querySelector('main')!, '::-webkit-scrollbar-thumb').backgroundColor))
      .not.toBe('rgb(129, 141, 150)')
    await writeFile(info.outputPath('window-geometry.json'), JSON.stringify({ initial, title }, null, 2))
    await app.evaluate(({ BrowserWindow }) => { BrowserWindow.getAllWindows()[0].close() }).catch(() => undefined)
  } finally { await app.close().catch(() => undefined) }
})
