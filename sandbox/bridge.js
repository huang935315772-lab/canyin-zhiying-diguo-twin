/* ================= V24 数据桥 bridge.js · A 线 =================
 * 契约：~/workspace/game-dev/ui-framework/V24-MIGRATION.md §1 / §2 / §4 / §9.4
 * 形态：纯 var/function，不用 window.*、不用 import；D 线拼进游戏文件时与
 * store.js / sim.js 同一拼接区（拼前先读 game-dev/AGENTS.md：常量与函数一起拼）。
 *
 * 所有权（§1.1）：游戏的 G 是唯一真实数据源；游戏时钟（G.rt / advanceDays →
 * simulateOneDay）是唯一时间主与唯一经营结算；twin 企业层状态放 G.twin。
 *
 * 本文件不改 sim.js：SIM.v24 开关与观察者包装全部在这里做（包装 SIM.tick /
 * SIM.settleDay / SIM.data.addCash），sandbox/sim.js 保持原样，现有测试不受影响。
 *
 * D 线接线（游戏本体侧）：
 *   1) 游戏启动后调一次：
 *      Bridge.install(GAME, SIM, {
 *        getG: function () { return G; },                 // 必填，或省去用全局 G
 *        getRt: function () { return (G && G.rt) || null; }, // 必填，或省去读 G.rt
 *        CITIES: CITIES, ZONES: ZONES,                   // 必填（桥内不自带表）
 *        createStoreObj: createStoreObj,                 // 必填（写穿建店用）
 *        advanceDays: advanceDays,                       // 必填（快进一天用）
 *        setSpeed: setSpeed, pause: pause, resume: resume, // 有则用，没有则直接写 G.rt
 *        borrowLoan: FI_bridgeLoan,                      // 选填：公司借款走游戏机制；
 *        repayLoan: null                                // 选填：没有则按 min(现金, 贷款) 直减
 *      });
 *   2) 游戏每推进 dtMin 游戏分钟后调一次（接在 loop/stepMinute 里）：
 *      Bridge.onGameMinutes(dtMin);
 *      —— 日边界由 onGameMinutes 自动识别（G.day 变了就补跑 onDayBoundary），
 *         不在 loop 里另起轮询；closeDay/quickDay/advanceDays 任一路径都覆盖。
 *   3) twin 顶栏速度按钮 → Bridge.setTwinSpeed(0/1/2/4)；⏭ 按钮 →
 *      Bridge.fastForwardOneDay()（内部调 advanceDays(1, true)，绝不调 SIM.tick(1440)）。
 *   4) twin 原 500ms interval 里的 SIM.tick 调用删除，只留 renderClock/refreshBottom。
 *   5) 新档品牌：defaultState/startupDraft 的 brandName 改 '行无疆'，
 *      companyName 改 '行无疆餐饮管理有限公司'（见 Bridge.newGameBrand()）；
 *      旧档读档后调 Bridge.migrateBrand(G)。
 *
 * 实测锚点（2026-12-03，游戏 index.html V23，HEAD df896aa）：
 * - defaultState()：cash ¥350,000、debt ¥150,000、day 1、brandName '星火直营餐饮'、
 *   companyName ''；开局确认后 G.debt = startupDraft.loanAmount（默认 ¥200,000，
 *   滑杆 0–40 万），G.cash = 250,000 + loanAmount − surveySpent（index.html:30007-30008）。
 * - createStoreObj({name, zoneId, area, renoId, plotId, regionId, cityId})（24765 行）：
 *   门店字段见 Bridge.mapStore 注释；注意游戏门店没有 kind / health / lat / lng /
 *   zone（字符串）字段，只有 zoneId / cityId / regionId。
 * - simulateOneDay()（26401 行）：G.day += 1 在函数开头；每家店写 store.lastDay
 *   （revenue/foodCost/wasteCost/laborCost/rentCost/utilCost/platformFee/promoCost/
 *   deprCost/taxAndHq/netProfit/orders/...）；日末 G.totals.monthRev/monthProfit 累加，
 *   monthBd {food, labor, rent, plat, deprTax, hqInt} 累加；每 30 天月结进
 *   monthlyReports[0] 后 monthRev/monthProfit/monthBd 清零（28975-28991 行）。
 * - 时钟：SP=[0.5,1,2,4,8]，TICK_MS=250，loop() 62910 行；每游戏分钟调 stepMinute()
 *   （64148 行，rt.minute += 1，满 1440 调 closeDay() → advanceDays(1, true) 64200 行）；
 *   当天分钟数读 G.rt.minute（START_MIN=420，即 07:00 开档；G.rt.day 与 G.day 同步）。
 * - 借贷（§9.4 结论见文件末尾注释与汇报）：公司债 = G.debt，日息在 simulateOneDay
 *   里按 G.dailyInterestRate 计（26779-26783 行）；PF_takeLoan/PF_repayLoan 是个人
 *   贷款（走个人账户，不动 G.debt/G.cash），不能用；最接近的公司借款原语是
 *   FI_bridgeLoan（10042 行，2% 手续费）；PJ_pay 缺口自动过桥是 G.debt += gap*1.15。
 */
var BRIDGE_BRAND = '行无疆';
var BRIDGE_COMPANY = '行无疆餐饮管理有限公司';
var BRIDGE_VERSION = 1;
/* 游戏 BRAND_MODELS（index.html:1407-1415）的 modelId 是全链业态（G.modelId），
 * 不是单店业态：twin 档案的 kind 全店共用这一个映射，见 mapStore。 */
var BRIDGE_MODEL_KIND = {
  coffee: '茶饮', fastfood: '快餐', hotpot: '火锅', burger: '快餐',
  milktea: '茶饮', noodle: '粉面', bbq: '烧烤', malatang: '粉面', bakery: '烘焙'
};
/* 旧档门店改名规则（A 线 2026-12-03 定，替代原“城市+业态”映射）：
 * 只按（城市，序号）改名，不看业态——游戏门店对象没有 kind 字段，业态是
 * 全档唯一的 G.modelId，（城市，业态）会坍缩成城市：同城第二家店永远对不上，
 * 且 hotpot/burger/malatang 在原型 8 名里根本没有对应业态。
 * 规则：名字符合游戏自生成格式“城市 N号店（商圈）”的，目标名一律为
 * 行无疆·{城市}{N}店（原型 8 名就是这条规则的前 8 个实例，不再单列映射表）；
 * 目标名只用一次（先到先得，后来的重名保留原名）；用户自填名等不符合格式的
 * 保留原名；品牌不是行无疆的存档（用户自填品牌）一律不改门店名。
 * 业态只进 twin 档案的 kind 字段（见 BRIDGE_MODEL_KIND），不决定店名：
 * hotpot→火锅、burger→快餐、malatang→粉面。 */
var BRIDGE_STORE_NAME_RE = /^\s*([^0-9\s]+)\s*(\d+)号店/;
/* twin 扩张商圈名（如“海珠客村”）不是游戏 ZONES 的 id/name，建店时 zoneId
 * 无法一一对应：先按名/短名匹配，匹配不上回退 'commercial' 并记入 notes
 *（租金/客流按 commercial 计；是否在立项时让玩家选游戏商圈，待用户定）。 */
var BRIDGE_FALLBACK_ZONE = 'commercial';
/* twin 顶栏只提供 0/1×/2×/4×；游戏 SP 里的 0.5×/8× 保持游戏原有入口可用。 */
var BRIDGE_SPEEDS = [0, 1, 2, 4];

var Bridge = {
  _ctx: null,
  _GAME: null,
  _SIM: null,
  _installed: false,
  _lastAbsMin: null,
  _lastDaySeen: null,
  _notes: [],

  /* ---------------- 内部：取游戏对象 ---------------- */
  _getG: function () {
    var c = Bridge._ctx;
    if (c && typeof c.getG === 'function') { try { return c.getG(); } catch (e) { return null; } }
    try { if (typeof G !== 'undefined' && G) return G; } catch (e) {}
    return null;
  },
  _getRt: function () {
    var c = Bridge._ctx;
    if (c && typeof c.getRt === 'function') { try { return c.getRt(); } catch (e) { return null; } }
    var g = Bridge._getG();
    if (g && g.rt && typeof g.rt === 'object') return g.rt;
    return null;
  },
  _cities: function () {
    var c = Bridge._ctx;
    if (c && Array.isArray(c.CITIES)) return c.CITIES;
    try { if (typeof CITIES !== 'undefined' && Array.isArray(CITIES)) return CITIES; } catch (e) {}
    return [];
  },
  _zones: function () {
    var c = Bridge._ctx;
    if (c && Array.isArray(c.ZONES)) return c.ZONES;
    try { if (typeof ZONES !== 'undefined' && Array.isArray(ZONES)) return ZONES; } catch (e) {}
    return [];
  },
  _note: function (msg) { Bridge._notes.push(msg); return msg; },

  /* ---------------- G.twin 容器（契约 §4） ---------------- */
  ensureTwin: function (G) {
    if (!G || typeof G !== 'object') return null;
    var created = false;
    if (!G.twin || typeof G.twin !== 'object') { G.twin = { v: 1 }; created = true; }
    var t = G.twin;
    if (typeof t.v !== 'number') t.v = 1;
    if (!('employees' in t)) t.employees = null;
    if (!('approvals' in t)) t.approvals = null;
    if (!t.held || typeof t.held !== 'object') t.held = {};
    if (!('projects' in t)) t.projects = null;
    if (!t.cross || typeof t.cross !== 'object') t.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
    if (!('eco' in t)) t.eco = null;
    if (!('plans' in t)) t.plans = null;
    if (!t.depts || typeof t.depts !== 'object') t.depts = {};
    return { twin: t, created: created };
  },
  /* GAME.state 各域 ↔ G.twin：已有 twin 内容就恢复进 GAME，没有就把当前 GAME
   * 的已播种内容收进 G.twin（旧档首次进 twin 时走这条，不丢数据）。
   * depts 例外：只存运行时增量（G.twin.depts），静态 DEPTS 配置不动。 */
  bindTwin: function (GAME, G) {
    var t = Bridge.ensureTwin(G).twin;
    var st = GAME.state;
    var report = {};
    function adoptOrRestore(key, get, set) {
      var cur = get();
      if (t[key] === null || t[key] === undefined) {
        if (cur !== null && cur !== undefined) { t[key] = cur; report[key] = 'adopted'; }
        else report[key] = 'empty';
      } else {
        set(t[key]);
        report[key] = 'restored';
      }
    }
    adoptOrRestore('employees', function () { return st.employees.list; }, function (v) { st.employees.list = v; });
    adoptOrRestore('approvals', function () { return st.approvals.list; }, function (v) { st.approvals.list = v; });
    if (t.held && Object.keys(t.held).length) { st.approvals.held = t.held; report.held = 'restored'; }
    else { t.held = st.approvals.held || {}; report.held = 'adopted'; }
    adoptOrRestore('projects', function () { return st.projects.list; }, function (v) { st.projects.list = v; });
    var crossKeys = ['proj', 'meet', 'reg', 'arch', 'task', 'warn'];
    crossKeys.forEach(function (k) {
      if (t.cross[k] === null || t.cross[k] === undefined) {
        if (st.cross[k] !== null && st.cross[k] !== undefined) { t.cross[k] = st.cross[k]; }
      } else { st.cross[k] = t.cross[k]; }
    });
    report.cross = 'synced';
    adoptOrRestore('eco', function () { return st.eco; }, function (v) { st.eco = v; });
    /* plans：GAME.state.plans 的 getter 优先读全局 PLANS（store.js），直接赋值
     * 只会写 fallback；这里在 PLANS 数组上原地同步，保持同一引用。 */
    try {
      if (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) {
        if (t.plans === null || t.plans === undefined) { t.plans = PLANS; report.plans = 'adopted'; }
        else if (t.plans !== PLANS) { PLANS.length = 0; t.plans.forEach(function (p) { PLANS.push(p); }); report.plans = 'restored'; }
        else report.plans = 'same';
        report.dynRestored = Bridge.restorePlanDyn(PLANS);
      } else report.plans = 'no-PLANS-global';
    } catch (e) { report.plans = 'error:' + (e && e.message); }
    if (!t.depts || typeof t.depts !== 'object') t.depts = {};
    report.depts = 'deltas-only';
    return report;
  },
  deptDelta: function (deptId) {
    var g = Bridge._getG();
    if (!g) return null;
    Bridge.ensureTwin(g);
    return g.twin.depts[deptId] || null;
  },
  setDeptDelta: function (deptId, patch) {
    var g = Bridge._getG();
    if (!g || !deptId) return false;
    Bridge.ensureTwin(g);
    var d = g.twin.depts[deptId] || (g.twin.depts[deptId] = {});
    if (patch && typeof patch === 'object') {
      for (var k in patch) d[k] = patch[k];
    }
    return true;
  },

  /* 读档后把 PLANS 阶段的 dyn 函数挂回去（契约 §4）：
   * JSON 序列化会丢函数。已核实（2026-12-03，grep 全 sandbox + twin.html）：
   * 推进（advancePlan / enterStage / approvePlanStage / completePlan /
   * ffDays）只读 effDays / remain / status，从不调 dyn，所以不恢复也不崩；
   * 唯一读档后调用 dyn 的是「缩减规模」按钮（expand.js:171，
   * s.dyn ? s.dyn(n) : s.days——无 dyn 时回退静态 days，两个 dyn 站的
   * days 都是 0，effDays 会被算成 0.5 天，不崩但算错）。按 dept+name
   * 从 EXP_STAGES 模板找回 dyn 挂回；EXP_STAGES 不可用时返回 0，
   * 缩减仍走静态回退（不崩）。twinsave.js 的 twinSaveRestore 里有同一
   * 逻辑的另一份实现（_twRestorePlanDyn），读档主路径走那边，这里是
   * 经 bridge 恢复 plans 时的兜底。 */
  restorePlanDyn: function (plans) {
    var restored = 0;
    try {
      if (typeof EXP_STAGES === 'undefined' || !Array.isArray(EXP_STAGES)) return 0;
      (plans || []).forEach(function (p) {
        (p.stages || []).forEach(function (s) {
          if (!s || typeof s.dyn === 'function') return;
          for (var i = 0; i < EXP_STAGES.length; i++) {
            if (EXP_STAGES[i].dept === s.dept && EXP_STAGES[i].name === s.name && typeof EXP_STAGES[i].dyn === 'function') {
              s.dyn = EXP_STAGES[i].dyn; restored++; break;
            }
          }
        });
      });
    } catch (e) {}
    return restored;
  },

  /* ---------------- 门店映射（契约 §1.3） ---------------- */
  cityNameOf: function (cityId) {
    var list = Bridge._cities();
    for (var i = 0; i < list.length; i++) if (list[i].id === cityId) return list[i].name;
    if (typeof cityId === 'string' && cityId) return cityId;
    return '';
  },
  cityIdOf: function (cityName) {
    var list = Bridge._cities();
    if (!cityName) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === cityName || list[i].name === cityName) return list[i].id;
    return null;
  },
  zoneNameOf: function (zoneId) {
    var list = Bridge._zones();
    for (var i = 0; i < list.length; i++) if (list[i].id === zoneId) return list[i].name;
    return '';
  },
  /* twin 商圈名/zone 名 → 游戏 zoneId：先精确匹配 id 或 name，再短名包含匹配，
   * 都匹配不上回退 BRIDGE_FALLBACK_ZONE（并记入 notes，不静默编造）。 */
  zoneIdOf: function (zoneLabel) {
    var list = Bridge._zones();
    if (!zoneLabel) return null;
    for (var i = 0; i < list.length; i++) if (list[i].id === zoneLabel || list[i].name === zoneLabel) return list[i].id;
    for (var j = 0; j < list.length; j++) {
      var nm = list[j].name || '';
      if (nm && (nm.indexOf(zoneLabel) >= 0 || zoneLabel.indexOf(nm) >= 0)) return list[j].id;
    }
    return null;
  },
  /* 游戏门店 → twin 详细档案。字段来源（全部实测，见文件头）：
   * id/name/area/rating：原样；city：cityId 查 CITIES 表；zone：zoneId 查 ZONES
   * 表得中文名，无 zoneId 时用 cityId（城市名）兜底；kind：G.modelId 全链业态
   * 映射（游戏没有单店业态字段）；revenue/profit：store.lastDay 当日结算值
   * （revenue / netProfit，simulateOneDay 写回）；staff：employees.length；
   * status：closedForever→已关闭，suspendedDays>0→暂停营业，!open→装修中/筹建中，
   * 否则营业中；lat/lng：CITIES 的城市中心坐标（游戏门店没有单店经纬度，
   * CITY_PLOTS 也没有坐标；地图落点为城市中心近似值，见汇报缺口）；
   * health：游戏没有 health 字段，用三项 0–100 分的门店健康分派生：
   *   health = round((hygieneScore + sopScore + morale) / 3)
   *   （三项缺失时取 twin 旧默认值 80；公式与来源见汇报 §P&L/健康说明）。
   * 另原样透传 lastDay / monthRev / monthProfit / totalProfit / dailyRent /
   * leaseDaysLeft / cityId / zoneId，供 twin 详情与 SIM 消费。 */
  mapStore: function (gs, G) {
    if (!gs) return null;
    G = G || Bridge._getG();
    var city = Bridge.cityNameOf(gs.cityId);
    var zone = Bridge.zoneNameOf(gs.zoneId) || city;
    var ld = gs.lastDay || {};
    var scores = [];
    if (typeof gs.hygieneScore === 'number') scores.push(gs.hygieneScore);
    if (typeof gs.sopScore === 'number') scores.push(gs.sopScore);
    if (typeof gs.morale === 'number') scores.push(gs.morale);
    var health = 80;
    if (scores.length) {
      var sum = 0;
      for (var i = 0; i < scores.length; i++) sum += scores[i];
      health = Math.max(0, Math.min(100, Math.round(sum / scores.length)));
    }
    var status = '营业中';
    if (gs.closedForever) status = '已关闭';
    else if ((gs.suspendedDays || 0) > 0) status = '暂停营业';
    else if (!gs.open) status = (gs.renoDaysLeft || 0) > 0 ? '装修中' : '筹建中';
    var cityRow = null;
    var list = Bridge._cities();
    for (var j = 0; j < list.length; j++) if (list[j].id === gs.cityId) { cityRow = list[j]; break; }
    var kind = '';
    if (G && G.modelId) kind = BRIDGE_MODEL_KIND[G.modelId] || G.modelId;
    return {
      id: gs.id, name: gs.name, city: city, zone: zone,
      revenue: (typeof ld.revenue === 'number') ? ld.revenue : 0,
      profit: (typeof ld.netProfit === 'number') ? ld.netProfit : 0,
      rating: (typeof gs.rating === 'number') ? gs.rating : 0,
      staff: Array.isArray(gs.employees) ? gs.employees.length : 0,
      status: status,
      lat: cityRow ? cityRow.lat : 0, lng: cityRow ? cityRow.lng : 0,
      kind: kind, area: gs.area || 0, health: health,
      lastDay: ld, monthRev: gs.monthRev || 0, monthProfit: gs.monthProfit || 0,
      totalProfit: gs.totalProfit || 0, dailyRent: gs.dailyRent || 0,
      leaseDaysLeft: gs.leaseDaysLeft || 0, cityId: gs.cityId || null, zoneId: gs.zoneId || null,
      open: !!gs.open
    };
  },
  /* 用 G.stores 重建 GAME.state.stores.list（原地替换，保持 BIZ.storesX /
   * MOCK.stores 同一数组引用）；只映射在营店（!closedForever），与 total/gz
   * 口径一致；同时把 SIM 旗舰店指向当日营收最高的真实门店（原型是写死的
   * 天河城店；V24 聚合 = 除旗舰店外的全部真实门店，见契约 §2）。 */
  refreshStores: function () {
    var GAME = Bridge._GAME, G = Bridge._getG();
    if (!GAME || !G || !Array.isArray(G.stores)) return { mapped: 0, closedExcluded: 0 };
    var list = GAME.state.stores.list;
    if (!Array.isArray(list)) { GAME.state.stores.list = []; list = GAME.state.stores.list; }
    var mapped = [], closed = 0;
    G.stores.forEach(function (gs) {
      if (gs.closedForever) { closed++; return; }
      var m = Bridge.mapStore(gs, G);
      if (m) mapped.push(m);
    });
    list.length = 0;
    mapped.forEach(function (m) { list.push(m); });
    var SIM = Bridge._SIM;
    if (SIM) {
      var top = null;
      mapped.forEach(function (m) { if (!top || (m.revenue || 0) > (top.revenue || 0)) top = m; });
      SIM.flagshipId = top ? top.id : null;
    }
    return { mapped: mapped.length, closedExcluded: closed };
  },
  liveCounts: function () {
    var G = Bridge._getG();
    if (!G || !Array.isArray(G.stores)) return { total: 0, gz: 0 };
    var total = 0, gz = 0;
    G.stores.forEach(function (s) {
      if (s.closedForever) return;
      total++;
      if (s.cityId === 'guangzhou') gz++;
    });
    return { total: total, gz: gz };
  },

  /* ---------------- 写穿路径（契约 §1.2） ---------------- */
  /* GAME.mut.money.spend/earn 不用重写：install 后 state.money.cash 是
   * G.cash 的读写直通，spend/earn 的校验与事件逻辑原样工作，现金直接进出 G。 */
  borrowViaGame: function (amount) {
    var G = Bridge._getG();
    if (!G) return 0;
    amount = Math.ceil((+amount || 0) / 10000) * 10000;
    if (amount <= 0) return 0;
    var c = Bridge._ctx;
    if (c && typeof c.borrowLoan === 'function') {
      var r = c.borrowLoan(amount);
      if (typeof r === 'number') return r;
      if (r && r.ok === false) return 0;
      if (r && typeof r.net === 'number') return r.net;
      return amount;
    }
    /* 没有接游戏借款原语时的回退：直接记 G.debt（无手续费、无利率），并记入
     * notes——这是 twin 侧的临时口径，不是游戏机制，见 §9.4。 */
    G.debt = (G.debt || 0) + amount;
    G.cash = (G.cash || 0) + amount;
    Bridge._note('borrow 回退：未接游戏借款原语，直接记 G.debt +¥' + amount + '（无手续费、无利率）');
    return amount;
  },
  repayViaGame: function (amount) {
    var G = Bridge._getG();
    if (!G) return 0;
    var c = Bridge._ctx;
    if (c && typeof c.repayLoan === 'function') {
      var r = c.repayLoan(amount);
      if (typeof r === 'number') return r;
      if (r && r.ok === false) return 0;
      return 0;
    }
    amount = Math.round(+amount || 0);
    var pay = Math.min(amount, G.cash || 0, G.debt || 0);
    if (pay <= 0) return 0;
    G.cash -= pay;
    G.debt -= pay;
    return pay;
  },
  /* 经游戏 createStoreObj 建真实门店进 G.stores（契约 §1.2）。spec 是 twin 形
   * 状 {name, city, zone, kind, area} 或游戏形状 {zoneId, cityId, ...}，两者都接。
   * 新店即正式营业：open=true、openDay=G.day、消防/环评/明厨亮灶通过（与游戏
   * PJ_complete 结项时的置位一致，index.html:3214-3219 行）。 */
  addRealStore: function (spec) {
    var GAME = Bridge._GAME, G = Bridge._getG();
    if (!GAME || !G || !spec) return null;
    var c = Bridge._ctx;
    var createStoreObj = (c && typeof c.createStoreObj === 'function') ? c.createStoreObj : null;
    if (!createStoreObj && typeof globalThis !== 'undefined' && typeof globalThis.createStoreObj === 'function') createStoreObj = globalThis.createStoreObj;
    if (typeof createStoreObj !== 'function') { Bridge._note('addRealStore 失败：无 createStoreObj'); return null; }
    var cityId = spec.cityId || Bridge.cityIdOf(spec.city);
    if (!cityId) { Bridge._note('addRealStore 失败：未知城市 ' + (spec.city || spec.cityId)); return null; }
    var zoneId = spec.zoneId || Bridge.zoneIdOf(spec.zone);
    var zoneFallback = false;
    if (!zoneId) { zoneId = BRIDGE_FALLBACK_ZONE; zoneFallback = true; }
    var cityName = Bridge.cityNameOf(cityId);
    var zoneLabel = spec.zone || Bridge.zoneNameOf(zoneId);
    var name = spec.name || Bridge.newStoreName(cityName, zoneLabel);
    var area = spec.area || 0;
    if (!area && c && typeof c.kindArea === 'function') { try { area = c.kindArea(spec.kind || '', 0) || 0; } catch (e) { area = 0; } }
    if (!area) area = 120;
    var cityRow = null;
    Bridge._cities().forEach(function (row) { if (row.id === cityId) cityRow = row; });
    var gs = createStoreObj({
      name: name, zoneId: zoneId, area: area, renoId: spec.renoId || 'standard',
      plotId: spec.plotId || null, regionId: spec.regionId || (cityRow && cityRow.regionId) || 'east',
      cityId: cityId, isSatellite: !!spec.isSatellite, siteOpts: spec.siteOpts || {}
    });
    if (!gs || typeof gs !== 'object') { Bridge._note('addRealStore 失败：createStoreObj 未返回门店'); return null; }
    gs.open = true;
    gs.openDay = G.day || 1;
    gs.renoDaysLeft = 0;
    gs.firePassed = true;
    gs.envPassed = true;
    gs.openKitchen = true;
    if (!Array.isArray(G.stores)) G.stores = [];
    G.stores.push(gs);
    Bridge.refreshStores();
    try { GAME.emit('stores', { type: 'add', store: gs, total: Bridge.liveCounts().total, gz: Bridge.liveCounts().gz }); } catch (e) {}
    if (zoneFallback) Bridge._note('addRealStore：门店「' + name + '」商圈「' + (spec.zone || '') + '」无对应游戏 zoneId，zoneId 回退 commercial');
    return Bridge.mapStore(gs, G);
  },
  addManyRealStores: function (list) {
    var added = [], failed = 0;
    (list || []).forEach(function (spec) {
      var m = Bridge.addRealStore(spec);
      if (m) added.push(m); else failed++;
    });
    return { added: added, failed: failed };
  },

  /* ---------------- P&L 改真实数（契约 §1.6） ---------------- */
  /* 来源逐项（G.totals，simulateOneDay 当日累加、每 30 天月结清零）：
   * 营业收入 monthRev；食材成本 monthBd.food（含报废，见 27990 行）；
   * 人力成本 monthBd.labor；租金物业 monthBd.rent（注意：水电 utilCost 折进
   * 这一项，见 27992 行 rent += rentCost + utilCost，游戏没有单独的水电行）；
   * 平台与推广 monthBd.plat（平台费 + 推广费，27993 行）；折旧与税费
   * monthBd.deprTax（折旧 + 增值税 + 所得税，27994 行）；总部与利息
   * monthBd.hqInt（= monthHqCost，总部固定成本 + 贷款日息，28164-28165 行）；
   * 净利润 monthProfit。行合计与 monthProfit 未必精确相等：simulateOneDay 里
   * 还有 preLoopExtraExpense（巡检审计费、工伤赔付等，26705/26773 行）等未进
   * monthBd 的项目，差额以 monthProfit 为准，不擅自调数。 */
  plSummary: function (G) {
    G = G || Bridge._getG();
    if (!G) return null;
    var t = G.totals || {};
    var bd = t.monthBd || { food: 0, labor: 0, rent: 0, plat: 0, deprTax: 0, hqInt: 0 };
    var rev = t.monthRev || 0, profit = t.monthProfit || 0;
    function row(label, amount, source) { return { label: label, amount: amount, source: source }; }
    return {
      rev: rev, profit: profit,
      margin: rev > 0 ? +((profit / rev) * 100).toFixed(1) : 0,
      rows: [
        row('营业收入', rev, 'G.totals.monthRev（本月累计，30 天月结后清零）'),
        row('食材成本', -(bd.food || 0), 'G.totals.monthBd.food（含报废）'),
        row('人力成本', -(bd.labor || 0), 'G.totals.monthBd.labor'),
        row('租金物业', -(bd.rent || 0), 'G.totals.monthBd.rent（含水电 utilCost，游戏无单独水电行）'),
        row('平台与推广', -(bd.plat || 0), 'G.totals.monthBd.plat（平台费 + 推广费）'),
        row('折旧与税费', -(bd.deprTax || 0), 'G.totals.monthBd.deprTax（折旧 + 增值税 + 所得税）'),
        row('总部与利息', -(bd.hqInt || 0), 'G.totals.monthBd.hqInt（= monthHqCost，总部固定成本 + 贷款日息）'),
        row('净利润', profit, 'G.totals.monthProfit（行合计与此未必精确相等，差额为未进 monthBd 的日杂项，见注释）')
      ],
      monthHqCost: t.monthHqCost || 0,
      lastDayHqCost: t.lastDayHqCost || 0,
      lastMonth: (t.monthlyReports && t.monthlyReports[0]) || null
    };
  },

  /* ---------------- 品牌改名（契约 §1.5） ---------------- */
  newGameBrand: function () {
    return { brandName: BRIDGE_BRAND, companyName: BRIDGE_COMPANY };
  },
  migrateBrand: function (G) {
    G = G || Bridge._getG();
    if (!G) return null;
    var out = { brandChanged: false, companyChanged: false, renames: [], kept: [] };
    if (typeof G.brandName === 'string' && /星火/.test(G.brandName)) {
      G.brandName = BRIDGE_BRAND;
      out.brandChanged = true;
    }
    if (typeof G.companyName === 'string' && /星火/.test(G.companyName)) {
      G.companyName = BRIDGE_COMPANY;
      out.companyChanged = true;
    } else if (G.companyFounded && !G.companyName) {
      G.companyName = BRIDGE_COMPANY;
      out.companyChanged = true;
    }
    /* 门店改名只在有效品牌为行无疆时做：用户自填品牌的存档不改名，
     * 否则会给老王餐饮的店挂上行无疆前缀。 */
    var rebrand = (G.brandName === BRIDGE_BRAND);
    var used = {};
    (G.stores || []).forEach(function (s) {
      if (s && typeof s.name === 'string' && s.name.indexOf(BRIDGE_BRAND + '·') === 0) used[s.name] = true;
    });
    (G.stores || []).forEach(function (s) {
      if (!s || typeof s.name !== 'string') return;
      if (s.name.indexOf(BRIDGE_BRAND + '·') === 0) return;
      if (!rebrand) { out.kept.push({ id: s.id, name: s.name, reason: '品牌不是行无疆，不改名' }); return; }
      var m = s.name.match(BRIDGE_STORE_NAME_RE);
      if (!m) { out.kept.push({ id: s.id, name: s.name, reason: '非“城市 N号店”格式，无法对应' }); return; }
      var to = BRIDGE_BRAND + '·' + m[1] + m[2] + '店';
      if (used[to]) { out.kept.push({ id: s.id, name: s.name, reason: '目标名 ' + to + ' 已被占用' }); return; }
      used[to] = true;
      out.renames.push({ id: s.id, from: s.name, to: to });
      s.name = to;
    });
    return out;
  },

  /* ---------------- SIM 观察者模式（契约 §1.4） ---------------- */
  syncSimClock: function () {
    var SIM = Bridge._SIM, G = Bridge._getG();
    if (!SIM || !G) return;
    SIM.day = G.day || 1;
    var rt = Bridge._getRt();
    SIM.min = (rt && typeof rt.minute === 'number') ? rt.minute : 420;
    SIM.lastHour = Math.floor(SIM.min / 60);
  },
  fillLastSettle: function (day) {
    var SIM = Bridge._SIM, G = Bridge._getG();
    if (!SIM || !G) return null;
    day = day || G.day || 1;
    var perStore = [], rev = 0, profit = 0, orders = 0;
    (G.stores || []).forEach(function (s) {
      if (!s || s.closedForever) return;
      var ld = s.lastDay || {};
      var r = { store: s.name, rev: ld.revenue || 0, profit: ld.netProfit || 0, traffic: ld.orders || 0,
        rent: ld.rentCost || 0, labor: ld.laborCost || 0, food: (ld.foodCost || 0) + (ld.wasteCost || 0) };
      perStore.push(r);
      rev += r.rev; profit += r.profit; orders += r.traffic;
    });
    SIM.lastSettle = { day: day, rev: rev, profit: profit, orders: orders, perStore: perStore };
    return SIM.lastSettle;
  },
  /* 日边界锚点：游戏 simulateOneDay 完成后调一次（D 线接在 closeDay /
   * quickDay / advanceDays 完成处；onGameMinutes 识别到 G.day 变化时也会补调，
   * 所以三种推进路径都覆盖，不依赖某一条 UI 路径）。
   * 做：① 用游戏当日结算结果填 SIM.lastSettle（不经过 SIM.settleDay，不写现金）；
   * ② 今日显示累计清零；③ lifeTick（发薪在员工存款层面，不动公司现金）；
   * ④ SIM.deptTick 总部协同；⑤ talentTick 月度流失（内部 _attrDoneDay 去重）；
   * ⑥ 每 30 天第 1 天排发薪事件（SIM.handlers.payday 与日界自动发薪、
   * 财务页提前核发走同一张发薪单据 disbursePayroll，同月去重）。
   * 各子调用自带日去重（lifeTick 的 LIFE.lastDay、deptTick 的 _flag/_dirty、
   * talentTick 的 _attrDoneDay），重复调同一天是安全的。 */
  onDayBoundary: function (day) {
    var SIM = Bridge._SIM, G = Bridge._getG();
    if (!SIM || !G) return null;
    day = day || G.day || 1;
    var missed = 0;
    try { missed = Math.max(0, (G.day || 1) - (SIM.day || 1)); } catch (e) { missed = 0; }
    for (var k = 1; k < missed; k++) {
      try { if (typeof lifeDayTick === 'function') lifeDayTick(); } catch (e) {}
    }
    Bridge.refreshStores();
    var settle = Bridge.fillLastSettle(day);
    SIM.today = { rev: 0, profit: 0, orders: 0, customers: 0 };
    Bridge.syncSimClock();
    var lifeRan = false, deptRan = false, talentRan = false;
    try { if (typeof lifeTick === 'function') { lifeTick(); lifeRan = true; } else if (typeof lifeDayTick === 'function') { lifeDayTick(); lifeRan = true; } } catch (e) {}
    try { if (typeof SIM.deptTick === 'function') { SIM.deptTick(); deptRan = true; } } catch (e) {}
    try { if (typeof talentTick === 'function') { talentTick(); talentRan = true; } } catch (e) {}
    if ((day % 30) === 1) {
      var hasPayday = false;
      try {
        hasPayday = (SIM.queue || []).some(function (ev) { return ev.kind === 'payday' && ev.day === day; });
      } catch (e) {}
      if (!hasPayday) {
        try { SIM.schedule({ day: day, min: 9 * 60, kind: 'payday', label: '发薪日' }); } catch (e) {}
      }
    }
    Bridge._lastDaySeen = day;
    return { day: day, missedDays: missed, settle: settle, lifeRan: lifeRan, deptRan: deptRan, talentRan: talentRan };
  },
  /* 日内推进（显示层）：游戏每推进游戏分钟后调。时间由游戏时钟给，
   * 这里只做：同步 SIM.day/min → 按实际流逝的游戏分钟跑客流（只做显示累加，
   * 不写现金、不写门店营收）→ 小时边界 empTick → 到期事件 runDue。
   * 流逝分钟按绝对分钟差算（与调用频率无关），重复调同一分钟不会重复跑客流。 */
  onGameMinutes: function (dtMin) {
    var SIM = Bridge._SIM, G = Bridge._getG();
    if (!SIM || !G) return { flowed: 0, dayChanged: false, settle: null };
    if (!SIM.running || SIM.speed === 0) { Bridge.syncSimClock(); return { flowed: 0, dayChanged: false, settle: null }; }
    var rt = Bridge._getRt();
    var minute = (rt && typeof rt.minute === 'number') ? rt.minute : 420;
    var absNow = (G.day || 1) * 1440 + minute;
    if (Bridge._lastAbsMin === null) {
      Bridge._lastAbsMin = absNow;
      Bridge.syncSimClock();
      return { flowed: 0, dayChanged: false, settle: null };
    }
    var settle = null, dayChanged = false;
    if ((G.day || 1) !== (SIM.day || 1)) {
      settle = Bridge.onDayBoundary(G.day);
      dayChanged = true;
      Bridge._lastAbsMin = absNow;
      Bridge.syncSimClock();
      return { flowed: 0, dayChanged: dayChanged, settle: settle };
    }
    var elapsed = absNow - Bridge._lastAbsMin;
    if (elapsed <= 0) { Bridge.syncSimClock(); return { flowed: 0, dayChanged: false, settle: null }; }
    if (elapsed > 600) elapsed = 600;
    var prevHour = Math.floor(SIM.min / 60);
    SIM.min = minute;
    try { if (typeof SIM._flowAll === 'function') SIM._flowAll(elapsed); } catch (e) {}
    var newHour = Math.floor(minute / 60);
    if (newHour !== prevHour) {
      try { if (typeof SIM._onHourBoundary === 'function') SIM._onHourBoundary(newHour % 24); } catch (e) {}
    }
    SIM.lastHour = newHour;
    try { if (typeof SIM.runDue === 'function') SIM.runDue(); } catch (e) {}
    Bridge._lastAbsMin = absNow;
    return { flowed: elapsed, dayChanged: false, settle: null };
  },
  setTwinSpeed: function (s) {
    var SIM = Bridge._SIM;
    s = +s;
    if (BRIDGE_SPEEDS.indexOf(s) < 0) return false;
    var c = Bridge._ctx;
    var rt = Bridge._getRt();
    if (s === 0) {
      if (c && typeof c.pause === 'function') { try { c.pause(); } catch (e) {} }
      else if (rt) rt.running = false;
      if (SIM) { SIM.speed = 0; SIM.running = false; }
    } else {
      if (c && typeof c.setSpeed === 'function') { try { c.setSpeed(s); } catch (e) {} }
      else if (rt) { rt.speed = s; rt.running = true; }
      if (SIM) { SIM.speed = s; SIM.running = true; }
    }
    return true;
  },
  syncSpeedFromGame: function () {
    var SIM = Bridge._SIM;
    var rt = Bridge._getRt();
    if (!SIM || !rt) return null;
    SIM.running = !!rt.running;
    if (BRIDGE_SPEEDS.indexOf(rt.speed) >= 0) SIM.speed = rt.speed;
    /* rt.speed 为 0.5/8 时 twin 不提供入口：SIM.speed 保持原值，只同步 running。 */
    return { speed: SIM.speed, running: SIM.running, gameSpeed: rt.speed };
  },
  /* twin ⏭ 按钮：调游戏 advanceDays(1, true)，绝不调 SIM.tick(1440)。 */
  fastForwardOneDay: function () {
    var c = Bridge._ctx;
    var adv = (c && typeof c.advanceDays === 'function') ? c.advanceDays : null;
    if (!adv) {
      try { if (typeof advanceDays === 'function') adv = advanceDays; } catch (e) {}
    }
    if (typeof adv !== 'function') return false;
    adv(1, true);
    Bridge.onDayBoundary();
    return true;
  },
  status: function () {
    var G = Bridge._getG();
    var SIM = Bridge._SIM;
    var counts = Bridge.liveCounts();
    return {
      installed: Bridge._installed, v24: !!(SIM && SIM.v24),
      day: G ? G.day : null, cash: G ? G.cash : null, loan: G ? G.debt : null,
      total: counts.total, gz: counts.gz,
      simDay: SIM ? SIM.day : null, simMin: SIM ? SIM.min : null,
      lastSettleDay: (SIM && SIM.lastSettle) ? SIM.lastSettle.day : null,
      notes: Bridge._notes.slice()
    };
  },

  /* ---------------- 安装 ---------------- */
  install: function (GAME, SIM, ctx) {
    if (!GAME || !GAME.state || !GAME.mut) return { ok: false, reason: 'GAME 缺失' };
    Bridge._GAME = GAME;
    Bridge._SIM = SIM || null;
    Bridge._ctx = ctx || {};
    var G = Bridge._getG();
    if (!G) return { ok: false, reason: '取不到游戏 G（ctx.getG 未提供且无全局 G）' };
    var notes = [];
    /* ① G.twin 容器 + GAME 各域接线 */
    var twinInfo = Bridge.ensureTwin(G);
    if (twinInfo.created) notes.push('G.twin 新建（旧档/新档首次进 twin）');
    var bindReport = Bridge.bindTwin(GAME, G);
    /* ② GAME.state 代理重定向：time/money/stores 读游戏 G（live 算） */
    function defProp(obj, key, get, set) {
      try { Object.defineProperty(obj, key, { configurable: true, enumerable: true, get: get, set: set }); return true; }
      catch (e) { notes.push('defineProperty 失败：' + key + '（' + (e && e.message) + '）'); return false; }
    }
    var st = GAME.state;
    /* 时间：读 G.day / G.rt.minute。写操作在 V24 下是 no-op：游戏时钟是唯一
     * 时间主，旧代码直接写 GAME.state.time.day / gDay 的路径一律改走
     * Bridge.fastForwardOneDay() 或游戏 advanceDays，不得直接写。 */
    defProp(st.time, 'day', function () { var g = Bridge._getG(); return g ? (g.day || 1) : 1; },
      function () { Bridge._note('忽略对 GAME.state.time.day 的直接写（V24 时间主是游戏时钟）'); });
    defProp(st.time, 'min', function () { var rt = Bridge._getRt(); return (rt && typeof rt.minute === 'number') ? rt.minute : 420; },
      function () { Bridge._note('忽略对 GAME.state.time.min 的直接写（V24 时间主是游戏时钟）'); });
    defProp(st.time, 'speed', function () { var rt = Bridge._getRt(); return (rt && typeof rt.speed === 'number') ? rt.speed : 1; },
      function (v) { Bridge.setTwinSpeed(v); });
    /* 现金/贷款：读写直通 G.cash / G.debt（整数元；spend/earn 原逻辑不变）。 */
    defProp(st.money, 'cash', function () { var g = Bridge._getG(); return g ? Math.round(g.cash || 0) : 0; },
      function (v) { var g = Bridge._getG(); if (g) g.cash = Math.round(+v || 0); });
    defProp(st.money, 'loan', function () { var g = Bridge._getG(); return g ? Math.round(g.debt || 0) : 0; },
      function (v) { var g = Bridge._getG(); if (g) g.debt = Math.round(+v || 0); });
    /* 门店数：live 算（在营 = !closedForever；广州 = cityId guangzhou）。 */
    defProp(st.stores, 'total', function () { return Bridge.liveCounts().total; },
      function () { Bridge._note('忽略对 GAME.state.stores.total 的直接写（V24 由 G.stores live 算）'); });
    defProp(st.stores, 'gz', function () { return Bridge.liveCounts().gz; },
      function () { Bridge._note('忽略对 GAME.state.stores.gz 的直接写（V24 由 G.stores live 算）'); });
    /* ③ 写穿：borrow/repay 走游戏借款原语（或回退）；add/addMany 经 createStoreObj */
    var mut = GAME.mut;
    mut.money.borrow = function (amount) {
      var got = Bridge.borrowViaGame(amount);
      try { GAME._bump(); GAME.emit('money', { type: 'borrow', amount: got, cash: Bridge._getG().cash, loan: Bridge._getG().debt }); } catch (e) {}
      return got;
    };
    mut.money.repay = function (amount) {
      var paid = Bridge.repayViaGame(amount);
      try { GAME._bump(); GAME.emit('money', { type: 'repay', amount: paid, cash: Bridge._getG().cash, loan: Bridge._getG().debt }); } catch (e) {}
      return paid;
    };
    mut.stores.add = function (store) {
      var m = Bridge.addRealStore(store);
      return m;
    };
    mut.stores.addMany = function (list) {
      var r = Bridge.addManyRealStores(list);
      return r.added.length;
    };
    /* ④ SIM 观察者模式 */
    if (SIM) {
      SIM.v24 = true;
      if (!SIM._bridgeTickOrig) {
        SIM._bridgeTickOrig = SIM.tick;
        SIM.tick = function (dtMin) {
          if (SIM.v24) return Bridge.onGameMinutes(dtMin);
          return SIM._bridgeTickOrig.call(SIM, dtMin);
        };
      }
      if (!SIM._bridgeSettleOrig) {
        SIM._bridgeSettleOrig = SIM.settleDay;
        SIM.settleDay = function (store, day) {
          if (SIM.v24) return null; /* V24：结算只认游戏 simulateOneDay，不写现金 */
          return SIM._bridgeSettleOrig.call(SIM, store, day);
        };
      }
      if (SIM.data && !SIM.data._bridgeAddCashOrig) {
        SIM.data._bridgeAddCashOrig = SIM.data.addCash;
        SIM.data.addCash = function (n) {
          if (SIM.v24) return 0; /* 纵深防御：settleDay 是唯一调用方，已被禁用 */
          return SIM.data._bridgeAddCashOrig.call(SIM.data, n);
        };
      }
      if (typeof SIM.setSpeed === 'function') {
        SIM._bridgeSetSpeedOrig = SIM._bridgeSetSpeedOrig || SIM.setSpeed;
        SIM.setSpeed = function (s) {
          if (SIM.v24) { Bridge.setTwinSpeed(s); return SIM.speed; }
          return SIM._bridgeSetSpeedOrig.call(SIM, s);
        };
      }
    }
    /* ⑤ 初始同步 */
    var rs = Bridge.refreshStores();
    Bridge.syncSimClock();
    Bridge._lastAbsMin = (G.day || 1) * 1440 + (Bridge._getRt() && typeof Bridge._getRt().minute === 'number' ? Bridge._getRt().minute : 420);
    Bridge._lastDaySeen = G.day || 1;
    if (SIM) Bridge.syncSpeedFromGame();
    Bridge._installed = true;
    return { ok: true, twinCreated: twinInfo.created, bind: bindReport, mapped: rs.mapped, closedExcluded: rs.closedExcluded, notes: notes.concat(Bridge._notes) };
  }
};

/* ================= §9.4 借贷机制结论（A 线核实，写进代码备查） =================
 * 游戏借贷分三套，互不通用：
 * ① 公司债 G.debt（唯一进 twin 贷款口径的）：开局 G.debt = startupDraft.loanAmount
 *    （默认 ¥200,000，滑杆 0–40 万）；日息在 simulateOneDay 里计：
 *    effRate = getBankCreditProfile().effRate（≈ G.dailyInterestRate × 声望折扣 0.70
 *    × 财务中心 0.90 × 信用 0.85/1.0/1.25 × 主办行 loanMult × 税级等），
 *    dailyInterest = round(应税负债 × effRate)，随总部固定成本一起扣 G.cash
 *    （28140 行）；G.dailyInterestRate 基准 0.00025/天（≈ 年化 9.1%），由宏观
 *    引擎 MC_derive 按贷款指数 loanRate（基准 4.2%，区间 2.2–8.5%）浮动
 *    （12118 行：0.00025 × loanRateMult，loanRateMult = loanRate/4.2 钳制 0.65–1.85）。
 *    授信额度 getCreditLimit() = 近 15 天日均营收 × 30 × 1.5（公司成立且声望 ≥55
 *    时 2.2）× 宏观信用乘数 × 主办行信用乘数 × …（36184 行起）。
 * ② 个人贷款 PF_takeLoan/PF_repayLoan（13337/13363 行）：只动个人账户
 *    （BK_creditPersonal/BK_debitPersonal），额度按个人净资产 × 2.2/0.8 倍，
 *    利率 = 主办行挂牌 BK_loanRate × 产品系数 × 征信加点（钳制 3–18%），
 *    按月自动扣个人月供——不动 G.debt/G.cash，不能给公司扩张用。
 * ③ 应急原语：FI_bridgeLoan（10042 行）：G.debt += a，G.cash += a − 2% 手续费，
 *    最低 ¥1 万；PJ_pay 缺口自动过桥：G.debt += gap × 1.15（2871 行，15% 溢价）。
 * 结论：twin 的 3.85% 固定经营贷不能直接用——游戏没有“固定 3.85% 公司经营贷”
 * 这一产品；公司借款利率是浮动的（宏观贷款指数 × 声望/信用/银行多重折扣，
 * 基准日息 0.00025，名义年化约 9.1%，声望 ≥30 且现金充足时可打 7 折再叠加
 * 财务中心 9 折等，最低约年化 5%上下）。待用户定（§9.4）：选项 A——扩张经营贷
 * 走游戏机制（FI_bridgeLoan 原语 + 每日按游戏 effRate 计息，利率随宏观/声望浮动，
 * 与游戏内其它借款一致）；选项 B——twin 保留 3.85% 固定经营贷（需新增一款
 * 公司贷款产品：借时 G.debt += 本金、G.cash += 本金，每日按 3.85%/365 计息，
 * 与游戏宏观利率脱钩，数值平衡由用户定）。A 线不擅自拍板；bridge 的 borrowLoan
 * 插槽默认接 FI_bridgeLoan，D 线按用户决定换实现。
 */
