/* twin v3.83 · 设备坏了怎么传到账上（chain383a.js）：设
 * 备健康（维保台账锚/店况折算，暂缺不编）→停机折客
 * 与停机营收估算→出餐等待→差评口碑→营收利润现金→
 * 机会成本→维修工/店长/客人/总部关系，只读现账；亲
 * 手派维修工驻店排查或备应急出餐方案（两步确认、只
 * 走公司现金 misc 科目一处出口挂店号留单号凭证、同店
 * 隔三十天、拒绝零副作用、只记台账快照不改健康、未
 * 受影响店不动）；一个月回看对照。只看不落键、读档清
 * 洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。广州1店店况 50、评分
 * 4.0、日营收 ¥9,000/180㎡，健康折算 45（折客 3.0%、
 * 日营收昨日 ¥8,600、排查费 ¥3,400、应急费 ¥1,700）；
 * 健康店健康 93 不花钱；天河店维保台账锚 52（十天前
 * 管完）眼下 50.5；新店账没记全健康暂缺；旧店停业；
 * 客村店健康 67 有点老化。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'kitchen-queue-ops.js');
  load(g, 'order-review-ops.js');
  load(g, 'chain383a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城',
      kind: '粤菜', status: '营业中', area: 180, seats: 60, staff: 14,
      revenue: 9000, health: 50, rating: 4.0, mgr: '陈小梅',
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·健康店', city: '广州', zone: '天河',
      kind: '粤菜', status: '营业中', area: 150, seats: 50, staff: 12,
      revenue: 6000, health: 92, rating: 4.6, mgr: '王芳',
      lastDay: { revenue: 5900, orders: 170, netProfit: 900 } },
    { id: 3, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '茶饮', status: '营业中', area: 100, seats: 40, staff: 8,
      revenue: 7200, health: 80, rating: 4.3, mgr: '李强',
      lastDay: { revenue: 7000, orders: 200, netProfit: 800 } },
    { id: 4, name: '行无疆·新店', city: '广州', zone: '天河',
      kind: '粤菜', status: '营业中', seats: 20, mgr: '' },
    { id: 5, name: '行无疆·旧店', city: '北京', zone: '朝阳',
      kind: '快餐', status: '停业', area: 120, seats: 40, staff: 6,
      revenue: 0, health: 40, rating: 3.8, mgr: '刘洋',
      lastDay: { revenue: 3000, orders: 90 } },
    { id: 6, name: '行无疆·客村店', city: '广州', zone: '客村',
      kind: '粤菜', status: '营业中', area: 200, seats: 70, staff: 13,
      revenue: 5000, health: 65, rating: 4.2, mgr: '赵磊',
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } }
  ];
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.equipops = { v: 1, seq: 1, engagedDay: 200,
    stores: { '3': { health: 52, healthDay: 204, lastCareDay: 200,
      overhaul: null, retrofit: null, faultWarned: 0 } },
    stats: { care: 1, overhaul: 0, retrofit: 0, costTotal: 0, savedTotal: 0 },
    log: [] };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain383a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：健康停机等待差评营收利润机会成本关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain383aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.openCount).toBe(5);
  expect(v.group.faultCount).toBe(2); // 广州1店45、天河店50.5
  expect(v.rows[0].name).toBe('行无疆·广州1店'); // 健康最差排最前
  expect(v.rows[v.allRows.length - 1].name).toBe('行无疆·旧店'); // 停业排最后
  const sel = v.sel;
  expect(sel).toMatchObject({ id: '1', mgr: '陈小梅', health: 45,
    riskWord: '故障风险高', lostPct: 3.0, dailyRevYuan: 8600,
    dailyRevSrc: '昨日结算', orders: 240, netProfitYuan: 1200,
    lostRevDayYuan: 258, downtimeDays: 1, downtimeRevYuan: 8600 });
  expect(sel.waitMin).toBeGreaterThan(0);
  expect(sel.badPct).toBeGreaterThan(0);
  expect(v.chain.map(s => s.key)).toEqual(
    ['health', 'capacity', 'wait', 'review', 'money', 'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('维修工');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('总部运营');
  expect(chainText).toContain('估算');
  expect(v.steps.dispatch).toMatchObject(
    { can: true, baseYuan: 2400, subYuan: 1000, totalYuan: 3400 });
  expect(v.steps.backup).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 500, totalYuan: 1700 });
  /* 维保台账锚：52 锚十天磨损 1.5，眼下 50.5 */
  const th = J(g, 'chain383aView(3)');
  expect(th.sel.health).toBe(50.5);
  expect(th.sel.healthSrc).toBe('维保台账');
  expect(th.sel.lostPct).toBe(1.9);
  /* 账没记全：健康与日营收明说暂缺，不编 */
  const nw = J(g, 'chain383aView(4)');
  expect(nw.sel.health).toBeNull();
  expect(nw.sel.dailyRevYuan).toBeNull();
  expect(nw.missing.join('')).toContain('暂缺');
  expect(nw.chain[0].value).toBe('暂缺');
  /* 只看卡也不落键、不动任何现账（含维保台账原格） */
  const html = ev(g, 'chain383aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch383a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain383aHelp(1, 'dispatch')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(3400);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain383aHelp(1, 'dispatch', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('EQ-20261203-001');
  expect(r.totalYuan).toBe(3400);
  expect(r.healthBefore).toBe(45);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3400);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-340000);
  expect(hit.bizRef).toEqual({ type: 'chain383a', id: 1 });
  expect(hit.memo).toContain('派维修工驻店排查');
  /* 只记干预：门店与维保现账一分一毫不动，未选店不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.cross.equipops')).toEqual(before.cross.equipops);
  /* 同店冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain383aHelp(1, 'backup', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3400);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天可办下一回，走统一动作入口 */
  adv(g, 30);
  const r2 = J(g, `chain383aAct('backup', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('EQ-20270102-002');
  expect(r2.totalYuan).toBe(1700);
  /* 跨月 spend 时总账另结一笔活期利息进现金，只认凭证这笔 */
  const hit2 = J(g, 'GAME.state.money.journal')
    .find(e => String(e.memo || '').includes(r2.docNo));
  expect(hit2.amountC).toBe(-170000);
});

test('拒绝零副作用：健康店、暂缺店、停业店、假店、假种类、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain383aHelp(2, 'dispatch', true)`,   // 健康 93，白花钱
    `chain383aHelp(4, 'backup', true)`,     // 健康暂缺
    `chain383aHelp(5, 'dispatch', true)`,   // 停业
    `chain383aHelp(999, 'dispatch', true)`, // 假店
    `chain383aHelp(1, 'repair', true)`,     // 假种类（修机器走维保）
    `chain383aAct('nope', 1, true)`,
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain383aHelp(1, 'dispatch', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain383aHelp(1, 'dispatch', true)`);
  let v = J(g, 'chain383aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 3400 });
  adv(g, 30);
  /* 设备真修好了的情形：店况回升，健康跟着变，回看照实摆 */
  ev(g, 'GAME.state.stores.list[0].health = 80;');
  v = J(g, 'chain383aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].healthBefore).toBe(45);
  expect(v.history[0].healthNow).toBeGreaterThan(45);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 3400 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain383aHelp(1, 'dispatch', true)`);
  const saved = J(g, 'GAME.state.cross.chain383a');
  /* 塞假记录：花费对不上、日子在往后、重复单号、无流水
   * 凭证的近记录（想堵客村店）、原型键店号 */
  saved.entries.push(
    { kind: 'dispatch', storeId: '6', storeName: '行无疆·客村店',
      healthBefore: 67, dailyRevBefore: 4800, baseYuan: 2400,
      subYuan: 600, totalYuan: 3000, day: 214,
      docNo: 'EQ-20261203-777', basis: '假' },
    { kind: 'backup', storeId: '1', storeName: '行无疆·广州1店',
      healthBefore: 45, dailyRevBefore: 8600, baseYuan: 1200,
      subYuan: 500, totalYuan: 9999, day: 214,
      docNo: 'EQ-20261203-778', basis: '假花费' },
    { kind: 'backup', storeId: '1', storeName: '行无疆·广州1店',
      healthBefore: 45, dailyRevBefore: 8600, baseYuan: 1200,
      subYuan: 500, totalYuan: 1700, day: 999,
      docNo: 'EQ-20261203-001', basis: '假日子重复单号' },
    { kind: 'dispatch', storeId: '__proto__', storeName: '假店',
      healthBefore: 50, dailyRevBefore: 5000, baseYuan: 2400,
      subYuan: 600, totalYuan: 3000, day: 214,
      docNo: 'EQ-20261203-779', basis: '假' },
  );
  saved.stores = { '6': { storeId: '6', lastDay: 214, count: 9 } };
  ev(g, `chain383aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain383aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('EQ-20261203-001');
  /* 假冷却不算数：客村店照样能办 */
  const r = J(g, `chain383aHelp(6, 'backup', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1500);
  /* 旧档传 undefined 清残留，不串档 */
  ev(g, 'chain383aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain383aView(1)').history).toHaveLength(0);
});
