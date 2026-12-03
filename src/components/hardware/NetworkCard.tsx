/**
 * 网络信息卡片组件
 * 展示网络接口和流量统计
 */

import { Wifi } from 'lucide-react';
import { useT } from '../../i18n';
import type { NetworkInfo } from '../../types/hardware';

interface NetworkCardProps {
  /** 网络信息数据 */
  network: NetworkInfo;
}

/**
 * 格式化字节数为可读格式
 */
function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes.toFixed(0)} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  if (bytes < 1024 * 1024 * 1024) return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
  return `${(bytes / (1024 * 1024 * 1024)).toFixed(2)} GB`;
}

/**
 * 格式化速率
 */
function formatRate(bytesPerSec: number): string {
  if (bytesPerSec < 1024) return `${bytesPerSec.toFixed(0)} B/s`;
  if (bytesPerSec < 1024 * 1024) return `${(bytesPerSec / 1024).toFixed(1)} KB/s`;
  return `${(bytesPerSec / (1024 * 1024)).toFixed(1)} MB/s`;
}

export function NetworkCard({ network }: NetworkCardProps) {
  const t = useT();
  // 计算总流量
  const totalRx = network.interfaces.reduce((sum, iface) => sum + iface.rx_bytes, 0);
  const totalTx = network.interfaces.reduce((sum, iface) => sum + iface.tx_bytes, 0);
  const totalRxRate = network.interfaces.reduce((sum, iface) => sum + iface.rx_rate, 0);
  const totalTxRate = network.interfaces.reduce((sum, iface) => sum + iface.tx_rate, 0);

  return (
    <div className="card p-3 flex flex-col">
      {/* 标题 + 总流量同一行 */}
      <div className="flex items-center gap-2.5 mb-2.5">
        <div className="w-7 h-7 rounded-md bg-blue-500/15 flex items-center justify-center">
          <Wifi className="w-3.5 h-3.5 text-blue-400" />
        </div>
        <div className="min-w-0">
          <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-tight">{t('network.title')}</h3>
          <p className="text-[11px] text-[var(--color-text-muted)] leading-tight mt-0.5">
            {t('network.count', { count: network.interfaces.length })}
          </p>
        </div>
        {/* 总速率：紧凑数字块，数值等宽 */}
        <div className="ml-auto flex gap-2">
          <div className="bg-[var(--color-bg-input)] rounded-md px-2 py-1">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span className="text-[10px] text-[var(--color-text-muted)]">{t('network.download')}</span>
            </div>
            <p className="metric-num text-[12px] font-semibold text-green-400">{formatRate(totalRxRate)}</p>
            <p className="text-[10px] text-[var(--color-text-muted)]">{t('network.total', { value: formatBytes(totalRx) })}</p>
          </div>
          <div className="bg-[var(--color-bg-input)] rounded-md px-2 py-1">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <span className="text-[10px] text-[var(--color-text-muted)]">{t('network.upload')}</span>
            </div>
            <p className="metric-num text-[12px] font-semibold text-blue-400">{formatRate(totalTxRate)}</p>
            <p className="text-[10px] text-[var(--color-text-muted)]">{t('network.total', { value: formatBytes(totalTx) })}</p>
          </div>
        </div>
      </div>

      {/* 网络接口列表 - 随卡片高度伸缩（2K 屏多显示几行，小屏滚动兜底） */}
      {network.interfaces.length > 0 && (
        <div
          className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden"
        >
          {network.interfaces.map((iface, index) => (
            <div
              key={index}
              className="bg-[var(--color-bg-input)] rounded-md px-2 py-1 flex items-center justify-between"
              style={{ marginBottom: index < network.interfaces.length - 1 ? '4px' : 0 }}
            >
              <span
                className="text-[11px] text-[var(--color-text-muted)] truncate min-w-[80px] flex-shrink-0"
                title={iface.name}
              >
                {iface.name}
              </span>
              <div className="flex text-[11px] w-[140px] justify-end">
                <span className="metric-num text-green-400 font-medium w-[70px] text-right">↓{formatRate(iface.rx_rate)}</span>
                <span className="metric-num text-blue-400 font-medium w-[70px] text-right">↑{formatRate(iface.tx_rate)}</span>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
