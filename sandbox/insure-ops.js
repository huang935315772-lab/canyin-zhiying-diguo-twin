/* ================= 人力资源中心 · 雇主责任险与工伤理赔（sandbox/insure-ops.js）v3.22 =================
 * 店里切配划伤、后厨烫伤、外送摔车，过去游戏里没人管：不花钱、
 * 不休养、老板也无从提前安排。本文件按真实餐饮用工的账补闭环，
 * 全部老板亲手定、真扣钱、真等天数，不做随机停业整顿那套惩罚：
 *   ① 雇主责任险三档老板亲手定：未投保（开局默认）、基础档、
 *      足额档。法定工伤保险在五险里照旧交着，这份是另外买的
 *      商业险，补公司要担的那截。保费按在职人数（门店员工加
 *      总部在职）按月真扣现金，投保与改档先过大额聚合门，改档
 *      至少隔 30 天；足额档把误工补助与法律费用也保进来，基础
 *      档只保医药与赔偿那截。续保那天现金不够，保单就停了并
 *      明说，不欠保险公司的钱、也不假装还保着；
 *   ② 工伤不靠纯随机：每家店每天的风险读当下真实样子——精简
 *      排班高峰人手紧、店员累得手慢、店况差，风险就升；充足
 *      排班、刚做过安全培训，风险就降。判定用确定性种子（同一
 *      家店同一天算出来永远一样），同日不重复、跳天逐天补判
 *      不漏不重；全公司一天至多一起、一家店三周内至多一起、
 *      一个月至多三起，防刷屏。事件落具体门店与岗位（切配 /
 *      后厨 / 外送），明说发生了什么、伤多重、要休养多久；
 *   ③ 理赔闭环：出事后老板亲手报案（未投保则是亲手赔付），
 *      公司先把医药、误工补助、法律费用整笔垫给员工，保险
 *      公司核定几天后赔款只进公司现金一处（封顶）；未投保时
 *      整笔公司出，投保时公司只出免赔额、没保住的那截与差额，
 *      垫付与赔款分账记，同一笔钱不在两处算。拖过两周没人管，
 *      店里先垫上并明说，不让受伤员工干等。受伤员工休养到日子
 *      返岗，休养期间该店人手紧只经 insureOpsTrafficFactor 一处
 *      轻微影响来客（每人约少百分之一点五、封顶少百分之四点五）；
 *   ④ 安全培训：花钱请人到店里给切配、后厨、外送讲刀具、热油
 *      与送餐安全，真扣钱、等两天办完，办完后三个月这家店工伤
 *      风险明显降，培训记录留台账。
 * 状态挂 GAME.state.cross.insureops（随全量克隆进存档，格式仍
 * 为 1），懒种子：只看不落键、开局零变化（未投保不扣保费、来客
 * 系数恒 1）；旧档没有这一格照常打开。没动过这摊事时日界只判
 * 当天有没有出事、没出事不落键，出事才落账；动过之后跳天逐天
 * 补判（至多回补一年）。与 riskmgmt.js 的财产 / 公众责任 / 营业
 * 中断三类保险错开：那三份保店、保顾客、保停业，这份保员工，
 * 工伤赔款不进那本理赔台账，两边不重复赔同一笔。
 * 文案只写游戏世界里的事（哪家店、谁受了伤、哪天赔款到账）。
 * 集成（集成组）：本文件排在 storeops/storeops.js 之后拼入
 * （只读排班定档记录与店员名单，不调它的函数，未拼入也不报错）；
 * 人力资源页挂 insureOpsMount(el, d) 一行；日界调
 * insureOpsTick(day) 一行（不调也不丢账，打开人力资源页会懒
 * 结算）；读档后调 insureOpsRestore(存档里的 cross.insureops，
 * 旧档传 undefined)。休养人手紧的来客影响接在
 * storeops/storeops.js 的 storeOpsTrafficFactor 里：排班系数
 * _soRosterTrafficFactor 那一行旁加
 * f *= insureOpsTrafficFactor(store, d) 一行——排班系数算的是
 * 老板定的松紧、这里算的是真有人休养不在岗，两件事不重复扣，
 * 本处自带封顶；没接上之前只经 insureOpsEffect 读数，不扰动
 * 现有来客。 */
var INSURE_OPS_PARAMS = {
  changeCooldownDays: 30,   /* 改档至少隔 30 天，防出事前后临时换档 */
  premiumCycleDays: 30,     /* 保费按月扣：投保当天扣第一期，往后每 30 天一期 */
  baseRiskPerDay: 0.0009,   /* 一家标准店一天出工伤的底子（约三年一起） */
  riskCapPerDay: 0.012,     /* 风险再高一天也封顶，防必出事 */
  storeCooldownDays: 21,    /* 一家店三周内至多一起 */
  companyCap30Days: 3,      /* 全公司一个月至多三起，防刷屏 */
  reportGraceDays: 14,      /* 出事两周没人管，店里先垫上 */
  wageLossPerDay: 180,      /* 误工补助每天（元）：休养期间照发一截 */
  trainDays: 2,             /* 安全培训办完要两天：讲课加现场走一遍 */
  trainProtectDays: 90,     /* 培训后三个月风险降 */
  trainRiskMul: 0.45,
  trainBaseCost: 2500, trainPerStaff: 80,
  trafficPerResting: 0.985, /* 一人休养来客约少 1.5% */
  trafficFloor: 0.955,      /* 人手紧影响封顶少 4.5% */
  claimCap: 60, trainCap: 80, logCap: 40,
};
var INSURE_OPS_TIERS = [
  { id: 'none', name: '未投保', perHead: 0, coverRate: 0, deductible: 0, payoutCap: 0,
    coversWage: false, coversLegal: false,
    desc: '员工受伤的医药、误工补助、法律费用，整笔公司自己出。' },
  { id: 'basic', name: '基础档', perHead: 38, coverRate: 0.7, deductible: 2000, payoutCap: 80000,
    coversWage: false, coversLegal: false,
    desc: '医药与赔偿那截，扣掉免赔额后保险公司担七成；误工补助与法律费用公司自己出。' },
  { id: 'full', name: '足额档', perHead: 72, coverRate: 0.9, deductible: 1000, payoutCap: 150000,
    coversWage: true, coversLegal: true,
    desc: '医药、误工补助、法律费用都保，扣掉免赔额后保险公司担九成。' },
];
var INSURE_OPS_ROLES = [
  { id: 'cut', name: '切配员工', w: 0.38,
    hurt: ['切配时刀口划伤手指，缝了几针', '切配时手背被划开一道口子，肌腱受了伤', '切配时手部重伤，送医院做了手术'] },
  { id: 'kitchen', name: '后厨员工', w: 0.40,
    hurt: ['后厨热油溅到手臂，烫起一片水泡', '后厨地面湿滑摔了一跤，腰扭伤了', '后厨蒸汽烫伤手臂和脖子，送医院处理'] },
  { id: 'delivery', name: '外送骑手', w: 0.22,
    hurt: ['送餐路上摔车，手肘和膝盖擦伤', '送餐路上撞伤小腿，骨裂了', '送餐路上出了交通事故，伤得不轻，送医院住院'] },
];
var INSURE_OPS_SEV = [
  null,
  { name: '轻伤', medLo: 3000, medHi: 8000, restLo: 5, restHi: 9, legal: 0, reviewDays: 5 },
  { name: '伤得不轻', medLo: 12000, medHi: 30000, restLo: 14, restHi: 28, legal: 3000, reviewDays: 8 },
  { name: '重伤', medLo: 45000, medHi: 90000, restLo: 40, restHi: 75, legal: 8000, reviewDays: 12 },
];
var ioMsg = '';
function _ioNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _ioBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _ioDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _ioDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _ioMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _ioEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ioCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _ioStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_ioBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _ioStoreById(id) {
  var found = null;
  _ioStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _ioCrew(storeId) {
  try {
    var emp3 = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2) ? GAME.state.sim2.emp3 : null;
    var crew = (emp3 && emp3.staff && Array.isArray(emp3.staff[storeId])) ? emp3.staff[storeId] : null;
    return crew ? crew.filter(function (e) { return e && typeof e === 'object'; }) : [];
  } catch (e) { return []; }
}
function _ioStoreStaff(store) {
  if (store && typeof store.staff === 'number' && isFinite(store.staff) && store.staff > 0) {
    return Math.min(200, Math.floor(store.staff));
  }
  return Math.min(200, _ioCrew(store ? store.id : '').length);
}
function _ioHqHeads() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.employees)
      ? GAME.state.employees.list : null;
    if (!Array.isArray(list)) return 0;
    return list.filter(function (e) { return e && e.status !== '离职'; }).length;
  } catch (e) { return 0; }
}
/* 在职人数：门店员工加总部在职，保费就按这个人头算。 */
function _ioHeads() {
  var storeHeads = _ioStores().reduce(function (n, s) { return n + _ioStoreStaff(s); }, 0);
  var hq = _ioHqHeads();
  return { storeHeads: storeHeads, hqHeads: hq, total: Math.min(5000, storeHeads + hq) };
}
function _ioTier(id) {
  var found = null;
  INSURE_OPS_TIERS.forEach(function (t) { if (t.id === id) found = t; });
  return found;
}
function _ioPremium(tierId, heads) {
  var t = _ioTier(tierId);
  if (!t) return 0;
  return t.perHead * Math.max(0, Math.floor(heads || 0));
}
/* 确定性种子：同一家店同一天算出来永远一样，不掷骰子。 */
function _ioHash01(str) {
  var h = 2166136261;
  var s = String(str);
  for (var i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  h ^= h >>> 13;
  h = Math.imul(h, 0x5bd1e995);
  h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}
function _ioHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.insureops && typeof GAME.state.cross.insureops === 'object' && !Array.isArray(GAME.state.cross.insureops)); } catch (e) { return false; }
}
function _ioBlank(today) {
  return { v: 1, seq: 0, tier: 'none', lastChangeDay: null, nextPremiumDay: null,
    lastRiskDay: today, claims: [], trainJobs: [], trainings: {},
    stats: { premiumsPaid: 0, claimsTotal: 0, paidTotal: 0, payoutTotal: 0, trainingsDone: 0 },
    log: [] };
}
function _ioStoreKeyOk(k) {
  if (_ioBadId(k)) return false;
  if (/^-?\d+$/.test(String(k))) return true;
  return _ioStores().some(function (x) { return String(x.id) === String(k); });
}
/* 坏档清洗：原型键、天文数、重复理赔单收回界内。只清洗已有
 * 状态、不给旧档添新格（只看不落键）。同一家店同一天的工伤只
 * 留一单，赔款不在两单里重复进账。 */
function _ioClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _ioDay();
  st.v = 1;
  st.seq = Math.round(_ioNum(st.seq, 0, 1000000, 0));
  st.tier = _ioTier(st.tier) ? st.tier : 'none';
  st.lastChangeDay = st.lastChangeDay == null ? null
    : Math.min(today, Math.round(_ioNum(st.lastChangeDay, 0, 100000, 0)));
  st.nextPremiumDay = (st.tier === 'none' || st.nextPremiumDay == null) ? null
    : Math.round(_ioNum(st.nextPremiumDay, 0, today + INSURE_OPS_PARAMS.premiumCycleDays,
        today + INSURE_OPS_PARAMS.premiumCycleDays));
  st.lastRiskDay = Math.min(today, Math.round(_ioNum(st.lastRiskDay, 0, 100000, today)));
  var seen = {}, seenEvent = {}, claims = [];
  (Array.isArray(st.claims) ? st.claims : []).forEach(function (c) {
    if (!c || typeof c !== 'object' || Array.isArray(c) || _ioBadId(c.id) || seen[c.id]) return;
    if (['pending', 'reviewing', 'settled'].indexOf(c.status) < 0) return;
    if (_ioBadId(c.storeId)) return;
    var eventDay = Math.min(today, Math.round(_ioNum(c.eventDay, 0, 100000, today)));
    var evKey = String(c.storeId) + '|' + eventDay;
    if (seenEvent[evKey]) return;
    seenEvent[evKey] = 1;
    seen[c.id] = 1;
    var sevCfg = INSURE_OPS_SEV[Math.round(_ioNum(c.sev, 1, 3, 1))];
    var tierCfg = _ioTier(c.tierAtEvent);
    var medCap = sevCfg.medHi;
    if (tierCfg && tierCfg.coverRate > 0) {
      medCap = Math.max(medCap,
        Math.ceil(tierCfg.payoutCap / tierCfg.coverRate) + tierCfg.deductible);
    }
    var medical = Math.round(_ioNum(c.medical, 0, medCap, 0));
    var wageLoss = Math.round(_ioNum(c.wageLoss, 0,
      sevCfg.restHi * INSURE_OPS_PARAMS.wageLossPerDay, 0));
    var legal = Math.round(_ioNum(c.legal, 0, sevCfg.legal, 0));
    var tier = _ioTier(c.tierAtEvent) ? c.tierAtEvent : 'none';
    var status = c.status;
    if (tier === 'none' && status === 'reviewing') status = c.reportDay == null ? 'pending' : 'settled';
    claims.push({
      id: String(c.id), storeId: c.storeId,
      storeName: String(c.storeName || '门店').slice(0, 60),
      role: INSURE_OPS_ROLES.some(function (r) { return r.id === c.role; }) ? c.role : 'kitchen',
      sev: Math.round(_ioNum(c.sev, 1, 3, 1)),
      eventDay: eventDay,
      desc: String(c.desc || '员工受了伤').slice(0, 160),
      medical: medical, wageLoss: wageLoss, legal: legal,
      total: medical + wageLoss + legal,
      tierAtEvent: tier,
      /* 赔款按出事档位复算，不认存档里写的数，防改档套赔款 */
      expectedPayout: _ioPayoutOf(tier, medical, wageLoss, legal),
      status: status,
      reportDay: c.reportDay == null ? null : Math.min(today, Math.round(_ioNum(c.reportDay, 0, 100000, eventDay))),
      dueDay: status === 'reviewing'
        ? Math.min(
            (c.reportDay == null ? today
              : Math.min(today, Math.round(_ioNum(c.reportDay, 0, 100000, eventDay)))) + sevCfg.reviewDays,
            Math.round(_ioNum(c.dueDay, 0, today + 366, today + sevCfg.reviewDays)))
        : (c.dueDay == null ? null : Math.round(_ioNum(c.dueDay, 0, today + 366, today))),
      payout: Math.min(_ioPayoutOf(tier, medical, wageLoss, legal),
        Math.round(_ioNum(c.payout, 0, 1000000, 0))),
      restUntilDay: Math.round(_ioNum(c.restUntilDay, eventDay, eventDay + sevCfg.restHi, eventDay)),
      returned: !!c.returned, overdueLogged: !!c.overdueLogged,
    });
  });
  st.claims = claims.slice(0, INSURE_OPS_PARAMS.claimCap);
  var tseen = {}, jobs = [];
  (Array.isArray(st.trainJobs) ? st.trainJobs : []).forEach(function (j) {
    if (!j || typeof j !== 'object' || Array.isArray(j) || _ioBadId(j.id) || tseen[j.id]) return;
    if (!_ioStoreKeyOk(j.storeId)) return;
    if (jobs.some(function (x) { return String(x.storeId) === String(j.storeId); })) return;
    tseen[j.id] = 1;
    jobs.push({
      id: String(j.id), storeId: j.storeId,
      storeName: String(j.storeName || '门店').slice(0, 60),
      startDay: Math.min(today, Math.round(_ioNum(j.startDay, 0, 100000, today))),
      dueDay: Math.round(_ioNum(j.dueDay, 0, today + 366, today)),
      cost: Math.round(_ioNum(j.cost, 0, 10000000, 0)),
    });
  });
  st.trainJobs = jobs.slice(0, INSURE_OPS_PARAMS.trainCap);
  var trainings = {};
  var rawT = (st.trainings && typeof st.trainings === 'object' && !Array.isArray(st.trainings)) ? st.trainings : {};
  Object.keys(rawT).slice(0, 200).forEach(function (k) {
    if (!_ioStoreKeyOk(k)) return;
    var v = rawT[k];
    if (!v || typeof v !== 'object' || Array.isArray(v)) return;
    var trainLast = Math.min(today, Math.round(_ioNum(v.lastDay, 0, 100000, 0)));
    trainings[k] = {
      lastDay: trainLast,
      protectUntilDay: Math.round(_ioNum(v.protectUntilDay, 0,
        trainLast + INSURE_OPS_PARAMS.trainProtectDays, 0)),
      count: Math.round(_ioNum(v.count, 0, 1000, 0)),
    };
  });
  st.trainings = trainings;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    premiumsPaid: Math.round(_ioNum(stats.premiumsPaid, 0, 100000000, 0)),
    claimsTotal: Math.round(_ioNum(stats.claimsTotal, 0, 100000, 0)),
    paidTotal: Math.round(_ioNum(stats.paidTotal, 0, 100000000, 0)),
    payoutTotal: Math.round(_ioNum(stats.payoutTotal, 0, 100000000, 0)),
    trainingsDone: Math.round(_ioNum(stats.trainingsDone, 0, 100000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, INSURE_OPS_PARAMS.logCap).map(function (x) { return { day: Math.round(_ioNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 220) }; });
  return st;
}
function _ioPayoutCapOf(tierId) {
  var t = _ioTier(tierId);
  return t ? t.payoutCap : 0;
}
function _ioPeek() {
  if (!_ioHasState()) return null;
  try { return _ioClean(GAME.state.cross.insureops); } catch (e) { return null; }
}
function _ioEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_ioHasState()) GAME.state.cross.insureops = _ioBlank(_ioDay());
  return _ioClean(GAME.state.cross.insureops);
}
/* 读档后以存档为准：传存档里的 insureops，旧档传 undefined 删掉残留。 */
function insureOpsRestore(saved) {
  if (arguments.length === 0) return _ioPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.insureops = _ioClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.insureops;
  }
  return _ioPeek();
}
function _ioLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > INSURE_OPS_PARAMS.logCap) st.log.length = INSURE_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('人力资源中心', '人事', text, '用工'); } catch (e) {}
}
function _ioSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'insureops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
function _ioEarn(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(amount, why, { acct: 'labor', bizRef: { type: 'insureops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _ioGate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _ioMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _ioGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _ioOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}

/* 一家店当天的排班松紧：只读排班定档记录，没定过就是标准排班。 */
function _ioRosterMode(storeId, day) {
  try {
    var so = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.storeops : null;
    var rec = (so && so.roster && so.roster.byStore) ? so.roster.byStore[String(storeId)] : null;
    if (!rec || ['lean', 'standard', 'full'].indexOf(rec.mode) < 0) return 'standard';
    if (typeof rec.sinceDay === 'number' && day <= rec.sinceDay) return 'standard';
    return rec.mode;
  } catch (e) { return 'standard'; }
}
function _ioAvgFatigue(storeId) {
  var crew = _ioCrew(storeId).filter(function (e) { return typeof e.fatigue === 'number' && isFinite(e.fatigue); });
  if (!crew.length) return null;
  return crew.reduce(function (n, e) { return n + Math.max(0, Math.min(100, e.fatigue)); }, 0) / crew.length;
}
function _ioTrainedUntil(st, storeId) {
  if (!st) return null;
  var t = st.trainings[String(storeId)];
  return t ? t.protectUntilDay : null;
}
/* 一家店某天的工伤风险（只读现算）：排班松紧、店员累不累、店况、
 * 刚做过安全培训没有、在岗人数多少，一起看。 */
function insureOpsRiskOf(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _ioStoreById(storeOrId);
  if (!store) return null;
  var d = (day == null) ? _ioDay() : Math.round(_ioNum(day, 0, 100000, _ioDay()));
  var st = _ioPeek();
  var roster = _ioRosterMode(store.id, d);
  var fatigue = _ioAvgFatigue(store.id);
  var health = (typeof store.health === 'number' && isFinite(store.health)) ? store.health : 85;
  var staff = _ioStoreStaff(store);
  var trainedUntil = _ioTrainedUntil(st, store.id);
  var trained = trainedUntil != null && trainedUntil >= d;
  var mul = 1, reasons = [];
  if (roster === 'lean') { mul *= 2.2; reasons.push('精简排班，高峰人手紧'); }
  else if (roster === 'full') { mul *= 0.7; reasons.push('充足排班，人手跟得上'); }
  if (fatigue != null && fatigue >= 70) { mul *= 2; reasons.push('店里人累得手慢'); }
  else if (fatigue != null && fatigue >= 55) { mul *= 1.5; reasons.push('店里人有些累'); }
  else if (fatigue != null && fatigue <= 35) { mul *= 0.8; reasons.push('店里人状态松快'); }
  if (health < 70) { mul *= 1.8; reasons.push('店况差，地面设备都容易出岔子'); }
  else if (health < 80) { mul *= 1.35; reasons.push('店况一般'); }
  else if (health >= 90) { mul *= 0.85; reasons.push('店况好'); }
  if (trained) { mul *= INSURE_OPS_PARAMS.trainRiskMul; reasons.push('刚做过安全培训，大家记着规矩'); }
  mul *= Math.max(0.6, Math.min(1.8, (staff || 12) / 12));
  var p = Math.min(INSURE_OPS_PARAMS.riskCapPerDay, INSURE_OPS_PARAMS.baseRiskPerDay * mul);
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    day: d, p: p, mul: Math.round(mul * 100) / 100,
    roster: roster, avgFatigue: fatigue == null ? null : Math.round(fatigue),
    health: health, staff: staff, trained: trained, trainedUntil: trainedUntil,
    reasons: reasons,
    open: !store.status || store.status === '营业中',
  };
}
/* 赔款分账：垫付整笔、赔款一处进账，公司净担 = 整笔 − 赔款。
 * 基础档只保医药那截，足额档医药、误工、法律都保；都先扣免赔
 * 额再按成数、封顶。未投保赔款为 0，整笔公司出。 */
function _ioPayoutOf(tierId, medical, wageLoss, legal) {
  var t = _ioTier(tierId);
  if (!t || t.id === 'none') return 0;
  var eligible = medical + (t.coversWage ? wageLoss : 0) + (t.coversLegal ? legal : 0);
  return Math.min(t.payoutCap, Math.max(0, Math.round((eligible - t.deductible) * t.coverRate)));
}
function _ioRoleOf(id) {
  var found = INSURE_OPS_ROLES[1];
  INSURE_OPS_ROLES.forEach(function (r) { if (r.id === id) found = r; });
  return found;
}
function _ioClaimRow(c, today) {
  var role = _ioRoleOf(c.role);
  var tier = _ioTier(c.tierAtEvent);
  return {
    id: c.id, storeId: c.storeId, storeName: c.storeName,
    role: c.role, roleName: role.name, sev: c.sev, sevName: INSURE_OPS_SEV[c.sev].name,
    eventDay: c.eventDay, eventTxt: _ioDate(c.eventDay), desc: c.desc,
    medical: c.medical, wageLoss: c.wageLoss, legal: c.legal, total: c.total,
    tierAtEvent: c.tierAtEvent, tierName: tier ? tier.name : '未投保',
    expectedPayout: c.expectedPayout, payout: c.payout,
    companyNet: c.status === 'settled' ? c.total - c.payout : null,
    status: c.status,
    statusTxt: c.status === 'pending'
      ? (c.tierAtEvent === 'none' ? '等你赔付员工' : '等你报案')
      : c.status === 'reviewing' ? '保险公司核定中，' + _ioDate(c.dueDay) + ' 赔款到账'
      : (c.tierAtEvent === 'none' ? '公司已全额赔付' : '赔款已到账'),
    reportDay: c.reportDay, dueDay: c.dueDay, dueTxt: c.dueDay == null ? '' : _ioDate(c.dueDay),
    restUntilDay: c.restUntilDay, restUntilTxt: _ioDate(c.restUntilDay),
    resting: today < c.restUntilDay, returned: c.returned,
    overdue: c.status === 'pending' && today - c.eventDay >= INSURE_OPS_PARAMS.reportGraceDays,
  };
}
/* 一屏读数（只读）：档位、月保费、在保人数、理赔台账、培训状态。
 * 不落键、不扣钱。 */
function insureOpsView() {
  var today = _ioDay();
  var st = _ioPeek();
  var heads = _ioHeads();
  var tierId = st ? st.tier : 'none';
  var tier = _ioTier(tierId);
  var claims = (st ? st.claims : []).map(function (c) { return _ioClaimRow(c, today); });
  claims.sort(function (a, b) { return b.eventDay - a.eventDay; });
  var trainJobs = st ? st.trainJobs : [];
  var storeRows = _ioStores().map(function (s) {
    var risk = insureOpsRiskOf(s, today);
    var job = null;
    trainJobs.forEach(function (j) { if (String(j.storeId) === String(s.id)) job = j; });
    var rec = st ? st.trainings[String(s.id)] : null;
    var cost = Math.round((INSURE_OPS_PARAMS.trainBaseCost +
      INSURE_OPS_PARAMS.trainPerStaff * _ioStoreStaff(s)) / 100) * 100;
    return {
      storeId: s.id, storeName: String(s.name || '未命名门店'),
      staff: _ioStoreStaff(s), risk: risk,
      training: job ? { dueDay: job.dueDay, dueTxt: _ioDate(job.dueDay) } : null,
      trainedUntil: rec ? rec.protectUntilDay : null,
      trainedUntilTxt: rec ? _ioDate(rec.protectUntilDay) : '',
      trainCount: rec ? rec.count : 0,
      trainCost: cost,
      resting: claims.filter(function (c) { return String(c.storeId) === String(s.id) && c.resting; }).length,
    };
  });
  storeRows.sort(function (a, b) { return (b.risk ? b.risk.p : 0) - (a.risk ? a.risk.p : 0); });
  return {
    today: today, dateTxt: _ioDate(today), engaged: !!st,
    tier: tierId, tierName: tier.name, tierDesc: tier.desc,
    tiers: INSURE_OPS_TIERS.map(function (t) {
      return { id: t.id, name: t.name, desc: t.desc, perHead: t.perHead,
        monthly: _ioPremium(t.id, heads.total), current: t.id === tierId };
    }),
    heads: heads, insuredHeads: tierId === 'none' ? 0 : heads.total,
    monthlyPremium: _ioPremium(tierId, heads.total),
    nextPremiumDay: st ? st.nextPremiumDay : null,
    nextPremiumTxt: (st && st.nextPremiumDay != null) ? _ioDate(st.nextPremiumDay) : '',
    cooldownLeft: (st && st.lastChangeDay != null)
      ? Math.max(0, INSURE_OPS_PARAMS.changeCooldownDays - (today - st.lastChangeDay)) : 0,
    claims: claims,
    pendingClaims: claims.filter(function (c) { return c.status === 'pending'; }),
    reviewingClaims: claims.filter(function (c) { return c.status === 'reviewing'; }),
    settledClaims: claims.filter(function (c) { return c.status === 'settled'; }),
    restingTotal: claims.filter(function (c) { return c.resting; }).length,
    stores: storeRows,
    stats: st ? st.stats : { premiumsPaid: 0, claimsTotal: 0, paidTotal: 0, payoutTotal: 0, trainingsDone: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function insureOpsKpis() {
  var v = insureOpsView();
  return [
    ['雇主责任险', v.tierName],
    ['月保费', v.tier === 'none' ? '没在交' : _ioMoney(v.monthlyPremium)],
    ['在保人数', v.tier === 'none' ? '没人保着' : v.insuredHeads + ' 人'],
    ['待处理工伤', v.pendingClaims.length ? v.pendingClaims.length + ' 起等你办' : '暂无'],
  ];
}
/* 因果单一出口：休养不在岗的人数与来客影响只从这里读。
 * 没出过事时恒为 1，开局零变化。 */
function insureOpsTrafficFactor(storeOrId, day) {
  var st = _ioPeek();
  if (!st) return 1;
  var storeId = (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId;
  if (_ioBadId(storeId)) return 1;
  var d = (day == null) ? _ioDay() : Math.round(_ioNum(day, 0, 100000, _ioDay()));
  var resting = st.claims.filter(function (c) {
    return String(c.storeId) === String(storeId) && d >= c.eventDay && d < c.restUntilDay;
  }).length;
  if (!resting) return 1;
  return Math.max(INSURE_OPS_PARAMS.trafficFloor,
    Math.pow(INSURE_OPS_PARAMS.trafficPerResting, resting));
}
function insureOpsEffect() {
  var v = insureOpsView();
  var byStore = {};
  v.stores.forEach(function (s) {
    var f = insureOpsTrafficFactor(s.storeId, v.today);
    if (f < 1) byStore[String(s.storeId)] = Math.round(f * 10000) / 10000;
  });
  return {
    engaged: v.engaged, tier: v.tier, monthlyPremium: v.monthlyPremium,
    insuredHeads: v.insuredHeads, pendingClaims: v.pendingClaims.length,
    reviewingClaims: v.reviewingClaims.length, restingTotal: v.restingTotal,
    trafficByStore: byStore,
    premiumsPaid: v.stats.premiumsPaid, paidTotal: v.stats.paidTotal,
    payoutTotal: v.stats.payoutTotal,
    companyNetTotal: v.stats.paidTotal - v.stats.payoutTotal,
  };
}
/* 某天判一家店出不出事：种子定数、风险定线，频率封顶在调用处。 */
function _ioRollStore(store, day) {
  var risk = insureOpsRiskOf(store, day);
  if (!risk || !risk.open) return null;
  var roll = _ioHash01('insure|' + day + '|' + store.id);
  if (roll >= risk.p) return null;
  var sevRoll = _ioHash01('insure-sev|' + day + '|' + store.id);
  var sev = sevRoll < 0.62 ? 1 : sevRoll < 0.9 ? 2 : 3;
  var roleRoll = _ioHash01('insure-role|' + day + '|' + store.id);
  var role = INSURE_OPS_ROLES[INSURE_OPS_ROLES.length - 1], acc = 0;
  for (var i = 0; i < INSURE_OPS_ROLES.length; i++) {
    acc += INSURE_OPS_ROLES[i].w;
    if (roleRoll < acc) { role = INSURE_OPS_ROLES[i]; break; }
  }
  var cfg = INSURE_OPS_SEV[sev];
  var medRoll = _ioHash01('insure-med|' + day + '|' + store.id);
  var restRoll = _ioHash01('insure-rest|' + day + '|' + store.id);
  var medical = Math.round((cfg.medLo + medRoll * (cfg.medHi - cfg.medLo)) / 100) * 100;
  var restDays = cfg.restLo + Math.floor(restRoll * (cfg.restHi - cfg.restLo + 1));
  return { store: store, risk: risk, roll: roll, sev: sev, role: role,
    medical: medical, restDays: restDays, wageLoss: restDays * INSURE_OPS_PARAMS.wageLossPerDay,
    legal: cfg.legal };
}
function _ioMakeClaim(st, hit, day) {
  var storeName = String(hit.store.name || '未命名门店');
  var total = hit.medical + hit.wageLoss + hit.legal;
  var payout = _ioPayoutOf(st.tier, hit.medical, hit.wageLoss, hit.legal);
  var claim = {
    id: 'io-' + (++st.seq), storeId: hit.store.id, storeName: storeName,
    role: hit.role.id, sev: hit.sev, eventDay: day,
    desc: hit.role.hurt[hit.sev - 1],
    medical: hit.medical, wageLoss: hit.wageLoss, legal: hit.legal, total: total,
    tierAtEvent: st.tier, expectedPayout: payout, status: 'pending',
    reportDay: null, dueDay: null, payout: 0,
    restUntilDay: day + hit.restDays, returned: false, overdueLogged: false,
  };
  st.claims.unshift(claim);
  if (st.claims.length > INSURE_OPS_PARAMS.claimCap) st.claims.length = INSURE_OPS_PARAMS.claimCap;
  st.stats.claimsTotal++;
  var tierTxt = st.tier === 'none'
    ? '眼下没投保，这笔 ' + _ioMoney(total) + ' 整笔公司出，你亲手赔付员工。'
    : '已投' + _ioTier(st.tier).name + '，你亲手报案，公司先垫 ' + _ioMoney(total) +
      '，保险公司核定后约赔回 ' + _ioMoney(payout) + '，公司净担约 ' + _ioMoney(total - payout) + '。';
  _ioLog(st, day, storeName + '一名' + hit.role.name + hit.role.hurt[hit.sev - 1] +
    '（' + INSURE_OPS_SEV[hit.sev].name + '），医药约 ' + _ioMoney(hit.medical) +
    '、休养到 ' + _ioDate(claim.restUntilDay) + ' 返岗，误工补助 ' + _ioMoney(hit.wageLoss) +
    (hit.legal ? '、法律费用 ' + _ioMoney(hit.legal) : '') + '。' + tierTxt +
    '休养这阵子店里人手紧一些。');
  return claim;
}
/* 报案 / 赔付的共同落账：公司先整笔垫给员工，投保的等核定赔款
 * 进现金一处，未投保当场了结。钱没垫出去就不改状态。 */
function _ioSettleClaim(st, claim, day, auto) {
  if (!_ioSpend(claim.total, claim.storeName + '工伤垫付：医药、误工补助' + (claim.legal ? '与法律费用' : ''))) {
    return false;
  }
  st.stats.paidTotal += claim.total;
  claim.reportDay = day;
  if (claim.tierAtEvent === 'none') {
    claim.status = 'settled';
    claim.payout = 0;
    _ioLog(st, day, (auto ? '拖过两周没人管，店里先垫上了：' : '') + claim.storeName +
      '那名' + _ioRoleOf(claim.role).name + '的工伤整笔 ' + _ioMoney(claim.total) +
      ' 已赔付员工，没投保，这笔公司全额担了，人安心休养到 ' + _ioDate(claim.restUntilDay) + '。');
  } else {
    claim.status = 'reviewing';
    claim.dueDay = day + INSURE_OPS_SEV[claim.sev].reviewDays;
    _ioLog(st, day, (auto ? '拖过两周没人管，店里先垫上并报了案：' : '已向保险公司报案：') +
      claim.storeName + '那名' + _ioRoleOf(claim.role).name + '的工伤公司先垫 ' +
      _ioMoney(claim.total) + ' 给员工，保险公司核定中，' + _ioDate(claim.dueDay) +
      ' 约赔回 ' + _ioMoney(claim.expectedPayout) + ' 进公司现金。');
  }
  return true;
}

/* 日界 / 懒结算：逐天补判工伤、扣续保保费、办结培训、赔款到账、
 * 员工返岗、拖久的工伤先垫上。重复调用不重复判、不重复入账。
 * 没动过这摊事时只判当天：没出事不落键，出事才落账。 */
function insureOpsTick(day) {
  var out = { claims: [], payouts: 0, premiums: 0, lapsed: false, trainingsDone: 0, returned: 0 };
  var today = (day == null) ? _ioDay() : Math.round(_ioNum(day, 0, 100000, _ioDay()));
  if (!_ioHasState()) {
    var hits = [];
    _ioStores().forEach(function (s) {
      var hit = _ioRollStore(s, today);
      if (hit) hits.push(hit);
    });
    if (!hits.length) return out;
    hits.sort(function (a, b) { return (a.roll / a.risk.p) - (b.roll / b.risk.p); });
    var st0 = _ioEnsure();
    if (!st0) return out;
    st0.lastRiskDay = today;
    out.claims.push(_ioMakeClaim(st0, hits[0], today).id);
    return out;
  }
  var st = _ioEnsure();
  if (!st) return out;
  if (today <= st.lastRiskDay) {
    /* 同日重复调：只补办到期事项，不重复判工伤、不重复扣保费 */
    _ioSettleDue(st, today, out);
    return out;
  }
  var from = Math.max(st.lastRiskDay, today - 366);
  for (var d = from + 1; d <= today; d++) {
    /* 续保：到日子按当下在职人数扣一期，扣不动保单就停 */
    if (st.tier !== 'none' && st.nextPremiumDay != null && d >= st.nextPremiumDay) {
      var premium = _ioPremium(st.tier, _ioHeads().total);
      if (premium > 0 && _ioSpend(premium, '雇主责任险保费（' + _ioTier(st.tier).name + '，' + _ioHeads().total + ' 人）')) {
        st.stats.premiumsPaid += premium;
        out.premiums += premium;
        st.nextPremiumDay = d + INSURE_OPS_PARAMS.premiumCycleDays;
        _ioLog(st, d, '雇主责任险续上了（' + _ioTier(st.tier).name + '）：按在职 ' +
          _ioHeads().total + ' 人扣了这期保费 ' + _ioMoney(premium) + '，下一期 ' +
          _ioDate(st.nextPremiumDay) + ' 扣。');
      } else if (premium <= 0) {
        st.nextPremiumDay = d + INSURE_OPS_PARAMS.premiumCycleDays;
      } else {
        var lapsedTier = _ioTier(st.tier).name;
        st.tier = 'none';
        st.nextPremiumDay = null;
        st.lastChangeDay = null;
        out.lapsed = true;
        _ioLog(st, d, '雇主责任险（' + lapsedTier + '）这期保费 ' + _ioMoney(premium) +
          ' 账上现金不够扣，保单先停了：从今天起员工受伤整笔公司出。现金宽裕了再亲手投回来。');
      }
    }
    /* 当天工伤判定：频率封顶后至多一起 */
    var recent30 = st.claims.filter(function (c) { return c.eventDay > d - 30 && c.eventDay <= d; }).length;
    if (recent30 < INSURE_OPS_PARAMS.companyCap30Days) {
      var dayHits = [];
      _ioStores().forEach(function (s) {
        var lastAtStore = null;
        st.claims.forEach(function (c) {
          if (String(c.storeId) === String(s.id) && (lastAtStore == null || c.eventDay > lastAtStore)) {
            lastAtStore = c.eventDay;
          }
        });
        if (lastAtStore != null && d - lastAtStore < INSURE_OPS_PARAMS.storeCooldownDays) return;
        var hit = _ioRollStore(s, d);
        if (hit) dayHits.push(hit);
      });
      if (dayHits.length) {
        dayHits.sort(function (a, b) { return (a.roll / a.risk.p) - (b.roll / b.risk.p); });
        out.claims.push(_ioMakeClaim(st, dayHits[0], d).id);
      }
    }
    st.lastRiskDay = d;
    _ioSettleDue(st, d, out);
  }
  return out;
}
/* 到期事项：培训办结、赔款到账、返岗、拖久先垫。赔款没进账就
 * 留单下次再办，不假装了结。 */
function _ioSettleDue(st, day, out) {
  var remainJobs = [];
  st.trainJobs.forEach(function (j) {
    if (j.dueDay > day) { remainJobs.push(j); return; }
    var doneDay = Math.min(j.dueDay, day);
    var old = st.trainings[String(j.storeId)];
    st.trainings[String(j.storeId)] = {
      lastDay: doneDay,
      protectUntilDay: doneDay + INSURE_OPS_PARAMS.trainProtectDays,
      count: (old ? old.count : 0) + 1,
    };
    st.stats.trainingsDone++;
    out.trainingsDone++;
    _ioLog(st, doneDay, j.storeName + '安全培训办完了：切配、后厨、外送都讲了刀具、热油与送餐的规矩，' +
      '往后三个月（到 ' + _ioDate(doneDay + INSURE_OPS_PARAMS.trainProtectDays) + '）这家店出工伤的可能明显降。');
  });
  st.trainJobs = remainJobs;
  st.claims.forEach(function (c) {
    if (c.status === 'reviewing' && c.dueDay != null && c.dueDay <= day) {
      if (c.expectedPayout > 0 &&
          !_ioEarn(c.expectedPayout, '雇主责任险赔款：' + c.storeName + '工伤理赔')) {
        return; /* 赔款没进账留单，不假装了结 */
      }
      c.status = 'settled';
      c.payout = c.expectedPayout;
      st.stats.payoutTotal += c.payout;
      out.payouts += c.payout;
      _ioLog(st, Math.min(c.dueDay, day), '保险公司核定完了：' + c.storeName + '那名' +
        _ioRoleOf(c.role).name + '的工伤赔款 ' + _ioMoney(c.payout) + ' 已进公司现金。' +
        '这起整笔 ' + _ioMoney(c.total) + '，公司净担 ' + _ioMoney(c.total - c.payout) +
        '（免赔额与没保住的那截）。');
    }
    if (c.status === 'pending' && day - c.eventDay >= INSURE_OPS_PARAMS.reportGraceDays) {
      if (!_ioSettleClaim(st, c, day, true) && !c.overdueLogged) {
        c.overdueLogged = true;
        _ioLog(st, day, c.storeName + '那名' + _ioRoleOf(c.role).name + '的工伤拖了两周，' +
          '账上现金不够垫这笔 ' + _ioMoney(c.total) + '，员工还等着，赶紧把现金腾出来亲手办。');
      }
    }
    if (!c.returned && day >= c.restUntilDay) {
      c.returned = true;
      out.returned++;
      _ioLog(st, c.restUntilDay, c.storeName + '那名' + _ioRoleOf(c.role).name +
        '休养好了，今天返岗，店里人手齐了。');
    }
  });
}
/* 老板亲手定档：先校验、看现金、过大额门，全过了才落键真扣钱。
 * 拒绝时不落键、一分不动。改档当期保费整期扣、不退旧档的钱。 */
function insureOpsSetTier(tierId, opts) {
  opts = _ioOpts(opts);
  var tier = _ioTier(tierId);
  if (!tier) return { ok: false, reason: 'none', msg: '没找着这一档，先选未投保、基础档或足额档。' };
  insureOpsTick();
  var today = _ioDay();
  var v = insureOpsView();
  if (tierId === v.tier) {
    return { ok: false, reason: 'active', msg: '眼下就是' + tier.name + '，不用重复定。' };
  }
  if (v.cooldownLeft > 0) {
    return { ok: false, reason: 'active', msg: '上次改档还没满一个月，再过 ' + v.cooldownLeft +
      ' 天才能改，免得保单跟着出事与否来回换。眼下是' + v.tierName + '，照这个档保着。' };
  }
  var premium = _ioPremium(tierId, v.heads.total);
  if (tierId !== 'none' && v.heads.total <= 0) {
    return { ok: false, reason: 'none', msg: '眼下还没有在职员工，没人可保，先把人招齐再投。' };
  }
  var what = tierId === 'none' ? '停掉雇主责任险' : '投雇主责任险' + tier.name;
  if (premium > 0) {
    var cash = _ioCash();
    if (cash != null && cash < premium) {
      return { ok: false, reason: 'cash', cost: premium, cash: cash, msg: '账上现金只有 ' + _ioMoney(cash) + '，' + what + '第一期保费要 ' + _ioMoney(premium) + '，先把现金腾出来再投，一分没动。' };
    }
    var blocked = _ioGate(premium, opts, what);
    if (blocked) return blocked;
    if (!_ioSpend(premium, '雇主责任险保费（' + tier.name + '，' + v.heads.total + ' 人）')) {
      _ioGateRollback(opts);
      return { ok: false, reason: 'cash', cost: premium, msg: what + '没办成，钱一分没动，稍后再办。' };
    }
    try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  }
  var st = _ioEnsure();
  st.tier = tierId;
  st.lastChangeDay = today;
  st.nextPremiumDay = tierId === 'none' ? null : today + INSURE_OPS_PARAMS.premiumCycleDays;
  if (premium > 0) st.stats.premiumsPaid += premium;
  var text = tierId === 'none'
    ? '雇主责任险停了：往后员工受伤的医药、误工补助、法律费用整笔公司出。已经出的事照出事那天的档办，不受影响。'
    : '雇主责任险投上了' + tier.name + '：在职 ' + v.heads.total + ' 人都保着（门店 ' +
      v.heads.storeHeads + ' 人、总部 ' + v.heads.hqHeads + ' 人），第一期保费 ' +
      _ioMoney(premium) + ' 已扣，下一期 ' + _ioDate(st.nextPremiumDay) + ' 按当下人数扣。' + tier.desc;
  _ioLog(st, today, text);
  return { ok: true, tier: tierId, cost: premium, heads: v.heads.total,
    nextPremiumDay: st.nextPremiumDay, msg: '✔ ' + text };
}
/* 老板亲手报案 / 赔付：整笔垫给员工，投保的等核定赔款。 */
function insureOpsReportClaim(claimId, opts) {
  opts = _ioOpts(opts);
  if (_ioBadId(claimId)) return { ok: false, reason: 'none', msg: '没找着这一单，先看工伤台账再办。' };
  insureOpsTick();
  var st = _ioPeek();
  var claim = null;
  if (st) st.claims.forEach(function (c) { if (c.id === String(claimId)) claim = c; });
  if (!claim) return { ok: false, reason: 'none', msg: '这一单不在台账上，不用再花钱。' };
  if (claim.status === 'reviewing') {
    return { ok: false, reason: 'active', msg: '这一单已经报案了，保险公司核定中，' + _ioDate(claim.dueDay) + ' 约赔回 ' + _ioMoney(claim.expectedPayout) + '，先等赔款到账。' };
  }
  if (claim.status === 'settled') {
    return { ok: false, reason: 'none', msg: '这一单已经了结了，不重复赔。' };
  }
  var what = claim.tierAtEvent === 'none'
    ? '赔付' + claim.storeName + '工伤员工'
    : '给' + claim.storeName + '工伤报案并垫付';
  var cash = _ioCash();
  if (cash != null && cash < claim.total) {
    return { ok: false, reason: 'cash', cost: claim.total, cash: cash, msg: '账上现金只有 ' + _ioMoney(cash) + '，' + what + '要垫 ' + _ioMoney(claim.total) + '，先把现金腾出来再办，一分没动，员工还等着。' };
  }
  var blocked = _ioGate(claim.total, opts, what);
  if (blocked) return blocked;
  var st2 = _ioEnsure();
  var live = null;
  st2.claims.forEach(function (c) { if (c.id === claim.id) live = c; });
  if (!live || !_ioSettleClaim(st2, live, _ioDay(), false)) {
    _ioGateRollback(opts);
    return { ok: false, reason: 'cash', cost: claim.total, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var text = live.tierAtEvent === 'none'
    ? live.storeName + '工伤整笔 ' + _ioMoney(live.total) + ' 已赔付员工，没投保，公司全额担了。'
    : live.storeName + '工伤已报案，公司先垫 ' + _ioMoney(live.total) + '，' +
      _ioDate(live.dueDay) + ' 约赔回 ' + _ioMoney(live.expectedPayout) + '。';
  return { ok: true, id: live.id, cost: live.total, expectedPayout: live.expectedPayout,
    dueDay: live.dueDay, msg: '✔ ' + text };
}
/* 给一家店做安全培训：真扣钱、等两天办完，三个月风险降。 */
function insureOpsTrain(storeId, opts) {
  opts = _ioOpts(opts);
  if (_ioBadId(storeId)) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再办。' };
  insureOpsTick();
  var today = _ioDay();
  var v = insureOpsView();
  var row = null;
  v.stores.forEach(function (s) { if (String(s.storeId) === String(storeId)) row = s; });
  if (!row) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再办。' };
  if (row.training) {
    return { ok: false, reason: 'active', msg: row.storeName + '安全培训正在办，' + row.training.dueTxt + ' 办完，先等这一轮。' };
  }
  if (row.trainedUntil != null && row.trainedUntil - today > 30) {
    return { ok: false, reason: 'active', msg: row.storeName + '刚做过安全培训，规矩还热着，到 ' + row.trainedUntilTxt + ' 前风险都降着，快到期再续。' };
  }
  var what = '给' + row.storeName + '做安全培训';
  var cash = _ioCash();
  if (cash != null && cash < row.trainCost) {
    return { ok: false, reason: 'cash', cost: row.trainCost, cash: cash, msg: '账上现金只有 ' + _ioMoney(cash) + '，' + what + '要 ' + _ioMoney(row.trainCost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _ioGate(row.trainCost, opts, what);
  if (blocked) return blocked;
  if (!_ioSpend(row.trainCost, what + '（切配、后厨、外送安全）')) {
    _ioGateRollback(opts);
    return { ok: false, reason: 'cash', cost: row.trainCost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var st = _ioEnsure();
  var job = { id: 'io-' + (++st.seq), storeId: row.storeId, storeName: row.storeName,
    startDay: today, dueDay: today + INSURE_OPS_PARAMS.trainDays, cost: row.trainCost };
  st.trainJobs.push(job);
  var text = row.storeName + '安全培训安排上了：请人来讲刀具、热油与送餐的规矩，花了 ' +
    _ioMoney(row.trainCost) + '，' + _ioDate(job.dueDay) + ' 办完，往后三个月这家店出工伤的可能明显降。';
  _ioLog(st, today, text);
  return { ok: true, id: job.id, cost: row.trainCost, dueDay: job.dueDay, msg: '✔ ' + text };
}

/* 保险卡：档位、月保费、在保人数、工伤台账、培训状态摆在眼前。
 * 打开时先懒结算，与日界同一套账；没动过这摊事时只看不落键。 */
function insureOpsHTML() {
  insureOpsTick();
  var v = insureOpsView();
  var msg = ioMsg;
  ioMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var tierRows = v.tiers.map(function (t) {
    var mark = t.current ? '● 当前档位' : '○';
    var btn = t.current
      ? '<span style="font-size:11.5px;font-weight:800">● 眼下就是这一档</span>'
      : '<button class="actBtn" data-io-tier="' + t.id + '" aria-pressed="false" style="min-height:44px">' +
        (t.id === 'none' ? '停掉保险' : '改成' + t.name + ' · 首期 ' + _ioMoney(t.monthly)) + '</button>';
    return '<div class="kvR"><span><b>' + mark + ' ' + _ioEsc(t.name) + '</b>' +
      (t.id === 'none' ? '' : ' <small style="color:var(--mut)">每人每月 ' + _ioMoney(t.perHead) +
        '，全公司月保费 ' + _ioMoney(t.monthly) + '</small>') +
      '<br><small style="color:var(--mut)">' + _ioEsc(t.desc) + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  var claimRows = v.claims.slice(0, 8).map(function (c) {
    var money = '医药 ' + _ioMoney(c.medical) + '、误工补助 ' + _ioMoney(c.wageLoss) +
      (c.legal ? '、法律费用 ' + _ioMoney(c.legal) : '') + '，整笔 ' + _ioMoney(c.total);
    var state = c.status === 'pending'
      ? '<b style="color:#FF9D9D">' + c.statusTxt + '</b>' +
        (c.tierAtEvent === 'none' ? '，整笔公司出' : '，报案后约赔回 ' + _ioMoney(c.expectedPayout))
      : c.status === 'reviewing'
        ? c.statusTxt + '，约赔回 ' + _ioMoney(c.expectedPayout)
        : c.statusTxt + '，公司净担 ' + _ioMoney(c.companyNet);
    var btn = c.status === 'pending'
      ? '<button class="actBtn red" data-io-claim="' + _ioEsc(c.id) + '" style="min-height:44px">' +
        (c.tierAtEvent === 'none' ? '赔付员工 · ' + _ioMoney(c.total)
          : '报案并垫付 · ' + _ioMoney(c.total)) + '</button>'
      : '<span style="color:var(--mut);font-size:11.5px;font-weight:700">' +
        (c.status === 'reviewing' ? '等赔款到账' : '已了结') + '</span>';
    return '<div class="kvR"><span><b>' + _ioEsc(c.storeName) + ' · ' + _ioEsc(c.roleName) +
      '（' + _ioEsc(c.sevName) + '）</b><br><small style="color:var(--mut)">' +
      c.eventTxt + ' ' + _ioEsc(c.desc) + '。' + money + '；出事时' + _ioEsc(c.tierName) +
      '，休养到 ' + c.restUntilTxt + ' 返岗' + (c.resting ? '，眼下店里人手紧一些' : '') +
      '。<br>' + state + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  var storeRows = v.stores.slice(0, 8).map(function (s) {
    var riskTxt = s.risk && s.risk.reasons.length ? s.risk.reasons.join('、') : '排班与店况都平稳';
    var state = s.training
      ? '安全培训正在办，' + s.training.dueTxt + ' 办完'
      : (s.trainedUntil != null && s.trainedUntil >= v.today)
        ? '做过安全培训（共 ' + s.trainCount + ' 次），到 ' + s.trainedUntilTxt + ' 前风险降着'
        : '还没做过安全培训';
    var btn = s.training
      ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等办完</span>'
      : '<button class="actBtn" data-io-train="' + _ioEsc(s.storeId) + '" style="min-height:44px">安全培训 · ' +
        _ioMoney(s.trainCost) + '</button>';
    return '<div class="kvR"><span><b>' + _ioEsc(s.storeName) + '</b> <small style="color:var(--mut)">在岗 ' +
      s.staff + ' 人' + (s.resting ? '，' + s.resting + ' 人休养中' : '') + '</small><br>' +
      '<small style="color:var(--mut)">' + _ioEsc(riskTxt) + '；' + state + '。</small></span><span>' + btn + '</span></div>';
  }).join('');
  return '<div class="miniCard glass" id="ioCard" style="margin-bottom:12px"><h4>雇主责任险与工伤理赔</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('当前档位', '● ' + v.tierName,
      v.tier === 'none' ? '员工受伤整笔公司出' : '下一期保费 ' + v.nextPremiumTxt + ' 扣') +
    kpi('月保费', v.tier === 'none' ? '没在交' : _ioMoney(v.monthlyPremium),
      '按在职 ' + v.heads.total + ' 人算（门店 ' + v.heads.storeHeads + '、总部 ' + v.heads.hqHeads + '）') +
    kpi('在保人数', v.tier === 'none' ? '没人保着' : v.insuredHeads + ' 人',
      v.stats.premiumsPaid ? '累计交保费 ' + _ioMoney(v.stats.premiumsPaid) : '还没交过保费') +
    kpi('工伤台账', v.pendingClaims.length ? v.pendingClaims.length + ' 起等你办' : '暂无待办',
      '累计垫付 ' + _ioMoney(v.stats.paidTotal) + '、赔回 ' + _ioMoney(v.stats.payoutTotal) +
      '、公司净担 ' + _ioMoney(v.stats.paidTotal - v.stats.payoutTotal)) +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">法定工伤保险在五险里照旧交着，这份是另外买的雇主责任险，补公司要担的那截。' +
    '切配划伤、后厨烫伤、外送摔车都算工伤：排班越精简、店里人越累、店况越差，越容易出事；' +
    '出事后你亲手报案，公司先把钱垫给员工，保险公司核定后赔款进公司现金；拖过两周没人管，店里先垫上，不让受伤员工干等。改档至少隔一个月，' +
    '改档当期保费整期扣、旧档的钱不退' + (v.cooldownLeft ? '；眼下改档还要等 ' + v.cooldownLeft + ' 天' : '') + '。</div>' +
    '<div class="toolRow"><span class="cnt ioMsg">' + _ioEsc(msg) + '</span></div>' +
    tierRows +
    '<h4 style="margin-top:14px">工伤与理赔台账</h4>' +
    (claimRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">台账眼下是空的，各店没出过工伤。排班别太精简、店里人别累过头，出事的可能就低。</div>') +
    '<h4 style="margin-top:14px">各店安全培训</h4>' +
    '<div class="cpNote" style="margin:6px 0">请人到店里给切配、后厨、外送讲刀具、热油与送餐的规矩，两天办完，往后三个月这家店出工伤的可能明显降。先摆风险靠前的店。</div>' +
    (storeRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下还没有详细门店，培训无从办起。</div>') +
    (v.stores.length > 8 ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">还有 ' +
      (v.stores.length - 8) + ' 家店没摆出来，先把上面风险靠前的办了。</div>' : '') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">' +
      v.log.slice(0, 3).map(function (x) { return _ioEsc(_ioDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _ioConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function insureOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    ioMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var run = function (fn, confirmText) {
    var r = fn({});
    if (r && r.needFounderConfirm && _ioConfirm(r.msg + '\n' + confirmText)) r = fn({ founderConfirmed: true });
    done(r && r.msg);
  };
  root.querySelectorAll('[data-io-tier]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.ioTier;
      run(function (opts) { return insureOpsSetTier(id, opts); }, '确认要改成这一档吗？');
    });
  });
  root.querySelectorAll('[data-io-claim]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.ioClaim;
      run(function (opts) { return insureOpsReportClaim(id, opts); }, '确认要这样办这一单吗？');
    });
  });
  root.querySelectorAll('[data-io-train]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.ioTrain;
      run(function (opts) { return insureOpsTrain(id, opts); }, '确认要给这家店做安全培训吗？');
    });
  });
}
/* 人力资源页挂载：把保险卡摆到人力资源中心眼前，按钮点完重画。 */
function insureOpsMount(el, d) {
  if (!el || (d && d.id !== 'hr') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="ioBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#ioBox');
  var draw = function () {
    box.innerHTML = insureOpsHTML();
    insureOpsBind(box, draw);
  };
  draw();
}
