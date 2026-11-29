/**
 * 内存信息卡片组件
 * 紧凑指标行展示内存使用情况
 */

import { MemoryStick } from 'lucide-react';
import { usageColor } from '../../utils/format';
import { MetricRow } from './MetricRow';
import { Tooltip } from '../Tooltip';
import type { MemoryInfo } from '../../types/hardware';

interface MemoryCardProps {
  /** 内存信息数据 */
  memory: MemoryInfo;
}

export function MemoryCard({ memory }: MemoryCardProps) {
  const usageC = usageColor(memory.usage);

  // 生成虚拟内存的悬停解释文案：带上真实数字（上限 = 物理内存 + 页面文件），
  // 否则像 39G 这种"物理内存以上的数"会让用户看不懂
  const commitTooltip = (info: MemoryInfo): string => {
    if (info.commit_used == null || info.commit_limit == null) {
      return '';
    }
    const usedGb = (info.commit_used / 1024).toFixed(1);
    const limitGb = (info.commit_limit / 1024).toFixed(0);
    const ramGb = (info.total / 1024).toFixed(0);
    // 页面文件大小 ≈ 提交上限 - 物理内存；为 0 说明页面文件被禁用或极小
    const pagefileGb = Math.max(0, (info.commit_limit - info.total) / 1024);
    const limitExplain = pagefileGb > 0.5
      ? `${limitGb}G 的上限 = ${ramGb}G 物理内存 + 约 ${pagefileGb.toFixed(0)}G 页面文件`
      : '上限接近物理内存大小（页面文件被禁用或极小）';

    return (
      `虚拟内存（任务管理器里叫"已提交"）：所有程序向系统申请的内存总量。当前 ${usedGb}G，${limitExplain}。` +
      `物理内存不够用时，多出的部分会放到页面文件里。` +
      `这个值随游戏运行持续上涨是内存泄露的信号（比如 CF 会一局比一局高，涨到接近上限就会卡顿、报错甚至崩溃）——此时重启游戏即可清零。`
    );
  };

  return (
    <div className="card p-3 flex flex-col">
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

      {/* 核心指标行：justify-evenly 让拉伸后多出的高度摊到行间，而非堆在底部 */}
      <div className="flex-1 flex flex-col justify-evenly gap-2.5">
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
        {/* 提交内存（任务管理器叫"已提交"，俗称虚拟内存）：泄露诊断的关键指标，hover 气泡解释含义 */}
        {memory.commit_used != null && memory.commit_limit != null && (
          <Tooltip
            fit="fill"
            content={commitTooltip(memory)}
          >
            <MetricRow
              label="虚拟内存"
              value={`${(memory.commit_used / 1024).toFixed(1)} / ${(memory.commit_limit / 1024).toFixed(0)} GB`}
              color={usageColor((memory.commit_used / memory.commit_limit) * 100)}
              barPercent={(memory.commit_used / memory.commit_limit) * 100}
              barColor={usageColor((memory.commit_used / memory.commit_limit) * 100)}
            />
          </Tooltip>
        )}
      </div>
    </div>
  );
}
