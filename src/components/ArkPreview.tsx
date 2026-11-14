import { useCallback, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { RotateCcw, Smartphone } from 'lucide-react';
import { ArkSession, type RNode } from '@/judge/arkts-sim';

/**
 * ArkUI 预览模拟器 —— 把关卡代码的 build() 渲染树画成真实可交互的手机界面。
 *
 * 数据流：编辑器代码 → ArkSession（解析 + 构建 + 入口页）→ 渲染树 → DOM 镜像；
 * 预览里的点击/输入直接驱动会话（tap/input → 状态变更 → 重渲染），所见即所得。
 * renderCounts 与判题共用同一语义 —— 调优关卡里能实时看到"谁重建了、谁保持沉默"。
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

interface ArkPreviewProps {
  source: string;
  runtime?: string;
}

export function ArkPreview({ source, runtime }: ArkPreviewProps) {
  const sessionRef = useRef<ArkSession | null>(null);
  const [, setTick] = useState(0);
  const [error, setError] = useState<string | null>(null);
  const [showDump, setShowDump] = useState(false);
  const [showLogs, setShowLogs] = useState(false);

  const build = useCallback(() => {
    sessionRef.current = new ArkSession(source, runtime ?? '{}');
    setError(sessionRef.current.ok ? null : (sessionRef.current.error ?? '构建失败'));
    setTick((t) => t + 1);
  }, [source, runtime]);

  // 代码变更 600ms 防抖自动重建（预览随编辑实时演进）
  useEffect(() => {
    const t = setTimeout(build, 600);
    return () => clearTimeout(t);
  }, [build]);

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
      if (isButton && !st.background) {
        st.background = '#0a59f7';
        st.color = '#ffffff';
        st.borderRadius = st.borderRadius ?? 10;
        st.padding = st.padding ?? '8px 16px';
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
      const placeholder = (n.props ?? {}).placeholder;
      if (isBool) {
        return (
          <label key={`in-${idx}`} style={{ ...st, display: 'flex', alignItems: 'center', gap: 6, cursor: 'pointer' }}>
            <input
              type={n.type === 'Radio' ? 'radio' : 'checkbox'}
              onChange={(e) => interact((s) => s.input(e.target.checked, idx))}
              className="w-4 h-4 accent-[#0a59f7]"
            />
            {text && <span style={{ fontSize: 13 }}>{text}</span>}
          </label>
        );
      }
      return (
        <input
          key={`in-${idx}`}
          value={text}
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

  const previewTree = tree ? renderNode(tree, { v: 0 }, { v: 0 }) : null;

  return (
    <div className="rounded-xl border border-night-700 bg-night-900/80 overflow-hidden">
      <div className="flex flex-wrap items-center gap-2 px-3 py-2 border-b border-night-700 bg-night-850">
        <span className="flex items-center gap-1.5 text-[11px] font-bold text-slate-300">
          <Smartphone size={13} className="text-[#60a5fa]" /> ArkUI 预览模拟器
        </span>
        <span className="hidden text-[10px] text-slate-500 sm:inline">点击/输入实时驱动状态 —— 与判题共用同一引擎</span>
        <div className="flex-1" />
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
      </div>

      <div className="flex flex-col lg:flex-row">
        <div className="flex justify-center bg-gradient-to-b from-night-950 to-night-900 p-4 lg:w-[420px] lg:shrink-0">
          <div className="w-full max-w-[360px] rounded-[1.6rem] border-[6px] border-night-600 bg-[#020617] overflow-hidden shadow-[0_0_30px_rgba(10,89,247,0.15)]">
            <div className="flex items-center justify-between px-4 py-1 bg-night-950 text-[9px] text-slate-500">
              <span>HarmonyOS</span>
              <span className="font-mono">ARK PREVIEW</span>
            </div>
            <div className="h-[400px] overflow-y-auto p-3 text-[13px] leading-relaxed" style={{ color: '#e2e8f0' }}>
              {error ? (
                <div className="rounded-lg border border-red-500/40 bg-red-500/10 p-3 text-[11px] leading-relaxed text-red-300">
                  ⚠ 构建失败：{error}
                </div>
              ) : (
                previewTree ?? <div className="text-xs italic text-slate-600">构建中…</div>
              )}
            </div>
          </div>
        </div>

        <div className="flex-1 border-t border-night-700 p-3 bg-night-900/60 lg:border-t-0 lg:border-l">
          <div className="mb-2 text-[10px] font-bold uppercase tracking-widest text-slate-500">⚙ renderCounts（与判题同语义）</div>
          {counts.length > 0 ? (
            <div className="flex flex-wrap gap-1.5">
              {counts.map(([k, v]) => (
                <span key={k} className="rounded-md border border-night-600 bg-night-850 px-2 py-0.5 font-mono text-[10px] text-slate-300">
                  {k} <span className="font-bold text-sky-300">×{v}</span>
                </span>
              ))}
            </div>
          ) : (
            <div className="text-[10px] italic text-slate-600">暂无渲染记录</div>
          )}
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
        </div>
      </div>
    </div>
  );
}
