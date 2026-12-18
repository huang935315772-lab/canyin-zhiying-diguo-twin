/* twin v4.38 · 劳动力市场（labor438.js）阶段三一步：
 * 各店店员人数/缺口照门店名单编制与在岗名单现算，编制
 * 或在岗读不到明说暂缺不编；本月工资流水占堂食营收现
 * 算；招聘/离职现账有则摆无则暂缺；人手紧→排班压力→
 * 出餐等待→营收只摆现账对照不编因果数。亲手办高峰时
 * 段加派人手或提前启动招聘（两步确认、公司现金 misc
 * 一处出口留单号 LC/LD、隔三十天、拒绝零副作用；LB
 * 已被 store371 占用故不用）；一个月回看只对照不归因。 */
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

/* 游戏日 214 = 2026年12月3日。天河店编制 20、在岗 17、
 * 缺口 2（厨师+服务员，正在招、候选人 12月6日到店），
 * 昨日 240 单；北京1店编制 16、在岗 16、人齐；深圳店
 * 编制 12、在岗名单暂缺；广州旧店装修中不进合算。本
 * 月堂食营收 ¥390,000，工资流水 ¥80,000（发薪单据
 * ¥78,000 + 缺口顶班加班费 ¥2,000；组织办事那笔人工
 * 科目不算工资），占 20.5%。近七天离职 1 人。加派
 * ¥1,800、提前招聘 ¥1,400。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, 'labor438.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } },
    { id: 2, name: '行无疆·北京1店', city: '北京', zone: '三里屯',
      kind: '正餐', mgr: '王店长', status: '营业中', seats: 72,
      staff: 16, rating: 4.6, health: 90, revenue: 5000,
      lastDay: { revenue: 4800, orders: 150, netProfit: 500 } },
    { id: 3, name: '行无疆·深圳店', city: '深圳', zone: '海岸城',
      kind: '快餐', mgr: '李店长', status: '营业中', seats: 48,
      staff: 12, rating: 4.5, health: 88, revenue: 6200,
      lastDay: { revenue: 6000, orders: 180, netProfit: 900 } },
    { id: 4, name: '行无疆·广州旧店', city: '广州', zone: '客村',
      kind: '正餐', mgr: '赵店长', status: '装修中', seats: 56,
      staff: 10, rating: 4.2, health: 80, revenue: 0,
      lastDay: { revenue: 3000, orders: 90, netProfit: 200 } }
  ];
  GAME.state.sim2 = GAME.state.sim2 || {};
  GAME.state.sim2.emp3 = {
    seeded: true,
    staff: {
      1: Array.from({ length: 17 }, (_, i) => ({ id: 'e1-' + i,
        role: i === 0 ? 'manager' : i < 6 ? 'chef' : i < 9 ? 'cashier' : 'server' })),
      2: Array.from({ length: 16 }, (_, i) => ({ id: 'e2-' + i,
        role: i === 0 ? 'manager' : i < 5 ? 'chef' : i < 8 ? 'cashier' : 'server' })),
      4: Array.from({ length: 8 }, (_, i) => ({ id: 'e4-' + i, role: 'server' }))
    },
    recruit: { seq: 3, stores: {
      1: { seededTarget: 20,
        vacancies: [{ role: 'chef', sinceDay: 210 },
          { role: 'server', sinceDay: 212 }],
        posting: { id: 'post_1_3', status: 'waiting',
          publishedDay: 213, arriveDay: 217, feeYuan: 800,
          candidates: [] },
        log: [{ day: 213, text: '发布了招聘，缺 2 人，发布费 ¥800，候选人约 2026年12月6日 到店。' }],
        hireSeq: 0 },
      2: { seededTarget: 16, vacancies: [], posting: null,
        log: [{ day: 210, text: '小王（服务员）录用了，今天到岗，头 7 天还在上手。' }],
        hireSeq: 1 }
    } },
    dayStats: { 212: { 2: { quits: 0 } }, 213: { 1: { quits: 1 } } }
  };
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 10000000,
      memo: '门店营收 行无疆·北京1店', bizRef: { type: 'store', id: 2 } },
    { day: 212, acct: 'rev_store', amountC: 9000000,
      memo: '门店营收 行无疆·深圳店', bizRef: { type: 'store', id: 3 } },
    { day: 213, acct: 'labor', amountC: -7800000,
      memo: '发薪单据 PAY-2026-12', bizRef: { type: 'payroll', id: 'PAY-2026-12' } },
    { day: 213, acct: 'labor', amountC: -200000,
      memo: '缺口顶班加班费（行无疆·天河店缺 2 人）',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -500000,
      memo: '组织办事跑动费', bizRef: { type: 'orgstaff335', id: 'hq' } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  emp3: GAME.state.sim2.emp3,
  labor: (GAME.state.cross && GAME.state.cross.labor438) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.labor438)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('劳动力读现账：编制在岗缺口工资占比招聘离职，暂缺明说，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'labor438View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.group).toMatchObject({ openCount: 3, quotaTotal: 48,
    onDutyTotal: 33, gapTotal: 2, tightCount: 1, unknownGapCount: 1,
    wageYuan: 80000, revYuan: 390000, wageRatePct: 20.5,
    postingCount: 1, recentQuits: 1 });
  const tianhe = v.rows.find(r => r.id === '1');
  expect(tianhe).toMatchObject({ quota: 20, onDuty: 17, gap: 2,
    phase: 'tight', ordersPerStaff: 14.1, wageYuan: 2000,
    revYuan: 200000 });
  expect(tianhe.vacancyTxt).toContain('厨师');
  expect(tianhe.postingTxt).toContain('2026年12月6日');
  const beijing = v.rows.find(r => r.id === '2');
  expect(beijing).toMatchObject({ quota: 16, onDuty: 16, gap: 0,
    phase: 'full', ordersPerStaff: 9.4 });
  const shenzhen = v.rows.find(r => r.id === '3');
  expect(shenzhen.onDuty).toBeNull();
  expect(shenzhen.gap).toBeNull();
  expect(shenzhen.phase).toBe('unknown');
  expect(shenzhen.missing.join('')).toContain('暂缺');
  expect(v.chain.map(s => s.key)).toEqual(
    ['gap', 'pressure', 'wait', 'revenue']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('排班压力');
  expect(chainText).toContain('出餐等待');
  expect(chainText).toContain('暂缺');
  expect(chainText).toContain('不都算到人手头上');
  expect(v.recruitText).toContain('发布了招聘');
  expect(v.recruitText).toContain('录用了');
  expect(v.steps.peak).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 600, totalYuan: 1800 });
  expect(v.steps.recruit).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 500, totalYuan: 1400 });
  const html = ev(g, 'labor438CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-l438-act');
  expect(html).toContain('高峰时段加派人手');
  expect(html).not.toMatch(/引擎|模型|状态机|出口|系数|字段|数据字典|统一ID|ID系统/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('亲手二选一：先问、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `labor438Help('peak')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1800);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  J(g, `labor438Help('peak')`);
  const r = J(g, `labor438Help('peak', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('LC-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1800);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-180000);
  expect(hit.bizRef).toEqual({ type: 'labor438', id: 'hq' });
  expect(hit.memo).toContain('高峰时段加派人手');
  /* 干预钱不进工资流水重复算，在岗名单不被这张卡改 */
  expect(J(g, 'labor438View()').group.wageYuan).toBe(80000);
  expect(J(g, 'GAME.state.sim2.emp3.staff[1].length')).toBe(17);
  const again = J(g, `labor438Help('recruit')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `labor438Help('peak', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1800);
  adv(g, 30);
  const v = J(g, 'labor438View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].gapBefore).toBe(2);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `labor438Act('recruit')`);
  const r2 = J(g, `labor438Act('recruit', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('LD-20270102-002');
  expect(r2.totalYuan).toBe(1400);
});

test('拒绝零副作用与读档清洗：假记录挤不掉真记录，凭证重建，旧档清残留', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `labor438Help('bogus')`).ok).toBe(false);
  expect(J(g, `labor438Help('peak', true)`).ok).toBe(false); /* 没先问 */
  J(g, `labor438Help('peak')`);
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1].vacancies.push(
    { role: 'cashier', sinceDay: 214 });`);
  const drift = J(g, `labor438Help('peak', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  ev(g, 'GAME.state.sim2.emp3.recruit.stores[1].vacancies.pop(); GAME.state.money.cash = 100;');
  J(g, `labor438Help('peak')`);
  expect(J(g, `labor438Help('peak', true)`).ok).toBe(false); /* 现金不够 */
  ev(g, 'GAME.state.money.cash = 500000;');
  expect(snap(g)).toEqual(before);
  /* 人齐了不花这笔钱；门店名单暂缺时不办 */
  ev(g, `GAME.state.sim2.emp3.recruit.stores[1].vacancies = [];
    GAME.state.sim2.emp3.staff[1] = Array.from({ length: 20 },
      (_, i) => ({ id: 'x' + i, role: 'server' }));`);
  expect(J(g, `labor438Help('recruit')`).ok).toBe(false);
  ev(g, `GAME.state.stores.list = null;`);
  expect(J(g, `labor438Help('peak')`).ok).toBe(false);
  expect(J(g, 'labor438View()').known).toBe(false);
  const g2 = fresh();
  J(g2, `labor438Help('peak')`);
  const r = J(g2, `labor438Help('peak', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g2, 'GAME.state.cross.labor438');
  const fake = { ...saved.entries[0], docNo: 'LC-20261203-777', seqNo: 777 };
  ev(g2, `labor438Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g2, 'labor438View()');
  expect(v.history[0].docNo).toBe('LC-20261203-001');
  expect(v.history.some(e => e.docNo === 'LC-20261203-777')).toBe(false);
  ev(g2, `labor438Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g2, 'labor438View()').history[0].docNo).toBe('LC-20261203-001');
  expect(J(g2, `labor438Help('recruit')`).msg).toContain('2027年1月2日');
  ev(g2, 'labor438Restore(undefined)');
  expect(hasKey(g2)).toBe(false);
});
