/* V24 首版冒烟：build-out/v24-index.html —— 桌面 twin / 手机原界面 / 模式切换 / Bridge / 存档。
 * 用法：cd ~/workspace/game-dev/sandbox && node v24-smoke.mjs
 * 脚本自起 rangeserver（8898，服务 build-out/）；map-assets 用 symlink、skyline.jpg 用复制（脚手架见文件头）。
 * 全程零 pageerror、零非白名单 console error 才算通过；失败截图存 tests/e2e/last-failure-v24-*.png。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const OUT = path.join(HERE, 'build-out');
const URL = 'http://127.0.0.1:8898/v24-index.html';
const SHOTS = path.resolve(HERE, '../ui-framework/desktop-shots');
const BENIGN_CONSOLE = /Cannot style non-existing layer "(winlights|mallglow|cars-glow|heat|activity|fest)"/;
// 白名单说明：cityreal 昼夜/客流循环每帧调 setPaintProperty，地图 style 加载完成前
// 图层尚未建好，maplibre 会报 Cannot style non-existing layer；循环有 try/catch，
// 地图照常渲染（game/twin 两边同款噪音，B 线已确认良性）。

const results = [];
const pageErrors = [];
const consoleErrors = [];
let benignConsole = 0;
function check(name, ok, detail = '') {
  results.push({ name, ok, detail });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function waitFor(fn, timeoutMs, label) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeoutMs) {
    try { if (await fn()) return true; } catch (e) {}
    await sleep(500);
  }
  console.log('     ⏱ 超时：' + label);
  return false;
}

// ---------- 脚手架：symlink map-assets + skyline.jpg ----------
const mapLink = path.join(OUT, 'map-assets');
if (!fs.existsSync(mapLink)) {
  fs.symlinkSync(path.resolve(HERE, '../../game-repo/map-assets'), mapLink, 'dir');
  console.log('[脚手架] symlink build-out/map-assets -> game-repo/map-assets');
}
const skyDir = path.join(OUT, 'assets');
const skyDst = path.join(skyDir, 'skyline.jpg');
if (!fs.existsSync(skyDst)) {
  fs.mkdirSync(skyDir, { recursive: true });
  fs.copyFileSync(path.resolve(HERE, '../ui-framework/prototype/assets/skyline.jpg'), skyDst);
  console.log('[脚手架] 复制 skyline.jpg -> build-out/assets/');
}
fs.mkdirSync(SHOTS, { recursive: true });

// ---------- rangeserver 8898 ----------
const server = spawn('node', ['rangeserver.mjs', OUT, '8898'], { cwd: HERE, stdio: 'ignore' });
let serverUp = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try {
    const r = await fetch(URL, { method: 'HEAD' });
    if (r.ok) { serverUp = true; break; }
  } catch (e) {}
}
if (!serverUp) { console.error('[冒烟] rangeserver 8898 启动失败'); server.kill(); process.exit(1); }
console.log('[冒烟] rangeserver 8898 OK，加载 ' + URL);

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 390, height: 844 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 200) + ' @ ' + (e.stack || '').split('\n').slice(1, 3).join(' | ').slice(0, 200)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN_CONSOLE.test(m.text())) { benignConsole++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
async function failShot(tag) {
  const p = `tests/e2e/last-failure-v24-${tag}.png`;
  await page.screenshot({ path: p, timeout: 60000 }).catch(() => {});
  console.log('     截图：' + p);
}

try {
  // ---------- 1. 手机竖屏：未开局强制手机模式 ----------
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  const m0 = await page.evaluate(() => ({
    mobile: document.body.classList.contains('v24-mobile'),
    twinHidden: getComputedStyle(document.getElementById('twin')).display === 'none',
    appVisible: (() => { const el = document.getElementById('appRoot'); return !!el && el.getBoundingClientRect().height > 0; })(),
    windowG: typeof window.G,
    hasG: (() => { try { return typeof G !== 'undefined' && !!G; } catch (e) { return false; } })(),
  }));
  check('手机 390×844 未开局：body.v24-mobile', m0.mobile);
  check('手机未开局：twin 隐藏', m0.twinHidden);
  check('手机未开局：原游戏 UI 可见', m0.appVisible);
  check('游戏 G 是顶层 let（window.G 为 undefined，裸 G 可读）', m0.windowG === 'undefined' && m0.hasG, JSON.stringify(m0));
  if (!m0.mobile || !m0.twinHidden || !m0.appVisible) await failShot('mobile-init');

  // ---------- 2. 开局种子 → 刷新读档 → Bridge 安装 ----------
  // 开局种子：defaultState() 自身 stores 为空（8 家老店是 twin 原型种子数据，游戏本体
  // 首店要走 PJ_start 项目流程）；此处用游戏自有 createStoreObj 建 8 家 fixture 店
  // （游戏自生成格式「城市 N号店（商圈）」，供迁移规则与 myCities 复刻验证），再存档。
  await page.evaluate(() => {
    G = defaultState();
    G.started = true;
    const defs = [
      ['shanghai', 'east', 'commercial', '上海', 1], ['beijing', 'north', 'commercial', '北京', 1],
      ['guangzhou', 'south', 'commercial', '广州', 1], ['shenzhen', 'south', 'office', '深圳', 1],
      ['hangzhou', 'east', 'residential', '杭州', 1], ['shanghai', 'east', 'office', '上海', 2],
      ['beijing', 'north', 'residential', '北京', 2], ['guangzhou', 'south', 'office', '广州', 2],
    ];
    defs.forEach(([cityId, regionId, zoneId, cityName, n]) => {
      const st = createStoreObj({ name: formatStoreName(regionId, zoneId, n, cityName), zoneId, area: 120, renoId: 'standard', plotId: null, regionId, cityId });
      st.open = true; st.openDay = 1; st.renoDaysLeft = 0; st.firePassed = true; st.envPassed = true; st.openKitchen = true;
      G.stores.push(st);
    });
    saveGame(true);
  });
  await page.waitForTimeout(500);
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  const installed = await waitFor(() => page.evaluate(() => window.__v24BridgeInstalled === true), 15000, 'Bridge 安装');
  check('读档后 Bridge 安装（__v24BridgeInstalled）', installed);
  const st = await page.evaluate(() => {
    const s = (typeof Bridge !== 'undefined' && Bridge.status) ? Bridge.status() : null;
    return {
      status: s,
      cashMatch: s ? (s.cash === G.cash) : false,
      twinOk: !!(G.twin && G.twin.employees && G.twin.employees.list && G.twin.employees.list.length === 188),
      empLen: (typeof EMP !== 'undefined') ? EMP.length : null,
      storeNames: (G.stores || []).map((x) => x.name),
      cities: (typeof __v24MyCities === 'function') ? Object.keys(__v24MyCities()) : null,
      simV24: (typeof SIM !== 'undefined') ? !!SIM.v24 : null,
      brand: G.brandName,
    };
  });
  check('Bridge.status：installed + v24 观察者模式', !!(st.status && st.status.installed && st.status.v24), JSON.stringify(st.status));
  check('现金写穿：GAME.state.money.cash === G.cash', st.cashMatch, 'cash=' + (st.status && st.status.cash));
  check('读档后 G.twin 存在且员工 188 人', st.twinOk, 'empLen=' + st.empLen);
  check('旧档迁移：8 家店已改名行无疆·上海1店等', st.storeNames.includes('行无疆·上海1店') && st.storeNames.includes('行无疆·广州2店'), st.storeNames.join(','));
  check('__v24MyCities 复刻可用（5 城）', !!(st.cities && st.cities.length === 5), JSON.stringify(st.cities));
  check('品牌：行无疆', st.brand === '行无疆', String(st.brand));
  if (!installed || !st.twinOk) await failShot('bridge');

  // ---------- 3. 切桌面 1440×900 ----------
  const dayBefore = await page.evaluate(() => G.day);
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.waitForTimeout(2500);
  const d0 = await page.evaluate(() => ({
    desktop: document.body.classList.contains('v24-desktop'),
    twinVisible: (() => { const el = document.getElementById('twin'); const r = el.getBoundingClientRect(); return getComputedStyle(el).display !== 'none' && r.width > 100; })(),
    appHidden: getComputedStyle(document.getElementById('appRoot')).display === 'none',
    day: G.day,
    cash: (document.querySelector('#stCash') || {}).textContent || '',
  }));
  check('桌面 1440×900：body.v24-desktop', d0.desktop);
  check('桌面：twin 可见', d0.twinVisible);
  check('桌面：原游戏 UI 隐藏', d0.appHidden);
  check('切换宽度不丢状态（G.day 不变）', d0.day === dayBefore, 'day=' + d0.day);
  check('顶栏现金牌渲染（真实现金）', d0.cash.includes('¥'), d0.cash);
  if (!d0.desktop || !d0.twinVisible) await failShot('desktop-mode');
  // 桌面截图移到 5b 命中检查之后（确认壳真实可见、可点后再截）。

  // ---------- 4. 桌面交互：总部管理 / 经营分析（P&L 真实数）/ ⏭ / 速度 ----------
  await page.evaluate(() => document.querySelectorAll('#rail button')[3].click());
  await page.waitForTimeout(1500);
  const hq = await page.evaluate(() => ({
    on: document.querySelector('#sheetWrap').classList.contains('on'),
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    len: (document.querySelector('#sheetBody') || {}).innerText.length || 0,
  }));
  check('导航「总部管理」：面板打开且有内容', hq.on && hq.title.includes('行无疆总部') && hq.len > 50, JSON.stringify(hq));
  if (!hq.on) await failShot('nav-hq');
  await page.screenshot({ path: path.join(SHOTS, '85-v24-hq.png'), timeout: 60000 });
  console.log('     截图：desktop-shots/85-v24-hq.png');
  // 审批中心（总部管理页签内）截图 + B4 审批表单计算样式
  const apprClicked = await page.evaluate(() => {
    const b = [...document.querySelectorAll('#sheetWrap button')].find((x) => x.textContent.trim().startsWith('审批中心'));
    if (!b) return false;
    b.click();
    return true;
  });
  await page.waitForTimeout(1500);
  const appr = await page.evaluate(() => {
    const cs = (id) => { const el = document.getElementById(id); if (!el) return null; const s = getComputedStyle(el); return { bg: s.backgroundColor, color: s.color }; };
    return { len: (document.querySelector('#sheetBody') || {}).innerText.length || 0, naType: cs('naType') };
  });
  check('审批中心页签：可打开且有内容', apprClicked && appr.len > 50, 'len=' + appr.len);
  check('B4 表单：审批中心发起审批下拉深底浅字（非白底）', !!appr.naType && appr.naType.bg !== 'rgb(255, 255, 255)' && appr.naType.color === 'rgb(234, 242, 251)', JSON.stringify(appr.naType));
  await page.screenshot({ path: path.join(SHOTS, '85-v24-appr.png'), timeout: 60000 });
  console.log('     截图：desktop-shots/85-v24-appr.png');

  await page.evaluate(() => document.querySelectorAll('#rail button')[2].click());
  await page.waitForTimeout(1500);
  const pl = await page.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
    let ps = null;
    try { ps = (typeof Bridge !== 'undefined') ? Bridge.plSummary() : null; } catch (e) {}
    return { txtHasPL: txt.includes('合并损益表'), hasHardcoded: txt.includes('¥286.4'), hasCumulative: txt.includes('本月累计'), rev: ps ? ps.rev : null, profit: ps ? ps.profit : null, len: txt.length };
  });
  check('经营分析「损益总览」：合并损益表渲染', pl.txtHasPL, 'len=' + pl.len);
  check('P&L 已改真实数（无原型硬编码 ¥286.4，KPI 为本月累计）', !pl.hasHardcoded && pl.hasCumulative, 'rev=' + pl.rev + ' profit=' + pl.profit);
  if (!pl.txtHasPL) await failShot('nav-analysis');

  // 城市发展「扩张管线」截图 + B4 开店管线表单计算样式（管线在「开店管线」页签下，默认页是全国版图）
  await page.evaluate(() => document.querySelectorAll('#rail button')[7].click());
  await page.waitForTimeout(1500);
  await page.evaluate(() => { const b = [...document.querySelectorAll('#sheetTabs button')].find((x) => x.textContent.trim() === '开店管线'); if (b) b.click(); });
  await page.waitForTimeout(1500);
  const exp = await page.evaluate(() => {
    const txt = (document.querySelector('#sheetBody') || {}).innerText || '';
    const cs = (id) => { const el = document.getElementById(id); if (!el) return null; const s = getComputedStyle(el); return { bg: s.backgroundColor, color: s.color }; };
    return { hasPipeline: txt.includes('新建门店计划'), hasFlowList: txt.includes('流程：CEO 审批'), npCity: cs('npCity'), npCount: cs('npCount'), npSum: cs('npSum') };
  });
  check('城市发展「扩张管线」：新建门店计划渲染', exp.hasPipeline, JSON.stringify({ hasFlowList: exp.hasFlowList }));
  check('B3 文案：开店管线无流程清单副标题', !exp.hasFlowList);
  check('B4 表单：开店管线输入深底浅字（非白底）', !!exp.npCity && exp.npCity.bg !== 'rgb(255, 255, 255)' && exp.npCity.color === 'rgb(234, 242, 251)' && !!exp.npCount && exp.npCount.bg !== 'rgb(255, 255, 255)', JSON.stringify({ npCity: exp.npCity, npCount: exp.npCount, npSum: exp.npSum }));
  await page.screenshot({ path: path.join(SHOTS, '85-v24-expand.png'), timeout: 60000 });
  console.log('     截图：desktop-shots/85-v24-expand.png');

  const day0 = await page.evaluate(() => G.day);
  await page.evaluate(() => document.getElementById('btnStep').click());
  await page.waitForTimeout(2000);
  const day1 = await page.evaluate(() => G.day);
  check('⏭ 按钮：G.day +1（走游戏 advanceDays）', day1 === day0 + 1, day0 + ' -> ' + day1);
  if (day1 !== day0 + 1) await failShot('btnstep');

  const spd = await page.evaluate(() => {
    const b2 = document.querySelector('[data-spd="2"]');
    if (!b2) return { has: false };
    b2.click();
    return { has: true, rtSpeed: window.RT ? RT.state.speed : null, simSpeed: (typeof SIM !== 'undefined') ? SIM.speed : null };
  });
  await page.waitForTimeout(800);
  check('速度 2×：写游戏 rt.speed（Bridge.setTwinSpeed）', spd.has && spd.rtSpeed === 2, JSON.stringify(spd));
  await page.evaluate(() => { const b1 = document.querySelector('[data-spd="1"]'); if (b1) b1.click(); });
  await page.waitForTimeout(800);

  // ---------- 5. 地图（只记 warning，不判失败；68MB 广州包首次加载慢） ----------
  const mapOk = await waitFor(() => page.evaluate(() => !!document.querySelector('#crFull canvas')), 90000, '地图 canvas');
  console.log('     地图 canvas：' + (mapOk ? '已渲染' : '未在 90 秒内出现（warning，不判失败）'));

  // ---------- 5a. F2 新增检查：地图默认广州（壳图一致）/ 底栏实数 / toast 无 undefined ----------
  const f2 = await page.evaluate(() => {
    const dTexts = [...document.querySelectorAll('#bottom .kpi3 .d')].map((el) => el.textContent);
    return {
      buildVer: (window.__v24Build || {}).version || '',
      crTitle: (document.getElementById('crTitle') || {}).textContent || '',
      shellCity: (document.querySelector('#cityPanel .cn') || {}).textContent || '',
      topSub: (document.getElementById('stStoreSub') || {}).textContent || '',
      bottomD: dTexts,
      gzCount: (typeof GAME_GZ_STORES !== 'undefined') ? GAME_GZ_STORES : null,
      pins: document.querySelectorAll('#crFull .cr-pin').length,
    };
  });
  check('F3 构建版本 v24-7', f2.buildVer === 'v24-7', f2.buildVer);
  check('F2 地图默认广州（#crTitle 真实地图 · 广州市）', f2.crTitle.includes('广州市'), f2.crTitle);
  check('F2 壳图一致（城市总览也是广州市）', f2.shellCity === '广州市', f2.shellCity);
  check('F2 顶栏「本市 N 家」为真实数（广州 2 家）', f2.topSub === '门店数 · 本市 2 家', f2.topSub + ' (GAME_GZ_STORES=' + f2.gzCount + ')');
  check('F2 底栏无写死「广州 8 家」', !f2.bottomD.some((t) => t.includes('8 家')), JSON.stringify(f2.bottomD));
  check('F2 底栏订单/客流显示「实时累计 · 广州 2 家」', f2.bottomD.slice(1).every((t) => t === '实时累计 · 广州 2 家'), JSON.stringify(f2.bottomD));
  // 广州门店标记：cityreal 按城市关键字过滤 cfg.stores，种子 2 家广州店应出 2 个 pin。
  const pinsOk = await waitFor(() => page.evaluate(() => document.querySelectorAll('#crFull .cr-pin').length >= 2), 60000, '广州门店 pin ≥2');
  check('F2 地图显示广州门店标记（≥2 个 pin）', pinsOk, 'pins=' + (await page.evaluate(() => document.querySelectorAll('#crFull .cr-pin').length)));
  if (!pinsOk || !f2.crTitle.includes('广州市')) await failShot('f2-map');
  // toast undefined：直接调 EV_TPL[0]（门店评分模板，确定性）+ 连调 pushEvent 10 次（随机模板），
  // 逐条读 #toastTx，出现一次 'undefined' 即失败；另要求模板抽中的店名是真实门店名。
  const toast = await page.evaluate(() => {
    const out = { tplTx: '', tplOk: false, seen: [], bad: [] };
    try {
      const e0 = EV_TPL[0]();
      out.tplTx = e0 ? e0.tx : 'NULL';
      out.tplOk = !!e0 && e0.tx.startsWith('行无疆·') && !e0.tx.includes('undefined');
    } catch (e) { out.tplTx = 'ERROR ' + e.message; }
    for (let i = 0; i < 10; i++) {
      try { pushEvent(); } catch (e) { out.bad.push('pushEvent ERROR ' + e.message); break; }
      const tx = (document.getElementById('toastTx') || {}).textContent || '';
      out.seen.push(tx);
      if (tx.includes('undefined')) out.bad.push(tx);
    }
    return out;
  });
  check('F2 门店评分模板取到真实门店名（非 undefined）', toast.tplOk, toast.tplTx);
  check('F2 连推 10 条事件 toast，无一条含 undefined', toast.bad.length === 0, toast.bad.join(' | ') || ('seen=' + toast.seen.slice(0, 3).join(' / ')));
  if (!toast.tplOk || toast.bad.length) await failShot('f2-toast');

  // ---------- 5b. 桌面 5 点命中检查（B1/B5：壳必须真实可点，不只是 display 可见；中央点须是地图画布） ----------
  // 先关弹层（rail[0] 城市地图 → closeSheet），否则右栏点会命中 #sheetWrap 而非 #cityPanel。
  await page.evaluate(() => document.querySelectorAll('#rail button')[0].click());
  await page.waitForTimeout(800);
  const hits = await page.evaluate(() => {
    // 链深取 6：左栏命中点落在导航图标的 <path> 上，path→svg→span→button→#rail 共 5 层，
    // 深度 4 会在 button 处截断、误判为未命中（E 线验收脚本同款 4 层写法在左栏点上有同一问题，见汇报）。
    // B5（F3）：中央点期望改为地图画布——#center 恢复原型 pointer-events:none 后中央区穿透到
    // 地图，elementFromPoint 应落在 canvas.maplibregl-canvas（链含 #crFull/#crMap）；elAt
    // 对画布额外标注 .maplibregl-canvas 类名，其余节点仍只记 id/标签名。
    const elAt = (x, y) => { const el = document.elementFromPoint(x, y); if (!el) return 'null'; let n = el; const c = []; while (n && c.length < 6) { c.push(n.id ? '#' + n.id : n.tagName.toLowerCase() + ((n.classList && n.classList.contains('maplibregl-canvas')) ? '.maplibregl-canvas' : '')); n = n.parentElement; } return c.join('<'); };
    return { top: elAt(720, 29), rail: elAt(47, 450), center: elAt(720, 450), panel: elAt(1290, 450), bottom: elAt(720, 880) };
  });
  const hitTwin = [hits.top, hits.rail, hits.panel, hits.bottom].every((h) => /#twin|#top|#rail|#bottom|#cityPanel/.test(h));
  const hitCenterMap = /maplibregl-canvas/.test(hits.center) && /#crFull|#crMap/.test(hits.center);
  const hitOk = hitTwin && hitCenterMap;
  check('桌面 5 点命中：顶栏/左栏/右栏/底栏为 twin 元素、中央点到地图画布（B5）', hitOk, JSON.stringify(hits));
  if (!hitOk) await failShot('hit-desktop');
  await page.screenshot({ path: path.join(SHOTS, '85-v24-desktop.png'), timeout: 60000 });
  console.log('     截图：desktop-shots/85-v24-desktop.png');

  // ---------- 6. 保存 → 刷新 → 读档（扩张进行中由 E 线测；此处测常规存档往返） ----------
  const daySave = await page.evaluate(() => { saveGame(true); return G.day; });
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  const re = await page.evaluate(() => ({
    day: G.day,
    twinOk: !!(G.twin && G.twin.employees && G.twin.employees.list && G.twin.employees.list.length === 188),
    bridge: window.__v24BridgeInstalled === true,
    cashMatch: (typeof Bridge !== 'undefined' && Bridge.status) ? Bridge.status().cash === G.cash : false,
  }));
  check('保存→刷新→读档：G.day 不变', re.day === daySave, daySave + ' -> ' + re.day);
  check('保存→刷新→读档：G.twin 员工仍 188 人', re.twinOk);
  check('保存→刷新→读档：Bridge 重新安装且现金一致', re.bridge && re.cashMatch, JSON.stringify(re));

  // ---------- 7. 切回手机 ----------
  await page.setViewportSize({ width: 390, height: 844 });
  await page.waitForTimeout(2000);
  const m1 = await page.evaluate(() => ({
    mobile: document.body.classList.contains('v24-mobile'),
    twinHidden: getComputedStyle(document.getElementById('twin')).display === 'none',
    appVisible: (() => { const el = document.getElementById('appRoot'); return !!el && el.getBoundingClientRect().height > 0; })(),
    day: G.day,
    crFull: (() => { const c = document.getElementById('crFull'); return c ? (c.className + '|display=' + getComputedStyle(c).display) : 'MISSING'; })(),
    hitCenter: (() => { const el = document.elementFromPoint(195, 422); if (!el) return 'null'; let n = el; const cc = []; while (n && cc.length < 4) { cc.push(n.id ? '#' + n.id : n.tagName.toLowerCase()); n = n.parentElement; } return cc.join('<'); })(),
  }));
  check('切回手机 390×844：twin 隐藏、原游戏 UI 可见', m1.mobile && m1.twinHidden && m1.appVisible, JSON.stringify(m1));
  check('切回手机：G.day 不变', m1.day === daySave, 'day=' + m1.day);
  check('B2 切回手机 2 秒内地图消失（#crFull 隐藏且中央命中游戏 UI 而非地图）', (m1.crFull === 'MISSING' || m1.crFull.endsWith('display=none')) && !/crFull|maplibregl|crMap/.test(m1.hitCenter), 'crFull=' + m1.crFull + ' hit=' + m1.hitCenter);
  if (/crFull|maplibregl|crMap/.test(m1.hitCenter)) await failShot('mobile-map');
  await page.screenshot({ path: path.join(SHOTS, '85-v24-mobile.png'), timeout: 60000 });
  console.log('     截图：desktop-shots/85-v24-mobile.png');

  // ---------- 汇总 ----------
  check('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
  check('全程零非白名单 console error', consoleErrors.length === 0, consoleErrors.slice(0, 3).join(' | ') + (benignConsole ? `（已过滤已知无害噪音 ${benignConsole} 条）` : ''));
} catch (e) {
  console.log('  ❌ 冒烟异常：' + (e && e.message));
  await failShot('exception');
  results.push({ name: 'smoke exception', ok: false, detail: String(e && e.message) });
} finally {
  await browser.close().catch(() => {});
  server.kill();
}

const failed = results.filter((r) => !r.ok);
console.log(`[冒烟] ${results.length - failed.length}/${results.length} 通过` + (benignConsole ? `（过滤已知无害噪音 ${benignConsole} 条）` : ''));
if (failed.length) { console.log('[冒烟] 失败项：' + failed.map((r) => r.name).join('；')); process.exit(1); }
console.log('[冒烟] ✅ 全部通过');
