/* v4.47 合理性清假数：部门工作台「招聘配置」推进
 * 面试钮原先不管今天星期几、这个岗位有没有候选人，
 * 点下去一律回「已安排 … 候选人面试，本周三
 * 14:00」——时间是写死的，也没真排上（候选人账
 * BIZ.cand 一笔不动，fix446 清在招岗位表时明说这
 * 句不在那回范围）。改走 fix447HireMsgLive：照候选
 * 人账里本部门这个岗位走到哪一步回话，面试时间没
 * 账记着就明说还没排定，不编星期与钟点；还没候选
 * 人就直说排不了。fix447.js 独立一块，集成组在
 * wb.js wbHire 推进面试点击处理里调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix447.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix447.js' }); return g; }
const msgOf = (g, pos = '区域经理') => ev(g,
  `fix447HireMsgLive({ id: 'ops', name: '运营管理中心' }, ['${pos}', 1, '暂缺', '还没候选人'])`);
const CAND = `BIZ.cand = {
  '投递': [['候选甲', '待筛选', 'ops', '区域经理'],
           ['候选乙', '待筛选', 'ops', '区域经理'],
           ['候选丙', '待筛选', 'fin', '区域经理'],
           ['候选丁 · 服务员', '2 年经验']],
  '面试': [['候选戊', '待面试', 'ops', '培训讲师']],
  '录用': [['候选己', '待发 offer', 'ops', '运营督导']],
  '入职': [['候选庚', '待报到', 'ops', '运营督导']]
};`;

test('照候选人账回话：刚投递还没进面试，不编周三时间', () => {
  const g = load(createGame());
  ev(g, CAND);
  const m = msgOf(g);
  expect(m).toContain('区域经理有 2 人刚投递');
  expect(m).toContain('还没进面试');
  expect(m).toContain('面试时间还没排定');
  expect(m).not.toContain('本周三');
  expect(m).not.toContain('14:00');
  expect(m).not.toContain('已安排');
});

test('已在面试这一步：照账说几人，时间仍明说还没排定', () => {
  const g = load(createGame());
  ev(g, CAND);
  const m = msgOf(g, '培训讲师');
  expect(m).toContain('培训讲师已有 1 人在面试这一步');
  expect(m).toContain('面试时间还没排定');
  expect(m).not.toContain('本周三');
});

test('已走到录用/入职：不用再排面试，照账说清', () => {
  const g = load(createGame());
  ev(g, CAND);
  const m = msgOf(g, '运营督导');
  expect(m).toContain('录用 1 人');
  expect(m).toContain('入职 1 人');
  expect(m).toContain('不用再排面试');
  expect(m).not.toContain('本周三');
});

test('还没候选人直说排不了；别的部门同名岗位不算进来', () => {
  const g = load(createGame());
  ev(g, CAND);
  expect(msgOf(g, '店长教练')).toContain('店长教练还没候选人，排不了面试');
  const g2 = load(createGame()); /* harness 候选人账四档都是空的 */
  expect(msgOf(g2)).toContain('区域经理还没候选人，排不了面试');
});

test('候选人账不在场或形状不对：走到哪一步暂缺，不编时间', () => {
  const g = load(createGame());
  ev(g, 'BIZ = {};');
  expect(msgOf(g)).toContain('暂缺');
  expect(msgOf(g)).not.toContain('本周三');
  const g2 = load(createGame());
  ev(g2, 'BIZ = undefined;');
  expect(msgOf(g2)).toContain('暂缺');
  const g3 = load(createGame());
  ev(g3, "BIZ.cand = { '投递': '坏账' };");
  expect(msgOf(g3)).toContain('暂缺');
});

test('只回话不动账；坏输入不编安排', () => {
  const g = load(createGame());
  ev(g, CAND);
  msgOf(g); msgOf(g, '培训讲师');
  expect(ev(g, "BIZ.cand['投递'].length")).toBe(4);
  expect(ev(g, "BIZ.cand['面试'].length")).toBe(1);
  expect(ev(g, 'fix447HireMsgLive(null, null)')).toContain('暂缺');
  expect(ev(g, "fix447HireMsgLive({ id: 'ops' }, '坏行')")).toContain('暂缺');
  expect(ev(g, "fix447HireMsgLive({ name: '运营管理中心' }, ['区域经理'])"))
    .toContain('暂缺');
  expect(SRC).not.toMatch(/引擎|状态机|模型口径|工作台皮肤|LLM|GOAP/);
});
