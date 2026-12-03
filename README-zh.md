# NanoStat

<p align="center">
  <img src="./public/assets/show.png" alt="NanoStat 截图" width="720">
</p>

<p align="center">
  <a href="https://github.com/Chunyu33/nano-stat/releases"><img src="https://img.shields.io/badge/version-1.1.0-blue.svg" alt="版本"></a>
  <img src="https://img.shields.io/badge/Tauri-2.x-24C8DB?logo=tauri&logoColor=white" alt="Tauri">
  <img src="https://img.shields.io/badge/Rust-2021-000000?logo=rust&logoColor=white" alt="Rust">
  <img src="https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=0B1B2B" alt="React">
  <img src="https://img.shields.io/badge/TypeScript-5.8-3178C6?logo=typescript&logoColor=white" alt="TypeScript">
  <img src="https://img.shields.io/badge/TailwindCSS-4-38BDF8?logo=tailwindcss&logoColor=white" alt="TailwindCSS">
  <img src="https://img.shields.io/badge/License-MIT-yellow.svg" alt="License: MIT">
</p>

<p align="center">
  <a href="README.md">English</a> | <b>简体中文</b>
</p>

一款轻量、现代的 Windows 桌面硬件监控工具 —— 实时硬件信息展示与游戏内悬浮监控面板（类似游戏++ 的监控体验）。

## 功能特性

- **硬件概览** — CPU / GPU / 内存 / 磁盘 / 网络信息卡片化展示，带实时图表
- **游戏内悬浮监控** — 透明置顶面板；8 个位置可选（四边中间 + 四角），可配置显示项、刷新间隔、仅背景透明（文字始终清晰）
- **智能 FPS 栏** — ETW 无注入采集真实帧率（反作弊安全）；按前台窗口进程统计（全屏游戏即游戏帧率），
  前台进程无帧时回退桌面整体帧率，全程可见且不被后台进程拉高
- **内存释放** — 一键清理系统缓存并回收闲置程序占用的内存；可选自动释放：可用内存低于阈值时触发（默认关闭）
- **桌面悬浮球** — 可在设置中开启的常驻小球：内存占用化作球内液体，占用上涨液面升高、
  释放后液面回落；拖动时液体会晃动、倾斜，松手慢慢荡平。点击小球即可释放（气泡特效 +
  浮动结果提示），支持始终置顶，位置自动记忆
- **GPU 广泛支持** — NVIDIA 走 NVML（完整遥测）；AMD / Intel 走 WMI（基础信息）
- **CPU 温度** — 开箱即用 WMI 热区；可选安装 PawnIO 内核驱动（管理员运行）后，
  通过 LibreHardwareMonitor 桥接读取完整的 MSR 级 CPU/主板温度
- **体验细节** — 自定义标题栏、可收缩侧边栏、深色/浅色主题、系统托盘
- **多语言** — 简体中文 / 繁體中文 / English / 日本語，设置里随时切换、立即生效；首次启动跟随系统语言

## 快速开始

环境要求：Windows 10/11、Node.js 18+、Rust 1.70+、.NET SDK 8（编译 lhm-bridge 温度采集桥，NativeAOT）。

```bash
# 安装依赖
npm install

# 开发模式（Tauri）
npm run tauri dev

# 构建发布版本
npm run tauri build
```

> 如需完整的 NVIDIA 遥测数据，请安装官方显卡驱动（保证 NVML 可用）。

## 技术栈

- **前端**：React 19、TypeScript、TailwindCSS、Radix UI、Recharts
- **桌面框架**：Tauri 2
- **后端**：Rust —— sysinfo、systemstat、nvml-wrapper、wmi

## 文档

- [English README](./README.md)
- [更新日志](./CHANGELOG-zh.md) · [Changelog](./CHANGELOG.md)

## 贡献

欢迎提交 Bug 反馈、功能建议和 PR。建议先开 Issue 讨论方向，再提交 PR。

## 许可证

[MIT](./LICENSE)
