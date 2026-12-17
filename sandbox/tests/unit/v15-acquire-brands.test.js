/* v1.5 ACQUIRE × BRANDS 深测（测试组）：acqReconcile 逐分恒等 / compTx 只追加
 * 全字段 / holding.brandHandover 与 ACQ_HANDOVER_FIELDS 逐字段对齐
 * brands.acceptHandover / 钱不够拒绝且现金未动 / 创始人账户零入口 /
 * 确定性与公开层不泄密。流程按 v15-acquire.selfcheck.mjs 实证顺序。 */
import { test, expect } from 'vitest';
import fc from 'fast-check';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const ACQ_SRC = fs.readFileSync(path.join(SB, 'acquire', 'acquire.js'), 'utf8');
const BRANDS_SRC = fs.readFileSync(path.join(SB, 'brands', 'brands.js'), 'utf8');
function acqGame(cash = 20000000) {
  const g = createGameWithNewMods();
  runInContext(ACQ_SRC, g, { filename: 'acquire.js' });
  ev(g, `GAME.state.money.cash = ${cash}`);
  return g;
}
/* 尽调→压价直签→换牌交割一单，返回 {dealId, priceC} */
function closeOneDeal(g, targetId) {
  const tid = targetId || ev(g, 'acqState().market[0].id');
  const dd = ev(g, `GAME.mut.acquire.startDD('${tid}')`);
  if (!dd.ok) throw new Error('DD failed: ' + JSON.stringify(dd));
  ev(g, `GAME.mut.time.advanceDays(${dd.doneDay} - GAME.state.time.day)`);
  const deal = ev(g, `acqOpenDealFor('${tid}')`);
  const offer = ev(g, `(function(){ var t = acqTargetById('${tid}'); var d = acqOpenDealFor('${tid}'); return t.askC - (d.ddKnownFixC || 0); })()`);
  const off = ev(g, `GAME.mut.acquire.makeOffer('${tid}', ${offer})`);
  if (!off.ok) throw new Error('offer failed: ' + JSON.stringify(off));
  ev(g, `GAME.mut.acquire.acceptDeal('${deal.id}')`);
  const sign = ev(g, `GAME.mut.acquire.signDeal('${deal.id}')`);
  if (!sign.ok) throw new Error('sign failed: ' + JSON.stringify(sign));
  const close = ev(g, `GAME.mut.acquire.chooseIntegMode('${deal.id}', 'rebrand')`);
  if (!close.ok) throw new Error('close failed: ' + JSON.stringify(close));
  return { dealId: deal.id, priceC: offer };
}

test('市场确定性：重种子后市场逐字一致，在架数恒 4–7', () => {
  const g = acqGame();
  const s1 = ev(g, 'JSON.stringify(acqState().market.map(t => [t.id, t.askC, t.storeCount]))');
  ev(g, 'GAME.state.acquire = null');
  const s2 = ev(g, 'JSON.stringify(acqState().market.map(t => [t.id, t.askC, t.storeCount]))');
  expect(s2).toBe(s1);
  const n = ev(g, 'acqState().market.length');
  expect(n).toBeGreaterThanOrEqual(4); expect(n).toBeLessThanOrEqual(7);
});

test('公开层不泄密：acqMarketList 任一条不含 trueRevC / issues，且带自报标注与宽区间', () => {
  const g = acqGame();
  for (const row of ev(g, 'GAME.sel.acqMarketList()')) {
    expect(row).not.toHaveProperty('trueRevC');
    expect(row).not.toHaveProperty('issues');
    expect(row.reportedNote).toBe('转让方自报');
    expect(row.revRangeC[1]).toBeGreaterThan(row.revRangeC[0]);
  }
});

test('参考区间双口径：无尽调置信=低、尽调后升中、永不到高', () => {
  const g = acqGame();
  const rr = ev(g, 'GAME.sel.acqRefRange(acqState().market[0])');
  expect(rr.loC).toBeGreaterThan(0); expect(rr.hiC).toBeGreaterThan(rr.loC);
  expect(rr.confidence).toBe('低');
  const tid = ev(g, 'acqState().market[0].id');
  const dd = ev(g, `GAME.mut.acquire.startDD('${tid}')`);
  ev(g, `GAME.mut.time.advanceDays(${dd.doneDay} - GAME.state.time.day)`);
  const rr2 = ev(g, `GAME.sel.acqRefRange(acqTargetById('${tid}'))`);
  expect(rr2.confidence).toBe('中');
}, 30000);

test('钱不够：尽调费付不出被拒且现金一分未动；签约钱不够状态不前进', () => {
  const g = acqGame();
  const tid = ev(g, 'acqState().market[1].id');
  ev(g, 'GAME.state.money.cash = 100');
  const poor = ev(g, `GAME.mut.acquire.startDD('${tid}')`);
  expect(poor.ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  ev(g, 'GAME.state.money.cash = 20000000');
  const dd = ev(g, `GAME.mut.acquire.startDD('${tid}')`);
  ev(g, `GAME.mut.time.advanceDays(${dd.doneDay} - GAME.state.time.day)`);
  const deal = ev(g, `acqOpenDealFor('${tid}')`);
  const t = ev(g, `acqTargetById('${tid}')`);
  ev(g, `GAME.mut.acquire.makeOffer('${tid}', ${t.askC})`);
  ev(g, `GAME.mut.acquire.acceptDeal('${deal.id}')`);
  ev(g, 'GAME.state.money.cash = 10');
  const signPoor = ev(g, `GAME.mut.acquire.signDeal('${deal.id}')`);
  expect(signPoor.ok).toBe(false);
  expect(ev(g, `acqState().deals.find(d => d.id === '${deal.id}').stage`)).toBe('已接受');
  expect(ev(g, 'GAME.state.money.cash')).toBe(10);
}, 30000);

test('成交全链：acqReconcile 逐分恒等（定金+交割款−退款 == 对价）', () => {
  const g = acqGame();
  const { dealId } = closeOneDeal(g);
  const rec = ev(g, `GAME.sel.acqReconcile('${dealId}')`);
  expect(rec.ok).toBe(true); expect(rec.diffC).toBe(0);
  expect(rec.depositC + rec.closingC - rec.refundC).toBe(rec.priceC);
}, 30000);

test('compTx 只追加：成交后恰 +1 条、字段齐、旧条不改', () => {
  const g = acqGame();
  const n0 = ev(g, 'vstate().compTx.length');
  const snap0 = ev(g, 'JSON.stringify(vstate().compTx)');
  const { priceC } = closeOneDeal(g);
  const after = ev(g, 'vstate().compTx');
  expect(after.length).toBe(n0 + 1);
  const rec = after[after.length - 1];
  expect(rec.priceC).toBe(priceC);
  expect(rec.typeLabel).toBe('控制权');
  expect(rec.sourceEventId).toBeTruthy();
  expect(typeof rec.evEbitdaBp).not.toBe('undefined');
  expect(typeof rec.revC).toBe('number');
  expect(JSON.stringify(after.slice(0, n0))).toBe(snap0);
}, 30000);

test('创始人账户零入口：成交前后 founder 账户逐分不变', () => {
  const g = acqGame();
  const f0 = ev(g, '(function(){ try { return capState().accounts.founder.bankC; } catch(e){ return null; } })()');
  closeOneDeal(g);
  const f1 = ev(g, '(function(){ try { return capState().accounts.founder.bankC; } catch(e){ return null; } })()');
  expect(f1).toBe(f0);
}, 30000);

test('换牌 rep 初值钳制：逐店逐层落在 baseRep × [0.70, 0.92] 带内', () => {
  const g = acqGame();
  const { dealId } = closeOneDeal(g);
  const ok = ev(g, `(function(){
    var h = acqState().holdings.find(x => x.dealId === '${dealId}');
    return Object.keys(h.repInit).every(function (sid) {
      var r = h.repInit[sid];
      return ['office','student','family','tourist'].every(function (sg) {
        return r.rep[sg] >= Math.floor(r.baseRep * 0.70) - 1 && r.rep[sg] <= Math.ceil(r.baseRep * 0.92) + 1;
      });
    });
  })()`);
  expect(ok).toBe(true);
}, 30000);

test('交接字段对齐：holding.brandHandover 键集 ⊇ ACQ_HANDOVER_FIELDS，recentPL 为符号值，且可被 brands.acceptHandover 接纳并按定案①定级', () => {
  const g = acqGame();
  runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  const { dealId } = closeOneDeal(g);
  const hv = ev(g, `acqState().holdings.find(h => h.dealId === '${dealId}').brandHandover`);
  expect(hv).toBeTruthy();
  const fields = ev(g, 'ACQ_HANDOVER_FIELDS');
  for (const f of fields) expect(hv).toHaveProperty(f);
  expect([-1, 0, 1]).toContain(hv.recentPL);
  expect(hv.storeCount).toBe(hv.storeIds.length);
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(hv)})`);
  expect(r.ok).toBe(true);
  expect(r.brand.source).toBe('acquired');
  expect(r.brand.name).toBe(hv.name); expect(r.brand.kind).toBe(hv.kind);
  expect(r.brand.headEmpId).toBe(hv.keyPeople[0]);
  expect(r.brand.stage).toBe(hv.storeCount >= 5 && hv.recentPL > 0 ? 'scale' : 'replicate');
  expect(r.brand.handover.positioning).toBe(hv.positioning);
  expect(r.brand.handover.earnoutRef).toBe(hv.earnoutRef);
}, 30000);

test('brands 接纳守卫（属性）：缺 kind 恒拒；合法形状定级 = (≥5 店且 recentPL>0) ? scale : replicate（每跑独立实例避品牌上限）', () => {
  fc.assert(fc.property(fc.integer({ min: 1, max: 9 }), fc.constantFrom(-1, 0, 1), (cnt, pl) => {
    const g = createGame();
    runInContext(BRANDS_SRC, g, { filename: 'brands.js' });
    ev(g, 'seedTalent()');
    ev(g, 'GAME.state.money.cash = 5000000');
    if (ev(g, `GAME.mut.brands.acceptHandover({ name: '无业态牌', storeCount: 3, recentPL: 1, keyPeople: [1], storeIds: [] }).ok`) !== false) return false;
    const h = { brandId: 'fx1', name: '测牌' + cnt + '_' + pl, kind: '粤菜', storeCount: cnt, recentPL: pl, keyPeople: [9001], storeIds: [], positioning: '', priceIdx: 1, quality: 70, segAffinity: {}, menuKeep: [], reviewNote: '', earnoutRef: null };
    const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`);
    if (!r.ok) return false;
    return (cnt >= 5 && pl > 0) ? r.brand.stage === 'scale' : r.brand.stage === 'replicate';
  }), { numRuns: 12 });
});
