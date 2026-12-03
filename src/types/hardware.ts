/**
 * 硬件信息类型定义
 * 与 Rust 后端的类型定义保持一致
 */

/** CPU 详细信息 */
export interface CpuInfo {
  /** CPU 名称 */
  name: string;
  /** 核心数 */
  cores: number;
  /** 线程数 */
  threads: number;
  /** 当前频率 (MHz) */
  frequency: number;
  /** CPU 使用率 (0-100) */
  usage: number;
  /** CPU 温度 (摄氏度) */
  temperature: number | null;
  /** 每核心使用率 */
  per_core_usage: number[];
}

/** GPU 详细信息 */
export interface GpuInfo {
  /** GPU 名称 */
  name: string;
  /** 品牌 */
  brand: string;
  /** 显存大小 (MB) */
  vram_total: number;
  /** 已用显存 (MB) */
  vram_used: number;
  /** GPU 使用率 (0-100) */
  usage: number;
  /** GPU 温度 (摄氏度) */
  temperature: number | null;
  /** 功耗 (W) */
  power_usage: number | null;
  /** 核心频率 (MHz) */
  core_clock: number | null;
  /** 显存频率 (MHz) */
  memory_clock: number | null;
  /** PCIe 信息 */
  pcie_info: string | null;
  /** 驱动版本 */
  driver_version: string | null;
}

/** 内存信息 */
export interface MemoryInfo {
  /** 总内存 (MB) */
  total: number;
  /** 已用内存 (MB) */
  used: number;
  /** 可用内存 (MB) */
  available: number;
  /** 使用率 (0-100) */
  usage: number;
  /** 内存类型 */
  memory_type: string | null;
  /** 内存频率 (MHz) */
  frequency: number | null;
  /** 提交内存已用 (MB)：所有进程申请的虚拟内存总量，泄露诊断的关键指标 */
  commit_used: number | null;
  /** 提交内存上限 (MB)（物理内存 + 页面文件），逼近上限时程序会分配失败 */
  commit_limit: number | null;
}

/** 磁盘信息 */
export interface DiskInfo {
  /** 磁盘名称 */
  name: string;
  /** 挂载点 */
  mount_point: string;
  /** 磁盘类型 */
  disk_type: string;
  /** 总容量 (GB) */
  total: number;
  /** 已用空间 (GB) */
  used: number;
  /** 可用空间 (GB) */
  available: number;
  /** 使用率 (0-100) */
  usage: number;
}

/** 网络接口信息 */
export interface NetworkInterface {
  /** 接口名称 */
  name: string;
  /** 接收字节数 */
  rx_bytes: number;
  /** 发送字节数 */
  tx_bytes: number;
  /** 接收速率 (bytes/s) */
  rx_rate: number;
  /** 发送速率 (bytes/s) */
  tx_rate: number;
}

/** 网络信息 */
export interface NetworkInfo {
  /** 网络接口列表 */
  interfaces: NetworkInterface[];
}

/** 完整的硬件概览信息 */
export interface HardwareOverview {
  /** CPU 信息 */
  cpu: CpuInfo;
  /** GPU 信息 */
  gpu: GpuInfo | null;
  /** 内存信息 */
  memory: MemoryInfo;
  /** 磁盘列表 */
  disks: DiskInfo[];
  /** 网络信息 */
  network: NetworkInfo;
  /** 显示器信息（当前分辨率与刷新率） */
  display: DisplayInfo;
}

/** 显示器信息 */
export interface DisplayInfo {
  /** 当前分辨率宽度 (物理像素) */
  width: number;
  /** 当前分辨率高度 (物理像素) */
  height: number;
  /** 当前刷新率 (Hz) */
  refresh_rate: number;
}

/** 网络统计数据 */
export interface NetworkStats {
  /** 下载速率 (KB/s) */
  download_rate: number;
  /** 上传速率 (KB/s) */
  upload_rate: number;
  /** 延迟 (ms) */
  latency: number | null;
}

/** 悬浮球轻量内存数据 */
export interface FloatballStats {
  /** 已用内存 (MB) */
  used_mb: number;
  /** 总内存 (MB) */
  total_mb: number;
  /** 可用内存 (MB) */
  available_mb: number;
}

/** 实时监控数据 */
export interface RealtimeStats {
  /** CPU 使用率 (0-100) */
  cpu_usage: number;
  /** CPU 温度 */
  cpu_temp: number | null;
  /** CPU 当前频率 (MHz) */
  cpu_frequency: number | null;
  /** GPU 使用率 (0-100) */
  gpu_usage: number;
  /** GPU 温度 */
  gpu_temp: number | null;
  /** GPU 核心频率 (MHz) */
  gpu_clock: number | null;
  /** GPU 功耗 (W) */
  gpu_power: number | null;
  /** 显存已用 (MB) */
  vram_used: number | null;
  /** 显存总量 (MB) */
  vram_total: number | null;
  /** 内存使用率 (0-100) */
  memory_usage: number;
  /** 内存已用 (MB) */
  memory_used: number;
  /** 内存总量 (MB) */
  memory_total: number;
  /** 内存可用 (MB) */
  memory_available: number;
  /** 提交内存已用 (MB)，API 失败时为 null */
  commit_used: number | null;
  /** 提交内存上限 (MB) */
  commit_limit: number | null;
  /** 网络统计 */
  network_stats: NetworkStats;
  /** 逐接口网络明细（首页网络卡片实时刷新的数据源） */
  network: NetworkInfo;
  /** 磁盘读速率 (MB/s) */
  disk_read_rate: number | null;
  /** 磁盘写速率 (MB/s) */
  disk_write_rate: number | null;
  /** 前台是否检测到游戏（全屏窗口） */
  is_game_active: boolean;
  /** 游戏帧率 (FPS，ETW 采集；非游戏或无权限时为 null) */
  fps: number | null;
  /** 1% Low FPS（帧时间 99 百分位换算；仅游戏前台且有足够帧数时有效） */
  fps_1pct: number | null;
  /** 平均帧时间 (ms) */
  frame_time: number | null;
  /** 时间戳 */
  timestamp: number;
}

/** 监控面板位置 */
export type MonitorPosition =
  | 'TopCenter'
  | 'BottomCenter'
  | 'LeftCenter'
  | 'RightCenter'
  | 'TopLeft'
  | 'TopRight'
  | 'BottomLeft'
  | 'BottomRight';

/** 显示项目配置 */
export interface DisplayItems {
  /** 显示 CPU 使用率 */
  cpu: boolean;
  /** 显示 CPU 温度 */
  cpu_temp: boolean;
  /** 显示 GPU 使用率 */
  gpu: boolean;
  /** 显示 GPU 温度 */
  gpu_temp: boolean;
  /** 显示内存使用率 */
  memory: boolean;
  /** 显示网络速率 */
  network: boolean;
  /** 显示帧率 */
  fps: boolean;
  /** 显示 1% Low FPS */
  fps_1pct: boolean;
  /** 显示显存占用 */
  vram: boolean;
  /** 显示磁盘读写速率 */
  disk: boolean;
  /** 显示 CPU 频率 */
  cpu_freq: boolean;
  /** 显示 GPU 频率 */
  gpu_freq: boolean;
  /** 显示 GPU 功耗 */
  gpu_power: boolean;
}

/** 内存释放结果 */
export interface MemCleanResult {
  /** 释放前可用内存 (MB) */
  available_before_mb: number;
  /** 释放后可用内存 (MB) */
  available_after_mb: number;
  /** 本次释放的内存 (MB，可能为负值) */
  freed_mb: number;
  /** 总耗时 (ms) */
  duration_ms: number;
  /** 待机列表是否清理成功 */
  standby_purged: boolean;
  /** 全局工作集修剪是否成功 */
  working_sets_emptied: boolean;
  /** 逐进程修剪的进程数 */
  processes_trimmed: number;
  /** 是否需要管理员权限才能完全生效 */
  needs_admin: boolean;
  /** 失败的具体原因（如系统拒绝的说明），为 null 表示无错误 */
  error: string | null;
  /** 稳定的错误码（ntdll / missing / denied），前端据此取本地化文案；旧后端无此字段 */
  error_code?: string | null;
}

/** 监控设置 */
export interface MonitorSettings {
  /** 是否启用游戏内监控 */
  enabled: boolean;
  /** 监控面板位置 */
  position: MonitorPosition;
  /** 显示项目 */
  display_items: DisplayItems;
  /** 刷新间隔 (ms) */
  refresh_interval: number;
  /** 透明度 (0-100) */
  opacity: number;
  /** 面板文字大小 (px, 10-20) */
  font_size: number;
  /** 是否启用自动内存释放（默认关闭） */
  auto_clean_enabled: boolean;
  /** 自动释放触发阈值：内存占用率达到该值 (%) 时执行（与应用显示的占用率同一口径） */
  auto_clean_threshold_percent: number;
  /** 是否启用桌面悬浮球（默认关闭） */
  floatball_enabled: boolean;
  /** 悬浮球是否置顶在最前面（默认开启） */
  floatball_always_on_top: boolean;
  /** 悬浮球上次拖动位置 (逻辑像素)，0 表示从未记录 */
  floatball_x: number;
  floatball_y: number;
  /** 悬浮球直径 (逻辑像素)，可调范围 64-160 */
  floatball_size: number;
}

/** 最近一次自动内存释放的记录（后端广播 + 内存卡片展示用） */
export interface AutoCleanRecord {
  /** 触发时间 (epoch 毫秒) */
  at_ms: number;
  /** 本次释放量 (MB，可能为负：测量期间其他程序恰好分配了内存) */
  freed_mb: number;
  /** 待机列表是否清理成功（false 基本即非管理员运行） */
  standby_purged: boolean;
  /** 是否需要管理员权限才能完整释放 */
  needs_admin: boolean;
  /** 释放过程中的错误信息 */
  error: string | null;
}
