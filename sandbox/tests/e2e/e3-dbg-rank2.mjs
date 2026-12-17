/* E3 调试2：复现 E3 完整前置流程（拖拽+点标记）后再跑 3 天，轮询排名卡 10 秒。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/e3-dbg-rank2.mjs
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const SB = path.resolve(HERE, '../..');
const OUT = path.join(SB, 'build-out');
const URL = 'http://127.0.0.1:8898/v24-index.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const pageErrors = [];

const server = spawn('node', ['rangeserver.mjs', OUT, '8898'], { cwd: SB, stdio: 'ignore' });
let serverUp = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try { const r = await fetch(URL, { method: 'HEAD' }); if (r.ok) { serverUp = true; break; } } catch (e) {}
}
if (!serverUp) { console.error('[DBG2] rangeserver 启动失败'); server.kill(); process.exit(1); }

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push(e.message.slice(0, 300)));
const rank = () => page.evaluate(() => {
  const rows = [...document.querySelectorAll('#rankList .rankRow')].map((r) => ({
    name: (r.querySelector('.rn') || {}).textContent || '',
    rev: (r.querySelector('.rv2') || {}).textContent || '',
  }));
  const stores = (window.MOCK && window.MOCK.stores ? window.MOCK.stores : []).map((s) => ({ name: s.name, revenue: s.revenue }));
  return { day: G.day, rows, top3: stores.sort((a, b) => b.revenue - a.revenue).slice(0, 3) };
});
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
  await page.waitForTimeout(3000);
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
  await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 60000 });
  await page.waitForTimeout(4000);
  const centerOf = () => page.evaluate(() => {
    try { const m = (window.CITYREAL && typeof CITYREAL._map === 'function') ? CITYREAL._map() : null; if (!m) return null; const c = m.getCenter(); return [+c.lng.toFixed(4), +c.lat.toFixed(4)]; } catch (e) { return 'ERR ' + e.message; }
  });
  // --- E3 同款前置：拖拽 + flyTo + 点标记 ---
  const c0 = await centerOf();
  await page.mouse.move(720, 450);
  await page.mouse.down();
  for (let i = 1; i <= 10; i++) { await page.mouse.move(720 + i * 20, 450); await sleep(60); }
  await page.mouse.up();
  await page.waitForTimeout(1800);
  console.log('[DBG2] 拖拽中心 ' + JSON.stringify(c0) + ' -> ' + JSON.stringify(await centerOf()));
  await page.evaluate(() => { try { CITYREAL.flyTo(113.30, 23.175, 11.4, 52); } catch (e) {} });
  await page.waitForTimeout(2500);
  const pin = await page.evaluate(() => {
    const pins = [...document.querySelectorAll('.cr-pin')].filter((el) => (el.textContent || '').includes('广州'));
    if (!pins.length) return null;
    const r = pins[0].getBoundingClientRect();
    return { x: r.x + r.width / 2, y: r.y + r.height / 2 };
  });
  if (pin) {
    await page.mouse.click(pin.x, pin.y);
    await page.waitForTimeout(1200);
    console.log('[DBG2] 点标记后卡片 on=' + await page.evaluate(() => document.getElementById('crSheet').classList.contains('on')));
    await page.evaluate(() => document.getElementById('crSheet').classList.remove('on'));
  }
  console.log('[DBG2] 前置完成时 day=' + await page.evaluate(() => G.day) + ' rank=' + JSON.stringify((await rank()).rows));
  // --- 跑 3 天，轮询 10 秒 ---
  await page.evaluate(() => { try { advanceDays(3, true); } catch (e) { return 'ERR ' + e.message; } });
  for (let t = 500; t <= 10000; t += 500) {
    await page.waitForTimeout(500);
    const r = await rank();
    console.log(`[DBG2] +${t}ms day=${r.day} rows=${JSON.stringify(r.rows)}`);
    if (r.rows.every((x) => x.rev !== '¥0')) { console.log('[DBG2] 排名卡已更新为真实值'); break; }
  }
  // 区间回调健康检查：手动跑一次调用链 + 看顶栏时钟是否在走
  const chain = await page.evaluate(() => {
    const out = {};
    try { renderClock(); out.clock = 'ok'; } catch (e) { out.clock = 'ERR ' + e.message; }
    try { refreshBottom(); out.refresh = 'ok'; } catch (e) { out.refresh = 'ERR ' + e.message; }
    out.clockTxt = (document.querySelector('#clock') || {}).textContent || '';
    return out;
  });
  console.log('[DBG2] 调用链: ' + JSON.stringify(chain) + ' rank=' + JSON.stringify((await rank()).rows));
  console.log('[DBG2] pageerrors: ' + JSON.stringify(pageErrors));
} catch (e) {
  console.log('  ❌ 调试异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
