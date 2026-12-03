/**
 * 可复用主题化 Select 组件
 *
 * 视觉：触发器沿用输入框令牌（bg-input + border），展开面板走玻璃层 + 翡翠高亮，
 * 暗色/亮色主题全部由 CSS 变量自动适配，组件内不做主题分支判断。
 *
 * 为什么是浮层而不是把面板塞进文档流：
 * 展开时若占据文档流，会把下方卡片整体顶下去、滚动区跟着跳，不像下拉。
 * 浮层的两个前提：① 调用方的卡片不能有 overflow-hidden（SettingsCard 已去掉）；
 * ② 面板必须留在 Radix Dialog 的 DOM 内，否则会落到 aria-hidden 与焦点陷阱之外。
 * 因此这里用 absolute（相对组件自身），不 portal。
 *
 * 字号与内边距不写死 px：字号取 --text-base 令牌，内边距用 em（随字号等比缩放）。
 * 将来加"界面字号"设置时，只需改 --font-scale，组件自动跟随，无需改这里。
 */

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { Check, ChevronDown } from 'lucide-react';
import { motion } from 'framer-motion';

export interface SelectOption<T extends string | number> {
  value: T;
  label: string;
}

interface SelectProps<T extends string | number> {
  /** 当前值 */
  value: T;
  /** 选项列表 */
  options: readonly SelectOption<T>[];
  /** 选中回调 */
  onChange: (value: T) => void;
  /** 触发器左侧图标 */
  icon?: ReactNode;
  /** 无障碍标签（没有可见 label 时必填） */
  ariaLabel?: string;
  /** 禁用 */
  disabled?: boolean;
  /** 附加类名（控制外部间距） */
  className?: string;
}

export function Select<T extends string | number>({
  value,
  options,
  onChange,
  icon,
  ariaLabel,
  disabled = false,
  className = '',
}: SelectProps<T>) {
  const [open, setOpen] = useState(false);
  // 键盘高亮项：与"当前选中值"分开，方向键移动时不立刻改值
  const [activeIndex, setActiveIndex] = useState(0);
  // 面板定位：挂到 Dialog.Content 上算绝对坐标，避免被设置内容区的 overflow 裁切
  const [panel, setPanel] = useState<{ host: HTMLElement; style: CSSProperties } | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);
  // 面板 portal 到了 Dialog.Content 上，不在 rootRef 内，外部点击判断必须单独带上它
  const panelRef = useRef<HTMLUListElement>(null);
  const listId = useId();

  const selectedIndex = options.findIndex(option => option.value === value);
  const selected = selectedIndex >= 0 ? options[selectedIndex] : options[0];

  // 每次展开把高亮落到当前值，键盘方向键从这里起步
  useEffect(() => {
    if (open) setActiveIndex(selectedIndex >= 0 ? selectedIndex : 0);
  }, [open, selectedIndex]);

  /**
   * 计算面板位置。
   * 有 Radix Dialog 时挂到 Content 上（Content 比内容区大，且仍在焦点陷阱内，
   * 不会落到 aria-hidden 之外）；没有则退回组件自身的绝对定位。
   */
  const updatePosition = useCallback(() => {
    const trigger = triggerRef.current;
    if (!trigger) return;
    const rect = trigger.getBoundingClientRect();
    const host = trigger.closest('[role="dialog"]') as HTMLElement | null;

    if (!host) {
      setPanel({
        host: trigger.parentElement as HTMLElement,
        style: { position: 'absolute', left: 0, width: rect.width, top: 'calc(100% + 6px)' },
      });
      return;
    }

    const base = host.getBoundingClientRect();
    const estimated = options.length * 40 + 16;
    const below = base.bottom - rect.bottom;
    const above = rect.top - base.top;
    // 下方放不下、上方更宽裕才翻上去
    const up = below < estimated + 8 && above > below;
    const space = up ? above : below;

    setPanel({
      host,
      style: {
        position: 'absolute',
        left: rect.left - base.left,
        width: rect.width,
        // 留 6px 间隙；空间不足时限制高度，面板内部滚动
        maxHeight: Math.max(120, space - 14),
        ...(up
          ? { bottom: base.bottom - rect.top + 6 }
          : { top: rect.bottom - base.top + 6 }),
      },
    });
  }, [options.length]);

  // 打开时定位；滚动/缩放时跟随（内容区滚动会让触发器位移）
  useLayoutEffect(() => {
    if (!open) {
      setPanel(null);
      return;
    }
    updatePosition();
  }, [open, updatePosition]);

  useEffect(() => {
    if (!open) return;
    let raf = 0;
    const schedule = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(updatePosition);
    };
    document.addEventListener('scroll', schedule, true);
    window.addEventListener('resize', schedule);
    return () => {
      document.removeEventListener('scroll', schedule, true);
      window.removeEventListener('resize', schedule);
      cancelAnimationFrame(raf);
    };
  }, [open, updatePosition]);

  // 点击组件外部收起（pointerdown 覆盖鼠标与触摸，且早于 click，不会误选）
  useEffect(() => {
    if (!open) return;
    const handlePointerDown = (event: PointerEvent) => {
      const target = event.target as Node;
      if (rootRef.current?.contains(target) || panelRef.current?.contains(target)) return;
      setOpen(false);
    };
    document.addEventListener('pointerdown', handlePointerDown);
    return () => document.removeEventListener('pointerdown', handlePointerDown);
  }, [open]);

  // Esc 只关下拉，不关外层弹窗。
  // Radix Dialog 在 document 的捕获阶段监听 Esc（useEscapeKeydown），冒泡阶段的
  // preventDefault 拦不住；必须在更外层的 window 捕获阶段先截断。
  useEffect(() => {
    if (!open) return;
    const handleEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      event.preventDefault();
      event.stopPropagation();
      setOpen(false);
      triggerRef.current?.focus();
    };
    window.addEventListener('keydown', handleEscape, true);
    return () => window.removeEventListener('keydown', handleEscape, true);
  }, [open]);

  const commit = (index: number) => {
    const option = options[index];
    if (!option) return;
    onChange(option.value);
    setOpen(false);
    triggerRef.current?.focus();
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLButtonElement>) => {
    if (disabled) return;
    switch (event.key) {
      case 'ArrowDown':
        event.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex(index => (index + 1) % options.length);
        break;
      case 'ArrowUp':
        event.preventDefault();
        if (!open) setOpen(true);
        else setActiveIndex(index => (index - 1 + options.length) % options.length);
        break;
      case 'Home':
        if (open) {
          event.preventDefault();
          setActiveIndex(0);
        }
        break;
      case 'End':
        if (open) {
          event.preventDefault();
          setActiveIndex(options.length - 1);
        }
        break;
      case 'Enter':
      case ' ':
        event.preventDefault();
        if (open) commit(activeIndex);
        else setOpen(true);
        break;
      case 'Escape':
        // 实际由 window 捕获阶段的监听处理（需抢在 Radix Dialog 之前），这里兜底
        if (open) {
          event.preventDefault();
          setOpen(false);
        }
        break;
      case 'Tab':
        // 焦点离开即收起，避免面板留在原地
        setOpen(false);
        break;
    }
  };

  return (
    <div ref={rootRef} className={`relative ${className}`}>
      <button
        ref={triggerRef}
        type="button"
        role="combobox"
        aria-haspopup="listbox"
        aria-expanded={open}
        aria-controls={listId}
        aria-activedescendant={open ? `${listId}-opt-${activeIndex}` : undefined}
        aria-label={ariaLabel}
        disabled={disabled}
        onClick={() => setOpen(prev => !prev)}
        onKeyDown={handleKeyDown}
        className={[
          'group flex w-full items-center justify-between gap-2.5 rounded-xl px-[1.08em] py-[0.77em]',
          'border bg-[var(--color-bg-input)] text-[length:var(--text-base)] text-[var(--color-text-primary)]',
          'transition-all duration-150 outline-none',
          open
            ? 'border-emerald-500/50 shadow-[0_0_0_3px_var(--color-card-glow)]'
            : 'border-[var(--color-border)]',
          disabled
            ? 'cursor-not-allowed opacity-50'
            : 'cursor-pointer hover:border-[var(--color-border-light)]',
        ].join(' ')}
      >
        <span className="flex min-w-0 items-center gap-2">
          {icon && (
            <span className="flex flex-shrink-0 items-center text-[var(--color-text-muted)] transition-colors group-hover:text-[var(--color-primary)]">
              {icon}
            </span>
          )}
          <span className="truncate">{selected?.label}</span>
        </span>
        <ChevronDown
          className={[
            'h-4 w-4 flex-shrink-0 transition-transform duration-200',
            open ? 'rotate-180 text-[var(--color-primary)]' : 'text-[var(--color-text-muted)]',
          ].join(' ')}
        />
      </button>

      {open &&
        panel &&
        createPortal(
          <motion.ul
            ref={panelRef}
            id={listId}
            role="listbox"
            aria-label={ariaLabel}
            initial={{ opacity: 0, scale: 0.98 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.14, ease: 'easeOut' }}
            style={{ backgroundColor: 'var(--color-popover)', ...panel.style }}
            className="z-50 m-0 list-none origin-top overflow-y-auto rounded-xl border border-[var(--color-border)] p-1.5 shadow-[0_12px_32px_rgba(0,0,0,0.28)] backdrop-blur-2xl"
          >
            {options.map((option, index) => {
              const isSelected = option.value === value;
              const isActive = index === activeIndex;
              return (
                <li
                  key={String(option.value)}
                  id={`${listId}-opt-${index}`}
                  role="option"
                  aria-selected={isSelected}
                  onMouseEnter={() => setActiveIndex(index)}
                  onClick={() => commit(index)}
                  className={[
                    'flex cursor-pointer items-center justify-between gap-2 rounded-lg px-[1.15em] py-[0.77em]',
                    'text-[length:var(--text-base)] transition-colors duration-100',
                    isSelected
                      ? 'bg-[var(--color-card-glow)] font-medium text-[var(--color-accent-text)]'
                      : isActive
                        ? 'bg-[var(--color-bg-card-hover)] text-[var(--color-text-primary)]'
                        : 'text-[var(--color-text-secondary)]',
                  ].join(' ')}
                >
                  <span className="truncate">{option.label}</span>
                  {isSelected && <Check className="h-3.5 w-3.5 flex-shrink-0" strokeWidth={3} />}
                </li>
              );
            })}
          </motion.ul>,
          panel.host,
        )}
    </div>
  );
}
