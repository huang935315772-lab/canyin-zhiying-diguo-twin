import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'domcontentloaded', timeout: 180000 });
await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
await page.waitForTimeout(2000);
await page.evaluate(() => { const b = [...document.querySelectorAll('button, a, [role=button]')].find(x => x.textContent.trim() === '资本市场'); if (b) b.click(); });
await page.waitForTimeout(1200);
await page.evaluate(() => { const b = document.querySelector('[data-captab="stocks"]'); if (b) b.click(); });
await page.waitForTimeout(1200);
const probe = await page.evaluate(async () => {
  const out = {};
  const el = document.querySelector('#capSearch');
  out.nodeStable = await new Promise(res => {
    let same = true; const n0 = document.querySelector('#capSearch');
    let i = 0; const t = setInterval(() => { if (document.querySelector('#capSearch') !== n0) same = false; if (++i >= 5) { clearInterval(t); res(same); } }, 1000);
  });
  const r = el.getBoundingClientRect();
  const top = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2);
  out.centerTopElement = top ? (top.id || top.tagName + '.' + (top.className || '')) : null;
  out.centerIsInput = top === el;
  return out;
});
console.log(JSON.stringify(probe));
await browser.close();
