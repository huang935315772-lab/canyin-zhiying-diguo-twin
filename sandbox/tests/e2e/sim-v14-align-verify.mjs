import { chromium } from 'playwright';

const BASE = 'http://127.0.0.1:8896/';
async function run(browser, file, viewport) {
  const ctx = await browser.newContext({ viewport });
  const page = await ctx.newPage();
  const errors = [];
  page.on('pageerror', e => errors.push(e.message.slice(0, 200)));
  await page.goto(BASE + file, { waitUntil: 'load', timeout: 60000 });
  await page.waitForFunction(() => typeof SIM !== 'undefined' && typeof GAME !== 'undefined', null, { timeout: 30000 });
  await page.waitForTimeout(1500);
  const start = await page.evaluate(() => ({ day: SIM.day, seed: SIM.seed, cash: GAME.state.money.cash, aggN: SIM.aggStores().length }));
  // fast-forward 33 days in chunks
  for (let i = 0; i < 33; i++) {
    await page.evaluate(() => SIM.tick(1440));
  }
  const out = await page.evaluate(() => {
    const r = {};
    r.day = SIM.day;
    r.sim2Agg = (GAME.state.sim2 && GAME.state.sim2.aggStores) ? GAME.state.sim2.aggStores.length : -1;
    r.aggBatches = SIM._aggBatches.length;
    r.tierB_agg = (SIM._tierB || []).filter(e => e.kind === 'agg.batch').length;
    const ls = SIM.lastSettle;
    r.lastSettle = ls ? { day: ls.day, rev: ls.rev, profit: ls.profit, n: ls.perStore.length, aggN: ls.perStore.filter(x => x.agg).length } : null;
    // agg store: rev == sum of batches (cents)
    const agg1 = SIM.aggStores()[0];
    const batches = SIM.aggBatchesFor(ls.day, agg1.id);
    r.aggCheck = { store: agg1.id, batches: batches.length, batchSumC: batches.reduce((n, e) => n + e.payload.amountC, 0), settleRevC: (ls.perStore.find(x => x.storeId === agg1.id) || {}).revC };
    // journalDaily rev_store alignment (cents)
    const jd = GAME.state.money.journalDaily[ls.day];
    r.journalRevStoreInC = jd && jd.byAcct.rev_store ? jd.byAcct.rev_store.inC : null;
    r.settleRevC = Math.round(ls.rev * 100);
    // payroll
    r.slips = SIM.payroll.slips.map(s => ({ id: s.id, status: s.status, totalCostC: s.totalCostC }));
    r.journalLabor = GAME.state.money.journal.filter(j => j.acct === 'labor').map(j => ({ amountC: j.amountC, bizRef: j.bizRef }));
    const emp = SIM.data.emps()[0];
    r.payrollNetSample = emp ? { id: emp.id, net: SIM.payrollNetFor(emp.id), deposit: emp.deposit } : null;
    r.depositSum = SIM.data.emps().reduce((n, e) => n + (e.deposit || 0), 0);
    r.ledgerVerify = (typeof LEDGER !== 'undefined') ? LEDGER.verify() : null;
    // finreport current month via twin UI fn if present
    try {
      const ym = SIM._taxYm(SIM.day);
      const rows = (typeof finLedgerMonths === 'function') ? finLedgerMonths(ym.y, ym.ym) : null;
      const cur = rows ? rows.find(x => x.ym === ym.ym) : null;
      r.fin = cur ? { ym: cur.ym, revC: cur.revC, netC: cur.netC, source: cur.source, nan: [cur.revC, cur.netC].some(v => typeof v !== 'number' || isNaN(v)) } : { ym: ym.ym, missing: true };
    } catch (e) { r.fin = { err: e.message }; }
    // portraits
    r.portrait = { fn: typeof portraitImg === 'function', sample: (typeof portraitImg === 'function') ? portraitImg(SIM.data.emps()[0] || {}, 24).slice(0, 80) : '' };
    r.cash = GAME.state.money.cash;
    return r;
  });
  await ctx.close();
  return { file, errors, start, out };
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const pc = await run(browser, 'twin.html', { width: 1440, height: 900 });
console.log(JSON.stringify(pc, null, 1));
const mb = await run(browser, 'mobile.html', { width: 900, height: 420 });
console.log(JSON.stringify(mb, null, 1));
await browser.close();
