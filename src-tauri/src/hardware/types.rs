//! 硬件信息数据类型定义
//! 
//! 定义所有硬件信息相关的数据结构，用于前后端通信

use serde::{Deserialize, Serialize};

/// 完整的硬件概览信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct HardwareOverview {
    /// CPU 信息
    pub cpu: CpuInfo,
    /// GPU 信息
    pub gpu: Option<GpuInfo>,
    /// 内存信息
    pub memory: MemoryInfo,
    /// 磁盘列表
    pub disks: Vec<DiskInfo>,
    /// 网络信息
    pub network: NetworkInfo,
    /// 显示器信息（当前分辨率与刷新率）
    pub display: DisplayInfo,
}

/// 显示器信息
#[derive(Debug, Clone, Copy, Serialize, Deserialize)]
pub struct DisplayInfo {
    /// 当前分辨率宽度 (物理像素)
    pub width: u32,
    /// 当前分辨率高度 (物理像素)
    pub height: u32,
    /// 当前刷新率 (Hz)
    pub refresh_rate: u32,
}

/// CPU 详细信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct CpuInfo {
    /// CPU 名称（如 "Intel Core i5-10600KF"）
    pub name: String,
    /// 核心数
    pub cores: u32,
    /// 线程数
    pub threads: u32,
    /// 当前频率 (MHz)
    pub frequency: u64,
    /// CPU 使用率 (0-100)
    pub usage: f32,
    /// CPU 温度 (摄氏度，可能不可用)
    pub temperature: Option<f32>,
    /// 每核心使用率
    pub per_core_usage: Vec<f32>,
}

/// GPU 详细信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct GpuInfo {
    /// GPU 名称（如 "NVIDIA GeForce RTX 3070"）
    pub name: String,
    /// 品牌
    pub brand: String,
    /// 显存大小 (MB)
    pub vram_total: u64,
    /// 已用显存 (MB)
    pub vram_used: u64,
    /// GPU 使用率 (0-100)
    pub usage: f32,
    /// GPU 温度 (摄氏度)
    pub temperature: Option<f32>,
    /// 功耗 (W)
    pub power_usage: Option<f32>,
    /// 核心频率 (MHz)
    pub core_clock: Option<u32>,
    /// 显存频率 (MHz)
    pub memory_clock: Option<u32>,
    /// PCIe 信息
    pub pcie_info: Option<String>,
    /// 驱动版本
    pub driver_version: Option<String>,
}

/// 内存信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemoryInfo {
    /// 总内存 (MB)
    pub total: u64,
    /// 已用内存 (MB)
    pub used: u64,
    /// 可用内存 (MB)
    pub available: u64,
    /// 使用率 (0-100)
    pub usage: f32,
    /// 内存类型（如 "DDR4"）
    pub memory_type: Option<String>,
    /// 内存频率 (MHz)
    pub frequency: Option<u32>,
    /// 提交内存已用 (MB)：所有进程申请的虚拟内存总量，泄露诊断的关键指标；
    /// API 失败时为 None
    pub commit_used: Option<u64>,
    /// 提交内存上限 (MB)（物理内存 + 页面文件），逼近上限时程序会分配失败
    pub commit_limit: Option<u64>,
}

/// 磁盘信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DiskInfo {
    /// 磁盘名称
    pub name: String,
    /// 挂载点
    pub mount_point: String,
    /// 磁盘类型（SSD/HDD）
    pub disk_type: String,
    /// 总容量 (GB)
    pub total: f64,
    /// 已用空间 (GB)
    pub used: f64,
    /// 可用空间 (GB)
    pub available: f64,
    /// 使用率 (0-100)
    pub usage: f32,
}

/// 网络信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInfo {
    /// 网络接口列表
    pub interfaces: Vec<NetworkInterface>,
}

/// 网络接口信息
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkInterface {
    /// 接口名称
    pub name: String,
    /// 接收字节数
    pub rx_bytes: u64,
    /// 发送字节数
    pub tx_bytes: u64,
    /// 接收速率 (bytes/s)
    pub rx_rate: f64,
    /// 发送速率 (bytes/s)
    pub tx_rate: f64,
}

/// 实时监控数据（用于游戏内监控）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct RealtimeStats {
    /// CPU 使用率 (0-100)
    pub cpu_usage: f32,
    /// CPU 温度
    pub cpu_temp: Option<f32>,
    /// CPU 当前频率 (MHz)
    pub cpu_frequency: Option<u64>,
    /// GPU 使用率 (0-100)
    pub gpu_usage: f32,
    /// GPU 温度
    pub gpu_temp: Option<f32>,
    /// GPU 核心频率 (MHz)
    pub gpu_clock: Option<u32>,
    /// GPU 功耗 (W)
    pub gpu_power: Option<f32>,
    /// 显存已用 (MB)
    pub vram_used: Option<u64>,
    /// 显存总量 (MB)
    pub vram_total: Option<u64>,
    /// 内存使用率 (0-100)
    pub memory_usage: f32,
    /// 内存已用 (MB)
    pub memory_used: u64,
    /// 内存总量 (MB)
    pub memory_total: u64,
    /// 内存可用 (MB)：get_memory_info 每秒已在计算，此前被丢弃导致首页内存面板数值停滞
    pub memory_available: u64,
    /// 提交内存已用 (MB)：透传供首页内存卡片实时展示
    pub commit_used: Option<u64>,
    /// 提交内存上限 (MB)
    pub commit_limit: Option<u64>,
    /// 网络统计
    pub network_stats: NetworkStats,
    /// 逐接口网络明细：首页网络卡片实时刷新的数据源
    pub network: NetworkInfo,
    /// 磁盘读速率 (MB/s)
    pub disk_read_rate: Option<f64>,
    /// 磁盘写速率 (MB/s)
    pub disk_write_rate: Option<f64>,
    /// 前台是否检测到游戏（全屏窗口）
    pub is_game_active: bool,
    /// 游戏帧率 (FPS，ETW 采集；非游戏或无权限时为 None)
    pub fps: Option<f64>,
    /// 1% Low FPS（帧时间 99 百分位换算；仅游戏前台且有足够帧数时有效）
    pub fps_1pct: Option<f64>,
    /// 平均帧时间 (ms)
    pub frame_time: Option<f64>,
    /// 时间戳
    pub timestamp: i64,
}

/// 网络统计数据
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkStats {
    /// 下载速率 (KB/s)
    pub download_rate: f64,
    /// 上传速率 (KB/s)
    pub upload_rate: f64,
    /// 延迟 (ms)
    pub latency: Option<f64>,
}

/// 实时网络数据包：聚合速率供悬浮窗使用，逐接口明细供首页网络卡片实时刷新
///（概览路径低频，直接用会让首页网络速率停留在旧值）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct NetworkRealtime {
    /// 聚合上下行速率
    pub stats: NetworkStats,
    /// 逐接口明细（累计流量 + 实时速率）
    pub info: NetworkInfo,
}

/// 悬浮球数据包（轻量：只含内存三项，悬浮球每秒轮询不值得拉全量实时指标）
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct FloatballStats {
    /// 已用内存 (MB)
    pub used_mb: u64,
    /// 总内存 (MB)
    pub total_mb: u64,
    /// 可用内存 (MB)
    pub available_mb: u64,
}

/// 监控设置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MonitorSettings {
    /// 是否启用游戏内监控
    pub enabled: bool,
    /// 监控面板位置
    pub position: MonitorPosition,
    /// 显示项目
    pub display_items: DisplayItems,
    /// 刷新间隔 (ms)
    pub refresh_interval: u32,
    /// 透明度 (0-100)
    pub opacity: u8,
    /// 面板文字大小 (px, 10-20)
    pub font_size: u8,
    /// 是否启用自动内存释放（默认关闭：清缓存会有一瞬磁盘回读，交给用户决定）
    #[serde(default)]
    pub auto_clean_enabled: bool,
    /// 自动释放触发阈值：内存占用率达到该值 (%) 时执行（默认 85）。
    /// 旧版按"可用内存 MB"判定，但 Windows 的"可用"含待机缓存、常年远高于阈值，
    /// 大内存机器几乎永远无法触发，故改为与 UI 同口径的占用率；
    /// 旧配置文件里的 auto_clean_threshold_mb 字段会被 serde 静默忽略
    #[serde(default = "default_auto_clean_threshold_percent")]
    pub auto_clean_threshold_percent: u8,
    /// 悬浮球开关（默认关闭，是否常驻桌面交给用户决定）
    #[serde(default)]
    pub floatball_enabled: bool,
    /// 悬浮球是否置顶在最前面（默认开启：悬浮球的价值就在于始终可见）
    #[serde(default = "default_true")]
    pub floatball_always_on_top: bool,
    /// 悬浮球上次拖动位置 (逻辑像素)，重启还原；0 表示从未记录（首次放置在屏幕右下）
    #[serde(default)]
    pub floatball_x: f64,
    #[serde(default)]
    pub floatball_y: f64,
    /// 悬浮球直径 (逻辑像素)，可调范围 64-160（设置弹窗滑杆与后端读取处同步钳制）
    #[serde(default = "default_floatball_size")]
    pub floatball_size: u8,
}

/// 自动释放占用率阈值的默认值（serde 只支持函数指针，不能内联写 85）
fn default_auto_clean_threshold_percent() -> u8 {
    85
}

/// 最近一次自动内存释放的记录（内存卡片展示"到底执行了没有"的依据）
#[derive(Debug, Clone, Serialize)]
pub struct AutoCleanRecord {
    /// 触发时间 (epoch 毫秒)
    pub at_ms: i64,
    /// 本次释放量 (MB，可能为负：测量期间其他程序恰好分配了内存)
    pub freed_mb: i64,
    /// 待机列表是否清理成功（false 基本即非管理员运行）
    pub standby_purged: bool,
    /// 是否需要管理员权限才能完整释放
    pub needs_admin: bool,
    /// 释放过程中的错误（如 NTSTATUS 文本）
    pub error: Option<String>,
}

/// 置顶开关的默认值（serde 的 bool default 是 false，悬浮球置顶要默认开）
fn default_true() -> bool {
    true
}

/// 悬浮球直径默认值（serde 只支持函数指针）
fn default_floatball_size() -> u8 {
    96
}

/// 监控面板位置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub enum MonitorPosition {
    /// 顶部中间
    TopCenter,
    /// 底部中间
    BottomCenter,
    /// 左侧中间
    LeftCenter,
    /// 右侧中间
    RightCenter,
    /// 左上角
    TopLeft,
    /// 右上角
    TopRight,
    /// 左下角
    BottomLeft,
    /// 右下角
    BottomRight,
}

impl Default for MonitorPosition {
    fn default() -> Self {
        MonitorPosition::TopCenter
    }
}

/// 显示项目配置
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct DisplayItems {
    /// 显示 CPU 使用率
    pub cpu: bool,
    /// 显示 CPU 温度
    pub cpu_temp: bool,
    /// 显示 GPU 使用率
    pub gpu: bool,
    /// 显示 GPU 温度
    pub gpu_temp: bool,
    /// 显示内存使用率
    pub memory: bool,
    /// 显示网络速率
    pub network: bool,
    /// 显示帧率
    pub fps: bool,
    /// 显示 1% Low FPS（帧时间 99 百分位换算）
    #[serde(default)]
    pub fps_1pct: bool,
    /// 显示显存占用（已用/总量）
    #[serde(default)]
    pub vram: bool,
    /// 显示磁盘读写速率
    #[serde(default)]
    pub disk: bool,
    /// 显示 CPU 频率
    #[serde(default)]
    pub cpu_freq: bool,
    /// 显示 GPU 频率
    #[serde(default)]
    pub gpu_freq: bool,
    /// 显示 GPU 功耗
    #[serde(default)]
    pub gpu_power: bool,
}

impl Default for DisplayItems {
    fn default() -> Self {
        DisplayItems {
            cpu: true,
            cpu_temp: false,
            gpu: true,
            gpu_temp: true,
            memory: true,
            network: true,
            fps: false,
            // 游戏加加核心指标默认开启（频率/功耗默认关，避免悬浮窗过长）
            fps_1pct: true,
            vram: true,
            disk: true,
            cpu_freq: false,
            gpu_freq: false,
            gpu_power: false,
        }
    }
}

impl Default for MonitorSettings {
    fn default() -> Self {
        MonitorSettings {
            enabled: false,
            position: MonitorPosition::default(),
            display_items: DisplayItems::default(),
            refresh_interval: 1000,
            opacity: 80,
            font_size: 12,
            auto_clean_enabled: false,
            auto_clean_threshold_percent: 85,
            floatball_enabled: false,
            floatball_always_on_top: true,
            floatball_x: 0.0,
            floatball_y: 0.0,
            floatball_size: 96,
        }
    }
}

/// 内存释放结果
#[derive(Debug, Clone, Serialize, Deserialize)]
pub struct MemCleanResult {
    /// 释放前可用内存 (MB)
    pub available_before_mb: u64,
    /// 释放后可用内存 (MB)
    pub available_after_mb: u64,
    /// 本次释放的内存 (MB，可为负：其他程序在测量期间分配了内存)
    pub freed_mb: i64,
    /// 总耗时 (ms)
    pub duration_ms: u64,
    /// 待机列表是否清理成功（false 通常是未以管理员运行）
    pub standby_purged: bool,
    /// 全局工作集修剪是否成功（管理员特权生效时）
    pub working_sets_emptied: bool,
    /// 逐进程修剪的进程数（回退路径）
    pub processes_trimmed: u32,
    /// 是否需要管理员权限才能完全生效（UI 据此提示）
    pub needs_admin: bool,
    /// 失败的具体原因（如系统拒绝的 NTSTATUS 说明），供 UI 展示而非只给布尔
    pub error: Option<String>,
    /// 稳定的失败错误码（ntdll / missing / denied）：前端据此取本地化文案，
    /// error 只作为兜底原文（旧前端不认这个字段也不受影响）
    #[serde(default)]
    pub error_code: Option<String>,
}
