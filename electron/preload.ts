import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('electronAPI', {
  wake: (mac: string, options?: { address?: string; port?: number; localAddress?: string }) =>
    ipcRenderer.invoke('wake-host', mac, options),
  ping: (ip: string) => ipcRenderer.invoke('ping-host', ip),
  getIPv4Interfaces: () => ipcRenderer.invoke('get-ipv4-interfaces'),
  scanLan: (options?: {
    localAddress?: string
    rangeStart?: number
    rangeEnd?: number
    concurrency?: number
  }) => ipcRenderer.invoke('scan-lan', options),
  saveData: (key: string, data: unknown) => ipcRenderer.invoke('save-data', key, data),
  loadData: (key: string) => ipcRenderer.invoke('load-data', key),
})
