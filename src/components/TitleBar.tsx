/**
 * 自定义标题栏组件
 * 提供窗口拖拽、最小化、最大化、关闭功能
 */

import { useState } from 'react';
import { Minus, Square, X, Settings, PanelLeftClose, PanelLeftOpen, Sun, Moon, Laptop } from 'lucide-react';
import { getCurrentWindow } from '@tauri-apps/api/window';
import { useTheme, type ThemeMode } from '../hooks/useTheme';
import { useT } from '../i18n';

interface TitleBarProps {
  /** 打开设置弹窗的回调 */
  onOpenSettings: () => void;
  /** 当前页面标题 */
  title: string;
  /** 侧边栏是否收起（控制折叠按钮图标） */
  sidebarCollapsed: boolean;
  /** 折叠/展开侧边栏回调 */
  onToggleSidebar: () => void;
}

export function TitleBar({ onOpenSettings, title, sidebarCollapsed, onToggleSidebar }: TitleBarProps) {
  const [isMaximized, setIsMaximized] = useState(false);
  // 主题：标题栏图标按钮循环切换（设置弹窗内的主题区块已移除）
  const { theme, setTheme } = useTheme();
  // 界面语言
  const t = useT();

  // 循环顺序：深色 -> 浅色 -> 跟随系统 -> 深色
  const themeCycle: ThemeMode[] = ['dark', 'light', 'system'];
  const themeLabels: Record<ThemeMode, string> = {
    dark: t('titlebar.themeDark'),
    light: t('titlebar.themeLight'),
    system: t('titlebar.themeSystem'),
  };
  const handleCycleTheme = () => {
    const next = themeCycle[(themeCycle.indexOf(theme) + 1) % themeCycle.length];
    setTheme(next);
  };

  // 当前主题对应的图标与提示文案
  const ThemeIcon = theme === 'dark' ? Moon : theme === 'light' ? Sun : Laptop;
  const themeTitle = t('titlebar.theme', { name: themeLabels[theme] });

  // 最小化窗口
  const handleMinimize = async () => {
    try {
      const appWindow = getCurrentWindow();
      await appWindow.minimize();
    } catch (err) {
      console.error('Failed to minimize:', err);
    }
  };

  // 最大化/还原窗口
  const handleMaximize = async () => {
    try {
      const appWindow = getCurrentWindow();
      const maximized = await appWindow.isMaximized();
      if (maximized) {
        await appWindow.unmaximize();
        setIsMaximized(false);
      } else {
        await appWindow.maximize();
        setIsMaximized(true);
      }
    } catch (err) {
      console.error('Failed to maximize:', err);
    }
  };

  // 最小化到托盘（隐藏窗口）
  const handleClose = async () => {
    try {
      const appWindow = getCurrentWindow();
      await appWindow.hide();
    } catch (err) {
      console.error('Failed to hide:', err);
    }
  };

  return (
    <header 
      className="drag-region h-10 flex items-center justify-between px-4"
      style={{ 
        // 标题栏玻璃：半透明底 + 自身模糊，与侧栏一致的材质语言
        backgroundColor: 'var(--color-bg-sidebar)', 
        backdropFilter: 'blur(20px) saturate(150%)',
        borderBottom: '1px solid var(--color-border)',
        transition: 'background-color 0.3s ease',
        paddingRight: '0'
      }}
    >
      {/* 左侧：侧栏折叠/展开按钮（Logo 已移至侧栏品牌区，标题栏不再重复展示） */}
      <div className="flex items-center" style={{ marginLeft: '8px' }}>
        <button
          onClick={onToggleSidebar}
          className="no-drag w-8 h-8 flex items-center justify-center rounded-md text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-input)] hover:text-[var(--color-text-primary)]"
          title={sidebarCollapsed ? t('titlebar.expandSidebar') : t('titlebar.collapseSidebar')}
        >
          {sidebarCollapsed ? (
            <PanelLeftOpen className="w-4 h-4" />
          ) : (
            <PanelLeftClose className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* 中间标题 */}
      <div className="absolute left-1/2 transform -translate-x-1/2">
        <span style={{ fontSize: '14px', color: 'var(--color-text-secondary)' }}>{title}</span>
      </div>

      {/* 右侧按钮 */}
      <div className="flex items-center gap-0 h-full no-drag">
        {/* 主题切换：单击在深色/浅色/跟随系统间循环 */}
        <button
          onClick={handleCycleTheme}
          className="w-10 h-full flex items-center justify-center text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-input)] hover:text-[var(--color-text-primary)]"
          title={themeTitle}
        >
          <ThemeIcon className="w-4 h-4" />
        </button>

        {/* 设置按钮 */}
        <button
          onClick={onOpenSettings}
          className="w-10 h-full flex items-center justify-center text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-input)] hover:text-[var(--color-text-primary)]"
          title={t('titlebar.settings')}
        >
          <Settings className="w-4 h-4" />
        </button>

        {/* 窗口控制按钮 */}
        <button
          onClick={handleMinimize}
          className="w-10 h-full flex items-center justify-center text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-input)] hover:text-[var(--color-text-primary)]"
          title={t('titlebar.minimize')}
        >
          <Minus className="w-4 h-4" />
        </button>
        <button
          onClick={handleMaximize}
          className="w-10 h-full flex items-center justify-center text-[var(--color-text-secondary)] transition-colors hover:bg-[var(--color-bg-input)] hover:text-[var(--color-text-primary)]"
          title={isMaximized ? t('titlebar.restore') : t('titlebar.maximize')}
        >
          <Square className="w-3.5 h-3.5" />
        </button>
        <button
          onClick={handleClose}
          className="w-10 h-full flex items-center justify-center text-[var(--color-text-secondary)] transition-colors hover:bg-red-500 hover:text-white"
          title={t('titlebar.close')}
        >
          <X className="w-4 h-4" />
        </button>
      </div>
    </header>
  );
}
