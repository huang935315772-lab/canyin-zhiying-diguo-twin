/* v2.91 补 v2.89 遗留：三活动现金大事聚合门。
 * 单店老客答谢周（v2.86）/员工家属日（v2.87）/社区试吃日
 * （v2.88）的开办现金此前未进大事聚合，拆到多家店一家
 * 一家办可绕大事线。现与品牌现金出口（v2.82）、手动巡
 * 检费（v2.83）、迎检演练费（v2.84）同走 'invest' 一类：
 * 满线先上董事会表决、退居二线亲手拍板、近 30 天同类
 * 聚合、被拦整笔零副作用（不扣钱不落记录不动满意度）、
 * 付款失败撤凭据、成功销账；日推进结算不入门不卡推进；
 * 确认框明说规矩。加载方式同 v284/v286。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SO_SRC = fs.readFileSync(path.join(SB, 'storeops', 'storeops.js'), 'utf8');
const cash = g => ev(g, 'GAME.state.money.cash');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function seedStores(g) {
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·上海1店', city: '上海', mgr: '赵明轩', area: 260, seats: 80,
      health: 92, rating: 4.6, status: '营业中', cert: '齐全', revenue: 6200 },
    { id: 2, name: '行无疆·广州1店', city: '广州', mgr: '马俊杰', area: 180, seats: 60,
      health: 88, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5800 },
    { id: 3, name: '行无疆·北京1店', city: '北京', mgr: '何丽娜', area: 160, seats: 50,
      health: 86, rating: 4.5, status: '营业中', cert: '齐全', revenue: 5000 },
  ];
  GAME.state.sim2.emp3 = { staff: { 1: [
    { id: 'e1', role: 'manager', satisfaction: 72, fatigue: 30 },
    { id: 'e2', role: 'server', satisfaction: 70, fatigue: 40 },
  ], 2: [ { id: 'e4', role: 'server', satisfaction: 75, fatigue: 25 } ],
     3: [ { id: 'e5', role: 'server', satisfaction: 74, fatigue: 25 } ] } };`);
}
function richGame() {
  const g = createGame();
  runInContext(SO_SRC, g, { filename: 'storeops.js' });
  seedStores(g);
  ev(g, 'GAME.mut.money.earn(1000000, "三活动大事门深测注资")');
  return g;
}
/* 大事门桩同 v284：满 ¥500,000（含近30天同类聚合）未亲手
 * 确认就拦，放行才记这一笔进同类账；commit/rollback 计数。 */
function installGate(g, sum = 0) {
  ev(g, `globalThis.__gateCalls = []; globalThis.__gateSum = ${sum};
    globalThis.__gateCommit = 0; globalThis.__gateRollback = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      __gateCalls.push([kind, amt]);
      if (__gateSum + amt >= 500000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          blockedBy: ['founder'], majorKind: kind, amountYuan: amt,
          aggregated: true, windowSumYuan: __gateSum, totalYuan: __gateSum + amt,
          reason: '这阵子同类事加起来已满线，这件大事得等老板亲自拍板' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () { __gateCommit++; };
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };`);
}
function installBoardGate(g) {
  ev(g, `globalThis.__gateCalls = []; globalThis.__gateCommit = 0; globalThis.__gateRollback = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      __gateCalls.push([kind, amt]);
      return { ok: false, blockedBy: ['board'], majorKind: kind, amountYuan: amt,
        reason: '这阵子同类事加起来已满线，是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' };
    };
    globalThis.governanceMajorGateCommit = function () { __gateCommit++; };
    globalThis.governanceMajorGateRollback = function () { __gateRollback++; };`);
}
/* 三活动：开办入口 / 状态键 / 1 号店简单办花费
 * （80 座：答谢 1500+1600→3500，家属 1200+1600→3000，
 * 试吃 1000+1200→2500） */
const ACTS = [
  { name: '老客答谢周', start: 'storeThanksStart', key: 'thanks', cost: 3500 },
  { name: '员工家属日', start: 'storeKinStart', key: 'kin', cost: 3000 },
  { name: '社区试吃日', start: 'storeTasteStart', key: 'taste', cost: 2500 },
];

test('未满线照常办：三活动拆到多家店也进同一聚合账累计、成功销账', () => {
  const g = richGame();
  installGate(g, 0);
  const cash0 = cash(g);
  // 答谢周 1 号店简单办 ¥3,500、家属日 2 号店简单办 ¥2,500
  // （60 座 1200+1200→2500）、试吃日 3 号店简单办 ¥2,000
  // （50 座 1000+750→2000）：换店换活动也同一本账累计
  expect(ev(g, "storeThanksStart(1, 'simple').ok")).toBe(true);
  expect(ev(g, "storeKinStart(2, 'simple').ok")).toBe(true);
  expect(ev(g, "storeTasteStart(3, 'simple').ok")).toBe(true);
  expect(J(g, '__gateCalls')).toEqual(
    [['invest', 3500], ['invest', 2500], ['invest', 2000]]);
  expect(ev(g, '__gateSum')).toBe(8000);
  expect(ev(g, '__gateCommit')).toBe(3);
  expect(ev(g, '__gateRollback')).toBe(0);
  expect(cash(g)).toBe(cash0 - 8000);
  expect(ev(g, '!!GAME.state.storeops.thanks.active[1]')).toBe(true);
  expect(ev(g, '!!GAME.state.storeops.kin.active[2]')).toBe(true);
  expect(ev(g, '!!GAME.state.storeops.taste.active[3]')).toBe(true);
});

test('聚合累计拆单绕不过：前面办的加这一笔满线，下一场就拦', () => {
  const g = richGame();
  installGate(g, 495000); // 近30天同类已办 49.5 万
  const cash0 = cash(g);
  // 先办试吃 ¥2,500：495000+2500 未满线，照常办并记账
  expect(ev(g, "storeTasteStart(1, 'simple').ok")).toBe(true);
  expect(ev(g, '__gateSum')).toBe(497500);
  // 再拆到 2 号店办答谢 ¥3,000（60 座 1500+1200→3000）：
  // 497500+3000 满线，拆店也绕不过，整笔拦下
  const r = ev(g, "storeThanksStart(2, 'simple')");
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(r.aggregated).toBe(true);
  expect(r.windowSumYuan).toBe(497500);
  expect(r.totalYuan).toBe(500500);
  expect(ev(g, '__gateSum')).toBe(497500); // 被拦不记账
  expect(cash(g)).toBe(cash0 - 2500); // 只扣了办成的那场
  expect(ev(g, 'GAME.state.storeops.thanks')).toBeFalsy(); // 没落记录
  expect(ev(g, '__gateCommit')).toBe(1);
});

for (const act of ACTS) {
  test(`${act.name}聚合满线：未亲手确认整笔拦下零副作用，确认后照常办`, () => {
    const g = richGame();
    installGate(g, 500000 - act.cost); // 加这一笔正好满线
    const cash0 = cash(g);
    const sat0 = ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction');
    const r = ev(g, `${act.start}(1, 'simple')`);
    expect(r.ok).toBe(false);
    expect(r.needFounderConfirm).toBe(true);
    expect(r.reason).toContain('亲自拍板');
    expect(r.cost).toBe(act.cost);
    expect(r.plan.cost).toBe(act.cost);
    expect(J(g, '__gateCalls')).toEqual([['invest', act.cost]]);
    expect(ev(g, '__gateSum')).toBe(500000 - act.cost); // 被拦不记账
    expect(ev(g, '__gateCommit')).toBe(0);
    expect(cash(g)).toBe(cash0); // 不扣钱
    expect(ev(g, 'GAME.state.storeops')).toBeFalsy(); // 不落记录、不建档
    expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(sat0);
    expect(ev(g, 'storeOpsTrafficFactor(GAME.state.stores.list[0], 214)')).toBe(1);
    // 被拦没留记录/没进冷却，亲手确认后同一天照常能办
    const r2 = ev(g, `${act.start}(1, 'simple', { founderConfirmed: true })`);
    expect(r2.ok).toBe(true);
    expect(cash(g)).toBe(cash0 - act.cost);
    expect(ev(g, `!!GAME.state.storeops.${act.key}.active[1]`)).toBe(true);
    expect(ev(g, '__gateCommit')).toBe(1);
    expect(ev(g, '__gateSum')).toBe(500000);
  });

  test(`${act.name}董事会没过：亲手确认也办不了，reason 明说先上会`, () => {
    const g = richGame();
    installBoardGate(g);
    const cash0 = cash(g);
    const r = ev(g, `${act.start}(1, 'simple', { founderConfirmed: true })`);
    expect(r.ok).toBe(false);
    expect(r.needFounderConfirm).toBeFalsy();
    expect(r.blockedBy).toEqual(['board']);
    expect(r.reason).toContain('上董事会表决');
    expect(cash(g)).toBe(cash0);
    expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
    expect(ev(g, '__gateCommit')).toBe(0);
  });

  test(`${act.name}付款失败：撤凭据、不落记录不动钱`, () => {
    const g = richGame();
    installGate(g, 0);
    ev(g, 'GAME.mut.money.spend = function () { return false; };');
    const cash0 = cash(g);
    const sat0 = ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction');
    const r = ev(g, `${act.start}(1, 'simple')`);
    expect(r.ok).toBe(false);
    expect(r.reason).toContain('没能办成');
    expect(J(g, '__gateCalls')).toEqual([['invest', act.cost]]);
    expect(ev(g, '__gateRollback')).toBe(1);
    expect(ev(g, '__gateCommit')).toBe(0);
    expect(cash(g)).toBe(cash0);
    expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
    expect(ev(g, 'GAME.state.sim2.emp3.staff[1][0].satisfaction')).toBe(sat0);
  });
}

test('预检与看详情不入门：只看不办不记账、不建档不动钱', () => {
  const g = richGame();
  installGate(g, 999999); // 聚合早已满线，只看也不该被卡/记账
  const cash0 = cash(g);
  ev(g, "storeThanksPlan(1, 'simple'); storeKinPlan(1, 'simple');" +
    "storeTastePlan(1, 'simple'); storeOpsDetailHTML(GAME.state.stores.list[0]);");
  expect(J(g, '__gateCalls')).toEqual([]);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.storeops')).toBeFalsy();
});

test('日推进结算不入门：满线也照常收场，不卡推进不另扣钱', () => {
  const g = richGame();
  // 先在没装大事门时办起答谢周（开局口径），再装满线门推日子
  expect(ev(g, "storeThanksStart(1, 'simple').ok")).toBe(true);
  installGate(g, 999999);
  const cash0 = cash(g);
  ev(g, 'GAME.state.time.day = 221; storeOpsDayTick(221);'); // 答谢完次日收场
  expect(J(g, '__gateCalls')).toEqual([]);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(ev(g, 'GAME.state.storeops.thanks.history.length')).toBe(1);
  expect(ev(g, 'Object.keys(GAME.state.storeops.thanks.active).length')).toBe(0);
  expect(cash(g)).toBe(cash0); // 日结不花开办这笔钱
});

test('开局零变化与旧档可读：没立董事会没退居二线照旧办', () => {
  const g = richGame(); // 不装大事门：判定口不在场
  const cash0 = cash(g);
  expect(ev(g, "storeThanksStart(1, 'simple').ok")).toBe(true);
  expect(cash(g)).toBe(cash0 - 3500);
  // 旧档：storeops 只有半截状态、没有三活动字段，照常办
  const g2 = richGame();
  ev(g2, 'GAME.state.storeops = { seq: 3 };');
  expect(ev(g2, "storeKinStart(1, 'simple').ok")).toBe(true);
  expect(ev(g2, "storeTasteStart(2, 'simple').ok")).toBe(true);
  expect(ev(g2, '!!GAME.state.storeops.kin.active[1]')).toBe(true);
  expect(ev(g2, '!!GAME.state.storeops.taste.active[2]')).toBe(true);
});

test('确认框明说规矩：三活动都写清满线先上会、亲手拍板、拆店累计', () => {
  expect(SO_SRC).toContain('规矩先说清：这笔钱和近 30 天同类投入加起来满大事线，要先上董事会表决通过才能办');
  expect(SO_SRC).toContain('退居二线时得你亲手拍板。拆到多家店一家一家办也累计，绕不过去');
  expect(SO_SRC).toContain('你确认亲手拍板办这场老客答谢周吗');
  expect(SO_SRC).toContain('你确认亲手拍板办这场员工家属日吗');
  expect(SO_SRC).toContain('你确认亲手拍板办这场社区试吃日吗');
});
