/**
 * Pages Functions 公共工具（/api/redeem 与 /api/admin/* 共用）
 *
 * 这个目录（下划线开头）只放公共模块，不对应任何路由。
 */

/** 带状态码的业务错误：处理器 catch 后原样返回；其余异常一律按 500 处理 */
export class HttpError extends Error {
  constructor(status, error) {
    super(error);
    this.status = status;
    this.error = error;
  }
}

/** 统一 JSON 响应：一律 no-store —— 管理 / 兑换响应带鉴权语义，不得进入浏览器 HTTP 缓存 */
export function json(data, status = 200, headers = {}) {
  return new Response(JSON.stringify(data), {
    status,
    headers: { 'Content-Type': 'application/json', 'Cache-Control': 'no-store', ...headers },
  });
}

/**
 * 公共跨域头 —— 只给匿名接口用（/api/redeem：pages.dev 备用入口 / 本地直连）。
 * 管理接口不下发任何 CORS 头：控制台与接口同源，无需 CORS；跨站页面发起的请求交给浏览器拦截。
 */
export const PUBLIC_CORS = {
  'Access-Control-Allow-Origin': '*',
  'Access-Control-Allow-Methods': 'POST, OPTIONS',
  'Access-Control-Allow-Headers': 'Content-Type',
  'Access-Control-Max-Age': '86400',
};

export async function sha256Hex(text) {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest), (b) => b.toString(16).padStart(2, '0')).join('');
}

/** 来源 IP（Cloudflare 边缘注入，不可伪造）；本地 miniflare 下为回环地址 */
export function clientIp(request) {
  return request.headers.get('CF-Connecting-IP') || 'unknown';
}

/** 读取 JSON 请求体（限长，防超大报文占内存）；非法 → 400 */
export async function readJson(request, maxBytes = 4096) {
  if (Number(request.headers.get('Content-Length') || 0) > maxBytes) throw new HttpError(413, 'payload too large');
  const text = await request.text();
  if (text.length > maxBytes) throw new HttpError(413, 'payload too large');
  try {
    return JSON.parse(text);
  } catch {
    throw new HttpError(400, 'bad request');
  }
}

/** 兑换码规范化：去空白、转大写（生成时的哈希即基于 ZQ-XXXX-XXXX 大写规范形） */
export function normalizeCode(value) {
  return typeof value === 'string' ? value.replace(/\s+/g, '').toUpperCase() : '';
}

/* ---------------- 内存滑动窗口限流 ---------------- */

/** `${bucket}|${key}` -> 命中时间戳（升序；长度 ≤ limit，被刷也不会撑大内存） */
const buckets = new Map();
const SWEEP_AFTER_MS = 60 * 60_000;
const MAX_KEYS = 10000;

function activeHits(k, windowMs) {
  const cutoff = Date.now() - windowMs;
  const hits = (buckets.get(k) || []).filter((t) => t > cutoff);
  if (hits.length) buckets.set(k, hits);
  else buckets.delete(k);
  return hits;
}

/**
 * 内存滑动窗口限流（每个 Worker isolate 独立；零存储、不消耗 D1）。
 *
 * Cloudflare 边缘默认不按 IP 限流，这里给"在线撞库"加一道零成本兜底：被限流的请求
 * 在触达 D1 之前就被拒绝，顺带保护 D1 免费额度不被刷爆。isolate 之间不共享计数，
 * 多 isolate 下阈值只是近似值 —— 它是纵深防御的一层，不是唯一防线。
 *
 * @returns null（未超限）或 { retryAfterSec }
 */
export function isRateLimited(bucket, key, limit, windowMs) {
  const hits = activeHits(`${bucket}|${key}`, windowMs);
  if (hits.length < limit) return null;
  return { retryAfterSec: Math.max(1, Math.ceil((hits[0] + windowMs - Date.now()) / 1000)) };
}

/** 记一次命中；已达限额的请求不再记录 */
export function recordHit(bucket, key, limit, windowMs) {
  const k = `${bucket}|${key}`;
  const hits = activeHits(k, windowMs);
  if (hits.length >= limit) return;
  hits.push(Date.now());
  buckets.set(k, hits);
  if (buckets.size > MAX_KEYS) {
    const stale = Date.now() - SWEEP_AFTER_MS;
    for (const [bk, arr] of buckets) if (arr[arr.length - 1] < stale) buckets.delete(bk);
    if (buckets.size > MAX_KEYS) buckets.clear(); // 极端情况下宁可放行，也不让内存成为攻击面
  }
}

export function resetBucket(bucket, key) {
  buckets.delete(`${bucket}|${key}`);
}
