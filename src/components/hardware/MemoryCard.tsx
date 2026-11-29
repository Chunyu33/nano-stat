/**
 * 内存信息卡片组件
 * 紧凑指标行展示内存使用情况
 */

import { MemoryStick } from 'lucide-react';
import { usageColor } from '../../utils/format';
import { MetricRow } from './MetricRow';
import type { MemoryInfo } from '../../types/hardware';

interface MemoryCardProps {
  /** 内存信息数据 */
  memory: MemoryInfo;
}

export function MemoryCard({ memory }: MemoryCardProps) {
  const usageC = usageColor(memory.usage);

  return (
    <div className="card p-3">
      {/* 卡片标题：小图标 + 名称，行高收紧 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-7 h-7 rounded-md bg-purple-500/15 flex items-center justify-center">
          <MemoryStick className="w-3.5 h-3.5 text-purple-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-tight">内存</h3>
          <p className="text-[11px] text-[var(--color-text-muted)] leading-tight mt-0.5">
            {memory.memory_type || 'DDR4'} {(memory.total / 1024).toFixed(0)}GB
          </p>
        </div>
      </div>

      {/* 核心指标行 */}
      <div className="flex flex-col gap-2.5">
        <MetricRow
          label="使用率"
          value={`${memory.usage.toFixed(0)}%`}
          color={usageC}
          barPercent={memory.usage}
          barColor={usageC}
        />
        <MetricRow
          label="已使用"
          value={`${(memory.used / 1024).toFixed(1)} GB`}
          color={usageC}
        />
        <MetricRow
          label="可用"
          value={`${(memory.available / 1024).toFixed(1)} GB`}
        />
      </div>
    </div>
  );
}
