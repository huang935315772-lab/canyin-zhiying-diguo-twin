/* ================= 会员与私域 · 真账台账（sandbox/member/member.js） =================
 * 依据 MEMBER-DESIGN.md 一期范围（稿 §15 一期行）实现：
 *   · member 域懒种子与接管迁移：首次访问读 customers.members 的
 *     total / stored / bySeg 作初值，此后 member 域是唯一来源；
 *     customers.members 改为派生展示（本模块回填，补丁规格见 MEMBER-SPLICE.md）。
 *   · 四级体系（注册 / 银卡 / 金卡 / 黑金）：成长值只认实付（赠额不计、
 *     积分抵现部分不计、退款回扣）；升级即时；降级走年检（70% 保级线 +
 *     90 天补量期 + 一次最多降一级）。
 *   · 积分三笔账（发放 / 核销 / 过期）：100 积分 = ¥1，抵现单笔 ≤ 应付 20%，
 *     24 个月滚动过期；负债台账 liabilityYuan 恒等（未用积分 ÷ 100）。
 *   · 储值三段账：充值（现金只进本金、负债 += 本金 + 赠额）/ 消费（按本金
 *     占比转收入、赠额核销单列）/ 退款（本金退、赠额废、5 日到账）；
 *     单卡限额 ¥5,000；存管备付 30%（sel.storedEscrowFrozen 只约束储值池
 *     自身出账——退款走 spend 的 fromStoredPool 标记，不拦普通经营支出，
 *     v1.5.1 修复）；§5.5 三条红线硬拦。
 *   · 会员让利日结：memberDayTick 订阅 GAME 'time' 按天幂等自跑，按渗透率
 *     45% 种子口径推导会员消费，汇总各级让利（收入抵减口径，只记台账，
 *     不动 SIM 已结算营收）；接管后 30 天宽限期只演化不惩罚（不触发降级
 *     年检与流失预警）。
 *   · finance 快照三行只读口：sel.storedLiability / sel.pointsLiability /
 *     sel.memberConcessionMonth（快照侧补丁规格见 SPLICE）。
 *   · §10 对账四条的自检函数 membReconcile()（让利 / 储值两式 / 积分台账 /
 *     关域回归由自检脚本验）。
 * 会员价口径（对齐定案③，组长台账四项对齐第 3 条）：会员折扣价 / 会员
 * 专享价属「会员权益价」，不是自有渠道公开促销，不受平台独家价格条款
 * 锁定。本模块所有折扣均按权益价处理。
 * 二期（v2.23 落地沉睡召回 + 店群运营）：沉睡池按客层 × 等级聚合批次
 * 盘出（90 天没来记沉睡、180 天记流失先不打扰），召回发券真花钱、
 * 14 天窗口内回店的人真消费记账；店群按城市分组，新品预告 / 群专享价 /
 * 接龙订餐三件事真花钱、真进各店账，口碑只走 addImpulse campaign 口。
 * 节日日历 / 专享位 / 流失预警仍未做：calendar / churnWatch 只建空结构，
 * 对应 mut 只登记排期或返回未开放，不产生任何效果。
 * 红线：现金只走 GAME.mut.money；口碑只走 GAME.mut.customers.addImpulse
 * （一期不调用）；不新造需求系数——会员对客流的影响只经宽容垫数据源
 * sel.memberShare 与既有营销活动两条既有路；不存 12 万会员个体，一律
 * 客层 × 等级聚合批次记账。
 * v2.19 会员运营台：入会活动 / 储值充值日 / 积分兑换周 / 处理退卡退款
 * 四个入口进会员运营页（membOpPlan / membOpPreview / membOpRun），
 * 人数金额确定性推导、带冷却，账全走上面既有真函数；二期桩不动。
 * 就绪旗 MEMBER_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 MEMB_PARAMS 参数区，可调数值集中于此。
 */
var MEMBER_READY = false;

/* ================= 参数区（稿 §14，可调数值集中于此，函数内不散写） ================= */
var MEMB_PARAMS = {
  growthPerYuan: 1,                 // MEMB_GROWTH_PER_YUAN：1 成长 / ¥1 实付
  tierThreshold: { silver: 2000, gold: 8000, black: 20000 }, // MEMB_TIER_*：滚动 12 月成长门槛
  tierSeedMix: { normal: 0.62, silver: 0.24, gold: 0.11, black: 0.03 }, // MEMB_TIER_SEED_MIX
  discount: { normal: 1, silver: 0.95, gold: 0.92, black: 0.88 },       // MEMB_DISCOUNT
  pointsMult: { normal: 1.0, silver: 1.2, gold: 1.5, black: 2.0 },      // MEMB_POINTS_MULT
  pointsPerYuan: 1,                 // MEMB_POINTS_PER_YUAN：1 积分 / ¥1 实付
  pointsPerYuanValue: 100,          // MEMB_POINTS_VALUE：100 积分 = ¥1
  pointsCashCap: 0.20,              // MEMB_POINTS_CASH_CAP：单笔抵现 ≤ 应付 20%
  pointsExpireMonths: 24,           // MEMB_POINTS_EXPIRE_MONTHS：24 个月滚动过期
  pointsExpireDays: 730,            // 过期天数口径（24 个月按 730 天落账，提前 60 天提醒见 expireWarnDays）
  expireWarnDays: 60,
  storedTiers: [                    // MEMB_STORED_TIERS：充值档 → 赠额
    { pay: 100, gift: 8 }, { pay: 300, gift: 30 }, { pay: 500, gift: 60 }, { pay: 1000, gift: 150 },
  ],
  storedGiftCap: 0.20,              // MEMB_STORED_GIFT_CAP：合并赠送率 ≤ 20%（硬拦）
  cardLimit: 5000,                  // MEMB_CARD_LIMIT：单账户余额上限 ¥5,000
  storedEscrowRate: 0.30,           // MEMB_STORED_ESCROW_RATE：储值余额 30% 存管冻结
  storedRevenueCap: 0.40,           // MEMB_STORED_REVENUE_CAP：余额 ÷ 近 12 月营收 ≤ 40% 才可办充返
  storedCoverMin: 0.8,              // MEMB_STORED_COVER_MIN：覆盖倍数 < 0.8 暂停新充值
  refundDays: 5,                    // MEMB_REFUND_DAYS：退卡 5 个游戏日内到账
  demoteFloor: 0.70,                // MEMB_DEMOTE_FLOOR：年检达门槛 70% 保级
  demoteProbationDays: 90,          // 补量期 90 天，一次最多降一级
  salesShareSeed: 0.45,             // MEMB_SALES_SHARE_SEED：会员销售渗透开局 45%
  freqGap: [2.2, 3.0],              // MEMB_FREQ_GAP：会员频次为非会员的倍数（校准区间，展示用）
  ticketGap: [0.15, 0.30],          // MEMB_TICKET_GAP：会员客单高出幅度（校准区间，展示用）
  sleepDays: 90, lostDays: 180,     // MEMB_SLEEP_DAYS / MEMB_LOST_DAYS：90 天没来记沉睡、180 天记流失
  recallRate: [0.05, 0.12],         // MEMB_RECALL_RATE：召回响应率行业区间 5%–12%（稿 §8.2）
  recallCoupon: { normal: 10, silver: 15, gold: 25, black: 40 }, // MEMB_RECALL_COUPON：银/金/黑金同稿 §8.2，注册补 ¥10（与生日券同量级）
  churnDrop: 0.40,                  // MEMB_CHURN_DROP（流失预警未做，先落参数）
  groupJoinRate: 0.35,              // MEMB_GROUP_JOIN_RATE：入群率种子（稿 §6.1）
  groupDead: 30,                    // MEMB_GROUP_DEAD：群里太冷清时动作效果减半（稿 §6.2）
  /* v2.23 沉睡召回 + 店群运营定案数值（依据写在此处，函数内不散写）：
   * 沉睡池盘点——会员没有个体到店记录（聚合记账，稿 §2.1），开局沉睡
   *   人数只能按等级人数盘：等级越高、来得越勤，沉睡占比越低
   *   （注册 15% / 银卡 10% / 金卡 7% / 黑金 4%），其中三成已超过
   *   180 天记流失、先不打扰，其余是能请回来的人。此后逐日演化：
   *   活跃会员按日沉下去（各等级日率约等于沉睡池 90 天自然流出量，
   *   池子大体稳住）、沉睡满 180 天的人逐日转流失（每日约九十分之一，
   *   对应 90–180 天均匀分布）。召回后回来的人离开沉睡池。
   * 召回一期最多找 4,000 人（客服与店员一天能认真招呼的量级，防一口
   *   吃掉全池）；触达费 ¥0.8/人（短信 + 公众号推送 + 店员跟进）；
   *   券面按等级（上行 recallCoupon），只按预计回来的人预提、真扣现金，
   *   没回来的人不花券钱（稿 §8.2 成本按核销计）。响应率按等级取
   *   5%/7%/9%/12%（稿区间内，等级越高越认这家店），睡得越久越低
   *   （90 天起每多睡 240 天打到四成五封底），同一批人每被找一次
   *   下次响应再打六五折，且 45 天内不再找同一批人；全网两期召回
   *   至少歇 10 天。回店客单按等级 ¥42/55/68/85（行无疆客单 ¥33–80
   *   区间内，等级越高带的人越多、点得越贵，黑金略出上限因包间单），
   *   食材成本按回店消费的三成二真出账，不让营收白进现金。
   * 店群按城市分组（一城的店共用一个群阵地，单店城市也成群）；
   *   三件事的价钱按每店算：新品预告 ¥2,500/店（拍摄试吃 + 群里
   *   红包）、群专享价 ¥5,000/店（专享菜让利预提）、接龙订餐
   *   ¥1,500/店（打包与加班人力）。歇期对齐稿 §6.2 频率上限：
   *   预告 7 天、专享价 14 天、接龙 3 天；同一群 30 天内重办同一件
   *   事效果打七折、60 天内打八五折。群热闹程度 0–100，开局 55，
   *   没人张罗每天凉 0.25、凉到 18 封底，办一件事回暖 8–12；
   *   效果随热闹程度走（0.6 + 0.4×热闹/100），冷清到 30 以下减半。
   *   新入会与回店消费的基数见 communityKinds：专享价与接龙的回店
   *   消费基数按每店日营收量级定（专享价约一天营收、接龙约半天），
   *   食材三成二同召回口径，净账大体打平，赚的是人气与新会员。 */
  sleepSeedRate: { normal: 0.15, silver: 0.10, gold: 0.07, black: 0.04 },
  sleepLostShare: 0.30,
  sleepInflowRate: { normal: 0.00137, silver: 0.00086, gold: 0.00059, black: 0.00032 },
  recallCap: 4000, recallTouchCost: 0.8, recallWindowDays: 14,
  recallCooldownDays: 10, recallBatchLockDays: 45, recallDecay: 0.65,
  recallBaseRate: { normal: 0.05, silver: 0.07, gold: 0.09, black: 0.12 },
  recallTicket: { normal: 42, silver: 55, gold: 68, black: 85 },
  foodCostRate: 0.32,
  groupActivitySeed: 55, groupActivityDecayPerDay: 0.25, groupActivityFloor: 18,
  communityKinds: {
    preview:    { name: '新品预告', costPerStore: 2500, cooldownDays: 7,  enrollPerStore: 25, spendPerStore: 0,    concessionPerStore: 0,   activityGain: 10, impulse: [{ seg: 'student', delta: 1.2, lag: 1 }, { seg: 'tourist', delta: 0.8, lag: 2 }] },
    groupPrice: { name: '群专享价', costPerStore: 5000, cooldownDays: 14, enrollPerStore: 15, spendPerStore: 9000, concessionPerStore: 900, activityGain: 12, impulse: [{ seg: 'family', delta: 1.5, lag: 3 }], spendSeg: 'family' },
    chain:      { name: '接龙订餐', costPerStore: 1500, cooldownDays: 3,  enrollPerStore: 8,  spendPerStore: 3200, concessionPerStore: 0,   activityGain: 8,  impulse: [{ seg: 'office', delta: 1.0, lag: 1 }], spendSeg: 'office' },
  },
  exclusiveSlots: 2,                // MEMB_EXCLUSIVE_SLOTS（二期）
  birthdayCoupon: { normal: 10, silver: 20, gold: 30, black: 50 }, // MEMB_BIRTHDAY_COUPON
  /* v2.19 会员运营台四动词定案数值（依据写在此处，函数内不散写）：
   * 入会活动 ¥30,000/期——8 家店门口地推 + 首单礼约 ¥3,750/店，占开局现金
   *   ¥265,700 约一成，是一笔要想一想的营销费；预计新入会 1,200 人，
   *   获客成本约 ¥25/人，人数按现有客层构成拆分；14 天冷却防连点刷人。
   * 储值充值日——沿用既有充值档「充 500 送 60」（赠送率 12%，在两成红线内），
   *   预计现有会员的 0.2% 来充（种子态约 248 人、收现金约 ¥12.4 万、储值
   *   负债多 ¥13.9 万），人数随会员总数走、确定性口径；30 天冷却，
   *   防把会员的钱当提款机月月抽。覆盖倍数等红线仍由既有校验硬拦。
   * 积分兑换周——预计会员用掉未用积分的 25%，让利按 100 分 = ¥1 记让利账、
   *   积分负债同额减少；未用积分不足 10,000 分（¥100）时不值得办；14 天冷却。
   * 退卡退款——把一期退卡申请汇总办掉，退本金 = 本金池的 0.5%，
   *   下限 ¥5,000、上限 ¥50,000；7 天一期，退款仍走既有 5 日到账与备付口径。 */
  opsEnrollCost: 30000, opsEnrollMembers: 1200, opsEnrollCooldownDays: 14,
  opsStoredPay: 500, opsStoredGift: 60, opsStoredJoinRate: 0.002, opsStoredCooldownDays: 30,
  opsPointsRedeemRate: 0.25, opsPointsMinOutstanding: 10000, opsPointsCooldownDays: 14,
  opsRefundRate: 0.005, opsRefundMin: 5000, opsRefundMax: 50000, opsRefundCooldownDays: 7,
  graceDays: 30,                    // 稿 §11：接管 / 读档后 30 天只演化不惩罚
  storedPayShareSeed: 0.25,         // 日结推导口径：会员消费中经储值支付的种子占比（推导用，集中于此）
  logCap: 120,                      // 会员大事记上限（稿 §2.1）
  /* CUST_MEMBER_PAD_K = 0.5：CUSTOMER 稿已定案（2026-12-04），本模块只
   * 引用不重定——宽容垫公式在 customers.js 内一字不改，本模块只提供其
   * 数据来源 sel.memberShare（补丁规格见 MEMBER-SPLICE.md）。 */
};
var MEMB_TIERS = ['normal', 'silver', 'gold', 'black'];
var MEMB_TIER_NAMES = { normal: '注册会员', silver: '银卡会员', gold: '金卡会员', black: '黑金会员' };
var MEMB_SEGS = ['office', 'student', 'family', 'tourist'];
var MEMB_SEG_NAMES = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };

/* ================= 工具：时间 / 金额 ================= */
function membNow() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return { day: GAME.state.time.day, min: GAME.state.time.min || 0 }; } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return { day: SIM.day, min: SIM.min || 0 }; } catch (e) {}
  return { day: 214, min: 630 };
}
function membDay() { return membNow().day; }
function membDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1)); return dt; // 第 1 天 = 2026-05-04（store.js 日历锚点）
}
function membFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = membDateOf(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function membMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function membR2(n) { return Math.round((+n || 0) * 100) / 100; } // 元 → 分位取整（对账容差 0 的前提）
function membCash() {
  try { if (GAME && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash() || 0; } catch (e) {}
  try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  return 0;
}
function membLog(st, kind, note) {
  st.seq++;
  st.log.push({ day: membDay(), kind: kind, note: note });
  while (st.log.length > MEMB_PARAMS.logCap) st.log.shift();
  try { if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') EVLOG.record({ day: membDay(), type: 'member', kind: kind, note: note }); } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('会员', note); } catch (e) {}
}
function membCreditSignal(note) {
  /* §5.5 轻量口：红线触线只在 credit 记一条风险信号，不直接扣分（守卫降级） */
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') {
      GAME.mut.credit.record('公共', '预付资金风险', 'member', { level: '提示', note: note });
    }
  } catch (e) {}
}

/* ================= 状态：GAME.state.member 懒种子与接管迁移（稿 §2.1） ================= */
function membSeedCells(total, bySeg) {
  /* 客层 × 等级聚合批次：先按客层拆人数，再按等级种子占比拆，余数归最大格，
   * 保证 Σcells == total、ΣbyTier 与种子占比一致（取整误差 ≤ 3 人归注册格）。 */
  var cells = {};
  var tierCounts = { normal: 0, silver: 0, gold: 0, black: 0 };
  var segCounts = {}, assigned = 0;
  MEMB_SEGS.forEach(function (sg) { segCounts[sg] = Math.round(total * (bySeg[sg] || 0)); assigned += segCounts[sg]; });
  segCounts.office += (total - assigned); // 客层取整余数归上班族（最大层）
  MEMB_SEGS.forEach(function (sg) {
    var n = segCounts[sg], used = 0;
    MEMB_TIERS.forEach(function (t, i) {
      var c = (i === MEMB_TIERS.length - 1) ? (n - used) : Math.round(n * MEMB_PARAMS.tierSeedMix[t]);
      if (c < 0) c = 0;
      cells[sg + '|' + t] = { seg: sg, tier: t, n: c, growth12: 0, probationSince: 0 };
      used += c; tierCounts[t] += c;
    });
  });
  return { cells: cells, tierCounts: tierCounts };
}
function memberState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.member : null; } catch (e) { st = null; }
  if (!st) {
    /* 接管迁移：首次访问读一次 customers.members 作初值（稿 §2.1）。
     * customers 域不存在时用稿内种子常量同值兜底（124380 / 3860000 / 同 bySeg）。 */
    var src = { total: 124380, stored: 3860000, bySeg: { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 } };
    try {
      var cm = (GAME.state.customers && GAME.state.customers.members) || null;
      if (cm) {
        if (typeof cm.total === 'number') src.total = cm.total;
        if (typeof cm.stored === 'number') src.stored = cm.stored;
        if (cm.bySeg) MEMB_SEGS.forEach(function (sg) { if (typeof cm.bySeg[sg] === 'number') src.bySeg[sg] = cm.bySeg[sg]; });
      }
    } catch (e) {}
    var day = membDay();
    var seed = membSeedCells(src.total, src.bySeg);
    st = {
      total: src.total,
      byTier: seed.tierCounts,             // 四级人数（由 cells 汇总维护，合计 = total）
      bySeg: { office: src.bySeg.office, student: src.bySeg.student, family: src.bySeg.family, tourist: src.bySeg.tourist },
      cells: seed.cells,                   // 客层 × 等级聚合批次：{ seg, tier, n, growth12, probationSince }
      shareBySeg: { office: src.bySeg.office, student: src.bySeg.student, family: src.bySeg.family, tourist: src.bySeg.tourist },
      /* shareBySeg：宽容垫数据源（sel.memberShare）。开局以客层构成作占比
       * 代理——与接管前 customers.members.bySeg 同值同口径，宽容垫数值
       * 接管前后不变；日推进后按真实沉淀更新（二期细化按店口径）。 */
      growth: { issuedTotal: 0, refundClaw: 0 },   // 成长流水计数（聚合口径）
      points: { issued: 0, redeemed: 0, expired: 0, liabilityYuan: 0 }, // 积分台账（稿 §4.3）
      pointsLots: [],                      // 发放批次：{ day, points, left }（24 个月滚动过期按批次）
      stored: {
        balance: src.stored,               // 预收负债余额（唯一来源）
        principal: 0, gift: 0,             // 接管日起新账的本金 / 赠额拆分
        seedEstimated: src.stored,         // 接管前估算余额剩余（耗减按先进先出，见 storedConsume）
        historyEstimated: true,            // 种子 stored 整体标「估算」（稿 §5.1）
        cards: 0, maxCard: 0,              // 发卡张数与单卡最高余额（合规口）
        dayFlow: { day: day, chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 },
        flowTotal: { chargedPrincipal: 0, chargedGift: 0, consumed: 0, consumedRevenue: 0, giftWrittenOff: 0, refundPrincipal: 0, refundGiftVoid: 0 },
        pendingRefunds: [],                // { dueDay, principal, giftVoid }（5 日到账）
      },
      tiers: MEMB_TIERS.map(function (t) {
        return { id: t, name: MEMB_TIER_NAMES[t], threshold: MEMB_PARAMS.tierThreshold[t] || 0, discount: MEMB_PARAMS.discount[t], pointsMult: MEMB_PARAMS.pointsMult[t] };
      }),
      concession: { monthKey: '', monthYuan: 0, totalYuan: 0, byTier: { normal: 0, silver: 0, gold: 0, black: 0 }, lastDayYuan: 0 },
      rev12mYuan: null,                    // 近 12 月营收（红线②的分母；null = 尚无实账来源，不拦）
      community: {},                       // 二期预留：storeId -> { members, activity, lastActionDay, keeperEmpId }
      sleep: [],                           // 二期预留：沉睡批次
      churnWatch: [],                      // 二期预留：流失预警批次
      calendar: [],                        // 二期预留：节日节点排期
      ops: membOpsSeed(),                  // v2.19 运营台：四动词上次办理日与办理次数（冷却与存档）
      log: [],
      seq: 0, _day: -1, _seedDay: day, _seedStored: src.stored,
      graceUntil: day + MEMB_PARAMS.graceDays - 1, // 接管宽限期（含首尾 30 天）：只演化不惩罚
      _lastDemoteYear: 0,
    };
    try { GAME.state.member = st; } catch (e) {}
    membSyncCustomers(st);
  }
  /* 读档 / 旧档缺字段补齐（不覆盖已有台账，稿 §13） */
  if (!st.cells) { var sd = membSeedCells(st.total || 0, st.bySeg || { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 }); st.cells = sd.cells; st.byTier = sd.tierCounts; }
  if (!st.byTier) st.byTier = { normal: 0, silver: 0, gold: 0, black: 0 };
  if (!st.bySeg) st.bySeg = { office: 0.42, student: 0.13, family: 0.38, tourist: 0.07 };
  if (!st.shareBySeg) st.shareBySeg = { office: st.bySeg.office, student: st.bySeg.student, family: st.bySeg.family, tourist: st.bySeg.tourist };
  if (!st.growth) st.growth = { issuedTotal: 0, refundClaw: 0 };
  if (!st.points) st.points = { issued: 0, redeemed: 0, expired: 0, liabilityYuan: 0 };
  if (!Array.isArray(st.pointsLots)) st.pointsLots = [];
  if (!st.stored) st.stored = { balance: 0, principal: 0, gift: 0, seedEstimated: 0, historyEstimated: false, cards: 0, maxCard: 0, dayFlow: { day: membDay(), chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 }, flowTotal: { chargedPrincipal: 0, chargedGift: 0, consumed: 0, consumedRevenue: 0, giftWrittenOff: 0, refundPrincipal: 0, refundGiftVoid: 0 }, pendingRefunds: [] };
  if (!Array.isArray(st.stored.pendingRefunds)) st.stored.pendingRefunds = [];
  if (!st.concession) st.concession = { monthKey: '', monthYuan: 0, totalYuan: 0, byTier: { normal: 0, silver: 0, gold: 0, black: 0 }, lastDayYuan: 0 };
  if (!st.community) st.community = {};
  if (!Array.isArray(st.sleep)) st.sleep = [];
  if (!Array.isArray(st.churnWatch)) st.churnWatch = [];
  if (!Array.isArray(st.calendar)) st.calendar = [];
  if (!Array.isArray(st.log)) st.log = [];
  /* v2.19 运营台字段：旧档没有 ops 时补齐默认值，不覆盖已有台账；
   * lastDay 用远古哨兵表示「从没办过」，免得开局头几天被冷却误拦。 */
  if (!st.ops || typeof st.ops !== 'object') st.ops = membOpsSeed();
  ['enroll', 'stored', 'points', 'refund'].forEach(function (k) {
    if (typeof st.ops[k + 'LastDay'] !== 'number') st.ops[k + 'LastDay'] = -10000;
    if (typeof st.ops[k + 'Runs'] !== 'number') st.ops[k + 'Runs'] = 0;
  });
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st.graceUntil !== 'number') st.graceUntil = 0;
  membPhase2Ensure(st); // v2.23：沉睡池 / 召回 / 店群字段懒补齐（旧档可读）
  return st;
}
/* v2.23 沉睡池盘点与字段补齐。沉睡人数是会员总数的子集（人还在册上，
 * 只是久没来），不增减 total。旧档没有 recall 字段时按现有等级人数
 * 盘一次；已有沉睡批次只修字段、不重盘。 */
function membPhase2Ensure(st) {
  if (!Array.isArray(st.recallCampaigns)) st.recallCampaigns = [];
  if (!st.communityGroups || typeof st.communityGroups !== 'object') st.communityGroups = {};
  var fresh = !st.recall || typeof st.recall !== 'object';
  if (fresh) {
    st.recall = { lastDay: -10000, runs: 0, seq: 0, returnedTotal: 0, spendTotal: 0, couponTotal: 0 };
    if (!st.sleep.length) {
      MEMB_SEGS.forEach(function (sg) {
        MEMB_TIERS.forEach(function (t) {
          var cell = membCell(st, sg, t);
          var pool = Math.round(cell.n * (MEMB_PARAMS.sleepSeedRate[t] || 0));
          var lost = Math.round(pool * MEMB_PARAMS.sleepLostShare);
          st.sleep.push({
            id: sg + '|' + t, seg: sg, tier: t,
            count: pool - lost, lost: lost,
            sleepDays: (MEMB_PARAMS.sleepDays + MEMB_PARAMS.lostDays) / 2, // 90–180 天中段
            lastRecallDay: -10000, recalls: 0, returnedTotal: 0,
          });
        });
      });
    }
  }
  ['lastDay', 'runs', 'seq', 'returnedTotal', 'spendTotal', 'couponTotal'].forEach(function (k) {
    if (typeof st.recall[k] !== 'number') st.recall[k] = (k === 'lastDay') ? -10000 : 0;
  });
  st.sleep.forEach(function (b) {
    if (!b.id) b.id = (b.seg || 'office') + '|' + (b.tier || 'normal');
    if (typeof b.count !== 'number' || b.count < 0) b.count = 0;
    if (typeof b.lost !== 'number' || b.lost < 0) b.lost = 0;
    if (typeof b.sleepDays !== 'number') b.sleepDays = MEMB_PARAMS.sleepDays;
    if (typeof b.lastRecallDay !== 'number') b.lastRecallDay = -10000;
    if (typeof b.recalls !== 'number') b.recalls = 0;
    if (typeof b.returnedTotal !== 'number') b.returnedTotal = 0;
  });
  return st;
}
/* customers.members 派生回填：接管后展示形状以 member 域为准（稿 §2.1）。
 * 只在 customers 域已存在时回填，不替口碑域建域、不动其余字段。 */
function membSyncCustomers(st) {
  st = st || memberState();
  try {
    var cs = GAME.state.customers;
    if (cs) {
      cs.members = {
        total: st.total, stored: membR2(st.stored.balance),
        bySeg: { office: st.bySeg.office, student: st.bySeg.student, family: st.bySeg.family, tourist: st.bySeg.tourist },
      };
    }
  } catch (e) {}
  return st;
}
/* 存档恢复后调用（save.js 恢复行，规格见 SPLICE）：以 member 域为准回填
 * customers.members，并给 30 天读档宽限（稿 §11），日推进基线对齐到今天。 */
function memberRestore() {
  var st = memberState();
  var day = membDay();
  st.graceUntil = Math.max(st.graceUntil || 0, day + MEMB_PARAMS.graceDays - 1);
  st._day = day;
  membSyncCustomers(st);
  return st;
}

/* ================= 派生（GAME.sel，只读） ================= */
function membTotal() { return memberState().total; }
function membByTier() { var st = memberState(); return { normal: st.byTier.normal, silver: st.byTier.silver, gold: st.byTier.gold, black: st.byTier.black }; }
function membBySeg() { var st = memberState(); return { office: st.bySeg.office, student: st.bySeg.student, family: st.bySeg.family, tourist: st.bySeg.tourist }; }
/* 该店该客层的会员占比——宽容垫（customers.js _custPad）与社群效果的输入。
 * 一期为全网按层口径（开局 = 接管种子同值）；按店细化随二期社群沉淀接入，
 * 签名先按稿 §2.2 定死（storeId 可空）。 */
function membShare(storeId, seg) {
  var st = memberState();
  var v = st.shareBySeg[seg];
  return (typeof v === 'number') ? v : 0;
}
function membFreqGap() {
  return { freq: MEMB_PARAMS.freqGap.slice(), ticket: MEMB_PARAMS.ticketGap.slice(), salesShare: MEMB_PARAMS.salesShareSeed };
}
function membStoredLiability() { return membR2(memberState().stored.balance); }
function membPointsLiability() { var st = memberState(); return membR2(st.points.liabilityYuan); }
function membStoredEscrowFrozen() { /* 存管冻结（备付）：储值余额 × 30%，只约束储值池出账（spend 带 fromStoredPool 标记时读此数），不拦普通经营支出 */
  return membR2(memberState().stored.balance * MEMB_PARAMS.storedEscrowRate);
}
function membStoredCoverage() { /* 覆盖倍数 = 现金 ÷ 储值余额 */
  var bal = memberState().stored.balance;
  if (!(bal > 0)) return 99;
  return membCash() / bal;
}
function membConcessionMonth() { return membR2(memberState().concession.monthYuan); }
function membSleepCount() { return memberState().sleep.reduce(function (n, b) { return n + (b.count || 0); }, 0); }
function membChurnCount() { return memberState().churnWatch.reduce(function (n, b) { return n + (b.count || 0); }, 0); }
/* 沉睡分档（只读）：能请回来的人按等级拆 + 太久没来先不打扰的人 */
function membSleepBands() {
  var st = memberState();
  var byTier = { normal: 0, silver: 0, gold: 0, black: 0 }, lost = 0;
  st.sleep.forEach(function (b) { byTier[b.tier] = (byTier[b.tier] || 0) + (b.count || 0); lost += (b.lost || 0); });
  return { byTier: byTier, recallable: byTier.normal + byTier.silver + byTier.gold + byTier.black, lost: lost };
}

/* ================= 等级：成长 / 升降级（稿 §3） ================= */
function membCell(st, seg, tier) {
  var k = seg + '|' + tier;
  if (!st.cells[k]) st.cells[k] = { seg: seg, tier: tier, n: 0, growth12: 0, probationSince: 0 };
  return st.cells[k];
}
function membRecountTiers(st) {
  var t = { normal: 0, silver: 0, gold: 0, black: 0 }, tot = 0;
  for (var k in st.cells) { var c = st.cells[k]; t[c.tier] = (t[c.tier] || 0) + c.n; tot += c.n; }
  st.byTier = t; st.total = tot;
  return st;
}
/* 新入会：进注册级对应客层批次 */
function membEnroll(n, seg, tier) {
  n = Math.floor(+n || 0);
  if (n <= 0 || MEMB_SEGS.indexOf(seg) < 0) return false;
  var st = memberState();
  var c = membCell(st, seg, tier || 'normal');
  c.n += n;
  membRecountTiers(st);
  membSyncCustomers(st);
  return true;
}
/* 消费折算成长（日结批量入口）：只认实付——调用方须传实付额（已剔除赠额
 * 消费与积分抵现部分，见 membSettleSpend 的拆分)；退款回扣走负数。 */
function membAddGrowth(seg, tier, yuan) {
  yuan = +yuan || 0;
  if (!yuan || MEMB_SEGS.indexOf(seg) < 0) return false;
  var st = memberState();
  var c = membCell(st, seg, tier);
  var add = yuan * MEMB_PARAMS.growthPerYuan;
  c.growth12 = Math.max(0, c.growth12 + add);
  if (add > 0) st.growth.issuedTotal += add; else st.growth.refundClaw += -add;
  return true;
}
/* 升降级批次移动：只动批次人数与 log（稿 §3.3） */
function membTierMove(seg, from, to, n) {
  n = Math.floor(+n || 0);
  if (n <= 0 || MEMB_TIERS.indexOf(from) < 0 || MEMB_TIERS.indexOf(to) < 0 || from === to) return false;
  var st = memberState();
  var cf = membCell(st, seg, from), ct = membCell(st, seg, to);
  n = Math.min(n, cf.n);
  if (n <= 0) return false;
  /* 成长池按人头比例随迁，保持人均成长口径连续 */
  var gMove = cf.n > 0 ? cf.growth12 * (n / cf.n) : 0;
  cf.n -= n; cf.growth12 = Math.max(0, cf.growth12 - gMove);
  ct.n += n; ct.growth12 += gMove;
  if (MEMB_TIERS.indexOf(to) > MEMB_TIERS.indexOf(from)) ct.probationSince = 0;
  membRecountTiers(st);
  membLog(st, '升降级', MEMB_SEG_NAMES[seg] + ' ' + n + ' 人由' + MEMB_TIER_NAMES[from] + (MEMB_TIERS.indexOf(to) > MEMB_TIERS.indexOf(from) ? '升为' : '降为') + MEMB_TIER_NAMES[to]);
  membSyncCustomers(st);
  return true;
}
/* 升降级判定（日结调用）：升级即时——人均成长跨门槛的批次按超出比例迁人；
 * 降级只在 1 月年检触发（宽限期内不触发）：未达门槛 70% 起 90 天补量期，
 * 期满仍未达才降一级；达 70% 未满门槛同样进补量观察，补量达标即解除。 */
function membEvalTiers(st, day) {
  MEMB_SEGS.forEach(function (sg) {
    for (var i = 0; i < MEMB_TIERS.length - 1; i++) {
      var c = membCell(st, sg, MEMB_TIERS[i]);
      if (c.n <= 0) continue;
      var thr = MEMB_PARAMS.tierThreshold[MEMB_TIERS[i + 1]] || 0;
      var per = c.growth12 / c.n;
      if (thr > 0 && per >= thr) {
        var movers = Math.max(1, Math.floor(c.n * Math.min(1, (per - thr) / thr)));
        membTierMove(sg, MEMB_TIERS[i], MEMB_TIERS[i + 1], movers);
      }
    }
  });
  var dt = membDateOf(day);
  var inGrace = day <= (st.graceUntil || 0);
  if (!inGrace && dt.getMonth() === 0 && st._lastDemoteYear !== dt.getFullYear()) {
    st._lastDemoteYear = dt.getFullYear(); // 年检标记：补量期从年检日起算
    MEMB_SEGS.forEach(function (sg) {
      for (var i = 1; i < MEMB_TIERS.length; i++) {
        var c = membCell(st, sg, MEMB_TIERS[i]);
        if (c.n <= 0) continue;
        var thr = MEMB_PARAMS.tierThreshold[MEMB_TIERS[i]] || 0;
        var per = c.growth12 / c.n;
        if (thr > 0 && per < thr && !c.probationSince) c.probationSince = day;
      }
    });
  }
  if (!inGrace) {
    MEMB_SEGS.forEach(function (sg) {
      for (var i = 1; i < MEMB_TIERS.length; i++) {
        var c = membCell(st, sg, MEMB_TIERS[i]);
        if (c.n <= 0 || !c.probationSince) continue;
        var thr = MEMB_PARAMS.tierThreshold[MEMB_TIERS[i]] || 0;
        var per = c.growth12 / c.n;
        if (per >= thr) { c.probationSince = 0; continue; }         // 补量达标，解除观察
        if (day - c.probationSince >= MEMB_PARAMS.demoteProbationDays && per < thr) {
          /* 期满未达标降一级（一次最多一级：迁出批次 probation 清零，
           * 落入低一级后要再过一轮年检才会再降） */
          var movers = Math.max(1, Math.floor(c.n * 0.1));
          c.probationSince = 0;
          membTierMove(sg, MEMB_TIERS[i], MEMB_TIERS[i - 1], movers);
          var left = membCell(st, sg, MEMB_TIERS[i]);
          if (left.n > 0) left.probationSince = day; // 剩余批次重新进观察，不连降
        }
      }
    });
  }
  return st;
}

/* ================= 积分三笔账（稿 §4） ================= */
function membPointsOutstanding(st) { return st.points.issued - st.points.redeemed - st.points.expired; }
function membPointsSyncLiability(st) {
  st.points.liabilityYuan = membR2(membPointsOutstanding(st) / MEMB_PARAMS.pointsPerYuanValue);
  return st.points.liabilityYuan;
}
function membPointsIssue(points, opts) {
  points = Math.floor(+points || 0);
  if (points <= 0) return false;
  var st = memberState();
  st.points.issued += points;
  st.pointsLots.push({ day: membDay(), points: points, left: points });
  membPointsSyncLiability(st);
  return true;
}
/* 核销：抵现须传 opts.billYuan 校验单笔 ≤ 应付 20%（稿 §4.2）；
 * 兑菜 / 兑券由 opts.kind 标明，不受抵现上限约束。按发放先后扣批次。 */
function membPointsRedeem(points, opts) {
  opts = opts || {};
  points = Math.floor(+points || 0);
  if (points <= 0) return { ok: false, reason: '积分数量不对' };
  var st = memberState();
  if (points > membPointsOutstanding(st)) return { ok: false, reason: '积分不够' };
  var value = points / MEMB_PARAMS.pointsPerYuanValue;
  if (opts.kind !== 'dish' && opts.kind !== 'coupon') {
    if (typeof opts.billYuan === 'number' && value > opts.billYuan * MEMB_PARAMS.pointsCashCap + 1e-9) {
      return { ok: false, reason: '一单最多抵应付的两成' };
    }
  }
  var left = points;
  for (var i = 0; i < st.pointsLots.length && left > 0; i++) {
    var lot = st.pointsLots[i];
    var take = Math.min(lot.left, left);
    lot.left -= take; left -= take;
  }
  st.points.redeemed += points;
  membPointsSyncLiability(st);
  return { ok: true, valueYuan: membR2(value) };
}
/* 过期：发放满 24 个月（730 天）的批次余量失效，冲减负债（稿 §4.3）。
 * dayTick 每日调用；也可由自检 / 集成直接调用强制结算一次。 */
function membPointsExpire() {
  var st = memberState();
  var day = membDay(), n = 0;
  st.pointsLots.forEach(function (lot) {
    if (lot.left > 0 && day - lot.day >= MEMB_PARAMS.pointsExpireDays) { n += lot.left; lot.left = 0; }
  });
  if (n > 0) {
    st.points.expired += n;
    membPointsSyncLiability(st);
    membLog(st, '积分过期', '有 ' + n.toLocaleString() + ' 积分放满两年没用，已失效');
  }
  return n;
}
/* 消费结算拆分（成长 / 积分 / 让利的共同入口，日结与单笔共用）：
 * paidYuan 为顾客实付（折后）；giftYuan 为其中赠额支付部分（不计成长、
 * 不发积分）；pointsPaidYuan 为积分抵现部分（不计成长、不再发积分）。 */
function membSettleSpend(seg, tier, paidYuan, opts) {
  opts = opts || {};
  paidYuan = membR2(paidYuan);
  if (!(paidYuan > 0) || MEMB_SEGS.indexOf(seg) < 0 || MEMB_TIERS.indexOf(tier) < 0) return null;
  var giftPart = Math.min(paidYuan, membR2(opts.giftYuan || 0));
  var pointsPart = Math.min(paidYuan - giftPart, membR2(opts.pointsYuan || 0));
  var realPaid = membR2(paidYuan - giftPart - pointsPart);   // 只认实付（稿 §3.2）
  var st = memberState();
  if (realPaid > 0) {
    membAddGrowth(seg, tier, realPaid);
    membPointsIssue(Math.floor(realPaid * MEMB_PARAMS.pointsPerYuan * MEMB_PARAMS.pointsMult[tier]), {});
  }
  /* 让利：按折前应收还原——实付 ÷ 折扣 = 应收，让利 = 应收 − 实付（稿 §3.4） */
  var disc = MEMB_PARAMS.discount[tier] || 1;
  var concession = disc < 1 ? membR2((paidYuan / disc) - paidYuan) : 0;
  if (concession > 0) {
    var mk = membMonthKey(membDay());
    if (st.concession.monthKey !== mk) { st.concession.monthKey = mk; st.concession.monthYuan = 0; }
    st.concession.monthYuan = membR2(st.concession.monthYuan + concession);
    st.concession.totalYuan = membR2(st.concession.totalYuan + concession);
    st.concession.byTier[tier] = membR2((st.concession.byTier[tier] || 0) + concession);
  }
  return { realPaid: realPaid, giftPart: giftPart, pointsPart: pointsPart, concession: concession };
}
function membMonthKey(day) { var dt = membDateOf(day); return dt.getFullYear() + '-' + (dt.getMonth() + 1); }

/* ================= 储值三段账（稿 §5） ================= */
function membFlowTouch(st, day) {
  var f = st.stored.dayFlow;
  if (f.day !== day) st.stored.dayFlow = { day: day, chargedPrincipal: 0, chargedGift: 0, consumed: 0, refundPrincipal: 0, refundGiftVoid: 0 };
  return st.stored.dayFlow;
}
/* 红线校验（稿 §5.5，三条硬拦）：
 * ① 合并赠送率 > 20% 不可立项；② 储值余额 ÷ 近 12 月营收 > 40% 不可办
 * 充返（rev12m 无实账来源时此条不拦，立账后生效）；③ 覆盖倍数 < 0.8
 * 暂停新充值。返回 { ok, reason }，触线记 credit 风险信号一条。 */
function membStoredCampaignCheck(giftRate, opts) {
  opts = opts || {};
  var st = memberState();
  giftRate = +giftRate || 0;
  if (giftRate > MEMB_PARAMS.storedGiftCap + 1e-9) {
    membCreditSignal('充返赠送率超过两成，已拦下');
    return { ok: false, code: 'giftCap', reason: '赠得太多，充返送礼最多送到两成' };
  }
  if (!opts.consumeOnly) {
    var cover = membStoredCoverage();
    if (cover < MEMB_PARAMS.storedCoverMin) {
      membCreditSignal('现金盖不住储值余额，新充值已暂停');
      return { ok: false, code: 'coverage', reason: '手里的现金盖不住会员储值，先停一停新充值' };
    }
    if (typeof st.rev12mYuan === 'number' && st.rev12mYuan > 0 && st.stored.balance / st.rev12mYuan > MEMB_PARAMS.storedRevenueCap) {
      membCreditSignal('储值余额超过近一年营收四成，充返已拦下');
      return { ok: false, code: 'revenueCap', reason: '会员储值已经攒得太多，暂时不能再办充返' };
    }
  }
  return { ok: true };
}
/* 充值：现金只进本金（走 money.earn），负债 += 本金 + 赠额（稿 §5.4）。
 * 单卡限额：本次充值视为一张记名卡入账，卡面 = 本金 + 赠额 > ¥5,000 拦。
 * v2.19 批量口径：opts.batchCards = 本次汇总的卡张数（充值日活动多人
 * 同档充值汇总一笔入账），限额按每张卡面算、发卡数按张数记；不传时
 * 与旧行为完全一致（一笔一张）。 */
function membStoredCharge(yuan, giftYuan, opts) {
  opts = opts || {};
  yuan = membR2(yuan); giftYuan = membR2(giftYuan || 0);
  if (!(yuan > 0) || giftYuan < 0) return { ok: false, reason: '充值金额不对' };
  var st = memberState();
  var batchCards = Math.max(1, Math.floor(+opts.batchCards || 1));
  var perCard = (yuan + giftYuan) / batchCards;
  if (perCard > MEMB_PARAMS.cardLimit) {
    membCreditSignal('单张记名卡超过 ¥5,000 上限，已拦下');
    return { ok: false, code: 'cardLimit', reason: '单张记名卡最多存 ¥5,000' };
  }
  var chk = membStoredCampaignCheck(yuan > 0 ? giftYuan / yuan : 0, opts);
  if (!chk.ok) return chk;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      var okEarn = GAME.mut.money.earn(yuan, '会员储值充值本金');
      if (okEarn === false) return { ok: false, reason: '现金入账没成' };
    }
  } catch (e) {}
  st.stored.principal = membR2(st.stored.principal + yuan);
  st.stored.gift = membR2(st.stored.gift + giftYuan);
  st.stored.balance = membR2(st.stored.balance + yuan + giftYuan);
  st.stored.cards += batchCards;
  st.stored.maxCard = Math.max(st.stored.maxCard, membR2(perCard));
  var f = membFlowTouch(st, membDay());
  f.chargedPrincipal = membR2(f.chargedPrincipal + yuan);
  f.chargedGift = membR2(f.chargedGift + giftYuan);
  st.stored.flowTotal.chargedPrincipal = membR2(st.stored.flowTotal.chargedPrincipal + yuan);
  st.stored.flowTotal.chargedGift = membR2(st.stored.flowTotal.chargedGift + giftYuan);
  membLog(st, '储值充值', '会员充值 ' + membMoney(yuan) + (giftYuan > 0 ? '，送 ' + membMoney(giftYuan) : ''));
  membSyncCustomers(st);
  return { ok: true, balance: st.stored.balance };
}
/* 本金占比：本金池（接管后新本金 + 估算余额——估算部分构成不可考，按
 * 先进先出口径视同本金池管理，报表单独披露估算剩余，稿 §5.1 / §5.4） */
function membPrincipalShare(st) {
  var bal = st.stored.balance;
  if (!(bal > 0)) return 1;
  return Math.min(1, Math.max(0, (st.stored.principal + st.stored.seedEstimated) / bal));
}
/* 消费转收入：负债 − 消费额；收入 = 消费额 × 本金占比；赠额分摊单列
 * 「赠额核销」不计现金收入（稿 §5.4）。耗减按先进先出：估算余额先耗，
 * 再按本金 / 赠额比例耗新账。现金已在门店结算时入账，本函数只动台账。 */
function membStoredConsume(yuan) {
  yuan = membR2(yuan);
  if (!(yuan > 0)) return { ok: false, reason: '消费金额不对' };
  var st = memberState();
  yuan = Math.min(yuan, st.stored.balance);
  if (!(yuan > 0)) return { ok: false, reason: '储值余额不足' };
  var share = membPrincipalShare(st);
  var revenue = membR2(yuan * share);
  var giftOff = membR2(yuan - revenue);
  var seedOut = Math.min(st.stored.seedEstimated, yuan);
  var rest = yuan - seedOut;
  var newPool = st.stored.principal + st.stored.gift;
  var prinOut = newPool > 0 ? membR2(rest * (st.stored.principal / newPool)) : 0;
  var giftOut = membR2(rest - prinOut);
  st.stored.seedEstimated = membR2(st.stored.seedEstimated - seedOut);
  st.stored.principal = membR2(st.stored.principal - prinOut);
  st.stored.gift = membR2(st.stored.gift - giftOut);
  st.stored.balance = membR2(st.stored.balance - yuan);
  if (st.stored.balance - (st.stored.seedEstimated + st.stored.principal + st.stored.gift) !== 0) {
    st.stored.balance = membR2(st.stored.seedEstimated + st.stored.principal + st.stored.gift); // 分位残差归正，恒等优先
  }
  var f = membFlowTouch(st, membDay());
  f.consumed = membR2(f.consumed + yuan);
  st.stored.flowTotal.consumed = membR2(st.stored.flowTotal.consumed + yuan);
  st.stored.flowTotal.consumedRevenue = membR2(st.stored.flowTotal.consumedRevenue + revenue);
  st.stored.flowTotal.giftWrittenOff = membR2(st.stored.flowTotal.giftWrittenOff + giftOff);
  membSyncCustomers(st);
  return { ok: true, consumed: yuan, revenue: revenue, giftWrittenOff: giftOff };
}
/* 退款：本金退、赠额废（稿 §5.3）。入参 yuan = 要退的本金；对应赠额按
 * 当前赠额 / 本金池比例注销。负债即时减少（本金 + 注销赠额），现金在
 * 5 个游戏日后经 money.spend 真出账（pendingRefunds，dayTick 到期处理）。 */
function membStoredRefund(yuan) {
  yuan = membR2(yuan);
  if (!(yuan > 0)) return { ok: false, reason: '退款金额不对' };
  var st = memberState();
  var prinPool = st.stored.principal + st.stored.seedEstimated;
  if (yuan > prinPool) return { ok: false, reason: '能退的本金没这么多' };
  var giftVoid = prinPool > 0 ? membR2(yuan * (st.stored.gift / prinPool)) : 0;
  giftVoid = Math.min(giftVoid, st.stored.gift);
  /* 耗减按先进先出：估算先耗 */
  var seedOut = Math.min(st.stored.seedEstimated, yuan);
  st.stored.seedEstimated = membR2(st.stored.seedEstimated - seedOut);
  st.stored.principal = membR2(st.stored.principal - (yuan - seedOut));
  st.stored.gift = membR2(st.stored.gift - giftVoid);
  st.stored.balance = membR2(st.stored.seedEstimated + st.stored.principal + st.stored.gift);
  st.stored.pendingRefunds.push({ dueDay: membDay() + MEMB_PARAMS.refundDays, principal: yuan, giftVoid: giftVoid });
  var f = membFlowTouch(st, membDay());
  f.refundPrincipal = membR2(f.refundPrincipal + yuan);
  f.refundGiftVoid = membR2(f.refundGiftVoid + giftVoid);
  st.stored.flowTotal.refundPrincipal = membR2(st.stored.flowTotal.refundPrincipal + yuan);
  st.stored.flowTotal.refundGiftVoid = membR2(st.stored.flowTotal.refundGiftVoid + giftVoid);
  membLog(st, '储值退款', '有会员退卡，本金 ' + membMoney(yuan) + ' 将在 5 天内到账' + (giftVoid > 0 ? '，赠送的 ' + membMoney(giftVoid) + ' 一并作废' : ''));
  membSyncCustomers(st);
  return { ok: true, principal: yuan, giftVoid: giftVoid, dueDay: membDay() + MEMB_PARAMS.refundDays };
}
function membProcessRefunds(st, day) {
  var keep = [], n = 0;
  st.stored.pendingRefunds.forEach(function (r) {
    if (r.dueDay <= day) {
      try {
        if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
          GAME.mut.money.spend(r.principal, '会员退卡退款', { fromStoredPool: true });
        }
      } catch (e) {}
      n++;
    } else keep.push(r);
  });
  st.stored.pendingRefunds = keep;
  return n;
}
/* 近 12 月营收回填口：finance 快照 / SIM 年营收有实账后由集成侧回填，
 * 红线②在此之前不拦（rev12mYuan = null）。 */
function membSetRev12m(yuan) {
  var st = memberState();
  st.rev12mYuan = (typeof yuan === 'number' && yuan > 0) ? yuan : null;
  return st.rev12mYuan;
}

/* ================= 日结（稿 §10-2，订阅 GAME time 按天幂等） ================= */
/* 按当日全网营收推导会员消费：渗透率 45% 种子口径 × 客层构成 × 等级构成。
 * 营收来源只读 SIM.lastSettle（宿主已结算数）；无结算数时当日推导为 0，
 * 本模块缺省不改变任何存量数字（稿 §10 对账④）。 */
function membDeriveDaySpend(st, day) {
  var rev = 0;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && SIM.lastSettle.day === day - 1 && typeof SIM.lastSettle.rev === 'number') rev = SIM.lastSettle.rev;
  } catch (e) { rev = 0; }
  if (!(rev > 0)) return 0;
  var memberSpend = rev * MEMB_PARAMS.salesShareSeed;
  var concessionBefore = st.concession.totalYuan;
  MEMB_SEGS.forEach(function (sg) {
    MEMB_TIERS.forEach(function (t) {
      var cell = membCell(st, sg, t);
      if (st.total <= 0 || cell.n <= 0) return;
      var spend = memberSpend * (cell.n / st.total);
      if (!(spend > 0)) return;
      membSettleSpend(sg, t, membR2(spend), {});
    });
  });
  /* 会员消费中经储值支付的部分：只动储值台账转收入，不动现金（现金已随
   * 门店结算入账），占比口径集中在 MEMB_PARAMS.storedPayShareSeed。 */
  if (memberSpend > 0 && st.stored.balance > 0) membStoredConsume(membR2(memberSpend * MEMB_PARAMS.storedPayShareSeed));
  st.concession.lastDayYuan = membR2(st.concession.totalYuan - concessionBefore);
  return memberSpend;
}
function memberDayTick(day) {
  var st = memberState();
  if (typeof day !== 'number') day = membDay();
  if (st._day === day) return st;
  /* 逐日补跑：快进多日时按天循环，与单步推进结果一致（稿 §10-2） */
  var from = (st._day >= 0 && st._day < day) ? st._day + 1 : day;
  for (var d = from; d <= day; d++) {
    membFlowTouch(st, d);
    membDeriveDaySpend(st, d);
    membPointsExpire();
    membProcessRefunds(st, d);
    membEvalTiers(st, d);
    membSleepDayTick(st, d);   // v2.23：沉睡池逐日演化 + 召回窗口到期结算 + 店群凉热
    st._day = d;
  }
  membSyncCustomers(st);
  return st;
}

/* ================= 对账自检（稿 §10 四条中的台账三条，关域回归在自检脚本） ================= */
function membReconcile() {
  var st = memberState();
  var out = { ok: true, checks: [] };
  function chk(name, cond, detail) { out.checks.push({ name: name, ok: !!cond, detail: detail || '' }); if (!cond) out.ok = false; }
  /* ① 让利对账：累计让利 = 各级让利之和（分位恒等） */
  var tierSum = membR2(MEMB_TIERS.reduce(function (n, t) { return n + (st.concession.byTier[t] || 0); }, 0));
  chk('会员让利按等级拆分合计 = 累计让利', tierSum === membR2(st.concession.totalYuan), tierSum + ' vs ' + st.concession.totalYuan);
  /* ② 储值两式：余额恒等（余额 = 估算剩余 + 本金 + 赠额）＋ 日增减式
   * （当日余额增减 = 当日充值 − 当日消费转出 − 当日退款负债减少）由
   * dayFlow 与 flowTotal 累计交叉验证 */
  var parts = membR2(st.stored.seedEstimated + st.stored.principal + st.stored.gift);
  chk('储值余额 = 估算剩余 + 本金 + 赠额', parts === membR2(st.stored.balance), parts + ' vs ' + st.stored.balance);
  var ft = st.stored.flowTotal;
  var seed0 = (typeof st._seedStored === 'number') ? st._seedStored : 0; /* 接管种子基线 */
  var expectBal = membR2(seed0 + ft.chargedPrincipal + ft.chargedGift - ft.consumed - ft.refundPrincipal - ft.refundGiftVoid);
  chk('储值余额 = 种子 + 充值 − 消费 − 退款（退款负债在申请时即扣，现金 5 日后出账）', expectBal === membR2(st.stored.balance), expectBal + ' vs ' + st.stored.balance);
  var revGift = membR2(ft.consumedRevenue + ft.giftWrittenOff);
  chk('储值消费 = 转收入 + 赠额核销', revGift === membR2(ft.consumed), revGift + ' vs ' + ft.consumed);
  /* ③ 积分台账：期末未用 = 发放 − 核销 − 过期；负债 = 未用 ÷ 100 */
  var outstanding = membPointsOutstanding(st);
  var lotsLeft = st.pointsLots.reduce(function (n, l) { return n + l.left; }, 0);
  chk('积分未用 = 发放 − 核销 − 过期 = 批次余量合计', outstanding === lotsLeft, outstanding + ' vs ' + lotsLeft);
  chk('积分负债 = 未用积分 ÷ 100', membR2(outstanding / MEMB_PARAMS.pointsPerYuanValue) === membR2(st.points.liabilityYuan), st.points.liabilityYuan + '');
  /* 等级人数恒等 */
  var tierSumN = MEMB_TIERS.reduce(function (n, t) { return n + (st.byTier[t] || 0); }, 0);
  chk('四级人数合计 = 会员总数', tierSumN === st.total, tierSumN + ' vs ' + st.total);
  return out;
}

/* ================= v2.19 会员运营台：四个可办的动词 =================
 * 入会活动 / 储值充值日 / 积分兑换周 / 处理退卡退款。此前这四件事只有
 * 账、没有入口；现在老板能在会员运营页亲手办，账仍走既有真函数：
 * 现金只走 GAME.mut.money，入会走 membEnroll，充值走
 * membStoredCampaignCheck + membStoredCharge，积分走 membPointsRedeem，
 * 退卡走 membStoredRefund（5 日到账与备付口径不绕过）。
 * 人数与金额一律确定性口径：挂现有会员总数 / 客层构成 / 积分未用 /
 * 本金池推导，不掷骰子；同状态同结果，确认框里写的就是办成的。
 * membOpPlan 只读算账（渲染与确认共用一份数）；membOpPreview 只读
 * 预检（不调用会记风险信号的校验，免得看一眼就留痕）；membOpRun
 * 才真办，冷却与办理次数记进 st.ops 随存档走。 */
var MEMB_OPS = {
  enroll: { name: '入会活动', btn: '办一期入会活动', cooldown: function () { return MEMB_PARAMS.opsEnrollCooldownDays; } },
  stored: { name: '储值充值日', btn: '办储值充值日', cooldown: function () { return MEMB_PARAMS.opsStoredCooldownDays; } },
  points: { name: '积分兑换周', btn: '办积分兑换周', cooldown: function () { return MEMB_PARAMS.opsPointsCooldownDays; } },
  refund: { name: '退卡退款', btn: '处理退卡退款', cooldown: function () { return MEMB_PARAMS.opsRefundCooldownDays; } },
};
function membOpsSeed() {
  return {
    enrollLastDay: -10000, enrollRuns: 0,
    storedLastDay: -10000, storedRuns: 0,
    pointsLastDay: -10000, pointsRuns: 0,
    refundLastDay: -10000, refundRuns: 0,
  };
}
function membOpCooldownLeft(kind) {
  var st = memberState();
  var cd = MEMB_OPS[kind].cooldown();
  var left = cd - (membDay() - st.ops[kind + 'LastDay']);
  return left > 0 ? left : 0;
}
function membOpPlan(kind) {
  var st = memberState();
  var P = MEMB_PARAMS;
  if (kind === 'enroll') {
    /* 新会员按现有客层构成拆，余数归上班族（与种子拆分同口径） */
    var bySeg = {}, assigned = 0;
    MEMB_SEGS.forEach(function (sg) { bySeg[sg] = Math.round(P.opsEnrollMembers * (st.bySeg[sg] || 0)); assigned += bySeg[sg]; });
    bySeg.office += (P.opsEnrollMembers - assigned);
    return { kind: kind, cost: P.opsEnrollCost, members: P.opsEnrollMembers, bySeg: bySeg };
  }
  if (kind === 'stored') {
    var people = Math.max(1, Math.floor(st.total * P.opsStoredJoinRate));
    return {
      kind: kind, people: people, payEach: P.opsStoredPay, giftEach: P.opsStoredGift,
      principal: people * P.opsStoredPay, gift: people * P.opsStoredGift,
      giftRate: P.opsStoredGift / P.opsStoredPay,
    };
  }
  if (kind === 'points') {
    var outstanding = membPointsOutstanding(st);
    var redeem = Math.floor(outstanding * P.opsPointsRedeemRate);
    return { kind: kind, outstanding: outstanding, redeem: redeem, valueYuan: membR2(redeem / P.pointsPerYuanValue) };
  }
  if (kind === 'refund') {
    var pool = membR2(st.stored.principal + st.stored.seedEstimated);
    var amount = Math.round(pool * P.opsRefundRate);
    amount = Math.max(P.opsRefundMin, Math.min(P.opsRefundMax, amount));
    amount = Math.min(amount, Math.floor(pool));
    return { kind: kind, pool: pool, amount: amount };
  }
  return null;
}
/* 只读预检：冷却 / 现金 / 红线镜像。红线三条与 membStoredCampaignCheck
 * 同口径只读复述，真正办时仍由既有校验把关并留痕。 */
function membOpPreview(kind) {
  if (!MEMB_OPS[kind]) return { ok: false, reason: '没这件事' };
  var st = memberState();
  var plan = membOpPlan(kind);
  var left = membOpCooldownLeft(kind);
  if (left > 0) {
    return { ok: false, plan: plan, cooldownLeft: left, reason: '上一期' + MEMB_OPS[kind].name + '刚办过，歇 ' + left + ' 天再办，免得会员看腻了' };
  }
  if (kind === 'enroll' && membCash() < plan.cost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，办一期入会活动要 ' + membMoney(plan.cost) + '，先等现金回上来' };
  }
  if (kind === 'stored') {
    if (plan.giftRate > MEMB_PARAMS.storedGiftCap + 1e-9) return { ok: false, plan: plan, reason: '赠得太多，充返送礼最多送到两成' };
    if (membStoredCoverage() < MEMB_PARAMS.storedCoverMin) {
      return { ok: false, plan: plan, reason: '手里的现金盖不住会员储值，先停一停新充值，等会员慢慢花掉或现金回上来再办' };
    }
    if (typeof st.rev12mYuan === 'number' && st.rev12mYuan > 0 && st.stored.balance / st.rev12mYuan > MEMB_PARAMS.storedRevenueCap) {
      return { ok: false, plan: plan, reason: '会员储值已经攒得太多，暂时不能再办充返' };
    }
  }
  if (kind === 'points' && plan.outstanding < MEMB_PARAMS.opsPointsMinOutstanding) {
    return { ok: false, plan: plan, reason: '会员攒着的积分还太少（' + plan.outstanding.toLocaleString() + ' 分），等大家多攒一阵再办兑换周' };
  }
  if (kind === 'refund' && !(plan.amount > 0)) {
    return { ok: false, plan: plan, reason: '卡里已经没有能退的本金了' };
  }
  return { ok: true, plan: plan };
}
function membOpDone(st, kind) {
  st.ops[kind + 'LastDay'] = membDay();
  st.ops[kind + 'Runs'] += 1;
}
function membOpRun(kind) {
  var pre = membOpPreview(kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  if (kind === 'enroll') {
    var paid = false;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
        paid = GAME.mut.money.spend(plan.cost, '会员入会活动');
      }
    } catch (e) { paid = false; }
    if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，活动先不办了' };
    MEMB_SEGS.forEach(function (sg) { if (plan.bySeg[sg] > 0) membEnroll(plan.bySeg[sg], sg, 'normal'); });
    membOpDone(st, kind);
    var segTxt = MEMB_SEGS.filter(function (sg) { return plan.bySeg[sg] > 0; })
      .map(function (sg) { return MEMB_SEG_NAMES[sg] + ' ' + plan.bySeg[sg].toLocaleString() + ' 人'; }).join('、');
    membLog(st, '入会活动', '办了一期入会活动，花了 ' + membMoney(plan.cost) + '，新来 ' + plan.members.toLocaleString() + ' 位注册会员（' + segTxt + '）');
    return { ok: true, plan: plan, note: '新来 ' + plan.members.toLocaleString() + ' 位注册会员，会员总数到了 ' + st.total.toLocaleString() + ' 人' };
  }
  if (kind === 'stored') {
    var chk = membStoredCampaignCheck(plan.giftRate, {});
    if (!chk.ok) return { ok: false, plan: plan, reason: chk.reason };
    var ch = membStoredCharge(plan.principal, plan.gift, { batchCards: plan.people });
    if (!ch.ok) return { ok: false, plan: plan, reason: ch.reason };
    membOpDone(st, kind);
    membLog(st, '储值充值日', '办了储值充值日，充 ' + membMoney(plan.payEach) + ' 送 ' + membMoney(plan.giftEach) + '，' + plan.people.toLocaleString() + ' 位会员来充，公司收进现金 ' + membMoney(plan.principal) + '，卡里多欠会员 ' + membMoney(plan.principal + plan.gift));
    return { ok: true, plan: plan, note: plan.people.toLocaleString() + ' 位会员充了卡，收进现金 ' + membMoney(plan.principal) + '，会员卡里还没花的钱到了 ' + membMoney(st.stored.balance) };
  }
  if (kind === 'points') {
    var rd = membPointsRedeem(plan.redeem, { kind: 'dish' }); // 换菜换券，不受一单抵两成的限
    if (!rd.ok) return { ok: false, plan: plan, reason: rd.reason };
    /* 让利成本记既有让利账（收入抵减口径）：本月 / 累计 / 按等级人口拆，
     * 分位余数归注册会员，保证各级之和 = 本次让利（对账恒等不破）。 */
    var mk = membMonthKey(membDay());
    if (st.concession.monthKey !== mk) { st.concession.monthKey = mk; st.concession.monthYuan = 0; }
    st.concession.monthYuan = membR2(st.concession.monthYuan + rd.valueYuan);
    st.concession.totalYuan = membR2(st.concession.totalYuan + rd.valueYuan);
    var splitLeft = rd.valueYuan;
    MEMB_TIERS.slice(1).forEach(function (t) {
      var share = st.total > 0 ? membR2(rd.valueYuan * ((st.byTier[t] || 0) / st.total)) : 0;
      st.concession.byTier[t] = membR2((st.concession.byTier[t] || 0) + share);
      splitLeft = membR2(splitLeft - share);
    });
    st.concession.byTier.normal = membR2((st.concession.byTier.normal || 0) + splitLeft);
    membOpDone(st, kind);
    membLog(st, '积分兑换周', '办了积分兑换周，会员用掉 ' + plan.redeem.toLocaleString() + ' 积分换菜换券，让利 ' + membMoney(rd.valueYuan) + '，还欠会员的积分账少了这么多');
    return { ok: true, plan: plan, note: '会员用掉 ' + plan.redeem.toLocaleString() + ' 积分，让利 ' + membMoney(rd.valueYuan) + '，还欠着会员 ' + membMoney(st.points.liabilityYuan) + ' 的积分' };
  }
  if (kind === 'refund') {
    var rf = membStoredRefund(plan.amount); // 本金退、赠额废、5 日到账、备付口径全走既有路
    if (!rf.ok) return { ok: false, plan: plan, reason: rf.reason };
    membOpDone(st, kind);
    return { ok: true, plan: plan, note: '退卡办好了，本金 ' + membMoney(rf.principal) + ' 将在 5 天内到账' + (rf.giftVoid > 0 ? '，送的 ' + membMoney(rf.giftVoid) + ' 一并作废' : '') };
  }
  return { ok: false, reason: '没这件事' };
}
/* 确认框文案：金额与后果写清，数与 membOpPlan 同一份 */
function membOpConfirmText(kind) {
  var plan = membOpPlan(kind);
  if (!plan) return '';
  if (kind === 'enroll') return '办一期入会活动？\n各店门口和商圈里招新，要花 ' + membMoney(plan.cost) + ' 现金，预计新来约 ' + plan.members.toLocaleString() + ' 位注册会员。\n办完要歇 ' + MEMB_PARAMS.opsEnrollCooldownDays + ' 天才能再办下一期。';
  if (kind === 'stored') return '办储值充值日？\n充 ' + membMoney(plan.payEach) + ' 送 ' + membMoney(plan.giftEach) + '，预计约 ' + plan.people.toLocaleString() + ' 位会员来充。\n公司先收进现金 ' + membMoney(plan.principal) + '，但会员卡里会多欠 ' + membMoney(plan.principal + plan.gift) + '，以后他们来吃饭花掉、或退卡时都要认。\n办完要歇 ' + MEMB_PARAMS.opsStoredCooldownDays + ' 天才能再办。';
  if (kind === 'points') return '办积分兑换周？\n让会员拿攒着的积分换菜换券，预计用掉 ' + plan.redeem.toLocaleString() + ' 分，等于让利 ' + membMoney(plan.valueYuan) + '。\n还欠会员的积分账会同额减少。办完要歇 ' + MEMB_PARAMS.opsPointsCooldownDays + ' 天才能再办。';
  if (kind === 'refund') return '处理退卡退款？\n把这阵子申请退卡的会员办了：退本金 ' + membMoney(plan.amount) + '，当初送的部分一并作废。\n钱在 5 天内从公司现金里出账到会员手里。';
  return '';
}

/* ================= v2.23 沉睡召回 =================
 * 沉睡池逐日演化（日结调用）：活跃会员按等级日率沉下去（新沉睡的人
 * 记 90 天，与池里老人按人头加权平均睡了多久）；沉睡的人每日约
 * 九十分之一睡满 180 天转流失。回来的人在召回结算时离开池子。
 * 人数确定性推导、不掷骰子，同状态同结果。 */
function membSleepDayTick(st, day) {
  var P = MEMB_PARAMS;
  st.sleep.forEach(function (b) {
    var cell = membCell(st, b.seg, b.tier);
    var active = Math.max(0, cell.n - b.count - b.lost);
    var inflow = Math.round(active * (P.sleepInflowRate[b.tier] || 0));
    var toLost = Math.round(b.count / (P.lostDays - P.sleepDays));
    toLost = Math.min(toLost, b.count);
    var stay = b.count - toLost;
    var days = Math.min(P.lostDays, (b.sleepDays || P.sleepDays) + 1);
    b.sleepDays = (stay + inflow) > 0
      ? Math.round(((stay * days + inflow * P.sleepDays) / (stay + inflow)) * 10) / 10
      : P.sleepDays;
    b.count = stay + inflow;
    b.lost += toLost;
  });
  /* 召回窗口走完的自动结算（快进多日也逐日对齐） */
  st.recallCampaigns.forEach(function (c) {
    if (c.state === 'open' && day >= c.settleDay) membRecallSettleCampaign(st, c, day);
  });
  /* 店群没人张罗会慢慢凉下来 */
  for (var k in st.communityGroups) {
    var g = st.communityGroups[k];
    if (typeof g.activity === 'number') {
      g.activity = Math.max(P.groupActivityFloor, Math.round((g.activity - P.groupActivityDecayPerDay) * 100) / 100);
    }
  }
  return st;
}
var MEMB_RECALL_SCOPES = {
  gold:   { name: '金卡和黑金老会员', tiers: ['black', 'gold'] },
  silver: { name: '银卡以上的老会员', tiers: ['black', 'gold', 'silver'] },
  all:    { name: '久没来的老会员', tiers: ['black', 'gold', 'silver', 'normal'] },
};
function membRecallBatchRate(b) {
  var P = MEMB_PARAMS;
  var sleepFactor = Math.max(0.45, Math.min(1, 1 - ((b.sleepDays || P.sleepDays) - P.sleepDays) / 240));
  var decay = Math.pow(P.recallDecay, b.recalls || 0);
  return (P.recallBaseRate[b.tier] || 0.05) * sleepFactor * decay;
}
/* 只读算账：这一期找谁、找多少人、花多少钱、预计回来多少人花多少。
 * scope 为 gold/silver/all；也可传单个沉睡批次 id（seg|tier）只找那一批。
 * 选人顺序：等级高的先找，同等级睡得短的先找；45 天内刚找过的批次
 * 跳过（同一批人短期内不反复打扰）；一期最多找 recallCap 人。 */
function membRecallPlan(scope) {
  var st = memberState();
  var P = MEMB_PARAMS;
  var day = membDay();
  var tiers = null, onlyBatch = null, scopeName = '';
  if (MEMB_RECALL_SCOPES[scope]) { tiers = MEMB_RECALL_SCOPES[scope].tiers; scopeName = MEMB_RECALL_SCOPES[scope].name; }
  else {
    var hit = st.sleep.filter(function (b) { return b.id === scope; })[0];
    if (!hit) return null;
    onlyBatch = hit; tiers = [hit.tier];
    scopeName = MEMB_SEG_NAMES[hit.seg] + '里的' + MEMB_TIER_NAMES[hit.tier];
  }
  var locked = 0, lockedLeft = 0;
  var cands = st.sleep.filter(function (b) {
    if (tiers.indexOf(b.tier) < 0 || (onlyBatch && b.id !== onlyBatch.id) || !(b.count > 0)) return false;
    var left = P.recallBatchLockDays - (day - b.lastRecallDay);
    if (left > 0) { locked += b.count; lockedLeft = Math.max(lockedLeft, left); return false; }
    return true;
  }).sort(function (a, b2) {
    var ta = MEMB_TIERS.indexOf(a.tier), tb = MEMB_TIERS.indexOf(b2.tier);
    if (ta !== tb) return tb - ta;
    return (a.sleepDays || 0) - (b2.sleepDays || 0);
  });
  var rows = [], capLeft = P.recallCap;
  cands.forEach(function (b) {
    if (capLeft <= 0) return;
    var targeted = Math.min(b.count, capLeft);
    capLeft -= targeted;
    var rate = membRecallBatchRate(b);
    var returned = Math.floor(targeted * rate);
    rows.push({
      batchId: b.id, seg: b.seg, tier: b.tier, targeted: targeted,
      rate: Math.round(rate * 10000) / 10000, returned: returned,
      couponEach: P.recallCoupon[b.tier] || 10,
      coupon: returned * (P.recallCoupon[b.tier] || 10),
      spend: returned * (P.recallTicket[b.tier] || 42),
    });
  });
  var targeted = rows.reduce(function (n, r) { return n + r.targeted; }, 0);
  var returned = rows.reduce(function (n, r) { return n + r.returned; }, 0);
  var coupon = rows.reduce(function (n, r) { return n + r.coupon; }, 0);
  var spend = rows.reduce(function (n, r) { return n + r.spend; }, 0);
  var touch = Math.round(targeted * P.recallTouchCost);
  return {
    scope: scope, scopeName: scopeName, rows: rows,
    targeted: targeted, returned: returned, coupon: coupon, spend: spend,
    touch: touch, upfront: touch + coupon,
    food: Math.round(spend * P.foodCostRate),
    windowDays: P.recallWindowDays, locked: locked, lockedLeft: lockedLeft,
  };
}
function membRecallCooldownLeft() {
  var st = memberState();
  var left = MEMB_PARAMS.recallCooldownDays - (membDay() - st.recall.lastDay);
  return left > 0 ? left : 0;
}
/* 只读预检：冷却 / 没人可找 / 现金 */
function membRecallPreview(scope) {
  var plan = membRecallPlan(scope);
  if (!plan) return { ok: false, reason: '没这批老会员' };
  var left = membRecallCooldownLeft();
  if (left > 0) return { ok: false, plan: plan, cooldownLeft: left, reason: '上一期刚找过老会员，歇 ' + left + ' 天再找，免得人家嫌烦' };
  if (!(plan.targeted > 0)) {
    if (plan.locked > 0) return { ok: false, plan: plan, reason: '这批老会员刚被找过，歇 ' + plan.lockedLeft + ' 天再找他们，先别反复打扰' };
    return { ok: false, plan: plan, reason: '眼下没有久没来的' + plan.scopeName + '，大家都还常来' };
  }
  if (membCash() < plan.upfront) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，找这一批老会员要先花 ' + membMoney(plan.upfront) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membRecallConfirmText(scope) {
  var plan = membRecallPlan(scope);
  if (!plan) return '';
  return '请' + plan.scopeName + '回来吃一顿？\n' +
    '这一期找 ' + plan.targeted.toLocaleString() + ' 位久没来的老会员，发回店券、店员挨个招呼，先花 ' + membMoney(plan.upfront) + ' 现金（招呼人的开销 ' + membMoney(plan.touch) + '，回店券只算真回来的人 ' + membMoney(plan.coupon) + '）。\n' +
    '预计 ' + plan.windowDays + ' 天里约 ' + plan.returned.toLocaleString() + ' 人回来，回来的人大约花 ' + membMoney(plan.spend) + '，食材约 ' + membMoney(plan.food) + '。\n' +
    '找过的人 45 天内不再打扰，下一期召回至少歇 ' + MEMB_PARAMS.recallCooldownDays + ' 天。';
}
/* 真办：先扣触达 + 券预提，记一期召回，窗口走完结算回店消费。
 * couponYuan 为旧签名保留位，券面按等级定（稿 §8.2），不接受外来改价。 */
function membRecallStart(scope, couponYuan) {
  var pre = membRecallPreview(scope);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  var paid = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      paid = GAME.mut.money.spend(plan.upfront, '请老会员回来（招呼与回店券）');
    }
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，这一期先不找了' };
  var day = membDay();
  plan.rows.forEach(function (r) {
    var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
    if (b) { b.lastRecallDay = day; b.recalls += 1; }
  });
  st.recall.seq += 1;
  var camp = {
    id: 'recall-' + st.recall.seq, scope: scope, scopeName: plan.scopeName,
    startDay: day, settleDay: day + plan.windowDays, state: 'open',
    targeted: plan.targeted, returned: plan.returned,
    touch: plan.touch, coupon: plan.coupon, spend: plan.spend, food: plan.food,
    rows: plan.rows,
  };
  st.recallCampaigns.push(camp);
  while (st.recallCampaigns.length > 24) st.recallCampaigns.shift();
  st.recall.lastDay = day;
  st.recall.runs += 1;
  membLog(st, '请老会员回来', '找了 ' + plan.targeted.toLocaleString() + ' 位' + plan.scopeName + '，发了回店券，先花 ' + membMoney(plan.upfront) + '，等他们这 ' + plan.windowDays + ' 天回来');
  return {
    ok: true, plan: plan, campaignId: camp.id,
    note: '已经招呼了 ' + plan.targeted.toLocaleString() + ' 位老会员，预计 ' + plan.windowDays + ' 天里约 ' + plan.returned.toLocaleString() + ' 人回来',
  };
}
/* 结算一期：回来的人离开沉睡池，回店消费进现金、食材真出账，
 * 成长与积分按实付（扣掉券的部分）记进会员账。幂等：结过的不再结。 */
function membRecallSettleCampaign(st, camp, day) {
  if (!camp || camp.state !== 'open') return null;
  camp.state = 'settled';
  camp.settledDay = day;
  camp.rows.forEach(function (r) {
    var b = st.sleep.filter(function (x) { return x.id === r.batchId; })[0];
    if (b) {
      var back = Math.min(r.returned, b.count);
      b.count -= back;
      b.returnedTotal += back;
    }
    var realPaid = Math.max(0, r.spend - r.coupon); // 券抵掉的部分不攒成长、不发积分
    if (realPaid > 0) membSettleSpend(r.seg, r.tier, realPaid, {});
  });
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) {
      if (camp.spend > 0) GAME.mut.money.earn(camp.spend, '老会员回店消费');
      if (camp.food > 0) GAME.mut.money.spend(camp.food, '老会员回店食材');
    }
  } catch (e) {}
  st.recall.returnedTotal += camp.returned;
  st.recall.spendTotal += camp.spend;
  st.recall.couponTotal += camp.coupon;
  membLog(st, '老会员回来', '这一期找的' + camp.scopeName + '里，' + camp.returned.toLocaleString() + ' 人真回来了，一共花了 ' + membMoney(camp.spend) + '，人又热乎起来了');
  membSyncCustomers(st);
  return camp;
}
function membRecallSettle(campaignId) {
  var st = memberState();
  var day = membDay();
  if (!campaignId) {
    var due = st.recallCampaigns.filter(function (c) { return c.state === 'open' && day >= c.settleDay; });
    if (!due.length) return { ok: false, reason: '没有到期的召回，老会员还在路上' };
    due.forEach(function (c) { membRecallSettleCampaign(st, c, day); });
    return { ok: true, settled: due.length };
  }
  var camp = st.recallCampaigns.filter(function (c) { return c.id === campaignId; })[0];
  if (!camp) return { ok: false, reason: '没这一期召回' };
  if (camp.state !== 'open') return { ok: false, reason: '这一期已经结过了' };
  if (day < camp.settleDay) return { ok: false, reason: '回店券还没到期，老会员还有 ' + (camp.settleDay - day) + ' 天可以回来，先等等' };
  membRecallSettleCampaign(st, camp, day);
  return { ok: true, campaign: camp, note: camp.returned.toLocaleString() + ' 位老会员回来了，花了 ' + membMoney(camp.spend) };
}

/* ================= v2.23 店群运营 =================
 * 按城市分组：一城的门店共用一个店群阵地。群里有多少人按门店营收
 * 占比分会员总数再乘入群率推导（营收没数时按店数分）。三件事真花钱，
 * 后果进各店账（st.community[storeId]）与会员账，口碑只走
 * addImpulse 的 campaign 口（稿 §6.3），不新造来客路子。 */
function membStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    return list.filter(function (s) { return s && s.id != null; });
  } catch (e) { return []; }
}
function membStoreGroups() {
  var st = memberState();
  var stores = membStores();
  var byCity = {}, order = [];
  stores.forEach(function (s) {
    var city = s.city || '本地';
    if (!byCity[city]) { byCity[city] = []; order.push(city); }
    byCity[city].push(s);
  });
  var totalRev = stores.reduce(function (n, s) { return n + (s.revenue || 0); }, 0);
  return order.map(function (city) {
    var list = byCity[city];
    var rev = list.reduce(function (n, s) { return n + (s.revenue || 0); }, 0);
    var share = totalRev > 0 ? rev / totalRev : (stores.length ? list.length / stores.length : 0);
    var saved = st.communityGroups[city] || {};
    return {
      key: city, city: city, stores: list,
      members: Math.round(st.total * share * MEMB_PARAMS.groupJoinRate),
      activity: (typeof saved.activity === 'number') ? saved.activity : MEMB_PARAMS.groupActivitySeed,
      lastDay: (typeof saved.lastDay === 'number') ? saved.lastDay : -10000,
      runs: saved.runs || 0,
    };
  }).sort(function (a, b) { return b.stores.length - a.stores.length; });
}
function membGroupOf(storeIdOrCity) {
  var groups = membStoreGroups();
  for (var i = 0; i < groups.length; i++) {
    if (groups[i].key === storeIdOrCity) return groups[i];
    for (var j = 0; j < groups[i].stores.length; j++) {
      if (String(groups[i].stores[j].id) === String(storeIdOrCity)) return groups[i];
    }
  }
  return null;
}
function membCommunityPlan(storeIdOrCity, kind) {
  var def = MEMB_PARAMS.communityKinds[kind];
  if (!def) return null;
  var group = membGroupOf(storeIdOrCity);
  if (!group) return null;
  var st = memberState();
  var saved = st.communityGroups[group.key] || {};
  var day = membDay();
  var kindLast = (saved.kindLastDay && typeof saved.kindLastDay[kind] === 'number') ? saved.kindLastDay[kind] : -10000;
  var sinceLast = day - kindLast;
  var repeatFactor = sinceLast < 30 ? 0.7 : (sinceLast < 60 ? 0.85 : 1);
  var activityFactor = group.activity < MEMB_PARAMS.groupDead ? 0.5 : (0.6 + 0.4 * group.activity / 100);
  var factor = Math.round(activityFactor * repeatFactor * 10000) / 10000;
  var n = group.stores.length;
  var spend = Math.round(def.spendPerStore * n * factor);
  return {
    kind: kind, name: def.name, groupKey: group.key, city: group.city,
    storeIds: group.stores.map(function (s) { return s.id; }),
    storeNames: group.stores.map(function (s) { return s.name || ('门店' + s.id); }),
    storeCount: n, members: group.members, activity: group.activity,
    factor: factor, cost: def.costPerStore * n,
    enroll: Math.round(def.enrollPerStore * n * factor),
    spend: spend, food: Math.round(spend * MEMB_PARAMS.foodCostRate),
    concession: Math.round(def.concessionPerStore * n * factor),
    cooldownDays: def.cooldownDays,
    cooldownLeft: Math.max(0, def.cooldownDays - sinceLast),
  };
}
function membCommunityPreview(storeIdOrCity, kind) {
  if (!MEMB_PARAMS.communityKinds[kind]) return { ok: false, reason: '没这件事' };
  var plan = membCommunityPlan(storeIdOrCity, kind);
  if (!plan) return { ok: false, reason: '还没有门店，先开店再张罗店群' };
  if (plan.cooldownLeft > 0) {
    return { ok: false, plan: plan, cooldownLeft: plan.cooldownLeft, reason: plan.city + '店群刚办过' + plan.name + '，歇 ' + plan.cooldownLeft + ' 天再办，群里的人也需要缓一缓' };
  }
  if (membCash() < plan.cost) {
    return { ok: false, plan: plan, reason: '手头现金只有 ' + membMoney(membCash()) + '，在' + plan.city + '办' + plan.name + '要 ' + membMoney(plan.cost) + '，先等现金回上来' };
  }
  return { ok: true, plan: plan };
}
function membCommunityConfirmText(storeIdOrCity, kind) {
  var plan = membCommunityPlan(storeIdOrCity, kind);
  if (!plan) return '';
  var txt = '在' + plan.city + '店群办' + plan.name + '？\n' +
    '影响' + plan.city + '的 ' + plan.storeCount + ' 家店（' + plan.storeNames.join('、') + '），群里约 ' + plan.members.toLocaleString() + ' 位会员，要花 ' + membMoney(plan.cost) + ' 现金。\n' +
    '预计新来约 ' + plan.enroll.toLocaleString() + ' 位会员';
  if (plan.spend > 0) txt += '，群里的人回来吃饭约花 ' + membMoney(plan.spend) + '，食材约 ' + membMoney(plan.food);
  if (plan.concession > 0) txt += '，专享价让利约 ' + membMoney(plan.concession) + ' 记在会员让利账上';
  txt += '。\n办完要歇 ' + plan.cooldownDays + ' 天才能在' + plan.city + '再办' + plan.name + '。';
  return txt;
}
function membImpulse(storeId, seg, delta, lag) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers && typeof GAME.mut.customers.addImpulse === 'function') {
      GAME.mut.customers.addImpulse(storeId, seg, Math.round(delta * 100) / 100, lag, 'campaign');
    }
  } catch (e) {}
}
function membAddConcession(st, amount) {
  if (!(amount > 0)) return;
  var mk = membMonthKey(membDay());
  if (st.concession.monthKey !== mk) { st.concession.monthKey = mk; st.concession.monthYuan = 0; }
  st.concession.monthYuan = membR2(st.concession.monthYuan + amount);
  st.concession.totalYuan = membR2(st.concession.totalYuan + amount);
  var left = amount;
  MEMB_TIERS.slice(1).forEach(function (t) {
    var share = st.total > 0 ? membR2(amount * ((st.byTier[t] || 0) / st.total)) : 0;
    st.concession.byTier[t] = membR2((st.concession.byTier[t] || 0) + share);
    left = membR2(left - share);
  });
  st.concession.byTier.normal = membR2((st.concession.byTier.normal || 0) + left);
}
function membEnrollBySeg(st, n) {
  if (!(n > 0)) return;
  var assigned = 0, bySeg = {};
  MEMB_SEGS.forEach(function (sg) { bySeg[sg] = Math.round(n * (st.bySeg[sg] || 0)); assigned += bySeg[sg]; });
  bySeg.office += (n - assigned);
  MEMB_SEGS.forEach(function (sg) { if (bySeg[sg] > 0) membEnroll(bySeg[sg], sg, 'normal'); });
}
function membCommunityAction(storeIdOrCity, kind) {
  var pre = membCommunityPreview(storeIdOrCity, kind);
  if (!pre.ok) return { ok: false, reason: pre.reason, plan: pre.plan };
  var st = memberState();
  var plan = pre.plan;
  var def = MEMB_PARAMS.communityKinds[kind];
  var paid = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      paid = GAME.mut.money.spend(plan.cost, plan.city + '店群' + plan.name);
    }
  } catch (e) { paid = false; }
  if (!paid) return { ok: false, plan: plan, reason: '现金没付出去，这件事先不办了' };
  var day = membDay();
  /* 回店消费：现金进账、食材出账、成长积分按等级人口拆记 */
  if (plan.spend > 0) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) {
        GAME.mut.money.earn(plan.spend, plan.city + '店群' + plan.name + '回店消费');
        if (plan.food > 0) GAME.mut.money.spend(plan.food, plan.city + '店群' + plan.name + '食材');
      }
    } catch (e) {}
    var seg = def.spendSeg || 'family';
    MEMB_TIERS.forEach(function (t) {
      var share = st.total > 0 ? Math.round(plan.spend * ((st.byTier[t] || 0) / st.total)) : 0;
      if (share > 0) membSettleSpend(seg, t, share, {});
    });
  }
  if (plan.concession > 0) membAddConcession(st, plan.concession);
  membEnrollBySeg(st, plan.enroll);
  /* 口碑与各店账 */
  var perStoreSpend = plan.storeCount ? Math.round(plan.spend / plan.storeCount) : 0;
  var perStoreCost = plan.storeCount ? Math.round(plan.cost / plan.storeCount) : 0;
  var perStoreMembers = plan.storeCount ? Math.round(plan.members / plan.storeCount) : 0;
  var group = membGroupOf(plan.groupKey);
  var newActivity = Math.min(100, Math.round((group.activity + def.activityGain) * 100) / 100);
  plan.storeIds.forEach(function (sid) {
    def.impulse.forEach(function (im) { membImpulse(sid, im.seg, im.delta * plan.factor, im.lag); });
    var rec = st.community[sid] || { members: 0, activity: MEMB_PARAMS.groupActivitySeed, lastActionDay: -10000, keeperEmpId: null, runs: 0, revYuan: 0, costYuan: 0 };
    rec.members = perStoreMembers;
    rec.activity = newActivity;
    rec.lastActionDay = day;
    rec.runs = (rec.runs || 0) + 1;
    rec.revYuan = (rec.revYuan || 0) + perStoreSpend;
    rec.costYuan = (rec.costYuan || 0) + perStoreCost;
    st.community[sid] = rec;
  });
  var saved = st.communityGroups[plan.groupKey] || { activity: MEMB_PARAMS.groupActivitySeed, lastDay: -10000, runs: 0, kindLastDay: {} };
  saved.activity = newActivity;
  saved.lastDay = day;
  saved.runs = (saved.runs || 0) + 1;
  if (!saved.kindLastDay) saved.kindLastDay = {};
  saved.kindLastDay[kind] = day;
  st.communityGroups[plan.groupKey] = saved;
  membLog(st, plan.city + '店群', '在' + plan.city + '的 ' + plan.storeCount + ' 家店群里办了' + plan.name + '，花了 ' + membMoney(plan.cost) +
    '，新来约 ' + plan.enroll.toLocaleString() + ' 位会员' + (plan.spend > 0 ? '，群里的人回来花了 ' + membMoney(plan.spend) : '') + '，群里热闹了些');
  membSyncCustomers(st);
  return {
    ok: true, plan: plan,
    note: plan.city + '店群办了' + plan.name + '，新来约 ' + plan.enroll.toLocaleString() + ' 位会员' +
      (plan.spend > 0 ? '，回来吃饭花了 ' + membMoney(plan.spend) : ''),
  };
}
function membChurnTask(batchId) { return { ok: false, phase: 2, reason: '流失预警二期开放' }; }
function membCalendarPlan(nodeId, budget) {
  var st = memberState();
  st.calendar.push({ nodeId: nodeId, day: membDay(), planState: '已排期', budget: membR2(budget || 0), activityId: null });
  return { ok: true, phase: 2, note: '排期已记下，节日战役二期开放' };
}

/* ================= 注册 GAME.sel / GAME.mut（不改 store.js） ================= */
function memberInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.memberTotal) {
      GAME.sel.memberTotal = membTotal;
      GAME.sel.memberByTier = membByTier;
      GAME.sel.memberBySeg = membBySeg;
      GAME.sel.memberShare = membShare;
      GAME.sel.memberFreqGap = membFreqGap;
      GAME.sel.memberState = memberState;
      GAME.sel.storedLiability = membStoredLiability;
      GAME.sel.pointsLiability = membPointsLiability;
      GAME.sel.storedEscrowFrozen = membStoredEscrowFrozen;
      GAME.sel.storedCoverage = membStoredCoverage;
      GAME.sel.memberConcessionMonth = membConcessionMonth;
      GAME.sel.sleepCount = membSleepCount;
      GAME.sel.churnCount = membChurnCount;
      GAME.sel.memberSleepBands = membSleepBands;
      GAME.sel.memberStoreGroups = membStoreGroups;
    }
    if (GAME.mut && !GAME.mut.member) {
      GAME.mut.member = {
        enroll: function (n, seg, tier) { return membEnroll(n, seg, tier); },
        addGrowth: function (seg, tier, yuan) { return membAddGrowth(seg, tier, yuan); },
        tierMove: function (seg, from, to, n) { return membTierMove(seg, from, to, n); },
        pointsIssue: function (points, opts) { return membPointsIssue(points, opts); },
        pointsRedeem: function (points, opts) { return membPointsRedeem(points, opts); },
        pointsExpire: function () { return membPointsExpire(); },
        settleSpend: function (seg, tier, paidYuan, opts) { return membSettleSpend(seg, tier, paidYuan, opts); },
        storedCharge: function (yuan, giftYuan, opts) { return membStoredCharge(yuan, giftYuan, opts); },
        storedConsume: function (yuan) { return membStoredConsume(yuan); },
        storedRefund: function (yuan) { return membStoredRefund(yuan); },
        storedCampaignCheck: function (giftRate, opts) { return membStoredCampaignCheck(giftRate, opts); },
        opsPreview: function (kind) { return membOpPreview(kind); },
        opsRun: function (kind) { return membOpRun(kind); },
        setRev12m: function (yuan) { return membSetRev12m(yuan); },
        communityAction: function (storeIdOrCity, kind) { return membCommunityAction(storeIdOrCity, kind); },
        communityPreview: function (storeIdOrCity, kind) { return membCommunityPreview(storeIdOrCity, kind); },
        recallStart: function (scope, couponYuan) { return membRecallStart(scope, couponYuan); },
        recallPreview: function (scope) { return membRecallPreview(scope); },
        recallSettle: function (campaignId) { return membRecallSettle(campaignId); },
        churnTask: function (batchId) { return membChurnTask(batchId); },
        calendarPlan: function (nodeId, budget) { return membCalendarPlan(nodeId, budget); },
      };
    }
    return true;
  } catch (e) { return false; }
}
memberInstall();
/* 日推进：订阅 GAME 'time'，按天去重自跑（不改 SIM） */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { memberDayTick(membDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：品牌营销中心「会员运营」页签深化（稿 §12） =================
 * 等级分布 / 储值与存管冻结 / 覆盖倍数 / 积分负债三本账同屏。
 * 文案只写店里世界的事；储值提示写人话，不写条文号。 */
var memberTab = 'home';
var membGroupCity = ''; // 店群卡当前选中的城市（重画时不丢）
function memberCenterHome(el, B, d) {
  if (!el) return;
  var st = memberState();
  var bal = st.stored.balance;
  var frozen = membStoredEscrowFrozen();
  var cash = membCash();
  var cover = membStoredCoverage();
  var coverTxt = bal > 0 ? (Math.round(cover * 100) / 100) + ' 倍' : '—';
  var coverWarn = bal > 0 && cover < 1;
  var pts = st.points;
  var tierRows = MEMB_TIERS.map(function (t) {
    var n = st.byTier[t] || 0;
    var pct = st.total > 0 ? Math.round(n / st.total * 1000) / 10 : 0;
    var def = st.tiers.filter(function (x) { return x.id === t; })[0] || {};
    var right = t === 'normal' ? '攒积分，1 分当 1 分钱攒着' : ('消费 ' + Math.round((def.discount || 1) * 100) / 10 + ' 折 · 积分 ×' + (def.pointsMult || 1));
    return '<tr><td>' + MEMB_TIER_NAMES[t] + '</td><td style="text-align:right">' + n.toLocaleString() + ' 人</td><td style="text-align:right">' + pct + '%</td><td>' + right + '</td></tr>';
  }).join('');
  var recentLog = st.log.slice(-6).reverse().map(function (l) {
    return '<div style="font-size:12px;padding:3px 0;border-bottom:1px dashed var(--line,#2a3444)">' + membFmtDate(l.day) + ' · ' + l.note + '</div>';
  }).join('');
  /* v2.19 运营台：四件事的说明与按钮，数与确认框、真账同一份 plan */
  var pEnroll = membOpPlan('enroll'), pStored = membOpPlan('stored'), pPoints = membOpPlan('points'), pRefund = membOpPlan('refund');
  function opRow(kind, title, desc) {
    var left = membOpCooldownLeft(kind);
    var btn = left > 0
      ? '<button class="actBtn" disabled style="opacity:.55">歇一歇 · ' + left + ' 天后再办</button>'
      : '<button class="actBtn" data-memb-act="' + kind + '">' + MEMB_OPS[kind].btn + '</button>';
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + title + '</b><br><span style="color:var(--mut)">' + desc + '</span></div>' +
      '<div>' + btn + '</div></div>';
  }
  var opsCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>这阵子办点什么</span></div>' +
    opRow('enroll', '入会活动', '在各店门口和商圈里招新，花 ' + membMoney(pEnroll.cost) + ' 现金，预计新来约 ' + pEnroll.members.toLocaleString() + ' 位注册会员。') +
    opRow('stored', '储值充值日', '充 ' + membMoney(pStored.payEach) + ' 送 ' + membMoney(pStored.giftEach) + '，预计约 ' + pStored.people.toLocaleString() + ' 位会员来充，先收进现金 ' + membMoney(pStored.principal) + '，卡里多欠会员 ' + membMoney(pStored.principal + pStored.gift) + '。' +
      (membStoredCoverage() < MEMB_PARAMS.storedCoverMin ? '眼下现金盖不住会员储值，这件事先办不了。' : '')) +
    opRow('points', '积分兑换周', pPoints.outstanding > 0
      ? '让会员拿攒着的积分换菜换券，预计用掉 ' + pPoints.redeem.toLocaleString() + ' 分，等于让利 ' + membMoney(pPoints.valueYuan) + '，欠会员的积分账同额减少。'
      : '会员还没攒下多少积分，等大家多来吃几顿、积分攒起来了再办。') +
    opRow('refund', '退卡退款', '把这阵子申请退卡的会员办了，退本金约 ' + membMoney(pRefund.amount) + '，送的部分作废，5 天内到账。') +
    '</div>';
  /* v2.23 老会员与店群：久没来的人按等级摆出来，能请回来多少写清；
   * 店群按城市选，办什么、花多少钱、影响哪几家店都写在按钮旁。 */
  var bands = membSleepBands();
  var btnStyle = 'min-height:44px;padding:10px 14px';
  function recallRow(scope, title) {
    var plan = membRecallPlan(scope);
    var pre = membRecallPreview(scope);
    var desc = plan && plan.targeted > 0
      ? '找 ' + plan.targeted.toLocaleString() + ' 人，先花 ' + membMoney(plan.upfront) + '，预计 ' + plan.windowDays + ' 天里约 ' + plan.returned.toLocaleString() + ' 人回来花 ' + membMoney(plan.spend) + '。'
      : (pre.reason || '');
    if (!pre.ok && plan && plan.targeted > 0) desc += pre.reason + '。';
    return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
      '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + title + '</b><br><span style="color:var(--mut)">' + desc + '</span></div>' +
      '<div><button class="actBtn" style="' + btnStyle + '" data-memb-recall="' + scope + '">请他们回来</button></div></div>';
  }
  var openCamp = st.recallCampaigns.filter(function (c) { return c.state === 'open'; })[0];
  var recallCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>久没来的老会员</span></div>' +
    '<div style="font-size:12px;line-height:1.7;color:var(--mut)">有 ' + bands.recallable.toLocaleString() + ' 位会员三个月没来了（注册 ' + bands.byTier.normal.toLocaleString() +
    ' 人、银卡 ' + bands.byTier.silver.toLocaleString() + ' 人、金卡 ' + bands.byTier.gold.toLocaleString() + ' 人、黑金 ' + bands.byTier.black.toLocaleString() + ' 人），发张回店券、让店员招呼一声，能请回来一部分。' +
    (bands.lost > 0 ? '另有 ' + bands.lost.toLocaleString() + ' 人半年多没来，先不打扰了。' : '') +
    (openCamp ? '上一期找的 ' + openCamp.targeted.toLocaleString() + ' 人还在回店券有效期里，到' + membFmtDate(openCamp.settleDay) + '结账看回来多少。' : '') + '</div>' +
    recallRow('gold', '请金卡和黑金老会员回来') +
    recallRow('silver', '请银卡以上的老会员回来') +
    recallRow('all', '请久没来的老会员回来') +
    '</div>';
  var groups = membStoreGroups();
  var curGroup = groups.filter(function (g) { return g.key === membGroupCity; })[0] || groups[0] || null;
  var groupCard;
  if (!curGroup) {
    groupCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>各店的会员群</span></div>' +
      '<div style="font-size:12px;color:var(--mut);line-height:1.7">还没有门店，等店开起来，店长会把常客拉进群里。</div></div>';
  } else {
    membGroupCity = curGroup.key;
    var warmTxt = curGroup.activity < MEMB_PARAMS.groupDead ? '群里有点冷清，先张罗一次把人气带回来。'
      : (curGroup.activity >= 70 ? '群里正热闹。' : '群里还算有人说话。');
    var cityOpts = groups.map(function (g) {
      return '<option value="' + g.key + '"' + (g.key === curGroup.key ? ' selected' : '') + '>' + g.city + '（' + g.stores.length + ' 家店）</option>';
    }).join('');
    function groupRow(kind, desc) {
      var plan = membCommunityPlan(curGroup.key, kind);
      var pre = membCommunityPreview(curGroup.key, kind);
      var extra = plan ? ('花 ' + membMoney(plan.cost) + '，预计新来约 ' + plan.enroll.toLocaleString() + ' 位会员' +
        (plan.spend > 0 ? '，群里的人回来花约 ' + membMoney(plan.spend) : '') + '。') : '';
      if (!pre.ok && pre.reason) extra += pre.reason + '。';
      return '<div style="display:flex;align-items:center;gap:12px;padding:8px 0;border-bottom:1px dashed var(--line,#2a3444)">' +
        '<div style="flex:1;font-size:12px;line-height:1.7"><b style="font-size:13px">' + MEMB_PARAMS.communityKinds[kind].name + '</b><br><span style="color:var(--mut)">' + desc + extra + '</span></div>' +
        '<div><button class="actBtn" style="' + btnStyle + '" data-memb-group-act="' + kind + '">在' + curGroup.city + '办</button></div></div>';
    }
    groupCard = '<div class="revCard" style="margin:0 0 12px"><div class="rh"><span>各店的会员群</span></div>' +
      '<div style="display:flex;align-items:center;gap:12px;padding:4px 0 8px">' +
      '<label style="font-size:12px">选一座城市的店群</label>' +
      '<select data-memb-group-city style="min-height:44px;padding:8px 10px;font-size:13px">' + cityOpts + '</select></div>' +
      '<div style="font-size:12px;line-height:1.7;color:var(--mut)">' + curGroup.city + '有 ' + curGroup.stores.length + ' 家店（' +
      curGroup.stores.map(function (s) { return s.name || ('门店' + s.id); }).join('、') + '），群里约 ' + curGroup.members.toLocaleString() + ' 位会员。' + warmTxt + '</div>' +
      groupRow('preview', '新菜先在群里露个脸，尝鲜的人会先来。') +
      groupRow('groupPrice', '群里的人到店有专享价，家里人最吃这一套。') +
      groupRow('chain', '群里接龙订餐，午市晚市一起备餐。') +
      '</div>';
  }
  el.innerHTML =
    '<h4>会员运营</h4>' +
    '<div style="font-size:12px;color:var(--mut);margin:2px 0 10px">共 ' + st.total.toLocaleString() + ' 位会员。会员花的钱约占全店生意的 45%，老会员回来的次数是非会员的两三倍。</div>' +
    opsCard + recallCard + groupCard +
    '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>会员等级</span></div>' +
    '<table style="width:100%;font-size:12px;border-collapse:collapse">' + tierRows + '</table>' +
    '<div style="font-size:12px;color:var(--mut);margin-top:6px">升级看的是真金白银的花销：银卡要花满 ¥2,000，金卡 ¥8,000，黑金 ¥20,000。充卡送的钱不算数。</div></div>' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>会员储值</span>' + (coverWarn ? '<span class="pill warn">现金盖不住储值</span>' : '<span class="pill">还稳当</span>') + '</div>' +
    '<div style="font-size:12px;line-height:1.9">' +
    '会员卡里还没花的钱：<b>' + membMoney(bal) + '</b>' + (st.stored.historyEstimated && st.stored.seedEstimated > 0 ? '（其中 ' + membMoney(st.stored.seedEstimated) + ' 是早先攒下的，账记得早，只能算个估数）' : '') + '<br>' +
    '这笔钱里有一部分要留作备付，专门留着给会员退卡和花卡用：<b>' + membMoney(frozen) + '</b><br>' +
    '公司手头的现金：<b>' + membMoney(cash) + '</b> · 现金盖储值的倍数：' + coverTxt + '<br>' +
    '单张记名卡最多存 ¥5,000。会员退卡时，本金全退，送的部分作废，5 天内到账。' +
    (cover < MEMB_PARAMS.storedCoverMin ? '<br><span style="color:#E8A33D">现金盖不住八成储值，新充值先停了，等会员慢慢花掉或现金回上来再说。</span>' : '') +
    '</div></div>' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>积分账</span></div>' +
    '<div style="font-size:12px;line-height:1.9">' +
    '一共发出：' + pts.issued.toLocaleString() + ' 分<br>' +
    '会员已经用掉：' + pts.redeemed.toLocaleString() + ' 分<br>' +
    '放满两年没用、已经作废：' + pts.expired.toLocaleString() + ' 分<br>' +
    '还欠着会员的：<b>' + membMoney(pts.liabilityYuan) + '</b>（100 分抵 ¥1，一单最多抵两成）' +
    '</div></div>' +
    '<div class="revCard" style="margin:0"><div class="rh"><span>会员让利</span></div>' +
    '<div style="font-size:12px;line-height:1.9">' +
    '这个月给会员便宜掉的钱：<b>' + membMoney(st.concession.monthYuan) + '</b><br>' +
    '开业到现在累计：' + membMoney(st.concession.totalYuan) + '<br>' +
    '<span style="color:var(--mut)">折扣不是白送的，这笔钱每天都记在账上，月底能在报表里对上。</span>' +
    '</div></div>' +
    '</div>' +
    '<div style="margin-top:12px"><div style="font-size:13px;font-weight:700;margin-bottom:4px">最近的会员大事</div>' +
    (recentLog || '<div style="font-size:12px;color:var(--mut)">最近没什么动静，会员照常来、照常花。</div>') + '</div>';
  /* 运营台按钮：先预检（办不了直接说清原因），再确认金额与后果，
   * 办成或办不成都有回话，办完重画本页看新账。 */
  if (typeof el.querySelectorAll === 'function') {
    el.querySelectorAll('[data-memb-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.dataset.membAct;
        function say(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
        var pre = membOpPreview(kind);
        if (!pre.ok) { say(pre.reason); return; }
        var sure = true;
        try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = window.confirm(membOpConfirmText(kind)); } catch (e) { sure = true; }
        if (!sure) return;
        var r = membOpRun(kind);
        say(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    /* v2.23 召回与店群按钮：同范式——预检说清原因、确认写清金额人数
     * 天数、取消零副作用、办完重画本页。 */
    function say2(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
    function confirmed(text) {
      try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(text); } catch (e) {}
      return true;
    }
    el.querySelectorAll('[data-memb-recall]').forEach(function (b) {
      b.addEventListener('click', function () {
        var scope = b.dataset.membRecall;
        var pre = membRecallPreview(scope);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membRecallConfirmText(scope))) return;
        var r = membRecallStart(scope);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-group-city]').forEach(function (sel) {
      sel.addEventListener('change', function () {
        membGroupCity = sel.value;
        memberCenterHome(el, B, d);
      });
    });
    el.querySelectorAll('[data-memb-group-act]').forEach(function (b) {
      b.addEventListener('click', function () {
        var kind = b.dataset.membGroupAct;
        var city = membGroupCity;
        var pre = membCommunityPreview(city, kind);
        if (!pre.ok) { say2(pre.reason); return; }
        if (!confirmed(membCommunityConfirmText(city, kind))) return;
        var r = membCommunityAction(city, kind);
        say2(r.ok ? ('✔ ' + r.note) : (r.reason || '没能办成'));
        memberCenterHome(el, B, d);
      });
    });
  }
}

MEMBER_READY = true; // 本文件全部执行完，常量与函数都已就位
