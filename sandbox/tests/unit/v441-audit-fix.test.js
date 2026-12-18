/* v4.41 全面深查修复四组确证缺陷：
 * ① meeting440 快照把暂缺（null）写成 0 冒充真记：
 *    盯高峰时本月营收暂缺被记成营收 ¥0，对细账目时
 *    昨日单量/评分暂缺被记成 0 单/评分 0。改保留
 *    null，依据/流水摘要/回看文案明说暂缺，读档清洗
 *    允许 null，凭证重建照样对得上。
 * ② meeting440 把门店名单 s.staff（编制）称店员人数：
 *    人力发言改编制合计口径。
 * ③ investors439 逐家读挂单成交失败被吞、无条件报
 *    全场已知：改计读到的家数，一家没读到就不算已知，
 *    部分失败明说读到几家；挂了单却零成交不再报
 *    买卖相抵，改报没成交。
 * ④ labor438 总览句编制/在岗合计没带已知家数限定：
 *    补上几家读得到。
 * ⑤ fix439 只认任务 dept 与部门全名相等，决议任务
 *    dept 写的是简称+中心（运营中心等）被漏认：照
 *    fix440 的简称表加别名匹配。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* ---------- ①② meeting440 ---------- */
function freshMeeting() {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'meeting440.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 60000;
  GAME.state.money.journal = [
    { day: 212, acct: 'rev_store', amountC: 10000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } } ];
  GAME.state.stores.total = 68;
  GAME.state.stores.list = [
    { id: 1, status: '营业中', rating: 3.6, staff: 6,
      lastDay: { orders: 300 } },
    { id: 2, status: '营业中', rating: 3.8, staff: 5,
      lastDay: { orders: 200 } },
    { id: 3, status: '装修中', rating: 0, staff: 0, lastDay: {} } ];
  GAME.state.employees.list = [
    { name: '甲', status: '在职' }, { name: '乙', status: '在职' } ];
  GAME.state.inventory.items = [['牛肉', 'kg', 10, 9]];`);
  return g;
}

test('meeting440 盯高峰时本月营收暂缺：快照保留 null，依据/摘要/回看明说暂缺不写 ¥0', () => {
  const g = freshMeeting();
  ev(g, 'GAME.state.money.journal = [];'); /* 本月营收流水暂缺 */
  J(g, `meeting440Help('peak')`);
  const r = J(g, `meeting440Help('peak', true)`);
  expect(r.ok).toBe(true);
  expect(r.revBefore).toBeNull();
  expect(r.ordersBefore).toBe(500);
  expect(r.ratingBefore).toBe(3.7);
  const entry = J(g, 'GAME.state.cross.meeting440.entries[0]');
  expect(entry.revBefore).toBeNull();
  expect(entry.basis).toContain('营收流水暂缺');
  expect(entry.basis).not.toContain('¥0');
  const hit = J(g, 'GAME.state.money.journal')
    .find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.memo).toContain('营收暂缺');
  expect(hit.memo).not.toContain('营收0');
  const v = J(g, 'meeting440View()');
  expect(v.history[0].revBefore).toBeNull();
  expect(v.history[0].text).toContain('本月堂食营收流水暂缺');
  expect(v.history[0].text).not.toContain('¥0');
  /* 读档清洗允许 null：原样恢复记录不被洗掉 */
  const saved = J(g, 'GAME.state.cross.meeting440');
  ev(g, `meeting440Restore(${JSON.stringify(saved)})`);
  expect(J(g, 'meeting440View()').history[0].revBefore).toBeNull();
  /* entries 丢失、凭证还在：照摘要重建，暂缺照样是暂缺 */
  ev(g, `meeting440Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  const v2 = J(g, 'meeting440View()');
  expect(v2.history[0].docNo).toBe(r.docNo);
  expect(v2.history[0].revBefore).toBeNull();
  expect(v2.history[0].ordersBefore).toBe(500);
});

test('meeting440 对细账目时单量评分暂缺：快照保留 null，不写 0 单/评分 0', () => {
  const g = freshMeeting();
  ev(g, `
  GAME.state.stores.list = [
    { id: 1, status: '营业中', rating: 0, staff: 6, lastDay: {} },
    { id: 2, status: '营业中', rating: 0, staff: 5, lastDay: {} } ];`);
  J(g, `meeting440Help('ledger')`);
  const r = J(g, `meeting440Help('ledger', true)`);
  expect(r.ok).toBe(true);
  expect(r.ordersBefore).toBeNull();
  expect(r.ratingBefore).toBeNull();
  expect(r.revBefore).toBe(100000);
  const entry = J(g, 'GAME.state.cross.meeting440.entries[0]');
  expect(entry.ordersBefore).toBeNull();
  expect(entry.ratingBefore).toBeNull();
  expect(entry.basis).toContain('昨日单量暂缺');
  expect(entry.basis).toContain('评分暂缺');
  expect(entry.basis).not.toContain('昨日 0 单');
  expect(entry.basis).not.toContain('评分 0 分');
  const hit = J(g, 'GAME.state.money.journal')
    .find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.memo).toContain('单量暂缺');
  expect(hit.memo).toContain('评分暂缺');
  const v = J(g, 'meeting440View()');
  expect(v.history[0].text).toContain('昨日单量暂缺');
  expect(v.history[0].text).toContain('评分暂缺');
  expect(v.history[0].text).not.toContain('昨日 0 单');
  /* 凭证重建保留 null */
  ev(g, `meeting440Restore({ v: 1, seq: 0, engagedDay: 214, entries: [] })`);
  const v2 = J(g, 'meeting440View()');
  expect(v2.history[0].docNo).toBe(r.docNo);
  expect(v2.history[0].ordersBefore).toBeNull();
  expect(v2.history[0].ratingBefore).toBeNull();
  expect(v2.history[0].revBefore).toBe(100000);
});

test('meeting440 人力发言：s.staff 是编制，改称编制合计不称店员人数', () => {
  const g = freshMeeting();
  const v = J(g, 'meeting440View()');
  const hr = v.speakers.find(s => s.role === 'hr');
  const lines = hr.lines.join('');
  expect(lines).toContain('编制合计 11 人');
  expect(lines).toContain('报了编制');
  expect(lines).not.toContain('店员一共');
  expect(hr.opinion).toContain('编制');
  expect(hr.opinion).not.toContain('报了人数的店');
});

/* ---------- ③ investors439 ---------- */
function freshInvestors(orderFn) {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'investors439.js');
  ev(g, `
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  sectorInvCompanies = function () {
    return [{ sym: 'A' }, { sym: 'B' }, { sym: 'C' }]; };
  orderBookSeats = function () { return [
    { id: 'resident', name: '居民投资者', fundYi: 100, freq: 0.5 },
    { id: 'big', name: '个人大户', fundYi: 50, freq: 0.4 } ]; };
  orderBookSeatOrders = ${orderFn};
  orderBookMatch = function () { return { trades: [] }; };`);
  return g;
}

test('investors439 逐家失败不吞：部分失败明说读到几家，零成交报没成交不报买卖相抵', () => {
  const g = freshInvestors(`function (sym) {
    if (sym === 'B') throw new Error('读不到');
    return [{ seatId: 'resident', side: 'buy', qty: 100 }]; }`);
  const v = J(g, 'investors439View()');
  expect(v.known).toBe(true);
  expect(v.group.companyCount).toBe(2); /* 只算读到的 */
  expect(v.group.companyTotal).toBe(3);
  expect(v.text).toContain('读到 2 家');
  expect(v.missing.join('')).toContain('读到 2 家');
  const personal = v.classes.find(c => c.key === 'personal');
  expect(personal.known).toBe(true);
  expect(personal.buyOrders).toBe(2);
  /* 挂了买单但一笔没成交：没成交，不是买卖相抵 */
  expect(personal.directionTxt).toContain('没成交');
  expect(personal.directionTxt).not.toContain('买卖相抵');
  expect(personal.todayTxt).not.toContain('买卖相抵');
});

test('investors439 一家都没读到：整卡不算已知，明说暂缺', () => {
  const g = freshInvestors(`function () { throw new Error('读不到'); }`);
  const v = J(g, 'investors439View()');
  expect(v.known).toBe(false);
  expect(v.group.companyCount).toBe(0);
  v.classes.forEach(c => expect(c.known).toBe(false));
  expect(v.missing.join('')).toContain('暂缺');
  expect(J(g, `investors439Help('roadshow')`).ok).toBe(false);
});

/* ---------- ④ labor438 ---------- */
test('labor438 总览句：编制/在岗合计带已知家数限定', () => {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'labor438.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; gDay = 214;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', status: '营业中', staff: 20,
      rating: 4.3, lastDay: { orders: 240 } },
    { id: 2, name: '行无疆·北京1店', status: '营业中', staff: 16,
      rating: 4.6, lastDay: { orders: 150 } },
    { id: 3, name: '行无疆·深圳店', status: '营业中', staff: 12,
      rating: 4.5, lastDay: { orders: 180 } } ];
  GAME.state.sim2 = GAME.state.sim2 || {};
  GAME.state.sim2.emp3 = { seeded: true, staff: {
      1: Array.from({ length: 17 }, (_, i) => ({ id: 'e1-' + i, role: 'server' })),
      2: Array.from({ length: 16 }, (_, i) => ({ id: 'e2-' + i, role: 'server' }))
    }, recruit: { seq: 0, stores: {} }, dayStats: {} };
  GAME.state.money.journal = [];`);
  const v = J(g, 'labor438View()');
  expect(v.group).toMatchObject({ openCount: 3, quotaTotal: 48,
    quotaKnownCount: 3, onDutyTotal: 33, onDutyKnownCount: 2 });
  expect(v.text).toContain('编制合计 48 人（3 家读得到编制）');
  expect(v.text).toContain('在岗合计 33 人（2 家读得到在岗名单）');
});

/* ---------- ⑤ fix439 ---------- */
const OLD439 = `[['完成 Q3 预算执行复盘', '本周五', '王建国', false],
  ['组织部门周例会', '周一 10:00', '李秀英', false],
  ['推进本部门重点事项', '本月', '王建国', true],
  ['更新部门制度文件', '本月底', '李秀英', false]]`;

test('fix439 认简称+中心与简称：决议任务 dept 写运营中心也算本部门的活', () => {
  const g = createGame();
  load(g, 'fix439.js');
  ev(g, `gDay = 214;
  XTASK = [
    { name: '决议跟进甲', dept: '运营中心', owner: '陈志强', due: 216, pr: 60 },
    { name: '决议跟进乙', dept: '运营', owner: '李秀英', due: 215, pr: 40 },
    { name: '全名写的活', dept: '运营管理中心', owner: '王建国', due: 217, pr: 10 },
    { name: '别部门的活', dept: '财务中心', owner: '王磊', due: 215, pr: 40 }
  ];`);
  const rows = JSON.parse(ev(g,
    `JSON.stringify(fix439TasksLive({ id: 'ops', name: '运营管理中心' }, ${OLD439}))`));
  expect(rows.map(r => r[0])).toEqual(['决议跟进乙', '决议跟进甲', '全名写的活']);
  /* 财务/人力同理：简称+中心对上全名 */
  ev(g, `XTASK = [
    { name: '对细账目', dept: '财务中心', owner: '郑会计', due: 216, pr: 20 },
    { name: '招人跟进', dept: '人力中心', owner: '林小梅', due: 216, pr: 20 }
  ];`);
  const fin = JSON.parse(ev(g,
    `JSON.stringify(fix439TasksLive({ id: 'fin', name: '财务管理中心' }, ${OLD439}))`));
  expect(fin.map(r => r[0])).toEqual(['对细账目']);
  const hr = JSON.parse(ev(g,
    `JSON.stringify(fix439TasksLive({ id: 'hr', name: '人力资源中心' }, ${OLD439}))`));
  expect(hr.map(r => r[0])).toEqual(['招人跟进']);
});
