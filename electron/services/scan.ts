import { execFile } from 'child_process'
import { pingHost } from './ping'
import { getDefaultIPv4 } from './net'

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

function ipPrefix(ip: string): string | null {
  const parts = ip.split('.')
  if (parts.length !== 4) return null
  return `${parts[0]}.${parts[1]}.${parts[2]}.`
}

function parseArpTable(output: string): LanScanResult[] {
  const results: LanScanResult[] = []
  const lines = output.split(/\r?\n/)

  for (const line of lines) {
    const m = line.match(/\b(\d{1,3}(?:\.\d{1,3}){3})\b\s+([0-9a-fA-F-]{17})\s+/)
    if (!m) continue
    const ip = m[1]
    const macRaw = m[2]
    const mac = macRaw.replace(/-/g, ':').toUpperCase()
    results.push({ ip, mac })
  }

  const uniq = new Map<string, LanScanResult>()
  for (const r of results) {
    const key = `${r.ip}|${r.mac}`
    if (!uniq.has(key)) uniq.set(key, r)
  }
  return Array.from(uniq.values())
}

function arpAll(): Promise<LanScanResult[]> {
  return new Promise((resolve, reject) => {
    execFile('arp', ['-a'], { windowsHide: true }, (error, stdout) => {
      if (error) {
        reject(error)
        return
      }
      resolve(parseArpTable(stdout))
    })
  })
}

async function pingRange(prefix: string, start: number, end: number, concurrency: number) {
  const ips: string[] = []
  for (let i = start; i <= end; i++) ips.push(`${prefix}${i}`)

  let index = 0
  const workers: Promise<void>[] = []

  const worker = async () => {
    while (true) {
      const i = index
      index += 1
      if (i >= ips.length) break
      await pingHost(ips[i])
    }
  }

  for (let i = 0; i < concurrency; i++) {
    workers.push(worker())
  }

  await Promise.all(workers)
}

export async function scanLan(options?: LanScanOptions): Promise<LanScanResult[]> {
  const local = options?.localAddress || getDefaultIPv4()
  if (!local) return []

  const prefix = ipPrefix(local)
  if (!prefix) return []

  const rangeStart = Number.isFinite(options?.rangeStart) ? (options!.rangeStart as number) : 1
  const rangeEnd = Number.isFinite(options?.rangeEnd) ? (options!.rangeEnd as number) : 254
  const concurrency = Number.isFinite(options?.concurrency) ? (options!.concurrency as number) : 50

  const start = Math.max(1, Math.min(254, rangeStart))
  const end = Math.max(1, Math.min(254, rangeEnd))
  const begin = Math.min(start, end)
  const finish = Math.max(start, end)
  const conc = Math.max(1, Math.min(200, concurrency))

  await pingRange(prefix, begin, finish, conc)
  const table = await arpAll()

  const filtered = table.filter((r) => r.ip.startsWith(prefix))
  filtered.sort((a, b) => a.ip.localeCompare(b.ip))
  return filtered
}

