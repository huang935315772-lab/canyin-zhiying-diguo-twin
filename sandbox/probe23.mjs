import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 150)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.__SIM === 'object', null, { timeout: 90000 });
await p.evaluate(() => document.querySelector('#imDock [data-scene="store"]').click());
const snap = () => p.evaluate(() => {
  const S = window.__SIM;
  const fmt = a => a.map(x => x.state + (x.table ? '@T' : '') + (x.arrived === false ? '/!arr' : '')).join(',');
  return 'cust[' + fmt(S.customers) + '] chefs[' + S.chefs.map(c => c.state + ' w' + (c.wait ?? 0).toFixed(1) + ' arr:' + c.arrived + ' tgt:' + (c.target ? c.target.x.toFixed(1) + ',' + c.target.z.toFixed(1) : '-') + ' pos:' + c.mesh.position.x.toFixed(1) + ',' + c.mesh.position.z.toFixed(1)).join(' | ') + '] wait[' + fmt(S.waiters) + '] kq:' + S.kitchenQueue.length + ' rd:' + S.readyDishes.length + ' served:' + S.served;
});
for (let i = 0; i < 8; i++) { await p.waitForTimeout(5000); console.log('t+' + (i + 1) * 5 + 's', await snap()); }
await b.close();
