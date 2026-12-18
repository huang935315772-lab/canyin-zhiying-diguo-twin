/* 诊断：#capSearch 在 twin-repo 构建物上为何 page.fill 超时。只读探针。 */
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
await page.waitForTimeout(2000);
await page.evaluate(() => {
  const btns = [...document.querySelectorAll('button, a, [role=button]')];
  const b = btns.find(x => x.textContent.trim() === '资本市场');
  if (b) b.click();
});
await page.waitForTimeout(1200);
await page.evaluate(() => { const b = document.querySelector('[data-captab="stocks"]'); if (b) b.click(); });
await page.waitForTimeout(1200);
// 连续 6 秒采样 #capSearch 的存在/可见/节点身份
for (let i = 0; i < 6; i++) {
  const s = await page.evaluate(() => {
    const el = document.querySelector('#capSearch');
    if (!el) return { present: false };
    const r = el.getBoundingClientRect();
    const cs = getComputedStyle(el);
    return { present: true, visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden' && cs.display !== 'none',
      rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      disabled: el.disabled, id: el.id };
  });
  console.log('[sample ' + i + ']', JSON.stringify(s));
  await page.waitForTimeout(1000);
}
// 尝试 fill（60s 超时）
try {
  await page.fill('#capSearch', '603901', { timeout: 60000 });
  console.log('[fill] OK');
  await page.waitForTimeout(600);
  console.log('[rows after fill]', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
} catch (e) {
  console.log('[fill] FAILED:', e.message.split('\n')[0]);
  // 退路：evaluate 直接设值 + 派发 input 事件
  const r = await page.evaluate(() => {
    const el = document.querySelector('#capSearch');
    if (!el) return { present: false };
    el.value = '603901';
    el.dispatchEvent(new Event('input', { bubbles: true }));
    return { present: true };
  });
  console.log('[fallback evaluate input]', JSON.stringify(r));
  await page.waitForTimeout(600);
  console.log('[rows after fallback]', await page.evaluate(() => document.querySelectorAll('#capBody table.tbl.cap-stocks tr[data-capsym]').length));
}
console.log('[pageerrors]', JSON.stringify(errs));
await browser.close();
