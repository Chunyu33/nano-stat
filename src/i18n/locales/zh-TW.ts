/**
 * 繁體中文（台灣）文案
 * 術語採台灣微軟口徑：記憶體 / 磁碟 / 顯示卡 / 網路 / 設定 / 執行緒
 */

import type { MessageTree } from '../types';
import type { zhCN } from './zh-CN';

export const zhTW: MessageTree<typeof zhCN> = {
  app: {
    title: 'NanoStat 硬體監控',
  },

  nav: {
    hardware: '硬體資訊',
    monitor: '遊戲內監控',
    about: '關於',
  },

  titlebar: {
    expandSidebar: '展開側邊欄',
    collapseSidebar: '收合側邊欄',
    theme: (p: Record<string, string | number>) => `主題：${p.name}（點擊切換）`,
    themeDark: '深色',
    themeLight: '淺色',
    themeSystem: '跟隨系統',
    settings: '設定',
    minimize: '最小化',
    maximize: '最大化',
    restore: '還原',
    close: '關閉',
  },

  sidebar: {
    expand: '點擊展開側邊欄',
    exit: '結束應用程式',
  },

  common: {
    refresh: '重新整理',
    loading: '載入中...',
    done: '完成',
    cancel: '取消',
    close: '關閉',
    copy: '複製',
    copied: '已複製',
  },

  home: {
    release: '釋放記憶體',
    releasing: '釋放中...',
    releaseTitle: '清理系統快取並回收閒置程式佔用的記憶體',
    released: (p: Record<string, string | number>) => `已釋放 ${p.gb} GB ✓`,
    releasedNothing: '已執行釋放，目前沒有多餘可回收的記憶體',
    limited: (p: Record<string, string | number>) => `釋放受限：${p.reason}`,
    failed: (p: Record<string, string | number>) => `釋放失敗：${p.reason}`,
    adminHint: '以系統管理員身分執行可釋放更多記憶體',
    loadFailed: '取得硬體資訊失敗',
  },

  overview: {
    title: '硬體概覽',
    copyTitle: '複製硬體資訊',
    cpu: '處理器',
    gpu: '顯示卡',
    memory: '記憶體',
    storage: '儲存',
    display: '顯示器',
    primaryDisplay: '主顯示器',
    cores: '核心數',
    threads: '執行緒數',
    frequency: '頻率',
    usage: '使用率',
    vram: '顯示記憶體',
    vramUsed: (p: Record<string, string | number>) => `(${p.percent}% 已用)`,
    bus: '匯流排',
    driver: '驅動程式',
    used: '已用',
    available: '可用',
    capacity: '容量',
    resolution: '解析度',
    refreshRate: '更新率',
    expand: '點擊展開更多',
  },

  cpu: {
    title: '處理器',
    usage: '使用率',
    temp: '溫度',
    cores: '核心數',
    threads: '執行緒數',
    frequency: '頻率',
    driverHint: '安裝 {driver}（需系統管理員）後重新啟動應用程式即可讀取 CPU 溫度',
  },

  gpu: {
    title: '顯示卡',
    none: '未偵測到可用的 GPU',
    noneDetail: '未偵測到顯示卡，請檢查驅動程式是否正常安裝',
    usage: '使用率',
    vram: '顯示記憶體',
    vramValue: (p: Record<string, string | number>) => `${p.used} / ${p.total} GB（${p.percent}%）`,
    temp: '溫度',
    power: '功耗',
    coreClock: '核心頻率',
    bus: '匯流排',
  },

  memory: {
    title: '記憶體',
    usage: '使用率',
    used: '已使用',
    available: '可用',
    commit: '虛擬記憶體',
    autoRelease: '自動釋放',
    autoFreed: (p: Record<string, string | number>) => `釋放 ${p.gb} GB`,
    autoNone: '未釋放出記憶體',
    autoNever: '未觸發過',
    commitTooltip: (p: Record<string, string | number>) =>
      `虛擬記憶體（工作管理員裡叫「已提交」）：所有程式向系統申請的記憶體總量。目前 ${p.used}G，` +
      `${p.limitExplain}。實體記憶體不夠用時，多出的部分會放到分頁檔裡。` +
      `這個值隨遊戲執行持續上升是記憶體洩漏的訊號（例如 CF 會一局比一局高，漲到接近上限就會卡頓、報錯甚至崩潰）——此時重新啟動遊戲即可歸零。`,
    limitByPagefile: (p: Record<string, string | number>) =>
      `${p.limit}G 的上限 = ${p.ram}G 實體記憶體 + 約 ${p.pagefile}G 分頁檔`,
    limitNoPagefile: '上限接近實體記憶體大小（分頁檔被停用或極小）',
    autoTipOn: '自動記憶體釋放最近一次執行記錄。使用率達到設定中的閾值時自動執行（冷卻 10 分鐘）。執行正常。',
    autoTipAdmin:
      '自動記憶體釋放最近一次執行記錄。使用率達到設定中的閾值時自動執行（冷卻 10 分鐘）。本次待機清單清理失敗：非系統管理員執行時無法清除待機清單，以系統管理員身分執行才能完整釋放。',
    autoTipOff: '開啟「自動記憶體釋放」後，記憶體使用率達到設定中的閾值時自動執行（冷卻 10 分鐘）；本次執行尚未觸發過。',
  },

  disk: {
    title: '儲存裝置',
    count: (p: Record<string, string | number>) => `${p.count} 個磁碟`,
    read: '讀取',
    write: '寫入',
  },

  network: {
    title: '網路',
    count: (p: Record<string, string | number>) => `${p.count} 個介面`,
    download: '下載',
    upload: '上傳',
    total: (p: Record<string, string | number>) => `總計: ${p.value}`,
  },

  panel: {
    cpu: 'CPU',
    gpu: 'GPU',
    cpuTemp: 'CPU 溫度',
    gpuTemp: 'GPU 溫度',
    memory: '記憶體',
    network: '網路',
    fps: 'FPS',
    fpsLow: '1%Low',
    vram: '顯示記憶體',
    disk: '磁碟',
    cpuFreq: 'CPU 頻率',
    gpuFreq: 'GPU 頻率',
    gpuPower: 'GPU 功耗',
  },

  monitor: {
    title: '遊戲內監控',
    subtitle: '在遊戲中即時顯示硬體效能資料',
    preview: '監控面板預覽',
    refreshPreview: '重新整理預覽',
    refreshPreviewTitle: '重新整理預覽設定',
    screenArea: '遊戲畫面區域',
    currentConfig: '目前設定',
    status: '監控狀態',
    enabled: '已啟用',
    disabled: '已停用',
    position: '面板位置',
    interval: '更新頻率',
    opacity: '背景透明度',
    fontSize: '文字大小',
    items: '顯示項目',
    helpTitle: '如何修改設定？',
    helpBody:
      '點擊標題列右側的「設定」按鈕，可調整面板位置、顯示項目、更新頻率、透明度與文字大小；設定修改後懸浮視窗即時生效。',
    intervalValue: (p: Record<string, string | number>) => (p.ms === 500 ? '500ms' : `${p.sec}秒`),
  },

  position: {
    TopLeft: '左上角',
    TopCenter: '頂部中間',
    TopRight: '右上角',
    LeftCenter: '左側中間',
    RightCenter: '右側中間',
    BottomLeft: '左下角',
    BottomCenter: '底部中間',
    BottomRight: '右下角',
  },

  settings: {
    title: '設定',
    done: '完成',
    overlay: {
      title: '遊戲內懸浮面板',
      desc: '在遊戲中顯示硬體效能監控面板，貼邊或四角放置',
      position: '面板位置',
      items: '顯示項目',
      interval: '更新頻率',
      intervalHint: '監控面板與首頁硬體資料的更新頻率，越快越即時、耗用略高',
      opacity: '背景透明度',
      opacityHint: '僅調整監控面板背景透明度，文字與數值保持清晰可見',
      fontSize: '面板文字大小',
      fontSizeHint: '懸浮面板內指標文字的字級（10-20px），面板視窗尺寸隨之自動調整',
    },
    memory: {
      title: '記憶體釋放',
      desc: '一鍵清理系統快取與閒置程式記憶體；開啟後可在記憶體不足時自動執行',
      threshold: '觸發閾值',
      thresholdHint:
        '記憶體使用率達到該值時自動執行釋放（與首頁顯示的使用率一致，冷卻 10 分鐘）；也可在硬體資訊頁的記憶體卡片中手動一鍵釋放',
    },
    floatball: {
      title: '桌面懸浮球',
      desc: '桌面常駐的液態記憶體球：即時顯示記憶體使用率，點擊小球即可釋放記憶體',
      top: '始終置頂',
      topHint: '懸浮球保持在所有視窗最前面；關閉後會被全螢幕應用程式遮擋',
      size: '懸浮球大小',
      sizeHint: '懸浮球的直徑（64-160px），讀數與液體隨大小等比縮放，調整後立即生效',
    },
    language: {
      title: '語言',
      desc: '介面顯示語言，切換後立即生效',
    },
  },

  item: {
    cpu: 'CPU 使用率',
    cpu_temp: 'CPU 溫度',
    gpu: 'GPU 使用率',
    gpu_temp: 'GPU 溫度',
    memory: '記憶體使用率',
    network: '網路速率',
    fps: '幀率 (FPS)',
    fps_1pct: '1% Low 幀率',
    vram: '顯示記憶體用量',
    disk: '磁碟讀寫',
    cpu_freq: 'CPU 頻率',
    gpu_freq: 'GPU 頻率',
    gpu_power: 'GPU 功耗',
  },

  interval: {
    ms500: '500ms',
    s1: '1秒',
    s2: '2秒',
    s5: '5秒',
  },

  about: {
    desc1:
      'NanoStat 是一款輕量的 Windows 硬體效能監控工具。你可以在桌面檢視 CPU、GPU、記憶體、磁碟與網路狀態，也可以在遊戲中開啟可自訂的懸浮面板，即時關注使用率、溫度、網路速率與 FPS。',
    desc2:
      '使用提示：部分溫度、功耗與 FPS 資料取決於硬體、驅動程式及系統權限；如果資料顯示 N/A，請先重新整理或檢查相關驅動程式。',
    version: '目前版本',
    updated: '最近更新',
    license: '授權條款',
    reading: '讀取中...',
    updateTitle: '版本更新',
    updateDesc: '手動檢查新版本，偵測到更新後可直接下載安裝；應用程式啟動時也會自動檢查一次。',
    developer: '開發者',
    githubDesc: '功能建議、問題回報、檢視原始碼',
    email: '電子郵件',
    emailDesc: '私下回報、合作聯繫與其他問題',
    bilibili: 'B站 · Evan的像素空間',
    bilibiliDesc: '關注更新、教學與使用示範',
    douyin: '抖音 · Evan的像素空間',
    douyinDesc: '關注更新、教學與使用示範',
    donate: '支持作者',
    donateDesc: '如果這個專案對你有幫助，可以請作者喝杯咖啡 ☕ 自願原則，感謝支持！',
    donateTip: (p: Record<string, string | number>) => `使用${p.channel}掃一掃，感謝您的支持 🎉`,
    enlarge: (p: Record<string, string | number>) => `點擊放大${p.channel}`,
    wechat: '微信',
    alipay: '支付寶',
    copyright: (p: Record<string, string | number>) => `Copyright © ${p.year} NanoStat. All rights reserved.`,
  },

  update: {
    check: '檢查更新',
    checking: '檢查中...',
    latest: '已是最新版本 ✓',
    failed: '檢查更新失敗，請稍後再試',
    portableTitle: '免安裝版手動下載管道',
    newVersion: '發現新版本',
    portableNotice: '免安裝版暫不支援線上更新',
    portableDesc: '請從以下管道手動下載最新版本，解壓縮後取代即可。',
    githubDesc: '官方發布頁 · 安裝包與免安裝包均在此',
    pan: '夸克網盤',
    panDesc: '中國大陸使用者備用管道 · 免登入下載',
    newVer: '新版本',
    currentVer: '目前版本',
    changelog: '檢視更新日誌',
    tip: '建議更新到最新版本以獲得更好的體驗與新功能。更新包已簽章驗證，安全可靠。',
    later: '稍後提醒',
    install: '立即更新',
    downloading: '下載中...',
  },

  exit: {
    title: '結束應用程式',
    body: '確定要結束 NanoStat 嗎？結束後需重新啟動程式才能再次開啟。',
    confirm: '結束',
  },

  floatball: {
    hint: '點擊釋放記憶體',
    releasing: '釋放中',
    limited: '受限',
    admin: '需管理員',
    failed: '釋放失敗',
    none: '無可回收',
  },

  error: {
    memclean: {
      ntdll: '載入 ntdll.dll 失敗',
      missing: '找不到記憶體清理介面',
      denied: '系統拒絕了記憶體清理請求',
    },
  },

  text: {
    header: '=== 硬體資訊 ===',
    cpu: '【處理器】',
    gpu: '【顯示卡】',
    memory: '【記憶體】',
    storage: '【儲存裝置】',
    display: '【顯示器】',
    model: '型號',
    coreThread: (p: Record<string, string | number>) => `${p.cores}核 / ${p.threads}執行緒`,
    frequency: '頻率',
    usage: '使用率',
    vram: '顯示記憶體',
    driverVersion: '驅動程式版本',
    type: '類型',
    capacity: '容量',
    used: '已用',
    available: '可用',
    resolution: '解析度',
    refreshRate: '更新率',
  },
};
