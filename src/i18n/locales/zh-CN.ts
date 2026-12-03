/**
 * 简体中文文案（基准语言）
 *
 * 这里是唯一的结构基准：新增或删除 key 后，其余三个语言文件必须同步，
 * 否则 tsc 会直接报错（MessageTree 约束）。
 * 需要复数或按参数拼接的文案写成函数，参数统一为 Record<string, string | number>。
 */

export const zhCN = {
  app: {
    // 窗口标题：品牌名不译，后缀随语言走（任务栏与 Alt-Tab 里可见）
    title: 'NanoStat 硬件监控',
  },

  nav: {
    hardware: '硬件信息',
    monitor: '游戏内监控',
    about: '关于',
  },

  titlebar: {
    expandSidebar: '展开侧边栏',
    collapseSidebar: '收起侧边栏',
    theme: (p: Record<string, string | number>) => `主题：${p.name}（点击切换）`,
    themeDark: '深色',
    themeLight: '浅色',
    themeSystem: '跟随系统',
    settings: '设置',
    minimize: '最小化',
    maximize: '最大化',
    restore: '还原',
    close: '关闭',
  },

  sidebar: {
    expand: '点击展开侧边栏',
    exit: '退出应用',
  },

  common: {
    refresh: '刷新',
    loading: '加载中...',
    done: '完成',
    cancel: '取消',
    close: '关闭',
    copy: '复制',
    copied: '已复制',
  },

  home: {
    release: '释放内存',
    releasing: '释放中...',
    releaseTitle: '清理系统缓存并回收闲置程序占用的内存',
    released: (p: Record<string, string | number>) => `已释放 ${p.gb} GB ✓`,
    releasedNothing: '已执行释放，当前没有多余可回收的内存',
    limited: (p: Record<string, string | number>) => `释放受限：${p.reason}`,
    failed: (p: Record<string, string | number>) => `释放失败：${p.reason}`,
    adminHint: '以管理员身份运行可释放更多内存',
    loadFailed: '获取硬件信息失败',
  },

  overview: {
    title: '硬件概览',
    copyTitle: '复制硬件信息',
    cpu: '处理器',
    gpu: '显卡',
    memory: '内存',
    storage: '存储',
    display: '显示器',
    primaryDisplay: '主显示器',
    cores: '核心数',
    threads: '线程数',
    frequency: '频率',
    usage: '使用率',
    vram: '显存',
    vramUsed: (p: Record<string, string | number>) => `(${p.percent}% 已用)`,
    bus: '总线',
    driver: '驱动',
    used: '已用',
    available: '可用',
    capacity: '容量',
    resolution: '分辨率',
    refreshRate: '刷新率',
    expand: '点击展开更多',
  },

  cpu: {
    title: '处理器',
    usage: '占用',
    temp: '温度',
    cores: '核心数',
    threads: '线程数',
    frequency: '频率',
    driverHint: '安装 {driver}（需管理员）后重启应用即可读取 CPU 温度',
  },

  gpu: {
    title: '显卡',
    none: '未检测到可用 GPU',
    noneDetail: '未检测到显卡，请检查驱动程序是否正常安装',
    usage: '占用',
    vram: '显存',
    vramValue: (p: Record<string, string | number>) => `${p.used} / ${p.total} GB（${p.percent}%）`,
    temp: '温度',
    power: '功耗',
    coreClock: '核心频率',
    bus: '总线',
  },

  memory: {
    title: '内存',
    usage: '使用率',
    used: '已使用',
    available: '可用',
    commit: '虚拟内存',
    autoRelease: '自动释放',
    autoFreed: (p: Record<string, string | number>) => `释放 ${p.gb} GB`,
    autoNone: '未释放出内存',
    autoNever: '未触发过',
    commitTooltip: (p: Record<string, string | number>) =>
      `虚拟内存（任务管理器里叫"已提交"）：所有程序向系统申请的内存总量。当前 ${p.used}G，` +
      `${p.limitExplain}。物理内存不够用时，多出的部分会放到页面文件里。` +
      `这个值随游戏运行持续上涨是内存泄露的信号（比如 CF 会一局比一局高，涨到接近上限就会卡顿、报错甚至崩溃）——此时重启游戏即可清零。`,
    limitByPagefile: (p: Record<string, string | number>) =>
      `${p.limit}G 的上限 = ${p.ram}G 物理内存 + 约 ${p.pagefile}G 页面文件`,
    limitNoPagefile: '上限接近物理内存大小（页面文件被禁用或极小）',
    autoTipOn: '自动内存释放最近一次执行记录。占用率达到设置中的阈值时自动执行（冷却 10 分钟）。执行正常。',
    autoTipAdmin:
      '自动内存释放最近一次执行记录。占用率达到设置中的阈值时自动执行（冷却 10 分钟）。本次待机列表清理失败：非管理员运行时无法清待机列表，以管理员身份运行才能完整释放。',
    autoTipOff: '开启"自动内存释放"后，内存占用率达到设置中的阈值时自动执行（冷却 10 分钟）；本次运行尚未触发过。',
  },

  disk: {
    title: '存储设备',
    count: (p: Record<string, string | number>) => `${p.count} 个磁盘`,
    read: '读取',
    write: '写入',
  },

  network: {
    title: '网络',
    count: (p: Record<string, string | number>) => `${p.count} 个接口`,
    download: '下载',
    upload: '上传',
    total: (p: Record<string, string | number>) => `总计: ${p.value}`,
  },

  /** 悬浮面板内的指标标签（预览与真实面板共用，保持两处一致） */
  panel: {
    cpu: 'CPU',
    gpu: 'GPU',
    cpuTemp: 'CPU温度',
    gpuTemp: 'GPU温度',
    memory: '内存',
    network: '网络',
    fps: 'FPS',
    fpsLow: '1%Low',
    vram: '显存',
    disk: '磁盘',
    cpuFreq: 'CPU频率',
    gpuFreq: 'GPU频率',
    gpuPower: 'GPU功耗',
  },

  monitor: {
    title: '游戏内监控',
    subtitle: '在游戏中实时显示硬件性能数据',
    preview: '监控面板预览',
    refreshPreview: '刷新预览',
    refreshPreviewTitle: '刷新预览设置',
    screenArea: '游戏画面区域',
    currentConfig: '当前配置',
    status: '监控状态',
    enabled: '已启用',
    disabled: '已禁用',
    position: '面板位置',
    interval: '刷新间隔',
    opacity: '背景透明度',
    fontSize: '文字大小',
    items: '显示项目',
    helpTitle: '如何修改设置？',
    helpBody:
      '点击标题栏右侧的"设置"按钮，可调整面板位置、显示项目、刷新间隔、透明度与文字大小；设置修改后悬浮窗口实时生效。',
    intervalValue: (p: Record<string, string | number>) => (p.ms === 500 ? '500ms' : `${p.sec}秒`),
  },

  position: {
    TopLeft: '左上角',
    TopCenter: '顶部中间',
    TopRight: '右上角',
    LeftCenter: '左侧中间',
    RightCenter: '右侧中间',
    BottomLeft: '左下角',
    BottomCenter: '底部中间',
    BottomRight: '右下角',
  },

  settings: {
    title: '设置',
    done: '完成',
    overlay: {
      title: '游戏内悬浮面板',
      desc: '在游戏中显示硬件性能监控面板，贴边或四角放置',
      position: '面板位置',
      items: '显示项目',
      interval: '刷新间隔',
      intervalHint: '监控面板与首页硬件数据的刷新频率，越快越实时、开销略高',
      opacity: '背景透明度',
      opacityHint: '仅调整监控面板背景透明度，文字与数值保持清晰可见',
      fontSize: '面板文字大小',
      fontSizeHint: '悬浮面板内指标文字的字号（10-20px），面板窗口尺寸随之自适应',
    },
    memory: {
      title: '内存释放',
      desc: '一键清理系统缓存与闲置程序内存；开启后可在内存不足时自动执行',
      threshold: '触发阈值',
      thresholdHint:
        '内存占用率达到该值时自动执行释放（与首页显示的占用率一致，冷却 10 分钟）；也可在硬件信息页的内存卡片中手动一键释放',
    },
    floatball: {
      title: '桌面悬浮球',
      desc: '桌面常驻的液态内存球：实时显示内存占用，点击小球即可释放内存',
      top: '始终置顶',
      topHint: '悬浮球保持在所有窗口最前面；关闭后会被全屏应用遮挡',
      size: '悬浮球大小',
      sizeHint: '悬浮球的直径（64-160px），读数与液体随大小等比缩放，调整后立即生效',
    },
    language: {
      title: '语言',
      desc: '界面显示语言，切换后立即生效',
    },
  },

  item: {
    cpu: 'CPU 使用率',
    cpu_temp: 'CPU 温度',
    gpu: 'GPU 使用率',
    gpu_temp: 'GPU 温度',
    memory: '内存使用率',
    network: '网络速率',
    fps: '帧率 (FPS)',
    fps_1pct: '1% Low 帧率',
    vram: '显存占用',
    disk: '磁盘读写',
    cpu_freq: 'CPU 频率',
    gpu_freq: 'GPU 频率',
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
      'NanoStat 是一款轻量级 Windows 硬件性能监控工具。你可以在桌面查看 CPU、GPU、内存、磁盘和网络状态，也可以在游戏中打开可自定义的悬浮面板，实时关注使用率、温度、网络速率和 FPS。',
    desc2: '使用提示：部分温度、功耗和 FPS 数据依赖硬件、驱动及系统权限；如果数据显示 N/A，请先刷新或检查相关驱动。',
    version: '当前版本',
    updated: '最近更新',
    license: '许可证',
    reading: '读取中...',
    updateTitle: '版本更新',
    updateDesc: '手动检查新版本，检测到更新后可直接下载安装；应用启动时也会自动检查一次。',
    developer: '开发者',
    githubDesc: '功能建议、问题反馈、查看源码',
    email: '邮箱',
    emailDesc: '私下反馈、合作联系和其他问题',
    bilibili: 'B站 · Evan的像素空间',
    bilibiliDesc: '关注更新、教程和使用演示',
    douyin: '抖音 · Evan的像素空间',
    douyinDesc: '关注更新、教程和使用演示',
    donate: '支持作者',
    donateDesc: '如果这个项目对你有帮助，可以请作者喝杯咖啡 ☕ 自愿原则，感谢支持！',
    donateTip: (p: Record<string, string | number>) => `使用${p.channel}扫一扫，感谢您的支持 🎉`,
    enlarge: (p: Record<string, string | number>) => `点击放大${p.channel}`,
    wechat: '微信',
    alipay: '支付宝',
    copyright: (p: Record<string, string | number>) => `Copyright © ${p.year} NanoStat. All rights reserved.`,
  },

  update: {
    check: '检查更新',
    checking: '检查中...',
    latest: '已是最新版本 ✓',
    failed: '检查更新失败，请稍后再试',
    portableTitle: '便携版手动下载渠道',
    newVersion: '发现新版本',
    portableNotice: '便携版暂不支持在线更新',
    portableDesc: '请从以下渠道手动下载最新版本，解压后替换即可。',
    githubDesc: '官方发布页 · 安装包与便携包均在此',
    pan: '夸克网盘',
    panDesc: '国内用户备用渠道 · 免登录下载',
    newVer: '新版本',
    currentVer: '当前版本',
    changelog: '查看更新日志',
    tip: '建议更新到最新版本以获得更好的体验和新功能。更新包已签名校验，安全可靠。',
    later: '稍后提醒',
    install: '立即更新',
    downloading: '下载中...',
  },

  exit: {
    title: '退出应用',
    body: '确定要退出 NanoStat 吗？退出后需重新启动程序才能再次打开。',
    confirm: '退出',
  },

  floatball: {
    hint: '点击释放内存',
    releasing: '释放中',
    limited: '受限',
    admin: '需管理员',
    failed: '释放失败',
    none: '无可回收',
  },

  error: {
    memclean: {
      ntdll: '加载 ntdll.dll 失败',
      missing: '未找到内存清理接口',
      denied: '系统拒绝了内存清理请求',
    },
  },

  /** 「复制硬件信息」导出的纯文本字段 */
  text: {
    header: '=== 硬件信息 ===',
    cpu: '【处理器】',
    gpu: '【显卡】',
    memory: '【内存】',
    storage: '【存储设备】',
    display: '【显示器】',
    model: '型号',
    coreThread: (p: Record<string, string | number>) => `${p.cores}核 / ${p.threads}线程`,
    frequency: '频率',
    usage: '使用率',
    vram: '显存',
    driverVersion: '驱动版本',
    type: '类型',
    capacity: '容量',
    used: '已用',
    available: '可用',
    resolution: '分辨率',
    refreshRate: '刷新率',
  },
};
