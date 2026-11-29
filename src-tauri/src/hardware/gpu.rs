//! GPU 信息模块
//!
//! 支持 NVIDIA (NVML)、AMD 和 Intel 集显 (WMI)。
//! NVML 实例全局唯一：所有查询经由 with_nvml 单点访问（一把锁），
//! 并在初始化失败后按间隔自动重试（驱动延迟加载/热插拔场景）。

use super::types::GpuInfo;
use super::lhm;
use nvml_wrapper::Nvml;
use std::sync::Mutex;
use std::time::{Duration, Instant};
use once_cell::sync::Lazy;
use serde::Deserialize;

/// NVML 初始化失败后的重试间隔：每秒轮询路径上反复 Nvml::init 有开销，
/// 失败后 60 秒内不再尝试（期间 NVIDIA 指标全部为 None，前端显示 --）
const NVML_RETRY_INTERVAL: Duration = Duration::from_secs(60);

/// NVML 状态：实例 + 上次初始化失败时间（None 表示从未失败过）
struct NvmlState {
    nvml: Option<Nvml>,
    last_init_fail: Option<Instant>,
}

static NVML_STATE: Lazy<Mutex<NvmlState>> = Lazy::new(|| {
    Mutex::new(NvmlState {
        nvml: Nvml::init().ok(),
        last_init_fail: None,
    })
});

/// 在 NVML 实例上执行一次查询；实例不存在且超过重试间隔时自动重新初始化。
/// 所有 NVML 访问都收口到这里，保证单锁、单实例、失败可重试
fn with_nvml<T>(query: impl FnOnce(&Nvml) -> T) -> Option<T> {
    let mut state = NVML_STATE.lock().unwrap_or_else(|e| e.into_inner());

    // 实例缺失（初始化失败或从未成功）时按间隔重试初始化
    if state.nvml.is_none() {
        if let Some(failed_at) = state.last_init_fail {
            if failed_at.elapsed() < NVML_RETRY_INTERVAL {
                return None;
            }
        }
        match Nvml::init() {
            Ok(nvml) => {
                state.nvml = Some(nvml);
                state.last_init_fail = None;
            }
            Err(_) => {
                state.last_init_fail = Some(Instant::now());
                return None;
            }
        }
    }

    state.nvml.as_ref().map(query)
}

/// WMI GPU 信息结构
#[derive(Deserialize, Debug)]
#[serde(rename_all = "PascalCase")]
#[allow(dead_code)]
struct Win32VideoController {
    name: Option<String>,
    adapter_ram: Option<u64>,
    driver_version: Option<String>,
}

/// GPU 品牌类型
#[derive(Debug, Clone, PartialEq)]
enum GpuBrand {
    Nvidia,
    Amd,
    Intel,
    Unknown,
}

/// 检测 GPU 品牌
fn detect_gpu_brand(name: &str) -> GpuBrand {
    let name_lower = name.to_lowercase();
    if name_lower.contains("nvidia") || name_lower.contains("geforce") || name_lower.contains("quadro") || name_lower.contains("rtx") || name_lower.contains("gtx") {
        GpuBrand::Nvidia
    } else if name_lower.contains("amd") || name_lower.contains("radeon") || name_lower.contains("rx ") {
        GpuBrand::Amd
    } else if name_lower.contains("intel") || name_lower.contains("uhd") || name_lower.contains("iris") || name_lower.contains("hd graphics") {
        GpuBrand::Intel
    } else {
        GpuBrand::Unknown
    }
}

/// 通过 NVML 获取 NVIDIA GPU 信息（概览页，低频）
fn get_nvidia_gpu_info() -> Option<GpuInfo> {
    with_nvml(|nvml| {
        let device = nvml.device_by_index(0).ok()?;

        let name = device.name().unwrap_or_else(|_| "Unknown GPU".to_string());

        let memory_info = device.memory_info().ok()?;
        let vram_total = memory_info.total / (1024 * 1024);
        let vram_used = memory_info.used / (1024 * 1024);

        let utilization = device.utilization_rates().ok();
        let usage = utilization.map(|u| u.gpu as f32).unwrap_or(0.0);

        let temperature = device.temperature(nvml_wrapper::enum_wrappers::device::TemperatureSensor::Gpu).ok().map(|t| t as f32);
        let power_usage = device.power_usage().ok().map(|p| p as f32 / 1000.0);
        let core_clock = device.clock_info(nvml_wrapper::enum_wrappers::device::Clock::Graphics).ok();
        let memory_clock = device.clock_info(nvml_wrapper::enum_wrappers::device::Clock::Memory).ok();

        let pcie_info = device.current_pcie_link_width().ok().zip(device.current_pcie_link_gen().ok())
            .map(|(width, gen)| format!("PCIe x{} @ Gen{}", width, gen));

        let driver_version = nvml.sys_driver_version().ok();

        Some(GpuInfo {
            name,
            brand: "NVIDIA".to_string(),
            vram_total,
            vram_used,
            usage,
            temperature,
            power_usage,
            core_clock,
            memory_clock,
            pcie_info,
            driver_version,
        })
    })
    .flatten()
}

/// 通过 WMI 获取 GPU 信息 (AMD/Intel/通用)
fn get_wmi_gpu_info() -> Option<GpuInfo> {
    let wmi_con = wmi::WMIConnection::new(wmi::COMLibrary::new().ok()?).ok()?;

    let results: Vec<Win32VideoController> = wmi_con.query().ok()?;

    // 优先选择独立显卡 (AMD > Intel)
    let gpu = results.into_iter()
        .filter(|g| g.name.is_some())
        .max_by_key(|g| {
            let name = g.name.as_ref().unwrap();
            let brand = detect_gpu_brand(name);
            match brand {
                GpuBrand::Amd => 2,
                GpuBrand::Intel => 1,
                _ => 0,
            }
        })?;

    let name = gpu.name.unwrap_or_else(|| "Unknown GPU".to_string());
    let brand = detect_gpu_brand(&name);
    let brand_str = match brand {
        GpuBrand::Amd => "AMD",
        GpuBrand::Intel => "Intel",
        _ => "Unknown",
    }.to_string();

    // WMI 返回的显存单位是字节，转换为 MB
    let vram_total = gpu.adapter_ram.unwrap_or(0) / (1024 * 1024);

    Some(GpuInfo {
        name,
        brand: brand_str,
        vram_total,
        vram_used: 0, // WMI 无法获取已用显存
        usage: 0.0,   // WMI 无法获取使用率
        temperature: None, // WMI 无法获取温度
        power_usage: None,
        core_clock: None,
        memory_clock: None,
        pcie_info: None,
        driver_version: gpu.driver_version,
    })
}

/// 获取 GPU 详细信息 (自动检测品牌)
pub fn get_gpu_info() -> Option<GpuInfo> {
    // 优先尝试 NVML (NVIDIA)
    if let Some(info) = get_nvidia_gpu_info() {
        return Some(info);
    }

    // 回退到 WMI (AMD/Intel)
    get_wmi_gpu_info()
}

/// GPU 实时指标集合：一次 NVML 会话取全量，避免每秒多次抢锁 + 重复查询
pub struct GpuRealtime {
    /// GPU 使用率 (0-100)
    pub usage: f32,
    /// 温度（LHM 桥接优先，NVML 兜底；均不可用时 None）
    pub temperature: Option<f32>,
    /// 显存已用 (MB)
    pub vram_used: Option<u64>,
    /// 显存总量 (MB)
    pub vram_total: Option<u64>,
    /// 核心频率 (MHz)
    pub core_clock: Option<u32>,
    /// 功耗 (W)
    pub power: Option<f32>,
}

/// 一次取全 GPU 实时指标（实时监控每秒调用）
pub fn get_gpu_realtime() -> GpuRealtime {
    // LHM 优先：全品牌支持且数据源与任务管理器一致
    let lhm_temp = lhm::get_gpu_temp();

    with_nvml(|nvml| {
        let device = match nvml.device_by_index(0) {
            Ok(device) => device,
            Err(_) => {
                // NVML 存在但拿不到设备：只保留 LHM 温度
                return GpuRealtime {
                    usage: 0.0,
                    temperature: lhm_temp,
                    vram_used: None,
                    vram_total: None,
                    core_clock: None,
                    power: None,
                };
            }
        };

        let usage = device.utilization_rates().map(|u| u.gpu as f32).unwrap_or(0.0);
        let temperature = lhm_temp.or_else(|| {
            device
                .temperature(nvml_wrapper::enum_wrappers::device::TemperatureSensor::Gpu)
                .ok()
                .map(|t| t as f32)
        });

        // 显存（MB）；读到 0 视为无效（部分驱动返回空值），前端显示 --
        let (vram_used, vram_total) = device
            .memory_info()
            .ok()
            .map(|m| (m.used / (1024 * 1024), m.total / (1024 * 1024)))
            .map(|(used, total)| ((used > 0).then_some(used), (total > 0).then_some(total)))
            .unwrap_or((None, None));

        GpuRealtime {
            usage,
            temperature,
            vram_used,
            vram_total,
            core_clock: device.clock_info(nvml_wrapper::enum_wrappers::device::Clock::Graphics).ok(),
            power: device.power_usage().ok().map(|p| p as f32 / 1000.0),
        }
    })
    .unwrap_or(GpuRealtime {
        // NVML 不可用（AMD/Intel/无驱动）：只保留 LHM 温度
        usage: 0.0,
        temperature: lhm_temp,
        vram_used: None,
        vram_total: None,
        core_clock: None,
        power: None,
    })
}
