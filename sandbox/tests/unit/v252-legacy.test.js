/* twin v2.52 · D 组遗留收尾：
 * ① csr「公司做的好事」展开/收起与展开后逐店动作整页同步
 *    （csrRefreshPanels 守卫调宿主 renderMod，展开状态不丢、
 *    入口不丢、不重复扣费；宿主不在场退回只换本卡）；
 * ② 回看小窗与旧日视图合并为一套容器（内层只拼一次，卡片只包
 *    一层；挑日子/翻天/页签/分类/点开一条事与旧信息全保留，
 *    旧入口 dayHTML/dayListHTML/eventsHTML/chainHTML/openDay 照常）；
 * ③ 未开通桩评估：早付折扣 bankPaySupplierEarly、收单签约
 *    bankSignAcquire 都在 bank/bank.js（不在本组可改范围），
 *    条件不成熟不硬开——结论与还差什么写在 csr.js 接线说明 5)，
 *    本文件验其明确拒绝、零副作用；供应链代付已真落地不是桩。
 * 渲染不落键、不动钱；文案无禁用词；默认开局零变化。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const count = (html, sub) => html.split(sub).length - 1;

function newCsrGame(storeCount) {
  const g = createGame();
  load(g, 'csr.js');
  ev(g, `GAME.state.stores.list = Array.from({ length: ${storeCount} }, (_, i) => ({
    id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', area: 120, seats: 60,
    health: 80, revenue: 8000, rating: 4.5, staff: 12, foodStar: 5, wastePct: 4 }));
  GAME.state.money.cash = 9000000;
  GAME.state.employees.list = Array.from({ length: 120 }, (_, i) => ({ name: '员工' + (i + 1) }));`);
  return g;
}
/* 假宿主：renderMod / curDept / wbMod / #modBody / #csrCard，
 * 与 hq.js 里宿主给 data-csr-* 接线后整页重渲染同一口径。 */
function fakeHost(g) {
  ev(g, `
    __hostCalls = []; __events = [];
    GAME.on('csr', function (p) { __events.push('game:' + p.type + ':' + p.expanded); });
    renderMod = function (el, d, mod) {
      __hostCalls.push(el.id + '/' + d.id + '/' + mod.sp);
      el.innerHTML = csrHTML();
    };
    curDept = { id: 'ceo', mods: [{ t: '经营总览', sp: 'ceohub' }] }; wbMod = 0;
    __card = { id: 'csrCard' };
    __modBody = { id: 'modBody', innerHTML: '', contains: function (n) { return n === __card; } };
    document = {
      getElementById: function (id) { return id === 'csrCard' ? __card : id === 'modBody' ? __modBody : null; },
      createElement: function () { return { innerHTML: '', firstElementChild: null }; },
      dispatchEvent: function (e) { __events.push('dom:' + e.type); return true; },
      addEventListener: function () {}
    };
    CustomEvent = function (type, opts) { this.type = type; this.detail = opts && opts.detail; };
  `);
}

test('csr 展开/收起触发宿主整页重渲染，展开状态与逐店入口不丢', () => {
  const g = newCsrGame(68);
  fakeHost(g);
  const cash0 = ev(g, 'GAME.state.money.cash');
  expect(ev(g, 'csrToggleMoreStores()')).toBe(true);
  expect(J(g, '__hostCalls')).toEqual(['modBody/ceo/ceohub']);
  expect(J(g, '__events')).toContain('game:toggle:true');
  expect(J(g, '__events')).toContain('dom:csr:changed');
  let html = ev(g, '__modBody.innerHTML');
  expect(html).toContain('行无疆·店68');
  expect(html).toContain('data-csr-kitchen="68:glass"');
  expect(html).toContain('收起，只看前 8 家');
  // 收起同样整页同步，回到前 8 家
  expect(ev(g, 'csrToggleMoreStores()')).toBe(false);
  expect(J(g, '__hostCalls')).toHaveLength(2);
  html = ev(g, '__modBody.innerHTML');
  expect(html).not.toContain('行无疆·店68');
  expect(html).toContain('展开全部 68 家店');
  // 展开收起不落键、不动钱
  expect(ev(g, 'GAME.state.csr')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('csr 展开后逐店改造办成整页同步、只扣一遍，重复接线不重复扣', () => {
  const g = newCsrGame(68);
  fakeHost(g);
  ev(g, 'csrToggleMoreStores()');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const host0 = ev(g, '__hostCalls.length');
  // 假按钮：展开区里第 68 家店的玻璃隔断；同一 root 接线两次
  ev(g, `
    __btn = { dataset: { csrKitchen: '68:glass' }, _h: [],
      addEventListener: function (t, fn) { this._h.push(fn); },
      click: function () { this._h.forEach(function (fn) { fn(); }); } };
    __msg = { textContent: '' };
    __root = {
      querySelector: function (s) { return s === '#csrMsg' ? __msg : null; },
      querySelectorAll: function (s) { return s === '[data-csr-kitchen]' ? [__btn] : []; }
    };
    _csrBindCard(__root); _csrBindCard(__root);
  `);
  expect(ev(g, '__btn._h.length')).toBe(1); // 只接一次
  ev(g, '__btn.click()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 18000); // 120㎡ 基准价，只扣一遍
  expect(ev(g, '__hostCalls.length')).toBe(host0 + 1); // 整页跟上
  const html = ev(g, '__modBody.innerHTML');
  expect(html).toContain('行无疆·店68'); // 展开状态不丢
  expect(html).toContain('正在做，还剩 10 天'); // 改造状态当场可见
  expect(count(html, 'data-csr-cert="')).toBe(68); // 入口不丢
  // 再点旧按钮：已在做，拒绝且不重复扣费
  ev(g, '__btn.click()');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 18000);
  expect(ev(g, '__msg.textContent')).toContain('正在做');
});

test('csr 办不成只写原因、不整页刷新、零副作用', () => {
  const g = newCsrGame(12);
  fakeHost(g);
  ev(g, 'GAME.state.money.cash = 100; csrToggleMoreStores()');
  const host0 = ev(g, '__hostCalls.length');
  ev(g, `
    __btn = { dataset: { csrCert: '12' }, _h: [],
      addEventListener: function (t, fn) { this._h.push(fn); },
      click: function () { this._h.forEach(function (fn) { fn(); }); } };
    __msg = { textContent: '' };
    __root = {
      querySelector: function (s) { return s === '#csrMsg' ? __msg : null; },
      querySelectorAll: function (s) { return s === '[data-csr-cert]' ? [__btn] : []; }
    };
    _csrBindCard(__root); __btn.click();
  `);
  expect(ev(g, '__msg.textContent')).toContain('现金不够');
  expect(ev(g, '__hostCalls.length')).toBe(host0); // 没办成不刷整页
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(ev(g, 'GAME.state.csr')).toBeUndefined(); // 拒绝不落键
});

test('csr 宿主入口不在场时退回只换本卡，展开状态照样不丢', () => {
  const g = newCsrGame(20);
  ev(g, `
    __replaced = null;
    __card = { id: 'csrCard', parentNode: { replaceChild: function (fresh, old) { __replaced = fresh; } } };
    document = {
      getElementById: function (id) { return id === 'csrCard' ? __card : null; },
      createElement: function () {
        var o = { _html: '' };
        Object.defineProperty(o, 'innerHTML', {
          get: function () { return o._html; },
          set: function (v) { o._html = v; }
        });
        Object.defineProperty(o, 'firstElementChild', {
          get: function () {
            return { html: o._html, querySelectorAll: function () { return []; },
              querySelector: function () { return null; } };
          }
        });
        return o;
      },
      addEventListener: function () {}
    };
    curDept = null;
  `);
  expect(ev(g, "csrRefreshPanels('toggle')")).toBe('card');
  ev(g, 'csrToggleMoreStores()');
  expect(ev(g, '__replaced.html')).toContain('行无疆·店20');
  expect(ev(g, 'csrHTML()')).toContain('收起，只看前 8 家');
});

function newReplayGame() {
  const g = createGame();
  load(g, 'replay/replay.js');
  load(g, 'replay/replay-ui.js');
  ev(g, `
    GAME.state.time.day = 214;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', openDay: 1 },
      { id: 2, name: '行无疆·广州2店', openDay: 1 }
    ];
    GAME.state.evlog = [
      { seq: 1, day: 213, min: 600, kind: 'store.pay', storeId: 1, causeSeq: 0, payload: { amountC: 520000, count: 80 } },
      { seq: 2, day: 213, min: 610, kind: 'cust.daySummary', storeId: 1, causeSeq: 0,
        payload: { arrived: 100, paid: 80, lost: 5, waitSumMin: 400, waitN: 80, reviewSum: 360, reviewN: 80 } },
      { seq: 3, day: 213, min: 700, kind: 'cust.review', storeId: 1, causeSeq: 2, payload: { stars: 2 } },
      { seq: 4, day: 200, min: 600, kind: 'store.pay', storeId: 1, causeSeq: 0, payload: { amountC: 300000, count: 50 } }
    ];`);
  return g;
}

test('回看旧入口照常可达且只包一层容器，挑日子与旧信息齐全', () => {
  const g = newReplayGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const day = ev(g, 'REPLAYUI.openDay(213)');
  expect(count(day, 'miniCard')).toBe(1);
  expect(day).toContain('data-replay-view="1"');
  expect(day).toContain('挑日子');
  expect(day).toContain('前一天');
  expect(day).toContain('后一天');
  expect(day).toContain('各店当天');
  expect(day).toContain('当天大事');
  expect(day).toContain('行无疆·广州1店');
  expect(day).toContain('data-replay-tab="events"');
  const list = ev(g, 'REPLAYUI.dayListHTML()');
  expect(count(list, 'miniCard')).toBe(1);
  expect(list).toContain('data-replay-day="214"');
  expect(list).toContain('data-replay-day="185"'); // 近 30 天下界
  expect(ev(g, 'REPLAYUI.dayListButtonHTML()')).toContain('翻看前几天');
  expect(ev(g, 'REPLAYUI.storeLinkHTML(1, 213)')).toContain('看看这家店前几天');
  expect(ev(g, 'REPLAYUI.dayLinkHTML(213)')).toContain('回看这一天');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0); // 只看不改
});

test('回看小窗是唯一容器：内层不再套旧卡片，重复打开复用同一小窗', () => {
  const g = newReplayGame();
  ev(g, `
    __appended = 0; __box = null;
    document = {
      body: { appendChild: function (b) { __appended++; __box = b; } },
      getElementById: function (id) { return id === 'replayBox' ? __box : null; },
      createElement: function () {
        return { id: '', innerHTML: '', style: {}, setAttribute: function () {} };
      },
      addEventListener: function () {}
    };
  `);
  ev(g, 'REPLAYUI.show(REPLAYUI.openDay(213, null, true))');
  let html = ev(g, '__box.innerHTML');
  expect(count(html, 'miniCard')).toBe(0); // 不再套旧卡片
  expect(html).toContain('关掉');
  expect(html).toContain('挑日子');
  expect(html).toContain('各店当天');
  ev(g, 'REPLAYUI.show(REPLAYUI.dayListHTML(true))');
  expect(ev(g, '__appended')).toBe(1); // 同一小窗复用，不叠新容器
  html = ev(g, '__box.innerHTML');
  expect(count(html, 'miniCard')).toBe(0);
  expect(html).toContain('data-replay-day="213"'); // 能挑日子
  ev(g, 'REPLAYUI.hide()');
  expect(ev(g, '__box.style.display')).toBe('none');
});

test('回看逐条过旧合并为一张容器：说明与日视图同卡、导航不重复', () => {
  const g = newReplayGame();
  const html = ev(g, 'REPLAYUI.openEvents(200)'); // 逐条只留近 7 天
  expect(count(html, 'miniCard')).toBe(1);
  expect(html).toContain('一件一件的经过只留最近 7 天');
  expect(html).toContain('各店当天');
  expect(count(html, '前一天')).toBe(1);
  expect(count(html, '按天看')).toBe(1);
  // 近 7 天内逐条照常，分类入口在
  const evHtml = ev(g, 'REPLAYUI.openEvents(213)');
  expect(count(evHtml, 'miniCard')).toBe(1);
  expect(evHtml).toContain('data-replay-cat="岔子"');
  expect(evHtml).toContain('data-replay-chain="3"');
});

test('回看点开一条事在同一容器里，能回到那天、能挑日子', () => {
  const g = newReplayGame();
  ev(g, 'REPLAYUI.openDay(213)');
  const html = ev(g, 'REPLAYUI.chainHTML(REPLAY.chain(3))');
  expect(count(html, 'miniCard')).toBe(1);
  expect(html).toContain('之前发生了什么');
  expect(html).toContain('之后怎么样了');
  expect(html).toContain('回到那天');
  expect(html).toContain('data-replay-day="213"');
  expect(html).toContain('data-replay-open="daylist"');
});

test('未开通桩评估有据：早付折扣/收单签约 v2.53 已开放真落地，代付已真落地', () => {
  const g = createGameWithNewMods();
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'bankStateData()'); // 先懒种子，之后比对才干净
  const before = ev(g, `JSON.stringify({ a: bankStateData().accounts, l: bankStateData().ledger.length,
    loans: bankStateData().bankLoans.length })`);
  const early = J(g, 'bankPaySupplierEarly()');
  // v2.53 已开放：没选应付被真校验拒绝（非未开通话术），零副作用
  expect(early.ok).toBe(false);
  expect(early.reason).not.toContain('还没对公司开放');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  expect(ev(g, `JSON.stringify({ a: bankStateData().accounts, l: bankStateData().ledger.length,
    loans: bankStateData().bankLoans.length })`)).toBe(before);
  // 收单签约已开放：签约本身不动现金（手续费往后按日扣）
  const acquire = J(g, 'bankSignAcquire()');
  expect(acquire.reason || '').not.toContain('还没对公司开放');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  // 供应链代付不是桩：转发真实现，缺供应商名被真校验拒绝（非未开通话术）
  const ask = J(g, "bankAskBankPay({ amount: 100000, deferDays: 90 })");
  expect(ask.ok).toBe(false);
  expect(ask.reason).toContain('供应商');
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
  // 评估结论与还差什么已写进代码注释（csr.js 接线说明 5）
  const csrSrc = fs.readFileSync(path.join(SB, 'csr.js'), 'utf8');
  expect(csrSrc).toContain('早付折扣 bankPaySupplierEarly：v2.53 已开放');
  expect(csrSrc).toContain('收单签约 bankSignAcquire：v2.53 已开放');
  expect(csrSrc).toContain('不硬开假功能');
});

test('渲染不落键不动钱、文案无禁用词（csr 展开态 + 回看各视图）', () => {
  const g = newCsrGame(68);
  load(g, 'replay/replay.js');
  load(g, 'replay/replay-ui.js');
  const cash0 = ev(g, 'GAME.state.money.cash');
  ev(g, 'csrToggleMoreStores()'); // 无宿主时退回本卡（假 document 无卡片，静默）
  const banned = ['ESG', 'AI', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '规则引擎', '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因',
    '对标', '指标', '看板', '口径', '数据治理', '驾驶舱', '系统', '社会责任',
    '三层架构', 'GOAP', 'Utility', 'LLM', '内部模型', '模型口径',
    '回放', '重演', '快照', '事件', '日志', '序号', 'Tier', '因果链'];
  const htmls = [
    ev(g, 'csrHTML()'),
    ev(g, 'REPLAYUI.openDay(213)'),
    ev(g, 'REPLAYUI.dayListHTML()'),
    ev(g, 'REPLAYUI.openEvents(213)'),
  ];
  for (const html of htmls) {
    expect(html.length).toBeGreaterThan(100);
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  expect(ev(g, 'GAME.state.csr')).toBeUndefined();
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});
