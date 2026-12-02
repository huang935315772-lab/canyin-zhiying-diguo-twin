/* 微调后复测：门店总览证照列 + 员工档案潜力表头 + 溢出扫描 */
import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(12000);
await page.evaluate(() => document.querySelectorAll('#rail button')[1].click());
await page.waitForTimeout(2500);
const cert = await page.evaluate(() => {
  const cells = [...document.querySelectorAll('#storeTbl .tabulator-cell')].filter(el => el.textContent.includes('健康证'));
  return cells.map(el => ({ w: Math.round(el.getBoundingClientRect().width), sw: el.scrollWidth, t: el.textContent.trim() }));
});
console.log('证照列：' + JSON.stringify(cert));
await page.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/79-fix-stores.png', timeout: 60000 });
await page.evaluate(() => document.querySelectorAll('#rail button')[5].click());
await page.waitForTimeout(1500);
await page.evaluate(() => {
  const b = [...document.querySelectorAll('#sheetTabs button')].find(x => x.textContent.trim() === '员工档案');
  if (b) b.click();
});
try { await page.waitForFunction(() => document.querySelectorAll('#empTbl .tabulator-row').length > 0, null, { timeout: 60000 }); } catch {}
await page.waitForTimeout(1000);
const ov = await page.evaluate(() => {
  const out = [];
  document.querySelectorAll('#empTbl .tabulator-col-title').forEach(el => {
    if (el.scrollWidth > el.clientWidth + 2) out.push('表头溢出：' + el.textContent.trim() + ` [${Math.round(el.clientWidth)}→${el.scrollWidth}]`);
  });
  return out;
});
console.log('员工档案表头：' + (ov.length ? ov.join('；') : '全部完整'));
await page.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/79-fix-roster.png', timeout: 60000 });
console.log('pageerror ' + errs.length);
await browser.close();
