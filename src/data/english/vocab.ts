/**
 * 英语词汇 SRS-lite 记忆存档（独立 localStorage 键，不侵入主进度存储）。
 *
 * 参考 Anki SM-2 的简化版：答对升盒（间隔 1/2/4/7/15 天），答错回盒 1。
 * 交互面板展示每词掌握度；待复习词可在课程地图看到提醒。
 */

const KEY = 'zhiqu-eng-vocab';

export interface VocabEntry {
  /** 复习盒 1-5（5 = 已掌握） */
  box: number;
  /** 到期日（YYYY-MM-DD） */
  due: string;
  wrong: number;
  right: number;
  last: string;
}

const INTERVALS = [1, 2, 4, 7, 15];

function today(): string {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

function plusDays(days: number): string {
  const d = new Date();
  d.setDate(d.getDate() + days);
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function loadVocab(): Record<string, VocabEntry> {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : {};
    return parsed && typeof parsed === 'object' ? parsed : {};
  } catch {
    return {};
  }
}

function saveVocab(v: Record<string, VocabEntry>): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(v));
  } catch { /* 存储不可用时静默 */ }
}

/** 记录一次拼写/听写结果：答对升盒、答错回盒 1 */
export function recordWordResult(word: string, pass: boolean): VocabEntry {
  const all = loadVocab();
  const prev: VocabEntry = all[word] ?? { box: 1, due: today(), wrong: 0, right: 0, last: today() };
  const box = pass ? Math.min(5, prev.box + 1) : 1;
  const entry: VocabEntry = {
    box,
    due: plusDays(INTERVALS[Math.min(box, 5) - 1]),
    wrong: prev.wrong + (pass ? 0 : 1),
    right: prev.right + (pass ? 1 : 0),
    last: today(),
  };
  all[word] = entry;
  saveVocab(all);
  return entry;
}

/** 掌握度展示：box → 圆点串 */
export function boxDots(box: number): string {
  return '●'.repeat(Math.min(5, Math.max(1, box))) + '○'.repeat(5 - Math.min(5, Math.max(1, box)));
}
