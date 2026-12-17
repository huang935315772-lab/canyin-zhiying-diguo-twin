/* twin v3.75 · 接班人够不够（org375.js）：每个中心关键
 * 岗位后备梯队缺口只读名册现账，暂缺明说不编；亲手安
 * 排带教一轮（两步确认、只走公司现金 labor 科目一处出
 * 口留单号凭证、同中心隔三十天、防与培养计划重复带
 * 教、拒绝零副作用、只记台账不造效率加成）；回看近一
 * 个月对照。只看不落键、读档清洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。运营后备 3 人最能打 72
 * 分有人接得上，储备店长 3 人；财务后备只剩 1 人只靠
 * 一人顶着，带教一轮花底钱 ¥6,000 + 带教钱 ¥4,000；
 * 供应链后备一个没有没人接得上；人力已指定接班人。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'org375.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.money.journal = [];
  EMP = [
    { id: 1, name: '王建国', dept: 'ops', pos: '运营总监', slot: '运营总监',
      level: '总监', ability: 88, perf: 90, yrs: 9, status: '在职', succ: '' },
    { id: 2, name: '赵强', dept: 'ops', pos: '区域经理', slot: '区域经理',
      level: '经理', ability: 72, perf: 80, yrs: 6, status: '在职', succ: '' },
    { id: 3, name: '钱敏', dept: 'ops', pos: '运营督导', slot: '运营督导',
      level: '主管', ability: 68, perf: 76, yrs: 4, status: '在职', succ: '' },
    { id: 4, name: '孙磊', dept: 'ops', pos: '店长教练', slot: '店长教练',
      level: '经理', ability: 65, perf: 74, yrs: 5, status: '试用期', succ: '' },
    { id: 5, name: '周宁', dept: 'ops', pos: '运营专员', slot: '运营专员',
      level: '中级', ability: 50, perf: 60, yrs: 1, status: '在职', succ: '' },
    { id: 6, name: '郑会计', dept: 'fin', pos: '财务总监', slot: '财务总监',
      level: '总监', ability: 90, perf: 92, yrs: 11, status: '在职', succ: '' },
    { id: 7, name: '吴桐', dept: 'fin', pos: '财务经理', slot: '财务经理',
      level: '经理', ability: 60, perf: 70, yrs: 3, status: '在职', succ: '' },
    { id: 8, name: '赵天宇', dept: 'scm', pos: '供应链总监', slot: '供应链总监',
      level: '总监', ability: 86, perf: 88, yrs: 8, status: '在职', succ: '' },
    { id: 9, name: '冯雪', dept: 'scm', pos: '采购专员', slot: '采购专员',
      level: '中级', ability: 55, perf: 62, yrs: 2, status: '在职', succ: '' },
    { id: 10, name: '林小梅', dept: 'hr', pos: '人力资源总监', slot: '人力资源总监',
      level: '总监', ability: 87, perf: 89, yrs: 10, status: '在职', succ: '' },
    { id: 11, name: '何静', dept: 'hr', pos: '人力资源副总监', slot: '人力资源副总监',
      level: '副总监', ability: 80, perf: 85, yrs: 7, status: '在职', succ: '已指定' },
    { id: 12, name: '罗斌', dept: 'hr', pos: '招聘经理', slot: '招聘经理',
      level: '经理', ability: 70, perf: 75, yrs: 4, status: '在职', succ: '' },
    { id: 13, name: '梁爽', dept: 'hr', pos: '薪酬主管', slot: '薪酬主管',
      level: '主管', ability: 66, perf: 72, yrs: 3, status: '在职', succ: '' },
    { id: 14, name: '离职的人', dept: 'fin', pos: '财务经理', slot: '财务经理',
      level: '经理', ability: 95, perf: 95, yrs: 9, status: '离职', succ: '' }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, emp: EMP,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.org375)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('梯队读现账：缺口分档、最能打后备、储备店长、已指定接班人', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'org375View()');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.reserve).toBe(3);
  expect(v.core).toBe(7); // 离职的不算
  expect(v.designatedCount).toBe(1);
  const byDept = Object.fromEntries(v.allRows.map(r => [r.dept, r]));
  expect(byDept.ops).toMatchObject({ headcount: 5, leadName: '王建国',
    backups: 3, topName: '赵强', topAbility: 72, gapLabel: '有人接得上' });
  expect(byDept.fin).toMatchObject({ headcount: 2, leadName: '郑会计',
    backups: 1, topName: '吴桐', topAbility: 60, gapLabel: '只靠一人顶着' });
  expect(byDept.fin.reasons.join('')).toContain('就靠这一个人顶着');
  expect(byDept.scm).toMatchObject({ backups: 0, gapLabel: '没人接得上' });
  expect(byDept.scm.reasons.join('')).toContain('后备一个没有');
  expect(byDept.hr.designated).toBe('何静');
  expect(v.rows[0].gapLabel).toBe('没人接得上'); // 缺口最紧排最前
  expect(v.text).toContain('储备店长 3 人');
  const html = ev(g, 'org375CardHTML()');
  expect(html).toContain('▲ 缺口最紧的中心');
  expect(html).toContain('¥ 安排带教');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box'); // 零重叠加固
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before);
});

test('安排带教：两步确认、真扣现金记凭证、名册不动、回看对照', () => {
  const g = fresh();
  const before = snap(g);
  const ask = J(g, `org375Mentor('fin')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.mentees).toBe(1);
  expect(ask.menteeNames).toEqual(['吴桐']);
  expect(ask.totalYuan).toBe(10000);
  expect(ask.msg).toContain('不涨能力分也不改办事快慢');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  const r = J(g, `org375Mentor('fin', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^DJ-\d{8}-001$/);
  expect(r.baseYuan).toBe(6000);
  expect(r.teachYuan).toBe(4000);
  expect(r.totalYuan).toBe(10000);
  expect(r.backupsBefore).toBe(1);
  expect(r.gapBefore).toBe('只靠一人顶着');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 10000);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('labor'); // 与人力账同账一处出口
  expect(hit.amountC).toBe(-10000 * 100);
  expect(J(g, 'EMP')).toEqual(before.emp); // 不涨能力分、不动名册
  expect(hasKey(g)).toBe(true);

  const v = J(g, `org375View('fin')`);
  expect(v.sel.mentorCount).toBe(1);
  expect(v.review.recent).toEqual({ count: 1, mentees: 1, totalYuan: 10000 });
  expect(v.history[0].text).toContain('带教时后备 1 人');
  expect(v.history[0].text).toContain('眼下后备 1 人');

  // 同一中心三十天内再带教：整笔不动；别中心不受影响
  const mid = snap(g);
  const again = J(g, `org375Mentor('fin', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再带下一轮');
  expect(snap(g)).toEqual(mid);
  const other = J(g, `org375Act('mentor', { dept: 'ops' })`);
  expect(other.needConfirm).toBe(true);
  expect(other.mentees).toBe(3);
  expect(other.totalYuan).toBe(18000);

  adv(g, 30);
  const r2 = J(g, `org375Mentor('fin', true)`);
  expect(r2.ok).toBe(true);
  expect(r2.docNo).toMatch(/-002$/);
});

test('拒绝零副作用：假中心、没人可带、负责人空着、现金不够、培养正办着', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `org375Mentor('nope', true)`).ok).toBe(false);
  const none = J(g, `org375Mentor('scm', true)`);
  expect(none.ok).toBe(false);
  expect(none.msg).toContain('没人可带');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 负责人空着：没人带队
  ev(g, `DEPTS.find(d => d.id === 'qa').lead = '空缺';`);
  const vacant = J(g, `org375Mentor('qa', true)`);
  expect(vacant.ok).toBe(false);
  expect(vacant.msg).toContain('负责人还空着');
  expect(J(g, `org375View('qa')`).sel.leadVacant).toBe(true);

  // 培养计划正办着：同一批骨干不带两遍
  ev(g, `GAME.state.cross = GAME.state.cross || {};
    GAME.state.cross.orgpeople343 = { v: 1,
      train: { day: 200, untilDay: 260, reserve: 3, core: 7 } };`);
  const busy = J(g, `org375Mentor('ops', true)`);
  expect(busy.ok).toBe(false);
  expect(busy.msg).toContain('不带两遍');
  ev(g, `delete GAME.state.cross.orgpeople343;`);

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `org375Mentor('ops', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'GAME.state.money.journal')).toEqual([]);
});

test('名册不在场明说暂缺：不编梯队、带教婉拒零副作用', () => {
  const g = fresh();
  ev(g, 'EMP = []; GAME.state.employees.list = [];');
  const v = J(g, 'org375View()');
  expect(v.known).toBe(false);
  expect(v.allRows.every(r => r.backups === null)).toBe(true);
  expect(v.reserve).toBeNull();
  expect(v.text).toContain('不编梯队');
  expect(v.missing.join('')).toContain('暂缺');
  const r = J(g, `org375Mentor('ops', true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const html = ev(g, 'org375CardHTML()');
  expect(html).toContain('暂缺');
  expect(html).toContain('disabled');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `org375Mentor('fin', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.org375));
  saved.entries.push({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'mentor',
    dept: 'ops', deptName: '运营管理中心', mentorName: '王建国',
    menteeNames: ['赵强'], mentees: 1,
    baseYuan: 6000, teachYuan: 4000, totalYuan: 10000,
    backupsBefore: 3, topAbilityBefore: 72, gapBefore: '有人接得上',
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'mentor', dept: 'fin',
    docNo: 'DJ-20990101-099', day: 99999,
    menteeNames: ['吴桐'], mentees: 1 });
  saved.entries.push({ kind: 'mentor', dept: '__proto__',
    docNo: 'DJ-20261203-100', day: GAME.state.time.day,
    menteeNames: ['吴桐'], mentees: 1 });
  saved.depts = { ops: { dept: 'ops',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  org375Restore(saved);`);
  const st = J(g, 'GAME.state.cross.org375');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].dept).toBe('fin');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.depts.ops).toBeUndefined(); // 假冷却不算数
  expect(st.depts.fin.count).toBe(1);
  expect(J(g, `org375Mentor('ops')`).needConfirm).toBe(true);
  ev(g, 'org375Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'org375View()').history).toEqual([]);
});

test('卡片按钮：选中心、先问一句、确认带教都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('sel:fin');
  org375Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask:fin');
  org375Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_org375SelDept')).toBe('fin');
  expect(ev(g, '_org375Confirm')).toBe('fin');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  ev(g, `
  btns = [];
  mkBtn('yes:fin');
  org375Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 10000);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_org375Msg')).toContain('带教财务管理中心');
});

test('v3.77回归：deptName照规范名、验真绑bizRef、名字记不实入口预检', () => {
  const g = fresh();
  const r = J(g, `org375Mentor('fin', true)`);
  expect(r.ok).toBe(true);
  expect(r.deptName).toBe('财务管理中心');
  // 同单号运营假记录（顶着财务的名）排在前面也抢不到验真，
  // 且清洗后中心名一律照规范名
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.org375));
  saved.entries[0].deptName = '运营管理中心';
  saved.entries.unshift({
    docNo: ${JSON.stringify(r.docNo)}, kind: 'mentor', dept: 'ops',
    deptName: '财务管理中心', mentorName: '王建国',
    menteeNames: ['赵强'], mentees: 1,
    baseYuan: 6000, teachYuan: 4000, totalYuan: 10000,
    backupsBefore: 3, topAbilityBefore: 72, gapBefore: '有人接得上',
    day: GAME.state.time.day, basis: '假的' });
  org375Restore(saved);`);
  let st = J(g, 'GAME.state.cross.org375');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].dept).toBe('fin');
  expect(st.entries[0].deptName).toBe('财务管理中心');
  expect(st.entries[0].verified).toBe(true);
  ev(g, `GAME.state.money.journal.forEach(function (e) { delete e.bizRef; });
    org375Restore(JSON.parse(JSON.stringify(GAME.state.cross.org375)));`);
  expect(J(g, 'GAME.state.cross.org375').entries[0].verified).toBe(false);

  // 后备名字带坏字符：入口与清洗同规则预检，不先付钱
  const g2 = fresh();
  ev(g2, `EMP[6].name = '\\u0001吴桐';`);
  const bad = J(g2, `org375Mentor('fin', true)`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toContain('名字暂缺');
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g2)).toBe(false);
});
