/**
 * 限流存储：内存滑动窗口（每个 Worker isolate 独立、零成本）+ D1 计数（跨 isolate 一致）。
 *
 * 为什么两层：线上请求会分散到多个 Worker 实例，纯内存计数拦不住在线撞库
 * （线上实测 40 个并发同设备请求只拦下 3 个）；纯 D1 计数则每次尝试都消耗 D1 读写。
 * 这里内存层先挡住突发（不花 D1），D1 层保证"同一来源在一个窗口内最多 N 次"对全站成立。
 *
 * 失败策略：限流存储不可用（建表失败 / 查询报错 / 新来源建行额度用完）时，受影响的来源
 * 退回内存层，绝不因为限流本身让兑换或登录不可用。写入有保险丝但只管"建行"：
 * 已有计数行的递增永远放行，单一来源刷得再猛也关不掉别人的保护（见 NEW_KEY_CAP）。
 *
 * 表 rate_limit_hits 由这里按 isolate 冷启动自愈建表（首次使用时一次 CREATE IF NOT EXISTS）。
 */
import { isRateLimited, recordHit } from './core';

const DDL = [
  'CREATE TABLE IF NOT EXISTS rate_limit_hits (k TEXT PRIMARY KEY, hits INTEGER NOT NULL, window_start INTEGER NOT NULL)',
  'CREATE INDEX IF NOT EXISTS idx_rate_limit_hits_window ON rate_limit_hits (window_start)',
];

/**
 * 写入保险丝：每个 isolate 每 10 分钟最多为 100 个"新来源"建行，防止海量不同来源
 * （僵尸网络）把 D1 免费写配额（10 万行 / 天）刷爆。只管建行，不管递增 ——
 * 已有行的递增永远放行：每个 key 一个窗口内最多递增到它的限额，天然有界。
 * 这样单一来源刷得再猛，也只是用光自己的限额，不会让别的来源失去 D1 层保护。
 */
const NEW_KEY_CAP = 100;
const NEW_KEY_CAP_WINDOW_MS = 10 * 60_000;
/** 建表失败后多久再试 */
const RETRY_DDL_AFTER_MS = 60_000;
/** 过期行的清理概率（随写入顺带执行，表保持很小） */
const CLEANUP_SAMPLE = 0.02;
const ROW_TTL_MS = 60 * 60_000;

let tableReady = false;
let tableFailedAt = 0;

async function ensureTable(db) {
  if (tableReady) return true;
  if (Date.now() - tableFailedAt < RETRY_DDL_AFTER_MS) return false;
  try {
    await db.batch(DDL.map((sql) => db.prepare(sql)));
    tableReady = true;
    return true;
  } catch {
    tableFailedAt = Date.now();
    return false;
  }
}

let newKeyCount = 0;
let newKeyWindowStart = 0;
function takeNewKeyBudget() {
  const now = Date.now();
  if (now - newKeyWindowStart > NEW_KEY_CAP_WINDOW_MS) {
    newKeyWindowStart = now;
    newKeyCount = 0;
  }
  if (newKeyCount >= NEW_KEY_CAP) return false;
  newKeyCount++;
  return true;
}

/**
 * 规则：{ bucket, key, limit, windowMs }
 *   bucket + key 既是内存层计数桶的键，也是 D1 层计数行的主键（bucket|key），不同规则不要共用。
 */
function d1KeyOf(spec) {
  return `${spec.bucket}|${spec.key}`;
}

/**
 * 读一组规则的全站计数。
 * @returns {Promise<{ hits: number, retryAfterSec: number, exists: boolean }[] | null>}
 *   与 specs 等长；exists 表示库里已有该来源的计数行（可能已过期）；限流存储不可用时为 null
 */
export async function readHits(db, specs) {
  if (!db || !(await ensureTable(db))) return null;
  try {
    const now = Date.now();
    const keys = specs.map(d1KeyOf);
    const placeholders = keys.map((_, i) => `?${i + 1}`).join(', ');
    const { results } = await db
      .prepare(`SELECT k, hits, window_start FROM rate_limit_hits WHERE k IN (${placeholders})`)
      .bind(...keys)
      .all();
    const byKey = new Map(results.map((r) => [r.k, r]));
    return specs.map((spec, i) => {
      const row = byKey.get(keys[i]);
      if (!row) return { hits: 0, retryAfterSec: 0, exists: false };
      if (now - row.window_start >= spec.windowMs) return { hits: 0, retryAfterSec: 0, exists: true };
      return { hits: row.hits, retryAfterSec: Math.max(1, Math.ceil((row.window_start + spec.windowMs - now) / 1000)), exists: true };
    });
  } catch {
    return null;
  }
}

/**
 * 给一组规则各记一次命中。D1 层为固定窗口：从首次命中起算，过期后从 1 重新计数；
 * 增量在 SQL 内完成，并发 / 多实例同时写不会丢计数。
 * @returns {Promise<boolean>} 是否已落库
 */
export async function bumpHits(db, specs) {
  if (!db || !(await ensureTable(db))) return false;
  const now = Date.now();
  const stmts = specs.map((spec) =>
    db
      .prepare(
        'INSERT INTO rate_limit_hits (k, hits, window_start) VALUES (?1, 1, ?2) ON CONFLICT(k) DO UPDATE SET ' +
          'hits = CASE WHEN window_start <= ?3 THEN 1 ELSE hits + 1 END, ' +
          'window_start = CASE WHEN window_start <= ?3 THEN ?2 ELSE window_start END',
      )
      .bind(d1KeyOf(spec), now, now - spec.windowMs),
  );
  if (Math.random() < CLEANUP_SAMPLE) stmts.push(db.prepare('DELETE FROM rate_limit_hits WHERE window_start < ?1').bind(now - ROW_TTL_MS));
  try {
    await db.batch(stmts);
    return true;
  } catch {
    return false;
  }
}

/** 清除某条规则的计数（如管理员用正确密钥登录后，清掉此前的失败记录） */
export async function clearHits(db, spec) {
  try {
    await db.prepare('DELETE FROM rate_limit_hits WHERE k = ?1').bind(d1KeyOf(spec)).run();
  } catch {
    /* 清理失败无碍 */
  }
}

/**
 * 一次判定：内存层 + D1 层是否已超限。不写任何东西。
 * hits 为 D1 层读到的计数（限流存储不可用时为 null），调用方可复用，避免重复读。
 * @returns {Promise<{ limited: false, hits: { hits: number, retryAfterSec: number }[] | null } | { limited: true, retryAfterSec: number }>}
 */
export async function checkLimit(db, specs) {
  for (const spec of specs) {
    const memory = isRateLimited(spec.bucket, spec.key, spec.limit, spec.windowMs);
    if (memory) return { limited: true, retryAfterSec: memory.retryAfterSec };
  }
  const hits = await readHits(db, specs);
  if (hits) {
    for (let i = 0; i < specs.length; i++) {
      if (hits[i].hits >= specs[i].limit) return { limited: true, retryAfterSec: hits[i].retryAfterSec };
    }
  }
  return { limited: false, hits };
}

/** 记一次命中：内存层总是记；D1 层只给"已有行"或"还能建行的新来源"记（见 NEW_KEY_CAP） */
export async function recordAttempt(db, specs, hits) {
  for (const spec of specs) recordHit(spec.bucket, spec.key, spec.limit, spec.windowMs);
  if (!hits) return; // 限流存储不可用：退回内存层
  const tracked = specs.filter((_, i) => hits[i]?.exists || takeNewKeyBudget());
  if (tracked.length) await bumpHits(db, tracked);
}
