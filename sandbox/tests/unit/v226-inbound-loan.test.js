/* v2.26：对手上门收购我方门店（ACQUIRE-DESIGN §10）+ 并购贷（§7）。
 * 覆盖：触发闸门（保护期/间隔/360 天频率顶/估值低谷/扩张次要触发）、
 * 接受退出全链路（门店消失、现金入账、员工去向、孤儿清理、对手落点）、
 * 还价轮次与谈崩、拒绝后续、过期作废、旧档 inbound 兼容；
 * 并购贷额度顶、报价、放款/按季还款/逾期罚息+信用、op385 不受影响。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ACQ_SRC = fs.readFileSync(path.join(SB, 'acquire', 'acquire.js'), 'utf8');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
const BANK_SRC = fs.readFileSync(path.join(SB, 'bank', 'bank.js'), 'utf8');

/* 8 家详细门店：8 号广州店亏损+健康差，是对手优先盯上的目标 */
const STORES = [
  { id: 1, name: '行无疆·上海1店', city: '上海', zone: '交通枢纽', kind: '粉面', rating: 4.4, lat: 31.204, lng: 121.4263, staff: 9, revenue: 11614, profit: 1715, health: 88, status: '营业中' },
  { id: 2, name: '行无疆·北京1店', city: '北京', zone: '大学城', kind: '快餐', rating: 3.6, lat: 39.991, lng: 116.352, staff: 28, revenue: 22922, profit: 3236, health: 75, status: '营业中' },
  { id: 3, name: '行无疆·广州1店', city: '广州', zone: '写字楼区域', kind: '米线', rating: 4.3, lat: 23.125, lng: 113.319, staff: 15, revenue: 7182, profit: 231, health: 88, status: '营业中' },
  { id: 4, name: '行无疆·深圳1店', city: '深圳', zone: '居民区', kind: '茶饮', rating: 4.2, lat: 22.518, lng: 113.937, staff: 24, revenue: 6208, profit: 304, health: 85, status: '营业中' },
  { id: 5, name: '行无疆·杭州1店', city: '杭州', zone: '写字楼区域', kind: '烧烤', rating: 3.8, lat: 30.252, lng: 120.213, staff: 7, revenue: 16626, profit: 1896, health: 82, status: '营业中' },
  { id: 6, name: '行无疆·上海2店', city: '上海', zone: '居民区', kind: '面馆', rating: 4.5, lat: 31.2009, lng: 121.4745, staff: 16, revenue: 21593, profit: 510, health: 78, status: '营业中' },
  { id: 7, name: '行无疆·北京2店', city: '北京', zone: '交通枢纽', kind: '烘焙', rating: 4.7, lat: 39.863, lng: 116.378, staff: 13, revenue: 3790, profit: 75, health: 92, status: '营业中' },
  { id: 8, name: '行无疆·广州2店', city: '广州', zone: '交通枢纽', kind: '酒馆', rating: 3.9, lat: 22.989, lng: 113.27, staff: 10, revenue: 6000, profit: -500, health: 55, status: '营业中' },
];

function game(cash = 100000) {
  const g = createGameWithNewMods();
  runInContext(ACQ_SRC, g, { filename: 'acquire.js' });
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.stores.list = ${JSON.stringify(STORES)};
    GAME.state.stores.total = 68; GAME.state.stores.gz = 8;
    GAME.state.stores.byCity = { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 };
    GAME.state.money.cash = ${cash};
    acqState(); rivalState();`);
  return g;
}
/* 只推收购域日推进（不触发 rivals/bank 的 time 订阅，闸门判定可复现） */
function acqTo(g, day) {
  ev(g, `GAME.state.time.day = ${day}; acqDayTick(${day})`);
}
function triggerInbound(g) {
  acqTo(g, 244); // 保护期 214–243，244 起困境触发
  const list = ev(g, 'acqState().inbound');
  if (list.length !== 1) throw new Error('inbound 未触发: ' + JSON.stringify(ev(g, 'acqInboundGate(244)')));
  return list[0];
}
function signDealAtAsk(g) {
  const t = ev(g, `(function(){ var t = acqState().market[0]; return { id: t.id, askC: t.askC, name: t.name }; })()`);
  const off = ev(g, `GAME.mut.acquire.makeOffer('${t.id}', ${t.askC})`);
  if (!off.ok) throw new Error('offer failed: ' + JSON.stringify(off));
  ev(g, `GAME.mut.acquire.acceptDeal('${off.dealId}')`);
  return { ...t, dealId: off.dealId };
}

test('闸门：开局30天保护期内困境也不触发，保护期满才上门且只挂一条', () => {
  const g = game(100000); // 现金远低于 30 天经营支出
  expect(ev(g, 'acqInboundGate(214).why')).toBe('protect');
  acqTo(g, 243);
  expect(ev(g, 'acqState().inbound.length')).toBe(0);
  const x = triggerInbound(g);
  expect(x.state).toBe('待回应');
  expect(x.targetStoreId).toBe(8); // 优先健康差/亏损店
  expect(x.brandName.length).toBeGreaterThan(0);
  expect(x.amtC).toBeGreaterThan(0);
  expect(x.expireDay).toBe(244 + 30);
  expect(ev(g, 'GAME.sel.acqInboundThreat()')).toBe(true);
  acqTo(g, 260);
  expect(ev(g, 'acqState().inbound.length')).toBe(1); // 待回应期间不叠加新试探
}, 30000);

test('闸门：现金充足不触发；估值中枢较峰值跌逾35%触发；扩张+现金偏紧次要触发', () => {
  const rich = game(100000000);
  acqTo(rich, 244);
  expect(ev(rich, 'acqState().inbound.length')).toBe(0);
  expect(ev(rich, 'acqInboundGate(244).why')).toBe('no-trigger');
  // 估值低谷：两份报告中枢 1000 万 → 600 万（跌 40%）
  ev(rich, `GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], compTx: [], openingBS: null,
    reports: [{ id: 'r1', synth: { midC: 1000000000 } }, { id: 'r2', synth: { midC: 600000000 } }] };`);
  expect(ev(rich, 'acqInboundGate(244).trigger')).toBe('valuation');
  acqTo(rich, 245);
  expect(ev(rich, 'acqState().inbound.length')).toBe(1);

  const tight = game(100000000);
  const expense30 = ev(tight, 'acqOpExpense30Yuan(244)');
  ev(tight, `GAME.state.money.cash = ${Math.round(expense30 * 1.5)}`); // 30–60 天支出之间：不困境但偏紧
  expect(ev(tight, 'acqInboundGate(244).ok')).toBe(false); // 无对手扩张不触发
  ev(tight, `rivalState().stores.push({ id: 'rs-test-prep', brandId: 'laoguang', name: '老广记·新店', zone: '客村', kind: '粤菜', state: '筹备中', openDay: 260, anchorStoreId: 3, distKm: 0.8, seats: 65 })`);
  expect(ev(tight, 'acqInboundGate(244).trigger')).toBe('expansion');
}, 30000);

test('闸门：90天间隔与360天至多2次频率顶', () => {
  const g = game(100000);
  triggerInbound(g); // 第 1 次 @244，30 天过期
  acqTo(g, 300); // 已过期，但距上次 <90 天
  expect(ev(g, 'acqState().inbound.length')).toBe(1);
  expect(ev(g, 'acqState().inbound[0].state')).toBe('已过期');
  acqTo(g, 334); // 244+90：第 2 次
  expect(ev(g, 'acqState().inbound.length')).toBe(2);
  acqTo(g, 500); // 间隔已过，但 360 天窗口内已有 2 次
  expect(ev(g, 'acqState().inbound.length')).toBe(2);
  expect(ev(g, 'acqInboundGate(500).why')).toBe('window');
  acqTo(g, 604); // 244+360：第 1 次滑出窗口，第 3 次放行
  expect(ev(g, 'acqState().inbound.length')).toBe(3);
}, 60000);

test('接受退出全链路：门店消失、现金真入账、员工去向、孤儿清理、对手落点', () => {
  const g = game(100000);
  const x = triggerInbound(g);
  ev(g, `
    GAME.state.employees.list.push(
      { id: 9001, name: '甲员工', dept: '行无疆·广州2店', storeId: 8, status: '在职' },
      { id: 9002, name: '乙员工', dept: '行无疆·广州2店', storeId: 8, status: '在职' });
    GAME.state.customers = { mix: { 8: { office: 1 } }, rep: { 8: { office: 50 } } };
    GAME.state.platforms = { storefronts: [{ storeId: 8, status: '营业中' }, { storeId: 3, status: '营业中' }] };
    GAME.state.delivery = { orders: [{ id: 'o1', storeId: 8, state: 'cooking' }],
      riders: [{ provider: 'self', storeId: 8 }], zones: [{ storeId: 8 }, { storeId: 3 }], _foodByStore: { 8: {} } };
    delivCancelOrder = function (id, why) { GAME.state.delivery.orders.forEach(function (o) { if (o.id === id) { o.state = 'cancelled'; o.cancelWhy = why; } }); };
  `);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const brandCash0 = ev(g, `rivalState().brands.filter(b => b.id === '${x.fromBrandId}')[0].cash`);
  const brandStores0 = ev(g, `rivalState().brands.filter(b => b.id === '${x.fromBrandId}')[0].storesGZ`);
  const r = ev(g, `GAME.mut.acquire.respondInbound('${x.id}', 'accept')`);
  expect(r.ok).toBe(true);
  expect(r.priceC).toBe(x.amtC);
  expect(r.transferred).toBe(5); // 10 人一半转同品牌其他店
  expect(r.released).toBe(5);
  expect(r.severanceC).toBe(5 * 4800 * 2 * 100); // 协商解除安置费
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + x.amtC / 100 - r.severanceC / 100);
  expect(ev(g, 'GAME.sel.storeById(8)')).toBeNull();
  expect(ev(g, 'GAME.state.stores.total')).toBe(67);
  expect(ev(g, 'GAME.state.stores.gz')).toBe(7);
  expect(ev(g, `GAME.state.employees.list.filter(e => e.id === 9001)[0].storeId`)).not.toBe(8);
  expect(ev(g, `GAME.state.employees.list.filter(e => e.id === 9002)[0].status`)).toBe('离职');
  expect(ev(g, 'GAME.state.customers.mix[8]')).toBeUndefined();
  expect(ev(g, 'GAME.state.platforms.storefronts[0].status')).toBe('已关店');
  expect(ev(g, 'GAME.state.platforms.storefronts[1].status')).toBe('营业中');
  expect(ev(g, 'GAME.state.delivery.orders[0].state')).toBe('cancelled');
  expect(ev(g, 'GAME.state.delivery.riders[0].storeId')).not.toBe(8);
  expect(ev(g, 'GAME.state.delivery.zones.length')).toBe(1);
  // 对手落点：原址换牌营业、现金付对价、广州店数 +1
  expect(r.rivalStoreId).toBeTruthy();
  expect(ev(g, `rivalState().stores.filter(s => s.id === '${r.rivalStoreId}')[0].state`)).toBe('营业中');
  expect(ev(g, `rivalState().brands.filter(b => b.id === '${x.fromBrandId}')[0].cash`)).toBe(brandCash0 - x.amtC / 100);
  expect(ev(g, `rivalState().brands.filter(b => b.id === '${x.fromBrandId}')[0].storesGZ`)).toBe(brandStores0 + 1);
  expect(ev(g, `GAME.state.valuation.compTx.some(c => c.dealId === '${x.id}' && c.priceC === ${x.amtC})`)).toBe(true);
  expect(ev(g, `acqInboundById('${x.id}').state`)).toBe('已成交');
  // 成交后不能重复回应
  expect(ev(g, `GAME.mut.acquire.respondInbound('${x.id}', 'accept').ok`)).toBe(false);
}, 30000);

test('还价：对方逐轮加价不超上限，三轮后谈崩记冷却；要价过高对方退场', () => {
  const g = game(100000);
  const x = triggerInbound(g);
  const ceiling = x.ceilingC;
  let prev = x.amtC;
  for (let i = 1; i <= 3; i++) {
    const r = ev(g, `GAME.mut.acquire.respondInbound('${x.id}', 'counter', ${ceiling})`);
    expect(r.ok).toBe(true);
    expect(r.reply).toBe('counter');
    expect(r.round).toBe(i);
    expect(r.amtC).toBeGreaterThan(prev);
    expect(r.amtC).toBeLessThanOrEqual(ceiling);
    prev = r.amtC;
  }
  const broken = ev(g, `GAME.mut.acquire.respondInbound('${x.id}', 'counter', ${ceiling})`);
  expect(broken.reply).toBe('broken');
  expect(ev(g, `acqInboundById('${x.id}').state`)).toBe('已谈崩');
  expect(ev(g, 'acqState().inboundCoolUntil')).toBeGreaterThanOrEqual(244 + 90);
  expect(ev(g, 'GAME.sel.storeById(8)')).not.toBeNull(); // 谈崩店还在

  const g2 = game(100000);
  const x2 = triggerInbound(g2);
  const walk = ev(g2, `GAME.mut.acquire.respondInbound('${x2.id}', 'counter', ${Math.round(x2.ceilingC * 1.6)})`);
  expect(walk.reply).toBe('broken');
  expect(ev(g2, `acqInboundById('${x2.id}').outcome`)).toContain('知难而退');
}, 30000);

test('还价谈成：要价在对方可接受范围直接成交', () => {
  const g = game(100000);
  const x = triggerInbound(g);
  const ask = Math.round(x.amtC * 1.05 / 100) * 100;
  const r = ev(g, `GAME.mut.acquire.respondInbound('${x.id}', 'counter', ${ask})`);
  expect(r.ok).toBe(true);
  expect(r.reply).toBe('accepted');
  expect(r.priceC).toBe(ask);
  expect(ev(g, 'GAME.sel.storeById(8)')).toBeNull();
}, 30000);

test('拒绝：180天不再来且有真实后续；过期自动作废且店还在', () => {
  const g = game(100000);
  const x = triggerInbound(g);
  const r = ev(g, `GAME.mut.acquire.respondInbound('${x.id}', 'reject')`);
  expect(r.ok).toBe(true);
  expect(r.reply).toBe('rejected');
  expect(['贴身开店', '挖角', '蓄势']).toContain(r.consequence.type);
  expect(r.consequence.text.length).toBeGreaterThan(0);
  expect(ev(g, 'acqState().inboundCoolUntil')).toBe(244 + 180);
  acqTo(g, 400); // 冷却内困境也不再上门
  expect(ev(g, 'acqState().inbound.length')).toBe(1);
  expect(ev(g, 'GAME.sel.storeById(8)')).not.toBeNull();

  const g2 = game(100000);
  const x2 = triggerInbound(g2);
  const cash0 = ev(g2, 'GAME.state.money.cash');
  acqTo(g2, 275); // expireDay=274，275 作废
  expect(ev(g2, `acqInboundById('${x2.id}').state`)).toBe('已过期');
  expect(ev(g2, 'GAME.sel.storeById(8)')).not.toBeNull();
  expect(ev(g2, 'GAME.state.money.cash')).toBe(cash0); // 永不强制成交、不扣钱
  expect(ev(g2, `GAME.mut.acquire.respondInbound('${x2.id}', 'accept').ok`)).toBe(false);
}, 30000);

test('旧档 inbound 桩字段兼容：缺字段补齐不丢条目', () => {
  const g = game(100000);
  ev(g, `acqState().inbound.push({ id: 'old1', fromBrandId: 'laoguang', targetKind: 'store', amtC: 50000000, day: 200, state: '待回应' })`);
  const x = ev(g, `acqInboundById('old1')`);
  expect(x.expireDay).toBe(230);
  expect(x.round).toBe(0);
  expect(Array.isArray(x.log)).toBe(true);
  const list = ev(g, 'GAME.sel.acqInboundList()');
  expect(list.some(i => i.id === 'old1')).toBe(true);
  expect(list[0].ceilingC).toBeUndefined(); // 对方底线不外露
}, 30000);

test('并购贷：额度顶为对价50%、报价含信用/抵押加点、重复申请被拒', () => {
  const g = game(30000000);
  const { dealId, askC } = signDealAtAsk(g);
  const q = ev(g, `GAME.sel.acqLoanQuote('${dealId}', 'gzcb', 0, 4)`);
  expect(q.ok).toBe(true);
  expect(q.capYuan).toBe(Math.floor(askC / 100 * 0.5 / 10000) * 10000);
  expect(q.rate).toBeGreaterThanOrEqual(0.035); // 不低于 5 年期 LPR
  expect(q.periods).toBe(16);
  const over = ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${(q.capYuan + 100000) * 100}, 4, 'gzcb')`);
  expect(over.ok).toBe(false);
  expect(over.reason).toContain('一半');
  const badYears = ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${q.capYuan * 100}, 6, 'gzcb')`);
  expect(badYears.ok).toBe(false);
  const ok = ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${q.capYuan * 100}, 4, 'gzcb')`);
  expect(ok.ok).toBe(true);
  expect(ok.rate).toBe(q.rate); // 签约锁定申请日报价
  const dup = ev(g, `GAME.mut.acquire.applyLoan('${dealId}', 1000000, 3, 'gzcb')`);
  expect(dup.ok).toBe(false);
  const view = ev(g, `GAME.sel.acqDealView('${dealId}')`);
  expect(view.loan.status).toBe('审批中');
  expect(view.loan.amountYuan).toBe(q.capYuan);
}, 30000);

test('并购贷：放款真入现金进台账、按季自动还本、手动还款冲期次、债务恒等', () => {
  const g = game(30000000);
  const { dealId } = signDealAtAsk(g);
  ev(g, `GAME.mut.acquire.signDeal('${dealId}', {})`);
  const q = ev(g, `GAME.sel.acqLoanQuote('${dealId}', 'gzcb', 0, 3)`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const loan0 = ev(g, 'GAME.state.money.loan');
  const app = ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${q.capYuan * 100}, 3, 'gzcb')`);
  expect(app.ok).toBe(true);
  const approveDay = ev(g, `bankStateData().applications.filter(a => a.kind === 'acq')[0].approveDay`);
  ev(g, `GAME.state.time.day = ${approveDay}; bankDailyTick()`);
  const ln = ev(g, `bankStateData().bankLoans.filter(l => l.kind === 'acq')[0]`);
  expect(ln).toBeTruthy();
  expect(ln.balance).toBe(q.capYuan);
  expect(ln.schedule).toHaveLength(12);
  expect(ln.dealId).toBe(dealId);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 + q.capYuan); // 放款真入现金
  expect(ev(g, 'GAME.state.money.loan')).toBe(loan0 + q.capYuan);
  expect(ev(g, 'GAME.state.money.loan === 1800000 + GAME.sel.op385Balance() + bankLoanBalance()')).toBe(true);
  // 到第一期：自动扣本金（利息另按日扣）
  const each = ln.schedule[0].amt;
  ev(g, `GAME.state.time.day = ${ln.schedule[0].dueDay}; bankDailyTick()`);
  const ln2 = ev(g, `bankStateData().bankLoans.filter(l => l.kind === 'acq')[0]`);
  expect(ln2.schedule[0].status).toBe('已付');
  expect(ln2.balance).toBe(q.capYuan - each);
  expect(ev(g, 'GAME.state.money.loan === 1800000 + GAME.sel.op385Balance() + bankLoanBalance()')).toBe(true);
  // 手动还款冲下一期
  const cash1 = ev(g, 'GAME.state.money.cash');
  const repay = ev(g, `bankRepayLoan('${ln.id}', ${each})`);
  expect(repay.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1 - each);
  expect(ev(g, `bankStateData().bankLoans.filter(l => l.kind === 'acq')[0].schedule[1].status`)).toBe('已付');
  const view = ev(g, `GAME.sel.acqDealView('${dealId}')`);
  expect(view.loan.status).toBe('还款中');
  expect(view.loan.next.n).toBe(3);
}, 60000);

test('并购贷逾期：罚息上浮+信用落账，补齐后恢复原利率', () => {
  const g = game(30000000);
  const { dealId } = signDealAtAsk(g);
  const q = ev(g, `GAME.sel.acqLoanQuote('${dealId}', 'gzcb', 0, 3)`);
  expect(ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${q.capYuan * 100}, 3, 'gzcb').ok`)).toBe(true);
  const approveDay = ev(g, `bankStateData().applications.filter(a => a.kind === 'acq')[0].approveDay`);
  ev(g, `GAME.state.time.day = ${approveDay}; bankDailyTick()`);
  const ln = ev(g, `bankStateData().bankLoans.filter(l => l.kind === 'acq')[0]`);
  const origRate = ln.rate;
  ev(g, 'GAME.state.money.cash = 0');
  ev(g, `GAME.state.time.day = ${ln.schedule[0].dueDay + 1}; bankDailyTick()`);
  const od = ev(g, `bankStateData().bankLoans.filter(l => l.kind === 'acq')[0]`);
  expect(od.schedule[0].status).toBe('逾期');
  expect(od.status).toBe('overdue');
  expect(od.rate).toBe(Math.round(origRate * 1.5 * 10000) / 10000); // 广州银行罚息 ×1.5
  const creditHit = ev(g, `(GAME.state.credit.ledger || []).some(e => e.cat === '信贷' && e.kind === '逾期' && e.ref === '${ln.id}')`);
  expect(creditHit).toBe(true);
  // 补钱后次日自动补付，恢复正常与原利率
  ev(g, 'GAME.state.money.cash = 30000000');
  ev(g, `GAME.state.time.day = ${ln.schedule[0].dueDay + 2}; bankDailyTick()`);
  const cured = ev(g, `bankStateData().bankLoans.filter(l => l.kind === 'acq')[0]`);
  expect(cured.schedule[0].status).toBe('已付');
  expect(cured.status).toBe('active');
  expect(cured.rate).toBe(origRate);
}, 60000);

test('op385 存量经营贷不受并购贷影响（台账逐字节不变）', () => {
  const code = BANK_SRC.replace(/\/\*[\s\S]*?\*\//g, '').replace(/^\s*\/\/.*$/gm, '');
  expect(code).not.toMatch(/borrowOp385\s*\(/);
  expect(code).not.toMatch(/accrueOp385Interest\s*\(/);
  expect(code).not.toMatch(/money\.loans/);
  const g = game(30000000);
  ev(g, 'GAME.mut.money.borrowOp385(150000)');
  const before = ev(g, 'JSON.stringify(GAME.state.money.loans)');
  const { dealId } = signDealAtAsk(g);
  const q = ev(g, `GAME.sel.acqLoanQuote('${dealId}', 'gzcb', 0, 5)`);
  expect(ev(g, `GAME.mut.acquire.applyLoan('${dealId}', ${q.capYuan * 100}, 5, 'gzcb').ok`)).toBe(true);
  const approveDay = ev(g, `bankStateData().applications.filter(a => a.kind === 'acq')[0].approveDay`);
  ev(g, `GAME.state.time.day = ${approveDay + 100}; bankDailyTick()`);
  expect(ev(g, 'JSON.stringify(GAME.state.money.loans)')).toBe(before);
  expect(ev(g, 'GAME.sel.op385Balance()')).toBe(150000);
  expect(ev(g, 'GAME.state.money.loan === 1800000 + GAME.sel.op385Balance() + bankLoanBalance()')).toBe(true);
}, 60000);

test('界面：对手来谈列表与并购贷入口文案只写游戏世界的事', () => {
  const g = game(100000);
  triggerInbound(g);
  const html = ev(g, `(function(){ var b = { innerHTML: '', querySelectorAll: function () { return []; } };
    acqTabInbound(b, null, null, null); return b.innerHTML; })()`);
  expect(html).toContain('接受');
  expect(html).toContain('还价');
  expect(html).toContain('拒绝');
  expect(html).toContain('行无疆·广州2店');
  for (const bad of ['状态机', '决策引擎', '规则引擎', 'GOAP', 'LLM', '模型口径', '工作台皮肤', 'ceiling']) {
    expect(html).not.toContain(bad);
  }
  const g2 = game(30000000);
  const { dealId } = signDealAtAsk(g2);
  const dealsHtml = ev(g2, `(function(){ var b = { innerHTML: '', querySelectorAll: function () { return []; } };
    acqTabDeals(b, null, null, null); return b.innerHTML; })()`);
  expect(dealsHtml).toContain('申请并购贷款');
  expect(dealsHtml).toContain('最多贷成交价一半');
  const bankHtml = ev(g2, 'bankFinanceLoansHtml(bankReport())');
  expect(bankHtml).toContain('并购贷款');
  const marketHtml = ev(g2, 'bankFinanceMarketHtml(bankReport())');
  expect(marketHtml).toContain('并购贷款');
}, 30000);
