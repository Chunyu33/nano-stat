/**
 * 紧凑指标行组件
 * 桌面工具风的统一指标展示单元：左侧标签、右侧等宽数值，
 * 可选细进度条。取代旧的"大 stat 盒子"，提升单卡信息密度
 */

interface MetricRowProps {
  /** 指标名称 */
  label: string;
  /** 指标数值文本（调用方负责格式化） */
  value: string;
  /** 数值颜色（阈值着色由调用方通过 utils/format 的着色函数计算） */
  color?: string;
  /** 进度条百分比 0-100，不传则不显示进度条 */
  barPercent?: number;
  /** 进度条颜色 */
  barColor?: string;
  /** 悬停提示（原生 title，解释指标含义） */
  title?: string;
}

export function MetricRow({ label, value, color, barPercent, barColor, title }: MetricRowProps) {
  return (
    <div title={title}>
      {/* 行主体：标签左、数值右，数值用等宽数字避免刷新时跳动 */}
      <div className="flex items-baseline justify-between mb-1">
        <span className="text-xs text-[var(--color-text-muted)]">{label}</span>
        <span className="metric-num text-[13px] font-semibold" style={color ? { color } : undefined}>
          {value}
        </span>
      </div>
      {/* 可选细进度条：h-1，视觉上只作辅助参考 */}
      {barPercent != null && (
        <div className="h-1 bg-[var(--color-border)] rounded-full overflow-hidden">
          <div
            className="h-full rounded-full transition-all duration-300"
            style={{ width: `${Math.min(100, Math.max(0, barPercent))}%`, backgroundColor: barColor ?? color }}
          />
        </div>
      )}
    </div>
  );
}
