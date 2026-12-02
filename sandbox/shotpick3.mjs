import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 90)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2200);
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(500);
await p.tap('#hqEnter');
await p.waitForTimeout(1200);
for (const [fx, fy] of [[0.5, 0.45], [0.385, 0.8], [0.6, 0.35]]) {
  const txt = await p.evaluate(([fx, fy]) => {
    const el = document.querySelector('#hqStage canvas');
    const r = el.getBoundingClientRect();
    window.__pick(r.left + r.width * fx, r.top + r.height * fy);
    const sh = document.getElementById('hqSheet');
    return sh.classList.contains('on') ? sh.innerText.slice(0, 44).replace(/\n/g, ' ') : 'NO SHEET';
  }, [fx, fy]);
  console.log(`pick(${fx},${fy}) →`, txt);
}
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw12-pick.png' });
await b.close();
