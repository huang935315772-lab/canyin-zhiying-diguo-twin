/* v2.84 收 v2.83 遗留两项：
 * ① 迎检演练（手动请第三方 ¥3,000，cross.js qaFlyInspect）进大事
 *    聚合口径，与 v2.83 手动巡检费同走 'invest' 一类——满线先上会、
 *    退居二线亲手拍板、近 30 天同类聚合、被拦零副作用、付款失败
 *    撤凭据成功销账；监管飞检自动上门不入门。
 * ② 供应商审核自动开关补界面钮：既有状态/逻辑（kitchen v248
 *    autoAudit + kitchenSetSupplierAuditAuto + 到期自动派人）早已在，
 *    中央厨房供应商页「供应商审核眼下怎样」卡此前只摆状态文字，
 *    现补可点开关钮，状态明示、切换真生效、旧档兼容、默认零变化。
 * 加载方式同 v283-inspect-gate / v283-legacy。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const CROSS_SRC = fs.readFileSync(path.join(SB, 'cross.js'), 'utf8');
const KITCHEN_SRC = fs.readFileSync(path.join(SB, 'kitchen', 'kitchen.js'), 'utf8');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const cash = g => ev(g, 'GAME.state.money.cash');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

/* 大事门桩同 v283：满 ¥500,000（含近30天同类聚合）未亲手确认就拦，
 * 放行才记这一笔进同类账；commit/rollback 只计数验凭据走向。 */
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
function qaGame(cashAmt = 500000) {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = ${cashAmt};`);
  return g;
}

/* ---- ① 迎检演练进聚合口径 ---- */
test('迎检演练进聚合账：一家一家请也累计，成功销账', () => {
  const g = qaGame();
  installGate(g, 0);
  const cash0 = cash(g);
  ev(g, `GAME.state.stores.list.push({ id: 9902, name: '行无疆·广州2店', city: '广州',
    health: 88, status: '营业中' });`);
  const ids = J(g, 'GAME.state.stores.list.map(s => s.id)');
  const r = J(g, `qaFlyInspect(${JSON.stringify(ids[0])})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(3000);
  expect(r.record.kind).toBe('迎检演练');
  expect(ev(g, '__gateCalls')).toEqual([['invest', 3000]]);
  expect(ev(g, '__gateSum')).toBe(3000);
  expect(ev(g, '__gateCommit')).toBe(1);
  expect(cash(g)).toBe(cash0 - 3000);
  // 拆开再请第二家：同类账接着累计，绕不过去
  const r2 = J(g, 'qaFlyInspect(9902)');
  expect(r2.ok).toBe(true);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 3000], ['invest', 3000]]);
  expect(ev(g, '__gateSum')).toBe(6000);
  expect(ev(g, '__gateCommit')).toBe(2);
  expect(cash(g)).toBe(cash0 - 6000);
});

test('迎检演练聚合满线：未亲手确认整笔拦下零副作用，确认后才请', () => {
  const g = qaGame();
  installGate(g, 498000); // 近30天同类已办49.8万，再请3000满线
  const cash0 = cash(g);
  const status0 = J(g, 'GAME.state.stores.list.map(s => s.status)');
  const r = J(g, 'qaFlyInspect()');
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBe(true);
  expect(r.reason).toContain('亲自拍板');
  expect(r.cost).toBe(3000);
  expect(ev(g, '__gateCalls')).toEqual([['invest', 3000]]);
  expect(ev(g, '__gateSum')).toBe(498000); // 被拦不记账
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'qaStats()').flyCount).toBe(0); // 没落迎检记录
  expect(J(g, 'qaIssues()').length).toBe(0); // 没下问题单
  expect(J(g, 'GAME.state.stores.list.map(s => s.status)')).toEqual(status0);
  // 被拦没留记录，亲手确认后同一天照常能请（opts 也可直接作第一参）
  const r2 = J(g, 'qaFlyInspect({ founderConfirmed: true })');
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 3000);
  expect(J(g, 'qaStats()').flyCount).toBe(1);
  expect(ev(g, '__gateCommit')).toBe(1);
});

test('迎检演练董事会没过：亲手确认也请不了，reason 明说先上会', () => {
  const g = qaGame();
  installBoardGate(g);
  const cash0 = cash(g);
  const r = J(g, 'qaFlyInspect(null, { founderConfirmed: true })');
  expect(r.ok).toBe(false);
  expect(r.needFounderConfirm).toBeFalsy();
  expect(r.blockedBy).toEqual(['board']);
  expect(r.reason).toContain('上董事会表决');
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'qaStats()').flyCount).toBe(0);
  expect(J(g, 'qaIssues()').length).toBe(0);
  expect(ev(g, '__gateCommit')).toBe(0);
});

test('迎检演练付款失败：撤凭据、不落记录不动钱', () => {
  const g = qaGame();
  installGate(g, 0);
  ev(g, 'GAME.mut.money.spend = function () { return false; };');
  const cash0 = cash(g);
  const r = J(g, 'qaFlyInspect()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(ev(g, '__gateCalls')).toEqual([['invest', 3000]]);
  expect(ev(g, '__gateRollback')).toBe(1);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
  expect(J(g, 'qaStats()').flyCount).toBe(0);
});

test('监管飞检自动上门不进聚合：满线也照常查、不花钱不卡日推进', () => {
  const g = qaGame();
  installGate(g, 999999); // 聚合早已满线，自动飞检也不该被卡
  ev(g, 'qaState(true).lastFlyDay = gDay - 100;');
  const cash0 = cash(g);
  const out = J(g, 'qaTick()');
  expect(out.fly).toBeTruthy();
  expect(out.fly.kind).toBe('飞检');
  expect(ev(g, '__gateCalls')).toEqual([]);
  expect(ev(g, '__gateCommit')).toBe(0);
  expect(cash(g)).toBe(cash0);
});

test('界面文案明说大事门：迎检演练确认话里写清亲手拍板', () => {
  expect(CROSS_SRC).toContain('你确认亲手拍板请第三方迎检演练吗');
});

/* ---- ② 供应商审核自动开关界面钮 ---- */
function kitchenGame() {
  const g = createGame(); load(g, 'geobase.js'); load(g, 'kitchen/kitchen.js');
  ev(g, 'GAME.state.money.cash = 5000000;');
  return g;
}
/* 假 body：只给开关钮留点击入口，其余选择器一律空 */
function supplyBody() {
  const btn = { dataset: { ksauditauto: '1' }, _fn: null,
    addEventListener(t, fn) { if (t === 'click') this._fn = fn; } };
  const body = { innerHTML: '', querySelector: () => null,
    querySelectorAll: sel => (sel === '[data-ksauditauto]' ? [btn] : []) };
  return { body, btn };
}

test('供应商审核开关钮：默认关、状态明示、钮上写清改成什么', () => {
  const g = kitchenGame();
  const cash0 = cash(g);
  const { body } = supplyBody(); put(g, '__body', body);
  ev(g, 'kitchenTabSupply(__body, null, null, null)');
  expect(body.innerHTML).toContain('供应商审核眼下怎样');
  expect(body.innerHTML).toContain('只提醒你，派不派人你说了算');
  expect(body.innerHTML).toContain('data-ksauditauto="1"');
  expect(body.innerHTML).toContain('改成到期自动派人去查');
  expect(ev(g, 'kitchenQualityOverview().autoAudit')).toBe(false);
  expect(cash(g)).toBe(cash0); // 只看不点，默认零变化
});

test('供应商审核开关钮：点开真生效、再点关回来，界面状态跟着翻', () => {
  const g = kitchenGame();
  const { body, btn } = supplyBody(); put(g, '__body', body);
  ev(g, 'kitchenTabSupply(__body, null, null, null)');
  expect(btn._fn).toBeTypeOf('function');
  btn.dataset.ksauditauto = '1'; btn._fn(); // 点「改成到期自动派人去查」
  expect(ev(g, 'kitchenQualityOverview().autoAudit')).toBe(true);
  ev(g, 'kitchenTabSupply(__body, null, null, null)');
  expect(body.innerHTML).toContain('自动派人去厂里查，费用照实扣，不用每次点');
  expect(body.innerHTML).toContain('data-ksauditauto="0"');
  expect(body.innerHTML).toContain('改成到期只提醒');
  btn.dataset.ksauditauto = '0'; btn._fn(); // 点「改成到期只提醒」
  expect(ev(g, 'kitchenQualityOverview().autoAudit')).toBe(false);
  ev(g, 'kitchenTabSupply(__body, null, null, null)');
  expect(body.innerHTML).toContain('只提醒你，派不派人你说了算');
  expect(body.innerHTML).toContain('data-ksauditauto="1"');
});

test('供应商审核开关真生效：开了到期自动派人真扣费，关着只提醒不扣', () => {
  // 开：第一家到期，日界自动派人，审核费 ¥4,000 真扣、流水真落
  const g = kitchenGame();
  ev(g, `kitchenSupplierAudits();
    var v = kitchenState().v248, day = kitchenDay();
    Object.keys(v.supAudit).forEach(function (id, i) {
      v.supAudit[id].nextDueDay = i === 0 ? day : day + 60;
    });
    v._day = day - 1;
    kitchenSetSupplierAuditAuto(true);`);
  const supId = ev(g, 'kitchenState().suppliers[0].id');
  const cash0 = cash(g);
  ev(g, 'qualityV248Tick(kitchenDay())');
  expect(cash(g)).toBe(cash0 - 4000);
  const audits = J(g, 'kitchenState().v248.audits');
  expect(audits.length).toBe(1);
  expect(audits[0].supId).toBe(supId);
  expect(audits[0].mode).toBe('定期');
  // 关：同样的到期，只提醒，钱不动、没有审核流水
  const g2 = kitchenGame();
  ev(g2, `kitchenSupplierAudits();
    var v = kitchenState().v248, day = kitchenDay();
    Object.keys(v.supAudit).forEach(function (id, i) {
      v.supAudit[id].nextDueDay = i === 0 ? day : day + 60;
    });
    v._day = day - 1;`);
  const cash2 = cash(g2);
  ev(g2, 'qualityV248Tick(kitchenDay())');
  expect(cash(g2)).toBe(cash2);
  expect(J(g2, 'kitchenState().v248.audits').length).toBe(0);
  expect(ev(g2, 'kitchenQualityOverview().autoAudit')).toBe(false);
});

test('供应商审核开关旧档兼容：没这个键/坏值都按关算，钮照常能开', () => {
  const g = kitchenGame();
  ev(g, 'kitchenSupplierAudits(); delete kitchenState().v248.autoAudit;');
  expect(ev(g, 'kitchenQualityOverview().autoAudit')).toBe(false);
  const { body, btn } = supplyBody(); put(g, '__body', body);
  ev(g, 'kitchenTabSupply(__body, null, null, null)');
  expect(body.innerHTML).toContain('只提醒你，派不派人你说了算');
  expect(body.innerHTML).toContain('data-ksauditauto="1"');
  btn.dataset.ksauditauto = '1'; btn._fn();
  expect(ev(g, 'kitchenQualityOverview().autoAudit')).toBe(true);
  // 坏值（旧档写串了）同样自愈回关，不误开
  ev(g, "kitchenState().v248.autoAudit = 'yes';");
  expect(ev(g, 'kitchenQualityOverview().autoAudit')).toBe(false);
  expect(KITCHEN_SRC).toContain('data-ksauditauto');
});
