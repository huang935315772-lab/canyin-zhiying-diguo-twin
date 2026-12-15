/* v1.5 多品牌孵化 BRANDS 一期自检：不依赖 vitest，node 直接跑。
 * 用法：node tests/unit/v15-brands.selfcheck.mjs
 * 剧本：老存档懒种子只有主品牌 → 立项选茶饮 → 撞名被驳回 → 换名通过 →
 * 任命负责人 → 试点达线 / 不达线转 shelved 两分支 → 预算超 110% 冻结 →
 * acceptHandover fixture 接纳后字段逐项核对 → 品牌数上限拦截。 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SRC = fs.readFileSync(path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'brands', 'brands.js'), 'utf8');
let pass = 0, fail = 0;
function chk(name, cond, extra) {
  if (cond) { pass++; console.log('  ✔ ' + name + (extra ? '（' + extra + '）' : '')); }
  else { fail++; console.log('  ✘ ' + name + (extra ? '（' + extra + '）' : '')); }
}
function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'brands.js' });
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = 5000000;
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', revenue: 5200, health: 88, status: '营业中' },
      { id: 2, name: '行无疆·广州2店', city: '广州', kind: '快餐', revenue: 6100, health: 90, status: '营业中', brandId: 'main' }
    ];`);
  return g;
}
const feed = (g, bid, sample) => { for (let i = 0; i < 21; i++) ev(g, `GAME.mut.brands.pilotRecord('${bid}', ${JSON.stringify(sample)})`); };

console.log('== 1) 老存档懒种子：只有主品牌 ==');
{
  const g = newGame();
  chk('BRANDS_READY 就绪', ev(g, 'BRANDS_READY') === true);
  const list = ev(g, 'GAME.sel.brandList()');
  chk('懒种子只有一条', list.length === 1, 'list=' + list.length);
  chk('主品牌 main / mature / main / 商标已注册', list[0].id === 'main' && list[0].stage === 'mature' && list[0].source === 'main' && list[0].tmStatus === 'registered' && list[0].name === '行无疆');
  chk('subRef / ipoRef 恒 null', list[0].subRef === null && list[0].ipoRef === null);
  chk('门店缺 brandId 按 main 读', ev(g, `GAME.sel.brandStoreBrandId(GAME.state.stores.list[0])`) === 'main' && ev(g, `GAME.sel.brandStoreCount('main')`) === 2);
  chk('菜品缺 brandId 按 main 读', ev(g, `GAME.sel.brandDishBrandId({ name: 'x' })`) === 'main');
  chk('业态池一期四行', ev(g, 'GAME.sel.brandKindPool().map(r=>r.kind).join(",")') === '茶饮,烘焙,粉面小馆,预制菜零售');
  chk('每业态候选名 6–8 个', ev(g, `['茶饮','烘焙','粉面小馆','预制菜零售'].every(k => { const n = GAME.sel.brandNamePool(k).length; return n >= 6 && n <= 8; })`));
}

console.log('== 2) 商标查重：撞名驳回 → 换名通过 ==');
{
  const g = newGame();
  const exact = ev(g, `GAME.mut.brands.renameCheck('粤陈记')`);
  chk('与粤陈记完全重名驳回', exact.ok === false && /粤陈记/.test(exact.reason), exact.reason);
  const near = ev(g, `GAME.mut.brands.renameCheck('粤陈家')`);
  chk('与粤陈记近似（共享核心字）驳回并给世界内原因', near.ok === false && /粤陈记/.test(near.reason) && /认错|混/.test(near.reason), near.reason);
  const self = ev(g, `GAME.mut.brands.renameCheck('行无疆')`);
  chk('撞主品牌驳回', self.ok === false);
  const ok = ev(g, `GAME.mut.brands.renameCheck('青禾茶饮')`);
  chk('换名通过', ok.ok === true, ok.reason);
  const badPool = ev(g, `GAME.mut.brands.propose({ kind: '茶饮', name: '粤陈家', hostStoreId: 1 })`);
  chk('立项选池外名字被拦', badPool.ok === false);
  const badKind = ev(g, `GAME.mut.brands.propose({ kind: '火锅', name: '青禾茶饮', hostStoreId: 1 })`);
  chk('火锅一期未入池被拦', badKind.ok === false);
}

console.log('== 3) 立项 → 审批挂靠 → 任命 → 试点达线分支 ==');
let g3;
{
  g3 = newGame();
  const headId = ev(g3, 'EMP[0].id');
  const p = ev(g3, `GAME.mut.brands.propose({ kind: '茶饮', name: '青禾茶饮', hostStoreId: 1, headEmpId: ${headId}, budget: 60000 })`);
  chk('立项成功建品牌 b2', p.ok === true && p.brand.id === 'b2' && p.brand.stage === 'pilot' && p.brand.tmStatus === 'pending');
  chk('审批单已挂靠（apprId）', p.brand.apprId != null && ev(g3, `APPR.some(a => a.brandId === 'b2')`));
  const ap = ev(g3, `GAME.mut.brands.approveSeed('b2')`);
  chk('审批通过后试点段拨付 60000 且建项目', ap.ok === true && ap.brand.budget.approved === 60000 && ap.brand.budget.stageCap === 60000 && ap.brand.projId != null);
  const sh = ev(g3, `GAME.mut.brands.setHead('b2', ${headId})`);
  chk('任命负责人', sh.ok === true && sh.brand.headEmpId === headId);
  const sp = ev(g3, `GAME.mut.brands.startPilot('b2', 1)`);
  chk('试点开档口 + 宿主店档口记录', sp.ok === true && ev(g3, `GAME.state.stores.list[0].pilotBrands.some(x => x.brandId === 'b2')`));
  feed(g3, 'b2', { orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
  const gate = ev(g3, `GAME.sel.brandStageGate('b2')`);
  chk('达标明细：单量 10% / 成本 33%≤35% / 食安 0', gate.ready && gate.pass && Math.abs(gate.orderRatio - 0.1) < 1e-9 && gate.costRate === 33 && gate.complaints === 0);
  const v = ev(g3, `GAME.mut.brands.pilotVerdict('b2')`);
  chk('评审通过 → 可申请晋级 first', v.ok === true && v.pass === true && v.brand.canPromote === true);
  const pr = ev(g3, `GAME.mut.brands.promoteStage('b2', 'first')`);
  chk('晋级 first', pr.ok === true && pr.brand.stage === 'first');
  ev(g3, `GAME.mut.time.advanceDays(61)`);
  chk('商标 pending 满周期转 registered（日推进幂等）', ev(g3, `GAME.sel.brandById('b2').tmStatus`) === 'registered');
}

console.log('== 4) 试点不达线 → 转 shelved 分支 ==');
{
  const g = newGame();
  const headId = ev(g, 'EMP[1].id');
  ev(g, `GAME.mut.brands.propose({ kind: '烘焙', name: '麦香里', hostStoreId: 2, headEmpId: ${headId} })`);
  ev(g, `GAME.mut.brands.approveSeed('b2'); GAME.mut.brands.startPilot('b2', 2)`);
  feed(g, 'b2', { orders: 30, hostOrders: 1000, costRate: 36, foodComplaints: 0 });
  const v = ev(g, `GAME.mut.brands.pilotVerdict('b2', 'shelved')`);
  chk('单量 3% 不达线 → shelved + 商标闲置', v.ok === true && v.pass === false && v.brand.stage === 'shelved' && v.brand.tmStatus === 'shelved');
  chk('shelved 不占品牌数', ev(g, 'GAME.sel.brandActiveCount()') === 1);
  // 换宿主重试分支（新品牌再走一次）
  const head2 = ev(g, 'EMP[2].id');
  ev(g, `GAME.mut.brands.propose({ kind: '粉面小馆', name: '巷口粉面', hostStoreId: 1, headEmpId: ${head2} })`);
  ev(g, `GAME.mut.brands.approveSeed('b3'); GAME.mut.brands.startPilot('b3', 1)`);
  feed(g, 'b3', { orders: 20, hostOrders: 1000, costRate: 33, foodComplaints: 1 });
  const v2 = ev(g, `GAME.mut.brands.pilotVerdict('b3', 'retry', { retryHostStoreId: 2 })`);
  chk('食安有投诉不达线 → 换宿主重试 1 次', v2.ok === true && v2.pass === false && v2.retried === true && ev(g, `GAME.sel.brandById('b3').pilot.hostStoreId`) === 2 && ev(g, `GAME.sel.brandById('b3').stage`) === 'pilot');
}

console.log('== 5) 预算超段 110% 自动冻结 ==');
{
  const g = newGame();
  const headId = ev(g, 'EMP[0].id');
  ev(g, `GAME.mut.brands.propose({ kind: '茶饮', name: '云汀茶饮', hostStoreId: 1, headEmpId: ${headId} })`);
  ev(g, `GAME.mut.brands.approveSeed('b2')`);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const s1 = ev(g, `GAME.mut.brands.spendBudget('b2', 50000, '试点档口设备')`);
  chk('段内花费先花品牌账、现金不动（v2.20）', s1.ok === true && s1.frozen === false && s1.fromBrandAccount === 50000 && s1.fromCash === 0 && ev(g, 'GAME.state.money.cash') === cash0);
  const s2 = ev(g, `GAME.mut.brands.spendBudget('b2', 17000, '试点物料')`);
  chk('累计 67000 > 60000×110% → 冻结 + 评审标记', s2.ok === true && s2.frozen === true && ev(g, `GAME.sel.brandById('b2').frozen`) === true && /评审/.test(ev(g, `GAME.sel.brandById('b2').reviewMark`)));
  const s3 = ev(g, `GAME.mut.brands.spendBudget('b2', 1000, '再花')`);
  chk('冻结后拨付被拦', s3.ok === false);
  const over = ev(g, `GAME.mut.brands.allocateBudget('b2', 999999, 'pilot')`);
  chk('超段封顶拨付被拦', over.ok === false);
}

console.log('== 6) acceptHandover 接纳（ACQUIRE §8.1 形状 + 组长定案①） ==');
{
  const g = newGame();
  const h = { brandId: 'acq-ypj', name: '粤品佳', kind: '粤菜', positioning: '社区粤菜馆', priceIdx: 0.95, quality: 76, segAffinity: { '家庭': 12, '上班族': 4 }, storeIds: [201, 202, 203, 204, 205, 206], storeCount: 6, recentPL: 128000, keyPeople: [9001, 9002], menuKeep: ['白切鸡', '老火靓汤'], reviewNote: '留牌观察一季', earnoutRef: 'EO-2026-07' };
  const r = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h)})`);
  chk('接纳成功', r.ok === true, JSON.stringify(r && r.reason));
  const b = r.brand;
  chk('name/kind 直填、source=acquired', b.name === '粤品佳' && b.kind === '粤菜' && b.source === 'acquired');
  chk('≥5 店且近 3 月盈利 → stage=scale', b.stage === 'scale', b.stage);
  chk('headEmpId ← keyPeople[0]', b.headEmpId === 9001);
  chk('storeIds 存接纳清单、brandStoreCount 按清单计', JSON.stringify(b.storeIds) === JSON.stringify(h.storeIds) && ev(g, `GAME.sel.brandStoreCount('acq-ypj')`) === 6);
  const hv = b.handover;
  chk('handover 子对象逐项核对', hv.positioning === h.positioning && hv.priceIdx === 0.95 && hv.quality === 76 && JSON.stringify(hv.segAffinity) === JSON.stringify(h.segAffinity) && hv.storeCount === 6 && hv.recentPL === 128000 && JSON.stringify(hv.keyPeople) === JSON.stringify([9001, 9002]) && JSON.stringify(hv.menuKeep) === JSON.stringify(h.menuKeep) && hv.reviewNote === '留牌观察一季' && hv.earnoutRef === 'EO-2026-07');
  chk('接纳品牌 subRef/ipoRef 恒 null', b.subRef === null && b.ipoRef === null);
  const h2 = { brandId: 'acq-x', name: '小城味', kind: '快餐', storeIds: [301, 302], storeCount: 2, recentPL: -45000, keyPeople: [9007] };
  const r2 = ev(g, `GAME.mut.brands.acceptHandover(${JSON.stringify(h2)})`);
  chk('<5 店或亏损 → stage=replicate', r2.ok === true && r2.brand.stage === 'replicate', r2.brand && r2.brand.stage);
  const bad = ev(g, `GAME.mut.brands.acceptHandover({ name: '无业态牌' })`);
  chk('缺 kind 接纳被拒', bad.ok === false);
}

console.log('== 7) 品牌数硬上限 5（含主品牌） ==');
{
  const g = newGame();
  const mk = (kind, name) => ev(g, `GAME.mut.brands.propose({ kind: '${kind}', name: '${name}', hostStoreId: 1 })`);
  chk('第 2/3/4/5 个品牌立项成功', mk('茶饮', '青禾茶饮').ok && mk('烘焙', '麦香里').ok && mk('粉面小馆', '巷口粉面').ok && mk('预制菜零售', '灶下鲜').ok);
  chk('存续品牌数 = 5', ev(g, 'GAME.sel.brandActiveCount()') === 5);
  const sixth = mk('茶饮', '云汀茶饮');
  chk('第 6 个被上限拦截', sixth.ok === false && /5/.test(sixth.reason), sixth.reason);
  const sixth2 = ev(g, `GAME.mut.brands.acceptHandover({ brandId: 'acq-z', name: '外来牌', kind: '粤菜', storeIds: [], storeCount: 1, recentPL: 1, keyPeople: [] })`);
  chk('接纳同样受上限拦截', sixth2.ok === false);
}

console.log('== 8) 负责人不在任 → stage 转 watch；restore 补齐 ==');
{
  const g = newGame();
  const headId = ev(g, 'EMP[3].id');
  ev(g, `GAME.mut.brands.propose({ kind: '茶饮', name: '拾光茶站', hostStoreId: 1, headEmpId: ${headId} })`);
  ev(g, `EMP = EMP.filter(e => e.id !== ${headId})`);
  ev(g, 'GAME.mut.time.advanceDays(1)');
  const b = ev(g, `GAME.sel.brandById('b2')`);
  chk('负责人离任后转 watch', b.stage === 'watch' && b._watchFrom === 'pilot', b.stage);
  const head2 = ev(g, 'EMP[0].id');
  const sh = ev(g, `GAME.mut.brands.setHead('b2', ${head2})`);
  chk('新负责人到任恢复原阶段', sh.ok === true && sh.brand.stage === 'pilot');
  ev(g, `GAME.state.brands.list[1].budget = null; GAME.state.brands.list[1].handover = undefined;`);
  const rs = ev(g, 'brandRestore()');
  chk('brandRestore 补齐缺字段', rs.list[1].budget && typeof rs.list[1].budget.spent === 'number' && rs.list[1].handover === null);
  chk('品牌页 HTML 可渲染且空态/表头在', ev(g, `brandsMatrixHTML().indexOf('集团的品牌') >= 0 && brandsWizardHTML().indexOf('做一个新牌子') >= 0`));
}

console.log('\n自检结果：' + pass + ' 过 / ' + fail + ' 败');
process.exit(fail ? 1 : 0);
