/**
 * 游戏内监控悬浮窗口入口
 * 独立的轻量级监控面板
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { OverlayPanel } from './components/OverlayPanel';
import { initI18n } from './i18n';
import './styles/overlay.css';

// 语言要先于渲染初始化：指标标签与字体栈都依赖它
initI18n();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <OverlayPanel />
  </React.StrictMode>,
);
