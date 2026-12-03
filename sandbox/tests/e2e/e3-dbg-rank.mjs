/* E3 调试：B6 排名卡 ¥0 之谜——复现并定位 refreshBottom 是否持续重渲染。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/e3-dbg-rank.mjs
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
if (!serverUp) { console.error('[DBG] rangeserver 启动失败'); server.kill(); process.exit(1); }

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
  await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 60000 }).catch(() => {});
  console.log('[DBG] Day1 刚加载: ' + JSON.stringify(await rank()));
  await page.evaluate(() => { try { advanceDays(3, true); } catch (e) { return 'ERR ' + e.message; } });
  for (const wait of [500, 1500, 3000, 6000]) {
    await page.waitForTimeout(wait === 500 ? 500 : wait - (wait === 1500 ? 500 : wait === 3000 ? 1500 : 3000));
    console.log(`[DBG] advance 后 +${wait}ms: ` + JSON.stringify(await rank()));
  }
  // 手动调一次 refreshBottom，看是否立即纠正
  const manual = await page.evaluate(() => {
    try { refreshBottom(); return 'ok'; } catch (e) { return 'ERR ' + e.message; }
  });
  console.log('[DBG] 手动 refreshBottom: ' + manual);
  console.log('[DBG] 手动后: ' + JSON.stringify(await rank()));
  await page.waitForTimeout(3000);
  console.log('[DBG] 手动后 +3s: ' + JSON.stringify(await rank()));
  // 检查 500ms interval 回调是否抛错：手动跑一次同款调用链
  const chain = await page.evaluate(() => {
    const out = {};
    try { renderClock(); out.clock = 'ok'; } catch (e) { out.clock = 'ERR ' + e.message; }
    try { refreshBottom(); out.refresh = 'ok'; } catch (e) { out.refresh = 'ERR ' + e.message; }
    try { if (typeof updateTopCounters === 'function') updateTopCounters(); out.top = 'ok'; } catch (e) { out.top = 'ERR ' + e.message; }
    out.simToday = (typeof SIM !== 'undefined' && SIM.today) ? JSON.stringify(SIM.today) : 'no SIM.today';
    out.speed = (typeof speed !== 'undefined') ? speed : 'no speed var';
    return out;
  });
  console.log('[DBG] 调用链: ' + JSON.stringify(chain));
  console.log('[DBG] pageerrors: ' + JSON.stringify(pageErrors));
} catch (e) {
  console.log('  ❌ 调试异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
