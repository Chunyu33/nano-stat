/**
 * 侧边栏导航组件（液态玻璃 Dock 形态）
 *
 * 与卡片同一材质语言的悬浮玻璃面板：
 * - 不再贴满整个左缘，而是带内边距的圆角悬浮面板（视觉上与内容卡片"同层"）
 * - 顶部品牌区（Logo + 名称），中部胶囊导航项，底部退出应用按钮（弹窗二次确认）
 * - 折叠切换在标题栏左侧按钮；折叠时点击侧栏任意非菜单区域即可展开
 * - 导航项的 hover/active 状态集中在 globals.css（.nav-item），避免内联样式覆盖 hover
 */

import { useState } from 'react';
import { Cpu, Monitor, Info, Power } from 'lucide-react';
import { ExitConfirmDialog } from './ExitConfirmDialog';
import { useT } from '../i18n';

/** 导航项类型 */
type NavItem = 'hardware' | 'monitor' | 'about';

interface SidebarProps {
  /** 当前激活的导航项 */
  activeItem: NavItem;
  /** 导航项变更回调 */
  onNavigate: (item: NavItem) => void;
  /** 是否收缩 */
  collapsed: boolean;
  /** 收缩状态变更回调 */
  onToggleCollapse: () => void;
}

/** 导航项配置（文案在组件内按当前语言取） */
const navItems: { id: NavItem; icon: typeof Cpu }[] = [
  { id: 'hardware', icon: Cpu },
  { id: 'monitor', icon: Monitor },
  { id: 'about', icon: Info },
];

export function Sidebar({ activeItem, onNavigate, collapsed, onToggleCollapse }: SidebarProps) {
  // 退出确认弹窗开关：二次确认在弹窗内完成，按钮本身单击即弹窗
  const [exitConfirmOpen, setExitConfirmOpen] = useState(false);
  // 界面语言
  const t = useT();
  const navLabels: Record<NavItem, string> = {
    hardware: t('nav.hardware'),
    monitor: t('nav.monitor'),
    about: t('nav.about'),
  };

  return (
    <>
    <aside
      onClick={() => {
        // 折叠时点击非菜单区域（品牌区/空白处）直接展开；
        // 菜单项与退出按钮内部会 stopPropagation，各自保留自己的行为
        if (collapsed) {
          onToggleCollapse();
        }
      }}
      title={collapsed ? t('sidebar.expand') : undefined}
      style={{
        width: collapsed ? '64px' : '204px',
        // 悬浮 Dock：四周留出缝隙，露出背后的光晕与亚克力桌面
        margin: '10px 6px 10px 10px',
        display: 'flex',
        flexDirection: 'column',
        backgroundColor: 'var(--color-bg-sidebar)',
        backdropFilter: 'blur(20px) saturate(150%)',
        border: '1px solid var(--color-border)',
        borderRadius: '16px',
        boxShadow: 'inset 0 1px 0 var(--glass-highlight), var(--glass-shadow)',
        transition: 'width 0.3s cubic-bezier(0.4, 0, 0.2, 1), background-color 0.3s ease',
        overflow: 'hidden',
        flexShrink: 0,
        // 折叠时整栏是"展开把手"：用左右拉伸光标提示可拖拽展开，
        // 而非手型（手型意味着"点击按钮"，与整栏展开的心智不符）
        cursor: collapsed ? 'ew-resize' : 'default',
      }}
      data-collapsed={collapsed}
    >
      {/* 品牌区：收起时只显示 Logo */}
      <div
        style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: collapsed ? 'center' : 'flex-start',
          gap: '10px',
          padding: collapsed ? '14px 0' : '14px 16px',
        }}
      >
        <img src="/icons/32x32.png" alt="NanoStat" style={{ width: '24px', height: '24px', flexShrink: 0 }} />
        {/* 收起时不渲染文本节点：若保留 0 宽 span，flex gap 仍会占据间隙把 Logo 推离中心 */}
        {!collapsed && (
          <span
            style={{
              fontSize: '14px',
              fontWeight: 600,
              color: 'var(--color-primary)',
              overflow: 'hidden',
              whiteSpace: 'nowrap',
            }}
          >
            NanoStat
          </span>
        )}
      </div>
      {/* 品牌区与导航的分隔线（随收起状态内缩） */}
      <div style={{ height: '1px', backgroundColor: 'var(--color-border)', margin: collapsed ? '0 10px' : '0 14px' }} />

      {/* 导航菜单（点击菜单项不触发展开逻辑） */}
      <nav style={{ flex: 1, padding: '12px 10px' }}>
        <ul style={{ display: 'flex', flexDirection: 'column', gap: '6px' }}>
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeItem === item.id;

            return (
              <li key={item.id}>
                <button
                  onClick={(e) => {
                    e.stopPropagation();
                    onNavigate(item.id);
                  }}
                  title={collapsed ? navLabels[item.id] : undefined}
                  className={isActive ? 'nav-item active' : 'nav-item'}
                  style={{
                    justifyContent: collapsed ? 'center' : 'flex-start',
                    padding: collapsed ? '10px' : '10px 12px',
                    // 收起时：紧凑方形按钮居中显示（整宽方块在窄栏里看起来偏歪）
                    width: collapsed ? '40px' : '100%',
                    margin: collapsed ? '0 auto' : undefined,
                    borderRadius: collapsed ? '12px' : '10px',
                  }}
                >
                  <Icon style={{ width: '18px', height: '18px', flexShrink: 0 }} />
                  {/* 同上：收起时不渲染文本，保证图标在按钮内绝对居中 */}
                  {!collapsed && (
                    <span
                      style={{
                        overflow: 'hidden',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {navLabels[item.id]}
                    </span>
                  )}
                </button>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* 退出应用：单击弹确认弹窗，二次确认在弹窗内完成 */}
      <div style={{ padding: '10px 12px 12px', borderTop: '1px solid var(--color-border)' }}>
        <button
          onClick={(e) => {
            e.stopPropagation();
            setExitConfirmOpen(true);
          }}
          className="nav-exit"
          style={
            collapsed
              ? { width: '32px', height: '32px', margin: '0 auto', borderRadius: '999px', padding: 0 }
              : undefined
          }
          title={t('sidebar.exit')}
        >
          <Power style={{ width: '15px', height: '15px', flexShrink: 0 }} />
          {!collapsed && <span>{t('sidebar.exit')}</span>}
        </button>
      </div>

    </aside>

    {/* 退出确认弹窗移出 aside：Radix Portal 的事件会沿 React 组件树冒泡，
        放在 aside 内会让弹窗内的点击（取消/遮罩）触发"折叠时点击展开" */}
    <ExitConfirmDialog open={exitConfirmOpen} onOpenChange={setExitConfirmOpen} />
    </>
  );
}

export type { NavItem };
