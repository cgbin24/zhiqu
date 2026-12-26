import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import { initTheme } from './store/theme';
import { bootstrapAdminAuth } from './lib/admin-auth';
import './index.css';

initTheme();

function mount() {
  ReactDOM.createRoot(document.getElementById('root')!).render(
    <React.StrictMode>
      <App />
    </React.StrictMode>,
  );

  // 应用完成首次绘制后再移除启动加载器（双 rAF 确保真实内容已上屏）
  requestAnimationFrame(() =>
    requestAnimationFrame(() => document.getElementById('boot-loader')?.remove()),
  );
}

// 管理员设备：首屏渲染前先静默校验本机保存的管理密钥（≤4s 超时），
// 让"管理员豁免"的关卡解锁判定在首次渲染时即为最终态（深链直达锁定关卡不会先闪锁定页再放行）。
// 普通用户没有保存密钥 → 立即挂载，零开销。
void bootstrapAdminAuth().then(mount, mount);

// PWA：生产环境注册 Service Worker（离线可刷已加载页面 + 可安装到桌面）
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => {
      /* 注册失败不影响使用 */
    });
  });
}
