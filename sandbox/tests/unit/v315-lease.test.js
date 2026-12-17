/* v3.15 门店租约到期续租博弈：台账/半年窗口/房东开价演算/接受续签
 * 3·5 年/谈判筹码与谈崩强硬/搬迁/关店止损/逾期上浮催告/大事门/
 * 坏数据清洗/存档兼容。加载方式同 v240。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const PROP_SRC = fs.readFileSync(path.join(SB, 'storeops', 'property.js'), 'utf8');

function newGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  runInContext(PROP_SRC, g, { filename: 'property.js' });
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', zone: '陆家嘴', kind: '快餐', mgr: '赵明轩',
      area: 260, seats: 80, health: 74, rating: 4.3, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', zone: '珠江新城', kind: '茶楼', mgr: '马俊杰',
      area: 180, seats: 60, health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 5800 },
  ]; GAME.mut.money.earn(5000000, "租约深测注资");`);
  return g;
}
/* 把 2 号店租约挪到距今 daysLeft 天到期（落台账，其余照开局样子） */
function setEnd(g, daysLeft, extra) {
  ev(g, `(function(){ var s = GAME.state.stores.list[1];
    s.property = { mode: 'lease', rentPerSqm: 120, depositHeld: 43200,
      signedDay: GAME.sel.day() + ${daysLeft} - 1095, endDay: GAME.sel.day() + ${daysLeft},
      termYears: 3, escPct: 0, freeDaysLeft: 0, talk: null, mall: null, owned: null,
      relocatingUntil: null, dipUntil: null, arrears: 0, lastEscDay: null, expiryWarnedFor: null };
    ${extra || ''} })()`);
}

test('开局零变化：台账可读、窗口未开、无一家立刻到期、看界面不落状态', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  for (const id of [1, 2]) {
    const led = ev(g, `propLeaseLedger(${id})`);
    expect(led.monthlyRent).toBe(id === 1 ? 31200 : 21600);
    expect(led.window.open).toBe(false);
    expect(led.window.daysLeft).toBeGreaterThan(180);
    expect(led.startDay).toBeLessThan(214);
    expect(led.endDay).toBe(led.startDay + 1095);
    expect(led.startText).toMatch(/年.*月.*日/);
    expect(led.endText).toMatch(/年.*月.*日/);
  }
  const html = ev(g, 'propDetailHTML(2)');
  expect(html).toContain('租约台账');
  expect(html).toContain('续租窗口');
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(ev(g, 'GAME.state.stores.list[1].property')).toBeFalsy();
  ev(g, 'GAME.mut.time.advanceDays(30)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  expect(ev(g, 'GAME.state.stores.list[1].property')).toBeFalsy();
  // 新开的店从开业起算，不会一开业就逾期
  ev(g, `GAME.state.stores.list.push({ id: 9, name: '行无疆·广州2店', city: '广州', zone: '天河员村',
    area: 150, health: 88, rating: 4.3, status: '营业中', revenue: 5000, openDay: GAME.sel.day() })`);
  expect(ev(g, 'propLeaseLedger(9).window.daysLeft')).toBeGreaterThan(900);
});

test('窗口开启：房东开价确定性演算、提醒一次、四动作与后果明说', () => {
  const g = newGame();
  setEnd(g, 90);
  const led = ev(g, 'propLeaseLedger(2)');
  expect(led.window.open).toBe(true);
  expect(led.window.daysLeft).toBe(90);
  expect(led.ask.pct).toBeGreaterThanOrEqual(0.02);
  expect(led.ask.pct).toBeLessThanOrEqual(0.18);
  expect(led.ask.monthlyRent).toBe(Math.round(21600 * (1 + led.ask.pct)));
  expect(ev(g, 'propLeaseLedger(2).ask.pct')).toBe(led.ask.pct); // 同店同约每次一样
  expect(led.leverage.tenureYears).toBeGreaterThan(2.5);
  expect(led.leverage.onTime).toBe(true);
  expect(led.leverage.altZone).toBeTruthy();
  ev(g, 'propState()');
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const log = ev(g, 'GAME.state.stores.property.log');
  expect(log.some(x => x.kind === 'expiryWarn' && x.note.includes('续租窗口'))).toBe(true);
  const html = ev(g, 'propDetailHTML(2)');
  for (const s of ['续租窗口开了', '接受续签 3 年', '接受续签 5 年', '谈判压价', '到期搬迁', '关店止损', '逾期'])
    expect(html).toContain(s);
  for (const act of ['leaseRenew3', 'leaseRenew5', 'leaseClose', 'talk', 'relocate'])
    expect(html).toContain(`data-prop-act="${act}"`);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const w of ['状态机', 'LLM', '模型口径', '系数', 'tick']) expect(html).not.toContain(w);
  // 经营越好房东越敢要价（同店只改评分健康）
  const askWeak = ev(g, `(function(){ var s = GAME.state.stores.list[1];
    s.rating = 3.6; s.health = 55; return propLeaseLedger(2).ask.pct; })()`);
  const askStrong = ev(g, `(function(){ var s = GAME.state.stores.list[1];
    s.rating = 4.9; s.health = 98; return propLeaseLedger(2).ask.pct; })()`);
  expect(askStrong).toBeGreaterThan(askWeak);
});

test('接受续签：只签 3/5 年，新租金与递增真进门店成本', () => {
  const g = newGame();
  setEnd(g, 60);
  const ask = ev(g, 'propLeaseLedger(2).ask.pct');
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, 'propLeaseRenewAccept(2, { termYears: 5, escPct: 0.05 })');
  expect(r.ok).toBe(true);
  expect(r.plan.commitmentYuan).toBeGreaterThan(r.plan.newMonthlyRent * 12 * 5);
  const lease = ev(g, 'propLeaseOf(2)');
  expect(lease.rentPerSqm).toBeCloseTo(120 * (1 + ask), 2);
  expect(lease.termYears).toBe(5);
  expect(lease.escPct).toBe(0.05);
  expect(lease.endDay).toBe(214 + 5 * 365);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - r.plan.depositTopUp + r.plan.depositBack);
  // 免租期过后日租高于开局口径，差额真扣（租金单一出口）
  ev(g, `GAME.mut.time.advanceDays(${r.plan.freeDays + 1})`);
  const daily = ev(g, 'propDailyRent(2)');
  expect(daily).toBeGreaterThan(ev(g, 'propBaseDailyRent(2)'));
  const cash1 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(10)');
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash1 - (daily - 720) * 10);
  // 1 年不在续签档位里，按 3 年签
  const g2 = newGame();
  setEnd(g2, 30);
  const r2 = ev(g2, 'propLeaseRenewAccept(2, { termYears: 1, escPct: 0.03 })');
  expect(r2.ok).toBe(true);
  expect(ev(g2, 'propLeaseOf(2).termYears')).toBe(3);
});

test('谈判筹码压低底线；谈成签约，谈崩房东抬价更强硬', () => {
  const strong = newGame();
  setEnd(strong, 90);
  const t1 = ev(strong, 'propTalkStart(2)');
  expect(t1.ok).toBe(true);
  expect(t1.talk.leverage).toBeGreaterThan(0.5);
  const weak = newGame();
  setEnd(weak, 90, 's.property.rentLateCount = 3; s.property.arrears = 5000; s.property.signedDay = GAME.sel.day() - 200;');
  const t2 = ev(weak, 'propTalkStart(2)');
  expect(t2.talk.leverage).toBeLessThan(t1.talk.leverage);
  expect(t2.talk.floorPct).toBeGreaterThan(t1.talk.floorPct);
  // 筹码足：出到底线就谈成
  const offer = ev(strong, `(function(){ return propTalkOffer(2, ${t1.talk.floorPct}); })()`);
  expect(offer.agreed).toBe(true);
  // 三轮压太狠谈崩：房东价不降反抬，冷却后重谈开口更高
  const g = newGame();
  setEnd(g, 90);
  const t = ev(g, 'propTalkStart(2)');
  ev(g, 'propTalkOffer(2, -0.03)'); ev(g, 'propTalkOffer(2, -0.03)');
  const broken = ev(g, 'propTalkOffer(2, -0.03)');
  expect(broken.broken).toBe(true);
  expect(broken.talk.counterPct).toBeGreaterThan(t.talk.askPct);
  expect(ev(g, 'propLeaseOf(2).talkBrokenCount')).toBe(1);
  ev(g, 'GAME.mut.time.advanceDays(31)');
  const t3 = ev(g, 'propTalkStart(2)');
  expect(t3.ok).toBe(true);
  expect(t3.talk.askPct).toBeGreaterThan(t.talk.askPct);
});

test('到期搬迁：搬家费押金真账、关门停业、老客流失后恢复', () => {
  const g = newGame();
  setEnd(g, 20);
  const plan = ev(g, "propRelocatePlan(2, '天河员村')");
  expect(plan.ok).toBe(true);
  expect(plan.moveFee).toBe(45000);
  expect(plan.closedDays).toBe(7);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, "propRelocate(2, '天河员村')");
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 - plan.netCash);
  expect(ev(g, 'GAME.state.stores.list[1].status')).toBe('装修中');
  expect(ev(g, 'propTrafficFactor(2)')).toBe(0);
  expect(ev(g, 'propLeaseOf(2).endDay')).toBe(214 + 3 * 365);
  ev(g, 'GAME.mut.time.advanceDays(7)');
  expect(ev(g, 'GAME.state.stores.list[1].status')).toBe('营业中');
  expect(ev(g, 'propTrafficFactor(2)')).toBe(0.92); // 头一个月熟客找不着门
  ev(g, 'GAME.mut.time.advanceDays(31)');
  expect(ev(g, 'propTrafficFactor(2)')).toBe(1);
});

test('关店止损：未到期扣清场加两个月租金，到期只扣清场费', () => {
  const g = newGame();
  setEnd(g, 60);
  const plan = ev(g, 'propLeaseClosePlan(2)');
  expect(plan.penalty).toBe(43200);
  expect(plan.netBack).toBe(43200 - 20000 - 43200);
  const cash0 = ev(g, 'GAME.sel.cash()');
  const r = ev(g, 'propLeaseClose(2)');
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0 + plan.netBack);
  expect(ev(g, 'propLeaseOf(2).mode')).toBe('closed');
  expect(ev(g, 'propDailyRent(2)')).toBe(0);
  expect(ev(g, 'propTrafficFactor(2)')).toBe(0);
  expect(ev(g, 'GAME.state.stores.list[1].status')).toBe('已关店');
  const g2 = newGame();
  setEnd(g2, -5);
  const plan2 = ev(g2, 'propLeaseClosePlan(2)');
  expect(plan2.expired).toBe(true);
  expect(plan2.penalty).toBe(0);
  expect(plan2.netBack).toBe(43200 - 20000);
});

test('逾期不处理：自动上浮续一个月并催告，逐月累封顶六个月', () => {
  const g = newGame();
  setEnd(g, 10);
  ev(g, 'propState()');
  const cash0 = ev(g, 'GAME.sel.cash()');
  ev(g, 'GAME.mut.time.advanceDays(11)'); // 到期后第一天
  let lease = ev(g, 'propLeaseOf(2)');
  expect(lease.overdueMonths).toBe(1);
  expect(lease.rentPerSqm).toBeCloseTo(126, 2);
  expect(lease.endDay).toBe(214 + 10 + 30);
  expect(ev(g, 'GAME.sel.cash()')).toBeLessThan(cash0); // 上浮租金真扣
  const log = ev(g, 'GAME.state.stores.property.log');
  expect(log.some(x => x.kind === 'leaseOverdue' && x.note.includes('催告'))).toBe(true);
  ev(g, 'GAME.mut.time.advanceDays(31)');
  lease = ev(g, 'propLeaseOf(2)');
  expect(lease.overdueMonths).toBe(2);
  expect(lease.rentPerSqm).toBeCloseTo(132.3, 2);
  ev(g, 'GAME.mut.time.advanceDays(300)');
  lease = ev(g, 'propLeaseOf(2)');
  expect(lease.overdueMonths).toBeGreaterThan(6);
  expect(lease.rentPerSqm).toBeCloseTo(120 * Math.pow(1.05, 6), 1); // 封顶不再涨
  // 没碰过物业的店逾期了台账才落下来，照样上浮
  const g2 = newGame();
  const end = ev(g2, 'propLeaseLedger(2).endDay');
  ev(g2, `GAME.mut.time.advanceDays(${end - 214 + 2})`);
  ev(g2, 'GAME.mut.time.advanceDays(1)');
  expect(ev(g2, 'propLeaseOf(2).overdueMonths')).toBeGreaterThanOrEqual(1);
  expect(ev(g2, 'propLeaseOf(2).rentPerSqm')).toBeGreaterThan(120);
});

test('拒绝零副作用：未到窗口、现金不够、大事门拦截都不动钱不动店', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  expect(ev(g, 'propLeaseRenewAccept(2, { termYears: 3 })').ok).toBe(false);
  expect(ev(g, 'GAME.state.stores.list[1].property')).toBeFalsy();
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0);
  setEnd(g, 60);
  ev(g, 'GAME.state.money.cash = 10');
  const before = ev(g, 'JSON.stringify(GAME.state.stores.list[1].property)');
  expect(ev(g, 'propLeaseRenewAccept(2, { termYears: 5, escPct: 0.08 })').ok).toBe(false);
  expect(ev(g, 'JSON.stringify(GAME.state.stores.list[1].property)')).toBe(before);
  expect(ev(g, 'GAME.sel.cash()')).toBe(10);
  // 大事聚合门：续签承诺与搬迁投入都被拦，亲手拍板才放行
  const g2 = newGame();
  setEnd(g2, 60);
  ev(g2, `governanceMajorExecuteGate = function (kind, amt, opts) {
    if (opts && opts.founderConfirmed) return null;
    return { ok: false, needFounderConfirm: true, blockedBy: ['founder'],
      majorKind: kind, amountYuan: amt, reason: '须亲手拍板' };
  };`);
  const cash2 = ev(g2, 'GAME.sel.cash()');
  const before2 = ev(g2, 'JSON.stringify(GAME.state.stores.list[1].property)');
  const blocked = ev(g2, 'propLeaseRenewAccept(2, { termYears: 3, escPct: 0.03 })');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.majorKind).toBe('contingent');
  expect(blocked.amountYuan).toBeGreaterThan(21600 * 12 * 3);
  expect(ev(g2, "propRelocate(2, '天河员村')").ok).toBe(false);
  expect(ev(g2, 'GAME.sel.cash()')).toBe(cash2);
  expect(ev(g2, 'JSON.stringify(GAME.state.stores.list[1].property)')).toBe(before2);
  expect(ev(g2, 'propLeaseRenewAccept(2, { termYears: 3, escPct: 0.03, founderConfirmed: true })').ok).toBe(true);
});

test('坏数据清洗与存档兼容：旧档无新字段照读，往返不丢台账', () => {
  const g = newGame();
  ev(g, `GAME.state.stores.list[1].property = { mode: 'lease', rentPerSqm: -50,
    depositHeld: '乱写', escPct: 9, signedDay: 'x', endDay: 'x',
    overdueMonths: 999, rentLateCount: -3, talkBrokenCount: 'x', arrears: -100 };`);
  const led = ev(g, 'propLeaseLedger(2)');
  expect(led.rentPerSqm).toBe(0);
  expect(led.monthlyRent).toBe(0);
  expect(led.escPct).toBe(0.15);
  expect(led.overdueMonths).toBe(24);
  expect(led.leverage.rentLateCount).toBe(0);
  expect(Number.isFinite(ev(g, 'propDailyRent(2)'))).toBe(true);
  // 旧档（无 v3.15 字段）懒种子
  const g2 = newGame();
  setEnd(g2, 90);
  const snapshot = ev(g2, 'JSON.stringify(GAME.state.stores)');
  const g3 = newGame();
  ev(g3, `GAME.state.stores = JSON.parse(${JSON.stringify(snapshot)})`);
  ev(g3, 'propRestore()');
  const led3 = ev(g3, 'propLeaseLedger(2)');
  expect(led3.window.open).toBe(true);
  expect(led3.overdueMonths).toBe(0);
  expect(led3.monthlyRent).toBe(21600);
  expect(ev(g3, 'typeof GAME.mut.property.leaseLedger')).toBe('function');
  expect(ev(g3, 'typeof GAME.mut.property.leaseRenewAccept')).toBe('function');
  expect(ev(g3, 'typeof GAME.mut.property.leaseClose')).toBe('function');
});
