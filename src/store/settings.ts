import { create } from 'zustand'

export interface Settings {
  broadcastAddress: string
  wolPort: number
  localAddress: string | null
  pingIntervalMs: number
  scanRangeStart: number
  scanRangeEnd: number
  scanConcurrency: number
}

const defaultSettings: Settings = {
  broadcastAddress: '255.255.255.255',
  wolPort: 9,
  localAddress: null,
  pingIntervalMs: 5000,
  scanRangeStart: 1,
  scanRangeEnd: 254,
  scanConcurrency: 50,
}

interface SettingsState {
  settings: Settings
  setSettings: (patch: Partial<Settings>) => void
  loadSettings: () => Promise<void>
  saveSettings: () => Promise<void>
}

export const useSettingsStore = create<SettingsState>((set, get) => ({
  settings: defaultSettings,
  setSettings: (patch) => {
    set((state) => ({ settings: { ...state.settings, ...patch } }))
    get().saveSettings()
  },
  loadSettings: async () => {
    const data = await window.electronAPI.loadData<Partial<Settings>>('settings')
    if (data && typeof data === 'object') {
      set({ settings: { ...defaultSettings, ...data } })
    }
  },
  saveSettings: async () => {
    const { settings } = get()
    await window.electronAPI.saveData('settings', settings)
  },
}))

