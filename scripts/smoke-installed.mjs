import { _electron } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import { join, resolve } from 'node:path'
import process from 'node:process'
import { log } from 'node:console'
import assert from 'node:assert/strict'

const [program, directory, action, expectedVersion] = process.argv.slice(2)
if (!program || !directory) throw new Error('Provide the installed Tori executable and fixture directory.')
await mkdir(directory, { recursive: true })
const env = Object.fromEntries(Object.entries(process.env).filter(([name]) =>
  name !== 'ELECTRON_RUN_AS_NODE' && name !== 'CHROME_CRASHPAD_PIPE_NAME'))
const options = { executablePath: resolve(program), args: [], env: { ...env, TORI_DATA_DIRECTORY: directory } }
const backPath = join(directory, 'smoke-backup.json')
const title = 'Tori Install Fixture'
async function createFixture() {
  const app = await _electron.launch(options)
  try {
    const page = await app.firstWindow()
    const display = await app.evaluate(({ BrowserWindow, screen }) => {
      const window = BrowserWindow.getAllWindows()[0]
      const { scaleFactor } = screen.getDisplayMatching(window.getBounds())
      window.setContentSize(Math.floor(1366 / scaleFactor), Math.floor(768 / scaleFactor))
      return { scaleFactor, content: window.getContentSize() }
    })
    await page.context().setOffline(true)
    await page.getByLabel('Profile name').fill(title)
    await page.getByLabel('Practice language').selectOption('fa-AF')
    await page.getByRole('button', { name: 'Create profile' }).click()
    await page.getByRole('button', { name: 'Start first lesson' }).click()
    const sample = await page.locator('.passage').innerText()
    assert.ok(sample.length > 2)
    assert.equal(await page.locator('.passage').getAttribute('dir'), 'rtl')
    const font = await page.locator('.passage').evaluate(async element => {
      const arabic = await element.ownerDocument.fonts.load('400 26px "Noto Sans Arabic"', 'ښ دری')
      return arabic.some(face => face.status === 'loaded')
    })
    assert.equal(font, true)
    assert.equal(await page.locator('main').evaluate(element => element.scrollWidth > element.clientWidth), false)
    await page.screenshot({ path: join(directory, 'installed-dari.png') })
    log('Window scaling evidence:', JSON.stringify(display))
    for (const part of new Intl.Segmenter('fa').segment(sample)) await page.keyboard.insertText(part.segment)
    await page.getByRole('heading', { name: 'Results', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Settings' }).click()
    await app.evaluate(({ dialog }, path) => {
      dialog.showSaveDialog = async () => ({ canceled: false, filePath: path })
      dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [path] })
      dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false })
    }, backPath)
    await page.getByRole('button', { name: 'Export backup' }).click()
    await page.getByRole('status').filter({ hasText: 'Saved' }).waitFor()
    const backup = JSON.parse(await readFile(backPath, 'utf8'))
    assert.equal(backup.version, 1)
    assert.equal(backup.profiles[0].name, title)
    assert.equal(backup.results[0].language, 'fa-AF')
    await page.getByLabel('Appearance').selectOption('dark')
    await page.getByRole('button', { name: 'Restore backup' }).click()
    await page.locator('.app-shell[data-theme="system"]').waitFor()
  } finally { await app.close() }
}

if (action !== 'verify-only') await createFixture()
const app = await _electron.launch(options)
try {
  if (expectedVersion) assert.equal(await app.evaluate(({ app }) => app.getVersion()), expectedVersion)
  const page = await app.firstWindow()
  await page.getByText(title, { exact: true }).waitFor()
  await page.getByRole('button', { name: 'Courses' }).click()
  const first = page.getByRole('article').filter({ has: page.getByRole('heading', { name: /^Lesson 1\b/ }) })
  await first.locator('p').filter({ hasText: 'Completed' }).waitFor()
  await page.screenshot({ path: join(directory, 'installed-courses.png') })
} finally { await app.close() }
log(action === 'verify-only' ? 'Upgraded build retained the fixture profile and lesson mastery.'
  : 'Installed build: offline Dari lesson, bundled font, native SQLite persistence, backup and restore, and relaunch passed.')
