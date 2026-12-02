import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 120)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITY3D === 'object' && typeof window.HQ3D === 'object', null, { timeout: 90000 });
await p.waitForTimeout(2000);
await p.evaluate(() => { window.CITY3D.open({ province: '新疆维吾尔自治区', city: '乌鲁木齐市', status: 'ing', stores: [], rev: 0, score: 52 }); window.CITY3D.setOrbit({ theta: -2.35, phi: 0.85, radius: 38, tx: -12, tz: -2 }); });
await p.waitForTimeout(1200);
const res = await p.evaluate(() => {
  const pt = window.CITY3D.project(-18.5, 0.8, -3.6);
  const stage = document.getElementById('cityStage');
  const opts = { bubbles: true, clientX: pt.x, clientY: pt.y, pointerId: 99 };
  stage.dispatchEvent(new PointerEvent('pointerdown', opts));
  stage.dispatchEvent(new PointerEvent('pointerup', opts));
  return { pt, sheetOn: document.getElementById('citySheet').classList.contains('on'), sheet: document.getElementById('citySheet').innerText.replace(/\n/g, ' ').slice(0, 80), target: document.elementFromPoint(pt.x, pt.y)?.id || document.elementFromPoint(pt.x, pt.y)?.tagName };
});
console.log(JSON.stringify(res, null, 1));
await b.close();
