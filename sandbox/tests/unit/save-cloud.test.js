/* twin 云存档单测：save-cloud.js（新建）+ save.js（复用）。
 * 用 harness 的 vm 沙箱加载 sandbox 模块源码；Supabase 用 Node 侧的
 * fetch 桩代替真实网络（真实项目验证见 tests/e2e/cloud-sync-verify.mjs）。
 * 覆盖：摘要、比较规则（冲突/上传/下载/相同）、上传行结构（slot twin-main，
 * 与手机游戏的 'main' 槽隔离）、冲突确认（接受/拒绝/自动同步不弹窗）、
 * TwinCloud 全局接口。开局固定值：68 家店、现金 ¥12,665,700、第 214 天。 */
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
  const history = []; // game_save_history 行
  let histSeq = 0;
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
    if (u.pathname === '/auth/v1/signup') return jsonRes({ access_token: fakeJwt(TEST_UID), refresh_token: 'rt-2', user: { id: TEST_UID, email: TEST_EMAIL } });
    if (u.pathname === '/auth/v1/token') return jsonRes({ access_token: fakeJwt(TEST_UID), refresh_token: 'rt-2', user: { email: TEST_EMAIL } });
    if (u.pathname === '/rest/v1/game_saves') {
      if ((opts.method || 'GET') === 'GET') {
        const uid = (u.searchParams.get('user_id') || '').replace(/^eq\./, '');
        const slot = (u.searchParams.get('slot_key') || '').replace(/^eq\./, '');
        const row = store[uid + '|' + slot];
        if (!row) return jsonRes([]);
        const sel = u.searchParams.get('select') || '';
        if (sel.includes('->>')) {
          return jsonRes([{ digest: row.digest, updated_at: row.updated_at, game_day: row.game_day,
            savedAt: row.payload.savedAt || null, rev: row.payload.rev != null ? String(row.payload.rev) : null,
            device: row.payload.device || null }]);
        }
        return jsonRes([row]);
      }
      const rows = JSON.parse(opts.body || '[]');
      for (const r of rows) store[r.user_id + '|' + r.slot_key] = { ...r };
      return jsonRes({}, 201);
    }
    if (u.pathname === '/rest/v1/game_save_history') {
      const method = opts.method || 'GET';
      if (method === 'POST') {
        const rows = JSON.parse(opts.body || '[]');
        for (const r of rows) history.push({ ...r, id: ++histSeq, archived_at: new Date(Date.now() + histSeq * 1000).toISOString() });
        return jsonRes({}, 201);
      }
      if (method === 'DELETE') {
        const idq = u.searchParams.get('id') || '';
        const inMatch = /in\.\(([^)]+)\)/.exec(idq);
        const ids = inMatch ? inMatch[1].split(',').map(Number) : [];
        for (let i = history.length - 1; i >= 0; i--) if (ids.includes(history[i].id)) history.splice(i, 1);
        return jsonRes({}, 200);
      }
      let rows = history.slice().sort((a, b) => (a.archived_at < b.archived_at ? 1 : -1));
      const idq = (u.searchParams.get('id') || '').replace(/^eq\./, '');
      if (idq) rows = rows.filter(r => String(r.id) === idq);
      const slotq = (u.searchParams.get('slot_key') || '').replace(/^eq\./, '');
      if (slotq) rows = rows.filter(r => r.slot_key === slotq);
      const off = parseInt(u.searchParams.get('offset') || '0', 10) || 0;
      const lim = parseInt(u.searchParams.get('limit') || '0', 10) || 0;
      rows = rows.slice(off, lim ? off + lim : undefined);
      return jsonRes(rows);
    }
    return jsonRes({ error: 'not found' }, 404);
  };
  return { fetch, store, calls, history };
}

/* 与 twinCloudDigest 同算法的 Node 侧实现，用于给云端行夹具填真实摘要（v1.5 校验链要求摘要与 packed 一致）。 */
function digestOf(str) {
  let h = 2166136261 >>> 0;
  str = String(str || '');
  for (let i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + '-' + str.length.toString(36);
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
    digest: digestOf(raw), game_day: 214, updated_at: JSON.parse(raw).savedAt,
  };
  ev(g, `delete globalThis.__mem['twin_save_v1'];`);
  const r = await ev(g, 'twinCloudSync({ interactive: true })');
  expect(r.ok).toBe(true);
  expect(r.action).toBe('download');
  expect(r.restored).toBe('in-page');
  const back = JSON.parse(ev(g, `globalThis.__mem['twin_save_v1']`));
  expect(back.format).toBe(1);
  expect(back.game.money.cash).toBe(12665700);
  expect(ev(g, 'GAME_CASH')).toBe(12665700);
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
    digest: digestOf(JSON.stringify(cloudPayload)), game_day: 214, updated_at: cloudPayload.savedAt,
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
    digest: digestOf(JSON.stringify(cloudPayload)), game_day: 214, updated_at: cloudPayload.savedAt,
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
    digest: digestOf(JSON.stringify(cloudPayload)), game_day: 214, updated_at: cloudPayload.savedAt,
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

/* ================= v1.5 后端一期新增覆盖 ================= */

test('v1.5 槽位注册表：主档 + 手动槽 1..3 + 设置，本地键与云端槽一一对应', () => {
  const g = freshCloud();
  const slots = ev(g, 'TWIN_CLOUD_SLOTS.map(function (d) { return d.slot + "|" + (d.localKey || "") + "|" + d.kind; })');
  expect(slots).toEqual([
    'twin-main|twin_save_v1|save',
    'twin-slot-1|twin_slot_1_v1|save',
    'twin-slot-2|twin_slot_2_v1|save',
    'twin-slot-3|twin_slot_3_v1|save',
    'twin-settings||settings',
  ]);
  const wl = ev(g, 'TWIN_CLOUD_SETTINGS_WHITELIST.map(function (w) { return w.storageKey; })');
  expect(wl).not.toContain('twin_cloud_session_v1');
  expect(wl).not.toContain('twin_cloud_enabled_v1');
  expect(wl).not.toContain('twin_cloud_queue_v1');
});

test('v1.5 密码注册/登录：signup 直接拿到 session；密码登录走 grant_type=password；短密码本地拒绝', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  const bad = await ev(g, `twinCloudSignUp('a@b.com', '123')`);
  expect(bad.ok).toBe(false);
  expect(stub.calls.length).toBe(0);
  const up = await ev(g, `twinCloudSignUp('a@b.com', 'secret1')`);
  expect(up.ok).toBe(true);
  expect(ev(g, 'twinCloudIsLoggedIn()')).toBe(true);
  expect(stub.calls.some((c) => c.url.includes('/auth/v1/signup'))).toBe(true);
  ev(g, 'twinCloudSignOut();');
  const si = await ev(g, `window.TwinCloud.signIn('a@b.com', 'secret1')`);
  expect(si.ok).toBe(true);
  expect(stub.calls.some((c) => c.url.includes('/auth/v1/token?grant_type=password'))).toBe(true);
  expect(ev(g, 'window.TwinCloud.status().magicLinkVisible')).toBe(false);
});

test('v1.5 多槽：手动槽 1 独立上传到 twin-slot-1，主槽状态互不影响', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const raw = saveLocal(g);
  ev(g, `localStorage.setItem('twin_slot_1_v1', globalThis.__mem['twin_save_v1']);`);
  const r = await ev(g, `twinCloudPush({ slot: 'twin-slot-1' })`);
  expect(r.ok).toBe(true);
  expect(r.slot).toBe('twin-slot-1');
  const row = stub.store[TEST_UID + '|twin-slot-1'];
  expect(row).toBeTruthy();
  expect(row.payload.packed).toBe(raw);
  expect(stub.store[TEST_UID + '|twin-main']).toBeUndefined();
  const st = ev(g, 'twinCloudStatus()');
  expect(st.slots['twin-slot-1'].lastAction).toBe('upload');
  expect(st.slots['twin-main'].lastAction).toBe('');
  expect(st.lastAction).toBe('');
});

test('v1.5 两段式拉取：两边一致时只拉元数据，不拉 payload 全量', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const raw = saveLocal(g);
  stub.store[TEST_UID + '|twin-main'] = {
    user_id: TEST_UID, slot_key: 'twin-main',
    payload: { format: 'packed-v1', packed: raw, savedAt: JSON.parse(raw).savedAt, client: 'twin-v1-cloud' },
    digest: digestOf(raw), game_day: 214, updated_at: JSON.parse(raw).savedAt,
  };
  const r = await ev(g, 'twinCloudSync({ interactive: false })');
  expect(r.ok).toBe(true);
  expect(r.action).toBe('same');
  const gets = stub.calls.filter((c) => (c.method || 'GET') === 'GET' && c.url.includes('game_saves'));
  expect(gets.length).toBe(1);
  expect(decodeURIComponent(gets[0].url)).toContain('payload->>');
  expect(decodeURIComponent(gets[0].url)).not.toContain('select=payload,digest');
});

test('v1.5 包装层 rev/device/stats：新上传带三键；旧行缺 rev 按 0 兼容', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  saveLocal(g);
  const old = ev(g, `twinCloudRowInfo({ payload: { format: 'packed-v1', packed: '{}', savedAt: '2026-12-03T10:00:00.000Z' }, digest: 'x-1', game_day: 1, updated_at: '' })`);
  expect(old.rev).toBe(0);
  expect(old.device).toBe('');
  await ev(g, 'twinCloudPush({})');
  const pay = stub.store[TEST_UID + '|twin-main'].payload;
  expect(pay.rev).toBe(1);
  expect(typeof pay.device).toBe('string');
  expect(pay.device.length).toBeGreaterThan(0);
  expect(pay.stats).toEqual({ cash: 12665700, stores: 68, day: 214 });
  await ev(g, 'twinSaveNow(globalThis.__st)');
  ev(g, `_cloudLastPushedDigest = '';`);
  await ev(g, 'twinCloudPush({})');
  expect(stub.store[TEST_UID + '|twin-main'].payload.rev).toBe(2);
});

test('v1.5 比较增强：本地时间新但 rev 比云端旧（时钟不可信）-> conflict，不自动上传', () => {
  const g = freshCloud();
  const d = ev(g, `twinCloudCompare({ savedAt: '2026-12-03T12:00:00.000Z', digest: 'a-1', rev: 1 }, { savedAt: '2026-12-03T11:00:00.000Z', digest: 'b-2', rev: 5 }).decision`);
  expect(d).toBe('conflict');
});

test('v1.5 历史：上传覆盖前先归档旧行（insert 历史早于 upsert），每槽保留 10 版', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  saveLocal(g);
  await ev(g, 'twinCloudPush({})');
  expect(stub.history.length).toBe(0);
  // 改本地档再传：旧行应先进历史
  ev(g, `(function () { var p = JSON.parse(globalThis.__mem['twin_save_v1']); p.game.money.cash = 111; p.savedAt = new Date(Date.now() + 60000).toISOString(); globalThis.__mem['twin_save_v1'] = JSON.stringify(p); })();`);
  const r2 = await ev(g, 'twinCloudPush({})');
  expect(r2.ok).toBe(true);
  expect(stub.history.length).toBe(1);
  expect(stub.history[0].slot_key).toBe('twin-main');
  expect(JSON.parse(stub.history[0].payload.packed).game.money.cash).toBe(12665700);
  const histPostIdx = stub.calls.findIndex((c) => c.url.includes('game_save_history') && (c.method || '') === 'POST');
  const upsertIdxs = stub.calls.map((c, i) => ((c.method || '') === 'POST' && c.url.includes('game_saves') ? i : -1)).filter((i) => i >= 0);
  expect(histPostIdx).toBeGreaterThan(upsertIdxs[0]);
  expect(histPostIdx).toBeLessThan(upsertIdxs[upsertIdxs.length - 1]);
  // 预置 12 条历史后再归档一次 -> 清理到 10 条
  for (let i = 0; i < 12; i++) stub.history.push({ user_id: TEST_UID, slot_key: 'twin-main', payload: { packed: '{}' }, digest: 'h' + i, id: 100 + i, archived_at: new Date(Date.now() + i * 1000).toISOString() });
  ev(g, `(function () { var p = JSON.parse(globalThis.__mem['twin_save_v1']); p.game.money.cash = 222; p.savedAt = new Date(Date.now() + 120000).toISOString(); globalThis.__mem['twin_save_v1'] = JSON.stringify(p); })();`);
  await ev(g, 'twinCloudPush({})');
  expect(stub.history.filter((h) => h.slot_key === 'twin-main').length).toBe(10);
});

test('v1.5 回滚：回到历史版本后本地恢复旧现金，且回滚本身再留一条历史', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  saveLocal(g);
  await ev(g, 'twinCloudPush({})');
  ev(g, `(function () { var p = JSON.parse(globalThis.__mem['twin_save_v1']); p.game.money.cash = 555; p.savedAt = new Date(Date.now() + 60000).toISOString(); globalThis.__mem['twin_save_v1'] = JSON.stringify(p); })();`);
  await ev(g, 'twinCloudPush({})');
  const list = await ev(g, `twinCloudListHistory('twin-main')`);
  expect(list.ok).toBe(true);
  expect(list.list.length).toBe(1);
  expect(list.list[0].savedDay).toBe(214);
  const histBefore = stub.history.length;
  const rb = await ev(g, `twinCloudRollback(${list.list[0].id}, {})`);
  expect(rb.ok).toBe(true);
  expect(JSON.parse(ev(g, `globalThis.__mem['twin_save_v1']`)).game.money.cash).toBe(12665700);
  expect(stub.history.length).toBe(histBefore + 1);
});

test('v1.5 离线队列：只记待办标记；失败退避 30 秒起；登录后冲刷成功清队', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  saveLocal(g);
  ev(g, `twinCloudQueueMark('twin-main', 'd-1');`);
  let q = ev(g, 'twinCloudQueueList()');
  expect(q.length).toBe(1);
  expect(q[0]).not.toHaveProperty('packed');
  expect(q[0]).not.toHaveProperty('raw');
  ev(g, `_cloudQueueFail('twin-main');`);
  q = ev(g, 'twinCloudQueueList()');
  expect(q[0].tries).toBe(1);
  expect(q[0].nextAt - Date.now()).toBeGreaterThan(20000);
  expect(q[0].nextAt - Date.now()).toBeLessThanOrEqual(30000);
  const fl = await ev(g, 'twinCloudFlushQueue(true)');
  expect(fl.ok).toBe(true);
  expect(ev(g, 'twinCloudQueueList().length')).toBe(0);
  expect(stub.store[TEST_UID + '|twin-main']).toBeTruthy();
});

test('v1.5 设置白名单同步：只带白名单键上云；云端新时后写为准直接采用、不弹窗', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  ev(g, `localStorage.setItem('twin_pref_font_v1', 'large'); localStorage.setItem('twin_cloud_session_v1', globalThis.__sess || 'x'); localStorage.setItem('twin_pref_layout_v1', 'wide');`);
  const built = ev(g, 'twinCloudBuildSettingsRaw()');
  expect(JSON.parse(built.raw).values).toEqual({ fontScale: 'large', panelLayout: 'wide' });
  const up = await ev(g, `twinCloudPush({ slot: 'twin-settings' })`);
  expect(up.ok).toBe(true);
  expect(stub.store[TEST_UID + '|twin-settings']).toBeTruthy();
  expect(stub.store[TEST_UID + '|twin-settings'].payload.packed).not.toContain('twin_cloud_session_v1');
  // 云端放一份更新的设置：同步应直接采用（无 confirm）
  const newer = JSON.stringify({ values: { fontScale: 'small' }, updatedAt: new Date(Date.now() + 3600000).toISOString() });
  stub.store[TEST_UID + '|twin-settings'] = { user_id: TEST_UID, slot_key: 'twin-settings', payload: { format: 'packed-v1', packed: newer, savedAt: JSON.parse(newer).updatedAt, client: 'twin-v1-cloud', rev: 9 }, digest: digestOf(newer), game_day: null, updated_at: JSON.parse(newer).updatedAt };
  ev(g, `_cloudSlotState['twin-settings'].lastPushedDigest = '';`);
  const r = await ev(g, `twinCloudSync({ slot: 'twin-settings', interactive: true })`);
  expect(r.ok).toBe(true);
  expect(r.action).toBe('download');
  expect(ev(g, 'globalThis.__confirmCalls.length')).toBe(0);
  expect(ev(g, `localStorage.getItem('twin_pref_font_v1')`)).toBe('small');
});

test('v1.5 备份环 3 份：连续三次下载覆盖后本地留最近 3 个旧版本', () => {
  const g = freshCloud();
  login(g);
  const mk = (cash, at) => { const p = JSON.parse(saveLocal(g)); p.game.money.cash = cash; p.savedAt = at; return JSON.stringify(p); };
  const raws = [mk(1001, '2026-12-03T10:00:00.000Z'), mk(1002, '2026-12-03T11:00:00.000Z'), mk(1003, '2026-12-03T12:00:00.000Z'), mk(1004, '2026-12-03T13:00:00.000Z')];
  ev(g, `localStorage.setItem('twin_save_v1', ${JSON.stringify(raws[0])});`);
  for (let i = 1; i < raws.length; i++) {
    put(g, '__packed', raws[i]);
    const r = ev(g, `twinCloudApplyCloud(globalThis.__packed, globalThis.__st, { expectedDigest: twinCloudDigest(globalThis.__packed) })`);
    expect(r.ok).toBe(true);
  }
  const backups = ev(g, 'twinCloudBackupList()');
  expect(backups.length).toBe(3);
  expect(JSON.parse(backups[0]).game.money.cash).toBe(1003);
  expect(JSON.parse(backups[2]).game.money.cash).toBe(1001);
  expect(ev(g, `globalThis.__mem['twin_cloud_local_backup']`)).toBe(backups[0]);
});

test('v1.5 校验链：坏档不上云；摘要对不上的云端档拒绝应用、本地不动', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const raw = saveLocal(g);
  ev(g, `localStorage.setItem('twin_slot_1_v1', '{"format":2,"game":{}}');`);
  const bad = await ev(g, `twinCloudPush({ slot: 'twin-slot-1' })`);
  expect(bad.ok).toBe(false);
  expect(stub.store[TEST_UID + '|twin-slot-1']).toBeUndefined();
  put(g, '__packed', raw);
  const rej = ev(g, `twinCloudApplyCloud(globalThis.__packed, globalThis.__st, { expectedDigest: 'wrong-0' })`);
  expect(rej.ok).toBe(false);
  expect(ev(g, `globalThis.__mem['twin_save_v1']`)).toBe(raw);
});

test('v1.5 跨槽不连坐：主档冲突待确认时，手动槽照常同步成功', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const localRaw = saveLocal(g);
  const localAt = JSON.parse(localRaw).savedAt;
  const cloudPayload = JSON.parse(localRaw);
  cloudPayload.game.money.cash = 31337;
  cloudPayload.savedAt = new Date(new Date(localAt).getTime() + 3600 * 1000).toISOString();
  const cloudRaw = JSON.stringify(cloudPayload);
  stub.store[TEST_UID + '|twin-main'] = { user_id: TEST_UID, slot_key: 'twin-main', payload: { format: 'packed-v1', packed: cloudRaw, savedAt: cloudPayload.savedAt, client: 'twin-v1-cloud' }, digest: digestOf(cloudRaw), game_day: 214, updated_at: cloudPayload.savedAt };
  ev(g, `localStorage.setItem('twin_slot_2_v1', globalThis.__mem['twin_save_v1']);`);
  const all = await ev(g, 'twinCloudSyncAll({ interactive: false })');
  expect(all.slots['twin-main'].conflict).toBe(true);
  expect(all.slots['twin-slot-2'].ok).toBe(true);
  expect(stub.store[TEST_UID + '|twin-slot-2']).toBeTruthy();
  expect(ev(g, `twinCloudStatus().slots['twin-main'].pendingConflict`)).toBe(true);
  expect(ev(g, `twinCloudStatus().slots['twin-slot-2'].pendingConflict`)).toBe(false);
});

test('v1.5 登录过期：refresh 失败后静默停摆，本地档不清除', async () => {
  const g = freshCloud();
  const stub = makeCloudStub();
  installStub(g, stub);
  login(g);
  const raw = saveLocal(g);
  put(g, '__fetch401', async (url, opts = {}) => {
    if (String(url).includes('grant_type=refresh_token')) return { ok: false, status: 400, json: async () => ({}), text: async () => 'invalid' };
    return { ok: false, status: 401, json: async () => ({}), text: async () => 'unauthorized' };
  });
  ev(g, 'twinCloudSetFetch(globalThis.__fetch401);');
  const r = await ev(g, 'twinCloudSync({ interactive: false })');
  expect(r.ok).toBe(false);
  expect(ev(g, 'twinCloudStatus().authExpired')).toBe(true);
  expect(ev(g, 'twinCloudIsLoggedIn()')).toBe(false);
  expect(ev(g, `globalThis.__mem['twin_save_v1']`)).toBe(raw);
});
