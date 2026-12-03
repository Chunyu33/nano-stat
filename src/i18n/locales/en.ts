/**
 * English copy
 * Count strings use real plural forms; everything else follows US English UI conventions.
 */

import type { MessageTree } from '../types';
import type { zhCN } from './zh-CN';

export const en: MessageTree<typeof zhCN> = {
  app: {
    title: 'NanoStat Hardware Monitor',
  },

  nav: {
    hardware: 'Hardware',
    monitor: 'In-Game Overlay',
    about: 'About',
  },

  titlebar: {
    expandSidebar: 'Expand sidebar',
    collapseSidebar: 'Collapse sidebar',
    theme: (p: Record<string, string | number>) => `Theme: ${p.name} (click to switch)`,
    themeDark: 'Dark',
    themeLight: 'Light',
    themeSystem: 'System',
    settings: 'Settings',
    minimize: 'Minimize',
    maximize: 'Maximize',
    restore: 'Restore',
    close: 'Close',
  },

  sidebar: {
    expand: 'Click to expand',
    exit: 'Quit',
  },

  common: {
    refresh: 'Refresh',
    loading: 'Loading...',
    done: 'Done',
    cancel: 'Cancel',
    close: 'Close',
    copy: 'Copy',
    copied: 'Copied',
  },

  home: {
    release: 'Free memory',
    releasing: 'Freeing...',
    releaseTitle: 'Clears system cache and reclaims memory held by idle programs',
    released: (p: Record<string, string | number>) => `Freed ${p.gb} GB ✓`,
    releasedNothing: 'Release ran, but there was nothing left to reclaim',
    limited: (p: Record<string, string | number>) => `Limited: ${p.reason}`,
    failed: (p: Record<string, string | number>) => `Failed: ${p.reason}`,
    adminHint: 'Run as administrator to free more memory',
    loadFailed: 'Failed to read hardware information',
  },

  overview: {
    title: 'Hardware Overview',
    copyTitle: 'Copy hardware info',
    cpu: 'CPU',
    gpu: 'GPU',
    memory: 'Memory',
    storage: 'Storage',
    display: 'Display',
    primaryDisplay: 'Primary display',
    cores: 'Cores',
    threads: 'Threads',
    frequency: 'Frequency',
    usage: 'Usage',
    vram: 'VRAM',
    vramUsed: (p: Record<string, string | number>) => `(${p.percent}% used)`,
    bus: 'Bus',
    driver: 'Driver',
    used: 'Used',
    available: 'Available',
    capacity: 'Capacity',
    resolution: 'Resolution',
    refreshRate: 'Refresh rate',
    expand: 'Show more',
  },

  cpu: {
    title: 'CPU',
    usage: 'Usage',
    temp: 'Temp',
    cores: 'Cores',
    threads: 'Threads',
    frequency: 'Frequency',
    driverHint: 'Install {driver} (admin required), then restart the app to read CPU temperature',
  },

  gpu: {
    title: 'GPU',
    none: 'No usable GPU detected',
    noneDetail: 'No graphics card detected. Check that its driver is installed correctly.',
    usage: 'Usage',
    vram: 'VRAM',
    vramValue: (p: Record<string, string | number>) => `${p.used} / ${p.total} GB (${p.percent}%)`,
    temp: 'Temp',
    power: 'Power',
    coreClock: 'Core clock',
    bus: 'Bus',
  },

  memory: {
    title: 'Memory',
    usage: 'Usage',
    used: 'Used',
    available: 'Available',
    commit: 'Committed',
    autoRelease: 'Auto free',
    autoFreed: (p: Record<string, string | number>) => `Freed ${p.gb} GB`,
    autoNone: 'Nothing freed',
    autoNever: 'Never triggered',
    commitTooltip: (p: Record<string, string | number>) =>
      `Committed memory (shown as "Committed" in Task Manager): the total memory all programs have asked the system for. ` +
      `Currently ${p.used}G, ${p.limitExplain}. When physical memory runs out, the excess goes to the page file. ` +
      `A value that keeps climbing while a game runs is a sign of a memory leak (some games climb round after round until they stutter, error out or crash) — restarting the game resets it.`,
    limitByPagefile: (p: Record<string, string | number>) =>
      `the ${p.limit}G limit = ${p.ram}G of RAM + about ${p.pagefile}G of page file`,
    limitNoPagefile: 'the limit is close to physical memory (page file disabled or very small)',
    autoTipOn:
      'Last automatic memory release. Runs when memory usage reaches the threshold in Settings (10-minute cooldown). Completed normally.',
    autoTipAdmin:
      'Last automatic memory release. Runs when memory usage reaches the threshold in Settings (10-minute cooldown). The standby list could not be purged this time: that requires running as administrator.',
    autoTipOff:
      'Once "Auto memory release" is on, it runs when memory usage reaches the threshold in Settings (10-minute cooldown). It has not triggered since this launch.',
  },

  disk: {
    title: 'Storage',
    count: (p: Record<string, string | number>) => `${p.count} ${p.count === 1 ? 'drive' : 'drives'}`,
    read: 'Read',
    write: 'Write',
  },

  network: {
    title: 'Network',
    count: (p: Record<string, string | number>) =>
      `${p.count} ${p.count === 1 ? 'interface' : 'interfaces'}`,
    download: 'Down',
    upload: 'Up',
    total: (p: Record<string, string | number>) => `Total: ${p.value}`,
  },

  panel: {
    cpu: 'CPU',
    gpu: 'GPU',
    cpuTemp: 'CPU Temp',
    gpuTemp: 'GPU Temp',
    memory: 'Memory',
    network: 'Network',
    fps: 'FPS',
    fpsLow: '1% Low',
    vram: 'VRAM',
    disk: 'Disk',
    cpuFreq: 'CPU Clock',
    gpuFreq: 'GPU Clock',
    gpuPower: 'GPU Power',
  },

  monitor: {
    title: 'In-Game Overlay',
    subtitle: 'Show hardware performance on top of your game in real time',
    preview: 'Overlay preview',
    refreshPreview: 'Refresh preview',
    refreshPreviewTitle: 'Reload preview settings',
    screenArea: 'Game area',
    currentConfig: 'Current configuration',
    status: 'Status',
    enabled: 'Enabled',
    disabled: 'Disabled',
    position: 'Position',
    interval: 'Refresh interval',
    opacity: 'Background opacity',
    fontSize: 'Text size',
    items: 'Items shown',
    helpTitle: 'How do I change these?',
    helpBody:
      'Click "Settings" in the title bar to adjust position, items, refresh interval, opacity and text size. Changes apply to the overlay immediately.',
    intervalValue: (p: Record<string, string | number>) => (p.ms === 500 ? '500ms' : `${p.sec}s`),
  },

  position: {
    TopLeft: 'Top left',
    TopCenter: 'Top center',
    TopRight: 'Top right',
    LeftCenter: 'Left center',
    RightCenter: 'Right center',
    BottomLeft: 'Bottom left',
    BottomCenter: 'Bottom center',
    BottomRight: 'Bottom right',
  },

  settings: {
    title: 'Settings',
    done: 'Done',
    overlay: {
      title: 'In-game overlay',
      desc: 'Show a hardware monitor over your game, docked to an edge or a corner',
      position: 'Position',
      items: 'Items shown',
      interval: 'Refresh interval',
      intervalHint: 'How often the overlay and dashboard refresh. Faster feels more live but costs a little more',
      opacity: 'Background opacity',
      opacityHint: 'Only the panel background fades; text and values stay fully readable',
      fontSize: 'Overlay text size',
      fontSizeHint: 'Metric text size inside the overlay (10-20px). The window resizes to fit',
    },
    memory: {
      title: 'Memory release',
      desc: 'Clears system cache and idle process memory in one click; can also run automatically when memory runs low',
      threshold: 'Trigger threshold',
      thresholdHint:
        'Releases memory when usage reaches this value (same reading as the dashboard, 10-minute cooldown). You can also free memory manually from the memory card on the hardware page',
    },
    floatball: {
      title: 'Desktop ball',
      desc: 'A liquid memory ball that lives on your desktop: shows usage in real time, click it to free memory',
      top: 'Always on top',
      topHint: 'Keeps the ball above every window; when off, fullscreen apps will cover it',
      size: 'Ball size',
      sizeHint: 'Ball diameter (64-160px). The readout and liquid scale with it; applies immediately',
    },
    language: {
      title: 'Language',
      desc: 'Interface language. Changes apply immediately',
    },
  },

  item: {
    cpu: 'CPU usage',
    cpu_temp: 'CPU temp',
    gpu: 'GPU usage',
    gpu_temp: 'GPU temp',
    memory: 'Memory usage',
    network: 'Network speed',
    fps: 'Frame rate (FPS)',
    fps_1pct: '1% low FPS',
    vram: 'VRAM usage',
    disk: 'Disk activity',
    cpu_freq: 'CPU clock',
    gpu_freq: 'GPU clock',
    gpu_power: 'GPU power',
  },

  interval: {
    ms500: '500ms',
    s1: '1s',
    s2: '2s',
    s5: '5s',
  },

  about: {
    desc1:
      'NanoStat is a lightweight Windows hardware monitor. Check CPU, GPU, memory, disk and network status on your desktop, or open a customizable overlay in-game to watch usage, temperature, network speed and FPS in real time.',
    desc2:
      'Note: some temperature, power and FPS readings depend on your hardware, drivers and system permissions. If a value shows N/A, refresh first or check the related driver.',
    version: 'Version',
    updated: 'Last update',
    license: 'License',
    reading: 'Loading...',
    updateTitle: 'Updates',
    updateDesc: 'Check for a new version manually and install it right away. The app also checks once at startup.',
    developer: 'Developer',
    githubDesc: 'Feature requests, bug reports and source code',
    email: 'Email',
    emailDesc: 'Private feedback, business inquiries and anything else',
    bilibili: "Bilibili · Evan's Pixel Space",
    bilibiliDesc: 'Updates, tutorials and demos',
    douyin: "Douyin · Evan's Pixel Space",
    douyinDesc: 'Updates, tutorials and demos',
    donate: 'Support the author',
    donateDesc: "If this project helps you, you can buy the author a coffee ☕ It's entirely optional — thank you!",
    donateTip: (p: Record<string, string | number>) => `Scan with ${p.channel} to support this project 🎉`,
    enlarge: (p: Record<string, string | number>) => `Click to enlarge ${p.channel}`,
    wechat: 'WeChat',
    alipay: 'Alipay',
    copyright: (p: Record<string, string | number>) => `Copyright © ${p.year} NanoStat. All rights reserved.`,
  },

  update: {
    check: 'Check for updates',
    checking: 'Checking...',
    latest: "You're up to date ✓",
    failed: 'Update check failed. Please try again later',
    portableTitle: 'Manual download for the portable version',
    newVersion: 'New version available',
    portableNotice: "The portable version can't update itself",
    portableDesc: 'Download the latest version from one of the channels below and replace the files.',
    githubDesc: 'Official releases · installers and portable builds',
    pan: 'Quark Drive',
    panDesc: 'Mirror for users in mainland China · no login required',
    newVer: 'New version',
    currentVer: 'Current version',
    changelog: 'View changelog',
    tip: 'Updating is recommended for the best experience and new features. Packages are signed and verified.',
    later: 'Remind me later',
    install: 'Update now',
    downloading: 'Downloading...',
  },

  exit: {
    title: 'Quit',
    body: "Quit NanoStat? You'll need to launch it again to reopen it.",
    confirm: 'Quit',
  },

  floatball: {
    hint: 'Click to free memory',
    releasing: 'Freeing',
    limited: 'Limited',
    admin: 'Admin',
    failed: 'Failed',
    none: 'Nothing to free',
  },

  error: {
    memclean: {
      ntdll: 'Failed to load ntdll.dll',
      missing: 'Memory cleanup interface not found',
      denied: 'The system rejected the memory cleanup request',
    },
  },

  text: {
    header: '=== Hardware Info ===',
    cpu: '[CPU]',
    gpu: '[GPU]',
    memory: '[Memory]',
    storage: '[Storage]',
    display: '[Display]',
    model: 'Model',
    coreThread: (p: Record<string, string | number>) => `${p.cores} cores / ${p.threads} threads`,
    frequency: 'Frequency',
    usage: 'Usage',
    vram: 'VRAM',
    driverVersion: 'Driver version',
    type: 'Type',
    capacity: 'Capacity',
    used: 'Used',
    available: 'Available',
    resolution: 'Resolution',
    refreshRate: 'Refresh rate',
  },
};
