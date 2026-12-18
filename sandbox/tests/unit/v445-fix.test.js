/* twin v4.45 深查修复：组合摘要跨链双计、集团租售比分子分母
 * 同口径、现金对账三头单列与差额元角分、存档关键项暂缺、
 * 单量暂缺不写 0 单、裸天数改年月日、境外审查名污染、
 * 底卡/左导航/顶栏/徽标筛选钮摆法。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

const WORDS = ['开水器', '开水机', '商用开水器', '请财务把这段长账对一遍',
  '请人把存档读回来核一遍', '安排轮休', '组织培训', '豆浆机',
  '现磨豆浆机', '商用豆浆机', '逐店核对租约账', '复核菜单定价', '电饼铛'];

/* 一家店：堂食 ¥200,000、本链维保 ¥10,000、食材 ¥80,000；
 * 再塞组合摘要（别条词写在本链词前面）与别条词食材流水，
 * 每笔 ¥1,000，都不该进本链花费或食材对照。 */
function chainFresh(file, ownWord, ownSynonyms) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, file);
  const others = WORDS.filter(w => !ownSynonyms.includes(w));
  const extra = [];
  others.forEach(w => {
    extra.push({ day: 213, acct: 'food', amountC: -100000,
      memo: w + ' ' + ownWord + '维保 食材', bizRef: { type: 'store', id: 1 } });
    extra.push({ day: 213, acct: 'food', amountC: -100000,
      memo: w + ' 食材进货', bizRef: { type: 'store', id: 1 } });
  });
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } } ];
  GAME.state.money.journal = ${JSON.stringify([
    { day: 212, acct: 'misc', amountC: -1000000,
      memo: ownWord + '维保 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'rev_store', amountC: 20000000,
      memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } },
    { day: 212, acct: 'food', amountC: -8000000,
      memo: '食材采购', bizRef: { type: 'store', id: 1 } },
    ...extra])};`);
  return g;
}

test('组合摘要不跨链双计：chain442/443/444 排除表补齐十三词', () => {
  const cases = [
    ['chain442.js', 'chain442View(1)', '开水器',
      ['开水器', '开水机', '商用开水器']],
    ['chain443.js', 'chain443View(1)', '电饼铛', ['电饼铛']],
    ['chain444.js', 'chain444View(1)', '豆浆机',
      ['豆浆机', '现磨豆浆机', '商用豆浆机']],
  ];
  cases.forEach(([file, view, own, syn]) => {
    const g = chainFresh(file, own, syn);
    const sel = J(g, view).sel;
    expect(sel.deductYuan, file).toBe(10000);
    expect(sel.foodYuan, file).toBe(80000);
    /* 三行排除表逐行含十三词（防只补一行） */
    const lines = read(file).split('\n')
      .filter(l => l.length > 500 &&
        (l.includes('.test(memo)') || l.includes('memo.search')));
    expect(lines.length, file).toBe(3);
    lines.forEach(l => WORDS.forEach(w =>
      expect(l.includes(w), file + ' 缺 ' + w).toBe(true)));
  });
});

test('集团租售比分子只算有日营收的店，文案标覆盖家数', () => {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'rent444.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 500000;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', status: '营业中',
      lastDay: { revenue: 10000, orders: 200 } },
    { id: 2, name: '行无疆·深圳店', city: '深圳', status: '营业中',
      revenue: 0, lastDay: { revenue: 0, orders: 0 } } ];
  __leases445 = {
    1: { mode: 'lease', monthlyRent: 30000, endDay: 614,
      depositHeld: 60000, arrears: 0, window: { open: false } },
    2: { mode: 'lease', monthlyRent: 90000, endDay: 614,
      depositHeld: 180000, arrears: 0, window: { open: false } } };
  propLeaseLedger = function (store) {
    return __leases445[store.id] || null; };
  propLeaseOf = function () { return null; };
  GAME.state.money.journal = [];`);
  const v = J(g, 'rent444View()');
  /* 分子 ¥30,000 / 分母 ¥10,000×30 = 10%，不是 ¥120,000/¥300,000 */
  expect(v.group.groupRatioPct).toBe(10);
  expect(v.group.ratioStores).toBe(1);
  const ratio = v.chain.find(s => s.key === 'ratio');
  expect(ratio.text).toContain('有日营收的 1 家');
});

function stressFresh() {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'stress442.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 62000.4;
  GAME.state.money.openingC = 5000000;
  GAME.state.money.journalDroppedC = 200000;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 1500000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rent', amountC: -500000, memo: '门店租金',
      bizRef: { type: 'store', id: 1 } } ];
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, status: '营业中', staff: 6 },
    { id: 2, status: '营业中', staff: 5 } ];
  GAME.state.employees.list = [
    { name: '甲', status: '在职' }, { name: '乙', status: '在职' } ];
  GAME.state.inventory.items = [['米', 100, 10, 9, '正常']];`);
  return g;
}
const byKey = (v, k) => v.checks.find(c => c.key === k);

test('现金对账三头单列相加，差额照分摆元角分与方向', () => {
  const g = stressFresh();
  const v = J(g, 'stress442View()');
  expect(v.facts.journalDroppedYuan).toBe(2000);
  expect(v.facts.cashDiffC).toBe(40);
  const cash = byKey(v, 'cash');
  expect(cash.status).toBe('bad');
  expect(cash.text).toContain('期初 ¥50,000');
  expect(cash.text).toContain('已淘汰流水净额 ¥2,000');
  expect(cash.text).toContain('在册流水净额 ¥10,000');
  expect(cash.text).toContain('差 ¥0.40');
  expect(cash.text).toContain('多');
  ev(g, 'GAME.state.money.cash = 61999.6;');
  const v2 = J(g, 'stress442View()');
  expect(v2.facts.cashDiffC).toBe(-40);
  expect(byKey(v2, 'cash').text).toContain('差 ¥0.40');
  expect(byKey(v2, 'cash').text).toContain('少');
  ev(g, 'GAME.state.money.cash = 62000;');
  const v3 = J(g, 'stress442View()');
  expect(byKey(v3, 'cash').status).toBe('ok');
  expect(byKey(v3, 'cash').text).toContain('已淘汰流水净额 ¥2,000');
  expect(byKey(v3, 'cash').text).toContain('正好对得上');
});

test('存档关键项暂缺时记暂缺，archiveOk 不为 true', () => {
  const g = stressFresh();
  ev(g, 'GAME.state.money.cash = 62000;');
  expect(J(g, 'stress442View()').facts.archiveOk).toBe(true);
  ev(g, 'GAME.state.employees.list = null;');
  const v = J(g, 'stress442View()');
  expect(v.facts.archiveOk).not.toBe(true);
  expect(v.facts.archiveMissing).toContain('名册人数');
  expect(byKey(v, 'archive').status).toBe('missing');
  expect(byKey(v, 'archive').text).toContain('暂缺');
  expect(byKey(v, 'archive').text).toContain('名册人数');
  const g2 = stressFresh();
  ev(g2, 'GAME.state.money.cash = 62000; GAME.state.money.loan = undefined;');
  const v2 = J(g2, 'stress442View()');
  expect(v2.facts.archiveOk).not.toBe(true);
  expect(v2.facts.archiveMissing).toContain('借款');
  expect(byKey(v2, 'archive').status).toBe('missing');
});

test('单量暂缺写单量暂缺不写 0 单，清洗不混认 null 与真 0', () => {
  const cases = [
    ['chain442.js', 'chain442', 'chain442View(1)', "chain442Help(1, 'prep')",
      "chain442Help(1, 'prep', true)", '开水器'],
    ['chain443.js', 'chain443', 'chain443View(1)', "chain443Help(1, 'prep')",
      "chain443Help(1, 'prep', true)", '电饼铛'],
    ['chain444.js', 'chain444', 'chain444View(1)', "chain444Help(1, 'prep')",
      "chain444Help(1, 'prep', true)", '豆浆机'],
  ];
  cases.forEach(([file, key, view, ask, go, own]) => {
    const g = chainFresh(file, own, [own]);
    /* 日营收在、单量没记 */
    ev(g, `GAME.state.stores.list[0].lastDay.orders = 0;
      GAME.state.stores.list[0].todayCust = 0;`);
    expect(J(g, view).sel.orders, file).toBeNull();
    J(g, ask);
    const r = J(g, go);
    expect(r.ok, file).toBe(true);
    const journal = J(g, 'GAME.state.money.journal');
    const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
    expect(hit.memo, file).toContain('单量暂缺');
    expect(hit.memo, file).not.toContain('0单');
    const saved = J(g, `GAME.state.cross.${key}`);
    expect(saved.entries[0].ordersBefore, file).toBeNull();
    expect(saved.entries[0].verified, file).toBe(true);
    /* 把暂缺改成真 0：流水认领对不上，这笔不该被认下 */
    const fake = JSON.parse(JSON.stringify(saved));
    fake.entries[0].ordersBefore = 0;
    ev(g, `${key}Restore(${JSON.stringify(fake)})`);
    const after = J(g, `GAME.state.cross.${key} || null`);
    const kept = after && after.entries
      ? after.entries.find(e => e.docNo === r.docNo) : null;
    expect(!kept || kept.ordersBefore !== 0, file).toBe(true);
    expect(!kept || !kept.verified, file).toBe(true);
  });
});

test('裸天数改年月日：stress442 三处与 staff443 一处', () => {
  const g = stressFresh();
  ev(g, 'GAME.state.money.cash = 62000;');
  const v = J(g, 'stress442View()');
  expect(byKey(v, 'runtime').text).toContain('2026年12月3日');
  expect(byKey(v, 'runtime').text).not.toMatch(/第\s*\d+\s*天/);
  expect(v.text).not.toMatch(/第\s*\d+\s*天/);
  const ask = J(g, "stress442Help('ledger')");
  expect(ask.msg).toContain('2026年12月3日');
  expect(ask.msg).not.toMatch(/第\s*\d+\s*天/);
  ['stress442.js', 'staff443.js'].forEach(f => {
    const src = read(f).split('\n')
      .filter(l => !l.trim().startsWith('*') && !l.trim().startsWith('/*'))
      .join('\n');
    expect(src, f).not.toMatch(/第\s*'\s*\+|第\s*"\s*\+/);
  });
  const g2 = createGame();
  load(g2, 'ledger.js');
  load(g2, 'staff443.js');
  ev(g2, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 500000;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', status: '营业中',
      staff: 1, lastDay: { revenue: 8600, orders: 240 } } ];
  GAME.state.sim2 = GAME.state.sim2 || {};
  GAME.state.sim2.emp3 = { seeded: true, staff: { 1: [
    { id: 'e1-0', role: 'server', name: '服务员 01', skill: 60,
      fatigue: 30, shift: 'late', satisfaction: 70, state: 'idle',
      hireDay: 212, salaryYuan: 4500 } ] }, dayStats: {} };
  GAME.state.money.journal = [];`);
  const sv = J(g2, 'staff443View()');
  const allText = JSON.stringify(sv);
  expect(allText).toContain('2026年12月1日');
  expect(allText).not.toContain('刚到岗第');
});

test('境外审查名不带排除词污染，review vie 能办成', () => {
  const src = read('offshore428.js');
  expect(src).not.toContain('VIE协议合规审查|');
  expect(src).toContain("review: 'VIE协议合规审查'");
});

test('UI 摆法：底卡末行、左导航、顶栏、徽标筛选钮折叠禁用', () => {
  const css = read('ui444.js');
  /* 底卡：底行整行露（加高底栏行 + 末行留白） */
  expect(css).toMatch(/#twin\{grid-template-rows:[^}]*\b(19\d|2\d\d)px/);
  expect(css).toContain('#bottom .bcard>*:last-child');
  /* 左导航只占中间行，不被底卡遮下半 */
  expect(css).toMatch(/#rail\{[^}]*grid-row:2/);
  /* 顶栏 1440 档收紧不省略 */
  expect(css).toMatch(/@media \(max-width:1500px\)\{[^]*#top/);
  expect(css).toContain('#top #stCashCard{min-width:0');
  /* 徽标名单筛选钮：禁用钮默认折叠 */
  expect(css).toContain(
    '#ui407SeenRow button[aria-disabled="true"]' +
    ':not([aria-pressed="true"]){display:none!important}');
});
