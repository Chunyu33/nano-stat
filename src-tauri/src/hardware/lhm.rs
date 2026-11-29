//! LHM (LibreHardwareMonitor) 桥接模块
//!
//! 管理 lhm-bridge 子进程的生命周期：
//! - 启动：应用启动时拉起 bridge 子进程；意外退出后带 60 秒退避自动重启
//! - bridge 持续输出 JSON Lines 温度流（每 1 秒一行），本模块后台线程解析缓存
//! - 若 PawnIO 驱动未安装，bridge 输出错误标记退出，本模块标记 driver_missing，
//!   上层回退到 WMI / N/A
//!
//! 协议（JSON Lines over stdout）：
//!   {"cpu_temp":55.2,"gpu_temp":63.4,"mb_temp":42.0,"timestamp":1723000000000}
//!   错误: {"error":"PAWNIO_NOT_INSTALLED"}  + exit code 2

use std::io::{BufRead, BufReader};
use std::path::PathBuf;
use std::process::{Child, Command, Stdio};
// Windows 扩展：creation_flags（隐藏子进程控制台窗口）
#[cfg(windows)]
use std::os::windows::process::CommandExt;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use once_cell::sync::Lazy;
use serde::Deserialize;
use tauri::Manager;

/// bridge 意外退出后的重启退避间隔：
/// 若环境性故障（驱动被卸载等）导致拉起即崩，退避可避免进程风暴
const RESPAWN_BACKOFF: Duration = Duration::from_secs(60);

/// bridge 输出的温度快照（与 C# 端字段对应）
#[derive(Debug, Clone, Deserialize)]
struct TempSnapshot {
    #[serde(default)]
    cpu_temp: Option<f32>,
    #[serde(default)]
    gpu_temp: Option<f32>,
    #[serde(default)]
    mb_temp: Option<f32>,
    #[serde(default)]
    error: Option<String>,
}

/// LHM 桥接状态
struct LhmState {
    /// 子进程句柄（None 表示未启动/已退出）
    child: Option<Child>,
    /// 最近一次温度快照
    snapshot: Option<TempSnapshot>,
    /// 快照时间（用于新鲜度检查）
    last_update: Instant,
    /// PawnIO 驱动是否未安装（决定上层是否回退 WMI）
    driver_missing: bool,
    /// 已解析的 bridge 可执行文件路径（None 表示找不到 bridge，不再尝试）
    path: Option<PathBuf>,
    /// bridge 最近一次退出的时间（None 表示运行中/从未启动）
    last_exit: Option<Instant>,
}

impl LhmState {
    fn new() -> Self {
        LhmState {
            child: None,
            snapshot: None,
            last_update: Instant::now() - Duration::from_secs(60),
            driver_missing: false,
            path: None,
            last_exit: None,
        }
    }
}

static LHM_STATE: Lazy<Mutex<LhmState>> = Lazy::new(|| Mutex::new(LhmState::new()));

/// 找到 bridge 可执行文件路径（优先打包后的 resources，其次开发目录）
fn find_bridge_path(app: &tauri::AppHandle) -> Option<PathBuf> {
    // 打包后：resources 保留相对结构（lhm-bridge/bin/.../lhm-bridge.exe）或扁平放置
    if let Ok(resource_dir) = app.path().resource_dir() {
        let candidates = [
            resource_dir.join("lhm-bridge/bin/Release/net8.0/win-x64/publish/lhm-bridge.exe"),
            resource_dir.join("lhm-bridge.exe"),
        ];
        for path in candidates {
            if path.exists() {
                return Some(path);
            }
        }
    }

    // 开发时：项目内 publish 产物
    let dev = PathBuf::from(env!("CARGO_MANIFEST_DIR"))
        .join("lhm-bridge/bin/Release/net8.0/win-x64/publish/lhm-bridge.exe");
    if dev.exists() {
        return Some(dev);
    }

    None
}

/// 拉起 bridge 子进程并启动读取线程；失败时记录 last_exit 以触发退避
fn try_spawn(state: &mut LhmState) {
    let Some(path) = state.path.clone() else {
        return;
    };

    let Ok(mut child) = Command::new(&path)
        .stdin(Stdio::piped()) // 保持 stdin 打开，父进程退出时 bridge 检测到 EOF 自行退出
        .stdout(Stdio::piped())
        .stderr(Stdio::null())
        // 隐藏子进程控制台窗口：bridge 是控制台子系统程序，GUI 父进程启动它时
        // 默认会新建 cmd 窗口，这里用 CREATE_NO_WINDOW 阻止
        .creation_flags(0x0800_0000) // CREATE_NO_WINDOW
        .spawn()
    else {
        // 拉起失败：记录时间触发退避，避免每次温度读取都重试
        state.last_exit = Some(Instant::now());
        return;
    };

    let stdout = match child.stdout.take() {
        Some(s) => s,
        None => {
            let _ = child.kill();
            state.last_exit = Some(Instant::now());
            return;
        }
    };

    state.child = Some(child);
    state.last_exit = None;

    // 后台线程持续读取并解析 JSON Lines
    std::thread::spawn(move || {
        let reader = BufReader::new(stdout);
        for line in reader.lines() {
            let Ok(line) = line else { break };
            let trimmed = line.trim();
            if trimmed.is_empty() {
                continue;
            }

            // 解析失败或空快照行直接跳过
            let Ok(snap) = serde_json::from_str::<TempSnapshot>(trimmed) else {
                continue;
            };

            // 错误标记：PawnIO 未安装（环境性故障，bridge 会自行退出且不应重启）
            if snap.error.as_deref() == Some("PAWNIO_NOT_INSTALLED") {
                let mut state = LHM_STATE.lock().unwrap_or_else(|e| e.into_inner());
                state.driver_missing = true;
                state.snapshot = None;
                continue;
            }

            // 更新缓存
            let mut state = LHM_STATE.lock().unwrap_or_else(|e| e.into_inner());
            state.snapshot = Some(snap);
            state.last_update = Instant::now();
        }
        // stdout 关闭 = bridge 退出：
        // 先 wait 回收子进程句柄（避免句柄泄漏），再记录退出时间供重启退避判断
        let mut state = LHM_STATE.lock().unwrap_or_else(|e| e.into_inner());
        if let Some(mut child) = state.child.take() {
            let _ = child.wait();
        }
        state.last_exit = Some(Instant::now());
    });
}

/// 启动 bridge 子进程（应用启动时调用一次；后续崩溃重启由读取路径按退避触发）
pub fn ensure_bridge(app: &tauri::AppHandle) {
    let mut state = LHM_STATE.lock().unwrap_or_else(|e| e.into_inner());
    // 解析并缓存 bridge 路径；找不到则标记不可用（上层回退 WMI），此后不再尝试
    state.path = find_bridge_path(app);
    try_spawn(&mut state);
}

/// PawnIO 驱动是否未安装（供 UI 提示用）
pub fn is_driver_missing() -> bool {
    LHM_STATE.lock().unwrap_or_else(|e| e.into_inner()).driver_missing
}

/// 读取温度快照的公共路径：处理 bridge 缺失/过期/自动重启，再按字段取值
fn read_temp(selector: impl Fn(&TempSnapshot) -> Option<f32>) -> Option<f32> {
    let mut state = LHM_STATE.lock().unwrap_or_else(|e| e.into_inner());
    if state.driver_missing {
        return None;
    }

    // bridge 进程不在（启动失败或意外退出）：带退避自动重启。
    // 注意 spawn 持锁执行但耗时仅毫秒级，不会阻塞轮询
    if state.child.is_none() {
        let backed_off = state
            .last_exit
            .map(|exited_at| exited_at.elapsed() < RESPAWN_BACKOFF)
            .unwrap_or(false);
        if !backed_off && state.path.is_some() {
            try_spawn(&mut state);
        }
        if state.child.is_none() {
            return None;
        }
    }

    // 数据超过 3 秒视为过期（bridge 每 1 秒输出一行）
    if state.last_update.elapsed() > Duration::from_secs(3) {
        return None;
    }
    state.snapshot.as_ref().and_then(selector)
}

/// 获取 CPU 温度（来自 LHM），数据超过 3 秒视为过期返回 None
pub fn get_cpu_temp() -> Option<f32> {
    read_temp(|snap| snap.cpu_temp)
}

/// 获取 GPU 温度（来自 LHM，NVML 不可用时的补充数据源）
pub fn get_gpu_temp() -> Option<f32> {
    read_temp(|snap| snap.gpu_temp)
}

/// 获取主板温度（预留能力，供后续 UI 扩展展示）
#[allow(dead_code)]
pub fn get_mb_temp() -> Option<f32> {
    read_temp(|snap| snap.mb_temp)
}
