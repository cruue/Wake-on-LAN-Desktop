export interface Host {
  id: string
  name: string
  mac: string
  ip: string
  group: string
  wolPort?: number
  wolAddress?: string
  status: 'online' | 'offline' | 'unknown'
  lastSeen?: number
}

export interface WakeOptions {
  address?: string
  port?: number
  localAddress?: string
}

export interface LanScanOptions {
  localAddress?: string
  rangeStart?: number
  rangeEnd?: number
  concurrency?: number
}

export interface LanScanResult {
  ip: string
  mac: string
}

export interface IPv4Interface {
  name: string
  address: string
}

export interface IElectronAPI {
  wake: (mac: string, options?: WakeOptions) => Promise<{ success: boolean; error?: string }>
  ping: (ip: string) => Promise<boolean>
  getIPv4Interfaces: () => Promise<IPv4Interface[]>
  scanLan: (options?: LanScanOptions) => Promise<LanScanResult[]>
  saveData: (key: string, data: unknown) => Promise<void>
  loadData: <T = unknown>(key: string) => Promise<T | null>
}

declare global {
  interface Window {
    electronAPI: IElectronAPI
  }
}
