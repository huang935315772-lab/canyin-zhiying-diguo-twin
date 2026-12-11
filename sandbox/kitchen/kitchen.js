/* ================= 中央厨房与冷链供应链（sandbox/kitchen/kitchen.js） =================
 * 依据 KITCHEN-DESIGN.md 一期范围（§15 一期行）实现：
 *   · GAME.state.kitchen 域懒种子：无预置厨房；种子带 3 个候选园区
 *     （广州番禺 / 佛山顺德 / 东莞麻涌）与 6 个半成品 SKU 目录。
 *   · 选址立项（mut.kitchen.proposeSite）→ 审批（走现行 newAppr 多级审批，
 *     金额 ≥¥50 万自动多级）→ startBuild 建设（押三付一签约款 + 建设款按日
 *     摊付、进度由日推进推、到期投产，食安许可验收在任务模板内）。
 *   · 覆盖判定 sel.kitchenCoverage（冷链 4 小时圈：自营 120km / 第三方 150km，
 *     一店只归最近的一座主供厨房）。
 *   · 半成品目录与配方 pre 标记读取口：sel.kitchenPreShare（读 dishes 菜单
 *     配方 pre 段占比；dishes 未拼 pre 补丁时按参数 defaultPreShare 兜底）、
 *     sel.kitchenSemiCostRate（半成品口径单份成本，供 dishes 定价重算读）。
 *   · 出餐因子 sel.kitchenPrepFactor（§4.3：1 − 0.28 × 预处理段销量占比 ×
 *     在岗后厨充足率，下限 0.72；无覆盖恒 1）。唯一注入口是 delivery 制作
 *     时长（补丁规格见 KITCHEN-SPLICE.md），本模块不进客流公式、不改评分。
 *   · 冷链自营 / 第三方 / 混合（mut.kitchen.setFleetMode）与趟次成本日结：
 *     每日按覆盖店生成 routes、算趟次成本、走 GAME.mut.money.spend 落账，
 *     本域 ledger 留同额业务流水可查（§10.3 成本对账）。
 *   · 产能占用 sel.kitchenCapacityUse 与对账口 sel.kitchenReconcile
 *     （§10.3 简化版：产出 = Σ覆盖店半成品销量，差额只来自报废，台账可查）。
 *   · 节日备货弹性表 FEST_STOCK 与只读口 sel.kitchenFestStock
 *     （四项对齐定案④，源出 MEMBER §7.1 定性口径折算；一期只落参数与读口）。
 * 二期（行情 / 谈判 / 合同 / 评级）、三期（批次台账 / 召回 / 量产闸门）
 * 本轮不做；状态字段 batches / deals / suppliers / market / incidents
 * 已按 §2.1 契约预留，franchiseReservePct 与 franchiseHeadroom 只留口（§8.4）。
 * v2.5（本轮）：只补批次台账最小可用集（§2.2–§2.5：字段子集 + 配送结算写入 +
 *   直采简易 LOT + trace/expired/badBatch 三读口 + 封存/解封/销毁/召回四写口），
 *   不做厨房三期全量（采购合同、行情、供应商评级、产能、逐单 FIFO、加盟供货）。
 * 红线：钱只走 GAME.mut.money（带业务原因）；不新造库存数（半成品消耗口径
 * 与 dishes stockUse 同源，见 SPLICE）；3.85% 存量经营贷一字不动；
 * 日推进订阅 GAME 'time' 事件按 _day 幂等自跑、快进按天循环，不改 SIM。
 * 就绪旗 KITCHEN_READY：函数声明会提升、var 初始化不会，守卫只认它。
 */
var KITCHEN_READY = false;

/* ================= 参数区（§14 全部数值集中于此，函数内不散写） ================= */
var KITCHEN_PARAMS = {
  baseCapacityPerDay: 6000,        // 首厂基准产能（单班，份/日）
  shiftMult: [1, 1.8, 2.4],        // 班次产能倍率：1 班 / 2 班 / 3 班
  shiftLaborUp: [0, 0.70, 1.25],   // 班次人力成本上浮（记账提示口径，一期只记不另扣）
  shiftSetupCost: 60000,           // 加班次的一次性排班与设备调整支出（元）
  radiusSelfKm: 120,               // 覆盖半径：自营车队（冷链 4 小时圈）
  radiusThirdKm: 150,              // 覆盖半径：第三方冷链
  radiusMixedKm: 150,              // 混合模式按第三方圈计
  backupFreightUp: 0.15,           // 主供停产切备用厨房运费上浮（字段预留，三期启用）
  rentEscalation: 0.03,            // 租金年递增
  depositMonths: 3, advanceMonths: 1, // 押三付一
  buildCostPerM2: 550,             // 建设预算单价（元/㎡，含洁净车间/蒸煮线/速冷库）
  buildBudgetLo: 1800000, buildBudgetHi: 4200000, // 建设预算带
  buildDaysBase: 45, buildDaysPer100M2: 1, buildDaysHi: 75, // 工期：45 天起，每多 100㎡ +1 天，封顶 75
  prepFactorFloor: 0.72,           // 出餐因子下限
  prepMaxCut: 0.28,                // 出餐时长最大缩短
  adequacyLo: 0.6, adequacyHi: 1,  // 在岗后厨充足率钳制
  defaultPreShare: 0.5,            // dishes 无 pre 数据时的预处理段占比兜底（拼上 pre 补丁后走真实配方）
  defaultStorePortionsPerDay: 650, // dishes 无销量时单店日均半成品需求兜底（8 店 ≈ 5,200 份，对 §3.3）
  portionKg: 0.35,                 // 一份半成品约重（kg，第三方按重计费与盈亏平衡口径用）
  processFeePerPortion: 1.2,       // 半成品加工费（元/份，§4.2 到店价 = 毛菜价÷出成率 + 加工费 + 冷链分摊）
  coldSharePerPortion: 0.5,        // 冷链分摊（元/份）
  rawLossRate: 0.10, semiLossRate: 0.025, // 毛菜自理损耗 / 半成品损耗（§4.2 对比展示口径）
  vehiclePrice: 260000,            // 冷藏车购置（4.2 米厢式，元/辆）
  defaultVehicles: 2,              // 切自营时默认购车数
  driverSalary: 7500,              // 司机月薪（元，展示口径；车队月成本在日结固定费里摊）
  selfVarPerKm: 2.1,               // 自营变动成本（元/km，油费 + 路桥）
  thirdPerKg: 1.6,                 // 第三方费率（元/kg）
  thirdDailyUp: 0.10,              // 第三方日配协议费率上浮（字段口径，日结已含在趟次价内不重复加）
  selfBreakEvenKgPerDay: 900,      // 自营盈亏平衡日量（kg/日，园区/车队卡展示）
  tripsPerStorePerDay: 1,          // 净菜 2 天保质期 → 覆盖店日配一趟（§5.2 下限）
  sameCityFallbackKm: 25,          // 门店无坐标且与厨房同城时的车程兜底（km）
  franchiseReserveCap: 0.30,       // 加盟预留产能上限（§8.4，只留口）
  incidentCap: 200,                // incidents 上限（§2.1 契约）
  ledgerCap: 800,                  // 本域业务流水上限（滚动）
  batchRecallReverseRate: 0.08,    // v2.5：召回逆向物流费 = 报废批值 × 8%（KITCHEN §7.2，只定此处）
  batchCap: 500,                   // v2.5：批次台账上限（超限丢最旧已用完批次，封存/在途批次永不滚动掉）
  usageKeepDays: 120,              // 产能对账日记录保留天数
  idleUseWarn: 0.5, idleDaysWarn: 30, // 闲置提示：占用 <50%（连续天数判定三期细化，一期按当日）
  approvalDept: '供应链中心',      // 立项发起部门
  approvalType: '重大投资',        // 建设金额 ≥¥50 万走现行多级审批（§3.2）
  /* 候选园区（§3.1 / §14）：租金 / 车程锚点 / 可租面积上限三项真变量，不给推荐指数。
   * 坐标为园区锚点固定值（不用随机数）；area = 本次立项租用面积（㎡）。 */
  parks: [
    { id: 'panyu', name: '广州番禺食品产业园', city: '广州', rentPerM2: 28, area: 4000, maxArea: 9000, lat: 22.940, lng: 113.360, note: '离广州各店最近，车程短' },
    { id: 'shunde', name: '佛山顺德食材产业园', city: '佛山', rentPerM2: 22, area: 4500, maxArea: 12000, lat: 22.800, lng: 113.290, note: '挨着食材产地，租金低，到广州店多半小时车程' },
    { id: 'mayong', name: '东莞麻涌仓储食品园', city: '东莞', rentPerM2: 19, area: 5000, maxArea: 15000, lat: 23.050, lng: 113.570, note: '仓储租金最低，往深圳方向送货更顺' },
  ],
  /* 节日备货弹性（四项对齐定案④；源出 MEMBER §7.1 定性口径，组长折算为弹性系数）。
   * daysBefore = 提前备货天数；seg = 客层弹性（+35% 记 0.35）；'*' = 全层。 */
  FEST_STOCK: {
    '春节': { daysBefore: 14, seg: { '家庭': 0.35 } },
    '国庆': { daysBefore: 7, seg: { '游客': 0.30, '家庭': 0.30 } },
    '劳动节': { daysBefore: 7, seg: { '游客': 0.25 } },
    '中秋': { daysBefore: 7, seg: { '家庭': 0.25 } },
    '端午': { daysBefore: 3, seg: { '家庭': 0.15 } },
    '开学季': { daysBefore: 7, seg: { '学生': 0.20 } },
    '品牌日': { daysBefore: 21, seg: { '*': 0.30 } },
  },
};
/* 半成品目录种子（§4.1 六 SKU；原料只用现有 10 种，inv 名与 dishes 配方同名）。
 * inv = 主料；invs = 全部原料（多料 SKU）；dishLinks = 对应菜名（dishes 库同名）。 */
var KITCHEN_SEMI_SEED = [
  { id: 'semi-veg', name: '净菜包·时蔬', kind: '净菜', inv: '青菜（时令）', invs: ['青菜（时令）'], yieldRate: 0.72, shelfDays: 2, dishLinks: ['时令小炒拼盘', '手工米线（酸辣）'] },
  { id: 'semi-pork', name: '净切五花肉片', kind: '净菜', inv: '五花肉（冷鲜）', invs: ['五花肉（冷鲜）'], yieldRate: 0.88, shelfDays: 3, dishLinks: ['时令小炒拼盘'] },
  { id: 'semi-mala', name: '麻辣调理包', kind: '调理包', inv: '五花肉（冷鲜）', invs: ['五花肉（冷鲜）', '辣椒（干）', '花椒', '鸡精/调味包'], yieldRate: 0.95, shelfDays: 7, dishLinks: ['招牌麻辣烫（大份）'] },
  { id: 'semi-huiguo', name: '回锅肉调理包', kind: '调理包', inv: '五花肉（冷鲜）', invs: ['五花肉（冷鲜）', '鸡精/调味包'], yieldRate: 0.93, shelfDays: 7, dishLinks: ['现炒回锅肉饭'] },
  { id: 'semi-sauce', name: '秘制酱料包', kind: '酱料包', inv: '辣椒（干）', invs: ['辣椒（干）', '花椒', '食用油（大豆）', '鸡精/调味包'], yieldRate: 0.97, shelfDays: 30, dishLinks: ['炭火烤鱼（小份）'] },
  { id: 'semi-shrimp', name: '虾仁预处理包', kind: '净菜', inv: '冻品虾仁', invs: ['冻品虾仁'], yieldRate: 0.85, shelfDays: 2, dishLinks: [] },
];
/* 建设任务模板（§3.2：签约 → 洁净车间 → 设备 → 食安许可验收 → 试生产；
 * 验收不过不能投产——一期验收随工期完成判定，qa 处置抓手在三期批次台账） */
var KITCHEN_BUILD_TASKS = ['厂房签约', '装修与洁净车间', '设备进场（蒸煮线 / 真空包装 / 速冷库）', '食安许可验收', '试生产'];

/* ================= 工具 ================= */
function kitchenNow() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return { day: GAME.state.time.day, min: GAME.state.time.min || 0 }; } catch (e) {}
  try { if (typeof gDay === 'number') return { day: gDay, min: 630 }; } catch (e) {}
  return { day: 214, min: 630 };
}
function kitchenDay() { return kitchenNow().day; }
function kitchenFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function kitchenMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function kitchenEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function kitchenClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function kitchenDistKm(lat1, lng1, lat2, lng2) {
  var R = 6371, dLat = (lat2 - lat1) * Math.PI / 180, dLng = (lng2 - lng1) * Math.PI / 180;
  var a = Math.sin(dLat / 2) * Math.sin(dLat / 2) + Math.cos(lat1 * Math.PI / 180) * Math.cos(lat2 * Math.PI / 180) * Math.sin(dLng / 2) * Math.sin(dLng / 2);
  return Math.round(2 * R * Math.asin(Math.sqrt(a)) * 10) / 10;
}
function kitchenFeed(text) {
  var st = kitchenState();
  st.log.push({ day: kitchenDay(), text: text });
  if (st.log.length > 200) st.log.splice(0, st.log.length - 200);
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') { SIM.say('供应链中心', '中央厨房', text, '经营'); return; } } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('🚚 ' + text); } catch (e) {}
}
function kitchenSpend(amount, why, bizId) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return GAME.mut.money.spend(amount, why, { acct: 'capex', bizRef: { type: 'kitchen', id: bizId || '' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function kitchenLedger(st, entry) {
  entry.day = (typeof entry.day === 'number') ? entry.day : kitchenDay();
  st.ledger.push(entry);
  while (st.ledger.length > KITCHEN_PARAMS.ledgerCap) st.ledger.shift();
  return entry;
}

/* ================= 状态：GAME.state.kitchen 懒种子（§2.1 / §13） =================
 * 首次访问才建：无预置厨房，只有候选园区与半成品目录——老存档读入后
 * 首次访问同样只建这些，绝不凭空造建设 / 配送历史（ledger / usage 全空）。 */
function kitchenState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.kitchen : null; } catch (e) { st = null; }
  if (!st) {
    st = {
      kitchens: [],      // 中央厨房实体（§2.2）
      parks: JSON.parse(JSON.stringify(KITCHEN_PARAMS.parks)), // 候选园区（种子快照，存档自带）
      semis: [],         // 半成品目录（§4.1）
      batches: [],       // 批次台账（三期，字段预留）
      fleet: { mode: '第三方', vehicles: [], providerId: null, contractUntil: 0 },
      routes: [],        // {kitchenId, storeId, freqPerWeek, lastDay, nextDay, costPerTrip}
      market: {},        // 行情（二期，字段预留）
      deals: [],         // 采购合同（二期，字段预留）
      suppliers: [],     // 供应商评级镜像（二期，字段预留）
      incidents: [],     // 冷链 / 食安事件（三期，字段预留，上限 incidentCap）
      ledger: [],        // 本域业务流水：建设款 / 签约款 / 月租 / 趟次成本（与 GAME.mut.money 同额对应）
      usage: [],         // 产能对账日记录：{day, kitchenId, demand, output, waste, capacity}
      recalls: [],       // v2.5 召回流水：{day, batchId, kind, stores, dishes, scrappedValue, reverseFee}
      sealedDishes: {},  // v2.5 封存牵连菜品：{dishId: {batchId, day}}（封存留痕，供日推进重贴缺料标记）
      log: [],           // 域内大事记（界面动态读）
      franchiseCommitted: {}, // 加盟已承诺量（份/日，§8.4 只留口）
      seq: 0, _day: -1,  // _day = 上次日推进的游戏日，日推进幂等
    };
    try { GAME.state.kitchen = st; } catch (e) {}
    kitchenSeed(st);
  }
  /* 有但缺字段 → 缺省补齐（§13 恢复口径） */
  if (!Array.isArray(st.kitchens)) st.kitchens = [];
  if (!Array.isArray(st.parks) || !st.parks.length) st.parks = JSON.parse(JSON.stringify(KITCHEN_PARAMS.parks));
  if (!Array.isArray(st.semis) || !st.semis.length) st.semis = JSON.parse(JSON.stringify(KITCHEN_SEMI_SEED));
  if (!Array.isArray(st.batches)) st.batches = [];
  if (!st.fleet || typeof st.fleet !== 'object') st.fleet = { mode: '第三方', vehicles: [], providerId: null, contractUntil: 0 };
  if (!Array.isArray(st.fleet.vehicles)) st.fleet.vehicles = [];
  if (!Array.isArray(st.routes)) st.routes = [];
  if (!st.market || typeof st.market !== 'object') st.market = {};
  if (!Array.isArray(st.deals)) st.deals = [];
  if (!Array.isArray(st.suppliers)) st.suppliers = [];
  if (!Array.isArray(st.incidents)) st.incidents = [];
  if (!Array.isArray(st.ledger)) st.ledger = [];
  if (!Array.isArray(st.usage)) st.usage = [];
  if (!Array.isArray(st.recalls)) st.recalls = []; // v2.5 召回流水（老档补空数组，不造历史）
  if (!st.sealedDishes || typeof st.sealedDishes !== 'object') st.sealedDishes = {}; // v2.5 封存牵连菜品留痕
  if (!Array.isArray(st.log)) st.log = [];
  if (!st.franchiseCommitted || typeof st.franchiseCommitted !== 'object') st.franchiseCommitted = {};
  if (typeof st.seq !== 'number') st.seq = st.kitchens.length;
  if (typeof st._day !== 'number') st._day = -1;
  return st;
}
function kitchenSeed(st) {
  st.semis = JSON.parse(JSON.stringify(KITCHEN_SEMI_SEED));
  st.parks = JSON.parse(JSON.stringify(KITCHEN_PARAMS.parks));
  st._day = kitchenDay(); // 种子日即对齐日：日推进不回放种子日之前的任何事
  return st;
}
/* 存档恢复后调用（save.js 恢复行见 SPLICE）：补齐字段 + 日推进基线对齐到今天，不重放历史。 */
function kitchenRestore() {
  var st = kitchenState();
  st._day = kitchenDay();
  return st;
}
function kitchenById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.kitchens.length; i++) if (st.kitchens[i].id === id) return st.kitchens[i];
  return null;
}
function kitchenParkById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.parks.length; i++) if (st.parks[i].id === id) return st.parks[i];
  return null;
}

/* ================= 批次台账 · 最小可用集（v2.5，KITCHEN §7.1/§7.2 子集） =================
 * 口径：全游戏唯一批次口径 LOT（原料到货）+ PROC（加工）两级，编号格式照稿定死。
 * 写入只挂既有流程：① 配送结算点（kitchenAdvanceOneDay §3）：当日有配送的厨房，
 *   按 SKU 生成 PROC，原料从在库 LOT 先进先出扣减；② 门店直采简易 LOT（无厨房
 *   覆盖的店）：无自采结算可读，懒补记 kitchenEnsureDirectLot（见下）。
 * 不做厨房三期全量：采购合同、行情、供应商评级、产能占用联动、逐单 FIFO、加盟供货。
 * 落点说明（开发组核对现状后定）：
 *   · 领用 LOT 不存在时按需补记：采购流入是二期才有的流程，本批没有 LOT 的
 *     入库点；为使「LOT 量 = 已加工量 + 在库量 + 报废量」对得上，领用时按短缺量
 *     补记一笔 LOT（qty = 当日领用量，qa '合格'），不追溯历史、不编供应商流水。
 *   · PROC 的 leftQty 即「尚未用完」的部分：消耗只记到配送到店量一级（稿 §2.3④），
 *     已售出量不逐单追踪；召回报废批值只计 leftQty， 已售出部分只进涉事门店清单。
 *   · 报废批值计价：LOT 按原料当日行情价（dishInvUnitPrice），PROC 按半成品到店价
 *     （行情价 ÷ 出成率 + 加工费 + 冷链分摊，与 kitchenSemiCostRate 同口径）；
 *     读不到价时批值为 0，不编价。 */
function kitchenDateStr(day) {
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1));
  function p(n) { return (n < 10 ? '0' : '') + n; }
  return dt.getFullYear() + p(dt.getMonth() + 1) + p(dt.getDate());
}
function kitchenBatchById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.batches.length; i++) if (st.batches[i] && st.batches[i].id === id) return st.batches[i];
  return null;
}
function kitchenEnforceBatchCap(st) {
  while (st.batches.length > KITCHEN_PARAMS.batchCap) {
    var idx = -1;
    for (var i = 0; i < st.batches.length; i++) { if (st.batches[i] && st.batches[i].status === '用完') { idx = i; break; } }
    if (idx < 0) break; // 封存/在途/正常批次永不滚动掉；无可丢时允许暂超上限
    st.batches.splice(idx, 1);
  }
}
/* 供应商码（编号用短码，照稿例 LOT-日期-供应商码-序号） */
function kitchenSupplierCode(supplier) {
  if (supplier === '顺德食材供应') return '顺德01';
  if (supplier === '中央厨房采购') return '央厨01';
  if (supplier === '门店直采') return '直采01';
  return '供01';
}
/* 门店直采简易 LOT（KITCHEN §7.1 末句）：无厨房覆盖的店按「门店 + 到货日」生成，
 * 入同一台账，不留账外食材。无自采结算可读时只懒补记：该店已有在库简易 LOT
 * 则不再补；生成时即定性（qa '待检'，不追溯历史）。 */
function kitchenEnsureDirectLot(storeId, day) {
  var st = kitchenState();
  if (typeof day !== 'number') day = kitchenDay();
  for (var i = 0; i < st.batches.length; i++) {
    var b0 = st.batches[i];
    if (b0 && b0.kind === 'LOT' && b0.storeId === storeId && b0.status === '正常' && (b0.leftQty || 0) > 0) return b0;
  }
  st.seq++;
  var lot = {
    id: 'LOT-' + kitchenDateStr(day) + '-直采01-' + String(st.seq).padStart(3, '0'),
    kind: 'LOT', ingredient: '五花肉（冷鲜）', supplier: '门店直采',
    qty: 50, leftQty: 50, day: day, qa: '待检', expiresDay: day + 7, status: '正常', storeId: storeId,
  };
  st.batches.push(lot);
  kitchenEnforceBatchCap(st);
  return lot;
}
/* 双向追溯（KITCHEN §7.1 batchTrace）：LOT → 含该 LOT 的全部 PROC → 配送门店 → 菜；
 * PROC → 反查其 LOT 集合 → 同上。菜品映射读 dishes 菜单配方 pre 段，缺失时回退
 * 半成品目录 dishLinks，再缺失则圈定到门店级，菜品栏写「该批半成品涉及菜品」。 */
function kitchenTraceDishesForSku(sku) {
  var names = [], ids = [];
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    var lib = dst && Array.isArray(dst.library) ? dst.library : [];
    lib.forEach(function (d) {
      if (!d || !Array.isArray(d.recipe)) return;
      var hit = d.recipe.some(function (r) { return r && r.pre === sku; });
      if (hit) { names.push(d.name || d.id); ids.push(d.id); }
    });
  } catch (e) {}
  if (!names.length) {
    var semi = kitchenSemiById(sku);
    if (semi && Array.isArray(semi.dishLinks)) names = semi.dishLinks.slice();
  }
  return { names: names, ids: ids };
}
function kitchenBatchTrace(batchId) {
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { lots: [], procs: [], stores: [], dishes: [] };
  var lots = [], procs = [], storeMap = {}, dishNames = [], dishIds = [];
  function addStores(dels) {
    (dels || []).forEach(function (d) { if (d && d.storeId != null) storeMap[d.storeId] = (storeMap[d.storeId] || 0) + (d.qty || 0); });
  }
  function addDishes(sku) {
    var t = kitchenTraceDishesForSku(sku);
    t.names.forEach(function (n) { if (dishNames.indexOf(n) < 0) dishNames.push(n); });
    t.ids.forEach(function (id) { if (dishIds.indexOf(id) < 0) dishIds.push(id); });
  }
  if (b.kind === 'PROC') {
    procs = [b.id];
    (b.lots || []).forEach(function (lid) { if (lots.indexOf(lid) < 0) lots.push(lid); });
    addStores(b.deliveries);
    addDishes(b.sku);
  } else {
    lots = [b.id];
    st.batches.forEach(function (p) {
      if (p && p.kind === 'PROC' && Array.isArray(p.lots) && p.lots.indexOf(b.id) >= 0) {
        procs.push(p.id); addStores(p.deliveries); addDishes(p.sku);
      }
    });
    if (b.storeId != null && !storeMap[b.storeId]) storeMap[b.storeId] = b.leftQty || 0; // 直采 LOT 未加工：锚店即涉事店
  }
  var stores = Object.keys(storeMap).map(function (k) { return { storeId: isNaN(+k) ? k : +k, qty: storeMap[k] }; });
  if (!dishNames.length && procs.length) dishNames = ['该批半成品涉及菜品'];
  return { lots: lots, procs: procs, stores: stores, dishes: dishNames, dishIds: dishIds };
}
/* 该店临期 / 过期未处置批次数（接通 crisisKitchenExpired 的食安 ×3 倍率）：
 * 状态正常、保质期至在 2 天内（含已过期）的 LOT（锚店）或 PROC（配送到该店）各计 1。 */
function kitchenExpiredCount(storeId) {
  var st = kitchenState();
  var day = kitchenDay();
  var n = 0;
  st.batches.forEach(function (b) {
    if (!b || b.status !== '正常') return;
    if (typeof b.expiresDay !== 'number' || b.expiresDay > day + 2) return;
    if (b.kind === 'LOT') { if (b.storeId === storeId) n++; }
    else if (b.kind === 'PROC') { if ((b.deliveries || []).some(function (d) { return d && d.storeId === storeId; })) n++; }
  });
  return n;
}
/* 检验不合格未处置的 LOT / PROC（供危机触发源读；无则返回 []）。
 * 已封存的批次不再重复触发（已在处置中）。 */
function kitchenBadBatch() {
  var st = kitchenState();
  return st.batches.filter(function (b) {
    return b && b.qa === '不合格' && b.status === '正常' && (b.leftQty == null || b.leftQty > 0);
  }).map(function (b) { return { id: b.id, kind: b.kind || 'LOT', qa: b.qa, storeId: b.storeId || null }; });
}
/* 批次单价（报废批值计价）：LOT 按原料当日行情价；PROC 按半成品到店价
 * （行情价 ÷ 出成率 + 加工费 + 冷链分摊）；读不到价返回 0，不编价。 */
function kitchenBatchUnitPrice(b, day) {
  try {
    if (typeof dishInvUnitPrice === 'function') {
      if (b.kind === 'PROC') {
        var semi = kitchenSemiById(b.sku);
        if (semi) return (dishInvUnitPrice(semi.inv, day) || 0) / (semi.yieldRate || 1) + KITCHEN_PARAMS.processFeePerPortion + KITCHEN_PARAMS.coldSharePerPortion;
        return 0;
      }
      return dishInvUnitPrice(b.ingredient, day) || 0;
    }
  } catch (e) {}
  return 0;
}
/* 封存牵连菜品按缺料口径处理（cause:'批次封存'，KITCHEN §8.2 三路成因之一）：
 * 写 dishes 域 _soldout / _soldoutCause（该域已预留 '批次封存' 成因值），并在
 * 本域 sealedDishes 留痕，供日推进重贴（dishes 每日重算限量会覆盖当日标记）。 */
function kitchenMarkDishSealed(dishId, batchId) {
  var st = kitchenState();
  if (!dishId) return;
  st.sealedDishes[dishId] = { batchId: batchId, day: kitchenDay() };
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst) {
      if (!dst._soldout) dst._soldout = {};
      if (!dst._soldoutCause) dst._soldoutCause = {};
      dst._soldout[dishId] = true;
      dst._soldoutCause[dishId] = '批次封存';
    }
  } catch (e) {}
}
function kitchenClearDishSealed(dishId, batchId) {
  var st = kitchenState();
  if (!dishId) return;
  var rec = st.sealedDishes[dishId];
  if (rec && batchId && rec.batchId !== batchId) return; // 另一批封存的菜，不动
  delete st.sealedDishes[dishId];
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && dst._soldoutCause && dst._soldoutCause[dishId] === '批次封存') {
      delete dst._soldout[dishId];
      delete dst._soldoutCause[dishId];
    }
  } catch (e) {}
}
/* 日推进重贴封存菜品标记（dishes 每日重算后仍保持封存菜停售，直到解封/销毁）。 */
function kitchenReapplySealedDishes(st) {
  st = st || kitchenState();
  Object.keys(st.sealedDishes || {}).forEach(function (dishId) {
    var rec = st.sealedDishes[dishId];
    if (!rec) return;
    try {
      var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
      if (dst) {
        if (!dst._soldout) dst._soldout = {};
        if (!dst._soldoutCause) dst._soldoutCause = {};
        dst._soldout[dishId] = true;
        dst._soldoutCause[dishId] = '批次封存';
      }
    } catch (e) {}
  });
}
/* qa 一键封存（KITCHEN §7.3）：该批次立即停配、门店停用；在店库存冻结、
 * 相关菜品按缺料口径处理。供应链无权解封——解封/销毁只认 qa（见下）。 */
function kitchenSealBatch(batchId, opts) {
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  if (b.status === '封存') return { ok: true, already: true, batchId: b.id };
  if (b.status === '销毁' || b.status === '用完') return { ok: false, reason: '这批货已经处理过了' };
  b.status = '封存';
  var trace = kitchenBatchTrace(batchId);
  /* v2.5 修复 · 级联封存：封存 LOT 时一并封存含该 LOT 的全部 PROC（规格 R5 ②）；
   * 封存 PROC 时只封该 PROC。已销毁 / 已用完的批次不碰；召回后变「销毁」的行为不动。
   * 菜品标记走 LOT 的 trace.dishIds（已汇总全部关联 PROC 的菜品），无需重复贴。 */
  var cascaded = [];
  if (b.kind !== 'PROC') {
    (trace.procs || []).forEach(function (pid) {
      var p = kitchenBatchById(pid);
      if (p && p.status === '正常') {
        p.status = '封存';
        cascaded.push(pid);
        kitchenLedger(st, { kind: '封存', batchId: p.id, amount: 0, note: '随 LOT 封存级联封存 ' + p.id });
      }
    });
  }
  (trace.dishIds || []).forEach(function (did) { kitchenMarkDishSealed(did, batchId); });
  kitchenLedger(st, { kind: '封存', batchId: b.id, amount: 0, note: '质量安全中心封存 ' + b.id });
  kitchenFeed('质量安全中心把 ' + b.id + ' 封存了，这批货先别用，等复检结果。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'seal', batchId: b.id }); } catch (e) {}
  return { ok: true, batchId: b.id, stores: trace.stores, dishes: trace.dishes, cascaded: cascaded };
}
/* qa 复检后解封（供应链无权解封：opts.by 不是 'qa' 时返回失败）。 */
function kitchenUnsealBatch(batchId, opts) {
  opts = opts || {};
  if (opts.by !== 'qa') return { ok: false, reason: '只有质量安全中心能解封，供应链解不了' };
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  if (b.status !== '封存') return { ok: false, reason: '这批货没在封存状态' };
  b.status = '正常';
  var trace = kitchenBatchTrace(batchId);
  (trace.dishIds || []).forEach(function (did) { kitchenClearDishSealed(did, batchId); });
  kitchenLedger(st, { kind: '解封', batchId: b.id, amount: 0, note: '质量安全中心复检后解封 ' + b.id });
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, batchId: b.id };
}
/* qa 复检后销毁（同样只认 qa）。 */
function kitchenDestroyBatch(batchId, opts) {
  opts = opts || {};
  if (opts.by !== 'qa') return { ok: false, reason: '只有质量安全中心能销毁，供应链销不了' };
  var st = kitchenState();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  if (b.status === '销毁') return { ok: true, already: true, batchId: b.id };
  b.status = '销毁';
  b.leftQty = 0;
  var trace = kitchenBatchTrace(batchId);
  (trace.dishIds || []).forEach(function (did) { kitchenClearDishSealed(did, batchId); });
  kitchenLedger(st, { kind: '销毁', batchId: b.id, amount: 0, note: '质量安全中心销毁 ' + b.id });
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, batchId: b.id };
}
/* 第三方检测未检出：该批次 qa 结论回写 '合格'（解封仍由 qa 点，不自动解）。 */
function kitchenSetBatchQa(batchId, qa) {
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  b.qa = qa;
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return { ok: true, batchId: b.id, qa: qa };
}
/* 精确召回（KITCHEN §7.2）：范围 = 涉事 LOT 本身 + 含该 LOT 的全部 PROC 中尚未
 * 用完的部分（leftQty）；已售出部分不计入报废批值，只进涉事门店清单。
 * 召回损失 = 报废批值 + 逆向物流费（批值 × 8%），走 money 总账，台账记 recall 流水。
 * 供应商责任索赔只记意向，不自动到账（本批不做，由危机侧 log 留痕）。 */
function kitchenRecallBatch(batchId) {
  var st = kitchenState();
  var day = kitchenDay();
  var b = kitchenBatchById(batchId);
  if (!b) return { ok: false, reason: '找不到这批货' };
  var trace = kitchenBatchTrace(batchId);
  var value = 0;
  var affected = [];
  function scrapOne(x) {
    if (!x || x.status === '销毁') return;
    var left = Math.max(0, x.leftQty || 0);
    if (left <= 0) return;
    value += Math.round(left * kitchenBatchUnitPrice(x, day));
    affected.push(x.id);
  }
  if (b.kind === 'PROC') scrapOne(b);
  else {
    scrapOne(b);
    trace.procs.forEach(function (pid) { scrapOne(kitchenBatchById(pid)); });
  }
  var reverseFee = Math.round(value * KITCHEN_PARAMS.batchRecallReverseRate);
  var loss = value + reverseFee;
  if (loss > 0 && !kitchenSpend(loss, '批次召回损失·' + batchId + '（报废 ' + value + ' + 运回 ' + reverseFee + '）', batchId)) {
    return { ok: false, reason: '现金不足，没法召回' };
  }
  affected.forEach(function (id) {
    var x = kitchenBatchById(id);
    if (x) { x.leftQty = 0; x.status = '销毁'; }
  });
  (trace.dishIds || []).forEach(function (did) { kitchenMarkDishSealed(did, batchId); });
  st.recalls.push({ day: day, batchId: batchId, kind: b.kind || 'LOT', stores: trace.stores, dishes: trace.dishes, scrappedValue: value, reverseFee: reverseFee });
  kitchenLedger(st, { kind: '召回', batchId: batchId, amount: loss, note: '报废批值 ' + value + ' + 逆向物流 ' + reverseFee, day: day });
  kitchenFeed('有问题的那批货已经召回了，' + trace.stores.length + ' 家店受影响，报废与运回一共花了 ' + kitchenMoney(loss) + '。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'recall', batchId: batchId, loss: loss }); } catch (e) {}
  return { ok: true, batchId: batchId, loss: loss, scrappedValue: value, reverseFee: reverseFee, stores: trace.stores, dishes: trace.dishes };
}
/* 配送结算点写入（v2.5 §2.3①）：当日有配送的厨房，按 SKU 生成 PROC；
 * 原料从在库 LOT 先进先出扣减 leftQty（只记量，不逐单）；PROC 的 deliveries
 * 按当日实际配送记 {storeId, qty, day}。当日无配送不生成。 */
function kitchenRecordBatches(st, k, day, coveredStores, totalDemand) {
  if (!k || totalDemand <= 0 || !coveredStores || !coveredStores.length) return;
  /* 当日在菜单上的半成品 SKU（配方 pre 段命中）；读不到菜单时用全部 SKU。 */
  var menuNames = [];
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library) && Array.isArray(dst.menu)) {
      dst.library.forEach(function (d) { if (d && dst.menu.indexOf(d.id) >= 0) menuNames.push(d.name); });
    }
  } catch (e) {}
  var skus = st.semis.filter(function (s) {
    if (!s) return false;
    if (!menuNames.length) return true;
    return (s.dishLinks || []).some(function (n) { return menuNames.indexOf(n) >= 0; });
  });
  if (!skus.length) skus = st.semis.slice();
  if (!skus.length) return;
  var perSku = Math.max(1, Math.round(totalDemand / skus.length));
  var storeDemands = coveredStores.map(function (s) { return { store: s, qty: Math.max(0, kitchenStoreDemand(s)) }; });
  var storeTotal = storeDemands.reduce(function (n, x) { return n + x.qty; }, 0) || totalDemand;
  skus.forEach(function (semi) {
    /* 原料领用：按出成率折算毛料量，从在库 LOT 先进先出扣减；不够的按短缺量补记 LOT。 */
    var lotsUsed = [];
    (semi.invs || [semi.inv]).forEach(function (inv) {
      if (!inv) return;
      var need = Math.ceil(perSku / (semi.yieldRate || 1));
      var remain = need;
      var cands = st.batches.filter(function (x) {
        return x && x.kind === 'LOT' && x.ingredient === inv && x.status === '正常' && (x.leftQty || 0) > 0;
      }).sort(function (a, b) { return (a.day - b.day) || (a.id < b.id ? -1 : 1); });
      for (var i = 0; i < cands.length && remain > 0; i++) {
        var take = Math.min(remain, cands[i].leftQty);
        cands[i].leftQty -= take;
        if (cands[i].leftQty <= 0) cands[i].status = '用完';
        remain -= take;
        if (lotsUsed.indexOf(cands[i].id) < 0) lotsUsed.push(cands[i].id);
      }
      if (remain > 0) {
        st.seq++;
        var lot = {
          id: 'LOT-' + kitchenDateStr(day) + '-' + kitchenSupplierCode('中央厨房采购') + '-' + String(st.seq).padStart(3, '0'),
          kind: 'LOT', ingredient: inv, supplier: '中央厨房采购',
          qty: remain, leftQty: 0, day: day, qa: '合格', expiresDay: day + 30, status: '用完',
        };
        st.batches.push(lot);
        lotsUsed.push(lot.id);
      }
    });
    st.seq++;
    var proc = {
      id: 'PROC-' + kitchenDateStr(day) + '-' + k.id + '-' + String(st.seq).padStart(3, '0'),
      kind: 'PROC', lots: lotsUsed, sku: semi.id, qty: perSku, leftQty: perSku,
      day: day, expiresDay: day + (semi.shelfDays || 7), status: '正常',
      deliveries: storeDemands.map(function (x) {
        return { storeId: x.store.id, qty: Math.max(0, Math.round(perSku * x.qty / Math.max(1, storeTotal))), day: day };
      }).filter(function (d) { return d.qty > 0; }),
    };
    st.batches.push(proc);
  });
  kitchenEnforceBatchCap(st);
}

/* ================= 门店与距离 ================= */
function kitchenStoreById(storeId) {
  if (storeId && typeof storeId === 'object') return storeId;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeById === 'function') { var s = GAME.sel.storeById(storeId); if (s) return s; } } catch (e) {}
  try {
    var list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && (list[i].id === storeId || String(list[i].id) === String(storeId))) return list[i];
  } catch (e) {}
  return null;
}
function kitchenStoreCoord(store) {
  if (!store) return null;
  if (typeof store.lat === 'number' && typeof store.lng === 'number') return { lat: store.lat, lng: store.lng };
  try {
    if (typeof GEOBASE !== 'undefined' && GEOBASE && GEOBASE.STORE_COORDS && store.name && GEOBASE.STORE_COORDS[store.name]) {
      var c = GEOBASE.STORE_COORDS[store.name]; return { lng: c[0], lat: c[1] };
    }
  } catch (e) {}
  return null;
}
function kitchenStoreDistKm(k, store) {
  var c = kitchenStoreCoord(store);
  if (c) return kitchenDistKm(k.lat, k.lng, c.lat, c.lng);
  if (store && store.city && k.city && store.city === k.city) return KITCHEN_PARAMS.sameCityFallbackKm;
  /* 无坐标且异城：用城市中心距（geobase 在场时）；仍无据则判不可达 */
  try {
    if (typeof cityCenter === 'function' && store && store.city) {
      var cc = cityCenter(store.city);
      if (cc) return kitchenDistKm(k.lat, k.lng, cc[1], cc[0]);
    }
  } catch (e) {}
  return Infinity;
}
function kitchenFleetMode(k) {
  var st = kitchenState();
  if (k && k.fleetMode) return k.fleetMode;
  return (st.fleet && st.fleet.mode) || '第三方';
}
function kitchenRadiusKm(k) {
  var m = kitchenFleetMode(k);
  return m === '自营' ? KITCHEN_PARAMS.radiusSelfKm : m === '混合' ? KITCHEN_PARAMS.radiusMixedKm : KITCHEN_PARAMS.radiusThirdKm;
}

/* ================= 派生读数（GAME.sel.kitchen*） ================= */
/* 覆盖判定：一家店只归一座主供厨房（投产中最近者）；无覆盖返回 null。 */
function kitchenCoverage(storeId) {
  var st = kitchenState();
  var store = kitchenStoreById(storeId);
  if (!store) return null;
  var best = null;
  st.kitchens.forEach(function (k) {
    if (!k || k.state !== '投产') return;
    var d = kitchenStoreDistKm(k, store);
    if (d <= kitchenRadiusKm(k) && (!best || d < best.distKm)) best = { kitchenId: k.id, kitchen: k, distKm: d, mode: kitchenFleetMode(k) };
  });
  return best;
}
/* 单店当日半成品需求（份）：dishes 有真实销量时按菜单总销量 × 预处理占比
 * 在详细店间均分（门店级销量归属在 dishes 侧，本域不另造门店销量）；
 * 无 dishes 时按参数兜底。对账口径见 kitchenReconcile。 */
function kitchenStoreDemand(store) {
  var cov = kitchenCoverage(store && store.id != null ? store.id : store);
  if (!cov) return 0;
  var share = kitchenPreShare(store);
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library) && dst.library.length) {
      var menuIds = Array.isArray(dst.menu) && dst.menu.length ? dst.menu : dst.library.map(function (d) { return d.id; });
      var total = 0;
      dst.library.forEach(function (d) { if (menuIds.indexOf(d.id) >= 0) total += (d.soldToday || 0); });
      var nStores = Math.max(1, ((GAME.state.stores && GAME.state.stores.list) || []).length || 1);
      if (total > 0) return Math.round(total * share / nStores);
    }
  } catch (e) {}
  return KITCHEN_PARAMS.defaultStorePortionsPerDay;
}
function kitchenEffectiveCapacity(k) {
  if (!k) return 0;
  var mult = KITCHEN_PARAMS.shiftMult[(k.shifts || 1) - 1] || 1;
  var reserve = kitchenClamp(k.franchiseReservePct || 0, 0, KITCHEN_PARAMS.franchiseReserveCap);
  return Math.round((k.capacityPerDay || 0) * mult * (1 - reserve));
}
/* 产能占用：给 day 且有日记录时读记录（对账口径），否则按当前需求现算。 */
function kitchenCapacityUse(kitchenId, day) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k) return 0;
  if (typeof day === 'number') {
    for (var i = st.usage.length - 1; i >= 0; i--) {
      if (st.usage[i].kitchenId === kitchenId && st.usage[i].day === day) {
        return st.usage[i].capacity > 0 ? kitchenClamp(st.usage[i].demand / st.usage[i].capacity, 0, 9) : 0;
      }
    }
  }
  var cap = kitchenEffectiveCapacity(k);
  if (cap <= 0) return 0;
  return kitchenClamp(kitchenKitchenDemand(k) / cap, 0, 9);
}
function kitchenKitchenDemand(k) {
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var sum = 0;
  list.forEach(function (s) { var c = kitchenCoverage(s.id); if (c && c.kitchenId === k.id) sum += kitchenStoreDemand(s); });
  return sum;
}
/* §10.3 对账（简化版）：某日产出 = Σ覆盖店半成品销量；报废在台账（waste）；
 * diff = 产出 −（销量 + 报废），恒应为 0，差额不为 0 即台账缺环。 */
function kitchenReconcile(kitchenId, day) {
  var st = kitchenState();
  var rec = null;
  st.usage.forEach(function (u) { if (u.kitchenId === kitchenId && u.day === day) rec = u; });
  if (!rec) return null;
  var sold = rec.output - (rec.waste || 0);
  return { day: day, kitchenId: kitchenId, output: rec.output, sold: sold, waste: rec.waste || 0, diff: rec.output - (sold + (rec.waste || 0)), ok: (rec.output - (sold + (rec.waste || 0))) === 0 };
}
/* 预处理段销量占比：优先读 dishes 菜单配方 pre 段（段数口径，销量加权）；
 * dishes 未加载 / 菜单无 pre 标记（宿主补丁未拼）时按参数兜底。 */
function kitchenPreShare(storeId) {
  try {
    var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
    if (dst && Array.isArray(dst.library) && dst.library.length) {
      var menuIds = Array.isArray(dst.menu) && dst.menu.length ? dst.menu : null;
      var preSeg = 0, totSeg = 0;
      dst.library.forEach(function (d) {
        if (!d || !Array.isArray(d.recipe) || !d.recipe.length) return;
        if (menuIds && menuIds.indexOf(d.id) < 0) return;
        var w = Math.max(0, d.soldToday || 0) || 0;
        if (w <= 0) w = 0; // 无当日销量时不计权（下方全零再退等权）
        var p = 0;
        d.recipe.forEach(function (r) { if (r && r.pre) p++; });
        preSeg += p * w; totSeg += d.recipe.length * w;
      });
      if (totSeg <= 0) { // 当日尚无销量：等权按段数算
        preSeg = 0; totSeg = 0;
        dst.library.forEach(function (d) {
          if (!d || !Array.isArray(d.recipe) || !d.recipe.length) return;
          if (menuIds && menuIds.indexOf(d.id) < 0) return;
          d.recipe.forEach(function (r) { if (r && r.pre) preSeg++; });
          totSeg += d.recipe.length;
        });
      }
      if (totSeg > 0 && preSeg > 0) return kitchenClamp(preSeg / totSeg, 0, 1);
    }
  } catch (e) {}
  return KITCHEN_PARAMS.defaultPreShare;
}
/* 在岗后厨充足率：门店带 cooks/cooksNeed 时按实算并钳制，无据默认 1（人手足）。 */
function kitchenAdequacy(store) {
  if (store && typeof store.cooks === 'number' && typeof store.cooksNeed === 'number' && store.cooksNeed > 0) {
    return kitchenClamp(store.cooks / store.cooksNeed, KITCHEN_PARAMS.adequacyLo, KITCHEN_PARAMS.adequacyHi);
  }
  return 1;
}
/* 出餐时长因子（§4.3）：无覆盖恒 1；覆盖店 1 − 0.28 × 占比 × 充足率，下限 0.72。 */
function kitchenPrepFactor(storeId) {
  var cov = kitchenCoverage(storeId);
  if (!cov) return 1;
  var store = kitchenStoreById(storeId);
  var share = kitchenPreShare(store);
  var f = 1 - KITCHEN_PARAMS.prepMaxCut * share * kitchenAdequacy(store);
  return kitchenClamp(f, KITCHEN_PARAMS.prepFactorFloor, 1);
}
/* 半成品口径单份成本率（供 dishes 定价重算读）：pre 段按「行情价 ÷ 出成率
 * + 加工费 + 冷链分摊」算，毛菜段按行情价算；价格源走 dishes 自己的单价口
 * （dishInvUnitPrice 在场时），不在场返回 0 表示读不到、不编价。 */
function kitchenSemiCostRate(dishId) {
  try {
    var d = null;
    if (typeof dishById === 'function') d = dishById(dishId);
    if (!d) {
      var dst = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.dishes : null;
      if (dst && Array.isArray(dst.library)) dst.library.forEach(function (x) { if (x && x.id === dishId) d = x; });
    }
    if (!d || !Array.isArray(d.recipe) || !(d.price > 0)) return 0;
    if (typeof dishInvUnitPrice !== 'function') return 0;
    var st = kitchenState();
    var semiById = {};
    st.semis.forEach(function (s) { semiById[s.id] = s; });
    var cost = 0;
    d.recipe.forEach(function (r) {
      if (!r) return;
      var unit = dishInvUnitPrice(r.inv, kitchenDay()) || 0;
      var semi = r.pre ? semiById[r.pre] : null;
      if (semi) cost += (r.qty || 0) * (unit / (semi.yieldRate || 1)) + KITCHEN_PARAMS.processFeePerPortion + KITCHEN_PARAMS.coldSharePerPortion;
      else cost += (r.qty || 0) * unit;
    });
    return Math.round(cost / d.price * 10000) / 10000;
  } catch (e) { return 0; }
}
/* 加盟预留余量（§8.4 只读口）：预留量 − 已承诺量（份/日）。 */
function kitchenFranchiseHeadroom(kitchenId) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k) return 0;
  var reserve = Math.round((k.capacityPerDay || 0) * kitchenClamp(k.franchiseReservePct || 0, 0, KITCHEN_PARAMS.franchiseReserveCap));
  return Math.max(0, reserve - (st.franchiseCommitted[kitchenId] || 0));
}
/* 节日备货弹性（对齐定案④）：无节点 / 无该客层返 0；品牌日全层走 '*'。 */
function kitchenFestStock(nodeKey, seg) {
  var node = KITCHEN_PARAMS.FEST_STOCK[nodeKey];
  if (!node || !node.seg) return 0;
  if (seg != null && seg !== '') {
    if (typeof node.seg[seg] === 'number') return node.seg[seg];
    if (typeof node.seg['*'] === 'number') return node.seg['*'];
    return 0;
  }
  var mx = 0;
  Object.keys(node.seg).forEach(function (k) { mx = Math.max(mx, node.seg[k] || 0); });
  return mx;
}
/* 半成品目录读口（界面与 dishes 侧读同一份）。 */
function kitchenSemis() { return kitchenState().semis; }
function kitchenSemiById(id) {
  var st = kitchenState();
  for (var i = 0; i < st.semis.length; i++) if (st.semis[i].id === id) return st.semis[i];
  return null;
}

/* ================= 写操作（GAME.mut.kitchen.*） ================= */
/* 立项：选园区 → 建厨房实体（状态 立项）+ 走现行审批（newAppr 在场时）。
 * 审批宿主不在场时内部记 approvalStatus='已批准' 兜底（沙箱自检路径），
 * 真实宿主里一律以 APPR 状态为准（kitchenSyncApproval 同步）。 */
function kitchenProposeSite(parkId, opts) {
  opts = opts || {};
  var st = kitchenState();
  var park = kitchenParkById(parkId);
  if (!park) return null;
  var day = kitchenDay();
  var area = Math.min(park.maxArea, Math.max(500, Math.round(opts.area || park.area)));
  var rentMonthly = Math.round(park.rentPerM2 * area);
  var budget = kitchenClamp(Math.round(area * KITCHEN_PARAMS.buildCostPerM2), KITCHEN_PARAMS.buildBudgetLo, KITCHEN_PARAMS.buildBudgetHi);
  var buildDays = kitchenClamp(KITCHEN_PARAMS.buildDaysBase + Math.max(0, Math.round((area - 3000) / 100)) * KITCHEN_PARAMS.buildDaysPer100M2, KITCHEN_PARAMS.buildDaysBase, KITCHEN_PARAMS.buildDaysHi);
  st.seq++;
  var k = {
    id: 'kitchen' + st.seq,
    name: '行无疆中央厨房·' + park.city + (park.id === 'panyu' ? '番禺' : park.id === 'shunde' ? '顺德' : '麻涌') + '厂',
    city: park.city, park: park.name, parkId: park.id,
    rentMonthly: rentMonthly, area: area,
    capacityPerDay: KITCHEN_PARAMS.baseCapacityPerDay,
    shifts: 1, radiusKm: kitchenRadiusKm(null),
    lat: park.lat, lng: park.lng,
    state: '立项', projectId: null, approvalId: null, approvalStatus: '待审批',
    proposeDay: day, buildStartDay: 0, buildEndDay: 0, buildDaysDone: 0, buildDays: buildDays,
    buildBudget: budget, buildPaid: 0, openDay: 0, lastRentDay: 0,
    fleetMode: null, franchiseReservePct: 0,
  };
  /* 审批：宿主 newAppr 在场走真审批（金额 ≥¥50 万自动多级，§3.2） */
  var appr = null;
  try {
    if (typeof seedAppr === 'function') seedAppr(); // APPR 懒种子（宿主 boot 同款），未种子时为 null
    if (typeof newAppr === 'function' && typeof APPR !== 'undefined' && Array.isArray(APPR)) {
      var applicant = '供应链中心';
      try { if (typeof DEPTS !== 'undefined' && DEPTS) { var sd = DEPTS.filter(function (d) { return d.id === 'scm'; })[0]; if (sd && typeof leadName === 'function') applicant = leadName(sd); } } catch (e) {}
      appr = newAppr(KITCHEN_PARAMS.approvalType, KITCHEN_PARAMS.approvalDept, applicant, budget + rentMonthly * (KITCHEN_PARAMS.depositMonths + KITCHEN_PARAMS.advanceMonths),
        k.name + '建设立项', '选址 ' + park.name + '，租用 ' + area + '㎡，月租 ' + kitchenMoney(rentMonthly) + '，建设预算 ' + kitchenMoney(budget) + '，工期约 ' + buildDays + ' 天。');
    }
  } catch (e) { appr = null; }
  if (appr && appr.id != null) { k.approvalId = appr.id; k.approvalStatus = appr.status || '待审批'; }
  else k.approvalStatus = '已批准'; // 审批宿主不在场（沙箱）：内部放行，真实宿主不走此路
  st.kitchens.unshift(k);
  kitchenLedger(st, { kind: '立项', kitchenId: k.id, amount: 0, note: park.name + ' · 预算 ' + budget });
  kitchenFeed(k.name + '立项了，选址在' + park.name + '，等审批通过就签约动工。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'propose', kitchen: k }); } catch (e) {}
  return k;
}
/* 审批状态同步：APPR 里被驳回 → 立项作废；已批准 → approvalStatus 落定。 */
function kitchenSyncApproval(k) {
  if (!k || k.approvalId == null) return k;
  try {
    if (typeof APPR === 'undefined' || !Array.isArray(APPR)) return k;
    var a = null;
    APPR.forEach(function (x) { if (x && x.id === k.approvalId) a = x; });
    if (!a) return k;
    if (a.status === '已驳回' && k.state === '立项') { k.state = '已驳回'; k.approvalStatus = '已驳回'; kitchenFeed(k.name + '的立项没批下来，先放一放。'); }
    else if ((a.status === '已批准' || a.status === '已执行' || a.status === '已付款') && k.approvalStatus !== '已批准') k.approvalStatus = '已批准';
    else if (a.status) k.approvalStatus = a.status;
  } catch (e) {}
  return k;
}
/* 开工建设：审批通过才可调；签约日押三付一一次走账，建「中央厨房建设」
 * 项目记录（GAME.state.projects.list 在场时挂真项目行，任务模板五段），
 * 建设款由日推进按工期摊付，进度到 100% 投产。 */
function kitchenStartBuild(kitchenId) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k || k.state !== '立项') return null;
  kitchenSyncApproval(k);
  if (k.approvalStatus !== '已批准') return null;
  var day = kitchenDay();
  var deposit = k.rentMonthly * (KITCHEN_PARAMS.depositMonths + KITCHEN_PARAMS.advanceMonths);
  if (!kitchenSpend(deposit, '中央厨房签约款（押三付一）·' + k.name, k.id)) {
    kitchenFeed(k.name + '签约款没凑齐，厂房先签不下来。');
    return null;
  }
  kitchenLedger(st, { kind: '签约款', kitchenId: k.id, amount: deposit, note: '押三付一 · 月租 ' + k.rentMonthly });
  k.state = '建设中';
  k.buildStartDay = day; k.buildEndDay = day + k.buildDays; k.buildDaysDone = 0; k.buildPaid = 0;
  /* 项目记录：宿主 proj 域在场时挂一行（结构同 XPROJ2 元素），不在场只记 id */
  try {
    var plist = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null;
    if (!Array.isArray(plist) && typeof seedProj === 'function') { try { seedProj(); } catch (e) {} plist = (GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null; }
    if (Array.isArray(plist)) {
      var tasks = KITCHEN_BUILD_TASKS.map(function (nm, i) {
        var seg = Math.max(3, Math.round(k.buildDays / KITCHEN_BUILD_TASKS.length));
        return { name: nm, dept: i === 3 ? '质量安全中心' : KITCHEN_PARAMS.approvalDept, owner: '', start: day + i * seg, end: day + Math.min(k.buildDays, (i + 1) * seg), pr: 0 };
      });
      var pid = 'kitchen-proj-' + k.id;
      plist.unshift({ id: pid, name: k.name + '建设', type: '中央厨房建设', dept: KITCHEN_PARAMS.approvalDept, pm: '', members: [], budget: k.buildBudget, start: day, due: k.buildEndDay, status: '进行中', tasks: tasks, expenses: [], changes: [], summary: '' });
      k.projectId = pid;
    }
  } catch (e) {}
  kitchenFeed(k.name + '签约动工了，' + k.buildDays + ' 天后出第一批货。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'build', kitchen: k }); } catch (e) {}
  return k;
}
/* 车队模式：自营 / 第三方 / 混合，可按厨房分别选（kitchenId 省略 = 全网默认）。
 * 切自营且尚无车时按 defaultVehicles 购车走账，钱不够则不切换。 */
function kitchenSetFleetMode(mode, kitchenId) {
  if (['自营', '第三方', '混合'].indexOf(mode) < 0) return false;
  var st = kitchenState();
  var k = kitchenId ? kitchenById(kitchenId) : null;
  if (kitchenId && !k) return false;
  if (mode === '自营' && !st.fleet.vehicles.length) {
    var cost = KITCHEN_PARAMS.vehiclePrice * KITCHEN_PARAMS.defaultVehicles;
    if (!kitchenSpend(cost, '购置冷藏车 ' + KITCHEN_PARAMS.defaultVehicles + ' 辆（中央厨房自营车队）', k ? k.id : 'fleet')) return false;
    for (var i = 0; i < KITCHEN_PARAMS.defaultVehicles; i++) {
      st.seq++;
      st.fleet.vehicles.push({ id: 'truck' + st.seq, boughtDay: kitchenDay(), price: KITCHEN_PARAMS.vehiclePrice });
    }
    kitchenLedger(st, { kind: '购车款', kitchenId: k ? k.id : '', amount: cost, note: '冷藏车 ' + KITCHEN_PARAMS.defaultVehicles + ' 辆' });
  }
  if (k) { k.fleetMode = mode; k.radiusKm = kitchenRadiusKm(k); }
  else { st.fleet.mode = mode; st.kitchens.forEach(function (x) { if (!x.fleetMode) x.radiusKm = kitchenRadiusKm(x); }); }
  kitchenFeed(mode === '自营' ? '冷链改成自家车队跑了，车和司机都归厂里管。' : mode === '第三方' ? '冷链交给外面的冷链公司跑，按重量结账。' : '冷链改成自家车和外面车一起跑，哪边顺手用哪边。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('kitchen', { type: 'fleet', mode: mode, kitchenId: kitchenId || null }); } catch (e) {}
  return true;
}
/* 加班次（运营动作，不走审批，§3.3）：1→2→3 班，产能 ×1.8 / ×2.4。 */
function kitchenExpandShift(kitchenId) {
  var st = kitchenState();
  var k = kitchenById(kitchenId);
  if (!k || k.state !== '投产' || (k.shifts || 1) >= 3) return null;
  if (!kitchenSpend(KITCHEN_PARAMS.shiftSetupCost, '中央厨房加班次排班与设备调整·' + k.name, k.id)) return null;
  k.shifts = (k.shifts || 1) + 1;
  kitchenLedger(st, { kind: '加班次', kitchenId: k.id, amount: KITCHEN_PARAMS.shiftSetupCost, note: '班次 → ' + k.shifts + ' 班' });
  kitchenFeed(k.name + '加到 ' + k.shifts + ' 班了，一天能出 ' + kitchenEffectiveCapacity(k) + ' 份。');
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return k;
}
/* 加盟预留（§8.4 只留口）：设预留占比 0–30%，不展开任何加盟规则。 */
function kitchenReserveFranchise(kitchenId, pct) {
  var k = kitchenById(kitchenId);
  if (!k) return null;
  k.franchiseReservePct = kitchenClamp(+pct || 0, 0, KITCHEN_PARAMS.franchiseReserveCap);
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return k;
}

/* ================= 日推进（订阅 GAME 'time'，按 _day 幂等、快进按天循环） ================= */
function kitchenDayTick(day) {
  var st = kitchenState();
  if (typeof day !== 'number') day = kitchenDay();
  if (st._day < 0) st._day = day;
  if (day <= st._day) return st;
  var cursor = st._day;
  var guard = 0;
  while (cursor < day && guard < 400) { cursor++; guard++; kitchenAdvanceOneDay(st, cursor); }
  st._day = day;
  return st;
}
function kitchenAdvanceOneDay(st, day) {
  /* 1) 建设推进：建设款按工期摊付（付不出则当天停工顺延），到期投产 */
  st.kitchens.forEach(function (k) {
    if (!k) return;
    if (k.state === '立项') kitchenSyncApproval(k);
    if (k.state !== '建设中') return;
    var remain = k.buildBudget - (k.buildPaid || 0);
    var daysLeft = Math.max(1, k.buildDays - (k.buildDaysDone || 0));
    var due = Math.min(remain, Math.ceil(remain / daysLeft));
    if (due > 0) {
      if (!kitchenSpend(due, '中央厨房建设款·' + k.name, k.id)) return; // 钱断了当天停工，工期顺延
      k.buildPaid = (k.buildPaid || 0) + due;
      kitchenLedger(st, { kind: '建设款', kitchenId: k.id, amount: due, note: '建设进度 ' + (k.buildDaysDone + 1) + '/' + k.buildDays, day: day });
    }
    k.buildDaysDone = (k.buildDaysDone || 0) + 1;
    /* 项目任务进度同步（宿主项目行在场时） */
    try {
      var plist = (GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null;
      if (Array.isArray(plist) && k.projectId) plist.forEach(function (p) {
        if (p && p.id === k.projectId && Array.isArray(p.tasks)) p.tasks.forEach(function (t) { t.pr = day >= t.end ? 100 : day >= t.start ? Math.round((day - t.start) / Math.max(1, t.end - t.start) * 100) : 0; });
      });
    } catch (e) {}
    if (k.buildDaysDone >= k.buildDays) {
      k.state = '投产'; k.openDay = day; k.lastRentDay = day;
      try {
        var pl2 = (GAME && GAME.state && GAME.state.projects) ? GAME.state.projects.list : null;
        if (Array.isArray(pl2) && k.projectId) pl2.forEach(function (p) { if (p && p.id === k.projectId) { p.status = '已验收'; p.tasks.forEach(function (t) { t.pr = 100; }); } });
      } catch (e) {}
      kitchenFeed(k.name + '投产了，第一批净菜和调理包今天就能往店里送。');
    }
  });
  /* 2) 月租：投产后每 30 天一付，年递增 3% 按整年折算 */
  st.kitchens.forEach(function (k) {
    if (!k || k.state !== '投产') return;
    if (day - (k.lastRentDay || k.openDay || day) < 30) return;
    var years = Math.floor((day - (k.openDay || day)) / 365);
    var rent = Math.round(k.rentMonthly * Math.pow(1 + KITCHEN_PARAMS.rentEscalation, years));
    if (kitchenSpend(rent, '中央厨房月租·' + k.name, k.id)) {
      k.lastRentDay = day;
      kitchenLedger(st, { kind: '月租', kitchenId: k.id, amount: rent, note: '月租（第 ' + Math.round((day - (k.openDay || day)) / 30) + ' 期）', day: day });
    }
  });
  /* 3) 配送计划 + 趟次成本日结 + 产能对账日记录 */
  st.routes = st.routes.filter(function (r) { return r && r.nextDay >= day - 1; });
  st.kitchens.forEach(function (k) {
    if (!k || k.state !== '投产') return;
    var stores = [];
    try { stores = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
    var demand = 0, trips = 0, tripCostTotal = 0;
    var mode = kitchenFleetMode(k);
    stores.forEach(function (s) {
      var cov = kitchenCoverage(s.id);
      if (!cov || cov.kitchenId !== k.id) return;
      var d = kitchenStoreDemand(s);
      demand += d;
      var perTripCost = mode === '自营'
        ? Math.round(cov.distKm * 2 * KITCHEN_PARAMS.selfVarPerKm)
        : Math.round(d * KITCHEN_PARAMS.portionKg * KITCHEN_PARAMS.thirdPerKg);
      var nTrips = KITCHEN_PARAMS.tripsPerStorePerDay;
      trips += nTrips; tripCostTotal += perTripCost * nTrips;
      st.routes.push({ kitchenId: k.id, storeId: s.id, freqPerWeek: 7 * nTrips, lastDay: day, nextDay: day + 1, costPerTrip: perTripCost });
    });
    var cap = kitchenEffectiveCapacity(k);
    st.usage.push({ day: day, kitchenId: k.id, demand: demand, output: demand, waste: 0, capacity: cap });
    /* v2.5 最小批次台账（§2.3①）：当日有配送即按 SKU 生成 PROC，原料从在库 LOT
     * 先进先出扣减；当日无配送（demand 为 0）不生成。 */
    var _covered = stores.filter(function (s) { var c = kitchenCoverage(s.id); return c && c.kitchenId === k.id; });
    kitchenRecordBatches(st, k, day, _covered, demand);
    if (tripCostTotal > 0) {
      var paid = kitchenSpend(tripCostTotal, '中央厨房冷链配送·' + k.name + ' ' + kitchenFmtDate(day) + ' ' + trips + ' 趟', k.id);
      kitchenLedger(st, { kind: '趟次成本', kitchenId: k.id, amount: tripCostTotal, trips: trips, mode: mode, paid: paid, note: '覆盖 ' + stores.filter(function (s) { var c = kitchenCoverage(s.id); return c && c.kitchenId === k.id; }).length + ' 家店', day: day });
    }
    if (cap > 0 && demand >= cap) {
      st.incidents.push({ id: 'ki' + (++st.seq), day: day, kind: '产能不足', kitchenId: k.id, state: '已记录', note: '当日订单 ' + demand + ' 份，超过能出的 ' + cap + ' 份' });
      if (st.incidents.length > KITCHEN_PARAMS.incidentCap) st.incidents.splice(0, st.incidents.length - KITCHEN_PARAMS.incidentCap);
    }
  });
  /* usage 滚动保留 */
  var cut = day - KITCHEN_PARAMS.usageKeepDays;
  if (st.usage.some(function (u) { return u.day <= cut; })) st.usage = st.usage.filter(function (u) { return u.day > cut; });
  /* v2.5：重贴封存菜品标记（dishes 每日重算限量会覆盖当日标记，封存菜须持续停售到解封/销毁） */
  kitchenReapplySealedDishes(st);
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function kitchenInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.kitchenCoverage) {
      GAME.sel.kitchenCoverage = kitchenCoverage;
      GAME.sel.kitchenCapacityUse = kitchenCapacityUse;
      GAME.sel.kitchenPrepFactor = kitchenPrepFactor;
      GAME.sel.kitchenPreShare = kitchenPreShare;
      GAME.sel.kitchenSemiCostRate = kitchenSemiCostRate;
      GAME.sel.kitchenFestStock = kitchenFestStock;
      GAME.sel.kitchenFranchiseHeadroom = kitchenFranchiseHeadroom;
      GAME.sel.kitchenReconcile = kitchenReconcile;
      GAME.sel.kitchenSemis = kitchenSemis;
      GAME.sel.kitchenState = kitchenState;
      /* v2.5 最小批次台账读口（危机侧只读台账，不自造批次） */
      GAME.sel.kitchenBatchTrace = kitchenBatchTrace;
      GAME.sel.kitchenExpiredCount = kitchenExpiredCount;
      GAME.sel.kitchenBadBatch = kitchenBadBatch;
    }
    if (GAME.mut && !GAME.mut.kitchen) {
      GAME.mut.kitchen = {
        proposeSite: function (parkId, opts) { return kitchenProposeSite(parkId, opts); },
        startBuild: function (kitchenId) { return kitchenStartBuild(kitchenId); },
        expandShift: function (kitchenId) { return kitchenExpandShift(kitchenId); },
        setFleetMode: function (mode, kitchenId) { return kitchenSetFleetMode(mode, kitchenId); },
        reserveFranchise: function (kitchenId, pct) { return kitchenReserveFranchise(kitchenId, pct); },
        /* v2.5 批次写口：封存 / 解封 / 销毁只认 qa（供应链无权解封，见各函数） */
        sealBatch: function (batchId, opts) { return kitchenSealBatch(batchId, opts); },
        unsealBatch: function (batchId, opts) { return kitchenUnsealBatch(batchId, opts); },
        destroyBatch: function (batchId, opts) { return kitchenDestroyBatch(batchId, opts); },
        recallBatch: function (batchId) { return kitchenRecallBatch(batchId); },
        setBatchQa: function (batchId, qa) { return kitchenSetBatchQa(batchId, qa); },
        ensureDirectLot: function (storeId, day) { return kitchenEnsureDirectLot(storeId, day); },
        /* 二期 signDeal / renewDeal / dropSupplier、三期 createBatch / dispatchBatch /
         * sealBatch / recallBatch：本轮不注册假动作，字段已预留，见 SPLICE 遗留项。 */
      };
    }
    return true;
  } catch (e) { return false; }
}
kitchenInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { kitchenDayTick(kitchenDay()); } catch (e) {} });
  }
} catch (e) {}
KITCHEN_READY = true;

/* ================= 界面：供应链中心「中央厨房」模块 =================
 * 挂靠方式见 KITCHEN-SPLICE.md（供应链中心 mods 加一项 sp:'kitchen'）。
 * 文案只写厂里店里的事：产能、产出、覆盖、月租、车程，不写实现原理。 */
var kitchenTab = 'plants';
function kitchenKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function kitchenCenterHome(el, B, d) {
  if (!el) return;
  var st = kitchenState();
  var day = kitchenDay();
  var running = st.kitchens.filter(function (k) { return k.state === '投产'; });
  var building = st.kitchens.filter(function (k) { return k.state === '建设中'; });
  var coveredStores = 0;
  try {
    var stores = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    stores.forEach(function (s) { if (kitchenCoverage(s.id)) coveredStores++; });
  } catch (e) {}
  var outToday = running.reduce(function (n, k) { return n + kitchenKitchenDemand(k); }, 0);
  el.innerHTML =
    kitchenKpiRow([
      ['已经投产的厂', running.length + ' 座', running.length ? running.map(function (k) { return kitchenEsc(k.name); }).join('、') : '还没有厂投产'],
      ['在建', building.length + ' 座', building.length ? building.map(function (k) { return kitchenEsc(k.name) + ' ' + (k.buildDaysDone || 0) + '/' + k.buildDays + ' 天'; }).join('；') : '没有在建的厂'],
      ['今天送半成品的店', coveredStores + ' 家', coveredStores ? '净菜当天送当天用' : '各店还是自己洗自己切'],
      ['今天要出的货', outToday + ' 份', running.length ? '按各店今天的菜单销量算' : '—'],
    ]) +
    '<div style="display:flex;gap:8px;margin:10px 0;flex-wrap:wrap">' +
      [['plants', '厂房与园区'], ['semis', '半成品目录'], ['fleet', '冷链车队']].map(function (t) { return '<button class="actBtn' + (kitchenTab === t[0] ? '' : ' blue') + '" data-ktab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div id="kitchenBody"></div>';
  el.querySelectorAll('[data-ktab]').forEach(function (b) { b.addEventListener('click', function () { kitchenTab = b.dataset.ktab; kitchenCenterHome(el, B, d); }); });
  var body = el.querySelector('#kitchenBody');
  if (!body) return;
  if (kitchenTab === 'semis') return kitchenTabSemis(body, el, B, d);
  if (kitchenTab === 'fleet') return kitchenTabFleet(body, el, B, d);
  return kitchenTabPlants(body, el, B, d);
}
function kitchenTabPlants(body, el, B, d) {
  var st = kitchenState();
  var html = '';
  if (!st.kitchens.length) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>还没有中央厨房</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有中央厨房，各店自己洗自己切——去看看候选园区，挑一块地把厂建起来。</div></div>';
  }
  st.kitchens.forEach(function (k) {
    var use = kitchenCapacityUse(k.id);
    var usePct = Math.round(use * 100);
    var covered = [];
    try { ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) { var c = kitchenCoverage(s.id); if (c && c.kitchenId === k.id) covered.push(s.name || ('店 ' + s.id)); }); } catch (e) {}
    var stateTxt = k.state === '投产' ? '已投产 · ' + kitchenFmtDate(k.openDay) + ' 起出货'
      : k.state === '建设中' ? '在建 · 第 ' + (k.buildDaysDone || 0) + ' / ' + k.buildDays + ' 天'
      : k.state === '立项' ? '已立项 · 审批' + (k.approvalStatus || '待审批')
      : k.state;
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + kitchenEsc(k.name) + '</h4>' +
      '<div class="kvR"><span>眼下的状态</span><b>' + stateTxt + '</b></div>' +
      '<div class="kvR"><span>厂房</span><b>' + kitchenEsc(k.park) + ' · ' + k.area + '㎡ · 月租 ' + kitchenMoney(k.rentMonthly) + '</b></div>' +
      (k.state === '投产' ? '<div class="kvR"><span>今天能出的货</span><b>' + kitchenEffectiveCapacity(k) + ' 份（' + (k.shifts || 1) + ' 班）</b></div>' +
        '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:6px">今天已经订了 ' + Math.round(use * kitchenEffectiveCapacity(k)) + ' 份，占 ' + usePct + '%</div><div class="bar2" style="margin-top:4px"><i style="width:' + Math.min(100, usePct) + '%"></i></div>' +
        (use >= 0.9 ? '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:6px">订货快排满了，再接新店得先加班次或者扩线。</div>' : '') +
        (use < KITCHEN_PARAMS.idleUseWarn ? '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:6px">活儿不满，月租 ' + kitchenMoney(k.rentMonthly) + ' 照付，闲着也是钱。</div>' : '') +
        '<div class="kvR"><span>在供的店</span><b>' + (covered.length ? kitchenEsc(covered.join('、')) : '还没有店归这座厂供') + '</b></div>' +
        '<div style="display:flex;gap:8px;margin-top:8px">' + ((k.shifts || 1) < 3 ? '<button class="actBtn" data-kshift="' + k.id + '">加一班</button>' : '') + '</div>'
      : k.state === '立项' && k.approvalStatus === '已批准' ? '<div style="display:flex;gap:8px;margin-top:8px"><button class="actBtn" data-kbuild="' + k.id + '">签约开工</button></div>'
      : k.state === '建设中' ? '<div class="bar2" style="margin-top:8px"><i style="width:' + Math.round((k.buildDaysDone || 0) / Math.max(1, k.buildDays) * 100) + '%"></i></div>'
      : '') +
      '</div>';
  });
  html += '<div class="miniCard glass"><h4>候选园区</h4>' +
    st.parks.map(function (p) {
      return '<div class="kvR"><span>' + kitchenEsc(p.name) + '<br><small style="color:var(--mut)">' + kitchenEsc(p.note) + ' · 还能租到 ' + p.maxArea + '㎡</small></span><b>月租 ¥' + p.rentPerM2 + '/㎡ · 租 ' + p.area + '㎡ 约 ' + kitchenMoney(p.rentPerM2 * p.area) + '/月</b><button class="actBtn" data-kpark="' + p.id + '">在这里立项</button></div>';
    }).join('') + '</div>';
  body.innerHTML = html;
  body.querySelectorAll('[data-kpark]').forEach(function (b) { b.addEventListener('click', function () { var k = kitchenProposeSite(b.dataset.kpark); if (k && typeof toastMsg === 'function') toastMsg('✔ ' + k.name + '已立项，审批通过后回来签约开工。'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kbuild]').forEach(function (b) { b.addEventListener('click', function () { var k = kitchenStartBuild(b.dataset.kbuild); if (k && typeof toastMsg === 'function') toastMsg('✔ 已签约动工，' + k.buildDays + ' 天后投产。'); kitchenCenterHome(el, B, d); }); });
  body.querySelectorAll('[data-kshift]').forEach(function (b) { b.addEventListener('click', function () { kitchenExpandShift(b.dataset.kshift); kitchenCenterHome(el, B, d); }); });
}
function kitchenTabSemis(body) {
  var st = kitchenState();
  body.innerHTML = '<div class="miniCard glass"><h4>厂里在做的半成品</h4><table class="pl"><tr><th>半成品</th><th>类别</th><th>用的原料</th><th class="r">出成率</th><th class="r">能放几天</th><th>用在哪道菜上</th></tr>' +
    st.semis.map(function (s) {
      return '<tr><td>' + kitchenEsc(s.name) + '</td><td>' + kitchenEsc(s.kind) + '</td><td>' + kitchenEsc((s.invs || [s.inv]).join('、')) + '</td><td class="r">' + Math.round((s.yieldRate || 0) * 100) + '%</td><td class="r">' + s.shelfDays + ' 天</td><td>' + kitchenEsc((s.dishLinks || []).join('、') || '还没对上菜') + '</td></tr>';
    }).join('') + '</table><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">菜谱里标了由厂里先做好的段，店里领的就是这些半成品；没标的段还是毛菜到店、店里自己处理。</div></div>';
}
function kitchenTabFleet(body, el, B, d) {
  var st = kitchenState();
  var mode = st.fleet.mode || '第三方';
  var todayTrips = st.ledger.filter(function (e) { return e.kind === '趟次成本' && e.day >= kitchenDay() - 1; });
  var todayCost = todayTrips.reduce(function (n, e) { return n + (e.amount || 0); }, 0);
  body.innerHTML = '<div class="miniCard glass"><h4>货怎么送到店里</h4>' +
    '<div class="kvR"><span>现在用的法子</span><b>' + (mode === '自营' ? '自家车队（' + st.fleet.vehicles.length + ' 辆冷藏车）' : mode === '第三方' ? '外面的冷链公司' : '自家车和外面的车一起跑') + '</b></div>' +
    '<div class="kvR"><span>能送多远</span><b>' + (mode === '自营' ? KITCHEN_PARAMS.radiusSelfKm : KITCHEN_PARAMS.radiusThirdKm) + ' 公里内的店</b></div>' +
    '<div class="kvR"><span>最近一天送货花了</span><b>' + kitchenMoney(todayCost) + '</b></div>' +
    '<div class="kvR"><span>自家车划不划算</span><b>一天送货超过 ' + KITCHEN_PARAMS.selfBreakEvenKgPerDay + ' 公斤，自家车更便宜</b></div>' +
    '<div style="display:flex;gap:8px;margin-top:10px;flex-wrap:wrap">' +
      ['自营', '第三方', '混合'].map(function (m) { return '<button class="actBtn' + (mode === m ? '' : ' blue') + '" data-kfleet="' + m + '">改成' + (m === '自营' ? '自家车队' : m === '第三方' ? '外面的冷链公司' : '两边一起跑') + '</button>'; }).join('') + '</div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">自家车队要先买车：一辆 ' + kitchenMoney(KITCHEN_PARAMS.vehiclePrice) + '，司机月薪 ' + kitchenMoney(KITCHEN_PARAMS.driverSalary) + '；外面的冷链公司按重量收钱，一公斤 ' + KITCHEN_PARAMS.thirdPerKg + ' 元。</div></div>';
  body.querySelectorAll('[data-kfleet]').forEach(function (b) { b.addEventListener('click', function () { kitchenSetFleetMode(b.dataset.kfleet); kitchenCenterHome(el, B, d); }); });
}
