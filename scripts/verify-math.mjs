/**
 * 实用数学课程 · 内容独立验证
 *
 * 三道防线：
 *   1. 结构校验：关卡/条目/测试点对齐、id 唯一、题面已知量与 given 一致、步骤标签与运算符一致
 *   2. 答案复算：用「从原理出发」的另一套实现逐步重算每个数值答案
 *      （分段求和验速算扣除数、逐月模拟还款验月供、牛顿法解 NPV = 0 验 IRR、BigInt 阶乘验组合数 …）
 *      并与公式库（src/data/math/formulas.ts）的结果逐位比对
 *   3. 文案算式扫描：把讲解/解析/提示里所有「算式 = 结果」抽出来逐条复算
 *   4. 展示自洽与量级检查：解析里展示的四则算式重新求值后必须等于判分值；百分数结果不得超过 ±1000%；
 *      '%'（比值）与 'pct'（百分数数值）两种单位不得混用
 *   5. 提交路径自测：用标准答案、被扰动的答案、未作答分别走一遍真实判题函数，三者必须分别判对 / 判错 / 判错
 *
 * 已知盲区：复杂运算（月供、IRR 等）的展示公式是文字算式，脚本只复算其数值、不复算其文字，
 * 这部分的展示是否写对依赖人工逐关审读（2026-12 已完成一轮，正是那一轮发现并促成了第 4 道防线）。
 *
 * 用法：
 *   node scripts/verify-math.mjs            # 全部
 *   node scripts/verify-math.mjs shop       # 只验证 id 含该词的关卡
 *
 * 退出码：0 全部通过；1 存在失败。
 */

import { MX_SHOP } from '../src/data/math/shop.ts';
import { MX_PROFIT } from '../src/data/math/profit.ts';
import { MX_TAX } from '../src/data/math/tax.ts';
import { MX_UNITS } from '../src/data/math/units.ts';
import { MX_MONEY } from '../src/data/math/money.ts';
import { MX_RATES } from '../src/data/math/rates.ts';
import { MX_OPTIONS } from '../src/data/math/options.ts';
import { MX_COMP } from '../src/data/math/comp.ts';
import { MX_WORK } from '../src/data/math/work.ts';
import { CJ_MARKET } from '../src/data/career/market.ts';
import { CJ_RESUME } from '../src/data/career/resume.ts';
import { CJ_COMPANY } from '../src/data/career/company.ts';
import { CJ_INTERVIEW } from '../src/data/career/interview.ts';
import { CJ_NEGOTIATE } from '../src/data/career/negotiate.ts';
import { CJ_REVERSE } from '../src/data/career/reverse.ts';
import {
  solve, trimNum, roundNum, tolFor, TAX_BRACKETS, BONUS_BRACKETS, bonusTrapRanges,
} from '../src/data/math/formulas.ts';
import { parseNumericInput, gradeNumeric } from '../src/judge/math-sim.ts';
import { checkEnglishItem } from '../src/judge/english-sim.ts';
import { NEUTRAL_EXPECTED } from '../src/data/math/content.ts';

const filters = process.argv.slice(2).filter((a) => !a.startsWith('--'));
const levels = [...MX_SHOP, ...MX_PROFIT, ...MX_TAX, ...MX_COMP, ...MX_UNITS, ...MX_MONEY, ...MX_RATES, ...MX_OPTIONS, ...MX_WORK, ...CJ_MARKET, ...CJ_RESUME, ...CJ_COMPANY, ...CJ_INTERVIEW, ...CJ_NEGOTIATE, ...CJ_REVERSE];
const targets = filters.length ? levels.filter((l) => filters.some((f) => l.id.includes(f))) : levels;

const errors = [];
const err = (where, msg) => errors.push(`${where}：${msg}`);
const VERBOSE = process.argv.includes('--verbose');
// 未被复算的「= 数字」片段（VERBOSE 时打印，用于检查扫描器有没有漏网）
const skipped = [];
const close = (a, b, rel = 1e-9) =>
  Number.isFinite(a) && Number.isFinite(b) && Math.abs(a - b) <= rel * Math.max(1, Math.abs(a), Math.abs(b));

/* ==========================================================
 * 法定口径表自检（速算扣除数由分段求和反推，不照抄）
 * ========================================================== */

// 个人所得税综合所得年度税率表：只录入「级距上限 + 税率」
const ANNUAL = [
  [36000, 0.03], [144000, 0.1], [300000, 0.2], [420000, 0.25], [660000, 0.3], [960000, 0.35], [Infinity, 0.45],
].map(([upper, rate], i, arr) => ({ lower: i === 0 ? 0 : arr[i - 1][0], upper, rate }));

/** 分段求和：Σ 各级「落在该级区间内的金额 × 该级税率」 */
function taxByBrackets(t) {
  let tax = 0;
  for (const b of ANNUAL) {
    if (t <= b.lower) break;
    tax += (Math.min(t, b.upper) - b.lower) * b.rate;
  }
  return tax;
}

/** 速算扣除数 = 本级下限 × 本级税率 − 更低各级累计税额（令速算公式在级距边界上与分段求和相等） */
function derivedQuick(b) {
  return b.lower * b.rate - taxByBrackets(b.lower);
}

const bonusMonthly = ANNUAL.map((b) => ({ lower: b.lower / 12, upper: b.upper / 12, rate: b.rate }));
/** 年终奖单独计税：用 奖金 ÷ 12 查「按月换算」表，速算扣除数取同档年度速算扣除数 ÷ 12 */
function bonusByBrackets(bonus) {
  const m = bonus / 12;
  const idx = bonusMonthly.findIndex((x) => m <= x.upper);
  const i = idx === -1 ? ANNUAL.length - 1 : idx;
  return bonus <= 0 ? 0 : bonus * ANNUAL[i].rate - derivedQuick(ANNUAL[i]) / 12;
}

TAX_BRACKETS.forEach((b, i) => {
  const ref = ANNUAL[i];
  if (!ref || b.upper !== ref.upper || b.rate !== ref.rate) err('TAX_BRACKETS', `第 ${i + 1} 级级距/税率与法定税率表不一致：${JSON.stringify(b)}`);
  else if (!close(b.quick, derivedQuick(ref), 1e-9)) err('TAX_BRACKETS', `第 ${i + 1} 级速算扣除数 ${b.quick} ≠ 分段求和反推值 ${derivedQuick(ref)}`);
});
BONUS_BRACKETS.forEach((b, i) => {
  const ref = ANNUAL[i];
  if (!ref || b.upper !== ref.upper / 12 || b.rate !== ref.rate) err('BONUS_BRACKETS', `第 ${i + 1} 级与年度表 ÷ 12 不一致`);
  else if (!close(b.quick, derivedQuick(ref) / 12, 1e-9)) err('BONUS_BRACKETS', `第 ${i + 1} 级速算扣除数 ${b.quick} ≠ 年度速算扣除数 ÷ 12（${derivedQuick(ref) / 12}）`);
});
if (Math.abs(tolFor(2) - 0.005) > 1e-8 || Math.abs(tolFor(0) - 0.5) > 1e-8) err('tolFor', '容差推导异常');

// 年终奖无效区间：整数暴力扫描「多发一元、税后反而变少」的全部位置（区间为开区间：两端点税后收入相同）
{
  const nets = (b) => b - bonusByBrackets(b);
  const traps = bonusTrapRanges();
  const inside = (b) => traps.some((r) => b >= r.from && b < r.to);
  let cliffs = 0;
  for (let b = 1; b < 1_200_000; b++) {
    if (nets(b + 1) < nets(b)) {
      cliffs++;
      if (!inside(b)) err('bonusTrapRanges', `奖金 ${b} → ${b + 1} 税后下降，但不在任何无效区间内`);
    }
    // 无效区间内的任一金额，税后都应低于左端点（档点）的税后
    const trap = traps.find((r) => b > r.from && b < r.to);
    if (trap && !(nets(b) < nets(trap.from))) err('bonusTrapRanges', `奖金 ${b} 在无效区间内，税后却不低于档点 ${trap.from} 的税后`);
    // 无效区间之外，税后应不低于同档位各档点的税后
    for (const r of traps) {
      if (b >= r.to && !(nets(b) >= nets(r.from))) { err('bonusTrapRanges', `奖金 ${b} 已越过无效区间右端点，税后仍低于档点 ${r.from} 的税后`); break; }
    }
  }
  if (cliffs !== 6) err('bonusTrapRanges', `扫描到的税后断崖数 = ${cliffs}（应为 6，对应 6 个档位边界）`);
  for (const r of traps) {
    const lastIn = Math.ceil(r.to) - 1;
    const firstOut = Math.ceil(r.to);
    if (!(nets(lastIn) < nets(r.from) && nets(firstOut) >= nets(r.from))) {
      err('bonusTrapRanges', `区间 (${r.from}, ${r.to}) 右端点关系不成立：net(${lastIn}) 应低于 net(${r.from})，net(${firstOut}) 应不低于`);
    }
  }
}

/* ==========================================================
 * 独立实现（与公式库不同的算法路径）
 * ========================================================== */

function bisect(f, target, lo, hi) {
  for (let i = 0; i < 300; i++) {
    const mid = (lo + hi) / 2;
    if (f(mid) < target) lo = mid;
    else hi = mid;
  }
  return (lo + hi) / 2;
}

/** 月供：逐月模拟「余额 = 上月余额 × (1 + i) − 月供」，二分求出令期末余额归零的月供 */
function pmtBySimulation(P, annualPct, n) {
  const i = annualPct / 100 / 12;
  const balanceOf = (A) => {
    let bal = P;
    for (let k = 0; k < n; k++) bal = bal * (1 + i) - A;
    return bal;
  };
  // 月供越高期末余额越低（减函数）：取负号变成增函数再二分
  return bisect((A) => -balanceOf(A), 0, 0, P * (1 + i) ** n + 1);
}

/** IRR：牛顿法迭代解 Σ pay ÷ (1 + r)^k = 1，再按 (1 + r)^12 − 1 年化 */
function irrByNewton(feePct, n) {
  const pay = (1 + (feePct / 100) * n) / n;
  const f = (r) => {
    let s = 0;
    let d = 0;
    for (let k = 1; k <= n; k++) {
      s += pay / (1 + r) ** k;
      d -= (k * pay) / (1 + r) ** (k + 1);
    }
    return [s - 1, d];
  };
  let r = 0.05;
  for (let i = 0; i < 500; i++) {
    const [v, dv] = f(r);
    let next = r - v / dv;
    if (!Number.isFinite(next) || next <= -0.9) next = r / 2;
    const done = Math.abs(next - r) < 1e-15;
    r = next;
    if (done) break;
  }
  return (1 + r) ** 12 - 1;
}

function fact(n) {
  let r = 1n;
  for (let i = 2n; i <= n; i++) r *= i;
  return r;
}

function indepRound(x, dp) {
  const f = 10 ** dp;
  return Math.round((x + 1e-12 * Math.max(1, Math.abs(x))) * f) / f;
}

const INDEP = {
  add: (a) => a.reduce((x, y) => x + y, 0),
  sub: ([a, b]) => a - b,
  mul: (a) => a.reduce((x, y) => x * y, 1),
  div: ([a, b]) => a / b,
  of: ([b, p]) => (b * p) / 100,
  grow: ([b, p]) => b + (b * p) / 100,
  shrink: ([b, p]) => b - (b * p) / 100,
  fromGross: ([x, p]) => x - (x * p) / (100 + p),
  fromCost: ([x, p]) => x / (1 - p / 100),
  discount: ([fv, p, n]) => {
    let v = fv;
    for (let i = 0; i < n; i++) v /= 1 + p / 100;
    return v;
  },
  compound: ([pv, p, n]) => {
    let v = pv;
    for (let i = 0; i < n; i++) v *= 1 + p / 100;
    return v;
  },
  effRate: ([p, m]) => {
    let v = 1;
    for (let i = 0; i < m; i++) v *= 1 + p / 100 / m;
    return v - 1;
  },
  // 实际利率：模拟"100 元钱一年后能买到多少今天的钱"
  realRate: ([nominal, inflation]) => {
    const moneyAfterAYear = 100 * (1 + nominal / 100);
    const priceLevel = 1 + inflation / 100;
    return moneyAfterAYear / priceLevel / 100 - 1;
  },
  pvAnnuity: ([a, p, n]) => {
    let s = 0;
    for (let k = 1; k <= n; k++) s += a / (1 + p / 100) ** k;
    return s;
  },
  pmt: ([P, annual, n]) => pmtBySimulation(P, annual, n),
  // 等额本金：直接按「每月本金 + 剩余本金 × 月利率」逐期求和 / 取第 k 期
  epPay: ([P, annual, n, k]) => P / n + (P - (k - 1) * (P / n)) * (annual / 100 / 12),
  epInterest: ([P, annual, n]) => {
    const i = annual / 100 / 12;
    let total = 0;
    for (let k = 1; k <= n; k++) total += (P - (k - 1) * (P / n)) * i;
    return total;
  },
  irrFlat: ([fee, n]) => irrByNewton(fee, n),
  dblYears: ([p]) => bisect((n) => (1 + p / 100) ** n, 2, 0, 1e4),
  cagr: ([e, s, n]) => bisect((c) => (1 + c) ** n, e / s, -0.999, 100),
  taxAnnual: ([t]) => (t <= 0 ? 0 : taxByBrackets(t)),
  taxBonus: ([b]) => bonusByBrackets(b),
  // 经济补偿年限：逐段扣减（每凑满 12 个月计 1；不足一年的余月：满 6 个月计 1，1–5 个月计 0.5）
  seniority: ([y, m]) => {
    let rest = y * 12 + m;
    let n = 0;
    while (rest >= 12) {
      n += 1;
      rest -= 12;
    }
    return n + (rest === 0 ? 0 : rest >= 6 ? 1 : 0.5);
  },
  // 经济补偿金额：按封顶规则分支计算（月工资高于封顶线 → 按封顶线计且年限 ≤ 12）
  severance: ([nYears, avg, capLine]) => (avg > capLine ? Math.min(nYears, 12) * capLine : nYears * avg),
  nCk: ([n, k]) => Number(fact(BigInt(n)) / fact(BigInt(k)) / fact(BigInt(n - k))),
  median: (a) => {
    // 与公式库不同的路径：用选择排序 + 按奇偶分别处理
    const s = a.slice();
    for (let i = 0; i < s.length; i++) {
      let min = i;
      for (let j = i + 1; j < s.length; j++) if (s[j] < s[min]) min = j;
      [s[i], s[min]] = [s[min], s[i]];
    }
    return s.length % 2 === 1 ? s[(s.length - 1) / 2] : s[s.length / 2 - 1] / 2 + s[s.length / 2] / 2;
  },
  ratio: ([p]) => p * 0.01,
  divPct: ([a, p]) => a / (p * 0.01),
  round: ([x, dp]) => indepRound(x, dp),
  ceil: ([x]) => Math.ceil(x - 1e-9),
  floor: ([x]) => Math.floor(x + 1e-9),
  max: ([a, b]) => Math.max(a, b),
  min: ([a, b]) => Math.min(a, b),
};

/** 步骤标签必须体现该运算的含义 */
const LABEL_WORDS = {
  add: ['+', '＋', '加', '和', '合计', '总共', '共计', '总'],
  sub: ['−', '-', '－', '减', '降', '少', '差', '省', '剩余', '扣除', '扣掉', '便宜'],
  mul: ['×', '*', '乘', '积', '共', '合计', '总'],
  div: ['÷', '/', '平均', '每', '率', '占', '倍', '折合', '换算', '分摊', '单价', '需'],
  divPct: ['÷', '/', '浓度', '率'],
};

/** 独立求值一条步骤链，返回每步的自然值 */
function independentChain(given, steps) {
  const out = [];
  for (const [label, op, args] of steps) {
    if (!(op in INDEP)) throw new Error(`缺少独立实现：${op}`);
    const nums = args.map((a) => {
      if (typeof a === 'number') return a;
      if (typeof a === 'string' && /^#\d+$/.test(a)) {
        const v = out[Number(a.slice(1))];
        if (v === undefined) throw new Error(`步骤「${label}」引用了尚不存在的结果 ${a}`);
        return v;
      }
      if (typeof a === 'string' && Object.hasOwn(given, a)) return given[a];
      throw new Error(`步骤「${label}」操作数无法解析：${a}`);
    });
    out.push(INDEP[op](nums));
  }
  return out;
}

/** 校验一条题目（given + steps）：公式库结果 vs 独立实现，并检查标签与舍入；返回公式库的逐步结果 */
function checkProblem(where, problem) {
  let lib;
  try {
    lib = solve(problem.given, problem.steps);
  } catch (e) {
    err(where, `公式库求解失败：${e.message}`);
    return [];
  }
  let ind;
  try {
    ind = independentChain(problem.given, problem.steps);
  } catch (e) {
    err(where, `独立实现失败：${e.message}`);
    return lib;
  }
  lib.forEach((r, i) => {
    if (!close(r.raw, ind[i])) err(where, `第 ${i + 1} 步「${r.label}」公式库 ${r.raw} ≠ 独立实现 ${ind[i]}`);
    const shown = r.unit === '%' ? ind[i] * 100 : ind[i];
    if (!close(r.value, indepRound(shown, r.dp), 1e-12)) err(where, `第 ${i + 1} 步判分值 ${r.value} ≠ 独立实现 ${indepRound(shown, r.dp)}`);
    if (!Number.isFinite(r.raw)) err(where, `第 ${i + 1} 步出现非有限数`);
    // 第四道防线：解析里展示的算式本身也要对。四则运算的算式是纯算式，把它当一道新题重新求值。
    // 展示串里的 "25%" 按数学含义是 0.25，所以求值结果应等于该步的自然值（'%' 单位步骤的自然值就是比值）；
    // 'pct' 单位的步骤则相反：操作数里的 "0.125%" 表示的是百分数数值 0.125（不是 0.00125），去掉 % 号再求值
    //（展示串里的操作数最多保留 6 位小数，所以用 1e-4 的相对容差）
    if (['add', 'sub', 'mul', 'div'].includes(r.op)) {
      let v = null;
      try {
        v = evalExpr(r.unit === 'pct' ? r.expr.replace(/%/g, '') : r.expr);
      } catch {
        v = null;
      }
      if (v === null) err(where, `第 ${i + 1} 步展示的算式无法求值：「${r.expr}」`);
      else if (Math.abs(v - r.raw) > 1e-4 * Math.max(1, Math.abs(r.raw))) {
        err(where, `第 ${i + 1} 步展示的算式「${r.expr}」求值得 ${trimNum(v, 6)}，与结果 ${trimNum(shown, r.dp)} 对不上`);
      }
    }
    // 量级合理性：本课程的百分数结果不应超过 ±1000%（超过了多半是把百分数数值又乘了一次 100）
    if ((r.unit === '%' || r.unit === 'pct') && Math.abs(r.value) > 1000) {
      err(where, `第 ${i + 1} 步「${r.label}」的百分数结果 ${r.value}% 超出常理，检查单位是 '%'（比值）还是 'pct'（百分数数值）`);
    }
    const words = LABEL_WORDS[r.op];
    if (words) {
      if (!words.some((w) => r.label.includes(w))) err(where, `第 ${i + 1} 步标签「${r.label}」未体现运算 ${r.op} 的含义`);
      // 括号内是别的步骤算好的量，只检查括号外的运算符是否与本步一致
      const topLevel = r.label.replace(/[(（][^)）]*[)）]/g, '');
      for (const [otherOp, sym] of [['add', '+'], ['sub', '−'], ['mul', '×'], ['div', '÷']]) {
        // divPct（a ÷ b%）也是除法；sub 标签里的 '−' 与 sub 对应
        const same = otherOp === r.op
          || (r.op === 'divPct' && otherOp === 'div')
          || (r.op === 'sub' && sym === '−');
        if (!same && topLevel.includes(sym)) err(where, `第 ${i + 1} 步是 ${r.op} 运算，标签却写着「${sym}」：${r.label}`);
      }
    }
  });
  // 带 % 单位的结果，其原始值仍是比值（如 0.2977），展示时才 ×100；
  // 而百分数参数型运算要的是"百分数数值"（如 29.77）—— 把前者喂给后者多半是口径错误
  const PCT_PARAM_INDEX = {
    of: [1], grow: [1], shrink: [1], fromGross: [1], fromCost: [1], discount: [1], compound: [1],
    effRate: [0], realRate: [0, 1], pvAnnuity: [1], pmt: [1], epPay: [1], epInterest: [1], irrFlat: [0], dblYears: [0], divPct: [1],
  };
  problem.steps.forEach(([, op, args], i) => {
    (PCT_PARAM_INDEX[op] ?? []).forEach((ai) => {
      const a = args[ai];
      if (typeof a !== 'string' || !/^#\d+$/.test(a)) return;
      const k = Number(a.slice(1));
      if (lib[k]?.unit === '%') err(where, `第 ${i + 1} 步「${lib[i].label}」把第 ${k + 1} 步（带 % 单位，原始值是比值）当作百分数数值使用 —— 口径不一致`);
    });
  });
  // 百分数口径检查（人工审读曾发现 "72 ÷ 10 = 720%" 这类错误：结果是百分数数值却标成了比值 '%'）：
  //  - '%' 单位的四则运算步骤，字面量操作数只能是 0、1 或"时间刻度"常数（12 / 30 / 360 / 365 / 366，用于日利率、月利率的年化折算）；
  //    出现别的字面量，说明算的本来就是百分数数值，应标 'pct'
  //  - 本题里被当作"百分数数值"使用的 given（百分数参数位、'pct' 步骤的操作数），不得再出现在 '%' 单位的四则运算步骤里
  //  - 'pct' 单位的四则运算步骤，不得引用 '%' 单位的步骤（那是比值）
  const PLAIN_OPS = new Set(['add', 'sub', 'mul', 'div', 'min', 'max', 'median']);
  const TIME_SCALE = new Set([0, 1, 12, 30, 360, 365, 366]);
  const isRef = (a) => typeof a === 'string' && /^#\d+$/.test(a);
  const pctNumberGivens = new Set();
  problem.steps.forEach(([, op, args, tail]) => {
    if (tail?.unit === 'pct') args.forEach((a) => { if (!isRef(a) && Object.hasOwn(problem.given, a)) pctNumberGivens.add(a); });
    (PCT_PARAM_INDEX[op] ?? []).forEach((ai) => {
      const a = args[ai];
      if (!isRef(a) && Object.hasOwn(problem.given, a)) pctNumberGivens.add(a);
    });
  });
  problem.steps.forEach(([label, op, args, tail], i) => {
    if (!PLAIN_OPS.has(op) || !lib[i]) return;
    args.forEach((a) => {
      if (tail?.unit === '%') {
        if (typeof a === 'number' && !TIME_SCALE.has(a)) {
          err(where, `第 ${i + 1} 步「${label}」带 % 单位却含字面量 ${a} —— 如果算的是百分数数值（如 72 ÷ 年数），单位应写 'pct'`);
        }
        if (!isRef(a) && pctNumberGivens.has(a)) {
          err(where, `第 ${i + 1} 步「${label}」把百分数数值 ${a} 当成普通量做四则运算后标了 % 单位 —— 结果会多乘 100，单位应写 'pct'`);
        }
      }
      if (tail?.unit === 'pct' && isRef(a) && lib[Number(a.slice(1))]?.unit === '%') {
        err(where, `第 ${i + 1} 步「${label}」是百分数数值步骤，却引用了比值步骤 ${a}`);
      }
    });
  });
  return lib;
}

/** 判题规格必须等于「独立值按小数位舍入」，且未舍入的精确值本身也能被判对 */
function checkNumericSpec(where, spec, libStep, independentRaw) {
  const dp = spec.dp ?? 2;
  const shown = libStep.unit === '%' ? independentRaw * 100 : independentRaw;
  const want = indepRound(shown, dp);
  if (!close(spec.value, want, 1e-12) && !(spec.alt ?? []).some((a) => close(a, want, 1e-12))) {
    err(where, `判题答案 ${spec.value} ≠ 独立复算 ${want}`);
  }
  // 精确值必须被接受（gradeNumeric：输入按 dp 舍入后与答案比较）
  if (!close(indepRound(shown, dp), spec.value, 1e-12)) err(where, `精确值 ${shown} 按 ${dp} 位舍入得 ${indepRound(shown, dp)}，与判题答案 ${spec.value} 不符`);
}

/** 题面必须写明 given 里的每个已知量（数字原样 / 带千分位 / 折或百分数换算） */
function checkGivenInQuestion(where, item) {
  const q = item.q;
  for (const [name, v] of Object.entries(item.problem.given)) {
    const cands = new Set([String(v), trimNum(v, 8), String(v).replace(/\B(?=(\d{3})+(?!\d))/g, ',')]);
    if (Number.isInteger(v)) {
      cands.add(String(v / 10));
      cands.add(String(v / 100));
    }
    if (Math.abs(v) < 1) cands.add(String(v * 100));
    if (![...cands].some((c) => c !== '' && q.includes(c))) err(where, `题面里找不到已知量 ${name} = ${v}`);
  }
}

const COMPARE_FMT = {
  money: (v, dp) => `${trimNum(v, dp)} 元`,
  pct: (v, dp) => `${trimNum(v, dp)}%`,
  plain: (v, dp) => trimNum(v, Math.max(dp, 2)),
};

/* ==========================================================
 * 文案算式扫描：抽出全部「算式 = 结果」逐条复算
 * ========================================================== */

function evalExpr(str) {
  const s = str
    .replace(/，/g, ',').replace(/[−－]/g, '-').replace(/×/g, '*').replace(/÷/g, '/')
    .replace(/＋/g, '+').replace(/（/g, '(').replace(/）/g, ')');
  let i = 0;
  const skip = () => { while (s[i] === ' ') i++; };
  const num = /^(?:\d+(?:,\d{3})*(?:\.\d+)?|\d*\.\d+)/;
  const sum = () => {
    let v = prod();
    skip();
    while (s[i] === '+' || s[i] === '-') {
      const op = s[i++];
      const r = prod();
      v = op === '+' ? v + r : v - r;
      skip();
    }
    return v;
  };
  const prod = () => {
    let v = unary();
    skip();
    while (s[i] === '*' || s[i] === '/') {
      const op = s[i++];
      const r = unary();
      v = op === '*' ? v * r : v / r;
      skip();
    }
    return v;
  };
  const unary = () => {
    skip();
    if (s[i] === '-') { i++; return -unary(); }
    if (s[i] === '+') { i++; return unary(); }
    return pow();
  };
  const pow = () => {
    const base = atom();
    skip();
    if (s[i] === '^') { i++; return base ** unary(); }
    return base;
  };
  const atom = () => {
    skip();
    if (s[i] === '(') {
      i++;
      const v = sum();
      skip();
      if (s[i] !== ')') throw new Error('括号不配对');
      i++;
      return v;
    }
    const m = num.exec(s.slice(i));
    if (!m) throw new Error('不是数字');
    i += m[0].length;
    let v = Number(m[0].replace(/,/g, ''));
    while (s[i] === '%') { v /= 100; i++; }
    return v;
  };
  const v = sum();
  skip();
  if (i !== s.length) throw new Error('多余内容');
  if (!Number.isFinite(v)) throw new Error('非有限数');
  return v;
}

const ALLOWED = /[0-9.,%+\-−－×÷*/^()（）\s]/;

/** 抽取并复算一段文案里的全部「算式 = 结果」，返回复算条数 */
function scanArithmetic(where, text) {
  if (typeof text !== 'string') return 0;
  let count = 0;
  for (let i = 0; i < text.length; i++) {
    if (text[i] !== '=' && text[i] !== '≈') continue;
    let j = i;
    while (j > 0 && ALLOWED.test(text[j - 1])) j--;
    let lhs = text.slice(j, i).trim();
    // 右括号多出：从左侧截掉不成对的片段
    while ((lhs.match(/\)/g) ?? []).length > (lhs.match(/\(/g) ?? []).length) lhs = lhs.slice(lhs.indexOf(')') + 1).trim();
    if (!/[0-9]/.test(lhs)) continue;
    if (!/[+−－×÷*/^]/.test(lhs) && !/\d\s*-\s*\d/.test(lhs)) continue;
    const m = /^\s*[≈=]\s*([−-]?\d[\d,]*(?:\.\d+)?)\s*(%?)/.exec(text.slice(i));
    if (!m) continue;
    let value;
    try {
      value = evalExpr(lhs);
    } catch {
      skipped.push(`${where}：「${lhs} ${text[i]} ${m[1]}」无法求值`);
      continue;
    }
    const rhsText = m[1];
    const rhs = Number(rhsText.replace('−', '-').replace(/,/g, ''));
    const decimals = (rhsText.split('.')[1] ?? '').length;
    const shown = m[2] === '%' ? value * 100 : value;
    count++;
    if (VERBOSE) console.log(`    [算式] ${where}：「${lhs} ${text[i]} ${rhsText}${m[2]}」`);
    if (Math.abs(shown - rhs) > 0.5 * 10 ** -decimals + 1e-9) {
      err(where, `文案算式不成立：「${lhs} ${text[i]} ${rhsText}${m[2]}」（复算得 ${trimNum(shown, 6)}）`);
    }
  }
  return count;
}

/* ==========================================================
 * 主流程
 * ========================================================== */

const seenItemIds = new Set();
const seenLevelIds = new Set();
let itemCount = 0;
let numericCount = 0;
let scannedExprs = 0;

for (const level of targets) {
  const tag = `${level.module}/${level.id}`;
  if (seenLevelIds.has(level.id)) err(tag, '关卡 id 重复');
  seenLevelIds.add(level.id);
  if (level.lang !== 'math' && level.lang !== 'career') err(tag, 'lang 既不是 math 也不是 career');
  if (level.tests.length === 0) err(tag, '没有测试点');
  if (!Array.isArray(level.hints) || level.hints.length !== 3) err(tag, '提示不是 3 条');
  if (level.goals.length === 0 || !level.brief || !level.task) err(tag, '目标/知识/任务缺失');
  scannedExprs += scanArithmetic(`${tag} · 知识讲解`, level.brief);
  scannedExprs += scanArithmetic(`${tag} · 任务`, level.task);
  level.goals.forEach((g) => { scannedExprs += scanArithmetic(`${tag} · 目标`, g); });
  level.hints.forEach((h) => { scannedExprs += scanArithmetic(`${tag} · 提示`, h); });

  let items;
  try {
    items = JSON.parse(level.runtime).items;
  } catch {
    err(tag, 'runtime 不是合法 JSON');
    continue;
  }
  const scored = items.filter((it) => it.kind !== 'lab');
  if (scored.length !== level.tests.length) err(tag, `测试点数 ${level.tests.length} ≠ 判分条目数 ${scored.length}`);
  if (level.tests.some((t) => t.hidden)) err(tag, '数学关不使用隐藏测试点');
  if (level.tests.some((t) => t.expected !== NEUTRAL_EXPECTED)) err(tag, '测试点 expected 不是中性文案（会泄露答案）');

  level.tests.forEach((t, i) => {
    const item = scored[i];
    if (!item) return;
    let spec;
    try {
      spec = JSON.parse(t.stdin);
    } catch {
      err(tag, `第 ${i + 1} 个测试点 stdin 不是合法 JSON`);
      return;
    }
    if (spec.itemId !== item.id) err(tag, `第 ${i + 1} 个测试点的 itemId 与条目不一致`);
    if (t.name !== item.title) err(tag, `第 ${i + 1} 个测试点名称与条目标题不一致`);
    const where = `${tag} · ${item.title}`;
    if (seenItemIds.has(item.id)) err(where, '条目 id 重复');
    seenItemIds.add(item.id);
    itemCount++;
    scannedExprs += scanArithmetic(`${where} · 题面`, item.q);

    if (item.kind === 'choice' || item.kind === 'judge') {
      scannedExprs += scanArithmetic(`${where} · 解析`, item.why);
      const idx = item.kind === 'judge' ? (item.answer ? 0 : 1) : item.answer;
      if (spec.answer !== String(idx)) err(where, `判题规格答案 ${spec.answer} 与条目 answer 不一致`);
      if (item.kind === 'choice' && (!Number.isInteger(item.answer) || item.answer < 0 || item.answer >= item.options.length)) err(where, 'answer 下标越界');
    }
    if (item.note) scannedExprs += scanArithmetic(`${where} · 备注`, item.problem ? item.note : item.note);

    if (item.problem) {
      checkGivenInQuestion(where, item);
      const lib = checkProblem(where, item.problem);
      const ind = independentChain(item.problem.given, item.problem.steps);
      if (item.kind === 'num') {
        const k = item.answerStep ?? lib.length - 1;
        if (!lib[k]) err(where, 'answerStep 越界');
        else {
          checkNumericSpec(where, item.check, lib[k], ind[k]);
          numericCount++;
        }
        (item.altSteps ?? []).forEach((a) => {
          if (!lib[a] || !(item.check.alt ?? []).includes(lib[a].value)) err(where, `alt 步骤 ${a} 的值未进入判题备选答案`);
        });
      }
      if (item.kind === 'multi') {
        if (item.check.mode !== 'multi') err(where, 'multi 条目判题规格不是 multi');
        if (item.check.subs?.length !== item.blanks.length) err(where, '空的数量与子规格数量不一致');
        item.blanks.forEach((b, bi) => {
          const sub = item.check.subs?.[bi];
          if (!sub) return;
          if (sub.ref !== b.label) err(where, `第 ${bi + 1} 个空的标签与子规格 ref 不一致`);
          if (lib[b.step]) {
            checkNumericSpec(where, sub, lib[b.step], ind[b.step]);
            // 备选答案（如"先舍入再乘"的另一种口径）必须对应某一步的计算结果
            for (const a of sub.alt ?? []) {
              if (a === sub.value) err(where, `第 ${bi + 1} 个空的备选答案与主答案重复`);
              if (!lib.some((r) => r.value === a)) err(where, `第 ${bi + 1} 个空的备选答案 ${a} 不对应任何计算步骤`);
            }
            numericCount++;
          }
        });
      }
    }
    if (item.compare) {
      if (!item.given) err(where, '算式型选择题缺少 given');
      const given = item.given ?? {};
      checkGivenInQuestion(where, { q: item.q, problem: { given } });
      const vals = item.compare.options.map((chain, ci) => {
        const lib = solve(given, chain);
        const ind = independentChain(given, chain);
        lib.forEach((r, i) => {
          if (!close(r.raw, ind[i])) err(where, `选项 ${'ABCD'[ci]} 步骤链第 ${i + 1} 步公式库 ${r.raw} ≠ 独立实现 ${ind[i]}`);
        });
        const last = lib[lib.length - 1];
        const shown = last.unit === '%' ? ind[ind.length - 1] * 100 : ind[ind.length - 1];
        return { value: indepRound(shown, last.dp), dp: last.dp };
      });
      let best = 0;
      vals.forEach((v, i) => {
        if (item.compare.rule === 'min' ? v.value < vals[best].value : v.value > vals[best].value) best = i;
      });
      if (best !== item.answer) err(where, `算式型选择题 answer = ${item.answer}，独立复算应为 ${best}`);
      if (vals.some((v, i) => i !== best && v.value === vals[best].value)) err(where, '选项出现并列最值');
      vals.forEach((v, i) => {
        const txt = COMPARE_FMT[item.compare.fmt](v.value, v.dp);
        if (!item.why.includes(txt)) err(where, `解析里缺少选项 ${'ABCD'[i]} 的计算结果「${txt}」`);
      });
    }
  });
}

/* ---------- 数值判题器自测 ---------- */
{
  const cases = [
    ['29.77', 29.77], ['29.77%', 29.77], [' 1,234.5 ', 1234.5], ['１２．５', 12.5], ['1.5万', 15000], ['3/8', 0.375],
    ['-5.16', -5.16], ['¥ 89 元', 89], ['≈12.5', 12.5], ['1e3', 1000], ['２０％', 20], ['－3', -3], ['2亿', 2e8],
    ['0.005', 0.005], ['1250', 1250],
    ['abc', null], ['1,23', null], ['12元/个', null], ['', null], [null, null], ['12..3', null], ['1/0', null],
  ];
  for (const [input, want] of cases) {
    const got = parseNumericInput(input);
    if (want === null ? got !== null : !close(got, want, 1e-12)) err('parseNumericInput', `${JSON.stringify(input)} → ${got}（应为 ${want}）`);
  }
  const spec = { mode: 'numeric', value: 29.77, tol: tolFor(2) };
  for (const s of ['29.77', '29.765', '29.7749', '29.76588628762542', ' 29.77 % ', '29.7700', '２９.７７']) {
    if (!gradeNumeric(spec, s).pass) err('gradeNumeric', `应判对却被判错：${JSON.stringify(s)}`);
  }
  for (const s of ['29.764', '29.775', '0.2977', '29,7', '', 'abc', '29.77 元/件']) {
    if (gradeNumeric(spec, s).pass) err('gradeNumeric', `应判错却被判对：${JSON.stringify(s)}`);
  }
}

/* ---------- 提交路径自测：走真实的判题函数（judgeLevel → checkEnglishItem → gradeNumeric） ---------- */
{
  const withUnit = (spec) => `${spec.value}${spec.unit === '%' || spec.unit === 'pct' ? '%' : ''}`;
  let accepted = 0;
  let rejected = 0;
  let emptyRejected = 0;
  for (const level of targets) {
    const items = JSON.parse(level.runtime).items.filter((it) => it.kind !== 'lab');
    const good = {};
    const bad = {};
    for (const it of items) {
      if (it.kind === 'num') {
        good[it.id] = withUnit(it.check);
        bad[it.id] = String(roundNum(it.check.value + 2 * 10 ** -(it.check.dp ?? 2), it.check.dp ?? 2));
      } else if (it.kind === 'multi') {
        good[it.id] = JSON.stringify(it.check.subs.map(withUnit));
        // 只扰动第一个空：按答案小数位加"两个末位"（既超出舍入容差，也不会撞上备选答案）
        bad[it.id] = JSON.stringify(it.check.subs.map((s, i) => {
          const dp = s.dp ?? 2;
          return i === 0 ? String(roundNum(s.value + 2 * 10 ** -dp, dp)) : withUnit(s);
        }));
      } else {
        good[it.id] = it.check.answer;
        bad[it.id] = it.kind === 'judge' ? (it.check.answer === '0' ? '1' : '0') : String((Number(it.check.answer) + 1) % it.options.length);
      }
    }
    level.tests.forEach((t, i) => {
      const where = `${level.id} · ${items[i].title}`;
      if (checkEnglishItem(t.stdin, JSON.stringify(good)).pass) accepted++;
      else err(where, '用标准答案提交，真实判题函数却判错');
      if (!checkEnglishItem(t.stdin, JSON.stringify(bad)).pass) rejected++;
      else err(where, '答案被扰动后，真实判题函数仍然判对');
      if (!checkEnglishItem(t.stdin, '{}').pass) emptyRejected++;
      else err(where, '未作答却被判对');
    });
  }
  console.log(`提交路径自测：${accepted} 个测试点用标准答案全部通过；${rejected} 个被扰动的答案、${emptyRejected} 个未作答全部被判错`);
}

/* ---------- 法定口径指纹：关卡全文里必须出现的"关键事实"片段（逐条对照官方原文录入，防止日后改文案时改丢） ---------- */
const STATUTORY_MARKERS = {
  // 《劳动合同法》第四十七、四十六、四十、四十八、八十七条
  'mx-comp-1': ['第四十六条', '第四十七条', '第四十条', '提前三十日', '额外支付一个月工资', '第四十八条', '第八十七条', '不再另付经济补偿', '第三十七条', '第三十九条'],
  'mx-comp-2': ['第四十七条', '六个月以上不满一年', '不满六个月'],
  'mx-comp-3': ['第二十七条', '应得工资', '奖金、津贴和补贴', '不满 12 个月', '最低工资标准'],
  'mx-comp-4': ['第四十七条', '上年度职工月平均工资三倍', '最高不超过 12 年'],
  'mx-comp-5': ['第四十条', '第二十条', '上一个月的工资', '协商一致解除', '2N'],
  'mx-comp-6': ['第四十八条', '第八十七条', '第二十五条', '不再支付经济补偿', '自用工之日起计算'],
  'mx-comp-7': ['第十九条', '三个月以上不满一年', '一年以上不满三年', '三年以上固定期限和无固定期限', '只能约定一次', '第十五条', '80%', '最低工资标准', '第八十三条', '试用期满月工资'],
  'mx-comp-8': ['第八十二条', '超过一个月不满一年', '满一个月的次日', '满一年的前一日', '第七条', '第八十五条', '50% 以上 100% 以下', '逾期不支付', '安排加班不支付加班费', '第三十六条', '30%', '最低工资标准', '第二十四条', '二年'],
  'mx-comp-9': ['第三条', '5 天', '10 天', '15 天', '第四条', '第五条', '第十二条', '300%', '第十条', '200%', '第十一条', '21.75'],
  // 《住房公积金管理条例》第三次修订（国务院令第 844 号，2026-08-10 公布，2026-09-20 施行）
  'mx-tax-6': ['〈住房公积金管理条例〉第十八条', '国务院令第 844 号', '2026 年 9 月 20 日起施行', '**不得低于**', '5%', '国家规定的最高缴存比例', '条例第三条', '第二十四条', '支付房租'],
  // 《人民币存贷款利率管理规定》（中国人民银行令〔2026〕第 5 号）、人民银行公告〔2019〕15 号 / 〔2024〕11 号
  'mx-rate-1': ['中国人民银行令〔2026〕第 5 号', '2027 年 3 月 21 日', '第二十条', '第十九条', '日利率 × 365', '月利率 × 12', '第五条', '活期存款利率计息', '财税〔2008〕132 号'],
  'mx-rate-2': ['公告〔2019〕第 15 号', '每月 20 日', '全国银行间同业拆借中心', '1 年期', '5 年期以上', '1 个基点', '0.01%', '公告〔2024〕第 11 号', '加点可为负值', '重定价周期', '已同时废止'],
  // 最高法民间借贷规定（2020 年第二次修正）、《民法典》第六百七十条
  'mx-rate-3': ['第二十五条', '四倍', '第一条', '不适用', '第六百七十条', '不得预先在本金中扣除', '实际借款数额', '第十八条', '公告〔2021〕第 3 号'],
  'mx-rate-4': ['证监基金字〔2005〕42 号', '每万份基金净收益', '七日年化收益率', '365', '不是承诺收益'],
  // 《存款保险条例》（国务院令第 660 号）
  'mx-rate-5': ['国务院令第 660 号', '2015 年 5 月 1 日', '第五条', '50 万元', '合并计算', '清算财产中受偿', '第十九条'],
  // 股权激励个税：财政部 税务总局公告 2023 年第 25 号、财税〔2005〕35 号、财税〔2016〕101 号
  'mx-opt-5': ['2023 年第 25 号', '2027 年 12 月 31 日', '全额单独适用综合所得税率表', '财税〔2005〕35 号', '合并', '财税〔2016〕101 号'],
  'mx-opt-3': ['保证金', '适当性', '50 万元'],

  /* ---------- 求职谈判课：数据出处指纹（只认已打开原文核对过的数字与出处） ---------- */
  'cj-market-1': ['30,903', '169', '80% of respondents', '至少一小时', '73%', 'n = 10,926', '87%', '48%', '低风险、容易验证', '16%', '60%', 'Stack Overflow', '不是中国开发者的代表性样本', 'using or planning to use'],
  'cj-market-2': ['22–25', '19%', '15%', 'ADP', '2026 年 8 月 12 日', 'reduced hiring of young workers rather than increased separations', 'Experienced workers show no comparable gap', '65%', '76%', '25%', '工程岗位只下降 11%', '12 家美国', '2026 年 6 月', 'SignalFire', 'failed to materialize'],
  'cj-market-3': ['国发〔2025〕11 号', '2025 年 8 月 21 日', '2027 年', '70%', '2030 年', '90%', '新一代智能终端、智能体等应用普及率', '不是"AI 技术普及率"'],
  'cj-market-4': ['2024 年 7 月 31 日', '19 个新职业', '28 个新工种', '生成式人工智能系统应用员', '新华网'],
  'cj-market-5': ['2026 届', '1270', '2027 届', '1299', '教育部', '48 万'],
  // 世界经济论坛《Future of Jobs Report 2027》（2026 年 12 月）：只认从官方 PDF 文字层核过的数字
  'cj-market-6': ['Future of Jobs Report 2027', '2026 年 12 月', '1,568', '28 个行业、55 个经济体', '2026 年 5–9 月', '2,400 多万名员工', '500 人以上', '小企业和非正规部门不在范围内', '不是已经发生的事实', '40% 的核心技能', '上一版调查为 39%', '36 人', '31 人', '19 人', '14 人', '上一版为 11 人', 'Employer views diverge on the future of programming skills', '全栈工程师 32%', 'Web 开发者 −22%', '软件测试员 −16%', '工作经历 64%', '学历 23%', '45%', '49%', '41%', '66%', '29%'],
  'cj-resume-3': ['Stack Overflow 2026', '48%', '低风险、容易验证'],

  /* ---------- 求职谈判课：法定口径指纹（《劳动合同法》《民法典》《个人信息保护法》《就业促进法》等） ---------- */
  'cj-resume-5': ['第二十六条第一款第一项', '以欺诈', '第三十九条第五项', '无效'],
  'cj-interview-3': ['第二十六条', '第三十九条'],
  'cj-company-3': ['第六十六条', '临时性、辅助性、替代性', '人社部令第 22 号', '2014 年 3 月 1 日', '第四条', '10%', '第六十三条', '同工同酬'],
  'cj-company-5': ['第九条', '不得扣押劳动者的居民身份证和其他证件', '以其他名义向劳动者收取财物', '第八十四条', '五百元以上二千元以下', '人力资源社会保障部令第 44 号', '2021 年 3 月 1 日', '不得向劳动者收取押金', '第十五条', '合法、真实', '第十条', '一个月内', '第五十八条', '三十日内', '第十九条', '无需缴纳社会保险费', '无效', '12333'],
  'cj-company-6': ['教高〔2026〕1 号', '2026 年 2 月 14 日', '同时废止', '教高函〔2019〕12 号', '严禁委托中介机构或者个人代为组织和管理学生实习工作', '不得违规向学生收取费用', '押金、培训费、管理费', '不得扣押学生财物和证件', '不得向学生另行收取或从学生实习报酬中抵扣', '劳部发〔1995〕309 号', '在校生利用业余时间勤工助学，不视为就业，未建立劳动关系，可以不签订劳动合同', '勤工助学', '第十条', '一个月内', '49%'],
  'cj-interview-4': ['第十九条', '三个月以上不满一年的，试用期不得超过一个月', '一年以上不满三年的，不得超过二个月', '不得超过六个月', '只能约定一次试用期', '第二十条', '百分之八十', '第二十五条', '第二十二条', '不得超过用人单位提供的培训费用', '尚未履行部分所应分摊', '第十七条', '第三十七条', '提前三十日书面通知'],
  'cj-interview-5': ['第十三条', '第十四条', '充分知情的前提下自愿、明确作出', '第二十八条', '生物识别', '医疗健康', '金融账户', '行踪轨迹', '第二十九条', '单独同意', '第三十条', '第八条', '与劳动合同直接相关', '第二十七条', '不得以性别为由拒绝录用妇女', '第六十二条', '人社部发〔2019〕17 号', '不得询问妇女婚育情况', '妊娠测试', '不得将限制生育作为录用条件', '不得差别化地提高对妇女的录用标准'],
  'cj-interview-6': ['第二十六条第一款第一项', '以欺诈手段', '第三十九条第五项', '无效'],
  'cj-interview-7': ['《劳动合同法》第二十三条', '商业秘密', '86,400', '73%', '48%', '容易验证', '约束', '推测'],
  'cj-negotiate-7': ['《劳动合同法》第十六条', '各执一份', '《劳动合同法》第八十一条', '未将劳动合同文本交付劳动者的', '《劳动合同法》第三十五条', '试用期不成立', '《劳动合同法》第十条', '二倍的工资', '《社会保险法》第五十八条', '《住房公积金管理条例》第十五条', '2026 年 9 月 20 日起施行', '国务院令第 262 号', '2026 年 8 月 10 日', '不得低于职工上一年度月平均工资的 5%', '不得高于国家规定的最高缴存比例', '第二个月开始缴存', '都属于职工个人所有', '不得逾期缴存或者少缴', '第二十四条', '支付房租', '装修自住住房', '支付自住住房物业费', '自愿缴存'],
  'cj-negotiate-1': ['《住房公积金管理条例》第三条', '归职工个人所有'],
  'cj-negotiate-3': ['第二十六条第一款第一项', '以欺诈手段'],
  'cj-negotiate-4': ['第二十三条', '第二十四条', '不得超过二年', '按月给予经济补偿', '第三十六条', '30%', '21.75'],
  'cj-negotiate-5': ['第四百七十二条', '要约是希望与他人订立合同的意思表示', '内容具体确定', '经受要约人承诺', '第四百七十九条', '承诺是受要约人同意要约的意思表示', '第五百条', '恶意进行磋商', '故意隐瞒与订立合同有关的重要事实', '违背诚信原则', '第十七条', '劳动报酬', '社会保险', '不构成法律意见'],
  'cj-reverse-3': ['第十七条', '第十九条', '第二十五条', '第十条', '一个月内', '第五十八条', '三十日内', '第十九条', '录用条件', '第三十九条第一项', '第四十八条', '第八十七条', '第五条', '调解', '仲裁', '向人民法院提起诉讼', '第二十七条', '一年', '12333'],
};
let markerCount = 0;
for (const level of targets) {
  const markers = STATUTORY_MARKERS[level.id];
  if (!markers) continue;
  const haystack = [level.brief, level.hints.join('\n'), level.solution].join('\n');
  for (const m of markers) {
    markerCount++;
    if (!haystack.includes(m)) err(`${level.module}/${level.id}`, `法定口径指纹缺失：全文中找不到「${m}」`);
  }
}

/* ---------- 过期表述黑名单：这些说法曾出现在课程里（或网上广泛流传），后来核实已过时；除非同句注明"已废止 / 已取代 / 旧"，否则不得再出现 ---------- */
const STALE_PHRASES = [
  { phrase: '上限由各城市确定', okIf: null },                      // 公积金缴存比例上限：2026-09-20 起为"国家规定的最高缴存比例"（条例第十八条）
  { phrase: '劳社部发〔2008〕3 号', okIf: /废止|取代/ },            // 月计薪天数 21.75 的现行依据是人社部发〔2025〕2 号
  { phrase: '〔2019〕第 16 号', okIf: /废止|取代/ },                // 房贷利率定价的现行依据是人民银行公告〔2024〕第 11 号
  { phrase: 'Future of Jobs Report 2025', okIf: /上一版|此前|旧/ }, // 现行版是 2026 年 12 月出版的《Future of Jobs Report 2027》
  { phrase: '每天工作时间不得超过 8 小时', okIf: /废止|旧|2019/ },  // 本科实习的 2019 年意见已被教高〔2026〕1 号废止
  { phrase: '多数公司有内推机制', okIf: null },                     // 过度概括，已改为"不少公司设有…各家不同"
];
let staleChecked = 0;
for (const level of targets) {
  let items = [];
  try { items = JSON.parse(level.runtime).items; } catch { /* 结构检查已另行报错 */ }
  const haystack = [level.brief, level.hints.join('\n'), level.solution, JSON.stringify(items)].join('\n');
  for (const { phrase, okIf } of STALE_PHRASES) {
    staleChecked++;
    let at = haystack.indexOf(phrase);
    let bad = false;
    while (at >= 0) {
      const window = haystack.slice(Math.max(0, at - 60), at + phrase.length + 60);
      if (!okIf || !okIf.test(window)) bad = true;
      at = haystack.indexOf(phrase, at + phrase.length);
    }
    if (bad) err(`${level.module}/${level.id}`, `过期表述「${phrase}」出现时没有同时注明它已废止 / 被取代`);
  }
}

/* ---------- 法名与条号登记表：关卡全文里每一处"《法名》第 X 条"都必须在这里登记过（防止张冠李戴）。
             新增法名或条号之前，先打开现行原文核对，再来登记 ---------- */
const KNOWN_ARTICLES = Object.fromEntries(Object.entries({
  '劳动合同法': '第八条 第九条 第十条 第十六条 第十七条 第十九条 第二十条 第二十二条 第二十三条 第二十四条 第二十五条 第二十六条 第三十五条 第三十七条 第三十八条 第三十九条 第四十条 第四十六条 第四十七条 第四十八条 第六十三条 第六十六条 第八十一条 第八十二条 第八十三条 第八十四条 第八十五条 第八十七条',
  '劳动合同法实施条例': '第六条 第十五条 第二十条 第二十五条 第二十七条',
  '劳动法': '第四十四条',
  '社会保险法': '第五十三条 第五十八条',
  '劳动争议调解仲裁法': '第五条 第二十七条',
  '就业促进法': '第二十七条 第六十二条',
  '个人信息保护法': '第十三条 第二十八条',
  '个人所得税法': '第二条',
  '民法典': '第四百七十二条 第四百七十九条 第五百条 第六百七十条',
  '住房公积金管理条例': '第三条 第十五条 第十八条',
  '劳务派遣暂行规定': '第四条',
  '工伤保险条例': '第十条',
  '职工带薪年休假条例': '第三条',
  '企业职工带薪年休假实施办法': '第四条 第十条',
  '最高人民法院关于审理劳动争议案件适用法律问题的解释（一）': '第三十六条',
  '最高人民法院关于审理劳动争议案件适用法律问题的解释（二）': '第七条',
  '人民币存贷款利率管理规定': '第五条 第十八条',
}).map(([law, arts]) => [law, new Set(arts.split(' '))]));
let citationChecked = 0;
for (const level of targets) {
  let items = [];
  try { items = JSON.parse(level.runtime).items; } catch { /* 已另行报错 */ }
  const haystack = [level.brief, level.hints.join('\n'), level.solution, JSON.stringify(items)].join('\n');
  for (const m of haystack.matchAll(/《([^》]{2,40})》\s*(第[零〇一二三四五六七八九十百千0-9]+条)/g)) {
    citationChecked++;
    const known = KNOWN_ARTICLES[m[1]];
    if (!known) err(`${level.module}/${level.id}`, `「${m[0]}」：法名「${m[1]}」没有登记，先核对原文再到 KNOWN_ARTICLES 登记`);
    else if (!known.has(m[2])) err(`${level.module}/${level.id}`, `「${m[0]}」：条号 ${m[2]} 没有登记，先核对原文再到 KNOWN_ARTICLES 登记`);
  }
}

/* ---------- 报告 ---------- */
if (VERBOSE) {
  console.log(`\n未能求值而跳过的算式（${skipped.length} 条）：`);
  for (const s of skipped) console.log(`    ? ${s}`);
}
console.log(`练习类课程（实用数学 + 求职谈判）：共 ${targets.length} 关，判分条目 ${itemCount} 个（数值空 ${numericCount} 个），复算文案算式 ${scannedExprs} 条，法定口径指纹 ${markerCount} 条，过期表述检查 ${staleChecked} 条，法名条号登记检查 ${citationChecked} 处`);
if (errors.length > 0) {
  console.log(`\n✗ 发现 ${errors.length} 处问题${errors.length > 40 ? '（仅列出前 40 处）' : ''}：`);
  for (const e of errors.slice(0, 40)) console.log(`  - ${e}`);
  process.exit(1);
}
console.log('✓ 法定口径表、结构、全部数值答案、文案算式均通过独立复算');
