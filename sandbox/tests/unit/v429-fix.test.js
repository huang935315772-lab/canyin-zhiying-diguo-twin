/* v4.29 全面深查修复回归：退款单列不吞花费、cash415
 * 防重复刷、理财安全垫随现金规模、总部预算占营收比例
 * 现算、对手合计明说暂缺未计+守势决策、offshore 门店
 * 全国口径/空董事会/持股合计、RX 单号不撞、suite 写死
 * 清除、经营分析符号、INDEX 登记 v427/v428/v429。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
const load = (g, f) => runInContext(read(f), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('退款净额：正数退款冲减花费并单列、负额退款不进花费（402a/406a）', () => {
  for (const [cid, memo, spend] of [['402a', '打包耗材', 1100], ['406a', '保温箱', 1000]]) {
    const g = createGameWithNewMods();
    load(g, 'ledger.js'); load(g, `chain${cid}.js`);
    const journal = [
      { day: 212, acct: 'misc', amountC: -spend * 100, memo: `${memo} 行无疆·天河店`, bizRef: { type: 'store', id: 1 } },
      { day: 212, acct: 'rev_store', amountC: 20000000, memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
      { day: 213, acct: 'misc', amountC: 300000, memo: `${memo}退回`, bizRef: { type: 'store', id: 1 } },
      { day: 213, acct: 'misc', amountC: -70000, memo: `${memo}退款`, bizRef: { type: 'store', id: 1 } },
    ];
    ev(g, `GAME.state.money.cash = 500000; GAME.state.time.day = 214;
      GAME.state.stores.list = [{ id: 1, name: '行无疆·天河店', city: '广州', zone: '天河', kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64, staff: 20, rating: 4.3, health: 82, revenue: 8000, lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } }];
      GAME.state.money.journal = ${JSON.stringify(journal)};`);
    const v = J(g, `chain${cid}View(1)`);
    expect(v.sel.deductYuan, cid).toBeNull(); // 净额为负照暂缺，不吞成假花费
    expect(v.sel.refundYuan, cid).toBeGreaterThanOrEqual(3000);
    expect(v.sel.monthRevYuan, cid).toBe(200000);
  }
});

test('cash415 防重复刷：期初已抬高时剥标记不再补；旧期初只补一次', () => {
  const src = read('save.js');
  expect(src).toContain('_SAVE_CASH415_OLD_OPENING_C');
  const g = createGameWithNewMods(); load(g, 'save.js');
  const r = J(g, `(function(){
    var m1 = { cash: 12665700, openingC: 1266570000, journal: [], journalDaily: {}, journalDroppedC: 0, loans: [], loan: 1800000 };
    _saveCleanMoney(m1, 214);
    var m2 = { cash: 265700, openingC: 26570000, journal: [], journalDaily: {}, journalDroppedC: 0, loans: [], loan: 1800000 };
    _saveCleanMoney(m2, 214);
    var cashAfterFirst = m2.cash; delete m2.cash415; _saveCleanMoney(m2, 214);
    return { stripped: m1.cash, old: cashAfterFirst, again: m2.cash };
  })()`);
  expect(r.stripped).toBe(12665700);
  expect(r.old).toBe(12665700);
  expect(r.again).toBe(12665700);
});

test('理财安全垫随现金规模：现金100万也能买1万理财', () => {
  const g = createGameWithNewMods();
  ev(g, 'GAME.state.money.cash = 1000000;');
  const buy = J(g, 'finWealthBuy(10000, 90)');
  expect(buy.ok, buy.reason).toBe(true);
});

test('总部月预算按营收比例现算：远低于月营收、部门合计对齐', () => {
  const g = createGameWithNewMods(); /* hq.js 已在 harness 内 */
  ev(g, `GAME.state.stores.total = 68;
    GAME.state.stores.list = Array.from({length:8},(_,i)=>({id:i+1,name:'行无疆·广州'+(i+1)+'店',status:'营业中',revenue:8800,health:88,rating:4.3}));`);
  const s = J(g, 'hqRefSummary()');
  const monthlyRevWan = 68 * 8800 * 30 / 10000;
  expect(s.budgetMonthlyWan).toBeGreaterThan(50);
  expect(s.budgetMonthlyWan).toBeLessThan(monthlyRevWan * 0.2);
  const deptSum = s.depts.reduce((n, d) => n + d.budgetWan, 0);
  expect(Math.abs(deptSum - s.budgetMonthlyWan)).toBeLessThanOrEqual(2);
});

test('对手合计明说暂缺未计，守势不说扩张，RX 单号不撞', () => {
  const g = createGameWithNewMods(); load(g, 'rival427.js');
  ev(g, `GAME.state.rivals = { brands: [
    { id: 'r1', name: '甲对手', cash: 5000000, storesGZ: 10, stance: '守势', company: { strategy: '价格型', staff: 100 } },
    { id: 'r2', name: '乙对手', stance: '进攻', company: null } ], stores: [] };`);
  const v = J(g, 'rival427View()');
  expect(v.text).toContain('暂缺');
  expect(v.text).not.toContain('在营对手现金一共');
  const r1 = v.allRows.find(r => r.id === 'r1');
  expect(r1.decision).not.toContain('扩张开店');
  const prefixes = [];
  for (const f of fs.readdirSync(SB).filter(f => /^(chain\d+[ab]|rival427|supply426|offshore428)\.js$/.test(f))) {
    const m = read(f).match(/DocPrefix = \{([^}]+)\}/);
    if (m) for (const p of m[1].matchAll(/'([A-Z]{2})'/g)) prefixes.push(p[1]);
  }
  expect(prefixes.filter(p => p === 'RX').length).toBeLessThanOrEqual(1);
});

test('offshore 全国门店口径、空董事会暂缺、持股合计≠100明说', () => {
  const g = createGameWithNewMods(); load(g, 'ledger.js'); load(g, 'offshore428.js');
  ev(g, `GAME.state.money.cash = 5000000; GAME.state.time.day = 214;
    GAME.state.stores.total = 68;
    GAME.state.stores.list = Array.from({length:8},(_,i)=>({id:i+1,name:'行无疆·广州'+(i+1)+'店',status:'营业中'}));
    GAME.state.capital = { equityStruct: { founderPct: 60, platformPct: 10, regCapitalC: 1000000000 }, listed: null, ipo: null };
    GAME.state.governance = { board: { seats: [] }, supervisory: { findings: [] }, arrears: 0 };
    GAME.state.money.journal = [];`);
  const v = J(g, `offshore428View('vie')`);
  expect(v.group.stores).toBe(68);
  expect(JSON.stringify(v)).toContain('有档案');
  const rights = Object.fromEntries(v.rights.map(r => [r.key, r]));
  expect(rights.board.known).toBe(false);
  expect(rights.ownership.text).toContain('70');
  expect(rights.ownership.text).toMatch(/没记清|暂缺|差/);
});

test('suite 写死清除与经营分析符号', () => {
  const src = read('suite.js');
  expect(src).not.toContain('412 人');
  expect(src).not.toContain("'124,380<small>");
  expect(src).not.toContain('会员客单价\', \'¥86\'');
  expect(src).not.toContain("'+' + suiteWan(_dp.netU)");
  expect(src).not.toContain('核销 3,214 单');
});

test('INDEX 登记 v427/v428/v429 且降序，规范三份在 design-history', () => {
  const idx = fs.readFileSync(path.join(SB, '..', 'design-history', 'INDEX.md'), 'utf8');
  const vers = [...idx.matchAll(/^## v(\d+)\.(\d+)/gm)].map(m => +m[1] * 100 + +m[2]);
  expect(vers[0]).toBeGreaterThanOrEqual(429);
  expect(vers).toContain(427); expect(vers).toContain(428);
  expect(vers).toEqual([...vers].sort((a, b) => b - a));
  for (const f of ['DUAL-VIEW-MODE.md', 'CHARACTER-INTERACTION.md', 'HQ-3D-INTERACTION.md'])
    expect(fs.existsSync(path.join(SB, '..', 'design-history', f)), f).toBe(true);
});

test('veto/fraud/diag 不凭写死前提给真后果', () => {
  const src = read('hq.js');
  expect(src).not.toContain('后厨卫生评分 58 分');
  expect(src).not.toContain('冻品虾仁采购价较市场价高 18%');
  expect(src).not.toContain('近 7 天营收 -23%');
  expect(src).toContain('暂缺');
});
