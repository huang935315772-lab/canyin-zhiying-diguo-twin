/* ================= 配送核心系统 · 个体订单（sandbox/delivery.js） =================
 * 第 ② 步：门店自提 + 即时配送的个体订单系统，接进 SIM，不另起一套模拟。
 *
 * 数据：只读 GAME 中央仓（sandbox/store.js）。状态在 GAME.state.delivery：
 *   orders[] / riders[] / providers[] / zones[] / ledger[] / stats
 * （字段名是与地图、UI 工人的契约，不改名；下划线开头的字段是模块内
 *  部计时/随机数状态，不进契约）。
 * 派生指标走 GAME.sel.delivery*（薄代理，见 store.js）；写操作走
 * GAME.mut.delivery.*（委托到这里的 deliv* 函数）；现金进出全部走
 * GAME.mut.money.spend / earn。
 *
 * 与 SIM 的关系（唯一来源，不双算）：
 *   · 聚合门店的 30% 外卖分流不再直接结账：_flowStep 每步算出的外卖单
 *     数经 delivFromFlow() 变成个体订单，订单走完流程签收后才计入
 *     SIM.today.deliv / orders / rev；delivery.js 未加载时 SIM 走旧聚
 *     合计数（旧测试沙箱行为不变）。
 *   · 旗舰店逐客明细同理：外卖顾客到结账时经 delivSignFromFlow() 变成
 *     一单已签收的个体订单再结算；未加载时走旧计数。
 *   · deliveryTick(min) 由 SIM._advance 每步调用；SIM.tick 暂停时不推进。
 *   · 日边界由 SIM._onDayBoundary 调 delivDayReset() 清今日计数。
 *
 * 订单 7 步：下单 → 接单 → 制作 → 调度 → 取餐 → 运输 → 签收。
 * 自提单（type 'pickup'）跳过调度 / 运输两步：制作完成 → 顾客到店取走。
 *
 * 费用（一单独立记账，全部走 GAME 资金）：
 *   顾客付配送费 fee（收入）＋菜品收入 amount（收入）
 *   － 第三方服务费 providerFee（支出，自营骑手为 0，人力已在工资里）
 *   － 企业补贴 subsidy（支出：高峰 / 天气差时给第三方骑手的单均激励）
 *   － 异常赔偿 compensation（支出）
 *   ＝ 毛利 profit。签收时现金变化精确等于
 *   amount + fee − providerFee − subsidy − compensation（测试对账）。
 *   菜品食材成本（38%）不在这里扣：签收时记进该店的当日食材累计，
 *   日结算 settleDay 里随食材成本一次扣（delivTakeFoodCost），
 *   既不重算菜品收入，也不漏食材成本。
 *
 * 时效：时效 = 距离 / 速度。v2.43 起优先读 DynCity 拥堵倍数
 *   （与地图预计同一口径，见 delivCongestion；高峰/天气/节假日
 *   已含在倍数里，不再叠旧折扣防双计）；DynCity 不在场时回退
 *   旧速度公式（高峰、SIM 天气系数、节假日）。施工 / 事故 / 封路
 *   （扫 SIM.queue 的事件标题）两种口径下都另算。
 *
 * 异常率有依据，不纯随机：骑手评分低 / 高峰 / 天气差时更高
 * （见 delivAnomalyChance；每种异常的发生、处理与后果见 _delivAnomaly）。
 *
 * 因果链（出餐慢 → 骑手等待 → 超时 → 差评 → 复购率降 → 营收降）：
 *   出餐时间由厨房产能算出（厨师并行数、排队单数），出餐慢真实拖后
 *   取餐与签收；总耗时超预计送达即超时；超时 / 差评扣门店健康
 *   （SIM 客流系数读健康，健康降则以后客流降）与复购率
 *   （stats.repurchase，起点 41，即营销页「复购率 41%」的数值来源；
 *   以前它只是写死的文案，没有数值状态）；复购率降则以后外卖
 *   需求率（delivDemandFactor）降，单量与营收跟着降。
 *   骑手运力不足时订单承接能力下降：排队 → 拒单 → 转第三方加价。
 *
 * 本文件不碰 DOM，可在浏览器与 node:vm 测试沙箱里直接加载。
 * 确定性随机数：delivSetSeed(s) 后同一种子跑出相同的异常与距离；
 * 默认种子下与 SIM 旧随机流互不干扰（各用各的种子状态）。
 *
 * v2.47 骑手运力调度：运力排班三档（照常排班零变化 / 跨店支援：
 * 同城别家店的自家骑手也能接单 / 高峰增援：每店多一位增援骑手），
 * 后两档每天按店真扣钱，扣不起自动退回照常排班。状态挂
 * GAME.state.delivery.capacity，旧档懒补齐默认照常。
 *
 * 就绪旗：函数声明会提升、var 初始化不会——SIM 的守卫只认 DELIV_READY，
 * 不认 typeof 函数名；否则启动补跑的 SIM.tick 可能在 delivery.js 的 var
 * 还没执行到赋值时就调进来，守卫放行却读到 undefined（实测教训）。
 */
var DELIV_READY = false;
function _delivRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function _delivClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _delivHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

var _drng = _delivRng(20261203);
var _drngSeed = 20261203;
function delivSetSeed(s) { _drngSeed = (s >>> 0) || 1; _drng = _delivRng(_drngSeed); return _drngSeed; }
function _drand() { return _drng(); }

/* ---- 常量：第三方运力（费用 / 时效 / 上限 / 评价分开算） ---- */
var DELIV_PROVIDERS = [
  { id: 'self', name: '自营骑手', feePerKm: 0, baseFee: 0, cap: 999, rating: 4.8 },
  { id: 'sf', name: '顺丰同城', feePerKm: 2.2, baseFee: 6, cap: 20, rating: 4.7 },
  { id: 'dada', name: '达达快送', feePerKm: 1.8, baseFee: 5, cap: 30, rating: 4.6 },
  { id: 'ss', name: '闪送', feePerKm: 2.6, baseFee: 8, cap: 15, rating: 4.8 },
];
/* 堂食菜品价目（聚合客流生成外卖单时用；与门店菜单同价位，单均 ¥33 左右） */
var DELIV_MENU = [
  ['招牌白切鸡', 38], ['豉汁蒸排骨', 32], ['干炒牛河', 28], ['老火靓汤', 18],
  ['白灼菜心', 16], ['蜜汁叉烧', 36], ['艇仔粥', 15], ['肠粉', 12],
];
var DELIV_RIDER_NAMES = ['陈志强', '李小龙', '王建军', '张伟杰', '刘洋帆', '赵子豪', '孙浩然', '周文斌', '郑天宇', '吴俊杰', '黄志远', '林家豪', '何伟明', '高翔宇', '罗俊峰', '梁国栋', '宋晓峰', '谢天成', '邓志豪', '冯嘉伟', '蔡文轩', '潘志强', '袁浩宇', '蒋天佑'];
var DELIV_BASE_SPEED_KMH = 25;   // 市区骑手基准速度 25 公里/小时
var DELIV_PEAK_HOURS = [11, 12, 17, 18, 19]; // 与 SIM 小时客流曲线的午市 / 晚市高峰一致
var DELIV_FOOD_RATE = 0.38;      // 菜品食材成本率，与 SIM.FOOD_COST_RATE 同数
/* 复购率锚点（RUN-7 定案，v1.8）：41%。
 * 起点 = 需求因子基准（41% 时因子恰为 1）= 各处展示初值，三者同一值，
 * 全表只认这一个锚点。顺畅经营时复购率会缓慢上行、忙乱时差评把它拉下来，
 * 41% 是起点与基准，不是吸收集点——不加人为回归，免得掩盖经营好坏的信号。 */
var DELIV_REPURCHASE_BASE = 41;
var DELIV_STATE_LABEL = { placed: '已下单', accepted: '已接单', cooking: '制作中', ready: '待取餐', dispatched: '已派单', picked: '已取餐', delivering: '配送中', signed: '已签收', cancelled: '已取消', lost: '已丢失' };
var DELIV_ANOMALY_LABEL = {
  rider_cancel: '骑手接单后取消', rider_late: '骑手迟到', cook_delay: '门店出餐延迟',
  address_wrong: '顾客地址错误', damaged: '商品损坏', refused: '顾客拒收',
  timeout: '配送超时', lost: '订单丢失',
  complaint: '顾客投诉',
};
var DELIV_ACTIVE_STATES = ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'];
/* v2.47 运力排班：每天每店花销。跨店支援让同城自家骑手互相补位；
 * 高峰增援每店多一位增援骑手（真进骑手池接单送单）。 */
var DELIV_CAPACITY_PLANS = {
  standard: { id: 'standard', label: '照常排班', costPerStoreDay: 0, note: '各店骑手只送自家店的单' },
  cross: { id: 'cross', label: '跨店支援', costPerStoreDay: 30, note: '同城哪家店忙，别家店骑手过去补位' },
  peak: { id: 'peak', label: '高峰增援', costPerStoreDay: 150, note: '每家店多一位增援骑手，饭点不怕单压着' },
};

/* ---- 时间：读 SIM 时钟，没有 SIM 时读 GAME ---- */
function delivNow() {
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return { day: SIM.day, min: SIM.min }; } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return { day: GAME.state.time.day, min: GAME.state.time.min }; } catch (e) {}
  return { day: 214, min: 630 };
}
function delivNowAbs() { var n = delivNow(); return n.day * 1440 + n.min; }
function delivHour() { return Math.floor(delivNow().min / 60) % 24; }
function delivIsPeak() { return DELIV_PEAK_HOURS.indexOf(delivHour()) >= 0; }

/* ---- 状态：GAME.state.delivery 唯一来源，懒种子 ---- */
function delivState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.delivery : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      orders: [], riders: [], providers: JSON.parse(JSON.stringify(DELIV_PROVIDERS)),
      zones: [], ledger: [],
      stats: { todayDeliv: 0, todayOnTime: 0, todayTimeout: 0, todayAnomaly: 0, todayProfit: 0, repurchase: DELIV_REPURCHASE_BASE },
      seq: 0, _day: delivNow().day, _foodByStore: {},
    };
    try { GAME.state.delivery = st; } catch (e) {}
  }
  if (!st.stats) st.stats = { todayDeliv: 0, todayOnTime: 0, todayTimeout: 0, todayAnomaly: 0, todayProfit: 0, repurchase: DELIV_REPURCHASE_BASE };
  if (typeof st.stats.repurchase !== 'number') st.stats.repurchase = DELIV_REPURCHASE_BASE;
  if (!st._foodByStore) st._foodByStore = {};
  /* v2.47 运力排班旧档懒补齐：默认照常排班，不花钱、不动骑手。 */
  if (!st.capacity || typeof st.capacity !== 'object') {
    st.capacity = { plan: 'standard', sinceDay: null, lastChargedDay: -1, paidTotal: 0, tempSeq: 0 };
  }
  if (!DELIV_CAPACITY_PLANS[st.capacity.plan]) st.capacity.plan = 'standard';
  if (typeof st.capacity.lastChargedDay !== 'number') st.capacity.lastChargedDay = -1;
  if (typeof st.capacity.paidTotal !== 'number') st.capacity.paidTotal = 0;
  if (typeof st.capacity.tempSeq !== 'number') st.capacity.tempSeq = 0;
  delivInstall();
  var storeCount = 0;
  try { storeCount = (GAME.state.stores && GAME.state.stores.list) ? GAME.state.stores.list.length : 0; } catch (e) {}
  if ((!st.riders || !st.riders.length || st._seedStoreCount !== storeCount) && typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) delivSeed(st);
  return st;
}
function delivSeed(st) {
  st = st || delivState();
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { stores = []; }
  /* 增量种子：只给还没有配送范围的门店补骑手与范围，已有骑手的状态
   * （行程、负载、评分）不动；第三方全市池只建一次。 */
  var haveZone = {};
  (st.zones || []).forEach(function (z) { haveZone[z.storeId] = true; });
  var haveThird = (st.riders || []).some(function (r) { return r.provider !== 'self'; });
  var n = (st.riders || []).length;
  var riders = st.riders || [], zones = st.zones || [];
  stores.forEach(function (s) {
    if (haveZone[s.id]) return;
    haveZone[s.id] = true;
    var staff = (typeof s.staff === 'number') ? s.staff : 10;
    var nSelf = Math.max(2, Math.round(staff * 0.2)); // 与 SIM 骑手池同口径：max(2, round(staff*0.2))
    var lng = (typeof s.lng === 'number') ? s.lng : 113.30, lat = (typeof s.lat === 'number') ? s.lat : 23.13;
    for (var i = 0; i < nSelf; i++) {
      var idx = n % DELIV_RIDER_NAMES.length;
      riders.push({
        id: 'r' + (n + 1), name: DELIV_RIDER_NAMES[idx], city: s.city || '广州', storeId: s.id,
        provider: 'self', lng: lng + ((n % 5) - 2) * 0.004, lat: lat + ((n % 3) - 1) * 0.004,
        status: 'idle', load: 0, orders: [], rating: 4.5 + ((_delivHash(s.id + ':' + i) % 5) / 10), trips: 0, onTime: 0,
      });
      n++;
    }
    zones.push({ storeId: s.id, radiusKm: 3 + (_delivHash(s.id) % 3), districts: [s.zone || s.city || '广州'] });
  });
  /* 第三方运力是全市池，不挂门店：顺丰 3 人 / 达达 4 人 / 闪送 2 人 */
  if (!haveThird) {
    [['sf', 3], ['dada', 4], ['ss', 2]].forEach(function (pp) {
      for (var j = 0; j < pp[1]; j++) {
        riders.push({
          id: 'r' + (n + 1), name: DELIV_RIDER_NAMES[n % DELIV_RIDER_NAMES.length] + '·' + pp[0], city: '广州', storeId: null,
          provider: pp[0], lng: 113.30 + ((n % 7) - 3) * 0.01, lat: 23.13 + ((n % 5) - 2) * 0.01,
          status: 'idle', load: 0, orders: [], rating: 4.5 + ((_delivHash(pp[0] + j) % 4) / 10), trips: 0, onTime: 0,
        });
        n++;
      }
    });
  }
  st.riders = riders;
  st.zones = zones;
  st._seedStoreCount = stores.length;
  return st;
}
/* 存档恢复后调用：骑手实时位置不存，恢复后重建为待命；进行中的订单
 * 重新挂回骑手身上（状态与负载一致），不丢单。 */
function delivRestore() {
  var st = delivState();
  /* v2.47 增援骑手只在高峰增援排班时留队；读档时排班已不是增援的，
   * 空闲增援直接退场，身上有单的送完这单再退（retiring）。 */
  if (st.capacity && st.capacity.plan === 'peak') delivAddTempRiders(st); // 增援缺员补齐（当天已付过排班费）
  if (!st.capacity || st.capacity.plan !== 'peak') {
    st.riders = (st.riders || []).filter(function (r) {
      if (!r.temp) return true;
      var busy = (st.orders || []).some(function (o) { return o.riderId === r.id && DELIV_ACTIVE_STATES.indexOf(o.state) >= 0; });
      if (busy) { r.retiring = true; return true; }
      return false;
    });
  }
  (st.riders || []).forEach(function (r) { r.status = (r.shift === '休息') ? 'off' : 'idle'; r.load = 0; r.orders = []; });
  (st.orders || []).forEach(function (o) {
    if (DELIV_ACTIVE_STATES.indexOf(o.state) < 0 || !o.riderId) return;
    var r = delivRiderById(o.riderId);
    if (!r) { o.riderId = null; o.provider = null; return; }
    r.load++;
    r.orders.push(o.id);
    r.status = (o.state === 'picked' || o.state === 'delivering') ? 'toCustomer' : 'toStore';
  });
  return st;
}
function delivStoreById(id) {
  var list = [];
  try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
  return null;
}
function delivOrderById(id) {
  var st = delivState();
  for (var i = 0; i < st.orders.length; i++) if (st.orders[i].id === id) return st.orders[i];
  return null;
}
function delivRiderById(id) {
  var st = delivState();
  for (var i = 0; i < st.riders.length; i++) if (st.riders[i].id === id) return st.riders[i];
  return null;
}
function delivProviderById(id) {
  var st = delivState();
  for (var i = 0; i < (st.providers || []).length; i++) if (st.providers[i].id === id) return st.providers[i];
  for (var j = 0; j < DELIV_PROVIDERS.length; j++) if (DELIV_PROVIDERS[j].id === id) return DELIV_PROVIDERS[j];
  return DELIV_PROVIDERS[0];
}
function delivOrdersByStore(storeId, activeOnly) {
  var st = delivState(), out = [];
  st.orders.forEach(function (o) {
    if (o.storeId !== storeId) return;
    if (activeOnly && DELIV_ACTIVE_STATES.indexOf(o.state) < 0) return;
    out.push(o);
  });
  return out;
}
/* 厨房产能：与 SIM._storeCfg 同口径（厨师数 = max(1, round(staff*0.3))，并行上限 = 厨师数 × 2） */
function delivKitchenCap(store) {
  var staff = (store && typeof store.staff === 'number') ? store.staff : 10;
  return Math.max(1, Math.round(staff * 0.3)) * 2;
}
function delivCookingCount(storeId) {
  var n = 0;
  delivState().orders.forEach(function (o) {
    if (o.storeId === storeId && (o.state === 'cooking' || o.state === 'accepted')) n++;
  });
  return n;
}
function delivProviderLoad(providerId) {
  var n = 0;
  delivState().orders.forEach(function (o) {
    if (o.provider === providerId && DELIV_ACTIVE_STATES.indexOf(o.state) >= 0) n++;
  });
  return n;
}

/* ---- 费用 ---- */
function delivFeeFor(distKm) { return _delivClamp(Math.round(5 + 1.5 * (distKm || 0)), 3, 15); }
function delivProviderFeeFor(providerId, distKm) {
  var p = delivProviderById(providerId);
  if (!p || p.id === 'self') return 0;
  return Math.round(p.baseFee + p.feePerKm * (distKm || 0));
}
/* 企业补贴：高峰或天气差（SIM 天气系数 <= 0.92，即小雨及以上；
 * v2.97 大盘同源后小雨 dine 正好 0.92，阈值含等号）时，
 * 给第三方骑手的单均激励 ¥3；自营骑手不另补（人力已在工资里）。 */
function delivSubsidyFor(providerId, day) {
  if (providerId === 'self') return 0;
  var badWx = false;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.weatherFactor === 'function') badWx = SIM.weatherFactor(day == null ? delivNow().day : day) <= 0.92; } catch (e) {}
  /* v2.96 任一门店城市赶上暴雨/寒潮/高温等极端天气，补贴照样发 */
  try {
    if (!badWx && typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxForecast === 'function' &&
        typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list)) {
      var _seen = {}, _day = day == null ? delivNow().day : day;
      GAME.state.stores.list.forEach(function (s) {
        var c = (s && s.city) || '广州';
        if (!_seen[c]) { _seen[c] = 1; if (['storm','fog','snow','heat','cold'].indexOf(DynCity.wxForecast(_day, { city: c })) >= 0) badWx = true; }
      });
    }
  } catch (e) {}
  return (delivIsPeak() || badWx) ? 3 : 0;
}

/* ---- 时效：距离 / 速度；速度由 SIM 已有系统调 ---- */
function delivWeatherFactor(day) {
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.weatherFactor === 'function') return SIM.weatherFactor(day); } catch (e) {}
  return 1;
}
/* SIM 待办事件里的施工 / 事故 / 封路会拖慢路况（扫 SIM.queue 的事件标题；
 * 没有这类事件时系数为 1，不凭空编系数）。 */
function delivEventSlowdown() {
  try {
    if (typeof SIM === 'undefined' || !SIM || !SIM.queue) return 1;
    for (var i = 0; i < SIM.queue.length; i++) {
      var t = (SIM.queue[i].label || '') + (SIM.queue[i].kind || '');
      if (t.indexOf('施工') >= 0 || t.indexOf('事故') >= 0 || t.indexOf('封路') >= 0 || t.indexOf('管制') >= 0) return 0.8;
    }
  } catch (e) {}
  return 1;
}
/* ---- v2.43 拥堵同口径：预计用时读 DynCity 的拥堵倍数 ----
 * 地图上「外卖预计用时约为平时的 X 倍」与配送本体用同一套数：
 * 拥堵指数（时段+门店客流+当天天气+节假日）→ deliveryTimeFactor，
 * 天气应对给骑手的补贴提速也含在倍数里。天气只认 DynCity.wxOfDay
 * 的唯一口径，与预警/结账/画面同源。
 * 不双计：拥堵倍数已经含了高峰、天气、节假日的拖慢，读到它时
 * 就不再叠 delivSpeedKmh 里的高峰/天气/节假日速度折扣，只保留
 * 施工/事故/封路（拥堵指数里没有这一项）。DynCity 不在场时整段
 * 回退旧速度公式，数字与以前一模一样。 */
function delivFlowRate() {
  /* 与地图 flowRate 同式：开业门店在店人数相对座位，平均成客流倍率 */
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list)) ? GAME.state.stores.list : [];
    var open = list.filter(function (st) { return st && st.status !== '停业整顿' && st.status !== '已关闭'; });
    if (open.length && typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var sum = 0, n = 0;
      open.slice(0, 12).forEach(function (st) {
        var f = SIM.flowState(st);
        if (f) { var inStore = (f.queue || 0) + (f.seated || 0) + (f.cooking || 0); sum += Math.min(2, Math.max(0.2, 0.35 + inStore / Math.max(20, (st.seats || 40) * 0.9))); n++; }
      });
      if (n) return sum / n;
    }
  } catch (e) {}
  return 1;
}
function delivCongestion(day, min, city) {
  try {
    if (typeof DynCity === 'undefined' || !DynCity ||
        typeof DynCity.congestionIndex !== 'function' ||
        typeof DynCity.deliveryTimeFactor !== 'function') return null;
    var d = (day == null ? delivNow().day : day);
    var h = (min == null) ? delivHour() : Math.floor(min / 60) % 24;
    var wx = null;
    if (typeof DynCity.wxForecast === 'function') wx = DynCity.wxForecast(d, city ? { city: city } : undefined);
    var holiday = false;
    try { holiday = (typeof SIM !== 'undefined' && SIM && typeof SIM.holidayFactor === 'function' && SIM.holidayFactor(d) > 1.1); } catch (e) {}
    var cong = DynCity.congestionIndex({ hour: h, flow: delivFlowRate(), weather: wx, holiday: holiday });
    var prep = 1;
    if (typeof DynCity.wxPrepFactors === 'function') prep = DynCity.wxPrepFactors(d).riderSpeedMul;
    var factor = DynCity.deliveryTimeFactor({ congestion: cong, prepSpeed: prep });
    if (!(factor > 0)) return null;
    return { congestion: cong, factor: factor, weather: wx };
  } catch (e) { return null; }
}
function delivSpeedKmh(day, min) {
  var h = (min == null) ? delivHour() : Math.floor(min / 60) % 24;
  var v = DELIV_BASE_SPEED_KMH;
  if (DELIV_PEAK_HOURS.indexOf(h) >= 0) v *= 0.75;                    // 早晚高峰慢
  var wf = delivWeatherFactor(day == null ? delivNow().day : day);
  if (wf < 0.8) v *= 0.7; else if (wf < 0.92) v *= 0.85;               // 暴雨 / 小雨路况慢
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.holidayFactor === 'function' && SIM.holidayFactor(day == null ? delivNow().day : day) > 1.1) v *= 0.85; // 节假日人流大
  } catch (e) {}
  v *= delivEventSlowdown();                                           // 施工 / 事故
  return Math.max(8, v);
}
/* 路上要花几分钟：下单时的预计送达、骑手到店、送到顾客手里，
 * 三处都走这里，拥堵时预计与实际一起变长，准时/超时按同一把
 * 尺子结，不会预计说一套、实际跑一套。 */
function delivTravelMin(distKm, day, min, city) {
  var cg = delivCongestion(day, min, city);
  if (cg) {
    return Math.max(3, Math.round((distKm || 0) / DELIV_BASE_SPEED_KMH * 60 * cg.factor / delivEventSlowdown()));
  }
  return Math.max(3, Math.round((distKm || 0) / delivSpeedKmh(day, min) * 60));
}
/* 复购因子：复购率 DELIV_REPURCHASE_BASE（41%）为基准 1；复购降则以后外卖需求率跟着降（营收联动）。 */
var DELIV_FACTOR_PARTS = { repurchase: 1, platExposure: 1, rivalPlatPromo: 1 };
function delivDemandFactor() {
  var st = delivState();
  var rep = (st.stats && typeof st.stats.repurchase === 'number') ? st.stats.repurchase : DELIV_REPURCHASE_BASE;
  var base = _delivClamp(rep / DELIV_REPURCHASE_BASE, 0.5, 1.2);
  var plat = 1, rival = 1;
  try {
    if (typeof PLATFORM_READY !== 'undefined' && PLATFORM_READY && typeof GAME !== 'undefined' && GAME.sel) {
      if (typeof GAME.sel.platExposureFactor === 'function') plat = GAME.sel.platExposureFactor();
      if (typeof GAME.sel.platRivalPromoFactor === 'function') rival = GAME.sel.platRivalPromoFactor();
    }
  } catch (e) { plat = 1; rival = 1; }
  DELIV_FACTOR_PARTS = { repurchase: base, platExposure: plat, rivalPlatPromo: rival };
  return base * plat * rival;
}

/* 台账求和（分列，RUN-7 定案口径）：收入 = 已签收单的菜品 + 顾客配送费
 * （取消 / 丢失的单没收到钱，收入为 0，只剩已发生的成本）；成本 = 第三方
 * 费 + 补贴 + 赔偿；恒等式：收入 − 成本 = 毛利（每条台账都满足，求和后
 * 也满足；见属性测试）。三处求和（本文件、delivery-ui 费用结算、
 * delivery-center 费用结算 / 按日 / 按店汇总）共用本函数，不许各算一套。 */
function delivLedgerSum(list) {
  var t = { count: 0, amount: 0, fee: 0, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 };
  (list || []).forEach(function (l) {
    t.count++;
    var received = (l.state !== 'cancelled' && l.state !== 'lost');
    if (received) { t.amount += l.amount || 0; t.fee += l.fee || 0; }
    t.providerFee += l.providerFee || 0; t.subsidy += l.subsidy || 0; t.compensation += l.compensation || 0;
    t.total += l.total || 0; t.profit += l.profit || 0;
  });
  t.income = t.amount + t.fee;
  t.costs = t.providerFee + t.subsidy + t.compensation;
  t.balanced = (t.income - t.costs === t.profit);
  return t;
}
/* ---- 下单 ---- */
function delivPlaceOrder(opts) {
  opts = opts || {};
  var st = delivState();
  var store = delivStoreById(opts.storeId);
  if (!store) return null;
  var now = delivNow();
  var type = (opts.type === 'pickup') ? 'pickup' : 'delivery';
  var items = Array.isArray(opts.items) && opts.items.length ? opts.items : null;
  if (!items) {
    var nIt = 1 + Math.floor(_drand() * 2);
    items = [];
    for (var k = 0; k < nIt; k++) { var d = DELIV_MENU[Math.floor(_drand() * DELIV_MENU.length)]; items.push({ name: d[0], price: d[1], qty: 1 }); }
  }
  var amount = (typeof opts.amount === 'number') ? Math.max(1, Math.round(opts.amount)) : items.reduce(function (s, it) { return s + (it.price || 0) * (it.qty || 1); }, 0);
  var distKm = (type === 'pickup') ? 0 : ((typeof opts.distKm === 'number') ? Math.max(0.5, +opts.distKm.toFixed(1)) : Math.round((1 + _drand() * 3.5) * 10) / 10);
  var fee = (type === 'pickup') ? 0 : delivFeeFor(distKm);
  var slng = (typeof store.lng === 'number') ? store.lng : 113.30, slat = (typeof store.lat === 'number') ? store.lat : 23.13;
  var addr = opts.address || { lng: +(slng + (distKm * 0.008)).toFixed(4), lat: +(slat + (distKm * 0.005)).toFixed(4), district: (opts.district || store.zone || store.city || '广州') }; /* 兜底不再写死「天河区」：无商圈名的店按所在城市记，跨城订单不再错标广州某区 */
  /* 制作预估（SPEC §7.2 B）：有 emp3 时按当班厨师平均 cookMin 估（kitchenPrepFactor
   * 已含在内，不再重乘）；无 emp3 时回退旧公式 8 + min(10, 在制×2) 再乘因子。 */
  var cookEst, _emp3Est = false;
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3State === 'function' && typeof emp3CookMinFor === 'function' && typeof emp3KitchenPrepF === 'function') {
    try {
      var _e3s = emp3State();
      var _chefs = (_e3s && _e3s.staff) ? _e3s.staff[store.id] : null;
      if (_chefs && _chefs.length) {
        var _cs = 0, _cn = 0;
        for (var _ci = 0; _ci < _chefs.length; _ci++) {
          if (_chefs[_ci].role === 'chef' && _chefs[_ci].state !== 'resting') { _cs += emp3CookMinFor(_chefs[_ci], emp3KitchenPrepF(store.id)); _cn++; }
        }
        if (_cn > 0) { cookEst = Math.round(_cs / _cn * 10) / 10; _emp3Est = true; }
      }
    } catch (e) {}
  }
  if (!_emp3Est) {
    cookEst = 8 + Math.min(10, delivCookingCount(store.id) * 2); // 制作预估：8 分钟起，排队越长越久
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') { try { cookEst = Math.max(1, Math.round(cookEst * GAME.sel.kitchenPrepFactor(store.id))); } catch (e) {} }
  }
  var travelEst = (type === 'pickup') ? 0 : delivTravelMin(distKm, now.day, now.min, store.city) + delivTravelMin(distKm * 0.6, now.day, now.min, store.city);
  var etaMin = (type === 'pickup') ? cookEst + 5 : cookEst + travelEst + 5;
  var _cg = (type === 'pickup') ? null : delivCongestion(now.day, now.min, store.city);
  st.seq++;
  var o = {
    id: 'D' + (st.seq), storeId: store.id, city: store.city || opts.city || '广州',
    type: type, items: items, amount: amount, fee: fee,
    address: addr, distKm: distKm, etaMin: etaMin,
    state: 'placed', timeline: { placed: delivNowAbs(), accepted: null, cooked: null, dispatched: null, picked: null, delivering: null, signed: null },
    riderId: null, provider: null,
    cost: { fee: fee, providerFee: 0, subsidy: 0, compensation: 0, total: 0, profit: 0 },
    rating: null, anomaly: null,
    _t: 0, _cookMin: cookEst, _waitMin: 0, _riderWait: 0, _timeoutFlag: false, _escalated: 0,
    _congestion: _cg ? _cg.congestion : null, _etaFactor: _cg ? _cg.factor : 1,
    _emp3Cook: false, _emp3OrderAbs: null, _emp3ChefId: null, _emp3CookMin: null, _emp3AssignAbs: null, _emp3QueueWaitMin: 0, _emp3Reassigned: false,
  };
  st.orders.push(o);
  if (st.orders.length > 400) { // 订单表只留最近 400 单（台账 ledger 另存，不丢账）
    for (var i = 0; i < st.orders.length && st.orders.length > 400; i++) {
      if (DELIV_ACTIVE_STATES.indexOf(st.orders[i].state) < 0) { st.orders.splice(i, 1); i--; }
    }
  }
  return o;
}
/* 接单：查营业状态（7:00–22:00）、厨房产能、订单队列；忙时排队，排队超 15 分钟拒单。 */
function delivAcceptOrder(id) {
  var o = delivOrderById(id);
  if (!o || o.state !== 'placed') return false;
  var h = delivHour();
  if (h < 7 || h >= 22) return false; // 未到营业时间，接不了
  var store = delivStoreById(o.storeId);
  if (!store) return false;
  if (delivCookingCount(o.storeId) >= delivKitchenCap(store)) return false; // 厨房满了，继续排队
  /* 阶段 3：先派厨师（厨师池与堂食共用；无厨师可用时继续排队，不改订单状态）。
   * 派单成功则 o._cookMin 已由厨师公式算定（含 kitchenPrepFactor 一次），跳过本地重算。 */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3AssignDelivCook === 'function') {
    if (typeof o._emp3OrderAbs !== 'number') o._emp3OrderAbs = o.timeline.placed;
    var _emp3a = null;
    try { _emp3a = emp3AssignDelivCook(o); } catch (e) { _emp3a = null; }
    if (!_emp3a) return false;
  }
  o.state = 'accepted';
  o.timeline.accepted = delivNowAbs();
  if (!o._emp3Cook) {
    o._cookMin = 8 + Math.min(10, delivCookingCount(o.storeId) * 2);
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') { try { o._cookMin = Math.max(1, Math.round(o._cookMin * GAME.sel.kitchenPrepFactor(o.storeId))); } catch (e) {} }
  }
  o._t = o._cookMin;
  o.state = 'cooking';
  return true;
}
/* 智能派单：最近距离优先、预计送达优先、骑手当前负载优先、
 * 同方向多单顺路合并（同区且负载 < 3 时优先拼一趟）、高峰期动态
 * 调度（自营骑手全忙时加派第三方运力）。返回骑手或 null。 */
function delivAssignRider(order, excludeRiderId) {
  var st = delivState();
  var cands = [];
  st.riders.forEach(function (r) {
    if (r.city !== order.city) return; /* v2.4：骑手只跑本城——广州第三方池不再跨城接单（旧规则把广州骑手当万能，深圳/成都的单会被广州骑手接走）；外地城市靠各店自营骑手 */
    if (r.id === excludeRiderId) return;
    if (r.status !== 'idle' && !(r.load > 0 && r.load < 3)) return; // 满载（3 单）不派
    /* 自营骑手只跑本店；v2.47 跨店支援排班时同城别家店的自家骑手
     * 也能补位（到店路程更远，派单顺位在本店骑手之后、第三方之前）。 */
    var crossOk = st.capacity && st.capacity.plan === 'cross';
    if (r.provider === 'self' && r.storeId !== order.storeId && r.storeId !== null && !crossOk) return;
    var p = delivProviderById(r.provider);
    if (r.provider !== 'self' && delivProviderLoad(r.provider) >= p.cap) return; // 第三方运力到上限
    var sameDir = r.orders.some(function (oid) { var oo = delivOrderById(oid); return oo && oo.address && oo.address.district === order.address.district; });
    var dist = (r.storeId === order.storeId) ? 0.5 : (r.provider === 'self' ? (r.storeId === null ? 1.5 : 2.0) : 2.5); // 骑手到店距离：本店最近，跨店次之，第三方最远
    var score = dist * 2 + r.load * 5 + (r.provider !== 'self' ? 3 : 0) + (5 - (r.rating || 4.5)) * 2 - (sameDir ? 4 : 0); // 顺路合并减分（优先拼单）
    cands.push({ r: r, score: score, sameDir: sameDir });
  });
  if (!cands.length) return null;
  cands.sort(function (a, b) { return a.score - b.score; });
  var pick = cands[0].r;
  order.riderId = pick.id;
  order.provider = pick.provider;
  order.cost.providerFee = delivProviderFeeFor(pick.provider, order.distKm);
  order.cost.subsidy = delivSubsidyFor(pick.provider, delivNow().day);
  pick.load++;
  pick.orders.push(order.id);
  pick.status = 'toStore';
  return pick;
}
/* 调度（手动入口）：给待取餐的订单派骑手。 */
function delivDispatchOrder(id, riderId) {
  var o = delivOrderById(id);
  if (!o || o.state !== 'ready') return null;
  var r = null;
  if (riderId) {
    r = delivRiderById(riderId);
    if (!r || r.load >= 3) return null;
    o.riderId = r.id; o.provider = r.provider;
    o.cost.providerFee = delivProviderFeeFor(r.provider, o.distKm);
    o.cost.subsidy = delivSubsidyFor(r.provider, delivNow().day);
    r.load++; r.orders.push(o.id); r.status = 'toStore';
  } else {
    r = delivAssignRider(o);
    if (!r) return null;
  }
  o.state = 'dispatched';
  o.timeline.dispatched = delivNowAbs();
  var now = delivNow();
  o._t = delivTravelMin(o.distKm * 0.6, now.day, now.min, o.city); // 骑手到店路程
  /* 骑手迟到：在派单时一次判定（评分低 / 高峰更容易）：迟到 6 分钟到店，
   * 预计送达跟着延后 8 分钟；到店后不再重复判定。 */
  if (!o.anomaly && _drand() < delivAnomalyChance(o, 'rider_late')) { _delivAnomaly(o, 'rider_late'); o._t += 6; }
  return r;
}
/* 取餐：骑手到店核对后取走。 */
function delivPickupOrder(id) {
  var o = delivOrderById(id);
  if (!o || o.state !== 'dispatched') return false;
  o.state = 'picked';
  o.timeline.picked = delivNowAbs();
  var r = delivRiderById(o.riderId);
  if (r) r.status = 'toCustomer';
  var now = delivNow();
  o._t = delivTravelMin(o.distKm, now.day, now.min, o.city); // 送到顾客手里
  /* 取餐时 roll 商品损坏：评分低的骑手 / 高峰更容易出问题 */
  if (_drand() < delivAnomalyChance(o, 'damaged')) _delivAnomaly(o, 'damaged');
  return true;
}
/* 改派：释放原骑手，换一个（超时未取 / 骑手取消时自动调用，也可手动）。 */
function delivReassignOrder(id) {
  var o = delivOrderById(id);
  if (!o || ['dispatched', 'picked'].indexOf(o.state) < 0) return null;
  var oldId = o.riderId;
  var old = delivRiderById(oldId);
  if (old) { old.load = Math.max(0, old.load - 1); old.orders = old.orders.filter(function (x) { return x !== o.id; }); if (old.load === 0) old.status = 'idle'; }
  o.riderId = null; o.provider = null;
  o._escalated++;
  var r = delivAssignRider(o, oldId);
  if (!r) { o.riderId = oldId; o.provider = old ? old.provider : null; if (old) { old.load++; old.orders.push(o.id); old.status = 'toStore'; } return null; }
  var now2 = delivNow();
  o._t = delivTravelMin(o.distKm * 0.6, now2.day, now2.min, o.city); // 新骑手重新算到店路程
  if (o.state === 'picked') { o.state = 'dispatched'; }
  return r;
}

/* ---- 异常：发生、处理与后果 ---- */
/* 异常率有依据：骑手评分低 / 高峰 / 天气差时更高；超时与出餐延迟
 * 由实际耗时判定，不 roll。返回 0–0.5 的概率。 */
function delivAnomalyChance(order, kind) {
  var base = { rider_cancel: 0.03, rider_late: 0.05, cook_delay: 0.04, address_wrong: 0.02, damaged: 0.02, refused: 0.015, timeout: 0, lost: 0.005 }[kind] || 0;
  var mult = 1;
  var r = order && order.riderId ? delivRiderById(order.riderId) : null;
  if (r && (r.rating || 5) < 4.5) mult *= 2;               // 评分低的骑手更容易出问题
  if (delivIsPeak()) mult *= 1.5;                          // 高峰
  /* v2.96 天气差按订单所在城市的实际天气算超时风险（暴雨约 +60%、
   * 寒潮约 +35%、高温约 +10%）；读不到时回退旧的大盘天气档。 */
  var _wxTimeout = null;
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxForecast === 'function' && typeof DynCity.wxOpsFactors === 'function') {
      _wxTimeout = DynCity.wxOpsFactors(DynCity.wxForecast(delivNow().day, order && order.city ? { city: order.city } : undefined)).timeout;
    }
  } catch (e) {}
  if (_wxTimeout != null && isFinite(_wxTimeout)) mult *= _wxTimeout;
  else if (delivWeatherFactor(delivNow().day) < 0.92) mult *= 1.5; // 天气差
  if (order && order._cookMin >= 15) mult *= 1.5;          // 出餐慢连带
  return Math.min(0.5, base * mult);
}
function _delivFeed(text) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') { SIM.say('运营管理中心', '配送调度', text, '经营'); return; }
  } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.log === 'function') SIM.log('配送', text); } catch (e) {}
}
function _delivAnomaly(order, type, opts) {
  opts = opts || {};
  if (!order) return false;
  /* 超时是后果（可叠加在其他异常之上）：只记一次，赔付与升级照常执行，
   * 不覆盖已记的主异常类型；其他异常一单一记。 */
  if (type === 'timeout') {
    if (order._timeoutFlag) return false;
    order._timeoutFlag = true;
    /* v2.81 因果：老板在自动超时（超预计 10 分钟）之前亲手提前认账
     * 升级的，记下这一笔。补偿还是同一笔 ¥10、只记一次（单一出口，
     * 签收结算时扣）；好处在签收评分——顾客先收到致歉与补偿，气消
     * 一些，异常那一分不再扣（迟到那一分照扣，封顶只免一分）。
     * 等自动超时才处理的没有这个好处；没人动手时一切照旧。 */
    if (opts.manualEarly) order._timeoutManualEarly = true;
    var st0 = delivState();
    st0.stats.todayTimeout++;
    order.cost.compensation += 10; // 超时赔付 ¥10 券（签收时从现金扣）
    var timeoutHandled281 = opts.manualEarly
      ? '配送超时，老板提前认账升级处理并补偿顾客 ¥10，顾客气消一些'
      : '配送超时，已升级处理';
    if (!order.anomaly) { order.anomaly = { type: type, at: delivNowAbs(), handled: timeoutHandled281 }; st0.stats.todayAnomaly++; }
    else order.anomaly.handled += '；' + timeoutHandled281;
    if (['placed', 'ready', 'dispatched'].indexOf(order.state) >= 0) delivReassignOrder(order.id); // 未取走的改派
    _delivFeed(order.id + ' 配送超时，已升级处理并补偿顾客 ¥10');
    // v1.6 沉浸感 #9：超时单调度主管当面递到面前（只入队，不改异常逻辑）
    try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immDeliveryAlert === 'function') immDeliveryAlert(order.id); } catch (e) {}
    return true;
  }
  if (order.anomaly) return false; // 一单只记一次主异常（后果不叠加）
  order.anomaly = { type: type, at: delivNowAbs(), handled: '' };
  var st = delivState();
  st.stats.todayAnomaly++;
  var r = order.riderId ? delivRiderById(order.riderId) : null;
  if (type === 'rider_cancel') {
    order.anomaly.handled = '已改派另一位骑手';
    if (r) { r.rating = Math.max(1, (r.rating || 5) - 0.2); }
    delivReassignOrder(order.id);
    _delivFeed('骑手取消接单，' + order.id + ' 已改派另一位骑手');
  } else if (type === 'rider_late') {
    order.anomaly.handled = '骑手迟到，已延后预计送达';
    order.etaMin += 8;
    if (r) r.rating = Math.max(1, (r.rating || 5) - 0.1);
    _delivFeed('骑手到店迟到，' + order.id + ' 预计送达延后 8 分钟');
  } else if (type === 'cook_delay') {
    order.anomaly.handled = '厨房正在赶做，已延后预计送达';
    order.etaMin += 8;
    _delivFeed(order.id + ' 出餐慢，厨房正在赶做，预计送达延后 8 分钟');
  } else if (type === 'address_wrong') {
    order.anomaly.handled = '地址有误，已联系顾客确认';
    order.etaMin += 8;
    if (opts.refund) { // 联系不上：整单取消，全额退款
      order.anomaly.handled = '地址有误且联系不上顾客，已取消并全额退款';
      delivCancelOrder(order.id, 'address');
      return true;
    }
    _delivFeed(order.id + ' 顾客地址有误，骑手已电话确认，正在重新送');
  } else if (type === 'damaged') {
    order.anomaly.handled = '商品损坏，已重新制作并补偿 ¥5';
    order.cost.compensation += 5;
    order._t = 6; // 回厨房重做 6 分钟，再送
    order.state = 'cooking';
    order.timeline.cooked = null;
    var rr = order.riderId ? delivRiderById(order.riderId) : null; // 同一位骑手在店里等重做
    if (rr) rr.status = 'toStore';
    _delivFeed(order.id + ' 商品损坏，已重新制作并补偿顾客 ¥5');
  } else if (type === 'refused') {
    order.anomaly.handled = '顾客拒收，已取消并全额退款';
    delivCancelOrder(order.id, 'refused');
    return true;
  } else if (type === 'lost') {
    order.anomaly.handled = '订单丢失，已全额退款';
    delivCancelOrder(order.id, 'lost');
    if (r) r.rating = Math.max(1, (r.rating || 5) - 0.5);
    _delivFeed(order.id + ' 订单丢失，已全额退款并追查责任');
    return true;
  }
  // v1.6 沉浸感 #9：迟到/出餐延迟两类异常，调度主管当面递到面前（只入队，不改异常逻辑；其余异常已有自动处置，不重复推）
  try { if ((type === 'rider_late' || type === 'cook_delay') && typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immDeliveryAlert === 'function') immDeliveryAlert(order.id); } catch (e) {}
  return true;
}
/* 手动处置入口（v2.81 改语义）：处置台上老板亲手点的只有一件事——
 * 这单已经超了预计送达、还没到自动超时（超预计 10 分钟）那一步时，
 * 提前认账升级处理、补偿顾客 ¥10。其余异常（骑手取消/迟到、出餐
 * 慢、地址错、损坏、拒收、丢失）都是店里真发生了才由店里自己
 * 处理（_delivAnomaly 内部路子），手动口一律不受理，免得没出事
 * 先把异常造出来。超时也须真超了预计才受理，没超时点了不动、
 * 不扣钱；已经升级过的只记一次。 */
function delivAnomalyHandle(id, type, opts) {
  var o = delivOrderById(id);
  if (!o || DELIV_ACTIVE_STATES.indexOf(o.state) < 0) return false;
  if (type !== 'timeout') return false; /* 白名单：手动口只认超时升级 */
  if (o._timeoutFlag) return false;
  var elapsed281 = (o.timeline && o.timeline.placed != null)
    ? delivNowAbs() - o.timeline.placed : null;
  if (elapsed281 == null || !(elapsed281 > (o.etaMin || 0))) return false;
  var o281 = {};
  var src281 = opts || {};
  for (var k281 in src281) o281[k281] = src281[k281];
  /* 自动超时线之前亲手办的才算提前认账；已经过了自动线、只是
   * 还没轮到推进结算的，照自动口径办，不给提前的好处。 */
  o281.manualEarly = elapsed281 <= (o.etaMin || 0) + 10;
  return _delivAnomaly(o, 'timeout', o281);
}

/* ---- 取消 ---- */
function delivCancelOrder(id, reason) {
  var o = delivOrderById(id);
  if (!o || DELIV_ACTIVE_STATES.indexOf(o.state) < 0) return false;
  var st = delivState();
  var comp = 0;
  if (reason === 'refused' || reason === 'lost' || reason === 'address') comp = o.amount + o.fee; // 全额退款
  else if (reason === 'timeout') comp = 10;
  else if (reason === 'damaged') comp = Math.round(o.amount * 0.5);
  /* 未送达：第三方服务没发生，不收费、不补——只剩退款/赔付进账；
   * 否则台账 total 会比实际现金多一笔从未支出的费用。 */
  o.cost.providerFee = 0;
  o.cost.subsidy = 0;
  o.cost.compensation = comp;
  o.cost.total = o.cost.providerFee + o.cost.subsidy + comp;
  o.cost.profit = 0 - o.cost.total; // 未签收：菜品与配送费收入为 0，只剩已发生的成本
  if (comp > 0) {
    try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && GAME.mut.money.spend) GAME.mut.money.spend(comp, '配送退款：' + o.id); } catch (e) {}
  }
  if (reason === 'lost') o.state = 'lost'; else o.state = 'cancelled';
  o.timeline.cancelled = delivNowAbs();
  o.cancelReason = reason || 'cancelled';
  var r = o.riderId ? delivRiderById(o.riderId) : null;
  if (r) { r.load = Math.max(0, r.load - 1); r.orders = r.orders.filter(function (x) { return x !== o.id; }); if (r.load === 0) r.status = 'idle'; delivRetireTempIfDone(r); }
  st.ledger.push({ id: o.id, day: delivNow().day, storeId: o.storeId, type: o.type, provider: o.provider || null, amount: o.amount, fee: o.fee, providerFee: o.cost.providerFee, subsidy: o.cost.subsidy, compensation: comp, total: o.cost.total, profit: o.cost.profit, rating: null, anomaly: (o.anomaly && o.anomaly.type) || null, state: o.state });
  if (st.ledger.length > 800) st.ledger.splice(0, st.ledger.length - 800);
  if (reason === 'refused' || reason === 'lost' || reason === 'address') st.stats.todayAnomaly++;
  return true;
}

/* ---- 签收结算（唯一现金出口 / 入口） ---- */
function _delivSettle(order, elapsedMin) {
  var st = delivState();
  var c = order.cost;
  c.total = (c.providerFee || 0) + (c.subsidy || 0) + (c.compensation || 0);
  c.profit = order.amount + order.fee - c.total;
  /* 现金：收入菜品 + 配送费，支出第三方费 / 补贴 / 赔偿；现金变化精确等于
   * amount + fee − providerFee − subsidy − compensation。 */
  try {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money) {
      if (order.channel === 'platform') { /* 平台单：现金走平台结算批次，这里不结 */ }
      else GAME.mut.money.earn(order.amount + order.fee, '配送签收：' + order.id);
      if (c.providerFee > 0) GAME.mut.money.spend(c.providerFee, '第三方配送费：' + order.id);
      if (c.subsidy > 0) GAME.mut.money.spend(c.subsidy, '配送补贴：' + order.id);
      if (c.compensation > 0) GAME.mut.money.spend(c.compensation, '配送赔偿：' + order.id);
    }
  } catch (e) {}
  /* 评分：准时 5 分；迟到、异常各扣 1 分（最低 1 分）。 */
  var late = elapsedMin > order.etaMin;
  /* v2.81：提前认账升级的那单，异常那一分免扣（顾客先收到致歉与
   * ¥10 补偿）；迟到、出餐慢照扣。异常是别的事（骑手迟到等）时
   * 不免——免的只是这次超时本身，封顶一分。 */
  var anomalyPenalty281 = (order.anomaly &&
    !(order._timeoutManualEarly && order.anomaly.type === 'timeout')) ? 1 : 0;
  var penalties = (late ? 1 : 0) + anomalyPenalty281 + ((order._cookMin || 0) >= 15 ? 1 : 0);
  order.rating = _delivClamp(5 - penalties, 1, 5);
  /* 复购率与门店健康（因果链的后半段）：差评扣复购、扣健康；好评缓慢回升。 */
  var rep = st.stats.repurchase;
  if (order.rating <= 2) rep -= 0.5; else if (order.rating === 3) rep -= 0.2; else if (order.rating === 5) rep += 0.02; // 平衡：3 星是常见分（迟到/异常/慢出餐任一即 3 星，实测占比 ~14%），-0.5/单会让复购一忙日即触底；5 星 +0.02 让正常经营大体持平，忙日仍净跌
  st.stats.repurchase = _delivClamp(Math.round(rep * 100) / 100, 15, 60);
  if (order.rating <= 3) {
    var store = delivStoreById(order.storeId);
    if (store && typeof store.health === 'number') {
      var nh = _delivClamp(store.health - 1, 45, 100); // 健康不因配送单次跌破 45，避免连锁崩盘
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.stores && GAME.mut.stores.setHealth) GAME.mut.stores.setHealth(store.id, nh);
      else store.health = nh;
    }
  }
  /* 今日统计与 SIM 计数（个体订单是唯一来源；自提单不计入配送单数）。 */
  if (order.type === 'delivery') st.stats.todayDeliv++;
  if (order.type === 'delivery' && !late) st.stats.todayOnTime++;
  st.stats.todayProfit += c.profit;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.today) {
      if (order.type === 'delivery') SIM.today.deliv = (SIM.today.deliv || 0) + 1;
      SIM.today.orders = (SIM.today.orders || 0) + 1;
      SIM.today.rev = (SIM.today.rev || 0) + order.amount;
    }
  } catch (e) {}
  /* 菜品食材成本记进该店当日累计，日结算时一次扣（不重算菜品收入）。 */
  st._foodByStore[order.storeId] = (st._foodByStore[order.storeId] || 0) + Math.round(order.amount * DELIV_FOOD_RATE);
  /* 骑手：行程 +1，准时 +1，释放负载。 */
  var r = order.riderId ? delivRiderById(order.riderId) : null;
  if (r) {
    r.trips++;
    if (!late) r.onTime++;
    r.load = Math.max(0, r.load - 1);
    r.orders = r.orders.filter(function (x) { return x !== order.id; });
    if (r.load === 0) r.status = 'idle';
    else if (r.orders.length) r.status = 'toCustomer';
    delivRetireTempIfDone(r);
  }
  st.ledger.push({ id: order.id, day: delivNow().day, storeId: order.storeId, type: order.type, provider: order.provider || null, amount: order.amount, fee: order.fee, providerFee: c.providerFee, subsidy: c.subsidy, compensation: c.compensation, total: c.total, profit: c.profit, rating: order.rating, anomaly: (order.anomaly && order.anomaly.type) || null, state: 'signed' });
  if (st.ledger.length > 800) st.ledger.splice(0, st.ledger.length - 800);
  return c.profit;
}
function delivSignOrder(id) {
  var o = delivOrderById(id);
  if (!o) return false;
  if (o.type === 'pickup') { if (o.state !== 'ready') return false; }
  else if (o.state !== 'delivering') return false;
  var elapsed = delivNowAbs() - (o.timeline.placed || delivNowAbs());
  o.state = 'signed';
  o.timeline.signed = delivNowAbs();
  _delivSettle(o, elapsed);
  return true;
}
/* 日结算取走该店累计的配送食材成本（一次取清，不重复扣）。 */
function delivTakeFoodCost(storeId) {
  var st = delivState();
  var v = st._foodByStore[storeId] || 0;
  st._foodByStore[storeId] = 0;
  return v;
}
function delivDayReset(day, force) {
  var st = delivState();
  if (!force && st._day === day) return st; // 天数没变不重复清；force 专供新鲜启动（SIM.reset 后同天也要清）
  st._day = day;
  st.stats.todayDeliv = 0; st.stats.todayOnTime = 0; st.stats.todayTimeout = 0;
  st.stats.todayAnomaly = 0; st.stats.todayProfit = 0;
  /* 只留今日与进行中的订单：昨天的已完结单只留台账，不占订单表。
   * force（新鲜启动）：同一天内重跑，首轮补跑已完结的单也要清掉，
   * 否则订单表比当日计数多一轮（实测 318 vs 268）；只留进行中的单。 */
  st.orders = st.orders.filter(function (o) {
    if (force) return DELIV_ACTIVE_STATES.indexOf(o.state) >= 0;
    return DELIV_ACTIVE_STATES.indexOf(o.state) >= 0 || (o.timeline && o.timeline.placed && Math.floor(o.timeline.placed / 1440) >= day);
  });
  _drng = _delivRng((_drngSeed + day * 97) >>> 0); // 每天换随机流，同天同种子可复现
  if (!force) delivCapacityDayTick(day); // v2.47 新一天运力排班扣费（幂等）
  return st;
}

/* ---- SIM 钩子：个体订单生成（聚合分流的替代） ---- */
function delivFromFlow(store, n) {
  if (!store || !(n > 0)) return 0;
  var made = 0;
  var inFlight = n > 0 ? delivOrdersByStore(store.id, true).length : 0;
  for (var i = 0; i < n; i++) {
    if (inFlight > 40) break; // 单店在途超 40 单：接不住，需求自然流失
    var o = delivPlaceOrder({ storeId: store.id, city: store.city, type: 'delivery' });
    if (o) { made++; inFlight++; }
  }
  return made;
}
/* 旗舰店逐客：外卖顾客走完 20 分钟配送腿后，在这里变成一单已签收的
 * 个体订单再结算（现金与 SIM.today 只在这里动一次）。 */
function delivSignFromFlow(store, ticket) {
  if (!store) return null;
  var o = delivPlaceOrder({ storeId: store.id, city: store.city, type: 'delivery', amount: ticket || 33 });
  if (!o) return null;
  var now = delivNowAbs();
  o.timeline.accepted = now - 25; o.timeline.cooked = now - 17; o.timeline.dispatched = now - 17;
  o.timeline.picked = now - 15; o.timeline.delivering = now - 15; o.timeline.signed = now;
  o.etaMin = 30; // 旗舰店逐客已在 SIM 里走完 20 分钟配送腿，按 30 分钟预计送达算准时
  delivAssignRider(o);
  o.state = 'signed';
  _delivSettle(o, 25);
  return o;
}

/* ---- 推进：deliveryTick(min)，由 SIM._advance 每步调用 ---- */
function deliveryTick(min) {
  if (!(min > 0)) return;
  var st = delivState();
  var now = delivNow();
  if (st._day == null) st._day = now.day; // 首次推进：认领当前天，不当成换天清零
  else if (st._day !== now.day) delivDayReset(now.day);
  var left = min;
  var actives = st.orders.filter(function (o) { return DELIV_ACTIVE_STATES.indexOf(o.state) >= 0; });
  while (left > 0 && actives.length > 0) {
    var step = Math.min(5, left);
    left -= step;
    for (var i = 0; i < actives.length; i++) {
      var ord = actives[i];
      if (DELIV_ACTIVE_STATES.indexOf(ord.state) >= 0) _delivStep(ord, step);
    }
  }
}
function _delivStep(o, step) {
  var nowAbs = delivNowAbs();
  /* 超时判定（只记一次）：总耗时超预计 10 分钟即超时；未取走的自动改派，
   * 已在路上的继续送、签收时赔 ¥10 并扣评分。 */
  if (!o._timeoutFlag && o.timeline.placed != null && (nowAbs - o.timeline.placed) > (o.etaMin + 10) && ['placed', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0) {
    _delivAnomaly(o, 'timeout'); // 内部置 _timeoutFlag 并只执行一次
    if (DELIV_ACTIVE_STATES.indexOf(o.state) < 0) return; // 超时处理可能已取消（如丢失）
  }
  if (o.state === 'placed') {
    if (delivAcceptOrder(o.id)) return;
    o._waitMin += step;
    if (o._waitMin > 15) { // 厨房一直满 / 未营业：拒单
      o.cancelReason = 'rejected';
      delivCancelOrder(o.id, 'rejected');
    }
    return;
  }
  if (o.state === 'cooking' || o.state === 'accepted') {
    o._t -= step;
    if (o._t > 0) return;
    o.state = 'ready';
    o.timeline.cooked = nowAbs;
    /* 阶段 3：厨师归队 / 疲劳结算（emp3 派过单的才调；fulfilMin 以配送时间线 cooked−placed 为准） */
    if (typeof EMP3_READY !== 'undefined' && EMP3_READY && o._emp3Cook === true && typeof emp3DelivCookDone === 'function') { try { emp3DelivCookDone(o); } catch (e) {} }
    if ((o._cookMin || 0) >= 15) _delivAnomaly(o, 'cook_delay'); // 出餐慢：真实拖后，后续环节跟着晚
    if (o.type === 'pickup') { o._t = 5; return; } // 自提：顾客 5 分钟后来取
    if (o.riderId) { // 重做后同一位骑手还在店里等，直接取餐
      o.state = 'dispatched';
      o.timeline.dispatched = nowAbs;
      o._t = 1;
      return;
    }
    var r = delivDispatchOrder(o.id);
    if (!r) { o._waitMin += step; /* 无骑手：等着，下一步重试 */ }
    return;
  }
  if (o.state === 'ready') {
    if (o.type === 'pickup') {
      o._t -= step;
      if (o._t <= 0) delivSignOrder(o.id);
      return;
    }
    var r2 = delivDispatchOrder(o.id);
    if (!r2) {
      o._waitMin += step;
      if (o._waitMin > 10 && o._escalated === 0) { // 等超 10 分钟：加派第三方
        o._escalated++;
        var st = delivState();
        var tp = st.riders.find(function (x) { return x.provider !== 'self' && x.status === 'idle' && x.load < 3; });
        if (tp) delivDispatchOrder(o.id, tp.id);
      }
    }
    return;
  }
  if (o.state === 'dispatched') {
    o._t -= step;
    if (o._t > 0) return;
    /* 骑手接单后取消：到店前 roll 一次（评分低 / 高峰更容易） */
    if (!o.anomaly && _drand() < delivAnomalyChance(o, 'rider_cancel')) { _delivAnomaly(o, 'rider_cancel'); return; }
    delivPickupOrder(o.id);
    return;
  }
  if (o.state === 'picked') {
    o.state = 'delivering';
    o.timeline.delivering = nowAbs;
    /* 订单丢失：极小概率，只在评分低的骑手 + 高峰 roll */
    if (!o.anomaly && _drand() < delivAnomalyChance(o, 'lost')) { _delivAnomaly(o, 'lost'); return; }
    return;
  }
  if (o.state === 'delivering') {
    o._t -= step;
    if (o._t > 0) return;
    /* 送到门口：地址错误 roll 一次；错了就多等 5 分钟，联系不上则取消退款 */
    if (!o.anomaly && _drand() < delivAnomalyChance(o, 'address_wrong')) {
      _delivAnomaly(o, 'address_wrong', { refund: _drand() < 0.3 });
      if (DELIV_ACTIVE_STATES.indexOf(o.state) < 0) return;
      o._t = 5; // 联系上：重新送，多 5 分钟
      return;
    }
    /* 顾客拒收 roll 一次 */
    if (!o.anomaly && _drand() < delivAnomalyChance(o, 'refused')) { _delivAnomaly(o, 'refused'); return; }
    delivSignOrder(o.id);
    return;
  }
}
/* ---- v2.47 骑手运力排班 ---- */
function delivCapacityStores() {
  var list = [];
  try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  return list.filter(function (s) { return s && s.status !== '停业整顿' && s.status !== '已关闭'; });
}
function delivCapacityDailyCost(planId) {
  var p = DELIV_CAPACITY_PLANS[planId || (delivState().capacity || {}).plan] || DELIV_CAPACITY_PLANS.standard;
  return p.costPerStoreDay * Math.max(1, delivCapacityStores().length);
}
function delivCapacityInfo() {
  var st = delivState();
  var cap = st.capacity || { plan: 'standard' };
  var p = DELIV_CAPACITY_PLANS[cap.plan] || DELIV_CAPACITY_PLANS.standard;
  var self = (st.riders || []).filter(function (r) { return r.provider === 'self'; });
  return {
    plan: p.id, label: p.label, sinceDay: cap.sinceDay || null,
    storeCount: Math.max(1, delivCapacityStores().length),
    dailyCost: delivCapacityDailyCost(p.id), paidTotal: cap.paidTotal || 0,
    selfRiders: self.length,
    idleSelf: self.filter(function (r) { return r.status === 'idle'; }).length,
    tempRiders: self.filter(function (r) { return r.temp && !r.retiring; }).length,
    readyOrders: (st.orders || []).filter(function (o) { return o.state === 'ready'; }).length,
    plans: Object.keys(DELIV_CAPACITY_PLANS).map(function (pid) {
      var x = DELIV_CAPACITY_PLANS[pid];
      return { planId: pid, label: x.label, dailyCost: delivCapacityDailyCost(pid), note: x.note };
    }),
  };
}
function delivCapacitySpend(amount, why) {
  try {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && GAME.mut.money.spend) {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'deliveryCapacity', id: 'capacity' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function delivAddTempRiders(st) {
  var added = 0;
  delivCapacityStores().forEach(function (s) {
    var has = (st.riders || []).some(function (r) { return r.temp && !r.retiring && r.storeId === s.id; });
    if (has) return;
    st.capacity.tempSeq = (st.capacity.tempSeq || 0) + 1;
    var n = st.capacity.tempSeq;
    var lng = (typeof s.lng === 'number') ? s.lng : 113.30, lat = (typeof s.lat === 'number') ? s.lat : 23.13;
    st.riders.push({
      id: 'rt' + n, name: DELIV_RIDER_NAMES[n % DELIV_RIDER_NAMES.length] + '（增援）',
      city: s.city || '广州', storeId: s.id, provider: 'self', temp: true, retiring: false,
      lng: lng, lat: lat, status: 'idle', load: 0, orders: [], rating: 4.6, trips: 0, onTime: 0,
    });
    added++;
  });
  return added;
}
function delivRemoveTempRiders(st) {
  var removed = 0;
  st.riders = (st.riders || []).filter(function (r) {
    if (!r.temp) return true;
    if ((r.load || 0) > 0) { r.retiring = true; return true; } // 身上有单，送完再退
    removed++;
    return false;
  });
  return removed;
}
function delivRetireTempIfDone(r) {
  if (!r || !r.temp || !r.retiring || (r.load || 0) > 0) return false;
  var st = delivState();
  st.riders = (st.riders || []).filter(function (x) { return x.id !== r.id; });
  return true;
}
function delivSetCapacityPlan(planId) {
  var p = DELIV_CAPACITY_PLANS[planId];
  if (!p) return { ok: false, reason: '这一档排班选不了。' };
  var st = delivState(), cap = st.capacity, day = delivNow().day;
  if (cap.plan === planId) return { ok: false, reason: '运力已经是「' + p.label + '」了。' };
  var cost = delivCapacityDailyCost(planId);
  /* 改档当天先付当天的钱（降档不退今天已付的）；付不起整档不动。 */
  if (cost > 0 && !delivCapacitySpend(cost, '骑手运力排班：' + p.label + '（当日）')) {
    return { ok: false, reason: '现金不足，改「' + p.label + '」今天要先付 ¥' + cost + '，排班照旧。' };
  }
  cap.plan = planId; cap.sinceDay = day;
  cap.lastChargedDay = day; cap.paidTotal = (cap.paidTotal || 0) + cost;
  var added = 0, removed = 0;
  if (planId === 'peak') added = delivAddTempRiders(st);
  else removed = delivRemoveTempRiders(st);
  _delivFeed('骑手运力改「' + p.label + '」' + (cost ? '，今天花 ¥' + cost : '') + (added ? '，' + added + ' 位增援骑手到店' : ''));
  try { if (GAME._bump) GAME._bump(); if (GAME.emit) GAME.emit('delivery', { type: 'capacity', plan: planId }); } catch (e) {}
  return { ok: true, plan: planId, label: p.label, costToday: cost, dailyCost: cost, tempAdded: added, tempRemoved: removed, info: delivCapacityInfo() };
}
/* 新一天扣排班费（lastChargedDay 幂等）；扣不起自动退回照常排班，
 * 增援骑手退场，不欠账。供日界与 GAME time 订阅共用。 */
function delivCapacityDayTick(day) {
  var st = delivState(), cap = st.capacity;
  if (typeof day !== 'number') day = delivNow().day;
  if (!cap || cap.plan === 'standard' || cap.lastChargedDay >= day) return 0;
  var p = DELIV_CAPACITY_PLANS[cap.plan] || DELIV_CAPACITY_PLANS.standard;
  var cost = delivCapacityDailyCost(cap.plan);
  if (cost > 0 && !delivCapacitySpend(cost, '骑手运力排班：' + p.label + '（当日）')) {
    cap.plan = 'standard'; cap.sinceDay = day; cap.lastChargedDay = day;
    delivRemoveTempRiders(st);
    _delivFeed('现金不够付「' + p.label + '」每天 ¥' + cost + '，骑手运力退回照常排班');
    try { if (GAME._bump) GAME._bump(); if (GAME.emit) GAME.emit('delivery', { type: 'capacity', plan: 'standard' }); } catch (e) {}
    return 0;
  }
  cap.lastChargedDay = day;
  cap.paidTotal = (cap.paidTotal || 0) + cost;
  if (cap.plan === 'peak') delivAddTempRiders(st); // 新开的店也补增援
  return cost;
}
var _delivCapSubFor = null;
function delivInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel) GAME.sel.delivCapacityInfo = delivCapacityInfo;
    if (GAME.mut && GAME.mut.delivery) {
      GAME.mut.delivery.setCapacityPlan = delivSetCapacityPlan;
      GAME.mut.delivery.capacityDayTick = delivCapacityDayTick;
    }
    if (_delivCapSubFor !== GAME && typeof GAME.on === 'function') {
      _delivCapSubFor = GAME;
      GAME.on('time', function () { try { delivCapacityDayTick(delivNow().day); } catch (e) {} });
    }
    return true;
  } catch (e) { return false; }
}
delivInstall();

DELIV_READY = true; // 本文件全部执行完（常量与函数都已赋值），SIM 的守卫从此放行
