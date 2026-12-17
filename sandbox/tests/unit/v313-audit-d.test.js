/* twin v3.13 集成组补修（A/B 组 findings 落地）：
 * 运营督导按排期派店被大事门拦下时要把老板确认交回界面、
 * 每家店一份确认凭据不串用；整改单两个阶段逾期分别升级；
 * 巡店台账清洗去重、未来日期收回、编号不回退；
 * 启动屏白天档不再说「今晚」。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function fresh() {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = 500000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', revenue: 9000, health: 80,
        rating: 4.2, todayCust: 300, staff: 10, mgr: '甲店长', status: '营业中' },
      { id: 2, name: '行无疆·上海1店', city: '上海', revenue: 9000, health: 80,
        rating: 4.2, todayCust: 300, staff: 10, mgr: '乙店长', status: '营业中' },
    ];`);
  return g;
}

test('按排期派店：第二家被大事门拦下时交回老板确认，每家一份凭据不串用', () => {
  const g = fresh();
  ev(g, `window.__seenOpts = [];
    opsPatrolDispatch = function (storeId, opts) {
      window.__seenOpts.push(opts);
      if (window.__seenOpts.length === 1) { opts.__spent = true; return { ok: true, cost: 800 }; }
      return { ok: false, reason: 'gate', needFounderConfirm: true, text: '这笔要老板亲手拍板。' };
    };`);
  const r = J(g, 'opsPatrolDispatchDue({ confirm: "tok" })');
  expect(r.ok).toBe(false);
  expect(r.dispatched).toBe(1);
  expect(r.needFounderConfirm).toBe(true);
  expect(ev(g, 'window.__seenOpts.length')).toBe(2);
  expect(ev(g, 'window.__seenOpts[0] === window.__seenOpts[1]')).toBe(false);
  expect(ev(g, '!!window.__seenOpts[1].__spent')).toBe(false);
});

test('整改单待整改逾期升级后，报复查再拖过期限还要再升级扣分', () => {
  const g = fresh();
  const today = ev(g, 'GAME.state.time.day');
  ev(g, `GAME.state.cross.opsPatrol = { v: 1, seq: 9, records: [], fixes: [{
    id: 'opsfix-9', storeId: 1, storeName: '行无疆·广州1店', item: '服务',
    level: '一般', status: '待整改', score: 50, basis: '', owner: '甲店长（店长）',
    supervisor: '督导甲', openDay: ${today} - 10, dueDay: ${today} - 3,
    fixDueDay: null, closedDay: null, escalated: false, escDue: null,
    escHealth: 0, urgeDay: null, recheckFails: 0 }] };`);
  const h0 = ev(g, 'GAME.state.stores.list[0].health');
  const t1 = J(g, `opsPatrolTick(${today})`);
  expect(t1.escalated.length).toBe(1);
  const h1 = ev(g, 'GAME.state.stores.list[0].health');
  expect(h1).toBeLessThan(h0);
  // 同一期限重复打开不重复扣
  expect(J(g, `opsPatrolTick(${today})`).escalated.length).toBe(0);
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(h1);
  // 开改报复查后拖过复查期限：再升级、再扣（累计封顶内）
  ev(g, `var f = GAME.state.cross.opsPatrol.fixes[0];
    f.status = '待复查'; f.fixDueDay = ${today} + 1;`);
  const t2 = J(g, `opsPatrolTick(${today} + 4)`);
  expect(t2.escalated.length).toBe(1);
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBeLessThan(h1);
  expect(t2.escalated[0].text).toContain('报复查');
});

test('巡店台账清洗：重复编号只留一张、未来日期收回今天、编号不回退', () => {
  const g = fresh();
  const today = ev(g, 'GAME.state.time.day');
  const st = J(g, `opsPatrolRestore({ v: 1, seq: 0,
    records: [
      { id: 'patrol-7', day: 99999, storeId: 1, storeName: '广州1店', total: 80, items: [] },
      { id: 'patrol-7', day: ${today}, storeId: 1, storeName: '广州1店', total: 70, items: [] },
    ],
    fixes: [
      { id: 'opsfix-8', storeId: 1, item: '服务', level: '一般', status: '待整改',
        openDay: 99999, dueDay: 99999 },
      { id: 'opsfix-8', storeId: 1, item: '服务', level: '一般', status: '待整改',
        openDay: ${today}, dueDay: ${today} + 7 },
    ] })`);
  expect(st.records.length).toBe(1);
  expect(st.records[0].day).toBeLessThanOrEqual(today);
  expect(st.fixes.length).toBe(1);
  expect(st.fixes[0].openDay).toBeLessThanOrEqual(today);
  expect(st.seq).toBeGreaterThanOrEqual(8);
});

test('启动屏白天档不说今晚，夜里档照常', () => {
  const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
  const ctx = { console, setTimeout, clearTimeout };
  createContext(ctx);
  runInContext(fs.readFileSync(path.join(SB, 'startscreen.js'), 'utf8'), ctx);
  const day = runInContext(`startScreenHTML({ state: 'none' }, 'v3.13',
    { phase: 'day', word: '白天', line: '日头正好。', clockText: '10:00' })`, ctx);
  expect(day).not.toContain('今晚');
  const night = runInContext(`startScreenHTML({ state: 'none' }, 'v3.13',
    { phase: 'night', word: '夜里', line: '华灯初上。', clockText: '21:00' })`, ctx);
  expect(night).toContain('今晚');
});
