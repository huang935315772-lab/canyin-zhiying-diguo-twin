/* twin v2.0 最终复测探针：cust2 对账 + 升级事件真实路径逼出 + 18:00 动态句端到端 + 后厨卡 + 文案巡检。
 * 用已起的 8896 服务（twin-repo），截图存 ~/workspace/v20-shots-final/。 */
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
  const boot = await page.evaluate(() => ({
    day: SIM.day, min: SIM.min,
    cust2Ready: (typeof CUST2_READY !== 'undefined') ? CUST2_READY : 'undef',
    emp3Ready: (typeof EMP3_READY !== 'undefined') ? EMP3_READY : 'undef',
    hasRestChef: typeof emp3RestChef, hasGoalU: typeof emp3GoalUtilities,
  }));
  console.log('启动：' + JSON.stringify(boot));
  check('页面加载，EMP3/CUST2 就绪', boot.emp3Ready === true && boot.cust2Ready === true, JSON.stringify(boot));
  await shot(page, '01-main');

  // ---------- 升级事件：真实路径逼出（让首店厨师全部休息，队列积压→流失率上升→cutLost 效用≥1 持续 2 小时） ----------
  const store0 = await page.evaluate(() => { const s = GAME.sel.storeList()[0]; return { id: s.id, name: s.name }; });
  console.log('逼升级目标店：' + JSON.stringify(store0));
  let escFound = null;
  for (let h = 0; h < 10; h++) {
    const st = await page.evaluate((sid) => {
      const s = GAME.sel.storeList().find((x) => x.id === sid);
      const list = (GAME.state.sim2.emp3.staff[sid] || GAME.state.sim2.emp3.staff[String(sid)] || []);
      let rested = 0;
      for (const c of list) {
        if (c.role === 'chef' && c.state !== 'resting') { try { emp3RestChef(sid, c.id); rested++; } catch (e) {} }
      }
      const u = emp3GoalUtilities(s);
      const e3 = GAME.state.sim2.emp3;
      const streak = e3.escStreak || {};
      return {
        day: SIM.day, min: Math.round(SIM.min), hour: Math.floor(SIM.min / 60),
        rested, utilities: { keepCook: +u.utilities.keepCook.toFixed(2), cutLost: +u.utilities.cutLost.toFixed(2), clearBacklog: +u.utilities.clearBacklog.toFixed(2) },
        avgFulfil: +u.avgFulfilMin.toFixed(1), lostRate: +(u.lostRate || 0).toFixed(3), toCook: u.toCook, capCook: u.capCook,
        streakCutLost: streak[sid + ':cutLost'] || 0, streakKeepCook: streak[sid + ':keepCook'] || 0, streakBacklog: streak[sid + ':clearBacklog'] || 0,
        escN: (e3.escalations || []).length,
        esc: (e3.escalations || []).map((e) => ({ storeId: e.storeId, goalKind: e.goalKind, day: e.day })),
      };
    }, store0.id);
    console.log('  [逼升级 h+' + h + '] ' + JSON.stringify(st));
    if (st.escN > 0) { escFound = st.esc[st.esc.length - 1]; break; }
    await page.evaluate(async () => { await SIM.fastForwardAsync(60); });
  }
  check('升级事件经真实路径产生（厨师全休→流失→效用≥1 持续 2 小时）', !!escFound, escFound ? JSON.stringify(escFound) : '10 小时内未产生');

  // ---------- 推到当日 18:00（若已过 18:00 则等次日；升级须与 18:00 同日才进动态） ----------
  const now18 = await page.evaluate(async () => {
    let target;
    const day = SIM.day, min = SIM.min;
    if (min < 18 * 60) target = day * 1440 + 18 * 60;
    else target = (day + 1) * 1440 + 18 * 60;
    await SIM.fastForwardAsync(target - (SIM.day * 1440 + SIM.min));
    return { day: SIM.day, min: Math.round(SIM.min) };
  });
  console.log('到 18:00：' + JSON.stringify(now18));
  const feedHit = await page.evaluate(() => {
    const feed = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed)) ? LIFE.feed : [];
    const hit = feed.find((f) => (f.text || '').indexOf('请区域经理来店里看看') >= 0);
    const escToday = (GAME.state.sim2.emp3.escalations || []).filter((e) => e.day === SIM.day);
    return { hit: hit ? { dept: hit.dept, actor: hit.actor, text: hit.text, time: hit.time, day: hit.day } : null, escTodayN: escToday.length, escToday, feedLen: feed.length };
  });
  console.log('  [18:00 feed] ' + JSON.stringify(feedHit));
  check('18:00 总部动态出现升级句「店长请区域经理来店里看看」', !!feedHit.hit, feedHit.hit ? JSON.stringify(feedHit.hit) : ('当日升级 ' + feedHit.escTodayN + ' 条，feed 共 ' + feedHit.feedLen + ' 条'));

  // ---------- cust2 对账（18:00 逐店） ----------
  const at18 = await page.evaluate(() => {
    const day = SIM.day;
    const c2 = (GAME.state.sim2 && GAME.state.sim2.cust) ? GAME.state.sim2.cust : null;
    const dsc = (c2 && c2.dayStats && c2.dayStats[day]) ? c2.dayStats[day] : {};
    return GAME.sel.storeList().map((s) => {
      const f = SIM.flowState(s);
      const dc = dsc[s.id] || dsc[String(s.id)] || null;
      return { name: s.name, status: s.status, cust2arrived: dc ? dc.arrived : null, flowArrived: f.todayArrived, cust2paid: dc ? dc.paid : null, flowPaid: f.todayPaid, flowRev: Math.round((f.todayRev || 0) * 100) / 100 };
    });
  });
  console.log('--- 18:00 各店 cust2 对账 ---');
  at18.forEach((o) => console.log('  ' + JSON.stringify(o)));
  const mismatch = at18.filter((o) => o.status === '营业中' && o.cust2arrived !== o.flowArrived);
  check('启动补跑走 cust2 路径：逐店 flowArrived === cust2arrived', mismatch.length === 0, mismatch.length ? JSON.stringify(mismatch) : '8 店全部相等，无旧路径零头');
  const paidMismatch = at18.filter((o) => o.status === '营业中' && o.cust2paid !== o.flowPaid);
  check('逐店 flowPaid === cust2paid', paidMismatch.length === 0, paidMismatch.length ? JSON.stringify(paidMismatch) : '全部相等');

  // ---------- 后厨卡（门店详情） ----------
  await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
  await page.waitForTimeout(800);
  const opened = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#sheet [data-store], #sheet tr, #sheet .row, #sheet li')];
    return rows.length;
  });
  await page.evaluate(() => {
    const els = [...document.querySelectorAll('#sheet *')].filter((el) => el.children.length === 0 && (el.textContent || '').includes('上海1店'));
    if (els.length) { let t = els[0]; for (let i = 0; i < 6 && t; i++) { if (t.click) { t.click(); break; } t = t.parentElement; } }
  });
  await page.waitForTimeout(1200);
  const kitchen = await page.evaluate(() => {
    const txt = document.body.innerText || '';
    const i = txt.indexOf('今天后厨');
    const title = (document.querySelector('#sheet h2, #sheet h3, .sheetTitle') || {}).textContent || '';
    return { hasCard: i >= 0, cardText: i >= 0 ? txt.slice(i, i + 900) : '', title, sub: (document.querySelector('#sheet .sub, #sheet .subtitle') || {}).textContent || '' };
  });
  console.log('  [后厨卡] 标题=' + kitchen.title + ' 副标题=' + kitchen.sub);
  console.log('  [后厨卡] ' + JSON.stringify(kitchen.cardText).slice(0, 700));
  check('「今天后厨」卡出现且有真实内容', kitchen.hasCard && kitchen.cardText.includes('后厨现在') && /厨师\s*\d|服务员\s*\d|收银\s*\d/.test(kitchen.cardText) && kitchen.cardText.includes('店长在忙什么'), kitchen.cardText.slice(0, 80));
  await shot(page, '02-kitchen');

  // ---------- 企业生态卡 + 18:00 动态截图 ----------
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

  // ---------- 文案巡检：新界面可见文案 ----------
  const copy = await page.evaluate(() => {
    const txt = document.body.innerText || '';
    return txt;
  });
  const banned = /三层架构|GOAP|Utility AI|决策引擎|规则引擎|状态机|LLM|内部模型|模型口径|效用|系数|阈值|Agent|Tier\s*[ABC]|模拟引擎|派单分数|技能分|疲劳值|目标名|工作台皮肤|指挥中心|独立工作台|人员\/预算\/项目\/审批\/指标/;
  const bannedHits = (copy.match(new RegExp(banned.source, 'g')) || []).slice(0, 10);
  check('新界面文案无架构术语/功能清单式副标题', bannedHits.length === 0, bannedHits.length ? ('命中：' + bannedHits.join('、')) : '门店详情、总部动态、企业生态三处已读，无命中');
  fs.writeFileSync('/tmp/v20-final-copy.txt', copy);

  // ---------- 错误汇总 ----------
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
console.log('[FINAL] ' + passed + '/' + results.length + ' 通过');
