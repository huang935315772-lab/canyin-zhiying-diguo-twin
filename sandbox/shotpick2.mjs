import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 100)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2200);
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
await p.waitForTimeout(500);
await p.tap('#hqEnter');
await p.waitForTimeout(1200);
const cnt = await p.evaluate(() => window.__peopleCount());
console.log('people registered:', cnt);
// synthetic pointer tap on the canvas at receptionist spot
const res = await p.evaluate(() => {
  const el = document.querySelector('#hqStage canvas');
  const r = el.getBoundingClientRect();
  const x = r.left + r.width * 0.385, y = r.top + r.height * 0.72;
  const opts = { clientX: x, clientY: y, pointerId: 7, bubbles: true };
  el.dispatchEvent(new PointerEvent('pointerdown', opts));
  el.dispatchEvent(new PointerEvent('pointerup', opts));
  return { x: Math.round(x), y: Math.round(y) };
});
await p.waitForTimeout(700);
const sheet = await p.evaluate(() => document.getElementById('hqSheet').classList.contains('on') ? document.getElementById('hqSheet').innerText.slice(0, 70) : 'NO SHEET');
console.log('synthetic tap at', JSON.stringify(res), '→ sheet:', sheet);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw12-pick.png' });
await b.close();
