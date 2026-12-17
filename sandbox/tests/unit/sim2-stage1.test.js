/* SIM V2 阶段 1 正式用例：门店事件化（详细店/聚合店事件溯源、零事件日、发薪单据、
 * 确定性、批次守恒）+ 七系统契约专项（expectedTraffic 同点乘入、settleDay foodC 并账、
 * lastSettle 形状、配送三接点、GAME.on('time') 四系统日界）。
 * 由 sim2-stage1.selfcheck.mjs 固化并升级为真实总账（ledger.js）口径，断言不放宽。
 * 跑法：npx vitest run tests/unit/sim2-stage1.test.js */
import { describe, it, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';
import { createSim2World } from './sim2-shadow.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (ctx, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });
const SIM_SRC = fs.readFileSync(path.join(SANDBOX, 'sim.js'), 'utf8');

describe('阶段1 事件溯源', () => {
  it('详细店营收 == Σ当日 store.pay（逐分）；聚合店营收 == Σ当日批次事件（逐分，每店 14 批）', () => {
    const g = createSim2World(42);
    ev(g, 'SIM.tick(1440)');
    ev(g, 'SIM.tick(1440)');
    expect(ev(g, 'SIM.day')).toBe(216);
    expect(ev(g, 'SIM.lastSettle.day')).toBe(215);
    const det = ev(g, 'SIM.lastSettle.perStore.filter(x => !x.agg)');
    const agg = ev(g, 'SIM.lastSettle.perStore.filter(x => x.agg)');
    expect(det.length).toBeGreaterThan(0);
    expect(agg.length).toBeGreaterThanOrEqual(60);
    for (const x of det) {
      const sum = ev(g, `SIM.payEventsFor(215, ${JSON.stringify(x.storeId)}).reduce((n,e)=>n+e.payload.amountC,0)`);
      expect(sum, x.store).toBe(x.revC);
    }
    for (const x of agg) {
      const bs = ev(g, `SIM.aggBatchesFor(215, ${JSON.stringify(x.storeId)})`);
      expect(bs.length, x.store).toBe(14);
      expect(bs.reduce((n, e) => n + e.payload.amountC, 0), x.store).toBe(x.revC);
      expect(bs.reduce((n, e) => n + e.payload.orders, 0), x.store).toBe(x.traffic);
    }
    expect(ev(g, 'SIM._invEvents.filter(e => e.day === 215).length')).toBeGreaterThan(0); // 库存按事件扣料
    expect(ev(g, 'LEDGER.verify().ok')).toBe(true);
  }, 60000);

  it('零事件日营收为 0（无公式兜底）', () => {
    const g = createSim2World(3);
    const r = ev(g, `SIM.settleDay({ id: 9999, name: '零事件店', seats: 40, staff: 10, area: 200, health: 80, status: '营业中' }, 300)`);
    expect(r.rev).toBe(0);
    expect(r.traffic).toBe(0);
    expect(r.revC).toBe(0);
  });

  it('批次生成器守恒（实现口径）：每批 orders≥0、0≤bad≤orders、0≤lost≤⌈orders×8%⌉、amountC == orders×客单价×100（无对手系数时）', () => {
    const g = createSim2World(42);
    ev(g, 'SIM.tick(1440)');
    ev(g, 'SIM.tick(1440)');
    const batches = ev(g, 'SIM.aggBatchesFor(215, SIM.aggStores()[0].id)'); // 先确认接口可用
    expect(batches.length).toBe(14);
    const all = ev(g, `
      (() => { const out = [];
        for (const st of SIM.aggStores()) for (const b of SIM.aggBatchesFor(215, st.id)) out.push(b.payload);
        return out; })()`);
    expect(all.length).toBeGreaterThanOrEqual(60 * 14);
    for (const p of all) {
      expect(p.orders).toBeGreaterThanOrEqual(0);
      expect(p.bad).toBeGreaterThanOrEqual(0);
      expect(p.bad).toBeLessThanOrEqual(p.orders);
      expect(p.lost).toBeGreaterThanOrEqual(0);
      expect(p.lost).toBeLessThanOrEqual(Math.ceil(p.orders * 0.08));
      expect(p.amountC).toBe(p.orders * 3300); // AVG_TICKET 33 元 × 100，无 RIVALS 时价格系数恒 1
    }
  }, 60000);
});

describe('阶段1 发薪单据', () => {
  it('自动生成单据扣款 == 单据总成本（逐分）；员工存款增量 == 单据实发 − 消费（逐元）；欠薪路径不扣款', () => {
    const g = createSim2World(9);
    ev(g, 'SIM.tick(1440)');
    ev(g, 'gDay = 211; SIM.day = 211; GAME_CASH = 20000000;');
    const cash0 = ev(g, 'GAME_CASH');
    const dep0 = ev(g, 'EMP.map(e => e.deposit)');
    const r = ev(g, 'SIM.disbursePayroll()');
    expect(r.ok).toBe(true);
    expect(r.slip.status).toBe('已发');
    expect(Math.round((cash0 - ev(g, 'GAME_CASH')) * 100)).toBe(r.slip.totalCostC);
    expect(ev(g, `GAME.state.money.journal.some(e => e.acct === 'labor' && e.amountC === ${-r.slip.totalCostC} && e.bizRef && e.bizRef.type === 'payroll')`)).toBe(true);
    expect((r.slip.stores || []).length).toBeGreaterThan(0);
    expect(r.slip.stores.reduce((n, x) => n + x.amountC, 0)).toBeGreaterThan(0);
    expect(ev(g, 'SIM.disbursePayroll().already')).toBe(true); // 同月去重
    ev(g, 'LIFE.lastPayDay = -1; LIFE.lastDay = -1;');
    ev(g, 'lifeDayTick()');
    const dep1 = ev(g, 'EMP.map(e => e.deposit)');
    const spendSum = ev(g, 'EMP.reduce((n,e)=>n+e.spend.rent+e.spend.living+e.spend.transport+e.spend.other,0)');
    const deltaSum = dep1.reduce((n, v, i) => n + (v - dep0[i]), 0);
    expect(Math.round(deltaSum)).toBe(Math.round(r.slip.netPayC / 100 - spendSum));
    ev(g, 'gDay = 241; SIM.day = 241; SIM.benefits.lastDisburseDay = -1; GAME_CASH = 10;');
    const r2 = ev(g, 'SIM.disbursePayroll()');
    expect(!!(r2 && r2.arrears)).toBe(true);
    expect(ev(g, 'SIM.payroll.arrears.length')).toBeGreaterThan(0);
    expect(ev(g, 'GAME_CASH')).toBe(10);
  }, 60000);
});

describe('阶段1 确定性', () => {
  it('同种子快进 30 天 vs 逐日推进：总账（条数/淘汰累计/金额）、现金、累计营收利润逐分一致', () => {
    const run = chunk => {
      const g = createSim2World(7);
      if (chunk) { for (let i = 0; i < 30; i++) ev(g, 'SIM.tick(1440)'); }
      else ev(g, 'SIM.tick(43200)');
      return {
        cashC: Math.round(ev(g, 'GAME.state.money.cash') * 100),
        jn: ev(g, 'GAME.state.money.journal.length'),
        jDroppedC: ev(g, 'GAME.state.money.journalDroppedC || 0'),
        jSum: ev(g, 'GAME.state.money.journal.reduce((n,e)=>n+e.amountC,0)'),
        rev: ev(g, 'SIM.cashHistory.reduce((n,h)=>n+h.rev,0)'),
        profit: ev(g, 'SIM.cashHistory.reduce((n,h)=>n+h.profit,0)'),
        verify: ev(g, 'LEDGER.verify().ok'),
      };
    };
    const a = run(true), b = run(false);
    expect(a.verify).toBe(true);
    expect(b).toEqual(a);
  }, 120000);
});

describe('七系统契约专项（阶段1 拼接面）', () => {
  it('expectedTraffic：竞争/口碑/菜品三系数同点乘入（系数缓存齐备且结果 == 基础×三系数重算）', () => {
    const g = createGameWithNewMods();
    runInContext(SIM_SRC, g, { filename: 'sim.js' });
    ev(g, 'seedTalent()');
    ev(g, 'SIM.reset(); SIM.bind()');
    const st = ev(g, 'SIM.data.stores()[0]');
    const v = ev(g, `SIM.expectedTraffic(SIM.data.stores()[0], 214)`);
    const chk = ev(g, `
      (() => { const s = SIM.data.stores()[0]; const f = SIM.flowState(s);
        const comp = f._expCompV, repF = f._expRepV, menuF = f._expMenuFV;
        const expect = Math.max(0, Math.round((s.seats || 40) * 4.5 * SIM.trafficFactor(214, s.health) * comp * repF * menuF));
        return { comp, repF, menuF, expect, types: [typeof comp, typeof repF, typeof menuF] };
      })()`);
    expect(chk.types).toEqual(['number', 'number', 'number']);
    expect(v).toBe(chk.expect);
    expect(st).toBeTruthy();
  });

  it('settleDay foodC 并账：foodC == ⌊revC×38%⌉ + 配送食材×100 + 菜品差额（分）', () => {
    const g = createGame();
    load(g, 'ledger.js');
    runInContext(SIM_SRC, g, { filename: 'sim.js' });
    ev(g, 'seedTalent()');
    ev(g, 'SIM.reset(); SIM.bind()');
    ev(g, `
      DELIV_READY = true;
      delivTakeFoodCost = function () { return 10; };
      DISH_READY = true;
      dishTakeFoodDeltaC = function () { return 250; };
      globalThis.__s = { id: 777001, name: '并账测店', seats: 40, staff: 10, area: 200, health: 80, status: '营业中' };
      SIM._emitPay(__s, 10, 33000);
    `);
    const r = ev(g, 'SIM.settleDay(__s, SIM.day)');
    expect(r.revC).toBe(33000);
    expect(r.foodC).toBe(Math.round(33000 * 38 / 100) + 1000 + 250);
  });

  it('lastSettle 形状：{day, rev, profit, perStore} 且 perStore 含 revC/profitC 分字段', () => {
    const g = createSim2World(11);
    ev(g, 'SIM.tick(1440)');
    const ls = ev(g, 'SIM.lastSettle');
    expect(typeof ls.day).toBe('number');
    expect(typeof ls.rev).toBe('number');
    expect(typeof ls.profit).toBe('number');
    expect(Array.isArray(ls.perStore)).toBe(true);
    expect(ls.perStore.length).toBeGreaterThan(0);
    for (const x of ls.perStore) {
      expect(Number.isInteger(x.revC)).toBe(true);
      expect(Number.isInteger(x.profitC)).toBe(true);
      expect(x.profitC).toBe(x.revC - x.rentC - x.foodC);
    }
  }, 60000);

  it('配送三接点函数存在：deliveryTick / delivSignFromFlow / delivTakeFoodCost', () => {
    const g = createGame();
    runInContext(SIM_SRC, g, { filename: 'sim.js' });
    load(g, 'delivery.js');
    expect(ev(g, 'typeof deliveryTick')).toBe('function');
    expect(ev(g, 'typeof delivSignFromFlow')).toBe('function');
    expect(ev(g, 'typeof delivTakeFoodCost')).toBe('function');
    expect(ev(g, 'typeof DELIV_READY !== "undefined" && DELIV_READY')).toBe(true);
  });

  it("GAME.on('time') 日界订阅：银行/信用/资本/估值四系统 advanceDays 后日界标记均推进", () => {
    const g = createGameWithNewMods();
    ev(g, 'GAME.mut.time.advanceDays(3)');
    expect(ev(g, 'GAME.state.time.day')).toBe(217);
    expect(ev(g, 'GAME.state.bank.demand.lastDay')).toBe(217);
    expect(ev(g, 'GAME.state.credit._tickDay')).toBe(217);
    expect(ev(g, 'vstate()._lastCollectDay')).toBe(217);
    /* 资本：首次 time 事件只认领当天游标（与估值采集同一口径，不倒采历史），
     * 再推进 1 天后 fxHist 必须增长，证明 capTick 确实被日界触发。 */
    const fx0 = ev(g, 'capState().fxHist.length');
    ev(g, 'GAME.mut.time.advanceDays(1)');
    expect(ev(g, 'capState().fxHist.length')).toBeGreaterThan(fx0);
  });
});
