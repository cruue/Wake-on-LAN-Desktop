import os from 'os'

export interface IPv4Interface {
  name: string
  address: string
}

export function getIPv4Interfaces(): IPv4Interface[] {
  const nets = os.networkInterfaces()
  const results: IPv4Interface[] = []

  for (const [name, infos] of Object.entries(nets)) {
    if (!infos) continue
    for (const info of infos) {
      if (info.family !== 'IPv4') continue
      if (info.internal) continue
      results.push({ name, address: info.address })
    }
  }

  results.sort((a, b) => a.name.localeCompare(b.name) || a.address.localeCompare(b.address))
  return results
}

export function getDefaultIPv4(): string | null {
  const all = getIPv4Interfaces()
  return all.length ? all[0].address : null
}

