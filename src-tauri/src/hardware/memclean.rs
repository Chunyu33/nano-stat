//! 内存释放模块
//!
//! 通用回收"久未使用的内存"，与具体游戏无关：
//! 1. 清理系统待机列表（standby list）：文件缓存、已从内存换出的代码页等堆积在此，
//!    清空后立即归还可用内存。通过 ntdll 的 NtSetSystemInformation(SystemMemoryListInformation) 实现。
//! 2. 修剪进程工作集（working set）：把闲置进程占用的物理页压回待机/页面文件。
//!    只修剪低 CPU 活动的进程，前台游戏与关键系统进程跳过——正在活跃使用的进程
//!    修剪会导致它下次触页时重新换入（游戏表现为卡顿），与功能目标背道而驰。
//!
//! 权限说明：待机列表清理与全局工作集修剪需要 SeProfileSingleProcessPrivilege +
//! SeDebugPrivilege（仅管理员令牌持有）。应用默认非管理员运行时自动回退为
//! 逐进程 EmptyWorkingSet（对同用户进程仍然有效），并在结果中标记 needs_admin 供 UI 提示。

use super::game;
use super::types::MemCleanResult;
use super::SYSTEM;
use std::time::{Duration, Instant};
use sysinfo::ProcessesToUpdate;
use windows_sys::Win32::Foundation::{CloseHandle, GetLastError, HANDLE, LUID, ERROR_SUCCESS};
use windows_sys::Win32::Security::{
    AdjustTokenPrivileges, LookupPrivilegeValueW,
    LUID_AND_ATTRIBUTES, SE_PRIVILEGE_ENABLED, TOKEN_ADJUST_PRIVILEGES, TOKEN_PRIVILEGES, TOKEN_QUERY,
};
use windows_sys::Win32::System::LibraryLoader::{GetModuleHandleW, GetProcAddress};
use windows_sys::Win32::System::ProcessStatus::EmptyWorkingSet;
use windows_sys::Win32::System::Threading::{
    GetCurrentProcess, OpenProcess, OpenProcessToken, PROCESS_QUERY_INFORMATION, PROCESS_SET_QUOTA,
};

/// SystemMemoryListInformation 的系统信息类编号（未公开文档化的固定值 80）
const SYSTEM_MEMORY_LIST_INFORMATION: u32 = 80;
/// SystemMemoryListInformation 的命令：清空全部待机列表
const MEMORY_PURGE_STANDBY_LIST: u32 = 4;
/// SystemMemoryListInformation 的命令：修剪全部进程工作集
const MEMORY_EMPTY_WORKING_SETS: u32 = 2;

/// NtSetSystemInformation 函数指针签名（ntdll 导出，windows-sys 未封装）
type NtSetSystemInformationFn =
    unsafe extern "system" fn(system_information_class: u32, information: *mut core::ffi::c_void, length: u32) -> i32;

/// 修剪候选进程的最小工作集（MB）：低于该值的进程修剪收益太小，不值得逐个遍历
const MIN_TRIM_WORKING_SET_MB: u64 = 64;
/// 修剪候选进程的 CPU 使用率上限：高于此值的进程视为"正在活跃使用"，跳过
const MAX_TRIM_CPU_USAGE: f32 = 5.0;
/// 结果测量前的等待时间：给内核一点时间把修剪后的页面记账为可用内存
const SETTLE_DELAY: Duration = Duration::from_millis(500);
/// 两次进程刷新的间隔：sysinfo 计算 per-process CPU 使用率要求两次刷新间隔足够
const CPU_SAMPLE_DELAY: Duration = Duration::from_millis(300);

/// 关键系统进程白名单：修剪它们会造成系统级卡顿甚至安全风险（凭据保护、服务等），
/// 与"释放久未使用的内存"的目标无关，直接排除。
/// 注意：sysinfo 在 Windows 上返回的进程名带 .exe 后缀，比较前会先剥掉；
/// "内存压缩"进程的镜像名是 MemCompression（不含 .exe），这里登记全小写形式
const CRITICAL_PROCESS_NAMES: &[&str] = &[
    "system",
    "registry",
    "memcompression",
    "memory compression",
    "system idle process",
    "smss",
    "csrss",
    "wininit",
    "winlogon",
    "services",
    "lsass",
    "svchost",
    "dwm",
    "fontdrvhost",
    "audiodg",
    // 杀毒/安全软件：修剪会让实时扫描变慢，收益为负
    "msmpeng",
    "securityhealthservice",
    // 本应用自身相关：释放自己的内存没有意义
    "nanostat",
    "lhm-bridge",
    // 资源管理器：修剪后整个桌面 UI 会短暂卡顿
    "explorer",
];

/// 当前内存占用率 (%)：used/total，与硬件信息页显示的占用率完全同一口径
/// （sysinfo 的 used = total - available）。自动释放按占用率判定阈值，
/// 避免 Windows 的"可用"含待机缓存导致阈值几乎永远够不到
pub fn memory_used_percent() -> f64 {
    let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
    sys.refresh_memory();
    let total = sys.total_memory();
    if total == 0 {
        return 0.0;
    }
    (total - sys.available_memory()) as f64 / total as f64 * 100.0
}

/// 执行一次完整的内存释放并返回结果（手动按钮与自动释放共用同一实现）
pub fn run_release() -> MemCleanResult {
    let start = Instant::now();

    // 步骤 1：启用特权（尽力而为；非管理员时部分操作会失败，结果如实上报）
    let privileges_ok = enable_memory_privileges();

    // 步骤 2：先采样一次进程 CPU 使用率（基准），稍后再采样一次才能得到真实使用率，
    // 以此区分"久未使用"的闲置进程与正在活跃的进程
    {
        let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
        sys.refresh_processes(ProcessesToUpdate::All, true);
    }
    std::thread::sleep(CPU_SAMPLE_DELAY);

    // 步骤 3：记录释放前的可用内存
    let available_before_mb = {
        let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
        sys.refresh_memory();
        sys.available_memory() / (1024 * 1024)
    };

    // 步骤 4：清理待机列表（最大的回收来源，通常是文件缓存与换出页）
    // 失败原因透出（如 NTSTATUS 文本），让 UI 能区分"权限不足"与"系统拒绝"
    let mut error: Option<String> = None;
    // 与 error 配套的错误码：前端按码取本地化文案，error 原文只作兜底
    let mut error_code: Option<String> = None;
    let standby_purged = privileges_ok
        && match purge_standby_list() {
            Ok(()) => true,
            Err(e) => {
                error_code.get_or_insert(e.code.to_string());
                error.get_or_insert(e.detail);
                false
            }
        };

    // 步骤 5：修剪工作集
    // 游戏在前台时不使用全局修剪（它会把前台游戏的页也压出去，导致下一次
    // 加载资源时帧卡顿），改为逐进程修剪并排除前台游戏；
    // 非管理员或全局修剪失败时同样走逐进程回退（对同用户进程仍有效）。
    let foreground_pid = game::get_foreground_pid();
    let mut working_sets_emptied = false;
    let mut processes_trimmed: u32 = 0;
    if privileges_ok && !game::is_game_active() {
        match purge_working_sets() {
            Ok(()) => working_sets_emptied = true,
            // 待机列表已成功时保留其错误为空，这里记录工作集修剪的失败原因
            Err(e) => {
                if error.is_none() {
                    error_code.get_or_insert(e.code.to_string());
                    error = Some(e.detail);
                }
            }
        }
    }
    if !working_sets_emptied {
        processes_trimmed = trim_idle_processes(foreground_pid);
    }

    // 步骤 6：等待内核完成记账后测量释放效果
    std::thread::sleep(SETTLE_DELAY);
    let available_after_mb = {
        let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
        sys.refresh_memory();
        sys.available_memory() / (1024 * 1024)
    };

    // 释放量可能为负（其他程序恰好在这段时间分配了内存），用 i64 如实呈现
    let freed_mb = available_after_mb as i64 - available_before_mb as i64;

    MemCleanResult {
        available_before_mb,
        available_after_mb,
        freed_mb,
        duration_ms: start.elapsed().as_millis() as u64,
        standby_purged,
        working_sets_emptied,
        processes_trimmed,
        // 待机列表没清成功基本就是权限不足（非管理员运行），给 UI 一个提示依据
        needs_admin: !standby_purged,
        error,
        error_code,
    }
}

/// 启用内存释放所需的令牌特权（SeProfileSingleProcessPrivilege + SeDebugPrivilege）
///
/// 只有管理员令牌才持有这两个特权，非管理员运行时返回 false，调用方据此走回退路径
fn enable_memory_privileges() -> bool {
    unsafe {
        let mut token: HANDLE = std::ptr::null_mut();
        if OpenProcessToken(GetCurrentProcess(), TOKEN_ADJUST_PRIVILEGES | TOKEN_QUERY, &mut token) == 0 {
            return false;
        }

        let mut all_ok = true;
        // 两个特权缺一不可：待机列表清理/全局工作集修剪要求 ProfileSingleProcess，
        // 部分系统版本还会校验 Debug；逐个启用，任一失败都记为整体失败
        for name in ["SeProfileSingleProcessPrivilege", "SeDebugPrivilege"] {
            if !enable_single_privilege(token, name) {
                all_ok = false;
            }
        }

        CloseHandle(token);
        all_ok
    }
}

/// 启用单个特权；返回 false 表示令牌不持有该特权（典型原因：未以管理员运行）
fn enable_single_privilege(token: HANDLE, name: &str) -> bool {
    unsafe {
        // LookupPrivilegeValueW 需要以 NUL 结尾的宽字符，用数组避免运行时分配
        let mut wide_name: Vec<u16> = name.encode_utf16().collect();
        wide_name.push(0);

        let mut luid = LUID { LowPart: 0, HighPart: 0 };
        if LookupPrivilegeValueW(std::ptr::null(), wide_name.as_ptr(), &mut luid) == 0 {
            return false;
        }

        let privileges = TOKEN_PRIVILEGES {
            PrivilegeCount: 1,
            Privileges: [LUID_AND_ATTRIBUTES {
                Luid: luid,
                Attributes: SE_PRIVILEGE_ENABLED,
            }],
        };
        // 第 4 个参数传 null 且长度为 0：只启用，不查询旧状态
        AdjustTokenPrivileges(token, 0, &privileges, 0, std::ptr::null_mut(), std::ptr::null_mut());
        // AdjustTokenPrivileges 即便令牌不持有该特权也返回成功，必须用 GetLastError
        // 检查 ERROR_NOT_ALL_ASSIGNED（典型原因：非管理员运行），否则实际操作才会失败
        if GetLastError() == ERROR_SUCCESS {
            true
        } else {
            false
        }
    }
}

/// 清空待机列表；返回 Err 表示 NTSTATUS 非成功（典型：特权缺失被拒绝）
fn purge_standby_list() -> Result<(), CleanError> {
    set_memory_list_command(MEMORY_PURGE_STANDBY_LIST)
}

/// 修剪全部进程的工作集；语义同上
fn purge_working_sets() -> Result<(), CleanError> {
    set_memory_list_command(MEMORY_EMPTY_WORKING_SETS)
}

/// 内存清理失败原因
/// code 是稳定标识，前端据此取本地化文案；detail 是原文，仅作兜底与日志
struct CleanError {
    code: &'static str,
    detail: String,
}

/// 通过 ntdll 的 NtSetSystemInformation 执行 SystemMemoryListInformation 命令
fn set_memory_list_command(command: u32) -> Result<(), CleanError> {
    unsafe {
        let ntdll = GetModuleHandleW(windows_str_wide("ntdll.dll").as_ptr());
        if ntdll.is_null() {
            return Err(CleanError {
                code: "ntdll",
                detail: "加载 ntdll.dll 失败".to_string(),
            });
        }

        // windows-sys 未封装 NtSetSystemInformation（未公开 API），只能动态取地址
        let proc_addr = GetProcAddress(ntdll, c"NtSetSystemInformation".as_ptr() as *const u8);
        let nt_set_system_information: NtSetSystemInformationFn =
            match proc_addr {
                Some(addr) => std::mem::transmute(addr),
                None => {
                    return Err(CleanError {
                        code: "missing",
                        detail: "未找到 NtSetSystemInformation".to_string(),
                    })
                }
            };

        let status = nt_set_system_information(
            SYSTEM_MEMORY_LIST_INFORMATION,
            &command as *const u32 as *mut core::ffi::c_void,
            std::mem::size_of::<u32>() as u32,
        );
        if status == 0 {
            Ok(())
        } else {
            // NTSTATUS 转为带符号说明的错误文本，UI 直接展示
            Err(CleanError {
                code: "denied",
                detail: format!("系统拒绝了内存清理请求 (NTSTATUS: 0x{:08X})", status as u32),
            })
        }
    }
}

/// 构造以 NUL 结尾的宽字符字符串（用于 DLL 名称等 API 参数）
fn windows_str_wide(s: &str) -> Vec<u16> {
    s.encode_utf16().chain(std::iter::once(0)).collect()
}

/// 逐进程修剪闲置进程的工作集，返回成功修剪的进程数
///
/// 候选条件：工作集 ≥ 64MB（收益太小不值得遍历）、CPU 使用率 ≤ 5%（视为闲置）、
/// 不在关键进程白名单、不是本应用、不是前台游戏。
/// 注意不能长时间持有 SYSTEM 锁——实时监控每秒都在竞争同一把锁
fn trim_idle_processes(foreground_pid: Option<u32>) -> u32 {
    let self_pid = std::process::id();

    // 锁内完成候选筛选（快），修剪调用在锁外执行（慢）
    let candidate_pids: Vec<u32> = {
        let mut sys = SYSTEM.lock().unwrap_or_else(|e| e.into_inner());
        sys.refresh_processes(ProcessesToUpdate::All, true);

        sys.processes()
            .iter()
            .filter(|(_, process)| {
                let pid = process.pid().as_u32();
                // 排除自身与前台游戏：前台游戏正在活跃使用内存，修剪它反而制造卡顿
                if pid == self_pid || Some(pid) == foreground_pid {
                    return false;
                }
                // sysinfo 在 Windows 上返回的进程名带 .exe 后缀（如 "explorer.exe"），
                // 白名单登记的是裸名，比较前必须剥掉，否则白名单永不匹配
                let raw_name = process.name().to_string_lossy().to_lowercase();
                let name = raw_name.strip_suffix(".exe").unwrap_or(raw_name.as_str());
                if CRITICAL_PROCESS_NAMES.contains(&name) {
                    return false;
                }
                // 只修剪"久未使用"的：低 CPU 活动且内存占用可观的进程
                process.cpu_usage() <= MAX_TRIM_CPU_USAGE
                    && process.memory() / (1024 * 1024) >= MIN_TRIM_WORKING_SET_MB
            })
            .map(|(pid, _)| pid.as_u32())
            .collect()
    };

    let mut trimmed = 0u32;
    for pid in candidate_pids {
        unsafe {
            // 同用户进程通常可以直接打开；系统服务进程会失败（拒绝访问），静默跳过
            let handle = OpenProcess(PROCESS_QUERY_INFORMATION | PROCESS_SET_QUOTA, 0, pid);
            if handle.is_null() {
                continue;
            }
            // EmptyWorkingSet 只是把物理页从工作集压出（进入待机/页面文件），
            // 不终止进程、不释放提交内存，进程下次触页时自动换回，安全
            if EmptyWorkingSet(handle) != 0 {
                trimmed += 1;
            }
            CloseHandle(handle);
        }
    }
    trimmed
}
