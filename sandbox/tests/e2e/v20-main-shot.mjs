/* 一次性补拍：v2.0 主界面（若有配送事件弹窗，先点“稍后再说”关掉再截）。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v20-main-shot.mjs
 * 输出：~/workspace/v20-shots/01-main.png（覆盖旧图）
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
  const dismissed = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('button')];
    const b = btns.find((x) => (x.textContent || '').trim() === '稍后再说');
    if (b) { b.click(); return true; }
    return false;
  });
  await page.waitForTimeout(1500);
  console.log('弹窗已关：' + dismissed);
  await page.screenshot({ path: '/home/hatch/workspace/v20-shots/01-main.png', timeout: 60000 });
  console.log('截图已存；pageerrors: ' + errs.length);
} catch (e) {
  console.log('补拍异常：' + (e && e.message));
} finally {
  await browser.close().catch(() => {});
  server.kill();
}
