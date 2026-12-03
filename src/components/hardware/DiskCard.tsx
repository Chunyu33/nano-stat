/**
 * 磁盘信息卡片组件
 * 展示所有磁盘的使用情况
 */

import { HardDrive } from 'lucide-react';
import { useT } from '../../i18n';
import type { DiskInfo } from '../../types/hardware';

interface DiskCardProps {
  /** 磁盘信息列表 */
  disks: DiskInfo[];
  /** 全盘实时读取速率 (MB/s)，来自每秒轮询的实时数据；无数据时为 null */
  readRate: number | null;
  /** 全盘实时写入速率 (MB/s) */
  writeRate: number | null;
}

/** 格式化磁盘速率（MB/s 输入）：小于 1 MB/s 时转 KB/s 显示 */
function formatDiskSpeed(mbs: number): string {
  if (!Number.isFinite(mbs) || mbs < 0) {
    return '--';
  }
  if (mbs < 1) {
    return `${(mbs * 1024).toFixed(0)} KB/s`;
  }
  return `${mbs.toFixed(1)} MB/s`;
}

export function DiskCard({ disks, readRate, writeRate }: DiskCardProps) {
  const t = useT();
  return (
    <div className="card p-3 flex flex-col">
      {/* 卡片标题：小图标 + 名称，行高收紧；右侧为实时读写速率（样式与网络卡一致） */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-7 h-7 rounded-md bg-orange-500/15 flex items-center justify-center">
          <HardDrive className="w-3.5 h-3.5 text-orange-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-tight">{t('disk.title')}</h3>
          <p className="text-[11px] text-[var(--color-text-muted)] leading-tight mt-0.5">{t('disk.count', { count: disks.length })}</p>
        </div>
        {/* 实时读写：绿点=读取、蓝点=写入，与网络卡的颜色语义一致 */}
        <div className="ml-auto flex gap-2">
          <div className="bg-[var(--color-bg-input)] rounded-md px-2 py-1">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-green-500" />
              <span className="text-[10px] text-[var(--color-text-muted)]">{t('disk.read')}</span>
            </div>
            <p className="metric-num text-[12px] font-semibold text-green-400">
              {readRate != null ? formatDiskSpeed(readRate) : '--'}
            </p>
          </div>
          <div className="bg-[var(--color-bg-input)] rounded-md px-2 py-1">
            <div className="flex items-center gap-1.5">
              <div className="w-1.5 h-1.5 rounded-full bg-blue-500" />
              <span className="text-[10px] text-[var(--color-text-muted)]">{t('disk.write')}</span>
            </div>
            <p className="metric-num text-[12px] font-semibold text-blue-400">
              {writeRate != null ? formatDiskSpeed(writeRate) : '--'}
            </p>
          </div>
        </div>
      </div>

      {/* 磁盘列表：数量不定（双盘到多盘位）
          - 少量磁盘：justify-evenly 摊开填满卡片，与其他卡片的疏密节奏一致
          - 非常多分区：内容超过容器后自然变为卡内滚动（min-h-full 不限制增长），
            滚动条走全局玻璃样式，外层 pr-1 给滚动条留位避免压住容量文字 */}
      <div className="flex-1 min-h-0 overflow-y-auto overflow-x-hidden pr-1">
        <div className="min-h-full w-full flex flex-col justify-evenly gap-3">
          {disks.map((disk, index) => (
            <div key={index} className="flex items-center gap-2.5 py-1">
              {/* 盘符 */}
              <span className="metric-num text-[11px] px-1.5 py-0.5 rounded bg-[var(--color-bg-input)] text-[var(--color-text-primary)] font-medium min-w-[34px] text-center">
                {disk.mount_point}
              </span>
              {/* 类型徽标 */}
              <span className="text-[10px] px-1 py-0.5 rounded bg-orange-500/15 text-orange-400 flex-shrink-0">
                {disk.disk_type}
              </span>
              {/* 占用条 + 容量 */}
              <div className="flex-1 flex items-center gap-2">
                <div className="h-2 bg-[var(--color-border)] rounded-full overflow-hidden flex-1">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${
                      disk.usage > 90 ? 'bg-red-500' : disk.usage > 70 ? 'bg-orange-500' : 'bg-orange-400'
                    }`}
                    style={{ width: `${disk.usage}%` }}
                  />
                </div>
                <span className="metric-num text-[11px] text-[var(--color-text-muted)] min-w-[92px] text-right">
                  {disk.used.toFixed(0)} / {disk.total.toFixed(0)} GB
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
