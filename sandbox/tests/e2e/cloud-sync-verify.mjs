/* twin 云存档端到端验证：两个浏览器上下文模拟 PC 与手机（第二台设备）。
 * A 端（PC）：登录同一账号 -> 真实扩张流程开一家新店 -> 开云开关同步上云；
 * B 端（手机尺寸上下文）：登录同一账号 -> 同步下来，看到同一家店、同一现金数；
 * 再测一次冲突确认弹窗（先拒绝保留本地、再接受保留云端）。
 * 用真实 Supabase 项目（用户已有的免费项目），测试数据只用 slot twin-main 的
 * 测试行，测完删除该行；手机游戏的 main 槽全程不动（前后断言）。
 * 前置：项目邮箱发送限流（429）时注册拿不到 session，脚本会明确报 BLOCKED
 * 并退出 1，不假装通过——此时先跑 tests/unit/save-cloud.test.js（桩版全覆盖）
 * 与本脚本的 REST 可达性检查。
 * 用法：node tests/e2e/cloud-sync-verify.mjs（需 8896/8897 服务在跑）
 * 退出 0 = 全部通过；任一失败退出 1 并截图留证。 */
import { chromium } from 'playwright';

const URL = 'http://127.0.0.1:8896/twin.html';
const SB_URL = 'https://privqohqybglepkherpw.supabase.co';
const SB_KEY = 'sb_publishable_jAAVQA89CIX8DwoIfshrhQ_pV2Jww0c';
const TEST_EMAIL = 'twincloudtest20261203@gmail.com';
const TEST_PASSWORD = 'TwinTest2026!x';
const SLOT = 'twin-main';
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
let blocked = '';

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

/* ---- Node 侧直调 Supabase REST/Auth（与 twinCloud 同款调用方式） ---- */
async function sb(path, { token = null, method = 'GET', body = null } = {}) {
  const headers = { apikey: SB_KEY, 'Content-Type': 'application/json' };
  if (token) headers.Authorization = 'Bearer ' + token;
  const r = await fetch(SB_URL + path, { method, headers, body: body ? JSON.stringify(body) : undefined });
  const text = await r.text();
  let json = null;
  try { json = JSON.parse(text); } catch (e) {}
  return { ok: r.ok, status: r.status, json, text: text.slice(0, 300) };
}

async function getRows(token, uid, slot) {
  const r = await sb(`/rest/v1/game_saves?user_id=eq.${encodeURIComponent(uid)}&slot_key=eq.${slot}&select=payload,digest,game_day,updated_at`, { token });
  if (!r.ok) throw new Error('REST 拉取失败 ' + r.status + ' ' + r.text);
  return r.json || [];
}

async function deleteRows(token, uid, slot) {
  const r = await sb(`/rest/v1/game_saves?user_id=eq.${encodeURIComponent(uid)}&slot_key=eq.${slot}`, { token, method: 'DELETE' });
  return r;
}

/* 取测试账号 session：先注册（密码方式），已注册则改走密码登录。 */
async function getTestSession() {
  const su = await sb('/auth/v1/signup', { method: 'POST', body: { email: TEST_EMAIL, password: TEST_PASSWORD } });
  if (su.json && su.json.access_token) return { session: su.json, how: 'signup' };
  if (su.status === 429) return { blocked: '注册被项目邮箱限流拦下（429 over_email_send_rate_limit）：Supabase 免费项目本小时邮件额度已满，拿不到测试账号 session。请过一小时再跑，或用用户自己的邮箱在游戏里点登录链接验证。' };
  if (su.json && /already registered|already exists/i.test(JSON.stringify(su.json))) {
    const si = await sb('/auth/v1/token?grant_type=password', { method: 'POST', body: { email: TEST_EMAIL, password: TEST_PASSWORD } });
    if (si.json && si.json.access_token) return { session: si.json, how: 'signin' };
    return { blocked: '测试账号已存在但密码登录失败（' + si.status + ' ' + si.text + '），可能邮箱未确认。请过一小时再跑，或用用户自己的邮箱验证。' };
  }
  if (su.json && su.json.user && !su.json.access_token) return { blocked: '注册返回了用户但没有 session（邮箱未确认，需要收邮件点链接）。本环境没有该邮箱的收件箱，无法完成确认。' };
  return { blocked: '注册失败（' + su.status + ' ' + su.text + '）' };
}

const state = (page) => page.evaluate(() => ({
  day: gDay, cash: GAME_CASH, stores: GAME_STORES,
  names: GAME.state.stores.list.map(s => s.name),
}));

let browser = null;
try {
  console.log('[cloud] 1) 取测试账号 session（真实 Supabase 项目）');
  const got = await getTestSession();
  if (got.blocked) {
    blocked = got.blocked;
    console.log('  ⛔ BLOCKED：' + blocked);
    check('测试账号 session（真实项目）', false, blocked);
    throw new Error('BLOCKED');
  }
  const session = got.session;
  const uid = session.user.id;
  const token = session.access_token;
  console.log('[cloud] session 就绪（' + got.how + '），uid=' + uid + '，email=' + session.user.email);

  console.log('[cloud] 2) 清理残留测试行，确认手机游戏 main 槽为空（本测试账号）');
  await deleteRows(token, uid, SLOT);
  const preTwin = await getRows(token, uid, SLOT);
  const preMain = await getRows(token, uid, 'main');
  check('测试前 twin-main 槽为空', preTwin.length === 0, JSON.stringify(preTwin).slice(0, 120));
  check('测试前 main 槽为空（手机游戏存档不受影响）', preMain.length === 0);

  browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });

  /* ---- A 端（PC）：开一家新店 -> 开云开关同步上云 ---- */
  console.log('[cloud] 3) A 端（PC）加载并暂停');
  const ctxA = await browser.newContext({ viewport: { width: 1440, height: 900 } });
  const pageA = await ctxA.newPage();
  pageA.on('pageerror', e => pageErrors.push('A: ' + e.message.slice(0, 200)));
  pageA.on('console', m => {
    if (m.type() !== 'error') return;
    if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
    consoleErrors.push('A: ' + m.text().slice(0, 200));
  });
  await pageA.addInitScript((sess) => {
    localStorage.setItem('twin_cloud_session_v1', JSON.stringify(sess));
    localStorage.setItem('twin_cloud_enabled_v1', '0');
  }, { access_token: token, refresh_token: session.refresh_token || '', user: { id: uid, email: session.user.email } });
  await pageA.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await pageA.waitForTimeout(12000);
  await pageA.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); });
  const aLoggedIn = await pageA.evaluate(() => window.TwinCloud.status());
  check('A 端已登录同一账号', aLoggedIn.loggedIn === true && aLoggedIn.email === TEST_EMAIL, JSON.stringify(aLoggedIn));
  const earlyRaw = await pageA.evaluate(() => localStorage.getItem('twin_save_v1'));
  check('A 端本地已有存档（开局档）', !!earlyRaw && JSON.parse(earlyRaw).format === 1);

  console.log('[cloud] 4) A 端真实扩张流程开一家新店');
  const plan = await pageA.evaluate(() => {
    const p = createPlan('广州', 1);
    approvePlanStage(p); // CEO 审批
    advancePlan(p, 60); // 走到财务审核
    approvePlanStage(p); // 财务审核：支付预算
    advancePlan(p, 60); // 走完剩余站
    return { id: p.id, status: p.status, stores: GAME_STORES, cash: GAME_CASH };
  });
  console.log('[cloud] A 端计划', JSON.stringify(plan));
  check('A 端扩张计划完成', plan.status === 'done', `status=${plan.status}`);
  check('A 端门店数 68 -> 69', plan.stores === 69, `stores=${plan.stores}`);
  const stateA = await state(pageA);
  const newStore = stateA.names.find(n => !['行无疆·上海1店', '行无疆·北京1店', '行无疆·广州1店', '行无疆·深圳1店', '行无疆·杭州1店', '行无疆·上海2店', '行无疆·北京2店', '行无疆·广州2店'].includes(n));
  check('A 端新店已并入经营系统', !!newStore, newStore || JSON.stringify(stateA.names));
  console.log('[cloud] A 端新店：' + newStore + '，现金 ¥' + stateA.cash);

  console.log('[cloud] 5) A 端在设置页点云开关（真实接线），同步上云');
  await pageA.evaluate(() => { const b = [...document.querySelectorAll('#rail button')].find(x => (x.textContent || '').includes('系统设置')); if (b) b.click(); });
  await pageA.waitForTimeout(1500);
  await pageA.evaluate(() => { document.querySelector('#cloudTgl').click(); });
  await pageA.waitForFunction(() => window.TwinCloud.status().lastSyncAt !== null, null, { timeout: 30000 });
  const aStatus = await pageA.evaluate(() => window.TwinCloud.status());
  check('A 端开关开启且同步成功', aStatus.enabled === true && aStatus.lastResult === 'ok', JSON.stringify(aStatus));
  check('A 端同步动作为上传', aStatus.lastAction === 'upload', aStatus.lastAction);
  const cloudRows = await getRows(token, uid, SLOT);
  check('云端已有 twin-main 行', cloudRows.length === 1, `rows=${cloudRows.length}`);
  const cloudPacked = cloudRows[0] && cloudRows[0].payload && cloudRows[0].payload.packed;
  const cloudSave = cloudPacked ? JSON.parse(cloudPacked) : null;
  check('云端存档是 A 端本地档原文（format=1）', !!cloudSave && cloudSave.format === 1 && cloudSave.game.money.cash === stateA.cash,
    cloudSave ? `现金 ${cloudSave.game.money.cash} / ${stateA.cash}` : '无 packed');
  check('云端存档含新店', !!cloudSave && cloudSave.game.stores.list.some(s => s.name === newStore), newStore);
  check('云端行 slot_key 是 twin-main', cloudRows[0] && cloudRows[0].slot_key === SLOT);
  const mainAfterA = await getRows(token, uid, 'main');
  check('A 端同步后 main 槽仍为空', mainAfterA.length === 0);

  /* ---- B 端（手机尺寸上下文）：旧本地档 -> 同步下来 ---- */
  console.log('[cloud] 6) B 端（手机尺寸）加载旧本地档');
  const ctxB = await browser.newContext({ viewport: { width: 844, height: 390 }, hasTouch: true });
  const pageB = await ctxB.newPage();
  pageB.on('pageerror', e => pageErrors.push('B: ' + e.message.slice(0, 200)));
  pageB.on('console', m => {
    if (m.type() !== 'error') return;
    if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
    consoleErrors.push('B: ' + m.text().slice(0, 200));
  });
  let dialogAction = 'dismiss';
  const dialogs = [];
  pageB.on('dialog', async (d) => {
    dialogs.push({ message: d.message(), action: dialogAction });
    if (dialogAction === 'accept') await d.accept(); else await d.dismiss();
  });
  await pageB.addInitScript(({ sess, raw }) => {
    localStorage.setItem('twin_cloud_session_v1', JSON.stringify(sess));
    localStorage.setItem('twin_cloud_enabled_v1', '0');
    if (raw) localStorage.setItem('twin_save_v1', raw);
  }, { sess: { access_token: token, refresh_token: session.refresh_token || '', user: { id: uid, email: session.user.email } }, raw: earlyRaw });
  await pageB.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await pageB.waitForTimeout(12000);
  await pageB.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); });
  const stateB0 = await state(pageB);
  check('B 端本地是旧档（68 家店，无新店）', stateB0.stores === 68 && !stateB0.names.includes(newStore), `stores=${stateB0.stores}`);

  console.log('[cloud] 7) B 端同步：先拒绝冲突确认 -> 保留本地，云端不动');
  dialogAction = 'dismiss';
  const rDismiss = await pageB.evaluate(() => window.TwinCloud.syncNow());
  check('B 端拒绝后同步返回上传（保留本地）', rDismiss.ok === true && rDismiss.action === 'upload', JSON.stringify(rDismiss));
  check('B 端拒绝时弹过确认且写明两边版本', dialogs.length === 1 && /云端版本/.test(dialogs[0].message) && /本地版本/.test(dialogs[0].message) && /保留云端/.test(dialogs[0].message) && /保留本地/.test(dialogs[0].message),
    dialogs.length ? dialogs[0].message.slice(0, 120) : '没有弹窗');
  const stateB1 = await state(pageB);
  check('B 端拒绝后本地仍是旧档', stateB1.stores === 68 && stateB1.cash === stateB0.cash, `stores=${stateB1.stores} cash=${stateB1.cash}`);
  const cloudAfterDismiss = await getRows(token, uid, SLOT);
  check('B 端拒绝后云端行未被覆盖', cloudAfterDismiss.length === 1 && cloudAfterDismiss[0].digest === cloudRows[0].digest);

  console.log('[cloud] 8) B 端同步：再接受冲突确认 -> 保留云端，看到同一家店、同一现金');
  dialogAction = 'accept';
  const rAccept = await pageB.evaluate(() => window.TwinCloud.syncNow());
  check('B 端接受后同步返回下载（保留云端）', rAccept.ok === true && rAccept.action === 'download', JSON.stringify(rAccept));
  check('B 端接受时弹过确认', dialogs.length === 2, `dialogs=${dialogs.length}`);
  const stateB2 = await state(pageB);
  check('B 端同步后门店数与 A 端一致（69 家）', stateB2.stores === stateA.stores, `${stateB2.stores} / ${stateA.stores}`);
  check('B 端同步后看到同一家新店', stateB2.names.includes(newStore), newStore);
  check('B 端同步后现金与 A 端一致', stateB2.cash === stateA.cash, `¥${stateB2.cash} / ¥${stateA.cash}`);
  const bLocal = await pageB.evaluate(() => JSON.parse(localStorage.getItem('twin_save_v1')));
  check('B 端本地档已是云端版本（format=1）', bLocal.format === 1 && bLocal.game.money.cash === stateA.cash);
  const bBackup = await pageB.evaluate(() => localStorage.getItem('twin_cloud_local_backup'));
  check('B 端旧本地档已备份', !!bBackup && JSON.parse(bBackup).game.stores.list.length === 68);

  console.log('[cloud] 9) 清理测试行');
  const del = await deleteRows(token, uid, SLOT);
  check('测试行已删除', del.ok === true, `status=${del.status}`);
  const afterDel = await getRows(token, uid, SLOT);
  check('删除后 twin-main 槽为空', afterDel.length === 0);
  const mainAfterAll = await getRows(token, uid, 'main');
  check('全程 main 槽为空（手机游戏存档未动）', mainAfterAll.length === 0);

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  check('全程零 console error（已过滤无害噪音 ' + benignConsole + ' 条）', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | '));
} catch (err) {
  if (!blocked) {
    console.log('  ❌ 异常：' + (err && err.message ? err.message.slice(0, 300) : err));
    try {
      const p = browser ? (await browser.contexts()[0]?.pages()[0]) : null;
      if (p) await p.screenshot({ path: 'tests/e2e/last-failure-cloud-sync.png', timeout: 60000 }).catch(() => {});
    } catch (e) {}
    results.push({ name: '异常退出', ok: false });
  }
}

const failed = results.filter(r => !r.ok);
console.log(`[cloud] ${results.length - failed.length}/${results.length} 通过` + (blocked ? '（BLOCKED：真实项目邮箱限流，见上）' : ''));
if (browser) await browser.close();
process.exit(failed.length ? 1 : 0);
