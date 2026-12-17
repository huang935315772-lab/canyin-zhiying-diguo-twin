import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 120)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForFunction(() => typeof window.CITY3D === 'object' && typeof window.HQ3D === 'object', null, { timeout: 90000 });
await p.waitForTimeout(2000);
await p.evaluate(() => window.CITY3D.open({ province: '新疆维吾尔自治区', city: '乌鲁木齐市', status: 'ing', stores: [], rev: 0, score: 52 }));
await p.waitForTimeout(1500);
for (const [x, y, z, tag] of [[-18.5, 0.3, -3.6, 'cand0-lot'], [-18.5, 1.5, -3.6, 'cand0-board'], [18.5, 0.3, 7.4, 'cand1-lot'], [0.5, 0.3, 18.5, 'cand2-lot']]) {
  const pt = await p.evaluate(([x, y, z]) => window.CITY3D.project(x, y, z), [x, y, z]);
  await p.mouse.click(pt.x, pt.y);
  await p.waitForTimeout(350);
  const t = await p.evaluate(() => document.getElementById('citySheet').classList.contains('on') ? document.getElementById('citySheet').innerText.replace(/\n/g, ' ').slice(0, 60) : '(closed)');
  console.log(tag, '->', t);
  await p.evaluate(() => document.getElementById('citySheet').classList.remove('on'));
}
await b.close();
