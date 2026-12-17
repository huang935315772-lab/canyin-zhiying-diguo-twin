/* v3.18 A 组 · 订单农业合作基地签约（供应链中心）。
 * 签约预付定金真扣公司现金、过大额聚合门、被拦零副作用；
 * 签约期内核心食材按锁价只经 dishUnitCost 一处进菜品毛利
 * （进货价不改、防双计，省幅封顶一成半，市价跌破锁价照付）；
 * 产地极端天气减产日锁价失效、补货贵一成半并明说；到期退
 * 定金、可续约、提前解约扣违约金。开局零变化，坏数据清洗，
 * 原型键防护，文案只写游戏世界的事。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/;
function fresh() {
  const g = createGame();
  load(g, 'dyncity.js');
  load(g, 'dish/dishes.js');
  ev(g, `GAME.state.inventory.items = [
    ['五花肉（冷鲜）','1,240 斤','186 斤',6.7,'正常'],
    ['鸡蛋','3,860 枚','920 枚',4.2,'正常'],
    ['面粉（高筋）','680 斤','210 斤',3.2,'偏低'],
    ['青菜（时令）','390 斤','260 斤',1.5,'告急'],
    ['冻品虾仁','160 斤','34 斤',4.7,'正常']];`);
  return g;
}
const farmRow = (g, id) => J(g, 'scmOpsInfo()').farm.rows.find(r => r.id === id);

test('开局零变化：只看基地台账不扣钱、不改每份菜的食材钱', () => {
  const g = fresh();
  const cash0 = cash(g);
  const cost0 = ev(g, `dishUnitCost({ recipe: [{ inv: '五花肉（冷鲜）', qty: 0.3 },
    { inv: '青菜（时令）', qty: 0.2 }] }, GAME.state.time.day)`);
  const info = J(g, 'scmOpsInfo()');
  expect(info.farm.rows).toHaveLength(5);
  expect(info.farm.signed).toBe(0);
  expect(info.farm.depositHeld).toBe(0);
  expect(info.farm.rows.every(r => r.state === '未签约' && r.canSign)).toBe(true);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, `dishUnitCost({ recipe: [{ inv: '五花肉（冷鲜）', qty: 0.3 },
    { inv: '青菜（时令）', qty: 0.2 }] }, GAME.state.time.day)`)).toBe(cost0);
  expect(ev(g, `scmFarmPriceView('五花肉（冷鲜）', GAME.state.time.day, 20)`)).toBeNull();
  const html = ev(g, 'scmOpsHTML()');
  expect(html).toContain('订单农业合作基地');
  expect(html).toContain('签约交定金');
  expect(html).toContain('今天市价');
  expect(html).toContain('data-scmfarm-sign="farm-pork"');
  expect(html).not.toMatch(ARCH);
});

test('签约真扣定金，锁价只经每份菜的食材钱一处进毛利、省幅封顶', () => {
  const g = fresh();
  ev(g, `var _mkt = { '五花肉（冷鲜）': 20 };
    dishInvUnitPrice = function (inv) { return _mkt[inv] || 3.2; };`);
  const cash0 = cash(g);
  const r = J(g, `scmFarmSign('farm-pork')`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^HT-\d{8}-\d{3}$/);
  expect(r.lockedPrice).toBe(18.4); // 市价 20 便宜 8% 锁死
  expect(cash(g)).toBe(cash0 - 30000);
  const dish = `{ recipe: [{ inv: '五花肉（冷鲜）', qty: 1 },
    { inv: '大米（东北）', qty: 1 }] }`;
  expect(ev(g, `dishUnitCost(${dish}, GAME.state.time.day)`)).toBe(21.6);
  // 市价小涨：照锁价，波动被锁住
  ev(g, `_mkt['五花肉（冷鲜）'] = 21;`);
  expect(ev(g, `dishUnitCost(${dish}, GAME.state.time.day)`)).toBe(21.6);
  // 市价暴涨：至多比市价省一成半（30 的八成半 = 25.5），不暴利
  ev(g, `_mkt['五花肉（冷鲜）'] = 30;`);
  expect(ev(g, `dishUnitCost(${dish}, GAME.state.time.day)`)).toBe(28.7);
  // 市价跌破锁价：照锁价付，锁波动的代价明说在台账里
  ev(g, `_mkt['五花肉（冷鲜）'] = 15;`);
  expect(ev(g, `dishUnitCost(${dish}, GAME.state.time.day)`)).toBe(21.6);
  expect(farmRow(g, 'farm-pork').note).toContain('跌到锁价下面');
  // 进货价不另改：同一笔便宜不算两遍
  expect(ev(g, `dishInvUnitPrice('五花肉（冷鲜）')`)).toBe(15);
  // 重复签约拒绝、零副作用
  const before = J(g, `({ cash: GAME.state.money.cash,
    farm: GAME.state.inventory.scmOps.farm })`);
  expect(ev(g, `scmFarmSign('farm-pork').ok`)).toBe(false);
  expect(J(g, `({ cash: GAME.state.money.cash,
    farm: GAME.state.inventory.scmOps.farm })`)).toEqual(before);
  // 源码对账：锁价只在 dishUnitCost 一处被读进成本
  const dishes = fs.readFileSync(path.join(SB, 'dish/dishes.js'), 'utf8');
  expect(dishes.match(/scmFarmPriceView\(/g)).toHaveLength(1);
  const html = ev(g, 'scmOpsHTML()');
  expect(html).toContain('锁价 ¥18.4/斤');
  expect(html).toContain('今天市价 ¥15/斤');
  expect(html).toContain('data-scmfarm-terminate="farm-pork"');
  expect(html).toContain('违约金');
  expect(html).not.toMatch(ARCH);
});

test('大额聚合门：拆开签也加起来算，被拦一分不动，确认才办', () => {
  const g = fresh();
  ev(g, `globalThis.__gateSum = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      if (__gateSum + amt >= 10000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          aggregated: __gateSum > 0, windowSumYuan: __gateSum,
          totalYuan: __gateSum + amt, amountYuan: amt,
          reason: '近来同类投入加起来满了要你亲手拍板的那条线。确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () {};
    globalThis.governanceMajorGateRollback = function () {};`);
  const cash0 = cash(g);
  expect(J(g, `scmFarmSign('farm-veg')`).ok).toBe(true); // 定金 8000，先过
  expect(cash(g)).toBe(cash0 - 8000);
  const blocked = J(g, `scmFarmSign('farm-egg')`); // 再签 12000，聚合满线
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.aggregated).toBe(true);
  expect(cash(g)).toBe(cash0 - 8000);
  expect(farmRow(g, 'farm-egg').state).toBe('未签约');
  expect(J(g, `scmFarmSign('farm-egg', { founderConfirmed: true })`).ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 20000);
  expect(farmRow(g, 'farm-egg').state).not.toBe('未签约');
});

test('现金不够交定金整笔不办；乱传参数拒绝零副作用', () => {
  const g = fresh();
  J(g, 'scmOpsInfo()');
  ev(g, 'GAME.state.money.cash = 5000;');
  const before = J(g, 'GAME.state.inventory.scmOps.farm');
  const r = J(g, `scmFarmSign('farm-pork')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toContain('现金不够');
  expect(cash(g)).toBe(5000);
  expect(J(g, 'GAME.state.inventory.scmOps.farm')).toEqual(before);
  for (const code of [`scmFarmSign(123)`, `scmFarmSign(null)`,
    `scmFarmSign('不存在')`, `scmFarmSign('farm-veg', 'yes')`,
    `scmFarmRenew('farm-veg')`, `scmFarmTerminate('farm-veg')`,
    `scmFarmRenew(null)`, `scmFarmTerminate(42)`]) {
    expect(ev(g, `${code}.ok`), code).toBe(false);
  }
  expect(cash(g)).toBe(5000);
  expect(J(g, 'GAME.state.inventory.scmOps.farm')).toEqual(before);
});

test('产地极端天气减产：锁价失效、补货贵一成半、明说且只记一笔', () => {
  const g = fresh();
  // 找广州下一个伤产日（暴雨/高温），提前五天签约覆盖它
  const hurtDay = ev(g, `(function () {
    for (var d = GAME.state.time.day + 10; d < GAME.state.time.day + 400; d++) {
      var w = DynCity.wxForecast(d, { city: '广州' });
      if (w === 'storm' || w === 'heat') return d;
    }
    return -1;
  })()`);
  expect(hurtDay).toBeGreaterThan(0);
  ev(g, `GAME.state.time.day = ${hurtDay - 5};
    var _mkt = { '五花肉（冷鲜）': 20 };
    dishInvUnitPrice = function (inv) { return _mkt[inv] || 3.2; };`);
  expect(J(g, `scmFarmSign('farm-pork')`).ok).toBe(true);
  const dish = `{ recipe: [{ inv: '五花肉（冷鲜）', qty: 1 }] }`;
  expect(ev(g, `dishUnitCost(${dish}, GAME.state.time.day)`)).toBe(18.4);
  ev(g, `GAME.state.time.day = ${hurtDay};`);
  const view = J(g, `scmFarmPriceView('五花肉（冷鲜）', GAME.state.time.day, 20)`);
  expect(view.shortage).toBe(true);
  expect(view.effPrice).toBe(23); // 市价 20 加一成半补货
  expect(ev(g, `dishUnitCost(${dish}, GAME.state.time.day)`)).toBe(23);
  const row = farmRow(g, 'farm-pork');
  expect(row.state).toBe('基地减产');
  expect(row.note).toContain('锁价');
  expect(row.note).toContain('失效');
  expect(row.note).toContain('加一成半');
  const tick1 = J(g, 'scmOpsTick()');
  expect(tick1.farmShortage).toContain('farm-pork');
  const ledgerN = ev(g, 'GAME.state.inventory.scmOps.ledger.length');
  J(g, 'scmOpsTick()'); // 同一天不重复记
  expect(ev(g, 'GAME.state.inventory.scmOps.ledger.length')).toBe(ledgerN);
  expect(ev(g, 'scmOpsHTML()')).toContain('基地减产');
  // 天气过去锁价照常
  const calmDay = ev(g, `(function () {
    for (var d = ${hurtDay} + 1; d < ${hurtDay} + 30; d++) {
      var w = DynCity.wxForecast(d, { city: '广州' });
      if (w !== 'storm' && w !== 'heat') return d;
    }
    return -1;
  })()`);
  ev(g, `GAME.state.time.day = ${calmDay};`);
  expect(ev(g, `dishUnitCost(${dish}, GAME.state.time.day)`)).toBe(18.4);
});

test('到期退定金不重复退；临近到期可续约重锁；提前解约扣违约金', () => {
  const g = fresh();
  ev(g, `var _mkt = { '青菜（时令）': 5 };
    dishInvUnitPrice = function (inv) { return _mkt[inv] || 3.2; };`);
  const cash0 = cash(g);
  const r = J(g, `scmFarmSign('farm-veg')`);
  expect(r.ok).toBe(true);
  expect(r.lockedPrice).toBe(4.5);
  expect(cash(g)).toBe(cash0 - 8000);
  // 还早不能续
  expect(ev(g, `scmFarmRenew('farm-veg').ok`)).toBe(false);
  // 到期后锁价失效，推进时定金全额退回且只退一次
  ev(g, `GAME.state.time.day = ${r.endDay + 1};`);
  expect(ev(g, `scmFarmPriceView('青菜（时令）', GAME.state.time.day, 5)`)).toBeNull();
  expect(farmRow(g, 'farm-veg').state).toBe('到期等退定金');
  expect(J(g, 'scmOpsTick()').farmExpired).toContain('farm-veg');
  expect(cash(g)).toBe(cash0);
  J(g, 'scmOpsTick()');
  expect(cash(g)).toBe(cash0);
  expect(farmRow(g, 'farm-veg').state).toBe('未签约');
  // 重新签约后临近到期续约：定金滚存不扣钱，按当天市价重锁、期限顺延
  const r2 = J(g, `scmFarmSign('farm-veg')`);
  expect(r2.ok).toBe(true);
  ev(g, `GAME.state.time.day = ${r2.endDay - 10}; _mkt['青菜（时令）'] = 6;`);
  const cashBeforeRenew = cash(g);
  const renew = J(g, `scmFarmRenew('farm-veg')`);
  expect(renew.ok).toBe(true);
  expect(renew.lockedPrice).toBe(5.4);
  expect(renew.endDay).toBe(r2.endDay + 60);
  expect(cash(g)).toBe(cashBeforeRenew);
  // 提前解约：扣定金两成违约金 1600，余 6400 退回，锁价随之失效
  const term = J(g, `scmFarmTerminate('farm-veg')`);
  expect(term.ok).toBe(true);
  expect(term.penalty).toBe(1600);
  expect(term.refund).toBe(6400);
  expect(cash(g)).toBe(cashBeforeRenew + 6400);
  expect(farmRow(g, 'farm-veg').state).toBe('未签约');
  expect(ev(g, `scmFarmPriceView('青菜（时令）', GAME.state.time.day, 6)`)).toBeNull();
  expect(ev(g, `scmFarmTerminate('farm-veg').ok`)).toBe(false);
});

test('坏数据清洗与原型键防护：离谱锁价不认、定金钳回名册数', () => {
  const g = fresh();
  J(g, 'scmOpsInfo()');
  const day = ev(g, 'GAME.state.time.day');
  ev(g, `GAME.state.inventory.scmOps.farm.contracts = JSON.parse(
    '{"__proto__":{"polluted":1},"constructor":{"polluted":2},'
    + '"farm-pork":{"lockedPrice":0.01,"deposit":999999,"startDay":${day},"endDay":${day + 89}},'
    + '"farm-veg":{"lockedPrice":4.05,"deposit":999999,"startDay":${day},"endDay":${day + 59},"docNo":"HT-X"},'
    + '"farm-unknown":{"lockedPrice":1,"deposit":1,"startDay":${day},"endDay":${day + 9}}}');`);
  // 清洗前读价也不认离谱锁价（不凭空便宜）
  expect(ev(g, `scmFarmPriceView('五花肉（冷鲜）', ${day}, 20)`)).toBeNull();
  const info = J(g, 'scmOpsInfo()');
  expect(info.farm.rows.find(r => r.id === 'farm-pork').state).toBe('未签约');
  const veg = info.farm.rows.find(r => r.id === 'farm-veg');
  expect(veg.heldDeposit).toBe(8000); // 到期退不回比交进去更多的钱
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(ev(g, `Object.keys(GAME.state.inventory.scmOps.farm.contracts).join(',')`))
    .toBe('farm-veg');
  // 旧档没有 farm 台账：懒种子补空，不动现金
  const cash0 = cash(g);
  ev(g, 'delete GAME.state.inventory.scmOps.farm;');
  expect(J(g, 'scmOpsInfo()').farm.signed).toBe(0);
  expect(cash(g)).toBe(cash0);
});

test('存档往返：合同随库存域整体克隆，读回后锁价照常', () => {
  const g = fresh();
  ev(g, `var _mkt = { '五花肉（冷鲜）': 20 };
    dishInvUnitPrice = function (inv) { return _mkt[inv] || 3.2; };`);
  expect(J(g, `scmFarmSign('farm-pork')`).ok).toBe(true);
  const saved = ev(g, 'JSON.stringify(GAME.state.inventory)');
  const g2 = fresh();
  ev(g2, `GAME.state.inventory = JSON.parse(${JSON.stringify(saved)});
    var _mkt2 = { '五花肉（冷鲜）': 21 };
    dishInvUnitPrice = function (inv) { return _mkt2[inv] || 3.2; };`);
  const row = farmRow(g2, 'farm-pork');
  expect(row.lockedPrice).toBe(18.4);
  expect(row.heldDeposit).toBe(30000);
  expect(ev(g2, `dishUnitCost({ recipe: [{ inv: '五花肉（冷鲜）', qty: 1 }] },
    GAME.state.time.day)`)).toBe(18.4);
});
