import type { Difficulty, Level, ModuleId, TestCase } from '@/types';
import type { EngCheckSpec } from '@/data/english/types';
import { solve, tolFor, trimNum } from './formulas.ts';
import type { StepInput, StepResult } from './formulas.ts';
import type { LabKind, MathCompare, MathItem } from './types';

/**
 * 实用数学课程条目构建器
 *
 * 计算题只声明 given（已知量）+ steps（计算步骤），答案与解析由 formulas.ts 求出：
 * - num   单空计算题（答案 = 最后一步，或 opts.step 指定的步骤）
 * - multi 多空计算题（blanks 指定每个空取第几步）
 * - choice / judge / choiceBy（带算式依据的选择题，answer 下标由计算得出）
 * - lab   交互实验台（不判分）
 */

type Given = Record<string, number>;
type Q = string | ((v: Given) => string);

const textOf = (q: Q, given: Given): string => (typeof q === 'function' ? q(given) : q);
const LETTERS = 'ABCD';

/** 讲解文案里的数字一律由代码算出（验证脚本会把文案里的算式逐条复算） */
export const n = (x: number, dp = 2): string => trimNum(x, dp);
export const pc = (x: number, dp = 2): string => `${trimNum(x * 100, dp)}%`;

/** 每个关卡「任务」末尾统一附带的作答说明 */
export const DATA_NOTE =
  '> 📌 **数据说明**：场景中的价格、比例均为教学假设，重点是算法本身；涉及法规口径的内容会在知识讲解里注明出处。\n>\n> ✍️ **作答约定**：只填数字，不写单位；题目要求保留几位小数，就四舍五入到那一位（直接填未舍入的精确值也算对）。负数请在前面加负号。';

function numSpec(itemId: string, r: StepResult, alts: StepResult[] = [], label?: string): EngCheckSpec {
  const spec: EngCheckSpec = { mode: 'numeric', itemId, value: r.value, tol: tolFor(r.dp), unit: r.unit, dp: r.dp };
  if (alts.length > 0) spec.alt = alts.map((a) => a.value);
  if (label) spec.ref = label;
  return spec;
}

export interface NumOpts {
  /** 答案取第几步（默认最后一步） */
  step?: number;
  /** 同样判对的其他步骤下标 */
  alt?: number[];
  /** 解析末尾的补充说明 */
  note?: string;
}

/** 单空计算题 */
export function num(id: string, title: string, given: Given, q: Q, steps: StepInput[], opts: NumOpts = {}): MathItem {
  const rs = solve(given, steps);
  const k = opts.step ?? rs.length - 1;
  const r = rs[k];
  if (!r) throw new Error(`[${id}] answerStep 越界`);
  const alts = (opts.alt ?? []).map((i) => {
    const a = rs[i];
    if (!a) throw new Error(`[${id}] alt 步骤越界：${i}`);
    return a;
  });
  return {
    kind: 'num', id, title, q: textOf(q, given), problem: { given, steps },
    unit: r.unit, dp: r.dp,
    ...(k === rs.length - 1 ? {} : { answerStep: k }),
    ...(opts.alt ? { altSteps: opts.alt } : {}),
    ...(opts.note ? { note: opts.note } : {}),
    check: numSpec(id, r, alts),
  };
}

/** 多空计算题：steps 在前，blanks = [[空的名称, 取第几步, 同样判对的其他步骤下标?], …] 在后 */
export function multi(
  id: string, title: string, given: Given, q: Q,
  steps: StepInput[],
  blanks: ReadonlyArray<readonly [label: string, step: number, alt?: readonly number[]]>,
  opts: { note?: string } = {},
): MathItem {
  const rs = solve(given, steps);
  const list = blanks.map(([label, step]) => {
    const r = rs[step];
    if (!r) throw new Error(`[${id}] 空「${label}」步骤越界：${step}`);
    return { label, step, unit: r.unit, dp: r.dp };
  });
  const subs = blanks.map(([label, step, alt]) => {
    const alts = (alt ?? []).map((a) => {
      const r = rs[a];
      if (!r) throw new Error(`[${id}] 空「${label}」备选步骤越界：${a}`);
      return r;
    });
    return numSpec(id, rs[step], alts, label);
  });
  return {
    kind: 'multi', id, title, q: textOf(q, given), problem: { given, steps }, blanks: list,
    ...(opts.note ? { note: opts.note } : {}),
    check: { mode: 'multi', itemId: id, subs },
  };
}

/** 单选题（概念题，解析手写；解析里的算式会被验证脚本逐条扫描复算） */
export function choice(id: string, title: string, q: string, options: string[], answer: number, why: string): MathItem {
  if (answer < 0 || answer >= options.length) throw new Error(`[${id}] answer 下标越界`);
  return { kind: 'choice', id, title, q, options, answer, why, check: { mode: 'choice', answer: String(answer), itemId: id } };
}

const COMPARE_FMT: Record<MathCompare['fmt'], (r: StepResult) => string> = {
  money: (r) => `${trimNum(r.value, r.dp)} 元`,
  pct: (r) => `${trimNum(r.value, r.dp)}%`,
  plain: (r) => trimNum(r.value, Math.max(r.dp, 2)),
};

/** 算式型选择题：每个选项一条步骤链，取最小/最大者为答案（下标由计算得出，验证脚本独立复核） */
export function choiceBy(
  id: string, title: string, given: Given, q: Q, options: string[],
  rule: 'min' | 'max', chains: StepInput[][], fmt: MathCompare['fmt'], lead = '逐项算一下',
): MathItem {
  const vals = chains.map((chain) => {
    const rs = solve(given, chain);
    return rs[rs.length - 1];
  });
  let best = 0;
  vals.forEach((v, i) => {
    if (rule === 'min' ? v.value < vals[best].value : v.value > vals[best].value) best = i;
  });
  if (vals.some((v, i) => i !== best && v.value === vals[best].value)) throw new Error(`[${id}] 选项出现并列最值，答案不唯一`);
  const why = `${lead}：${options.map((_, i) => `${LETTERS[i]} ${COMPARE_FMT[fmt](vals[i])}`).join('，')} → 选 ${LETTERS[best]}`;
  return {
    kind: 'choice', id, title, q: textOf(q, given), options, answer: best, why,
    compare: { rule, options: chains, fmt }, given,
    check: { mode: 'choice', answer: String(best), itemId: id },
  };
}

/** 判断题 */
export function judge(id: string, title: string, q: string, answer: boolean, why: string): MathItem {
  return { kind: 'judge', id, title, q, answer, why, check: { mode: 'choice', answer: answer ? '0' : '1', itemId: id } };
}

/** 交互实验台（不判分） */
export function lab(id: string, title: string, kind: LabKind): MathItem {
  return { kind: 'lab', id, title, lab: kind };
}

/** 计算题解析的步骤行（关卡「参考答案」与练习面板的「解析」共用同一份生成逻辑） */
export function stepLines(item: MathItem): string[] {
  if (item.kind === 'num') {
    const rs = solve(item.problem.given, item.problem.steps);
    const last = Math.max(item.answerStep ?? rs.length - 1, ...(item.altSteps ?? []));
    return rs.slice(0, last + 1).map((r) => r.line);
  }
  if (item.kind === 'multi') return solve(item.problem.given, item.problem.steps).map((r) => r.line);
  return [];
}

/** 逐题解析（关卡「参考答案」弹窗用） */
export function solutionText(item: MathItem): string {
  switch (item.kind) {
    case 'num':
    case 'multi':
      return [item.q, ...stepLines(item).map((l, i) => `${i + 1}) ${l}`), item.note ?? ''].filter(Boolean).join('\n');
    case 'choice':
    case 'judge':
      return [item.q, `答案：${item.kind === 'judge' ? (item.answer ? '正确' : '错误') : LETTERS[item.answer]} —— ${item.why}`].join('\n');
    case 'lab':
      return '';
  }
}

export const NEUTRAL_EXPECTED = '提交后查看解析';

/** 关卡构建器：items → runtime(JSON) + tests（判题规格进 stdin；expected 用中性文案，避免泄露答案）
 *  lang 默认 'math'；求职谈判课（career）复用同一套练习条目与判题 */
export function mkLevel(
  module: ModuleId, order: number, id: string, title: string, difficulty: Difficulty, xp: number,
  goals: string[], brief: string, task: string, items: MathItem[], hints: [string, string, string],
  lang: 'math' | 'career' = 'math',
): Level {
  return {
    id,
    lang,
    module,
    order,
    title,
    difficulty,
    xp,
    goals,
    brief,
    task,
    runtime: JSON.stringify({ items }),
    tests: items
      .filter((it) => it.kind !== 'lab')
      .map((it) => ({ name: it.title, stdin: JSON.stringify(it.check), expected: NEUTRAL_EXPECTED })) as TestCase[],
    hints,
    solution: items
      .filter((it) => it.kind !== 'lab')
      .map((it) => `【${it.title}】\n${solutionText(it)}`)
      .join('\n\n'),
  };
}
