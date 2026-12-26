-- 智码 CodeQuest 在线人数（Pages Functions + D1）表结构
-- 执行（一次性）：npx wrangler d1 execute zhiqu-presence --remote --file=cloudflare/d1/schema.sql
-- 函数内含等价的 CREATE TABLE IF NOT EXISTS 自愈逻辑，此文件用于显式初始化与审阅。

CREATE TABLE IF NOT EXISTS sessions (
  sid       TEXT PRIMARY KEY,      -- 会话 id（sessionStorage 生成，≤64 字符）
  last_seen INTEGER NOT NULL        -- 最近心跳时间戳（ms）
);

CREATE INDEX IF NOT EXISTS idx_sessions_last_seen ON sessions (last_seen);

-- 兑换码相关表（functions/api/redeem.js、functions/api/admin/*）
-- 线上两张表已创建；下面是代码读写的全部列（新环境 / 本地调试时初始化用）。
-- 这是与代码一致的最小结构，线上实际建表语句以 D1 为准；CREATE IF NOT EXISTS 不会改动已存在的表。

CREATE TABLE IF NOT EXISTS redemption_codes (
  code_hash  TEXT PRIMARY KEY,          -- 明码的 SHA-256（十六进制）；明码本身从不落库
  scope      TEXT NOT NULL,             -- 解锁范围 JSON：{type:'all'|'lang'|'module', lang?, module?}
  label      TEXT NOT NULL,             -- 备注名称（展示给兑换者，≤40 字）
  max_uses   INTEGER NOT NULL,          -- 可兑换次数上限
  used_count INTEGER NOT NULL DEFAULT 0,
  created_at INTEGER NOT NULL           -- 生成时间戳（ms）
);

CREATE TABLE IF NOT EXISTS redemption_uses (
  code_hash TEXT NOT NULL,              -- → redemption_codes.code_hash
  device_id TEXT NOT NULL,              -- 浏览器本地设备标识（核对时仅展示前 8 位）
  used_at   INTEGER NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_redemption_uses_code_device ON redemption_uses (code_hash, device_id);

-- 限流计数（functions/_lib/rate-limit.js）：管理密钥失败 / 兑换尝试按"来源 + 窗口"计数，
-- 跨 Worker 实例一致。函数首次使用时自愈建表（CREATE IF NOT EXISTS），此处留档。
CREATE TABLE IF NOT EXISTS rate_limit_hits (
  k            TEXT PRIMARY KEY,       -- 规则键：bucket|key，如 admin-fail|<ip>、redeem-dev|<ip>|<deviceId>
  hits         INTEGER NOT NULL,       -- 窗口内命中次数
  window_start INTEGER NOT NULL        -- 窗口起点（ms）
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_hits_window ON rate_limit_hits (window_start);
