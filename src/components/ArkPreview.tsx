import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { RotateCcw, Smartphone, X } from 'lucide-react';
import { ArkSession, type RNode } from '@/judge/arkts-sim';

/**
 * ArkUI 预览模拟器 —— 鸿蒙真机外观 + 悬浮窗模式。
 *
 * 停靠模式：嵌在关卡页编辑器下方；点击独立启动按钮（📱）分离为悬浮窗
 * （从停靠位置"起飞"的位移动画），拖拽标题栏可在页面内自由移动，
 * ✕ 关闭时按原路径"归位"回停靠（带恢复动画）——同一模拟器的两种形态互斥存在。
 * 数据流：编辑器代码 → ArkSession（解析 + 构建 + 入口页）→ 渲染树 → DOM 镜像；
 * 预览里的点击/输入直接驱动会话状态管线，renderCounts 与判题共用同一语义。
 */

/** 属性链 / 构造参数 → CSS */
function nodeStyle(n: RNode): CSSProperties {
  const p = (n.props ?? {}) as Record<string, unknown>;
  const a: Record<string, unknown> = Object.fromEntries(n.attrs.map(([k, v]) => [k, v]));
  const get = (k: string): unknown => (a[k] !== undefined ? a[k] : p[k]);
  const st: CSSProperties = {};
  const num = (v: unknown): number | string | undefined => (typeof v === 'number' ? `${v}px` : typeof v === 'string' ? v : undefined);

  if (n.type === 'Column') { st.display = 'flex'; st.flexDirection = 'column'; }
  if (n.type === 'Row') { st.display = 'flex'; st.flexDirection = 'row'; }
  if (n.type === 'Stack') { st.display = 'grid'; st.placeItems = 'center'; }
  if (n.type === 'Blank') { st.flex = 1; }

  const space = get('space');
  if (typeof space === 'number') st.gap = `${space}px`;

  const w = get('width');
  if (w !== undefined) st.width = num(w);
  const h = get('height');
  if (h !== undefined) st.height = num(h);
  const pad = get('padding');
  if (pad !== undefined) st.padding = num(pad);
  const m = get('margin');
  if (m !== undefined) st.margin = num(m);

  const bg = get('backgroundColor');
  if (bg !== undefined && bg !== 'transparent') st.background = String(bg);
  const br = get('borderRadius');
  if (br !== undefined) st.borderRadius = num(br);
  const bw = get('borderWidth');
  if (bw !== undefined) { st.borderStyle = 'solid'; st.borderWidth = typeof bw === 'number' ? `${bw}px` : String(bw); const bc = get('borderColor'); if (bc !== undefined) st.borderColor = String(bc); }

  const fs = get('fontSize');
  if (fs !== undefined) st.fontSize = num(fs);
  const fw = get('fontWeight');
  if (fw !== undefined) st.fontWeight = typeof fw === 'string' ? ({ lighter: 300, normal: 400, bold: 700, bolder: 800 } as Record<string, number>)[fw] ?? 400 : (fw as number);
  const fc = get('fontColor') ?? get('color');
  if (fc !== undefined) st.color = String(fc);
  const ta = get('textAlign');
  if (ta !== undefined) st.textAlign = String(ta) as CSSProperties['textAlign'];

  const ai = get('alignItems');
  if (ai !== undefined) st.alignItems = String(ai) as CSSProperties['alignItems'];
  const jc = get('justifyContent');
  if (jc !== undefined) st.justifyContent = String(jc) as CSSProperties['justifyContent'];

  const op = get('opacity');
  if (typeof op === 'number') st.opacity = op;

  return st;
}

function nodeText(n: RNode): string {
  const v = (n.props ?? {}).value;
  if (typeof v === 'string' || typeof v === 'number') return String(v);
  return n.children.map((c) => nodeText(c)).filter(Boolean).join('');
}

/* ======================= 鸿蒙真机外观 ======================= */

/** 实时时钟（状态栏显示，每 30s 刷新） */
function useClock(): string {
  const [t, setT] = useState('');
  useEffect(() => {
    const tick = () => {
      const d = new Date();
      setT(`${String(d.getHours()).padStart(2, '0')}:${String(d.getMinutes()).padStart(2, '0')}`);
    };
    tick();
    const timer = setInterval(tick, 15_000);
    return () => clearInterval(timer);
  }, []);
  return t;
}

/** 状态栏右侧：信号 / Wi-Fi / 电量（内联 SVG，鸿蒙风格） */
function StatusIcons() {
  return (
    <span className="flex items-center gap-1.5" aria-hidden="true">
      {/* 信号 */}
      <svg width="14" height="10" viewBox="0 0 14 10">
        <rect x="0" y="6" width="2.4" height="4" rx="0.6" fill="currentColor" />
        <rect x="3.6" y="4" width="2.4" height="6" rx="0.6" fill="currentColor" />
        <rect x="7.2" y="2" width="2.4" height="8" rx="0.6" fill="currentColor" />
        <rect x="10.8" y="0" width="2.4" height="10" rx="0.6" fill="currentColor" opacity="0.45" />
      </svg>
      {/* Wi-Fi */}
      <svg width="13" height="10" viewBox="0 0 13 10">
        <path d="M1 3.6 A8 8 0 0 1 12 3.6" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <path d="M3.2 5.8 A5 5 0 0 1 9.8 5.8" stroke="currentColor" strokeWidth="1.4" fill="none" strokeLinecap="round" />
        <circle cx="6.5" cy="8.4" r="1.3" fill="currentColor" />
      </svg>
      {/* 电量 */}
      <svg width="20" height="10" viewBox="0 0 20 10">
        <rect x="0.5" y="0.5" width="16" height="9" rx="2.4" stroke="currentColor" fill="none" />
        <rect x="2" y="2" width="11" height="6" rx="1.4" fill="currentColor" />
        <rect x="17.2" y="3" width="1.8" height="4" rx="0.8" fill="currentColor" />
      </svg>
    </span>
  );
}

/** 手机框架：鸿蒙真机外观（挖孔前摄 / 状态栏 / 侧键 / 底部品牌条） */
function PhoneFrame({ children, compact = false }: { children: ReactNode; compact?: boolean }) {
  const clock = useClock();
  const screenH = compact ? 'h-[420px]' : 'h-[430px]';
  return (
    <div className="relative inline-block">
      {/* 侧键（装饰） */}
      <div className="absolute -right-[3px] top-[110px] h-14 w-[3px] rounded-r bg-gradient-to-b from-slate-400 to-slate-600" aria-hidden="true" />
      <div className="absolute -left-[3px] top-[96px] h-9 w-[3px] rounded-l bg-gradient-to-b from-slate-400 to-slate-600" aria-hidden="true" />
      <div className="absolute -left-[3px] top-[140px] h-9 w-[3px] rounded-l bg-gradient-to-b from-slate-400 to-slate-600" aria-hidden="true" />
      {/* 机身 */}
      <div
        className={`relative ${compact ? 'w-[290px]' : 'w-[330px]'} rounded-[2.4rem] p-[10px]`}
        style={{
          background: 'linear-gradient(145deg,#3f4657,#181c27 40%,#2a3040 80%,#3f4657)',
          boxShadow: '0 18px 50px rgba(2,6,23,0.65), inset 0 1px 1px rgba(255,255,255,0.25), inset 0 -1px 1px rgba(0,0,0,0.5)',
        }}
      >
        {/* 屏幕 */}
        <div className={`relative ${screenH} overflow-hidden rounded-[1.9rem] bg-[#050a17]`}>
          {/* 挖孔前摄 */}
          <div className="absolute left-1/2 top-2 z-30 h-[14px] w-[14px] -translate-x-1/2 rounded-full border border-black/60 bg-black shadow-[inset_0_0_3px_rgba(80,120,255,0.5)]" aria-hidden="true">
            <div className="absolute left-1/2 top-1/2 h-[5px] w-[5px] -translate-x-1/2 -translate-y-1/2 rounded-full bg-[#101828]" />
          </div>
          {/* 状态栏 */}
          <div className="relative z-20 flex items-center justify-between bg-transparent px-5 pt-[9px] text-[10px] font-semibold text-slate-200">
            <span className="font-mono">{clock}</span>
            <StatusIcons />
          </div>
          {/* 应用内容（bottom 预留底部品牌水印高度并留出呼吸空隙，列表滚动到底时不再被水印文字遮挡） */}
          <div className={`absolute inset-x-0 bottom-7 top-[30px] overflow-y-auto p-3 text-[13px] leading-relaxed`} style={{ color: '#e2e8f0' }}>
            {children}
          </div>
          {/* HarmonyOS 品牌水印 */}
          <div className="pointer-events-none absolute bottom-1.5 left-1/2 z-20 -translate-x-1/2 whitespace-nowrap text-[7px] font-bold tracking-[0.2em] text-slate-600">
            HarmonyOS · ARK PREVIEW
          </div>
        </div>
        {/* 底部品牌条（下巴） */}
        <div className="mt-1.5 text-center text-[7px] font-bold tracking-[0.3em] text-slate-500">
          HARMONYOS DEVICE
        </div>
      </div>
    </div>
  );
}

interface ArkPreviewProps {
  source: string;
  runtime?: string;
  /** 显示独立悬浮启动按钮（固定在视口右缘） */
  launcher?: boolean;
  /** 手动构建模式：不随代码自动重建，等 buildToken 变化（如点「运行」）才渲染。
   *  默认 false —— 关卡页保持"随编辑实时演进"；练习场传 true 满足"运行后才见效果"。 */
  autoBuild?: boolean;
  /** autoBuild=false 时的外部构建信号：值变化触发一次构建 */
  buildToken?: number;
}

export function ArkPreview({ source, runtime, launcher = false, autoBuild = true, buildToken }: ArkPreviewProps) {
  const sessionRef = useRef<ArkSession | null>(null);
  const [, setTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showDump, setShowDump] = useState(false);
  const [showLogs, setShowLogs] = useState(false);
  const [floating, setFloating] = useState(false);
  const [pos, setPos] = useState({ x: 0, y: 0 });
  const [posInit, setPosInit] = useState(false);
  /** 恢复中：✕ 触发后沿原路径飞回停靠位，动画完成再卸载悬浮窗 */
  const [restoring, setRestoring] = useState(false);
  const dragRef = useRef<{ sx: number; sy: number; ox: number; oy: number } | null>(null);
  const floatRef = useRef<HTMLDivElement>(null);
  /** 分离瞬间停靠手机框的快照（位移/缩放动画的起点与恢复终点） */
  const originRef = useRef<{ dx: number; dy: number; scale: number } | null>(null);
  const dockFrameRef = useRef<HTMLDivElement>(null);

  const build = useCallback(() => {
    sessionRef.current = new ArkSession(source, runtime ?? '{}');
    setError(sessionRef.current.ok ? null : (sessionRef.current.error ?? '构建失败'));
    setTick((t) => t + 1);
  }, [source, runtime]);

  // 代码变更 600ms 防抖自动重建（预览随编辑实时演进）；
  // 手动模式下跳过，改由 buildToken（练习场「运行」按钮）触发构建
  useEffect(() => {
    if (!autoBuild) return;
    const t = setTimeout(build, 600);
    return () => clearTimeout(t);
  }, [build, autoBuild]);

  useEffect(() => {
    if (autoBuild || buildToken === undefined || buildToken <= 0) return;
    build();
    // buildToken 是纯构建信号，无需进入依赖
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [buildToken]);

  // 悬浮窗拖拽
  const onDragStart = (e: React.PointerEvent) => {
    // 从交互元素（如关闭按钮）起始的按下不进入拖拽：否则 setPointerCapture 会把
    // 后续 pointerup/click 重定向到标题栏，按钮 onClick 永远收不到 → 悬浮窗关不掉
    if ((e.target as HTMLElement).closest('button')) return;
    const r = floatRef.current?.getBoundingClientRect();
    if (!r) return;
    dragRef.current = { sx: e.clientX, sy: e.clientY, ox: r.left, oy: r.top };
    (e.currentTarget as Element).setPointerCapture(e.pointerId);
  };
  const onDragMove = (e: React.PointerEvent) => {
    const d = dragRef.current;
    if (!d) return;
    const r = floatRef.current?.getBoundingClientRect();
    const w = r?.width ?? 320;
    const h = r?.height ?? 520;
    const nx = Math.max(8, Math.min(window.innerWidth - w - 8, d.ox + (e.clientX - d.sx)));
    const ny = Math.max(8, Math.min(window.innerHeight - h - 8, d.oy + (e.clientY - d.sy)));
    setPos({ x: nx, y: ny });
  };
  const onDragEnd = () => { dragRef.current = null; };

  /** 分离：记录停靠手机框快照 → 悬浮窗从该位置"起飞"到位（framer 弹簧动画） */
  const openFloating = () => {
    const w = 350;
    const h = 620;
    const final = posInit
      ? pos
      : { x: Math.max(8, window.innerWidth - w - 24), y: Math.max(8, Math.round((window.innerHeight - h) / 2)) };
    const r = dockFrameRef.current?.getBoundingClientRect();
    originRef.current = r
      ? { dx: r.left - final.x, dy: r.top - final.y, scale: Math.max(0.4, r.width / 350) }
      : null;
    setPos(final);
    setPosInit(true);
    setRestoring(false);
    setFloating(true);
  };

  /** 恢复：沿分离路径飞回停靠位，动画完成后卸载悬浮窗、停靠面板淡入 */
  const closeFloating = () => {
    if (originRef.current) {
      setRestoring(true);
    } else {
      setFloating(false);
    }
  };

  const session = sessionRef.current;
  const tree = session?.ok ? session.tree() : null;
  const counts = Object.entries(session?.getRenderCounts() ?? {});
  const logs = session?.getLogs() ?? [];

  const interact = (fn: (s: ArkSession) => void) => {
    if (!sessionRef.current) return;
    fn(sessionRef.current);
    setTick((t) => t + 1);
  };

  /** 渲染树 → DOM（tap/input 按树序号接线到会话） */
  const renderNode = (n: RNode, tapI: { v: number }, inI: { v: number }): ReactNode => {
    if (n.type === '__root__') {
      return n.children.map((c, i) => <span key={`r${i}`} style={{ display: 'contents' }}>{renderNode(c, tapI, inI)}</span>);
    }
    const st = nodeStyle(n);
    const kids = (): ReactNode[] => n.children.map((c, i) => <span key={`c${i}`} style={{ display: 'contents' }}>{renderNode(c, tapI, inI)}</span>);
    const text = nodeText(n);

    if (n.onTap) {
      const idx = tapI.v++;
      const isButton = n.type === 'Button';
      if (isButton) {
        // 自定义背景的按钮同样补默认内边距：否则设置背景色后按钮只剩文字宽度，
        // 在 Row 里被压成细条（计算器运算列的显示缺陷）
        if (!st.background) {
          st.background = '#0a59f7';
          st.color = '#ffffff';
        }
        st.borderRadius = st.borderRadius ?? 10;
        st.padding = st.padding ?? '8px 16px';
        st.flexShrink = 0;
      }
      const content = text ? <span>{text}</span> : kids();
      return (
        <div
          key={`tap-${idx}`}
          style={st}
          onClick={() => interact((s) => s.tap(idx))}
          className={isButton ? 'inline-flex items-center justify-center cursor-pointer select-none active:scale-95 transition-transform' : 'cursor-pointer'}
        >
          {content}
        </div>
      );
    }

    if (n.onInput) {
      const idx = inI.v++;
      const isBool = n.type === 'Checkbox' || n.type === 'Toggle' || n.type === 'Radio';
      const p = (n.props ?? {}) as Record<string, unknown>;
      const placeholder = p.placeholder;
      // TextInput 的显示值来自 text 参数（ArkTS 惯例 TextInput({ text: this.xxx })），
      // 兼容 value 写法；此前只读 value 导致预览里输入框永远显示为空
      const rawVal = p.text !== undefined ? p.text : p.value;
      const inputText = (typeof rawVal === 'string' || typeof rawVal === 'number') ? String(rawVal) : text;
      if (isBool) {
        return (
          <label key={`in-${idx}`} style={{ ...st, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type={n.type === 'Radio' ? 'radio' : 'checkbox'}
              onChange={(e) => interact((s) => s.input(e.target.checked, idx))}
              className="w-4 h-4 accent-[#0a59f7]"
            />
            {inputText && <span style={{ fontSize: 13 }}>{inputText}</span>}
          </label>
        );
      }
      return (
        <input
          key={`in-${idx}`}
          value={inputText}
          placeholder={typeof placeholder === 'string' ? placeholder : ''}
          onChange={(e) => interact((s) => s.input(e.target.value, idx))}
          style={{
            ...st,
            background: (st.background as string) ?? '#1e293b',
            border: '1px solid #334155',
            borderRadius: st.borderRadius ?? 8,
            padding: st.padding ?? '6px 10px',
            color: '#e2e8f0',
            outline: 'none',
            width: st.width ?? '100%',
          }}
        />
      );
    }

    switch (n.type) {
      case 'Progress': {
        const p = (n.props ?? {}) as Record<string, unknown>;
        const total = typeof p.total === 'number' ? p.total : 100;
        const val = typeof p.value === 'number' ? p.value : 0;
        const pct = Math.max(0, Math.min(100, (val / total) * 100));
        return (
          <div key={`pr-${inI.v}`} style={{ ...st, background: '#1e293b', borderRadius: 999, overflow: 'hidden', width: st.width ?? '100%', height: st.height ?? '8px' }}>
            <div style={{ width: `${pct}%`, height: '100%', background: 'linear-gradient(90deg,#0a59f7,#38bdf8)', borderRadius: 999 }} />
          </div>
        );
      }
      case 'Divider':
        return <hr key={`hr-${inI.v}`} style={{ border: 'none', borderTop: '1px solid #334155', width: '100%', ...st }} />;
      case 'Image':
        return (
          <div key={`img-${inI.v}`} style={{ ...st, background: (st.background as string) ?? '#1e293b', display: 'flex', alignItems: 'center', justifyContent: 'center', color: '#475569', fontSize: 20, borderRadius: st.borderRadius ?? 8, minWidth: 40, minHeight: 40 }}>
            🖼
          </div>
        );
      case 'Text':
      case 'Span':
      case 'Label':
        return (
          <div key={`t-${inI.v}`} style={{ ...st, whiteSpace: 'pre-wrap' }}>
            {text || kids()}
          </div>
        );
      default:
        return (
          <div key={`d-${inI.v}`} style={st}>
            {kids()}
          </div>
        );
    }
  };

  const screen = <>{error ? (
    <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-[11px] leading-relaxed text-red-300">
      ⚠ 构建失败：{error}
    </div>
  ) : (
    tree
      ? renderNode(tree, { v: 0 }, { v: 0 })
      : (
        <div className="grid h-full place-items-center px-4 text-center text-xs italic leading-relaxed text-slate-500">
          {autoBuild ? '构建中…' : '点击「运行」或「重新构建」查看运行效果'}
        </div>
      )
  )}</>;

  const countChips = counts.length > 0 ? (
    <div className="flex flex-wrap gap-1.5">
      {counts.map(([k, v]) => (
        <span key={k} className="rounded-md border border-night-600 bg-night-850 px-2 py-0.5 font-mono text-[10px] text-slate-300">
          {k} <span className="font-bold text-sky-300">×{v}</span>
        </span>
      ))}
    </div>
  ) : (
    <div className="text-[10px] italic text-slate-600">暂无渲染记录</div>
  );

  const toolButtons = (
    <>
      <button
        onClick={() => { setShowDump(!showDump); if (showDump) setShowLogs(false); }}
        className="rounded border border-night-600 px-2 py-0.5 text-[10px] text-slate-400 transition-colors hover:text-slate-200"
      >
        渲染树
      </button>
      <button
        onClick={() => { setShowLogs(!showLogs); if (showLogs) setShowDump(false); }}
        className="rounded border border-night-600 px-2 py-0.5 text-[10px] text-slate-400 transition-colors hover:text-slate-200"
      >
        日志{logs.length > 0 ? ` (${logs.length})` : ''}
      </button>
      <button
        onClick={build}
        className="flex items-center gap-1 rounded-md border border-[#0a59f7]/50 bg-[#0a59f7]/10 px-2 py-0.5 text-[10px] font-bold text-sky-300 transition-colors hover:bg-[#0a59f7]/20"
      >
        <RotateCcw size={11} /> 重新构建
      </button>
    </>
  );

  const sidePanel = (
    <>
      <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">⚙ renderCounts（与判题同语义）</div>
      {countChips}
      {showDump && (
        <div className="mt-3">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">当前渲染树（判题比对口径）</div>
          <pre className="max-h-52 overflow-auto rounded-lg bg-night-950 p-2 font-mono text-[10px] leading-relaxed text-slate-400">
            {session?.getDump() ?? ''}
          </pre>
        </div>
      )}
      {showLogs && (
        <div className="mt-3">
          <div className="mb-1 text-[10px] font-bold uppercase tracking-widest text-slate-500">日志（console / hilog / Toast）</div>
          <pre className="max-h-52 overflow-auto rounded-lg bg-night-950 p-2 font-mono text-[10px] leading-relaxed text-emerald-300/90">
            {logs.length > 0 ? logs.join('\n') : '（暂无日志）'}
          </pre>
        </div>
      )}
      <div className="mt-3 text-[10px] leading-relaxed text-slate-600">
        💡 编辑代码后点「重新构建」；预览中的交互走真实状态管线，renderCounts 与提交判题完全一致。
      </div>
    </>
  );

  return (
    <div className="relative">
      {/* ===== 悬浮窗模式（fixed，可拖拽；分离/恢复带位移动画） ===== */}
      {floating && (
        <motion.div
          ref={floatRef}
          className="fixed z-[90] rounded-2xl border border-[#0a59f7]/40 bg-night-900 shadow-[0_20px_60px_rgba(2,6,23,0.8)]"
          style={{ left: pos.x, top: pos.y, width: 350, transformOrigin: 'top left' }}
          initial={originRef.current
            ? { x: originRef.current.dx, y: originRef.current.dy, scale: originRef.current.scale, opacity: 0.5 }
            : { opacity: 0, scale: 0.9, y: 14 }}
          animate={restoring && originRef.current
            ? { x: originRef.current.dx, y: originRef.current.dy, scale: originRef.current.scale, opacity: 0.45 }
            : { x: 0, y: 0, scale: 1, opacity: 1 }}
          transition={{ type: 'spring', stiffness: 340, damping: 30 }}
          onAnimationComplete={() => { if (restoring) { setFloating(false); setRestoring(false); } }}
        >
          {/* 拖拽标题栏 */}
          <div
            onPointerDown={onDragStart}
            onPointerMove={onDragMove}
            onPointerUp={onDragEnd}
            className="flex cursor-grab touch-none items-center gap-2 rounded-t-2xl border-b border-night-700 bg-gradient-to-r from-[#0a1f4d] to-[#0c2a5c] px-3 py-2 active:cursor-grabbing"
          >
            <Smartphone size={13} className="text-[#60a5fa]" />
            <span className="text-[11px] font-bold text-slate-200">ArkUI 预览 · 悬浮窗</span>
            <span className="text-[9px] text-slate-500">拖拽移动</span>
            <div className="flex-1" />
            <button
              onClick={closeFloating}
              className="flex h-5 w-5 items-center justify-center rounded-full bg-night-700 text-slate-400 transition-colors hover:bg-red-500/30 hover:text-red-300"
              aria-label="关闭悬浮窗"
            >
              <X size={11} />
            </button>
          </div>
          <div className="flex justify-center bg-night-950 py-3">
            <PhoneFrame compact>{screen}</PhoneFrame>
          </div>
          <div className="border-t border-night-700 px-3 py-2">
            <div className="mb-1.5 flex flex-wrap items-center gap-1.5">
              {toolButtons}
              <div className="flex-1" />
              {countChips}
            </div>
            {(showDump || showLogs) && (
              <pre className={`max-h-32 overflow-auto rounded-lg bg-night-950 p-2 font-mono text-[10px] leading-relaxed ${showDump ? 'text-slate-400' : 'text-emerald-300/90'}`}>
                {showDump ? (session?.getDump() ?? '') : (logs.length > 0 ? logs.join('\n') : '（暂无日志）')}
              </pre>
            )}
          </div>
        </motion.div>
      )}

      {/* ===== 独立启动按钮（视口右缘固定） ===== */}
      {launcher && !floating && (
        <button
          onClick={openFloating}
          className="fixed right-4 top-1/2 z-[70] flex -translate-y-1/2 flex-col items-center gap-0.5 rounded-2xl border border-[#0a59f7]/50 bg-night-900/90 px-2.5 py-3 text-[10px] font-bold text-sky-300 shadow-[0_4px_20px_rgba(10,89,247,0.3)] backdrop-blur transition-all hover:scale-105 hover:border-[#0a59f7] hover:text-sky-200"
          title="打开悬浮窗预览（可拖拽到页面任意位置）"
        >
          <Smartphone size={18} />
          <span>悬浮</span>
          <span className="text-[8px] font-normal text-slate-500">预览</span>
        </button>
      )}

      {/* ===== 停靠面板 ===== */}
      {/* 悬浮模式下停靠面板整体隐藏：悬浮窗与停靠面板是同一个模拟器的两种交互形态，
          同时存在会造成"页面里还有一个模拟器"的异常（数据/交互双份）。
          悬浮窗右上角 ✕ 触发"归位"动画后恢复停靠（面板淡入）。 */}
      {!floating && (
        <motion.div
          initial={{ opacity: 0, y: 12, scale: 0.985 }}
          animate={{ opacity: 1, y: 0, scale: 1 }}
          transition={{ duration: 0.28, ease: 'easeOut' }}
          className="rounded-xl border border-night-700 bg-night-900/80 overflow-hidden"
        >
          <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-night-700 bg-night-850">
            <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
              <Smartphone size={13} className="text-[#60a5fa]" /> ArkUI 预览模拟器
            </span>
            <span className="hidden text-[10px] text-slate-500 sm:inline">点击/输入实时驱动状态 —— 与判题共用同一引擎</span>
            <div className="flex-1" />
            <button
              onClick={openFloating}
              className="rounded border border-[#0a59f7]/50 px-2 py-0.5 text-[10px] font-bold text-sky-300 transition-colors hover:bg-[#0a59f7]/10"
            >
              📱 悬浮窗
            </button>
            {toolButtons}
          </div>

          <div className="flex flex-col lg:flex-row">
            {/* 极窄视口（<362px）下手机壳固定宽度放不下：容器内横向滚动而非撑破布局；
                mx-auto 替代 justify-center，溢出时左侧内容仍可达 */}
            <div className="overflow-x-auto bg-gradient-to-b from-night-950 to-night-900 p-4 lg:w-[400px] lg:shrink-0">
              <div className="mx-auto w-fit">
                <div ref={dockFrameRef}>
                  <PhoneFrame>{screen}</PhoneFrame>
                </div>
              </div>
            </div>
            <div className="flex-1 border-t border-night-700 p-3 bg-night-900/60 lg:border-t-0 lg:border-l">
              {sidePanel}
            </div>
          </div>
        </motion.div>
      )}
    </div>
  );
}
