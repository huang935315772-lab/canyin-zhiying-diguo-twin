/* twin v4.42 · 长跑对账（stress442.js）阶段六一步：
 * 总部卡只读现账摆对账结果——现金与流水净额、门店数
 * 与名单、员工名册、食材见底、存档读回来、走到今天
 * 多少天多少笔流水；暂缺逐项明说不编数。老板亲手选
 * 一件办（请财务把这段长账对一遍/请人把存档读回来核
 * 一遍，两步确认、公司现金 misc 一处出口留单号 ZD/CD、
 * 隔三十天、拒绝零副作用）；一个月回看只对照不归因。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。期初 ¥50,000，流水净额
 * +¥10,000（进 ¥15,000、出 ¥5,000），账上现金 ¥60,000
 * 正好对得上。3 家有档案门店（2 家营业中，全国记 68
 * 家），名册在职 2 人、离职 1 人，集团仓 1 样食材快见
 * 底。办事花费照有档案门店数算：对长账底钱 ¥1,200+
 * 每家 ¥30×3=¥1,290，核存档底钱 ¥900+每家 ¥20×3=¥960。 */
function fresh() {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'stress442.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 60000;
  GAME.state.money.openingC = 5000000;
  GAME.state.money.journalDroppedC = 0;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 1500000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rent', amountC: -500000, memo: '门店租金',
      bizRef: { type: 'store', id: 1 } } ];
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, status: '营业中', staff: 6 },
    { id: 2, status: '营业中', staff: 5 },
    { id: 3, status: '装修中', staff: 0 } ];
  GAME.state.employees.list = [
    { name: '甲', status: '在职' }, { name: '乙', status: '在职' },
    { name: '丙', status: '离职' } ];
  GAME.state.inventory.items = [
    ['牛肉', 10, 5, 1, '告急'], ['米', 100, 10, 9, '正常'] ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  s442: (GAME.state.cross && GAME.state.cross.stress442) || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.stress442)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const byKey = (v, k) => v.checks.find(c => c.key === k);

test('六处对账读现账摆卡：现金对得上、名单名册见底存档天数流水，只看不落键', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'stress442View()');
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.checks.map(c => c.key)).toEqual(
    ['cash', 'stores', 'staff', 'stock', 'archive', 'runtime']);
  expect(byKey(v, 'cash').status).toBe('ok');
  expect(byKey(v, 'cash').text).toContain('¥60,000');
  expect(byKey(v, 'cash').text).toContain('对得上');
  expect(v.facts.cashDiffYuan).toBe(0);
  expect(v.facts.journalNetYuan).toBe(10000);
  expect(byKey(v, 'stores').status).toBe('ok');
  expect(byKey(v, 'stores').text).toContain('68 家');
  expect(byKey(v, 'stores').text).toContain('有档案的 3 家');
  expect(byKey(v, 'staff').text).toContain('在职 2 人');
  expect(byKey(v, 'staff').text).toContain('编制合计 11 人');
  expect(byKey(v, 'stock').text).toContain('1 样食材快见底');
  expect(byKey(v, 'archive').status).toBe('ok');
  expect(byKey(v, 'archive').text).toContain('读回来');
  expect(byKey(v, 'runtime').text).toContain('2026年12月3日');
  expect(byKey(v, 'runtime').text).toContain('2 笔');
  expect(v.counts).toMatchObject({ ok: 6, bad: 0, missing: 0 });
  expect(v.steps.ledger).toMatchObject(
    { can: true, baseYuan: 1200, subYuan: 90, totalYuan: 1290 });
  expect(v.steps.archive).toMatchObject(
    { can: true, baseYuan: 900, subYuan: 60, totalYuan: 960 });
  const html = ev(g, 'stress442CardHTML()');
  expect(html).toContain('长跑对账');
  expect(html).toContain('请财务把这段长账对一遍');
  expect(html).toContain('请人把存档读回来核一遍');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-s442-act');
  expect(html).not.toMatch(/压测|一致性|序列化|引擎|模型|状态机|字段|出口|系数|数据字典/);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('对不上明说差多少：现金差一元、名单比总数多、存档读回来对不上', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 60001; GAME.state.stores.total = 2;');
  const v = J(g, 'stress442View()');
  expect(byKey(v, 'cash').status).toBe('bad');
  expect(byKey(v, 'cash').text).toContain('差 ¥1');
  expect(v.facts.cashDiffYuan).toBe(1);
  expect(byKey(v, 'stores').status).toBe('bad');
  expect(byKey(v, 'stores').text).toContain('对不上');
  /* 现金记成了不是数的样子：抄进存档再读回来就对不上 */
  ev(g, 'GAME.state.money.cash = NaN;');
  const v2 = J(g, 'stress442View()');
  expect(byKey(v2, 'archive').status).toBe('bad');
  expect(byKey(v2, 'cash').status).toBe('missing');
  expect(hasKey(g)).toBe(false);
});

test('账暂缺逐项明说：不编数，两件都不花钱', () => {
  const g = fresh();
  ev(g, `
  GAME.state.money.cash = 'x';
  GAME.state.money.journal = null;
  GAME.state.money.openingC = null;
  GAME.state.stores.total = null;
  GAME.state.stores.list = null;
  GAME.state.employees.list = null;
  GAME.state.inventory.items = null;`);
  const before = snap(g);
  const v = J(g, 'stress442View()');
  ['cash', 'stores', 'staff', 'stock'].forEach(k => {
    expect(byKey(v, k).status).toBe('missing');
    expect(byKey(v, k).text).toContain('暂缺');
  });
  expect(v.missing.join('')).toContain('暂缺');
  expect(v.steps.ledger.can).toBe(false);
  expect(v.steps.archive.can).toBe(false);
  expect(J(g, `stress442Help('ledger')`).ok).toBe(false);
  expect(J(g, `stress442Help('archive', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
});

test('二选一：先问、样子变了拒绝、确认真扣现金一处留单号，冷却防双计，一个月回看', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `stress442Help('ledger', true)`).ok).toBe(false); /* 没先问 */
  const ask = J(g, `stress442Help('ledger')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1290);
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);
  ev(g, 'GAME.state.money.cash = 59999;');
  const drift = J(g, `stress442Help('ledger', true)`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(59999);
  ev(g, 'GAME.state.money.cash = 60000;');
  J(g, `stress442Help('ledger')`);
  const r = J(g, `stress442Help('ledger', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toBe('ZD-20261203-001');
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1290);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc');
  expect(hit.amountC).toBe(-129000);
  expect(hit.bizRef).toEqual({ type: 'stress442', id: 'hq' });
  expect(hit.memo).toContain('请财务把这段长账对一遍');
  const again = J(g, `stress442Help('archive')`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('2027年1月2日');
  expect(J(g, `stress442Help('ledger', true)`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000 - 1290);
  adv(g, 30);
  const v = J(g, 'stress442View()');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier.count).toBe(1);
  expect(v.history[0].due).toBe(true);
  expect(v.history[0].storesBefore).toBe(3);
  expect(v.history[0].text).toContain('不都算到这一笔头上');
  J(g, `stress442Act('archive')`);
  const r2 = J(g, `stress442Act('archive', null, true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toBe('CD-20270102-002');
  expect(r2.totalYuan).toBe(960);
});

test('大额过重大事项核对：没确认一分不动；现金不够整笔不动', () => {
  const g = fresh();
  ev(g, `governanceMajorExecuteGate = function () {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  J(g, `stress442Help('ledger')`);
  const r = J(g, `stress442Help('ledger', true)`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('gate');
  expect(ev(g, 'GAME.state.money.cash')).toBe(60000);
  expect(hasKey(g)).toBe(false);
  const g2 = fresh();
  const before = snap(g2);
  ev(g2, 'GAME.state.money.cash = 100;');
  J(g2, `stress442Help('ledger')`);
  expect(J(g2, `stress442Help('ledger', true)`).ok).toBe(false);
  ev(g2, 'GAME.state.money.cash = 60000;');
  expect(J(g2, `stress442Help('bogus')`).ok).toBe(false);
  expect(snap(g2)).toEqual(before);
});

test('读档清洗：假记录挤不掉真记录，凭证重建，已退回不复活，旧档清残留', () => {
  const g = fresh();
  J(g, `stress442Help('ledger')`);
  const r = J(g, `stress442Help('ledger', true)`);
  expect(r.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.stress442');
  const fake = { ...saved.entries[0], docNo: 'ZD-20261203-777', seqNo: 777 };
  ev(g, `stress442Restore(${JSON.stringify({ ...saved,
    entries: [fake, ...saved.entries] })})`);
  const v = J(g, 'stress442View()');
  expect(v.history[0].docNo).toBe('ZD-20261203-001');
  expect(v.history.some(e => e.docNo === 'ZD-20261203-777')).toBe(false);
  ev(g, `stress442Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g, 'stress442View()').history[0].docNo).toBe('ZD-20261203-001');
  expect(J(g, `stress442Help('archive')`).msg).toContain('2027年1月2日');
  ev(g, `GAME.state.money.journal.push({ day: 214, acct: 'misc',
    amountC: 129000, memo: '办事费退回（单号 ZD-20261203-001）',
    bizRef: { type: 'stress442', id: 'hq' } });`);
  ev(g, `stress442Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  expect(J(g, 'stress442View()').history.length).toBe(0);
  ev(g, 'stress442Restore(undefined)');
  expect(hasKey(g)).toBe(false);
});
