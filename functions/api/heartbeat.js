/**
 * 智码 CodeQuest —— 在线人数统计 API（Pages Functions + D1）
 *
 * 与静态站点同源部署（/api/heartbeat），主站自定义域名与 pages.dev 备用域名
 * 均直接可用，无需独立 Worker / 路由；本地开发经 vite 代理或 CORS 直连。
 *
 * 语义（与前端 src/lib/presence.ts 对齐）：
 * - 客户端每 30s POST 一次心跳（sessionStorage 会话 id，≤64 字符）
 * - 95s 无心跳的会话视为离线（90s 容差 + 5s 余量，容忍后台标签页节流）
 * - 响应直接携带当前在线数，前端零额外请求
 *
 * CORS 全开：pages.dev 备用入口 / 本地回退直连也能调用。
 * D1（免费档）：心跳为 upsert 单行 + 过期清理，规模为访客级，远低于配额。
 */

const TTL = 95_000;

const CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

function json(data, status = 200) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { ...CORS, 'Content-Type': 'application/json' },
  });
}

/** 表结构自愈：部署时执行 cloudflare/d1/schema.sql，此处按 isolate 冷启动兜底一次 */
let schemaReady = false;
function ensureSchema(db) {
  if (schemaReady) return Promise.resolve();
  return db
    .batch([
      db.prepare('CREATE TABLE IF NOT EXISTS sessions (sid TEXT PRIMARY KEY, last_seen INTEGER NOT NULL)'),
      db.prepare('CREATE INDEX IF NOT EXISTS idx_sessions_last_seen ON sessions (last_seen)'),
    ])
    .then(() => {
      schemaReady = true;
    });
}

/** POST /api/heartbeat：记录会话心跳并返回在线数 */
export async function onRequestPost({ request, env }) {
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);

  const now = Date.now();
  try {
    await ensureSchema(db);

    let sid = null;
    try {
      const body = await request.json();
      if (body && typeof body.sid === 'string' && body.sid.length <= 64) sid = body.sid;
    } catch { /* 心跳体异常：仍返回当前计数 */ }

    const cutoff = now - TTL;
    if (sid) {
      await db.batch([
        db.prepare(
          'INSERT INTO sessions (sid, last_seen) VALUES (?1, ?2) ON CONFLICT(sid) DO UPDATE SET last_seen = ?2'
        ).bind(sid, now),
        db.prepare('DELETE FROM sessions WHERE last_seen < ?1').bind(cutoff),
      ]);
    } else {
      await db.prepare('DELETE FROM sessions WHERE last_seen < ?1').bind(cutoff).run();
    }

    const row = await db.prepare('SELECT COUNT(*) AS count FROM sessions').first();
    return json({ ok: true, count: row?.count ?? 0, ts: now });
  } catch (err) {
    return json({ ok: false, error: String(err?.message ?? err) }, 500);
  }
}

/** GET /api/heartbeat：只读在线数（连通性验证 / 调试用，不记录心跳） */
export async function onRequestGet({ env }) {
  const db = env.DB;
  if (!db) return json({ ok: false, error: 'D1 binding "DB" missing' }, 500);
  try {
    await ensureSchema(db);
    const row = await db.prepare('SELECT COUNT(*) AS count FROM sessions').first();
    return json({ ok: true, count: row?.count ?? 0, ts: Date.now() });
  } catch (err) {
    return json({ ok: false, error: String(err?.message ?? err) }, 500);
  }
}

/** 跨域预检（pages.dev 备用入口 / 本地回退直连时触发） */
export async function onRequestOptions() {
  return new Response(null, { status: 204, headers: CORS });
}
