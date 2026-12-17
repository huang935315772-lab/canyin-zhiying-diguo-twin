import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('response', r => { if (r.status() >= 400) console.log('[404]', r.url()); });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 150)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(4000);
const info = await p.evaluate(() => ({
  HQ3D: typeof window.HQ3D, STORE3D: typeof window.STORE3D,
  canvases: document.querySelectorAll('canvas').length,
  stageKids: document.getElementById('hqStage').childElementCount,
  hqglKids: document.getElementById('hqgl').childElementCount
}));
console.log(JSON.stringify(info));
await b.close();
