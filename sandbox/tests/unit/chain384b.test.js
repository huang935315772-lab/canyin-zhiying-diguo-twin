/* twin v3.84 · 抽检怎么传到账上（chain384b.js）：
 * 临期过期批次→抽检风险巡查→整改成本→口碑客流→营
 * 收现金，关系链店长-仓管-市监-总部合规，投诉不等
 * 于违法、预警不等于违法，只读现账暂缺明说；亲手全
 * 店自查清临期或临期清仓去化（两步确认、只走公司现
 * 金 misc 科目一处出口挂门店编号留单号凭证、同店隔
 * 三十天、拒绝零副作用、只记台账快照不改仓量风险排
 * 期不替市监认定、未受影响门店不动）；一个月回看对
 * 照。只看不落键、读档清洗防假记录挤占。 */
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
 * ¥12,000、300 单、客单 ¥40、评分 4.6，食安风险
 * 62 分，仓里临期 3 批（过期 1 批）货值 ¥8,600，
 * 市监下一轮 2026年12月10日，投诉线索 2 条、案件
 * 1 件整改预估 ¥3,800；客村店 ¥6,000、200 单、风
 * 险 30 分。全店自查底钱 ¥900 + 跑动 ¥600 =
 * ¥1,500，临期清仓 ¥1,500 + ¥1,000 = ¥2,500。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain384b.js');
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
      zone: '老城', kind: '粤菜', mgr: '刘洋', rating: 4.1,
      lastDay: { revenue: 3000, orders: 100 } }
  ];
  function expiryOpsView() {
    return { batches: [
      { inv: '五花肉（冷鲜）', qty: 240, unit: 'kg', value: 4200,
        expired: true, deadlineTxt: '2026年12月2日' },
      { inv: '青菜（时令）', qty: 640, unit: 'kg', value: 2900,
        expired: false, deadlineTxt: '2026年12月5日' },
      { inv: '鸡蛋', qty: 300, unit: 'kg', value: 1500,
        expired: false, deadlineTxt: '2026年12月9日' }
    ], expiredCount: 1, totalValue: 8600 };
  }
  function compliance360View(storeId) {
    if (String(storeId) === '1') return { known: true, riskScore: 62,
      riskLevelName: '偏高', worstRisk: { name: '临期食材' },
      health: 68, expiredCount: 1, due30Count: 1,
      gov: { clues: [{}], cases: [] } };
    if (String(storeId) === '2') return { known: true, riskScore: 30,
      riskLevelName: '留意', worstRisk: { name: '食品留样' },
      health: 82, expiredCount: 0, due30Count: 0,
      gov: { clues: [], cases: [] } };
    return { known: false, riskScore: null, gov: { clues: [], cases: [] } };
  }
  function reg366View(storeId) {
    if (String(storeId) !== '1') return {
      patrol: { nextDateTxt: '2026年12月20日', daysUntil: 17,
        cycleDays: 45, focus: ['后厨卫生'] },
      clues: [], cases: [],
      complaint: { clueCount: 0, openCaseCount: 0 } };
    return {
      patrol: { nextDateTxt: '2026年12月10日', daysUntil: 7,
        cycleDays: 30, focus: ['进货台账', '食品留样'] },
      clues: [{}, {}, {}],
      cases: [{ status: 'ordered', rectifyCost: 3800, fineYuan: 0 }],
      complaint: { clueCount: 2, openCaseCount: 1 } };
  }`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain384b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：批次风险巡查整改口碑客流营收现金，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `chain384bView(1)`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.rows[0].name).toBe('行无疆·广州1店'); // 风险最要紧排最前
  const sel = v.sel;
  expect(sel).toMatchObject({ id: '1', dailyRev: 12000, orders: 300,
    ticket: 40, tradeSrc: '昨日', rating: 4.6, riskScore: 62 });
  expect(sel.batch).toMatchObject({ count: 3, expiredCount: 1,
    valueYuan: 8600 });
  expect(sel.batch.worst.inv).toBe('五花肉（冷鲜）');
  expect(sel.compliance).toMatchObject({ riskScore: 62,
    riskLevelName: '偏高', worstName: '临期食材', expiredLicenses: 1 });
  expect(sel.patrol).toMatchObject({ nextTxt: '2026年12月10日',
    daysUntil: 7, cycleDays: 30, clueCount: 3, openCaseCount: 1,
    rectifyYuan: 3800, complaintClues: 2 });
  expect(v.group).toMatchObject({ openCount: 2, dailyRevYuan: 18000,
    orders: 500, batchCount: 3, expiredCount: 1, batchValueYuan: 8600 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['batch', 'inspect', 'rectify', 'reputation', 'traffic', 'cash', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('压着 3 批临期食材，货值约 ¥8,600');
  expect(chainText).toContain('1 批已经过了处置期限');
  expect(chainText).toContain('不上桌、不进员工餐');
  expect(chainText).toContain('食安风险约 62 分（偏高）');
  expect(chainText).toContain('市监下一轮巡查排在2026年12月10日');
  expect(chainText).toContain('预警不等于违法、线索不等于违法');
  expect(chainText).toContain('整改预估约 ¥3,800');
  expect(chainText).toContain('全店自查清临期眼下要花 ¥1,500');
  expect(chainText).toContain('临期清仓去化花 ¥2,500');
  expect(chainText).toContain('投诉不等于违法');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('仓管守着总部仓的批次与期限');
  expect(chainText).toContain('总部合规把各店风险与证照摆在一起盯');
  expect(v.text).toContain('投诉不等于违法、预警不等于违法');
  expect(v.steps.selfcheck).toMatchObject({ baseYuan: 900,
    subYuan: 600, totalYuan: 1500, can: true });
  expect(v.steps.clearance).toMatchObject({ baseYuan: 1500,
    subYuan: 1000, totalYuan: 2500, can: true });
  const html = ev(g, 'chain384bCardHTML()');
  expect(html).toContain('▲ 哪家店抽检风险最要紧');
  expect(html).toContain('¥ 全店自查清临期');
  expect(html).toContain('¥ 临期清仓去化');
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

test('现账暂缺明说：批次风险巡查读不到不编，清仓不凭空花钱，停业店婉拒', () => {
  const g = fresh();
  ev(g, `expiryOpsView = undefined; compliance360View = undefined;
    reg366View = undefined;`);
  const v = J(g, `chain384bView(1)`);
  expect(v.sel.batch).toBeNull();
  expect(v.sel.compliance).toBeNull();
  expect(v.sel.patrol).toBeNull();
  expect(v.sel.riskScore).toBeNull();
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('临期过期批次暂缺');
  expect(chainText).toContain('食安风险与巡查排期都暂缺');
  expect(chainText).toContain('预警不等于违法');
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.selfcheck.can).toBe(true); // 自查照常可办
  expect(v.steps.clearance.can).toBe(false); // 清仓不凭空花钱
  const before = snap(g);
  const r = J(g, `chain384bHelp(1, 'clearance', true)`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('不凭空花钱');
  const r3 = J(g, `chain384bHelp(3, 'selfcheck', true)`);
  expect(r3.ok).toBe(false);
  expect(r3.msg).toContain('没在营业');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 仓里没有临期批次：清仓没货可清，整笔不办
  const g2 = fresh();
  ev(g2, `expiryOpsView = function () {
    return { batches: [], expiredCount: 0, totalValue: 0 }; };`);
  const v2 = J(g2, `chain384bView(1)`);
  expect(v2.chain[0].text).toContain('没有临期批次');
  expect(v2.steps.clearance.can).toBe(false);
  expect(v2.steps.clearance.why).toContain('没货可清');
  const before2 = snap(g2);
  const r2 = J(g2, `chain384bHelp(1, 'clearance', true)`);
  expect(r2.ok).toBe(false);
  expect(snap(g2)).toEqual(before2);
  expect(hasKey(g2)).toBe(false);
});

test('亲手干预：两步确认、真扣现金记凭证、不改现账、别店不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `chain384bView(2).sel`);
  const ask = J(g, `chain384bHelp(1, 'selfcheck')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1500);
  expect(ask.msg).toContain('不替市监认定');
  expect(ask.msg).toContain('投诉不等于违法、预警不等于违法');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `chain384bHelp(1, '全店自查清临期', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^CJ-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'selfcheck', dailyRevBefore: 12000,
    ordersBefore: 300, ticketBefore: 40, batchCountBefore: 3,
    expiredCountBefore: 1, batchValueBefore: 8600,
    riskScoreBefore: 62, ratingBefore: 4.6,
    baseYuan: 900, subYuan: 600, totalYuan: 1500 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1500);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-1500 * 100);
  expect(String(hit.bizRef.id)).toBe('1'); // 挂门店编号
  expect(hit.bizRef.type).toBe('chain384b');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  const otherAfter = J(g, `chain384bView(2).sel`);
  delete otherBefore.revShareCashPct;
  delete otherAfter.revShareCashPct;
  expect(otherAfter).toEqual(otherBefore); // 未受影响门店不动
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `chain384bHelp(1, 'clearance', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别店不受这家冷却影响：客村店临期清仓照一天营收算费
  const clear = J(g, `chain384bAct('clearance', 2, true)`);
  expect(clear.ok).toBe(true);
  expect(clear.docNo).toMatch(/-002$/);
  expect(clear).toMatchObject({ dailyRevBefore: 6000, ordersBefore: 200,
    ticketBefore: 30, batchCountBefore: 3, expiredCountBefore: 1,
    riskScoreBefore: 30, ratingBefore: 4.4,
    baseYuan: 1500, subYuan: 500, totalYuan: 2000 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, `chain384bView(1)`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 3500 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('临期批次办时3 批、眼下3 批');
  expect(hist.text).toContain('食安风险办时62 分、眼下62 分');
});

test('现金不够与假店拒绝零副作用；读档清洗假记录挤不掉真记录', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000;');
  const poor = snap(g);
  const r1 = J(g, `chain384bHelp(1, 'selfcheck', true)`);
  expect(r1.ok).toBe(false);
  expect(r1.msg).toContain('还差');
  const r2 = J(g, `chain384bHelp(999, 'selfcheck', true)`);
  expect(r2.ok).toBe(false);
  expect(snap(g)).toEqual(poor);
  expect(hasKey(g)).toBe(false);

  ev(g, 'GAME.state.money.cash = 500000;');
  const real = J(g, `chain384bHelp(1, 'selfcheck', true)`);
  expect(real.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain384b');
  // 塞假记录：同单号换店换种类、客单对不上、过期多于临期、未来日子、假上回日子
  saved.entries.push(
    { kind: 'clearance', storeId: '2', storeName: '假店',
      dailyRevBefore: 12000, ordersBefore: 300, ticketBefore: 40,
      batchCountBefore: 3, expiredCountBefore: 1, batchValueBefore: 8600,
      riskScoreBefore: 30, ratingBefore: 4.4,
      baseYuan: 1500, subYuan: 1000, totalYuan: 2500,
      day: 214, docNo: real.docNo },
    { kind: 'selfcheck', storeId: '1', storeName: '行无疆·广州1店',
      dailyRevBefore: 12000, ordersBefore: 300, ticketBefore: 99,
      batchCountBefore: 3, expiredCountBefore: 1, batchValueBefore: 8600,
      baseYuan: 900, subYuan: 600, totalYuan: 1500,
      day: 214, docNo: 'CJ-20261203-777' },
    { kind: 'selfcheck', storeId: '1', storeName: '行无疆·广州1店',
      dailyRevBefore: 12000, ordersBefore: 300, ticketBefore: 40,
      batchCountBefore: 1, expiredCountBefore: 3, batchValueBefore: 8600,
      baseYuan: 900, subYuan: 600, totalYuan: 1500,
      day: 214, docNo: 'CJ-20261203-778' },
    { kind: 'selfcheck', storeId: '1', storeName: '行无疆·广州1店',
      dailyRevBefore: 12000, ordersBefore: 300, ticketBefore: 40,
      batchCountBefore: 3, expiredCountBefore: 1, batchValueBefore: 8600,
      baseYuan: 900, subYuan: 600, totalYuan: 1500,
      day: 999, docNo: 'CJ-20261203-779' });
  saved.stores = { 1: { storeId: '1', lastDay: 214, count: 99 },
    2: { storeId: '2', lastDay: 214, count: 5 } };
  ev(g, `chain384bRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain384bView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe(real.docNo);
  expect(v.sel.helpCount).toBe(1);
  // 假上回日子堵不了客村店真干预
  const clear = J(g, `chain384bAct('clearance', 2, true)`);
  expect(clear.ok).toBe(true);
  // 旧档传 undefined 清残留
  ev(g, 'chain384bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
});
