import { app, BrowserWindow, clipboard, dialog, ipcMain, nativeTheme, powerMonitor } from 'electron'
import { randomUUID } from 'node:crypto'
import { readFile, rename, rm, stat, writeFile } from 'node:fs/promises'
import { basename, dirname, join } from 'node:path'
import { z } from 'zod'
import { backupSchema, idSchema, preferencesSchema, resultSchema, textSchema, type Preferences } from '../shared/contracts'
import { ToriStore } from './store'

let mainWindow: BrowserWindow | undefined
let store: ToriStore | undefined
let windowTheme: Preferences['theme'] = 'system'
const windowsCaption = process.platform === 'win32'
const captionHeight = 36
const devUrl = process.env.ELECTRON_RENDERER_URL
if (process.env.TORI_DATA_DIRECTORY) app.setPath('userData', process.env.TORI_DATA_DIRECTORY)

async function readLimited(path: string, limit: number) {
  if ((await stat(path)).size > limit) throw new Error('The selected file is too large.')
  const bytes = await readFile(path)
  if (bytes.length > limit) throw new Error('The selected file is too large.')
  return new TextDecoder('utf-8', { fatal: true }).decode(bytes)
}

async function saveFile(window: BrowserWindow, title: string, filename: string, extension: string, content: string | Uint8Array) {
  const selection = await dialog.showSaveDialog(window, { title, defaultPath: filename, filters: [{ name: extension.toUpperCase(), extensions: [extension] }] })
  if (selection.canceled || !selection.filePath) return { status: 'canceled' }
  const path = selection.filePath
  const temporary = join(dirname(path), '.tori-' + randomUUID() + '.tmp')
  try {
    await writeFile(temporary, content, { flag: 'wx', flush: true })
    await rename(temporary, path)
    return { status: 'saved' }
  } catch {
    throw new Error('The file could not be saved. Choose a writable folder and try again.')
  } finally {
    await rm(temporary, { force: true }).catch(() => undefined)
  }
}

function register(database: ToriStore) {
  function handle(channel: string, task: (window: BrowserWindow, ...args: unknown[]) => unknown) {
    ipcMain.handle('tori:' + channel, (event, ...args: unknown[]) => {
      if (!mainWindow || event.sender !== mainWindow.webContents ||
          event.senderFrame !== event.sender.mainFrame) throw new Error('Invalid application window.')
      return task(mainWindow, ...args)
    })
  }

  handle('snapshot', () => database.snapshot())
  handle('select', (_, id) => database.select(idSchema.nullable().parse(id)))
  handle('create', (_, name, prefs) => database.create(z.string().trim().min(1).max(60).parse(name), preferencesSchema.parse(prefs)))
  handle('preferences', (_, id, prefs) => database.setPreferences(idSchema.parse(id), preferencesSchema.parse(prefs)))
  handle('deleteProfile', (_, id) => database.deleteProfile(idSchema.parse(id)))
  handle('data', (_, id) => database.data(idSchema.parse(id)))
  handle('saveResult', (_, result) => database.saveResult(resultSchema.parse(result)))
  handle('saveText', (_, text) => database.saveText(textSchema.parse(text)))
  handle('importText', async window => {
    const selection = await dialog.showOpenDialog(window, { properties: ['openFile'], filters: [{ name: 'UTF-8 text', extensions: ['txt'] }] })
    if (selection.canceled) return null
    const path = selection.filePaths[0]
    try {
      const text = await readLimited(path, 240_000)
      if (!text.trim() || text.length > 60_000 || text.includes('\0')) throw new Error()
      return { text, title: basename(path, '.txt').slice(0, 100) }
    } catch {
      throw new Error('Choose a nonempty UTF-8 text file with at most 60,000 characters.')
    }
  })
  handle('backup', window => saveFile(window, 'Export Tori backup', 'Tori-backup.json', 'json', JSON.stringify(database.backup())))
  handle('restore', async window => {
    const selection = await dialog.showOpenDialog(window, { properties: ['openFile'], filters: [{ name: 'Tori backup', extensions: ['json'] }] })
    if (selection.canceled) return { status: 'canceled' }
    const parsed = await readLimited(selection.filePaths[0], 50 * 1024 * 1024).then(value => JSON.parse(value) as unknown).catch(() => undefined)
    const validated = backupSchema.safeParse(parsed)
    if (!validated.success) throw new Error('The selected file is not a supported Tori backup.')
    const prompt = await dialog.showMessageBox(window, { type: 'warning', buttons: ['Cancel', 'Replace local data'],
      defaultId: 0, cancelId: 0, message: 'Replace all local Tori profiles and practice data with this backup?' })
    if (prompt.response !== 1) return { status: 'canceled' }
    database.restore(validated.data)
    return { status: 'saved' }
  })
  handle('exportCard', (window, png) => {
    if (!(png instanceof Uint8Array) || png.length < 8 || png.length > 8_000_000 ||
        ![137, 80, 78, 71, 13, 10, 26, 10].every((value, index) => png[index] === value)) throw new Error('Invalid result image.')
    return saveFile(window, 'Export result card', 'Tori-result.png', 'png', png)
  })
  handle('copy', (_, value) => clipboard.writeText(z.string().min(1).max(65_000).parse(value)))
  handle('fullscreen', window => window.setFullScreen(!window.isFullScreen()))
  handle('windowTheme', (_, value) => {
    windowTheme = preferencesSchema.shape.theme.parse(value)
    nativeTheme.themeSource = windowTheme === 'contrast' ? 'dark' : windowTheme
    updateCaption()
  })
}

function captionColors() {
  if (windowTheme === 'contrast' || nativeTheme.shouldUseHighContrastColors) {
    return nativeTheme.shouldUseDarkColors
      ? { color: '#000000', symbolColor: '#FFFFFF' }
      : { color: '#FFFFFF', symbolColor: '#000000' }
  }
  return nativeTheme.shouldUseDarkColors
    ? { color: '#20262B', symbolColor: '#EEF1F1' }
    : { color: '#FFFFFF', symbolColor: '#222824' }
}

function updateCaption() {
  if (windowsCaption) mainWindow?.setTitleBarOverlay({ ...captionColors(), height: captionHeight })
}

function openWindow() {
  const snapshot = store?.snapshot()
  windowTheme = snapshot?.profiles.find(profile => profile.id === snapshot.activeId)?.preferences.theme ?? 'system'
  nativeTheme.themeSource = windowTheme === 'contrast' ? 'dark' : windowTheme
  const window = new BrowserWindow({ width: 1240, height: 830, minWidth: 820, minHeight: 580,
    title: 'Tori | توري', backgroundColor: captionColors().color, autoHideMenuBar: true,
    ...(windowsCaption ? { titleBarStyle: 'hidden' as const, titleBarOverlay: { ...captionColors(), height: captionHeight } } : {}),
    webPreferences: { preload: join(__dirname, '../preload/index.js'), sandbox: true,
      contextIsolation: true, nodeIntegration: false, spellcheck: false } })
  mainWindow = window
  window.removeMenu()
  window.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  window.webContents.on('will-navigate', event => event.preventDefault())
  window.webContents.session.setPermissionRequestHandler((_, __, done) => done(false))
  if (!devUrl) {
    window.webContents.session.webRequest.onBeforeRequest({ urls: ['http://*/*', 'https://*/*', 'ws://*/*', 'wss://*/*'] },
      (_, done) => done({ cancel: true }))
  }
  if (devUrl) void window.loadURL(devUrl)
  else void window.loadFile(join(__dirname, '../renderer/index.html'))
  window.on('closed', () => { if (mainWindow === window) mainWindow = undefined })
}

void app.whenReady().then(() => {
  store = new ToriStore(join(app.getPath('userData'), 'tori.sqlite'))
  register(store)
  openWindow()
  nativeTheme.on('updated', updateCaption)
  powerMonitor.on('suspend', () => mainWindow?.webContents.send('tori:suspend'))
  app.on('activate', () => { if (!mainWindow) openWindow() })
}).catch((error: unknown) => {
  dialog.showErrorBox('Tori could not start', error instanceof Error ? error.message : String(error))
  app.exit(1)
})

app.on('window-all-closed', () => app.quit())
app.on('will-quit', () => store?.close())
