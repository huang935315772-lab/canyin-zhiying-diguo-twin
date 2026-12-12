/* ================= 收购并购 · acquire.js（v1.5 一期框架） =================
 * 依据 ACQUIRE-DESIGN.md §16 一期范围实现：
 *   · acquire 域懒种子（GAME.state.acquire，模式同 delivery/credit）；
 *   · 独立转让市场：标的按种子确定性生成（成因三类：房租到期涨租 / 老板
 *     转行退休 / 持续亏损出清；规模 1–6 店；公开信息只给粗层——营收/利润
 *     只给 ±30% 宽区间并标「转让方自报」）；14 天刷新一批、在架 4–7 条、
 *     在架期 30–45 天、watch 关注标的过期只顺延；
 *   · 参考估值区间 GAME.sel.acqRefRange：EV/EBITDA 4–8 倍与年租金
 *     2.5–4 倍交叉校验出区间，置信等级强制标注（无尽调=低、基础尽调=中、
 *     永不到高），界面数字同屏带「基于公开信息估算」；
 *   · 基础版尽调：走 proj.js 项目系统立项（类型「尽职调查」，补丁规格见
 *     ACQUIRE-SPLICE.md）；费用/周期照 §5 基础档；隐藏问题池按成因加权
 *     种子埋 0–3 项，基础档查出率：表面问题必查、深层约三成；查出的必是
 *     真埋的（无假阳性）；
 *   · 多轮还价（v2.25）：mut.makeOffer/counterOffer 最多 5 轮，卖方
 *     底线与让步节奏按成因定（参数区），第 3 轮起对手可能竞价截胡；
 *     谈崩冷处理 20 天、谈崩两次下架、还价 3 天不答复超时谈崩；
 *   · 签约条款（v2.25）：定金 5%–10%（罚则照 §6.3）+ 一次付清或
 *     首付 40%–70% 分期（2–4 期/90 天一期、到期自动扣款、逾期罚息
 *     与信用记录）+ 对赌（留尾款、观察期真实营收结算、未达标扣尾款、
 *     超额奖励封顶）；
 *   · 付款只走公司账户通道（见 acqCompanyPayC 说明），钱不够 mut 层拒绝
 *     并给世界内原因；创始人个人账户在本模块没有任何入口；
 *   · 交割并店三选：换牌（rep 初值 ×0.82 按客层亲和钳制 0.70–0.92、mix
 *     向我方同商圈靠拢 50%，只走初值映射与 addImpulse，不直改后续口碑）/
 *     关店（设备回收 0.3–0.5、遣散 N/N+1、租约违约金，逐项走 money 总账）/
 *     留牌（v2.24 接通：原招牌与口碑零迁移损耗、整合期 90 天，交接对象
 *     调 GAME.mut.brands.acceptHandover 进多品牌矩阵，之后复制开店与
 *     关差店回炉走 brands 同一条链路）；
 *   · 成交回写 GAME.state.valuation.compTx（只追加，字段照 §9）；
 *   · §11 对账口 acqReconcile：定金+交割款+尾款+对赌扣减−退款 = 对价，
 *     逐分成立且尾款付清才 ok（奖励/罚息另计）；
 *   · acqDayTick 订阅 GAME 'time' 按 _day 幂等（市场刷新/在架过期/
 *     尽调到期/还价超时/尾款到期扣款/对赌到期结算）；
 *   · 开局 30 天保护：一期市场只挂独立池标的（对手接洽与反收购在三期），
 *     保护期口径记在 state.openDay / protectUntil 上，二三期沿用。
 * 仍预留：完整版尽调、并购贷、对手品牌整体收购、对手上门收购我方
 *   门店（inbound/respondInbound 桩）；对手抢我方在谈标的已由竞价
 *   截胡做实。
 * 金额一律整数分（字段带 C）；凡经公司账户进出的款项按整元划转（要价、
 *   定金、费用、补偿在生成/签约时即取整到元），分位只出现在估值与台账字段。
 * 就绪旗 ACQUIRE_READY：函数声明会提升、var 初始化不会，守卫只认它。
 */
var ACQUIRE_READY = false;

/* ================= 参数区（可调数值集中于此，函数内不散写） ================= */
var ACQ_PARAMS = {
  openDay: 214,               // 开局锚定日（store.js 日历锚点同日）
  protectDays: 30,            // 开局保护期（§14）：期内只挂独立池
  refreshDays: 14,            // 市场刷新间隔（§13）
  listMin: 4, listMax: 7,     // 每批在架条数（§13）
  shelfMin: 30, shelfMax: 45, // 单条在架期（§13）
  reportBand: 0.30,           // 自报营收/利润公开区间 ±30%（§3.3）
  evEbitdaLo: 4, evEbitdaHi: 8,   // EV/EBITDA 带（§13）
  rentMultLo: 2.5, rentMultHi: 4, // 年租金交叉校验带（§13）
  lossRentLo: 0.5, lossRentHi: 1.5, // 亏损标的按转让费/年租金口径
  ddFeeSingleYuan: [30000, 50000],  // 基础尽调费：单店 ¥3–5 万（§5）
  ddFeeChainYuan: [80000, 120000],  // 基础尽调费：小连锁 ¥8–12 万（§5）
  ddDays: [5, 7],             // 基础尽调周期（§5）
  ddDeepFindRate: 0.3,        // 基础档深层问题查出率约三成（§5）
  ddRepeatFeeRate: 0.3,       // 同标的二次尽调只收三成费用（§5）
  ddRepeatDaysRate: 0.5,      // 二次尽调周期减半（§5）
  depositPctMin: 5, depositPctMax: 10, depositPctDefault: 8, // 定金比例（§6.3/§13）
  exclusiveDays: 20,          // 排他期（§6.3 取 15–30 天中值）
  closeDueDays: 3,            // 签约后交割准备天数（证照过户任务）
  acceptBand: 0.90,           // 报价 ≥ 卖方底价（要价−已查实问题修复成本）×0.90 直接接受
  rejectBand: 0.75,           // 报价 < 底价 ×0.75 直接回绝；中间带卖方还价到底价
  rebrandBase: 0.82,          // 换牌口碑保留系数（§8.2/§13）
  rebrandClampLo: 0.70, rebrandClampHi: 0.92, // 客层钳制带（§8.2）
  rebrandMixPull: 0.5,        // mix 向我方同商圈靠拢 50%（§8.2）
  rebrandCostRate: 0.7,       // 翻牌装修 = PER_STORE 装修部分 ×0.7（§8.2）
  renovYuanPerStore: 86000,   // PER_STORE 中装修部分（expand.js：¥116,000 = 装修 86,000 + 设备 30,000）
  equipBookYuanPerStore: 116000, // 关店设备/装修折旧净值锚 = PER_STORE（§3.1/§8.3）
  equipBookYearDep: 0.10, equipBookFloor: 0.3, // 净值按店龄年折 10%、下限三成
  recoveryLo: 0.3, recoveryHi: 0.5,  // 设备回收率带（§8.3/§13）
  severWageYuan: 4800,        // 遣散月工资基数（门店员工月均，暂定随人才口径）
  leasePenaltyMonths: [2, 3], // 租约违约金 = 月租 × 2–3 个月（§8.3/§13）
  maxOpenDeals: 3,            // 同时进行中谈判上限（§14）
  taxReserveRate: 0.01,       // 交易税费一揽子预留 1%（§18，一期只记字段不单列）
  /* 多轮还价（v2.25，§6.1/§6.2）：卖方底线 = 底价（要价−已查实问题
   * 修复成本）× 成因系数——亏损出清急着脱手底线最低，老板转行不缺钱
   * 底线最高；每轮让步 = 与我方报价差距 × 成因让步率，越谈越 firm
   * （每多一轮让步率打九二折）；尽调查实问题在手时让步率再加 0.05。
   * 最多 5 轮、每轮对方还价 3 天内要答复，超时或报价太低谈崩：
   * 标的冷处理 20 天，同一标的谈崩两次老板直接不卖了下架。 */
  negoMaxRounds: 5, negoReplyDays: 3, negoCoolDays: 20,
  negoBottomRate: { 'loss-exit': 0.80, 'lease-expiry': 0.85, 'owner-exit': 0.88 },
  negoConcedeRate: { 'loss-exit': 0.50, 'lease-expiry': 0.40, 'owner-exit': 0.30 },
  negoConcedeDecay: 0.92, negoDdConcedeBonus: 0.05,
  /* 竞价截胡（v2.25，§6.2）：谈到第 3 轮起，现金最宽裕的对手可能
   * 入场出价（种子确定性判定），卖方还价不会低于对手出价；我方放弃
   * 或超时，对手就把标的买走下架。 */
  rivalBidFromRound: 3, rivalBidChance: 0.45, rivalBidPremium: [1.03, 1.08],
  /* 分期付款（v2.25，§6.3/§13）：首付占对价 40%–70%（定金计入首付，
   * 交割时补足），余款 2–4 期、每 90 天一期自动扣款（最长 12 个月）。
   * 逾期罚息 = 对价 × 万分之五/日，逾期超 60 天卖方起诉、超期部分
   * 罚息翻倍，单期罚息封顶该期金额两成；逾期同时落一笔合同履约
   * 信用记录（起诉再落一笔更重的）。证照已过户，卖方不自力收回
   * 门店，走罚息 + 信用 + 起诉这条现实路径。 */
  downPctMin: 40, downPctMax: 70, downPctDefault: 50,
  instPeriodsMin: 2, instPeriodsMax: 4, instPeriodsDefault: 3, instIntervalDays: 90,
  overduePenaltyRate: 0.0005, overduePenaltyCapRate: 0.20, overdueSueDays: 60,
  /* 对赌（v2.25，§6.3/§17 定案）：只保尾款、必须留分期尾款才成立。
   * 留牌观察 360 天（12 个月）、换牌只保第一个整合期 60 天、关店
   * 作废（关不关是买方的事，卖方不背锅）。承诺营收 = 转让方自报
   * 年营收 × 观察天数/365 × 九成；实际营收读被收购店真实累计营收
   * （revTotal 交割时快照、结算时取差）。未达标按差额比例扣尾款
   * （扣减 = 尾款总额 ×（1−达成率），从最后一期往前扣，上限未付
   * 尾款，不倒追已付）；达成率 ≥110% 给超额奖励 = 超出承诺部分
   * 的一成，封顶对价 5%。 */
  earnoutDaysKeep: 360, earnoutDaysRebrand: 60, earnoutPromiseRate: 0.90,
  earnoutBonusTrigger: 1.10, earnoutBonusRate: 0.10, earnoutBonusCapRate: 0.05,
};
/* 成因（§3.3，只写现实三类） */
var ACQ_REASONS = {
  'lease-expiry': { label: '房租到期，房东要涨租', blurb: '店本身经营不差，卡在续租条件上' },
  'owner-exit':   { label: '老板转行，安心退出', blurb: '老板另有打算，想把店交给能继续做的人' },
  'loss-exit':    { label: '持续亏损，止损出清', blurb: '已经连亏几个月，老板不想再撑' },
};
/* 隐藏问题池（§5）：surface=表面问题（租约/证照，基础档必查）；deep=深层（基础档约三成）。
 * w=按成因的埋点权重（lease/owner/loss 三列）。fixBaseYuan=单店修复/结清成本量级（暂定）。 */
var ACQ_ISSUE_POOL = [
  { key: 'lease-short',   label: '租约只剩不到一年，房东已口头要涨租三成', surface: true,  w: { 'lease-expiry': 10, 'owner-exit': 2, 'loss-exit': 3 }, fixBaseYuan: 0 },
  { key: 'cert-expired',  label: '食品经营许可证临期，主体与现经营者不一致', surface: true, w: { 'lease-expiry': 2, 'owner-exit': 3, 'loss-exit': 4 }, fixBaseYuan: 6000 },
  { key: 'wage-arrears',  label: '欠薪 1–3 个月，员工私下在找下家', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 2, 'loss-exit': 9 }, fixBaseYuan: 45000 },
  { key: 'social-arrears', label: '社保长期欠缴，金额不小', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 3, 'loss-exit': 8 }, fixBaseYuan: 60000 },
  { key: 'supplier-debt', label: '拖欠供应商货款，对方已停供一次', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 2, 'loss-exit': 9 }, fixBaseYuan: 38000 },
  { key: 'food-penalty',  label: '去年有一次食安处罚，没有对外公示', surface: false, w: { 'lease-expiry': 1, 'owner-exit': 2, 'loss-exit': 6 }, fixBaseYuan: 20000 },
  { key: 'equip-old',     label: '后厨设备老化，冷柜和灶台都要大修', surface: false, w: { 'lease-expiry': 3, 'owner-exit': 6, 'loss-exit': 5 }, fixBaseYuan: 52000 },
  { key: 'mgr-relative',  label: '现任店长是转让方的亲属，留任意愿不明', surface: false, w: { 'lease-expiry': 2, 'owner-exit': 7, 'loss-exit': 2 }, fixBaseYuan: 0 },
];
var ACQ_NAME_A = ['阿婆', '老街', '巷子口', '南风', '青禾', '半岛', '邻里', '初见', '山外', '拾味', '晚归', '小满'];
var ACQ_NAME_B = ['食铺', '饭堂', '小馆', '面档', '茶档', '食坊', '厨房', '饭馆'];
var ACQ_ZONES = [
  { city: '广州', zone: '客村' }, { city: '广州', zone: '江南西' }, { city: '广州', zone: '北京路' },
  { city: '广州', zone: '上下九' }, { city: '广州', zone: '员村' }, { city: '广州', zone: '赤岗' },
  { city: '广州', zone: '大学城' }, { city: '广州', zone: '西关' }, { city: '深圳', zone: '海岸城' },
  { city: '佛山', zone: '祖庙' },
];
var ACQ_KIND_FALLBACK = ['粉面', '快餐', '米线', '茶饮', '烧烤', '面馆', '烘焙', '酒馆'];
/* 客层亲和推导用的商圈构成基准（与 customers 的 CUST_ZONE_MIX 同数；customers
 * 在场时优先读它的 segMix，本表只作缺席兜底与标的侧推估）。 */
var ACQ_ZONE_MIX = {
  '写字楼区域': { office: 0.55, student: 0.10, family: 0.20, tourist: 0.15 },
  '大学城': { office: 0.10, student: 0.60, family: 0.15, tourist: 0.15 },
  '居民区': { office: 0.30, student: 0.10, family: 0.45, tourist: 0.15 },
  '交通枢纽': { office: 0.35, student: 0.10, family: 0.20, tourist: 0.35 },
  '老城商圈': { office: 0.20, student: 0.10, family: 0.35, tourist: 0.35 },
  '商业综合体': { office: 0.30, student: 0.20, family: 0.30, tourist: 0.20 },
};
var ACQ_SEGS = ['office', 'student', 'family', 'tourist'];
var ACQ_SEG_LABEL = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };

/* ================= 交接字段规范（组长定案①，BRANDS 接纳侧对齐） =================
 * 规范交接对象 = 设计稿 §8.1 字段 + kind（原业态）+ storeCount + recentPL。
 * chooseIntegMode('keep') 按此形状生成交接对象调 brands.acceptHandover；
 * 换牌/关店交割时也会按此形状生成 brandHandover 存进 holding，供核对。 */
var ACQ_HANDOVER_FIELDS = [
  'brandId',     // 品牌 id（独立标的为其 market id；对手品牌为 rivals 品牌 id）
  'name',        // 品牌/标的名称
  'kind',        // 原业态（BRANDS §10.1 必需，收购稿漏列，以接纳侧为准补入）
  'positioning', // 原定位一句话
  'priceIdx',    // 价格指数（对手口径；独立标的按要价与客单推估）
  'quality',     // 出品质量分（推估）
  'segAffinity', // 四客层亲和向量 {office,student,family,tourist}，合计 1
  'storeIds',    // 交割门店 id 清单
  'storeCount',  // 门店数（定级用，BRANDS §10.1）
  'recentPL',    // 近 3 月盈亏符号：1 盈利 / 0 持平 / -1 亏损（定级用）
  'keyPeople',   // [原店长/主厨 empId 或姓名]，约定首位为品牌负责人
  'menuKeep',    // 保留菜品 id 清单
  'reviewNote',  // 尽调与对赌摘要（世界内文字）
  'earnoutRef',  // 对赌条款引用（二期，一期为 null）
];

/* ================= 工具：时间 / 种子随机 / 金额 ================= */
function acqDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return ACQ_PARAMS.openDay;
}
function acqHash(s) { s = String(s == null ? '' : s); var h = 2166136261; for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
function acqRng(seed) { var a = (seed >>> 0) || 1; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function acqClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function acqRoundYuanC(c) { return Math.round((+c || 0) / 100) * 100; }        // 取整到元（仍以分计）
function acqRoundThousandYuanC(c) { return Math.round((+c || 0) / 100000) * 100000; } // 取整到千元
function acqMoneyC(c) { return '¥' + (((+c || 0) / 100)).toLocaleString('zh-CN', { maximumFractionDigits: 0 }); }
function acqMoneyWanC(c) { var w = (+c || 0) / 1000000; return '¥' + (Math.round(w * 10) / 10) + ' 万'; }
function acqFmtDate(day) { try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {} return '第 ' + day + ' 天'; }
function acqEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;'); }
function acqKinds() { try { if (typeof STORE_KINDS !== 'undefined' && Array.isArray(STORE_KINDS) && STORE_KINDS.length) return STORE_KINDS; } catch (e) {} return ACQ_KIND_FALLBACK; }
function acqZoneCat(zone) {
  var z = String(zone || '');
  if (/大学|高校/.test(z)) return '大学城';
  if (/枢纽|火车站|高铁|机场|客运站/.test(z)) return '交通枢纽';
  if (/珠江新城|写字楼|CBD|金融城|天河城/.test(z)) return '写字楼区域';
  if (/老城|上下九|北京路|西关|荔湾/.test(z)) return '老城商圈';
  if (/居民|社区|江南西|客村|赤岗|员村|祖庙/.test(z)) return '居民区';
  return '商业综合体';
}
function acqZoneMix(zone) { var m = ACQ_ZONE_MIX[acqZoneCat(zone)] || ACQ_ZONE_MIX['商业综合体']; return { office: m.office, student: m.student, family: m.family, tourist: m.tourist }; }
function acqEmit(type, payload) { try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('acquire', Object.assign({ type: type }, payload || {})); if (GAME && GAME._bump) GAME._bump(); } catch (e) {} }

/* ================= 状态：GAME.state.acquire 懒种子 ================= */
function acqState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.acquire : null; } catch (e) { st = null; }
  if (!st) {
    st = {
      market: [], deals: [], bids: [], holdings: [], inbound: [],
      watch: {}, seq: 0, _day: -1,
      openDay: acqDay(), protectUntil: 0, lastBatchDay: 0, batchSeq: 0,
    };
    st.protectUntil = st.openDay + ACQ_PARAMS.protectDays - 1;
    try { GAME.state.acquire = st; } catch (e) {}
    acqGenBatch(st, st.openDay, true);
    st._day = st.openDay;
  }
  if (!Array.isArray(st.market)) st.market = [];
  if (!Array.isArray(st.deals)) st.deals = [];
  if (!Array.isArray(st.bids)) st.bids = [];
  if (!Array.isArray(st.holdings)) st.holdings = [];
  if (!Array.isArray(st.inbound)) st.inbound = [];
  if (!st.watch) st.watch = {};
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = -1;
  return st;
}
/* 存档恢复后调用（save.js 恢复行，规格见 SPLICE）：补齐缺省字段、日推进基线对齐今天，不重放历史。 */
function acqRestore() {
  var st = acqState();
  st._day = acqDay();
  return st;
}
function acqTargetById(id) { var st = acqState(); for (var i = 0; i < st.market.length; i++) if (st.market[i].id === id) return st.market[i]; return null; }
function acqDealById(id) { var st = acqState(); for (var i = 0; i < st.deals.length; i++) if (st.deals[i].id === id) return st.deals[i]; return null; }
function acqOpenDealFor(targetId) {
  var st = acqState();
  for (var i = 0; i < st.deals.length; i++) {
    var d = st.deals[i];
    if (d.targetRef === targetId && ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0) return d;
  }
  return null;
}

/* ================= 转让市场：种子确定性生成（§3.3） ================= */
function acqGenTarget(st, batchNo, idx, day) {
  var rng = acqRng(acqHash('acq|' + batchNo + '|' + idx + '|' + st.seq));
  var kinds = acqKinds();
  var reasonKeys = Object.keys(ACQ_REASONS);
  var reason = reasonKeys[Math.floor(rng() * reasonKeys.length)];
  var storeCount = rng() < 0.35 ? 1 : 2 + Math.floor(rng() * 5); // 1 或 2–6
  var z0 = ACQ_ZONES[Math.floor(rng() * ACQ_ZONES.length)];
  var kind = kinds[Math.floor(rng() * kinds.length)];
  var name = ACQ_NAME_A[Math.floor(rng() * ACQ_NAME_A.length)] + ACQ_NAME_B[Math.floor(rng() * ACQ_NAME_B.length)];
  if (storeCount > 1) name += '（' + storeCount + ' 家店）';
  var stores = [], trueRevC = 0, trueEbitdaC = 0, rentC = 0;
  for (var i = 0; i < storeCount; i++) {
    var z = i === 0 ? z0 : ACQ_ZONES[Math.floor(rng() * ACQ_ZONES.length)];
    var area = 80 + Math.floor(rng() * 140);                    // 80–219 ㎡
    var seats = 30 + Math.floor(rng() * 60);                    // 30–89 座
    var rentMoC = acqRoundYuanC(area * (180 + rng() * 140) * 100); // 月租：面积 × ¥180–320/㎡
    rentMoC = Math.max(1200000, Math.min(9000000, rentMoC));
    var ageDays = 200 + Math.floor(rng() * 1600);
    var revYrC = acqRoundYuanC(seats * (95 + rng() * 85) * 365 * 100); // 年营收真实值（藏，公开层只给自报区间）
    var margin = reason === 'loss-exit' ? (-0.05 + rng() * 0.11) : reason === 'lease-expiry' ? (0.10 + rng() * 0.06) : (0.08 + rng() * 0.06);
    var ebitdaYrC = Math.round(revYrC * margin);
    stores.push({
      zone: z.zone, city: z.city, kind: kind, area: area, seats: seats,
      openDay: day - ageDays, ageDays: ageDays, rentC: rentMoC,
      staff: 8 + Math.floor(rng() * 10), staffYears: 1 + Math.floor(rng() * 5),
      revYrC: revYrC, ebitdaYrC: ebitdaYrC,
    });
    trueRevC += revYrC; trueEbitdaC += ebitdaYrC; rentC += rentMoC;
  }
  /* 自报数：真实值 ±30% 内偏移（种子定），公开层只给再扩 ±30% 的宽区间 */
  var repRevC = acqRoundYuanC(trueRevC * (1 + (rng() * 2 - 1) * ACQ_PARAMS.reportBand));
  var repEbitdaC = acqRoundYuanC(trueEbitdaC * (1 + (rng() * 2 - 1) * ACQ_PARAMS.reportBand)) + (reason === 'loss-exit' ? acqRoundYuanC(trueRevC * 0.02) : 0);
  var annualRentC = rentC * 12;
  /* 要价：盈利标的按 EBITDA 倍数与租金倍数取中，亏损标的按转让费口径 */
  var askC;
  if (trueEbitdaC > 0) askC = (trueEbitdaC * (5 + rng() * 2) + annualRentC * (2.8 + rng() * 0.9)) / 2;
  else askC = annualRentC * (0.8 + rng() * 0.7);
  askC = acqRoundThousandYuanC(askC);
  /* 隐藏问题：按成因加权埋 0–3 项；房租到期必带租约问题、亏损出清必带一项深层 */
  var issues = acqGenIssues(rng, reason, storeCount);
  var shelf = ACQ_PARAMS.shelfMin + Math.floor(rng() * (ACQ_PARAMS.shelfMax - ACQ_PARAMS.shelfMin + 1));
  var repEst = Math.round(acqClamp(58 + (trueEbitdaC / Math.max(1, trueRevC)) * 160 + (rng() * 10 - 5), 38, 84));
  st.seq++;
  return {
    id: 'ACQM' + st.seq, kind: storeCount > 1 ? 'indie-chain' : 'indie-single',
    name: name, city: z0.city, zone: z0.zone, stores: stores, storeCount: storeCount,
    reason: reason, listedDay: day, expireDay: day + shelf,
    askC: askC, infoLevel: 'public', seed: Math.floor(rng() * 1e9),
    trueRevC: trueRevC, trueEbitdaC: trueEbitdaC, annualRentC: annualRentC,
    reportedRevC: repRevC, reportedEbitdaC: repEbitdaC,
    segAffinity: acqZoneMix(z0.zone), repEst: repEst, issues: issues, ddCount: 0,
  };
}
function acqGenIssues(rng, reason, storeCount) {
  var n = rng() < 0.25 ? 0 : rng() < 0.62 ? 1 : rng() < 0.86 ? 2 : 3;
  var picked = [];
  function has(key) { return picked.some(function (p) { return p.key === key; }); }
  function addByKey(key) {
    for (var i = 0; i < ACQ_ISSUE_POOL.length; i++) if (ACQ_ISSUE_POOL[i].key === key && !has(key)) { picked.push(acqIssueInstance(ACQ_ISSUE_POOL[i], rng, storeCount)); return; }
  }
  if (reason === 'lease-expiry' && n === 0) n = 1;
  if (reason === 'lease-expiry') addByKey('lease-short');
  if (reason === 'loss-exit' && n === 0) n = 1;
  var guard = 0;
  while (picked.length < n && guard++ < 40) {
    var totalW = 0, j;
    for (j = 0; j < ACQ_ISSUE_POOL.length; j++) if (!has(ACQ_ISSUE_POOL[j].key)) totalW += ACQ_ISSUE_POOL[j].w[reason] || 1;
    var roll = rng() * totalW, acc = 0;
    for (j = 0; j < ACQ_ISSUE_POOL.length; j++) {
      if (has(ACQ_ISSUE_POOL[j].key)) continue;
      acc += ACQ_ISSUE_POOL[j].w[reason] || 1;
      if (roll <= acc) { picked.push(acqIssueInstance(ACQ_ISSUE_POOL[j], rng, storeCount)); break; }
    }
  }
  if (reason === 'loss-exit' && !picked.some(function (p) { return !p.surface; })) addByKey('wage-arrears');
  return picked.slice(0, 3);
}
function acqIssueInstance(def, rng, storeCount) {
  var fixC = def.key === 'lease-short' ? 0 : acqRoundYuanC(def.fixBaseYuan * (0.7 + rng() * 0.6) * Math.max(1, storeCount * 0.7) * 100);
  return { key: def.key, label: def.label, surface: !!def.surface, found: false, fixCostC: fixC };
}
/* 生成一批：先清过期未关注的，再补到 4–7 条（关注的只顺延，不冲掉） */
function acqGenBatch(st, day, first) {
  st.batchSeq++;
  var rng = acqRng(acqHash('acqbatch|' + st.batchSeq + '|' + day));
  var targetN = ACQ_PARAMS.listMin + Math.floor(rng() * (ACQ_PARAMS.listMax - ACQ_PARAMS.listMin + 1));
  st.market = st.market.filter(function (t) {
    if (day <= t.expireDay) return true;
    if (st.watch[t.id]) { t.expireDay = day + ACQ_PARAMS.shelfMin + Math.floor(rng() * (ACQ_PARAMS.shelfMax - ACQ_PARAMS.shelfMin + 1)); t.extended = true; return true; }
    return false;
  });
  var idx = 0;
  while (st.market.length < targetN && idx < 12) { st.market.push(acqGenTarget(st, st.batchSeq, idx, day)); idx++; }
  st.lastBatchDay = day;
  return st.market.length;
}
function acqListRefresh() {
  var st = acqState();
  acqGenBatch(st, acqDay(), false);
  acqEmit('market', { count: st.market.length });
  return st.market.length;
}

/* ================= 参考估值区间（§4，估算账 + 置信强制标注） ================= */
/* target 可传 market 标的对象或 deal。置信：一期最高「中」（有基础尽调），无尽调「低」，永不到「高」。 */
function acqRefRange(target) {
  if (!target) return null;
  var t = target.stores ? target : acqTargetById(target.targetRef);
  if (!t) return null;
  var estRevC = t.reportedRevC || 0, estEbitdaC = t.reportedEbitdaC || 0, annualRentC = t.annualRentC || 0;
  var evLoC = 0, evHiC = 0, rentLoC = Math.round(annualRentC * ACQ_PARAMS.rentMultLo), rentHiC = Math.round(annualRentC * ACQ_PARAMS.rentMultHi);
  var loC, hiC;
  if (estEbitdaC > 0) {
    evLoC = Math.round(estEbitdaC * ACQ_PARAMS.evEbitdaLo); evHiC = Math.round(estEbitdaC * ACQ_PARAMS.evEbitdaHi);
    loC = acqRoundThousandYuanC((evLoC + rentLoC) / 2); hiC = acqRoundThousandYuanC((evHiC + rentHiC) / 2);
    if (loC > hiC) { var mid = (loC + hiC) / 2; loC = acqRoundThousandYuanC(mid * 0.9); hiC = acqRoundThousandYuanC(mid * 1.1); }
  } else {
    loC = acqRoundThousandYuanC(annualRentC * ACQ_PARAMS.lossRentLo); hiC = acqRoundThousandYuanC(annualRentC * ACQ_PARAMS.lossRentHi);
  }
  var deal = target.stores ? acqOpenDealFor(t.id) : target;
  var conf = (deal && deal.ddTier === 'basic' && deal.ddDoneDay && acqDay() >= deal.ddDoneDay) ? '中' : '低';
  return {
    loC: loC, hiC: hiC, confidence: conf, basis: '基于公开信息估算',
    estRevC: estRevC, estEbitdaC: estEbitdaC, annualRentC: annualRentC,
    evLoC: evLoC, evHiC: evHiC, rentLoC: rentLoC, rentHiC: rentHiC,
  };
}
/* 公开信息层（界面用）：营收/利润只给 ±30% 宽区间，标「转让方自报」 */
function acqPublicInfo(t) {
  if (!t) return null;
  var b = ACQ_PARAMS.reportBand;
  return {
    id: t.id, name: t.name, city: t.city, zone: t.zone, kind: t.stores[0] ? t.stores[0].kind : '',
    storeCount: t.storeCount, reason: t.reason, reasonLabel: (ACQ_REASONS[t.reason] || {}).label || '',
    reasonBlurb: (ACQ_REASONS[t.reason] || {}).blurb || '',
    askC: t.askC, listedDay: t.listedDay, expireDay: t.expireDay, daysLeft: t.expireDay - acqDay(),
    revRangeC: [acqRoundYuanC(t.reportedRevC * (1 - b)), acqRoundYuanC(t.reportedRevC * (1 + b))],
    profitRangeC: [acqRoundYuanC(t.reportedEbitdaC * (1 - b)), acqRoundYuanC(t.reportedEbitdaC * (1 + b))],
    reportedNote: '转让方自报',
    stores: t.stores.map(function (s) { return { zone: s.zone, city: s.city, kind: s.kind, area: s.area, seats: s.seats, ageDays: s.ageDays, rentC: s.rentC }; }),
  };
}
function acqMarketList() {
  var st = acqState();
  return st.market.map(function (t) { var p = acqPublicInfo(t); p.refRange = acqRefRange(t); p.watched = !!st.watch[t.id]; return p; });
}

/* ================= 公司账户付款通道（§7 红线） =================
 * 公司账户的现金进出由资本域定规矩：公司现金只走 GAME.mut.money 的 spend/earn
 * （capital.js 的 _capCompanySpendYuan 同款落点），本模块在此之上做分→元换算、
 * 余额预检与业务留痕。创始人个人账户在本模块没有入口、没有任何函数读写它；
 * 钱不够时 mut.money.spend 返回 false，本层原样拒绝并给出世界内原因，不直改现金。 */
function acqCompanyPayC(amountC, memo, dealId) {
  amountC = Math.round(+amountC || 0);
  if (amountC <= 0) return { ok: false, reason: '金额不对，这笔钱付不出去' };
  if (amountC % 100 !== 0) return { ok: false, reason: '公司账户按整元划款，这笔金额对不上' };
  var yuan = amountC / 100;
  var cash = 0;
  try { cash = (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  if (cash < yuan) return { ok: false, reason: '公司账户余额不足，还差 ' + acqMoneyC((yuan - cash) * 100) };
  var ok = false;
  try { ok = !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(yuan, memo || '收购付款', { bizRef: { type: 'acquire', id: dealId || '' } })); } catch (e) { ok = false; }
  if (!ok) return { ok: false, reason: '公司账户余额不足，这笔钱付不出去' };
  return { ok: true, paidC: amountC };
}
function acqCompanyEarnC(amountC, memo, dealId) {
  amountC = Math.round(+amountC || 0);
  if (amountC <= 0 || amountC % 100 !== 0) return { ok: false, reason: '金额不对' };
  var ok = false;
  try { ok = !!(GAME.mut && GAME.mut.money && GAME.mut.money.earn(amountC / 100, memo || '收购回收', { bizRef: { type: 'acquire', id: dealId || '' } })); } catch (e) { ok = false; }
  return ok ? { ok: true, paidC: amountC } : { ok: false, reason: '公司账户入账失败' };
}
function acqDealLedger(deal, kind, amtC, note, day) {
  deal.ledger = deal.ledger || [];
  deal.ledger.push({ kind: kind, amtC: Math.round(amtC || 0), day: (typeof day === 'number' ? day : acqDay()), note: note || '' });
}
function acqFeed(text) { try { if (typeof feedAdd === 'function') feedAdd('战略数据中心', '并购岗', text, '经营'); } catch (e) {} }
function acqCreditRecord(kind, deal, amountYuan, level, note) {
  try {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function')
      GAME.mut.credit.record('合同', kind, deal.id, { amount: Math.round(amountYuan || 0), level: level || '提示', note: note || '' });
  } catch (e) {}
}
function acqCashYuan() { try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) { return 0; } }

/* ================= 尽职调查（§5 基础版，走项目系统立项） ================= */
function acqCreateDDProject(deal, t, feeYuan, days) {
  /* 项目创建接口（补丁规格见 ACQUIRE-SPLICE.md §3）：proj.js 新增类型「尽职调查」
   * 与任务模板后走宿主立项；宿主未拼补丁时按同一项目形状在本模块内落一条，
   * 字段与 proj.js 项目对象完全一致（id/name/type/dept/pm/members/budget/start/
   * due/status/tasks/expenses/changes/summary），集成后两条路径产出同形。 */
  var day = acqDay();
  var tasks = [
    { name: '租约与证照核查', dept: '法务合规中心', owner: '', start: day, end: day + days, pr: 0 },
    { name: '账目核对', dept: '财务管理中心', owner: '', start: day, end: day + days, pr: 0 },
    { name: '后厨与食安检查', dept: '质量安全中心', owner: '', start: day, end: Math.max(day + 1, day + days - 1), pr: 0 },
    { name: '员工与欠薪核查', dept: '人力资源中心', owner: '', start: day, end: day + days, pr: 0 },
  ];
  try {
    tasks.forEach(function (tk) {
      try { if (typeof deptByName === 'function' && typeof leadName === 'function') tk.owner = leadName(deptByName(tk.dept)) || ''; } catch (e) {}
    });
  } catch (e) {}
  var list = null;
  try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.projects) { if (!Array.isArray(GAME.state.projects.list)) GAME.state.projects.list = []; list = GAME.state.projects.list; } } catch (e) {}
  if (!list) return null;
  var maxId = 0;
  list.forEach(function (p) { if (p && typeof p.id === 'number' && p.id > maxId) maxId = p.id; });
  var proj = {
    id: maxId + 1, name: '尽职调查：' + t.name, type: '尽职调查', dept: '财务管理中心',
    pm: tasks[1].owner || '', members: tasks.map(function (x) { return x.owner; }).filter(Boolean),
    budget: feeYuan, start: day, due: day + days, status: '进行中',
    tasks: tasks,
    expenses: [{ id: 1, name: '尽职调查费（基础版）', dept: '财务管理中心', amount: feeYuan, day: day, status: '已付款' }],
    changes: [], summary: '', acqDealId: deal.id, acqTargetId: t.id,
  };
  list.unshift(proj);
  try { if (GAME.emit) GAME.emit('projects', { type: 'add', project: proj }); } catch (e) {}
  return proj;
}
function acqStartDD(targetId) {
  var st = acqState();
  var t = acqTargetById(targetId);
  if (!t) return { ok: false, reason: '这个标的已经下架了' };
  if (t.coolUntilDay && acqDay() < t.coolUntilDay) return { ok: false, reason: '上回谈崩了，对方还在气头上，' + acqFmtDate(t.coolUntilDay) + ' 之前不接洽' };
  var deal = acqOpenDealFor(targetId);
  if (deal && deal.ddId && (!deal.ddDoneDay || acqDay() < deal.ddDoneDay)) return { ok: false, reason: '尽职调查正在进行中' };
  if (!deal) {
    if (st.deals.filter(function (d) { return ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0; }).length >= ACQ_PARAMS.maxOpenDeals)
      return { ok: false, reason: '手头同时谈的交易太多，先收尾一笔再接新的' };
    deal = acqNewDeal(st, t);
  }
  var rng = acqRng(acqHash('acqdd|' + t.id + '|' + t.ddCount));
  var band = t.storeCount > 1 ? ACQ_PARAMS.ddFeeChainYuan : ACQ_PARAMS.ddFeeSingleYuan;
  var feeYuan = Math.round(band[0] + rng() * (band[1] - band[0]));
  var days = ACQ_PARAMS.ddDays[0] + Math.floor(rng() * (ACQ_PARAMS.ddDays[1] - ACQ_PARAMS.ddDays[0] + 1));
  if (t.ddCount > 0) { feeYuan = Math.round(feeYuan * ACQ_PARAMS.ddRepeatFeeRate); days = Math.max(2, Math.round(days * ACQ_PARAMS.ddRepeatDaysRate)); }
  var pay = acqCompanyPayC(feeYuan * 100, '尽职调查费：' + t.name, deal.id);
  if (!pay.ok) return pay;
  var proj = acqCreateDDProject(deal, t, feeYuan, days);
  deal.ddId = proj ? proj.id : ('acq-dd-' + deal.id);
  deal.ddTier = 'basic'; deal.ddFeeC = feeYuan * 100; deal.ddStartDay = acqDay(); deal.ddDoneDay = acqDay() + days;
  deal.stage = '尽调中';
  acqDealLedger(deal, 'ddFee', feeYuan * 100, '尽职调查费（基础版，不退）');
  t.ddCount++;
  acqEmit('dd', { dealId: deal.id, ddId: deal.ddId });
  return { ok: true, dealId: deal.id, ddId: deal.ddId, feeC: feeYuan * 100, doneDay: deal.ddDoneDay };
}
function acqFinishDD(deal) {
  var t = acqTargetById(deal.targetRef);
  deal.stage = '已尽调';
  deal.ddFindings = [];
  if (t) {
    var rng = acqRng(acqHash('acqddfind|' + t.id + '|' + deal.ddId));
    t.issues.forEach(function (iss) {
      if (iss.found) { deal.ddFindings.push({ key: iss.key, label: iss.label, surface: iss.surface, fixCostC: iss.fixCostC }); return; }
      var hit = iss.surface ? true : rng() < ACQ_PARAMS.ddDeepFindRate;
      if (hit) { iss.found = true; deal.ddFindings.push({ key: iss.key, label: iss.label, surface: iss.surface, fixCostC: iss.fixCostC }); }
    });
  }
  deal.ddKnownFixC = deal.ddFindings.reduce(function (n, f) { return n + (f.fixCostC || 0); }, 0);
  var proj = null;
  try { (GAME.state.projects.list || []).forEach(function (p) { if (p && p.id === deal.ddId) proj = p; }); } catch (e) {}
  if (proj) {
    proj.status = '已验收'; proj.tasks.forEach(function (tk) { tk.pr = 100; });
    proj.summary = deal.ddFindings.length ? ('查出 ' + deal.ddFindings.length + ' 项问题：' + deal.ddFindings.map(function (f) { return f.label; }).join('；')) : '租约、证照、账目与用工都核对过，没有查出问题。';
  }
  acqEmit('ddDone', { dealId: deal.id, findings: deal.ddFindings.length });
  return deal.ddFindings;
}
function acqNewDeal(st, t) {
  st.seq++;
  var deal = {
    id: 'ACQD' + st.seq, targetKind: 'indie', targetRef: t.id, brandId: null, storeIds: [],
    stage: '接洽中', round: 0, myOfferC: 0, theirAskC: t.askC, priceC: 0,
    refRangeC: null, confidence: '低', depositC: 0, exclusiveUntilDay: 0,
    ddId: null, ddTier: null, ddFindings: [], ddKnownFixC: 0,
    negoLog: [], replyDeadlineDay: 0, rivalBid: null, sellerBottomC: 0,
    terms: { depositPct: 0, exclusiveDays: ACQ_PARAMS.exclusiveDays, payPlan: 'full', downPct: 0, downC: 0, tailC: 0, periods: 0, schedule: [], earnout: null },
    ledger: [], createdDay: acqDay(), closedDay: 0, outcome: '',
    taxReserveC: 0, refundC: 0,
  };
  var rr = acqRefRange(t);
  if (rr) { deal.refRangeC = [rr.loC, rr.hiC]; deal.confidence = rr.confidence; }
  st.deals.push(deal);
  return deal;
}

/* ================= 多轮还价（§6.1/§6.2，v2.25 做实） =================
 * 卖方底价 = 要价 − 已查实问题修复成本（尽调筹码直接压底价）；
 * 卖方底线 = 底价 × 成因系数（亏损急售最低、转行不缺钱最高），
 * 还价从要价出发逐轮向底线让步，永远不破底线。我方报价达到
 * 底价九成对方直接点头（与一期口径一致）；报到对方当前要价或
 * 以上按对方要价成交，不让玩家多付自己喊高的部分。报价低于
 * 底价七成五视为没诚意，当场谈崩。 */
function acqSellerFloorC(deal, t) { return Math.max(0, t.askC - (deal.ddKnownFixC || 0)); }
function acqSellerBottomC(deal, t) {
  var rate = ACQ_PARAMS.negoBottomRate[t.reason] || 0.85;
  return acqRoundYuanC(acqSellerFloorC(deal, t) * rate);
}
function acqBreakDeal(st, deal, t, outcome, day) {
  day = (typeof day === 'number' ? day : acqDay());
  deal.stage = '已破裂'; deal.closedDay = day; deal.outcome = outcome; deal.replyDeadlineDay = 0;
  if (t) {
    t.breakCount = (t.breakCount || 0) + 1;
    if (deal.rivalBid && deal.rivalBid.amtC > 0) {
      /* 有对手在竞价时谈崩，对手直接把标的买走（§6.2 截胡） */
      st.market = st.market.filter(function (x) { return x.id !== t.id; });
      delete st.watch[t.id];
      deal.outcome = outcome + '；' + deal.rivalBid.name + ' 顺势把这家店买走了';
      acqFeed('「' + t.name + '」被' + deal.rivalBid.name + '买走了，我方这笔收购就此落空。');
    } else if (t.breakCount >= 2) {
      st.market = st.market.filter(function (x) { return x.id !== t.id; });
      delete st.watch[t.id];
      deal.outcome = outcome + '；谈崩两次，老板把店撤下不卖了';
      acqFeed('「' + t.name + '」的老板把转让撤了下来，这家店暂时不卖了。');
    } else {
      t.coolUntilDay = day + ACQ_PARAMS.negoCoolDays;
      acqFeed('「' + t.name + '」这笔收购谈崩了，对方 ' + ACQ_PARAMS.negoCoolDays + ' 天内不再接洽。');
    }
  }
  acqEmit('break', { dealId: deal.id, outcome: deal.outcome });
  return deal;
}
/* 竞价入场（§6.2）：第 3 轮起种子判定，现金最宽裕的对手出价；
 * 对手不在场（未加载竞争域）则不竞价，不编造买家。 */
function acqRivalBidMaybe(st, deal, t, offerC, round) {
  if (round < ACQ_PARAMS.rivalBidFromRound || deal.rivalBid) return null;
  var brands = null;
  try { if (typeof rivalState === 'function') brands = rivalState().brands; } catch (e) {}
  if (!brands) { try { brands = GAME.state.rivals && GAME.state.rivals.brands; } catch (e) {} }
  if (!Array.isArray(brands) || !brands.length) return null;
  var rng = acqRng(acqHash('acqrival|' + deal.id + '|' + round));
  if (rng() >= ACQ_PARAMS.rivalBidChance) return null;
  var best = null;
  brands.forEach(function (b) { if (b && (!best || (b.cash || 0) > (best.cash || 0))) best = b; });
  if (!best) return null;
  var prem = ACQ_PARAMS.rivalBidPremium[0] + rng() * (ACQ_PARAMS.rivalBidPremium[1] - ACQ_PARAMS.rivalBidPremium[0]);
  var amtC = Math.min(t.askC, acqRoundThousandYuanC(Math.max(offerC, acqSellerBottomC(deal, t)) * prem));
  if (amtC <= offerC) return null;
  deal.rivalBid = { name: best.name || '对手', brandId: best.id || '', amtC: amtC, day: acqDay(), round: round };
  st.bids.push({ dealId: deal.id, bidder: best.id || best.name, amtC: amtC, day: acqDay() });
  acqFeed(best.name + '也看上了「' + t.name + '」，已经出价 ' + acqMoneyC(amtC) + '。');
  return deal.rivalBid;
}
function acqMakeOffer(targetId, offerC, opts) {
  opts = opts || {};
  var st = acqState();
  var t = acqTargetById(targetId);
  if (!t) return { ok: false, reason: '这个标的已经下架了' };
  if (t.coolUntilDay && acqDay() < t.coolUntilDay) return { ok: false, reason: '上回谈崩了，对方还在气头上，' + acqFmtDate(t.coolUntilDay) + ' 之前不接洽' };
  offerC = acqRoundYuanC(offerC);
  if (offerC <= 0) return { ok: false, reason: '报价不对' };
  var deal = acqOpenDealFor(targetId);
  if (!deal) {
    if (st.deals.filter(function (d) { return ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(d.stage) >= 0; }).length >= ACQ_PARAMS.maxOpenDeals)
      return { ok: false, reason: '手头同时谈的交易太多，先收尾一笔再接新的' };
    deal = acqNewDeal(st, t);
  }
  if (deal.stage === '尽调中') return { ok: false, reason: '尽职调查还没出结论，等报告回来再报价' };
  if (deal.stage === '已签约' || deal.stage === '待并店') return { ok: false, reason: '这笔交易已经签约了' };
  if (deal.stage === '已接受') return { ok: false, reason: '成交价已经定下来了，接下来是签约付定金' };
  if (deal.stage === '报价待确认' && deal.sellerReply === 'accepted') return { ok: false, reason: '对方已经点头了，确认成交价就能签约；想改价先放弃这笔再谈' };
  if (deal.stage === '报价待确认' && deal.sellerReply === 'counter') {
    if ((deal.round || 0) >= ACQ_PARAMS.negoMaxRounds) return { ok: false, reason: '对方把话说死了，这是最后一口价：接受 ' + acqMoneyC(deal.theirAskC) + ' 就签，不接受就只能放弃' };
    if (offerC <= (deal.myOfferC || 0)) return { ok: false, reason: '这一轮的报价比上一轮还低，对方不会接；要么加价，要么接受对方的还价' };
  }
  var round = (deal.round || 0) + 1;
  deal.round = round; deal.myOfferC = offerC;
  deal.negoLog = deal.negoLog || [];
  var rr = acqRefRange(t);
  if (rr) { deal.refRangeC = [rr.loC, rr.hiC]; deal.confidence = rr.confidence; }
  var floorC = acqSellerFloorC(deal, t);
  var bottomC = acqSellerBottomC(deal, t);
  deal.sellerFloorC = floorC; deal.sellerBottomC = bottomC;
  st.bids.push({ dealId: deal.id, bidder: 'player', amtC: offerC, day: acqDay() });
  deal.negoLog.push({ round: round, who: '我方', amtC: offerC, day: acqDay(), note: '第 ' + round + ' 轮报价' });
  if (offerC < Math.round(floorC * ACQ_PARAMS.rejectBand)) {
    deal.sellerReply = 'rejected';
    acqBreakDeal(st, deal, t, '报价太低，对方觉得没诚意，不再谈');
    return { ok: true, dealId: deal.id, reply: 'rejected', round: round, note: '对方觉得这个价没有诚意，谈崩了。' + (acqTargetById(t.id) ? ACQ_PARAMS.negoCoolDays + ' 天内对方不再接洽。' : '') };
  }
  if (offerC >= deal.theirAskC || offerC >= Math.round(floorC * ACQ_PARAMS.acceptBand)) {
    var agreedC = offerC >= deal.theirAskC ? deal.theirAskC : offerC;
    deal.sellerReply = 'accepted'; deal.agreedC = agreedC; deal.stage = '报价待确认'; deal.replyDeadlineDay = 0;
    deal.negoLog.push({ round: round, who: '对方', amtC: agreedC, day: acqDay(), note: '对方点头，这个价可以签' });
    acqEmit('offer', { dealId: deal.id, reply: 'accepted', round: round });
    return { ok: true, dealId: deal.id, reply: 'accepted', round: round, agreedC: agreedC, note: '对方点了头，' + acqMoneyC(agreedC) + ' 可以签' };
  }
  /* 对方还价：从当前要价向底线让步一截，轮次越后让得越少 */
  var concede = (ACQ_PARAMS.negoConcedeRate[t.reason] || 0.35) * Math.pow(ACQ_PARAMS.negoConcedeDecay, round - 1);
  if ((deal.ddKnownFixC || 0) > 0) concede += ACQ_PARAMS.negoDdConcedeBonus;
  var counterC = deal.theirAskC - (deal.theirAskC - Math.max(offerC, bottomC)) * concede;
  counterC = Math.max(bottomC, acqRoundThousandYuanC(counterC));
  var rival = acqRivalBidMaybe(st, deal, t, offerC, round);
  if (deal.rivalBid && deal.rivalBid.amtC > counterC) counterC = Math.min(t.askC, deal.rivalBid.amtC);
  if (counterC <= offerC) { /* 让步后已经贴到我方报价，对方干脆点头 */
    deal.sellerReply = 'accepted'; deal.agreedC = offerC; deal.stage = '报价待确认'; deal.replyDeadlineDay = 0;
    deal.negoLog.push({ round: round, who: '对方', amtC: offerC, day: acqDay(), note: '对方想了想，按我方报价成交' });
    acqEmit('offer', { dealId: deal.id, reply: 'accepted', round: round });
    return { ok: true, dealId: deal.id, reply: 'accepted', round: round, agreedC: offerC, note: '对方想了想，按我方报价 ' + acqMoneyC(offerC) + ' 成交' };
  }
  deal.sellerReply = 'counter'; deal.theirAskC = counterC; deal.agreedC = counterC; deal.stage = '报价待确认';
  deal.replyDeadlineDay = acqDay() + ACQ_PARAMS.negoReplyDays;
  st.bids.push({ dealId: deal.id, bidder: 'seller', amtC: counterC, day: acqDay() });
  var finalRound = round >= ACQ_PARAMS.negoMaxRounds;
  deal.negoLog.push({ round: round, who: '对方', amtC: counterC, day: acqDay(), note: finalRound ? '对方最后一口价' : '对方还价' });
  acqEmit('offer', { dealId: deal.id, reply: 'counter', round: round });
  var note = '对方还价到 ' + acqMoneyC(counterC) + '（第 ' + round + ' 轮）';
  if (rival) note += '；' + rival.name + '也入场出价 ' + acqMoneyC(rival.amtC) + '，对方咬住不肯再降';
  else if (deal.rivalBid) note += '；' + deal.rivalBid.name + '的出价 ' + acqMoneyC(deal.rivalBid.amtC) + ' 还在桌上';
  note += finalRound ? '。这是最后一口价，' + acqFmtDate(deal.replyDeadlineDay) + ' 前接受就能签，过期谈崩。'
    : '。接受这个价就能签，也可以再加一轮（最多 ' + ACQ_PARAMS.negoMaxRounds + ' 轮），' + acqFmtDate(deal.replyDeadlineDay) + ' 前要答复。';
  return { ok: true, dealId: deal.id, reply: 'counter', round: round, counterC: counterC, rivalBid: deal.rivalBid || null, replyDeadlineDay: deal.replyDeadlineDay, note: note };
}
function acqCounterOffer(dealId, offerC) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  return acqMakeOffer(deal.targetRef, offerC);
}
function acqAcceptDeal(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (deal.stage !== '报价待确认') return { ok: false, reason: '现在还不到确认成交这一步' };
  deal.priceC = deal.agreedC || deal.myOfferC;
  deal.taxReserveC = Math.round(deal.priceC * ACQ_PARAMS.taxReserveRate / 100) * 100;
  deal.stage = '已接受'; deal.replyDeadlineDay = 0;
  acqEmit('accept', { dealId: deal.id, priceC: deal.priceC });
  return { ok: true, dealId: deal.id, priceC: deal.priceC };
}
/* 签约条款（§6.3）：定金 5%–10% 换排他期；付款可一次付清，或首付
 * 40%–70%（定金计入首付、交割时补足）+ 余款分期；对赌必须留尾款，
 * 所以只能跟分期一起签。条款在签约时定死，之后不改。 */
function acqSignDeal(dealId, opts) {
  opts = opts || {};
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (deal.stage !== '已接受') return { ok: false, reason: '先确认成交价，再签约付定金' };
  var payPlan = opts.payPlan === 'installment' ? 'installment' : 'full';
  var wantEarnout = !!opts.earnout;
  if (wantEarnout && payPlan !== 'installment') return { ok: false, reason: '对赌要留一截尾款到观察期满再结，一次付清就没法对赌了；改成分期付款再签' };
  var pct = acqClamp(Math.round(opts.depositPct || ACQ_PARAMS.depositPctDefault), ACQ_PARAMS.depositPctMin, ACQ_PARAMS.depositPctMax);
  var depositC = acqRoundYuanC(deal.priceC * pct / 100);
  var downPct = 0, downC = deal.priceC, tailC = 0, periods = 0;
  if (payPlan === 'installment') {
    downPct = acqClamp(Math.round(opts.downPct || ACQ_PARAMS.downPctDefault), ACQ_PARAMS.downPctMin, ACQ_PARAMS.downPctMax);
    periods = acqClamp(Math.round(opts.periods || ACQ_PARAMS.instPeriodsDefault), ACQ_PARAMS.instPeriodsMin, ACQ_PARAMS.instPeriodsMax);
    downC = acqRoundYuanC(deal.priceC * downPct / 100);
    tailC = deal.priceC - downC;
    if (tailC <= 0) return { ok: false, reason: '首付已经覆盖全部对价，不用分期了' };
  }
  var pay = acqCompanyPayC(depositC, '收购定金：' + deal.id, deal.id);
  if (!pay.ok) return pay; // 钱不够：mut 层拒绝，签约不成立（§7）
  deal.depositC = depositC;
  deal.terms = deal.terms || {};
  deal.terms.depositPct = pct;
  deal.terms.payPlan = payPlan; deal.terms.downPct = downPct; deal.terms.downC = downC;
  deal.terms.tailC = tailC; deal.terms.periods = periods;
  deal.terms.schedule = [];
  if (payPlan === 'installment') {
    var eachC = acqRoundYuanC(tailC / periods), leftC = tailC;
    for (var i = 1; i <= periods; i++) {
      var amtC = i === periods ? leftC : eachC;
      leftC -= amtC;
      deal.terms.schedule.push({ n: i, amtC: amtC, origAmtC: amtC, dueDay: 0, paidDay: 0, status: '待交割', penaltyC: 0, creditRecorded: false, sueRecorded: false });
    }
  }
  deal.terms.earnout = wantEarnout ? {
    status: '待交割', days: 0, baselineRevC: 0, actualRevC: 0, deductC: 0,
    bonusC: 0, bonusPendingC: 0, settleDay: 0, settledDay: 0, storeIds: [], revSnapshot: {}, note: '',
  } : null;
  deal.exclusiveUntilDay = acqDay() + (deal.terms.exclusiveDays || ACQ_PARAMS.exclusiveDays);
  deal.closeDueDay = acqDay() + ACQ_PARAMS.closeDueDays;
  deal.stage = '已签约';
  acqDealLedger(deal, 'deposit', depositC, '定金 ' + pct + '%（买方毁约不退、卖方毁约双倍返还）');
  acqEmit('sign', { dealId: deal.id, depositC: depositC });
  return { ok: true, dealId: deal.id, depositC: depositC, exclusiveUntilDay: deal.exclusiveUntilDay, payPlan: payPlan, downC: downC, tailC: tailC, periods: periods, earnout: wantEarnout };
}
function acqWalkAway(dealId) {
  var st = acqState();
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (['已交割', '已破裂', '已放弃'].indexOf(deal.stage) >= 0) return { ok: false, reason: '这笔交易已经结束了' };
  var forfeitC = 0;
  if (deal.stage === '已签约' || deal.stage === '待并店') { forfeitC = deal.depositC || 0; deal.depositForfeitC = forfeitC; } // §6.3 定金罚则：买方毁约不退
  var t = acqTargetById(deal.targetRef);
  deal.stage = '已放弃'; deal.closedDay = acqDay(); deal.replyDeadlineDay = 0;
  deal.outcome = forfeitC ? '签约后放弃，定金按约不退' : '未签约放弃，尽调费不退';
  if (!forfeitC && t && deal.rivalBid && deal.rivalBid.amtC > 0) {
    st.market = st.market.filter(function (x) { return x.id !== t.id; });
    delete st.watch[t.id];
    deal.outcome += '；' + deal.rivalBid.name + '顺势把这家店买走了';
    acqFeed('我方放弃了「' + t.name + '」，' + deal.rivalBid.name + '顺势把这家店买走了。');
  }
  acqEmit('walkAway', { dealId: deal.id, forfeitC: forfeitC });
  return { ok: true, dealId: deal.id, forfeitC: forfeitC };
}
function acqReserved(what) { return { ok: false, reserved: true, reason: what + '这条线还没开，先把手头的交易谈完' }; }

/* ================= 分期尾款（§6.3，v2.25 做实） ================= */
function acqSchedule(deal) { return (deal.terms && Array.isArray(deal.terms.schedule)) ? deal.terms.schedule : []; }
function acqUnpaidTailC(deal) {
  return acqSchedule(deal).reduce(function (n, s) { return n + ((s.status === '待付' || s.status === '逾期') ? s.amtC : 0); }, 0);
}
function acqInstPenaltyC(deal, inst, day) {
  if (!inst.dueDay || day <= inst.dueDay || inst.amtC <= 0) return 0;
  var overdue = day - inst.dueDay;
  var sue = ACQ_PARAMS.overdueSueDays;
  var weighted = Math.min(overdue, sue) + 2 * Math.max(0, overdue - sue); // 起诉后超期部分罚息翻倍
  var pen = Math.round(deal.priceC * ACQ_PARAMS.overduePenaltyRate * weighted / 100) * 100;
  return Math.min(pen, acqRoundYuanC(inst.origAmtC * ACQ_PARAMS.overduePenaltyCapRate));
}
function acqPayInst(deal, inst, day, auto) {
  var penaltyC = acqInstPenaltyC(deal, inst, day);
  var totalC = inst.amtC + penaltyC;
  var t = acqTargetById(deal.targetRef);
  var name = deal.targetName || (t ? t.name : deal.targetRef);
  var pay = acqCompanyPayC(totalC, '收购尾款第 ' + inst.n + ' 期：' + name, deal.id);
  if (!pay.ok) {
    if (day > inst.dueDay && inst.status !== '已付') {
      inst.status = '逾期';
      if (!inst.creditRecorded) {
        inst.creditRecorded = true;
        acqCreditRecord('收购尾款逾期', deal, totalC / 100, '不良', '「' + name + '」尾款第 ' + inst.n + ' 期到期未付');
        acqFeed('「' + name + '」的尾款第 ' + inst.n + ' 期到期了，公司账户余额不足没付出去，卖方已经来催，逾期罚息按天在走。');
      }
      if (day - inst.dueDay > ACQ_PARAMS.overdueSueDays && !inst.sueRecorded) {
        inst.sueRecorded = true;
        acqCreditRecord('收购尾款逾期被起诉', deal, totalC / 100, '严重', '「' + name + '」尾款第 ' + inst.n + ' 期逾期超过 ' + ACQ_PARAMS.overdueSueDays + ' 天，卖方起诉追讨');
        acqFeed('「' + name + '」的卖方把尾款欠款告到了法院，之后的罚息翻倍，尽快把钱补上。');
      }
    }
    return { ok: false, reason: pay.reason, penaltyC: penaltyC, totalC: totalC };
  }
  inst.status = '已付'; inst.paidDay = day; inst.penaltyC = penaltyC;
  acqDealLedger(deal, 'installment', inst.amtC, '尾款第 ' + inst.n + ' 期' + (auto ? '（到期自动扣款）' : ''), day);
  if (penaltyC > 0) acqDealLedger(deal, 'penalty', penaltyC, '尾款第 ' + inst.n + ' 期逾期罚息', day);
  if (auto) acqFeed('「' + name + '」尾款第 ' + inst.n + ' 期 ' + acqMoneyC(totalC) + ' 已到期自动付清' + (penaltyC > 0 ? '（含逾期罚息 ' + acqMoneyC(penaltyC) + '）' : '') + '。');
  acqEmit('installment', { dealId: deal.id, n: inst.n, amtC: inst.amtC, penaltyC: penaltyC });
  return { ok: true, dealId: deal.id, n: inst.n, amtC: inst.amtC, penaltyC: penaltyC, totalC: totalC };
}
function acqPayInstallment(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  var inst = null;
  acqSchedule(deal).forEach(function (s) { if (!inst && (s.status === '待付' || s.status === '逾期')) inst = s; });
  if (!inst) return { ok: false, reason: deal.terms && deal.terms.payPlan === 'installment' ? '尾款已经全部付清了' : '这笔交易没有分期尾款' };
  return acqPayInst(deal, inst, acqDay(), false);
}

/* ================= 对赌结算（§6.3，v2.25 做实） ================= */
function acqEarnoutActualC(deal) {
  var eo = deal.terms && deal.terms.earnout;
  if (!eo || !eo.storeIds || !eo.storeIds.length) return (eo && eo.actualRevC) || 0;
  var list = [];
  try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var totalYuan = 0, seen = 0;
  eo.storeIds.forEach(function (sid) {
    var s = null;
    list.forEach(function (x) { if (String(x.id) === String(sid)) s = x; });
    if (s) { seen++; totalYuan += Math.max(0, (s.revTotal || 0) - ((eo.revSnapshot || {})[sid] || 0)); }
  });
  /* 店被关掉/移出后读不到累计营收：保留上次记下的实际数，不清零 */
  if (seen === 0) return eo.actualRevC || 0;
  return Math.round(totalYuan * 100);
}
function acqEarnoutPreview(deal) {
  var eo = deal.terms && deal.terms.earnout;
  if (!eo) return null;
  var actualC = eo.status === '观察中' ? acqEarnoutActualC(deal) : (eo.actualRevC || 0);
  return {
    status: eo.status, days: eo.days, settleDay: eo.settleDay,
    baselineRevC: eo.baselineRevC, actualRevC: actualC,
    ratio: eo.baselineRevC > 0 ? Math.round(actualC / eo.baselineRevC * 1000) / 1000 : 0,
    deductC: eo.deductC || 0, bonusC: eo.bonusC || 0, bonusPendingC: eo.bonusPendingC || 0, note: eo.note || '',
  };
}
function acqSettleEarnout(deal, day, auto) {
  var eo = deal.terms && deal.terms.earnout;
  if (!eo) return { ok: false, reason: '这笔交易没有对赌条款' };
  if (eo.status !== '观察中') return { ok: false, reason: '对赌' + (eo.status === '已结算' ? '已经结算过了' : eo.status === '已作废' ? '已经作废' : '还没开始观察') };
  if (day < eo.settleDay) return { ok: false, reason: '观察期还没满，' + acqFmtDate(eo.settleDay) + ' 才结算', preview: acqEarnoutPreview(deal) };
  var actualC = acqEarnoutActualC(deal);
  eo.actualRevC = actualC;
  var ratio = eo.baselineRevC > 0 ? actualC / eo.baselineRevC : 1;
  var name = deal.targetName || deal.targetRef;
  eo.status = '已结算'; eo.settledDay = day;
  if (ratio < 1) {
    var deductC = Math.min(acqUnpaidTailC(deal), acqRoundYuanC((deal.terms.tailC || 0) * (1 - ratio)));
    var leftC = deductC, sched = acqSchedule(deal);
    for (var i = sched.length - 1; i >= 0 && leftC > 0; i--) {
      var inst = sched[i];
      if (inst.status !== '待付' && inst.status !== '逾期') continue;
      var cut = Math.min(inst.amtC, leftC);
      inst.amtC -= cut; leftC -= cut;
      if (inst.amtC <= 0) { inst.amtC = 0; inst.status = '已扣减'; }
    }
    eo.deductC = deductC;
    if (deductC > 0) acqDealLedger(deal, 'earnoutDeduct', deductC, '对赌未达标扣减尾款（达成率 ' + Math.round(ratio * 100) + '%）', day);
    eo.note = '观察期营收 ' + acqMoneyC(actualC) + '，没到承诺的 ' + acqMoneyC(eo.baselineRevC) + '，按约扣减尾款 ' + acqMoneyC(deductC);
    acqFeed('「' + name + '」对赌结算：观察期营收没到承诺数，尾款按约扣减 ' + acqMoneyC(deductC) + '。');
  } else if (ratio >= ACQ_PARAMS.earnoutBonusTrigger) {
    var bonusC = Math.min(acqRoundYuanC(deal.priceC * ACQ_PARAMS.earnoutBonusCapRate), acqRoundYuanC((actualC - eo.baselineRevC) * ACQ_PARAMS.earnoutBonusRate));
    eo.bonusC = bonusC;
    var pay = bonusC > 0 ? acqCompanyPayC(bonusC, '收购对赌超额奖励：' + name, deal.id) : { ok: true };
    if (pay.ok && bonusC > 0) { acqDealLedger(deal, 'earnoutBonus', bonusC, '对赌超额奖励（达成率 ' + Math.round(ratio * 100) + '%）', day); eo.bonusPendingC = 0; }
    else eo.bonusPendingC = bonusC;
    eo.note = '观察期营收 ' + acqMoneyC(actualC) + '，超过承诺的 ' + acqMoneyC(eo.baselineRevC) + '，尾款照付，另付超额奖励 ' + acqMoneyC(bonusC) + (eo.bonusPendingC ? '（账户余额不足，待补付）' : '');
    acqFeed('「' + name + '」对赌结算：观察期营收超了承诺数，尾款照付，另付卖方超额奖励 ' + acqMoneyC(bonusC) + '。');
  } else {
    eo.note = '观察期营收 ' + acqMoneyC(actualC) + '，达到承诺的 ' + acqMoneyC(eo.baselineRevC) + '，尾款照付';
    acqFeed('「' + name + '」对赌结算：观察期营收达到承诺数，尾款照付。');
  }
  acqEmit('earnout', { dealId: deal.id, ratio: ratio, deductC: eo.deductC || 0, bonusC: eo.bonusC || 0 });
  return { ok: true, dealId: deal.id, ratio: Math.round(ratio * 1000) / 1000, actualRevC: actualC, baselineRevC: eo.baselineRevC, deductC: eo.deductC || 0, bonusC: eo.bonusC || 0, bonusPendingC: eo.bonusPendingC || 0, note: eo.note };
}
function acqSettleEarnoutMut(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  return acqSettleEarnout(deal, acqDay(), false);
}
/* 交割时应付：一次付清付余款；分期付首付补足（定金已计入首付） */
function acqClosingDueC(deal) {
  if (deal.terms && deal.terms.payPlan === 'installment') return Math.max(0, (deal.terms.downC || 0) - (deal.depositC || 0));
  return deal.priceC - (deal.depositC || 0);
}
function acqClosingLedgerNote(deal) {
  if (deal.terms && deal.terms.payPlan === 'installment')
    return '首付补足（首付 ' + acqMoneyC(deal.terms.downC) + '，定金已计入；余款 ' + acqMoneyC(deal.terms.tailC) + ' 分 ' + deal.terms.periods + ' 期）';
  return '交割款（对价余款）';
}
/* 交割后启动账期与对赌观察：尾款到期日从交割日起每 90 天一期；
 * 对赌按并店方式定观察期并快照被收购店累计营收。 */
function acqAfterClosing(deal, t, mode, storeIds) {
  var day = acqDay();
  deal.targetName = t.name;
  acqSchedule(deal).forEach(function (inst) {
    inst.dueDay = day + ACQ_PARAMS.instIntervalDays * inst.n;
    if (inst.status === '待交割') inst.status = '待付';
  });
  var eo = deal.terms && deal.terms.earnout;
  if (eo && eo.status === '待交割') {
    if (mode === 'close' || !storeIds || !storeIds.length) {
      eo.status = '已作废'; eo.note = '买下后关店处置，对赌作废，尾款照付';
    } else {
      eo.days = mode === 'keep' ? ACQ_PARAMS.earnoutDaysKeep : ACQ_PARAMS.earnoutDaysRebrand;
      eo.baselineRevC = acqRoundYuanC((t.reportedRevC || 0) * eo.days / 365 * ACQ_PARAMS.earnoutPromiseRate);
      eo.settleDay = day + eo.days;
      eo.storeIds = storeIds.slice();
      eo.revSnapshot = {};
      var list = [];
      try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
      storeIds.forEach(function (sid) {
        var s = null;
        list.forEach(function (x) { if (String(x.id) === String(sid)) s = x; });
        eo.revSnapshot[sid] = s ? (s.revTotal || 0) : 0;
      });
      eo.status = '观察中';
      eo.note = '承诺观察期营收不低于 ' + acqMoneyC(eo.baselineRevC) + '，' + acqFmtDate(eo.settleDay) + ' 结算';
    }
  }
}

/* ================= 交割并店（§8.2 换牌 / §8.3 关店） ================= */
function acqBuildHandover(deal, t, storeIds, recentPLC) {
  var h = {};
  var pos = t.reason === 'loss-exit' ? '商圈里的老店面，客流靠老顾客撑着' : t.reason === 'lease-expiry' ? '经营稳定的社区店，位置和口碑都不差' : '老板用心经营多年的店，出品有固定拥趸';
  h.brandId = t.id; h.name = String(t.name || '').replace(/（\d+ 家店）$/, ''); h.kind = t.stores[0] ? t.stores[0].kind : ''; /* 标的名带「（N 家店）」是市场展示后缀，招牌本身不带 */
  h.positioning = pos;
  h.priceIdx = Math.round((0.9 + (t.repEst - 55) / 200) * 100) / 100;
  h.quality = t.repEst;
  h.segAffinity = { office: t.segAffinity.office, student: t.segAffinity.student, family: t.segAffinity.family, tourist: t.segAffinity.tourist };
  h.storeIds = storeIds.slice(); h.storeCount = t.storeCount;
  h.recentPL = typeof recentPLC === 'number' ? (recentPLC > 0 ? 1 : recentPLC < 0 ? -1 : 0) : 0;
  h.keyPeople = t.stores.map(function (s, i) { return h.name + '·' + s.zone + '店店长'; });
  h.menuKeep = [];
  h.reviewNote = deal.ddFindings && deal.ddFindings.length ? ('尽调查出：' + deal.ddFindings.map(function (f) { return f.label; }).join('；')) : '尽调未查出问题';
  h.earnoutRef = (deal.terms && deal.terms.earnout) ? deal.id : null;
  return h;
}
function acqBrandMixFor(zone) {
  /* 我方同商圈口碑构成：customers 在场读真实品牌口碑构成近似（segMix 需门店对象，
   * 这里用同商圈我方门店的 mix 平均）；缺席时用商圈基准表。 */
  try {
    if (typeof GAME !== 'undefined' && GAME.sel && GAME.sel.storeList) {
      var list = GAME.sel.storeList().filter(function (s) { return s && s.zone === zone; });
      if (list.length && GAME.sel.segMix) {
        var acc = { office: 0, student: 0, family: 0, tourist: 0 };
        list.forEach(function (s) { var m = GAME.sel.segMix(s); ACQ_SEGS.forEach(function (sg) { acc[sg] += m[sg] || 0; }); });
        ACQ_SEGS.forEach(function (sg) { acc[sg] /= list.length; });
        return acc;
      }
    }
  } catch (e) {}
  return acqZoneMix(zone);
}
function acqCloseRebrand(deal, t) {
  var st = acqState();
  var day = acqDay();
  var restC = acqClosingDueC(deal);
  var pay = acqCompanyPayC(restC, '收购交割款：' + t.name, deal.id);
  if (!pay.ok) return pay;
  acqDealLedger(deal, 'closing', restC, acqClosingLedgerNote(deal));
  var rebrandPerStoreC = Math.round(ACQ_PARAMS.renovYuanPerStore * ACQ_PARAMS.rebrandCostRate) * 100;
  var rebrandTotalC = rebrandPerStoreC * t.storeCount;
  var rp = acqCompanyPayC(rebrandTotalC, '翻牌装修：' + t.name, deal.id);
  if (rp.ok) acqDealLedger(deal, 'rebrandCost', rebrandTotalC, '招牌与装修翻新（' + t.storeCount + ' 家）');
  var newIds = [], repInitByStore = {};
  var maxId = 0;
  try { (GAME.sel.storeList() || []).forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; }); } catch (e) {}
  var custSt = null;
  try { if (typeof custState === 'function') custSt = custState(); } catch (e) { custSt = null; }
  t.stores.forEach(function (s, i) {
    maxId++;
    var name = '行无疆·' + s.zone + '店';
    try { if (GAME.sel.storeById && (GAME.sel.storeList() || []).some(function (x) { return x.name === name; })) name = '行无疆·' + s.zone + (i + 1) + '店'; } catch (e) {}
    var store = {
      id: maxId, name: name, city: s.city, zone: s.zone, kind: s.kind,
      revenue: Math.round(s.revYrC / 12 / 100), profit: Math.round(s.ebitdaYrC / 12 / 100),
      rating: Math.round((3.2 + t.repEst / 60) * 10) / 10, staff: s.staff, status: '营业中',
      mgr: '', area: s.area, seats: s.seats, open: acqFmtDate(day), lease: '已过户', health: 78, cert: '过户中',
      acquiredFrom: t.name, acqDealId: deal.id,
    };
    var added = null;
    try { if (GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) {}
    if (!added) { try { GAME.state.stores.list.push(store); GAME.state.stores.total++; if (s.city === '广州') GAME.state.stores.gz++; else if (GAME.state.stores.byCity) GAME.state.stores.byCity[s.city] = (GAME.state.stores.byCity[s.city] || 0) + 1; } catch (e) {} } /* v2.4 兜底路径也同步按城分店数 */
    newIds.push(store.id);
    /* rep/mix 初值映射（§8.2）：rep = 原店推估口碑 × 客层因子（钳制 0.70–0.92，
     * 亲和越接近掉得越少）；mix = 原构成向我方同商圈构成靠拢 50%。
     * 这是初值落点，之后一切变化只走 customers 的 addImpulse 与日推进。 */
    var brandMix = acqBrandMixFor(s.zone);
    var repInit = {}, mixInit = {}, sum = 0;
    ACQ_SEGS.forEach(function (sg) {
      var diff = Math.abs((t.segAffinity[sg] || 0) - (brandMix[sg] || 0));
      var factor = acqClamp(ACQ_PARAMS.rebrandClampHi - diff * 0.8, ACQ_PARAMS.rebrandClampLo, ACQ_PARAMS.rebrandClampHi);
      repInit[sg] = Math.round(t.repEst * factor);
      mixInit[sg] = (t.segAffinity[sg] || 0) + ((brandMix[sg] || 0) - (t.segAffinity[sg] || 0)) * ACQ_PARAMS.rebrandMixPull;
      sum += mixInit[sg];
    });
    if (sum > 0) ACQ_SEGS.forEach(function (sg) { mixInit[sg] = Math.round(mixInit[sg] / sum * 1000) / 1000; });
    repInitByStore[store.id] = { rep: repInit, mix: mixInit, baseRep: t.repEst };
    if (custSt) { custSt.mix[store.id] = mixInit; custSt.rep[store.id] = repInit; }
  });
  deal.storeIds = newIds.slice();
  var handover = acqBuildHandover(deal, t, newIds, t.trueEbitdaC);
  var holding = {
    dealId: deal.id, storeIds: newIds.slice(), mode: 'rebrand',
    integStartDay: day, integEndDay: day + 60, synergy: 0,
    brandHandover: handover, repInit: repInitByStore,
  };
  st.holdings.push(holding);
  acqAfterClosing(deal, t, 'rebrand', newIds);
  acqFinishClosing(st, deal, t, '换牌并店');
  return { ok: true, dealId: deal.id, mode: 'rebrand', storeIds: newIds, holding: holding };
}
/* 留牌交割（v2.24）：原招牌保留、口碑与客群构成零迁移损耗（§8.1），
 * 不付翻牌装修钱，整合期 90 天（§8.4）。顺序刻意为：先让 brands 接纳
 * （牌子满员等拒绝发生在动钱之前），再付交割款（付不出则撤下刚接纳的
 * 牌子，一分不动、牌子不留），最后建店并把真实 storeIds 回写牌子与
 * holding.brandHandover。接纳时 storeIds 暂空、storeCount 用标的真实
 * 店数定级，建店后补齐。 */
function acqCloseKeep(deal, t) {
  var st = acqState();
  var day = acqDay();
  if (!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.brands && GAME.mut.brands.acceptHandover)) {
    return { ok: false, reason: '多品牌那边还没准备好接这个牌子，先换牌或关店处置。' };
  }
  var handover0 = acqBuildHandover(deal, t, [], t.trueEbitdaC);
  /* 同名牌子合并接纳时先留快照：交割款付不出要把合并痕迹原样退回，
   * 不能把人家原有的牌子删掉（v2.25 同名去重） */
  var sameSnap = null;
  try {
    var bl0 = (GAME.state.brands && GAME.state.brands.list) || [];
    bl0.forEach(function (b) {
      if (b && b.id !== 'main' && String(b.name || '').trim() === String(handover0.name || '').trim())
        sameSnap = { brand: b, stage: b.stage, bornDay: b.bornDay, storeIds: (b.storeIds || []).slice(),
          hStoreCount: b.handover ? b.handover.storeCount : null,
          hKeyPeople: b.handover && Array.isArray(b.handover.keyPeople) ? b.handover.keyPeople.slice() : null,
          hReviewNote: b.handover ? b.handover.reviewNote : null,
          hStoreIds: b.handover && Array.isArray(b.handover.storeIds) ? b.handover.storeIds.slice() : null };
    });
  } catch (e) {}
  var acc = null;
  try { acc = GAME.mut.brands.acceptHandover(handover0); } catch (e) { acc = null; }
  if (!acc || !acc.ok) return { ok: false, reason: (acc && acc.reason) || '这个牌子现在接不进来。' };
  var brand = acc.brand;
  var restC = acqClosingDueC(deal);
  var pay = acqCompanyPayC(restC, '收购交割款：' + t.name, deal.id);
  if (!pay.ok) {
    try {
      if (acc.merged && sameSnap && sameSnap.brand === brand) {
        brand.stage = sameSnap.stage; brand.bornDay = sameSnap.bornDay; brand.storeIds = sameSnap.storeIds;
        if (brand.handover) {
          brand.handover.storeCount = sameSnap.hStoreCount;
          if (sameSnap.hKeyPeople) brand.handover.keyPeople = sameSnap.hKeyPeople;
          brand.handover.reviewNote = sameSnap.hReviewNote;
          if (sameSnap.hStoreIds) brand.handover.storeIds = sameSnap.hStoreIds;
        }
      } else {
        var bl = GAME.state.brands && GAME.state.brands.list;
        if (Array.isArray(bl)) for (var bi = bl.length - 1; bi >= 0; bi--) if (bl[bi] && bl[bi].id === brand.id) bl.splice(bi, 1);
      }
    } catch (e) {}
    return pay;
  }
  acqDealLedger(deal, 'closing', restC, acqClosingLedgerNote(deal));
  var newIds = [], repInitByStore = {};
  var maxId = 0;
  try { (GAME.sel.storeList() || []).forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; }); } catch (e) {}
  var custSt = null;
  try { if (typeof custState === 'function') custSt = custState(); } catch (e) { custSt = null; }
  t.stores.forEach(function (s, i) {
    maxId++;
    var name = brand.name + '·' + s.zone + '店';
    try { if (GAME.sel.storeById && (GAME.sel.storeList() || []).some(function (x) { return x.name === name; })) name = brand.name + '·' + s.zone + (i + 1) + '店'; } catch (e) {}
    var store = {
      id: maxId, name: name, city: s.city, zone: s.zone, kind: s.kind,
      revenue: Math.round(s.revYrC / 12 / 100), profit: Math.round(s.ebitdaYrC / 12 / 100),
      rating: Math.round((3.2 + t.repEst / 60) * 10) / 10, staff: s.staff, status: '营业中',
      mgr: '', area: s.area, seats: s.seats, open: acqFmtDate(day), lease: '已过户', health: 78, cert: '过户中',
      acquiredFrom: t.name, acqDealId: deal.id, brandId: brand.id,
    };
    var added = null;
    try { if (GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) {}
    if (!added) { try { GAME.state.stores.list.push(store); GAME.state.stores.total++; if (s.city === '广州') GAME.state.stores.gz++; else if (GAME.state.stores.byCity) GAME.state.stores.byCity[s.city] = (GAME.state.stores.byCity[s.city] || 0) + 1; } catch (e) {} }
    newIds.push(store.id);
    /* 留牌零损耗：rep 取原推估口碑原值、mix 取原客群构成原值，只作初值落点 */
    var repInit = {}, mixInit = {};
    ACQ_SEGS.forEach(function (sg) { repInit[sg] = t.repEst; mixInit[sg] = t.segAffinity[sg] || 0; });
    repInitByStore[store.id] = { rep: repInit, mix: mixInit, baseRep: t.repEst };
    if (custSt) { custSt.mix[store.id] = mixInit; custSt.rep[store.id] = repInit; }
  });
  deal.storeIds = newIds.slice();
  var handover = acqBuildHandover(deal, t, newIds, t.trueEbitdaC);
  /* 合并进已有同名牌子时名下门店取并集，不覆盖原有店（v2.25） */
  var unionIds = (brand.storeIds || []).slice();
  newIds.forEach(function (sid) { if (!unionIds.some(function (x) { return String(x) === String(sid); })) unionIds.push(sid); });
  brand.storeIds = unionIds;
  if (brand.handover) brand.handover.storeIds = unionIds.slice();
  var holding = {
    dealId: deal.id, storeIds: newIds.slice(), mode: 'keep',
    integStartDay: day, integEndDay: day + 90, synergy: 0,
    brandHandover: handover, repInit: repInitByStore, brandId: brand.id,
  };
  st.holdings.push(holding);
  acqAfterClosing(deal, t, 'keep', newIds);
  acqFinishClosing(st, deal, t, '留牌经营');
  return { ok: true, dealId: deal.id, mode: 'keep', storeIds: newIds, holding: holding, brand: brand, merged: !!acc.merged };
}
function acqCloseClose(deal, t, opts) {
  opts = opts || {};
  var st = acqState();
  var day = acqDay();
  var restC = acqClosingDueC(deal);
  var pay = acqCompanyPayC(restC, '收购交割款：' + t.name, deal.id);
  if (!pay.ok) return pay;
  acqDealLedger(deal, 'closing', restC, acqClosingLedgerNote(deal));
  var rng = acqRng(acqHash('acqclose|' + deal.id));
  /* 设备回收：折旧净值（PER_STORE 锚，店龄年折）× 回收率 0.3–0.5，逐店走公司账户入账 */
  var recoveryC = 0;
  t.stores.forEach(function (s) {
    var years = Math.max(0, Math.floor((s.ageDays || 0) / 365));
    var bookRate = Math.max(ACQ_PARAMS.equipBookFloor, 1 - years * ACQ_PARAMS.equipBookYearDep);
    var rate = ACQ_PARAMS.recoveryLo + rng() * (ACQ_PARAMS.recoveryHi - ACQ_PARAMS.recoveryLo);
    recoveryC += acqRoundYuanC(ACQ_PARAMS.equipBookYuanPerStore * bookRate * rate * 100);
  });
  if (recoveryC > 0) { var er = acqCompanyEarnC(recoveryC, '关店设备回收：' + t.name, deal.id); if (er.ok) acqDealLedger(deal, 'recovery', -recoveryC, '设备与装修残值回收'); }
  /* 遣散：默认协商解除 N+1（opts.placement='transfer' 转岗则不付）；逐店按年限×月工资 */
  var severC = 0;
  if (opts.placement !== 'transfer') {
    t.stores.forEach(function (s) { severC += acqRoundYuanC((s.staff || 0) * ACQ_PARAMS.severWageYuan * ((s.staffYears || 1) + 1) * 100); });
  }
  if (severC > 0) { var sv = acqCompanyPayC(severC, '关店遣散补偿（协商解除 N+1）：' + t.name, deal.id); if (sv.ok) acqDealLedger(deal, 'severance', severC, '遣散补偿 N+1'); else deal.closeNote = '遣散补偿未付清：' + sv.reason; }
  /* 租约违约金：月租 × 2–3 个月，逐店合计 */
  var penaltyMonths = ACQ_PARAMS.leasePenaltyMonths[0] + Math.floor(rng() * (ACQ_PARAMS.leasePenaltyMonths[1] - ACQ_PARAMS.leasePenaltyMonths[0] + 1));
  var penaltyC = 0;
  t.stores.forEach(function (s) { penaltyC += (s.rentC || 0) * penaltyMonths; });
  penaltyC = acqRoundYuanC(penaltyC);
  if (penaltyC > 0) { var pn = acqCompanyPayC(penaltyC, '关店租约违约金：' + t.name, deal.id); if (pn.ok) acqDealLedger(deal, 'leasePenalty', penaltyC, '提前解约违约金（' + penaltyMonths + ' 个月租金）'); }
  deal.storeIds = [];
  var holding2 = {
    dealId: deal.id, storeIds: [], mode: 'close',
    integStartDay: day, integEndDay: day, synergy: 1,
    brandHandover: acqBuildHandover(deal, t, [], t.trueEbitdaC),
    closeDetail: { recoveryC: recoveryC, severanceC: severC, leasePenaltyC: penaltyC },
  };
  st.holdings.push(holding2);
  acqAfterClosing(deal, t, 'close', []);
  acqFinishClosing(st, deal, t, '关店处置');
  return { ok: true, dealId: deal.id, mode: 'close', recoveryC: recoveryC, severanceC: severC, leasePenaltyC: penaltyC };
}
function acqFinishClosing(st, deal, t, outcome) {
  deal.stage = '已交割'; deal.closedDay = acqDay(); deal.outcome = outcome;
  st.market = st.market.filter(function (x) { return x.id !== t.id; });
  delete st.watch[t.id];
  acqWriteCompTx(deal, t);
  acqEmit('closed', { dealId: deal.id, outcome: outcome });
}
function acqChooseIntegMode(dealId, mode, opts) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  if (deal.stage !== '已签约' && deal.stage !== '待并店') return { ok: false, reason: '签约交割后才能定并店方式' };
  var t = acqTargetById(deal.targetRef);
  if (!t) return { ok: false, reason: '标的已经不在市场上了' };
  if (mode === 'keep') return acqCloseKeep(deal, t); // v2.24：留牌进多品牌矩阵（acceptHandover）
  if (mode === 'close') return acqCloseClose(deal, t, opts || {});
  return acqCloseRebrand(deal, t);
}

/* ================= 成交回写 compTx（§9，只追加） ================= */
function acqWriteCompTx(deal, t) {
  var vst = null;
  try { if (typeof vstate === 'function') vst = vstate(); } catch (e) {}
  if (!vst) {
    try {
      if (typeof GAME !== 'undefined' && GAME.state) {
        if (!GAME.state.valuation) GAME.state.valuation = { finHistory: [], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
        vst = GAME.state.valuation;
      }
    } catch (e) {}
  }
  if (!vst) return null;
  if (!Array.isArray(vst.compTx)) vst.compTx = [];
  var marketState = '震荡';
  try { if (GAME.sel && GAME.sel.capRegime) marketState = GAME.sel.capRegime().state || marketState; } catch (e) {}
  var rec = {
    day: acqDay(),
    ym: (function () { try { var d = gameDate(acqDay()); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0'); } catch (e) { return ''; } })(),
    target: t.name, targetDesc: t.name + '（' + t.storeCount + ' 家店 · ' + t.city + t.zone + '）',
    parties: '行无疆 ← ' + t.name, type: 'control', typeLabel: '控制权',
    priceC: deal.priceC, revC: t.trueRevC, ebitdaC: t.trueEbitdaC,
    evEbitdaBp: t.trueEbitdaC > 0 ? Math.round(deal.priceC / t.trueEbitdaC * 10000) : null,
    evRevBp: t.trueRevC > 0 ? Math.round(deal.priceC / t.trueRevC * 10000) : null,
    marketState: marketState, sourceEventId: 'ACQ-EV-' + deal.id, dealId: deal.id,
  };
  vst.compTx.push(rec);
  deal.compTxRef = rec.sourceEventId;
  return rec;
}

/* ================= §11 对账口 ================= */
/* 已交割交易：定金 + 交割款 − 退款 = 对价，逐分成立；未交割返回当前进度。 */
function acqReconcile(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return { ok: false, reason: '没有这笔交易' };
  var dep = 0, close = 0, refund = 0, inst = 0, deduct = 0, bonus = 0, penalty = 0;
  (deal.ledger || []).forEach(function (e) {
    if (e.kind === 'deposit') dep += e.amtC;
    if (e.kind === 'closing') close += e.amtC;
    if (e.kind === 'installment') inst += e.amtC;
    if (e.kind === 'earnoutDeduct') deduct += e.amtC;
    if (e.kind === 'earnoutBonus') bonus += e.amtC;
    if (e.kind === 'penalty') penalty += e.amtC;
    if (e.kind === 'refund') refund += e.amtC;
  });
  refund += deal.refundC || 0;
  var paidC = dep + close + inst - refund;
  var owingC = acqUnpaidTailC(deal);
  var closed = deal.stage === '已交割';
  return {
    ok: closed ? (owingC === 0 && paidC + deduct === deal.priceC) : true,
    dealId: deal.id, stage: deal.stage, priceC: deal.priceC,
    depositC: dep, closingC: close, installmentC: inst, refundC: refund, paidC: paidC,
    deductC: deduct, bonusC: bonus, penaltyC: penalty, owingC: owingC,
    diffC: paidC + deduct - deal.priceC, closed: closed,
    formula: '定金+交割款+尾款+对赌扣减−退款=对价（奖励与罚息另计）',
  };
}
function acqExposure() {
  var st = acqState(), total = 0;
  st.deals.forEach(function (d) {
    if (d.stage === '已签约' || d.stage === '待并店') total += d.priceC || 0;
    else if (d.stage === '已接受') total += d.priceC || 0;
    else if (d.stage === '已交割') {
      total += acqUnpaidTailC(d);
      var eo = d.terms && d.terms.earnout;
      if (eo && eo.bonusPendingC) total += eo.bonusPendingC;
    }
  });
  return total;
}
/* 交易全貌（界面与核对用）：谈判轮次、对方要价、竞价、尾款账期、对赌进度 */
function acqDealView(dealId) {
  var deal = acqDealById(dealId);
  if (!deal) return null;
  var t = acqTargetById(deal.targetRef);
  return {
    dealId: deal.id, stage: deal.stage, targetName: deal.targetName || (t ? t.name : deal.targetRef),
    round: deal.round || 0, maxRounds: ACQ_PARAMS.negoMaxRounds,
    myOfferC: deal.myOfferC || 0, theirAskC: deal.theirAskC || 0, agreedC: deal.agreedC || 0,
    priceC: deal.priceC || 0, depositC: deal.depositC || 0,
    replyDeadlineDay: deal.replyDeadlineDay || 0, rivalBid: deal.rivalBid || null,
    negoLog: (deal.negoLog || []).slice(),
    payPlan: (deal.terms && deal.terms.payPlan) || 'full',
    downC: (deal.terms && deal.terms.downC) || 0, tailC: (deal.terms && deal.terms.tailC) || 0,
    schedule: acqSchedule(deal).map(function (x) {
      return { n: x.n, amtC: x.amtC, dueDay: x.dueDay, paidDay: x.paidDay, status: x.status, penaltyC: x.penaltyC || 0 };
    }),
    owingC: acqUnpaidTailC(deal),
    earnout: acqEarnoutPreview(deal),
    outcome: deal.outcome || '',
  };
}
function acqIntegProgress(holdingId) {
  var st = acqState();
  for (var i = 0; i < st.holdings.length; i++) {
    var h = st.holdings[i];
    if (h.dealId === holdingId || i === holdingId) {
      var span = Math.max(1, (h.integEndDay || 0) - (h.integStartDay || 0));
      var p = h.mode === 'close' ? 1 : acqClamp((acqDay() - h.integStartDay) / span, 0, 1);
      return { dealId: h.dealId, mode: h.mode, progress: Math.round(p * 100) / 100, synergy: Math.round(p * 100) / 100, storeIds: h.storeIds };
    }
  }
  return null;
}

/* ================= 日推进（订阅 time，_day 幂等，§11） ================= */
function acqDayTick(day) {
  var st = acqState();
  if (typeof day !== 'number') day = acqDay();
  if (st._day >= day) return st;
  for (var d = st._day + 1; d <= day; d++) acqDayStep(st, d);
  st._day = day;
  return st;
}
function acqDayStep(st, day) {
  /* 在架过期：关注的顺延一期，其余下架 */
  var rng = acqRng(acqHash('acqexpire|' + day));
  st.market = st.market.filter(function (t) {
    if (day <= t.expireDay) return true;
    if (st.watch[t.id]) { t.expireDay = day + ACQ_PARAMS.shelfMin + Math.floor(rng() * (ACQ_PARAMS.shelfMax - ACQ_PARAMS.shelfMin + 1)); t.extended = true; return true; }
    return false;
  });
  /* 14 天刷新一批 */
  if (day - (st.lastBatchDay || st.openDay) >= ACQ_PARAMS.refreshDays) acqGenBatch(st, day, false);
  /* 尽调到期出结论 */
  st.deals.forEach(function (deal) {
    if (deal.stage === '尽调中' && deal.ddDoneDay && day >= deal.ddDoneDay) acqFinishDD(deal);
    if (deal.stage === '已签约' && deal.closeDueDay && day >= deal.closeDueDay) { deal.stage = '待并店'; acqEmit('readyClose', { dealId: deal.id }); }
    /* 还价答复超时：谈崩，冷处理或被竞价对手截胡（§6.1） */
    if (deal.stage === '报价待确认' && deal.sellerReply === 'counter' && deal.replyDeadlineDay && day > deal.replyDeadlineDay) {
      acqBreakDeal(st, deal, acqTargetById(deal.targetRef), '对方还价后迟迟没答复，谈判凉了', day);
    }
  });
  /* 已交割交易的账期：对赌先结算（扣减赶在同日尾款到期前），
   * 再逐期到期自动扣款；对赌奖励欠付的每天重试补付 */
  st.deals.forEach(function (deal) {
    if (deal.stage !== '已交割') return;
    var eo = deal.terms && deal.terms.earnout;
    if (eo && eo.status === '观察中') {
      eo.actualRevC = acqEarnoutActualC(deal);
      if (day >= eo.settleDay) acqSettleEarnout(deal, day, true);
    }
    if (eo && eo.bonusPendingC > 0) {
      var bp = acqCompanyPayC(eo.bonusPendingC, '收购对赌超额奖励：' + (deal.targetName || deal.targetRef), deal.id);
      if (bp.ok) { acqDealLedger(deal, 'earnoutBonus', eo.bonusPendingC, '对赌超额奖励（补付）', day); eo.bonusPendingC = 0; }
    }
    acqSchedule(deal).forEach(function (inst) {
      if ((inst.status === '待付' || inst.status === '逾期') && inst.dueDay && day >= inst.dueDay) acqPayInst(deal, inst, day, true);
    });
  });
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function acqInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.acqMarketList) {
      GAME.sel.acqMarketList = acqMarketList;
      GAME.sel.acqRefRange = acqRefRange;
      GAME.sel.acqDealStage = function (dealId) { var d = acqDealById(dealId); return d ? d.stage : null; };
      GAME.sel.acqExposure = acqExposure;
      GAME.sel.acqIntegProgress = acqIntegProgress;
      GAME.sel.acqInboundThreat = function () { return acqState().inbound.some(function (x) { return x.state === '待回应'; }); };
      GAME.sel.acqReconcile = acqReconcile;
      GAME.sel.acqDealView = acqDealView;
      GAME.sel.acqState = function () { return acqState(); };
    }
    if (GAME.mut && !GAME.mut.acquire) {
      GAME.mut.acquire = {
        listRefresh: function () { return acqListRefresh(); },
        watch: function (targetId, on) { var st = acqState(); if (on === false) delete st.watch[targetId]; else st.watch[targetId] = acqDay(); acqEmit('watch', { targetId: targetId }); return st.watch; },
        startDD: function (targetId) { return acqStartDD(targetId); },
        finishDD: function (dealId) { var d = acqDealById(dealId); if (!d || d.stage !== '尽调中') return { ok: false, reason: '没有进行中的尽职调查' }; acqFinishDD(d); return { ok: true, dealId: d.id, findings: d.ddFindings }; },
        makeOffer: function (targetId, offerC, opts) { return acqMakeOffer(targetId, offerC, opts); },
        counterOffer: function (dealId, offerC) { return acqCounterOffer(dealId, offerC); },
        acceptDeal: function (dealId) { return acqAcceptDeal(dealId); },
        walkAway: function (dealId) { return acqWalkAway(dealId); },
        signDeal: function (dealId, opts) { return acqSignDeal(dealId, opts); },
        payInstallment: function (dealId) { return acqPayInstallment(dealId); },
        settleEarnout: function (dealId) { return acqSettleEarnoutMut(dealId); },
        chooseIntegMode: function (dealId, mode, opts) { return acqChooseIntegMode(dealId, mode, opts); },
        closeStoreDeal: function (dealId, opts) { return acqChooseIntegMode(dealId, 'close', opts); },
        respondInbound: function () { return acqReserved('对手上门收购我方门店'); },
      };
    }
    return true;
  } catch (e) { return false; }
}
acqInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { acqDayTick(p && typeof p.day === 'number' ? p.day : acqDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：战略数据中心「并购与转让市场」 =================
 * 文案只写谁在卖店、为什么卖、查出了什么、谈到哪一步、还剩多少尾款；
 * 标的数字同屏带「转让方自报」/「基于公开信息估算」与置信等级（§4/§12）。 */
var acqTab = 'market';
function acqKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function acqMarketHome(el, B, d) {
  if (!el) return;
  var st = acqState();
  var list = acqMarketList();
  var openDeals = st.deals.filter(function (x) { return ['接洽中', '尽调中', '已尽调', '报价待确认', '已接受', '已签约', '待并店'].indexOf(x.stage) >= 0; });
  var html = '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' +
    [['market', '转让市场'], ['deals', '我方交易'], ['assets', '已收购的店']].map(function (t) {
      return '<button class="actBtn' + (acqTab === t[0] ? '' : ' blue') + '" data-acqtab="' + t[0] + '">' + t[1] + '</button>';
    }).join('') + '</div>' +
    acqKpiRow([
      ['在架转让标的', list.length + ' 条', list.length ? '最近一批到 ' + acqFmtDate(st.lastBatchDay + ACQ_PARAMS.refreshDays) + ' 前后更新' : '近期没有合适的转让标的'],
      ['我方进行中交易', openDeals.length + ' 笔', openDeals.length ? '含尽调、待签约与待并店' : '还没有正在谈的收购'],
      ['待付收购款', acqMoneyWanC(acqExposure()), '已签约未交割的定金与余款'],
      ['已买下的店', st.holdings.reduce(function (n, h) { return n + (h.storeIds ? h.storeIds.length : 0); }, 0) + ' 家', '留牌与换牌经营中，关店的不计'],
    ]) + '<div class="miniCard glass" id="acqBody" style="margin-top:10px"></div>';
  el.innerHTML = html;
  el.querySelectorAll('[data-acqtab]').forEach(function (b) { b.addEventListener('click', function () { acqTab = b.dataset.acqtab; acqMarketHome(el, B, d); }); });
  var body = el.querySelector('#acqBody');
  if (!body) return;
  if (acqTab === 'deals') return acqTabDeals(body, el, B, d);
  if (acqTab === 'assets') return acqTabAssets(body, el, B, d);
  return acqTabMarket(body, el, B, d);
}
function acqConfirm(text) {
  try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(text); } catch (e) {}
  try { if (typeof confirm === 'function') return confirm(text); } catch (e) {}
  return true;
}
function acqWanInput(body, id) {
  var inp = body.querySelector('#' + id);
  var wan = inp ? parseFloat(inp.value) : NaN;
  return isFinite(wan) && wan > 0 ? Math.round(wan * 1000000) : 0; /* 万元 → 分 */
}
function acqTabMarket(body, el, B, d) {
  var st = acqState();
  var list = acqMarketList();
  if (!list.length) { body.innerHTML = '<h4>转让市场</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">近期没有合适的转让标的，过些日子再来看看。</div>'; return; }
  var rows = list.map(function (p) {
    var rr = p.refRange;
    var t = acqTargetById(p.id);
    var cooling = t && t.coolUntilDay && acqDay() < t.coolUntilDay;
    var deal = acqOpenDealFor(p.id);
    var nego = deal && deal.stage === '报价待确认' && deal.sellerReply === 'counter'
      ? '<br><span style="color:#FFD479;font-size:11.5px">谈判第 ' + deal.round + ' 轮，对方还价 ' + acqMoneyWanC(deal.theirAskC) + '，去「我方交易」答复</span>' : '';
    return '<tr><td><b>' + acqEsc(p.name) + '</b>' + (p.watched ? ' <span class="pill">已关注</span>' : '') + (cooling ? ' <span class="pill">对方冷处理中</span>' : '') + '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(p.city) + ' · ' + acqEsc(p.zone) + ' · ' + acqEsc(p.kind) + ' · ' + p.storeCount + ' 家店</span>' + nego + '</td>' +
      '<td>' + acqEsc(p.reasonLabel) + '<br><span style="color:var(--mut);font-size:11.5px">' + acqEsc(p.reasonBlurb) + '</span></td>' +
      '<td class="r">' + acqMoneyWanC(p.askC) + '</td>' +
      '<td class="r">营收 ' + acqMoneyWanC(p.revRangeC[0]) + ' – ' + acqMoneyWanC(p.revRangeC[1]) + '<br><span style="color:var(--mut);font-size:11.5px">利润 ' + acqMoneyWanC(p.profitRangeC[0]) + ' – ' + acqMoneyWanC(p.profitRangeC[1]) + ' · 转让方自报</span></td>' +
      '<td class="r">' + (rr ? acqMoneyWanC(rr.loC) + ' – ' + acqMoneyWanC(rr.hiC) : '—') + '<br><span style="color:var(--mut);font-size:11.5px">基于公开信息估算 · 置信' + (rr ? rr.confidence : '低') + '</span></td>' +
      '<td class="r">还剩 ' + Math.max(0, p.daysLeft) + ' 天</td>' +
      '<td><button class="actBtn" data-acq-watch="' + p.id + '">' + (p.watched ? '取消关注' : '关注') + '</button>' +
      '<button class="actBtn" data-acq-dd="' + p.id + '" style="margin-left:5px">做尽职调查</button>' +
      '<span style="margin-left:5px;white-space:nowrap">出价 <input id="acqOffer-' + p.id + '" type="number" min="1" step="1" value="' + Math.round(p.askC * 0.9 / 1000000) + '" style="width:64px"> 万' +
      '<button class="actBtn" data-acq-offer="' + p.id + '" style="margin-left:5px">报价谈判</button></span>' +
      (cooling ? '<br><span style="color:var(--mut);font-size:11.5px">' + acqFmtDate(t.coolUntilDay) + ' 前对方不接洽</span>' : '') + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>在架标的</h4><table class="pl"><tr><th>标的</th><th>为什么卖</th><th class="r">转让费要价</th><th class="r">年营收 / 利润（自报区间）</th><th class="r">参考估值区间</th><th class="r">在架剩余</th><th></th></tr>' + rows + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">营收与利润是转让方自报数，没核对过账本；参考估值基于公开信息估算，做了尽职调查之后才更靠谱。报价可以多轮来回谈，最多谈 ' + ACQ_PARAMS.negoMaxRounds + ' 轮；报得太低对方会直接翻脸，' + ACQ_PARAMS.negoCoolDays + ' 天不再接洽。没查清就签约，风险自己担。</div>';
  body.querySelectorAll('[data-acq-watch]').forEach(function (b) { b.addEventListener('click', function () { GAME.mut.acquire.watch(b.dataset.acqWatch, !st.watch[b.dataset.acqWatch]); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-dd]').forEach(function (b) { b.addEventListener('click', function () { var r = GAME.mut.acquire.startDD(b.dataset.acqDd); if (typeof toastMsg === 'function') toastMsg(r.ok ? '尽职调查已立项，' + acqFmtDate(r.doneDay) + ' 出结论。' : r.reason); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-offer]').forEach(function (b) { b.addEventListener('click', function () {
    var t = acqTargetById(b.dataset.acqOffer);
    var offerC = acqWanInput(body, 'acqOffer-' + t.id);
    if (!offerC) { if (typeof toastMsg === 'function') toastMsg('先填一个出价（万元）。'); return; }
    if (!acqConfirm('向「' + t.name + '」报价 ' + acqMoneyC(offerC) + '（对方要价 ' + acqMoneyC(t.askC) + '）。\n报价不花钱，对方可能点头、还价，也可能觉得没诚意直接不谈。继续？')) return;
    var r = GAME.mut.acquire.makeOffer(t.id, offerC);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
}
function acqSignConfirmText(dl, plan) {
  var pct = ACQ_PARAMS.depositPctDefault;
  var depositC = acqRoundYuanC(dl.priceC * pct / 100);
  var lines = ['成交价 ' + acqMoneyC(dl.priceC) + '，现在付定金 ' + acqMoneyC(depositC) + '（' + pct + '%），换 ' + ACQ_PARAMS.exclusiveDays + ' 天排他期。',
    '公司账户现有 ' + acqMoneyC(acqCashYuan() * 100) + '。签约后我方毁约，定金不退；卖方毁约，双倍返还。'];
  if (plan === 'full') lines.push('付款方式：交割时一次付清余款 ' + acqMoneyC(dl.priceC - depositC) + '。');
  else {
    var downC = acqRoundYuanC(dl.priceC * ACQ_PARAMS.downPctDefault / 100);
    var tailC = dl.priceC - downC;
    lines.push('付款方式：首付 ' + acqMoneyC(downC) + '（定金已计入，交割时再补 ' + acqMoneyC(downC - depositC) + '），余款 ' + acqMoneyC(tailC) + ' 分 ' + ACQ_PARAMS.instPeriodsDefault + ' 期，每 ' + ACQ_PARAMS.instIntervalDays + ' 天到期自动从公司账户扣款。');
    lines.push('尾款逾期按对价万分之五/日计罚息，并留一笔合同履约信用记录；逾期超过 ' + ACQ_PARAMS.overdueSueDays + ' 天卖方会起诉，之后的罚息翻倍。');
    if (plan === 'earnout') lines.push('对赌：卖方承诺交割后观察期营收达标（留牌看 ' + ACQ_PARAMS.earnoutDaysKeep + ' 天、换牌看 ' + ACQ_PARAMS.earnoutDaysRebrand + ' 天，关店则作废）。没达标按差额比例扣减尾款；超额达标尾款照付，另付超额奖励（封顶对价 5%）。');
  }
  lines.push('确认签约？');
  return lines.join('\n');
}
function acqTabDeals(body, el, B, d) {
  var st = acqState();
  var rows = st.deals.slice().reverse().map(function (dl) {
    var t = acqTargetById(dl.targetRef);
    var name = dl.targetName || (t ? t.name : dl.targetRef);
    var find = dl.ddFindings && dl.ddFindings.length ? dl.ddFindings.map(function (f) { return f.label; }).join('；') : (dl.ddId ? '没查出问题' : '还没做尽职调查');
    var view = acqDealView(dl.id);
    var extra = '';
    if (dl.stage === '报价待确认' && dl.sellerReply === 'counter') {
      extra = '<br><span style="color:#FFD479;font-size:11.5px">第 ' + dl.round + '/' + ACQ_PARAMS.negoMaxRounds + ' 轮：我方出 ' + acqMoneyWanC(dl.myOfferC) + '，对方还 ' + acqMoneyWanC(dl.theirAskC) +
        (dl.rivalBid ? '；' + acqEsc(dl.rivalBid.name) + '已出价 ' + acqMoneyWanC(dl.rivalBid.amtC) : '') +
        '。' + acqFmtDate(dl.replyDeadlineDay) + ' 前答复，过期谈崩' + (dl.rivalBid ? '，店会被' + acqEsc(dl.rivalBid.name) + '买走' : '') + '</span>';
    }
    if (view && view.schedule.length) {
      extra += '<br><span style="font-size:11.5px;color:var(--mut)">尾款 ' + acqMoneyWanC(view.tailC) + '：' + view.schedule.map(function (x) {
        return '第' + x.n + '期 ' + acqMoneyWanC(x.amtC) + (x.status === '已付' ? ' 已付' : x.status === '已扣减' ? ' 已扣减' : x.dueDay ? ' ' + acqFmtDate(x.dueDay) + '到期' + (x.status === '逾期' ? '（已逾期，罚息在走）' : '') : ' 待交割');
      }).join('；') + '</span>';
    }
    if (view && view.earnout) {
      var eo = view.earnout;
      extra += '<br><span style="font-size:11.5px;color:var(--mut)">对赌' + eo.status + (eo.status === '观察中'
        ? '：承诺营收 ' + acqMoneyWanC(eo.baselineRevC) + '，目前实际 ' + acqMoneyWanC(eo.actualRevC) + '，' + acqFmtDate(eo.settleDay) + ' 结算'
        : eo.note ? '：' + acqEsc(eo.note) : '') + '</span>';
    }
    if (dl.outcome && (dl.stage === '已破裂' || dl.stage === '已放弃')) extra += '<br><span style="font-size:11.5px;color:var(--mut)">' + acqEsc(dl.outcome) + '</span>';
    var act = '';
    if (dl.stage === '报价待确认') {
      act = '<button class="actBtn" data-acq-accept="' + dl.id + '">接受 ' + acqMoneyWanC(dl.agreedC || dl.myOfferC) + '</button>';
      if (dl.sellerReply === 'counter' && (dl.round || 0) < ACQ_PARAMS.negoMaxRounds)
        act += '<span style="margin-left:5px;white-space:nowrap">加价到 <input id="acqCounter-' + dl.id + '" type="number" min="1" step="1" value="' + Math.round(((dl.myOfferC || 0) + (dl.theirAskC || 0)) / 2 / 1000000) + '" style="width:64px"> 万' +
          '<button class="actBtn" data-acq-counter="' + dl.id + '" style="margin-left:5px">再谈一轮</button></span>';
    }
    if (dl.stage === '已接受') act = '<button class="actBtn" data-acq-sign="' + dl.id + '" data-plan="full">签约·一次付清</button>' +
      '<button class="actBtn" data-acq-sign="' + dl.id + '" data-plan="installment" style="margin-left:5px">签约·分期付款</button>' +
      '<button class="actBtn" data-acq-sign="' + dl.id + '" data-plan="earnout" style="margin-left:5px">签约·分期+对赌</button>';
    if (dl.stage === '已签约' || dl.stage === '待并店') act = '<button class="actBtn" data-acq-keep="' + dl.id + '">留牌经营</button><button class="actBtn" data-acq-rebrand="' + dl.id + '" style="margin-left:5px">换牌行无疆</button><button class="actBtn red" data-acq-close="' + dl.id + '" style="margin-left:5px">关店处置</button>';
    if (dl.stage === '已交割' && view && view.owingC > 0) act += '<button class="actBtn" data-acq-payinst="' + dl.id + '">提前付下一期尾款</button>';
    if (['接洽中', '尽调中', '已尽调', '报价待确认', '已接受'].indexOf(dl.stage) >= 0) act += '<button class="actBtn red" data-acq-walk="' + dl.id + '" style="margin-left:5px">放弃</button>';
    var rec = dl.stage === '已交割' ? acqReconcile(dl.id) : null;
    return '<tr><td><b>' + acqEsc(name) + '</b><br><span style="color:var(--mut);font-size:11.5px">' + acqFmtDate(dl.createdDay) + ' 开始谈</span></td>' +
      '<td>' + dl.stage + extra + '</td><td style="max-width:300px">' + acqEsc(find) + '</td>' +
      '<td class="r">' + (dl.priceC ? acqMoneyWanC(dl.priceC) : dl.myOfferC ? '报价 ' + acqMoneyWanC(dl.myOfferC) : '—') + (dl.depositC ? '<br><span style="color:var(--mut);font-size:11.5px">定金 ' + acqMoneyWanC(dl.depositC) + '</span>' : '') + (view && view.owingC > 0 ? '<br><span style="color:#FFD479;font-size:11.5px">尾款还欠 ' + acqMoneyWanC(view.owingC) + '</span>' : '') + '</td>' +
      '<td class="r">' + (rec ? (rec.ok ? '账对得上' : rec.owingC > 0 ? '尾款未付清' : '差 ' + acqMoneyC(rec.diffC)) : '—') + '</td><td>' + act + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>我方交易</h4>' + (st.deals.length ? '<table class="pl"><tr><th>标的</th><th>谈到哪一步</th><th>尽调查出的情况</th><th class="r">成交价 / 定金</th><th class="r">对账</th><th></th></tr>' + rows + '</table>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有谈过收购，先去转让市场看看在架的店。</div>');
  body.querySelectorAll('[data-acq-accept]').forEach(function (b) { b.addEventListener('click', function () { GAME.mut.acquire.acceptDeal(b.dataset.acqAccept); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-counter]').forEach(function (b) { b.addEventListener('click', function () {
    var offerC = acqWanInput(body, 'acqCounter-' + b.dataset.acqCounter);
    if (!offerC) { if (typeof toastMsg === 'function') toastMsg('先填一个加价后的出价（万元）。'); return; }
    var r = GAME.mut.acquire.counterOffer(b.dataset.acqCounter, offerC);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.note : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-sign]').forEach(function (b) { b.addEventListener('click', function () {
    var dl = acqDealById(b.dataset.acqSign);
    var plan = b.dataset.plan || 'full';
    if (!acqConfirm(acqSignConfirmText(dl, plan))) return;
    var opts = plan === 'full' ? {} : { payPlan: 'installment', downPct: ACQ_PARAMS.downPctDefault, periods: ACQ_PARAMS.instPeriodsDefault, earnout: plan === 'earnout' };
    var r = GAME.mut.acquire.signDeal(dl.id, opts);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? '签约了，定金 ' + acqMoneyC(r.depositC) + ' 已付，接下来定并店方式。' : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-payinst]').forEach(function (b) { b.addEventListener('click', function () {
    var view = acqDealView(b.dataset.acqPayinst);
    var next = view ? view.schedule.filter(function (x) { return x.status === '待付' || x.status === '逾期'; })[0] : null;
    if (next && !acqConfirm('提前付「' + view.targetName + '」尾款第 ' + next.n + ' 期 ' + acqMoneyC(next.amtC) + (next.status === '逾期' ? '（另有逾期罚息，到期日 ' + acqFmtDate(next.dueDay) + '）' : '（原定 ' + acqFmtDate(next.dueDay) + ' 到期）') + '。公司账户现有 ' + acqMoneyC(acqCashYuan() * 100) + '。确认付款？')) return;
    var r = GAME.mut.acquire.payInstallment(b.dataset.acqPayinst);
    if (typeof toastMsg === 'function') toastMsg(r.ok ? '尾款第 ' + r.n + ' 期付清了' + (r.penaltyC ? '，含逾期罚息 ' + acqMoneyC(r.penaltyC) : '') + '。' : r.reason);
    acqMarketHome(el, B, d);
  }); });
  body.querySelectorAll('[data-acq-keep]').forEach(function (b) { b.addEventListener('click', function () { var r = GAME.mut.acquire.chooseIntegMode(b.dataset.acqKeep, 'keep'); if (typeof toastMsg === 'function') toastMsg(r.ok ? (r.brand && r.merged ? '并进原有的同名牌子一起管了。' : '留牌经营定下来了，原招牌照常开；去多品牌那边给这个牌子定个负责人。') : r.reason); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-rebrand]').forEach(function (b) { b.addEventListener('click', function () { var r = GAME.mut.acquire.chooseIntegMode(b.dataset.acqRebrand, 'rebrand'); if (!r.ok && typeof toastMsg === 'function') toastMsg(r.reason); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-close]').forEach(function (b) { b.addEventListener('click', function () { var r = GAME.mut.acquire.chooseIntegMode(b.dataset.acqClose, 'close'); if (!r.ok && typeof toastMsg === 'function') toastMsg(r.reason); acqMarketHome(el, B, d); }); });
  body.querySelectorAll('[data-acq-walk]').forEach(function (b) { b.addEventListener('click', function () { GAME.mut.acquire.walkAway(b.dataset.acqWalk); acqMarketHome(el, B, d); }); });
}
function acqTabAssets(body, el, B, d) {
  var st = acqState();
  if (!st.holdings.length) { body.innerHTML = '<h4>已收购的店</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">还没有买下过店。谈成第一笔之后，买来的店会出现在这里。</div>'; return; }
  var rows = st.holdings.map(function (h) {
    var p = acqIntegProgress(h.dealId);
    var view = acqDealView(h.dealId);
    var tail = view && view.owingC > 0 ? '尾款还欠 ' + acqMoneyWanC(view.owingC) : '款项已结清';
    var eo = view && view.earnout ? '；对赌' + view.earnout.status + (view.earnout.status === '观察中' ? '，' + acqFmtDate(view.earnout.settleDay) + ' 结算' : '') : '';
    return '<tr><td>' + acqEsc(h.brandHandover ? h.brandHandover.name : '') + '</td><td>' + (h.mode === 'keep' ? '留牌经营' : h.mode === 'rebrand' ? '换牌行无疆' : '已关店处置') + '</td>' +
      '<td class="r">' + (h.storeIds || []).length + ' 家</td><td class="r">' + (p ? Math.round(p.progress * 100) + '%' : '—') + '</td>' +
      '<td>' + acqFmtDate(h.integStartDay) + ' 交割<br><span style="color:var(--mut);font-size:11.5px">' + tail + eo + '</span></td></tr>';
  }).join('');
  body.innerHTML = '<h4>已收购的店</h4><table class="pl"><tr><th>原来的招牌</th><th>怎么处理</th><th class="r">门店数</th><th class="r">融入进度</th><th>交割日</th></tr>' + rows + '</table>';
}
ACQUIRE_READY = true;
