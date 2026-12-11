/* ================= 竞争系统 · rivals.js（v1.3 一期） =================
 * 依据：sandbox/COMPETITION-DESIGN.md（下称「稿」）。本文件只实现一期范围：
 *   竞争域 GAME.state.rivals（懒种子）+ 4 品牌 / 4 家广州实体店种子；
 *   行为 ① 贴身开店（公示 → 筹备 → 开业 → 距离压力）；
 *   行为 ② 促销 / 价格战（堂食侧，味先生主力 + 新店开业首周跟促）；
 *   对手日结（对手自己的账，只动 brands[].cash，不进玩家现金 / 损益，稿 §2.2 / §6.3）；
 *   竞争系数纯函数（稿 §6.1，唯一注入口，乘入 SIM.expectedTraffic 由拼接方完成）；
 *   rivalSyncBIZ() 每日回写展示层 BIZ.rivals（稿 §2.4）；
 *   竞品情报 / 城市总览竞争动态的数据与渲染函数（稿 §8，读真实域数据）；
 *   玩家杠杆 priceFactor 四档读写（稿 §5.2，缺省 1.0，AVG_TICKET=33 不动）。
 * 二期 / 三期只留接口守卫、不实现：挖角 poachStart / poachResolve（稿 §3.3，二期）、
 *   抢点 watchSite / takeSite / lockSite（稿 §3.4，三期）、点都德外卖促销的自动发起
 *   （稿 §6.2，二期；delivFactor 函数已备，堂食侧不压）。
 * 存档：GAME.state.rivals 随 buildSavePayload 整体克隆自动进 twin_save_v1（稿 §9），
 *   本文件不碰存档格式；恢复衔接见 COMPETITION-SPLICE.md。
 * 代码风格：普通 var + 全局函数声明，跨模块一律 typeof 守卫（参考 delivery.js）。
 * 界面文案红线：本文件产出的所有界面文字只写游戏世界里的事（谁在哪开了店、
 *   还有几天开业、哪家在做活动），不出现实现口径类表述。
 * 参数区位置：本文件头注释之后即参数区（RIVAL_* 常量），可调数值集中于此。
 */

/* ================= 参数区（数值集中于此，函数内不散写魔法数） =================
 * 每项标注稿出处；稿未给数值的（如对手初始资金）在此暂定并标注「暂定」，日后只改这里。 */

/* 强度档位（稿 §11 选择题 1，推荐值「中等」）：系数下限 / 观察期天数 / 同时进行动作上限 */
var RIVAL_STRENGTH_TABLE = {
  '温和': { floor: 0.82, observeDays: 45, maxActive: 3 },
  '中等': { floor: 0.72, observeDays: 30, maxActive: 3 },
  '狠':   { floor: 0.62, observeDays: 21, maxActive: 4 },
};
var RIVAL_STRENGTH = '中等';                                   // 稿 §11-1 推荐值
var RIVAL_PARAM = RIVAL_STRENGTH_TABLE[RIVAL_STRENGTH];
var RIVAL_FACTOR_FLOOR = RIVAL_PARAM.floor;                    // 单店竞争系数下限 0.72（稿 §6.1 / §7）
var RIVAL_OBSERVE_DAYS = RIVAL_PARAM.observeDays;              // 观察期 30 天（稿 §7 / §11-3 推荐值）
var RIVAL_MAX_ACTIVE = RIVAL_PARAM.maxActive;                  // 全场同时进行动作封顶（稿 §7）
/* 梯次开放（稿 §7）：观察期满先开促销，其后 +7 天开开店 / 抢点，再 +7 天开挖角；
 * 老存档（种子日已过排期）从种子日起算 7 天宽限再逐步开放——实现见 rivalState() 的 unlock 计算。 */
var RIVAL_UNLOCK_GAP_DAYS = 7;
/* 距离分档（稿 §3.1 / §6.1）：[上限公里, 系数]，超过最大档不压 */
var RIVAL_DIST_TIERS = [[0.5, 0.82], [1.0, 0.88], [2.0, 0.94]];
var RIVAL_KIND_MISMATCH = 0.3;                                 // 品类不同：系数 ×(1+(1-系数)×0.3)（稿 §6.1 原式）
/* 促销（稿 §3.2 / §5 / §6.1）：定案口径按 §5 方向——跟降使价差缩小、被吸走变少：
 * 价差 = 我方 priceFactor − 对手 priceIdx；价差 ≤ 一档（0.05）视为价格追平，
 * 系数回到上限 0.96（余下 4% 是促销本身的广告/新鲜感拉力，与价格无关）；
 * 价差每再大 0.05，系数 −0.04（斜率 0.8）；不跟降（价差 0.15）时为下限 0.88。
 * 注：稿 §6.1 印出的原式符号与 §5 相反（按原式跟降反而被吸走更多），
 * 2026-12-04 深测裁定按 §5 实现，§6.1 原式作废，本注释即现行口径。 */
var RIVAL_PROMO_BASE = 0.88;
var RIVAL_PROMO_CAP = 0.96;
var RIVAL_PROMO_PARITY = 0.05;
var RIVAL_PROMO_SLOPE = 0.8;
var RIVAL_PROMO_MIN_DAYS = 7, RIVAL_PROMO_MAX_DAYS = 14;       // 促销时长（稿 §3.2）
var RIVAL_PROMO_BURN_MIN = 3000, RIVAL_PROMO_BURN_MAX = 6000;  // 促销烧钱 ¥/日（稿 §3.2）
var RIVAL_PROMO_GAP_DAYS = 10;                                 // 同品牌两场促销最小间隔（稿 §3.2）
var RIVAL_PROMO_CHANCE = 0.25;                                 // 闸门全开后味先生每日发起概率（确定性随机判定）
var RIVAL_PROMO_RADIUS_KM = 2.0;                               // 促销作用半径（稿 §3.2）
var RIVAL_DELIV_PROMO_FACTOR = 0.92;                           // 外卖促销压外卖需求（稿 §6.2，二期自动发起）
var RIVAL_DELIV_FOCUS_MIN = 80;                                // delivFocus 达标线（稿 §6.2「达标」暂定 80）
/* 贴身开店（稿 §3.1） */
var RIVAL_OPEN_COST_MIN = 400000, RIVAL_OPEN_COST_MAX = 800000; // 开一家店 ¥40–80 万（稿 §3.1）
var RIVAL_PREP_MIN_DAYS = 12, RIVAL_PREP_MAX_DAYS = 20;         // 筹备期（稿 §3.1）
var RIVAL_OPEN_GAP_DAYS = 25;                                   // 全场对手合计每 25 天最多新开 1 家（稿 §3.1）
var RIVAL_OPEN_RADIUS_KM = 1.5;                                 // 触发 / 排他半径：1.5 km 内无同品牌店（稿 §3.1）
var RIVAL_OPEN_NEAR_MIN_KM = 0.4, RIVAL_OPEN_NEAR_MAX_KM = 1.2; // 新店贴身距离区间（暂定，落在 1 km 档内）
var RIVAL_OPEN_CHANCE = 0.10;                                   // 闸门全开后单品牌每日发起概率（确定性随机判定）
var RIVAL_OPEN_HEALTH_MIN = 85;                                 // 触发条件之一：目标店健康 ≥85（稿 §3.1）
var RIVAL_OPEN_BRAND_ORDER = ['yuechen', 'laoguang'];           // 粤陈记优先、老广记次之（稿 §3.1）
/* 对手日结（稿 §6.3③，估算账，只为资金自洽）：单店日毛利 = 座位 × 4.5 × priceIdx × (quality/100) × 客单价 × 毛利率 */
var RIVAL_SETTLE_TICKET = 33;                                   // 与 SIM.AVG_TICKET 同值（只读引用，不改它）
var RIVAL_SETTLE_MARGIN = 0.15;                                 // 对手单店毛利率（暂定）
var RIVAL_SETTLE_TURNS = 4.5;                                   // 与 expectedTraffic 的座位翻台口径同值
/* 资金闸门（稿 §7）：cash 低于守势线自动转守势（只维持、不进攻）直到回血 */
var RIVAL_DEFENSIVE_CASH = 350000;
/* 威胁等级（稿 §2.4：由该品牌对我方造成的总压力算）：各店 (1−该品牌在该店的合并系数) 求和 */
var RIVAL_THREAT_HIGH = 0.22, RIVAL_THREAT_MID = 0.07;
/* 调价（稿 §5.2）：四档 + 每档客流弹性（降价 +6%/档、涨价 −5%/档，明码标价） */
var RIVAL_PRICE_TIERS = [0.85, 0.9, 1.0, 1.1];
var RIVAL_PRICE_TRAFFIC = { '0.85': 1.09, '0.9': 1.06, '1': 1.0, '1.1': 0.95 };
var RIVAL_LOG_CAP = 120;                                        // 大事记上限，超了裁最旧（稿 §2.1）
var RIVAL_SEED_RNG = 20261204;                                  // 模块确定性随机种子基数（实际种子存域内 rngSeed，随档走）
var RIVAL_BRAND_COLORS = { yuechen: '#C0452F', weixiansheng: '#E07B39', laoguang: '#3E7CB1', diandou: '#7A9E43' }; // 地图标记品牌色（二期地图用，稿 §2.3）

/* 品牌种子（稿 §2.2；cash 为稿未给数值的暂定值，按店数 / 财力排：老广记钱多店多、
 * 粤陈记高端、味先生走量、点都德小而专——日后只改这里） */
var RIVAL_BRAND_SEED = [
  { id: 'yuechen',     name: '粤陈记',       trait: '品质高端', aggr: 70, priceIdx: 1.15, quality: 88, delivFocus: 20, storesGZ: 14, cash: 2600000, kind: '粤菜', dynamic: '珠江新城新开旗舰店 · 距我方 800 米' },
  { id: 'weixiansheng', name: '味先生',      trait: '低价走量', aggr: 80, priceIdx: 0.85, quality: 62, delivFocus: 45, storesGZ: 9,  cash: 1500000, kind: '快餐', dynamic: '工作日双人餐 6.8 折促销中' },
  { id: 'laoguang',    name: '老广记',       trait: '快速扩张', aggr: 75, priceIdx: 0.95, quality: 70, delivFocus: 30, storesGZ: 22, cash: 4200000, kind: '粤菜', dynamic: '老字号品牌 · 推出平价快餐线' },
  { id: 'diandou',     name: '点都德式茶楼', trait: '外卖专攻', aggr: 50, priceIdx: 1.0,  quality: 78, delivFocus: 90, storesGZ: 6,  cash: 1200000, kind: '茶楼', dynamic: '早茶时段排队王 · 客群重叠低' },
];
/* 实体店种子（稿 §2.3：先行落地 4 家，与 BIZ.rivals 现有文案对应，不凭空新增）；
 * anchorName / anchorZone 用于在玩家门店表里找锚点店；distKm 为对锚点店的距离（设计值） */
var RIVAL_STORE_SEED = [
  { id: 'rs-yuechen-zjxc', brandId: 'yuechen', name: '粤陈记·珠江新城旗舰店', zone: '珠江新城', kind: '粤菜', anchorName: '行无疆·广州1店', anchorZone: '珠江新城', distKm: 0.8, seats: 90, openedAgo: 6 },
  { id: 'rs-wei-kechun', brandId: 'weixiansheng', name: '味先生·客村店', zone: '客村商圈', kind: '快餐', anchorName: '', anchorZone: '客村', distKm: 0.9, seats: 60, openedAgo: 40, promoSeed: true },
  { id: 'rs-laoguang-jnx', brandId: 'laoguang', name: '老广记·江南西店', zone: '江南西商圈', kind: '粤菜', anchorName: '', anchorZone: '江南西', distKm: 1.1, seats: 70, openedAgo: 90 },
  { id: 'rs-diandou-tx', brandId: 'diandou', name: '点都德式茶楼·体育西店', zone: '体育西商圈', kind: '茶楼', anchorName: '', anchorZone: '体育西', distKm: 0.7, seats: 80, openedAgo: 60 },
];
/* 无锚点门店坐标时用的商圈中心 [lng, lat]（与 citystats 区中心口径接近，仅作回退） */
var RIVAL_ZONE_CENTER = { '珠江新城': [113.325, 23.117], '客村': [113.317, 23.095], '江南西': [113.265, 23.095], '体育西': [113.325, 23.135] };

var RIVALS_READY = false; // 就绪旗：函数声明会提升、var 初始化不会，守卫只认它（同 DELIV_READY 教训）

/* ================= 工具：确定性随机 / 距离 / 玩家门店 =================
 * 判定随机与 SIM 同源风格（mulberry 式，见 sim.js _simRng / delivery.js _delivRng）：
 * SIM 未暴露可调用的种子随机函数，故本模块自带带种子的确定性随机——种子 = 域内 rngSeed
 * （随存档走）拼 day + brandId + salt，同存档同天数重跑结果一致（稿 §3 总则 / §6.3）。 */
function _rivalHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _rivalRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function rivalRand(day, brandId, salt) {
  var st = null; try { st = GAME.state.rivals; } catch (e) {}
  var base = (st && st.rngSeed) ? st.rngSeed : RIVAL_SEED_RNG;
  return _rivalRng(base + _rivalHash(day + '|' + brandId + '|' + salt))();
}
function _rivalClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _rivalDistKm(aLat, aLng, bLat, bLng) {
  if (typeof aLat !== 'number' || typeof aLng !== 'number' || typeof bLat !== 'number' || typeof bLng !== 'number') return null;
  var dLat = (aLat - bLat) * 111.32, dLng = (aLng - bLng) * 111.32 * Math.cos(aLat * Math.PI / 180);
  return Math.sqrt(dLat * dLat + dLng * dLng);
}
function _rivalPlayerStores() {
  var list = [];
  try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  return list;
}
var _rivalTickDay = null; // 日推进补跑期间正在处理的那一天（见 rivalDayTick），平时为 null
function _rivalNowDay() {
  if (typeof _rivalTickDay === 'number') return _rivalTickDay;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return 214;
}
/* 对手店到某玩家店的距离：锚点店用种子 / 立项时记下的 distKm；有双方坐标用直线距离；
 * 都没有时同商圈记 1.2 km、异商圈视为 99 km（不产生压力）。 */
function _rivalStoreDist(rStore, pStore) {
  if (!rStore || !pStore) return 99;
  if (rStore.anchorStoreId != null && String(rStore.anchorStoreId) === String(pStore.id) && typeof rStore.distKm === 'number') return rStore.distKm;
  var d = _rivalDistKm(rStore.lat, rStore.lng, (typeof pStore.lat === 'number') ? pStore.lat : null, (typeof pStore.lng === 'number') ? pStore.lng : null);
  if (d != null) return d;
  if (rStore.zone && pStore.zone && String(pStore.zone).indexOf(String(rStore.zone).replace(/商圈$/, '')) >= 0) return 1.2;
  return 99;
}
function _rivalKindMatch(rStore, pStore) {
  if (!rStore || !pStore) return false;
  if (rStore.kind && pStore.kind) return rStore.kind === pStore.kind;
  return false; // 品类不明按不同处理（压力打折，不凭空全额）
}
function _rivalDistTier(distKm) {
  for (var i = 0; i < RIVAL_DIST_TIERS.length; i++) if (distKm <= RIVAL_DIST_TIERS[i][0]) return RIVAL_DIST_TIERS[i][1];
  return 1;
}
function _rivalApplyKind(f, sameKind) {
  if (f >= 1 || sameKind) return f;
  return f * (1 + (1 - f) * RIVAL_KIND_MISMATCH); // 稿 §6.1 原式
}

/* ================= 状态：GAME.state.rivals 懒种子（稿 §2.1，照 delivery.js dstate 写法） ================= */
function rivalState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null; } catch (e) { st = null; }
  if (!st) {
    st = rivalSeed(_rivalNowDay());
    try { GAME.state.rivals = st; } catch (e) {}
    rivalRecomputePressure(st, _rivalNowDay());
    rivalSyncBIZ();
  }
  /* 老存档缺新字段按缺省补齐（稿 §9） */
  if (!Array.isArray(st.brands)) st.brands = [];
  if (!Array.isArray(st.stores)) st.stores = [];
  if (!st.pressure || typeof st.pressure !== 'object') st.pressure = {};
  if (!Array.isArray(st.poach)) st.poach = [];           // 二期挖角（稿 §3.3），一期恒空
  if (!st.siteWatch || typeof st.siteWatch !== 'object') st.siteWatch = {}; // 三期抢点（稿 §3.4），一期恒空
  if (!Array.isArray(st.log)) st.log = [];
  if (!Array.isArray(st.settleLog)) st.settleLog = [];   // 对手日结审计（与大事记分开，免刷屏）
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = -1;
  if (typeof st.rngSeed !== 'number') st.rngSeed = RIVAL_SEED_RNG;
  if (!st.unlock) st.unlock = rivalUnlockFor(st.seedDay || _rivalNowDay());
  return st;
}
function rivalUnlockFor(seedDay) {
  /* 新档（种子日在开局排期内）：观察期 214 起 30 天 → 促销 244 / 开店·抢点 251 / 挖角 258（稿 §7）；
   * 老存档（种子日已过开局排期）：从种子日起 7 天宽限后梯次开放。 */
  var fresh = (seedDay <= 214 + RIVAL_OBSERVE_DAYS);
  var promoDay = fresh ? (214 + RIVAL_OBSERVE_DAYS) : (seedDay + RIVAL_UNLOCK_GAP_DAYS);
  return {
    promo: promoDay,
    open: promoDay + RIVAL_UNLOCK_GAP_DAYS,
    site: promoDay + RIVAL_UNLOCK_GAP_DAYS,
    poach: promoDay + RIVAL_UNLOCK_GAP_DAYS * 2,
  };
}
function _rivalAnchorFor(seed, stores) {
  var i, s;
  if (seed.anchorName) { for (i = 0; i < stores.length; i++) { s = stores[i]; if (s.name === seed.anchorName) return s; } }
  if (seed.anchorZone) { for (i = 0; i < stores.length; i++) { s = stores[i]; if (s.city === '广州' && s.zone && String(s.zone).indexOf(seed.anchorZone) >= 0) return s; } }
  for (i = 0; i < stores.length; i++) { if (stores[i].city === '广州') return stores[i]; }
  return null;
}
function rivalSeed(seedDay) {
  var stores = _rivalPlayerStores();
  var st = {
    brands: [], stores: [], pressure: {}, poach: [], siteWatch: {},
    log: [], settleLog: [], seq: 0, _day: seedDay, rngSeed: RIVAL_SEED_RNG,
    seedDay: seedDay, lastOpenDay: -999, unlock: rivalUnlockFor(seedDay),
  };
  RIVAL_BRAND_SEED.forEach(function (b, i) {
    st.brands.push({
      id: b.id, name: b.name, trait: b.trait, cash: b.cash, aggr: b.aggr,
      priceIdx: b.priceIdx, quality: b.quality, delivFocus: b.delivFocus,
      storesGZ: b.storesGZ, kind: b.kind, color: RIVAL_BRAND_COLORS[b.id] || '#999999',
      nextActDay: seedDay + 3 + i * 2, stance: '进攻', dynamic: b.dynamic,
      backlashUntil: 0, backlashMult: 0.5, // 二期 · 抹黑反噬窗口（CRISIS-DESIGN §8.1）
    });
  });
  RIVAL_STORE_SEED.forEach(function (sd) {
    var anchor = _rivalAnchorFor(sd, stores);
    var lat = null, lng = null;
    if (anchor && typeof anchor.lat === 'number' && typeof anchor.lng === 'number') {
      var h = _rivalHash(sd.id);
      lat = +(anchor.lat + (((h % 9) - 4) * 0.0018)).toFixed(5);   // 确定性偏移（稿 §2.3，不用随机数）
      lng = +(anchor.lng + ((((h >> 4) % 9) - 4) * 0.0022)).toFixed(5);
    } else if (RIVAL_ZONE_CENTER[sd.anchorZone]) {
      lng = RIVAL_ZONE_CENTER[sd.anchorZone][0]; lat = RIVAL_ZONE_CENTER[sd.anchorZone][1];
    }
    var rs = {
      id: sd.id, brandId: sd.brandId, name: sd.name, zone: sd.zone, kind: sd.kind,
      lat: lat, lng: lng, anchorStoreId: anchor ? anchor.id : null, distKm: sd.distKm,
      state: '营业中', openDay: seedDay - (sd.openedAgo || 0), promoUntil: 0, promoStartDay: 0,
      promoKind: '', promoChannel: 'dinein', seats: sd.seats,
    };
    if (sd.promoSeed) { // 与 BIZ 文案对齐：味先生种子时正在做双人餐活动（既有状态，非观察期新动作）
      rs.promoStartDay = seedDay - 2; rs.promoUntil = seedDay + 5; rs.promoKind = '工作日双人餐 6.8 折';
    }
    st.stores.push(rs);
  });
  return st;
}
function rivalBrand(id) {
  var st = rivalState();
  for (var i = 0; i < st.brands.length; i++) if (st.brands[i].id === id) return st.brands[i];
  return null;
}
function rivalStoreById(id) {
  var st = rivalState();
  for (var i = 0; i < st.stores.length; i++) if (st.stores[i].id === id) return st.stores[i];
  return null;
}

/* ================= 大事记 / 事件 / 动态 ================= */
function rivalLog(st, brandId, kind, text, day) {
  st.log.push({ day: day, brandId: brandId, kind: kind, text: text });
  if (st.log.length > RIVAL_LOG_CAP) st.log.splice(0, st.log.length - RIVAL_LOG_CAP);
}
function rivalEvent(text, sub) {
  try {
    if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) EVENTS.unshift({ ic: '🆚', tx: text, sub: sub || '竞品动态 · 实时推送', fly: null });
  } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '竞品情报', text, '经营'); } catch (e) {}
}

/* ================= 竞争系数（稿 §6.1：纯函数，无副作用、不写状态） ================= */
/* 单来源系数明细：返回 [{brandId, kind:'distance'|'promo', factor, note}]（note 为世界内说法） */
function rivalPressureParts(store, day) {
  var parts = [];
  if (!store) return parts;
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null; } catch (e) { st = null; }
  if (!st || !Array.isArray(st.stores)) return parts;
  if (typeof day !== 'number') day = _rivalNowDay();
  var myPrice = rivalGetPriceFactor(store);
  st.stores.forEach(function (rs) {
    if (rs.state !== '营业中') return;
    if (typeof rs.openDay === 'number' && rs.openDay > day) return;
    var brand = null;
    for (var i = 0; i < st.brands.length; i++) if (st.brands[i].id === rs.brandId) brand = st.brands[i];
    var dist = _rivalStoreDist(rs, store);
    var sameKind = _rivalKindMatch(rs, store);
    var df = _rivalDistTier(dist);
    if (df < 1) {
      parts.push({ brandId: rs.brandId, kind: 'distance', factor: _rivalReliefFactor(brand, _rivalApplyKind(df, sameKind), day), note: rs.name + '就在附近（约 ' + (Math.round(dist * 10) / 10) + ' 公里）' });
    }
    /* 促销：2 km 内、同品类（或同商圈）才压堂食；外卖渠道促销不走这里（稿 §6.1 / §6.2） */
    if (rs.promoUntil && day >= (rs.promoStartDay || 0) && day <= rs.promoUntil && rs.promoChannel !== 'deliv') {
      var inRange = dist <= RIVAL_PROMO_RADIUS_KM;
      var kindOk = sameKind || (rs.zone && store.zone && String(store.zone).indexOf(String(rs.zone).replace(/商圈$/, '')) >= 0);
      if (inRange && kindOk && brand) {
        var gap = myPrice - (brand.priceIdx || 1);
        var pf = RIVAL_PROMO_CAP - RIVAL_PROMO_SLOPE * Math.max(0, gap - RIVAL_PROMO_PARITY);
        pf = _rivalClamp(pf, RIVAL_PROMO_BASE, RIVAL_PROMO_CAP);
        // v1.6 沉浸感 #5：玩家选了「不跟降，做促销」且促销在烧钱时，客流系数回到 0.96
        try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPromoActiveFor === 'function' && immPromoActiveFor(store.id, day)) pf = RIVAL_PROMO_CAP; } catch (e) {}
        parts.push({ brandId: rs.brandId, kind: 'promo', factor: _rivalReliefFactor(brand, pf, day), note: rs.name + '正在做「' + (rs.promoKind || '限时活动') + '」' });
      }
    }
  });
  return parts;
}
/* 稿 §6.1 的 rivalPressureFactor：各来源连乘，下限 RIVAL_FACTOR_FLOOR(0.72) */
function rivalPressureFactor(store, day) {
  var parts = rivalPressureParts(store, day), f = 1;
  for (var i = 0; i < parts.length; i++) f *= parts[i].factor;
  return Math.max(RIVAL_FACTOR_FLOOR, f);
}
/* 二期 · 抹黑反噬（CRISIS-DESIGN §8.1）：该品牌被揭穿抹黑后窗口期内，其贴身
 * 门店施加的竞争压力减半——压力效果减半（系数向 1 靠拢一半），走既有压力重算，
 * 不新造系数；窗口按品牌 backlashUntil 计，过期自动恢复。 */
function _rivalReliefFactor(brand, factor, day) {
  if (!brand || typeof brand.backlashUntil !== 'number' || day > brand.backlashUntil) return factor;
  var m = (typeof brand.backlashMult === 'number') ? brand.backlashMult : 0.5;
  return 1 - (1 - factor) * m;
}
/* 外卖侧系数（稿 §6.2）：点都德外卖促销期间 0.92，否则 1；拼接方乘进 delivDemandFactor 结果 */
function rivalDelivFactor(day) {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null; } catch (e) { st = null; }
  if (!st || !Array.isArray(st.stores)) return 1;
  if (typeof day !== 'number') day = _rivalNowDay();
  for (var i = 0; i < st.stores.length; i++) {
    var rs = st.stores[i];
    if (rs.state !== '营业中' || !rs.promoUntil || day < (rs.promoStartDay || 0) || day > rs.promoUntil || rs.promoChannel !== 'deliv') continue;
    var brand = null;
    for (var j = 0; j < st.brands.length; j++) if (st.brands[j].id === rs.brandId) brand = st.brands[j];
    if (brand && (brand.delivFocus || 0) >= RIVAL_DELIV_FOCUS_MIN) return RIVAL_DELIV_PROMO_FACTOR;
  }
  return 1;
}

/* ================= 调价 priceFactor（稿 §5.2：门店对象字段，本域管理缺省） ================= */
function rivalGetPriceFactor(store) {
  if (!store) return 1.0;
  var v = (typeof store.priceFactor === 'number') ? store.priceFactor : 1.0; // 老存档无字段按 1.0 读（稿 §9）
  return RIVAL_PRICE_TIERS.indexOf(v) >= 0 ? v : 1.0;
}
function rivalSetPriceFactor(store, v) {
  if (!store || RIVAL_PRICE_TIERS.indexOf(v) < 0) return false;
  store.priceFactor = v;
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) { GAME._bump(); GAME.emit('stores', { type: 'priceFactor', id: store.id, priceFactor: v }); } } catch (e) {}
  return true;
}
/* 价格客流弹性（稿 §5.2：降价 +6%/档、涨价 −5%/档）；缺省 1.0 时恒 1，不动存量数字 */
function rivalPriceTrafficFactor(store) {
  var v = rivalGetPriceFactor(store);
  var f = RIVAL_PRICE_TRAFFIC[String(v)];
  return (typeof f === 'number') ? f : 1;
}

/* ================= 派生：威胁 / 进行中动作 / 压力重算（稿 §2.4） ================= */
function rivalThreatOf(st, brandId) {
  var total = 0, day = _rivalNowDay();
  _rivalPlayerStores().forEach(function (ps) {
    var parts = rivalPressureParts(ps, day), f = 1, hit = false;
    parts.forEach(function (p) { if (p.brandId === brandId) { f *= p.factor; hit = true; } });
    if (hit) total += (1 - f);
  });
  (st.stores || []).forEach(function (rs) { if (rs.brandId === brandId && rs.state === '筹备中') total += 0.08; });
  return total >= RIVAL_THREAT_HIGH ? '高' : total >= RIVAL_THREAT_MID ? '中' : '低';
}
function rivalActiveActions() {
  var st = rivalState(), day = _rivalNowDay(), out = [];
  st.stores.forEach(function (rs) {
    var brand = rivalBrand(rs.brandId);
    if (rs.state === '筹备中') out.push({ kind: 'open', brandId: rs.brandId, brandName: brand ? brand.name : '', storeId: rs.id, storeName: rs.name, daysLeft: Math.max(0, (rs.openDay || day) - day), text: rs.name + '筹备中，还有 ' + Math.max(0, (rs.openDay || day) - day) + ' 天开业' });
    if (rs.state === '营业中' && rs.promoUntil && day <= rs.promoUntil) out.push({ kind: 'promo', brandId: rs.brandId, brandName: brand ? brand.name : '', storeId: rs.id, storeName: rs.name, daysLeft: Math.max(0, rs.promoUntil - day), text: rs.name + '「' + (rs.promoKind || '限时活动') + '」进行中，还剩 ' + Math.max(0, rs.promoUntil - day) + ' 天' });
  });
  return out;
}
function rivalRecomputePressure(st, day) {
  st.pressure = {};
  _rivalPlayerStores().forEach(function (ps) {
    var parts = rivalPressureParts(ps, day), f = 1;
    parts.forEach(function (p) { f *= p.factor; });
    st.pressure[ps.id] = { factor: Math.max(RIVAL_FACTOR_FLOOR, f), parts: parts, day: day };
  });
  return st.pressure;
}

/* ================= 回写展示层 BIZ.rivals（稿 §2.4） =================
 * 回写方式：BIZ.rivals 是 4 行数组 [品牌, '广州 N 家', 动态文案, 威胁等级]，按品牌名对行、
 * 整行替换三个动态字段（店数取 brands[].storesGZ、动态取该品牌最近一条大事记或当前状态、
 * 威胁取 rivalThreatOf）。营销页 secMarket 与城市总览 cityRivals() 的读取形状不变。 */
function rivalSyncBIZ() {
  var st = rivalState(), biz = null;
  try { biz = (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.rivals)) ? BIZ : null; } catch (e) { biz = null; }
  if (!biz) return false;
  st.brands.forEach(function (b) {
    var dyn = b.dynamic || '';
    for (var i = st.log.length - 1; i >= 0; i--) { if (st.log[i].brandId === b.id) { dyn = st.log[i].text; break; } }
    var row = null;
    for (var j = 0; j < biz.rivals.length; j++) if (biz.rivals[j][0] === b.name) { row = biz.rivals[j]; break; }
    var fresh = [b.name, '广州 ' + (b.storesGZ || 0) + ' 家', dyn, rivalThreatOf(st, b.id)];
    if (row) { row[1] = fresh[1]; row[2] = fresh[2]; row[3] = fresh[3]; }
    else biz.rivals.push(fresh);
  });
  return true;
}

/* ================= 对手行为（一期：开店 / 促销；其余守卫） ================= */
function _rivalActiveCount(st) {
  var day = _rivalNowDay(), n = 0;
  st.stores.forEach(function (rs) {
    if (rs.state === '筹备中') n++;
    if (rs.state === '营业中' && rs.promoUntil && day <= rs.promoUntil) n++;
  });
  return n;
}
function _rivalSpend(st, brand, amount, kind, text, day) {
  amount = Math.round(amount || 0);
  if (amount <= 0) return true;
  brand.cash -= amount;
  rivalLog(st, brand.id, kind, text + '（花了 ¥' + amount.toLocaleString() + '）', day);
  return brand.cash >= 0;
}
/* 二期 · 外部支出/扣款写口（CRISIS-DESIGN §17）：危机域经此二口动对手 cash，
 * 危机模块绝不直改 rivals 状态。externalSpend：对手花钱（如雇水军），账上不够
 * 不执行；externalDebit：反制索赔扣款，按实扣（账上不够扣多少是多少），返回实扣额。 */
function rivalExternalSpend(brandId, amount, kind, text) {
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return false;
  amount = Math.round(amount || 0);
  if (amount <= 0) return true;
  if (brand.cash < amount) return false;
  _rivalSpend(st, brand, amount, kind || 'spend', text || (brand.name + '对外支出'), day);
  rivalSyncBIZ();
  return true;
}
function rivalExternalDebit(brandId, amount, kind, text) {
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return 0;
  amount = Math.round(amount || 0);
  if (amount <= 0) return 0;
  var actual = Math.min(amount, Math.max(0, brand.cash));
  if (actual <= 0) return 0;
  _rivalSpend(st, brand, actual, kind || 'debit', text || (brand.name + '被扣款'), day);
  rivalSyncBIZ();
  return actual;
}
/* 二期 · 对手反噬（CRISIS-DESIGN §8.1）：抹黑被揭穿后，该品牌贴身门店的竞争
 * 压力在 untilDay 前减半（mult 缺省 0.5）；只写品牌字段，压力由重算生效。 */
function rivalApplyBacklash(brandId, untilDay, mult) {
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return false;
  brand.backlashUntil = Math.max(brand.backlashUntil || 0, untilDay);
  brand.backlashMult = (typeof mult === 'number') ? mult : 0.5;
  rivalLog(st, brandId, 'backlash', brand.name + '抹黑被揭穿，贴身门店的压力减轻（至第 ' + untilDay + ' 天）', day);
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  return true;
}
/* ① 贴身开店：公示 → 筹备（地图虚线圈，二期呈现）→ 开业后产生距离压力（稿 §3.1）。
 * opts 可由测试 / 协调员强制指定 {brandId, anchorStoreId}；日常由日推进按三道闸门调用。 */
function rivalOpenStore(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return null;
  if (brand.stance === '守势') return null;
  if (st.stores.some(function (rs) { return rs.brandId === brandId && rs.state === '筹备中'; })) return null; // 单品牌同时筹备 ≤1
  if (_rivalActiveCount(st) >= RIVAL_MAX_ACTIVE) return null;
  var cost = Math.round(RIVAL_OPEN_COST_MIN + rivalRand(day, brandId, 'opencost' + st.seq) * (RIVAL_OPEN_COST_MAX - RIVAL_OPEN_COST_MIN));
  if (brand.cash < cost) return null; // 资金闸门
  /* 选目标：我方广州店里营收最高（或健康 ≥85）且 1.5 km 内无该品牌店的一家 */
  var targets = _rivalPlayerStores().filter(function (ps) { return ps.city === '广州'; });
  targets.sort(function (a, b) { return (b.revenue || 0) - (a.revenue || 0); });
  var anchor = null;
  for (var i = 0; i < targets.length; i++) {
    var t = targets[i];
    if (opts.anchorStoreId != null && String(t.id) !== String(opts.anchorStoreId)) continue;
    if (!opts.anchorStoreId && !((t.revenue || 0) > 0 || (t.health || 0) >= RIVAL_OPEN_HEALTH_MIN)) continue;
    var near = st.stores.some(function (rs) { return rs.brandId === brandId && _rivalStoreDist(rs, t) <= RIVAL_OPEN_RADIUS_KM; });
    if (!near) { anchor = t; break; }
  }
  if (!anchor) return null;
  var prep = RIVAL_PREP_MIN_DAYS + Math.floor(rivalRand(day, brandId, 'prep' + st.seq) * (RIVAL_PREP_MAX_DAYS - RIVAL_PREP_MIN_DAYS + 1));
  var distKm = +(RIVAL_OPEN_NEAR_MIN_KM + rivalRand(day, brandId, 'dist' + st.seq) * (RIVAL_OPEN_NEAR_MAX_KM - RIVAL_OPEN_NEAR_MIN_KM)).toFixed(1);
  st.seq++;
  var zoneName = anchor.zone || anchor.city || '广州';
  var rs = {
    id: 'rs-' + brandId + '-' + st.seq, brandId: brandId,
    name: brand.name + '·' + String(zoneName).replace(/商圈$/, '') + '新店',
    zone: anchor.zone || '', kind: brand.kind || '粤菜',
    lat: (typeof anchor.lat === 'number') ? +(anchor.lat + 0.004).toFixed(5) : null,
    lng: (typeof anchor.lng === 'number') ? +(anchor.lng + 0.005).toFixed(5) : null,
    anchorStoreId: anchor.id, distKm: distKm,
    state: '筹备中', openDay: day + prep, promoUntil: 0, promoStartDay: 0, promoKind: '', promoChannel: 'dinein',
    seats: brandId === 'yuechen' ? 90 : 65,
  };
  st.stores.push(rs);
  st.lastOpenDay = day;
  brand.nextActDay = day + RIVAL_OPEN_GAP_DAYS;
  _rivalSpend(st, brand, cost, 'open-announce', brand.name + '要在' + zoneName + '开新店，离' + anchor.name + '约 ' + Math.round(distKm * 1000) + ' 米', day);
  rivalEvent(brand.name + '将在' + zoneName + '开新店，离' + anchor.name + '约 ' + Math.round(distKm * 1000) + ' 米，预计 ' + prep + ' 天后开业', '竞品动态 · ' + zoneName);
  // v1.6 沉浸感 #5：对手开店时品牌总监当面递新闻（只入队，不改对手逻辑）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immRivalFlash === 'function') immRivalFlash({ kind: 'open', brandId: brandId, brandName: brand.name, storeId: rs.id, storeName: rs.name, anchorStoreId: anchor.id, anchorStoreName: anchor.name, zone: zoneName }); } catch (e) {}
  return rs;
}
/* ② 促销 / 价格战（堂食侧，稿 §3.2）：opts {brandId, storeId, days, kind, channel} 可强制指定。
 * channel 'deliv' 只登记不压堂食（外卖侧走 rivalDelivFactor，自动发起属二期）。 */
function rivalStartPromo(brandId, opts) {
  opts = opts || {};
  var st = rivalState(), day = _rivalNowDay();
  var brand = rivalBrand(brandId);
  if (!brand) return null;
  if (brand.stance === '守势') return null;
  if (st.stores.some(function (rs) { return rs.brandId === brandId && rs.promoUntil && day <= rs.promoUntil; })) return null; // 单品牌同时 ≤1 场
  if (_rivalActiveCount(st) >= RIVAL_MAX_ACTIVE) return null;
  var rs = opts.storeId ? rivalStoreById(opts.storeId) : null;
  if (!rs) { for (var i = 0; i < st.stores.length; i++) if (st.stores[i].brandId === brandId && st.stores[i].state === '营业中') { rs = st.stores[i]; break; } }
  if (!rs || rs.state !== '营业中') return null;
  var days = opts.days || (RIVAL_PROMO_MIN_DAYS + Math.floor(rivalRand(day, brandId, 'promodays' + st.seq) * (RIVAL_PROMO_MAX_DAYS - RIVAL_PROMO_MIN_DAYS + 1)));
  var burn = Math.round(RIVAL_PROMO_BURN_MIN + rivalRand(day, brandId, 'promoburn' + st.seq) * (RIVAL_PROMO_BURN_MAX - RIVAL_PROMO_BURN_MIN));
  if (brand.cash < burn * days) return null; // 资金闸门：连一场都烧不起就不开
  st.seq++;
  rs.promoStartDay = day; rs.promoUntil = day + days - 1;
  rs.promoKind = opts.kind || (brandId === 'weixiansheng' ? '工作日双人餐 6.8 折' : '新店开业限时活动');
  rs.promoChannel = (opts.channel === 'deliv') ? 'deliv' : 'dinein';
  rs.promoBurn = burn;
  brand.nextActDay = day + days + RIVAL_PROMO_GAP_DAYS;
  rivalLog(st, brandId, 'promo-start', rs.name + '开始做「' + rs.promoKind + '」，一连 ' + days + ' 天', day);
  rivalEvent(rs.name + '推出「' + rs.promoKind + '」，附近门店这几天会分走一些客人', '竞品动态 · ' + (rs.zone || '广州'));
  // v1.6 沉浸感 #5：对手降价/促销时品牌总监当面递新闻（只入队，不改对手逻辑；附离对手店最近的我方门店，供「跟降一档」落点）
  try {
    if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immRivalFlash === 'function') {
      var _immAnchor = null, _immBest = 1e9;
      try { _rivalPlayerStores().forEach(function (ps) { var dd = _rivalStoreDist(rs, ps); if (dd < _immBest) { _immBest = dd; _immAnchor = ps; } }); } catch (e2) {}
      immRivalFlash({ kind: 'promo', brandId: brandId, brandName: brand.name, storeId: rs.id, storeName: rs.name, anchorStoreId: _immAnchor ? _immAnchor.id : null, anchorStoreName: _immAnchor ? _immAnchor.name : '' });
    }
  } catch (e) {}
  return rs;
}
function rivalEndPromo(storeId, day, early) {
  var st = rivalState();
  var rs = rivalStoreById(storeId);
  if (!rs || !rs.promoUntil) return false;
  rs.promoUntil = 0; rs.promoStartDay = 0;
  var kind = rs.promoKind; rs.promoKind = ''; rs.promoBurn = 0;
  rivalLog(st, rs.brandId, 'promo-end', rs.name + '的「' + kind + '」' + (early ? '因为钱跟不上，提前收了' : '到期结束'), day);
  rivalEvent(rs.name + '的「' + kind + '」' + (early ? '提前结束' : '结束') + '了', '竞品动态 · ' + (rs.zone || '广州'));
  return true;
}
/* 二期 / 三期守卫（稿 §10 分期）：只登记形状、不产生效果，协调员拼接时勿当已实现 */
function rivalPoachStart() { return null; }        // 二期：挖角（稿 §3.3）
function rivalPoachResolve() { return false; }     // 二期：挖角结算
function rivalWatchSite() { return null; }         // 三期：抢点盯梢（稿 §3.4）
function rivalTakeSite() { return false; }         // 三期：抢点拿下
function rivalLockSite() { return false; }         // 三期：玩家定金锁点（走 GAME.mut.money 由拼接方接）

/* ================= 对手日推进（稿 §6.3）：GAME.on('time') 按 day 去重 ================= */
function rivalDayTick(day) {
  var st = rivalState();
  if (typeof day !== 'number') day = _rivalNowDay();
  if (day <= st._day) return st; // 幂等：同一天重复调不重跑
  /* 快进补跑：GAME 的 time 事件跨多日只发一次（advanceDays / advanceMinutes
   * 整段跳完才 emit），若只处理目标日会丢掉中间每天的日结 / 促销烧钱 / 筹备推进，
   * 与逐日推进结果不一致（稿 §3 总则 / §6.1）。故按 st._day 逐日补跑，
   * 补跑期间 _rivalTickDay 顶替全局日，保证闸门 / 随机 / 日志都按正在处理的那一天走。 */
  if (!(st._day >= 0)) st._day = day - 1; // _day 缺失的异常档：只处理当日，不回放全部历史
  while (st._day < day) {
    var d = st._day + 1;
    _rivalTickDay = d;
    try { _rivalDayTickOne(st, d); } finally { _rivalTickDay = null; }
  }
  return st;
}
function _rivalDayTickOne(st, day) {
  st._day = day;
  var i, rs, brand;
  /* 0) 守势判定：钱不够自动转守势，回血后恢复（稿 §7） */
  st.brands.forEach(function (b) {
    var stance = (b.cash < RIVAL_DEFENSIVE_CASH) ? '守势' : '进攻';
    if (stance !== b.stance) {
      b.stance = stance;
      rivalLog(st, b.id, 'stance', b.name + (stance === '守势' ? '最近手头紧，动作收了不少' : '手头缓过来了，又开始有动作'), day);
    }
  });
  /* 1) 筹备推进 → 开业 */
  for (i = 0; i < st.stores.length; i++) {
    rs = st.stores[i];
    if (rs.state === '筹备中' && day >= (rs.openDay || day)) {
      rs.state = '营业中';
      brand = rivalBrand(rs.brandId);
      if (brand) brand.storesGZ = (brand.storesGZ || 0) + 1;
      rivalLog(st, rs.brandId, 'open', rs.name + '开业了', day);
      rivalEvent(rs.name + '今天开业，附近街坊多了一个吃饭的选择', '竞品动态 · ' + (rs.zone || '广州'));
    }
  }
  /* 2) 促销烧钱与到期（钱烧完提前结束，稿 §3.2） */
  for (i = 0; i < st.stores.length; i++) {
    rs = st.stores[i];
    if (rs.state === '营业中' && rs.promoUntil && day >= (rs.promoStartDay || 0) && day <= rs.promoUntil) {
      brand = rivalBrand(rs.brandId);
      var burn = rs.promoBurn || Math.round((RIVAL_PROMO_BURN_MIN + RIVAL_PROMO_BURN_MAX) / 2);
      if (brand) {
        brand.cash -= burn;
        st.settleLog.push({ day: day, brandId: brand.id, kind: 'promo-burn', amount: -burn, text: rs.name + '活动烧钱' });
      }
      if (brand && brand.cash < burn) { rivalEndPromo(rs.id, day, true); }
      else if (day >= rs.promoUntil) { rivalEndPromo(rs.id, day, false); }
    }
  }
  /* 3) 对手日结：营业中门店估当日毛利进品牌 cash（对手账自洽，不与玩家账交叉，稿 §6.3③） */
  st.brands.forEach(function (b) {
    var profit = 0;
    st.stores.forEach(function (s2) {
      if (s2.brandId === b.id && s2.state === '营业中') profit += (s2.seats || 60) * RIVAL_SETTLE_TURNS * (b.priceIdx || 1) * ((b.quality || 70) / 100) * RIVAL_SETTLE_TICKET * RIVAL_SETTLE_MARGIN;
    });
    /* 种子店只是广州样本：按品牌广州总店数折算全盘（单店毛利 × 店数 / 已落地图店数），保持资金量级自洽 */
    var mapped = st.stores.filter(function (s2) { return s2.brandId === b.id; }).length || 1;
    profit = Math.round(profit / mapped * Math.max(1, Math.min(b.storesGZ || mapped, mapped + 2)));
    if (profit) { b.cash += profit; st.settleLog.push({ day: day, brandId: b.id, kind: 'settle', amount: profit, text: b.name + '各店今日毛利' }); }
  });
  if (st.settleLog.length > 400) st.settleLog.splice(0, st.settleLog.length - 400);
  /* 4) 发起新动作（三道闸门：触发条件 + nextActDay 频率 + cash 资金；观察期不开新动作，稿 §7） */
  if (day >= st.unlock.promo) {
    /* 促销：味先生主力（稿 §3.2）；其他品牌只在自己新店开业首周跟一次开业促销 */
    var wei = rivalBrand('weixiansheng');
    // v1.6 沉浸感 #14：回信缓和后该品牌促销概率 ×0.8（好感每天回落 1 点，不是永久的）
    var _immPromoChance = RIVAL_PROMO_CHANCE;
    try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immRivalPromoChanceFactor === 'function') _immPromoChance = RIVAL_PROMO_CHANCE * immRivalPromoChanceFactor('weixiansheng'); } catch (e) {}
    if (wei && wei.stance !== '守势' && day >= (wei.nextActDay || 0) && rivalRand(day, 'weixiansheng', 'promo') < _immPromoChance) rivalStartPromo('weixiansheng');
    st.brands.forEach(function (b) {
      if (b.id === 'weixiansheng' || b.id === 'diandou') return; // 点都德外卖促销二期
      var fresh = st.stores.some(function (s2) { return s2.brandId === b.id && s2.state === '营业中' && day - (s2.openDay || day) <= 7 && !s2._openPromoDone; });
      if (fresh && b.stance !== '守势' && day >= (b.nextActDay || 0)) {
        var done = rivalStartPromo(b.id, { kind: '新店开业限时活动', days: RIVAL_PROMO_MIN_DAYS });
        if (done) st.stores.forEach(function (s2) { if (s2.brandId === b.id && day - (s2.openDay || day) <= 7) s2._openPromoDone = true; });
      }
    });
  }
  if (day >= st.unlock.open && (day - (st.lastOpenDay || -999)) >= RIVAL_OPEN_GAP_DAYS) {
    for (i = 0; i < RIVAL_OPEN_BRAND_ORDER.length; i++) {
      var bid = RIVAL_OPEN_BRAND_ORDER[i], bb = rivalBrand(bid);
      if (!bb || bb.stance === '守势' || day < (bb.nextActDay || 0)) continue;
      if (rivalRand(day, bid, 'open') < RIVAL_OPEN_CHANCE) { rivalOpenStore(bid); break; }
    }
  }
  /* 5) 重算压力 + 回写展示层（稿 §6.3④⑤） */
  rivalRecomputePressure(st, day);
  rivalSyncBIZ();
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('rivals', { day: day }); } catch (e) {}
  return st;
}

/* ================= 界面数据 / 渲染（稿 §8：深化现有两处，读真实域数据） =================
 * 返回的 HTML 沿用现有面板的 campGrid / camp / miniCard / kvR / pill 形状，
 * 拼接方在 secMarket「竞品情报」与城市总览「竞争动态」里调用（见 SPLICE）。 */
function rivalIntelData() {
  var st = rivalState();
  return {
    brands: st.brands.map(function (b) {
      return { id: b.id, name: b.name, trait: b.trait, storesGZ: b.storesGZ, cash: b.cash, stance: b.stance, threat: rivalThreatOf(st, b.id), color: b.color };
    }),
    actions: rivalActiveActions(),
    log: st.log.slice(-10).reverse(),
  };
}
function rivalSuggestions() {
  /* 应对建议按进行中动作生成（稿 §8）：每条带一个直达现有页签的按钮目标 */
  var out = [];
  rivalActiveActions().forEach(function (a) {
    if (a.kind === 'open') out.push({ title: a.brandName + '新店' + (a.daysLeft > 0 ? '还有 ' + a.daysLeft + ' 天开业' : '已经开业'), advice: '趁这段时间给附近门店做一轮活动，把老客先留住', btn: '去开活动', go: "openSheet('market','进行中活动')" });
    if (a.kind === 'promo') out.push({ title: a.storeName + '活动还剩 ' + a.daysLeft + ' 天', advice: '可以给附近门店调一档价，也可以不跟价、把出品和翻台做好', btn: '去看门店', go: "openSheet('stores','门店总览')" });
  });
  return out;
}
function rivalIntelHTML() {
  var d = rivalIntelData();
  var cards = d.brands.map(function (b) {
    return '<div class="camp glass"><div class="ct2">🆚 ' + b.name + '</div><div class="cm">广州 ' + b.storesGZ + ' 家<br>' + b.trait + (b.stance === '守势' ? ' · 最近手头紧，动作不多' : '') + '</div><div style="margin-top:8px"><span class="pill ' + (b.threat === '高' ? 'warn' : b.threat === '中' ? 'mid' : '') + '">威胁等级 · ' + b.threat + '</span></div></div>';
  }).join('');
  var acts = d.log.length ? d.log.map(function (e) {
    return '<div class="kvR"><span>' + e.text + '</span><b>' + (typeof fmtDateShort === 'function' ? fmtDateShort(e.day) : ('第 ' + e.day + ' 天')) + '</b></div>';
  }).join('') : '<div class="kvR"><span>最近周边很平静，没有新动静</span><b></b></div>';
  var sug = rivalSuggestions();
  var sugHTML = sug.length ? sug.map(function (s) {
    return '<div class="kvR"><span>' + s.title + ' —— ' + s.advice + '</span><b><button class="actBtn" onclick="' + s.go + '">' + s.btn + '</button></b></div>';
  }).join('') : '<div class="kvR"><span>眼下没有需要专门应对的动静，照常经营就好</span><b></b></div>';
  return '<div class="campGrid">' + cards + '</div>' +
    '<div class="miniCard glass" style="margin-top:12px"><h4>对手动态</h4>' + acts + '</div>' +
    '<div class="miniCard glass" style="margin-top:12px"><h4>应对建议（运营中心）</h4>' + sugHTML + '</div>';
}
/* 城市总览「竞争动态」：与 citystats.cityRivals() 同形状（拼接方可直接换数据源），
 * 数据全部来自竞争域；events 取今日大事记（cityRivals 仍可从 EVENTS 流筛，双保险）。 */
function rivalCityData() {
  var st = rivalState(), day = _rivalNowDay();
  return {
    rivals: st.brands.map(function (b) {
      var dyn = b.dynamic || '';
      for (var i = st.log.length - 1; i >= 0; i--) { if (st.log[i].brandId === b.id) { dyn = st.log[i].text; break; } }
      return { name: b.name, stores: b.storesGZ || 0, dynamic: dyn, threat: rivalThreatOf(st, b.id) };
    }),
    events: st.log.filter(function (e) { return e.day === day; }).slice(-3).map(function (e) { return { ic: '🆚', tx: e.text, sub: '竞品动态 · 今日' }; }),
  };
}
function rivalCityHTML() {
  var d = rivalCityData();
  return d.rivals.map(function (r) {
    return '<div class="kvR"><span>🆚 ' + r.name + ' · 广州 ' + r.stores + ' 家</span><b>' + r.dynamic + '</b></div>';
  }).join('');
}

/* ================= 全局命名空间 + GAME.sel / GAME.mut 扩展（稿 §2.4） ================= */
var RIVALS = {
  PARAM: RIVAL_PARAM, TIERS: RIVAL_PRICE_TIERS,
  state: rivalState, brand: rivalBrand, storeById: rivalStoreById,
  trafficFactor: function (store, day) { return rivalPressureFactor(store, day) * rivalPriceTrafficFactor(store); }, // 拼接方乘入口：竞争压力 × 自家价格弹性
  pressureFactor: rivalPressureFactor,
  priceTrafficFactor: rivalPriceTrafficFactor,
  delivFactor: rivalDelivFactor,
  getPriceFactor: rivalGetPriceFactor, setPriceFactor: rivalSetPriceFactor,
  dayTick: rivalDayTick, syncBIZ: rivalSyncBIZ,
  threat: function (brandId) { return rivalThreatOf(rivalState(), brandId); },
  activeActions: rivalActiveActions,
  intelData: rivalIntelData, intelHTML: rivalIntelHTML, cityData: rivalCityData, cityHTML: rivalCityHTML,
  openStore: rivalOpenStore, startPromo: rivalStartPromo, endPromo: rivalEndPromo,
  /* 二期 · 危机域外部写口（CRISIS-DESIGN §17） */
  externalSpend: rivalExternalSpend, externalDebit: rivalExternalDebit, applyBacklash: rivalApplyBacklash,
};
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.rivalPressure = function (storeId) {
      var st = rivalState(), p = st.pressure ? st.pressure[storeId] : null;
      if (p && p.day === _rivalNowDay()) return p.factor;
      var s = null; try { s = GAME.sel.storeById(storeId); } catch (e) {}
      return s ? rivalPressureFactor(s, _rivalNowDay()) : 1;
    };
    GAME.sel.rivalThreat = function (brandId) { return rivalThreatOf(rivalState(), brandId); };
    GAME.sel.rivalActiveActions = function () { return rivalActiveActions(); };
    GAME.mut.rivals = {
      openStore: function (brandId, opts) { var r = rivalOpenStore(brandId, opts); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'openStore', id: r.id }); } catch (e) {} } return r; },
      startPromo: function (brandId, opts) { var r = rivalStartPromo(brandId, opts); if (r) { try { GAME._bump(); GAME.emit('rivals', { type: 'startPromo', id: r.id }); } catch (e) {} } return r; },
      endPromo: function (storeId) { return rivalEndPromo(storeId, _rivalNowDay(), false); },
      poachStart: rivalPoachStart, poachResolve: rivalPoachResolve,       // 二期守卫
      watchSite: rivalWatchSite, takeSite: rivalTakeSite, lockSite: rivalLockSite, // 三期守卫
      /* 二期 · 危机域外部写口（CRISIS-DESIGN §17）：对手支出 / 索赔扣款 / 抹黑反噬 */
      externalSpend: function (brandId, amount, kind, text) { return rivalExternalSpend(brandId, amount, kind, text); },
      externalDebit: function (brandId, amount, kind, text) { return rivalExternalDebit(brandId, amount, kind, text); },
      applyBacklash: function (brandId, untilDay, mult) { return rivalApplyBacklash(brandId, untilDay, mult); },
    };
  }
} catch (e) {}
/* 日推进订阅：GAME 的 time 事件在 advanceDays / advanceMinutes / gDay 赋值时都会发，
 * rivalDayTick 内部按 st._day 去重，同一天只跑一次（稿 §6.3，挂 SIM 日界同层）。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { rivalDayTick(p && typeof p.day === 'number' ? p.day : _rivalNowDay()); } catch (e) {} });
  }
} catch (e) {}
RIVALS_READY = true;
