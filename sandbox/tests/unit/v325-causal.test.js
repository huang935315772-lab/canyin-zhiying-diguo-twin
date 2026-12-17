/* v3.25 因果联动：等位安抚咬合次日来客（queue-care-ops.js）。
 * 门口排队峰值过门槛才安排得上：迎宾端茶送试吃真扣钱，
 * 次日来客多一截、封顶 +3%；取号叫号越好边际越小，
 * 不与叫号耐心双计；同店同次日只一轮。只乘进
 * queueCareTrafficFactor 这一处出口。开局/没排队/日子
 * 不对恒为 1，只看不落键。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'queue-care-ops.js'), 'utf8');
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function load(opts = {}) {
  const spent = [];
  const ctx = { console, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.GAME = { state: {
    time: { day: opts.day != null ? opts.day : 214 },
    money: { cash: opts.cash != null ? opts.cash : 500000 },
    stores: { list: [
      { id: 1, name: '行无疆·广州1店', status: '营业中', seats: 80 },
      { id: 2, name: '行无疆·客村店', status: '营业中', seats: 60 },
      { id: 3, name: '行无疆·江南西店', status: '装修中', seats: 70 } ] },
    customers: { journey: { stores: opts.journey || {
      1: { peakQueue: 52, peakDay: 214, queueLevel: 0 },
      2: { peakQueue: 5, peakDay: 214, queueLevel: 0 },
      3: { peakQueue: 60, peakDay: 214, queueLevel: 0 } } } },
  }, mut: { money: { spend: (amt, why) => {
    if (ctx.GAME.state.money.cash < amt) return false;
    ctx.GAME.state.money.cash -= amt; spent.push({ amt, why }); return true;
  } } } };
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'queue-care-ops.js' });
  return { ctx, spent };
}
const J = (g, code) => JSON.parse(runInContext(`JSON.stringify(${code})`, g.ctx));
const ev = (g, code) => runInContext(code, g.ctx);

test('开局零变化：没安排、只看牌子，来客恒为 1 且不落键', () => {
  const g = load();
  expect(ev(g, 'queueCareTrafficFactor(1, 214)')).toBe(1);
  expect(ev(g, 'queueCareTrafficFactor(1, 215)')).toBe(1);
  ev(g, 'queueCareHTML()');
  ev(g, 'queueCareView(1)');
  expect(ev(g, 'GAME.state.cross')).toBeUndefined();
  expect(g.spent.length).toBe(0);
});

test('真咬合：长队安排安抚真扣钱，次日来客多一截、封顶 3%', () => {
  const g = load();
  const r = J(g, 'queueCareArrange(1)');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(432);
  expect(g.spent.length).toBe(1);
  expect(g.spent[0].amt).toBe(432);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 432);
  // 峰值 52/80=65%，高出门槛五成 → 0.5*0.06=0.03 封顶
  expect(r.bonus).toBe(0.03);
  expect(ev(g, 'queueCareTrafficFactor(1, 215)')).toBe(1.03);
  // 只在次日：当天与再往后都不算，别家店不受影响
  expect(ev(g, 'queueCareTrafficFactor(1, 214)')).toBe(1);
  expect(ev(g, 'queueCareTrafficFactor(1, 216)')).toBe(1);
  expect(ev(g, 'queueCareTrafficFactor(2, 215)')).toBe(1);
  expect(r.msg).toContain('排到 52 人');
  expect(r.msg).toContain('来客约多 3%');
});

test('峰值越高多得越多，单调且不过封顶', () => {
  const mk = peak => load({ journey: { 1: { peakQueue: peak, peakDay: 214, queueLevel: 0 } } });
  const a = J(mk(20), 'queueCareArrange(1)'); // 25% 占座 → 0.1*0.06
  const b = J(mk(36), 'queueCareArrange(1)'); // 45% → 0.3*0.06
  const c = J(mk(200), 'queueCareArrange(1)'); // 远超 → 封顶
  expect(a.bonus).toBeCloseTo(0.006, 4);
  expect(b.bonus).toBeCloseTo(0.018, 4);
  expect(c.bonus).toBe(0.03);
  expect(a.bonus).toBeLessThan(b.bonus);
});

test('防双计：同店同次日只一轮，取号越好边际越小', () => {
  const g = load();
  expect(J(g, 'queueCareArrange(1)').ok).toBe(true);
  const again = J(g, 'queueCareArrange(1)');
  expect(again.ok).toBe(false);
  expect(g.spent.length).toBe(1); // 重复点不重复扣
  expect(ev(g, 'queueCareTrafficFactor(1, 215)')).toBe(1.03); // 不叠两层
  // 手机取号：客人不在门口干等，安抚只剩一半边际
  const g2 = load({ journey: { 1: { peakQueue: 52, peakDay: 214, queueLevel: 2 } } });
  const r2 = J(g2, 'queueCareArrange(1)');
  expect(r2.bonus).toBe(0.015);
  expect(r2.msg).toContain('只算边际一截');
  const g3 = load({ journey: { 1: { peakQueue: 52, peakDay: 214, queueLevel: 1 } } });
  expect(J(g3, 'queueCareArrange(1)').bonus).toBeCloseTo(0.0225, 4);
  // 源码对账：来客出口只有一个函数、封顶只在一处收口
  expect(SRC.match(/function queueCareTrafficFactor/g).length).toBe(1);
  expect(SRC.match(/GAME\.mut\.money\.spend\(view\.cost/g).length).toBe(1);
});

test('拒绝不落键一分不动：没排队、旧峰值、没营业、现金不够', () => {
  const g = load();
  expect(J(g, 'queueCareArrange(2)').ok).toBe(false); // 峰值 5 人没过门槛
  expect(J(g, 'queueCareArrange(3)').ok).toBe(false); // 装修中
  expect(J(g, 'queueCareArrange(99)').ok).toBe(false);
  expect(g.spent.length).toBe(0);
  expect(ev(g, 'GAME.state.cross')).toBeUndefined();
  // 三天前的长队不拿来算今天的账
  const old = load({ journey: { 1: { peakQueue: 90, peakDay: 211, queueLevel: 0 } } });
  expect(J(old, 'queueCareView(1)').peak).toBe(0);
  expect(J(old, 'queueCareArrange(1)').ok).toBe(false);
  // 昨天记下的峰值还算数
  const yday = load({ journey: { 1: { peakQueue: 52, peakDay: 213, queueLevel: 0 } } });
  expect(J(yday, 'queueCareArrange(1)').ok).toBe(true);
  // 现金不够：不扣、不落键、来客不变
  const poor = load({ cash: 100 });
  const rp = J(poor, 'queueCareArrange(1)');
  expect(rp.ok).toBe(false);
  expect(rp.msg).toContain('现金不够');
  expect(poor.spent.length).toBe(0);
  expect(ev(poor, 'GAME.state.cross')).toBeUndefined();
  expect(ev(poor, 'queueCareTrafficFactor(1, 215)')).toBe(1);
});

test('坏数据恒为 1，界面文案无实现词无裸天数', () => {
  const g = load({ journey: { 1: { peakQueue: '很多', peakDay: 'x', queueLevel: 9 } } });
  expect(ev(g, 'queueCareTrafficFactor(1, 215)')).toBe(1);
  expect(J(g, 'queueCareArrange(1)').ok).toBe(false);
  const g2 = load();
  ev(g2, 'queueCareArrange(1); queueCarePick(1)');
  const html = ev(g2, 'queueCareHTML()');
  expect(html).toContain('明天那一轮已经安排好了');
  expect(html).toContain('role="status"');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(SRC).not.toMatch(/localStorage|sessionStorage/);
});
