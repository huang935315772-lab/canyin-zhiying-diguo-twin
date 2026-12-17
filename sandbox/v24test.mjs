import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 90)));
await p.goto('http://127.0.0.1:8895/', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(5000);
console.log('title:', await p.title());
console.log('shell:', JSON.stringify(await p.evaluate(() => { const r = document.getElementById('appRoot').getBoundingClientRect(); return { w: Math.round(r.width), x: Math.round(r.x) }; })));
await p.screenshot({ path: '/tmp/v24-start.png', timeout: 60000 });
// drive creation: click 开启新创业, then repeatedly click the primary-looking next/confirm button
await p.evaluate(() => { const b = [...document.querySelectorAll('button')].find(x => x.textContent.includes('开启新创业')); if (b) b.click(); });
await p.waitForTimeout(2000);
for (let i = 0; i < 10; i++) {
  const clicked = await p.evaluate(() => {
    const btns = [...document.querySelectorAll('button')].filter(x => x.offsetParent && !x.disabled);
    const t = btns.find(x => /下一步|确认|创建|开启|开始经营|完成|开店|签约|提交/.test(x.textContent) && x.textContent.length < 24);
    if (t) { t.click(); return t.textContent.trim(); }
    return null;
  });
  await p.waitForTimeout(1800);
  console.log('step', i, '->', clicked);
  const started = await p.evaluate(() => { const n = document.getElementById('bottomNav'); return n && n.getBoundingClientRect().width > 0; });
  if (started && i > 2) break;
}
await p.waitForTimeout(3000);
console.log('nav:', JSON.stringify(await p.evaluate(() => { const n = document.getElementById('bottomNav'); if (!n) return null; const r = n.getBoundingClientRect(); return { w: Math.round(r.width), h: Math.round(r.height), x: Math.round(r.x), pos: getComputedStyle(n).position, dir: getComputedStyle(n).flexDirection }; })));
await p.screenshot({ path: '/tmp/v24-main.png', timeout: 60000 });
console.log('errors:', JSON.stringify(errs.slice(0, 4)));
await b.close();
