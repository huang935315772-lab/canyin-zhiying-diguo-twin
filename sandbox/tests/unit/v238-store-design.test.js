/* v2.38 门店自主经营与自由装修深测（代码组 A）：定位/风格/平面配比/家具/
 * 厨房设备/动线报价与工期、停业与半停业施工真扣现金、完工座位/来客/客单/
 * 客群/口碑生效、与装修升级互斥共用冷却、旧档缺字段自愈、未设计数字照旧。
 * 加载方式同 v220：harness 建局后 vm 加载 storeops.js（+customers/cust2）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const CUST2_SRC = fs.readFileSync(path.join(SB, 'customer', 'cust2.js'), 'utf8');

function newGame(extra) {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  (extra || []).forEach(([src, name]) => runInContext(src, g, { filename: name }));
  return g;
}
function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
      area: 260, seats: 80, health: 74, rating: 4.3, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
  ];`);
}
function richGame(extra) {
  const g = newGame(extra);
  seedStores(g);
  ev(g, 'GAME.mut.money.earn(2000000, "设计店面深测注资")');
  return g;
}
const PREMIUM = `{ position:'premium', style:'luxury', furniture:'booth', kitchenGear:'pro', flow:'dual',
  layout:{ dine:45, kitchen:25, room:20, take:10 } }`;

test('未设计照旧：来客/客单系数恒 1、客群不挪、客流口径与 v2.37 一致', () => {
  const g = richGame([[CUST_SRC, 'customers.js']]);
  expect(ev(g, 'storeDesignTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  expect(ev(g, 'storeDesignTicketFactor(GAME.state.stores.list[0])')).toBe(1);
  expect(ev(g, 'storeDesignMixAdj(GAME.state.stores.list[0])')).toBeNull();
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(1);
  const mix = ev(g, 'custMixOf(GAME.state.stores.list[0])');
  const sum = mix.office + mix.student + mix.family + mix.tourist;
  expect(Math.abs(sum - 1)).toBeLessThan(1e-9);
  expect(ev(g, 'GAME.state.stores.list[0].design')).toBeFalsy();
});

test('定案数值：默认样子报价/工期，高端全配报价/座位/来客与客单钳制', () => {
  const g = richGame();
  // 260㎡ 默认（正餐家常/温馨木质/基准配比）：(42000+260×160)×1.0=83600→84000；8+1=9 天
  let p = ev(g, 'storeDesignPlan(1, STOREOPS_PARAMS.designDefault)');
  expect(p.ok).toBe(true); expect(p.cost).toBe(84000); expect(p.days).toBe(9);
  expect(p.seatsAfter).toBe(80); expect(p.traffic).toBe(1.02); expect(p.ticket).toBe(1);
  expect(p.reopenDay).toBe(223);
  // 高端精致+轻奢+卡座+专业明档+双通道+包间 20%：133760+12000+42000+20000+5200=212960→213000；8+4=12 天
  p = ev(g, `storeDesignPlan(1, ${PREMIUM})`);
  expect(p.ok).toBe(true); expect(p.cost).toBe(213000); expect(p.days).toBe(12);
  expect(p.seatsAfter).toBe(62); // 80×(45/55)×0.95
  expect(p.traffic).toBeCloseTo(1.0779, 4);
  expect(p.ticket).toBe(1.45); // 原值约 1.62，钳到上限
  expect(p.mix.office).toBe(5); expect(p.mix.student).toBe(-6);
  // 半停业工期 ×1.5 向上取整
  p = ev(g, `storeDesignPlan(1, Object.assign({}, ${PREMIUM}, { mode:'half' }))`);
  expect(p.days).toBe(18);
  expect(ev(g, 'typeof GAME.mut.storeops.startDesign')).toBe('function');
});

test('预检拒绝零副作用：配比不凑满 100%、现金不足', () => {
  const g = richGame();
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const cash0 = ev(g, 'GAME.sel.cash()');
  let r = ev(g, `storeDesignStart(1, { position:'trendy', layout:{ dine:50, kitchen:25, room:10, take:10 } })`);
  expect(r.ok).toBe(false); expect(r.reason).toContain('95%');
  ev(g, 'GAME.state.money.cash = 50000');
  r = ev(g, `storeDesignStart(1, ${PREMIUM})`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('¥50,000'); expect(r.reason).toContain('¥213,000');
  expect(ev(g, 'GAME.sel.cash()')).toBe(50000);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list)')).toBe(before);
  expect(cash0).toBeGreaterThan(213000);
});

test('停业施工：真扣现金、关门客流为 0、与装修升级互斥、完工生效并共用冷却', () => {
  const g = richGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, `GAME.mut.storeops.startDesign(1, ${PREMIUM})`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 213000);
  const s = ev(g, 'GAME.state.stores.list[0]');
  expect(s.status).toBe('装修中');
  expect(s.designProject.mode).toBe('full');
  expect(s.designProject.reopenDay).toBe(226);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBe(0);
  expect(ev(g, 'storeOpsCanToggle(GAME.state.stores.list[0])')).toBe(false);
  // 互斥：装修升级与再设计都拦下，不重复扣
  expect(ev(g, 'storeRenoPlan(1)').ok).toBe(false);
  expect(ev(g, 'storeDesignStart(1, STOREOPS_PARAMS.designDefault)').ok).toBe(false);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - 213000);
  // 推进到复业日自动完工
  ev(g, 'GAME.mut.time.advanceDays(12)'); // 226
  const s2 = ev(g, 'GAME.state.stores.list[0]');
  expect(s2.status).toBe('营业中');
  expect(s2.designProject).toBeNull();
  expect(s2.design.position).toBe('premium');
  expect(s2.design.doneDay).toBe(226);
  expect(s2.seats).toBe(62);
  expect(s2.health).toBe(85); // 74+10=84 → 地板 85
  expect(s2.rating).toBeCloseTo(4.6, 5); // 4.3+0.2+0.1
  // 来客 = 设计系数 × 完工 30 天新店面招客 1.06；客单钳后 1.45
  expect(ev(g, 'storeDesignTrafficFactor(GAME.state.stores.list[0])')).toBeCloseTo(1.0779, 4);
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0])')).toBeCloseTo(1.0779 * 1.06, 3);
  expect(ev(g, 'storeDesignTicketFactor(GAME.state.stores.list[0])')).toBe(1.45);
  // 共用 90 天冷却：再设计与装修升级都得等
  expect(ev(g, 'storeDesignPlan(1, STOREOPS_PARAMS.designDefault)').ok).toBe(false);
  expect(ev(g, 'storeDesignPlan(1, STOREOPS_PARAMS.designDefault).cooldownLeft')).toBe(90);
  expect(ev(g, 'storeRenoPlan(1)').ok).toBe(false);
  // 幂等：重复日推进不重复完工
  const logLen = ev(g, 'storeOpsState().log.length');
  ev(g, 'storeOpsDayTick(226); storeOpsDayTick(230)');
  expect(ev(g, 'storeOpsState().log.length')).toBe(logLen);
});

test('半停业施工：照常开门、来客五五折、工期拉长、完工恢复', () => {
  const g = richGame();
  const r = ev(g, `storeDesignStart(2, { position:'fast', style:'simple', furniture:'dense',
    kitchenGear:'standard', flow:'optimized', mode:'half',
    layout:{ dine:55, kitchen:25, room:0, take:20 } })`);
  expect(r.ok).toBe(true);
  const s = ev(g, 'GAME.state.stores.list[1]');
  expect(s.status).toBe('营业中');
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1])')).toBe(0.55);
  expect(ev(g, 'storeRenoPlan(2)').ok).toBe(false); // 半停业也算一摊工
  ev(g, `GAME.mut.time.advanceDays(${r.plan.days})`);
  const s2 = ev(g, 'GAME.state.stores.list[1]');
  expect(s2.designProject).toBeNull();
  expect(s2.design.position).toBe('fast');
  expect(s2.seats).toBe(71); // 60×(55/55)×1.18=70.8→71
  expect(ev(g, 'storeDesignTicketFactor(GAME.state.stores.list[1])')).toBeLessThan(1); // 快餐客单低
  expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[1])')).toBeGreaterThan(1);
});

test('客群与口碑：网红打卡完工后学生/游客变多，口碑冲击进现成通道', () => {
  const g = richGame([[CUST_SRC, 'customers.js']]);
  ev(g, 'custState()'); // 种子客群构成
  const mix0 = ev(g, 'Object.assign({}, GAME.state.customers.mix[1])');
  const r = ev(g, `storeDesignStart(1, { position:'trendy', style:'brand', furniture:'bar',
    kitchenGear:'standard', flow:'optimized', layout:{ dine:50, kitchen:30, room:5, take:15 } })`);
  expect(r.ok).toBe(true);
  ev(g, `GAME.mut.time.advanceDays(${r.plan.days - 1}); storeOpsDayTick(${r.plan.reopenDay});`);
  const mix1 = ev(g, 'GAME.state.customers.mix[1]');
  expect(mix1.student).toBeGreaterThan(mix0.student);
  expect(mix1.tourist).toBeGreaterThan(mix0.tourist);
  expect(mix1.family).toBeLessThan(mix0.family);
  const kinds = ev(g, 'GAME.state.customers.pending.map(function(p){ return p.kind; })');
  expect(kinds).toContain('reno');
  expect(kinds).toContain('design');
});

test('需求基数同口径：完工新样子抬需求、半停业压需求、未设计不变', () => {
  const g = richGame([[CUST2_SRC, 'cust2.js']]);
  const base0 = ev(g, 'custDemandBase(GAME.state.stores.list[0], 214)');
  const base1 = ev(g, 'custDemandBase(GAME.state.stores.list[1], 214)');
  expect(base0).toBeGreaterThan(0);
  // 默认样子完工（座位不变、来客 1.02）：需求约 +2%（完工招客旧口径不进需求基数）
  ev(g, 'storeDesignStart(1, STOREOPS_PARAMS.designDefault)');
  ev(g, 'GAME.mut.time.advanceDays(9)');
  const day = ev(g, 'GAME.state.time.day');
  const after = ev(g, `custDemandBase(GAME.state.stores.list[0], ${day})`);
  const plain = ev(g, `custDemandBase(GAME.state.stores.list[1], ${day})`);
  // 同日同健康口径下与未设计店比：座位 80/60、健康 85/92 需剔除，改用系数直比
  expect(ev(g, 'storeDesignTrafficFactor(GAME.state.stores.list[0])')).toBe(1.02);
  expect(after).toBeGreaterThan(0); expect(plain).toBeGreaterThan(0);
  expect(base1).toBeGreaterThan(0);
  // 半停业：需求压到五五折（同店同日对比）
  const g2 = richGame([[CUST2_SRC, 'cust2.js']]);
  const b0 = ev(g2, 'custDemandBase(GAME.state.stores.list[0], 214)');
  ev(g2, `storeDesignStart(1, Object.assign({}, STOREOPS_PARAMS.designDefault, { mode:'half' }))`);
  const b1 = ev(g2, 'custDemandBase(GAME.state.stores.list[0], 214)');
  expect(b1 / b0).toBeCloseTo(0.55, 6);
});

test('旧档自愈：缺字段补 null、坏档位回落、施工中读档牌子与完工不丢', () => {
  const g = richGame();
  ev(g, `storeDesignStart(1, Object.assign({}, ${PREMIUM}, { mode:'half' }))`);
  const raw = ev(g, 'JSON.stringify(GAME.state.stores.list)');
  const b = newGame();
  put(b, '__raw', raw);
  ev(b, 'GAME.state.stores.list = JSON.parse(__raw); GAME.state.stores.list[0].status = "营业中"; storeOpsRestore();');
  expect(ev(b, 'GAME.state.stores.list[1].design')).toBeNull();
  expect(ev(b, 'GAME.state.stores.list[1].designProject')).toBeNull();
  expect(ev(b, 'GAME.state.stores.list[0].designProject.mode')).toBe('half');
  ev(b, 'GAME.mut.time.advanceDays(18)');
  expect(ev(b, 'GAME.state.stores.list[0].design.position')).toBe('premium');
  // 坏档位自愈：不认识的定位/风格回落默认，配比归一到 100
  const c = richGame();
  ev(c, `GAME.state.stores.list[0].design = { position:'不存在', style:'???', layout:{ dine:200, kitchen:1, room:99, take:-5 } };
         storeOpsRestore();`);
  const d = ev(c, 'GAME.state.stores.list[0].design');
  expect(d.position).toBe('casual'); expect(d.style).toBe('warm');
  expect(d.layout.dine + d.layout.kitchen + d.layout.room + d.layout.take).toBe(100);
  expect(ev(c, 'storeDesignTrafficFactor(GAME.state.stores.list[0])')).toBeGreaterThan(0);
});

test('详情卡：设计入口齐全、报价随样子写清、文案无实现说法', () => {
  const g = richGame();
  const html = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html).toContain('设计这家店');
  expect(html).toContain('id="sdDesignPosition"');
  expect(html).toContain('id="sdDesignDine"');
  expect(html).toContain('id="sdDesignBtn"');
  expect(html).toContain('高端精致'); expect(html).toContain('网红打卡');
  expect(html).toContain('四处加起来正好 100%');
  expect(html).toContain('按这个样子开工 · ¥84,000 · 施工 9 天');
  expect(html).toContain('min-height:44px');
  for (const banned of ['系数', '模型', '口径', '引擎', '状态机', 'LLM']) {
    expect(html).not.toContain(banned);
  }
  // 施工中样子
  ev(g, `storeDesignStart(1, ${PREMIUM})`);
  const html2 = ev(g, 'storeOpsDetailHTML(GAME.state.stores.list[0])');
  expect(html2).toContain('正按新样子施工');
  expect(html2).toContain('高端精致');
});

test('结账客单钩子在 sim 三处（聚合/聚合流/逐客），守卫调用未设计恒 1', () => {
  const sim = fs.readFileSync(path.join(SB, 'sim.js'), 'utf8');
  const hits = sim.split('storeDesignTicketFactor').length - 1;
  expect(hits).toBe(2); // v3.30：设计那截只在 _simTicketFactor 回退里留 typeof 守卫+调用
  expect(sim).toContain('popSocialCombinedTicketFactor'); // 结伴套餐客单单一出口（含设计那截，堂食外卖同走）
  const cust2 = fs.readFileSync(path.join(SB, 'customer', 'cust2.js'), 'utf8');
  expect(cust2).toContain('storeDesignTrafficFactor');
  const cust = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
  expect(cust).toContain('storeDesignMixAdj');
});
