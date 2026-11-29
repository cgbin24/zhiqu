import { useEffect, useMemo, useRef, useState } from 'react';
import { Lightbulb, Square, Volume2 } from 'lucide-react';
import { SpeakButton } from './SpeakButton';
import { speakSequence, speak as ttsSpeak, stopSpeaking } from '@/lib/tts';
import type { EngAnswers, EngItem, EngRuntime } from '@/data/english/types';
import { boxDots, loadVocab, recordWordResult } from '@/data/english/vocab';
import { gradeEngItem } from '@/judge/english-sim';

/**
 * 英语课程交互引擎 —— 渲染 Level.runtime 中的练习条目并收集答案。
 *
 * 交互设计借鉴市面上被验证有效的产品：
 * - 拼写：看释义/听发音输出拼写，逐字母提示兜底（百词斩式拼写流）
 * - 听写：TTS 播句 → 听写输入（精听训练法）
 * - 带读：分块 TTS 朗读 + 跟读打卡 + 默写校验（影子练习法）
 * - 配对：点击英文与中文两两配对，即时高亮（多邻国式配对）
 * - 翻译：成分拆解参考 + 关键词覆盖判分（自由表达而非精确比对）
 * - 每词结果写入 SRS 词库（答对升盒、答错回盒，间隔复现）
 *
 * 每题「校对」即时反馈但不计入成绩；「提交评测」按判题规格逐条计分。
 */

const KIND_BADGE: Record<string, string> = {
  spell: '拼写', dictation: '听写', readaloud: '带读', choice: '选择',
  match: '配对', translate: '翻译', cloze: '完形', dialogue: '对话',
  news: '新闻', article: '文章阅读', daily: '每日一句',
};

/* ---------------- 面板基础件 ---------------- */

function ItemShell({ item, children }: { item: EngItem; children: React.ReactNode }) {
  return (
    <div className="rounded-2xl border border-night-700 bg-night-900/70 p-4">
      <div className="mb-3 flex items-center gap-2">
        <span className="rounded-md bg-quest-500/15 px-2 py-0.5 text-[10px] font-bold text-quest-300">{KIND_BADGE[item.kind] ?? item.kind}</span>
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
      className="rounded-lg border border-night-600 bg-night-850 px-2.5 py-1 text-[11px] font-semibold text-slate-300 transition-colors hover:border-quest-500/50 hover:text-quest-300 disabled:opacity-40"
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

/* ---------------- 类型别名 ---------------- */

type CommonProps = { value: string; onChange: (v: string) => void };
type SpellProps = CommonProps & { item: Extract<EngItem, { kind: 'spell' }> };
type DictationProps = CommonProps & { item: Extract<EngItem, { kind: 'dictation' }> };
type ReadaloudProps = CommonProps & { item: Extract<EngItem, { kind: 'readaloud' }> };
type ChoiceProps = CommonProps & { item: Extract<EngItem, { kind: 'choice' }> };
type MatchProps = CommonProps & { item: Extract<EngItem, { kind: 'match' }> };
type TranslateProps = CommonProps & { item: Extract<EngItem, { kind: 'translate' }> };
type ClozeProps = CommonProps & { item: Extract<EngItem, { kind: 'cloze' }> };
type DialogueProps = CommonProps & { item: Extract<EngItem, { kind: 'dialogue' }> };
type NewsProps = CommonProps & { item: Extract<EngItem, { kind: 'news' }> };
type ArticleProps = CommonProps & { item: Extract<EngItem, { kind: 'article' }> };
type DailyProps = CommonProps & { item: Extract<EngItem, { kind: 'daily' }> };

/* ---------------- 逐类型渲染 ---------------- */

function SpellItem({ item, value, onChange }: SpellProps) {
  const [hintCount, setHintCount] = useState(0);
  const [checked, setChecked] = useState<null | boolean>(null);
  const word = item.word.word;
  const revealed = word.slice(0, hintCount);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  const srsDots = useMemo(() => { const e = loadVocab()[word]; return e ? boxDots(e.box) : null; }, [word, checked]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 flex items-center gap-3">
        <span className="text-2xl font-black tracking-wide text-slate-100">{revealed || '·'.repeat(Math.min(6, word.length))}</span>
        <SpeakButton text={word} size="sm" />
        <button
          onClick={() => setHintCount((c) => Math.min(word.length, c + 1))}
          className="flex items-center gap-1 rounded-lg border border-night-600 px-2 py-1 text-[11px] text-slate-400 hover:text-gold-300"
          disabled={false}
        >
          <Lightbulb size={11} /> 提示一个字母（{hintCount}/{word.length}）
        </button>
        {srsDots && <span className="ml-auto text-[10px] tracking-widest text-slate-500">{srsDots}</span>}
      </div>
      <div className="mb-2 text-sm text-slate-300">{item.word.zh}</div>
      <div className="mb-2 font-mono text-xs text-slate-500">{item.word.phonetic}</div>
      {item.word.example && (
        <div className="mb-3 rounded-lg bg-night-950/60 px-3 py-2 text-xs text-slate-400">
          <span className="text-slate-200">{item.word.example}</span>
          <span className="ml-2 text-slate-500">{item.word.exampleZh}</span>
        </div>
      )}
      <input
        value={value}
        onChange={(e) => { onChange(e.target.value); setChecked(null); }}
        placeholder="输入英文单词…"
        spellCheck={false}
        className="w-full rounded-xl border border-night-700 bg-night-950 px-3 py-2.5 font-mono text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60"
      />
      <div className="mt-2 flex items-center gap-3">
        <CheckBtn onClick={() => { const ok = g.pass; setChecked(ok); recordWordResult(word, ok); }} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

function DictationItem({ item, value, onChange }: DictationProps) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const [showZh, setShowZh] = useState(false);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 flex items-center gap-3">
        <SpeakButton text={item.en} size="md" />
        <button
          onClick={() => setShowZh(!showZh)}
          className="rounded-lg border border-night-600 px-2 py-1 text-[11px] text-slate-400 hover:text-slate-200"
        >
          {showZh ? '隐藏中文提示' : '显示中文提示'}
        </button>
        <span className="text-[11px] text-slate-500">可反复点 🔊 重听</span>
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
      {showZh && <div className="mb-3 rounded-lg bg-night-950/60 px-3 py-2 text-sm text-slate-300">{item.zh}</div>}
      <input
        value={value}
        onChange={(e) => { onChange(e.target.value); setChecked(null); }}
        placeholder="输入你听到的英文句子…"
        spellCheck={false}
        className="w-full rounded-xl border border-night-700 bg-night-950 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60"
      />
      <div className="mt-2">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
      </div>
    </ItemShell>
  );
}

function ReadaloudItem({ item, value, onChange }: ReadaloudProps) {
  const speak = ttsSpeak;
  const [readDone, setReadDone] = useState(false);
  const [checked, setChecked] = useState<null | boolean>(null);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 rounded-xl bg-night-950/60 p-3">
        <div className="text-base font-semibold text-slate-100">{item.en}</div>
        <div className="mt-1 text-sm text-slate-400">{item.zh}</div>
        <div className="mt-2 flex flex-wrap items-center gap-2">
          <SpeakButton text={item.en} size="sm" />
          <span className="text-[11px] text-slate-500">整句朗读</span>
          {item.chunks.map((chunk, i) => (
            <button
              key={i}
              onClick={() => speak(chunk)}
              className="rounded-lg border border-night-600 bg-night-850 px-2 py-1 text-xs text-slate-200 hover:border-quest-500/50 hover:text-quest-300"
              title="分块朗读（跟读这块）"
            >
              🔊 {chunk}
            </button>
          ))}
        </div>
      </div>
      <button
        onClick={() => setReadDone(true)}
        className={`mb-3 w-full rounded-xl border py-2 text-sm font-semibold transition-colors ${
          readDone ? 'border-emerald-500/40 bg-emerald-500/10 text-emerald-300' : 'border-night-600 bg-night-900 text-slate-300 hover:border-quest-500/40'
        }`}
      >
        {readDone ? '✓ 跟读已完成' : '🗣️ 跟读完成后点此打卡'}
      </button>
      <div className="mb-2 text-xs font-semibold text-slate-400">默写校验：不看原文，凭记忆写出整句</div>
      <textarea
        value={value}
        onChange={(e) => { onChange(e.target.value); setChecked(null); }}
        rows={2}
        spellCheck={false}
        placeholder="凭记忆默写整句…"
        className="w-full resize-y rounded-xl border border-night-700 bg-night-950 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60"
      />
      <div className="mt-2 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
        {!readDone && <span className="text-[11px] text-amber-400/80">建议先完成跟读打卡</span>}
      </div>
    </ItemShell>
  );
}

function ChoiceItem({ item, value, onChange }: ChoiceProps) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const speak = ttsSpeak;
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  return (
    <ItemShell item={item}>
      {item.audio && (
        <div className="mb-3 flex items-center gap-2 rounded-xl bg-night-950/60 px-3 py-2">
          <SpeakButton text={item.audio} size="sm" />
          <button onClick={() => speak(item.audio ?? '')} className="text-xs text-slate-400 hover:text-quest-300">🔊 再听一遍题干</button>
        </div>
      )}
      <div className="mb-3 text-sm text-slate-200">{item.q}</div>
      <div className="space-y-2">
        {item.options.map((opt, i) => (
          <button
            key={i}
            onClick={() => { onChange(String(i)); setChecked(null); }}
            className={`flex w-full items-center gap-3 rounded-xl border px-3 py-2.5 text-left text-sm transition-colors ${
              value === String(i)
                ? 'border-quest-500/70 bg-quest-500/15 text-quest-200'
                : 'border-night-700 bg-night-900/60 text-slate-300 hover:border-night-600'
            }`}
          >
            <span className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${value === String(i) ? 'bg-quest-500 text-white' : 'bg-night-700 text-slate-400'}`}>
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

function MatchItem({ item, value, onChange }: MatchProps) {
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
      <div className="mb-3 text-xs text-slate-500">先点英文词，再点它的中文释义完成配对</div>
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
                      : selEn === en ? 'border-quest-500/70 bg-quest-500/15 text-quest-200'
                        : 'border-night-700 bg-night-900/60 text-slate-200 hover:border-night-600'
                }`}
              >
                <span>{en}</span>
                {paired && <span className="text-xs text-slate-400">{paired}</span>}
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
                    : selEn ? 'border-quest-500/40 bg-night-900 text-slate-200 hover:bg-quest-500/10'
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
          onClick={() => { onChange('[]'); setSelEn(null); }}
          className="rounded-lg border border-night-600 px-2.5 py-1 text-[11px] text-slate-400 hover:text-slate-200"
        >
          重置配对
        </button>
        <span className="text-[11px] text-slate-500">已配 {userPairs.length}/{pairs.length}</span>
      </div>
    </ItemShell>
  );
}

function TranslateItem({ item, value, onChange }: TranslateProps) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const [showChunks, setShowChunks] = useState(false);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 rounded-xl bg-night-950/60 p-3">
        <div className="text-base font-semibold text-slate-100">{item.zh}</div>
        <button
          onClick={() => setShowChunks(!showChunks)}
          disabled={false}
          className="mt-2 flex items-center gap-1 rounded-lg border border-night-600 px-2 py-1 text-[11px] text-slate-400 hover:text-gold-300"
        >
          <Lightbulb size={11} /> {showChunks ? '收起成分拆解' : '查看成分拆解'}
        </button>
        {showChunks && (
          <div className="mt-2 flex flex-wrap gap-2">
            {item.chunks.map((c) => (
              <span key={c.label} className="rounded-lg bg-night-800 px-2 py-1 text-xs text-slate-300">
                <span className="mr-1 text-[10px] font-bold text-quest-400">{c.label}</span>
                {c.text}
              </span>
            ))}
          </div>
        )}
      </div>
      <textarea
        value={value}
        onChange={(e) => { onChange(e.target.value); setChecked(null); }}
        rows={2}
        spellCheck={false}
        placeholder="输入英文翻译…（按关键词覆盖判分，自由表达）"
        className="w-full resize-y rounded-xl border border-night-700 bg-night-950 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60"
      />
      <div className="mt-2 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

function ClozeItem({ item, value, onChange }: ClozeProps) {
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
              className="mx-1 inline-block w-28 rounded-lg border border-night-600 bg-night-900 px-2 py-0.5 text-center font-mono text-xs text-quest-200 outline-none focus:border-quest-500/60"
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
                    ? 'border-quest-500/70 bg-quest-500/15 text-quest-200'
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

function DialogueItem({ item, value, onChange }: DialogueProps) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const [playingAll, setPlayingAll] = useState(false);
  const answers: string[] = useMemo(() => {
    try {
      const parsed = JSON.parse(value || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }, [value]);
  const speak = ttsSpeak;
  const setBlank = (bi: number, v: string) => {
    const next = [...answers];
    next[bi] = v;
    onChange(JSON.stringify(next));
  };
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  let blankCounter = -1;

  /** 构建一行用于 TTS 的干净文本：把本行 ___N___ 标记替换为首选参考答案。
   *  注意标记号是全对话全局编号（每行只有一个标记），必须按标记本身替换，
   *  不能按候选数组下标拼接，否则后续行会替换错位（如 "Yes, yes!"）。 */
  const speakText = (line: typeof item.lines[number]): string => {
    if (!line.blank) return line.en;
    const primary = line.blank.accept[0] ?? '';
    return line.en.replace(/___\d*___/g, primary).trim();
  };

  /** 播放完整对话：按顺序朗读全部台词（逐句等 onend 再播下一句）；再点一次停止 */
  const playAll = async () => {
    if (playingAll) {
      setPlayingAll(false);
      stopSpeaking();
      return;
    }
    setPlayingAll(true);
    const texts = item.lines.map((line) => speakText(line));
    await speakSequence(texts);
    setPlayingAll(false);
  };

  return (
    <ItemShell item={item}>
      <div className="mb-3 flex items-center justify-between gap-2">
        <div className="min-w-0 truncate rounded-xl bg-night-950/60 px-3 py-2 text-xs text-slate-400">场景：{item.sceneZh}</div>
        <button
          onClick={() => { void playAll(); }}
          className={`flex shrink-0 items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
            playingAll
              ? 'border-rose-500/50 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
              : 'border-quest-500/40 bg-quest-500/10 text-quest-300 hover:bg-quest-500/20'
          }`}
          title={playingAll ? '停止播放' : '按顺序朗读完整对话'}
        >
          {playingAll ? <Square size={12} /> : <Volume2 size={12} />}
          {playingAll ? '停止播放' : '播放完整对话'}
        </button>
      </div>
      <div className="space-y-3">
        {item.lines.map((line, i) => {
          const isB = line.who === 'B';
          const hasBlank = Boolean(line.blank);
          const bi = hasBlank ? ++blankCounter : -1;
          const segs = line.blank ? line.en.split(/___\d*___/) : [line.en];
          return (
            <div key={i} className={`flex ${isB ? 'justify-end' : 'justify-start'}`}>
              <div className={`max-w-[88%] rounded-2xl px-3 py-2 ${isB ? 'bg-quest-500/15 text-quest-100' : 'bg-night-800 text-slate-200'}`}>
                <div className="mb-1 flex items-center gap-1.5">
                  <span className={`text-[10px] font-bold ${isB ? 'text-quest-400' : 'text-sky-400'}`}>{isB ? 'You' : 'Speaker'}</span>
                  <button
                    onClick={() => speak(speakText(line))}
                    className="-m-0.5 rounded-md p-1 text-slate-400 transition-colors hover:bg-quest-500/15 hover:text-quest-300"
                    title="朗读这句（含参考答案）"
                    aria-label={`朗读：${speakText(line)}`}
                  >
                    <Volume2 size={13} />
                  </button>
                  <span className="min-w-0 flex-1 text-[10px] leading-snug text-slate-500">{line.zh}</span>
                </div>
                {line.blank ? (
                  <div className="flex flex-wrap items-center gap-2">
                    <span className="text-xs">{segs[0]}</span>
                    <input
                      value={answers[bi] ?? ''}
                      onChange={(e) => setBlank(bi, e.target.value)}
                      placeholder="填入…"
                      spellCheck={false}
                      className="w-36 rounded-lg border border-night-600 bg-night-900 px-2 py-0.5 text-xs text-quest-200 outline-none focus:border-quest-500/60"
                    />
                    <span className="text-xs">{segs[1] ?? ''}</span>
                  </div>
                ) : (
                  <div className="text-sm">{line.en}</div>
                )}
              </div>
            </div>
          );
        })}
      </div>
      <div className="mt-3 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

function ArticleItemView({ item, value, onChange }: ArticleProps) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const [playingFull, setPlayingFull] = useState(false);
  const speak = ttsSpeak;
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  const answers: string[] = useMemo(() => {
    try {
      const parsed = JSON.parse(value || '[]');
      return Array.isArray(parsed) ? parsed : [];
    } catch { return []; }
  }, [value]);
  const setAns = (i: number, v: string) => {
    const next = [...answers];
    next[i] = v;
    onChange(JSON.stringify(next));
  };

  /** 播放全文：标题 + 逐段朗读（再点一次停止） */
  const playFull = async () => {
    if (playingFull) {
      setPlayingFull(false);
      stopSpeaking();
      return;
    }
    setPlayingFull(true);
    const texts = [item.item.title, ...item.item.paragraphs.map((p) => p.en)];
    await speakSequence(texts);
    setPlayingFull(false);
  };

  return (
    <ItemShell item={item}>
      <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl bg-night-950/60 px-3 py-2">
        <div className="min-w-0">
          <div className="text-base font-bold text-slate-100">📖 {item.item.title}</div>
          <div className="mt-0.5 text-xs text-slate-400">{item.item.titleZh}</div>
        </div>
        <div className="flex shrink-0 items-center gap-1.5">
          <SpeakButton text={item.item.title} size="sm" />
          <button
            onClick={() => { void playFull(); }}
            className={`flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold transition-colors ${
              playingFull
                ? 'border-rose-500/50 bg-rose-500/10 text-rose-300 hover:bg-rose-500/20'
                : 'border-quest-500/40 bg-quest-500/10 text-quest-300 hover:bg-quest-500/20'
            }`}
            title={playingFull ? '停止播放' : '按顺序朗读全文'}
          >
            {playingFull ? <Square size={12} /> : <Volume2 size={12} />}
            {playingFull ? '停止播放' : '播放全文'}
          </button>
        </div>
      </div>

      <div className="space-y-2.5">
        {item.item.paragraphs.map((p, i) => (
          <div key={i} className="rounded-xl bg-night-900/60 px-3 py-2.5">
            <div className="mb-1 flex items-start gap-2">
              <button
                onClick={() => speak(p.en)}
                className="-m-0.5 mt-0.5 shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-quest-500/15 hover:text-quest-300"
                title={`朗读第 ${i + 1} 段`}
                aria-label={`朗读第 ${i + 1} 段`}
              >
                <Volume2 size={13} />
              </button>
              <div className="min-w-0">
                <p className="text-sm leading-relaxed text-slate-200">{p.en}</p>
                <p className="mt-1 text-xs leading-relaxed text-slate-500">{p.zh}</p>
              </div>
            </div>
          </div>
        ))}
      </div>

      <div className="mt-2 flex flex-wrap gap-1.5">
        {item.item.words.map((wd) => (
          <span key={wd.w} className="rounded-lg bg-night-800 px-2 py-0.5 text-xs text-slate-300">
            {wd.w} <span className="text-slate-500">{wd.zh}</span>
          </span>
        ))}
      </div>

      <div className="mt-3 mb-1 text-xs font-semibold text-slate-400">阅读理解：</div>
      <div className="space-y-2">
        {item.questions.map((q, i) => (
          <div key={i} className="rounded-xl bg-night-900/60 p-3">
            <div className="mb-2 text-sm text-slate-200">{i + 1}. {q.q}</div>
            <div className="space-y-1.5">
              {q.options.map((opt, oi) => (
                <button
                  key={oi}
                  onClick={() => setAns(i, String(oi))}
                  className={`block w-full rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                    answers[i] === String(oi)
                      ? 'border-quest-500/70 bg-quest-500/15 text-quest-200'
                      : 'border-night-700 text-slate-300 hover:border-night-600'
                  }`}
                >
                  {opt}
                </button>
              ))}
            </div>
          </div>
        ))}
      </div>

      <div className="mt-3 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

function NewsItemView({ item, value, onChange }: NewsProps) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const speak = ttsSpeak;
  const answers: { typed?: string; choice?: string; title?: string } = useMemo(() => {
    try {
      const parsed = JSON.parse(value || '{}');
      return parsed && typeof parsed === 'object' ? parsed : {};
    } catch { return {}; }
  }, [value]);
  const setPart = (k: 'typed' | 'choice' | 'title', v: string) => onChange(JSON.stringify({ ...answers, [k]: v }));
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  const isLive = Boolean(item.live);
  const [liveTitle, setLiveTitle] = useState<string | null>(null);
  const [liveLoading, setLiveLoading] = useState(false);
  const liveTitleRef = useRef<string | null>(null);
  useEffect(() => {
    if (!isLive) return;
    let alive = true;
    setLiveLoading(true);
    import('@/data/english/news').then(({ fetchLiveNews }) => fetchLiveNews(1)).then((list) => {
      if (!alive) return;
      setLiveTitle(list[0]?.title || null);
      liveTitleRef.current = list[0]?.title || null;
      setLiveLoading(false);
    });
    return () => { alive = false; };
  }, [isLive]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 rounded-xl bg-night-950/60 p-3">
        {isLive ? (
          <>
            <div className="flex items-center gap-2 text-[11px] font-bold text-emerald-400">
              <span className="inline-block h-2 w-2 animate-pulse rounded-full bg-emerald-400" />
              LIVE · Hacker News 实时热榜
            </div>
            <div className="mt-2 text-base font-semibold text-slate-100">
              {liveLoading ? '正在抓取当前热榜头条…' : (liveTitle ?? '（实时新闻不可用，本题按自评通过）')}
            </div>
            <div className="mt-2 flex items-center gap-2">
              {liveTitle && <SpeakButton text={liveTitle} size="sm" />}
              <span className="text-[11px] text-slate-500">听标题朗读（可反复）· 听写后尽快提交</span>
            </div>
          </>
        ) : (
          <>
            <div className="text-base font-semibold text-slate-100">📰 {item.item.title}</div>
            <div className="mt-1 text-sm text-slate-400">{item.item.zh}</div>
            <div className="mt-2 flex items-center gap-2">
              <SpeakButton text={item.item.title} size="sm" />
              <span className="text-[11px] text-slate-500">听标题朗读（可反复）</span>
            </div>
            {item.item.snippet && (
              <div className="mt-2 rounded-lg bg-night-800/70 px-3 py-2">
                <div className="flex items-start gap-2">
                  <button
                    onClick={() => speak(item.item.snippet ?? '')}
                    className="-m-0.5 mt-0.5 shrink-0 rounded-md p-1 text-slate-400 transition-colors hover:bg-quest-500/15 hover:text-quest-300"
                    title="朗读摘要"
                    aria-label="朗读摘要"
                  >
                    <Volume2 size={12} />
                  </button>
                  <div className="min-w-0">
                    <div className="text-xs leading-relaxed text-slate-300">{item.item.snippet}</div>
                    {item.item.snippetZh && <div className="mt-0.5 text-[11px] text-slate-500">{item.item.snippetZh}</div>}
                  </div>
                </div>
              </div>
            )}
          </>
        )}
        <div className="mt-2 flex flex-wrap gap-1.5">
          {item.item.words.map((wd) => (
            <span key={wd.w} className="rounded-lg bg-night-800 px-2 py-0.5 text-xs text-slate-300">
              {wd.w} <span className="text-slate-500">{wd.zh}</span>
            </span>
          ))}
        </div>
      </div>
      <div className="mb-2 text-xs font-semibold text-slate-400">听写标题（不看原文）：</div>
      <input
        value={answers.typed ?? ''}
        onChange={(e) => { if (isLive) setPart('title', liveTitleRef.current ?? ''); setPart('typed', e.target.value); }}
        spellCheck={false}
        placeholder="输入你听到的英文标题…"
        className="w-full rounded-xl border border-night-700 bg-night-950 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60"
      />
      {item.choices.map((q, i) => (
        <div key={i} className="mb-2 mt-3 rounded-xl bg-night-900/60 p-3">
          <div className="mb-2 text-sm text-slate-200">{q.q}</div>
          <div className="space-y-1.5">
            {q.options.map((opt, oi) => (
              <button
                key={oi}
                onClick={() => setPart('choice', String(oi))}
                className={`block w-full rounded-lg border px-3 py-1.5 text-left text-xs transition-colors ${
                  answers.choice === String(oi)
                    ? 'border-quest-500/70 bg-quest-500/15 text-quest-200'
                    : 'border-night-700 text-slate-300 hover:border-night-600'
                }`}
              >
                {opt}
              </button>
            ))}
          </div>
        </div>
      ))}
      <div className="mt-2 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!answers.typed} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

function DailyItemView({ item, value, onChange }: DailyProps) {
  const [checked, setChecked] = useState<null | boolean>(null);
  const g = useMemo(() => gradeEngItem(item.check, value), [item, value]);
  return (
    <ItemShell item={item}>
      <div className="mb-3 rounded-xl bg-night-950/60 p-3">
        <div className="text-lg font-semibold text-slate-100">{item.en}</div>
        <div className="mt-1 text-sm text-slate-400">{item.zh}</div>
        <div className="mt-2 flex items-center gap-2">
          <SpeakButton text={item.en} size="sm" />
          <span className="text-[11px] text-slate-500">整句朗读</span>
        </div>
        <div className="mt-2 flex flex-wrap gap-2">
          {item.phrases.map((ph) => (
            <span key={ph.p} className="rounded-lg bg-night-800 px-2 py-1 text-xs text-slate-300">
              {ph.p} <span className="text-slate-500">{ph.zh}</span>
            </span>
          ))}
        </div>
      </div>
      <input
        value={value}
        onChange={(e) => { onChange(e.target.value); setChecked(null); }}
        spellCheck={false}
        placeholder="默写整句（不看上方提示）…"
        className="w-full rounded-xl border border-night-700 bg-night-950 px-3 py-2.5 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60"
      />
      <div className="mt-2 flex items-center gap-3">
        <CheckBtn onClick={() => setChecked(g.pass)} disabled={!value} />
        {checked !== null && <Feedback ok={checked} note={g.note} />}
      </div>
    </ItemShell>
  );
}

/* ---------------- 主组件 ---------------- */

export function EnglishExercise({
  runtime,
  answers,
  onAnswers,
}: {
  runtime: string;
  answers: EngAnswers;
  onAnswers: (next: EngAnswers) => void;
}) {
  // 离开练习页（切换关卡/退出）时停止一切朗读，避免声音残留
  useEffect(() => () => { stopSpeaking(); }, []);

  const items: EngItem[] = useMemo(() => {
    try {
      const cfg: EngRuntime = JSON.parse(runtime || '{}');
      return Array.isArray(cfg?.items) ? cfg.items : [];
    } catch { return []; }
  }, [runtime]);

  const renderItem = (item: EngItem) => {
    const value = answers[item.id] ?? '';
    const onChange = (v: string) => onAnswers({ ...answers, [item.id]: v });
    switch (item.kind) {
      case 'spell': return <SpellItem item={item} value={value} onChange={onChange} />;
      case 'dictation': return <DictationItem item={item} value={value} onChange={onChange} />;
      case 'readaloud': return <ReadaloudItem item={item} value={value} onChange={onChange} />;
      case 'choice': return <ChoiceItem item={item} value={value} onChange={onChange} />;
      case 'match': return <MatchItem item={item} value={value} onChange={onChange} />;
      case 'translate': return <TranslateItem item={item} value={value} onChange={onChange} />;
      case 'cloze': return <ClozeItem item={item} value={value} onChange={onChange} />;
      case 'dialogue': return <DialogueItem item={item} value={value} onChange={onChange} />;
      case 'news': return <NewsItemView item={item} value={value} onChange={onChange} />;
      case 'article': return <ArticleItemView item={item} value={value} onChange={onChange} />;
      case 'daily': return <DailyItemView item={item} value={value} onChange={onChange} />;
      default: return null;
    }
  };

  return (
    <div className="space-y-4">
      {items.map((item, i) => (
        <div key={item.id} className="relative pl-10">
          <div className="absolute left-0 top-3 flex h-8 w-8 items-center justify-center rounded-full bg-quest-500/20 text-sm font-bold text-quest-300">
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
