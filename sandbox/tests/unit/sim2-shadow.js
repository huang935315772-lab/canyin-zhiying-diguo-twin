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
import { execFileSync } from 'node:child_process';
import { createGame, ev } from './harness.js';

const SANDBOX = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (ctx, f) => runInContext(fs.readFileSync(path.join(SANDBOX, f), 'utf8'), ctx, { filename: f });
/** 磁盘读源（默认）；shadowAB 的 A 侧用 v20Read 覆盖其中三文件。 */
const readDisk = f => fs.readFileSync(path.join(SANDBOX, f), 'utf8');
/** 按给定读源加载一个文件进 vm；读不到（文件不存在 / 读源无此文件）返回 false（跳过）。 */
const loadFrom = (ctx, f, read) => {
  let src = null;
  try { src = read(f); } catch (e) { return false; }
  if (src == null) return false;
  runInContext(src, ctx, { filename: f });
  return true;
};

/** 真实总账世界：harness 旧九文件 + ledger.js（阶段 0）+ sim.js（阶段 1），固定种子。
 * 阶段 5 整切：本世界无 cust2，跑 V1 旧分支——夹具在此置 SIM_V1_FALLBACK = true
 *（生产恒 false；开关是模块级 var，SIM.reset() 不清它）。 */
export function createSim2World(seed) {
  const g = createGame();
  load(g, 'ledger.js');
  load(g, 'sim.js');
  ev(g, 'seedTalent()');
  ev(g, 'enrichEMP()');
  ev(g, 'SIM.reset()');
  ev(g, 'SIM.bind()');
  ev(g, 'SIM.setSeed(' + (seed >>> 0) + ')');
  ev(g, 'SIM_V1_FALLBACK = true');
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
export function createCustWorld(seed, read) {
  read = read || readDisk;
  const g = createGame();
  for (const f of CUST_LOAD_ORDER) {
    loadFrom(g, f, read);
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
export function createEmp3World(seed, read) {
  const g = createCustWorld(seed, read);
  loadFrom(g, 'employee/emp3.js', read || readDisk);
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

/* ================= v2.2 性能专项：68 店全栈世界 ================= */
/** 8 家详细店的后 5 家（与 8 家老店同分布：上海/北京/深圳/杭州各 1 + 上海第 2 家），
 * 与 createEmp3World 自带的 3 家天河区店合为 8 家详细店；聚合店由 SIM.aggStores()
 * 按总量 68 自动补足 60 家。种子固定；第 215 天（预热 1 天后）订单 14306、
 * 营收 ¥472,098（四项性能优化前后逐位一致，见 bench-v22-perf-after.json），
 * 供性能预算回归（sim-perf.test.js）与 bench-v22-perf.mjs 共用。 */
export const FULL68_EXTRA_DETAILED = [
  { id: 4, name: '行无疆·上海1店', city: '上海', zone: '黄浦', kind: '粤菜', seats: 48, staff: 10, area: 230, health: 82, rating: 4.1, lng: 121.475, lat: 31.23, status: '营业中', mgr: '' },
  { id: 5, name: '行无疆·北京1店', city: '北京', zone: '朝阳', kind: '粤菜', seats: 52, staff: 10, area: 240, health: 80, rating: 4.0, lng: 116.44, lat: 39.92, status: '营业中', mgr: '' },
  { id: 6, name: '行无疆·深圳1店', city: '深圳', zone: '福田', kind: '粤菜', seats: 44, staff: 10, area: 210, health: 81, rating: 4.0, lng: 114.06, lat: 22.54, status: '营业中', mgr: '' },
  { id: 7, name: '行无疆·杭州1店', city: '杭州', zone: '西湖', kind: '烘焙', seats: 40, staff: 10, area: 200, health: 79, rating: 4.0, lng: 120.15, lat: 30.26, status: '营业中', mgr: '' },
  { id: 8, name: '行无疆·上海2店', city: '上海', zone: '徐汇', kind: '快餐', seats: 46, staff: 10, area: 220, health: 80, rating: 4.0, lng: 121.43, lat: 31.19, status: '营业中', mgr: '' },
];

export function createFull68World(seed) {
  const g = createEmp3World(seed);
  for (const s of FULL68_EXTRA_DETAILED) {
    ev(g, `GAME.state.stores.list.push(${JSON.stringify(s)})`);
  }
  ev(g, 'emp3Ensure()');           // 为新增 5 家店补岗位个体（幂等，既有店不动）
  ev(g, 'SIM.reset(); SIM.bind();');
  ev(g, 'SIM.setSeed(' + (seed >>> 0) + ')');
  if (ev(g, `typeof CUST2_READY !== 'undefined' && CUST2_READY`)) ev(g, 'cust2Ensure()');
  return g;
}

/** 世界是否已应用阶段 3 的 sim.js 接线钩子（EMP3-HOOKS.md 落地后为真）。
 * 钩子未落地时，需要 _custTick / _onDayBoundary / delivery 接线的用例须跳过
 * （与阶段 2 的 CUST2_AVAILABLE 门控同款做法，不把“钩子未到”算成测试失败）。 */
export function emp3HooksApplied(g) {
  try {
    return ev(g, `typeof SIM !== 'undefined' && typeof SIM._deptTickFromEvents === 'function'`) === true;
  } catch (e) { return false; }
}

/* ================= SIM V2 阶段 5 夹具（SIMV2-STAGE5-SPEC.md §1.2 / §2.2 / §3） ================ */
/** 回放文件是否已落地（replay/replay.js + replay-ui.js，代码组并行开发中）。 */
export const replayAvailable =
  fs.existsSync(path.join(SANDBOX, 'replay', 'replay.js')) &&
  fs.existsSync(path.join(SANDBOX, 'replay', 'replay-ui.js'));

/** 回放世界：在 createEmp3World 基础上再加载 replay/replay.js + replay/replay-ui.js
 * （顺序同拼接顺序：ledger → sim → replay → replay-ui），另加 customer/cust2-ui.js
 * 与 immersion.js（SPEC §6.5-③：R11 视察口径断言要 immStoreVisit 读
 * CUST2UI.storeToday，immersion.js 须加载进夹具世界）。
 * 文件未落地时只建 emp3 世界，replayReady(g) 为假。 */
export function createReplayWorld(seed) {
  const g = createEmp3World(seed);
  for (const f of ['customer/cust2-ui.js', 'immersion.js', 'replay/replay.js', 'replay/replay-ui.js']) {
    const p = path.join(SANDBOX, f);
    if (fs.existsSync(p)) load(g, f);
  }
  return g;
}

/** 世界是否已就绪回放（replay.js 已加载且 REPLAY_READY 为真）。 */
export function replayReady(g) {
  try { return ev(g, `typeof REPLAY_READY !== 'undefined' && !!REPLAY_READY`) === true; }
  catch (e) { return false; }
}

/** v2.0 基线（影子双跑 A 侧）：twin-repo 的 v2.0 提交 3e6d38e。
 * A 侧只取三文件（sim.js / customer/cust2.js / employee/emp3.js）的提交文本，
 * 其余文件与 B 侧共用当前 sandbox（世界构造器同一份，见 SPEC §2.2）；
 * 不许把 v2.0 代码拷进 sandbox/。 */
const TWIN_REPO = path.resolve(SANDBOX, '..', '..', 'twin-repo');
const V20_COMMIT = '3e6d38e';
const V20_FILES = ['sim.js', 'customer/cust2.js', 'employee/emp3.js'];
let _v20Cache = null;

/** v2.0 基线是否可取（twin-repo 是 git 仓库且三文件都在 3e6d38e 提交里）。
 * 惰性探测（带缓存）：只在阶段 5 的 C 组门控里调用，不拖慢 stage2/3 用例。 */
export function v20BaselineAvailable() {
  try {
    for (const f of V20_FILES) {
      execFileSync('git', ['-C', TWIN_REPO, 'cat-file', '-e', `${V20_COMMIT}:sandbox/${f}`], { stdio: 'ignore' });
    }
    return true;
  } catch (e) { return false; }
}

/** A 侧读源：三引擎文件取 v2.0 提交文本，其余走磁盘（与 B 侧同一份）。
 * 导出供 stage5 的 S1 用例直接建 A/B 世界做差异归属（升级计数等）。 */
export function v20Read(f) {
  if (!V20_FILES.includes(f)) return readDisk(f);
  if (!_v20Cache) _v20Cache = {};
  if (!_v20Cache[f]) {
    _v20Cache[f] = execFileSync('git', ['-C', TWIN_REPO, 'show', `${V20_COMMIT}:sandbox/${f}`], { encoding: 'utf8' });
  }
  return _v20Cache[f];
}

/** 影子双跑 A/B 对账（SPEC §2.2）：同一构造器、同一操作序列（只跑 SIM.tick(1440)，
 * 无玩家操作），A 侧 = 冻结的 v2.0 构建，B 侧 = 当前 sandbox 构建，各跑 days 天。
 * 返回 { ok, days: [{seed, day, revA, revB, cashA, cashB, revDiff, cashDiff,
 * cashAbsDiffC, okA, okB}], failures[] }；通过线由调用方按 SPEC 判定
 * （任意一日 |营收差|/营收 <0.5% 且 |现金差|/现金 <0.5%，现金 ~0 的边界日用
 * 绝对差 <¥100 兜底；内部对账不过则 A/B 对账免谈）。
 * 注意：本函数只跑数、不判通过线——差异解释清单（SPEC §2.2 四类归属）由
 * sim2-stage5.test.js 的 C1 用例维护，任何非零差异无解释即失败。 */
export function shadowAB(days, seeds) {
  const out = { ok: true, days: [], failures: [] };
  for (const seed of seeds) {
    const gA = createEmp3World(seed, v20Read);
    const gB = createEmp3World(seed);
    for (let i = 0; i < days; i++) {
      ev(gA, 'SIM.tick(1440)');
      ev(gB, 'SIM.tick(1440)');
      const rA = shadowCheckLastSettle(gA);
      const rB = shadowCheckLastSettle(gB);
      const cashA = Math.round(ev(gA, 'GAME.state.money.cash') * 100);
      const cashB = Math.round(ev(gB, 'GAME.state.money.cash') * 100);
      const revA = rA.revC, revB = rB.revC;
      const rec = {
        seed, day: rB.day, revA, revB, cashA, cashB,
        revDiff: Math.abs(revB - revA) / Math.max(1, Math.abs(revA)),
        cashDiff: Math.abs(cashB - cashA) / Math.max(1, Math.abs(cashA)),
        cashAbsDiffC: Math.abs(cashB - cashA),
        okA: rA.ok, okB: rB.ok,
      };
      out.days.push(rec);
      if (!rA.ok) { out.ok = false; out.failures.push(`seed ${seed} day ${rA.day}：A 侧内部对账失败：${rA.failures.join('；')}`); }
      if (!rB.ok) { out.ok = false; out.failures.push(`seed ${seed} day ${rB.day}：B 侧内部对账失败：${rB.failures.join('；')}`); }
    }
  }
  return out;
}
