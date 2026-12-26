import { useCallback, useEffect, useMemo, useState } from 'react';
import { Ban, Copy, KeyRound, ListChecks, LoaderCircle, Lock, LogOut, Plus, Search, ShieldAlert, ShieldCheck, TicketCheck, X } from 'lucide-react';
import { emitToast } from '@/lib/toast-bus';
import { useAdminAuth } from '@/lib/admin-auth';
import { defaultRedeemLabel, REDEEM_COURSES, scopeTextZh } from '@/lib/redeem-scope';
import type { StoredScope } from '@/lib/redeem-scope';
import type { RedemptionScope } from '@/lib/redemption';

/**
 * 超级管理员控制台 —— 兑换码生成 / 核对 / 台账
 *
 * 只在服务端校验通过后被 AdminPage 挂载（独立 chunk，未登录不会下载）。
 * 卸载即销毁：明码、台账、核对结果都只存在本组件的 state 里，上锁 / 401 / 退出后随组件一并消失。
 */

type ScopeKind = 'all' | 'lang' | 'module';

interface IssuedCode {
  code: string;
  label: string;
  scope: RedemptionScope;
  maxUses: number;
}

interface CodeRow {
  id: string;
  label: string;
  scope: StoredScope;
  max_uses: number;
  used_count: number;
  created_at: number;
}

interface VerifyResult {
  exists: boolean;
  id?: string;
  label?: string;
  scope?: StoredScope;
  maxUses?: number;
  usedCount?: number;
  createdAt?: number;
  uses?: { device: string; usedAt: number }[];
}

type ApiBody<T> = (T & { ok?: boolean; error?: string }) | null;

/** 管理接口请求：统一带密钥、绕过缓存；任何 401 立即回到未登录（AdminPage 随即卸载本组件） */
async function adminFetch<T>(path: string, init: { key: string; method?: 'GET' | 'POST'; body?: unknown }): Promise<{ status: number; data: ApiBody<T> }> {
  try {
    const res = await fetch(path, {
      method: init.method ?? 'GET',
      cache: 'no-store',
      headers: { 'Content-Type': 'application/json', 'X-Admin-Key': init.key },
      body: init.body === undefined ? undefined : JSON.stringify(init.body),
    });
    const data = (await res.json().catch(() => null)) as ApiBody<T>;
    if (res.status === 401) useAdminAuth.getState().onUnauthorized();
    return { status: res.status, data };
  } catch {
    return { status: 0, data: null };
  }
}

function describeFailure(status: number, data: ApiBody<unknown>): string {
  if (status === 401) return '管理密钥无效，请重新验证';
  if (status === 429) return '尝试次数过多，请稍后再试';
  if (status === 0) return '网络异常，请稍后重试';
  return data?.error === 'invalid scope' ? '解锁范围不合法' : '操作失败，请重试';
}

const FIELD = 'mb-1 block text-[11px] font-semibold text-slate-400';
const INPUT =
  'w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2 text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60';
const SELECT =
  'w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-quest-500/60';
const BTN =
  'inline-flex items-center justify-center gap-1.5 rounded-xl bg-quest-500/15 px-4 py-2 text-sm font-semibold text-quest-300 transition-colors hover:bg-quest-500/25 disabled:opacity-40';
const BTN_QUIET =
  'inline-flex items-center gap-1.5 rounded-lg border border-night-600 px-2.5 py-1 text-[11px] font-semibold text-slate-400 hover:bg-night-800 hover:text-slate-200';

export function AdminConsole({ onLock, idleLockMs }: { onLock: () => void; idleLockMs: number }) {
  const key = useAdminAuth((s) => s.key);
  const logout = useAdminAuth((s) => s.logout);

  // 生成表单
  const [kind, setKind] = useState<ScopeKind>('lang');
  const [courseId, setCourseId] = useState(REDEEM_COURSES[0]?.id ?? '');
  const [moduleId, setModuleId] = useState(REDEEM_COURSES[0]?.modules[0]?.id ?? '');
  const [label, setLabel] = useState(() => defaultRedeemLabel({ type: 'lang', lang: REDEEM_COURSES[0]?.id ?? '' }));
  const [maxUses, setMaxUses] = useState(1);
  const [count, setCount] = useState(1);
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState<IssuedCode[]>([]);

  // 核对
  const [verifyDraft, setVerifyDraft] = useState('');
  const [verifying, setVerifying] = useState(false);
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);

  // 台账（null = 加载中）
  const [rows, setRows] = useState<CodeRow[] | null>(null);
  const [query, setQuery] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'available' | 'exhausted'>('all');

  const totalLevels = useMemo(() => REDEEM_COURSES.reduce((sum, c) => sum + c.levelCount, 0), []);
  const course = REDEEM_COURSES.find((c) => c.id === courseId);
  const scope: RedemptionScope | null =
    kind === 'all'
      ? { type: 'all' }
      : !course
        ? null
        : kind === 'lang'
          ? { type: 'lang', lang: course.id }
          : { type: 'module', lang: course.id, module: moduleId };

  /** 改范围：换课程时模块回落到该课程第一章；备注名按新范围自动生成（之后可手改） */
  const applyScope = (nextKind: ScopeKind, nextCourseId: string, nextModuleId: string) => {
    const target = REDEEM_COURSES.find((c) => c.id === nextCourseId);
    let mid = nextModuleId;
    if (!target?.modules.some((m) => m.id === mid)) mid = target?.modules[0]?.id ?? '';
    const nextScope: RedemptionScope =
      nextKind === 'all'
        ? { type: 'all' }
        : nextKind === 'lang'
          ? { type: 'lang', lang: nextCourseId }
          : { type: 'module', lang: nextCourseId, module: mid };
    setKind(nextKind);
    setCourseId(nextCourseId);
    setModuleId(mid);
    setLabel(defaultRedeemLabel(nextScope));
  };

  const loadCodes = useCallback(async () => {
    const { status, data } = await adminFetch<{ codes: CodeRow[] }>('/api/admin/codes', { key });
    if (status === 200 && data?.ok) setRows(data.codes ?? []);
    else if (status !== 401) {
      setRows((prev) => prev ?? []);
      emitToast({ kind: 'info', text: describeFailure(status, data) });
    }
  }, [key]);

  useEffect(() => {
    void loadCodes();
  }, [loadCodes]);

  // 空闲自动上锁：任何交互都重置计时；到点卸载控制台（明码 / 台账随之销毁），身份仍有效
  useEffect(() => {
    let timer = setTimeout(onLock, idleLockMs);
    const arm = () => {
      clearTimeout(timer);
      timer = setTimeout(onLock, idleLockMs);
    };
    const events = ['pointerdown', 'keydown', 'wheel', 'touchstart', 'scroll'] as const;
    for (const e of events) window.addEventListener(e, arm, { passive: true });
    return () => {
      clearTimeout(timer);
      for (const e of events) window.removeEventListener(e, arm);
    };
  }, [onLock, idleLockMs]);

  const issueCodes = async () => {
    if (issuing || !scope) return;
    setIssuing(true);
    const { status, data } = await adminFetch<{ codes: IssuedCode[] }>('/api/admin/codes', {
      key,
      method: 'POST',
      body: { scope, label: label.trim(), maxUses, count },
    });
    setIssuing(false);
    if (status !== 200 || !data?.ok) {
      emitToast({ kind: 'info', text: describeFailure(status, data) });
      return;
    }
    setIssued(data.codes ?? []);
    emitToast({ kind: 'info', text: `已生成 ${(data.codes ?? []).length} 个兑换码（明码仅此一次展示）` });
    void loadCodes();
  };

  const doVerify = async () => {
    const code = verifyDraft.trim();
    if (!code || verifying) return;
    setVerifying(true);
    const { status, data } = await adminFetch<VerifyResult>('/api/admin/verify', { key, method: 'POST', body: { code } });
    setVerifying(false);
    if (status !== 200 || !data?.ok) {
      emitToast({ kind: 'info', text: describeFailure(status, data) });
      return;
    }
    setVerifyResult(data);
  };

  const copyIssued = () => {
    const text = issued.map((c) => c.code).join('\n');
    navigator.clipboard
      .writeText(text)
      .then(() => emitToast({ kind: 'info', text: `已复制 ${issued.length} 个兑换码` }))
      .catch(() => emitToast({ kind: 'info', text: '复制失败，请手动选择复制' }));
  };

  const quit = () => {
    if (confirm('退出将清除本机保存的管理密钥，下次需重新输入。确定退出？')) {
      logout();
      emitToast({ kind: 'info', text: '已退出管理员登录' });
    }
  };

  const shownRows = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (rows ?? []).filter((r) => {
      if (statusFilter === 'available' && r.used_count >= r.max_uses) return false;
      if (statusFilter === 'exhausted' && r.used_count < r.max_uses) return false;
      return !q || r.label.toLowerCase().includes(q) || r.id.toLowerCase().includes(q);
    });
  }, [rows, query, statusFilter]);

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      {/* 头部：控制台说明 + 会话操作（仅登录后可见） */}
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
        <div className="flex flex-wrap items-center gap-2">
          <ShieldAlert size={18} className="text-amber-400" />
          <h1 className="font-bold text-slate-100">超级管理员控制台</h1>
          <span className="ml-auto flex items-center gap-1 rounded-full border border-emerald-500/30 bg-emerald-500/10 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-300">
            <ShieldCheck size={12} /> 已验证
          </span>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          兑换码的生成、核对与台账管理。明码仅在生成时展示一次，服务端只保存哈希 —— 请妥善保管管理密钥，切勿外传。
        </p>
        <div className="mt-3 flex flex-wrap gap-2">
          <button onClick={onLock} className={BTN_QUIET}><Lock size={12} /> 锁定</button>
          <button onClick={quit} className={BTN_QUIET}><LogOut size={12} /> 退出并清除本机密钥</button>
        </div>
      </div>

      {/* 生成兑换码 */}
      <section className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-100">
          <Plus size={16} className="text-quest-400" /> 生成兑换码
        </h2>
        <p className="mb-4 text-xs text-slate-500">随机生成（ZQ-XXXX-XXXX，去除易混淆字符），明码仅本次展示。</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className={FIELD}>解锁范围</span>
            <select value={kind} onChange={(e) => applyScope(e.target.value as ScopeKind, courseId, moduleId)} className={SELECT}>
              <option value="all">全站全部课程（{totalLevels} 关）</option>
              <option value="lang">单门课程 · 全部模块</option>
              <option value="module">单门课程 · 指定模块</option>
            </select>
          </label>
          {kind !== 'all' && (
            <label className="block">
              <span className={FIELD}>课程</span>
              <select value={courseId} onChange={(e) => applyScope(kind, e.target.value, '')} className={SELECT}>
                {REDEEM_COURSES.map((c) => (
                  <option key={c.id} value={c.id}>{c.name}（{c.levelCount} 关）</option>
                ))}
              </select>
            </label>
          )}
          {kind === 'module' && (
            <label className="block">
              <span className={FIELD}>模块</span>
              <select value={moduleId} onChange={(e) => applyScope('module', courseId, e.target.value)} className={SELECT}>
                {(course?.modules ?? []).map((m, i) => (
                  <option key={m.id} value={m.id}>第 {i + 1} 章 · {m.name}</option>
                ))}
              </select>
            </label>
          )}
          <label className="block">
            <span className={FIELD}>备注名称（展示给兑换者）</span>
            <input value={label} onChange={(e) => setLabel(e.target.value)} maxLength={40} className={INPUT} />
          </label>
          <label className="block">
            <span className={FIELD}>每个码可兑换次数</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={maxUses}
              onChange={(e) => setMaxUses(Math.max(1, Math.min(9999, Math.floor(Number(e.target.value)) || 1)))}
              className={INPUT}
            />
          </label>
          <label className="block">
            <span className={FIELD}>生成数量（1-50）</span>
            <input
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(50, Math.floor(Number(e.target.value)) || 1)))}
              className={INPUT}
            />
          </label>
          <div className="flex items-end">
            <button onClick={() => { void issueCodes(); }} disabled={issuing || !scope} className={`${BTN} w-full`}>
              {issuing ? '生成中…' : '生成兑换码'}
            </button>
          </div>
        </div>
        {issued.length > 0 && (
          <div className="mt-4 rounded-xl border border-gold-400/30 bg-gold-400/5 p-3">
            <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
              <span className="text-xs font-bold text-gold-300">⚠ 兑换码明码（仅此一次展示，请立即保存）</span>
              <span className="flex gap-2">
                <button onClick={copyIssued} className={BTN_QUIET}><Copy size={12} /> 复制全部</button>
                <button onClick={() => setIssued([])} className={BTN_QUIET}><X size={12} /> 已保存，清除明码</button>
              </span>
            </div>
            <div className="space-y-1 font-mono text-sm text-slate-100">
              {issued.map((c) => (
                <div key={c.code}>
                  {c.code} <span className="font-sans text-[10px] text-slate-500">· {c.label} · {scopeTextZh(c.scope)} · {c.maxUses} 次</span>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* 核对兑换码 */}
      <section className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-100">
          <TicketCheck size={16} className="text-quest-400" /> 核对兑换码
        </h2>
        <div className="mt-3 flex flex-wrap items-center gap-2">
          <input
            value={verifyDraft}
            onChange={(e) => { setVerifyDraft(e.target.value); setVerifyResult(null); }}
            onKeyDown={(e) => { if (e.key === 'Enter') void doVerify(); }}
            placeholder="输入要核对的兑换码"
            spellCheck={false}
            className={`${INPUT} min-w-0 flex-1 py-2.5 font-mono uppercase placeholder:normal-case`}
          />
          <button onClick={() => { void doVerify(); }} disabled={!verifyDraft.trim() || verifying} className={`${BTN} shrink-0 py-2.5`}>
            {verifying ? '核对中…' : '核对'}
          </button>
        </div>
        {verifyResult && (
          <div className="mt-3 rounded-xl bg-night-950/60 p-3 text-xs">
            {!verifyResult.exists ? (
              <span className="text-slate-500">该兑换码不存在</span>
            ) : (
              <div className="space-y-1 text-slate-300">
                <div>码标识 <span className="font-mono text-slate-100">{verifyResult.id}</span> · {verifyResult.label} · {scopeTextZh(verifyResult.scope)}</div>
                <div>
                  使用状态：<span className={verifyResult.usedCount! >= verifyResult.maxUses! ? 'text-rose-300' : 'text-emerald-400'}>
                    {verifyResult.usedCount}/{verifyResult.maxUses} 次
                  </span>
                </div>
                {verifyResult.uses && verifyResult.uses.length > 0 && (
                  <div className="text-slate-500">
                    兑换记录：{verifyResult.uses.map((u) => `${u.device}（${new Date(u.usedAt).toLocaleString()}）`).join('、')}
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </section>

      {/* 台账 */}
      <section className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex flex-wrap items-center gap-2 font-bold text-slate-100">
          <ListChecks size={16} className="text-quest-400" /> 兑换码台账
          <span className="text-xs font-normal text-slate-500">（共 {rows?.length ?? '…'} 个，明码不可找回）</span>
        </h2>
        {rows !== null && rows.length > 0 && (
          <div className="mt-3 flex flex-wrap items-center gap-2">
            <div className="relative min-w-0 flex-1">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
              <input
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder="按备注名称或码标识筛选"
                className={`${INPUT} pl-8`}
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}
              aria-label="按使用状态筛选"
              className={`${SELECT} w-auto`}
            >
              <option value="all">全部状态</option>
              <option value="available">未用完</option>
              <option value="exhausted">已用完</option>
            </select>
          </div>
        )}
        {rows === null ? (
          <p className="mt-3 flex items-center gap-2 text-xs text-slate-500"><LoaderCircle size={13} className="animate-spin" /> 加载中…</p>
        ) : rows.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">暂无兑换码 —— 生成后此处显示台账。</p>
        ) : shownRows.length === 0 ? (
          <p className="mt-3 text-xs text-slate-500">没有符合筛选条件的兑换码。</p>
        ) : (
          <div className="mt-3 space-y-1.5">
            {shownRows.map((r) => {
              const exhausted = r.used_count >= r.max_uses;
              return (
                <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-night-950/60 px-3 py-1.5 text-xs">
                  <span className="font-mono text-slate-500">{r.id}…</span>
                  <span className="text-slate-300">{r.label}</span>
                  <span className="text-slate-500">{scopeTextZh(r.scope)}</span>
                  <span className={`ml-auto font-mono ${exhausted ? 'text-rose-300' : 'text-emerald-400'}`}>
                    {exhausted && <Ban size={11} className="mr-1 inline align-[-1px]" />}
                    {r.used_count}/{r.max_uses}
                  </span>
                  <span className="text-[10px] text-slate-600">{new Date(r.created_at).toLocaleDateString()}</span>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <p className="flex items-center gap-1.5 text-center text-[11px] text-slate-600">
        <KeyRound size={11} /> 密钥只保存在本机浏览器，用于调用管理接口（X-Admin-Key）
      </p>
    </div>
  );
}
