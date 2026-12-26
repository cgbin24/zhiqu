/**
 * 管理员登录校验（POST /api/admin/session，X-Admin-Key 鉴权）
 *
 * 只回答"密钥是否正确"（{ ok: true } / 401 / 429），不返回任何业务数据、不触达 D1 ——
 * 控制台的前端据此决定是否渲染管理界面（见 src/lib/admin-auth.ts）。
 * 用 POST 而非 GET：GET 会被 Service Worker / 中间缓存按 URL 复用，登录校验必须每次直达服务端。
 */
import { checkAdmin, deny } from '../../_lib/admin-auth';
import { json } from '../../_lib/core';

export async function onRequestPost({ request, env }) {
  const auth = await checkAdmin(env, request);
  if (!auth.ok) return deny(auth);
  return json({ ok: true });
}

/** 其余方法一律 405（不落到静态资源回退，避免对 API 路径返回 index.html） */
export async function onRequest() {
  return json({ ok: false, error: 'method not allowed' }, 405, { Allow: 'POST' });
}
