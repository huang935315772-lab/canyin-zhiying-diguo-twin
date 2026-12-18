import { chromium } from 'playwright';
const BASE = 'http://127.0.0.1:8896/';
async function run(browser, file, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
  await page.goto(BASE + file, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => typeof SIM !== 'undefined' && typeof GAME !== 'undefined', null, { timeout: 30000 });
  await page.waitForTimeout(1000);
  const out = await page.evaluate(() => {
    const r = { startDay: SIM.day, seed: SIM.seed };
    SIM.data.addCash(50000000, 'misc', { type: 'verify-fund' }); // 注资验证发薪成功路径（走总账，不直改现金）
    r.cashAfterFund = GAME.state.money.cash;
    let lastD = SIM.lastSettle ? SIM.lastSettle.day : -1;
    let captured = null, payroll = null;
    for (let i = 0; i < 4000; i++) {
      SIM.tick(30);
      const ls = SIM.lastSettle;
      if (ls && ls.day !== lastD) {
        lastD = ls.day;
        if (!captured) {
          const jd = (GAME.state.money.journalDaily || {})[ls.day + 1];
          const ba = jd ? (jd.byAcct || {}) : {};
          captured = {
            settleDay: ls.day, rev: ls.rev, revC: Math.round(ls.rev * 100),
            journalRevStoreInC: ba.rev_store ? ba.rev_store.inC : null,
            journalRentOutC: ba.rent ? ba.rent.outC : null,
            sumRentC: ls.perStore.reduce((n, x) => n + x.rentC, 0),
            journalFoodOutC: ba.food ? ba.food.outC : null,
            sumFoodC: ls.perStore.reduce((n, x) => n + x.foodC, 0),
            perStoreN: ls.perStore.length, aggN: ls.perStore.filter(x => x.agg).length,
          };
        }
      }
      if (!payroll && SIM.payroll.slips.length && SIM.payroll.slips[0].status === '已发') {
        const sl = SIM.payroll.slips[0];
        const lab = GAME.state.money.journal.filter(j => j.acct === 'labor');
        payroll = {
          slipId: sl.id, status: sl.status, totalCostC: sl.totalCostC, slipsCount: SIM.payroll.slips.length,
          journalLabor: lab.map(j => ({ amountC: j.amountC, type: j.bizRef && j.bizRef.type, id: j.bizRef && j.bizRef.id })),
          depositSum: SIM.data.emps().reduce((n, e) => n + (e.deposit || 0), 0),
          netSample: (() => { const e = SIM.data.emps()[0]; return e ? { id: e.id, net: SIM.payrollNetFor(e.id) } : null; })(),
        };
      }
      if (captured && payroll && SIM.day > lastD + 1) break;
    }
    r.endDay = SIM.day; r.captured = captured; r.payroll = payroll;
    r.ledgerVerify = LEDGER.verify();
    return r;
  });
  await ctx.close();
  return { file, errors, out };
}
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
console.log(JSON.stringify(await run(browser, 'twin.html', { width: 1440, height: 900 }), null, 1));
console.log(JSON.stringify(await run(browser, 'mobile.html', { width: 900, height: 420 }), null, 1));
await browser.close();
