/**
 * 管理员兑换码接口（仅超级管理员，X-Admin-Key 鉴权）
 *
 * GET  /api/admin/codes  —— 码列表（不含明码：哈希前缀 + 范围 + 已用/上限）
 * POST /api/admin/codes  —— 批量生成随机码（明码仅在创建响应中返回一次，
 *                            服务端只存 SHA-256 哈希，生成后无法找回）
 *
 * 环境变量：ADMIN_KEY（Pages secret，wrangler pages secret put ADMIN_KEY）
 * 不下发 CORS 头：控制台与接口同源，跨站请求由浏览器拦截。
 */
import { checkAdmin, deny, normalizeScope, parseStoredScope } from '../../_lib/admin-auth';
import { HttpError, json, readJson, sha256Hex } from '../../_lib/core';

const LIST_SQL =
  'SELECT substr(code_hash, 1, 12) AS id, scope, label, max_uses, used_count, created_at FROM redemption_codes ORDER BY created_at DESC LIMIT 500';

/** 码字符集去掉易混淆的 0/O/1/I/L；ZQ-XXXX-XXXX 共 32^8 ≈ 1.1 万亿组合 */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function genCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  // 256 是 32 的整数倍，取模无偏置
  const chars = Array.from(bytes, (b) => ALPHABET[b % ALPHABET.length]);
  return `ZQ-${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

function clampInt(value, min, max, fallback) {
  const n = Math.round(Number(value));
  return Number.isFinite(n) ? Math.min(max, Math.max(min, n)) : fallback;
}

/** 管理接口面向已登录管理员：业务错误原样返回，其余异常带摘要（便于排查 D1 问题） */
function fail(err) {
  if (err instanceof HttpError) return json({ ok: false, error: err.error }, err.status);
  return json({ ok: false, error: String(err?.message ?? err).slice(0, 300) }, 500);
}

/**
 * 生成 count 个不重复的码并整批入库。
 * 单事务（db.batch）：要么整批入库，要么整批不入 —— 不会出现"已入库但明码没返回给管理员"
 * 的孤儿码。入库前先查一次哈希是否已被占用（不依赖表上的唯一约束），撞码则整批重生成。
 */
async function issue(db, scope, label, maxUses, count) {
  const scopeJson = JSON.stringify(scope);
  for (let attempt = 0; attempt < 3; attempt++) {
    const codes = new Set();
    while (codes.size < count) codes.add(genCode());
    const fresh = [];
    for (const code of codes) fresh.push({ code, hash: await sha256Hex(code) });

    const hashes = fresh.map((c) => c.hash);
    const placeholders = hashes.map((_, i) => `?${i + 1}`).join(', ');
    const { results } = await db
      .prepare(`SELECT code_hash FROM redemption_codes WHERE code_hash IN (${placeholders})`)
      .bind(...hashes)
      .all();
    const taken = new Set(results.map((r) => r.code_hash));
    const available = fresh.filter((c) => !taken.has(c.hash));
    if (available.length < count) continue; // 与库中已有码撞车（概率 ~1e-7 以下）

    const base = Date.now();
    await db.batch(
      available.map((c, i) =>
        db
          .prepare('INSERT INTO redemption_codes (code_hash, scope, label, max_uses, used_count, created_at) VALUES (?1, ?2, ?3, ?4, 0, ?5)')
          // 时间戳逐个 +1ms：台账按 created_at 排序时同批码保持稳定顺序
          .bind(c.hash, scopeJson, label, maxUses, base + i),
      ),
    );
    return available.map((c) => ({ code: c.code, label, scope, maxUses }));
  }
  throw new HttpError(503, 'code generation busy');
}

/** GET：码列表（管理核对用） */
export async function onRequestGet({ request, env }) {
  const auth = await checkAdmin(env, request);
  if (!auth.ok) return deny(auth);
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);
  try {
    const { results } = await db.prepare(LIST_SQL).all();
    return json({ ok: true, codes: results.map((r) => ({ ...r, scope: parseStoredScope(r.scope) })) });
  } catch (err) {
    return fail(err);
  }
}

/** POST：批量生成随机码（明码仅此一次返回） */
export async function onRequestPost({ request, env }) {
  const auth = await checkAdmin(env, request);
  if (!auth.ok) return deny(auth);
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);

  let body;
  try {
    body = await readJson(request);
  } catch (err) {
    return fail(err);
  }
  const scope = normalizeScope(body?.scope);
  if (!scope) return json({ ok: false, error: 'invalid scope' }, 400);
  const label = typeof body?.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 40) : '课程解锁';
  const maxUses = clampInt(body?.maxUses, 1, 9999, 1);
  const count = clampInt(body?.count, 1, 50, 1);

  try {
    return json({ ok: true, codes: await issue(db, scope, label, maxUses, count) });
  } catch (err) {
    return fail(err);
  }
}

/** 跨域预检不下发任何 CORS 头（浏览器会拦截跨站调用）；同源请求不会触发预检 */
export async function onRequestOptions() {
  return new Response(null, { status: 204 });
}
