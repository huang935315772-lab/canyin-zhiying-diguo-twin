/* SIM V2 阶段 0 正式用例：总账恒等式 / evlog 落账 / 老档接管 / bridge 单次落账。
 * 由 sim2-ledger.selfcheck.mjs 固化而来（自检全过后转正，断言逐条对应，不放宽）。
 * 跑法：npx vitest run tests/unit/sim2-ledger.test.js */
import { describe, it, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (ctx, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });

/* 确定性 RNG（mulberry32），与自检同算法，保证复现 */
function rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

describe('阶段0 总账恒等式（随机业务序列）', () => {
  it('opening 接管：openingC == 种子现金×100 且首条为 amountC=0 的 opening 记录', () => {
    const g = createGame();
    load(g, 'ledger.js');
    ev(g, 'LEDGER.ensure()');
    expect(ev(g, 'GAME.state.money.openingC')).toBe(1266570000);
    expect(ev(g, `GAME.state.money.journal.length === 1 && GAME.state.money.journal[0].acct === 'opening' && GAME.state.money.journal[0].amountC === 0`)).toBe(true);
  });

  it('240 步随机 spend/earn/借/还/计息/直写/直 post 后 cash == openingC + Σjournal 逐分成立', () => {
    const g = createGame();
    load(g, 'ledger.js');
    const r = rng(20261205);
    ev(g, 'LEDGER.ensure()');
    const ACCTS = ['rev_store', 'food', 'labor', 'rent', 'tax', 'capex', 'refund', 'misc'];
    for (let i = 0; i < 240; i++) {
      const pick = r();
      const amt = 1 + Math.floor(r() * 50000);
      if (pick < 0.35) {
        ev(g, `GAME.mut.money.earn(${amt}, '自检入账', { acct: '${ACCTS[Math.floor(r() * ACCTS.length)]}', bizRef: { type: 'selfcheck', id: ${i} }, memo: 'rnd' })`);
      } else if (pick < 0.65) {
        ev(g, `GAME.mut.money.spend(${amt}, '自检支出')`);
      } else if (pick < 0.75) {
        ev(g, `GAME.mut.money.borrowOp385(${amt})`);
      } else if (pick < 0.85) {
        ev(g, `GAME.mut.money.repay(${amt})`);
      } else if (pick < 0.92) {
        ev(g, `GAME.mut.time.advanceDays(3); GAME.mut.money.accrueOp385Interest()`);
      } else if (pick < 0.96) {
        ev(g, `GAME_CASH = GAME_CASH + ${Math.floor(r() * 2000) - 1000}`);
      } else {
        ev(g, `LEDGER.post({ acct: 'rev_dlv', amountC: ${Math.floor(r() * 200000) - 100000}, bizRef: { type: 'selfcheck', id: 'dlv' }, memo: 'direct post' })`);
      }
      if (i % 60 === 59) expect(ev(g, 'LEDGER.verify().ok')).toBe(true);
    }
    expect(ev(g, 'LEDGER.verify().ok')).toBe(true);
    expect(ev(g, `
      Math.round(GAME.state.money.cash * 100) === GAME.state.money.openingC + (GAME.state.money.journalDroppedC || 0) +
      GAME.state.money.journal.reduce((n, e) => n + e.amountC, 0)`)).toBe(true);
    expect(ev(g, `
      Object.values(GAME.state.money.journalDaily).reduce((n, d) => n + d.inC - d.outC, 0) ===
      GAME.state.money.journal.reduce((n, e) => n + e.amountC, 0)`)).toBe(true);
    expect(ev(g, 'SIM2.balanceAt(GAME.state.time.day)')).toBe(Math.round(ev(g, 'GAME.state.money.cash') * 100));
  });

  it('科目落账：无 opts 旧调用落 misc/legacy；borrowOp385/repay/计息分别落 loan_in/loan_out/interest；seq 唯一递增', () => {
    const g = createGame();
    load(g, 'ledger.js');
    const r = rng(20261205);
    ev(g, 'LEDGER.ensure()');
    const ACCTS = ['rev_store', 'food', 'labor', 'rent', 'tax', 'capex', 'refund', 'misc'];
    for (let i = 0; i < 240; i++) {
      const pick = r();
      const amt = 1 + Math.floor(r() * 50000);
      if (pick < 0.35) ev(g, `GAME.mut.money.earn(${amt}, 'x', { acct: '${ACCTS[Math.floor(r() * ACCTS.length)]}', bizRef: { type: 'selfcheck', id: ${i} } })`);
      else if (pick < 0.65) ev(g, `GAME.mut.money.spend(${amt}, 'x')`);
      else if (pick < 0.75) ev(g, `GAME.mut.money.borrowOp385(${amt})`);
      else if (pick < 0.85) ev(g, `GAME.mut.money.repay(${amt})`);
      else if (pick < 0.92) ev(g, `GAME.mut.time.advanceDays(3); GAME.mut.money.accrueOp385Interest()`);
      else if (pick < 0.96) ev(g, `GAME_CASH = GAME_CASH + ${Math.floor(r() * 2000) - 1000}`);
      else ev(g, `LEDGER.post({ acct: 'rev_dlv', amountC: ${Math.floor(r() * 200000) - 100000}, bizRef: { type: 'selfcheck', id: 'dlv' } })`);
    }
    expect(ev(g, `GAME.state.money.journal.some(e => e.acct === 'misc' && e.bizRef && e.bizRef.type === 'legacy')`)).toBe(true);
    expect(ev(g, `['loan_in', 'loan_out', 'interest'].every(a => GAME.state.money.journal.some(e => e.acct === a))`)).toBe(true);
    expect(ev(g, `(() => { const js = GAME.state.money.journal; for (let i = 1; i < js.length; i++) if (!(js[i].seq > js[i - 1].seq)) return false; return true; })()`)).toBe(true);
    const snap = ev(g, 'SIM2.snapshot()');
    expect(!!snap).toBe(true);
    expect(ev(g, 'GAME.state.sim2.snapshots.length')).toBeLessThanOrEqual(5);
  });
});

describe('阶段0 evlog 落账覆盖', () => {
  it('dispatch 数 == evlog 新增数；事件带 seq>0/causeSeq 且显式 causeSeq 被保留', () => {
    const g = createGame();
    load(g, 'ledger.js');
    load(g, 'sim.js');
    ev(g, 'SIM.reset(); SIM.bind()');
    ev(g, `SIM.handlers['selfcheck.ping'] = function () {};`);
    const before = ev(g, 'GAME.state.evlog.length');
    for (let i = 0; i < 7; i++) ev(g, `SIM.schedule({ day: SIM.day, min: SIM.min, kind: 'selfcheck.ping', payload: { i: ${i} } })`);
    ev(g, `SIM.schedule({ day: SIM.day, min: SIM.min, kind: 'selfcheck.unknown' })`);
    ev(g, `SIM.schedule({ day: SIM.day, min: SIM.min, kind: 'selfcheck.ping', causeSeq: 42, payload: {} })`);
    const fired = ev(g, 'SIM.runDue()');
    expect(fired).toBe(9);
    expect(ev(g, 'GAME.state.evlog.length') - before).toBe(fired);
    expect(ev(g, `GAME.state.evlog.slice(${before}).every(e => e.seq > 0 && typeof e.causeSeq === 'number')`)).toBe(true);
    expect(ev(g, `GAME.state.evlog.some(e => e.causeSeq === 42)`)).toBe(true);
    expect(ev(g, `
      (() => { const id = SIM.schedule({ day: SIM.day + 1, min: 0, kind: 'selfcheck.ping' });
        const e = SIM.queue.find(x => x.id === id); return e && e.seq > 0 && e.causeSeq === 0; })()`)).toBe(true);
    expect(ev(g, `
      (() => { const e2 = SIM._ev('store.pay', 1, { count: 1, amountC: 100 }); return e2.seq > 0; })()`)).toBe(true);
  });
});

describe('阶段0 老存档接管', () => {
  it('无 journal/evlog/sim2 的老档形状：spend/earn 不崩、openingC 按接管现金、恒等式成立、新域懒补齐', () => {
    const g = createGame();
    load(g, 'ledger.js');
    ev(g, `
      delete GAME.state.money.journal; delete GAME.state.money.journalDaily;
      delete GAME.state.money.openingC; delete GAME.state.money.journalDroppedC;
      delete GAME.state.evlog; delete GAME.state.sim2;
      GAME.state.money.cash = 123456;`);
    expect(() => {
      ev(g, `GAME.mut.money.spend(10000, '老档首笔支出')`);
      ev(g, `GAME.mut.money.earn(5000, '老档首笔入账', { acct: 'rev_store' })`);
    }).not.toThrow();
    expect(ev(g, 'GAME.state.money.openingC')).toBe(12345600);
    expect(ev(g, 'LEDGER.verify().ok')).toBe(true);
    expect(ev(g, `Array.isArray(GAME.state.evlog) && GAME.state.sim2 && typeof GAME.state.sim2.seqNext === 'number'`)).toBe(true);
  });
});

describe('阶段0 bridge 包装叠加', () => {
  it('v24 拦截时 addCash 不落账；非 v24 经包装只落账一次且恒等式成立', () => {
    const g = createGame();
    load(g, 'ledger.js');
    load(g, 'sim.js');
    load(g, 'bridge.js');
    ev(g, 'seedTalent()');
    ev(g, 'SIM.reset(); SIM.bind()');
    ev(g, `
      globalThis.__CITIES = [{ id: 'guangzhou', name: '广州', regionId: 'south', lng: 113.26, lat: 23.13 }];
      globalThis.__ZONES = [{ id: 'hub', name: '交通枢纽' }];
      globalThis.__G = { day: 214, cash: 300000, debt: 150000, brandName: '行无疆', companyName: '行无疆餐饮管理有限公司', companyFounded: true, modelId: 'fastfood',
        stores: [{ id: 'st_a', name: '广州 1号店（交通枢纽）', zoneId: 'hub', area: 200, renoId: 'standard', regionId: 'south', cityId: 'guangzhou', open: true, closedForever: false, suspendedDays: 0, renoDaysLeft: 0, leaseDaysLeft: 90, dailyRent: 4400, rating: 4.3, hygieneScore: 82, sopScore: 80, morale: 76, employees: [{}], lastDay: { revenue: 7182, netProfit: 231, orders: 210 }, totalProfit: 12000, monthRev: 200000, monthProfit: 8000 }],
        totals: { monthRev: 120000, monthProfit: 15000, monthHqCost: 5000, lastDayHqCost: 1200, monthBd: { food: 43000, labor: 28000, rent: 15000, plat: 9000, deprTax: 5000, hqInt: 5000 }, monthlyReports: [] } };
      globalThis.__RT = { minute: 630, speed: 1, running: true };
      globalThis.__installRes = Bridge.install(GAME, SIM, {
        getG: function () { return globalThis.__G; },
        getRt: function () { return globalThis.__RT; },
        CITIES: globalThis.__CITIES, ZONES: globalThis.__ZONES,
        createStoreObj: function (o) { return null; },
        advanceDays: function () {},
        setSpeed: function () {}, pause: function () {}, resume: function () {}
      });`);
    expect(ev(g, '__installRes.ok')).toBe(true);
    expect(ev(g, 'SIM.v24')).toBe(true);
    const jlen0 = ev(g, 'GAME.state.money.journal ? GAME.state.money.journal.length : 0');
    const cash0 = ev(g, '__G.cash');
    expect(ev(g, 'SIM.data.addCash(5000)')).toBe(0);
    expect(ev(g, '__G.cash')).toBe(cash0);
    expect(ev(g, 'GAME.state.money.journal.length')).toBe(jlen0);
    ev(g, 'SIM.v24 = false');
    expect(ev(g, 'SIM.data.addCash(5000)')).toBe(5000);
    expect(ev(g, '__G.cash')).toBe(cash0 + 5000);
    expect(ev(g, `
      GAME.state.money.journal.filter(e => e.memo === 'SIM.data.addCash').length === 1 &&
      GAME.state.money.journal[GAME.state.money.journal.length - 1].amountC === 500000 &&
      LEDGER.verify().ok`)).toBe(true);
  });
});
