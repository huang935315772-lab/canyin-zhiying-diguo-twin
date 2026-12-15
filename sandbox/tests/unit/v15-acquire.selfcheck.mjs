/* v1.5 收购并购 ACQUIRE 一期自检剧本（node + vm，不进 Vitest 套件）：
 * 市场生成确定性 → 尽调查出真埋的租约问题 → 压价直签 → 定金/对价对账逐分
 * → 换牌并店后 rep 初值在钳制带内 → compTx 追加一条且字段齐
 * → 关店处置三项齐 → 无厨房/老存档懒种子。
 * 跑法：node sandbox/tests/unit/v15-acquire.selfcheck.mjs（全过 exit 0） */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInContext } from 'node:vm';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
let pass = 0, fail = 0;
function ok(cond, label, extra) {
  if (cond) { pass++; console.log('  ✔ ' + label); }
  else { fail++; console.log('  ✘ ' + label + (extra !== undefined ? ' —— ' + JSON.stringify(extra) : '')); }
}

const g = createGameWithNewMods();
runInContext(fs.readFileSync(path.join(SANDBOX, 'acquire/acquire.js'), 'utf8'), g, { filename: 'acquire/acquire.js' });

console.log('== 加载与懒种子 ==');
ok(ev(g, 'ACQUIRE_READY') === true, 'ACQUIRE_READY');
ok(ev(g, '!!(GAME.mut.acquire && GAME.sel.acqRefRange && GAME.sel.acqMarketList)'), 'GAME.mut.acquire / sel 已注册');
ok(ev(g, 'GAME.state.acquire == null'), '加载后 acquire 域未建（懒种子；store.js 占位补丁落地后为 null）');
ok(ev(g, 'typeof GAME.sel.kitchenPrepFactor === "undefined" && typeof kitchenState === "undefined"'), '无厨房模块在场（全程不依赖厨房）');
ev(g, 'GAME.state.money.cash = 20000000'); // 测试资金：公司账户 ¥2,000 万
const founderBefore = ev(g, '(function(){ try { return capState().accounts.founder.bankC; } catch(e){ return null; } })()');

console.log('== 市场生成确定性 ==');
const snap1 = ev(g, 'JSON.stringify(acqState().market.map(t => [t.id, t.name, t.askC, t.reason, t.storeCount, t.issues.map(i => i.key)]))');
const snap2 = ev(g, 'GAME.state.acquire = null; JSON.stringify(acqState().market.map(t => [t.id, t.name, t.askC, t.reason, t.storeCount, t.issues.map(i => i.key)]))');
ok(snap1 === snap2, '同种子两次生成市场完全一致');
const mkt = ev(g, 'acqState().market');
ok(mkt.length >= 4 && mkt.length <= 7, '在架 4–7 条', mkt.length);
ok(mkt.every(t => t.storeCount >= 1 && t.storeCount <= 6), '规模 1–6 店');
ok(mkt.every(t => ['lease-expiry', 'owner-exit', 'loss-exit'].includes(t.reason)), '成因只有三类');
ok(mkt.every(t => t.expireDay - t.listedDay >= 30 && t.expireDay - t.listedDay <= 45), '在架期 30–45 天');
ok(mkt.every(t => t.issues.length <= 3), '隐藏问题每标的 ≤3 项');
const pub0 = ev(g, 'GAME.sel.acqMarketList()[0]');
ok(pub0.reportedNote === '转让方自报' && pub0.revRangeC[1] > pub0.revRangeC[0], '公开层营收宽区间 + 转让方自报标注');
ok(!('trueRevC' in pub0) && !('issues' in pub0), '公开层不漏真实账与隐藏问题');

console.log('== 参考估值区间 ==');
const rr = ev(g, 'GAME.sel.acqRefRange(acqState().market[0])');
ok(rr && rr.loC > 0 && rr.hiC > rr.loC, '区间成立（lo<hi）', rr);
ok(rr.confidence === '低' && rr.basis === '基于公开信息估算', '无尽调置信=低 + 估算标注');
ok(rr.evLoC === Math.round(ev(g, 'acqState().market[0].reportedEbitdaC') * 4) || ev(g, 'acqState().market[0].reportedEbitdaC') <= 0, 'EV/EBITDA 下限 = 推估 EBITDA ×4');

console.log('== 钱不够 mut 层拒绝（公司账户） ==');
const tB = ev(g, 'acqState().market[1].id');
ev(g, 'GAME.state.money.cash = 100');
const poor = ev(g, `GAME.mut.acquire.startDD('${tB}')`);
ok(poor.ok === false && /余额不足/.test(poor.reason || ''), '尽调费付不出被拒并给世界内原因', poor);
ok(ev(g, 'GAME.state.money.cash') === 100, '被拒后现金一分未动');
ev(g, 'GAME.state.money.cash = 20000000');

console.log('== 基础尽调：查出真埋的租约问题 ==');
const mainId = ev(g, "(acqState().market.find(t => t.reason === 'lease-expiry') || acqState().market[0]).id");
const buried = ev(g, `(acqTargetById('${mainId}').issues || []).map(i => i.key)`);
ok(buried.includes('lease-short'), '房租到期标的真埋了租约问题', buried);
const dd = ev(g, `GAME.mut.acquire.startDD('${mainId}')`);
ok(dd.ok === true && dd.feeC >= 3000000 && dd.feeC <= 12000000, '尽调立项成功，费用在基础档带内（分）', dd);
const proj = ev(g, `(GAME.state.projects.list || []).find(p => p.id === ${dd.ddId})`);
ok(!!proj && proj.type === '尽职调查' && proj.tasks.length === 4, '尽调走项目系统立项（四方会签任务）', proj && proj.type);
ev(g, `GAME.mut.time.advanceDays(${dd.doneDay} - GAME.state.time.day)`);
const deal1 = ev(g, `acqOpenDealFor('${mainId}')`);
ok(deal1 && deal1.stage === '已尽调', '周期到点自动出结论', deal1 && deal1.stage);
ok(deal1.ddFindings.some(f => f.key === 'lease-short'), '租约问题被查出（表面问题必查）', deal1.ddFindings);
ok(deal1.ddFindings.every(f => buried.includes(f.key)), '查出的全是真埋的（无假阳性）');
const rr2 = ev(g, `GAME.sel.acqRefRange(acqTargetById('${mainId}'))`);
ok(rr2.confidence === '中', '基础尽调后置信升到中（永不到高）');

console.log('== 压价直签 ==');
const offer = ev(g, `(function(){ var t = acqTargetById('${mainId}'); var d = acqOpenDealFor('${mainId}'); return t.askC - (d.ddKnownFixC || 0); })()`);
const off = ev(g, `GAME.mut.acquire.makeOffer('${mainId}', ${offer})`);
ok(off.ok === true && off.reply === 'accepted', '按要价减已查实问题成本压价，对方接受', off);
const acc = ev(g, `GAME.mut.acquire.acceptDeal('${deal1.id}')`);
ok(acc.ok === true && acc.priceC === offer, '确认成交价 = 压价后报价');
ev(g, 'GAME.state.money.cash = 10');
const signPoor = ev(g, `GAME.mut.acquire.signDeal('${deal1.id}')`);
ok(signPoor.ok === false && ev(g, 'GAME.state.acquire.deals.find(d => d.id === "' + deal1.id + '").stage') === '已接受', '钱不够签约被 mut 层拒绝，状态不前进');
ev(g, 'GAME.state.money.cash = 20000000');
const cashBeforeSign = ev(g, 'GAME.state.money.cash');
const sign = ev(g, `GAME.mut.acquire.signDeal('${deal1.id}')`);
ok(sign.ok === true && sign.depositC === Math.round(offer * 8 / 100 / 100) * 100, '签约付定金 8%（5%–10% 带内）', sign);
ok(Math.abs(ev(g, 'GAME.state.money.cash') - (cashBeforeSign - sign.depositC / 100)) < 0.001, '定金只走公司账户、金额逐分对上');

console.log('== 换牌并店 + 对账 + compTx ==');
const compTxBefore = ev(g, '(function(){ try { return vstate().compTx.length; } catch(e){ return GAME.state.valuation.compTx.length; } })()');
const storesBefore = ev(g, 'GAME.sel.storeCount()');
const close1 = ev(g, `GAME.mut.acquire.chooseIntegMode('${deal1.id}', 'rebrand')`);
ok(close1.ok === true && close1.storeIds.length === deal1.storeIds.length && close1.storeIds.length > 0, '换牌交割完成', close1);
const sc = ev(g, 'GAME.sel.storeCount()');
ok(sc > storesBefore, '门店总数增加', { before: storesBefore, after: sc });
const holding = ev(g, `acqState().holdings.find(h => h.dealId === '${deal1.id}')`);
ok(!!holding && holding.mode === 'rebrand', 'holding 落账（换牌）');
const repOk = ev(g, `(function(){
  var h = acqState().holdings.find(x => x.dealId === '${deal1.id}');
  return Object.keys(h.repInit).every(function (sid) {
    var r = h.repInit[sid];
    return ['office','student','family','tourist'].every(function (sg) {
      return r.rep[sg] >= Math.floor(r.baseRep * 0.70) - 1 && r.rep[sg] <= Math.ceil(r.baseRep * 0.92) + 1;
    });
  });
})()`);
ok(repOk, '换牌 rep 初值逐客层落在 ×0.70–0.92 钳制带内');
const custOk = ev(g, `(function(){
  var h = acqState().holdings.find(x => x.dealId === '${deal1.id}');
  var cs = (typeof custState === 'function') ? custState() : null;
  if (!cs) return false;
  var sid = h.storeIds[0];
  return cs.rep[sid] && cs.rep[sid].office === h.repInit[sid].rep.office && cs.mix[sid] && Math.abs(cs.mix[sid].office - h.repInit[sid].mix.office) < 0.01;
})()`);
ok(custOk, 'customers 域 mix/rep 初值与映射一致（后续走 addImpulse）');
const rec = ev(g, `GAME.sel.acqReconcile('${deal1.id}')`);
ok(rec.ok === true && rec.diffC === 0 && rec.depositC + rec.closingC - rec.refundC === rec.priceC, '§11 对账：定金+交割款−退款=对价，逐分成立', rec);
const compTxAfter = ev(g, '(function(){ try { return vstate().compTx; } catch(e){ return GAME.state.valuation.compTx; } })()');
ok(compTxAfter.length === compTxBefore + 1, 'compTx 只追加一条');
const ctx1 = compTxAfter[compTxAfter.length - 1];
ok(ctx1.priceC === offer && ctx1.typeLabel === '控制权' && !!ctx1.sourceEventId && typeof ctx1.evEbitdaBp !== 'undefined' && typeof ctx1.revC === 'number', 'compTx 字段齐（对价/类型/营收/倍数/来源事件）', ctx1);
const hv = holding.brandHandover;
const hvFields = ev(g, 'ACQ_HANDOVER_FIELDS');
ok(hvFields.every(f => Object.prototype.hasOwnProperty.call(hv, f)), '交接对象字段与 ACQ_HANDOVER_FIELDS 全对齐（含 kind/storeCount/recentPL）', hvFields.filter(f => !(f in hv)));
ok(hv.storeCount === hv.storeIds.length && hv.kind !== '' && [-1, 0, 1].includes(hv.recentPL), '交接定级字段可用');

console.log('== 关店处置 ==');
const t2id = ev(g, `acqState().market.find(t => t.id !== '${mainId}').id`);
const off2 = ev(g, `(function(){ var t = acqTargetById('${t2id}'); var r = GAME.mut.acquire.makeOffer('${t2id}', t.askC); var d = acqOpenDealFor('${t2id}'); GAME.mut.acquire.acceptDeal(d.id); GAME.mut.acquire.signDeal(d.id); return GAME.mut.acquire.chooseIntegMode(d.id, 'close'); })()`);
ok(off2.ok === true && off2.mode === 'close', '第二笔关店交割完成', off2);
ok(off2.recoveryC > 0 && off2.severanceC > 0 && off2.leasePenaltyC > 0, '设备回收/遣散 N+1/租约违约金三项逐项落账', off2);
const rec2 = ev(g, `(function(){ var d = acqState().deals.find(x => x.outcome === '关店处置'); return GAME.sel.acqReconcile(d.id); })()`);
ok(rec2.ok === true && rec2.diffC === 0, '关店笔对账逐分成立', rec2);

console.log('== watch 顺延 / 老存档懒种子 ==');
const wId = ev(g, 'acqState().market[0].id');
ev(g, `GAME.mut.acquire.watch('${wId}', true); var _t = acqTargetById('${wId}'); _t.expireDay = GAME.state.time.day - 1; GAME.mut.time.advanceDays(1);`);
ok(ev(g, `!!acqTargetById('${wId}') && acqTargetById('${wId}').extended === true`), '关注标的过期只顺延、不下架');
ev(g, 'GAME.state.acquire = null');
const fresh = ev(g, 'acqState()');
ok(fresh.deals.length === 0 && fresh.holdings.length === 0 && fresh.market.length >= 4, '老存档无 acquire 域 → 懒种子新建，不造历史');
ev(g, 'GAME.state.acquire = { market: [] };');
ok(ev(g, 'Array.isArray(acqState().deals) && Array.isArray(acqState().holdings) && typeof acqRestore === "function" && !!acqRestore()'), '残缺域补齐 + acqRestore 可调用');
const founderAfter = ev(g, '(function(){ try { return capState().accounts.founder.bankC; } catch(e){ return null; } })()');
ok(founderBefore === founderAfter, '全程创始人个人账户分文未动', { before: founderBefore, after: founderAfter });

console.log(`\n收购并购一期自检：${pass} 过 / ${fail} 败`);
process.exit(fail ? 1 : 0);
