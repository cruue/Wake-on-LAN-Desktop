import { create } from 'zustand'
import { Host } from '../types/electron'

interface HostState {
  hosts: Host[]
  setHosts: (hosts: Host[]) => void
  addHost: (host: Host) => void
  addHosts: (hosts: Host[]) => void
  removeHost: (id: string) => void
  removeHosts: (ids: string[]) => void
  updateHost: (id: string, patch: Partial<Omit<Host, 'id'>>) => void
  updateHostStatus: (id: string, status: Host['status']) => void
  loadHosts: () => Promise<void>
  saveHosts: () => Promise<void>
}

export const useHostStore = create<HostState>((set, get) => ({
  hosts: [],
  setHosts: (hosts) => set({ hosts }),
  addHost: (host) => {
    set((state) => ({ hosts: [...state.hosts, host] }))
    get().saveHosts()
  },
  addHosts: (hosts) => {
    set((state) => ({ hosts: [...state.hosts, ...hosts] }))
    get().saveHosts()
  },
  removeHost: (id) => {
    set((state) => ({ hosts: state.hosts.filter((h) => h.id !== id) }))
    get().saveHosts()
  },
  removeHosts: (ids) => {
    const idSet = new Set(ids)
    set((state) => ({ hosts: state.hosts.filter((h) => !idSet.has(h.id)) }))
    get().saveHosts()
  },
  updateHost: (id, patch) => {
    set((state) => ({
      hosts: state.hosts.map((h) => (h.id === id ? { ...h, ...patch } : h)),
    }))
    get().saveHosts()
  },
  updateHostStatus: (id, status) => {
    set((state) => ({
      hosts: state.hosts.map((h) => (h.id === id ? { ...h, status } : h)),
    }))
  },
  loadHosts: async () => {
    const hosts = await window.electronAPI.loadData<Host[]>('hosts')
    if (hosts && Array.isArray(hosts)) {
      set({ hosts: hosts as Host[] })
    }
  },
  saveHosts: async () => {
    const { hosts } = get()
    await window.electronAPI.saveData('hosts', hosts)
  },
}))
