/**
 * 兑换码核销 API（POST /api/redeem） —— 匿名接口
 *
 * 服务端全局次数控制：同一码跨设备共享 used_count，原子递增防并发超用；
 * 同一设备重复兑换同一码幂等返回（不重复计数）。
 * 请求体：{ code, deviceId }；deviceId 为浏览器本地生成的设备标识。
 *
 * 限流（按来源 IP 与 IP+设备）：码空间约 1.1 万亿，单次尝试成本是几次 D1 查询 ——
 * 不限流既是在线撞库的口子，也会把 D1 免费额度刷爆。计数分实例内存与 D1 两层，
 * 保证"同一来源窗口内最多 N 次"对全站成立（见 _lib/rate-limit.js）。
 * 错误响应只给通用文案，不回显内部异常。
 */
import { PUBLIC_CORS, clientIp, json, normalizeCode, readJson, sha256Hex } from '../_lib/core';
import { checkLimit, recordAttempt } from '../_lib/rate-limit';
import { parseStoredScope } from '../_lib/admin-auth';

/** 每 IP 10 分钟最多 120 次尝试（给同一出口 NAT 下整班同时兑换留足余量） */
const IP_LIMIT = 120;
/** 每 IP + 设备 10 分钟最多 10 次（正常用户兑换一两个码绰绰有余） */
const DEVICE_LIMIT = 10;
const WINDOW_MS = 10 * 60_000;

export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'service unavailable' }, 500);

  let body;
  try {
    body = await readJson(request);
  } catch (err) {
    return json({ ok: false, error: err?.error ?? 'bad request' }, err?.status ?? 400, PUBLIC_CORS);
  }
  const code = normalizeCode(body?.code);
  const deviceId = typeof body?.deviceId === 'string' ? body.deviceId.trim().slice(0, 64) : '';
  if (!code || !deviceId) return json({ ok: false, error: 'missing code/deviceId' }, 400, PUBLIC_CORS);

  const ip = clientIp(request);
  const specs = [
    { bucket: 'redeem-ip', key: ip, limit: IP_LIMIT, windowMs: WINDOW_MS },
    { bucket: 'redeem-dev', key: `${ip}|${deviceId}`, limit: DEVICE_LIMIT, windowMs: WINDOW_MS },
  ];
  const verdict = await checkLimit(db, specs);
  if (verdict.limited) {
    return json({ ok: false, error: 'too many attempts' }, 429, { ...PUBLIC_CORS, 'Retry-After': String(verdict.retryAfterSec) });
  }
  await recordAttempt(db, specs, verdict.hits);

  const hash = await sha256Hex(code);
  try {
    // 幂等快路径（一次往返读两行）：该设备已兑换过此码 → 直接返回范围，不写库
    const [priorRes, rowRes] = await db.batch([
      db.prepare('SELECT 1 AS x FROM redemption_uses WHERE code_hash = ?1 AND device_id = ?2').bind(hash, deviceId),
      db.prepare('SELECT scope, label FROM redemption_codes WHERE code_hash = ?1').bind(hash),
    ]);
    const prior = priorRes.results[0];
    const row = rowRes.results[0];
    if (!row) return json({ ok: false, error: 'invalid code' }, 404, PUBLIC_CORS);
    const scope = parseStoredScope(row.scope);
    if (prior) return json({ ok: true, scope, label: row.label, alreadyRedeemed: true }, 200, PUBLIC_CORS);
    if (scope.type === 'invalid') return json({ ok: false, error: 'code unavailable' }, 500, PUBLIC_CORS);

    // 占位 + 记录，单事务：UPDATE 仅在"还有名额且该设备未兑换过"时生效，
    // INSERT 以 UPDATE 的实际影响行数为闸门 —— 同一设备并发重复提交只会占用一个名额、落一条记录
    const [upd] = await db.batch([
      db
        .prepare(
          'UPDATE redemption_codes SET used_count = used_count + 1 WHERE code_hash = ?1 AND used_count < max_uses ' +
            'AND NOT EXISTS (SELECT 1 FROM redemption_uses WHERE code_hash = ?1 AND device_id = ?2)',
        )
        .bind(hash, deviceId),
      db
        .prepare('INSERT INTO redemption_uses (code_hash, device_id, used_at) SELECT ?1, ?2, ?3 WHERE (SELECT changes()) > 0')
        .bind(hash, deviceId, Date.now()),
    ]);

    if (upd.meta.changes) return json({ ok: true, scope, label: row.label }, 200, PUBLIC_CORS);

    // 未占到位：同设备并发重复提交时，另一次请求可能刚在本次读之后落库 → 幂等成功；否则名额已用完
    const again = await db
      .prepare('SELECT 1 AS x FROM redemption_uses WHERE code_hash = ?1 AND device_id = ?2')
      .bind(hash, deviceId)
      .first();
    if (again) return json({ ok: true, scope, label: row.label, alreadyRedeemed: true }, 200, PUBLIC_CORS);
    return json({ ok: false, error: 'exhausted' }, 410, PUBLIC_CORS);
  } catch {
    return json({ ok: false, error: 'service unavailable' }, 500, PUBLIC_CORS);
  }
}

export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: PUBLIC_CORS });
}
