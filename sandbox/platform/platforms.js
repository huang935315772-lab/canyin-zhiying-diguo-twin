/* ================= 外卖平台运营 · 一期框架（sandbox/platform/platforms.js） =================
 * 依据 PLATFORM-DESIGN.md 一期范围（§15 一期行）：
 *   · platforms 域懒种子：两家平台（meituan 美团外卖 / eleme 饿了么）种子为未入驻，
 *     画像照 §2.2（客群 / 抽成风格 / 结算 T+7 与 T+3 / 短板）。
 *   · 谈判与签约：筹码按体量分档定死公式、不掷骰（门店数档与近 30 天自有外卖单量档
 *     取较优一档 → 费率档，参数照 §13）；一期只开非独家、12 个月档先行；合同锁定，
 *     到期重谈提示字段预留（renewHintDay / renewHinted），重谈与解约三期实现。
 *   · 履约分：四因子权重 35/30/25/10（出餐 / 准时 / 差评 / 取消）；出餐时长读 delivery
 *     实测 _cookMin 均值——按 v1.5 四项对齐定案②，该读数已自动含厨房 prep factor，
 *     本模块不做二次换算。近 7 天滚动、日内恒定（日界重算并缓存）。
 *   · 曝光系数（§4.2 分项）：platExposureFactor 给 delivDemandFactor 注入口补丁用
 *     （补丁规格见 PLATFORM-SPLICE.md），钳制 [0.85, 1.20]；对手点都德 0.92 迁为
 *     rivalPlatPromo 分项（platRivalPromoFactor 只读 rivals 域的 rivalDelivFactor，
 *     同一注入口分开记、合并乘，防双乘）。
 *   · 渠道分流：外卖总量不变，平台单按各平台曝光份额从总量里切分（platSplitCounts）。
 *   · 平台单逐单账目（§8.1）：商家应收 / 技术服务费 / 履约费 / 净应收，签收确认应收、
 *     结算才进现金；T+N 结算批次（美团 T+7 / 饿了么 T+3），settleDue 走
 *     GAME.mut.money.earn 带业务事件（bizRef {type:'platformSettlement', id}）。
 *   · 两种履约：平台骑手只记平台域账目与统计；自有骑手平台单回落 delivery 订单池
 *     并标 channel='platform' / platformId / platformOrderId（delivery 侧防双结补丁
 *     规格见 SPLICE）。
 *   · platformDayTick 订阅 GAME 'time' 按 _day 幂等：履约分 / 曝光重算、合同到期、
 *     结算批次生成与到期检查、自有骑手单签收同步。
 *   · 关域回归口：未签约时曝光分项恒 1、渠道份额 0，与现行行为一致（自检已验）。
 * v2.19 已做实四动作：发活动（满减 / 免配送费）/ 竞价排名 / 双价 /
 * 提前解约 + 谈抽成下调（见四动作段定案注释）。套餐 / 惩罚梯度 / 独家 /
 * 事件池 / 信用压档仍未做。
 * v2.47 外卖深化二期：保量返佣对赌（30 天保单量，达标按技术服务费
 * 比例返钱真到账、未达标按差额单量赔付真扣钱）、大促专场与新客首单
 * 两种流量活动（报名门槛/冷却、新客沉淀回购）、自营外卖渠道（开通费
 * 与每日维护/推广真扣钱，分流份额从平台单里切过来、签收现金直达不抽
 * 佣）。新状态挂 GAME.state.platforms（rebateDeals / ownChannel），
 * 旧档懒补齐、默认未开通零变化。自家骑手运力排班在 delivery.js。
 * v2.29 外卖深水区：抽成多轮谈判（平台有底线、逐轮让步、谈完冷却）、
 * 流量位竞价（三个位置、与同行出价比高低、中标才付费）、活动补贴分摊
 * （商家承担比例可选，投放预算预付与每单满减分摊是两笔不同的钱：每单
 * 商家那份从结算应收里扣、平台那份由平台补进应收，不重复扣现金）、
 * 差评申诉（差评留档、举证要花钱、依据订单实情判成败，成功移除并回升
 * 评分与曝光）、骑手调度档位（拼单省钱但准时率低，优先/专送每单加费
 * 从结算扣、准时率与曝光真实抬高）。新状态都挂 GAME.state.platforms
 * （negotiations / reviews / channels 字段），旧档懒补齐。
 * v3.11 店铺运营轮动：评分曝光近况（差评/超时/出餐时长拖累一眼看清）、
 * 出餐超标预警对着后厨忙闲给话、差评回复附安抚券抬一星、食安封签
 * 按店按天预付少差评、活动复盘（增量单/补贴分摊/回报率，商家补贴
 * 只算一遍）；大额活动预算与封签过大额走大事聚合门。曝光仍只从
 * f.exposure 一处进外卖单量、总系数封顶不变，开局零变化。
 * 独家价格条款注记（四项对齐定案③）：独家合同的「自有渠道价格条款」约束对象 =
 * 自有渠道公开促销（自有满减、公开活动价）；会员折扣价 / 会员专享价属会员权益价，
 * 不算公开促销、不受独家条款锁定（见 PLAT_EXCLUSIVE_PRICE_NOTE）。一期不实现独家。
 * 红线：钱只走 GAME.mut.money.*；口碑只走 GAME.mut.customers.addImpulse（本模块一期
 * 不直接写口碑，平台差评桥二期接）；不直改现金 / rep / 健康；金额为元（整数记账，
 * 与宿主 money.* 现行口径一致，批次金额 = 逐单净应收之和，结算逐元对账）。
 * 就绪旗 PLATFORM_READY：函数声明会提升、var 初始化不会，守卫只认它。
 */
var PLATFORM_READY = false;

/* ================= 参数区（§13 集中，函数内不散写数值） ================= */
var PLAT_PARAMS = {
  tiers: { // 技术服务费档位 A/B/C（%）
    meituan: [5.8, 6.8, 8.0],
    eleme: [5.0, 6.0, 7.2],
  },
  tierNames: ['A', 'B', 'C'],
  storeTierMin: [60, 24],        // 门店数落档：≥60 A 档、≥24 B 档、其余 C 档
  volTierMin: [3000, 800],       // 近 30 天自有外卖单量落档：≥3000 A、≥800 B、其余 C
  termAdjPp: { 6: 0, 12: -0.4, 24: -0.8 }, // 合同期限费率调整（百分点）
  phase1TermMonths: 12,          // 一期先行档
  settleDays: { meituan: 7, eleme: 3 },     // T+N（可谈缩一档为二/三期预留字段 settleDaysAdj）
  fulfillFeeBase: 3.5,           // 平台配送履约费：¥3.5 起 + ¥1.2/公里，钳制 [3.5, 7.5]
  fulfillFeePerKm: 1.2,
  fulfillFeeMin: 3.5, fulfillFeeMax: 7.5,
  foodRate: 0.38,                // 食材成本率，与 delivery DELIV_FOOD_RATE 同数（只累计不另扣）
  scoreWeights: { cook: 0.35, onTime: 0.30, bad: 0.25, cancel: 0.10 }, // 履约分四因子（§4.1）
  scoreWindowDays: 7,            // 履约分滚动窗
  cookBaseMin: 8, cookSlopePerMin: 5,       // 出餐分：均值 8 分钟 = 100 分，每多 1 分钟 −5
  neutralScore: 80,              // 无实测数据时的中性履约分
  neutralRating: 4.5,
  exposureBands: [[90, 1.25], [80, 1.10], [70, 1.0], [60, 0.8], [0, 0.5]], // §4.2 履约分档位
  exposureClamp: [0.85, 1.20],   // platExposure 分项钳制（§11 / §13）
  newStoreSupportFactor: 1.2, newStoreSupportDays: 14, // 新店流量扶持期（合同让步项）
  ordersCap: 1500, eventsCap: 120,          // §2.1 上限
  renewHintDays: 30,             // 到期前 30 天出重谈提示（§3.2）
  baseTicket: 33,                // 无指定金额时的单均（与 SIM.AVG_TICKET 同数，确定性序列内浮动）
  riskShareHint: 0.45, riskShareStrong: 0.60, // 渠道占比风险阈值（§13，一期只读数）
  depositByTier: 20000,          // 保证金（三期信用压档用，一期只留参数）
  /* v2.19 四动作定案（活动 / 竞价 / 双价 / 解约谈判，依据见各函数头注释）：
   * 活动预算按营业中线上店数 × 每店每天预算 × 天数预付（补贴包口径，逐单不再
   * 二次扣满减额）；竞价 ¥6,000 档曝光 +12.5%、3 天逐日衰减；双价 +5%/+10%
   * 对应曝光 ×0.94/×0.88（价高单少、每单应收同比例抬高）；提前解约违约金
   * = 剩余整月数 × 营业中线上店数 × ¥400/店/月；谈抽成商务费用 ¥3,000/次、
   * 谈成降 0.4 个百分点、30 天内只谈一次。 */
  campaigns: {
    manjian: { kind: 'manjian', label: '满30减6', days: 7, boost: 1.18, costPerStoreDay: 300, subsidyPerOrder: 6, minAmount: 30 },
    freedeliv: { kind: 'freedeliv', label: '免配送费', days: 5, boost: 1.12, costPerStoreDay: 200, subsidyPerOrder: 5, minAmount: 0 },
    /* v2.47 大促专场：3 天大流量，报名要履约分够格、30 天只能报一期；
     * 新客首单：满减只补新客那一单，新客吃完记着我们，复购慢慢抬。 */
    festival: { kind: 'festival', label: '大促专场满40减8', days: 3, boost: 1.35, costPerStoreDay: 800, subsidyPerOrder: 8, minAmount: 40, minScore: 80, cooldownDays: 30 },
    newguest: { kind: 'newguest', label: '新客首单满25减10', days: 7, boost: 1.10, costPerStoreDay: 250, subsidyPerOrder: 10, minAmount: 25, newGuestShare: 0.35 },
  },
  /* v2.47 保量返佣：签 30 天，目标单量按线上店数折算（每店每天单数）；
   * 达标返周期内技术服务费的比例，未达标按差的单数赔（有上限）。 */
  rebate: {
    days: 30, signFee: 2000,
    tiers: {
      steady: { id: 'steady', label: '稳一稳', ordersPerStoreDay: 2, rebatePct: 10, penaltyPerOrder: 2, penaltyCap: 8000 },
      push: { id: 'push', label: '冲一冲', ordersPerStoreDay: 4, rebatePct: 18, penaltyPerOrder: 3, penaltyCap: 15000 },
      allin: { id: 'allin', label: '拼一把', ordersPerStoreDay: 7, rebatePct: 25, penaltyPerOrder: 4, penaltyCap: 30000 },
    },
  },
  /* v2.47 自营渠道：开通一次花钱，之后每天维护费；推广分三档，
   * 档越高每天越贵、来单越多、从平台切走的份额越大。 */
  ownChannel: {
    openFee: 20000, maintenancePerDay: 120, baseWeight: 0.30,
    promoTiers: {
      none: { id: 'none', label: '先不推广', costPerDay: 0, weight: 0, demandBoost: 0 },
      basic: { id: 'basic', label: '周边推一推', costPerDay: 200, weight: 0.20, demandBoost: 0.03 },
      strong: { id: 'strong', label: '全城推一推', costPerDay: 500, weight: 0.45, demandBoost: 0.07 },
    },
  },
  bidDays: 3, bidBoostPerYuan: 1 / 48000, bidBoostMax: 0.25, bidMin: 1000, bidMax: 30000,
  dualPriceSteps: [0, 5, 10], dualPriceExposure: { 0: 1, 5: 0.94, 10: 0.88 },
  terminatePerStoreMonth: 400,
  renegFee: 3000, renegStepPp: 0.4, renegCooldownDays: 30, renegVol30Min: 200,
  /* v2.29 深水区参数（集中放置，函数内不散写）：
   * 补贴分摊：商家承担 100/70/50/30%，承担越少平台越愿意推（曝光略高），
   * 但投放预算越贵；每单满减额按比例拆，商家份扣结算、平台份补应收。
   * 流量位：起价 / 天数 / 中标基础曝光增幅；同行出价在起价的 1.05–1.44
   * 倍之间按日确定性浮动，出价高过同行才中标付费。
   * 抽成谈判：最多 4 轮出价，开谈商务费 ¥3,000、后续每轮 ¥500，平台底线
   * = A 档 12 个月价再低 0.8 个百分点，逐轮让步看单量/体量/履约筹码；
   * 谈成或谈崩冷却 30 天，中途放弃冷却 7 天，谈判桌 7 天不用自动散场。
   * 差评申诉：举证 ¥150/次，每条最多申诉 2 次、两次间隔 7 天，证据分
   * ≥55 成功移除。
   * 骑手调度：拼单每单省 ¥1、准时率基线 88%；标准 94%；优先每单加 ¥2、
   * 97%；专送每单加 ¥4、98.5%。调度费逐单从结算扣（拼单为返还），
   * 档位一天只能改一次，防逐单切换薅便宜。 */
  subsidyShares: [100, 70, 50, 30],
  subsidyBudgetFactor: { 100: 1, 70: 1.1, 50: 1.25, 30: 1.45 },
  subsidyBoostFactor: { 100: 1, 70: 1.03, 50: 1.06, 30: 1.09 },
  bidSlots: {
    search: { id: 'search', label: '搜索靠前', reserve: 3000, days: 3, boost: 0.08 },
    category: { id: 'category', label: '品类前排', reserve: 6000, days: 3, boost: 0.14 },
    home: { id: 'home', label: '首页推荐', reserve: 12000, days: 5, boost: 0.22 },
  },
  bidSlotBoostCap: 0.30,
  negotiation: { maxRounds: 4, sessionFee: 3000, roundFee: 500, cooldownDays: 30, abandonCooldownDays: 7, validDays: 7, floorBelowAPp: 0.8 },
  appeal: { fee: 150, maxAttempts: 2, cooldownDays: 7, successEvidence: 55 },
  reviewsCap: 300,
  dispatchTiers: {
    economy: { id: 'economy', label: '拼单配送', feePerOrder: -1, onTimeBase: 0.88, exposureFactor: 0.98, badBase: 0.05 },
    standard: { id: 'standard', label: '标准派单', feePerOrder: 0, onTimeBase: 0.94, exposureFactor: 1, badBase: 0.03 },
    priority: { id: 'priority', label: '优先派单', feePerOrder: 2, onTimeBase: 0.97, exposureFactor: 1.03, badBase: 0.02 },
    express: { id: 'express', label: '专人专送', feePerOrder: 4, onTimeBase: 0.985, exposureFactor: 1.05, badBase: 0.015 },
  },
  /* v3.11 店铺运营：差评回复附一张安抚券（真扣现金，客人把星级抬一星，
   * 差评本身还在、申诉照旧）；食安封签按线上店按天预付 30 天，封签
   * 在身时差评更少，评分与曝光仍走既有那一条路，不另乘系数；
   * 出餐留意/超标线与后厨满负荷线只报预警，不另造单量。 */
  replyCoupon: 12,
  foodSeal: { days: 30, costPerStoreDay: 15, badChanceFactor: 0.7 },
  cookWatch: { warnMin: 12, overMin: 15, kitchenFullUse: 0.85 },
};
/* 独家价格条款常量注记（对齐定案③，一期不实现独家）：约束自有渠道公开促销，
 * 会员权益价除外。MEMBER 侧模块注释有同一口径的对应注记。 */
var PLAT_EXCLUSIVE_PRICE_NOTE = '独家价格条款只约束自有渠道公开促销（自有满减、公开活动价）；会员折扣价与会员专享价属会员权益价，不算公开促销，不受独家条款锁定。';
var PLAT_PROFILES = {
  meituan: { id: 'meituan', name: '美团外卖', settleDays: 7, segMix: { office: 0.45, family: 0.30, student: 0.10, tourist: 0.15 }, note: '晚高峰强，客单价中位偏高；规则细，评分要求严' },
  eleme: { id: 'eleme', name: '饿了么', settleDays: 3, segMix: { office: 0.25, family: 0.20, student: 0.40, tourist: 0.15 }, note: '午市与夜宵强，满减敏感度高；到账快，总流量小一截' },
};
var PLAT_IDS = ['meituan', 'eleme'];

/* ================= 工具 ================= */
function platNow() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return { day: GAME.state.time.day, min: GAME.state.time.min || 0 }; } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return { day: SIM.day, min: SIM.min || 0 }; } catch (e) {}
  return { day: 214, min: 630 };
}
function platDay() { return platNow().day; }
function platClamp(v, lo, hi) { v = +v; if (!isFinite(v)) return lo; return Math.max(lo, Math.min(hi, v)); }
function platNum(v, fallback) { return (typeof v === 'number' && isFinite(v)) ? v : fallback; }
function platMoney(n) { try { if (typeof fmt === 'function') return fmt(n); } catch (e) {} return '¥' + Math.round(n || 0).toLocaleString(); }
function platFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function platStoreList() { try { return (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { return []; } }
function platStoreById(id) { try { if (GAME.sel && GAME.sel.storeById) return GAME.sel.storeById(id); } catch (e) {} var l = platStoreList(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
function platEvent(st, kind, text) { st.events.push({ day: platDay(), kind: kind, text: text }); if (st.events.length > PLAT_PARAMS.eventsCap) st.events.splice(0, st.events.length - PLAT_PARAMS.eventsCap); }

/* ================= 状态：GAME.state.platforms 懒种子（§2.1 / §2.2） ================= */
function platformState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.platforms : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      channels: PLAT_IDS.map(function (id) {
        var p = PLAT_PROFILES[id];
        return { id: id, name: p.name, state: '未入驻', segMix: p.segMix, settleDays: p.settleDays, note: p.note, contractId: null };
      }),
      contracts: [], storefronts: [], campaigns: [], bids: [], orders: [], settlements: [], events: [],
      negotiations: [], reviews: [],
      seq: 0, _day: -1,
    };
    try { GAME.state.platforms = st; } catch (e) {}
  }
  if (!Array.isArray(st.channels) || !st.channels.length) st.channels = platformStateSeedChannels();
  if (!st.contracts) st.contracts = [];
  if (!st.storefronts) st.storefronts = [];
  if (!st.campaigns) st.campaigns = [];
  if (!st.bids) st.bids = [];
  if (!st.orders) st.orders = [];
  if (!st.settlements) st.settlements = [];
  if (!st.events) st.events = [];
  if (!Array.isArray(st.negotiations)) st.negotiations = []; // v2.29 旧档懒补齐
  if (!Array.isArray(st.reviews)) st.reviews = [];
  if (!Array.isArray(st.rebateDeals)) st.rebateDeals = []; // v2.47 旧档懒补齐
  if (!st.ownChannel || typeof st.ownChannel !== 'object') {
    st.ownChannel = { status: '未开通', promoTier: 'none', openedDay: null, pausedDay: null,
      orders: 0, revenue: 0, savedCommission: 0, maintenancePaid: 0, promoPaid: 0,
      lastChargedDay: -1, lastChargedPromo: 0, todayDay: -1, todayOrders: 0 };
  }
  if (!PLAT_PARAMS.ownChannel.promoTiers[st.ownChannel.promoTier]) st.ownChannel.promoTier = 'none';
  ['orders', 'revenue', 'savedCommission', 'maintenancePaid', 'promoPaid', 'todayOrders'].forEach(function (k) {
    if (typeof st.ownChannel[k] !== 'number') st.ownChannel[k] = 0;
  });
  if (typeof st.ownChannel.lastChargedDay !== 'number') st.ownChannel.lastChargedDay = -1;
  if (typeof st.ownChannel.lastChargedPromo !== 'number') st.ownChannel.lastChargedPromo = 0;
  if (typeof st.ownChannel.todayDay !== 'number') st.ownChannel.todayDay = -1;
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = -1;
  /* v2.19 新增字段旧档容忍：渠道双价档位、线上店双价标记缺失时补 0 / false。
   * v2.29：渠道补补贴承担比例（默认商家全担，与旧口径一致）与骑手调度档位
   * （默认标准派单）；线上店补准时率 / 差评数读数。 */
  st.channels.forEach(function (ch) {
    if (typeof ch.dualPricePct !== 'number') ch.dualPricePct = 0;
    if (PLAT_PARAMS.subsidyShares.indexOf(ch.campaignSharePct) < 0) ch.campaignSharePct = 100;
    if (!PLAT_PARAMS.dispatchTiers[ch.dispatchTier]) ch.dispatchTier = 'standard';
    if (typeof ch.dispatchChangedDay !== 'number') ch.dispatchChangedDay = -1;
  });
  st.storefronts.forEach(function (f) {
    if (typeof f.dualPricePct !== 'number') f.dualPricePct = 0;
    f.dualPrice = f.dualPricePct > 0;
    if (!Array.isArray(f._hist)) f._hist = [];
    if (typeof f.rating !== 'number') f.rating = PLAT_PARAMS.neutralRating;
    if (typeof f.onTimeRate !== 'number') f.onTimeRate = null;
    if (typeof f.badReviewCount !== 'number') f.badReviewCount = 0;
  });
  st.campaigns = st.campaigns.filter(function (c) {
    return c && typeof c === 'object' && !Array.isArray(c) &&
      PLAT_IDS.indexOf(c.platformId) >= 0 &&
      Object.prototype.hasOwnProperty.call(PLAT_PARAMS.campaigns, c.kind);
  });
  st.campaigns.forEach(function (c) {
    var def = PLAT_PARAMS.campaigns[c.kind];
    if (PLAT_PARAMS.subsidyShares.indexOf(c.merchantSharePct) < 0) c.merchantSharePct = 100;
    if (['进行中', '已结束'].indexOf(c.status) < 0) c.status = '已结束';
    c.days = platClamp(Math.round(platNum(c.days, def.days)), 1, def.days);
    c.startDay = Math.max(0, Math.floor(platNum(c.startDay, 0)));
    c.endDay = Math.floor(platNum(c.endDay, c.startDay + c.days - 1));
    if (c.endDay - c.startDay > def.days - 1) {
      c.endDay = c.startDay + c.days - 1;
    }
    /* 已过期的活动读档即收尾，不许把结束日往后挪续命。 */
    if (c.endDay < platDay()) c.status = '已结束';
    /* v3.13：曝光增幅只认活动本身那一档（含分摊加成上限），
     * 坏档写 999 倍也不能把平台单量与复盘利润放大。 */
    c.boost = platClamp(platNum(c.boost, def.boost), 1, def.boost * 1.09);
    c.cost = platClamp(Math.round(platNum(c.cost, 0)), 0, 1e8);
    c.totalOrders = platClamp(Math.floor(platNum(c.totalOrders, platNum(c.orders, 0))), 0, 1e7);
    c.orders = platClamp(Math.floor(platNum(c.orders, 0)), 0, c.totalOrders);
    c.newGuests = platClamp(Math.floor(platNum(c.newGuests, 0)), 0, c.totalOrders);
    c.subsidyMerchantTotal = platClamp(platNum(c.subsidyMerchantTotal, 0), 0, c.orders * def.subsidyPerOrder);
    c.subsidyPlatformTotal = platClamp(platNum(c.subsidyPlatformTotal, 0), 0, c.orders * def.subsidyPerOrder);
    /* v3.11 活动复盘账：旧活动没记的补 0，坏数按单量收回界内。 */
    c.revenueTotal = platClamp(platNum(c.revenueTotal, 0), 0, c.totalOrders * 1100);
    c.netTotal = platClamp(platNum(c.netTotal, 0), 0, c.revenueTotal);
    c.foodTotal = platClamp(platNum(c.foodTotal, 0), 0, c.totalOrders * 1100 * PLAT_PARAMS.foodRate);
    c.baselineDailyOrders = platClamp(platNum(c.baselineDailyOrders, 0), 0, 1e6);
  });
  platCleanShopOps(st);
  st.bids.forEach(function (b) {
    if (typeof b.days !== 'number') b.days = PLAT_PARAMS.bidDays;
    if (typeof b.orders !== 'number') b.orders = 0;
    if (typeof b.revenue !== 'number') b.revenue = 0;
  });
  return st;
}
/* v3.11 店铺运营状态清洗：只认两家平台的封签账，原型键与天文数
 * 一律丢弃/收回界内；旧档没有这一块时补空账，开局零变化。 */
function platCleanShopOps(st) {
  var day = platDay();
  if (!st.shopOps || typeof st.shopOps !== 'object' || Array.isArray(st.shopOps)) st.shopOps = {};
  var ops = st.shopOps;
  if (!ops.seals || typeof ops.seals !== 'object' || Array.isArray(ops.seals)) ops.seals = {};
  var seals = {};
  PLAT_IDS.forEach(function (pid) {
    var s = ops.seals[pid];
    if (!s || typeof s !== 'object' || Array.isArray(s)) return;
    seals[pid] = {
      status: (s.status === '生效' || s.status === '已到期' || s.status === '已停') ? s.status : '已停',
      startDay: (typeof s.startDay === 'number' && isFinite(s.startDay)) ? platClamp(Math.floor(s.startDay), 0, day + 365) : null,
      untilDay: (typeof s.untilDay === 'number' && isFinite(s.untilDay)) ? platClamp(Math.floor(s.untilDay), 0, day + 365) : null,
      paidTotal: (typeof s.paidTotal === 'number' && isFinite(s.paidTotal)) ? platClamp(Math.round(s.paidTotal), 0, 1e9) : 0,
    };
    /* v3.13：还没到贴的那天、或一贴贴超过一期天数的坏账，不生效 */
    if (seals[pid].status === '生效' && (seals[pid].untilDay == null || seals[pid].startDay == null ||
        seals[pid].startDay > day || seals[pid].untilDay < seals[pid].startDay ||
        seals[pid].untilDay - seals[pid].startDay > PLAT_PARAMS.foodSeal.days - 1)) {
      seals[pid].status = '已停';
    }
  });
  ops.seals = seals;
  ops.replies = (typeof ops.replies === 'number' && isFinite(ops.replies)) ? platClamp(Math.floor(ops.replies), 0, 1e9) : 0;
  ops.replyCouponPaid = (typeof ops.replyCouponPaid === 'number' && isFinite(ops.replyCouponPaid)) ? platClamp(Math.round(ops.replyCouponPaid), 0, 1e9) : 0;
  return ops;
}
function platformStateSeedChannels() {
  return PLAT_IDS.map(function (id) { var p = PLAT_PROFILES[id]; return { id: id, name: p.name, state: '未入驻', segMix: p.segMix, settleDays: p.settleDays, note: p.note, contractId: null }; });
}
function platChannel(id) { var st = platformState(); for (var i = 0; i < st.channels.length; i++) if (st.channels[i].id === id) return st.channels[i]; return null; }
function platContract(id) { var st = platformState(); for (var i = 0; i < st.contracts.length; i++) if (st.contracts[i].id === id) return st.contracts[i]; return null; }
function platActiveContract(platformId) {
  var st = platformState();
  for (var i = 0; i < st.contracts.length; i++) { var c = st.contracts[i]; if (c.platformId === platformId && c.status === '生效') return c; }
  return null;
}
function platStorefront(storeId, platformId) {
  var st = platformState();
  for (var i = 0; i < st.storefronts.length; i++) { var f = st.storefronts[i]; if (f.storeId === storeId && f.platformId === platformId) return f; }
  return null;
}
/* 存档恢复后调用（save.js 恢复行，规格见 SPLICE）：补齐字段、_day 对齐今天，
 * 未结批次保留原到期日，下一次日推进照常结算，不丢账、不重结。 */
function platformRestore() {
  var st = platformState();
  st._day = platDay();
  platExpireCampaignsBids(st, platDay()); // 读档时已过期的活动 / 竞价直接收尾，不靠日推进补
  platExpireNegotiations(st, platDay()); // 谈判桌放太久自动散场
  platSettleRebateDeals(platDay()); // 保量周期已结束的读档即结算，不丢账
  /* 自家入口维护不补扣读档前的日子：对齐到今天，下一天照常扣。 */
  if (st.ownChannel && st.ownChannel.status === '营业中' && st.ownChannel.lastChargedDay < platDay()) {
    st.ownChannel.lastChargedDay = platDay();
  }
  platRecomputeAll(st, platDay());
  return st;
}

/* ================= 谈判：体量分档定死公式（§3.1，不掷骰） ================= */
function platStoreCount() {
  try { if (GAME.sel && GAME.sel.storeCount) return GAME.sel.storeCount(); } catch (e) {}
  try { return GAME.state.stores.total || platStoreList().length; } catch (e) { return platStoreList().length; }
}
/* 近 30 天自有外卖单量：读 delivery 台账（签收单）近 30 天条数；delivery 未加载时 0。 */
function platOwn30() {
  var day = platDay(), n = 0;
  try {
    var d = GAME.state.delivery;
    if (d && Array.isArray(d.ledger)) d.ledger.forEach(function (e) { if (e && e.state === 'signed' && (day - e.day) < 30 && e.day <= day) n++; });
  } catch (e) {}
  return n;
}
function platTierIndex(platformId, opts) {
  opts = opts || {};
  var stores = (typeof opts.storeCount === 'number') ? opts.storeCount : platStoreCount();
  var vol = (typeof opts.own30 === 'number') ? opts.own30 : platOwn30();
  var sTier = stores >= PLAT_PARAMS.storeTierMin[0] ? 0 : stores >= PLAT_PARAMS.storeTierMin[1] ? 1 : 2;
  var vTier = vol >= PLAT_PARAMS.volTierMin[0] ? 0 : vol >= PLAT_PARAMS.volTierMin[1] ? 1 : 2;
  var idx = Math.min(sTier, vTier); // 筹码取较优一档：规模与单量任一过线即可谈到
  if (opts.activityLevel === '高') idx = Math.max(0, idx - 1); // 活动配合度主动换费率（§3.1）
  return idx;
}
function platCommissionFor(platformId, tierIdx, termMonths) {
  var base = (PLAT_PARAMS.tiers[platformId] || PLAT_PARAMS.tiers.meituan)[tierIdx];
  var adj = PLAT_PARAMS.termAdjPp[termMonths] || 0;
  return Math.round((base + adj) * 10) / 10;
}
/* 谈判桌预览：能谈到哪一档、下一档差多少，明码标价（商务话术，非系统解说）。 */
function platNegotiate(platformId, opts) {
  opts = opts || {};
  if (!PLAT_PROFILES[platformId]) return null;
  var term = opts.termMonths || PLAT_PARAMS.phase1TermMonths;
  var idx = platTierIndex(platformId, opts);
  var stores = (typeof opts.storeCount === 'number') ? opts.storeCount : platStoreCount();
  var nextHint = '';
  if (idx > 0) {
    var need = PLAT_PARAMS.storeTierMin[idx - 1] - stores;
    if (need > 0) nextHint = '再多 ' + need + ' 家店可谈 ' + PLAT_PARAMS.tierNames[idx - 1] + ' 档';
  }
  return {
    platformId: platformId, tier: PLAT_PARAMS.tierNames[idx], tierIdx: idx,
    commission: platCommissionFor(platformId, idx, term), techFee: platCommissionFor(platformId, idx, term) / 100,
    termMonths: term, settleDays: PLAT_PARAMS.settleDays[platformId],
    storeCount: stores, own30: (typeof opts.own30 === 'number') ? opts.own30 : platOwn30(), nextHint: nextHint,
  };
}

/* ================= 签约（一期：非独家、12 个月档） ================= */
function platSignContract(platformId, opts) {
  opts = opts || {};
  if (!PLAT_PROFILES[platformId]) return null;
  if (opts.exclusive) return null; // 独家三期，一期不开（§15）
  var st = platformState();
  if (platActiveContract(platformId)) return null; // 已有生效合同，不重复签
  var term = PLAT_PARAMS.phase1TermMonths; // 一期 12 个月档先行，其余期限档字段预留
  var nego = platNegotiate(platformId, opts);
  var day = platDay();
  st.seq++;
  var c = {
    id: 'PC' + st.seq, platformId: platformId, tier: nego.tier, tierIdx: nego.tierIdx,
    commission: nego.commission, techFee: nego.techFee, termMonths: term,
    signedDay: day, expireDay: day + term * 30, exclusive: false,
    minOrders: Math.round(opts.minOrders || 0), activityLevel: opts.activityLevel || '中',
    settleDays: PLAT_PARAMS.settleDays[platformId], settleDaysAdj: 0,
    status: '生效', renewHintDay: day + term * 30 - PLAT_PARAMS.renewHintDays, renewHinted: false,
    supportUntil: day + PLAT_PARAMS.newStoreSupportDays,
  };
  st.contracts.push(c);
  var ch = platChannel(platformId);
  if (ch) { ch.state = '已入驻'; ch.contractId = c.id; }
  /* 每店一家线上店（详细门店清单）；履约方式默认平台骑手，可逐店改自有骑手。 */
  platStoreList().forEach(function (s) {
    var old = platStorefront(s.id, platformId);
    if (old) { old.status = '营业中'; return; } // 解约 / 到期后重新入驻：旧线上店重新开门
    st.storefronts.push({
      storeId: s.id, platformId: platformId, score: PLAT_PARAMS.neutralScore, fulfill: PLAT_PARAMS.neutralScore,
      rating: PLAT_PARAMS.neutralRating, exposure: 1, promoSlot: null, dualPrice: false, dualPricePct: 0,
      fulfillMode: 'platform', overflow: '转平台骑手', status: '营业中', _hist: [],
    });
  });
  platRecomputeAll(st, day);
  platEvent(st, '签约', PLAT_PROFILES[platformId].name + ' 已入驻，' + c.tier + ' 档，技术服务费 ' + c.commission + '%，' + term + ' 个月');
  try { if (GAME._bump) GAME._bump(); if (GAME.emit) GAME.emit('platforms', { type: 'sign', contract: c }); } catch (e) {}
  return c;
}
function platSetFulfillMode(storeId, platformId, mode) {
  var f = platStorefront(storeId, platformId);
  if (!f || (mode !== 'platform' && mode !== 'self')) return false;
  f.fulfillMode = mode;
  return true;
}
/* ================= v2.19 四动作：发活动 / 竞价排名 / 双价 / 解约谈判 =================
 * 共同规矩：只对已签约（合同生效）平台可用；花钱一律走 GAME.mut.money.spend
 * （现金不足整笔拒绝、不落半账）；同一平台同时只挂一期活动、一个竞价（防连点
 * 叠加刷曝光）；拒绝返回 {ok:false, reason}，成功返回带 ok:true 的结果对象，
 * 界面据此 toast 并重渲染。状态都在 GAME.state.platforms（campaigns / bids /
 * channels.dualPricePct / contracts 字段），随存档走，旧档缺字段由
 * platformState 补齐。 */
function platFail(reason) { return { ok: false, reason: reason }; }
function platOnlineCount(platformId) {
  return platformState().storefronts.filter(function (f) { return f.platformId === platformId && f.status === '营业中'; }).length;
}
function platSpend(amount, why, bizType, id) {
  try {
    if (GAME.mut && GAME.mut.money && GAME.mut.money.spend) {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: bizType, id: id }, memo: why });
    }
  } catch (e) {}
  return false;
}
function platBumpEmit(type, payload) {
  try { if (GAME._bump) GAME._bump(); if (GAME.emit) GAME.emit('platforms', Object.assign({ type: type }, payload || {})); } catch (e) {}
}
/* 大事聚合门（与其它部门同一口径）：大额投入先报全公司那道门，
 * 满额须老板亲手拍板；被拦整笔零副作用，付钱失败回滚、付成确认。 */
function platMajorGate(opts, cost, what) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate('invest', cost, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost,
        reason: '老板那边还没核对清楚，' + what + '这笔钱先放一放，核对完再办。' };
    }
  }
  if (opts.founderConfirmed) {
    if (!opts.probe) { try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend('invest', cost); } catch (e) {} }
    return null;
  }
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (!fn) return null;
  var g = null;
  try { g = fn('invest', cost, opts.probe ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: 'invest', amountYuan: cost,
      reason: '老板那边还没核对清楚，' + what + '这笔钱先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'],
      majorKind: 'invest', amountYuan: cost, aggregated: !!g.aggregated,
      windowSumYuan: g.windowSumYuan, totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板') + '。确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) { try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend('invest', cost); } catch (e) {} }
  return null;
}
function platGateRollback(opts) { try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {} }
function platGateCommit(opts) { try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {} }
function platGateBlocked(gateBlock, cost) {
  var out = {};
  Object.keys(gateBlock).forEach(function (k) { out[k] = gateBlock[k]; });
  out.ok = false; out.cost = cost;
  return out;
}

/* ---- 活动：满减 / 免配送费，预算预付，期内曝光真实抬高，到期自动结束 ---- */
function platActiveCampaign(platformId, day) {
  var st = platformState();
  if (typeof day !== 'number') day = platDay();
  for (var i = 0; i < st.campaigns.length; i++) {
    var c = st.campaigns[i];
    if (c.platformId === platformId && c.status === '进行中' && day >= c.startDay && day <= c.endDay) return c;
  }
  return null;
}
/* v2.29 补贴分摊：商家承担比例（%）存在渠道上，活动开始时锁定进活动记录。
 * 投放预算（预付）与每单满减分摊是两笔钱：预算买的是活动位置与曝光，
 * 每单满减额按比例拆——商家那份从结算应收里扣、平台那份补进应收
 * （platRecordOrder），现金只在投放预算时出一次、结算只进净应收，不重复。 */
function platSubsidyShare(platformId) {
  var ch = platChannel(platformId);
  return ch && PLAT_PARAMS.subsidyShares.indexOf(ch.campaignSharePct) >= 0 ? ch.campaignSharePct : 100;
}
function platSetSubsidyShare(platformId, pct) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台设不了分摊。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再谈活动分摊。');
  pct = Math.round(+pct || 0);
  if (PLAT_PARAMS.subsidyShares.indexOf(pct) < 0) return platFail('满减分摊只能选商家担 100%、70%、50% 或 30%。');
  if (platActiveCampaign(platformId)) return platFail(PLAT_PROFILES[platformId].name + '活动正在跑，分摊比例等这期结束再改。');
  if (platSubsidyShare(platformId) === pct) return platFail('满减分摊已经是商家担 ' + pct + '% 了。');
  var ch = platChannel(platformId);
  if (ch) ch.campaignSharePct = pct;
  platEvent(platformState(), '活动分摊', PLAT_PROFILES[platformId].name + '下一期活动满减由商家担 ' + pct + '%、平台担 ' + (100 - pct) + '%');
  platBumpEmit('subsidyShare', { platformId: platformId, pct: pct });
  return { ok: true, merchantSharePct: pct, platformSharePct: 100 - pct };
}
function platCampaignCost(platformId, kind, merchantSharePct) {
  var def = PLAT_PARAMS.campaigns[kind];
  if (!def) return 0;
  var share = (typeof merchantSharePct === 'number' && PLAT_PARAMS.subsidyShares.indexOf(merchantSharePct) >= 0)
    ? merchantSharePct : platSubsidyShare(platformId);
  return Math.round(Math.max(1, platOnlineCount(platformId)) * def.costPerStoreDay * def.days * (PLAT_PARAMS.subsidyBudgetFactor[share] || 1));
}
function platCampaignFactor(platformId, day) {
  var c = platActiveCampaign(platformId, day);
  return c ? c.boost : 1;
}
function platSetCampaign(platformId, kind, opts) {
  opts = opts || {};
  var def = PLAT_PARAMS.campaigns[kind];
  if (!PLAT_PROFILES[platformId] || !def) return platFail('这期活动发不了，换一期试试。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再发活动。');
  if (platActiveCampaign(platformId)) return platFail(PLAT_PROFILES[platformId].name + '已经有一期活动在跑，等它结束再发下一期。');
  /* v2.47 大促专场报名门槛：履约分不够平台不给位置；30 天只报一期，
   * 免得天天大促把顾客养刁。 */
  if (kind === 'festival') {
    var fs = platformState().storefronts.filter(function (f) { return f.platformId === platformId && f.status === '营业中'; });
    var avg = fs.length ? fs.reduce(function (n, f) { return n + (f.score || 0); }, 0) / fs.length : 0;
    if (avg < def.minScore) return platFail(PLAT_PROFILES[platformId].name + '大促专场要履约分平均 ' + def.minScore + ' 分以上才给报名，我们现在 ' + Math.round(avg) + ' 分，先把出餐和准时做上去。');
    var lastFest = platformState().campaigns.filter(function (x) { return x.platformId === platformId && x.kind === 'festival'; }).slice(-1)[0];
    if (lastFest && platDay() - lastFest.startDay < def.cooldownDays) {
      return platFail('大促专场刚报过不久，' + platFmtDate(lastFest.startDay + def.cooldownDays) + '以后再报，免得顾客只等大促才下单。');
    }
  }
  var share = (typeof opts.merchantSharePct === 'number') ? Math.round(opts.merchantSharePct) : platSubsidyShare(platformId);
  if (PLAT_PARAMS.subsidyShares.indexOf(share) < 0) return platFail('满减分摊只能选商家担 100%、70%、50% 或 30%。');
  var st = platformState(), day = platDay();
  var cost = platCampaignCost(platformId, kind, share);
  /* 立项预算过大先过大事聚合门；被拦或付不出都不落账、不占序号。 */
  var gateBlock = platMajorGate(opts, cost, '发' + PLAT_PROFILES[platformId].name + '活动');
  if (gateBlock) return platGateBlocked(gateBlock, cost);
  var id = 'PCAM' + (st.seq + 1);
  if (!platSpend(cost, PLAT_PROFILES[platformId].name + '活动投放预算：' + def.label + ' ' + def.days + ' 天', 'platformCampaign', id)) {
    platGateRollback(opts);
    return platFail('现金不足，发这期活动投放预算要 ' + platMoney(cost) + '，先等门店回款。');
  }
  platGateCommit(opts);
  st.seq++;
  /* 复盘基线：立项前 7 天这家平台日均单量，活动后对照看增量。 */
  var baseOrders = st.orders.filter(function (o) { return o.platformId === platformId && (day - o.day) < 7 && o.day < day; }).length;
  var ch = platChannel(platformId);
  if (ch) ch.campaignSharePct = share;
  var c = {
    id: id, platformId: platformId, kind: kind, label: def.label,
    startDay: day, endDay: day + def.days - 1, days: def.days,
    cost: cost, boost: Math.round(def.boost * (PLAT_PARAMS.subsidyBoostFactor[share] || 1) * 1000) / 1000,
    merchantSharePct: share, platformSharePct: 100 - share,
    subsidyPerOrder: def.subsidyPerOrder, minAmount: def.minAmount,
    orders: 0, totalOrders: 0, newGuests: 0, subsidyMerchantTotal: 0, subsidyPlatformTotal: 0,
    revenueTotal: 0, netTotal: 0, foodTotal: 0, baselineDailyOrders: Math.round(baseOrders / 7 * 10) / 10,
    status: '进行中', endedDay: null,
  };
  st.campaigns.push(c);
  platRecomputeAll(st, day);
  platEvent(st, '发活动', PLAT_PROFILES[platformId].name + '「' + def.label + '」已上线，' + def.days + ' 天，投放预算 ' + platMoney(cost) + '，每单满减商家担 ' + share + '%');
  platBumpEmit('campaign', { campaign: c });
  return { ok: true, campaign: c, cost: cost, merchantSharePct: share };
}
function platEndCampaign(platformId) {
  var c = platActiveCampaign(platformId);
  if (!c) return platFail('现在没有在跑的活动。');
  var st = platformState(), day = platDay();
  c.status = '已结束'; c.endedDay = day;
  platRecomputeAll(st, day);
  platEvent(st, '活动结束', PLAT_PROFILES[platformId].name + '「' + c.label + '」提前结束，已投预算不退');
  platBumpEmit('campaignEnd', { campaign: c });
  return { ok: true, campaign: c };
}

/* ---- 竞价排名：出价买靠前位置，3 天逐日衰减（全效 → 2/3 → 1/3） ---- */
function platActiveBids(platformId, day) {
  var st = platformState();
  if (typeof day !== 'number') day = platDay();
  return st.bids.filter(function (b) {
    return b.platformId === platformId && b.status === '进行中' && day >= b.startDay && day <= b.endDay;
  });
}
function platActiveBid(platformId, day, slotId) {
  var list = platActiveBids(platformId, day);
  if (slotId) { for (var i = 0; i < list.length; i++) if ((list[i].slotId || 'legacy') === slotId) return list[i]; return null; }
  return list.length ? list[0] : null;
}
/* 多个流量位可同时中标，曝光增幅叠乘；每轮按自己的天数逐日衰减。 */
function platBidFactor(platformId, day) {
  if (typeof day !== 'number') day = platDay();
  var v = 1;
  platActiveBids(platformId, day).forEach(function (b) {
    var age = Math.max(0, day - b.startDay);
    v *= 1 + (b.boostExtra || 0) * Math.max(0, 1 - age / (b.days || PLAT_PARAMS.bidDays));
  });
  return v;
}
/* 同行出价：起价的 1.05–1.44 倍，按日/平台/位置确定性浮动（不掷骰，
 * 同一天同一位置同行价不变，输了当天不能换个价再探）。 */
function platSlotRivalBid(platformId, slotId, day) {
  var slot = PLAT_PARAMS.bidSlots[slotId];
  if (!slot) return 0;
  if (typeof day !== 'number') day = platDay();
  var seed = day * 31 + (platformId === 'eleme' ? 7 : 3) + (slotId === 'home' ? 13 : slotId === 'category' ? 5 : 1);
  return Math.round(slot.reserve * (1.05 + (seed % 40) / 100));
}
/* ---- 界面出价/要价输入校验（v2.30）：底层本来就收任意值，
 * 界面补数字输入框后先在这里验，验不过只提示、不出价不花钱。
 * 出价：整数元，流量位起价到最高价之间（与 platPlaceSlotBid
 * 同一范围）；要价：百分数，保留一位小数，要比现费率低
 * （与 platCommissionOffer 同一口径，穿底要价仍可出、平台
 * 态度变硬，不在这里拦）。空着、写了字、负数都算没填对。 */
function platParseBidInput(raw, slotId) {
  var slot = PLAT_PARAMS.bidSlots[slotId];
  if (!slot) return platFail('这个位置竞不了价。');
  var text = (raw == null ? '' : String(raw)).trim();
  if (!text) return platFail('先填个出价，「' + slot.label + '」起价 ' + platMoney(slot.reserve) + '，最高 ' + platMoney(PLAT_PARAMS.bidMax * 2) + '。');
  var amount = Number(text);
  if (!isFinite(amount) || amount <= 0) return platFail('出价要填个正数，「' + slot.label + '」起价 ' + platMoney(slot.reserve) + '，最高 ' + platMoney(PLAT_PARAMS.bidMax * 2) + '。');
  amount = Math.round(amount);
  if (amount < slot.reserve) return platFail('出价太低了，「' + slot.label + '」起价 ' + platMoney(slot.reserve) + '，填 ' + platMoney(slot.reserve) + ' 以上。');
  if (amount > PLAT_PARAMS.bidMax * 2) return platFail('出价太高了，「' + slot.label + '」最高出 ' + platMoney(PLAT_PARAMS.bidMax * 2) + '，别把钱砸过头。');
  return { ok: true, amount: amount };
}
function platParseAskInput(raw, commission) {
  var text = (raw == null ? '' : String(raw)).trim();
  if (!text) return platFail('先填个要价，要比现费率 ' + commission + '% 低，平台才肯接话。');
  var ask = Number(text);
  if (!isFinite(ask) || ask <= 0) return platFail('要价要填个正数，要比现费率 ' + commission + '% 低，比如 ' + Math.max(0.1, Math.round((commission - 0.5) * 10) / 10) + '%。');
  ask = Math.round(ask * 10) / 10;
  if (!(ask > 0)) return platFail('要价太低了，至少填 0.1%。');
  if (ask >= commission) return platFail('要价要比现费率 ' + commission + '% 低，平台才肯接话，现在填的是 ' + ask + '%。');
  return { ok: true, askPct: ask };
}
function platPlaceSlotBid(platformId, slotId, amount) {
  var slot = PLAT_PARAMS.bidSlots[slotId];
  if (!PLAT_PROFILES[platformId] || !slot) return platFail('这个位置竞不了价。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再竞价。');
  amount = Math.round(+amount || 0);
  if (amount < slot.reserve || amount > PLAT_PARAMS.bidMax * 2) {
    return platFail('「' + slot.label + '」起价 ' + platMoney(slot.reserve) + '，出价最高 ' + platMoney(PLAT_PARAMS.bidMax * 2) + '。');
  }
  if (platActiveBid(platformId, platDay(), slotId)) return platFail('「' + slot.label + '」已经在我们手里，等这轮到期再竞。');
  var st = platformState(), day = platDay();
  var lostToday = st.bids.some(function (b) { return b.platformId === platformId && b.slotId === slotId && b.status === '未中标' && b.startDay === day; });
  if (lostToday) return platFail('「' + slot.label + '」今天已经竞输过，明天再来。');
  var rivalBid = platSlotRivalBid(platformId, slotId, day);
  st.seq++;
  var id = 'PBID' + st.seq;
  if (amount <= rivalBid) {
    var lost = {
      id: id, platformId: platformId, slotId: slotId, slotLabel: slot.label, amount: amount, rivalBid: rivalBid,
      startDay: day, endDay: day, days: slot.days, boostExtra: 0, status: '未中标', endedDay: day, orders: 0, revenue: 0,
    };
    st.bids.push(lost);
    platEvent(st, '竞价未中', PLAT_PROFILES[platformId].name + '「' + slot.label + '」出价 ' + platMoney(amount) + '，同行出到 ' + platMoney(rivalBid) + '，位置归同行，没花钱');
    platBumpEmit('slotBid', { bid: lost, won: false });
    return { ok: true, won: false, bid: lost, rivalBid: rivalBid, cost: 0 };
  }
  if (!platSpend(amount, PLAT_PROFILES[platformId].name + '流量位竞价：' + slot.label + ' ' + slot.days + ' 天', 'platformSlotBid', id)) {
    return platFail('现金不足，中标要付 ' + platMoney(amount) + '，先等门店回款。');
  }
  var boostExtra = Math.min(PLAT_PARAMS.bidSlotBoostCap, slot.boost + Math.min(0.08, (amount - rivalBid) / rivalBid * 0.06));
  var b = {
    id: id, platformId: platformId, slotId: slotId, slotLabel: slot.label, amount: amount, rivalBid: rivalBid,
    startDay: day, endDay: day + slot.days - 1, days: slot.days,
    boostExtra: Math.round(boostExtra * 1000) / 1000, status: '进行中', endedDay: null, orders: 0, revenue: 0,
  };
  st.bids.push(b);
  platRecomputeAll(st, day);
  platEvent(st, '竞价中标', PLAT_PROFILES[platformId].name + '「' + slot.label + '」出价 ' + platMoney(amount) + ' 压过同行 ' + platMoney(rivalBid) + '，靠前 ' + slot.days + ' 天');
  platBumpEmit('slotBid', { bid: b, won: true });
  return { ok: true, won: true, bid: b, rivalBid: rivalBid, cost: amount };
}
function platPlaceBid(platformId, amount) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台竞不了价。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再竞价。');
  amount = Math.round(+amount || 0);
  if (amount < PLAT_PARAMS.bidMin || amount > PLAT_PARAMS.bidMax) {
    return platFail('出价要在 ' + platMoney(PLAT_PARAMS.bidMin) + ' 到 ' + platMoney(PLAT_PARAMS.bidMax) + ' 之间。');
  }
  if (platActiveBid(platformId, platDay(), 'legacy')) return platFail(PLAT_PROFILES[platformId].name + '的排名还在生效，等这轮结束再出价。');
  var st = platformState(), day = platDay();
  st.seq++;
  var id = 'PBID' + st.seq;
  if (!platSpend(amount, PLAT_PROFILES[platformId].name + '竞价排名 ' + PLAT_PARAMS.bidDays + ' 天', 'platformBid', id)) {
    return platFail('现金不足，这轮竞价要 ' + platMoney(amount) + '，先等门店回款。');
  }
  var b = {
    id: id, platformId: platformId, slotId: 'legacy', slotLabel: '竞价排名', amount: amount, rivalBid: null,
    startDay: day, endDay: day + PLAT_PARAMS.bidDays - 1, days: PLAT_PARAMS.bidDays,
    boostExtra: Math.min(PLAT_PARAMS.bidBoostMax, amount * PLAT_PARAMS.bidBoostPerYuan),
    status: '进行中', endedDay: null, orders: 0, revenue: 0,
  };
  st.bids.push(b);
  platRecomputeAll(st, day);
  platEvent(st, '竞价排名', PLAT_PROFILES[platformId].name + '出价 ' + platMoney(amount) + '，排名靠前 ' + PLAT_PARAMS.bidDays + ' 天，逐日变弱');
  platBumpEmit('bid', { bid: b });
  return { ok: true, bid: b, cost: amount };
}

/* ---- 双价：外卖价比堂食价高 0% / 5% / 10%。
 * 权衡是真的：档位越高，每单应收同比例抬高（platRecordOrder 按档位加价，
 * 食材成本仍按堂食价算），但曝光按 ×1 / ×0.94 / ×0.88 打折，分到这家平台
 * 的单量随之变少。改档不花钱，同一档位重复点直接拒绝。 ---- */
function platDualPricePct(platformId) {
  var ch = platChannel(platformId);
  return ch && typeof ch.dualPricePct === 'number' ? ch.dualPricePct : 0;
}
function platDualPriceFactor(platformId) {
  var f = PLAT_PARAMS.dualPriceExposure[platDualPricePct(platformId)];
  return typeof f === 'number' ? f : 1;
}
function platSetDualPrice(platformId, pct) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台设不了价。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再定外卖价。');
  pct = Math.round(+pct || 0);
  if (PLAT_PARAMS.dualPriceSteps.indexOf(pct) < 0) return platFail('外卖价只能选与堂食同价、高 5% 或高 10%。');
  if (platDualPricePct(platformId) === pct) return platFail('外卖价已经是这一档了。');
  var st = platformState(), day = platDay();
  var ch = platChannel(platformId);
  if (ch) ch.dualPricePct = pct;
  st.storefronts.forEach(function (f) {
    if (f.platformId !== platformId) return;
    f.dualPricePct = pct; f.dualPrice = pct > 0;
  });
  platRecomputeAll(st, day);
  platEvent(st, '外卖定价', PLAT_PROFILES[platformId].name + '外卖价改为' + (pct ? '比堂食高 ' + pct + '%' : '与堂食同价'));
  platBumpEmit('dualPrice', { platformId: platformId, pct: pct });
  return { ok: true, pct: pct };
}

/* ---- 提前解约：违约金 = 剩余整月数 × 营业中线上店数 × ¥400/店/月。
 * 付清才解约：合同终止、线上店下线、活动与竞价一并停（已投预算不退），
 * 未结款项仍按原账期到账；现金不够付违约金则合同照旧。 ---- */
function platTerminatePenalty(platformId) {
  var c = platActiveContract(platformId);
  if (!c) return 0;
  var remainMonths = Math.max(1, Math.ceil((c.expireDay - platDay()) / 30));
  return remainMonths * Math.max(1, platOnlineCount(platformId)) * PLAT_PARAMS.terminatePerStoreMonth;
}
function platTerminate(platformId) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台解不了约。');
  var c = platActiveContract(platformId);
  if (!c) return platFail('和' + PLAT_PROFILES[platformId].name + '没有生效中的合同，不用解约。');
  var st = platformState(), day = platDay();
  var penalty = platTerminatePenalty(platformId);
  if (!platSpend(penalty, PLAT_PROFILES[platformId].name + '提前解约违约金', 'platformTerminate', c.id)) {
    return platFail('现金不足，违约金要 ' + platMoney(penalty) + '，付清才能解约，合同照旧。');
  }
  c.status = '已解约'; c.terminatedDay = day; c.terminatePenalty = penalty;
  var ch = platChannel(platformId);
  if (ch) { ch.state = '未入驻'; ch.contractId = null; ch.dualPricePct = 0; ch.campaignSharePct = 100; ch.dispatchTier = 'standard'; }
  st.negotiations.forEach(function (n) { if (n.platformId === platformId && (n.status === '谈判中' || n.status === '待确认')) { n.status = '已结束'; n.endedDay = day; } });
  platVoidRebateDeals(platformId, day, '解约');
  platStopFoodSeal(st, platformId);
  st.storefronts.forEach(function (f) {
    if (f.platformId !== platformId) return;
    f.status = '已下线'; f.exposure = 0; f.dualPricePct = 0; f.dualPrice = false;
  });
  st.campaigns.forEach(function (x) { if (x.platformId === platformId && x.status === '进行中') { x.status = '已结束'; x.endedDay = day; } });
  st.bids.forEach(function (x) { if (x.platformId === platformId && x.status === '进行中') { x.status = '已结束'; x.endedDay = day; } });
  platEvent(st, '提前解约', '与' + PLAT_PROFILES[platformId].name + '解约，付违约金 ' + platMoney(penalty) + '，线上店已下线，未结款项仍按原账期结清');
  platBumpEmit('terminate', { contract: c, penalty: penalty });
  return { ok: true, contract: c, penalty: penalty };
}

/* ---- 谈抽成下调：商务费用 ¥3,000/次，30 天内只谈一次，不掷骰——
 * 体量已够更高档位，或近 30 天这家平台单量 ≥200 单，谈成降 0.4 个百分点
 * （下限为 A 档 12 个月价再低 0.4）；筹码不够则费用照付、费率不动。 ---- */
function platRenegotiate(platformId) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台谈不了。');
  var c = platActiveContract(platformId);
  if (!c) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻。');
  if (platActiveNegotiation(platformId)) return platFail('已经在和' + PLAT_PROFILES[platformId].name + '谈抽成了，先把这一桌谈完。');
  var st = platformState(), day = platDay();
  if (typeof c.renegNextDay === 'number' && day < c.renegNextDay) {
    return platFail('刚谈过不久，' + platFmtDate(c.renegNextDay) + '以后再谈，免得惹人烦。');
  }
  var floor = Math.round((platCommissionFor(platformId, 0, PLAT_PARAMS.phase1TermMonths) - PLAT_PARAMS.renegStepPp) * 10) / 10;
  if (c.commission <= floor) return platFail('技术服务费已经谈到 ' + c.commission + '%，再往下平台不肯了。');
  if (!platSpend(PLAT_PARAMS.renegFee, PLAT_PROFILES[platformId].name + '谈抽成商务费用', 'platformRenegotiate', c.id)) {
    return platFail('现金不足，谈这一趟要 ' + platMoney(PLAT_PARAMS.renegFee) + ' 商务费用。');
  }
  c.renegNextDay = day + PLAT_PARAMS.renegCooldownDays;
  var vol30 = st.orders.filter(function (o) { return o.platformId === platformId && (day - o.day) < 30 && o.day <= day; }).length;
  var tierNow = platTierIndex(platformId, {});
  var success = tierNow < c.tierIdx || vol30 >= PLAT_PARAMS.renegVol30Min;
  if (!success) {
    platEvent(st, '谈抽成', '和' + PLAT_PROFILES[platformId].name + '谈抽成没谈下来，费率还是 ' + c.commission + '%，商务费用 ' + platMoney(PLAT_PARAMS.renegFee) + ' 已花');
    platBumpEmit('renegotiate', { contract: c, success: false });
    return { ok: true, success: false, commission: c.commission, fee: PLAT_PARAMS.renegFee, vol30: vol30 };
  }
  var before = c.commission;
  c.commission = Math.max(floor, Math.round((c.commission - PLAT_PARAMS.renegStepPp) * 10) / 10);
  c.techFee = c.commission / 100;
  if (tierNow < c.tierIdx) { c.tierIdx = tierNow; c.tier = PLAT_PARAMS.tierNames[tierNow]; }
  platEvent(st, '谈抽成', '和' + PLAT_PROFILES[platformId].name + '谈成，技术服务费 ' + before + '% → ' + c.commission + '%');
  platBumpEmit('renegotiate', { contract: c, success: true });
  return { ok: true, success: true, commission: c.commission, fee: PLAT_PARAMS.renegFee, vol30: vol30 };
}

/* ================= v2.29 抽成多轮谈判 =================
 * 开谈付商务费，之后每轮出价（我方要价 askPct）平台按筹码逐轮让步回价
 * （counterPct），让步有底线（A 档 12 个月价再低 0.8 个百分点）不穿底；
 * 要价不低于平台回价即当场按要价签，要价更低就等下一轮或接受回价。
 * 签下后合同 commission/techFee 立即改，后续每单技术服务费与实际抽佣
 * 都按新费率走。谈成/谈崩冷却 30 天、放弃 7 天，与一口价谈抽成共用
 * renegNextDay 冷却，防两头谈。筹码：近 30 天平台单量、体量档位提升、
 * 线上店平均履约分、近 7 天准时率、在跑活动/竞价（配合度）。 */
function platCommissionFloor(platformId) {
  return Math.round((platCommissionFor(platformId, 0, PLAT_PARAMS.phase1TermMonths) - PLAT_PARAMS.negotiation.floorBelowAPp) * 10) / 10;
}
function platActiveNegotiation(platformId) {
  var st = platformState();
  for (var i = st.negotiations.length - 1; i >= 0; i--) {
    var n = st.negotiations[i];
    if (n.platformId === platformId && (n.status === '谈判中' || n.status === '待确认')) return n;
  }
  return null;
}
function platNegotiationLeverage(platformId) {
  var st = platformState(), day = platDay(), c = platActiveContract(platformId);
  var vol30 = st.orders.filter(function (o) { return o.platformId === platformId && (day - o.day) < 30 && o.day <= day; }).length;
  var points = 0, basis = [];
  if (vol30 >= 800) { points += 2; basis.push('近 30 天 ' + vol30 + ' 单，单量够大'); }
  else if (vol30 >= PLAT_PARAMS.renegVol30Min) { points += 1; basis.push('近 30 天 ' + vol30 + ' 单'); }
  if (c && platTierIndex(platformId, {}) < c.tierIdx) { points += 2; basis.push('门店体量已够更高档位'); }
  var fs = st.storefronts.filter(function (f) { return f.platformId === platformId && f.status === '营业中'; });
  var avgScore = fs.length ? fs.reduce(function (n, f) { return n + (f.score || 0); }, 0) / fs.length : 0;
  if (avgScore >= 85) { points += 1; basis.push('履约分平均 ' + Math.round(avgScore)); }
  var info = platDispatchInfo(platformId);
  if (info.sample >= 20 && info.onTimeRate != null && info.onTimeRate >= 0.96) { points += 1; basis.push('准时率 ' + Math.round(info.onTimeRate * 100) + '%'); }
  if (platActiveCampaign(platformId, day) || platActiveBid(platformId, day)) { points += 1; basis.push('活动与竞价都在配合投放'); }
  return { points: points, vol30: vol30, avgScore: Math.round(avgScore * 10) / 10, basis: basis };
}
function platStartCommissionNegotiation(platformId) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台谈不了。');
  var c = platActiveContract(platformId);
  if (!c) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻。');
  var st = platformState(), day = platDay();
  if (platActiveNegotiation(platformId)) return platFail('已经在和' + PLAT_PROFILES[platformId].name + '谈了，先把这一桌谈完。');
  if (typeof c.renegNextDay === 'number' && day < c.renegNextDay) return platFail('刚谈过不久，' + platFmtDate(c.renegNextDay) + '以后再谈，免得惹人烦。');
  var floor = platCommissionFloor(platformId);
  if (c.commission <= floor) return platFail('技术服务费已经谈到 ' + c.commission + '%，再往下平台不肯了。');
  st.seq++;
  var id = 'PNEG' + st.seq;
  if (!platSpend(PLAT_PARAMS.negotiation.sessionFee, PLAT_PROFILES[platformId].name + '谈抽成商务费用', 'platformNegotiation', id)) {
    return platFail('现金不足，开这一桌要 ' + platMoney(PLAT_PARAMS.negotiation.sessionFee) + ' 商务费用。');
  }
  var lev = platNegotiationLeverage(platformId);
  var n = {
    id: id, platformId: platformId, contractId: c.id, status: '谈判中',
    startDay: day, expiresDay: day + PLAT_PARAMS.negotiation.validDays, endedDay: null,
    startCommission: c.commission, counterPct: c.commission, floorPct: floor,
    rounds: [], roundsLeft: PLAT_PARAMS.negotiation.maxRounds,
    leverage: lev.points, leverageBasis: lev.basis, feePaid: PLAT_PARAMS.negotiation.sessionFee,
  };
  st.negotiations.push(n);
  platEvent(st, '谈抽成', '和' + PLAT_PROFILES[platformId].name + '开谈抽成，现费率 ' + c.commission + '%' + (lev.basis.length ? '，筹码：' + lev.basis.join('、') : '，手里筹码不多'));
  platBumpEmit('negotiationStart', { negotiation: n });
  return { ok: true, negotiation: n, commission: c.commission, roundsLeft: n.roundsLeft, leverage: lev };
}
function platCloseNegotiation(n, status, cooldownDays) {
  var day = platDay(), c = platActiveContract(n.platformId);
  n.status = status; n.endedDay = day;
  if (c) c.renegNextDay = day + cooldownDays;
}
function platApplyCommission(platformId, pct) {
  var c = platActiveContract(platformId);
  if (!c) return null;
  var before = c.commission;
  c.commission = Math.round(pct * 10) / 10;
  c.techFee = c.commission / 100;
  return before;
}
function platCommissionOffer(platformId, askPct) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台谈不了。');
  var c = platActiveContract(platformId);
  var n = platActiveNegotiation(platformId);
  if (!c || !n) return platFail('还没开谈，先约' + PLAT_PROFILES[platformId].name + '坐下来谈。');
  if (n.status !== '谈判中' || n.roundsLeft <= 0) return platFail('这一桌的轮次用完了，接受平台回价或散场。');
  askPct = Math.round((+askPct || 0) * 10) / 10;
  if (!(askPct > 0) || askPct >= c.commission) return platFail('要价要比现费率 ' + c.commission + '% 低，平台才肯接话。');
  var day = platDay();
  var fee = n.rounds.length ? PLAT_PARAMS.negotiation.roundFee : 0; // 开谈费已含第一轮
  if (fee && !platSpend(fee, PLAT_PROFILES[platformId].name + '谈抽成商务费用（续谈）', 'platformNegotiation', n.id)) {
    return platFail('现金不足，续谈这一轮要 ' + platMoney(fee) + ' 商务费用。');
  }
  n.feePaid += fee;
  var lev = platNegotiationLeverage(platformId);
  n.leverage = lev.points; n.leverageBasis = lev.basis;
  var concession = Math.min(0.3, 0.1 + lev.points * 0.05);
  if (c.commission - askPct <= 0.4) concession += 0.05; // 要价克制，平台多让一点
  if (askPct < n.floorPct) concession = concession / 2; // 要价穿底，平台态度变硬
  /* 回价向下取到 0.1 个百分点：让步再小也至少真降 0.1，不被四舍五入吃掉。 */
  var counter = Math.max(n.floorPct, Math.floor((n.counterPct - concession) * 10 + 1e-9) / 10);
  n.counterPct = counter;
  n.rounds.push({ day: day, askPct: askPct, counterPct: counter, fee: fee });
  n.roundsLeft--;
  if (askPct >= counter) {
    var before = platApplyCommission(platformId, askPct);
    platCloseNegotiation(n, '已谈成', PLAT_PARAMS.negotiation.cooldownDays);
    platEvent(platformState(), '谈抽成', '和' + PLAT_PROFILES[platformId].name + '谈成，技术服务费 ' + before + '% → ' + c.commission + '%');
    platBumpEmit('negotiationDeal', { negotiation: n, commission: c.commission });
    return { ok: true, deal: true, commission: c.commission, counterPct: counter, roundsLeft: n.roundsLeft, fee: fee, negotiation: n };
  }
  if (n.roundsLeft <= 0) n.status = '待确认';
  platEvent(platformState(), '谈抽成', '向' + PLAT_PROFILES[platformId].name + '要价 ' + askPct + '%，平台回价 ' + counter + '%' + (n.roundsLeft > 0 ? '，还能谈 ' + n.roundsLeft + ' 轮' : '，轮次用完'));
  platBumpEmit('negotiationOffer', { negotiation: n, counterPct: counter });
  return { ok: true, deal: false, commission: c.commission, counterPct: counter, roundsLeft: n.roundsLeft, fee: fee, leverage: lev, negotiation: n };
}
function platAcceptCommissionOffer(platformId) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台谈不了。');
  var c = platActiveContract(platformId);
  var n = platActiveNegotiation(platformId);
  if (!c || !n) return platFail('现在没有可接受的回价。');
  if (!n.rounds.length || n.counterPct >= c.commission) return platFail('平台还没让步，先出个价再说。');
  var before = platApplyCommission(platformId, n.counterPct);
  platCloseNegotiation(n, '已谈成', PLAT_PARAMS.negotiation.cooldownDays);
  platEvent(platformState(), '谈抽成', '接受' + PLAT_PROFILES[platformId].name + '回价，技术服务费 ' + before + '% → ' + c.commission + '%');
  platBumpEmit('negotiationDeal', { negotiation: n, commission: c.commission });
  return { ok: true, deal: true, commission: c.commission, negotiation: n };
}
function platAbandonCommissionNegotiation(platformId) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台谈不了。');
  var n = platActiveNegotiation(platformId);
  if (!n) return platFail('现在没有在谈的抽成。');
  platCloseNegotiation(n, '已放弃', PLAT_PARAMS.negotiation.abandonCooldownDays);
  platEvent(platformState(), '谈抽成', '和' + PLAT_PROFILES[platformId].name + '这一桌先散了，费率不变，商务费用已花');
  platBumpEmit('negotiationAbandon', { negotiation: n });
  return { ok: true, negotiation: n };
}
function platExpireNegotiations(st, day) {
  st.negotiations.forEach(function (n) {
    if ((n.status === '谈判中' || n.status === '待确认') && day > n.expiresDay) {
      n.status = '已散场'; n.endedDay = n.expiresDay;
      var c = platActiveContract(n.platformId);
      if (c) c.renegNextDay = Math.max(c.renegNextDay || 0, day + PLAT_PARAMS.negotiation.abandonCooldownDays);
      platEvent(st, '谈抽成', '和' + (PLAT_PROFILES[n.platformId] ? PLAT_PROFILES[n.platformId].name : n.platformId) + '的谈判放太久散场了，费率不变');
    }
  });
}

/* ================= v2.29 骑手调度与准时率 =================
 * 档位存在渠道上：拼单省钱但慢、优先/专送每单加费。调度费逐单进结算
 * （dispatchFee，拼单为负数返还），准时与否按档位基线扣距离/高峰/出餐
 * 慢确定性演算，落进履约样本影响履约分、评分与曝光，也影响差评概率。 */
function platDispatchTier(platformId) {
  var ch = platChannel(platformId);
  return ch && PLAT_PARAMS.dispatchTiers[ch.dispatchTier] ? ch.dispatchTier : 'standard';
}
function platDispatchInfo(platformId) {
  var st = platformState(), day = platDay();
  var recent = st.orders.filter(function (o) { return o.platformId === platformId && (day - o.day) < 7 && o.day <= day && typeof o.onTime === 'boolean'; });
  var on = recent.filter(function (o) { return o.onTime; }).length;
  var tier = PLAT_PARAMS.dispatchTiers[platDispatchTier(platformId)];
  return {
    tier: tier.id, label: tier.label, feePerOrder: tier.feePerOrder,
    expectedOnTimeRate: tier.onTimeBase, exposureFactor: tier.exposureFactor,
    sample: recent.length, onTimeRate: recent.length ? Math.round(on / recent.length * 1000) / 1000 : null,
  };
}
function platSetDispatchTier(platformId, tierId) {
  if (!PLAT_PROFILES[platformId] || !PLAT_PARAMS.dispatchTiers[tierId]) return platFail('这个调度档位选不了。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再调骑手。');
  if (platDispatchTier(platformId) === tierId) return platFail('骑手已经是「' + PLAT_PARAMS.dispatchTiers[tierId].label + '」了。');
  var ch = platChannel(platformId), day = platDay();
  if (ch && ch.dispatchChangedDay === day) return platFail('骑手调度今天已经调过一次，明天再改，免得骑手们无所适从。');
  if (ch) { ch.dispatchTier = tierId; ch.dispatchChangedDay = day; }
  var st = platformState();
  platRecomputeAll(st, day);
  var t = PLAT_PARAMS.dispatchTiers[tierId];
  platEvent(st, '骑手调度', PLAT_PROFILES[platformId].name + '改为「' + t.label + '」' + (t.feePerOrder > 0 ? '，每单加 ' + platMoney(t.feePerOrder) + ' 从结算扣' : t.feePerOrder < 0 ? '，每单省 ' + platMoney(-t.feePerOrder) : ''));
  platBumpEmit('dispatchTier', { platformId: platformId, tier: tierId });
  return { ok: true, tier: tierId, label: t.label, feePerOrder: t.feePerOrder, expectedOnTimeRate: t.onTimeBase };
}
function platOnTimeRateFor(platformId, distKm, cookMin) {
  var tier = PLAT_PARAMS.dispatchTiers[platDispatchTier(platformId)];
  var rate = tier.onTimeBase;
  rate -= Math.max(0, (distKm || 0) - 3) * 0.01; // 远单更容易迟到
  var min = platNow().min, hour = Math.floor(min / 60) % 24;
  if ((hour >= 11 && hour < 13) || (hour >= 17 && hour < 20)) rate -= 0.04; // 饭点高峰
  if (typeof cookMin === 'number' && cookMin > 12) rate -= 0.05; // 出餐慢连带迟到
  return Math.round(platClamp(rate, 0.70, 0.99) * 1000) / 1000;
}

/* ================= v2.29 差评与申诉 =================
 * 差评随平台单留档（reviews）：原因、订单实情（是否准时/出餐分钟/距离）
 * 都记下，申诉时按实情与举证材料算证据分，够分才移除；移除后履约样本
 * 里的差评标记一并去掉，履约分、门店评分与曝光真实回升。申诉举证花钱，
 * 每条最多两次、间隔 7 天，输了差评还在。 */
var PLAT_REVIEW_TEXT = {
  '配送超时': '等了好久才送到，菜都凉了。',
  '出餐太慢': '下单半天没出餐，饿过头了。',
  '口味不合': '味道不合口味，不会再点了。',
  '恶意差评': '没吃就给一星，还留言要商家私下转账才删。',
};
var PLAT_APPEAL_GROUNDS = { '配送超时': '配送记录', '出餐太慢': '出餐记录', '口味不合': '餐品照片', '恶意差评': '聊天记录' };
function platBadReviews(platformId, includeRemoved) {
  return platformState().reviews.filter(function (r) {
    return (!platformId || r.platformId === platformId) && (includeRemoved || r.status !== '已移除');
  });
}
function platAppealEvidence(review, grounds) {
  var basis = [], score = 30;
  if (!review) return { score: 0, chance: 0, basis: basis };
  if (review.reason === '配送超时') {
    if (review.onTime) { score = 70; basis.push('这单其实准时送达，配送记录对得上'); }
    else { score = 20; basis.push('这单确实送晚了'); }
  } else if (review.reason === '出餐太慢') {
    if (typeof review.cookMin === 'number' && review.cookMin <= 10) { score = 65; basis.push('出餐只用了 ' + review.cookMin + ' 分钟'); }
    else { score = 20; basis.push('出餐确实慢了'); }
  } else if (review.reason === '恶意差评') {
    score = review.onTime ? 60 : 45; basis.push('留言索要私下转账才删评');
  } else {
    score = 30; basis.push('口味是主观感受，平台一般不删');
  }
  var want = PLAT_APPEAL_GROUNDS[review.reason];
  if (grounds && grounds === want) { score += 15; basis.push('附上了' + want); }
  else if (grounds) basis.push('附的材料和差评原因对不上');
  var f = platStorefront(review.storeId, review.platformId);
  if (f && f.score >= 85) { score += 5; basis.push('这家店平时履约分 ' + Math.round(f.score)); }
  score = Math.round(platClamp(score, 5, 95));
  return { score: score, chance: score / 100, basis: basis, recommendedGrounds: want || '配送记录' };
}
function platAppealReview(reviewId, opts) {
  opts = opts || {};
  var st = platformState(), day = platDay(), review = null;
  for (var i = 0; i < st.reviews.length; i++) if (st.reviews[i].id === reviewId) review = st.reviews[i];
  if (!review) return platFail('找不到这条差评。');
  if (review.status === '已移除') return platFail('这条差评已经移除了。');
  if ((review.appealCount || 0) >= PLAT_PARAMS.appeal.maxAttempts) return platFail('这条差评已经申诉过 ' + PLAT_PARAMS.appeal.maxAttempts + ' 次，平台不再受理。');
  if (typeof review.appealNextDay === 'number' && day < review.appealNextDay) return platFail('刚申诉过，' + platFmtDate(review.appealNextDay) + '以后再申诉。');
  var grounds = opts.grounds || PLAT_APPEAL_GROUNDS[review.reason] || '配送记录';
  var evd = platAppealEvidence(review, grounds);
  if (!platSpend(PLAT_PARAMS.appeal.fee, '差评申诉举证费用', 'platformAppeal', review.id)) {
    return platFail('现金不足，申诉举证要 ' + platMoney(PLAT_PARAMS.appeal.fee) + '。');
  }
  review.appealCount = (review.appealCount || 0) + 1;
  review.lastGrounds = grounds;
  review.lastEvidence = evd.score;
  var success = evd.score >= PLAT_PARAMS.appeal.successEvidence;
  if (success) {
    review.status = '已移除'; review.removedDay = day;
    var f = platStorefront(review.storeId, review.platformId);
    if (f) {
      f._hist.forEach(function (h) { if (h.orderId === review.orderId) { h.bad = false; h.rating = null; h.reviewId = null; } });
    }
    st.orders.forEach(function (o) { if (o.id === review.orderId) { o.rating = null; o.badReviewId = null; o.reviewRemoved = true; } });
    platRecomputeAll(st, day);
    platEvent(st, '差评申诉', '申诉成功，差评已移除（' + evd.basis.join('；') + '），举证费 ' + platMoney(PLAT_PARAMS.appeal.fee) + ' 已花');
  } else {
    review.status = '申诉未过';
    review.appealNextDay = day + PLAT_PARAMS.appeal.cooldownDays;
    platEvent(st, '差评申诉', '申诉没通过，差评还在（' + evd.basis.join('；') + '），举证费 ' + platMoney(PLAT_PARAMS.appeal.fee) + ' 已花');
  }
  platBumpEmit('appeal', { review: review, success: success });
  return { ok: true, success: success, review: review, evidence: evd.score, chance: evd.chance, basis: evd.basis, fee: PLAT_PARAMS.appeal.fee };
}

/* ================= v3.11 评分曝光 / 出餐预警 / 差评回复 / 食安封签 / 活动复盘 =================
 * 评分只读近 7 天真实样本（差评、超时、出餐时长都在样本里），曝光
 * 仍只从 f.exposure 一处进外卖单量与渠道分流、总系数封顶不变；
 * 回复与封签只改变差评样本本身，不另乘曝光、不碰堂食来客与口碑。 */
function platShopOps() { return platCleanShopOps(platformState()); }
function platFoodSealInfo(platformId) {
  if (!PLAT_PROFILES[platformId]) return null;
  var s = platShopOps().seals[platformId] || null;
  var day = platDay();
  var active = !!(s && s.status === '生效' && s.untilDay != null && day <= s.untilDay && platActiveContract(platformId));
  return {
    platformId: platformId, active: active,
    status: active ? '生效' : (s ? s.status : '未启用'),
    startDay: s ? s.startDay : null, untilDay: s ? s.untilDay : null,
    paidTotal: s ? s.paidTotal : 0,
    days: PLAT_PARAMS.foodSeal.days,
    cost: Math.max(1, platOnlineCount(platformId)) * PLAT_PARAMS.foodSeal.costPerStoreDay * PLAT_PARAMS.foodSeal.days,
  };
}
function platFoodSealActive(platformId) { var i = platFoodSealInfo(platformId); return !!(i && i.active); }
function platStopFoodSeal(st, platformId) {
  var s = st.shopOps && st.shopOps.seals ? st.shopOps.seals[platformId] : null;
  if (s && s.status === '生效') s.status = '已停';
}
function platSetFoodSeal(platformId, opts) {
  opts = (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台贴不了封签。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再贴封签。');
  var info = platFoodSealInfo(platformId);
  if (info.active) return platFail(PLAT_PROFILES[platformId].name + '的餐盒已经贴着食安封签，贴到' + platFmtDate(info.untilDay) + '。');
  var cost = info.cost;
  var gateBlock = platMajorGate(opts, cost, '给' + PLAT_PROFILES[platformId].name + '餐盒贴食安封签');
  if (gateBlock) return platGateBlocked(gateBlock, cost);
  if (!platSpend(cost, PLAT_PROFILES[platformId].name + '食安封签 ' + PLAT_PARAMS.foodSeal.days + ' 天', 'platformFoodSeal', platformId)) {
    platGateRollback(opts);
    return platFail('现金不足，贴 ' + PLAT_PARAMS.foodSeal.days + ' 天食安封签要 ' + platMoney(cost) + '，先等门店回款。');
  }
  platGateCommit(opts);
  var st = platformState(), day = platDay();
  var prev = st.shopOps.seals[platformId];
  st.shopOps.seals[platformId] = {
    status: '生效', startDay: day, untilDay: day + PLAT_PARAMS.foodSeal.days - 1,
    paidTotal: (prev ? prev.paidTotal : 0) + cost,
  };
  platEvent(st, '食安封签', PLAT_PROFILES[platformId].name + '餐盒贴上食安封签，贴到' + platFmtDate(day + PLAT_PARAMS.foodSeal.days - 1) + '，花了 ' + platMoney(cost) + '，客人拆封前能看出餐盒没被打开过');
  platBumpEmit('foodSeal', { platformId: platformId, cost: cost });
  return { ok: true, cost: cost, info: platFoodSealInfo(platformId) };
}
/* 差评回复：店长亲自回话并附安抚券，客人把星级抬一星（最高三星），
 * 差评条目与履约样本里的差评标记都还在，申诉通道照旧；每条只回一次。 */
function platReplyReview(reviewId) {
  var st = platformState(), day = platDay(), review = null;
  for (var i = 0; i < st.reviews.length; i++) if (st.reviews[i].id === reviewId) review = st.reviews[i];
  if (!review) return platFail('找不到这条差评。');
  if (review.status === '已移除') return platFail('这条差评已经移除了，不用再回。');
  if (typeof review.repliedDay === 'number') return platFail('这条差评已经回过了，' + platFmtDate(review.repliedDay) + '回的。');
  if (!platSpend(PLAT_PARAMS.replyCoupon, '差评回复安抚券', 'platformReviewReply', review.id)) {
    return platFail('现金不足，回这条差评附的安抚券要 ' + platMoney(PLAT_PARAMS.replyCoupon) + '。');
  }
  review.repliedDay = day;
  review.replyText = '很抱歉让您久等了，我们已经把这单的问题记下来整改，附上一张安抚券，下次请您再给我们一次机会。';
  var f = platStorefront(review.storeId, review.platformId);
  if (f) {
    f._hist.forEach(function (h) {
      if (h.orderId === review.orderId && typeof h.rating === 'number' && h.rating < 3) {
        h.rating = Math.min(3, h.rating + 1);
      }
    });
    f.score = platComputeScore(f, day); f.fulfill = f.score;
    platStorefrontStats(f, day);
    f.exposure = platExposureOf(f, day);
  }
  var ops = platShopOps();
  ops.replies++; ops.replyCouponPaid += PLAT_PARAMS.replyCoupon;
  platEvent(st, '差评回复', '回了' + (PLAT_PROFILES[review.platformId] ? PLAT_PROFILES[review.platformId].name : review.platformId) + '一条「' + review.reason + '」差评，附安抚券 ' + platMoney(PLAT_PARAMS.replyCoupon));
  platBumpEmit('reviewReply', { review: review });
  return { ok: true, review: review, cost: PLAT_PARAMS.replyCoupon, rating: f ? f.rating : null, exposure: f ? f.exposure : null };
}
/* 评分与曝光近况（只读派生，不改任何账）：每家线上店近 7 天差评、
 * 超时、出餐时长如何拖着评分，曝光在平台上排在什么位置。 */
function platRatingExposureView(platformId) {
  if (!PLAT_PROFILES[platformId]) return null;
  var st = platformState(), day = platDay();
  var fs = st.storefronts.filter(function (f) { return f.platformId === platformId && f.status === '营业中'; });
  var rows = fs.map(function (f) {
    var hist = (f._hist || []).filter(function (h) { return (day - h.day) < PLAT_PARAMS.scoreWindowDays && h.day <= day; });
    var rated = hist.filter(function (h) { return typeof h.rating === 'number'; });
    var rating = Math.round(platClamp((PLAT_PARAMS.neutralRating * 20 +
      rated.reduce(function (n, h) { return n + h.rating; }, 0)) / (20 + rated.length), 3.5, 5) * 100) / 100;
    var bad = hist.filter(function (h) { return h.bad; }).length;
    var late = hist.filter(function (h) { return !h.onTime; }).length;
    var cookAvg = platCookAvg(f.storeId, day);
    if (cookAvg == null) {
      var cs = hist.filter(function (h) { return typeof h.cookMin === 'number'; });
      if (cs.length) cookAvg = cs.reduce(function (n, h) { return n + h.cookMin; }, 0) / cs.length;
    }
    var drags = [];
    if (bad) drags.push('近 7 天差评 ' + bad + ' 条');
    if (late) drags.push('超时 ' + late + ' 单');
    if (cookAvg != null && cookAvg > PLAT_PARAMS.cookWatch.warnMin) drags.push('出餐平均 ' + Math.round(cookAvg) + ' 分钟');
    var store = platStoreById(f.storeId);
    return {
      storeId: f.storeId, storeName: store ? store.name : ('门店 ' + f.storeId),
      rating: rating, score: f.score, exposure: f.exposure || 1,
      position: (f.exposure || 1) >= 1.1 ? '靠前' : (f.exposure || 1) >= 0.9 ? '中段' : '靠后',
      orders7: hist.length, bad7: bad, late7: late,
      cookAvg: cookAvg == null ? null : Math.round(cookAvg * 10) / 10, drags: drags,
    };
  });
  return {
    platformId: platformId, signed: !!platActiveContract(platformId), rows: rows,
    avgRating: rows.length ? Math.round(rows.reduce(function (n, r) { return n + r.rating; }, 0) / rows.length * 100) / 100 : null,
    exposureFactor: platExposureFactor(),
    campaignBoost: platCampaignFactor(platformId, day),
    seal: platFoodSealInfo(platformId),
    pendingReplies: platBadReviews(platformId).filter(function (r) { return typeof r.repliedDay !== 'number'; }).length,
  };
}
/* 出餐预警：出餐时长对着后厨忙不忙看——后厨满负荷还慢是人手不够，
 * 后厨不忙还慢是备餐排班出了问题；只报预警，单量仍走评分曝光那条路。 */
function platCookWatch(platformId) {
  if (!PLAT_PROFILES[platformId]) return null;
  var st = platformState(), day = platDay();
  var rows = st.storefronts.filter(function (f) { return f.platformId === platformId && f.status === '营业中'; }).map(function (f) {
    var hist = (f._hist || []).filter(function (h) { return (day - h.day) < PLAT_PARAMS.scoreWindowDays && h.day <= day && typeof h.cookMin === 'number'; });
    var cookAvg = platCookAvg(f.storeId, day);
    if (cookAvg == null && hist.length) cookAvg = hist.reduce(function (n, h) { return n + h.cookMin; }, 0) / hist.length;
    var kitchenUse = null;
    try {
      if (GAME.sel && GAME.sel.kitchenCoverage && GAME.sel.kitchenCapacityUse) {
        var cov = GAME.sel.kitchenCoverage(f.storeId);
        if (cov && cov.kitchenId != null) {
          var use = GAME.sel.kitchenCapacityUse(cov.kitchenId);
          if (typeof use === 'number' && isFinite(use)) kitchenUse = Math.round(platClamp(use, 0, 9) * 100) / 100;
        }
      }
    } catch (e) { kitchenUse = null; }
    var level = cookAvg == null ? '暂无单' : cookAvg > PLAT_PARAMS.cookWatch.overMin ? '超标'
      : cookAvg > PLAT_PARAMS.cookWatch.warnMin ? '留意' : '正常';
    var advice = '';
    if (level === '超标' || level === '留意') {
      advice = (kitchenUse != null && kitchenUse >= PLAT_PARAMS.cookWatch.kitchenFullUse)
        ? '后厨已经满负荷，先给后厨加人或多备半成品，不然评分和曝光都会被拖下去'
        : '后厨还没忙满却出餐慢，先查备餐和排班，别让客人干等';
    }
    var store = platStoreById(f.storeId);
    return {
      storeId: f.storeId, storeName: store ? store.name : ('门店 ' + f.storeId),
      cookAvg: cookAvg == null ? null : Math.round(cookAvg * 10) / 10,
      sample: hist.length, kitchenUse: kitchenUse, level: level, advice: advice,
    };
  });
  var worst = rows.some(function (r) { return r.level === '超标'; }) ? '超标'
    : rows.some(function (r) { return r.level === '留意'; }) ? '留意' : '正常';
  return { platformId: platformId, rows: rows, worst: worst,
    warnMin: PLAT_PARAMS.cookWatch.warnMin, overMin: PLAT_PARAMS.cookWatch.overMin };
}
/* 活动复盘（只读）：增量单按活动带来的曝光增幅折算，商家补贴已在
 * 净应收里少收过一次，复盘里加回来再扣，只算一遍；投放预算是
 * 立项时真付的钱，平台担的那份补贴不算我们的投入。 */
function platCampaignReview(platformId, campaignId) {
  if (!PLAT_PROFILES[platformId]) return null;
  var st = platformState(), day = platDay(), camp = null;
  for (var i = st.campaigns.length - 1; i >= 0; i--) {
    var c = st.campaigns[i];
    if (c.platformId !== platformId) continue;
    if (campaignId && c.id !== campaignId) continue;
    camp = c; break;
  }
  if (!camp) return null;
  var elapsed = Math.max(1, Math.min(camp.days || 1, day - camp.startDay + 1));
  var totalOrders = camp.totalOrders || 0;
  var incrShare = camp.boost > 1 ? 1 - 1 / camp.boost : 0;
  var incrementalOrders = Math.round(totalOrders * incrShare);
  var incrSubsidy = Math.round((camp.subsidyMerchantTotal || 0) * incrShare);
  var incrContribution = Math.round(((camp.netTotal || 0) + (camp.subsidyMerchantTotal || 0) - (camp.foodTotal || 0)) * incrShare);
  var spend = (camp.cost || 0) + incrSubsidy;
  var profit = incrContribution - spend;
  return {
    campaignId: camp.id, platformId: platformId, kind: camp.kind, label: camp.label,
    status: camp.status, startDay: camp.startDay, endDay: camp.endDay, elapsedDays: elapsed,
    budget: camp.cost || 0, merchantSharePct: camp.merchantSharePct, platformSharePct: camp.platformSharePct,
    totalOrders: totalOrders, subsidizedOrders: camp.orders || 0, newGuests: camp.newGuests || 0,
    baselineDailyOrders: camp.baselineDailyOrders || 0,
    incrementalOrders: incrementalOrders,
    revenueTotal: camp.revenueTotal || 0,
    subsidyMerchantTotal: camp.subsidyMerchantTotal || 0,
    subsidyPlatformTotal: camp.subsidyPlatformTotal || 0,
    spend: spend, profit: profit,
    roi: spend > 0 ? Math.round(profit / spend * 1000) / 1000 : null,
    verdict: totalOrders === 0 ? '还没跑出单，先看位置和评分'
      : profit > 0 ? '这期活动赚回来了，增量单的毛利盖过了投入'
      : '这期活动还没赚回来，投入比增量单的毛利多',
  };
}

/* ================= v2.47 保量返佣对赌 =================
 * 和平台签 30 天：这段时间单量冲到目标，平台把收走的技术服务费按
 * 比例返回来（真到账）；没冲到，按差的单数赔（真扣钱，有上限）。
 * 签约只数签约之后落的单（按订单序号切），周期结束日推进时结算
 * 一次；赔付现金不够先挂着，每天再试，付清才算了结，不重复扣。
 * 解约/合同到期时还没跑完的对赌作废，不结算也不赔。 */
function platRebateTier(tierId) { return PLAT_PARAMS.rebate.tiers[tierId] || null; }
function platActiveRebateDeal(platformId) {
  var st = platformState();
  for (var i = st.rebateDeals.length - 1; i >= 0; i--) {
    var d = st.rebateDeals[i];
    if (d.platformId === platformId && (d.status === '进行中' || d.status === '待付赔款')) return d;
  }
  return null;
}
function platRebateTarget(platformId, tierId) {
  var t = platRebateTier(tierId);
  if (!t) return 0;
  return Math.max(1, platOnlineCount(platformId)) * t.ordersPerStoreDay * PLAT_PARAMS.rebate.days;
}
function platRebatePreview(platformId) {
  var st = platformState(), day = platDay();
  var vol30 = st.orders.filter(function (o) { return o.platformId === platformId && (day - o.day) < 30 && o.day <= day; }).length;
  var deal = platActiveRebateDeal(platformId);
  return {
    platformId: platformId, signed: !!platActiveContract(platformId), vol30: vol30,
    days: PLAT_PARAMS.rebate.days, signFee: PLAT_PARAMS.rebate.signFee,
    tiers: Object.keys(PLAT_PARAMS.rebate.tiers).map(function (tid) {
      var t = PLAT_PARAMS.rebate.tiers[tid];
      return { tierId: tid, label: t.label, target: platRebateTarget(platformId, tid),
        rebatePct: t.rebatePct, penaltyPerOrder: t.penaltyPerOrder, penaltyCap: t.penaltyCap };
    }),
    active: deal ? platRebateProgress(platformId) : null,
  };
}
function platRebateDealOrders(deal) {
  return platformState().orders.filter(function (o) {
    if (o.platformId !== deal.platformId || o.day < deal.startDay || o.day > deal.endDay) return false;
    var seq = parseInt(String(o.id).replace(/^PO/, ''), 10);
    return isNaN(seq) || seq > deal.startSeq;
  });
}
/* 保量计数随落单累加（platRecordOrder），不靠回扫订单表——订单表
 * 有上限，单量大的周期回扫会少算。旧记录没计数时回扫兜底。 */
function platRebateDealTotals(deal) {
  if (typeof deal.ordersCount === 'number' && typeof deal.techFeesTotal === 'number') {
    return { orders: deal.ordersCount, techFees: deal.techFeesTotal };
  }
  var list = platRebateDealOrders(deal);
  return { orders: list.length, techFees: list.reduce(function (n, o) { return n + (o.techFee || 0); }, 0) };
}
function platRebateProgress(platformId) {
  var deal = platActiveRebateDeal(platformId);
  if (!deal) return null;
  var totals = platRebateDealTotals(deal);
  var list = { length: totals.orders };
  var techFees = totals.techFees;
  var day = platDay();
  return {
    dealId: deal.id, tierId: deal.tierId, label: deal.label, status: deal.status,
    startDay: deal.startDay, endDay: deal.endDay, daysLeft: Math.max(0, deal.endDay - day),
    target: deal.target, orders: list.length,
    shortfall: Math.max(0, deal.target - list.length),
    techFees: techFees,
    rebateIfHit: Math.round(techFees * deal.rebatePct / 100),
    penaltyIfMiss: Math.min(deal.penaltyCap, Math.max(0, deal.target - list.length) * deal.penaltyPerOrder),
    rebatePct: deal.rebatePct,
  };
}
function platSignRebateDeal(platformId, tierId) {
  var t = platRebateTier(tierId);
  if (!PLAT_PROFILES[platformId] || !t) return platFail('这一档保量签不了，换一档试试。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再签保量。');
  if (platActiveRebateDeal(platformId)) return platFail('和' + PLAT_PROFILES[platformId].name + '已经有一份保量在跑，等这 30 天跑完再签下一份。');
  var st = platformState(), day = platDay();
  st.seq++;
  var id = 'PREB' + st.seq;
  if (!platSpend(PLAT_PARAMS.rebate.signFee, PLAT_PROFILES[platformId].name + '保量返佣签约费用', 'platformRebate', id)) {
    return platFail('现金不足，签保量要 ' + platMoney(PLAT_PARAMS.rebate.signFee) + ' 签约费用。');
  }
  var deal = {
    id: id, platformId: platformId, tierId: tierId, label: t.label, status: '进行中',
    startDay: day, endDay: day + PLAT_PARAMS.rebate.days - 1, startSeq: st.seq,
    target: platRebateTarget(platformId, tierId), rebatePct: t.rebatePct,
    penaltyPerOrder: t.penaltyPerOrder, penaltyCap: t.penaltyCap,
    signFee: PLAT_PARAMS.rebate.signFee, settledDay: null,
    ordersCount: 0, techFeesTotal: 0,
    finalOrders: null, rebatePaid: 0, penaltyPaid: 0, penaltyDue: 0,
  };
  st.rebateDeals.push(deal);
  platEvent(st, '保量返佣', '和' + PLAT_PROFILES[platformId].name + '签了「' + t.label + '」保量：' + PLAT_PARAMS.rebate.days + ' 天冲 ' + deal.target + ' 单，冲到返技术服务费的 ' + t.rebatePct + '%，冲不到按差的单数赔');
  platBumpEmit('rebateSign', { deal: deal });
  return { ok: true, deal: deal, target: deal.target, signFee: deal.signFee };
}
/* 周期结束结算（日推进逐日调用，幂等）：达标返钱、未达标赔钱。 */
function platSettleRebateDeals(day) {
  var st = platformState();
  if (typeof day !== 'number') day = platDay();
  var settled = 0;
  st.rebateDeals.forEach(function (deal) {
    if (deal.status === '待付赔款') {
      if (deal.penaltyDue > 0 && platSpend(deal.penaltyDue, (PLAT_PROFILES[deal.platformId] ? PLAT_PROFILES[deal.platformId].name : deal.platformId) + '保量未达标赔付', 'platformRebatePenalty', deal.id)) {
        deal.penaltyPaid += deal.penaltyDue; deal.penaltyDue = 0;
        deal.status = '已结算'; deal.settledDay = day; settled++;
        platEvent(st, '保量返佣', '保量赔付 ' + platMoney(deal.penaltyPaid) + ' 已付清，这一份了结');
      }
      return;
    }
    if (deal.status !== '进行中' || day <= deal.endDay) return;
    var totals = platRebateDealTotals(deal);
    var list = { length: totals.orders };
    var techFees = totals.techFees;
    deal.finalOrders = list.length;
    var name = PLAT_PROFILES[deal.platformId] ? PLAT_PROFILES[deal.platformId].name : deal.platformId;
    if (list.length >= deal.target) {
      var rebate = Math.round(techFees * deal.rebatePct / 100);
      var ok = rebate <= 0;
      if (rebate > 0) {
        try {
          ok = !!(GAME.mut && GAME.mut.money && GAME.mut.money.earn &&
            GAME.mut.money.earn(rebate, name + '保量返佣到账', { acct: 'platform_settle', bizRef: { type: 'platformRebate', id: deal.id, platformId: deal.platformId }, memo: '保量返佣 ' + deal.id }));
        } catch (e) { ok = false; }
      }
      if (!ok) return; // 没到账先不关账，明天再试
      deal.rebatePaid = rebate; deal.status = '已结算'; deal.settledDay = day; settled++;
      platEvent(st, '保量返佣', name + '保量冲到了：' + list.length + ' 单（目标 ' + deal.target + ' 单），返佣 ' + platMoney(rebate) + ' 已到账');
    } else {
      var penalty = Math.min(deal.penaltyCap, (deal.target - list.length) * deal.penaltyPerOrder);
      deal.penaltyDue = penalty;
      if (penalty > 0 && platSpend(penalty, name + '保量未达标赔付', 'platformRebatePenalty', deal.id)) {
        deal.penaltyPaid = penalty; deal.penaltyDue = 0;
        deal.status = '已结算'; deal.settledDay = day; settled++;
        platEvent(st, '保量返佣', name + '保量没冲到：' + list.length + ' 单（目标 ' + deal.target + ' 单），赔付 ' + platMoney(penalty) + ' 已付');
      } else if (penalty > 0) {
        deal.status = '待付赔款';
        platEvent(st, '保量返佣', name + '保量没冲到，要赔 ' + platMoney(penalty) + '，现金不够先挂着，有钱了自动付');
      } else {
        deal.status = '已结算'; deal.settledDay = day; settled++;
      }
    }
  });
  if (settled) platBumpEmit('rebateSettle', { count: settled });
  return settled;
}
function platVoidRebateDeals(platformId, day, why) {
  platformState().rebateDeals.forEach(function (deal) {
    if (deal.platformId === platformId && deal.status === '进行中') {
      deal.status = '已作废'; deal.settledDay = day;
      platEvent(platformState(), '保量返佣', '和' + (PLAT_PROFILES[platformId] ? PLAT_PROFILES[platformId].name : platformId) + '的保量随' + why + '作废，不结算也不赔');
    }
  });
}

/* ================= v2.47 自营外卖渠道 =================
 * 自己开一个点单入口：开通花一次钱，之后每天维护费，推广另算。
 * 顾客从自家入口下的单走自家骑手（delivery 订单池），签收现金
 * 直接到账、不抽佣；分流时自家入口占一份份额，平台单相应变少。
 * 现金不够付当天费用就自动暂停，份额归零，补上钱再恢复。 */
function platOwnChannel() { return platformState().ownChannel; }
function platOwnChannelWeight() {
  var oc = platOwnChannel();
  if (oc.status !== '营业中') return 0;
  var promo = PLAT_PARAMS.ownChannel.promoTiers[oc.promoTier] || PLAT_PARAMS.ownChannel.promoTiers.none;
  return Math.round((PLAT_PARAMS.ownChannel.baseWeight + promo.weight) * 1000) / 1000;
}
function platOwnChannelDailyCost() {
  var oc = platOwnChannel();
  if (oc.status !== '营业中') return 0;
  var promo = PLAT_PARAMS.ownChannel.promoTiers[oc.promoTier] || PLAT_PARAMS.ownChannel.promoTiers.none;
  return PLAT_PARAMS.ownChannel.maintenancePerDay + promo.costPerDay;
}
function platOwnChannelInfo() {
  var oc = platOwnChannel(), day = platDay();
  var promo = PLAT_PARAMS.ownChannel.promoTiers[oc.promoTier] || PLAT_PARAMS.ownChannel.promoTiers.none;
  return {
    status: oc.status, promoTier: oc.promoTier, promoLabel: promo.label,
    openedDay: oc.openedDay, openFee: PLAT_PARAMS.ownChannel.openFee,
    maintenancePerDay: PLAT_PARAMS.ownChannel.maintenancePerDay,
    promoCostPerDay: promo.costPerDay, dailyCost: platOwnChannelDailyCost(),
    weight: platOwnChannelWeight(),
    orders: oc.orders, revenue: oc.revenue, savedCommission: oc.savedCommission,
    maintenancePaid: oc.maintenancePaid, promoPaid: oc.promoPaid,
    todayOrders: oc.todayDay === day ? oc.todayOrders : 0,
    promoTiers: Object.keys(PLAT_PARAMS.ownChannel.promoTiers).map(function (tid) {
      var t = PLAT_PARAMS.ownChannel.promoTiers[tid];
      return { tierId: tid, label: t.label, costPerDay: t.costPerDay };
    }),
  };
}
function platOpenOwnChannel() {
  var oc = platOwnChannel(), day = platDay();
  if (oc.status === '营业中') return platFail('自家点单入口已经开着了。');
  if (oc.status === '已暂停') return platFail('自家点单入口暂停着，恢复就行，不用重新开通。');
  var total = PLAT_PARAMS.ownChannel.openFee + PLAT_PARAMS.ownChannel.maintenancePerDay;
  if (!platSpend(total, '自营外卖渠道开通与首日维护', 'ownChannelOpen', 'ownChannel')) {
    return platFail('现金不足，开通自家点单入口要 ' + platMoney(PLAT_PARAMS.ownChannel.openFee) + '，加首日维护共 ' + platMoney(total) + '。');
  }
  oc.status = '营业中'; oc.openedDay = day; oc.pausedDay = null; oc.promoTier = 'none';
  oc.maintenancePaid += PLAT_PARAMS.ownChannel.maintenancePerDay;
  oc.lastChargedDay = day; oc.lastChargedPromo = 0;
  platEvent(platformState(), '自营渠道', '自家点单入口开通了，顾客可以直接在我们这儿下单，不用给平台抽佣，每天维护 ' + platMoney(PLAT_PARAMS.ownChannel.maintenancePerDay));
  platBumpEmit('ownChannelOpen', {});
  return { ok: true, cost: total, info: platOwnChannelInfo() };
}
function platSetOwnChannelPromo(tierId) {
  var oc = platOwnChannel(), day = platDay();
  var t = PLAT_PARAMS.ownChannel.promoTiers[tierId];
  if (!t) return platFail('这一档推广选不了。');
  if (oc.status !== '营业中') return platFail('自家点单入口还没开（或暂停着），先开起来再推广。');
  if (oc.promoTier === tierId) return platFail('推广已经是「' + t.label + '」了。');
  /* 今天升档，今天多出的推广费当场付；降档不退今天已付的。 */
  var dueToday = oc.lastChargedDay === day ? Math.max(0, t.costPerDay - oc.lastChargedPromo) : t.costPerDay;
  if (dueToday > 0 && !platSpend(dueToday, '自营外卖渠道推广：' + t.label, 'ownChannelPromo', 'ownChannel')) {
    return platFail('现金不足，今天推广要先付 ' + platMoney(dueToday) + '。');
  }
  oc.promoTier = tierId;
  oc.promoPaid += dueToday;
  if (oc.lastChargedDay === day) oc.lastChargedPromo = Math.max(oc.lastChargedPromo, t.costPerDay);
  platEvent(platformState(), '自营渠道', '自家点单入口推广改「' + t.label + '」' + (t.costPerDay ? '，每天 ' + platMoney(t.costPerDay) : ''));
  platBumpEmit('ownChannelPromo', { tierId: tierId });
  return { ok: true, tierId: tierId, label: t.label, costPerDay: t.costPerDay, paidToday: dueToday };
}
function platPauseOwnChannel() {
  var oc = platOwnChannel();
  if (oc.status !== '营业中') return platFail('自家点单入口现在没在营业，不用暂停。');
  oc.status = '已暂停'; oc.pausedDay = platDay();
  platEvent(platformState(), '自营渠道', '自家点单入口暂停了，维护和推广都不再扣，顾客暂时只能从平台下单');
  platBumpEmit('ownChannelPause', {});
  return { ok: true, info: platOwnChannelInfo() };
}
function platResumeOwnChannel() {
  var oc = platOwnChannel(), day = platDay();
  if (oc.status !== '已暂停') return platFail('自家点单入口没有暂停着。');
  var promo = PLAT_PARAMS.ownChannel.promoTiers[oc.promoTier] || PLAT_PARAMS.ownChannel.promoTiers.none;
  var due = PLAT_PARAMS.ownChannel.maintenancePerDay + promo.costPerDay;
  if (!platSpend(due, '自营外卖渠道恢复营业（当日维护与推广）', 'ownChannelResume', 'ownChannel')) {
    return platFail('现金不足，恢复营业今天要先付 ' + platMoney(due) + '。');
  }
  oc.status = '营业中'; oc.pausedDay = null;
  oc.maintenancePaid += PLAT_PARAMS.ownChannel.maintenancePerDay;
  oc.promoPaid += promo.costPerDay;
  oc.lastChargedDay = day; oc.lastChargedPromo = promo.costPerDay;
  platEvent(platformState(), '自营渠道', '自家点单入口恢复营业，顾客又能直接在我们这儿下单了');
  platBumpEmit('ownChannelResume', {});
  return { ok: true, cost: due, info: platOwnChannelInfo() };
}
/* 每日扣维护+推广（日推进逐日调用，lastChargedDay 幂等防重复扣）。
 * 扣不起就自动暂停，不欠账、不把现金扣成负数。 */
function platChargeOwnChannel(day) {
  var oc = platOwnChannel();
  if (typeof day !== 'number') day = platDay();
  if (oc.status !== '营业中' || oc.lastChargedDay >= day) return 0;
  var promo = PLAT_PARAMS.ownChannel.promoTiers[oc.promoTier] || PLAT_PARAMS.ownChannel.promoTiers.none;
  var due = PLAT_PARAMS.ownChannel.maintenancePerDay + promo.costPerDay;
  if (!platSpend(due, '自营外卖渠道当日维护与推广', 'ownChannelDaily', 'ownChannel')) {
    oc.status = '已暂停'; oc.pausedDay = day;
    platEvent(platformState(), '自营渠道', '现金不够付自家点单入口的维护和推广（每天 ' + platMoney(due) + '），入口先暂停，补上钱再恢复');
    platBumpEmit('ownChannelAutoPause', { day: day });
    return 0;
  }
  oc.maintenancePaid += PLAT_PARAMS.ownChannel.maintenancePerDay;
  oc.promoPaid += promo.costPerDay;
  oc.lastChargedDay = day; oc.lastChargedPromo = promo.costPerDay;
  return due;
}
/* 自家入口落一单：走 delivery 订单池自家骑手送，签收现金直达；
 * 少付的平台抽佣按现行合同费率估算记账（只记数，不另动现金）。 */
function platRecordOwnChannelOrder(storeId, opts) {
  opts = opts || {};
  var oc = platOwnChannel();
  if (oc.status !== '营业中') return null;
  if (typeof delivPlaceOrder !== 'function') return null;
  var st = platformState();
  st.seq++;
  var amount = (typeof opts.amount === 'number') ? Math.max(1, Math.round(opts.amount))
    : PLAT_PARAMS.baseTicket + ((st.seq * 11) % 15) - 7;
  var distKm = (typeof opts.distKm === 'number') ? opts.distKm : Math.round((1 + ((st.seq * 7) % 25) / 10) * 10) / 10;
  var o = null;
  try { o = delivPlaceOrder({ storeId: storeId, type: 'delivery', amount: amount, distKm: distKm }); } catch (e) { o = null; }
  if (!o) return null;
  o.channel = 'ownChannel';
  var rates = PLAT_IDS.map(function (pid) { var c = platActiveContract(pid); return c ? c.techFee : null; })
    .filter(function (r) { return typeof r === 'number'; });
  var rate = rates.length ? rates.reduce(function (n, r) { return n + r; }, 0) / rates.length : 0.06;
  oc.orders++; oc.revenue += amount;
  oc.savedCommission += Math.round(amount * rate);
  var day = platDay();
  if (oc.todayDay !== day) { oc.todayDay = day; oc.todayOrders = 0; }
  oc.todayOrders++;
  return o;
}
/* v2.47 日界入口（集成组可另挂；platformDayTick 内已逐日调用，
 * 这里供手动/测试直接推进，幂等不重复扣、不重复结）。 */
function platV247Tick(day) {
  if (typeof day !== 'number') day = platDay();
  platSettleRebateDeals(day);
  platChargeOwnChannel(day);
  return platOwnChannelInfo();
}

/* 活动 / 竞价到期收尾（日推进与读档共用）：过 endDay 即结束并记往来。 */
function platExpireCampaignsBids(st, day) {
  st.campaigns.forEach(function (c) {
    if (c.status === '进行中' && day > c.endDay) {
      c.status = '已结束'; c.endedDay = c.endDay;
      platEvent(st, '活动结束', (PLAT_PROFILES[c.platformId] ? PLAT_PROFILES[c.platformId].name : c.platformId) + '「' + c.label + '」到期结束');
    }
  });
  st.bids.forEach(function (b) {
    if (b.status === '进行中' && day > b.endDay) {
      b.status = '已结束'; b.endedDay = b.endDay;
      platEvent(st, '竞价结束', (PLAT_PROFILES[b.platformId] ? PLAT_PROFILES[b.platformId].name : b.platformId) + '「' + (b.slotLabel || '竞价排名') + '」这轮到期，共带来 ' + (b.orders || 0) + ' 单');
    }
  });
}

/* ================= 履约分（§4.1）与曝光（§4.2） ================= */
/* delivery 实测 _cookMin：该店近 7 天 delivery 订单（含已签收）的 _cookMin 均值。
 * 该值在 delivery 侧已含厨房 prep factor（对齐定案②），这里直接用，不二次换算。 */
function platCookAvg(storeId, day) {
  var vals = [];
  try {
    var d = GAME.state.delivery;
    if (d && Array.isArray(d.orders)) d.orders.forEach(function (o) {
      if (!o || o.storeId !== storeId || typeof o._cookMin !== 'number') return;
      var od = o.timeline && o.timeline.placed ? Math.floor(o.timeline.placed / 1440) : day;
      if ((day - od) < PLAT_PARAMS.scoreWindowDays && od <= day) vals.push(o._cookMin);
    });
  } catch (e) {}
  return vals.length ? vals.reduce(function (n, v) { return n + v; }, 0) / vals.length : null;
}
function platComputeScore(f, day) {
  var hist = (f._hist || []).filter(function (h) { return (day - h.day) < PLAT_PARAMS.scoreWindowDays && h.day <= day; });
  var cookAvg = platCookAvg(f.storeId, day);
  if (cookAvg == null && hist.length) {
    var cs = hist.filter(function (h) { return typeof h.cookMin === 'number'; });
    if (cs.length) cookAvg = cs.reduce(function (n, h) { return n + h.cookMin; }, 0) / cs.length;
  }
  var cookScore = (cookAvg == null) ? PLAT_PARAMS.neutralScore : platClamp(100 - Math.max(0, cookAvg - PLAT_PARAMS.cookBaseMin) * PLAT_PARAMS.cookSlopePerMin, 0, 100);
  var n = hist.length;
  var onTimeScore = PLAT_PARAMS.neutralScore, badScore = PLAT_PARAMS.neutralScore, cancelScore = PLAT_PARAMS.neutralScore;
  if (n > 0) {
    var on = 0, bad = 0, canc = 0;
    hist.forEach(function (h) { if (h.onTime) on++; if (h.bad) bad++; if (h.cancelled) canc++; });
    onTimeScore = on / n * 100; badScore = (1 - bad / n) * 100; cancelScore = (1 - canc / n) * 100;
  }
  var w = PLAT_PARAMS.scoreWeights;
  return Math.round((cookScore * w.cook + onTimeScore * w.onTime + badScore * w.bad + cancelScore * w.cancel) * 10) / 10;
}
/* 门店评分与准时率读数（近 7 天样本）：评分以 4.5 为先验、20 单权重与
 * 实际打分样本混合，差评申诉移除后样本去掉、评分回升；准时率同窗统计。 */
function platStorefrontStats(f, day) {
  var hist = (f._hist || []).filter(function (h) { return (day - h.day) < PLAT_PARAMS.scoreWindowDays && h.day <= day; });
  var rated = hist.filter(function (h) { return typeof h.rating === 'number'; });
  var sum = rated.reduce(function (n, h) { return n + h.rating; }, 0);
  f.rating = Math.round(platClamp((PLAT_PARAMS.neutralRating * 20 + sum) / (20 + rated.length), 3.5, 5) * 100) / 100;
  f.onTimeRate = hist.length ? Math.round(hist.filter(function (h) { return h.onTime; }).length / hist.length * 1000) / 1000 : null;
  f.badReviewCount = platformState().reviews.filter(function (r) {
    return r.storeId === f.storeId && r.platformId === f.platformId && r.status !== '已移除' && (day - r.day) < 30;
  }).length;
  return f;
}
function platExposureOf(f, day) {
  var band = 0.5;
  for (var i = 0; i < PLAT_PARAMS.exposureBands.length; i++) { if (f.score >= PLAT_PARAMS.exposureBands[i][0]) { band = PLAT_PARAMS.exposureBands[i][1]; break; } }
  /* v2.19：活动与竞价把曝光抬高、双价档位把曝光压低，都真实进分流份额。
   * v2.29：骑手调度档位（拼单压、优先/专送抬）与门店评分（差评压、申诉
   * 移除后回升）同样真实进曝光。 */
  var dispatch = PLAT_PARAMS.dispatchTiers[platDispatchTier(f.platformId)];
  var ratingFactor = platClamp(1 + ((typeof f.rating === 'number' ? f.rating : PLAT_PARAMS.neutralRating) - PLAT_PARAMS.neutralRating) * 0.1, 0.9, 1.05);
  /* v2.73 食安口碑进平台人气：只乘 qaPlatformFactor() 这一截
   * （口碑满分或质量安全那边没出过事恒为 1，封顶见 cross.js）。
   * 平台评分是客人给这家线上店打的分，与食安口碑是两回事，
   * 各乘一次不重复；曝光的两个去处（总单量与渠道分流）都读
   * 这里算出的 f.exposure，不再另乘。 */
  var qaF = 1;
  try { if (typeof qaPlatformFactor === 'function') qaF = qaPlatformFactor(); } catch (e) { qaF = 1; }
  if (!(qaF > 0) || !isFinite(qaF)) qaF = 1;
  var v = band * platCampaignFactor(f.platformId, day) * platBidFactor(f.platformId, day) * platDualPriceFactor(f.platformId)
    * (dispatch ? dispatch.exposureFactor : 1) * ratingFactor * qaF;
  var c = platActiveContract(f.platformId);
  if (c && day <= (c.supportUntil || 0)) v *= PLAT_PARAMS.newStoreSupportFactor;
  return Math.round(v * 1000) / 1000;
}
function platRecomputeAll(st, day) {
  st.storefronts.forEach(function (f) {
    if (f.status === '已下线') { f.exposure = 0; return; }
    f.score = platComputeScore(f, day);
    f.fulfill = f.score;
    platStorefrontStats(f, day);
    f.exposure = platExposureOf(f, day);
  });
}
/* 注入口分项①：我方平台曝光。未签约 / 无营业中线上店恒 1（关域回归口）。
 * 有签约时取各线上店曝光的（等权）均值并钳制 [0.85, 1.20]（§9 / §13）。 */
function platExposureFactor(storeId) {
  var st = platformState();
  var fs = st.storefronts.filter(function (f) { return f.status === '营业中' && (storeId == null || f.storeId === storeId); });
  /* v2.47 自家入口推广把更多顾客引来下单（总单量抬高），与平台曝光
   * 同一个注入口合并、同一钳制；入口没开时这一项恒为 1，零变化。 */
  var oc = platOwnChannel();
  var promo = PLAT_PARAMS.ownChannel.promoTiers[oc.promoTier] || PLAT_PARAMS.ownChannel.promoTiers.none;
  var ownBoost = oc.status === '营业中' ? 1 + promo.demandBoost : 1;
  /* v3.13：营销中心外卖曝光渠道的增量从这里进平台单量，与自家
   * 入口推广同乘同一注入口、同一钳制；没投时恒 1，零变化。 */
  var mktBoost = 1;
  try {
    if (typeof abMktDeliveryFactor === 'function') {
      var mf = abMktDeliveryFactor(platDay());
      if (typeof mf === 'number' && isFinite(mf) && mf > 0) mktBoost = platClamp(mf, 1, 1.15);
    }
  } catch (e) { mktBoost = 1; }
  /* v3.18 卫星厨房多来的外卖单从这里进，与自家入口推广、营销曝光
   * 同乘同一注入口、同一钳制；没开过恒 1，零变化，堂食那边不碰。 */
  var satBoost = 1;
  try {
    if (typeof satKitchenFactor === 'function') {
      var sf = satKitchenFactor();
      if (typeof sf === 'number' && isFinite(sf) && sf > 0) satBoost = platClamp(sf, 1, 1.10);
    }
  } catch (e) { satBoost = 1; }
  if (!fs.length) return platClamp(ownBoost * mktBoost * satBoost, PLAT_PARAMS.exposureClamp[0], PLAT_PARAMS.exposureClamp[1]);
  var v = fs.reduce(function (n, f) { return n + (f.exposure || 1); }, 0) / fs.length;
  return platClamp(v * ownBoost * mktBoost * satBoost, PLAT_PARAMS.exposureClamp[0], PLAT_PARAMS.exposureClamp[1]);
}
/* 注入口分项②：对手平台促销（点都德促销期 0.92）。唯一来源 = rivals 域
 * rivalDelivFactor(day)（COMPETITION §6.2 原口径迁入此处记账）；除本函数与
 * delivDemandFactor 注入口外，任何地方不得再单独乘 0.92（防双乘，见 SPLICE）。 */
function platRivalPromoFactor(day) {
  try {
    if (typeof RIVALS_READY !== 'undefined' && RIVALS_READY && typeof rivalDelivFactor === 'function') {
      return rivalDelivFactor(typeof day === 'number' ? day : platDay());
    }
  } catch (e) {}
  return 1;
}
function platScore(storeId, platformId) {
  var f = platStorefront(storeId, platformId);
  return f ? f.score : null;
}
/* 渠道分流（§9）：总量不变，按 1（自有）: Σ曝光 的份额切分，最大余数法确定性分配。 */
function platSplitCounts(storeId, total) {
  total = Math.max(0, Math.floor(total || 0));
  var out = { own: total, ownBase: total, ownChannel: 0, byPlatform: {} };
  PLAT_IDS.forEach(function (id) { out.byPlatform[id] = 0; });
  if (!total) { out.own = 0; out.ownBase = 0; return out; }
  var st = platformState();
  var fs = st.storefronts.filter(function (f) { return f.storeId === storeId && f.status === '营业中'; });
  var chanW = platOwnChannelWeight();
  if (!fs.length && !chanW) return out;
  /* v2.47 自家入口占一份份额（ownChannel），与原有自有单（ownBase）
   * 分开记、合计仍是 own；入口没开时份额为 0，与旧分流一模一样。 */
  var weights = [{ key: 'ownBase', w: 1 }];
  if (chanW > 0) weights.push({ key: 'ownChannel', w: chanW });
  fs.forEach(function (f) { weights.push({ key: f.platformId, w: f.exposure || 1 }); });
  var sum = weights.reduce(function (n, x) { return n + x.w; }, 0);
  var assigned = 0;
  var parts = weights.map(function (x) {
    var raw = total * x.w / sum, base = Math.floor(raw);
    assigned += base;
    return { key: x.key, n: base, frac: raw - base };
  });
  parts.sort(function (a, b) { return b.frac - a.frac; });
  for (var i = 0; assigned < total && i < parts.length; i++) { parts[i].n++; assigned++; }
  out.ownBase = 0; out.ownChannel = 0;
  parts.forEach(function (p) {
    if (p.key === 'ownBase') out.ownBase = p.n;
    else if (p.key === 'ownChannel') out.ownChannel = p.n;
    else out.byPlatform[p.key] = p.n;
  });
  out.own = out.ownBase + out.ownChannel;
  return out;
}
function platChannelShare() {
  var st = platformState();
  var platRev = 0, ownRev = 0;
  try { var d = GAME.state.delivery; if (d && d.stats) ownRev = 0; } catch (e) {}
  st.orders.forEach(function (o) { platRev += o.merchantReceivable || 0; });
  try { if (GAME.sel && GAME.sel.storeRevenueTotal) ownRev = GAME.sel.storeRevenueTotal(); } catch (e) {}
  var total = platRev + ownRev;
  return total > 0 ? Math.round(platRev / total * 1000) / 1000 : 0;
}
function platPendingSettle() {
  var st = platformState();
  return st.settlements.filter(function (s) { return s.status === '待结'; }).reduce(function (n, s) { return n + (s.amount || 0); }, 0);
}
/* 实际抽佣率：近 30 天（技术服务费 + 履约费 + 调度费 + 商家承担的满减）
 * ÷ 订单总价。谈判降费率、补贴分摊、调度档位都会真实改变这个数。 */
function platTakeRate(platformId) {
  var st = platformState(), day = platDay(), gross = 0, fees = 0;
  st.orders.forEach(function (o) {
    if (o.platformId !== platformId || (day - o.day) >= 30 || o.day > day) return;
    gross += o.amount || o.merchantReceivable || 0;
    fees += (o.techFee || 0) + (o.fulfillFee || 0) + (o.dispatchFee || 0) + (o.merchantSubsidy || 0);
  });
  return gross > 0 ? Math.round(fees / gross * 10000) / 10000 : 0;
}

/* ================= 平台单生成与逐单账目（§7 / §8.1） ================= */
function platFulfillFee(distKm) {
  return Math.round(platClamp(PLAT_PARAMS.fulfillFeeBase + PLAT_PARAMS.fulfillFeePerKm * (distKm || 0), PLAT_PARAMS.fulfillFeeMin, PLAT_PARAMS.fulfillFeeMax));
}
function platBatchFor(st, platformId, orderDay, dueDay) {
  for (var i = 0; i < st.settlements.length; i++) {
    var s = st.settlements[i];
    if (s.platformId === platformId && s.orderDay === orderDay && s.status === '待结') return s;
  }
  st.seq++;
  var b = { id: 'PS' + st.seq, platformId: platformId, orderDay: orderDay, dueDay: dueDay, amount: 0, status: '待结', orderIds: [] };
  st.settlements.push(b);
  return b;
}
function platRecordOrder(storeId, platformId, opts) {
  opts = opts || {};
  var st = platformState();
  var c = platActiveContract(platformId);
  var f = platStorefront(storeId, platformId);
  if (!c || !f || f.status !== '营业中') return null;
  var day = platDay();
  st.seq++;
  var rawBase = (typeof opts.amount === 'number' && isFinite(opts.amount))
    ? platClamp(Math.round(opts.amount), 1, 1000)
    : PLAT_PARAMS.baseTicket + ((st.seq * 7) % 17) - 8;
  /* 定位客单（v2.39）：平台单均与堂食同一口径——门店设计定位抬高/压低
   * 每桌花费，外卖一单的花费跟着走（storeDesignTicketFactor，与 sim
   * 堂食结账乘的是同一个系数）。没设计过的店系数恒 1，单均照旧。
   * 防双计：调用方若已把定位客单算进 opts.amount，传
   * opts.ticketFactorApplied=true，这里不再乘第二遍；平台单与堂食/
   * 自有外卖是不同的单，不存在同一笔两头记。 */
  var ticketFactor = 1;
  if (!opts.ticketFactorApplied) {
    try {
      if (typeof STOREOPS_READY !== 'undefined' && STOREOPS_READY && typeof storeDesignTicketFactor === 'function') {
        var _tf = storeDesignTicketFactor(storeId);
        if (typeof _tf === 'number' && isFinite(_tf) && _tf > 0) ticketFactor = _tf;
      }
    } catch (e) { ticketFactor = 1; }
  }
  var baseAmount = Math.max(1, Math.round(rawBase * ticketFactor));
  /* 双价：opts.amount 与单均都是堂食价，外卖价按档位抬高后才是顾客实付与应收
   * 基数；食材成本仍按堂食价算（菜还是那道菜），差额就是双价多赚的毛利。 */
  var dualPct = platDualPricePct(platformId);
  var amount = Math.round(baseAmount * (1 + dualPct / 100));
  var distKm = (typeof opts.distKm === 'number' && isFinite(opts.distKm))
    ? platClamp(opts.distKm, 0, 50) : Math.round((1 + ((st.seq * 13) % 30) / 10) * 10) / 10;
  var mode = opts.fulfillMode || f.fulfillMode || 'platform';
  /* v2.29 活动补贴分摊：活动期内每单满减额按锁定比例拆。顾客少付整额，
   * 平台那份补进商家应收，商家那份就是结算里真实少收的钱；投放预算是
   * 发活动时已付的位置钱，不在这里再扣一次。未达满减门槛的单不补贴。 */
  var camp = platActiveCampaign(platformId, day);
  /* v2.47 新客首单：只有新客那一单吃满减（确定性序列判新客，约三成半）；
   * 老客照常下单不补贴，活动钱花在拉新上。 */
  var isNewGuest = false;
  if (camp && camp.kind === 'newguest') {
    isNewGuest = (typeof opts.newGuest === 'boolean') ? opts.newGuest
      : ((st.seq * 29 + 7) % 100) / 100 < (PLAT_PARAMS.campaigns.newguest.newGuestShare || 0.35);
  }
  var subsidyTotal = 0, merchantSubsidy = 0, platSubsidy = 0;
  if (camp && amount >= (camp.minAmount || 0) && (camp.kind !== 'newguest' || isNewGuest)) {
    subsidyTotal = Math.min(camp.subsidyPerOrder || 0, Math.max(0, amount - 1));
    platSubsidy = Math.round(subsidyTotal * (camp.platformSharePct || 0) / 100);
    merchantSubsidy = subsidyTotal - platSubsidy;
  }
  var customerPaid = amount - subsidyTotal;
  var merchantReceivable = customerPaid + platSubsidy;
  var techFee = Math.round(merchantReceivable * (c.techFee || 0));
  var fulfillFee = (mode === 'platform') ? platFulfillFee(distKm) : 0;
  /* v2.29 骑手调度：档位费逐单进结算（优先/专送加费、拼单返还），
   * 准时按档位基线扣距离/高峰/出餐慢确定性演算；opts 可指定实测值。 */
  var dispatchTier = platDispatchTier(platformId);
  var dispatch = PLAT_PARAMS.dispatchTiers[dispatchTier];
  var dispatchFee = dispatch ? dispatch.feePerOrder : 0;
  var cookMin0 = (typeof opts.cookMin === 'number' && isFinite(opts.cookMin)) ? platClamp(opts.cookMin, 0, 120) : null;
  var onTimeRate = platOnTimeRateFor(platformId, distKm, cookMin0);
  var roll = ((st.seq * 53 + 17) % 1000) / 1000;
  var onTime = (typeof opts.onTime === 'boolean') ? opts.onTime : roll < onTimeRate;
  var badRoll = ((st.seq * 37 + 11) % 1000) / 1000;
  var badChance = (dispatch ? dispatch.badBase : 0.03) + (!onTime ? 0.30 : 0) + (cookMin0 != null && cookMin0 >= 15 ? 0.04 : 0);
  if (platFoodSealActive(platformId)) badChance *= PLAT_PARAMS.foodSeal.badChanceFactor; // 封签在身，客人更放心，差评更少
  var bad = !!opts.bad || (typeof opts.rating === 'number' && isFinite(opts.rating) && opts.rating <= 2) || badRoll < badChance;
  var rating = (typeof opts.rating === 'number' && isFinite(opts.rating)) ? platClamp(Math.round(opts.rating * 10) / 10, 1, 5)
    : bad ? (onTime ? 2 : 1) : (!onTime ? 3 : (st.seq % 5 === 0 ? 5 : null));
  var netReceivable = merchantReceivable - techFee - fulfillFee - dispatchFee;
  var o = {
    id: 'PO' + st.seq, day: day, storeId: storeId, platformId: platformId, contractId: c.id,
    fulfillMode: mode, amount: amount, baseAmount: baseAmount, designTicketFactor: ticketFactor, dualPricePct: dualPct, distKm: distKm, customerPaid: customerPaid,
    merchantReceivable: merchantReceivable, platSubsidy: platSubsidy, platformSubsidy: platSubsidy,
    campaignId: subsidyTotal ? camp.id : null, newGuest: isNewGuest, subsidyTotal: subsidyTotal, merchantSubsidy: merchantSubsidy,
    merchantSharePct: subsidyTotal ? camp.merchantSharePct : null,
    dispatchTier: dispatchTier, dispatchFee: dispatchFee, onTime: onTime, onTimeRate: onTimeRate,
    lateMin: onTime ? 0 : 5 + (st.seq % 16),
    techFee: techFee, fulfillFee: fulfillFee, netReceivable: netReceivable,
    status: '待结', settleId: null, deliveryOrderId: null, rating: rating, badReviewId: null, reviewRemoved: false,
  };
  /* 履约统计样本（履约分数据源之一）：确定性序列，不掷骰。 */
  var cookMin = cookMin0;
  if (mode === 'self') {
    /* 自有骑手：回落 delivery 订单池，标渠道来源；食物成本由 delivery 签收链累计，
     * 本域不重复记（防双算③）。delivery 侧现金防双结补丁见 SPLICE。 */
    try {
      if (typeof delivPlaceOrder === 'function') {
        var do2 = delivPlaceOrder({ storeId: storeId, type: 'delivery', amount: amount, distKm: distKm });
        if (do2) {
          do2.channel = 'platform'; do2.platformId = platformId; do2.platformOrderId = o.id;
          o.deliveryOrderId = do2.id; o.status = '配送中';
          if (typeof do2._cookMin === 'number') cookMin = do2._cookMin;
        }
      }
    } catch (e) {}
  } else {
    /* 平台骑手：只记平台域账目与统计；食物成本同自有单口径累计到 delivery 当日
     * 食材累计，午夜由 delivTakeFoodCost 一次取走（§8.1），本域不另扣现金。 */
    try {
      var dst = GAME.state.delivery;
      if (dst) { if (!dst._foodByStore) dst._foodByStore = {}; dst._foodByStore[storeId] = (dst._foodByStore[storeId] || 0) + Math.round(baseAmount * PLAT_PARAMS.foodRate); }
    } catch (e) {}
  }
  /* 差评留档：原因按实情归（迟到→配送超时、出餐慢→出餐太慢，其余在
   * 口味不合/恶意差评间确定性轮换），申诉时拿订单实情对质。 */
  var review = null;
  if (bad) {
    var reason = opts.reviewReason || (!onTime ? '配送超时' : (cookMin != null && cookMin >= 15 ? '出餐太慢' : (st.seq % 3 === 0 ? '恶意差评' : '口味不合')));
    st.seq++;
    review = {
      id: 'PREV' + st.seq, day: day, storeId: storeId, platformId: platformId, orderId: o.id,
      rating: rating, reason: reason, text: PLAT_REVIEW_TEXT[reason] || '这单不满意。',
      onTime: onTime, cookMin: cookMin, distKm: distKm, amount: amount,
      status: '待处理', appealCount: 0, appealNextDay: null, lastGrounds: null, lastEvidence: null, removedDay: null,
    };
    st.reviews.push(review);
    if (st.reviews.length > PLAT_PARAMS.reviewsCap) st.reviews.splice(0, st.reviews.length - PLAT_PARAMS.reviewsCap);
    o.badReviewId = review.id;
  }
  f._hist.push({ day: day, orderId: o.id, cookMin: cookMin, onTime: onTime, bad: bad, cancelled: false, rating: rating, reviewId: review ? review.id : null });
  if (f._hist.length > 400) f._hist.splice(0, f._hist.length - 400);
  /* 活动与流量位的真实产出归因（只记单量/应收，不另动现金）。
   * orders 仍是吃到补贴的单数，totalOrders 是活动期全部单数。 */
  if (camp) {
    camp.totalOrders = (camp.totalOrders || 0) + 1;
    camp.revenueTotal = (camp.revenueTotal || 0) + merchantReceivable;
    camp.netTotal = (camp.netTotal || 0) + netReceivable;
    camp.foodTotal = (camp.foodTotal || 0) + Math.round(baseAmount * PLAT_PARAMS.foodRate);
    if (isNewGuest) {
      camp.newGuests = (camp.newGuests || 0) + 1;
      /* 新客沉淀：吃过一次记住我们，复购慢慢抬（每单 +0.01，封顶 60），
       * 以后自有外卖需求跟着涨；只抬复购读数，不另动现金。 */
      try {
        var dst2 = GAME.state.delivery;
        if (dst2 && dst2.stats && typeof dst2.stats.repurchase === 'number') {
          dst2.stats.repurchase = Math.min(60, Math.round((dst2.stats.repurchase + 0.01) * 100) / 100);
        }
      } catch (e) {}
    }
    if (subsidyTotal) {
      camp.orders++; camp.subsidyMerchantTotal += merchantSubsidy; camp.subsidyPlatformTotal += platSubsidy;
    }
  }
  platActiveBids(platformId, day).forEach(function (b) { b.orders++; b.revenue += merchantReceivable; });
  /* 本店履约分/评分/准时率/曝光随这一单即时更新（只算这一家店）。 */
  f.score = platComputeScore(f, day);
  f.fulfill = f.score;
  platStorefrontStats(f, day);
  f.exposure = platExposureOf(f, day);
  /* 结算批次：当日签收单汇成一批（生成在下单确认时建批，日界复核，见 dayTick）。 */
  var batch = platBatchFor(st, platformId, day, day + (c.settleDays || PLAT_PARAMS.settleDays[platformId]));
  batch.amount += netReceivable;
  batch.orderIds.push(o.id);
  o.settleId = batch.id;
  st.orders.push(o);
  if (st.orders.length > PLAT_PARAMS.ordersCap) st.orders.splice(0, st.orders.length - PLAT_PARAMS.ordersCap);
  /* v2.47 保量计数随单累加（只数签约后、周期内的单）。 */
  var deal = platActiveRebateDeal(platformId);
  if (deal && deal.status === '进行中' && day >= deal.startDay && day <= deal.endDay) {
    deal.ordersCount = (deal.ordersCount || 0) + 1;
    deal.techFeesTotal = (deal.techFeesTotal || 0) + techFee;
  }
  return o;
}
/* 按渠道份额为一家店生成平台单（总量由调用方给，本函数只切分平台部分）。 */
function platGenerateOrders(storeId, platformId, n, opts) {
  var out = [];
  for (var i = 0; i < (n || 0); i++) { var o = platRecordOrder(storeId, platformId, opts || {}); if (o) out.push(o); }
  return out;
}
/* SIM 分流生成点（补丁规格见 SPLICE）：总量 d 先切分，自有部分走 delivFromFlow
 * 原链，平台部分落平台域 / 自有骑手回落 delivery 池。未签约时与 delivFromFlow 等价。 */
function platFromFlow(store, d) {
  if (!store || !(d > 0)) return 0;
  var split = platSplitCounts(store.id, d);
  var made = 0;
  if (split.ownBase > 0) {
    try { if (typeof delivFromFlow === 'function') made += delivFromFlow(store, split.ownBase); else made += split.ownBase; } catch (e) { made += split.ownBase; }
  }
  /* v2.47 自家入口那份份额落自营渠道单（不抽佣、现金签收直达），
   * 总量仍是 d 切分，不多造单。 */
  for (var ci = 0; ci < (split.ownChannel || 0); ci++) {
    if (platRecordOwnChannelOrder(store.id, {})) made++;
  }
  PLAT_IDS.forEach(function (pid) {
    var n = split.byPlatform[pid] || 0;
    for (var i = 0; i < n; i++) { if (platRecordOrder(store.id, pid, {})) made++; }
  });
  return made;
}

/* ================= 结算（§8.2）：到期批次走 money.earn 带业务事件 ================= */
function platSettleDue(day) {
  var st = platformState();
  if (typeof day !== 'number') day = platDay();
  var total = 0, count = 0;
  st.settlements.forEach(function (s) {
    if (s.status !== '待结' || s.dueDay > day) return;
    var ok = false;
    try {
      if (GAME.mut && GAME.mut.money && GAME.mut.money.earn) {
        ok = GAME.mut.money.earn(s.amount, '平台结算到账：' + (PLAT_PROFILES[s.platformId] ? PLAT_PROFILES[s.platformId].name : s.platformId) + ' ' + s.id,
          { acct: 'platform_settle', bizRef: { type: 'platformSettlement', id: s.id, platformId: s.platformId }, memo: '平台结算 ' + s.id });
      }
    } catch (e) { ok = false; }
    if (ok || s.amount === 0) {
      s.status = '已结'; s.settledDay = day; total += s.amount; count++;
      st.orders.forEach(function (o) { if (o.settleId === s.id && o.status !== '配送中') o.status = '已结'; });
    }
  });
  if (count) platEvent(st, '结算', count + ' 个批次到账，共 ' + platMoney(total));
  return total;
}
/* 自有骑手平台单：delivery 订单签收后把平台单状态对齐（账目已在生成时确认应收）。 */
function platSyncSelfOrders(st) {
  try {
    var d = GAME.state.delivery;
    if (!d || !Array.isArray(d.orders)) return;
    var byId = {};
    d.orders.forEach(function (o) { byId[o.id] = o; });
    st.orders.forEach(function (o) {
      if (o.fulfillMode !== 'self' || !o.deliveryOrderId || o.status !== '配送中') return;
      var do2 = byId[o.deliveryOrderId];
      if (do2 && do2.state === 'signed') { o.status = '待结'; if (typeof do2.rating === 'number') o.rating = do2.rating; }
      if (do2 && (do2.state === 'cancelled' || do2.state === 'lost')) o.status = '已取消';
    });
  } catch (e) {}
}

/* ================= 日推进（订阅 GAME time，_day 幂等） ================= */
function platformDayTick(day) {
  var st = platformState();
  if (typeof day !== 'number') day = platDay();
  if (st._day === day) return st;
  var from = (st._day < 0) ? day : st._day + 1;
  for (var d = from; d <= day; d++) {
    /* 合同到期与重谈提示 */
    st.contracts.forEach(function (c) {
      if (c.status !== '生效') return;
      if (!c.renewHinted && d >= (c.renewHintDay || Infinity)) { c.renewHinted = true; platEvent(st, '重谈提示', (PLAT_PROFILES[c.platformId] ? PLAT_PROFILES[c.platformId].name : c.platformId) + ' 合同还有 ' + Math.max(0, c.expireDay - d) + ' 天到期，可以准备重谈'); }
      if (d >= c.expireDay) {
        c.status = '已到期';
        var ch = platChannel(c.platformId); if (ch && ch.contractId === c.id) { ch.state = '未入驻'; ch.contractId = null; ch.dualPricePct = 0; ch.campaignSharePct = 100; ch.dispatchTier = 'standard'; }
        st.storefronts.forEach(function (f) { if (f.platformId === c.platformId) { f.status = '已下线'; f.dualPricePct = 0; f.dualPrice = false; } });
        st.campaigns.forEach(function (x) { if (x.platformId === c.platformId && x.status === '进行中') { x.status = '已结束'; x.endedDay = d; } });
        st.bids.forEach(function (x) { if (x.platformId === c.platformId && x.status === '进行中') { x.status = '已结束'; x.endedDay = d; } });
        st.negotiations.forEach(function (x) { if (x.platformId === c.platformId && (x.status === '谈判中' || x.status === '待确认')) { x.status = '已结束'; x.endedDay = d; } });
        platVoidRebateDeals(c.platformId, d, '合同到期');
        platStopFoodSeal(st, c.platformId);
        platEvent(st, '合同到期', (PLAT_PROFILES[c.platformId] ? PLAT_PROFILES[c.platformId].name : c.platformId) + ' 合同到期，线上店已下线，未结款项仍按原账期结清');
      }
    });
    platExpireCampaignsBids(st, d);
    PLAT_IDS.forEach(function (pid) {
      var seal = st.shopOps && st.shopOps.seals ? st.shopOps.seals[pid] : null;
      if (seal && seal.status === '生效' && seal.untilDay != null && d > seal.untilDay) {
        seal.status = '已到期';
        platEvent(st, '食安封签', PLAT_PROFILES[pid].name + '餐盒的食安封签贴满了，要继续贴再续一期');
      }
    });
    platExpireNegotiations(st, d);
    platSettleRebateDeals(d); // v2.47 保量周期结束结算 / 待付赔款再试
    platChargeOwnChannel(d); // v2.47 自家入口当日维护与推广，扣不起自动暂停
    platSyncSelfOrders(st);
    platRecomputeAll(st, d);
    platSettleDue(d); // 到期检查：批次到期日 ≤ 当日即结算（逐日推进，快进一致）
  }
  st._day = day;
  try { if (GAME._bump) GAME._bump(); } catch (e) {}
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function platInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel) {
      GAME.sel.platScore = platScore;
      GAME.sel.platExposureFactor = platExposureFactor;
      GAME.sel.platRivalPromoFactor = platRivalPromoFactor;
      GAME.sel.platChannelShare = platChannelShare;
      GAME.sel.platPendingSettle = platPendingSettle;
      GAME.sel.platTakeRate = platTakeRate;
      GAME.sel.platTierFor = function (pid, opts) { var n = platNegotiate(pid, opts); return n ? n.tier : null; };
      GAME.sel.platNegotiate = platNegotiate;
      GAME.sel.platSplitCounts = platSplitCounts;
      GAME.sel.platCampaignCost = platCampaignCost;
      GAME.sel.platActiveCampaign = platActiveCampaign;
      GAME.sel.platActiveBid = platActiveBid;
      GAME.sel.platActiveBids = platActiveBids;
      GAME.sel.platSlotRivalBid = platSlotRivalBid;
      GAME.sel.platTerminatePenalty = platTerminatePenalty;
      GAME.sel.platDualPricePct = platDualPricePct;
      GAME.sel.platSubsidyShare = platSubsidyShare;
      GAME.sel.platCommissionFloor = platCommissionFloor;
      GAME.sel.platActiveNegotiation = platActiveNegotiation;
      GAME.sel.platNegotiationLeverage = platNegotiationLeverage;
      GAME.sel.platParseBidInput = platParseBidInput;
      GAME.sel.platParseAskInput = platParseAskInput;
      GAME.sel.platBadReviews = platBadReviews;
      GAME.sel.platAppealEvidence = platAppealEvidence;
      GAME.sel.platDispatchInfo = platDispatchInfo;
      GAME.sel.platRebatePreview = platRebatePreview;
      GAME.sel.platRebateProgress = platRebateProgress;
      GAME.sel.platOwnChannelInfo = platOwnChannelInfo;
      GAME.sel.platRatingExposureView = platRatingExposureView;
      GAME.sel.platCookWatch = platCookWatch;
      GAME.sel.platFoodSealInfo = platFoodSealInfo;
      GAME.sel.platCampaignReview = platCampaignReview;
    }
    if (GAME.mut) {
      if (!GAME.mut.platforms) GAME.mut.platforms = {};
      Object.assign(GAME.mut.platforms, {
        signContract: function (pid, opts) { return platSignContract(pid, opts); },
        renegotiate: function (pid) { return platRenegotiate(pid); },
        startCommissionNegotiation: function (pid) { return platStartCommissionNegotiation(pid); },
        commissionOffer: function (pid, askPct) { return platCommissionOffer(pid, askPct); },
        acceptCommissionOffer: function (pid) { return platAcceptCommissionOffer(pid); },
        abandonCommissionNegotiation: function (pid) { return platAbandonCommissionNegotiation(pid); },
        terminate: function (pid) { return platTerminate(pid); },
        setCampaign: function (pid, kind, opts) { return platSetCampaign(pid, kind, opts); },
        endCampaign: function (pid) { return platEndCampaign(pid); },
        setSubsidyShare: function (pid, pct) { return platSetSubsidyShare(pid, pct); },
        placeBid: function (pid, amount) { return platPlaceBid(pid, amount); },
        placeSlotBid: function (pid, slotId, amount) { return platPlaceSlotBid(pid, slotId, amount); },
        appealReview: function (reviewId, opts) { return platAppealReview(reviewId, opts); },
        replyReview: function (reviewId) { return platReplyReview(reviewId); },
        setFoodSeal: function (pid, opts) { return platSetFoodSeal(pid, opts); },
        setDispatchTier: function (pid, tierId) { return platSetDispatchTier(pid, tierId); },
        setFulfillMode: function (sid, pid, mode) { return platSetFulfillMode(sid, pid, mode); },
        setDualPrice: function (pid, pct) { return platSetDualPrice(pid, pct); },
        signRebateDeal: function (pid, tierId) { return platSignRebateDeal(pid, tierId); },
        openOwnChannel: function () { return platOpenOwnChannel(); },
        setOwnChannelPromo: function (tierId) { return platSetOwnChannelPromo(tierId); },
        pauseOwnChannel: function () { return platPauseOwnChannel(); },
        resumeOwnChannel: function () { return platResumeOwnChannel(); },
        recordOwnChannelOrder: function (sid, opts) { return platRecordOwnChannelOrder(sid, opts); },
        v247Tick: function (day) { return platV247Tick(day); },
        settleDue: function (day) { return platSettleDue(day); },
        generateOrders: function (sid, pid, n, opts) { return platGenerateOrders(sid, pid, n, opts); },
        fromFlow: function (store, d) { return platFromFlow(store, d); },
      });
    }
    return true;
  } catch (e) { return false; }
}
platInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { platformDayTick(platDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：配送管理中心「平台运营」模块 + 单店平台店块 =================
 * 文案只写平台名、费率、账期、评分、单量、到期天数这些经营事实。 */
var platTab = 'meituan';
var platConfirmTerminate = null; // 解约两段确认：先点一次亮出后果，再点一次才真解约
var platConfirmMajor = null; // 大额活动/封签被大事门拦下后，再点一次才算老板拍板
function platToast(text) { try { if (typeof toastMsg === 'function') toastMsg(text); } catch (e) {} }
function platKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function platCenterHome(el, B, d) {
  if (!el) return;
  var st = platformState();
  var day = platDay();
  var share = platChannelShare();
  var cards = st.channels.map(function (ch) {
    var c = ch.contractId ? platContract(ch.contractId) : platActiveContract(ch.id);
    var nego = platNegotiate(ch.id, {});
    var rate = platTakeRate(ch.id);
    var rows;
    if (c && c.status === '生效') {
      var camp = platActiveCampaign(ch.id, day);
      var bids = platActiveBids(ch.id, day);
      var dual = platDualPricePct(ch.id);
      var penalty = platTerminatePenalty(ch.id);
      var neg = platActiveNegotiation(ch.id);
      var sharePct = platSubsidyShare(ch.id);
      var dinfo = platDispatchInfo(ch.id);
      var rebateProg = platRebateProgress(ch.id);
      var rebatePv = platRebatePreview(ch.id);
      var opsView = platRatingExposureView(ch.id);
      var cookWatch = platCookWatch(ch.id);
      var campReview = platCampaignReview(ch.id);
      var bads = platBadReviews(ch.id).slice(-3).reverse();
      var avgRating = (function () { var fs = st.storefronts.filter(function (f) { return f.platformId === ch.id && f.status === '营业中'; }); return fs.length ? fs.reduce(function (n, f) { return n + (f.rating || 4.5); }, 0) / fs.length : 4.5; })();
      rows = '<div class="kvR"><span>合同</span><b>' + c.tier + ' 档 · 技术服务费 ' + c.commission + '%</b></div>' +
        '<div class="kvR"><span>到期</span><b>' + platFmtDate(c.expireDay) + '（还有 ' + Math.max(0, c.expireDay - day) + ' 天）</b></div>' +
        '<div class="kvR"><span>结算账期</span><b>' + (ch.id === 'meituan' ? '每周结一次，T+7 到账' : 'T+3 到账') + '</b></div>' +
        '<div class="kvR"><span>近 30 天实际抽佣</span><b>' + (rate ? (rate * 100).toFixed(1) + '%' : '暂无平台单') + '</b></div>' +
        '<div class="kvR"><span>门店评分</span><b>' + avgRating.toFixed(2) + ' 分 · 近 7 天准时率 ' + (dinfo.onTimeRate == null ? '暂无单' : Math.round(dinfo.onTimeRate * 100) + '%') + '</b></div>' +
        /* 评分与曝光近况：哪家店靠前、被什么拖着，一眼看清 */
        opsView.rows.slice(0, 3).map(function (r) {
          return '<div class="kvR"><span>' + r.storeName + '</span><b>评分 ' + r.rating.toFixed(2) + ' · 在' + ch.name + '排' + r.position +
            (r.drags.length ? ' · ' + r.drags.join('、') : ' · 近 7 天没出岔子') + '</b></div>';
        }).join('') +
        (cookWatch.worst !== '正常'
          ? cookWatch.rows.filter(function (r) { return r.level === '超标' || r.level === '留意'; }).slice(0, 2).map(function (r) {
              return '<div class="kvR"><span>出餐' + r.level + ' · ' + r.storeName + '</span><b>平均 ' + r.cookAvg + ' 分钟出餐' +
                (r.kitchenUse != null ? ' · 后厨忙到 ' + Math.round(r.kitchenUse * 100) + '%' : '') + '。' + r.advice + '</b></div>';
            }).join('')
          : '<div class="kvR"><span>出餐</span><b>各店出餐都在 ' + cookWatch.warnMin + ' 分钟以内，客人不用干等</b></div>') +
        (opsView.seal.active
          ? '<div class="kvR"><span>食安封签</span><b>餐盒都贴着封签，贴到' + platFmtDate(opsView.seal.untilDay) + '，客人拆封前能看出没被打开过</b></div>'
          : '<button class="actBtn" data-platseal="' + ch.id + '">餐盒贴食安封签 · ' + opsView.seal.days + ' 天 · ' + platMoney(opsView.seal.cost) + ' · 差评会少一些</button>') +
        (campReview
          ? '<div class="kvR"><span>活动复盘 · ' + campReview.label + '</span><b>跑了 ' + campReview.totalOrders + ' 单，活动多带来的约 ' + campReview.incrementalOrders +
            ' 单 · 投入 ' + platMoney(campReview.spend) + '（预算 ' + platMoney(campReview.budget) + '、商家补贴 ' + platMoney(campReview.subsidyMerchantTotal) +
            '，平台补了 ' + platMoney(campReview.subsidyPlatformTotal) + '）· ' + (campReview.profit >= 0 ? '赚回 ' : '还差 ') + platMoney(Math.abs(campReview.profit)) +
            (campReview.roi != null ? ' · 回报率 ' + Math.round(campReview.roi * 100) + '%' : '') + '。' + campReview.verdict + '</b></div>'
          : '') +
        /* 抽成谈判桌 */
        (neg
          ? '<div class="kvR"><span>谈抽成</span><b>' + (neg.rounds.length ? '平台回价 ' + neg.counterPct + '%' : '已开谈，还没出价') + ' · 还能谈 ' + neg.roundsLeft + ' 轮</b></div>' +
            (neg.leverageBasis.length ? '<div class="kvR"><span>我们的筹码</span><b>' + neg.leverageBasis.join('、') + '</b></div>' : '') +
            (neg.roundsLeft > 0
              ? [0.4, 0.8].map(function (drop) { var ask = Math.round((c.commission - drop) * 10) / 10; return ask > 0 ? '<button class="actBtn" data-platnegoffer="' + ch.id + ':' + ask + '">要价 ' + ask + '%' + (neg.rounds.length ? ' · 续谈费 ' + platMoney(PLAT_PARAMS.negotiation.roundFee) : '') + '</button>' : ''; }).join('')
                + '<div style="display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap">'
                + '<label style="font-size:12px;color:var(--mut);font-weight:700">自己填要价</label>'
                + '<input type="number" data-plataskinput="' + ch.id + '" min="0.1" max="' + Math.round((c.commission - 0.1) * 10) / 10 + '" step="0.1" inputmode="decimal" placeholder="比现费率 ' + c.commission + '% 低" style="width:130px;min-height:36px;padding:4px 8px;border-radius:8px;border:1px solid var(--line,#334);background:transparent;color:inherit">'
                + '<span style="font-size:12px;color:var(--mut);font-weight:700">%</span>'
                + '<button class="actBtn" data-plataskcustom="' + ch.id + '">按这个要价谈' + (neg.rounds.length ? ' · 续谈费 ' + platMoney(PLAT_PARAMS.negotiation.roundFee) : '') + '</button></div>'
              : '') +
            (neg.rounds.length && neg.counterPct < c.commission ? '<button class="actBtn" data-platnegaccept="' + ch.id + '">接受回价 ' + neg.counterPct + '% · 立即生效</button>' : '') +
            '<button class="actBtn" data-platnegquit="' + ch.id + '">这一桌先散了 · 费率不变</button>'
          : (typeof c.renegNextDay === 'number' && day < c.renegNextDay
            ? '<div class="kvR"><span>谈抽成</span><b>' + platFmtDate(c.renegNextDay) + '以后再谈</b></div>'
            : '<button class="actBtn" data-platnegstart="' + ch.id + '">约平台谈抽成 · 商务费用 ' + platMoney(PLAT_PARAMS.negotiation.sessionFee) + ' · 可谈 ' + PLAT_PARAMS.negotiation.maxRounds + ' 轮</button>')) +
        /* 保量返佣 */
        (rebateProg
          ? '<div class="kvR"><span>保量返佣</span><b>「' + rebateProg.label + '」已跑 ' + rebateProg.orders + ' 单，目标 ' + rebateProg.target + ' 单，还剩 ' + rebateProg.daysLeft + ' 天' +
            (rebateProg.status === '待付赔款' ? ' · 没冲到，赔付挂着等现金' : rebateProg.shortfall ? ' · 还差 ' + rebateProg.shortfall + ' 单，现在停下要赔 ' + platMoney(rebateProg.penaltyIfMiss) : ' · 已冲到，跑完返 ' + platMoney(rebateProg.rebateIfHit)) + '</b></div>'
          : '<div class="kvR"><span>保量返佣</span><b>签 30 天保单量，冲到平台返技术服务费的一部分，冲不到按差的单数赔 · 近 30 天我们跑了 ' + rebatePv.vol30 + ' 单</b></div>' +
            rebatePv.tiers.map(function (t) {
              return '<button class="actBtn" data-platrebase="' + ch.id + ':' + t.tierId + '">签「' + t.label + '」保量 · 30 天冲 ' + t.target + ' 单 · 冲到返技术服务费 ' + t.rebatePct + '% · 签约费 ' + platMoney(rebatePv.signFee) + '</button>';
            }).join('')) +
        /* 活动与补贴分摊 */
        (camp
          ? '<div class="kvR"><span>活动</span><b>「' + camp.label + '」跑到 ' + platFmtDate(camp.endDay) + ' · 每单满减商家担 ' + camp.merchantSharePct + '%、平台担 ' + camp.platformSharePct + '% · 已补贴 ' + camp.orders + ' 单' + (camp.kind === 'newguest' ? ' · 新客来了 ' + (camp.newGuests || 0) + ' 位' : '') + '</b></div>' +
            '<button class="actBtn" data-platendcamp="' + ch.id + '">提前结束活动 · 已投预算不退</button>'
          : '<div class="kvR"><span>满减分摊</span><b>下一期活动商家担 ' + sharePct + '%、平台担 ' + (100 - sharePct) + '%</b></div>' +
            PLAT_PARAMS.subsidyShares.filter(function (p) { return p !== sharePct; }).map(function (p) {
              return '<button class="actBtn" data-platshare="' + ch.id + ':' + p + '">满减改商家担 ' + p + '%' + (p < sharePct ? ' · 每单少扣、投放预算贵一些' : ' · 投放预算便宜些') + '</button>';
            }).join('') +
            '<button class="actBtn" data-platcamp="' + ch.id + ':manjian">发「满30减6」活动 · 7 天 · 投放预算 ' + platMoney(platCampaignCost(ch.id, 'manjian')) + '</button>' +
            '<button class="actBtn" data-platcamp="' + ch.id + ':freedeliv">发「免配送费」活动 · 5 天 · 投放预算 ' + platMoney(platCampaignCost(ch.id, 'freedeliv')) + '</button>' +
            '<button class="actBtn" data-platcamp="' + ch.id + ':festival">报「大促专场满40减8」· 3 天大流量 · 投放预算 ' + platMoney(platCampaignCost(ch.id, 'festival')) + ' · 履约分够格才给报</button>' +
            '<button class="actBtn" data-platcamp="' + ch.id + ':newguest">发「新客首单满25减10」· 7 天 · 投放预算 ' + platMoney(platCampaignCost(ch.id, 'newguest')) + ' · 只补新客那一单</button>') +
        /* 流量位竞价 */
        bids.map(function (b) {
          return '<div class="kvR"><span>' + (b.slotLabel || '竞价排名') + '</span><b>出价 ' + platMoney(b.amount) + '，靠前到 ' + platFmtDate(b.endDay) + ' · 已带来 ' + (b.orders || 0) + ' 单</b></div>';
        }).join('') +
        Object.keys(PLAT_PARAMS.bidSlots).filter(function (sid) { return !platActiveBid(ch.id, day, sid); }).map(function (sid) {
          var slot = PLAT_PARAMS.bidSlots[sid];
          var amt = Math.round(slot.reserve * 1.5);
          return '<button class="actBtn" data-platslotbid="' + ch.id + ':' + sid + ':' + amt + '">竞「' + slot.label + '」' + slot.days + ' 天 · 出价 ' + platMoney(amt) + ' · 同行也在出价，中标才付费</button>'
            + '<div style="display:flex;gap:6px;align-items:center;margin-top:6px;flex-wrap:wrap">'
            + '<label style="font-size:12px;color:var(--mut);font-weight:700">「' + slot.label + '」自己填出价</label>'
            + '<input type="number" data-platbidinput="' + ch.id + ':' + sid + '" min="' + slot.reserve + '" max="' + (PLAT_PARAMS.bidMax * 2) + '" step="100" inputmode="numeric" placeholder="起价 ' + platMoney(slot.reserve) + '，最高 ' + platMoney(PLAT_PARAMS.bidMax * 2) + '" style="width:170px;min-height:36px;padding:4px 8px;border-radius:8px;border:1px solid var(--line,#334);background:transparent;color:inherit">'
            + '<button class="actBtn" data-platbidcustom="' + ch.id + ':' + sid + '">按这个价竞「' + slot.label + '」· 中标才付费</button></div>';
        }).join('') +
        /* 骑手调度 */
        '<div class="kvR"><span>骑手调度</span><b>' + dinfo.label + (dinfo.feePerOrder > 0 ? ' · 每单加 ' + platMoney(dinfo.feePerOrder) : dinfo.feePerOrder < 0 ? ' · 每单省 ' + platMoney(-dinfo.feePerOrder) : '') + ' · 准时率约 ' + Math.round(dinfo.expectedOnTimeRate * 100) + '%</b></div>' +
        Object.keys(PLAT_PARAMS.dispatchTiers).filter(function (tid) { return tid !== dinfo.tier; }).map(function (tid) {
          var t = PLAT_PARAMS.dispatchTiers[tid];
          return '<button class="actBtn" data-platdispatch="' + ch.id + ':' + tid + '">骑手改「' + t.label + '」· 准时率约 ' + Math.round(t.onTimeBase * 100) + '%' + (t.feePerOrder > 0 ? ' · 每单加 ' + platMoney(t.feePerOrder) : t.feePerOrder < 0 ? ' · 每单省 ' + platMoney(-t.feePerOrder) : '') + '</button>';
        }).join('') +
        /* 差评申诉 */
        (bads.length
          ? bads.map(function (r) {
              var evd = platAppealEvidence(r);
              return '<div class="kvR"><span>差评 · ' + r.reason + '</span><b>「' + r.text + '」' + (r.status === '申诉未过' ? ' · 已申诉未过' : '') +
                (typeof r.repliedDay === 'number' ? ' · 已回复安抚' : '') + '</b></div>' +
                (typeof r.repliedDay === 'number' ? '' :
                  '<button class="actBtn" data-platreply="' + r.id + '">回复这条差评 · 附安抚券 ' + platMoney(PLAT_PARAMS.replyCoupon) + '，客人会把星级抬一星</button>') +
                '<button class="actBtn" data-platappeal="' + r.id + '">申诉这条差评 · 附' + evd.recommendedGrounds + ' · 举证费 ' + platMoney(PLAT_PARAMS.appeal.fee) + '</button>';
            }).join('')
          : '<div class="kvR"><span>差评</span><b>近来没有待处理的差评</b></div>') +
        '<div class="kvR"><span>外卖价</span><b>' + (dual ? '比堂食高 ' + dual + '%，每单多赚、单量会少一些' : '与堂食同价') + '</b></div>' +
        PLAT_PARAMS.dualPriceSteps.filter(function (p) { return p !== dual; }).map(function (p) {
          return '<button class="actBtn" data-platdual="' + ch.id + ':' + p + '">' + (p ? '外卖价改高 ' + p + '% · 单量少一些' : '外卖价改回与堂食同价') + '</button>';
        }).join('') +
        '<button class="actBtn" data-platterm="' + ch.id + '">' + (platConfirmTerminate === ch.id
          ? '再点一次确认解约 · 付违约金 ' + platMoney(penalty) + '，线上店下线'
          : '提前解约 · 违约金 ' + platMoney(penalty) + ' · 未结款照常到账') + '</button>';
    } else {
      rows = '<div class="kvR"><span>现在能谈到</span><b>' + nego.tier + ' 档 · 技术服务费 ' + nego.commission + '%</b></div>' +
        '<div class="kvR"><span>结算账期</span><b>' + (ch.id === 'meituan' ? '每周结一次，T+7 到账' : 'T+3 到账') + '</b></div>' +
        (nego.nextHint ? '<div class="kvR"><span>再往上</span><b>' + nego.nextHint + '</b></div>' : '') +
        '<button class="actBtn" data-platsign="' + ch.id + '">谈入驻 · 签 12 个月</button>';
    }
    return '<div class="miniCard glass" style="flex:1;min-width:260px"><h4>' + ch.name + ' · ' + ch.state + '</h4>' + rows + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">' + ch.note + '</div></div>';
  }).join('');
  var evRows = st.events.slice(-6).reverse().map(function (e) { return '<div class="kvR"><span>' + platFmtDate(e.day) + ' · ' + e.kind + '</span><b>' + e.text + '</b></div>'; }).join('');
  /* 自营渠道与自家骑手运力（文案只写顾客、单量、钱这些经营事） */
  var ocInfo = platOwnChannelInfo();
  var ownCard = '<div class="miniCard glass" style="margin-top:10px"><h4>自家点单入口 · ' + ocInfo.status + '</h4>' +
    (ocInfo.status === '未开通'
      ? '<div class="kvR"><span>还没开</span><b>顾客只能从平台下单，每单都要给平台抽佣。开一个自家入口，顾客直接在我们这儿下单，自家骑手送，钱签收就到账</b></div>' +
        '<button class="actBtn" data-platownopen="1">开通自家点单入口 · ' + platMoney(ocInfo.openFee) + '，之后每天维护 ' + platMoney(ocInfo.maintenancePerDay) + '</button>'
      : '<div class="kvR"><span>今日自家单</span><b>' + ocInfo.todayOrders + ' 单 · 累计 ' + ocInfo.orders + ' 单 · 累计接单 ' + platMoney(ocInfo.revenue) + ' · 少给平台抽佣约 ' + platMoney(ocInfo.savedCommission) + '</b></div>' +
        '<div class="kvR"><span>每天花销</span><b>维护 ' + platMoney(ocInfo.maintenancePerDay) + (ocInfo.promoCostPerDay ? ' · 推广「' + ocInfo.promoLabel + '」' + platMoney(ocInfo.promoCostPerDay) : ' · 还没推广') + (ocInfo.status === '已暂停' ? ' · 暂停中，不扣钱' : '') + '</b></div>' +
        (ocInfo.status === '营业中'
          ? ocInfo.promoTiers.filter(function (t) { return t.tierId !== ocInfo.promoTier; }).map(function (t) {
              return '<button class="actBtn" data-platownpromo="' + t.tierId + '">推广改「' + t.label + '」' + (t.costPerDay ? ' · 每天 ' + platMoney(t.costPerDay) + '，来单更多' : ' · 不再花推广钱') + '</button>';
            }).join('') +
            '<button class="actBtn" data-platownpause="1">暂停自家入口 · 不再扣维护和推广</button>'
          : '<button class="actBtn" data-platownresume="1">恢复自家入口 · 今天先付 ' + platMoney(ocInfo.maintenancePerDay + ocInfo.promoCostPerDay) + '</button>')) +
    '</div>';
  var capInfo = null;
  try { if (GAME.sel && GAME.sel.delivCapacityInfo) capInfo = GAME.sel.delivCapacityInfo(); } catch (e) { capInfo = null; }
  var capCard = '';
  if (capInfo) {
    capCard = '<div class="miniCard glass" style="margin-top:10px"><h4>自家骑手运力 · ' + capInfo.label + '</h4>' +
      '<div class="kvR"><span>现在人手</span><b>自家骑手 ' + capInfo.selfRiders + ' 人（空闲 ' + capInfo.idleSelf + ' 人' + (capInfo.tempRiders ? '，含增援 ' + capInfo.tempRiders + ' 人' : '') + '）· 等着派单 ' + capInfo.readyOrders + ' 单</b></div>' +
      '<div class="kvR"><span>每天花销</span><b>' + (capInfo.dailyCost ? platMoney(capInfo.dailyCost) + '（' + capInfo.storeCount + ' 家店）' : '不另花钱') + '</b></div>' +
      capInfo.plans.filter(function (p) { return p.planId !== capInfo.plan; }).map(function (p) {
        return '<button class="actBtn" data-delivcap="' + p.planId + '">运力改「' + p.label + '」' + (p.dailyCost ? ' · 每天 ' + platMoney(p.dailyCost) : ' · 不另花钱') + ' · ' + p.note + '</button>';
      }).join('') + '</div>';
  }
  el.innerHTML = '<h4>平台运营</h4>' +
    platKpiRow([
      ['待结金额', platMoney(platPendingSettle()), '平台单已确认、还没到账期的钱'],
      ['平台单占营收', (share * 100).toFixed(1) + '%', share > PLAT_PARAMS.riskShareStrong ? '外卖大头走平台，平台改规则时影响大' : share > PLAT_PARAMS.riskShareHint ? '平台占比偏高，留意平台规则变化' : '自有渠道仍是主力'],
      ['今日平台单', st.orders.filter(function (o) { return o.day === day; }).length + ' 单', '两家平台合计'],
      ['线上店', st.storefronts.filter(function (f) { return f.status === '营业中'; }).length + ' 家营业中', '每家门店在每个平台一家店'],
    ]) +
    (st.contracts.some(function (c) { return c.status === '生效'; })
      ? '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">' + cards + '</div>'
      : '<div style="display:flex;gap:10px;flex-wrap:wrap;margin-top:10px">' + cards + '</div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">尚未入驻任何平台，可先从谈判桌看看条件。</div>') +
    ownCard + capCard +
    (evRows ? '<div class="miniCard glass" style="margin-top:10px"><h4>平台往来</h4>' + evRows + '</div>' : '');
  el.querySelectorAll('[data-platsign]').forEach(function (b) {
    b.addEventListener('click', function () { platSignContract(b.dataset.platsign, {}); platCenterHome(el, B, d); });
  });
  function platAct(result, okText) {
    if (!result || !result.ok) { platToast(result && result.reason ? result.reason : '这一步没办成。'); }
    else if (okText) platToast(okText);
    platCenterHome(el, B, d);
  }
  el.querySelectorAll('[data-platcamp]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platcamp.split(':');
      var key = 'camp:' + b.dataset.platcamp;
      var r = platSetCampaign(parts[0], parts[1], platConfirmMajor === key ? { founderConfirmed: true } : {});
      if (r && !r.ok && r.needFounderConfirm) { platConfirmMajor = key; platToast(r.reason + '再点一次活动按钮确认。'); platCenterHome(el, B, d); return; }
      platConfirmMajor = null;
      platAct(r, r && r.ok ? '✔ 「' + r.campaign.label + '」已上线，' + r.campaign.days + ' 天，预算 ' + platMoney(r.cost) + ' 已付。' : null);
    });
  });
  el.querySelectorAll('[data-platrebase]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platrebase.split(':');
      var r = platSignRebateDeal(parts[0], parts[1]);
      platAct(r, r && r.ok ? '✔ 保量签了，30 天冲 ' + r.target + ' 单，冲到返钱、冲不到赔钱。' : null);
    });
  });
  el.querySelectorAll('[data-platownopen]').forEach(function (b) {
    b.addEventListener('click', function () { platAct(platOpenOwnChannel(), '✔ 自家点单入口开通了，顾客能直接在我们这儿下单。'); });
  });
  el.querySelectorAll('[data-platownpromo]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = platSetOwnChannelPromo(b.dataset.platownpromo);
      platAct(r, r && r.ok ? '✔ 推广已改「' + r.label + '」。' : null);
    });
  });
  el.querySelectorAll('[data-platownpause]').forEach(function (b) {
    b.addEventListener('click', function () { platAct(platPauseOwnChannel(), '自家入口已暂停，不再扣维护和推广。'); });
  });
  el.querySelectorAll('[data-platownresume]').forEach(function (b) {
    b.addEventListener('click', function () { platAct(platResumeOwnChannel(), '✔ 自家入口恢复营业。'); });
  });
  el.querySelectorAll('[data-delivcap]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = null;
      try { r = GAME.mut.delivery.setCapacityPlan(b.dataset.delivcap); } catch (e) { r = null; }
      platAct(r, r && r.ok ? '✔ 运力已改「' + r.label + '」。' : null);
    });
  });
  el.querySelectorAll('[data-platendcamp]').forEach(function (b) {
    b.addEventListener('click', function () { platAct(platEndCampaign(b.dataset.platendcamp), '活动已提前结束。'); });
  });
  /* v2.61 孤儿清理：旧 data-platbid 绑定已删（界面早已改走流量位竞价
   * data-platslotbid / data-platbidcustom）；platPlaceBid 本体与
   * GAME.mut.platforms.placeBid 保留，旧档里的竞价排名照常结算。 */
  el.querySelectorAll('[data-platdual]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platdual.split(':');
      var r = platSetDualPrice(parts[0], +parts[1]);
      platAct(r, r && r.ok ? (r.pct ? '✔ 外卖价已改高 ' + r.pct + '%，每单多赚、单量会少一些。' : '✔ 外卖价已改回与堂食同价。') : null);
    });
  });
  /* v2.61 孤儿清理：旧 data-platreneg 绑定已删（界面早已改走多轮谈判桌
   * data-platnegstart 一组）；platRenegotiate 本体与
   * GAME.mut.platforms.renegotiate 保留，与谈判桌共用冷却照旧。 */
  el.querySelectorAll('[data-platnegstart]').forEach(function (b) {
    b.addEventListener('click', function () { platAct(platStartCommissionNegotiation(b.dataset.platnegstart), '✔ 已约上平台谈抽成，出个价试试。'); });
  });
  el.querySelectorAll('[data-platnegoffer]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platnegoffer.split(':');
      var r = platCommissionOffer(parts[0], +parts[1]);
      platAct(r, r && r.ok ? (r.deal ? '✔ 谈成了，技术服务费降到 ' + r.commission + '%。' : '平台回价 ' + r.counterPct + '%，还能谈 ' + r.roundsLeft + ' 轮。') : null);
    });
  });
  el.querySelectorAll('[data-plataskcustom]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pid = b.dataset.plataskcustom;
      var input = el.querySelector('[data-plataskinput="' + pid + '"]');
      var c = platActiveContract(pid);
      var parsed = platParseAskInput(input ? input.value : '', c ? c.commission : 0);
      if (!parsed.ok) { platToast(parsed.reason); if (input && input.focus) input.focus(); return; }
      var r = platCommissionOffer(pid, parsed.askPct);
      platAct(r, r && r.ok ? (r.deal ? '✔ 谈成了，技术服务费降到 ' + r.commission + '%。' : '要价 ' + parsed.askPct + '%，平台回价 ' + r.counterPct + '%，还能谈 ' + r.roundsLeft + ' 轮。') : null);
    });
  });
  el.querySelectorAll('[data-platnegaccept]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = platAcceptCommissionOffer(b.dataset.platnegaccept);
      platAct(r, r && r.ok ? '✔ 已接受回价，技术服务费降到 ' + r.commission + '%，后续每单按新费率。' : null);
    });
  });
  el.querySelectorAll('[data-platnegquit]').forEach(function (b) {
    b.addEventListener('click', function () { platAct(platAbandonCommissionNegotiation(b.dataset.platnegquit), '这一桌先散了，费率不变。'); });
  });
  el.querySelectorAll('[data-platshare]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platshare.split(':');
      var r = platSetSubsidyShare(parts[0], +parts[1]);
      platAct(r, r && r.ok ? '✔ 下一期活动满减商家担 ' + r.merchantSharePct + '%、平台担 ' + r.platformSharePct + '%。' : null);
    });
  });
  el.querySelectorAll('[data-platslotbid]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platslotbid.split(':');
      var r = platPlaceSlotBid(parts[0], parts[1], +parts[2]);
      platAct(r, r && r.ok ? (r.won ? '✔ 中标了，位置靠前 ' + r.bid.days + ' 天，已付 ' + platMoney(r.cost) + '。' : '没中标，同行出到 ' + platMoney(r.rivalBid) + '，没花钱，明天再竞。') : null);
    });
  });
  el.querySelectorAll('[data-platbidcustom]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platbidcustom.split(':');
      var input = el.querySelector('[data-platbidinput="' + parts[0] + ':' + parts[1] + '"]');
      var parsed = platParseBidInput(input ? input.value : '', parts[1]);
      if (!parsed.ok) { platToast(parsed.reason); if (input && input.focus) input.focus(); return; }
      var r = platPlaceSlotBid(parts[0], parts[1], parsed.amount);
      platAct(r, r && r.ok ? (r.won ? '✔ 中标了，位置靠前 ' + r.bid.days + ' 天，已付 ' + platMoney(r.cost) + '。' : '没中标，同行出到 ' + platMoney(r.rivalBid) + '，没花钱，明天再竞。') : null);
    });
  });
  el.querySelectorAll('[data-platdispatch]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platdispatch.split(':');
      var r = platSetDispatchTier(parts[0], parts[1]);
      platAct(r, r && r.ok ? '✔ 骑手已改「' + r.label + '」，准时率约 ' + Math.round(r.expectedOnTimeRate * 100) + '%。' : null);
    });
  });
  el.querySelectorAll('[data-platreply]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = platReplyReview(b.dataset.platreply);
      platAct(r, r && r.ok ? '✔ 已回复安抚，客人把星级抬了一星。' : null);
    });
  });
  el.querySelectorAll('[data-platseal]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pid = b.dataset.platseal, key = 'seal:' + pid;
      var r = platSetFoodSeal(pid, platConfirmMajor === key ? { founderConfirmed: true } : {});
      if (r && !r.ok && r.needFounderConfirm) { platConfirmMajor = key; platToast(r.reason + '再点一次封签按钮确认。'); platCenterHome(el, B, d); return; }
      platConfirmMajor = null;
      platAct(r, r && r.ok ? '✔ 餐盒贴上食安封签了，贴到' + platFmtDate(r.info.untilDay) + '。' : null);
    });
  });
  el.querySelectorAll('[data-platappeal]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = platAppealReview(b.dataset.platappeal, {});
      platAct(r, r && r.ok ? (r.success ? '✔ 申诉成功，差评已移除，门店评分回升。' : '申诉没通过，差评还在，举证费已花。') : null);
    });
  });
  el.querySelectorAll('[data-platterm]').forEach(function (b) {
    b.addEventListener('click', function () {
      var pid = b.dataset.platterm;
      if (platConfirmTerminate !== pid) { platConfirmTerminate = pid; platCenterHome(el, B, d); return; }
      platConfirmTerminate = null;
      var r = platTerminate(pid);
      platAct(r, r && r.ok ? '✔ 已解约，违约金 ' + platMoney(r.penalty) + ' 已付，线上店下线，未结款照常到账。' : null);
    });
  });
}
/* 单店平台店块数据口：返回 HTML 串，供门店工作台配送块下方嵌入（挂靠见 SPLICE）。 */
function platStorefrontHTML(storeId) {
  var st = platformState();
  var day = platDay();
  var fs = st.storefronts.filter(function (f) { return f.storeId === storeId; });
  if (!fs.length) return '<div style="font-size:12px;color:var(--mut);font-weight:700">这家店还没有线上店，先在配送管理中心的平台运营里谈入驻。</div>';
  var qaF = 1;
  try { if (typeof qaPlatformFactor === 'function') qaF = qaPlatformFactor(); } catch (e) { qaF = 1; }
  var qaNote = (qaF > 0 && qaF < 1)
    ? '<div style="font-size:12px;color:#F5C86B;font-weight:700">食安口碑还没补回来，平台上愿意点开咱们店的人比平常少约 ' + Math.round((1 - qaF) * 100) + '%；把召回收干净、把证书拿到手，人气会跟着回来。</div>'
    : '';
  return qaNote + fs.map(function (f) {
    var today = st.orders.filter(function (o) { return o.storeId === storeId && o.platformId === f.platformId && o.day === day; });
    var net = today.reduce(function (n, o) { return n + (o.netReceivable || 0); }, 0);
    return '<div class="kvR"><span>' + (PLAT_PROFILES[f.platformId] ? PLAT_PROFILES[f.platformId].name : f.platformId) + ' · ' + f.status + '</span>' +
      '<b>履约分 ' + Math.round(f.score) + ' · 评分 ' + (f.rating || 4.5).toFixed(2) + ' · 准时率 ' + (f.onTimeRate == null ? '暂无单' : Math.round(f.onTimeRate * 100) + '%') + (f.badReviewCount ? ' · 待处理差评 ' + f.badReviewCount + ' 条' : '') + ' · 今日 ' + today.length + ' 单 · 净应收 ' + platMoney(net) + ' · ' + (f.fulfillMode === 'self' ? '自家骑手送' : '平台骑手送') + '</b></div>';
  }).join('');
}
function platStorefrontData(storeId) {
  var st = platformState();
  return st.storefronts.filter(function (f) { return f.storeId === storeId; }).map(function (f) {
    return { platformId: f.platformId, score: f.score, exposure: f.exposure, fulfillMode: f.fulfillMode, status: f.status, rating: f.rating, onTimeRate: f.onTimeRate, badReviewCount: f.badReviewCount };
  });
}

PLATFORM_READY = true;
