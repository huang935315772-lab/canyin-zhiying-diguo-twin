import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8895/', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(4000);
// start the game if needed: click any 开始/进入 button
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => /开始|进入|新游戏|继续/.test(x.textContent) && !x.disabled); if (b) b.click(); });
await p.waitForTimeout(4000);
const found = await p.evaluate(() => {
  const out = [];
  document.querySelectorAll('body *').forEach(el => {
    if (el.children.length) return;
    const t = (el.textContent || '').trim();
    if (/^\d{1,2}:\d{2}$/.test(t) || /第\s*\d+\s*天.*\d{1,2}:\d{2}/.test(t)) out.push({ id: el.id, cls: el.className && el.className.slice ? el.className.slice(0, 40) : '', text: t });
  });
  return out.slice(0, 8);
});
console.log(JSON.stringify(found, null, 1));
await p.waitForTimeout(3000);
const found2 = await p.evaluate(() => {
  const out = [];
  document.querySelectorAll('body *').forEach(el => {
    if (el.children.length) return;
    const t = (el.textContent || '').trim();
    if (/^\d{1,2}:\d{2}$/.test(t)) out.push(t);
  });
  return out.slice(0, 5);
});
console.log('later:', JSON.stringify(found2));
await b.close();
