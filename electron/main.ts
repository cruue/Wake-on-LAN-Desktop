import { app, BrowserWindow, ipcMain } from 'electron'
import path from 'path'
import fs from 'fs/promises'
import { fileURLToPath } from 'url'
import { wake } from './services/wol'
import { pingHost } from './services/ping'
import { getIPv4Interfaces } from './services/net'
import { scanLan } from './services/scan'

// The built directory structure
//
// ├─┬ dist-electron
// │ ├─┬ main
// │ │ └── index.js
// │ └─┬ preload
// │   └── index.js
// ├─┬ dist
// │ └── index.html

const currentDir = path.dirname(fileURLToPath(import.meta.url))

process.env.DIST_ELECTRON = currentDir
process.env.DIST = path.join(process.env.DIST_ELECTRON, '../dist')
process.env.PUBLIC = process.env.VITE_DEV_SERVER_URL
  ? path.join(process.env.DIST_ELECTRON, '../public')
  : process.env.DIST

let win: BrowserWindow | null = null
const preload = path.join(process.env.DIST_ELECTRON, 'preload.mjs')
const url = process.env.VITE_DEV_SERVER_URL
const indexHtml = path.join(process.env.DIST, 'index.html')

function getErrorMessage(error: unknown): string {
  if (error instanceof Error) return error.message
  if (typeof error === 'string') return error
  try {
    return JSON.stringify(error)
  } catch {
    return 'Unknown error'
  }
}

function createWindow() {
  win = new BrowserWindow({
    title: '局域网唤醒助手',
    icon: path.join(process.env.PUBLIC, 'favicon.ico'),
    width: 1000,
    height: 700,
    webPreferences: {
      preload,
      nodeIntegration: false,
      contextIsolation: true,
    },
  })

  if (process.env.VITE_DEV_SERVER_URL) {
    win.loadURL(url)
    // win.webContents.openDevTools()
  } else {
    win.loadFile(indexHtml)
  }
}

app.whenReady().then(() => {
  createWindow()

  // IPC Handlers
  ipcMain.handle(
    'wake-host',
    async (
      _,
      mac: string,
      options?: { address?: string; port?: number; localAddress?: string },
    ) => {
    try {
      await wake(mac, options)
      return { success: true }
    } catch (error: unknown) {
      return { success: false, error: getErrorMessage(error) }
    }
    },
  )

  ipcMain.handle('ping-host', async (_, ip: string) => {
    return await pingHost(ip)
  })

  ipcMain.handle('get-ipv4-interfaces', async () => {
    return getIPv4Interfaces()
  })

  ipcMain.handle(
    'scan-lan',
    async (
      _,
      options?: {
        localAddress?: string
        rangeStart?: number
        rangeEnd?: number
        concurrency?: number
      },
    ) => {
      return await scanLan(options)
    },
  )

  ipcMain.handle('save-data', async (_, key: string, data: unknown) => {
    const userDataPath = app.getPath('userData')
    const filePath = path.join(userDataPath, `${key}.json`)
    await fs.writeFile(filePath, JSON.stringify(data, null, 2))
  })

  ipcMain.handle('load-data', async (_, key: string) => {
    const userDataPath = app.getPath('userData')
    const filePath = path.join(userDataPath, `${key}.json`)
    try {
      const data = await fs.readFile(filePath, 'utf-8')
      return JSON.parse(data)
    } catch {
      return null
    }
  })
})

app.on('window-all-closed', () => {
  win = null
  if (process.platform !== 'darwin') app.quit()
})

app.on('second-instance', () => {
  if (win) {
    // Focus on the main window if the user tried to open another
    if (win.isMinimized()) win.restore()
    win.focus()
  }
})

app.on('activate', () => {
  const allWindows = BrowserWindow.getAllWindows()
  if (allWindows.length) {
    allWindows[0].focus()
  } else {
    createWindow()
  }
})
