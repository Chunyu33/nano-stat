//! 游戏 FPS 采集模块（ETW 无注入方案）
//! 
//! 通过 Windows 事件跟踪（ETW）监听 D3D9 / DXGI 的 Present 事件，
//! 统计前台游戏进程每秒的 Present 调用次数，得到真实游戏帧率。
//! 
//! 安全性：纯系统级事件监听，不注入游戏进程、不修改游戏内存，
//! 反作弊系统（如 CF 的 TenProtect）检测不到。
//! 
//! 事件结构（来自 PresentMon 的公开定义）：
//! - Microsoft-Windows-D3D9  {783ACA0A-790E-4D7F-8451-AA850511C6B9}
//!     Present_Start = 0x0001, Present_Stop = 0x0002
//! - Microsoft-Windows-DXGI  {CA11C036-0102-4A2D-A6AD-F03CFED5D3C9}
//!     Present_Start = 0x002A, Present_Stop = 0x002B
//!   Channel 0x10 (Analytic), Keyword 0x8000000000000002
//! 
//! 注意：ETW 实时监听需要管理员权限（或 Performance Log Users 组成员）。

use std::ffi::c_void;
use std::sync::atomic::{AtomicBool, AtomicU32, AtomicU64, Ordering};
use std::sync::Mutex;
use std::time::{Duration, Instant};
use once_cell::sync::Lazy;
use windows::core::{GUID, PCWSTR};
use windows::Win32::Foundation::WIN32_ERROR;
use windows::Win32::System::Diagnostics::Etw::{
    EnableTraceEx2, OpenTraceW, ProcessTrace, StartTraceW, StopTraceW, CONTROLTRACE_HANDLE,
    EVENT_RECORD, EVENT_TRACE_LOGFILEW, EVENT_TRACE_PROPERTIES, TRACE_LEVEL_INFORMATION,
};

/// D3D9 Provider GUID
const PROVIDER_D3D9: GUID = GUID::from_u128(0x783ACA0A_790E_4D7F_8451_AA850511C6B9);
/// DXGI Provider GUID
const PROVIDER_DXGI: GUID = GUID::from_u128(0xCA11C036_0102_4A2D_A6AD_F03CFED5D3C9);

/// D3D9 Present_Start 事件 ID
const D3D9_PRESENT_START: u16 = 0x0001;
/// DXGI Present_Start 事件 ID
const DXGI_PRESENT_START: u16 = 0x002A;

/// 事件匹配 Keyword（Analytic channel）
const PRESENT_KEYWORD: u64 = 0x8000000000000002;

/// ETW 控制码：启用 provider
const EVENT_TRACE_CONTROL_ENABLE: u32 = 1;
/// 实时跟踪模式
const PROCESS_TRACE_MODE_REAL_TIME: u32 = 0x0100;
/// 事件记录模式（EVENT_RECORD 回调）
const PROCESS_TRACE_MODE_EVENT_RECORD: u32 = 0x10000000;

/// 会话名称（实时跟踪；UTF-16 带结尾 NUL，泄漏为静态以保持指针长期有效）
static SESSION_NAME: Lazy<Vec<u16>> = Lazy::new(|| {
    "NanoStat-FPS-Trace".encode_utf16().chain(std::iter::once(0)).collect()
});

/// 共享计数状态（回调线程与结算线程之间通过原子操作通信）
struct FpsShared {
    /// 当前统计窗口内的 Present 计数（回调原子累加）
    present_count: AtomicU64,
    /// 目标进程 PID（0 表示不过滤，统计所有进程）
    target_pid: AtomicU32,
    /// 最近结算的 FPS（由结算线程写入，读取线程消费）
    last_fps: Mutex<Option<f64>>,
    /// 最近结算的 1% Low FPS（帧时间 99 百分位换算）
    last_fps_1pct: Mutex<Option<f64>>,
    /// 最近结算的平均帧时间 (ms)
    last_frame_time: Mutex<Option<f64>>,
}

impl FpsShared {
    fn new() -> Self {
        FpsShared {
            present_count: AtomicU64::new(0),
            target_pid: AtomicU32::new(0),
            last_fps: Mutex::new(None),
            last_fps_1pct: Mutex::new(None),
            last_frame_time: Mutex::new(None),
        }
    }
}

/// 共享状态（Lazy 静态，永不 drop，回调通过 UserContext 访问是安全的）
static SHARED: Lazy<FpsShared> = Lazy::new(FpsShared::new);
/// 是否已启动
static STARTED: AtomicBool = AtomicBool::new(false);
/// 统计窗口开始时间（结算用）
static WINDOW_START: Lazy<Mutex<Instant>> = Lazy::new(|| Mutex::new(Instant::now()));
/// 前台进程连续无帧的结算次数（超过阈值自动回退统计所有进程）
static ZERO_FRAME_COUNT: AtomicU32 = AtomicU32::new(0);

/// 智能回退状态：前台进程连续无帧进入"统计所有进程"模式后置位。
/// 期间 mod.rs 每秒轮询会用同一前台 PID 重新调 set_target_pid，
/// 若不忽略会导致回退立即被"目标变化"分支撤销（清零+重置窗口），回退永不生效
static FALLBACK_ACTIVE: AtomicBool = AtomicBool::new(false);
/// 进入回退前的前台 PID：回退期间收到同一 PID 的 set_target_pid 直接忽略
static FALLBACK_PID: AtomicU32 = AtomicU32::new(0);

/// 帧时间戳环形缓冲上限（约 34 秒 @60fps，覆盖 1% Low 统计窗口）
const MAX_FRAME_SAMPLES: usize = 2048;
/// 计算 1% Low 所需的最少帧数（帧太少时百分位无统计意义）
const MIN_FRAME_SAMPLES: usize = 20;

/// 帧时间戳环形缓冲（无锁：原子数组 + 序号游标，ETW 回调每帧写入）
/// 只记录通过 PID 过滤后的帧，保证 1% Low 只反映目标进程（游戏）的帧率波动。
/// 存储值为相对 FRAME_START 的微秒数（u64），写入顺序即时序顺序
static FRAME_START: Lazy<Instant> = Lazy::new(Instant::now);
static FRAME_RING: Lazy<Vec<AtomicU64>> =
    Lazy::new(|| (0..MAX_FRAME_SAMPLES).map(|_| AtomicU64::new(0)).collect());
/// 已写入的帧总数（同时作为写游标；重置窗口时归零）
static FRAME_HEAD: AtomicU64 = AtomicU64::new(0);

/// ETW 事件回调（在 ProcessTrace 的线程上执行，要求极快返回）
unsafe extern "system" fn on_event(record: *mut EVENT_RECORD) {
    if record.is_null() {
        return;
    }
    let record = &*record;
    // UserContext 在 OpenTraceW 时设置，指向 SHARED
    let shared = record.UserContext as *const FpsShared;
    if shared.is_null() {
        return;
    }
    let shared = unsafe { &*shared };

    // 只关心 Present_Start 事件（每帧一次）
    let header = &record.EventHeader;
    let is_present_start =
        (header.ProviderId == PROVIDER_D3D9 && header.EventDescriptor.Id == D3D9_PRESENT_START)
            || (header.ProviderId == PROVIDER_DXGI && header.EventDescriptor.Id == DXGI_PRESENT_START);

    if !is_present_start {
        return;
    }

    // 过滤目标进程（0 = 不过滤）
    let pid = shared.target_pid.load(Ordering::Relaxed);
    if pid != 0 && header.ProcessId != pid {
        return;
    }

    shared.present_count.fetch_add(1, Ordering::Relaxed);

    // 记录帧时间戳（无锁环形缓冲，两次原子操作，开销 ~10ns，回调要求极快返回）：
    // fetch_add 取序号，再写入该序号槽位（相对 FRAME_START 的微秒数）；
    // 缓冲满后自然覆盖最旧一帧
    let micros = FRAME_START.elapsed().as_micros() as u64;
    let seq = FRAME_HEAD.fetch_add(1, Ordering::Relaxed);
    FRAME_RING[(seq as usize) % MAX_FRAME_SAMPLES].store(micros, Ordering::Relaxed);
}

/// 重置统计窗口：清零计数、重置窗口起点、清空结算结果与帧时间缓冲。
/// 在目标进程切换、进入/退出回退时调用，避免跨目标的脏数据混算
fn reset_stats_window() {
    SHARED.present_count.store(0, Ordering::Relaxed);
    *WINDOW_START.lock().unwrap_or_else(|e| e.into_inner()) = Instant::now();
    *SHARED.last_fps.lock().unwrap_or_else(|e| e.into_inner()) = None;
    *SHARED.last_fps_1pct.lock().unwrap_or_else(|e| e.into_inner()) = None;
    *SHARED.last_frame_time.lock().unwrap_or_else(|e| e.into_inner()) = None;
    // 环形缓冲清空 = 游标归零（旧槽位不再被读取）
    FRAME_HEAD.store(0, Ordering::Relaxed);
}

/// 设置目标进程（前台游戏），None 表示统计所有进程的 Present
/// 目标变化时清零计数并重置统计窗口，避免跨进程的脏数据
pub fn set_target_pid(pid: Option<u32>) {
    let p = pid.unwrap_or(0);

    // 回退期间，外部每秒重新下发"同一个"前台 PID 不应重置统计；
    // 只有前台真的切换到别的进程时才退出回退、应用新目标
    if FALLBACK_ACTIVE.load(Ordering::Relaxed) {
        if p != 0 && p == FALLBACK_PID.load(Ordering::Relaxed) {
            return;
        }
        FALLBACK_ACTIVE.store(false, Ordering::Relaxed);
    }

    let previous = SHARED.target_pid.swap(p, Ordering::SeqCst);
    if previous != p {
        reset_stats_window();
    }
}

/// 获取最近结算的 FPS
pub fn get_fps() -> Option<f64> {
    *SHARED.last_fps.lock().unwrap_or_else(|e| e.into_inner())
}

/// 每秒结算 FPS（由 get_realtime_stats 周期性调用）
pub fn settle_fps() {
    let now = Instant::now();
    let elapsed = {
        let mut window_start = WINDOW_START.lock().unwrap_or_else(|e| e.into_inner());
        let elapsed = now.duration_since(*window_start);
        if elapsed >= Duration::from_secs(1) {
            *window_start = now;
            elapsed
        } else {
            return;
        }
    };

    let count = SHARED.present_count.swap(0, Ordering::Relaxed);
    let fps = count as f64 / elapsed.as_secs_f64();
    *SHARED.last_fps.lock().unwrap_or_else(|e| e.into_inner()) = Some(fps);

    // 智能回退：前台进程连续 3 秒无帧（如浏览器渲染在 GPU 子进程）时，
    // 回退为统计所有进程的 Present，保证桌面场景 FPS 始终有值。
    // 回退状态记录在 FALLBACK_ACTIVE/FALLBACK_PID，外部每秒重新下发同一 PID
    // 不会撤销回退；切到新前台进程时 set_target_pid 会退出回退并重置窗口
    let target = SHARED.target_pid.load(Ordering::Relaxed);
    if target != 0 && count == 0 {
        let zeroes = ZERO_FRAME_COUNT.fetch_add(1, Ordering::Relaxed) + 1;
        if zeroes >= 3 {
            ZERO_FRAME_COUNT.store(0, Ordering::Relaxed);
            // 进入回退：记录进入前 PID，目标置 0（统计所有进程），
            // 并重置窗口避免"过滤帧"与"全进程帧"混入同一窗口
            FALLBACK_PID.store(target, Ordering::Relaxed);
            FALLBACK_ACTIVE.store(true, Ordering::Relaxed);
            if SHARED.target_pid.swap(0, Ordering::Relaxed) != 0 {
                reset_stats_window();
            }
        }
    } else {
        ZERO_FRAME_COUNT.store(0, Ordering::Relaxed);
    }

    // 帧时间统计：仅目标进程明确（游戏前台，未回退）时计算 1% Low / 平均帧时间。
    // 回退为统计所有进程时缓冲混入桌面帧，1% Low 无意义，置 None。
    // 注意：必须在回退决策之后重新读取 target，避免用进入回退前的旧值误算
    let target = SHARED.target_pid.load(Ordering::Relaxed);
    if target != 0 {
        let (fps_1pct, frame_time) = compute_frame_stats();
        *SHARED.last_fps_1pct.lock().unwrap_or_else(|e| e.into_inner()) = fps_1pct;
        *SHARED.last_frame_time.lock().unwrap_or_else(|e| e.into_inner()) = frame_time;
    } else {
        *SHARED.last_fps_1pct.lock().unwrap_or_else(|e| e.into_inner()) = None;
        *SHARED.last_frame_time.lock().unwrap_or_else(|e| e.into_inner()) = None;
    }
}

/// 从帧时间环形缓冲计算 1% Low FPS 与平均帧时间 (ms)
///
/// 1% Low 定义（PresentMon 惯例）：帧时间升序排序后取 99 百分位
/// （即最慢的 1% 帧的帧时间），再换算为 FPS = 1000 / 帧时间。
/// 帧数不足或帧时间异常（≤0.5ms 或 ≥1000ms）时返回 None。
fn compute_frame_stats() -> (Option<f64>, Option<f64>) {
    // 读取已写入帧总数。写入序为 fetch_add 后写槽位，因此读到 head=H 时
    // 只有序号 ≤ H-2 的槽位保证已写入（H-1 可能正在写入），有效读取区间再减一
    let head = FRAME_HEAD.load(Ordering::Relaxed);
    if head < 2 {
        return (None, None);
    }
    let usable = ((head - 1) as usize).min(MAX_FRAME_SAMPLES);
    if usable < MIN_FRAME_SAMPLES {
        return (None, None);
    }

    // 按写入顺序取最近 usable 帧（微秒数，时序递增），换算成相邻帧间隔 (ms)
    let start = (head - 1) as usize - usable;
    let mut values = Vec::with_capacity(usable);
    for seq in start..(head as usize - 1) {
        values.push(FRAME_RING[seq % MAX_FRAME_SAMPLES].load(Ordering::Relaxed) as f64);
    }

    // 相邻帧间隔 → 毫秒（微秒差 / 1000）；乱序（理论上不该发生）丢弃
    let mut diffs: Vec<f64> = values
        .windows(2)
        .map(|w| (w[1] - w[0]) / 1000.0)
        .filter(|d| *d > 0.0)
        .collect();

    if diffs.len() < MIN_FRAME_SAMPLES {
        return (None, None);
    }

    // 平均帧时间：窗口总时长 / 帧间隔数（与 FPS 互为倒数，口径一致）
    let avg_ms = diffs.iter().sum::<f64>() / diffs.len() as f64;

    // 99 百分位帧时间：升序排序后取 99% 分位索引（最慢的 1% 帧）
    diffs.sort_by(|a, b| a.partial_cmp(b).unwrap_or(std::cmp::Ordering::Equal));
    let idx = ((diffs.len() as f64) * 0.99).ceil() as usize - 1;
    let p99_ms = diffs[idx.min(diffs.len() - 1)];

    let fps_1pct = if p99_ms > 0.5 && p99_ms < 1000.0 {
        Some(1000.0 / p99_ms)
    } else {
        None
    };
    let frame_time = if avg_ms > 0.0 && avg_ms < 1000.0 {
        Some(avg_ms)
    } else {
        None
    };

    (fps_1pct, frame_time)
}

/// 获取最近结算的 1% Low FPS
pub fn get_fps_1pct() -> Option<f64> {
    *SHARED.last_fps_1pct.lock().unwrap_or_else(|e| e.into_inner())
}

/// 获取最近结算的平均帧时间 (ms)
pub fn get_frame_time() -> Option<f64> {
    *SHARED.last_frame_time.lock().unwrap_or_else(|e| e.into_inner())
}

/// 启动 ETW FPS 监听（幂等）
pub fn ensure_fps_monitor() {
    if STARTED.swap(true, Ordering::SeqCst) {
        return;
    }

    unsafe {
        // 1. 创建实时跟踪会话
        // BufferSize 必须包含会话名空间（Windows 会把名字复制进缓冲尾部）
        let name_bytes = SESSION_NAME.len() * 2;
        let total = std::mem::size_of::<EVENT_TRACE_PROPERTIES>() + name_bytes;
        let mut buffer = vec![0u8; total];
        let props = buffer.as_mut_ptr() as *mut EVENT_TRACE_PROPERTIES;

        (*props).Wnode.BufferSize = total as u32;
        (*props).Wnode.ClientContext = 1; // QPC 时间戳
        (*props).BufferSize = 64;
        (*props).MinimumBuffers = 2;
        (*props).MaximumBuffers = 16;
        (*props).LogFileMode = PROCESS_TRACE_MODE_REAL_TIME as u32;
        (*props).FlushTimer = 1;
        (*props).LoggerNameOffset = 0;

        let session_name = PCWSTR(SESSION_NAME.as_ptr());

        let mut trace_handle = CONTROLTRACE_HANDLE::default();
        let status = StartTraceW(&mut trace_handle, session_name, props);
        if status != WIN32_ERROR(0) {
            // 会话可能已存在（上次异常退出残留），停止同名会话后重试一次
            let mut stop_props: EVENT_TRACE_PROPERTIES = std::mem::zeroed();
            stop_props.Wnode.BufferSize = std::mem::size_of::<EVENT_TRACE_PROPERTIES>() as u32;
            let stop_handle = CONTROLTRACE_HANDLE::default();
            let _ = StopTraceW(stop_handle, session_name, &mut stop_props);
            let mut trace_handle2 = CONTROLTRACE_HANDLE::default();
            let status2 = StartTraceW(&mut trace_handle2, session_name, props);
            if status2 != WIN32_ERROR(0) {
                // FPS 不可用（无权限等）
                return;
            }
            trace_handle = trace_handle2;
        }

        // 2. 启用两个 provider（Analytic channel, Keyword 匹配 Present 事件）
        let level = TRACE_LEVEL_INFORMATION as u8;
        let d3d9_guid = PROVIDER_D3D9;
        let dxgi_guid = PROVIDER_DXGI;
        let _ = EnableTraceEx2(
            trace_handle,
            &d3d9_guid,
            EVENT_TRACE_CONTROL_ENABLE,
            level,
            PRESENT_KEYWORD,
            0,
            0,
            None,
        );
        let _ = EnableTraceEx2(
            trace_handle,
            &dxgi_guid,
            EVENT_TRACE_CONTROL_ENABLE,
            level,
            PRESENT_KEYWORD,
            0,
            0,
            None,
        );
        let _ = d3d9_guid;
        let _ = dxgi_guid;

        // 3. 打开实时跟踪流（回调的 UserContext 指向共享状态）
        let mut logfile: EVENT_TRACE_LOGFILEW = std::mem::zeroed();
        logfile.LoggerName = windows::core::PWSTR(SESSION_NAME.as_ptr() as *mut u16);
        logfile.Anonymous1.ProcessTraceMode =
            PROCESS_TRACE_MODE_REAL_TIME | PROCESS_TRACE_MODE_EVENT_RECORD;
        logfile.Anonymous2.EventRecordCallback = Some(on_event);
        logfile.Context = &*SHARED as *const FpsShared as *mut c_void;

        let process_handle = OpenTraceW(&mut logfile);
        if process_handle.Value == u64::MAX {
            return;
        }

        // 4. ProcessTrace 阻塞，放后台线程运行
        std::thread::spawn(move || {
            let handles = [process_handle];
            let _ = ProcessTrace(&handles, None, None);
            // 会话结束（应用退出/被停止）
        });
    }
}
