import { z } from 'zod'
import { languages } from './passages'

export const languageSchema = z.enum(languages)
export const idSchema = z.uuid()
export const preferencesSchema = z.object({
  interface: languageSchema, practice: languageSchema, stats: z.boolean(), guide: z.boolean(),
  theme: z.enum(['light', 'dark', 'contrast', 'system']), textSize: z.number().int().min(20).max(44),
  dailyMinutes: z.number().int().min(1).max(120), sound: z.boolean(), favorites: z.array(z.string().max(100)).default([]),
  soundVolume: z.number().int().min(0).max(100).default(30), keySound: z.boolean().default(false),
  errorSound: z.boolean().default(true), completionSound: z.boolean().default(false),
  layout: z.enum(['auto', ...languages]).default('auto'),
  resumeLessons: z.partialRecord(languageSchema, z.string().max(100)).default({})
})
export const defaults: Preferences = { interface: 'en-US', practice: 'en-US', stats: false,
  guide: true, theme: 'system', textSize: 30, dailyMinutes: 10, sound: true, favorites: [],
  soundVolume: 30, keySound: false, errorSound: true, completionSound: true, layout: 'auto', resumeLessons: {} }
export const profileSchema = z.object({
  id: idSchema, name: z.string().trim().min(1).max(60), preferences: preferencesSchema
})
export const textSchema = z.object({
  id: idSchema, profileId: idSchema, language: languageSchema, title: z.string().trim().min(1).max(100),
  text: z.string().min(1).max(60_000).refine(value => Boolean(value.trim())), favorite: z.boolean()
})
export const dateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/)
const count = z.number().int().nonnegative()
export const resultSchema = z.object({
  id: idSchema, profileId: idSchema.nullable(), language: languageSchema,
  source: z.enum(['lesson', 'passage', 'drill', 'custom']), contentId: z.string().min(1).max(100),
  mode: z.enum(['guided', 'free', 'scored']), condition: z.string().max(60),
  reason: z.enum(['passage', 'target', 'timeout', 'early']), date: dateSchema, time: count,
  wpm: z.number().nonnegative().nullable(), cpm: z.number().nonnegative().nullable(), accuracy: z.number().min(0).max(100).nullable(),
  correct: count, incorrect: count, fixed: count, remaining: count,
  highest: z.number().nonnegative().nullable(), lowest: z.number().nonnegative().nullable(),
  mistakes: z.array(z.object({ expected: z.string().max(100), entered: z.string().max(100),
    word: z.string().max(200).optional(), count })).max(10_000),
  keyTimings: z.array(z.object({ key: z.string().max(100), count, totalMs: z.number().nonnegative() })).max(2000).optional()
})
export const milestoneSchema = z.object({
  profileId: idSchema, language: languageSchema, id: z.string().max(100), date: dateSchema
})
export const backupSchema = z.object({
  format: z.literal('tori-backup'), version: z.literal(1),
  profiles: z.array(profileSchema), texts: z.array(textSchema),
  results: z.array(resultSchema.extend({ profileId: idSchema })), milestones: z.array(milestoneSchema)
})

export type Preferences = z.infer<typeof preferencesSchema>
export type Profile = z.infer<typeof profileSchema>
export type CustomText = z.infer<typeof textSchema>
export type Result = z.infer<typeof resultSchema>
export type Milestone = z.infer<typeof milestoneSchema>
export type Backup = z.infer<typeof backupSchema>
export type ProfileData = { results: Result[]; texts: CustomText[]; milestones: Milestone[] }
export type Snapshot = { profiles: Profile[]; activeId: string | null }
export type Operation = { status: 'saved' | 'canceled' }

export interface Desktop {
  snapshot(): Promise<Snapshot>
  select(id: string | null): Promise<void>
  create(name: string, preferences: Preferences): Promise<Profile>
  preferences(id: string, preferences: Preferences): Promise<void>
  deleteProfile(id: string): Promise<void>
  data(id: string): Promise<ProfileData>
  saveResult(result: Result): Promise<void>
  saveText(text: CustomText): Promise<void>
  importText(): Promise<{ title: string; text: string } | null>
  backup(): Promise<Operation>
  restore(): Promise<Operation>
  exportCard(png: Uint8Array): Promise<Operation>
  copy(text: string): Promise<void>
  fullscreen(): Promise<void>
  windowTheme(value: Preferences['theme']): Promise<void>
  onSuspend(callback: () => void): () => void
}

export function localDate(now = new Date()) {
  return [now.getFullYear(), String(now.getMonth() + 1).padStart(2, '0'), String(now.getDate()).padStart(2, '0')].join('-')
}
