/**
 * 桌面悬浮球入口
 * 独立的轻量级窗口：液态内存球，点击释放
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { FloatBall } from './components/FloatBall';
import { initI18n } from './i18n';
import './styles/floatball.css';

// 语言要先于渲染初始化：<html lang> 决定字体栈，也决定 Canvas 里的文案
initI18n();

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <FloatBall />
  </React.StrictMode>,
);
