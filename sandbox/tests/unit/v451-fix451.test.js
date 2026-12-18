/* v4.51 合理性清假数：部门设置页「部门设置」卡三
 * 行原先照 wb.js wbSettings 写死（通知偏好/数据权
 * 限/界面配色，十四个部门一个样），没有哪本设置账
 * 撑着。改走 fix451：认得出是写死话的值格明说暂
 * 缺，值变了（真设置接上）原样放过。fix451.js 独
 * 立一块，集成组在 wb.js wbSettings 调用。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'fix451.js'), 'utf8');
function load(g) { runInContext(SRC, g, { filename: 'fix451.js' }); return g; }
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

test('部门设置三行写死话明说暂缺，行名照摆', () => {
  const g = load(createGame());
  const out = J(g, `fix451SettingsLive({ id: 'ops' }, [
    ['通知偏好', '审批 / 预警提醒'],
    ['数据权限', '本部门全量 · 跨部门只读'],
    ['界面配色', '深色（默认）'] ])`);
  expect(out).toEqual([
    ['通知偏好', '暂缺'],
    ['数据权限', '暂缺'],
    ['界面配色', '暂缺']]);
  /* 哪个部门都一样清，不挑部门 */
  const out2 = J(g, `fix451SettingsLive({ id: 'ceo' },
    [['界面配色', '深色（默认）']])`);
  expect(out2[0][1]).toBe('暂缺');
});

test('值不再是写死话原样放过；别的行不动；原行不改', () => {
  const g = load(createGame());
  const out = J(g, `fix451SettingsLive({ id: 'fin' }, [
    ['通知偏好', '只提醒审批'],
    ['数据权限', '本部门只读'],
    ['界面配色', '浅色'],
    ['别的设置', '审批 / 预警提醒'] ])`);
  expect(out.map(r => r[1])).toEqual(
    ['只提醒审批', '本部门只读', '浅色', '审批 / 预警提醒']);
  ev(g, `var _rows451 = [['通知偏好', '审批 / 预警提醒']];
    fix451SettingsLive({ id: 'ops' }, _rows451);`);
  expect(ev(g, '_rows451[0][1]')).toBe('审批 / 预警提醒');
});

test('形状不对原样返回', () => {
  const g = load(createGame());
  expect(ev(g, 'fix451SettingsLive(null, null)')).toBeNull();
  expect(J(g, `fix451SettingsLive({ id: 'ops' }, 'x')`)).toBe('x');
  expect(J(g, `fix451SettingsLive({}, [['通知偏好', '审批 / 预警提醒']])`))
    .toEqual([['通知偏好', '审批 / 预警提醒']]);
  const out = J(g, `fix451SettingsLive({ id: 'ops' },
    ['不是行', ['通知偏好', '审批 / 预警提醒', '备注']])`);
  expect(out[0]).toBe('不是行');
  expect(out[1]).toEqual(['通知偏好', '暂缺', '备注']);
});
