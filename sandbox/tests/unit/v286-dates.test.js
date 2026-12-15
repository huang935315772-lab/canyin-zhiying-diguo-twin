/* v2.86 全仓旧屏裸天数改日期：具体日期/到期日/发生日一律写年月日
 * （第 1 天 = 2026-05-04，store.js fmtDate 为唯一口径），纯时长
 * （还剩 X 天、冷却、调研第几天、过渡第几天）保留不改。
 * 加载方式照 v285：createGame + vm 直载顶层模块。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const BARE_DAY = /第 \d+ 天/;

const MODULES = ['databoard.js', 'delivery-center.js', 'governance.js',
  'groupfin.js', 'overseas.js', 'pace.js', 'region.js', 'riskmgmt.js',
  'save-cloud.js', 'scfinance.js', 'summit.js', 'taxfile.js', 'capops.js',
  'immersion.js', 'immersion-ui.js', 'citystats.js'];
function fullGame() {
  const g = createGame(); // harness 已载 store/hq/wb/talent/expand/appr/cross/proj/life
  for (const f of MODULES) load(g, f);
  return g;
}

test('锚点：第 1 天 = 2026年5月4日，第 214 天 = 2026年12月3日', () => {
  const g = createGame();
  expect(ev(g, 'fmtDate(1)')).toBe('2026年5月4日');
  expect(ev(g, 'fmtDate(214)')).toBe('2026年12月3日');
  expect(ev(g, 'fmtDateShort(214)')).toBe('12/3');
});

test('各旧屏日期小助手都与 fmtDate 同口径', () => {
  const g = fullGame();
  const helpers = ['_qaDateTxt', '_dbDateTxt', '_lawDate', '_coDateTxt',
    '_dlvDateTxt', '_gvDateTxt', '_gfDateTxt', '_ovDateTxt', '_paceDateTxt',
    '_regionDateTxt', '_riskDateTxt', '_cloudDateTxt', '_scfDateTxt',
    '_smDateText', '_tfDateText', '_immDateTxt', 'immUIDateTxt'];
  for (const h of helpers) {
    expect(ev(g, `typeof ${h}`), h).toBe('function');
    for (const d of [1, 214, 221, 400]) {
      expect(ev(g, `${h}(${d})`), `${h}(${d})`).toBe(ev(g, `fmtDate(${d})`));
    }
  }
  expect(ev(g, '_cityDateShortTxt(214)')).toBe('12/3');
});

test('日期函数不在场时助手按开局日子现算，仍写年月日不裸报天数', () => {
  const g = fullGame();
  ev(g, 'fmtDate = undefined;');
  for (const h of ['_ovDateTxt', '_riskDateTxt', '_gvDateTxt', '_qaDateTxt',
    '_dbDateTxt', '_lawDate', '_cloudDateTxt', '_scfDateTxt', '_tfDateText']) {
    expect(ev(g, `${h}(214)`), h).toBe('2026年12月3日');
    expect(ev(g, `${h}(1)`), h).toBe('2026年5月4日');
  }
});

test('源码扫描：顶层模块只剩相对时长还写「第 X 天」拼接', () => {
  const offenders = [];
  for (const f of fs.readdirSync(SB).filter(x => x.endsWith('.js'))) {
    const src = fs.readFileSync(path.join(SB, f), 'utf8');
    // '...第 ' + 表达式 + ' 天...' 形态（跨行也算）
    const hits = src.match(/第 ' \+[\s\S]{0,120}?\+ ' 天/g) || [];
    for (const h of hits) offenders.push(f + ': ' + h.replace(/\s+/g, ' '));
  }
  // 保留项：调研队在外第几天（expand）、总监空缺第几天与过渡期
  // 第几天（talent）都是相对时长，不是具体日期。
  expect(offenders).toHaveLength(3); // v3.29 调研报告文案改「还要等 X 天」后 expand 只剩 1 处
  expect(offenders.every(o => o.startsWith('expand.js') || o.startsWith('talent.js'))).toBe(true);
});

test('代表性屏面真跑：年月日上屏、无裸「第 X 天」日期', () => {
  const g = fullGame();
  ev(g, `GAME.state.money.cash = 1000000;
    GAME.state.stores = { total: 10, gz: 2, list: [
      { name: '行无疆·广州1店', health: 90 }, { name: '行无疆·广州2店', health: 80 } ] };`);
  // 保险理赔：审核到期日写年月日
  ev(g, "GAME.mut.riskmgmt.buyInsurance('public');");
  const claim = J(g, `riskmgmtAutoClaim(${JSON.stringify({
    eventKind: '食安', eventId: 'EV-V286', lossYuan: 53000, source: '广州1店吃出异物安抚赔偿' })})`);
  expect(claim.dueDay).toBe(221);
  expect(claim.text).toContain(ev(g, 'fmtDate(221)') + '进账');
  expect(claim.text).not.toMatch(BARE_DAY);
  // 董事会改线复盘导出：表头与日子列写年月日
  const csv = J(g, "governanceMajorLineReviewExport('csv')");
  expect(csv.content).toContain('改线日子');
  expect(csv.content).not.toContain('第几天');
  // 各旧屏整屏渲染不出现裸天数日期
  for (const fn of ['overseasHTML', 'governanceHTML', 'capopsHTML',
    'groupfinHTML', 'paceHTML', 'regionHTML', 'riskmgmtHTML',
    'scfinanceHTML', 'summitHTML', 'taxfileHTML']) {
    const html = ev(g, `${fn}()`);
    expect(typeof html, fn).toBe('string');
    expect(html, fn).not.toMatch(BARE_DAY);
  }
});

test('纯时长保留：还剩/冷却/调研第几天照旧写天数', () => {
  const cross = fs.readFileSync(path.join(SB, 'cross.js'), 'utf8');
  expect(cross).toContain("'，还剩 ' + (c.nextSurvDay - today) + ' 天'");
  const expand = fs.readFileSync(path.join(SB, 'expand.js'), 'utf8');
  expect(expand).toContain("'的调研队还在外头，第 ' + (cur.elapsed + 1) + ' 天了，再等 ' + cur.remainDays + ' 天");
  const talent = fs.readFileSync(path.join(SB, 'talent.js'), 'utf8');
  expect(talent).toContain("'第 ' + c.dayOffset + ' 天 '");
});
