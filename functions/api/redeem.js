/**
 * 兑换码核销 API（POST /api/redeem）
 *
 * 服务端全局次数控制：同一码跨设备共享 used_count，原子递增防并发超用；
 * 同一设备重复兑换同一码幂等返回（不重复计数）。
 * 请求体：{ code, deviceId }；deviceId 为浏览器本地生成的设备标识。
 */

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);

  let body;
  try { body = await request.json(); } catch { return json({ ok: false, error: 'bad request' }, 400); }
  const code = typeof body?.code === 'string' ? body.code.trim().toUpperCase() : '';
  const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.slice(0, 64) : '';
  if (!code || !deviceId) return json({ ok: false, error: 'missing code/deviceId' }, 400);

  const hash = await sha256Hex(code);
  try {
    // 幂等：该设备已兑换过此码 → 直接返回范围，不重复计数
    const prior = await db
      .prepare('SELECT used_at FROM redemption_uses WHERE code_hash = ?1 AND device_id = ?2')
      .bind(hash, deviceId)
      .first();
    if (prior) {
      const row = await db
        .prepare('SELECT scope, label FROM redemption_codes WHERE code_hash = ?1')
        .bind(hash)
        .first();
      if (!row) return json({ ok: false, error: 'code missing' }, 404);
      return json({ ok: true, scope: JSON.parse(row.scope), label: row.label, alreadyRedeemed: true });
    }

    // 原子占位：used_count < max_uses 才递增（并发安全，严格控制兑换次数）
    const upd = await db
      .prepare('UPDATE redemption_codes SET used_count = used_count + 1 WHERE code_hash = ?1 AND used_count < max_uses')
      .bind(hash)
      .run();
    if (!upd.meta.changes) {
      const row = await db
        .prepare('SELECT label, max_uses, used_count FROM redemption_codes WHERE code_hash = ?1')
        .bind(hash)
        .first();
      if (!row) return json({ ok: false, error: 'invalid code' }, 404);
      return json({ ok: false, error: 'exhausted', label: row.label, maxUses: row.max_uses }, 410);
    }

    await db
      .prepare('INSERT INTO redemption_uses (code_hash, device_id, used_at) VALUES (?1, ?2, ?3)')
      .bind(hash, deviceId, Date.now())
      .run();

    const row = await db
      .prepare('SELECT scope, label FROM redemption_codes WHERE code_hash = ?1')
      .bind(hash)
      .first();
    if (!row) return json({ ok: false, error: 'code missing' }, 404);
    return json({ ok: true, scope: JSON.parse(row.scope), label: row.label });
  } catch (err) {
    return json({ ok: false, error: String(err?.message ?? err) }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
