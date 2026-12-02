import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(1800);
await p.evaluate(() => { document.querySelector('[data-v="stores"]').click(); });
await p.waitForTimeout(400);
await p.evaluate(() => { [...document.querySelectorAll('.seg button')].find(x => x.dataset.seg === 'live').click(); });
await p.waitForTimeout(400);
const info = await p.evaluate(() => ({
  vStoresClass: document.getElementById('v-stores').className,
  vHomeClass: document.getElementById('v-home').className,
  segLive: document.getElementById('seg-live').style.display,
  segLiveClass: document.getElementById('seg-live').className
}));
console.log(JSON.stringify(info));
await b.close();
