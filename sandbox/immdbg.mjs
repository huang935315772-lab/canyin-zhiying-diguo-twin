import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('[err]', e.message.slice(0, 130)));
p.on('console', m => { if (m.type() === 'error') console.log('[console]', m.text().slice(0, 130)); });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2600);
const info = await p.evaluate(() => {
  const btn = [...document.querySelectorAll('#imDock button')].find(x => x.dataset.panel === 'assets');
  btn.click();
  return {
    ASSETS: typeof window.ASSETS, HQ3D: typeof window.HQ3D, STORE3D: typeof window.STORE3D,
    panelOn: document.getElementById('imPanel').classList.contains('on'),
    panelLen: document.getElementById('imPanel').innerHTML.length
  };
});
console.log(JSON.stringify(info));
await b.close();
