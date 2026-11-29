/**
 * 兑换码解锁系统 —— 纯前端方案（与现有 localStorage 进度架构一致，无账号依赖）。
 *
 * 可行性设计要点：
 * - 源码只存兑换码的 SHA-256 哈希（构建产物中不含明码，防直接翻包）；
 *   兑换时对输入做同样哈希比对。
 * - 解锁记录（哈希标识 + 范围 + 时间）独立存 localStorage，不侵入进度 store；
 *   未来若接入账号/服务端（D1 撤销、激活统计），记录结构可直接迁移。
 * - isLevelUnlocked() 内部叠加本模块判定：关卡页与课程地图两处调用点零改动生效。
 * - 范围三级：全站 all / 全语言 lang / 单模块 module。
 */

export type RedemptionScope =
  | { type: 'all' }
  | { type: 'lang'; lang: string }
  | { type: 'module'; lang: string; module: string };

export interface RedemptionRecord {
  /** 兑换码哈希前 12 位（标识，不含明码） */
  id: string;
  label: string;
  scope: RedemptionScope;
  redeemedAt: number;
}

/** 兑换码表：SHA-256(输入 trim + 大写) → 范围 */
const CODE_HASHES: Record<string, { scope: RedemptionScope; label: string }> = {
  // 全站全部课程
  'c352370a8d5ecea54d9a1891411d651ac81450d9cb0773459878979cda6e7352': { scope: { type: 'all' }, label: '全站全部课程' },
  // 英语全课程
  'e47c04ad4a1683f3add3be02c9ff17b2a12c7d569f89ec52d003178994e5ab93': { scope: { type: 'lang', lang: 'english' }, label: '英语 · 全课程' },
  // 英语各模块
  'b8878802c09dda451d29587387ee988127ed06e13dca251320f2b88d3beaf93b': { scope: { type: 'module', lang: 'english', module: 'basic' }, label: '英语 · 入门生存模块' },
  'df6b078ce39a53e5c6f715be5f1acec4d93a2d8585d77b033585ba263e6e8a38': { scope: { type: 'module', lang: 'english', module: 'paradigm' }, label: '英语 · 日常对话模块' },
  'de155f3733668a6ccd9f77351c7649ca654b8385fc04b86d06d1d4e2bb054a6e': { scope: { type: 'module', lang: 'english', module: 'advanced' }, label: '英语 · 阅读翻译模块' },
  'ff3de3471619ee788b904bcc044e0f3f778d96164bf79793857c6a553ddf2337': { scope: { type: 'module', lang: 'english', module: 'tips' }, label: '英语 · 听力特训模块' },
  '3ff8d1505021263f8cdc06b0be16360453e805c65223e3a73e979d1d8495b2c4': { scope: { type: 'module', lang: 'english', module: 'best' }, label: '英语 · 职场社交模块' },
  '15500efc14c5af226b47da3076ea31a54e1ffb7678160adb8d338863ed25818f': { scope: { type: 'module', lang: 'english', module: 'integration' }, label: '英语 · 毕业挑战模块' },
};

const KEY = 'zhiqu.redemptions.v1';

function readAll(): RedemptionRecord[] {
  try {
    const raw = localStorage.getItem(KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeAll(list: RedemptionRecord[]): void {
  try {
    localStorage.setItem(KEY, JSON.stringify(list));
  } catch { /* 存储满等异常忽略 */ }
}

async function sha256Hex(text: string): Promise<string> {
  const data = new TextEncoder().encode(text);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return Array.from(new Uint8Array(digest)).map((b) => b.toString(16).padStart(2, '0')).join('');
}

/** 兑换码是否已兑换过（重复兑换不重复入账，直接返回成功） */
function findRecord(hash: string): RedemptionRecord | undefined {
  return readAll().find((r) => r.id === hash.slice(0, 12));
}

/** 兑换：校验哈希 → 记录范围。返回可展示结果。 */
export async function redeemCode(input: string): Promise<{ ok: boolean; label?: string; message: string }> {
  const code = input.trim().toUpperCase();
  if (!code) return { ok: false, message: '请输入兑换码' };
  let hash: string;
  try {
    hash = await sha256Hex(code);
  } catch {
    return { ok: false, message: '当前环境不支持兑换校验' };
  }
  const hit = CODE_HASHES[hash];
  if (!hit) return { ok: false, message: '兑换码无效，请检查后重试' };

  const existing = findRecord(hash);
  if (existing) return { ok: true, label: existing.label, message: `该兑换码已生效：${existing.label}` };

  const record: RedemptionRecord = {
    id: hash.slice(0, 12),
    label: hit.label,
    scope: hit.scope,
    redeemedAt: Date.now(),
  };
  writeAll([...readAll(), record]);
  return { ok: true, label: record.label, message: `兑换成功！已解锁：${record.label}` };
}

/** 当前全部兑换记录（按兑换时间倒序） */
export function getRedemptions(): RedemptionRecord[] {
  return readAll().sort((a, b) => b.redeemedAt - a.redeemedAt);
}

/** 撤销全部兑换（解锁恢复为进度驱动） */
export function clearRedemptions(): void {
  try {
    localStorage.removeItem(KEY);
  } catch { /* 忽略 */ }
}

/** 兑换记录是否覆盖指定语言/模块（同步读，供关卡解锁判定） */
export function isRedemptionCovering(lang: string, module: string): boolean {
  for (const r of readAll()) {
    const s = r.scope;
    if (s.type === 'all') return true;
    if (s.type === 'lang' && s.lang === lang) return true;
    if (s.type === 'module' && s.lang === lang && s.module === module) return true;
  }
  return false;
}
