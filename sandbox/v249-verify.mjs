import { chromium } from 'playwright';
const errs=[], cerrs=[];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => errs.push(e.message.slice(0,200)));
page.on('console', m => { if (m.type()==='error' && !/winlights|mallglow|cars-glow/.test(m.text())) cerrs.push(m.text().slice(0,200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 60000 });
await page.waitForTimeout(6000);
const r = await page.evaluate(() => ({
  ver: (typeof TWIN_GAME_VERSION !== 'undefined') ? TWIN_GAME_VERSION : null,
  title: document.title,
  bank: !!(GAME.mut.bank && GAME.mut.bank.lineAdjustApply && GAME.mut.bank.factorSell && GAME.mut.bank.applyGreenLoan),
  hr: !!(GAME.mut.hrV249 && GAME.mut.hrV249.adoptBands && GAME.mut.hrV249.holdCalibration),
  dg: !!(GAME.mut.digital && GAME.mut.digital.startEquip && GAME.mut.digital.assessSite),
  legacy: !!(GAME.mut.strategy && GAME.mut.strategy.deployExpand && GAME.mut.strategy.deployKitchen),
  esg: (typeof bankEsgRating === 'function') ? bankEsgRating().rating : null,
  dgHTML: (typeof digitalHTML === 'function') ? digitalHTML().length : 0,
  hrHTML: (typeof EMP3UI !== 'undefined' && EMP3UI.hrV249HTML) ? EMP3UI.hrV249HTML().length : 0,
}));
console.log(JSON.stringify(r));
await page.screenshot({ path: '/home/hatch/workspace/v249-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageerrors', errs.length, errs.slice(0,3));
console.log('consoleerrors', cerrs.length, cerrs.slice(0,3));
await browser.close();
