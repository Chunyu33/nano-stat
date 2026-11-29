/**
 * 悬浮提示组件（替代原生 title 属性）
 *
 * - 玻璃面板材质，与整体 UI 同语言；深浅主题自动适配
 * - 进入延迟 300ms 显示、离开 80ms 隐藏：防止鼠标滑过时气泡乱闪，
 *   又不至于让"想看的人"等待太久
 * - 气泡默认出现在锚点上方（placement 可选下方）
 *
 * 注意：外层包装元素是 relative inline-flex，作为 flex 子项时会随父容器
 * align-items: stretch 拉满宽度（如卡片内的指标行）；独立小元素（图标按钮）
 * 则收缩为内容宽度。若锚点需要绝对居中/特殊布局，请把本组件包在锚点外层。
 */

import { useEffect, useRef, useState } from 'react';
import { AnimatePresence, motion } from 'framer-motion';

interface TooltipProps {
  /** 提示内容（纯文本或任意节点） */
  content: React.ReactNode;
  /** 锚点元素：鼠标悬停在它上面时显示气泡 */
  children: React.ReactNode;
  /** 气泡相对锚点的位置，默认上方 */
  placement?: 'top' | 'bottom';
  /** 气泡最大宽度 (px)，默认 280 */
  maxWidth?: number;
  /** 锚点占位方式：content = 收缩为内容宽度（图标/短文本），
   *  fill = 撑满父容器（表格行/指标行等块级内容，否则会被收缩成一小截） */
  fit?: 'content' | 'fill';
}

/** 进入后延迟显示的时间（ms） */
const SHOW_DELAY = 300;
/** 离开后延迟隐藏的时间（ms） */
const HIDE_DELAY = 80;

export function Tooltip({ content, children, placement = 'top', maxWidth = 280, fit = 'content' }: TooltipProps) {
  const [visible, setVisible] = useState(false);
  const showTimerRef = useRef<number | null>(null);
  const hideTimerRef = useRef<number | null>(null);

  // 卸载时清理未决定时器，避免对已卸载组件的状态更新
  useEffect(() => {
    return () => {
      if (showTimerRef.current) window.clearTimeout(showTimerRef.current);
      if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    };
  }, []);

  const handleEnter = () => {
    if (hideTimerRef.current) window.clearTimeout(hideTimerRef.current);
    if (showTimerRef.current) window.clearTimeout(showTimerRef.current);
    showTimerRef.current = window.setTimeout(() => setVisible(true), SHOW_DELAY);
  };

  const handleLeave = () => {
    if (showTimerRef.current) window.clearTimeout(showTimerRef.current);
    hideTimerRef.current = window.setTimeout(() => setVisible(false), HIDE_DELAY);
  };

  // 气泡位置：锚点上方/下方，左对齐（配合 max-width 防止横向溢出）；
  // 包装元素按 fit 选择占位方式：content 收缩 / fill 撑满（保证内部块级行不缩成一小截）
  const wrapperClass = fit === 'fill' ? 'relative block' : 'relative inline-flex';
  const positionClass =
    placement === 'top' ? 'bottom-[calc(100%+6px)] left-0' : 'top-[calc(100%+6px)] left-0';

  return (
    <span className={wrapperClass} onMouseEnter={handleEnter} onMouseLeave={handleLeave}>
      {children}

      <AnimatePresence>
        {visible && (
          <motion.span
            role="tooltip"
            initial={{ opacity: 0, y: placement === 'top' ? 4 : -4 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: placement === 'top' ? 4 : -4 }}
            transition={{ duration: 0.15 }}
            style={{ maxWidth }}
            className={`absolute ${positionClass} z-[90] pointer-events-none rounded-lg px-3 py-2 text-[11px] leading-relaxed text-[var(--color-text-primary)] bg-[var(--color-bg-card)] backdrop-blur-xl border border-[var(--color-border)] shadow-lg`}
          >
            {content}
          </motion.span>
        )}
      </AnimatePresence>
    </span>
  );
}
