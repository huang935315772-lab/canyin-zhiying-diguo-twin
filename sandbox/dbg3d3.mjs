import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 160)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(1500);
await p.evaluate(() => { document.querySelector('[data-v="stores"]').click(); });
await p.waitForTimeout(400);
await p.evaluate(() => { [...document.querySelectorAll('.seg button')].find(x => x.dataset.seg === 'live').click(); });
await p.waitForTimeout(6000);
const info = await p.evaluate(() => ({
  probe: window.__probe?.(), frames: window.__frames, tickErr: window.__tickErr,
  agents: window.__agents?.map(a => [a.n || a.role, a.state, a.mesh.position.x.toFixed(1), a.mesh.position.z.toFixed(1), a.mesh.visible])
}));
console.log(JSON.stringify(info, null, 1));
await b.close();
