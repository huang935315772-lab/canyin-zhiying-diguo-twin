function leadRole(d) { if (!d || !d.lead) return d ? d.name + '总监' : ''; const parts = d.lead.split('·').map(s => s.trim()); if (parts.length < 2) return d.name + '总监'; return /总监|总裁|秘书|总$/.test(parts[0]) ? parts[0] : parts[1]; }
function leadName(d) { if (!d || !d.lead) return ''; const parts = d.lead.split('·').map(s => s.trim()); if (parts.length < 2) return parts[0]; return /总监|总裁|秘书|总$/.test(parts[0]) ? parts[1] : parts[0]; }
/* ================= 部门工作台 · 内部组织管理（16 项导航） ================= */
const WBNAV = ['部门工作台', '组织架构', '招聘配置', '部门预算', '项目管理', '审批管理', '培训管理', '部门档案', '人员编制', '岗位管理', '工资预算', '绩效考核', '任务管理', '会议管理', '工作报告', '部门设置'];
let wbNav = 0, wbMod = 0;
const DEPT_VP_TITLE = { ceo: '办公室副主任' }; /* 副职头衔例外：CEO 办公室二把手不称副总监 */
function vpTitle(d) { return (d && DEPT_VP_TITLE[d.id]) || '副总监'; }
const DEPT_VP = { ceo: '陈晓', ops: '李秀英', scm: '王磊', mkt: '赵思远', fin: '刘芳', hr: '张慧', it: '吴磊', exp: '郑强', qa: '孙丽', law: '周文', aud: '何静', str: '高翔', cs: '马丽', dlv: '陈晓峰' };
const DEPT_POS = {
  ceo: [['董事会秘书', 1, 1, '¥18–24k'], ['战略分析师', 2, 2, '¥15–20k'], ['督办专员', 2, 1, '¥10–14k'], ['行政助理', 2, 2, '¥7–9k'], ['法务顾问', 1, 1, '¥16–22k']],
  ops: [['运营总监', 1, 1, '¥22–30k'], ['区域经理', 3, 3, '¥14–18k'], ['运营督导', 8, 7, '¥9–12k'], ['店长教练', 6, 6, '¥10–13k'], ['数据分析师', 4, 4, '¥11–15k'], ['培训讲师', 3, 2, '¥9–12k'], ['门店运营专员', 21, 20, '¥6–8k']],
  scm: [['供应链总监', 1, 1, '¥20–28k'], ['采购经理', 3, 3, '¥13–17k'], ['仓储经理', 2, 2, '¥12–15k'], ['冷链主管', 3, 3, '¥10–13k'], ['品控专员', 4, 4, '¥8–11k'], ['采购专员', 10, 9, '¥7–9k'], ['物流调度', 5, 5, '¥7–9k']],
  mkt: [['品牌总监', 1, 1, '¥20–28k'], ['品牌经理', 2, 2, '¥13–17k'], ['投放经理', 3, 3, '¥12–16k'], ['内容运营', 5, 4, '¥8–11k'], ['会员运营', 4, 4, '¥8–11k'], ['设计师', 3, 3, '¥10–14k'], ['媒介专员', 4, 3, '¥7–10k']],
  fin: [['财务总监', 1, 1, '¥20–28k'], ['会计经理', 2, 2, '¥13–17k'], ['出纳', 2, 2, '¥7–9k'], ['成本会计', 3, 3, '¥9–12k'], ['税务专员', 2, 2, '¥10–13k'], ['资金专员', 2, 1, '¥9–12k'], ['风控分析师', 2, 2, '¥11–14k']],
  hr: [['HR 总监', 1, 1, '¥18–25k'], ['招聘经理', 2, 2, '¥11–14k'], ['培训经理', 2, 2, '¥11–14k'], ['薪酬专员', 2, 1, '¥9–12k'], ['员工关系', 2, 2, '¥8–11k'], ['HRBP', 2, 2, '¥10–13k']],
  it: [['技术总监', 1, 1, '¥22–30k'], ['系统架构师', 2, 1, '¥18–25k'], ['运维工程师', 3, 3, '¥12–16k'], ['开发工程师', 2, 2, '¥13–18k'], ['数据工程师', 1, 1, '¥13–18k']],
  exp: [['拓展总监', 1, 1, '¥20–28k'], ['选址经理', 3, 3, '¥13–17k'], ['工程经理', 2, 2, '¥12–16k'], ['设计师', 2, 2, '¥10–14k'], ['商务谈判', 2, 1, '¥12–16k'], ['报建专员', 2, 2, '¥9–12k']],
  qa: [['品控总监', 1, 1, '¥18–25k'], ['食安经理', 2, 2, '¥12–15k'], ['巡检员', 4, 3, '¥8–11k'], ['实验室检验员', 2, 2, '¥9–12k'], ['质量专员', 1, 1, '¥8–11k']],
  law: [['法务总监', 1, 1, '¥20–28k'], ['合同律师', 2, 2, '¥14–19k'], ['合规专员', 2, 1, '¥10–13k'], ['知识产权专员', 1, 1, '¥11–15k']],
  aud: [['审计总监', 1, 1, '¥20–28k'], ['审计经理', 2, 2, '¥13–17k'], ['审计专员', 3, 3, '¥9–12k'], ['风控分析师', 1, 1, '¥11–14k']],
  str: [['数据总监', 1, 1, '¥22–30k'], ['战略分析师', 3, 3, '¥14–19k'], ['数据分析师', 4, 4, '¥12–16k'], ['商业分析师', 2, 1, '¥13–17k'], ['行业研究员', 2, 2, '¥11–15k']],
  cs: [['客服总监', 1, 1, '¥16–22k'], ['客服主管', 3, 3, '¥9–12k'], ['客服专员', 10, 9, '¥6–8k'], ['客诉处理专员', 3, 3, '¥7–9k'], ['质检专员', 1, 1, '¥8–10k']],
  dlv: [['配送总监', 1, 1, '¥20–28k'], ['调度主管', 2, 2, '¥12–16k'], ['调度员', 4, 4, '¥8–11k'], ['骑手队长', 3, 3, '¥9–12k'], ['服务商经理', 2, 1, '¥12–16k'], ['配送数据分析师', 2, 2, '¥11–15k'], ['客服协调专员', 2, 2, '¥7–10k']],
};
const DEPT_AVG_SAL = { ceo: 15000, ops: 8500, scm: 8200, mkt: 9000, fin: 9500, hr: 8000, it: 12000, exp: 10000, qa: 8500, law: 11000, aud: 10000, str: 11000, cs: 6500, dlv: 8800 };
const DEPT_ASSETS = {
  ceo: [['董事会会议室', '1 间 · 视频会议系统', '良好'], ['战略分析终端', '4 台', '良好']],
  ops: [['督导巡店终端', '8 台', '良好'], ['门店运营手册 V3', '68 册', '在用'], ['巡店车辆', '3 辆', '良好']],
  scm: [['中央仓库', '2,400㎡', '良好'], ['冷链车', '7 辆', '良好'], ['仓储管理系统', 'WMS v2', '运行中']],
  mkt: [['品牌素材库', '12,400 项', '在用'], ['投放监测终端', '6 台', '良好']],
  fin: [['财务系统', '金蝶云 · 已上线', '运行中'], ['保险柜/票据柜', '2 台', '良好']],
  hr: [['培训教室', '2 间', '良好'], ['招聘测评系统', '1 套', '在用']],
  it: [['服务器', '23 台', '运行中'], ['网络设备', '41 台', '良好'], ['开发终端', '9 台', '良好']],
  exp: [['选址测评终端', '4 台', '良好'], ['工程监理设备', '6 套', '良好']],
  qa: [['食品检测实验室', '1 间', '良好'], ['冷链温度监控', '68 店在线', '运行中']],
  law: [['合同管理系统', '1 套', '在用'], ['证照档案柜', '3 组', '良好']],
  aud: [['审计工作底稿系统', '1 套', '在用'], ['风险监控看板', '1 套', '运行中']],
  str: [['数据仓库', '14 域', '运行中'], ['BI 分析终端', '6 台', '良好']],
  cs: [['客服坐席', '18 席', '良好'], ['智能客服系统', '1 套', '建设中']],
  dlv: [['调度终端', '6 台', '良好'], ['骑手保温箱', '42 个', '在用'], ['配送范围图', '68 店', '在用']],
};
const DEPT_MISSION = { ceo: '统筹集团战略、董事会事务与跨部门督办。', ops: '让每一家直营门店都稳定盈利、高效运转。', scm: '把总成本压下来，保障门店供应不断档、质量不打折。', mkt: '让品牌被记住，让会员愿意回来。', fin: '守住现金流底线，让每一分钱都有账可查。', hr: '把对的人放在对的岗位上，并让他们成长。', it: '系统不宕机、数据不丢失、权限不越界。', exp: '用数据选址、用标准建设，让新店开一家成一家。', qa: '食品安全不出事故是底线，不是目标。', law: '让公司在规则内跑得更快。', aud: '独立、客观、不留情面地发现问题。', str: '用数据替老板看清未来三年。', cs: '让每一次投诉都变成一次挽回。', dlv: '让每一单都准时、完好地送到顾客手里。' };
function deptX(d) {
  if (d._x) return d._x;
  const pos = DEPT_POS[d.id] || [];
  const staffed = (typeof EMP !== 'undefined' && EMP) ? EMP.filter(e => e.dept === d.id).length : pos.reduce((n, p) => n + p[2], 0);
  const avg = DEPT_AVG_SAL[d.id] || 8500;
  d._x = {
    pos, staffed, vp: DEPT_VP[d.id] || '', avg,
    monthlySal: (typeof EMP !== 'undefined' && EMP) ? +(EMP.filter(e => e.dept === d.id).reduce((n, e) => n + e.salary, 0) / 10000).toFixed(1) : +(d.hc * avg / 10000).toFixed(1),
    annualBud: d.budget * 12,
    founded: 2021 + (d.id.charCodeAt(0) % 3),
    assets: DEPT_ASSETS[d.id] || [],
    mission: DEPT_MISSION[d.id] || '',
    openRoles: pos.filter(p => (typeof posStaffed === 'function' ? posStaffed(d.id, p[0]) : p[2]) < p[1]).map(p => [p[0], p[1] - (typeof posStaffed === 'function' ? posStaffed(d.id, p[0]) : p[2]), '猎头 + 内推', '招聘中']),
  };
  return d._x;
}
function kvCard(title, rows) {
  return '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + title + '</h4>' + rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] === 'warn' ? ' style="color:#FF9D9D"' : r[2] === 'mid' ? ' style="color:#F5C86B"' : '') + '>' + dispVal(r[1]) + '</b></div>').join('') + '</div>';
}
function plCard(title, head, rows) {
  return '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + title + '</h4><table class="pl"><tr>' + head.map(h => '<th' + (h.r ? ' class="r"' : '') + '>' + h.t + '</th>').join('') + '</tr>' + rows.map(r => '<tr>' + r.map((c, i) => '<td' + (head[i] && head[i].r ? ' class="r"' : '') + '>' + c + '</td>').join('') + '</tr>').join('') + '</table></div>';
}
function deptWorkbench(B, d, navIx, targetSp) {
  if (typeof navIx === 'number') wbNav = navIx; else wbNav = 0;
  wbMod = 0;
  /* v2.13 深链：targetSp 是 d.mods 里某项的 sp（如 'dishes'），只在本次调用里
   * 把 wbMod 指过去；不是导航序号，不走 WBNAV。非法/缺失时保持 0（首模块），不抛错。 */
  if (typeof targetSp === 'string' && targetSp && Array.isArray(d.mods)) {
    for (var _ti = 0; _ti < d.mods.length; _ti++) {
      if (d.mods[_ti].sp === targetSp) { wbMod = _ti; break; }
    }
  }
  const x = deptX(d);
  const kpisShow = (d.id === 'fin' && typeof finKpiOverrides === 'function') ? finKpiOverrides(d) : d.kpis;
  if (d.id === 'dlv' && typeof dlvKpis === 'function') { try { d.kpis = dlvKpis(); } catch (e) {} } // 配送中心页眉指标读真实配送数据
  if (d.id === 'mkt') { try { // 会员总数与储值余额读 member 台账现算（MEMBER-SPLICE 第 6 条）
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.memberTotal === 'function') d.kpis.forEach(function (k) { if (k[0] === '会员总数') k[1] = GAME.sel.memberTotal().toLocaleString('zh-CN'); });
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storedLiability === 'function') (d.mods || []).forEach(function (m) { (m.rows || []).forEach(function (r) { if (r[0] === '储值余额') r[1] = '¥' + Math.round(GAME.sel.storedLiability()).toLocaleString('zh-CN'); }); });
  } catch (e) {} }
  /* RUN-6（v1.8）：工作台页眉显示本部门名，不再沿用总部总览标题；
   * 面包屑同步为「行无疆总部 › 部门名」；副标题用部门使命（一句游戏世界里的话）。 */
  $('#sheetTitle').textContent = d.name;
  $('#sheetCrumb').textContent = '行无疆总部 › ' + d.name;
  $('#sheetSub').textContent = (DEPT_MISSION[d.id] || (d.lead + ' · 编制 ' + d.hc + ' 人'));
  B.innerHTML = '<button class="actBtn blue" id="bkHub" style="margin-bottom:10px">← 返回总部总览</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="font-size:16.5px;font-weight:900;color:#FFF3D6;display:flex;align-items:center;gap:8px"><span style="color:var(--gold2);display:grid;place-items:center">' + ic(DICON[d.id] || 'building', 20) + '</span>' + d.name + '</div><div style="font-size:12px;color:var(--mut);font-weight:700">' + portraitImg(leadName(d), 44) + ' ' + leadRole(d) + ' ' + leadName(d) + ' · ' + portraitImg(x.vp, 32) + ' ' + vpTitle(d) + ' ' + x.vp + ' · 编制 ' + d.hc + ' 人（在岗 ' + x.staffed + '）· 效率 ' + ((typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff) + '</div><div style="margin-left:auto;font-size:12px;color:var(--mut);font-weight:700">月预算 ¥' + d.budget + ' 万 · 已消耗 ' + d.used + '% · 月薪资总额 ¥' + x.monthlySal + ' 万</div></div><div class="bar2" style="margin-top:8px"><i style="width:' + d.used + '%"></i></div></div>' +
    '<div class="kpiRow">' + kpisShow.map(k => '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:19px">' + k[1] + '</div></div>').join('') + '</div>' +
    '<div class="wbWrap"><div class="wbNav">' + WBNAV.map((n, i) => '<button data-wb="' + i + '"' + (i === wbNav ? ' class="on"' : '') + '>' + n + '</button>').join('') + '</div><div class="wbBody" id="wbBody"></div></div>';
  $('#bkHub').addEventListener('click', () => { curDept = null; renderSection('hq', '总部总览'); });
  B.querySelectorAll('[data-wb]').forEach(b => b.addEventListener('click', () => { wbNav = +b.dataset.wb; deptWorkbench(B, d, wbNav); }));
  renderWb($('#wbBody'), B, d, x);
}
function renderWb(el, B, d, x) {
  const nav = WBNAV[wbNav];
  if (nav === '部门工作台') return wbHome(el, B, d);
  if (nav === '组织架构') return wbOrg(el, d, x);
  if (nav === '招聘配置') return wbHire(el, d, x);
  if (nav === '部门预算') return wbBudget(el, d, x);
  if (nav === '项目管理') return wbProjects(el, B, d);
  if (nav === '审批管理') return wbApprovals(el, B, d);
  if (nav === '培训管理') return wbTrain(el, d);
  if (nav === '部门档案') return wbProfile(el, d, x);
  if (nav === '人员编制') return wbHeadcount(el, B, d, x);
  if (nav === '岗位管理') return wbPositions(el, d, x);
  if (nav === '工资预算') return wbSalary(el, d, x);
  if (nav === '绩效考核') return wbPerf(el, d, x);
  if (nav === '任务管理') return wbTasks(el, d);
  if (nav === '会议管理') return wbMeetings(el, d);
  if (nav === '工作报告') return wbReports(el, d);
  if (nav === '部门设置') return wbSettings(el, B, d, x);
}
/* 法务工作台待审卡（v2.28）：完整版尽调下单审批/报告复核在这里
 * 批/驳（acquire 提供的清单与按钮，同加盟细查口径）；通用待审批
 * 列表不再重复列尽调单，免得绕开法务核材料的日子闸门。 */
function wbLawLegalCard(el, B, d) {
  if (d.id !== 'law' || typeof acqLegalPendingHTML !== 'function') return;
  var card = document.createElement('div');
  card.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px" id="acqLegalCard"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#acqLegalCard');
  var draw = function () {
    box.innerHTML = acqLegalPendingHTML();
    if (typeof acqBindLegalPending === 'function') acqBindLegalPending(box, draw);
  };
  draw();
}
function wbHome(el, B, d) {
  if (d.id === 'dlv' && typeof dlvCenterHome === 'function') return dlvCenterHome(el, B, d);
  const mod = d.mods[wbMod] || d.mods[0];
  seedAppr(); const myAppr = APPR.filter(a => a.dept === d.name && a.status === '待审批' && !a.acqDealId);
  el.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + d.mods.map((m, i) => '<button class="actBtn' + (i === wbMod ? '' : ' blue') + '" data-mod="' + i + '">' + m.t + '</button>').join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.9fr 1fr;align-items:start"><div class="miniCard glass" id="modBody"></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>本部门待审批（' + myAppr.length + '）</h4><div id="dAppr">' + (myAppr.length ? myAppr.map(a => '<div class="kvR"><span>' + a.no + ' · ' + a.type + ' · ' + a.title + '<br><small style="color:var(--mut)">申请人 ' + a.applicant + (a.amount ? ' · ' + fmt(a.amount) : '') + ' · 当前：' + (curLevel(a) ? curLevel(a).role + ' ' + curLevel(a).name : '') + '</small></span><button class="actBtn" data-dap="' + a.id + '">批准</button></div>').join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">暂无待审批 · 可到审批中心发起</div>') + '</div></div>' +
    '<div class="miniCard glass"><h4>本部门项目</h4>' + d.proj.map(p => '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:8px">' + p[0] + ' · ' + p[1] + '%</div><div class="bar2 blue"><i style="width:' + p[1] + '%"></i></div>').join('') + '</div></div></div>';
  el.querySelectorAll('[data-mod]').forEach(b => b.addEventListener('click', () => { wbMod = +b.dataset.mod; renderWb(el, B, d, deptX(d)); }));
  el.querySelectorAll('[data-dap]').forEach(b => b.addEventListener('click', () => { apprAct(+b.dataset.dap, 'approve', '同意'); deptWorkbench(B, d, 0); }));
  /* v2.2 P11 平时入口：审计风控中心常驻「最近的风险与处置记录」总览
   * （进行中 / 苗头 / 最近结案；无事时给最近大事记与风险店提示，不留白） */
  if (d.id === 'aud' && typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    var _co = document.createElement('div');
    _co.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>最近的风险与处置记录</h4><div id="crisisOverview"></div></div>';
    el.insertBefore(_co, el.firstChild);
    var _ov = _co.querySelector('#crisisOverview');
    var _drawOv = function () { _ov.innerHTML = CRISIS.overviewHTML(); CRISIS.bindDetail(_ov, _drawOv); };
    _drawOv();
  }
  var _crisisCenterByDept = { mkt: 'brand', law: 'legal', cs: 'service', aud: 'audit', qa: 'qa', ops: 'ops', hr: 'hr' };
  if (_crisisCenterByDept[d.id] && typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    var _cc = document.createElement('div');
    _cc.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>待处置</h4><div id="crisisBench"></div></div>';
    el.insertBefore(_cc, el.firstChild);
    var _bench = _cc.querySelector('#crisisBench');
    var _drawBench = function () { _bench.innerHTML = CRISIS.workbenchHTML(_crisisCenterByDept[d.id]); CRISIS.bindWorkbench(_bench, _drawBench); };
    _drawBench();
  }
  wbLawLegalCard(el, B, d);
  wb280MemberCard(el, d);
  wb280RiskCard(el, d);
  renderMod($('#modBody'), d, mod);
}
/* v2.80 入口盘点补挂：此前有数没处看的几处，摆回对应部门眼前。
 * 只读现成的数，不新算口径；读不到就不摆卡，不拿空数糊弄。 */
function wb280Pct(v) {
  if (typeof v !== 'number' || !isFinite(v)) return '还没数';
  return Math.round((v <= 1 ? v * 100 : v)) + '%';
}
function wb280Card(el, title, rowsHtml) {
  var card = document.createElement('div');
  card.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + title + '</h4>' + rowsHtml + '</div>';
  el.insertBefore(card, el.firstChild);
}
function wb280MemberCard(el, d) {
  if (!d || d.id !== 'mkt') return;
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel) return;
    if (typeof GAME.sel.memberBySeg !== 'function') return;
    var seg = GAME.sel.memberBySeg() || {};
    var sleep = (typeof GAME.sel.sleepCount === 'function') ? GAME.sel.sleepCount() : null;
    var churn = (typeof GAME.sel.churnCount === 'function') ? GAME.sel.churnCount() : null;
    var row = function (label, val) { return '<div class="kvR"><span>' + label + '</span><b>' + val + '</b></div>'; };
    wb280Card(el, '会员都是谁',
      row('上班族', wb280Pct(seg.office)) + row('学生', wb280Pct(seg.student)) +
      row('家庭客', wb280Pct(seg.family)) + row('游客', wb280Pct(seg.tourist)) +
      row('久没来的会员', sleep == null ? '还没数' : Number(sleep).toLocaleString('zh-CN') + ' 人') +
      row('有流失苗头、正在跟进的人', churn == null ? '还没数' : Number(churn).toLocaleString('zh-CN') + ' 人'));
  } catch (e) {}
}
function wb280RiskCard(el, d) {
  if (!d || d.id !== 'aud') return;
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel || typeof GAME.sel.dbRiskReadings !== 'function') return;
    var r = GAME.sel.dbRiskReadings() || {};
    var row = function (label, val) { return '<div class="kvR"><span>' + label + '</span><b>' + val + '</b></div>'; };
    var fs = r.foodSafety, rep = r.reputation, sup = r.suppliers, riv = r.rivals;
    var fsLabel = fs && fs.source === 'health' ? '门店健康' : (fs && fs.source === 'rating' ? '门店评分' : '食安星级');
    wb280Card(el, '店里最近的风险',
      row(fsLabel, fs ? ('平均 ' + fs.avg + ' / ' + fs.scale + '，最低 ' + fs.min + '（' + fs.count + ' 家店）') : '还没数') +
      row('顾客口碑', rep ? ('平均 ' + rep.avg + ' / ' + rep.scale + '，最低 ' + rep.min + '（' + rep.storeCount + ' 家店）') : '还没数') +
      row('供应商关系', sup ? ('共 ' + sup.count + ' 家' + (sup.avgRel == null ? '' : '，平均 ' + Math.round(sup.avgRel) + ' 分，最低 ' + Math.round(sup.minRel) + ' 分')) : '还没数') +
      row('对手', riv ? ((riv.brands == null ? '品牌数还没数' : riv.brands + ' 个品牌') + '，' + (riv.stores == null ? '门店数还没数' : riv.stores + ' 家店')) : '还没数'));
  } catch (e) {}
}
function wb280GoalCard(el, d) {
  if (!d || d.id !== 'ceo') return;
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel || typeof GAME.sel.annualGoals !== 'function') return;
    var goals = GAME.sel.annualGoals() || [];
    var money = function (v) { return '¥' + Number(v).toLocaleString('zh-CN'); };
    var body = goals.length ? goals.map(function (g) {
      var parts = [];
      if (g.revenueTarget != null) parts.push('营收 ' + money(g.revenueTarget));
      if (g.storeTarget != null) parts.push('门店达到 ' + g.storeTarget + ' 家');
      var tail = g.reviewedDay ? ('已复盘：' + (g.verdict || '结论待补')) : '还没到复盘的时候';
      return '<div class="kvR"><span>' + g.forYear + ' 年：' + (parts.join('，') || '没定下具体数') + '</span><b>' + tail + '</b></div>';
    }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没当众定过明年的目标。下一场年度大会开完，趁大家都在，把营收和门店数当众说定。</div>';
    var card = document.createElement('div');
    card.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>当众定下的目标</h4>' + body + '</div>';
    el.insertBefore(card, el.firstChild);
  } catch (e) {}
}
function wbOrg(el, d, x) {
  const groups = {};
  x.pos.forEach(p => { const g = p[0].replace(/总监|经理|主管|专员|工程师|师|员|顾问|助理|教练|分析师|研究员|律师/g, ''); groups[g] = groups[g] || []; groups[g].push(p); });
  el.innerHTML = '<div class="miniCard glass"><h4>组织架构 · ' + d.name + '</h4><div class="orgTree">' +
    '<div class="orgNode gold">' + portraitImg(leadName(d), 40) + ' ' + leadRole(d) + ' · ' + leadName(d) + '<small>' + d.name + '负责人</small></div><div class="orgLink"></div>' +
    '<div class="orgNode">' + portraitImg(x.vp, 40) + ' ' + vpTitle(d) + ' · ' + x.vp + '<small>分管业务与日常管理</small></div><div class="orgLink"></div>' +
    '<div class="orgRow">' + x.pos.slice(1).map(p => '<div class="orgNode" style="font-size:11.6px;padding:6px 9px">' + p[0] + '<small>编制 ' + p[1] + ' · 在岗 ' + p[2] + '</small></div>').join('') + '</div></div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">编制 ' + d.hc + ' 人 · 实际在岗 ' + x.staffed + ' 人 · 缺编 ' + (d.hc - x.staffed) + ' 人</div></div>' +
    plCard('岗位清单', [{ t: '岗位' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '缺口', r: 1 }, { t: '薪资带宽', r: 1 }], x.pos.map(p => [p[0], p[1] + ' 人', p[2] + ' 人', p[1] - p[2] ? '<b style="color:#F5C86B">' + (p[1] - p[2]) + ' 人</b>' : '—', p[3]]));
}
function wbHire(el, d, x) {
  el.innerHTML = plCard('招聘配置 · 在招岗位', [{ t: '岗位' }, { t: '缺口', r: 1 }, { t: '渠道' }, { t: '状态' }, { t: '' }], x.openRoles.map((r, i) => [r[0], r[1] + ' 人', r[2], '<span class="pill mid">招聘中</span>', '<button class="actBtn" data-hire="' + i + '">推进面试</button>'])) +
    kvCard('招聘计划', [['本月招聘目标', x.openRoles.reduce((n, r) => n + r[1], 0) + ' 人'], ['已到岗（本月）', '2 人'], ['面试通过率', '38%'], ['平均到岗周期', '21 天']]) +
    '<div id="hireMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800"></div>';
  el.querySelectorAll('[data-hire]').forEach(b => b.addEventListener('click', () => { $('#hireMsg').textContent = '✔ 已安排 ' + x.openRoles[+b.dataset.hire][0] + ' 候选人面试，本周三 14:00。'; }));
}
function wbBudget(el, d, x) {
  const lines = [['人力成本', .55], ['项目费用', .20], ['办公行政', .12], ['差旅交通', .08], ['其他', .05]];
  el.innerHTML = kvCard('部门预算 · 年度', [['年度预算', '¥' + x.annualBud + ' 万'], ['本月预算', '¥' + d.budget + ' 万'], ['本月已消耗', d.used + '%'], ['年度执行进度', Math.round(d.used * .9) + '%']]) +
    plCard('预算科目（本月）', [{ t: '科目' }, { t: '预算', r: 1 }, { t: '已用', r: 1 }, { t: '执行率', r: 1 }], lines.map(l => { const bud = (d.budget * l[1]).toFixed(1); const used = (bud * d.used / 100).toFixed(1); return [l[0], '¥' + bud + ' 万', '¥' + used + ' 万', d.used + '%']; }));
}
function wbProjects(el, B, d) {
  const activePlan = PLANS.find(pp => pp.status === 'active');
  const planCard = activePlan ? '<div class="miniCard glass" style="margin-bottom:12px"><h4>扩张计划 · 跨部门协作（进行中）</h4><div class="kvR"><span>' + activePlan.city + ' ' + activePlan.count + ' 家直营店</span><b>当前：' + (activePlan.stages[activePlan.cur] ? activePlan.stages[activePlan.cur].name : '') + '</b></div><button class="actBtn" id="goPlan">查看协作流程 →</button></div>' : '';
  el.innerHTML = planCard + plCard('项目管理', [{ t: '项目' }, { t: '进度', r: 1 }, { t: '状态' }, { t: '' }], d.proj.map((p, i) => [p[0], p[1] + '%', '<span class="pill' + (p[1] < 50 ? ' mid' : '') + '">' + (p[1] < 50 ? '推进中' : '进行中') + '</span>', '<button class="actBtn" data-pj="' + i + '">更新进度</button>'])) + '<div id="pjMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800"></div>';
  el.querySelectorAll('[data-pj]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.pj; d.proj[i][1] = Math.min(100, d.proj[i][1] + 5); toastMsg('✔ 「' + d.proj[i][0] + '」进度已更新至 ' + d.proj[i][1] + '%'); deptWorkbench(B, d, 4); }));
  const gp = $('#goPlan'); if (gp) gp.addEventListener('click', () => { closeSheet(); openSheet('develop', '城市发展'); renderSection('develop', '开店管线'); });
}
function wbApprovals(el, B, d) {
  seedAppr(); const myA = APPR.filter(a => a.dept === d.name && !a.acqDealId);
  el.innerHTML = kvCard('审批管理', [['待审批', myA.filter(a => a.status === '待审批').length + ' 件'], ['已批准', myA.filter(a => ['已批准', '已执行', '已付款'].includes(a.status)).length + ' 件'], ['已驳回', myA.filter(a => a.status === '已驳回').length + ' 件'], ['预算占用', fmt(BUDGET_HELD[d.id] || 0)]]) +
    '<div class="miniCard glass"><h4>待审批事项</h4>' + (myA.filter(a => a.status === '待审批').length ? myA.filter(a => a.status === '待审批').map(a => '<div class="kvR"><span>' + a.no + ' · ' + a.type + ' · ' + a.title + '<br><small style="color:var(--mut)">申请人 ' + a.applicant + (a.amount ? ' · ' + fmt(a.amount) : '') + '</small></span><button class="actBtn" data-ap2="' + a.id + '">批准</button></div>').join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">暂无待审批</div>') + '</div>';
  el.querySelectorAll('[data-ap2]').forEach(b => b.addEventListener('click', () => { apprAct(+b.dataset.ap2, 'approve', '同意'); deptWorkbench(B, d, 5); }));
  wbLawLegalCard(el, B, d);
}

function wbTrain(el, d) {
  el.innerHTML = plCard('培训管理', [{ t: '课程' }, { t: '对象' }, { t: '完成率', r: 1 }, { t: '下期', r: 1 }], [['新员工入职培训', '全体新员工', '96%', '每月 1 日'], ['岗位技能认证', '一线岗位', '88%', '本月 20 日'], ['管理能力提升', '主管及以上', '72%', '下月 8 日'], [d.name + '专业技能课', '部门全员', '81%', '本周五']]) +
    kvCard('培训概况', [['年度培训预算', '¥' + (d.budget * .12).toFixed(1) + ' 万'], ['人均培训时长', '18 小时/年'], ['认证通过率', '91%']]);
}
function wbProfile(el, d, x) {
  el.innerHTML = kvCard('部门档案', [['成立时间', x.founded + ' 年'], ['部门使命', x.mission], ['现任负责人', d.lead], [vpTitle(d), x.vp], ['编制 / 在岗', d.hc + ' 人 / ' + x.staffed + ' 人']]) +
    plCard('办公设备与资产', [{ t: '资产' }, { t: '数量 / 规格' }, { t: '状态' }], x.assets.map(a => [a[0], a[1], '<span style="color:#7BC98F">' + a[2] + '</span>'])) +
    plCard('制度文件', [{ t: '文件' }, { t: '版本' }, { t: '更新' }], [[d.name + '工作手册', 'V3.2', '2026-10'], [d.name + '审批权限表', 'V2.0', '2026-09'], [d.name + '绩效考核办法', 'V1.8', '2026-08']]);
}
function wbHeadcount(el, B, d, x) {
  el.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>人员编制 · 编制 ' + d.hc + ' 人 / 在岗 ' + x.staffed + ' 人 / 缺编 ' + (d.hc - x.staffed) + ' 人</h4><div class="bar2"><i style="width:' + Math.round(x.staffed / d.hc * 100) + '%"></i></div><div style="display:flex;gap:8px;margin-top:10px"><button class="actBtn" id="expBtn">提交扩编申请</button><button class="actBtn red" id="cutBtn">制定缩编计划</button></div><div id="hcMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div>' +
    plCard('编制明细', [{ t: '岗位' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '缺口', r: 1 }, { t: '到岗率', r: 1 }], x.pos.map(p => { const st = (typeof posStaffed === 'function') ? posStaffed(d.id, p[0]) : p[2]; return [p[0], p[1] + ' 人', st + ' 人', p[1] - st ? '<b style="color:#F5C86B">' + (p[1] - st) + ' 人</b>' : '—', Math.round(st / p[1] * 100) + '%']; }));
  $('#expBtn').addEventListener('click', () => { if (d.hc + 2 > (d.cap || d.hc)) { $('#hcMsg').textContent = '已达编制上限 ' + (d.cap || d.hc) + ' 人，请先申请提高上限。'; return; } const amt = Math.round((DEPT_AVG_SAL[d.id] || 8500) * 2 * 12); const ap = newAppr('招聘申请', d.name, leadName(d), amt, d.name + '扩编 2 人', '新增2个编制，年度人力成本约 ' + fmt(amt) + '，需招聘2人'); ap.expand = { deptId: d.id, n: 2 }; $('#hcMsg').textContent = '✔ 扩编审批 ' + ap.no + ' 已提交，批准执行后编制 +2 并自动发布招聘。'; });
  $('#cutBtn').addEventListener('click', () => { const st = (typeof deptStaffed === 'function') ? deptStaffed(d.id) : x.staffed; if (st >= d.hc) { $('#hcMsg').textContent = '在岗人数已满编，缩编前需先调岗或办理离职。'; return; } const ap = newAppr('组织调整', '人力资源中心', leadName(deptByName('人力资源中心')), 0, d.name + '缩编 1 人', '编制 ' + d.hc + ' → ' + (d.hc - 1) + '，上限同步下调'); ap.orgChange = { deptId: d.id, kind: 'shrink', n: 1 }; $('#hcMsg').textContent = '✔ 组织调整审批 ' + ap.no + ' 已提交，批准执行后编制 −1。'; });
}
function wbPositions(el, d, x) {
  el.innerHTML = plCard('岗位管理', [{ t: '岗位' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '职级' }, { t: '薪资带宽', r: 1 }], x.pos.map((p, i) => [p[0], p[1] + ' 人', ((typeof posStaffed === 'function') ? posStaffed(d.id, p[0]) : p[2]) + ' 人', 'P' + (6 - Math.min(5, i)) + ' · ' + (i === 0 ? '管理层' : '执行层'), p[3]]));
}
function wbSalary(el, d, x) {
  const m = x.monthlySal;
  el.innerHTML = kvCard('工资预算', [['月度薪资总额', '¥' + m + ' 万'], ['人均月薪', '¥' + x.avg.toLocaleString()], ['年度薪资预算', '¥' + (m * 12).toFixed(1) + ' 万'], ['社保公积金（月）', '¥' + (m * .32).toFixed(1) + ' 万'], ['薪资占部门预算', Math.round(m / d.budget * 100) + '%']]) +
    plCard('薪资构成（月）', [{ t: '构成' }, { t: '金额', r: 1 }, { t: '占比', r: 1 }], [['基本工资', '¥' + (m * .62).toFixed(1) + ' 万', '62%'], ['绩效奖金', '¥' + (m * .22).toFixed(1) + ' 万', '22%'], ['补贴及其他', '¥' + (m * .16).toFixed(1) + ' 万', '16%']]) +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700">社保公积金（公司缴纳）另计，约为薪资总额的 32%。</div>';
}
/* 涨薪规矩（v2.81）：涨过的人身上留办理日（跟着员工档案走，
 * 切页重渲染也认），90 天内不再涨；月薪不超所在岗位薪资带
 * 上限，临顶只涨到顶；金额不是正数整笔拒绝，工资与离职
 * 风险都不动。界面按钮与校验走同一口径。 */
var WB_RAISE_AMOUNT = 500;
var WB_RAISE_COOLDOWN_DAYS = 90;
function wbRaiseDay() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time
        && typeof GAME.state.time.day === 'number' && isFinite(GAME.state.time.day)) {
      return Math.floor(GAME.state.time.day);
    }
  } catch (e) {}
  return (typeof gDay === 'number' && isFinite(gDay)) ? Math.floor(gDay) : 0;
}
function wbSalaryCap(emp) {
  if (!emp) return null;
  const rows = (typeof DEPT_POS !== 'undefined' && DEPT_POS[emp.dept]) || [];
  const capOf = row => {
    const m = /–\s*(\d+(?:\.\d+)?)\s*k/i.exec(String((row && row[3]) || ''));
    return m ? Math.round(parseFloat(m[1]) * 1000) : null;
  };
  const mine = rows.find(r => r[0] === emp.pos);
  if (mine && capOf(mine)) return capOf(mine);
  const caps = rows.map(capOf).filter(v => v != null);
  return caps.length ? Math.max(...caps) : null;
}
function wbRaiseState(emp) {
  const day = wbRaiseDay();
  const last = (emp && typeof emp.lastRaiseDay === 'number' && isFinite(emp.lastRaiseDay))
    ? Math.floor(emp.lastRaiseDay) : null;
  const cap = wbSalaryCap(emp);
  const salary = (emp && typeof emp.salary === 'number' && isFinite(emp.salary)) ? emp.salary : 0;
  return {
    day, lastRaiseDay: last,
    cooldownLeft: last == null ? 0 : Math.max(0, last + WB_RAISE_COOLDOWN_DAYS - day),
    cap, salary, atCap: cap != null && salary >= cap,
  };
}
function wbRaiseTry(emp, amount) {
  if (!emp) return { ok: false, reason: '没找到这个人，这次先不涨。' };
  if (typeof amount !== 'number' || !isFinite(amount) || amount <= 0) {
    return { ok: false, reason: emp.name + '这次涨薪的金额不对，工资没动。' };
  }
  if (!(emp.perf >= 88)) {
    return { ok: false, reason: emp.name + '绩效 ' + emp.perf + ' 分，还没到 A（88 分），这次先不涨。' };
  }
  const st = wbRaiseState(emp);
  if (st.cooldownLeft > 0) {
    return { ok: false, cooldownLeft: st.cooldownLeft,
      reason: emp.name + '这阵子已经涨过薪了，再等 ' + st.cooldownLeft + ' 天再说，工资没动。' };
  }
  if (st.atCap) {
    return { ok: false, cap: st.cap,
      reason: emp.name + '月薪已经到这个岗位薪资带的上限 ¥' + st.cap.toLocaleString('zh-CN') + '，这次先不涨。' };
  }
  let amt = Math.round(amount);
  if (st.cap != null) amt = Math.min(amt, st.cap - st.salary);
  if (!(amt > 0)) return { ok: false, reason: emp.name + '这次没涨成，工资没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.mut || !GAME.mut.employees
      || typeof GAME.mut.employees.raise !== 'function') {
    return { ok: false, reason: '涨薪这事现在办不了，稍后再试。' };
  }
  const before = st.salary;
  if (GAME.mut.employees.raise(emp, amt) !== true) {
    return { ok: false, reason: emp.name + '这次没涨成，工资没动。' };
  }
  emp.lastRaiseDay = st.day;
  emp.raiseCount = (typeof emp.raiseCount === 'number' && isFinite(emp.raiseCount) ? emp.raiseCount : 0) + 1;
  return { ok: true, amount: amt, before, after: emp.salary, cap: st.cap };
}
function wbRaiseBtn(e) {
  const st = wbRaiseState(e);
  if (st.cooldownLeft > 0) {
    return '<button class="actBtn" data-wb280-raise="' + e.id + '" disabled>已涨薪</button>';
  }
  if (st.atCap) {
    return '<button class="actBtn" data-wb280-raise="' + e.id + '" disabled>已到上限</button>';
  }
  return '<button class="actBtn" data-wb280-raise="' + e.id + '">涨薪 ¥500</button>';
}
function wbPerf(el, d, x) {
  let rows;
  if (typeof EMP !== 'undefined' && EMP) {
    rows = EMP.filter(e => e.dept === d.id).sort((a, b) => b.perf - a.perf).slice(0, 5).map(e => ['<span data-prof="' + e.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + e.name + '</span>', e.pos, e.perf, e.perf >= 92 ? '<span class="pill">S · 优秀</span>' : e.perf >= 88 ? '<span class="pill">A · 良好</span>' : '<span class="pill mid">B · 合格</span>', '×' + (e.perf >= 92 ? '1.5' : e.perf >= 88 ? '1.2' : '1.0'), '<span data-wb280-sal="' + e.id + '">¥' + Number(e.salary || 0).toLocaleString('zh-CN') + '</span>', wbRaiseBtn(e)]);
  } else {
    const names = ['陈晓', '李明', '王芳', '张伟', '刘洋', '赵静', '孙强', '周洁'];
    rows = x.pos.slice(0, 5).map((p, i) => { const sc = 96 - i * 3 - (d.id.charCodeAt(1) % 3); const who = i === 0 ? leadName(d) : i === 1 ? x.vp : names[(d.id.charCodeAt(0) + i) % names.length]; return [who, p[0], sc, sc >= 92 ? '<span class="pill">S · 优秀</span>' : sc >= 88 ? '<span class="pill">A · 良好</span>' : '<span class="pill mid">B · 合格</span>', '×' + (sc >= 92 ? '1.5' : sc >= 88 ? '1.2' : '1.0'), '—', '']; });
  }
  const rank = DEPTS.map(dd => [dd.name, (typeof deptEffLive === 'function') ? deptEffLive(dd) : dd.eff]).sort((a, b) => b[1] - a[1]);
  const myRank = rank.findIndex(r => r[0] === d.name) + 1;
  const myEff = (typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff;
  el.innerHTML = kvCard('部门绩效', [['本部门绩效评分', myEff + ' 分'], ['部门绩效排名', '第 ' + myRank + ' / 14 名'], ['优秀员工占比', '31%'], ['绩效奖金系数', '1.15×']]) +
    plCard('员工绩效（节选）', [{ t: '员工' }, { t: '岗位' }, { t: '绩效分', r: 1 }, { t: '等级' }, { t: '奖金系数', r: 1 }, { t: '月薪', r: 1 }, { t: '' }], rows) +
    '<div id="wb280RaiseMsg" style="font-size:12.5px;font-weight:800;margin-bottom:12px"></div>' +
    '<div class="miniCard glass"><h4>14 部门绩效排名</h4>' + rank.slice(0, 6).map((r, i) => '<div class="staffBar"><span class="sn" style="width:130px">' + (i + 1) + '. ' + r[0] + '</span><span class="bar2"><i style="width:' + r[1] + '%"></i></span><b style="width:34px;text-align:right">' + r[1] + '</b></div>').join('') + '</div>';
  el.querySelectorAll('[data-prof]').forEach(sp => sp.addEventListener('click', () => { if (typeof openProfile === 'function') openProfile(+sp.dataset.prof); }));
  /* v2.80：绩效够格的人当场涨薪，钱从工资里真出；不够格明说，不假装办了。 */
  el.querySelectorAll('[data-wb280-raise]').forEach(b => b.addEventListener('click', () => {
    const msg = el.querySelector('#wb280RaiseMsg');
    const emp = (typeof EMP !== 'undefined' && EMP) ? EMP.find(e => String(e.id) === String(b.dataset.wb280Raise)) : null;
    if (!emp) { if (msg) msg.textContent = '没找到这个人，这次先不涨。'; return; }
    /* 冷却/薪资带/金额校验都在 wbRaiseTry，按钮禁用只是样子 */
    const r = wbRaiseTry(emp, WB_RAISE_AMOUNT);
    if (!r.ok) { if (msg) msg.textContent = r.reason; return; }
    b.disabled = true; b.textContent = '已涨薪';
    const sal = el.querySelector('[data-wb280-sal="' + emp.id + '"]');
    if (sal) sal.textContent = '¥' + Number(emp.salary || 0).toLocaleString('zh-CN');
    if (msg) msg.textContent = '✔ ' + emp.name + '月薪 ¥' + Number(r.before).toLocaleString('zh-CN') + ' → ¥' + Number(r.after).toLocaleString('zh-CN') + '，从下个月工资起算。';
  }));
}
function wbTasks(el, d) {
  const tasks = [['完成 Q3 预算执行复盘', '本周五', leadName(d), false], ['组织部门周例会', '周一 10:00', deptX(d).vp, false], ['推进「' + d.proj[0][0] + '」', '本月', leadName(d), true], ['更新部门制度文件', '本月底', deptX(d).vp, false]];
  el.innerHTML = '<div class="miniCard glass"><h4>任务管理</h4>' + tasks.map((t, i) => '<div class="kvR" id="tkRow' + i + '"><span><input type="checkbox" data-task="' + i + '"' + (t[3] ? ' checked' : '') + ' style="accent-color:#E8890C;margin-right:7px">' + t[0] + '</span><span style="color:var(--mut);font-size:12px">' + t[2] + '</span><b>' + t[1] + '</b></div>').join('') + '</div>';
  el.querySelectorAll('[data-task]').forEach(c => c.addEventListener('change', () => { const row = $('#tkRow' + c.dataset.task); if (row) row.style.opacity = c.checked ? .45 : 1; }));
}
function wbMeetings(el, d) {
  el.innerHTML = plCard('会议管理', [{ t: '会议' }, { t: '时间' }, { t: '参与' }, { t: '纪要' }, { t: '' }], [['部门周例会', '每周一 10:00', '全体 ' + d.hc + ' 人', '<span style="color:#7BC98F">已归档</span>', ''], ['月度经营复盘', '每月 5 日', '管理层', '<span style="color:#F5C86B">待召开</span>', ''], ['跨部门协调会', '本周三 14:00', '相关部门', '<span style="color:#F5C86B">待召开</span>', '']]) +
    '<button class="actBtn" id="mtBtn">发起新会议</button><div id="mtMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div>';
  $('#mtBtn').addEventListener('click', () => { $('#mtMsg').textContent = '✔ 会议已创建：部门专项讨论会 · 明天 15:00，邀请已发给全体成员。'; });
}
function wbReports(el, d) {
  const reps = [['部门周报 · 第 30 周', '已提交', '上周五'], ['月度经营报告 · 8 月', '已提交', '本月 5 日'], ['专项报告 · 预算执行分析', '草稿', '—']];
  el.innerHTML = plCard('工作报告', [{ t: '报告' }, { t: '状态' }, { t: '提交时间', r: 1 }], reps.map(r => [r[0], r[1] === '已提交' ? '<span style="color:#7BC98F">已提交</span>' : '<span class="pill mid">草稿</span>', r[2]])) +
    '<button class="actBtn" id="rpBtn">提交本周报告</button><div id="rpMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div>';
  $('#rpBtn').addEventListener('click', () => { $('#rpMsg').textContent = '✔ 本周报告已提交至 CEO 办公室，抄送人力资源中心。'; });
  wb280GoalCard(el, d);
}
function wbSettings(el, B, d, x) {
  const others = DEPTS.filter(dd => dd.id !== d.id);
  const collab = others.slice(0, 3).map((o, i) => [o.name, ['月度数据对接', '联合项目推进', '制度会签'][i], i === 0 ? '<span class="pill">进行中</span>' : '<span class="pill mid">待确认</span>']);
  const cands = [leadName(d), x.vp, '张伟（储备干部）'];
  el.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>部门负责人任免</h4><div style="display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:700;color:var(--mut)">现任总监 <b style="color:#fff">' + d.lead + '</b><select id="leadSel" style="background:rgba(18,40,68,.7);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;font-family:inherit;font-size:12.5px;font-weight:600;padding:7px 10px">' + cands.map(c => '<option>' + c + '</option>').join('') + '</select><button class="actBtn" id="leadBtn">任免生效</button></div><div id="leadMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">任免需经 CEO 办公室与人力资源中心联签，记录进入人事档案。</div></div>' +
    plCard('部门间协作与工作交接', [{ t: '协作部门' }, { t: '交接事项' }, { t: '状态' }], collab) +
    kvCard('部门设置', [['通知偏好', '审批 / 预警实时推送'], ['数据权限', '本部门全量 · 跨部门只读'], ['界面配色', '深色（默认）']]);
  $('#leadBtn').addEventListener('click', () => { const v = $('#leadSel').value; const role = leadRole(d); d.lead = v + ' · ' + role; $('#leadMsg').textContent = '✔ 负责人已变更为 ' + v + '，任免文件已归档。'; setTimeout(() => deptWorkbench(B, d, 15), 900); });
}
