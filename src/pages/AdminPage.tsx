import { useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, ListChecks, Plus, ShieldAlert, TicketCheck } from 'lucide-react';
import { emitToast } from '@/lib/toast-bus';

/**
 * 超级管理员控制台（#/admin）—— 兑换码生成 / 核对 / 台账。
 *
 * 鉴权：X-Admin-Key（Pages Secret ADMIN_KEY），密钥仅保存在管理员本机
 * localStorage，服务端校验；未配置或密钥错误时接口一律 401。
 * 明码安全：随机码仅在生成响应中返回一次，服务端只存 SHA-256 哈希。
 */

const KEY_STORAGE = 'zhiqu.admin.key';

interface RedemptionScope {
  type: 'all' | 'lang' | 'module';
  lang?: string;
  module?: string;
}

interface IssuedCode {
  code: string;
  label: string;
  scope: RedemptionScope;
  maxUses: number;
}

interface CodeRow {
  id: string;
  label: string;
  scope: RedemptionScope;
  max_uses: number;
  used_count: number;
  created_at: number;
}

interface VerifyResult {
  ok: boolean;
  exists?: boolean;
  id?: string;
  label?: string;
  scope?: RedemptionScope;
  maxUses?: number;
  usedCount?: number;
  createdAt?: number;
  uses?: { device: string; usedAt: number }[];
}

function scopeText(scope: RedemptionScope): string {
  if (scope.type === 'all') return '全站全部课程';
  if (scope.type === 'lang') return `${scope.lang} 全课程`;
  return `${scope.lang} · ${scope.module} 模块`;
}

function scopeTextZh(scope: RedemptionScope): string {
  if (scope.type === 'all') return '全站全部课程';
  if (scope.type === 'lang') return scope.lang === 'english' ? '英语 · 全课程' : `${scope.lang} · 全课程`;
  const moduleName: Record<string, string> = {
    basic: '入门生存', paradigm: '日常对话', advanced: '阅读翻译',
    tips: '听力特训', best: '职场社交', integration: '毕业挑战',
  };
  return scope.lang === 'english' ? `英语 · ${moduleName[scope.module ?? ''] ?? scope.module}模块` : scopeText(scope);
}

export function AdminPage() {
  const [adminKey, setAdminKey] = useState('');
  const [keyDraft, setKeyDraft] = useState('');
  const [showKey, setShowKey] = useState(false);
  const [authed, setAuthed] = useState(false);

  // 生成表单
  const [scopeType, setScopeType] = useState<'all' | 'lang' | 'module'>('lang');
  const [moduleOf, setModuleOf] = useState('advanced');
  const [label, setLabel] = useState('阅读翻译模块解锁');
  const [maxUses, setMaxUses] = useState(1);
  const [count, setCount] = useState(1);
  const [issuing, setIssuing] = useState(false);
  const [issued, setIssued] = useState<IssuedCode[]>([]);

  // 核对
  const [verifyDraft, setVerifyDraft] = useState('');
  const [verifyResult, setVerifyResult] = useState<VerifyResult | null>(null);

  // 台账
  const [codeRows, setCodeRows] = useState<CodeRow[]>([]);

  useEffect(() => {
    try {
      const saved = localStorage.getItem(KEY_STORAGE) ?? '';
      setAdminKey(saved);
      setKeyDraft(saved);
    } catch { /* 忽略 */ }
  }, []);

  const headers = useCallback((): HeadersInit => ({ 'Content-Type': 'application/json', 'X-Admin-Key': adminKey }), [adminKey]);

  const loadCodes = useCallback(async (key: string) => {
    try {
      const res = await fetch('/api/admin/codes', { headers: { 'X-Admin-Key': key } });
      const data = await res.json().catch(() => null);
      if (res.ok && data?.ok) {
        setCodeRows(data.codes);
        setAuthed(true);
      } else {
        setAuthed(false);
      }
    } catch {
      setAuthed(false);
    }
  }, []);

  // 密钥变更后自动尝试拉取台账（校验密钥有效性）
  useEffect(() => {
    if (adminKey) void loadCodes(adminKey);
    else setAuthed(false);
  }, [adminKey, loadCodes]);

  const saveKey = () => {
    try {
      localStorage.setItem(KEY_STORAGE, keyDraft.trim());
      setAdminKey(keyDraft.trim());
      emitToast({ kind: 'info', text: keyDraft.trim() ? '管理密钥已保存到本机' : '已清除本机密钥' });
    } catch { /* 忽略 */ }
  };

  const issueCodes = async () => {
    if (issuing) return;
    const scope: RedemptionScope =
      scopeType === 'all'
        ? { type: 'all' }
        : scopeType === 'lang'
          ? { type: 'lang', lang: 'english' }
          : { type: 'module', lang: 'english', module: moduleOf };
    setIssuing(true);
    try {
      const res = await fetch('/api/admin/codes', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ scope, label, maxUses, count }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        emitToast({ kind: 'info', text: data?.error === 'unauthorized' ? '管理密钥无效' : '生成失败，请重试' });
        if (data?.error === 'unauthorized') setAuthed(false);
        return;
      }
      setIssued(data.codes);
      emitToast({ kind: 'info', text: `已生成 ${data.codes.length} 个兑换码（明码仅此一次展示）` });
      void loadCodes(adminKey);
    } catch {
      emitToast({ kind: 'info', text: '网络异常，请稍后重试' });
    } finally {
      setIssuing(false);
    }
  };

  const doVerify = async () => {
    if (!verifyDraft.trim()) return;
    setVerifyResult(null);
    try {
      const res = await fetch('/api/admin/verify', {
        method: 'POST',
        headers: headers(),
        body: JSON.stringify({ code: verifyDraft.trim() }),
      });
      const data = await res.json().catch(() => null);
      if (!res.ok || !data?.ok) {
        emitToast({ kind: 'info', text: data?.error === 'unauthorized' ? '管理密钥无效' : '核对失败，请重试' });
        return;
      }
      setVerifyResult(data);
    } catch {
      emitToast({ kind: 'info', text: '网络异常，请稍后重试' });
    }
  };

  const copyIssued = () => {
    const text = issued.map((c) => c.code).join('\n');
    void navigator.clipboard.writeText(text).then(() => emitToast({ kind: 'info', text: '已复制全部兑换码' }));
  };

  return (
    <div className="mx-auto max-w-3xl space-y-5">
      <div className="rounded-2xl border border-amber-500/30 bg-amber-500/5 p-5">
        <div className="flex items-center gap-2">
          <ShieldAlert size={18} className="text-amber-400" />
          <h1 className="font-bold text-slate-100">超级管理员控制台</h1>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          兑换码的生成、核对与台账管理。明码仅在生成时展示一次，服务端只保存哈希 —— 请妥善保管管理密钥，切勿外传。
        </p>
      </div>

      {/* 管理密钥 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-100">
          <KeyRound size={16} className={authed ? 'text-emerald-400' : 'text-slate-500'} />
          管理密钥 {authed ? '· 已通过校验' : adminKey ? '· 校验失败，请检查' : '· 未配置'}
        </h2>
        <p className="mb-3 text-xs text-slate-500">密钥保存在本机浏览器，用于调用管理接口（X-Admin-Key）。</p>
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative min-w-0 flex-1">
            <input
              value={keyDraft}
              onChange={(e) => setKeyDraft(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') saveKey(); }}
              type={showKey ? 'text' : 'password'}
              placeholder="输入 ADMIN_KEY"
              spellCheck={false}
              className="w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2.5 pr-10 font-mono text-sm text-slate-100 outline-none placeholder:text-slate-600 focus:border-quest-500/60"
            />
            <button
              type="button"
              onClick={() => setShowKey((v) => !v)}
              className="absolute right-2 top-1/2 grid h-7 w-7 -translate-y-1/2 place-items-center rounded-md text-slate-500 transition-colors hover:bg-night-800 hover:text-slate-300"
              title={showKey ? '隐藏密钥' : '查看密钥'}
              aria-label={showKey ? '隐藏密钥' : '查看密钥'}
            >
              {showKey ? <EyeOff size={15} /> : <Eye size={15} />}
            </button>
          </div>
          <button
            onClick={saveKey}
            className="shrink-0 rounded-xl bg-quest-500/15 px-4 py-2.5 text-sm font-semibold text-quest-300 hover:bg-quest-500/25"
          >
            保存并校验
          </button>
        </div>
      </div>

      {/* 生成兑换码 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-100">
          <Plus size={16} className="text-quest-400" /> 生成兑换码
        </h2>
        <p className="mb-4 text-xs text-slate-500">随机生成（ZQ-XXXX-XXXX，去除易混淆字符），明码仅本次展示。</p>
        <div className="grid gap-3 sm:grid-cols-2">
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-400">解锁范围</span>
            <select
              value={scopeType}
              onChange={(e) => setScopeType(e.target.value as 'all' | 'lang' | 'module')}
              className="w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-quest-500/60"
            >
              <option value="all">全站全部课程</option>
              <option value="lang">英语 · 全课程</option>
              <option value="module">英语 · 指定模块</option>
            </select>
          </label>
          {scopeType === 'module' && (
            <label className="block">
              <span className="mb-1 block text-[11px] font-semibold text-slate-400">模块</span>
              <select
                value={moduleOf}
                onChange={(e) => setModuleOf(e.target.value)}
                className="w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-quest-500/60"
              >
                <option value="basic">入门生存</option>
                <option value="paradigm">日常对话</option>
                <option value="advanced">阅读翻译</option>
                <option value="tips">听力特训</option>
                <option value="best">职场社交</option>
                <option value="integration">毕业挑战</option>
              </select>
            </label>
          )}
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-400">备注名称（展示给兑换者）</span>
            <input
              value={label}
              onChange={(e) => setLabel(e.target.value)}
              maxLength={40}
              className="w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-quest-500/60"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-400">每个码可兑换次数</span>
            <input
              type="number"
              min={1}
              max={9999}
              value={maxUses}
              onChange={(e) => setMaxUses(Math.max(1, Math.min(9999, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-quest-500/60"
            />
          </label>
          <label className="block">
            <span className="mb-1 block text-[11px] font-semibold text-slate-400">生成数量（1-50）</span>
            <input
              type="number"
              min={1}
              max={50}
              value={count}
              onChange={(e) => setCount(Math.max(1, Math.min(50, Number(e.target.value) || 1)))}
              className="w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2 text-sm text-slate-100 outline-none focus:border-quest-500/60"
            />
          </label>
          <div className="flex items-end">
            <button
              onClick={() => { void issueCodes(); }}
              disabled={issuing || !adminKey}
              className="w-full rounded-xl bg-quest-500/15 px-4 py-2 text-sm font-semibold text-quest-300 transition-colors hover:bg-quest-500/25 disabled:opacity-40"
            >
              {issuing ? '生成中…' : '生成兑换码'}
            </button>
          </div>
        </div>
        {issued.length > 0 && (
          <div className="mt-4 rounded-xl border border-gold-400/30 bg-gold-400/5 p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="text-xs font-bold text-gold-300">⚠ 兑换码明码（仅此一次展示，请立即保存）</span>
              <button onClick={copyIssued} className="rounded-lg border border-gold-400/40 px-2.5 py-1 text-[11px] font-semibold text-gold-300 hover:bg-gold-400/10">
                复制全部
              </button>
            </div>
            <div className="space-y-1 font-mono text-sm text-slate-100">
              {issued.map((c) => (
                <div key={c.code}>{c.code} <span className="font-sans text-[10px] text-slate-500">· {c.label} · {scopeTextZh(c.scope)} · {c.maxUses} 次</span></div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* 核对兑换码 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-100">
          <TicketCheck size={16} className="text-quest-400" /> 核对兑换码
        </h2>
        <div className="flex flex-wrap items-center gap-2">
          <input
            value={verifyDraft}
            onChange={(e) => setVerifyDraft(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') void doVerify(); }}
            placeholder="输入要核对的兑换码"
            spellCheck={false}
            className="min-w-0 flex-1 rounded-xl border border-night-600 bg-night-950 px-3 py-2.5 font-mono text-sm uppercase text-slate-100 outline-none placeholder:font-sans placeholder:normal-case placeholder:text-slate-600 focus:border-quest-500/60"
          />
          <button
            onClick={() => { void doVerify(); }}
            disabled={!adminKey}
            className="shrink-0 rounded-xl bg-quest-500/15 px-4 py-2.5 text-sm font-semibold text-quest-300 hover:bg-quest-500/25 disabled:opacity-40"
          >
            核对
          </button>
        </div>
        {verifyResult && (
          <div className="mt-3 rounded-xl bg-night-950/60 p-3 text-xs">
            {!verifyResult.exists ? (
              <span className="text-slate-500">该兑换码不存在</span>
            ) : (
              <div className="space-y-1 text-slate-300">
                <div>码标识 <span className="font-mono text-slate-100">{verifyResult.id}</span> · {verifyResult.label} · {scopeTextZh(verifyResult.scope ?? { type: 'all' })}</div>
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
      </div>

      {/* 台账 */}
      <div className="rounded-2xl border border-night-700 bg-night-900 p-5">
        <h2 className="mb-1 flex items-center gap-2 font-bold text-slate-100">
          <ListChecks size={16} className="text-quest-400" /> 兑换码台账
          <span className="text-xs font-normal text-slate-500">（共 {codeRows.length} 个，明码不可找回）</span>
        </h2>
        {codeRows.length === 0 ? (
          <p className="text-xs text-slate-500">暂无兑换码 —— 生成后此处显示台账。</p>
        ) : (
          <div className="space-y-1.5">
            {codeRows.map((r) => (
              <div key={r.id} className="flex flex-wrap items-center gap-2 rounded-lg bg-night-950/60 px-3 py-1.5 text-xs">
                <span className="font-mono text-slate-500">{r.id}…</span>
                <span className="text-slate-300">{r.label}</span>
                <span className="text-slate-500">{scopeTextZh(r.scope)}</span>
                <span className={`ml-auto font-mono ${r.used_count >= r.max_uses ? 'text-rose-300' : 'text-emerald-400'}`}>
                  {r.used_count}/{r.max_uses}
                </span>
                <span className="text-[10px] text-slate-600">{new Date(r.created_at).toLocaleDateString()}</span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
