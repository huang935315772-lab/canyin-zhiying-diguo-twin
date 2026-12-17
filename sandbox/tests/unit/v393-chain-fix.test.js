/* twin v3.93 深查修复（业务链）：六链 chain390a/b、
 * 391a/b、392a/b 同模板问题——假记录抢认领、两步确认
 * 金额漂移、Step 预检快照清洗口径、冷却截断、Help 认
 * 店名；asset390/391/392 同食材编号跨卡一致、Gather
 * 回退补 asset388、rowCap 截断传播 partial。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import vm from 'node:vm';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

const CHAINS = [
  { file: 'chain390a.js', key: 'chain390a', kind: 'reply',
    setup: `
      function hist(n, bad) { var out = [];
        for (var i = 0; i < n; i++) out.push({ day: 214 - (i % 7),
          onTime: true, bad: i < bad }); return out; }
      GAME.state.platforms = {
        storefronts: [{ storeId: 1, score: 62, rating: 3.9,
          exposure: 0.8, status: '营业中', _hist: hist(70, 6) }],
        reviews: [1, 2, 3].map(function (i) { return { id: 'R' + i,
          day: 213, storeId: 1, rating: 2, reason: '出餐太慢',
          amount: 90, status: '待处理' }; }),
        orders: [1, 2, 3, 4, 5].map(function (i) { return {
          id: 'O' + i, day: 213, storeId: 1, netReceivable: 50 }; }) };`,
    drift: `GAME.state.stores.list[0].lastDay.revenue = 20000;` },
  { file: 'chain390b.js', key: 'chain390b', kind: 'expedite',
    setup: `
      GAME.state.kitchen = {
        kitchens: [{ id: 'k1', name: '番禺中央厨房', state: '投产' }],
        routes: [{ kitchenId: 'k1', storeId: 1, lastDay: 214,
          costPerTrip: 900, departMin: 360, arriveMin: 620,
          lateMin: 80, lossRate: 0.06, wastePortions: 25,
          stockoutPortions: 40 }],
        fleet: { mode: '第三方' }, schedule: { strategy: '均衡' },
        suppliers: [], supply: { emergencies: [] } };`,
    drift: `GAME.state.stores.list[0].lastDay.revenue = 20000;` },
  { file: 'chain391a.js', key: 'chain391a', kind: 'detour',
    setup: `
      GAME.state.worldEvents = { active: [
        { id: 'wev1', kind: 'annualCity', title: '城市更新大工程开工',
          startDay: 180, warnEndDay: 191, fermentEndDay: 199,
          endDay: 289, severity: 2, trafficBase: 0.94,
          cities: [{ city: '广州', weight: 1.3, share: 0.5 }] }] };
      GAME.state.delivery = { orders: [], ledger: [] };
      var SIM = { queue: [{ id: 'q1', kind: 'road',
        label: '天河路施工封路' }] };`,
    drift: `GAME.state.stores.list[0].lastDay.revenue = 20000;` },
  { file: 'chain391b.js', key: 'chain391b', kind: 'reprint',
    setup: `
      GAME.state.cross = GAME.state.cross || {};
      GAME.state.cross.mktledger330 = { campaigns: [
        { id: 'c1', name: '与青柠汽水联名', type: '联名',
          storeIds: ['1'], budget: 60000, traffic: 0.10,
          startDay: 210, days: 14, endDay: 223, status: '执行',
          actuals: null,
          attribution: { grossMarginGain: 18000, baseline: 6000,
            discount: 2000, fulfillment: 1500, media: 3000,
            totalCost: 6500, incremental: 5500, newCustomers: 320 } }] };`,
    drift: `GAME.state.stores.list[0].lastDay.revenue = 20000;` },
  { file: 'chain392a.js', key: 'chain392a', kind: 'generator',
    setup: `
      GAME.state.riskmgmt = { incidents: [
        { id: 'INC-1', type: 'utility', storeKey: 'id1',
          storeName: '行无疆·天河店', day: 213, affectedDays: 2,
          untilDay: 215, trafficFactor: 0.15,
          propertyLossYuan: 12000, interruptionLossYuan: 13760,
          totalLossYuan: 25760, paidYuan: 20000, arrearsLeftYuan: 5760,
          dailyRevenueYuan: 8600,
          claimEventIds: ['INC-1-property', 'INC-1-interruption'] }],
        claims: [
          { eventId: 'INC-1-property', status: '待审', payoutYuan: 9000 },
          { eventId: 'INC-1-interruption', status: '已赔', payoutYuan: 8000 }] };`,
    drift: `GAME.state.riskmgmt.incidents[0].dailyRevenueYuan = 20000;` },
  { file: 'chain392b.js', key: 'chain392b', kind: 'repair',
    setup: `
      GAME.state.money.journal = [
        { day: 212, acct: 'misc', amountC: -2000000,
          memo: '员工宿舍房租', bizRef: { type: 'store', id: 1 } },
        { day: 213, acct: 'labor', amountC: -9000000,
          memo: '本月工资', bizRef: { type: 'store', id: 1 } }];`,
    drift: `GAME.state.stores.list[0].lastDay.revenue = 20000;` },
];

function fresh(c, extra) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, c.file);
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 750;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', staff: 20,
      rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', staff: 16,
      rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150 } }
  ];
  ${c.setup}
  ${extra || ''}`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');

test('六链：Help 认店名、确认金额漂移拒绝重确认不扣款、假记录抢不到认领', () => {
  for (const c of CHAINS) {
    const g = fresh(c);
    const view = J(g, `${c.key}View('行无疆·天河店')`);
    expect(view.sel.id, c.key).toBe('1');
    const ask = J(g, `${c.key}Help('行无疆·天河店', '${c.kind}')`);
    expect(ask.needConfirm, c.key).toBe(true);
    expect(ask.totalYuan, c.key).toBeGreaterThan(0);
    ev(g, c.drift);
    const before = cash(g);
    const drifted = J(g, `${c.key}Help(1, '${c.kind}', true)`);
    expect(drifted.ok, c.key).toBe(false);
    expect(drifted.needConfirm, c.key).toBe(true);
    expect(drifted.askedYuan, c.key).toBe(ask.totalYuan);
    expect(drifted.totalYuan, c.key).toBeGreaterThan(ask.totalYuan);
    expect(cash(g), c.key).toBe(before);
    const done = J(g, `${c.key}Help('行无疆·天河店', '${c.kind}', true)`);
    expect(done.ok, c.key + ' ' + done.msg).toBe(true);
    expect(cash(g), c.key).toBe(before - drifted.totalYuan);
    /* 同单号假记录：只改店名，其余与真记录一模一样，
     * 摆在真记录前面也不能抢走流水认领。 */
    ev(g, `
      var saved = JSON.parse(JSON.stringify(GAME.state.cross.${c.key}));
      var fake = JSON.parse(JSON.stringify(saved.entries[0]));
      fake.storeName = '假冒的店';
      saved.entries = [fake, saved.entries[0]];
      ${c.key}Restore(saved);`);
    const hist = J(g, `${c.key}View(1).history`);
    expect(hist.length, c.key).toBe(1);
    expect(hist[0].storeName, c.key).toBe('行无疆·天河店');
    expect(hist[0].docNo, c.key).toBe(done.docNo);
  }
});

test('六链：日营收四舍五入到零不可办、费用为零不可办、不付后退款', () => {
  for (const c of CHAINS) {
    const g = fresh(c, `
      GAME.state.stores.list[0].lastDay.revenue = 0.4;
      GAME.state.stores.list[0].revenue = 0;
      ${c.key === 'chain392a'
        ? 'GAME.state.riskmgmt.incidents[0].dailyRevenueYuan = 0;' : ''}`);
    const step = J(g, `${c.key}View(1).steps.${c.kind}`);
    expect(step.can, c.key).toBe(false);
    expect(step.totalYuan, c.key).toBe(0);
    const before = cash(g);
    const r = J(g, `${c.key}Help(1, '${c.kind}', true)`);
    expect(r.ok, c.key).toBe(false);
    expect(cash(g), c.key).toBe(before);
    expect(ev(g, `!!(GAME.state.cross && GAME.state.cross.${c.key})`), c.key)
      .toBe(false);
  }
});

test('六链：冷却截断保每店最近一笔，300 家店不被 240 上限挤掉', () => {
  for (const c of CHAINS) {
    const g = fresh(c);
    const done = J(g, `${c.key}Help(1, '${c.kind}', true)`);
    expect(done.ok, c.key).toBe(true);
    ev(g, `
      var saved = JSON.parse(JSON.stringify(GAME.state.cross.${c.key}));
      var tpl = saved.entries[0];
      saved.entries = [];
      for (var i = 0; i < 300; i++) {
        var e = JSON.parse(JSON.stringify(tpl));
        e.storeId = 's' + i; e.storeName = '店' + i;
        e.docNo = tpl.docNo.replace(/-\\d+$/,
          '-' + String(i + 1).padStart(3, '0'));
        e.seqNo = i + 1;
        saved.entries.push(e);
      }
      GAME.state.money.journalDroppedDay = 214;
      ${c.key}Restore(saved);`);
    const kept = J(g, `({ n: GAME.state.cross.${c.key}.entries.length,
      stores: Object.keys(GAME.state.cross.${c.key}.stores).length })`);
    expect(kept.n, c.key).toBe(300);
    expect(kept.stores, c.key).toBe(300);
  }
});

test('各链特有越界预检：名称<>、待退合计、guestFactor、活动天数、affectedDays、宿舍流水', () => {
  // 390a 待处理金额合计超一亿
  let g = fresh(CHAINS[0], `
    GAME.state.platforms.reviews = [];
    for (var i = 0; i < 101; i++) GAME.state.platforms.reviews.push(
      { id: 'R' + i, day: 213, storeId: 1, rating: 2,
        reason: '出餐太慢', amount: 1000000, status: '待处理' });`);
  expect(J(g, 'chain390aView(1).steps.reply.can')).toBe(false);
  // 390b 中央厨房名带 <>
  g = fresh(CHAINS[1],
    `GAME.state.kitchen.kitchens[0].name = '<中央厨房>';`);
  expect(J(g, 'chain390bView(1).steps.expedite.can')).toBe(false);
  // 391a guestFactor 折到 0（<0.5）与工程名带 <>
  g = fresh(CHAINS[2], `
    GAME.state.worldEvents.active[0].trafficBase = 0.5;
    GAME.state.worldEvents.active[0].cities[0].weight = 2;`);
  expect(J(g, 'chain391aView(1).sel.guestFactor')).toBe(0);
  expect(J(g, 'chain391aView(1).steps.detour.can')).toBe(false);
  g = fresh(CHAINS[2],
    `GAME.state.worldEvents.active[0].title = '<施工>';`);
  expect(J(g, 'chain391aView(1).steps.detour.can')).toBe(false);
  // 391b 活动拉长超 29 天与活动名带 <>
  g = fresh(CHAINS[3],
    `GAME.state.cross.mktledger330.campaigns[0].endDay = 250;`);
  expect(J(g, 'chain391bView(1).steps.reprint.can')).toBe(false);
  g = fresh(CHAINS[3],
    `GAME.state.cross.mktledger330.campaigns[0].name = '<联名>';`);
  expect(J(g, 'chain391bView(1).steps.reprint.can')).toBe(false);
  // 392a affectedDays 折出 35 天
  g = fresh(CHAINS[4], `
    GAME.state.riskmgmt.incidents[0].day = 180;
    GAME.state.riskmgmt.incidents[0].affectedDays = 35;`);
  expect(J(g, 'chain392aView(1).sel.affectedDays')).toBe(35);
  expect(J(g, 'chain392aView(1).steps.generator.can')).toBe(false);
  // 392b 宿舍流水合计超一亿
  g = fresh(CHAINS[5], `
    for (var i = 0; i < 11; i++) GAME.state.money.journal.push(
      { day: 212, acct: 'misc', amountC: -1000000000,
        memo: '员工宿舍房租', bizRef: { type: 'store', id: 1 } });`);
  expect(J(g, 'chain392bView(1).steps.repair.can')).toBe(false);
});

test('各链快照钳制置空：客单、队列、活动花费、理赔损失、工资流水越界不走退款', () => {
  // 390a 客单超十万：快照客单与约少卖置空，照常办成不退款
  let g = fresh(CHAINS[0], `
    GAME.state.platforms.orders.forEach(function (o) {
      o.netReceivable = 200000; });`);
  let before = cash(g);
  let r = J(g, `chain390aHelp(1, 'reply', true)`);
  expect(r.ok, r.msg).toBe(true);
  expect(cash(g)).toBe(before - r.totalYuan);
  let entry = J(g, 'GAME.state.cross.chain390a.entries[0]');
  expect(entry.ticketBefore).toBe(null);
  expect(entry.estLostRevBefore).toBe(null);
  expect(J(g, 'GAME.state.money.journal.map(function (e) { return e.memo; })')
    .join('')).not.toContain('退回');
  // 391a 封路队列超 1000：快照钳到 1000
  g = fresh(CHAINS[2], `
    SIM.queue = [];
    for (var i = 0; i < 1500; i++) SIM.queue.push(
      { id: 'q' + i, kind: 'road', label: '施工封路' });`);
  r = J(g, `chain391aHelp(1, 'detour', true)`);
  expect(r.ok, r.msg).toBe(true);
  entry = J(g, 'GAME.state.cross.chain391a.entries[0]');
  expect(entry.queueCountBefore).toBe(1000);
  // 391b 活动花费与增量折出界：快照置空
  g = fresh(CHAINS[3], `
    var att = GAME.state.cross.mktledger330.campaigns[0].attribution;
    att.discount = 60000000; att.fulfillment = 60000000;
    att.media = 60000000; delete att.totalCost;
    att.grossMarginGain = -100000000; att.baseline = 100000000;
    delete att.incremental;`);
  r = J(g, `chain391bHelp(1, 'reprint', true)`);
  expect(r.ok, r.msg).toBe(true);
  entry = J(g, 'GAME.state.cross.chain391b.entries[0]');
  expect(entry.campaignCostBefore).toBe(null);
  expect(entry.incrementalBefore).toBe(null);
  // 392a 损失对不平与理赔合计超界：快照置空
  g = fresh(CHAINS[4], `
    GAME.state.riskmgmt.incidents[0].totalLossYuan = 99999;
    GAME.state.riskmgmt.claims = [
      { eventId: 'INC-1-property', status: '待审', payoutYuan: 200000000 },
      { eventId: 'INC-1-property', status: '待审', payoutYuan: 200000000 },
      { eventId: 'INC-1-interruption', status: '已赔', payoutYuan: 150000000 },
      { eventId: 'INC-1-interruption', status: '已赔', payoutYuan: 150000000 }];`);
  r = J(g, `chain392aHelp(1, 'generator', true)`);
  expect(r.ok, r.msg).toBe(true);
  entry = J(g, 'GAME.state.cross.chain392a.entries[0]');
  expect(entry.totalLossBefore).toBe(null);
  expect(entry.claimPaidBefore).toBe(null);
  expect(entry.claimPendingBefore).toBe(null);
  expect(entry.claimPendingCountBefore).toBe(null);
  // 392b 工资流水合计超一亿：快照置空
  g = fresh(CHAINS[5], `
    for (var i = 0; i < 11; i++) GAME.state.money.journal.push(
      { day: 213, acct: 'labor', amountC: -1000000000,
        memo: '本月工资', bizRef: { type: 'store', id: 1 } });`);
  r = J(g, `chain392bHelp(1, 'repair', true)`);
  expect(r.ok, r.msg).toBe(true);
  entry = J(g, 'GAME.state.cross.chain392b.entries[0]');
  expect(entry.laborYuanBefore).toBe(null);
});

/* ---------- asset390/391/392 ---------- */
function assetCtx(files, fixtures) {
  const ctx = { console };
  vm.createContext(ctx);
  for (const f of files) {
    vm.runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), ctx,
      { filename: f });
  }
  Object.assign(ctx, fixtures || {});
  return ctx;
}
function assetFixtures(items, library) {
  return { GAME: { state: {
    time: { day: 215 },
    stores: { list: [] },
    inventory: { items: items || [
      ['木耳', '1份'], ['香菜', '1份'], ['虾仁', '1份']] },
    dishes: { menu: ['d1'], library: library || [
      { id: 'd1', name: '招牌菜', recipe: [
        { inv: '木耳', qty: 1 }, { inv: '香菜', qty: 1 }] }] },
  } } };
}
const PREV = ['asset383.js', 'asset384.js', 'asset386.js',
  'asset387.js', 'asset388.js'];
function foodOf(ctx, fn) {
  return ctx[fn]().find(b => b.key === 'food');
}

test('asset 三卡同食材同一编号：后批抽样食材在旧卡也照抽样编号', () => {
  const ctx = assetCtx([...PREV, 'asset390.js', 'asset391.js',
    'asset392.js'], assetFixtures());
  const ids = {};
  for (const fn of ['asset390Books', 'asset391Books', 'asset392Books']) {
    const food = foodOf(ctx, fn);
    ids[fn] = {};
    for (const name of ['木耳', '香菜', '虾仁']) {
      const hits = food.entries.filter(e => e.name === name);
      expect(hits.length, fn + name).toBe(1);
      ids[fn][name] = hits[0].id;
    }
  }
  expect(ids.asset390Books['木耳']).toBe('xw-fod-veg-woodear-001');
  expect(ids.asset391Books['木耳']).toBe(ids.asset390Books['木耳']);
  expect(ids.asset392Books['木耳']).toBe(ids.asset390Books['木耳']);
  expect(ids.asset390Books['香菜']).toBe('xw-fod-veg-coriander-001');
  expect(ids.asset391Books['香菜']).toBe(ids.asset390Books['香菜']);
  expect(ids.asset392Books['香菜']).toBe(ids.asset390Books['香菜']);
  expect(ids.asset392Books['虾仁']).toBe(ids.asset390Books['虾仁']);
});

test('asset Gather 回退补 asset388：缺中间卡时第二批食材不丢', () => {
  // 391 缺 390：回退顺序 390→388→387，第二批 36 味还在
  let ctx = assetCtx([...PREV, 'asset391.js'], assetFixtures());
  let food = foodOf(ctx, 'asset391Books');
  expect(food.entries.filter(e => e.batch === 2).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 4).length).toBe(36);
  // 392 缺 391 与 390：回退补 388，第二批还在
  ctx = assetCtx([...PREV, 'asset392.js'], assetFixtures());
  food = foodOf(ctx, 'asset392Books');
  expect(food.entries.filter(e => e.batch === 2).length).toBe(36);
  expect(food.entries.filter(e => e.batch === 5).length).toBe(36);
});

test('asset rowCap 截断传播 partial：收册截断、仓账截断、菜单截断', () => {
  // Gather 收到的册 entries 超 rowCap：状态 partial、件数不报
  let ctx = assetCtx(['asset390.js'], assetFixtures());
  ctx.asset388Books = () => [{ key: 'food', status: 'registered',
    entries: Array.from({ length: 2001 }, (_, i) => ({
      name: '食材' + i, id: 'xw-fod-veg-item' + i + '-001',
      catName: '蔬菜单菇', tierName: '近看细致', unit: '味',
      desc: '样子', count: null })) }];
  let food = foodOf(ctx, 'asset390Books');
  expect(food.status).toBe('partial');
  expect(food.registered).toBe(null);
  // 仓账行数超 rowCap（去重后不足 rowCap 也算截断）
  const items = Array.from({ length: 2001 }, (_, i) => ['食材' + (i % 10), '1份']);
  ctx = assetCtx([...PREV, 'asset390.js', 'asset391.js', 'asset392.js'],
    assetFixtures(items));
  for (const fn of ['asset390Books', 'asset391Books', 'asset392Books']) {
    food = foodOf(ctx, fn);
    expect(food.status, fn).toBe('partial');
    expect(food.registered, fn).toBe(null);
  }
  expect(ctx.asset390TrackSample3().gap.truncated).toBe(true);
  // 菜单库行数超 rowCap：食材册 partial、缺口标截断
  const library = Array.from({ length: 2001 }, (_, i) => (
    { id: 'd' + i, name: '菜' + i, recipe: [{ inv: '木耳', qty: 1 }] }));
  ctx = assetCtx([...PREV, 'asset390.js'], assetFixtures(null, library));
  food = foodOf(ctx, 'asset390Books');
  expect(food.status).toBe('partial');
  expect(ctx.asset390TrackSample3().gap.truncated).toBe(true);
});
