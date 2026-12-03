/**
 * 硬件信息 API 模块
 * 封装与 Rust 后端的通信
 */

import { invoke } from '@tauri-apps/api/core';
import type { HardwareOverview, RealtimeStats, MonitorSettings, MonitorPosition, MemCleanResult, FloatballStats, AutoCleanRecord } from '../types/hardware';

/**
 * 获取硬件概览信息
 * @returns 完整的硬件信息
 */
export async function getHardwareOverview(): Promise<HardwareOverview> {
  return await invoke<HardwareOverview>('get_hardware_overview');
}

/**
 * 获取实时监控数据
 * @returns 实时监控数据
 */
export async function getRealtimeStats(): Promise<RealtimeStats> {
  return await invoke<RealtimeStats>('get_realtime_stats');
}

/**
 * 检查 LHM 温度采集所需的 PawnIO 驱动是否缺失
 * @returns 驱动缺失时返回 true（UI 可提示引导安装）
 */
export async function isLhmDriverMissing(): Promise<boolean> {
  return await invoke<boolean>('is_lhm_driver_missing');
}

/**
 * 判断是否为便携版（exe 同目录存在 portable.txt 标记文件）
 * 便携版不进行自动检查更新
 */
export async function isPortable(): Promise<boolean> {
  return await invoke<boolean>('is_portable');
}

/**
 * 一键释放内存（清理待机列表 + 修剪闲置进程工作集）
 * @returns 释放结果（含释放量与是否需要管理员权限）
 */
export async function releaseMemory(): Promise<MemCleanResult> {
  return await invoke<MemCleanResult>('release_memory');
}

/**
 * 查询最近一次自动内存释放记录（尚未触发过时为 null）
 */
export async function getLastAutoClean(): Promise<AutoCleanRecord | null> {
  return await invoke<AutoCleanRecord | null>('get_last_auto_clean');
}

/**
 * 获取监控设置
 * @returns 当前监控设置
 */
export async function getMonitorSettings(): Promise<MonitorSettings> {
  return await invoke<MonitorSettings>('get_monitor_settings');
}

/**
 * 更新监控设置
 * @param settings 新的监控设置
 */
export async function updateMonitorSettings(settings: MonitorSettings): Promise<void> {
  await invoke('update_monitor_settings', { settings });
}

/**
 * 显示游戏内监控悬浮窗口
 */
export async function showOverlayWindow(): Promise<void> {
  await invoke('show_overlay_window');
}

/**
 * 隐藏游戏内监控悬浮窗口
 */
export async function hideOverlayWindow(): Promise<void> {
  await invoke('hide_overlay_window');
}

/**
 * 更新悬浮窗口位置
 * @param position 新的位置
 */
export async function updateOverlayPosition(position: MonitorPosition): Promise<void> {
  await invoke('update_overlay_position_cmd', { position });
}

/**
 * 获取悬浮球轻量内存数据（悬浮球窗口每秒轮询，只含内存三项）
 */
export async function getFloatballStats(): Promise<FloatballStats> {
  return await invoke<FloatballStats>('get_floatball_stats');
}

/**
 * 显示桌面悬浮球窗口
 */
export async function showFloatball(): Promise<void> {
  await invoke('show_floatball');
}

/**
 * 隐藏桌面悬浮球窗口
 */
export async function hideFloatball(): Promise<void> {
  await invoke('hide_floatball');
}

/**
 * 保存悬浮球拖动后的位置（拖动结束节流调用，重启后还原）
 */
export async function saveFloatballPosition(x: number, y: number): Promise<void> {
  await invoke('save_floatball_position', { x, y });
}
