import type { EngCheckSpec } from '@/data/english/types';
import type { ThreeDChoice, ThreeDItem } from './types';

/**
 * 3D 课程条目构建器 —— 与英语课判题规格（EngCheckSpec）完全同构，
 * 判分复用 english-sim.ts（choice/keywords/text/match/multi 全通用）。
 */

/** 沙箱演示 + 理解题（演示必须带一道理解题参与判分，保证测试点完整） */
export function demo(id: string, title: string, demoId: string, question: ThreeDChoice): ThreeDItem {
  return {
    kind: 'demo',
    id,
    title,
    demoId,
    question,
    check: { mode: 'choice', answer: String(question.answer), itemId: id, ref: question.options[question.answer] },
  };
}

export function choice(id: string, title: string, q: string, options: string[], answer: number): ThreeDItem {
  return { kind: 'choice', id, title, q, options, answer, check: { mode: 'choice', answer: String(answer), itemId: id, ref: options[answer] } };
}

export function match(id: string, title: string, pairs: [string, string][]): ThreeDItem {
  return { kind: 'match', id, title, pairs, check: { mode: 'match', pairs, itemId: id, ref: pairs.map((p) => `${p[0]}=${p[1]}`).join('，') } };
}

/** 完形填空：passage 中 __1__ 双下划线标记挖空 */
export function cloze(
  id: string,
  title: string,
  passage: string,
  blanks: { answer: string; accept?: string[]; zh: string }[],
  questions: ThreeDChoice[],
): ThreeDItem {
  const subs: EngCheckSpec[] = [
    ...blanks.map((b) => ({ mode: 'text' as const, accept: b.accept ?? [b.answer], itemId: id, ref: b.answer })),
    ...questions.map((q) => ({ mode: 'choice' as const, answer: String(q.answer), itemId: id, ref: q.options[q.answer] })),
  ];
  return { kind: 'cloze', id, title, passage, blanks, questions, check: { mode: 'multi', subs, itemId: id, ref: blanks.map((b) => b.answer).join(' / ') } };
}

/** 简答：有关键词组走覆盖判分（任一命中即该组通过），否则精确匹配 */
export function text(id: string, title: string, q: string, sample: string, keywords?: string[][], accept?: string[]): ThreeDItem {
  const check: EngCheckSpec = keywords
    ? { mode: 'keywords', keywords, itemId: id, ref: sample }
    : { mode: 'text', accept: accept ?? [sample], itemId: id, ref: sample };
  return { kind: 'text', id, title, q, sample, keywords, accept, check };
}
