/**
 * 管理接口公共鉴权（/api/admin/* 共用）
 *
 * 模型：请求头 X-Admin-Key 与 Pages Secret ADMIN_KEY 逐字符恒定时间比较。
 * 未配置密钥 / 未带密钥 / 密钥错误 → 完全相同的 401 响应体，
 * 不向未登录方泄露"服务端是否已配置密钥"之类的状态。
 *
 * 防在线撞库：同一来源 IP 在 15 分钟窗口内最多 20 次校验失败，超限返回 429。计数分两层 ——
 * 实例内存（挡突发、零成本）与 D1（跨实例一致：线上请求会分散到多个 Worker 实例，
 * 纯内存计数拦不住），见 rate-limit.js。限流存储不可用时退回内存层，不影响正常登录。
 */
import { clientIp, json, resetBucket } from './core';
import { checkLimit, clearHits, recordAttempt } from './rate-limit';

/** 15 分钟内同一 IP 最多 20 次密钥校验失败 */
const MAX_FAILS = 20;
const FAIL_WINDOW_MS = 15 * 60_000;

function sameSecret(a, b) {
  if (a.length !== b.length) return false;
  let diff = 0;
  for (let i = 0; i < a.length; i++) diff |= a.charCodeAt(i) ^ b.charCodeAt(i);
  return diff === 0;
}

/**
 * @returns {Promise<{ ok: true } | { ok: false, status: 401 | 429, retryAfterSec?: number }>}
 */
export async function checkAdmin(env, request) {
  const ip = clientIp(request);
  const spec = { bucket: 'admin-fail', key: ip, limit: MAX_FAILS, windowMs: FAIL_WINDOW_MS };
  const verdict = await checkLimit(env.DB, [spec]);
  if (verdict.limited) return { ok: false, status: 429, retryAfterSec: verdict.retryAfterSec };

  const expected = typeof env.ADMIN_KEY === 'string' ? env.ADMIN_KEY : '';
  const given = request.headers.get('X-Admin-Key') || '';
  if (expected && sameSecret(given, expected)) {
    resetBucket('admin-fail', ip); // 密钥正确即管理员本人，清掉此前的失败计数
    if (verdict.hits && verdict.hits[0].hits > 0) await clearHits(env.DB, spec);
    return { ok: true };
  }
  await recordAttempt(env.DB, [spec], verdict.hits);
  return { ok: false, status: 401 };
}

/** 把 checkAdmin 的拒绝结果转成响应 */
export function deny(auth) {
  if (auth.status === 429) {
    return json({ ok: false, error: 'too many attempts' }, 429, { 'Retry-After': String(auth.retryAfterSec ?? 60) });
  }
  return json({ ok: false, error: 'unauthorized' }, 401);
}

/* ---------------- 兑换码解锁范围 ---------------- */

/** 六大模块 id（与前端 types.ModuleId 一致） */
const MODULE_IDS = new Set(['basic', 'paradigm', 'advanced', 'tips', 'best', 'integration']);
const ID_RE = /^[a-z0-9]{1,16}$/;

/**
 * 把请求里的 scope 归一化为白名单字段，形态非法返回 null。
 * 课程 id 是否真实存在由前端下拉（课程注册表）保证；这里保证的是：只落库干净的
 * { type, lang?, module? }，未知 id 在前端不会命中任何课程，解锁不了额外内容。
 */
export function normalizeScope(scope) {
  if (!scope || typeof scope !== 'object' || Array.isArray(scope)) return null;
  if (scope.type === 'all') return { type: 'all' };
  if (typeof scope.lang !== 'string' || !ID_RE.test(scope.lang)) return null;
  if (scope.type === 'lang') return { type: 'lang', lang: scope.lang };
  if (scope.type === 'module' && typeof scope.module === 'string' && MODULE_IDS.has(scope.module)) {
    return { type: 'module', lang: scope.lang, module: scope.module };
  }
  return null;
}

/**
 * 解析库中落盘的 scope JSON。能归一化就归一化；旧数据形态不符时只保留字符串字段
 * （type 原样保留，绝不会把局部范围"升级"为全站）；彻底无法解析则标记为 invalid ——
 * 兑换时按损坏码拒绝且不扣次数，台账里显示"范围数据异常"，绝不当成全站码。
 */
export function parseStoredScope(text) {
  let parsed;
  try {
    parsed = JSON.parse(text);
  } catch {
    return { type: 'invalid' };
  }
  const normalized = normalizeScope(parsed);
  if (normalized) return normalized;
  if (parsed && typeof parsed === 'object' && !Array.isArray(parsed) && typeof parsed.type === 'string') {
    const legacy = { type: parsed.type };
    if (typeof parsed.lang === 'string') legacy.lang = parsed.lang.slice(0, 32);
    if (typeof parsed.module === 'string') legacy.module = parsed.module.slice(0, 32);
    return legacy;
  }
  return { type: 'invalid' };
}
