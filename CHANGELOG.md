# Changelog

All notable changes to this project will be documented in this file.

The format is based on [Keep a Changelog](https://keepachangelog.com/en/1.1.0/),
and this project adheres to [Semantic Versioning](https://semver.org/spec/v2.0.0.html).

## [1.4.1] - 2026-12-18

### Fixed

- The in-game overlay panel now keeps a small gap from the screen edge: its rounded corners stay
  fully visible instead of touching the screen edge.
- The "Done" button in the settings dialog no longer jumps to the middle after toggling display
  items; it stays pinned to the bottom.

## [1.4.0] - 2026-12-03

### Added

- **Desktop float ball** — an optional always-there bubble that turns memory usage into liquid:
  the level rises with usage and drops when released; dragging sloshes and tilts the liquid until
  it settles. Click the ball to free memory (bubble effects with a floating result), with an
  always-on-top toggle; its position is remembered and its look follows the app theme.
- **Liquid-glass look for the float ball** — the body is translucent so the wallpaper shows
  through, a refractive rim traces the glass thickness, and a specular highlight sits at the
  upper left. The liquid shifts color with usage: emerald below 70%, amber at 85%, warning red
  above 90%.
- **Multilingual UI** — Simplified Chinese, Traditional Chinese, English and Japanese, switchable
  in Settings with immediate effect; the app follows the system language on first launch. Window
  title, tray menu, overlay and installer follow the language too, and the installer lets you
  pick a language before installing.

### Changed

- The language picker in Settings is now a dropdown instead of four buttons crammed in one row.
- The update dialog no longer lists release notes; a "View changelog" link opens the matching
  release page on GitHub instead.
- The float ball tooltip is now just "Click to free memory" instead of explaining that it can be dragged.
- Auto memory release now triggers by memory usage percentage, matching the usage shown on the
  home page. The old check used "available memory", which stays high because standby cache counts
  as available, so the threshold was nearly unreachable on machines with plenty of RAM.
- The memory card gains an "Auto release" row showing when auto release last ran and how much
  it freed; running without admin rights now clearly warns that the release was incomplete.

### Fixed

- The "Current version" field in the update dialog always showed `--`; it now shows the real version.

## [1.3.1] - 2026-12-01

### Changed

- **Check for updates moved to the About page** — the title-bar icon was easily mistaken for a
  data refresh; the manual check now lives in its own card on the About page. The automatic
  check at startup is unchanged.

### Fixed

- All home-page panels now update in real time instead of freezing at launch-time values
  (including memory and per-interface network throughput).
- The home page did not follow the refresh interval from settings; changing the setting now
  takes effect immediately.
- The top toolbar (clock and action buttons) is now legible in both dark and light themes.

## [1.3.0] - 2026-11-29

### Added

- **One-click / automatic memory release** — clear the system cache and reclaim memory held by
  idle apps from the toolbar when RAM fills up after long gaming sessions; optionally automated
  with a free-memory threshold (off by default).
- **Liquid-glass UI refresh** — system acrylic window with translucent glass panels over drifting
  colorful glows (both themes); hardware cards become compact metric rows with mini trend charts
  for double the information density; the sidebar becomes a floating glass dock with the theme
  toggle and collapse control moved to the title bar; quitting the app asks for confirmation.
- **Committed-memory metric** — the memory card now shows the total virtual memory reserved by
  all processes against its limit (hover for details); steady growth across match sessions
  signals a leaking game.
- **Live disk I/O** — the storage card now shows real-time read/write throughput.

### Fixed

- A batch of backend issues: FPS smart fallback never taking effect (0 FPS on frame-less
  foreground apps), memory release trimming system processes, and cache cleanup causing
  system-wide stutter when running elevated.

## [1.2.0] - 2026-08-11

### Added

- **1% Low FPS** — the ETW frame monitor now records per-frame timestamps into a ring buffer and
  computes the 99th-percentile frame time (the slowest 1% of frames), converted to FPS the same
  way PresentMon does. Reported only while a foreground game is active (the desktop-fallback mode
  shows `--`); requires the same administrator rights as FPS.
- **GPU memory usage, core clock and power draw** — three new overlay items backed by NVML
  real-time queries (NVIDIA only; other brands show `--`).
- **CPU frequency** — real-time average across cores (MHz) as an overlay item.
- **Disk read/write rates** — PDH `PhysicalDisk(_Total)` counters (English counter paths, immune
  to localized Windows), shown in the overlay as compact `↓x.xM ↑x.xM` (MB/s). The query handle
  is lazily initialized once and reused for the process lifetime (<1 ms per poll).
- **Memory item upgraded** — the overlay now shows used/total RAM in GB alongside the percentage.
- All new items are toggleable in the overlay settings (defaults: 1% Low / VRAM / disk on,
  frequencies & power off); the overlay window size calculation covers the new items.

### Fixed

- **GPU temperature reported from the hot-spot sensor** — the LHM bridge picked the highest GPU
  temperature sensor (`GPU Hot Spot`, typically 10–15 °C above the core), so the overlay always
  showed 70+ °C while Task Manager reported ~59 °C. The bridge now skips hot-spot / junction
  sensors and reports `GPU Core` — the same sensor Task Manager / NVML read.

## [1.1.0] - 2026-08-11

### Added

- **CPU temperature** via WMI (`MSAcpi_ThermalZoneTemperature`, backed by sysinfo components).
  Availability depends on motherboard/BIOS support — laptops and some boards expose a thermal zone,
  while many desktops (e.g. CPUs without iGPU) report nothing and fall back to `N/A`.
  Results are cached (5s on success, 60s on failure) to avoid repeated slow WMI queries.
- **LibreHardwareMonitor (LHM) bridge** — a native (NativeAOT, no .NET runtime needed) sidecar
  process reads CPU/GPU/motherboard temperatures via the PawnIO kernel driver (MSR access).
  Driver-optional design: if PawnIO is installed (run as admin) full CPU/motherboard temps are
  reported; otherwise it gracefully falls back to WMI → `N/A`, and the CPU card shows an
  install-guide hint. The bridge exits automatically when the parent process closes (stdin EOF).
- **Foreground game detection** (`is_game_active` in realtime stats): the overlay now checks whether a
  fullscreen window is in the foreground (kept for future real FPS capture; FPS row stays visible).
- **Real game FPS via ETW** (no injection): a Windows Event Tracing session listens for
  D3D9/DXGI `Present_Start` events and counts frames per second for the **foreground window process**
  (per-game when a fullscreen game is active). If the foreground process emits no frames for 3 s
  (e.g. a browser rendering in GPU child processes), it falls back to the overall desktop frame rate,
  so FPS is always shown — accurate in-game, never inflated by DWM/background processes.
  Safe against anti-cheat systems (no process injection, no memory modification) — same technique
  as NVIDIA FrameView / PresentMon. Requires administrator (or Performance Log Users) privileges.
- **Settings change events**: the Rust backend now emits a `settings-changed` event when settings are
  saved, so the overlay updates instantly instead of polling every second.

### UI / UX

- **Reusable themed checkbox** — new `Checkbox` component (`src/components/ui/Checkbox.tsx`) following
  the app's emerald theme variables, used by the settings dialog.
- **Modal transitions** — `framer-motion` added; settings and update dialogs now animate
  (fade + scale) on open/close.
- **Background-only opacity** — the overlay's transparency setting now affects only the panel
  background (via `--panel-bg-alpha`), while text/values stay fully opaque.
- **Live preview** — settings changes (opacity, display items, refresh interval) sync to the backend
  debounced (150 ms) and apply to the overlay immediately without pressing Save.
- **Four corner positions** — overlay can now be placed at top-left / top-right / bottom-left /
  bottom-right (compact horizontal bar), in addition to the four edge-center positions.
- **Font size setting** — new "文字大小" slider (10–20 px) in the settings dialog; the overlay's
  window size scales automatically with the chosen font size **and the number of enabled display
  items** (width ≈ 28px + 7.0em/item, so content is never clipped).
- Overlay is now positioned closer to the screen edges (margin 20 → 6 px).
- **Network rate auto-scaling** — download speed now formats as KB/s → MB/s → GB/s
  (`src/utils/format.ts`, shared by overlay and monitor page) instead of raw KB numbers.
- **Monitor page layout** — preview and current-config panels merged into a single container that
  fills the full width; the preview keeps a fixed font size (only position / display items / opacity
  are synced), so it never overflows and stays tidy.
- Update dialog now follows the app theme (was hardcoded dark).
- **Splash screen** — a themed startup page (gradient animation, follows dark/light theme from
  `nanostat-theme` storage + system preference) is shown while the main window loads in the
  background; the main window is hidden until React finishes first paint, eliminating the
  startup white flash. Falls back to the main window after 8 s.


### Fixed

- **lhm-bridge popup console window** — the temperature sidecar is a console-subsystem exe, so
  launching it from the GUI app opened a stray cmd window. Fixed on both layers: Rust launches
  the bridge with `CREATE_NO_WINDOW`, and the bridge itself now builds as a Windows GUI
  subsystem (`WinExe`) executable (with a try/catch around `Console.OutputEncoding` for the
  no-console case; stdout piped JSON still works).
- **lhm-bridge resource missing on fresh checkout** — `bundle.resources` references the
  NativeAOT `lhm-bridge.exe`, whose `bin/` output is git-ignored, so `tauri dev/build` failed
  with "resource path doesn't exist" on a new clone. `beforeDevCommand` / `beforeBuildCommand`
  now run `npm run bridge:publish` first (incremental, ~5 s) to build the bridge automatically
  (adds a .NET SDK 8 requirement).
- **Monitor info was hardcoded** — the hardware overview page showed a hardcoded `1920×1080 / 165Hz`
  regardless of the actual monitor. Display info is now queried live via Win32
  `EnumDisplaySettingsW(ENUM_CURRENT_SETTINGS)` (new `display.rs`), so resolution and refresh rate
  always reflect the current monitor (verified: 2560×1440 @ 144Hz).

### Changed

- `get_realtime_stats` now refreshes only CPU usage and memory (via `refresh_cpu_usage()` /
  `refresh_memory()`) instead of a full `refresh_all()`, reducing per-tick overhead.
- Hardware overview is now fetched at low frequency (initial load + manual refresh only); live usage
  values on the home page come from the realtime stats stream.
- GPU empty-state copy updated: AMD/Intel (WMI) basic info is supported, the placeholder no longer
  claims "NVIDIA only".
- Version number is now read dynamically from the app (no more hardcoded `v1.0.0` in the update dialog).

### Fixed

- Settings dialog stale-closure bug: rapid consecutive edits could overwrite earlier unsaved changes
  because handlers captured outdated `localSettings`. A ref now keeps the latest values in sync.
- GPU card empty-state text was misleading ("暂不支持非 NVIDIA 显卡" although AMD/Intel basics work).
- `Cargo.toml` version was out of sync with `tauri.conf.json` / `package.json` (0.1.0 vs 1.0.0);
  all three are now aligned.

### Docs

- Rewrote `README.md` (English, concise) and `README-zh.md` (Chinese), cross-linking both.
- Added `CHANGELOG-zh.md` (Chinese changelog) mirroring this file.
- Added `LICENSE` (MIT).

## [1.0.0] - 2026-01-27

### Added

- Initial release: hardware overview (CPU/GPU/memory/disk/network), in-game overlay monitor,
  system tray, theme switching, update checker.
