//! 网络信息采集模块
//! 
//! 负责采集网络接口信息和流量统计

use sysinfo::{System, Networks};
use super::types::{NetworkInfo, NetworkInterface, NetworkRealtime, NetworkStats};
use std::sync::Mutex;
use std::collections::HashMap;
use once_cell::sync::Lazy;

/// 上次采集的网络数据，用于计算速率
struct LastNetworkData {
    /// 上次采集时间
    timestamp: std::time::Instant,
    /// 各接口的接收字节数
    rx_bytes: HashMap<String, u64>,
    /// 各接口的发送字节数
    tx_bytes: HashMap<String, u64>,
}

static LAST_NETWORK_DATA: Lazy<Mutex<LastNetworkData>> = Lazy::new(|| {
    Mutex::new(LastNetworkData {
        timestamp: std::time::Instant::now(),
        rx_bytes: HashMap::new(),
        tx_bytes: HashMap::new(),
    })
});

/// 实时路径专用的网卡采集器与速率基准
struct RealtimeNetCache {
    /// 持久网卡实例：复用可避免每秒重新枚举接口（热插拔由 refresh_list 跟踪）
    networks: Networks,
    /// 上次采集时间
    timestamp: std::time::Instant,
    /// 各接口的接收字节数
    rx_bytes: HashMap<String, u64>,
    /// 各接口的发送字节数
    tx_bytes: HashMap<String, u64>,
}

static REALTIME_NET: Lazy<Mutex<Option<RealtimeNetCache>>> = Lazy::new(|| Mutex::new(None));

/// 获取网络信息
pub fn get_network_info(_sys: &System) -> NetworkInfo {
    let networks = Networks::new_with_refreshed_list();
    let mut last_data = LAST_NETWORK_DATA.lock().unwrap_or_else(|e| e.into_inner());
    let now = std::time::Instant::now();
    let elapsed = now.duration_since(last_data.timestamp).as_secs_f64();
    
    let interfaces: Vec<NetworkInterface> = networks.iter().map(|(name, data)| {
        let rx_bytes = data.total_received();
        let tx_bytes = data.total_transmitted();
        
        // 计算速率
        let (rx_rate, tx_rate) = if elapsed > 0.0 {
            let last_rx = last_data.rx_bytes.get(name).copied().unwrap_or(rx_bytes);
            let last_tx = last_data.tx_bytes.get(name).copied().unwrap_or(tx_bytes);
            
            let rx_diff = rx_bytes.saturating_sub(last_rx) as f64;
            let tx_diff = tx_bytes.saturating_sub(last_tx) as f64;
            
            (rx_diff / elapsed, tx_diff / elapsed)
        } else {
            (0.0, 0.0)
        };
        
        // 更新上次数据
        last_data.rx_bytes.insert(name.clone(), rx_bytes);
        last_data.tx_bytes.insert(name.clone(), tx_bytes);
        
        NetworkInterface {
            name: name.clone(),
            rx_bytes,
            tx_bytes,
            rx_rate,
            tx_rate,
        }
    }).collect();
    
    last_data.timestamp = now;
    
    NetworkInfo { interfaces }
}

/// 获取实时网络数据（每秒一次，悬浮窗与首页共用）
///
/// 使用独立于概览路径的采集器与基准时间戳：概览刷新（低频）插队采样时
/// 不会缩小时内速率的时间分母，避免速率毛刺。
/// 同时返回聚合速率与逐接口明细：首页网络卡片此前只能拿到低频的概览数据，
/// 速率会停留在打开页面时的旧值，改由实时路径一并提供逐接口速率
pub fn get_network_realtime() -> NetworkRealtime {
    let mut guard = REALTIME_NET.lock().unwrap_or_else(|e| e.into_inner());
    let cache = guard.get_or_insert_with(|| RealtimeNetCache {
        networks: Networks::new_with_refreshed_list(),
        timestamp: std::time::Instant::now(),
        rx_bytes: HashMap::new(),
        tx_bytes: HashMap::new(),
    });

    // 刷新网卡列表与流量计数（网卡热插拔/新增接口也能跟上）
    cache.networks.refresh_list();

    let now = std::time::Instant::now();
    let elapsed = now.duration_since(cache.timestamp).as_secs_f64();
    
    let mut total_rx_rate = 0.0;
    let mut total_tx_rate = 0.0;
    let mut interfaces = Vec::new();
    
    for (name, data) in cache.networks.iter() {
        let rx_bytes = data.total_received();
        let tx_bytes = data.total_transmitted();
        
        // 单接口速率与聚合速率在同一循环算出，共用同一份基准与时间分母
        let (rx_rate, tx_rate) = if elapsed > 0.0 {
            let last_rx = cache.rx_bytes.get(name).copied().unwrap_or(rx_bytes);
            let last_tx = cache.tx_bytes.get(name).copied().unwrap_or(tx_bytes);
            (
                rx_bytes.saturating_sub(last_rx) as f64 / elapsed,
                tx_bytes.saturating_sub(last_tx) as f64 / elapsed,
            )
        } else {
            (0.0, 0.0)
        };
        
        total_rx_rate += rx_rate;
        total_tx_rate += tx_rate;
        
        cache.rx_bytes.insert(name.clone(), rx_bytes);
        cache.tx_bytes.insert(name.clone(), tx_bytes);
        
        interfaces.push(NetworkInterface {
            name: name.clone(),
            rx_bytes,
            tx_bytes,
            rx_rate,
            tx_rate,
        });
    }
    
    cache.timestamp = now;
    
    NetworkRealtime {
        stats: NetworkStats {
            // 转换为 KB/s
            download_rate: total_rx_rate / 1024.0,
            upload_rate: total_tx_rate / 1024.0,
            latency: None, // 延迟需要额外的网络测试
        },
        info: NetworkInfo { interfaces },
    }
}
