import { lazy, Suspense, useCallback, useEffect, useState } from 'react';
import { Eye, EyeOff, KeyRound, LoaderCircle, LockKeyhole, ShieldCheck } from 'lucide-react';
import { emitToast } from '@/lib/toast-bus';
import { useAdminAuth } from '@/lib/admin-auth';

/**
 * 超级管理员控制台（#/admin）—— 入口与登录闸门
 *
 * 未通过服务端校验前，页面只渲染一个中性的密钥验证框：生成 / 核对 / 台账的标题、表单、
 * 规则说明等运营内容一律不进 DOM（不是置灰，是不渲染）。管理界面是独立的懒加载 chunk，
 * 只有校验通过后浏览器才会去下载它。
 *
 * 鉴权：X-Admin-Key（Pages Secret ADMIN_KEY）由服务端校验；登录态见 lib/admin-auth.ts。
 * 明码安全：随机码仅在生成响应中返回一次，服务端只存 SHA-256 哈希。
 */

/** 管理界面：仅登录后加载的独立 chunk */
const AdminConsole = lazy(() =>
  import('@/components/admin/AdminConsole').then((m) => ({ default: m.AdminConsole })),
);

/** 控制台无操作自动上锁时长 */
const IDLE_LOCK_MS = 30 * 60_000;

const INPUT =
  'w-full rounded-xl border border-night-600 bg-night-950 px-3 py-2.5 font-mono text-sm text-slate-100 outline-none placeholder:font-sans placeholder:text-slate-600 focus:border-quest-500/60';

export function AdminPage() {
  const verified = useAdminAuth((s) => s.verified);
  const [consoleOpen, setConsoleOpen] = useState(() => useAdminAuth.getState().verified);
  const open = useCallback(() => setConsoleOpen(true), []);
  const lock = useCallback(() => setConsoleOpen(false), []);

  // 登录成功即打开控制台；回到未登录（任一接口 401 / 退出）即关闭
  useEffect(() => {
    setConsoleOpen(verified);
  }, [verified]);

  if (!verified || !consoleOpen) return <AdminGate locked={verified} onUnlock={open} />;

  return (
    <Suspense fallback={<ConsoleFallback />}>
      <AdminConsole onLock={lock} idleLockMs={IDLE_LOCK_MS} />
    </Suspense>
  );
}

/**
 * 登录闸门。locked = 身份已验证但控制台被锁（空闲超时 / 手动锁定）：一键重新验证即可解锁。
 */
function AdminGate({ locked, onUnlock }: { locked: boolean; onUnlock: () => void }) {
  const key = useAdminAuth((s) => s.key);
  const checking = useAdminAuth((s) => s.checking);
  const error = useAdminAuth((s) => s.error);
  const login = useAdminAuth((s) => s.login);
  const logout = useAdminAuth((s) => s.logout);
  const [draft, setDraft] = useState(key);
  const [showKey, setShowKey] = useState(false);

  const submit = async () => {
    if (checking) return;
    if (locked) {
      // 身份仍有效，verified 不会变化 —— 需显式打开控制台
      if (await login(key)) onUnlock();
      return;
    }
    if (!draft.trim()) return;
    if (await login(draft)) emitToast({ kind: 'info', text: '身份验证通过' });
  };

  return (
    <div className="mx-auto max-w-md py-16">
      <div className="rounded-2xl border border-night-700 bg-night-900 p-6">
        <div className="flex items-center gap-2">
          {locked ? (
            <ShieldCheck size={18} className="text-emerald-400" />
          ) : (
            <LockKeyhole size={18} className="text-amber-400" />
          )}
          <h1 className="font-bold text-slate-100">{locked ? '控制台已锁定' : '管理员验证'}</h1>
        </div>

        {locked ? (
          <>
            <p className="mt-2 text-xs text-slate-500">解锁需要重新验证密钥。</p>
            <div className="mt-5 flex flex-wrap gap-2">
              <button
                onClick={() => { void submit(); }}
                disabled={checking}
                className="rounded-xl bg-quest-500/15 px-4 py-2.5 text-sm font-semibold text-quest-300 hover:bg-quest-500/25 disabled:opacity-40"
              >
                {checking ? '验证中…' : '解锁'}
              </button>
              <button
                onClick={logout}
                disabled={checking}
                className="rounded-xl border border-night-600 px-4 py-2.5 text-sm font-semibold text-slate-400 hover:bg-night-800 hover:text-slate-200 disabled:opacity-40"
              >
                清除密钥并退出
              </button>
            </div>
            <GateStatus error={error} />
          </>
        ) : (
          <>
            <p className="mt-2 text-xs text-slate-500">此区域受限，请输入管理密钥。</p>
            <div className="mt-5 flex flex-wrap items-center gap-2">
              <div className="relative min-w-0 flex-1">
                <KeyRound size={15} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-600" />
                <input
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => { if (e.key === 'Enter') void submit(); }}
                  type={showKey ? 'text' : 'password'}
                  placeholder="管理密钥"
                  autoComplete="off"
                  spellCheck={false}
                  autoFocus
                  aria-label="管理密钥"
                  className={`${INPUT} pl-9 pr-10`}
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
                onClick={() => { void submit(); }}
                disabled={checking || !draft.trim()}
                className="shrink-0 rounded-xl bg-quest-500/15 px-4 py-2.5 text-sm font-semibold text-quest-300 hover:bg-quest-500/25 disabled:opacity-40"
              >
                {checking ? '验证中…' : '验证'}
              </button>
            </div>
            <GateStatus error={error} />
          </>
        )}
      </div>
    </div>
  );
}

function GateStatus({ error }: { error: string | null }) {
  if (!error) return null;
  const text =
    error === 'unauthorized'
      ? '密钥无效'
      : error === 'too-many'
        ? '尝试次数过多，请稍后再试'
        : '验证服务暂不可用，请检查网络后重试';
  return <p className="mt-3 text-xs text-rose-300">{text}</p>;
}

function ConsoleFallback() {
  return (
    <div className="grid min-h-[40vh] place-items-center text-slate-500">
      <LoaderCircle size={22} className="animate-spin text-quest-400" />
    </div>
  );
}
