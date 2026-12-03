/**
 * NanoStat 主应用组件
 * 硬件监控应用的根组件，管理整体布局和路由
 */

import { useState } from 'react';
import { TitleBar } from './components/TitleBar';
import { Sidebar, type NavItem } from './components/Sidebar';
import { SettingsDialog } from './components/SettingsDialog';
import { UpdateButton } from './components/UpdateButton';
import { HomePage } from './pages/HomePage';
import { MonitorPage } from './pages/MonitorPage';
import { AboutPage } from './pages/AboutPage';
import { useMonitorSettings } from './hooks/useMonitorSettings';
import { ThemeProvider } from './hooks/useTheme';
import { useT } from './i18n';
import './styles/globals.css';

function App() {
  // 当前激活的导航项
  const [activeNav, setActiveNav] = useState<NavItem>('hardware');
  // 设置弹窗状态
  const [settingsOpen, setSettingsOpen] = useState(false);
  // 侧边栏收缩状态（桌面工具形态：默认窄 icon rail，需要时展开）
  const [sidebarCollapsed, setSidebarCollapsed] = useState(true);
  // 监控设置
  const { settings, saveSettings } = useMonitorSettings();
  // 标题栏标题跟随界面语言
  const t = useT();
  const pageTitles: Record<NavItem, string> = {
    hardware: t('nav.hardware'),
    monitor: t('nav.monitor'),
    about: t('nav.about'),
  };

  // 根据导航项渲染对应页面
  const renderPage = () => {
    switch (activeNav) {
      case 'hardware':
        return <HomePage />;
      case 'monitor':
        return <MonitorPage />;
      case 'about':
        return <AboutPage />;
      default:
        return <HomePage />;
    }
  };

  return (
    <ThemeProvider>
    {/* 根容器：半透明着色层 + 自身模糊，透出亚克力模糊后的桌面；
        app-glow 彩色光晕叠在着色层上，为玻璃卡片提供可折射的背景 */}
    <div className="h-screen flex flex-col relative app-tint">
      <div className="app-glow" />
      {/* 自定义标题栏；
          标题栏左侧按钮与侧栏共用同一个折叠状态 */}
      <TitleBar
        title={pageTitles[activeNav]}
        onOpenSettings={() => setSettingsOpen(true)}
        sidebarCollapsed={sidebarCollapsed}
        onToggleSidebar={() => setSidebarCollapsed(!sidebarCollapsed)}
      />

      {/* 主内容区域 */}
      <div className="flex-1 flex overflow-hidden">
        {/* 侧边栏 */}
        <Sidebar 
          activeItem={activeNav} 
          onNavigate={setActiveNav} 
          collapsed={sidebarCollapsed}
          onToggleCollapse={() => setSidebarCollapsed(!sidebarCollapsed)}
        />

        {/* 页面内容（背景已由根容器的着色层与光晕负责） */}
        <main className="flex-1 flex flex-col overflow-hidden">
          {renderPage()}
        </main>
      </div>

      {/* 设置弹窗 */}
      <SettingsDialog
        open={settingsOpen}
        onOpenChange={setSettingsOpen}
        settings={settings}
        onSave={saveSettings}
      />

      {/* 静默更新检查：手动检查入口在「关于」页，此处仅负责启动后自动检查（有更新才弹窗） */}
      <UpdateButton variant="silent" autoCheck />
    </div>
    </ThemeProvider>
  );
}

export default App;
