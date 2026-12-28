import { createContext, useContext, useMemo, useState, type KeyboardEvent, type ReactNode } from 'react';
import { Calculator, FlaskConical, Lightbulb } from 'lucide-react';
import type { EngAnswers } from '@/data/english/types';
import type { MathItem, MathRuntime } from '@/data/math/types';
import { stepLines } from '@/data/math/content.ts';
import { gradeEngItem } from '@/judge/english-sim';
import { MathLab } from './MathLab';
import { CAREER_LAB_META, CareerLab, isCareerLab } from './CareerLab';

/**
 * 练习引擎 —— 渲染 runtime 中的练习条目并收集答案（实用数学课、求职谈判课共用）。
 *
 * 条目类型：num（单空）/ multi（多空）/ choice / judge / lab（交互工具）。
 * - 每题「校对」只告诉对不对（即时反馈，不计入成绩）；「提交评测」才按判题规格逐条计分
 * - 「解析」展示答案与讲解 —— 会降低本关星级（由页面通过 onReveal 记一次提示）
 * - 答案存于 code(JSON)：{ [itemId]: 原始输入 }，多空题为字符串数组
 */

export type ExerciseTone = 'rose' | 'lime';

/** 主题色类名表（类名必须写成完整字面量，Tailwind 才能生成） */
type ToneClasses = Record<
  'badgeBg' | 'badgeText' | 'inputText' | 'focusBorder' | 'selected' | 'circle' | 'hoverBorder' | 'hoverText' | 'numBg' | 'numText' | 'accentText',
  string
>;

/** rose = 实用数学，lime = 求职谈判 */
const TONES: Record<ExerciseTone, ToneClasses> = {
  rose: {
    badgeBg: 'bg-rose-500/15', badgeText: 'text-rose-300', inputText: 'text-rose-100', focusBorder: 'focus:border-rose-500/70',
    selected: 'border-rose-500/70 bg-rose-500/15 text-rose-100', circle: 'bg-rose-500', hoverBorder: 'hover:border-rose-500/50',
    hoverText: 'hover:text-rose-300', numBg: 'bg-rose-500/20', numText: 'text-rose-300', accentText: 'text-rose-300',
  },
  lime: {
    badgeBg: 'bg-lime-500/15', badgeText: 'text-lime-300', inputText: 'text-lime-100', focusBorder: 'focus:border-lime-500/70',
    selected: 'border-lime-500/70 bg-lime-500/15 text-lime-100', circle: 'bg-lime-500', hoverBorder: 'hover:border-lime-500/50',
    hoverText: 'hover:text-lime-300', numBg: 'bg-lime-500/20', numText: 'text-lime-300', accentText: 'text-lime-300',
  },
};

const ToneContext = createContext<ToneClasses>(TONES.rose);
const useTone = () => useContext(ToneContext);

const KIND_BADGE: Record<MathItem['kind'], string> = {
  num: '计算', multi: '计算', choice: '选择', judge: '判断', lab: '实验',
};

const LETTERS = 'ABCD';

/** 单位后缀：'%' / 'pct' 都显示成 %（pct 表示结果本身已是百分数数值） */
const suffixOf = (unit?: string): string => (unit ? (unit === '%' || unit === 'pct' ? '%' : unit) : '');

function ItemShell({ item, badge, children }: { item: MathItem; badge: string; children: ReactNode }) {
  const T = useTone();
  return (
    <div className="rounded-2xl border border-night-700 bg-night-900/70 p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className={`rounded-md px-2 py-0.5 text-[10px] font-bold ${T.badgeBg} ${T.badgeText}`}>{badge}</span>
        <span className="text-xs text-slate-400">{item.title}</span>
      </div>
      {children}
    </div>
  );
}

function CheckBtn({ onClick, disabled }: { onClick: () => void; disabled?: boolean }) {
  const T = useTone();
  return (
    <button
      onClick={onClick}
      disabled={disabled}
      className={`rounded-lg border border-night-600 bg-night-850 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition-colors disabled:opacity-40 ${T.hoverBorder} ${T.hoverText}`}
    >
      校对
    </button>
  );
}

function RevealBtn({ open, onToggle }: { open: boolean; onToggle: () => void }) {
  return (
    <button
      onClick={onToggle}
      className="flex items-center gap-1 rounded-lg border border-night-600 px-2.5 py-1 text-[11px] font-semibold text-slate-400 transition-colors hover:border-amber-500/50 hover:text-amber-300"
      title="查看这道题的解析（会降低本关星级）"
    >
      <Lightbulb size={12} /> {open ? '收起解析' : '解析'}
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

function SolutionBox({ lines, note, mono = true }: { lines: string[]; note?: string; mono?: boolean }) {
  return (
    <div className="mt-3 rounded-xl border border-amber-500/20 bg-amber-500/5 p-3">
      <div className="mb-1 text-[11px] font-bold text-amber-300/90">解析</div>
      <div className="space-y-1.5 text-xs leading-relaxed text-slate-200">
        {lines.map((l, i) => (
          <div key={i} className={`whitespace-pre-wrap break-words ${mono ? 'font-mono' : 'leading-relaxed'}`}>{l}</div>
        ))}
      </div>
      {note && <div className="mt-2 text-xs leading-relaxed text-slate-400">{note}</div>}
    </div>
  );
}

type BlankState = 'idle' | 'ok' | 'bad';

function AnswerInput({ value, onChange, unit, state, label, onEnter }: {
  value: string;
  onChange: (v: string) => void;
  unit?: string;
  state: BlankState;
  label: string;
  onEnter: () => void;
}) {
  const T = useTone();
  const onKeyDown = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key !== 'Enter') return;
    e.preventDefault();
    // 回车：跳到本题下一个空；已是最后一空则交给题目去「校对」
    const root = e.currentTarget.closest('[data-math-item]');
    const inputs = root ? Array.from(root.querySelectorAll<HTMLInputElement>('[data-math-blank]')) : [];
    const idx = inputs.indexOf(e.currentTarget);
    if (idx >= 0 && idx < inputs.length - 1) inputs[idx + 1].focus();
    else onEnter();
  };
  return (
    <span className="inline-flex items-center gap-1.5">
      <input
        data-math-blank
        value={value}
        onChange={(e) => onChange(e.target.value)}
        onKeyDown={onKeyDown}
        placeholder="?"
        inputMode="decimal"
        autoComplete="off"
        spellCheck={false}
        aria-label={label}
        className={`w-36 rounded-lg border bg-night-950 px-2.5 py-1.5 text-right font-mono text-sm outline-none transition-colors placeholder:text-slate-600 ${T.inputText} ${T.focusBorder} ${
          state === 'ok' ? 'border-emerald-500/70' : state === 'bad' ? 'border-rose-500/80' : 'border-night-600'
        }`}
      />
      {unit && <span className="min-w-5 text-xs text-slate-400">{unit}</span>}
    </span>
  );
}

/** 解析按钮：第一次展开时通知页面记一次"提示" */
function useReveal(onReveal?: () => void) {
  const [open, setOpen] = useState(false);
  const toggle = () => {
    const next = !open;
    setOpen(next);
    if (next) onReveal?.();
  };
  return { open, toggle };
}

function parseArray(value: string): string[] {
  try {
    const parsed = JSON.parse(value || '[]');
    return Array.isArray(parsed) ? parsed.map((x) => String(x ?? '')) : [];
  } catch {
    return [];
  }
}

/* ---------------- 逐类型渲染 ---------------- */

type ItemProps = { value: string; onChange: (v: string) => void; onReveal?: () => void; badge: string };

function NumItem({ item, value, onChange, onReveal, badge }: ItemProps & { item: Extract<MathItem, { kind: 'num' }> }) {
  const [checked, setChecked] = useState(false);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  const lines = useMemo(() => stepLines(item), [item]);
  const { open, toggle } = useReveal(onReveal);
  const run = () => setChecked(true);
  return (
    <ItemShell item={item} badge={badge}>
      <div data-math-item>
        <div className="mb-3 text-sm leading-relaxed text-slate-200">{item.q}</div>
        <div className="flex flex-wrap items-center gap-3">
          <AnswerInput
            value={value}
            onChange={(v) => { onChange(v); setChecked(false); }}
            unit={suffixOf(item.unit)}
            state={checked ? (g.pass ? 'ok' : 'bad') : 'idle'}
            label={item.title}
            onEnter={run}
          />
          <CheckBtn onClick={run} disabled={!value.trim()} />
          {checked && <Feedback ok={g.pass} note={g.note} />}
          <RevealBtn open={open} onToggle={toggle} />
        </div>
      </div>
      {open && <SolutionBox lines={lines} note={item.note} />}
    </ItemShell>
  );
}

function MultiItem({ item, value, onChange, onReveal, badge }: ItemProps & { item: Extract<MathItem, { kind: 'multi' }> }) {
  const answers = useMemo(() => parseArray(value), [value]);
  const [checked, setChecked] = useState(false);
  const results = useMemo(
    () => (item.check.subs ?? []).map((sub, i) => gradeEngItem(sub, answers[i] ?? '')),
    [item, answers],
  );
  const lines = useMemo(() => stepLines(item), [item]);
  const { open, toggle } = useReveal(onReveal);
  const allPass = results.length > 0 && results.every((r) => r.pass);
  const anyFilled = answers.some((a) => a.trim() !== '');
  const setBlank = (i: number, v: string) => {
    // 按空的数量重建数组（不能对旧数组 map：首次作答时它是空的，值会丢）
    const next = item.blanks.map((_, k) => (k === i ? v : answers[k] ?? ''));
    onChange(JSON.stringify(next));
    setChecked(false);
  };
  const run = () => setChecked(true);
  return (
    <ItemShell item={item} badge={badge}>
      <div className="mb-3 text-sm leading-relaxed text-slate-200">{item.q}</div>
      <div data-math-item className="space-y-2">
        {item.blanks.map((b, i) => (
          <div key={i} className="flex flex-wrap items-center gap-2">
            <span className="w-40 shrink-0 text-xs text-slate-400">{b.label}</span>
            <AnswerInput
              value={answers[i] ?? ''}
              onChange={(v) => setBlank(i, v)}
              unit={suffixOf(b.unit)}
              state={checked ? (results[i]?.pass ? 'ok' : 'bad') : 'idle'}
              label={b.label}
              onEnter={run}
            />
            {checked && results[i] && <Feedback ok={results[i].pass} note={results[i].pass ? '正确' : '不对'} />}
          </div>
        ))}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          <CheckBtn onClick={run} disabled={!anyFilled} />
          {checked && <Feedback ok={allPass} note={allPass ? '全部正确' : '还有空不对 —— 检查公式、单位和四舍五入位数'} />}
          <RevealBtn open={open} onToggle={toggle} />
        </div>
      </div>
      {open && <SolutionBox lines={lines} note={item.note} />}
    </ItemShell>
  );
}

function ChoiceItem({ item, value, onChange, onReveal, badge }: ItemProps & { item: Extract<MathItem, { kind: 'choice' | 'judge' }> }) {
  const T = useTone();
  const [checked, setChecked] = useState(false);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  const { open, toggle } = useReveal(onReveal);
  const pick = (v: string) => { onChange(v); setChecked(false); };
  const options = item.kind === 'judge' ? ['正确', '错误'] : item.options;
  const badges = item.kind === 'judge' ? ['✓', '✗'] : options.map((_, i) => LETTERS[i] ?? String(i + 1));
  const run = () => setChecked(true);
  return (
    <ItemShell item={item} badge={badge}>
      <div className={`mb-3 text-sm leading-relaxed text-slate-200 ${item.kind === 'judge' ? 'border-l-2 pl-3' : ''} ${item.kind === 'judge' ? T.selected.split(' ')[0] : ''}`}>
        {item.q}
      </div>
      <div className="space-y-2">
        {options.map((opt, i) => (
          <button
            key={i}
            onClick={() => pick(String(i))}
            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
              value === String(i) ? T.selected : 'border-night-700 bg-night-900/60 text-slate-300 hover:border-night-600'
            }`}
          >
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${value === String(i) ? `${T.circle} text-white` : 'bg-night-700 text-slate-400'}`}>
              {badges[i]}
            </span>
            {opt}
          </button>
        ))}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <CheckBtn onClick={run} disabled={!value} />
        {checked && <Feedback ok={g.pass} note={g.pass ? (item.kind === 'judge' ? '判断正确' : '选择正确') : '再想想～'} />}
        <RevealBtn open={open} onToggle={toggle} />
      </div>
      {open && (
        <SolutionBox
          lines={[
            item.kind === 'judge'
              ? `答案：${item.answer ? '正确' : '错误'} —— ${item.why}`
              : `答案：${LETTERS[item.answer]} —— ${item.why}`,
          ]}
          mono={false}
        />
      )}
    </ItemShell>
  );
}

function LabItem({ item, badge, note }: { item: Extract<MathItem, { kind: 'lab' }>; badge: string; note: string }) {
  const T = useTone();
  const lab = item.lab;
  const career = isCareerLab(lab);
  const labTitle = career ? `：${CAREER_LAB_META[lab].title}` : '';
  return (
    <ItemShell item={item} badge={badge}>
      <div className="mb-3 flex items-center gap-2 text-[11px] text-slate-500">
        <FlaskConical size={13} className={T.accentText} />
        {note}
        {labTitle}
      </div>
      {career ? <CareerLab kind={lab} /> : <MathLab kind={lab} />}
    </ItemShell>
  );
}

/* ---------------- 主组件 ---------------- */

export function MathExercise({
  runtime,
  answers,
  onAnswers,
  onReveal,
  tone = 'rose',
}: {
  runtime: string;
  answers: EngAnswers;
  onAnswers: (next: EngAnswers) => void;
  /** 展开某题解析时回调（页面据此记一次提示使用） */
  onReveal?: () => void;
  /** 课程主题色 */
  tone?: ExerciseTone;
}) {
  const T = TONES[tone];
  const isCareer = tone === 'lime';
  const items: MathItem[] = useMemo(() => {
    try {
      const cfg: MathRuntime = JSON.parse(runtime || '{}');
      return Array.isArray(cfg?.items) ? cfg.items : [];
    } catch { return []; }
  }, [runtime]);

  const scored = items.filter((it) => it.kind !== 'lab');
  const done = scored.filter((it) => {
    const v = answers[it.id] ?? '';
    if (it.kind === 'multi') return parseArray(v).some((a) => a.trim() !== '');
    return v.trim() !== '';
  }).length;

  const renderItem = (item: MathItem) => {
    const value = answers[item.id] ?? '';
    const onChange = (v: string) => onAnswers({ ...answers, [item.id]: v });
    const badge = item.kind === 'lab' ? (isCareer ? '工具' : '实验') : KIND_BADGE[item.kind];
    switch (item.kind) {
      case 'num': return <NumItem item={item} value={value} onChange={onChange} onReveal={onReveal} badge={badge} />;
      case 'multi': return <MultiItem item={item} value={value} onChange={onChange} onReveal={onReveal} badge={badge} />;
      case 'choice':
      case 'judge': return <ChoiceItem item={item} value={value} onChange={onChange} onReveal={onReveal} badge={badge} />;
      case 'lab': return <LabItem item={item} badge={badge} note={isCareer ? '互动工具 —— 勾选、拖动，看结果怎么变，不计分' : '交互实验台 —— 拖动滑块观察数字怎么变，不计分'} />;
    }
  };

  return (
    <ToneContext.Provider value={T}>
      <div className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-night-700 bg-night-900/70 px-3 py-2 text-xs text-slate-400">
          <span className="flex items-center gap-1.5">
            <Calculator size={13} className={T.accentText} />
            {isCareer ? '情景题选出最妥当的做法；计算题只填数字、不写单位' : '只填数字、不写单位；按回车跳到下一空'}
          </span>
          <span className="font-mono">已作答 {done}/{scored.length}</span>
        </div>
        {items.map((item, i) => (
          <div key={item.id} className="relative pl-10">
            <div className={`absolute left-0 top-3 flex h-8 w-8 items-center justify-center rounded-full text-sm font-bold ${
              item.kind === 'lab' ? 'bg-amber-500/20 text-amber-300' : `${T.numBg} ${T.numText}`
            }`}>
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
    </ToneContext.Provider>
  );
}
