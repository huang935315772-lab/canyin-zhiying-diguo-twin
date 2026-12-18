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
    paceRival: typeof paceRivalFactor, paceEvent: typeof paceEventFactor, paceSpeed: typeof paceSpeedFactor,
    guideTick253: typeof guideV253Tick, mrTick253: typeof monthreportV253Tick, mrRefresh: typeof monthreportRefresh,
    bankEarly: typeof bankPaySupplierEarly, bankAcquire: typeof bankSignAcquire,
    mutBankAcquire: typeof ((GAME.mut.bank||{}).signAcquire), selBankAcquire: typeof ((GAME.sel||{}).bankAcquire),
    mutKitchenEarly: typeof ((GAME.mut.kitchen||{}).payPayableEarly),
    selPayables: typeof ((GAME.sel||{}).kitchenPayables)
  },
  factors: { rival: paceRivalFactor(), event: paceEventFactor(), speed: paceSpeedFactor() },
  earlyNoArg: bankPaySupplierEarly(),
  saveInfo: (typeof twinSaveManual === 'function') ? 'hasSave' : 'noSave'
}));
console.log(JSON.stringify(r, null, 1));
await page.evaluate(() => { if (typeof twinSaveManual === 'function') twinSaveManual(); });
await page.waitForTimeout(1500);
const toast = await page.evaluate(() => document.body.innerText.includes('进度已保存'));
console.log('saveToast', toast);
await page.screenshot({ path: '/home/hatch/workspace/v253-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageerrors', errs.length, errs); console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
