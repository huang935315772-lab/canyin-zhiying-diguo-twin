/* ================= 中央数据仓 GAME · 统一数据架构 =================
 * 唯一数据源：时间 / 资金 / 门店 / 员工 / 部门 / 库存订单 / 审批 / 项目 /
 * 跨部门登记表 / 生态 / 计划，状态只存在 GAME.state 里。
 * 旧全局量（gDay、gMin、speed、GAME_CASH、GAME_LOAN、GAME_STORES、GAME_GZ_STORES、
 * EMP、XFLOWS、APPR、BUDGET_HELD、XPROJ2、LIFE、XPROJ/XMEET/XREG/XARCH/XTASK/XWARN）
 * 现在是 GAME 的代理：读与写都走 GAME.state，旧模块不用大改就能继续工作。
 * MOCK.stores 与 BIZ.storesX 不再是两份门店表：wireBIZ() 把它们都接到
 * GAME.state.stores.list 上（同一数组引用）；扩张完成时只写一次。
 * 注意 68 与 8 的区别（原型固有设定，不改数值）：GAME.stores.total = 68 是
 * 全公司门店数，GAME.stores.list 是 8 家详细档案（广州样本 + 新开店），
 * GAME.stores.gz = 8 是广州门店数；三者由 GAME.mut.stores 统一维护。
 * v2.4 按城市分店数：广州仍走 gz（2 家详细 + 6 家聚合，旧口径不动），其余
 * 城市走 state.stores.byCity（深圳 1 / 上海 2 / 北京 2 / 杭州 1 / 成都 0，
 * 均为详细档案现数，无聚合店可分）；读数走 GAME.sel.ourStoreCountByCity(city)，
 * 它按当前城市取数——广州读 gz，其余城市现数门店登记表 list（唯一事实源），
 * byCity 是随存档持久化的快照（写路径 mut / wireBIZ / 读档重建负责同步），
 * 读路径不依赖快照，避免快照过期撒谎。老存档无 byCity 时重建即补齐，不得丢档。
 * 派生指标只在 GAME.sel 里算（单一定：义，每次现算——旧模块会原地改对象字段
 * 如薪资/负荷/编制，跨调用缓存会过期，故意不用；188 人 / 13 部门 / 十几家店
 * 的量级下现算足够快，等写操作全部收敛到 GAME.mut 后再上缓存）。
 * 写操作优先走 GAME.mut（校验 + 版本递增 + 事件）；直接写代理也会触发事件。
 * 事件：GAME.on('money' | 'stores' | 'time' | 'employees' | 'depts' |
 * 'inventory' | 'orders' | 'approvals' | 'projects' | 'cross' | 'eco', fn)，
 * UI 订阅刷新，不再由各模块手动调 updateTopCounters。
 * 注意：本文件只定义数据与规则，不含界面文案；架构术语只出现在注释里，不进界面。
 */
/* 公司经营贷 op385：固定年利率 3.85%，与宏观利率脱钩；借多少到手多少，不扣手续费。
 * 台账在 GAME.state.money.loans（与并行存档工作流共享的位置），GAME_LOAN 仍为债务总额。
 * 新贷款只由 GAME.mut.money.borrowOp385 产生；旧 borrow 的语义不动。 */
const OP385_RATE = 0.0385;
/* ===== 游戏内日历（唯一锚点） =====
 * 锚点：第 214 天 = 2026-12-03（周四），第 1 天 = 2026-05-04（周一）。
 * 所有「第 X 天」显示都经这支日历换算；天数逻辑（tick / 发薪 / 流失 / 甘特）仍用数字天，
 * 存档仍存数字天（format=1 不变）。sim.js 的 SIM.dateOf / weekdayOf 也走这里；
 * sim.js 独立加载时（sim-demo / bench）见该文件内的守卫兜底。 */
const GAME_ANCHOR_DAY = 214;
const GAME_ANCHOR_DATE = new Date(2026, 11, 3);
/* 按城市分店数的城市表（v2.4）：与 expand.js PLAN_CITIES、delivery-map.js
 * DM_CITIES 同款六城；广州的数在 state.stores.gz，其余城市在 byCity。 */
var STORE_CITIES = ['广州', '深圳', '成都', '上海', '北京', '杭州'];
function gameDate(day) { return new Date(GAME_ANCHOR_DATE.getFullYear(), GAME_ANCHOR_DATE.getMonth(), GAME_ANCHOR_DATE.getDate() + (day - GAME_ANCHOR_DAY)); }
function fmtDate(day) { var dt = gameDate(day); return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日'; }
function fmtDateShort(day) { var dt = gameDate(day); return (dt.getMonth() + 1) + '/' + dt.getDate(); }
function gameWeekday(day) { return gameDate(day).getDay(); } // 0=周日 … 6=周六
const GAME = (function () {
  var handlers = {};
  var version = 0;
  var wiredBIZ = false;
  var fbPlans = [];
  var fbDepts = [];

  var state = {
    time: { day: 214, min: 630, speed: 1 },
    money: { cash: 12665700, loan: 1800000, loans: [], journal: [], journalDaily: {}, openingC: 1266570000, journalDroppedC: 0, cash415: 1 }, // loans：经营贷 op385 台账，元素 {id, kind:'op385', principal, balance, rate, takenDay, lastInterestDay}；loan 仍为债务总额（含开局 ¥180 万旧贷，旧贷不在台账里、不按 3.85% 计息）
    /* SIM V2 阶段 0（sandbox/ledger.js）：journal 资金总账（整数分，滚动 4000 条，
     * 淘汰累计 journalDroppedC / journalDroppedDay）、journalDaily 日汇总、openingC 期初（分，
     * 种子值 = 种子现金 12665700 元 ×100；老存档接管由 ledger.js sim2Ensure 懒初始化）。
     * v4.15 现金量级：68 店/累计营收约 1.76 亿/日营收约 60 万，旧种子
     * 26.57 万不到半天营收。1266.57 万 ≈ 21 天营收，来源倒算：
     * 股东投入 1000 万（capital regCapitalC）+ 历史留存 875.37 万
     * （累计营收约 5.0% 净留存）+ 旧贷 180 万 − 68 店装修设备原值
     * 788.8 万（68×11.6 万）= 1266.57 万；押金/存货/应收与应付等
     * 营运占用互抵余差藏在留存倒算里（fin3 资产负债表同口径）。
     * cash415=1 为迁移标记：旧档无标记读档时 save.js 一次补足
     * 期初差额 1240 万（cash 与 openingC 同步），存回后不再重复。 */
    /* 事件日志 Tier A：关键事件结构化记录，随主存档保存，保留 30 天滚动（ledger.js EVLOG）；
     * Tier B 逐客/批次全事件只进运行时缓冲 SIM2.tierB，不进 state（SIMV2-DESIGN §4.2）。 */
    evlog: [],
    /* SIM V2 引擎自有状态：seqNext 全局序号、snapMarks/snapshots 每 7 日轻快照（环 5）、
     * aggSeeded 聚合层种子标记、ledgerSeeded 总账接管标记（ledger.js 维护）。 */
    sim2: { seqNext: 1, snapMarks: [], aggSeeded: false, snapshots: [], ledgerSeeded: false }, // cust 子域（sim2.cust：seeded/zones/demandAcc/dayStats/rivalCaptured/daySummaryDone/_day/firstDemandSeq）由 cust2.js 的 cust2Ensure() 懒种子，不写进字面量，老档读入不丢档；emp3 子域（sim2.emp3：seeded/staff/plans/escalations/dayStats/revHist/daySummaryDone/agg/_day/planSeq/reassignLeft/escStreak/escCool/healthLines/_mgrKeys）由 employee/emp3.js 的 emp3Ensure() 懒种子，同款手法
    stores: { total: 68, gz: 8, list: [], byCity: { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 } },
    employees: { list: null, flows: [] },
    depts: {
      get list() { try { return (typeof DEPTS !== 'undefined' && DEPTS) ? DEPTS : fbDepts; } catch (e) { return fbDepts; } },
      set list(v) { fbDepts = v || []; },
    },
    inventory: { items: null, orders: null, candidates: null },
    approvals: { list: null, held: {} },
    projects: { list: null },
    get plans() { try { return (typeof PLANS !== 'undefined' && PLANS) ? PLANS : fbPlans; } catch (e) { return fbPlans; } },
    set plans(v) { fbPlans = v || []; },
    cross: { proj: null, meet: null, reg: null, arch: null, task: null, warn: null },
    eco: { feed: [], plans: [], planSeq: 0, trend: null, lastDay: null, lastPayDay: -1, resignMonth: -1 },
    /* 配送域：sandbox/delivery.js 懒种子（orders/riders/providers/zones/ledger/stats）；
     * 存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②b。 */
    delivery: null,
    /* 外卖平台域：sandbox/platform/platforms.js 懒种子（channels/contracts/storefronts/
     * orders/settlements/events）；存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②k。 */
    platforms: null,
    /* 企业信用域：sandbox/credit/credit.js 懒种子（ledger/loanNotes/taxGrade/public/
     * inquiries/repairs/tier）；存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②c。 */
    credit: null,
    /* 银行域：sandbox/bank/bank.js 懒种子（存款/银行贷款/LPR/基本户）；
     * 存档整体克隆时自动进档，恢复见 save.js ②d。 */
    bank: null,
    /* 竞争域：sandbox/competition/rivals.js 懒种子（brands/stores/pressure/log）；
     * 存档整体克隆时自动进档，恢复见 save.js ②e。 */
    rivals: null,
    /* 顾客口碑域：sandbox/customer/customers.js 懒种子（mix/rep/complaints/members）；
     * 存档整体克隆时自动进档，恢复见 save.js ②f。 */
    customers: null,
    /* 会员与私域域：sandbox/member/member.js 懒种子（cells/points/stored/tiers/
     * concession/log）；接管 customers.members 为唯一来源，存档整体克隆时自动
     * 进 twin_save_v1，恢复见 save.js ②k。 */
    member: null,
    /* 菜品域：sandbox/dish/dishes.js 懒种子（library/menu/team/stock/ledger）；
     * 存档整体克隆时自动进档，恢复见 save.js ②g。 */
    dishes: null,
    /* 资本市场域：sandbox/capital/capital.js 懒种子（双账户/持仓/订单/流水/股权）；
     * 存档整体克隆时自动进档，恢复见 save.js ②h。 */
    capital: null,
    /* 估值域：sandbox/finance/accounting.js 懒种子（finHistory/adjustments/paramSets/
     * reports/compTx/openingBS）；存档整体克隆 GAME.state 时自动进 twin_save_v1，
     * 恢复见 save.js ②i。 */
    valuation: null,
    /* 中央厨房域：sandbox/kitchen/kitchen.js 懒种子（kitchens/parks/semis/fleet/
     * routes/ledger/usage）；存档整体克隆时自动进档，恢复见 save.js ②k。 */
    kitchen: null,
    /* 危机域：sandbox/crisis/crisis.js 懒种子（active/omens/log/counters）；
     * 存档整体克隆时自动进档，恢复见 save.js ②k。 */
    crisis: null,
    /* 沉浸感域：sandbox/immersion.js 懒种子（queue/current/doneLog/prestige/
     * supplier/talkLog/...）；存档整体克隆时自动进 twin_save_v1，恢复见
     * save.js ②k（immRestore），format 仍为 1。v1.6 */
    immersion: null,
    /* 收购并购域：sandbox/acquire/acquire.js 懒种子（market/deals/bids/holdings/
     * inbound/watch）；存档整体克隆时自动进档，恢复见 save.js ②k。 */
    acquire: null,
    /* 加盟域：sandbox/franchise/franchise.js 懒种子（quota/candidates/partners/
     * stores/ledger/disputes/deposits）；存档整体克隆时自动进档，恢复见 save.js ②k。 */
    franchise: null,
    /* 多品牌域：sandbox/brands/brands.js 懒种子（list/seq/_day）；
     * 存档整体克隆时自动进档，恢复见 save.js ②k。 */
    brands: null,
    /* 门店装修与换店长台账：sandbox/storeops/storeops.js 懒种子（seq/log/_day）；
     * 门店自身 reno/mgrHistory/mgrHandover 随 stores 列表进档，恢复见 save.js。 */
    storeops: null,
    /* 营销实验域：sandbox/marketing/abtest.js 懒种子（seq/current/history/rollout/_day）；
     * 存档整体克隆时自动进档，恢复见 save.js。 */
    abtest: null,
  };

  function bump() { version++; }
  function emit(ev, payload) {
    var list = handlers[ev];
    if (!list || !list.length) return;
    list.slice().forEach(function (fn) {
      try { fn(payload); } catch (e) { if (typeof console !== 'undefined' && console.error) console.error('[GAME] 事件处理失败 ' + ev, e); }
    });
  }
  function on(ev, fn) { if (typeof fn !== 'function') return; (handlers[ev] = handlers[ev] || []).push(fn); }
  function off(ev, fn) { var l = handlers[ev]; if (!l) return; var i = l.indexOf(fn); if (i >= 0) l.splice(i, 1); }

  function pxGlobal(name, get, set) {
    try { Object.defineProperty(globalThis, name, { configurable: true, enumerable: true, get: get, set: set }); } catch (e) { /* 已有同名词法绑定时跳过（不应发生：相关 let/const 声明已随迁移删除） */ }
  }
  function pxObj(obj, key, get, set) {
    try { Object.defineProperty(obj, key, { configurable: true, enumerable: true, get: get, set: set }); } catch (e) { /* 忽略 */ }
  }

  /* ---------------- selectors：派生指标只在这里算 ---------------- */
  var sel = {
    day: function () { return state.time.day; },
    min: function () { return state.time.min; },
    dateStr: function () { var dt = gameDate(state.time.day); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); },
    timeStr: function () { var hh = String(Math.floor(state.time.min / 60)).padStart(2, '0'), mm = String(Math.floor(state.time.min % 60)).padStart(2, '0'); return fmtDate(state.time.day) + ' ' + hh + ':' + mm; },
    cash: function () { return state.money.cash; },
    loan: function () { return state.money.loan; },
    /* 经营贷 op385 台账派生：余额合计 / 台账明细 / 按当前余额算的每天利息 */
    op385Balance: function () { var l = state.money.loans || []; return l.reduce(function (n, x) { return n + ((x && x.kind === 'op385') ? (x.balance || 0) : 0); }, 0); },
    op385Loans: function () { return (state.money.loans || []).filter(function (x) { return x && x.kind === 'op385'; }); },
    op385DailyInterest: function () { return Math.round(sel.op385Balance() * OP385_RATE / 365); },
    heldTotal: function () { var h = state.approvals.held, n = 0; for (var k in h) n += h[k] || 0; return n; },
    heldByDept: function (id) { return state.approvals.held[id] || 0; },
    storeCount: function () { return state.stores.total; },
    gzStoreCount: function () { return state.stores.gz; },
    /* 按城市计我们门店数（v2.4，顶栏「本市 N 家」与各城面板共用）：
     * 广州读 gz（2 家详细 + 6 家聚合，旧口径不动）；其余城市现数门店登记表
     * list（唯一事实源：8 家详细档案 + 之后新开/并购的店）；city 省略时取当前城市。
     * 未知城市也现数（0 家起），不回退广州、不编数。 */
    ourStoreCountByCity: function (city) {
      var k = city || sel.currentCity();
      if (k === '广州' || k === '广州市') return state.stores.gz;
      return sel.storeByCity(k).length;
    },
    /* 各城我们门店数一览（广州 gz + 其余城市 byCity 快照；快照由写路径同步，
     * 与现数口径一致，见 mut.stores.rebuildByCity）。 */
    ourStoreCounts: function () {
      var out = { '广州': state.stores.gz };
      var bc = state.stores.byCity || {};
      for (var i = 0; i < STORE_CITIES.length; i++) {
        var c = STORE_CITIES[i];
        if (c === '广州') continue;
        out[c] = (typeof bc[c] === 'number') ? bc[c] : sel.storeByCity(c).length;
      }
      return out;
    },
    storeList: function () { return state.stores.list; },
    storeById: function (id) { var l = state.stores.list; for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; },
    storeByCity: function (city) { return state.stores.list.filter(function (s) { return s.city === city; }); },
    storeRevenueTotal: function () { return state.stores.list.reduce(function (n, s) { return n + (s.revenue || 0); }, 0); },
    avgHealth: function () { var l = state.stores.list; if (!l.length) return 0; return Math.round(l.reduce(function (n, s) { return n + (s.health || 0); }, 0) / l.length); },
    totalStaff: function () { var l = state.employees.list; return l ? l.length : 0; },
    staffedByDept: function (id) { if (typeof deptStaffed === 'function') return deptStaffed(id); var l = state.employees.list, n = 0; if (l) for (var i = 0; i < l.length; i++) if (l[i].dept === id) n++; return n; },
    laborCost: function () { if (typeof deptLaborCost === 'function') return state.depts.list.reduce(function (n, d) { return n + deptLaborCost(d); }, 0); var l = state.employees.list, n = 0; if (l) for (var i = 0; i < l.length; i++) n += l[i].salary || 0; return n; },
    laborCostByDept: function (id) { var d = sel.dept(id); if (!d) return 0; if (typeof deptLaborCost === 'function') return deptLaborCost(d); var l = state.employees.list, n = 0; if (l) for (var i = 0; i < l.length; i++) if (l[i].dept === id) n += l[i].salary || 0; return n; },
    avgAbility: function () { var l = state.employees.list; if (!l || !l.length) return 0; return Math.round(l.reduce(function (n, e) { return n + (e.ability || 0); }, 0) / l.length); },
    avgWorkload: function () { var l = state.employees.list; if (!l || !l.length) return 0; return Math.round(l.reduce(function (n, e) { return n + (e.workload || 0); }, 0) / l.length); },
    avgAttrition: function () { var ds = state.depts.list; if (!ds.length || typeof deptAttrition !== 'function') return 0; return +(ds.reduce(function (n, d) { return n + deptAttrition(d); }, 0) / ds.length).toFixed(1); },
    highRiskStaff: function () { var l = state.employees.list; if (!l) return []; return l.filter(function (e) { return e.risk === '高'; }); },
    dept: function (id) { var ds = state.depts.list; for (var i = 0; i < ds.length; i++) if (ds[i].id === id) return ds[i]; return null; },
    deptEff: function (d) { if (typeof d === 'string') d = sel.dept(d); if (!d) return 0; if (typeof deptEffLive === 'function') return deptEffLive(d); return d.eff || 0; },
    deptAttrition: function (d) { if (typeof d === 'string') d = sel.dept(d); if (!d) return 0; if (typeof deptAttrition === 'function') return deptAttrition(d); return 0; },
    collab: function (a, b) { if (typeof collabScore === 'function') return collabScore(a, b); return a === b ? 100 : 80; },
    collabIdx: function (d) { if (typeof d === 'string') d = sel.dept(d); if (!d) return 0; if (typeof deptCollabIdx === 'function') return deptCollabIdx(d); return 0; },
    hcTotal: function () { return state.depts.list.reduce(function (n, d) { return n + (d.hc || 0); }, 0); },
    invItems: function () { return state.inventory.items || []; },
    lowStock: function () { return sel.invItems().filter(function (it) { return (it[3] || 99) < 2; }); },
    orders: function () { return state.inventory.orders || []; },
    pendingOrders: function () { return sel.orders().filter(function (o) { return o[4] === '待审批'; }); },
    candidates: function () { return state.inventory.candidates || {}; },
    pendingApprCount: function () { var l = state.approvals.list; if (l) return l.filter(function (a) { return a.status === '待审批'; }).length; if (typeof apprCount === 'function') return apprCount(); return 0; },
    activePlans: function () { return state.plans.filter(function (p) { return p.status === 'active'; }); },
    activeProjects: function () { var l = state.projects.list; if (!l) return []; return l.filter(function (p) { return p.st === '进行中'; }); },
    /* 城市数据（广州 / 深圳 / 成都）：派生指标在 sandbox/citystats.js 里算，这里只留薄代理；
     * citystats.js 未加载时回退到 0/空值，不抛错；city 省略时取当前城市（delivery-map 状态），
     * 地图未加载时当前城市回总部所在城市广州 */
    currentCity: function () { try { if (typeof DeliveryMap !== 'undefined' && DeliveryMap && typeof DeliveryMap.city === 'function') { var c = DeliveryMap.city(); if (c) return c; } } catch (e) {} return '广州'; },
    cityFacts: function (city) { if (typeof cityReal === 'function') return cityReal(city || sel.currentCity()); return (typeof CITY_REAL !== 'undefined') ? CITY_REAL : null; },
    cityMarketDay: function (city) { if (typeof cityMarketDay === 'function') return cityMarketDay(sel.day(), city || sel.currentCity()); return 0; },
    cityMarketDaySoFar: function (city) { if (typeof cityMarketDaySoFar === 'function') return cityMarketDaySoFar(sel.day(), sel.min(), city || sel.currentCity()); return 0; },
    cityStoreCount: function (city) { if (typeof cityStoreCount === 'function') return cityStoreCount(sel.day(), city || sel.currentCity()); return 0; },
    cityOurShare: function (city) { if (typeof cityOurShare === 'function') return cityOurShare(sel.day(), sel.min(), city || sel.currentCity()); return 0; },
    cityDistrictStats: function (city) { if (typeof cityDistrictStats === 'function') return cityDistrictStats(sel.day(), city || sel.currentCity()); return []; },
    cityFlowCurve: function (city) { if (typeof cityFlowCurve === 'function') return cityFlowCurve(sel.day(), sel.min(), city || sel.currentCity()); return null; },
    cityWeather: function () { if (typeof cityWeather === 'function') return cityWeather(sel.day()); return null; },
    cityRivals: function () { if (typeof cityRivals === 'function') return cityRivals(); return null; },
    cityCategoryHeat: function () { if (typeof cityCategoryHeat === 'function') return cityCategoryHeat(); return []; },
    cityPrices: function () { if (typeof cityPrices === 'function') return cityPrices(sel.day()); return []; },
    cityEventsToday: function () { if (typeof cityEventsToday === 'function') return cityEventsToday(sel.day()); return null; },
    cityDelivery: function () { if (typeof cityDelivery === 'function') return cityDelivery(); return null; },
    cityShareTrend: function (days, city) { if (typeof cityShareTrend === 'function') return cityShareTrend(days || 7, city || sel.currentCity()); return { rows: [], avg: 0, recorded: 0 }; },
    cityPanelValues: function (city) { if (typeof cityPanelValues === 'function') return cityPanelValues(sel.day(), sel.min(), city || sel.currentCity()); return null; },
    /* 配送（sandbox/delivery.js）：派生指标只在这里算，delivery.js 未加载时回退 0/空值；
     * 读之前先懒种子一次（delivState），否则 delivery 域还是 null。 */
    delivToday: function () { if (!state.delivery && typeof delivState === 'function') { try { delivState(); } catch (e) {} } var d = state.delivery; return (d && d.stats) ? (d.stats.todayDeliv || 0) : 0; },
    delivOnTimeRate: function () { if (!state.delivery && typeof delivState === 'function') { try { delivState(); } catch (e) {} } var d = state.delivery; if (!d || !d.stats || !d.stats.todayDeliv) return 100; return Math.round(d.stats.todayOnTime / d.stats.todayDeliv * 100); },
    delivProfitToday: function () { if (!state.delivery && typeof delivState === 'function') { try { delivState(); } catch (e) {} } var d = state.delivery; return (d && d.stats) ? (d.stats.todayProfit || 0) : 0; },
    delivRiderAvailable: function () { if (!state.delivery && typeof delivState === 'function') { try { delivState(); } catch (e) {} } var d = state.delivery; if (!d || !d.riders) return 0; return d.riders.filter(function (r) { return r.status === 'idle'; }).length; },
    delivActiveOrders: function () { if (!state.delivery && typeof delivState === 'function') { try { delivState(); } catch (e) {} } var d = state.delivery; if (!d || !d.orders) return 0; return d.orders.filter(function (o) { return ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0; }).length; },
    delivRepurchase: function () { if (!state.delivery && typeof delivState === 'function') { try { delivState(); } catch (e) {} } var d = state.delivery; return (d && d.stats) ? (d.stats.repurchase || (typeof DELIV_REPURCHASE_BASE === 'number' ? DELIV_REPURCHASE_BASE : 41)) : (typeof DELIV_REPURCHASE_BASE === 'number' ? DELIV_REPURCHASE_BASE : 41); },
    delivStats: function () { if (!state.delivery && typeof delivState === 'function') { try { delivState(); } catch (e) {} } var d = state.delivery; return (d && d.stats) ? d.stats : { todayDeliv: 0, todayOnTime: 0, todayTimeout: 0, todayAnomaly: 0, todayProfit: 0, repurchase: (typeof DELIV_REPURCHASE_BASE === 'number' ? DELIV_REPURCHASE_BASE : 41) }; },
    /* 顾客 Agent（sandbox/customer/cust2.js，SIM V2 阶段 2）：只读薄代理，cust2.js 未加载时回退 0/空值 */
    cust2Today: function (store) { if (typeof CUST2 !== 'undefined' && CUST2 && typeof CUST2.todayArrived === 'function') return CUST2.todayArrived(store && store.id); return 0; },
    cust2SegMix: function () { if (typeof CUST2 !== 'undefined' && CUST2 && typeof CUST2.segMixToday === 'function') return CUST2.segMixToday(); return { office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 }; },
    cust2Queue: function (store) { if (typeof CUST2 !== 'undefined' && CUST2 && typeof CUST2.queue === 'function') return CUST2.queue(store && store.id); return 0; },
    cust2LostToday: function (store) { if (typeof CUST2 !== 'undefined' && CUST2 && typeof CUST2.lostToday === 'function') return CUST2.lostToday(store && store.id); return 0; },
    /* 员工 Agent（sandbox/employee/emp3.js，SIM V2 阶段 3）：只读薄代理，emp3.js 未加载时回退 0 */
    emp3Count: function (store) { if (typeof EMP3 !== 'undefined' && EMP3 && typeof EMP3.count === 'function') return EMP3.count(store && store.id); return 0; },
    emp3AvgFatigue: function (store) { if (typeof EMP3 !== 'undefined' && EMP3 && typeof EMP3.avgFatigue === 'function') return EMP3.avgFatigue(store && store.id); return 0; },
    emp3CookAvgMin: function (store) { if (typeof EMP3 !== 'undefined' && EMP3 && typeof EMP3.cookAvgMinToday === 'function') return EMP3.cookAvgMinToday(store && store.id); return 0; },
    emp3QueueWait: function (store) { if (typeof EMP3 !== 'undefined' && EMP3 && typeof EMP3.queueWaitToday === 'function') return EMP3.queueWaitToday(store && store.id); return 0; },
  };

  /* ---------------- mutations：写操作走这里（校验 + 版本 + 事件） ---------------- */
  /* SIM V2 阶段 0：资金写操作优先经总账 LEDGER.post 落账（ledger.js 未加载时
   * 返回 null，调用方回退旧路径直改现金，行为与 V1 完全一致）。
   * LEDGER.post 已负责改现金 + bump，mut 只负责校验与按原 type 发一次 'money' 事件。 */
  function ledgerPostOrNull(o) {
    try { if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') return LEDGER.post(o); } catch (e) {}
    return null;
  }
  /* spend/earn 的 opts 归一：第二参 why 可为字符串（旧调用）或 opts 对象，
   * 第三参 opts = {acct, bizRef, memo}；无 opts 时落 misc / {type:'legacy'}。 */
  function moneyOpts(why, opts) {
    var o = (why && typeof why === 'object') ? why : (opts || {});
    return {
      acct: o.acct || 'misc',
      bizRef: (o.bizRef && typeof o.bizRef === 'object') ? o.bizRef : { type: 'legacy' },
      memo: o.memo || (typeof why === 'string' ? why : '')
    };
  }

  /* 按城市分店数快照维护（v2.4）：非广州城市的 byCity 计数；广州走 gz。
   * rebuildByCity 按门店登记表 list 现数（唯一事实源），供 wireBIZ（接线时
   * list 整体换掉）、读档恢复（老档无 byCity 时补齐）调用；add/addMany
   * 只做增量 +1。读数不走快照（见 sel.ourStoreCountByCity），快照只随存档
   * 持久化、供巡检直读。 */
  function bumpByCity(city) {
    if (!city || city === '广州' || city === '广州市') return;
    if (!state.stores.byCity) state.stores.byCity = {};
    state.stores.byCity[city] = (state.stores.byCity[city] || 0) + 1;
  }
  function rebuildByCity() {
    var bc = {};
    for (var i = 0; i < STORE_CITIES.length; i++) { var c = STORE_CITIES[i]; if (c !== '广州') bc[c] = 0; }
    var list = state.stores.list || [];
    for (var j = 0; j < list.length; j++) {
      var s = list[j];
      if (!s || !s.city || s.city === '广州' || s.city === '广州市') continue;
      bc[s.city] = (bc[s.city] || 0) + 1;
    }
    state.stores.byCity = bc;
    return bc;
  }

  var mut = {
    money: {
      spend: function (amount, why, opts) {
        amount = Math.round(+amount || 0);
        /* v3.25 B 组：无限数/天文数不进资金出口（与存档现金封顶同界） */
        if (!isFinite(amount) || amount <= 0 || amount > 1e12) return false;
        if (state.money.cash < amount) return false;
        /* 储值存管备付约束（MEMBER 稿 §5.3/§5.5，v1.5.1 修复落点）：
         * 冻结是会员储值池自身的备付约束，不是公司现金的支出闸门——
         * 普通经营 spend 只受上面的现金充足性约束，任何情况下不得因
         * 冻结额被判死（种子储值 ¥386 万的冻结额远大于开局现金，旧实现
         * 把全游戏支出锁死，已废除）。
         * 只有从储值池出账才受约束：调用方须显式传 opts.fromStoredPool
         * === true（opts 也可作第二参传入）。池出账单笔不得超过
         * 「储值余额 − 存管冻结额」（即可动用部分，余额的 70%）；超限
         * 视为动用存管备付，记 credit「预付资金风险」信号 + feed 提示
         * 并 return false。member.js 未加载（无 storedEscrowFrozen /
         * storedLiability）时池余额按 0 处理，池出账直接 false。
         * opts.escrowExempt 保留兼容：旧调用带它不再有任何拦截差异。 */
        var rawOpts = (why && typeof why === 'object') ? why : (opts || {});
        if (rawOpts.fromStoredPool === true) {
          var poolBal = null, poolFrozen = 0;
          try {
            if (sel && typeof sel.storedEscrowFrozen === 'function' && typeof sel.storedLiability === 'function') {
              poolBal = +sel.storedLiability() || 0;
              poolFrozen = +sel.storedEscrowFrozen() || 0;
            }
          } catch (e) { poolBal = null; }
          var poolUsable = (poolBal === null) ? 0 : Math.max(0, poolBal - poolFrozen);
          if (amount > poolUsable) {
            try { if (typeof feedAdd === 'function') feedAdd('会员储值', '有一笔会员储值的钱要动到存管备付，已拦下'); } catch (e) {}
            try { if (GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') GAME.mut.credit.record('公共', '预付资金风险', 'member', { level: '提示', note: '储值池出账试图动用存管冻结额，已拦截' }); } catch (e) {}
            return false;
          }
        }
        var o = moneyOpts(why, opts);
        var entry = ledgerPostOrNull({ acct: o.acct, amountC: -amount * 100, bizRef: o.bizRef, memo: o.memo });
        if (!entry) { state.money.cash -= amount; bump(); }
        emit('money', { type: 'spend', amount: amount, why: typeof why === 'string' ? why : '', entry: entry || undefined, cash: state.money.cash, loan: state.money.loan });
        return true;
      },
      earn: function (amount, why, opts) {
        amount = Math.round(+amount || 0);
        if (!isFinite(amount) || amount <= 0 || amount > 1e12) return false;
        var o = moneyOpts(why, opts);
        var entry = ledgerPostOrNull({ acct: o.acct, amountC: amount * 100, bizRef: o.bizRef, memo: o.memo });
        if (!entry) { state.money.cash += amount; bump(); }
        emit('money', { type: 'earn', amount: amount, why: typeof why === 'string' ? why : '', entry: entry || undefined, cash: state.money.cash, loan: state.money.loan });
        return true;
      },
      borrow: function (amount) {
        amount = Math.ceil((+amount || 0) / 10000) * 10000;
        if (!isFinite(amount) || amount <= 0 || amount > 1e12) return 0;
        state.money.loan += amount;
        /* 现金经总账落 loan_in（银行放款等走此入口，不落账会打穿总账恒等式；
         * 按万取整等旧语义不变，ledger.js 未加载时回退直改现金） */
        var entry = ledgerPostOrNull({ acct: 'loan_in', amountC: amount * 100, bizRef: { type: 'legacy' }, memo: '借款' });
        if (!entry) { state.money.cash += amount; bump(); }
        emit('money', { type: 'borrow', amount: amount, entry: entry || undefined, cash: state.money.cash, loan: state.money.loan });
        return amount;
      },
      repay: function (amount) {
        amount = Math.round(+amount || 0);
        var pay = Math.min(amount, state.money.cash, state.money.loan);
        if (pay <= 0) return 0;
        /* 先还经营贷台账（最早借的先还），剩下的再抵其余贷款；现金与债务总额只动一次。
         * 现金经总账落 loan_out 一笔（阶段 0 起 repay 内部走总账，签名不变）。 */
        var rest = pay, loans = state.money.loans || [], firstLoanId = null;
        for (var i = 0; i < loans.length && rest > 0; i++) {
          var ln = loans[i];
          if (!ln || ln.kind !== 'op385' || !(ln.balance > 0)) continue;
          if (!firstLoanId) firstLoanId = ln.id;
          var cut = Math.min(ln.balance, rest);
          ln.balance -= cut; rest -= cut;
        }
        var entry = ledgerPostOrNull({ acct: 'loan_out', amountC: -pay * 100, bizRef: { type: 'loan', id: firstLoanId }, memo: '偿还贷款' });
        if (!entry) { state.money.cash -= pay; bump(); }
        state.money.loan -= pay;
        emit('money', { type: 'repay', amount: pay, entry: entry || undefined, cash: state.money.cash, loan: state.money.loan });
        return pay;
      },
      /* 公司经营贷 op385：唯一产生台账记录的入口。借多少到手多少，不扣手续费、不取整；
       * 债务 += 本金、现金 += 本金，台账记一笔 {id, kind:'op385', principal, balance, rate:0.0385, takenDay}。
       * 旧 borrow 的语义不动（按万取整、不记台账）。 */
      borrowOp385: function (amount) {
        amount = Math.round(+amount || 0);
        if (!isFinite(amount) || amount <= 0 || amount > 1e12) return 0;
        var loans = state.money.loans || (state.money.loans = []);
        var ln = { id: 'op385-' + (loans.length + 1), kind: 'op385', principal: amount, balance: amount, rate: OP385_RATE, takenDay: state.time.day, lastInterestDay: state.time.day };
        loans.push(ln);
        state.money.loan += amount;
        /* 现金经总账落 loan_in 一笔（阶段 0 起借入走总账，签名与 3.85% 口径不变） */
        var entry = ledgerPostOrNull({ acct: 'loan_in', amountC: amount * 100, bizRef: { type: 'loan', id: ln.id }, memo: '经营贷借入' });
        if (!entry) { state.money.cash += amount; bump(); }
        emit('money', { type: 'borrowOp385', amount: amount, loanId: ln.id, entry: entry || undefined, cash: state.money.cash, loan: state.money.loan });
        try { if (typeof histRecord === 'function') histRecord('融资', '借入经营贷 ¥' + amount.toLocaleString(), '年利率 3.85%，借入后公司现金 ¥' + Math.round(state.money.cash).toLocaleString(), amount); } catch (e) {}
        return amount;
      },
      /* 经营贷按日计息：对每笔余额 > 0 的 op385 贷款收利息 = 余额 × 3.85% / 365 × 自上次计息起的天数，
       * 利息从现金扣，余额不变；余额为 0 的停计。按 lastInterestDay 去重：同一天重复调只收一次，
       * 快进多日按跨度一次计。现金不够付当日利息时，先扣光现金，差额计入该笔余额（利滚入本金），
       * 债务总额同步增加，台账与总额始终一致。返回本次共收的利息（元，取整后）。 */
      accrueOp385Interest: function () {
        var loans = state.money.loans || (state.money.loans = []);
        var day = state.time.day, total = 0, changed = false, postedAny = false;
        loans.forEach(function (ln) {
          if (!ln || ln.kind !== 'op385' || !(ln.balance > 0)) return;
          var last = (ln.lastInterestDay != null) ? ln.lastInterestDay : ln.takenDay;
          var days = day - last;
          if (days <= 0) return;
          ln.lastInterestDay = day;
          /* v3.25 B 组：台账利率写坏（天文数）不把利息打成无穷滚进本金 */
          var rate = (typeof ln.rate === 'number' && isFinite(ln.rate) && ln.rate > 0)
            ? Math.min(1, ln.rate) : OP385_RATE;
          var interest = Math.round(ln.balance * rate * days / 365);
          if (!isFinite(interest) || interest <= 0) return;
          var pay = Math.min(interest, state.money.cash);
          /* 实付利息经总账逐笔落 interest（bizRef 指向该笔贷款）；利滚入本金的部分
           * 不动现金、不落 journal（总账只记现金流），余额/债务总额照旧同步。 */
          var entry = pay > 0 ? ledgerPostOrNull({ acct: 'interest', amountC: -pay * 100, bizRef: { type: 'loan', id: ln.id }, memo: '经营贷利息' }) : null;
          if (pay > 0 && !entry) state.money.cash -= pay;
          if (entry) postedAny = true;
          if (pay < interest) { var cap = interest - pay; ln.balance += cap; state.money.loan += cap; }
          total += interest; changed = true;
        });
        if (changed) { if (!postedAny) bump(); emit('money', { type: 'interestOp385', amount: total, cash: state.money.cash, loan: state.money.loan }); }
        return total;
      },
    },
    time: {
      advanceDays: function (n) {
        n = Math.round(+n || 0);
        /* v3.25 B 组：无限数不进时钟，天数封顶与存档同界 [1,36500] */
        if (!isFinite(n) || !n) return state.time.day;
        state.time.day = Math.max(1, Math.min(36500, state.time.day + n));
        bump(); emit('time', { day: state.time.day, min: state.time.min });
        return state.time.day;
      },
      advanceMinutes: function (m) {
        m = +m || 0;
        /* v3.25 B 组：旧实现逐分钟 while 归一，Infinity/天文分钟
         * 永不返回（挂死）；改算术归一，无限数直接不动时钟。 */
        if (!isFinite(m)) return state.time.day;
        var total = state.time.min + m;
        var dayDelta = Math.floor(total / 1440);
        state.time.min = total - dayDelta * 1440;
        state.time.day = Math.max(1, Math.min(36500, state.time.day + dayDelta));
        bump(); emit('time', { day: state.time.day, min: state.time.min });
        return state.time.day;
      },
    },
    stores: {
      rebuildByCity: rebuildByCity,
      add: function (store) {
        if (!state.stores.list) state.stores.list = [];
        state.stores.list.push(store);
        state.stores.total++;
        if (store && store.city === '广州') state.stores.gz++;
        bumpByCity(store && store.city);
        bump(); emit('stores', { type: 'add', store: store, total: state.stores.total, gz: state.stores.gz });
        return store;
      },
      addMany: function (list) {
        if (!state.stores.list) state.stores.list = [];
        var n = 0, gz = 0;
        (list || []).forEach(function (s) { state.stores.list.push(s); n++; if (s && s.city === '广州') gz++; else bumpByCity(s && s.city); });
        state.stores.total += n; state.stores.gz += gz;
        bump(); emit('stores', { type: 'addMany', count: n, total: state.stores.total, gz: state.stores.gz });
        return n;
      },
      setHealth: function (id, h) {
        var s = sel.storeById(id);
        if (!s) return false;
        h = +h;
        if (!isFinite(h)) return false; /* v3.25 B 组：健康分不吃无限数 */
        h = Math.max(0, Math.min(100, h));
        var oldH = (typeof s.health === 'number') ? s.health : 80;
        s.health = h;
        bump(); emit('stores', { type: 'health', id: id, health: h });
        /* SIM V2 阶段 3 穿越事件（SIMV2-STAGE3-SPEC §4.1）：健康写入的 choke 点；
         * emp3 未加载时静默跳过；直接改 store.health 的调用点须逐个改调本方法。 */
        try { if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3NoteHealth === 'function') emp3NoteHealth(id, oldH, h); } catch (e) {}
        return true;
      },
    },
    employees: {
      hire: function (deptId, posName, name, desc) {
        if (typeof empHire !== 'function') return null;
        var e = empHire(deptId, posName, name, desc);
        bump(); emit('employees', { type: 'hire', emp: e, count: sel.totalStaff() });
        return e;
      },
      leave: function (emp, reason) {
        if (!emp || typeof empLeave !== 'function') return false;
        empLeave(emp, reason);
        bump(); emit('employees', { type: 'leave', emp: emp, count: sel.totalStaff() });
        return true;
      },
      raise: function (emp, amount) {
        if (!emp) return false;
        amount = Math.round(+amount);
        if (!isFinite(amount) || amount <= 0 || amount > 1e9) return false; /* v2.81: 负数/坏数不许把月薪打负；v3.25 天文加薪同拒 */
        emp.salary = Math.max(0, (emp.salary || 0) + amount);
        emp.risk = '低';
        bump(); emit('employees', { type: 'raise', emp: emp, amount: amount });
        return true;
      },
      transfer: function (emp, deptId) {
        if (!emp || !sel.dept(deptId)) return false;
        var old = sel.dept(emp.dept);
        emp.dept = deptId;
        if (old) old._x = null;
        var d = sel.dept(deptId); if (d) d._x = null;
        bump(); emit('employees', { type: 'transfer', emp: emp, dept: deptId });
        return true;
      },
    },
    depts: {
      expand: function (deptId, n) {
        var d = sel.dept(deptId);
        if (!d) return false;
        n = Math.round(+n || 0);
        if (!isFinite(n) || n <= 0 || n > 100000) return false; /* v3.25 B 组 */
        var oc = d.cap || d.hc;
        d.hc += n; d.cap = oc + n; d._x = null;
        bump(); emit('depts', { type: 'expand', dept: deptId, n: n, hc: d.hc });
        return true;
      },
      shrink: function (deptId, n) {
        var d = sel.dept(deptId);
        if (!d) return false;
        n = Math.round(+n || 0);
        if (!isFinite(n) || n <= 0 || n > 100000) return false; /* v3.25 B 组 */
        var staffed = (typeof deptStaffed === 'function') ? deptStaffed(deptId) : d.hc - 1;
        var oc = d.cap || d.hc;
        d.hc = Math.max(staffed, d.hc - n); d.cap = Math.max(d.hc, oc - n); d._x = null;
        bump(); emit('depts', { type: 'shrink', dept: deptId, n: n, hc: d.hc });
        return true;
      },
    },
    inventory: {
      addOrder: function (order) {
        if (!state.inventory.orders) state.inventory.orders = [];
        state.inventory.orders.unshift(order);
        bump(); emit('orders', { type: 'add', order: order });
        return order;
      },
      addCandidate: function (stage, item) {
        if (!state.inventory.candidates) state.inventory.candidates = {};
        var list = state.inventory.candidates[stage] || (state.inventory.candidates[stage] = []);
        list.unshift(item);
        bump(); emit('inventory', { type: 'candidate', stage: stage });
        return item;
      },
    },
    /* 配送：实现在 sandbox/delivery.js（deliv*），这里只留薄委托；
     * delivery.js 未加载时返回 null/false，不抛错。现金进出由实现走 money.spend/earn。 */
    delivery: {
      placeOrder: function (opts) { if (typeof delivPlaceOrder === 'function') { var o = delivPlaceOrder(opts); if (o) { bump(); emit('delivery', { type: 'place', order: o }); } return o; } return null; },
      acceptOrder: function (id) { if (typeof delivAcceptOrder === 'function') { var ok = delivAcceptOrder(id); if (ok) { bump(); emit('delivery', { type: 'accept', id: id }); } return ok; } return false; },
      dispatchOrder: function (id, riderId) { if (typeof delivDispatchOrder === 'function') { var r = delivDispatchOrder(id, riderId); if (r) { bump(); emit('delivery', { type: 'dispatch', id: id, rider: r.id }); } return r; } return null; },
      pickupOrder: function (id) { if (typeof delivPickupOrder === 'function') { var ok = delivPickupOrder(id); if (ok) { bump(); emit('delivery', { type: 'pickup', id: id }); } return ok; } return false; },
      signOrder: function (id) { if (typeof delivSignOrder === 'function') { var ok = delivSignOrder(id); if (ok) { bump(); emit('delivery', { type: 'sign', id: id }); } return ok; } return false; },
      cancelOrder: function (id, reason) { if (typeof delivCancelOrder === 'function') { var ok = delivCancelOrder(id, reason); if (ok) { bump(); emit('delivery', { type: 'cancel', id: id, reason: reason }); } return ok; } return false; },
      /* v2.81 手动口只认超时升级（处置台提前认账）；其余异常由店里真发生时自己处理，手动口不受理。真超没超预计由 delivAnomalyHandle 再核。 */
      anomalyHandle: function (id, type, opts) { if (type !== 'timeout') return false; if (typeof delivAnomalyHandle === 'function') { var ok = delivAnomalyHandle(id, type, opts); if (ok) { bump(); emit('delivery', { type: 'anomaly', id: id, anomaly: type }); } return ok; } return false; },
      reassignOrder: function (id) { if (typeof delivReassignOrder === 'function') { var r = delivReassignOrder(id); if (r) { bump(); emit('delivery', { type: 'reassign', id: id, rider: r.id }); } return r; } return null; },
    },
  };

  /* ---------------- BIZ / MOCK 接线：单张门店表 + 单份库存订单 ---------------- */
  function wireBIZ(biz) {
    if (!biz || wiredBIZ) return false;
    wiredBIZ = true;
    if (Array.isArray(biz.storesX)) { state.stores.list = biz.storesX; rebuildByCity(); /* 接线时 list 整体换掉，按新表重建按城分店数 */ }
    if (Array.isArray(biz.inv)) state.inventory.items = biz.inv;
    else if (!state.inventory.items) state.inventory.items = [];
    if (Array.isArray(biz.pos)) state.inventory.orders = biz.pos;
    else if (!state.inventory.orders) state.inventory.orders = [];
    if (biz.cand) state.inventory.candidates = biz.cand;
    else if (!state.inventory.candidates) state.inventory.candidates = {};
    pxObj(biz, 'storesX', function () { return state.stores.list; }, function (v) { state.stores.list = v || []; rebuildByCity(); bump(); emit('stores', { type: 'replace', total: state.stores.total, gz: state.stores.gz }); });
    pxObj(biz, 'inv', function () { return state.inventory.items; }, function (v) { state.inventory.items = v || []; bump(); emit('inventory', { type: 'replace' }); });
    pxObj(biz, 'pos', function () { return state.inventory.orders; }, function (v) { state.inventory.orders = v || []; bump(); emit('orders', { type: 'replace' }); });
    pxObj(biz, 'cand', function () { return state.inventory.candidates; }, function (v) { state.inventory.candidates = v || {}; bump(); emit('inventory', { type: 'replace' }); });
    if (typeof window !== 'undefined' && window.MOCK) {
      pxObj(window.MOCK, 'stores', function () { return state.stores.list; }, function (v) { state.stores.list = v || []; rebuildByCity(); bump(); emit('stores', { type: 'replace', total: state.stores.total, gz: state.stores.gz }); });
    }
    return true;
  }

  /* ---------------- 旧全局量代理：读写都走 GAME.state ---------------- */
  /* v3.41 B 组：时钟直写口与 advanceDays/存档同界钳制——此前
   * gDay/gMin/speed 直写天文数原样落状态，绕过快进封顶，
   * 下一次日界补跑会被拖到挂死。正常直写逐位不变。 */
  pxGlobal('gDay', function () { return state.time.day; }, function (v) { v = Math.round(+v || 0); if (!isFinite(v)) return; v = Math.max(1, Math.min(36500, v)); if (v !== state.time.day) { state.time.day = v; bump(); emit('time', { day: v, min: state.time.min }); } });
  pxGlobal('gMin', function () { return state.time.min; }, function (v) { v = +v || 0; if (!isFinite(v)) return; v = Math.max(0, Math.min(1439, v)); if (v !== state.time.min) { state.time.min = v; bump(); emit('time', { day: state.time.day, min: v }); } });
  pxGlobal('speed', function () { return state.time.speed; }, function (v) { v = +v || 0; if (isFinite(v)) state.time.speed = Math.max(0, Math.min(4, v)); });
  pxGlobal('GAME_CASH', function () { return state.money.cash; }, function (v) { v = Math.round(+v || 0); if (!isFinite(v) || Math.abs(v) > 1e12) return; var delta = v - state.money.cash; var entry = delta !== 0 ? ledgerPostOrNull({ acct: 'misc', amountC: delta * 100, bizRef: { type: 'legacy' }, memo: 'GAME_CASH 直写' }) : null; if (!entry) state.money.cash = v; if (!entry) bump(); emit('money', { cash: state.money.cash, loan: state.money.loan }); });
  pxGlobal('GAME_LOAN', function () { return state.money.loan; }, function (v) { v = Math.round(+v || 0); if (!isFinite(v) || Math.abs(v) > 1e12) return; state.money.loan = v; bump(); emit('money', { cash: state.money.cash, loan: state.money.loan }); });
  pxGlobal('GAME_STORES', function () { return state.stores.total; }, function (v) { v = Math.round(+v || 0); if (!isFinite(v)) return; state.stores.total = v; bump(); emit('stores', { total: state.stores.total, gz: state.stores.gz }); });
  pxGlobal('GAME_GZ_STORES', function () { return state.stores.gz; }, function (v) { v = Math.round(+v || 0); if (!isFinite(v)) return; state.stores.gz = v; bump(); emit('stores', { total: state.stores.total, gz: state.stores.gz }); });
  pxGlobal('EMP', function () { return state.employees.list; }, function (v) { state.employees.list = v; bump(); emit('employees', { count: v ? v.length : 0 }); });
  pxGlobal('XFLOWS', function () { return state.employees.flows; }, function (v) { state.employees.flows = v || []; bump(); emit('employees', { type: 'flows' }); });
  pxGlobal('APPR', function () { return state.approvals.list; }, function (v) { state.approvals.list = v; bump(); emit('approvals', { count: v ? v.length : 0 }); });
  pxGlobal('BUDGET_HELD', function () { return state.approvals.held; }, function (v) { state.approvals.held = v || {}; bump(); });
  pxGlobal('XPROJ2', function () { return state.projects.list; }, function (v) { state.projects.list = v; bump(); emit('projects', { count: v ? v.length : 0 }); });
  pxGlobal('LIFE', function () { return state.eco; }, function (v) { state.eco = v; bump(); emit('eco', {}); });
  pxGlobal('XPROJ', function () { return state.cross.proj; }, function (v) { state.cross.proj = v; bump(); emit('cross', { key: 'proj' }); });
  pxGlobal('XMEET', function () { return state.cross.meet; }, function (v) { state.cross.meet = v; bump(); emit('cross', { key: 'meet' }); });
  pxGlobal('XREG', function () { return state.cross.reg; }, function (v) { state.cross.reg = v; bump(); emit('cross', { key: 'reg' }); });
  pxGlobal('XARCH', function () { return state.cross.arch; }, function (v) { state.cross.arch = v; bump(); emit('cross', { key: 'arch' }); });
  pxGlobal('XTASK', function () { return state.cross.task; }, function (v) { state.cross.task = v; bump(); emit('cross', { key: 'task' }); });
  pxGlobal('XWARN', function () { return state.cross.warn; }, function (v) { state.cross.warn = v; bump(); emit('cross', { key: 'warn' }); });

  /* 沙箱里 BIZ 在 store.js 之前已存在，直接接线；浏览器单脚本里 BIZ 尚在
   * TDZ（typeof 会抛错），由 twin.html 在 BIZ 字面量后显式调用 GAME.wireBIZ(BIZ)。 */
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) wireBIZ(BIZ); } catch (e) { /* 见上 */ }

  return { state: state, on: on, off: off, emit: emit, _bump: bump, version: function () { return version; }, sel: sel, mut: mut, wireBIZ: wireBIZ };
})();
