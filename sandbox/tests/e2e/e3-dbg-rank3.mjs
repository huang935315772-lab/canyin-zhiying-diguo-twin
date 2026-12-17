/* E3 调试3：B6 更新延迟分布——同一流程跑 3 遍，advanceDays 后每 500ms 轮询排名卡至多 12 秒。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/e3-dbg-rank3.mjs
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
if (!serverUp) { console.error('[DBG3] rangeserver 启动失败'); server.kill(); process.exit(1); }

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const seed = () => page.evaluate(() => {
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
const rank = () => page.evaluate(() => {
  const rows = [...document.querySelectorAll('#rankList .rankRow')].map((r) => ({
    name: (r.querySelector('.rn') || {}).textContent || '',
    rev: (r.querySelector('.rv2') || {}).textContent || '',
  }));
  const stores = (window.MOCK && window.MOCK.stores ? window.MOCK.stores : []).map((s) => ({ name: s.name, revenue: s.revenue }));
  const top3 = stores.sort((a, b) => b.revenue - a.revenue).slice(0, 3);
  const ok = rows.length === 3 && rows.every((r) => r.rev !== '¥0') &&
    rows.map((r) => r.name).join('|') === top3.map((s) => s.name.replace(/（.*?）/, '')).join('|');
  return { day: G.day, rows, top3names: top3.map((s) => s.name), ok };
});
const clockTxt = () => page.evaluate(() => (document.querySelector('#ckTime') || {}).textContent || '');

let page;
try {
  for (let run = 1; run <= 3; run++) {
    page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
    page.on('pageerror', (e) => pageErrors.push('run' + run + ': ' + e.message.slice(0, 200)));
    await page.goto(URL, { waitUntil: 'load', timeout: 120000 });
    await page.waitForTimeout(3000);
    await seed();
    await page.reload({ waitUntil: 'load', timeout: 120000 });
    await page.waitForTimeout(3000);
    await page.waitForSelector('canvas.maplibregl-canvas', { timeout: 60000 }).catch(() => {});
    await page.waitForTimeout(2000);
    const t0 = Date.now();
    await page.evaluate(() => { try { advanceDays(3, true); } catch (e) {} });
    const advMs = Date.now() - t0;
    let firstOk = null;
    for (let t = 500; t <= 12000; t += 500) {
      await page.waitForTimeout(500);
      const r = await rank();
      if (r.ok) { firstOk = t; console.log(`[DBG3] run${run}: advanceDays 耗时 ${advMs}ms，day=${r.day}，排名卡在 +${t}ms 首次与 Top3 一致 rows=${JSON.stringify(r.rows)}`); break; }
      if (t === 12000) console.log(`[DBG3] run${run}: advanceDays 耗时 ${advMs}ms，day=${r.day}，12 秒内未一致 rows=${JSON.stringify(r.rows)} top3=${JSON.stringify(r.top3names)}`);
    }
    // 区间存活探针：时钟文本 1 秒内是否变化
    const c1 = await clockTxt(); await page.waitForTimeout(1100); const c2 = await clockTxt();
    console.log(`[DBG3] run${run}: 时钟 ${c1} -> ${c2}（${c1 !== c2 ? '在走' : '疑似停滞'}）`);
    await page.close();
  }
  console.log('[DBG3] pageerrors: ' + JSON.stringify(pageErrors));
} catch (e) {
  console.log('  ❌ 调试异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
