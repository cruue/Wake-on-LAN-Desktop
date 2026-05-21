import { useEffect, useMemo, useRef, useState } from 'react'
import { useHostStore } from './store/hosts'
import { Plus, Power, RefreshCw, Trash2, Monitor, Settings, Search, Pencil } from 'lucide-react'
import clsx from 'clsx'
import { useSettingsStore } from './store/settings'
import { SettingsModal } from './components/SettingsModal'
import { ScanModal } from './components/ScanModal'
import type { Host } from './types/electron'

function App() {
  const {
    hosts,
    loadHosts,
    updateHostStatus,
    addHost,
    addHosts,
    removeHost,
    removeHosts,
    updateHost,
  } = useHostStore()
  const { settings, loadSettings } = useSettingsStore()
  const [isScanning, setIsScanning] = useState(false)
  const [showAddModal, setShowAddModal] = useState(false)
  const [showSettings, setShowSettings] = useState(false)
  const [showScan, setShowScan] = useState(false)
  const hostsRef = useRef(hosts)
  const inFlightRef = useRef(false)
  const [search, setSearch] = useState('')
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [editingHostId, setEditingHostId] = useState<string | null>(null)
  
  // Add Host Form State
  const [newHost, setNewHost] = useState({
    name: '',
    mac: '',
    ip: '',
    group: 'Default',
    wolAddress: '',
    wolPort: '',
  })

  useEffect(() => {
    loadHosts()
    loadSettings()
  }, [loadHosts, loadSettings])

  useEffect(() => {
    hostsRef.current = hosts
    setSelected((prev) => {
      const next: Record<string, boolean> = {}
      for (const h of hosts) next[h.id] = !!prev[h.id]
      return next
    })
  }, [hosts])

  const editingHost = useMemo(() => {
    if (!editingHostId) return null
    return hosts.find((h) => h.id === editingHostId) || null
  }, [editingHostId, hosts])

  useEffect(() => {
    if (!editingHost) return
    setNewHost({
      name: editingHost.name,
      mac: editingHost.mac,
      ip: editingHost.ip,
      group: editingHost.group,
      wolAddress: editingHost.wolAddress ?? '',
      wolPort: editingHost.wolPort ? String(editingHost.wolPort) : '',
    })
  }, [editingHost])

  // Polling for status
  useEffect(() => {
    const checkStatus = async () => {
      if (inFlightRef.current) return
      inFlightRef.current = true
      setIsScanning(true)
      for (const host of hostsRef.current) {
        try {
          const isAlive = await window.electronAPI.ping(host.ip)
          updateHostStatus(host.id, isAlive ? 'online' : 'offline')
        } catch {
          updateHostStatus(host.id, 'offline')
        }
      }
      setIsScanning(false)
      inFlightRef.current = false
    }

    const interval = setInterval(checkStatus, settings.pingIntervalMs)
    checkStatus() // Initial check

    return () => clearInterval(interval)
  }, [updateHostStatus, settings.pingIntervalMs])

  const handleWakeHost = async (host: Host) => {
    const address = host.wolAddress || settings.broadcastAddress
    const port = host.wolPort || settings.wolPort
    const localAddress = settings.localAddress || undefined
    await window.electronAPI.wake(host.mac, { address, port, localAddress })
  }

  const selectedIds = useMemo(() => {
    return hosts.filter((h) => selected[h.id]).map((h) => h.id)
  }, [hosts, selected])

  const selectedHosts = useMemo(() => {
    const set = new Set(selectedIds)
    return hosts.filter((h) => set.has(h.id))
  }, [hosts, selectedIds])

  const wakeSelected = async () => {
    for (const h of selectedHosts) {
      await handleWakeHost(h)
    }
  }

  const deleteSelected = () => {
    removeHosts(selectedIds)
  }

  const handleAddHost = (e: React.FormEvent) => {
    e.preventDefault()
    const wolPort = newHost.wolPort ? Number(newHost.wolPort) : undefined
    const wolAddress = newHost.wolAddress ? newHost.wolAddress : undefined

    if (editingHostId) {
      updateHost(editingHostId, {
        name: newHost.name,
        mac: newHost.mac,
        ip: newHost.ip,
        group: newHost.group,
        wolPort,
        wolAddress,
      })
      setEditingHostId(null)
    } else {
      addHost({
        id: crypto.randomUUID(),
        name: newHost.name,
        mac: newHost.mac,
        ip: newHost.ip,
        group: newHost.group,
        wolPort,
        wolAddress,
        status: 'unknown',
      })
    }

    setNewHost({ name: '', mac: '', ip: '', group: 'Default', wolAddress: '', wolPort: '' })
    setShowAddModal(false)
  }

  const filteredHosts = useMemo(() => {
    const q = search.trim().toLowerCase()
    if (!q) return hosts
    return hosts.filter((h) =>
      [h.name, h.ip, h.mac, h.group].some((v) => v.toLowerCase().includes(q)),
    )
  }, [hosts, search])

  const allSelected = useMemo(() => {
    return hosts.length > 0 && hosts.every((h) => selected[h.id])
  }, [hosts, selected])

  const toggleAll = (checked: boolean) => {
    setSelected(() => {
      const next: Record<string, boolean> = {}
      for (const h of hosts) next[h.id] = checked
      return next
    })
  }

  const openCreate = () => {
    setEditingHostId(null)
    setNewHost({ name: '', mac: '', ip: '', group: 'Default', wolAddress: '', wolPort: '' })
    setShowAddModal(true)
  }

  const openEdit = (hostId: string) => {
    setEditingHostId(hostId)
    setShowAddModal(true)
  }

  const importScanResults = (results: { ip: string; mac: string }[]) => {
    const existingIp = new Set(hosts.map((h) => h.ip))
    const existingMac = new Set(hosts.map((h) => h.mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase()))

    const next: Host[] = []
    for (const r of results) {
      const macKey = r.mac.replace(/[^0-9a-fA-F]/g, '').toUpperCase()
      if (existingIp.has(r.ip)) continue
      if (existingMac.has(macKey)) continue
      next.push({
        id: crypto.randomUUID(),
        name: r.ip,
        ip: r.ip,
        mac: r.mac,
        group: 'Default',
        status: 'unknown',
      })
    }
    if (next.length) addHosts(next)
  }

  return (
    <div className="min-h-screen p-8 font-sans">
      <header className="flex justify-between items-center mb-8">
        <div>
          <h1 className="text-2xl font-bold flex items-center gap-2">
            <Monitor className="w-8 h-8 text-blue-600" />
            局域网唤醒助手
          </h1>
          <p className="text-gray-500 text-sm mt-1">管理并唤醒局域网内的设备</p>
        </div>
        <div className="flex gap-3">
          <button
            onClick={() => setShowScan(true)}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
          >
            扫描设备
          </button>
          <button
            onClick={openCreate}
            className="flex items-center gap-2 bg-blue-600 text-white px-4 py-2 rounded-lg hover:bg-blue-700 transition-colors"
          >
            <Plus size={18} /> 添加主机
          </button>
          <button
            onClick={wakeSelected}
            disabled={selectedHosts.length === 0}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors disabled:opacity-50"
          >
            <Power size={18} /> 批量唤醒
          </button>
          <button
            onClick={deleteSelected}
            disabled={selectedHosts.length === 0}
            className="flex items-center gap-2 bg-white border border-gray-200 text-red-600 px-4 py-2 rounded-lg hover:bg-red-50 transition-colors disabled:opacity-50"
          >
            <Trash2 size={18} /> 批量删除
          </button>
          <button
            onClick={() => setShowSettings(true)}
            className="flex items-center gap-2 bg-white border border-gray-200 text-gray-700 px-4 py-2 rounded-lg hover:bg-gray-50 transition-colors"
          >
            <Settings size={18} /> 设置
          </button>
        </div>
      </header>

      <main className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        <div className="p-4 border-b border-gray-100 bg-white flex items-center justify-between gap-3">
          <div className="flex items-center gap-2 w-full max-w-[420px]">
            <Search className="w-4 h-4 text-gray-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full border border-gray-200 rounded-lg px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="搜索主机名称 / IP / MAC / 分组"
            />
          </div>
          <div className="text-xs text-gray-500">已选：{selectedHosts.length} 台</div>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left">
            <thead>
              <tr className="bg-gray-50 border-b border-gray-100">
                <th className="p-4 w-12">
                  <input
                    type="checkbox"
                    checked={allSelected}
                    onChange={(e) => toggleAll(e.target.checked)}
                  />
                </th>
                <th className="p-4 w-16">状态</th>
                <th className="p-4">主机名称</th>
                <th className="p-4">IP地址</th>
                <th className="p-4">MAC地址</th>
                <th className="p-4">分组</th>
                <th className="p-4 text-right">操作</th>
              </tr>
            </thead>
            <tbody>
              {filteredHosts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="p-8 text-center text-gray-400">
                    暂无主机或无匹配结果
                  </td>
                </tr>
              ) : (
                filteredHosts.map((host) => (
                  <tr key={host.id} className="border-b border-gray-50 hover:bg-gray-50/50 transition-colors">
                    <td className="p-4">
                      <input
                        type="checkbox"
                        checked={!!selected[host.id]}
                        onChange={(e) => setSelected((prev) => ({ ...prev, [host.id]: e.target.checked }))}
                      />
                    </td>
                    <td className="p-4">
                      <div className={clsx(
                        "w-3 h-3 rounded-full",
                        host.status === 'online' ? "bg-green-500 shadow-[0_0_8px_rgba(34,197,94,0.4)]" : 
                        host.status === 'offline' ? "bg-gray-300" : "bg-yellow-400"
                      )} />
                    </td>
                    <td className="p-4 font-medium text-gray-900">{host.name}</td>
                    <td className="p-4 text-gray-600 font-mono text-sm">{host.ip}</td>
                    <td className="p-4 text-gray-600 font-mono text-sm">{host.mac}</td>
                    <td className="p-4">
                      <span className="px-2 py-1 bg-gray-100 text-gray-600 text-xs rounded-full">
                        {host.group}
                      </span>
                    </td>
                    <td className="p-4 text-right flex justify-end gap-2">
                      <button
                        onClick={() => openEdit(host.id)}
                        title="编辑"
                        className="p-2 text-gray-600 hover:bg-gray-100 rounded-lg transition-colors"
                      >
                        <Pencil size={18} />
                      </button>
                      <button 
                        onClick={() => handleWakeHost(host)}
                        title="唤醒"
                        className="p-2 text-blue-600 hover:bg-blue-50 rounded-lg transition-colors"
                      >
                        <Power size={18} />
                      </button>
                      <button 
                        onClick={() => removeHost(host.id)}
                        title="删除"
                        className="p-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
                      >
                        <Trash2 size={18} />
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <div className="p-4 border-t border-gray-100 bg-gray-50 flex justify-between items-center text-xs text-gray-500">
          <span>共 {hosts.length} 台设备</span>
          <div className="flex items-center gap-2">
            {isScanning && <RefreshCw className="w-3 h-3 animate-spin" />}
            {isScanning ? '正在检测状态...' : '状态已更新'}
          </div>
        </div>
      </main>

      {/* Simple Modal */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/20 backdrop-blur-sm flex items-center justify-center z-50">
          <div className="bg-white rounded-xl shadow-xl p-6 w-[400px]">
            <h2 className="text-lg font-bold mb-4">{editingHostId ? '编辑主机' : '添加新主机'}</h2>
            <form onSubmit={handleAddHost} className="space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">主机名称</label>
                <input 
                  required
                  value={newHost.name}
                  onChange={e => setNewHost({...newHost, name: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="例如: 开发服务器"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">IP地址</label>
                <input 
                  required
                  value={newHost.ip}
                  onChange={e => setNewHost({...newHost, ip: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="192.168.1.100"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">MAC地址</label>
                <input 
                  required
                  value={newHost.mac}
                  onChange={e => setNewHost({...newHost, mac: e.target.value})}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="AA:BB:CC:DD:EE:FF"
                />
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">分组</label>
                <input
                  value={newHost.group}
                  onChange={(e) => setNewHost({ ...newHost, group: e.target.value })}
                  className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                  placeholder="Default"
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">广播地址(可选)</label>
                  <input
                    value={newHost.wolAddress}
                    onChange={(e) => setNewHost({ ...newHost, wolAddress: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={settings.broadcastAddress}
                  />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">端口(可选)</label>
                  <input
                    value={newHost.wolPort}
                    onChange={(e) => setNewHost({ ...newHost, wolPort: e.target.value })}
                    className="w-full border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-blue-500"
                    placeholder={String(settings.wolPort)}
                    inputMode="numeric"
                  />
                </div>
              </div>
              <div className="flex justify-end gap-3 mt-6">
                <button 
                  type="button"
                  onClick={() => {
                    setShowAddModal(false)
                    setEditingHostId(null)
                    setNewHost({ name: '', mac: '', ip: '', group: 'Default', wolAddress: '', wolPort: '' })
                  }}
                  className="px-4 py-2 text-gray-600 hover:bg-gray-100 rounded-lg"
                >
                  取消
                </button>
                <button 
                  type="submit"
                  className="px-4 py-2 bg-blue-600 text-white rounded-lg hover:bg-blue-700"
                >
                  {editingHostId ? '保存' : '确认添加'}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      <SettingsModal open={showSettings} onClose={() => setShowSettings(false)} />
      <ScanModal
        open={showScan}
        onClose={() => setShowScan(false)}
        existingHosts={hosts}
        options={{
          localAddress: settings.localAddress || undefined,
          rangeStart: settings.scanRangeStart,
          rangeEnd: settings.scanRangeEnd,
          concurrency: settings.scanConcurrency,
        }}
        onImport={importScanResults}
      />
    </div>
  )
}

export default App
