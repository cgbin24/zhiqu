import type { EngAnswers, EngCheckSpec } from '@/data/english/types';
import { gradeNumeric } from './math-sim.ts';

/**
 * 英语课程判题引擎 —— 浏览器本地执行，零延迟。
 *
 * 判定哲学（借鉴 Duolingo / 多邻国 的容错策略）：
 * - 大小写不敏感（句首大写不扣分）
 * - 首尾标点剥离（句号/问号可有可无）
 * - 连续空白折叠、弯引号归一
 * - 翻译题按关键词组覆盖判分（每组任一表达命中即可），而非全文精确比对
 * - 配对题按多重集合比对
 */

export function normalizeEn(s: string): string {
  return (s ?? '')
    .toLowerCase()
    .replace(/[’‘]/g, "'")
    .replace(/[“”]/g, '"')
    .replace(/\s+/g, ' ')
    .trim()
    .replace(/[.!?,;:。！？，；：]+$/g, '')
    .trim();
}

export interface EngGradeResult {
  pass: boolean;
  /** 判定说明（人类可读） */
  note: string;
}

function keywordHit(normAnswer: string, group: string[]): boolean {
  return group.some((k) => normAnswer.includes(normalizeEn(k)));
}

/** 按规格校验单题（answer 为组件收集的原始答案字符串） */
export function gradeEngItem(spec: EngCheckSpec, answer: string): EngGradeResult {
  const norm = normalizeEn(answer ?? '');
  switch (spec.mode) {
    case 'text': {
      const ok = (spec.accept ?? []).some((a) => normalizeEn(a) === norm);
      return { pass: ok, note: ok ? '拼写正确' : `参考答案：${(spec.accept ?? []).join(' / ')}` };
    }
    case 'choice': {
      const ok = (answer ?? '').trim() === spec.answer;
      return { pass: ok, note: ok ? '选择正确' : '再想想～' };
    }
    case 'keywords': {
      const groups = spec.keywords ?? [];
      if (groups.length === 0) return { pass: norm.length > 0, note: '已作答' };
      const missed = groups.filter((g) => !keywordHit(norm, g));
      if (missed.length === 0) return { pass: true, note: '关键表达全部命中' };
      return { pass: false, note: `还缺少关键表达：${missed.map((g) => g.join('/')).join('、')}` };
    }
    case 'match': {
      let userPairs: [string, string][] = [];
      try {
        const parsed = JSON.parse(answer || '[]');
        if (Array.isArray(parsed)) userPairs = parsed;
      } catch { /* 未作答 */ }
      const want = spec.pairs ?? [];
      if (userPairs.length !== want.length) {
        return { pass: false, note: `还有 ${want.length - userPairs.length} 对未配对` };
      }
      const key = (p: [string, string]) => normalizeEn(p[0]) + '→' + normalizeEn(p[1]);
      const wantSet = new Set(want.map(key));
      const ok = userPairs.every((p) => wantSet.has(key(p)));
      return { pass: ok, note: ok ? '全部配对正确' : '有配对错误（红色为错误配对）' };
    }
    case 'multi': {
      const subs = spec.subs ?? [];
      let answers: string[] = [];
      try {
        const parsed = JSON.parse(answer || '[]');
        if (Array.isArray(parsed)) answers = parsed;
      } catch { /* 未作答 */ }
      const fails: string[] = [];
      subs.forEach((sub, i) => {
        const g = gradeEngItem(sub, answers[i] ?? '');
        if (!g.pass) fails.push(`${sub.ref ?? `第 ${i + 1} 空`}：${g.note}`);
      });
      return { pass: fails.length === 0, note: fails.length === 0 ? '全部正确' : fails.join('；') };
    }
    case 'numeric':
      // 实用数学课：数值容差判分
      return gradeNumeric(spec, answer);
    default:
      return { pass: false, note: '未知校验模式' };
  }
}

/** 从答案集中取出某条目的答案 */
function answerOf(answers: EngAnswers, itemId: string): string {
  return answers?.[itemId] ?? '';
}

/** judgeLevel 单用例校验（spec 序列化在 TestCase.stdin，携带 itemId） */
export function checkEnglishItem(specJson: string, answersJson: string): { pass: boolean; actual: string } {
  let spec: EngCheckSpec & { itemId?: string };
  try {
    spec = JSON.parse(specJson || '{}');
  } catch {
    return { pass: false, actual: '校验规格解析失败' };
  }
  let answers: EngAnswers = {};
  try {
    const parsed = JSON.parse(answersJson || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) answers = parsed as EngAnswers;
  } catch {
    return { pass: false, actual: '答案不是合法的 JSON —— 请通过交互面板作答后提交' };
  }
  const g = gradeEngItem(spec, answerOf(answers, spec.itemId ?? ''));
  const ref = spec.ref ? `（参考：${spec.ref}）` : '';
  return { pass: g.pass, actual: `${g.pass ? '✓' : '✗'} 你的答案：${answerOf(answers, spec.itemId ?? '') || '（未作答）'} —— ${g.note}${ref}` };
}

/* ---------------- 「运行」自查报告（executeCode 路径） ---------------- */

interface RuntimeItem {
  id: string;
  title: string;
  kind: string;
  check?: EngCheckSpec;
}

/** 自查报告：逐条目对照检查规格给出 ✓/✗ 与参考答案（label 为课程名，用于报告标题） */
export function englishCheckReport(answersJson: string, runtime: string, label = '英语练习'): string {
  let items: RuntimeItem[] = [];
  try {
    const cfg = JSON.parse(runtime || '{}');
    if (Array.isArray(cfg?.items)) items = cfg.items;
  } catch { /* 无 runtime：自由模式 */ }
  let answers: EngAnswers = {};
  try {
    const parsed = JSON.parse(answersJson || '{}');
    if (parsed && typeof parsed === 'object' && !Array.isArray(parsed)) answers = parsed as EngAnswers;
  } catch { /* 自由文本模式 */ }

  // 只统计带判分规格的条目（实验台等交互条目不计入"通过 x/y"）
  const scored = items.filter((it) => it.check);
  if (scored.length === 0) return englishFreeReport(answersJson);

  const lines: string[] = [`${label}自查（${scored.length} 项）：`];
  let pass = 0;
  for (const item of scored) {
    const spec = item.check;
    if (!spec) continue;
    const g = gradeEngItem(spec, answerOf(answers, item.id));
    if (g.pass) pass++;
    lines.push(`${g.pass ? '✓' : '✗'} [${item.kind}] ${item.title} —— ${g.note}`);
  }
  lines.push(`通过 ${pass}/${scored.length} —— 点「提交评测」计入关卡成绩`);
  return lines.join('\n');
}

/** 自由模式（练习场）：英文文本分析 + 词表标注 */
function englishFreeReport(text: string): string {
  const norm = (text ?? '').trim();
  if (!norm) return '（空文本）在编辑器里写点什么，然后点「运行」。';
  const words = norm.split(/[^A-Za-z']+/).filter(Boolean);
  const sentences = norm.split(/[.!?]+/).filter((s) => s.trim().length > 0);
  const avg = sentences.length ? Math.round((words.length / sentences.length) * 10) / 10 : 0;
  return [
    `英文文本分析：`,
    `词数 ${words.length} · 句数 ${sentences.length} · 平均句长 ${avg} 词`,
    words.length ? `词汇：${words.slice(0, 12).join(', ')}${words.length > 12 ? ' …' : ''}` : '',
  ].filter(Boolean).join('\n');
}

/* ---------------- 实时新闻标题校验（Hacker News 公共 API，无需 Key） ---------------- */

export interface LiveCheckResult {
  pass: boolean;
  note: string;
}

/** 归一化标题：小写、去标点、压空格 */
function normTitle(s: string): string {
  return (s ?? '').toLowerCase().replace(/[^a-z0-9\s]/g, '').replace(/\s+/g, ' ').trim();
}

/** 词重叠率：提交的听写与标题的词级重合比例 */
function wordOverlap(typed: string, title: string): number {
  const a = new Set(normalizeEn(typed).split(' ').filter(Boolean));
  const b = normalizeEn(title).split(' ').filter(Boolean);
  if (b.length === 0) return 0;
  const hit = b.filter((w) => a.has(w)).length;
  return hit / b.length;
}

/** 实时新闻听写校验：标题需存在于当前 HN 热榜（网络不可用时降级为自评通过） */
export async function verifyLiveNewsAnswer(typed: string, title: string): Promise<LiveCheckResult> {
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 4000);
    const ids: number[] = await fetch('https://hacker-news.firebaseio.com/v0/topstories.json', { signal: ctrl.signal }).then((r2) => r2.json());
    clearTimeout(timer);
    const picks = await Promise.all(
      ids.slice(0, 20).map((id) =>
        fetch(`https://hacker-news.firebaseio.com/v0/item/${id}.json`).then((r2) => r2.json()).catch(() => null),
      ),
    );
    const titles: string[] = picks.filter(Boolean).map((it) => (it as { title?: string }).title ?? '');
    const match = titles.some((t) => normTitle(t) === normTitle(title));
    if (!match) return { pass: false, note: '该标题不在当前热榜中（新闻可能已轮换，刷新后重试）' };
    const overlap = wordOverlap(typed, title);
    if (overlap < 0.6) return { pass: false, note: `听写与标题的词重叠率 ${(overlap * 100).toFixed(0)}%（需 ≥ 60%）` };
    return { pass: true, note: '实时新闻听写正确' };
  } catch {
    return { pass: true, note: '（网络不可用，本项按自评通过）' };
  }
}
