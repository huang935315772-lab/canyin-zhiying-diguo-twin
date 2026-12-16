/* ================= SIM V2 阶段 2 · 顾客 Agent（cust2.js） =================
 * 规格：sandbox/SIMV2-STAGE2-SPEC.md（§0–§10）。本文件是阶段 2 唯一新业务模块。
 * 拼接顺序（sandbox/customer/CUST2-SPLICE.md）：store.js → ledger.js →
 * customers.js → rivals.js → dishes.js → cust2.js → sim.js → delivery.js。
 * 拼接方必须连同本文件顶部常量区一起拼（常量是函数的一部分，漏拼即 ReferenceError）。
 *
 * 口径总纲（规格 §2）：
 * - 需求基数 custDemandBase = seats×4.5×trafficFactor(day, health)×menuF，
 *   不含竞争、不含价格弹性、不含口碑；不直接复用旧客流公式当需求人数。
 * - 选店效用 logit（TAU=0.30）：距离 −0.8/km；价格 −2.0×客层敏感×(price−1)；
 *   口碑 +0.03×(rep[店][层]−65)（中心化，中位 65 时为 0，对手店本项为 0）；品牌 ±0.3 钳制；排队 −1.8×(queue/qcap)，对手店排队先验 0.3；
 *   试卖店加成学生/游客 +0.40、上班族 +0.15、家庭 +0.25；对手客层亲和按品牌定表；
 *   候选集 = 同城同商圈本店 + 2km 内营业中对手店；不设「不去」选项。
 *   商圈按城市本地化（v2.0 问题 ②）：商圈键 = 城市|类型（如 上海|交通枢纽），
 *   跨城市同类型店不再同组；商圈中心只对广州店查 CITY_DISTRICTS /
 *   CUST2_ZONE_CENTERS（皆为广州数据），外地商圈取本组门店坐标均值——
 *   否则自家店距固定广州中心 400–1900km，距离项 −0.8/km 达 −300～−1500，
 *   Gumbel 噪声（量级 1）无法翻盘，5 家店全天接不到分流顾客、营收只剩
 *   开局旧路径的早市零头。数值口径（TAU/权重/耐心/口碑/试卖/抢客）不动。
 * - 耐心（分钟）：上班族 10、学生 15、家庭 18、游客 25，各 ×(0.8+0.4×rng)；
 *   流失原因只记 queue_full / wait_timeout。
 * - 渠道：上班族堂食.45/外卖.45/自提.10；学生.55/.30/.15；家庭.80/.15/.05；
 *   游客.90/.05/.05；外卖再乘 delivDemandFactor() 与雨天加成，缩掉的改堂食（总量守恒）。
 * - 时段客层权重只改构成不改总量（工作日午市上班族 1.6；晚市家庭 1.4；
 *   周末上班族 0.4、家庭 1.5；节假日游客 ×1.5）。
 * - 状态机时长沿用旗舰店：点单 3 / 制作 8 / 上菜 1 / 用餐 35 / 配送 20 / 结账 1 分钟；
 *   自提不占座、不经过用餐；制作时长本批恒 8 分钟。
 * - 事件分级：逐客事件只走 SIM._evB() 进 Tier B；进 Tier A 的只有每店每天 1 条
 *   cust.daySummary（由 cust2DayClose 在日界末尾直接写 EVLOG.record，不走 SIM._ev，
 *   因日界时 SIM.day 已是新日，须显式写结算日）。
 * - RNG：顾客专用流，种子 hash(SIM.seed, day, zoneKey, sliceKey)，同款 mulberry32；
 *   本文件禁 Math.random / Date.now。
 * - 口碑冲击：日级冲击一天一店一次，查 pending 去重；逐客流失事件不得直接调 CUST.addImpulse。
 * - 存档 format 仍为 1；老存档读入由 cust2Ensure() 懒种子补齐，不得丢档。
 *
 * 日统计 dayStats[day][storeId] 字段（规格 §5.1 + 界面组三项补齐）：
 * arrivedBySeg/paidBySeg/lostBySeg/lostReason{queue_full, wait_timeout}/
 * rivalBySeg（一次需求只记一次，归属锚点店）/noVisitBySeg（本批恒 0）/
 * waitSumMin/waitN/reviewSum/reviewN/revC；另有 arrived/paid/lost 合计；
 * lunch/dinner（午市 11:00–13:00、晚市 17:00–20:00 到店数，arrivedBySlot 同值镜像）；
 * lunchLost（午市时段内流失数，lostBySlot.lunch 同值镜像）。
 * ============================================================================ */

/* ---- §2 参数表（集中放此处一处改数） ---- */
var CUST2_TAU = 0.30;            // logit 温度
var CUST2_W_DIST = 0.8;          // 距离权重 /km
var CUST2_W_PRICE = 2.0;         // 价格权重
var CUST2_W_REP = 0.03;          // 口碑权重 /分
var CUST2_W_QUEUE = 1.8;         // 排队权重
var CUST2_SEGS = ['office', 'student', 'family', 'tourist'];
var CUST2_SEG_PRICE_SENS = { office: 1.0, student: 1.8, family: 0.7, tourist: 0.4 };
var CUST2_PATIENCE_MIN = { office: 10, student: 15, family: 18, tourist: 25 };
var CUST2_CHANNEL = {
  office:  { dine: 0.45, deliv: 0.45, takeaway: 0.10 },
  student: { dine: 0.55, deliv: 0.30, takeaway: 0.15 },
  family:  { dine: 0.80, deliv: 0.15, takeaway: 0.05 },
  tourist: { dine: 0.90, deliv: 0.05, takeaway: 0.05 },
};
var CUST2_SEG_HOUR_W = {   // 时段客层权重（只改构成，不改总量）
  lunchWd: { office: 1.6, student: 1.0, family: 1.0, tourist: 1.0 },
  dinner:  { office: 1.0, student: 1.0, family: 1.4, tourist: 1.0 },
  weekend: { office: 0.4, student: 1.0, family: 1.5, tourist: 1.2 },
  night:   { office: 1.0, student: 1.2, family: 0.6, tourist: 1.0 },
  other:   { office: 1.0, student: 1.0, family: 1.0, tourist: 1.0 },
};
var CUST2_RIVAL_AFFIN = {  // 对手客层亲和（按品牌定表）
  'yuechen':  { office: 0.10, student: 0.00, family: 0.15, tourist: 0.25 },
  'wei':      { office: 0.00, student: 0.30, family: 0.00, tourist: 0.00 },
  'laoguang': { office: 0.05, student: 0.00, family: 0.20, tourist: 0.10 },
  'diandou':  { office: 0.15, student: 0.10, family: 0.10, tourist: 0.20 },
};
var CUST2_DISH_TRIAL_BONUS = { office: 0.15, student: 0.40, family: 0.25, tourist: 0.40 };
var CUST2_CITY_AVG_MIX = { office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 };
var CUST2_ZONE_CENTERS = {  // 商圈中心兜底（citystats 未加载时用；有 citystats 时优先读它）
  '天河': [113.325, 23.135], '北京路': [113.267, 23.128], '江南西': [113.317, 23.095],
  '白云': [113.273, 23.285], '大学城': [113.360, 22.950],
};
var CUST2_READY = false;

/* ---- 运行时缓冲（模块级，不进存档；字段一次建齐，运行时不加属性） ---- */
var _cust2Rt = {
  sliceKey: -1, signalKey: {}, signalSeq: {}, pend: {}, curDelivF: 1, curDay: -1,
  zoneSig: '', stateObj: null,
  rivalDistDay: -1, rivalDistCache: {}, /* v2.7 O7b：对手店到商圈距离按日缓存 */
  residCache: {}, /* v3.33：来客残差系数按（店, 日）+台账指纹缓存，见 custDemandBase */
  residShared: null, residRefSeq: 0,
  residRefIds: (typeof WeakMap !== 'undefined') ? new WeakMap() : null,
  trialDay: -1, trialSig: null, trialSet: null, /* v2.7 O8：试吃中门店集合按日缓存 */
  menuCacheSt: null, menuCacheVer: -1, menuCacheMenu: null, /* v2.7 O9：菜单数组按 menuVer 缓存 */
};

/* ---- RNG：同款 mulberry32 + 字符串 hash ---- */
function _cust2Hash(s) {
  var h = 2166136261 >>> 0;
  s = String(s);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _cust2Rng(seed) {
  var a = seed >>> 0;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function _cust2Hash01(a, b, c) { return _cust2Rng(_cust2Hash(String(a) + '|' + String(b) + '|' + String(c)))(); }
function _cust2Gumbel(rng) {
  var u = rng();
  if (u < 1e-9) u = 1e-9;
  if (u > 1 - 1e-9) u = 1 - 1e-9;
  return -CUST2_TAU * Math.log(-Math.log(u));
}
function _cust2Clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }

/* ---- 状态访问：sim2.cust 懒种子（只填缺失字段，不覆盖已有值） ---- */
function _cust2Sim2() {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._sim2 === 'function') return SIM._sim2();
  } catch (e) {}
  return null;
}
function _cust2Blank() {
  return {
    seeded: false, rngState: 0, zones: {}, demandAcc: {}, dayStats: {},
    rivalCaptured: {}, daySummaryDone: -1, _day: -1, firstDemandSeq: {},
  };
}
function cust2State() {
  var s2 = _cust2Sim2();
  if (!s2) return null;
  if (!s2.cust || typeof s2.cust !== 'object') s2.cust = _cust2Blank();
  else {
    if (!s2.cust.zones || typeof s2.cust.zones !== 'object') s2.cust.zones = {};
    if (!s2.cust.demandAcc || typeof s2.cust.demandAcc !== 'object') s2.cust.demandAcc = {};
    if (!s2.cust.dayStats || typeof s2.cust.dayStats !== 'object') s2.cust.dayStats = {};
    if (!s2.cust.rivalCaptured || typeof s2.cust.rivalCaptured !== 'object') s2.cust.rivalCaptured = {};
    if (typeof s2.cust.daySummaryDone !== 'number') s2.cust.daySummaryDone = -1;
    if (typeof s2.cust._day !== 'number') s2.cust._day = -1;
    if (!s2.cust.firstDemandSeq || typeof s2.cust.firstDemandSeq !== 'object') s2.cust.firstDemandSeq = {};
    if (typeof s2.cust.seeded !== 'boolean') s2.cust.seeded = false;
    if (typeof s2.cust.rngState !== 'number') s2.cust.rngState = 0;
  }
  return s2.cust;
}

/* ---- 商圈：门店 zone 字符串归一化（去「商圈」后缀、去空白）；无 zone 按 city 分组 ----
 * 商圈键 = 城市|类型（v2.0 问题 ②：跨城市同类型店不得同组，否则商圈中心
 * 固定在广州，自家店距中心 400–1900km，距离项直接判死刑）。无 city 的
 * 老数据回退裸类型键（旧行为不变）。 */
function _cust2ZoneKey(store) {
  var z = (store && typeof store.zone === 'string') ? store.zone : '';
  z = z.replace(/商圈/g, '').replace(/\s+/g, '');
  if (!z) z = (store && store.city) ? String(store.city) : '未知';
  var city = (store && store.city) ? String(store.city) : '';
  if (!city) return z;
  return city + '|' + z;
}
function _cust2DistKm(lng1, lat1, lng2, lat2) {
  if (typeof lng1 !== 'number' || typeof lat1 !== 'number' || typeof lng2 !== 'number' || typeof lat2 !== 'number') return null;
  var dLat = (lat1 - lat2) * 111.32;
  var dLng = (lng1 - lng2) * 111.32 * Math.cos(lat1 * Math.PI / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}
function _cust2StoreDistKm(store, center) {
  if (store && typeof store.lng === 'number' && typeof store.lat === 'number' && center && center.length >= 2) {
    var d = _cust2DistKm(store.lng, store.lat, center[0], center[1]);
    if (d != null) return d;
  }
  return 0.5;
}
/* 商圈中心：CITY_DISTRICTS / CUST2_ZONE_CENTERS 皆为广州数据，只对广州商圈
 * 查表；外地商圈取本组门店坐标均值（v2.0 问题 ②：旧实现不分城市，北京
 * 大学城店查到广州大学城中心，距 1900km）。无 city 的老数据按旧行为查表。
 * zoneKey 形如 城市|类型，查表只用类型段。 */
function _cust2ZoneCenter(zoneKey, stores) {
  var typeKey = String(zoneKey || '');
  var bar = typeKey.indexOf('|');
  if (bar >= 0) typeKey = typeKey.slice(bar + 1);
  var city = '';
  if (stores && stores.length && stores[0] && stores[0].city) city = String(stores[0].city);
  var isGz = (!city || city === '广州');
  if (isGz) {
    try {
      if (typeof CITY_DISTRICTS !== 'undefined' && Array.isArray(CITY_DISTRICTS)) {
        var i, d;
        if (typeof CITY_TRADE_DISTRICT !== 'undefined' && CITY_TRADE_DISTRICT) {
          for (var k in CITY_TRADE_DISTRICT) {
            if (typeKey.indexOf(k) >= 0 || k.indexOf(typeKey) >= 0) {
              var id = CITY_TRADE_DISTRICT[k];
              for (i = 0; i < CITY_DISTRICTS.length; i++) {
                d = CITY_DISTRICTS[i];
                if (d.id === id && d.center) return [d.center[0], d.center[1]];
              }
            }
          }
        }
        for (i = 0; i < CITY_DISTRICTS.length; i++) {
          d = CITY_DISTRICTS[i];
          var tr = (d.trade || '').replace(/商圈/g, '');
          if (tr && (tr.indexOf(typeKey) >= 0 || typeKey.indexOf(tr) >= 0) && d.center) return [d.center[0], d.center[1]];
        }
      }
    } catch (e) {}
    for (var k2 in CUST2_ZONE_CENTERS) {
      if (typeKey.indexOf(k2) >= 0 || k2.indexOf(typeKey) >= 0) return CUST2_ZONE_CENTERS[k2].slice();
    }
  }
  var sx = 0, sy = 0, n = 0;
  for (var j = 0; j < stores.length; j++) {
    var s = stores[j];
    if (s && typeof s.lng === 'number' && typeof s.lat === 'number') { sx += s.lng; sy += s.lat; n++; }
  }
  if (n) return [sx / n, sy / n];
  return [0, 0];
}
/* 商圈客流基数（仅 city.signal 事件载荷用，不参与需求量）：同中心规则，
 * 只对广州商圈查 CITY_DISTRICTS / CITY_TRADE_EXTRA，外地为 0。 */
function _cust2ZoneFlow(zoneKey, city) {
  var typeKey = String(zoneKey || '');
  var bar = typeKey.indexOf('|');
  if (bar >= 0) typeKey = typeKey.slice(bar + 1);
  var isGz = (!city || city === '广州');
  if (!isGz) return 0;
  try {
    if (typeof CITY_DISTRICTS !== 'undefined' && Array.isArray(CITY_DISTRICTS)) {
      for (var i = 0; i < CITY_DISTRICTS.length; i++) {
        var d = CITY_DISTRICTS[i];
        var tr = (d.trade || '').replace(/商圈/g, '');
        if (tr && (tr.indexOf(typeKey) >= 0 || typeKey.indexOf(tr) >= 0) && typeof d.flow === 'number') return d.flow;
      }
    }
    if (typeof CITY_TRADE_EXTRA !== 'undefined' && CITY_TRADE_EXTRA) {
      var f = CITY_TRADE_EXTRA[typeKey + '商圈'] || CITY_TRADE_EXTRA[typeKey];
      if (typeof f === 'number') return f;
    }
  } catch (e) {}
  return 0;
}

/* ---- cust2Ensure：建/重建商圈分组（门店名单或存档恢复后须重建） ---- */
function cust2Ensure() {
  var c2 = cust2State();
  if (!c2) return null;
  var stores = [];
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.data && typeof SIM.data.stores === 'function') stores = SIM.data.stores() || [];
  } catch (e) { stores = []; }
  var sig = '';
  for (var i = 0; i < stores.length; i++) sig += (stores[i] ? String(stores[i].id) : '?') + ',';
  var s2 = _cust2Sim2();
  if (c2.seeded && _cust2Rt.stateObj === s2 && _cust2Rt.zoneSig === sig && c2.zones) return c2;
  var zones = {};
  for (var j = 0; j < stores.length; j++) {
    var st = stores[j];
    if (!st || st.id == null) continue;
    var zk = _cust2ZoneKey(st);
    if (!zones[zk]) zones[zk] = { stores: [], center: null, flowBase: 0, city: (st.city ? String(st.city) : '') };
    zones[zk].stores.push(st.id);
  }
  for (var zk2 in zones) {
    var zstores = [];
    for (var k = 0; k < zones[zk2].stores.length; k++) {
      for (var m = 0; m < stores.length; m++) if (stores[m] && stores[m].id === zones[zk2].stores[k]) { zstores.push(stores[m]); break; }
    }
    zones[zk2].center = _cust2ZoneCenter(zk2, zstores);
    zones[zk2].flowBase = _cust2ZoneFlow(zk2, zones[zk2].city);
  }
  c2.zones = zones;
  _cust2Rt.zoneSig = sig;
  _cust2Rt.stateObj = s2;
  c2.seeded = true;
  /* 口碑域暖机：custRepOf/custMixOf 是纯读，但 E3 等读 GAME.state.customers.rep 的
   * 方在首个日界前就需要已种子好的口碑域；这里顺手暖一次，不改任何口径。 */
  try { if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custState === 'function') custState(); } catch (e) {}
  return c2;
}

/* ---- RNG 重置：SIM.setSeed() 后调用（顾客流按切片重取种子，重置即清切片缓存） ---- */
function cust2ResetRng() {
  _cust2Rt.sliceKey = -1;
  _cust2Rt.signalKey = {};
  _cust2Rt.signalSeq = {};
  _cust2Rt.curDelivF = 1;
}
function cust2ResetRuntime(opts) {
  cust2ResetRng();
  _cust2Rt.residCache = {}; /* 读档/新开局残差缓存全清，不串上一局的来客账 */
  _cust2Rt.residShared = null;
  _cust2Rt.pend = {};
  _cust2Rt.zoneSig = '';
  _cust2Rt.stateObj = null;
  var c2 = null;
  try { c2 = cust2State(); } catch (e) {}
  if (c2) {
    /* 读档路径（opts.keepDayStats）不洗当日历史四件套：dayStats / rivalCaptured /
     * daySummaryDone / firstDemandSeq——它们是当日已发生的历史，清掉即无法重建
     * （与员工侧 emp3ResetRuntime 的 keepDayStats 同款，v2.1 修复）；
     * zones / demandAcc / seeded / rngState 在 keep 路径下保留原值不重建（刚从
     * 存档恢复，重建会与当日已推进的切片状态错位）。无 opts 时行为与现行一致，全清。 */
    if (opts && opts.keepDayStats) return;
    c2.seeded = false; c2.zones = {}; c2.demandAcc = {}; c2.dayStats = {};
    c2.rivalCaptured = {}; c2.daySummaryDone = -1; c2._day = -1; c2.firstDemandSeq = {};
    if (typeof c2.rngState === 'number') c2.rngState = 0;
  }
}

/* ---- v3.33 来客残差：需求基数此前只乘了品牌/熟客/设计/物业/新设备/
 * v251/出险/代行/员工满意度/天气几截，storeOpsTrafficFactor 里其余
 * 来客截（店庆/晚档/答谢周/家属日/试吃日/排班/高峰支援/工伤/设备/
 * 宴会占座/运营深化/食安星级/3D 装修/装修复业/交接，以及宏观/
 * 巡店/结伴人流/打包台帮厨/等位安抚）与 abTrafficFactor（实验/
 * 品牌推广/营销活动账等）、世界事件来客截只进了聚合店与展示数，
 * 自家门店实际到客纹丝不动——花钱招客不咬合。修法只补残差防双计：
 *   残差 = storeOpsTrafficFactor ÷（设计×物业×v251 已乘三截）
 *          × abTrafficFactor × 世界事件来客截
 * 设计/物业/v251 仍在需求基数里现算现乘，残差把它们除掉，两条
 * 路径（需求基数 / sim expectedTraffic）同值互斥、不叠乘。开局
 * 全中性残差恒 1、零变化。任一出口不在场按 1 算（与 sim 同守卫）。
 * 总封顶定案 0.75–1.45：各子截原宣称封顶（宏观 0.92–1.08、结伴
 * 人流 0.94–1.06、巡店 +2%/−1.5%、安抚 +3%、打包台帮厨合算
 * +2%、营销品牌 1.35、世界事件 0.70–1.15 等）仍在各自出口内
 * 先封顶，残差总钳只防几十截全叠时来客爆炸/塌陷，不改任一
 * 单截宣称；storeOps 为 0（装修施工等真关门）时残差为 0，
 * 不被下限钳复活。
 * 性能：storeOps 现算约 0.37–0.9ms/次（结伴人流/宏观每次全状态
 * 清洗），需求基数逐切片逐店调用（68 店×288 切片≈2 万次/天），
 * 直乘一天数秒、击穿 150ms 预算。残差按（店, 日）缓存：同一天
 * 只算一次/店。不能拿 GAME.version 作缓存键——实测满栈 tick
 * 每切片 version 都变（288/288 切片变化，时钟/总账逐切片
 * bump），带 version 的缓存逐切片失效、等于没缓存。同日失效
 * 改看便宜指纹：相关台账的对象引用+序号（各 ops 安排/结算都
 * seq++）、宏观信心/收入读数、实验/推广/世界事件引用、门店
 * 交接/装修/3D 摆法引用——玩家同日办了招客的事指纹就变、
 * 立刻重算；指纹未覆盖的同日变化最迟次日生效（多数来客截
 * 本就次日生效）。条目另记 GAME.state 与门店对象引用，读档
 * 换对象不命中旧条目。设计/物业/v251 三截不在缓存内、逐次
 * 现乘，它们变了需求立刻跟着变。 */
var _CUST2_RESID_CROSS_KEYS = ['popops326', 'popsocial330', 'popflow332',
  'patrol326', 'queuecare325', 'storeorder328', 'kitchen331', 'macroops327',
  'peakops', 'insureops', 'equipops', 'banquetops', 'groupbuyops',
  'expiryops', 'mktledger330', 'mktfunnel332', 'coupon334', 'orderinv334',
  'popnear335', 'memberdeep336', 'orderreview336', 'rivalsent338',
  'equipsafe339', 'delivery342', 'poproute342', 'mktexpect343',
  'storecheckout343', 'poplife344', 'storecrew344', 'brand344', 'delegate347']; /* v3.47 委托分工定档当天生效，同登记。 */ /* v3.44 三摊同日安排明天生效，同登记。 */ /* v3.43 市场研究结论与收银安排明天生效，同登记。 */ /* v3.41 B 组补登记：设备大检修/食安自查那一截
   * 明天生效，今天预读过明天需求后安排，明天需求不得吃旧缓存。
   * v3.38–3.40 其余新摊无来客截（组织走部门办事速度、区域
   * 营销预算本身不招客、融资/创始人/并购整合不进来客账），
   * 不登记。 */
var _CUST2_RESID_SO_KEYS = ['anniv', 'banquet', 'night', 'roster',
  'thanks', 'kin', 'taste', 'deep'];
function _cust2ResidMix(h, n) {
  n = (typeof n === 'number' && isFinite(n)) ? Math.round(n * 1000) : 0;
  return Math.imul(h ^ (n | 0), 16777619);
}
function _cust2ResidMixStr(h, str) {
  str = String(str == null ? '' : str);
  for (var i = 0; i < str.length; i++) h = Math.imul(h ^ str.charCodeAt(i), 16777619);
  return h;
}
function _cust2ResidRefId(obj) {
  if (!obj || typeof obj !== 'object') return 0;
  var wm = _cust2Rt.residRefIds;
  if (!wm) return 0;
  var id = wm.get(obj);
  if (!id) { id = ++_cust2Rt.residRefSeq; wm.set(obj, id); }
  return id;
}
function _cust2ResidMixLedger(h, obj) {
  h = _cust2ResidMix(h, _cust2ResidRefId(obj));
  if (obj && typeof obj === 'object') {
    h = _cust2ResidMix(h, (typeof obj.seq === 'number') ? obj.seq : obj.settledMonths);
    h = _cust2ResidMix(h, Array.isArray(obj.rounds) ? obj.rounds.length
      : (Array.isArray(obj.campaigns) ? obj.campaigns.length : -1));
  }
  return h;
}
/* 全店共用指纹哈希：同一（state, 日, version）只算一次，切片内
 * 68 店共用；version 逐切片变也只是每切片重算一次哈希（约
 * 9µs），哈希值不变则各店残差照样命中。玩家同日动作 bump
 * version 后哈希重算、台账序号变了哈希就变。 */
function _cust2ResidSharedHash(day, stateRef, ver) {
  var cached = _cust2Rt.residShared;
  if (cached && cached.state === stateRef && cached.day === day && cached.ver === ver) {
    return cached.hash;
  }
  var st = stateRef || {};
  var h = 2166136261;
  var so = st.storeops;
  h = _cust2ResidMix(h, _cust2ResidRefId(so));
  if (so && typeof so === 'object') {
    for (var i = 0; i < _CUST2_RESID_SO_KEYS.length; i++) {
      var sub = so[_CUST2_RESID_SO_KEYS[i]];
      h = _cust2ResidMix(h, _cust2ResidRefId(sub));
      h = _cust2ResidMix(h, sub ? sub.seq : null);
    }
  }
  var cross = (st.cross && typeof st.cross === 'object') ? st.cross : {};
  for (var j = 0; j < _CUST2_RESID_CROSS_KEYS.length; j++) {
    h = _cust2ResidMixLedger(h, cross[_CUST2_RESID_CROSS_KEYS[j]]);
  }
  var macro = cross.macroops327;
  var ind = (macro && typeof macro === 'object') ? macro.indicators : null;
  h = _cust2ResidMix(h, ind ? ind.confidence : null);
  h = _cust2ResidMix(h, ind ? ind.income : null);
  var ab = st.abtest;
  h = _cust2ResidMixLedger(h, ab);
  if (ab && typeof ab === 'object') {
    h = _cust2ResidMix(h, _cust2ResidRefId(ab.current));
    h = _cust2ResidMix(h, _cust2ResidRefId(ab.rollout));
    h = _cust2ResidMix(h, _cust2ResidRefId(ab.brand));
    h = _cust2ResidMix(h, (ab.brand && ab.brand.pausedAll) ? 1 : 0);
    var brand = ab.brand;
    if (brand && typeof brand === 'object') {
      var bk = ['promos', 'collabs', 'media', 'launches', 'endorsers', 'ipCollabs'];
      for (var b = 0; b < bk.length; b++) {
        h = _cust2ResidMix(h, Array.isArray(brand[bk[b]]) ? brand[bk[b]].length : -1);
      }
    }
  }
  var wev = st.worldEvents;
  h = _cust2ResidMixLedger(h, wev);
  if (wev && typeof wev === 'object' && Array.isArray(wev.active)) {
    h = _cust2ResidMix(h, wev.active.length);
    for (var w = 0; w < wev.active.length; w++) {
      var e = wev.active[w];
      if (e && typeof e === 'object') {
        h = _cust2ResidMixStr(h, e.kind);
        h = _cust2ResidMix(h, e.intensity);
        h = _cust2ResidMix(h, e.trafficBase);
        h = _cust2ResidMixStr(h, e.status);
      }
    }
  }
  h = _cust2ResidMix(h, _cust2ResidRefId(st.kitchen));
  _cust2Rt.residShared = { state: stateRef, day: day, ver: ver, hash: h };
  return h;
}
function _cust2ResidualTrafficFactor(store, day, denom) {
  if (!(denom > 0) || !isFinite(denom)) return 1; /* 分母为 0 时需求已被那截压到 0 */
  var stateRef = null, ver = 0;
  try {
    if (typeof GAME !== 'undefined' && GAME) {
      stateRef = GAME.state || null;
      if (typeof GAME.version === 'function') ver = GAME.version();
    }
  } catch (e) {}
  var cacheKey = (store.id != null) ? String(store.id) : null;
  var sharedHash = 0;
  /* 门店自身那几截（交接/装修复业/3D 摆法/食安星级）逐字段直比，
   * 不走哈希函数调用——逐切片逐店调用，函数调用开销不可忽略。 */
  var stMgr = store.mgrHandover || null, stReno = store.reno || null;
  var stDecor = store.decor3d || null;
  var stDecorLen = (stDecor && Array.isArray(stDecor.items)) ? stDecor.items.length : -1;
  var starRec = null;
  try {
    var kitchen = stateRef ? stateRef.kitchen : null;
    starRec = (kitchen && kitchen.v248 && kitchen.v248.stars)
      ? kitchen.v248.stars[store.id] : null;
  } catch (e) { starRec = null; }
  var stStars = starRec ? starRec.stars : null;
  var stBaseStars = starRec ? starRec.baseStars : null;
  if (cacheKey != null) {
    sharedHash = _cust2ResidSharedHash(day, stateRef, ver);
    var hit = _cust2Rt.residCache[cacheKey];
    if (hit && hit.day === day && hit.store === store &&
        hit.sharedHash === sharedHash &&
        hit.stStatus === store.status && hit.stMgr === stMgr &&
        hit.stMgrStatus === (stMgr ? stMgr.status : null) &&
        hit.stReno === stReno &&
        hit.stRenoStatus === (stReno ? stReno.status : null) &&
        hit.stRenoDone === (stReno ? stReno.doneDay : null) &&
        hit.stDecor === stDecor && hit.stDecorLen === stDecorLen &&
        hit.stStars === stStars && hit.stBaseStars === stBaseStars) return hit.val;
  }
  var opsF = 1, abF = 1, wevF = 1;
  try {
    if (typeof STOREOPS_READY !== 'undefined' && STOREOPS_READY &&
        typeof storeOpsTrafficFactor === 'function') opsF = storeOpsTrafficFactor(store, day);
  } catch (e) { opsF = 1; }
  if (typeof opsF !== 'number' || !isFinite(opsF) || opsF < 0) opsF = 1;
  var val;
  if (opsF === 0) {
    val = 0; /* 真关门：不乘 ab/世界事件、也不被总钳下限复活 */
  } else {
    try {
      if (typeof ABTEST_READY !== 'undefined' && ABTEST_READY &&
          typeof abTrafficFactor === 'function') abF = abTrafficFactor(store, day);
    } catch (e) { abF = 1; }
    if (typeof abF !== 'number' || !isFinite(abF) || abF <= 0) abF = 1;
    try {
      if (typeof WEV_READY !== 'undefined' && WEV_READY &&
          typeof wevFactors === 'function') wevF = wevFactors(store).traffic;
    } catch (e) { wevF = 1; }
    if (typeof wevF !== 'number' || !isFinite(wevF) || wevF <= 0) wevF = 1;
    val = _cust2Clamp(opsF / denom * abF * wevF, 0.75, 1.45);
    val = Math.round(val * 10000) / 10000;
  }
  if (cacheKey != null) {
    _cust2Rt.residCache[cacheKey] = { day: day, store: store,
      sharedHash: sharedHash, stStatus: store.status, stMgr: stMgr,
      stMgrStatus: stMgr ? stMgr.status : null, stReno: stReno,
      stRenoStatus: stReno ? stReno.status : null,
      stRenoDone: stReno ? stReno.doneDay : null,
      stDecor: stDecor, stDecorLen: stDecorLen,
      stStars: stStars, stBaseStars: stBaseStars, val: val };
  }
  return val;
}

/* ---- §2.1 需求基数：seats×4.5×trafficFactor(day, health)×menuF（不含竞争/价格/口碑） ---- */
function custDemandBase(store, day) {
  if (!store) return 0;
  if (store.status === '停业整顿' || store.status === '装修中') return 0;
  if (typeof store.crisisClosedUntil === 'number' && day <= store.crisisClosedUntil) return 0;
  var seats = (typeof store.seats === 'number' && store.seats > 0) ? store.seats : 40;
  var health = (typeof store.health === 'number') ? store.health : 80;
  var tf = 1;
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.trafficFactor === 'function') tf = SIM.trafficFactor(day, health);
  } catch (e) {}
  var menuF = 1;
  try {
    if (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishMenuFactor === 'function') menuF = dishMenuFactor(store, day);
  } catch (e) {}
  /* v2.30 品牌家底进每日客流：需求基数乘家底来客一项（0.90–1.12），
   * 与 sim.js expectedTraffic 同口径、两条路径互斥不叠乘；会员互通
   * 多回来的客人那截只在互通日结入账，这里不乘复购防双计。 */
  var brandF = 1;
  try {
    if (typeof BRANDS_READY !== 'undefined' && BRANDS_READY && typeof brandDailyFlowFactor === 'function') brandF = brandDailyFlowFactor(store);
  } catch (e) {}
  if (typeof tf !== 'number' || !isFinite(tf) || tf < 0) tf = 1;
  if (typeof menuF !== 'number' || !isFinite(menuF) || menuF < 0) menuF = 1;
  if (typeof brandF !== 'number' || !isFinite(brandF) || brandF <= 0) brandF = 1;
  /* v2.32 熟客招呼：店员认人记口味，熟客那一份客人来得更勤。
   * 只乘需求基数这一处（口碑目标不重复计），未安排的店恒为 1。 */
  var greetF = 1;
  try {
    if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custJourneyDemandFactor === 'function') greetF = custJourneyDemandFactor(store);
  } catch (e) {}
  if (typeof greetF !== 'number' || !isFinite(greetF) || greetF <= 0) greetF = 1;
  /* v2.38 设计店面：半停业施工来客打五五折、完工新样子按定位招客。
   * 只乘需求基数这一处，与 sim.js expectedTraffic 里 storeOpsTrafficFactor
   * 同口径、两条路径互斥不叠乘；没设计过的店恒为 1。 */
  var designF = 1;
  try {
    if (typeof STOREOPS_READY !== 'undefined' && STOREOPS_READY && typeof storeDesignTrafficFactor === 'function') {
      /* 交接生疏/完工招客旧口径不在需求基数里（v2.20 起如此），这里只取
       * 设计这一截：半停业施工打折、完工新样子系数，其余 1。 */
      designF = store.designProject
        ? (store.designProject.mode === 'half'
            ? ((typeof STOREOPS_PARAMS !== 'undefined' && STOREOPS_PARAMS) ? STOREOPS_PARAMS.designHalfTraffic : 0.55) : 0)
        : storeDesignTrafficFactor(store);
    }
  } catch (e) { designF = 1; }
  if (typeof designF !== 'number' || !isFinite(designF) || designF < 0) designF = 1;
  /* v2.40 物业：综合体来客加成/搬迁低谷进需求基数，与 sim 路径同口径互斥 */
  var propF = 1;
  try { if (typeof PROPERTY_READY !== 'undefined' && PROPERTY_READY && typeof propTrafficFactor === 'function') propF = propTrafficFactor(store); } catch (e) { propF = 1; }
  if (typeof propF !== 'number' || !isFinite(propF) || propF < 0) propF = 1;
  /* v2.49 换新设备出餐更快：与 sim 侧来客口径互斥不叠乘，没换过的店恒 1。 */
  var dgF = 1;
  try { if (typeof digitalStoreEffect === 'function') dgF = 1 + (digitalStoreEffect(store.id).speedPct || 0) * 0.002; } catch (e) { dgF = 1; }
  if (typeof dgF !== 'number' || !isFinite(dgF) || dgF <= 0) dgF = 1;
  /* v2.51 大会士气 + 公司做好事的来客截：与 sim 侧 storeOpsTrafficFactor
   * 里乘的同一系数（v251StoreEffectParts 换算封顶），两条路径互斥
   * 不叠乘；没开启的店恒 1。口碑截另进选店口碑分，不在这里重复。 */
  var v251F = 1;
  try { if (typeof v251StoreEffectParts === 'function') v251F = v251StoreEffectParts(store.id).guestFactor; } catch (e) { v251F = 1; }
  if (typeof v251F !== 'number' || !isFinite(v251F) || v251F <= 0) v251F = 1;
  /* v2.58 门店出险停业：停业期来客真变少，只乘需求基数这一处，与 sim.js
   * expectedTraffic 同口径、两条路径互斥不叠乘；没出过事的店恒 1。 */
  var riskF = 1;
  try { if (typeof riskmgmtStoreTrafficFactor === 'function') riskF = riskmgmtStoreTrafficFactor(store.id, day); } catch (e) { riskF = 1; }
  if (typeof riskF !== 'number' || !isFinite(riskF) || riskF < 0) riskF = 1;
  /* v2.66 退居二线代行：接班人代行日常事，各店来客随他的路子与
   * 本事小幅浮动（封顶 ±2%），需求基数乘与 sim.js expectedTraffic
   * 同一个 fdr2DelegatedOpsFactor(day) 值，两条路径互斥不叠乘
   * （顾客需求就绪走需求基数、未就绪才走 sim 来客合并，一笔来客
   * 只进一条）；亲政/没代行/暂停代行/函数缺失恒 1，不落新键。 */
  var dlgF = 1;
  try { if (typeof fdr2DelegatedOpsFactor === 'function') dlgF = fdr2DelegatedOpsFactor(day); } catch (e) { dlgF = 1; }
  if (typeof dlgF !== 'number' || !isFinite(dlgF) || dlgF <= 0) dlgF = 1;
  /* v2.73 员工满意度进门店来客，v2.74 细到单店：需求基数乘
   * 与 sim.js expectedTraffic 同一个 staffServiceFactor(store)
   * 单店值（本店平均 65–80 分恒 1），两条路径互斥不叠乘。 */
  var staffF = 1;
  try { if (typeof staffServiceFactor === 'function') staffF = staffServiceFactor(store); } catch (e) { staffF = 1; }
  if (typeof staffF !== 'number' || !isFinite(staffF) || staffF <= 0) staffF = 1;
  /* v2.96 天气进需求基数：与 sim 侧来客口径乘同一个
   * DynCity.wxStoreFactor（本城天气差 + 高温饮品/寒潮火锅品类），
   * 两条路径互斥不叠乘；常态恒 1。 */
  var wxF = 1;
  try { if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxStoreFactor === 'function') wxF = DynCity.wxStoreFactor(store, day); } catch (e) {}
  if (typeof wxF !== 'number' || !isFinite(wxF) || wxF <= 0) wxF = 1;
  /* v3.33 残差截：storeOps 其余来客截 + ab + 世界事件，只补没乘过
   * 的那部分（设计/物业/v251 已在上面乘过，残差里除掉防双计）。 */
  var residF = _cust2ResidualTrafficFactor(store, day, designF * propF * v251F);
  return Math.max(0, seats * 4.5 * tf * menuF * brandF * greetF * designF * propF * dgF * v251F * riskF * dlgF * staffF * wxF * residF);
}

/* ---- 商圈客层构成：各店 custMixOf 按需求基数加权 ---- */
function _cust2ZoneMix(zstores, day) {
  var mix = { office: 0, student: 0, family: 0, tourist: 0 };
  var total = 0;
  for (var i = 0; i < zstores.length; i++) {
    var st = zstores[i];
    var b = custDemandBase(st, day);
    if (!(b > 0)) continue;
    total += b;
    var m = null;
    try {
      /* 性能（v2.7 O4a）：读种子好的 custState().mix，不再每店每切片重算 zone 基准 +
       * kind 修正 + 归一化；未种子（新店）时 custMixOfStore 内部回退 custMixOf，
       * 数值逐位一致。 */
      if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custMixOfStore === 'function') m = custMixOfStore(st);
      else if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custMixOf === 'function') m = custMixOf(st);
    } catch (e) { m = null; }
    if (!m) m = CUST2_CITY_AVG_MIX;
    for (var k = 0; k < CUST2_SEGS.length; k++) mix[CUST2_SEGS[k]] += b * (m[CUST2_SEGS[k]] || 0);
  }
  if (total > 0) {
    for (var j = 0; j < CUST2_SEGS.length; j++) mix[CUST2_SEGS[j]] /= total;
  } else {
    mix = { office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 };
  }
  return { mix: mix, total: total };
}

/* ---- 时段：工作日午市 11–13 / 晚市 17–20 / 夜市 20–23 / 周末 ---- */
function _cust2Slot(day, hour) {
  var wd = -1;
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.weekdayOf === 'function') wd = SIM.weekdayOf(day);
  } catch (e) {}
  if (wd === 0 || wd === 6) return 'weekend';
  if (hour >= 11 && hour < 14) return 'lunchWd';
  if (hour >= 17 && hour < 20) return 'dinner';
  if (hour >= 20 && hour <= 23) return 'night';
  return 'other';
}
function _cust2SlotOfHour(hour) {
  if (hour >= 11 && hour < 13) return 'lunch';
  if (hour >= 17 && hour < 20) return 'dinner';
  return '';
}

/* ---- §2.3 选店效用 logit（与 cust2-spec-ref.js 的 refUtility 同式） ---- */
function cust2Utility(cand, seg) {
  var dist = -CUST2_W_DIST * (typeof cand.distKm === 'number' ? cand.distKm : 0);
  var price = -CUST2_W_PRICE * (CUST2_SEG_PRICE_SENS[seg] || 1) * ((typeof cand.price === 'number' ? cand.price : 1) - 1);
  var rep = 0;
  /* 口碑项中心化（2026-12-10 口径裁决）：U_REP = 0.03×(rep−65)，rep=65（中位）时为 0，
   * rep=45 时为 −0.6；对手店无 rep，本项仍为 0（中位先验），不再让本店口碑项单边压过价格/试卖项。 */
  if (cand.rep && typeof cand.rep[seg] === 'number') rep = CUST2_W_REP * (cand.rep[seg] - 65);
  else if (typeof cand.rep === 'number') rep = CUST2_W_REP * (cand.rep - 65);
  var brand = 0;
  if (cand.brandAdj && typeof cand.brandAdj[seg] === 'number') brand = cand.brandAdj[seg];
  else if (typeof cand.brandAdj === 'number') brand = cand.brandAdj;
  var queue = -CUST2_W_QUEUE * (typeof cand.queueRatio === 'number' ? cand.queueRatio : 0);
  var dish = cand.dishTrial ? (CUST2_DISH_TRIAL_BONUS[seg] || 0) : 0;
  var aff = 0;
  if (typeof cand.affin === 'number') aff = cand.affin;
  else if (cand.affin && typeof cand.affin[seg] === 'number') aff = cand.affin[seg];
  return dist + price + rep + brand + queue + dish + aff;
}
function cust2ChooseProbs(cands, seg) {
  var us = [], m = -Infinity, i, j;
  for (i = 0; i < cands.length; i++) { var u = cust2Utility(cands[i], seg) / CUST2_TAU; us.push(u); if (u > m) m = u; }
  var es = [], s = 0;
  for (j = 0; j < us.length; j++) { var e = Math.exp(us[j] - m); es.push(e); s += e; }
  var out = [];
  for (var k = 0; k < es.length; k++) out.push(es[k] / s);
  return out;
}
function cust2ChooseProb(cands, seg, idx) {
  var ps = cust2ChooseProbs(cands, seg);
  return (idx >= 0 && idx < ps.length) ? ps[idx] : 0;
}

/* ---- 对手店到商圈的距离：优先对手域的店距，其次坐标到商圈中心，其次 distKm ----
 * 性能（v2.7 O7b）：按（对手店，商圈）按日缓存——对手位置日内不变；键含对手
 * 营业状态与开业日（两者只在日界变）及本商圈自家店 id 串（门店开关致候选集
 * 变化时失效）。未传 day 时不缓存（旧行为）。 */
function _cust2RivalDistToZone(rs, ownStores, zone, day, zoneKey) {
  var useCache = (typeof day === 'number');
  var _rk = null;
  if (useCache) {
    if (_cust2Rt.rivalDistDay !== day) { _cust2Rt.rivalDistDay = day; _cust2Rt.rivalDistCache = {}; }
    var _ownIds = '';
    for (var _oi = 0; _oi < (ownStores || []).length; _oi++) _ownIds += (ownStores[_oi] ? ownStores[_oi].id : '?') + ',';
    _rk = day + '|' + (rs ? rs.id : '?') + '|' + (zoneKey || '') + '|' + (rs ? rs.state : '') + '|' + (rs && typeof rs.openDay === 'number' ? rs.openDay : '') + '|' + _ownIds;
    var _hit = _cust2Rt.rivalDistCache[_rk];
    if (typeof _hit === 'number' || _hit === null) return _hit;
  }
  var out = null;
  try {
    if (typeof _rivalStoreDist === 'function') {
      var best = null;
      for (var i = 0; i < ownStores.length; i++) {
        var d = _rivalStoreDist(rs, ownStores[i]);
        if (typeof d === 'number' && isFinite(d) && d < 99 && (best == null || d < best)) best = d;
      }
      if (best != null) out = best;
    }
  } catch (e) {}
  if (out == null && zone && zone.center && rs && typeof rs.lng === 'number' && typeof rs.lat === 'number') {
    var d2 = _cust2DistKm(rs.lng, rs.lat, zone.center[0], zone.center[1]);
    if (d2 != null) out = d2;
  }
  if (out == null && rs && typeof rs.distKm === 'number') out = rs.distKm;
  if (useCache) _cust2Rt.rivalDistCache[_rk] = out;
  return out;
}
function _cust2RivalAnchorStore(rs, zstores) {
  if (!zstores.length) return null;
  if (rs && rs.anchorStoreId != null) {
    for (var i = 0; i < zstores.length; i++) if (zstores[i].id === rs.anchorStoreId) return zstores[i];
  }
  var best = null, bestD = Infinity;
  try {
    if (typeof _rivalStoreDist === 'function') {
      for (var j = 0; j < zstores.length; j++) {
        var d = _rivalStoreDist(rs, zstores[j]);
        if (typeof d === 'number' && isFinite(d) && d < 99 && d < bestD) { bestD = d; best = zstores[j]; }
      }
    }
  } catch (e) {}
  return best || zstores[0];
}
/* 性能（v2.7 O8）：试吃中门店集合按日缓存——每天首次调用时由一次 dishState()
 * 生成，日内复用。失效信号 = 试吃签名：任一试吃的（状态，开始日，计划天数，
 * 门店串）变化即重建；新开试吃 / 叫停 / 裁决 / 延期 / 到期改判都改签名，当天即
 * 生效。签名只编码 _cust2HasTrial 的全部输入，签名相同 ⇒ 集合相同。
 * 门店 id 类型一致（dishStartTrial 经 storeById 严格过滤，存入的 id 与门店
 * id 同类型），集合键用对象键与 indexOf 严格比较结果一致。 */
function _cust2TrialSetFor(day) {
  var set = null;
  try {
    if (typeof DISH_READY === 'undefined' || !DISH_READY || typeof dishState !== 'function') return null;
    var st = dishState();
    if (!st || !st.trials) return null;
    var ids = Object.keys(st.trials);
    var sig = '';
    for (var i = 0; i < ids.length; i++) {
      var tr = st.trials[ids[i]];
      if (!tr) continue;
      sig += ids[i] + ':' + (tr.status || '') + ':' + (tr.startDay || 0) + ':' + (tr.daysPlanned || 0) + ':' + ((tr.storeIds || []).join(',')) + ';';
    }
    if (_cust2Rt.trialDay === day && _cust2Rt.trialSig === sig && _cust2Rt.trialSet) return _cust2Rt.trialSet;
    set = {};
    for (var j = 0; j < ids.length; j++) {
      var tr2 = st.trials[ids[j]];
      if (!tr2 || !Array.isArray(tr2.storeIds)) continue;
      if (tr2.status != null && tr2.status !== '进行中') continue;
      if (typeof tr2.startDay === 'number' && typeof tr2.daysPlanned === 'number') {
        if (day < tr2.startDay || day >= tr2.startDay + tr2.daysPlanned) continue;
      }
      for (var k = 0; k < tr2.storeIds.length; k++) set[tr2.storeIds[k]] = true;
    }
    _cust2Rt.trialDay = day; _cust2Rt.trialSig = sig; _cust2Rt.trialSet = set;
  } catch (e) { return null; }
  return set;
}
function _cust2HasTrial(store, day) {
  var set = _cust2TrialSetFor(day);
  if (!set) return false;
  return !!set[store.id];
}

/* ---- 候选集：每商圈每切片建一次（静态读数一次，逐人只算算术） ---- */
function _cust2BuildZoneCands(zoneKey, day, brandAdjBySeg, stores, byId) {
  var c2 = cust2Ensure();
  var zone = c2.zones[zoneKey];
  /* 性能（v2.7 O7a）：门店表 + byId 由调用方每切片建一次传入；未传入时本地现建（旧行为）。 */
  if (!stores) {
    stores = [];
    try { stores = SIM.data.stores() || []; } catch (e) {}
  }
  if (!byId) {
    byId = {};
    for (var i = 0; i < stores.length; i++) byId[stores[i].id] = stores[i];
  }
  var own = [];
  for (var j = 0; j < zone.stores.length; j++) {
    var st = byId[zone.stores[j]];
    if (!st) continue;
    if (st.status === '停业整顿' || st.status === '装修中') continue;
    if (typeof st.crisisClosedUntil === 'number' && day <= st.crisisClosedUntil) continue;
    own.push(st);
  }
  /* 性能（v2.7 O1）：brandAdjBySeg 只依赖客层/日/菜单版本/总店数/各店指纹，
   * 与商圈无关——调用方每切片算一次传入；未传入时本地现算（旧行为）。 */
  if (!brandAdjBySeg) {
    brandAdjBySeg = {};
    for (var sgi = 0; sgi < CUST2_SEGS.length; sgi++) {
      var sg = CUST2_SEGS[sgi], v = 65;
      try {
        if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.brandRep === 'function') v = GAME.sel.brandRep(sg);
      } catch (e) {}
      if (typeof v !== 'number' || !isFinite(v)) v = 65;
      brandAdjBySeg[sg] = _cust2Clamp(0.02 * (v - 65), -0.3, 0.3);
    }
  }
  var out = [];
  for (var k = 0; k < own.length; k++) {
    var st2 = own[k];
    var rep = {};
    /* v2.51 大会口碑 + 做好事好感：候选店口碑分加同一截（与 sim 侧
     * custRepFactor 同值互斥，只加这一次）；没开启恒 0。 */
    var v251Rep = 0;
    try { if (typeof v251StoreEffectParts === 'function') v251Rep = v251StoreEffectParts(st2.id).repDelta || 0; } catch (e) { v251Rep = 0; }
    if (typeof v251Rep !== 'number' || !isFinite(v251Rep)) v251Rep = 0;
    v251Rep = Math.max(-2, Math.min(5, v251Rep));
    for (var sgi2 = 0; sgi2 < CUST2_SEGS.length; sgi2++) {
      var sg2 = CUST2_SEGS[sgi2], rv = 65;
      try {
        if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custRepOf === 'function') rv = custRepOf(st2, sg2);
      } catch (e) {}
      if (typeof rv !== 'number' || !isFinite(rv)) rv = 65;
      rep[sg2] = Math.max(0, Math.min(100, rv + v251Rep));
    }
    var price = 1;
    try {
      if (typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalGetPriceFactor === 'function') price = rivalGetPriceFactor(st2);
    } catch (e) {}
    var q = 0;
    try {
      var f = SIM.flowState(st2);
      var cfg = (typeof SIM._storeCfg === 'function') ? SIM._storeCfg(st2, f) : null;
      var qcap = cfg ? cfg.qcap : Math.max(4, Math.round((st2.seats || 40) * 0.5));
      q = (f.queue || 0) / qcap;
      /* v2.32 取号叫号：客人看得到前面还有几桌，选店时对排队的顾虑打折；
       * 顺手报一次门口人数给旅程域记今日峰值（真观测）。未上叫号的店
       * 顾虑系数恒为 1，选店数值与旧版逐位一致。 */
      try {
        if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custJourneyQueueRatioFactor === 'function') q *= custJourneyQueueRatioFactor(st2);
        if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custJourneyNoteQueue === 'function') custJourneyNoteQueue(st2, f.queue || 0, day);
      } catch (e) {}
    } catch (e) {}
    out.push({ kind: 'own', store: st2, distKm: _cust2StoreDistKm(st2, zone.center), price: price, rep: rep, brandAdj: brandAdjBySeg, queueRatio: q, dishTrial: _cust2HasTrial(st2, day), affin: null });
  }
  var rst = null;
  try {
    if (typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalState === 'function') rst = rivalState();
  } catch (e) {}
  if (rst && Array.isArray(rst.stores)) {
    var brands = {};
    (rst.brands || []).forEach(function (b) { brands[b.id] = b; });
    for (var r = 0; r < rst.stores.length; r++) {
      var rs = rst.stores[r];
      if (!rs || rs.state !== '营业中') continue;
      if (typeof rs.openDay === 'number' && rs.openDay > day) continue;
      var d = _cust2RivalDistToZone(rs, own, zone, day, zoneKey);
      if (d == null || d > 2) continue;
      var br = brands[rs.brandId] || null;
      var priceIdx = br && typeof br.priceIdx === 'number' ? br.priceIdx : 1;
      var quality = br && typeof br.quality === 'number' ? br.quality : 70;
      var bAdj = {};
      for (var sgi3 = 0; sgi3 < CUST2_SEGS.length; sgi3++) bAdj[CUST2_SEGS[sgi3]] = _cust2Clamp(0.02 * (quality - 70), -0.3, 0.3);
      var aff = CUST2_RIVAL_AFFIN[rs.brandId] || { office: 0, student: 0, family: 0, tourist: 0 };
      out.push({ kind: 'rival', rival: rs, brandId: rs.brandId, distKm: d, price: priceIdx, rep: null, brandAdj: bAdj, queueRatio: 0.3, dishTrial: false, affin: aff });
    }
  }
  return out;
}

/* ---- 渠道：抽签后外卖再按 delivF 缩放，缩掉的改堂食（总量守恒） ---- */
function _cust2DelivF() {
  var f = 1;
  try {
    if (typeof DELIV_READY !== 'undefined' && DELIV_READY && typeof delivDemandFactor === 'function') f = delivDemandFactor();
  } catch (e) {}
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._wxDelivBoost === 'number') f *= SIM._wxDelivBoost;
  } catch (e) {}
  if (typeof f !== 'number' || !isFinite(f) || f < 0) f = 1;
  return f;
}
/* v2.97 C1 逐店外卖城市偏离：大盘分流（广州 takeout）已在
 * curDelivF 里，这里只补本城比广州天气差/好的那一截，
 * 与 sim 聚合路径 wxTakeoutFactor 同口径，不双计。 */
function _cust2WxTakeout(store, day) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxTakeoutFactor === 'function') {
      var f = DynCity.wxTakeoutFactor(store, day);
      if (typeof f === 'number' && isFinite(f) && f > 0) return f;
    }
  } catch (e) {}
  return 1;
}
function _cust2ChannelFor(seg, rng, delivF) {
  var ch = CUST2_CHANNEL[seg] || CUST2_CHANNEL.office;
  /* v2.96 坏天气外卖涌进来：delivF>1 时外卖占比按倍数抬高（封顶
   * 占总量六成），多出来的人从堂食里挪，总量守恒；delivF<=1 时
   * 与旧口径逐位一致（抽中了外卖再按 keep 概率改堂食）。 */
  if (typeof delivF === 'number' && isFinite(delivF) && delivF > 1) {
    var delivShare = Math.min(0.6, ch.deliv * delivF);
    var dineShare = Math.max(0, ch.dine - (delivShare - ch.deliv));
    var r2 = rng();
    if (r2 < dineShare) return 'dine';
    if (r2 < dineShare + delivShare) return 'deliv';
    return 'takeaway';
  }
  var r = rng();
  var channel;
  if (r < ch.dine) channel = 'dine';
  else if (r < ch.dine + ch.deliv) channel = 'deliv';
  else channel = 'takeaway';
  if (channel === 'deliv') {
    var keep = delivF;
    if (!(keep > 0)) keep = 0;
    if (keep > 1) keep = 1;
    if (rng() >= keep) channel = 'dine';
  }
  return channel;
}
function _cust2PickDish(rng) {
  try {
    if (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishState === 'function') {
      var st = dishState();
      /* 性能（v2.7 O9）：菜单数组按 menuVer 缓存——上架/下架/售罄变化都 bump
       * menuVer，键含菜品域对象身份与 menuVer；同一版本内数组引用不变，
       * 逐人抽菜只读不写，返回值逐位一致。 */
      var menu = null;
      if (st) {
        if (_cust2Rt.menuCacheSt === st && _cust2Rt.menuCacheVer === st.menuVer && Array.isArray(_cust2Rt.menuCacheMenu)) menu = _cust2Rt.menuCacheMenu;
        else {
          menu = (st && Array.isArray(st.menu)) ? st.menu : [];
          _cust2Rt.menuCacheSt = st; _cust2Rt.menuCacheVer = st.menuVer; _cust2Rt.menuCacheMenu = menu;
        }
      }
      if (menu && menu.length) return menu[Math.floor(rng() * menu.length) % menu.length];
    }
  } catch (e) {}
  return null;
}

/* ---- Tier B 写事件：经 SIM._evB（sim.js 提供）；未就绪时只返回 null ---- */
function _cust2EvB(kind, storeId, payload, causeSeq) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._evB === 'function') return SIM._evB(kind, storeId, payload, causeSeq);
  } catch (e) {}
  return null;
}
function _cust2Weather(day) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.weatherFactor === 'function') return SIM.weatherFactor(day);
  } catch (e) {}
  return 1;
}
function _cust2DayFactor(day) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._dayFactor === 'function') {
      var df = SIM._dayFactor(day);
      return df ? df.all : 1;
    }
  } catch (e) {}
  return 1;
}
function _cust2SliceAbs() {
  var acc = 0;
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM._flowAcc === 'number') acc = SIM._flowAcc;
  } catch (e) {}
  var m = SIM.min - acc, d = SIM.day;
  while (m < 0) { m += 1440; d -= 1; }
  while (m >= 1440) { m -= 1440; d += 1; }
  return d * 1440 + m;
}

/* ---- 待入店队列（同一切片内生成、同一切片内由各店 _custTick 取走） ---- */
function _cust2PendPush(storeId, d) {
  if (!_cust2Rt.pend[storeId]) _cust2Rt.pend[storeId] = [];
  _cust2Rt.pend[storeId].push(d);
}
function _cust2TakePending(storeId) {
  var a = _cust2Rt.pend[storeId];
  if (!a) return null;
  delete _cust2Rt.pend[storeId];
  return a;
}

/* ---- §2.2 需求生成：每商圈每 5 分钟 1 个 cust.demand 事件（Tier B），小数进位 ---- */
function cust2DemandSlice(abs, minutes) {
  if (typeof SIM === 'undefined' || !SIM) return;
  if (typeof abs !== 'number' || !isFinite(abs)) abs = _cust2SliceAbs();
  if (!(minutes > 0)) minutes = 5;
  var sliceKey = Math.floor(abs / 5);
  /* 性能（v2.0 D3 专项）：幂等键只依赖 abs，与商圈种子无关，先查后取——_custTick
   * 每店每切片都调一次本函数（68 店 × 288 切片 ≈ 2 万次/天），旧顺序每次都先跑
   * cust2Ensure（逐店拼 sig 串 + cust2State 链），同一切片重复生成 0 次但白付
   * 2 万次 Ensure（实测占 cust2 路径约 12%）。换序后重复调用在首行即返回；
   * 等价性：sliceKey 只在 Ensure 已种子后才写，未种子时不写、种子就绪后同一切片
   * 仍正常生成一次；门店增减触发的 Ensure 重建只顺延到下一切片（本切片已生成完，
   * 其间无生成动作），输出不变。 */
  if (_cust2Rt.sliceKey === sliceKey) return; // 幂等：同一切片只生成一次（_flowAll 与 _custTick 双调也不重复）
  var c2 = cust2Ensure();
  if (!c2 || !c2.seeded) return;
  _cust2Rt.sliceKey = sliceKey;
  var day = Math.floor(abs / 1440);
  var minOfDay = abs - day * 1440;
  var hour = Math.floor(minOfDay / 60) % 24;
  _cust2Rt.curDelivF = _cust2DelivF();
  _cust2Rt.curDay = day;
  /* 性能（v2.7 O1）：brandAdjBySeg 只依赖客层/日/菜单版本/总店数/各店指纹，
   * 与商圈无关——每切片算一次，各商圈共用；旧版每商圈每切片各算一次。
   * 等价性：同一 tick 单线程，切片内输入不可能变，数值逐位一致。 */
  var brandAdjBySeg = {};
  for (var bai = 0; bai < CUST2_SEGS.length; bai++) {
    var bas = CUST2_SEGS[bai], bav = 65;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.brandRep === 'function') bav = GAME.sel.brandRep(bas);
    } catch (e) {}
    if (typeof bav !== 'number' || !isFinite(bav)) bav = 65;
    brandAdjBySeg[bas] = _cust2Clamp(0.02 * (bav - 65), -0.3, 0.3);
  }
  /* 性能（v2.7 O7a）：门店表 + byId 映射每切片建一次，各商圈共用；旧版每商圈
   * 每切片各建一次（另 _cust2BuildZoneCands 内又各建一次）。同一 tick 单线程，
   * 切片内门店表不变。 */
  var sliceStores = [];
  try { sliceStores = SIM.data.stores() || []; } catch (e) {}
  var sliceById = {};
  for (var sbi = 0; sbi < sliceStores.length; sbi++) sliceById[sliceStores[sbi].id] = sliceStores[sbi];
  var zoneKeys = Object.keys(c2.zones);
  var sigKey = day * 24 + hour;
  var holidayBoost = 1;
  try {
    if (typeof SIM.holidayFactor === 'function' && SIM.holidayFactor(day) > 1) holidayBoost = 1.5;
  } catch (e) {}
  for (var zi = 0; zi < zoneKeys.length; zi++) {
    var zk = zoneKeys[zi];
    var zone = c2.zones[zk];
    if (_cust2Rt.signalKey[zk] !== sigKey) {
      _cust2Rt.signalKey[zk] = sigKey;
      var sEv = _cust2EvB('city.signal', null, {
        zone: zk, flowBase: zone.flowBase || 0, weather: _cust2Weather(day),
        dayFactor: _cust2DayFactor(day), curveH: (SIM._curveNorm && typeof SIM._curveNorm[hour] === 'number') ? SIM._curveNorm[hour] : 0,
      }, 0);
      _cust2Rt.signalSeq[zk] = sEv ? sEv.seq : 0;
    }
    var zstores = [];
    for (var si = 0; si < zone.stores.length; si++) { var s0 = sliceById[zone.stores[si]]; if (s0) zstores.push(s0); }
    var zm = _cust2ZoneMix(zstores, day);
    var base = zm.total;
    var curvePerMin = 1 / 1440;
    try {
      if (SIM._curvePerMin && typeof SIM._curvePerMin[hour] === 'number') curvePerMin = SIM._curvePerMin[hour];
    } catch (e) {}
    var acc = (c2.demandAcc[zk] || 0) + base * curvePerMin * minutes;
    var n = Math.floor(acc);
    c2.demandAcc[zk] = acc - n;
    if (n <= 0) continue;
    var slot = _cust2Slot(day, hour);
    var w = {}, wSum = 0;
    for (var sgi = 0; sgi < CUST2_SEGS.length; sgi++) {
      var sg = CUST2_SEGS[sgi];
      var sw = (zm.mix[sg] || 0) * (CUST2_SEG_HOUR_W[slot] ? (CUST2_SEG_HOUR_W[slot][sg] || 1) : 1);
      if (sg === 'tourist') sw *= holidayBoost;
      w[sg] = sw; wSum += sw;
    }
    if (!(wSum > 0)) continue;
    var rng = _cust2Rng(_cust2Hash(SIM.seed + '|' + day + '|' + zk + '|' + sliceKey));
    var segs = [], segCounts = { office: 0, student: 0, family: 0, tourist: 0 };
    for (var pi = 0; pi < n; pi++) {
      var r = rng(), accW = 0, picked = 'office';
      for (var sgi2 = 0; sgi2 < CUST2_SEGS.length; sgi2++) {
        var sg2 = CUST2_SEGS[sgi2];
        accW += (w[sg2] || 0) / wSum;
        if (r < accW) { picked = sg2; break; }
      }
      segs.push(picked); segCounts[picked]++;
    }
    var dEv = _cust2EvB('cust.demand', null, { zone: zk, segCounts: segCounts, total: n, base: Math.round(base * 100) / 100 }, _cust2Rt.signalSeq[zk] || 0);
    var dSeq = dEv ? dEv.seq : 0;
    if (!(c2.firstDemandSeq[day] > 0)) c2.firstDemandSeq[day] = dSeq;
    var cands = _cust2BuildZoneCands(zk, day, brandAdjBySeg, sliceStores, sliceById);
    if (!cands.length) continue;
    /* 性能（v2.0 D3 专项）：效用只依赖（候选，客层），同一切片内候选集固定，同一客层
     * 的所有人共用同一组效用与 top1/top2；每层只算一次（4 层 × 候选数），不再每人
     * 重算（68 候选时每人 68 次 cust2Utility，实测占 cust2 路径约 20%）。
     * 等价性：Gumbel 噪声循环原样保留——每人每候选仍抽一次 rng()，随机流与旧版
     * 逐位一致，选店结果与 uTop2 事件载荷逐位相同。 */
    var utilsBySeg = {};
    for (var pj = 0; pj < n; pj++) {
      var seg = segs[pj];
      var bi = 0, bestV = -Infinity;
      var cached = utilsBySeg[seg];
      if (!cached) {
        var top1 = -Infinity, top2 = -Infinity;
        var us = new Array(cands.length);
        for (var ci = 0; ci < cands.length; ci++) {
          var u = cust2Utility(cands[ci], seg);
          us[ci] = u;
          if (u > top1) { top2 = top1; top1 = u; } else if (u > top2) { top2 = u; }
        }
        cached = utilsBySeg[seg] = { us: us, top1: top1, top2: top2 };
      }
      var utils = cached.us, top1 = cached.top1, top2 = cached.top2;
      for (var cj = 0; cj < cands.length; cj++) {
        var v = utils[cj] + _cust2Gumbel(rng);
        if (v > bestV) { bestV = v; bi = cj; }
      }
      var pc = cands[bi];
      var uTop2 = [Math.round(top1 * 100) / 100, (top2 === -Infinity ? null : Math.round(top2 * 100) / 100)];
      if (pc.kind === 'own') {
        var chEv = _cust2EvB('cust.choose', pc.store.id, { seg: seg, storeId: pc.store.id, uTop2: uTop2 }, dSeq);
        var patience = CUST2_PATIENCE_MIN[seg] * (0.8 + 0.4 * rng());
        /* v2.32 取号叫号：知道前面还有几桌、过号顺延，客人愿意多等一会儿；
         * 流失仍由逐客推进按耐心真产生。未上叫号的店系数恒为 1，
         * 随机流与旧版逐位一致（本行不抽 rng）。 */
        try {
          if (typeof CUST_READY !== 'undefined' && CUST_READY && typeof custJourneyPatienceFactor === 'function') patience *= custJourneyPatienceFactor(pc.store);
        } catch (e) {}
        var channel = _cust2ChannelFor(seg, rng, _cust2Rt.curDelivF * _cust2WxTakeout(pc.store, day));
        var dishId = _cust2PickDish(rng);
        _cust2PendPush(pc.store.id, { seg: seg, channel: channel, patienceMin: patience, causeSeq: chEv ? chEv.seq : 0, dishId: dishId, arriveAbs: abs });
      } else {
        _cust2EvB('cust.choose', null, { seg: seg, rivalId: pc.rival.id, brandId: pc.brandId, uTop2: uTop2 }, dSeq);
        var rc = c2.rivalCaptured[day] || (c2.rivalCaptured[day] = {});
        var rb = rc[pc.brandId] || (rc[pc.brandId] = { office: 0, student: 0, family: 0, tourist: 0, total: 0 });
        rb[seg]++; rb.total++;
        /* 商圈对手合计：一次需求只记一次，归属锚点店（对手店的 anchorStoreId 在
         * 该商圈内的本店，否则商圈内距对手最近的本店）；界面取各店 rivalBySeg 之和。 */
        var anchor = _cust2RivalAnchorStore(pc.rival, zstores);
        if (anchor) {
          var ds = _cust2DayStat(day, anchor.id);
          if (ds) ds.rivalBySeg[seg] = (ds.rivalBySeg[seg] || 0) + 1;
        }
      }
    }
  }
}

/* ---- §5.1 日统计：单店单日条目（不存在即建零值；老档条目缺新字段时补齐） ---- */
function _cust2DayStat(day, storeId) {
  var c2 = cust2State();
  if (!c2) return null;
  if (!c2.dayStats[day]) c2.dayStats[day] = {};
  var ds = c2.dayStats[day][storeId];
  if (!ds) {
    ds = c2.dayStats[day][storeId] = {
      arrivedBySeg: { office: 0, student: 0, family: 0, tourist: 0 },
      paidBySeg: { office: 0, student: 0, family: 0, tourist: 0 },
      lostBySeg: { office: 0, student: 0, family: 0, tourist: 0 },
      lostReason: { queue_full: 0, wait_timeout: 0 },
      rivalBySeg: { office: 0, student: 0, family: 0, tourist: 0 },
      noVisitBySeg: { office: 0, student: 0, family: 0, tourist: 0 },
      waitSumMin: 0, waitN: 0, reviewSum: 0, reviewN: 0, revC: 0,
      arrived: 0, paid: 0, lost: 0,
      lunch: 0, dinner: 0, lunchLost: 0,
      arrivedBySlot: { lunch: 0, dinner: 0 },
      lostBySlot: { lunch: 0, dinner: 0 },
      /* 阶段 5：结账渠道拆分（堂食/外卖/自提）。老档条目读到即补齐（全 0 = 拆分未知，
       * 不是「外卖 0 单」，界面不展示拆分行）。 */
      paidByChannel: { dine: 0, deliv: 0, takeaway: 0 },
      /* v2.46：每类客人结了多少钱、走哪个渠道（常客样子用；与 revC/paidByChannel
       * 同源同笔，只是拆到人身上，不另记一笔账）。老档条目读到即补齐全 0。 */
      revCBySeg: { office: 0, student: 0, family: 0, tourist: 0 },
      channelBySeg: { office: { dine: 0, deliv: 0, takeaway: 0 }, student: { dine: 0, deliv: 0, takeaway: 0 },
        family: { dine: 0, deliv: 0, takeaway: 0 }, tourist: { dine: 0, deliv: 0, takeaway: 0 } },
    };
  }
  /* 老档条目缺 paidByChannel 时补齐（与 lunch/dinner 等缺省补齐同款写法） */
  if (!ds.paidByChannel || typeof ds.paidByChannel !== 'object') ds.paidByChannel = { dine: 0, deliv: 0, takeaway: 0 };
  if (typeof ds.paidByChannel.dine !== 'number') ds.paidByChannel.dine = 0;
  if (typeof ds.paidByChannel.deliv !== 'number') ds.paidByChannel.deliv = 0;
  if (typeof ds.paidByChannel.takeaway !== 'number') ds.paidByChannel.takeaway = 0;
  if (!ds.revCBySeg || typeof ds.revCBySeg !== 'object') ds.revCBySeg = { office: 0, student: 0, family: 0, tourist: 0 };
  if (!ds.channelBySeg || typeof ds.channelBySeg !== 'object') ds.channelBySeg = {};
  for (var _sg = 0; _sg < CUST2_SEGS.length; _sg++) {
    if (typeof ds.revCBySeg[CUST2_SEGS[_sg]] !== 'number') ds.revCBySeg[CUST2_SEGS[_sg]] = 0;
    if (!ds.channelBySeg[CUST2_SEGS[_sg]]) ds.channelBySeg[CUST2_SEGS[_sg]] = { dine: 0, deliv: 0, takeaway: 0 };
  }
  if (typeof ds.lunch !== 'number') ds.lunch = 0;
  if (typeof ds.dinner !== 'number') ds.dinner = 0;
  if (typeof ds.lunchLost !== 'number') ds.lunchLost = 0;
  if (!ds.arrivedBySlot || typeof ds.arrivedBySlot !== 'object') ds.arrivedBySlot = { lunch: ds.lunch || 0, dinner: ds.dinner || 0 };
  if (!ds.lostBySlot || typeof ds.lostBySlot !== 'object') ds.lostBySlot = { lunch: ds.lunchLost || 0, dinner: 0 };
  if (typeof ds.arrived !== 'number') ds.arrived = 0;
  if (typeof ds.paid !== 'number') ds.paid = 0;
  if (typeof ds.lost !== 'number') ds.lost = 0;
  if (typeof ds.revC !== 'number') ds.revC = 0;
  return ds;
}
function _cust2NoteArrived(day, storeId, seg, hour) {
  var ds = _cust2DayStat(day, storeId);
  if (!ds) return;
  ds.arrivedBySeg[seg] = (ds.arrivedBySeg[seg] || 0) + 1;
  ds.arrived++;
  var slot = _cust2SlotOfHour(hour);
  if (slot === 'lunch') { ds.lunch++; ds.arrivedBySlot.lunch++; }
  else if (slot === 'dinner') { ds.dinner++; ds.arrivedBySlot.dinner++; }
}
function _cust2NoteLost(day, storeId, seg, reason, hour) {
  var ds = _cust2DayStat(day, storeId);
  if (!ds) return;
  ds.lostBySeg[seg] = (ds.lostBySeg[seg] || 0) + 1;
  ds.lost++;
  if (ds.lostReason && ds.lostReason[reason] != null) ds.lostReason[reason]++;
  var slot = _cust2SlotOfHour(hour);
  if (slot === 'lunch') { ds.lunchLost++; ds.lostBySlot.lunch++; }
}
function _cust2NotePaid(day, storeId, seg, amountC, channel) {
  var ds = _cust2DayStat(day, storeId);
  if (!ds) return;
  ds.paidBySeg[seg] = (ds.paidBySeg[seg] || 0) + 1;
  ds.paid++;
  if (amountC) ds.revC += amountC;
  /* 阶段 5：渠道拆分（与 paidBySeg 同源，每位结账顾客恰记一次）；
   * channel 非法值时记 dine，不抛错。 */
  var ch = (channel === 'deliv' || channel === 'takeaway' || channel === 'dine') ? channel : 'dine';
  if (!ds.paidByChannel || typeof ds.paidByChannel !== 'object') ds.paidByChannel = { dine: 0, deliv: 0, takeaway: 0 };
  ds.paidByChannel[ch] = (ds.paidByChannel[ch] || 0) + 1;
  /* v2.46 同一笔结账拆到这类客人身上（金额与渠道），供常客样子读数 */
  if (!ds.revCBySeg) ds.revCBySeg = { office: 0, student: 0, family: 0, tourist: 0 };
  if (amountC) ds.revCBySeg[seg] = (ds.revCBySeg[seg] || 0) + amountC;
  if (!ds.channelBySeg) ds.channelBySeg = {};
  if (!ds.channelBySeg[seg]) ds.channelBySeg[seg] = { dine: 0, deliv: 0, takeaway: 0 };
  ds.channelBySeg[seg][ch] = (ds.channelBySeg[seg][ch] || 0) + 1;
}
function _cust2NoteWait(day, storeId, waitMin) {
  var ds = _cust2DayStat(day, storeId);
  if (!ds) return;
  ds.waitSumMin += waitMin;
  ds.waitN++;
}
function _cust2NoteReview(day, storeId, stars) {
  var ds = _cust2DayStat(day, storeId);
  if (!ds) return;
  ds.reviewSum += stars;
  ds.reviewN++;
}

/* ---- §2.4 评价：stars = clamp(round((4.2 − waitPenalty − pricePenalty + segBias + noise)×2)/2, 1, 5) ---- */
function _cust2ReviewStars(waitMin, priceFactor, seg, noise) {
  var waitPenalty = Math.max(0, waitMin - 10) * 0.04;
  var pricePenalty = Math.max(0, priceFactor - 1) * 1.0;
  var segBias = (seg === 'student') ? 0.1 : (seg === 'tourist' ? -0.1 : 0);
  var raw = 4.2 - waitPenalty - pricePenalty + segBias + noise;
  var stars = Math.round(raw * 2) / 2;
  return _cust2Clamp(stars, 1, 5);
}
function _cust2ReviewStarsFor(custId, waitMin, priceFactor, seg) {
  var noise = (_cust2Hash01('review', SIM.day, custId) - 0.5) * 0.6;
  return _cust2ReviewStars(waitMin, priceFactor, seg, noise);
}

/* ---- §5.1 日汇总：日界末尾每店每天 1 条 cust.daySummary 进 Tier A ---- */
function cust2DayClose(day) {
  if (typeof SIM === 'undefined' || !SIM) return;
  var c2 = cust2State();
  if (!c2 || !c2.seeded) return;
  if (typeof day !== 'number') day = SIM.day - 1;
  if (c2.daySummaryDone >= day) return; // 幂等：同日只汇总一次
  c2.daySummaryDone = day;
  var firstSeq = (c2.firstDemandSeq && c2.firstDemandSeq[day]) || 0;
  var stores = [];
  try { stores = SIM.data.stores() || []; } catch (e) {}
  for (var i = 0; i < stores.length; i++) {
    var st = stores[i];
    if (!st || st.id == null) continue;
    var ds = _cust2DayStat(day, st.id);
    var payload = null;
    try { payload = JSON.parse(JSON.stringify(ds)); } catch (e) { payload = ds; }
    /* Tier A 唯一顾客事件：不用 SIM._ev（它按当前 SIM.day 盖章，日界时已是新日），
     * 直接写 EVLOG.record，day 显式取结算日。 */
    if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') {
      try {
        EVLOG.record({ seq: 0, day: day, min: 0, kind: 'cust.daySummary', actor: 'SIM', storeId: st.id, payload: payload, causeSeq: firstSeq });
      } catch (e) {}
    }
  }
  /* 滚动清理：dayStats 只留近 7 天（口碑域读 day-1，不清它）；同理 rivalCaptured / firstDemandSeq */
  var cut = day - 7;
  for (var d in c2.dayStats) { if (+d <= cut) delete c2.dayStats[d]; }
  if (c2.rivalCaptured) { for (var d2 in c2.rivalCaptured) { if (+d2 <= cut) delete c2.rivalCaptured[d2]; } }
  if (c2.firstDemandSeq) { for (var d3 in c2.firstDemandSeq) { if (+d3 <= cut) delete c2.firstDemandSeq[d3]; } }
  c2._day = day;
}

/* ---- 只读查询（供 sel 薄代理与界面） ---- */
function cust2TodayArrived(storeId) {
  var c2 = cust2State();
  var day = (typeof SIM !== 'undefined' && SIM) ? SIM.day : -1;
  if (c2 && c2.dayStats && c2.dayStats[day]) {
    if (storeId != null) {
      var ds = c2.dayStats[day][storeId];
      return ds ? (ds.arrived || 0) : 0;
    }
    var n = 0;
    for (var k in c2.dayStats[day]) n += (c2.dayStats[day][k].arrived || 0);
    return n;
  }
  return 0;
}
function cust2SegMixToday() {
  var c2 = cust2State();
  var day = (typeof SIM !== 'undefined' && SIM) ? SIM.day : -1;
  var mix = { office: 0, student: 0, family: 0, tourist: 0 }, total = 0;
  if (c2 && c2.dayStats && c2.dayStats[day]) {
    for (var k in c2.dayStats[day]) {
      var ds = c2.dayStats[day][k];
      if (!ds || !ds.arrivedBySeg) continue;
      for (var s = 0; s < CUST2_SEGS.length; s++) {
        var v = ds.arrivedBySeg[CUST2_SEGS[s]] || 0;
        mix[CUST2_SEGS[s]] += v; total += v;
      }
    }
  }
  if (total > 0) {
    for (var j = 0; j < CUST2_SEGS.length; j++) mix[CUST2_SEGS[j]] /= total;
    return mix;
  }
  return { office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 };
}
function cust2Queue(storeId) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var stores = SIM.data.stores() || [];
      for (var i = 0; i < stores.length; i++) {
        if (stores[i].id === storeId) {
          var f = SIM.flowState(stores[i]);
          return f ? (f.queue || 0) : 0;
        }
      }
    }
  } catch (e) {}
  return 0;
}
function cust2LostToday(storeId) {
  var c2 = cust2State();
  var day = (typeof SIM !== 'undefined' && SIM) ? SIM.day : -1;
  if (c2 && c2.dayStats && c2.dayStats[day]) {
    if (storeId != null) {
      var ds = c2.dayStats[day][storeId];
      return ds ? (ds.lost || 0) : 0;
    }
    var n = 0;
    for (var k in c2.dayStats[day]) n += (c2.dayStats[day][k].lost || 0);
    return n;
  }
  return 0;
}
function cust2RivalCaptured(day, brandId) {
  var c2 = cust2State();
  if (!c2 || !c2.rivalCaptured) return {};
  if (typeof day === 'number') {
    var rc = c2.rivalCaptured[day] || {};
    if (brandId) return rc[brandId] || { office: 0, student: 0, family: 0, tourist: 0, total: 0 };
    return rc;
  }
  return c2.rivalCaptured;
}
function cust2DayStat(day, storeId) {
  var c2 = cust2State();
  if (!c2 || !c2.dayStats || !c2.dayStats[day]) return null;
  return (storeId != null) ? (c2.dayStats[day][storeId] || null) : c2.dayStats[day];
}

/* ---- 对外对象 ---- */
var CUST2 = {
  state: cust2State, ensure: cust2Ensure, demandBase: custDemandBase, custDemandBase: custDemandBase,
  utility: cust2Utility, chooseProbs: cust2ChooseProbs, chooseProb: cust2ChooseProb,
  demandSlice: cust2DemandSlice, dayClose: cust2DayClose, resetRng: cust2ResetRng, resetRuntime: cust2ResetRuntime,
  todayArrived: cust2TodayArrived, segMixToday: cust2SegMixToday, queue: cust2Queue,
  lostToday: cust2LostToday, rivalCaptured: cust2RivalCaptured, dayStat: cust2DayStat,
};

CUST2_READY = true;
