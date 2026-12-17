import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 110)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2600);
// enter immersive HQ
await p.evaluate(() => document.getElementById('hqgl').scrollIntoView({ block: 'center' }));
await p.tap('#hqEnter');
await p.waitForTimeout(1500);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw14-imhq.png' });
// open assets panel and buy a plant
await p.evaluate(() => { [...document.querySelectorAll('#imDock button')].find(x => x.dataset.panel === 'assets').click(); });
await p.waitForTimeout(700);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw14-assets.png' });
const cashBefore = await p.evaluate(() => document.getElementById('imCash').textContent);
await p.evaluate(() => { document.querySelector('#imPanel [data-buy="plant"]').click(); });
await p.waitForTimeout(600);
const cashAfter = await p.evaluate(() => document.getElementById('imCash').textContent);
console.log('cash:', cashBefore, '→', cashAfter);
// switch to store scene
await p.evaluate(() => { [...document.querySelectorAll('#imDock button')].find(x => x.dataset.scene === 'store').click(); });
for (let i = 0; i < 8; i++) { await p.waitForTimeout(800); await p.evaluate(() => window.scrollBy(0, 0)); }
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw14-store.png' });
const title = await p.evaluate(() => document.getElementById('imTitle').textContent);
console.log('title:', title);
// exit and check card mode restored
await p.evaluate(() => document.getElementById('hqExit').click());
await p.waitForTimeout(900);
const back = await p.evaluate(() => ({
  full: document.getElementById('hqFull').classList.contains('on'),
  hqInCard: !!document.querySelector('#hqgl canvas'),
  storeInCard: !!document.querySelector('#gl canvas')
}));
console.log('after exit:', JSON.stringify(back));
console.log('errors:', JSON.stringify(errs.slice(0, 3)));
await b.close();
