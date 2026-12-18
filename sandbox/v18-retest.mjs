/* v1.8 复测探针（测试组）：场景三按钮单次效果 + 轻版三按钮单次效果。
 * 跑拼好的 twin-repo/twin.html（8898）。只做验证，不改游戏代码；
 * 所有操作走真实 UI 点击，数值用游戏自带全局量核对。 */
import { chromium } from 'playwright';

const SHOTS = '/home/hatch/workspace/v18-shots';
const URL = 'http://127.0.0.1:8898/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const pageErrors = [];
const consoleErrors = [];
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
let shotN = 40;
function rec(name, ok, detail = '') {
  results.push({ name, ok, detail: String(detail).slice(0, 600) });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + String(detail).slice(0, 300) : ''));
}
async function shot(page, tag) {
  shotN++;
  const p = `${SHOTS}/${String(shotN).padStart(2, '0')}-${tag}-retest.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(e => console.log('截图失败 ' + tag + ': ' + e.message));
  return p;
}
async function clickBtn(page, text, scope = '#sheetBody') {
  return await page.evaluate(({ text, scope }) => {
    const root = document.querySelector(scope) || document;
    const b = [...root.querySelectorAll('button')].find(x => x.offsetParent !== null && x.textContent.trim().includes(text));
    if (!b) return 'not-found';
    if (b.disabled) return 'disabled';
    b.click();
    return 'clicked';
  }, { text, scope });
}
async function dismissImm(page) {
  for (let i = 0; i < 4; i++) {
    const r = await page.evaluate(() => {
      const host = document.querySelector('#immHost');
      if (!host || !host.innerText.trim()) return 'none';
      const btns = [...host.querySelectorAll('button')].filter(b => b.offsetParent !== null);
      const pick = btns.find(b => b.textContent.trim() === '知道了')
        || btns.find(b => b.textContent.includes('先晾着'))
        || btns.find(b => b.textContent.trim() === '稍后再说')
        || btns.find(b => /关闭|离开/.test(b.textContent));
      if (pick) { pick.click(); return 'clicked:' + pick.textContent.trim().slice(0, 12); }
      return 'open:' + host.innerText.slice(0, 80).replace(/\s+/g, ' ');
    });
    if (r === 'none') return 'closed';
    if (r.startsWith('clicked')) { await sleep(1000); continue; }
    return r;
  }
  return 'still-open';
}
// 读某店核对快照：店长记录（satisfaction/mood/stress）、健康分、本月训话计数、同名整改任务数
async function snap(page, storeId) {
  return await page.evaluate((sid) => {
    const out = { globals: {}, err: '' };
    try {
      out.globals.hasStoreFn = typeof _immStoreById === 'function';
      out.globals.hasMgrFn = typeof _immMgrRecord === 'function';
      out.globals.hasStateFn = typeof immState === 'function';
      const s = _immStoreById(sid);
      const rec = _immMgrRecord(sid);
      const st = immState();
      let tasks = [];
      try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && Array.isArray(GAME.state.cross.task)) tasks = GAME.state.cross.task; } catch (e) {}
      if (!tasks.length) { try { if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) tasks = XTASK; } catch (e) {} }
      const taskName = '进店视察整改：' + (s ? s.name : '');
      out.storeName = s ? s.name : null;
      out.health = s ? s.health : null;
      out.sat = rec ? rec.satisfaction : null;
      out.mood = rec ? rec.mood : null;
      out.stress = rec ? rec.stress : null;
      out.scoldCount = (st.scoldLog && st.scoldLog[sid]) ? st.scoldLog[sid].count : 0;
      out.praiseDay = (st.praiseLog && st.praiseLog[sid]) ? st.praiseLog[sid].day : null;
      out.rectifyTasks = tasks.filter(t => t && t.name === taskName).length;
      out.taskName = taskName;
    } catch (e) { out.err = String(e && e.message || e).slice(0, 200); }
    return out;
  }, storeId);
}
async function sceneMsg(page) {
  return await page.evaluate(() => {
    const host = document.querySelector('#immSceneHost');
    if (!host) return '';
    const msg = host.querySelector('[data-imm-scene-msg]');
    return msg ? msg.textContent.trim() : '';
  });
}
async function openStoreDetail(page, storeId) {
  // 先试地图标记（上轮同款入口），不行再走 twinOpenStoreDetail（界面同款入口）
  const markerClicked = await page.evaluate(() => {
    const mk = [...document.querySelectorAll('.maplibregl-marker, [class*=marker]')].find(e => e.offsetParent !== null);
    if (!mk) return false;
    mk.click();
    return true;
  });
  await sleep(2000);
  let open = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.includes('店长汇报'));
  if (!open) {
    await page.evaluate((id) => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(id); }, storeId);
    await sleep(2000);
    open = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.includes('店长汇报'));
  }
  return { markerClicked, open };
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) return;
  consoleErrors.push(m.text().slice(0, 200));
});
page.on('dialog', d => d.dismiss().catch(() => {}));

try {
  console.log('[retest] 加载 ' + URL);
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  const ver = await page.evaluate(() => ({ v: window.TWIN_GAME_VERSION, day: (typeof SIM !== 'undefined' ? SIM.day : null) }));
  console.log('[retest] 版本/天：', JSON.stringify(ver));
  rec('版本 TWIN_GAME_VERSION=v1.8', ver.v === 'v1.8', '实际 ' + ver.v);
  await page.evaluate(() => { try { if (typeof SIM !== 'undefined') SIM.speed = 0; } catch (e) {} try { speed = 0; } catch (e) {} });
  console.log('[retest] 弹层处理：', await dismissImm(page));

  // ================= 场景：1 号店 =================
  console.log('[retest] 场景：1 号店');
  const d1 = await openStoreDetail(page, 1);
  console.log('[retest] 详情打开：', JSON.stringify(d1));
  rec('1号店单店详情打开，见店长汇报区', d1.open, '标记点击=' + d1.markerClicked);
  await shot(page, 'store-detail');
  const s1 = await snap(page, 1);
  console.log('[retest] 1号店基线：', JSON.stringify(s1));
  rec('可读到1号店核对量（店长记录/健康/任务）', !s1.err && s1.storeName && s1.sat != null, JSON.stringify(s1).slice(0, 300));

  const sceneClicked = await clickBtn(page, '推门进店');
  await sleep(2000);
  const sceneOpen = await page.evaluate(() => {
    const host = document.querySelector('#immSceneHost');
    return !!(host && host.innerText.trim() && host.innerText.includes('推门进店'));
  });
  rec('点「推门进店」场景弹层打开', sceneClicked === 'clicked' && sceneOpen, '点击=' + sceneClicked);
  await shot(page, 'scene-hall');

  // 场景·训话
  const preScold = await snap(page, 1);
  const cScold = await clickBtn(page, '训话', '#immSceneHost');
  await sleep(1200);
  const postScold = await snap(page, 1);
  const msgScold = await sceneMsg(page);
  console.log('[retest] 场景训话前后：', JSON.stringify({ pre: preScold, post: postScold, click: cScold, msg: msgScold }));
  rec('场景·训话一次：满意度-4', postScold.sat === preScold.sat - 4, `${preScold.sat} → ${postScold.sat}`);
  rec('场景·训话一次：压力+6', postScold.stress === preScold.stress + 6, `${preScold.stress} → ${postScold.stress}`);
  rec('场景·训话一次：本月训话计数+1', postScold.scoldCount === preScold.scoldCount + 1, `${preScold.scoldCount} → ${postScold.scoldCount}`);
  rec('场景·训话后显示成功文案', msgScold === '店长点头记下了，说这就去盯着改。', msgScold);
  await shot(page, 'scene-scold');

  // 场景·下令整改
  const preRect = await snap(page, 1);
  const cRect = await clickBtn(page, '下令整改', '#immSceneHost');
  await sleep(1200);
  const postRect = await snap(page, 1);
  const msgRect = await sceneMsg(page);
  console.log('[retest] 场景整改前后：', JSON.stringify({ pre: preRect, post: postRect, click: cRect, msg: msgRect }));
  rec('场景·下令整改一次：同名整改任务恰好+1个', postRect.rectifyTasks === preRect.rectifyTasks + 1, `${preRect.rectifyTasks} → ${postRect.rectifyTasks}`);
  rec('场景·下令整改一次：健康-1', postRect.health === preRect.health - 1, `${preRect.health} → ${postRect.health}`);
  rec('场景·下令整改后显示成功文案', msgRect === '整改的话已经传下去了，三天后回来验收。', msgRect);
  await shot(page, 'scene-rectify');

  // 场景·表扬
  const prePraise = await snap(page, 1);
  const cPraise = await clickBtn(page, '表扬店长', '#immSceneHost');
  await sleep(1200);
  const postPraise = await snap(page, 1);
  const msgPraise = await sceneMsg(page);
  console.log('[retest] 场景表扬前后：', JSON.stringify({ pre: prePraise, post: postPraise, click: cPraise, msg: msgPraise }));
  rec('场景·表扬一次：满意度+5', postPraise.sat === prePraise.sat + 5, `${prePraise.sat} → ${postPraise.sat}`);
  rec('场景·表扬一次：心情+5', postPraise.mood === prePraise.mood + 5, `${prePraise.mood} → ${postPraise.mood}`);
  rec('场景·表扬一次：健康+1', postPraise.health === prePraise.health + 1, `${prePraise.health} → ${postPraise.health}`);
  rec('场景·表扬后显示成功文案', msgPraise === '店长笑呵呵地应下了，说一定好好干。', msgPraise);
  await shot(page, 'scene-praise');

  // 关场景，确认背后详情页还在
  await page.evaluate(() => { const x = document.querySelector('[data-imm-scene-close]'); if (x) x.click(); });
  await sleep(800);
  const detailStill = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.includes('店长汇报'));
  rec('关场景后背后单店详情仍在', detailStill);

  // ================= 轻版：2 号店（不进场景） =================
  console.log('[retest] 轻版：2 号店');
  await page.evaluate(() => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(2); });
  await sleep(2000);
  const d2 = await page.evaluate(() => (document.querySelector('#sheetBody') || {}).innerText.includes('店长汇报'));
  rec('2号店单店详情打开，见店长汇报区', d2);
  await shot(page, 'store-detail-2');
  const s2 = await snap(page, 2);
  console.log('[retest] 2号店基线：', JSON.stringify(s2));

  const preL1 = await snap(page, 2);
  const cL1 = await clickBtn(page, '训话', '#sheetBody');
  await sleep(1200);
  const postL1 = await snap(page, 2);
  console.log('[retest] 轻版训话前后：', JSON.stringify({ pre: preL1, post: postL1, click: cL1 }));
  rec('轻版·训话一次：满意度-4', postL1.sat === preL1.sat - 4, `${preL1.sat} → ${postL1.sat}`);
  rec('轻版·训话一次：压力+6', postL1.stress === preL1.stress + 6, `${preL1.stress} → ${postL1.stress}`);
  rec('轻版·训话一次：本月训话计数+1', postL1.scoldCount === preL1.scoldCount + 1, `${preL1.scoldCount} → ${postL1.scoldCount}`);
  await shot(page, 'light-scold');

  const preL2 = await snap(page, 2);
  const cL2 = await clickBtn(page, '下令整改', '#sheetBody');
  await sleep(1200);
  const postL2 = await snap(page, 2);
  console.log('[retest] 轻版整改前后：', JSON.stringify({ pre: preL2, post: postL2, click: cL2 }));
  rec('轻版·下令整改一次：同名整改任务恰好+1个', postL2.rectifyTasks === preL2.rectifyTasks + 1, `${preL2.rectifyTasks} → ${postL2.rectifyTasks}`);
  rec('轻版·下令整改一次：健康-1', postL2.health === preL2.health - 1, `${preL2.health} → ${postL2.health}`);
  await shot(page, 'light-rectify');

  const preL3 = await snap(page, 2);
  const cL3 = await clickBtn(page, '表扬店长', '#sheetBody');
  await sleep(1200);
  const postL3 = await snap(page, 2);
  console.log('[retest] 轻版表扬前后：', JSON.stringify({ pre: preL3, post: postL3, click: cL3 }));
  rec('轻版·表扬一次：满意度+5', postL3.sat === preL3.sat + 5, `${preL3.sat} → ${postL3.sat}`);
  rec('轻版·表扬一次：心情+5', postL3.mood === preL3.mood + 5, `${preL3.mood} → ${postL3.mood}`);
  rec('轻版·表扬一次：健康+1', postL3.health === preL3.health + 1, `${preL3.health} → ${postL3.health}`);
  await shot(page, 'light-praise');
} catch (e) {
  console.log('[retest] 异常：', String(e && e.stack || e).slice(0, 800));
  results.push({ name: '探针异常', ok: false, detail: String(e && e.message || e).slice(0, 300) });
} finally {
  await browser.close().catch(() => {});
}
const passed = results.filter(r => r.ok).length;
console.log(`\n[retest] 合计 ${passed}/${results.length} 通过`);
console.log('[retest] pageerror(' + pageErrors.length + '):', JSON.stringify(pageErrors.slice(0, 10)));
console.log('[retest] console-error(' + consoleErrors.length + '):', JSON.stringify(consoleErrors.slice(0, 10)));
import fs from 'node:fs';
fs.writeFileSync('/home/hatch/workspace/v18-shots/v18-retest-results.json', JSON.stringify({ results, pageErrors, consoleErrors }, null, 2));
console.log('[retest] 结果已写 /home/hatch/workspace/v18-shots/v18-retest-results.json');
