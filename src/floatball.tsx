/**
 * 桌面悬浮球入口
 * 独立的轻量级窗口：液态内存球，点击释放
 */

import React from 'react';
import ReactDOM from 'react-dom/client';
import { FloatBall } from './components/FloatBall';
import './styles/floatball.css';

ReactDOM.createRoot(document.getElementById('root') as HTMLElement).render(
  <React.StrictMode>
    <FloatBall />
  </React.StrictMode>,
);
