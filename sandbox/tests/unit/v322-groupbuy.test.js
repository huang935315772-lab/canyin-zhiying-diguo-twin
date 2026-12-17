/* twin v3.22 C组 · 私域团长与社群团购（groupbuy-ops.js）：
 * 团长签约/解约档期冷却、选套餐读真实价开团、佣金压太低拒单、
 * 逐日核销与备货打折、办完分档佣金结算真扣一处、转会员只进
 * 会员一本账防双计、来客增量自身封顶（集成进 abBrandTrafficFactor
 * 共用 1.35 总封顶，见 groupbuy-ops.js 文件头）、关系升降、
 * 开局零变化、坏档清洗原型键防护。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
function fresh(cashAmt = 900000) {
  const g = createGame();
  load(g, 'member/member.js');
  load(g, 'groupbuy-ops.js');
  ev(g, `GAME.state.time.day = 214; gDay = 214;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', health: 90, rating: 4.5, revenue: 9000, status: '营业中' },
      { id: 2, name: '行无疆·客村店', city: '广州', health: 88, rating: 4.4, revenue: 7000, status: '营业中' }
    ];
    GAME.state.money.cash = ${cashAmt};
    GAME.state.money.journal = [];
    GAME.state.inventory.items = [];
    GAME.state.dishes = { library: [
        { id: 'd1', name: '现炒回锅肉饭', cat: '家常菜', price: 100 },
        { id: 'd2', name: '手工米线', cat: '小吃', price: 24 }
      ], menu: ['d1', 'd2'], combo: { combos: [] } };`);
  return g;
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    gb: (GAME.state.cross && GAME.state.cross.groupbuyops) || null })`);
}
function adv(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day}; groupbuyOpsTick(${day});`); }
function signWang(g) {
  const r = J(g, `groupbuyOpsSign('wangjie', {})`);
  expect(r.ok).toBe(true);
  return r;
}

test('开局零变化：看卡不落键不动账，来客增量恒 0，文案无实现词无裸天数', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'groupbuyOpsView()');
  expect(v.engaged).toBe(false);
  expect(v.leaders.length).toBe(6);
  expect(v.leaders.every(l => !l.signed)).toBe(true);
  expect(v.campaigns).toEqual([]);
  expect(v.ledger).toEqual([]);
  // 套餐读真实菜品价：回锅肉饭 ¥100 在售，团购券八五折 ¥85
  expect(v.packages[0].name).toContain('现炒回锅肉饭');
  expect(v.packages[0].price).toBe(85);
  expect(v.packages[0].listPrice).toBe(100);
  expect(ev(g, 'groupbuyTrafficBonus(214)')).toBe(0);
  expect(J(g, 'groupbuyOpsTick(220)')).toEqual({ recorded: 0, redeemed: 0, ended: [], expired: [] });
  const html = ev(g, 'groupbuyOpsHTML()');
  expect(html).toContain('王姐');
  expect(html).toContain('客村花园');
  expect(html).toContain('data-gb-act="sign"');
  expect(html).toContain('min-height:44px');
  for (const banned of ['状态机', '决策引擎', '规则引擎', '内部模型', '模型口径', '工作台皮肤', 'LLM', '系数', '权重', '第214天']) {
    expect(html).not.toContain(banned);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.groupbuyops')).toBeUndefined();
});

test('签约真扣签约费写明档期；重复签、现金不够、聚合门拦下都零副作用', () => {
  const g = fresh();
  const r = signWang(g);
  expect(r.cost).toBe(8000);
  expect(cash(g)).toBe(900000 - 8000);
  expect(r.untilDay).toBe(214 + 90 - 1);
  const before = snap(g);
  expect(J(g, `groupbuyOpsSign('wangjie', {})`).ok).toBe(false);
  expect(J(g, `groupbuyOpsSign('__proto__', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  // 现金不够
  const g2 = fresh(5000);
  const b2 = snap(g2);
  const poor = J(g2, `groupbuyOpsSign('wangjie', {})`);
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('cash');
  expect(snap(g2)).toEqual(b2);
  expect(ev(g2, 'GAME.state.cross.groupbuyops')).toBeUndefined();
  // 聚合门
  const g3 = fresh();
  ev(g3, `governanceMajorExecuteGate = function (kind, cost, opts) {
    if (cost >= 5000 && !(opts && opts.founderConfirmed)) {
      return { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
    }
    return null;
  };`);
  const b3 = snap(g3);
  const blocked = J(g3, `groupbuyOpsSign('wangjie', {})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g3)).toEqual(b3);
  expect(J(g3, `groupbuyOpsSign('wangjie', { founderConfirmed: true })`).ok).toBe(true);
  expect(cash(g3)).toBe(900000 - 8000);
});

test('开团→逐日核销→分档佣金结算手算；转会员只进会员账一遍，重复结算拒绝', () => {
  const g = fresh();
  signWang(g);
  // 王姐群里 12000 人、擅长家常菜、佣金开口 10%；回锅肉饭团购券 ¥85、家常菜对路
  // 每日核销 = 12000×0.0035×1.15(对路)×1(佣金给足)×1.0(关系50) = 48.3 → 48 份
  const pre = J(g, `groupbuyOpsPreview('wangjie', 'dish:d1', { days: 7, rate: 0.10, startOffset: 1 })`);
  expect(pre.ok).toBe(true);
  expect(pre.dailyRedeem).toBe(48);
  expect(pre.expectedRedeem).toBe(336);
  const open = J(g, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 7, rate: 0.10, startOffset: 1 })`);
  expect(open.ok).toBe(true);
  expect(cash(g)).toBe(900000 - 8000); // 开团本身不扣钱，佣金办完结算
  const id = open.id;
  // 活动期间来客增量 >0 且不超单场上限；开团前/办完后恒 0
  expect(ev(g, 'groupbuyTrafficBonus(214)')).toBe(0);
  const bonus = ev(g, 'groupbuyTrafficBonus(215)');
  expect(bonus).toBeGreaterThan(0);
  expect(bonus).toBeLessThanOrEqual(0.05);
  expect(ev(g, 'groupbuyTrafficBonus(222)')).toBe(0);
  // 没办完不能结算
  adv(g, 218);
  expect(J(g, `groupbuyOpsSettle('${id}', {})`).ok).toBe(false);
  const members0 = ev(g, 'membTotal()');
  adv(g, 222); // 215–221 共 7 天办完
  const v = J(g, 'groupbuyOpsView()');
  expect(v.campaigns[0].status).toBe('待结算');
  expect(v.campaigns[0].redeemed).toBe(336);
  // 佣金阶梯手算：前100份×10% + 中间200份×12% + 后36份×14%，每份 ¥85
  // = 85×(10+24+5.04) = 3318.4 → ¥3,318
  expect(J(g, 'groupbuyOpsCommission(336, 85, 0.10)').commission).toBe(3318);
  const settle = J(g, `groupbuyOpsSettle('${id}', {})`);
  expect(settle.ok).toBe(true);
  expect(settle.commission).toBe(3318);
  expect(cash(g)).toBe(900000 - 8000 - 3318);
  // 转会员 round(336×18%)=60 人，只进会员账一遍
  expect(settle.members).toBe(60);
  expect(ev(g, 'membTotal()')).toBe(members0 + 60);
  // 关系：佣金给足 +6、核销达预期 +3 → 59
  expect(settle.relation).toBe(59);
  // 重复结算拒绝、零副作用（不重复扣佣金、不重复入会员）
  const before = snap(g);
  expect(J(g, `groupbuyOpsSettle('${id}', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'membTotal()')).toBe(members0 + 60);
  // 复盘台账
  const v2 = J(g, 'groupbuyOpsView()');
  expect(v2.ledger.length).toBe(1);
  expect(v2.ledger[0].redeemed).toBe(336);
  expect(v2.ledger[0].commission).toBe(3318);
  expect(v2.ledger[0].members).toBe(60);
  expect(ev(g, 'groupbuyOpsHTML()')).toContain('复盘台账');
});

test('佣金压太低拒单零副作用；压低一点勉强接、关系凉、带货慢', () => {
  const g = fresh();
  signWang(g);
  const before = snap(g);
  // 王姐开口 10%，给 6%（低于七成）直接拒单
  const refused = J(g, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 5, rate: 0.06, startOffset: 1 })`);
  expect(refused.ok).toBe(false);
  expect(refused.msg).toContain('拒单');
  expect(snap(g)).toEqual(before);
  // 给 7% 勉强接：每日核销 12000×0.0035×1.15×0.7 = 33.8 → 34 份
  const pre = J(g, `groupbuyOpsPreview('wangjie', 'dish:d1', { days: 5, rate: 0.07, startOffset: 1 })`);
  expect(pre.ok).toBe(true);
  expect(pre.dailyRedeem).toBe(34);
  const open = J(g, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 5, rate: 0.07, startOffset: 1 })`);
  expect(open.ok).toBe(true);
  adv(g, 220); // 215–219 办完，核销 34×5=170
  const settle = J(g, `groupbuyOpsSettle('${open.id}', {})`);
  expect(settle.ok).toBe(true);
  expect(settle.redeemed).toBe(170);
  // 关系：佣金比开口低 3 个点 −8、核销达预期 +3 → 45
  expect(settle.relation).toBe(45);
});

test('备货不足核销打折并明说，不另扣钱；店况差同样打折', () => {
  const g = fresh();
  signWang(g);
  ev(g, `GAME.state.inventory.items = [
    ['牛肉', 10, 'kg', 1], ['青菜', 5, 'kg', 0.5], ['米线', 8, 'kg', 1.5],
    ['辣椒', 2, 'kg', 1], ['大米', 50, 'kg', 9]
  ];`);
  const prep = J(g, 'groupbuyOpsPrep()');
  expect(prep.lowItems).toBe(4);
  expect(prep.factor).toBe(0.6);
  expect(prep.note).toContain('备货跟不上');
  const open = J(g, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 3, rate: 0.10, startOffset: 1 })`);
  expect(open.ok).toBe(true);
  expect(open.msg).toContain('备货');
  adv(g, 218); // 215–217 办完：每日 round(48.3×0.6)=29 份，共 87 份
  const v = J(g, 'groupbuyOpsView()');
  expect(v.campaigns[0].redeemed).toBe(87);
  expect(v.campaigns[0].prepNote).toContain('核销打了折');
  const cashBefore = cash(g);
  const settle = J(g, `groupbuyOpsSettle('${open.id}', {})`);
  expect(settle.ok).toBe(true);
  // 只扣佣金一处：87 份全在第一档，85×87×10% = 739.5 → ¥740
  expect(settle.commission).toBe(740);
  expect(cash(g)).toBe(cashBefore - 740);
  expect(settle.msg).toContain('核销打了折');
});

test('解约与冷却：有团在跑不能解；解约后歇 14 天才能再签；档期冲突拒绝', () => {
  const g = fresh();
  signWang(g);
  const open = J(g, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 5, rate: 0.10, startOffset: 1 })`);
  expect(open.ok).toBe(true);
  // 同一位团长撞档期
  expect(J(g, `groupbuyOpsOpen('wangjie', 'dish:d2', { days: 3, rate: 0.10, startOffset: 2 })`).ok).toBe(false);
  // 有团在跑不能解约
  expect(J(g, `groupbuyOpsUnsign('wangjie', {})`).ok).toBe(false);
  adv(g, 220);
  // 待结算没结清也不能解
  expect(J(g, `groupbuyOpsUnsign('wangjie', {})`).ok).toBe(false);
  J(g, `groupbuyOpsSettle('${open.id}', {})`);
  // 上一场刚办完，档期要歇 7 天
  const gap = J(g, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 3, rate: 0.10, startOffset: 1 })`);
  expect(gap.ok).toBe(false);
  expect(gap.reason).toBe('cooldown');
  const un = J(g, `groupbuyOpsUnsign('wangjie', {})`);
  expect(un.ok).toBe(true);
  expect(un.cooldownUntil).toBe(220 + 14);
  const before = snap(g);
  expect(J(g, `groupbuyOpsSign('wangjie', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  adv(g, 234);
  expect(J(g, `groupbuyOpsSign('wangjie', {})`).ok).toBe(true);
});

test('来客增量总封顶：三场团叠满也不超 0.08；佣金单场封顶', () => {
  const g = fresh();
  ev(g, `groupbuyOpsRestore({ v: 1, seq: 9,
    leaders: { wangjie: { signed: true, signedDay: 200, untilDay: 289, relation: 80 } },
    campaigns: [1, 2, 3].map(function (i) {
      return { id: 'gb-x' + i, leaderId: 'wangjie', packageId: 'dish:d1',
        packageName: '现炒回锅肉饭团购券', packageCat: '家常菜', price: 85, rate: 0.10,
        days: 7, startDay: 214, status: '进行中', traffic: 0.05, expectedRedeem: 300, daily: [] };
    }),
    stats: {}, log: [] });`);
  // 每场 0.05、三场叠加 0.15，出口封顶 0.08（再进 abBrandTrafficFactor 共用 1.35 总封顶）
  expect(ev(g, 'groupbuyTrafficBonus(214)')).toBe(0.08);
  expect(ev(g, 'groupbuyTrafficBonus(300)')).toBe(0);
  // 佣金封顶：5000 份 × ¥200 × 25% 起远超上限，只付 ¥60,000
  const calc = J(g, 'groupbuyOpsCommission(5000, 200, 0.25)');
  expect(calc.raw).toBeGreaterThan(60000);
  expect(calc.commission).toBe(60000);
  expect(calc.capped).toBe(true);
  // 阶梯档位价有顶：谈好 25% 时后两档封在 30%
  expect(calc.rates).toEqual([0.25, 0.27, 0.29]);
  expect(J(g, 'groupbuyOpsCommission(5000, 200, 0.28)').rates).toEqual([0.28, 0.30, 0.30]);
});

test('坏档清洗与原型键防护：假团长不进账、天文数收回界内、旧档可读、存档往返', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.groupbuyops = { v: 99, seq: 'x',
    leaders: { '__proto__': { signed: true, relation: 999 },
      wangjie: { signed: true, signedDay: 200, untilDay: 289, relation: 9999, totalRedeemed: 1e12 },
      ghost: { signed: true } },
    campaigns: [
      { id: 'bad1', leaderId: '__proto__', status: '进行中', startDay: 214, days: 7, price: 85, rate: 0.1 },
      { id: 'bad2', leaderId: 'wangjie', status: '乱写的', startDay: 214, days: 99, price: 1e9, rate: 9,
        traffic: 9, daily: [{ day: 214, redeemed: 1e9 }, { day: 214, redeemed: 5 }, 'junk', null] },
      { id: 'bad2', leaderId: 'wangjie', status: '进行中', startDay: 214, days: 7, price: 85, rate: 0.1 },
      'junk', null
    ],
    stats: { redeemedTotal: -5 }, log: [{ day: 214, text: 'x'.repeat(500) }] };`);
  const v = J(g, 'groupbuyOpsView()');
  expect(v.campaigns.length + v.ledger.length).toBe(0); // 乱状态/假团长/重复的都不算在跑的团
  const wang = v.leaders.find(l => l.id === 'wangjie');
  expect(wang.relation).toBe(100);
  expect(wang.totalRedeemed).toBeLessThanOrEqual(10000000);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, 'groupbuyTrafficBonus(214)')).toBe(0);
  // 旧档没有这一格：读口照常、签约照常懒补齐
  const g2 = fresh();
  ev(g2, 'delete GAME.state.cross.groupbuyops;');
  expect(J(g2, 'groupbuyOpsView()').engaged).toBe(false);
  signWang(g2);
  const open = J(g2, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 3, rate: 0.10, startOffset: 1 })`);
  expect(open.ok).toBe(true);
  // 存档往返：克隆恢复后活动还在；传 undefined 删残留
  const saved = ev(g2, 'JSON.stringify(GAME.state.cross.groupbuyops)');
  const g3 = fresh();
  ev(g3, `groupbuyOpsRestore(JSON.parse(${JSON.stringify(saved)}));`);
  const v3 = J(g3, 'groupbuyOpsView()');
  expect(v3.campaigns.length).toBe(1);
  expect(v3.leaders.find(l => l.id === 'wangjie').signed).toBe(true);
  ev(g3, 'groupbuyOpsRestore(undefined);');
  expect(ev(g3, 'GAME.state.cross.groupbuyops')).toBeUndefined();
  expect(ev(g3, 'groupbuyTrafficBonus(215)')).toBe(0);
});

test('界面选中不只靠颜色：已选带对勾与 aria-pressed，按钮可签约开团结算', () => {
  const g = fresh();
  signWang(g);
  const html = ev(g, 'groupbuyOpsHTML()');
  expect(html).toContain('✓ 已选她开团');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain('✓ 已选：');
  expect(html).toContain('data-gb-act="open"');
  expect(html).toContain('佣金');
  expect(html).toContain('年');
  expect(html).toContain('月');
  // mount 自带重画绑定（假元素验不抛错、内容摆上）
  ev(g, `var box = { innerHTML: '', querySelectorAll: function () { return []; } };
    var card = { innerHTML: '', querySelector: function () { return box; } };
    var el = { innerHTML: '', appendChild: function (c) { el.card = c; } };
    var _doc = document; document = { createElement: function () { return card; } };
    try { groupbuyOpsMount(el, { id: 'mkt' }); } finally { document = _doc; }
    if (box.innerHTML.indexOf('社区团长') < 0) throw new Error('mount 没摆上内容');`);
});

test('关系凉透拒单：关系低于 30 分开不了团，零副作用', () => {
  const g = fresh();
  signWang(g);
  ev(g, 'GAME.state.cross.groupbuyops.leaders.wangjie.relation = 20;');
  const before = snap(g);
  const r = J(g, `groupbuyOpsOpen('wangjie', 'dish:d1', { days: 5, rate: 0.13, startOffset: 1 })`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('拒单');
  expect(snap(g)).toEqual(before);
});
