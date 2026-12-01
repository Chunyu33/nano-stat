//! 硬件信息采集模块
//! 
//! 该模块负责采集系统硬件信息，包括：
//! - CPU 信息和使用率
//! - GPU 信息和使用率（NVIDIA）
//! - 内存使用情况
//! - 磁盘信息
//! - 网络流量统计

pub mod cpu;
pub mod gpu;
pub mod memory;
pub mod disk;
pub mod network;
pub mod game;
pub mod lhm;
pub mod fps;
pub mod display;
pub mod memclean;
pub mod types;

use types::*;
use std::sync::Mutex;
use once_cell::sync::Lazy;
use sysinfo::System;

/// 全局系统信息实例，用于持续监控
pub static SYSTEM: Lazy<Mutex<System>> = Lazy::new(|| {
    let mut sys = System::new_all();
    sys.refresh_all();
    Mutex::new(sys)
});

/// 获取完整的硬件概览信息
pub fn get_hardware_overview() -> HardwareOverview {
    let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
    // 概览只需要 CPU（使用率/频率）与内存；磁盘/网络走各自的独立采集器，
    // 不需要 refresh_all 的全量进程枚举（概览仅在首次/手动刷新时调用）
    sys.refresh_cpu_all();
    sys.refresh_memory();
    
    HardwareOverview {
        cpu: cpu::get_cpu_info(&sys),
        gpu: gpu::get_gpu_info(),
        memory: memory::get_memory_info(&sys),
        disks: disk::get_disk_info(&sys),
        network: network::get_network_info(&sys),
        display: display::get_display_info(),
    }
}

/// 获取实时监控数据（用于游戏内监控面板）
pub fn get_realtime_stats() -> RealtimeStats {
    // 步骤 1：锁内只做 sysinfo 刷新与取值快照（毫秒级），
    // 避免与慢速查询（WMI/管道刷新/进程枚举）互相阻塞
    let (cpu_usage, cpu_frequency, memory_info, memory_usage) = {
        let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
        // 实时监控只关心 CPU、内存的使用率，避免 refresh_all 的全量开销
        // （磁盘、进程等静态数据由 get_hardware_overview 负责）
        sys.refresh_cpu_usage();
        sys.refresh_memory();
        (
            cpu::get_cpu_usage(&sys),
            cpu::get_cpu_frequency(&sys),
            memory::get_memory_info(&sys),
            memory::get_memory_usage(&sys),
        )
    };

    // 步骤 2：锁外的独立/慢速查询
    // FPS 采集：始终按前台窗口进程统计（全屏游戏=游戏帧率，桌面=前台应用帧率），
    // 拿不到前台进程（如悬浮窗自身在前台）时才统计所有进程。
    // 避免混入 DWM 合成器与后台应用的 Present 事件导致数值偏高。
    let is_game_active = game::is_game_active();
    fps::set_target_pid(game::get_foreground_pid());
    fps::settle_fps();

    // GPU 实时指标：一次 NVML 会话取全量（使用率/温度/显存/频率/功耗），
    // 避免每秒多次抢锁与重复查询
    let gpu_rt = gpu::get_gpu_realtime();

    // 磁盘读写速率（MB/s）
    let disk_rates = disk::get_disk_rates();

    // CPU 温度：WMI 兕底查询冷启动可达百毫秒级，绝不能持 SYSTEM 锁执行
    let cpu_temp = cpu::get_cpu_temperature();

    // 网络实时数据（独立基准，内部自行枚举网卡）：聚合速率 + 逐接口明细
    let network_rt = network::get_network_realtime();

    RealtimeStats {
        cpu_usage,
        cpu_temp,
        cpu_frequency,
        gpu_usage: gpu_rt.usage,
        gpu_temp: gpu_rt.temperature,
        gpu_clock: gpu_rt.core_clock,
        gpu_power: gpu_rt.power,
        vram_used: gpu_rt.vram_used,
        vram_total: gpu_rt.vram_total,
        memory_usage,
        memory_used: memory_info.used,
        memory_total: memory_info.total,
        // available 与提交内存每秒都已在 get_memory_info 中算出，顺手透传：
        // 首页内存卡片靠这三个字段实时刷新，缺了面板数值就会停滞
        memory_available: memory_info.available,
        commit_used: memory_info.commit_used,
        commit_limit: memory_info.commit_limit,
        network_stats: network_rt.stats,
        // 逐接口明细：首页网络卡片实时刷新的数据源（概览路径低频会停滞）
        network: network_rt.info,
        disk_read_rate: disk_rates.map(|(r, _)| r),
        disk_write_rate: disk_rates.map(|(_, w)| w),
        is_game_active,
        // 始终返回 FPS（非游戏时是桌面整体帧率），前端全程显示
        fps: fps::get_fps(),
        // 1% Low / 帧时间：仅游戏前台且帧数足够时有效，否则 None（前端显示 --）
        fps_1pct: fps::get_fps_1pct(),
        frame_time: fps::get_frame_time(),
        timestamp: chrono::Utc::now().timestamp_millis(),
    }
}
