import { chromium } from 'playwright';
const dir = '/tmp/persist-profile';
async function session(buy) {
  const ctx = await chromium.launchPersistentContext(dir, { viewport: { width: 390, height: 844 }, args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
  const p = ctx.pages()[0] || await ctx.newPage();
  const errs = [];
  p.on('pageerror', e => errs.push(e.message.slice(0, 90)));
  await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
  await p.waitForTimeout(2800);
  if (buy) {
    await p.evaluate(() => { document.querySelectorAll('#ashop .buybtn')[7].click(); }); // server rack
    await p.waitForTimeout(400);
    await p.evaluate(() => { document.querySelectorAll('#ashop .buybtn')[10].click(); }); // projector
    await p.waitForTimeout(400);
  }
  const stats = await p.evaluate(() => ({
    score: document.getElementById('ascore').textContent,
    assets: document.getElementById('aassets').textContent,
    badges: document.querySelectorAll('#ashop .owned').length
  }));
  await ctx.close();
  return { stats, errs };
}
console.log('session1 (buy):', JSON.stringify(await session(true)));
console.log('session2 (reload):', JSON.stringify(await session(false)));
