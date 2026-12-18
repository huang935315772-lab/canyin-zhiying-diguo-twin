/* 一次性补拍：v2.0「今天后厨」卡（滚动到卡片处再截）。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-kitchen-shot.mjs
 * 输出：~/workspace/v20-shots/02-kitchen.png（覆盖旧图）
 */
import { chromium } from 'playwright';
import { spawn } from 'node:child_process';

const SB = '/home/hatch/workspace/game-dev/sandbox';
const TWIN_REPO = '/home/hatch/workspace/twin-repo';
const URL = 'http://127.0.0.1:8896/twin.html';
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
const server = spawn('node', ['rangeserver.mjs', TWIN_REPO, '8896'], { cwd: SB, stdio: 'ignore' });
let up = false;
for (let i = 0; i < 30; i++) {
  await sleep(500);
  try { const r = await fetch(URL); const t = await r.text(); if (r.ok && t.includes('EMP3_UI_READY')) { up = true; break; } } catch (e) {}
}
if (!up) { console.error('server 未起'); server.kill(); process.exit(1); }
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', (e) => errs.push(String(e.message || e).slice(0, 200)));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(async () => { const m = 18 * 60 - SIM.min; if (m > 0) await SIM.fastForwardAsync(m); });
  await page.evaluate(() => document.querySelector('#rail button[data-k="stores"]').click());
  await page.waitForTimeout(2000);
  await page.waitForFunction(() => document.querySelectorAll('#storeTbl .tabulator-row').length > 0, null, { timeout: 60000 });
  await page.evaluate(() => {
    const row = [...document.querySelectorAll('#storeTbl .tabulator-row')].find((r) => (r.textContent || '').includes('行无疆·上海1店'));
    if (row) row.click();
  });
  await page.waitForTimeout(2000);
  const scrolled = await page.evaluate(() => {
    const body = document.querySelector('#sheetBody');
    const card = body ? [...body.querySelectorAll('.miniCard')].find((el) => (el.textContent || '').includes('今天后厨')) : null;
    if (!card) return false;
    card.scrollIntoView({ block: 'start' });
    return true;
  });
  await page.waitForTimeout(800);
  console.log('后厨卡定位：' + scrolled);
  await page.screenshot({ path: '/home/hatch/workspace/v20-shots/02-kitchen.png', timeout: 60000 });
  console.log('截图已存 /home/hatch/workspace/v20-shots/02-kitchen.png；pageerrors: ' + errs.length);
} catch (e) {
  console.log('补拍异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
