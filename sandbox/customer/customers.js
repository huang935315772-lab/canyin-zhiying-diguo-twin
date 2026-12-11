/* ================= 顾客口碑与分层系统 · customers.js（v1.3 一期） =================
 * 依据：sandbox/CUSTOMER-DESIGN.md（下称「稿」）。本文件实现一期范围：
 *   顾客域 GAME.state.customers（懒种子，稿 §3.1）：每店四层客层构成 mix（§2.1）、
 *   每店每层口碑 rep（初值 §4.1）、待发酵冲击队列 pending（§4.2）、投诉流水
 *   complaints（§5.3）、会员种子 members（§1 / §6.5）；
 *   每日演化（目标值靠拢 + 涨慢跌快 + 按客层时滞摊开 pending，§4.2）；
 *   影响矩阵事件入口 addImpulse（§4.4）；因果出口纯函数 repFactor（§5.1，只提供
 *   函数，乘入 SIM.expectedTraffic 由拼接方完成，见 CUSTOMER-SPLICE.md）；
 *   配送差评旁路汇入投诉（§5.3，只读 delivery 域，不动复购率 / 健康 / 台账三笔账）；
 *   评价生成（§5.4，写 BIZ.reviews 头部）；差评处理（§6.4 回复 / 致歉补券回补）；
 *   会员宽容垫（§6.5，负向冲击按会员占比打折，落账在本域）；
 *   口碑评价页签的矩阵 + 投诉处理渲染函数（读真实状态，§3.2 / §6.4）。
 * 二期只留守卫接口、不实现：定向营销 applyCampaign（§6.1）、分时段曲线
 *   segCurve（§5.2）、对手份额转移（§7.1）、新菜分层吸引力（§7.2）——
 *   与 rivals / dishes 域的读取一律 typeof 守卫，本文件不依赖它们。
 * 存档：GAME.state.customers 随 buildSavePayload 整体克隆自动进 twin_save_v1，
 *   格式保持 1；恢复衔接见 CUSTOMER-SPLICE.md（save.js 加同款守卫行）。
 * 铁律：现有复购率（delivery stats.repurchase）与门店 rating 的既有规则一字不改、
 *   不重复计算；本模块对 delivery / SIM / BIZ 只读（评价生成写 BIZ.reviews 除外，
 *   那是稿 §5.4 指定的展示层写入）。
 * 代码风格：普通 var + 全局函数声明，跨模块一律 typeof 守卫（参考 delivery.js）。
 * 界面文案红线：本文件产出的界面文字只写游戏世界里的事（哪家店哪类客人怎么看、
 *   哪条投诉还没跟进），不出现实现口径类表述。
 * 注：宽容垫强度 0.5 已于 2026-12-04 按稿 §12-② 定案（参数区 CUST_MEMBER_PAD_K）；
 *   其余标「暂定」者为稿未给数值的框架暂定值，日后只改参数区。
 */

/* ================= 参数区（数值集中于此，函数内不散写魔法数） =================
 * 每项标注稿出处；稿未给数值的标注「暂定」。 */

/* 四层定义（稿 §2）：顺序即一切遍历 / 展示的固定顺序 */
var CUST_SEGS = ['office', 'student', 'family', 'tourist'];
var CUST_SEG_LABEL = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };
/* 发酵时滞（天，稿 §4.2）：学生 1、上班族 2、游客 2、家庭 3 */
var CUST_SEG_LAG = { office: 2, student: 1, family: 3, tourist: 2 };

/* 客层构成基准表（稿 §2.1，按商圈类别，合计 100%） */
var CUST_ZONE_MIX = {
  '写字楼区域':   { office: 0.55, student: 0.10, family: 0.20, tourist: 0.15 },
  '大学城':       { office: 0.10, student: 0.60, family: 0.15, tourist: 0.15 },
  '居民区':       { office: 0.30, student: 0.10, family: 0.45, tourist: 0.15 },
  '交通枢纽':     { office: 0.35, student: 0.10, family: 0.20, tourist: 0.35 },
  '老城商圈':     { office: 0.20, student: 0.10, family: 0.35, tourist: 0.35 },
  '商业综合体':   { office: 0.30, student: 0.20, family: 0.30, tourist: 0.20 },
};
/* 门店 zone 是具体商圈名（如「珠江新城」「客村商圈」），按关键词归入上表类别（暂定映射）：
 * 珠江新城是 CBD 写字楼区；江南西 / 客村为居民生活区；命中靠前优先。 */
var CUST_ZONE_RULES = [
  ['大学城', ['大学', '高校']],
  ['交通枢纽', ['枢纽', '火车站', '高铁', '机场', '客运站']],
  ['写字楼区域', ['珠江新城', '写字楼', 'CBD', '金融城', '天河城']],
  ['老城商圈', ['老城', '上下九', '北京路', '西关', '荔湾']],
  ['居民区', ['居民', '社区', '江南西', '客村', '赤岗', '员村']],
];
var CUST_ZONE_DEFAULT = '商业综合体';
/* 业态修正（稿 §2.1，在基准上挪动百分点，挪后归一化）：按 kind 子串命中，可叠加 */
var CUST_KIND_ADJ = [
  { key: '茶饮', adj: { student: 10, office: 5 } },
  { key: '烧烤', adj: { student: 10, family: -10 } },
  { key: '酒馆', adj: { student: 10, family: -10 } },
  { key: '烘焙', adj: { family: 10 } },
  { key: '快餐', adj: { office: 10 } },
  { key: '茶楼', adj: { family: 10, tourist: 5 } },
  { key: '早茶', adj: { family: 10, tourist: 5 } },
];
/* 全网聚合店（其余 60 家）用全市平均构成参与品牌口碑加权（稿 §2.1） */
var CUST_CITY_AVG_MIX = { office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 };

/* 口碑初值（稿 §4.1）：rep = clamp(round((rating − 3.0) × 45) + fit, 30, 92) */
var CUST_INIT_BASE_SUB = 3.0, CUST_INIT_BASE_MUL = 45;
var CUST_INIT_MIN = 30, CUST_INIT_MAX = 92;
var CUST_FIT_MIN = -6, CUST_FIT_MAX = 10;              // fit 总钳制（稿 §4.1：−6…+10）
/* 契合修正 fit（稿 §4.1 例：茶饮对学生 +8、快餐对上班族 +6、卫生差的老店对家庭 −6） */
var CUST_FIT_RULES = [
  { key: '茶饮', seg: 'student', val: 8 },
  { key: '快餐', seg: 'office', val: 6 },
  { key: '茶楼', seg: 'family', val: 5 },
  { key: '早茶', seg: 'family', val: 5 },
  { key: '烘焙', seg: 'family', val: 4 },
  { key: '烧烤', seg: 'student', val: 5 },
  { key: '酒馆', seg: 'student', val: 5 },
];
var CUST_FIT_LOW_HEALTH = 70;                          // health 低于此值视为「卫生口碑差的老店」（暂定）
var CUST_FIT_LOW_HEALTH_FAMILY = -6;                   // 对家庭层 −6（稿 §4.1 例）
/* 新店起始口碑 = 品牌该层口碑 × 0.9（稿 §4.3） */
var CUST_NEW_STORE_BRAND_W = 0.9;

/* 每日演化（稿 §4.2） */
var CUST_REP_MIN = 25, CUST_REP_MAX = 95;              // 口碑钳制区间（稿 §4.2）
var CUST_K_UP = 0.03;                                  // 涨慢：约 23 天走完大半程（稿 §4.2）
var CUST_K_DOWN = 0.10;                                // 跌快：约 7 天见底（稿 §4.2）
var CUST_TARGET_BASE = 55;                             // 目标值基准（稿 §4.2）
var CUST_TARGET_MIN = 40, CUST_TARGET_MAX = 92;        // 目标值钳制（稿 §4.2）
var CUST_TARGET_HEALTH_W = 0.25;                       // (health − 75) × 0.25（稿 §4.2）
var CUST_TARGET_HEALTH_REF = 75;
/* 出餐信号（稿 §4.2）：当日平均出餐 ≤10 分钟 +6；≥16 分钟 −8；中间线性（暂定） */
var CUST_COOK_FAST_MIN = 10, CUST_COOK_FAST_VAL = 6;
var CUST_COOK_SLOW_MIN = 16, CUST_COOK_SLOW_VAL = -8;
var CUST_COOK_OTHER_W = 0.3;                           // 非上班族层权重（稿 §4.2「仅上班族权重最大」，比例暂定）
/* 排队信号（稿 §4.2）：当日流失率 >8% → 基础 −5，上班族 −8、游客 −6 */
var CUST_QUEUE_RATE = 0.08;
var CUST_QUEUE_VAL = { office: -8, student: -5, family: -5, tourist: -6 };
/* 卫生信号（稿 §4.2）：当日有卫生类投诉 → 家庭 −10；其余层按影响矩阵比例（暂定） */
var CUST_HYGIENE_TARGET_VAL = { office: -2, student: -2, family: -10, tourist: -4 };
var CUST_QA_PASS_FAMILY = 4;                           // QA 巡检通过 +4（稿 §4.2，仅家庭层；信号源未接，见 SPLICE）
/* 价格信号（稿 §4.2）：调价后 7 天内进目标值 */
var CUST_PRICE_FX_DAYS = 7;
var CUST_PRICE_DOWN_TARGET = { student: 6 };           // 降价：学生 +6
var CUST_PRICE_UP_TARGET = { student: -8, family: -3 };// 涨价：学生 −8、家庭 −3
/* 新鲜感信号（稿 §4.2）：上新 14 天内学生 +5、游客 +5（经 custNoteNewDish 标记，菜品域二期自动接） */
var CUST_FRESH_DAYS = 14;
var CUST_FRESH_TARGET = { student: 5, tourist: 5 };

/* 影响矩阵（稿 §4.4，事件 × 客层单次冲击值，进 pending 队列按层时滞摊开） */
var CUST_IMPACT = {
  slowCook:  { office: -4, student: -1, family: -1, tourist: -2 },  // 出餐慢（当日均出餐 ≥16 分钟）
  queue:     { office: -3, student: -2, family: -1, tourist: -4 },  // 排队流失严重（流失率 >12%）
  hygiene:   { office: -2, student: -2, family: -6, tourist: -4 },  // 卫生 / 食安投诉 1 起
  badReview: { office: -2, student: -3, family: -2, tourist: -2 },  // 一般差评（未处理超 48h 的追加走 CUST_ESCALATE_VAL）
  replied:   { office: 1, student: 1, family: 2, tourist: 1 },      // 差评已回复并补券（§6.4：只作用于出事的那一层）
  priceUp:   { office: -2, student: -5, family: -3, tourist: 0 },   // 涨价（单店）
  priceDown: { office: 1, student: 4, family: 2, tourist: 1 },      // 降价 / 大促（单店）
  hitDish:   { office: 1, student: 4, family: 2, tourist: 4 },      // 爆款新菜上架（二期由菜品域触发，本表先行）
  reno:      { office: 1, student: 2, family: 4, tourist: 3 },      // 装修升级完成
  reopen:    { office: -1, student: 0, family: 3, tourist: 1 },     // 停业整顿后复业
};
var CUST_IMPACT_SLOW_COOK_MIN = 16;                    // 出餐慢事件触发线（稿 §4.4）
var CUST_IMPACT_QUEUE_RATE = 0.12;                     // 排队事件触发线（稿 §4.4，与目标值信号的 8% 分开）
var CUST_DAILY_IMPACT_MIN = -8, CUST_DAILY_IMPACT_MAX = 5; // 单店单层单日冲击合计钳制（稿 §4.4 / §8）

/* 因果出口（稿 §5.1）：repFactor = clamp(0.72 + 加权口碑 × 0.0043, 0.78, 1.15) */
var CUST_FACTOR_BASE = 0.72, CUST_FACTOR_SLOPE = 0.0043;
var CUST_FACTOR_MIN = 0.78, CUST_FACTOR_MAX = 1.15;

/* 配送差评旁路（稿 §5.3）：评分 ≤2 的签收单记投诉 + 该层 −2 冲击；不归游客 */
var CUST_DELIV_BAD_RATING = 2;
var CUST_DELIV_BAD_VAL = -2;
/* 投诉超 48 小时未处理：追加 −1 并生成客服待办（稿 §5.3） */
var CUST_ESCALATE_DAYS = 2;
var CUST_ESCALATE_VAL = -1;
var CUST_COMPLAINT_CAP = 300;                          // 投诉流水上限（稿 §3.1）
/* v2.5 监管触发源最小前置（只补产生条件，不改投诉生成器其他逻辑）：
 * 居民区门店卫生差时，邻里会投诉油烟 / 噪音；新菜宣传期内，菜品与宣传
 * 不符的投诉开始出现。两类 kind 供危机侧环保 / 打假苗头读阈值用。 */
var CUST_SMOKE_HEALTH_LINE = 65;                      // 居民区门店 health 低于此线才可能出现油烟/噪音投诉
var CUST_SMOKE_DAILY_CHANCE = 0.08;                   // 单店单日（种子判定，每店每日每类至多 1 条）
var CUST_AD_CLAIM_DAILY_CHANCE = 0.05;                // 新菜宣传期内，宣传不符投诉单店单日概率（种子判定）

/* 会员（稿 §1 / §3.1 种子与 CRM 展示同源；§6.5 宽容垫） */
var CUST_MEMBER_TOTAL = 124380, CUST_MEMBER_STORED = 3860000;
var CUST_MEMBER_BY_SEG = { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 };
var CUST_MEMBER_PAD_K = 0.5;                           // 宽容垫强度【已定案，2026-12-04，稿 §12-② 按推荐值定】：负冲击 ×(1 − 该层会员占比 × 0.5)

/* 差评处理（稿 §6.4）：致歉补券 ¥15–30/单 */
var CUST_COUPON_MIN = 15, CUST_COUPON_MAX = 30, CUST_COUPON_DEFAULT = 20;

/* 评价生成（稿 §5.4）：每店每日 0–2 条，BIZ.reviews 上限 30 条 */
var CUST_REVIEW_CAP = 30;
var CUST_REVIEW_SIGNAL_MIN = 4;                        // 当日最强信号绝对值达此线才生成评价（暂定）

var CUST_READY = false; // 就绪旗：函数声明会提升、var 不会，守卫只认它（同 DELIV_READY 教训）

/* ================= 小工具 ================= */
function _custClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _custHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _custRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function custNowDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return 214;
}
function custStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { return (GAME.state.stores.list) || []; } catch (e) {}
  return [];
}
function custStoreById(id) {
  var l = custStoreList();
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i];
  return null;
}

/* ================= 构成与初值（纯推导，不写状态） ================= */
/* 商圈名 → 基准表类别（CUST_ZONE_RULES 关键词命中） */
function custZoneCat(zone) {
  var z = String(zone || '');
  for (var i = 0; i < CUST_ZONE_RULES.length; i++) {
    var keys = CUST_ZONE_RULES[i][1];
    for (var j = 0; j < keys.length; j++) if (z.indexOf(keys[j]) >= 0) return CUST_ZONE_RULES[i][0];
  }
  return CUST_ZONE_DEFAULT;
}
/* 每店客层构成（稿 §2.1）：zone 基准 + kind 修正（百分点）后归一化 */
function custMixOf(store) {
  var base = CUST_ZONE_MIX[custZoneCat(store && store.zone)] || CUST_ZONE_MIX[CUST_ZONE_DEFAULT];
  var mix = { office: base.office * 100, student: base.student * 100, family: base.family * 100, tourist: base.tourist * 100 };
  var kind = String((store && store.kind) || '');
  for (var i = 0; i < CUST_KIND_ADJ.length; i++) {
    if (kind.indexOf(CUST_KIND_ADJ[i].key) < 0) continue;
    var adj = CUST_KIND_ADJ[i].adj;
    for (var s in adj) mix[s] += adj[s];
  }
  var sum = 0;
  for (var k = 0; k < CUST_SEGS.length; k++) { mix[CUST_SEGS[k]] = Math.max(0, mix[CUST_SEGS[k]]); sum += mix[CUST_SEGS[k]]; }
  if (!(sum > 0)) return { office: 0.25, student: 0.25, family: 0.25, tourist: 0.25 };
  for (var m = 0; m < CUST_SEGS.length; m++) mix[CUST_SEGS[m]] = mix[CUST_SEGS[m]] / sum;
  return mix;
}
/* 契合修正 fit（稿 §4.1），返回 {seg: val}，每层总和钳制 −6…+10 */
function custFitOf(store) {
  var fit = { office: 0, student: 0, family: 0, tourist: 0 };
  var kind = String((store && store.kind) || '');
  for (var i = 0; i < CUST_FIT_RULES.length; i++) {
    if (kind.indexOf(CUST_FIT_RULES[i].key) >= 0) fit[CUST_FIT_RULES[i].seg] += CUST_FIT_RULES[i].val;
  }
  if (typeof (store && store.health) === 'number' && store.health < CUST_FIT_LOW_HEALTH) fit.family += CUST_FIT_LOW_HEALTH_FAMILY;
  for (var k = 0; k < CUST_SEGS.length; k++) fit[CUST_SEGS[k]] = _custClamp(fit[CUST_SEGS[k]], CUST_FIT_MIN, CUST_FIT_MAX);
  return fit;
}
/* 口碑初值（稿 §4.1）：由现有 rating 换算，不编造 */
function custInitRepOf(store) {
  var rating = (store && typeof store.rating === 'number') ? store.rating : 4.0;
  var base = Math.round((rating - CUST_INIT_BASE_SUB) * CUST_INIT_BASE_MUL);
  var fit = custFitOf(store);
  var rep = {};
  for (var k = 0; k < CUST_SEGS.length; k++) {
    var seg = CUST_SEGS[k];
    rep[seg] = _custClamp(base + fit[seg], CUST_INIT_MIN, CUST_INIT_MAX);
  }
  return rep;
}

/* ================= 状态：GAME.state.customers 唯一来源，懒种子（稿 §3.1） ================= */
function custState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null; } catch (e) { st = null; }
  if (!st) {
    st = {
      mix: {}, rep: {}, pending: [], complaints: [],
      members: { total: CUST_MEMBER_TOTAL, stored: CUST_MEMBER_STORED, bySeg: { office: CUST_MEMBER_BY_SEG.office, student: CUST_MEMBER_BY_SEG.student, family: CUST_MEMBER_BY_SEG.family, tourist: CUST_MEMBER_BY_SEG.tourist } },
      stats: { todayBySeg: { office: 0, student: 0, family: 0, tourist: 0 }, _day: custNowDay() },
      seq: 0, _day: custNowDay(), _delivSeen: 0, _seededInit: false,
      priceFx: {}, freshFx: {},
    };
    var list = custStoreList();
    for (var i = 0; i < list.length; i++) {
      var s = list[i];
      if (!s || s.id == null) continue;
      st.mix[s.id] = custMixOf(s);
      st.rep[s.id] = custInitRepOf(s);
    }
    st._seededInit = true; // 首批店按 rating 公式；此后新出现的店按品牌口碑 ×0.9（稿 §4.3）
    try { GAME.state.customers = st; } catch (e) {}
  }
  /* 读档 / 旧档缺字段补齐（不造历史投诉：complaints 缺失只补空数组） */
  if (!st.mix) st.mix = {};
  if (!st.rep) st.rep = {};
  if (!Array.isArray(st.pending)) st.pending = [];
  if (!Array.isArray(st.complaints)) st.complaints = [];
  if (!st.members) st.members = { total: CUST_MEMBER_TOTAL, stored: CUST_MEMBER_STORED, bySeg: { office: CUST_MEMBER_BY_SEG.office, student: CUST_MEMBER_BY_SEG.student, family: CUST_MEMBER_BY_SEG.family, tourist: CUST_MEMBER_BY_SEG.tourist } };
  if (!st.stats) st.stats = { todayBySeg: { office: 0, student: 0, family: 0, tourist: 0 }, _day: custNowDay() };
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._delivSeen !== 'number') st._delivSeen = 0;
  if (!st.priceFx) st.priceFx = {};
  if (!st.freshFx) st.freshFx = {};
  return st;
}
/* 只读窥视（纯函数用）：不触发懒种子 */
function _custPeek() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? (GAME.state.customers || null) : null; } catch (e) { return null; }
}

/* ================= 派生（纯函数，无副作用） ================= */
/* 单店某层口碑：有状态读状态，无状态按公式现算（不写） */
function custRepOf(store, seg, st) {
  st = st || _custPeek();
  if (st && st.rep && store && st.rep[store.id] && typeof st.rep[store.id][seg] === 'number') return st.rep[store.id][seg];
  return custInitRepOf(store)[seg];
}
function custMixOfStore(store, st) {
  st = st || _custPeek();
  if (st && st.mix && store && st.mix[store.id]) return st.mix[store.id];
  return custMixOf(store);
}
/* 加权综合口碑（稿 §5.1）：Σ mix × rep */
function custWeightedRep(store, st) {
  var mix = custMixOfStore(store, st), sum = 0;
  for (var k = 0; k < CUST_SEGS.length; k++) { var seg = CUST_SEGS[k]; sum += (mix[seg] || 0) * custRepOf(store, seg, st); }
  return sum;
}
/* 因果出口（稿 §5.1）：单店需求参考值，纯函数——不写状态、不触发懒种子。
 * customers 未种子时按初值公式现算，数值与种子后一致；SIM 侧乘入由拼接方完成。 */
function custRepFactor(store) {
  if (!store) return 1;
  var w = custWeightedRep(store, _custPeek());
  return _custClamp(CUST_FACTOR_BASE + w * CUST_FACTOR_SLOPE, CUST_FACTOR_MIN, CUST_FACTOR_MAX);
}
/* 品牌口碑（稿 §4.3）：只派生不另存——明细店按当日客流加权（无 SIM 时用座位 / 营收兜底），
 * 聚合店用全市平均构成 × 全网平均口碑，权重按总店数与明细店数之差。
 * 聚合店权重公式【暂定、待拍板】：正稿 §4.3 只定了原则未给权重公式，补稿
 * （CUSTOMER-DESIGN-补稿.md §13）亦未定稿，现行「明细店加权均值、聚合店权重 =
 * 明细店平均客流 × 聚合店数」为模块内暂定口径，用户拍板后只改 custBrandRep 本函数。 */
/* 性能（v2.2 性能专项）：品牌口碑按（客层，日）缓存。
 * 本函数在需求切片路径上每商圈每切片每客层都被调（全栈日约 4400 次），每次循环
 * 全部门店调 expectedTraffic + custRepOf。等价性：口碑值 st.rep 只在日界
 * _custDayStep 里改写（种子/新店补值与公式现算数值一致），对手促销/开店也在日界
 * rivalDayTick 里发生；日内唯一能变的输入是玩家动作（调价/上下架/开关店），缓存键
 * 覆盖它们：客层 + 当日 + 菜单版本（菜单系数进客流权重）+ 总店数 + 明细店数 +
 * 各店口碑与调价指纹（便宜的属性读，不调 expectedTraffic）。注意 GAME.version()
 * 不能进键——LEDGER.post 每笔现金都 bump 它（每切片多次），会让缓存永不命中。
 * 传入的 st 若不是实时状态对象则不读写缓存（只读快照路径不受影响）。 */
var _custBrandRepCache = {}; /* 全键（含客层与各店指纹）→ 值；键变即新条目，超 64 条清表（每天不过数条） */
var _custBrandFpCache = { base: null, segs: {} }; /* v2.7 O3(a)：指纹串本身缓存——外层键（日，菜单版本，总店数，明细店数）+ 每店片段；每店片段只当该店（座位/健康/调价/口碑）变化时重算，片段只编码这四项输入，与原串逐位一致；门店增减改外层键即整表失效。 */
function custBrandRep(seg, st) {
  st = st || _custPeek();
  var _live = _custPeek();
  var _useCache = (st === _live);
  var _key = null;
  var list = custStoreList();
  if (_useCache) {
    var _day = custNowDay();
    var _menuVer = 0;
    try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.dishes && typeof GAME.state.dishes.menuVer === 'number') _menuVer = GAME.state.dishes.menuVer; } catch (e) {}
    var _total = list.length;
    try { _total = (GAME.sel && typeof GAME.sel.storeCount === 'function') ? GAME.sel.storeCount() : list.length; } catch (e) { _total = list.length; }
    /* 各店输入指纹：口碑（0.1 取整）+ 调价档位 + 座位数 + 健康度，任一玩家动作
     * 改了权重或口碑都会使键变化；对手侧输入只在日界变，已由当日覆盖。
     * v2.7 O3(a)：指纹串按（外层键，客层）缓存，每店片段只当四项输入变化时重算，
     * 未变时直接复用已拼好的串——与逐店现拼逐位一致。 */
    var _fpBase = _day + '|' + _menuVer + '|' + _total + '|' + list.length;
    if (_custBrandFpCache.base !== _fpBase) _custBrandFpCache = { base: _fpBase, segs: {} };
    var _fpSeg = _custBrandFpCache.segs[seg];
    if (!_fpSeg || _fpSeg.n !== list.length) _fpSeg = _custBrandFpCache.segs[seg] = { n: list.length, frags: [], str: '' };
    var _fpDirty = false;
    for (var _fi = 0; _fi < list.length; _fi++) {
      var _fs = list[_fi];
      var _fr = custRepOf(_fs, seg, st);
      var _fSeats = _fs ? (_fs.seats || 0) : 0;
      var _fHealth = _fs ? (_fs.health || 0) : 0;
      var _fPrice = (_fs && typeof _fs.priceFactor === 'number' ? _fs.priceFactor : 1);
      var _fRep = (typeof _fr === 'number' ? Math.round(_fr * 10) : 0);
      var _fOld = _fpSeg.frags[_fi];
      if (!_fOld || _fOld[0] !== _fSeats || _fOld[1] !== _fHealth || _fOld[2] !== _fPrice || _fOld[3] !== _fRep) {
        _fpSeg.frags[_fi] = [_fSeats, _fHealth, _fPrice, _fRep, _fSeats + '/' + _fHealth + '/' + _fPrice + '/' + _fRep + ';'];
        _fpDirty = true;
      }
    }
    var _fp;
    if (_fpDirty) {
      _fp = '';
      for (var _fj = 0; _fj < list.length; _fj++) _fp += _fpSeg.frags[_fj][4];
      _fpSeg.str = _fp;
    } else {
      _fp = _fpSeg.str;
    }
    _key = seg + '|' + _day + '|' + _menuVer + '|' + _total + '|' + list.length + '|' + _fp;
    if (typeof _custBrandRepCache[_key] === 'number') return _custBrandRepCache[_key];
  }
  var wSum = 0, rSum = 0, detW = 0, detR = 0;
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    var w = 0;
    try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.expectedTraffic === 'function') w = SIM.expectedTraffic(s, custNowDay()) || 0; } catch (e) { w = 0; }
    if (!(w > 0)) w = (s.seats || 40);
    var r = custRepOf(s, seg, st);
    wSum += w; rSum += w * r; detW += w; detR += w * r;
  }
  var total = 0;
  try { total = (GAME.sel && typeof GAME.sel.storeCount === 'function') ? GAME.sel.storeCount() : list.length; } catch (e) { total = list.length; }
  var aggN = Math.max(0, (total || list.length) - list.length);
  if (aggN > 0 && detW > 0) {
    var netAvg = detR / detW;                       // 全网平均口碑（明细店加权均值，暂定）
    var aggW = detW / Math.max(1, list.length) * aggN;
    wSum += aggW; rSum += aggW * netAvg;            // 聚合店构成用 CUST_CITY_AVG_MIX，口碑同全网均值
  }
  var out;
  if (!(wSum > 0)) out = custInitRepOf(list[0] || { rating: 4.0 })[seg];
  else out = Math.round((rSum / wSum) * 10) / 10;
  if (_useCache) {
    _custBrandRepCache[_key] = out;
    if (Object.keys(_custBrandRepCache).length > 64) _custBrandRepCache = {};
  }
  return out;
}

/* ================= 写操作（稿 §3.2） ================= */
/* 会员宽容垫（稿 §6.5）：负向冲击按该层会员占比打折，正向不打折 */
function _custPad(st, seg, delta) {
  if (delta >= 0) return delta;
  /* 会员占比数据源已由 member 域接管（MEMBER 稿 §2.1 / §8.1）：优先读
   * GAME.sel.memberShare；member.js 未加载时回退接管前的 members.bySeg，
   * 开局种子同值，宽容垫数值接管前后不变。公式一字不改。 */
  var share = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.memberShare === 'function') share = GAME.sel.memberShare(null, seg); } catch (e) { share = null; }
  if (typeof share !== 'number') share = (st.members && st.members.bySeg && typeof st.members.bySeg[seg] === 'number') ? st.members.bySeg[seg] : 0;
  return delta * (1 - share * CUST_MEMBER_PAD_K);
}
/* 影响入口：冲击不直改 rep，进 pending 按客层时滞摊开（稿 §4.2 / §4.4）。
 * kind 为 CUST_IMPACT 的行名时可省略 delta/lagDays，自动整行四层入队；
 * 指定 seg 时只入该层（delta 省略则取矩阵该格）。返回入队条数。 */
function custAddImpulse(storeId, seg, delta, lagDays, kind) {
  var st = custState();
  var n = 0;
  function push(sg, d, lag) {
    if (!custStoreById(storeId) && !st.rep[storeId]) return;
    d = _custPad(st, sg, d);
    if (!d) return;
    st.pending.push({ day: custNowDay(), storeId: storeId, seg: sg, delta: Math.round(d * 100) / 100, left: Math.max(1, Math.round(lag || CUST_SEG_LAG[sg])), kind: kind || '' });
    n++;
  }
  if (seg) {
    var d1 = (typeof delta === 'number') ? delta : ((kind && CUST_IMPACT[kind]) ? CUST_IMPACT[kind][seg] : 0);
    push(seg, d1, lagDays);
  } else if (kind && CUST_IMPACT[kind]) {
    var row = CUST_IMPACT[kind];
    for (var k = 0; k < CUST_SEGS.length; k++) push(CUST_SEGS[k], row[CUST_SEGS[k]], lagDays);
  } else if (typeof delta === 'number') {
    for (var m = 0; m < CUST_SEGS.length; m++) push(CUST_SEGS[m], delta, lagDays);
  }
  return n;
}
/* 记一笔投诉流水（稿 §5.3）：上限 300 条，超限丢最旧 */
function custAddComplaint(storeId, seg, kind, day, refId) {
  var st = custState();
  st.seq++;
  var c = { id: 'C' + st.seq, day: (typeof day === 'number') ? day : custNowDay(), storeId: storeId, seg: seg, kind: kind || '差评', handled: false, handledDay: 0, escalated: false, ref: refId || '' };
  st.complaints.unshift(c);
  if (st.complaints.length > CUST_COMPLAINT_CAP) st.complaints.length = CUST_COMPLAINT_CAP;
  // v1.6 沉浸感 #11：重大客诉（1 星/卫生/食安/出餐 ≥25 分钟）才弹信，普通差评只进列表（immComplaintLetter 内判重大 + 每店每天 1 封）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immComplaintLetter === 'function') immComplaintLetter(c.id); } catch (e) {}
  return c;
}
/* 差评处理（稿 §6.4）：action 'reply' 免费止跌标记；'coupon' 致歉补券（¥15–30，
 * 走 GAME.mut.money.spend）并按影响矩阵「已回复」行只回补出事的那一层（进 pending）。 */
function custHandleComplaint(id, action, couponAmt) {
  var st = custState();
  var c = null;
  for (var i = 0; i < st.complaints.length; i++) if (st.complaints[i].id === id) { c = st.complaints[i]; break; }
  if (!c || c.handled) return false;
  if (action === 'coupon') {
    var amt = _custClamp(Math.round(couponAmt || CUST_COUPON_DEFAULT), CUST_COUPON_MIN, CUST_COUPON_MAX);
    var spent = true;
    try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') spent = GAME.mut.money.spend(amt, '致歉补券'); } catch (e) {}
    if (!spent) return false; // 扣款失败（现金不足）：不标记已补券、不回补，避免账实不符
    c.coupon = amt;
    c.handled = true; c.handledDay = custNowDay(); c.action = 'coupon';
    /* 回补只走补券（稿 §6.4：回复免费止跌、补券才回补进 pending） */
    custAddImpulse(c.storeId, c.seg, CUST_IMPACT.replied[c.seg], CUST_SEG_LAG[c.seg], 'replied');
  } else {
    c.handled = true; c.handledDay = custNowDay(); c.action = 'reply';
  }
  try { if (typeof GAME !== 'undefined' && GAME.emit) GAME.emit('customers', { type: 'handleComplaint', id: id }); } catch (e) {}
  return true;
}
/* 调价标记（稿 §4.2 价格信号 + §4.4 涨价 / 降价行）：门店调价动作由拼接方调用 */
function custNotePriceChange(storeId, dir) {
  var st = custState();
  st.priceFx[storeId] = { dir: dir === 'down' ? 'down' : 'up', until: custNowDay() + CUST_PRICE_FX_DAYS };
  custAddImpulse(storeId, null, null, null, dir === 'down' ? 'priceDown' : 'priceUp');
}
/* 上新标记（稿 §4.2 新鲜感信号）：菜品域二期自动调用，一期可由拼接方在上新动作处调用 */
function custNoteNewDish(storeId) {
  var st = custState();
  st.freshFx[storeId] = { until: custNowDay() + CUST_FRESH_DAYS };
}
/* 二期守卫（稿 §6.1 定向营销）：一期不实现，恒返回 false */
function custApplyCampaign() { return false; }
/* 二期守卫（稿 §5.2 分时段曲线）：一期不实现 */
function custSegCurve() { return null; }

/* ================= 当日信号采集（只读现有域，全部守卫） ================= */
/* 当日平均出餐分钟：读 delivery 订单 timeline（placed → cooked），只统计 day 当天下的单 */
function _custCookAvgMin(storeId, day) {
  var sum = 0, n = 0;
  try {
    var dv = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.delivery : null;
    if (dv && Array.isArray(dv.orders)) {
      for (var i = 0; i < dv.orders.length; i++) {
        var o = dv.orders[i];
        if (!o || o.storeId !== storeId || !o.timeline || o.timeline.placed == null || o.timeline.cooked == null) continue;
        if (Math.floor(o.timeline.placed / 1440) !== day) continue;
        sum += (o.timeline.cooked - o.timeline.placed); n++;
      }
    }
  } catch (e) {}
  return n ? (sum / n) : null;
}
/* 当日流失率：读 SIM 客流状态（f.lost / f.todayArrived），无 SIM 或无数据返回 null */
function _custLostRate(store) {
  try {
    if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') {
      var f = SIM.flowState(store);
      if (f && (f.todayArrived || 0) > 0) return (f.lost || 0) / f.todayArrived;
      if (f && (f.arrived || 0) > 0) return (f.lost || 0) / f.arrived;
    }
  } catch (e) {}
  return null;
}
/* 目标值（稿 §4.2）：由当日真实经营信号算，40–92 */
function custTargetOf(st, store, seg, sig) {
  var t = CUST_TARGET_BASE + (((typeof store.health === 'number') ? store.health : 80) - CUST_TARGET_HEALTH_REF) * CUST_TARGET_HEALTH_W;
  if (sig.cookAvg != null) {
    var cv;
    if (sig.cookAvg <= CUST_COOK_FAST_MIN) cv = CUST_COOK_FAST_VAL;
    else if (sig.cookAvg >= CUST_COOK_SLOW_MIN) cv = CUST_COOK_SLOW_VAL;
    else cv = CUST_COOK_FAST_VAL + (CUST_COOK_SLOW_VAL - CUST_COOK_FAST_VAL) * (sig.cookAvg - CUST_COOK_FAST_MIN) / (CUST_COOK_SLOW_MIN - CUST_COOK_FAST_MIN);
    t += (seg === 'office') ? cv : cv * CUST_COOK_OTHER_W;
  }
  if (sig.lostRate != null && sig.lostRate > CUST_QUEUE_RATE) t += CUST_QUEUE_VAL[seg];
  if (sig.hygieneToday) t += CUST_HYGIENE_TARGET_VAL[seg];
  var pf = st.priceFx[store.id];
  if (pf && custNowDay() <= pf.until) {
    var pt = (pf.dir === 'down') ? CUST_PRICE_DOWN_TARGET : CUST_PRICE_UP_TARGET;
    if (typeof pt[seg] === 'number') t += pt[seg];
  }
  var ff = st.freshFx[store.id];
  if (ff && custNowDay() <= ff.until && typeof CUST_FRESH_TARGET[seg] === 'number') t += CUST_FRESH_TARGET[seg];
  return _custClamp(t, CUST_TARGET_MIN, CUST_TARGET_MAX);
}

/* ================= 配送差评旁路汇入（稿 §5.3，不双算） ================= */
/* 扫描 delivery 台账新增签收单：评分 ≤2 → 按下单时段归层记投诉 + 该层 −2 冲击。
 * 只读 GAME.state.delivery.ledger（台账只追加，id 'D<n>' 递增，用 _delivSeen 水位去重）；
 * 复购率 / 健康 / 台账 rating 三笔账一字不动。归层：周末→家庭；工作日午市→上班族；
 * 晚市及夜宵→学生；其余→上班族（暂定）；游客不点外卖，不归游客。 */
function _custDelivSeg(day, placedAbs) {
  var wd = -1;
  try { if (typeof gameWeekday === 'function') wd = gameWeekday(day); } catch (e) {}
  if (wd === 0 || wd === 6) return 'family';
  var hour = (typeof placedAbs === 'number') ? Math.floor((placedAbs % 1440) / 60) : 12;
  if (hour >= 11 && hour < 14) return 'office';
  if (hour >= 17 || hour < 5) return 'student';
  return 'office';
}
function _custScanDelivery(st, day) {
  try {
    var dv = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.delivery : null;
    if (!dv || !Array.isArray(dv.ledger)) return;
    var placedById = {};
    if (Array.isArray(dv.orders)) for (var j = 0; j < dv.orders.length; j++) { var oo = dv.orders[j]; if (oo && oo.timeline) placedById[oo.id] = oo.timeline.placed; }
    for (var i = 0; i < dv.ledger.length; i++) {
      var le = dv.ledger[i];
      if (!le || le.state !== 'signed' || typeof le.rating !== 'number' || le.rating > CUST_DELIV_BAD_RATING) continue;
      var num = parseInt(String(le.id || '').replace(/^D/, ''), 10);
      if (isNaN(num) || num <= st._delivSeen) continue;
      st._delivSeen = num;
      if (!st.rep[le.storeId]) continue;
      var seg = _custDelivSeg(le.day || day, placedById[le.id]);
      custAddComplaint(le.storeId, seg, '配送差评', le.day || day, le.id);
      custAddImpulse(le.storeId, seg, CUST_DELIV_BAD_VAL, CUST_SEG_LAG[seg], 'delivBad');
    }
  } catch (e) {}
}

/* ================= 评价生成（稿 §5.4） ================= */
var CUST_REVIEW_TXT = {
  slowCook: ['等了好久才上菜，午休时间都快没了。', '出餐太慢了，隔壁桌都吃完走了。'],
  queue: ['排队排到门外，前面还有十几桌，果断走了。', '等位太久了，带孩子实在耗不起。'],
  hygiene: ['桌面没擦干净，餐具也有点油，希望店里重视卫生。', '地上有点滑，环境卫生要跟上啊。'],
  good: ['出餐快，味道稳，公司楼下就认这家了。', '新菜很惊喜，已经推荐给同学了。', '带爸妈来吃的，分量足，环境也干净，会再来。', '路过进来试试，果然名不虚传，排队也值。'],
};
function _custGenReviews(st, store, sig, day) {
  try {
    if (typeof BIZ === 'undefined' || !BIZ || !Array.isArray(BIZ.reviews)) return;
    var rng = _custRng(_custHash(store.id + ':' + day) + 77);
    var cands = [];
    if (sig.cookAvg != null && sig.cookAvg >= CUST_IMPACT_SLOW_COOK_MIN) cands.push({ k: 'slowCook', w: Math.abs(CUST_IMPACT.slowCook.office), stars: 2 });
    if (sig.lostRate != null && sig.lostRate > CUST_IMPACT_QUEUE_RATE) cands.push({ k: 'queue', w: Math.abs(CUST_IMPACT.queue.tourist), stars: 2 });
    if (sig.hygieneToday) cands.push({ k: 'hygiene', w: Math.abs(CUST_IMPACT.hygiene.family), stars: 1 });
    var rep = custWeightedRep(store, st);
    if (rep >= 72) cands.push({ k: 'good', w: 5, stars: 5 });
    if (!cands.length) return;
    cands.sort(function (a, b) { return b.w - a.w; });
    var made = 0;
    for (var i = 0; i < cands.length && made < 2; i++) {
      if (made > 0 && rng() > 0.3) break;
      if (cands[i].w < CUST_REVIEW_SIGNAL_MIN && cands[i].k !== 'good') continue;
      var txts = CUST_REVIEW_TXT[cands[i].k];
      var txt = txts[Math.floor(rng() * txts.length) % txts.length];
      BIZ.reviews.unshift([store.name, cands[i].stars, txt, (rng() > 0.5 ? '大众点评' : '美团') + ' · 刚刚', false]);
      made++;
    }
    if (BIZ.reviews.length > CUST_REVIEW_CAP) BIZ.reviews.length = CUST_REVIEW_CAP;
  } catch (e) {}
}
/* 阶段 2 日统计优先（SIMV2-STAGE2-SPEC §3.4）：有逐客日统计时读它的流失率，
 * 无日统计时回退现有 _custLostRate 估算（流失率口径一致：当日流失 / 当日到店）。 */
function _custDayStatsLostRate(storeId, day) {
  try {
    var c2 = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.sim2) ? GAME.state.sim2.cust : null;
    var ds = c2 && c2.dayStats && c2.dayStats[day] && c2.dayStats[day][storeId];
    if (ds) {
      var arr = 0, lost = 0, k;
      if (typeof ds.arrived === 'number') arr = ds.arrived;
      else if (ds.arrivedBySeg) { for (k in ds.arrivedBySeg) arr += ds.arrivedBySeg[k] || 0; }
      if (typeof ds.lost === 'number') lost = ds.lost;
      else if (ds.lostBySeg) { for (k in ds.lostBySeg) lost += ds.lostBySeg[k] || 0; }
      if (arr > 0) return lost / arr;
    }
  } catch (e) {}
  return null;
}

/* 新店补种（稿 §4.3：品牌该层口碑 ×0.9，钳 30–92）——日界与开业共用同一口径。
 * v2.8：此前只在日界 _custDayStep 里补种，新店开业首日 rep 缺条目、首日口碑按
 * 公式现算（custRepOf 回退初值），与次日界补种值不一致；现开业当天即补种
 * （expand.js completePlan 在 addMany 后调用），首日即按真实值算。
 * 只补缺条目的店，已有条目原样不动；返回补种店数。 */
function custSeedNewStores(st) {
  st = st || custState();
  var list = custStoreList();
  var n = 0;
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || s.id == null || st.rep[s.id]) continue;
    st.mix[s.id] = custMixOf(s);
    var br = {};
    for (var b = 0; b < CUST_SEGS.length; b++) { var bs = CUST_SEGS[b]; br[bs] = _custClamp(Math.round(custBrandRep(bs, st) * CUST_NEW_STORE_BRAND_W), CUST_INIT_MIN, CUST_INIT_MAX); }
    st.rep[s.id] = br;
    n++;
  }
  return n;
}
/* ================= 日推进（稿 §4.2 / §5.3）：GAME.on('time') 按 day 去重 ================= */
function custDayTick(day) {
  if (typeof day !== 'number') day = custNowDay();
  var st = custState();
  if (typeof st._day !== 'number') st._day = day;
  if (day <= st._day) return;
  var from = st._day;
  st._day = day;
  for (var d = from + 1; d <= day; d++) _custDayStep(st, d - 1, d);
  // v1.6 沉浸感 #2：投诉升级后扫一遍差评发酵请示（同店 3 日内未处理 ≥3 条才入队，去重在 immEnqueue）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immAskScan === 'function') immAskScan(day); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME.emit) GAME.emit('customers', { type: 'day', day: day }); } catch (e) {}
}
/* 结算 endedDay、进入 newDay 的一步：信号 → 事件冲击 → pending 摊开 → 目标靠拢 → 评价 → 统计 */
function _custDayStep(st, endedDay, newDay) {
  var list = custStoreList();
  var i, s;
  /* 新出现的店补种子（稿 §4.3，口径见 custSeedNewStores；开业当天已补种的此处跳过） */
  custSeedNewStores(st);
  _custScanDelivery(st, endedDay);
  /* 投诉超 48 小时未处理：追加 −1 + 客服待办（稿 §5.3，XTASK 形状 {name,dept,owner,due,pr}） */
  for (i = 0; i < st.complaints.length; i++) {
    var c = st.complaints[i];
    if (c.handled || c.escalated || (endedDay - c.day) < CUST_ESCALATE_DAYS) continue;
    c.escalated = true;
    custAddImpulse(c.storeId, c.seg, CUST_ESCALATE_VAL, CUST_SEG_LAG[c.seg], 'badReview');
    try {
      var tk = (GAME.state.cross && GAME.state.cross.task) || null;
      if (Array.isArray(tk)) {
        var sname = (custStoreById(c.storeId) || {}).name || '门店';
        tk.unshift({ name: '跟进未处理投诉：' + sname + '（' + CUST_SEG_LABEL[c.seg] + '顾客）', dept: '客户服务中心', owner: '客服主管', due: newDay + 1, pr: 0 });
      }
    } catch (e) {}
  }
  /* 每店信号 + 矩阵事件冲击（稿 §4.4 的自动触发行） */
  var sigByStore = {};
  for (i = 0; i < list.length; i++) {
    s = list[i];
    if (!s || s.id == null || !st.rep[s.id]) continue;
    var dsLost = _custDayStatsLostRate(s.id, endedDay);
    /* SIM V2 阶段 3（§3.4）：出餐信号优先读员工域日统计 cookAvgMin（全渠道
     * fulfilMin 均值）；无员工日统计时回退现行 _custCookAvgMin（配送订单时间线，
     * 仅外卖单）。阈值 / 冲击矩阵 / 去重铁律一字不动。 */
    var _emp3CookAvg = null;
    try { if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3CookAvgMin === 'function') _emp3CookAvg = emp3CookAvgMin(s.id, endedDay); } catch (e) {}
    var sig = { cookAvg: (_emp3CookAvg != null ? _emp3CookAvg : _custCookAvgMin(s.id, endedDay)), lostRate: (dsLost != null ? dsLost : _custLostRate(s)), hygieneToday: false };
    for (var h = 0; h < st.complaints.length; h++) {
      var hc = st.complaints[h];
      if (hc.storeId === s.id && hc.day === endedDay && (hc.kind === '卫生投诉' || hc.kind === '食安投诉')) { sig.hygieneToday = true; break; }
    }
    sigByStore[s.id] = sig;
    /* v2.5 监管触发源最小前置：居民区门店油烟 / 噪音投诉、新菜宣传期宣传不符投诉。
     * 只补产生条件：每店每日每类至多 1 条，种子判定，快进与逐日一致。 */
    if (custZoneCat(s.zone) === '居民区' && typeof s.health === 'number' && s.health < CUST_SMOKE_HEALTH_LINE) {
      var _smkR = _custRng(_custHash(s.id + ':' + endedDay + ':smoke'))();
      if (_smkR < CUST_SMOKE_DAILY_CHANCE) {
        var _smkDup = false;
        for (var _si = 0; _si < st.complaints.length; _si++) { var _sc = st.complaints[_si]; if (_sc && _sc.storeId === s.id && _sc.day === endedDay && (_sc.kind === '油烟投诉' || _sc.kind === '噪音投诉')) { _smkDup = true; break; } }
        if (!_smkDup) custAddComplaint(s.id, 'family', _smkR < CUST_SMOKE_DAILY_CHANCE / 2 ? '油烟投诉' : '噪音投诉', endedDay);
      }
    }
    var _ff = st.freshFx[s.id];
    if (_ff && endedDay <= _ff.until) {
      if (_custRng(_custHash(s.id + ':' + endedDay + ':ad'))() < CUST_AD_CLAIM_DAILY_CHANCE) {
        var _adDup = false;
        for (var _ai = 0; _ai < st.complaints.length; _ai++) { var _ac = st.complaints[_ai]; if (_ac && _ac.storeId === s.id && _ac.day === endedDay && _ac.kind === '宣传不符投诉') { _adDup = true; break; } }
        if (!_adDup) custAddComplaint(s.id, 'office', '宣传不符投诉', endedDay);
      }
    }
    if (sig.cookAvg != null && sig.cookAvg >= CUST_IMPACT_SLOW_COOK_MIN) custAddImpulse(s.id, null, null, null, 'slowCook');
    if (sig.lostRate != null && sig.lostRate > CUST_IMPACT_QUEUE_RATE) {
      /* 阶段 2 去重（§3.4）：日界交接（sim.js _onDayBoundary 开头）与本处扫描是
       * 同一信号的两处读数；任一处发了，另一处须查 pending 去重
       * （同一店同一日 queue 冲击最多一条）。 */
      var _qDup = false;
      for (var _qi = 0; _qi < st.pending.length; _qi++) { var _qp = st.pending[_qi]; if (_qp.storeId === s.id && _qp.kind === 'queue' && _qp.day === newDay) { _qDup = true; break; } }
      if (!_qDup) custAddImpulse(s.id, null, null, null, 'queue');
    }
    if (sig.hygieneToday) custAddImpulse(s.id, null, null, null, 'hygiene');
  }
  /* pending 摊开：每条按剩余天数均摊，单店单层单日合计钳制 −8…+5（稿 §4.4） */
  var applied = {};
  var rest = [];
  for (i = 0; i < st.pending.length; i++) {
    var p = st.pending[i];
    var portion = p.delta / Math.max(1, p.left);
    p.delta = Math.round((p.delta - portion) * 100) / 100;
    p.left -= 1;
    var key = p.storeId + '|' + p.seg;
    applied[key] = (applied[key] || 0) + portion;
    if (p.left > 0) rest.push(p);
  }
  st.pending = rest;
  for (var key2 in applied) {
    var parts = key2.split('|');
    var sid = isNaN(+parts[0]) ? parts[0] : +parts[0];
    if (!st.rep[sid]) continue;
    st.rep[sid][parts[1]] = _custClamp(st.rep[sid][parts[1]] + _custClamp(applied[key2], CUST_DAILY_IMPACT_MIN, CUST_DAILY_IMPACT_MAX), CUST_REP_MIN, CUST_REP_MAX);
  }
  /* 目标值靠拢（涨慢跌快）+ 评价生成 + 当日分层客流统计 */
  var bySeg = { office: 0, student: 0, family: 0, tourist: 0 };
  for (i = 0; i < list.length; i++) {
    s = list[i];
    if (!s || s.id == null || !st.rep[s.id]) continue;
    var sg = sigByStore[s.id] || { cookAvg: null, lostRate: null, hygieneToday: false };
    for (var k = 0; k < CUST_SEGS.length; k++) {
      var seg = CUST_SEGS[k];
      var target = custTargetOf(st, s, seg, sg);
      var cur = st.rep[s.id][seg];
      var kk = (target >= cur) ? CUST_K_UP : CUST_K_DOWN;
      st.rep[s.id][seg] = _custClamp(cur + (target - cur) * kk, CUST_REP_MIN, CUST_REP_MAX);
    }
    _custGenReviews(st, s, sg, endedDay);
    var traffic = 0;
    try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.expectedTraffic === 'function') traffic = SIM.expectedTraffic(s, newDay) || 0; } catch (e) { traffic = 0; }
    if (!(traffic > 0)) traffic = (s.seats || 40) * 4.5;
    var mx = st.mix[s.id] || custMixOf(s);
    for (var t = 0; t < CUST_SEGS.length; t++) bySeg[CUST_SEGS[t]] += Math.round(traffic * (mx[CUST_SEGS[t]] || 0));
  }
  st.stats.todayBySeg = bySeg;
  st.stats._day = newDay;
}

/* ================= 界面：口碑评价页签深化（读真实状态，稿 §3.2 / §6.4） =================
 * 只产 HTML 字符串与绑定函数，挂接方式见 CUSTOMER-SPLICE.md；
 * 文案只写店里客人的事：哪类客人怎么看这家店、哪条投诉还没跟进。 */
function custSegWord(v) { return v >= 75 ? '口碑很好' : v >= 65 ? '口碑不错' : v >= 55 ? '口碑一般' : v >= 45 ? '口碑偏弱' : '口碑告急'; }
function custMatrixHTML() {
  var st = custState();
  var list = custStoreList();
  var rows = '';
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s || s.id == null || !st.rep[s.id]) continue;
    var mx = st.mix[s.id];
    var cells = '';
    for (var k = 0; k < CUST_SEGS.length; k++) {
      var seg = CUST_SEGS[k];
      var v = Math.round(st.rep[s.id][seg]);
      cells += '<td style="text-align:right"><b>' + v + '</b> <span style="color:var(--mut);font-size:11px">' + custSegWord(v) + ' · 常客占 ' + Math.round((mx[seg] || 0) * 100) + '%</span></td>';
    }
    rows += '<tr><td><b>' + s.name + '</b>' + (function () {
      /* v1.9：当日流失超 12% 的店，行下多一句「今天不少客人等太久走了」
       * （SIMV2-STAGE2-SPEC §5.2）；无 CUST2UI 时不显示，行文与旧版一致。 */
      try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.storeQueueNote === 'function') { var _qn = CUST2UI.storeQueueNote(s) || ''; if (_qn) return '<div style="font-size:11px;color:#F5C86B;font-weight:700">' + _qn + '</div>'; } } catch (e) {}
      return '';
    })() + '</td>' + cells + '<td style="text-align:right"><b>' + Math.round(custWeightedRep(s, st)) + '</b></td></tr>';
  }
  var brand = '';
  for (var b = 0; b < CUST_SEGS.length; b++) { var bs = CUST_SEGS[b]; brand += '<span style="margin-right:14px">' + CUST_SEG_LABEL[bs] + ' <b>' + Math.round(custBrandRep(bs, st)) + '</b></span>'; }
  var un = 0;
  for (var u = 0; u < st.complaints.length; u++) if (!st.complaints[u].handled) un++;
  /* v1.9 顾客到店（SIM V2 阶段 2）：矩阵下方加一行「今天谁来了」（全店今日到店
   * 的四类客人构成），流失超 12% 的店行下加一句提醒；都走 CUST2UI 适配层
   * （typeof 守卫），cust2-ui.js 未拼入或日统计未到时与旧版一字不差。 */
  var repToday = '';
  try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.repTodayHTML === 'function') repToday = CUST2UI.repTodayHTML() || ''; } catch (e) { repToday = ''; }
  return '<div class="glass" style="padding:12px 14px;margin-bottom:12px"><div style="font-weight:800;margin-bottom:6px">行无疆在各类客人心里的印象</div>' +
    '<div style="font-size:12.5px;color:#DCE9F7">' + brand + '</div>' +
    '<div style="font-size:12px;color:var(--mut);margin-top:4px">会员共 ' + st.members.total.toLocaleString() + ' 人，储值 ¥' + Math.round(st.members.stored / 10000) + ' 万；老会员对小问题更宽容。待跟进投诉 ' + un + ' 条。</div></div>' +
    repToday +
    '<table class="dtable" style="width:100%"><thead><tr><th>门店</th><th style="text-align:right">上班族</th><th style="text-align:right">学生</th><th style="text-align:right">家庭客</th><th style="text-align:right">游客</th><th style="text-align:right">综合</th></tr></thead><tbody>' + rows + '</tbody></table>';
}
function custComplaintsHTML() {
  var st = custState();
  if (!st.complaints.length) return '<div style="font-size:12.5px;color:var(--mut);padding:8px 0">暂无投诉记录，客人们最近挺满意。</div>';
  var out = '';
  for (var i = 0; i < Math.min(st.complaints.length, 30); i++) {
    var c = st.complaints[i];
    var s = custStoreById(c.storeId);
    out += '<div class="revCard glass"><div class="rh"><span class="pill warn">' + c.kind + '</span><span>' + ((s && s.name) || '门店') + '</span>' +
      '<span style="color:var(--mut);font-weight:600">' + CUST_SEG_LABEL[c.seg] + '顾客 · 第 ' + c.day + ' 天</span>' +
      (c.escalated && !c.handled ? '<span class="pill warn">已超时未跟进</span>' : '') +
      '<span style="margin-left:auto">' + (c.handled
        ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已跟进' + (c.coupon ? ' · 已补券 ¥' + c.coupon : '') + '</span>'
        : '<button class="actBtn" data-cust-reply="' + c.id + '">回复并跟进</button><button class="actBtn" data-cust-coupon="' + c.id + '" style="margin-left:6px">致歉补券 ¥' + CUST_COUPON_DEFAULT + '</button>') +
      '</span></div></div>';
  }
  return out;
}
/* 绑定投诉处理按钮（容器元素由页签渲染方传入） */
function custBindComplaints(el) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  el.querySelectorAll('[data-cust-reply]').forEach(function (b) { b.addEventListener('click', function () { custHandleComplaint(b.dataset.custReply, 'reply'); if (typeof renderSection === 'function') renderSection('market', '口碑评价'); }); });
  el.querySelectorAll('[data-cust-coupon]').forEach(function (b) { b.addEventListener('click', function () { custHandleComplaint(b.dataset.custCoupon, 'coupon'); if (typeof renderSection === 'function') renderSection('market', '口碑评价'); }); });
}

/* ================= 全局契约对象 + GAME 扩展（稿 §3.2） ================= */
var CUST = {
  state: custState, mixOf: custMixOfStore, repOf: custRepOf, weightedRep: custWeightedRep,
  repFactor: custRepFactor, brandRep: custBrandRep, targetOf: custTargetOf,
  addImpulse: custAddImpulse, addComplaint: custAddComplaint, handleComplaint: custHandleComplaint,
  notePriceChange: custNotePriceChange, noteNewDish: custNoteNewDish,
  applyCampaign: custApplyCampaign, segCurve: custSegCurve,   // 二期守卫
  dayTick: custDayTick, seedNewStores: custSeedNewStores, matrixHTML: custMatrixHTML, complaintsHTML: custComplaintsHTML, bindComplaints: custBindComplaints,
};
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.segMix = function (store) { return custMixOfStore(store); };
    GAME.sel.storeRep = function (store) { return custWeightedRep(store); };
    GAME.sel.brandRep = function (seg) { return custBrandRep(seg); };
    GAME.sel.repFactor = function (store) { return custRepFactor(store); };
    GAME.sel.segCurve = custSegCurve; // 二期（稿 §5.2）
    GAME.mut.customers = {
      addImpulse: function (storeId, seg, delta, lagDays, kind) { return custAddImpulse(storeId, seg, delta, lagDays, kind); },
      handleComplaint: function (id, action) { return custHandleComplaint(id, action); },
      applyCampaign: custApplyCampaign, // 二期（稿 §6.1）
    };
  }
} catch (e) {}
/* 日推进订阅：time 事件在 advanceDays / advanceMinutes / gDay 赋值时都会发，
 * custDayTick 内部按 st._day 去重，同一天只跑一次（稿 §4.2，挂 SIM 日界同层）。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { custDayTick(p && typeof p.day === 'number' ? p.day : custNowDay()); } catch (e) {} });
  }
} catch (e) {}
CUST_READY = true;
