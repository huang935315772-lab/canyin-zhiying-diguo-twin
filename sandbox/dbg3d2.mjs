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
const info = await p.evaluate(() => {
  const cv = document.querySelector('#gl canvas');
  return { canvas: !!cv, w: cv?.width, h: cv?.height, glRect: document.getElementById('gl').getBoundingClientRect().toJSON() };
});
console.log(JSON.stringify(info));
await b.close();
