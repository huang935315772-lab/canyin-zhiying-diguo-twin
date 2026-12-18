function leadRole(d) { if (!d || !d.lead) return d ? d.name + '总监' : ''; const parts = d.lead.split('·').map(s => s.trim()); if (parts.length < 2) return d.name + '总监'; return /总监|总裁|秘书|总$/.test(parts[0]) ? parts[0] : parts[1]; }
function leadName(d) { if (!d || !d.lead) return ''; const parts = d.lead.split('·').map(s => s.trim()); if (parts.length < 2) return parts[0]; return /总监|总裁|秘书|总$/.test(parts[0]) ? parts[1] : parts[0]; }
/* ================= 部门工作台 · 内部组织管理（16 项导航） ================= */
const WBNAV = ['部门总览', '组织架构', '招聘配置', '部门预算', '项目管理', '审批管理', '培训管理', '部门档案', '人员编制', '岗位管理', '工资预算', '绩效考核', '任务管理', '会议管理', '工作报告', '部门设置'];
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
/* 本部门平均月薪照 EMP 名册 salary 现算（v4.49，扩编金额
 * 此前照写死 DEPT_AVG_SAL，与名册对不上）；名册还没种子/
 * 本部门没人时才退回写死表估算。每次调用现算，不缓存。 */
function wbDeptAvgSal(d) {
  const emps = (typeof EMP !== 'undefined' && Array.isArray(EMP))
    ? EMP.filter(e => e && e.dept === d.id && typeof e.salary === 'number' && isFinite(e.salary) && e.salary > 0) : [];
  if (emps.length) return Math.round(emps.reduce((n, e) => n + e.salary, 0) / emps.length);
  return DEPT_AVG_SAL[d.id] || 8500;
}
function deptX(d) {
  if (d._x) return d._x;
  const pos = DEPT_POS[d.id] || [];
  const staffed = (typeof EMP !== 'undefined' && EMP) ? EMP.filter(e => e.dept === d.id).length : pos.reduce((n, p) => n + p[2], 0);
  const avg = wbDeptAvgSal(d);
  d._x = {
    pos, staffed, vp: (typeof fix450VpLive === 'function' ? fix450VpLive(d) : (DEPT_VP[d.id] || '')), avg,
    monthlySal: (typeof EMP !== 'undefined' && EMP) ? +(EMP.filter(e => e.dept === d.id).reduce((n, e) => n + e.salary, 0) / 10000).toFixed(1) : +(d.hc * avg / 10000).toFixed(1),
    annualBud: (typeof deptBudgetLiveWan === 'function' ? deptBudgetLiveWan(d) : d.budget) * 12,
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
  if (typeof deptCaliberLive === 'function') deptCaliberLive(d);
  if (typeof fix430DeptLive === 'function') fix430DeptLive(d);
  if (typeof fix431DeptLive === 'function') fix431DeptLive(d);
  if (typeof fix432DeptLive === 'function') fix432DeptLive(d);
  if (typeof fix434DeptLive === 'function') fix434DeptLive(d);
  const kpisShow = (d.id === 'fin' && typeof finKpiOverrides === 'function') ? finKpiOverrides(d)
    : (d.id === 'aud' && typeof auditOpsKpis === 'function') ? auditOpsKpis() : d.kpis;
  /* RUN-6（v1.8）：工作台页眉显示本部门名，不再沿用总部总览标题；
   * 面包屑同步为「行无疆总部 › 部门名」；副标题用部门使命（一句游戏世界里的话）。 */
  $('#sheetTitle').textContent = d.name;
  $('#sheetCrumb').textContent = '行无疆总部 › ' + d.name;
  $('#sheetSub').textContent = (DEPT_MISSION[d.id] || (d.lead + ' · 编制 ' + d.hc + ' 人'));
  B.innerHTML = '<button type="button" class="actBtn blue" id="bkHub" style="margin-bottom:10px">← 返回总部总览</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:20px;align-items:center;flex-wrap:wrap"><div style="font-size:16.5px;font-weight:900;color:#FFF3D6;display:flex;align-items:center;gap:8px"><span style="color:var(--gold2);display:grid;place-items:center">' + ic(DICON[d.id] || 'building', 20) + '</span>' + d.name + '</div><div style="font-size:12px;color:var(--mut);font-weight:700">' + portraitImg(leadName(d), 44) + ' ' + leadRole(d) + ' ' + leadName(d) + ' · ' + portraitImg(x.vp, 32) + ' ' + vpTitle(d) + ' ' + x.vp + ' · 编制 ' + d.hc + ' 人（在岗 ' + x.staffed + '）· 效率 ' + ((typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff) + '</div><div style="margin-left:auto;font-size:12px;color:var(--mut);font-weight:700">非人力月预算 ¥' + (typeof deptBudgetLiveWan === 'function' ? deptBudgetLiveWan(d) : d.budget) + ' 万 · ' + (typeof deptLaborTxt === 'function' ? deptLaborTxt(d) : '月薪资总额 ¥' + x.monthlySal + ' 万另计') + ' · 预算消耗暂缺 · 本月已过 ' + (typeof _hqMonthElapsedPct === 'function' ? _hqMonthElapsedPct() : 0) + '%</div></div><div class="bar2" style="margin-top:8px"><i style="width:' + (typeof _hqMonthElapsedPct === 'function' ? _hqMonthElapsedPct() : 0) + '%"></i></div></div>' +
    ((typeof apprDragView === 'function' && apprDragView(d).text) ? '<div class="alertStrip warn" role="status" style="margin-bottom:12px">' + apprDragView(d).text + '</div>' : '') +
    '<div class="kpiRow">' + kpisShow.map(k => '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:19px">' + k[1] + '</div></div>').join('') + '</div>' +
    '<div class="wbWrap"><div class="wbNav">' + WBNAV.map((n, i) => '<button type="button" data-wb="' + i + '"' + (i === wbNav ? ' class="on" aria-current="true"' : '') + '>' + n + '</button>').join('') + '</div><div class="wbBody" id="wbBody"></div></div>';
  $('#bkHub').addEventListener('click', () => { curDept = null; renderSection('hq', '总部总览'); });
  B.querySelectorAll('[data-wb]').forEach(b => b.addEventListener('click', () => { wbNav = +b.dataset.wb; deptWorkbench(B, d, wbNav); }));
  renderWb($('#wbBody'), B, d, x);
}
function renderWb(el, B, d, x) {
  const nav = WBNAV[wbNav];
  if (nav === '部门总览') return wbHome(el, B, d);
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
  el.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + d.mods.map((m, i) => '<button type="button" class="actBtn' + (i === wbMod ? '' : ' blue') + '" data-mod="' + i + '"' + (i === wbMod ? ' aria-current="true"' : '') + '>' + m.t + '</button>').join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.9fr 1fr;align-items:start"><div class="miniCard glass" id="modBody"></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>本部门待审批（' + myAppr.length + '）</h4><div id="dAppr">' + (myAppr.length ? myAppr.map(a => '<div class="kvR"><span>' + a.no + ' · ' + a.type + ' · ' + a.title + '<br><small style="color:var(--mut)">申请人 ' + a.applicant + (a.amount ? ' · ' + fmt(a.amount) : '') + ' · 当前：' + (curLevel(a) ? curLevel(a).role + ' ' + curLevel(a).name : '') + '</small></span><button class="actBtn" data-dap="' + a.id + '">批准</button></div>').join('') : '<div class="imm-empty">暂无待审批 · 可到审批中心发起</div>') + '</div></div>' +
    '<div class="miniCard glass"><h4>本部门项目</h4>' + '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:8px">项目进度暂缺 · 具体推进看本部门各页的真单子，不摆写死的百分比。</div>' + '</div></div></div>';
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
  if (typeof legalCenterMount === 'function') legalCenterMount(el, d);
  if (typeof itOpsMount === 'function') itOpsMount(el, d);
  if (typeof csOpsMount === 'function') csOpsMount(el, d);
  if (typeof auditOpsMount === 'function') auditOpsMount(el, d);
  if (typeof rentOpsMount === 'function') rentOpsMount(el, d);
  if (typeof insureOpsMount === 'function') insureOpsMount(el, d);
  if (typeof groupbuyOpsMount === 'function') groupbuyOpsMount(el, d);
  if (typeof expiryOpsMount === 'function') expiryOpsMount(el, d);
  if (typeof peakOpsMount === 'function') peakOpsMount(el, d);
  if (typeof equipOpsMount === 'function') equipOpsMount(el, d);
  if (typeof banquetOpsMount === 'function') banquetOpsMount(el, d);
  if (typeof popSocialMount === 'function') popSocialMount(el, d);
  if (typeof popFlowMount === 'function') popFlowMount(el, d);
  if (typeof popNearMount === 'function') popNearMount(el, d);
  if (typeof popRoute342Mount === 'function') popRoute342Mount(el, d);
  if (typeof popLife344Mount === 'function') popLife344Mount(el, d);
  wb280MemberCard(el, d);
  wb280RiskCard(el, d);
  wbQaInspCard(el, d);
  wbOpsPatrolCard(el, d);
  if (typeof wbExpPrepCard === 'function') wbExpPrepCard(el, d);
  if (typeof wbSatKitchenCard === 'function') wbSatKitchenCard(el, d);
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
  const posLive = (typeof fix438OrgPosLive === 'function' ? fix438OrgPosLive(d, x.pos) : x.pos);
  const groups = {};
  x.pos.forEach(p => { const g = p[0].replace(/总监|经理|主管|专员|工程师|师|员|顾问|助理|教练|分析师|研究员|律师/g, ''); groups[g] = groups[g] || []; groups[g].push(p); });
  el.innerHTML = '<div class="miniCard glass"><h4>组织架构 · ' + d.name + '</h4><div class="orgTree">' +
    '<div class="orgNode gold">' + portraitImg(leadName(d), 40) + ' ' + leadRole(d) + ' · ' + leadName(d) + '<small>' + d.name + '负责人</small></div><div class="orgLink"></div>' +
    '<div class="orgNode">' + portraitImg(x.vp, 40) + ' ' + vpTitle(d) + ' · ' + x.vp + '<small>分管业务与日常管理</small></div><div class="orgLink"></div>' +
    '<div class="orgRow">' + posLive.slice(1).map(p => '<div class="orgNode" style="font-size:11.6px;padding:6px 9px">' + p[0] + '<small>编制 ' + p[1] + ' · 在岗 ' + p[2] + '</small></div>').join('') + '</div></div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">编制 ' + d.hc + ' 人 · 实际在岗 ' + x.staffed + ' 人 · 缺编 ' + (d.hc - x.staffed) + ' 人</div></div>' +
    plCard('岗位清单', [{ t: '岗位' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '缺口', r: 1 }, { t: '薪资带宽', r: 1 }], posLive.map(p => [p[0], p[1] + ' 人', typeof p[2] === 'number' ? p[2] + ' 人' : '暂缺', typeof p[2] === 'number' ? (p[1] - p[2] ? '<b style="color:#F5C86B">' + (p[1] - p[2]) + ' 人</b>' : '—') : '暂缺', p[3]]));
}
function wbHire(el, d, x) {
  /* v4.24 合理性：已到岗/面试通过率/平均到岗周期原
   * 是写死的 2 人/38%/21 天，哪个部门看都一样。已
   * 到岗照本部门名册入职日现算（近 30 天入职的）；
   * 面试通过与到岗周期眼下没人记账，直说暂无记录、
   * 去候选人看板看人走到哪一步，不编百分比。 */
  const _hireToday = (typeof gDay === 'number' && isFinite(gDay)) ? gDay : null;
  const _arrived = (_hireToday != null && typeof EMP !== 'undefined' && EMP)
    ? EMP.filter(e => e.dept === d.id && typeof e.joinDay === 'number' &&
        e.joinDay > _hireToday - 30 && e.joinDay <= _hireToday).length : null;
  const hireRows = (typeof fix446HireLive === 'function' ? fix446HireLive(d, x.openRoles) : x.openRoles);
  el.innerHTML = plCard('招聘配置 · 在招岗位', [{ t: '岗位' }, { t: '缺口', r: 1 }, { t: '渠道' }, { t: '状态' }, { t: '' }], hireRows.map((r, i) => [r[0], typeof r[1] === 'number' ? r[1] + ' 人' : r[1], r[2], '<span class="pill' + ((r[3] === '还没候选人' || r[3] === '暂缺' || !r[3]) ? ' mid' : '') + '">' + (r[3] || '招聘中') + '</span>', '<button class="actBtn" data-hire="' + i + '">推进面试</button>'])) +
    kvCard('招聘计划', [['本月招聘目标', (() => { const _hs = hireRows.filter(r => typeof r[1] === 'number'); return _hs.length ? _hs.reduce((n, r) => n + r[1], 0) + ' 人' : '暂缺'; })()], ['已到岗（近30天）', _arrived == null ? '暂无记录' : _arrived + ' 人'], ['面试通过率', '暂无记录，去候选人看板看走到哪一步'], ['平均到岗周期', '暂无记录，去候选人看板看走到哪一步']]) +
    '<div id="hireMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800"></div>';
  el.querySelectorAll('[data-hire]').forEach(b => b.addEventListener('click', () => {
    $('#hireMsg').textContent = (typeof fix447HireMsgLive === 'function'
      ? fix447HireMsgLive(d, hireRows[+b.dataset.hire])
      : '面试安排暂缺，先到候选人看板核对。');
  }));
}
function wbBudget(el, d, x) {
  /* 这笔预算只是非人力额度；人力照本中心名册另计、同屏
   * 摆清。科目不再按固定比例切：人力读名册，非人力只摆
   * 总额，项目/办公/差旅/其他没分项账就明说暂缺。 */
  const nonHuman = (typeof deptBudgetLiveWan === 'function'
    ? deptBudgetLiveWan(d) : d.budget);
  const labor = (typeof deptLaborWan === 'function')
    ? deptLaborWan(d) : null;
  const laborTxt = labor
    ? '¥' + labor.laborWan + ' 万（月薪 ¥' + labor.salaryWan +
      ' 万 + 社保公积金 ¥' + labor.socialWan + ' 万 · ' +
      labor.people + ' 人）'
    : '暂缺';
  el.innerHTML = kvCard('部门预算 · 非人力与人力分开看', [
    ['本月非人力预算', '¥' + nonHuman + ' 万'],
    ['年度非人力预算', '¥' + Math.round(nonHuman * 120) / 10 + ' 万'],
    ['本中心人力（另计）', laborTxt],
    ['两摊合计', labor
      ? '¥' + (Math.round((nonHuman + labor.laborWan) * 10) / 10) + ' 万'
      : '暂缺'],
    ['本月已消耗', '暂缺'],
    ['本月已过', (typeof _hqMonthElapsedPct === 'function'
      ? _hqMonthElapsedPct() : 0) + '%']]) +
    plCard('预算科目（本月）',
      [{ t: '科目' }, { t: '金额', r: 1 }, { t: '已用', r: 1 },
       { t: '执行率', r: 1 }],
      [['人力成本（另计 · 照名册）', laborTxt, '暂缺', '暂缺'],
       ['非人力额度', '¥' + nonHuman + ' 万', '暂缺', '暂缺'],
       ['项目费用', '暂缺', '暂缺', '暂缺'],
       ['办公行政', '暂缺', '暂缺', '暂缺'],
       ['差旅交通', '暂缺', '暂缺', '暂缺'],
       ['其他', '暂缺', '暂缺', '暂缺']]);
}
function wbProjects(el, B, d) {
  const activePlan = PLANS.find(pp => pp.status === 'active');
  const planCard = activePlan ? '<div class="miniCard glass" style="margin-bottom:12px"><h4>扩张计划 · 跨部门协作（进行中）</h4><div class="kvR"><span>' + activePlan.city + ' ' + activePlan.count + ' 家直营店</span><b>当前：' + (activePlan.stages[activePlan.cur] ? activePlan.stages[activePlan.cur].name : '') + '</b></div><button class="actBtn" id="goPlan">查看协作流程 →</button></div>' : '';
  el.innerHTML = planCard + '<div class="miniCard glass"><h4>项目管理</h4><div style="font-size:12px;font-weight:700;color:var(--mut)">项目进度暂缺 · 具体推进看本部门各页的真单子，不摆写死的百分比，也不能点一下就涨进度。</div></div>';
  const gp = $('#goPlan'); if (gp) gp.addEventListener('click', () => { closeSheet(); openSheet('develop', '城市发展'); renderSection('develop', '开店管线'); });
}
function wbApprovals(el, B, d) {
  seedAppr(); const myA = APPR.filter(a => a.dept === d.name && !a.acqDealId);
  el.innerHTML = kvCard('审批管理', [['待审批', myA.filter(a => a.status === '待审批').length + ' 件'], ['已批准', myA.filter(a => ['已批准', '已执行', '已付款'].includes(a.status)).length + ' 件'], ['已驳回', myA.filter(a => a.status === '已驳回').length + ' 件'], ['预算占用', fmt(BUDGET_HELD[d.id] || 0)]]) +
    '<div class="miniCard glass"><h4>待审批事项</h4>' + (myA.filter(a => a.status === '待审批').length ? myA.filter(a => a.status === '待审批').map(a => '<div class="kvR"><span>' + a.no + ' · ' + a.type + ' · ' + a.title + '<br><small style="color:var(--mut)">申请人 ' + a.applicant + (a.amount ? ' · ' + fmt(a.amount) : '') + '</small></span><button class="actBtn" data-ap2="' + a.id + '">批准</button></div>').join('') : '<div class="imm-empty">暂无待审批</div>') + '</div>';
  el.querySelectorAll('[data-ap2]').forEach(b => b.addEventListener('click', () => { apprAct(+b.dataset.ap2, 'approve', '同意'); deptWorkbench(B, d, 5); }));
  wbLawLegalCard(el, B, d);
}

function wbTrain(el, d) {
  /* v4.25：完成率/预算/时长/通过率没培训台账，明说
   * 暂缺；在培训人数读名册现数。v4.41：下期开课日
   * 子同样没排课账，不摆每月 1 日之类写死日期。 */
  const inTrain = (typeof EMP !== 'undefined' && Array.isArray(EMP))
    ? EMP.filter(e => e && e.dept === d.id && (e.state === '培训中' || (typeof e.trainDue === 'number' && e.trainDue >= wbRaiseDay()))).length
    : null;
  el.innerHTML = plCard('培训管理', [{ t: '课程' }, { t: '对象' }, { t: '完成率', r: 1 }, { t: '下期', r: 1 }], [['新员工入职培训', '全体新员工', '暂缺', '暂缺'], ['岗位技能认证', '一线岗位', '暂缺', '暂缺'], ['管理能力提升', '主管及以上', '暂缺', '暂缺'], [d.name + '专业技能课', '部门全员', '暂缺', '暂缺']]) +
    kvCard('培训概况', [['本部门在培训', inTrain == null ? '暂缺' : inTrain + ' 人'], ['年度培训预算', '暂缺'], ['人均培训时长', '暂缺'], ['认证通过率', '暂缺']]);
}
function wbProfile(el, d, x) {
  /* v4.41：成立年份原是按部门 id 哈希编的、制度文件
   * 版本与更新月是写死的，都没档案账撑着——文件名照
   * 摆，这几格明说暂缺。deptX 的 founded 字段留着不
   * 动，只是不再摆出来充数。 */
  el.innerHTML = kvCard('部门档案', [['成立时间', '暂缺'], ['部门使命', x.mission], ['现任负责人', d.lead], [vpTitle(d), x.vp], ['编制 / 在岗', d.hc + ' 人 / ' + x.staffed + ' 人']]) +
    plCard('办公设备与资产', [{ t: '资产' }, { t: '数量 / 规格' }, { t: '状态' }], (typeof fix450AssetsLive === 'function' ? fix450AssetsLive(d, (typeof fix435AssetsLive === 'function' ? fix435AssetsLive(d, x.assets) : x.assets)) : (typeof fix435AssetsLive === 'function' ? fix435AssetsLive(d, x.assets) : x.assets)).map(a => [a[0], a[1], '<span style="color:#7BC98F">' + a[2] + '</span>'])) +
    plCard('制度文件', [{ t: '文件' }, { t: '版本' }, { t: '更新' }], [[d.name + '工作手册', '暂缺', '暂缺'], [d.name + '审批权限表', '暂缺', '暂缺'], [d.name + '绩效考核办法', '暂缺', '暂缺']]);
}
function wbHeadcount(el, B, d, x) {
  el.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>人员编制 · 编制 ' + d.hc + ' 人 / 在岗 ' + x.staffed + ' 人 / 缺编 ' + (d.hc - x.staffed) + ' 人</h4><div class="bar2"><i style="width:' + Math.round(x.staffed / d.hc * 100) + '%"></i></div><div style="display:flex;gap:8px;margin-top:10px"><button class="actBtn" id="expBtn">提交扩编申请</button><button class="actBtn red" id="cutBtn">制定缩编计划</button></div><div id="hcMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div>' +
    plCard('编制明细', [{ t: '岗位' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '缺口', r: 1 }, { t: '到岗率', r: 1 }], x.pos.map(p => { const st = (typeof posStaffed === 'function') ? posStaffed(d.id, p[0]) : p[2]; return [p[0], p[1] + ' 人', st + ' 人', p[1] - st ? '<b style="color:#F5C86B">' + (p[1] - st) + ' 人</b>' : '—', Math.round(st / p[1] * 100) + '%']; }));
  $('#expBtn').addEventListener('click', () => { if (d.hc + 2 > (d.cap || d.hc)) { $('#hcMsg').textContent = '已达编制上限 ' + (d.cap || d.hc) + ' 人，请先申请提高上限。'; return; } const amt = Math.round(wbDeptAvgSal(d) * 2 * 12); const ap = newAppr('招聘申请', d.name, leadName(d), amt, d.name + '扩编 2 人', '新增2个编制，年度人力成本约 ' + fmt(amt) + '，需招聘2人'); ap.expand = { deptId: d.id, n: 2 }; $('#hcMsg').textContent = '✔ 扩编审批 ' + ap.no + ' 已提交，批准执行后编制 +2 并自动发布招聘。'; });
  $('#cutBtn').addEventListener('click', () => { const st = (typeof deptStaffed === 'function') ? deptStaffed(d.id) : x.staffed; if (st >= d.hc) { $('#hcMsg').textContent = '在岗人数已满编，缩编前需先调岗或办理离职。'; return; } const ap = newAppr('组织调整', '人力资源中心', leadName(deptByName('人力资源中心')), 0, d.name + '缩编 1 人', '编制 ' + d.hc + ' → ' + (d.hc - 1) + '，上限同步下调'); ap.orgChange = { deptId: d.id, kind: 'shrink', n: 1 }; $('#hcMsg').textContent = '✔ 组织调整审批 ' + ap.no + ' 已提交，批准执行后编制 −1。'; });
}
function wbPositions(el, d, x) {
  const _posRows444 = x.pos.map((p, i) => [p[0], p[1] + ' 人', ((typeof posStaffed === 'function') ? posStaffed(d.id, p[0]) : p[2]) + ' 人', 'P' + (6 - Math.min(5, i)) + ' · ' + (i === 0 ? '管理层' : '执行层'), p[3]]);
  el.innerHTML = plCard('岗位管理', [{ t: '岗位' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '职级' }, { t: '薪资带宽', r: 1 }], (typeof fix444PosLevelLive === 'function' ? fix444PosLevelLive(d, _posRows444) : _posRows444));
}
function wbSalary(el, d, x) {
  /* v4.25：总额/人均读本部门名册月薪现算；基本/奖金/
   * 补贴没分项账、社保没逐人账时明说暂缺，不按固定
   * 比例切分。社保能逐人算时按公司缴纳部分合计。 */
  const emps = (typeof EMP !== 'undefined' && Array.isArray(EMP))
    ? EMP.filter(e => e && e.dept === d.id && typeof e.salary === 'number' && isFinite(e.salary)) : [];
  const totalYuan = emps.reduce((n, e) => n + e.salary, 0);
  const m = emps.length ? +(totalYuan / 10000).toFixed(1) : null;
  let socialYuan = null;
  try {
    if (emps.length && typeof SIM !== 'undefined' && SIM && typeof SIM.calcEmpBenefits === 'function') {
      socialYuan = emps.reduce((n, e) => {
        const b = SIM.calcEmpBenefits(e);
        return n + (b.insCorp || 0) + (b.fundCorp || 0) + (b.annCorp || 0);
      }, 0);
    }
  } catch (e) { socialYuan = null; }
  el.innerHTML = kvCard('工资预算', [
    ['月度薪资总额', m == null ? '暂缺' : '¥' + m + ' 万（' + emps.length + ' 人）'],
    ['人均月薪', emps.length ? '¥' + Math.round(totalYuan / emps.length).toLocaleString('zh-CN') : '暂缺'],
    ['年度薪资预算', m == null ? '暂缺' : '¥' + (m * 12).toFixed(1) + ' 万'],
    ['社保公积金（月）', socialYuan == null ? '暂缺' : '¥' + (socialYuan / 10000).toFixed(1) + ' 万'],
    ['人力合计（另计）', (m == null || socialYuan == null) ? '暂缺'
      : '¥' + (Math.round((totalYuan + socialYuan) / 1000) / 10) +
        ' 万 · 非人力预算另算']]) +
    plCard('薪资构成（月）', [{ t: '构成' }, { t: '金额', r: 1 }, { t: '占比', r: 1 }], [['基本工资', '暂缺', '暂缺'], ['绩效奖金', '暂缺', '暂缺'], ['补贴及其他', '暂缺', '暂缺']]) +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700">薪资分项还没单独记账，先只看总额；社保公积金（公司缴纳）另计。</div>';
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
  /* v4.25：名册里没这个部门的人就不造姓名与分数，
   * 明说暂缺。 */
  const roster = (typeof EMP !== 'undefined' && Array.isArray(EMP))
    ? EMP.filter(e => e && e.dept === d.id && typeof e.perf === 'number' && isFinite(e.perf)) : [];
  const rows = roster.length
    ? roster.slice().sort((a, b) => b.perf - a.perf).slice(0, 5).map(e => ['<span data-prof="' + e.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + e.name + '</span>', e.pos, e.perf, e.perf >= 92 ? '<span class="pill">S · 优秀</span>' : e.perf >= 88 ? '<span class="pill">A · 良好</span>' : '<span class="pill mid">B · 合格</span>', '×' + (e.perf >= 92 ? '1.5' : e.perf >= 88 ? '1.2' : '1.0'), '<span data-wb280-sal="' + e.id + '">¥' + Number(e.salary || 0).toLocaleString('zh-CN') + '</span>', wbRaiseBtn(e)])
    : [['暂缺', '名册里还没这个部门的人', '暂缺', '暂缺', '暂缺', '暂缺', '']];
  const rank = DEPTS.map(dd => [dd.name, (typeof deptEffLive === 'function') ? deptEffLive(dd) : dd.eff]).sort((a, b) => b[1] - a[1]);
  const myRank = rank.findIndex(r => r[0] === d.name) + 1;
  const myEff = (typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff;
  /* v4.23 合理性：优秀员工占比/绩效奖金系数原是写死
   * 的 31%/1.15×，人招了走了、绩效变了也不动。现按
   * 本部门名册现算：优秀照下表 S 档（绩效 ≥92），奖
   * 金系数照下表每人那档（S 1.5/A 1.2/其余 1.0）取
   * 平均；名册里没这个部门的人就直说暂无记录。 */
  const deptEmps = (typeof EMP !== 'undefined' && EMP)
    ? EMP.filter(e => e.dept === d.id && typeof e.perf === 'number') : [];
  const excN = deptEmps.filter(e => e.perf >= 92).length;
  const excTxt = deptEmps.length
    ? Math.round(excN / deptEmps.length * 100) + '%（' + excN + '/' + deptEmps.length + ' 人）'
    : '暂无记录';
  const coefTxt = deptEmps.length
    ? (deptEmps.reduce((s, e) => s + (e.perf >= 92 ? 1.5 : e.perf >= 88 ? 1.2 : 1.0), 0) / deptEmps.length).toFixed(2) + '×'
    : '暂无记录';
  el.innerHTML = kvCard('部门绩效', [['本部门绩效评分', myEff + ' 分'], ['部门绩效排名', '第 ' + myRank + ' / ' + DEPTS.length + ' 名'], ['优秀员工占比', excTxt], ['绩效奖金系数', coefTxt]]) +
    plCard('员工绩效（节选）', [{ t: '员工' }, { t: '岗位' }, { t: '绩效分', r: 1 }, { t: '等级' }, { t: '奖金系数', r: 1 }, { t: '月薪', r: 1 }, { t: '' }], rows) +
    '<div id="wb280RaiseMsg" style="font-size:12.5px;font-weight:800;margin-bottom:12px"></div>' +
    '<div class="miniCard glass"><h4>' + DEPTS.length + ' 部门绩效排名</h4>' + rank.slice(0, 6).map((r, i) => '<div class="staffBar"><span class="sn" style="width:130px">' + (i + 1) + '. ' + r[0] + '</span><span class="bar2"><i style="width:' + r[1] + '%"></i></span><b style="width:34px;text-align:right">' + r[1] + '</b></div>').join('') + '</div>';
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
/* 任务勾选真写回任务账（v4.49，此前只变透明度、切页就
 * 没了）：勾上 pr=100 并留完成日 doneDay（随 XTASK 整表
 * 进存档），取消恢复勾选前进度 wbPrevPr、清完成日。 */
function wbTaskSetDone(task, checked) {
  if (!task || typeof task !== 'object') return false;
  if (checked) {
    if (!(typeof task.pr === 'number' && task.pr >= 100)) {
      task.wbPrevPr = (typeof task.pr === 'number' && isFinite(task.pr)) ? task.pr : 0;
    }
    task.pr = 100;
    task.doneDay = (typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : null;
  } else {
    task.pr = (typeof task.wbPrevPr === 'number' && isFinite(task.wbPrevPr)) ? task.wbPrevPr : 0;
    delete task.wbPrevPr;
    delete task.doneDay;
  }
  return true;
}
function wbTasks(el, d) {
  const tasks = (typeof fix439TasksLive === 'function' ? fix439TasksLive(d, [['完成 Q3 预算执行复盘', '本周五', leadName(d), false], ['组织部门周例会', '周一 10:00', deptX(d).vp, false], ['推进本部门重点事项', '本月', leadName(d), true], ['更新部门制度文件', '本月底', deptX(d).vp, false]]) : [['完成 Q3 预算执行复盘', '本周五', leadName(d), false], ['组织部门周例会', '周一 10:00', deptX(d).vp, false], ['推进本部门重点事项', '本月', leadName(d), true], ['更新部门制度文件', '本月底', deptX(d).vp, false]]);
  /* 每行对回任务账里那一条（同名逐条消费）：对不上的行
   * （暂缺/没派活的占位行）勾选框禁用，不假完成。 */
  const book = (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) ? XTASK.slice() : [];
  const refs = tasks.map(t => {
    const i = book.findIndex(x => x && x.name === t[0]);
    return i >= 0 ? book.splice(i, 1)[0] : null;
  });
  el.innerHTML = '<div class="miniCard glass"><h4>任务管理</h4>' + tasks.map((t, i) => '<div class="kvR" id="tkRow' + i + '"' + (t[3] ? ' style="opacity:.45"' : '') + '><span><input type="checkbox" data-task="' + i + '"' + (t[3] ? ' checked' : '') + (refs[i] ? '' : ' disabled') + ' style="accent-color:#E8890C;margin-right:7px">' + t[0] + '</span><span style="color:var(--mut);font-size:12px">' + t[2] + '</span><b>' + t[1] + '</b></div>').join('') + '</div>';
  el.querySelectorAll('[data-task]').forEach(c => c.addEventListener('change', () => {
    const task = refs[+c.dataset.task];
    if (!task) return;
    wbTaskSetDone(task, c.checked);
    wbTasks(el, d); /* 照任务账重摆，切页回来勾选保持 */
  }));
}
function wbMeetings(el, d) {
  el.innerHTML = plCard('会议管理', [{ t: '会议' }, { t: '时间' }, { t: '参与' }, { t: '纪要' }, { t: '' }], (typeof fix440MeetingsLive === 'function' ? fix440MeetingsLive(d, [['部门周例会', '每周一 10:00', '全体 ' + d.hc + ' 人', '<span style="color:#7BC98F">已归档</span>', ''], ['月度经营复盘', '每月 5 日', '管理层', '<span style="color:#F5C86B">待召开</span>', ''], ['跨部门协调会', '本周三 14:00', '相关部门', '<span style="color:#F5C86B">待召开</span>', '']]) : [['部门周例会', '每周一 10:00', '全体 ' + d.hc + ' 人', '<span style="color:#7BC98F">已归档</span>', ''], ['月度经营复盘', '每月 5 日', '管理层', '<span style="color:#F5C86B">待召开</span>', ''], ['跨部门协调会', '本周三 14:00', '相关部门', '<span style="color:#F5C86B">待召开</span>', '']])) +
    '<button class="actBtn" id="mtBtn">发起新会议</button><div id="mtMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div>';
  $('#mtBtn').addEventListener('click', () => {
    $('#mtMsg').textContent = (typeof fix448MeetingMsgLive === 'function'
      ? fix448MeetingMsgLive(d)
      : '会议安排暂缺，先到企业会议管理中心核对。');
  });
}
/* 本周报告期次：周报每周五交，摆最近一个周五那期是第几
 * 周（与 fix436 表格同一口径，免得交的和摆的对不上）。 */
function wbWeeklyReportTitle() {
  const day = (typeof gDay !== 'undefined' && typeof gDay === 'number' && isFinite(gDay) && gDay >= 1)
    ? Math.floor(gDay) : null;
  if (day == null) return null;
  const today = (typeof gameDate === 'function') ? gameDate(day) : new Date(2026, 4, 4 + (day - 1));
  const fri = new Date(today.getFullYear(), today.getMonth(), today.getDate() - ((today.getDay() + 2) % 7));
  const jan1 = new Date(fri.getFullYear(), 0, 1);
  const doy = Math.floor((new Date(fri.getFullYear(), fri.getMonth(), fri.getDate()) - jan1) / 86400000);
  const weekNo = Math.floor((doy + ((jan1.getDay() + 6) % 7)) / 7) + 1;
  return '部门周报 · 第 ' + weekNo + ' 周';
}
/* 工作报告真落账（v4.49，此前只回一句假话）：提交记进
 * 档案台账 XARCH（[名称, 类型, 部门, 日期, 密级]，随
 * cross 整表进存档，旧档无此行照常读），表格照台账现算
 * 已提交。同期已交过不重复落账；台账不在场明说没交成。 */
function wbReportSubmit(d) {
  const title = wbWeeklyReportTitle();
  if (!title || !d) return { ok: false, msg: '日子还没对上，这份报告先没交成，稍后再试。' };
  if ((typeof XARCH === 'undefined' || !Array.isArray(XARCH)) && typeof seedCross === 'function') seedCross();
  if (typeof XARCH === 'undefined' || !Array.isArray(XARCH)) {
    return { ok: false, title, msg: '档案台账眼下打不开，这份报告没真交上去，稍后再试。' };
  }
  const dup = XARCH.find(r => Array.isArray(r) && r[0] === title && r[1] === '工作报告' && r[2] === d.name);
  if (dup) return { ok: false, already: true, title, date: dup[3], msg: '✔ ' + title + '已在 ' + dup[3] + ' 提交过，不用重复交。' };
  const date = (typeof gameDateStr === 'function') ? gameDateStr()
    : (typeof fmtDate === 'function' ? fmtDate(gDay) : '');
  XARCH.unshift([title, '工作报告', d.name, date, '内部']);
  return { ok: true, title, date, msg: '✔ ' + title + '已提交至 CEO 办公室，抄送人力资源中心，档案台账已记下（' + date + '）。' };
}
function wbReports(el, d) {
  const reps = [['部门周报 · 第 30 周', '已提交', '上周五'], ['月度经营报告 · 8 月', '已提交', '本月 5 日'], ['专项报告 · 预算执行分析', '草稿', '—']];
  const live = (typeof fix436ReportsLive === 'function' ? fix436ReportsLive(d, reps) : reps);
  /* 状态照档案台账现算：交过的摆已提交与提交日，没交的
   * 照 fix436 的应交日/暂缺，不冒充已提交。 */
  const book = (typeof XARCH !== 'undefined' && Array.isArray(XARCH)) ? XARCH : [];
  const rows = live.map(r => {
    const hit = book.find(x => Array.isArray(x) && x[0] === r[0] && x[1] === '工作报告' && x[2] === d.name);
    return hit ? [r[0], '已提交', hit[3]] : r;
  });
  el.innerHTML = plCard('工作报告', [{ t: '报告' }, { t: '状态' }, { t: '提交时间', r: 1 }], rows.map(r => [r[0], r[1] === '已提交' ? '<span style="color:#7BC98F">已提交</span>' : '<span class="pill mid">' + r[1] + '</span>', r[2]])) +
    '<button class="actBtn" id="rpBtn">提交本周报告</button><div id="rpMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div>';
  $('#rpBtn').addEventListener('click', () => {
    const r = wbReportSubmit(d);
    wbReports(el, d); /* 照台账重摆表格 */
    const msg = $('#rpMsg');
    if (msg) { msg.textContent = r.msg; msg.style.color = r.ok || r.already ? '#7BC98F' : '#FF9D9D'; }
  });
  wb280GoalCard(el, d);
}
function wbSettings(el, B, d, x) {
  const others = DEPTS.filter(dd => dd.id !== d.id);
  const collab = (typeof fix442CollabLive === 'function' ? fix442CollabLive(d, others.slice(0, 3).map((o, i) => [o.name, ['月度数据对接', '联合项目推进', '制度会签'][i], i === 0 ? '<span class="pill">进行中</span>' : '<span class="pill mid">待确认</span>'])) : others.slice(0, 3).map((o, i) => [o.name, ['月度数据对接', '联合项目推进', '制度会签'][i], i === 0 ? '<span class="pill">进行中</span>' : '<span class="pill mid">待确认</span>']));
  const cands = (typeof fix443LeadCandsLive === 'function' ? fix443LeadCandsLive(d, [leadName(d), x.vp, '张伟（储备干部）']) : [leadName(d), x.vp, '张伟（储备干部）']);
  el.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>部门负责人任免</h4><div style="display:flex;gap:8px;align-items:center;font-size:12.5px;font-weight:700;color:var(--mut)">现任总监 <b style="color:#fff">' + d.lead + '</b><select id="leadSel" style="background:rgba(18,40,68,.7);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;font-family:inherit;font-size:12.5px;font-weight:600;padding:7px 10px">' + cands.map(c => '<option' + (c === '储备干部暂缺' ? ' disabled' : '') + '>' + c + '</option>').join('') + '</select><button class="actBtn" id="leadBtn">任免生效</button></div><div id="leadMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">任免需经 CEO 办公室与人力资源中心联签，记录进入人事档案。</div></div>' +
    plCard('部门间协作与工作交接', [{ t: '协作部门' }, { t: '交接事项' }, { t: '状态' }], collab) +
    kvCard('部门设置', (typeof fix451SettingsLive === 'function' ? fix451SettingsLive(d, [['通知偏好', '审批 / 预警提醒'], ['数据权限', '本部门全量 · 跨部门只读'], ['界面配色', '深色（默认）']]) : [['通知偏好', '审批 / 预警提醒'], ['数据权限', '本部门全量 · 跨部门只读'], ['界面配色', '深色（默认）']]));
  $('#leadBtn').addEventListener('click', () => { const v = $('#leadSel').value; const role = leadRole(d); d.lead = v + ' · ' + role; $('#leadMsg').textContent = '✔ 负责人已变更为 ' + v + '，任免文件已归档。'; setTimeout(() => deptWorkbench(B, d, 15), 900); });
}

/* ================= 质量安全中心 · 门店食安巡检计划与整改闭环 =================
 * 真实连锁餐饮品控的规矩：门店按风险分级排巡检计划——高风险店
 * （卫生底子差、挂着严重问题单、逾期没改）每月查一次，普通店
 * 每两个月查一次；巡检员就那么几个（读质量安全中心巡检员的
 * 真实在岗人数），一人一天跑一家（含差旅与抽样送检），计划排
 * 不排得过来摆在明面上。查出的问题按一般 / 严重 / 致命分级
 * （账上沿用问题单原来的一般 / 较重 / 重大三档，同一本账）：
 * 一般问题限 7 天改完，严重问题限 3 天改完，致命问题当场停业
 * 整改。整改责任人是店长；改完请人复查，复查通过才销项，没
 * 过问题升级一档、期限重新起算，升到致命档的停业整顿。逾期
 * 没开改的通报运营管理中心，并扣这家店的健康分——只经门店
 * 健康分这一处出口扣，一张问题单同一期限只扣一次、累计封顶，
 * 巡检本身不扣分，与飞检、日常经营的健康涨落不重复记账。
 * 严重逾期还不开改的，建议停业整顿：停业损失满 ¥10,000 那条
 * 线，须老板亲手拍板（大事门同口径），没确认店照常开、什么
 * 都不动。巡检、整改、复查的钱都走原来那本质量安全账
 * （qaRunPatrol / qaFixIssue / qaRecheckIssue，巡检费进大事
 * 聚合口径），这里只管计划、期限、责任人与逾期升级，不另起
 * 账、不重复扣钱。没巡检过之前只摆计划，不扣分、不扣钱；
 * 问题单上多记的责任人、检查项、逾期通报日子随问题单进存档，
 * 写坏的读时清洗。 */
var QAINSP_FREQ = { high: 30, normal: 60 };        /* 高风险月月查，普通店双月查 */
var QAINSP_DUE_DAYS = { '一般': 7, '较重': 3, '重大': 0 }; /* 整改期限：致命立即停业 */
var QAINSP_LEVEL_TEXT = { '一般': '一般问题', '较重': '严重问题', '重大': '致命问题', '合格': '合格' };
var QAINSP_STOP_LINE = 10000;                      /* 停业整顿满这条线须老板亲手拍板 */
var QAINSP_ESC_HEALTH = 2;                         /* 逾期通报一次扣的门店健康分 */
var QAINSP_ESC_HEALTH_CAP = 6;                     /* 一张问题单逾期扣分累计封顶 */
var QAINSP_WORKDAYS = 22;                          /* 巡检员每月能跑店的日子 */
function _qaInspNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _qaInspDay() {
  try {
    if (typeof _qaDay === 'function') return _qaDay();
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time
        && _qaInspNum(GAME.state.time.day) != null) return Math.floor(GAME.state.time.day);
  } catch (e) {}
  return (typeof gDay === 'number' && isFinite(gDay)) ? Math.floor(gDay) : 214;
}
function _qaInspDate(day) {
  if (typeof fmtDate === 'function') return fmtDate(day);
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _qaInspMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _qaInspEsc(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _qaInspReady() {
  return typeof qaState === 'function' && typeof qaRunPatrol === 'function'
    && typeof qaFixIssue === 'function' && typeof qaRecheckIssue === 'function';
}
function _qaInspStores() {
  try {
    if (typeof _qaStores === 'function') return _qaStores().filter(function (s) { return s && s.status !== '已关店'; });
  } catch (e) {}
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores
        && Array.isArray(GAME.state.stores.list)) {
      return GAME.state.stores.list.filter(function (s) { return s && s.status !== '已关店'; });
    }
  } catch (e) {}
  return [];
}
function _qaInspStore(id) {
  return _qaInspStores().find(function (s) { return String(s.id) === String(id); }) || null;
}
/* 巡检员真人数：编制与在岗读质量安全中心的岗位表，在岗优先读
 * 花名册现数（posStaffed），花名册没起来时读岗位表上的在岗数。 */
function _qaInspInspectors() {
  var row = ((typeof DEPT_POS !== 'undefined' && DEPT_POS.qa) || [])
    .find(function (p) { return p[0] === '巡检员'; });
  var quota = row ? row[1] : 0;
  var onDuty = row ? row[2] : 0;
  try {
    if (typeof posStaffed === 'function') {
      var n = posStaffed('qa', '巡检员');
      if (_qaInspNum(n) != null) onDuty = Math.max(0, Math.floor(n));
    }
  } catch (e) {}
  return { quota: quota, onDuty: onDuty };
}
function _qaInspBaseScore(store) {
  if (_qaInspNum(store.hygieneScore) != null) return store.hygieneScore;
  if (_qaInspNum(store.health) != null) return store.health;
  return 80;
}
/* 检查项清单：健康证、留样、冷链温度、效期标签、虫害、操作
 * 规范、生熟分区、餐具消毒逐项过。哪几项不过、到什么程度，
 * 由这次巡检分定档（与问题单等级同一档），同店同日同分查出
 * 的清单一样，不掷骰子。 */
var QAINSP_ITEMS = [
  { name: '人员健康证', minor: '有员工健康证临近到期，还没排上续办', major: '有员工健康证已过期还在上岗', fatal: '多名员工无健康证上岗' },
  { name: '食品留样', minor: '留样记录有空缺，克数没写全', major: '留样缺了一天，查不到记录', fatal: '留样缺了多天，出事无从追溯' },
  { name: '冷链温度', minor: '冷藏温度记录有空缺', major: '冷藏温度超标，记录还对不上', fatal: '冷库温度失控，食材已经变质' },
  { name: '效期标签', minor: '个别半成品没贴效期标签', major: '有过期调料还在用，标签没撕', fatal: '过期食材还在出餐' },
  { name: '虫害防治', minor: '后厨角落有虫害痕迹，挡鼠板没放好', major: '操作区发现活虫，消杀记录断了档', fatal: '虫害进了食材存放区' },
  { name: '操作规范', minor: '员工手套口罩佩戴不齐，台面油污未清', major: '徒手接触即食食品，刀具砧板没分开', fatal: '后厨脏乱到没法下脚' },
  { name: '生熟分区', minor: '生熟食材挨得太近，分区标识不清', major: '生熟混放，冰箱里荤素摞在一起', fatal: '生熟混放，后厨分区形同虚设' },
  { name: '餐具消毒', minor: '消毒记录漏签，消毒柜温度没记', major: '餐具没进消毒柜就上桌', fatal: '消毒设备坏了多天没人报修' },
];
function _qaInspHash(s) {
  var h = 0, str = String(s || '');
  for (var i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 100000;
  return h;
}
function qaInspChecklist(store, day, score) {
  var level = score < 60 ? '重大' : score < 75 ? '较重' : score < 85 ? '一般' : '合格';
  var failCount = level === '合格' ? 0 : level === '一般' ? 2 : level === '较重' ? 3 : 4;
  var h = _qaInspHash('qainsp|' + (store && store.id) + '|' + day + '|' + score);
  var order = QAINSP_ITEMS.map(function (_, i) { return (i + h) % QAINSP_ITEMS.length; });
  /* 致命档必查出生熟分区那一项，摆在清单最前 */
  if (level === '重大') {
    var sep = QAINSP_ITEMS.findIndex(function (x) { return x.name === '生熟分区'; });
    order = [sep].concat(order.filter(function (i) { return i !== sep; }));
  }
  var failAt = {};
  order.slice(0, failCount).forEach(function (ix, k) { failAt[ix] = k; });
  return QAINSP_ITEMS.map(function (item, i) {
    if (failAt[i] == null) return { name: item.name, ok: true, level: '合格', text: '查过，没问题' };
    var k = failAt[i];
    var lv = level === '重大' && k === 0 ? '重大'
      : level === '较重' && k === 0 ? '较重'
      : level === '重大' && k === 1 ? '较重' : '一般';
    return { name: item.name, ok: false, level: lv,
      text: lv === '重大' ? item.fatal : lv === '较重' ? item.major : item.minor };
  });
}
/* 问题单上多记的几笔清洗：责任人、检查项、逾期通报与催办日子
 * 写坏了就按没记过算，不凭空扣分、不堵整改。 */
function _qaInspCleanIssue(x) {
  if (!x || typeof x !== 'object') return x;
  x.qaOwner = typeof x.qaOwner === 'string' ? x.qaOwner.slice(0, 40) : '';
  ['qaEscDue', 'qaUrgeDay', 'qaStopDay'].forEach(function (k) {
    x[k] = (_qaInspNum(x[k]) != null && x[k] >= 0 && x[k] <= 100000)
      ? Math.floor(x[k]) : null;
  });
  x.qaEscHealth = Math.max(0, Math.min(QAINSP_ESC_HEALTH_CAP,
    Math.round(_qaInspNum(x.qaEscHealth) || 0)));
  x.qaItems = (Array.isArray(x.qaItems) ? x.qaItems : []).filter(function (it) {
    return it && typeof it === 'object' && typeof it.name === 'string'
      && typeof it.text === 'string'
      && ['合格', '一般', '较重', '重大'].indexOf(it.level) >= 0;
  }).slice(0, 12).map(function (it) {
    return { name: it.name.slice(0, 20), ok: it.level === '合格',
      level: it.level, text: it.text.slice(0, 80) };
  });
  return x;
}
function _qaInspOwnerOf(store) {
  var mgr = store && typeof store.mgr === 'string' ? store.mgr.trim() : '';
  return mgr ? mgr + '（店长）' : '店长';
}
/* 巡检查出问题单后，把期限、责任人、检查项落到单子上。
 * 合并到还没开改的原单时按更重的那档重定期限；已经在改的
 * 不动期限，只更新清单与责任人。 */
function _qaInspStampIssue(issue, store, day, score) {
  if (!issue) return null;
  _qaInspCleanIssue(issue);
  issue.qaOwner = _qaInspOwnerOf(store);
  issue.qaItems = qaInspChecklist(store, day, score);
  if (issue.status === '待整改') {
    if (issue.openDay != null && issue.openDay < day) {
      /* 复巡合并到还没改完的原单：期限只能收紧不能顺延，
       * 不许靠反复派巡检把逾期与停业建议抹掉（v3.09 深查 B）。 */
      issue.dueDay = Math.min(issue.dueDay, day + (QAINSP_DUE_DAYS[issue.level] || 0));
    } else {
      issue.dueDay = day + (QAINSP_DUE_DAYS[issue.level] || 0);
      issue.qaEscDue = null; /* 新期限还没逾期过，旧通报不算数 */
    }
  }
  return issue;
}
function _qaInspFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('质量安全中心', '孙丽', text, '品控'); } catch (e) {}
}
function _qaInspTask(name, dept, owner, due, extra) {
  try {
    if (typeof seedCross === 'function') seedCross();
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) {
      XTASK.unshift(Object.assign({ name: name, dept: dept, owner: owner, due: due, pr: 0 }, extra || {}));
    }
  } catch (e) {}
}
/* 逾期升级（懒结算，打开这页或办下一件事时结）：期限过了还没
 * 开改、或改完拖着不复查的，通报运营管理中心，扣门店健康分
 * 一次（单一出口、累计封顶）。同一张单同一期限只结一次，
 * 重复打开不重复扣。没查出问题单之前什么都不结。 */
function qaInspTick(day) {
  var out = { escalated: [] };
  if (!_qaInspReady()) return out;
  var today = day == null ? _qaInspDay() : Math.floor(+day);
  var st;
  try { if (typeof qaTick === 'function') qaTick(today); st = qaState(false); } catch (e) { return out; }
  if (!st || !Array.isArray(st.issues)) return out;
  st.issues.forEach(function (x) {
    if (!x || x.status === '已关闭') return;
    _qaInspCleanIssue(x);
    var overdue = (x.status === '待整改' && today > x.dueDay)
      || (x.status === '待复查' && x.fixDueDay != null && today > x.fixDueDay + 2);
    if (!overdue || x.qaEscDue === x.dueDay) return;
    var store = _qaInspStore(x.storeId);
    var cut = 0;
    if (store && _qaInspNum(store.health) != null
        && x.qaEscHealth < QAINSP_ESC_HEALTH_CAP) {
      var before = store.health;
      var after = Math.max(40, before - QAINSP_ESC_HEALTH);
      cut = Math.min(before - after, QAINSP_ESC_HEALTH_CAP - x.qaEscHealth);
      after = before - cut;
      if (cut > 0) {
        var done = false;
        try {
          if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.stores
              && typeof GAME.mut.stores.setHealth === 'function') {
            done = GAME.mut.stores.setHealth(store.id, after) === true;
          }
        } catch (e) {}
        if (!done) store.health = after;
        x.qaEscHealth += cut;
      }
    }
    x.qaEscDue = x.dueDay;
    var text = x.storeName + '的' + QAINSP_LEVEL_TEXT[x.level] + '逾期了：限'
      + _qaInspDate(x.dueDay) + '前改完，到今天还没'
      + (x.status === '待复查' ? '请人复查' : '开改')
      + '。质量安全中心已通报运营管理中心，责任人' + (x.qaOwner || '店长')
      + '要在两天内拿出整改安排'
      + (cut > 0 ? '；这家店的健康分扣了 ' + cut + ' 分（现 '
        + Math.round(store.health) + ' 分）' : '')
      + ((x.level === '较重' || x.level === '重大') && store && store.status !== '停业整顿'
        ? '。再拖下去，建议停业整顿。' : '。');
    _qaInspFeed(text);
    _qaInspTask(x.storeName + '食安整改逾期，运营中心盯办', '运营管理中心',
      (typeof DEPT_VP !== 'undefined' && DEPT_VP.ops) || '李秀英', today + 2,
      { qaIssueId: x.id });
    out.escalated.push({ issueId: x.id, storeName: x.storeName, level: x.level,
      healthCut: cut, text: text });
  });
  return out;
}
function _qaInspIssueView(x, today) {
  _qaInspCleanIssue(x);
  var store = _qaInspStore(x.storeId);
  var overdueDays = x.status === '待整改' ? Math.max(0, today - x.dueDay)
    : x.status === '待复查' && x.fixDueDay != null ? Math.max(0, today - x.fixDueDay - 2) : 0;
  var quote = (typeof QA_PARAMS !== 'undefined' && QA_PARAMS.fixByLevel[x.level]) || { cost: 0, days: 0 };
  return {
    id: x.id, storeId: x.storeId, storeName: x.storeName, source: x.source,
    level: x.level, levelText: QAINSP_LEVEL_TEXT[x.level] || x.level,
    status: x.status, score: x.score,
    owner: x.qaOwner || _qaInspOwnerOf(store),
    dueDay: x.dueDay, dueText: _qaInspDate(x.dueDay),
    overdueDays: overdueDays, escalated: x.qaEscDue === x.dueDay && overdueDays > 0,
    items: x.qaItems, findings: x.findings || [],
    storeStatus: store ? (store.status || '营业中') : '',
    fixCost: quote.cost, fixDays: quote.days,
    recheckCost: (typeof QA_PARAMS !== 'undefined') ? QA_PARAMS.recheckCost : 0,
    canUrge: x.status === '待整改' || x.status === '整改中' || x.status === '待复查',
    canRecheck: x.status === '待复查',
    canStop: (x.level === '较重' || x.level === '重大') && overdueDays >= 2
      && x.status === '待整改' && store && store.status !== '停业整顿',
    stopLoss: store ? Math.max(QAINSP_STOP_LINE,
      Math.round((_qaInspNum(store.revenue) || 5000) * 2)) : QAINSP_STOP_LINE,
  };
}
function qaInspInfo() {
  if (!_qaInspReady()) return { ok: false, reason: '质量安全中心的账眼下打不开，稍后再试。' };
  var today = _qaInspDay();
  qaInspTick(today);
  var st = qaState(false);
  var stores = _qaInspStores();
  var insp = _qaInspInspectors();
  var lastByStore = {}, lastRecByStore = {}, usedToday = 0;
  (st.inspections || []).forEach(function (r) {
    if (!r) return;
    var k = String(r.storeId);
    if (lastByStore[k] == null || r.day > lastByStore[k]) {
      lastByStore[k] = r.day; lastRecByStore[k] = r;
    }
    if (r.kind === '巡检' && r.day === today) usedToday++;
  });
  var openByStore = {};
  (st.issues || []).forEach(function (x) {
    if (x && x.status !== '已关闭') openByStore[String(x.storeId)] = x;
  });
  var monthlyNeed = 0;
  var plan = stores.map(function (s) {
    var open = openByStore[String(s.id)] || null;
    var base = _qaInspBaseScore(s);
    var high = base < 80 || s.status === '停业整顿'
      || (open && (open.level === '较重' || open.level === '重大'
        || (open.status === '待整改' && today > open.dueDay)));
    var freq = high ? QAINSP_FREQ.high : QAINSP_FREQ.normal;
    monthlyNeed += high ? 1 : 0.5;
    var last = lastByStore[String(s.id)];
    var nextDue = last == null ? today : last + freq;
    var rec = lastRecByStore[String(s.id)] || null;
    return {
      storeId: s.id, name: s.name || '门店', city: s.city || '',
      status: s.status || '营业中',
      risk: high ? '高风险' : '普通', freqDays: freq,
      freqText: high ? '每月查一次' : '每两个月查一次',
      baseScore: Math.round(base),
      lastDay: last == null ? null : last,
      lastText: last == null ? '还没查过' : _qaInspDate(last) + '查过'
        + (rec ? '（' + rec.score + ' 分 · ' + (QAINSP_LEVEL_TEXT[rec.level] || rec.level) + '）' : ''),
      lastScore: rec ? rec.score : null,
      nextDueDay: nextDue, nextDueText: _qaInspDate(nextDue),
      dueInDays: nextDue - today,
      planOverdue: nextDue < today,
      openIssueId: open ? open.id : null,
      canDispatch: !(rec && rec.day === today),
    };
  }).sort(function (a, b) {
    return (a.dueInDays - b.dueInDays)
      || ((b.risk === '高风险') - (a.risk === '高风险'));
  });
  var issues = (st.issues || []).filter(function (x) { return x && x.status !== '已关闭'; })
    .map(function (x) { return _qaInspIssueView(x, today); })
    .sort(function (a, b) { return b.overdueDays - a.overdueDays || a.dueDay - b.dueDay; });
  var capacityToday = insp.onDuty;
  return {
    ok: true, day: today, dateText: _qaInspDate(today),
    inspectors: insp.onDuty, inspectorQuota: insp.quota,
    capacityToday: capacityToday, usedToday: usedToday,
    leftToday: Math.max(0, capacityToday - usedToday),
    patrolFee: (typeof QA_PARAMS !== 'undefined') ? QA_PARAMS.patrolCostPerStore : 0,
    monthlyCapacity: insp.onDuty * QAINSP_WORKDAYS,
    monthlyNeed: Math.round(monthlyNeed * 10) / 10,
    plan: plan, issues: issues,
    dueCount: plan.filter(function (p) { return p.dueInDays <= 0; }).length,
    overdueCount: issues.filter(function (x) { return x.overdueDays > 0; }).length,
    stopLine: QAINSP_STOP_LINE,
  };
}
/* 亲手派巡检：先看巡检员今天还跑不跑得过来，再走原来那本账
 * 扣差旅与送检费、下问题单；查完把期限、责任人、检查项落单。
 * 被拦（没人手、现金不够、大事聚合满线没确认）整笔不动。 */
function qaInspDispatch(storeId, opts) {
  if (storeId && typeof storeId === 'object') { opts = storeId; storeId = null; }
  opts = opts || {};
  if (!_qaInspReady()) return { ok: false, reason: '质量安全中心的账眼下打不开，稍后再试。' };
  var store = _qaInspStore(storeId);
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再派巡检。' };
  var info = qaInspInfo();
  if (info.leftToday <= 0) {
    return { ok: false, reason: 'capacity',
      text: '巡检员在岗 ' + info.inspectors + ' 人，今天已经跑了 ' + info.usedToday
        + ' 家，一人一天一家（含差旅与抽样送检），今天派不出去了。明天再派，或先给质量安全中心补巡检员。' };
  }
  var row = info.plan.find(function (p) { return String(p.storeId) === String(storeId); });
  if (row && !row.canDispatch) {
    return { ok: false, reason: 'dup',
      text: (store.name || '这家店') + '今天已经查过了，结果摆在下面，明天再查才有新情况。' };
  }
  var r = qaRunPatrol(storeId, opts);
  if (!r.ok) {
    if (!r.reason || r.reason === 'cash' || r.reason === 'dup' || r.reason === 'closed') {
      r.text = r.reason === 'cash' ? '账上现金不够这一趟巡检的差旅与送检费，先缓一缓。'
        : r.reason === 'dup' ? (store.name || '这家店') + '今天已经查过了，明天再查才有新情况。'
        : r.reason === 'closed' ? (store.name || '这家店') + '已经关了，不用再巡检。'
        : '这一趟巡检没派出去，什么都没动。';
    }
    return r;
  }
  var today = _qaInspDay();
  var rec = (r.records || [])[0] || null;
  var issue = (r.issues || [])[0] || null;
  if (issue && rec) _qaInspStampIssue(issue, store, today, rec.score);
  var text = '巡检员去了' + (store.name || '门店') + '，查出 ' + (rec ? rec.score : '—')
    + ' 分（' + (rec ? QAINSP_LEVEL_TEXT[rec.level] : '') + '），差旅与送检花了 '
    + _qaInspMoney(r.cost) + '。'
    + (issue
      ? (issue.level === '重大'
        ? '致命问题，当场停业整改，责任人' + issue.qaOwner + '，复查通过才能开门。'
        : '问题单已下，责任人' + issue.qaOwner + '，限' + _qaInspDate(issue.dueDay) + '前改完，改完复查销项。')
      : '检查项逐项过关，不用整改，下次按计划再来。');
  return { ok: true, cost: r.cost, record: rec,
    issue: issue ? _qaInspIssueView(issue, today) : null, text: text };
}
/* 按计划派到期店：先高风险、逾期久的，一天最多派巡检员在岗
 * 的人数；哪家被拦就停在哪家，前面派成的照常算。 */
function qaInspDispatchDue(opts) {
  opts = opts || {};
  if (!_qaInspReady()) return { ok: false, reason: '质量安全中心的账眼下打不开，稍后再试。' };
  var info = qaInspInfo();
  var due = info.plan.filter(function (p) { return p.dueInDays <= 0 && p.canDispatch; });
  if (!due.length) return { ok: false, reason: 'none', text: '眼下没有到期的店，按计划还没轮到下一轮。' };
  if (info.leftToday <= 0) {
    return { ok: false, reason: 'capacity',
      text: '巡检员在岗 ' + info.inspectors + ' 人，今天已经跑满了，明天再按计划派。' };
  }
  var done = [], blocked = null;
  for (var i = 0; i < due.length && done.length < info.leftToday; i++) {
    var r = qaInspDispatch(due[i].storeId, opts);
    if (!r.ok) { blocked = r; break; }
    done.push(r);
  }
  if (!done.length) return blocked || { ok: false, reason: 'none' };
  return { ok: true, dispatched: done.length,
    cost: done.reduce(function (n, r) { return n + r.cost; }, 0),
    results: done, blocked: blocked,
    text: '按计划派了 ' + done.length + ' 家店的巡检，差旅与送检一共花了 '
      + _qaInspMoney(done.reduce(function (n, r) { return n + r.cost; }, 0)) + '。'
      + (blocked ? '下一家没派成：' + (blocked.text || blocked.reason || '') : '') };
}
/* 催整改：还没开改的当场开改（整改费走原来那本账），改完的
 * 日子不许拖过整改期限；已经在改/等复查的，催办责任人，一天
 * 只催一次，不重复下任务。 */
function qaInspUrge(issueId) {
  if (!_qaInspReady()) return { ok: false, reason: '质量安全中心的账眼下打不开，稍后再试。' };
  var today = _qaInspDay();
  qaInspTick(today);
  var peek = (qaState(false).issues || []).find(function (x) { return x.id === issueId; });
  if (!peek) return { ok: false, reason: '没找到这张问题单，先刷新再催。' };
  _qaInspCleanIssue(peek);
  if (peek.status === '已关闭') return { ok: false, reason: '这张问题单已经销项了，不用再催。' };
  if (peek.status === '待整改') {
    var r = qaFixIssue(issueId);
    if (!r.ok) {
      return { ok: false, reason: r.reason,
        text: r.reason === 'cash'
          ? '账上现金不够整改' + peek.storeName + '，问题单原样挂着，先把钱凑齐。'
          : '整改没开成，问题单原样挂着。' };
    }
    var issue = r.issue;
    _qaInspCleanIssue(issue);
    if (!issue.qaOwner) issue.qaOwner = _qaInspOwnerOf(_qaInspStore(issue.storeId));
    if (issue.level !== '重大' && issue.fixDueDay != null) {
      issue.fixDueDay = Math.min(issue.fixDueDay, Math.max(issue.dueDay, today + 1));
    }
    return { ok: true, started: true, cost: r.cost,
      issue: _qaInspIssueView(issue, today),
      text: peek.storeName + '开改了，责任人' + issue.qaOwner + '，整改花了 '
        + _qaInspMoney(r.cost) + '，' + _qaInspDate(issue.fixDueDay)
        + '改完请人复查，复查通过才销项。' };
  }
  if (peek.qaUrgeDay === today) {
    return { ok: false, reason: 'urged',
      text: '今天已经催过' + peek.storeName + '了，责任人' + (peek.qaOwner || '店长') + '那边有数，明天再催。' };
  }
  peek.qaUrgeDay = today;
  var text = '催了' + peek.storeName + '的整改：责任人' + (peek.qaOwner || '店长')
    + (peek.status === '待复查' ? '，改已经改完，就等请人复查销项，别拖。'
      : '，' + _qaInspDate(peek.fixDueDay || peek.dueDay) + '前要改完，拖过期限要通报扣分。');
  _qaInspFeed(text);
  _qaInspTask(peek.storeName + '食安整改催办', '质量安全中心', '孙丽',
    peek.fixDueDay || peek.dueDay, { qaIssueId: peek.id });
  return { ok: true, started: false, cost: 0,
    issue: _qaInspIssueView(peek, today), text: text };
}
/* 复查销项：复查费与判分走原来那本账；通过销项，没过问题
 * 升级一档、期限重新起算，升到致命档当场停业整顿。 */
function qaInspRecheck(issueId) {
  if (!_qaInspReady()) return { ok: false, reason: '质量安全中心的账眼下打不开，稍后再试。' };
  var today = _qaInspDay();
  qaInspTick(today);
  var peek = (qaState(false).issues || []).find(function (x) { return x.id === issueId; });
  if (!peek) return { ok: false, reason: '没找到这张问题单，先刷新再复查。' };
  if (peek.status !== '待复查') {
    return { ok: false, reason: 'status',
      text: '这张问题单现在是' + peek.status + '，还没到复查这一步，复查费一分没花。' };
  }
  var levelBefore = peek.level;
  var r = qaRecheckIssue(issueId);
  if (!r.ok) {
    return { ok: false, reason: r.reason,
      text: r.reason === 'cash' ? '账上现金不够请人复查，问题单原样挂着。' : '复查没办成，问题单原样挂着。' };
  }
  var issue = r.issue;
  _qaInspCleanIssue(issue);
  if (r.passed) {
    return { ok: true, passed: true, score: r.score, cost: r.cost,
      reopened: !!r.reopened, issue: _qaInspIssueView(issue, today),
      text: issue.storeName + '复查通过（' + r.score + ' 分），问题单销项'
        + (r.reopened ? '，门店恢复营业' : '') + '。' };
  }
  var up = { '一般': '较重', '较重': '重大', '重大': '重大' }[levelBefore] || levelBefore;
  issue.level = up;
  issue.dueDay = today + (QAINSP_DUE_DAYS[up] || 0);
  issue.qaEscDue = null;
  if (!issue.qaOwner) issue.qaOwner = _qaInspOwnerOf(_qaInspStore(issue.storeId));
  var store = _qaInspStore(issue.storeId);
  var stopped = false;
  if (up === '重大' && store && store.status !== '停业整顿') {
    store.status = '停业整顿'; stopped = true;
  }
  var text = issue.storeName + '复查没过（' + r.score + ' 分），问题从'
    + QAINSP_LEVEL_TEXT[levelBefore] + '升级为' + QAINSP_LEVEL_TEXT[up]
    + '，责任人' + issue.qaOwner
    + (up === '重大' ? '，当场停业整顿，改完复查通过才能开门。'
      : '，限' + _qaInspDate(issue.dueDay) + '前再改一轮。');
  _qaInspFeed(text);
  _qaInspTask(issue.storeName + '食安复查没过，升级整改', '质量安全中心', '孙丽',
    issue.dueDay, { qaIssueId: issue.id });
  return { ok: true, passed: false, score: r.score, cost: r.cost,
    upgraded: up !== levelBefore, levelBefore: levelBefore, level: up,
    stopped: stopped, issue: _qaInspIssueView(issue, today), text: text };
}
/* 严重逾期停业整顿：停业损失满线，须老板亲手拍板（大事门同
 * 口径——先探查不记账，没确认店照常开；董事会那道没过的，
 * 亲手确认也放不了行）。 */
function qaInspStopStore(issueId, opts) {
  opts = opts || {};
  if (!_qaInspReady()) return { ok: false, reason: '质量安全中心的账眼下打不开，稍后再试。' };
  var today = _qaInspDay();
  qaInspTick(today);
  var issue = (qaState(false).issues || []).find(function (x) { return x.id === issueId; });
  if (!issue) return { ok: false, reason: '没找到这张问题单，先刷新再办。' };
  _qaInspCleanIssue(issue);
  var view = _qaInspIssueView(issue, today);
  var store = _qaInspStore(issue.storeId);
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表。' };
  if (store.status === '停业整顿') {
    return { ok: false, reason: 'stopped', text: issue.storeName + '已经停业整顿了，不用再停一次。' };
  }
  if (!view.canStop) {
    return { ok: false, reason: 'not-severe',
      text: issue.storeName + '这张单还没到停业整顿的地步：严重问题逾期两天还不开改，才建议停业。先催整改。' };
  }
  var loss = view.stopLoss;
  var gate = null;
  try {
    if (typeof _qaInspectMajorGate === 'function') {
      gate = _qaInspectMajorGate(
        opts.founderConfirmed === true ? opts : { probe: true }, loss, '停业整顿');
    }
  } catch (e) { gate = null; }
  if (gate && gate.ok === false) {
    if (opts.founderConfirmed === true
        && typeof _qaInspectGateRollback === 'function') {
      try { _qaInspectGateRollback(opts); } catch (e) {}
    }
    gate.text = gate.reason;
    return gate;
  }
  if (opts.founderConfirmed !== true) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      amountYuan: loss,
      reason: issue.storeName + '严重问题逾期 ' + view.overdueDays
        + ' 天还不开改，质量安全中心建议停业整顿。停业少赚的钱约 '
        + _qaInspMoney(loss) + '，满了要你亲手拍板的那条线。确认停业整顿吗？',
      text: issue.storeName + '停业整顿须你亲手拍板，没确认之前店照常开。' };
  }
  store.status = '停业整顿';
  issue.qaStopDay = today;
  if (!issue.qaOwner) issue.qaOwner = _qaInspOwnerOf(store);
  var text = issue.storeName + '停业整顿：' + QAINSP_LEVEL_TEXT[issue.level]
    + '逾期 ' + view.overdueDays + ' 天还不开改，质量安全中心行使停业否决权，责任人'
    + issue.qaOwner + '，整改复查通过才能开门。';
  _qaInspFeed(text);
  _qaInspTask(issue.storeName + '停业整顿整改', '质量安全中心', '孙丽',
    today + 3, { qaIssueId: issue.id });
  try {
    if (typeof _qaInspectGateCommit === 'function') _qaInspectGateCommit(opts);
  } catch (e) {}
  return { ok: true, stopped: true, loss: loss,
    issue: _qaInspIssueView(issue, today), text: text };
}
function qaInspHTML(info) {
  info = info && info.ok ? info : qaInspInfo();
  if (!info.ok) {
    return '<h4>门店食安巡检计划</h4><div style="font-size:12px;color:var(--mut);font-weight:700">'
      + _qaInspEsc(info.reason) + '</div>';
  }
  var planRows = info.plan.map(function (p) {
    var pill = p.risk === '高风险' ? '<span class="pill warn">高风险 · 每月查</span>'
      : '<span class="pill">普通 · 双月查</span>';
    var due = p.dueInDays < 0
      ? '<b style="color:#FF9D9D">计划逾期 ' + (-p.dueInDays) + ' 天，该查了</b>'
      : p.dueInDays === 0 ? '<b style="color:#F5C86B">今天到期</b>'
      : '下次' + p.nextDueText + '查';
    return '<div class="kvR"><span><b>' + _qaInspEsc(p.name) + '</b> ' + pill
      + '<br><small style="color:var(--mut)">' + _qaInspEsc(p.status) + ' · 卫生底子 '
      + p.baseScore + ' 分 · ' + _qaInspEsc(p.lastText) + ' · ' + due + '</small></span>'
      + (p.canDispatch && info.leftToday > 0
        ? '<button class="actBtn" data-qainsp="dispatch:' + _qaInspEsc(p.storeId)
          + '">派巡检 ' + _qaInspMoney(info.patrolFee) + '</button>'
        : '<span style="color:var(--mut);font-size:12px;font-weight:800">'
          + (p.canDispatch ? '今天巡检员跑满了' : '今天查过了') + '</span>')
      + '</div>';
  }).join('');
  var issueRows = info.issues.length ? info.issues.map(function (x) {
    var pillCls = x.level === '一般' ? ' mid' : ' warn';
    var items = x.items.length
      ? x.items.filter(function (it) { return !it.ok; }).map(function (it) {
          return _qaInspEsc(it.name) + '：' + _qaInspEsc(it.text)
            + '（' + QAINSP_LEVEL_TEXT[it.level] + '）';
        }).join('；') || '检查项逐项过关'
      : x.findings.map(_qaInspEsc).join('；');
    var btns = '';
    if (x.status === '待整改') {
      btns += '<button class="actBtn red" data-qainsp="urge:' + _qaInspEsc(x.id)
        + '">催整改 · 开改 ' + _qaInspMoney(x.fixCost) + '</button>';
    } else if (x.canUrge) {
      btns += '<button class="actBtn blue" data-qainsp="urge:' + _qaInspEsc(x.id) + '">催整改</button>';
    }
    if (x.canRecheck) {
      btns += '<button class="actBtn" data-qainsp="recheck:' + _qaInspEsc(x.id)
        + '">复查销项 ' + _qaInspMoney(x.recheckCost) + '</button>';
    }
    if (x.canStop) {
      btns += '<button class="actBtn red" data-qainsp="stop:' + _qaInspEsc(x.id)
        + '">停业整顿</button>';
    }
    return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>'
      + _qaInspEsc(x.storeName) + ' · ' + _qaInspEsc(x.source) + '查出 ' + x.score + ' 分</span>'
      + '<span class="pill' + pillCls + '">' + x.levelText + '</span>'
      + '<span class="pill mid">' + x.status + '</span>'
      + '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + btns + '</span></div>'
      + '<div class="rc">' + items + '。责任人' + _qaInspEsc(x.owner)
      + (x.level === '重大' && x.storeStatus === '停业整顿'
        ? '，门店已停业整顿，改完复查通过才能开门。'
        : '，限' + x.dueText + '前改完，改完复查销项。')
      + (x.overdueDays > 0
        ? '<b style="color:#FF9D9D">已逾期 ' + x.overdueDays + ' 天'
          + (x.escalated ? '，已通报运营管理中心并扣了健康分' : '') + '。</b>'
        : '')
      + '</div></div>';
  }).join('')
    : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有待整改的问题单。按计划派巡检，查出问题会在这里限期整改、复查销项。</div>';
  return '<h4>门店食安巡检计划</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">'
    + info.dateText + ' · 孙丽排的计划：高风险店每月查一次，普通店每两个月查一次。'
    + '巡检员编制 ' + info.inspectorQuota + ' 人、在岗 ' + info.inspectors
    + ' 人，一人一天跑一家（含差旅与抽样送检），今天已跑 ' + info.usedToday
    + ' 家、还能派 ' + info.leftToday + ' 家；一个月能跑约 ' + info.monthlyCapacity
    + ' 家，计划每月要跑约 ' + info.monthlyNeed + ' 家'
    + (info.monthlyCapacity >= info.monthlyNeed ? '，排得过来。' : '，排不过来，得补巡检员或先紧着高风险店。')
    + '查出的问题一般限 7 天、严重限 3 天改完，致命问题当场停业整改；'
    + '逾期没开改通报运营管理中心并扣门店健康分，严重逾期建议停业整顿、须你亲手拍板。</div>'
    + (info.dueCount > 0 && info.leftToday > 0
      ? '<div style="margin-bottom:8px"><button class="actBtn" data-qainsp="dispatchDue">按计划派到期店（'
        + info.dueCount + ' 家到期，今天最多派 ' + info.leftToday + ' 家）</button></div>'
      : '')
    + planRows
    + '<h4 style="margin-top:14px">待整改清单'
    + (info.overdueCount ? '（' + info.overdueCount + ' 张已逾期）' : '') + '</h4>'
    + issueRows
    + '<div id="qaInspMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>';
}
function qaInspBind(el, redraw) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  var msg = function (r) {
    var m = el.querySelector('#qaInspMsg');
    if (m && r) m.textContent = (r.ok ? '✔ ' : '') + (r.text || r.reason || '');
    return !!(r && r.ok);
  };
  var ask = function (text) {
    try {
      if (typeof window !== 'undefined' && window
          && typeof window.confirm === 'function') return !!window.confirm(text);
    } catch (e) {}
    return false;
  };
  var retry = function (fn) {
    var r = fn(null);
    if (r && !r.ok && r.needFounderConfirm && ask(r.reason)) {
      r = fn({ founderConfirmed: true });
    }
    return r;
  };
  el.querySelectorAll('[data-qainsp]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.dataset.qainsp || '').split(':');
      var act = parts[0], id = parts.slice(1).join(':');
      var r = null;
      if (act === 'dispatch') r = retry(function (o) { return qaInspDispatch(id, o); });
      else if (act === 'dispatchDue') r = retry(function (o) { return qaInspDispatchDue(o); });
      else if (act === 'urge') r = qaInspUrge(id);
      else if (act === 'recheck') r = qaInspRecheck(id);
      else if (act === 'stop') r = retry(function (o) { return qaInspStopStore(id, o); });
      if (msg(r) && typeof redraw === 'function') redraw();
    });
  });
}
/* 质量安全中心工作台首页摆这张卡：计划、各店评分、待整改与
 * 逾期提醒都在眼前，派巡检、催整改、复查销项、停业整顿
 * 都能亲手办。 */
function wbQaInspCard(el, d) {
  if (!d || d.id !== 'qa' || !_qaInspReady()) return;
  var card = document.createElement('div');
  card.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px" id="qaInspCard"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#qaInspCard');
  var draw = function () {
    box.innerHTML = qaInspHTML();
    qaInspBind(box, draw);
  };
  draw();
}

/* ================= 运营管理中心 · 督导巡店与整改闭环 =================
 * 真实连锁餐饮运营督导的规矩：督导就那么几个人（读运营管理
 * 中心「运营督导」岗位的编制与花名册真名单），一人一天跑一
 * 家店（含到店打分、陪店长对整改单）。哪家店多久查一次，按
 * 门店自己的营业额、顾客评分、近 30 天投诉定：评分低、投诉
 * 多、健康分低的重点店两周一查；营业额大的店、评分中等的店
 * 每月一查；其余店一个半月一查。巡店查服务、出品、卫生陈
 * 列、排班考勤、现金收银五项，分数都从门店当下的真实数据
 * 演算（评分与投诉、健康分、排班名单、来客与营业额对账），
 * 不掷骰子：同一家店同一天查几次，五项分都一样。
 * 低分项开整改单落到店长头上：一般问题限 7 天、严重问题限
 * 3 天改完；开改要花钱（加班培训、补物料），改完报督导复
 * 查，复查过线才销项，没过升级一档、期限重新起算，升到严
 * 重还不过的交区域经理盯办。巡店总分挂店长绩效（记在总部
 * 名册里店长本人身上，近 30 天累计封顶），不另起一本绩效
 * 账。门店健康分只在整改逾期这一处出口扣，一张单同一期限
 * 只扣一次、累计封顶；巡店打分本身不扣健康分。卫生陈列这
 * 一项与质量安全中心的食安巡检分工：食安那边已经挂着问题
 * 单的店，卫生项只打分、不另开整改单，逾期也不重复扣健康
 * 分，免得同一件事两头记账。巡店、整改、复查的钱都真扣公
 * 司现金，进大事聚合口径（同其它部门：满线先上会、退居二
 * 线须老板亲手拍板，被拦整笔不动，付款失败撤凭据）。没派
 * 过督导之前只摆名单与排期，不扣钱、不扣分、不落账；巡店
 * 记录与整改单随存档走，写坏的读时清洗。 */
var OPS_PATROL_FREQ = { focus: 14, monthly: 30, normal: 45 };
var OPS_PATROL_DUE_DAYS = { '一般': 7, '严重': 3 };
var OPS_PATROL_FEE = 800;                          /* 督导跑一家店的差旅与餐补 */
var OPS_PATROL_RECHECK_FEE = 500;                  /* 复查一家店的花费 */
var OPS_PATROL_FIX_COST = { '一般': 600, '严重': 1800 };
var OPS_PATROL_PASS = 75;                          /* 单项到这个分算过关 */
var OPS_PATROL_ESC_HEALTH = 2;                     /* 整改逾期一次扣的门店健康分 */
var OPS_PATROL_ESC_HEALTH_CAP = 6;                 /* 一张整改单逾期扣分累计封顶 */
var OPS_PATROL_PERF_CAP_30D = 4;                   /* 店长绩效近 30 天巡店加减封顶 */
var OPS_PATROL_WORKDAYS = 22;                      /* 督导每月能跑店的日子 */
var OPS_PATROL_ITEMS = ['服务', '出品', '卫生陈列', '排班考勤', '现金收银'];
function _opsPatNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _opsPatClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _opsPatDay() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time
        && _opsPatNum(GAME.state.time.day) != null) return Math.floor(GAME.state.time.day);
  } catch (e) {}
  return (typeof gDay === 'number' && isFinite(gDay)) ? Math.floor(gDay) : 214;
}
function _opsPatDate(day) {
  if (typeof fmtDate === 'function') return fmtDate(day);
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _opsPatMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _opsPatEsc(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _opsPatStores() {
  var list = [];
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores
        && Array.isArray(GAME.state.stores.list) && GAME.state.stores.list.length) {
      list = GAME.state.stores.list;
    }
  } catch (e) {}
  if (!list.length) {
    try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) list = BIZ.storesX; } catch (e) {}
  }
  return list.filter(function (s) { return s && s.status !== '已关店'; });
}
function _opsPatStore(id) {
  return _opsPatStores().find(function (s) { return String(s.id) === String(id); }) || null;
}
/* 督导真名单：编制与在岗读运营管理中心岗位表，在岗优先读花
 * 名册现数，名单就是花名册里岗位为运营督导的人，一个不编。 */
function _opsPatSupervisors() {
  var row = ((typeof DEPT_POS !== 'undefined' && DEPT_POS.ops) || [])
    .find(function (p) { return p[0] === '运营督导'; });
  var quota = row ? row[1] : 0;
  var onDuty = row ? row[2] : 0;
  var roster = [];
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
      roster = EMP.filter(function (e) { return e && e.dept === 'ops' && e.slot === '运营督导'; })
        .map(function (e) { return { id: e.id, name: String(e.name || ''), perf: _opsPatNum(e.perf) }; })
        .filter(function (e) { return e.name; });
    }
  } catch (e) {}
  try {
    if (typeof posStaffed === 'function') {
      var n = posStaffed('ops', '运营督导');
      if (_opsPatNum(n) != null) onDuty = Math.max(0, Math.floor(n));
    }
  } catch (e) {}
  if (roster.length) onDuty = roster.length;
  return { quota: quota, onDuty: onDuty, roster: roster };
}
/* 近 30 天投诉读顾客投诉流水真账；流水还没起来时读门店自
 * 己记的数，都没有就按还没投诉算，不编数。 */
function _opsPatComplaints(store, today) {
  var out = { total30: 0, unhandled: 0, dish30: 0, hygiene30: 0 };
  var list = null;
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.customers
        && Array.isArray(GAME.state.customers.complaints)) list = GAME.state.customers.complaints;
  } catch (e) {}
  if (list) {
    list.forEach(function (c) {
      if (!c || String(c.storeId) !== String(store.id)) return;
      var d = _opsPatNum(c.day);
      if (d == null || d > today || d <= today - 30) return;
      out.total30++;
      if (!c.handled) out.unhandled++;
      var kind = String(c.kind || '');
      if (/菜|出餐|口味|凉|咸|淡/.test(kind)) out.dish30++;
      if (/卫生|食安/.test(kind)) out.hygiene30++;
    });
    return out;
  }
  if (_opsPatNum(store.complaints30) != null) out.total30 = Math.max(0, Math.floor(store.complaints30));
  if (_opsPatNum(store.complaintsUnhandled) != null) {
    out.unhandled = Math.max(0, Math.min(out.total30, Math.floor(store.complaintsUnhandled)));
  }
  return out;
}
/* 食安那边挂着没关闭的问题单：卫生项不另开单、逾期不重复
 * 扣健康分，都以这张单为准。 */
function _opsPatQaOpen(storeId) {
  try {
    if (typeof qaState === 'function') {
      return (qaState(false).issues || []).some(function (x) {
        return x && String(x.storeId) === String(storeId) && x.status !== '已关闭';
      });
    }
  } catch (e) {}
  return false;
}
/* 排期档位：评分、投诉、健康分定重点店；营业额大的店每月
 * 查；其余一个半月查一次。依据摆在排期表里，老板看得见。 */
function _opsPatTier(store, comp) {
  var rating = _opsPatNum(store.rating);
  var health = _opsPatNum(store.health);
  var revenue = _opsPatNum(store.revenue) || 0;
  if ((rating != null && rating < 4.2) || comp.total30 >= 5 || comp.unhandled >= 3
      || (health != null && health < 75)) {
    return { key: 'focus', label: '重点店 · 两周一查', freqDays: OPS_PATROL_FREQ.focus };
  }
  if (revenue >= 10000 || (rating != null && rating < 4.5) || comp.total30 >= 2) {
    return { key: 'monthly', label: '每月一查', freqDays: OPS_PATROL_FREQ.monthly };
  }
  return { key: 'normal', label: '一个半月一查', freqDays: OPS_PATROL_FREQ.normal };
}
/* 五项打分：每一项都写清依据的真实数，分数随数据走。 */
function opsPatrolScore(store, day) {
  var today = day == null ? _opsPatDay() : Math.floor(+day);
  var comp = _opsPatComplaints(store, today);
  var rating = _opsPatNum(store.rating);
  var health = _opsPatNum(store.health);
  var hygiene = _opsPatNum(store.hygieneScore) != null ? store.hygieneScore : health;
  var revenue = _opsPatNum(store.revenue) || 0;
  var cust = _opsPatNum(store.todayCust);
  var ratingScore = rating != null ? rating * 20 : (health != null ? health : 80);
  var items = [];
  items.push({ name: '服务',
    score: Math.round(_opsPatClamp(ratingScore - comp.unhandled * 3 - comp.total30, 35, 98)),
    basis: (rating != null ? '顾客评分 ' + rating.toFixed(1) : '还没顾客评分')
      + '，近 30 天投诉 ' + comp.total30 + ' 起、没跟进完的 ' + comp.unhandled + ' 起' });
  items.push({ name: '出品',
    score: Math.round(_opsPatClamp((health != null ? health * 0.5 : 40)
      + (rating != null ? rating * 10 : 40) - comp.dish30 * 2, 35, 98)),
    basis: '门店健康 ' + (health != null ? Math.round(health) : '—') + ' 分，近 30 天出品类投诉 '
      + comp.dish30 + ' 起' });
  items.push({ name: '卫生陈列',
    score: Math.round(_opsPatClamp((hygiene != null ? hygiene : 80) - comp.hygiene30 * 2, 30, 98)),
    basis: '卫生底子 ' + (hygiene != null ? Math.round(hygiene) : '—') + ' 分，近 30 天卫生类投诉 '
      + comp.hygiene30 + ' 起' });
  var shift = null;
  try { if (typeof emp3ShiftCounts === 'function') shift = emp3ShiftCounts(store.id); } catch (e) {}
  if (shift && shift.target > 0) {
    var gapRate = shift.gap / shift.target;
    var imbalance = shift.total > 0 ? Math.abs(shift.early - shift.late) / shift.total : 0;
    items.push({ name: '排班考勤',
      score: Math.round(_opsPatClamp(96 - gapRate * 70 - imbalance * 18, 35, 98)),
      basis: '在岗 ' + shift.total + ' 人、满员 ' + shift.target + ' 人（缺 ' + shift.gap
        + ' 人），早班 ' + shift.early + ' 人、晚班 ' + shift.late + ' 人' });
  } else {
    var staff = _opsPatNum(store.staff);
    var load = (staff && staff > 0 && cust != null) ? cust / staff : null;
    var base = store.mgr ? 86 : 62;
    if (load != null) base -= Math.max(0, load - 22) * 1.5;
    items.push({ name: '排班考勤',
      score: Math.round(_opsPatClamp(base, 35, 95)),
      basis: (store.mgr ? '店长 ' + store.mgr + ' 在岗' : '店长还没登记')
        + (load != null ? '，今天来客 ' + Math.round(cust) + ' 人、在岗 ' + Math.round(staff)
          + ' 人，人均接待约 ' + Math.round(load) + ' 人' : '，排班名单还没登记') });
  }
  var cashierNote = '', cashierCut = 0;
  try {
    var crew = (typeof GAME !== 'undefined' && GAME.state && GAME.state.sim2
      && GAME.state.sim2.emp3 && GAME.state.sim2.emp3.staff)
      ? GAME.state.sim2.emp3.staff[store.id] : null;
    if (Array.isArray(crew) && crew.length) {
      var cashiers = crew.filter(function (e) { return e && e.role === 'cashier'; }).length;
      cashierNote = '，收银岗在岗 ' + cashiers + ' 人';
      if (!cashiers) cashierCut = 25;
    }
  } catch (e) {}
  var ticket = (cust != null && cust > 0 && revenue > 0) ? revenue / cust : null;
  var cashScore = 92 - cashierCut;
  if (revenue > 0 && (cust == null || cust <= 0)) cashScore = 55 - cashierCut;
  else if (ticket != null && (ticket < 25 || ticket > 160)) cashScore -= 18;
  items.push({ name: '现金收银',
    score: Math.round(_opsPatClamp(cashScore, 30, 98)),
    basis: '今日营业额 ' + _opsPatMoney(revenue)
      + (cust != null ? '、来客 ' + Math.round(cust) + ' 人' : '')
      + (ticket != null ? '，人均消费约 ' + _opsPatMoney(ticket) : '，来客数还没记，账对不上')
      + cashierNote });
  var total = Math.round(items.reduce(function (n, i) { return n + i.score; }, 0) / items.length);
  return { total: total, items: items, complaints: comp };
}
/* ---- 台账：只在老板动手时落键，只看排期不落账 ---- */
function _opsPatDefault() { return { v: 1, seq: 0, records: [], fixes: [] }; }
function _opsPatCleanItems(items) {
  var byName = {};
  (Array.isArray(items) ? items : []).forEach(function (it) {
    if (it && typeof it === 'object' && OPS_PATROL_ITEMS.indexOf(it.name) >= 0) byName[it.name] = it;
  });
  return OPS_PATROL_ITEMS.map(function (name) {
    var it = byName[name] || {};
    return { name: name,
      score: Math.round(_opsPatClamp(_opsPatNum(it.score) || 0, 0, 100)),
      basis: typeof it.basis === 'string' ? it.basis.slice(0, 120) : '' };
  });
}
function _opsPatNorm(st) {
  var out = _opsPatDefault();
  if (!st || typeof st !== 'object' || Array.isArray(st)) return out;
  var today = _opsPatDay();
  out.seq = Math.max(0, Math.floor(_opsPatNum(st.seq) || 0));
  /* 编号不回退：seq 至少抬到现有 patrol-/opsfix- 最大号，
   * 免得新单撞号；重复编号只留第一张，催办复查才命中对的。 */
  var bumpSeq = function (id) {
    var m = /-(\d+)$/.exec(id);
    if (m) out.seq = Math.max(out.seq, Math.floor(+m[1]) || 0);
  };
  var seenRec = {}, seenFix = {};
  out.records = (Array.isArray(st.records) ? st.records : [])
    .filter(function (r) {
      if (!(r && typeof r === 'object' && typeof r.id === 'string' && r.id
        && r.storeId != null && _opsPatNum(r.day) != null)) return false;
      var id = r.id.slice(0, 40);
      if (seenRec[id]) return false;
      seenRec[id] = true; bumpSeq(id);
      return true;
    }).slice(0, 200).map(function (r) {
      return { id: r.id.slice(0, 40),
        day: Math.min(today, Math.max(0, Math.floor(r.day))),
        storeId: r.storeId, storeName: String(r.storeName || '门店').slice(0, 60),
        supervisor: String(r.supervisor || '').slice(0, 40),
        total: Math.round(_opsPatClamp(_opsPatNum(r.total) || 0, 0, 100)),
        items: _opsPatCleanItems(r.items),
        mgrName: String(r.mgrName || '').slice(0, 40),
        perfDelta: Math.round(_opsPatClamp(_opsPatNum(r.perfDelta) || 0,
          -OPS_PATROL_PERF_CAP_30D, OPS_PATROL_PERF_CAP_30D)),
        cost: Math.max(0, Math.round(_opsPatNum(r.cost) || 0)) };
    });
  out.fixes = (Array.isArray(st.fixes) ? st.fixes : [])
    .filter(function (x) {
      if (!(x && typeof x === 'object' && typeof x.id === 'string' && x.id
        && x.storeId != null && OPS_PATROL_ITEMS.indexOf(x.item) >= 0
        && ['一般', '严重'].indexOf(x.level) >= 0
        && ['待整改', '整改中', '待复查', '已销项'].indexOf(x.status) >= 0)) return false;
      var id = x.id.slice(0, 40);
      if (seenFix[id]) return false;
      seenFix[id] = true; bumpSeq(id);
      return true;
    }).slice(0, 200).map(function (x) {
      var openDay = Math.min(today, Math.max(0, Math.floor(_opsPatNum(x.openDay) || 0)));
      return { id: x.id.slice(0, 40), storeId: x.storeId,
        storeName: String(x.storeName || '门店').slice(0, 60),
        item: x.item, level: x.level, status: x.status,
        score: Math.round(_opsPatClamp(_opsPatNum(x.score) || 0, 0, 100)),
        basis: typeof x.basis === 'string' ? x.basis.slice(0, 120) : '',
        owner: String(x.owner || '店长').slice(0, 40),
        supervisor: String(x.supervisor || '').slice(0, 40),
        openDay: openDay,
        dueDay: Math.max(openDay, Math.floor(_opsPatNum(x.dueDay) || openDay)),
        fixDueDay: (_opsPatNum(x.fixDueDay) != null && x.fixDueDay >= 0)
          ? Math.floor(x.fixDueDay) : null,
        closedDay: (_opsPatNum(x.closedDay) != null && x.closedDay >= 0)
          ? Math.min(today, Math.floor(x.closedDay)) : null,
        escalated: x.escalated === true,
        escDue: (_opsPatNum(x.escDue) != null && x.escDue >= 0) ? Math.floor(x.escDue) : null,
        escHealth: Math.round(_opsPatClamp(_opsPatNum(x.escHealth) || 0,
          0, OPS_PATROL_ESC_HEALTH_CAP)),
        urgeDay: (_opsPatNum(x.urgeDay) != null && x.urgeDay >= 0)
          ? Math.min(today, Math.floor(x.urgeDay)) : null,
        recheckFails: Math.max(0, Math.floor(_opsPatNum(x.recheckFails) || 0)) };
    });
  return out;
}
function _opsPatHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.opsPatrol && typeof GAME.state.cross.opsPatrol === 'object'
      && !Array.isArray(GAME.state.cross.opsPatrol));
  } catch (e) { return false; }
}
function opsPatrolState(create) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _opsPatDefault();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') {
    if (!create) return _opsPatDefault();
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cur = GAME.state.cross.opsPatrol;
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
    var norm = _opsPatNorm(cur);
    if (create) GAME.state.cross.opsPatrol = norm;
    return norm;
  }
  var fresh = _opsPatDefault();
  if (create) GAME.state.cross.opsPatrol = fresh;
  return fresh;
}
/* 读档后以存档为准：传存档里的巡店台账（或 undefined 表示旧
 * 档没有），坏数据清洗、原型键不进账；不传参只自愈现有台账。 */
function opsPatrolRestore(saved) {
  if (arguments.length === 0) {
    if (_opsPatHasState()) opsPatrolState(true);
    return opsPatrolState(false);
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _opsPatDefault();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.opsPatrol = _opsPatNorm(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.opsPatrol;
  }
  return opsPatrolState(false);
}
function _opsPatFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '李秀英', text, '经营'); } catch (e) {}
}
function _opsPatTask(name, owner, due, extra) {
  try {
    if (typeof seedCross === 'function') seedCross();
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) {
      XTASK.unshift(Object.assign({ name: name, dept: '运营管理中心',
        owner: owner, due: due, pr: 0 }, extra || {}));
    }
  } catch (e) {}
}
/* 巡店的钱真扣公司现金，进大事聚合口径（同其它部门那道门：
 * 满线先上会、退居二线须老板亲手拍板；被拦整笔不动，付款
 * 失败撤凭据，成功销账）。现金不够先说清，不进门。 */
function _opsPatPay(cost, why, opts) {
  var cash = null;
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) {
      cash = _opsPatNum(GAME.state.money.cash);
    }
  } catch (e) {}
  if (cash == null || cash < cost) {
    return { ok: false, reason: 'cash', cost: cost,
      text: '账上现金不够' + why + '（要 ' + _opsPatMoney(cost) + '），先缓一缓，什么都没动。' };
  }
  var gate = null;
  try {
    if (typeof _qaInspectMajorGate === 'function') gate = _qaInspectMajorGate(opts || {}, cost, why);
    else if (typeof governanceMajorExecuteGate === 'function') {
      gate = governanceMajorExecuteGate('invest', cost, opts || {},
        { boardCheck: true, boardConsume: true });
    }
  } catch (e) {
    gate = { ok: false, reason: '老板那边还没核对清楚，这笔钱先放一放，核对完再办。' };
  }
  if (gate && gate.ok === false) {
    if (!gate.text) gate.text = gate.reason;
    gate.cost = cost;
    return gate;
  }
  var spent = false;
  try {
    spent = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.spend === 'function' && GAME.mut.money.spend(cost, why));
  } catch (e) { spent = false; }
  if (!spent) {
    try { if (typeof _qaInspectGateRollback === 'function') _qaInspectGateRollback(opts || {}); } catch (e) {}
    return { ok: false, reason: 'cash', cost: cost,
      text: '账上现金不够' + why + '（要 ' + _opsPatMoney(cost) + '），什么都没动。' };
  }
  try { if (typeof _qaInspectGateCommit === 'function') _qaInspectGateCommit(opts || {}); } catch (e) {}
  return { ok: true, cost: cost };
}
function _opsPatOwnerOf(store) {
  var mgr = store && typeof store.mgr === 'string' ? store.mgr.trim() : '';
  return mgr ? mgr + '（店长）' : '店长';
}
/* 整改逾期懒结算：打开这页或办下一件事时结。期限过了还没开
 * 改、或改完拖着不报复查的，交区域经理盯办并扣门店健康分
 * 一次（单一出口、累计封顶）；食安那边挂着问题单的店不重
 * 复扣。同一张单同一期限只结一次，重复打开不重复扣。 */
function opsPatrolTick(day) {
  var out = { escalated: [] };
  if (!_opsPatHasState()) return out;
  var today = day == null ? _opsPatDay() : Math.floor(+day);
  var st = opsPatrolState(true);
  st.fixes.forEach(function (x) {
    if (x.status === '已销项') return;
    /* 两个阶段各有自己的期限：待整改看 dueDay，待复查看
     * fixDueDay+2；同一期限只升级一次，换了阶段拖过新期限
     * 要再升级（escDue 记的是上次结的那个期限）。 */
    var deadline = x.status === '待复查'
      ? (x.fixDueDay != null ? x.fixDueDay + 2 : null) : x.dueDay;
    var overdue = deadline != null && today > deadline;
    if (!overdue || x.escDue === deadline) return;
    var store = _opsPatStore(x.storeId);
    var qaOpen = _opsPatQaOpen(x.storeId);
    var cut = 0;
    if (!qaOpen && store && _opsPatNum(store.health) != null
        && x.escHealth < OPS_PATROL_ESC_HEALTH_CAP) {
      var before = store.health;
      var after = Math.max(40, before - OPS_PATROL_ESC_HEALTH);
      cut = Math.min(before - after, OPS_PATROL_ESC_HEALTH_CAP - x.escHealth);
      after = before - cut;
      if (cut > 0) {
        var done = false;
        try {
          if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.stores
              && typeof GAME.mut.stores.setHealth === 'function') {
            done = GAME.mut.stores.setHealth(store.id, after) === true;
          }
        } catch (e) {}
        if (!done) store.health = after;
        x.escHealth += cut;
      }
    }
    x.escDue = deadline;
    x.escalated = true;
    var text = x.storeName + '的「' + x.item + '」整改逾期了：限' + _opsPatDate(deadline)
      + '前改完，到今天还没' + (x.status === '待复查' ? '报复查' : '开改')
      + '。运营管理中心已交区域经理盯办，责任人' + x.owner + '要在两天内拿出整改安排'
      + (cut > 0 ? '；这家店的健康分扣了 ' + cut + ' 分（现 ' + Math.round(store.health) + ' 分）'
        : qaOpen ? '；食安那边已经挂着问题单，这次不重复扣健康分' : '') + '。';
    _opsPatFeed(text);
    _opsPatTask(x.storeName + '「' + x.item + '」整改逾期，区域经理盯办',
      (typeof DEPT_VP !== 'undefined' && DEPT_VP.ops) || '李秀英', today + 2,
      { opsPatrolFixId: x.id });
    out.escalated.push({ fixId: x.id, storeName: x.storeName, item: x.item,
      healthCut: cut, qaOpen: qaOpen, text: text });
  });
  return out;
}
function _opsPatFixView(x, today) {
  var overdueDays = x.status === '待整改' ? Math.max(0, today - x.dueDay)
    : x.status === '待复查' && x.fixDueDay != null ? Math.max(0, today - x.fixDueDay - 2) : 0;
  return { id: x.id, storeId: x.storeId, storeName: x.storeName, item: x.item,
    level: x.level, status: x.status, score: x.score, basis: x.basis,
    owner: x.owner, supervisor: x.supervisor,
    openDay: x.openDay, openText: _opsPatDate(x.openDay),
    dueDay: x.dueDay, dueText: _opsPatDate(x.dueDay),
    fixDueDay: x.fixDueDay,
    fixDueText: x.fixDueDay != null ? _opsPatDate(x.fixDueDay) : '',
    overdueDays: overdueDays, escalated: x.escalated,
    fixCost: OPS_PATROL_FIX_COST[x.level] || 0,
    recheckCost: OPS_PATROL_RECHECK_FEE,
    canStart: x.status === '待整改',
    canReport: x.status === '整改中' && x.fixDueDay != null && today >= x.fixDueDay,
    canRecheck: x.status === '待复查' };
}
function opsPatrolInfo() {
  var today = _opsPatDay();
  opsPatrolTick(today);
  var st = opsPatrolState(false);
  var stores = _opsPatStores();
  var sup = _opsPatSupervisors();
  var lastByStore = {}, usedToday = 0, usedNames = {};
  st.records.forEach(function (r) {
    var k = String(r.storeId);
    if (!lastByStore[k] || r.day > lastByStore[k].day) lastByStore[k] = r;
    if (r.day === today) { usedToday++; if (r.supervisor) usedNames[r.supervisor] = true; }
  });
  var openFixByStore = {};
  st.fixes.forEach(function (x) {
    if (x.status !== '已销项') {
      var k = String(x.storeId);
      openFixByStore[k] = (openFixByStore[k] || 0) + 1;
    }
  });
  var monthlyNeed = 0;
  var plan = stores.map(function (s) {
    var comp = _opsPatComplaints(s, today);
    var tier = _opsPatTier(s, comp);
    monthlyNeed += 30 / tier.freqDays;
    var last = lastByStore[String(s.id)] || null;
    var nextDue = last ? last.day + tier.freqDays : today;
    return { storeId: s.id, name: s.name || '门店', city: s.city || '',
      status: s.status || '营业中', mgr: s.mgr || '',
      tier: tier.key, tierLabel: tier.label, freqDays: tier.freqDays,
      revenue: Math.round(_opsPatNum(s.revenue) || 0),
      rating: _opsPatNum(s.rating),
      health: _opsPatNum(s.health) != null ? Math.round(s.health) : null,
      complaints30: comp.total30, unhandled: comp.unhandled,
      lastDay: last ? last.day : null,
      lastText: last ? _opsPatDate(last.day) + '查过（总分 ' + last.total
        + ' 分，督导' + (last.supervisor || '—') + '）' : '还没查过',
      lastScore: last ? last.total : null,
      nextDueDay: nextDue, nextDueText: _opsPatDate(nextDue),
      dueInDays: nextDue - today,
      openFixes: openFixByStore[String(s.id)] || 0,
      qaOpen: _opsPatQaOpen(s.id),
      canDispatch: !(last && last.day === today) };
  }).sort(function (a, b) {
    return (a.dueInDays - b.dueInDays)
      || ((b.tier === 'focus') - (a.tier === 'focus'))
      || (b.revenue - a.revenue);
  });
  var fixes = st.fixes.filter(function (x) { return x.status !== '已销项'; })
    .map(function (x) { return _opsPatFixView(x, today); })
    .sort(function (a, b) { return b.overdueDays - a.overdueDays || a.dueDay - b.dueDay; });
  return { ok: true, day: today, dateText: _opsPatDate(today),
    supervisors: sup.onDuty, supervisorQuota: sup.quota, roster: sup.roster,
    rosterText: sup.roster.length ? sup.roster.map(function (e) { return e.name; }).join('、')
      : '名单还没登记',
    capacityToday: sup.onDuty, usedToday: usedToday,
    leftToday: Math.max(0, sup.onDuty - usedToday),
    patrolFee: OPS_PATROL_FEE, recheckFee: OPS_PATROL_RECHECK_FEE,
    monthlyCapacity: sup.onDuty * OPS_PATROL_WORKDAYS,
    monthlyNeed: Math.round(monthlyNeed * 10) / 10,
    plan: plan, fixes: fixes,
    records: st.records.slice(0, 12),
    dueCount: plan.filter(function (p) { return p.dueInDays <= 0; }).length,
    overdueCount: fixes.filter(function (x) { return x.overdueDays > 0; }).length };
}
/* 派督导去一家店：先看今天还跑不跑得过来、这家今天查没查
 * 过，再付差旅费打分。低分项开整改单（同店同项还没销项的
 * 并到原单，期限只收紧不顺延）；卫生项撞上食安问题单只打
 * 分不开单。总分挂店长绩效，近 30 天累计封顶。被拦（没人
 * 手、现金不够、大事聚合满线没确认）整笔不动、不落账。 */
function opsPatrolDispatch(storeId, opts) {
  if (storeId && typeof storeId === 'object') { opts = storeId; storeId = null; }
  opts = opts || {};
  var store = _opsPatStore(storeId);
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再派督导。' };
  if (store.status === '停业整顿') {
    return { ok: false, reason: 'stopped',
      text: (store.name || '这家店') + '正停业整顿，督导去了也查不了营业现场。等它恢复营业再派。' };
  }
  var today = _opsPatDay();
  opsPatrolTick(today);
  var info = opsPatrolInfo();
  if (info.leftToday <= 0) {
    return { ok: false, reason: 'capacity',
      text: '运营督导在岗 ' + info.supervisors + ' 人，今天已经跑了 ' + info.usedToday
        + ' 家，一人一天一家，今天派不出去了。明天再派，或先给运营管理中心补督导。' };
  }
  var row = info.plan.find(function (p) { return String(p.storeId) === String(storeId); });
  if (row && !row.canDispatch) {
    return { ok: false, reason: 'dup',
      text: (store.name || '这家店') + '今天已经查过了，结果摆在下面，明天再查才有新情况。' };
  }
  var scored = opsPatrolScore(store, today);
  var pay = _opsPatPay(OPS_PATROL_FEE, '派督导巡店', opts);
  if (!pay.ok) return pay;
  var st = opsPatrolState(true);
  var usedNames = {};
  st.records.forEach(function (r) { if (r.day === today && r.supervisor) usedNames[r.supervisor] = true; });
  var sup = _opsPatSupervisors();
  var who = sup.roster.find(function (e) { return !usedNames[e.name]; })
    || sup.roster[0] || null;
  var supervisor = who ? who.name : '运营督导';
  /* 店长绩效：总分定加减，记在名册里店长本人身上，近 30 天
   * 这家店累计封顶；店长不在名册里就只记在巡店单上。 */
  var mgrName = typeof store.mgr === 'string' ? store.mgr.trim() : '';
  var want = scored.total >= 90 ? 2 : scored.total >= 85 ? 1
    : scored.total < 60 ? -3 : scored.total < 70 ? -2 : scored.total < 75 ? -1 : 0;
  var cum30 = st.records.filter(function (r) {
    return String(r.storeId) === String(store.id) && r.day > today - 30 && r.day <= today;
  }).reduce(function (n, r) { return n + r.perfDelta; }, 0);
  var perfDelta = _opsPatClamp(cum30 + want, -OPS_PATROL_PERF_CAP_30D,
    OPS_PATROL_PERF_CAP_30D) - cum30;
  var mgrEmp = null;
  try {
    if (mgrName && typeof EMP !== 'undefined' && Array.isArray(EMP)) {
      mgrEmp = EMP.find(function (e) { return e && e.name === mgrName; }) || null;
    }
  } catch (e) {}
  if (mgrEmp && _opsPatNum(mgrEmp.perf) != null && perfDelta !== 0) {
    var beforePerf = mgrEmp.perf;
    mgrEmp.perf = Math.round(_opsPatClamp(beforePerf + perfDelta, 40, 99));
    perfDelta = mgrEmp.perf - beforePerf;
  } else if (!mgrEmp) {
    perfDelta = 0;
  }
  var rec = { id: 'patrol-' + (++st.seq), day: today, storeId: store.id,
    storeName: store.name || '门店', supervisor: supervisor,
    total: scored.total, items: scored.items, mgrName: mgrName,
    perfDelta: perfDelta, cost: OPS_PATROL_FEE };
  st.records.unshift(rec);
  if (st.records.length > 200) st.records.length = 200;
  var qaOpen = _opsPatQaOpen(store.id);
  var opened = [], skippedHygiene = false;
  scored.items.forEach(function (it) {
    if (it.score >= OPS_PATROL_PASS) return;
    if (it.name === '卫生陈列' && qaOpen) { skippedHygiene = true; return; }
    var level = it.score < 60 ? '严重' : '一般';
    var due = today + OPS_PATROL_DUE_DAYS[level];
    var open = st.fixes.find(function (x) {
      return String(x.storeId) === String(store.id) && x.item === it.name
        && x.status !== '已销项';
    });
    if (open) {
      open.score = it.score;
      open.basis = it.basis;
      open.owner = _opsPatOwnerOf(store);
      open.supervisor = supervisor;
      if (open.status === '待整改') {
        if (level === '严重') open.level = '严重';
        open.dueDay = Math.min(open.dueDay, due);
      }
      opened.push(open);
      return;
    }
    var fix = { id: 'opsfix-' + (++st.seq), storeId: store.id,
      storeName: store.name || '门店', item: it.name, level: level,
      status: '待整改', score: it.score, basis: it.basis,
      owner: _opsPatOwnerOf(store), supervisor: supervisor,
      openDay: today, dueDay: due, fixDueDay: null, closedDay: null,
      escalated: false, escDue: null, escHealth: 0, urgeDay: null,
      recheckFails: 0 };
    st.fixes.unshift(fix);
    opened.push(fix);
    _opsPatTask((store.name || '门店') + '「' + it.name + '」整改（' + level + '）',
      _opsPatOwnerOf(store), due, { opsPatrolFixId: fix.id });
  });
  var lowText = scored.items.filter(function (i) { return i.score < OPS_PATROL_PASS; })
    .map(function (i) { return i.name + ' ' + i.score + ' 分'; }).join('、');
  var text = '督导' + supervisor + '去了' + (store.name || '门店') + '，五项查完总分 '
    + scored.total + ' 分（' + scored.items.map(function (i) {
      return i.name + ' ' + i.score;
    }).join(' · ') + '），差旅花了 ' + _opsPatMoney(OPS_PATROL_FEE) + '。'
    + (opened.length
      ? '低分项（' + lowText + '）已开整改单，责任人' + _opsPatOwnerOf(store)
        + '，一般问题限 7 天、严重问题限 3 天改完，改完督导复查销项。'
      : '五项都过关，不用整改，下次按排期再来。')
    + (skippedHygiene ? '卫生陈列食安那边已经挂着问题单，这次只打分、不另开单，免得两头改。' : '')
    + (perfDelta !== 0
      ? '店长' + mgrName + '的绩效' + (perfDelta > 0 ? '加了 ' + perfDelta : '扣了 ' + (-perfDelta)) + ' 分。'
      : mgrName && !mgrEmp ? '店长' + mgrName + '不在总部名册里，这次总分记在巡店单上。' : '');
  _opsPatFeed(text);
  return { ok: true, cost: OPS_PATROL_FEE, record: rec,
    fixes: opened.map(function (x) { return _opsPatFixView(x, today); }),
    perfDelta: perfDelta, skippedHygiene: skippedHygiene, text: text };
}
/* 按排期派到期店：先重点店、逾期久的，一天最多派督导在岗
 * 的人数；哪家被拦就停在哪家，前面派成的照常算。 */
function opsPatrolDispatchDue(opts) {
  opts = opts || {};
  var info = opsPatrolInfo();
  var due = info.plan.filter(function (p) { return p.dueInDays <= 0 && p.canDispatch; });
  if (!due.length) return { ok: false, reason: 'none', text: '眼下没有到期的店，按排期还没轮到下一轮。' };
  if (info.leftToday <= 0) {
    return { ok: false, reason: 'capacity',
      text: '运营督导在岗 ' + info.supervisors + ' 人，今天已经跑满了，明天再按排期派。' };
  }
  var done = [], blocked = null;
  for (var i = 0; i < due.length && done.length < info.leftToday; i++) {
    /* 每家店一份确认凭据：大事门的确认/凭据不许一家用掉
     * 或一份覆盖多笔，下一家要老板拍板就停下来交回界面。 */
    var r = opsPatrolDispatch(due[i].storeId, Object.assign({}, opts));
    if (!r.ok) { blocked = r; break; }
    done.push(r);
  }
  if (!done.length) return blocked || { ok: false, reason: 'none' };
  var cost = done.reduce(function (n, r) { return n + r.cost; }, 0);
  var out = { ok: !blocked, dispatched: done.length, cost: cost, results: done,
    blocked: blocked,
    text: '按排期派了 ' + done.length + ' 家店的督导巡店，差旅一共花了 '
      + _opsPatMoney(cost) + '。'
      + (blocked ? '下一家没派成：' + (blocked.text || blocked.reason || '') : '') };
  if (blocked && blocked.needFounderConfirm) out.needFounderConfirm = true;
  if (blocked && blocked.reason) out.reason = blocked.reason;
  return out;
}
function _opsPatFindFix(fixId) {
  return opsPatrolState(false).fixes.find(function (x) { return x.id === fixId; }) || null;
}
/* 催整改：还没开改的当场开改（整改费真扣现金、进大事聚合
 * 口径），改完的日子不许拖过整改期限；正在改的催责任人，
 * 一天只催一次；到了改完的日子，催办就是报改完请复查。 */
function opsPatrolUrge(fixId, opts) {
  opts = opts || {};
  var today = _opsPatDay();
  opsPatrolTick(today);
  var peek = _opsPatFindFix(fixId);
  if (!peek) return { ok: false, reason: '没找到这张整改单，先刷新再催。' };
  if (peek.status === '已销项') return { ok: false, reason: '这张整改单已经销项了，不用再催。' };
  if (peek.status === '待整改') {
    var cost = OPS_PATROL_FIX_COST[peek.level] || 0;
    var pay = _opsPatPay(cost, '整改' + peek.storeName + '「' + peek.item + '」', opts);
    if (!pay.ok) return pay;
    var st = opsPatrolState(true);
    var fix = st.fixes.find(function (x) { return x.id === fixId; });
    fix.status = '整改中';
    var span = fix.level === '严重' ? 2 : 4;
    fix.fixDueDay = Math.min(Math.max(fix.dueDay, today + 1), today + span);
    var text = fix.storeName + '「' + fix.item + '」开改了，责任人' + fix.owner
      + '，整改花了 ' + _opsPatMoney(cost) + '（加班培训、补物料），'
      + _opsPatDate(fix.fixDueDay) + '改完报督导复查，复查过线才销项。';
    _opsPatFeed(text);
    return { ok: true, started: true, cost: cost,
      fix: _opsPatFixView(fix, today), text: text };
  }
  if (peek.status === '整改中' && peek.fixDueDay != null && today >= peek.fixDueDay) {
    return opsPatrolReportDone(fixId);
  }
  if (peek.urgeDay === today) {
    return { ok: false, reason: 'urged',
      text: '今天已经催过' + peek.storeName + '「' + peek.item + '」了，责任人'
        + peek.owner + '那边有数，明天再催。' };
  }
  var st2 = opsPatrolState(true);
  var fix2 = st2.fixes.find(function (x) { return x.id === fixId; });
  fix2.urgeDay = today;
  var text2 = '催了' + fix2.storeName + '「' + fix2.item + '」的整改：责任人' + fix2.owner
    + (fix2.status === '待复查' ? '，改已经改完，就等督导复查销项，别拖。'
      : '，' + _opsPatDate(fix2.fixDueDay || fix2.dueDay) + '前要改完，拖过期限要交区域经理盯办并扣健康分。');
  _opsPatFeed(text2);
  _opsPatTask(fix2.storeName + '「' + fix2.item + '」整改催办', fix2.owner,
    fix2.fixDueDay || fix2.dueDay, { opsPatrolFixId: fix2.id });
  return { ok: true, started: false, cost: 0,
    fix: _opsPatFixView(fix2, today), text: text2 };
}
/* 店长报改完：到了改完的日子才能报，报完等督导复查。 */
function opsPatrolReportDone(fixId) {
  var today = _opsPatDay();
  opsPatrolTick(today);
  var peek = _opsPatFindFix(fixId);
  if (!peek) return { ok: false, reason: '没找到这张整改单，先刷新再报。' };
  if (peek.status !== '整改中') {
    return { ok: false, reason: 'status',
      text: '这张整改单现在是' + peek.status + '，还没到报改完这一步。' };
  }
  if (peek.fixDueDay != null && today < peek.fixDueDay) {
    return { ok: false, reason: 'early',
      text: peek.storeName + '「' + peek.item + '」说好' + _opsPatDate(peek.fixDueDay)
        + '改完，培训和物料还没到位，到日子再报改完。' };
  }
  var st = opsPatrolState(true);
  var fix = st.fixes.find(function (x) { return x.id === fixId; });
  fix.status = '待复查';
  var text = fix.storeName + '「' + fix.item + '」报改完了，责任人' + fix.owner
    + '请督导' + (fix.supervisor || '') + '复查，复查过线才销项。';
  _opsPatFeed(text);
  return { ok: true, cost: 0, fix: _opsPatFixView(fix, today), text: text };
}
/* 复查销项：督导再跑一趟（复查费真扣现金、进大事聚合口
 * 径），按门店当下的真实数据重打这一项。过线销项；没过升
 * 级一档、期限重新起算，升到严重还不过的交区域经理盯办。
 * 复查本身不扣健康分，逾期才扣。 */
function opsPatrolRecheck(fixId, opts) {
  opts = opts || {};
  var today = _opsPatDay();
  opsPatrolTick(today);
  var peek = _opsPatFindFix(fixId);
  if (!peek) return { ok: false, reason: '没找到这张整改单，先刷新再复查。' };
  if (peek.status !== '待复查') {
    return { ok: false, reason: 'status',
      text: '这张整改单现在是' + peek.status + '，还没到复查这一步，复查费一分没花。' };
  }
  var store = _opsPatStore(peek.storeId);
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再复查。' };
  var scored = opsPatrolScore(store, today);
  var item = scored.items.find(function (i) { return i.name === peek.item; });
  var pay = _opsPatPay(OPS_PATROL_RECHECK_FEE, '督导复查' + peek.storeName, opts);
  if (!pay.ok) return pay;
  var st = opsPatrolState(true);
  var fix = st.fixes.find(function (x) { return x.id === fixId; });
  fix.score = item.score;
  fix.basis = item.basis;
  if (item.score >= OPS_PATROL_PASS) {
    fix.status = '已销项';
    fix.closedDay = today;
    var text = fix.storeName + '「' + fix.item + '」复查过线（' + item.score
      + ' 分），整改单销项，责任人' + fix.owner + '这一关过了。';
    _opsPatFeed(text);
    try {
      if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) {
        XTASK.forEach(function (t) { if (t && t.opsPatrolFixId === fix.id) t.pr = 100; });
      }
    } catch (e) {}
    return { ok: true, passed: true, score: item.score, cost: OPS_PATROL_RECHECK_FEE,
      fix: _opsPatFixView(fix, today), text: text };
  }
  var levelBefore = fix.level;
  fix.level = '严重';
  fix.status = '待整改';
  fix.recheckFails++;
  fix.dueDay = today + OPS_PATROL_DUE_DAYS['严重'];
  fix.fixDueDay = null;
  fix.escDue = null;
  fix.escalated = true;
  var text2 = fix.storeName + '「' + fix.item + '」复查没过（' + item.score + ' 分，'
    + item.basis + '），问题从' + levelBefore + '升级为严重，责任人' + fix.owner
    + '，限' + _opsPatDate(fix.dueDay) + '前再改一轮，区域经理一并盯办。';
  _opsPatFeed(text2);
  _opsPatTask(fix.storeName + '「' + fix.item + '」复查没过，升级整改',
    (typeof DEPT_VP !== 'undefined' && DEPT_VP.ops) || '李秀英', fix.dueDay,
    { opsPatrolFixId: fix.id });
  return { ok: true, passed: false, score: item.score, cost: OPS_PATROL_RECHECK_FEE,
    upgraded: levelBefore !== '严重', levelBefore: levelBefore, level: fix.level,
    fix: _opsPatFixView(fix, today), text: text2 };
}
function opsPatrolHTML(info) {
  info = info && info.ok ? info : opsPatrolInfo();
  var planRows = info.plan.map(function (p) {
    var pill = p.tier === 'focus' ? '<span class="pill warn">' + p.tierLabel + '</span>'
      : p.tier === 'monthly' ? '<span class="pill mid">' + p.tierLabel + '</span>'
      : '<span class="pill">' + p.tierLabel + '</span>';
    var due = p.dueInDays < 0
      ? '<b style="color:#FF9D9D">排期逾期 ' + (-p.dueInDays) + ' 天，该查了</b>'
      : p.dueInDays === 0 ? '<b style="color:#F5C86B">今天到期</b>'
      : '下次' + p.nextDueText + '查';
    return '<div class="kvR"><span><b>' + _opsPatEsc(p.name) + '</b> ' + pill
      + '<br><small style="color:var(--mut)">今日营业额 ' + _opsPatMoney(p.revenue)
      + ' · 顾客评分 ' + (p.rating != null ? p.rating.toFixed(1) : '—')
      + ' · 近 30 天投诉 ' + p.complaints30 + ' 起'
      + (p.openFixes ? ' · 挂着 ' + p.openFixes + ' 张整改单' : '')
      + (p.qaOpen ? ' · 食安问题单整改中' : '')
      + ' · ' + _opsPatEsc(p.lastText) + ' · ' + due + '</small></span>'
      + (p.canDispatch && info.leftToday > 0 && p.status !== '停业整顿'
        ? '<button class="actBtn" data-opspat="dispatch:' + _opsPatEsc(p.storeId)
          + '">派督导 ' + _opsPatMoney(info.patrolFee) + '</button>'
        : '<span style="color:var(--mut);font-size:12px;font-weight:800">'
          + (p.status === '停业整顿' ? '停业整顿中'
            : p.canDispatch ? '今天督导跑满了' : '今天查过了') + '</span>')
      + '</div>';
  }).join('');
  var fixRows = info.fixes.length ? info.fixes.map(function (x) {
    var btns = '';
    if (x.canStart) {
      btns += '<button class="actBtn red" data-opspat="urge:' + _opsPatEsc(x.id)
        + '">催整改 · 开改 ' + _opsPatMoney(x.fixCost) + '</button>';
    } else if (x.canReport) {
      btns += '<button class="actBtn" data-opspat="report:' + _opsPatEsc(x.id)
        + '">报改完请复查</button>';
    } else if (x.status === '整改中') {
      btns += '<button class="actBtn blue" data-opspat="urge:' + _opsPatEsc(x.id) + '">催整改</button>';
    }
    if (x.canRecheck) {
      btns += '<button class="actBtn" data-opspat="recheck:' + _opsPatEsc(x.id)
        + '">复查销项 ' + _opsPatMoney(x.recheckCost) + '</button>';
    }
    return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>'
      + _opsPatEsc(x.storeName) + ' · ' + _opsPatEsc(x.item) + ' ' + x.score + ' 分</span>'
      + '<span class="pill' + (x.level === '严重' ? ' warn' : ' mid') + '">' + x.level + '问题</span>'
      + '<span class="pill mid">' + x.status + '</span>'
      + '<span style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap">' + btns + '</span></div>'
      + '<div class="rc">' + _opsPatEsc(x.basis) + '。责任人' + _opsPatEsc(x.owner)
      + '，督导' + _opsPatEsc(x.supervisor || '—') + _opsPatDate(x.openDay) + '开的单，限'
      + x.dueText + '前改完'
      + (x.status === '整改中' && x.fixDueText ? '，说好' + x.fixDueText + '改完报复查' : '')
      + (x.status === '待复查' ? '，已报改完，就等督导复查' : '')
      + '。'
      + (x.overdueDays > 0
        ? '<b style="color:#FF9D9D">已逾期 ' + x.overdueDays + ' 天'
          + (x.escalated ? '，已交区域经理盯办' : '') + '。</b>'
        : '')
      + '</div></div>';
  }).join('')
    : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有待整改的单子。派督导巡店，低分项会在这里限期整改、复查销项。</div>';
  var recRows = info.records.length ? info.records.slice(0, 6).map(function (r) {
    return '<div class="kvR"><span>' + _opsPatEsc(r.storeName) + ' · 督导'
      + _opsPatEsc(r.supervisor) + ' · ' + _opsPatDate(r.day) + '查过</span><b>总分 '
      + r.total + ' 分'
      + (r.perfDelta ? ' · 店长绩效' + (r.perfDelta > 0 ? ' +' : ' ') + r.perfDelta : '')
      + '</b></div>';
  }).join('') : '';
  return '<h4>督导巡店</h4>'
    + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">'
    + info.dateText + ' · 李秀英排的班：运营督导编制 ' + info.supervisorQuota
    + ' 人、在岗 ' + info.supervisors + ' 人（' + _opsPatEsc(info.rosterText)
    + '），一人一天跑一家，今天已跑 ' + info.usedToday + ' 家、还能派 '
    + info.leftToday + ' 家；一个月能跑约 ' + info.monthlyCapacity
    + ' 家，排期每月要跑约 ' + info.monthlyNeed + ' 家'
    + (info.monthlyCapacity >= info.monthlyNeed ? '，排得过来。' : '，排不过来，得补督导或先紧着重点店。')
    + '评分低、投诉多的重点店两周一查，营业额大的店每月一查，其余店一个半月一查。'
    + '到店查服务、出品、卫生陈列、排班考勤、现金收银五项，低分项开整改单落店长，'
    + '一般问题限 7 天、严重问题限 3 天改完，改完复查过线才销项；'
    + '逾期交区域经理盯办并扣门店健康分，卫生项食安那边挂着单的只打分、不重复扣。</div>'
    + (info.dueCount > 0 && info.leftToday > 0
      ? '<div style="margin-bottom:8px"><button class="actBtn" data-opspat="dispatchDue">按排期派到期店（'
        + info.dueCount + ' 家到期，今天最多派 ' + info.leftToday + ' 家）</button></div>'
      : '')
    + planRows
    + '<h4 style="margin-top:14px">待整改清单'
    + (info.overdueCount ? '（' + info.overdueCount + ' 张已逾期）' : '') + '</h4>'
    + fixRows
    + (recRows ? '<h4 style="margin-top:14px">最近巡店</h4>' + recRows : '')
    + '<div id="opsPatrolMsg" style="font-size:12.5px;font-weight:800;margin-top:10px"></div>';
}
function opsPatrolBind(el, redraw) {
  if (!el || typeof el.querySelectorAll !== 'function') return;
  var msg = function (r) {
    var m = el.querySelector('#opsPatrolMsg');
    if (m && r) m.textContent = (r.ok ? '✔ ' : '') + (r.text || r.reason || '');
    return !!(r && r.ok);
  };
  var ask = function (text) {
    try {
      if (typeof window !== 'undefined' && window
          && typeof window.confirm === 'function') return !!window.confirm(text);
    } catch (e) {}
    return false;
  };
  var retry = function (fn) {
    var r = fn(null);
    if (r && !r.ok && r.needFounderConfirm && ask(r.reason)) {
      r = fn({ founderConfirmed: true });
    }
    return r;
  };
  el.querySelectorAll('[data-opspat]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.dataset.opspat || '').split(':');
      var act = parts[0], id = parts.slice(1).join(':');
      var r = null;
      if (act === 'dispatch') r = retry(function (o) { return opsPatrolDispatch(id, o); });
      else if (act === 'dispatchDue') r = retry(function (o) { return opsPatrolDispatchDue(o); });
      else if (act === 'urge') r = retry(function (o) { return opsPatrolUrge(id, o); });
      else if (act === 'report') r = opsPatrolReportDone(id);
      else if (act === 'recheck') r = retry(function (o) { return opsPatrolRecheck(id, o); });
      if (msg(r) && typeof redraw === 'function') redraw();
    });
  });
}
/* 运营管理中心工作台首页摆这张卡：督导真名单、排期、各店
 * 上次总分、待整改与逾期提醒都在眼前，派督导、催整改、报
 * 改完、复查销项都能亲手办。 */
function wbOpsPatrolCard(el, d) {
  if (!d || d.id !== 'ops') return;
  var card = document.createElement('div');
  card.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px" id="opsPatrolCard"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#opsPatrolCard');
  var draw = function () {
    box.innerHTML = opsPatrolHTML();
    opsPatrolBind(box, draw);
  };
  draw();
}
