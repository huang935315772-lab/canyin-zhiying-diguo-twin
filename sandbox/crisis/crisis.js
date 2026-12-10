/* ================= 危机事件与公关战 · crisis.js（v1.5 一期） =================
 * 依据：sandbox/CRISIS-DESIGN.md 一期范围（稿 §15 一期行）：
 *   · crisis 域懒种子（GAME.state.crisis，store.js 占位见 CRISIS-SPLICE.md）；
 *   · 苗头机制：omens 池 + XRISK 挂载（cross.js 的 XWARN 通道，挂载补丁见
 *     CRISIS-SPLICE.md；本模块 raiseOmen 时守卫直推同形状条目，未挂载时
 *     crisisXriskEntries() 供风险页现算读）；
 *   · 三类信号源日推进现算（稿 §4.1）：门店 health 分段倍率、未处理投诉
 *     7 天攒积打开、computeIntent ≥70 员工占比打开；判定用「日 + 事件 id」
 *     种子随机，快进与逐日推进结果一致；
 *   · 食安 / 投诉发酵 / 劳资三类事件全链：苗头 → 2 级 → 3 级 → 4 级，
 *     时间窗照稿 §13（苗头 5 天 / L2 2 天 / L3 1 天 / 官方 7–15 天种子定），
 *     日界逐日判定、不跳窗；
 *   · 稿 §6 四中心处置动作表全量（品牌营销 / 法务合规 / 客户服务 / 审计风控
 *     + 质量安全一票封店 + 苗头期预防动作），统一走 mut.crisis.act；
 *     每级最低动作组合为达标线（稿 §6.4），窗内达标必止升（硬承诺）；
 *   · 冲击只走 GAME.mut.customers.addImpulse（稿 §7.1 矩阵一期三类行）与
 *     GAME.mut.money（罚款照稿 §13 量级）；不新增客流系数、不另起账本；
 *   · 保护期（214–243 只出苗头、244 起 2 级、251 起 3–4 级）+ 读档 7 天
 *     宽限 + 封顶（并发 ≤2、重大 60 天 ≤1、一般 30 天 ≤2、单店单层 ≤−12、
 *     同城连带 ≤−3/层）全部落 CRISIS_PARAMS 与判定；
 *   · crisisDayTick 订阅 GAME 'time' 按 _day 幂等自跑，不改 SIM。
 * 二期预留（本轮不做，字段/接口按契约留口）：监管全量与 credit.record 落账、
 *   批次污染（sourceRef 只留批次 id 引用口，不自造批次）、对手抹黑全线与
 *   counterClaim 反制索赔（桩，恒 false）、已上市股价冲击。
 * 三期预留：舆情全量、转机正向传播、危机复盘页（log 已全程留痕可读）。
 * v2.2 入口线（本轮）：① 追责线落地——内部调查 2 天出结论（结论种子预定，
 *   与 testResult 同机制），结论出后解锁「追究责任」，追责后该店同类信号
 *   30 天权重减半（防复发）；② 统一处置详情入口——crisisDetailHTML 一条
 *   危机全貌（出了什么事、还剩几天、已做了什么、还差什么、已花多少钱、
 *   结案小结），工作台「待处置」条、门店状态条、风险预警条目、顶栏横条
 *   均可一点直达；③ 平时入口——crisisOverviewHTML（审计风控工作台常驻：
 *   进行中/苗头/最近结案/大事记/风险店提示，无事也不留白）；④ 结案小结
 *   crisisOutcome（罚款 + 处置花费 + 分客层口碑冲击汇总）。
 *   本轮只改本文件，不碰任何共享文件；宿主挂点见 CRISIS-SPLICE.md P8–P11。
 * 界面文案红线：渲染函数只写店里出了什么事、还剩几天、要花多少钱；
 *   不出现热度数值、权重、系数、质量分等实现表述（稿 §12）。
 * 就绪旗 CRISIS_READY：函数声明会提升、var 不会，守卫只认它。
 */
var CRISIS_READY = false;

/* ================= 参数区（稿 §13，可调数值集中于此，函数内不散写） ================= */
var CRISIS_PARAMS = {
  openDay: 214,                 // 开局锚定日（与 COMPETITION 观察期同窗）
  protectOmenOnlyUntil: 243,    // 214–243 只出苗头不成案
  protectLevel2Until: 250,      // 244–250 最高 2 级；251 起开放 3–4 级
  readGraceDays: 7,             // 读档宽限：自当前天起 7 天只出苗头（稿 §10/§14）
  maxActive: 2,                 // 并发封顶：同时进行中 ≤2（稿 §10/§13）
  majorGapDays: 60,             // 重大（≥3 级）任意 60 天至多 1 次
  minorWindowDays: 30,          // 一般危机（成案）任意 30 天至多 2 次
  minorMaxInWindow: 2,
  omenWindowDays: 5,            // 苗头窗（稿 §13）
  windowL2: 2,                  // 发酵窗（稿 §13）
  windowL3: 1,                  // 爆发窗（稿 §13）
  officialMinDays: 7,           // 官方节奏 7–15 天（稿 §13），按危机 id 种子定
  officialMaxDays: 15,
  observeDays: 3,               // 2 级达标压回 1 级观察天数（稿 §5.1）
  heatMax: 100,                 // 内部计量上限（不进界面）
  heatDailyRise: 4,             // 无处置时每日升温（内部）
  heatHotline: 85,              // 媒体跟进线（内部，二期舆情用）
  logCap: 200,                  // 大事记上限（稿 §2.1）
  /* 信号源（稿 §4.1） */
  baseWeight: { '食安': 0.03, '投诉发酵': 0.20, '劳资': 0.20 }, // 单店单类日基线（食安基线低：健康 65–84 时约每月一苗头；<50 时见 crisisSignalWeights 的必亮规则）
  healthMult: [                 // health 分段倍率（稿 §4.1/§13）：[下限, 倍率]
    [85, 0.2], [65, 1], [50, 3], [0, 6],
  ],
  qaFailMult: 2,                // 近 30 天 QA 巡检不合格再 ×2（数据源未接时不生效，见 SPLICE 遗留）
  expiredBatchMult: 3,          // 有过期批次未处置再 ×3（只读厨房域守卫口，见 crisisKitchenExpired）
  complaintOpenCount: 3,        // 未处理投诉 7 天内 ≥3 起同源 → 投诉发酵打开（此前为 0）
  complaintWindowDays: 7,
  hygieneComplaintCount: 3,     // 单店 7 天「异物/卫生」类投诉 ≥3 → 食安「吃出异物」
  laborIntentLine: 70,          // computeIntent ≥70 视为高意愿（稿 §3.5）
  laborRatioOpen: 0.30,         // 高意愿占比 ≥30% → 劳资打开
  laborRatioSure: 0.50,         // 占比 ≥50% → 当日必亮苗头（种子判定上限）
  laborArrearsMult: 3,          // 有欠薪事实 ×3（信用域未接时读 SIM 欠薪守卫口）
  /* 罚款量级（稿 §13，结案时按危机 id 种子在区间内定额，走 money 总账） */
  fineRange: {
    '食安': [20000, 100000],    // CRISIS_FINE_FOOD ¥2–10 万
    '劳资': [5000, 30000],      // 消防/环保同量级 ¥0.5–3 万借用（劳动监察量级）
    '投诉发酵': [5000, 30000],
  },
  /* 口碑冲击矩阵一期三类行（稿 §7.1；顺序 office/student/family/tourist）。
   * 食安两行与劳资行照稿原值；投诉发酵稿未单列行，按食安发酵行与劳资行
   * 之间量级暂定（标注待统一测试阶段复核），只改本表不动函数。 */
  impulse: {
    '食安': {
      l2: { office: -1, student: -2, family: -4, tourist: -2 },
      l3: { office: -4, student: -5, family: -10, tourist: -7 },
      linked: -2,               // 食安爆发同城他店连带各层 −2（封顶 −3/层）
    },
    '投诉发酵': {
      l2: { office: -1, student: -2, family: -3, tourist: -2 },
      l3: { office: -3, student: -4, family: -6, tourist: -4 },
      linked: 0,
    },
    '劳资': {
      l2: { office: -2, student: -2, family: -2, tourist: -1 },
      l3: { office: -3, student: -4, family: -3, tourist: -1 },
      linked: 0,
    },
  },
  segLag: { office: 2, student: 1, family: 3, tourist: 2 }, // 与 customers 域时滞同值（稿 §7.1）
  capPerStoreSeg: -12,          // 单事件对单店单层总冲击封顶（稿 §10）
  capLinkedPerSeg: -3,          // 同城他店连带封顶/层（稿 §10）
  reopenRow: { office: -1, student: 0, family: 3, tourist: 1 }, // 停业整顿后复业（正面行，与 CUSTOMER §4.4 同值，复业时由宿主调 addImpulse 'reopen'，本模块不重复落）
  /* 处置达标质量线（内部累计，稿 §5.1「质量分累计过线」；组合要求见 crisisComboMet） */
  qualityLine: { 2: 30, 3: 60, 4: 50 },
  compensatePerPerson: 1000,    // 安抚赔偿单价（稿 §6.3 ¥200–2,000/人，取中值；人数按涉事未处理投诉数，1–5 人）
  compensateMaxPeople: 5,
  /* v2.2 追责线（稿 §6.4「结论决定责任认定与后续动作解锁」）：调查 2 天出
   * 结论（稿 §6.4 调查 2–3 天取 2）；结论种子预定，与 testResult 同机制 */
  investigationDays: 2,         // 内部调查立项后出结论的天数
  accountabilityQuality: 25,    // 追究责任的质量分（内部，不进界面）
  accountabilityHeat: -10,      // 追究责任的热度变化（内部，不进界面）
  accountabilityPreventDays: 30, // 追责后该店同类信号权重减半的天数（防复发）
  accountabilityWeightMult: 0.5, // 追责后防复发期的信号权重倍率
  /* 调查结论池（按 kind；种子预定，生成时定性、调查只是揭晓） */
  findings: {
    '食安': ['后厨操作失误', '店长巡检失职', '供应商批次有问题', '流程有漏洞'],
    '投诉发酵': ['客服跟进不到位', '门店服务流程有漏洞'],
    '劳资': ['排班与加班安排不合理', '薪酬发放拖延'],
  },
};
var CRISIS_SEGS = ['office', 'student', 'family', 'tourist'];
var CRISIS_SEG_NAME = { office: '上班族', student: '学生', family: '家庭', tourist: '游客' };
var CRISIS_KINDS_V1 = ['食安', '投诉发酵', '劳资'];
var CRISIS_LEVEL_LABEL = { 1: '苗头', 2: '正在传开', 3: '已经传开', 4: '主管部门处理中' };
var CRISIS_XRISK_CAT = { '食安': '食品安全', '投诉发酵': '经营', '劳资': '经营' }; // 苗头挂 XRISK 的类别（稿 §2 苗头挂载：食安→食安、劳资→经营）
var CRISIS_DEPT = { '食安': '质量安全中心', '投诉发酵': '客户服务中心', '劳资': '人力资源中心' };

/* ================= 处置动作表（稿 §6 全量；价目与效果照稿，范围取定值见注） =================
 * cost 为定值（稿给区间者取中值/整值，标注原区间）；quality/heat 为内部结算，
 * 不进界面。center 为挂靠工作台：brand 品牌营销 / legal 法务合规 /
 * service 客户服务 / audit 审计风控 / qa 质量安全 / ops 运营（苗头预防） / hr 人力（苗头预防）。 */
var CRISIS_ACTIONS = {
  /* —— 苗头期预防（稿 §4.2，任一达标即消解苗头） —— */
  qaInspect:      { label: '派巡检并整改', center: 'qa', cost: 3000, quality: 30, heat: -10, note: '稿 §4.2 预防动作' },
  diagnosis:      { label: '经营诊断派单', center: 'ops', cost: 2000, quality: 25, heat: -5, note: '稿 §4.2 预防动作' },
  batchDispose:   { label: '处理临期批次', center: 'qa', cost: 5000, quality: 30, heat: -10, note: '稿 §4.2 预防动作；只引用批次台账的处置口，不自造批次' },
  staffTalk:      { label: '找员工谈话并调薪', center: 'hr', cost: 0, quality: 30, heat: -10, note: '稿 §4.2 预防动作（人才系统现行调薪/谈话）' },
  /* —— 品牌营销中心（稿 §6.1） —— */
  statement:      { label: '发布公开声明', center: 'brand', cost: 0, quality: 30, heat: -5, note: '3 级止升必要条件' },
  mediaMeeting:   { label: '媒体沟通会', center: 'brand', cost: 50000, quality: 20, heat: -25, note: '稿价 ¥3–8 万取 ¥5 万；需声明已发' },
  revisit:        { label: '探店达人复访', center: 'brand', cost: 40000, quality: 10, heat: 0, note: '稿价 ¥2–6 万取 ¥4 万；仅平息后可用，3 级及以上禁用（稿 §6.1）' },
  /* —— 法务合规中心（稿 §6.2） —— */
  lawyerLetter:   { label: '发律师函', center: 'legal', cost: 10000, quality: 15, heat: -20, note: '稿价 ¥0.5–1.5 万/函取 ¥1 万；对真实投诉者发函反噬（二期抹黑线细化）' },
  regulatorComm:  { label: '监管沟通与整改报备', center: 'legal', cost: 0, quality: 30, heat: -5, note: '4 级降档/结案前置' },
  lawsuitSettle:  { label: '应诉或和解', center: 'legal', cost: 30000, quality: 20, heat: -5, note: '和解金按标的，opts.amount 可覆盖；走审批口径见 SPLICE' },
  fakeSettle:     { label: '打假人私了', center: 'legal', cost: 20000, quality: 15, heat: -10, note: '稿价 ¥1–3 万取 ¥2 万（二期打假线启用，一期先落表）' },
  fakeLitigate:   { label: '打假人应诉', center: 'legal', cost: 20000, quality: 15, heat: -10, note: '稿价 ¥2 万+7 天（二期打假线启用，一期先落表）' },
  /* —— 客户服务中心（稿 §6.3） —— */
  compensate:     { label: '涉事顾客安抚赔偿', center: 'service', cost: 0, quality: 30, heat: -10, note: '成本按人数现算：CRISIS_PARAMS.compensatePerPerson × 人数' },
  backlogClear:   { label: '投诉积压清零专项', center: 'service', cost: 5000, quality: 20, heat: -10, note: '稿价加班费 ¥3–8 千取 ¥5 千；苗头期即 §4.2 的处理积压投诉' },
  verify:         { label: '差评核查', center: 'service', cost: 0, quality: 15, heat: 0, note: '稿 §6.3 抹黑查证的人力动作；一期作 L2 达标的「查证」一支' },
  /* —— 审计风控中心 + 质量安全否决（稿 §6.4） —— */
  investigation:  { label: '内部调查立项', center: 'audit', cost: 20000, quality: 30, heat: -5, note: '稿价 ¥1–3 万取 ¥2 万；3 级达标必要项' },
  thirdTest:      { label: '第三方检测', center: 'audit', cost: 35000, quality: 25, heat: -30, note: '稿价 ¥2–5 万/批次取 ¥3.5 万；检出与否按危机 id 种子预定（case.testResult）' },
  holdAccountable: { label: '追究责任', center: 'audit', cost: 0, quality: 25, heat: -10, note: 'v2.2 追责线：须内部调查出结论后可用；按结论定具体做法（见 crisisAccountabilityLabel）；追责后该店同类信号 30 天权重减半' },
  closureSuggest: { label: '门店停业整顿', center: 'audit', cost: 0, quality: 35, heat: -20, note: '停业天数 opts.days（默认 5）；不足 3 天效果减半（稿 §6.4）' },
  qaVeto:         { label: '质量安全封店整顿', center: 'qa', cost: 0, quality: 40, heat: -25, note: '现行否决权，即时生效，至少停满 3 天（稿 §6.4）' },
  rectify:        { label: '按整改单逐项整改', center: 'audit', cost: 0, quality: 30, heat: -5, note: '4 级达标必要项（督办跟踪）' },
};
/* 每级最低动作组合（稿 §6.4 达标线）：omen 任一预防动作；其余见 crisisComboMet。 */
var CRISIS_PREVENT_ACTS = ['qaInspect', 'diagnosis', 'batchDispose', 'staffTalk', 'backlogClear'];

/* ================= 小工具（种子随机与宿主同源风格：customers 的 hash/rng） ================= */
function _crisisClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _crisisHash(s) { s = String(s == null ? '' : s); var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _crisisRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* 按「日 + 事件 id」定种子取 [0,1)（稿 §3 判定口径） */
function crisisSeedRand(day, eventId) { return _crisisRng(_crisisHash(day + '|' + eventId))(); }
function crisisDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return CRISIS_PARAMS.openDay;
}
function crisisFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '第 ' + day + ' 天';
}
function crisisMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function crisisStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { return (GAME.state.stores.list) || []; } catch (e) {}
  return [];
}
function crisisStoreById(id) {
  var l = crisisStoreList();
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i];
  return null;
}
function crisisBumpEmit(type, payload) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) { var p = payload || {}; p.type = type; GAME.emit('crisis', p); } } catch (e) {}
}
function crisisFeed(text, kind) {
  try { if (typeof feedAdd === 'function') feedAdd('审计风控中心', '风险预警', text, kind || '预警'); } catch (e) {}
}

/* ================= 状态：GAME.state.crisis 懒种子（稿 §2.1） ================= */
function crisisState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.crisis : null; } catch (e) { st = null; }
  if (!st) {
    var day = crisisDay();
    st = {
      active: [], omens: [], log: [],
      counters: { total: 0, major: 0, lastMajorDay: -999 },
      seq: 0, _day: day,
      openedDays: [],        // 近 30 天成案日（一般危机频率闸门现算用）
      graceUntil: day + CRISIS_PARAMS.readGraceDays, // 新档/老档首次建域同样给宽限（与信用稿同口径）
      lastTurnDay: -999,     // 转机冷却（二期/三期预留，稿 §8.2）
      _seedDay: day,
    };
    try { GAME.state.crisis = st; } catch (e) {}
  }
  if (!Array.isArray(st.active)) st.active = [];
  if (!Array.isArray(st.omens)) st.omens = [];
  if (!Array.isArray(st.log)) st.log = [];
  if (!st.counters) st.counters = { total: 0, major: 0, lastMajorDay: -999 };
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = crisisDay();
  if (!Array.isArray(st.openedDays)) st.openedDays = [];
  if (typeof st.graceUntil !== 'number') st.graceUntil = 0;
  if (typeof st.lastTurnDay !== 'number') st.lastTurnDay = -999;
  /* v2.2 追责线字段补齐（v2.1 老档的 case 没有这些字段，读入时按缺省补，
   * 结论按 id 种子现算、与新档同值，不凭空造历史）： */
  st.active.forEach(function (c) {
    if (!c || typeof c !== 'object') return;
    if (typeof c.finding !== 'string') c.finding = crisisFindingFor(c.kind, c.id);
    if (typeof c.findingReady !== 'boolean') c.findingReady = false;
    if (typeof c.investigationDay !== 'number') c.investigationDay = -1;
    if (c.actions && c.actions.some(function (x) { return x && x.actId === 'investigation'; }) && c.investigationDay < 0) c.investigationDay = (typeof c.levelDay === 'number' ? c.levelDay : crisisDay()); // v2.1 老档：调查已立项但无立项日，按进入当级那天补，结论 2 天后出
    if (typeof c.accountabilityDone !== 'boolean') c.accountabilityDone = false;
    if (typeof c.maxLevel !== 'number') c.maxLevel = c.level || 2;
    if (!c.outcome && c.state !== '进行中') c.outcome = crisisOutcome(c);
  });
  return st;
}
/* 调查结论种子预定（v2.2 追责线）：生成时按危机 id 定性，调查只是揭晓，
 * 存档读回结论一致（与 testResult 同机制，稿 §8.1 定性方式）。 */
function crisisFindingFor(kind, caseId) {
  var pool = (CRISIS_PARAMS.findings && CRISIS_PARAMS.findings[kind]) || CRISIS_PARAMS.findings['投诉发酵'];
  return pool[Math.floor(crisisSeedRand(0, 'finding|' + caseId) * pool.length) % pool.length];
}
/* 追责动作的具体做法文案（按结论定，游戏世界语言）： */
function crisisAccountabilityLabel(c) {
  var f = (c && c.finding) || '';
  if (f.indexOf('店长') >= 0) return '撤换涉事店长';
  if (f.indexOf('供应商') >= 0) return '追责供应商并索赔';
  if (f.indexOf('客服') >= 0) return '追究客服跟进责任';
  if (f.indexOf('薪酬') >= 0) return '补发并追究拖延责任';
  if (f.indexOf('排班') >= 0) return '调整排班并追究安排责任';
  return '追究责任并整改流程';
}
function crisisLog(st, day, text, ref) {
  st.log.unshift({ day: day, text: text, ref: ref || '' });
  if (st.log.length > CRISIS_PARAMS.logCap) st.log.length = CRISIS_PARAMS.logCap;
}
/* 存档恢复（save.js 恢复行调用，规格见 CRISIS-SPLICE.md）：
 * 进行中危机按剩余天数恢复——deadlineDay 为绝对日不重置；若读档时已过
 * 截止日，只顺延到次日，绝不在恢复当天判到期；另给 7 天宽限（只出苗头）。 */
function crisisRestore() {
  var st = crisisState();
  var day = crisisDay();
  st.graceUntil = Math.max(st.graceUntil || 0, day + CRISIS_PARAMS.readGraceDays);
  st._day = day;
  st.active.forEach(function (c) {
    if (c && c.state === '进行中' && typeof c.deadlineDay === 'number' && c.deadlineDay <= day) c.deadlineDay = day + 1;
  });
  st.omens.forEach(function (o) {
    if (o && !o.resolved && typeof o.deadlineDay === 'number' && o.deadlineDay <= day) o.deadlineDay = day + 1;
  });
  return st;
}

/* ================= 信号源现算（稿 §4.1，只读现有域，全部守卫） ================= */
function crisisHealthMult(health) {
  var rows = CRISIS_PARAMS.healthMult;
  for (var i = 0; i < rows.length; i++) if (health >= rows[i][0]) return rows[i][1];
  return 6;
}
/* 厨房域过期批次守卫口：厨房模块未加载/无此读口时恒 0（批次口径归 KITCHEN 稿，本模块不自造） */
function crisisKitchenExpired(storeId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenExpiredCount === 'function') return GAME.sel.kitchenExpiredCount(storeId) || 0;
  } catch (e) {}
  return 0;
}
/* QA 近 30 天不合格守卫口：现行 QA 无可读数据源时恒 false（遗留见 SPLICE） */
function crisisQaFailed(storeId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.qaRecentFail === 'function') return !!GAME.sel.qaRecentFail(storeId);
  } catch (e) {}
  return false;
}
/* 未处理投诉（customers 域）：近 N 天、指定门店，可按关键词过滤 */
function crisisUnhandledComplaints(storeId, days, day, keyHit) {
  var out = [];
  try {
    var cs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null;
    if (!cs || !Array.isArray(cs.complaints)) return out;
    for (var i = 0; i < cs.complaints.length; i++) {
      var c = cs.complaints[i];
      if (!c || c.handled || c.storeId !== storeId) continue;
      if ((day - c.day) >= days || c.day > day) continue;
      if (keyHit && !keyHit(c.kind || '')) continue;
      out.push(c);
    }
  } catch (e) {}
  return out;
}
/* 员工高意愿占比（全员现算；门店员工未建个体档案，一期以全员为口径——
 * 稿 §3.5 的「单店/部门」在现行花名册上只有部门维度，见 SPLICE 遗留） */
function crisisLaborRatio() {
  var list = [];
  try { list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees && GAME.state.employees.list) || []; } catch (e) { list = []; }
  if (!list.length) return { ratio: 0, total: 0, high: 0, arrears: false };
  var high = 0;
  for (var i = 0; i < list.length; i++) {
    var e = list[i]; if (!e) continue;
    var intent = null;
    try { if (typeof computeIntent === 'function') intent = computeIntent(e); } catch (err) { intent = null; }
    if (typeof intent !== 'number' || isNaN(intent)) intent = Math.max(0, Math.min(100, Math.round((100 - (typeof e.satisfaction === 'number' ? e.satisfaction : 70)) * 0.9 + (typeof e.stress === 'number' ? e.stress : 0) * 0.5))); // 花名册原始档案无满意度/压力字段时 computeIntent 出 NaN，按同公式兜底
    if (intent >= CRISIS_PARAMS.laborIntentLine) high++;
  }
  var arrears = false;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.payroll && Array.isArray(SIM.payroll.arrears) && SIM.payroll.arrears.length) arrears = true;
  } catch (e) {}
  return { ratio: high / list.length, total: list.length, high: high, arrears: arrears };
}
/* 单店三类信号现算（权重只决定苗头亮不亮，稿 §4.1） */
function crisisPreventActive(store, kind, day) {
  /* v2.2 追责防复发：该店被追过责且在 30 天内，同类信号权重减半。
   * 只压概率权重，不掩盖红线事实（health<50 必亮、投诉攒够必亮仍在下文生效）。 */
  return !!(store && store.crisisPreventKind === kind && typeof store.crisisPreventUntil === 'number' && day < store.crisisPreventUntil);
}
function crisisSignalWeights(store, day) {
  var P = CRISIS_PARAMS;
  var health = (store && typeof store.health === 'number') ? store.health : 80;
  var food = P.baseWeight['食安'] * crisisHealthMult(health);
  if (crisisPreventActive(store, '食安', day)) food *= P.accountabilityWeightMult;
  if (health < 50) food = 1; // 卫生已到红线：苗头必亮（稿 §3.1「health <65 持续」的最重一档，玩家先看到才谈处置）
  if (crisisQaFailed(store.id)) food *= P.qaFailMult;
  if (crisisKitchenExpired(store.id) > 0) food *= P.expiredBatchMult;
  var hygieneN = crisisUnhandledComplaints(store.id, P.complaintWindowDays, day, function (k) { return k.indexOf('卫生') >= 0 || k.indexOf('异物') >= 0 || k.indexOf('食安') >= 0; }).length;
  if (hygieneN >= P.hygieneComplaintCount) food = Math.max(food, 1); // 打开即必亮（攒够阈值是事实不是概率）
  var complaintN = crisisUnhandledComplaints(store.id, P.complaintWindowDays, day, null).length;
  var complaint = complaintN >= P.complaintOpenCount ? 1 : 0;         // 未攒够此前为 0（稿 §4.1）
  var lab = crisisLaborRatio();
  var labor = 0;
  if (lab.ratio >= P.laborRatioOpen) {
    labor = lab.ratio >= P.laborRatioSure ? 1 : P.baseWeight['劳资'] * (lab.arrears ? P.laborArrearsMult : 1) * 2;
    if (labor < 1 && crisisPreventActive(store, '劳资', day)) labor *= P.accountabilityWeightMult;
  }
  return {
    '食安': _crisisClamp(food, 0, 1), '投诉发酵': complaint, '劳资': _crisisClamp(labor, 0, 1),
    _detail: { health: health, hygieneN: hygieneN, complaintN: complaintN, laborRatio: lab.ratio, laborArrears: lab.arrears },
  };
}
/* 单店危机风险评级（稿 §2.2 sel，供门店详情与 QA 巡检排序读）：只给档位与事实，不给数值条 */
function crisisStoreRisk(storeId) {
  var store = crisisStoreById(storeId);
  if (!store) return { level: '低', facts: [] };
  var day = crisisDay();
  var w = crisisSignalWeights(store, day);
  var facts = [];
  if (w._detail.health < 65) facts.push('卫生评分偏低');
  if (w._detail.complaintN > 0) facts.push('有 ' + w._detail.complaintN + ' 条投诉还没跟进');
  if (w._detail.laborRatio >= CRISIS_PARAMS.laborRatioOpen) facts.push('不少员工去意已决');
  var worst = Math.max(w['食安'], w['投诉发酵'], w['劳资']);
  var st = crisisState();
  var inCase = st.active.some(function (c) { return c.storeId === storeId && c.state === '进行中'; });
  var level = inCase ? '高' : worst >= 0.6 ? '高' : worst >= 0.25 ? '中' : '低';
  return { level: level, facts: facts, inCase: inCase };
}

/* ================= 苗头（稿 §4.2）：登记 / 消解 / XRISK 挂载 ================= */
function crisisFindOmen(id) {
  var st = crisisState();
  for (var i = 0; i < st.omens.length; i++) if (st.omens[i].id === id) return st.omens[i];
  return null;
}
function crisisFindCase(id) {
  var st = crisisState();
  for (var i = 0; i < st.active.length; i++) if (st.active[i].id === id) return st.active[i];
  return null;
}
/* XRISK 条目形状（稿 §12）：与 cross.js 的 XWARN 条目同形
 * { name, cat, lv, dept, when } + 危机直达字段 crisisOmenId/crisisCaseId/storeId。 */
function crisisWarnEntry(omenOrCase, isCase) {
  var s = crisisStoreById(omenOrCase.storeId);
  var sname = s ? s.name : '门店';
  return {
    name: sname + '：' + (omenOrCase.sub || omenOrCase.kind) + (isCase ? '（' + (CRISIS_LEVEL_LABEL[omenOrCase.level] || '') + '）' : ' 有苗头'),
    cat: CRISIS_XRISK_CAT[omenOrCase.kind] || '经营',
    lv: isCase ? Math.min(4, omenOrCase.level + 1) : 2,
    dept: CRISIS_DEPT[omenOrCase.kind] || '审计风控中心',
    when: '今日',
    crisisOmenId: isCase ? '' : omenOrCase.id,
    crisisCaseId: isCase ? omenOrCase.id : '',
    storeId: omenOrCase.storeId,
  };
}
function crisisPushWarn(entry) {
  try { if (typeof seedCross === 'function') seedCross(); } catch (e) {}
  try {
    if (typeof XWARN !== 'undefined' && Array.isArray(XWARN)) {
      for (var i = 0; i < XWARN.length; i++) if (XWARN[i] && (XWARN[i].crisisOmenId === entry.crisisOmenId && entry.crisisOmenId || XWARN[i].crisisCaseId === entry.crisisCaseId && entry.crisisCaseId)) return XWARN[i];
      XWARN.push(entry);
      return entry;
    }
  } catch (e) {}
  return entry;
}
/* mut.crisis.raiseOmen：苗头登记（日推进与各信号源调用；也可由宿主动作直调）。
 * 同店同类未消解苗头不重复登记。返回 omen 或 null。 */
function crisisRaiseOmen(kind, opts) {
  opts = opts || {};
  if (CRISIS_KINDS_V1.indexOf(kind) < 0 && !opts.force) return null; // 一期只开三类；二期 kind 经 force 由拼接方放行
  var st = crisisState();
  var day = crisisDay();
  var storeId = (opts.storeId != null) ? opts.storeId : null;
  for (var i = 0; i < st.omens.length; i++) {
    var o = st.omens[i];
    if (!o.resolved && o.kind === kind && o.storeId === storeId) return o;
  }
  /* 已有同店同类进行中危机时不再叠苗头 */
  for (var j = 0; j < st.active.length; j++) {
    var c = st.active[j];
    if (c.state === '进行中' && c.kind === kind && c.storeId === storeId) return null;
  }
  st.seq++;
  var omen = {
    id: 'OM' + st.seq, kind: kind, sub: opts.sub || kind, storeId: storeId,
    day: day, deadlineDay: day + CRISIS_PARAMS.omenWindowDays,
    sourceRef: opts.sourceRef || '', resolved: false, warnRef: '',
  };
  var entry = crisisWarnEntry(omen, false);
  omen.warnRef = entry.name;
  crisisPushWarn(entry);
  st.omens.push(omen);
  crisisLog(st, day, '苗头：' + entry.name, omen.id);
  crisisFeed(entry.name + '，请在 ' + CRISIS_PARAMS.omenWindowDays + ' 天内处理。', '预警');
  crisisBumpEmit('omen', { id: omen.id, kind: kind, storeId: storeId });
  // v1.6 沉浸感 #6：苗头出现时危机总监当面递急报（只入队，不改危机逻辑）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immCrisisAlert === 'function') immCrisisAlert(omen.id); } catch (e) {}
  return omen;
}
function crisisResolveOmen(omen, day, how) {
  omen.resolved = true;
  omen.resolvedDay = day;
  omen.resolvedHow = how || '预防处置';
  var st = crisisState();
  crisisLog(st, day, '苗头消解：' + (omen.sub || omen.kind) + '（' + omen.resolvedHow + '）', omen.id);
  try {
    if (typeof XWARN !== 'undefined' && Array.isArray(XWARN)) {
      for (var i = 0; i < XWARN.length; i++) if (XWARN[i] && XWARN[i].crisisOmenId === omen.id) XWARN[i].resolved = true;
    }
  } catch (e) {}
  crisisBumpEmit('omenResolved', { id: omen.id });
}

/* ================= 成案 / 升级 / 冲击 / 罚款（稿 §5、§7） ================= */
function crisisProtectionCap(day) {
  /* 返回当日允许的最高级别：保护期/宽限内 1，244–250 为 2，251 起 4 */
  var st = crisisState();
  if (day <= CRISIS_PARAMS.protectOmenOnlyUntil) return 1;
  if (day <= (st.graceUntil || 0)) return 1;
  if (day <= CRISIS_PARAMS.protectLevel2Until) return 2;
  return 4;
}
function crisisOfficialDays(caseId) {
  var span = CRISIS_PARAMS.officialMaxDays - CRISIS_PARAMS.officialMinDays + 1;
  return CRISIS_PARAMS.officialMinDays + Math.floor(crisisSeedRand(0, 'official|' + caseId) * span);
}
function crisisWindowFor(level, caseId, day) {
  if (level === 2) return day + CRISIS_PARAMS.windowL2;
  if (level === 3) return day + CRISIS_PARAMS.windowL3;
  if (level === 4) return day + crisisOfficialDays(caseId);
  return day + CRISIS_PARAMS.observeDays;
}
/* 冲击落账（稿 §7.1）：只走 customers.addImpulse；同案同店同层累计钳制 */
function crisisApplyImpulse(c, rowKey) {
  var P = CRISIS_PARAMS;
  var table = P.impulse[c.kind];
  if (!table) return;
  var row = table[rowKey];
  if (!row || c.storeId == null) return;
  if (!c.impulseBy) c.impulseBy = {};
  function push(storeId, seg, delta, cap) {
    if (!delta) return;
    var key = storeId + '|' + seg;
    var already = c.impulseBy[key] || 0;
    var total = Math.max(cap, already + delta);
    var eff = total - already;
    if (!eff) return;
    c.impulseBy[key] = total;
    /* v2.2：记一笔宽容垫后的实际落账值（customers 域在 addImpulse 内按该层
     * 会员占比打折，结案小结按实际值展示，与 pending 逐条对得上；customers
     * 未加载时无此字段，小结回退读 impulseBy 矩阵原值）。 */
    var pendBefore = -1;
    try { pendBefore = ((GAME.state.customers && GAME.state.customers.pending) || []).length; } catch (e) {}
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers && typeof GAME.mut.customers.addImpulse === 'function') {
        GAME.mut.customers.addImpulse(storeId, seg, eff, P.segLag[seg], 'crisis');
      }
    } catch (e) {}
    if (pendBefore >= 0) {
      try {
        var _pend = (GAME.state.customers && GAME.state.customers.pending) || [];
        var got = 0;
        for (var i = pendBefore; i < _pend.length; i++) { if (_pend[i] && _pend[i].storeId === storeId && _pend[i].seg === seg) got += _pend[i].delta; }
        if (got) { if (!c.impulseActualBy) c.impulseActualBy = {}; c.impulseActualBy[key] = Math.round(((c.impulseActualBy[key] || 0) + got) * 100) / 100; }
      } catch (e) {}
    }
  }
  for (var i = 0; i < CRISIS_SEGS.length; i++) push(c.storeId, CRISIS_SEGS[i], row[CRISIS_SEGS[i]], P.capPerStoreSeg);
  /* 同城连带（食安爆发）：同城其他详细店各层连带，单独钳制 −3/层 */
  if (table.linked) {
    var me = crisisStoreById(c.storeId);
    if (me && me.city) {
      var list = crisisStoreList();
      for (var j = 0; j < list.length; j++) {
        var s = list[j];
        if (!s || s.id === c.storeId || s.city !== me.city) continue;
        for (var k = 0; k < CRISIS_SEGS.length; k++) push(s.id, CRISIS_SEGS[k], table.linked, P.capLinkedPerSeg);
      }
    }
  }
  c['impulse' + rowKey.toUpperCase()] = true;
}
/* 罚款定额（稿 §13 区间内按危机 id 种子定，结案时走 money） */
function crisisFineAmount(c) {
  var range = CRISIS_PARAMS.fineRange[c.kind] || [5000, 30000];
  return Math.round(range[0] + crisisSeedRand(0, 'fine|' + c.id) * (range[1] - range[0]));
}
/* mut.crisis.openCase：苗头发酵成案（进 2 级）。闸门不过返回 null，苗头保留。 */
function crisisOpenCase(omenId) {
  var st = crisisState();
  var omen = crisisFindOmen(omenId);
  if (!omen || omen.resolved) return null;
  var day = crisisDay();
  if (crisisProtectionCap(day) < 2) return null;                       // 保护期/宽限：只出苗头
  if (st.active.filter(function (x) { return x.state === '进行中'; }).length >= CRISIS_PARAMS.maxActive) return null; // 并发封顶
  var recent = st.openedDays.filter(function (d) { return (day - d) < CRISIS_PARAMS.minorWindowDays; });
  if (recent.length >= CRISIS_PARAMS.minorMaxInWindow) return null;    // 一般危机 30 天 ≤2
  st.seq++;
  var c = {
    id: 'CX' + st.seq, kind: omen.kind, sub: omen.sub, storeId: omen.storeId,
    level: 2, maxLevel: 2, startDay: day, levelDay: day, deadlineDay: crisisWindowFor(2, null, day),
    heat: 45, sourceRef: omen.sourceRef || '', actions: [], quality: 0,
    state: '进行中', impulseBy: {}, testResult: null, fineAmount: 0, finePaid: false,
    /* v2.2 追责线：结论种子预定（生成时定性），调查 2 天后揭晓 */
    finding: crisisFindingFor(omen.kind, 'CX' + st.seq), findingReady: false,
    investigationDay: -1, accountabilityDone: false, outcome: null,
  };
  c.deadlineDay = crisisWindowFor(2, c.id, day);
  /* 第三方检测结论种子预定（稿 §8.1 同理：生成时定性，查证/检测只是揭晓） */
  c.testResult = crisisSeedRand(0, 'test|' + c.id) < 0.5 ? '未检出' : '检出';
  st.active.push(c);
  st.openedDays.push(day);
  st.counters.total++;
  omen.resolved = true; omen.resolvedHow = '已成案'; omen.caseId = c.id;
  crisisLog(st, day, '成案：' + (c.sub || c.kind) + ' 开始传开', c.id);
  crisisFeed('🚨 ' + ((crisisStoreById(c.storeId) || {}).name || '门店') + ' 的「' + (c.sub || c.kind) + '」开始传开了。', '预警');
  crisisBumpEmit('open', { id: c.id, kind: c.kind, storeId: c.storeId });
  // v1.6 沉浸感 #6：成案时危机总监当面递急报（只入队，不改危机逻辑）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immCrisisAlert === 'function') immCrisisAlert(c.id); } catch (e) {}
  return c;
}
/* mut.crisis.escalate：升级（只许日推进在窗口到期时调；宿主直调同样受闸门约束） */
function crisisEscalate(caseId) {
  var st = crisisState();
  var c = crisisFindCase(caseId);
  if (!c || c.state !== '进行中' || c.level >= 4) return null;
  var day = crisisDay();
  var next = c.level + 1;
  if (c.level === 1) return null; // 1 级观察只结案不回升（稿 §5.1）
  if (crisisProtectionCap(day) < next) return null;
  if (next === 3 && (day - (st.counters.lastMajorDay || -999)) < CRISIS_PARAMS.majorGapDays) return null; // 重大 60 天 ≤1（只拦新升到 3 级，不拦同一危机 3→4 的官方推进）
  c.level = next;
  c.maxLevel = Math.max(c.maxLevel || c.level, next);
  c.levelDay = day;
  c.deadlineDay = crisisWindowFor(next, c.id, day);
  c.heat = Math.min(CRISIS_PARAMS.heatMax, c.heat + (next === 3 ? 25 : 15));
  if (next >= 3 && !c.countedMajor) {
    c.countedMajor = true;
    st.counters.major++;
    st.counters.lastMajorDay = day;
  }
  if (next === 3 && !c.impulseL3) crisisApplyImpulse(c, 'l3');
  crisisLog(st, day, '事态扩大：' + (c.sub || c.kind) + '（' + CRISIS_LEVEL_LABEL[next] + '）', c.id);
  crisisFeed('🚨 ' + ((crisisStoreById(c.storeId) || {}).name || '门店') + ' 的「' + (c.sub || c.kind) + '」事态扩大了。', '预警');
  crisisBumpEmit('escalate', { id: c.id, level: next });
  return c;
}
/* mut.crisis.close：平息/结案。4 级结案时罚款落账（money）+ log 留痕。 */
function crisisClose(caseId, how) {
  var st = crisisState();
  var c = crisisFindCase(caseId);
  if (!c || c.state !== '进行中') return null;
  var day = crisisDay();
  if (c.level >= 4 && !c.finePaid) {
    c.fineAmount = crisisFineAmount(c);
    var paid = false;
    try { if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money) paid = GAME.mut.money.spend(c.fineAmount, '危机处理罚款：' + (c.sub || c.kind)); } catch (e) {}
    c.finePaid = !!paid;
    crisisLog(st, day, '罚款 ' + crisisMoney(c.fineAmount) + (paid ? ' 已缴纳' : ' 现金不足待缴') + '：' + (c.sub || c.kind), c.id);
  }
  c.state = (how === '已结案' || c.level >= 4) ? '已结案' : '已平息';
  c.closedDay = day;
  c.closedHow = how || c.state;
  c.outcome = crisisOutcome(c); // v2.2 结案小结：罚款 + 处置花费 + 分客层口碑冲击
  crisisLog(st, day, c.state + '：' + (c.sub || c.kind), c.id);
  crisisBumpEmit('close', { id: c.id, state: c.state });
  return c;
}

/* ================= 处置动作（稿 §6）：mut.crisis.act ================= */
function crisisActCost(actId, c, opts) {
  var a = CRISIS_ACTIONS[actId];
  if (!a) return 0;
  if (actId === 'compensate') {
    var n = (opts && typeof opts.count === 'number') ? opts.count : Math.max(1, Math.min(CRISIS_PARAMS.compensateMaxPeople, crisisUnhandledComplaints(c ? c.storeId : (opts && opts.storeId), 30, crisisDay(), null).length || 1));
    return CRISIS_PARAMS.compensatePerPerson * n;
  }
  if (actId === 'lawsuitSettle' && opts && typeof opts.amount === 'number') return Math.round(opts.amount);
  return a.cost || 0;
}
function crisisHasAct(c, actId) { return c.actions.some(function (x) { return x.actId === actId; }); }
/* 每级最低动作组合（稿 §6.4） */
function crisisComboMet(c) {
  if (c.level === 2) return crisisHasAct(c, 'compensate') && (crisisHasAct(c, 'statement') || crisisHasAct(c, 'verify'));
  if (c.level === 3) return crisisHasAct(c, 'statement') && crisisHasAct(c, 'investigation') && crisisHasAct(c, 'compensate');
  if (c.level === 4) return crisisHasAct(c, 'regulatorComm') && crisisHasAct(c, 'rectify') && (!c.hasSuit || crisisHasAct(c, 'lawsuitSettle'));
  return false;
}
function crisisQualityMet(c) { return c.quality >= (CRISIS_PARAMS.qualityLine[c.level] || 0); }
/* 达标结算：组合 + 质量线都过才止升（稿 §5.1 硬承诺） */
function crisisTryResolve(c, day) {
  if (!crisisComboMet(c) || !crisisQualityMet(c)) return false;
  if (c.level === 2) {
    if (!c.impulseL2) crisisApplyImpulse(c, 'l2');       // 止步 2 级的小额冲击落账（稿 §7.1）
    c.level = 1;                                          // 压回 1 级观察（稿 §5.1）
    c.levelDay = day;
    c.observing = true;
    c.deadlineDay = day + CRISIS_PARAMS.observeDays;
    crisisLog(crisisState(), day, '处置见效，事态平息观察中：' + (c.sub || c.kind), c.id);
    return true;
  }
  if (c.level === 3) { crisisClose(c.id, '已平息'); return true; }  // 冲击已在升 3 级时落账，止升收尾
  if (c.level === 4) { crisisClose(c.id, '已结案'); return true; }  // 罚款在 close 内落账
  return false;
}
/* act(targetId, actId, opts)：targetId 可为 omen id（预防动作）或 case id。
 * 扣款只走 GAME.mut.money.spend；现金不足动作不生效、不记账。 */
function crisisAct(targetId, actId, opts) {
  opts = opts || {};
  var a = CRISIS_ACTIONS[actId];
  if (!a) return { ok: false, reason: '没有这个处置动作' };
  var st = crisisState();
  var day = crisisDay();
  /* —— 苗头期：预防动作 —— */
  var omen = crisisFindOmen(targetId);
  if (omen && !omen.resolved) {
    if (CRISIS_PREVENT_ACTS.indexOf(actId) < 0) return { ok: false, reason: '苗头阶段先做预防处置' };
    var oc = crisisActCost(actId, null, { storeId: omen.storeId });
    if (oc > 0) {
      var opaid = false;
      try { opaid = GAME.mut.money.spend(oc, '危机预防：' + a.label); } catch (e) {}
      if (!opaid) return { ok: false, reason: '现金不足' };
    }
    if (actId === 'backlogClear') crisisMarkComplaintsHandled(omen.storeId);
    crisisResolveOmen(omen, day, a.label);
    return { ok: true, resolved: 'omen', cost: oc };
  }
  /* —— 进行中危机 —— */
  var c = crisisFindCase(targetId);
  if (!c || c.state !== '进行中') return { ok: false, reason: '没有进行中的这条危机' };
  if (actId === 'revisit' && c.level >= 3) return { ok: false, reason: '事态未平息前不能请达人复访' };
  if (actId === 'mediaMeeting' && !crisisHasAct(c, 'statement')) return { ok: false, reason: '先发公开声明再开沟通会' };
  /* v2.2 追责线前置：须内部调查已立项且结论已出；只追一次 */
  if (actId === 'holdAccountable') {
    if (!crisisHasAct(c, 'investigation') || !c.findingReady) return { ok: false, reason: '先立项调查，等查清楚了再追究责任' };
    if (c.accountabilityDone) return { ok: false, reason: '已经追究过责任了' };
  }
  var cost = crisisActCost(actId, c, opts);
  if (cost > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(cost, '危机处置：' + a.label + '（' + (c.sub || c.kind) + '）'); } catch (e) {}
    if (!paid) return { ok: false, reason: '现金不足' };
  }
  var quality = a.quality;
  var heatDelta = a.heat;
  if (actId === 'closureSuggest') {
    var days = (typeof opts.days === 'number') ? opts.days : 5;
    c.closureDays = days;
    if (days < 3) quality = Math.round(quality / 2);      // 停业太短被视为作秀，效果减半（稿 §6.4）
    crisisMarkStoreClosure(c, days, day);
  }
  if (actId === 'qaVeto') { c.closureDays = Math.max(3, c.closureDays || 0); crisisMarkStoreClosure(c, c.closureDays, day); }
  if (actId === 'investigation' && (typeof c.investigationDay !== 'number' || c.investigationDay < 0)) {
    c.investigationDay = day; // v2.2：调查立项日，2 天后出结论（日推进产出）
  }
  if (actId === 'holdAccountable') {
    /* v2.2 追责后果：该店同类信号 30 天权重减半（防复发），log 与动态留痕 */
    c.accountabilityDone = true;
    var _as = crisisStoreById(c.storeId);
    if (_as) { _as.crisisPreventKind = c.kind; _as.crisisPreventUntil = day + CRISIS_PARAMS.accountabilityPreventDays; }
    crisisLog(st, day, '追究责任：' + crisisAccountabilityLabel(c) + '（' + (c.finding || '') + '）· ' + (c.sub || c.kind), c.id);
    crisisFeed(((crisisStoreById(c.storeId) || {}).name || '门店') + '已' + crisisAccountabilityLabel(c) + '，接下来会盯紧这家店。', '经营');
  }
  if (actId === 'thirdTest') {
    if (c.testResult === '未检出') heatDelta = -30; else heatDelta = 5; // 检出须公开、先圈范围（稿 §6.4），止升靠封存/停业跟进
    c.testDone = true;
  }
  if (actId === 'backlogClear') crisisMarkComplaintsHandled(c.storeId);
  if (actId === 'compensate') crisisMarkComplaintsHandled(c.storeId);
  c.actions.push({ day: day, actId: actId, by: a.center, cost: cost });
  c.quality += quality;
  c.heat = _crisisClamp(c.heat + heatDelta, 0, CRISIS_PARAMS.heatMax);
  crisisLog(st, day, '处置：' + a.label + (cost ? '（' + crisisMoney(cost) + '）' : '') + ' · ' + (c.sub || c.kind), c.id);
  crisisBumpEmit('act', { id: c.id, actId: actId, cost: cost });
  var resolved = crisisTryResolve(c, day);
  return { ok: true, resolved: resolved ? c.state !== '进行中' ? 'closed' : 'observing' : '', cost: cost, state: c.state, level: c.level };
}
function crisisMarkComplaintsHandled(storeId) {
  try {
    var cs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null;
    if (!cs || !Array.isArray(cs.complaints)) return;
    var day = crisisDay();
    cs.complaints.forEach(function (x) { if (x && !x.handled && x.storeId === storeId) { x.handled = true; x.handledDay = day; x.action = 'crisis'; } });
  } catch (e) {}
}
/* 停业整顿标记：只写门店的停业到期日字段，客流归零走门店既有停业口径（稿 §9，拼接方接线见 SPLICE） */
function crisisMarkStoreClosure(c, days, day) {
  var s = crisisStoreById(c.storeId);
  if (!s) return;
  s.crisisClosedUntil = Math.max(s.crisisClosedUntil || 0, day + days);
  c.closureUntil = s.crisisClosedUntil;
}

/* ================= 日推进（稿 §9）：权重判定 → 苗头；窗口到期 → 升级 ================= */
function crisisSignalAlive(omen, day) {
  var store = crisisStoreById(omen.storeId);
  if (!store) return false;
  var w = crisisSignalWeights(store, day);
  if (omen.kind === '食安') return w['食安'] >= 0.2 || w._detail.hygieneN >= CRISIS_PARAMS.hygieneComplaintCount;
  if (omen.kind === '投诉发酵') return w._detail.complaintN >= CRISIS_PARAMS.complaintOpenCount;
  if (omen.kind === '劳资') return w._detail.laborRatio >= CRISIS_PARAMS.laborRatioOpen;
  return false;
}
function crisisDayStep(st, day) {
  var P = CRISIS_PARAMS;
  /* ① 苗头到期：信号还在且闸门放行 → 成案；闸门拦住 → 顺延一天再判；信号已消 → 苗头自行消解 */
  st.omens.slice().forEach(function (o) {
    if (o.resolved || day < o.deadlineDay) return;
    if (!crisisSignalAlive(o, day)) { crisisResolveOmen(o, day, '情况已好转'); return; }
    var c = crisisOpenCase(o.id);
    if (!c) o.deadlineDay = day + 1;
  });
  /* ② 进行中：观察期满结案；窗口到期未达标升级（闸门拦住顺延一天，不跳窗不硬升） */
  st.active.slice().forEach(function (c) {
    if (c.state !== '进行中') return;
    /* v2.2 追责线：调查立项满 2 天出结论（结论种子已预定，这里只是揭晓） */
    if (!c.findingReady && typeof c.investigationDay === 'number' && c.investigationDay >= 0 && day >= c.investigationDay + CRISIS_PARAMS.investigationDays) {
      c.findingReady = true;
      crisisLog(st, day, '查清楚了：' + (c.finding || '') + ' · ' + (c.sub || c.kind), c.id);
      crisisFeed('调查有了结论：' + ((crisisStoreById(c.storeId) || {}).name || '门店') + '的「' + (c.sub || c.kind) + '」是' + (c.finding || '') + '，可以追究责任了。', '经营');
      crisisBumpEmit('finding', { id: c.id, finding: c.finding });
    }
    if (c.observing && c.level === 1) {
      if (day >= c.deadlineDay) crisisClose(c.id, '已平息');
      return;
    }
    var actedToday = c.actions.some(function (x) { return x.day === day; });
    if (!actedToday) c.heat = Math.min(P.heatMax, c.heat + P.heatDailyRise);
    if (day >= c.deadlineDay) {
      if (crisisComboMet(c) && crisisQualityMet(c)) { crisisTryResolve(c, day); return; }
      var up = crisisEscalate(c.id);
      if (!up && c.state === '进行中') c.deadlineDay = day + 1; // 保护期/频率闸门：留在本级，明日再判
    }
  });
  /* ③ 信号现算 → 新苗头（种子确定性：按 日 + 事件 id 判定） */
  var list = crisisStoreList();
  var laborTarget = null, laborWorst = -1;
  list.forEach(function (s) { var w = crisisSignalWeights(s, day); if (w['劳资'] > laborWorst) { laborWorst = w['劳资']; laborTarget = s; } });
  list.forEach(function (s) {
    if (!s || s.id == null) return;
    var w = crisisSignalWeights(s, day);
    if (w['食安'] > 0 && crisisSeedRand(day, '食安|' + s.id) < w['食安']) {
      crisisRaiseOmen('食安', { storeId: s.id, sub: w._detail.hygieneN >= P.hygieneComplaintCount ? '吃出异物' : (s.health < 65 ? '后厨卫生被拍' : '食材过期') });
    }
    if (w['投诉发酵'] > 0 && crisisSeedRand(day, '投诉发酵|' + s.id) < w['投诉发酵']) {
      crisisRaiseOmen('投诉发酵', { storeId: s.id, sub: '投诉攒积发酵' });
    }
  });
  /* 劳资是全员信号：只锚风险最高的一家店亮一条，不逐店刷屏 */
  if (laborTarget && laborWorst > 0 && crisisSeedRand(day, '劳资|' + laborTarget.id) < laborWorst) {
    crisisRaiseOmen('劳资', { storeId: laborTarget.id, sub: crisisLaborRatio().arrears ? '欠薪传闻' : '员工维权爆料' });
  }
}
function crisisDayTick(day) {
  if (typeof day !== 'number') day = crisisDay();
  var st = crisisState();
  if (day <= st._day) return st;
  var from = st._day;
  st._day = day;
  for (var d = from + 1; d <= day; d++) crisisDayStep(st, d);
  crisisBumpEmit('day', { day: day });
  return st;
}

/* ================= 派生读口（稿 §2.2 sel） ================= */
function crisisActive() { return crisisState().active.filter(function (c) { return c.state === '进行中'; }); }
function crisisLevel(id) { var c = crisisFindCase(id); return c ? c.level : 0; }
function crisisOmenCount(kind) {
  return crisisState().omens.filter(function (o) { return !o.resolved && (!kind || o.kind === kind); }).length;
}
/* XRISK 汇总读口：未消解苗头 + 进行中危机的预警条目（形状同 XWARN） */
function crisisXriskEntries() {
  var st = crisisState();
  var out = [];
  st.omens.forEach(function (o) { if (!o.resolved) out.push(crisisWarnEntry(o, false)); });
  st.active.forEach(function (c) { if (c.state === '进行中') out.push(crisisWarnEntry(c, true)); });
  return out;
}

/* ================= 界面渲染（稿 §12；只写店里的事，不写内部计量） ================= */
function crisisDaysLeft(x, day) { return Math.max(0, (x.deadlineDay || day) - day); }
function crisisCaseTitle(c) {
  var s = crisisStoreById(c.storeId);
  return ((s && s.name) || '门店') + ' · ' + (c.sub || c.kind);
}
/* 四中心工作台「待处置」条目数据口：按中心给出该中心可用的动作 */
var CRISIS_CENTER_AUD = { brand: 'brand', legal: 'legal', service: 'service', audit: 'audit', qa: 'qa' };
function crisisCenterItems(center) {
  var day = crisisDay();
  var items = [];
  crisisActive().forEach(function (c) {
    var acts = Object.keys(CRISIS_ACTIONS).filter(function (id) {
      var a = CRISIS_ACTIONS[id];
      if (a.center !== center) return false;
      if (id === 'revisit') return false; // 进行中不推复访（稿 §6.1 禁用条件）
      return !crisisHasAct(c, id) || id === 'compensate' || id === 'rectify';
    }).map(function (id) { return { actId: id, label: CRISIS_ACTIONS[id].label, cost: crisisActCost(id, c, {}) }; });
    items.push({ caseId: c.id, title: crisisCaseTitle(c), levelLabel: CRISIS_LEVEL_LABEL[c.level], daysLeft: crisisDaysLeft(c, day), actions: acts, closedUntil: c.closureUntil || 0 });
  });
  crisisState().omens.forEach(function (o) {
    if (o.resolved) return;
    var acts = CRISIS_PREVENT_ACTS.filter(function (id) { return CRISIS_ACTIONS[id].center === center || (center === 'service' && id === 'backlogClear'); })
      .map(function (id) { return { actId: id, label: CRISIS_ACTIONS[id].label, cost: CRISIS_ACTIONS[id].cost || 0 }; });
    if (!acts.length) return;
    var s = crisisStoreById(o.storeId);
    items.push({ omenId: o.id, title: ((s && s.name) || '门店') + ' · ' + (o.sub || o.kind) + ' 有苗头', levelLabel: '苗头', daysLeft: crisisDaysLeft(o, day), actions: acts, closedUntil: 0 });
  });
  return items;
}
function crisisWorkbenchHTML(center) {
  var items = crisisCenterItems(center);
  if (!items.length) return '<div style="font-size:12.5px;color:var(--mut);padding:8px 0">眼下没有需要处理的事，店里一切平稳。</div>';
  return items.map(function (it) {
    return '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">' + it.levelLabel + '</span><span>' + it.title + '</span>' +
      '<span style="color:var(--mut);font-weight:600">还剩 ' + it.daysLeft + ' 天</span>' +
      (it.closedUntil ? '<span class="pill">整顿中</span>' : '') +
      '<span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + (it.caseId || it.omenId) + '">看看详情</button>' + it.actions.map(function (a) {
        return '<button class="actBtn" data-crisis-act="' + a.actId + '" data-crisis-target="' + (it.caseId || it.omenId) + '" style="margin-left:6px">' + a.label + (a.cost ? ' ' + crisisMoney(a.cost) : '') + '</button>';
      }).join('') + '</span></div></div>';
  }).join('');
}
function crisisBindWorkbench(el, rerender) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  el.querySelectorAll('[data-crisis-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = crisisAct(b.dataset.crisisTarget, b.dataset.crisisAct, {});
      try { if (typeof toastMsg === 'function') toastMsg(r.ok ? '✔ 已处理。' : (r.reason || '没能处理')); } catch (e) {}
      if (typeof rerender === 'function') rerender();
    });
  });
  /* v2.2：详情按钮在同一容器内切到处置详情，返回回到工作台条目 */
  el.querySelectorAll('[data-crisis-detail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.crisisDetail;
      var draw = function () { el.innerHTML = crisisDetailHTML(id); crisisBindDetail(el, draw, rerender); };
      draw();
    });
  });
}
/* 门店详情危机状态条数据口（稿 §12） */
function crisisStoreBar(storeId) {
  var day = crisisDay();
  var st = crisisState();
  var c = null;
  st.active.forEach(function (x) { if (x.storeId === storeId && x.state === '进行中') c = x; });
  if (c) return { active: true, text: (c.sub || c.kind) + ' · ' + CRISIS_LEVEL_LABEL[c.level] + ' · 还剩 ' + crisisDaysLeft(c, day) + ' 天', closedUntil: c.closureUntil || 0, caseId: c.id };
  var o = null;
  st.omens.forEach(function (x) { if (x.storeId === storeId && !x.resolved) o = x; });
  if (o) return { active: false, omen: true, text: (o.sub || o.kind) + ' 有苗头 · 还剩 ' + crisisDaysLeft(o, day) + ' 天', omenId: o.id };
  var risk = crisisStoreRisk(storeId);
  return { active: false, omen: false, text: risk.level === '低' ? '' : '这家店最近要多留意：' + risk.facts.join('；'), riskLevel: risk.level };
}
function crisisStoreBarHTML(storeId) {
  var bar = crisisStoreBar(storeId);
  if (!bar.text) return '';
  return '<div class="glass" style="padding:8px 12px;margin:8px 0;font-size:12.5px"><span class="pill warn">' + (bar.active ? CRISIS_LEVEL_LABEL[crisisLevel(bar.caseId)] : bar.omen ? '苗头' : '留意') + '</span> ' + bar.text + (bar.closedUntil ? ' · 正在停业整顿' : '') + ((bar.caseId || bar.omenId) ? ' <button class="actBtn" data-crisis-detail="' + (bar.caseId || bar.omenId) + '" style="margin-left:8px">去处理</button>' : '') + '</div>';
}

/* ================= v2.2 处置详情入口（统一入口：一条危机全貌 + 平时总览 + 顶栏提示） =================
 * 文案红线同稿 §12：只写店里出了什么事、还剩几天、要花多少钱、谁在处理；
 * 不出现热度数值、权重、系数、质量分等实现表述。 */

/* 还差什么才能把事态压回去（按级最低动作组合，稿 §6.4）：返回游戏语言的缺口清单 */
function crisisMissingActs(c) {
  var missing = [];
  if (!c || c.state !== '进行中') return missing;
  if (c.level === 2) {
    if (!crisisHasAct(c, 'compensate')) missing.push('安抚涉事顾客');
    if (!crisisHasAct(c, 'statement') && !crisisHasAct(c, 'verify')) missing.push('发一份公开声明，或先把差评核查一遍');
  } else if (c.level === 3) {
    if (!crisisHasAct(c, 'statement')) missing.push('发一份公开声明');
    if (!crisisHasAct(c, 'investigation')) missing.push('立项内部调查');
    if (!crisisHasAct(c, 'compensate')) missing.push('安抚涉事顾客');
  } else if (c.level === 4) {
    if (!crisisHasAct(c, 'regulatorComm')) missing.push('跟主管部门沟通并报备整改');
    if (!crisisHasAct(c, 'rectify')) missing.push('按整改单逐项整改');
    if (c.hasSuit && !crisisHasAct(c, 'lawsuitSettle')) missing.push('应诉或和解');
  }
  if (!missing.length && !crisisQualityMet(c)) missing.push('还得多做几件实事，光说不够');
  return missing;
}
/* 这条危机到现在一共花了多少钱（处置花费 + 已缴罚款） */
function crisisSpent(c) {
  if (!c) return 0;
  var s = 0;
  (c.actions || []).forEach(function (x) { s += (x && x.cost) || 0; });
  if (c.finePaid) s += c.fineAmount || 0;
  return s;
}
/* 结案小结数据（v2.2 有后果·看得见）：罚款 + 处置花费 + 分客层口碑冲击汇总。
 * 冲击取宽容垫后的实际落账值 impulseActualBy（与 customers pending 逐条对得上）；
 * 老档无此字段时回退读 impulseBy 矩阵原值。 */
function crisisOutcome(c) {
  if (!c) return null;
  if (c.outcome) return c.outcome;
  var imp = { office: 0, student: 0, family: 0, tourist: 0 };
  var linked = false;
  var by = (c.impulseActualBy && Object.keys(c.impulseActualBy).length) ? c.impulseActualBy : (c.impulseBy || {});
  Object.keys(by).forEach(function (k) {
    var parts = k.split('|');
    if (parts.length !== 2) return;
    if (+parts[0] === c.storeId) { if (imp[parts[1]] != null) imp[parts[1]] += by[k]; }
    else linked = true;
  });
  var worstSeg = 'office', worst = 0;
  CRISIS_SEGS.forEach(function (sg) { if (imp[sg] < worst) { worst = imp[sg]; worstSeg = sg; } });
  return {
    state: c.state, fine: c.fineAmount || 0, spent: crisisSpent(c),
    days: ((typeof c.closedDay === 'number' ? c.closedDay : crisisDay()) - (c.startDay || 0)),
    maxLevel: c.maxLevel || c.level || 2, impulse: imp, worstSeg: worstSeg, worstVal: Math.round(worst * 100) / 100, linked: linked,
  };
}
function crisisOutcomeHTML(caseId) {
  var c = crisisFindCase(caseId);
  if (!c) return '';
  var oc = crisisOutcome(c);
  var h = '<div style="font-size:12.5px;margin-top:6px">' + c.state + '，用了 ' + oc.days + ' 天，一共花了 ' + crisisMoney(oc.spent) + (oc.fine ? '（其中罚款 ' + crisisMoney(oc.fine) + '）' : '') + '。</div>';
  var segs = CRISIS_SEGS.filter(function (sg) { return oc.impulse[sg] !== 0; }).sort(function (a, b) { return oc.impulse[a] - oc.impulse[b]; });
  if (segs.length) {
    h += '<div style="font-size:12.5px;margin-top:4px">客人那边的反响：' + segs.map(function (sg) { return CRISIS_SEG_NAME[sg] + ' ' + (oc.impulse[sg] > 0 ? '+' : '') + oc.impulse[sg] + ' 分'; }).join('、') + '；' + CRISIS_SEG_NAME[oc.worstSeg] + '最受伤。' + (oc.linked ? '同城其他店也受了些影响。' : '') + '</div>';
  } else {
    h += '<div style="font-size:12.5px;margin-top:4px">客人那边没留下什么坏印象。</div>';
  }
  return h;
}
/* 详情页可做的动作（全中心，不分工作台）：排除苗头期预防动作与平息后复访 */
var CRISIS_DETAIL_EXCLUDE = ['qaInspect', 'diagnosis', 'batchDispose', 'staffTalk', 'revisit'];
function crisisDetailActs(c) {
  return Object.keys(CRISIS_ACTIONS).filter(function (id) {
    if (CRISIS_DETAIL_EXCLUDE.indexOf(id) >= 0) return false;
    if (crisisHasAct(c, id) && id !== 'compensate' && id !== 'rectify') return false; // 做过的隐藏（赔偿与整改可重复）
    return true;
  }).map(function (id) {
    var a = CRISIS_ACTIONS[id];
    if (id === 'holdAccountable' && !c.findingReady) return null; // 结论未出时不给按钮，调查行另作提示
    var label = id === 'holdAccountable' ? crisisAccountabilityLabel(c) : a.label;
    var disabled = '', hint = '';
    if (id === 'mediaMeeting' && !crisisHasAct(c, 'statement')) { disabled = ' disabled'; hint = '（先发公开声明）'; }
    return { actId: id, label: label, cost: crisisActCost(id, c, {}), disabled: disabled, hint: hint };
  }).filter(Boolean);
}
/* 一条危机/苗头的全貌（统一处置详情入口）：出了什么事、还剩几天、已做了什么、
 * 还差什么、已花多少钱；已结案的给结案小结。宿主挂点见 SPLICE P8–P11。 */
function crisisDetailHTML(targetId) {
  var day = crisisDay();
  var omen = crisisFindOmen(targetId);
  var c = omen ? null : crisisFindCase(targetId);
  if (!omen && !c) return '<div style="font-size:12.5px;color:var(--mut);padding:8px 0">这条已经处理完了，看看最近的记录吧。</div>';
  var h = '';
  if (omen) {
    var s = crisisStoreById(omen.storeId);
    if (omen.resolved) return '<div class="revCard glass" style="margin-bottom:8px"><div style="font-size:12.5px">这条苗头已经处理完了（' + (omen.resolvedHow || '') + '）。</div><div style="margin-top:8px"><button class="actBtn" data-crisis-back>返回</button></div></div>';
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">苗头</span><span>' + ((s && s.name) || '门店') + ' · ' + (omen.sub || omen.kind) + '</span><span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(omen, day) + ' 天</span></div>';
    h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">苗头还在店里，没传开。现在处理，花小钱就能按下去；拖过这几天，就会传开。</div>';
    h += '<div style="margin-top:8px">' + CRISIS_PREVENT_ACTS.map(function (id) {
      var a = CRISIS_ACTIONS[id];
      return '<button class="actBtn" data-crisis-act="' + id + '" data-crisis-target="' + omen.id + '" style="margin:0 6px 6px 0">' + a.label + (a.cost ? ' ' + crisisMoney(a.cost) : '') + '</button>';
    }).join('') + '</div>';
    h += '<div style="margin-top:8px"><button class="actBtn" data-crisis-back>返回</button></div></div>';
    return h;
  }
  var s2 = crisisStoreById(c.storeId);
  var closed = c.state !== '进行中';
  h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">' + CRISIS_LEVEL_LABEL[c.level] + '</span><span>' + crisisCaseTitle(c) + '</span>' +
    (closed ? '<span style="color:var(--mut);font-weight:600">' + c.state + '</span>' : '<span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(c, day) + ' 天</span>') +
    (c.closureUntil ? '<span class="pill">整顿中</span>' : '') + '</div>';
  if (!closed) {
    if (c.actions.length) {
      h += '<div style="font-size:12.5px;margin-top:6px">已经做了：' + c.actions.map(function (x) {
        var a = CRISIS_ACTIONS[x.actId];
        var label = x.actId === 'holdAccountable' ? crisisAccountabilityLabel(c) : (a ? a.label : x.actId);
        return label + (x.cost ? ' ' + crisisMoney(x.cost) : '');
      }).join('、') + '。</div>';
    } else {
      h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">还没动手，越拖越难收拾。</div>';
    }
    if (crisisHasAct(c, 'investigation')) {
      if (c.findingReady) h += '<div style="font-size:12.5px;margin-top:6px">查清楚了：' + (c.finding || '') + '。</div>';
      else h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">内部调查进行中，' + Math.max(0, (c.investigationDay + CRISIS_PARAMS.investigationDays) - day) + ' 天后出结论，出了结论才能追究责任。</div>';
    }
    var missing = crisisMissingActs(c);
    h += '<div style="font-size:12.5px;margin-top:6px">' + (missing.length ? '要把事态压回去，还差：' + missing.join('、') + '。' : '该做的都做了，等事态平息。') + '</div>';
    var acts = crisisDetailActs(c);
    h += '<div style="margin-top:8px">' + acts.map(function (a) {
      return '<button class="actBtn" data-crisis-act="' + a.actId + '" data-crisis-target="' + c.id + '"' + a.disabled + ' style="margin:0 6px 6px 0">' + a.label + (a.cost ? ' ' + crisisMoney(a.cost) : '') + a.hint + '</button>';
    }).join('') + '</div>';
    h += '<div style="font-size:12.5px;color:var(--mut);margin-top:4px">到现在一共花了 ' + crisisMoney(crisisSpent(c)) + '。</div>';
  } else {
    h += crisisOutcomeHTML(c.id);
  }
  h += '<div style="margin-top:8px"><button class="actBtn" data-crisis-back>返回</button></div></div>';
  return h;
}
/* 平时入口（审计风控工作台常驻总览）：进行中 / 苗头 / 最近结案；无事时给最近
 * 大事记与风险店提示，不留白。宿主挂点见 SPLICE P11。 */
function crisisOverviewHTML() {
  var day = crisisDay();
  var st = crisisState();
  var h = '';
  var act = crisisActive();
  act.slice().sort(function (a, b) { return (b.level - a.level) || (crisisDaysLeft(a, day) - crisisDaysLeft(b, day)); }).forEach(function (c) {
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">' + CRISIS_LEVEL_LABEL[c.level] + '</span><span>' + crisisCaseTitle(c) + '</span><span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(c, day) + ' 天</span><span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + c.id + '">去处理</button></span></div></div>';
  });
  var hasOmen = false;
  st.omens.forEach(function (o) {
    if (o.resolved) return;
    hasOmen = true;
    var s = crisisStoreById(o.storeId);
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill warn">苗头</span><span>' + ((s && s.name) || '门店') + ' · ' + (o.sub || o.kind) + '</span><span style="color:var(--mut);font-weight:600">还剩 ' + crisisDaysLeft(o, day) + ' 天</span><span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + o.id + '">去处理</button></span></div></div>';
  });
  var closed = st.active.filter(function (x) { return x.state !== '进行中'; }).slice(0, 3);
  closed.forEach(function (c) {
    var oc = crisisOutcome(c);
    h += '<div class="revCard glass" style="margin-bottom:8px"><div class="rh"><span class="pill">' + c.state + '</span><span>' + crisisCaseTitle(c) + '</span><span style="color:var(--mut);font-weight:600">一共花了 ' + crisisMoney(oc.spent) + '</span><span style="margin-left:auto"><button class="actBtn" data-crisis-detail="' + c.id + '">看看结果</button></span></div></div>';
  });
  if (!act.length && !hasOmen && !closed.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);padding:4px 0">最近店里一切平稳。</div>';
    var risky = [];
    crisisStoreList().forEach(function (s) {
      var r = crisisStoreRisk(s.id);
      if (r.level !== '低') risky.push({ s: s, r: r });
    });
    risky.slice(0, 3).forEach(function (x) {
      h += '<div style="font-size:12.5px;margin-top:6px">' + x.s.name + '要多留意：' + x.r.facts.join('；') + '。</div>';
    });
  } else if (!act.length && !hasOmen) {
    h += '<div style="font-size:12.5px;color:var(--mut);margin-top:6px">最近处理过的事：</div>';
    st.log.slice(0, 5).forEach(function (l) {
      h += '<div style="font-size:12.5px;color:var(--mut)">第 ' + l.day + ' 天 · ' + l.text + '</div>';
    });
  }
  return h;
}
/* 顶栏醒目提示数据口（v2.2）：最紧急的一条（级别高优先、剩天少优先）；
 * 无进行中时退到最紧急的苗头；都没有返回 null。宿主挂点见 SPLICE P9。 */
function crisisTopAlert() {
  var day = crisisDay();
  var act = crisisActive();
  if (act.length) {
    var sorted = act.slice().sort(function (a, b) { return (b.level - a.level) || (crisisDaysLeft(a, day) - crisisDaysLeft(b, day)); });
    var c = sorted[0];
    var left = crisisDaysLeft(c, day);
    return { kind: 'case', targetId: c.id, caseId: c.id, title: crisisCaseTitle(c), levelLabel: CRISIS_LEVEL_LABEL[c.level], daysLeft: left, urgent: c.level >= 3 || left <= 1 };
  }
  var st = crisisState();
  var omens = st.omens.filter(function (o) { return !o.resolved; });
  if (omens.length) {
    omens.sort(function (a, b) { return crisisDaysLeft(a, day) - crisisDaysLeft(b, day); });
    var o = omens[0];
    var s = crisisStoreById(o.storeId);
    return { kind: 'omen', targetId: o.id, omenId: o.id, title: ((s && s.name) || '门店') + ' · ' + (o.sub || o.kind), levelLabel: '苗头', daysLeft: crisisDaysLeft(o, day), urgent: false };
  }
  return null;
}
function crisisTopAlertHTML() {
  var a = crisisTopAlert();
  if (!a) return '';
  return '<div class="glass" style="padding:8px 12px;margin:8px 0;font-size:12.5px"><span class="pill warn">' + (a.urgent ? '急 · ' : '') + a.levelLabel + '</span> ' + a.title + ' · 还剩 ' + a.daysLeft + ' 天 <button class="actBtn" data-crisis-detail="' + a.targetId + '" style="margin-left:8px">去处理</button></div>';
}
/* 详情绑定：动作按钮走 crisisAct（扣款/达标/止升全在模块内结算），返回按钮回
 * 上一级；详情按钮在同一容器内切到另一条的详情（总览/工作台/顶栏横条共用）。 */
function crisisBindDetail(el, rerender, onBack) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  el.querySelectorAll('[data-crisis-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = crisisAct(b.dataset.crisisTarget, b.dataset.crisisAct, {});
      try { if (typeof toastMsg === 'function') toastMsg(r.ok ? '✔ 已处理。' : (r.reason || '没能处理')); } catch (e) {}
      if (typeof rerender === 'function') rerender();
    });
  });
  el.querySelectorAll('[data-crisis-back]').forEach(function (b) {
    b.addEventListener('click', function () { var f = onBack || rerender; if (typeof f === 'function') f(); });
  });
  el.querySelectorAll('[data-crisis-detail]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.crisisDetail;
      var draw = function () { el.innerHTML = crisisDetailHTML(id); crisisBindDetail(el, draw, onBack || rerender); };
      draw();
    });
  });
}

/* ================= 注册 GAME.sel / GAME.mut + 日推进订阅 ================= */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.crisisActive = crisisActive;
    GAME.sel.crisisLevel = crisisLevel;
    GAME.sel.crisisOmenCount = crisisOmenCount;
    GAME.sel.crisisStoreRisk = crisisStoreRisk;
    GAME.sel.crisisXriskEntries = crisisXriskEntries;
    GAME.sel.crisisCenterItems = crisisCenterItems;
    GAME.sel.crisisStoreBar = crisisStoreBar;
    GAME.sel.crisisTopAlert = crisisTopAlert;
    GAME.sel.crisisOutcome = function (caseId) { var c = crisisFindCase(caseId); return c ? crisisOutcome(c) : null; };
    GAME.mut.crisis = {
      raiseOmen: function (kind, opts) { return crisisRaiseOmen(kind, opts); },
      openCase: function (omenId) { return crisisOpenCase(omenId); },
      escalate: function (caseId) { return crisisEscalate(caseId); },
      act: function (targetId, actId, opts) { return crisisAct(targetId, actId, opts); },
      close: function (caseId, how) { return crisisClose(caseId, how); },
      /* 二期：抹黑查证属实后的反制索赔（稿 §8.1），一期桩——不扣对手钱、不落账 */
      counterClaim: function () { return false; },
    };
  }
} catch (e) {}
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) { try { crisisDayTick(p && typeof p.day === 'number' ? p.day : crisisDay()); } catch (e) {} });
  }
} catch (e) {}
var CRISIS = {
  state: crisisState, restore: crisisRestore, dayTick: crisisDayTick,
  active: crisisActive, level: crisisLevel, omenCount: crisisOmenCount,
  storeRisk: crisisStoreRisk, xriskEntries: crisisXriskEntries,
  centerItems: crisisCenterItems, workbenchHTML: crisisWorkbenchHTML, bindWorkbench: crisisBindWorkbench,
  storeBar: crisisStoreBar, storeBarHTML: crisisStoreBarHTML,
  actions: CRISIS_ACTIONS, signalWeights: crisisSignalWeights,
  /* v2.2 处置详情入口 */
  detailHTML: crisisDetailHTML, overviewHTML: crisisOverviewHTML, bindDetail: crisisBindDetail,
  topAlert: crisisTopAlert, topAlertHTML: crisisTopAlertHTML,
  outcome: crisisOutcome, outcomeHTML: crisisOutcomeHTML,
  missingActs: crisisMissingActs, spent: crisisSpent,
  accountabilityLabel: crisisAccountabilityLabel, findingFor: crisisFindingFor,
};
CRISIS_READY = true;
