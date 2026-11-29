/**
 * 迷你趋势图组件（sparkline）
 * 无轴、无网格、无容器的内联趋势线，取代旧的大面积 recharts 图表：
 * 监控工具的趋势只需要"看形状"，不需要读坐标轴
 */

import { useId } from 'react';
import { AreaChart, Area, ResponsiveContainer, YAxis } from 'recharts';

interface SparklineProps {
  /** 数据序列（百分比 0-100） */
  data: number[];
  /** 线条与填充颜色 */
  color: string;
  /** 高度（px），默认 48 */
  height?: number;
}

export function Sparkline({ data, color, height = 48 }: SparklineProps) {
  // 渐变 id 必须每实例唯一，避免同屏多张卡片互相引用同一渐变
  const gradientId = useId();

  const chartData = data.map((value, index) => ({ index, usage: value }));

  return (
    <div style={{ width: '100%', height }}>
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={chartData} margin={{ top: 2, right: 0, bottom: 0, left: 0 }}>
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <YAxis domain={[0, 100]} hide />
          <Area
            type="monotone"
            dataKey="usage"
            stroke={color}
            strokeWidth={1.5}
            fill={`url(#${gradientId})`}
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
