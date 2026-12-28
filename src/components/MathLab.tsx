/**
 * 实用数学 · 交互实验台（MathLab）
 *
 * 每个实验台对应课程里的一个知识点：拖动滑块 / 切换选项，关键数字与图表实时变化。
 * 所有计算都调用 src/data/math/formulas.ts 里经过独立验证的公式函数 —— 实验台不另写一套算法，
 * 保证"实验台读数 = 关卡答案"。数据均为教学假设，不对应任何真实产品报价。
 */
import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { FlaskConical, Plus, Minus } from 'lucide-react';
import type { MathLabKind } from '@/data/math/types';
import {
  BONUS_BRACKETS, TAX_BRACKETS, bonusTrapRanges, equalPrincipalInterest, equalPrincipalPayment,
  irrFlat, irrFlatPerPeriod, optionPnl, pmt, severancePay, severanceYears, taxAnnual, taxBonus, trimNum,
} from '@/data/math/formulas.ts';

/* ================= 展示工具 ================= */

const n = (x: number, dp = 2): string => trimNum(x, dp);
/** 比值 → 百分数 */
const pc = (r: number, dp = 2): string => `${trimNum(r * 100, dp)}%`;
const yuan = (x: number, dp = 2): string => `¥${trimNum(x, dp)}`;
const clamp = (v: number, min: number, max: number): number => Math.min(max, Math.max(min, v));
const snap = (v: number, step: number): number => Number((Math.round(v / step) * step).toFixed(8));

export const LAB_META: Record<MathLabKind, { title: string; desc: string }> = {
  unitPrice: { title: '单价比价器', desc: '不同规格换算到同一单位再比，大包装不一定划算' },
  discount: { title: '折扣叠加计算器', desc: '打折、满减、两种叠加顺序的实付与实际折扣率' },
  margin: { title: '毛利与利润率', desc: '同一个利润，除以成本和除以售价是两个数字' },
  breakeven: { title: '盈亏平衡', desc: '边际贡献、保本销量与利润线' },
  vat: { title: '价税分离计算器', desc: '含税价、不含税价与税额的换算' },
  cumTax: { title: '个税累计预扣模拟', desc: '全年个税前低后高是怎么来的' },
  bonus: { title: '年终奖与无效区间', desc: '多发一元、少拿几千的断崖在哪里' },
  loan: { title: '房贷对比', desc: '等额本息与等额本金的月供、总利息、剩余本金' },
  compound: { title: '复利增长', desc: '单利与复利随时间拉开的差距' },
  irr: { title: '分期真实年化', desc: '手续费率 ≠ 年利率，用 IRR 还原真实成本' },
  severance: { title: '离职经济补偿计算器', desc: 'N、N+1、2N 分别怎么算' },
  optionPayoff: { title: '期权到期盈亏', desc: '买入 / 卖出 × 认购 / 认沽的盈亏曲线' },
  deposit: { title: '存款利息计算器', desc: '本金、利率、存期与计息天数口径' },
};

/* ================= 基础控件 ================= */

export function LabFrame({ formula, note, children }: { formula: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div>
      <div className="mb-3 flex items-start gap-2 text-[11px] text-slate-400">
        <FlaskConical size={14} className="mt-0.5 shrink-0 text-rose-300" />
        <span>{formula}</span>
      </div>
      <div className="space-y-3">{children}</div>
      {note && (
        <div className="mt-3 rounded-lg border border-rose-500/20 bg-rose-500/8 px-3 py-2 text-xs leading-relaxed text-slate-300">
          {note}
        </div>
      )}
    </div>
  );
}

export function Panel({ title, children, className = '' }: { title?: string; children: ReactNode; className?: string }) {
  return (
    <div className={`rounded-xl border border-night-700 bg-night-950/50 p-3 ${className}`}>
      {title && <div className="mb-2 text-[11px] font-bold uppercase tracking-wider text-slate-500">{title}</div>}
      {children}
    </div>
  );
}

interface FieldProps {
  label: string;
  unit?: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (v: number) => void;
  /** 滑块两端刻度的展示（如"5 年"） */
  fmt?: (v: number) => string;
}

/** 滑块 + 可直接输入的数字框（实验台既要"慢慢拖"，也要能精确填到题目里的数） */
export function Field({ label, unit, value, min, max, step, onChange, fmt }: FieldProps) {
  const [text, setText] = useState(String(value));
  const [focused, setFocused] = useState(false);
  useEffect(() => {
    if (!focused) setText(String(trimNum(value, 6)));
  }, [value, focused]);
  const commit = (raw: string) => {
    const v = Number(raw);
    if (raw.trim() !== '' && Number.isFinite(v)) onChange(snap(clamp(v, min, max), step));
  };
  return (
    <div>
      <div className="mb-1 flex items-center justify-between gap-2">
        <span className="text-xs text-slate-400">{label}</span>
        <span className="flex items-baseline gap-1">
          <input
            type="number"
            inputMode="decimal"
            aria-label={label}
            value={text}
            min={min}
            max={max}
            step={step}
            onFocus={() => setFocused(true)}
            onChange={(e) => { setText(e.target.value); commit(e.target.value); }}
            onBlur={() => setFocused(false)}
            className="w-24 rounded-md border border-night-700 bg-night-950 px-1.5 py-0.5 text-right font-mono text-xs font-semibold text-rose-100 outline-none focus:border-rose-500/60"
          />
          {unit && <span className="w-7 text-[11px] text-slate-500">{unit}</span>}
        </span>
      </div>
      <input
        type="range"
        aria-label={label}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(snap(Number(e.target.value), step))}
        className="w-full accent-rose-500"
      />
      <div className="flex justify-between text-[10px] text-slate-600">
        <span>{fmt ? fmt(min) : min}</span>
        <span>{fmt ? fmt(max) : max}</span>
      </div>
    </div>
  );
}

export function Segmented<T extends string | number>({ options, value, onChange }: {
  options: Array<{ value: T; label: string }>;
  value: T;
  onChange: (v: T) => void;
}) {
  return (
    <div className="flex flex-wrap gap-1 rounded-lg border border-night-700 bg-night-900 p-0.5">
      {options.map((o) => (
        <button
          key={String(o.value)}
          onClick={() => onChange(o.value)}
          aria-pressed={o.value === value}
          className={`rounded-md px-2.5 py-1 text-[11px] font-semibold transition-colors ${
            o.value === value ? 'bg-rose-500/20 text-rose-200' : 'text-slate-500 hover:text-slate-300'
          }`}
        >
          {o.label}
        </button>
      ))}
    </div>
  );
}

const TONE = {
  default: 'text-slate-100',
  accent: 'text-rose-300',
  good: 'text-emerald-300',
  warn: 'text-amber-300',
} as const;

export function Stat({ label, value, tone = 'default', sub }: { label: string; value: string; tone?: keyof typeof TONE; sub?: string }) {
  return (
    <div className="rounded-xl border border-night-700 bg-night-950/60 px-3 py-2">
      <div className="text-[11px] text-slate-500">{label}</div>
      <div className={`font-mono text-base font-bold ${TONE[tone]}`}>{value}</div>
      {sub && <div className="text-[11px] text-slate-500">{sub}</div>}
    </div>
  );
}

export function Bars({ data, height = 150, format }: {
  data: Array<{ label: string; value: number; color?: string; hint?: string }>;
  height?: number;
  format?: (v: number) => string;
}) {
  const max = Math.max(1, ...data.map((d) => d.value));
  const fmt = format ?? ((v: number) => trimNum(v, 2));
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {data.map((d, i) => (
        <div key={i} className="flex min-w-0 flex-1 flex-col items-center justify-end gap-1" title={d.hint}>
          <span className="text-[10px] font-mono text-slate-400">{fmt(d.value)}</span>
          <div className="w-full rounded-t" style={{ height: `${(d.value / max) * 62}%`, minHeight: 2, background: d.color ?? '#f43f5e' }} />
          <span className="text-[10px] text-slate-500">{d.label}</span>
        </div>
      ))}
    </div>
  );
}

export interface Series { name: string; points: number[]; color: string; dashed?: boolean }

/** 轻量折线图（SVG）：y 轴自动量程，可选的高亮区间（横轴按点下标） */
export function LineChart({ series, xLabel, yLabel, height = 190, bands }: {
  series: Series[];
  xLabel: (i: number) => string;
  yLabel: (v: number) => string;
  height?: number;
  bands?: Array<{ from: number; to: number; label: string }>;
}) {
  const W = 560;
  const H = height;
  const PL = 58;
  const PR = 10;
  const PT = 10;
  const PB = 24;
  const len = Math.max(2, ...series.map((s) => s.points.length));
  const all = series.flatMap((s) => s.points);
  const lo = Math.min(0, ...all);
  const hi = Math.max(1e-9, ...all);
  const x = (i: number) => PL + (i / (len - 1)) * (W - PL - PR);
  const y = (v: number) => PT + (1 - (v - lo) / (hi - lo)) * (H - PT - PB);
  const path = (pts: number[]) => pts.map((v, i) => `${i === 0 ? 'M' : 'L'}${x(i).toFixed(1)} ${y(v).toFixed(1)}`).join(' ');
  const stops = [0, 0.25, 0.5, 0.75, 1];
  return (
    <div>
      <svg viewBox={`0 0 ${W} ${H}`} className="w-full" role="img" aria-label="折线图">
        {stops.map((t, i) => (
          <g key={i}>
            <line x1={PL} x2={W - PR} y1={y(lo + (hi - lo) * t)} y2={y(lo + (hi - lo) * t)} stroke="#1e293b" />
            <text x={PL - 6} y={y(lo + (hi - lo) * t) + 3} textAnchor="end" fontSize={10} fill="#64748b">{yLabel(lo + (hi - lo) * t)}</text>
          </g>
        ))}
        {bands?.map((b, i) => (
          <rect key={i} x={x(b.from)} y={PT} width={Math.max(2, x(b.to) - x(b.from))} height={H - PT - PB} fill="#fbbf24" opacity={0.22}>
            <title>{b.label}</title>
          </rect>
        ))}
        {lo < 0 && <line x1={PL} x2={W - PR} y1={y(0)} y2={y(0)} stroke="#475569" />}
        {series.map((s) => (
          <path key={s.name} d={path(s.points)} fill="none" stroke={s.color} strokeWidth={2} strokeLinejoin="round" strokeDasharray={s.dashed ? '5 4' : undefined} />
        ))}
        {stops.map((t, i) => (
          <text key={i} x={x(t * (len - 1))} y={H - 6} textAnchor={i === 0 ? 'start' : i === stops.length - 1 ? 'end' : 'middle'} fontSize={10} fill="#64748b">
            {xLabel(Math.round(t * (len - 1)))}
          </text>
        ))}
      </svg>
      <div className="mt-1 flex flex-wrap gap-3 text-[11px] text-slate-400">
        {series.map((s) => (
          <span key={s.name} className="flex items-center gap-1">
            <span className="inline-block h-0.5 w-4 rounded" style={{ background: s.color }} />
            {s.name}
          </span>
        ))}
      </div>
    </div>
  );
}

/* ================= 1. 单价比价器 ================= */

function UnitPriceLab() {
  const [pa, setPa] = useState(12.9);
  const [ga, setGa] = useState(500);
  const [pb, setPb] = useState(23.8);
  const [gb, setGb] = useState(1000);
  const ua = (pa / ga) * 100; // 每 100 g
  const ub = (pb / gb) * 100;
  const cheaper = Math.abs(ua - ub) < 1e-9 ? 0 : ua < ub ? -1 : 1;
  const save = Math.abs(ua - ub);
  const savePct = save / Math.max(ua, ub);
  return (
    <LabFrame formula={`单价 = 价格 ÷ 净含量。两边先换算到同一个单位（这里统一成"每 100 g"）再比较`}>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <Panel title="商品 A">
          <div className="space-y-2">
            <Field label="价格" unit="元" value={pa} min={0.5} max={300} step={0.1} onChange={setPa} />
            <Field label="净含量" unit="g" value={ga} min={10} max={5000} step={10} onChange={setGa} />
          </div>
        </Panel>
        <Panel title="商品 B">
          <div className="space-y-2">
            <Field label="价格" unit="元" value={pb} min={0.5} max={300} step={0.1} onChange={setPb} />
            <Field label="净含量" unit="g" value={gb} min={10} max={5000} step={10} onChange={setGb} />
          </div>
        </Panel>
      </div>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="A 的单价（每 100 g）" value={yuan(ua)} tone={cheaper === -1 ? 'good' : 'default'} sub={`A：${yuan(pa)} ÷ ${n(ga, 0)} g × 100`} />
        <Stat label="B 的单价（每 100 g）" value={yuan(ub)} tone={cheaper === 1 ? 'good' : 'default'} sub={`B：${yuan(pb)} ÷ ${n(gb, 0)} g × 100`} />
      </div>
      <p className="text-xs leading-relaxed text-slate-300">
        {cheaper === 0
          ? '两种规格单价相同，买哪个都一样。'
          : `${cheaper < 0 ? 'A' : 'B'} 更便宜：每 100 g 省 ${n(save)} 元（便宜 ${pc(savePct)}）。同样买 1 kg，A 要花 ${yuan(ua * 10)}，B 要花 ${yuan(ub * 10)}。`}
      </p>
    </LabFrame>
  );
}

/* ================= 2. 折扣叠加计算器 ================= */

function DiscountLab() {
  const [price, setPrice] = useState(400);
  const [fold, setFold] = useState(8);
  const [threshold, setThreshold] = useState(300);
  const [cut, setCut] = useState(40);
  const [mode, setMode] = useState<'discount' | 'coupon' | 'both'>('both');
  const rate = fold / 10;
  const afterDiscount = price * rate;
  const couponUsable = (base: number) => base >= threshold;
  const discountOnly = afterDiscount;
  const couponOnly = couponUsable(price) ? price - cut : price;
  const discountFirst = couponUsable(afterDiscount) ? afterDiscount - cut : afterDiscount;
  const couponFirst = couponUsable(price) ? (price - cut) * rate : afterDiscount;
  const rows: Array<{ name: string; pay: number; usable: boolean }> =
    mode === 'discount'
      ? [{ name: '只打折', pay: discountOnly, usable: true }]
      : mode === 'coupon'
        ? [{ name: '只用满减券', pay: couponOnly, usable: couponUsable(price) }]
        : [
            { name: '先打折、再满减', pay: discountFirst, usable: couponUsable(afterDiscount) },
            { name: '先满减、再打折', pay: couponFirst, usable: couponUsable(price) },
          ];
  const best = rows.reduce((a, r) => (r.pay < a.pay ? r : a), rows[0]);
  return (
    <LabFrame formula={`打 n 折 = 付原价的 n/10；满减券是否可用，按平台规则以"优惠前"或"优惠后"的金额判断门槛（这里按各步计算后的金额判断）`}>
      <Panel title="原价与优惠">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="原价" unit="元" value={price} min={10} max={3000} step={1} onChange={setPrice} />
          <Field label="折扣" unit="折" value={fold} min={1} max={10} step={0.1} onChange={setFold} fmt={(v) => `${trimNum(v, 1)} 折`} />
          <Field label="满减门槛（满）" unit="元" value={threshold} min={50} max={2000} step={10} onChange={setThreshold} />
          <Field label="满减金额（减）" unit="元" value={cut} min={5} max={500} step={5} onChange={setCut} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <Segmented
            value={mode}
            onChange={setMode}
            options={[{ value: 'discount', label: '只打折' }, { value: 'coupon', label: '只用满减券' }, { value: 'both', label: '两种都用' }]}
          />
          {mode === 'both' && <span className="text-[11px] text-slate-500">下面并列展示两种叠加顺序</span>}
        </div>
      </Panel>
      <div className={`grid gap-2 ${rows.length > 1 ? 'grid-cols-1 sm:grid-cols-2' : ''}`}>
        {rows.map((r) => (
          <Panel key={r.name} className={r.pay === best.pay && rows.length > 1 ? 'border-emerald-500/40' : ''}>
            <div className="mb-1 text-xs font-semibold text-slate-300">
              {r.name}
              {!r.usable && <span className="ml-2 rounded bg-amber-500/15 px-1.5 py-0.5 text-[10px] text-amber-300">未达门槛，券用不上</span>}
            </div>
            <div className="grid grid-cols-3 gap-2">
              <Stat label="实付" value={yuan(r.pay)} tone={r.pay === best.pay ? 'good' : 'default'} />
              <Stat label="相当于" value={`${n((r.pay / price) * 10, 2)} 折`} />
              <Stat label="省了" value={yuan(price - r.pay)} sub={pc((price - r.pay) / price)} />
            </div>
          </Panel>
        ))}
      </div>
      <p className="text-xs leading-relaxed text-slate-300">
        {mode === 'both' && discountFirst !== couponFirst
          ? `两种顺序实付相差 ${yuan(Math.abs(couponFirst - discountFirst))} 元：${discountFirst < couponFirst ? '先打折、再满减' : '先满减、再打折'} 更划算。叠加前先看清平台规则写的是哪种顺序。`
          : `当前实付是原价的 ${pc(rows[0].pay / price)}。买得比门槛多越多，满减的实际折扣越接近原价。`}
      </p>
    </LabFrame>
  );
}

/* ================= 3. 毛利与利润率 ================= */

function MarginLab() {
  const [cost, setCost] = useState(70);
  const [price, setPrice] = useState(120);
  const [fold, setFold] = useState(10);
  const profit = price - cost;
  const sale = (price * fold) / 10;
  const profitAfter = sale - cost;
  const costShare = clamp(cost / price, 0, 1);
  return (
    <LabFrame
      formula="利润 = 售价 − 成本；成本利润率 = 利润 ÷ 成本；销售利润率（毛利率）= 利润 ÷ 售价"
      note={price > cost
        ? '售价比成本高时，同一个利润"除以成本"得到的数字更大。听到"利润率 xx%"，先问一句：除以的是成本还是售价？'
        : '售价不高于成本：卖一件亏一件，两种利润率都是负的。'}
    >
      <Panel title="成本、售价与折扣">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="成本" unit="元" value={cost} min={1} max={2000} step={1} onChange={setCost} />
          <Field label="售价（原价）" unit="元" value={price} min={1} max={3000} step={1} onChange={setPrice} />
          <Field label="实际成交折扣" unit="折" value={fold} min={1} max={10} step={0.1} onChange={setFold} fmt={(v) => `${trimNum(v, 1)} 折`} />
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="单件利润" value={yuan(profit)} tone={profit > 0 ? 'good' : 'warn'} sub={`${yuan(price)} − ${yuan(cost)}`} />
        <Stat label="成本利润率（÷ 成本）" value={pc(profit / cost)} tone="accent" sub={cost > 0 ? `${yuan(profit)} ÷ ${yuan(cost)}` : ''} />
        <Stat label="销售利润率（÷ 售价）" value={pc(profit / price)} tone="accent" sub={price > 0 ? `${yuan(profit)} ÷ ${yuan(price)}` : ''} />
        <Stat label={`打 ${n(fold, 1)} 折后的毛利率`} value={pc(profitAfter / sale)} tone={profitAfter >= 0 ? 'default' : 'warn'} sub={`成交价 ${yuan(sale)}`} />
      </div>
      <Panel title="售价的构成">
        <div className="flex h-6 w-full overflow-hidden rounded-md text-[11px] font-semibold">
          {profit >= 0 ? (
            <>
              <div className="grid place-items-center bg-slate-600 text-white" style={{ width: `${costShare * 100}%` }}>成本</div>
              <div className="grid place-items-center bg-rose-500 text-white" style={{ width: `${(1 - costShare) * 100}%` }}>利润</div>
            </>
          ) : (
            <div className="grid w-full place-items-center bg-amber-500/80 text-night-950">亏损 {yuan(-profit)}：成本比售价还高</div>
          )}
        </div>
        <div className="mt-1 flex justify-between text-[11px] text-slate-500">
          <span>成本 {yuan(cost)}</span>
          <span>售价 {yuan(price)}</span>
        </div>
      </Panel>
    </LabFrame>
  );
}

/* ================= 4. 盈亏平衡 ================= */

function BreakevenLab() {
  const [price, setPrice] = useState(15);
  const [vc, setVc] = useState(6);
  const [fixed, setFixed] = useState(18000);
  const cm = price - vc;
  const feasible = cm > 0;
  const be = feasible ? fixed / cm : Infinity;
  const beQty = feasible ? Math.ceil(be - 1e-9) : Infinity;
  const qMax = feasible ? Math.max(Math.ceil(be * 2.2), 50) : 200;
  const profitAt = (q: number) => q * cm - fixed;
  const points = useMemo(() => Array.from({ length: 61 }, (_, i) => profitAt((qMax * i) / 60)), [qMax, cm, fixed]);
  return (
    <LabFrame formula="边际贡献 = 单价 − 单位变动成本；保本销量 = 固定成本 ÷ 边际贡献（向上取整）；利润 = 边际贡献 × 销量 − 固定成本">
      <Panel title="三个滑块">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="单价" unit="元" value={price} min={1} max={300} step={0.5} onChange={setPrice} />
          <Field label="单位变动成本" unit="元" value={vc} min={0} max={300} step={0.5} onChange={setVc} />
          <Field label="每月固定成本" unit="元" value={fixed} min={0} max={300000} step={1000} onChange={setFixed} />
        </div>
      </Panel>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="边际贡献" value={yuan(cm)} tone={feasible ? 'accent' : 'warn'} sub={`${yuan(price)} − ${yuan(vc)}`} />
        <Stat label="保本销量" value={feasible ? `${n(beQty, 0)} 件` : '不存在'} tone={feasible ? 'good' : 'warn'} sub={feasible ? `≈ ${n(be)}` : '卖一件亏一件'} />
        <Stat label="保本营业额" value={feasible ? yuan(beQty * price) : '—'} />
      </div>
      <Panel title="利润线">
        <LineChart
          series={[{ name: '利润', points, color: '#f43f5e' }]}
          xLabel={(i) => `${n((qMax * i) / 60, 0)} 件`}
          yLabel={(v) => trimNum(v, 0)}
        />
      </Panel>
      <p className="text-xs leading-relaxed text-slate-300">
        {feasible
          ? `利润线与横轴的交点就是保本点：卖 ${n(beQty, 0)} 件时利润 = ${yuan(profitAt(beQty))} 元，刚好转正；每多卖一件多赚 ${yuan(cm)}。`
          : '单价不高于单位变动成本，边际贡献不是正数：卖得越多亏得越多，保本点不存在。先提价或降变动成本。'}
      </p>
    </LabFrame>
  );
}

/* ================= 5. 价税分离计算器 ================= */

const VAT_RATES = [
  { value: 13, label: '13%', tip: '税率 13%：销售货物、有形动产租赁等（《增值税法》第十条）' },
  { value: 9, label: '9%', tip: '税率 9%：交通运输、建筑、不动产、农产品等（《增值税法》第十条）' },
  { value: 6, label: '6%', tip: '税率 6%：其他服务与无形资产（《增值税法》第十条）' },
  { value: 3, label: '3%', tip: '征收率 3%：简易计税（小规模纳税人适用，《增值税法》第十一条）' },
  { value: 1, label: '1%', tip: '2026-01-01 至 2027-12-31，小规模纳税人 3% 征收率减按 1%（财政部 税务总局公告 2026 年第 10 号）' },
  { value: 0, label: '0%', tip: '零税率：出口货物等（《增值税法》第十条）' },
] as const;

function VatLab() {
  const [rate, setRate] = useState<number>(13);
  const [amount, setAmount] = useState(113);
  const [dir, setDir] = useState<'gross' | 'net'>('gross');
  const net = dir === 'gross' ? amount / (1 + rate / 100) : amount;
  const tax = (net * rate) / 100;
  const gross = net + tax;
  const wrong = amount * (rate / 100);
  const tip = VAT_RATES.find((r) => r.value === rate)?.tip ?? '';
  return (
    <LabFrame formula="不含税价 = 含税价 ÷ (1 + 税率)；税额 = 不含税价 × 税率 = 含税价 − 不含税价">
      <Panel title="税率与金额">
        <Segmented value={rate} onChange={setRate} options={VAT_RATES.map((r) => ({ value: r.value, label: r.label }))} />
        <div className="mt-1 text-[11px] leading-relaxed text-slate-500">{tip}</div>
        <div className="mt-3">
          <Segmented
            value={dir}
            onChange={setDir}
            options={[{ value: 'gross', label: '已知含税价' }, { value: 'net', label: '已知不含税价' }]}
          />
        </div>
        <div className="mt-3">
          <Field label={dir === 'gross' ? '含税价' : '不含税价'} unit="元" value={amount} min={1} max={1000000} step={1} onChange={setAmount} />
        </div>
      </Panel>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="不含税价" value={yuan(net)} tone="accent" />
        <Stat label="税额" value={yuan(tax)} tone="accent" sub={`${n(rate, 0)}%`} />
        <Stat label="价税合计" value={yuan(gross)} tone="accent" />
      </div>
      {dir === 'gross' && rate > 0 && (
        <div className="rounded-lg border border-amber-500/25 bg-amber-500/8 px-3 py-2 text-xs leading-relaxed text-amber-200">
          常见错误：用含税价 × 税率 = {yuan(amount)} × {n(rate, 0)}% = {yuan(wrong)}，比真实税额多算了 {yuan(wrong - tax)} 元。
          税率的基数是<b>不含税价</b>，不是含税价。
        </div>
      )}
    </LabFrame>
  );
}

/* ================= 6. 个税累计预扣模拟 ================= */

const BRACKET_COLORS = ['#fb7185', '#fbbf24', '#38bdf8', '#a78bfa', '#34d399', '#fb923c', '#f472b6'];

const bracketIndex = (taxable: number): number => {
  const idx = TAX_BRACKETS.findIndex((b) => Math.max(0, taxable) <= b.upper);
  return idx === -1 ? TAX_BRACKETS.length - 1 : idx;
};

function CumTaxLab() {
  const [salary, setSalary] = useState(15000);
  const [insurance, setInsurance] = useState(2500);
  const [special, setSpecial] = useState(1500);
  const months = useMemo(() => {
    const out: Array<{ cumTaxable: number; tax: number }> = [];
    let prev = 0;
    for (let m = 1; m <= 12; m++) {
      const cumTaxable = Math.max(0, (salary - 5000 - insurance - special) * m);
      const cumTax = taxAnnual(cumTaxable);
      out.push({ cumTaxable, tax: cumTax - prev });
      prev = cumTax;
    }
    return out;
  }, [salary, insurance, special]);
  const total = months.reduce((s, m) => s + m.tax, 0);
  const taxes = months.map((m) => m.tax);
  const taxMin = Math.min(...taxes);
  const taxMax = Math.max(...taxes);
  const jumpMonth = months.findIndex((m, i) => i > 0 && Math.abs(m.tax - months[0].tax) > 0.005);
  const takeHome = (m: number) => salary - insurance - m;
  return (
    <LabFrame formula="累计应纳税所得额 = 累计收入 − 累计减除费用（每月 5000）− 累计专项扣除 − 累计专项附加扣除；本月预扣 = 累计应纳税额 − 已预扣">
      <Panel title="每月（全年不变）">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="税前工资" unit="元" value={salary} min={0} max={120000} step={100} onChange={setSalary} />
          <Field label="三险一金（个人）" unit="元" value={insurance} min={0} max={30000} step={100} onChange={setInsurance} />
          <Field label="专项附加扣除" unit="元" value={special} min={0} max={30000} step={100} onChange={setSpecial} />
        </div>
      </Panel>
      <Panel title="每月预扣个税（颜色 = 当月累计应纳税所得额所在的税率档）">
        <Bars
          data={months.map((m, i) => ({
            label: `${i + 1}月`,
            value: m.tax,
            color: BRACKET_COLORS[bracketIndex(m.cumTaxable)],
            hint: `${i + 1} 月：累计应纳税所得额 ${n(m.cumTaxable)} 元，本月预扣 ${n(m.tax)} 元`,
          }))}
          format={(v) => n(v, 0)}
        />
        <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
          {TAX_BRACKETS.map((b, i) => (
            <span key={i} className="flex items-center gap-1">
              <span className="inline-block h-2 w-2 rounded-sm" style={{ background: BRACKET_COLORS[i] }} />
              {pc(b.rate, 0)}
            </span>
          ))}
        </div>
      </Panel>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="全年个税" value={yuan(total)} tone="accent" sub={`全年应纳税所得额 ${n(months[11].cumTaxable, 0)}`} />
        <Stat label="1 月到手" value={yuan(takeHome(taxes[0]))} sub={`${yuan(salary)} − ${yuan(insurance)} − ${yuan(taxes[0])}`} />
        <Stat label="12 月到手" value={yuan(takeHome(taxes[11]))} sub={`${yuan(salary)} − ${yuan(insurance)} − ${yuan(taxes[11])}`} />
      </div>
      <p className="text-xs leading-relaxed text-slate-300">
        {taxMax - taxMin < 0.005
          ? `每月预扣都是 ${yuan(taxMin)}：全年累计应纳税所得额没有跨过税率档的边界。`
          : `累计预扣法下税额"前低后高"：${jumpMonth + 1} 月起当月预扣从 ${yuan(taxes[0])} 变为 ${yuan(months[jumpMonth].tax)}。工资没变、到手却变少，是累计所得跨进了更高的税率档，不是公司多扣了钱。`}
        全年个税与按年一次性计算的结果相同。
      </p>
    </LabFrame>
  );
}

/* ================= 7. 年终奖与无效区间 ================= */

const BONUS_RANGES = [
  { value: 160000, label: '0 ~ 16 万' },
  { value: 480000, label: '0 ~ 48 万' },
  { value: 1200000, label: '0 ~ 120 万' },
];

function BonusLab() {
  const [bonus, setBonus] = useState(36000);
  const [xMax, setXMax] = useState(160000);
  const net = (b: number): number => b - taxBonus(b);
  const traps = useMemo(() => bonusTrapRanges(), []);
  const b = BONUS_BRACKETS.find((x) => bonus / 12 <= x.upper) ?? BONUS_BRACKETS[BONUS_BRACKETS.length - 1];
  const STEP = 200;
  const count = Math.round(xMax / STEP);
  const points = useMemo(() => Array.from({ length: count + 1 }, (_, i) => net(i * STEP)), [count]); // eslint-disable-line react-hooks/exhaustive-deps
  const delta1 = net(bonus) - net(bonus - 1);
  const tweak = (d: number) => setBonus((v) => clamp(v + d, 0, 1200000));
  const inTrap = traps.find((t) => bonus > t.from && bonus < t.to);
  return (
    <LabFrame formula={`应纳税额 = 年终奖 × 税率 − 速算扣除数，税率按"奖金 ÷ 12"查按月换算表（单独计税）`}>
      <Panel title="年终奖（单独计税）">
        <Field label="年终奖" unit="元" value={bonus} min={0} max={1200000} step={1} onChange={setBonus} />
        <div className="mt-1 flex flex-wrap items-center gap-1 text-[11px] text-slate-500">
          微调
          {[-1000, -100, -1, 1, 100, 1000].map((d) => (
            <button
              key={d}
              onClick={() => tweak(d)}
              aria-label={`${d > 0 ? '增加' : '减少'} ${Math.abs(d)} 元`}
              className="flex items-center rounded-md border border-night-700 bg-night-900 px-1.5 py-0.5 font-mono text-[11px] text-slate-300 hover:border-rose-500/50 hover:text-rose-200"
            >
              {d > 0 ? <Plus size={10} /> : <Minus size={10} />}{n(Math.abs(d), 0)}
            </button>
          ))}
          <span className="ml-auto">试试在 36000 附近按「增加 1 元」</span>
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-2 sm:grid-cols-4">
        <Stat label="奖金 ÷ 12" value={yuan(bonus / 12)} sub={bonus > 0 ? `落在：${pc(b.rate, 0)} 一档` : '—'} />
        <Stat label="应纳税额" value={yuan(taxBonus(bonus))} sub={`速算扣除数 ${n(b.quick, 0)}`} />
        <Stat label="税后所得" value={yuan(net(bonus))} tone="accent" />
        <Stat
          label="多发 1 元，到手变化"
          value={`${delta1 >= 0 ? '+' : '−'}${n(Math.abs(delta1))}`}
          tone={delta1 < -0.005 ? 'warn' : 'default'}
          sub={delta1 < -0.005 ? '断崖：多发 1 元，到手反而变少' : '正常：多发 1 元，到手不会变少'}
        />
      </div>
      <Panel title="税后所得随奖金变化（黄色区间 = 无效区间：奖金更多，到手反而更少）">
        <Segmented value={xMax} onChange={setXMax} options={BONUS_RANGES} />
        <div className="mt-2">
          <LineChart
            series={[{ name: '税后所得', points, color: '#f43f5e' }]}
            bands={traps
              .filter((t) => t.from < xMax)
              .map((t) => ({ from: t.from / STEP, to: Math.min(t.to, xMax) / STEP, label: `无效区间 (${n(t.from, 0)}, ${n(t.to)})` }))}
            xLabel={(i) => `${n((i * STEP) / 10000, 0)} 万`}
            yLabel={(v) => `${n(v / 10000, 0)} 万`}
          />
        </div>
        <div className="mt-1 flex flex-wrap gap-x-3 gap-y-1 text-[11px] text-slate-400">
          {traps.map((t) => (
            <span key={t.from} className={bonus > t.from && bonus < t.to ? 'rounded bg-amber-500/20 px-1.5 text-amber-200' : ''}>
              ({n(t.from, 0)}, {n(t.to)})
            </span>
          ))}
        </div>
      </Panel>
      <p className="text-xs leading-relaxed text-slate-300">
        {inTrap
          ? `当前奖金落在无效区间 (${n(inTrap.from, 0)}, ${n(inTrap.to)})：发 ${n(inTrap.from, 0)} 元反而到手更多。`
          : '断崖只出现在跨档的一瞬间：全部奖金都按查到的税率计税，而速算扣除数只扣一次。'}
      </p>
    </LabFrame>
  );
}

/* ================= 8. 房贷对比 ================= */

const LOAN_YEARS = [5, 10, 15, 20, 25, 30];

function LoanLab() {
  const [principal, setPrincipal] = useState(1000000);
  const [annual, setAnnual] = useState(3.6);
  const [years, setYears] = useState(30);
  const months = years * 12;
  const a = pmt(principal, annual, months);
  const interestA = a * months - principal;
  const first = equalPrincipalPayment(principal, annual, months, 1);
  const last = equalPrincipalPayment(principal, annual, months, months);
  const interestB = equalPrincipalInterest(principal, annual, months);
  const balances = useMemo(() => {
    const i = annual / 100 / 12;
    const per = principal / months;
    let ba = principal;
    let bb = principal;
    const A: number[] = [principal];
    const B: number[] = [principal];
    for (let k = 1; k <= months; k++) {
      ba = ba * (1 + i) - a;
      bb -= per;
      if (k % 12 === 0) {
        A.push(Math.max(0, ba));
        B.push(Math.max(0, bb));
      }
    }
    return { A, B };
  }, [principal, annual, months, a]);
  return (
    <LabFrame formula="等额本息月供 = P × i × (1 + i)^n ÷ ((1 + i)^n − 1)；等额本金每月 = P ÷ n + 剩余本金 × i（i 为月利率）">
      <Panel title="贷款条件（利率为教学假设，实际以合同为准）">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="贷款本金" unit="元" value={principal} min={100000} max={10000000} step={100000} onChange={setPrincipal} fmt={(v) => `${n(v / 10000, 0)} 万`} />
          <Field label="年利率" unit="%" value={annual} min={1} max={8} step={0.05} onChange={setAnnual} fmt={(v) => `${trimNum(v, 2)}%`} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">期限</span>
          <Segmented value={years} onChange={setYears} options={LOAN_YEARS.map((y) => ({ value: y, label: `${y} 年` }))} />
        </div>
      </Panel>
      <Panel title="等额本息（每月一样多）" className="border-rose-500/30">
        <div className="grid grid-cols-2 gap-2">
          <Stat label="月供" value={yuan(a)} tone="accent" />
          <Stat label="总利息" value={yuan(interestA)} sub={`总还款 ${yuan(a * months, 0)}`} />
        </div>
      </Panel>
      <Panel title="等额本金（首月最高，逐月递减）" className="border-amber-500/30">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="首月月供" value={yuan(first)} tone="warn" />
          <Stat label="末月月供" value={yuan(last)} tone="warn" />
          <Stat label="总利息" value={yuan(interestB)} sub={`总还款 ${yuan(principal + interestB, 0)}`} />
        </div>
      </Panel>
      <p className="text-xs leading-relaxed text-slate-300">
        等额本金总利息少 <b className="text-emerald-300">{yuan(interestA - interestB)}</b>，代价是首月要比等额本息多还{' '}
        <b className="text-amber-300">{yuan(first - a)}</b>。选哪种，主要看现金流的承受能力。
      </p>
      <Panel title="剩余本金（每年末）">
        <LineChart
          series={[
            { name: '等额本息', points: balances.A, color: '#f43f5e' },
            { name: '等额本金', points: balances.B, color: '#fbbf24', dashed: true },
          ]}
          xLabel={(i) => (i === 0 ? '放款' : `第 ${i} 年末`)}
          yLabel={(v) => `${n(v / 10000, 0)} 万`}
        />
      </Panel>
    </LabFrame>
  );
}

/* ================= 9. 复利增长 ================= */

function CompoundLab() {
  const [principal, setPrincipal] = useState(10000);
  const [rate, setRate] = useState(3);
  const [years, setYears] = useState(10);
  const r = rate / 100;
  const step = Math.max(1, Math.ceil(years / 40));
  const ks = useMemo(() => {
    const out: number[] = [];
    for (let k = 0; k <= years; k += step) out.push(k);
    if (out[out.length - 1] !== years) out.push(years);
    return out;
  }, [years, step]);
  const simple = ks.map((k) => principal * (1 + r * k));
  const compound = ks.map((k) => principal * (1 + r) ** k);
  const si = principal * r * years;
  const ci = principal * (1 + r) ** years - principal;
  const dbl = rate > 0 ? Math.log(2) / Math.log(1 + r) : Infinity;
  return (
    <LabFrame formula="单利本利和 = 本金 × (1 + 年利率 × 年数)；复利本利和 = 本金 × (1 + 年利率)^年数">
      <Panel title="三个滑块">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
          <Field label="本金" unit="元" value={principal} min={1000} max={1000000} step={1000} onChange={setPrincipal} />
          <Field label="年利率" unit="%" value={rate} min={0} max={20} step={0.1} onChange={setRate} fmt={(v) => `${trimNum(v, 1)}%`} />
          <Field label="年数" unit="年" value={years} min={1} max={50} step={1} onChange={setYears} fmt={(v) => `${v} 年`} />
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="单利利息" value={yuan(si)} sub={`本利和 ${yuan(principal + si)}`} />
        <Stat label="复利利息" value={yuan(ci)} tone="accent" sub={`本利和 ${yuan(principal + ci)}`} />
        <Stat label="复利比单利多" value={yuan(ci - si)} tone="good" sub={si > 0 ? `相当于单利利息的 ${pc((ci - si) / si, 0)}` : ''} />
        <Stat
          label="本金翻倍所需年数"
          value={rate > 0 ? `${n(dbl)} 年` : '—'}
          sub={rate > 0 ? `72 法则估算 ${n(72 / rate)} 年` : '利率为 0，永远不会翻倍'}
        />
      </div>
      <Panel title="本利和随时间变化">
        <LineChart
          series={[
            { name: '单利', points: simple, color: '#94a3b8', dashed: true },
            { name: '复利', points: compound, color: '#f43f5e' },
          ]}
          xLabel={(i) => `${ks[Math.min(i, ks.length - 1)]} 年`}
          yLabel={(v) => `${n(v / 10000, 1)} 万`}
        />
      </Panel>
    </LabFrame>
  );
}

/* ================= 10. 分期真实年化 ================= */

function IrrLab() {
  const [fee, setFee] = useState(0.6);
  const [periods, setPeriods] = useState(12);
  const principal = 12000;
  const pay = principal / periods + principal * (fee / 100);
  const totalFee = principal * (fee / 100) * periods;
  const nominal = fee * 12;
  const real = irrFlat(fee, periods) * 100;
  const perPeriodRate = irrFlatPerPeriod(fee, periods) * 100;
  const multiple = nominal > 0 ? real / nominal : null;
  return (
    <LabFrame formula="名义年化 = 每期费率 × 12；真实年化要解 Σ 每期还款 ÷ (1 + r)^k = 本金（IRR），再按 (1 + r)^12 − 1 年化">
      <Panel title={`分期方案（以借 ${n(principal, 0)} 元为例，手续费按初始本金全额计收）`}>
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="每期手续费率" unit="%" value={fee} min={0} max={2} step={0.05} onChange={setFee} fmt={(v) => `${trimNum(v, 2)}%`} />
          <Field label="期数" unit="期" value={periods} min={3} max={36} step={1} onChange={setPeriods} fmt={(v) => `${v} 期`} />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label="每期还款" value={yuan(pay)} sub={`${n(principal / periods)} 本金 + ${yuan(principal * (fee / 100))} 手续费`} />
          <Stat label="总手续费" value={yuan(totalFee)} sub={`占本金的 ${pc((fee / 100) * periods)}`} />
        </div>
      </Panel>
      <Panel title="名义年化 vs 真实年化（柱高按数值比例）">
        <Bars
          height={120}
          data={[
            { label: '名义年化', value: nominal, color: '#94a3b8', hint: `每期费率 × 12 = ${n(nominal)}%` },
            { label: '真实年化（IRR）', value: real, color: '#f43f5e', hint: `解方程得每期利率约 ${n(perPeriodRate, 4)}%` },
          ]}
          format={(v) => `${n(v)}%`}
        />
      </Panel>
      <p className="text-xs leading-relaxed text-slate-300">
        {multiple === null
          ? '费率为 0 时分期没有成本。'
          : <>真实年化约为名义值的 <b className="text-rose-300">{n(multiple)} 倍</b>：你每个月都在还本金，平均占用的钱只有一半左右，但手续费是按全额本金收的。</>}
        {' '}只要分期不止一期，"每期费率 × 12"就一定低估真实年化。
      </p>
    </LabFrame>
  );
}

/* ================= 11. 离职经济补偿计算器 ================= */

/** 六种常见离职情景 → 全国统一规定下对应的补偿口径（条文出处见各关讲解） */
const SEVERANCE_CASES = [
  { id: 'mutual', label: '协商一致（单位提出）', kind: 'N', basis: '用人单位提出、双方协商一致解除' },
  { id: 'expire', label: '合同到期单位不续签', kind: 'N', basis: '固定期限合同期满终止，单位不续签或降低条件续签' },
  { id: 'notice', label: '无过失性辞退·已提前 30 天通知', kind: 'N', basis: '医疗期满 / 不能胜任 / 客观情况重大变化，已提前 30 天书面通知' },
  { id: 'noNotice', label: '无过失性辞退·未提前通知', kind: 'N+1', basis: '同上，但单位选择额外支付一个月工资代替提前通知' },
  { id: 'illegal', label: '违法解除', kind: '2N', basis: '单位违法解除，劳动者不要求继续履行' },
  { id: 'none', label: '主动辞职 / 过失性辞退', kind: '0', basis: '劳动者主动辞职，或因严重违纪等原因被合法辞退' },
] as const;
type SeveranceCaseId = (typeof SEVERANCE_CASES)[number]['id'];

function SeveranceLab() {
  const [years, setYears] = useState(3);
  const [months, setMonths] = useState(7);
  const [avg, setAvg] = useState(12000);
  const [localAvg, setLocalAvg] = useState(10000);
  const [last, setLast] = useState(12000);
  const [caseId, setCaseId] = useState<SeveranceCaseId>('mutual');
  const nYears = severanceYears(years, months);
  const cap = localAvg * 3;
  const { base, yearsUsed: yearsPaid, amount: comp, capped } = severancePay(nYears, avg, cap);
  const info = SEVERANCE_CASES.find((c) => c.id === caseId) ?? SEVERANCE_CASES[0];
  const extra = caseId === 'noNotice' ? last : 0;
  const total = info.kind === '2N' ? 2 * comp : info.kind === '0' ? 0 : comp + extra;
  const lines: string[] = [];
  if (info.kind !== '0') {
    const rest = months === 0 ? '没有余月' : months >= 6 ? `余 ${months} 个月（满 6 个月，按 1 年计）` : `余 ${months} 个月（不满 6 个月，按半个月计）`;
    lines.push(`N：${years} 年${months ? ` ${months} 个月` : ''} → 每满 1 年计 1，${rest} → N = ${n(nYears)}`);
    lines.push(capped
      ? `月工资基数：${yuan(avg)} 超过本地区上年度职工月平均工资的 3 倍（${yuan(cap)}），按 3 倍计，且年限最高 12 年 → 实际按 ${n(Math.min(nYears, 12))} 年计`
      : `月工资基数：${yuan(base)}（未超过本地区上年度职工月平均工资的 3 倍 ${yuan(cap)}，不封顶）`);
    lines.push(`经济补偿 = ${n(yearsPaid)} × ${yuan(base)} = ${yuan(comp)}`);
    if (caseId === 'noNotice') lines.push(`代通知金（+1）= 上一个月的工资 ${yuan(last)}`);
    if (info.kind === '2N') lines.push(`违法解除赔偿金 = 经济补偿 × 2 = ${yuan(2 * comp)}（支付了赔偿金就不再另付经济补偿）`);
  }
  return (
    <LabFrame formula="经济补偿 = N × 月工资基数；N 按在本单位的工作年限折算；月工资基数为解除前 12 个月的平均工资">
      <Panel title="你的情况（金额均为教学假设）">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="在本单位工作（整年）" unit="年" value={years} min={0} max={40} step={1} onChange={setYears} />
          <Field label="再加上" unit="个月" value={months} min={0} max={11} step={1} onChange={setMonths} />
          <Field label="解除前 12 个月平均工资" unit="元" value={avg} min={1000} max={300000} step={500} onChange={setAvg} />
          <Field label="本地区上年度职工月平均工资" unit="元" value={localAvg} min={2000} max={30000} step={100} onChange={setLocalAvg} />
        </div>
        <div className="mt-3 sm:max-w-xs">
          <Field label="上一个月的工资（算 +1 用）" unit="元" value={last} min={1000} max={300000} step={500} onChange={setLast} />
        </div>
      </Panel>
      <Segmented value={caseId} onChange={setCaseId} options={SEVERANCE_CASES.map((c) => ({ value: c.id, label: c.label }))} />
      <div className="grid grid-cols-3 gap-2">
        <Stat label="补偿口径" value={info.kind} tone="accent" sub={info.basis} />
        <Stat label="年限 N" value={n(nYears)} sub={info.kind === '0' ? '本情景没有经济补偿' : `实际按 ${n(yearsPaid)} 年计`} />
        <Stat label="月工资基数" value={yuan(base)} tone={capped ? 'warn' : 'default'} sub={capped ? '已按三倍封顶' : '未触发封顶'} />
      </div>
      <Stat
        label={info.kind === '2N' ? '违法解除赔偿金（2N）' : info.kind === '0' ? '经济补偿' : '合计（含 +1）'}
        value={yuan(total)}
        tone={info.kind === '0' ? 'default' : 'good'}
      />
      {lines.length > 0 && (
        <Panel title="计算过程">
          <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-slate-300">
            {lines.map((l, i) => (<li key={i}>{l}</li>))}
          </ol>
        </Panel>
      )}
      <p className="text-xs leading-relaxed text-slate-400">
        本台只按全国统一规定计算，用来理解算法。实际金额还取决于当地对细节的认定（例如月工资的具体口径、2008 年 1 月 1 日以前的工龄怎么计算），
        有争议时以劳动仲裁或法院的认定为准。
      </p>
    </LabFrame>
  );
}

/* ================= 12. 期权到期盈亏 ================= */

const OPT_POSITIONS = [
  { id: 'longCall', label: '买入认购', kind: 'call', side: 'long' },
  { id: 'shortCall', label: '卖出认购', kind: 'call', side: 'short' },
  { id: 'longPut', label: '买入认沽', kind: 'put', side: 'long' },
  { id: 'shortPut', label: '卖出认沽', kind: 'put', side: 'short' },
] as const;
type OptionPosId = (typeof OPT_POSITIONS)[number]['id'];

function OptionPayoffLab() {
  const [posId, setPosId] = useState<OptionPosId>('longCall');
  const [k, setK] = useState(3);
  const [prem, setPrem] = useState(0.06);
  const [spot, setSpot] = useState(3.1);
  const [unit, setUnit] = useState(10000);
  const pos = OPT_POSITIONS.find((p) => p.id === posId) ?? OPT_POSITIONS[0];
  const pnl = (s: number) => optionPnl(pos.kind, pos.side, s, k, prem);
  const breakeven = pos.kind === 'call' ? k + prem : k - prem;
  const sMax = k * 2;
  const points = useMemo(
    () => Array.from({ length: 81 }, (_, i) => pnl((sMax * i) / 80) * unit),
    [pos.kind, pos.side, k, prem, unit], // eslint-disable-line react-hooks/exhaustive-deps
  );
  const intrinsic = pos.kind === 'call' ? Math.max(0, spot - k) : Math.max(0, k - spot);
  const moneyness = spot === k ? '平值' : spot > k ? (pos.kind === 'call' ? '实值' : '虚值') : (pos.kind === 'call' ? '虚值' : '实值');
  const isLong = pos.side === 'long';
  const maxLoss = pos.kind === 'call' && !isLong ? '理论上无上限' : yuan(prem * unit);
  const maxProfit = pos.kind === 'call' && isLong ? '理论上无上限' : yuan((pos.kind === 'put' ? k - prem : prem) * unit);
  return (
    <LabFrame formula="到期内在价值：认购 = max(标的价 − 行权价, 0)，认沽 = max(行权价 − 标的价, 0)；买方盈亏 = 内在价值 − 权利金，卖方相反">
      <Panel title="合约与持仓（价格均为教学假设）">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="行权价" unit="元/份" value={k} min={0.5} max={10} step={0.05} onChange={setK} />
          <Field label="权利金" unit="元/份" value={prem} min={0.001} max={1} step={0.001} onChange={setPrem} fmt={(v) => trimNum(v, 3)} />
          <Field label="标的现价" unit="元/份" value={spot} min={0.1} max={15} step={0.01} onChange={setSpot} />
          <Field label="合约单位" unit="份/张" value={unit} min={100} max={100000} step={100} onChange={setUnit} />
        </div>
        <div className="mt-3">
          <Segmented value={posId} onChange={setPosId} options={OPT_POSITIONS.map((p) => ({ value: p.id, label: p.label }))} />
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="每张权利金（买方付出 / 卖方收入）" value={yuan(prem * unit)} sub={`${trimNum(prem, 3)} 元/份 × ${n(unit, 0)} 份`} tone="accent" />
        <Stat label="盈亏平衡点（到期标的价）" value={yuan(breakeven)} sub={pos.kind === 'call' ? '行权价 + 权利金' : '行权价 − 权利金'} tone="accent" />
        <Stat label="最大盈利" value={maxProfit} sub="每张合约" tone="good" />
        <Stat label="最大亏损" value={maxLoss} sub={pos.side === 'short' ? '卖方还须缴纳保证金' : '买方最多亏掉权利金'} tone="warn" />
      </div>
      <Panel title="权利金的构成（按标的现价）">
        <div className="grid grid-cols-3 gap-2">
          <Stat label="内在价值" value={yuan(intrinsic, 3)} sub={moneyness} />
          <Stat label="时间价值" value={yuan(prem - intrinsic, 3)} sub="权利金 − 内在价值" />
          <Stat label="现在就到期的盈亏" value={yuan(pnl(spot) * unit)} sub="每张合约" tone={pnl(spot) > 0 ? 'good' : pnl(spot) < 0 ? 'warn' : 'default'} />
        </div>
      </Panel>
      <Panel title="到期盈亏曲线（横轴：到期时的标的价；纵轴：每张合约盈亏）">
        <LineChart
          series={[{ name: `${pos.label}：到期盈亏`, points, color: isLong ? '#f43f5e' : '#fbbf24' }]}
          xLabel={(i) => trimNum((sMax * i) / 80, 2)}
          yLabel={(v) => trimNum(v, 0)}
        />
      </Panel>
    </LabFrame>
  );
}

/* ================= 13. 存款利息计算器 ================= */

function DepositLab() {
  const [p, setP] = useState(100000);
  const [r, setR] = useState(1.5);
  const [yrs, setYrs] = useState(1);
  const [mos, setMos] = useState(0);
  const [days, setDays] = useState(10);
  const [demand, setDemand] = useState(0.1);
  const [basis, setBasis] = useState<365 | 360>(365);
  const dailyRate = r / 100 / basis;
  // 计息公式（《人民币存贷款利率管理规定》第二十条）：整年按年利率，整月按月利率（年利率 ÷ 12），零头天数按日利率
  const interest = p * (r / 100) * yrs + p * (r / 100 / 12) * mos + p * dailyRate * days;
  const totalYears = yrs + mos / 12 + days / basis;
  const early = p * (demand / 100) * totalYears;
  return (
    <LabFrame formula="利息 = 本金 × 年（月）数 × 年（月）利率 + 本金 × 零头天数 × 日利率；月利率 = 年利率 ÷ 12">
      <Panel title="存款条件（利率均为教学假设）">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="本金" unit="元" value={p} min={100} max={10000000} step={1000} onChange={setP} fmt={(v) => `${n(v / 10000, 0)} 万`} />
          <Field label="年利率" unit="%" value={r} min={0} max={10} step={0.05} onChange={setR} fmt={(v) => `${trimNum(v, 2)}%`} />
          <Field label="存期（整年）" unit="年" value={yrs} min={0} max={30} step={1} onChange={setYrs} />
          <Field label="存期（整月）" unit="个月" value={mos} min={0} max={11} step={1} onChange={setMos} />
          <Field label="存期（零头天数）" unit="天" value={days} min={0} max={60} step={1} onChange={setDays} />
          <Field label="活期年利率（提前支取时用）" unit="%" value={demand} min={0} max={2} step={0.05} onChange={setDemand} fmt={(v) => `${trimNum(v, 2)}%`} />
        </div>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-400">日利率的折算口径</span>
          <Segmented
            value={basis}
            onChange={setBasis}
            options={[{ value: 365, label: '新规：年利率 ÷ 365' }, { value: 360, label: '旧规：年利率 ÷ 360' }]}
          />
        </div>
        <div className="mt-2 grid grid-cols-2 gap-2">
          <Stat label="月利率" value={`${n(r / 12, 4)}%`} sub="年利率 ÷ 12" />
          <Stat label="日利率" value={`${n(dailyRate * 100, 6)}%`} sub={`年利率 ÷ ${basis}`} />
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="到期利息" value={yuan(interest)} tone="accent" />
        <Stat label="本息合计" value={yuan(p + interest)} tone="accent" />
      </div>
      <Panel title="两个对比">
        <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
          <Stat
            label="提前支取（全部按活期）"
            value={yuan(early)}
            tone="warn"
            sub={`比到期少拿 ${yuan(interest - early)}`}
          />
          <Stat
            label={basis === 365 ? '换成旧规 ÷ 360 的利息' : '换成新规 ÷ 365 的利息'}
            value={yuan(p * (r / 100) * yrs + p * (r / 100 / 12) * mos + (p * r) / 100 / (basis === 365 ? 360 : 365) * days)}
            sub={days > 0 ? `两种口径相差 ${yuan(Math.abs(interest - (p * (r / 100) * yrs + p * (r / 100 / 12) * mos + (p * r) / 100 / (basis === 365 ? 360 : 365) * days)))}（只影响零头天数）` : '没有零头天数时两种口径结果相同'}
          />
        </div>
      </Panel>
      <p className="text-xs leading-relaxed text-slate-400">
        口径依据《人民币存贷款利率管理规定》（中国人民银行令〔2026〕第 5 号，2027 年 3 月 21 日起施行）：年利率 = 日利率 × 365 = 月利率 × 12（第十九条）；
        个人定期存款提前支取的部分，按支取日挂牌公告的活期存款利率计息（第五条）。在此之前银行按"年利率 ÷ 360"折算日利率，可切换对比。
      </p>
    </LabFrame>
  );
}

/* ================= 入口 ================= */

export function MathLab({ kind }: { kind: MathLabKind }) {
  switch (kind) {
    case 'unitPrice': return <UnitPriceLab />;
    case 'discount': return <DiscountLab />;
    case 'margin': return <MarginLab />;
    case 'breakeven': return <BreakevenLab />;
    case 'vat': return <VatLab />;
    case 'cumTax': return <CumTaxLab />;
    case 'bonus': return <BonusLab />;
    case 'loan': return <LoanLab />;
    case 'compound': return <CompoundLab />;
    case 'irr': return <IrrLab />;
    case 'severance': return <SeveranceLab />;
    case 'optionPayoff': return <OptionPayoffLab />;
    case 'deposit': return <DepositLab />;
  }
}
