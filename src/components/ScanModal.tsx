import { useCallback, useEffect, useMemo, useState } from 'react'
import type { Host, LanScanResult, LanScanOptions } from '../types/electron'

function normalizeMac(mac: string): string {
  return mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase()
}

export function ScanModal(props: {
  open: boolean
  onClose: () => void
  options: LanScanOptions
  existingHosts: Host[]
  onImport: (results: LanScanResult[]) => void
}) {
  const { open, onClose, options, existingHosts, onImport } = props
  const [loading, setLoading] = useState(false)
  const [results, setResults] = useState<LanScanResult[]>([])
  const [selected, setSelected] = useState<Record<string, boolean>>({})

  const existingKeySet = useMemo(() => {
    const set = new Set<string>()
    for (const h of existingHosts) {
      set.add(`ip:${h.ip}`)
      set.add(`mac:${normalizeMac(h.mac)}`)
    }
    return set
  }, [existingHosts])

  const visibleResults = useMemo(() => {
    return results.map((r) => {
      const macKey = `mac:${normalizeMac(r.mac)}`
      const ipKey = `ip:${r.ip}`
      const exists = existingKeySet.has(macKey) || existingKeySet.has(ipKey)
      return { ...r, exists }
    })
  }, [results, existingKeySet])

  const allSelectableKeys = useMemo(() => {
    return visibleResults.filter((r) => !r.exists).map((r) => `${r.ip}|${r.mac}`)
  }, [visibleResults])

  const selectedCount = useMemo(() => {
    return allSelectableKeys.filter((k) => selected[k]).length
  }, [allSelectableKeys, selected])

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const list = await window.electronAPI.scanLan(options)
      setResults(list)
      const nextSelected: Record<string, boolean> = {}
      for (const item of list) {
        nextSelected[`${item.ip}|${item.mac}`] = false
      }
      setSelected(nextSelected)
    } finally {
      setLoading(false)
    }
  }, [options])

  useEffect(() => {
    if (!open) return
    load()
  }, [open, load])

  if (!open) return null

  const toggleAll = (checked: boolean) => {
    setSelected((prev) => {
      const next = { ...prev }
      for (const key of allSelectableKeys) next[key] = checked
      return next
    })
  }

  const importSelected = () => {
    const picked: LanScanResult[] = []
    for (const r of visibleResults) {
      if (r.exists) continue
      const key = `${r.ip}|${r.mac}`
      if (selected[key]) picked.push({ ip: r.ip, mac: r.mac })
    }
    onImport(picked)
    onClose()
  }

  return (
    <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50">
      <div className="bg-white rounded-xl shadow-xl p-6 w-[720px]">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-lg font-bold">扫描设备</h2>
          <div className="flex items-center gap-2">
            <button
              onClick={load}
              disabled={loading}
              className="px-3 py-1 text-gray-600 hover:bg-gray-100 rounded-lg disabled:opacity-50"
            >
              重新扫描
            </button>
            <button
              onClick={onClose}
              className="px-3 py-1 text-gray-600 hover:bg-gray-100 rounded-lg"
            >
              关闭
            </button>
          </div>
        </div>

        <div className="flex items-center justify-between text-xs text-gray-500 mb-3">
          <span>
            {loading ? '正在扫描中…' : `扫描结果：${results.length} 条`}
          </span>
          <span>可导入：{allSelectableKeys.length} 条，已选：{selectedCount} 条</span>
        </div>

        <div className="border border-gray-200 rounded-lg overflow-hidden">
          <div className="flex items-center justify-between px-3 py-2 bg-gray-50 border-b border-gray-200">
            <label className="flex items-center gap-2 text-sm">
              <input
                type="checkbox"
                onChange={(e) => toggleAll(e.target.checked)}
                disabled={loading || allSelectableKeys.length === 0}
              />
              全选可导入
            </label>
            <button
              onClick={importSelected}
              disabled={selectedCount === 0}
              className="px-3 py-1 bg-blue-600 text-white rounded-lg hover:bg-blue-700 disabled:opacity-50"
            >
              导入已选
            </button>
          </div>
          <div className="max-h-[420px] overflow-auto">
            <table className="w-full text-left text-sm">
              <thead className="sticky top-0 bg-white">
                <tr className="border-b border-gray-100">
                  <th className="p-3 w-16">选择</th>
                  <th className="p-3">IP</th>
                  <th className="p-3">MAC</th>
                  <th className="p-3 w-120">状态</th>
                </tr>
              </thead>
              <tbody>
                {visibleResults.length === 0 && !loading ? (
                  <tr>
                    <td colSpan={4} className="p-6 text-center text-gray-400">
                      未发现可用设备
                    </td>
                  </tr>
                ) : (
                  visibleResults.map((r) => {
                    const key = `${r.ip}|${r.mac}`
                    return (
                      <tr key={key} className="border-b border-gray-50 hover:bg-gray-50/50">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            disabled={r.exists}
                            checked={!!selected[key]}
                            onChange={(e) =>
                              setSelected((prev) => ({ ...prev, [key]: e.target.checked }))
                            }
                          />
                        </td>
                        <td className="p-3 font-mono text-xs text-gray-700">{r.ip}</td>
                        <td className="p-3 font-mono text-xs text-gray-700">{r.mac}</td>
                        <td className="p-3 text-xs">
                          {r.exists ? (
                            <span className="px-2 py-1 bg-gray-100 text-gray-600 rounded-full">
                              已存在
                            </span>
                          ) : (
                            <span className="px-2 py-1 bg-green-50 text-green-700 rounded-full">
                              可导入
                            </span>
                          )}
                        </td>
                      </tr>
                    )
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  )
}
