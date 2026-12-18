/* twin v2.0 最终复测探针 3：升级句同日进企业生态卡验证 + 干净截图（先关谈话弹窗）。
 * 用已起的 8896 服务，截图存 ~/workspace/v20-shots-final/（覆盖 02/03）。 */
import { chromium } from 'playwright';
import fs from 'node:fs';

const SHOTS = '/home/hatch/workspace/v20-shots-final';
fs.mkdirSync(SHOTS, { recursive: true });
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
async function shot(page, name) {
  try { await page.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 60000 }); console.log('     截图：' + SHOTS + '/' + name + '.png'); }
  catch (e) { console.log('  ⚠ 截图失败：' + name + ' — ' + String(e.message || e).slice(0, 100)); }
}
// 谈话弹窗（胡敏想跟您聊聊）会盖住画面：点「稍后再说」关掉，不做选择
async function dismissTalk(page) {
  const r = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')].filter((b) => (b.textContent || '').trim() === '稍后再说');
    if (btns.length) { btns[0].click(); return true; }
    return false;
  });
  if (r) { await page.waitForTimeout(600); console.log('     已关谈话弹窗'); }
  return r;
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(String(e.message || e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push(m.text().slice(0, 300)); });
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  console.log('启动：' + JSON.stringify(await page.evaluate(() => ({ day: SIM.day, min: Math.round(SIM.min) }))));
  await dismissTalk(page);
  await shot(page, '01-main');

  // 推到 15:30 再设升级输入（fulfilN 放大到 200 抗稀释），走真实小时节拍
  await page.evaluate(async () => { const m = 15 * 60 + 30 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  const staged = await page.evaluate(() => {
    const s = GAME.sel.storeList()[0];
    const day = SIM.day;
    const e3 = GAME.state.sim2.emp3;
    const ds = e3.dayStats[day] && e3.dayStats[day][s.id];
    if (!ds) return { ok: false };
    ds.fulfilN = Math.max(ds.fulfilN || 0, 200);
    ds.fulfilSumMin = ds.fulfilN * 20;
    ds.cookN = ds.fulfilN; ds.cookSumMin = ds.fulfilN * 12;
    const u = emp3GoalUtilities(s);
    return { ok: true, name: s.name, day, min: Math.round(SIM.min), keepCookU: +u.utilities.keepCook.toFixed(2) };
  });
  console.log('  [升级输入] ' + JSON.stringify(staged));
  await page.evaluate(async () => { await SIM.fastForwardAsync(120); }); // 16:00/17:00 两次节拍
  const escAfter = await page.evaluate(() => {
    const e3 = GAME.state.sim2.emp3;
    return { escN: (e3.escalations || []).length, esc: (e3.escalations || []).map((e) => ({ storeId: e.storeId, goalKind: e.goalKind, day: e.day, score: +e.score.toFixed(2) })) };
  });
  console.log('  [升级队列] ' + JSON.stringify(escAfter));
  check('升级入队（真实 mgrTick）', escAfter.escN > 0, JSON.stringify(escAfter.esc));

  // 推到当日 18:05，18:00 钩子同日触发
  await page.evaluate(async () => { const target = SIM.day * 1440 + 18 * 60 + 5; await SIM.fastForwardAsync(target - (SIM.day * 1440 + SIM.min)); });
  console.log('当前：' + JSON.stringify(await page.evaluate(() => ({ day: SIM.day, min: Math.round(SIM.min) }))));
  const feedHit = await page.evaluate(() => {
    const feed = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed)) ? LIFE.feed : [];
    const idx = feed.findIndex((f) => (f.text || '').indexOf('请区域经理来店里看看') >= 0);
    return { idx, hit: idx >= 0 ? feed[idx] : null, feedLen: feed.length };
  });
  console.log('  [18:00 feed] idx=' + feedHit.idx + ' ' + JSON.stringify(feedHit.hit));
  check('18:00 总部动态出现升级句（同日）', !!feedHit.hit, feedHit.hit ? JSON.stringify(feedHit.hit) : '未出现');
  check('升级行在 feed 前 12 条内（企业生态卡可见范围）', feedHit.idx >= 0 && feedHit.idx < 12, 'idx=' + feedHit.idx + ' / feed 共 ' + feedHit.feedLen + ' 条');

  // 立即打开企业生态卡（同日）
  await dismissTalk(page);
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await page.waitForTimeout(800);
  const ecoClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find((x) => x.textContent.trim() === '企业生态');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  await dismissTalk(page);
  const eco = await page.evaluate(() => {
    const txt = document.body.innerText || '';
    const i = txt.indexOf('请区域经理来店里看看');
    const cardI = txt.indexOf('企业实时动态');
    return { hasLine: i >= 0, hasFeedCard: cardI >= 0, snippet: i >= 0 ? txt.slice(Math.max(0, i - 120), i + 80) : '' };
  });
  console.log('  [企业生态] ' + JSON.stringify(eco.snippet));
  check('企业生态「企业实时动态」卡含升级行（同日）', ecoClicked && eco.hasFeedCard && eco.hasLine, eco.snippet || '未找到该行');
  await shot(page, '03-feed-18h');

  // 后厨卡干净截图
  await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#storeTbl .tabulator-row')];
    const row = rows.find((r) => (r.textContent || '').includes('上海1店'));
    if (row) row.click();
  });
  await page.waitForTimeout(2000);
  await dismissTalk(page);
  const kitchen = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const cardEl = body ? [...body.querySelectorAll('.miniCard')].find((el) => (el.textContent || '').includes('今天后厨')) : null;
    return { hasCard: !!cardEl, cardText: cardEl ? cardEl.innerText : '' };
  });
  console.log('  [后厨卡] ' + JSON.stringify(kitchen.cardText).slice(0, 300));
  check('「今天后厨」卡出现', kitchen.hasCard && kitchen.cardText.includes('后厨现在'), kitchen.cardText.slice(0, 60));
  await shot(page, '02-kitchen');

  console.log('pageerrors: ' + pageErrors.length, pageErrors.slice(0, 3));
  console.log('console errors(非已知三条): ' + consoleErrors.length, consoleErrors.slice(0, 3));
  check('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
  check('console error 仅已知 cityreal 三条', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));
} catch (e) {
  console.log('探针异常：' + (e && e.message));
  console.log(e && e.stack ? String(e.stack).split('\n').slice(0, 5).join('\n') : '');
} finally {
  await browser.close().catch(() => {});
}
const passed = results.filter((r) => r.ok).length;
console.log('[FINAL3] ' + passed + '/' + results.length + ' 通过');
