# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Project Overview

Wake-on-LAN (WOL) desktop tool for sending magic packets to wake devices on a local network. Built with Electron + React + TypeScript + Vite.

## Commands

```bash
# Development (starts Vite dev server + Electron together)
npm run dev

# Type check (no emit)
npm run check

# Lint
npm run lint

# Build (tsc + vite build)
npm run build

# Package as Windows installer (requires admin or Developer Mode for symlinks)
npm run package
```

No test runner is configured.

## Architecture

The app follows Electron's two-process model with IPC bridging:

**Renderer (`src/`)** — React SPA with Tailwind CSS. All UI state lives in Zustand stores (`src/store/`), persisted to Electron's userData directory via IPC calls. `App.tsx` is the single-page main view (no router).

**Main (`electron/`)** — Node.js process handling system operations. `main.ts` creates the window and registers IPC handlers. `electron/preload.ts` exposes the narrow `window.electronAPI` bridge (context isolation enabled, node integration disabled).

**Services (`electron/services/`)** — The actual network logic:
- `wol.ts` — Builds and sends UDP magic packets (6x FF header + 16x MAC payload)
- `ping.ts` — Spawns platform-specific `ping` process, checks for "TTL=" in output
- `net.ts` — Enumerates local IPv4 network interfaces via `os.networkInterfaces()`
- `scan.ts` — Pings a subnet range concurrently, then reads `arp -a` to extract IP/MAC pairs

**IPC flow**: Renderer calls `window.electronAPI.method()` → preload forwards via `ipcRenderer.invoke()` → main handles in `ipcMain.handle()` → delegates to service → returns result.

**Data persistence**: Host list and settings are saved as JSON files in Electron's `userData` path (`hosts.json`, `settings.json`).

## Key Interfaces

Types are defined in `src/types/electron.d.ts` — `Host`, `WakeOptions`, `LanScanOptions`, `LanScanResult`, `IPv4Interface`, and the `IElectronAPI` bridge contract. The `Window.electronAPI` global declaration lives there too.

## Path Aliases

`@/*` maps to `./src/*` (configured in `tsconfig.json` and `vite.config.ts`).

## Styling

Tailwind CSS v3 with default config. Utility `cn()` helper in `src/lib/utils.ts` combines `clsx` + `tailwind-merge`. Components use inline Tailwind classes directly (no component library).

## Important Notes

- `strict: false` in tsconfig — TypeScript strict mode is off
- The app targets Windows primarily (ping/arp commands use Windows syntax; ping cross-platform fallback exists)
- No devtools in production build (commented out in `main.ts`)
- The `dist/` directory contains a pre-built Windows installer (`trae-project Setup 0.0.0.exe`)
