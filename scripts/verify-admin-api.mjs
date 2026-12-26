/**
 * 管理台 / 兑换码接口回归：管理鉴权、未登录暴露面、范围校验、兑换次数与并发、两层限流。
 *
 * 针对 `wrangler pages dev` 起的本地全栈跑，不碰线上数据。流程（仓库根目录）：
 *
 *   npm run build
 *   P=$(mktemp -d)                      # 本地 D1 落盘目录，测完可删
 *   npx wrangler pages dev dist --port 8788 --ip 127.0.0.1 --d1 DB \
 *       --binding ADMIN_KEY=local-test-key --persist-to "$P"
 *
 *   node scripts/verify-admin-api.mjs --init-db "$P" --reset    # 建表并清空（可反复执行）
 *   node scripts/verify-admin-api.mjs                            # A–F
 *
 * F 段会把命中的来源锁住一个窗口。要验证"限流计数落在 D1、跨 Worker 实例一致"
 * （模拟线上多个实例），重启 pages dev（内存计数清零）后再跑 F2：
 *
 *   node scripts/verify-admin-api.mjs http://127.0.0.1:8788 local-test-key F2
 *
 * 用法：
 *   node scripts/verify-admin-api.mjs --init-db <persistDir> [--reset] [--base <url>]
 *   node scripts/verify-admin-api.mjs [base] [adminKey] [sections]     sections 形如 ABCDEF / F / F2
 *
 * 可选环境变量 ZQ_TEST_DB=<本地 miniflare 的 .sqlite 路径>（--init-db 会打印）：提供时直接查库断言限流计数行。
 * 需要 Node 22.5+（--init-db 与查库用到 node:sqlite）。
 */
import { readdirSync, readFileSync } from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DEFAULT_BASE = 'http://127.0.0.1:8788';
const DEFAULT_KEY = 'local-test-key';
const SCHEMA_FILE = fileURLToPath(new URL('../cloudflare/d1/schema.sql', import.meta.url));

let pass = 0;
let fail = 0;
function ok(cond, name, extra = '') {
  if (cond) {
    pass++;
    console.log('  PASS  ' + name);
  } else {
    fail++;
    console.log('  FAIL  ' + name + (extra ? '\n        -> ' + extra : ''));
  }
}

/* ---------------- 参数解析 ---------------- */

const argv = process.argv.slice(2);
let BASE = DEFAULT_BASE;
let KEY = DEFAULT_KEY;
let SECTIONS = 'ABCDEF';

// 先摘掉 --base <url>，剩下的非 -- 开头参数按位置解析
const args = [...argv];
const baseIndex = args.indexOf('--base');
if (baseIndex >= 0) {
  BASE = args[baseIndex + 1] ?? DEFAULT_BASE;
  args.splice(baseIndex, 2);
}
const RESET = args.includes('--reset');
const positional = args.filter((a) => !a.startsWith('--'));
const INIT_MODE = args[0] === '--init-db';
const INIT_DIR = INIT_MODE ? (positional[0] ?? '') : null;
if (INIT_MODE) {
  BASE = positional[1] ?? BASE;
} else if (positional[0]) {
  BASE = positional[0];
  KEY = positional[1] ?? DEFAULT_KEY;
  SECTIONS = positional[2] ?? 'ABCDEF';
}

/* ---------------- 请求工具 ---------------- */

async function call(method, pathname, { key, body, headers = {}, raw } = {}) {
  const h = { ...headers };
  if (key !== undefined) h['X-Admin-Key'] = key;
  if (body !== undefined || raw !== undefined) h['Content-Type'] = 'application/json';
  const res = await fetch(BASE + pathname, {
    method,
    headers: h,
    body: raw ?? (body !== undefined ? JSON.stringify(body) : undefined),
  });
  const text = await res.text();
  let data = null;
  try {
    data = JSON.parse(text);
  } catch {
    /* non-JSON */
  }
  return { status: res.status, data, text, headers: res.headers };
}

async function openSqlite(file) {
  const { DatabaseSync } = await import('node:sqlite');
  return new DatabaseSync(file);
}

/* ---------------- 本地 D1 初始化 ---------------- */

async function initDb(persistDir) {
  // 先打一次心跳：本地 D1 在首次访问时才落盘（heartbeat 顺带建好 sessions 表）
  await fetch(BASE + '/api/heartbeat', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: '{"sid":"verify-admin-api"}' }).catch(() => {});
  const dir = path.join(persistDir, 'v3', 'd1', 'miniflare-D1DatabaseObject');
  const files = readdirSync(dir).filter((f) => f.endsWith('.sqlite') && f !== 'metadata.sqlite');
  if (files.length !== 1) throw new Error(`期望 ${dir} 下恰好有一个 D1 数据库文件，实际 ${files.length} 个 —— 确认 pages dev 已启动并收到过请求`);
  const file = path.join(dir, files[0]);
  const db = await openSqlite(file);
  db.exec(readFileSync(SCHEMA_FILE, 'utf8'));
  if (RESET) db.exec('DELETE FROM redemption_uses; DELETE FROM redemption_codes; DELETE FROM rate_limit_hits;');
  const count = (t) => db.prepare(`SELECT COUNT(*) AS c FROM ${t}`).get().c;
  console.log(`本地 D1：${file}`);
  console.log(`  redemption_codes=${count('redemption_codes')}  redemption_uses=${count('redemption_uses')}  rate_limit_hits=${count('rate_limit_hits')}`);
  db.close();
  console.log(`查库断言：ZQ_TEST_DB="${file}" node scripts/verify-admin-api.mjs ${BASE} ${KEY} F`);
}

/* ---------------- 用例 ---------------- */

const UNAUTH = '{"ok":false,"error":"unauthorized"}';
const CODE_RE = /^ZQ-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}-[ABCDEFGHJKMNPQRSTUVWXYZ23456789]{4}$/;
const state = {};
const context = { spoofable: null, redeemIp: null, adminIp: null, clearedIp: null };

const ipOf = (n) => `203.0.113.${n}`;
const withIp = (ip) => (context.spoofable ? { 'CF-Connecting-IP': ip } : {});

/**
 * 探测本地开发服务器是否允许用请求头指定来源 IP。
 * 生产环境 CF-Connecting-IP 由边缘注入、不可伪造；本地若允许，就能用独立 IP 做撞库用例，
 * 不影响随后在同一台机器上做的 GUI 验证。
 */
async function detectSpoofable() {
  const probe = (ip, dev) => call('POST', '/api/redeem', { headers: { 'CF-Connecting-IP': ip }, body: { code: 'ZQ-ZZZZ-ZZZZ', deviceId: dev } });
  for (let i = 0; i < 10; i++) await probe(ipOf(201), 'dev-probe');
  const a = await probe(ipOf(201), 'dev-probe');
  const b = await probe(ipOf(202), 'dev-probe');
  context.spoofable = a.status === 429 && b.status !== 429;
  console.log(`  (本地${context.spoofable ? '可以' : '不能'}用请求头指定来源 IP)`);
}

async function testDb() {
  if (!process.env.ZQ_TEST_DB) return null;
  try {
    return await openSqlite(process.env.ZQ_TEST_DB);
  } catch (err) {
    console.log(`  (打不开 ZQ_TEST_DB：${err.message}，跳过查库断言)`);
    return null;
  }
}

const sections = {
  async A() {
    console.log('\n== A. 未登录：管理接口一律 401，响应一致，不带 CORS，不进缓存 ==');
    for (const [m, p] of [['GET', '/api/admin/codes'], ['POST', '/api/admin/codes'], ['POST', '/api/admin/verify'], ['POST', '/api/admin/session']]) {
      for (const key of [undefined, '', 'bogus-key']) {
        const r = await call(m, p, { key, body: m === 'POST' ? {} : undefined });
        ok(r.status === 401 && r.text === UNAUTH, `${m} ${p}  key=${JSON.stringify(key)} -> 401，响应体一致`, `${r.status} ${r.text}`);
      }
    }
    const r = await call('GET', '/api/admin/codes', { key: 'x' });
    ok(r.headers.get('cache-control') === 'no-store', 'Cache-Control: no-store', r.headers.get('cache-control'));
    ok(r.headers.get('access-control-allow-origin') === null, '管理接口不下发 Access-Control-Allow-Origin', r.headers.get('access-control-allow-origin'));
    const o = await call('OPTIONS', '/api/admin/codes');
    ok(o.status === 204 && o.headers.get('access-control-allow-origin') === null, 'OPTIONS -> 204 且无 CORS 授权', `${o.status} ${o.headers.get('access-control-allow-origin')}`);
    const g = await call('GET', '/api/admin/session', { key: KEY });
    ok(g.status === 405, 'GET /api/admin/session -> 405（登录校验只接受 POST，GET 不会被缓存复用）', String(g.status));
  },

  async B() {
    console.log('\n== B. 登录校验 ==');
    const r = await call('POST', '/api/admin/session', { key: KEY });
    ok(r.status === 200 && r.text === '{"ok":true}', '正确密钥 -> {"ok":true}（只有 ok，无任何业务数据）', r.text);
    ok(r.headers.get('cache-control') === 'no-store', 'session 响应 no-store', r.headers.get('cache-control'));
    const w = await call('POST', '/api/admin/session', { key: KEY + '-typo' });
    ok(w.status === 401, '差一个字符的密钥 -> 401', String(w.status));
  },

  async C() {
    console.log('\n== C. 生成兑换码 + 范围归一化 ==');
    const before = (await call('GET', '/api/admin/codes', { key: KEY })).data?.codes?.length ?? 0;

    const r = await call('POST', '/api/admin/codes', {
      key: KEY,
      body: { scope: { type: 'module', lang: 'english', module: 'advanced', extra: 'junk' }, label: '  阅读翻译解锁  ', maxUses: 2, count: 3 },
    });
    ok(r.status === 200 && r.data?.ok && r.data.codes.length === 3, '批量生成 3 个码', r.text.slice(0, 200));
    state.issued = r.data?.codes ?? [];
    ok(state.issued.length === 3 && state.issued.every((c) => CODE_RE.test(c.code)), '码格式 ZQ-XXXX-XXXX（无易混淆字符）', state.issued.map((c) => c.code).join(','));
    ok(new Set(state.issued.map((c) => c.code)).size === state.issued.length, '同批码互不重复');
    ok(state.issued.every((c) => c.label === '阅读翻译解锁' && c.maxUses === 2), 'label 去空格、maxUses 保留');
    ok(JSON.stringify(state.issued[0]?.scope) === '{"type":"module","lang":"english","module":"advanced"}', 'scope 归一化（多余键被丢弃）', JSON.stringify(state.issued[0]?.scope));

    for (const scope of [
      { type: 'lang', lang: 'English' },
      { type: 'lang' },
      { type: 'lang', lang: 'x'.repeat(40) },
      { type: 'module', lang: 'go', module: 'nope' },
      { type: 'module', lang: 'go' },
      { type: '__proto__' },
      null,
      'all',
      [],
    ]) {
      const res = await call('POST', '/api/admin/codes', { key: KEY, body: { scope, count: 1 } });
      ok(res.status === 400 && res.data?.error === 'invalid scope', `非法范围被拒 400：${JSON.stringify(scope)}`, `${res.status} ${res.text}`);
    }
    const allScope = await call('POST', '/api/admin/codes', { key: KEY, body: { scope: { type: 'all', lang: 'zzz' }, count: 1, maxUses: 1 } });
    ok(allScope.status === 200 && JSON.stringify(allScope.data?.codes?.[0]?.scope) === '{"type":"all"}', 'type=all 归一化为 {"type":"all"}', allScope.text.slice(0, 160));
    state.allCode = allScope.data?.codes?.[0];

    const clamped = await call('POST', '/api/admin/codes', { key: KEY, body: { scope: { type: 'all' }, count: 999, maxUses: -5, label: '' } });
    ok(clamped.status === 200 && clamped.data?.codes?.length === 50 && clamped.data.codes.every((c) => c.maxUses === 1 && c.label === '课程解锁'), 'count 钳到 50 / maxUses 钳到 1 / 空 label 用默认值', String(clamped.data?.codes?.length));

    const list = await call('GET', '/api/admin/codes', { key: KEY });
    ok(list.status === 200 && list.data.codes.length === Math.min(500, before + 54), `台账新增 3 + 1 + 50 = 54 条（原有 ${before}，现有 ${list.data?.codes?.length}）`, String(list.data?.codes?.length));
    ok(list.data.codes.every((row) => typeof row.scope === 'object' && row.scope !== null), '台账每行带解析后的 scope 对象');
    ok(list.data.codes.every((row) => !('code' in row) && /^[0-9a-f]{12}$/.test(row.id)), '台账不含明码，id 为 12 位哈希前缀');
    const ts = list.data.codes.slice(0, 50).map((row) => row.created_at);
    ok(new Set(ts).size === ts.length, '同批码 created_at 互不相同（台账顺序稳定）', String(new Set(ts).size));
  },

  async D() {
    console.log('\n== D. 兑换流程（幂等 / 全局次数 / 并发） ==');
    const codeA = state.issued[0].code;
    const r1 = await call('POST', '/api/redeem', { body: { code: codeA, deviceId: 'dev-A' } });
    ok(r1.status === 200 && r1.data?.ok === true && r1.data.alreadyRedeemed === undefined && r1.data.label === '阅读翻译解锁', 'dev-A 首次兑换 -> ok', r1.text);
    ok(JSON.stringify(r1.data?.scope) === '{"type":"module","lang":"english","module":"advanced"}', '返回解锁范围给客户端', r1.text);
    const r2 = await call('POST', '/api/redeem', { body: { code: codeA, deviceId: 'dev-A' } });
    ok(r2.status === 200 && r2.data?.alreadyRedeemed === true, 'dev-A 重复兑换 -> 幂等 alreadyRedeemed', r2.text);
    const lower = await call('POST', '/api/redeem', { body: { code: ' ' + codeA.toLowerCase() + ' ', deviceId: 'dev-A' } });
    ok(lower.status === 200 && lower.data?.alreadyRedeemed === true, '小写 / 带空格输入规范化后命中同一码', lower.text);
    const r3 = await call('POST', '/api/redeem', { body: { code: codeA, deviceId: 'dev-B-0123456789-abcdefghijklmnop' } });
    ok(r3.status === 200 && r3.data?.ok === true && r3.data.alreadyRedeemed === undefined, 'dev-B 兑换 -> 第 2 次', r3.text);
    const r4 = await call('POST', '/api/redeem', { body: { code: codeA, deviceId: 'dev-C' } });
    ok(r4.status === 410 && r4.text === '{"ok":false,"error":"exhausted"}', 'dev-C -> 410 exhausted（不附带 label）', r4.text);
    const r5 = await call('POST', '/api/redeem', { body: { code: 'ZQ-ZZZZ-ZZZZ', deviceId: 'dev-C' } });
    ok(r5.status === 404 && r5.text === '{"ok":false,"error":"invalid code"}', '不存在的码 -> 404 invalid code', r5.text);
    const r6 = await call('POST', '/api/redeem', { body: { code: 'ZQ-AAAA-AAAA', deviceId: 'dev-C' } });
    ok(r6.status === 404 && r6.text === r5.text, '另一个不存在的码响应完全一致', r6.text);
    const all = await call('POST', '/api/redeem', { body: { code: state.allCode.code, deviceId: 'dev-A' } });
    ok(all.status === 200 && JSON.stringify(all.data?.scope) === '{"type":"all"}', '全站码兑换返回 {"type":"all"}', all.text);

    const big = await call('POST', '/api/redeem', { raw: '{"code":"' + codeA + '","deviceId":"' + 'x'.repeat(9000) + '"}' });
    ok(big.status === 413, '超大请求体 -> 413', String(big.status));
    const junk = await call('POST', '/api/redeem', { raw: '{not json' });
    ok(junk.status === 400, '非法 JSON -> 400', String(junk.status));
    const missing = await call('POST', '/api/redeem', { body: { code: codeA } });
    ok(missing.status === 400, '缺 deviceId -> 400', String(missing.status));

    // 并发：同一设备 8 个并发请求（低于设备限流阈值）打 maxUses=5 的新码 —— 只应占 1 个名额、落 1 条记录
    const batch = await call('POST', '/api/admin/codes', { key: KEY, body: { scope: { type: 'lang', lang: 'go' }, label: '并发测试', maxUses: 5, count: 1 } });
    state.raceCode = batch.data?.codes?.[0]?.code;
    const race = await Promise.all(
      Array.from({ length: 8 }, () => call('POST', '/api/redeem', { body: { code: state.raceCode, deviceId: 'dev-RACE' } })),
    );
    ok(
      race.every((r) => r.status === 200 && r.data?.ok === true),
      '8 个并发同设备兑换全部成功（ok / alreadyRedeemed，无一报 exhausted）',
      race.map((r) => r.status).join(','),
    );
    const fresh = race.filter((r) => r.status === 200 && r.data?.ok === true && r.data.alreadyRedeemed === undefined).length;
    const v = await call('POST', '/api/admin/verify', { key: KEY, body: { code: state.raceCode } });
    ok(fresh === 1, '并发中恰有 1 个请求拿到"首次兑换"', String(fresh));
    ok(v.data?.usedCount === 1 && v.data?.uses?.length === 1, '并发只占用 1 个名额、只落 1 条记录', JSON.stringify({ used: v.data?.usedCount, rows: v.data?.uses?.length }));
  },

  async E() {
    console.log('\n== E. 核对接口 ==');
    const v = await call('POST', '/api/admin/verify', { key: KEY, body: { code: state.issued[0].code.toLowerCase() } });
    ok(v.status === 200 && v.data?.exists === true && v.data.usedCount === 2 && v.data.maxUses === 2 && v.data.uses?.length === 2, '核对已用完的码：2/2，2 条记录', v.text);
    ok(
      v.data?.uses?.some((u) => u.device === 'dev-B-01…') && v.data?.uses?.every((u) => /^.{1,8}…$/.test(u.device)),
      '设备标识脱敏：长 id 只显示前 8 位，短 id 原样',
      JSON.stringify(v.data?.uses),
    );
    const miss = await call('POST', '/api/admin/verify', { key: KEY, body: { code: 'ZQ-ZZZZ-ZZZZ' } });
    ok(miss.status === 200 && miss.data?.exists === false && miss.text === '{"ok":true,"exists":false}', '核对不存在的码 -> exists:false', miss.text);
    const none = await call('POST', '/api/admin/verify', { body: { code: state.issued[0].code } });
    ok(none.status === 401, '无密钥核对 -> 401', String(none.status));
    const empty = await call('POST', '/api/admin/verify', { key: KEY, body: {} });
    ok(empty.status === 400, '空 code -> 400', String(empty.status));
  },

  async F() {
    console.log('\n== F. 限流（实例内存 + D1 两层；会把命中的来源锁住一个窗口） ==');
    await detectSpoofable();
    context.redeemIp = ipOf(210);
    context.adminIp = ipOf(220);
    context.clearedIp = ipOf(230);

    // 设备维度：10 次/10 分钟
    const H = withIp(context.redeemIp);
    const seq = [];
    for (let i = 0; i < 11; i++) seq.push((await call('POST', '/api/redeem', { headers: H, body: { code: 'ZQ-ZZZZ-ZZZZ', deviceId: 'dev-limit' } })).status);
    ok(seq.slice(0, 10).every((s) => s === 404) && seq[10] === 429, '兑换：同一设备第 11 次 -> 429', seq.join(','));
    const limited = await call('POST', '/api/redeem', { headers: H, body: { code: 'ZQ-ZZZZ-ZZZZ', deviceId: 'dev-limit' } });
    ok(limited.headers.get('retry-after') !== null && Number(limited.headers.get('retry-after')) > 0, '429 带 Retry-After', limited.headers.get('retry-after'));
    ok(limited.headers.get('access-control-allow-origin') === '*', '公开接口保留 CORS', limited.headers.get('access-control-allow-origin'));
    const other = await call('POST', '/api/redeem', { headers: H, body: { code: 'ZQ-ZZZZ-ZZZZ', deviceId: 'dev-other' } });
    ok(other.status === 404, '另一设备不受影响', String(other.status));

    // 管理密钥撞库：20 次失败后 429，且正确密钥也要等窗口过去
    const HA = withIp(context.adminIp);
    const fails = [];
    for (let i = 0; i < 20; i++) fails.push((await call('POST', '/api/admin/session', { headers: HA, key: 'wrong-' + i })).status);
    ok(fails.every((s) => s === 401), '管理密钥前 20 次错误 -> 401', fails.join(','));
    const locked = await call('POST', '/api/admin/session', { headers: HA, key: 'wrong-again' });
    ok(locked.status === 429 && locked.headers.get('retry-after') !== null, '第 21 次 -> 429 + Retry-After', `${locked.status} ${locked.headers.get('retry-after')}`);
    const right = await call('POST', '/api/admin/session', { headers: HA, key: KEY });
    ok(right.status === 429, '被限流期间正确密钥同样 429（必须等待，不能靠继续试绕过）', String(right.status));
    const ledger = await call('GET', '/api/admin/codes', { headers: HA, key: KEY });
    ok(ledger.status === 429, '台账接口同样被限流', String(ledger.status));
    const unrelated = await call('POST', '/api/admin/session', { key: KEY });
    ok(
      unrelated.status === (context.spoofable ? 200 : 429),
      context.spoofable ? '其它 IP 不受影响' : '本机 IP 已被锁（预期；重启开发服务器后由 F2 验证持久化）',
      String(unrelated.status),
    );

    // 正确登录会清掉此前的失败计数
    if (context.spoofable) {
      const HC = withIp(context.clearedIp);
      for (let i = 0; i < 5; i++) await call('POST', '/api/admin/session', { headers: HC, key: 'nope-' + i });
      const cleared = await call('POST', '/api/admin/session', { headers: HC, key: KEY });
      ok(cleared.status === 200, '少量失败后用正确密钥登录 -> 200', String(cleared.status));
    }

    const db = await testDb();
    if (!db) {
      console.log('  (未设置 ZQ_TEST_DB，跳过查库断言)');
      return;
    }
    // 来源 IP 在"不能指定来源 IP"的本地环境里不固定，按规则前缀匹配
    const adminRows = () => db.prepare("SELECT k, hits FROM rate_limit_hits WHERE k LIKE 'admin-fail|%'").all();
    ok(adminRows().some((row) => row.hits >= 20), 'D1：被锁来源的失败计数已落库', JSON.stringify(adminRows()));
    if (context.spoofable) {
      ok(!adminRows().some((row) => row.k === 'admin-fail|' + context.clearedIp), 'D1：正确登录后失败计数已清除', JSON.stringify(adminRows()));
    }
    const devRows = db.prepare("SELECT hits FROM rate_limit_hits WHERE k LIKE 'redeem-dev|%|dev-limit'").all();
    ok(devRows.some((row) => row.hits >= 10), 'D1：设备兑换尝试计数已落库', JSON.stringify(devRows));
    db.close();
  },

  async F2() {
    console.log('\n== F2. 重启 pages dev 后：限流状态在 D1 里，跨实例一致 ==');
    await detectSpoofable();
    context.redeemIp = ipOf(210);
    context.adminIp = ipOf(220);
    const stillDevice = await call('POST', '/api/redeem', { headers: withIp(context.redeemIp), body: { code: 'ZQ-ZZZZ-ZZZZ', deviceId: 'dev-limit' } });
    ok(stillDevice.status === 429, '兑换：被限流的设备在"新实例"上仍是 429', String(stillDevice.status));
    const otherDevice = await call('POST', '/api/redeem', { headers: withIp(context.redeemIp), body: { code: 'ZQ-ZZZZ-ZZZZ', deviceId: 'dev-other-2' } });
    ok(otherDevice.status === 404, '兑换：其它设备正常', String(otherDevice.status));
    const stillAdmin = await call('POST', '/api/admin/session', { headers: withIp(context.adminIp), key: KEY });
    ok(stillAdmin.status === 429, '管理：被锁 IP 带正确密钥仍是 429（计数不随实例重启丢失）', String(stillAdmin.status));
    if (context.spoofable) {
      const fineAdmin = await call('POST', '/api/admin/session', { headers: withIp(ipOf(230)), key: KEY });
      ok(fineAdmin.status === 200, '管理：未失败的来源照常登录', String(fineAdmin.status));
    } else {
      console.log('  (本地不能指定来源 IP，"未失败来源照常登录"需在线上或用 F2 以外的方式验证)');
    }
  },
};

/* ---------------- 入口 ---------------- */

if (INIT_MODE) {
  if (!INIT_DIR) {
    console.error('用法：node scripts/verify-admin-api.mjs --init-db <persistDir> [--reset] [--base <url>]');
    process.exit(2);
  }
  await initDb(INIT_DIR);
} else {
  const names = SECTIONS.toUpperCase().match(/F2|[A-F]/g) ?? [];
  if (names.length === 0) {
    console.error(`无法识别的用例段：${SECTIONS}（形如 ABCDEF / F / F2）`);
    process.exit(2);
  }
  // D / E 依赖 C 生成的码
  if ((names.includes('D') || names.includes('E')) && !names.includes('C')) names.unshift('C');
  for (const name of names) {
    if (!sections[name]) {
      console.error(`未知用例段：${name}`);
      process.exit(2);
    }
    await sections[name]();
  }
  console.log(`\n${pass} passed, ${fail} failed`);
  process.exit(fail ? 1 : 0);
}
