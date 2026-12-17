/* twin v3.84 · 人走了怎么传到账上（chain384a.js）：满
 * 意度与月流失率估算→招聘培训成本→排班缺口→出餐服
 * 务→营收利润现金→机会成本→店长/员工/总部人事/客人
 * 关系，只读现账；亲手办留人谈话或加急补招（两步确
 * 认、只走公司现金 misc 科目一处出口挂店号留单号凭
 * 证、同店隔三十天、拒绝零副作用、只记台账快照不改
 * 满意度与缺口、未受影响店不动）；一个月回看对照。只
 * 看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。广州1店在岗 12 人（店
 * 长 55 分、店员平均约 56.4 分、全店约 56.3 分、3 人
 * 不到五十分），编制 14、排班缺 2 人，月流失率估算约
 * 6.7%、一个月约走 0.8 人、补人约花 ¥2,880，日营收
 * 昨日 ¥8,600、留人谈话 ¥2,200、加急补招 ¥3,600；人
 * 心稳店满意度约 80 分不缺口不花钱；客村店满意度约
 * 61.8 分、缺 1 人；新店人心与缺口都暂缺；旧店停业；
 * 缺口店满意度暂缺但排班缺 2 人，照样能办。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'kitchen-queue-ops.js');
  load(g, 'order-review-ops.js');
  load(g, 'chain384a.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城',
      kind: '粤菜', status: '营业中', area: 180, seats: 60, staff: 14,
      revenue: 9000, health: 80, rating: 4.0, mgr: '陈小梅',
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·人心稳店', city: '广州', zone: '天河',
      kind: '粤菜', status: '营业中', area: 150, seats: 50, staff: 12,
      revenue: 6000, health: 92, rating: 4.6, mgr: '王芳',
      lastDay: { revenue: 5900, orders: 170, netProfit: 900 } },
    { id: 3, name: '行无疆·客村店', city: '广州', zone: '客村',
      kind: '粤菜', status: '营业中', area: 200, seats: 70, staff: 11,
      revenue: 5000, health: 85, rating: 4.2, mgr: '赵磊',
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 4, name: '行无疆·新店', city: '广州', zone: '天河',
      kind: '粤菜', status: '营业中', seats: 20, mgr: '' },
    { id: 5, name: '行无疆·旧店', city: '北京', zone: '朝阳',
      kind: '快餐', status: '停业', area: 120, seats: 40, staff: 6,
      revenue: 0, health: 40, rating: 3.8, mgr: '刘洋',
      lastDay: { revenue: 3000, orders: 90 } },
    { id: 6, name: '行无疆·缺口店', city: '广州', zone: '番禺',
      kind: '茶饮', status: '营业中', area: 100, seats: 40, staff: 10,
      revenue: 5000, health: 88, rating: 4.3, mgr: '周杰',
      lastDay: { revenue: 4800, orders: 160, netProfit: 600 } }
  ];
  var crew = function (mgrSat, sats) {
    return [{ role: 'manager', satisfaction: mgrSat }].concat(
      sats.map(function (v, i) {
        return { role: i % 3 === 0 ? 'chef' : i % 3 === 1 ? 'server' : 'cashier',
          satisfaction: v };
      }));
  };
  GAME.state.sim2 = { emp3: {
    staff: {
      '1': crew(55, [42, 45, 48, 52, 55, 58, 60, 62, 64, 66, 68]),
      '2': crew(82, [80, 80, 80, 80, 80, 80, 80, 80, 80, 80, 80]),
      '3': crew(60, [62, 62, 62, 62, 62, 62, 62, 62, 62]),
      '5': crew(40, [38, 40, 42, 44, 46])
    },
    recruit: { seq: 0, stores: {
      '1': { seededTarget: 14, posting: null, log: [], hireSeq: 0,
        vacancies: [{ role: 'chef', sinceDay: 200 },
          { role: 'server', sinceDay: 205 }] },
      '2': { seededTarget: 12, posting: null, log: [], hireSeq: 0,
        vacancies: [] },
      '3': { seededTarget: 11, posting: null, log: [], hireSeq: 0,
        vacancies: [{ role: 'server', sinceDay: 210 }] },
      '6': { seededTarget: 12, posting: null, log: [], hireSeq: 0,
        vacancies: [{ role: 'chef', sinceDay: 208 },
          { role: 'cashier', sinceDay: 209 }] }
    } }
  } };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  sim2: (GAME.state.sim2 && GAME.state.sim2.emp3) || null,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain384a)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：流失补人缺口出餐营收利润机会成本关系，暂缺不编，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'chain384aView()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group.openCount).toBe(5);
  expect(v.group.riskCount).toBe(3); // 广州1店、客村店、缺口店
  expect(v.group.totalVacancy).toBe(5);
  expect(v.rows[0].name).toBe('行无疆·广州1店'); // 满意度最低排最前
  expect(v.rows[v.allRows.length - 1].name).toBe('行无疆·旧店'); // 停业排最后
  const sel = v.sel;
  expect(sel).toMatchObject({ id: '1', mgr: '陈小梅', avgSat: 56.3,
    mgrSat: 55, crewAvgSat: 56.4, quitWarn: 3, onboard: 12, target: 14,
    vacancy: 2, gapPct: 14.3, riskWord: '人心浮动', turnoverPct: 6.7,
    leaversPerMonth: 0.8, replaceMonthYuan: 2880,
    dailyRevYuan: 8600, dailyRevSrc: '昨日结算', orders: 240,
    netProfitYuan: 1200 });
  expect(sel.lostPct).toBeGreaterThan(0);
  expect(sel.waitMin).toBeGreaterThan(0);
  expect(sel.badPct).toBeGreaterThan(0);
  expect(v.chain.map(s => s.key)).toEqual(
    ['turnover', 'replace', 'gap', 'service', 'money', 'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('员工');
  expect(chainText).toContain('总部人事');
  expect(chainText).toContain('客人');
  expect(chainText).toContain('估算');
  expect(chainText).toContain('厨师 1 人');
  expect(v.steps.retain).toMatchObject(
    { can: true, baseYuan: 1500, subYuan: 700, totalYuan: 2200 });
  expect(v.steps.rush).toMatchObject(
    { can: true, baseYuan: 2600, subYuan: 1000, totalYuan: 3600 });
  /* 满意度暂缺但排班缺口在：照样能办，不编满意度 */
  const gap = J(g, 'chain384aView(6)');
  expect(gap.sel.avgSat).toBeNull();
  expect(gap.sel.vacancy).toBe(2);
  expect(gap.chain[0].value).toBe('暂缺');
  expect(gap.steps.retain.can).toBe(true);
  /* 账没记全：满意度、缺口与日营收明说暂缺，不编 */
  const nw = J(g, 'chain384aView(4)');
  expect(nw.sel.avgSat).toBeNull();
  expect(nw.sel.vacancy).toBeNull();
  expect(nw.sel.dailyRevYuan).toBeNull();
  expect(nw.missing.join('')).toContain('暂缺');
  /* 只看卡也不落键、不动任何现账（含在岗与招聘原格） */
  const html = ev(g, 'chain384aCardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-ch384a-act');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问一句、确认真扣公司现金一处留单号，冷却防双计', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `chain384aHelp(1, 'retain')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2200);
  expect(ask.msg).toContain('什么都还没变');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  const r = J(g, `chain384aHelp(1, 'retain', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('HR-20261203-001');
  expect(r.totalYuan).toBe(2200);
  expect(r.satBefore).toBe(56.3);
  expect(r.vacancyBefore).toBe(2);
  expect(r.dateTxt).toBe('2026年12月3日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-220000);
  expect(hit.bizRef).toEqual({ type: 'chain384a', id: 1 });
  expect(hit.memo).toContain('留人谈话');
  /* 只记干预：门店、在岗与招聘现账一分一毫不动，未选店不动 */
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, 'GAME.state.sim2.emp3')).toEqual(before.sim2);
  /* 同店冷却：另一件也办不了，钱不动 */
  const again = J(g, `chain384aHelp(1, 'rush', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2200);
  expect(J(g, 'GAME.state.money.journal')).toHaveLength(journal.length);
  /* 隔三十天可办下一回，走统一动作入口 */
  adv(g, 30);
  const r2 = J(g, `chain384aAct('rush', 1, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('HR-20270102-002');
  expect(r2.totalYuan).toBe(3600);
  /* 跨月 spend 时总账另结一笔活期利息进现金，只认凭证这笔 */
  const hit2 = J(g, 'GAME.state.money.journal')
    .find(e => String(e.memo || '').includes(r2.docNo));
  expect(hit2.amountC).toBe(-360000);
});

test('拒绝零副作用：人心稳店、暂缺店、停业店、假店、假种类、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `chain384aHelp(2, 'retain', true)`,   // 满意度约 80 不缺口，白花钱
    `chain384aHelp(4, 'rush', true)`,     // 人心与缺口都暂缺
    `chain384aHelp(5, 'retain', true)`,   // 停业
    `chain384aHelp(999, 'retain', true)`, // 假店
    `chain384aHelp(1, 'hire', true)`,     // 假种类（真招人走招聘）
    `chain384aAct('nope', 1, true)`,
  ]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
  }
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `chain384aHelp(1, 'retain', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.journal.length')).toBe(0);
});

test('一个月回看：办时对眼下对照，近一月与再往前一月分开算', () => {
  const g = fresh();
  J(g, `chain384aHelp(1, 'retain', true)`);
  let v = J(g, 'chain384aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].due).toBe(false);
  expect(v.history[0].dueTxt).toBe('2027年1月2日');
  expect(v.history[0].text).toContain('还没满一个月');
  expect(v.review.recent).toEqual({ count: 1, totalYuan: 2200 });
  adv(g, 30);
  /* 人心真稳下来的情形：满意度回升、缺口补上，回看照实摆 */
  ev(g, `GAME.state.sim2.emp3.staff['1'].forEach(function (e) {
    e.satisfaction = 76; });
    GAME.state.sim2.emp3.recruit.stores['1'].vacancies = [];`);
  v = J(g, 'chain384aView(1)');
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].satBefore).toBe(56.3);
  expect(v.history[0].satNow).toBeGreaterThan(56.3);
  expect(v.history[0].vacancyBefore).toBe(2);
  expect(v.history[0].vacancyNow).toBe(0);
  expect(v.history[0].text).toContain('已经满一个月');
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  expect(v.review.recent).toEqual({ count: 0, totalYuan: 0 });
  expect(v.review.earlier).toEqual({ count: 1, totalYuan: 2200 });
});

test('读档清洗验真：假记录挤不掉真记录、堵不了真干预，旧档清残留', () => {
  const g = fresh();
  J(g, `chain384aHelp(1, 'retain', true)`);
  const saved = J(g, 'GAME.state.cross.chain384a');
  /* 塞假记录：无流水凭证的近记录（想堵客村店）、花费对
   * 不上、日子在往后重复单号、人心稳不缺人的假记录、
   * 原型键店号 */
  saved.entries.push(
    { kind: 'retain', storeId: '3', storeName: '行无疆·客村店',
      satBefore: 61.8, quitWarnBefore: 0, vacancyBefore: 1,
      onboardBefore: 10, dailyRevBefore: 4800, baseYuan: 1500,
      subYuan: 400, totalYuan: 1900, day: 214,
      docNo: 'HR-20261203-777', basis: '假' },
    { kind: 'rush', storeId: '1', storeName: '行无疆·广州1店',
      satBefore: 56.3, quitWarnBefore: 3, vacancyBefore: 2,
      onboardBefore: 12, dailyRevBefore: 8600, baseYuan: 2600,
      subYuan: 1000, totalYuan: 9999, day: 214,
      docNo: 'HR-20261203-778', basis: '假花费' },
    { kind: 'rush', storeId: '1', storeName: '行无疆·广州1店',
      satBefore: 56.3, quitWarnBefore: 3, vacancyBefore: 2,
      onboardBefore: 12, dailyRevBefore: 8600, baseYuan: 2600,
      subYuan: 1000, totalYuan: 3600, day: 999,
      docNo: 'HR-20261203-001', basis: '假日子重复单号' },
    { kind: 'retain', storeId: '2', storeName: '行无疆·人心稳店',
      satBefore: 80.2, quitWarnBefore: 0, vacancyBefore: 0,
      onboardBefore: 12, dailyRevBefore: 5900, baseYuan: 1500,
      subYuan: 500, totalYuan: 2000, day: 214,
      docNo: 'HR-20261203-779', basis: '人心稳还花钱' },
    { kind: 'retain', storeId: '__proto__', storeName: '假店',
      satBefore: 50, quitWarnBefore: 2, vacancyBefore: 1,
      onboardBefore: 8, dailyRevBefore: 5000, baseYuan: 1500,
      subYuan: 400, totalYuan: 1900, day: 214,
      docNo: 'HR-20261203-780', basis: '假' },
  );
  saved.stores = { '3': { storeId: '3', lastDay: 214, count: 9 } };
  ev(g, `chain384aRestore(${JSON.stringify(saved)})`);
  const v = J(g, 'chain384aView(1)');
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe('HR-20261203-001');
  /* 假冷却不算数：客村店照样能办 */
  const r = J(g, `chain384aHelp(3, 'retain', true)`);
  expect(r.ok).toBe(true);
  expect(r.totalYuan).toBe(1900);
  /* 旧档传 undefined 清残留，不串档 */
  ev(g, 'chain384aRestore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'chain384aView(1)').history).toHaveLength(0);
});
