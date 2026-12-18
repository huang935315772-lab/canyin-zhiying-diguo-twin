/* v4.48 合理性清假数：部门工作台「会议管理」发起
 * 新会议钮原先不管会议账上有没有这场会、参会的是谁，
 * 点下去一律回「✔ 会议已创建：部门专项讨论会 ·
 * 明天 15:00，邀请已发给全体成员」——会没真建、
 * 时间是写死的、邀请也没发（会议账 XMEET 一笔不动，
 * fix440 清会议管理三行时没碰这句）。改走
 * fix448MeetingMsgLive：照会议账现算本部门待召开/
 * 已归档几场，明说新会还没建、要到企业会议管理
 * 中心填会名时间参会部门才真发起，不编明天钟点、
 * 不假称邀请已发；会议账不在场明说暂缺。fix448.js
 * 独立一块，集成组在 wb.js wbMeetings 发起新会议
 * 点击处理里调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix448.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix448.js' }); return g; }
const msgOf = (g, d = "{ id: 'ops', name: '运营管理中心' }") =>
  ev(g, `fix448MeetingMsgLive(${d})`);
const MEET = `XMEET = [
  { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务 + 人力',
    host: '王建国', st: '已归档', res: 2 },
  { name: '食品安全专项会', when: '待定', depts: '质量安全 + 运营',
    host: '孙丽', st: '待召开', res: 0 },
  { name: '预算评审会', when: '待定', depts: '财务 + CEO 办公室',
    host: '刘芳', st: '待召开', res: 0 },
  { name: '跨部门协调会', when: '待定', depts: '运营 + 供应链 + 客服',
    host: '王建国', st: '待召开', res: 0 }
];`;

test('照会议账回话：本部门待召开与已归档现数，不编明天钟点', () => {
  const g = load(createGame());
  ev(g, MEET);
  const m = msgOf(g);
  expect(m).toContain('待召开 2 场');
  expect(m).toContain('已归档 1 场');
  expect(m).toContain('新会还没建');
  expect(m).toContain('企业会议管理中心');
  expect(m).not.toContain('明天');
  expect(m).not.toContain('15:00');
  expect(m).not.toContain('邀请已发');
  expect(m).not.toContain('会议已创建');
});

test('别的部门的会不算进来；本部门一场没有直说', () => {
  const g = load(createGame());
  ev(g, MEET);
  const m = msgOf(g, "{ id: 'fin', name: '财务管理中心' }");
  expect(m).toContain('待召开 1 场');
  expect(m).toContain('已归档 1 场');
  const m2 = msgOf(g, "{ id: 'law', name: '法务合规中心' }");
  expect(m2).toContain('眼下没有本部门参加的会');
  expect(m2).toContain('新会还没建');
  expect(m2).not.toContain('明天');
});

test('会议账不在场或形状不对：暂缺，不假称已创建', () => {
  const g = load(createGame());
  ev(g, 'XMEET = undefined;');
  expect(msgOf(g)).toContain('暂缺');
  expect(msgOf(g)).not.toContain('会议已创建');
  const g2 = load(createGame());
  ev(g2, "XMEET = '坏账';");
  expect(msgOf(g2)).toContain('暂缺');
});

test('只回话不动账；坏输入不编安排', () => {
  const g = load(createGame());
  ev(g, MEET);
  msgOf(g); msgOf(g, "{ id: 'fin', name: '财务管理中心' }");
  expect(ev(g, 'XMEET.length')).toBe(4);
  expect(ev(g, "XMEET.filter(m => m.st === '待召开').length")).toBe(3);
  expect(ev(g, 'fix448MeetingMsgLive(null)')).toContain('暂缺');
  expect(ev(g, "fix448MeetingMsgLive({ name: '运营管理中心' })"))
    .toContain('暂缺');
  expect(SRC).not.toMatch(/引擎|状态机|模型口径|工作台皮肤|LLM|GOAP/);
});
