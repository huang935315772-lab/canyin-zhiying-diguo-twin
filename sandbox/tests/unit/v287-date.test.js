/* v2.87 子目录模块裸天数改日期收尾：acquire/ employee/ finance/
 * founder/ franchise/ history/ kitchen/ marketing/ member/ platform/
 * replay/ storeops/ world/ 里指具体日子的上屏字符串一律写年月日
 * （第 1 天 = 2026-05-04，store.js fmtDate 为唯一口径），纯时长
 * （还剩 X 天、冷却、刚到岗第几天、施工第几天）保留不改。
 * 只改显示，不改逻辑数值与存档。加载方式照 v286/v268。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const BARE_DAY = /第 \d+ 天/;
const SUBDIRS = ['acquire', 'employee', 'finance', 'founder', 'franchise',
  'history', 'kitchen', 'marketing', 'member', 'platform', 'replay',
  'storeops', 'world'];
const MODULES = ['acquire/acquire.js', 'employee/emp3.js', 'employee/emp3-ui.js',
  'founder/founder.js', 'founder/founder2.js', 'founder/founder-ui.js',
  'franchise/franchise.js', 'history/history.js', 'kitchen/kitchen.js',
  'marketing/abtest.js', 'member/member.js', 'platform/platforms.js',
  'replay/replay-ui.js', 'storeops/storeops.js', 'storeops/property.js',
  'world/events.js'];
function fullGame() {
  const g = createGameWithNewMods(); // 含 finance 十文件
  for (const f of MODULES) load(g, f);
  return g;
}

test('各子目录日期小助手都与 fmtDate 同口径', () => {
  const g = fullGame();
  const helpers = ['acqFmtDate', '_emp3DateTxt', '_e3uDateTxt', '_valDateTxt',
    '_fdr2DateTxt', '_fdrUiDate', 'frFmtDate', 'histDate', 'kitchenFmtDate',
    'abFmtDate', 'membFmtDate', 'platFmtDate', '_soDate', '_propDate', '_wevDate'];
  for (const h of helpers) {
    expect(ev(g, `typeof ${h}`), h).toBe('function');
    for (const d of [1, 214, 221, 400]) {
      expect(ev(g, `${h}(${d})`), `${h}(${d})`).toBe(ev(g, `fmtDate(${d})`));
    }
  }
  expect(ev(g, 'fmtDate(214)')).toBe('2026年12月3日');
});

test('日期函数不在场时助手按开局日子现算，仍写年月日不裸报天数', () => {
  const g = fullGame();
  ev(g, 'fmtDate = undefined;');
  for (const h of ['acqFmtDate', '_emp3DateTxt', '_e3uDateTxt', '_valDateTxt',
    '_fdr2DateTxt', '_fdrUiDate', 'frFmtDate', 'histDate', 'kitchenFmtDate',
    'abFmtDate', 'membFmtDate', 'platFmtDate', '_soDate', '_propDate', '_wevDate']) {
    expect(ev(g, `${h}(214)`), h).toBe('2026年12月3日');
    expect(ev(g, `${h}(1)`), h).toBe('2026年5月4日');
  }
});

test('源码扫描：子目录不再有指具体日子的「第 X 天」拼接与「天那天」', () => {
  const offenders = [];
  for (const d of SUBDIRS) {
    for (const f of fs.readdirSync(path.join(SB, d)).filter(x => x.endsWith('.js'))) {
      const src = fs.readFileSync(path.join(SB, d, f), 'utf8');
      if (src.includes('天那天')) offenders.push(d + '/' + f + ': 天那天');
      const hits = src.match(/第 ' \+[\s\S]{0,120}?\+ ' 天/g) || [];
      for (const h of hits) {
        // 保留项：期数（第 X 期…X 天）、刚到岗第几天、施工进度第几天，
        // 都是相对时长/序数，不是具体日期。
        if (/期|age|daysDone|buildDaysDone/.test(h)) continue;
        offenders.push(d + '/' + f + ': ' + h.replace(/\s+/g, ' '));
      }
    }
  }
  expect(offenders).toEqual([]);
});

test('代表性出口真跑：大事留档与导出写年月日', () => {
  const g = fullGame();
  ev(g, 'GAME.state.money.cash = 1000000;');
  expect(J(g, 'fdr2SetMajorConfirmReignRecord(true)').ok).toBe(true);
  const rec = J(g, 'fdr2RecordMajorConfirm("acquire", 9000000, "买下客村小馆。")');
  expect(rec.note).toContain('记下了：2026年12月3日 亲政时办了');
  expect(rec.note).not.toMatch(BARE_DAY);
  const csv = J(g, 'fdr2MajorConfirmExport("csv")');
  const lines = csv.content.split('\n');
  expect(lines[0]).toBe('日期,类别,金额（元）,当时情形,说明');
  expect(lines[1].startsWith('2026年12月3日,收购,9000000,亲政时办的,')).toBe(true);
  const txt = J(g, 'fdr2MajorConfirmExport("text")');
  expect(txt.content).toContain('2026年12月3日 · 收购');
  expect(txt.content).not.toMatch(BARE_DAY);
});

test('代表性出口真跑：校准会纪要与冷却提示写年月日', () => {
  const g = fullGame();
  ev(g, 'GAME.state.money.cash = 5000000; seedTalent();');
  const cal = J(g, 'GAME.mut.hrV249.holdCalibration({ forced: true, bonusPoolYuan: 100000 })');
  expect(cal.ok).toBe(true);
  expect(cal.calibration.minutes.startsWith('2026年12月3日 绩效校准会：')).toBe(true);
  const again = J(g, 'GAME.mut.hrV249.holdCalibration({})');
  expect(again.ok).toBe(false);
  expect(again.reason).toContain('上一场校准会是 2026年12月3日 开的');
  expect(again.reason).toContain('至少隔 75 天');
  expect(again.reason).toContain(ev(g, 'fmtDate(289)') + ' 再开');
  expect(again.reason).not.toMatch(BARE_DAY);
});

test('代表性出口真跑：理财到期日与回看日期写年月日', () => {
  const g = fullGame();
  ev(g, 'GAME.state.money.cash = 1000000;');
  const buy = J(g, 'finWealthBuy(10000, 90)');
  expect(buy.ok).toBe(true);
  const html = ev(g, 'finBudgetHTML()');
  expect(html).toContain('到期日 ' + ev(g, 'fmtDate(304)'));
  expect(html).not.toMatch(BARE_DAY);
  expect(ev(g, '_replayUIDateLabel(214)')).toBe('2026年12月3日 周四');
  expect(ev(g, '_replayUIDateLabel(1)')).toBe('2026年5月4日 周一');
});

test('纯时长保留：刚到岗/施工进度/试错第几天照旧写天数', () => {
  const empUi = fs.readFileSync(path.join(SB, 'employee/emp3-ui.js'), 'utf8');
  expect(empUi).toContain("' · 刚到岗第 ' + (age + 1) + ' 天，还在上手'");
  const kitchen = fs.readFileSync(path.join(SB, 'kitchen/kitchen.js'), 'utf8');
  expect(kitchen).toContain("'施工中，第 ' + active.daysDone + ' / ' + active.days + ' 天'");
  const ab = fs.readFileSync(path.join(SB, 'marketing/abtest.js'), 'utf8');
  expect(ab).toContain("正在试 · 第' + dayNo + '天，还剩' + left + '天");
});
