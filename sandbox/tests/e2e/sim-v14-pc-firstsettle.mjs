import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errors = [];
page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
await page.goto('http://127.0.0.1:8896/twin.html', { waitUntil: 'load', timeout: 60000 });
await page.waitForFunction(() => typeof SIM !== 'undefined' && typeof GAME !== 'undefined', null, { timeout: 30000 });
await page.waitForTimeout(1000);
const out = await page.evaluate(() => {
  const before = SIM.lastSettle ? SIM.lastSettle.day : -1;
  for (let i = 0; i < 200; i++) {
    SIM.tick(30);
    const ls = SIM.lastSettle;
    if (ls && ls.day !== before) {
      const jd = (GAME.state.money.journalDaily || {})[ls.day + 1];
      const ba = jd ? (jd.byAcct || {}) : {};
      return { settleDay: ls.day, rev: ls.rev, revC: Math.round(ls.rev * 100), journalRevStoreInC: ba.rev_store ? ba.rev_store.inC : null, rentEq: (ba.rent ? ba.rent.outC : null) === ls.perStore.reduce((n, x) => n + x.rentC, 0), foodEq: (ba.food ? ba.food.outC : null) === ls.perStore.reduce((n, x) => n + x.foodC, 0), n: ls.perStore.length, aggN: ls.perStore.filter(x => x.agg).length };
    }
  }
  return { noSettle: true, day: SIM.day };
});
console.log(JSON.stringify({ errors, out }));
await browser.close();
