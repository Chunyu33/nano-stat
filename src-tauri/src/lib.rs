//! NanoStat - 硬件监控应用
//! 
//! 类似游戏++的硬件监控工具，提供：
//! - 硬件概览信息展示
//! - 游戏内实时监控面板
//! - 可自定义的监控设置

pub mod hardware;

use hardware::types::{HardwareOverview, RealtimeStats, MonitorSettings, MonitorPosition, MemCleanResult, FloatballStats, AutoCleanRecord};
use std::sync::{Mutex, atomic::{AtomicI64, Ordering}};
use std::fs;
use std::path::PathBuf;
use once_cell::sync::Lazy;
use tauri::{Manager, WebviewUrl, WebviewWindowBuilder};

/// 获取配置文件路径
fn get_config_path() -> PathBuf {
    let config_dir = dirs::config_dir()
        .unwrap_or_else(|| PathBuf::from("."))
        .join("NanoStat");
    
    // 确保目录存在
    fs::create_dir_all(&config_dir).ok();
    
    config_dir.join("settings.json")
}

/// 从文件加载设置
fn load_settings_from_file() -> MonitorSettings {
    let path = get_config_path();
    if path.exists() {
        if let Ok(content) = fs::read_to_string(&path) {
            if let Ok(settings) = serde_json::from_str(&content) {
                return settings;
            }
        }
        // 走到这里说明读取或解析失败：把损坏文件改名保留为 .bak，
        // 避免下次保存时被静默覆盖，用户至少能找回旧配置排查
        let bak = path.with_extension("json.bak");
        let _ = fs::rename(&path, &bak);
    }
    MonitorSettings::default()
}

/// 保存设置到文件（原子写：先写临时文件再改名替换，
/// 进程崩溃/断电不会留下损坏的 JSON）
fn save_settings_to_file(settings: &MonitorSettings) -> Result<(), String> {
    let path = get_config_path();
    let content = serde_json::to_string_pretty(settings)
        .map_err(|e| format!("Failed to serialize settings: {}", e))?;
    let tmp = path.with_extension("json.tmp");
    fs::write(&tmp, content)
        .map_err(|e| format!("Failed to write settings file: {}", e))?;
    // std::fs::rename 在 Windows 上使用 MOVEFILE_REPLACE_EXISTING，可覆盖旧文件
    fs::rename(&tmp, &path)
        .map_err(|e| format!("Failed to replace settings file: {}", e))?;
    Ok(())
}

/// 全局监控设置
static MONITOR_SETTINGS: Lazy<Mutex<MonitorSettings>> = Lazy::new(|| {
    Mutex::new(load_settings_from_file())
});

/// 界面语言（由前端在启动与切换时通过 apply_language 同步）
///
/// 语言本身存在前端 localStorage（与主题同一套跨窗口机制），后端只保留一份内存镜像：
/// 托盘菜单文案与悬浮面板宽度估算需要它，且这两处都不能等到窗口创建后再问前端。
static UI_LANGUAGE: Lazy<Mutex<String>> = Lazy::new(|| Mutex::new("zh-CN".to_string()));

/// 当前界面语言（锁中毒时回退简中，不让一处 panic 拖垮命令）
fn ui_language() -> String {
    UI_LANGUAGE.lock().unwrap_or_else(|e| e.into_inner()).clone()
}

/// 托盘菜单文案：只翻这两条，未识别的语言码回落英文
fn tray_labels(lang: &str) -> (&'static str, &'static str) {
    match lang {
        "zh-CN" => ("显示主窗口", "退出"),
        "zh-TW" => ("顯示主視窗", "結束"),
        "ja" => ("ウィンドウを表示", "終了"),
        _ => ("Show window", "Quit"),
    }
}

/// 构建托盘菜单（创建时与切换语言时共用）
fn build_tray_menu(app: &tauri::AppHandle, lang: &str) -> tauri::Result<tauri::menu::Menu<tauri::Wry>> {
    use tauri::menu::{MenuBuilder, MenuItemBuilder};
    let (show_label, quit_label) = tray_labels(lang);
    let show_item = MenuItemBuilder::with_id("show", show_label).build(app)?;
    let quit_item = MenuItemBuilder::with_id("quit", quit_label).build(app)?;
    MenuBuilder::new(app)
        .item(&show_item)
        .separator()
        .item(&quit_item)
        .build()
}

/// 悬浮面板每项的横向宽度估算（em）
/// 中文标签最短（如「网络」），英文/日文更长（Network / ネットワーク），
/// 沿用 7.0em 会算窄、把面板内容裁掉，所以按语言放宽
fn overlay_item_em() -> f64 {
    match ui_language().as_str() {
        "en" => 8.0,
        "ja" => 8.3,
        _ => 7.0,
    }
}

/// 悬浮窗口标签
const OVERLAY_WINDOW_LABEL: &str = "overlay";

/// 悬浮球窗口标签
const FLOATBALL_WINDOW_LABEL: &str = "floatball";

/// 自动内存释放冷却时间（毫秒）：可用内存长期低于阈值时，反复清待机列表
/// 会导致缓存页反复回读磁盘（游戏里表现为持续卡顿），所以强制间隔 10 分钟
const AUTO_CLEAN_COOLDOWN_MS: i64 = 10 * 60 * 1000;

/// 上次自动内存释放的时间戳（毫秒）；仅后台线程写入，Relaxed 精度足够
static LAST_AUTO_CLEAN_MS: AtomicI64 = AtomicI64::new(0);

/// 最近一次自动内存释放的完整记录（None = 本次运行以来尚未触发过）。
/// 旧实现把 run_release 结果直接丢弃，用户无法区分"没触发/没效果/权限不足失败"
static LAST_AUTO_CLEAN: Lazy<Mutex<Option<AutoCleanRecord>>> = Lazy::new(|| Mutex::new(None));

/// 自动内存释放轮询：由后台线程每 5 秒调用一次，
/// 只做轻量阈值检查，达标后才执行完整释放流程；
/// 需要传 AppHandle 用于广播释放结果（内存卡片监听展示）
fn auto_clean_tick(app: &tauri::AppHandle) {
    let settings = MONITOR_SETTINGS.lock().unwrap_or_else(|e| e.into_inner()).clone();
    if !settings.auto_clean_enabled {
        return;
    }

    // 冷却检查放在阈值检查之前：先快速排除刚清理过的情况
    let now = chrono::Utc::now().timestamp_millis();
    if now - LAST_AUTO_CLEAN_MS.load(Ordering::Relaxed) < AUTO_CLEAN_COOLDOWN_MS {
        return;
    }

    // 按内存占用率判定（与 UI 显示同一口径，见 memclean::memory_used_percent）。
    // 旧版按"可用内存 MB"判定：Windows 的"可用"含待机缓存、常年远高于阈值，
    // 大内存机器几乎永远无法触发——这是"设置了阈值但不执行"反馈的主因
    if hardware::memclean::memory_used_percent() < settings.auto_clean_threshold_percent as f64 {
        return;
    }

    let result = hardware::memclean::run_release();
    LAST_AUTO_CLEAN_MS.store(now, Ordering::Relaxed);

    // 记录并广播最近一次自动释放结果，内存卡片展示"时间 + 释放量 + 权限提示"
    let record = AutoCleanRecord {
        at_ms: now,
        freed_mb: result.freed_mb,
        standby_purged: result.standby_purged,
        needs_admin: result.needs_admin,
        error: result.error,
    };
    *LAST_AUTO_CLEAN.lock().unwrap_or_else(|e| e.into_inner()) = Some(record.clone());
    use tauri::Emitter;
    let _ = app.emit("auto-clean-executed", &record);
}

/// 获取硬件概览信息
/// 
/// 返回完整的系统硬件信息，包括 CPU、GPU、内存、磁盘和网络。
/// 重采集命令必须异步 + 阻塞线程池执行：Tauri 2 同步 command 默认在
/// 主线程运行，会占用 UI/事件线程（尤其 refresh_all 全量刷新时）
#[tauri::command]
async fn get_hardware_overview() -> Result<HardwareOverview, String> {
    tauri::async_runtime::spawn_blocking(hardware::get_hardware_overview)
        .await
        .map_err(|e| format!("硬件概览采集任务失败: {}", e))
}

/// 获取实时监控数据
/// 
/// 返回用于游戏内监控面板的实时数据；每秒轮询，异步化理由同上
#[tauri::command]
async fn get_realtime_stats() -> Result<RealtimeStats, String> {
    tauri::async_runtime::spawn_blocking(hardware::get_realtime_stats)
        .await
        .map_err(|e| format!("实时数据采集任务失败: {}", e))
}

/// 检查 LHM 温度采集所需的 PawnIO 驱动是否缺失（供 UI 提示引导安装）
#[tauri::command]
fn is_lhm_driver_missing() -> bool {
    hardware::lhm::is_driver_missing()
}

/// 判断是否为便携版（exe 同目录存在 portable.txt 标记文件）
/// 便携版不进行自动检查更新，也不内置安装器更新
#[tauri::command]
fn is_portable() -> bool {
    std::env::current_exe()
        .ok()
        .and_then(|p| p.parent().map(|dir| dir.join("portable.txt")))
        .map(|flag| flag.exists())
        .unwrap_or(false)
}

/// 退出应用（侧栏退出按钮二次确认后调用）
/// 真正退出进程，区别于标题栏关闭按钮的最小化到托盘
#[tauri::command]
fn exit_app(app: tauri::AppHandle) {
    app.exit(0);
}

/// 一键释放内存（通用）：清理待机列表 + 修剪闲置进程工作集
#[tauri::command]
async fn release_memory() -> Result<MemCleanResult, String> {
    // 清理含 CPU 采样与内核记账等待，总耗时约 1 秒；
    // 放入阻塞线程池执行，避免占用异步运行时影响其他 command
    let result = tauri::async_runtime::spawn_blocking(hardware::memclean::run_release)
        .await
        .map_err(|e| format!("内存释放任务失败: {}", e))?;
    // 手动释放也计入自动释放的冷却：刚清完时可用内存充足，
    // 自动释放不应紧接着又触发一遍
    LAST_AUTO_CLEAN_MS.store(chrono::Utc::now().timestamp_millis(), Ordering::Relaxed);
    Ok(result)
}

/// 查询最近一次自动内存释放记录（本次运行尚未触发过时返回 null）
#[tauri::command]
fn get_last_auto_clean() -> Option<AutoCleanRecord> {
    LAST_AUTO_CLEAN.lock()
        .unwrap_or_else(|e| e.into_inner())
        .clone()
}

/// 获取当前监控设置
#[tauri::command]
fn get_monitor_settings() -> MonitorSettings {
    MONITOR_SETTINGS.lock().unwrap_or_else(|e| e.into_inner()).clone()
}

/// 更新监控设置
#[tauri::command]
async fn update_monitor_settings(
    app: tauri::AppHandle,
    settings: MonitorSettings,
) -> Result<(), String> {
    // 记录旧设置：悬浮球开关的切换方向（开→关隐藏，关→开显示）需要对比才知道
    let old_settings = MONITOR_SETTINGS.lock()
        .map_err(|e| format!("Failed to lock settings: {}", e))?
        .clone();

    // 位置只由悬浮球拖动时的 save_floatball_position 写入，设置弹窗没有位置编辑；
    // 弹窗以打开瞬间的快照整体回写，不保留旧位置的话，弹窗打开期间的拖动会被旧值覆盖
    let mut new_settings = settings;
    new_settings.floatball_x = old_settings.floatball_x;
    new_settings.floatball_y = old_settings.floatball_y;

    // 先落盘成功，再更新内存：保存失败时内存保持旧值，
    // 避免"内存已是新值、文件还是旧值"的状态分裂（重启后设置回退）
    save_settings_to_file(&new_settings)?;

    // 锁只包内存赋值，不跨文件 I/O，避免阻塞读取设置的其他调用方
    {
        let mut current = MONITOR_SETTINGS.lock()
            .map_err(|e| format!("Failed to lock settings: {}", e))?;
        *current = new_settings.clone();
    }

    // 通知悬浮窗口设置已变更（前端监听后更新显示）
    use tauri::Emitter;
    let _ = app.emit("settings-changed", &new_settings);
    
    // 位置/字号变化时同步调整悬浮窗口尺寸（容器随字号自适应，幂等）
    if let Some(window) = app.get_webview_window(OVERLAY_WINDOW_LABEL) {
        let _ = update_overlay_position(&window, &new_settings.position);
    }

    // 悬浮球联动：开关切换显隐（窗口已存在时由 show 内部处理复用）；
    // 置顶变化实时生效，无需重启悬浮球
    match (old_settings.floatball_enabled, new_settings.floatball_enabled) {
        (false, true) => show_floatball_window(&app)?,
        (true, false) => hide_floatball_window(&app)?,
        _ => {}
    }
    if new_settings.floatball_enabled {
        if let Some(window) = app.get_webview_window(FLOATBALL_WINDOW_LABEL) {
            let _ = window.set_always_on_top(new_settings.floatball_always_on_top);
            // 直径变化时同步窗口尺寸（画布按短边自适应，前端无需改动）
            if old_settings.floatball_size != new_settings.floatball_size {
                let px = new_settings.floatball_size
                    .clamp(FLOATBALL_SIZE_MIN as u8, FLOATBALL_SIZE_MAX as u8) as f64;
                let _ = window.set_size(tauri::Size::Logical(tauri::LogicalSize::new(px, px)));
            }
        }
    }
    
    Ok(())
}

/// 同步界面语言
///
/// 前端在启动与切换语言时调用：重建托盘菜单（文案硬编码在 Rust 里），
/// 并按新语言重算已显示的悬浮面板宽度（英文/日文标签更长）
#[tauri::command]
fn apply_language(app: tauri::AppHandle, lang: String) -> Result<(), String> {
    {
        let mut current = UI_LANGUAGE
            .lock()
            .map_err(|e| format!("Failed to lock language: {}", e))?;
        *current = lang.clone();
    }

    // 托盘菜单必须重建：MenuItem 的文案创建后不可改
    if let Some(tray) = app.tray_by_id("main") {
        let menu = build_tray_menu(&app, &lang).map_err(|e| e.to_string())?;
        tray.set_menu(Some(menu)).map_err(|e| e.to_string())?;
    }

    // 面板正在显示时立即按新语言重算尺寸；未显示时下次 show 会按新语言算
    if let Some(window) = app.get_webview_window(OVERLAY_WINDOW_LABEL) {
        let position = MONITOR_SETTINGS
            .lock()
            .unwrap_or_else(|e| e.into_inner())
            .position
            .clone();
        if let Err(e) = update_overlay_position(&window, &position) {
            // 尺寸重算失败不该阻断语言切换，只记录
            eprintln!("按语言重算悬浮面板尺寸失败: {}", e);
        }
    }

    Ok(())
}

/// 显示游戏内监控悬浮窗口
#[tauri::command]
async fn show_overlay_window(app: tauri::AppHandle) -> Result<(), String> {
    let settings = MONITOR_SETTINGS.lock()
        .map_err(|e| format!("Failed to lock settings: {}", e))?
        .clone();
    
    // 如果窗口已存在，直接显示
    if let Some(window) = app.get_webview_window(OVERLAY_WINDOW_LABEL) {
        window.show().map_err(|e| e.to_string())?;
        update_overlay_position(&window, &settings.position)?;
        return Ok(());
    }
    
    // 获取主显示器信息
    let monitor = app.primary_monitor()
        .map_err(|e| e.to_string())?
        .ok_or("No primary monitor found")?;
    
    let screen_size = monitor.size();
    let scale_factor = monitor.scale_factor();
    
    // 计算窗口尺寸（根据位置、显示项与字号调整，紧凑尺寸）
    let (width, height) = overlay_window_size(&settings.position, &settings);
    let (width, height) = (width as i32, height as i32);
    
    // 计算窗口位置
    let (x, y) = calculate_overlay_position(
        &settings.position,
        screen_size.width as f64 / scale_factor,
        screen_size.height as f64 / scale_factor,
        width as f64,
        height as f64,
    );
    
    // 创建悬浮窗口
    let window = WebviewWindowBuilder::new(
        &app,
        OVERLAY_WINDOW_LABEL,
        WebviewUrl::App("overlay.html".into()),
    )
    .title("NanoStat Monitor")
    .inner_size(width as f64, height as f64)
    .position(x, y)
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .always_on_top(true)
    .skip_taskbar(true)
    .resizable(false)
    .focused(false)
    .build()
    .map_err(|e| e.to_string())?;
    
    // 设置窗口透明度
    window.set_ignore_cursor_events(true).ok();
    
    Ok(())
}

/// 隐藏游戏内监控悬浮窗口
#[tauri::command]
async fn hide_overlay_window(app: tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(OVERLAY_WINDOW_LABEL) {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// 悬浮球直径的可调边界 (逻辑像素)：太小读数挤不下，太大占桌面
const FLOATBALL_SIZE_MIN: f64 = 64.0;
const FLOATBALL_SIZE_MAX: f64 = 160.0;

/// 显示桌面悬浮球窗口（设置开启或启动时创建；已存在则只显示并同步置顶状态）
///
/// 同步实现：窗口创建/显隐是毫秒级操作，命令与设置联动都走这个内部函数
fn show_floatball_window(app: &tauri::AppHandle) -> Result<(), String> {
    let settings = MONITOR_SETTINGS.lock()
        .map_err(|e| format!("Failed to lock settings: {}", e))?
        .clone();
    // 直径从设置读取并钳制到边界（旧配置文件里可能存在越界值）
    let size = settings.floatball_size.clamp(64, 160) as f64;

    if let Some(window) = app.get_webview_window(FLOATBALL_WINDOW_LABEL) {
        let _ = window.show();
        let _ = window.set_always_on_top(settings.floatball_always_on_top);
        return Ok(());
    }

    // 初始位置：有历史位置用历史（重启还原），否则放屏幕右下（避开任务栏与托盘留边）
    let (x, y) = if settings.floatball_x != 0.0 || settings.floatball_y != 0.0 {
        (settings.floatball_x, settings.floatball_y)
    } else {
        let monitor = app.primary_monitor()
            .map_err(|e| e.to_string())?
            .ok_or("No primary monitor found")?;
        let screen_width = monitor.size().width as f64 / monitor.scale_factor();
        let screen_height = monitor.size().height as f64 / monitor.scale_factor();
        (screen_width - size - 40.0, screen_height - size - 80.0)
    };

    WebviewWindowBuilder::new(
        app,
        FLOATBALL_WINDOW_LABEL,
        WebviewUrl::App("floatball.html".into()),
    )
    .title("NanoStat FloatBall")
    .inner_size(size, size)
    // Windows 会按系统最小窗口宽度钳制创建尺寸（96 宽会被顶到约 132），
    // 显式声明最小尺寸压掉该行为，窗口是正方形，球才是圆的；
    // 最小值取可调下界而非当前直径，用户调小到 64 也能生效
    .min_inner_size(FLOATBALL_SIZE_MIN, FLOATBALL_SIZE_MIN)
    .position(x, y)
    .decorations(false)
    .transparent(true)
    .shadow(false)
    .always_on_top(settings.floatball_always_on_top)
    .skip_taskbar(true)
    .resizable(false)
    .focused(false)
    .build()
    .map_err(|e| e.to_string())?;

    Ok(())
}

/// 隐藏桌面悬浮球窗口（窗口保留，再次开启时秒显）
fn hide_floatball_window(app: &tauri::AppHandle) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(FLOATBALL_WINDOW_LABEL) {
        window.hide().map_err(|e| e.to_string())?;
    }
    Ok(())
}

/// 显示桌面悬浮球
#[tauri::command]
async fn show_floatball(app: tauri::AppHandle) -> Result<(), String> {
    show_floatball_window(&app)
}

/// 隐藏桌面悬浮球
#[tauri::command]
async fn hide_floatball(app: tauri::AppHandle) -> Result<(), String> {
    hide_floatball_window(&app)
}

/// 保存悬浮球拖动后的位置（前端拖动结束节流调用，重启后还原）
///
/// 与 update_monitor_settings 相同的"先落盘再更新内存"顺序，避免状态分裂；
/// 保存后广播 settings-changed 保持各窗口的设置快照一致
#[tauri::command]
async fn save_floatball_position(app: tauri::AppHandle, x: f64, y: f64) -> Result<(), String> {
    let mut settings = MONITOR_SETTINGS.lock()
        .map_err(|e| format!("Failed to lock settings: {}", e))?
        .clone();
    settings.floatball_x = x;
    settings.floatball_y = y;
    save_settings_to_file(&settings)?;
    *MONITOR_SETTINGS.lock()
        .map_err(|e| format!("Failed to lock settings: {}", e))? = settings.clone();
    use tauri::Emitter;
    let _ = app.emit("settings-changed", &settings);
    Ok(())
}

/// 悬浮球每秒轮询的轻量内存数据（只刷新内存计数器，不拉全量实时指标）
#[tauri::command]
async fn get_floatball_stats() -> Result<FloatballStats, String> {
    tauri::async_runtime::spawn_blocking(hardware::memory::get_floatball_stats)
        .await
        .map_err(|e| format!("悬浮球数据采集任务失败: {}", e))
}

/// 更新悬浮窗口位置
#[tauri::command]
async fn update_overlay_position_cmd(app: tauri::AppHandle, position: MonitorPosition) -> Result<(), String> {
    if let Some(window) = app.get_webview_window(OVERLAY_WINDOW_LABEL) {
        update_overlay_position(&window, &position)?;
    }
    Ok(())
}

/// 计算悬浮窗口位置
fn calculate_overlay_position(
    position: &MonitorPosition,
    screen_width: f64,
    screen_height: f64,
    window_width: f64,
    window_height: f64,
) -> (f64, f64) {
    // 悬浮窗与屏幕边缘保留 8px 逻辑间距：完全贴边时，圆角玻璃面板会紧贴屏幕边缘，
    // 视觉上没有边距、圆角也被屏幕边缘吞掉（尤其左右居中位置最明显）；
    // 居中定位的轴向不受影响，只有与屏幕边缘相邻的那一侧被推入 8px
    let margin = 8.0;
    match position {
        MonitorPosition::TopCenter => (
            (screen_width - window_width) / 2.0,
            margin,
        ),
        MonitorPosition::BottomCenter => (
            (screen_width - window_width) / 2.0,
            screen_height - window_height - margin,
        ),
        MonitorPosition::LeftCenter => (
            margin,
            (screen_height - window_height) / 2.0,
        ),
        MonitorPosition::RightCenter => (
            screen_width - window_width - margin,
            (screen_height - window_height) / 2.0,
        ),
        MonitorPosition::TopLeft => (margin, margin),
        MonitorPosition::TopRight => (screen_width - window_width - margin, margin),
        MonitorPosition::BottomLeft => (margin, screen_height - window_height - margin),
        MonitorPosition::BottomRight => (
            screen_width - window_width - margin,
            screen_height - window_height - margin,
        ),
    }
}

/// 根据位置、显示项数量与文字大小返回窗口尺寸（容器随内容自适应，保证不裁剪）
fn overlay_window_size(position: &MonitorPosition, settings: &MonitorSettings) -> (f64, f64) {
    // 字号范围 10-20，超出时钳制（默认 12）
    let fs = settings.font_size.clamp(10, 20) as f64;
    // 每项宽度估算随界面语言变化（英文/日文标签更长）
    let em = overlay_item_em();
    // 启用的显示项数量（决定水平宽度 / 垂直高度）
    let d = &settings.display_items;
    let n = [
        d.cpu, d.cpu_temp, d.gpu, d.gpu_temp, d.memory, d.network, d.fps,
        d.fps_1pct, d.vram, d.disk, d.cpu_freq, d.gpu_freq, d.gpu_power,
    ]
    .iter()
    .filter(|v| **v)
    .count()
    .max(1) as f64;

    match position {
        // 水平条（上下中 + 四角）：
        // 宽度 = padding 28px + 每项约 em 宽 + 项间距 1.1em×(n-1)，
        // 每项内容（标签+数值）按 em 估算（含语言差异余量），随字号线性增长
        MonitorPosition::TopCenter
        | MonitorPosition::BottomCenter
        | MonitorPosition::TopLeft
        | MonitorPosition::TopRight
        | MonitorPosition::BottomLeft
        | MonitorPosition::BottomRight => {
            let width = 28.0 + fs * (em * n - 1.1);
            (width, fs * 1.1 + 10.0)
        }
        // 垂直条（左右中）：
        // 高度按实际 CSS 行高与行间距估算，避免窗口比内容高出一大截。
        MonitorPosition::LeftCenter | MonitorPosition::RightCenter => {
            let width = 28.0 + fs * em;
            let height = 10.0 + n * (fs * 1.1) + (n - 1.0) * (fs * 0.25);
            (width, height)
        }
    }
}

/// 更新悬浮窗口位置的辅助函数
fn update_overlay_position(window: &tauri::WebviewWindow, position: &MonitorPosition) -> Result<(), String> {
    // 读取当前设置的文字大小，窗口尺寸随字号自适应
    let settings = MONITOR_SETTINGS.lock()
        .map_err(|e| format!("Failed to lock settings: {}", e))?
        .clone();
    
    let monitor = window.primary_monitor()
        .map_err(|e| e.to_string())?
        .ok_or("No primary monitor found")?;
    
    let screen_size = monitor.size();
    let scale_factor = monitor.scale_factor();
    
    // 根据位置、显示项与字号调整窗口尺寸
    let (width, height) = overlay_window_size(position, &settings);
    
    // 先设置窗口尺寸
    window.set_size(tauri::Size::Logical(tauri::LogicalSize::new(width, height)))
        .map_err(|e| e.to_string())?;
    
    let (x, y) = calculate_overlay_position(
        position,
        screen_size.width as f64 / scale_factor,
        screen_size.height as f64 / scale_factor,
        width,
        height,
    );
    
    window.set_position(tauri::Position::Logical(tauri::LogicalPosition::new(x, y)))
        .map_err(|e| e.to_string())?;
    
    Ok(())
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .plugin(tauri_plugin_opener::init())
        .plugin(tauri_plugin_updater::Builder::new().build())
        .invoke_handler(tauri::generate_handler![
            get_hardware_overview,
            get_realtime_stats,
            release_memory,
            exit_app,
            is_lhm_driver_missing,
            is_portable,
            get_monitor_settings,
            update_monitor_settings,
            apply_language,
            show_overlay_window,
            hide_overlay_window,
            update_overlay_position_cmd,
            show_floatball,
            hide_floatball,
            save_floatball_position,
            get_floatball_stats,
            get_last_auto_clean,
        ])
        .setup(|app| {
            // 启动页切换：前端就绪后关闭 splash、显示主窗口（带 8s 超时兜底）
            {
                use tauri::Listener;
                if let (Some(main), Some(splash)) = (
                    app.get_webview_window("main"),
                    app.get_webview_window("splash"),
                ) {
                    let main_clone = main.clone();
                    let splash_clone = splash.clone();
                    app.listen("main-ready", move |_| {
                        let _ = splash_clone.close();
                        let _ = main_clone.show();
                        let _ = main_clone.set_focus();
                    });
                    // 兜底：8 秒后仍未收到就绪事件也切换（防止 splash 卡死）
                    std::thread::spawn(move || {
                        std::thread::sleep(std::time::Duration::from_secs(8));
                        let _ = splash.close();
                        let _ = main.show();
                    });
                }
            }

            // 启动 LHM 温度采集桥接进程（懒加载；驱动可选，未安装时自动回退 WMI）
            hardware::lhm::ensure_bridge(app.handle());
            // 启动 ETW FPS 监听（无注入；需要管理员权限）
            hardware::fps::ensure_fps_monitor();

            // 启动自动内存释放后台线程：线程本身只做轻量阈值检查（每 5 秒），
            // 不会对性能产生影响，实际的释放流程在阈值达到时才执行；
            // AppHandle 克隆进线程，用于广播自动释放结果事件
            let auto_clean_app = app.handle().clone();
            std::thread::spawn(move || loop {
                std::thread::sleep(std::time::Duration::from_secs(5));
                auto_clean_tick(&auto_clean_app);
            });
            
            // 创建系统托盘
            use tauri::tray::{TrayIconBuilder, MouseButton, MouseButtonState};

            // 菜单文案随界面语言（此时前端可能还没同步语言，先用当前镜像，切换时再重建）
            let menu = build_tray_menu(app.handle(), &ui_language())?;

            // 创建托盘图标（固定 id，apply_language 需要靠它取到实例重建菜单）
            let _tray = TrayIconBuilder::with_id("main")
                .icon(app.default_window_icon().unwrap().clone())
                .menu(&menu)
                .show_menu_on_left_click(false)
                .on_menu_event(|app, event| {
                    match event.id().as_ref() {
                        "show" => {
                            if let Some(window) = app.get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                        "quit" => {
                            app.exit(0);
                        }
                        _ => {}
                    }
                })
                .on_tray_icon_event(|tray, event| {
                    if let tauri::tray::TrayIconEvent::Click { button, button_state, .. } = event {
                        if button == MouseButton::Left && button_state == MouseButtonState::Up {
                            if let Some(window) = tray.app_handle().get_webview_window("main") {
                                let _ = window.show();
                                let _ = window.set_focus();
                            }
                        }
                    }
                })
                .build(app)?;
            
            // 如果设置中启用了游戏内监控，自动显示悬浮窗口
            let settings = MONITOR_SETTINGS.lock().unwrap_or_else(|e| e.into_inner()).clone();
            if settings.enabled {
                let app_handle = app.handle().clone();
                // 延迟一点启动，确保主窗口已经准备好
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(500));
                    tauri::async_runtime::block_on(async {
                        let _ = show_overlay_window(app_handle).await;
                    });
                });
            }

            // 启动时按设置自动创建悬浮球（延迟稍长，避开启动期窗口创建高峰）
            if settings.floatball_enabled {
                let app_handle = app.handle().clone();
                std::thread::spawn(move || {
                    std::thread::sleep(std::time::Duration::from_millis(800));
                    if let Err(e) = show_floatball_window(&app_handle) {
                        eprintln!("启动悬浮球失败: {}", e);
                    }
                });
            }
            
            Ok(())
        })
        .run(tauri::generate_context!())
        .expect("error while running tauri application");
}
