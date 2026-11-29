/**
 * 管理员兑换码接口（仅超级管理员，X-Admin-Key 鉴权）
 *
 * GET  /api/admin/codes  —— 码列表（不含明码：哈希前缀 + 范围 + 已用/上限）
 * POST /api/admin/codes  —— 批量生成随机码（明码仅在创建响应中返回一次，
 *                            服务端只存 SHA-256 哈希，生成后无法找回）
 *
 * 环境变量：ADMIN_KEY（Pages secret，wrangler pages secret put ADMIN_KEY）
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type, X-Admin-Key',
  'Access-Control-Max-Age': '86400',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

function checkAdmin(env, request) {
  const key = request.headers.get('X-Admin-Key') || '';
  if (!env.ADMIN_KEY) return false; // 未配置密钥时一律拒绝
  if (key.length !== env.ADMIN_KEY.length) return false;
  // 恒定时间比较，防时序侧信道
  let diff = 0;
  for (let i = 0; i < key.length; i++) diff |= key.charCodeAt(i) ^ env.ADMIN_KEY.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 码字符集去掉易混淆的 0/O/1/I/L；ZQ-XXXX-XXXX 共 32^8 ≈ 1.1 万亿组合 */
const ALPHABET = 'ABCDEFGHJKMNPQRSTUVWXYZ23456789';
function genCode() {
  const bytes = new Uint8Array(8);
  crypto.getRandomValues(bytes);
  const chars = Array.from(bytes).map((b) => ALPHABET[b % ALPHABET.length]);
  return `ZQ-${chars.slice(0, 4).join('')}-${chars.slice(4).join('')}`;
}

/** GET：码列表（管理核对用） */
export async function onRequestGet({ request, env }) {
  if (!checkAdmin(env, request)) return json({ ok: false, error: 'unauthorized' }, 401);
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);
  try {
    const { results } = await db
      .prepare('SELECT substr(code_hash, 1, 12) AS id, scope, label, max_uses, used_count, created_at FROM redemption_codes ORDER BY created_at DESC LIMIT 500')
      .all();
    return json({ ok: true, codes: results.map((r) => ({ ...r, scope: JSON.parse(r.scope) })) });
  } catch (err) {
    return json({ ok: false, error: String(err?.message ?? err) }, 500);
  }
}

/** POST：批量生成随机码（明码仅此一次返回） */
export async function onRequestPost({ request, env }) {
  if (!checkAdmin(env, request)) return json({ ok: false, error: 'unauthorized' }, 401);
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'bad request' }, 400); }
  const scope = body?.scope;
  const label = typeof body?.label === 'string' && body.label.trim() ? body.label.trim().slice(0, 40) : '课程解锁';
  const maxUses = Math.max(1, Math.min(9999, Math.round(Number(body?.maxUses)) || 1));
  const count = Math.max(1, Math.min(50, Math.round(Number(body?.count)) || 1));
  // 范围校验：all / lang / module 三种合法形态
  const scopeValid =
    scope && (
      scope.type === 'all' ||
      (scope.type === 'lang' && typeof scope.lang === 'string') ||
      (scope.type === 'module' && typeof scope.lang === 'string' && typeof scope.module === 'string')
    );
  if (!scopeValid) return json({ ok: false, error: 'invalid scope' }, 400);

  try {
    const issued = [];
    const stmt = db.prepare('INSERT INTO redemption_codes (code_hash, scope, label, max_uses, used_count, created_at) VALUES (?1, ?2, ?3, ?4, 0, ?5)');
    const seenHashes = new Set();
    for (let i = 0; i < count; i++) {
      const code = genCode();
      const hash = await sha256Hex(code);
      if (seenHashes.has(hash)) continue; // 撞码极小概率，跳过
      seenHashes.add(hash);
      await stmt.bind(hash, JSON.stringify(scope), label, maxUses, Date.now()).run();
      issued.push({ code, label, scope, maxUses });
    }
    return json({ ok: true, codes: issued });
  } catch (err) {
    return json({ ok: false, error: String(err?.message ?? err) }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
