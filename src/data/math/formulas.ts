/**
 * 实用数学 · 公式库与步骤求解器
 *
 * 设计原则：**答案不手敲**。每道计算题只声明「已知量 + 计算步骤」，
 * 答案、解析、判题容差全部由这里统一求出；交互实验台（MathLab）也复用同一批公式。
 * 独立校验：scripts/verify-math.mjs 用另一套「从原理出发」的实现重算每个步骤
 * （如：分段求和验速算扣除数、逐月模拟还款验月供、令 NPV=0 验 IRR），
 * 并把解析里展示的算式当作一道新题重新求值、与答案比对。
 */

/* ================= 数值工具 ================= */

/** 十进制意义上的四舍五入（先消掉二进制浮点误差再取整，避免 2.675 → 2.67） */
export function roundNum(x: number, dp = 0): number {
  const f = 10 ** dp;
  return Math.round(Number((x * f).toFixed(8))) / f;
}

/** 展示用：按 dp 位四舍五入并去掉末尾多余的 0（负号统一用数学减号 "−"，不出现 "-0"） */
export function trimNum(x: number, dp = 2): string {
  if (!Number.isFinite(x)) return String(x);
  const s = (roundNum(x, dp) || 0).toFixed(dp);
  const t = s.includes('.') ? s.replace(/\.?0+$/, '') : s;
  return t.startsWith('-') ? `−${t.slice(1)}` : t;
}

const g = (v: number): string => trimNum(v, 6);

/** 判分容差：答案保留 dp 位小数时，凡能四舍五入到该值的输入都算对 */
export function tolFor(dp: number): number {
  return 0.5 * 10 ** -dp + 1e-9;
}

/**
 * 结果是「百分数」的两种口径：
 * - '%'：结果是**比值**（0.225），展示与判分用百分数数值（22.5）
 * - 'pct'：结果本身已经是**百分数数值**（22.5，如"每期费率 0.6 × 12 期"），展示只补 % 号、不再乘 100
 */
const isPctUnit = (unit?: string): boolean => unit === '%' || unit === 'pct';

function fmtUnit(v: number, unit?: string, dp = 10): string {
  const s = trimNum(v, dp);
  if (!unit) return s;
  return isPctUnit(unit) ? `${s}%` : `${s} ${unit}`;
}

/* ================= 法定口径（写明出处，见各关知识讲解） ================= */

/**
 * 个人所得税 · 综合所得年度税率表（全年应纳税所得额）
 * 依据《中华人民共和国个人所得税法》个人所得税税率表一
 */
export const TAX_BRACKETS: ReadonlyArray<{ lower: number; upper: number; rate: number; quick: number }> = [
  { lower: 0, upper: 36000, rate: 0.03, quick: 0 },
  { lower: 36000, upper: 144000, rate: 0.1, quick: 2520 },
  { lower: 144000, upper: 300000, rate: 0.2, quick: 16920 },
  { lower: 300000, upper: 420000, rate: 0.25, quick: 31920 },
  { lower: 420000, upper: 660000, rate: 0.3, quick: 52920 },
  { lower: 660000, upper: 960000, rate: 0.35, quick: 85920 },
  { lower: 960000, upper: Infinity, rate: 0.45, quick: 181920 },
];

/**
 * 全年一次性奖金 · 按月换算后的综合所得税率表（用 奖金 ÷ 12 的商查表）
 * 依据国税发〔2005〕9 号（速算扣除数 = 年度表速算扣除数 ÷ 12）
 */
export const BONUS_BRACKETS: ReadonlyArray<{ lower: number; upper: number; rate: number; quick: number }> = [
  { lower: 0, upper: 3000, rate: 0.03, quick: 0 },
  { lower: 3000, upper: 12000, rate: 0.1, quick: 210 },
  { lower: 12000, upper: 25000, rate: 0.2, quick: 1410 },
  { lower: 25000, upper: 35000, rate: 0.25, quick: 2660 },
  { lower: 35000, upper: 55000, rate: 0.3, quick: 4410 },
  { lower: 55000, upper: 80000, rate: 0.35, quick: 7160 },
  { lower: 80000, upper: Infinity, rate: 0.45, quick: 15160 },
];

/** 月计薪天数 =（365 − 104）÷ 12 = 21.75（人社部发〔2025〕2 号；它取代了已废止的劳社部发〔2008〕3 号，数值未变） */
export const PAID_DAYS_PER_MONTH = 21.75;

function bracketOf(table: typeof TAX_BRACKETS, x: number): { lower: number; upper: number; rate: number; quick: number; index: number } {
  const t = Math.max(0, x);
  const idx = table.findIndex((b) => t <= b.upper);
  const i = idx === -1 ? table.length - 1 : idx;
  return { ...table[i], index: i + 1 };
}

const rangeText = (b: { lower: number; upper: number }): string =>
  b.lower === 0 ? `不超过 ${b.upper} 元` : Number.isFinite(b.upper) ? `超过 ${b.lower} 元至 ${b.upper} 元` : `超过 ${b.lower} 元`;

/* ================= 公式 ================= */

/** 综合所得全年应纳税额（速算扣除数法） */
export function taxAnnual(taxable: number): number {
  const b = bracketOf(TAX_BRACKETS, taxable);
  return taxable <= 0 ? 0 : taxable * b.rate - b.quick;
}

/** 全年一次性奖金单独计税的应纳税额 */
export function taxBonus(bonus: number): number {
  const b = bracketOf(BONUS_BRACKETS, bonus / 12);
  return bonus <= 0 ? 0 : bonus * b.rate - b.quick;
}

/**
 * 年终奖「多发少得」的无效区间 (左端点, 右端点)：
 * 刚跨入高一档时税后收入反而下降，直到右端点才追平左端点的税后收入（两端点本身不在区间内）
 */
export function bonusTrapRanges(): Array<{ from: number; to: number }> {
  const out: Array<{ from: number; to: number }> = [];
  for (let i = 0; i < BONUS_BRACKETS.length - 1; i++) {
    const edge = BONUS_BRACKETS[i].upper; // 该档上限（按月）→ 年奖金额
    const bonusEdge = edge * 12;
    const next = BONUS_BRACKETS[i + 1];
    const netAtEdge = bonusEdge - taxBonus(bonusEdge);
    // 解 bonus × (1 − 税率) + 速算扣除数 = 档点处的税后所得
    const to = (netAtEdge - next.quick) / (1 - next.rate);
    if (to > bonusEdge) out.push({ from: bonusEdge, to });
  }
  return out;
}

export function monthlyRate(annualPct: number): number {
  return annualPct / 100 / 12;
}

/** 等额本息月供：A = P·i·(1+i)^n ÷ ((1+i)^n − 1) */
export function pmt(principal: number, annualPct: number, months: number): number {
  const i = monthlyRate(annualPct);
  if (i === 0) return principal / months;
  const f = (1 + i) ** months;
  return (principal * i * f) / (f - 1);
}

/** 等额本金：第 k 期（1 起）还款额 = 本金 ÷ n + 剩余本金 × i */
export function equalPrincipalPayment(principal: number, annualPct: number, months: number, k: number): number {
  const i = monthlyRate(annualPct);
  const per = principal / months;
  return per + (principal - (k - 1) * per) * i;
}

/** 等额本金总利息 = P·i·(n+1) ÷ 2 */
export function equalPrincipalInterest(principal: number, annualPct: number, months: number): number {
  return principal * monthlyRate(annualPct) * (months + 1) / 2;
}

/**
 * 等额分期的真实年化利率（内部收益率 IRR，年化按复利 (1+r)^12 − 1）
 * 手续费按初始本金 × 费率 × 期数 全额计收，每期还款 = 本金 ÷ n + 手续费
 */
export function irrFlat(feePctPerPeriod: number, periods: number): number {
  const pay = (1 + (feePctPerPeriod / 100) * periods) / periods;
  const npv = (r: number): number => {
    let s = 0;
    for (let k = 1; k <= periods; k++) s += pay / (1 + r) ** k;
    return s - 1;
  };
  let lo = 0;
  let hi = 1;
  for (let it = 0; it < 200; it++) {
    const mid = (lo + hi) / 2;
    if (npv(mid) > 0) lo = mid;
    else hi = mid;
  }
  return (1 + (lo + hi) / 2) ** 12 - 1;
}

/** 等额分期真实年化的每期利率（irrFlat 的"未年化"形态，实验台展示用） */
export function irrFlatPerPeriod(feePctPerPeriod: number, periods: number): number {
  return (1 + irrFlat(feePctPerPeriod, periods)) ** (1 / 12) - 1;
}

export function nCk(n: number, k: number): number {
  let r = 1;
  for (let i = 1; i <= k; i++) r = (r * (n - k + i)) / i;
  return r;
}

/** 实际利率（购买力的真实增长）= (1 + 名义年利率) ÷ (1 + 通胀率) − 1，返回比值 */
export function realRate(nominalPct: number, inflationPct: number): number {
  return (1 + nominalPct / 100) / (1 + inflationPct / 100) - 1;
}

/**
 * 经济补偿的年限 N（《劳动合同法》第四十七条）：每满 1 年计 1；6 个月以上不满 1 年的按 1 年计；
 * 不满 6 个月的计 0.5（"以上"含本数：恰满 6 个月即计 1）
 */
export function severanceYears(years: number, months: number): number {
  const total = years * 12 + months;
  const rest = total % 12;
  return Math.floor(total / 12) + (rest >= 6 ? 1 : rest > 0 ? 0.5 : 0);
}

/**
 * 经济补偿金额（含高收入封顶规则，《劳动合同法》第四十七条第二款）：
 * 月工资高于"当地上年度职工月平均工资 × 3"时，按三倍计，且年限最高 12 年；否则不封顶
 */
export function severancePay(nYears: number, avgSalary: number, capLine: number): { base: number; yearsUsed: number; amount: number; capped: boolean } {
  const capped = avgSalary > capLine;
  const base = capped ? capLine : avgSalary;
  const yearsUsed = capped ? Math.min(nYears, 12) : nYears;
  return { base, yearsUsed, amount: yearsUsed * base, capped };
}

/**
 * 期权到期时每份的盈亏：买方 = 到期内在价值 − 权利金，卖方 = 权利金 − 到期内在价值
 * （认购内在价值 = max(标的价 − 行权价, 0)；认沽 = max(行权价 − 标的价, 0)）
 */
export function optionPnl(kind: 'call' | 'put', side: 'long' | 'short', spot: number, strike: number, premium: number): number {
  const intrinsic = kind === 'call' ? Math.max(0, spot - strike) : Math.max(0, strike - spot);
  return side === 'long' ? intrinsic - premium : premium - intrinsic;
}

/** 单位换算系数（精确值以国际定义为准，见 units 关知识讲解） */
export const UNIT = {
  lbToG: 453.59237,
  ozToG: 28.349523125,
  inchToCm: 2.54,
  mileToKm: 1.609344,
  nauticalMileToM: 1852,
  acreToM2: 4046.8564224,
  sqftToM2: 0.09290304,
  usGalToL: 3.785411784,
  muToM2: 2000 / 3,
} as const;

/* ================= 运算注册表 ================= */

export type OpName =
  | 'add' | 'sub' | 'mul' | 'div'
  | 'of' | 'grow' | 'shrink'
  | 'fromGross' | 'fromCost'
  | 'discount' | 'compound' | 'effRate' | 'realRate' | 'pvAnnuity' | 'pmt' | 'epPay' | 'epInterest' | 'irrFlat' | 'dblYears' | 'cagr'
  | 'taxAnnual' | 'taxBonus' | 'seniority' | 'severance'
  | 'nCk' | 'median'
  | 'ratio' | 'divPct'
  | 'round' | 'ceil' | 'floor' | 'max' | 'min';

export interface OpDef {
  /** 操作数 → 结果（自然单位：比率类运算返回比值，展示为 % 时再 × 100） */
  fn: (a: number[]) => number;
  /** 简单运算的连接符 */
  symbol?: string;
  /**
   * 复杂运算的算式中段。d[i] 是第 i 个操作数的展示串：普通数直接是数字；
   * 若它引用了一个百分数步骤，则带 % 号（如 "30%"）—— 这样 "30% − 22.22%" 不会显示成 "0.3 − 0.2222"
   */
  show?: (a: number[], d: string[]) => string;
  /** 解析里补充说明（如适用哪一档税率） */
  note?: (a: number[]) => string;
}

const pct = (x: number): string => `${g(x)}%`;
/** 第 i 个操作数按百分数展示：已是 "30%" 就原样用，否则补 % 号 */
const pp = (d: string[], i: number): string => (d[i].endsWith('%') ? d[i] : `${d[i]}%`);

export const OPS: Record<OpName, OpDef> = {
  add: { symbol: '+', fn: (a) => a.reduce((s, x) => s + x, 0) },
  sub: { symbol: '−', fn: ([x, y]) => x - y },
  mul: { symbol: '×', fn: (a) => a.reduce((s, x) => s * x, 1) },
  div: { symbol: '÷', fn: ([x, y]) => x / y },

  /* ---- 百分数（pct 参数是百分数数值：20 表示 20%） ---- */
  of: { fn: ([base, p]) => (base * p) / 100, show: (_a, d) => `${d[0]} × ${pp(d, 1)}` },
  grow: { fn: ([base, p]) => base * (1 + p / 100), show: (_a, d) => `${d[0]} × (1 + ${pp(d, 1)})` },
  shrink: { fn: ([base, p]) => base * (1 - p / 100), show: (_a, d) => `${d[0]} × (1 − ${pp(d, 1)})` },
  fromGross: { fn: ([gross, p]) => gross / (1 + p / 100), show: (_a, d) => `${d[0]} ÷ (1 + ${pp(d, 1)})` },
  fromCost: { fn: ([cost, p]) => cost / (1 - p / 100), show: (_a, d) => `${d[0]} ÷ (1 − ${pp(d, 1)})` },

  /* ---- 钱的时间价值 ---- */
  discount: {
    fn: ([fv, p, n]) => fv / (1 + p / 100) ** n,
    show: (_a, d) => `${d[0]} ÷ (1 + ${pp(d, 1)})^${d[2]}`,
  },
  compound: {
    fn: ([pv, p, n]) => pv * (1 + p / 100) ** n,
    show: (_a, d) => `${d[0]} × (1 + ${pp(d, 1)})^${d[2]}`,
  },
  effRate: {
    fn: ([p, m]) => (1 + p / 100 / m) ** m - 1,
    show: (_a, d) => `(1 + ${pp(d, 0)} ÷ ${d[1]})^${d[1]} − 1`,
  },
  /* ---- 实际利率 = (1 + 名义) ÷ (1 + 通胀) − 1（返回比值） ---- */
  realRate: {
    fn: ([nominal, inflation]) => realRate(nominal, inflation),
    show: (_a, d) => `(1 + ${pp(d, 0)}) ÷ (1 + ${pp(d, 1)}) − 1`,
  },
  pvAnnuity: {
    fn: ([a, p, n]) => {
      const r = p / 100;
      return r === 0 ? a * n : (a * (1 - (1 + r) ** -n)) / r;
    },
    show: (_a, d) => `${d[0]} × [1 − (1 + ${pp(d, 1)})^(−${d[2]})] ÷ ${pp(d, 1)}`,
  },
  pmt: {
    fn: ([principal, annual, n]) => pmt(principal, annual, n),
    show: (a, d) => {
      const i = g(a[1] / 12);
      return `${d[0]} × ${i}% × (1 + ${i}%)^${d[2]} ÷ [(1 + ${i}%)^${d[2]} − 1]`;
    },
    note: ([, annual]) => `月利率 = ${pct(annual)} ÷ 12`,
  },
  irrFlat: {
    fn: ([fee, n]) => irrFlat(fee, n),
    show: (_a, d) =>
      `解方程 Σ 每期还款 ÷ (1 + r)^k = 本金（每期还款 = 本金 × (1 + ${pp(d, 0)} × ${d[1]}) ÷ ${d[1]}，k = 1…${d[1]}），再算 (1 + r)^12 − 1`,
    note: ([fee, n]) => `解得每期利率 r ≈ ${trimNum(irrFlatPerPeriod(fee, n) * 100, 4)}%`,
  },
  /* ---- 等额本金：第 k 期还款、总利息（调用经性质校验的库函数，不手工拼步骤链） ---- */
  epPay: {
    fn: ([principal, annual, n, k]) => equalPrincipalPayment(principal, annual, n, k),
    show: (a, d) => {
      const [principal, annual, , k] = a;
      const i = pct(annual / 12);
      return k === 1
        ? `${d[0]} ÷ ${d[2]} + ${d[0]} × ${i}`
        : `${d[0]} ÷ ${d[2]} + (${d[0]} − (${d[3]} − 1) × ${g(principal / a[2])}) × ${i}`;
    },
  },
  epInterest: {
    fn: ([principal, annual, n]) => equalPrincipalInterest(principal, annual, n),
    show: (a, d) => `${d[0]} × ${pct(a[1] / 12)} × (${d[2]} + 1) ÷ 2`,
  },
  dblYears: {
    fn: ([p]) => Math.log(2) / Math.log(1 + p / 100),
    show: (_a, d) => `ln 2 ÷ ln(1 + ${pp(d, 0)})`,
  },
  cagr: {
    fn: ([end, start, n]) => (end / start) ** (1 / n) - 1,
    show: (_a, d) => `(${d[0]} ÷ ${d[1]})^(1 ÷ ${d[2]}) − 1`,
  },

  /* ---- 个税 ---- */
  taxAnnual: {
    fn: ([t]) => taxAnnual(t),
    show: (a, d) => `${d[0]} × ${pct(bracketOf(TAX_BRACKETS, a[0]).rate * 100)} − ${bracketOf(TAX_BRACKETS, a[0]).quick}`,
    note: ([t]) => {
      const b = bracketOf(TAX_BRACKETS, t);
      return `${rangeText(b)}：税率 ${pct(b.rate * 100)}，速算扣除数 ${b.quick}`;
    },
  },
  taxBonus: {
    fn: ([bonus]) => taxBonus(bonus),
    show: (a, d) => `${d[0]} × ${pct(bracketOf(BONUS_BRACKETS, a[0] / 12).rate * 100)} − ${bracketOf(BONUS_BRACKETS, a[0] / 12).quick}`,
    note: ([bonus]) => {
      const b = bracketOf(BONUS_BRACKETS, bonus / 12);
      const eq = Number.isInteger(bonus / 12) ? '=' : '≈';
      return `${g(bonus)} ÷ 12 ${eq} ${trimNum(bonus / 12, 2)}，${rangeText(b)}：税率 ${pct(b.rate * 100)}，速算扣除数 ${b.quick}`;
    },
  },

  /* ---- 经济补偿年限 N：整年 + 余月 → 折算年限（调用库函数，规则见 severanceYears） ---- */
  seniority: {
    fn: ([years, months]) => severanceYears(years, months),
    show: (_a, d) => `${d[0]} 年 ${d[1]} 个月（每满 1 年计 1，余 6 个月及以上计 1，余 1–5 个月计 0.5）`,
    note: () => '《劳动合同法》第四十七条：六个月以上不满一年的，按一年计算；不满六个月的，支付半个月工资',
  },
  /* ---- 经济补偿金额：N × 月工资；月工资高于封顶线（当地社平工资 × 3）时按封顶线计，且年限不超过 12 年 ---- */
  severance: {
    fn: ([nYears, avg, capLine]) => severancePay(nYears, avg, capLine).amount,
    show: (a) => `${g(severancePay(a[0], a[1], a[2]).yearsUsed)} × ${g(severancePay(a[0], a[1], a[2]).base)}`,
    note: (a) => (severancePay(a[0], a[1], a[2]).capped ? '月工资高于封顶线：按三倍计，年限最高 12 年' : '月工资未超过封顶线：不封顶'),
  },

  /* ---- 组合数学 ---- */
  nCk: { fn: ([n, k]) => nCk(n, k), show: (_a, d) => `C(${d[0]}, ${d[1]})` },
  /* ---- 中位数：排序后取正中间（偶数个取中间两个的平均） ---- */
  median: {
    fn: (a) => {
      const s = [...a].sort((x, y) => x - y);
      const m = s.length >> 1;
      return s.length % 2 ? s[m] : (s[m - 1] + s[m]) / 2;
    },
    show: (a, d) => `[${d.map((s, i) => [a[i], s] as const).sort((x, y) => x[0] - y[0]).map((x) => x[1]).join(', ')}] 取正中间`,
  },

  /* ---- 百分数数值 → 小数（45 → 0.45） ---- */
  ratio: { fn: ([p]) => p / 100, show: (_a, d) => pp(d, 0) },
  /* ---- a ÷ b%（稀释：溶质 ÷ 目标浓度；反推：毛利 ÷ 毛利率） ---- */
  divPct: { fn: ([a, p]) => a / (p / 100), show: (_a, d) => `${d[0]} ÷ ${pp(d, 1)}` },

  /* ---- 取整与比较 ---- */
  round: { fn: ([x, dp]) => roundNum(x, dp), show: (a, d) => `${d[0]}（四舍五入到 ${a[1]} 位小数）` },
  ceil: { fn: ([x]) => Math.ceil(x - 1e-9), show: (_a, d) => `${d[0]}（向上取整）` },
  floor: { fn: ([x]) => Math.floor(x + 1e-9), show: (_a, d) => `${d[0]}（向下取整）` },
  max: { fn: ([x, y]) => Math.max(x, y), show: (_a, d) => `max(${d[0]}, ${d[1]})` },
  min: { fn: ([x, y]) => Math.min(x, y), show: (_a, d) => `min(${d[0]}, ${d[1]})` },
};

/* ================= 步骤求解器 ================= */

/** 步骤结果展示/判分的修饰信息 */
export interface StepTail {
  /**
   * 结果单位。
   * - '%'：结果是**比值**（0.225），展示与判分用百分数数值（22.5）
   * - 'pct'：结果本身已经是**百分数数值**（22.5，如"每期费率 0.6 × 12 期"），展示只补 % 号、不再乘 100
   * - 其他：展示时跟在数字后面（如 '元'）
   */
  unit?: string;
  /** 保留小数位（默认 2） */
  dp?: number;
}

/**
 * 一个计算步骤：[这一步算的是什么, 运算名, 操作数, 修饰]
 * 操作数可以是：数字 / given 里的变量名 / '#n'（引用第 n 步的未舍入结果）
 */
export type StepInput = readonly [
  label: string,
  op: OpName,
  args: readonly (number | string)[],
  tail?: StepTail,
];

export interface StepResult {
  label: string;
  op: OpName;
  /** 解析里的算式中段（如 "299 − 210"） */
  expr: string;
  /** 补充说明（如适用税率） */
  note?: string;
  /** 未舍入的自然值（unit 为 % 时仍是比值，如 0.2977） */
  raw: number;
  /** 展示/判分值（unit 为 % 时是百分数数值，如 29.77），已按 dp 四舍五入 */
  value: number;
  unit?: string;
  dp: number;
  /** 结果是否恰好等于展示值（决定解析里写 "=" 还是 "≈"） */
  exact: boolean;
  /** 解析里的一整行 */
  line: string;
}

export function solve(given: Record<string, number>, steps: StepInput[]): StepResult[] {
  const out: StepResult[] = [];
  for (const [label, op, args, tail] of steps) {
    const def = OPS[op];
    if (!def) throw new Error(`未知运算：${op}`);
    const nums = args.map((a): number => {
      if (typeof a === 'number') return a;
      if (/^#\d+$/.test(a)) {
        const r = out[Number(a.slice(1))];
        if (!r) throw new Error(`步骤「${label}」引用了尚不存在的结果 ${a}`);
        return r.raw;
      }
      const v = given[a];
      if (v === undefined) throw new Error(`步骤「${label}」引用了不存在的已知量：${a}`);
      return v;
    });
    const raw = def.fn(nums);
    if (!Number.isFinite(raw)) throw new Error(`步骤「${label}」的计算结果不是有限数`);
    const unit = tail?.unit;
    const dp = tail?.dp ?? 2;
    const shown = unit === '%' ? raw * 100 : raw;
    const value = roundNum(shown, dp);
    const exact = Math.abs(value - shown) <= 1e-9 * Math.max(1, Math.abs(shown));
    // 操作数的展示串：引用了百分数步骤的操作数带上 % 号（按该步的小数位；未除尽时多显示两位）
    const disp = args.map((a, i): string => {
      const v = nums[i];
      if (typeof a === 'string' && a[0] === '#') {
        const r = out[Number(a.slice(1))];
        if (r && isPctUnit(r.unit)) {
          return `${trimNum(r.unit === '%' ? v * 100 : v, r.exact ? r.dp : r.dp + 2)}%`;
        }
      }
      return g(v);
    });
    // 加减法里只要有一个操作数带 % 号，其余"已知量"操作数也补上 % 号（它们都是百分数数值，如 "3.5% + (−0.2%)"）；
    // 数字字面量不动（如 "1 − 25%" 里的 1 表示整体）
    if ((op === 'add' || op === 'sub') && disp.some((s) => s.endsWith('%'))) {
      args.forEach((a, k) => {
        if (typeof a === 'string' && a[0] !== '#' && !disp[k].endsWith('%')) disp[k] = `${disp[k]}%`;
      });
    }
    // 带负号的百分数操作数加括号，避免 "3.5% + −0.2%" 的歧义
    const shownDisp = disp.map((s) => (s.startsWith('−') && s.endsWith('%') ? `(${s})` : s));
    const expr = def.show ? def.show(nums, shownDisp) : shownDisp.join(` ${def.symbol} `);
    const note = def.note?.(nums);
    const line = `${label} = ${expr} ${exact ? '=' : '≈'} ${fmtUnit(value, unit)}${note ? `（${note}）` : ''}`;
    out.push({ label, op, expr, note, raw, value, unit, dp, exact, line });
  }
  return out;
}

/** 由数值结果生成判题容差内的"标准答案"描述 */
export function answerText(r: StepResult): string {
  return fmtUnit(r.value, r.unit);
}
