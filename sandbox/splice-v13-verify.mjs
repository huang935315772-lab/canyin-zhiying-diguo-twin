import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [];
p.on('pageerror', e => errs.push(e.message.slice(0, 200)));
await p.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 90000 });
await p.waitForTimeout(16000);
const r1 = await p.evaluate(() => ({
  flags: {
    CREDIT_READY: typeof CREDIT_READY !== 'undefined' ? CREDIT_READY : 'undef',
    RIVALS_READY: typeof RIVALS_READY !== 'undefined' ? RIVALS_READY : 'undef',
    CUST_READY: typeof CUST_READY !== 'undefined' ? CUST_READY : 'undef',
    DISH_READY: typeof DISH_READY !== 'undefined' ? DISH_READY : 'undef',
    CAP_READY: typeof CAP_READY !== 'undefined' ? CAP_READY : 'undef',
    VAL_READY: typeof VAL_READY !== 'undefined' ? VAL_READY : 'undef',
  },
  fns: {
    bankFinanceHome: typeof bankFinanceHome,
    creditCenterHome: typeof creditCenterHome,
    valRenderReportPage: typeof valRenderReportPage,
    capCapitalHome: typeof capCapitalHome,
    dishPanelHTML: typeof dishPanelHTML,
    rivalIntelHTML: typeof rivalIntelHTML,
  },
  stateKeys: (typeof GAME !== 'undefined' && GAME.state) ? ['credit','bank','rivals','customers','dishes','capital','valuation'].map(k => k + '=' + (GAME.state[k] === null ? 'null' : typeof GAME.state[k])).join(',') : 'no GAME',
}));
console.log('LOAD:', JSON.stringify(r1));
console.log('pageerrors after load:', errs.length, JSON.stringify(errs.slice(0, 5)));
const before = errs.length;
const r2 = await p.evaluate(() => {
  try { SIM.tick(1440); return 'tick ok, day=' + (typeof GAME !== 'undefined' ? GAME.state.time.day : '?'); }
  catch (e) { return 'tick threw: ' + e.message; }
});
await p.waitForTimeout(2500);
console.log('FF1DAY:', r2);
console.log('pageerrors after ff:', errs.length - before, JSON.stringify(errs.slice(before, before + 5)));
// click capital nav + hq fin tabs smoke
const r3 = await p.evaluate(() => {
  const btns = [...document.querySelectorAll('#rail button')];
  const cap = btns.find(x => x.textContent.includes('资本市场'));
  if (cap) { cap.click(); return 'capital nav clicked'; }
  return 'capital nav NOT FOUND among ' + btns.length;
});
await p.waitForTimeout(2500);
console.log('NAV:', r3, 'pageerrors total:', errs.length, JSON.stringify(errs.slice(0, 8)));
await b.close();
