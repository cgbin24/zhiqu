import { Component, type ErrorInfo, type ReactNode } from 'react';

/**
 * 全局错误边界 —— 兜住渲染期未捕获异常，避免整站白屏。
 *
 * 设计：仅包裹路由树；捕获后展示友好恢复界面（刷新 / 返回首页），
 * 开发环境同时输出堆栈便于定位。错误详情默认折叠（避免吓到学习者）。
 */

interface Props {
  children: ReactNode;
}

interface State {
  error: Error | null;
}

export class ErrorBoundary extends Component<Props, State> {
  state: State = { error: null };

  static getDerivedStateFromError(error: Error): State {
    return { error };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    // 留下诊断信息（生产环境可供用户反馈截图）
    console.error('[ErrorBoundary]', error, info.componentStack);
  }

  render() {
    const { error } = this.state;
    if (!error) return this.props.children;
    return (
      <div className="mx-auto flex min-h-[60vh] max-w-xl flex-col items-center justify-center gap-4 p-6 text-center">
        <span className="text-5xl">🛠️</span>
        <h1 className="text-lg font-bold text-slate-100">页面出了点小问题</h1>
        <p className="text-sm leading-relaxed text-slate-400">
          刚才的渲染发生了异常。通常刷新即可恢复；如果反复出现，试试清除浏览器缓存或回到首页。
        </p>
        <div className="flex gap-2">
          <button
            onClick={() => window.location.reload()}
            className="rounded-xl bg-quest-500/15 px-4 py-2 text-sm font-semibold text-quest-300 transition-colors hover:bg-quest-500/25"
          >
            刷新页面
          </button>
          <button
            onClick={() => { window.location.hash = '#/'; this.setState({ error: null }); }}
            className="rounded-xl border border-night-600 px-4 py-2 text-sm font-semibold text-slate-300 transition-colors hover:bg-night-800"
          >
            返回首页
          </button>
        </div>
        <details className="mt-2 max-w-full text-left">
          <summary className="cursor-pointer text-[11px] text-slate-600">技术详情（反馈问题时请附上）</summary>
          <pre className="mt-2 max-h-40 overflow-auto rounded-lg bg-night-950 p-3 text-[10px] leading-relaxed text-slate-500">
            {error.message}
            {'\n'}
            {error.stack?.slice(0, 2000)}
          </pre>
        </details>
      </div>
    );
  }
}
