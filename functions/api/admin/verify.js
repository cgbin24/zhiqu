/**
 * 管理员核对接口（POST /api/admin/verify，X-Admin-Key 鉴权）
 *
 * 输入一个兑换码，返回其状态：是否存在、范围、已用/上限次数、
 * 每次兑换的设备标识（脱敏）与时间。
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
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
  if (!env.ADMIN_KEY) return false;
  if (key.length !== env.ADMIN_KEY.length) return false;
  let diff = 0;
  for (let i = 0; i < key.length; i++) diff |= key.charCodeAt(i) ^ env.ADMIN_KEY.charCodeAt(i);
  return diff === 0;
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  if (!checkAdmin(env, request)) return json({ ok: false, error: 'unauthorized' }, 401);
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'bad request' }, 400); }
  const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
  if (!code) return json({ ok: false, error: 'missing code' }, 400);

  const hash = await sha256Hex(code);
  try {
    const row = await db
      .prepare('SELECT substr(code_hash, 1, 12) AS id, scope, label, max_uses, used_count, created_at FROM redemption_codes WHERE code_hash = ?1')
      .bind(hash)
      .first();
    if (!row) return json({ ok: true, exists: false });
    const { results } = await db
      .prepare('SELECT device_id, used_at FROM redemption_uses WHERE code_hash = ?1 ORDER BY used_at DESC')
      .bind(hash)
      .all();
    return json({
      ok: true,
      exists: true,
      id: row.id,
      label: row.label,
      scope: JSON.parse(row.scope),
      maxUses: row.max_uses,
      usedCount: row.used_count,
      createdAt: row.created_at,
      uses: results.map((u) => ({ device: `${u.device_id.slice(0, 8)}…`, usedAt: u.used_at })),
    });
  } catch (err) {
    return json({ ok: false, error: String(err?.message ?? err) }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
