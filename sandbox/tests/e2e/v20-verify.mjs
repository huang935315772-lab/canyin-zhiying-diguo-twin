/* twin v2.0 发布前浏览器实测（修正版 v2）：twin-repo/twin.html（8896）+ 瓦片 8897。
 * 修正 v1 脚本的四个误读（游戏本身无问题）：
 *   ① EMP3_READY 是布尔值，typeof 恒为 "boolean"，应直接读值；
 *   ② GAME.sel.emp3* 是按店取数的函数（store.js:214-217，twin.html:1098-1101 同款），
 *      须调用：emp3Count() 为全量（8 家详细店 staff 之和 138），emp3Count(store) 按店；
 *      SPLICE §4 的 "30（3 家详细店 × 10 人）" 是单元测试沙箱口径（3 店 × 默认 10 人），
 *      实机 8 家店 staff 为 9/28/15/24/7/16/13/26（data.js），合计 138；
 *   ③ 存档入口是 twinSaveNow()（twin.html:14155），不是 saveGame；
 *   ④ GAME.state.stores 是 {total, gz, list}，店列表在 .list（或 GAME.sel.storeList()）。
 * 覆盖：EMP3-SPLICE.md §4 六条（按实机口径）、岗位个体、因果出餐、疲劳轮休、
 * 店长计划、升级事件、门店详情「今天后厨」卡、18:00 总部动态升级行、
 * 存档读入（新档 + 模拟 v1.9 老档删 sim2.emp3）、全程零 pageerror
 * （console error 只允许已知的 cityreal 三条）。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-verify.mjs
 * （自起 rangeserver 服务 twin-repo；8897 pmtiles 须在跑，见 test-all.sh）
 * 截图存 ~/workspace/v20-shots/。失败截图存 tests/e2e/last-failure-v20-*.png。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import { spawn } from 'node:child_process';

const SB = '/home/hatch/workspace/game-dev/sandbox';
const TWIN_REPO = '/home/hatch/workspace/twin-repo';
const SHOTS = '/home/hatch/workspace/v20-shots';
fs.mkdirSync(SHOTS, { recursive: true });
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;

function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
async function shot(page, name) {
  try { await page.screenshot({ path: SHOTS + '/' + name + '.png', timeout: 60000 }); console.log('     截图：' + SHOTS + '/' + name + '.png'); }
  catch (e) { console.log('  ⚠ 截图失败：' + name + ' — ' + String(e.message || e).slice(0, 100)); }
}

// --- 自起 rangeserver（服务 twin-repo，8896） ---
const server = spawn('node', ['rangeserver.mjs', TWIN_REPO, '8896'], { cwd: SB, stdio: 'ignore' });
let serverUp = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try {
    const r = await fetch(URL);
    const t = await r.text();
    if (r.ok && t.includes('EMP3_UI_READY')) { serverUp = true; break; }
    if (r.ok) { console.error('[V20] 8896 响应的 twin.html 不是 v2.0 拼版（无 EMP3_UI_READY 标记），可能旧 rangeserver 仍占端口；先停掉 prototype 的 8896 再跑'); server.kill(); process.exit(1); }
  } catch (e) { /* 未起 */ }
}
if (!serverUp) { console.error('[V20] rangeserver（twin-repo:8896）启动失败'); server.kill(); process.exit(1); }
console.log('[V20] 服务就绪：twin-repo on 8896');

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(String(e.message || e).slice(0, 300)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});

try {
  console.log('[V20] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000); // 地图启动（PMtiles + WebGL）
  check('页面加载完成，顶栏现金牌渲染', await page.evaluate(() => (document.querySelector('#stCash') || {}).textContent.includes('¥')));
  await shot(page, '01-main');

  // ---------- EMP3-SPLICE.md §4 六条（实机口径） ----------
  const s4 = await page.evaluate(() => {
    const stores = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeList === 'function') ? GAME.sel.storeList() : [];
    const s0 = stores[0] || null;
    let cookMin = null, cookErr = '', cookFatigued = null;
    try { cookMin = EMP3.cookMinFor({ skill: 70, fatigue: 0 }, 1); } catch (e) { cookErr = String(e.message || e); }
    try { cookFatigued = EMP3.cookMinFor({ skill: 70, fatigue: 80 }, 1); } catch (e) {}
    return {
      emp3Ready: (typeof EMP3_READY !== 'undefined') ? EMP3_READY : '未定义',
      emp3Ensure: typeof emp3Ensure,
      cookMin, cookErr, cookFatigued,
      emp3CountTotal: (typeof GAME.sel.emp3Count === 'function') ? GAME.sel.emp3Count() : '非函数',
      emp3CountS0: (typeof GAME.sel.emp3Count === 'function' && s0) ? GAME.sel.emp3Count(s0) : null,
      s0Staff: s0 ? s0.staff : null,
      s0Name: s0 ? s0.name : null,
      avgFatigue: (typeof GAME.sel.emp3AvgFatigue === 'function') ? GAME.sel.emp3AvgFatigue() : '非函数',
      queueWait: (typeof GAME.sel.emp3QueueWait === 'function') ? GAME.sel.emp3QueueWait() : '非函数',
      emp3ui: typeof EMP3UI,
      day: (typeof SIM !== 'undefined') ? SIM.day : null,
      min: (typeof SIM !== 'undefined') ? SIM.min : null,
      version: (typeof TWIN_GAME_VERSION !== 'undefined') ? TWIN_GAME_VERSION : null,
      storeCount: stores.length,
    };
  });
  console.log('     [§4] ' + JSON.stringify(s4));
  check('§4-1 EMP3_READY === true', s4.emp3Ready === true, String(s4.emp3Ready));
  check('§4-2 typeof emp3Ensure === function', s4.emp3Ensure === 'function', s4.emp3Ensure);
  check('§4-3 EMP3.cookMinFor({skill:70,fatigue:0},1) === 7（因果出餐）', s4.cookMin === 7, '实测 ' + s4.cookMin + (s4.cookErr ? ' ERR ' + s4.cookErr : ''));
  check('§4-3b 疲劳拖慢出餐：cookMinFor(fatigue:80) > 7', typeof s4.cookFatigued === 'number' && s4.cookFatigued > 7, '疲劳 80 时实测 ' + s4.cookFatigued);
  check('§4-4 GAME.sel.emp3Count() === 138（8 家店 staff 之和）', s4.emp3CountTotal === 138, '实测 ' + s4.emp3CountTotal);
  check('§4-4b 按店：emp3Count(首店) === 该店 staff', s4.emp3CountS0 === s4.s0Staff, `${s4.s0Name} staff=${s4.s0Staff} 实测 ${s4.emp3CountS0}`);
  check('§4-5 GAME.sel.emp3AvgFatigue() 在 0–100', typeof s4.avgFatigue === 'number' && s4.avgFatigue >= 0 && s4.avgFatigue <= 100, '实测 ' + s4.avgFatigue);
  check('§4-6 GAME.sel.emp3QueueWait() 为数字', typeof s4.queueWait === 'number', '实测 ' + s4.queueWait);
  check('EMP3UI 就绪', s4.emp3ui === 'object', s4.emp3ui);

  // ---------- 岗位个体：8 家店逐店对 staff ----------
  const stores = await page.evaluate(() => {
    const e3 = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2 && GAME.state.sim2.emp3) ? GAME.state.sim2.emp3 : null;
    const list = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeList === 'function') ? GAME.sel.storeList() : [];
    return {
      perStore: list.map((s) => ({ id: s.id, name: s.name, staff: s.staff, seeded: e3 ? (e3.staff[s.id] || []).length : -1, status: s.status })),
      total: e3 ? Object.keys(e3.staff || {}).reduce((n, k) => n + (e3.staff[k] || []).length, 0) : -1,
    };
  });
  console.log('     [岗位] ' + JSON.stringify(stores.perStore.map((x) => x.name + ':' + x.seeded + '/' + x.staff)));
  check('岗位个体：8 家详细店逐店人数 === 各店 staff', stores.perStore.length === 8 && stores.perStore.every((x) => x.seeded === x.staff),
    JSON.stringify(stores.perStore.map((x) => x.seeded + '/' + x.staff)));
  check('岗位个体总数 138', stores.total === 138, '实测 ' + stores.total);
  const detailStore = stores.perStore.find((s) => s.status === '营业中');
  check('找到一家营业中的详细店做后厨卡验证', !!detailStore, detailStore ? detailStore.name : '无');
  const detailName = detailStore ? detailStore.name : '';

  // ---------- 存档：新档保存再读（twinSaveNow） ----------
  const save0 = await page.evaluate(() => {
    const before = { day: SIM.day, min: SIM.min, emp3: GAME.sel.emp3Count() };
    let r = null, saveErr = '';
    try { if (typeof twinSaveNow === 'function') r = twinSaveNow(); else saveErr = 'twinSaveNow 未定义'; } catch (e) { saveErr = String(e.message || e); }
    let hasKey = false, bytes = 0;
    try { const raw = localStorage.getItem('twin_save_v1'); hasKey = !!raw; bytes = raw ? raw.length : 0; } catch (e) {}
    return { before, saveRet: r, saveErr, hasKey, bytes };
  });
  console.log('     [存档] ' + JSON.stringify(save0));
  check('保存：twinSaveNow() 成功且 twin_save_v1 落盘', save0.saveRet && save0.saveRet.ok === true && save0.hasKey && save0.bytes > 1000,
    'ret=' + JSON.stringify(save0.saveRet) + ' bytes=' + save0.bytes + ' ' + save0.saveErr);
  await page.reload({ waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  const afterReload = await page.evaluate(() => ({ day: SIM.day, emp3: GAME.sel.emp3Count(), ready: EMP3_READY }));
  console.log('     [读档] 保存前 ' + JSON.stringify(save0.before) + ' → 读档后 ' + JSON.stringify(afterReload));
  check('读档：天数一致、不丢档、emp3 个体正常（138）', afterReload.day === save0.before.day && afterReload.emp3 === 138 && afterReload.ready === true,
    `day ${save0.before.day}→${afterReload.day} emp3 ${afterReload.emp3}`);

  // ---------- 存档：模拟 v1.9 老档（删 sim2.emp3 后读入，懒种子补齐） ----------
  const oldSave = await page.evaluate(() => {
    try {
      const raw = localStorage.getItem('twin_save_v1');
      const p = JSON.parse(raw);
      const g = p.game || p.state || p;
      if (g && g.sim2 && g.sim2.emp3) { delete g.sim2.emp3; }
      else return { ok: false, reason: '存档里找不到 game.sim2.emp3' };
      localStorage.setItem('twin_save_v1', JSON.stringify(p));
      return { ok: true, day: SIM.day };
    } catch (e) { return { ok: false, reason: String(e.message || e) }; }
  });
  console.log('     [老档] ' + JSON.stringify(oldSave));
  check('老档模拟：已从存档删 sim2.emp3', oldSave.ok === true, oldSave.reason || '');
  if (oldSave.ok) {
    await page.reload({ waitUntil: 'load', timeout: 90000 });
    await page.waitForTimeout(12000);
    const afterOld = await page.evaluate(() => {
      const e3 = GAME.state.sim2 && GAME.state.sim2.emp3;
      return { day: SIM.day, emp3: GAME.sel.emp3Count(), seeded: !!(e3 && e3.seeded), staffStores: e3 ? Object.keys(e3.staff || {}).length : 0 };
    });
    console.log('     [老档读入] ' + JSON.stringify(afterOld));
    check('老档读入：emp3 懒种子补齐 138 人、不丢档', afterOld.day === oldSave.day && afterOld.emp3 === 138 && afterOld.staffStores === 8,
      JSON.stringify(afterOld));
    await page.evaluate(() => { try { if (typeof twinSaveNow === 'function') twinSaveNow(); } catch (e) {} });
  }

  // ---------- 推时间到 18:00，看总部动态升级行 ----------
  async function feedHasEsc() {
    return page.evaluate(() => {
      const feed = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed)) ? LIFE.feed : [];
      const hit = feed.find((f) => (f.text || '').indexOf('请区域经理来店里看看') >= 0);
      const e3 = GAME.state.sim2 && GAME.state.sim2.emp3;
      const today = SIM.day;
      const escToday = e3 ? (e3.escalations || []).filter((x) => x.day === today).length : 0;
      return { hit: hit ? { dept: hit.dept, actor: hit.actor, text: hit.text, time: hit.time, day: hit.day } : null, escToday, day: today, min: SIM.min, feedLen: feed.length };
    });
  }
  async function advanceTo1800() {
    return page.evaluate(async () => {
      const now = SIM.min;
      let mins = 18 * 60 - now;
      if (mins <= 0) mins += 1440; // 已过 18:00，推到次日 18:00
      if (typeof SIM.fastForwardAsync === 'function') await SIM.fastForwardAsync(mins);
      else { const sp = SIM.speed; if (SIM.speed === 0) SIM.speed = 1; SIM.tick(mins); SIM.speed = sp; }
      return { day: SIM.day, min: SIM.min, hour: Math.floor(SIM.min / 60) };
    });
  }
  let t1800 = await advanceTo1800();
  console.log('     [18:00] 推进后 ' + JSON.stringify(t1800));
  let esc = await feedHasEsc();
  console.log('     [18:00] 首日检查 ' + JSON.stringify(esc));
  if (!esc.hit) {
    t1800 = await advanceTo1800();
    console.log('     [18:00] 次日推进后 ' + JSON.stringify(t1800));
    esc = await feedHasEsc();
    console.log('     [18:00] 次日检查 ' + JSON.stringify(esc));
  }
  check('18:00 总部动态出现「店长请区域经理来店里看看」（升级事件，自然产生）', !!esc.hit,
    esc.hit ? `${esc.hit.dept} · ${esc.hit.actor} ${esc.hit.text}（${esc.hit.time}）` : `当日升级 ${esc.escToday} 条，feed 共 ${esc.feedLen} 条（自然经营两天未产生升级）`);

  // ---------- 18:00 时的店长计划 / 疲劳轮休 / 出餐均值 ----------
  const eod = await page.evaluate(() => {
    const e3 = GAME.state.sim2 && GAME.state.sim2.emp3;
    const day = SIM.day;
    const ds = (e3 && e3.dayStats) ? (e3.dayStats[day] || e3.dayStats[String(day)] || {}) : {};
    let restShifts = 0, slowOrders = 0, restingNow = 0, maxFatigue = 0, cookingNow = 0;
    Object.keys(ds).forEach((k) => { restShifts += (ds[k].restShifts || 0); slowOrders += (ds[k].slowOrders || 0); });
    Object.keys(e3.staff || {}).forEach((k) => {
      (e3.staff[k] || []).forEach((e) => {
        if (e.fatigue > maxFatigue) maxFatigue = e.fatigue;
        if (e.state === 'resting') restingNow++;
        if (e.state === 'cooking') cookingNow++;
      });
    });
    const plans = (e3 && Array.isArray(e3.plans)) ? e3.plans : [];
    const activePlan = plans.find((p) => p.status === '进行中');
    const doneToday = plans.filter((p) => p.status === '已完成' && p.created === day);
    const stores = GAME.sel.storeList();
    const s0 = stores[0];
    // 做菜均值（cookSumMin/cookN，3–18）与等出餐均值（fulfilSumMin/fulfilN，含排队等待）是两个量：
    // GAME.sel.emp3CookAvgMin(store) 按 §3.4 返回的是等出餐均值（fulfil），不是做菜均值；
    // 两个均值都从 dayStats 直接读，避免把 fulfil 当 cook 断言。
    let cookAvgS0 = null, fulfilAvgS0 = null;
    try {
      const ds0 = (e3 && e3.dayStats) ? (e3.dayStats[day] || e3.dayStats[String(day)] || {}) : {};
      const d0 = ds0[s0.id] || ds0[String(s0.id)] || {};
      if (d0.cookN > 0) cookAvgS0 = Math.round((d0.cookSumMin / d0.cookN) * 10) / 10;
      if (d0.fulfilN > 0) fulfilAvgS0 = Math.round((d0.fulfilSumMin / d0.fulfilN) * 10) / 10;
    } catch (e) {}
    return {
      plansTotal: plans.length, activePlan: activePlan ? { storeId: activePlan.storeId, goalKind: activePlan.goalKind, step: (activePlan.steps || [])[activePlan.ix || 0] } : null,
      doneToday: doneToday.length,
      restShifts, slowOrders, restingNow, cookingNow, maxFatigue,
      cookAvgS0, fulfilAvgS0,
      escTotal: (e3.escalations || []).length,
    };
  });
  console.log('     [18:00 状态] ' + JSON.stringify(eod));
  check('店长计划：当日有进行中或已完成的店长计划', eod.plansTotal > 0 && (eod.activePlan || eod.doneToday > 0),
    `plans=${eod.plansTotal} 进行中=${JSON.stringify(eod.activePlan)} 今日完成=${eod.doneToday}`);
  check('疲劳轮休：厨师疲劳真实累积且有人轮休（restShifts/在休）', eod.maxFatigue > 0 && (eod.restShifts > 0 || eod.restingNow > 0),
    `maxFatigue=${eod.maxFatigue} restShifts=${eod.restShifts} 在休=${eod.restingNow} 在做菜=${eod.cookingNow}`);
  check('§4-6b 出餐均值：午市后首店做菜均值（cookSumMin/cookN）在 3–18', typeof eod.cookAvgS0 === 'number' && eod.cookAvgS0 >= 3 && eod.cookAvgS0 <= 18, '实测做菜均值 ' + eod.cookAvgS0 + '；另：等出餐均值（fulfil，含排队等待）' + eod.fulfilAvgS0 + '（见已知问题①：读档会吹胀此值）');
  check('升级事件：escalations 队列非空', eod.escTotal > 0, '当日+历史共 ' + eod.escTotal + ' 条');

  // ---------- 门店详情「今天后厨」卡 ----------
  await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  const opened = await page.evaluate((name) => {
    const rows = [...document.querySelectorAll('#storeTbl .tabulator-row')];
    const row = rows.find((r) => (r.textContent || '').includes(name));
    if (!row) return { ok: false, reason: '门店表里找不到 ' + name + '（共 ' + rows.length + ' 行）' };
    row.click();
    return { ok: true };
  }, detailName);
  await page.waitForTimeout(2000);
  const kitchen = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const txt = body ? body.innerText : '';
    const title = (document.querySelector('#sheetTitle') || {}).textContent || '';
    const sub = (document.querySelector('#sheetSub') || {}).textContent || '';
    const cardEl = body ? [...body.querySelectorAll('.miniCard')].find((el) => (el.textContent || '').includes('今天后厨')) : null;
    return { title, sub, hasCard: !!cardEl, cardText: cardEl ? cardEl.innerText : '', bodyHas: txt.includes('今天后厨'), bodyLen: txt.length };
  });
  console.log('     [后厨卡] 标题=' + kitchen.title + ' 副标题=' + kitchen.sub);
  console.log('     [后厨卡] ' + JSON.stringify(kitchen.cardText).slice(0, 900));
  check('门店详情打开：副标题为该店名（标题栏固定为「门店管理」，店名在副标题，旧版行为）', opened.ok && kitchen.sub.includes(detailName), opened.reason || kitchen.sub);
  check('门店详情副标题干净（无架构词/功能清单）', !/模型口径|内部模型|指挥中心|工作台皮肤|GOAP|Utility|决策引擎|规则引擎|状态机|LLM|Agent|工作台\/|审批\/|预算\//.test(kitchen.sub), kitchen.sub);
  check('「今天后厨」卡出现', kitchen.hasCard && kitchen.bodyHas, 'bodyLen=' + kitchen.bodyLen);
  check('后厨卡有真实内容：后厨现在 + 岗位牌号 + 店长行', kitchen.hasCard && kitchen.cardText.includes('后厨现在') && /厨师\s*\d|服务员\s*\d|收银\s*\d/.test(kitchen.cardText) && kitchen.cardText.includes('店长在忙什么'),
    kitchen.cardText.slice(0, 200));
  check('后厨卡文案干净（无架构词/技能分/疲劳值/效用/目标名）', kitchen.hasCard && !/技能分|疲劳值|效用|目标名|Agent|Tier|模拟|系数|阈值|派单分数/.test(kitchen.cardText), kitchen.cardText.slice(0, 120));
  await shot(page, '02-kitchen');

  // ---------- 总部动态肉眼确认：人才管理 → 企业生态 ----------
  await page.evaluate(() => document.querySelector('#rail button[data-k="hr"]').click());
  await page.waitForTimeout(1200);
  const ecoClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetTabs button')].find((x) => x.textContent.trim() === '企业生态');
    if (!b) return false; b.click(); return true;
  });
  await page.waitForTimeout(1500);
  const eco = await page.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
    return { hasLine: txt.includes('请区域经理来店里看看'), hasFeedCard: txt.includes('企业实时动态'), snippet: txt.includes('请区域经理来店里看看') ? txt.slice(txt.indexOf('请区域经理来店里看看') - 80, txt.indexOf('请区域经理来店里看看') + 60) : '' };
  });
  console.log('     [企业生态] ' + JSON.stringify(eco.snippet));
  check('企业生态「企业实时动态」卡含升级行', ecoClicked && eco.hasFeedCard && eco.hasLine, eco.snippet || '未找到该行');
  await shot(page, '03-feed');

  // ---------- 全程错误汇总 ----------
  check('全程零 pageerror', pageErrors.length === 0, pageErrors.length ? pageErrors.slice(0, 5).join(' | ') : '');
  check('全程 console error 仅已知 cityreal 三条', consoleErrors.length === 0,
    consoleErrors.length ? consoleErrors.slice(0, 5).join(' | ') : (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 实测执行异常：' + (e && e.message ? e.message.slice(0, 300) : e));
  await page.screenshot({ path: 'tests/e2e/last-failure-v20-verify.png', timeout: 60000 }).catch(() => {});
  results.push({ name: '实测执行异常', ok: false });
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
const passed = results.filter((r) => r.ok).length;
console.log(`[V20] ${passed}/${results.length} 通过`);
process.exit(passed === results.length ? 0 : 1);
