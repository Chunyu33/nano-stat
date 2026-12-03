# NanoStat

<p align="center">
  <img src="./public/assets/show.png" alt="NanoStat Screenshot" width="720">
</p>

<p align="center">
  <a href="https://github.com/Chunyu33/nano-stat/releases"><img src="https://img.shields.io/badge/version-1.1.0-blue.svg" alt="Version"></a>
  <img src="https://img.shields.io/badge/Tauri-2.x-24C8DB?logo=tauri&logoColor=white" alt="Tauri">
  <img src="https://img.shields.io/badge/Rust-2021-000000?logo=rust&logoColor=white" alt="Rust">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0B1B2B" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/TailwindCSS-4-38BDF8?logo=tailwindcss&logoColor=white" alt="TailwindCSS">
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT">
</p>

<p align="center">
  <b>English</b> | <a href="README-zh.md">简体中文</a>
</p>

A lightweight, modern desktop hardware monitoring tool for Windows — real-time hardware stats and an in-game overlay, inspired by GamePP-style monitoring.

## Features

- **Hardware overview** — CPU / GPU / memory / disk / network cards with live charts
- **In-game overlay** — transparent, always-on-top monitor; 8 positions (edge-center + four corners), configurable display items, refresh interval, and background-only opacity (text stays sharp)
- **Smart FPS item** — real game FPS via ETW (no injection, anti-cheat safe); counts the foreground
  window process (per-game when a fullscreen game is active), falls back to desktop frame rate when
  the foreground process emits no frames — always shown, never inflated by background processes
- **Memory release** — one-click cleanup of the system cache and memory held by idle apps;
  optional auto-release when free memory drops below a threshold (off by default)
- **Desktop float ball** — an optional always-there bubble that turns memory usage into liquid:
  the level rises with usage and drops when released; dragging sloshes and tilts the liquid until
  it settles. Click the ball to free memory (bubble effects with a floating result), with an
  always-on-top toggle; its position is remembered
- **Wide GPU support** — NVIDIA via NVML (full telemetry); AMD / Intel via WMI (basic info)
- **CPU temperature** — WMI thermal zone out of the box; with the optional PawnIO kernel driver
  (run as admin) full MSR-based CPU/motherboard temps via the LibreHardwareMonitor bridge
- **Polish** — custom title bar, collapsible sidebar, dark/light themes, system tray
- **Multilingual** — Simplified Chinese / Traditional Chinese / English / Japanese, switchable in
  Settings with immediate effect; follows the system language on first launch

## Getting Started

Prerequisites: Windows 10/11, Node.js 18+, Rust 1.70+, .NET SDK 8 (builds the lhm-bridge
temperature sidecar via NativeAOT; `npm run tauri dev/build` publishes it automatically).

```bash
# Install dependencies
npm install

# Development (Tauri)
npm run tauri dev

# Production build
npm run tauri build
```

> For full NVIDIA telemetry, install the official GPU driver (NVML enabled).

## Tech Stack

- **Frontend**: React 19, TypeScript, TailwindCSS, Radix UI, Recharts
- **Desktop**: Tauri 2
- **Backend**: Rust — sysinfo, systemstat, nvml-wrapper, wmi

## Documentation

- [简体中文文档](./README-zh.md)
- [Changelog](./CHANGELOG.md) · [更新日志](./CHANGELOG-zh.md)

## Contributing

Bug reports, feature suggestions, and PRs are welcome. Open an issue first to discuss direction, then submit a PR.

## License

[MIT](./LICENSE)
