import { chromium } from 'playwright';
const errs = [];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error') errs.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:8932/twin.html', { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(16000);
const info = await page.evaluate(() => ({
  title: document.title,
  version: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null,
  fdrHome: typeof fdrHome === 'function',
  fdrOverview: typeof fdrOverview === 'function',
  histArchive: typeof histArchive === 'function',
  ov: typeof fdrOverview === 'function' ? (() => { const o = fdrOverview(); return { bankYuan: o.bankYuan, netWorthYuan: o.netWorthYuan, founderPct: o.founderPct, assets: o.assets.length, debtYuan: o.debtYuan }; })() : null,
  catalog: typeof fdrCatalog === 'function' ? fdrCatalog().length : null,
  milestones: typeof histArchive === 'function' ? histArchive().milestones.length : null,
  navFounder: !!document.querySelector('#rail button[data-k="founder"]'),
}));
console.log('INFO', JSON.stringify(info));
await page.evaluate(() => document.querySelector('#rail button[data-k="founder"]').click());
await page.waitForTimeout(1200);
const sheet = await page.evaluate(() => {
  const b = document.querySelector('#sheetBody');
  const tabs = [...document.querySelectorAll('#sheetTabs button')].map(x => x.textContent);
  return { tabs, text: (b ? b.textContent : '').slice(0, 300) };
});
console.log('SHEET', JSON.stringify(sheet));
await page.screenshot({ timeout: 60000, animations: 'disabled', path: '/home/hatch/workspace/v236-founder.png' });
// 切到消费商城页签再截一张
await page.evaluate(() => { const t = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent === '消费商城'); if (t) t.click(); });
await page.waitForTimeout(800);
await page.screenshot({ timeout: 60000, animations: 'disabled', path: '/home/hatch/workspace/v236-mall.png' });
// 回地图截主界面
await page.evaluate(() => document.querySelector('#rail button[data-k="map"]').click());
await page.waitForTimeout(1500);
await page.evaluate(() => { if (typeof twinSaveManual === 'function') { try { twinSaveManual(); } catch (e) {} } });
await page.waitForTimeout(700);
const toastText = await page.evaluate(() => {
  const els = [...document.querySelectorAll('div')].map(e => e.textContent || '').filter(t => t.includes('进度已保存'));
  return els.length ? els[els.length - 1].slice(0, 80) : '';
});
console.log('TOAST', toastText);
await page.screenshot({ timeout: 60000, animations: 'disabled', path: '/home/hatch/workspace/v236-live-main.png' });
console.log('ERRORS', errs.length, errs.slice(0, 3));
await browser.close();
