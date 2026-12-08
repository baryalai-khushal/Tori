import Database from 'better-sqlite3'
import { randomUUID } from 'node:crypto'
import { backupSchema, profileSchema, resultSchema, textSchema, milestoneSchema,
  type Backup, type CustomText, type Milestone, type Preferences, type Profile, type Result } from '../shared/contracts'
import { mastery, milestonesFor, qualifies } from '../shared/progress'

const migrations = [
  `CREATE TABLE profiles (id TEXT PRIMARY KEY, data TEXT NOT NULL CHECK(json_valid(data)));
   CREATE TABLE settings (key TEXT PRIMARY KEY, value TEXT NOT NULL);
   CREATE TABLE texts (id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, data TEXT NOT NULL CHECK(json_valid(data)));
   CREATE TABLE results (id TEXT PRIMARY KEY, profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, language TEXT NOT NULL, data TEXT NOT NULL CHECK(json_valid(data)));
   CREATE INDEX results_profile_language ON results(profile_id, language);`,
  `CREATE TABLE milestones (profile_id TEXT NOT NULL REFERENCES profiles(id) ON DELETE CASCADE, language TEXT NOT NULL, id TEXT NOT NULL,
     date TEXT NOT NULL, PRIMARY KEY(profile_id, language, id));`
]

export class ToriStore {
  readonly db: Database.Database

  constructor(path: string) {
    this.db = new Database(path)
    this.db.pragma('foreign_keys = ON')
    this.db.pragma('journal_mode = WAL')
    this.db.pragma('synchronous = FULL')
    const version = this.db.pragma('user_version', { simple: true }) as number
    if (version > migrations.length) throw new Error('This database requires a newer version of Tori.')
    this.db.transaction(() => {
      for (let index = version; index < migrations.length; index++) {
        this.db.exec(migrations[index])
        this.db.pragma('user_version = ' + (index + 1))
      }
    })()
  }

  profiles() {
    return this.json('SELECT data FROM profiles ORDER BY rowid').map(value => profileSchema.parse(value))
  }

  snapshot() {
    const row = this.db.prepare("SELECT value FROM settings WHERE key = 'active'").get() as { value: string } | undefined
    return { profiles: this.profiles(), activeId: row?.value || null }
  }

  select(id: string | null) {
    if (id && !this.profiles().some(profile => profile.id === id)) throw new Error('Profile not found.')
    this.db.prepare("INSERT INTO settings VALUES ('active', ?) ON CONFLICT(key) DO UPDATE SET value=excluded.value").run(id ?? '')
  }

  create(name: string, preferences: Preferences) {
    const profile = profileSchema.parse({ id: randomUUID(), name, preferences })
    this.db.transaction(() => {
      this.insertProfile(profile)
      this.select(profile.id)
    })()
    return profile
  }

  setPreferences(id: string, preferences: Preferences) {
    const profile = this.profiles().find(item => item.id === id)
    if (!profile) throw new Error('Profile not found.')
    this.db.prepare('UPDATE profiles SET data = ? WHERE id = ?').run(JSON.stringify({ ...profile, preferences }), id)
  }

  deleteProfile(id: string) {
    this.db.transaction(() => {
      if (this.snapshot().activeId === id) this.select(null)
      this.db.prepare('DELETE FROM profiles WHERE id = ?').run(id)
    })()
  }

  data(id: string) {
    return {
      results: this.json('SELECT data FROM results WHERE profile_id = ? ORDER BY rowid DESC', id).map(value => resultSchema.parse(value)),
      texts: this.json('SELECT data FROM texts WHERE profile_id = ? ORDER BY rowid DESC', id).map(value => textSchema.parse(value)),
      milestones: this.db.prepare('SELECT profile_id AS profileId, language, id, date FROM milestones WHERE profile_id = ?').all(id).map(row => milestoneSchema.parse(row))
    }
  }

  saveResult(result: Result) {
    const profileId = result.profileId
    if (!profileId) return
    this.db.transaction(() => {
      const inserted = this.db.prepare('INSERT INTO results VALUES (?, ?, ?, ?) ON CONFLICT(id) DO NOTHING')
        .run(result.id, profileId, result.language, JSON.stringify(result))
      if (inserted.changes === 0) return
      if (mastery(result) || qualifies(result)) {
        const { earned } = milestonesFor(this.data(profileId).results, result.language)
        for (const id of earned) this.insertMilestone({ profileId, language: result.language, id, date: result.date })
      }
    })()
  }

  saveText(text: CustomText) {
    this.db.prepare('INSERT INTO texts VALUES (?, ?, ?) ON CONFLICT(id) DO UPDATE SET data = excluded.data WHERE profile_id = excluded.profile_id')
      .run(text.id, text.profileId, JSON.stringify(text))
  }

  backup(): Backup {
    const profiles = this.profiles()
    const data = profiles.map(profile => this.data(profile.id))
    return backupSchema.parse({ format: 'tori-backup', version: 1, profiles,
      texts: data.flatMap(item => item.texts), results: data.flatMap(item => [...item.results].reverse()),
      milestones: data.flatMap(item => item.milestones) })
  }

  restore(input: unknown) {
    const backup = backupSchema.parse(input)
    const ids = new Set(backup.profiles.map(profile => profile.id))
    const unique = (values: string[]) => new Set(values).size === values.length
    if (ids.size !== backup.profiles.length || !unique(backup.results.map(result => result.id)) ||
        !unique(backup.texts.map(text => text.id)) ||
        !unique(backup.milestones.map(item => JSON.stringify([item.profileId, item.language, item.id]))) ||
        [...backup.results, ...backup.texts, ...backup.milestones].some(item => !ids.has(item.profileId))) {
      throw new Error('The backup contains duplicate IDs or missing profile references.')
    }
    this.db.transaction(() => {
      this.db.exec('DELETE FROM profiles; DELETE FROM settings;')
      for (const profile of backup.profiles) this.insertProfile(profile)
      for (const text of backup.texts) this.saveText(text)
      const insert = this.db.prepare('INSERT INTO results VALUES (?, ?, ?, ?)')
      for (const result of backup.results) insert.run(result.id, result.profileId, result.language, JSON.stringify(result))
      for (const milestone of backup.milestones) this.insertMilestone(milestone)
      this.select(backup.profiles[0]?.id ?? null)
    })()
  }

  close() {
    this.db.pragma('wal_checkpoint(TRUNCATE)')
    this.db.close()
  }

  private json(sql: string, ...params: string[]): unknown[] {
    return (this.db.prepare(sql).all(...params) as { data: string }[]).map(row => JSON.parse(row.data))
  }

  private insertProfile(profile: Profile) {
    this.db.prepare('INSERT INTO profiles VALUES (?, ?)').run(profile.id, JSON.stringify(profile))
  }

  private insertMilestone(milestone: Milestone) {
    this.db.prepare('INSERT INTO milestones VALUES (?, ?, ?, ?) ON CONFLICT DO NOTHING')
      .run(milestone.profileId, milestone.language, milestone.id, milestone.date)
  }
}
