/* v2.21 任务催办做实：涨幅随负责部门效率、2 天冷却、次数与回话记在任务上、
 * 逾期回音带歉意与新承诺日期、催满 100 走完成、催到第 3 次责任人受损、
 * 两处入口（cross 任务督办 / hq CEO 办公室）共用 urgeTask。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/* 效率钉死为部门 eff 字段，便于断言公式；gDay 固定 214（harness） */
function newGame() {
  const g = createGame();
  ev(g, 'deptEffLive = d => d.eff;');
  ev(g, 'seedCross();');
  return g;
}
function setTask(g, i, patch) {
  ev(g, 'Object.assign(XTASK[' + i + '], ' + JSON.stringify(patch) + ');');
}

test('催办涨幅与负责部门效率挂钩：eff 98 涨 14，eff 50 涨 7，不是写死', () => {
  const g = newGame();
  ev(g, "DEPTS.find(d => d.name === '运营管理中心').eff = 98;");
  ev(g, "DEPTS.find(d => d.name === '财务管理中心').eff = 50;");
  setTask(g, 0, { pr: 10, urgeN: 0, urgeDay: null }); // 运营管理中心
  setTask(g, 3, { pr: 10, urgeN: 0, urgeDay: null }); // 财务管理中心
  const hi = ev(g, 'urgeTask(XTASK[0])');
  const lo = ev(g, 'urgeTask(XTASK[3])');
  expect(hi.ok).toBe(true); expect(hi.gain).toBe(14); expect(hi.pr).toBe(24);
  expect(lo.ok).toBe(true); expect(lo.gain).toBe(7); expect(lo.pr).toBe(17);
  expect(ev(g, 'XTASK[0].pr')).toBe(24);
});

test('冷却：催后 2 天内不能连催，到期可再催；次数与上次催办日记在任务上', () => {
  const g = newGame();
  setTask(g, 0, { pr: 10, urgeN: 0, urgeDay: null });
  expect(ev(g, 'urgeTask(XTASK[0]).ok')).toBe(true);
  expect(ev(g, 'XTASK[0].urgeN')).toBe(1);
  expect(ev(g, 'XTASK[0].urgeDay')).toBe(214);
  const again = ev(g, 'urgeTask(XTASK[0])');
  expect(again.ok).toBe(false); expect(again.reason).toBe('cooldown'); expect(again.wait).toBe(2);
  ev(g, 'gDay = 215;');
  expect(ev(g, 'taskUrgeWait(XTASK[0])')).toBe(1);
  expect(ev(g, 'urgeTask(XTASK[0]).ok')).toBe(false);
  ev(g, 'gDay = 216;');
  expect(ev(g, 'taskUrgeWait(XTASK[0])')).toBe(0);
  expect(ev(g, 'urgeTask(XTASK[0]).ok')).toBe(true);
  expect(ev(g, 'XTASK[0].urgeN')).toBe(2);
});

test('逾期回音：带歉意、逾期天数与新承诺日期，并进 feed', () => {
  const g = newGame();
  // XTASK[1] 供应商价格异常调查：due = gDay-1，pr 40，owner 王磊
  setTask(g, 1, { pr: 40, urgeN: 0, urgeDay: null });
  const r = ev(g, 'urgeTask(XTASK[1])');
  expect(r.ok).toBe(true);
  expect(r.reply).toContain('王磊回话');
  expect(r.reply).toContain('对不住');
  expect(r.reply).toContain('拖了 1 天');
  expect(r.reply).toContain('前一定交');
  expect(ev(g, 'XTASK[1].urgeReply')).toBe(r.reply);
  expect(ev(g, 'LIFE.feed[0].text')).toContain('供应商价格异常调查');
  expect(ev(g, 'LIFE.feed[0].actor')).toBe('王磊');
});

test('正常任务回音按进度分档：刚起步说排人手，临收尾说交到手上', () => {
  const g = newGame();
  setTask(g, 3, { pr: 20, urgeN: 0, urgeDay: null }); // 财务，due gDay+3
  expect(ev(g, 'urgeTask(XTASK[3]).reply')).toContain('刚把人手排开');
  setTask(g, 2, { pr: 80, urgeN: 0, urgeDay: null }); // 品牌，due gDay+1
  expect(ev(g, 'urgeTask(XTASK[2]).reply')).toContain('就差收尾了');
});

test('催满 100 正常完成：封顶不超、回话交完、再催被拦', () => {
  const g = newGame();
  setTask(g, 5, { pr: 95, urgeN: 0, urgeDay: null }); // 信息技术中心，eff 较高
  const r = ev(g, 'urgeTask(XTASK[5])');
  expect(r.ok).toBe(true); expect(r.pr).toBe(100); expect(r.done).toBe(true);
  expect(r.gain).toBe(5);
  expect(r.reply).toContain('交完了');
  const again = ev(g, 'urgeTask(XTASK[5])');
  expect(again.ok).toBe(false); expect(again.reason).toBe('done');
});

test('催到第 3 次有代价：责任人压力 +6、满意度 −3，回话带提醒', () => {
  const g = newGame();
  ev(g, "EMP = [{ id: 1, name: '王磊', dept: 'scm', level: '副总监', stress: 40, satisfaction: 70 }];");
  setTask(g, 1, { pr: 10, urgeN: 2, urgeDay: 210 });
  const r = ev(g, 'urgeTask(XTASK[1])');
  expect(r.ok).toBe(true); expect(r.urges).toBe(3); expect(r.cost).toBe(true);
  expect(ev(g, 'EMP[0].stress')).toBe(46);
  expect(ev(g, 'EMP[0].satisfaction')).toBe(67);
  expect(r.reply).toContain('吃不消');
});

test('两处入口同机制：cross 与 hq 都调 urgeTask，hq 不再写死 +25', () => {
  const cross = fs.readFileSync(path.join(SB, 'cross.js'), 'utf8');
  const hq = fs.readFileSync(path.join(SB, 'hq.js'), 'utf8');
  expect(cross).toContain('urgeTask(XTASK[+b.dataset.ur])');
  expect(hq).toContain("typeof urgeTask === 'function'");
  expect(hq).toContain('urgeTask(tk)');
  expect(hq).not.toContain('(tk.pr || 0) + 25');
  expect(cross).toContain('已催 · ');
  expect(hq).toContain('已催 · ');
  expect(cross).toContain('催过 ');
  expect(hq).toContain('催过 ');
});
