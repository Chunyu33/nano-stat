//! 内存信息采集模块
//! 
//! 负责采集系统内存使用情况

use sysinfo::System;
use super::types::{FloatballStats, MemoryInfo};
use super::SYSTEM;
use windows_sys::Win32::System::ProcessStatus::{GetPerformanceInfo, PERFORMANCE_INFORMATION};

/// 获取提交内存信息（commit charge，单位 MB）
///
/// 提交内存 = 所有进程向系统申请的虚拟内存总量（物理内存 + 页面文件各占一部分），
/// 它只增不减地反映内存泄露：游戏泄露时该值逐局上涨，接近上限时程序会分配失败。
/// 用 GetPerformanceInfo 一次调用拿全，开销微秒级
pub fn get_commit_info() -> Option<(u64, u64)> {
    unsafe {
        let mut info: PERFORMANCE_INFORMATION = std::mem::zeroed();
        info.cb = std::mem::size_of::<PERFORMANCE_INFORMATION>() as u32;
        if GetPerformanceInfo(&mut info, info.cb) == 0 {
            return None;
        }
        // 各字段单位是"页"（usize），乘以页大小转字节，再转 MB
        let page = info.PageSize as u64;
        let used = info.CommitTotal as u64 * page / (1024 * 1024);
        let limit = info.CommitLimit as u64 * page / (1024 * 1024);
        Some((used, limit))
    }
}

/// 获取内存详细信息
pub fn get_memory_info(sys: &System) -> MemoryInfo {
    let total = sys.total_memory() / (1024 * 1024); // 转换为 MB
    let used = sys.used_memory() / (1024 * 1024);
    let available = sys.available_memory() / (1024 * 1024);
    
    // 计算使用率
    let usage = if total > 0 {
        (used as f32 / total as f32) * 100.0
    } else {
        0.0
    };
    
    // 提交内存（API 失败时为 None，前端显示 --）
    let (commit_used, commit_limit) = get_commit_info().unwrap_or((0, 0));
    
    MemoryInfo {
        total,
        used,
        available,
        usage,
        memory_type: None, // sysinfo 不提供内存类型信息
        frequency: None,   // sysinfo 不提供内存频率信息
        commit_used: (commit_used > 0).then_some(commit_used),
        commit_limit: (commit_limit > 0).then_some(commit_limit),
    }
}

/// 获取当前内存使用率
pub fn get_memory_usage(sys: &System) -> f32 {
    let total = sys.total_memory();
    let used = sys.used_memory();
    
    if total > 0 {
        (used as f32 / total as f32) * 100.0
    } else {
        0.0
    }
}

/// 悬浮球轻量数据：只刷新内存计数器取三项（悬浮球每秒轮询，避免拉全量实时指标的额外开销）
pub fn get_floatball_stats() -> FloatballStats {
    let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
    sys.refresh_memory();
    FloatballStats {
        total_mb: sys.total_memory() / (1024 * 1024),
        used_mb: sys.used_memory() / (1024 * 1024),
        available_mb: sys.available_memory() / (1024 * 1024),
    }
}
