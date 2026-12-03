/**
 * GPU 信息卡片组件
 * 紧凑指标行 + sparkline，展示 GPU 核心指标
 */

import { MonitorPlay } from 'lucide-react';
import { tempColor, usageColor } from '../../utils/format';
import { useT } from '../../i18n';
import { MetricRow } from './MetricRow';
import { Sparkline } from './Sparkline';
import type { GpuInfo } from '../../types/hardware';

interface GpuCardProps {
  /** GPU 信息数据 */
  gpu: GpuInfo | null;
  /** 历史使用率数据 */
  usageHistory: number[];
}

export function GpuCard({ gpu, usageHistory }: GpuCardProps) {
  const t = useT();

  // 如果没有 GPU 信息
  if (!gpu) {
    return (
      <div className="card p-3">
        <div className="flex items-center gap-2.5 mb-3">
          <div className="w-7 h-7 rounded-md bg-emerald-500/15 flex items-center justify-center">
            <MonitorPlay className="w-3.5 h-3.5 text-emerald-400" />
          </div>
          <div>
            <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-tight">{t('gpu.title')}</h3>
            <p className="text-[11px] text-[var(--color-text-muted)] leading-tight mt-0.5">{t('gpu.none')}</p>
          </div>
        </div>
        <div className="text-center py-8 text-[var(--color-text-muted)] text-sm">
          {t('gpu.noneDetail')}
        </div>
      </div>
    );
  }

  // 计算显存使用率
  const vramUsagePercent = gpu.vram_total > 0 ? (gpu.vram_used / gpu.vram_total) * 100 : 0;
  const usageC = usageColor(gpu.usage);
  const vramC = usageColor(vramUsagePercent);
  const tempC = gpu.temperature ? tempColor(gpu.temperature) : undefined;

  return (
    <div className="card p-3 flex flex-col">
      {/* 卡片标题：小图标 + 名称，行高收紧 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-7 h-7 rounded-md bg-emerald-500/15 flex items-center justify-center">
          <MonitorPlay className="w-3.5 h-3.5 text-emerald-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-tight">{t('gpu.title')}</h3>
          <p className="text-[11px] text-[var(--color-text-muted)] truncate leading-tight mt-0.5">{gpu.name}</p>
        </div>
      </div>

      {/* 主体：justify-evenly 让拉伸后多出的高度摊到各块之间，而非堆在底部 */}
      <div className="flex-1 flex flex-col justify-evenly">
      {/* 核心指标行 */}
      <div className="flex flex-col gap-2.5">
        <MetricRow
          label={t('gpu.usage')}
          value={`${gpu.usage.toFixed(0)}%`}
          color={usageC}
          barPercent={gpu.usage}
          barColor={usageC}
        />
        <MetricRow
          label={t('gpu.vram')}
          value={t('gpu.vramValue', {
            used: (gpu.vram_used / 1024).toFixed(1),
            total: (gpu.vram_total / 1024).toFixed(0),
            percent: vramUsagePercent.toFixed(0),
          })}
          color={vramC}
          barPercent={vramUsagePercent}
          barColor={vramC}
        />
        {gpu.temperature != null && (
          <MetricRow
            label={t('gpu.temp')}
            value={`${gpu.temperature.toFixed(0)}°C`}
            color={tempC}
          />
        )}
      </div>

      {/* 使用率趋势 sparkline */}
      <div>
        <Sparkline data={usageHistory} color={usageC} />
      </div>

      {/* 静态/动态补充参数：紧凑两列，数值等宽 */}
      <div className="grid grid-cols-2 gap-x-4 gap-y-1.5 text-[11px]">
        <div className="flex justify-between">
          <span className="text-[var(--color-text-muted)]">{t('gpu.power')}</span>
          <span className="metric-num text-[var(--color-text-secondary)]">{gpu.power_usage ? `${gpu.power_usage.toFixed(0)}W` : '--'}</span>
        </div>
        <div className="flex justify-between">
          <span className="text-[var(--color-text-muted)]">{t('gpu.coreClock')}</span>
          <span className="metric-num text-[var(--color-text-secondary)]">{gpu.core_clock ? `${gpu.core_clock} MHz` : '--'}</span>
        </div>
        <div className="flex justify-between col-span-2">
          <span className="text-[var(--color-text-muted)]">{t('gpu.bus')}</span>
          <span className="metric-num text-[var(--color-text-secondary)] truncate">{gpu.pcie_info ?? '--'}</span>
        </div>
      </div>
      </div>
    </div>
  );
}
