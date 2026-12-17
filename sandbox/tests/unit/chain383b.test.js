/* twin v3.83 · 商圈热闹怎么传到账上（chain383b.js）：
 * 周边人流/竞品/活动→进店率客流→订单客单→营收毛利
 * 现金，关系链街坊-竞品-店长-区域，只读现账暂缺明
 * 说；亲手街口迎客守热闹或商圈联动抢客流（两步确
 * 认、只走公司现金 misc 科目一处出口挂门店编号留单
 * 号凭证、同店隔三十天、拒绝零副作用、只记台账快照
 * 不改人流竞品活动不另加来客、未受影响门店不动）；
 * 一个月回看对照。只看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。广州1店昨日营收
 * ¥12,000、300 单、客单 ¥40，本月毛利率 65%，贴店竞
 * 品 2 家、活动 1 件在招客；客村店 ¥6,000、200 单。
 * 街口迎客底钱 ¥1,200 + 跑动 ¥1,000 = ¥2,200，商圈
 * 联动 ¥2,000 + ¥1,400 = ¥3,400。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain383b.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', status: '营业中', city: '广州',
      zone: '天河商圈', kind: '粤菜', mgr: '陈小梅', seats: 80,
      rating: 4.6, lastDay: { revenue: 12000, orders: 300 } },
    { id: 2, name: '行无疆·客村店', status: '营业中', city: '广州',
      zone: '客村商圈', kind: '快餐', mgr: '李强', seats: 60,
      rating: 4.4, lastDay: { revenue: 6000, orders: 200 } },
    { id: 3, name: '行无疆·旧店', status: '停业', city: '广州',
      zone: '老城', kind: '粤菜', mgr: '刘洋',
      lastDay: { revenue: 3000, orders: 100 } }
  ];
  GAME.state.rivals = {
    brands: [
      { id: 'r-a', name: '粤香楼' },
      { id: 'r-b', name: '茶餐厅联盟' },
      { id: 'r-c', name: '快餐王' }
    ],
    stores: [
      { id: 'rs1', brandId: 'r-a', anchorStoreId: 1, state: '营业中' },
      { id: 'rs2', brandId: 'r-b', anchorStoreId: 1, state: '营业中' },
      { id: 'rs3', brandId: 'r-c', anchorStoreId: 2, state: '营业中' }
    ]
  };
  function popFlowOf(store, day) {
    return { topDestName: '购物逛街', topModeName: '步行',
      topPeriodName: '晚高峰', dayName: '工作日', rough: false,
      periods: [
        { id: 'morning', name: '早高峰', share: 0.15, strength: 40 },
        { id: 'lunch', name: '午市', share: 0.30, strength: 70 },
        { id: 'evening', name: '晚高峰', share: 0.40, strength: 100 },
        { id: 'night', name: '夜宵', share: 0.15, strength: 45 }
      ], prog: null };
  }
  function mktLedgerView() {
    return { running: [
      { name: '天河逛街季', storeIds: ['1'], endDay: 230 },
      { name: '客村午市券', storeIds: ['2'], endDay: 225 }
    ] };
  }
  var DynCity = { pedSplit: function (o) {
    return { rate: 0.25, entered: o.arrived,
      passersby: Math.round(o.arrived / 0.25) };
  } };
  function cost354StoreView(storeId) {
    if (String(storeId) !== '1') return { known: false };
    return { known: true, ymTxt: '2026年12月', revC: 30000000,
      variable: { rows: [{ acct: 'food', amtC: 10500000 }] } };
  }`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  rivals: GAME.state.rivals, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain383b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：人流竞品活动进店订单客单营收毛利现金，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `chain383bView(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.rows[0].name).toBe('行无疆·广州1店'); // 客流最旺排最前
  const sel = v.sel;
  expect(sel).toMatchObject({ id: '1', dailyRev: 12000, orders: 300,
    ticket: 40, tradeSrc: '昨日', grossPct: 65, dailyGrossYuan: 7800 });
  expect(sel.flow).toMatchObject({ topDestName: '购物逛街',
    topPeriodName: '晚高峰', topSharePct: 40, topStrength: 100 });
  expect(sel.rivals).toMatchObject({ count: 2, storeCount: 2 });
  expect(sel.rivals.names).toEqual(['粤香楼', '茶餐厅联盟']);
  expect(sel.activities.count).toBe(1);
  expect(sel.enter).toMatchObject({ ratePct: 25, passersby: 1200, entered: 300 });
  expect(v.group).toMatchObject({ openCount: 2, dailyRevYuan: 18000,
    orders: 500, cityStoreCount: 2, cityDailyRevYuan: 18000 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['flow', 'rival', 'enter', 'orders', 'gross', 'cash', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('门口的人多半是去购物逛街的');
  expect(chainText).toContain('晚高峰');
  expect(chainText).toContain('开的竞品有 2 家（粤香楼、茶餐厅联盟）');
  expect(chainText).toContain('1 件活动在招客（天河逛街季');
  expect(chainText).toContain('约 25% 进店');
  expect(chainText).toContain('客单价约 ¥40');
  expect(chainText).toContain('毛利 ¥195,000');
  expect(chainText).toContain('这一天毛利约 ¥7,800');
  expect(chainText).toContain('街口迎客守热闹眼下要花 ¥2,200');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('广州这一片自家营业店 2 家');
  expect(v.steps.street).toMatchObject({ baseYuan: 1200,
    subYuan: 1000, totalYuan: 2200, can: true });
  expect(v.steps.joint).toMatchObject({ baseYuan: 2000,
    subYuan: 1400, totalYuan: 3400, can: true });
  const html = ev(g, 'chain383bCardHTML()');
  expect(html).toContain('▲ 哪家店客流最旺');
  expect(html).toContain('¥ 街口迎客守热闹');
  expect(html).toContain('¥ 商圈联动抢客流');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '工作台', '指挥中心', '模型口径']) {
    expect(html).not.toContain(bad);
  }
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替别家的账落键
});

test('现账暂缺明说：人流竞品活动进店毛利读不到不编，停业店婉拒', () => {
  const g = fresh();
  ev(g, `popFlowOf = undefined; mktLedgerView = undefined;
    DynCity = undefined; cost354StoreView = undefined;
    delete GAME.state.rivals;`);
  const v = J(g, `chain383bView(1)`);
  expect(v.sel.flow).toBeNull();
  expect(v.sel.rivals).toBeNull();
  expect(v.sel.activities).toBeNull();
  expect(v.sel.enter).toBeNull();
  expect(v.sel.gross).toBeNull();
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('周边人流暂缺');
  expect(chainText).toContain('贴店竞品与在办活动都暂缺');
  expect(chainText).toContain('不拿单量硬编进店率');
  expect(chainText).toContain('本月毛利暂缺');
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  const r = J(g, `chain383bHelp(3, 'street', true)`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('没在营业');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
});

test('亲手干预：两步确认、真扣现金记凭证、不改现账、别店不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `chain383bView(2).sel`);
  const ask = J(g, `chain383bHelp(1, 'street')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2200);
  expect(ask.msg).toContain('不另加一截来客');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `chain383bHelp(1, '街口迎客守热闹', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^DQ-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'street', dailyRevBefore: 12000,
    ordersBefore: 300, ticketBefore: 40, rivalCountBefore: 2,
    activityCountBefore: 1, grossPctBefore: 65,
    baseYuan: 1200, subYuan: 1000, totalYuan: 2200 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-2200 * 100);
  expect(String(hit.bizRef.id)).toBe('1'); // 挂门店编号
  expect(hit.bizRef.type).toBe('chain383b');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.rivals')).toEqual(before.rivals);
  const otherAfter = J(g, `chain383bView(2).sel`);
  delete otherBefore.revShareCashPct;
  delete otherAfter.revShareCashPct;
  expect(otherAfter).toEqual(otherBefore);
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `chain383bHelp(1, 'joint', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别店不受这家冷却影响：客村店商圈联动照一天营收算费
  const joint = J(g, `chain383bAct('joint', 2, true)`);
  expect(joint.ok).toBe(true);
  expect(joint.docNo).toMatch(/-002$/);
  expect(joint).toMatchObject({ dailyRevBefore: 6000, ordersBefore: 200,
    ticketBefore: 30, rivalCountBefore: 1, activityCountBefore: 1,
    baseYuan: 2000, subYuan: 700, totalYuan: 2700 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, `chain383bView(1)`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 4900 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('一天营收办时¥12,000、眼下¥12,000');
});

test('现金不够与假店拒绝零副作用；读档清洗假记录挤不掉真记录', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000;');
  const poor = snap(g);
  const r1 = J(g, `chain383bHelp(1, 'street', true)`);
  expect(r1.ok).toBe(false);
  expect(r1.msg).toContain('还差');
  const r2 = J(g, `chain383bHelp(999, 'street', true)`);
  expect(r2.ok).toBe(false);
  expect(snap(g)).toEqual(poor);
  expect(hasKey(g)).toBe(false);

  ev(g, 'GAME.state.money.cash = 500000;');
  const real = J(g, `chain383bHelp(1, 'street', true)`);
  expect(real.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain383b');
  // 塞假记录：同单号换店、客单对不上、未来日子、假上回日子
  saved.entries.push(
    { kind: 'joint', storeId: '2', storeName: '假店', dailyRevBefore: 12000,
      ordersBefore: 300, ticketBefore: 40, rivalCountBefore: 0,
      activityCountBefore: 0, grossPctBefore: 50,
      baseYuan: 2000, subYuan: 1400, totalYuan: 3400,
      day: 214, docNo: real.docNo },
    { kind: 'street', storeId: '1', storeName: '行无疆·广州1店',
      dailyRevBefore: 12000, ordersBefore: 300, ticketBefore: 99,
      baseYuan: 1200, subYuan: 1000, totalYuan: 2200,
      day: 214, docNo: 'DQ-20261203-777' },
    { kind: 'street', storeId: '1', storeName: '行无疆·广州1店',
      dailyRevBefore: 12000, ordersBefore: 300, ticketBefore: 40,
      baseYuan: 1200, subYuan: 1000, totalYuan: 2200,
      day: 999, docNo: 'DQ-20261203-778' });
  saved.stores = { 1: { storeId: '1', lastDay: 214, count: 99 },
    2: { storeId: '2', lastDay: 214, count: 5 } };
  ev(g, `chain383bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain383bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe(real.docNo);
  expect(v.sel.helpCount).toBe(1);
  // 假上回日子堵不了客村店真干预
  const joint = J(g, `chain383bAct('joint', 2, true)`);
  expect(joint.ok).toBe(true);
  // 旧档传 undefined 清残留
  ev(g, 'chain383bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
});
