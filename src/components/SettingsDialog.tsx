/**
 * 设置弹窗组件
 * 按功能分组为三张设置卡片：游戏内悬浮面板 / 内存释放 / 桌面悬浮球
 *
 * 特性：
 * - 所有设置实时预览（防抖 150ms 同步后端，overlay/悬浮球通过 settings-changed 事件即时更新）
 * - 每张卡片头部为「图标 + 名称 + 说明 + 总开关」，子设置随总开关显隐，避免无效项干扰
 * - 透明度只作用于监控面板背景，文字指标保持不透明
 * - framer-motion 过渡动画
 */

import { useState, useEffect, useRef, ReactNode } from 'react';
import * as Dialog from '@radix-ui/react-dialog';
import { motion, AnimatePresence } from 'framer-motion';
import { X, Monitor, Settings2, MemoryStick, Droplet, Languages } from 'lucide-react';
import type { MonitorSettings, MonitorPosition, DisplayItems } from '../types/hardware';
import { showOverlayWindow, hideOverlayWindow, updateOverlayPosition, updateMonitorSettings } from '../api/hardware';
import { Checkbox } from './ui/Checkbox';
import { Select } from './ui/Select';
import { useT, getLanguage, setLanguage, LANGUAGE_OPTIONS } from '../i18n';
import type { MessageKey } from '../i18n/types';

interface SettingsDialogProps {
  /** 弹窗是否打开 */
  open: boolean;
  /** 关闭弹窗回调 */
  onOpenChange: (open: boolean) => void;
  /** 当前设置 */
  settings: MonitorSettings;
  /** 保存设置回调 */
  onSave: (settings: MonitorSettings) => void;
}

/** 位置选项配置（四边中间 + 四角） */
const positionOptions: { value: MonitorPosition; labelKey: MessageKey }[] = [
  { value: 'TopLeft', labelKey: 'position.TopLeft' },
  { value: 'TopCenter', labelKey: 'position.TopCenter' },
  { value: 'TopRight', labelKey: 'position.TopRight' },
  { value: 'LeftCenter', labelKey: 'position.LeftCenter' },
  { value: 'RightCenter', labelKey: 'position.RightCenter' },
  { value: 'BottomLeft', labelKey: 'position.BottomLeft' },
  { value: 'BottomCenter', labelKey: 'position.BottomCenter' },
  { value: 'BottomRight', labelKey: 'position.BottomRight' },
];

/** 刷新间隔选项 */
const refreshIntervalOptions: { value: number; labelKey: MessageKey }[] = [
  { value: 500, labelKey: 'interval.ms500' },
  { value: 1000, labelKey: 'interval.s1' },
  { value: 2000, labelKey: 'interval.s2' },
  { value: 5000, labelKey: 'interval.s5' },
];

/** 显示项目选项（与悬浮面板 display_items 一一对应） */
const displayItemOptions: { key: keyof DisplayItems; labelKey: MessageKey }[] = [
  { key: 'cpu', labelKey: 'item.cpu' },
  { key: 'cpu_temp', labelKey: 'item.cpu_temp' },
  { key: 'gpu', labelKey: 'item.gpu' },
  { key: 'gpu_temp', labelKey: 'item.gpu_temp' },
  { key: 'memory', labelKey: 'item.memory' },
  { key: 'network', labelKey: 'item.network' },
  { key: 'fps', labelKey: 'item.fps' },
  { key: 'fps_1pct', labelKey: 'item.fps_1pct' },
  { key: 'vram', labelKey: 'item.vram' },
  { key: 'disk', labelKey: 'item.disk' },
  { key: 'cpu_freq', labelKey: 'item.cpu_freq' },
  { key: 'gpu_freq', labelKey: 'item.gpu_freq' },
  { key: 'gpu_power', labelKey: 'item.gpu_power' },
];

/** 遮罩层动画 */
const overlayMotion = {
  initial: { opacity: 0 },
  animate: { opacity: 1 },
  exit: { opacity: 0 },
  transition: { duration: 0.18 },
};

/** 弹窗内容动画 */
const contentMotion = {
  initial: { opacity: 0, scale: 0.95, y: 12 },
  animate: { opacity: 1, scale: 1, y: 0 },
  exit: { opacity: 0, scale: 0.95, y: 12 },
  transition: { duration: 0.2, ease: 'easeOut' as const },
};

/**
 * 主题化开关：与卡片头部配合使用，绿色 = 开启
 */
function Toggle({ checked, onChange }: { checked: boolean; onChange: (value: boolean) => void }) {
  return (
    <button
      onClick={() => onChange(!checked)}
      className={`relative w-11 h-6 rounded-full transition-colors flex-shrink-0 ${
        checked
          ? 'bg-emerald-500 shadow-[0_0_8px_var(--color-card-glow)]'
          : 'bg-gray-600 shadow-none'
      }`}
    >
      <span
        className={`absolute top-0.5 w-5 h-5 rounded-full bg-white shadow transition-all duration-200 ${
          checked ? 'left-5' : 'left-0.5'
        }`}
      />
    </button>
  );
}

/**
 * 设置卡片：头部「图标 + 名称 + 说明 + 右侧操作（通常是总开关）」，
 * 子设置在分隔线下方随显隐传入
 */
function SettingsCard({
  icon,
  iconBg,
  title,
  description,
  action,
  children,
}: {
  icon: ReactNode;
  iconBg: string;
  title: string;
  description: string;
  action?: ReactNode;
  children?: ReactNode;
}) {
  // flex-shrink-0：滚动容器是 flex 列，卡片若允许收缩会被压扁、内容被裁切且永远无法产生滚动
  // 不能加 overflow-hidden：下拉面板要浮出卡片，卡片内没有带背景的子元素，去掉不影响圆角
  return (
    <div className="rounded-xl border border-[var(--color-border)] bg-[var(--color-bg-input)] flex-shrink-0">
      <div className="flex items-center justify-between gap-3 p-4">
        <div className="flex items-center gap-3 min-w-0">
          <div className={`w-8 h-8 rounded-lg flex items-center justify-center flex-shrink-0 ${iconBg}`}>
            {icon}
          </div>
          <div className="min-w-0">
            <p className="text-sm font-medium text-[var(--color-text-primary)]">{title}</p>
            <p className="text-xs text-[var(--color-text-muted)] mt-0.5">{description}</p>
          </div>
        </div>
        {action}
      </div>
      {children && (
        <div className="border-t border-[var(--color-border)] px-4 py-4">
          <div className="flex flex-col gap-4">{children}</div>
        </div>
      )}
    </div>
  );
}

/** 子区块标题（卡片内的小节标题，字号收紧与卡片头区分层级） */
function SubLabel({ text }: { text: string }) {
  return <p className="text-[13px] font-medium text-[var(--color-text-primary)]">{text}</p>;
}

/** 滑杆行：标题 + 右侧当前值 + 滑杆 + 说明，供各尺寸类设置复用 */
function SliderRow({
  label,
  display,
  min,
  max,
  step,
  value,
  onChange,
  hint,
}: {
  label: string;
  display: string;
  min: number;
  max: number;
  step: number;
  value: number;
  onChange: (value: number) => void;
  hint: string;
}) {
  // 已走过的比例：渐变填充的分界点（如 80% → 前 80% 轨道为主题色）
  const pct = ((value - min) / (max - min)) * 100;
  return (
    <div>
      <div className="flex items-center justify-between mb-3">
        <SubLabel text={label} />
        <span className="text-sm font-semibold text-[var(--color-primary)]">{display}</span>
      </div>
      <input
        type="range"
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={e => onChange(Number(e.target.value))}
        // 已走过部分用主题色填充、未走过部分保持输入底色：两色都取主题令牌，
        // 暗色/亮色模式自动适配；内联 background 覆盖纯色 bg 类实现占比填充
        style={{
          background: `linear-gradient(to right, var(--color-primary) 0%, var(--color-primary) ${pct}%, var(--color-bg-input) ${pct}%, var(--color-bg-input) 100%)`,
        }}
        className="w-full h-2 bg-[var(--color-bg-input)] rounded-lg appearance-none cursor-pointer accent-emerald-500 border border-[var(--color-border)]"
      />
      <p className="text-[11px] text-[var(--color-text-muted)] mt-1.5">{hint}</p>
    </div>
  );
}

export function SettingsDialog({ open, onOpenChange, settings, onSave }: SettingsDialogProps) {
  // 本地状态，用于编辑
  const [localSettings, setLocalSettings] = useState<MonitorSettings>(settings);
  // ref 同步最新设置，避免异步回调中使用过期的闭包值
  const settingsRef = useRef(localSettings);
  // 防抖定时器
  const debounceRef = useRef<number | null>(null);
  // 界面语言（useT 同时负责语言切换后的重渲染）
  const t = useT();
  const currentLang = getLanguage();

  // 当外部设置变化时同步
  useEffect(() => {
    setLocalSettings(settings);
    settingsRef.current = settings;
  }, [settings]);

  // 实时预览：本地设置变更后防抖同步到后端，
  // overlay/悬浮球监听 settings-changed 事件即时更新（透明度/显示项/刷新间隔等）
  useEffect(() => {
    if (debounceRef.current) {
      window.clearTimeout(debounceRef.current);
    }
    debounceRef.current = window.setTimeout(() => {
      updateMonitorSettings(localSettings).catch(err => {
        console.error('Failed to sync settings:', err);
      });
    }, 150);
    return () => {
      if (debounceRef.current) {
        window.clearTimeout(debounceRef.current);
      }
    };
  }, [localSettings]);

  // 更新本地设置并同步 ref（保证后续异步操作读到最新值）
  const updateLocalSettings = (next: MonitorSettings) => {
    setLocalSettings(next);
    settingsRef.current = next;
  };

  // 处理开关变更 - 立即显示/隐藏悬浮窗口
  const handleEnabledChange = async (enabled: boolean) => {
    const next = { ...settingsRef.current, enabled };
    updateLocalSettings(next);
    try {
      if (enabled) {
        await showOverlayWindow();
      } else {
        await hideOverlayWindow();
      }
    } catch (err) {
      console.error('Failed to toggle overlay:', err);
    }
  };

  // 处理位置变更 - 立即更新悬浮窗口位置（移动窗口 + 持久化）
  const handlePositionChange = async (position: MonitorPosition) => {
    const next = { ...settingsRef.current, position };
    updateLocalSettings(next);
    try {
      await updateOverlayPosition(position);
    } catch (err) {
      console.error('Failed to update overlay position:', err);
    }
  };

  // 处理显示项变更
  const handleDisplayItemChange = (key: keyof DisplayItems, value: boolean) => {
    updateLocalSettings({
      ...settingsRef.current,
      display_items: { ...settingsRef.current.display_items, [key]: value },
    });
  };

  // 处理刷新间隔变更
  const handleRefreshIntervalChange = (interval: number) => {
    updateLocalSettings({ ...settingsRef.current, refresh_interval: interval });
  };

  // 处理透明度变更
  const handleOpacityChange = (opacity: number) => {
    updateLocalSettings({ ...settingsRef.current, opacity });
  };

  // 处理面板文字大小变更
  const handleFontSizeChange = (fontSize: number) => {
    updateLocalSettings({ ...settingsRef.current, font_size: fontSize });
  };

  // 处理自动内存释放开关变更
  const handleAutoCleanEnabledChange = (enabled: boolean) => {
    updateLocalSettings({ ...settingsRef.current, auto_clean_enabled: enabled });
  };

  // 处理悬浮球开关变更（后端联动显隐，实时生效）
  const handleFloatballEnabledChange = (enabled: boolean) => {
    updateLocalSettings({ ...settingsRef.current, floatball_enabled: enabled });
  };

  // 处理悬浮球置顶变更（后端 set_always_on_top 实时生效）
  const handleFloatballTopChange = (topMost: boolean) => {
    updateLocalSettings({ ...settingsRef.current, floatball_always_on_top: topMost });
  };

  // 处理悬浮球直径变更（后端联动 set_size 实时生效，画布自适应）
  const handleFloatballSizeChange = (size: number) => {
    updateLocalSettings({ ...settingsRef.current, floatball_size: size });
  };

  // 处理自动内存释放阈值变更（内存占用率达到该值时触发，与应用显示的占用率同一口径）
  const handleAutoCleanThresholdChange = (percent: number) => {
    updateLocalSettings({ ...settingsRef.current, auto_clean_threshold_percent: percent });
  };

  // 「完成」按钮：设置全程实时落盘生效，无需保存动作；
  // 这里只需把最终配置同步回父组件状态（setSettings）并关闭弹窗
  const handleDone = () => {
    onSave(localSettings);
    onOpenChange(false);
  };

  return (
    <Dialog.Root open={open} onOpenChange={onOpenChange}>
      <AnimatePresence>
        {open && (
          <Dialog.Portal forceMount>
            {/* 遮罩层 */}
            <Dialog.Overlay forceMount asChild>
              <motion.div className="fixed inset-0 bg-black/45 backdrop-blur-md z-50" {...overlayMotion} />
            </Dialog.Overlay>

            {/* 弹窗内容：
                必须用 overflow-clip 而非 overflow-hidden：hidden 仍是可滚动容器，
                点击显示项 checkbox 时焦点落到 sr-only 的原生 input，浏览器的焦点滚动
                会把整个弹窗容器滚出 ~167px，标题栏被滚出视区、「完成」按钮弹到中部；
                clip 只裁剪不可滚动，焦点滚动无法再移动容器 */}
            <Dialog.Content forceMount asChild>
              <motion.div
                className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[50vw] min-w-[560px] max-w-[900px] max-h-[85vh] rounded-2xl glass-panel z-50 overflow-clip border border-[var(--color-border)] flex flex-col"
                {...contentMotion}
              >
                {/* 标题栏 */}
                <div
                  className="flex items-center justify-between px-5 py-4 border-b border-[var(--color-border)] bg-[var(--color-bg-sidebar)] flex-shrink-0"
                >
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-lg bg-emerald-500/20 flex items-center justify-center">
                      <Settings2 className="w-4 h-4 text-emerald-400" />
                    </div>
                    <Dialog.Title className="text-base font-semibold text-[var(--color-text-primary)]">
                      {t('settings.title')}
                    </Dialog.Title>
                  </div>
                  <Dialog.Close asChild>
                    <button
                      className="w-8 h-8 flex items-center justify-center rounded-lg transition-colors hover:bg-[var(--color-bg-input)] text-[var(--color-text-secondary)]"
                    >
                      <X className="w-4 h-4" />
                    </button>
                  </Dialog.Close>
                </div>

                {/* 设置内容：按功能分卡片。flex 子项必须 min-h-0 才允许收缩产生滚动，
                    否则内容会把弹窗撑到限高、被外层 overflow-hidden 直接裁掉且不可滚 */}
                <div className="p-5 flex flex-col gap-5 overflow-y-auto flex-1 min-h-0 overscroll-contain">
                  {/* 卡片 0：语言（放最前，换语言后其余文案立刻跟着变） */}
                  <SettingsCard
                    icon={<Languages className="w-4 h-4 text-sky-400" />}
                    iconBg="bg-sky-500/20"
                    title={t('settings.language.title')}
                    description={t('settings.language.desc')}
                  >
                    <Select
                      value={currentLang}
                      options={LANGUAGE_OPTIONS}
                      onChange={setLanguage}
                      icon={<Languages className="w-4 h-4" />}
                      ariaLabel={t('settings.language.title')}
                    />
                  </SettingsCard>

                  {/* 卡片 1：游戏内悬浮面板 */}
                  <SettingsCard
                    icon={<Monitor className="w-4 h-4 text-emerald-400" />}
                    iconBg="bg-emerald-500/20"
                    title={t('settings.overlay.title')}
                    description={t('settings.overlay.desc')}
                    action={<Toggle checked={localSettings.enabled} onChange={handleEnabledChange} />}
                  >
                    {localSettings.enabled && (
                      <>
                        {/* 面板位置：四边中间 + 四角 */}
                        <div>
                          <SubLabel text={t('settings.overlay.position')} />
                          <div className="grid grid-cols-4 gap-2.5 mt-3">
                            {positionOptions.map(option => (
                              <button
                                key={option.value}
                                onClick={() => handlePositionChange(option.value)}
                                className={`rounded-xl font-medium transition-all px-2 py-2.5 text-xs ${
                                  localSettings.position === option.value
                                    ? 'bg-[var(--color-card-glow)] text-[var(--color-primary)] border border-emerald-500/40'
                                    : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-border-light)] hover:text-[var(--color-text-primary)]'
                                }`}
                              >
                                {t(option.labelKey)}
                              </button>
                            ))}
                          </div>
                        </div>

                        {/* 显示项目：面板内出现的指标行 */}
                        <div>
                          <SubLabel text={t('settings.overlay.items')} />
                          <div className="grid grid-cols-2 gap-2.5 mt-3">
                            {displayItemOptions.map(item => (
                              <div
                                key={item.key}
                                className="flex items-center rounded-xl transition-colors border px-3.5 py-2.5 bg-[var(--color-bg-input)] border-[var(--color-border)]"
                              >
                                <Checkbox
                                  checked={localSettings.display_items[item.key]}
                                  onChange={value => handleDisplayItemChange(item.key, value)}
                                  label={t(item.labelKey)}
                                />
                              </div>
                            ))}
                          </div>
                        </div>

                        {/* 刷新间隔：同时作用于悬浮面板与首页轮询 */}
                        <div>
                          <SubLabel text={t('settings.overlay.interval')} />
                          <div className="flex gap-2.5 mt-3">
                            {refreshIntervalOptions.map(option => (
                              <button
                                key={option.value}
                                onClick={() => handleRefreshIntervalChange(option.value)}
                                className={`flex-1 rounded-xl font-medium transition-all px-4 py-2.5 text-[13px] ${
                                  localSettings.refresh_interval === option.value
                                    ? 'bg-[var(--color-card-glow)] text-[var(--color-primary)] border border-emerald-500/40'
                                    : 'bg-[var(--color-bg-input)] text-[var(--color-text-secondary)] border border-[var(--color-border)] hover:border-[var(--color-border-light)] hover:text-[var(--color-text-primary)]'
                                }`}
                              >
                                {t(option.labelKey)}
                              </button>
                            ))}
                          </div>
                          <p className="text-[11px] text-[var(--color-text-muted)] mt-1.5">
                            {t('settings.overlay.intervalHint')}
                          </p>
                        </div>

                        {/* 背景透明度（只影响面板背景，文字指标保持不透明） */}
                        <SliderRow
                          label={t('settings.overlay.opacity')}
                          display={`${localSettings.opacity}%`}
                          min={20}
                          max={100}
                          step={1}
                          value={localSettings.opacity}
                          onChange={handleOpacityChange}
                          hint={t('settings.overlay.opacityHint')}
                        />

                        {/* 面板文字大小：悬浮面板内指标文字的字号 */}
                        <SliderRow
                          label={t('settings.overlay.fontSize')}
                          display={`${localSettings.font_size}px`}
                          min={10}
                          max={20}
                          step={1}
                          value={localSettings.font_size}
                          onChange={handleFontSizeChange}
                          hint={t('settings.overlay.fontSizeHint')}
                        />
                      </>
                    )}
                  </SettingsCard>

                  {/* 卡片 2：内存释放 */}
                  <SettingsCard
                    icon={<MemoryStick className="w-4 h-4 text-purple-400" />}
                    iconBg="bg-purple-500/20"
                    title={t('settings.memory.title')}
                    description={t('settings.memory.desc')}
                    action={
                      <Toggle
                        checked={localSettings.auto_clean_enabled}
                        onChange={handleAutoCleanEnabledChange}
                      />
                    }
                  >
                    {localSettings.auto_clean_enabled && (
                      <SliderRow
                        label={t('settings.memory.threshold')}
                        display={`${localSettings.auto_clean_threshold_percent}%`}
                        min={50}
                        max={95}
                        step={1}
                        value={localSettings.auto_clean_threshold_percent}
                        onChange={handleAutoCleanThresholdChange}
                        hint={t('settings.memory.thresholdHint')}
                      />
                    )}
                  </SettingsCard>

                  {/* 卡片 3：桌面悬浮球 */}
                  <SettingsCard
                    icon={<Droplet className="w-4 h-4 text-fuchsia-400" />}
                    iconBg="bg-fuchsia-500/20"
                    title={t('settings.floatball.title')}
                    description={t('settings.floatball.desc')}
                    action={
                      <Toggle
                        checked={localSettings.floatball_enabled}
                        onChange={handleFloatballEnabledChange}
                      />
                    }
                  >
                    {localSettings.floatball_enabled && (
                      <>
                        {/* 始终置顶 */}
                        <div className="flex items-center justify-between gap-3">
                          <div className="min-w-0">
                            <SubLabel text={t('settings.floatball.top')} />
                            <p className="text-[11px] text-[var(--color-text-muted)] mt-0.5">
                              {t('settings.floatball.topHint')}
                            </p>
                          </div>
                          <Toggle
                            checked={localSettings.floatball_always_on_top}
                            onChange={handleFloatballTopChange}
                          />
                        </div>

                        {/* 悬浮球大小：小球直径，读数与液体等比缩放 */}
                        <SliderRow
                          label={t('settings.floatball.size')}
                          display={`${localSettings.floatball_size}px`}
                          min={64}
                          max={160}
                          step={4}
                          value={localSettings.floatball_size}
                          onChange={handleFloatballSizeChange}
                          hint={t('settings.floatball.sizeHint')}
                        />
                      </>
                    )}
                  </SettingsCard>
                </div>

                {/* 底部按钮：设置实时保存生效，取消按钮从不回滚、保存按钮是空操作，
                    两者都会误导用户以为改动不会立即生效，故只留一个「完成」收尾 */}
                <div className="flex items-center justify-end gap-3 px-6 py-4 border-t border-[var(--color-border)] bg-[var(--color-bg-sidebar)] flex-shrink-0">
                  <button
                    onClick={handleDone}
                    className="px-8 py-2.5 text-[13px] font-semibold text-white bg-[#10b981] border-none rounded-xl cursor-pointer transition-all hover:bg-[#0da271]"
                  >
                    {t('settings.done')}
                  </button>
                </div>
              </motion.div>
            </Dialog.Content>
          </Dialog.Portal>
        )}
      </AnimatePresence>
    </Dialog.Root>
  );
}
