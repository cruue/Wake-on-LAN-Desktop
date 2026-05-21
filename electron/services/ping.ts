import { execFile } from 'child_process'
import os from 'os'

export function pingHost(ip: string): Promise<boolean> {
  return new Promise((resolve) => {
    // Windows: -n 1 (count), -w 1000 (timeout ms)
    // Linux/Mac: -c 1 (count), -W 1 (timeout s)
    const platform = os.platform()
    const args =
      platform === 'win32'
        ? ['-n', '1', '-w', '1000', ip]
        : ['-c', '1', '-W', '1', ip]

    execFile('ping', args, { windowsHide: true }, (error, stdout) => {
      // Exit code 0 means success (reply received)
      // However, sometimes ping returns 0 even if "Destination host unreachable" (depending on impl),
      // but usually standard ping returns 1 on timeout/unreachable.
      // We can also check stdout for "TTL=" to be sure.
      
      if (error) {
        resolve(false)
        return
      }

      // Double check output contains "TTL=" (Windows) or "ttl=" (Linux) just to be safe from "Destination host unreachable" which might have code 0 on some systems
      const isAlive = stdout.toLowerCase().includes('ttl=')
      resolve(isAlive)
    })
  })
}
