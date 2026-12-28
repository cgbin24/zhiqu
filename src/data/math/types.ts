import type { EngAnswers, EngCheckSpec } from '@/data/english/types';
import type { StepInput } from './formulas';

/**
 * 实用数学课程 · 练习题数据模型
 *
 * 核心思想：**答案不手敲**。
 * 每道计算题 = 已知量（given）+ 计算步骤（steps）。步骤只写「运算名 + 操作数」，
 * 答案、解析、判题容差全部由公式库（formulas.ts）统一求出，题面由 given 插值生成 ——
 * 题面数字、计算过程、判题答案三者同源，不会出现"题面写 299、答案按 399 算"的情况。
 * 独立校验见 scripts/verify-math.mjs（另一套实现重算每个答案）。
 */

export interface MathProblem {
  /** 题面已知量（名称 → 数值）；百分数一律用「百分数数值」存（如 20 表示 20%） */
  given: Record<string, number>;
  steps: StepInput[];
}

/** 多空题的一个空 */
export interface MathBlank {
  label: string;
  /** 取第几步的结果作为答案 */
  step: number;
  unit?: string;
  dp: number;
}

/** 选择题的算式依据：各选项的计算过程 + 取最值规则（验证脚本据此核对 answer 下标） */
export interface MathCompare {
  rule: 'min' | 'max';
  /** 与 options 一一对应的步骤链（共用题目的 given） */
  options: StepInput[][];
  /** 每个选项的展示格式（验证脚本与练习组件共用） */
  fmt: 'money' | 'pct' | 'plain';
}

/** 实用数学课的交互实验台（component: MathLab） */
export type MathLabKind =
  | 'unitPrice'    // 单价比价器
  | 'discount'     // 折扣 / 满减叠加
  | 'margin'       // 毛利 · 毛利率 · 加成率
  | 'breakeven'    // 盈亏平衡
  | 'vat'          // 含税价 / 不含税价
  | 'cumTax'       // 个税累计预扣
  | 'bonus'        // 年终奖无效区间
  | 'loan'         // 等额本息 / 等额本金
  | 'compound'     // 复利增长
  | 'irr'          // 分期真实年化
  | 'severance'    // 离职经济补偿（N / N+1 / 2N）
  | 'optionPayoff' // 期权到期盈亏
  | 'deposit';     // 存款利息

/** 求职谈判课的交互工具（component: CareerLab） */
export type CareerLabKind =
  | 'resumeCheck'   // 简历体检清单
  | 'skillBet'      // 换行 / 扩技能的决策账
  | 'funnel'        // 求职漏斗
  | 'companyCheck'  // 公司核查清单
  | 'offerCompare'  // 年总包与税后对比
  | 'salaryAsk';    // 期望薪资推算

/** 交互实验台种类：练习条目通用，由课程决定渲染哪一套 */
export type LabKind = MathLabKind | CareerLabKind;

export type MathItem =
  /** 单空计算题：答案取最后一步（或 answerStep 指定的步骤） */
  | {
      kind: 'num'; id: string; title: string; q: string; problem: MathProblem;
      unit?: string; dp: number; answerStep?: number;
      /** 同样判对的其他步骤下标（如"先四舍五入再乘"与"不舍入直接乘"两种口径） */
      altSteps?: number[];
      note?: string;
      check: EngCheckSpec;
    }
  /** 多空计算题：一道题多个问，答案为对齐的 JSON 数组 */
  | {
      kind: 'multi'; id: string; title: string; q: string; problem: MathProblem;
      blanks: MathBlank[]; note?: string;
      check: EngCheckSpec;
    }
  /** 单选题（compare 存在时 answer 由算式得出并校验，given 为各选项步骤链共用的已知量） */
  | {
      kind: 'choice'; id: string; title: string; q: string; options: string[]; answer: number;
      why: string; compare?: MathCompare; given?: Record<string, number>;
      check: EngCheckSpec;
    }
  /** 判断题 */
  | {
      kind: 'judge'; id: string; title: string; q: string; answer: boolean; why: string;
      check: EngCheckSpec;
    }
  /** 交互实验台：不参与判分 */
  | { kind: 'lab'; id: string; title: string; lab: LabKind };

export interface MathRuntime {
  items: MathItem[];
}

export type { EngAnswers, EngCheckSpec };
