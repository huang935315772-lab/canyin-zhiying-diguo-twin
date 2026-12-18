/* twin v3.70 · 部门办事进度（org370.js）第一步。
 * 各中心待审批件数、预算消耗、办事效率、负责人一屏摆
 * 现账；卡得最久的待办排前，提交日子读流转记录、认不
 * 出明说暂缺不编；亲手催办一个部门真扣公司现金 ¥200
 * 一处出口留凭证、同部门隔七天再催、拒绝零副作用；催
 * 办只记记录加一周后回看对照，不另给效率添好处；回看
 * 近一个月催办记录。只看不落键、读档清洗防假记录挤占。 */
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

function fresh(seed = true) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'org370.js');
  ev(g, 'GAME.state.money.cash = 500000;');
  if (seed) ev(g, 'seedAppr();');
  return g;
}
const view = g => J(g, 'org370View()');
const cash = g => ev(g, 'GAME.state.money.cash');
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.org370)');
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  org370: (GAME.state.cross && GAME.state.cross.org370) || null,
  journal: GAME.state.money.journal })`);
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const rowOf = (v, id) => v.depts.find(d => d.id === id);

test('只看不落键：审批现账未摆上桌明说暂缺，摆上后每部门一屏读现账', () => {
  const g = fresh(false);
  const before = snap(g);
  let v = view(g);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.pendingTotal).toBeNull(); // 不拿零冒充
  expect(v.depts).toHaveLength(14);
  expect(v.depts.every(d => d.pending === null)).toBe(true);
  expect(v.missing.join('')).toContain('待审批的账暂缺');
  expect(ev(g, 'org370CardHTML()')).toContain('待办暂缺');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  ev(g, 'seedAppr();');
  const before2 = snap(g);
  v = view(g);
  expect(v.pendingTotal).toBe(ev(g, 'apprCount()'));
  expect(v.pendingTotal).toBe(40);
  const ops = rowOf(v, 'ops');
  expect(ops.name).toBe('运营管理中心');
  expect(ops.lead).toBe('王建国');
  expect(ops.pending).toBe(4);
  expect(ops.budgetWan).toBe(182);
  expect(ops.usedPct).toBeNull(); // v4.33 静态消耗退役暂缺
  expect(ops.usedWan).toBeNull();
  expect(ops.eff).toBe(ev(g, "deptEffLive(deptById('ops'))"));
  expect(ops.canUrge).toBe(true);
  expect(v.depts.reduce((n, d) => n + d.pending, 0)).toBe(40);
  const html = ev(g, 'org370CardHTML()');
  expect(html).toContain('⏳ 卡得最久的待办');
  expect(html).toContain('◆ 各中心办事进度');
  expect(html).toContain('⏰ 催办运营管理中心 · ¥200');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('backdrop-filter:blur(10px)'); // 深玻璃面板
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before2);
  expect(cash(g)).toBe(500000);
});

test('卡得最久排前：提交日子读流转记录，认不出明说暂缺排后面', () => {
  const g = fresh();
  ev(g, `APPR.forEach(a => {
      if (a.dept === '运营管理中心' && a.title.indexOf('天河城店 10 月租金') >= 0) {
        a.history = [{ time: '2026年11月20日 09:00', who: a.applicant,
          action: '提交申请', opinion: '' }];
      }
      if (a.dept === '财务管理中心' && a.title.indexOf('广州 10 家新店投资') >= 0) {
        a.history = [{ time: '2026年11月28日 09:00', who: a.applicant,
          action: '提交申请', opinion: '' },
          { time: '2026年12月2日 09:00', who: 'x', action: '批准', opinion: '' }];
      }
      if (a.dept === '人力资源中心' && a.title.indexOf('招聘店长') >= 0) {
        a.history = []; a.levels.forEach(l => { l.time = ''; });
      }
    });`);
  const v = view(g);
  expect(v.stuck[0].deptName).toBe('运营管理中心');
  expect(v.stuck[0].submittedTxt).toBe('2026年11月20日');
  expect(v.stuck[0].ageDays).toBe(13);
  expect(v.stuck[1].deptName).toBe('财务管理中心');
  expect(v.stuck[1].ageDays).toBe(5); // 认最早一笔，不认后来的批准
  expect(v.pendingNoDate).toBe(1);
  expect(v.missing.join('')).toContain('提交日子暂缺');
  expect(v.depts[0].id).toBe('ops'); // 卡得最久的部门排前
  expect(v.depts[0].oldestAgeDays).toBe(13);
  const html = ev(g, 'org370CardHTML()');
  expect(html.indexOf('天河城店 10 月租金'))
    .toBeLessThan(html.indexOf('广州 10 家新店投资'));
  expect(html).toContain('卡了13天');
  expect(hasKey(g)).toBe(false);
});

test('催办真扣 ¥200 一处出口留凭证，同部门隔七天、别部门不受影响', () => {
  const g = fresh();
  const r = J(g, "org370Urge('ops')");
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(200);
  expect(r.docNo).toBe('CB-20261203-001');
  expect(r.pendingBefore).toBe(4);
  expect(r.reviewTxt).toBe('2026年12月10日');
  expect(r.msg).toContain('不另给办事效率添好处');
  expect(cash(g)).toBe(500000 - 200);
  const journal = J(g, 'GAME.state.money.journal');
  const hits = journal.filter(e => e.memo && e.memo.includes(r.docNo));
  expect(hits).toHaveLength(1); // 只经一处出口，只留一笔凭证
  expect(hits[0].amountC).toBe(-20000);
  expect(hits[0].acct).toBe('misc');
  expect(hits[0].bizRef).toEqual({ type: 'dept', id: 'ops' });
  expect(hasKey(g)).toBe(true);

  const v = view(g);
  const ops = rowOf(v, 'ops');
  expect(ops.canUrge).toBe(false);
  expect(ops.lastUrgeTxt).toBe('2026年12月3日');
  expect(ops.nextUrgeTxt).toBe('2026年12月10日');
  expect(ops.urgeWhy).toContain('2026年12月10日之后再催');
  expect(v.history[0]).toMatchObject(
    { docNo: r.docNo, pendingBefore: 4, pendingNow: 4, reviewed: false });
  expect(v.history[0].text).toContain('满一周再回看对照');

  const before = snap(g);
  const early = J(g, "org370Urge('ops')");
  expect(early.ok).toBe(false);
  expect(early.reason).toBe('urgeCooldown');
  expect(snap(g)).toEqual(before);
  // 别部门同日照样能催，单号接续
  const other = J(g, "org370Urge('人力资源中心')");
  expect(other.ok).toBe(true);
  expect(other.docNo).toBe('CB-20261203-002');
  expect(cash(g)).toBe(500000 - 400);
  // 隔满七天同部门再催
  adv(g, 7);
  expect(J(g, "org370Urge('ops')").ok).toBe(true);
  expect(cash(g)).toBe(500000 - 600);
});

test('拒绝零副作用：假部门、无待办、现金不够、现账暂缺都不动账不落键', () => {
  const g = fresh();
  ev(g, `APPR.forEach(a => {
    if (a.dept === '客户服务中心') a.status = '已批准';
  });`);
  const before = snap(g);
  expect(J(g, "org370Urge('moon')").reason).toBe('dept');
  expect(J(g, "org370Urge('__proto__')").reason).toBe('dept');
  const noPending = J(g, "org370Urge('cs')");
  expect(noPending.reason).toBe('noPending');
  expect(noPending.msg).toContain('不用催');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before);

  ev(g, 'GAME.state.money.cash = 150;');
  const before2 = snap(g);
  const poor = J(g, "org370Urge('ops')");
  expect(poor.reason).toBe('cash');
  expect(poor.msg).toContain('只有¥150');
  expect(hasKey(g)).toBe(false);
  expect(snap(g)).toEqual(before2);
  expect({}.polluted).toBeUndefined();

  const g2 = fresh(false); // 审批现账还没摆上桌
  const before3 = snap(g2);
  expect(J(g2, "org370Urge('ops')").reason).toBe('missing');
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2)).toEqual(before3);
});

test('回看对照：催后一周待办变化照实摆，近一个月记录一屏对照', () => {
  const g = fresh();
  J(g, "org370Urge('ops')"); // 催时待办 4 件
  adv(g, 3);
  J(g, "org370Urge('hr')");
  // 一周里运营有两件批完了
  ev(g, `var n = 0; APPR.forEach(a => {
    if (a.dept === '运营管理中心' && a.status === '待审批' && n < 2) {
      a.status = '已批准'; n++;
    } });`);
  adv(g, 4); // 催运营满一周
  const v = view(g);
  const opsEntry = v.history.find(e => e.deptId === 'ops');
  expect(opsEntry.reviewed).toBe(true);
  expect(opsEntry.pendingBefore).toBe(4);
  expect(opsEntry.pendingNow).toBe(2);
  expect(opsEntry.diff).toBe(-2);
  expect(opsEntry.text).toContain('一周后回看眼下2件，少了2件');
  expect(opsEntry.text).toContain('办事快慢仍看部门自己的人手与安排');
  expect(v.review.recentCount).toBe(2);
  expect(v.review.recentCostYuan).toBe(400);
  expect(v.review.text).toContain('近一个月催过2回，一共花了¥400');
  expect(ev(g, 'org370CardHTML()')).toContain('☰ 回看近一个月催办');
  // 过了四十天，近一个月里没有催办记录
  adv(g, 40);
  const v2 = view(g);
  expect(v2.review.recentCount).toBe(0);
  expect(v2.review.text).toContain('近一个月还没催过');
  expect(v2.history).toHaveLength(2); // 旧记录还在，只是落出近一个月
});

test('Restore 清洗：假记录挤不掉真记录，假日子堵不了真催办，旧档清残留', () => {
  const g = fresh();
  const r = J(g, "org370Urge('ops')");
  const saved = J(g, 'GAME.state.cross.org370');
  const dirty = JSON.parse(JSON.stringify(saved));
  // 一批假记录排在真记录前面：金额不对、单号日子对不上、
  // 日子在往后、部门认不出、重复单号
  const fakes = [];
  for (let i = 0; i < 80; i++) {
    fakes.push({ kind: 'urge', deptId: 'ops', amountYuan: 999,
      day: 214, docNo: 'CB-20261203-' + String(900 + i), pendingBefore: 99 });
    fakes.push({ kind: 'urge', deptId: 'ops', amountYuan: 200,
      day: 214, docNo: 'CB-20260101-' + String(800 + i), pendingBefore: 99 });
    fakes.push({ kind: 'urge', deptId: 'ops', amountYuan: 200,
      day: 999999, docNo: 'CB-20261203-' + String(700 + i), pendingBefore: 99 });
    fakes.push({ kind: 'urge', deptId: 'moon', amountYuan: 200,
      day: 214, docNo: 'CB-20261203-' + String(600 + i), pendingBefore: 99 });
  }
  dirty.entries = fakes.concat(dirty.entries, dirty.entries);
  dirty.depts = { ops: { deptId: 'ops', lastUrgeDay: 214, urgeCount: 999 },
    hr: { deptId: 'hr', lastUrgeDay: 214, urgeCount: 999 } };
  dirty.seq = 999999;
  dirty.extra = { hack: 1 };
  ev(g, `org370Restore(${JSON.stringify(dirty)})`);
  const st = J(g, 'GAME.state.cross.org370');
  expect(st.entries).toHaveLength(1); // 真记录留下了，假的全清走
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.seq).toBe(1);
  expect(st.depts.hr).toBeUndefined(); // 单独塞的假日子不算数
  expect(st.depts.ops.urgeCount).toBe(1);
  expect(st.extra).toBeUndefined();
  expect({}.polluted).toBeUndefined();
  // 人力没被假日子堵住，照样能催；单号接真记录往下走
  const hr = J(g, "org370Urge('hr')");
  expect(hr.ok).toBe(true);
  expect(hr.docNo).toBe('CB-20261203-002');
  // 旧档传 undefined 清残留
  ev(g, 'org370Restore(undefined)');
  expect(hasKey(g)).toBe(false);
  expect(view(g).history).toEqual([]);
  expect(view(g).review.recentCount).toBe(0);
});

test('文案只写游戏世界的事：卡片与答复无实现说法，按钮带字带形够大', () => {
  const g = fresh();
  const msgs = [ev(g, 'org370CardHTML()')];
  msgs.push(J(g, "org370Urge('ops')").msg);
  msgs.push(J(g, "org370Urge('ops')").msg);
  msgs.push(J(g, "org370Urge('moon')").msg);
  msgs.push(ev(g, 'org370CardHTML()'));
  adv(g, 8);
  msgs.push(JSON.stringify(view(g)));
  const banned = ['引擎', '模型', '状态机', 'LLM', '工作台', '系数', '公式',
    '阈值', '门槛', '模块', '系统', '功能清单', '台账',
    '第' + '天', '冷却', '架构', '口径'];
  for (const m of msgs) {
    for (const w of banned) expect(m).not.toContain(w);
  }
  const html = ev(g, 'org370CardHTML()');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('⏰ 催办');
  expect(html).toContain('☰ 回看近一个月催办');
});

test('按钮绑定与挂载：Bind 催办办得成，Mount 摆得上且只看不动账', () => {
  const g = fresh();
  ev(g, `var __handlers = [];
    var __root = { querySelectorAll: function () {
      return [{ getAttribute: function () { return 'ops'; },
        addEventListener: function (evName, fn) { __handlers.push(fn); } }];
    } };
    var __redraws = 0;
    org370Bind(__root, function () { __redraws++; });`);
  ev(g, '__handlers[0]();');
  expect(ev(g, '__redraws')).toBe(1);
  expect(cash(g)).toBe(500000 - 200);
  expect(view(g).history[0].deptId).toBe('ops');
  // 统一动作入口
  expect(J(g, "org370Act('urge', 'hr')").ok).toBe(true);
  expect(J(g, "org370Act('moon')").ok).toBe(false);

  const g2 = fresh();
  const before = snap(g2);
  ev(g2, `var __kids = [];
    var __box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var __origCreate = document.createElement;
    document.createElement = function () {
      return { className: '', style: {}, innerHTML: '',
        querySelector: function () { return __box; } };
    };
    var __el = { appendChild: function (c) { __kids.push(c); } };
    var __mounted = org370Mount(__el, function () {});
    document.createElement = __origCreate;`);
  expect(ev(g2, '__mounted')).toBe(true);
  expect(ev(g2, '__kids.length')).toBe(1);
  expect(ev(g2, '__kids[0].className')).toBe('miniCard glass');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('部门办事进度');
  expect(ev(g2, '__kids[0].innerHTML')).toContain('org370Box');
  expect(ev(g2, '__box.innerHTML')).toContain('org370-card');
  expect(hasKey(g2)).toBe(false);
  expect(snap(g2)).toEqual(before);
});
