/**
 * 兑换码解锁系统 —— 服务端核销（/api/redeem）+ 本地解锁记录。
 *
 * 设计要点：
 * - 码明码只在管理员生成时返回一次，服务端只存 SHA-256 哈希；客户端无码表。
 * - 全局次数控制在服务端（D1 原子递增，默认 1 次，跨设备严格生效）。
 * - 同一设备重复兑换同一码幂等返回，不重复消耗次数。
 * - 兑换成功后把范围记录进本地 localStorage（isLevelUnlocked 据此放行）；
 *   记录结构稳定，未来迁移账号体系时可直接映射。
 * - 已验证的管理员本机享有"管理员豁免"：无需兑换码即可学习全部关卡。
 */

import { isAdminVerified } from '@/lib/admin-auth';

export type RedemptionScope =
  | { type: 'all' }
  | { type: 'lang'; lang: string }
  | { type: 'module'; lang: string; module: string };

export interface RedemptionRecord {
  id: string;
  label: string;
  scope: RedemptionScope;
  redeemedAt: number;
}

const KEY = 'zhiqu.redemptions.v1';
const DEVICE_KEY = 'zhiqu.device.id';

/** 浏览器设备标识：兑换幂等与服务端去重用（本地生成，不含隐私信息） */
function getDeviceId(): string {
  let id = '';
  try {
    id = localStorage.getItem(DEVICE_KEY) ?? '';
  } catch { id = ''; }
  if (!id) {
    id = (crypto.randomUUID?.() ?? `dev-${Date.now()}-${Math.random().toString(36).slice(2, 10)}`).slice(0, 64);
    try {
      localStorage.setItem(DEVICE_KEY, id);
    } catch { /* 忽略 */ }
  }
  return id;
}

function readAll(): RedemptionRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(list: RedemptionRecord[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* 存储满等异常忽略 */ }
}

function recordForScope(scope: RedemptionScope, label: string, hash: string): RedemptionRecord {
  return { id: hash.slice(0, 12), label, scope, redeemedAt: Date.now() };
}

/**
 * 兑换：服务端校验 + 全局次数控制。
 * 成功后本地记录范围（重复兑换同一码会幂等成功，不重复入账）。
 */
export async function redeemCode(input: string): Promise<{ ok: boolean; label?: string; message: string }> {
  const code = input.trim().toUpperCase();
  if (!code) return { ok: false, message: '请输入兑换码' };
  try {
    const res = await fetch('/api/redeem', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code, deviceId: getDeviceId() }),
    });
    const data = await res.json().catch(() => null);
    if (!res.ok || !data?.ok) {
      if (data?.error === 'exhausted') return { ok: false, message: '该兑换码已被使用（仅可使用一次）' };
      if (res.status === 429) return { ok: false, message: '尝试次数过多，请稍后再试' };
      if (res.status === 404) return { ok: false, message: '兑换码无效，请检查后重试' };
      if (data?.error === 'invalid code') return { ok: false, message: '兑换码无效，请检查后重试' };
      return { ok: false, message: '兑换服务暂不可用，请稍后重试' };
    }
    const scope = data.scope as RedemptionScope;
    const label = (data.label as string) ?? '课程解锁';
    const hash = await sha256Hex(code);
    if (!readAll().some((r) => r.id === hash.slice(0, 12))) {
      writeAll([...readAll(), recordForScope(scope, label, hash)]);
    }
    return { ok: true, label, message: data.alreadyRedeemed ? `该兑换码已生效：${label}` : `兑换成功！已解锁：${label}` };
  } catch {
    return { ok: false, message: '网络异常，请检查网络后重试' };
  }
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 当前全部兑换记录（按兑换时间倒序） */
export function getRedemptions(): RedemptionRecord[] {
  return readAll().sort((a, b) => b.redeemedAt - a.redeemedAt);
}

/** 撤销本地兑换记录（解锁恢复为进度驱动；服务端次数不返还） */
export function clearRedemptions(): void {
  try {
    localStorage.removeItem(KEY);
  } catch { /* 忽略 */ }
}

/**
 * 关卡是否被"进度之外"的途径放行（同步读，供关卡解锁判定）：
 * - 管理员豁免：本机管理密钥已通过服务端校验 → 全部关卡开放
 * - 兑换码：记录范围覆盖全站 / 该课程 / 该模块
 */
export function isRedemptionCovering(lang: string, module: string): boolean {
  if (isAdminVerified()) return true;
  for (const r of readAll()) {
    const s = r.scope;
    if (s.type === 'all') return true;
    if (s.type === 'lang' && s.lang === lang) return true;
    if (s.type === 'module' && s.lang === lang && s.module === module) return true;
  }
  return false;
}
