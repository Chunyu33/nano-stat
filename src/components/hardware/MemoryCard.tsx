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
        {/* 提交内存：内存泄露诊断的关键指标，hover 提示含义 */}
        {memory.commit_used != null && memory.commit_limit != null && (
          <MetricRow
            title="提交内存（Commit Charge）：所有程序向系统申请的虚拟内存总量（物理内存 + 页面文件）。它只增不减地反映内存泄露——若这个值每打一局就涨一截、逼近上限，说明该重启游戏了；逼近上限时程序会分配失败甚至崩溃。"
            label="已提交"
            value={`${(memory.commit_used / 1024).toFixed(1)} / ${(memory.commit_limit / 1024).toFixed(0)} GB`}
            color={usageColor((memory.commit_used / memory.commit_limit) * 100)}
            barPercent={(memory.commit_used / memory.commit_limit) * 100}
            barColor={usageColor((memory.commit_used / memory.commit_limit) * 100)}
          />
        )}
      </div>
    </div>
  );
}
