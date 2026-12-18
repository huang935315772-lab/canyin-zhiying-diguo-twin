/* v4.21 审计回归：418-420 六链确证 bug + 同病旧链抽样。
 * P0 半截账闸 / P1 食材漏词·营收退款冲减·confirmed 全快照·
 * 退款凭证不复活·rebuild 同校验 / P2 missing 误报·占比>100% /
 * P3 小额取整。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const CHAINS = [
  { id: 'chain418a', word: '音响', label: '音响维保', prep: '音响集中维保', doc: 'YJ', total: 1150 },
  { id: 'chain418b', word: '排烟风机', label: '排烟风机维保', prep: '排烟风机集中维保', doc: 'PY', total: 1450 },
  { id: 'chain419a', word: '监控摄像头', label: '监控摄像头维保', prep: '监控摄像头集中维保', doc: 'JK', total: 1150 },
  { id: 'chain419b', word: '冰柜', label: '后厨冰柜维保', prep: '后厨冰柜集中维保', doc: 'BG', total: 1450 },
  { id: 'chain420a', word: '门禁', label: '门禁系统维保', prep: '门禁系统集中维保', doc: 'MJ', total: 1250 },
  { id: 'chain420b', word: '切片机', label: '后厨切片机维保', prep: '后厨切片机集中维保', doc: 'QJ', total: 1100 },
];
function fresh(journal, extra = []) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  for (const c of CHAINS) load(g, c.id + '.js');
  load(g, 'chain415a.js'); load(g, 'chain415b.js');
  for (const f of extra) load(g, f);
  ev(g, `GAME.state.money.cash = 500000;
    GAME.state.time.day = 214; gDay = 214;
    GAME.state.stores.list = [{ id: 1, name: '行无疆·天河店', status: '营业中',
      rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } }];
    GAME.state.money.journal = ${JSON.stringify(journal)};`);
  return g;
}
const rev = { day: 212, acct: 'rev_store', amountC: 20000000,
  memo: '门店营收', bizRef: { type: 'store', id: 1 } };
const je = (memo, amountC = -500000, acct = 'misc') =>
  ({ day: 212, acct, amountC, memo, bizRef: { type: 'store', id: 1 } });

test('P0 半截账不办：incomplete 六链 can=false 且零扣款', () => {
  for (const c of CHAINS) {
    const g = fresh([rev, je(c.word + '维保', -1600000)]);
    ev(g, 'GAME.state.money.journalDroppedDay = 212;');
    const v = J(g, `${c.id}View(1)`);
    expect(v.sel.incomplete, c.id).toBe(true);
    expect(v.steps.prep.can, c.id).toBe(false);
    expect(v.steps.prep.why, c.id).toContain('半截账');
    expect(J(g, `${c.id}Help(1,'prep')`).needConfirm, c.id).toBeFalsy();
    expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  }
});

test('P1 食材对照不双计：点餐屏/排号屏/自助点餐机/烤箱/烤炉食材只进本链', () => {
  let g = fresh([rev, je('点餐屏食材进货费')]);
  expect(J(g, 'chain415aView(1)').sel.deductYuan).toBe(5000);
  for (const id of ['chain418a', 'chain419a', 'chain420a'])
    expect(J(g, `${id}View(1)`).sel.foodYuan, id).toBeNull();
  for (const memo of ['排号屏食材进货费', '自助点餐机食材进货费', '叫号屏食材进货费']) {
    g = fresh([rev, je(memo)]);
    for (const id of ['chain418a', 'chain419a', 'chain420a'])
      expect(J(g, `${id}View(1)`).sel.foodYuan, memo + id).toBeNull();
  }
  for (const memo of ['烤箱食材进货费', '烤炉食材进货费']) {
    g = fresh([rev, je(memo)]);
    expect(J(g, 'chain415bView(1)').sel.deductYuan, memo).toBe(5000);
    for (const id of ['chain418b', 'chain419b', 'chain420b'])
      expect(J(g, `${id}View(1)`).sel.foodYuan, memo + id).toBeNull();
  }
});

test('P1 营收退款带链词也冲减分母、正数带链词也进分母，六链同口径', () => {
  for (const memo of ['音响退款', '空调退款', '门禁退款', '音响门店营收退款']) {
    const g = fresh([rev, je(memo, -2000000, 'rev_store')]);
    for (const c of CHAINS)
      expect(J(g, `${c.id}View(1)`).sel.monthRevYuan, memo + c.id).toBe(180000);
  }
  const g = fresh([je('音响门店营收', 20000000, 'rev_store'),
    je('音响维保', -1600000)]);
  for (const c of CHAINS)
    expect(J(g, `${c.id}View(1)`).sel.monthRevYuan, c.id).toBe(200000);
});

test('P1 confirmed 绑全快照：笔数/食材/退款/评分/健康/现金/半截账漂移重确认', () => {
  const drifts = [
    `GAME.state.money.journal[1].amountC = -800000;
     GAME.state.money.journal.push({day:214,acct:'misc',amountC:-800000,
       memo:'音响维保',bizRef:{type:'store',id:1}});`,
    `GAME.state.money.journal.push({day:214,acct:'food',amountC:-9000000,
       memo:'食材进货',bizRef:{type:'store',id:1}},
       {day:214,acct:'misc',amountC:300000,memo:'音响退款',
       bizRef:{type:'store',id:1}});`,
    `GAME.state.stores.list[0].rating = 1.0;
     GAME.state.stores.list[0].health = 10;`,
    `GAME.state.money.cash = 2000;`,
    `GAME.state.money.journalDroppedDay = 212;`,
  ];
  for (const d of drifts) {
    const g = fresh([rev, je('音响维保', -1600000)]);
    expect(J(g, `chain418aHelp(1,'prep')`).needConfirm).toBe(true);
    ev(g, d);
    const cash = ev(g, 'GAME.state.money.cash');
    const r = J(g, `chain418aHelp(1,'prep',true)`);
    expect(r.ok, d).toBe(false);
    expect(ev(g, 'GAME.state.money.cash'), d).toBe(cash);
  }
});

test('P1 已退款凭证不复活、不占冷却（rebuild 与真 entry 两路）', () => {
  for (const c of CHAINS) {
    const memo = `${c.prep} 行无疆·天河店 ${c.label}占比8% ` +
      `本月${c.label}花费16000元 本月营收200000元 1笔 日营收8600元 240单` +
      `（单号 ${c.doc}-20261203-001）`;
    const g = fresh([rev, je(c.word + '维保', -1600000),
      { day: 214, acct: 'misc', amountC: -c.total * 100, memo,
        bizRef: { type: c.id, id: 1 } },
      { day: 214, acct: 'misc', amountC: c.total * 100,
        memo: `办事费退回（单号 ${c.doc}-20261203-001）`,
        bizRef: { type: c.id, id: 1 } }]);
    ev(g, `GAME.state.cross.${c.id} =
      { v: 1, seq: 1, engagedDay: 214, stores: {}, entries: [] };`);
    const v = J(g, `${c.id}View(1)`);
    expect(v.history, c.id).toHaveLength(0);
    expect(v.steps.prep.can, c.id).toBe(true);
  }
  /* 真办一笔再退回：entry 不复活、冷却解除、单号不重用 */
  const g = fresh([rev, je('音响维保', -1600000)]);
  J(g, `chain418aHelp(1,'prep')`);
  const r = J(g, `chain418aHelp(1,'prep',true)`);
  expect(r.ok).toBe(true);
  ev(g, `GAME.state.money.journal.push({day:214,acct:'misc',
    amountC:${r.totalYuan * 100},
    memo:'办事费退回（单号 ${r.docNo}）',bizRef:{type:'chain418a',id:1}});
    GAME.state.money.cash += ${r.totalYuan};`);
  const v = J(g, 'chain418aView(1)');
  expect(v.history).toHaveLength(0);
  expect(v.steps.prep.can).toBe(true);
  J(g, `chain418aHelp(1,'prep')`);
  const r2 = J(g, `chain418aHelp(1,'prep',true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).not.toBe(r.docNo);
});

test('P1 rebuild 同直读校验：rate999/前缀错/日期错/坏店号/monthRev0 不重建', () => {
  const c = CHAINS[0];
  const mk = (memo, bizId = 1) => {
    const g = fresh([rev, je('音响维保', -1600000),
      { day: 214, acct: 'misc', amountC: -115000, memo,
        bizRef: { type: c.id, id: bizId } }]);
    ev(g, `GAME.state.cross.${c.id} =
      { v: 1, seq: 0, engagedDay: 214, stores: {}, entries: [] };`);
    return J(g, `${c.id}View(1)`).history;
  };
  const tail = ' 本月营收200000元 1笔 日营收8600元 240单';
  expect(mk(`音响集中维保 行无疆·天河店 音响维保占比999% 本月音响维保花费1元${tail}（单号 YJ-20261203-001）`)).toHaveLength(0);
  expect(mk(`音响集中维保 行无疆·天河店 音响维保占比8% 本月音响维保花费16000元${tail}（单号 YN-20261203-001）`)).toHaveLength(0);
  expect(mk(`音响集中维保 行无疆·天河店 音响维保占比8% 本月音响维保花费16000元${tail}（单号 YJ-20260101-001）`)).toHaveLength(0);
  expect(mk(`音响集中维保 假店 音响维保占比8% 本月音响维保花费16000元${tail}（单号 YJ-20261203-001）`, '__proto__')).toHaveLength(0);
  expect(mk('音响集中维保 行无疆·天河店 本月营收0元 日营收8600元 240单（单号 YJ-20261203-001）')).toHaveLength(0);
  /* 对平的真凭证照常重建 */
  expect(mk(`音响集中维保 行无疆·天河店 音响维保占比8% 本月音响维保花费16000元${tail}（单号 YJ-20261203-001）`)).toHaveLength(1);
});

test('P2 开局零变化且误报修：missing 指明本月营收流水', () => {
  for (const c of CHAINS) {
    const g = fresh([]);
    const before = ev(g, 'JSON.stringify(GAME.state)');
    const v = J(g, `${c.id}View(1)`);
    expect(v.sel.missing.join(''), c.id).toContain('本月堂食营收流水');
    expect(J(g, `${c.id}Help(1,'prep')`).ok).toBe(false);
    expect(ev(g, 'JSON.stringify(GAME.state)')).toBe(before);
  }
});

test('P2 占比超100%不恒死：heavy 且办成入账、读档留住', () => {
  for (const c of CHAINS) {
    const g = fresh([je('门店营收', 100000, 'rev_store'),
      je(c.word + '维保', -200000)]);
    const v = J(g, `${c.id}View(1)`);
    expect(v.sel.phase, c.id).toBe('heavy');
    expect(v.sel.ratePct, c.id).toBe(200);
    J(g, `${c.id}Help(1,'prep')`);
    const r = J(g, `${c.id}Help(1,'prep',true)`);
    expect(r.ok, c.id).toBe(true);
    expect(J(g, `${c.id}View(1)`).history, c.id).toHaveLength(1);
  }
});

test('P2 营收净负/超一亿不误报：missing 与 why 指明营收', () => {
  const g = fresh([je('门店营收', 1000000, 'rev_store'),
    je('门店营收退款', -2000000, 'rev_store'),
    je('音响维保', -1600000)]);
  const v = J(g, 'chain418aView(1)');
  expect(v.sel.monthRevYuan).toBe(-10000);
  expect(v.sel.phase).toBe('missing');
  expect(v.sel.missing.join('')).toContain('营收');
  expect(v.sel.missing.join('')).toContain('不为正');
  expect(v.steps.prep.can).toBe(false);
  const g2 = fresh([je('门店营收', 11000000000, 'rev_store'),
    je('音响维保', -1600000)]);
  const v2 = J(g2, 'chain418aView(1)');
  expect(v2.steps.prep.can).toBe(false);
  expect(v2.steps.prep.why).toContain('营收');
  expect(v2.steps.prep.why).not.toContain('音响维保花费多得');
});

test('P3 小额取整对称：1分食材/退款记¥1，花费被退款冲平净额null', () => {
  const g = fresh([rev, je('音响维保', -1),
    je('食材进货', -1, 'food'), je('音响退款', 1)]);
  const sel = J(g, 'chain418aView(1)').sel;
  expect(sel.deductYuan).toBeNull(); // v4.25净额:1分花费被1分退款冲平
  expect(sel.foodYuan).toBe(1);
  expect(sel.refundYuan).toBe(1);
  expect(sel.refundCount).toBe(1);
});

test('旧链同病抽样：410a 半截账/食材漏词/占比200，406a 营收退款冲减', () => {
  let g = fresh([rev, je('空调维保', -1600000), je('点餐屏食材进货费')],
    ['chain410a.js', 'chain406a.js']);
  expect(J(g, 'chain410aView(1)').sel.foodYuan).toBeNull();
  ev(g, 'GAME.state.money.journalDroppedDay = 212;');
  expect(J(g, 'chain410aView(1)').steps.prep.can).toBe(false);
  g = fresh([je('门店营收', 100000, 'rev_store'), je('空调维保', -200000)],
    ['chain410a.js']);
  expect(J(g, 'chain410aView(1)').sel.ratePct).toBe(200);
  expect(J(g, 'chain410aView(1)').steps.prep.can).toBe(true);
  g = fresh([rev, je('保温箱退款', -2000000, 'rev_store'),
    je('保温箱损耗', -1600000)], ['chain406a.js']);
  expect(J(g, 'chain406aView(1)').sel.monthRevYuan).toBe(180000);
});

test('旧链 confirmed 漂移：383a 问后健康/现金变了重确认', () => {
  const g = fresh([], ['chain383a.js']);
  ev(g, `Object.assign(GAME.state.stores.list[0],
    { health: 50, rating: 4.0, area: 180, seats: 60, staff: 14 });`);
  const ask = J(g, `chain383aHelp(1,'dispatch')`);
  expect(ask.needConfirm).toBe(true);
  ev(g, `GAME.state.stores.list[0].health = 20;
    GAME.state.money.cash = 400000;`);
  const r = J(g, `chain383aHelp(1,'dispatch',true)`);
  expect(r.ok).toBe(false);
  expect(r.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(400000);
});
