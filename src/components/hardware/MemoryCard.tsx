/**
 * 内存信息卡片组件
 * 紧凑指标行展示内存使用情况
 */

import { useEffect, useState } from 'react';
import { listen } from '@tauri-apps/api/event';
import { MemoryStick } from 'lucide-react';
import { usageColor } from '../../utils/format';
import { MetricRow } from './MetricRow';
import { Tooltip } from '../Tooltip';
import { getLastAutoClean } from '../../api/hardware';
import type { MemoryInfo, AutoCleanRecord } from '../../types/hardware';

interface MemoryCardProps {
  /** 内存信息数据 */
  memory: MemoryInfo;
}

export function MemoryCard({ memory }: MemoryCardProps) {
  const usageC = usageColor(memory.usage);

  // 最近一次自动内存释放记录：初始查一次历史，之后监听后端广播实时更新。
  // 自动释放完全后台执行，没有这行记录用户无法判断"到底执行了没有"
  const [lastAutoClean, setLastAutoClean] = useState<AutoCleanRecord | null>(null);
  useEffect(() => {
    getLastAutoClean().then(setLastAutoClean).catch(() => {});
    const unlisten = listen<AutoCleanRecord>('auto-clean-executed', e => setLastAutoClean(e.payload));
    return () => {
      unlisten.then(fn => fn()).catch(() => {});
    };
  }, []);

  // 行内容：时间 + 释放量（释放量为负/零时如实显示"未释放出内存"）
  const autoCleanValue = lastAutoClean
    ? `${new Date(lastAutoClean.at_ms).toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit' })} · ` +
      (lastAutoClean.freed_mb > 0
        ? `释放 ${(lastAutoClean.freed_mb / 1024).toFixed(1)} GB`
        : '未释放出内存')
    : '未触发过';

  // 悬停解释：触发条件、冷却与权限限制一次讲清
  const autoCleanTooltip = lastAutoClean
    ? '自动内存释放最近一次执行记录。占用率达到设置中的阈值时自动执行（冷却 10 分钟）。' +
      (lastAutoClean.needs_admin
        ? '本次待机列表清理失败：非管理员运行时无法清待机列表，以管理员身份运行才能完整释放。'
        : '执行正常。')
    : '开启"自动内存释放"后，内存占用率达到设置中的阈值时自动执行（冷却 10 分钟）；本次运行尚未触发过。';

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
        {/* 最近一次自动释放记录：非管理员时黄色提示，悬停可看完整说明 */}
        <Tooltip fit="fill" content={autoCleanTooltip}>
          <MetricRow
            label="自动释放"
            value={autoCleanValue}
            color={lastAutoClean?.needs_admin ? '#fbbf24' : undefined}
          />
        </Tooltip>
      </div>
    </div>
  );
}
