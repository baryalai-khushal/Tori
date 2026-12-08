import type { Preferences } from '../../shared/contracts'

export const cueKeys = ['keySound', 'errorSound', 'completionSound'] as const
export type Cue = typeof cueKeys[number]
const frequency: Record<Cue, [number, number, number, OscillatorType]> = {
  keySound: [520, 290, 0.024, 'triangle'],
  errorSound: [260, 165, 0.09, 'sine'],
  completionSound: [420, 660, 0.19, 'sine']
}

let context: AudioContext | undefined
let active: { oscillator: OscillatorNode; gain: GainNode } | undefined
let lastAt = -Infinity
let lastCue: Cue | undefined

export function unlockAudio() {
  try {
    context ??= new AudioContext()
    if (context.state === 'suspended') void context.resume().catch(() => undefined)
  } catch { /* Audio output is optional. */ }
}

export function silenceCue() {
  if (!active) return
  active.gain.disconnect()
  active = undefined
}

export function playCue(cue: Cue, prefs: Preferences, preview = false) {
  if (!prefs.sound || prefs.soundVolume === 0 || (!preview && !prefs[cue])) return
  unlockAudio()
  if (!context) return
  const at = context.currentTime
  if (!preview && cue !== 'completionSound' && at - lastAt < 0.065 && !(cue === 'errorSound' && lastCue === 'keySound')) return
  lastAt = at
  lastCue = cue
  try {
    silenceCue()
    const [start, end, duration, type] = frequency[cue]
    const oscillator = context.createOscillator()
    const gain = context.createGain()
    oscillator.type = type
    oscillator.frequency.setValueAtTime(start, at)
    oscillator.frequency.exponentialRampToValueAtTime(end, at + duration)
    const level = prefs.soundVolume / 100 * (cue === 'keySound' ? 0.12 : 0.24)
    gain.gain.setValueAtTime(0.00001, at)
    gain.gain.linearRampToValueAtTime(level, at + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.00001, at + duration)
    oscillator.connect(gain).connect(context.destination)
    active = { oscillator, gain }
    oscillator.onended = () => {
      oscillator.disconnect()
      gain.disconnect()
      if (active?.oscillator === oscillator) active = undefined
    }
    oscillator.start(at)
    oscillator.stop(at + duration)
  } catch { /* Keep practice usable when a device is removed. */ }
}
