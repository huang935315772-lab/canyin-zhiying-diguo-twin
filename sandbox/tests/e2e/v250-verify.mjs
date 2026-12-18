import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [], cerrs = [];
page.on('pageerror', e => errs.push(e.message.slice(0,200)));
page.on('console', m => { if (m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(6000);
const r = await page.evaluate(() => ({
  ver: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null,
  title: document.title,
  entries: {
    annualHTML: typeof annualHTML, annualPrepare: typeof (GAME.mut.annual||{}).prepare,
    annualTick: typeof annualV250Tick, governanceHTML: typeof governanceHTML,
    gvBoard: typeof (GAME.mut.governance||{}).establishBoard, gvGate: typeof governanceMajorGate,
    gvEffect: typeof governanceFinanceEffect, csrHTML: typeof csrHTML,
    csrKitchen: typeof (GAME.mut.csr||{}).startKitchen, csrEffect: typeof csrStoreEffect,
    qaRecentFail: typeof (GAME.sel||{}).qaRecentFail,
    kitchenStars: typeof (GAME.sel||{}).kitchenFoodSafetyStars
  },
  htmlLens: {
    annual: (typeof annualHTML==='function') ? annualHTML().length : 0,
    governance: (typeof governanceHTML==='function') ? governanceHTML().length : 0,
    csr: (typeof csrHTML==='function') ? csrHTML().length : 0
  }
}));
console.log(JSON.stringify(r, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v250-live-main.png', timeout: 60000 });
console.log('pageerrors', errs.length, errs); console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
