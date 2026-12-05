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
 * 二期（社群 / 节日日历 / 召回 / 专享位）三期（渗透实测 / 估值披露）本轮
 * 不做：community / sleep / churnWatch / calendar 只建空结构预留字段，
 * 对应 mut 只登记排期或返回二期未开放，不产生任何效果。
 * 红线：现金只走 GAME.mut.money；口碑只走 GAME.mut.customers.addImpulse
 * （一期不调用）；不新造需求系数——会员对客流的影响只经宽容垫数据源
 * sel.memberShare 与既有营销活动两条既有路；不存 12 万会员个体，一律
 * 客层 × 等级聚合批次记账。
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
  sleepDays: 90, lostDays: 180,     // MEMB_SLEEP_DAYS / MEMB_LOST_DAYS（二期用，先落参数）
  recallRate: [0.05, 0.12],         // MEMB_RECALL_RATE（二期）
  recallCoupon: { silver: 15, gold: 25, black: 40 }, // MEMB_RECALL_COUPON（二期）
  churnDrop: 0.40,                  // MEMB_CHURN_DROP（二期）
  groupJoinRate: 0.35,              // MEMB_GROUP_JOIN_RATE（二期）
  groupDead: 30,                    // MEMB_GROUP_DEAD（二期）
  exclusiveSlots: 2,                // MEMB_EXCLUSIVE_SLOTS（二期）
  birthdayCoupon: { normal: 10, silver: 20, gold: 30, black: 50 }, // MEMB_BIRTHDAY_COUPON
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
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st.graceUntil !== 'number') st.graceUntil = 0;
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
 * 单卡限额：本次充值视为一张记名卡入账，卡面 = 本金 + 赠额 > ¥5,000 拦。 */
function membStoredCharge(yuan, giftYuan, opts) {
  opts = opts || {};
  yuan = membR2(yuan); giftYuan = membR2(giftYuan || 0);
  if (!(yuan > 0) || giftYuan < 0) return { ok: false, reason: '充值金额不对' };
  var st = memberState();
  if (yuan + giftYuan > MEMB_PARAMS.cardLimit) {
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
  st.stored.cards += 1;
  st.stored.maxCard = Math.max(st.stored.maxCard, yuan + giftYuan);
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

/* ================= 二期预留 mut（只登记，不产生效果） ================= */
function membCommunityAction(storeId, kind) { return { ok: false, phase: 2, reason: '店群运营二期开放' }; }
function membRecallStart(batchId, couponYuan) { return { ok: false, phase: 2, reason: '沉睡召回二期开放' }; }
function membRecallSettle(batchId) { return { ok: false, phase: 2, reason: '沉睡召回二期开放' }; }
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
        setRev12m: function (yuan) { return membSetRev12m(yuan); },
        communityAction: function (storeId, kind) { return membCommunityAction(storeId, kind); },
        recallStart: function (batchId, couponYuan) { return membRecallStart(batchId, couponYuan); },
        recallSettle: function (batchId) { return membRecallSettle(batchId); },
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
  el.innerHTML =
    '<h4>会员运营</h4>' +
    '<div style="font-size:12px;color:var(--mut);margin:2px 0 10px">共 ' + st.total.toLocaleString() + ' 位会员。会员花的钱约占全店生意的 45%，老会员回来的次数是非会员的两三倍。</div>' +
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
}

MEMBER_READY = true; // 本文件全部执行完，常量与函数都已就位
