/* ================= 商业地产与物业博弈 · v2.40（sandbox/storeops/property.js） =================
 * 老板跟房东、综合体和地皮打交道的真账：
 *   · 续租谈判：房东先开口要涨多少，你一轮轮还价（最多三轮），谈得拢签新约，
 *     谈崩了要么接受房东的价，要么搬走——搬家费、新押金、关门几天、熟客流失都算钱；
 *   · 租赁合同：租期、押金、每年递增、装修免租期，签的时候一次谈清；
 *   · 买下门店物业：不用再交租，但一大笔钱压在房子里，每月还有物业费和房产税；
 *     房子能抵押贷款，也能卖掉再租回来；
 *   · 进驻商业综合体：综合体带客流，租金是保底加营业额分成，入场费、押金另算，
 *     分成点数、免租期、铺位位置都能谈；
 *   · 自己拿地盖商业地产：拿地、建设（分三笔付工程款，钱不够就停工等钱）、
 *     招商收租、空置风险、资产增值，盖好了也能抵押或整栋卖掉。
 * v3.15 租约到期续租博弈：每家街铺租约台账（起止年月、月租、递增），
 * 到期前半年进续租窗口，房东开价随商圈热度/经营好坏/城市租金走势
 * 演算；接受续签 3/5 年、谈判压价（筹码看年限/准时交租/备选铺位，
 * 谈崩房东更强硬）、到期搬迁、关店止损四条路；逾期自动上浮续一个月
 * 并催告。租金只进门店成本一处、搬迁客流只进来客一处，开局零变化。
 * v2.41 遗留收尾：
 *   · 综合体合同到期前提醒续约，跟招商部谈保底涨幅、分成点数、免租期
 *     与铺位位置（三轮，谈崩可接受对方价、搬走或撤店，押金/违约金真账）；
 *     续约签了先记着，到期那天起按新条件交租，不提前涨。
 *   · 自家门店可入驻自建地产免租金：门店省下租金、地产少收外部租金，
 *     两边只记一遍（内部结算明示，不双计）；外部租户照常收租。
 *
 * 账怎么走：门店每天的租金照旧按 ¥120/㎡/月在日结里扣（那是开局口径，不动），
 * 本文件在日界把「实际该交的租金」与那笔的差额补进账——谈下来的优惠、免租期、
 * 自有物业省下的租金记一笔进账，涨上去的租金、综合体分成多出的部分记一笔出账，
 * 两笔相加就是这家店真实交的租金。没谈过、没买过、没进过综合体的店差额恒为零，
 * 开局数字与旧版逐分一致。
 *
 * 状态挂两处，都随存档走：每家店的租约/物业在门店对象上（store.property，
 * 随门店表进档）；综合体谈判、地产项目、抵押贷款台账在
 * GAME.state.stores.property（与城市进退 cityEntry 同一挂法，存档整体克隆
 * stores 时自动进 twin_save_v1，旧档没有这个键时懒补齐，不丢档）。
 * 日推进订阅 GAME 'time'，propDayTick 按水位逐日补结：同一天重复调用、
 * 跳天、读档后补跑都不会重复扣钱；状态第一次出现时水位对齐当天，不回头补旧账。
 * 界面文案只写店里世界的事（房东要涨多少、搬走要花多少），不写实现口径。
 * 就绪旗 PROPERTY_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 PROPERTY_PARAMS 参数区，定案数值集中于此。
 */
var PROPERTY_READY = false;

/* ================= 参数区（v2.40 定案，函数内不散写） ================= */
var PROPERTY_PARAMS = {
  baseRentPerSqm: 120,        // 开局租金口径 ¥/㎡/月（日结照此扣，本文件只补差额）
  depositMonths: 2,           // 街铺押金 = 2 个月租金（与整城撤出违约金口径一致）
  mallDepositMonths: 3,       // 综合体押金 = 3 个月保底租金
  termYearsOptions: [1, 3, 5],
  escPctOptions: [0, 0.03, 0.05, 0.08],   // 每年递增可选档
  /* 续租谈判：房东开口涨幅按店面人气定（评分越高、房东越敢要价），
   * 底线约为开口的四成半；店里生意差时房东怕空置，底线可以降到不涨反降。
   * 三轮还价谈不拢就算谈崩：接受房东的价，或搬走，或等 30 天再谈。 */
  talkMaxRounds: 3,
  talkExpireDays: 14,         // 一轮谈判拖过 14 天房东就不认账了，要重谈
  talkCooldownDays: 30,       // 谈崩后隔 30 天才能再找房东谈
  signCooldownDays: 180,      // 刚签完新约 180 天内不再重谈（房东不陪你天天改合同）
  askBasePct: 0.06, askRatingK: 0.04, askMinPct: 0.02, askMaxPct: 0.15,
  floorRatio: 0.45, floorMinPct: -0.05,
  struggleHealth: 65, struggleCutPct: 0.04,   // 健康低于 65：生意差，底线再降 4 个点
  offerPctOptions: [-0.03, 0, 0.03, 0.05, 0.08],
  /* 免租期：租期越长、递增给得越高，房东越愿意免。5 年免 2 个月、3 年免 1 个月，
   * 递增 5% 以上再多免 1 个月，封顶 3 个月。免租按天抵租金。 */
  freeMonthsByTerm: { 1: 0, 3: 1, 5: 2 },
  freeEscBonusPct: 0.05, freeMonthsCap: 3,
  holdoverMul: 1.2,           // 租约到期没续上还占着铺子：租金按 1.2 倍交
  expiryWarnDays: 90,         // 到期前 90 天开始提醒续租
  /* 搬迁：搬运与新店简单装修一口价，关门 7 天，旧押金退回、新押金另交；
   * 搬完评分降 0.1、健康降 5，头 30 天熟客找不着门，来客约少 8%。 */
  moveFee: 45000, moveClosedDays: 7,
  moveRatingHit: 0.1, moveHealthHit: 5,
  moveDipDays: 30, moveDipFactor: 0.92,
  newAreaRentSpread: 0.05,    // 新商圈租金在 ¥120 上下浮动 ±5%（按商圈定，不随机）
  /* 买物业：售价 = 年租金 × 8（房东按八年租金开价），过户税费中介 2%；
   * 买下后每月物业费+房产税 ¥10/㎡，不再交租。房价每月约涨 0.3%（各城略有出入），
   * 卖掉扣 2% 费用，卖完按 ¥120/㎡ 租回来、押金照交。 */
  buyYearsRent: 8, buyFeePct: 0.02,
  ownedMonthlyPerSqm: 10,
  valueGrowthMonthly: 0.003,
  sellFeePct: 0.02,
  /* 抵押贷款：最多贷房价七成（买房时）/ 估值五成（已持有再抵押），
   * 年利率 4.2%（再抵押 4.5%），15 年按月等额还款。还不上先欠着，
   * 利息滚进本金；连欠 3 期银行上调利率 2 个点并来函催收。 */
  mortgageLtvBuy: 0.7, mortgageLtvRefi: 0.5,
  mortgageRateBuy: 0.042, mortgageRateRefi: 0.045,
  mortgageTermMonths: 180, mortgageMissPenaltyPct: 0.02, mortgageMissLimit: 3,
  /* 综合体：保底租金低于街铺，另按营业额分成；客流明显好于街边。
   * 入场费一口价，关门搬入 5 天。分成、免租、铺位三处可谈（见谈判规则）。 */
  mallMoveClosedDays: 5,
  malls: [
    { key: 'xinghui', name: '星汇广场', basePerSqm: 85, sharePct: 0.10, traffic: 1.22, entryFee: 90000 },
    { key: 'yunduan', name: '云端中心', basePerSqm: 95, sharePct: 0.12, traffic: 1.30, entryFee: 140000 },
    { key: 'binjiang', name: '滨江天地', basePerSqm: 75, sharePct: 0.08, traffic: 1.15, entryFee: 60000 },
  ],
  mallTermYears: 3, mallEscPct: 0.03,
  mallShareCutStrong: 0.02, mallShareCutOk: 0.01,   // 评分 ≥4.5 分成降 2 个点，≥4.2 降 1 个点
  mallFreeHealth: 85,                                // 店面健康 ≥85，综合体免 1 个月保底租金
  mallPositionTrafficAdd: 0.05, mallPositionFeeAdd: 30000,  // 换到主入口：来客再多一截，入场费加 3 万
  /* 自建商业地产：拿地价 ¥2,500/㎡、建设 ¥4,500/㎡（按可出租面积算），
   * 工程款分三笔（开工四成、过半四成、完工两成），钱不够停工等钱。
   * 建成后招商：出租率从 35% 起每月爬 4 个点，爬到商圈上限（72%–92%）；
   * 每月有空置起伏。租金 ¥85/㎡/月，运营成本占租金四分之一。
   * 估值按年净租金收入 ÷ 7.5% 算。花 6 万做招商推广，出租率立刻涨 8 个点（90 天一次）。 */
  devLandPerSqm: 2500, devBuildPerSqm: 4500,
  devRentPerSqm: 85, devOpexRatio: 0.25, devCapRate: 0.075,
  devOccStart: 0.35, devOccStepMonthly: 0.04, devOccCapMin: 0.72, devOccCapMax: 0.92,
  devInstallments: [0.4, 0.4, 0.2],
  devScales: {
    S: { name: '社区商业小楼', area: 600, buildDays: 180 },
    M: { name: '商圈商业体', area: 1200, buildDays: 270 },
    L: { name: '城市商业中心', area: 2500, buildDays: 360 },
  },
  devPromoCost: 60000, devPromoOccAdd: 0.08, devPromoCooldownDays: 90,
  devSellFeePct: 0.02, devUnfinishedSellRatio: 0.8,  // 没盖完就卖：地价全回、已投工程款只回八成
  /* v2.41 综合体续约：到期前半年内可谈，三轮。招商部开口保底涨幅按店面
   * 人气定，分成另加 1–2 个点；底线约为开口四成半、分成加一半。
   * 健康 ≥85 或续 5 年可免 1 个月保底（两样都有免 2 个月）。
   * 主入口铺位：保住要评分 ≥4.2；新换到主入口交 3 万位置费；
   * 主动让到侧边铺位，招商部在保底/分成上各让一截。
   * 谈崩撤店：到期或谈崩后撤只扣清场费；合同没到期硬撤，另扣两个月保底。 */
  mallRenewWindowDays: 180,
  mallRenewAskBase: 0.07,
  mallRenewShareAskStrong: 0.02, mallRenewShareAsk: 0.01,
  mallRenewFreeHealth: 85, mallRenewTermYears: [3, 5],
  mallRenewKeepMainRating: 4.2,
  mallRenewSideBaseCut: 0.03, mallRenewSideShareCut: 0.005,
  mallWithdrawFee: 20000, mallEarlyExitPenaltyMonths: 2,
  /* v2.41 自家店入驻自建地产：免租金、免押金、免入场费，关门搬入 5 天；
   * 楼越大带客越多。占的铺面若本可租给外人，地产就少收那份租金。 */
  devHouseClosedDays: 5,
  devTraffic: { S: 1.06, M: 1.12, L: 1.18 },
  /* v3.15 租约到期续租博弈：到期前半年进续租窗口，房东开价随商圈热度、
   * 门店经营与城市租金走势演算（同店同约每次算一样）；谈判筹码看经营
   * 年限、准时交租、备选铺位，筹码越足房东底线越低，谈崩房东更强硬
   * （开口再抬、底线收紧）。续签只签 3/5 年；逾期不处理自动按上浮价
   * 续一个月并催告，上浮逐月累、封顶六个月，租金只进门店成本一处。
   * 关店止损：到期/谈崩只扣清场费，未到期硬关另扣两个月租金。 */
  leaseWindowDays: 180,
  leaseRenewTermYears: [3, 5],
  leaseAskCapPct: 0.18,
  leaseBrokenHardPct: 0.02, leaseBrokenCapPct: 0.04,
  leaseLeverageFloorCut: 0.04,
  leaseOverdueUpliftPct: 0.05, leaseOverdueCapMonths: 6, leaseOverdueStepDays: 30,
  leaseCloseClearFee: 20000, leaseClosePenaltyMonths: 2,
  logCap: 120,
};

/* ================= 工具 ================= */
function _propClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _propNum(v, dft) { return (typeof v === 'number' && isFinite(v)) ? v : dft; }
function _propR2(v) { return Math.round(v * 100) / 100; }
function _propPctText(p) {
  var v = Math.round(p * 1000) / 10;
  return (v > 0 ? '涨 ' : v < 0 ? '降 ' : '不涨不降 ') + (v === 0 ? '' : Math.abs(v) + '%');
}
function propDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _propMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function _propISODate(day) {
  try {
    if (typeof gameDate === 'function') {
      var dt = gameDate(day);
      return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0');
    }
  } catch (e) {}
  return _propDate(day);
}
function _propDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _propEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _propCash() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash() || 0; } catch (e) {}
  try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  return 0;
}
function _propStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { return (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  return [];
}
function _propResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') return storeOrId;
  if (storeOrId == null) return null;
  var list = _propStoreList();
  for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(storeOrId)) return list[i];
  return null;
}
/* 确定性散列：同一家店、同一个商圈每次算出来都一样，不靠运气掷骰子。 */
function _propHash01(str) {
  var h = 2166136261;
  var s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
function _propFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('拓展建设中心', '物业', text, '经营'); } catch (e) {}
}
function _propEmit(type, store) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('stores', { type: type, storeId: store && store.id }); } catch (e) {}
}
/* 记一笔带正负的账（租金差额、收租、还款这类每天/每月自动发生的）：
 * 优先走资金总账落科目，账上现金不够也照样记（租金欠着就是欠着，不会凭空消失）；
 * 总账不在场时退回现金进出，出账付不出返回 false 交给上层记欠账。 */
function _propPost(amount, acct, memo, bizRef) {
  amount = Math.round(amount);
  if (!amount) return true;
  try {
    if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') {
      var entry = LEDGER.post({ acct: acct || 'rent', amountC: amount * 100, bizRef: bizRef || { type: 'property' }, memo: memo || '' });
      if (entry) {
        try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('money', { type: 'property', amount: amount, cash: _propCash() }); } catch (e) {}
        return true;
      }
    }
  } catch (e) {}
  try {
    if (amount > 0) return !!(GAME.mut.money.earn(amount, memo, { acct: acct || 'rent', bizRef: bizRef || { type: 'property' } }));
    return !!(GAME.mut.money.spend(-amount, memo, { acct: acct || 'rent', bizRef: bizRef || { type: 'property' } }));
  } catch (e) { return false; }
}
/* 大额一次性付款（买房、拿地、入场费）：现金不够一分不动，预检与办理共用。 */
function _propSpend(amount, memo, acct, bizRef) {
  amount = Math.round(amount);
  if (amount <= 0) return true;
  if (_propCash() < amount) return false;
  try { return !!(GAME.mut.money.spend(amount, memo, { acct: acct || 'capex', bizRef: bizRef || { type: 'property' } })); }
  catch (e) { return false; }
}
function _propEarn(amount, memo, acct, bizRef) {
  amount = Math.round(amount);
  if (amount <= 0) return true;
  try { return !!(GAME.mut.money.earn(amount, memo, { acct: acct || 'misc', bizRef: bizRef || { type: 'property' } })); }
  catch (e) { return false; }
}

/* ================= 状态：台账懒种子 + 旧档补字段 ================= */
function _propPeekState() {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.stores) return null;
    return GAME.state.stores.property || null;
  } catch (e) { return null; }
}
function propState() {
  var st = _propPeekState();
  if (!st || typeof st !== 'object' || Array.isArray(st)) {
    st = { seq: 0, log: [], _day: propDay(), lastSettleDay: propDay(), mallTalks: {}, projects: [], mortgages: [] };
    try { GAME.state.stores.property = st; } catch (e) {}
  }
  if (typeof st.seq !== 'number') st.seq = 0;
  if (!Array.isArray(st.log)) st.log = [];
  if (typeof st._day !== 'number') st._day = propDay();
  if (typeof st.lastSettleDay !== 'number') st.lastSettleDay = propDay();
  if (!st.mallTalks || typeof st.mallTalks !== 'object') st.mallTalks = {};
  if (!Array.isArray(st.projects)) st.projects = [];
  if (!Array.isArray(st.mortgages)) st.mortgages = [];
  return st;
}
function _propLog(kind, store, note) {
  var st = propState();
  st.seq++;
  st.log.push({ id: st.seq, day: propDay(), kind: kind, storeId: store ? store.id : null, note: note });
  if (st.log.length > PROPERTY_PARAMS.logCap) st.log.splice(0, st.log.length - PROPERTY_PARAMS.logCap); /* v2.81 超长一次截断 */
}
/* 读档恢复后调用：只补缺、不洗状态；日结水位对齐读档当天之前已结到的日子，
 * 读档前没结的租金不回头补扣（与装修完工补办不同，租金是流水不是状态翻转）。 */
function propRestore() {
  var st = _propPeekState();
  if (!st) return null;
  propState();
  if (st.lastSettleDay > propDay()) st.lastSettleDay = propDay();
  st._day = propDay();
  return st;
}

/* ================= 每家店的租约/物业（store.property） =================
 * 没碰过物业的店 store.property 为空，读数按开局样子现算（街铺、¥120/㎡、
 * 押金已交两个月），不写回门店——开局零变化。第一次真办事（谈判/签约/
 * 搬迁/买房/进综合体）才把样子落到门店对象上，随门店表进档。 */
function _propArea(store) { return Math.max(0, _propNum(store && store.area, 0)); }
function _propAnchorDay() {
  try { if (typeof GAME_ANCHOR_DAY === 'number') return GAME_ANCHOR_DAY; } catch (e) {}
  return 214;
}
function _propStoreOpenDay(store) {
  if (!store) return null;
  if (typeof store.openDay === 'number' && isFinite(store.openDay)) return Math.floor(store.openDay);
  if (typeof store.openedDay === 'number' && isFinite(store.openedDay)) return Math.floor(store.openedDay);
  var m = String(store.open || '').match(/(\d{4})[-年](\d{1,2})[-月](\d{1,2})/);
  if (m) {
    var ms = Date.UTC(+m[1], +m[2] - 1, +m[3]) - Date.UTC(2026, 4, 4);
    return Math.floor(ms / 86400000) + 1;
  }
  return null;
}
function _propDefaultStartDay(store) {
  /* 老店起租日：开局前半年到两年之间签的三年约，按店号定、每次读都一样；
   * 锚在开局日上不随今天漂移，开局时每家都还在有效期内、没一家立刻到期。
   * 后来新开的店从开业前两个月起租，同样签三年，不会一开业就逾期。 */
  var openDay = _propStoreOpenDay(store);
  if (openDay != null && openDay > _propAnchorDay()) return openDay - 60;
  return _propAnchorDay() - 180 - Math.floor(_propHash01('lease-start-' + (store && store.id)) * 540);
}
function _propDefaultEndDay(store) {
  return _propDefaultStartDay(store) + 3 * 365;
}
function propLeaseOf(storeOrId) {
  var store = _propResolveStore(storeOrId);
  if (!store) return null;
  var P = PROPERTY_PARAMS;
  var p = (store.property && typeof store.property === 'object') ? store.property : null;
  var area = _propArea(store);
  if (!p) {
    return {
      storeId: store.id, mode: 'lease', materialized: false,
      rentPerSqm: P.baseRentPerSqm, monthlyRent: Math.round(area * P.baseRentPerSqm),
      depositHeld: Math.round(area * P.baseRentPerSqm * P.depositMonths),
      signedDay: _propDefaultStartDay(store), endDay: _propDefaultEndDay(store), termYears: 3, escPct: 0,
      freeDaysLeft: 0, talk: null, mall: null, owned: null, relocatingUntil: null, dipUntil: null,
      arrears: 0, mallTalk: null, mallRenewalPending: null, selfDev: null, withdrawnDay: null,
      overdueMonths: 0, rentLateCount: 0, talkBrokenCount: 0,
    };
  }
  var out = {
    storeId: store.id, mode: p.mode || 'lease', materialized: true,
    rentPerSqm: _propClamp(_propNum(p.rentPerSqm, P.baseRentPerSqm), 0, 2000),
    depositHeld: Math.max(0, _propNum(p.depositHeld, 0)),
    signedDay: (typeof p.signedDay === 'number' && isFinite(p.signedDay)) ? Math.floor(p.signedDay) : null,
    endDay: (typeof p.endDay === 'number' && isFinite(p.endDay)) ? Math.floor(p.endDay) : null,
    termYears: p.termYears || null, escPct: _propClamp(_propNum(p.escPct, 0), 0, 0.15),
    freeDaysLeft: Math.max(0, Math.floor(_propNum(p.freeDaysLeft, 0))),
    talk: p.talk || null, mall: p.mall || null, owned: p.owned || null,
    relocatingUntil: (typeof p.relocatingUntil === 'number') ? p.relocatingUntil : null,
    dipUntil: (typeof p.dipUntil === 'number') ? p.dipUntil : null,
    arrears: _propNum(p.arrears, 0),
    lastEscDay: (typeof p.lastEscDay === 'number') ? p.lastEscDay : null,
    expiryWarnedFor: (typeof p.expiryWarnedFor === 'number') ? p.expiryWarnedFor : null,
    /* v2.41 新字段：旧档没有就给空，不回写、不改旧账 */
    mallTalk: p.mallTalk || null,
    mallRenewalPending: p.mallRenewalPending || null,
    selfDev: p.selfDev || null,
    withdrawnDay: (typeof p.withdrawnDay === 'number') ? p.withdrawnDay : null,
    /* v3.15 字段：旧档没有给零，坏数据清洗到合理范围，不回写 */
    overdueMonths: Math.max(0, Math.min(24, Math.floor(_propNum(p.overdueMonths, 0)))),
    rentLateCount: Math.max(0, Math.min(99, Math.floor(_propNum(p.rentLateCount, 0)))),
    talkBrokenCount: Math.max(0, Math.min(9, Math.floor(_propNum(p.talkBrokenCount, 0)))),
  };
  out.monthlyRent = out.mode === 'owned'
    ? Math.round(area * P.ownedMonthlyPerSqm)
    : (out.mode === 'selfDev' || out.mode === 'closed')
      ? 0
      : Math.round(area * out.rentPerSqm);
  return out;
}
function _propMaterialize(store) {
  if (!store.property || typeof store.property !== 'object') {
    var d = propLeaseOf(store);
    store.property = {
      mode: 'lease', rentPerSqm: d.rentPerSqm, depositHeld: d.depositHeld,
      signedDay: d.signedDay, endDay: d.endDay, termYears: d.termYears, escPct: 0,
      freeDaysLeft: 0, talk: null, mall: null, owned: null,
      relocatingUntil: null, dipUntil: null, arrears: 0,
      lastEscDay: null, expiryWarnedFor: null,
      mallTalk: null, mallRenewalPending: null, selfDev: null, withdrawnDay: null,
      overdueMonths: 0, rentLateCount: 0, talkBrokenCount: 0,
    };
  }
  return store.property;
}
/* 这家店今天实际该交的租金（元/天）：自有物业只交物业费房产税；
 * 综合体保底加分成（分成按昨天营业额算）；免租期里为零；
 * 租约到期没续上按 1.2 倍。日结已扣的开局租金与它做差额补账。 */
function propDailyRent(storeOrId, day) {
  var store = _propResolveStore(storeOrId);
  if (!store) return 0;
  var P = PROPERTY_PARAMS;
  var lease = propLeaseOf(store);
  var area = _propArea(store);
  var d = (typeof day === 'number') ? day : propDay();
  if (lease.relocatingUntil != null && d < lease.relocatingUntil) return 0; /* 搬家路上，两头都不交租 */
  if (lease.mode === 'closed') return 0; /* 已撤店，不再交租（日推进也不补差额） */
  if (lease.mode === 'selfDev') return 0; /* 自家店住自家楼，免租金 */
  if (lease.freeDaysLeft > 0 && lease.mode !== 'owned') return 0;
  if (lease.mode === 'owned') return Math.round(area * P.ownedMonthlyPerSqm / 30);
  var daily = area * lease.rentPerSqm / 30;
  if (lease.mode === 'mall' && lease.mall) {
    var rev = Math.max(0, _propNum(store.revenue, 0));
    daily += rev * _propNum(lease.mall.sharePct, 0);
  }
  if (lease.endDay != null && d > lease.endDay) daily *= P.holdoverMul;
  return Math.round(daily);
}
function propBaseDailyRent(storeOrId) {
  var store = _propResolveStore(storeOrId);
  if (!store) return 0;
  return Math.round(_propArea(store) * PROPERTY_PARAMS.baseRentPerSqm / 30);
}
/* 来客影响：综合体带客流、搬迁关门、搬完头一个月熟客找不着门；其余恒 1。 */
function propTrafficFactor(storeOrId, day) {
  var store = _propResolveStore(storeOrId);
  if (!store || !store.property) return 1;
  var lease = propLeaseOf(store);
  var d = (typeof day === 'number') ? day : propDay();
  if (lease.relocatingUntil != null && d < lease.relocatingUntil) return 0;
  if (lease.mode === 'closed') return 0;
  var f = 1;
  if (lease.mode === 'mall' && lease.mall) f *= _propNum(lease.mall.traffic, 1);
  if (lease.mode === 'selfDev' && lease.selfDev) f *= _propNum(lease.selfDev.traffic, 1);
  if (lease.dipUntil != null && d < lease.dipUntil) f *= PROPERTY_PARAMS.moveDipFactor;
  return Math.round(f * 10000) / 10000;
}

/* ================= 续租谈判：房东开口、你还价、谈崩搬走 ================= */
/* 商圈热度 0–1：同城同商圈每次算一样（热商圈房东更敢要价）。 */
function _propZoneHeat(store) {
  return Math.round(_propHash01('zone-heat-' + (store.city || '') + '-' + (store.zone || '')) * 100) / 100;
}
/* 城市租金走势：这一年这座城铺面租金大盘涨跌 -2%–+5%，同城同年一样。 */
function _propCityRentTrendPct(city, day) {
  var yearIdx = Math.floor(((typeof day === 'number' ? day : propDay()) - _propAnchorDay()) / 365);
  return Math.round((_propHash01('city-rent-' + (city || '') + '-' + yearIdx) * 0.07 - 0.02) * 1000) / 1000;
}
/* 谈判筹码 0–1：经营年限越久、交租越准时、备选铺位越便宜，筹码越足。 */
function _propLeaseLeverage(store) {
  var lease = propLeaseOf(store);
  var day = propDay();
  var tenureYears = lease.signedDay != null ? Math.max(0, (day - lease.signedDay) / 365) : 0;
  var tenurePart = _propClamp(tenureYears / 5, 0, 1) * 0.4;
  var onTimePart = (lease.arrears > 0 || lease.rentLateCount > 0)
    ? Math.max(0, 0.35 - lease.rentLateCount * 0.1 - (lease.arrears > 0 ? 0.15 : 0)) : 0.35;
  var areas = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[store.city]) ? PLAN_CITIES[store.city] : [];
  var altRent = null, altZone = null;
  areas.forEach(function (a) {
    if (a === store.zone) return;
    var r = _propAreaRentPerSqm(store.city, a);
    if (altRent == null || r < altRent) { altRent = r; altZone = a; }
  });
  var altPart = 0;
  if (altRent != null && lease.rentPerSqm > 0) {
    altPart = _propClamp((lease.rentPerSqm - altRent) / lease.rentPerSqm / 0.1, 0, 1) * 0.25;
    if (altPart === 0) altPart = 0.08; /* 有备选铺位可去，本身就是一句话 */
  }
  var score = Math.round(_propClamp(tenurePart + onTimePart + altPart, 0, 1) * 100) / 100;
  return {
    score: score, tenureYears: Math.round(tenureYears * 10) / 10,
    onTime: lease.arrears <= 0 && lease.rentLateCount === 0,
    rentLateCount: lease.rentLateCount, altZone: altZone, altRentPerSqm: altRent,
  };
}
function _propAskBreakdown(store) {
  var P = PROPERTY_PARAMS;
  var lease = propLeaseOf(store);
  var rating = _propNum(store.rating, 4.3);
  var health = _propNum(store.health, 80);
  var heat = _propZoneHeat(store);
  var trend = _propCityRentTrendPct(store.city, lease.endDay != null ? lease.endDay : propDay());
  /* 经营好房东看得见、敢要价；生意差房东怕空置，开口就收着 */
  var perf = (rating - 4.3) * P.askRatingK + _propClamp((health - 80) / 100, -0.2, 0.2) * 0.03;
  var wobble = (_propHash01('ask-' + store.id + '-' + (lease.endDay || 0)) - 0.5) * 0.02;
  var hardened = Math.min(P.leaseBrokenCapPct, (lease.talkBrokenCount || 0) * P.leaseBrokenHardPct);
  var ask = P.askBasePct + (heat - 0.5) * 0.06 + trend * 0.6 + perf + wobble + hardened;
  ask = Math.round(_propClamp(ask, P.askMinPct, P.leaseAskCapPct) * 1000) / 1000;
  return { askPct: ask, zoneHeat: heat, cityTrendPct: trend, perfPct: Math.round(perf * 1000) / 1000, hardenedPct: hardened };
}
function _propAskPct(store) { return _propAskBreakdown(store).askPct; }
function _propFloorPct(store, askPct) {
  var P = PROPERTY_PARAMS;
  var floor = askPct * P.floorRatio;
  if (_propNum(store.health, 80) < P.struggleHealth) floor -= P.struggleCutPct;
  floor -= _propLeaseLeverage(store).score * P.leaseLeverageFloorCut;
  /* 谈崩过房东更强硬：底线往回收，不再让那么多 */
  floor += Math.min(P.leaseBrokenCapPct, (propLeaseOf(store).talkBrokenCount || 0) * P.leaseBrokenHardPct) * 0.5;
  return Math.round(_propClamp(floor, P.floorMinPct, askPct) * 1000) / 1000;
}
/* 开始谈（或接着谈）：房东报出涨幅。刚签过约、谈崩冷却中、已买下物业的店不能谈。 */
function propTalkStart(storeOrId) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  var lease = propLeaseOf(store);
  if (lease.mode === 'owned') return { ok: false, reason: '这家店的铺子已经是自家的了，不用再跟房东谈租金。' };
  if (lease.mode === 'mall') return { ok: false, reason: '这家店在综合体里，续约跟综合体招商部谈保底、分成、免租和铺位。' };
  if (lease.mode === 'selfDev') return { ok: false, reason: '这家店住在自家楼里，免租金，不用跟谁谈续租。' };
  if (lease.mode === 'closed') return { ok: false, reason: '这家店已经撤了，铺子都退回去了。' };
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) return { ok: false, reason: '这家店正在搬，搬完安顿下来再谈租金。' };
  var talk = lease.talk;
  if (talk && talk.status === 'talking' && day <= talk.expiresDay) {
    return { ok: true, talk: talk, resumed: true, note: '房东上次开口要' + _propPctText(talk.askPct) + '，谈到第 ' + (talk.rounds + 1) + ' 轮了。' };
  }
  if (talk && talk.status === 'broken' && day < talk.cooldownUntil) {
    return { ok: false, reason: '上次跟房东谈崩了，他说先冷静冷静，' + _propDate(talk.cooldownUntil) + '之后再谈；等不及就接受他的价，或者搬走。', talk: talk };
  }
  if (lease.signedDay != null && day - lease.signedDay < P.signCooldownDays) {
    return { ok: false, reason: '这家店' + _propDate(lease.signedDay) + '刚签完新约，房东不陪着天天改合同，过 ' + (P.signCooldownDays - (day - lease.signedDay)) + ' 天再谈。' };
  }
  var p = _propMaterialize(store);
  var bd = _propAskBreakdown(store);
  var ask = bd.askPct;
  p.talk = {
    status: 'talking', askPct: ask, floorPct: _propFloorPct(store, ask),
    counterPct: ask, rounds: 0, startedDay: day, expiresDay: day + P.talkExpireDays,
    agreedPct: null, cooldownUntil: null, history: [],
    zoneHeat: bd.zoneHeat, cityTrendPct: bd.cityTrendPct,
    leverage: _propLeaseLeverage(store).score,
  };
  var note = (store.name || '这家店') + '的房东开口了：续租租金要' + _propPctText(ask) +
    '（月租从 ' + _propMoney(lease.monthlyRent) + ' 到 ' + _propMoney(Math.round(lease.monthlyRent * (1 + ask))) + '）。' +
    (bd.zoneHeat >= 0.7 ? '这片商圈正热，房东底气足。' : bd.zoneHeat <= 0.3 ? '这片商圈不算热，房东也不敢要太狠。' : '') +
    (bd.cityTrendPct > 0.02 ? store.city + '铺面租金这一年整体在涨。' : bd.cityTrendPct < 0 ? store.city + '铺面租金这一年整体在松动。' : '');
  _propLog('talkStart', store, note);
  _propEmit('propTalkStart', store);
  return { ok: true, talk: p.talk, note: note };
}
/* 还一轮价：出价够到房东底线就谈成；不够房东往下让一截再报回来；
 * 三轮都谈不拢算谈崩。还价本身不花钱，签约时才动押金。 */
function propTalkOffer(storeOrId, offerPct) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  var lease = propLeaseOf(store);
  var talk = lease.talk;
  if (!talk || talk.status !== 'talking') return { ok: false, reason: '还没跟房东谈起来，先约房东谈续租。' };
  if (day > talk.expiresDay) {
    var p0 = _propMaterialize(store);
    p0.talk = null;
    return { ok: false, reason: '这轮谈判拖太久，房东不认账了，重新约他谈吧。' };
  }
  offerPct = _propClamp(_propNum(offerPct, 0), -0.1, 0.3);
  var p = _propMaterialize(store);
  talk = p.talk;
  talk.rounds++;
  talk.history.push({ day: day, offerPct: offerPct });
  if (offerPct >= talk.floorPct) {
    talk.status = 'agreed';
    talk.agreedPct = Math.round(offerPct * 1000) / 1000;
    var newMonthly = Math.round(lease.monthlyRent * (1 + talk.agreedPct));
    var note = '谈成了：' + (store.name || '这家店') + '续租租金' + _propPctText(talk.agreedPct) +
      '，月租 ' + _propMoney(newMonthly) + '。把租期、递增和免租期定下来就能签。';
    _propLog('talkAgreed', store, note);
    _propFeed(note);
    _propEmit('propTalkAgreed', store);
    return { ok: true, agreed: true, talk: talk, agreedPct: talk.agreedPct, newMonthlyRent: newMonthly, note: note };
  }
  if (talk.rounds >= P.talkMaxRounds) {
    talk.status = 'broken';
    p.talkBrokenCount = Math.min(9, _propNum(p.talkBrokenCount, 0) + 1);
    /* 谈崩房东更强硬：价不降反抬，往后重谈开口也更高、底线更紧 */
    talk.counterPct = Math.round(_propClamp(talk.askPct + P.leaseBrokenHardPct, 0, P.leaseAskCapPct) * 1000) / 1000;
    talk.cooldownUntil = day + P.talkCooldownDays;
    var note2 = '谈崩了：' + (store.name || '这家店') + '的房东翻脸了，咬死要' + _propPctText(talk.counterPct) +
      '，比开口还高，一分不让。要么接受他的价签约，要么搬走，要么关店止损，要么等 ' + P.talkCooldownDays + ' 天再谈（他只会更强硬）。';
    _propLog('talkBroken', store, note2);
    _propFeed(note2);
    _propEmit('propTalkBroken', store);
    return { ok: true, agreed: false, broken: true, talk: talk, note: note2 };
  }
  /* 房东让步：从开口价往底线方向让，每轮让掉剩下差距的一半左右 */
  var gap = talk.counterPct - talk.floorPct;
  talk.counterPct = Math.round((talk.floorPct + gap * 0.45) * 1000) / 1000;
  var note3 = '房东让了一步：' + (store.name || '这家店') + '续租' + _propPctText(talk.counterPct) +
    '他就签（月租 ' + _propMoney(Math.round(lease.monthlyRent * (1 + talk.counterPct))) + '）。还能再还 ' +
    (P.talkMaxRounds - talk.rounds) + ' 轮。';
  _propLog('talkCounter', store, note3);
  _propEmit('propTalkCounter', store);
  return { ok: true, agreed: false, broken: false, talk: talk, counterPct: talk.counterPct, note: note3 };
}
/* 接受房东当前报价（谈判中是他的还价，谈崩后是他的开口价），进入签约。 */
function propTalkAccept(storeOrId) {
  var store = _propResolveStore(storeOrId);
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  var lease = propLeaseOf(store);
  var talk = lease.talk;
  if (!talk || (talk.status !== 'talking' && talk.status !== 'broken')) {
    return { ok: false, reason: '房东还没报价，先约他谈续租。' };
  }
  var p = _propMaterialize(store);
  p.talk.status = 'agreed';
  p.talk.agreedPct = p.talk.counterPct;
  var note = '接受房东的价：' + (store.name || '这家店') + '续租租金' + _propPctText(p.talk.agreedPct) + '，定下租期就能签。';
  _propLog('talkAccept', store, note);
  _propEmit('propTalkAccept', store);
  return { ok: true, agreed: true, talk: p.talk, agreedPct: p.talk.agreedPct, note: note };
}

/* ================= 签租赁合同：租期 / 押金 / 递增 / 免租期 ================= */
function _propFreeMonths(termYears, escPct, askMonths) {
  var P = PROPERTY_PARAMS;
  var grant = P.freeMonthsByTerm[termYears] || 0;
  if (escPct >= P.freeEscBonusPct) grant += 1;
  grant = Math.min(P.freeMonthsCap, grant);
  if (typeof askMonths === 'number') grant = Math.min(grant, Math.max(0, Math.floor(askMonths)));
  return grant;
}
function propSignPlan(storeOrId, opts) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  opts = opts || {};
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day };
  var lease = propLeaseOf(store);
  var termYears = P.termYearsOptions.indexOf(opts.termYears) >= 0 ? opts.termYears : 3;
  var escPct = P.escPctOptions.indexOf(opts.escPct) >= 0 ? opts.escPct : 0.03;
  var agreedPct = (lease.talk && lease.talk.status === 'agreed') ? lease.talk.agreedPct : null;
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day, termYears: termYears, escPct: escPct, agreedPct: agreedPct };
  if (lease.mode === 'owned') { plan.ok = false; plan.reason = '这家店的铺子已经是自家的了，不用签租约。'; return plan; }
  if (lease.mode === 'mall') { plan.ok = false; plan.reason = '这家店在综合体里，合同跟综合体招商部签，不走街铺租约。'; return plan; }
  if (lease.mode === 'selfDev' || lease.mode === 'closed') { plan.ok = false; plan.reason = lease.mode === 'closed' ? '这家店已经撤了。' : '这家店住在自家楼里，免租金，不用签租约。'; return plan; }
  if (agreedPct == null) { plan.ok = false; plan.reason = '先跟房东把租金谈妥，再签合同。'; return plan; }
  plan.newRentPerSqm = _propR2(lease.rentPerSqm * (1 + agreedPct));
  plan.newMonthlyRent = Math.round(_propArea(store) * plan.newRentPerSqm);
  plan.oldMonthlyRent = lease.monthlyRent;
  plan.depositDue = Math.round(plan.newMonthlyRent * P.depositMonths);
  plan.depositHeld = lease.depositHeld;
  plan.depositTopUp = Math.max(0, plan.depositDue - lease.depositHeld);
  plan.depositBack = Math.max(0, lease.depositHeld - plan.depositDue);
  plan.freeMonths = _propFreeMonths(termYears, escPct, opts.freeAskMonths);
  plan.freeDays = plan.freeMonths * 30;
  plan.freeValue = Math.round(plan.newMonthlyRent * plan.freeMonths);
  plan.endDay = day + termYears * 365;
  /* 续签承诺：整个租期要交的租金（含递增粗算），大事聚合按这个数核 */
  plan.commitmentYuan = Math.round(plan.newMonthlyRent * 12 * termYears * (1 + escPct * (termYears - 1) / 2));
  plan.cash = _propCash();
  plan.cashAfter = plan.cash - plan.depositTopUp + plan.depositBack;
  if (plan.cash < plan.depositTopUp) {
    plan.ok = false;
    plan.reason = '签约要补押金 ' + _propMoney(plan.depositTopUp) + '，账上现金只有 ' + _propMoney(plan.cash) + '，等现金宽裕些再签。';
  }
  return plan;
}
function propSignLease(storeOrId, opts) {
  var plan = propSignPlan(storeOrId, opts);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var day = plan.day;
  var _fgSign = _propFounderGate('contingent', plan.commitmentYuan, opts, '签这份续租合同');
  if (_fgSign) { _fgSign.plan = plan; return _fgSign; }
  if (plan.depositTopUp > 0 && !_propSpend(plan.depositTopUp, (store.name || '门店') + '续租补押金', 'misc', { type: 'store', id: store.id })) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts);
    return { ok: false, reason: '押金没能付出去，合同先没签。', plan: plan };
  }
  if (plan.depositBack > 0) _propEarn(plan.depositBack, (store.name || '门店') + '续租退押金差额', 'misc', { type: 'store', id: store.id });
  var p = _propMaterialize(store);
  p.mode = 'lease';
  p.rentPerSqm = plan.newRentPerSqm;
  p.depositHeld = plan.depositDue;
  p.signedDay = day;
  p.endDay = plan.endDay;
  p.termYears = plan.termYears;
  p.escPct = plan.escPct;
  /* 免租不叠加：新约免租与没用完的旧免租取大者，封顶一档上限 */
  p.freeDaysLeft = Math.min(PROPERTY_PARAMS.freeMonthsCap * 30,
    Math.max(_propNum(p.freeDaysLeft, 0), plan.freeDays));
  p.lastEscDay = day;
  p.expiryWarnedFor = null;
  p.talk = null;
  p.overdueMonths = 0;
  p.talkBrokenCount = 0;
  store.lease = _propISODate(plan.endDay) + ' 到期';
  var note = (store.name || '这家店') + '新租约签了：' + plan.termYears + ' 年，月租 ' + _propMoney(plan.newMonthlyRent) +
    '，每年递增 ' + Math.round(plan.escPct * 100) + '%' +
    (plan.freeMonths ? '，装修免租 ' + plan.freeMonths + ' 个月（省 ' + _propMoney(plan.freeValue) + '）' : '') +
    '，押金共 ' + _propMoney(plan.depositDue) + '，' + _propDate(plan.endDay) + '到期。';
  _propLog('signLease', store, note);
  _propFeed(note);
  _propEmit('propSignLease', store);
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}

/* ================= 搬迁：谈崩或主动换地方 ================= */
function _propAreaRentPerSqm(city, area) {
  var P = PROPERTY_PARAMS;
  var f = 1 + (_propHash01('area-rent-' + city + '-' + area) * 2 - 1) * P.newAreaRentSpread;
  return _propR2(P.baseRentPerSqm * f);
}
function propRelocatePlan(storeOrId, area) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day };
  var lease = propLeaseOf(store);
  var areas = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[store.city]) ? PLAN_CITIES[store.city] : [];
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day, city: store.city, fromZone: store.zone || '', area: area || null, areas: areas.slice() };
  if (lease.mode === 'owned') { plan.ok = false; plan.reason = '这家店的铺子是自家的，搬走等于把房子空着；真要走先把物业卖掉。'; return plan; }
  if (lease.mode === 'closed') { plan.ok = false; plan.reason = '这家店已经撤了，没得搬。'; return plan; }
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) { plan.ok = false; plan.reason = '这家店正在搬，搬完再说。'; return plan; }
  if (store.status === '装修中' || store.designProject) { plan.ok = false; plan.reason = '这家店正在施工，先等完工重新开业再谈搬家。'; return plan; }
  if (!area || areas.indexOf(area) < 0) { plan.ok = false; plan.reason = '先挑一个要搬去的商圈（' + (areas.join('、') || '暂无候选') + '）。'; return plan; }
  if (area === store.zone && lease.mode === 'lease') { plan.ok = false; plan.reason = '这家店就在' + area + '，搬去同商圈没意义，换个地方看看。'; return plan; }
  plan.newRentPerSqm = _propAreaRentPerSqm(store.city, area);
  plan.newMonthlyRent = Math.round(_propArea(store) * plan.newRentPerSqm);
  plan.oldMonthlyRent = lease.monthlyRent;
  plan.moveFee = P.moveFee;
  plan.newDeposit = Math.round(plan.newMonthlyRent * P.depositMonths);
  plan.oldDepositBack = lease.depositHeld;
  plan.netCash = plan.moveFee + plan.newDeposit - plan.oldDepositBack;
  plan.closedDays = P.moveClosedDays;
  plan.reopenDay = day + P.moveClosedDays;
  plan.zoneHeatFrom = _propZoneHeat(store);
  plan.zoneHeatTo = Math.round(_propHash01('zone-heat-' + store.city + '-' + area) * 100) / 100;
  plan.dipDays = P.moveDipDays;
  plan.dipFactor = P.moveDipFactor;
  plan.cash = _propCash();
  plan.cashAfter = plan.cash - plan.netCash;
  if (plan.cash < plan.moveFee + plan.newDeposit) {
    plan.ok = false;
    plan.reason = '搬家要先付搬运装修 ' + _propMoney(plan.moveFee) + ' 和新押金 ' + _propMoney(plan.newDeposit) +
      '，账上现金只有 ' + _propMoney(plan.cash) + '，旧押金要搬完才退，先等现金宽裕些。';
  }
  return plan;
}
function propRelocate(storeOrId, area, opts) {
  var plan = propRelocatePlan(storeOrId, area);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = plan.day;
  var upfront = plan.moveFee + plan.newDeposit;
  var _fgMove = _propFounderGate('invest', upfront, opts, '搬这家店');
  if (_fgMove) { _fgMove.plan = plan; return _fgMove; }
  if (!_propSpend(upfront, (store.name || '门店') + '搬迁到' + area + '（搬运装修+新押金）', 'capex', { type: 'store', id: store.id })) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts);
    return { ok: false, reason: '搬家钱没能付出去，先没搬。', plan: plan };
  }
  if (plan.oldDepositBack > 0) _propEarn(plan.oldDepositBack, (store.name || '门店') + '旧铺押金退回', 'misc', { type: 'store', id: store.id });
  _propClearSelfTenant(store); /* 从自家楼搬出：铺面腾出来可再租给外人 */
  var p = _propMaterialize(store);
  p.mode = 'lease';
  p.mall = null;
  p.mallTalk = null;
  p.mallRenewalPending = null;
  p.selfDev = null;
  p.rentPerSqm = plan.newRentPerSqm;
  p.depositHeld = plan.newDeposit;
  p.signedDay = day;
  p.termYears = 3;
  p.escPct = 0.03;
  p.endDay = day + 3 * 365;
  p.lastEscDay = day;
  p.expiryWarnedFor = null;
  p.talk = null;
  p.overdueMonths = 0;
  p.talkBrokenCount = 0;
  p.relocatingUntil = plan.reopenDay;
  p.dipUntil = plan.reopenDay + P.moveDipDays;
  store.zone = area;
  store.status = '装修中';
  store.lease = _propISODate(p.endDay) + ' 到期';
  if (typeof store.rating === 'number') store.rating = Math.max(3.0, _propR2(store.rating - P.moveRatingHit));
  if (typeof store.health === 'number') store.health = Math.max(40, store.health - P.moveHealthHit);
  try {
    if (typeof cityCoord === 'function') {
      var areas = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[store.city]) || [];
      var coord = cityCoord(store.city, areas.indexOf(area) * 7 + 3);
      store.lat = coord[0]; store.lng = coord[1];
    }
  } catch (e) {}
  var note = (store.name || '这家店') + '搬去' + store.city + area + '了：搬运装修 ' + _propMoney(plan.moveFee) +
    '、新押金 ' + _propMoney(plan.newDeposit) + '、旧押金退回 ' + _propMoney(plan.oldDepositBack) +
    '，关门 ' + plan.closedDays + ' 天，' + _propDate(plan.reopenDay) + '重新开业；新月租 ' + _propMoney(plan.newMonthlyRent) +
    '，头一个月熟客要重新找门，来客会少一截。';
  _propLog('relocate', store, note);
  _propFeed(note);
  _propEmit('propRelocate', store);
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}

/* ================= v3.15 租约台账 / 续租窗口 / 接受续签 / 关店止损 =================
 * 台账纯读不落状态：起止年月、月租（读真实账）、递增、押金、窗口与
 * 房东开价、谈判筹码一次看清。窗口内四个动作：接受续签、谈判压价、
 * 到期搬迁、关店止损，后果在界面上明说。 */
function propLeaseLedger(storeOrId) {
  var store = _propResolveStore(storeOrId);
  if (!store) return null;
  var P = PROPERTY_PARAMS, day = propDay();
  var lease = propLeaseOf(store);
  var bd = _propAskBreakdown(store);
  var lev = _propLeaseLeverage(store);
  var daysLeft = lease.endDay != null ? lease.endDay - day : null;
  var inWindow = lease.mode === 'lease' && daysLeft != null && daysLeft <= P.leaseWindowDays;
  var overdue = lease.mode === 'lease' && daysLeft != null && daysLeft < 0;
  var talk = lease.talk;
  var askPct = talk ? (talk.status === 'agreed' ? talk.agreedPct : talk.counterPct) : bd.askPct;
  return {
    storeId: store.id, storeName: store.name || '', city: store.city, zone: store.zone || '',
    mode: lease.mode, materialized: lease.materialized,
    startDay: lease.signedDay, startText: lease.signedDay != null ? _propDate(lease.signedDay) : '—',
    endDay: lease.endDay, endText: lease.endDay != null ? _propDate(lease.endDay) : '—',
    termYears: lease.termYears, monthlyRent: lease.monthlyRent, rentPerSqm: lease.rentPerSqm,
    escPct: lease.escPct, depositHeld: lease.depositHeld, freeDaysLeft: lease.freeDaysLeft,
    arrears: lease.arrears, overdueMonths: lease.overdueMonths,
    window: {
      open: inWindow, overdue: overdue, daysLeft: daysLeft,
      opensDay: lease.endDay != null ? lease.endDay - P.leaseWindowDays : null,
      opensText: lease.endDay != null ? _propDate(lease.endDay - P.leaseWindowDays) : '—',
    },
    ask: {
      pct: askPct, monthlyRent: Math.round(lease.monthlyRent * (1 + askPct)),
      zoneHeat: bd.zoneHeat, cityTrendPct: bd.cityTrendPct, hardenedPct: bd.hardenedPct,
      talkStatus: talk ? talk.status : null,
    },
    leverage: lev,
  };
}
/* 接受房东开价续签（3/5 年）：窗口内或已逾期才能走这条；谈判中接受
 * 他的还价、谈崩接受他抬过的价。被大事门或现金拦下时整笔不动。 */
function propLeaseRenewAccept(storeOrId, opts) {
  opts = opts || {};
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS;
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  var termYears = P.leaseRenewTermYears.indexOf(opts.termYears) >= 0 ? opts.termYears : 3;
  var ledger = propLeaseLedger(store);
  var lease = propLeaseOf(store);
  if (lease.mode !== 'lease') {
    return { ok: false, reason: lease.mode === 'mall' ? '这家店在综合体里，续约跟招商部谈。'
      : lease.mode === 'owned' ? '这间铺子是自家的，不用续租。'
      : lease.mode === 'closed' ? '这家店已经关了。' : '这家店住在自家楼里，免租金，不用续租。' };
  }
  var agreed = lease.talk && lease.talk.status === 'agreed';
  /* 窗口外谈妥也不走这条：接受续签是到期前半年的事，防提前反复续刷免租 */
  if (!ledger.window.open) {
    return { ok: false, reason: '还没到续租窗口：' + ledger.window.opensText + '起（到期前半年）房东才正式开价，到时再定续不续。', ledger: ledger };
  }
  var hadProp = !!(store.property && typeof store.property === 'object');
  var snapshot = hadProp ? JSON.stringify(store.property) : null;
  function rollback() {
    if (snapshot != null) store.property = JSON.parse(snapshot);
    else delete store.property;
  }
  var p = _propMaterialize(store);
  if (!agreed) {
    var pct = (p.talk && (p.talk.status === 'talking' || p.talk.status === 'broken'))
      ? p.talk.counterPct : _propAskPct(store);
    p.talk = { status: 'agreed', askPct: pct, floorPct: pct, counterPct: pct,
      rounds: p.talk ? p.talk.rounds : 0, startedDay: propDay(),
      expiresDay: propDay() + P.talkExpireDays, agreedPct: pct, cooldownUntil: null, history: [] };
  }
  var signOpts = { termYears: termYears, escPct: opts.escPct, founderConfirmed: opts.founderConfirmed, probe: opts.probe };
  var r = propSignLease(store, signOpts);
  if (!r.ok) { rollback(); r.ledger = ledger; return r; }
  r.ledger = propLeaseLedger(store);
  return r;
}
function propLeaseClosePlan(storeOrId) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店。', day: day };
  var lease = propLeaseOf(store);
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day };
  if (lease.mode === 'mall') { plan.ok = false; plan.reason = '这家店在综合体里，关店走撤店那条路。'; return plan; }
  if (lease.mode !== 'lease') { plan.ok = false; plan.reason = lease.mode === 'closed' ? '这家店已经关了。' : '这间铺子是自家的或住在自家楼里，关店止损是退租时办的。'; return plan; }
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) { plan.ok = false; plan.reason = '这家店正在搬，搬完再说。'; return plan; }
  var expired = lease.endDay != null && day > lease.endDay;
  /* 谈崩免提前退租罚金只限续租窗口内：窗口外故意谈崩不算数 */
  var broken = !!(lease.talk && lease.talk.status === 'broken' &&
    lease.endDay != null && lease.endDay - day <= P.leaseWindowDays);
  plan.expired = expired; plan.broken = broken;
  plan.depositHeld = lease.depositHeld;
  plan.clearFee = P.leaseCloseClearFee;
  plan.penalty = (!expired && !broken) ? Math.round(lease.monthlyRent * P.leaseClosePenaltyMonths) : 0;
  plan.arrears = Math.max(0, lease.arrears);
  plan.netBack = plan.depositHeld - plan.clearFee - plan.penalty - plan.arrears;
  plan.monthlyRentSaved = lease.monthlyRent;
  plan.cash = _propCash();
  plan.cashAfter = plan.cash + plan.netBack;
  if (plan.netBack < 0 && plan.cash < -plan.netBack) {
    plan.ok = false;
    plan.reason = '关店要倒贴 ' + _propMoney(-plan.netBack) + '（清场费' +
      (plan.penalty ? '加提前退租两个月租金' : '') + '扣完押金还不够），账上现金不够。';
  }
  return plan;
}
function propLeaseClose(storeOrId, opts) {
  var plan = propLeaseClosePlan(storeOrId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  if (plan.netBack > 0) {
    _propEarn(plan.netBack, (store.name || '门店') + '关店退租押金退回（扣清场费' +
      (plan.penalty ? '与提前退租租金' : '') + '）', 'misc', { type: 'store', id: store.id });
  } else if (plan.netBack < 0 && !_propSpend(-plan.netBack, (store.name || '门店') + '关店退租倒贴（清场费' +
      (plan.penalty ? '+提前退租租金' : '') + '）', 'misc', { type: 'store', id: store.id })) {
    return { ok: false, reason: '这笔钱付不出去，先没关。', plan: plan };
  }
  var p = _propMaterialize(store);
  p.mode = 'closed'; p.talk = null; p.depositHeld = 0; p.freeDaysLeft = 0;
  p.escPct = 0; p.arrears = 0; p.withdrawnDay = plan.day;
  store.status = '已关店';
  store.lease = '已退租';
  var note = (store.name || '这家店') + '关店止损了：押金 ' + _propMoney(plan.depositHeld) +
    ' 扣清场费 ' + _propMoney(plan.clearFee) +
    (plan.penalty ? '、提前退租两个月租金 ' + _propMoney(plan.penalty) : '') +
    '，' + (plan.netBack >= 0 ? '退回 ' + _propMoney(plan.netBack) : '倒贴 ' + _propMoney(-plan.netBack)) +
    '。以后每月省下租金 ' + _propMoney(plan.monthlyRentSaved) + '，这家店的生意也就停了。';
  _propLog('leaseClose', store, note);
  _propFeed(note);
  _propEmit('propLeaseClose', store);
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}

/* ================= 买下门店物业 / 抵押 / 卖掉租回 ================= */
function _propOwnedValue(store, day) {
  var lease = propLeaseOf(store);
  if (!lease.owned) return 0;
  var months = Math.max(0, ((typeof day === 'number' ? day : propDay()) - lease.owned.boughtDay) / 30);
  var growth = PROPERTY_PARAMS.valueGrowthMonthly * (0.7 + _propHash01('value-' + store.city) * 0.6);
  return Math.round(lease.owned.price * Math.pow(1 + growth, months));
}
function propBuyPlan(storeOrId, opts) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  opts = opts || {};
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day };
  var lease = propLeaseOf(store);
  var useMortgage = opts.mortgage !== false;
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day, mortgage: useMortgage };
  if (lease.mode === 'owned') { plan.ok = false; plan.reason = '这家店的铺子已经是自家的了。'; return plan; }
  if (lease.mode === 'mall') { plan.ok = false; plan.reason = '综合体里的铺位不单独卖，想买物业先搬回街铺。'; return plan; }
  if (lease.mode === 'selfDev' || lease.mode === 'closed') { plan.ok = false; plan.reason = lease.mode === 'closed' ? '这家店已经撤了。' : '这家店住在自家楼里，楼本来就是自家的。'; return plan; }
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) { plan.ok = false; plan.reason = '这家店正在搬，搬完再谈买铺子。'; return plan; }
  plan.monthlyRent = lease.monthlyRent;
  plan.price = Math.round(lease.monthlyRent * 12 * P.buyYearsRent);
  plan.fees = Math.round(plan.price * P.buyFeePct);
  plan.depositBack = lease.depositHeld;
  plan.loanAmount = useMortgage ? Math.round(plan.price * P.mortgageLtvBuy) : 0;
  plan.downPayment = plan.price - plan.loanAmount;
  plan.cashNeeded = plan.downPayment + plan.fees - plan.depositBack;
  plan.monthlyOwnedCost = Math.round(_propArea(store) * P.ownedMonthlyPerSqm);
  plan.monthlySaving = plan.monthlyRent - plan.monthlyOwnedCost;
  plan.paybackYears = plan.monthlySaving > 0 ? Math.round(plan.price / (plan.monthlySaving * 12) * 10) / 10 : null;
  if (useMortgage) {
    var r = P.mortgageRateBuy / 12, n = P.mortgageTermMonths;
    plan.monthlyPayment = Math.round(plan.loanAmount * r / (1 - Math.pow(1 + r, -n)));
    plan.rate = P.mortgageRateBuy; plan.termMonths = n;
  } else { plan.monthlyPayment = 0; plan.rate = 0; plan.termMonths = 0; }
  plan.cash = _propCash();
  plan.cashAfter = plan.cash - plan.cashNeeded;
  if (plan.cash < plan.downPayment + plan.fees) {
    plan.ok = false;
    plan.reason = '买下这间铺子要先付 ' + _propMoney(plan.downPayment + plan.fees) +
      (useMortgage ? '（首付加税费，余下贷款）' : '（全款加税费）') +
      '，账上现金只有 ' + _propMoney(plan.cash) + '，还差 ' + _propMoney(plan.downPayment + plan.fees - plan.cash) + '。';
  }
  return plan;
}
function _propNewMortgage(kind, refId, amount, rate, day) {
  var P = PROPERTY_PARAMS;
  var r = rate / 12, n = P.mortgageTermMonths;
  var st = propState();
  var m = {
    id: 'mtg-' + (++st.seq), kind: kind, refId: refId,
    principal: amount, balance: amount, rate: rate, termMonths: n,
    monthlyPayment: Math.round(amount * r / (1 - Math.pow(1 + r, -n))),
    startDay: day, nextDueDay: day + 30, missed: 0, arrears: 0, paidTotal: 0, status: '还款中',
  };
  st.mortgages.push(m);
  return m;
}
function _propMortgageOf(kind, refId) {
  var st = _propPeekState();
  if (!st || !Array.isArray(st.mortgages)) return null;
  for (var i = 0; i < st.mortgages.length; i++) {
    var m = st.mortgages[i];
    if (m && m.kind === kind && String(m.refId) === String(refId) && m.status === '还款中') return m;
  }
  return null;
}
/* v2.66 大事拦截扩围：买铺子、拿地盖楼这类大笔投入满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _propFounderGate(kind, amountYuan, opts, what) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = kind;
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
    return null;
  }
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (!fn) return null;
  var g = null;
  try { g = fn(_kind, _amt, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: _kind,
      amountYuan: _amt,
      reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
function propBuyStore(storeOrId, opts) {
  var plan = propBuyPlan(storeOrId, opts);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var day = plan.day;
  var _fgBuy = _propFounderGate('invest', plan.price + plan.fees, opts, '买下这间铺子');
  if (_fgBuy) { _fgBuy.plan = plan; return _fgBuy; }
  if (!_propSpend(plan.downPayment + plan.fees, '买下' + (store.name || '门店') + '物业（首付+税费）', 'capex', { type: 'store', id: store.id })) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '买房钱没能付出去，铺子先没买成。', plan: plan };
  }
  if (plan.depositBack > 0) _propEarn(plan.depositBack, (store.name || '门店') + '押金退回（铺子已买下）', 'misc', { type: 'store', id: store.id });
  var mortgage = null;
  if (plan.loanAmount > 0) {
    mortgage = _propNewMortgage('store', store.id, plan.loanAmount, PROPERTY_PARAMS.mortgageRateBuy, day);
    /* 贷款直接付给房东、没进公司现金，但债务是公司的，进债务总额 */
    try { if (GAME.state.money) GAME.state.money.loan = (GAME.state.money.loan || 0) + plan.loanAmount; } catch (e) {}
  }
  var p = _propMaterialize(store);
  p.mode = 'owned';
  p.owned = { price: plan.price, boughtDay: day, fees: plan.fees };
  p.depositHeld = 0;
  p.talk = null;
  p.freeDaysLeft = 0;
  store.lease = '自有物业';
  var note = (store.name || '这家店') + '的铺子买下来了：总价 ' + _propMoney(plan.price) +
    (mortgage ? '，首付 ' + _propMoney(plan.downPayment) + '、贷款 ' + _propMoney(plan.loanAmount) +
      '（每月还 ' + _propMoney(mortgage.monthlyPayment) + '）' : '，全款付清') +
    '。以后不用交租，每月只交物业费和房产税 ' + _propMoney(plan.monthlyOwnedCost) +
    '，比原来月租省 ' + _propMoney(plan.monthlySaving) + '；钱压在房子里，急用时可以抵押。';
  _propLog('buyStore', store, note);
  _propFeed(note);
  try { if (typeof histRecord === 'function') histRecord('投资', '买下' + (store.name || '门店') + '物业', note, plan.price); } catch (e) {}
  _propEmit('propBuyStore', store);
  return { ok: true, plan: plan, mortgage: mortgage, lease: propLeaseOf(store), note: note };
}
/* 已持有的物业（门店铺子或自建地产）再抵押借一笔周转钱 */
function propMortgagePlan(kind, refId) {
  var P = PROPERTY_PARAMS, day = propDay();
  var plan = { ok: true, reason: '', kind: kind, refId: refId, day: day };
  var value = 0, label = '';
  if (kind === 'store') {
    var store = _propResolveStore(refId);
    if (!store) { plan.ok = false; plan.reason = '没找到这家店。'; return plan; }
    if (propLeaseOf(store).mode !== 'owned') { plan.ok = false; plan.reason = '这家店的铺子还不是自家的，抵押不了。'; return plan; }
    value = _propOwnedValue(store, day); label = (store.name || '门店') + '物业';
  } else if (kind === 'project') {
    var proj = _propProjectById(refId);
    if (!proj) { plan.ok = false; plan.reason = '没找到这个地产项目。'; return plan; }
    if (proj.status !== '招商收租') { plan.ok = false; plan.reason = '这个项目还没建成收租，银行不认，建成再抵押。'; return plan; }
    value = _propProjectValue(proj, day); label = proj.name;
  } else { plan.ok = false; plan.reason = '只能抵押自家门店物业或自建地产。'; return plan; }
  if (_propMortgageOf(kind, refId)) { plan.ok = false; plan.reason = label + '已经抵押着一笔贷款了，还清再说。'; return plan; }
  plan.label = label;
  plan.value = value;
  plan.loanAmount = Math.round(value * P.mortgageLtvRefi);
  plan.rate = P.mortgageRateRefi;
  var r = plan.rate / 12, n = P.mortgageTermMonths;
  plan.monthlyPayment = Math.round(plan.loanAmount * r / (1 - Math.pow(1 + r, -n)));
  plan.termMonths = n;
  return plan;
}
function propMortgageAsset(kind, refId) {
  var plan = propMortgagePlan(kind, refId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var m = _propNewMortgage(kind, refId, plan.loanAmount, plan.rate, plan.day);
  _propEarn(plan.loanAmount, plan.label + '抵押贷款到账', 'loan_in', { type: 'loan', id: m.id });
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) GAME.state.money.loan = (GAME.state.money.loan || 0) + plan.loanAmount;
  } catch (e) {}
  var note = plan.label + '抵押出 ' + _propMoney(plan.loanAmount) + '（估值 ' + _propMoney(plan.value) +
    '），年利率 ' + (plan.rate * 100).toFixed(1) + '%，每月还 ' + _propMoney(plan.monthlyPayment) + '。';
  _propLog('mortgage', kind === 'store' ? _propResolveStore(refId) : null, note);
  _propFeed(note);
  _propEmit('propMortgage', kind === 'store' ? _propResolveStore(refId) : null);
  return { ok: true, plan: plan, mortgage: m, note: note };
}
/* 卖掉门店物业再租回来：售价扣费用、先还抵押贷款、再交新押金，剩下的进账 */
function propSellStorePlan(storeOrId) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店。', day: day };
  var lease = propLeaseOf(store);
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day };
  if (lease.mode !== 'owned') { plan.ok = false; plan.reason = '这家店的铺子不是自家的，没得卖。'; return plan; }
  plan.value = _propOwnedValue(store, day);
  plan.boughtPrice = lease.owned ? lease.owned.price : 0;
  plan.fees = Math.round(plan.value * P.sellFeePct);
  var m = _propMortgageOf('store', store.id);
  plan.mortgageBalance = m ? Math.round(m.balance) : 0;
  plan.newRentPerSqm = P.baseRentPerSqm;
  plan.newMonthlyRent = Math.round(_propArea(store) * P.baseRentPerSqm);
  plan.newDeposit = Math.round(plan.newMonthlyRent * P.depositMonths);
  plan.netProceeds = plan.value - plan.fees - plan.mortgageBalance - plan.newDeposit;
  if (plan.netProceeds < 0 && _propCash() < -plan.netProceeds) {
    plan.ok = false;
    plan.reason = '卖掉还要倒贴 ' + _propMoney(-plan.netProceeds) + '（还贷款加新押金），账上现金不够，先别卖。';
  }
  return plan;
}
function propSellStore(storeOrId) {
  var plan = propSellStorePlan(storeOrId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var day = plan.day;
  var m = _propMortgageOf('store', store.id);
  if (plan.netProceeds >= 0) {
    _propEarn(plan.netProceeds, '卖掉' + (store.name || '门店') + '物业（扣费用、还贷款、交新押金后）', 'misc', { type: 'store', id: store.id });
  } else if (!_propSpend(-plan.netProceeds, '卖掉' + (store.name || '门店') + '物业倒贴（还贷款+新押金）', 'misc', { type: 'store', id: store.id })) {
    return { ok: false, reason: '这笔钱付不出去，铺子先没卖。', plan: plan };
  }
  if (m) {
    m.status = '已还清'; m.balance = 0; m.arrears = 0;
    try { if (GAME.state.money) GAME.state.money.loan = Math.max(0, (GAME.state.money.loan || 0) - plan.mortgageBalance); } catch (e) {}
  }
  var p = _propMaterialize(store);
  p.mode = 'lease';
  p.owned = null;
  p.rentPerSqm = plan.newRentPerSqm;
  p.depositHeld = plan.newDeposit;
  p.signedDay = day;
  p.termYears = 3;
  p.escPct = 0.03;
  p.endDay = day + 3 * 365;
  p.lastEscDay = day;
  p.expiryWarnedFor = null;
  store.lease = _propISODate(p.endDay) + ' 到期';
  var note = (store.name || '这家店') + '的铺子卖了 ' + _propMoney(plan.value) +
    '（当初 ' + _propMoney(plan.boughtPrice) + ' 买的），扣费用' +
    (plan.mortgageBalance ? '、还清贷款 ' + _propMoney(plan.mortgageBalance) : '') +
    '、交回新押金后' + (plan.netProceeds >= 0 ? '到手 ' + _propMoney(plan.netProceeds) : '倒贴 ' + _propMoney(-plan.netProceeds)) +
    '。店还开在原地，改回交租，月租 ' + _propMoney(plan.newMonthlyRent) + '。';
  _propLog('sellStore', store, note);
  _propFeed(note);
  _propEmit('propSellStore', store);
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}

/* ================= 商业综合体招商：保底 + 分成，客流换租金 ================= */
function propMallOffers(storeOrId) {
  var store = _propResolveStore(storeOrId);
  if (!store) return [];
  var P = PROPERTY_PARAMS;
  var area = _propArea(store);
  return P.malls.map(function (m) {
    var talk = _propMallTalk(store, m.key);
    var sharePct = Math.max(0.03, m.sharePct - (talk ? talk.shareCut : 0));
    var traffic = m.traffic + (talk && talk.positionUp ? P.mallPositionTrafficAdd : 0);
    var entryFee = m.entryFee + (talk && talk.positionUp ? P.mallPositionFeeAdd : 0);
    var baseMonthly = Math.round(area * m.basePerSqm);
    return {
      id: m.key, name: store.city + '·' + m.name, city: store.city,
      basePerSqm: m.basePerSqm, baseMonthly: baseMonthly,
      sharePct: Math.round(sharePct * 1000) / 1000, shareCut: talk ? talk.shareCut : 0,
      traffic: Math.round(traffic * 100) / 100, positionUp: !!(talk && talk.positionUp),
      entryFee: entryFee, deposit: Math.round(baseMonthly * P.mallDepositMonths),
      freeMonths: talk ? talk.freeMonths : 0,
      termYears: P.mallTermYears, escPct: P.mallEscPct,
      /* 按这家店现在一天的营业额估分成，帮老板算总租金 */
      estShareMonthly: Math.round(Math.max(0, _propNum(store.revenue, 0)) * sharePct * 30),
      leversUsed: talk ? talk.levers.slice() : [],
    };
  });
}
function _propMallTalk(store, mallKey) {
  var st = _propPeekState();
  if (!st || !st.mallTalks) return null;
  return st.mallTalks[store.id + ':' + mallKey] || null;
}
/* 跟综合体招商部谈一处：分成点数、免租期、铺位位置，每处只能谈一次，
 * 谈不谈得下来看这家店的招牌硬不硬（评分、健康）。谈判不花钱。 */
function propMallNegotiate(storeOrId, mallKey, lever) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS;
  if (!store) return { ok: false, reason: '没找到这家店。' };
  var mall = null;
  P.malls.forEach(function (m) { if (m.key === mallKey) mall = m; });
  if (!mall) return { ok: false, reason: '没找到这家综合体。' };
  if (['share', 'free', 'position'].indexOf(lever) < 0) return { ok: false, reason: '能谈的就三处：分成点数、免租期、铺位位置。' };
  var lease = propLeaseOf(store);
  if (lease.mode === 'mall' && lease.mall && lease.mall.key === mallKey) {
    return { ok: false, reason: '这家店已经在这家综合体里了，续约时再谈条件。' };
  }
  var st = propState();
  var key = store.id + ':' + mallKey;
  var talk = st.mallTalks[key] || (st.mallTalks[key] = { shareCut: 0, freeMonths: 0, positionUp: false, levers: [] });
  if (talk.levers.indexOf(lever) >= 0) return { ok: false, reason: '这一处已经谈过了，招商部说就这个条件。', talk: talk };
  talk.levers.push(lever);
  var name = store.city + '·' + mall.name;
  var note, won = false;
  if (lever === 'share') {
    var rating = _propNum(store.rating, 0);
    talk.shareCut = rating >= 4.5 ? P.mallShareCutStrong : rating >= 4.2 ? P.mallShareCutOk : 0;
    won = talk.shareCut > 0;
    note = won
      ? name + '招商部松口了：看在' + (store.name || '这家店') + '招牌硬，分成降 ' + Math.round(talk.shareCut * 100) + ' 个点，到 ' + Math.round((mall.sharePct - talk.shareCut) * 100) + '%。'
      : name + '招商部没松口：分成还是 ' + Math.round(mall.sharePct * 100) + '%，说等店里评分再高些，续约时好谈。';
  } else if (lever === 'free') {
    talk.freeMonths = _propNum(store.health, 0) >= P.mallFreeHealth ? 1 : 0;
    won = talk.freeMonths > 0;
    note = won
      ? name + '答应免 1 个月保底租金，装修期不用白交钱。'
      : name + '不肯免租，说铺位抢手，免租只给排队进场的大牌子。';
  } else {
    talk.positionUp = true;
    won = true;
    note = name + '把主入口旁边的铺位留出来了：客人一进门就看得见，入场费多 ' + _propMoney(P.mallPositionFeeAdd) + '。';
  }
  _propLog('mallNegotiate', store, note);
  _propEmit('propMallNegotiate', store);
  return { ok: true, won: won, talk: talk, offer: propMallOffers(store).filter(function (o) { return o.id === mallKey; })[0], note: note };
}
function propMallEnterPlan(storeOrId, mallKey) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店。', day: day };
  var lease = propLeaseOf(store);
  var offer = propMallOffers(store).filter(function (o) { return o.id === mallKey; })[0] || null;
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day, offer: offer };
  if (!offer) { plan.ok = false; plan.reason = '没找到这家综合体。'; return plan; }
  if (lease.mode === 'owned') { plan.ok = false; plan.reason = '这家店的铺子是自家的，进综合体等于把自家房子空着；真要走先把物业卖掉。'; return plan; }
  if (lease.mode === 'mall') { plan.ok = false; plan.reason = '这家店已经在' + (lease.mall ? lease.mall.name : '综合体') + '里了，先在那儿站稳；续约到期前跟招商部谈。'; return plan; }
  if (lease.mode === 'closed') { plan.ok = false; plan.reason = '这家店已经撤了。'; return plan; }
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) { plan.ok = false; plan.reason = '这家店正在搬，搬完再说。'; return plan; }
  if (store.status === '装修中' || store.designProject) { plan.ok = false; plan.reason = '这家店正在施工，先等完工重新开业。'; return plan; }
  plan.entryFee = offer.entryFee;
  plan.deposit = offer.deposit;
  plan.oldDepositBack = lease.depositHeld;
  plan.netCash = plan.entryFee + plan.deposit - plan.oldDepositBack;
  plan.closedDays = P.mallMoveClosedDays;
  plan.reopenDay = day + P.mallMoveClosedDays;
  plan.cash = _propCash();
  plan.cashAfter = plan.cash - plan.netCash;
  if (plan.cash < plan.entryFee + plan.deposit) {
    plan.ok = false;
    plan.reason = '进' + offer.name + '要先付入场费 ' + _propMoney(plan.entryFee) + ' 和押金 ' + _propMoney(plan.deposit) +
      '，账上现金只有 ' + _propMoney(plan.cash) + '，旧铺押金要搬完才退。';
  }
  return plan;
}
function propMallEnter(storeOrId, mallKey) {
  var plan = propMallEnterPlan(storeOrId, mallKey);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = plan.day, offer = plan.offer;
  if (!_propSpend(plan.entryFee + plan.deposit, (store.name || '门店') + '进驻' + offer.name + '（入场费+押金）', 'capex', { type: 'store', id: store.id })) {
    return { ok: false, reason: '入场费没能付出去，先没进。', plan: plan };
  }
  if (plan.oldDepositBack > 0) _propEarn(plan.oldDepositBack, (store.name || '门店') + '旧铺押金退回', 'misc', { type: 'store', id: store.id });
  _propClearSelfTenant(store);
  var p = _propMaterialize(store);
  p.mode = 'mall';
  p.selfDev = null;
  p.mallTalk = null;
  p.mallRenewalPending = null;
  p.mall = {
    key: offer.id, name: offer.name, basePerSqm: offer.basePerSqm,
    sharePct: offer.sharePct, traffic: offer.traffic, entryFee: offer.entryFee,
    positionUp: !!offer.positionUp,
  };
  p.rentPerSqm = offer.basePerSqm;
  p.depositHeld = plan.deposit;
  p.signedDay = day;
  p.termYears = P.mallTermYears;
  p.escPct = P.mallEscPct;
  p.endDay = day + P.mallTermYears * 365;
  p.lastEscDay = day;
  p.expiryWarnedFor = null;
  p.freeDaysLeft = (p.freeDaysLeft || 0) + offer.freeMonths * 30;
  p.talk = null;
  p.relocatingUntil = plan.reopenDay;
  p.dipUntil = null;
  store.zone = offer.name;
  store.status = '装修中';
  store.lease = _propISODate(p.endDay) + ' 到期';
  var note = (store.name || '这家店') + '进驻' + offer.name + '了：入场费 ' + _propMoney(plan.entryFee) +
    '、押金 ' + _propMoney(plan.deposit) + '，关门搬入 ' + plan.closedDays + ' 天，' + _propDate(plan.reopenDay) +
    '重新开业。租金保底 ' + _propMoney(offer.baseMonthly) + '/月，另按营业额 ' + Math.round(offer.sharePct * 100) +
    '% 分成；综合体人流旺，来客约多 ' + Math.round((offer.traffic - 1) * 100) + '%。';
  _propLog('mallEnter', store, note);
  _propFeed(note);
  _propEmit('propMallEnter', store);
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}

/* ================= v2.41 综合体续约谈判 / 谈崩撤店 =================
 * 合同到期前半年内可跟招商部谈：保底租金涨多少、分成加几个点、
 * 免几个月保底、铺位留主入口还是让到侧边、续几年。三轮谈不拢算谈崩：
 * 接受招商部的价、搬去街铺、或撤店（押金扣清场费后退回）。
 * 签了续约先记着，旧合同到期次日才按新条件交租，不提前涨。 */
function _propMallPositionUp(lease) {
  if (!lease || !lease.mall) return false;
  if (typeof lease.mall.positionUp === 'boolean') return lease.mall.positionUp;
  /* 旧档没记铺位：来客比这家综合体寻常铺位高一截，就是主入口铺位 */
  var def = null;
  PROPERTY_PARAMS.malls.forEach(function (m) { if (m.key === lease.mall.key) def = m; });
  return !!(def && _propNum(lease.mall.traffic, 1) > def.traffic + 0.01);
}
function _propMallBaseTraffic(lease) {
  var t = _propNum(lease && lease.mall && lease.mall.traffic, 1);
  return Math.round((t - (_propMallPositionUp(lease) ? PROPERTY_PARAMS.mallPositionTrafficAdd : 0)) * 100) / 100;
}
function _propMallRenewFreeMax(store, termYears) {
  var P = PROPERTY_PARAMS;
  return (_propNum(store.health, 0) >= P.mallRenewFreeHealth ? 1 : 0) + (termYears >= 5 ? 1 : 0);
}
function _propMallTermsText(terms) {
  var pos = terms.position === 'main' ? '换到主入口铺位'
    : terms.position === 'side' ? '让到侧边铺位' : '铺位不动';
  return '保底租金' + _propPctText(terms.basePct) + '、分成' +
    (terms.shareDelta > 0 ? '加 ' + Math.round(terms.shareDelta * 1000) / 10 + ' 个点'
      : terms.shareDelta < 0 ? '降 ' + Math.abs(Math.round(terms.shareDelta * 1000) / 10) + ' 个点' : '不变') +
    '、免 ' + terms.freeMonths + ' 个月保底、' + pos + '、续 ' + terms.termYears + ' 年';
}
function propMallRenewStart(storeOrId) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  var lease = propLeaseOf(store);
  if (lease.mode !== 'mall') return { ok: false, reason: '这家店不在综合体里，续约谈判是跟综合体招商部谈的。' };
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) return { ok: false, reason: '这家店正在搬入，搬完安顿下来再谈续约。' };
  if (lease.mallRenewalPending) {
    return { ok: false, reason: '续约已经签了，' + _propDate(lease.mallRenewalPending.effectiveDay) + '起按新条件交租，不用再谈。' };
  }
  var talk = lease.mallTalk;
  if (talk && talk.status === 'talking' && day <= talk.expiresDay) {
    return { ok: true, talk: talk, resumed: true, note: '招商部上次开口：' + _propMallTermsText(talk.counter) + '，谈到第 ' + (talk.rounds + 1) + ' 轮了。' };
  }
  if (talk && talk.status === 'broken' && day < talk.cooldownUntil) {
    return { ok: false, reason: '上次跟招商部谈崩了，' + _propDate(talk.cooldownUntil) + '之后再谈；等不及就接受他们的价，或者搬走、撤店。', talk: talk };
  }
  if (lease.endDay != null && lease.endDay - day > P.mallRenewWindowDays) {
    return { ok: false, reason: '合同' + _propDate(lease.endDay) + '才到期，还剩 ' + (lease.endDay - day) + ' 天，招商部说提前半年再谈续约。' };
  }
  var p = _propMaterialize(store);
  var rating = _propNum(store.rating, 4.3);
  var wobble = (_propHash01('mall-renew-' + store.id + '-' + Math.floor(day / 180)) - 0.5) * 0.02;
  var askBase = Math.round(_propClamp(P.mallRenewAskBase + (rating - 4.3) * P.askRatingK + wobble, 0.03, 0.15) * 1000) / 1000;
  var askShare = rating >= 4.5 ? P.mallRenewShareAskStrong : P.mallRenewShareAsk;
  var floorBase = _propFloorPct(store, askBase);
  var counter = { basePct: askBase, shareDelta: askShare, freeMonths: 0, position: 'keep', termYears: 3 };
  p.mallTalk = {
    status: 'talking', askBasePct: askBase, floorBasePct: floorBase,
    askShareDelta: askShare, floorShareDelta: askShare / 2,
    positionUpNow: _propMallPositionUp(lease),
    counter: counter, rounds: 0, startedDay: day, expiresDay: day + P.talkExpireDays,
    agreed: null, cooldownUntil: null, history: [],
  };
  var note = (lease.mall.name || '综合体') + '招商部开口了：续约' + _propMallTermsText(counter) +
    '。合同' + _propDate(lease.endDay) + '到期，谈不拢可以搬走或撤店。';
  _propLog('mallRenewStart', store, note);
  _propEmit('propMallRenewStart', store);
  return { ok: true, talk: p.mallTalk, note: note };
}
/* 还一轮价：offer = {basePct, shareDelta, freeMonths, position, termYears}。
 * 够到招商部底线就谈成；不够他们往下让一截；三轮谈不拢算谈崩。 */
function propMallRenewOffer(storeOrId, offer) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  offer = offer || {};
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  var lease = propLeaseOf(store);
  var talk = lease.mallTalk;
  if (!talk || talk.status !== 'talking') return { ok: false, reason: '还没跟招商部谈起来，先约他们谈续约。' };
  if (day > talk.expiresDay) {
    _propMaterialize(store).mallTalk = null;
    return { ok: false, reason: '这轮谈判拖太久，招商部不认账了，重新约他们谈吧。' };
  }
  var terms = {
    basePct: Math.round(_propClamp(_propNum(offer.basePct, 0), -0.1, 0.3) * 1000) / 1000,
    shareDelta: Math.round(_propClamp(_propNum(offer.shareDelta, 0), -0.05, 0.1) * 1000) / 1000,
    freeMonths: Math.max(0, Math.min(3, Math.floor(_propNum(offer.freeMonths, 0)))),
    position: ['keep', 'main', 'side'].indexOf(offer.position) >= 0 ? offer.position : 'keep',
    termYears: P.mallRenewTermYears.indexOf(offer.termYears) >= 0 ? offer.termYears : 3,
  };
  var p = _propMaterialize(store);
  talk = p.mallTalk;
  talk.rounds++;
  talk.history.push({ day: day, offer: terms });
  var givingUpMain = talk.positionUpNow && terms.position === 'side';
  var floorBase = talk.floorBasePct - (givingUpMain ? P.mallRenewSideBaseCut : 0);
  var floorShare = talk.floorShareDelta - (givingUpMain ? P.mallRenewSideShareCut : 0);
  var freeMax = _propMallRenewFreeMax(store, terms.termYears);
  var keepMainBlocked = talk.positionUpNow && terms.position !== 'side' &&
    _propNum(store.rating, 0) < P.mallRenewKeepMainRating;
  var okBase = terms.basePct >= floorBase;
  var okShare = terms.shareDelta >= floorShare;
  var okFree = terms.freeMonths <= freeMax;
  if (okBase && okShare && okFree && !keepMainBlocked) {
    talk.status = 'agreed';
    talk.agreed = terms;
    var note = '谈成了：' + (store.name || '这家店') + '在' + (lease.mall.name || '综合体') +
      '续约，' + _propMallTermsText(terms) + '。把押金差额补齐就能签，旧合同到期后按新条件交租。';
    _propLog('mallRenewAgreed', store, note);
    _propFeed(note);
    _propEmit('propMallRenewAgreed', store);
    return { ok: true, agreed: true, talk: talk, agreedTerms: terms, note: note };
  }
  if (talk.rounds >= P.talkMaxRounds) {
    talk.status = 'broken';
    talk.counter = { basePct: talk.askBasePct, shareDelta: talk.askShareDelta, freeMonths: 0, position: 'keep', termYears: terms.termYears };
    talk.cooldownUntil = day + P.talkCooldownDays;
    var note2 = '谈崩了：' + (lease.mall.name || '综合体') + '招商部咬死' + _propMallTermsText(talk.counter) +
      '。要么接受他们的价，要么搬去街铺，要么撤店，要么等 ' + P.talkCooldownDays + ' 天再谈。';
    _propLog('mallRenewBroken', store, note2);
    _propFeed(note2);
    _propEmit('propMallRenewBroken', store);
    return { ok: true, agreed: false, broken: true, talk: talk, note: note2 };
  }
  var counter = {
    basePct: okBase ? terms.basePct
      : Math.round((floorBase + (talk.counter.basePct - floorBase) * 0.45) * 1000) / 1000,
    shareDelta: okShare ? terms.shareDelta
      : Math.round((floorShare + (talk.counter.shareDelta - floorShare) * 0.45) * 1000) / 1000,
    freeMonths: okFree ? terms.freeMonths : freeMax,
    position: keepMainBlocked ? 'side' : terms.position,
    termYears: terms.termYears,
  };
  talk.counter = counter;
  var why = keepMainBlocked
    ? '主入口铺位抢手，招商部说这家店招牌还不够硬，要么让到侧边铺位，要么保底多涨些。'
    : '招商部让了一步。';
  var note3 = why + '他们说：' + _propMallTermsText(counter) + '就能签。还能再还 ' +
    (P.talkMaxRounds - talk.rounds) + ' 轮。';
  _propLog('mallRenewCounter', store, note3);
  _propEmit('propMallRenewCounter', store);
  return { ok: true, agreed: false, broken: false, talk: talk, counter: counter, note: note3 };
}
function propMallRenewAccept(storeOrId) {
  var store = _propResolveStore(storeOrId);
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。' };
  var lease = propLeaseOf(store);
  var talk = lease.mallTalk;
  if (!talk || (talk.status !== 'talking' && talk.status !== 'broken')) {
    return { ok: false, reason: '招商部还没报价，先约他们谈续约。' };
  }
  var p = _propMaterialize(store);
  p.mallTalk.status = 'agreed';
  p.mallTalk.agreed = p.mallTalk.counter;
  var note = '接受招商部的价：' + (store.name || '这家店') + '续约' + _propMallTermsText(p.mallTalk.agreed) + '，补齐押金就能签。';
  _propLog('mallRenewAccept', store, note);
  _propEmit('propMallRenewAccept', store);
  return { ok: true, agreed: true, talk: p.mallTalk, agreedTerms: p.mallTalk.agreed, note: note };
}
function propMallRenewSignPlan(storeOrId) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店。', day: day };
  var lease = propLeaseOf(store);
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day };
  if (lease.mode !== 'mall') { plan.ok = false; plan.reason = '这家店不在综合体里。'; return plan; }
  var terms = lease.mallTalk && lease.mallTalk.status === 'agreed' ? lease.mallTalk.agreed : null;
  if (!terms) { plan.ok = false; plan.reason = '先跟招商部把续约条件谈妥，再签。'; return plan; }
  plan.terms = terms;
  plan.newBasePerSqm = _propR2(lease.rentPerSqm * (1 + terms.basePct));
  plan.newBaseMonthly = Math.round(_propArea(store) * plan.newBasePerSqm);
  plan.oldBaseMonthly = lease.monthlyRent;
  plan.newSharePct = Math.round(_propClamp(_propNum(lease.mall.sharePct, 0) + terms.shareDelta, 0.03, 0.25) * 1000) / 1000;
  var upNow = _propMallPositionUp(lease);
  plan.positionUpAfter = terms.position === 'main' ? true : terms.position === 'side' ? false : upNow;
  plan.positionFee = (plan.positionUpAfter && !upNow) ? P.mallPositionFeeAdd : 0;
  plan.newTraffic = Math.round((_propMallBaseTraffic(lease) +
    (plan.positionUpAfter ? P.mallPositionTrafficAdd : 0)) * 100) / 100;
  plan.depositDue = Math.round(plan.newBaseMonthly * P.mallDepositMonths);
  plan.depositHeld = lease.depositHeld;
  plan.depositTopUp = Math.max(0, plan.depositDue - lease.depositHeld);
  plan.depositBack = Math.max(0, lease.depositHeld - plan.depositDue);
  plan.freeMonths = terms.freeMonths;
  plan.freeDays = terms.freeMonths * 30;
  plan.freeValue = Math.round(plan.newBaseMonthly * terms.freeMonths);
  plan.effectiveDay = (lease.endDay != null && lease.endDay >= day) ? lease.endDay + 1 : day;
  plan.newEndDay = Math.max(lease.endDay || day, day) + terms.termYears * 365;
  plan.cash = _propCash();
  plan.cashNeeded = plan.depositTopUp + plan.positionFee - plan.depositBack;
  plan.cashAfter = plan.cash - plan.cashNeeded;
  if (plan.cash < plan.depositTopUp + plan.positionFee) {
    plan.ok = false;
    plan.reason = '签续约要先付 ' + _propMoney(plan.depositTopUp + plan.positionFee) +
      '（补押金' + (plan.positionFee ? '加主入口位置费' : '') + '），账上现金只有 ' + _propMoney(plan.cash) + '。';
  }
  return plan;
}
function _propApplyMallRenewal(store, pending, day) {
  var p = _propMaterialize(store);
  p.mode = 'mall';
  p.rentPerSqm = pending.newBasePerSqm;
  if (p.mall) {
    p.mall.basePerSqm = pending.newBasePerSqm;
    p.mall.sharePct = pending.newSharePct;
    p.mall.traffic = pending.newTraffic;
    p.mall.positionUp = pending.positionUpAfter;
  }
  p.freeDaysLeft = Math.max(0, Math.floor(_propNum(p.freeDaysLeft, 0))) + pending.freeDays;
  p.signedDay = pending.effectiveDay;
  p.termYears = pending.termYears;
  p.escPct = PROPERTY_PARAMS.mallEscPct;
  p.endDay = pending.newEndDay;
  p.lastEscDay = pending.effectiveDay;
  p.expiryWarnedFor = null;
  p.mallRenewalPending = null;
  p.mallTalk = null;
  store.lease = _propISODate(pending.newEndDay) + ' 到期';
  var note = (store.name || '这家店') + '在' + (p.mall ? p.mall.name : '综合体') +
    '的续约生效了：保底 ' + _propMoney(Math.round(_propArea(store) * pending.newBasePerSqm)) +
    '/月、分成 ' + Math.round(pending.newSharePct * 1000) / 10 + '%' +
    (pending.freeDays ? '，先免 ' + Math.round(pending.freeDays / 30) + ' 个月保底' : '') +
    '，合同到' + _propDate(pending.newEndDay) + '。';
  _propLog('mallRenewEffective', store, note);
  _propFeed(note);
  _propEmit('propMallRenewEffective', store);
  return note;
}
function propMallRenewSign(storeOrId) {
  var plan = propMallRenewSignPlan(storeOrId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var day = plan.day;
  var upfront = plan.depositTopUp + plan.positionFee;
  if (upfront > 0 && !_propSpend(upfront, (store.name || '门店') + '综合体续约补押金' +
      (plan.positionFee ? '+主入口位置费' : ''), 'misc', { type: 'store', id: store.id })) {
    return { ok: false, reason: '押金没能付出去，续约先没签。', plan: plan };
  }
  if (plan.depositBack > 0) _propEarn(plan.depositBack, (store.name || '门店') + '综合体续约退押金差额', 'misc', { type: 'store', id: store.id });
  var p = _propMaterialize(store);
  p.depositHeld = plan.depositDue;
  var pending = {
    effectiveDay: plan.effectiveDay, newEndDay: plan.newEndDay, termYears: plan.terms.termYears,
    newBasePerSqm: plan.newBasePerSqm, newSharePct: plan.newSharePct,
    newTraffic: plan.newTraffic, positionUpAfter: plan.positionUpAfter,
    freeDays: plan.freeDays, signedDay: day,
  };
  p.mallTalk = null;
  var note;
  if (plan.effectiveDay <= day) {
    note = _propApplyMallRenewal(store, pending, day);
  } else {
    p.mallRenewalPending = pending;
    note = (store.name || '这家店') + '续约签了：' + _propMallTermsText(plan.terms) +
      '。押金已补齐到 ' + _propMoney(plan.depositDue) + '，旧合同到期前照旧交租，' +
      _propDate(plan.effectiveDay) + '起按新条件交，合同延到' + _propDate(plan.newEndDay) + '。';
    _propLog('mallRenewSign', store, note);
    _propFeed(note);
    _propEmit('propMallRenewSign', store);
  }
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}
/* 谈崩或到期撤店：押金扣清场费退回；合同没到期又没谈崩硬撤，另扣两个月保底 */
function propMallWithdrawPlan(storeOrId) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店。', day: day };
  var lease = propLeaseOf(store);
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day };
  if (lease.mode !== 'mall') { plan.ok = false; plan.reason = '这家店不在综合体里，撤店是退综合体铺位时办的。'; return plan; }
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) { plan.ok = false; plan.reason = '这家店正在搬入，搬完再说。'; return plan; }
  var broken = !!(lease.mallTalk && lease.mallTalk.status === 'broken');
  var expired = lease.endDay != null && day > lease.endDay;
  plan.broken = broken;
  plan.expired = expired;
  plan.depositHeld = lease.depositHeld;
  plan.clearFee = P.mallWithdrawFee;
  plan.penalty = (!expired && !broken || lease.mallRenewalPending)
    ? Math.round(lease.monthlyRent * P.mallEarlyExitPenaltyMonths) : 0;
  plan.netBack = plan.depositHeld - plan.clearFee - plan.penalty;
  plan.cash = _propCash();
  plan.cashAfter = plan.cash + plan.netBack;
  if (plan.netBack < 0 && plan.cash < -plan.netBack) {
    plan.ok = false;
    plan.reason = '撤店要倒贴 ' + _propMoney(-plan.netBack) + '（清场费' +
      (plan.penalty ? '加提前退租的两个月保底' : '') + '扣完押金还不够），账上现金不够。';
  }
  return plan;
}
function propMallWithdraw(storeOrId) {
  var plan = propMallWithdrawPlan(storeOrId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var mallName = (propLeaseOf(store).mall || {}).name || '综合体';
  if (plan.netBack >= 0) {
    if (plan.netBack > 0) _propEarn(plan.netBack, (store.name || '门店') + '撤出' + mallName + '押金退回（扣清场费' +
      (plan.penalty ? '与提前退租保底' : '') + '）', 'misc', { type: 'store', id: store.id });
  } else if (!_propSpend(-plan.netBack, (store.name || '门店') + '撤出' + mallName + '倒贴（清场费' +
      (plan.penalty ? '+提前退租保底' : '') + '）', 'misc', { type: 'store', id: store.id })) {
    return { ok: false, reason: '这笔钱付不出去，先没撤。', plan: plan };
  }
  var p = _propMaterialize(store);
  p.mode = 'closed';
  p.mall = null;
  p.mallTalk = null;
  p.mallRenewalPending = null;
  p.selfDev = null;
  p.depositHeld = 0;
  p.freeDaysLeft = 0;
  p.escPct = 0;
  p.withdrawnDay = plan.day;
  store.status = '已关店';
  store.lease = '已撤店';
  var note = (store.name || '这家店') + '撤出' + mallName + '了：押金 ' + _propMoney(plan.depositHeld) +
    ' 扣清场费 ' + _propMoney(plan.clearFee) +
    (plan.penalty ? '、提前退租两个月保底 ' + _propMoney(plan.penalty) : '') +
    '，' + (plan.netBack >= 0 ? '退回 ' + _propMoney(plan.netBack) : '倒贴 ' + _propMoney(-plan.netBack)) +
    '。这家店关了，不再交租。';
  _propLog('mallWithdraw', store, note);
  _propFeed(note);
  _propEmit('propMallWithdraw', store);
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}

/* ================= v2.41 自家店入驻自建地产：免租金，不双计 =================
 * 门店住进自家楼：不交租金、不交押金、不交入场费，只付搬家钱。
 * 账只记一遍：门店这边省下原来要交的租金（日推进退回日结扣的那笔），
 * 地产那边少收这块铺面本可租给外人的租金（外部收租按剩余面积算）。
 * 内部不走现金——左手倒右手不算收入。 */
function _propSelfTenants(proj) {
  return (proj && Array.isArray(proj.selfTenants)) ? proj.selfTenants : [];
}
function _propSelfArea(proj) {
  return _propSelfTenants(proj).reduce(function (n, t) { return n + Math.max(0, _propNum(t && t.area, 0)); }, 0);
}
function _propClearSelfTenant(store) {
  if (!store) return;
  var st = _propPeekState();
  if (!st || !Array.isArray(st.projects)) return;
  st.projects.forEach(function (proj) {
    if (proj && Array.isArray(proj.selfTenants)) {
      proj.selfTenants = proj.selfTenants.filter(function (t) {
        return !(t && String(t.storeId) === String(store.id));
      });
    }
  });
}
function propDevHousePlan(storeOrId, projectId) {
  var store = _propResolveStore(storeOrId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!store) return { ok: false, reason: '没找到这家店。', day: day };
  var lease = propLeaseOf(store);
  var proj = _propProjectById(projectId);
  var plan = { ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day, projectId: projectId };
  if (!proj) { plan.ok = false; plan.reason = '没找到这处自建地产。'; return plan; }
  plan.projectName = proj.name;
  if (lease.mode === 'owned') { plan.ok = false; plan.reason = '这家店的铺子是自家的，搬进自家楼等于把铺子空着；真要走先把物业卖掉。'; return plan; }
  if (lease.mode === 'selfDev') { plan.ok = false; plan.reason = '这家店已经住在自家楼里免租金了。'; return plan; }
  if (lease.mode === 'closed') { plan.ok = false; plan.reason = '这家店已经撤了。'; return plan; }
  if (lease.relocatingUntil != null && day < lease.relocatingUntil) { plan.ok = false; plan.reason = '这家店正在搬，搬完再说。'; return plan; }
  if (store.status === '装修中' || store.designProject) { plan.ok = false; plan.reason = '这家店正在施工，先等完工重新开业。'; return plan; }
  if (proj.status !== '招商收租') { plan.ok = false; plan.reason = proj.name + '还没建成收租，建成了自家店才能搬进去。'; return plan; }
  if (proj.city !== store.city) { plan.ok = false; plan.reason = proj.name + '在' + proj.city + '，这家店在' + store.city + '，搬过去等于换城市开店，先在同城盖楼。'; return plan; }
  var area = _propArea(store);
  var selfArea = _propSelfArea(proj);
  plan.storeArea = area;
  plan.leasableArea = proj.leasableArea || proj.area;
  plan.selfAreaBefore = selfArea;
  plan.freeArea = plan.leasableArea - selfArea;
  if (area > plan.freeArea) {
    plan.ok = false;
    plan.reason = proj.name + '可出租 ' + plan.leasableArea + '㎡，自家店已经占了 ' + selfArea +
      '㎡，剩下 ' + plan.freeArea + '㎡ 放不下这家 ' + area + '㎡ 的店。';
    return plan;
  }
  plan.marketRentMonthly = Math.round(area * P.devRentPerSqm);
  plan.externalNetBefore = _propProjectMonthlyNet(proj, proj.occupancy);
  plan.externalNetAfter = _propProjectMonthlyNetWith(proj, proj.occupancy, selfArea + area);
  plan.forgoneNetMonthly = Math.max(0, plan.externalNetBefore - plan.externalNetAfter);
  plan.savedRentMonthly = lease.mode === 'mall'
    ? lease.monthlyRent + Math.round(Math.max(0, _propNum(store.revenue, 0)) * _propNum(lease.mall && lease.mall.sharePct, 0) * 30)
    : lease.monthlyRent;
  plan.moveFee = P.moveFee;
  plan.depositBack = lease.depositHeld;
  plan.netCash = plan.moveFee - plan.depositBack;
  plan.closedDays = P.devHouseClosedDays;
  plan.reopenDay = day + P.devHouseClosedDays;
  plan.traffic = P.devTraffic[proj.scaleKey] || 1.06;
  plan.cash = _propCash();
  plan.cashAfter = plan.cash - plan.netCash;
  if (plan.cash < plan.moveFee) {
    plan.ok = false;
    plan.reason = '搬进自家楼要先付搬运装修 ' + _propMoney(plan.moveFee) +
      '，账上现金只有 ' + _propMoney(plan.cash) + '，旧押金要搬完才退。';
  }
  return plan;
}
function propDevHouseStore(storeOrId, projectId) {
  var plan = propDevHousePlan(storeOrId, projectId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _propResolveStore(storeOrId);
  var proj = _propProjectById(projectId);
  var day = plan.day;
  if (!_propSpend(plan.moveFee, (store.name || '门店') + '搬入自家楼' + proj.name + '（搬运装修）', 'capex', { type: 'store', id: store.id })) {
    return { ok: false, reason: '搬家钱没能付出去，先没搬。', plan: plan };
  }
  if (plan.depositBack > 0) _propEarn(plan.depositBack, (store.name || '门店') + '旧铺押金退回（搬入自家楼）', 'misc', { type: 'store', id: store.id });
  if (!Array.isArray(proj.selfTenants)) proj.selfTenants = [];
  proj.selfTenants.push({
    storeId: store.id, storeName: store.name || '', area: plan.storeArea,
    sinceDay: day, marketRentMonthly: plan.marketRentMonthly,
  });
  var p = _propMaterialize(store);
  p.mode = 'selfDev';
  p.selfDev = {
    projectId: proj.id, projectName: proj.name, traffic: plan.traffic,
    sinceDay: day, marketRentMonthly: plan.marketRentMonthly,
  };
  p.mall = null;
  p.mallTalk = null;
  p.mallRenewalPending = null;
  p.talk = null;
  p.rentPerSqm = 0;
  p.depositHeld = 0;
  p.signedDay = day;
  p.termYears = null;
  p.escPct = 0;
  p.endDay = null;
  p.lastEscDay = null;
  p.expiryWarnedFor = null;
  p.freeDaysLeft = 0;
  p.relocatingUntil = plan.reopenDay;
  p.dipUntil = null;
  store.zone = proj.zoneName || proj.name;
  store.status = '装修中';
  store.lease = '自家楼里 · 免租金';
  var note = (store.name || '这家店') + '搬进自家楼' + proj.name + '了：免租金、免押金，关门搬入 ' +
    plan.closedDays + ' 天。门店每月省下约 ' + _propMoney(plan.savedRentMonthly) + ' 租金；' +
    '这块铺面若租给外人每月约 ' + _propMoney(plan.marketRentMonthly) + '，地产每月少收约 ' +
    _propMoney(plan.forgoneNetMonthly) + '（扣运营成本后）。自家左手倒右手不算收入，两边只记一遍。';
  _propLog('devHouseStore', store, note);
  _propFeed(note);
  _propEmit('propDevHouseStore', store);
  return { ok: true, plan: plan, lease: propLeaseOf(store), note: note };
}

/* ================= 自建商业地产：拿地 / 建设 / 招商收租 / 空置 ================= */
function _propProjectById(id) {
  var st = _propPeekState();
  if (!st || !Array.isArray(st.projects)) return null;
  for (var i = 0; i < st.projects.length; i++) if (st.projects[i] && String(st.projects[i].id) === String(id)) return st.projects[i];
  return null;
}
/* 外部租户净收租：自家店占的铺面不收租，外部能租的面积相应变少。
 * 没有自家店时与旧口径逐分一致（selfArea=0）。 */
function _propProjectMonthlyNetWith(proj, occupancy, selfArea) {
  var P = PROPERTY_PARAMS;
  var leasable = proj.leasableArea || proj.area;
  var externalArea = Math.max(0, Math.min(leasable * occupancy, leasable - Math.max(0, selfArea || 0)));
  var gross = externalArea * P.devRentPerSqm;
  return Math.round(gross * (1 - P.devOpexRatio));
}
function _propProjectMonthlyNet(proj, occupancy) {
  return _propProjectMonthlyNetWith(proj, occupancy, _propSelfArea(proj));
}
function _propProjectValue(proj, day) {
  var P = PROPERTY_PARAMS;
  if (!proj) return 0;
  if (proj.status !== '招商收租') {
    return Math.round(proj.landCost + (proj.buildPaid || 0) * P.devUnfinishedSellRatio);
  }
  var annualNet = _propProjectMonthlyNet(proj, proj.occupancy) * 12;
  return Math.round(annualNet / P.devCapRate);
}
function propDevPlan(city, area, scaleKey) {
  var P = PROPERTY_PARAMS, day = propDay();
  var scale = P.devScales[scaleKey] || P.devScales.S;
  var areas = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[city]) ? PLAN_CITIES[city] : [];
  var plan = { ok: true, reason: '', day: day, city: city, area: area, scaleKey: P.devScales[scaleKey] ? scaleKey : 'S', scaleName: scale.name, areas: areas.slice() };
  if (!areas.length) { plan.ok = false; plan.reason = '这座城还不在我们的版图打算里。'; return plan; }
  if (!area || areas.indexOf(area) < 0) { plan.ok = false; plan.reason = '先挑一块地（' + areas.join('、') + '）。'; return plan; }
  plan.leasableArea = scale.area;
  plan.buildDays = scale.buildDays;
  plan.landCost = Math.round(scale.area * P.devLandPerSqm);
  plan.buildCost = Math.round(scale.area * P.devBuildPerSqm);
  plan.totalCost = plan.landCost + plan.buildCost;
  plan.firstPayment = plan.landCost + Math.round(plan.buildCost * P.devInstallments[0]);
  plan.occCap = Math.round((P.devOccCapMin + _propHash01('dev-occ-' + city + '-' + area) * (P.devOccCapMax - P.devOccCapMin)) * 100) / 100;
  plan.monthlyNetAtCap = _propProjectMonthlyNet({ area: scale.area }, plan.occCap);
  plan.valueAtCap = Math.round(plan.monthlyNetAtCap * 12 / P.devCapRate);
  plan.cash = _propCash();
  plan.cashAfter = plan.cash - plan.firstPayment;
  if (plan.cash < plan.firstPayment) {
    plan.ok = false;
    plan.reason = '拿这块地加第一笔工程款要 ' + _propMoney(plan.firstPayment) + '，账上现金只有 ' + _propMoney(plan.cash) +
      '，还差 ' + _propMoney(plan.firstPayment - plan.cash) + '。';
  }
  return plan;
}
function propDevStart(city, area, scaleKey, opts) {
  var plan = propDevPlan(city, area, scaleKey);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var _fgDev = _propFounderGate('invest', plan.totalCost, opts, '拿这块地盖楼');
  if (_fgDev) { _fgDev.plan = plan; return _fgDev; }
  var P = PROPERTY_PARAMS, day = plan.day;
  var st = propState();
  var name = city + area + plan.scaleName;
  if (!_propSpend(plan.firstPayment, name + '拿地+第一笔工程款', 'capex', { type: 'property' })) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '拿地钱没能付出去，地先没拿。', plan: plan };
  }
  var proj = {
    id: 'dev-' + (++st.seq), name: name, city: city, zoneName: area, scaleKey: plan.scaleKey,
    leasableArea: plan.leasableArea, area: plan.leasableArea, selfTenants: [],
    landCost: plan.landCost, buildCost: plan.buildCost, buildPaid: Math.round(plan.buildCost * P.devInstallments[0]),
    installmentIdx: 1, status: '建设中', paused: false,
    startDay: day, buildDays: plan.buildDays, progressDays: 0, doneDay: null,
    occupancy: 0, occCap: plan.occCap, lastOccDay: null, lastPromoDay: null,
    rentCollected: 0, soldDay: null,
  };
  st.projects.push(proj);
  var note = name + '拿地开工了：地价 ' + _propMoney(plan.landCost) + '、建设约 ' + _propMoney(plan.buildCost) +
    '（分三笔付），工期约 ' + plan.buildDays + ' 天。建成招商后出租率爬满时，每月净收租约 ' +
    _propMoney(plan.monthlyNetAtCap) + '，整栋估值约 ' + _propMoney(plan.valueAtCap) + '；空置爬不上去，钱就压在楼里。';
  _propLog('devStart', null, note);
  _propFeed(note);
  try { if (typeof histRecord === 'function') histRecord('投资', name + '拿地开工', note, plan.totalCost); } catch (e) {}
  _propEmit('propDevStart', null);
  return { ok: true, plan: plan, project: proj, note: note };
}
/* 招商推广：花钱把出租率往上推一截，90 天只能推一次 */
function propDevPromo(projectId) {
  var proj = _propProjectById(projectId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!proj) return { ok: false, reason: '没找到这个地产项目。' };
  if (proj.status !== '招商收租') return { ok: false, reason: '这个项目还没建成，招商推广等开业再说。' };
  var leasable = proj.leasableArea || proj.area;
  var extCap = Math.min(proj.occCap, leasable > 0 ? Math.max(0, 1 - _propSelfArea(proj) / leasable) : proj.occCap);
  if (proj.occupancy >= extCap) return { ok: false, reason: '这栋楼能租给外人的铺面已经租满了（自家店占的除外），再推广也招不来更多租户。' };
  if (proj.lastPromoDay != null && day - proj.lastPromoDay < P.devPromoCooldownDays) {
    return { ok: false, reason: '上次招商推广才过 ' + (day - proj.lastPromoDay) + ' 天，过 ' + P.devPromoCooldownDays + ' 天再推下一轮。' };
  }
  if (!_propSpend(P.devPromoCost, proj.name + '招商推广', 'misc', { type: 'property', id: proj.id })) {
    return { ok: false, reason: '招商推广要 ' + _propMoney(P.devPromoCost) + '，账上现金不够。' };
  }
  proj.occupancy = Math.min(extCap, Math.round((proj.occupancy + P.devPromoOccAdd) * 1000) / 1000);
  proj.lastPromoDay = day;
  var note = proj.name + '做了一轮招商推广，花了 ' + _propMoney(P.devPromoCost) + '，出租率涨到 ' +
    Math.round(proj.occupancy * 100) + '%，每月净收租约 ' + _propMoney(_propProjectMonthlyNet(proj, proj.occupancy)) + '。';
  _propLog('devPromo', null, note);
  _propFeed(note);
  _propEmit('propDevPromo', null);
  return { ok: true, project: proj, note: note };
}
function propDevSellPlan(projectId) {
  var proj = _propProjectById(projectId);
  var P = PROPERTY_PARAMS, day = propDay();
  if (!proj) return { ok: false, reason: '没找到这个地产项目。', day: day };
  var plan = { ok: true, reason: '', projectId: proj.id, name: proj.name, day: day, status: proj.status };
  if (_propSelfTenants(proj).length) {
    plan.ok = false;
    plan.reason = '自家店还住在这栋楼里（' +
      _propSelfTenants(proj).map(function (t) { return t.storeName || '门店'; }).join('、') +
      '），先把店搬出去再卖楼，免得自家店没地方开。';
    return plan;
  }
  plan.value = _propProjectValue(proj, day);
  plan.fees = Math.round(plan.value * P.devSellFeePct);
  var m = _propMortgageOf('project', proj.id);
  plan.mortgageBalance = m ? Math.round(m.balance) : 0;
  plan.netProceeds = plan.value - plan.fees - plan.mortgageBalance;
  plan.invested = proj.landCost + (proj.buildPaid || 0);
  if (plan.netProceeds < 0 && _propCash() < -plan.netProceeds) {
    plan.ok = false;
    plan.reason = '卖掉还要倒贴 ' + _propMoney(-plan.netProceeds) + ' 还贷款，账上现金不够，先别卖。';
  }
  return plan;
}
function propDevSell(projectId) {
  var plan = propDevSellPlan(projectId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var st = propState();
  var proj = _propProjectById(projectId);
  var m = _propMortgageOf('project', proj.id);
  if (plan.netProceeds >= 0) {
    _propEarn(plan.netProceeds, '卖掉' + proj.name + '（扣费用' + (plan.mortgageBalance ? '、还贷款' : '') + '后）', 'misc', { type: 'property', id: proj.id });
  } else if (!_propSpend(-plan.netProceeds, '卖掉' + proj.name + '倒贴还贷款', 'misc', { type: 'property', id: proj.id })) {
    return { ok: false, reason: '这笔钱付不出去，楼先没卖。', plan: plan };
  }
  if (m) {
    m.status = '已还清'; m.balance = 0; m.arrears = 0;
    try { if (GAME.state.money) GAME.state.money.loan = Math.max(0, (GAME.state.money.loan || 0) - plan.mortgageBalance); } catch (e) {}
  }
  st.projects = st.projects.filter(function (x) { return String(x.id) !== String(proj.id); });
  var note = proj.name + '卖了 ' + _propMoney(plan.value) + '（前后投了 ' + _propMoney(plan.invested) + '），扣费用' +
    (plan.mortgageBalance ? '、还清贷款 ' + _propMoney(plan.mortgageBalance) : '') + '后' +
    (plan.netProceeds >= 0 ? '到手 ' + _propMoney(plan.netProceeds) : '倒贴 ' + _propMoney(-plan.netProceeds)) + '。';
  _propLog('devSell', null, note);
  _propFeed(note);
  _propEmit('propDevSell', null);
  return { ok: true, plan: plan, note: note };
}
/* 物业家底一览：自有铺子、自建地产、抵押贷款、每月租金进出 */
function propPortfolio() {
  var day = propDay();
  var stores = _propStoreList();
  var owned = [], leased = [], mall = [], selfDev = [], closed = [];
  stores.forEach(function (s) {
    if (!s) return;
    var lease = propLeaseOf(s);
    var row = {
      storeId: s.id, name: s.name || '', city: s.city || '', zone: s.zone || '',
      mode: lease.mode, monthlyRent: lease.monthlyRent, endDay: lease.endDay,
      rentPerSqm: lease.rentPerSqm, freeDaysLeft: lease.freeDaysLeft,
    };
    if (lease.mode === 'owned') { row.value = _propOwnedValue(s, day); owned.push(row); }
    else if (lease.mode === 'mall') {
      row.mall = lease.mall;
      row.mallTalk = lease.mallTalk;
      row.mallRenewalPending = lease.mallRenewalPending;
      row.monthlyRent += Math.round(Math.max(0, _propNum(s.revenue, 0)) * _propNum(lease.mall && lease.mall.sharePct, 0) * 30);
      mall.push(row);
    }
    else if (lease.mode === 'selfDev') {
      row.selfDev = lease.selfDev;
      row.marketRentMonthly = lease.selfDev ? lease.selfDev.marketRentMonthly : 0;
      selfDev.push(row);
    }
    else if (lease.mode === 'closed') closed.push(row);
    else leased.push(row);
  });
  var st = _propPeekState();
  var projects = (st && Array.isArray(st.projects) ? st.projects : []).map(function (proj) {
    return {
      id: proj.id, name: proj.name, city: proj.city, area: proj.area, status: proj.status,
      paused: !!proj.paused, progressDays: proj.progressDays, buildDays: proj.buildDays,
      occupancy: proj.occupancy, occCap: proj.occCap,
      monthlyNet: proj.status === '招商收租' ? _propProjectMonthlyNet(proj, proj.occupancy) : 0,
      value: _propProjectValue(proj, day), invested: proj.landCost + (proj.buildPaid || 0),
      rentCollected: proj.rentCollected || 0,
      selfTenants: _propSelfTenants(proj).slice(),
      selfArea: _propSelfArea(proj),
      marketRentForgoneMonthly: _propSelfTenants(proj).reduce(function (n, t) {
        return n + Math.max(0, _propNum(t && t.marketRentMonthly, 0));
      }, 0),
    };
  });
  var mortgages = (st && Array.isArray(st.mortgages) ? st.mortgages : [])
    .filter(function (m) { return m && m.status === '还款中'; })
    .map(function (m) {
      return { id: m.id, kind: m.kind, refId: m.refId, balance: Math.round(m.balance), rate: m.rate, monthlyPayment: m.monthlyPayment, nextDueDay: m.nextDueDay, missed: m.missed, arrears: Math.round(m.arrears || 0) };
    });
  var monthlyRentOut = leased.concat(mall).reduce(function (n, r) { return n + r.monthlyRent; }, 0);
  var monthlyRentIn = projects.reduce(function (n, r) { return n + r.monthlyNet; }, 0);
  var assetValue = owned.reduce(function (n, r) { return n + r.value; }, 0) +
    projects.reduce(function (n, r) { return n + r.value; }, 0);
  var debt = mortgages.reduce(function (n, m) { return n + m.balance; }, 0);
  return {
    day: day, owned: owned, leased: leased, mall: mall, selfDev: selfDev, closed: closed,
    projects: projects, mortgages: mortgages,
    monthlyRentOut: monthlyRentOut, monthlyRentIn: monthlyRentIn,
    assetValue: assetValue, mortgageDebt: debt, netAssetValue: assetValue - debt,
  };
}

/* ================= 日推进：租金差额、还款、工程、收租 =================
 * 按水位逐日补结，幂等：同一天重复调用不重复扣，跳天一次补齐，
 * 读档后从水位接着结。没人碰过物业时直接返回，不建状态、不动钱。 */
function propDayTick(day) {
  var d = (typeof day === 'number') ? Math.floor(day) : propDay();
  var summary = { ok: true, day: d, settledDays: 0, rentAdj: 0, rentIn: 0, mortgagePaid: 0, reopened: [], completed: [], mallRenewed: [], overdue: [] };
  var stores = _propStoreList();
  var anyStoreProp = stores.some(function (s) { return s && s.property; });
  var anyOverdue = stores.some(function (s) {
    if (!s || s.property || s.status === '已关店') return false;
    var l = propLeaseOf(s);
    return l && l.mode === 'lease' && l.endDay != null && l.endDay < d;
  });
  var st = _propPeekState();
  if (!st && !anyStoreProp && !anyOverdue) return summary;
  st = propState();
  if (d <= st.lastSettleDay) { if (d > st._day) st._day = d; return summary; }
  var fromDay = st.lastSettleDay;
  var days = d - fromDay;
  summary.settledDays = days;
  var P = PROPERTY_PARAMS;

  stores.forEach(function (store) {
    if (!store) return;
    if (!store.property) {
      /* 没碰过物业的店平时不落状态；租约真逾期了才把台账落下来办上浮续期 */
      var l0 = propLeaseOf(store);
      if (!l0 || l0.mode !== 'lease' || l0.endDay == null || l0.endDay >= d || store.status === '已关店') return;
      _propMaterialize(store);
    }
    var p = store.property;
    var lease = propLeaseOf(store);
    /* 逾期上浮前的样子留底：快进多日时租金差额按逐月上浮分段算，
     * 与逐日推进收的钱一致，不把最后一档价 retro 套到整段日子。 */
    var odOrigEnd = (lease.mode === 'lease' && lease.endDay != null && lease.endDay < d &&
      !(lease.relocatingUntil != null && d < lease.relocatingUntil))
      ? lease.endDay : null;
    var odOrigRent = _propClamp(_propNum(p.rentPerSqm, P.baseRentPerSqm), 0, 2000);
    var odOrigMonths = Math.max(0, Math.floor(_propNum(p.overdueMonths, 0)));
    var odFinalRent = null, odFinalEnd = null;
    /* 逾期不处理：自动按上浮价续一个月并催告，逐月累、封顶六个月；
     * 上浮只改每平租金这一处，照旧走下面的租金差额进门店成本，不另扣一笔。 */
    if (lease.mode === 'lease' && lease.endDay != null && lease.endDay < d &&
        !(lease.relocatingUntil != null && d < lease.relocatingUntil)) {
      var guardO = 0;
      while (p.endDay < d && guardO++ < 24) {
        p.overdueMonths = Math.min(24, _propNum(p.overdueMonths, 0) + 1);
        if (p.overdueMonths <= P.leaseOverdueCapMonths) {
          p.rentPerSqm = _propR2(_propClamp(_propNum(p.rentPerSqm, P.baseRentPerSqm), 0, 2000) * (1 + P.leaseOverdueUpliftPct));
        }
        p.endDay += P.leaseOverdueStepDays;
        p.expiryWarnedFor = null;
        store.lease = _propISODate(p.endDay) + ' 到期（逾期续期）';
        var oNote = '房东催告：' + (store.name || '这家店') + '租约到期没续上，已按上浮价自动续一个月，' +
          '月租涨到 ' + _propMoney(Math.round(_propArea(store) * p.rentPerSqm)) +
          '，续到' + _propDate(p.endDay) + '。再拖下去下个月还涨，赶紧续签、搬走或关店止损。';
        _propLog('leaseOverdue', store, oNote);
        _propFeed(oNote);
        summary.overdue.push(store.id);
      }
      lease = propLeaseOf(store);
      odFinalRent = p.rentPerSqm; odFinalEnd = p.endDay;
    }
    /* 综合体续约到期生效在租金差额结算时分段办（见下），
     * 免得快进多日时新条件提前算到旧合同的日子上。 */
    /* 每年递增：签约周年到了，租金按约定往上走一截 */
    if (lease.mode !== 'owned' && lease.escPct > 0 && lease.signedDay != null) {
      var lastEsc = (typeof p.lastEscDay === 'number') ? p.lastEscDay : lease.signedDay;
      var guard = 0;
      while (lastEsc + 365 <= d && guard++ < 10) {
        lastEsc += 365;
        p.rentPerSqm = _propR2(_propNum(p.rentPerSqm, P.baseRentPerSqm) * (1 + lease.escPct));
        if (p.mall) p.mall.basePerSqm = p.rentPerSqm;
        var escNote = (store.name || '这家店') + '租金按合同递增 ' + Math.round(lease.escPct * 100) +
          '%，月租涨到 ' + _propMoney(Math.round(_propArea(store) * p.rentPerSqm)) + '。';
        _propLog('escalation', store, escNote);
        _propFeed(escNote);
      }
      p.lastEscDay = lastEsc;
      lease = propLeaseOf(store);
    }
    /* 续租窗口开启提醒一次（街铺到期前半年；综合体照旧提前三个月） */
    var warnDays = lease.mode === 'lease' ? P.leaseWindowDays : P.expiryWarnDays;
    if (lease.mode !== 'owned' && lease.mode !== 'closed' && lease.endDay != null && !lease.mallRenewalPending &&
        lease.endDay - d <= warnDays && lease.endDay >= d &&
        p.expiryWarnedFor !== lease.endDay) {
      p.expiryWarnedFor = lease.endDay;
      var warn = lease.mode === 'mall'
        ? (store.name || '这家店') + '在' + ((lease.mall && lease.mall.name) || '综合体') +
          '的合同' + _propDate(lease.endDay) + '到期，还剩 ' + (lease.endDay - d) +
          ' 天。提前跟招商部谈续约（保底、分成、免租、铺位），谈不拢早做搬走或撤店的打算，免得到期按 1.2 倍交租。'
        : (store.name || '这家店') + '的租约' + _propDate(lease.endDay) + '到期，还剩 ' +
          (lease.endDay - d) + ' 天，进续租窗口了。房东开价续租' + _propPctText(_propAskPct(store)) +
          '（月租约 ' + _propMoney(Math.round(lease.monthlyRent * (1 + _propAskPct(store)))) +
          '）：接受续签、谈判压价、到期搬迁、关店止损，四条路早定，拖到逾期房东按上浮价逐月续、还来催告。';
      _propLog('expiryWarn', store, warn);
      _propFeed(warn);
    }
    /* 租金差额：日结已按开局口径扣过，这里补实际与开局的差。
     * 免租天数先抵，抵完为止；综合体分成按最近一天营业额估这几天的。
     * 综合体续约在这一批日子中间生效的，生效前按旧条件、生效后按新条件分段算。 */
    var baseDaily = propBaseDailyRent(store);
    var adjTotal = 0;
    function rentAdjSegment(segLease, segFrom, segTo) {
      var total = 0;
      for (var sd = segFrom + 1; sd <= segTo; sd++) {
        if (odOrigEnd != null) {
          /* 这一天该交哪一档逾期价：到期后每满一个月上浮一档（封顶六档） */
          var odMonths = sd <= odOrigEnd ? 0 : Math.ceil((sd - odOrigEnd) / P.leaseOverdueStepDays);
          var odUplifts = Math.max(0, Math.min(odOrigMonths + odMonths, P.leaseOverdueCapMonths) -
            Math.min(odOrigMonths, P.leaseOverdueCapMonths));
          var odRent = odOrigRent;
          for (var oi = 0; oi < odUplifts; oi++) odRent = _propR2(odRent * (1 + P.leaseOverdueUpliftPct));
          p.rentPerSqm = odRent;
          p.endDay = odOrigEnd + odMonths * P.leaseOverdueStepDays;
        }
        if (segLease.mode !== 'owned' && _propNum(p.freeDaysLeft, 0) > 0 &&
            !(segLease.relocatingUntil != null && sd < segLease.relocatingUntil)) {
          p.freeDaysLeft = Math.max(0, Math.floor(p.freeDaysLeft) - 1);
          /* 免租免的是保底租金；综合体的营业额分成照交 */
          var shareDaily = (segLease.mode === 'mall' && segLease.mall)
            ? Math.round(Math.max(0, _propNum(store.revenue, 0)) * _propNum(segLease.mall.sharePct, 0)) : 0;
          total += baseDaily - shareDaily;
          continue;
        }
        total += baseDaily - propDailyRent(store, sd);
      }
      return total;
    }
    if (lease.mode === 'closed') adjTotal = 0; /* 已撤店：日结不再扣租，这里也不退差额 */
    else {
      var pend = (lease.mode === 'mall') ? lease.mallRenewalPending : null;
      if (pend && d >= pend.effectiveDay) {
        if (pend.effectiveDay > fromDay + 1) {
          adjTotal += rentAdjSegment(lease, fromDay, pend.effectiveDay - 1);
        }
        _propApplyMallRenewal(store, pend, d);
        summary.mallRenewed.push(store.id);
        lease = propLeaseOf(store);
        adjTotal += rentAdjSegment(lease, Math.max(fromDay, pend.effectiveDay - 1), d);
      } else {
        adjTotal += rentAdjSegment(lease, fromDay, d);
      }
      if (odOrigEnd != null && odFinalRent != null) { p.rentPerSqm = odFinalRent; p.endDay = odFinalEnd; }
      if (adjTotal !== 0) {
        var memo = adjTotal > 0
          ? (store.name || '门店') + (lease.mode === 'selfDev'
            ? '住自家楼免租金，租金退回（' + days + ' 天）'
            : '租金差额退回（谈下来的优惠/免租/自有物业，' + days + ' 天）')
          : (store.name || '门店') + '租金差额补交（涨租/综合体分成，' + days + ' 天）';
        if (_propPost(adjTotal, 'rent', memo, { type: 'store', id: store.id })) {
          summary.rentAdj += adjTotal;
        } else {
          p.arrears = _propNum(p.arrears, 0) + (-adjTotal);
          p.rentLateCount = Math.min(99, _propNum(p.rentLateCount, 0) + 1); /* 迟交记一笔，续租谈判筹码变弱 */
          _propLog('rentArrears', store, (store.name || '这家店') + '租金差额 ' + _propMoney(-adjTotal) + ' 没付出去，先欠着。');
        }
      }
    }
    /* 搬迁/进综合体关门期满，重新开业（施工中的店不抢牌子） */
    if (typeof p.relocatingUntil === 'number' && d >= p.relocatingUntil) {
      var reopenDay = p.relocatingUntil;
      p.relocatingUntil = null;
      var renoing = (store.reno && store.reno.status === '施工中') || store.designProject;
      if (store.status === '装修中' && !renoing) {
        store.status = '营业中';
        summary.reopened.push(store.id);
        var reNote = (store.name || '这家店') + '搬完重新开业了（' + _propDate(reopenDay) + '），新地方新气象。';
        _propLog('reopen', store, reNote);
        _propFeed(reNote);
        _propEmit('propReopen', store);
      }
    }
  });

  /* 抵押贷款按月还款：现金不够先还一部分，欠的利息滚进本金；
   * 连欠三期银行上调利率并催收。 */
  (st.mortgages || []).forEach(function (m) {
    if (!m || m.status !== '还款中') return;
    var guard = 0;
    while (m.nextDueDay <= d && m.balance > 0 && guard++ < 24) {
      var interest = Math.round(m.balance * m.rate / 12);
      var due = Math.min(m.monthlyPayment, Math.round(m.balance) + interest);
      var pay = Math.max(0, Math.min(due, Math.floor(_propCash())));
      if (pay > 0) _propPost(-pay, 'loan_out', '抵押贷款还款', { type: 'loan', id: m.id });
      var interestPaid = Math.min(pay, interest);
      var principalPaid = pay - interestPaid;
      var capitalized = interest - interestPaid;
      m.balance = Math.round(m.balance - principalPaid + capitalized);
      m.paidTotal = (m.paidTotal || 0) + pay;
      summary.mortgagePaid += pay;
      try {
        if (GAME.state.money) GAME.state.money.loan = Math.max(0, (GAME.state.money.loan || 0) - principalPaid + capitalized);
      } catch (e) {}
      if (pay < due - 1) {
        m.missed = (m.missed || 0) + 1;
        m.arrears = (m.arrears || 0) + (due - pay);
        _propLog('mortgageMiss', null, '抵押贷款这期只还了 ' + _propMoney(pay) + '（应还 ' + _propMoney(due) +
          '），欠的利息滚进本金，余额 ' + _propMoney(m.balance) + '。');
        if (m.missed >= P.mortgageMissLimit && !m.penalized) {
          m.penalized = true;
          m.rate = Math.round((m.rate + P.mortgageMissPenaltyPct) * 10000) / 10000;
          var r = m.rate / 12;
          var remainMonths = Math.max(12, P.mortgageTermMonths - Math.floor((d - m.startDay) / 30));
          m.monthlyPayment = Math.round(m.balance * r / (1 - Math.pow(1 + r, -remainMonths)));
          var cNote = '银行来函催收：抵押贷款连欠 ' + m.missed + ' 期，利率上调到 ' +
            (m.rate * 100).toFixed(1) + '%，每月要还 ' + _propMoney(m.monthlyPayment) + '。再拖下去银行要处置抵押物了。';
          _propLog('mortgagePenalty', null, cNote);
          _propFeed(cNote);
        }
      } else {
        m.missed = 0;
        m.arrears = Math.max(0, (m.arrears || 0) - pay);
      }
      m.nextDueDay += 30;
      if (m.balance <= 0) {
        m.balance = 0;
        m.status = '已还清';
        _propLog('mortgageDone', null, '抵押贷款还清了，房子完完整整是自家的了。');
        _propFeed('抵押贷款还清了，房子完完整整是自家的了。');
      }
    }
  });

  /* 自建地产：工程推进（工程款到节点付不出就停工）、招商出租率、每日收租 */
  (st.projects || []).forEach(function (proj) {
    if (!proj) return;
    if (proj.status === '建设中') {
      var remain = days;
      var guard2 = 0;
      while (remain > 0 && proj.status === '建设中' && guard2++ < 500) {
        var nextIdx = proj.installmentIdx;
        var milestone = nextIdx >= P.devInstallments.length ? proj.buildDays
          : Math.floor(proj.buildDays * (nextIdx === 1 ? 0.5 : 1));
        if (proj.progressDays >= milestone && nextIdx < P.devInstallments.length) {
          var amount = Math.round(proj.buildCost * P.devInstallments[nextIdx]);
          if (_propSpend(amount, proj.name + '工程款（第 ' + (nextIdx + 1) + ' 笔）', 'capex', { type: 'property', id: proj.id })) {
            proj.buildPaid += amount;
            proj.installmentIdx++;
            proj.paused = false;
            _propLog('devInstallment', null, proj.name + '付了第 ' + (nextIdx + 1) + ' 笔工程款 ' + _propMoney(amount) + '，工程继续。');
            continue;
          }
          if (!proj.paused) {
            proj.paused = true;
            var pNote = proj.name + '停工了：工程款 ' + _propMoney(amount) + ' 付不出去，账上现金不够。等现金宽裕，工程自动接着干。';
            _propLog('devPaused', null, pNote);
            _propFeed(pNote);
          }
          break;
        }
        var step = Math.min(remain, milestone - proj.progressDays, proj.buildDays - proj.progressDays);
        if (step <= 0) step = Math.min(remain, 1);
        proj.progressDays += step;
        remain -= step;
        if (proj.progressDays >= proj.buildDays && proj.installmentIdx >= P.devInstallments.length) {
          proj.status = '招商收租';
          proj.doneDay = d - remain;
          proj.occupancy = P.devOccStart;
          proj.lastOccDay = proj.doneDay;
          summary.completed.push(proj.id);
          var doneNote = proj.name + '建成了，开始招商收租。先租出去 ' + Math.round(proj.occupancy * 100) +
            '%，每月净收租约 ' + _propMoney(_propProjectMonthlyNet(proj, proj.occupancy)) +
            '；出租率爬到 ' + Math.round(proj.occCap * 100) + '% 时每月约 ' +
            _propMoney(_propProjectMonthlyNet(proj, proj.occCap)) + '。';
          _propLog('devDone', null, doneNote);
          _propFeed(doneNote);
          _propEmit('propDevDone', null);
        }
      }
    }
    if (proj.status === '招商收租') {
      /* 出租率每月爬一截，中间有空置起伏（租户退租、商圈冷热） */
      var guard3 = 0;
      while (proj.lastOccDay != null && proj.lastOccDay + 30 <= d && guard3++ < 24) {
        proj.lastOccDay += 30;
        var monthIdx = Math.floor(proj.lastOccDay / 30);
        var wobble = (_propHash01('dev-vac-' + proj.id + '-' + monthIdx) - 0.5) * 0.06;
        var before = proj.occupancy;
        proj.occupancy = Math.round(_propClamp(proj.occupancy + P.devOccStepMonthly + wobble, 0.15, proj.occCap) * 1000) / 1000;
        if (before - proj.occupancy >= 0.03) {
          var vNote = proj.name + '有租户退租，出租率掉到 ' + Math.round(proj.occupancy * 100) +
            '%，每月净收租约 ' + _propMoney(_propProjectMonthlyNet(proj, proj.occupancy)) + '。';
          _propLog('devVacancy', null, vNote);
          _propFeed(vNote);
        }
      }
      var rentDays = Math.max(0, d - Math.max(fromDay, proj.doneDay || fromDay));
      if (rentDays > 0) {
        var income = Math.round(_propProjectMonthlyNet(proj, proj.occupancy) / 30 * rentDays);
        if (income > 0 && _propPost(income, 'rent', proj.name + '租金收入（' + rentDays + ' 天）', { type: 'property', id: proj.id })) {
          proj.rentCollected = (proj.rentCollected || 0) + income;
          summary.rentIn += income;
        }
      }
    }
  });

  st.lastSettleDay = d;
  st._day = d;
  return summary;
}

/* ================= 界面：单店物业卡 + 物业家底卡 ================= */
var _propMsg = null; /* {key, ok, text}：办完重画后回话不丢 */
function _propSetMsg(key, ok, text) { _propMsg = { key: key, ok: !!ok, text: text || '' }; }
function _propMsgHTML(key) {
  var msg = (_propMsg && _propMsg.key === key) ? _propMsg : null;
  return '<div style="margin-top:10px;font-size:12.5px;font-weight:700;line-height:1.7;' +
    (msg ? ('color:' + (msg.ok ? '#7BC98F' : '#FF9D9D')) : '') + '">' +
    (msg ? _propEsc(msg.text) : '') + '</div>';
}
function _propBtn(act, label, attrs, cls) {
  return '<button class="actBtn' + (cls ? ' ' + cls : '') + '" data-prop-act="' + act + '"' +
    (attrs || '') + ' style="min-height:44px">' + label + '</button>';
}
/* 自家楼入驻入口：同城已建成的自建地产，免租金明示 */
function _propDevHouseHTML(store) {
  var st = _propPeekState();
  var projects = (st && Array.isArray(st.projects) ? st.projects : [])
    .filter(function (proj) { return proj && proj.status === '招商收租' && proj.city === store.city; });
  if (!projects.length) return '';
  var sid = ' data-store="' + _propEsc(store.id) + '"';
  var html = '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">搬进自家楼：免租金、免押金，' +
    '门店省下租金，地产少收这块铺面本可租给外人的租金，两边只记一遍。</div>';
  projects.forEach(function (proj) {
    var plan = propDevHousePlan(store, proj.id);
    html += '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<span style="font-size:12.5px"><b>' + _propEsc(proj.name) + '</b>' +
      (plan.ok ? '，每月省租约 ' + _propMoney(plan.savedRentMonthly) + '，地产少收约 ' + _propMoney(plan.forgoneNetMonthly)
               : '：' + _propEsc(plan.reason)) + '</span>' +
      (plan.ok ? _propBtn('devHouse', '搬进' + _propEsc(proj.name) + '免租金', sid + ' data-project="' + _propEsc(proj.id) + '"') : '') +
      '</div>';
  });
  return html;
}
function propDetailHTML(storeOrId) {
  var store = _propResolveStore(storeOrId);
  if (!store) return '';
  var P = PROPERTY_PARAMS, day = propDay();
  var lease = propLeaseOf(store);
  var sid = ' data-store="' + _propEsc(store.id) + '"';
  var html = '<div class="miniCard glass" style="margin-bottom:12px;padding:14px 16px" id="propCard-' + _propEsc(store.id) + '">';
  html += '<div style="font-size:15px;font-weight:900">铺子与租金</div>';
  html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">';

  if (lease.relocatingUntil != null && day < lease.relocatingUntil) {
    html += '<b>正在搬家</b>，' + _propDate(lease.relocatingUntil) + '重新开业。这几天关门，没有进账。';
    html += '</div>' + _propMsgHTML('store-' + store.id) + '</div>';
    return html;
  }

  if (lease.mode === 'owned') {
    var value = _propOwnedValue(store, day);
    var m = _propMortgageOf('store', store.id);
    html += '这间铺子是自家的，不用交租。买的时候 ' + _propMoney(lease.owned ? lease.owned.price : 0) +
      '，现在估值约 ' + _propMoney(value) + '；每月物业费和房产税 ' + _propMoney(lease.monthlyRent) + '。';
    if (m) {
      html += '<br>抵押贷款还剩 ' + _propMoney(m.balance) + '，每月还 ' + _propMoney(m.monthlyPayment) +
        '，下次还款 ' + _propDate(m.nextDueDay) + (m.missed ? '（已欠 ' + m.missed + ' 期，银行盯着呢）' : '') + '。';
    } else {
      html += '<br>房子没抵押，急用钱时能抵押出约 ' + _propMoney(Math.round(value * P.mortgageLtvRefi)) + ' 周转。';
    }
    html += '</div><div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">';
    if (!m) html += _propBtn('mortgageStore', '抵押这间铺子借钱', sid);
    html += _propBtn('sellStore', '卖掉铺子再租回来', sid, 'red');
    html += '</div>' + _propMsgHTML('store-' + store.id) + '</div>';
    return html;
  }

  if (lease.mode === 'closed') {
    html += '这家店已经撤了，铺子退回去了，不再交租。';
    html += '</div>' + _propMsgHTML('store-' + store.id) + '</div>';
    return html;
  }

  if (lease.mode === 'selfDev') {
    var sd = lease.selfDev || {};
    html += '这家店住在自家楼<b>' + _propEsc(sd.projectName || '') + '</b>里：<b>免租金</b>，不用交押金。' +
      '这块铺面若租给外人每月约 ' + _propMoney(sd.marketRentMonthly || 0) +
      '，地产那边少收这笔，门店这边省下租金——自家左手倒右手不算收入，两边只记一遍。' +
      '楼里人流旺，来客约多 ' + Math.round((_propNum(sd.traffic, 1) - 1) * 100) + '%。';
    html += '</div>';
    var areas2 = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[store.city]) ? PLAN_CITIES[store.city] : [];
    html += '<div style="margin-top:10px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<label>搬出自家楼，去 <select id="propMoveArea-' + _propEsc(store.id) + '" style="min-height:44px">' +
      areas2.map(function (a) { return '<option>' + _propEsc(a) + '</option>'; }).join('') +
      '</select></label>' +
      _propBtn('relocate', '搬去街铺（关门 ' + P.moveClosedDays + ' 天）', sid, 'blue') + '</div>';
    html += '<div style="margin-top:6px;font-size:12.5px;line-height:1.8">搬出去就改回交租，这块铺面腾出来，地产能再租给外人收租。</div>';
    html += _propMsgHTML('store-' + store.id) + '</div>';
    return html;
  }

  if (lease.mode === 'mall') {
    var mall = lease.mall || {};
    var daysLeft = lease.endDay != null ? lease.endDay - day : null;
    html += '这家店在<b>' + _propEsc(mall.name || '综合体') + '</b>里' +
      (_propMallPositionUp(lease) ? '（主入口铺位）' : '（侧边铺位）') + '：保底租金 ' + _propMoney(lease.monthlyRent) +
      '/月，另按营业额 ' + Math.round(_propNum(mall.sharePct, 0) * 1000) / 10 + '% 分成；综合体人流旺，来客约多 ' +
      Math.round((_propNum(mall.traffic, 1) - 1) * 100) + '%。合同' + _propDate(lease.endDay) + '到期' +
      (daysLeft != null && daysLeft <= P.expiryWarnDays && daysLeft >= 0 ? '，<b>只剩 ' + daysLeft + ' 天了</b>' : '') +
      '，押金 ' + _propMoney(lease.depositHeld) + '。' +
      (lease.freeDaysLeft ? '还剩 ' + lease.freeDaysLeft + ' 天免保底租金。' : '');
    if (daysLeft != null && daysLeft < 0 && !lease.mallRenewalPending) {
      html += '<br><b>合同已经到期</b>，还占着铺位，租金按 1.2 倍在交，赶紧续约、搬走或撤店。';
    }
    html += '</div>';
    if (lease.mallRenewalPending) {
      var pend = lease.mallRenewalPending;
      html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">续约已经签了：' +
        _propDate(pend.effectiveDay) + '起保底 ' + _propMoney(Math.round(_propArea(store) * pend.newBasePerSqm)) +
        '/月、分成 ' + Math.round(pend.newSharePct * 1000) / 10 + '%' +
        (pend.freeDays ? '，先免 ' + Math.round(pend.freeDays / 30) + ' 个月保底' : '') +
        '，合同延到' + _propDate(pend.newEndDay) + '。到期前照旧交租。</div>';
    } else {
      var mtalk = lease.mallTalk;
      if (mtalk && mtalk.status === 'talking') {
        html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">招商部现在松口到：<b>' +
          _propEsc(_propMallTermsText(mtalk.counter)) + '</b>。已经还了 ' + mtalk.rounds +
          ' 轮，还能再还 ' + (P.talkMaxRounds - mtalk.rounds) + ' 轮；谈不拢就谈崩了。</div>';
        html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
          '<label>保底 <select id="propMallBase-' + _propEsc(store.id) + '" style="min-height:44px">' +
          [-0.03, 0, 0.03, 0.05, 0.08].map(function (v) {
            return '<option value="' + v + '"' + (v === 0.03 ? ' selected' : '') + '>' + _propPctText(v) + '</option>';
          }).join('') + '</select></label>' +
          '<label>分成 <select id="propMallShare-' + _propEsc(store.id) + '" style="min-height:44px">' +
          [-0.01, 0, 0.005, 0.01, 0.02].map(function (v) {
            return '<option value="' + v + '"' + (v === 0 ? ' selected' : '') + '>' +
              (v > 0 ? '加 ' + v * 100 + ' 个点' : v < 0 ? '降 ' + Math.abs(v) * 100 + ' 个点' : '不变') + '</option>';
          }).join('') + '</select></label>' +
          '<label>免保底 <select id="propMallFree-' + _propEsc(store.id) + '" style="min-height:44px">' +
          [0, 1, 2].map(function (v) {
            return '<option value="' + v + '"' + (v === 1 ? ' selected' : '') + '>' + v + ' 个月</option>';
          }).join('') + '</select></label>' +
          '<label>铺位 <select id="propMallPos-' + _propEsc(store.id) + '" style="min-height:44px">' +
          '<option value="keep">铺位不动</option><option value="main">换到主入口</option><option value="side">让到侧边</option>' +
          '</select></label>' +
          '<label>续 <select id="propMallTerm-' + _propEsc(store.id) + '" style="min-height:44px">' +
          P.mallRenewTermYears.map(function (y) {
            return '<option value="' + y + '"' + (y === 3 ? ' selected' : '') + '>' + y + ' 年</option>';
          }).join('') + '</select></label>' +
          _propBtn('mallRenewOffer', '这样还价', sid, 'blue') +
          _propBtn('mallRenewAccept', '接受招商部的价', sid) + '</div>';
      } else if (mtalk && mtalk.status === 'agreed') {
        var rPlan = propMallRenewSignPlan(store);
        html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">续约谈妥了：<b>' +
          _propEsc(_propMallTermsText(mtalk.agreed)) + '</b>。签的时候' +
          (rPlan.depositTopUp ? '补押金 ' + _propMoney(rPlan.depositTopUp) : '押金不用补') +
          (rPlan.positionFee ? '，主入口位置费 ' + _propMoney(rPlan.positionFee) : '') +
          '；旧合同到期前照旧交租，' + _propDate(rPlan.effectiveDay) + '起按新条件交。</div>';
        html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
          _propBtn('mallRenewSign', '签续约合同', sid) + '</div>';
      } else if (mtalk && mtalk.status === 'broken') {
        html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">跟招商部<b>谈崩了</b>，他们咬死' +
          _propEsc(_propMallTermsText(mtalk.counter)) + '。要么接受他们的价，要么搬走，要么撤店，要么等到 ' +
          _propDate(mtalk.cooldownUntil) + ' 再谈。</div>';
        html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
          _propBtn('mallRenewAccept', '接受招商部的价', sid) + '</div>';
      } else {
        html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
          _propBtn('mallRenewStart', '约招商部谈续约', sid) + '</div>';
        if (daysLeft != null && daysLeft > P.mallRenewWindowDays) {
          html += '<div style="margin-top:6px;font-size:12.5px;line-height:1.8">合同还剩 ' + daysLeft +
            ' 天，招商部说提前半年再谈续约；到期前三个月会提醒。</div>';
        }
      }
      /* 谈不拢的退路：搬去街铺 / 搬进自家楼 / 撤店 */
      var mAreas = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[store.city]) ? PLAN_CITIES[store.city] : [];
      var wPlan = propMallWithdrawPlan(store);
      html += '<div style="margin-top:14px;font-size:13px;font-weight:800">谈不拢就走</div>';
      html += '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
        '<label>搬去 <select id="propMoveArea-' + _propEsc(store.id) + '" style="min-height:44px">' +
        mAreas.map(function (a) { return '<option>' + _propEsc(a) + '</option>'; }).join('') +
        '</select></label>' +
        _propBtn('relocate', '搬去街铺（关门 ' + P.moveClosedDays + ' 天）', sid, 'blue') +
        _propBtn('mallWithdraw', '撤店（押金退回约 ' + _propMoney(Math.max(0, wPlan.netBack || 0)) + '）', sid, 'red') +
        '</div>';
      html += '<div style="margin-top:6px;font-size:12.5px;line-height:1.8">撤店扣清场费 ' + _propMoney(wPlan.clearFee || 0) +
        (wPlan.penalty ? '，合同没到期硬撤另扣两个月保底 ' + _propMoney(wPlan.penalty) : '') +
        '，押金扣完' + ((wPlan.netBack || 0) >= 0 ? '退回 ' + _propMoney(wPlan.netBack || 0) : '还要倒贴 ' + _propMoney(-(wPlan.netBack || 0))) +
        '，店就关了。</div>';
      html += _propDevHouseHTML(store);
    }
    html += _propMsgHTML('store-' + store.id) + '</div>';
    return html;
  }

  /* 街铺租约台账 */
  var ledger = propLeaseLedger(store);
  html += '租约台账：' + ledger.startText + '起租、' + ledger.endText + '到期' +
    (lease.endDay - day <= P.leaseWindowDays ? '，<b>只剩 ' + Math.max(0, lease.endDay - day) + ' 天了</b>' : '') +
    '；现在月租 <b>' + _propMoney(lease.monthlyRent) + '</b>（' + lease.rentPerSqm + ' 元/㎡）' +
    (lease.escPct ? '，租金每年递增 ' + Math.round(lease.escPct * 100) + '%' : '，租期内不递增') +
    '；押金 ' + _propMoney(lease.depositHeld) + ' 在房东手里' +
    (lease.freeDaysLeft ? '，还剩 ' + lease.freeDaysLeft + ' 天免租' : '') + '。';
  if (lease.overdueMonths > 0) {
    html += '<br><b>已经逾期续期 ' + lease.overdueMonths + ' 个月</b>，房东按上浮价逐月续、还来催告，赶紧定下来。';
  } else if (lease.endDay != null && day > lease.endDay) {
    html += '<br><b>租约已经到期</b>，还占着铺子，房东会按上浮价自动续一个月并催告，赶紧续租、搬走或关店止损。';
  }
  html += '</div>';
  if (ledger.window.open) {
    var closePlan = propLeaseClosePlan(store);
    html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8"><b>续租窗口开了</b>（到期前半年）。' +
      '房东开价续租' + _propPctText(ledger.ask.pct) + '，新月租约 ' + _propMoney(ledger.ask.monthlyRent) +
      (ledger.ask.zoneHeat >= 0.7 ? '；这片商圈正热，他底气足' : ledger.ask.zoneHeat <= 0.3 ? '；这片商圈不算热，他不敢要太狠' : '') +
      (ledger.ask.cityTrendPct > 0.02 ? '，' + _propEsc(store.city) + '铺面租金这一年整体在涨' :
        ledger.ask.cityTrendPct < 0 ? '，' + _propEsc(store.city) + '铺面租金这一年整体在松动' : '') + '。' +
      '你的筹码：在这儿经营 ' + ledger.leverage.tenureYears + ' 年、' +
      (ledger.leverage.onTime ? '交租一直准时' : '交租迟过，房东记着呢') +
      (ledger.leverage.altZone ? '、' + _propEsc(ledger.leverage.altZone) + '有备选铺位（约 ' + ledger.leverage.altRentPerSqm + ' 元/㎡）' : '') +
      '。四条路：<b>接受续签</b>签 3 年或 5 年，新租金和每年递增真进这家店的成本；' +
      '<b>谈判压价</b>筹码越足他让得越多，谈崩他反而抬价更强硬；' +
      '<b>到期搬迁</b>搬运装修 ' + _propMoney(P.moveFee) + '、关门 ' + P.moveClosedDays +
      ' 天、头一个月熟客找不着门来客少一截；<b>关店止损</b>清场费 ' + _propMoney(closePlan.clearFee) +
      (closePlan.penalty ? '加提前退租两个月租金 ' + _propMoney(closePlan.penalty) : '') +
      '，押金扣完' + (closePlan.netBack >= 0 ? '退回 ' + _propMoney(closePlan.netBack) : '倒贴 ' + _propMoney(-closePlan.netBack)) +
      '，每月省下租金 ' + _propMoney(lease.monthlyRent) + '，生意也停了。拖着不办，逾期房东按上浮 ' +
      Math.round(P.leaseOverdueUpliftPct * 100) + '% 逐月自动续并催告。</div>';
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
      _propBtn('leaseRenew3', '接受续签 3 年 · 月租约 ' + _propMoney(ledger.ask.monthlyRent), sid) +
      _propBtn('leaseRenew5', '接受续签 5 年 · 月租约 ' + _propMoney(ledger.ask.monthlyRent), sid) +
      _propBtn('leaseClose', '关店止损', sid, 'red') + '</div>';
  } else {
    html += '<div style="margin-top:6px;font-size:12.5px;line-height:1.8">续租窗口' + ledger.window.opensText +
      '开（到期前半年），到时房东正式开价，再定续签、压价、搬迁还是关店。</div>';
  }

  var talk = lease.talk;
  if (talk && talk.status === 'talking') {
    html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">房东开口要' + _propPctText(talk.askPct) +
      '，现在他松口到<b>' + _propPctText(talk.counterPct) + '</b>（月租 ' +
      _propMoney(Math.round(lease.monthlyRent * (1 + talk.counterPct))) + '）。已经还了 ' + talk.rounds +
      ' 轮，还能再还 ' + (P.talkMaxRounds - talk.rounds) + ' 轮；谈不拢就谈崩了。</div>';
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
      P.offerPctOptions.map(function (pct) {
        return _propBtn('offer', '还价：' + _propPctText(pct), sid + ' data-pct="' + pct + '"', 'blue');
      }).join('') +
      _propBtn('accept', '接受房东的价', sid) + '</div>';
  } else if (talk && talk.status === 'agreed') {
    var plan = propSignPlan(store, { termYears: 3, escPct: 0.03 });
    html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">租金谈妥了：<b>' + _propPctText(talk.agreedPct) +
      '</b>，新月租 ' + _propMoney(plan.newMonthlyRent || 0) + '。定下租期和递增就能签——租得越久、递增给得越高，房东越愿意免装修期租金。</div>';
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<label>租期 <select id="propTerm-' + _propEsc(store.id) + '" style="min-height:44px">' +
      P.termYearsOptions.map(function (y) { return '<option value="' + y + '"' + (y === 3 ? ' selected' : '') + '>' + y + ' 年</option>'; }).join('') + '</select></label>' +
      '<label>每年递增 <select id="propEsc-' + _propEsc(store.id) + '" style="min-height:44px">' +
      P.escPctOptions.map(function (e) { return '<option value="' + e + '"' + (e === 0.03 ? ' selected' : '') + '>' + Math.round(e * 100) + '%</option>'; }).join('') + '</select></label>' +
      _propBtn('sign', '签新租约', sid) + '</div>';
  } else if (talk && talk.status === 'broken') {
    html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">跟房东<b>谈崩了</b>，他咬死要' + _propPctText(talk.askPct) +
      '。要么接受他的价，要么搬走，要么等到 ' + _propDate(talk.cooldownUntil) + ' 再谈。</div>';
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
      _propBtn('accept', '接受房东的价', sid) + '</div>';
  } else {
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap">' +
      _propBtn('talk', '约房东谈续租', sid) + '</div>';
  }

  /* 搬迁 / 买铺子 / 进综合体 */
  var areas = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[store.city]) ? PLAN_CITIES[store.city] : [];
  var buyPlan = propBuyPlan(store, { mortgage: true });
  html += '<div style="margin-top:14px;font-size:13px;font-weight:800">换个活法</div>';
  html += '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<label>搬去 <select id="propMoveArea-' + _propEsc(store.id) + '" style="min-height:44px">' +
    areas.filter(function (a) { return a !== store.zone; }).map(function (a) { return '<option>' + _propEsc(a) + '</option>'; }).join('') +
    '</select></label>' +
    _propBtn('relocate', '搬走（关门 ' + P.moveClosedDays + ' 天）', sid, 'blue') +
    _propBtn('buy', '买下这间铺子 · ' + _propMoney(buyPlan.price || 0), sid) +
    '</div>';
  html += '<div style="margin-top:6px;font-size:12.5px;line-height:1.8">买下来就不用交租，每月只交物业费和房产税 ' +
    _propMoney(buyPlan.monthlyOwnedCost || 0) + '；首付加税费先付 ' + _propMoney((buyPlan.downPayment || 0) + (buyPlan.fees || 0)) +
    '，余下贷款每月还 ' + _propMoney(buyPlan.monthlyPayment || 0) + '。钱压在房子里，急用能抵押。</div>';

  var offers = propMallOffers(store);
  html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">进综合体：人流旺，但租金是保底加营业额分成，还要入场费。分成、免租、铺位都能先谈。</div>';
  offers.forEach(function (o) {
    var mattrs = sid + ' data-mall="' + o.id + '"';
    html += '<div style="margin-top:8px;border-top:1px solid rgba(255,255,255,.08);padding-top:8px">' +
      '<div style="font-size:13px;font-weight:900;color:#FFF3D6">' + _propEsc(o.name) + '</div>' +
      '<div style="font-size:12.5px;line-height:1.8">保底 ' + _propMoney(o.baseMonthly) + '/月 + 营业额 ' +
      Math.round(o.sharePct * 100) + '% 分成（按现在生意约 ' + _propMoney(o.estShareMonthly) + '/月），来客约多 ' +
      Math.round((o.traffic - 1) * 100) + '%，入场费 ' + _propMoney(o.entryFee) + '、押金 ' + _propMoney(o.deposit) +
      (o.freeMonths ? '，免 ' + o.freeMonths + ' 个月保底租金' : '') + '。</div>' +
      '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap">' +
      _propBtn('mallShare', '谈分成', mattrs, 'blue') +
      _propBtn('mallFree', '谈免租', mattrs, 'blue') +
      _propBtn('mallPosition', '谈主入口铺位', mattrs, 'blue') +
      _propBtn('mallEnter', '进驻' + _propEsc(o.name), mattrs) +
      '</div></div>';
  });
  html += _propDevHouseHTML(store);
  html += _propMsgHTML('store-' + store.id) + '</div>';
  return html;
}

var _propDevView = { city: '广州', area: null, scale: 'S' };
function renderPropertyPortfolioCard() {
  var P = PROPERTY_PARAMS;
  var pf = propPortfolio();
  var cities = (typeof PLAN_CITIES !== 'undefined') ? Object.keys(PLAN_CITIES) : ['广州'];
  if (cities.indexOf(_propDevView.city) < 0) _propDevView.city = cities[0];
  var areas = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[_propDevView.city]) || [];
  if (!_propDevView.area || areas.indexOf(_propDevView.area) < 0) _propDevView.area = areas[0];
  var html = '<div class="miniCard glass" style="margin-bottom:12px" id="propPortfolioCard"><h4>物业家底</h4>';
  html += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:10px">' +
    '自有铺子 ' + pf.owned.length + ' 间、综合体里 ' + pf.mall.length + ' 家、街铺租着 ' + pf.leased.length +
    ' 家' + (pf.selfDev.length ? '、自家楼里免租金 ' + pf.selfDev.length + ' 家' : '') +
    '；自建地产 ' + pf.projects.length + ' 处。每月租金支出约 ' + _propMoney(pf.monthlyRentOut) +
    '，自建地产收租约 ' + _propMoney(pf.monthlyRentIn) + '；物业估值约 ' + _propMoney(pf.assetValue) +
    '，抵押贷款还剩 ' + _propMoney(pf.mortgageDebt) + '。</div>';
  if (pf.projects.length) {
    html += '<table class="pl"><tr><th>地产项目</th><th>进度</th><th class="r">出租率</th><th class="r">每月净收租</th><th class="r">估值</th><th></th></tr>';
    pf.projects.forEach(function (proj) {
      var pattrs = ' data-project="' + _propEsc(proj.id) + '"';
      var progress = proj.status === '建设中'
        ? ('建设中 ' + proj.progressDays + '/' + proj.buildDays + ' 天' + (proj.paused ? '（停工等工程款）' : ''))
        : '招商收租中';
      html += '<tr><td><b style="color:#FFF3D6">' + _propEsc(proj.name) + '</b><br><small style="color:var(--mut)">已投 ' +
        _propMoney(proj.invested) + ' · 累计收租 ' + _propMoney(proj.rentCollected) +
        (proj.selfTenants && proj.selfTenants.length
          ? '<br>自家店 ' + proj.selfTenants.map(function (t) { return _propEsc(t.storeName || '门店'); }).join('、') +
            ' 住在楼里免租金，占 ' + proj.selfArea + '㎡；这块铺面若租给外人每月约 ' +
            _propMoney(proj.marketRentForgoneMonthly) + '，地产少收、门店省租，两边只记一遍'
          : '') +
        '</small></td>' +
        '<td>' + progress + '</td>' +
        '<td class="r">' + (proj.status === '招商收租' ? Math.round(proj.occupancy * 100) + '%（上限 ' + Math.round(proj.occCap * 100) + '%）' : '—') + '</td>' +
        '<td class="r">' + (proj.monthlyNet ? _propMoney(proj.monthlyNet) : '—') + '</td>' +
        '<td class="r">' + _propMoney(proj.value) + '</td>' +
        '<td>' + (proj.status === '招商收租'
          ? _propBtn('devPromo', '招商推广 ' + _propMoney(P.devPromoCost), pattrs, 'blue') + ' ' +
            _propBtn('devMortgage', '抵押借钱', pattrs, 'blue') + ' '
          : '') +
          _propBtn('devSell', '整栋卖掉', pattrs, 'red') + '</td></tr>';
    });
    html += '</table>';
  } else {
    html += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">还没自己盖过楼。拿块地盖商业地产，建成招商收租，楼本身还增值；空置爬不上去，钱就压在楼里。</div>';
  }
  var plan = propDevPlan(_propDevView.city, _propDevView.area, _propDevView.scale);
  html += '<div style="border-top:1px solid rgba(255,255,255,.08);margin-top:12px;padding-top:12px">' +
    '<div style="font-size:13px;font-weight:900;color:#FFF3D6;margin-bottom:8px">拿地盖楼</div>' +
    '<div class="formGrid">' +
    '<div><label>城市</label><select id="propDevCity">' + cities.map(function (c) {
      return '<option' + (c === _propDevView.city ? ' selected' : '') + '>' + _propEsc(c) + '</option>';
    }).join('') + '</select></div>' +
    '<div><label>商圈</label><select id="propDevArea">' + areas.map(function (a) {
      return '<option' + (a === _propDevView.area ? ' selected' : '') + '>' + _propEsc(a) + '</option>';
    }).join('') + '</select></div>' +
    '<div><label>规模</label><select id="propDevScale">' + Object.keys(P.devScales).map(function (k) {
      var s = P.devScales[k];
      return '<option value="' + k + '"' + (k === _propDevView.scale ? ' selected' : '') + '>' +
        s.name + ' · 可出租 ' + s.area + '㎡ · 工期 ' + s.buildDays + ' 天</option>';
    }).join('') + '</select></div></div>';
  if (plan.landCost) {
    html += '<div style="font-size:12.5px;line-height:1.8">地价 ' + _propMoney(plan.landCost) + '、建设约 ' +
      _propMoney(plan.buildCost) + '（工程款分三笔付，钱不够停工等钱），先付 ' + _propMoney(plan.firstPayment) +
      '。建成后出租率爬满（约 ' + Math.round(plan.occCap * 100) + '%）每月净收租约 ' + _propMoney(plan.monthlyNetAtCap) +
      '，整栋估值约 ' + _propMoney(plan.valueAtCap) + '。</div>';
  }
  html += '<div style="margin-top:8px">' + _propBtn('devStart', '拿地开工 · 先付 ' + _propMoney(plan.firstPayment || 0), '') + '</div>';
  html += _propMsgHTML('portfolio') + '</div></div>';
  return html;
}
function _propRerenderStore(storeId) {
  try {
    var card = document.getElementById('propCard-' + storeId);
    if (card && card.parentNode) {
      var tmp = document.createElement('div');
      tmp.innerHTML = propDetailHTML(storeId);
      card.parentNode.replaceChild(tmp.firstChild, card);
    }
  } catch (e) {}
}
function _propRerenderPortfolio() {
  try {
    var card = document.getElementById('propPortfolioCard');
    if (card && card.parentNode) {
      var tmp = document.createElement('div');
      tmp.innerHTML = renderPropertyPortfolioCard();
      card.parentNode.replaceChild(tmp.firstChild, card);
    }
  } catch (e) {}
}
function _propConfirm(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text);
  } catch (e) {}
  try { if (typeof confirm === 'function') return !!confirm(text); } catch (e) {}
  return true;
}
function propBindDetail(root, storeOrId, rerender) {
  /* 按钮走全页委托（见下方 click 监听），这里只把卡片对齐到最新样子 */
  var store = _propResolveStore(storeOrId);
  if (store) _propRerenderStore(store.id);
}
try {
  if (typeof document !== 'undefined' && document.addEventListener) {
    document.addEventListener('click', function (e) {
      var b = e.target && e.target.closest && e.target.closest('[data-prop-act]');
      if (!b) return;
      var act = b.dataset.propAct;
      var storeId = b.dataset.store;
      var store = storeId != null ? _propResolveStore(storeId) : null;
      function done(r, key) {
        _propSetMsg(key, r.ok, r.ok ? (r.note || '办好了。') : (r.reason || '没办成。'));
        if (store) _propRerenderStore(store.id);
        _propRerenderPortfolio();
      }
      if (act === 'talk' && store) done(propTalkStart(store.id), 'store-' + store.id);
      else if ((act === 'leaseRenew3' || act === 'leaseRenew5') && store) {
        var rYears = act === 'leaseRenew5' ? 5 : 3;
        var rLedger = propLeaseLedger(store.id);
        if (!_propConfirm('接受房东开价续签 ' + rYears + ' 年？\n续租租金' + _propPctText(rLedger.ask.pct) +
          '，新月租约 ' + _propMoney(rLedger.ask.monthlyRent) + '，每年递增 3%。新租金真进这家店的成本。')) return;
        var _renR = propLeaseRenewAccept(store.id, { termYears: rYears, escPct: 0.03 });
        if (_renR && !_renR.ok && _renR.needFounderConfirm && _propConfirm(_renR.reason + '\n\n你确认亲手拍板签这份续租合同吗？'))
          _renR = propLeaseRenewAccept(store.id, { termYears: rYears, escPct: 0.03, founderConfirmed: true });
        done(_renR, 'store-' + store.id);
      }
      else if (act === 'leaseClose' && store) {
        var cPlan = propLeaseClosePlan(store.id);
        if (cPlan.ok && !_propConfirm('关店止损？\n押金 ' + _propMoney(cPlan.depositHeld) + ' 扣清场费 ' +
          _propMoney(cPlan.clearFee) + (cPlan.penalty ? '、提前退租两个月租金 ' + _propMoney(cPlan.penalty) : '') +
          '，' + (cPlan.netBack >= 0 ? '退回 ' + _propMoney(cPlan.netBack) : '倒贴 ' + _propMoney(-cPlan.netBack)) +
          '。每月省下租金 ' + _propMoney(cPlan.monthlyRentSaved) + '，这家店就关了。')) return;
        done(propLeaseClose(store.id), 'store-' + store.id);
      }
      else if (act === 'offer' && store) done(propTalkOffer(store.id, parseFloat(b.dataset.pct)), 'store-' + store.id);
      else if (act === 'accept' && store) done(propTalkAccept(store.id), 'store-' + store.id);
      else if (act === 'sign' && store) {
        var termEl = document.getElementById('propTerm-' + store.id);
        var escEl = document.getElementById('propEsc-' + store.id);
        var opts = { termYears: termEl ? +termEl.value : 3, escPct: escEl ? parseFloat(escEl.value) : 0.03 };
        var sPlan = propSignPlan(store.id, opts);
        if (sPlan.ok && !_propConfirm('签新租约？\n' + opts.termYears + ' 年，月租 ' + _propMoney(sPlan.newMonthlyRent) +
          '，每年递增 ' + Math.round(opts.escPct * 100) + '%' +
          (sPlan.freeMonths ? '，装修免租 ' + sPlan.freeMonths + ' 个月' : '') +
          '。押金共 ' + _propMoney(sPlan.depositDue) +
          (sPlan.depositTopUp ? '，要补 ' + _propMoney(sPlan.depositTopUp) : '') + '。')) return;
        var _signR = propSignLease(store.id, opts);
        if (_signR && !_signR.ok && _signR.needFounderConfirm && _propConfirm(_signR.reason + '\n\n你确认亲手拍板签这份租约吗？'))
          _signR = propSignLease(store.id, { termYears: opts.termYears, escPct: opts.escPct, founderConfirmed: true });
        done(_signR, 'store-' + store.id);
      }
      else if (act === 'relocate' && store) {
        var areaEl = document.getElementById('propMoveArea-' + store.id);
        var area = areaEl ? areaEl.value : null;
        var rPlan = propRelocatePlan(store.id, area);
        if (rPlan.ok && !_propConfirm('搬去' + area + '？\n搬运装修 ' + _propMoney(rPlan.moveFee) + '、新押金 ' +
          _propMoney(rPlan.newDeposit) + '、旧押金退回 ' + _propMoney(rPlan.oldDepositBack) +
          '，关门 ' + rPlan.closedDays + ' 天。新月租 ' + _propMoney(rPlan.newMonthlyRent) +
          '（现在 ' + _propMoney(rPlan.oldMonthlyRent) + '），头一个月熟客要重新找门。')) return;
        var _moveR = propRelocate(store.id, area);
        if (_moveR && !_moveR.ok && _moveR.needFounderConfirm && _propConfirm(_moveR.reason + '\n\n你确认亲手拍板搬这家店吗？'))
          _moveR = propRelocate(store.id, area, { founderConfirmed: true });
        done(_moveR, 'store-' + store.id);
      }
      else if (act === 'buy' && store) {
        var bPlan = propBuyPlan(store.id, { mortgage: true });
        if (bPlan.ok && !_propConfirm('买下这间铺子？\n总价 ' + _propMoney(bPlan.price) + '，首付加税费先付 ' +
          _propMoney(bPlan.downPayment + bPlan.fees) + '，贷款 ' + _propMoney(bPlan.loanAmount) +
          ' 每月还 ' + _propMoney(bPlan.monthlyPayment) + '。以后不用交租，每月物业费和房产税 ' +
          _propMoney(bPlan.monthlyOwnedCost) + '。')) return;
        var _buyR = propBuyStore(store.id, { mortgage: true });
        if (_buyR && !_buyR.ok && _buyR.needFounderConfirm && _propConfirm(_buyR.reason + '\n\n你确认亲手拍板买下这间铺子吗？'))
          _buyR = propBuyStore(store.id, { mortgage: true, founderConfirmed: true });
        done(_buyR, 'store-' + store.id);
      }
      else if (act === 'mortgageStore' && store) {
        var mPlan = propMortgagePlan('store', store.id);
        if (mPlan.ok && !_propConfirm('抵押这间铺子？\n估值 ' + _propMoney(mPlan.value) + '，能借 ' +
          _propMoney(mPlan.loanAmount) + '，每月还 ' + _propMoney(mPlan.monthlyPayment) + '。')) return;
        done(propMortgageAsset('store', store.id), 'store-' + store.id);
      }
      else if (act === 'sellStore' && store) {
        var sellPlan = propSellStorePlan(store.id);
        if (sellPlan.ok && !_propConfirm('卖掉铺子再租回来？\n能卖 ' + _propMoney(sellPlan.value) +
          '，扣费用' + (sellPlan.mortgageBalance ? '、还贷款 ' + _propMoney(sellPlan.mortgageBalance) : '') +
          '、交新押金后' + (sellPlan.netProceeds >= 0 ? '到手 ' + _propMoney(sellPlan.netProceeds) : '倒贴 ' + _propMoney(-sellPlan.netProceeds)) +
          '。店还开在原地，改回月租 ' + _propMoney(sellPlan.newMonthlyRent) + '。')) return;
        done(propSellStore(store.id), 'store-' + store.id);
      }
      else if (act === 'mallShare' && store) done(propMallNegotiate(store.id, b.dataset.mall, 'share'), 'store-' + store.id);
      else if (act === 'mallFree' && store) done(propMallNegotiate(store.id, b.dataset.mall, 'free'), 'store-' + store.id);
      else if (act === 'mallPosition' && store) done(propMallNegotiate(store.id, b.dataset.mall, 'position'), 'store-' + store.id);
      else if (act === 'mallEnter' && store) {
        var ePlan = propMallEnterPlan(store.id, b.dataset.mall);
        if (ePlan.ok && !_propConfirm('进驻' + ePlan.offer.name + '？\n入场费 ' + _propMoney(ePlan.entryFee) +
          '、押金 ' + _propMoney(ePlan.deposit) + '，关门搬入 ' + ePlan.closedDays + ' 天。租金保底 ' +
          _propMoney(ePlan.offer.baseMonthly) + '/月 + 营业额 ' + Math.round(ePlan.offer.sharePct * 100) +
          '% 分成，来客约多 ' + Math.round((ePlan.offer.traffic - 1) * 100) + '%。')) return;
        done(propMallEnter(store.id, b.dataset.mall), 'store-' + store.id);
      }
      else if (act === 'mallRenewStart' && store) done(propMallRenewStart(store.id), 'store-' + store.id);
      else if (act === 'mallRenewOffer' && store) {
        var baseEl = document.getElementById('propMallBase-' + store.id);
        var shareEl = document.getElementById('propMallShare-' + store.id);
        var freeEl = document.getElementById('propMallFree-' + store.id);
        var posEl = document.getElementById('propMallPos-' + store.id);
        var termEl2 = document.getElementById('propMallTerm-' + store.id);
        done(propMallRenewOffer(store.id, {
          basePct: baseEl ? parseFloat(baseEl.value) : 0.03,
          shareDelta: shareEl ? parseFloat(shareEl.value) : 0,
          freeMonths: freeEl ? +freeEl.value : 0,
          position: posEl ? posEl.value : 'keep',
          termYears: termEl2 ? +termEl2.value : 3,
        }), 'store-' + store.id);
      }
      else if (act === 'mallRenewAccept' && store) done(propMallRenewAccept(store.id), 'store-' + store.id);
      else if (act === 'mallRenewSign' && store) {
        var rsPlan = propMallRenewSignPlan(store.id);
        if (rsPlan.ok && !_propConfirm('签续约合同？\n' + _propMallTermsText(rsPlan.terms) +
          '。押金共 ' + _propMoney(rsPlan.depositDue) +
          (rsPlan.depositTopUp ? '，补 ' + _propMoney(rsPlan.depositTopUp) : '') +
          (rsPlan.positionFee ? '，主入口位置费 ' + _propMoney(rsPlan.positionFee) : '') +
          '。旧合同到期前照旧交租，' + _propDate(rsPlan.effectiveDay) + '起按新条件交。')) return;
        done(propMallRenewSign(store.id), 'store-' + store.id);
      }
      else if (act === 'mallWithdraw' && store) {
        var wPlan2 = propMallWithdrawPlan(store.id);
        if (wPlan2.ok && !_propConfirm('撤店？\n押金 ' + _propMoney(wPlan2.depositHeld) + ' 扣清场费 ' +
          _propMoney(wPlan2.clearFee) + (wPlan2.penalty ? '、提前退租两个月保底 ' + _propMoney(wPlan2.penalty) : '') +
          '，' + (wPlan2.netBack >= 0 ? '退回 ' + _propMoney(wPlan2.netBack) : '倒贴 ' + _propMoney(-wPlan2.netBack)) +
          '。这家店就关了，不再交租。')) return;
        done(propMallWithdraw(store.id), 'store-' + store.id);
      }
      else if (act === 'devHouse' && store) {
        var hPlan = propDevHousePlan(store.id, b.dataset.project);
        if (hPlan.ok && !_propConfirm('搬进自家楼' + hPlan.projectName + '？\n免租金、免押金，搬运装修 ' +
          _propMoney(hPlan.moveFee) + '、旧押金退回 ' + _propMoney(hPlan.depositBack) +
          '，关门 ' + hPlan.closedDays + ' 天。门店每月省租约 ' + _propMoney(hPlan.savedRentMonthly) +
          '，地产每月少收约 ' + _propMoney(hPlan.forgoneNetMonthly) + '，两边只记一遍。')) return;
        done(propDevHouseStore(store.id, b.dataset.project), 'store-' + store.id);
      }
      else if (act === 'devStart') {
        var dPlan = propDevPlan(_propDevView.city, _propDevView.area, _propDevView.scale);
        if (dPlan.ok && !_propConfirm('拿地开工？\n' + _propDevView.city + _propDevView.area + dPlan.scaleName +
          '：地价 ' + _propMoney(dPlan.landCost) + '、建设约 ' + _propMoney(dPlan.buildCost) +
          '，先付 ' + _propMoney(dPlan.firstPayment) + '，工期约 ' + dPlan.buildDays + ' 天。建成收租，空置风险自担。')) return;
        var _devR = propDevStart(_propDevView.city, _propDevView.area, _propDevView.scale);
        if (_devR && !_devR.ok && _devR.needFounderConfirm && _propConfirm(_devR.reason + '\n\n你确认亲手拍板拿这块地吗？'))
          _devR = propDevStart(_propDevView.city, _propDevView.area, _propDevView.scale, { founderConfirmed: true });
        done(_devR, 'portfolio');
      }
      else if (act === 'devPromo') done(propDevPromo(b.dataset.project), 'portfolio');
      else if (act === 'devMortgage') {
        var dmPlan = propMortgagePlan('project', b.dataset.project);
        if (dmPlan.ok && !_propConfirm('抵押这栋楼？\n估值 ' + _propMoney(dmPlan.value) + '，能借 ' +
          _propMoney(dmPlan.loanAmount) + '，每月还 ' + _propMoney(dmPlan.monthlyPayment) + '。')) return;
        done(propMortgageAsset('project', b.dataset.project), 'portfolio');
      }
      else if (act === 'devSell') {
        var dsPlan = propDevSellPlan(b.dataset.project);
        if (dsPlan.ok && !_propConfirm('整栋卖掉？\n能卖 ' + _propMoney(dsPlan.value) + '，扣费用' +
          (dsPlan.mortgageBalance ? '、还贷款 ' + _propMoney(dsPlan.mortgageBalance) : '') + '后' +
          (dsPlan.netProceeds >= 0 ? '到手 ' + _propMoney(dsPlan.netProceeds) : '倒贴 ' + _propMoney(-dsPlan.netProceeds)) + '。')) return;
        done(propDevSell(b.dataset.project), 'portfolio');
      }
    });
    document.addEventListener('change', function (e) {
      if (!e.target) return;
      if (e.target.id === 'propDevCity') {
        _propDevView.city = e.target.value;
        _propDevView.area = (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES[_propDevView.city] || [])[0];
        _propRerenderPortfolio();
      } else if (e.target.id === 'propDevArea') { _propDevView.area = e.target.value; _propRerenderPortfolio(); }
      else if (e.target.id === 'propDevScale') { _propDevView.scale = e.target.value; _propRerenderPortfolio(); }
    });
  }
} catch (e) {}

/* ================= 注册：GAME.mut.property / GAME.sel.propertyState ================= */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.propertyState = function () { return propState(); };
    GAME.sel.propertyPortfolio = function () { return propPortfolio(); };
    GAME.mut.property = {
      leaseOf: propLeaseOf,
      dailyRent: propDailyRent,
      trafficFactor: propTrafficFactor,
      talkStart: propTalkStart,
      talkOffer: propTalkOffer,
      talkAccept: propTalkAccept,
      leaseLedger: propLeaseLedger,
      leaseRenewAccept: propLeaseRenewAccept,
      leaseClosePlan: propLeaseClosePlan,
      leaseClose: propLeaseClose,
      signPlan: propSignPlan,
      signLease: propSignLease,
      relocatePlan: propRelocatePlan,
      relocate: propRelocate,
      buyPlan: propBuyPlan,
      buyStore: propBuyStore,
      mortgagePlan: propMortgagePlan,
      mortgageAsset: propMortgageAsset,
      sellStorePlan: propSellStorePlan,
      sellStore: propSellStore,
      mallOffers: propMallOffers,
      mallNegotiate: propMallNegotiate,
      mallEnterPlan: propMallEnterPlan,
      mallEnter: propMallEnter,
      mallRenewStart: propMallRenewStart,
      mallRenewOffer: propMallRenewOffer,
      mallRenewAccept: propMallRenewAccept,
      mallRenewSignPlan: propMallRenewSignPlan,
      mallRenewSign: propMallRenewSign,
      mallWithdrawPlan: propMallWithdrawPlan,
      mallWithdraw: propMallWithdraw,
      devHousePlan: propDevHousePlan,
      devHouseStore: propDevHouseStore,
      devPlan: propDevPlan,
      devStart: propDevStart,
      devPromo: propDevPromo,
      devSellPlan: propDevSellPlan,
      devSell: propDevSell,
      portfolio: propPortfolio,
      dayTick: propDayTick,
      restore: propRestore,
      detailHTML: propDetailHTML,
      bindDetail: propBindDetail,
      portfolioHTML: renderPropertyPortfolioCard,
    };
  }
} catch (e) {}
/* 日推进订阅：time 事件推进天数/分钟都会发，propDayTick 按水位幂等自跑。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) {
      try { propDayTick(p && typeof p.day === 'number' ? p.day : propDay()); } catch (e) {}
    });
  }
} catch (e) {}
PROPERTY_READY = true;
