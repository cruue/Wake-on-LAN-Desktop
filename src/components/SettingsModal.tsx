import { useEffect, useState } from 'react'
import { useSettingsStore } from '../store/settings'
import type { IPv4Interface } from '../types/electron'

export function SettingsModal(props: {
  open: boolean
  onClose: () => void
}) {
  const { open, onClose } = props
  const { settings, setSettings } = useSettingsStore()
  const [interfaces, setInterfaces] = useState<IPv4Interface[]>([])

  useEffect(() => {
    if (!open) return
    ;(async () => {
      try {
        const list = await window.electronAPI.getIPv4Interfaces()
        setInterfaces(list)
      } catch {
        setInterfaces([])
      }
    })()
  }, [open])

  if (!open) return null

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-[520px]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">设置</h2>
          <button
            onClick={onClose}
            className="px-3 py-1 text-gray-600 hover:bg-gray-100 rounded-lg"
          >
            关闭
          </button>
        </div>

        <div className="space-y-4">
          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">默认广播地址</label>
              <input
                value={settings.broadcastAddress}
                onChange={(e) => setSettings({ broadcastAddress: e.target.value })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="255.255.255.255"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">默认端口</label>
              <input
                value={String(settings.wolPort)}
                onChange={(e) => setSettings({ wolPort: Number(e.target.value) || 9 })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                placeholder="9"
                inputMode="numeric"
              />
            </div>
          </div>

          <div>
            <label className="block text-sm font-medium text-gray-700 mb-1">发送网卡 (本机 IPv4)</label>
            <select
              value={settings.localAddress ?? ''}
              onChange={(e) => setSettings({ localAddress: e.target.value ? e.target.value : null })}
              className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
            >
              <option value="">自动选择</option>
              {interfaces.map((it) => (
                <option key={`${it.name}|${it.address}`} value={it.address}>
                  {it.name} - {it.address}
                </option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">状态检测间隔 (ms)</label>
              <input
                value={String(settings.pingIntervalMs)}
                onChange={(e) => setSettings({ pingIntervalMs: Number(e.target.value) || 5000 })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                inputMode="numeric"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">扫描并发</label>
              <input
                value={String(settings.scanConcurrency)}
                onChange={(e) => setSettings({ scanConcurrency: Number(e.target.value) || 50 })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                inputMode="numeric"
              />
            </div>
          </div>

          <div className="grid grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">扫描范围起始</label>
              <input
                value={String(settings.scanRangeStart)}
                onChange={(e) => setSettings({ scanRangeStart: Number(e.target.value) || 1 })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                inputMode="numeric"
              />
            </div>
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1">扫描范围结束</label>
              <input
                value={String(settings.scanRangeEnd)}
                onChange={(e) => setSettings({ scanRangeEnd: Number(e.target.value) || 254 })}
                className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                inputMode="numeric"
              />
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}

