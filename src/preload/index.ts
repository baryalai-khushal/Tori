import { contextBridge, ipcRenderer } from 'electron'
import type { Desktop } from '../shared/contracts'

const invoke = <T>(channel: string, ...args: unknown[]): Promise<T> => ipcRenderer.invoke('tori:' + channel, ...args)
const api: Desktop = {
  snapshot: () => invoke('snapshot'),
  select: id => invoke('select', id),
  create: (name, preferences) => invoke('create', name, preferences),
  preferences: (id, preferences) => invoke('preferences', id, preferences),
  deleteProfile: id => invoke('deleteProfile', id),
  data: id => invoke('data', id),
  saveResult: result => invoke('saveResult', result),
  saveText: text => invoke('saveText', text),
  importText: () => invoke('importText'),
  backup: () => invoke('backup'),
  restore: () => invoke('restore'),
  exportCard: png => invoke('exportCard', png),
  copy: text => invoke('copy', text),
  fullscreen: () => invoke('fullscreen'),
  windowTheme: value => invoke('windowTheme', value),
  onSuspend: callback => {
    const listener = () => callback()
    ipcRenderer.on('tori:suspend', listener)
    return () => ipcRenderer.removeListener('tori:suspend', listener)
  }
}
contextBridge.exposeInMainWorld('tori', api)
