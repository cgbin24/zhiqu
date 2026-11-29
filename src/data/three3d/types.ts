import type { EngAnswers, EngCheckSpec } from '@/data/english/types';

/**
 * 3D 课程数据模型 —— 复用英语课的判题规格（EngCheckSpec / EngAnswers，
 * 判分器 english-sim.ts 对 choice/keywords/text/match/multi 完全通用）。
 *
 * 条件类型与英语的差异：
 * - 无拼写/听写/跟读（3D 课程以「看演示 + 理解 + 判断」为主）
 * - 新增 demo 条件：内嵌真实 Three.js 沙箱演示，配合理解题
 */

export interface ThreeDChoice {
  q: string;
  options: string[];
  answer: number;
}

export type ThreeDItem =
  /** 沙箱演示：实时渲染 Three.js 场景 + 理解题（question 存在时参与判分） */
  | { kind: 'demo'; id: string; title: string; demoId: string; question?: ThreeDChoice; check: EngCheckSpec }
  /** 单选判断 */
  | { kind: 'choice'; id: string; title: string; q: string; options: string[]; answer: number; check: EngCheckSpec }
  /** 词义/概念配对 */
  | { kind: 'match'; id: string; title: string; pairs: [string, string][]; check: EngCheckSpec }
  /** 完形填空：代码填空 + 理解选择 */
  | { kind: 'cloze'; id: string; title: string; passage: string; blanks: { answer: string; accept?: string[]; zh: string }[]; questions: ThreeDChoice[]; check: EngCheckSpec }
  /** 简答：关键词覆盖判分（accept = 精确匹配模式） */
  | { kind: 'text'; id: string; title: string; q: string; sample: string; keywords?: string[][]; accept?: string[]; check: EngCheckSpec };

export interface ThreeDRuntime {
  items: ThreeDItem[];
}

export type { EngAnswers, EngCheckSpec };
