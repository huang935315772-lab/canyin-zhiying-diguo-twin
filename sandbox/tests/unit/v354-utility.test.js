/* twin v3.54 · 门店公共事业账单第一步（utility354.js）：
 * 每店三表计量（电 E=Σ(P×T×L) 设备清单按面积档/业态派
 * 生、水 W=厨房+餐具+卫生间+清洁、燃气污水垃圾按量）、
 * 月度账单（计量消耗单价应付状态凭证号）；现有日结已按
 * 营收 6% 计提水电进 util 科目，本模块只对差额结算不重
 * 复扣；开局零变化只看不落键、懒种子存档 1、拒绝零副作
 * 用、坏档清洗。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
const has = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.utility354)');
const view = g => J(g, 'utility354View()');
function fresh(cashAmt = 900000) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'utility354.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', area: 180,
      health: 80, rating: 4.5, revenue: 6500, staff: 12, status: '营业中' },
    { id: 2, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', area: 60,
      health: 85, rating: 4.6, revenue: 3000, staff: 6, status: '营业中' },
    { id: 3, name: '行无疆·北京1店', city: '北京', kind: '烧烤', area: 400,
      health: 70, rating: 4.2, revenue: 12000, staff: 24, status: '营业中' }
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.money.journal = [];
  GAME.state.money.openingC = ${cashAmt} * 100;
  LEDGER.ensure();`);
  return g;
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    utility354: (GAME.state.cross && GAME.state.cross.utility354) || null,
    stores: GAME.state.stores.list })`);
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const doAct = (g, action, key) =>
  J(g, `utility354Do('${action}', ${key == null ? 'null' : `'${key}'`})`);

test('开局零变化：看预估与卡片不落键不动账', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.stores.length).toBe(3);
  expect(v.bills).toEqual([]);
  const html = ev(g, 'utility354CardHTML()');
  expect(html).toContain('门店公共事业账单');
  expect(html).toContain('开通三表账簿');
  expect(html).toContain('min-height:44px');
  expect(has(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('电力 E=Σ(P×T×L)：设备清单按面积档与业态派生，逐台手算一致', () => {
  const g = fresh();
  const est = J(g, 'utility354Estimate(1, 30)');
  const byName = Object.fromEntries(est.devices.map(d => [d.name, d]));
  // 广州1店 180㎡ 粉面：冷藏/冷冻各 2 台、空调 ceil(180/90)=2 台
  expect(byName['商用冷藏柜']).toMatchObject({ units: 2, kw: 0.5, hours: 24, load: 0.55, kwh: 13.2 });
  expect(byName['商用冷冻柜'].kwh).toBe(23.04);
  expect(byName['空调']).toMatchObject({ units: 2, kw: 3.7, kwh: 75.04 });
  expect(byName['煮面设备'].kw).toBe(6.0);
  const sum = est.devices.reduce((n, d) => n + d.kwh, 0);
  expect(est.dailyUsage.elec).toBeCloseTo(sum, 2);
  expect(est.dailyUsage.elec).toBe(202.71);
  // 小店 60㎡ 茶饮：冷藏 1 台、空调 1 台、制茶制冰设备
  const small = J(g, 'utility354Estimate(2, 30)');
  expect(small.devices.find(d => d.name === '商用冷藏柜').units).toBe(1);
  expect(small.devices.find(d => d.name === '空调').units).toBe(1);
  expect(small.devices.some(d => d.name === '制茶制冰设备')).toBe(true);
  // 大店 400㎡：冷藏 3 台、空调 5 台
  const big = J(g, 'utility354Estimate(3, 30)');
  expect(big.devices.find(d => d.name === '商用冷藏柜').units).toBe(3);
  expect(big.devices.find(d => d.name === '空调').units).toBe(5);
});

test('水 W=厨房+餐具+卫生间+清洁，燃气污水垃圾按量，账单行手算一致', () => {
  const g = fresh();
  const est = J(g, 'utility354Estimate(1, 30)');
  // 来客 round(6500/32)=203
  expect(est.guests).toBe(203);
  expect(est.waterParts).toEqual({ kitchen: 1.58, dishes: 2.23, toilet: 1.76, cleaning: 0.57 });
  expect(est.dailyUsage.water).toBe(6.14);
  expect(est.dailyUsage.gas).toBe(14.81);       // 203×0.07 + 12×0.05
  expect(est.dailyUsage.sewage).toBe(5.53);     // 用水九成
  expect(est.dailyUsage.garbage).toBe(60.44);   // 203×0.28 + 180×0.02
  const line = k => est.lines.find(l => l.kind === k);
  expect(line('elec').usage).toBe(6081.3);
  // 电费阶梯：3000×1.08 + 3081.3×1.25 = 7092
  expect(line('elec').amountYuan).toBe(7092);
  expect(line('elec').priceTxt).toContain('1.25');
  expect(line('water')).toMatchObject({ usage: 184.2, amountYuan: 1068, supplier: '广州自来水公司' });
  expect(line('gas')).toMatchObject({ usage: 444.3, amountYuan: 1910, supplier: '广州燃气公司' });
  expect(line('sewage').amountYuan).toBe(232);
  expect(line('garbage').amountYuan).toBe(907);
  expect(est.totalYuan).toBe(11209);
  // 平日已计提：营收 6% × 30 天；差额只对这一截
  expect(est.accruedYuan).toBe(11700);
  expect(est.diffYuan).toBe(-491);
  // 校准：典型店计量与计提差额在 ±15% 内，开局利润不跳变
  expect(Math.abs(est.diffYuan)).toBeLessThan(est.accruedYuan * 0.15);
});

test('业态差异真实：烧烤费气、茶饮几乎不用气；停业店只剩冷藏与基础照明', () => {
  const g = fresh();
  const bbq = J(g, 'utility354Estimate(3, 1)');
  const tea = J(g, 'utility354Estimate(2, 1)');
  expect(bbq.dailyUsage.gas).toBeGreaterThan(tea.dailyUsage.gas * 5);
  ev(g, `GAME.state.stores.list[0].status = '停业中';`);
  const closed = J(g, 'utility354Estimate(1, 30)');
  expect(closed.open).toBe(false);
  expect(closed.devices.map(d => d.name)).toEqual(['商用冷藏柜', '商用冷冻柜', '基础照明']);
  expect(closed.dailyUsage.gas).toBe(0);
  expect(closed.accruedYuan).toBe(0);
  expect(closed.totalYuan).toBeLessThan(J(g, 'utility354Estimate(2, 30)').totalYuan);
});

test('开通落键计量从当天起；满七天手动出账，账单字段齐全、表读数连续', () => {
  const g = fresh();
  expect(doAct(g, 'issue', '1').ok).toBe(false); // 没开通不能出账
  expect(has(g)).toBe(false);
  const start = doAct(g, 'start');
  expect(start.ok).toBe(true);
  expect(has(g)).toBe(true);
  expect(doAct(g, 'start').ok).toBe(false);      // 重复开通拒绝
  expect(doAct(g, 'issue', '1').reason).toBe('early'); // 计量未满七天
  adv(g, 29); // 计量满 30 天
  const issued = doAct(g, 'issue', '1');
  expect(issued).toMatchObject({ ok: true, totalYuan: 11209, accruedYuan: 11700, diffYuan: -491 });
  const v = view(g);
  expect(v.bills.length).toBe(1);
  const b = v.bills[0];
  expect(b.statusTxt).toBe('待付');
  expect(b.days).toBe(30);
  expect(b.voucherNo).toMatch(/^UT354-\d{6}-0001$/);
  expect(b.lines.length).toBe(5);
  const elec = b.lines.find(l => l.kind === 'elec');
  expect(elec.meterEnd - elec.meterStart).toBeCloseTo(elec.usage, 2);
  expect(b.lines.find(l => l.kind === 'sewage').meterStart).toBeNull();
  // 同期再出账：新一期才计量 1 天，拒绝且不重复出
  expect(doAct(g, 'issue', '1').reason).toBe('early');
  expect(view(g).bills.length).toBe(1);
  // 下一期表读数接上一期期末
  adv(g, 30);
  expect(doAct(g, 'issue', '1').ok).toBe(true);
  const b2 = view(g).bills[0];
  expect(b2.lines.find(l => l.kind === 'elec').meterStart).toBe(elec.meterEnd);
  expect(b2.voucherNo).toMatch(/-0002$/);
});

test('付款只结差额不重复扣：多计提退回现金、走 util 科目，重复付款拒绝', () => {
  const g = fresh();
  doAct(g, 'start');
  adv(g, 29);
  doAct(g, 'issue', '1');
  const billId = view(g).bills[0].id;
  const before = cash(g);
  const paid = doAct(g, 'pay', billId);
  expect(paid).toMatchObject({ ok: true, settledYuan: -491 });
  // 只退多计提的 491，不是把 11209 全额再扣一遍
  expect(cash(g)).toBe(before + 491);
  const journal = J(g, 'GAME.state.money.journal || []');
  const entries = JSON.stringify(journal);
  expect(entries).toContain('util');
  const v = view(g);
  expect(v.bills[0].statusTxt).toBe('已付');
  expect(v.stats).toMatchObject({ issued: 1, paid: 1, refunded: 491 });
  const snapAfter = snap(g);
  expect(doAct(g, 'pay', billId).reason).toBe('paid');
  expect(snap(g)).toEqual(snapAfter);
});

test('计量高于计提时补差额真扣现金；现金不够拒绝零副作用', () => {
  const g = fresh(100000);
  // 把深圳茶饮店营收压低：计提少、计量照旧，差额为正
  ev(g, `GAME.state.stores.list[1].revenue = 800;`);
  doAct(g, 'start');
  adv(g, 29);
  const issued = doAct(g, 'issue', '2');
  expect(issued.ok).toBe(true);
  expect(issued.diffYuan).toBeGreaterThan(0);
  const billId = view(g).bills[0].id;
  const before = cash(g);
  expect(doAct(g, 'pay', billId).ok).toBe(true);
  expect(cash(g)).toBe(before - issued.diffYuan);
  expect(view(g).stats.supplemented).toBe(issued.diffYuan);
  // 现金不够：新账单挂待付，一分不动
  adv(g, 30);
  doAct(g, 'issue', '2');
  const bill2 = view(g).bills[0];
  ev(g, `GAME.state.money.cash = 10;`);
  const snapBefore = snap(g);
  const r = doAct(g, 'pay', bill2.id);
  expect(r).toMatchObject({ ok: false, reason: 'cash' });
  expect(snap(g)).toEqual(snapBefore);
  expect(view(g).bills[0].statusTxt).toBe('待付');
});

test('日界自动出账：没开通空转不落键，开通满三十天逐店出、重复调不重复', () => {
  const g = fresh();
  expect(J(g, 'utility354Tick()')).toEqual({ ok: true, issued: 0 });
  expect(has(g)).toBe(false);
  doAct(g, 'start');
  adv(g, 28);
  expect(J(g, 'utility354Tick()').issued).toBe(0);
  adv(g, 1);
  expect(J(g, 'utility354Tick()').issued).toBe(3);
  expect(J(g, 'utility354Tick()').issued).toBe(0);
  expect(view(g).bills.length).toBe(3);
  expect(view(g).totals.unpaidCount).toBe(3);
});

test('逾期标红提醒不罚钱；拒绝零副作用（假动作/假店/假账单）', () => {
  const g = fresh();
  doAct(g, 'start');
  adv(g, 29);
  doAct(g, 'issue', '1');
  adv(g, 16); // 过了十五天付款期
  const v = view(g);
  expect(v.bills[0].statusTxt).toBe('逾期未付');
  expect(v.bills[0].overdue).toBe(true);
  expect(v.totals.overdueCount).toBe(1);
  const before = snap(g);
  expect(doAct(g, 'bogus', '1').ok).toBe(false);
  expect(doAct(g, 'issue', '999').reason).toBe('store');
  expect(doAct(g, 'pay', 'util354-999').reason).toBe('bill');
  expect(doAct(g, 'pay', '__proto__').ok).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('坏档清洗：假账单收走、总额差额重算、没结清的已付退回待付、原型键不污染', () => {
  const g = fresh();
  doAct(g, 'start');
  adv(g, 29);
  doAct(g, 'issue', '1');
  ev(g, `var st = GAME.state.cross.utility354;
    st.bills[0].totalYuan = 99999999; st.bills[0].diffYuan = 88888888;
    st.bills[0].status = 'paid'; st.bills[0].settledYuan = 123; st.bills[0].paidDay = gDay;
    st.bills.push({ id: 'util354-77', storeId: '__proto__', status: 'unpaid',
      periodStartDay: 1, periodEndDay: 30, lines: [{ kind: 'elec', usage: 1, amountYuan: 1 }] });
    st.bills.push({ id: 'bogus', storeId: 1, status: 'unpaid',
      periodStartDay: 1, periodEndDay: 30, lines: [{ kind: 'elec', usage: 1, amountYuan: 1 }] });
    st.bills.push(JSON.parse(JSON.stringify(st.bills[0])));
    st.stores['__proto__'] = { lastBilledDay: 1, readings: { elec: 5 } };
    st.seq = 0; st.extraJunk = { x: 1 };`);
  const v = view(g);
  expect(v.bills.length).toBe(1);
  expect(v.bills[0].totalYuan).toBe(11209);   // 按行重算
  expect(v.bills[0].diffYuan).toBe(-491);
  expect(v.bills[0].statusTxt).toBe('待付');  // 结算额对不上差额，退回待付
  expect(ev(g, 'GAME.state.cross.utility354.seq')).toBe(77); // 序号接续防撞号
  expect(ev(g, `'extraJunk' in GAME.state.cross.utility354`)).toBe(false);
  expect(ev(g, `({}).polluted`)).toBeUndefined();
});

test('读档强制覆盖清洗防串档；旧档传 undefined 清残留', () => {
  const g = fresh();
  doAct(g, 'start');
  adv(g, 29);
  doAct(g, 'issue', '1');
  const saved = J(g, 'GAME.state.cross.utility354');
  const g2 = fresh();
  ev(g2, `utility354Restore(${JSON.stringify(saved)})`);
  expect(view(g2).bills.length).toBe(1);
  expect(view(g2).engaged).toBe(true);
  ev(g2, 'utility354Restore(undefined)');
  expect(has(g2)).toBe(false);
  expect(view(g2).engaged).toBe(false);
  // 存档格式仍为 1：状态可全量克隆往返
  expect(JSON.parse(JSON.stringify(saved)).v).toBe(1);
});

test('卡片逐店明细与账单可见，文案无架构词', () => {
  const g = fresh();
  doAct(g, 'start');
  adv(g, 29);
  doAct(g, 'issue', '1');
  const html = ev(g, `utility354CardHTML(1)`);
  expect(html).toContain('商用冷藏柜');
  expect(html).toContain('用水四处');
  expect(html).toContain('凭证 UT354-');
  expect(html).toContain('退回多计提');
  expect(html).toContain('data-util354="pay|util354-1"');
  for (const w of ['引擎', '模型', '状态机', 'LLM', '工作台', 'utility354.js']) {
    expect(html).not.toContain(w);
  }
});
