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
    manjian: { kind: 'manjian', label: '满30减6', days: 7, boost: 1.18, costPerStoreDay: 300 },
    freedeliv: { kind: 'freedeliv', label: '免配送费', days: 5, boost: 1.12, costPerStoreDay: 200 },
  },
  bidDays: 3, bidBoostPerYuan: 1 / 48000, bidBoostMax: 0.25, bidMin: 1000, bidMax: 30000,
  dualPriceSteps: [0, 5, 10], dualPriceExposure: { 0: 1, 5: 0.94, 10: 0.88 },
  terminatePerStoreMonth: 400,
  renegFee: 3000, renegStepPp: 0.4, renegCooldownDays: 30, renegVol30Min: 200,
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
function platClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function platMoney(n) { try { if (typeof fmt === 'function') return fmt(n); } catch (e) {} return '¥' + Math.round(n || 0).toLocaleString(); }
function platFmtDate(day) { try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {} return '第 ' + day + ' 天'; }
function platStoreList() { try { return (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { return []; } }
function platStoreById(id) { try { if (GAME.sel && GAME.sel.storeById) return GAME.sel.storeById(id); } catch (e) {} var l = platStoreList(); for (var i = 0; i < l.length; i++) if (l[i].id === id) return l[i]; return null; }
function platEvent(st, kind, text) { st.events.push({ day: platDay(), kind: kind, text: text }); if (st.events.length > PLAT_PARAMS.eventsCap) st.events.splice(0, st.events.length - PLAT_PARAMS.eventsCap); }

/* ================= 状态：GAME.state.platforms 懒种子（§2.1 / §2.2） ================= */
function platformState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.platforms : null; } catch (e) { st = null; }
  if (!st) {
    st = {
      channels: PLAT_IDS.map(function (id) {
        var p = PLAT_PROFILES[id];
        return { id: id, name: p.name, state: '未入驻', segMix: p.segMix, settleDays: p.settleDays, note: p.note, contractId: null };
      }),
      contracts: [], storefronts: [], campaigns: [], bids: [], orders: [], settlements: [], events: [],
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
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = -1;
  /* v2.19 新增字段旧档容忍：渠道双价档位、线上店双价标记缺失时补 0 / false。 */
  st.channels.forEach(function (ch) { if (typeof ch.dualPricePct !== 'number') ch.dualPricePct = 0; });
  st.storefronts.forEach(function (f) {
    if (typeof f.dualPricePct !== 'number') f.dualPricePct = 0;
    f.dualPrice = f.dualPricePct > 0;
    if (!Array.isArray(f._hist)) f._hist = [];
  });
  return st;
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
function platCampaignCost(platformId, kind) {
  var def = PLAT_PARAMS.campaigns[kind];
  if (!def) return 0;
  return Math.max(1, platOnlineCount(platformId)) * def.costPerStoreDay * def.days;
}
function platCampaignFactor(platformId, day) {
  var c = platActiveCampaign(platformId, day);
  return c ? c.boost : 1;
}
function platSetCampaign(platformId, kind) {
  var def = PLAT_PARAMS.campaigns[kind];
  if (!PLAT_PROFILES[platformId] || !def) return platFail('这期活动发不了，换一期试试。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再发活动。');
  if (platActiveCampaign(platformId)) return platFail(PLAT_PROFILES[platformId].name + '已经有一期活动在跑，等它结束再发下一期。');
  var st = platformState(), day = platDay();
  var cost = platCampaignCost(platformId, kind);
  st.seq++;
  var id = 'PCAM' + st.seq;
  if (!platSpend(cost, PLAT_PROFILES[platformId].name + '活动预算：' + def.label + ' ' + def.days + ' 天', 'platformCampaign', id)) {
    return platFail('现金不足，发这期活动要 ' + platMoney(cost) + '，先等门店回款。');
  }
  var c = {
    id: id, platformId: platformId, kind: kind, label: def.label,
    startDay: day, endDay: day + def.days - 1, days: def.days,
    cost: cost, boost: def.boost, status: '进行中', endedDay: null,
  };
  st.campaigns.push(c);
  platRecomputeAll(st, day);
  platEvent(st, '发活动', PLAT_PROFILES[platformId].name + '「' + def.label + '」已上线，' + def.days + ' 天，预算 ' + platMoney(cost));
  platBumpEmit('campaign', { campaign: c });
  return { ok: true, campaign: c, cost: cost };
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
function platActiveBid(platformId, day) {
  var st = platformState();
  if (typeof day !== 'number') day = platDay();
  for (var i = 0; i < st.bids.length; i++) {
    var b = st.bids[i];
    if (b.platformId === platformId && b.status === '进行中' && day >= b.startDay && day <= b.endDay) return b;
  }
  return null;
}
function platBidFactor(platformId, day) {
  var b = platActiveBid(platformId, day);
  if (!b) return 1;
  var age = Math.max(0, day - b.startDay);
  return 1 + b.boostExtra * Math.max(0, 1 - age / PLAT_PARAMS.bidDays);
}
function platPlaceBid(platformId, amount) {
  if (!PLAT_PROFILES[platformId]) return platFail('这个平台竞不了价。');
  if (!platActiveContract(platformId)) return platFail('还没入驻' + PLAT_PROFILES[platformId].name + '，先谈入驻再竞价。');
  amount = Math.round(+amount || 0);
  if (amount < PLAT_PARAMS.bidMin || amount > PLAT_PARAMS.bidMax) {
    return platFail('出价要在 ' + platMoney(PLAT_PARAMS.bidMin) + ' 到 ' + platMoney(PLAT_PARAMS.bidMax) + ' 之间。');
  }
  if (platActiveBid(platformId)) return platFail(PLAT_PROFILES[platformId].name + '的排名还在生效，等这轮结束再出价。');
  var st = platformState(), day = platDay();
  st.seq++;
  var id = 'PBID' + st.seq;
  if (!platSpend(amount, PLAT_PROFILES[platformId].name + '竞价排名 ' + PLAT_PARAMS.bidDays + ' 天', 'platformBid', id)) {
    return platFail('现金不足，这轮竞价要 ' + platMoney(amount) + '，先等门店回款。');
  }
  var b = {
    id: id, platformId: platformId, amount: amount,
    startDay: day, endDay: day + PLAT_PARAMS.bidDays - 1,
    boostExtra: Math.min(PLAT_PARAMS.bidBoostMax, amount * PLAT_PARAMS.bidBoostPerYuan),
    status: '进行中', endedDay: null,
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
  if (ch) { ch.state = '未入驻'; ch.contractId = null; ch.dualPricePct = 0; }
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
      platEvent(st, '竞价结束', (PLAT_PROFILES[b.platformId] ? PLAT_PROFILES[b.platformId].name : b.platformId) + '这轮竞价排名到期');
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
function platExposureOf(f, day) {
  var band = 0.5;
  for (var i = 0; i < PLAT_PARAMS.exposureBands.length; i++) { if (f.score >= PLAT_PARAMS.exposureBands[i][0]) { band = PLAT_PARAMS.exposureBands[i][1]; break; } }
  /* v2.19：活动与竞价把曝光抬高、双价档位把曝光压低，都真实进分流份额。 */
  var v = band * platCampaignFactor(f.platformId, day) * platBidFactor(f.platformId, day) * platDualPriceFactor(f.platformId);
  var c = platActiveContract(f.platformId);
  if (c && day <= (c.supportUntil || 0)) v *= PLAT_PARAMS.newStoreSupportFactor;
  return Math.round(v * 1000) / 1000;
}
function platRecomputeAll(st, day) {
  st.storefronts.forEach(function (f) {
    if (f.status === '已下线') { f.exposure = 0; return; }
    f.score = platComputeScore(f, day);
    f.fulfill = f.score;
    f.exposure = platExposureOf(f, day);
  });
}
/* 注入口分项①：我方平台曝光。未签约 / 无营业中线上店恒 1（关域回归口）。
 * 有签约时取各线上店曝光的（等权）均值并钳制 [0.85, 1.20]（§9 / §13）。 */
function platExposureFactor(storeId) {
  var st = platformState();
  var fs = st.storefronts.filter(function (f) { return f.status === '营业中' && (storeId == null || f.storeId === storeId); });
  if (!fs.length) return 1;
  var v = fs.reduce(function (n, f) { return n + (f.exposure || 1); }, 0) / fs.length;
  return platClamp(v, PLAT_PARAMS.exposureClamp[0], PLAT_PARAMS.exposureClamp[1]);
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
  var out = { own: total, byPlatform: {} };
  PLAT_IDS.forEach(function (id) { out.byPlatform[id] = 0; });
  if (!total) return out;
  var st = platformState();
  var fs = st.storefronts.filter(function (f) { return f.storeId === storeId && f.status === '营业中'; });
  if (!fs.length) return out;
  var weights = [{ key: 'own', w: 1 }];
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
  parts.forEach(function (p) { if (p.key === 'own') out.own = p.n; else out.byPlatform[p.key] = p.n; });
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
function platTakeRate(platformId) {
  var st = platformState(), day = platDay(), recv = 0, fees = 0;
  st.orders.forEach(function (o) {
    if (o.platformId !== platformId || (day - o.day) >= 30 || o.day > day) return;
    recv += o.merchantReceivable || 0; fees += (o.techFee || 0) + (o.fulfillFee || 0);
  });
  return recv > 0 ? Math.round(fees / recv * 10000) / 10000 : 0;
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
  var baseAmount = (typeof opts.amount === 'number') ? Math.max(1, Math.round(opts.amount)) : PLAT_PARAMS.baseTicket + ((st.seq * 7) % 17) - 8;
  /* 双价：opts.amount 与单均都是堂食价，外卖价按档位抬高后才是顾客实付与应收
   * 基数；食材成本仍按堂食价算（菜还是那道菜），差额就是双价多赚的毛利。 */
  var dualPct = platDualPricePct(platformId);
  var amount = Math.round(baseAmount * (1 + dualPct / 100));
  var distKm = (typeof opts.distKm === 'number') ? opts.distKm : Math.round((1 + ((st.seq * 13) % 30) / 10) * 10) / 10;
  var mode = opts.fulfillMode || f.fulfillMode || 'platform';
  var customerPaid = amount; // 活动预算已预付补贴包，逐单不再二次扣满减额（§8.1）
  var platSubsidy = 0;
  var merchantReceivable = customerPaid + platSubsidy;
  var techFee = Math.round(merchantReceivable * (c.techFee || 0));
  var fulfillFee = (mode === 'platform') ? platFulfillFee(distKm) : 0;
  var netReceivable = merchantReceivable - techFee - fulfillFee;
  var o = {
    id: 'PO' + st.seq, day: day, storeId: storeId, platformId: platformId, contractId: c.id,
    fulfillMode: mode, amount: amount, baseAmount: baseAmount, dualPricePct: dualPct, distKm: distKm, customerPaid: customerPaid,
    merchantReceivable: merchantReceivable, platSubsidy: platSubsidy,
    techFee: techFee, fulfillFee: fulfillFee, netReceivable: netReceivable,
    status: '待结', settleId: null, deliveryOrderId: null, rating: null,
  };
  /* 履约统计样本（履约分数据源之一）：确定性序列，不掷骰。 */
  var cookMin = (typeof opts.cookMin === 'number') ? opts.cookMin : null;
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
  f._hist.push({ day: day, cookMin: cookMin, onTime: opts.onTime !== false, bad: !!opts.bad, cancelled: false });
  if (f._hist.length > 400) f._hist.splice(0, f._hist.length - 400);
  /* 结算批次：当日签收单汇成一批（生成在下单确认时建批，日界复核，见 dayTick）。 */
  var batch = platBatchFor(st, platformId, day, day + (c.settleDays || PLAT_PARAMS.settleDays[platformId]));
  batch.amount += netReceivable;
  batch.orderIds.push(o.id);
  o.settleId = batch.id;
  st.orders.push(o);
  if (st.orders.length > PLAT_PARAMS.ordersCap) st.orders.splice(0, st.orders.length - PLAT_PARAMS.ordersCap);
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
  if (split.own > 0) {
    try { if (typeof delivFromFlow === 'function') made += delivFromFlow(store, split.own); else made += split.own; } catch (e) { made += split.own; }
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
        var ch = platChannel(c.platformId); if (ch && ch.contractId === c.id) { ch.state = '未入驻'; ch.contractId = null; ch.dualPricePct = 0; }
        st.storefronts.forEach(function (f) { if (f.platformId === c.platformId) { f.status = '已下线'; f.dualPricePct = 0; f.dualPrice = false; } });
        st.campaigns.forEach(function (x) { if (x.platformId === c.platformId && x.status === '进行中') { x.status = '已结束'; x.endedDay = d; } });
        st.bids.forEach(function (x) { if (x.platformId === c.platformId && x.status === '进行中') { x.status = '已结束'; x.endedDay = d; } });
        platEvent(st, '合同到期', (PLAT_PROFILES[c.platformId] ? PLAT_PROFILES[c.platformId].name : c.platformId) + ' 合同到期，线上店已下线，未结款项仍按原账期结清');
      }
    });
    platExpireCampaignsBids(st, d);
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
    if (GAME.sel && !GAME.sel.platExposureFactor) {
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
      GAME.sel.platTerminatePenalty = platTerminatePenalty;
      GAME.sel.platDualPricePct = platDualPricePct;
    }
    if (GAME.mut && !GAME.mut.platforms) {
      GAME.mut.platforms = {
        signContract: function (pid, opts) { return platSignContract(pid, opts); },
        renegotiate: function (pid) { return platRenegotiate(pid); },
        terminate: function (pid) { return platTerminate(pid); },
        setCampaign: function (pid, kind) { return platSetCampaign(pid, kind); },
        endCampaign: function (pid) { return platEndCampaign(pid); },
        placeBid: function (pid, amount) { return platPlaceBid(pid, amount); },
        setFulfillMode: function (sid, pid, mode) { return platSetFulfillMode(sid, pid, mode); },
        setDualPrice: function (pid, pct) { return platSetDualPrice(pid, pct); },
        settleDue: function (day) { return platSettleDue(day); },
        generateOrders: function (sid, pid, n, opts) { return platGenerateOrders(sid, pid, n, opts); },
        fromFlow: function (store, d) { return platFromFlow(store, d); },
      };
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
      var bid = platActiveBid(ch.id, day);
      var dual = platDualPricePct(ch.id);
      var penalty = platTerminatePenalty(ch.id);
      rows = '<div class="kvR"><span>合同</span><b>' + c.tier + ' 档 · 技术服务费 ' + c.commission + '%</b></div>' +
        '<div class="kvR"><span>到期</span><b>' + platFmtDate(c.expireDay) + '（还有 ' + Math.max(0, c.expireDay - day) + ' 天）</b></div>' +
        '<div class="kvR"><span>结算账期</span><b>' + (ch.id === 'meituan' ? '每周结一次，T+7 到账' : 'T+3 到账') + '</b></div>' +
        '<div class="kvR"><span>近 30 天实际抽佣</span><b>' + (rate ? (rate * 100).toFixed(1) + '%' : '暂无平台单') + '</b></div>' +
        (camp
          ? '<div class="kvR"><span>活动</span><b>「' + camp.label + '」跑到 ' + platFmtDate(camp.endDay) + '（还有 ' + (camp.endDay - day + 1) + ' 天）</b></div>' +
            '<button class="actBtn" data-platendcamp="' + ch.id + '">提前结束活动 · 已投预算不退</button>'
          : '<button class="actBtn" data-platcamp="' + ch.id + ':manjian">发「满30减6」活动 · 7 天 · 预算 ' + platMoney(platCampaignCost(ch.id, 'manjian')) + '</button>' +
            '<button class="actBtn" data-platcamp="' + ch.id + ':freedeliv">发「免配送费」活动 · 5 天 · 预算 ' + platMoney(platCampaignCost(ch.id, 'freedeliv')) + '</button>') +
        (bid
          ? '<div class="kvR"><span>竞价排名</span><b>出价 ' + platMoney(bid.amount) + '，靠前到 ' + platFmtDate(bid.endDay) + '，逐日变弱</b></div>'
          : '<button class="actBtn" data-platbid="' + ch.id + ':6000">竞价排名 3 天 · 出价 ¥6,000</button>' +
            '<button class="actBtn" data-platbid="' + ch.id + ':12000">竞价排名 3 天 · 出价 ¥12,000 · 位置更靠前</button>') +
        '<div class="kvR"><span>外卖价</span><b>' + (dual ? '比堂食高 ' + dual + '%，每单多赚、单量会少一些' : '与堂食同价') + '</b></div>' +
        PLAT_PARAMS.dualPriceSteps.filter(function (p) { return p !== dual; }).map(function (p) {
          return '<button class="actBtn" data-platdual="' + ch.id + ':' + p + '">' + (p ? '外卖价改高 ' + p + '% · 单量少一些' : '外卖价改回与堂食同价') + '</button>';
        }).join('') +
        (typeof c.renegNextDay === 'number' && day < c.renegNextDay
          ? '<div class="kvR"><span>谈抽成</span><b>' + platFmtDate(c.renegNextDay) + '以后再谈</b></div>'
          : '<button class="actBtn" data-platreneg="' + ch.id + '">谈抽成下调 · 商务费用 ' + platMoney(PLAT_PARAMS.renegFee) + ' · 谈成降 0.4 个百分点</button>') +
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
      var r = platSetCampaign(parts[0], parts[1]);
      platAct(r, r && r.ok ? '✔ 「' + r.campaign.label + '」已上线，' + r.campaign.days + ' 天，预算 ' + platMoney(r.cost) + ' 已付。' : null);
    });
  });
  el.querySelectorAll('[data-platendcamp]').forEach(function (b) {
    b.addEventListener('click', function () { platAct(platEndCampaign(b.dataset.platendcamp), '活动已提前结束。'); });
  });
  el.querySelectorAll('[data-platbid]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platbid.split(':');
      var r = platPlaceBid(parts[0], +parts[1]);
      platAct(r, r && r.ok ? '✔ 已出价 ' + platMoney(r.cost) + '，排名靠前 3 天，逐日变弱。' : null);
    });
  });
  el.querySelectorAll('[data-platdual]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = b.dataset.platdual.split(':');
      var r = platSetDualPrice(parts[0], +parts[1]);
      platAct(r, r && r.ok ? (r.pct ? '✔ 外卖价已改高 ' + r.pct + '%，每单多赚、单量会少一些。' : '✔ 外卖价已改回与堂食同价。') : null);
    });
  });
  el.querySelectorAll('[data-platreneg]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = platRenegotiate(b.dataset.platreneg);
      platAct(r, r && r.ok ? (r.success ? '✔ 谈成了，技术服务费降到 ' + r.commission + '%。' : '没谈下来，费率还是 ' + r.commission + '%，商务费用已花。') : null);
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
  return fs.map(function (f) {
    var today = st.orders.filter(function (o) { return o.storeId === storeId && o.platformId === f.platformId && o.day === day; });
    var net = today.reduce(function (n, o) { return n + (o.netReceivable || 0); }, 0);
    return '<div class="kvR"><span>' + (PLAT_PROFILES[f.platformId] ? PLAT_PROFILES[f.platformId].name : f.platformId) + ' · ' + f.status + '</span>' +
      '<b>履约分 ' + Math.round(f.score) + ' · 今日 ' + today.length + ' 单 · 净应收 ' + platMoney(net) + ' · ' + (f.fulfillMode === 'self' ? '自家骑手送' : '平台骑手送') + '</b></div>';
  }).join('');
}
function platStorefrontData(storeId) {
  var st = platformState();
  return st.storefronts.filter(function (f) { return f.storeId === storeId; }).map(function (f) {
    return { platformId: f.platformId, score: f.score, exposure: f.exposure, fulfillMode: f.fulfillMode, status: f.status };
  });
}

PLATFORM_READY = true;
