/* v3.39 PC 实测：twin-repo/twin.html 经 http 服务，启动屏 Enter，三新卡就绪，零 pageerror */
import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8899/twin.html';
const pageErrors = [], consoleErrors = [];
const BENIGN = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
let benign = 0;
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 300)));
page.on('console', m => {
  if (m.type() !== 'error') return;
  if (BENIGN.test(m.text())) { benign++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
const out = {};
await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(8000);
out.titleBefore = await page.title();
await page.keyboard.press('Enter');
await page.waitForTimeout(6000);
out.state = await page.evaluate(() => ({
  title: document.title,
  version: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null,
  fns: ['orgDynMount','equipSafe339Mount','founderViewMount','orgDynTick','equipSafe339Tick','founderViewTick','orgDynSpeedFactor','equipSafe339TrafficFactor'].map(k => k + ':' + typeof window[k]),
  keysAtBoot: ['orgdyn339','equipsafe339','founderview339'].map(k => k + ':' + !!(window.GAME && GAME.state && GAME.state.cross && GAME.state.cross[k])),
  rail: [...document.querySelectorAll('#rail button')].map(b => b.dataset.k + '=' + b.textContent.trim().slice(0, 12)),
}));
// 总部总览：组织动态 + 设备食安两卡
await page.evaluate(() => { const b = document.querySelector('#rail button[data-k="hq"]'); if (b) b.click(); });
await page.waitForTimeout(3000);
out.hq = await page.evaluate(() => ({
  orgDyn: !!document.querySelector('#orgDynCard'),
  orgDynText: (document.querySelector('#orgDynCard') || {}).innerText?.slice(0, 120) || '',
  equipSafe: !!document.querySelector('#equipSafe339Box'),
  equipText: (document.querySelector('#equipSafe339Box') || {}).innerText?.slice(0, 120) || '',
}));
await page.evaluate(() => { const el = document.querySelector('#orgDynCard'); if (el) el.scrollIntoView({ block: 'start' }); });
await page.waitForTimeout(800);
try {
  const cdp = await page.context().newCDPSession(page);
  const shot = await cdp.send('Page.captureScreenshot', { format: 'png' });
  const fs = await import('node:fs');
  fs.writeFileSync('/home/hatch/workspace/v339-live-main.png', Buffer.from(shot.data, 'base64'));
  out.screenshot = 'cdp-ok';
} catch (e) { out.screenshot = 'cdp-fail:' + e.message; }
// 资本页：创始人一屏总览卡（margin 挂载处旁）
out.capitalClicked = await page.evaluate(() => {
  const bs = [...document.querySelectorAll('#rail button')];
  const b = bs.find(x => /资本/.test(x.textContent)) || document.querySelector('#rail button[data-k="capital"]');
  if (!b) return false; b.click(); return b.dataset.k + '=' + b.textContent.trim();
});
await page.waitForTimeout(3000);
out.capital = await page.evaluate(() => ({
  founderView: !!document.querySelector('#founderViewCard'),
  founderText: (document.querySelector('#founderViewCard') || {}).innerText?.slice(0, 160) || '',
  sheetTitle: (document.querySelector('#sheetTitle') || {}).textContent || '',
}));
out.pageErrors = pageErrors;
out.consoleErrors = consoleErrors;
out.benignConsole = benign;
console.log(JSON.stringify(out, null, 2));
await browser.close();
process.exit(pageErrors.length ? 1 : 0);
