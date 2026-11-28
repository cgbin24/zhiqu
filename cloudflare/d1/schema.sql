-- 智码 CodeQuest 在线人数（Pages Functions + D1）表结构
-- 执行（一次性）：npx wrangler d1 execute zhiqu-presence --remote --file=cloudflare/d1/schema.sql
-- 函数内含等价的 CREATE TABLE IF NOT EXISTS 自愈逻辑，此文件用于显式初始化与审阅。

CREATE TABLE IF NOT EXISTS sessions (
  sid       TEXT PRIMARY KEY,      -- 会话 id（sessionStorage 生成，≤64 字符）
  last_seen INTEGER NOT NULL        -- 最近心跳时间戳（ms）
);

CREATE INDEX IF NOT EXISTS idx_sessions_last_seen ON sessions (last_seen);
