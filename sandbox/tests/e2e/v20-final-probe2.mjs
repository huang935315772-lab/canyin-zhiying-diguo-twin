/* twin v2.0 最终复测探针 2：午市效用扫表 + 18:00 对账（含 paySumC/日结）+ 后厨卡（v20-verify 同款打开方式）+ 升级链路验证。
 * 用已起的 8896 服务，截图存 ~/workspace/v20-shots-final/。 */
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

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(String(e.message || e).slice(0, 300)));
page.on('console', (m) => { if (m.type() === 'error' && !BENIGN_CONSOLE.test(m.text())) consoleErrors.push(m.text().slice(0, 300)); });
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  console.log('启动：' + JSON.stringify(await page.evaluate(() => ({ day: SIM.day, min: Math.round(SIM.min) }))));

  // ---------- 午市效用扫表：11:00→15:00 每 30 分钟，全部 8 店 ----------
  await page.evaluate(async () => { const m = 11 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  let maxU = { keepCook: 0, cutLost: 0, clearBacklog: 0, lostRate: 0, avgFulfil: 0 };
  let maxRow = null;
  for (let i = 0; i < 9; i++) {
    const snap = await page.evaluate(() => {
      const day = SIM.day;
      return GAME.sel.storeList().map((s) => {
        const u = emp3GoalUtilities(s);
        return { name: s.name, hour: Math.floor(SIM.min / 60) + ':' + String(Math.floor(SIM.min % 60)).padStart(2, '0'),
          keepCook: +u.utilities.keepCook.toFixed(2), cutLost: +u.utilities.cutLost.toFixed(2), clearBacklog: +u.utilities.clearBacklog.toFixed(2),
          avgFulfil: +u.avgFulfilMin.toFixed(1), lostRate: +(u.lostRate || 0).toFixed(3), toCook: u.toCook, capCook: u.capCook };
      });
    });
    for (const r of snap) {
      if (r.keepCook > maxU.keepCook) { maxU.keepCook = r.keepCook; }
      if (r.cutLost > maxU.cutLost) { maxU.cutLost = r.cutLost; }
      if (r.clearBacklog > maxU.clearBacklog) { maxU.clearBacklog = r.clearBacklog; }
      if (r.lostRate > maxU.lostRate) { maxU.lostRate = r.lostRate; }
      if (r.avgFulfil > maxU.avgFulfil) { maxU.avgFulfil = r.avgFulfil; }
      if (r.keepCook >= 0.8 || r.cutLost >= 0.8 || r.clearBacklog >= 0.8) { maxRow = r; console.log('  [接近阈值] ' + JSON.stringify(r)); }
    }
    console.log('  [扫表 ' + snap[0].hour + '] 最高 keepCook=' + Math.max(...snap.map((x) => x.keepCook)) + ' cutLost=' + Math.max(...snap.map((x) => x.cutLost)) + ' clearBacklog=' + Math.max(...snap.map((x) => x.clearBacklog)) + ' lostRate=' + Math.max(...snap.map((x) => x.lostRate)) + ' avgFulfil=' + Math.max(...snap.map((x) => x.avgFulfil)));
    await page.evaluate(async () => { await SIM.fastForwardAsync(30); });
  }
  console.log('午市扫表最高：' + JSON.stringify(maxU));
  check('午市扫表：任一店效用曾达升级线 1.0', maxU.keepCook >= 1.0 || maxU.cutLost >= 1.0 || maxU.clearBacklog >= 1.0, '最高 keepCook=' + maxU.keepCook + ' cutLost=' + maxU.cutLost + ' clearBacklog=' + maxU.clearBacklog + '（lostRate 最高 ' + maxU.lostRate + '，avgFulfil 最高 ' + maxU.avgFulfil + '）');

  // ---------- 升级链路验证：把首店当日出餐均值推到 20 分钟（模拟持续慢单的一天），走真实 mgrTick 2 小时 + 18:00 钩子 ----------
  const staged = await page.evaluate(() => {
    const s = GAME.sel.storeList()[0];
    const day = SIM.day;
    const e3 = GAME.state.sim2.emp3;
    const ds = e3.dayStats[day] && e3.dayStats[day][s.id];
    if (!ds) return { ok: false, reason: '无当日统计' };
    ds.fulfilN = Math.max(ds.fulfilN || 0, 100);
    ds.fulfilSumMin = ds.fulfilN * 20; // avgFulfil = 20 → keepCook 效用 1.25
    ds.cookN = ds.fulfilN; ds.cookSumMin = ds.fulfilN * 12;
    const u = emp3GoalUtilities(s);
    return { ok: true, name: s.name, day, min: Math.round(SIM.min), keepCookU: +u.utilities.keepCook.toFixed(2), avgFulfil: +u.avgFulfilMin.toFixed(1) };
  });
  console.log('  [升级输入] ' + JSON.stringify(staged));
  // 走真实小时节拍：推 2 小时（mgrTick 每小时跑一次，escStreak 连续 2 小时 ≥1 即升级）
  await page.evaluate(async () => { await SIM.fastForwardAsync(120); });
  const escAfter = await page.evaluate(() => {
    const e3 = GAME.state.sim2.emp3;
    return { escN: (e3.escalations || []).length, esc: (e3.escalations || []).map((e) => ({ storeId: e.storeId, goalKind: e.goalKind, day: e.day, score: +e.score.toFixed(2) })) };
  });
  console.log('  [升级队列] ' + JSON.stringify(escAfter));
  check('升级触发链路：效用≥1 持续 2 小时 → escalations 入队', escAfter.escN > 0, JSON.stringify(escAfter.esc));

  // 推到当日 18:00（若已过则次日，但升级日须与 18:00 同日；当前约 17:xx 应能赶上）
  const at18 = await page.evaluate(async () => {
    const day = SIM.day, min = SIM.min;
    const target = (min < 18 * 60) ? day * 1440 + 18 * 60 : (day + 1) * 1440 + 18 * 60;
    await SIM.fastForwardAsync(target - (SIM.day * 1440 + SIM.min));
    return { day: SIM.day, min: Math.round(SIM.min) };
  });
  console.log('到 18:00：' + JSON.stringify(at18));
  const feedHit = await page.evaluate(() => {
    const feed = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed)) ? LIFE.feed : [];
    const hit = feed.find((f) => (f.text || '').indexOf('请区域经理来店里看看') >= 0);
    return { hit: hit ? { dept: hit.dept, actor: hit.actor, text: hit.text, time: hit.time, day: hit.day } : null, feedLen: feed.length };
  });
  console.log('  [18:00 feed] ' + JSON.stringify(feedHit));
  check('18:00 总部动态出现升级句', !!feedHit.hit, feedHit.hit ? JSON.stringify(feedHit.hit) : ('未出现，feed 共 ' + feedHit.feedLen + ' 条'));

  // ---------- cust2 对账 + paySumC（18:00） ----------
  const recon = await page.evaluate(() => {
    const day = SIM.day;
    const c2 = (GAME.state.sim2 && GAME.state.sim2.cust) ? GAME.state.sim2.cust : null;
    const dsc = (c2 && c2.dayStats && c2.dayStats[day]) ? c2.dayStats[day] : {};
    return GAME.sel.storeList().map((s) => {
      const f = SIM.flowState(s);
      const dc = dsc[s.id] || dsc[String(s.id)] || null;
      return { name: s.name, status: s.status,
        cust2arrived: dc ? dc.arrived : null, flowArrived: f.todayArrived,
        cust2paid: dc ? dc.paid : null, flowPaid: f.todayPaid,
        flowRev: Math.round((f.todayRev || 0) * 100) / 100,
        paySumC: (typeof SIM.paySumC === 'function') ? Math.round(SIM.paySumC(day, s.id) / 100 * 100) / 100 : null,
        payN: (SIM._payAgg && SIM._payAgg[day] && SIM._payAgg[day][s.id]) ? SIM._payAgg[day][s.id].n : 0 };
    });
  });
  console.log('--- 18:00 对账 ---');
  recon.forEach((o) => console.log('  ' + JSON.stringify(o)));
  const arrMis = recon.filter((o) => o.status === '营业中' && o.cust2arrived !== o.flowArrived);
  check('启动补跑走 cust2 路径：逐店 flowArrived === cust2arrived', arrMis.length === 0, arrMis.length ? JSON.stringify(arrMis) : '全部相等');
  const payMis = recon.filter((o) => o.status === '营业中' && o.cust2paid !== o.flowPaid);
  console.log('  [paid 差] cust2paid-flowPaid 逐店：' + JSON.stringify(recon.filter((o) => o.status === '营业中').map((o) => o.name + ':' + (o.cust2paid - o.flowPaid))));
  console.log('  [paySumC vs flowRev] ' + JSON.stringify(recon.filter((o) => o.status === '营业中').map((o) => o.name + ': paySumC=' + o.paySumC + ' flowRev=' + o.flowRev + ' payN=' + o.payN)));

  // ---------- 后厨卡（v20-verify 同款） ----------
  await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const opened = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#storeTbl .tabulator-row')];
    const row = rows.find((r) => (r.textContent || '').includes('上海1店'));
    if (!row) return { ok: false };
    row.click();
    return { ok: true };
  });
  await page.waitForTimeout(2000);
  const kitchen = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const txt = body ? body.innerText : '';
    const title = (document.querySelector('#sheetTitle') || {}).textContent || '';
    const sub = (document.querySelector('#sheetSub') || {}).textContent || '';
    const cardEl = body ? [...body.querySelectorAll('.miniCard')].find((el) => (el.textContent || '').includes('今天后厨')) : null;
    return { opened: true, title, sub, hasCard: !!cardEl, cardText: cardEl ? cardEl.innerText : '', bodyHas: txt.includes('今天后厨'), bodyLen: txt.length };
  });
  console.log('  [后厨卡] 打开=' + JSON.stringify(opened) + ' 标题=' + kitchen.title + ' 副标题=' + kitchen.sub);
  console.log('  [后厨卡] ' + JSON.stringify(kitchen.cardText).slice(0, 700));
  check('「今天后厨」卡出现且有真实内容', kitchen.hasCard && kitchen.cardText.includes('后厨现在') && /厨师\s*\d|服务员\s*\d|收银\s*\d/.test(kitchen.cardText) && kitchen.cardText.includes('店长在忙什么'), kitchen.cardText.slice(0, 80));
  check('门店详情副标题干净（店名，无架构词/功能清单）', kitchen.sub.includes('上海1店') && !/工作台|预算|审批|指标|架构|模型/.test(kitchen.sub), kitchen.sub);
  await shot(page, '02-kitchen');

  // ---------- 企业生态卡 ----------
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await page.waitForTimeout(800);
  const ecoClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find((x) => x.textContent.trim() === '企业生态');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1200);
  const eco = await page.evaluate(() => {
    const txt = document.body.innerText || '';
    const i = txt.indexOf('请区域经理来店里看看');
    return { hasLine: i >= 0, hasFeedCard: txt.includes('企业实时动态'), snippet: i >= 0 ? txt.slice(Math.max(0, i - 100), i + 80) : '' };
  });
  console.log('  [企业生态] ' + JSON.stringify(eco.snippet));
  check('企业生态「企业实时动态」卡含升级行', ecoClicked && eco.hasFeedCard && eco.hasLine, eco.snippet || '未找到该行');
  await shot(page, '03-feed-18h');

  // ---------- 文案巡检：把三处新界面可见文案存盘并扫禁词 ----------
  const copy = await page.evaluate(() => document.body.innerText || '');
  const banned = /三层架构|GOAP|Utility AI|决策引擎|规则引擎|状态机|LLM|内部模型|模型口径|效用|系数|阈值|Agent|Tier\s*[ABC]|模拟引擎|派单分数|技能分|疲劳值|目标名|工作台皮肤|指挥中心|独立工作台|人员\/预算\/项目\/审批\/指标/;
  const bannedHits = (copy.match(new RegExp(banned.source, 'g')) || []).slice(0, 10);
  check('新界面文案无架构术语/功能清单式副标题', bannedHits.length === 0, bannedHits.length ? ('命中：' + bannedHits.join('、')) : '门店详情、总部动态、企业生态三处已读，无命中');
  fs.writeFileSync('/tmp/v20-final-copy.txt', copy);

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
console.log('[FINAL2] ' + passed + '/' + results.length + ' 通过');
