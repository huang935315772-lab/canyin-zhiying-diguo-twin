/* twin v3.54 B组 · 门店公共事业账单卡（utility-ui354.js）：
 * 每店本月电/水/燃气/污水/垃圾五项消耗与金额、合计、应付
 * 状态、与上月对比、节能提示，纯呈现不扣钱不落键。数据认
 * window.__utility354Bill(store) 或参数直传，缺哪项明说暂缺
 * 不编数；状态与涨跌带字带形，日子年月日，按钮至少 44px。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

const STORE = { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河' };
const FULL = {
  year: 2026, month: 12, dueDay: 245, status: 'unpaid',
  total: 5929.6, prevTotal: 5400,
  items: {
    electric: { usage: 4200, unit: '度', amount: 3360, prevUsage: 3900, prevAmount: 3120 },
    water: { usage: 180, unit: '吨', amount: 810, prevAmount: 760 },
    gas: { usage: 260, unit: '立方米', amount: 988, prevAmount: 900 },
    sewage: { usage: 162, unit: '吨', amount: 291.6, prevAmount: 270 },
    garbage: { usage: 24, unit: '桶', amount: 480, prevAmount: 350 },
  },
};

function fresh() {
  const g = createGame();
  load(g, 'utility-ui354.js');
  put(g, 'STORE354', JSON.parse(JSON.stringify(STORE)));
  put(g, 'FULL354', JSON.parse(JSON.stringify(FULL)));
  return g;
}
const view = (g, billExpr) => J(g, `utility354BillView(STORE354${billExpr ? ', ' + billExpr : ''})`);
const card = (g, billExpr) => ev(g, `utility354CardHTML(STORE354${billExpr ? ', ' + billExpr : ''})`);

test('整张账单：五项消耗与金额、合计、状态、与上月对比、节能提示齐全', () => {
  const g = fresh();
  const v = view(g, 'FULL354');
  expect(v.hasBill).toBe(true);
  expect(v.complete).toBe(true);
  expect(v.rows.map(r => r.label)).toEqual(['电费', '水费', '燃气费', '污水处理费', '垃圾清运费']);
  expect(v.rows[0]).toMatchObject({ usage: 4200, unit: '度', amount: 3360 });
  expect(v.total).toBe(5929.6);
  expect(v.status).toMatchObject({ shape: '○', label: '待缴付' });
  expect(v.compare).toMatchObject({ key: 'up', shape: '▲', delta: 529.6 });
  expect(v.compare.txt).toContain('比上月多');
  expect(v.periodTxt).toBe('2026年12月');
  /* 电费占 57% 是大头、也涨得最多（多 ¥240），提示按实数推 */
  expect(v.tips[0]).toContain('电费占了本月账单的 57%');
  expect(v.tips[1]).toContain('电费比上月多 ¥240');
  const html = card(g, 'FULL354');
  for (const t of ['行无疆·广州1店 · 公共事业账单', '4,200 度', '¥3,360', '180 吨',
    '260 立方米', '本月合计', '¥5,929.60', '○ 待缴付', '▲ 比上月多', '节能提示']) {
    expect(html).toContain(t);
  }
  /* 截止日 245 天 = 2027年1月3日，年月日摆明、不写裸天数 */
  expect(html).toContain('缴费截止 2027年1月3日');
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('min-height:44px');
});

test('全局接口：window.__utility354Bill(store) 现读，参数直传优先', () => {
  const g = fresh();
  ev(g, 'window.__utility354Bill = function (s) { return s && s.id === 1 ? FULL354 : null; }');
  expect(view(g).total).toBe(5929.6);
  expect(view(g, 'null').hasBill).toBe(false); /* 传 null 明说暂缺，不问全局 */
  ev(g, `window.__utility354Bill = function () { throw new Error('抄表员请假'); }`);
  expect(view(g).hasBill).toBe(false); /* 接口抛错按暂缺摆，不崩页面 */
});

test('账单暂缺：五项与合计状态都明说暂缺，一个数都不编', () => {
  const g = fresh();
  const v = view(g);
  expect(v.hasBill).toBe(false);
  expect(v.total).toBeNull();
  expect(v.status.label).toBe('应付状态暂缺');
  expect(v.missing).toHaveLength(5);
  expect(v.tips).toEqual([]);
  const html = card(g);
  expect(html).toContain('本月账单暂缺');
  expect(html).toContain('不编数');
  expect(html).not.toContain('¥');
});

test('缺一项：那项暂缺，合计只算已到的并明说，上月缺了不对比', () => {
  const g = fresh();
  const v = view(g, `({ year: 2026, month: 12, items: {
    electric: { usage: 1000, amount: 800 },
    water: { usage: 50, amount: 225 },
    gas: { usage: 80, amount: 304 },
    sewage: { usage: 45, amount: 81 } } })`);
  expect(v.complete).toBe(false);
  expect(v.missing).toEqual(['垃圾清运费']);
  expect(v.total).toBe(1410);
  expect(v.totalNote).toContain('合计只算已到的 4 项');
  expect(v.totalNote).toContain('垃圾清运费暂缺没算进来');
  expect(v.compare.key).toBe('missing');
  expect(v.compare.txt).toContain('上月账单暂缺');
  const html = card(g, `({ items: { electric: { usage: 1000, amount: 800 } } })`);
  expect(html).toContain('消耗暂缺');
  expect(html).toContain('¥800');
});

test('应付状态带字带形：已缴清/部分缴付/已逾期各说各的', () => {
  const g = fresh();
  const mk = extra => `Object.assign({}, FULL354, ${extra})`;
  expect(view(g, mk(`{ status: 'paid' }`)).statusTxt).toContain('● 已缴清');
  const partial = view(g, mk(`{ status: 'partial', paidAmount: 2000 }`));
  expect(partial.statusTxt).toContain('◐ 部分缴付');
  expect(partial.statusTxt).toContain('已缴 ¥2,000');
  expect(partial.statusTxt).toContain('还差 ¥3,929.60');
  const overdue = view(g, mk(`{ status: '已逾期' }`));
  expect(overdue.statusTxt).toContain('▲ 已逾期');
  expect(overdue.statusTxt).toContain('欠着 ¥5,929.60 没缴');
});

test('与上月对比：降了/持平/上月逐项齐全时自动加总', () => {
  const g = fresh();
  const down = view(g, 'Object.assign({}, FULL354, { prevTotal: 6400 })');
  expect(down.compare).toMatchObject({ key: 'down', shape: '▼' });
  expect(down.compare.txt).toContain('比上月少 ¥470.40');
  const flat = view(g, 'Object.assign({}, FULL354, { prevTotal: 5929.6 })');
  expect(flat.compare.txt).toContain('● 跟上月一样多');
  const auto = view(g, `(() => { const b = JSON.parse(JSON.stringify(FULL354));
    delete b.prevTotal; return b; })()`);
  expect(auto.prevTotal).toBe(5400); /* 3120+760+900+270+350 */
});

test('账单合计与逐项对不上：以账单合计为准并摆明差多少', () => {
  const g = fresh();
  const v = view(g, 'Object.assign({}, FULL354, { total: 6000 })');
  expect(v.total).toBe(6000);
  expect(v.totalNote).toContain('以账单合计为准');
  expect(v.totalNote).toContain('¥70.40');
});

test('数组写法与别名也认，坏数当暂缺，店名转义防串页面', () => {
  const g = fresh();
  const v = view(g, `({ items: [
    { key: 'electricity', qty: 100, yuan: 80 },
    { key: 'water', usage: '很多', amount: -5 },
    { key: 'gas', usage: 10, amount: NaN },
    { key: 'sewer', usage: 9, amount: 16.2 },
    { key: 'trash', usage: 2, amount: 40 } ] })`);
  expect(v.rows[0]).toMatchObject({ usage: 100, amount: 80 });
  expect(v.rows[1].amount).toBeNull();
  expect(v.rows[2].amount).toBeNull();
  expect(v.rows[3].amount).toBe(16.2);
  expect(v.rows[4].amount).toBe(40);
  const html = ev(g, `utility354CardHTML({ id: 9, name: '<b>坏店</b>' }, FULL354)`);
  expect(html).toContain('&lt;b&gt;坏店&lt;/b&gt;');
  expect(html).not.toContain('<b>坏店</b>');
  expect(html).not.toContain('NaN');
});

test('A 组给了节能提示就用给的，不自作主张', () => {
  const g = fresh();
  const v = view(g, `Object.assign({}, FULL354, { tips: ['冷柜夜里调高两度。'] })`);
  expect(v.tips).toEqual(['冷柜夜里调高两度。']);
});

test('纯呈现：看卡、汇总、挂载都不扣钱不落键', () => {
  const g = fresh();
  ev(g, 'window.__utility354Bill = function () { return FULL354; }');
  const before = J(g, `({ cash: GAME.state.money.cash,
    keys: Object.keys(GAME.state), cross: GAME.state.cross || null })`);
  card(g); view(g);
  ev(g, 'utility354ListHTML([STORE354])');
  put(g, 'EL354', { innerHTML: '', querySelectorAll: () => [] });
  ev(g, 'utility354Mount(EL354, STORE354)');
  expect(ev(g, 'EL354.innerHTML')).toContain('公共事业账单');
  const after = J(g, `({ cash: GAME.state.money.cash,
    keys: Object.keys(GAME.state), cross: GAME.state.cross || null })`);
  expect(after).toEqual(before);
});

test('各店汇总：每家一行合计与状态，暂缺的店不算进总合计，按钮 44px', () => {
  const g = fresh();
  ev(g, `window.__utility354Bill = function (s) { return s.id === 1 ? FULL354 : null; }`);
  const html = ev(g, `utility354ListHTML([STORE354,
    { id: 2, name: '行无疆·深圳1店', city: '深圳' }])`);
  expect(html).toContain('各店公共事业账单');
  expect(html).toContain('已到账单的 1 家店本月合计 ¥5,929.60');
  expect(html).toContain('还有 1 家账单暂缺没算进来');
  expect(html).toContain('行无疆·深圳1店 · 暂缺 · ？ 应付状态暂缺');
  expect(html).toContain('data-utility354-store="1"');
  expect(html).toContain('min-height:44px');
  expect(ev(g, 'utility354ListHTML([])')).toContain('门店名单暂缺');
});
