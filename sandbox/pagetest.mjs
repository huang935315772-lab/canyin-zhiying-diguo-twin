import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 160)));
await p.goto('https://huang935315772-lab.github.io/canyin-zhiying-diguo-twin/twin.html', { waitUntil: 'load', timeout: 120000 });
await p.waitForTimeout(75000);
const info = await p.evaluate(() => {
  const canvas = document.querySelector('#crFull canvas, .maplibregl-canvas');
  const cash = document.querySelector('#stCash')?.textContent || '';
  const brand = document.querySelector('.bt')?.textContent || '';
  return { canvas: !!canvas, cash, brand, title: document.title };
});
console.log(JSON.stringify(info));
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/desktop-shots/82-twin-pages.png', timeout: 60000 });
console.log('errors:', JSON.stringify(errs.slice(0, 5)));
await b.close();
