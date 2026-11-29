import { useEffect, useRef, useState } from 'react';

/**
 * 3D 沙箱预览 —— 把完整 HTML 写入 blob URL 交给 iframe 渲染。
 *
 * - blob URL 继承父页面同源 → 沙箱内 import '/vendor/three.module.js' 同源可用
 * - sandbox="allow-scripts allow-same-origin"：module import 必需同源（内容为本站自托管/用户练习代码）
 * - 代码编辑防抖 900ms 自动刷新；refreshKey 变化立即重建（手动刷新/载入案例）
 */
export function ThreePreview({
  html,
  className,
  refreshKey = 0,
  height,
}: {
  html: string;
  className?: string;
  refreshKey?: number;
  height?: string;
}) {
  const [blobUrl, setBlobUrl] = useState<string | null>(null);
  const htmlRef = useRef(html);
  htmlRef.current = html;

  // 手动刷新（refreshKey 变化）：立即生效
  useEffect(() => {
    if (refreshKey > 0) setDebounced(htmlRef.current);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [refreshKey]);

  // 编辑防抖自动刷新
  const [debounced, setDebounced] = useState(html);
  useEffect(() => {
    const t = setTimeout(() => setDebounced(html), 900);
    return () => clearTimeout(t);
  }, [html]);

  // 生成/释放 blob URL
  useEffect(() => {
    // blob 页面的模块解析 base 是 blob 自身，/vendor/... 相对路径无法定位 ——
    // 注入前把自托管路径重写为完整绝对 URL（import 语句与 importmap 一并覆盖）
    const origin = window.location.origin;
    const resolved = debounced.replace(/(['"])(\/vendor\/)/g, `$1${origin}$2`);
    const blob = new Blob([resolved], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    setBlobUrl(url);
    return () => URL.revokeObjectURL(url);
  }, [debounced]);

  return (
    <div className={`overflow-hidden rounded-xl border border-night-700 bg-night-950 ${className ?? ''}`} style={height ? { height } : undefined}>
      {blobUrl && (
        <iframe
          src={blobUrl}
          title="3D 沙箱预览"
          sandbox="allow-scripts allow-same-origin"
          className="h-full min-h-[320px] w-full border-0"
        />
      )}
    </div>
  );
}
