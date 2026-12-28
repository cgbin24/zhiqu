import type { EngCheckSpec } from '@/data/english/types';
import type { EngGradeResult } from './english-sim';
import { roundNum } from '../data/math/formulas.ts';

/**
 * 实用数学 · 数值判题（浏览器本地执行，零延迟）
 *
 * 判定哲学：
 * - 只认数值：自动剥离货币符号、单位字样、千分位逗号、全角字符、末尾 %（% 是单位标记，不参与换算）
 * - 支持「1.5万」「3/8」「-5.16」等常见写法（负号写成 −、－、— 也可以）
 * - 把输入按答案的小数位四舍五入再比对：答案保留两位小数 → 凡能舍入到该值的输入都算对，
 *   未舍入的精确值自然也在其中
 */

export function parseNumericInput(raw: unknown): number | null {
  if (typeof raw !== 'string') return null;
  let s = raw.trim();
  if (!s) return null;
  // 全角数字与标点 → 半角
  s = s
    .replace(/[０-９]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xfee0))
    .replace(/[．。]/g, '.')
    .replace(/％/g, '%')
    .replace(/[－—–−]/g, '-')
    .replace(/，/g, ',');
  s = s.replace(/\s+/g, '').replace(/^[≈=]+|^约/g, '');
  s = s.replace(/[¥￥$]/g, '').replace(/元$/, '');
  // 万 / 亿 后缀
  let scale = 1;
  const sm = s.match(/([万亿])$/);
  if (sm) {
    scale = sm[1] === '万' ? 1e4 : 1e8;
    s = s.slice(0, -1);
  }
  s = s.replace(/%+$/, '');
  if (!s) return null;
  // 千分位：只接受规范的 3 位分组
  if (s.includes(',')) {
    if (!/^[+-]?\d{1,3}(,\d{3})+(\.\d+)?$/.test(s)) return null;
    s = s.replace(/,/g, '');
  }
  const num = String.raw`[+-]?(?:\d+\.?\d*|\.\d+)`;
  const frac = s.match(new RegExp(`^(${num})/(${num})$`));
  let n: number;
  if (frac) {
    const d = Number(frac[2]);
    if (d === 0) return null;
    n = Number(frac[1]) / d;
  } else {
    if (!new RegExp(`^${num}(?:e[+-]?\\d+)?$`).test(s)) return null;
    n = Number(s);
  }
  return Number.isFinite(n) ? n * scale : null;
}

/**
 * 数值题判分（spec 序列化在 TestCase.stdin；answer 为练习面板收集的原始输入）
 *
 * 判定方式：把输入按答案的小数位 dp 做（十进制）四舍五入，再与标准答案比较。
 * - 答案保留两位小数 → 29.765、29.7749、未舍入的精确值都算对（都会舍入到 29.77）
 * - 29.775 会被舍入成 29.78 → 判错（题目要求保留两位小数，它不等于 29.77）
 * 不用「容差 ±0.005」是因为浮点噪声会让边界值 29.775 误过。
 */
export function gradeNumeric(spec: EngCheckSpec, answer: string): EngGradeResult {
  const x = parseNumericInput(answer);
  if (x === null) return { pass: false, note: '没有读到有效数字 —— 只填数值，不用写单位' };
  const dp = typeof spec.dp === 'number' ? spec.dp : 2;
  const rounded = roundNum(x, dp);
  const ok = [spec.value, ...(spec.alt ?? [])]
    .filter((v): v is number => typeof v === 'number')
    .some((v) => Math.abs(rounded - v) <= 1e-9 * Math.max(1, Math.abs(v)));
  return { pass: ok, note: ok ? '计算正确' : '结果不对 —— 检查公式、单位和四舍五入位数' };
}
