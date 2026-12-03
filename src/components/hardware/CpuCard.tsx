/**
 * CPU 信息卡片组件
 * 紧凑指标行 + sparkline，展示 CPU 核心指标
 */

import { useEffect, useState } from 'react';
import { Cpu, Info } from 'lucide-react';
import { isLhmDriverMissing } from '../../api/hardware';
import { tempColor, usageColor } from '../../utils/format';
import { useT } from '../../i18n';
import { MetricRow } from './MetricRow';
import { Sparkline } from './Sparkline';
import type { CpuInfo } from '../../types/hardware';

interface CpuCardProps {
  /** CPU 信息数据 */
  cpu: CpuInfo;
  /** 历史使用率数据 */
  usageHistory: number[];
}

export function CpuCard({ cpu, usageHistory }: CpuCardProps) {
  // PawnIO 驱动是否缺失（用于温度不可用时提示引导安装）
  const [driverMissing, setDriverMissing] = useState(false);
  const t = useT();

  useEffect(() => {
    isLhmDriverMissing().then(setDriverMissing).catch(() => {});
  }, []);

  const usageC = usageColor(cpu.usage);
  const tempC = cpu.temperature != null ? tempColor(cpu.temperature) : undefined;
  // 驱动提示把链接位置留成占位符，语序随语言变化（日语里链接不在句首）
  const [driverHintBefore, driverHintAfter] = t('cpu.driverHint').split('{driver}');

  return (
    <div className="card p-3 flex flex-col">
      {/* 卡片标题：小图标 + 名称，行高收紧 */}
      <div className="flex items-center gap-2.5 mb-3">
        <div className="w-7 h-7 rounded-md bg-sky-500/15 flex items-center justify-center">
          <Cpu className="w-3.5 h-3.5 text-sky-400" />
        </div>
        <div className="flex-1 min-w-0">
          <h3 className="text-[13px] font-semibold text-[var(--color-text-primary)] leading-tight">{t('cpu.title')}</h3>
          <p className="text-[11px] text-[var(--color-text-muted)] truncate leading-tight mt-0.5">{cpu.name}</p>
        </div>
      </div>

      {/* 主体：justify-evenly 让拉伸后多出的高度摊到各块之间，而非堆在底部 */}
      <div className="flex-1 flex flex-col justify-evenly">
      {/* 核心指标行 */}
      <div className="flex flex-col gap-2.5">
        <MetricRow
          label={t('cpu.usage')}
          value={`${cpu.usage.toFixed(0)}%`}
          color={usageC}
          barPercent={cpu.usage}
          barColor={usageC}
        />
        <MetricRow
          label={t('cpu.temp')}
          value={cpu.temperature != null ? `${cpu.temperature.toFixed(0)}°C` : 'N/A'}
          color={tempC}
          barPercent={cpu.temperature != null ? cpu.temperature : 0}
          barColor={tempC}
        />
        {/* 驱动缺失提示（温度不可用时引导） */}
        {!cpu.temperature && driverMissing && (
          <div className="flex items-start gap-1.5 text-[11px] text-[var(--color-text-muted)]">
            <Info className="w-3 h-3 flex-shrink-0 mt-0.5" />
            <span>
              {driverHintBefore}
              <a href="https://pawnio.eu" target="_blank" rel="noreferrer" className="text-sky-400 hover:underline">
                PawnIO {t('overview.driver')}
              </a>
              {driverHintAfter}
            </span>
          </div>
        )}
      </div>

      {/* 使用率趋势 sparkline（无轴无网格，只看形状） */}
      <div>
        <Sparkline data={usageHistory} color={usageC} />
      </div>

      {/* 静态参数：紧凑三列，数值等宽 */}
      <div className="grid grid-cols-3 gap-2">
        <div>
          <span className="block text-[11px] text-[var(--color-text-muted)]">{t('cpu.cores')}</span>
          <span className="metric-num text-[13px] font-medium text-[var(--color-text-primary)]">{cpu.cores}</span>
        </div>
        <div>
          <span className="block text-[11px] text-[var(--color-text-muted)]">{t('cpu.threads')}</span>
          <span className="metric-num text-[13px] font-medium text-[var(--color-text-primary)]">{cpu.threads}</span>
        </div>
        <div>
          <span className="block text-[11px] text-[var(--color-text-muted)]">{t('cpu.frequency')}</span>
          <span className="metric-num text-[13px] font-medium text-sky-400">{cpu.frequency} MHz</span>
        </div>
      </div>
      </div>
    </div>
  );
}
