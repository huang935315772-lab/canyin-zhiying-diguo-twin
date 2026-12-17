import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3200);
const boot = await p.evaluate(() => ({
  sceneMode: document.body.classList.contains('scene-mode'),
  navVisible: getComputedStyle(document.getElementById('nav')).display,
  dockBtns: document.querySelectorAll('#imDock button').length
}));
console.log('boot:', JSON.stringify(boot));
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw15-scene.png' });
// open finance center sheet
await p.evaluate(() => { [...document.querySelectorAll('#imDock button')].find(x => x.dataset.center === 'finance').click(); });
await p.waitForTimeout(1200);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw15-finance.png' });
const fin = await p.evaluate(() => ({
  sheetOn: document.getElementById('centerSheet').classList.contains('on'),
  viewInSheet: !!document.querySelector('#csBody #v-finance'),
  chartCanvas: !!document.querySelector('#csBody #v-finance canvas')
}));
console.log('finance sheet:', JSON.stringify(fin));
// switch to store scene (sheet should close)
await p.evaluate(() => { [...document.querySelectorAll('#imDock button')].find(x => x.dataset.scene === 'store').click(); });
await p.waitForTimeout(1000);
const st = await p.evaluate(() => ({
  sheetOn: document.getElementById('centerSheet').classList.contains('on'),
  finBackHome: !!document.querySelector('#main #v-finance'),
  storeInStage: !!document.querySelector('#hqStage canvas')
}));
console.log('store switch:', JSON.stringify(st));
for (let i = 0; i < 5; i++) { await p.waitForTimeout(700); await p.evaluate(() => window.scrollBy(0, 0)); }
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw15-store.png' });
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
