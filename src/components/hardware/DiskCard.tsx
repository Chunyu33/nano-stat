/**
 * 磁盘信息卡片组件
 * 展示所有磁盘的使用情况
 */

import { HardDrive } from 'lucide-react';
import type { DiskInfo } from '../../types/hardware';

interface DiskCardProps {
  /** 磁盘信息列表 */
  disks: DiskInfo[];
}

export function DiskCard({ disks }: DiskCardProps) {
  return (
    <div className="card p-3 flex flex-col">
      {/* 卡片标题：小图标 + 名称，行高收紧 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-7 h-7 rounded-md bg-orange-500/15 flex items-center justify-center">
          <HardDrive className="w-3.5 h-3.5 text-orange-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-tight">存储设备</h3>
          <p className="text-[11px] text-[var(--color-text-muted)] leading-tight mt-0.5">{disks.length} 个磁盘</p>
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
