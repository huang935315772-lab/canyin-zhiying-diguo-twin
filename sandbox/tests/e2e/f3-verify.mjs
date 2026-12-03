/* F3 真鼠标验证（一次性）：B5 拖拽+点标记、B6 排名卡。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/f3-verify.mjs
 * 自起 rangeserver（8898，服务 build-out/）。只用 Playwright 真鼠标事件
 * （page.mouse 拖拽 / 按坐标点击），不用 DOM .click() 断言交互。
 * 成功后重截 85-v24-desktop.png（3 天营收后的排名卡）。
 */
import { chromium } from 'playwright';
import fs from 'node:fs';
import path from 'node:path';
import { spawn } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url)); // sandbox/tests/e2e
const SB = path.resolve(HERE, '../..');
const OUT = path.join(SB, 'build-out');
const URL = 'http://127.0.0.1:8898/v24-index.html';
const SHOTS = path.resolve(SB, '../ui-framework/desktop-shots');
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pageErrors = [];
let pass = 0, fail = 0;
function check(name, ok, detail = '') {
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
  if (ok) pass++; else fail++;
}

const server = spawn('node', ['rangeserver.mjs', OUT, '8898'], { cwd: SB, stdio: 'ignore' });
let serverUp = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try { const r = await fetch(URL, { method: 'HEAD' }); if (r.ok) { serverUp = true; break; } } catch (e) {}
}
if (!serverUp) { console.error('[F3] rangeserver 启动失败'); server.kill(); process.exit(1); }

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 300)));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  // 种子 8 家店（与 v24-accept FIXTURE 同款），存档后刷新读档
  await page.evaluate(() => {
    G = defaultState(); G.started = true;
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
  await page.reload({ waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
  const desk = await page.evaluate(() => ({
    desktop: document.body.classList.contains('v24-desktop'),
    build: (window.__v24Build || {}).version,
    bridge: window.__v24BridgeInstalled === true,
  }));
  check('桌面 twin + Bridge 已安装', desk.desktop && desk.bridge, JSON.stringify(desk));
  check('构建版本 v24-7', desk.build === 'v24-7', desk.build);

  // 等地图画布渲染
  await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 60000 });
  await page.waitForTimeout(4000);
  const centerOf = () => page.evaluate(() => {
    try { const m = (window.CITYREAL && typeof CITYREAL._map === 'function') ? CITYREAL._map() : null; if (!m) return null; const c = m.getCenter(); return [+c.lng.toFixed(4), +c.lat.toFixed(4)]; } catch (e) { return 'ERR ' + e.message; }
  });

  // ---------- B5a 真鼠标拖拽（E2 同款：720,450 → 920,450） ----------
  const c0 = await centerOf();
  await page.mouse.move(720, 450);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(720 + i * 20, 450); await sleep(60); }
  await page.mouse.up();
  await page.waitForTimeout(1800);
  const c1 = await centerOf();
  const moved = Array.isArray(c0) && Array.isArray(c1) && Math.abs(c1[0] - c0[0]) > 0.01;
  check('B5 拖拽：真鼠标拖 720,450→920,450 后地图中心移动', moved, `before=[${c0}] after=[${c1}]`);
  // 飞回广州主场，准备点标记
  await page.evaluate(() => { try { CITYREAL.flyTo(113.30, 23.175, 11.4, 52); } catch (e) {} });
  await page.waitForTimeout(2500);

  // ---------- B5b 真鼠标点门店标记 ----------
  const pin = await page.evaluate(() => {
    const pins = [...document.querySelectorAll('.cr-pin')].filter((el) => (el.textContent || '').includes('广州'));
    if (!pins.length) return null;
    const r = pins[0].getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2, label: pins[0].textContent.trim() };
  });
  check('找到广州门店标记 pin', !!pin, JSON.stringify(pin));
  let cardOpen = false, cardTxt = '';
  if (pin) {
    const before = await page.evaluate(() => document.getElementById('crSheet').classList.contains('on'));
    await page.mouse.click(pin.x, pin.y);
    await page.waitForTimeout(1200);
    const after = await page.evaluate(() => ({
      on: document.getElementById('crSheet').classList.contains('on'),
      txt: (document.getElementById('crSheet').textContent || '').slice(0, 120),
    }));
    cardOpen = after.on && after.txt.includes('月营收');
    cardTxt = after.txt;
    check('B5 点标记：真鼠标点击后月营收信息卡打开', !before && cardOpen, `before=${before} after.on=${after.on} txt=${cardTxt}`);
    // 关闭信息卡
    await page.evaluate(() => document.getElementById('crSheet').classList.remove('on'));
  }

  // ---------- B6 排名卡：跑 3 天再读 ----------
  const day0 = await page.evaluate(() => G.day);
  await page.evaluate(() => { try { advanceDays(3, true); } catch (e) { return 'ERR ' + e.message; } });
  await page.waitForTimeout(2500);
  const rank = await page.evaluate(() => {
    const rows = [...document.querySelectorAll('#rankList .rankRow')].map((r) => ({
      name: (r.querySelector('.rn') || {}).textContent || '',
      rev: (r.querySelector('.rv2') || {}).textContent || '',
      visible: getComputedStyle(r).display !== 'none' && r.getBoundingClientRect().height > 0,
    }));
    const stores = (window.MOCK && window.MOCK.stores ? window.MOCK.stores : []).map((s) => ({ name: s.name, revenue: s.revenue }));
    return { day: G.day, rows, stores: stores.sort((a, b) => b.revenue - a.revenue) };
  });
  console.log('     [B6] day ' + day0 + ' -> ' + rank.day + ' rows=' + JSON.stringify(rank.rows));
  console.log('     [B6] stores by revenue=' + JSON.stringify(rank.stores));
  const revNums = rank.rows.map((r) => parseInt((r.rev || '').replace(/[¥,]/g, ''), 10) || 0);
  check('B6 排名卡：3 天后有 3 行可见真实数据', rank.rows.length === 3 && rank.rows.every((r) => r.visible),
    JSON.stringify(rank.rows));
  check('B6 排名卡：店名均为真实行无疆店名', rank.rows.every((r) => r.name.startsWith('行无疆·')), rank.rows.map((r) => r.name).join(' / '));
  check('B6 排名卡：营收均为真实正数（按 revenue 降序）', revNums.every((n) => n > 0) && revNums[0] >= revNums[1] && revNums[1] >= revNums[2],
    'revenues=' + revNums.join(','));
  check('B6 排名卡：与 MOCK.stores revenue Top3 一致', rank.rows.map((r) => r.name).join('|') === rank.stores.slice(0, 3).map((s) => s.name.replace(/（.*?）/, '')).join('|'),
    'top3=' + rank.stores.slice(0, 3).map((s) => s.name).join(' / '));

  // ---------- 重截桌面（3 天营收后的排名卡） ----------
  await page.evaluate(() => { try { CITYREAL.flyTo(113.30, 23.175, 11.4, 52); } catch (e) {} });
  await page.waitForTimeout(2500);
  await page.screenshot({ path: path.join(SHOTS, '85-v24-desktop.png'), timeout: 60000 });
  console.log('     截图：desktop-shots/85-v24-desktop.png（3 天后，排名卡 3 行）');

  check('全程零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 3).join(' | '));
} catch (e) {
  console.log('  ❌ 验证异常：' + (e && e.message));
  await page.screenshot({ path: 'tests/e2e/last-failure-f3-verify.png', timeout: 60000 }).catch(() => {});
  fail++;
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
console.log(`[F3] ${pass} 通过 / ${fail} 失败`);
process.exit(fail ? 1 : 0);
