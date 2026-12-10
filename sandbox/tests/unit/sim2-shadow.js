/* SIM V2 影子对账工具（测试侧，PROGRESS-v14 阶段 0 契约）：
 * 同种子同操作下断言「事件汇总 == 报表/总账口径」，不做生产双引擎。
 *
 * 对账口径（每个已结算日 D，日界在 D+1 凌晨结算 D）：
 *   1) 详细店：Σ SIM.payEventsFor(D, storeId).payload.amountC == perStore.revC（逐分）
 *   2) 聚合店：Σ SIM.aggBatchesFor(D, storeId).payload.amountC == perStore.revC（逐分），
 *      且营业中聚合店当日恰 14 个批次（每小时 1 批，拍板定案）
 *   3) 汇总：Σ perStore.revC == round(lastSettle.rev × 100)；cashHistory 中 D 日 rev 与之相等
 *   4) 总账：journalDaily[D+1].byAcct 的 rev_store.inC == Σ(revC − delivC)（2026-12-10
 *      口径裁决 A3/A4：外卖菜品部分签收时已入账，rev_store 只发堂食/自提部分；
 *      delivC 取 SIM.delivSettledC(D, storeId)，与 _payAgg 同源）、rent.outC == ΣrentC、
 *      food.outC == ΣfoodC（落账日在结算日界当天 D+1，金额逐分）
 *   4b) 外卖现金链：journal 当日（D）misc 科目「配送签收」入账 Σ == 配送台账当日已签收单
 *      Σ(amount + fee)（逐分；平台单不走这笔，台账侧同口径排除）；且当日 LEDGER.verify().ok
 *      （总账恒等式 cash == 期初 + Σjournal，覆盖外卖链）
 *   5) 全程：LEDGER.verify().ok（cash == openingC + 已淘汰累计 + Σjournal，逐分），
 *      且 SIM2.balanceAt(今日) == 当前现金（分）
 *
 * 用法：
 *   import { createSim2World, shadowRun } from './sim2-shadow.js';
 *   const g = createSim2World(42);
 *   const rep = shadowRun(g, 5);   // 推进 5 天，逐日对账
 *   expect(rep.ok).toBe(true);     // rep.days[] 每日明细，rep.failures[] 失败说明
 */
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (ctx, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });

/** 真实总账世界：harness 旧九文件 + ledger.js（阶段 0）+ sim.js（阶段 1），固定种子。 */
export function createSim2World(seed) {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'sim.js');
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
  ev(g, 'SIM.setSeed(' + (seed >>> 0) + ')');
  return g;
}

/** 对最近一次结算日做全套影子对账，返回 {day, ok, failures[], detStores, aggStores, revC}。 */
export function shadowCheckLastSettle(g) {
  return ev(g, `
    (() => {
      const failures = [];
      const ls = SIM.lastSettle;
      if (!ls) return { day: -1, ok: false, failures: ['lastSettle 为空'], detStores: 0, aggStores: 0, revC: 0 };
      const D = ls.day;
      let detStores = 0, aggStores = 0, sumRevC = 0, sumRentC = 0, sumFoodC = 0, sumDelivC = 0;
      for (const x of ls.perStore) {
        sumRevC += x.revC; sumRentC += x.rentC; sumFoodC += x.foodC;
        if (!x.agg) {
          try { sumDelivC += (typeof SIM.delivSettledC === 'function') ? SIM.delivSettledC(D, x.storeId) : 0; } catch (e) {}
        }
        if (x.agg) {
          aggStores++;
          const bs = SIM.aggBatchesFor(D, x.storeId);
          const s = bs.reduce((n, e) => n + e.payload.amountC, 0);
          if (s !== x.revC) failures.push('聚合店 ' + x.store + ' 批次 Σ' + s + ' ≠ revC ' + x.revC);
          const st = SIM._aggById[x.storeId];
          const open = st && st.status !== '停业整顿' && st.status !== '装修中';
          if (open && bs.length !== 14) failures.push('聚合店 ' + x.store + ' 批次数 ' + bs.length + ' ≠ 14');
          const ord = bs.reduce((n, e) => n + e.payload.orders, 0);
          if (ord !== x.traffic) failures.push('聚合店 ' + x.store + ' 批次订单 Σ' + ord + ' ≠ traffic ' + x.traffic);
        } else {
          detStores++;
          const s = SIM.payEventsFor(D, x.storeId).reduce((n, e) => n + e.payload.amountC, 0);
          if (s !== x.revC) failures.push('详细店 ' + x.store + ' pay Σ' + s + ' ≠ revC ' + x.revC);
        }
      }
      if (Math.round(ls.rev * 100) !== sumRevC) failures.push('lastSettle.rev×100 ' + Math.round(ls.rev * 100) + ' ≠ ΣrevC ' + sumRevC);
      const ch = SIM.cashHistory.find(h => h.day === D);
      if (!ch) failures.push('cashHistory 缺 ' + D + ' 日');
      else if (Math.round(ch.rev * 100) !== sumRevC) failures.push('cashHistory.rev×100 ' + Math.round(ch.rev * 100) + ' ≠ ΣrevC ' + sumRevC);
      const jd = (GAME.state.money.journalDaily || {})[D + 1];
      if (!jd) failures.push('journalDaily 缺落账日 ' + (D + 1));
      else {
        const ba = jd.byAcct || {};
        const rin = ba.rev_store ? ba.rev_store.inC : 0;
        const rout = ba.rent ? ba.rent.outC : 0;
        const fout = ba.food ? ba.food.outC : 0;
        if (rin !== sumRevC - sumDelivC) failures.push('journal rev_store.inC ' + rin + ' ≠ Σ(revC − delivC) ' + (sumRevC - sumDelivC) + '（ΣrevC ' + sumRevC + ' − 已签收外卖菜品 ' + sumDelivC + '）');
        if (rout !== sumRentC) failures.push('journal rent.outC ' + rout + ' ≠ ΣrentC ' + sumRentC);
        if (fout !== sumFoodC) failures.push('journal food.outC ' + fout + ' ≠ ΣfoodC ' + sumFoodC);
      }
      /* 外卖现金链（A3/A4 裁决）：签收当日 misc「配送签收」入账 == 台账当日已签收单 Σ(amount+fee)；
       * 逐日总账恒等式覆盖外卖链。journal 滚动淘汰已丢当日记录时跳过此项（防误删报）。 */
      const droppedDay = (GAME.state.money.journalDroppedDay || 0);
      if (droppedDay < D) {
        let miscDelivC = 0;
        for (const e of (GAME.state.money.journal || [])) {
          if (e.day === D && e.acct === 'misc' && typeof e.memo === 'string' && e.memo.indexOf('配送签收') === 0) miscDelivC += e.amountC || 0;
        }
        let ledDelivC = 0;
        try {
          const led = (GAME.state.delivery && GAME.state.delivery.ledger) || [];
          for (const x of led) {
            if (x.day === D && x.state === 'signed' && x.channel !== 'platform') ledDelivC += Math.round(((x.amount || 0) + (x.fee || 0)) * 100);
          }
        } catch (e) {}
        if (miscDelivC !== ledDelivC) failures.push('配送签收 misc.inC ' + miscDelivC + ' ≠ 台账 Σ(amount+fee) ' + ledDelivC + '（外卖现金链，day ' + D + '）');
      }
      try {
        const v = LEDGER.verify();
        if (!v.ok) failures.push('LEDGER.verify 不成立（day ' + D + '）：' + JSON.stringify(v));
      } catch (e) { failures.push('LEDGER.verify 抛错（day ' + D + '）：' + (e && e.message)); }
      return { day: D, ok: failures.length === 0, failures, detStores, aggStores, revC: sumRevC };
    })()`);
}

/** 推进 days 天（逐日 tick 1440），每天结算后对账；末尾校验总账恒等式与 balanceAt。 */
export function shadowRun(g, days) {
  const out = { ok: true, days: [], failures: [] };
  for (let i = 0; i < days; i++) {
    ev(g, 'SIM.tick(1440)');
    const r = shadowCheckLastSettle(g);
    out.days.push(r);
    if (!r.ok) { out.ok = false; out.failures.push(...r.failures.map(f => 'day ' + r.day + ': ' + f)); }
  }
  const v = ev(g, 'LEDGER.verify()');
  if (!v.ok) { out.ok = false; out.failures.push('LEDGER.verify 不成立：' + JSON.stringify(v)); }
  const bal = ev(g, 'SIM2.balanceAt(GAME.state.time.day)');
  const cashC = Math.round(ev(g, 'GAME.state.money.cash') * 100);
  if (bal !== cashC) { out.ok = false; out.failures.push('balanceAt(今日) ' + bal + ' ≠ 现金 ' + cashC); }
  return out;
}

/* ================= SIM V2 阶段 2 夹具（SIMV2-STAGE2-SPEC.md §1.2 / §4.2-⑥） ================ */
/** customer/cust2.js 是否已落地（代码组并行开发中；未落地时夹具仍建世界，但 CUST2_READY 为假）。 */
export const cust2Available = fs.existsSync(path.join(SANDBOX, 'customer', 'cust2.js'));

const CUST_LOAD_ORDER = [
  'ledger.js',
  'customer/customers.js',
  'competition/rivals.js',
  'dish/dishes.js',
  'citystats.js',
  'customer/cust2.js', // 未落地时跳过（文件不存在）
  'sim.js',
  'delivery.js',
];

/** 顾客域世界：旧九文件 + ledger + 口碑/竞争/菜品/城市信号 + cust2（若已落地）+ sim + 配送。
 * 顺序同规格 §1.2 拼接顺序。返回 vm 上下文；用 `ev(g, 'typeof CUST2_READY')` 判就绪。
 * 夹具门店（2026-12-10 修复组）：3 家天河区详细店，同商圈多店是 B1/B2/B4/D7/E1/E2
 * 的前置（单店时商圈内占比恒为 1，统计断言无从谈起）；其中 1 号店即 B3/E3 的锚点
 * 店「行无疆·广州1店」（对手粤陈记种子锚点同名，anchorStoreId 落在它身上，贴身距 0.8km）。
 * 2/3 号店座位给到 250（需求捐赠者）：商圈日需求 = Σ seats×4.5×trafficFactor，
 * 只有商圈总需求够大，锚点店午市样本才够（B2 午市 1 小时 n>20、B4 午市 2 小时 n>20
 * 的前置；实测种子间锚点份额波动 5%–14%，按最差种子留足余量）；同时 E1
 * 把目标店座位压到 8 时，商圈需求不随目标店座位塌掉，排队流失才出得来。 */
export function createCustWorld(seed) {
  const g = createGame();
  for (const f of CUST_LOAD_ORDER) {
    const p = path.join(SANDBOX, f);
    if (!fs.existsSync(p)) continue;
    load(g, f);
  }
  ev(g, `(() => {
    const list = GAME.state.stores.list;
    const s1 = list[0];
    Object.assign(s1, { name: '行无疆·广州1店', zone: '天河', kind: '粤菜', seats: 40, staff: 10, area: 200, health: 80, rating: 4.0, lng: 113.325, lat: 23.135, status: '营业中' });
    list.push(
      { id: 2, name: '行无疆·广州2店', city: '广州', zone: '天河', kind: '粤菜', seats: 250, staff: 10, area: 260, health: 80, rating: 4.0, lng: 113.328, lat: 23.137, status: '营业中', mgr: '' },
      { id: 3, name: '行无疆·广州3店', city: '广州', zone: '天河', kind: '快餐', seats: 250, staff: 10, area: 250, health: 78, rating: 4.0, lng: 113.322, lat: 23.133, status: '营业中', mgr: '' },
    );
    return list.length;
  })()`);
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
  ev(g, 'SIM.setSeed(' + (seed >>> 0) + ')');
  if (ev(g, `typeof CUST2_READY !== 'undefined' && CUST2_READY`)) {
    ev(g, 'cust2Ensure()');
  }
  return g;
}

/** 世界是否已就绪阶段 2（cust2.js 已加载且 CUST2_READY 为真）。 */
export function cust2Ready(g) {
  try { return ev(g, `typeof CUST2_READY !== 'undefined' && !!CUST2_READY`) === true; }
  catch (e) { return false; }
}

/* ================= SIM V2 阶段 3 夹具（SIMV2-STAGE3-SPEC.md §1.2 / §7.1-⑤） ================ */
/** employee/emp3.js 是否已落地（代码组并行开发中；未落地时夹具仍建世界，但 EMP3_READY 为假）。 */
export const emp3Available = fs.existsSync(path.join(SANDBOX, 'employee', 'emp3.js'));

/** 员工域世界：在 createCustWorld 基础上再加载 employee/emp3.js（顺序同拼接
 * 顺序：cust2 → emp3 → sim，emp3.js 在 sim.js 之后加载亦可——接线只在运行时读
 * EMP3_READY，不依赖加载时序），随后 emp3Ensure() 生成岗位个体。
 * 返回 vm 上下文；用 `ev(g, 'typeof EMP3_READY')` 判就绪。
 * 门店：沿用 createCustWorld 的 3 家天河区详细店（staff 各 10 人 → 每店
 * 店长 1 + 厨师 3 + 收银 2 + 服务员 4，共 30 人）。 */
export function createEmp3World(seed) {
  const g = createCustWorld(seed);
  const p = path.join(SANDBOX, 'employee', 'emp3.js');
  if (fs.existsSync(p)) load(g, 'employee/emp3.js');
  if (ev(g, `typeof EMP3_READY !== 'undefined' && EMP3_READY`)) {
    ev(g, 'emp3Ensure()');
  }
  return g;
}

/** 世界是否已就绪阶段 3（emp3.js 已加载且 EMP3_READY 为真）。 */
export function emp3Ready(g) {
  try { return ev(g, `typeof EMP3_READY !== 'undefined' && !!EMP3_READY`) === true; }
  catch (e) { return false; }
}

/** 世界是否已应用阶段 3 的 sim.js 接线钩子（EMP3-HOOKS.md 落地后为真）。
 * 钩子未落地时，需要 _custTick / _onDayBoundary / delivery 接线的用例须跳过
 * （与阶段 2 的 CUST2_AVAILABLE 门控同款做法，不把“钩子未到”算成测试失败）。 */
export function emp3HooksApplied(g) {
  try {
    return ev(g, `typeof SIM !== 'undefined' && typeof SIM._deptTickFromEvents === 'function'`) === true;
  } catch (e) { return false; }
}
