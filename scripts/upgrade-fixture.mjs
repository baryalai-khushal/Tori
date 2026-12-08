import { _electron } from 'playwright'
import { mkdir, readFile } from 'node:fs/promises'
import { resolve, join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { log } from 'node:console'
import assert from 'node:assert/strict'
import process from 'node:process'

const [program, directory, phase] = process.argv.slice(2)
if (!program || !directory || !['seed', 'verify'].includes(phase)) throw new Error('Supply the installed executable, fixture directory, and phase.')
const data = join(directory, 'learner-data')
await mkdir(data, { recursive: true })
const backup = join(directory, 'baseline-1.0.0.json')
const upgradedBackup = join(directory, 'upgraded-1.1.0.json')
const env = Object.fromEntries(Object.entries(process.env).filter(([key]) =>
  !['ELECTRON_RUN_AS_NODE', 'CHROME_CRASHPAD_PIPE_NAME'].includes(key)))
const options = { executablePath: resolve(program), args: [], env: { ...env, TORI_DATA_DIRECTORY: data } }
const application = await _electron.launch(options)
try {
  assert.equal(await application.evaluate(({ app }) => app.getVersion()), phase === 'seed' ? '1.0.0' : '1.1.0')
  const page = await application.firstWindow()
  await page.context().setOffline(true)
  const create = async (name, language) => {
    await page.getByLabel('Profile name').fill(name)
    await page.getByLabel('Practice language').selectOption(language)
    await page.getByRole('button', { name: 'Create profile' }).click()
    await page.getByRole('heading', { name: 'Build your typing skills' }).waitFor()
  }
  const complete = async () => {
    const sample = await page.locator('.passage').innerText()
    await page.keyboard.insertText(sample)
    await page.getByRole('heading', { name: 'Results', exact: true }).waitFor()
    await page.getByRole('button', { name: 'Retry saving result' }).waitFor({ state: 'hidden' })
  }
  await application.evaluate(({ dialog }, paths) => {
    dialog.showSaveDialog = async () => ({ canceled: false, filePath: paths.exportPath })
    dialog.showOpenDialog = async () => ({ canceled: false, filePaths: [paths.backup] })
    dialog.showMessageBox = async () => ({ response: 1, checkboxChecked: false })
  }, { backup, exportPath: phase === 'seed' ? backup : upgradedBackup })

  if (phase === 'seed') {
    await create('Fixture English', 'en-US')
    await page.getByRole('button', { name: 'Start first lesson' }).click()
    await complete()
    for (const title of ['At the library', 'A cup of tea', 'The bus stop']) {
      await page.getByRole('button', { name: 'Text library' }).click()
      await page.getByRole('article').filter({ has: page.getByRole('heading', { name: title, exact: true }) }).getByRole('button', { name: 'Start', exact: true }).click()
      await complete()
    }
    await page.evaluate(async id => {
      const active = (await globalThis.window.tori.snapshot()).activeId
      await globalThis.window.tori.saveText({ id, profileId: active, language: 'en-US', title: 'Fixture custom passage', text: 'Two pencils by the window.', favorite: true })
    }, randomUUID())
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByLabel('Appearance').selectOption('dark')
    await page.getByRole('checkbox', { name: 'Mistake sound' }).check()
    await page.getByRole('checkbox', { name: 'Detailed statistics' }).check()
    await page.getByRole('button', { name: 'Create profile' }).click()
    await create('Fixture Dari', 'fa-AF')
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('checkbox', { name: 'Mistake sound' }).uncheck()
    await page.getByRole('button', { name: 'Export backup' }).click()
    await page.getByRole('status').filter({ hasText: 'Saved' }).waitFor()
    const seeded = JSON.parse(await readFile(backup, 'utf8'))
    assert.equal(seeded.profiles.length, 2)
    assert.equal(seeded.results.length, 4)
    assert.equal(seeded.texts.length, 1)
    assert.equal(seeded.milestones[0].id, 'accuracy-three')
    log('Seeded and backed up real 1.0.0 profiles, mastery, passage history, preferences, text and a milestone.')
  } else {
    const seeded = JSON.parse(await readFile(backup, 'utf8'))
    await page.getByRole('heading', { name: 'Build your typing skills' }).waitFor()
    const inspect = async () => {
      const snapshot = await page.evaluate(() => globalThis.window.tori.snapshot())
      assert.equal(snapshot.profiles.length, seeded.profiles.length)
      for (const profile of seeded.profiles) {
        const loaded = snapshot.profiles.find(value => value.id === profile.id)
        assert.equal(loaded.name, profile.name)
        for (const [key, value] of Object.entries(profile.preferences)) assert.deepEqual(loaded.preferences[key], value)
        assert.equal(loaded.preferences.errorSound, true)
        assert.equal(loaded.preferences.completionSound, false)
        assert.equal(loaded.preferences.keySound, false)
        const records = await page.evaluate(id => globalThis.window.tori.data(id), profile.id)
        const own = values => values.filter(value => value.profileId === profile.id)
        assert.deepEqual(records.results, own(seeded.results).reverse())
        assert.deepEqual(records.texts, own(seeded.texts))
        assert.deepEqual(records.milestones, own(seeded.milestones))
      }
    }
    await inspect()
    const primary = seeded.profiles.find(profile => profile.name === 'Fixture English')
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByLabel('Local profile').selectOption(primary.id)
    await page.getByRole('heading', { name: 'Home', exact: true }).waitFor()
    await page.locator('.sidebar-profile').getByText('Fixture English', { exact: true }).waitFor()
    await page.getByRole('button', { name: 'Courses', exact: true }).click()
    await page.getByLabel('Practice language').selectOption('en-US')
    await page.getByRole('button', { name: /^1 ·/ }).click()
    const first = page.getByRole('article').filter({ has: page.getByRole('heading', { name: 'Lesson 1', exact: true }) })
    try { await first.locator('p').filter({ hasText: 'Completed' }).waitFor({ timeout: 5000 }) }
    catch (error) {
      log('Restored course display:', (await page.getByRole('main').innerText()).slice(0, 1000))
      throw error
    }
    await page.getByRole('button', { name: 'Settings' }).click()
    await page.getByRole('button', { name: 'Restore backup' }).click()
    await page.getByRole('status').filter({ hasText: 'Saved' }).waitFor()
    await inspect()
    await page.getByRole('status').getByRole('button', { name: 'Close' }).click()
    await page.getByRole('button', { name: 'Export backup' }).click()
    await page.getByRole('status').filter({ hasText: 'Saved' }).waitFor()
    const exported = JSON.parse(await readFile(upgradedBackup, 'utf8'))
    assert.deepEqual(exported.results, seeded.results)
    assert.equal(exported.version, 1)
    log('1.1.0 preserved 1.0.0 data and original scores. Both offline restore and re-export passed.')
  }
} finally { await application.close() }
