/**
 * 求职谈判课 · 互动工具（CareerLab）
 *
 * 简历体检清单 / 换行决策账 / 求职漏斗 / 公司核查清单 / 年总包与税后对比 / 期望薪资推算。
 * 税额调用公式库里经过独立验证的函数（综合所得年度税率表、年终奖单独计税）；
 * 其余都是透明的四则运算。所有金额、概率均为使用者自己填入的估算，不构成任何薪酬或法律意见。
 */
import { useMemo, useState } from 'react';
import { Check } from 'lucide-react';
import type { CareerLabKind } from '@/data/math/types';
import { taxAnnual, taxBonus, trimNum } from '@/data/math/formulas.ts';
import { Bars, Field, LabFrame, LineChart, Panel, Stat } from './MathLab';

/* ================= 工具 ================= */

const n = (x: number, dp = 2): string => trimNum(x, dp);
const wan = (x: number, dp = 2): string => `${trimNum(x / 10000, dp)} 万`;

export const CAREER_LAB_META: Record<CareerLabKind, { title: string; desc: string }> = {
  resumeCheck: { title: '简历体检清单', desc: '逐条对照，看看简历还差什么' },
  skillBet: { title: '换行 / 扩技能决策账', desc: '学习投入、回本周期与期望收益' },
  funnel: { title: '求职漏斗', desc: '多少份投递换来一个 offer，短板在哪一环' },
  companyCheck: { title: '公司核查清单', desc: '投递与入职前的尽调清单' },
  offerCompare: { title: '年总包与税后对比', desc: '两个 offer 放到同一口径下比较' },
  salaryAsk: { title: '期望薪资推算', desc: '现薪、底线、目标与对方报价的差距' },
};

const CAREER_LAB_SET = new Set<string>(Object.keys(CAREER_LAB_META));
export function isCareerLab(kind: string): kind is CareerLabKind {
  return CAREER_LAB_SET.has(kind);
}

/* ================= 1. 简历体检清单 ================= */

interface CheckItem { text: string; w: number; red?: boolean; tip: string }

const RESUME_CHECKS: Array<{ group: string; items: CheckItem[] }> = [
  {
    group: '对得上岗位',
    items: [
      { text: '开头几行写清了目标岗位、年限方向和最强的一个亮点', w: 10, tip: '筛简历的人先找"你是谁、为什么适合这个岗位"' },
      { text: '覆盖了目标 JD 里的关键硬技能，用的是 JD 的原词', w: 10, tip: '从目标 JD 里圈出出现最多的技能词，逐一对照' },
      { text: '与目标岗位无关的经历已删减或压缩', w: 6, tip: '无关内容会稀释重点' },
    ],
  },
  {
    group: '拿得出证据',
    items: [
      { text: '每段项目经历都有可量化的结果（性能 / 规模 / 业务 / 效率）', w: 10, tip: '动词 + 做了什么 + 怎么做的 + 结果' },
      { text: '写清了"我做了什么"，团队成果与个人贡献有区分', w: 8, tip: '面试官会追问你的职责边界' },
      { text: '写上去的技术和数字，每一句都能被追问十分钟', w: 8, tip: '写上去的就要答得上来' },
      { text: '没有无法追溯的数字或经历', w: 10, red: true, tip: '以欺诈手段订立的劳动合同可能无效' },
      { text: 'AI 帮忙润色的内容，已逐句核对事实', w: 8, red: true, tip: 'AI 会"补全"你没做过的事' },
    ],
  },
  {
    group: '读起来清楚',
    items: [
      { text: '没有错别字，格式统一，时间线连贯', w: 6, tip: '细节错误会被当成不够严谨的信号' },
      { text: '没有堆砌空话套话，每句话都有信息量', w: 4, tip: '"赋能""闭环"不如一句具体做了什么' },
      { text: '空窗期、频繁跳槽或转行，有一条能讲通的主线', w: 5, tip: '提前想好怎么解释，别等面试被问' },
      { text: '附上了可查看的作品、代码或文档链接', w: 5, tip: '对开发岗位尤其加分' },
    ],
  },
];

function ResumeCheckLab() {
  const [on, setOn] = useState<Set<number>>(() => new Set());
  const all = RESUME_CHECKS.flatMap((g) => g.items);
  const total = all.reduce((s, it) => s + it.w, 0);
  let offset = 0;
  const score = all.reduce((s, it, i) => s + (on.has(i) ? it.w : 0), 0);
  const pct = Math.round((score / total) * 100);
  const toggle = (i: number) => setOn((prev) => {
    const next = new Set(prev);
    if (next.has(i)) next.delete(i);
    else next.add(i);
    return next;
  });
  const todo = all.map((it, i) => ({ ...it, i })).filter((it) => !on.has(it.i)).sort((a, b) => b.w - a.w).slice(0, 4);
  return (
    <LabFrame formula="体检分 = 已做到条目的权重 ÷ 全部条目的权重（权重只是本课的经验取值，用来排优先级）">
      {RESUME_CHECKS.map((g) => {
        const start = offset;
        offset += g.items.length;
        return (
          <Panel key={g.group} title={g.group}>
            <div className="space-y-1.5">
              {g.items.map((it, k) => {
                const i = start + k;
                const checked = on.has(i);
                return (
                  <button
                    key={i}
                    onClick={() => toggle(i)}
                    aria-pressed={checked}
                    className={`flex w-full items-start gap-2.5 rounded-lg border px-2.5 py-2 text-left text-xs transition-colors ${
                      checked ? 'border-lime-500/50 bg-lime-500/10 text-slate-300' : 'border-night-700 bg-night-950/40 text-slate-300 hover:border-night-600'
                    }`}
                    title={it.tip}
                  >
                    <span className={`mt-0.5 grid h-4 w-4 shrink-0 place-items-center rounded border ${checked ? 'border-lime-400 bg-lime-500 text-night-950' : 'border-night-600'}`}>
                      {checked && <Check size={12} strokeWidth={3} />}
                    </span>
                    <span className="flex-1 leading-relaxed">
                      {it.text}
                      {it.red && <span className="ml-1.5 rounded bg-rose-500/15 px-1 py-0.5 text-[10px] text-rose-300">红线</span>}
                    </span>
                    <span className="shrink-0 font-mono text-[11px] text-slate-500">{it.w}</span>
                  </button>
                );
              })}
            </div>
          </Panel>
        );
      })}
      <div className="grid grid-cols-2 gap-2">
        <Stat label="体检分" value={`${pct}`} sub={`已做到 ${on.size} / ${all.length} 条`} tone={pct >= 75 ? 'good' : pct >= 50 ? 'accent' : 'warn'} />
        <Stat
          label="结论"
          value={pct >= 75 ? '可以投了' : pct >= 50 ? '基本可用' : '还不到位'}
          tone={pct >= 75 ? 'good' : pct >= 50 ? 'accent' : 'warn'}
          sub={all.filter((it, i) => it.red && !on.has(i)).length > 0 ? '还有红线项没做到，先处理它们' : '红线项都已做到'}
        />
      </div>
      {todo.length > 0 && (
        <Panel title="优先补齐（按权重排序的前 4 条）">
          <ol className="list-decimal space-y-1 pl-5 text-xs leading-relaxed text-slate-300">
            {todo.map((it) => (<li key={it.i}>{it.text} —— {it.tip}</li>))}
          </ol>
        </Panel>
      )}
    </LabFrame>
  );
}

/* ================= 2. 换行 / 扩技能决策账 ================= */

function SkillBetLab() {
  const [months, setMonths] = useState(6);
  const [nowPay, setNowPay] = useState(20000);
  const [studyPay, setStudyPay] = useState(8000);
  const [fee, setFee] = useState(10000);
  const [afterPay, setAfterPay] = useState(24000);
  const [prob, setProb] = useState(60);
  const gain = afterPay - nowPay;
  const cost = (nowPay - studyPay) * months + fee;
  const payback = gain > 0 ? cost / gain : Infinity;
  const net3y = gain * 36 - cost;
  const expected3y = (prob / 100) * net3y - (1 - prob / 100) * cost;
  const points = useMemo(() => Array.from({ length: 37 }, (_, i) => gain * i - cost), [gain, cost]);
  return (
    <LabFrame formula="投入 =（现月薪 − 学习期月薪）× 学习月数 + 学费等；回本月数 = 投入 ÷ 每月多赚；期望净收益 = 成功概率 × 成功净收益 − 失败概率 × 投入">
      <Panel title="你的估算（数字均为教学假设，换成你自己的）">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="学习期" unit="个月" value={months} min={1} max={36} step={1} onChange={setMonths} />
          <Field label="估计的成功概率" unit="%" value={prob} min={5} max={95} step={5} onChange={setProb} />
          <Field label="现在的月薪" unit="元" value={nowPay} min={0} max={200000} step={1000} onChange={setNowPay} fmt={(v) => wan(v, 1)} />
          <Field label="学习期间的月收入" unit="元" value={studyPay} min={0} max={200000} step={1000} onChange={setStudyPay} fmt={(v) => wan(v, 1)} />
          <Field label="学费、设备等一次性投入" unit="元" value={fee} min={0} max={200000} step={1000} onChange={setFee} fmt={(v) => wan(v, 1)} />
          <Field label="成功后的月薪" unit="元" value={afterPay} min={0} max={300000} step={1000} onChange={setAfterPay} fmt={(v) => wan(v, 1)} />
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="总投入" value={wan(cost)} sub={`少赚 ${(nowPay - studyPay) * months >= 0 ? wan((nowPay - studyPay) * months) : '（学习期收入更高）'} + 一次性 ${wan(fee)}`} tone="warn" />
        <Stat label="成功后每月多赚" value={wan(gain)} tone={gain > 0 ? 'good' : 'warn'} />
        <Stat label="回本月数（成功情形）" value={Number.isFinite(payback) ? `${n(payback, 1)} 个月` : '回不了本'} tone={Number.isFinite(payback) && payback <= 24 ? 'good' : 'warn'} />
        <Stat label="3 年期望净收益" value={wan(expected3y)} tone={expected3y > 0 ? 'good' : 'warn'} sub={`成功时 ${wan(net3y)}；失败时 −${wan(cost)}`} />
      </div>
      <Panel title="成功情形下的累计净收益（横轴：学习开始后的月数；纵轴：元）">
        <LineChart
          series={[{ name: '累计净收益', points, color: '#a3e635' }]}
          xLabel={(i) => `${i} 个月`}
          yLabel={(v) => trimNum(v / 10000, 0)}
        />
      </Panel>
      <p className="text-xs leading-relaxed text-slate-400">
        这是"远距离换行"的算法。如果是相邻迁移（后端 → AI 应用工程、开发 → 平台 / 数据），很多学习可以在现职里完成，
        学习期月薪接近现薪，投入会小得多。成功概率是最不确定的一项：把它上下各调 20 个百分点，看看结论会不会翻转。
      </p>
    </LabFrame>
  );
}

/* ================= 3. 求职漏斗 ================= */

function FunnelLab() {
  const [applied, setApplied] = useState(200);
  const [r1, setR1] = useState(20);
  const [r2, setR2] = useState(50);
  const [r3, setR3] = useState(40);
  const [r4, setR4] = useState(75);
  const s1 = applied * (r1 / 100);
  const s2 = s1 * (r2 / 100);
  const s3 = s2 * (r3 / 100);
  const offers = s3 * (r4 / 100);
  const overall = (r1 / 100) * (r2 / 100) * (r3 / 100) * (r4 / 100);
  const perOffer = overall > 0 ? 1 / overall : Infinity;
  const stages = [
    { name: '简历 / 初筛通过率', r: r1, set: setR1 },
    { name: '笔试或一面通过率', r: r2, set: setR2 },
    { name: '终面通过率', r: r3, set: setR3 },
    { name: '终面后拿到 offer 的比例', r: r4, set: setR4 },
  ];
  const sensitivity = stages.map((s) => {
    const rs = stages.map((t) => (t === s ? Math.min(100, t.r + 5) : t.r) / 100);
    return { name: s.name, offers: applied * rs[0] * rs[1] * rs[2] * rs[3] };
  });
  const best = sensitivity.reduce((a, b) => (b.offers > a.offers ? b : a), sensitivity[0]);
  return (
    <LabFrame formula="预期 offer 数 = 投递数 × 简历通过率 × 笔试或一面通过率 × 终面通过率 × offer 比例；每拿 1 个 offer 平均要投 = 1 ÷ 总转化率">
      <Panel title="你的漏斗（比例均为教学假设，换成你自己的历史数据）">
        <Field label="投递数" unit="份" value={applied} min={10} max={2000} step={10} onChange={setApplied} />
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-2">
          {stages.map((s) => (
            <Field key={s.name} label={s.name} unit="%" value={s.r} min={1} max={100} step={1} onChange={s.set} fmt={(v) => `${trimNum(v, 0)}%`} />
          ))}
        </div>
      </Panel>
      <div className="grid grid-cols-3 gap-2">
        <Stat label="预期 offer 数" value={n(offers)} tone={offers >= 1 ? 'good' : 'warn'} sub={`过初筛约 ${n(s1, 0)} 份，过一面约 ${n(s2, 0)} 份，过终面约 ${n(s3, 0)} 份`} />
        <Stat label="总转化率" value={`${n(overall * 100)}%`} sub="投递 → offer" />
        <Stat label="每个 offer 平均要投" value={Number.isFinite(perOffer) ? `${n(perOffer, 0)} 份` : '—'} />
      </div>
      <Panel title="漏斗各环节（人数）">
        <Bars
          height={150}
          data={[
            { label: '投递', value: applied },
            { label: '初筛过', value: s1 },
            { label: '一面过', value: s2 },
            { label: '终面过', value: s3 },
            { label: 'offer', value: offers },
          ]}
          format={(v) => n(v, 1)}
        />
      </Panel>
      <Panel title="哪一环最值得先改（其余不变，单独把这一环提高 5 个百分点）">
        <div className="grid grid-cols-2 gap-2">
          {sensitivity.map((s) => (
            <Stat key={s.name} label={s.name} value={`offer ${n(s.offers)}`} tone={s === best ? 'good' : 'default'} sub={`多 ${n(s.offers - offers)} 个`} />
          ))}
        </div>
      </Panel>
      <p className="text-xs leading-relaxed text-slate-400">
        转化率最低的那一环，就是你最大的短板：简历通过率低，先改简历和岗位匹配；面试通过率低，先补项目讲述和技能深度。
        各环节之间会相互影响，这里只是用来找"先改哪里"的粗略估算。
      </p>
    </LabFrame>
  );
}

/* ================= 4. 公司核查清单 ================= */

const COMPANY_CHECKS: Array<{ text: string; where: string }> = [
  { text: '公司能在国家企业信用信息公示系统查到，没有经营异常或严重行政处罚', where: 'gsxt.gov.cn' },
  { text: '在中国执行信息公开网查不到被执行或失信记录', where: 'zxgk.court.gov.cn' },
  { text: '裁判文书里与员工的劳动纠纷没有异常多', where: 'wenshu.court.gov.cn' },
  { text: '说得出靠什么赚钱、主要客户是谁', where: '反问 + 公开资料' },
  { text: '融资或盈利情况与宣传相符；工商年报的社保人数与"规模"大体对得上', where: '工商年报 / 融资新闻 / 财报' },
  { text: '招聘的公司、面试的公司、签合同的公司是同一家', where: 'offer 与合同主体' },
  { text: '岗位是新增还是替补说得清；前任离开的原因合理', where: '反问业务负责人' },
  { text: '薪资结构写进了书面 offer（保底 / 浮动 / 发放条件）', where: '书面 offer' },
  { text: '试用期长度、试用期工资、社保起缴时间都合规', where: 'offer 与合同条款' },
  { text: '加班节奏、on-call 安排问过了，回答具体', where: '反问直属领导 / 未来同事' },
  { text: '在职或离职员工的评价没有集中负面', where: '多渠道交叉了解' },
];

const CHECK_STATES = [
  { value: 0, label: '未查' },
  { value: 1, label: '没问题' },
  { value: 2, label: '有疑点' },
  { value: 3, label: '有问题' },
] as const;

function CompanyCheckLab() {
  const [states, setStates] = useState<number[]>(() => COMPANY_CHECKS.map(() => 0));
  const bad = states.filter((s) => s === 3).length;
  const doubt = states.filter((s) => s === 2).length;
  const unknown = states.filter((s) => s === 0).length;
  const verdict = bad > 0 ? { text: '先别急着去', tone: 'warn' as const, why: `有 ${bad} 项"有问题"，先把它们弄清楚` }
    : unknown > 0 ? { text: '还没查完', tone: 'accent' as const, why: `还有 ${unknown} 项没查` }
      : doubt >= 3 ? { text: '带着疑问去问', tone: 'warn' as const, why: `${doubt} 项有疑点，面试时逐条问清并留下书面答复` }
        : { text: '可以继续推进', tone: 'good' as const, why: doubt > 0 ? `${doubt} 项有疑点，问清楚即可` : '各项都没问题' };
  return (
    <LabFrame formula="逐条标记：没问题 / 有疑点 / 有问题 / 未查。任何一项“有问题”都值得先弄清楚再决定">
      <Panel title="核查清单（点击切换状态）">
        <div className="space-y-1.5">
          {COMPANY_CHECKS.map((c, i) => (
            <div key={i} className="rounded-lg border border-night-700 bg-night-950/40 px-2.5 py-2">
              <div className="mb-1.5 text-xs leading-relaxed text-slate-300">
                {c.text}
                <span className="ml-1.5 text-[10px] text-slate-500">查：{c.where}</span>
              </div>
              <div className="flex flex-wrap gap-1">
                {CHECK_STATES.map((s) => (
                  <button
                    key={s.value}
                    onClick={() => setStates((prev) => prev.map((v, k) => (k === i ? s.value : v)))}
                    aria-pressed={states[i] === s.value}
                    className={`rounded-md px-2 py-0.5 text-[11px] font-semibold transition-colors ${
                      states[i] === s.value
                        ? s.value === 1 ? 'bg-emerald-500/20 text-emerald-300' : s.value === 2 ? 'bg-amber-500/20 text-amber-300' : s.value === 3 ? 'bg-rose-500/20 text-rose-300' : 'bg-night-700 text-slate-300'
                        : 'text-slate-500 hover:text-slate-300'
                    }`}
                  >
                    {s.label}
                  </button>
                ))}
              </div>
            </div>
          ))}
        </div>
      </Panel>
      <div className="grid grid-cols-4 gap-2">
        <Stat label="没问题" value={String(states.filter((s) => s === 1).length)} tone="good" />
        <Stat label="有疑点" value={String(doubt)} tone="warn" />
        <Stat label="有问题" value={String(bad)} tone={bad > 0 ? 'warn' : 'default'} />
        <Stat label="未查" value={String(unknown)} />
      </div>
      <Stat label="结论" value={verdict.text} tone={verdict.tone} sub={verdict.why} />
      <p className="text-xs leading-relaxed text-slate-400">
        公开渠道只能排除明显的问题；真正可靠的信息来自面试中的反问、在职或离职员工的说法，以及写进 offer 的条款。几方互相矛盾时，以书面为准。
      </p>
    </LabFrame>
  );
}

/* ================= 5. 年总包与税后对比 ================= */

interface Offer { salary: number; months: number; bonus: number; allowance: number; signon: number; fund: number }
const defaultOffer = (patch: Partial<Offer>): Offer => ({ salary: 25000, months: 14, bonus: 0, allowance: 500, signon: 0, fund: 12, ...patch });

function offerNumbers(o: Offer) {
  const fixed = o.salary * o.months;
  const bonus = o.salary * o.bonus;
  const cash = fixed + bonus + o.allowance * 12 + o.signon;
  const fundSelf = (o.salary * o.fund) / 100 * 12;
  const fundYear = fundSelf * 2;
  // 个税粗略估算：年终奖单独计税；其余并入综合所得，扣除基本减除费用 6 万元和公积金个人缴存部分
  const taxable = fixed + o.allowance * 12 + o.signon - 60000 - fundSelf;
  const tax = taxAnnual(taxable) + taxBonus(bonus);
  const afterTax = cash - tax;
  return { fixed, bonus, cash, fundYear, tax, afterTax, steady: cash - o.signon };
}

function OfferEditor({ tag, o, set }: { tag: string; o: Offer; set: (next: Offer) => void }) {
  return (
    <Panel title={tag}>
      <div className="space-y-2">
        <Field label="月薪" unit="元" value={o.salary} min={3000} max={200000} step={500} onChange={(v) => set({ ...o, salary: v })} fmt={(v) => wan(v, 1)} />
        <Field label="保底薪数" unit="薪" value={o.months} min={12} max={30} step={0.5} onChange={(v) => set({ ...o, months: v })} fmt={(v) => `${trimNum(v, 1)} 薪`} />
        <Field label="浮动部分（按几个月月薪估）" unit="个月" value={o.bonus} min={0} max={12} step={0.5} onChange={(v) => set({ ...o, bonus: v })} />
        <Field label="每月补贴" unit="元" value={o.allowance} min={0} max={10000} step={100} onChange={(v) => set({ ...o, allowance: v })} />
        <Field label="签字费（一次性）" unit="元" value={o.signon} min={0} max={500000} step={5000} onChange={(v) => set({ ...o, signon: v })} fmt={(v) => wan(v, 1)} />
        <Field label="公积金缴存比例（个人与公司同比例，按全额工资缴）" unit="%" value={o.fund} min={0} max={12} step={1} onChange={(v) => set({ ...o, fund: v })} fmt={(v) => `${trimNum(v, 0)}%`} />
      </div>
    </Panel>
  );
}

function OfferCompareLab() {
  const [a, setA] = useState<Offer>(() => defaultOffer({}));
  const [b, setB] = useState<Offer>(() => defaultOffer({ salary: 28000, months: 12, bonus: 2, allowance: 0, signon: 50000 }));
  const ra = offerNumbers(a);
  const rb = offerNumbers(b);
  const diff = (x: number, y: number): string => (Math.abs(x - y) < 0.005 ? '持平' : `${x > y ? 'A' : 'B'} 多 ${wan(Math.abs(x - y))}`);
  return (
    <LabFrame formula="年现金 = 月薪 × 保底薪数 + 月薪 × 浮动月数 + 补贴 × 12 + 签字费；公积金年入账 = 月薪 × 比例 × 2 × 12">
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-2">
        <OfferEditor tag="Offer A" o={a} set={setA} />
        <OfferEditor tag="Offer B" o={b} set={setB} />
      </div>
      <Panel title="放到同一口径下比较（金额均为你填入的估算）">
        <div className="space-y-2">
          {[
            { label: '保底年收入（不含浮动、签字费）', a: ra.fixed + a.allowance * 12, b: rb.fixed + b.allowance * 12 },
            { label: '首年税前现金合计', a: ra.cash, b: rb.cash },
            { label: '次年起每年税前现金', a: ra.steady, b: rb.steady },
            { label: '公积金账户年入账（归个人所有）', a: ra.fundYear, b: rb.fundYear },
            { label: '首年个税估算', a: ra.tax, b: rb.tax },
            { label: '首年税后到手估算', a: ra.afterTax, b: rb.afterTax },
          ].map((row) => (
            <div key={row.label} className="grid grid-cols-[1fr_auto_auto_auto] items-center gap-3 rounded-lg border border-night-700 bg-night-950/40 px-2.5 py-1.5 text-xs">
              <span className="text-slate-400">{row.label}</span>
              <span className="font-mono text-slate-200">A {wan(row.a)}</span>
              <span className="font-mono text-slate-200">B {wan(row.b)}</span>
              <span className="font-mono text-lime-300">{diff(row.a, row.b)}</span>
            </div>
          ))}
        </div>
      </Panel>
      <p className="text-xs leading-relaxed text-slate-400">
        个税为粗略估算：按综合所得年度税率表和年终奖单独计税（现行政策执行至 2027 年 12 月 31 日）计算，已扣除基本减除费用 6 万元和公积金个人缴存部分，
        未计专项附加扣除和社保个人缴费。实际税额以你的具体情况为准。别只看月薪：保底、浮动、公积金基数和一次性费用都要摆到桌面上。
        公积金比例填 0 表示按"没有公积金"估算；按规定，职工和单位的缴存比例均不得低于 5%（《住房公积金管理条例》第十八条，2026 年 9 月 20 日起施行），具体上限以当地规定为准。
      </p>
    </LabFrame>
  );
}

/* ================= 6. 期望薪资推算 ================= */

function SalaryAskLab() {
  const [nowPay, setNowPay] = useState(24000);
  const [nowMonths, setNowMonths] = useState(12);
  const [floorPay, setFloorPay] = useState(28000);
  const [targetPay, setTargetPay] = useState(32000);
  const [theirPay, setTheirPay] = useState(29000);
  const nowYear = nowPay * nowMonths;
  const floorYear = floorPay * 12;
  const targetYear = targetPay * 12;
  const theirYear = theirPay * 12;
  const pct = (x: number) => `${x > nowYear ? '+' : ''}${n((x / nowYear - 1) * 100, 1)}%`;
  const reach = theirYear >= targetYear ? '达到目标' : theirYear >= floorYear ? '高于底线，低于目标' : '低于底线';
  return (
    <LabFrame formula="统一换算成年薪再比较：年薪 = 月薪 × 薪数；涨幅 = 新年薪 ÷ 现年薪 − 1">
      <Panel title="你的数字（均为教学假设）">
        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
          <Field label="现在的月薪" unit="元" value={nowPay} min={0} max={200000} step={500} onChange={setNowPay} fmt={(v) => wan(v, 1)} />
          <Field label="现在的薪数" unit="薪" value={nowMonths} min={8} max={30} step={0.5} onChange={setNowMonths} fmt={(v) => `${trimNum(v, 1)} 薪`} />
          <Field label="市场区间下沿（来自 JD 调研）" unit="元/月" value={floorPay} min={0} max={200000} step={500} onChange={setFloorPay} fmt={(v) => wan(v, 1)} />
          <Field label="目标月薪" unit="元" value={targetPay} min={0} max={200000} step={500} onChange={setTargetPay} fmt={(v) => wan(v, 1)} />
          <Field label="对方目前给出的月薪" unit="元" value={theirPay} min={0} max={200000} step={500} onChange={setTheirPay} fmt={(v) => wan(v, 1)} />
        </div>
      </Panel>
      <div className="grid grid-cols-2 gap-2">
        <Stat label="现在的年薪" value={wan(nowYear)} sub={`${wan(nowPay, 0)} × ${trimNum(nowMonths, 1)}`} />
        <Stat label="目标年薪" value={wan(targetYear)} sub={`相对现薪 ${pct(targetYear)}`} tone="accent" />
        <Stat label="报价区间（月薪）" value={targetPay >= floorPay ? `${wan(floorPay, 1)} – ${wan(targetPay, 1)}` : '目标低于下沿，先核对数字'} sub="下沿 = 市场区间下沿，上沿 = 目标" />
        <Stat label="对方报价的年薪" value={wan(theirYear)} sub={`相对现薪 ${pct(theirYear)}`} tone={reach === '低于底线' ? 'warn' : 'default'} />
      </div>
      <Stat label="对方报价的位置" value={reach} tone={reach === '达到目标' ? 'good' : reach === '低于底线' ? 'warn' : 'accent'} sub={
        reach === '达到目标'
          ? `比目标还多 ${wan(theirYear - targetYear)} / 年`
          : `离目标还差 ${wan(targetYear - theirYear)} / 年；两年就是 ${wan((targetYear - theirYear) * 2)}`
      } />
      <p className="text-xs leading-relaxed text-slate-400">
        报区间时，下沿要是你真正能接受的数，上沿留出还价空间；对方压价时，把比较口径从"月薪"换成"年总包"，
        并且记得：能写进 offer 的才算数。
      </p>
    </LabFrame>
  );
}

/* ================= 入口 ================= */

export function CareerLab({ kind }: { kind: CareerLabKind }) {
  switch (kind) {
    case 'resumeCheck': return <ResumeCheckLab />;
    case 'skillBet': return <SkillBetLab />;
    case 'funnel': return <FunnelLab />;
    case 'companyCheck': return <CompanyCheckLab />;
    case 'offerCompare': return <OfferCompareLab />;
    case 'salaryAsk': return <SalaryAskLab />;
  }
}
