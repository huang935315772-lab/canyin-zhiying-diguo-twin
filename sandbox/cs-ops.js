/* ================= 客户服务中心 · 客诉与服务校准（sandbox/cs-ops.js）v3.20 =================
 * 原来的满意度 94.6%、今日工单 126 单、响应 3.2 分钟都是写死的假数，
 * 工单队列也是四张编出来的单子，点一下免费闭环、刷新就没。本文件
 * 按真实餐饮公司的客服活儿补三条闭环，全部玩家亲手开启、真扣钱：
 *   ① 客诉工单队列真账化：单子就是门店真收到的投诉（差评、卫生、
 *      食安、配送差评都汇在同一本投诉账上），不另造一本。老板定
 *      处理档——标准处理（客服回话安抚，只花人力）、加急赔付（按
 *      要紧程度真赔一笔加加急人力）、回访挽回（补券挽回，或已处理
 *      的打电话问到底）。客人印象只经投诉账那一处回补，客服中心
 *      这条线每店每天最多回补 3 分、每天最多办 8 单，防连点刷分；
 *      拖过约好日子没人管的，投诉账那边照旧换更高一层的人盯着、
 *      印象再跌一截，这里只把逾期的单子顶到最前面提醒，不重复扣。
 *   ② 高价值会员流失挽回：金卡、黑金一个多月没来的批次读会员那边
 *      真实的流失预警单，派客服电话回访或请来试吃，走的还是会员
 *      那边的派单账（真花钱、七天后看回来多少、回来的人真消费），
 *      同一张单在会员页派过这里就只能等结果，两边不重复找人、
 *      不重复算回来的人。
 *   ③ 服务质量抽检：何晓彤带人挨店打电话回访抽检，按店收费、要
 *      跑几天；抽完按各店当下样子记服务分（门店评分、店况、没办
 *      结的投诉一起看），低分店列整改、花钱等工期、整改完销项，
 *      服务分当场回升一截，往后两个月抽检也记得这笔整改。
 * 状态挂 GAME.state.cross.csops（随全量克隆进存档，格式仍为 1），
 * 懒种子：只看不落键、开局零变化；旧档没有这一格照常打开。看单子
 * 只读投诉账与会员账的现成记录，不替它们落键。
 * 文案只写游戏世界里的事（哪家店、什么投诉、哪天办完）。
 * 集成（集成组）：本文件排在 customer/customers.js 与 member/member.js
 * 之后拼入；客户服务页挂 csOpsMount(el, d) 一行；日界调
 * csOpsTick(day) 一行（不调也不丢账，打开客户服务页会懒结算）；
 * 读档后调 csOpsRestore(存档里的 cross.csops，旧档传 undefined)。 */
var CSO_PARAMS = {
  laborStandard: 40,     // 标准处理人力（元/单）：客服回话安抚
  laborExpedite: 120,    // 加急赔付人力（元/单）：主管亲自盯、加急办
  laborRevisit: 80,      // 回访挽回人力（元/单）：补券加电话跟进
  laborFollowup: 60,     // 已处理单电话回访确认（元/单）
  couponAmt: 30,         // 回访挽回补的券（元，与投诉账补券上限一致）
  compByGrade: { 1: 30, 2: 80, 3: 200 },   // 赔付额与投诉账同口径
  impulseByGrade: { 1: 1, 2: 2, 3: 3 },    // 赔付后客人印象回补，与投诉账同口径
  impulseRevisit: 2,     // 补券挽回印象回补上限（家庭客 2 分、其余 1 分）
  impulseFollowup: 0.5,  // 回访确认满意印象回补，与投诉账同口径
  impulseCapPerStoreDay: 3, // 客服这条线每店每天印象最多回补 3 分（单一出口封顶）
  handleCapPerDay: 8,    // 客服一天最多办 8 单（人力上限）
  inspectPerStore: 350,  // 电话回访抽检每店（元）
  inspectStoresPerDay: 6,
  lowScoreLine: 75,      // 服务分低于此线列整改
  fixPerStore: 6000,     // 低分店整改每店（元）：培训、补人手、改流程
  fixDays: 3,
  fixScoreGain: 8,       // 整改销项后服务分当场回升
  fixBonusDays: 60,      // 整改后两个月内抽检记得这笔
  fixBonus: 6,
  queueCap: 8, jobCap: 40, logCap: 40,
};
var csoMsg = '';
function _csoNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _csoBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _csoDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _csoDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _csoMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _csoEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _csoCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _csoStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_csoBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _csoStoreName(s) { return (s && s.name) ? String(s.name) : '未命名门店'; }
function _csoStoreById(id) {
  var found = null;
  _csoStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
/* 投诉账只读：直接读现成记录，不替顾客那边落键（开局零变化）。 */
function _csoComplaints() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.customers : null;
    return (st && Array.isArray(st.complaints)) ? st.complaints.filter(function (c) {
      return c && typeof c === 'object' && !_csoBadId(c.id);
    }) : [];
  } catch (e) { return []; }
}
function _csoGrade(c) {
  var g = Math.round(_csoNum(c && c.grade, 1, 3, 0));
  if (g) return g;
  var k = String((c && c.kind) || '');
  if (k.indexOf('食安') >= 0) return 3;
  if (k.indexOf('卫生') >= 0 || k.indexOf('1星') >= 0 || k.indexOf('一星') >= 0 ||
      k.indexOf('油烟') >= 0 || k.indexOf('噪音') >= 0 || k.indexOf('宣传不符') >= 0) return 2;
  return 1;
}
var CSO_GRADE_LABEL = { 1: '一般', 2: '要紧', 3: '很要紧' };
var CSO_STAGE_LABEL = ['店里跟进', '客服主管盯着', '区域负责人亲自盯'];
function _csoSegLabel(seg) {
  try { if (typeof CUST_SEG_LABEL !== 'undefined' && CUST_SEG_LABEL[seg]) return CUST_SEG_LABEL[seg]; } catch (e) {}
  return { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' }[seg] || '客人';
}
/* 会员流失预警单只读：金卡、黑金未结的批次（高价值会员）。 */
function _csoMemberTickets() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.member : null;
    if (!st || !Array.isArray(st.churnWatch)) return [];
    return st.churnWatch.filter(function (t) {
      return t && typeof t === 'object' && !_csoBadId(t.id) &&
        (t.tier === 'gold' || t.tier === 'black') &&
        (t.state === '待处理' || t.state === '处理中');
    });
  } catch (e) { return []; }
}
function _csoTierLabel(tier) { return tier === 'black' ? '黑金会员' : '金卡会员'; }
function _csoHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.csops && typeof GAME.state.cross.csops === 'object' && !Array.isArray(GAME.state.cross.csops)); } catch (e) { return false; }
}
function _csoBlank() {
  return { v: 1, seq: 0, jobs: [], scores: {}, fixes: {},
    handled: { day: 0, count: 0 }, causal: { day: 0, byStore: {} }, log: [] };
}
/* 门店号认账：数字号照旧；非数字号须是眼下真有这家店才留，
 * 坏档随手写的键不进服务分账。 */
function _csoStoreKeyOk(k) {
  if (_csoBadId(k)) return false;
  if (/^-?\d+$/.test(String(k))) return true;
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores
      && Array.isArray(GAME.state.stores.list)) ? GAME.state.stores.list : [];
    return list.some(function (x) { return x && String(x.id) === String(k); });
  } catch (e) { return false; }
}
/* 坏档清洗：原型键、天文数、重复单子收回界内。只清洗已有状态、
 * 不给旧档添新格（只看不落键）。 */
function _csoClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  st.v = 1;
  st.seq = Math.round(_csoNum(st.seq, 0, 1000000, 0));
  var seen = {}, jobs = [], fixingSeen = Object.create(null), inspectSeen = false;
  (Array.isArray(st.jobs) ? st.jobs : []).forEach(function (j) {
    if (!j || typeof j !== 'object' || Array.isArray(j) || _csoBadId(j.id) || seen[j.id]) return;
    if (['inspect', 'fix'].indexOf(j.kind) < 0) return;
    var ids = [], idSeen = Object.create(null);
    (Array.isArray(j.storeIds) ? j.storeIds : []).forEach(function (x) {
      if (_csoBadId(x) || idSeen[String(x)]) return;
      idSeen[String(x)] = true;
      /* 同一家店重复整改只留一单，服务分不重复涨 */
      if (j.kind === 'fix' && fixingSeen[String(x)]) return;
      if (j.kind === 'fix') fixingSeen[String(x)] = true;
      ids.push(x);
    });
    if (j.kind === 'inspect') {
      if (inspectSeen) return;
      inspectSeen = true;
    }
    if (j.kind === 'fix' && !ids.length) return;
    seen[j.id] = 1;
    jobs.push({
      id: String(j.id), kind: j.kind,
      storeIds: ids.slice(0, 200),
      startDay: Math.round(_csoNum(j.startDay, 0, 100000, 0)),
      dueDay: Math.round(_csoNum(j.dueDay, 0, 100000, 0)),
      cost: Math.round(_csoNum(j.cost, 0, 10000000, 0)),
    });
  });
  st.jobs = jobs.slice(0, CSO_PARAMS.jobCap);
  var scores = {};
  var rawSc = (st.scores && typeof st.scores === 'object' && !Array.isArray(st.scores)) ? st.scores : {};
  Object.keys(rawSc).slice(0, 200).forEach(function (k) {
    if (!_csoStoreKeyOk(k)) return;
    var v = rawSc[k];
    if (!v || typeof v !== 'object' || Array.isArray(v)) return;
    scores[k] = {
      score: Math.round(_csoNum(v.score, 0, 100, 0)),
      day: Math.round(_csoNum(v.day, 0, 100000, 0)),
      lastFixDay: v.lastFixDay == null ? null : Math.round(_csoNum(v.lastFixDay, 0, 100000, 0)),
    };
  });
  st.scores = scores;
  var fixes = {};
  var rawFx = (st.fixes && typeof st.fixes === 'object' && !Array.isArray(st.fixes)) ? st.fixes : {};
  Object.keys(rawFx).slice(0, 200).forEach(function (k) {
    if (!_csoStoreKeyOk(k)) return;
    var v = rawFx[k];
    if (!v || typeof v !== 'object' || Array.isArray(v)) return;
    fixes[k] = {
      score: Math.round(_csoNum(v.score, 0, 100, 0)),
      foundDay: Math.round(_csoNum(v.foundDay, 0, 100000, 0)),
    };
  });
  st.fixes = fixes;
  var handled = (st.handled && typeof st.handled === 'object' && !Array.isArray(st.handled)) ? st.handled : {};
  st.handled = {
    day: Math.round(_csoNum(handled.day, 0, 100000, 0)),
    count: Math.round(_csoNum(handled.count, 0, CSO_PARAMS.handleCapPerDay, 0)),
  };
  var causal = { day: 0, byStore: {} };
  if (st.causal && typeof st.causal === 'object' && !Array.isArray(st.causal)) {
    causal.day = Math.round(_csoNum(st.causal.day, 0, 100000, 0));
    var bs = (st.causal.byStore && typeof st.causal.byStore === 'object' && !Array.isArray(st.causal.byStore)) ? st.causal.byStore : {};
    Object.keys(bs).forEach(function (k) {
      if (!_csoStoreKeyOk(k)) return;
      causal.byStore[k] = _csoNum(bs[k], 0, CSO_PARAMS.impulseCapPerStoreDay, 0);
    });
  }
  st.causal = causal;
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, CSO_PARAMS.logCap).map(function (x) { return { day: Math.round(_csoNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 160) }; });
  return st;
}
function _csoPeek() {
  if (!_csoHasState()) return null;
  try { return _csoClean(GAME.state.cross.csops); } catch (e) { return null; }
}
function _csoEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_csoHasState()) GAME.state.cross.csops = _csoBlank();
  return _csoClean(GAME.state.cross.csops);
}
/* 读档后以存档为准：传存档里的 csops，旧档传 undefined 删掉残留。 */
function csOpsRestore(saved) {
  if (arguments.length === 0) return _csoPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.csops = _csoClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.csops;
  }
  return _csoPeek();
}
function _csoLog(st, today, text) {
  st.log.unshift({ day: today, text: text });
  if (st.log.length > CSO_PARAMS.logCap) st.log.length = CSO_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('客户服务中心', '何晓彤', text, '客服'); } catch (e) {}
}
function _csoSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'csops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _csoGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _csoMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _csoGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _csoOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _csoJobOf(st, kind) {
  if (!st) return null;
  for (var i = 0; i < st.jobs.length; i++) if (st.jobs[i].kind === kind) return st.jobs[i];
  return null;
}
function _csoFixingStoreIds(st) {
  var out = {};
  if (!st) return out;
  st.jobs.forEach(function (j) {
    if (j.kind !== 'fix') return;
    j.storeIds.forEach(function (id) { out[String(id)] = 1; });
  });
  return out;
}
function _csoHandledToday(st, today) {
  return (st && st.handled.day === today) ? st.handled.count : 0;
}
function _csoImpulseToday(st, today, storeId) {
  if (!st || st.causal.day !== today) return 0;
  return st.causal.byStore[String(storeId)] || 0;
}
/* 一张投诉单摆到眼前的样子：哪家店、什么事、拖了几天、谁盯着。 */
function _csoTicketRow(c, today) {
  var store = _csoStoreById(c.storeId);
  var grade = _csoGrade(c);
  var day = Math.round(_csoNum(c.day, 0, 100000, today));
  var dueDay = (typeof c.dueDay === 'number') ? Math.round(c.dueDay) : day + ({ 1: 3, 2: 2, 3: 1 })[grade];
  var stage = Math.round(_csoNum(c.stage, 0, 2, 0));
  return {
    id: String(c.id), storeId: c.storeId,
    storeName: store ? _csoStoreName(store) : '已不在册的门店',
    seg: c.seg, segLabel: _csoSegLabel(c.seg),
    kind: String(c.kind || '差评'), grade: grade, gradeLabel: CSO_GRADE_LABEL[grade],
    day: day, dayTxt: _csoDate(day), ageDays: Math.max(0, today - day),
    dueDay: dueDay, dueTxt: _csoDate(dueDay),
    overdue: !c.handled && today > dueDay,
    stage: stage, stageLabel: CSO_STAGE_LABEL[stage],
    handled: !!c.handled, followup: String(c.followup || ''),
    comp: CSO_PARAMS.compByGrade[grade],
    costs: {
      standard: CSO_PARAMS.laborStandard,
      expedite: CSO_PARAMS.laborExpedite + CSO_PARAMS.compByGrade[grade],
      revisit: c.handled ? CSO_PARAMS.laborFollowup : CSO_PARAMS.laborRevisit + CSO_PARAMS.couponAmt,
    },
  };
}
/* 一屏读数（只读）：工单队列、高价值会员待回访、抽检服务分。
 * 不落键、不扣钱、不替投诉账和会员账落键。 */
function csOpsView() {
  var today = _csoDay();
  var st = _csoPeek();
  var stores = _csoStores();
  var complaints = _csoComplaints();
  var open = [], followups = [];
  var total30 = 0, handled30 = 0, satisfied30 = 0, compMonth = 0;
  complaints.forEach(function (c) {
    var day = Math.round(_csoNum(c.day, 0, 100000, today));
    if (day > today - 30 && day <= today) {
      total30++;
      if (c.handled) handled30++;
      if (c.followup === '已确认满意') satisfied30++;
    }
    if (day > today - 30 && day <= today) {
      compMonth += Math.round(_csoNum(c.compensation, 0, 100000, 0)) + Math.round(_csoNum(c.coupon, 0, 100000, 0));
    }
    if (!c.handled) open.push(_csoTicketRow(c, today));
    else if (c.followup === '待回访') followups.push(_csoTicketRow(c, today));
  });
  var byUrgency = function (a, b) {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    if (a.grade !== b.grade) return b.grade - a.grade;
    return b.ageDays - a.ageDays;
  };
  open.sort(byUrgency);
  followups.sort(byUrgency);
  var memberRows = _csoMemberTickets().map(function (t) {
    var plan = null;
    if (t.state === '待处理' && typeof membChurnPlan === 'function') {
      try { plan = membChurnPlan(t.id, 'call'); } catch (e) { plan = null; }
    }
    return {
      id: String(t.id), tier: t.tier, tierLabel: _csoTierLabel(t.tier),
      segLabel: _csoSegLabel(t.seg), state: t.state,
      count: Math.round(_csoNum(t.count, 0, 100000, 0)),
      dueDay: Math.round(_csoNum(t.dueDay, 0, 100000, today)),
      dueTxt: _csoDate(Math.round(_csoNum(t.dueDay, 0, 100000, today))),
      callCost: plan ? Math.round(plan.upfront) : null,
      callRescued: plan ? Math.round(plan.rescued) : null,
    };
  });
  memberRows.sort(function (a, b) {
    if (a.state !== b.state) return a.state === '待处理' ? -1 : 1;
    return b.count - a.count;
  });
  var fixing = _csoFixingStoreIds(st);
  var scoreRows = [];
  if (st) {
    Object.keys(st.scores).forEach(function (k) {
      var sc = st.scores[k];
      var store = _csoStoreById(k);
      var fx = st.fixes[k];
      scoreRows.push({
        storeId: store ? store.id : k,
        storeName: store ? _csoStoreName(store) : '已不在册的门店',
        score: sc.score, day: sc.day, dayTxt: _csoDate(sc.day),
        low: !!fx, fixing: !!fixing[k],
        fixCost: CSO_PARAMS.fixPerStore,
        foundTxt: fx ? _csoDate(fx.foundDay) : '',
      });
    });
    scoreRows.sort(function (a, b) { return a.score - b.score; });
  }
  var lowOpen = scoreRows.filter(function (r) { return r.low && !r.fixing; });
  return {
    today: today, dateTxt: _csoDate(today),
    engaged: !!st,
    storeCount: stores.length,
    queue: open.slice(0, CSO_PARAMS.queueCap),
    openTotal: open.length,
    overdueTotal: open.filter(function (r) { return r.overdue; }).length,
    majorOpen: open.filter(function (r) { return r.grade >= 3; }).length,
    followups: followups.slice(0, CSO_PARAMS.queueCap),
    followupTotal: followups.length,
    handledToday: _csoHandledToday(st, today),
    handleCap: CSO_PARAMS.handleCapPerDay,
    total30: total30, handled30: handled30, satisfied30: satisfied30,
    closeRate30: total30 ? Math.round(handled30 / total30 * 100) : null,
    compMonth: compMonth,
    members: memberRows,
    memberPeople: memberRows.reduce(function (n, r) { return n + r.count; }, 0),
    memberWaiting: memberRows.filter(function (r) { return r.state === '待处理'; })
      .reduce(function (n, r) { return n + r.count; }, 0),
    inspectCost: stores.length * CSO_PARAMS.inspectPerStore,
    inspectDays: Math.max(1, Math.ceil(stores.length / CSO_PARAMS.inspectStoresPerDay)),
    inspecting: _csoJobOf(st, 'inspect'),
    scores: scoreRows,
    serviceAvg: scoreRows.length
      ? Math.round(scoreRows.reduce(function (n, r) { return n + r.score; }, 0) / scoreRows.length) : null,
    lowStores: lowOpen,
    batchFixCost: lowOpen.length * CSO_PARAMS.fixPerStore,
    log: st ? st.log.slice(0, 6) : [],
  };
}
/* 因果单一出口：客服这条线的读数只从这里出。客人印象的回补只经
 * 投诉账一处、每店每天封顶；会员回来的人只记会员那边一本账，
 * 这里不另算复购。没动过客服这摊事时 engaged=false。 */
function csOpsEffect() {
  var v = csOpsView();
  return {
    engaged: v.engaged,
    openTickets: v.openTotal,
    overdueTickets: v.overdueTotal,
    majorOpen: v.majorOpen,
    followupWaiting: v.followupTotal,
    closeRate30: v.closeRate30,
    serviceAvg: v.serviceAvg,
    lowStores: v.lowStores.map(function (r) { return r.storeId; }),
    memberAtRisk: v.memberPeople,
    handledToday: v.handledToday,
  };
}
/* 部门页眉四格读真账（hq.js 挂这一行）：假数退场。 */
function csOpsKpis() {
  var v = csOpsView();
  return [
    ['待处理客诉', v.openTotal + ' 单'],
    ['重大客诉', v.majorOpen ? v.majorOpen + ' 起待处理' : '暂无'],
    ['近30天投诉办结', v.closeRate30 == null ? '近30天没投诉' : v.closeRate30 + '%'],
    ['高价值会员待回访', v.memberWaiting ? v.memberWaiting.toLocaleString('zh-CN') + ' 人' : '暂无'],
  ];
}
/* 抽检完成时按各店当下样子记服务分：门店评分、店况、没办结的
 * 投诉一起看；刚整改过的店记得这笔。低分列整改，复抽不刷新
 * 已列整改的起算日。 */
function _csoRecordScores(st, storeIds, today) {
  var complaints = _csoComplaints();
  var fixing = _csoFixingStoreIds(st);
  var low = 0;
  storeIds.forEach(function (id) {
    if (fixing[String(id)]) return; /* 整改中的店不被复抽改写或销掉 */
    var store = _csoStoreById(id);
    if (!store) return;
    var rating = (typeof store.rating === 'number') ? store.rating : 4.3;
    var health = (typeof store.health === 'number') ? store.health : 85;
    var openN = 0, recentN = 0;
    complaints.forEach(function (c) {
      if (String(c.storeId) !== String(store.id)) return;
      if (!c.handled) openN++;
      var day = Math.round(_csoNum(c.day, 0, 100000, today));
      if (day > today - 30 && day <= today) recentN++;
    });
    var old = st.scores[String(store.id)];
    var bonus = (old && old.lastFixDay != null && today - old.lastFixDay <= CSO_PARAMS.fixBonusDays)
      ? CSO_PARAMS.fixBonus : 0;
    var score = Math.round(62 + (rating - 4) * 22 + (health - 80) * 0.3 - openN * 4 - recentN + bonus);
    score = Math.max(30, Math.min(98, score));
    st.scores[String(store.id)] = {
      score: score, day: today,
      lastFixDay: old ? old.lastFixDay : null,
    };
    if (score < CSO_PARAMS.lowScoreLine) {
      var oldFix = st.fixes[String(store.id)];
      st.fixes[String(store.id)] = {
        score: score,
        foundDay: oldFix ? Math.min(oldFix.foundDay, today) : today,
      };
      low++;
    } else {
      delete st.fixes[String(store.id)];
    }
  });
  return low;
}
/* 日界/懒结算：到期的抽检、整改逐项办结。投诉逾期的升级与印象
 * 传导在投诉账那边，这里不重复。 */
function csOpsTick(day) {
  var out = { done: [], lowFound: 0 };
  if (!_csoHasState()) return out;
  var today = (day == null) ? _csoDay() : Math.round(_csoNum(day, 0, 100000, _csoDay()));
  var st = _csoEnsure();
  if (!st) return out;
  var remain = [];
  st.jobs.forEach(function (j) {
    if (j.dueDay > today) { remain.push(j); return; }
    var doneDay = Math.min(j.dueDay, today);
    if (j.kind === 'inspect') {
      var low = _csoRecordScores(st, j.storeIds, doneDay);
      out.lowFound += low;
      _csoLog(st, doneDay, '服务质量抽检跑完了 ' + j.storeIds.length + ' 家店，' +
        (low ? '有 ' + low + ' 家店服务分没过 ' + CSO_PARAMS.lowScoreLine + ' 分线，已列整改，整改完销项。'
             : '各店服务分都过了线，客人电话里都说招呼得不错。'));
    } else if (j.kind === 'fix') {
      j.storeIds.forEach(function (id) {
        delete st.fixes[String(id)];
        var sc = st.scores[String(id)];
        if (sc) {
          sc.score = Math.min(95, sc.score + CSO_PARAMS.fixScoreGain);
          sc.lastFixDay = doneDay;
        }
      });
      _csoLog(st, doneDay, '低分店整改办结了 ' + j.storeIds.length + ' 家，培训和人手都补上了，何晓彤把单子销了，服务分回升一截。');
    }
    out.done.push(j.id);
  });
  st.jobs = remain;
  return out;
}
/* 通用开工（抽检/整改）：先校验、看现金、过大额门，全过了才落键
 * 真扣钱。拒绝时不落键、一分不动。 */
function _csoStart(kind, fee, days, storeIds, opts, what, startMsg) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: fee, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _csoCash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash', cost: fee, cash: cash, msg: '账上现金只有 ' + _csoMoney(cash) + '，' + what + '要 ' + _csoMoney(fee) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _csoGate(fee, opts, what);
  if (blocked) return blocked;
  if (!_csoSpend(fee, what)) {
    _csoGateRollback(opts);
    return { ok: false, reason: 'cash', cost: fee, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  var st = _csoEnsure();
  var today = _csoDay();
  var job = {
    id: 'cso-' + (++st.seq), kind: kind, storeIds: storeIds,
    startDay: today, dueDay: today + days, cost: fee,
  };
  st.jobs.push(job);
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  _csoLog(st, today, startMsg);
  return { ok: true, id: job.id, cost: fee, days: days, dueDay: job.dueDay, dueTxt: _csoDate(job.dueDay), msg: '✔ ' + startMsg };
}
function csOpsInspect(opts) {
  opts = _csoOpts(opts);
  csOpsTick();
  var v = csOpsView();
  if (!v.storeCount) return { ok: false, reason: 'none', msg: '眼下还没有详细门店，抽检无从跑起。' };
  if (v.inspecting) return { ok: false, reason: 'active', msg: '抽检正在打电话，' + _csoDate(v.inspecting.dueDay) + ' 跑完，先等这一轮结果。' };
  var ids = _csoStores().map(function (s) { return s.id; });
  return _csoStart('inspect', v.inspectCost, v.inspectDays, ids, opts,
    '给 ' + v.storeCount + ' 家店做服务质量抽检',
    '何晓彤带人挨店打电话回访抽检 ' + v.storeCount + ' 家店，花了 ' + _csoMoney(v.inspectCost) + '，' + _csoDate(v.today + v.inspectDays) + ' 跑完出各店服务分。');
}
function csOpsFixStore(storeId, opts) {
  opts = _csoOpts(opts);
  if (_csoBadId(storeId)) return { ok: false, reason: 'none', msg: '没找到这家店的整改单，先看抽检结果再办。' };
  csOpsTick();
  var v = csOpsView();
  var row = null;
  v.scores.forEach(function (r) { if (String(r.storeId) === String(storeId) && r.low) row = r; });
  if (!row) return { ok: false, reason: 'none', msg: '这家店眼下不在整改单上，不用花这笔钱。' };
  if (row.fixing) return { ok: false, reason: 'active', msg: row.storeName + '正在整改，办结了何晓彤会销项。' };
  return _csoStart('fix', row.fixCost, CSO_PARAMS.fixDays, [row.storeId], opts,
    '整改' + row.storeName + '的服务（抽检 ' + row.score + ' 分）',
    row.storeName + '服务整改已开工：培训、补人手、改流程，花了 ' + _csoMoney(row.fixCost) + '，' + _csoDate(v.today + CSO_PARAMS.fixDays) + ' 前办结销项。');
}
function csOpsFixBatch(opts) {
  opts = _csoOpts(opts);
  csOpsTick();
  var v = csOpsView();
  if (!v.lowStores.length) return { ok: false, reason: 'none', msg: '眼下没有待整改的低分店，各店服务都过线，不用花这笔钱。' };
  return _csoStart('fix', v.batchFixCost, CSO_PARAMS.fixDays,
    v.lowStores.map(function (r) { return r.storeId; }), opts,
    '把 ' + v.lowStores.length + ' 家低分店的服务一并整改',
    v.lowStores.length + ' 家低分店服务整改已一并开工，花了 ' + _csoMoney(v.batchFixCost) + '，' + _csoDate(v.today + CSO_PARAMS.fixDays) + ' 前办结销项。');
}
/* 办一张客诉单：老板定档，真扣人力与赔偿/券钱，客人印象只经投诉
 * 账那一处回补（每店每天封顶）。全部校验在扣钱之前，拒绝零副作用。 */
function csOpsHandle(complaintId, tier, opts) {
  opts = _csoOpts(opts);
  if (_csoBadId(complaintId) || ['standard', 'expedite', 'revisit'].indexOf(tier) < 0) {
    return { ok: false, reason: 'none', msg: '没找到这张单子，先看队列再办。' };
  }
  csOpsTick();
  var today = _csoDay();
  var st = _csoPeek();
  var c = null;
  _csoComplaints().forEach(function (x) { if (String(x.id) === String(complaintId)) c = x; });
  if (!c) return { ok: false, reason: 'none', msg: '这张单子已经不在队列里了，不用再花钱。' };
  var row = _csoTicketRow(c, today);
  var isFollowup = !!c.handled;
  if (isFollowup && !(tier === 'revisit' && c.followup === '待回访')) {
    return { ok: false, reason: 'none', msg: c.followup === '待回访'
      ? '这张单子已经处理过，就等电话回访确认，选回访挽回打过去问到底。'
      : '这张单子已经办结翻篇了，不用再花钱。' };
  }
  if (!isFollowup && tier === 'expedite' && (c.compensation > 0 || c.coupon)) {
    return { ok: false, reason: 'none', msg: '这位客人已经补过了，不重复赔。' };
  }
  if (_csoHandledToday(st, today) >= CSO_PARAMS.handleCapPerDay) {
    return { ok: false, reason: 'cap', msg: '客服今天已经办了 ' + CSO_PARAMS.handleCapPerDay + ' 单，忙不过来了，剩下的明天一早接着办。' };
  }
  var impulse = tier === 'standard' ? 0
    : tier === 'expedite' ? CSO_PARAMS.impulseByGrade[row.grade]
    : isFollowup ? CSO_PARAMS.impulseFollowup : CSO_PARAMS.impulseRevisit;
  if (impulse > 0 && _csoImpulseToday(st, today, c.storeId) + impulse > CSO_PARAMS.impulseCapPerStoreDay) {
    return { ok: false, reason: 'cap', msg: row.storeName + '今天客人印象已经回补够了，再补客人也记不住；这张单先标准处理，或明天再挽回。' };
  }
  var labor = tier === 'standard' ? CSO_PARAMS.laborStandard
    : tier === 'expedite' ? CSO_PARAMS.laborExpedite
    : isFollowup ? CSO_PARAMS.laborFollowup : CSO_PARAMS.laborRevisit;
  var extra = tier === 'expedite' ? row.comp : (tier === 'revisit' && !isFollowup) ? CSO_PARAMS.couponAmt : 0;
  var fee = labor + extra;
  var what = (tier === 'standard' ? '标准处理' : tier === 'expedite' ? '加急赔付' : '回访挽回') +
    row.storeName + '的投诉（' + row.kind + '）';
  var cash = _csoCash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash', cost: fee, cash: cash, msg: '账上现金只有 ' + _csoMoney(cash) + '，' + what + '要 ' + _csoMoney(fee) + '，先把现金腾出来再办，一分没动。' };
  }
  if (typeof custHandleComplaint !== 'function' || typeof custComplaintCompensate !== 'function' ||
      typeof custComplaintFollowup !== 'function') {
    return { ok: false, reason: 'none', msg: '投诉账还没盘好，这张单子先放一放。' };
  }
  var blocked = _csoGate(fee, opts, what);
  if (blocked) return blocked;
  if (!_csoSpend(labor, what + '人力')) {
    _csoGateRollback(opts);
    return { ok: false, reason: 'cash', cost: fee, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  var done = false, note = '';
  try {
    if (tier === 'standard') {
      done = !!custHandleComplaint(c.id, 'reply');
      note = '客服回话安抚了客人，约好两天后电话回访确认。';
    } else if (tier === 'expedite') {
      var r1 = custComplaintCompensate(c.id);
      done = !!(r1 && r1.ok);
      note = '主管亲自盯着加急办了，赔了客人 ' + _csoMoney(row.comp) + '，约好两天后电话回访确认。';
    } else if (isFollowup) {
      /* 补过钱/券的客人多半点头；只回了话没补的要紧投诉，客人可能
       * 还不满意——单子重新打开、换更高一层的人盯着（投诉账口径）。 */
      var satisfied = !!(c.compensation > 0 || c.coupon) || row.grade < 3;
      var r2 = custComplaintFollowup(c.id, satisfied);
      done = !!(r2 && r2.ok);
      note = satisfied ? '电话回访问到底了，客人点头说满意，这事翻篇了。'
        : '电话回访里客人说还不满意，单子重新打开，换更高一层的人盯着，明天就得跟进。';
    } else {
      done = !!custHandleComplaint(c.id, 'coupon', CSO_PARAMS.couponAmt);
      note = '补了客人 ' + _csoMoney(CSO_PARAMS.couponAmt) + ' 券挽回，约好两天后电话回访确认。';
    }
  } catch (e) { done = false; }
  if (!done) {
    /* 校验都过了还办不成，只可能是投诉账那边刚被人办掉：人力钱
     * 已花在打电话上，如实记账，不重复赔、不重复回补印象。 */
    var stFail = _csoEnsure();
    _csoLog(stFail, today, what + '时发现这张单子刚被办掉，人力花了 ' + _csoMoney(labor) + '，赔偿和券没重复发。');
    return { ok: false, reason: 'active', cost: labor, msg: '这张单子刚被办掉了，人力花了 ' + _csoMoney(labor) + '，赔偿和券没重复发。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var st2 = _csoEnsure();
  if (st2.handled.day !== today) st2.handled = { day: today, count: 0 };
  st2.handled.count++;
  if (impulse > 0) {
    if (st2.causal.day !== today) st2.causal = { day: today, byStore: {} };
    st2.causal.byStore[String(c.storeId)] = _csoImpulseToday(st2, today, c.storeId) + impulse;
  }
  var text = row.storeName + '的投诉（' + row.kind + '，' + row.segLabel + '）' + note + '共花 ' + _csoMoney(fee) + '。';
  _csoLog(st2, today, text);
  return { ok: true, id: row.id, tier: tier, cost: fee, labor: labor, extra: extra, msg: '✔ ' + text };
}
/* 高价值会员流失挽回：派单走会员那边的账，同一张单只派一次。
 * 这里只把金卡、黑金的单子摆到客服眼前并过大额门。 */
function csOpsMemberRescue(ticketId, kind, opts) {
  opts = _csoOpts(opts);
  kind = kind || 'call';
  if (_csoBadId(ticketId) || ['call', 'tasting'].indexOf(kind) < 0) {
    return { ok: false, reason: 'none', msg: '没找到这批会员，先看待回访名单再办。' };
  }
  csOpsTick();
  var t = null;
  _csoMemberTickets().forEach(function (x) { if (String(x.id) === String(ticketId)) t = x; });
  if (!t) return { ok: false, reason: 'none', msg: '这批会员已经不在待回访名单里了，不用再花钱找人。' };
  if (t.state === '处理中') {
    return { ok: false, reason: 'active', msg: '这批' + _csoTierLabel(t.tier) + '已经派人招呼了，等七天看回来多少，两边不重复找人。' };
  }
  if (typeof membChurnPreview !== 'function' || typeof membChurnTask !== 'function') {
    return { ok: false, reason: 'none', msg: '会员账还没盘好，这批人先放一放。' };
  }
  var pre = null;
  try { pre = membChurnPreview(t.id, kind); } catch (e) { pre = null; }
  if (!pre || !pre.ok) {
    return { ok: false, reason: 'none', msg: (pre && pre.reason) ? pre.reason + '，钱一分没动。' : '这批人眼下招呼不了，钱一分没动。' };
  }
  var fee = Math.round(pre.plan.upfront);
  var what = (kind === 'call' ? '电话回访' : '请来试吃招呼') + _csoSegLabel(t.seg) + '里 ' +
    pre.plan.targeted.toLocaleString('zh-CN') + ' 位' + _csoTierLabel(t.tier);
  var blocked = _csoGate(fee, opts, what);
  if (blocked) return blocked;
  var r = null;
  try { r = membChurnTask(t.id, kind); } catch (e) { r = null; }
  if (!r || !r.ok) {
    _csoGateRollback(opts);
    return { ok: false, reason: 'none', msg: ((r && r.reason) || '这批人眼下招呼不了') + '，钱一分没动。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var st = _csoEnsure();
  var text = '派客服' + what + '，先花 ' + _csoMoney(fee) + '，预计七天里约 ' +
    pre.plan.rescued.toLocaleString('zh-CN') + ' 人回来，回来的人消费记在会员账上。';
  _csoLog(st, _csoDay(), text);
  return { ok: true, id: String(t.id), kind: kind, cost: fee, rescued: pre.plan.rescued, msg: '✔ ' + text };
}
/* 客服卡：工单队列、高价值会员待回访、抽检服务分摆在眼前。
 * 打开时先懒结算，与日界同一套账；没动过这摊事时只看不落键。 */
function csOpsHTML() {
  csOpsTick();
  var v = csOpsView();
  var msg = csoMsg;
  csoMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var ticketBtns = function (r) {
    if (r.handled) {
      return '<button class="actBtn" data-cso-handle="' + _csoEsc(r.id) + ':revisit">回访挽回 · ' + _csoMoney(r.costs.revisit) + '</button>';
    }
    return '<button class="actBtn" data-cso-handle="' + _csoEsc(r.id) + ':standard">标准处理 · ' + _csoMoney(r.costs.standard) + '</button> ' +
      '<button class="actBtn" data-cso-handle="' + _csoEsc(r.id) + ':revisit">回访挽回 · ' + _csoMoney(r.costs.revisit) + '</button> ' +
      '<button class="actBtn" data-cso-handle="' + _csoEsc(r.id) + ':expedite">加急赔付 · ' + _csoMoney(r.costs.expedite) + '</button>';
  };
  var queueRows = v.queue.map(function (r) {
    var state = r.overdue
      ? '<b style="color:#FF9D9D">约好 ' + r.dueTxt + ' 前跟进，已经拖过了，现在' + r.stageLabel + '</b>'
      : r.dayTxt + ' 来的单，约好 ' + r.dueTxt + ' 前跟进，' + r.stageLabel;
    return '<div class="kvR"><span>' + _csoEsc(r.storeName) + ' · ' + _csoEsc(r.kind) +
      (r.grade >= 3 ? ' <span class="pill warn">重大客诉</span>' : ' <span class="pill">' + r.gradeLabel + '</span>') +
      '<br><small style="color:var(--mut)">' + r.segLabel + '客人 · ' + state + '</small></span>' +
      '<span style="text-align:right">' + ticketBtns(r) + '</span></div>';
  }).join('');
  var followRows = v.followups.map(function (r) {
    return '<div class="kvR"><span>' + _csoEsc(r.storeName) + ' · ' + _csoEsc(r.kind) +
      '<br><small style="color:var(--mut)">已经处理过，就等电话回访问客人满不满意</small></span>' +
      '<span>' + ticketBtns(r) + '</span></div>';
  }).join('');
  var memberRows = v.members.map(function (r) {
    var state = r.state === '处理中'
      ? '已经派人招呼了，等七天看回来多少'
      : r.count.toLocaleString('zh-CN') + ' 人一个多月没来了，' + r.dueTxt + ' 前再不招呼就真沉下去了' +
        (r.callCost != null ? '；电话回访先花 ' + _csoMoney(r.callCost) + '，预计约 ' + r.callRescued.toLocaleString('zh-CN') + ' 人回来' : '');
    var btns = r.state === '处理中'
      ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等结果</span>'
      : '<button class="actBtn" data-cso-member="' + _csoEsc(r.id) + ':call">电话回访</button> ' +
        '<button class="actBtn" data-cso-member="' + _csoEsc(r.id) + ':tasting">请来试吃</button>';
    return '<div class="kvR"><span>' + r.segLabel + '里的' + r.tierLabel +
      '<br><small style="color:var(--mut)">' + state + '</small></span><span>' + btns + '</span></div>';
  }).join('');
  var scoreRows = v.scores.map(function (r) {
    var state = r.fixing ? '正在整改，等办结销项'
      : r.low ? '<b style="color:#FF9D9D">' + r.foundTxt + ' 抽检没过线，已列整改</b>'
      : r.dayTxt + ' 抽检，客人说招呼得不错';
    var btn = r.fixing
      ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等销项</span>'
      : r.low ? '<button class="actBtn" data-cso-fix="' + _csoEsc(r.storeId) + '">整改 · ' + _csoMoney(r.fixCost) + '</button>'
      : '<span style="color:#7BC98F;font-size:11.5px;font-weight:700">过线</span>';
    return '<div class="kvR"><span>' + _csoEsc(r.storeName) + ' · 服务分 ' + r.score +
      '<br><small style="color:var(--mut)">' + state + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  return '<div class="miniCard glass" id="csoCard" style="margin-bottom:12px"><h4>客诉工单与服务抽检 · 何晓彤盯着</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('待处理客诉', v.openTotal + ' 单', v.overdueTotal ? v.overdueTotal + ' 单已拖过约好的日子' : '都在约好的日子内') +
    kpi('重大客诉', v.majorOpen ? v.majorOpen + ' 起' : '暂无', '食安这类很要紧的单子') +
    kpi('近30天投诉办结', v.closeRate30 == null ? '没投诉' : v.closeRate30 + '%',
      v.total30 ? '共 ' + v.total30 + ' 单，客人确认满意 ' + v.satisfied30 + ' 单' : '客人们最近挺满意') +
    kpi('高价值会员待回访', v.memberWaiting ? v.memberWaiting.toLocaleString('zh-CN') + ' 人' : '暂无', '金卡黑金一个多月没来的') +
    kpi('门店服务分', v.serviceAvg == null ? '还没抽检' : v.serviceAvg + ' 分',
      v.lowStores.length ? v.lowStores.length + ' 家店没过线待整改' : '抽检过的店都过线') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">单子都是门店真收到的投诉：标准处理只花人力回话安抚，回访挽回补券把客人请回来，加急赔付按要紧程度真赔一笔、主管亲自盯。办完都约好两天后电话回访确认；拖过约好日子没人管，客人印象还会再跌。客服一天最多办 ' + v.handleCap + ' 单，今天已办 ' + v.handledToday + ' 单。近30天赔偿和补券共花了 ' + _csoMoney(v.compMonth) + '。</div>' +
    '<div class="toolRow"><span class="cnt csoMsg">' + _csoEsc(msg) + '</span></div>' +
    (queueRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">队列里没有待处理的投诉，客人们最近挺满意。</div>') +
    (v.openTotal > v.queue.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">队列里还有 ' + (v.openTotal - v.queue.length) + ' 单，先把上面最要紧的办掉。</div>' : '') +
    (followRows ? '<div style="font-size:12.5px;font-weight:800;margin-top:12px">等电话回访确认的单子（' + v.followupTotal + ' 单）</div>' + followRows : '') +
    '<div style="font-size:12.5px;font-weight:800;margin-top:12px">高价值会员流失挽回</div>' +
    (memberRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">金卡黑金最近都常来，没有快要不来的人要招呼。</div>') +
    '<div style="font-size:12.5px;font-weight:800;margin-top:12px">服务质量抽检</div>' +
    '<div class="cpNote" style="margin:6px 0">何晓彤带人挨店打电话回访客人，问招呼得怎么样；服务分没过 ' + CSO_PARAMS.lowScoreLine + ' 分线的店列整改，培训补人手改流程，整改完销项。</div>' +
    '<div class="toolRow">' +
    (v.inspecting
      ? '<span class="cnt">抽检正在打电话，' + _csoDate(v.inspecting.dueDay) + ' 跑完</span>'
      : '<button class="actBtn" data-cso-inspect="1">全门店服务抽检 · ' + v.storeCount + ' 家 · ' + _csoMoney(v.inspectCost) + '</button>') +
    (v.lowStores.length ? '<button class="actBtn" data-cso-batch="1">低分店一并整改 · ' + v.lowStores.length + ' 家 · ' + _csoMoney(v.batchFixCost) + '</button>' : '') +
    '</div>' +
    (scoreRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">还没抽检过，各店招呼客人到底怎么样，打一轮电话才知道。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">' +
      v.log.slice(0, 3).map(function (x) { return _csoEsc(_csoDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _csoConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function csOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    csoMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var run = function (fn, confirmText) {
    var r = fn({});
    if (r && r.needFounderConfirm && _csoConfirm(r.msg + '\n' + confirmText)) r = fn({ founderConfirmed: true });
    done(r && r.msg);
  };
  root.querySelectorAll('[data-cso-handle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = String(b.dataset.csoHandle).split(':');
      run(function (opts) { return csOpsHandle(p[0], p[1], opts); }, '确认要这样办这张单子吗？');
    });
  });
  root.querySelectorAll('[data-cso-member]').forEach(function (b) {
    b.addEventListener('click', function () {
      var p = String(b.dataset.csoMember).split(':');
      run(function (opts) { return csOpsMemberRescue(p[0], p[1], opts); }, '确认要派客服招呼这批会员吗？');
    });
  });
  root.querySelectorAll('[data-cso-inspect]').forEach(function (b) {
    b.addEventListener('click', function () { run(function (opts) { return csOpsInspect(opts); }, '确认要跑抽检吗？'); });
  });
  root.querySelectorAll('[data-cso-fix]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.csoFix;
      run(function (opts) { return csOpsFixStore(id, opts); }, '确认要整改吗？');
    });
  });
  root.querySelectorAll('[data-cso-batch]').forEach(function (b) {
    b.addEventListener('click', function () { run(function (opts) { return csOpsFixBatch(opts); }, '确认要一并整改吗？'); });
  });
}
/* 客户服务页挂载：把客服卡摆到客户服务中心眼前，按钮点完重画。 */
function csOpsMount(el, d) {
  if (!el || !d || d.id !== 'cs' || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="csoBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#csoBox');
  var draw = function () {
    box.innerHTML = csOpsHTML();
    csOpsBind(box, draw);
  };
  draw();
}
