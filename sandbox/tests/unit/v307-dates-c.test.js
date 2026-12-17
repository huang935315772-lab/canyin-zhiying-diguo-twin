/* v3.07 C 组裸天数专项清理：bank/brands/capital/competition/crisis/
 * customer/dish 八个文件指具体日子的上屏字符串一律写年月日
 * （第 1 天 = 2026-05-04，store.js fmtDate 为唯一口径），纯时长
 * （还剩 X 天、连打 X 天、隔 X 天）与序数（第 X 名/轮/期/家店）
 * 保留。只改文案，不改数值口径与存档格式。加载方式照 v287。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const FILES = ['bank/bank.js', 'brands/brands.js', 'capital/capital.js',
  'competition/rivals.js', 'crisis/crisis.js', 'customer/customers.js',
  'dish/dishes.js', 'dish/dish-ui.js'];
const HELPERS = ['_bankDateTxt', 'brandDateText', 'capDateTxt', '_rivalDateTxt',
  'crisisFmtDate', '_custDateTxt', '_dishDateTxt', '_duiDateTxt'];
const BARE_DAY = /第 \d+ 天|第\d+天/;
function fullGame() {
  const g = createGameWithNewMods(); // 含 bank/competition/customer/dish/capital
  for (const f of ['brands/brands.js', 'crisis/crisis.js']) {
    runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
  }
  return g;
}
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('八个文件日期小助手都与 fmtDate 同口径', () => {
  const g = fullGame();
  for (const h of HELPERS) {
    expect(ev(g, `typeof ${h}`), h).toBe('function');
    for (const d of [1, 214, 221, 400]) {
      expect(ev(g, `${h}(${d})`), `${h}(${d})`).toBe(ev(g, `fmtDate(${d})`));
    }
  }
  expect(ev(g, 'fmtDate(214)')).toBe('2026年12月3日');
  expect(ev(g, 'fmtDate(1)')).toBe('2026年5月4日');
});

test('fmtDate 不在场时助手按开局日子现算，仍写年月日不裸报天数', () => {
  const g = fullGame();
  ev(g, 'fmtDate = undefined;');
  for (const h of HELPERS) {
    expect(ev(g, `${h}(214)`), h).toBe('2026年12月3日');
    expect(ev(g, `${h}(1)`), h).toBe('2026年5月4日');
    expect(ev(g, `${h}(243)`), h).toBe('2027年1月1日');
  }
});

test('源码扫描：八个文件「第 X 天」拼接归零（棘轮同口径）', () => {
  const offenders = [];
  for (const f of FILES) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    const hits = (src.match(/第 ' \+[\s\S]{0,120}?\+ ' 天/g) || [])
      .concat(src.match(/第'\s*\+[\s\S]{0,60}?\+\s*'天/g) || []);
    for (const h of hits) offenders.push(f + ': ' + h.replace(/\s+/g, ' '));
  }
  expect(offenders).toEqual([]);
  /* 轮动小深化：日期列/消息行不再用 M/D 短写或裸数字兜底，
   * 一律年月日（K 线横轴刻度除外，轴上短写才看得清）。 */
  const cap = fs.readFileSync(path.join(SB, 'capital/capital.js'), 'utf8');
  const bank = fs.readFileSync(path.join(SB, 'bank/bank.js'), 'utf8');
  for (const bad of ['fmtDate(b.d) : b.d', 'fmtDateShort(e.day) : e.day',
    'fmtDateShort(n.day) : n.day']) expect(cap).not.toContain(bad);
  expect(bank).not.toContain('fmtDate(res.deposit.maturityDay) : res.deposit.maturityDay');
});

test('代表性出口真跑：投诉跟进约期与菜品打折确认写年月日', () => {
  const g = fullGame();
  ev(g, `custState();
    GAME.state.customers.complaints = [{ id: 'C9', day: 214, storeId: 1, seg: 'office', kind: '卫生投诉', handled: false, handledDay: 0, escalated: false, ref: '' }];
    custState();`);
  const html = ev(g, 'custComplaintsHTML()');
  expect(html).toContain('约好 2026年12月5日 前跟进');
  expect(html).not.toMatch(BARE_DAY);
  const pre = J(g, `dishStoreOpPreview(1, 'dish5', 'promo')`);
  expect(pre.ok).toBe(true);
  expect(pre.confirmText).toMatch(/连打 \d+ 天（到 2026年12月\d+日）/);
  expect(pre.confirmText).not.toMatch(BARE_DAY);
});

test('纯时长与序数保留：还剩天数、城里正热名次照旧', () => {
  const rivals = fs.readFileSync(path.join(SB, 'competition/rivals.js'), 'utf8');
  expect(rivals).toContain("badge: '还剩 ' + x.daysLeft + ' 天，城里正热第 ' + x.rank + ' 名'");
  const g = fullGame();
  const html = ev(g, 'rivalCityHTML()');
  expect(html).not.toMatch(BARE_DAY);
});
