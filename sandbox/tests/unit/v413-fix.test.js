/* twin v4.13 全面深查回归：组合词跨链双计、entries丢失重扣、
 * confirmed快照漂移、退费冲回、小额占比、资产假报对齐、UI交集计数。 */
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
function fresh(files, journal) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  files.forEach(f => load(g, f));
  ev(g, `GAME.state.money.cash=500000; GAME.state.time.day=214;
  GAME.state.stores.list=[{id:1,name:'行无疆·天河店',city:'广州',zone:'天河',
    kind:'正餐',mgr:'陈店长',status:'营业中',seats:64,staff:20,rating:4.3,
    health:82,revenue:8000,lastDay:{revenue:8600,orders:240,netProfit:1200}}];
  GAME.state.money.journal=${JSON.stringify(journal)};`);
  return g;
}
const rev = { day: 212, acct: 'rev_store', amountC: 20000000, memo: '门店营收', bizRef: { type: 'store', id: 1 } };

test('组合词一笔只进一条账：先写到的链认领', () => {
  const g = fresh(['chain410a.js', 'chain410b.js', 'chain412a.js', 'chain412b.js'], [
    rev,
    { day: 213, acct: 'misc', amountC: -500000, memo: '空调刀具维保', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -500000, memo: '制冰机热水器维保', bizRef: { type: 'store', id: 1 } },
  ]);
  expect(J(g, 'chain410aView(1).sel.deductYuan')).toBe(5000);
  expect(J(g, 'chain410bView(1).sel.deductYuan')).toBeNull();
  expect(J(g, 'chain412aView(1).sel.deductYuan')).toBe(5000);
  expect(J(g, 'chain412bView(1).sel.deductYuan')).toBeNull();
  // 制冰花费不进空调食材对照
  expect(J(g, 'chain410aView(1).sel.foodYuan')).toBeNull();
});

test('entries丢失照流水凭证重建冷却，不重扣同单号', () => {
  const g = fresh(['chain410a.js'], [rev,
    { day: 213, acct: 'misc', amountC: -1600000, memo: '空调维保', bizRef: { type: 'store', id: 1 } }]);
  J(g, `chain410aHelp(1,'prep')`);
  const r1 = J(g, `chain410aHelp(1,'prep',true)`);
  expect(r1.ok).toBe(true);
  const cash1 = J(g, 'GAME.state.money.cash');
  J(g, `chain410aRestore({v:1,seq:0,entries:[]})`);
  J(g, `chain410aHelp(1,'prep')`);
  const r2 = J(g, `chain410aHelp(1,'prep',true)`);
  expect(r2.ok).not.toBe(true);
  expect(J(g, 'GAME.state.money.cash')).toBe(cash1);
});

test('confirmed绑快照：问后花费变了须重确认', () => {
  const g = fresh(['chain410a.js'], [rev,
    { day: 213, acct: 'misc', amountC: -1600000, memo: '空调维保', bizRef: { type: 'store', id: 1 } }]);
  J(g, `chain410aHelp(1,'prep')`);
  ev(g, `GAME.state.money.journal.push({day:214,acct:'misc',amountC:-400000,
    memo:'空调维保',bizRef:{type:'store',id:1}})`);
  const r = J(g, `chain410aHelp(1,'prep',true)`);
  expect(r.ok).not.toBe(true);
  expect(r.needConfirm).toBe(true);
});

test('退费冲回按退款方向、营收退款冲减、小额占比不误报暂缺', () => {
  const g = fresh(['chain410a.js'], [rev,
    { day: 213, acct: 'misc', amountC: 300000, memo: '空调退费', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'misc', amountC: -4000, memo: '空调维保', bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: -5000000, memo: '门店营收退款', bizRef: { type: 'store', id: 1 } }]);
  const row = J(g, 'chain410aView(1).sel');
  expect(row.refundYuan).toBe(3000);
  expect(row.deductYuan).toBeNull(); // v4.25净额:花费40被退费3000冲平
  expect(row.monthRevYuan).toBe(150000);
  expect(row.phase).toBe('calm'); // v4.25净额归零转calm
});

test('资产：无编号件进校验、缺格不报都对齐、经营数值不进卡', () => {
  const g = createGameWithNewMods();
  load(g, 'asset412.js');
  ev(g, `GAME.state.time.day=215; GAME.state.inventory={items:[]};
    GAME.state.dishes={menu:[],library:[]};`);
  const v = J(g, `asset412Validate([{id:null,bookKey:'food',name:'无号味'}])`);
  expect(v.ok).toBe(false);
  const a = J(g, 'asset412ReuseAudit()');
  expect(a.clean).toBe(false);
  expect(a.checkText).not.toContain('册子都对齐了');
  const html = ev(g, `asset412CardHTML()`);
  expect(html).not.toContain('造价12800');
});

test('合理性：68店累计含接管前历史，亿级格式，地图天气画布透明', () => {
  const g = fresh(['ui-deep-v377.js'], []);
  // 接管前历史 1.7 亿 + 账上 1000 + 今日 6369，不再是 1 万
  expect(J(g, 'v377CumYuan(100000,6369,0,170000000)')).toBe(170007369);
  expect(ev(g, 'v377MoneyWan(175951632)')).toBe('¥1.76 亿');
  expect(ev(g, 'v377MoneyWan(12860000)')).toBe('¥1286 万');
  const ui382 = fs.readFileSync(path.join(SB, 'ui382.js'), 'utf8');
  expect(ui382).toContain('#crWxCanvas{background:transparent!important}');
  expect(ui382).not.toContain('#crStage canvas{background:#C7C0A6}');
});
