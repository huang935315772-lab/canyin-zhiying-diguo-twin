/* twin 云存档单测：save-cloud.js（新建）+ save.js（复用）。
 * 用 harness 的 vm 沙箱加载 sandbox 模块源码；Supabase 用 Node 侧的
 * fetch 桩代替真实网络（真实项目验证见 tests/e2e/cloud-sync-verify.mjs）。
 * 覆盖：摘要、比较规则（冲突/上传/下载/相同）、上传行结构（slot twin-main，
 * 与手机游戏的 'main' 槽隔离）、冲突确认（接受/拒绝/自动同步不弹窗）、
 * TwinCloud 全局接口。开局固定值：68 家店、现金 ¥265,700、第 214 天。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { createGame, ev, put } from './harness.js';
import fs from 'node:fs';
import path from 'node:path';
import { runInContext } from 'node:vm';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SIM_SRC = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
const TWIN_SRC = fs.readFileSync(path.join(SB, 'twinsave.js'), 'utf8');
const SAVE_SRC = fs.readFileSync(path.join(SB, 'save.js'), 'utf8');
const CLOUD_SRC = fs.readFileSync(path.join(SB, 'save-cloud.js'), 'utf8');

const TEST_UID = '11111111-2222-3333-4444-555555555555';
const TEST_EMAIL = 'twin-cloud-test@example.com';

function loadAll(g) {
  runInContext(SIM_SRC, g, { filename: 'sim.js' });
  runInContext(TWIN_SRC, g, { filename: 'twinsave.js' });
  runInContext(SAVE_SRC, g, { filename: 'save.js' });
  runInContext(CLOUD_SRC, g, { filename: 'save-cloud.js' });
}

/* 沙箱内建内存 storage（localStorage 桩）+ atob（JWT 解析用，vm 里没有）。 */
function freshCloud() {
  const g = createGame();
  loadAll(g);
  put(g, '__atob', (s) => Buffer.from(String(s), 'base64').toString('binary'));
  ev(g, `globalThis.atob = globalThis.__atob;
    globalThis.__mem = {};
    globalThis.__st = {
      getItem: function (k) { return (k in globalThis.__mem) ? globalThis.__mem[k] : null; },
      setItem: function (k, v) { globalThis.__mem[k] = String(v); },
      removeItem: function (k) { delete globalThis.__mem[k]; }
    };
    globalThis.localStorage = globalThis.__st;
    globalThis.__confirmCalls = [];
    globalThis.__confirmRet = true;
    globalThis.window.confirm = function (m) { globalThis.__confirmCalls.push(m); return globalThis.__confirmRet; };`);
  return g;
}

/* 假 JWT：payload 只有 sub（user_id），签名位随意（只做本地解析，不验签）。 */
function fakeJwt(uid) {
  const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64').replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  return b64({ alg: 'none', typ: 'JWT' }) + '.' + b64({ sub: uid, email: TEST_EMAIL }) + '.sig';
}

function login(g) {
  put(g, '__sess', JSON.stringify({ access_token: fakeJwt(TEST_UID), refresh_token: 'rt-1', user: { email: TEST_EMAIL } }));
  ev(g, `localStorage.setItem('twin_cloud_session_v1', globalThis.__sess); twinCloudLoadSession();`);
}

/* 内存版 Supabase：只实现本模块用到的三条路（user / game_saves GET / POST / otp）。 */
function makeCloudStub() {
  const store = {}; // key `${user_id}|${slot_key}` -> row
  const calls = [];
  const jsonRes = (obj, status = 200) => ({
    ok: status >= 200 && status < 300, status,
    json: async () => obj, text: async () => JSON.stringify(obj),
  });
  const fetch = async (url, opts = {}) => {
    calls.push({ url, method: opts.method || 'GET', body: opts.body || null });
    const u = new URL(url);
    if (u.pathname === '/auth/v1/user') return jsonRes({ id: TEST_UID, email: TEST_EMAIL });
    if (u.pathname === '/auth/v1/otp') return jsonRes({});
    if (u.pathname === '/auth/v1/token') return jsonRes({ access_token: fakeJwt(TEST_UID), refresh_token: 'rt-2', user: { email: TEST_EMAIL } });
    if (u.pathname === '/rest/v1/game_saves') {
      if ((opts.method || 'GET') === 'GET') {
        const uid = (u.searchParams.get('user_id') || '').replace(/^eq\./, '');
        const slot = (u.searchParams.get('slot_key') || '').replace(/^eq\./, '');
        const row = store[uid + '|' + slot];
        return jsonRes(row ? [row] : []);
      }
      const rows = JSON.parse(opts.body || '[]');
      for (const r of rows) store[r.user_id + '|' + r.slot_key] = { ...r };
      return jsonRes({}, 201);
    }
    return jsonRes({ error: 'not found' }, 404);
  };
  return { fetch, store, calls };
}

function installStub(g, stub) {
  put(g, '__fetch', stub.fetch);
  ev(g, 'twinCloudSetFetch(globalThis.__fetch);');
}

/* 在沙箱里存一份本地档并返回其 raw（默认开局状态，第 214 天）。 */
function saveLocal(g) {
  const r = ev(g, 'twinSaveNow(globalThis.__st)');
  expect(r.ok).toBe(true);
  return ev(g, `globalThis.__mem['twin_save_v1']`);
}

/* ---------- 摘要 ---------- */
test('摘要：确定性、随内容变化，与独立实现的 FNV-1a 一致', () => {
  const g = freshCloud();
  const d1 = ev(g, `twinCloudDigest('hello')`);
  const d2 = ev(g, `twinCloudDigest('hello')`);
  const d3 = ev(g, `twinCloudDigest('hello!')`);
  expect(d1).toBe(d2);
  expect(d1).not.toBe(d3);
  let h = 2166136261 >>> 0;
  for (const ch of 'hello') { h ^= ch.charCodeAt(0); h = Math.imul(h, 16777619); }
  expect(d1).toBe((h >>> 0).toString(36) + '-5');
});

test('摘要：任意字符串两次计算相同（fast-check）', () => {
  const g = freshCloud();
  put(g, '__s', '');
  fc.assert(fc.property(fc.string(), (s) => {
    put(g, '__s', s);
    return ev(g, 'twinCloudDigest(globalThis.__s)') === ev(g, 'twinCloudDigest(globalThis.__s)');
  }));
});

/* ---------- 比较规则（纯函数） ---------- */
test('比较：都没档/摘要相同 -> same；只有本地 -> upload；只有云端 -> download', () => {
  const g = freshCloud();
  expect(ev(g, `twinCloudCompare(null, null).decision`)).toBe('same');
  expect(ev(g, `twinCloudCompare({ savedAt: '2026-12-03T10:00:00.000Z', digest: 'a-1' }, null).decision`)).toBe('upload');
  expect(ev(g, `twinCloudCompare(null, { savedAt: '2026-12-03T10:00:00.000Z', digest: 'b-2' }).decision`)).toBe('download');
  expect(ev(g, `twinCloudCompare({ savedAt: '2026-12-03T10:00:00.000Z', digest: 'x-9' }, { savedAt: '2026-12-03T09:00:00.000Z', digest: 'x-9' }).decision`)).toBe('same');
});

test('比较：云端新 -> conflict；本地新且改过 -> upload；本地新但摘要等于上次推送 -> same；时间相同内容不同 -> conflict', () => {
  const g = freshCloud();
  const L = (t, d) => ({ savedAt: t, digest: d });
  const C = (t, d) => ({ savedAt: t, digest: d });
  expect(ev(g, `twinCloudCompare(${JSON.stringify(L('2026-12-03T10:00:00.000Z', 'a-1'))}, ${JSON.stringify(C('2026-12-03T11:00:00.000Z', 'b-2'))}).decision`)).toBe('conflict');
  expect(ev(g, `twinCloudCompare(${JSON.stringify(L('2026-12-03T12:00:00.000Z', 'c-3'))}, ${JSON.stringify(C('2026-12-03T11:00:00.000Z', 'b-2'))}).decision`)).toBe('upload');
  ev(g, `_cloudLastPushedDigest = 'c-3';`);
  expect(ev(g, `twinCloudCompare(${JSON.stringify(L('2026-12-03T12:00:00.000Z', 'c-3'))}, ${JSON.stringify(C('2026-12-03T11:00:00.000Z', 'b-2'))}).decision`)).toBe('same');
  expect(ev(g, `twinCloudCompare(${JSON.stringify(L('2026-12-03T11:00:00.000Z', 'd-4'))}, ${JSON.stringify(C('2026-12-03T11:00:00.000Z', 'e-5'))}).decision`)).toBe('conflict');
});

/* ---------- 登录与上传 ---------- */
test('未登录时同步/上传拒绝，不发任何请求', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  saveLocal(g);
  const r = await ev(g, 'twinCloudSync({ interactive: true })');
  expect(r.ok).toBe(false);
  expect(r.reason).toMatch('登录');
  expect(stub.calls.length).toBe(0);
});

test('上传：行结构 slot_key=twin-main、packed 是本地档原文、client 标记正确；不碰手机游戏的 main 槽', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const raw = saveLocal(g);
  const r = await ev(g, 'twinCloudPush({})');
  expect(r.ok).toBe(true);
  expect(r.action).toBe('upload');
  const row = stub.store[TEST_UID + '|twin-main'];
  expect(row).toBeTruthy();
  expect(row.slot_key).toBe('twin-main');
  expect(row.payload.packed).toBe(raw);
  expect(row.payload.format).toBe('packed-v1');
  expect(row.payload.client).toBe('twin-v1-cloud');
  expect(row.payload.savedAt).toBe(JSON.parse(raw).savedAt);
  expect(row.digest).toBe(ev(g, 'twinCloudDigest(globalThis.__mem["twin_save_v1"])'));
  expect(row.game_day).toBe(214);
  expect(stub.store[TEST_UID + '|main']).toBeUndefined();
  expect(ev(g, 'twinCloudStatus().lastAction')).toBe('upload');
  expect(ev(g, 'window.TwinCloud.status().loggedIn')).toBe(true);
  expect(ev(g, 'window.TwinCloud.status().email')).toBe(TEST_EMAIL);
});

test('静默上传：摘要没变时跳过网络请求', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  saveLocal(g);
  await ev(g, 'twinCloudPush({})');
  const n = stub.calls.length;
  const r = await ev(g, 'twinCloudPush({ silent: true })');
  expect(r.ok).toBe(true);
  expect(r.skipped).toBe(true);
  expect(stub.calls.length).toBe(n);
});

/* ---------- 下载与冲突 ---------- */
test('下载：本地无档、云端有行 -> 写入本地并就地恢复（format=1，现金一致）', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const raw = saveLocal(g);
  stub.store[TEST_UID + '|twin-main'] = {
    user_id: TEST_UID, slot_key: 'twin-main',
    payload: { format: 'packed-v1', packed: raw, savedAt: JSON.parse(raw).savedAt, client: 'twin-v1-cloud' },
    digest: 'cloud-digest', game_day: 214, updated_at: JSON.parse(raw).savedAt,
  };
  ev(g, `delete globalThis.__mem['twin_save_v1'];`);
  const r = await ev(g, 'twinCloudSync({ interactive: true })');
  expect(r.ok).toBe(true);
  expect(r.action).toBe('download');
  expect(r.restored).toBe('in-page');
  const back = JSON.parse(ev(g, `globalThis.__mem['twin_save_v1']`));
  expect(back.format).toBe(1);
  expect(back.game.money.cash).toBe(265700);
  expect(ev(g, 'GAME_CASH')).toBe(265700);
});

test('冲突：云端新时主动同步弹确认，文案写明两边时间；接受 -> 保留云端，本地先备份', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const localRaw = saveLocal(g);
  const localAt = JSON.parse(localRaw).savedAt;
  // 云端放一份更新的档：现金不同、时间晚 1 小时
  const cloudPayload = JSON.parse(localRaw);
  cloudPayload.game.money.cash = 123456;
  cloudPayload.savedAt = new Date(new Date(localAt).getTime() + 3600 * 1000).toISOString();
  const cloudRaw = JSON.stringify(cloudPayload);
  stub.store[TEST_UID + '|twin-main'] = {
    user_id: TEST_UID, slot_key: 'twin-main',
    payload: { format: 'packed-v1', packed: cloudRaw, savedAt: cloudPayload.savedAt, client: 'twin-v1-cloud' },
    digest: 'cloud-new', game_day: 214, updated_at: cloudPayload.savedAt,
  };
  ev(g, `globalThis.__confirmRet = true;`);
  const r = await ev(g, 'twinCloudSync({ interactive: true })');
  expect(r.ok).toBe(true);
  expect(r.action).toBe('download');
  const calls = ev(g, 'globalThis.__confirmCalls');
  expect(calls.length).toBe(1);
  expect(calls[0]).toMatch('云端版本');
  expect(calls[0]).toMatch('本地版本');
  expect(calls[0]).toMatch('保留云端');
  expect(calls[0]).toMatch('保留本地');
  // 本地旧档已备份，当前档是云端那份
  expect(ev(g, `globalThis.__mem['twin_cloud_local_backup']`)).toBe(localRaw);
  expect(JSON.parse(ev(g, `globalThis.__mem['twin_save_v1']`)).game.money.cash).toBe(123456);
  expect(ev(g, 'GAME_CASH')).toBe(123456);
});

test('冲突：拒绝确认 -> 保留本地，云端行不动', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const localRaw = saveLocal(g);
  const localAt = JSON.parse(localRaw).savedAt;
  const cloudPayload = JSON.parse(localRaw);
  cloudPayload.game.money.cash = 999999;
  cloudPayload.savedAt = new Date(new Date(localAt).getTime() + 3600 * 1000).toISOString();
  stub.store[TEST_UID + '|twin-main'] = {
    user_id: TEST_UID, slot_key: 'twin-main',
    payload: { format: 'packed-v1', packed: JSON.stringify(cloudPayload), savedAt: cloudPayload.savedAt, client: 'twin-v1-cloud' },
    digest: 'cloud-new', game_day: 214, updated_at: cloudPayload.savedAt,
  };
  ev(g, `globalThis.__confirmRet = false;`);
  const r = await ev(g, 'twinCloudSync({ interactive: true })');
  expect(r.ok).toBe(true);
  expect(r.action).toBe('upload');
  expect(ev(g, `globalThis.__mem['twin_save_v1']`)).toBe(localRaw);
  expect(stub.store[TEST_UID + '|twin-main'].payload.packed).toBe(localRaw);
});

test('冲突：自动同步不弹窗，只暂存待确认；resolveConflict 可事后二选一', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const localRaw = saveLocal(g);
  const localAt = JSON.parse(localRaw).savedAt;
  const cloudPayload = JSON.parse(localRaw);
  cloudPayload.game.money.cash = 777;
  cloudPayload.savedAt = new Date(new Date(localAt).getTime() + 3600 * 1000).toISOString();
  stub.store[TEST_UID + '|twin-main'] = {
    user_id: TEST_UID, slot_key: 'twin-main',
    payload: { format: 'packed-v1', packed: JSON.stringify(cloudPayload), savedAt: cloudPayload.savedAt, client: 'twin-v1-cloud' },
    digest: 'cloud-new', game_day: 214, updated_at: cloudPayload.savedAt,
  };
  const r = await ev(g, 'twinCloudSync({ interactive: false })');
  expect(r.ok).toBe(false);
  expect(r.conflict).toBe(true);
  expect(ev(g, 'globalThis.__confirmCalls.length')).toBe(0);
  expect(ev(g, `globalThis.__mem['twin_save_v1']`)).toBe(localRaw);
  const st = ev(g, 'twinCloudStatus()');
  expect(st.pendingConflict).toBe(true);
  expect(st.pendingCloudAt).toBe(cloudPayload.savedAt);
  const r2 = await ev(g, `twinCloudResolveConflict('cloud')`);
  expect(r2.ok).toBe(true);
  expect(JSON.parse(ev(g, `globalThis.__mem['twin_save_v1']`)).game.money.cash).toBe(777);
  expect(ev(g, 'twinCloudStatus().pendingConflict')).toBe(false);
});

test('开关：未登录时开开关被拒，开关保持关闭且不写持久化标记', () => {
  const g = freshCloud();
  const r = ev(g, 'twinCloudSetEnabled(true)');
  expect(r.ok).toBe(false);
  expect(r.needLogin).toBe(true);
  expect(ev(g, 'twinCloudIsEnabled()')).toBe(false);
  expect(ev(g, `globalThis.__mem['twin_cloud_enabled_v1'] || null`)).toBe(null);
  expect(ev(g, `window.TwinCloud.enabled`)).toBe(false);
});

/* ---------- 接口与登录链接 ---------- */
test('TwinCloud 全局接口：enabled / status / syncNow / lastSyncAt 齐全', () => {
  const g = freshCloud();
  expect(ev(g, `typeof window.TwinCloud`)).toBe('object');
  expect(ev(g, `typeof window.TwinCloud.status`)).toBe('function');
  expect(ev(g, `typeof window.TwinCloud.syncNow`)).toBe('function');
  expect(ev(g, `window.TwinCloud.enabled`)).toBe(false);
  expect(ev(g, `window.TwinCloud.lastSyncAt`)).toBe(null);
  expect(ev(g, `window.TwinCloud.status().slot`)).toBe('twin-main');
});

test('发送登录链接：邮箱格式不对直接拒绝；正确邮箱调 /auth/v1/otp 且 create_user=true', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  const bad = await ev(g, `twinCloudSendLoginLink('not-an-email')`);
  expect(bad.ok).toBe(false);
  const good = await ev(g, `twinCloudSendLoginLink('a@b.com')`);
  expect(good.ok).toBe(true);
  const otp = stub.calls.find((c) => c.url.includes('/auth/v1/otp'));
  expect(otp).toBeTruthy();
  expect(JSON.parse(otp.body).create_user).toBe(true);
  expect(JSON.parse(otp.body).email).toBe('a@b.com');
});
