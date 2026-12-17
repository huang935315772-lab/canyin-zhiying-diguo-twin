/* v3.17 深查 B 组（全域面）：卡片按钮办不成要把原因说给老板听；
 * 城市份额历史与云同步队列/版本计数读到坏数据不崩、不留老键；
 * 云存档失败文案只说人话，不漏状态码与服务端原文。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

test('卡片按钮办不成：原因当场提示，办成与大事确认不重复提示', () => {
  const g = createGame();
  ev(g, `window.__toasts = [];
    toastMsg = function (t) { window.__toasts.push(String(t)); };
    GAME.mut.region = {
      setupHQ: function () { return { ok: false, reason: '账上现金不够，这回先不设。' }; },
      closeHQ: function () { return { ok: true }; },
      tick: function () { return { ok: false, reason: '日推进不该弹窗' }; },
    };
    GAME.mut.groupfin = {
      transfer: function () { return { ok: false, needFounderConfirm: true, reason: '这笔要老板亲手拍板。' }; },
    };
    _hqCardMsgWrap(['region', 'groupfin']);
    _hqCardMsgWrap(['region', 'groupfin']);`);
  ev(g, 'GAME.mut.region.setupHQ()');
  ev(g, 'GAME.mut.region.closeHQ()');
  ev(g, 'GAME.mut.region.tick()');
  ev(g, 'GAME.mut.groupfin.transfer()');
  expect(J(g, 'window.__toasts')).toEqual(['⚠ 账上现金不够，这回先不设。']);
});

test('城市份额历史：坏条目清洗、超长截断，趋势不崩不出 NaN', () => {
  const g = createGame();
  load(g, 'citystats.js');
  const rows = [];
  for (let i = 0; i < 80; i++) rows.push({ day: 100 + i, cityName: '广州', ourRev: 1000 + i, city: 100000 });
  rows.push(null, '坏', { day: 'x', ourRev: 1, city: 2 },
    { day: 999, cityName: '广州', ourRev: '多', city: -5 },
    { day: 179, cityName: '广州', ourRev: 7777, city: 100000 });
  ev(g, `localStorage = { _m: { twin_city_hist_v1: ${JSON.stringify(JSON.stringify(rows))} },
    getItem: function (k) { return this._m[k] || null; },
    setItem: function (k, v) { this._m[k] = String(v); } };`);
  const hist = J(g, 'cityHistLoad()');
  expect(hist.length).toBeLessThanOrEqual(30);
  expect(hist.every(r => r && Number.isFinite(r.day) && Number.isFinite(r.ourRev) && r.city > 0)).toBe(true);
  // 同日重复只留最后一笔
  expect(hist.filter(r => r.day === 179)).toHaveLength(1);
  expect(hist.find(r => r.day === 179).ourRev).toBe(7777);
  const trend = J(g, 'cityShareTrend(7)');
  expect(trend.rows.length).toBeGreaterThan(0);
  expect(trend.rows.every(r => Number.isFinite(r.share))).toBe(true);
});

test('云同步队列与版本计数：未知槽老键清掉，坏形状不崩不串槽', () => {
  const g = createGame();
  /* v3.77 起 save-cloud.js 末尾自带启动尾行（入 BLOCKS），
   * 与真页面一样先摆好本地存储再加载，启动时读队列。 */
  ev(g, `localStorage = { _m: {
      twin_cloud_queue_v1: JSON.stringify({
        'twin-main': { slot: 'twin-main', digest: 'abc', queuedAt: '2026-12-15', tries: 2, nextAt: 123 },
        'twin-old-slot': { slot: 'twin-old-slot', digest: 'x', tries: 9 },
        'twin-slot-1': '坏条目',
        '__proto__': { slot: '__proto__' },
      }),
      twin_cloud_rev_v1: JSON.stringify({ 'twin-main': 3, 'twin-old-slot': 99, 'twin-slot-1': 'x' }),
    },
    getItem: function (k) { return this._m[k] || null; },
    setItem: function (k, v) { this._m[k] = String(v); },
    removeItem: function (k) { delete this._m[k]; } };`);
  load(g, 'save-cloud.js');
  const list = J(g, 'twinCloudQueueList()');
  expect(list.map(e => e.slot)).toEqual(['twin-main']);
  expect(list[0].tries).toBe(2);
  // 未知槽标记归到主槽，不新长老键
  ev(g, `twinCloudQueueMark('twin-gone', 'd1')`);
  expect(J(g, 'twinCloudQueueList()').map(e => e.slot)).toEqual(['twin-main']);
  expect(ev(g, 'twinCloudGetRev()')).toBe(3);
  ev(g, `_cloudBumpRev('twin-gone')`);
  const rev = JSON.parse(ev(g, `localStorage.getItem('twin_cloud_rev_v1')`));
  expect(Object.keys(rev).sort()).toEqual(['twin-main']);
  expect(rev['twin-main']).toBe(4);
});

test('云存档失败文案：不漏状态码/服务端原文/本地存储说法', () => {
  const src = fs.readFileSync(path.join(SB, 'save-cloud.js'), 'utf8');
  const visible = src.split('\n').filter(l => !l.trim().startsWith('//') && !l.trim().startsWith('*')).join('\n');
  expect(visible).not.toContain('没有本地存储');
  expect(visible).not.toContain("'请求失败 '");
  expect(visible).not.toContain('拉取历史版本失败');
  expect(visible).not.toContain('本地存档版本不对');
  const risk = fs.readFileSync(path.join(SB, 'riskmgmt.js'), 'utf8');
  expect(risk).not.toContain('按台账字段判读');
});
