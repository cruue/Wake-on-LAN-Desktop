# Wake-on-LAN Desktop

A desktop tool for waking devices on your local network via Wake-on-LAN magic packets. Built with Electron + React + TypeScript.

[中文文档](#中文文档) | [English](#english)

---

## Features

- **Wake devices** — Send WOL magic packets to single or multiple hosts
- **Status monitoring** — Periodic ping to show online/offline status with color indicators
- **LAN scanner** — Scan subnet and import devices from ARP table
- **Multi-NIC support** — Choose which network interface to send from
- **Host management** — Add, edit, delete, group, search, and batch operations
- **Customizable** — Configurable broadcast address, port, scan range, and detection interval
- **Persistent storage** — Host list and settings saved locally

## Screenshot

<!-- TODO: Add screenshot -->

## Quick Start

### Prerequisites

- Node.js >= 18
- npm

### Development

```bash
npm install
npm run dev
```

### Build

```bash
npm run build
```

### Package (Windows installer)

```bash
npm run package
```

> On Windows, electron-builder may fail due to symlink permissions. Run as Administrator or enable Developer Mode.

## Commands

| Command | Description |
|---------|-------------|
| `npm run dev` | Start Vite dev server + Electron |
| `npm run build` | TypeScript check + Vite build |
| `npm run check` | TypeScript type check (no emit) |
| `npm run lint` | ESLint |
| `npm run package` | Build + package as installer |

## Architecture

```
electron/
  main.ts              # Electron main process, IPC handlers
  preload.ts           # Context bridge (window.electronAPI)
  services/
    wol.ts             # Build & send UDP magic packets
    ping.ts            # Platform-specific ping
    net.ts             # Enumerate local IPv4 interfaces
    scan.ts            # Subnet ping + ARP table parsing

src/
  App.tsx              # Single-page main view
  pages/Home.tsx       # Home page layout
  components/          # Modals (Scan, Settings, etc.)
  store/               # Zustand stores (hosts, settings)
  types/electron.d.ts  # TypeScript interfaces
```

**IPC flow:** Renderer calls `window.electronAPI.method()` → preload forwards via `ipcRenderer.invoke()` → main handles in `ipcMain.handle()` → delegates to service → returns result.

## WOL Prerequisites (Target Machine)

1. BIOS/UEFI has Wake-on-LAN enabled
2. Network adapter driver supports WOL (check adapter advanced properties)
3. Disable Windows Fast Startup (Settings > Power > Choose what the power buttons do)
4. Connected via Ethernet (most wireless adapters don't support WOL when powered off)

## Troubleshooting

**Target doesn't wake up:**
- Verify the MAC address is the wired adapter's physical address (not Wi-Fi)
- Confirm WOL is enabled in BIOS and network adapter settings
- Disable Windows Fast Startup
- For cross-subnet, use a directed broadcast address (e.g. `192.168.10.255`)

**Status always shows offline:**
- Check if the target IP is reachable via ping from the host machine
- Target firewall may be blocking ICMP Echo requests
- In DHCP environments, consider static IP or DHCP reservation

**LAN scan finds no devices:**
- Scan relies on ARP table — devices that haven't communicated recently may not appear
- Try increasing scan range or concurrency in settings
- VLAN or wireless isolation may prevent ARP discovery

## Tech Stack

- **Electron** — Desktop shell
- **React 18** — UI
- **TypeScript** — Type safety
- **Vite** — Build tool
- **Tailwind CSS** — Styling
- **Zustand** — State management

## License

MIT

---

# 中文文档

局域网魔包唤醒工具 — 通过 Wake-on-LAN 魔术包唤醒局域网内的设备。适用于在公司常开 Windows 主机上运行，远程唤醒其他电脑。

## 功能

- 单机/批量唤醒 — 发送 WOL 魔术包
- 状态检测 — 周期性 Ping，绿灯在线 / 灰灯离线 / 黄灯未知
- 局域网扫描 — 扫描子网并从 ARP 表导入设备
- 多网卡适配 — 可选择从哪张网卡发送
- 主机管理 — 添加、编辑、删除、分组、搜索、批量操作
- 可配置 — 广播地址、端口、扫描范围、检测间隔
- 本地持久化 — 主机列表与设置保存到本地

## 快速开始

```bash
npm install
npm run dev
```

打包为 Windows 安装程序：

```bash
npm run package
```

## 目标电脑要求

1. BIOS/UEFI 已开启 Wake-on-LAN
2. 网卡驱动支持 WOL（在网卡高级属性中检查）
3. 关闭 Windows 快速启动（设置 > 电源 > 选择电源按钮的功能）
4. 使用有线网络连接（多数无线网卡不支持关机唤醒）

## 常见问题

**唤醒后目标未开机：** 确认 MAC 地址为有线网卡的物理地址，BIOS 和网卡均已开启 WOL，Windows 快速启动已关闭。

**状态一直离线：** 确认目标 IP 可 Ping 通，检查目标防火墙是否拦截 ICMP。

**扫描不到设备：** 扫描依赖 ARP 表，未通信的设备可能不显示。可尝试增大扫描范围或并发数。
