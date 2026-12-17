/* twin v2.53 · 区域经理托管真办（B 组）：补货走供应链下单口真下单
 * （货款按账期挂账、到货真进库房、到期真扣现金，单日封顶 ¥20,000，
 * 现金不够不下单、在途不重复下）；促销排期走品牌营销排期口真排
 * （约每 14 天一场、预算封顶 ¥20,000、当场真扣，已有促销 / 风波 /
 * 现金不够不硬排并明说）；托管关零变化。加载：createGame + vm 直载
 * kitchen / abtest / pace（只读调用对方入口，不改对方文件）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame(cash = 1000000) {
  const g = createGame();
  load(g, 'geobase.js');
  load(g, 'kitchen/kitchen.js');
  load(g, 'marketing/abtest.js');
  load(g, 'pace.js');
  ev(g, `GAME.state.money.cash = ${cash};
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', health: 82, status: '营业中' },
      { id: 2, name: '行无疆·广州2店', health: 45, status: '营业中' }];
    GAME.state.inventory.items = [
      ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常'],
      ['面粉（高筋）', '680 斤', '210 斤', 3.2, '偏低'],
      ['青菜（时令）', '390 斤', '260 斤', 1.5, '告急']];`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const day = g => ev(g, 'GAME.state.time.day');
const lastLog = g => J(g, 'GAME.state.pace.log').at(-1);
const deliveries = g => J(g, '(GAME.state.kitchen && GAME.state.kitchen.supply.deliveries) || []');
const promos = g => J(g, '(GAME.state.abtest && GAME.state.abtest.brand && GAME.state.abtest.brand.promos) || []');

test('补货真办：低库存真下单挂账，到货真进库房，到期真扣现金', () => {
  const g = newGame();
  const d0 = day(g);
  ev(g, `paceSetDelegateScope('promo', false); paceStartDelegate();`);
  ev(g, `paceV252Tick(${d0 + 1})`);
  const orders = deliveries(g);
  expect(orders.length).toBe(2); // 青菜 + 面粉，五花肉够用不补
  const veg = orders.find(o => o.inv === '青菜（时令）');
  const flour = orders.find(o => o.inv === '面粉（高筋）');
  expect(veg.qty).toBe(1430); // 补到 7 天：260×7−390
  expect(flour.qty).toBe(790); // 210×7−680
  const total = veg.amount + flour.amount;
  expect(total).toBeLessThanOrEqual(20000);
  expect(veg.termsDays).toBe(38);
  // 账期挂账是真账：应付合计等于货款，现金只扣了服务费
  const payables = J(g, 'GAME.state.kitchen.supply.payables');
  expect(payables.reduce((s, p) => s + p.amount, 0)).toBe(total);
  expect(cash(g)).toBe(1000000 - 800);
  const entry = lastLog(g);
  expect(entry.text).toContain('订了 1430斤青菜（时令）');
  expect(entry.text).toContain('货款');
  expect(entry.text).toContain('38 天账期');
  expect(entry.cost).toBe(800 + total);
  // 次日再 tick：在途不重复下单
  ev(g, `paceV252Tick(${d0 + 2})`);
  expect(deliveries(g).length).toBe(2);
  expect(lastLog(g).text).toContain('已经在路上了');
  // 到货日推进供应链结算：库存真增加
  ev(g, `kitchenDayTick(${veg.arriveDay})`);
  const rows = J(g, 'GAME.state.inventory.items');
  expect(rows.find(r => r[0] === '青菜（时令）')[1]).toContain('1,820'); // 390+1430
  expect(rows.find(r => r[0] === '面粉（高筋）')[1]).toContain('1,470'); // 680+790
  // 账期到期：货款真从现金里扣掉
  const due = Math.max(...payables.map(p => p.dueDay));
  ev(g, `kitchenDayTick(${due})`);
  expect(J(g, 'GAME.state.kitchen.supply.payables').every(p => p.state === '已付')).toBe(true);
  expect(cash(g)).toBe(1000000 - 1600 - total); // 两天服务费 + 货款
});

test('补货现金不够不下单，日志明说，现金只扣服务费', () => {
  const g = newGame(5000);
  const d0 = day(g);
  ev(g, `GAME.state.inventory.items = [['青菜（时令）', '390 斤', '260 斤', 1.5, '告急']];
    paceSetDelegateScope('promo', false); paceStartDelegate();`);
  ev(g, `paceV252Tick(${d0 + 1})`); // 扣费后剩 4200，补青菜要约 ¥6,300
  expect(deliveries(g).length).toBe(0);
  expect(cash(g)).toBe(4200);
  expect(lastLog(g).text).toContain('现金不够付这笔货款');
  expect(lastLog(g).text).toContain('先不下单');
});

test('补货单日封顶 ¥20,000：贵的先补到上限，剩下的明说明天再补', () => {
  const g = newGame();
  const d0 = day(g);
  ev(g, `GAME.state.inventory.items = [
      ['五花肉（冷鲜）', '100 斤', '186 斤', 0.5, '告急'],
      ['青菜（时令）', '390 斤', '260 斤', 1.5, '告急']];
    paceSetDelegateScope('promo', false); paceStartDelegate();`);
  ev(g, `paceV252Tick(${d0 + 1})`);
  const orders = deliveries(g);
  expect(orders.reduce((s, o) => s + o.amount, 0)).toBeLessThanOrEqual(20000);
  expect(orders.length).toBe(1); // 五花肉补满要超上限，只下到上限为止
  expect(lastLog(g).text).toContain('上限');
  expect(lastLog(g).text).toContain('明天再补');
});

test('没对口供应商的东西不乱下单，日志明说等老板拿主意', () => {
  const g = newGame();
  const d0 = day(g);
  ev(g, `GAME.state.inventory.items = [['鸡精/调味包', '100 包', '55 包', 1.8, '告急']];
    paceSetDelegateScope('promo', false); paceStartDelegate();`);
  ev(g, `paceV252Tick(${d0 + 1})`);
  expect(deliveries(g).length).toBe(0);
  expect(lastLog(g).text).toContain('没有对口的供应商');
});

test('促销真排：预算当场真扣、日志记清；已有在办不叠，节奏到点才排下一场', () => {
  const g = newGame(100000);
  const d0 = day(g);
  ev(g, `paceSetDelegateScope('restock', false); paceStartDelegate();`);
  ev(g, `paceV252Tick(${d0 + 1})`);
  const ps = promos(g);
  expect(ps.length).toBe(1);
  expect(ps[0].name).toBe('套餐立减');
  expect(ps[0].days).toBe(7);
  expect(ps[0].cost).toBe(4116); // 420×2 店×7 天×省着办 0.7
  expect(ps[0].cost).toBeLessThanOrEqual(20000);
  expect(cash(g)).toBe(100000 - 800 - 4116); // 服务费 + 预算真扣
  expect(lastLog(g).text).toContain('排上了「套餐立减」');
  expect(lastLog(g).cost).toBe(800 + 4116);
  // 次日：已有促销在排期里，不叠着办
  ev(g, `paceV252Tick(${d0 + 2})`);
  expect(promos(g).length).toBe(1);
  expect(lastLog(g).text).toContain('已经排上了');
  expect(cash(g)).toBe(100000 - 1600 - 4116);
  // 这一场办完了、但还没到 14 天节奏：不排，明说
  ev(g, `GAME.state.abtest.brand.promos[0].status = '已结束';`);
  ev(g, `paceV252Tick(${d0 + 3})`);
  expect(promos(g).length).toBe(1);
  expect(lastLog(g).text).toContain('还没到排下一场的时候');
  // 节奏到点（上回排期日 +14）：真排下一场
  ev(g, `paceV252Tick(${d0 + 1 + 14})`);
  expect(promos(g).length).toBe(2);
});

test('促销条件不满足不硬排：现金不够 / 风波正盛 / 已有促销，日志都明说', () => {
  // 现金不够：扣费后剩 1200，最省的一场也要 1428
  const g1 = newGame(2000);
  ev(g1, `paceSetDelegateScope('restock', false); paceStartDelegate();`);
  ev(g1, `paceV252Tick(${day(g1) + 1})`);
  expect(promos(g1).length).toBe(0);
  expect(cash(g1)).toBe(1200);
  expect(lastLog(g1).text).toContain('促销这回没排');
  expect(lastLog(g1).text).toContain('现金');
  // 风波正盛
  const g2 = newGame(100000);
  ev(g2, `GAME.state.crisis = { active: [{ state: '进行中', level: 3 }] };
    paceSetDelegateScope('restock', false); paceStartDelegate();`);
  ev(g2, `paceV252Tick(${day(g2) + 1})`);
  expect(promos(g2).length).toBe(0);
  expect(lastLog(g2).text).toContain('风波正盛');
  expect(cash(g2)).toBe(100000 - 800);
  // 老板自己已经排了一场
  const g3 = newGame(100000);
  ev(g3, `GAME.mut.brand.bookPromo('memberDay', { days: 7, startOffset: 0, tier: 'lean' });
    paceSetDelegateScope('restock', false); paceStartDelegate();`);
  const c3 = cash(g3);
  ev(g3, `paceV252Tick(${day(g3) + 1})`);
  expect(promos(g3).length).toBe(1);
  expect(lastLog(g3).text).toContain('已经排上了');
  expect(cash(g3)).toBe(c3 - 800);
});

test('托管关 / 未开启零变化：不下单、不排促销、不动现金', () => {
  const g = newGame(100000);
  const d0 = day(g);
  ev(g, `paceV252Tick(${d0 + 5})`); // 从没开过托管
  expect(ev(g, 'GAME.state.pace')).toBeUndefined();
  expect(cash(g)).toBe(100000);
  expect(deliveries(g).length).toBe(0);
  expect(promos(g).length).toBe(0);
  // 开了又关掉：往后 tick 什么都不办
  ev(g, 'paceStartDelegate(); paceStopDelegate();');
  ev(g, `paceV252Tick(${d0 + 10})`);
  expect(cash(g)).toBe(100000);
  expect(deliveries(g).length).toBe(0);
  expect(promos(g).length).toBe(0);
});

test('界面文案只写游戏世界的事，封顶规矩摆在明面上', () => {
  const g = newGame();
  ev(g, `paceStartDelegate(); paceV252Tick(${day(g) + 1});`);
  const html = ev(g, 'paceHTML()');
  expect(html).toContain('¥20,000');
  expect(html).toContain('约每 14 天排一场');
  const banned = ['ESG', 'AI', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '规则引擎', '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因',
    '对标', '指标', '看板', '口径', '数据治理', '驾驶舱', '系统', '社会责任',
    '三层架构', 'GOAP', 'Utility', 'LLM', '内部模型', '模型口径'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
});
