import { create } from 'zustand';

/**
 * 管理员登录态（前端侧）
 *
 * "已登录"的唯一定义：当前密钥在本次页面生命周期内被服务端（POST /api/admin/session）校验通过。
 * - 本机 localStorage 存有密钥 ≠ 已登录 —— 页面加载时先静默校验，通过才算；
 * - 任何管理接口返回 401 → 立即回到未登录并清除本机密钥（密钥可能已轮换或作废）；
 * - 网络异常 ≠ 已登录 —— 保持未登录，提示重试。
 *
 * 管理员豁免：已登录状态下，本机全部关卡视为已解锁（见 lib/redemption.ts）。
 */

const KEY_STORAGE = 'zhiqu.admin.key';
const SESSION_PATH = '/api/admin/session';
const VERIFY_TIMEOUT_MS = 4000;

export type AdminAuthError = 'unauthorized' | 'too-many' | 'network' | null;

type VerifyOutcome = 'ok' | 'unauthorized' | 'too-many' | 'network';

export interface AdminAuthState {
  /** 当前使用的密钥（本机保存的或刚输入的）；空串 = 未配置 */
  key: string;
  /** 服务端已在本次页面生命周期内校验通过 */
  verified: boolean;
  checking: boolean;
  error: AdminAuthError;
  /** 用给定密钥向服务端校验；通过则记到本机并置为已登录 */
  login: (key: string) => Promise<boolean>;
  /** 退出：清除本机密钥并回到未登录 */
  logout: () => void;
  /** 任一管理接口返回 401 时调用 */
  onUnauthorized: () => void;
}

async function verifyKey(key: string): Promise<VerifyOutcome> {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), VERIFY_TIMEOUT_MS);
  try {
    const res = await fetch(SESSION_PATH, {
      method: 'POST',
      headers: { 'X-Admin-Key': key },
      cache: 'no-store',
      signal: ctrl.signal,
    });
    if (res.ok) return 'ok';
    if (res.status === 401) return 'unauthorized';
    if (res.status === 429) return 'too-many';
    return 'network';
  } catch {
    return 'network';
  } finally {
    clearTimeout(timer);
  }
}

function readSavedKey(): string {
  try {
    return localStorage.getItem(KEY_STORAGE) ?? '';
  } catch {
    return '';
  }
}

function persistKey(key: string): void {
  try {
    if (key) localStorage.setItem(KEY_STORAGE, key);
    else localStorage.removeItem(KEY_STORAGE);
  } catch {
    /* 隐私模式等存储不可用：仅本次页面有效 */
  }
}

export const useAdminAuth = create<AdminAuthState>()((set, get) => {
  const verify = async (input: string): Promise<boolean> => {
    const key = input.trim();
    set({ key, checking: true, error: null });
    if (!key) {
      set({ checking: false, verified: false });
      return false;
    }
    const outcome = await verifyKey(key);
    if (get().key !== key) return false; // 校验期间密钥已被更换/清除：丢弃过期结果
    set({ checking: false });
    switch (outcome) {
      case 'ok':
        persistKey(key);
        set({ verified: true });
        return true;
      case 'unauthorized':
        persistKey('');
        set({ verified: false, error: 'unauthorized' });
        return false;
      case 'too-many':
        set({ verified: false, error: 'too-many' });
        return false;
      default:
        set({ verified: false, error: 'network' });
        return false;
    }
  };

  return {
    key: readSavedKey(),
    verified: false,
    checking: false,
    error: null,
    login: verify,
    logout: () => {
      persistKey('');
      set({ key: '', verified: false, checking: false, error: null });
    },
    onUnauthorized: () => {
      persistKey('');
      set({ verified: false, error: 'unauthorized' });
    },
  };
});

/** 本机是否为已验证的管理员（同步读，供关卡解锁判定使用） */
export function isAdminVerified(): boolean {
  return useAdminAuth.getState().verified;
}

/**
 * 应用启动时调用：本机存有密钥才发起一次静默校验，否则立即返回（普通用户零开销）。
 * 在首屏渲染前完成，关卡解锁判定（管理员豁免）在首次渲染时即为最终态。
 */
export async function bootstrapAdminAuth(): Promise<void> {
  const saved = readSavedKey();
  if (saved) await useAdminAuth.getState().login(saved);
}
