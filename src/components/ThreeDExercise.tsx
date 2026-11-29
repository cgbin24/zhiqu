import { useMemo, useState } from 'react';
import { MonitorPlay } from 'lucide-react';
import { ThreePreview } from './ThreePreview';
import type { EngAnswers } from '@/data/english/types';
import { THREE3D_DEMO_MAP } from '@/data/three3d/demos';
import type { ThreeDItem, ThreeDRuntime } from '@/data/three3d/types';
import { gradeEngItem } from '@/judge/english-sim';

/**
 * 3D 课程交互引擎 —— 渲染 ThreeDRuntime 中的练习条目并收集答案。
 *
 * 条件类型：demo（沙箱演示 + 理解题）/ choice / match / cloze / text。
 * 判分复用 gradeEngItem（choice/keywords/text/match/multi 完全通用）。
 * 每题「校对」即时反馈但不计入成绩；「提交评测」按判题规格逐条计分。
 */

const KIND_BADGE: Record<string, string> = {
  demo: '演示', choice: '选择', match: '配对', cloze: '填空', text: '简答',
};

function ItemShell({ item, children }: { item: ThreeDItem; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-night-700 bg-night-900/70 p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-md bg-sky-500/15 px-2 py-0.5 text-[10px] font-bold text-sky-300">{KIND_BADGE[item.kind] ?? item.kind}</span>
        <span className="text-xs text-slate-400">{item.title}</span>
      </div>
      {children}
    </div>
  );
}

function CheckBtn({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className="rounded-lg border border-night-600 bg-night-850 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition-colors hover:border-sky-500/50 hover:text-sky-300 disabled:opacity-40"
    >
      校对
    </button>
  );
}

function Feedback({ ok, note }: { ok: boolean; note: string }) {
  return (
    <span className={`text-xs ${ok ? 'text-emerald-400' : 'text-amber-400'}`}>
      {ok ? '✓ ' : '✗ '}{note}
    </span>
  );
}

/* ---------------- 逐类型渲染 ---------------- */

function DemoItem({ item, value, onChange }: { item: Extract<ThreeDItem, { kind: 'demo' }>; value: string; onChange: (v: string) => void }) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  const demoHtml = THREE3D_DEMO_MAP[item.demoId]?.html ?? '';
  return (
    <ItemShell item={item}>
      <div className="mb-3 flex items-center gap-2 text-[11px] font-semibold text-sky-300">
        <MonitorPlay size={13} />
        实时 3D 沙箱演示 —— 观察效果，回答下方理解题
      </div>
      <ThreePreview html={demoHtml} height="380px" />
      {item.question && (
        <>
          <div className="mb-2 mt-3 text-sm text-slate-200">{item.question.q}</div>
          <div className="space-y-2">
            {item.question.options.map((opt, i) => (
              <button
                key={i}
                onClick={() => { onChange(String(i)); setChecked(null); }}
                className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
                  value === String(i)
                    ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                    : 'border-night-700 bg-night-900/60 text-slate-300 hover:border-night-600'
                }`}
              >
                <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${value === String(i) ? 'bg-sky-500 text-white' : 'bg-night-700 text-slate-400'}`}>
                  {'ABCD'[i] ?? i + 1}
                </span>
                {opt}
              </button>
            ))}
          </div>
          <div className="mt-2 flex items-center gap-3">
            <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
            {checked !== null && <Feedback ok={checked} note={g.note} />}
          </div>
        </>
      )}
    </ItemShell>
  );
}

function ChoiceItem({ item, value, onChange }: { item: Extract<ThreeDItem, { kind: 'choice' }>; value: string; onChange: (v: string) => void }) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 text-sm text-slate-200">{item.q}</div>
      <div className="space-y-2">
        {item.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => { onChange(String(i)); setChecked(null); }}
            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
              value === String(i)
                ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                : 'border-night-700 bg-night-900/60 text-slate-300 hover:border-night-600'
            }`}
          >
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${value === String(i) ? 'bg-sky-500 text-white' : 'bg-night-700 text-slate-400'}`}>
              {'ABCD'[i] ?? i + 1}
            </span>
            {opt}
          </button>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

function MatchItem({ item, value, onChange }: { item: Extract<ThreeDItem, { kind: 'match' }>; value: string; onChange: (v: string) => void }) {
  const pairs = item.pairs;
  const shuffledZh = useMemo(() => {
    const arr = pairs.map((p, i) => ({ zh: p[1], key: i }));
    return [...arr].sort((a, b) => ((a.key * 7 + 3) % 11) - ((b.key * 7 + 3) % 11));
  }, [pairs]);
  const [selEn, setSelEn] = useState<string | null>(null);
  const userPairs: [string, string][] = useMemo(() => {
    try {
      const parsed = JSON.parse(value || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }, [value]);
  const commit = (en: string, zh: string) => {
    const next = [...userPairs.filter(([e]) => e !== en), [en, zh] as [string, string]];
    onChange(JSON.stringify(next));
    setSelEn(null);
  };
  const pairedZh = (en: string) => userPairs.find(([e]) => e === en)?.[1];
  const isWrong = (en: string) => {
    const z = pairedZh(en);
    return z !== undefined && pairs.find((p) => p[0] === en)?.[1] !== z;
  };
  return (
    <ItemShell item={item}>
      <div className="mb-3 text-xs text-slate-500">先点左侧概念，再点右侧释义完成配对</div>
      <div className="grid grid-cols-2 gap-3">
        <div className="space-y-2">
          {pairs.map(([en]) => {
            const paired = pairedZh(en);
            const wrong = isWrong(en);
            return (
              <button
                key={en}
                onClick={() => setSelEn(en)}
                className={`flex w-full items-center justify-between rounded-xl border px-3 py-2 text-sm transition-colors ${
                  wrong ? 'border-rose-500/60 bg-rose-500/10 text-rose-300'
                    : paired ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-200'
                      : selEn === en ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                        : 'border-night-700 bg-night-900/60 text-slate-200 hover:border-night-600'
                }`}
              >
                <span className="min-w-0 truncate">{en}</span>
                {paired && <span className="ml-2 shrink-0 text-xs text-slate-400">{paired}</span>}
              </button>
            );
          })}
        </div>
        <div className="space-y-2">
          {shuffledZh.map(({ zh, key }) => {
            const isTaken = userPairs.some(([e, z]) => z === zh && pairs.find((p) => p[0] === e)?.[1] === zh);
            return (
              <button
                key={key}
                onClick={() => { if (selEn) commit(selEn, zh); }}
                className={`w-full rounded-xl border px-3 py-2 text-sm transition-colors ${
                  isTaken ? 'border-emerald-500/30 bg-emerald-500/5 text-slate-400'
                    : selEn ? 'border-sky-500/40 bg-night-900 text-slate-200 hover:bg-sky-500/10'
                      : 'border-night-700 bg-night-900/60 text-slate-300'
                }`}
              >
                {zh}
              </button>
            );
          })}
        </div>
      </div>
      <div className="mt-3 flex items-center gap-3">
        <button
          onClick={() => onChange('[]')}
          className="rounded-lg border border-night-600 px-2.5 py-1 text-[11px] text-slate-400 hover:text-slate-200"
        >
          重置配对
        </button>
        <span className="text-[11px] text-slate-500">已配 {userPairs.length}/{pairs.length}</span>
      </div>
    </ItemShell>
  );
}

function ClozeItem({ item, value, onChange }: { item: Extract<ThreeDItem, { kind: 'cloze' }>; value: string; onChange: (v: string) => void }) {
  const answers: string[] = useMemo(() => {
    try {
      const parsed = JSON.parse(value || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }, [value]);
  const setBlank = (i: number, v: string) => {
    const next = [...answers];
    next[i] = v;
    onChange(JSON.stringify(next));
  };
  const [checked, setChecked] = useState<null | boolean>(null);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  const parts = item.passage.split(/(__\d+__)/g);
  return (
    <ItemShell item={item}>
      <div className="mb-3 rounded-xl bg-night-950/60 p-3 text-sm leading-loose text-slate-200">
        {parts.map((part, i) => {
          const m = part.match(/^__(\d+)__$/);
          if (!m) return <span key={i}>{part}</span>;
          const bi = parseInt(m[1]) - 1;
          return (
            <input
              key={i}
              value={answers[bi] ?? ''}
              onChange={(e) => setBlank(bi, e.target.value)}
              placeholder={`${bi + 1}. ${item.blanks[bi]?.zh ?? ''}`}
              spellCheck={false}
              className="mx-1 inline-block w-32 rounded-lg border border-night-600 bg-night-900 px-2 py-0.5 text-center font-mono text-xs text-sky-200 outline-none focus:border-sky-500/60"
            />
          );
        })}
      </div>
      {item.questions.map((q, i) => (
        <div key={i} className="mb-3 rounded-xl bg-night-900/60 p-3">
          <div className="mb-2 text-sm text-slate-200">{i + 1}. {q.q}</div>
          <div className="space-y-1.5">
            {q.options.map((opt, oi) => (
              <button
                key={oi}
                onClick={() => setBlank(item.blanks.length + i, String(oi))}
                className={`block w-full rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                  answers[item.blanks.length + i] === String(oi)
                    ? 'border-sky-500/70 bg-sky-500/15 text-sky-200'
                    : 'border-night-700 text-slate-300 hover:border-night-600'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

function TextItem({ item, value, onChange }: { item: Extract<ThreeDItem, { kind: 'text' }>; value: string; onChange: (v: string) => void }) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 text-sm text-slate-200">{item.q}</div>
      <textarea
        value={value}
        onChange={(e) => { onChange(e.target.value); setChecked(null); }}
        rows={2}
        spellCheck={false}
        placeholder="写下你的答案…（关键词覆盖判分）"
        className="w-full resize-y rounded-xl border border-night-700 bg-night-950 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-sky-500/60"
      />
      <div className="mt-2 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

/* ---------------- 主组件 ---------------- */

export function ThreeDExercise({
  runtime,
  answers,
  onAnswers,
}: {
  runtime: string;
  answers: EngAnswers;
  onAnswers: (next: EngAnswers) => void;
}) {
  const items: ThreeDItem[] = useMemo(() => {
    try {
      const cfg: ThreeDRuntime = JSON.parse(runtime || '{}');
      return Array.isArray(cfg?.items) ? cfg.items : [];
    } catch { return []; }
  }, [runtime]);

  const renderItem = (item: ThreeDItem) => {
    const value = answers[item.id] ?? '';
    const onChange = (v: string) => onAnswers({ ...answers, [item.id]: v });
    switch (item.kind) {
      case 'demo': return <DemoItem item={item} value={value} onChange={onChange} />;
      case 'choice': return <ChoiceItem item={item} value={value} onChange={onChange} />;
      case 'match': return <MatchItem item={item} value={value} onChange={onChange} />;
      case 'cloze': return <ClozeItem item={item} value={value} onChange={onChange} />;
      case 'text': return <TextItem item={item} value={value} onChange={onChange} />;
      default: return null;
    }
  };

  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <div key={item.id} className="relative pl-10">
          <div className="absolute left-0 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-sky-500/20 text-sm font-bold text-sky-300">
            {i + 1}
          </div>
          {renderItem(item)}
        </div>
      ))}
      {items.length === 0 && (
        <div className="rounded-xl border border-night-700 bg-night-900/60 p-6 text-center text-sm text-slate-500">
          本关暂无练习数据
        </div>
      )}
    </div>
  );
}
