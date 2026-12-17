import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 150)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.__SIM === 'object', null, { timeout: 90000 });
await p.evaluate(() => document.querySelector('#imDock [data-scene="store"]').click());
const snap = () => p.evaluate(() => {
  const S = window.__SIM;
  return 'cust[' + S.customers.map(c => c.state).join(',') + '] chefs[' + S.chefs.map(c => c.state + '/w' + (c.wait ?? 0).toFixed(0)).join(',') + '] wait[' + S.waiters.map(w => w.state + (w.busy ? '/busy' : '')).join(',') + '] kq:' + S.kitchenQueue.length + ' rd:' + S.readyDishes.length + ' served:' + S.served;
});
for (let i = 0; i < 40; i++) {
  await p.screenshot({ path: '/tmp/pump.png' }); // force a rendered frame in headless
  await p.waitForTimeout(420);
  if (i % 5 === 4) console.log('t+' + (i + 1) * 0.45 + 's', await snap());
  const s = await p.evaluate(() => window.__SIM.served);
  if (s >= 2) { console.log('LOOP VERIFIED, served =', s, await snap()); break; }
}
await p.screenshot({ path: '../ui-framework/fw21-audit-final.png' });
await b.close();
