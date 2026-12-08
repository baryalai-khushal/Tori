import { randomUUID } from 'node:crypto'
import { mkdtempSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import Database from 'better-sqlite3'
import { describe, expect, it } from 'vitest'
import { ToriStore } from '../src/main/store'
import { defaults, type Result } from '../src/shared/contracts'
import { course } from '../src/shared/course'
import { bests } from '../src/shared/progress'

function result(profileId: string | null, contentId = 'en-US-P01', override: Partial<Result> = {}): Result {
  return { id: randomUUID(), profileId, language: 'en-US', date: '2026-12-09',
    source: 'passage', contentId, mode: 'free', condition: 'v1/passage/passage', reason: 'passage',
    wpm: 12, cpm: 60, time: 60_000, accuracy: 95, correct: 95, incorrect: 5, fixed: 2, remaining: 0,
    highest: 20, lowest: 0, mistakes: [], ...override }
}

describe('SQLite', () => {
  it('saves each session once and awards isolated milestones with original date', () => {
    const store = new ToriStore(':memory:')
    try {
      const one = store.create('One', defaults)
      const two = store.create('Two', defaults)
      const first = result(one.id)
      store.saveResult(first)
      store.saveResult(first)
      store.saveResult(result(one.id, 'en-US-P01'))
      store.saveResult(result(one.id, 'en-US-P02', { accuracy: 94.99 }))
      store.saveResult(result(one.id, 'en-US-P04', { reason: 'early' }))
      store.saveResult(result(one.id, 'en-US-P02'))
      store.saveResult(result(one.id, 'fa-AF-P01', { language: 'fa-AF' }))
      store.saveResult(result(two.id, 'en-US-P03'))
      store.saveResult(result(null, 'en-US-P03'))
      expect(store.data(one.id).results).toHaveLength(6)
      expect(store.data(one.id).milestones).toEqual([])
      const third = result(one.id, 'en-US-P03')
      store.saveResult(third)
      store.saveResult(third)
      store.saveResult(result(one.id, 'en-US-P04', { date: '2026-12-10' }))
      expect(store.data(one.id).milestones).toEqual([{ id: 'accuracy-three', profileId: one.id, language: 'en-US', date: '2026-12-09' }])
      expect(store.data(two.id).milestones).toEqual([])
      const row = course('en-US').filter(lesson => lesson.row === 'home')
      for (const lesson of row.slice(1)) store.saveResult(result(one.id, lesson.id, { source: 'lesson', mode: 'guided' }))
      expect(store.data(one.id).milestones).toHaveLength(1)
      store.saveResult(result(one.id, row[0].id, { source: 'lesson', mode: 'guided' }))
      expect(store.data(one.id).milestones.map(item => item.id)).toContain('row-home')
    } finally { store.close() }
  })

  it('round-trips a versioned backup and rejects bad references without replacing data', () => {
    const source = new ToriStore(':memory:')
    const restored = new ToriStore(':memory:')
    try {
      const profile = source.create('Khatera', { ...defaults, practice: 'fa-AF' })
      source.saveText({ id: randomUUID(), profileId: profile.id, language: 'fa-AF', title: 'درس', text: 'من می‌روم.', favorite: true })
      source.saveResult(result(profile.id))
      const backup = source.backup()
      restored.restore(backup)
      expect(restored.backup()).toEqual(backup)
      expect(() => restored.restore({ ...backup, version: 2 })).toThrow()
      expect(() => restored.restore({ ...backup, profiles: [] })).toThrow()
      expect(restored.backup()).toEqual(backup)
      restored.deleteProfile(profile.id)
      expect(restored.backup()).toMatchObject({ profiles: [], results: [], texts: [] })
    } finally { source.close(); restored.close() }
  })

  it('migrates a prior version with pre-existing profiles', () => {
    const path = join(mkdtempSync(join(tmpdir(), 'tori-store-')), 'test.sqlite')
    const v1 = new ToriStore(path)
    const profile = v1.create('Preserved', defaults)
    v1.db.exec('DROP TABLE milestones; PRAGMA user_version=1;')
    v1.close()
    const upgraded = new ToriStore(path)
    try {
      expect(upgraded.snapshot().profiles).toEqual([profile])
      expect(upgraded.db.pragma('user_version', { simple: true })).toBe(2)
      expect(upgraded.data(profile.id).milestones).toEqual([])
    } finally { upgraded.close() }
  })

  it('loads the native SQLite module', () => {
    const db = new Database(':memory:')
    expect(db.prepare('SELECT sqlite_version() AS version').get()).toHaveProperty('version')
    db.close()
  })

  it('filters incomplete tests and keeps comparable scores apart', () => {
    const id = randomUUID()
    const lower = result(id, 'en-US-P01', { mode: 'scored' })
    const higher = result(id, 'en-US-P01', { mode: 'scored', wpm: 24 })
    const different = result(id, 'en-US-P02', { mode: 'scored' })
    const incomplete = result(id, 'en-US-P01', { mode: 'scored', wpm: 200, reason: 'early' })
    expect(bests([lower, higher, different, incomplete])).toEqual([higher, different])
  })
})
