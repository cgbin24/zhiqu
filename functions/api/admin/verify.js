/**
 * 管理员核对接口（POST /api/admin/verify，X-Admin-Key 鉴权）
 *
 * 输入一个兑换码，返回其状态：是否存在、范围、已用/上限次数、
 * 每次兑换的设备标识（脱敏）与时间。不下发 CORS 头。
 */
import { checkAdmin, deny, parseStoredScope } from '../../_lib/admin-auth';
import { json, normalizeCode, readJson, sha256Hex } from '../../_lib/core';

const CODE_RE = /^ZQ-[A-Z0-9]{4}-[A-Z0-9]{4}$/;

export async function onRequestPost({ request, env }) {
  const auth = await checkAdmin(env, request);
  if (!auth.ok) return deny(auth);
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);

  let body;
  try {
    body = await readJson(request);
  } catch (err) {
    return json({ ok: false, error: err?.error ?? 'bad request' }, err?.status ?? 400);
  }
  const code = normalizeCode(body?.code);
  if (!code) return json({ ok: false, error: 'missing code' }, 400);
  if (!CODE_RE.test(code)) return json({ ok: true, exists: false });

  try {
    const hash = await sha256Hex(code);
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
      scope: parseStoredScope(row.scope),
      maxUses: row.max_uses,
      usedCount: row.used_count,
      createdAt: row.created_at,
      uses: results.map((u) => ({ device: `${String(u.device_id).slice(0, 8)}…`, usedAt: u.used_at })),
    });
  } catch (err) {
    return json({ ok: false, error: String(err?.message ?? err).slice(0, 300) }, 500);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204 });
}
