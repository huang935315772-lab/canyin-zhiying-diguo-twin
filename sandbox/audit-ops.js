/* ================= 审计风控中心 · 专项审计校准（sandbox/audit-ops.js）v3.20 =================
 * 原来的审计页是写死的假数（在审 5 个、整改率 89%、举报 2 件），
 * 点一下免费立案、刷新就没。内控那摊（cross.js：六条钱路体检、
 * 拆岗、舞弊线索深挖）已经是真的，本文件不重复它，只补审计
 * 风控中心本职的三条闭环，全部老板亲手开启、真扣钱、真等天数：
 *   ① 专项审计立项：选采购 / 门店经营 / 库存盘点 / 工程结算一摊，
 *      郑丽娟带队真翻几天账，审完按当下真实样子出问题清单
 *      （压着的采购单、亏钱的店、快见底的原料、拓展的大额单），
 *      问题逐项花钱整改、等工期、销项；拖过两周没销项就升级
 *      督办，责任部门办事先慢一截（只经 auditOpsEffDrag 一处）；
 *   ② 举报核查：举报箱里只摆真冒出来的异常——半夜出去的大额
 *      钱、你与公司之间没了结的关联往来、同一个人拆成多笔压在
 *      审批里的单子。核查真花钱等几天，查实追回的钱只进公司
 *      现金一处，查无实据就明说查无，核查费就当买个安心。
 *      与内控舞弊线索错开信号，同一笔钱不在两处追回；
 *   ③ 内控评价：花钱请审计组把各中心逐个评一遍，按预算花得
 *      快不快、压着多少单、问题销没销、钱路风险高不高出分，
 *      信息技术那边账目安稳分低了，财务与信息技术的分也跟着
 *      低（v3.16 遗留的消费方，本版接上）。分低的部门办事效率
 *      只经 auditOpsEffDrag 一处往下压，封顶 5 分，整改销项后
 *      分数回升、压制随之解除。
 * 状态挂 GAME.state.cross.auditops（随全量克隆进存档，格式仍
 * 为 1），懒种子：只看不落键、开局零变化；旧档没有这一格照常
 * 打开。文案只写游戏世界里的事（哪摊账、哪家店、哪天办完）。
 * 集成（集成组）：本文件排在 cross.js 与 it-ops.js 之后拼入；
 * 审计页挂 auditOpsMount(el, d) 一行；日界调 auditOpsTick(day)
 * 一行（不调也不丢账，打开审计页会懒结算）；读档后调
 * auditOpsRestore(存档里的 cross.auditops，旧档传 undefined)；
 * 部门效率在 talent.js deptEffLive 里读 auditOpsEffDrag 一处。 */
var AUDIT_OPS_PARAMS = {
  fixCostBySev: [0, 3500, 6500, 10000], /* 问题整改每项（元）：补单据、改流程、培训 */
  fixDaysBySev: [0, 3, 5, 7],
  findingGraceDays: 14,   /* 问题查出后两周内整改不升级、不压效率 */
  escalateCostUp: 0.2,    /* 升级督办后整改多花两成（加派人手盯） */
  evalCost: 15000,        /* 内控评价一次（元）：审计组逐中心翻账打分 */
  evalDays: 7,
  evalMinGapDays: 30,     /* 评完一个月内不重评，分数靠整改挣回来 */
  reportCostBase: 4000,   /* 举报核查（元）：翻单据对流水 */
  reportCostRate: 0.05,
  reportCostCap: 12000,
  recoverCap: 60000,      /* 单件举报追回封顶，防一笔天文数冲垮现金账 */
  handledSuppressDays: 90,/* 核查过的举报三个月内不重复冒 */
  effDragCap: 5,          /* 低分与逾期问题压部门效率的封顶（分） */
  jobCap: 40, findingCap: 80, logCap: 40,
};
var AUDIT_OPS_SCOPES = [
  { id: 'purchase', name: '采购专项审计', deptId: 'scm', fee: 18000, days: 6,
    desc: '翻采购单与供应商的账：压着没批的单、预算花得太快的口子' },
  { id: 'store', name: '门店经营审计', deptId: 'ops', fee: 0, days: 0,
    desc: '逐店对现金日结与经营账：亏钱、店况差、口碑掉的店先查' },
  { id: 'stock', name: '库存盘点审计', deptId: 'scm', fee: 12000, days: 5,
    desc: '进仓盘实数对账面：快见底的原料、货单对不上的进货单' },
  { id: 'project', name: '工程结算审计', deptId: 'exp', fee: 20000, days: 7,
    desc: '翻新店工程与装修结算：大额工程单、拓展预算花到哪了' },
];
var aoMsg = '';
function _aoNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _aoBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _aoDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _aoDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _aoMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _aoEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _aoCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _aoDepts() {
  try { return (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) ? DEPTS.filter(function (d) { return d && !_aoBadId(d.id); }) : []; } catch (e) { return []; }
}
function _aoDept(id) {
  var found = null;
  _aoDepts().forEach(function (d) { if (d.id === id) found = d; });
  return found;
}
function _aoDeptByName(name) {
  var found = null;
  _aoDepts().forEach(function (d) { if (d.name === name) found = d; });
  return found;
}
function _aoStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    if (Array.isArray(list) && list.length) return list.filter(function (s) { return s && !_aoBadId(s.id); });
  } catch (e) {}
  try { return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX.filter(function (s) { return s && !_aoBadId(s.id); }) : []; } catch (e) { return []; }
}
function _aoApprs() {
  try { if (typeof APPR !== 'undefined' && Array.isArray(APPR) && APPR.length) return APPR; } catch (e) {}
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.approvals && Array.isArray(GAME.state.approvals.list)) ? GAME.state.approvals.list : []; } catch (e) { return []; }
}
function _aoInvItems() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory && Array.isArray(GAME.state.inventory.items)) ? GAME.state.inventory.items : []; } catch (e) { return []; }
}
function _aoInvOrders() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory && Array.isArray(GAME.state.inventory.orders)) ? GAME.state.inventory.orders : []; } catch (e) { return []; }
}
function _aoHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.auditops && typeof GAME.state.cross.auditops === 'object' && !Array.isArray(GAME.state.cross.auditops)); } catch (e) { return false; }
}
function _aoBlank() {
  return { v: 1, seq: 0, jobs: [], findings: [], handled: {},
    eval: { lastDay: null, scores: null, openIds: [] },
    stats: { auditsDone: 0, findingsClosed: 0, reportsDone: 0, recoveredTotal: 0 },
    log: [] };
}
/* 坏档清洗：原型键、天文数、重复单子收回界内。只清洗已有状态、
 * 不给旧档添新格（只看不落键）。 */
function _aoClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  st.v = 1;
  st.seq = Math.round(_aoNum(st.seq, 0, 1000000, 0));
  var seen = {}, seenJob = {}, jobs = [];
  (Array.isArray(st.jobs) ? st.jobs : []).forEach(function (j) {
    if (!j || typeof j !== 'object' || Array.isArray(j) || _aoBadId(j.id) || seen[j.id]) return;
    if (['audit', 'fix', 'report', 'eval'].indexOf(j.kind) < 0) return;
    /* 同一件事重复的单只留一单：重复核查不重复追回、重复整改不重复销项 */
    var jobKey = j.kind === 'report' ? 'report|' + j.reportId
      : j.kind === 'fix' ? 'fix|' + j.findingId
      : j.kind === 'audit' ? 'audit' : 'eval';
    if ((j.kind === 'report' && _aoBadId(j.reportId))
        || (j.kind === 'fix' && _aoBadId(j.findingId))) return;
    if (seenJob[jobKey]) return;
    seenJob[jobKey] = 1;
    seen[j.id] = 1;
    jobs.push({
      id: String(j.id), kind: j.kind,
      scope: AUDIT_OPS_SCOPES.some(function (s) { return s.id === j.scope; }) ? j.scope : '',
      findingId: _aoBadId(j.findingId) ? '' : String(j.findingId),
      reportId: _aoBadId(j.reportId) ? '' : String(j.reportId),
      title: String(j.title || '').slice(0, 80),
      deptId: _aoBadId(j.deptId) ? '' : String(j.deptId),
      atRisk: Math.round(_aoNum(j.atRisk, 0, 1000000, 0)),
      evidence: Math.round(_aoNum(j.evidence, 0, 100, 0)),
      startDay: Math.round(_aoNum(j.startDay, 0, 100000, 0)),
      dueDay: Math.round(_aoNum(j.dueDay, 0, 100000, 0)),
      cost: Math.round(_aoNum(j.cost, 0, 10000000, 0)),
    });
  });
  st.jobs = jobs.slice(0, AUDIT_OPS_PARAMS.jobCap);
  var fseen = {}, fkeySeen = {}, findings = [];
  (Array.isArray(st.findings) ? st.findings : []).forEach(function (f) {
    if (!f || typeof f !== 'object' || Array.isArray(f) || _aoBadId(f.id) || fseen[f.id]) return;
    if (['open', 'fixing', 'closed'].indexOf(f.status) < 0) return;
    if (f.status !== 'closed' && !_aoBadId(f.key)) {
      if (fkeySeen[f.key]) return; /* 同一问题未销项只留一项 */
      fkeySeen[f.key] = 1;
    }
    fseen[f.id] = 1;
    findings.push({
      id: String(f.id),
      key: _aoBadId(f.key) ? String(f.id) : String(f.key).slice(0, 80),
      scope: AUDIT_OPS_SCOPES.some(function (s) { return s.id === f.scope; }) ? f.scope : '',
      deptId: _aoBadId(f.deptId) ? '' : String(f.deptId),
      title: String(f.title || '审计问题').slice(0, 80),
      desc: String(f.desc || '').slice(0, 200),
      severity: Math.round(_aoNum(f.severity, 1, 3, 1)),
      amount: Math.round(_aoNum(f.amount, 0, 10000000, 0)),
      foundDay: Math.round(_aoNum(f.foundDay, 0, 100000, 0)),
      dueDay: Math.round(_aoNum(f.dueDay, 0, 100000, 0)),
      status: f.status,
      escalated: !!f.escalated,
      closedDay: f.closedDay == null ? null : Math.round(_aoNum(f.closedDay, 0, 100000, 0)),
    });
  });
  st.findings = findings.slice(0, AUDIT_OPS_PARAMS.findingCap);
  var handled = {};
  var rawH = (st.handled && typeof st.handled === 'object' && !Array.isArray(st.handled)) ? st.handled : {};
  Object.keys(rawH).slice(0, 200).forEach(function (k) {
    if (_aoBadId(k)) return;
    handled[k] = Math.min(_aoDay(), Math.round(_aoNum(rawH[k], 0, 100000, 0)));
  });
  st.handled = handled;
  var ev = (st.eval && typeof st.eval === 'object' && !Array.isArray(st.eval)) ? st.eval : {};
  var scores = null;
  if (ev.scores && typeof ev.scores === 'object' && !Array.isArray(ev.scores)) {
    scores = {};
    Object.keys(ev.scores).slice(0, 40).forEach(function (k) {
      if (_aoBadId(k)) return;
      scores[k] = Math.round(_aoNum(ev.scores[k], 0, 100, 0));
    });
    if (!Object.keys(scores).length) scores = null;
  }
  st.eval = {
    lastDay: ev.lastDay == null ? null
      : Math.min(_aoDay(), Math.round(_aoNum(ev.lastDay, 0, 100000, 0))),
    scores: scores,
    openIds: (Array.isArray(ev.openIds) ? ev.openIds : []).filter(function (x) { return !_aoBadId(x); }).map(String).slice(0, 80),
  };
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    auditsDone: Math.round(_aoNum(stats.auditsDone, 0, 100000, 0)),
    findingsClosed: Math.round(_aoNum(stats.findingsClosed, 0, 100000, 0)),
    reportsDone: Math.round(_aoNum(stats.reportsDone, 0, 100000, 0)),
    recoveredTotal: Math.round(_aoNum(stats.recoveredTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, AUDIT_OPS_PARAMS.logCap).map(function (x) { return { day: Math.round(_aoNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 200) }; });
  return st;
}
function _aoPeek() {
  if (!_aoHasState()) return null;
  try { return _aoClean(GAME.state.cross.auditops); } catch (e) { return null; }
}
function _aoEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_aoHasState()) GAME.state.cross.auditops = _aoBlank();
  return _aoClean(GAME.state.cross.auditops);
}
/* 读档后以存档为准：传存档里的 auditops，旧档传 undefined 删掉残留。 */
function auditOpsRestore(saved) {
  if (arguments.length === 0) return _aoPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.auditops = _aoClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.auditops;
  }
  return _aoPeek();
}
function _aoLog(st, today, text) {
  st.log.unshift({ day: today, text: text });
  if (st.log.length > AUDIT_OPS_PARAMS.logCap) st.log.length = AUDIT_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('审计风控中心', '郑丽娟', text, '审计'); } catch (e) {}
}
function _aoSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'auditops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
function _aoEarn(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.earn === 'function' &&
      GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'auditops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _aoGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _aoMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _aoGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _aoOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _aoScopeQuote(scopeId) {
  var scope = null;
  AUDIT_OPS_SCOPES.forEach(function (s) { if (s.id === scopeId) scope = s; });
  if (!scope) return null;
  if (scope.id === 'store') {
    var n = _aoStores().length;
    return { scope: scope, fee: Math.max(8000, n * 1200), days: Math.min(10, Math.max(3, Math.ceil(n / 2) + 2)), storeCount: n };
  }
  return { scope: scope, fee: scope.fee, days: scope.days, storeCount: _aoStores().length };
}
function _aoJobOf(st, kind) {
  if (!st) return null;
  for (var i = 0; i < st.jobs.length; i++) if (st.jobs[i].kind === kind) return st.jobs[i];
  return null;
}
function _aoFixCost(f) {
  var base = AUDIT_OPS_PARAMS.fixCostBySev[f.severity] || 3500;
  return f.escalated ? Math.round(base * (1 + AUDIT_OPS_PARAMS.escalateCostUp) / 100) * 100 : base;
}
/* 举报箱：只摆真冒出来的异常，与内控舞弊线索错开信号——
 * 半夜出去的大额钱、没了结的关联往来、同一个人拆成多笔的单子。
 * 只读现算，不落键；核查过的三个月内不重复冒。 */
function _aoReports(st, today) {
  var handled = st ? st.handled : {};
  var running = {};
  if (st) st.jobs.forEach(function (j) { if (j.kind === 'report' && j.reportId) running[j.reportId] = j; });
  var out = [];
  var push = function (r) {
    if (_aoBadId(r.id)) return;
    if (handled[r.id] != null && today - handled[r.id] < AUDIT_OPS_PARAMS.handledSuppressDays) return;
    r.running = running[r.id] || null;
    r.verifyCost = Math.min(AUDIT_OPS_PARAMS.reportCostCap,
      Math.round((AUDIT_OPS_PARAMS.reportCostBase + r.atRisk * AUDIT_OPS_PARAMS.reportCostRate) / 100) * 100);
    r.verifyDays = r.atRisk >= 60000 ? 7 : r.atRisk >= 30000 ? 5 : 4;
    out.push(r);
  };
  /* ① 半夜出去的大额钱（近 30 天现金流水） */
  try {
    var journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money && Array.isArray(GAME.state.money.journal))
      ? GAME.state.money.journal : [];
    journal.forEach(function (e) {
      if (!e || typeof e.amountC !== 'number' || e.amountC > -3000000) return;
      if (typeof e.day !== 'number' || today - e.day > 30 || e.day > today) return;
      var min = (typeof e.min === 'number') ? e.min : 720;
      if (!(min >= 1320 || min < 360)) return;
      if (e.bizRef && e.bizRef.type === 'auditops') return;
      var amt = Math.round(-e.amountC / 100);
      var hh = String(Math.floor(min / 60)).padStart(2, '0') + ':' + String(min % 60).padStart(2, '0');
      push({
        id: 'night-' + (e.seq != null ? e.seq : (e.day + '-' + amt)),
        kind: '半夜的大额支出',
        title: _aoDate(e.day) + ' ' + hh + ' 出去了 ' + _aoMoney(amt),
        desc: '夜里没人上班的时候出去这么大一笔钱' + (e.memo ? '（单据上写的是「' + String(e.memo).slice(0, 40) + '」）' : '') +
          '，举报的人说这笔账对不上，郑丽娟要翻单据核经手人。',
        deptId: 'fin',
        atRisk: Math.min(100000, Math.round(amt * 0.3)),
        evidence: Math.min(85, 50 + Math.floor(amt / 10000)),
      });
    });
  } catch (e) {}
  /* ② 你与公司之间没了结的关联往来 */
  try {
    var fl = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.founderLife : null;
    var warns = (fl && Array.isArray(fl.relatedWarnings)) ? fl.relatedWarnings : [];
    warns.forEach(function (w) {
      if (!w || w.status !== '审查中' || !(+w.amountYuan > 0)) return;
      push({
        id: 'related-' + (w.reviewId || ((w.day || 0) + '-' + Math.round(+w.amountYuan))),
        kind: '关联往来没了结',
        title: '一笔 ' + _aoMoney(+w.amountYuan) + ' 的关联往来还挂着',
        desc: (w.note ? String(w.note).slice(0, 80) + '。' : '') +
          '公司与你个人之间的钱没了结，举报箱里有人盯着这笔，核查清楚是退回公司还是走完手续。',
        deptId: 'fin',
        atRisk: Math.min(100000, Math.round(+w.amountYuan)),
        evidence: 65,
      });
    });
  } catch (e) {}
  /* ③ 同一个人拆成多笔压在审批里的单子（单笔都不到十万，
   * 十万以上的单子归内控线索深挖，这里不重复查同一笔钱） */
  try {
    var byApplicant = Object.create(null);
    _aoApprs().forEach(function (a) {
      if (!a || a.status !== '待审批' || !a.applicant) return;
      var amt = +a.amount || 0;
      if (amt < 30000 || amt >= 100000) return;
      var key = String(a.applicant);
      if (!byApplicant[key]) byApplicant[key] = { applicant: key, dept: a.dept || '', count: 0, total: 0 };
      byApplicant[key].count++;
      byApplicant[key].total += amt;
    });
    Object.keys(byApplicant).forEach(function (k) {
      var g = byApplicant[k];
      if (g.count < 3 || g.total < 120000) return;
      var dept = _aoDeptByName(g.dept);
      push({
        id: 'split-' + g.applicant,
        kind: '拆单嫌疑',
        title: g.applicant + ' 有 ' + g.count + ' 笔单子压在审批里',
        desc: '单笔都不到十万，合起来 ' + _aoMoney(g.total) + '，像是把一笔大钱拆开绕审批。' +
          '举报的人说这几笔其实是一件事，核查要把单子摆到一起看。',
        deptId: dept ? dept.id : 'fin',
        atRisk: Math.min(80000, Math.round(g.total * 0.2)),
        evidence: Math.min(80, 45 + Math.floor(g.total / 20000)),
      });
    });
  } catch (e) {}
  out.sort(function (a, b) { return b.atRisk - a.atRisk; });
  return out.slice(0, 8);
}
/* 内控分现算（评价办结时定格）：预算、压单、未销问题、钱路
 * 风险、账目安稳分一起看。只读，不落键。 */
function _aoComputeScores(st) {
  var depts = _aoDepts();
  var apprs = _aoApprs().filter(function (a) { return a && a.status === '待审批'; });
  var openFindings = st ? st.findings.filter(function (f) { return f.status !== 'closed'; }) : [];
  var today = _aoDay();
  var flowRiskByDept = {};
  try {
    if (typeof ictrlProcessView === 'function') {
      ictrlProcessView().forEach(function (v) {
        var flow = (typeof ICTRL_FLOWS !== 'undefined') ? ICTRL_FLOWS.find(function (f) { return f.id === v.id; }) : null;
        if (!flow) return;
        if (!flowRiskByDept[flow.deptId]) flowRiskByDept[flow.deptId] = [];
        flowRiskByDept[flow.deptId].push(v.score);
      });
    }
  } catch (e) {}
  var security = null;
  try {
    if (typeof itOpsEffect === 'function') {
      var eff = itOpsEffect();
      if (eff && eff.engaged && typeof eff.securityScore === 'number') security = eff.securityScore;
    }
  } catch (e) {}
  var cash = _aoCash();
  var scores = {};
  depts.forEach(function (d) {
    var score = 92;
    var used = (typeof d.used === 'number') ? d.used : 50;
    if (used > 70) score -= Math.min(12, (used - 70) * 0.4);
    var mine = apprs.filter(function (a) { return a.dept === d.name; });
    if (mine.length) {
      var amt = mine.reduce(function (n, a) { return n + (+a.amount || 0); }, 0);
      score -= Math.min(10, mine.length * 2 + Math.floor(amt / 200000));
    }
    var myFindings = openFindings.filter(function (f) { return f.deptId === d.id; });
    if (myFindings.length) {
      score -= Math.min(15, myFindings.reduce(function (n, f) { return n + f.severity * 3; }, 0));
      var overdue = myFindings.filter(function (f) { return f.status === 'open' && today > f.dueDay; }).length;
      score -= Math.min(10, overdue * 5);
    }
    var risks = flowRiskByDept[d.id];
    if (risks && risks.length) {
      var avg = risks.reduce(function (n, x) { return n + x; }, 0) / risks.length;
      if (avg > 55) score -= Math.min(8, (avg - 55) * 0.2);
    }
    /* 账目安稳分消费方：备份演练拖着、隐患没修、离职账号没关，
     * 财务与信息技术的内控分跟着低；安稳分高也只小涨，不灌水 */
    if (security != null && (d.id === 'fin' || d.id === 'it')) {
      score -= Math.max(-3, Math.min(6, (80 - security) * 0.15));
    }
    if (d.id === 'fin' && cash != null && cash < 1500000 /* v4.17现金量级 */) score -= 5;
    scores[d.id] = Math.max(35, Math.min(97, Math.round(score)));
  });
  return scores;
}
/* 评价分活读：定格分 + 评价后销掉的问题回升 − 评价后新查出
 * 还没销的问题。没评过返回 null，开局不扰动任何人。 */
function _aoLiveScores(st) {
  if (!st || !st.eval.scores) return null;
  var out = {};
  var openAtEval = {};
  st.eval.openIds.forEach(function (id) { openAtEval[id] = 1; });
  Object.keys(st.eval.scores).forEach(function (k) { out[k] = st.eval.scores[k]; });
  st.findings.forEach(function (f) {
    if (!(f.deptId in out)) return;
    if (openAtEval[f.id] && f.status === 'closed') out[f.deptId] += 2;
    else if (!openAtEval[f.id] && f.status !== 'closed' && st.eval.lastDay != null && f.foundDay > st.eval.lastDay) {
      out[f.deptId] -= f.severity;
    }
  });
  Object.keys(out).forEach(function (k) { out[k] = Math.max(30, Math.min(98, out[k])); });
  return out;
}
/* 因果单一出口：内控低分与逾期未销问题压部门效率，只从这里
 * 读、封顶 5 分。没动过审计这摊事时恒为 0，开局零变化。 */
function auditOpsEffDrag(deptId) {
  var st = _aoPeek();
  if (!st || _aoBadId(deptId)) return 0;
  var today = _aoDay();
  var drag = 0;
  var live = _aoLiveScores(st);
  if (live && typeof live[deptId] === 'number') {
    var s = live[deptId];
    drag += s >= 80 ? 0 : s >= 70 ? 1 : s >= 60 ? 2 : 4;
  }
  var overdue = st.findings.filter(function (f) {
    return f.deptId === deptId && f.status === 'open' && today > f.dueDay;
  }).length;
  drag += Math.min(3, overdue);
  return drag ? -Math.min(AUDIT_OPS_PARAMS.effDragCap, drag) : 0;
}
function auditOpsEffect() {
  var st = _aoPeek();
  if (!st) {
    return { engaged: false, overallScore: null, scores: null, openFindings: 0, overdueFindings: 0, dragByDept: {} };
  }
  var today = _aoDay();
  var live = _aoLiveScores(st);
  var overall = null;
  if (live) {
    var vals = Object.keys(live).map(function (k) { return live[k]; });
    if (vals.length) overall = Math.round(vals.reduce(function (n, x) { return n + x; }, 0) / vals.length);
  }
  var dragByDept = {};
  _aoDepts().forEach(function (d) {
    var drag = auditOpsEffDrag(d.id);
    if (drag) dragByDept[d.id] = drag;
  });
  return {
    engaged: true,
    overallScore: overall,
    scores: live,
    openFindings: st.findings.filter(function (f) { return f.status !== 'closed'; }).length,
    overdueFindings: st.findings.filter(function (f) { return f.status === 'open' && today > f.dueDay; }).length,
    dragByDept: dragByDept,
  };
}
/* 一屏读数（只读）：专项、问题、举报、评价的当下样子。不落键。 */
function auditOpsView() {
  var today = _aoDay();
  var st = _aoPeek();
  var scopes = AUDIT_OPS_SCOPES.map(function (s) {
    var q = _aoScopeQuote(s.id);
    var running = st ? st.jobs.find(function (j) { return j.kind === 'audit' && j.scope === s.id; }) : null;
    return { id: s.id, name: s.name, deptId: s.deptId, desc: s.desc, fee: q.fee, days: q.days, running: running || null };
  });
  var findings = (st ? st.findings : []).map(function (f) {
    var dept = _aoDept(f.deptId);
    return {
      id: f.id, scope: f.scope, deptId: f.deptId, deptName: dept ? dept.name : '相关部门',
      title: f.title, desc: f.desc, severity: f.severity, amount: f.amount,
      foundDay: f.foundDay, foundTxt: _aoDate(f.foundDay),
      dueDay: f.dueDay, dueTxt: _aoDate(f.dueDay),
      status: f.status, escalated: f.escalated,
      overdue: f.status === 'open' && today > f.dueDay,
      fixCost: _aoFixCost(f), fixDays: AUDIT_OPS_PARAMS.fixDaysBySev[f.severity] || 3,
      closedDay: f.closedDay,
    };
  });
  var open = findings.filter(function (f) { return f.status !== 'closed'; });
  open.sort(function (a, b) {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    return b.severity - a.severity || a.foundDay - b.foundDay;
  });
  var reports = _aoReports(st, today);
  var eff = auditOpsEffect();
  var evalRunning = _aoJobOf(st, 'eval');
  var scoreRows = [];
  if (eff.scores) {
    scoreRows = _aoDepts().filter(function (d) { return typeof eff.scores[d.id] === 'number'; })
      .map(function (d) {
        return { deptId: d.id, deptName: d.name, score: eff.scores[d.id], drag: auditOpsEffDrag(d.id) };
      })
      .sort(function (a, b) { return a.score - b.score; });
  }
  return {
    today: today, dateTxt: _aoDate(today),
    engaged: !!st,
    scopes: scopes,
    auditing: _aoJobOf(st, 'audit'),
    findings: open,
    closedFindings: findings.filter(function (f) { return f.status === 'closed'; }).length,
    overdueFindings: open.filter(function (f) { return f.overdue; }).length,
    reports: reports,
    eval: {
      lastDay: st ? st.eval.lastDay : null,
      lastTxt: (st && st.eval.lastDay != null) ? _aoDate(st.eval.lastDay) : '',
      overallScore: eff.overallScore,
      scoreRows: scoreRows,
      running: evalRunning,
      cost: AUDIT_OPS_PARAMS.evalCost, days: AUDIT_OPS_PARAMS.evalDays,
      tooSoon: !!(st && st.eval.lastDay != null && today - st.eval.lastDay < AUDIT_OPS_PARAMS.evalMinGapDays),
    },
    stats: st ? st.stats : { auditsDone: 0, findingsClosed: 0, reportsDone: 0, recoveredTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function auditOpsKpis() {
  var v = auditOpsView();
  return [
    ['在审专项', v.auditing ? ((AUDIT_OPS_SCOPES.find(function (s) { return s.id === v.auditing.scope; }) || {}).name || '审计中') : '没在审'],
    ['待整改问题', v.findings.length + ' 项' + (v.overdueFindings ? ' · 逾期 ' + v.overdueFindings : '')],
    ['待核查举报', v.reports.filter(function (r) { return !r.running; }).length + ' 件'],
    ['内控评价', v.eval.overallScore == null ? '还没评过' : v.eval.overallScore + ' 分'],
  ];
}
/* 专项审完按当下真实样子出问题清单。同一问题没销项时复审不
 * 重复记、不刷新起算日，免得拖着拖着把逾期洗掉。 */
function _aoGenFindings(st, scopeId, today) {
  var out = [];
  var add = function (key, deptId, title, desc, severity, amount) {
    out.push({ key: key, scope: scopeId, deptId: deptId, title: title, desc: desc,
      severity: severity, amount: Math.round(amount || 0) });
  };
  var apprs = _aoApprs().filter(function (a) { return a && a.status === '待审批'; });
  if (scopeId === 'purchase') {
    var pend = apprs.filter(function (a) { return a.type === '采购申请' || a.type === '设备采购'; });
    if (pend.length >= 3) {
      var amt = pend.reduce(function (n, a) { return n + (+a.amount || 0); }, 0);
      add('purchase-pending', 'scm', pend.length + ' 张采购单压在审批里',
        '合计 ' + _aoMoney(amt) + ' 的采购单没批完，压得越久越容易有人绕开审批先下单，货到了价对不上。',
        pend.length >= 6 ? 3 : 2, amt);
    }
    var scm = _aoDept('scm');
    if (scm && scm.used >= 75) {
      add('purchase-budget', 'scm', '供应链中心预算已用掉 ' + scm.used + '%',
        '这个月采购的钱花得比别家快，郑丽娟翻了流水，有几笔没附比价单就付了。', 2,
        Math.round((scm.budget || 0) * 10000 * 0.05));
    }
    var bigBuy = apprs.filter(function (a) { return (+a.amount || 0) >= 100000 && a.dept === '供应链中心'; });
    if (bigBuy.length) {
      add('purchase-big', 'scm', bigBuy.length + ' 笔十万以上的采购等着批',
        bigBuy.slice(0, 2).map(function (a) { return (a.no || '大额单') + ' ' + _aoMoney(a.amount); }).join('、') +
        '，金额越大越要查清供应商底细再付。', 2,
        bigBuy.reduce(function (n, a) { return n + (+a.amount || 0); }, 0));
    }
  } else if (scopeId === 'store') {
    _aoStores().forEach(function (s) {
      var name = String(s.name || '未命名门店');
      if (typeof s.profit === 'number' && s.profit < 0) {
        add('store-loss-' + s.id, 'ops', name + '在亏钱',
          '账面利润 ' + _aoMoney(s.profit) + '，店里的现金日结与损耗得有人去对一对，漏在哪一处要查清。',
          3, Math.abs(s.profit));
      } else if (typeof s.health === 'number' && s.health < 80) {
        add('store-health-' + s.id, 'ops', name + '店况只有 ' + s.health + ' 分',
          '店况差的店现金与库存最容易对不上，日结单据要逐天翻一遍。', s.health < 70 ? 3 : 2, 0);
      } else if (typeof s.rating === 'number' && s.rating < 4.0) {
        add('store-rating-' + s.id, 'ops', name + '口碑掉到 ' + s.rating + ' 分',
          '顾客评分往下掉，退款与赔偿的单子要查有没有人借机多报。', 1, 0);
      }
    });
  } else if (scopeId === 'stock') {
    var low = _aoInvItems().filter(function (it) { return Array.isArray(it) && (it[3] == null ? 99 : +it[3]) < 2; });
    if (low.length) {
      add('stock-low', 'scm', low.length + ' 样原料只够用不到两天',
        low.slice(0, 3).map(function (it) { return it[0]; }).join('、') +
        ' 快见底，账面数和仓里实数对不对得上，盘点时差了多少要说清。',
        low.length >= 4 ? 3 : 2, low.length * 9000);
    }
    var pendOrders = _aoInvOrders().filter(function (o) { return Array.isArray(o) && o[4] === '待审批'; });
    if (pendOrders.length >= 2) {
      add('stock-orders', 'scm', pendOrders.length + ' 张进货单还没批完',
        '货和单对不上就说不清是少送了还是多报了，验收单据要补齐。', 2, pendOrders.length * 6000);
    }
    var scm2 = _aoDept('scm');
    if (scm2 && scm2.used >= 85) {
      add('stock-budget', 'scm', '供应链中心预算已用掉 ' + scm2.used + '%',
        '仓里压的货和花出去的钱对不对得上，这次盘点要逐项对。', 2,
        Math.round((scm2.budget || 0) * 10000 * 0.04));
    }
  } else if (scopeId === 'project') {
    var expApprs = apprs.filter(function (a) {
      return a.dept === '拓展建设中心' && (+a.amount || 0) >= 50000;
    });
    if (expApprs.length) {
      var eamt = expApprs.reduce(function (n, a) { return n + (+a.amount || 0); }, 0);
      add('project-big', 'exp', expApprs.length + ' 笔工程大额单等着批',
        '合计 ' + _aoMoney(eamt) + '，装修结算最容易在增项上多报，工程量要逐项核。',
        eamt >= 300000 ? 3 : 2, eamt);
    }
    var exp = _aoDept('exp');
    if (exp && exp.used >= 75) {
      add('project-budget', 'exp', '拓展建设中心预算已用掉 ' + exp.used + '%',
        '新店工程的钱花到哪了，结算单与现场进度要对得上。', 2,
        Math.round((exp.budget || 0) * 10000 * 0.05));
    }
    try {
      var plans = (typeof GAME !== 'undefined' && GAME.state && Array.isArray(GAME.state.plans))
        ? GAME.state.plans.filter(function (p) { return p && p.status === 'active'; }) : [];
      if (plans.length >= 2) {
        add('project-plans', 'exp', plans.length + ' 批新店同时在筹建',
          '几批工程一起跑，结算与验收的人手跟不上，最容易有人蒙混过关。', 1, 0);
      }
    } catch (e) {}
  }
  var added = 0;
  out.filter(function (g) {
    return !st.findings.some(function (f) { return f.key === g.key && f.status !== 'closed'; });
  }).slice(0, 8).forEach(function (g) {
    st.findings.unshift({
      id: 'aof-' + (++st.seq), key: g.key, scope: g.scope, deptId: g.deptId,
      title: g.title, desc: g.desc, severity: g.severity, amount: g.amount,
      foundDay: today, dueDay: today + AUDIT_OPS_PARAMS.findingGraceDays,
      status: 'open', escalated: false, closedDay: null,
    });
    added++;
  });
  if (st.findings.length > AUDIT_OPS_PARAMS.findingCap) st.findings.length = AUDIT_OPS_PARAMS.findingCap;
  return added;
}
/* 日界/懒结算：到期的专项、整改、核查、评价逐项办结；
 * 逾期未销问题升级督办一次。重复调用不重复入账。 */
function auditOpsTick(day) {
  var out = { done: [], findingsFound: 0, recovered: 0, escalated: 0 };
  if (!_aoHasState()) return out;
  var today = (day == null) ? _aoDay() : Math.round(_aoNum(day, 0, 100000, _aoDay()));
  var st = _aoEnsure();
  if (!st) return out;
  var remain = [];
  st.jobs.forEach(function (j) {
    if (j.dueDay > today) { remain.push(j); return; }
    var doneDay = Math.min(j.dueDay, today);
    if (j.kind === 'audit') {
      var scope = AUDIT_OPS_SCOPES.find(function (s) { return s.id === j.scope; });
      var found = _aoGenFindings(st, j.scope, doneDay);
      out.findingsFound += found;
      st.stats.auditsDone++;
      _aoLog(st, doneDay, (scope ? scope.name : '专项审计') + '审完了，' +
        (found ? '查出 ' + found + ' 项问题摆在清单上，两周内整改销项不升级，拖久了责任部门办事先慢一截。'
               : '这摊账翻了一遍，没查出要整改的问题，郑丽娟说先盯着。'));
    } else if (j.kind === 'fix') {
      var f = st.findings.find(function (x) { return x.id === j.findingId; });
      if (f && f.status !== 'closed') {
        f.status = 'closed';
        f.closedDay = doneDay;
        st.stats.findingsClosed++;
        _aoLog(st, doneDay, '「' + f.title + '」整改验收过了，郑丽娟把这一项销了。');
      }
    } else if (j.kind === 'report') {
      var recovered = 0, outcome = '';
      var isSplit = String(j.reportId || '').indexOf('split-') === 0;
      if (j.evidence >= 68) { recovered = Math.min(AUDIT_OPS_PARAMS.recoverCap, Math.round(j.atRisk * 0.6)); outcome = '查实'; }
      else if (j.evidence >= 52) { recovered = Math.min(AUDIT_OPS_PARAMS.recoverCap, Math.round(j.atRisk * 0.3)); outcome = '查实一部分'; }
      else outcome = '查无实据';
      /* 拆单的单子还没付出去，没有钱可追回，不能凭空进账 */
      if (isSplit) recovered = 0;
      if (recovered > 0 && !_aoEarn(recovered, '举报核查追回：' + j.title)) {
        remain.push(j); /* 追回的钱没进账就留单下次再办，不假装了结 */
        return;
      }
      st.stats.reportsDone++;
      st.handled[j.reportId] = doneDay;
      if (recovered > 0) {
        out.recovered += recovered;
        st.stats.recoveredTotal += recovered;
        _aoLog(st, doneDay, '举报核查出结果了：「' + j.title + '」' + outcome + '，追回 ' + _aoMoney(recovered) + ' 已进公司现金，经手人那边该退的退了。');
      } else if (isSplit && outcome !== '查无实据') {
        _aoLog(st, doneDay, '举报核查出结果了：「' + j.title + '」' + outcome
          + '是把一笔大钱拆开绕审批。这几笔还没付出去、没有钱可追回，单子得退回去合并重报，核查花的 '
          + _aoMoney(j.cost) + ' 就当买个安心。');
      } else {
        _aoLog(st, doneDay, '举报核查出结果了：「' + j.title + '」' + outcome + '，单据流水都对得上，没追回钱，核查花的 ' + _aoMoney(j.cost) + ' 就当买个安心。');
      }
    } else if (j.kind === 'eval') {
      st.eval.scores = _aoComputeScores(st);
      st.eval.lastDay = doneDay;
      st.eval.openIds = st.findings.filter(function (x) { return x.status !== 'closed'; }).map(function (x) { return x.id; });
      var vals = Object.keys(st.eval.scores).map(function (k) { return st.eval.scores[k]; });
      var overall = vals.length ? Math.round(vals.reduce(function (n, x) { return n + x; }, 0) / vals.length) : 0;
      _aoLog(st, doneDay, '内控评价评完了：全公司 ' + overall + ' 分。分低的中心办事先慢一截，问题整改销项后分数能挣回来。');
    }
    out.done.push(j.id);
  });
  st.jobs = remain;
  st.findings.forEach(function (f) {
    if (f.status === 'open' && !f.escalated && today > f.dueDay) {
      f.escalated = true;
      out.escalated++;
      var dept = _aoDept(f.deptId);
      _aoLog(st, today, '「' + f.title + '」拖过两周还没整改，郑丽娟升级督办' +
        (dept ? '，' + dept.name : '') + '办事先慢一截，整改也要多花两成，赶紧销项。');
    }
  });
  return out;
}
/* 通用开工：先校验、看现金、过大额门，全过了才落键真扣钱。
 * 拒绝时不落键、一分不动。 */
function _aoStart(kind, fee, days, extra, opts, what, startMsg) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: fee, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _aoCash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash', cost: fee, cash: cash, msg: '账上现金只有 ' + _aoMoney(cash) + '，' + what + '要 ' + _aoMoney(fee) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _aoGate(fee, opts, what);
  if (blocked) return blocked;
  if (!_aoSpend(fee, what)) {
    _aoGateRollback(opts);
    return { ok: false, reason: 'cash', cost: fee, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  var st = _aoEnsure();
  var today = _aoDay();
  var job = {
    id: 'ao-' + (++st.seq), kind: kind,
    scope: extra.scope || '', findingId: extra.findingId || '', reportId: extra.reportId || '',
    title: extra.title || '', deptId: extra.deptId || '',
    atRisk: extra.atRisk || 0, evidence: extra.evidence || 0,
    startDay: today, dueDay: today + days, cost: fee,
  };
  st.jobs.push(job);
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  _aoLog(st, today, startMsg);
  return { ok: true, id: job.id, cost: fee, days: days, dueDay: job.dueDay, dueTxt: _aoDate(job.dueDay), msg: '✔ ' + startMsg };
}
function auditOpsStartAudit(scopeId, opts) {
  opts = _aoOpts(opts);
  var q = _aoScopeQuote(scopeId);
  if (!q) return { ok: false, reason: 'none', msg: '没找着这一摊账，先选采购、门店经营、库存盘点或工程结算。' };
  auditOpsTick();
  var v = auditOpsView();
  if (v.auditing) {
    var cur = AUDIT_OPS_SCOPES.find(function (s) { return s.id === v.auditing.scope; });
    return { ok: false, reason: 'active', msg: '审计组正在审「' + (cur ? cur.name : '专项') + '」，' + _aoDate(v.auditing.dueDay) + ' 审完，人手就这么多，先等这一摊。' };
  }
  if (scopeId === 'store' && !q.storeCount) {
    return { ok: false, reason: 'none', msg: '眼下还没有详细门店，门店经营审计无从查起。' };
  }
  return _aoStart('audit', q.fee, q.days, { scope: scopeId, deptId: q.scope.deptId }, opts,
    '立项' + q.scope.name,
    q.scope.name + '立项了：郑丽娟带队翻账，花了 ' + _aoMoney(q.fee) + '，' + _aoDate(v.today + q.days) + ' 审完出问题清单。');
}
function auditOpsFixFinding(findingId, opts) {
  opts = _aoOpts(opts);
  if (_aoBadId(findingId)) return { ok: false, reason: 'none', msg: '没找着这一项问题，先看审计清单再办。' };
  auditOpsTick();
  var v = auditOpsView();
  var row = null;
  v.findings.forEach(function (f) { if (f.id === String(findingId)) row = f; });
  if (!row) return { ok: false, reason: 'none', msg: '这一项问题已经销了或不在清单上，不用花这笔钱。' };
  if (row.status === 'fixing') return { ok: false, reason: 'active', msg: '「' + row.title + '」正在整改，验收过了郑丽娟会销项。' };
  var r = _aoStart('fix', row.fixCost, row.fixDays, { findingId: row.id, deptId: row.deptId }, opts,
    '整改「' + row.title + '」',
    '「' + row.title + '」已派人整改（' + row.deptName + '牵头），花了 ' + _aoMoney(row.fixCost) + '，' + _aoDate(v.today + row.fixDays) + ' 前验收销项。');
  if (r.ok) {
    var st = _aoEnsure();
    var f = st.findings.find(function (x) { return x.id === row.id; });
    if (f) f.status = 'fixing';
  }
  return r;
}
function auditOpsVerifyReport(reportId, opts) {
  opts = _aoOpts(opts);
  if (_aoBadId(reportId)) return { ok: false, reason: 'none', msg: '没找着这一件举报，先看举报箱再办。' };
  auditOpsTick();
  var v = auditOpsView();
  var row = null;
  v.reports.forEach(function (r) { if (r.id === String(reportId)) row = r; });
  if (!row) return { ok: false, reason: 'none', msg: '这一件举报已经核查过了或不在举报箱里，不用再花钱。' };
  if (row.running) return { ok: false, reason: 'active', msg: '「' + row.title + '」正在核查，' + _aoDate(row.running.dueDay) + ' 出结果，先等这一轮。' };
  return _aoStart('report', row.verifyCost, row.verifyDays,
    { reportId: row.id, title: row.title, deptId: row.deptId, atRisk: row.atRisk, evidence: row.evidence }, opts,
    '核查举报「' + row.title + '」',
    '举报核查开工了：「' + row.title + '」，郑丽娟翻单据对流水，花了 ' + _aoMoney(row.verifyCost) + '，' + _aoDate(v.today + row.verifyDays) + ' 出结果，查实了钱追回公司现金。');
}
function auditOpsEvaluate(opts) {
  opts = _aoOpts(opts);
  auditOpsTick();
  var v = auditOpsView();
  if (v.eval.running) return { ok: false, reason: 'active', msg: '内控评价正在评，' + _aoDate(v.eval.running.dueDay) + ' 出分，先等这一轮。' };
  if (v.eval.tooSoon) {
    return { ok: false, reason: 'active', msg: '上次评价是 ' + v.eval.lastTxt + '，才评完没多久，分数靠整改销项挣回来，一个月后再评。' };
  }
  return _aoStart('eval', AUDIT_OPS_PARAMS.evalCost, AUDIT_OPS_PARAMS.evalDays, {}, opts,
    '做一次内控评价',
    '内控评价开工了：审计组逐个中心翻账打分，花了 ' + _aoMoney(AUDIT_OPS_PARAMS.evalCost) + '，' + _aoDate(v.today + AUDIT_OPS_PARAMS.evalDays) + ' 出分，分低的中心办事先慢一截。');
}
/* 审计卡：专项立项、问题清单、举报箱、内控评价摆在眼前。
 * 打开时先懒结算，与日界同一套账；没动过这摊事时只看不落键。 */
function auditOpsHTML() {
  auditOpsTick();
  var v = auditOpsView();
  var msg = aoMsg;
  aoMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var sevTxt = function (s) { return s >= 3 ? '要紧' : s === 2 ? '不轻' : '一般'; };
  var scopeRows = v.scopes.map(function (s) {
    var btn = s.running
      ? '<span style="color:#F5C86B;font-size:11.5px;font-weight:800">正在审，' + _aoDate(s.running.dueDay) + ' 出清单</span>'
      : (v.auditing
        ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等审计组腾出手</span>'
        : '<button class="actBtn" data-ao-audit="' + s.id + '">立项审计 · ' + _aoMoney(s.fee) + ' / ' + s.days + ' 天</button>');
    return '<div class="kvR"><span><b>' + _aoEsc(s.name) + '</b><br><small style="color:var(--mut)">' + _aoEsc(s.desc) + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  var findingRows = v.findings.map(function (f) {
    var state = f.status === 'fixing' ? '正在整改，等验收销项'
      : (f.overdue ? '<b style="color:#FF9D9D">' + f.foundTxt + ' 查出，已拖过两周升级督办，' + _aoEsc(f.deptName) + '办事先慢一截</b>'
                   : f.foundTxt + ' 查出，' + f.dueTxt + ' 前整改销项不升级');
    var btn = f.status === 'fixing'
      ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等销项</span>'
      : '<button class="actBtn" data-ao-fix="' + _aoEsc(f.id) + '">整改销项 · ' + _aoMoney(f.fixCost) + ' / ' + f.fixDays + ' 天</button>';
    return '<div class="kvR"><span><b>' + _aoEsc(f.title) + '</b> <span class="pill ' + (f.severity >= 3 ? 'warn' : f.severity === 2 ? 'mid' : '') + '">' + sevTxt(f.severity) + '</span><br>' +
      '<small style="color:var(--mut)">' + _aoEsc(f.desc) + '<br>' + state + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  var reportRows = v.reports.map(function (r) {
    var btn = r.running
      ? '<span style="color:#F5C86B;font-size:11.5px;font-weight:800">正在核查，' + _aoDate(r.running.dueDay) + ' 出结果</span>'
      : '<button class="actBtn red" data-ao-report="' + _aoEsc(r.id) + '">核查 · ' + _aoMoney(r.verifyCost) + ' / ' + r.verifyDays + ' 天</button>';
    return '<div class="kvR"><span><b>' + _aoEsc(r.kind) + ' · ' + _aoEsc(r.title) + '</b><br>' +
      '<small style="color:var(--mut)">' + _aoEsc(r.desc) + '牵涉约 ' + _aoMoney(r.atRisk) + '，查实了追回公司现金。</small></span><span>' + btn + '</span></div>';
  }).join('');
  var scoreRows = v.eval.scoreRows.slice(0, 6).map(function (r) {
    return '<div class="kvR"><span>' + _aoEsc(r.deptName) + '</span><span><b>' + r.score + ' 分</b>' +
      (r.drag ? ' <small style="color:#FF9D9D;font-weight:800">办事慢 ' + Math.abs(r.drag) + ' 分</small>' : '') + '</span></div>';
  }).join('');
  var evalState = v.eval.running ? '正在评，' + _aoDate(v.eval.running.dueDay) + ' 出分'
    : (v.eval.overallScore == null ? '还没评过，各中心账目管得怎么样没人打过分'
      : '上次评价 ' + v.eval.lastTxt + '，全公司 ' + v.eval.overallScore + ' 分' +
        (v.eval.tooSoon ? '，一个月内不重评，分数靠整改销项挣回来' : ''));
  return '<div class="miniCard glass" id="aoCard" style="margin-bottom:12px"><h4>专项审计 · 郑丽娟带队翻账</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('待整改问题', v.findings.length + ' 项', v.overdueFindings ? v.overdueFindings + ' 项已拖过两周升级督办' : '查出来两周内销项不升级') +
    kpi('已销项', v.stats.findingsClosed + ' 项', '审完 ' + v.stats.auditsDone + ' 摊专项') +
    kpi('待核查举报', v.reports.filter(function (r) { return !r.running; }).length + ' 件',
      v.stats.recoveredTotal ? '累计追回 ' + _aoMoney(v.stats.recoveredTotal) : '查实了钱追回公司现金') +
    kpi('内控评价', v.eval.overallScore == null ? '还没评过' : v.eval.overallScore + ' 分',
      v.eval.lastTxt ? '上次评价 ' + v.eval.lastTxt : '逐个中心翻账打分') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">审计组人手就这么多，一次只能审一摊。审完出问题清单，问题逐项整改销项，拖过两周升级督办、责任部门办事先慢一截。举报箱里只摆真冒出来的异常，核查查实了钱追回公司现金，查无实据就明说查无。</div>' +
    '<div class="toolRow"><span class="cnt aoMsg">' + _aoEsc(msg) + '</span></div>' +
    scopeRows +
    '<h4 style="margin-top:14px">审计问题清单</h4>' +
    (findingRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">' +
      (v.engaged ? '清单上眼下没有待整改的问题，审过的账都销干净了。' : '还没立项审过，采购、门店、库存、工程哪摊账不放心，先审哪摊。') + '</div>') +
    '<h4 style="margin-top:14px">举报箱</h4>' +
    (reportRows || '<div style="font-size:12px;color:var(--mut);font-weight:700">举报箱眼下是空的：半夜没出去过大额钱，关联往来没有挂着的，也没人拆单压审批。</div>') +
    '<h4 style="margin-top:14px">内控评价</h4>' +
    '<div class="kvR"><span>' + evalState + '<br><small style="color:var(--mut)">按预算花得快不快、压着多少单、问题销没销、钱路风险高不高打分；账目安稳分低了，财务与信息技术的分也跟着低。分低的中心办事先慢一截，封顶慢 5 分。</small></span><span>' +
    (v.eval.running ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等出分</span>'
      : (v.eval.tooSoon ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">下月再评</span>'
        : '<button class="actBtn" data-ao-eval="1">做评价 · ' + _aoMoney(v.eval.cost) + ' / ' + v.eval.days + ' 天</button>')) + '</span></div>' +
    (scoreRows ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">分最低的几个中心</div>' + scoreRows : '') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">' +
      v.log.slice(0, 3).map(function (x) { return _aoEsc(_aoDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _aoConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function auditOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    aoMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var run = function (fn, confirmText) {
    var r = fn({});
    if (r && r.needFounderConfirm && _aoConfirm(r.msg + '\n' + confirmText)) r = fn({ founderConfirmed: true });
    done(r && r.msg);
  };
  root.querySelectorAll('[data-ao-audit]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.aoAudit;
      run(function (opts) { return auditOpsStartAudit(id, opts); }, '确认要立项审计吗？');
    });
  });
  root.querySelectorAll('[data-ao-fix]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.aoFix;
      run(function (opts) { return auditOpsFixFinding(id, opts); }, '确认要整改销项吗？');
    });
  });
  root.querySelectorAll('[data-ao-report]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.aoReport;
      run(function (opts) { return auditOpsVerifyReport(id, opts); }, '确认要核查这件举报吗？');
    });
  });
  root.querySelectorAll('[data-ao-eval]').forEach(function (b) {
    b.addEventListener('click', function () { run(function (opts) { return auditOpsEvaluate(opts); }, '确认要做内控评价吗？'); });
  });
}
/* 审计页挂载：把审计卡摆到审计风控中心眼前，按钮点完重画。 */
function auditOpsMount(el, d) {
  if (!el || !d || d.id !== 'aud' || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="aoBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#aoBox');
  var draw = function () {
    box.innerHTML = auditOpsHTML();
    auditOpsBind(box, draw);
  };
  draw();
}
