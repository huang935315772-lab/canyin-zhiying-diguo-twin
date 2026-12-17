/* ================= 企业项目管理系统 v2 · 立项—任务—甘特—费用—变更—验收—结项 ================= */
const DEPT_COLOR = { ceo: '#E8890C', ops: '#53B7F5', scm: '#7BC98F', mkt: '#FF6B9D', fin: '#F5C86B', hr: '#C792EA', it: '#4ECDC4', exp: '#FF9D9D', qa: '#FFD166', law: '#A8B8C8', aud: '#E8890C', str: '#53B7F5', cs: '#7BC98F' };
const PROJ_TYPES = [
  { type: '新开门店', dept: '拓展建设中心', budget: 116000, unit: '店' },
  { type: '门店装修', dept: '拓展建设中心', budget: 320000, unit: '' },
  { type: '设备采购', dept: '信息技术中心', budget: 86000, unit: '' },
  { type: '系统开发', dept: '信息技术中心', budget: 280000, unit: '' },
  { type: '品牌活动', dept: '品牌营销中心', budget: 86000, unit: '' },
  { type: '组织改革', dept: 'CEO 办公室', budget: 120000, unit: '' },
  { type: '菜品研发', dept: '运营管理中心', budget: 31000, unit: '' },
  { type: '尽职调查', dept: '财务管理中心', budget: 80000, unit: '' },
];
const PROJ_TEMPLATES = {
  '尽职调查': [
    ['租约与证照核查', '法务合规中心', 5, 0], ['账目核对', '财务管理中心', 5, 0],
    ['后厨与食安检查', '质量安全中心', 4, 0], ['员工与欠薪核查', '人力资源中心', 5, 0],
  ],
  '新开门店': [
    ['选址评分与商圈分析', '拓展建设中心', 3, 0], ['租赁谈判与合同签署', '拓展建设中心', 4, 3], ['投资预算审核', '财务管理中心', 2, 2],
    ['施工建设与装修', '拓展建设中心', 12, 7], ['设备采购与安装', '供应链中心', 5, 10], ['首批原料配送', '供应链中心', 2, 17],
    ['招聘店长与员工', '人力资源中心', 10, 5], ['员工培训', '人力资源中心', 5, 15], ['开业筹备与验收', '运营管理中心', 3, 19], ['食品安全检查', '质量安全中心', 2, 20],
  ],
  '门店装修': [
    ['装修设计方案', '拓展建设中心', 5, 0], ['工程招标', '拓展建设中心', 4, 5], ['预算审核与付款', '财务管理中心', 3, 4],
    ['材料采购', '供应链中心', 6, 7], ['施工', '拓展建设中心', 20, 9], ['验收交付', '运营管理中心', 3, 29],
  ],
  '设备采购': [
    ['需求确认', '业务部门', 2, 0], ['供应商比价', '供应链中心', 3, 2], ['采购审批', '财务管理中心', 2, 3],
    ['下单与到货', '供应链中心', 7, 5], ['安装调试', '信息技术中心', 3, 12], ['验收', '运营管理中心', 2, 15],
  ],
  '系统开发': [
    ['需求分析', '信息技术中心', 7, 0], ['系统设计', '信息技术中心', 5, 7], ['开发', '信息技术中心', 20, 12],
    ['测试', '信息技术中心', 7, 32], ['预算审核', '财务管理中心', 2, 5], ['上线与培训', '运营管理中心', 4, 39],
  ],
  '品牌活动': [
    ['活动策划', '品牌营销中心', 5, 0], ['预算审批', '财务管理中心', 2, 3], ['物料设计制作', '品牌营销中心', 7, 5],
    ['渠道投放', '品牌营销中心', 10, 10], ['门店执行', '运营管理中心', 10, 10], ['效果复盘', '战略数据中心', 3, 20],
  ],
  '组织改革': [
    ['改革方案制定', 'CEO 办公室', 10, 0], ['编制调整', '人力资源中心', 8, 8], ['预算测算', '财务管理中心', 4, 6],
    ['全员宣贯', '人力资源中心', 5, 16], ['落地执行', '运营管理中心', 15, 18],
  ],
  '菜品研发': [
    ['配方调试', '运营管理中心', 4, 0], ['成本核算', '财务管理中心', 2, 3],
    ['食安送审', '质量安全中心', 2, 5], ['试卖准备', '运营管理中心', 2, 7],
  ],
};
let projSeq = 0, curProjId = null, projTab = 0; /* XPROJ2 已迁入 GAME.state.projects（store.js 代理） */
function projPr(p) { return p.tasks.length ? Math.round(p.tasks.reduce((n, t) => n + t.pr, 0) / p.tasks.length) : 0; }
function projSpent(p) { return p.expenses.reduce((n, e) => n + (e.status === '已付款' ? e.amount : 0), 0); }
function mkTasks(type, start, deptOverride) {
  return (PROJ_TEMPLATES[type] || PROJ_TEMPLATES['新开门店']).map(t => {
    const dn = t[1] === '业务部门' ? (deptOverride || '运营管理中心') : t[1];
    const d = deptByName(dn);
    return { name: t[0], dept: dn, owner: leadName(d), start: start + t[3], end: start + t[3] + t[2], pr: 0 };
  });
}
function projMembers(tasks, dept) {
  const ds = [...new Set(tasks.map(t => t.dept))];
  return ds.map(dn => leadName(deptByName(dn))).filter(Boolean);
}
function seedProj() {
  if (XPROJ2) return;
  seedCross();
  const typeMap = { '新店建设': '新开门店', '系统开发': '系统开发', '品牌活动': '品牌活动', '组织改革': '组织改革' };
  XPROJ2 = XPROJ.map(x => {
    const type = typeMap[x.type] || x.type;
    const start = gDay - 5;
    const tasks = mkTasks(type, start);
    tasks.forEach(t => { if (t.end <= gDay) t.pr = 100; else if (t.start <= gDay) t.pr = 50; });
    const p = { id: ++projSeq, name: x.name, type, dept: x.dept, pm: x.lead, members: projMembers(tasks, x.dept), budget: x.bud * 10000, start, due: x.due, status: x.st === '已完成' ? '已验收' : x.st, tasks, expenses: [], changes: [], summary: '' };
    if (p.status === '已验收') p.tasks.forEach(t => t.pr = 100);
    return p;
  });
  const p0 = XPROJ2[0];
  if (p0) {
    p0.expenses = [
      { id: 1, name: '装修设计费', dept: '拓展建设中心', amount: 180000, day: gDay - 3, status: '已付款' },
      { id: 2, name: '材料预付款', dept: '供应链中心', amount: 450000, day: gDay - 1, status: '已付款' },
    ];
  }
  const p1 = XPROJ2.find(p => p.name === '国庆营销活动');
  if (p1) p1.changes = [{ id: 1, title: '追加投放预算 ¥50,000', kind: '预算', amount: 50000, days: 0, reason: '国庆档流量超预期，需加大抖音本地推', status: '已批准', apprId: null }];
}
function liveProj(plan) {
  let off = 0;
  const tasks = plan.stages.map(s => {
    const t = { name: s.name, dept: deptById(s.dept).name, owner: leadName(deptById(s.dept)), start: plan.createdDay + off, end: plan.createdDay + off + Math.ceil(s.effDays), pr: s.status === 'done' ? 100 : s.status === 'active' ? Math.round((1 - s.remain / s.effDays) * 100) : 0 };
    off += Math.ceil(s.effDays);
    return t;
  });
  return { id: 'live-' + plan.id, live: plan.id, name: plan.city + ' ' + plan.count + ' 家新店建设', type: '新开门店', dept: '拓展建设中心', pm: leadName(deptByName('拓展建设中心')), members: [...new Set(tasks.map(t => t.owner))], budget: plan.cost, start: plan.createdDay, due: plan.createdDay + 23, status: plan.status === 'done' ? '已验收' : '进行中', tasks, expenses: [], changes: [], summary: '' };
}
function projAll() {
  seedProj();
  const live = PLANS.filter(p => p.status !== 'cancelled').map(liveProj);
  return [...live, ...XPROJ2];
}
function findProj(id) {
  if (typeof id === 'string' && id.indexOf('live-') === 0) return liveProj(PLANS.find(p => p.id === +id.slice(5)));
  return XPROJ2.find(p => p.id === +id);
}
function taskStatus(t) { return t.pr >= 100 ? '<span class="pill">已完成</span>' : t.end < gDay ? '<span class="pill warn">延期 ' + (gDay - t.end) + ' 天</span>' : t.pr > 0 ? '<span class="pill mid">进行中</span>' : '<span class="pill" style="opacity:.6">未开始</span>'; }
function ganttHTML(p) {
  const rs = Math.min(...p.tasks.map(t => t.start)), re = Math.max(...p.tasks.map(t => t.end));
  const span = Math.max(1, re - rs);
  const pct = d => ((d - rs) / span * 100).toFixed(1);
  const todayPct = gDay >= rs && gDay <= re ? pct(gDay) : null;
  const ticks = [];
  for (let d = rs; d <= re; d += 5) ticks.push('<span style="left:' + pct(d) + '%">' + fmtDateShort(d) + '</span>');
  return '<div class="gantt"><div class="gHead"><div class="gName">任务</div><div class="gBar" style="position:relative;height:18px">' + ticks.join('') + (todayPct !== null ? '<i class="gToday" style="left:' + todayPct + '%" title="今天 ' + fmtDate(gDay) + '"></i>' : '') + '</div></div>' +
    p.tasks.map(t => {
      const dc = DEPT_COLOR[(deptByName(t.dept) || {}).id] || '#53B7F5';
      return '<div class="gRow"><div class="gName" title="' + t.dept + ' · ' + t.owner + '">' + t.name + '<small>' + t.dept.replace('管理中心', '中心') + ' · ' + t.owner + '</small></div><div class="gBar"><div class="gTask" style="left:' + pct(t.start) + '%;width:' + Math.max(2, pct(t.end) - pct(t.start)) + '%;background:' + dc + '33;border-color:' + dc + '"><i style="width:' + t.pr + '%;background:' + dc + '"></i><span>' + fmtDateShort(t.start) + '–' + fmtDateShort(t.end) + ' · ' + t.pr + '%</span></div>' + (todayPct !== null ? '<i class="gToday" style="left:' + todayPct + '%"></i>' : '') + '</div></div>';
    }).join('') + '</div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">金色竖线为今天（' + fmtDate(gDay) + '）· 颜色区分负责部门 · 条内填充为任务进度</div>';
}
function crossProj(B) {
  seedProj();
  const rows = projAll();
  const doing = rows.filter(p => p.status === '进行中').length, doneN = rows.filter(p => ['已验收', '已结项'].includes(p.status)).length;
  const totBud = rows.reduce((n, p) => n + p.budget, 0), totSpent = rows.reduce((n, p) => n + projSpent(p), 0);
  B.innerHTML = '<div class="kpiRow">' + [['在管项目', rows.length + ' 个'], ['进行中', doing + ' 个'], ['已验收 / 已结项', doneN + ' 个'], ['项目总预算', fmt(totBud)], ['已花费用', fmt(totSpent)]].map(k => '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:19px">' + k[1] + '</div></div>').join('') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>项目立项</h4><div class="formGrid"><div><label>项目类型</label><select id="npType">' + PROJ_TYPES.map(t => '<option>' + t.type + '</option>').join('') + '</select></div><div><label>项目名称</label><input id="npName" placeholder="如：深圳海岸城 2 店建设"></div><div><label>门店数（仅新开门店）</label><input id="npCnt" type="number" value="1" min="1" max="20"></div><div><label>负责部门 / 负责人 / 预算</label><input id="npInfo" value="" disabled></div></div>' +
    '<div style="display:flex;gap:10px;align-items:center"><button class="actBtn" id="npAdd">立项</button><span style="font-size:12px;color:var(--mut);font-weight:700">立项即按类型自动生成任务拆分（跨部门成员自动关联）与时间计划，甘特图自动生成。</span></div></div>' +
    plCard('项目列表', [{ t: '项目' }, { t: '类型' }, { t: '负责部门' }, { t: '负责人' }, { t: '进度', r: 1 }, { t: '预算执行', r: 1 }, { t: '状态' }, { t: '截止', r: 1 }, { t: '' }], rows.map(p => [p.name + (p.live ? ' <span class="pill" style="margin-left:4px">扩张计划</span>' : ''), p.type, p.dept, p.pm, '<span style="display:inline-block;width:70px"><span class="bar2"><i style="width:' + projPr(p) + '%"></i></span></span> ' + projPr(p) + '%', fmt(projSpent(p)) + ' / ' + fmt(p.budget), p.status === '已结项' ? '<span class="pill">已结项</span>' : p.status === '已验收' ? '<span class="pill">已验收</span>' : '<span class="pill mid">进行中</span>', fmtDate(p.due), '<button class="actBtn" data-open="' + p.id + '">进入项目</button>']));
  const updInfo = () => { const t = PROJ_TYPES.find(x => x.type === $('#npType').value); const cnt = t.type === '新开门店' ? Math.max(1, +$('#npCnt').value || 1) : 1; $('#npInfo').value = t.dept + ' / ' + leadName(deptByName(t.dept)) + ' / ' + fmt(t.budget * cnt); };
  $('#npType').addEventListener('change', updInfo); $('#npCnt').addEventListener('input', updInfo); updInfo();
  $('#npAdd').addEventListener('click', () => {
    const type = $('#npType').value, name = $('#npName').value.trim();
    if (!name) { toastMsg('请填写项目名称。'); return; }
    const t = PROJ_TYPES.find(x => x.type === type);
    const cnt = type === '新开门店' ? Math.max(1, +$('#npCnt').value || 1) : 1;
    const tasks = mkTasks(type, gDay, t.dept);
    const p = { id: ++projSeq, name, type, dept: t.dept, pm: leadName(deptByName(t.dept)), members: projMembers(tasks, t.dept), budget: t.budget * cnt, start: gDay, due: gDay + Math.max(...tasks.map(x => x.end - gDay)), status: '进行中', tasks, expenses: [], changes: [], summary: '' };
    XPROJ2.unshift(p);
    toastMsg('✔ 项目「' + name + '」已立项 · ' + tasks.length + ' 个任务 · ' + p.members.length + ' 个部门协同 · 预算 ' + fmt(p.budget) + '。');
    crossProj(B);
  });
  B.querySelectorAll('[data-open]').forEach(b => b.addEventListener('click', () => { curProjId = b.dataset.open; projTab = 0; renderProjDetail(B); }));
}
function renderProjDetail(B) {
  const p = findProj(curProjId);
  if (!p) { crossProj(B); return; }
  seedProj();
  if (typeof APPR !== 'undefined' && APPR) p.changes.forEach(c => { if (c.apprId) { const ap = APPR.find(x => x.id === c.apprId); if (ap) { if (ap.status === '已驳回') c.status = '已驳回'; else if (['已付款', '已执行'].includes(ap.status)) c.status = '已批准'; } } });
  const pr = projPr(p), spent = projSpent(p);
  const tabs = ['任务与甘特', '费用管理', '变更管理', '验收与结项'];
  let body = '';
  if (projTab === 0) {
    body = '<div class="miniCard glass" style="margin-bottom:12px"><h4>任务拆分 · ' + p.tasks.length + ' 个任务 · 整体进度 ' + pr + '%</h4><table class="pl"><tr><th>任务</th><th>负责部门</th><th>负责人</th><th class="r">计划</th><th class="r">进度</th><th>状态</th><th></th></tr>' +
      p.tasks.map((t, i) => '<tr><td>' + t.name + '</td><td>' + t.dept + '</td><td>' + t.owner + '</td><td class="r">' + fmtDateShort(t.start) + '–' + fmtDateShort(t.end) + '</td><td class="r"><span style="display:inline-block;width:60px"><span class="bar2"><i style="width:' + t.pr + '%"></i></span></span> ' + t.pr + '%</td><td>' + taskStatus(t) + '</td><td>' + (p.live ? '' : t.pr < 100 ? '<button class="actBtn" data-tp="' + i + '">推进 +25%</button><button class="actBtn" data-td="' + i + '" style="margin-left:5px">完成</button>' : '') + '</td></tr>').join('') + '</table></div>' +
      '<div class="miniCard glass"><h4>甘特图 · ' + fmtDateShort(p.start) + ' → ' + fmtDateShort(p.due) + '</h4>' + ganttHTML(p) + '</div>';
  } else if (projTab === 1) {
    body = kvCard('费用总览', [['项目预算', fmt(p.budget)], ['已花费用', fmt(spent)], ['剩余预算', fmt(p.budget - spent)], ['预算执行率', Math.round(spent / p.budget * 100) + '%']]) +
      (spent > p.budget ? '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-bottom:10px">⚠ 已超预算 ' + fmt(spent - p.budget) + '，请发起变更申请追加预算。</div>' : '') +
      '<div class="miniCard glass" style="margin-bottom:12px"><h4>新增费用</h4><div class="formGrid"><div><label>费用事项</label><input id="exName" placeholder="如：首批原料采购"></div><div><label>金额（¥）</label><input id="exAmt" type="number" value="20000" min="0"></div><div><label>经办部门</label><select id="exDept">' + DEPTS.map(d => '<option>' + d.name + '</option>').join('') + '</select></div><div><label>&nbsp;</label><button class="actBtn" id="exAdd">记账</button></div></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">≥¥50,000 的费用自动生成付款申请进入审批中心，审批通过并执行付款后才计入已花费用；小额费用直接记账并扣现金。</div></div>' +
      plCard('费用明细', [{ t: '事项' }, { t: '经办部门' }, { t: '金额', r: 1 }, { t: '日期' }, { t: '状态' }], p.expenses.length ? p.expenses.map(e => [e.name, e.dept, fmt(e.amount), fmtDate(e.day), e.status === '已付款' ? '<span style="color:#7BC98F">已付款</span>' : '<span class="pill mid">待审批付款</span>']) : [['—', '—', '—', '—', '暂无费用记录']]);
  } else if (projTab === 2) {
    body = '<div class="miniCard glass" style="margin-bottom:12px"><h4>发起变更</h4><div class="formGrid"><div><label>变更内容</label><input id="chTitle" placeholder="如：追加装修预算"></div><div><label>变更类型</label><select id="chKind"><option>预算</option><option>时间</option><option>范围</option></select></div><div><label>追加金额（¥，仅预算）</label><input id="chAmt" type="number" value="50000" min="0"></div><div><label>延期天数（仅时间）</label><input id="chDays" type="number" value="5" min="0"></div><div><label>变更原因</label><input id="chWhy" placeholder="如：材料涨价"></div><div><label>&nbsp;</label><button class="actBtn" id="chAdd">提交变更</button></div></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">预算变更 ≥¥50,000 进入审批中心走预算申请流程，批准并执行后自动生效；小额变更由项目负责人直接审批。</div></div>' +
      plCard('变更记录', [{ t: '变更' }, { t: '类型' }, { t: '影响' }, { t: '原因' }, { t: '状态' }, { t: '' }], p.changes.length ? p.changes.map(c => [c.title, c.kind, c.kind === '预算' ? '+' + fmt(c.amount) : c.kind === '时间' ? '+' + c.days + ' 天' : '范围调整', c.reason, c.status === '已批准' ? '<span class="pill">已批准</span>' : c.status === '已驳回' ? '<span class="pill warn">已驳回</span>' : '<span class="pill mid">待审批</span>', c.status === '待审批' && !c.apprId ? '<button class="actBtn" data-chok="' + c.id + '">批准</button><button class="actBtn red" data-chno="' + c.id + '" style="margin-left:5px">驳回</button>' : c.apprId ? '<button class="actBtn" data-chgo="' + c.apprId + '">查看审批</button>' : '']) : [['—', '—', '—', '—', '暂无变更记录', '']]);
  } else {
    const done = p.tasks.filter(t => t.pr >= 100).length;
    const allDone = done === p.tasks.length;
    const over = Math.max(0, gDay - p.due);
    body = kvCard('验收条件', [['任务完成', done + ' / ' + p.tasks.length], ['预算执行率', Math.round(spent / p.budget * 100) + '%'], ['计划周期', (p.due - p.start) + ' 天'], ['实际用时', (gDay - p.start) + ' 天' + (over ? ' · 延期 ' + over + ' 天' : ' · 按期')]]) +
      (allDone && p.status === '进行中' ? '<button class="actBtn" id="accBtn" style="margin-bottom:12px">验收通过</button>' : p.status === '已验收' ? '<div style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-bottom:10px">✔ 已验收通过 · 可生成结项报告并归档。</div>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:800;margin-bottom:10px">任务全部完成后方可验收（当前 ' + done + '/' + p.tasks.length + '）。</div>') +
      '<div class="miniCard glass"><h4>结项报告</h4>' + (p.status === '已验收' || p.status === '已结项' ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.9">项目「' + p.name + '」于' + fmtDate(p.start) + '立项，' + fmtDate(gDay) + '验收，实际用时 ' + (gDay - p.start) + ' 天（计划 ' + (p.due - p.start) + ' 天' + (over ? '，延期 ' + over + ' 天' : '，按期完成') + '）。预算 ' + fmt(p.budget) + '，实际花费 ' + fmt(spent) + '，执行率 ' + Math.round(spent / p.budget * 100) + '%。任务 ' + done + '/' + p.tasks.length + ' 全部完成，变更 ' + p.changes.length + ' 次。结论：项目目标达成，' + (spent > p.budget ? '费用超支需复盘' : '费用控制良好') + '。</div><textarea id="sumTx" placeholder="补充经验教训…" style="width:100%;min-height:56px;margin-top:8px">' + (p.summary || '') + '</textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="actBtn" id="sumSave">保存总结</button>' + (p.status === '已验收' ? '<button class="actBtn" id="closeBtn">归档结项</button>' : '<span class="pill">已结项</span>') + '</div>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">验收通过后自动生成结项报告。</div>') + '</div>';
  }
  B.innerHTML = '<button class="actBtn blue" id="bkProj" style="margin-bottom:10px">← 返回项目列表</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="font-size:15.5px;font-weight:900;color:#FFF3D6">' + p.name + '</div><span class="pill' + (p.status === '进行中' ? ' mid' : '') + '">' + p.status + '</span><div style="font-size:12px;color:var(--mut);font-weight:700">' + p.type + ' · ' + p.dept + ' · 负责人 ' + p.pm + ' · 成员 ' + p.members.join('、') + '</div><div style="margin-left:auto;font-size:12px;color:var(--mut);font-weight:700">预算 ' + fmt(p.budget) + ' · 已花 ' + fmt(spent) + ' · 进度 ' + pr + '%</div></div><div class="bar2" style="margin-top:8px"><i style="width:' + pr + '%"></i></div></div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + tabs.map((t, i) => '<button class="actBtn' + (i === projTab ? '' : ' blue') + '" data-ptab="' + i + '">' + t + '</button>').join('') + '</div><div id="projBody">' + body + '</div>';
  $('#bkProj').addEventListener('click', () => { curProjId = null; crossProj(B); });
  B.querySelectorAll('[data-ptab]').forEach(b => b.addEventListener('click', () => { projTab = +b.dataset.ptab; renderProjDetail(B); }));
  if (projTab === 0 && !p.live) {
    B.querySelectorAll('[data-tp]').forEach(b => b.addEventListener('click', () => { const t = p.tasks[+b.dataset.tp]; t.pr = Math.min(100, t.pr + 25); renderProjDetail(B); }));
    B.querySelectorAll('[data-td]').forEach(b => b.addEventListener('click', () => { const t = p.tasks[+b.dataset.td]; t.pr = 100; toastMsg('✔ 任务「' + t.name + '」已完成。'); renderProjDetail(B); }));
  }
  if (projTab === 1 && !p.live) {
    $('#exAdd').addEventListener('click', () => {
      const nm = $('#exName').value.trim(), amt = +$('#exAmt').value || 0;
      if (!nm || !amt) { toastMsg('请填写费用事项与金额。'); return; }
      const ex = { id: Date.now(), name: nm, dept: $('#exDept').value, amount: amt, day: gDay, status: '已付款' };
      if (amt >= 50000) {
        ex.status = '待审批付款';
        const ap = newAppr('付款申请', p.dept, p.pm, amt, '项目费用：' + nm, '项目「' + p.name + '」费用');
        ap.projectId = p.id; ap.expenseId = ex.id;
        toastMsg('费用 ≥¥50,000 已生成付款申请 ' + ap.no + '，审批通过并执行付款后计入已花费用。');
      } else {
        if (!GAME.mut.money.spend(amt, '项目费用：' + nm)) { toastMsg('现金不足，无法记账。'); return; }
      }
      p.expenses.unshift(ex);
      renderProjDetail(B);
    });
  }
  if (projTab === 2 && !p.live) {
    $('#chAdd').addEventListener('click', () => {
      const title = $('#chTitle').value.trim(), kind = $('#chKind').value, amt = +$('#chAmt').value || 0, days = +$('#chDays').value || 0;
      if (!title) { toastMsg('请填写变更内容。'); return; }
      const ch = { id: Date.now(), title, kind, amount: amt, days, reason: $('#chWhy').value.trim() || '—', status: '待审批', apprId: null };
      if (kind === '预算' && amt >= 50000) {
        const ap = newAppr('预算申请', p.dept, p.pm, amt, '项目变更：' + title, '项目「' + p.name + '」变更：' + ch.reason);
        ap.projectId = p.id; ap.changeId = ch.id; ch.apprId = ap.id;
        toastMsg('预算变更 ≥¥50,000 已生成预算申请 ' + ap.no + '，审批通过并执行后自动生效。');
      }
      p.changes.unshift(ch);
      renderProjDetail(B);
    });
    B.querySelectorAll('[data-chok]').forEach(b => b.addEventListener('click', () => { const ch = p.changes.find(c => c.id === +b.dataset.chok); if (!ch) return; ch.status = '已批准'; if (ch.kind === '预算') p.budget += ch.amount; if (ch.kind === '时间') p.due += ch.days; toastMsg('✔ 变更已批准并生效。'); renderProjDetail(B); }));
    B.querySelectorAll('[data-chno]').forEach(b => b.addEventListener('click', () => { const ch = p.changes.find(c => c.id === +b.dataset.chno); if (!ch) return; ch.status = '已驳回'; renderProjDetail(B); }));
    B.querySelectorAll('[data-chgo]').forEach(b => b.addEventListener('click', () => { renderSection('hq', '审批中心'); }));
  }
  if (projTab === 3 && !p.live) {
    const ab = $('#accBtn'); if (ab) ab.addEventListener('click', () => { p.status = '已验收'; p.history = p.history || []; toastMsg('✔ 项目「' + p.name + '」验收通过。'); renderProjDetail(B); });
    const sb = $('#sumSave'); if (sb) sb.addEventListener('click', () => { p.summary = $('#sumTx').value.trim(); toastMsg('✔ 结项总结已保存。'); });
    const cb = $('#closeBtn'); if (cb) cb.addEventListener('click', () => { p.status = '已结项'; toastMsg('✔ 项目「' + p.name + '」已归档结项。'); renderProjDetail(B); });
  }
}

/* ================= 五年战略规划 v2.33 · 目标分解—情景推演—复盘—董事会汇报 =================
 * 状态挂 GAME.state.projects.strategy（懒种子，旧档无此键访问即补齐；
 * save.js 新键兜底会把 projects 下的新键随档带走，format 仍为 1）。
 * 进度只读真实经营数据：门店数 GAME_STORES、城市覆盖 GAME.sel.ourStoreCounts、
 * 营收/利润率 finLedgerMonths 拼月账（hq.js 唯一口径）、现金 GAME_CASH；
 * 账目读不到时基期营收退回现行月营收口径（月营收 ¥286.4 万、净利率 13.2/286.4，
 * 与经营情景模拟同源）并在界面明示为估算，不冒充账目。
 * 接线（集成组）：战略数据中心「经营情景模拟」(hq.js sp:'sim') 段内或其后调用
 * renderStrategyPlan(el, B, dept) 即可，el 为容器元素；本段不改 hq.js。
 * 董事会反馈的扩张审批额度：审批链额度在 appr.js apprLevels 写死、无可写变量，
 * 故额度倍数存本状态并由 strategyExpansionQuota() 对外读数（供立项/扩张处引用），
 * 同时对门店口碑做 ±1 微调（customers.rep 存在时）；融资支持只作记录与读数，
 * 不改银行/贷款账目。 */
const STRAT_PARAMS = {
  years: 5,
  perStoreInvest: 116000,        // 单店投入（装修 8.6 万 + 设备首批 3 万，同扩张立项口径）
  fallbackMonthlyRev: 2864000,   // 账目读不到时的基期月营收（现行口径，界面明示估算）
  fallbackMarginRate: 13.2 / 286.4 * 100,
  maxCities: 6,                  // 现有版图六城（广州/深圳/成都/上海/北京/杭州）
};
const STRAT_AMBITIONS = {
  steady: { label: '稳健', storesMult: 1.6, revMult: 1.9, marginAdd: 1.5, citiesAdd: 1, desc: '五年门店约增六成，先把现有城市做扎实' },
  push: { label: '进取', storesMult: 2.2, revMult: 2.8, marginAdd: 2.5, citiesAdd: 2, desc: '五年门店翻一番有余，新进两座城市' },
  leap: { label: '跨越', storesMult: 3.0, revMult: 4.2, marginAdd: 4.0, citiesAdd: 99, desc: '五年门店三倍，六城全部落子' },
};
function strategyState() {
  const proj = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.projects : null;
  if (!proj) return { seq: 0, plan: null, scenario: null, reviews: [], board: [], quotaMult: 1, financing: '维持', log: [] };
  let st = proj.strategy;
  if (!st || typeof st !== 'object' || Array.isArray(st)) st = proj.strategy = { seq: 0, plan: null, scenario: null, reviews: [], board: [], quotaMult: 1, financing: '维持', log: [] };
  if (!Array.isArray(st.reviews)) st.reviews = [];
  if (!Array.isArray(st.board)) st.board = [];
  if (!Array.isArray(st.log)) st.log = [];
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st.quotaMult !== 'number' || !(st.quotaMult > 0)) st.quotaMult = 1;
  if (!st.financing) st.financing = '维持';
  if (st.plan && !Array.isArray(st.plan.milestones)) st.plan = null; // 残缺旧记录不硬撑，重新定目标
  if (st.plan && !Array.isArray(st.plan.revisions)) st.plan.revisions = [];
  return st;
}
function strategyLog(text) {
  const st = strategyState();
  st.log.unshift({ id: ++st.seq, day: gDay, text });
  if (st.log.length > 40) st.log.length = 40;
}
function strategyEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
/* 真实经营现状：门店/城市/现金直读，营收与利润率读拼月账并按已记账天数年化 */
function strategyActuals() {
  const stores = (typeof GAME_STORES !== 'undefined') ? GAME_STORES : 0;
  let cities = 0, cityCounts = {};
  try { cityCounts = GAME.sel.ourStoreCounts() || {}; } catch (e) { cityCounts = {}; }
  Object.keys(cityCounts).forEach(c => { if (cityCounts[c] > 0) cities++; });
  if (!cities) { const seen = {}; ((GAME.state.stores && GAME.state.stores.list) || []).forEach(s => { if (s && s.city) seen[s.city] = 1; }); cities = Object.keys(seen).length; }
  let annualRev = null, marginRate = null, revDays = 0, revSource = null;
  try {
    if (typeof finLedgerMonths === 'function' && typeof finYmOfDay === 'function') {
      const ym = finYmOfDay(gDay);
      const rows = finLedgerMonths(+ym.split('-')[0], ym).filter(r => r.revC != null && r.days > 0);
      let revC = 0, netC = 0;
      rows.forEach(r => { revC += r.revC; netC += (r.netC || 0); revDays += r.days; });
      if (revDays >= 7 && revC > 0) {
        annualRev = Math.round(revC / 100 / revDays * 365);
        marginRate = +(netC / revC * 100).toFixed(1);
        revSource = rows.some(r => r.source === 'estimate') ? 'estimate' : 'ledger';
      }
    }
  } catch (e) { /* 账目读不到就留空，下游明示估算 */ }
  return {
    day: gDay, stores, cities, cityCounts,
    cash: (typeof GAME_CASH !== 'undefined') ? GAME_CASH : 0,
    loan: (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : 0,
    annualRev, marginRate, revDays, revSource,
    revPerStore: (annualRev != null && stores > 0) ? Math.round(annualRev / stores) : null,
  };
}
function strategyBaseOf(actual) {
  const est = actual.annualRev == null;
  return {
    stores: actual.stores, cities: actual.cities, cash: actual.cash,
    annualRev: est ? STRAT_PARAMS.fallbackMonthlyRev * 12 : actual.annualRev,
    marginRate: actual.marginRate == null ? +STRAT_PARAMS.fallbackMarginRate.toFixed(1) : actual.marginRate,
    revEstimated: est,
  };
}
function strategyTargetsFor(ambition, base, custom) {
  if (ambition === 'custom' && custom) {
    return {
      stores: Math.max(base.stores, Math.round(+custom.stores || base.stores)),
      annualRev: Math.max(0, Math.round(+custom.annualRev || base.annualRev)),
      marginRate: Math.max(-10, Math.min(30, +(+custom.marginRate != null ? custom.marginRate : base.marginRate).toFixed(1))),
      cities: Math.max(base.cities, Math.min(STRAT_PARAMS.maxCities, Math.round(+custom.cities || base.cities))),
    };
  }
  const a = STRAT_AMBITIONS[ambition] || STRAT_AMBITIONS.push;
  return {
    stores: Math.round(base.stores * a.storesMult),
    annualRev: Math.round(base.annualRev * a.revMult),
    marginRate: +(base.marginRate + a.marginAdd).toFixed(1),
    cities: Math.min(STRAT_PARAMS.maxCities, base.cities + a.citiesAdd),
  };
}
/* 逐年里程碑：门店/营收按等比爬坡，利润率/城市线性推进；末年恰达目标，
 * 逐年新开合计 = 目标门店 − 基期门店（取整误差收进末年）。 */
function strategyMilestones(base, targets, startYear, fromIdx, fromPoint) {
  const Y = STRAT_PARAMS.years;
  const k0 = fromIdx || 0;
  const p0 = fromPoint || base;
  const span = Y - k0;
  const rows = [];
  let prevStores = p0.stores, prevCities = p0.cities;
  for (let i = 1; i <= span; i++) {
    const f = i / span, last = i === span;
    const geo = (a, b) => (a > 0 && b > 0) ? a * Math.pow(b / a, f) : a + (b - a) * f;
    let stores = last ? targets.stores : Math.max(prevStores, Math.round(geo(p0.stores, targets.stores)));
    let cities = last ? targets.cities : Math.max(prevCities, Math.min(targets.cities, Math.round(p0.cities + (targets.cities - p0.cities) * f)));
    rows.push({
      idx: k0 + i, year: startYear + k0 + i,
      stores, newStores: stores - prevStores,
      annualRev: last ? targets.annualRev : Math.round(geo(p0.annualRev, targets.annualRev)),
      marginRate: last ? targets.marginRate : +(p0.marginRate + (targets.marginRate - p0.marginRate) * f).toFixed(1),
      cities, newCities: cities - prevCities,
    });
    prevStores = stores; prevCities = cities;
  }
  return rows;
}
function strategySetPlan(ambition, custom) {
  /* v2.49：已有五年目标时换档/改自定数不再免费直改，一律走滚动修编
   * 同口径（满 180 天、董事会费 ¥30,000、偏差与董事会态度留痕）；
   * 未满期或现金不够由滚动修编拒绝，零副作用。首次定目标照旧免费。 */
  const rawPlan = (() => {
    try {
      const s = GAME.state.projects.strategy;
      return (s && typeof s === 'object' && s.plan && Array.isArray(s.plan.milestones)) ? s.plan : null;
    } catch (e) { return null; }
  })();
  if (rawPlan) {
    const targets = strategyTargetsFor(ambition, strategyBaseOf(strategyActuals()), custom);
    const label = STRAT_AMBITIONS[ambition] ? STRAT_AMBITIONS[ambition].label : '自定';
    return strategyRollingRevise(targets, '重新选定野心档位（' + label + '）');
  }
  const st = strategyState();
  const actual = strategyActuals();
  const base = strategyBaseOf(actual);
  const targets = strategyTargetsFor(ambition, base, custom);
  const startYear = gameDate(gDay).getFullYear();
  const plan = {
    id: ++st.seq, ambition: STRAT_AMBITIONS[ambition] ? ambition : 'custom',
    startDay: gDay, startYear, base, targets,
    milestones: strategyMilestones(base, targets, startYear),
    revisions: st.plan ? st.plan.revisions.slice() : [],
  };
  if (st.plan) plan.revisions.unshift({ day: gDay, kind: '重定五年目标', from: st.plan.targets, to: targets, reason: '重新选定野心档位' });
  st.plan = plan;
  st.scenario = null; // 目标变了，情景参数按新目标重算缺省
  strategyLog('定下五年目标（' + (STRAT_AMBITIONS[plan.ambition] ? STRAT_AMBITIONS[plan.ambition].label : '自定') + '）：门店 ' + base.stores + ' → ' + targets.stores + ' 家，年营收 ' + fmt(base.annualRev) + ' → ' + fmt(targets.annualRev) + '，覆盖城市 ' + base.cities + ' → ' + targets.cities + ' 座。');
  try { if (typeof feedAdd === 'function') feedAdd('战略数据中心', '沈亦舟', '五年目标已定：门店冲 ' + targets.stores + ' 家、覆盖 ' + targets.cities + ' 座城市，逐年里程碑已分解到各中心。', '经营'); } catch (e) {}
  return { ok: true, plan };
}
/* 按已流逝时间插值「此刻应走到哪」：基期与逐年里程碑之间线性衔接 */
function strategyExpectedAt(plan, day) {
  const yearsFloat = Math.max(0, Math.min(STRAT_PARAMS.years, ((day == null ? gDay : day) - plan.startDay) / 365));
  const pts = [{ idx: 0, stores: plan.base.stores, annualRev: plan.base.annualRev, marginRate: plan.base.marginRate, cities: plan.base.cities }]
    .concat(plan.milestones);
  const lo = pts[Math.floor(yearsFloat)], hi = pts[Math.min(pts.length - 1, Math.floor(yearsFloat) + 1)];
  const f = yearsFloat - Math.floor(yearsFloat);
  const mix = (a, b) => a + (b - a) * f;
  return {
    yearsFloat: +yearsFloat.toFixed(2),
    stores: mix(lo.stores, hi.stores), annualRev: mix(lo.annualRev, hi.annualRev),
    marginRate: mix(lo.marginRate, hi.marginRate), cities: mix(lo.cities, hi.cities),
  };
}
function strategyProgress() {
  const st = strategyState();
  if (!st.plan) return null;
  const plan = st.plan, actual = strategyActuals(), exp = strategyExpectedAt(plan);
  const ratio = (a, b) => (a == null || !(b > 0)) ? null : +(a / b * 100).toFixed(1);
  return {
    plan, actual, expected: exp,
    attainment: {
      stores: ratio(actual.stores, exp.stores),
      annualRev: ratio(actual.annualRev, exp.annualRev),
      marginRate: actual.marginRate == null ? null : +(actual.marginRate - exp.marginRate).toFixed(1),
      cities: ratio(actual.cities, exp.cities),
    },
    finalAttainment: {
      stores: ratio(actual.stores, plan.targets.stores),
      annualRev: ratio(actual.annualRev, plan.targets.annualRev),
      cities: ratio(actual.cities, plan.targets.cities),
    },
  };
}
/* 情景参数缺省：基准档贴着五年目标的年均开店数，乐观/悲观在其两侧 */
function strategyScenarioDefaults() {
  const st = strategyState();
  const actual = strategyActuals();
  const baseOpen = st.plan ? Math.max(1, Math.round((st.plan.targets.stores - st.plan.base.stores) / STRAT_PARAMS.years)) : 12;
  return {
    optimistic: { label: '乐观', openPerYear: Math.round(baseOpen * 1.3), flowGrowth: 6, costGrowth: 3 },
    base: { label: '基准', openPerYear: baseOpen, flowGrowth: 3, costGrowth: 4.5 },
    pessimistic: { label: '悲观', openPerYear: Math.max(1, Math.round(baseOpen * 0.6)), flowGrowth: 0, costGrowth: 7 },
  };
}
function strategyScenarioParams() {
  const st = strategyState();
  const d = strategyScenarioDefaults();
  if (!st.scenario || typeof st.scenario !== 'object') return d;
  ['optimistic', 'base', 'pessimistic'].forEach(k => {
    const s = st.scenario[k];
    if (s && typeof s === 'object') {
      if (typeof s.openPerYear === 'number') d[k].openPerYear = Math.max(0, Math.min(80, Math.round(s.openPerYear)));
      if (typeof s.flowGrowth === 'number') d[k].flowGrowth = Math.max(-10, Math.min(20, s.flowGrowth));
      if (typeof s.costGrowth === 'number') d[k].costGrowth = Math.max(-5, Math.min(20, s.costGrowth));
    }
  });
  return d;
}
function strategySetScenarioParams(params) {
  const st = strategyState();
  const cur = strategyScenarioParams();
  ['optimistic', 'base', 'pessimistic'].forEach(k => {
    const s = params && params[k];
    if (!s) return;
    if (s.openPerYear != null && isFinite(+s.openPerYear)) cur[k].openPerYear = Math.max(0, Math.min(80, Math.round(+s.openPerYear)));
    if (s.flowGrowth != null && isFinite(+s.flowGrowth)) cur[k].flowGrowth = Math.max(-10, Math.min(20, +s.flowGrowth));
    if (s.costGrowth != null && isFinite(+s.costGrowth)) cur[k].costGrowth = Math.max(-5, Math.min(20, +s.costGrowth));
  });
  st.scenario = cur;
  return cur;
}
/* 三情景五年推演。假设明示：单店年营收以基期为准、随客流增长逐年放大；
 * 新店年中开业按半年营收计（取年初年末门店均值）；利润率随客流与成本
 * 涨幅之差逐年漂移（每 1 个百分点净差约动 0.35 个百分点）；现金逐年
 * 加当年利润、减新店投入（单店 ¥116,000），不含融资、分红与并购。 */
function strategyScenarios(paramsOverride) {
  const st = strategyState();
  const actual = strategyActuals();
  const base = st.plan ? st.plan.base : strategyBaseOf(actual);
  const startYear = gameDate(gDay).getFullYear();
  const params = paramsOverride ? strategySetScenarioParams(paramsOverride) : strategyScenarioParams();
  const revPerStore0 = base.stores > 0 ? base.annualRev / base.stores : 0;
  const out = { base, startYear, params, scenarios: {} };
  ['optimistic', 'base', 'pessimistic'].forEach(key => {
    const p = params[key];
    let stores = actual.stores, cash = actual.cash;
    const rows = [];
    for (let y = 1; y <= STRAT_PARAMS.years; y++) {
      const prev = stores;
      stores += p.openPerYear;
      const avgStores = (prev + stores) / 2;
      const rev = Math.round(avgStores * revPerStore0 * Math.pow(1 + p.flowGrowth / 100, y));
      const marginRate = Math.max(-8, Math.min(25, +(base.marginRate + (p.flowGrowth - p.costGrowth) * 0.35 * y).toFixed(1)));
      const profit = Math.round(rev * marginRate / 100);
      cash += profit - p.openPerYear * STRAT_PARAMS.perStoreInvest;
      rows.push({ idx: y, year: startYear + y, stores, annualRev: rev, marginRate, profit, cash });
    }
    out.scenarios[key] = { label: p.label, params: p, rows, final: rows[rows.length - 1], minCash: Math.min.apply(null, rows.map(r => r.cash)) };
  });
  return out;
}
/* 复盘：实际 vs 此刻应达的里程碑，偏差归因到开店/客流/成本三处，
 * 每条归因带证据数字；save=false 只算不落档（董事会汇报预览用）。 */
function strategyReview(save) {
  const st = strategyState();
  if (!st.plan) return { ok: false, msg: '还没有定下五年目标，先选一档野心。' };
  const prog = strategyProgress();
  const { actual, expected: exp, plan } = prog;
  const dev = (a, b) => (a == null || !(b > 0)) ? null : +((a - b) / b * 100).toFixed(1);
  const storesDev = dev(actual.stores, exp.stores);
  const expRevPer = exp.stores > 0 ? exp.annualRev / exp.stores : null;
  const revPerDev = dev(actual.revPerStore, expRevPer);
  const marginDevPt = actual.marginRate == null ? null : +(actual.marginRate - exp.marginRate).toFixed(1);
  const causes = [];
  if (storesDev != null && storesDev < -3) causes.push({ kind: '开店慢', text: '门店 ' + actual.stores + ' 家，低于此刻应达的 ' + Math.round(exp.stores) + ' 家（' + storesDev + '%），扩张节奏没跟上里程碑。' });
  if (actual.annualRev == null) causes.push({ kind: '账目不足', text: '今年账目还不足以年化营收，客流强弱暂无法判断，先把账记满再复盘这一项。' });
  else if (revPerDev != null && revPerDev < -3) causes.push({ kind: '客流弱', text: '单店年营收约 ' + fmt(actual.revPerStore) + '，低于里程碑的 ' + fmt(Math.round(expRevPer)) + '（' + revPerDev + '%），进店客流或客单没撑起来。' });
  if (marginDevPt != null && marginDevPt < -0.8) causes.push({ kind: '成本高', text: '净利率 ' + actual.marginRate + '%，低于里程碑的 ' + exp.marginRate.toFixed(1) + '%（差 ' + Math.abs(marginDevPt) + ' 个百分点），食材、人工或租金在吃利润。' });
  if (!causes.length) causes.push({ kind: '基本按计划', text: '门店、单店营收与利润率都在里程碑附近（偏差 3% 以内），照现在的节奏走。' });
  const scoreParts = [
    [prog.attainment.stores, 40], [prog.attainment.annualRev, 40],
    [actual.marginRate == null || !(exp.marginRate > 0) ? null : actual.marginRate / exp.marginRate * 100, 10],
    [prog.attainment.cities, 10],
  ].filter(x => x[0] != null);
  const wSum = scoreParts.reduce((n, x) => n + x[1], 0);
  const score = wSum ? Math.round(scoreParts.reduce((n, x) => n + Math.max(0, Math.min(120, x[0])) * x[1], 0) / wSum) : null;
  const review = {
    id: ++st.seq, day: gDay, yearsFloat: exp.yearsFloat, score,
    actual: { stores: actual.stores, cities: actual.cities, annualRev: actual.annualRev, marginRate: actual.marginRate, cash: actual.cash },
    expected: { stores: Math.round(exp.stores), annualRev: Math.round(exp.annualRev), marginRate: +exp.marginRate.toFixed(1), cities: +exp.cities.toFixed(1) },
    deviations: { storesDev, revPerDev, marginDevPt },
    causes,
  };
  if (save !== false) {
    st.reviews.unshift(review);
    if (st.reviews.length > 20) st.reviews.length = 20;
    strategyLog('战略复盘（第 ' + exp.yearsFloat + ' 年）：综合达成 ' + (score == null ? '—' : score + '%') + '，主要偏差：' + causes.map(c => c.kind).join('、') + '。');
  }
  return { ok: true, review, progress: prog };
}
/* 修订目标（v2.49 收费化）：旧入口不再免费直改目标，改走滚动修编
 * 同口径——距定目标/上次修编满 180 天、开董事会花 ¥30,000、新旧
 * 目标对比与董事会态度留痕；未满期或现金不够拒绝且零副作用。
 * 已走完年份的里程碑不动、剩余年份重分解，仍由滚动修编负责。 */
function strategyReviseTargets(custom, reason) {
  const hasPlan = (() => {
    try {
      const s = GAME.state.projects.strategy;
      return !!(s && typeof s === 'object' && s.plan && Array.isArray(s.plan.milestones));
    } catch (e) { return false; }
  })();
  if (!hasPlan) return { ok: false, msg: '还没有五年目标可修订。' };
  return strategyRollingRevise(custom || {}, String(reason || '').trim() || '复盘后调整');
}
/* 董事会汇报页数据：目标达成 + 情景结论 + 重大事项（在跑扩张、危机、
 * 最近复盘偏差、目标修订、现金与贷款） */
function strategyBoardReport() {
  const st = strategyState();
  const actual = strategyActuals();
  const scen = strategyScenarios();
  const matters = [];
  try {
    const active = (typeof PLANS !== 'undefined' ? PLANS : []).filter(p => p.status === 'active');
    if (active.length) matters.push('扩张在跑 ' + active.length + ' 个计划：' + active.map(p => p.city + ' ' + p.count + ' 家').join('、') + '。');
  } catch (e) {}
  try {
    const crisis = GAME.state.crisis;
    const n = crisis && Array.isArray(crisis.active) ? crisis.active.length : 0;
    if (n) matters.push('当前有 ' + n + ' 起危机事项在处置中，公关与法务已介入。');
  } catch (e) {}
  if (st.plan && st.plan.revisions.length) matters.push('五年目标已修订 ' + st.plan.revisions.length + ' 次，最近一次：' + st.plan.revisions[0].reason + '。');
  if (st.reviews.length) matters.push('最近一次复盘（' + fmtDate(st.reviews[0].day) + '）主要偏差：' + st.reviews[0].causes.map(c => c.kind).join('、') + '。');
  matters.push('现金 ' + fmt(actual.cash) + '，贷款余额 ' + fmt(actual.loan) + '；基准情景五年后现金约 ' + fmt(scen.scenarios.base.final.cash) + '，悲观情景最低约 ' + fmt(scen.scenarios.pessimistic.minCash) + '。');
  const rev = st.plan ? strategyReview(false) : null;
  return {
    day: gDay, actual, plan: st.plan,
    score: rev && rev.ok ? rev.review.score : null,
    review: rev && rev.ok ? rev.review : null,
    scenarios: scen, matters,
    quota: strategyExpansionQuota(),
  };
}
function strategyExpansionQuota() {
  const st = strategyState();
  const next = st.plan ? st.plan.milestones.find(m => m.year > gameDate(gDay).getFullYear()) || st.plan.milestones[st.plan.milestones.length - 1] : null;
  const baseStores = next ? next.newStores : 12;
  return { quotaStores: Math.max(0, Math.round(baseStores * st.quotaMult)), baseStores, mult: st.quotaMult, financing: st.financing };
}
/* 提交董事会：按达成度给反馈，真影响后续——扩张审批额度倍数与融资
 * 支持档位落本状态（strategyExpansionQuota 对外读数），门店口碑微调；
 * 审批链本身的金额额度写死在 appr.js，本段不改它，集成处引用读数。 */
function strategyBoardSubmit() {
  const st = strategyState();
  if (!st.plan) return { ok: false, msg: '还没有五年目标，董事会无从汇报。' };
  const report = strategyBoardReport();
  const score = report.score;
  let verdict, dMult, financing;
  if (score != null && score >= 95) { verdict = '董事会认可当前节奏，同意放宽扩张审批额度，融资上给予支持。'; dMult = 0.2; financing = '支持'; }
  else if (score != null && score >= 80) { verdict = '董事会认为大方向没问题，扩张审批额度与融资维持不变，年底再看。'; dMult = 0; financing = '维持'; }
  else { verdict = '董事会要求收紧扩张审批额度、融资从严，先把复盘里的偏差补回来再谈加码。'; dMult = -0.2; financing = '收紧'; }
  st.quotaMult = Math.max(0.6, Math.min(1.4, +(st.quotaMult + dMult).toFixed(2)));
  st.financing = financing;
  let repTouched = 0;
  try {
    const rep = GAME.state.customers && GAME.state.customers.rep;
    if (rep && dMult !== 0) Object.keys(rep).forEach(id => {
      const segs = rep[id]; if (!segs || typeof segs !== 'object') return;
      Object.keys(segs).forEach(k => { if (typeof segs[k] === 'number') { segs[k] = Math.max(0, Math.min(100, segs[k] + (dMult > 0 ? 1 : -1))); repTouched++; } });
    });
  } catch (e) {}
  const rec = { id: ++st.seq, day: gDay, score, verdict, quotaMult: st.quotaMult, financing, matters: report.matters, repTouched };
  st.board.unshift(rec);
  if (st.board.length > 20) st.board.length = 20;
  strategyLog('董事会汇报：综合达成 ' + (score == null ? '—' : score + '%') + '。' + verdict + '（额度倍数 ' + st.quotaMult + '，融资' + financing + '）');
  try { if (typeof feedAdd === 'function') feedAdd('战略数据中心', '沈亦舟', '董事会听完五年规划汇报：' + verdict, '经营'); } catch (e) {}
  return { ok: true, record: rec, report };
}
if (typeof GAME !== 'undefined' && GAME.mut) GAME.mut.strategy = {
  state: strategyState, actuals: strategyActuals, setPlan: strategySetPlan,
  progress: strategyProgress, scenarios: strategyScenarios, setScenarioParams: strategySetScenarioParams,
  review: strategyReview, reviseTargets: strategyReviseTargets,
  boardReport: strategyBoardReport, boardSubmit: strategyBoardSubmit, expansionQuota: strategyExpansionQuota,
};

/* ---------- 界面：renderStrategyPlan(el, B, dept) ----------
 * el 为容器元素（集成组在 sp:'sim' 段调用），B/dept 仅作上下文兼容可不传。
 * 文案只写经营的事：目标、里程碑、推演假设、复盘偏差、董事会意见。 */
function renderStrategyPlan(el, B, dept) {
  if (!el) return;
  const st = strategyState();
  const actual = strategyActuals();
  const plan = st.plan;
  const wan = n => n == null ? '—' : '¥' + Math.round(n / 10000).toLocaleString() + ' 万';
  const pctTxt = v => v == null ? '—' : v + '%';
  let html = '<h4>五年战略规划</h4>' +
    '<div class="kpiRow">' + [
      ['现有门店', actual.stores + ' 家'],
      ['覆盖城市', actual.cities + ' 座'],
      ['年营收（年化）', actual.annualRev == null ? '账目不足' : wan(actual.annualRev) + (actual.revSource === 'estimate' ? ' · 估算' : '')],
      ['净利率', actual.marginRate == null ? '—' : actual.marginRate + '%'],
      ['现金', fmt(actual.cash)],
    ].map(k => '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:17px">' + k[1] + '</div></div>').join('') + '</div>';
  /* 定目标 */
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>' + (plan ? '五年目标（' + fmtDate(plan.startDay) + ' 定下 · ' + (STRAT_AMBITIONS[plan.ambition] ? STRAT_AMBITIONS[plan.ambition].label : '自定') + '）' : '先定五年目标') + '</h4>' +
    (plan ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.9">门店 ' + plan.base.stores + ' → <b style="color:#fff">' + plan.targets.stores + ' 家</b> · 年营收 ' + wan(plan.base.annualRev) + (plan.base.revEstimated ? '（基期估算）' : '') + ' → <b style="color:#fff">' + wan(plan.targets.annualRev) + '</b> · 净利率 ' + plan.base.marginRate + '% → <b style="color:#fff">' + plan.targets.marginRate + '%</b> · 覆盖城市 ' + plan.base.cities + ' → <b style="color:#fff">' + plan.targets.cities + ' 座</b></div>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">选一档野心，或自己填数。目标会分解到逐年里程碑，进度按真实经营数据走。</div>') +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">' + Object.keys(STRAT_AMBITIONS).map(k => {
      const t = strategyTargetsFor(k, strategyBaseOf(actual));
      return '<button class="actBtn' + (plan && plan.ambition === k ? '' : ' blue') + '" data-stg-amb="' + k + '" title="' + STRAT_AMBITIONS[k].desc + '">' + STRAT_AMBITIONS[k].label + ' · ' + t.stores + ' 家 / ' + t.cities + ' 城</button>';
    }).join('') + '</div>' +
    (plan ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">换一档野心也算修编：距定目标或上次修编满 180 天才能换，开董事会花 ¥30,000。</div>' : '') +
    '<div class="formGrid" style="margin-top:10px">' +
    '<div><label>自定门店数（五年后）</label><input id="stgStores" type="number" min="1" value="' + (plan ? plan.targets.stores : Math.round(actual.stores * 2.2)) + '"></div>' +
    '<div><label>自定年营收（万元）</label><input id="stgRevWan" type="number" min="0" value="' + Math.round((plan ? plan.targets.annualRev : strategyBaseOf(actual).annualRev * 2.8) / 10000) + '"></div>' +
    '<div><label>自定净利率（%）</label><input id="stgMargin" type="number" step="0.1" value="' + (plan ? plan.targets.marginRate : +(strategyBaseOf(actual).marginRate + 2.5).toFixed(1)) + '"></div>' +
    '<div><label>自定覆盖城市（座）</label><input id="stgCities" type="number" min="1" max="6" value="' + (plan ? plan.targets.cities : Math.min(6, actual.cities + 2)) + '"></div></div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="actBtn" id="stgCustom">' + (plan ? '按自定数滚动修编（开会 ¥30,000）' : '按自定数定目标') + '</button>' +
    (plan ? '<input id="stgReason" placeholder="修订原因，如：租金涨得比预期快" style="flex:1;min-width:180px">' : '<span style="font-size:12px;color:var(--mut);font-weight:700">覆盖城市以现有六城版图为限。</span>') + '</div></div>';
  /* 里程碑与进度 */
  if (plan) {
    const prog = strategyProgress();
    const curYear = gameDate(gDay).getFullYear();
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>逐年里程碑</h4><table class="pl"><tr><th>年份</th><th class="r">门店</th><th class="r">当年新开</th><th class="r">年营收</th><th class="r">净利率</th><th class="r">覆盖城市</th></tr>' +
      plan.milestones.map(m => '<tr' + (m.year === curYear + 1 ? ' style="color:#FFD98A"' : '') + '><td>' + m.year + ' 年末</td><td class="r">' + m.stores + ' 家</td><td class="r">+' + m.newStores + '</td><td class="r">' + wan(m.annualRev) + '</td><td class="r">' + m.marginRate + '%</td><td class="r">' + m.cities + ' 座' + (m.newCities ? '（+' + m.newCities + '）' : '') + '</td></tr>').join('') + '</table>' +
      '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.9">走到今天（第 ' + prog.expected.yearsFloat + ' 年）应达：门店约 ' + Math.round(prog.expected.stores) + ' 家、年营收约 ' + wan(prog.expected.annualRev) + '、净利率 ' + prog.expected.marginRate.toFixed(1) + '%。实际达成：门店 ' + pctTxt(prog.attainment.stores) + '、营收 ' + pctTxt(prog.attainment.annualRev) + '、城市 ' + pctTxt(prog.attainment.cities) + (prog.attainment.marginRate == null ? '' : '、净利率差 ' + prog.attainment.marginRate + ' 个百分点') + '。距五年终点：门店 ' + pctTxt(prog.finalAttainment.stores) + '、营收 ' + pctTxt(prog.finalAttainment.annualRev) + '。</div>' +
      (plan.revisions.length ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">修订记录：' + plan.revisions.slice(0, 3).map(r => fmtDate(r.day) + ' ' + strategyEsc(r.reason) + '（门店目标 ' + r.from.stores + ' → ' + r.to.stores + ' 家）').join('；') + '</div>' : '') + '</div>';
  }
  /* 情景推演 */
  const scen = strategyScenarios();
  const sp = scen.params;
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>三种走法推演五年</h4>' +
    '<table class="pl"><tr><th>走法</th><th class="r">年新开（家）</th><th class="r">客流年增（%）</th><th class="r">成本年涨（%）</th></tr>' +
    ['optimistic', 'base', 'pessimistic'].map(k => '<tr><td>' + sp[k].label + '</td>' +
      '<td class="r"><input id="stgOpen-' + k + '" type="number" min="0" max="80" value="' + sp[k].openPerYear + '" style="width:64px;text-align:right"></td>' +
      '<td class="r"><input id="stgFlow-' + k + '" type="number" step="0.5" value="' + sp[k].flowGrowth + '" style="width:64px;text-align:right"></td>' +
      '<td class="r"><input id="stgCost-' + k + '" type="number" step="0.5" value="' + sp[k].costGrowth + '" style="width:64px;text-align:right"></td></tr>').join('') + '</table>' +
    '<div style="margin:8px 0"><button class="actBtn" id="stgScen">按这组假设重新推演</button></div>' +
    '<table class="pl"><tr><th>年份</th>' + ['optimistic', 'base', 'pessimistic'].map(k => '<th class="r">' + sp[k].label + ' · 门店 / 营收 / 现金</th>').join('') + '</tr>' +
    scen.scenarios.base.rows.map((r, i) => '<tr><td>' + r.year + ' 年</td>' + ['optimistic', 'base', 'pessimistic'].map(k => { const x = scen.scenarios[k].rows[i]; return '<td class="r">' + x.stores + ' 家 / ' + wan(x.annualRev) + ' / <span style="color:' + (x.cash < 0 ? '#FF9D9D' : '#7BC98F') + '">' + wan(x.cash) + '</span></td>'; }).join('') + '</tr>').join('') + '</table>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.8">推演假设：单店年营收以基期 ' + wan(Math.round(scen.base.annualRev / Math.max(1, scen.base.stores))) + ' 为准、随客流增长放大；新店年中开业按半年营收计；利润率随客流与成本涨幅之差漂移；现金加当年利润、减新店投入（单店 ¥116,000），不含融资与并购。悲观走法现金最低约 ' + wan(scen.scenarios.pessimistic.minCash) + (scen.scenarios.pessimistic.minCash < 0 ? '，会见底，得提前备好贷款或放慢开店。' : '，扛得住。') + '</div></div>';
  /* 复盘与董事会 */
  const lastReview = st.reviews[0], lastBoard = st.board[0];
  const quota = strategyExpansionQuota();
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>战略复盘</h4>' +
    (plan ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="actBtn" id="stgReview">现在复盘一次</button><span style="font-size:12px;color:var(--mut);font-weight:700">把实际经营和此刻应达的里程碑对一对，偏差出在哪写清楚。</span></div>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">定下五年目标后，这里随时能复盘。</div>') +
    (lastReview ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.9;margin-top:8px">' + fmtDate(lastReview.day) + ' 复盘 · 综合达成 ' + (lastReview.score == null ? '—' : lastReview.score + '%') + '<br>' + lastReview.causes.map(c => '<b style="color:#FFD98A">' + c.kind + '</b>：' + strategyEsc(c.text)).join('<br>') + '</div>' : '') + '</div>' +
    '<div class="miniCard glass"><h4>向董事会汇报</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.9">当前扩张审批额度约 ' + quota.quotaStores + ' 家/年（里程碑 ' + quota.baseStores + ' 家 × ' + quota.mult + '），融资' + quota.financing + '。汇报后董事会按达成度调整额度与融资态度。</div>' +
    (plan ? '<div style="margin-top:8px"><button class="actBtn" id="stgBoard">生成汇报并提交董事会</button></div>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:6px">定下五年目标后才能向董事会汇报。</div>') +
    (lastBoard ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.9;margin-top:8px">' + fmtDate(lastBoard.day) + ' 董事会意见（综合达成 ' + (lastBoard.score == null ? '—' : lastBoard.score + '%') + '）：' + strategyEsc(lastBoard.verdict) + '<br>汇报要点：' + lastBoard.matters.map(m => strategyEsc(m)).join(' ') + '</div>' : '') + '</div>';
  html += strategyV248HTML(); /* v2.48：滚动修编 / 战略投资组合 / 门店去留 */
  el.innerHTML = html;
  const rerender = msg => { if (msg && typeof toastMsg === 'function') toastMsg(msg); renderStrategyPlan(el, B, dept); };
  el.querySelectorAll('[data-stg-amb]').forEach(b => b.addEventListener('click', () => {
    const r = strategySetPlan(b.dataset.stgAmb);
    rerender(r.ok
      ? '✔ 五年目标已定（' + STRAT_AMBITIONS[b.dataset.stgAmb].label + '）：门店冲 ' + r.plan.targets.stores + ' 家，逐年里程碑已分解。' + (r.cost ? '这次换档开董事会花了 ' + fmt(r.cost) + '。' : '')
      : r.msg);
  }));
  const customBtn = el.querySelector('#stgCustom');
  if (customBtn) customBtn.addEventListener('click', () => {
    const custom = {
      stores: +el.querySelector('#stgStores').value,
      annualRev: Math.round((+el.querySelector('#stgRevWan').value || 0) * 10000),
      marginRate: +el.querySelector('#stgMargin').value,
      cities: +el.querySelector('#stgCities').value,
    };
    if (plan) {
      const reason = (el.querySelector('#stgReason') || {}).value || '';
      const r = strategyRollingRevise(custom, reason);
      rerender(r.ok ? '✔ 滚动修编完成，开会花了 ' + fmt(r.cost) + '，与旧目标偏差 ' + r.deviation.score + '%，董事会' + r.board.attitude + '，剩余年份里程碑已重新分解。' : r.msg);
    } else {
      const r = strategySetPlan('custom', custom);
      rerender('✔ 五年目标已定：门店冲 ' + r.plan.targets.stores + ' 家，逐年里程碑已分解。');
    }
  });
  const scenBtn = el.querySelector('#stgScen');
  if (scenBtn) scenBtn.addEventListener('click', () => {
    const params = {};
    ['optimistic', 'base', 'pessimistic'].forEach(k => {
      params[k] = {
        openPerYear: +el.querySelector('#stgOpen-' + k).value,
        flowGrowth: +el.querySelector('#stgFlow-' + k).value,
        costGrowth: +el.querySelector('#stgCost-' + k).value,
      };
    });
    strategySetScenarioParams(params);
    rerender('✔ 已按新假设重新推演五年。');
  });
  const reviewBtn = el.querySelector('#stgReview');
  if (reviewBtn) reviewBtn.addEventListener('click', () => {
    const r = strategyReview();
    rerender(r.ok ? '✔ 复盘完成：综合达成 ' + (r.review.score == null ? '—' : r.review.score + '%') + '，主要偏差 ' + r.review.causes.map(c => c.kind).join('、') + '。' : r.msg);
  });
  const boardBtn = el.querySelector('#stgBoard');
  if (boardBtn) boardBtn.addEventListener('click', () => {
    const r = strategyBoardSubmit();
    rerender(r.ok ? '✔ 已向董事会汇报。' + r.record.verdict : r.msg);
  });
  strategyV248Bind(el, B, dept, rerender); /* v2.48 三张卡的按钮 */
}

/* ================= 法务深水区 v2.34 · 合同全生命周期 =================
 * 吴律师带法务合规中心管全公司的合同：台账里租赁、供应商、加盟、外包、
 * 保洁等合同带对方、金额、起止日与状态；老板可新建合同，走起草、法务
 * 审查（花钱耗时）、签署用印（生成合同审批单关联）、履约、到期提醒、
 * 续签、变更、提前终止（违约金真扣）。履约中可核查对方有没有违约，
 * 查实后发函、协商、仲裁索赔，赔偿真入账，败诉费用沉没；我方延期付款
 * 也要付滞纳金。商标「行无疆」续展、新商标/专利申请、仿冒店招牌维权
 * 都在这里办。到期与在诉数字全部由台账算出，不另编一份。
 * 状态挂 GAME.state.cross.law，随全量克隆进存档；只在老板动手时才建
 * 这个键，渲染/查看只读不建（种子合同按当天锚定出只读视图），免得读档
 * 前先建空键把存档里的法务状态挡掉（同内控 ictrl 的路子；恢复时集成组
 * 须以存档为准强制覆盖 cross.law，旧档无此键则删掉 live 残留，可调
 * lawRestore(saved)）。审查/协商/仲裁/续展/申请/取证投诉到期结算走
 * lawTick(day)（集成组挂日界）+ 打开页面时懒结算，两条路都按 dueDay
 * 与状态判，重复调用不重复入账。胜负与违约不用随机数：违约看合同风险
 * （高风险合同核查必查出实锤），协商与仲裁看证据强弱，可复现可断言。
 * 接线（集成组）：法务合规中心页签内调用 renderLawContracts(el, B, dept)
 * 即可，el 为容器元素；日界调 lawTick()。本段不改 hq.js / appr.js。 */
var LAW_PARAMS = {
  reviewRate: 0.004, reviewFeeMin: 1500, reviewFeeMax: 12000, /* 法务审查费：合同额 0.4%，钳在 1500–12000 */
  renewRate: 0.002, renewFeeMin: 1000, renewDays: 365,         /* 续签费：合同额 0.2% 起 1000，一续一年 */
  amendRate: 0.003, amendFeeMin: 1200, amendAmountStep: 0.1, amendExtendDays: 180, /* 变更费 0.3% 起 1200；金额一档调一成，延期一档加半年 */
  terminateRates: [[180, 0.15], [90, 0.1], [0, 0.05]],         /* 提前终止违约金：剩余超半年付合同额 15%，超三月 10%，否则 5% */
  checkFee: 800, checkCooldownDays: 30, breachRiskLine: 60,    /* 核查履约一次 800，30 天内不重复查；风险到 60 的合同查必有实锤 */
  claimRate: 0.18, letterFee: 2000,                            /* 索赔额为合同额 18%；律师函 2000 一封 */
  negotiateDays: 7, negotiateSettleRate: 0.6, negotiateEvidenceLine: 75, /* 协商 7 天，证据够硬对方赔索赔额六成和解 */
  arbitrationRate: 0.06, arbitrationFeeMin: 3000, arbitrationFeeMax: 30000, /* 仲裁费索赔额 6%，钳在 3000–30000 */
  arbitrationWinRate: 0.9, arbitrationPartRate: 0.45,          /* 仲裁胜诉赔九成，只胜一半赔四成半，败诉一分没有 */
  deferFeeRate: 0.03, lateFeeDailyRate: 0.001, lateFeeCapRate: 0.1, /* 延期付款滞纳金为当期款 3%；逾期按天加收当期款 0.1%，封顶一成 */
  trademarkRenewFee: 6000, trademarkRenewDays: 30, trademarkTermDays: 3650, /* 商标续展代理加官费 6000，30 天办结，一续十年 */
  applyFees: { trademark: 4500, patent: 12000 }, applyDays: { trademark: 60, patent: 90 }, /* 新商标申请 4500/60 天，专利 12000/90 天 */
  evidenceFee: 3000, evidenceDays: 5, evidenceGain: 12,        /* 侵权取证 3000、5 天，证据补强 12 分 */
  complainFee: 1500, complainDays: 10, complainPayRate: 0.4, complainEvidenceLine: 75, /* 投诉 1500、10 天，证据够硬对方下架并赔四成 */
  sueRate: 0.08, sueFeeMin: 4000, sueDays: 21, sueWinRate: 0.9, /* 侵权诉讼费索赔额 8% 起 4000，21 天出结果，胜诉赔九成 */
  /* ---- v2.47 法务二期 ---- */
  licenseEarlyDays: 90, licenseLateRate: 0.5, /* 证照提前 90 天内可办年检续期；过期再办加收五成 */
  adReviewFee: 800, adReviewDays: 2, adFixFee: 1200, adFixDays: 3, /* 广告审查 800/2 天，改文案 1200/3 天 */
  adLaunchFee: 8000, adLaunchDays: 7, /* 过审的广告投放一轮 8000、投 7 天 */
  consumerFundPerStore: 3000, /* 消费者保障金按每家详细门店 3000 元备着 */
  consumerAdvanceRate: 10, consumerSettleRate: 5, consumerEscalateFee: 600, consumerEscalateDays: 3,
  /* 先行赔付为客服补偿口径的十倍（客人先拿到钱，店里再慢慢核）；投诉升级后
   * 三天内没赔过的按五倍结清；升级受理费 600。补偿基数与客服那边同一口径，
   * 赔过的不再重复赔（见 _lawCompOf）。 */
};
var LAW_LICENSE_TYPES = {
  food:   { label: '食品经营许可证', fee: 2500, days: 7, termDays: 1825, fine: 5000 },
  fire:   { label: '消防年检',       fee: 1800, days: 5, termDays: 365,  fine: 3000 },
  health: { label: '员工健康证',     fee: 600,  days: 3, termDays: 365,  fine: 1000 },
};
var LAW_LICENSE_STATUS = ['有效', '年检中', '已过期'];
var LAW_AD_STATUS = ['待审查', '审查中', '已拦截', '改文案中', '审查通过', '投放中', '已投完'];
/* 广告文案里不能用的说法：极限词、治病功效、免费误导、稳赚保证。
 * 吴律师审稿就按这张单子逐句对，查到哪句拦哪句。 */
var LAW_AD_BANNED = [
  ['第一', '用了「第一」这类排名说法，拿不出依据会被罚'],
  ['国家级', '「国家级」不能随便往招牌上写'],
  ['最高级', '「最高级」是极限词，不能用'],
  ['最佳', '「最佳」是极限词，不能用'],
  ['最便宜', '「最便宜」是极限词，不能用'],
  ['全网最低', '「全网最低」拿不出依据，不能用'],
  ['顶级', '「顶级」是极限词，不能用'],
  ['极品', '「极品」是极限词，不能用'],
  ['绝对', '「绝对」把话说死了，不能用'],
  ['100%', '「100%」这种保证不能写'],
  ['包治', '吃的不能写治病功效'],
  ['治失眠', '吃的不能写治病功效'],
  ['治病', '吃的不能写治病功效'],
  ['疗效', '吃的不能写治病功效'],
  ['免费', '写「免费」就得真免费，带条件的不能这么写'],
  ['0元', '写「0元」就得真不要钱，带条件的不能这么写'],
  ['零元', '写「零元」就得真不要钱，带条件的不能这么写'],
  ['稳赚', '不能保证客人赚钱'],
  ['保证赚钱', '不能保证客人赚钱'],
];
var LAW_AD_FIXES = [
  ['全城第一好吃', '街坊常来吃'], ['第一好吃', '好吃'], ['第一', '招牌'],
  ['国家级', ''], ['最高级', '上乘'], ['最佳', '拿手'], ['最便宜', '实惠'],
  ['全网最低', '价格实在'], ['顶级', '上乘'], ['极品', '招牌'], ['绝对', ''],
  ['100%', ''], ['包治百病', '吃得舒坦'], ['治失眠', '吃得舒坦'], ['治病', ''],
  ['疗效', '',], ['全场免费吃', '会员日有优惠'], ['免费吃', '有优惠'], ['免费', '优惠'],
  ['0元', '特价'], ['零元', '特价'], ['保证赚钱', ''], ['稳赚', ''],
];
var LAW_TYPES = {
  lease:     { label: '商铺租赁', counterparty: '商场物业方', tiers: [240000, 480000, 720000], termDays: 1095, risk: 25 },
  supplier:  { label: '供应商供货', counterparty: '食材供应商', tiers: [180000, 360000, 600000], termDays: 365, risk: 58 },
  franchise: { label: '加盟合作', counterparty: '加盟商', tiers: [120000, 200000, 320000], termDays: 1095, risk: 48 },
  outsource: { label: '外包服务', counterparty: '外包服务商', tiers: [96000, 180000, 300000], termDays: 365, risk: 52 },
  cleaning:  { label: '保洁服务', counterparty: '保洁公司', tiers: [48000, 96000, 144000], termDays: 365, risk: 22 },
};
var LAW_CONTRACT_STATUS = ['草稿', '审查中', '待签署', '履约中', '已到期', '已终止'];
var LAW_CLAIM_STATUS = ['已发现', '已发函', '协商中', '协商未果', '仲裁中', '已结案'];
var LAW_IP_CASE_STATUS = ['已发现', '取证中', '待投诉', '投诉中', '待诉讼', '诉讼中', '已结案'];
function _lawDay() { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
function _lawMoney(n) { return (typeof fmt === 'function') ? fmt(n) : ('¥' + Math.round(n || 0).toLocaleString('zh-CN')); }
function _lawDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _lawEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _lawCash() { try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; } }
function _lawSpend(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function' && GAME.mut.money.spend(amount, why)); } catch (e) { return false; }
}
function _lawEarn(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function' && GAME.mut.money.earn(amount, why)); } catch (e) { return false; }
}
function _lawFeed(text) { if (typeof feedAdd === 'function') { try { feedAdd('法务合规中心', '吴律师', text, '法务'); } catch (e) {} } }
function _lawToast(text) { if (typeof toastMsg === 'function') toastMsg(text); }
function _lawRound100(n) { return Math.round(n / 100) * 100; }
function _lawClampFee(n, lo, hi) { return Math.max(lo, Math.min(hi, _lawRound100(n))); }
/* 对手只读：读得到 rivals 就借一家对手的名头当仿冒店来历，读不到用种子
 * 事件；只读不写，绝不编造对手状态写回去。 */
function _lawRivalName() {
  try {
    const r = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.rivals : null;
    const brands = r && Array.isArray(r.brands) ? r.brands : [];
    const b = brands.find(x => x && x.name);
    if (b) return String(b.name);
  } catch (e) {}
  return null;
}
function _lawSeedContracts(today) {
  const mk = (id, type, label, counterparty, amount, startAgo, endIn, risk) => ({
    id: id, type: type, label: label, counterparty: counterparty, amount: amount,
    startDay: today - startAgo, endDay: today + endIn, termDays: startAgo + endIn,
    status: '履约中', risk: risk, reviewDue: null, signedDay: today - startAgo,
    apprId: null, renewals: 0, changes: 0, breachCount: 0, lastCheckDay: null,
    installment: _lawRound100(amount / 12), nextPayDay: today + 15, deferCount: 0,
    penaltyPaid: 0, history: [],
  });
  return [
    mk('seed-cleaning', 'cleaning', '八家店保洁服务', '洁净到家保洁', 96000, 345, 20, 22),
    mk('seed-lease-gz', 'lease', '广州1店商铺租赁', '天河城物业', 480000, 1070, 25, 30),
    mk('seed-supplier-dawang', 'supplier', '冻品食材供货', '大旺冻品', 360000, 310, 55, 72),
    mk('seed-franchise-sz', 'franchise', '深圳加盟合作', '深圳加盟商陈老板', 200000, 1010, 85, 48),
    mk('seed-outsource-delivery', 'outsource', '外卖配送外包', '迅达配送', 180000, 225, 140, 52),
    mk('seed-lease-bj', 'lease', '北京1店商铺租赁', '朝阳商场物业', 420000, 795, 300, 20),
  ];
}
/* ---- v2.47 法务二期种子：证照日历 / 广告稿 / 消费者保障金 ----
 * 证照按详细门店一家三证（食品经营许可证、消防年检、员工健康证）锚定
 * 当天出到期日，种子时没有一张是过期的；查看只出只读视图，不落键、
 * 不动门店证照状态，老板动手或到期结算才真花钱。 */
function _lawHash(s) { s = String(s == null ? '' : s); let h = 0; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _lawStores() {
  try {
    const list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(s => s && s.id != null) : [];
  } catch (e) { return []; }
}
function _lawSeedLicense(store, type, today) {
  const t = LAW_LICENSE_TYPES[type];
  const span = type === 'food' ? 660 : type === 'fire' ? 330 : 320;
  const base = type === 'food' ? 45 : type === 'fire' ? 12 : 8;
  return {
    id: 'lic-' + store.id + '-' + type, storeId: store.id, storeName: String(store.name || '门店'),
    type: type, expiryDay: today + base + (_lawHash(store.id + ':' + type) % span),
    status: '有效', dueDay: null, renewals: 0, finePaid: 0, fineDue: 0, reminded30: false, lastFee: 0,
  };
}
function _lawSeedLicenses(today) {
  const out = [];
  _lawStores().forEach(s => Object.keys(LAW_LICENSE_TYPES).forEach(type => out.push(_lawSeedLicense(s, type, today))));
  return out;
}
function _lawSeedAds(today) {
  const mk = (id, title, copy) => ({
    id: id, title: title, copy: copy, status: '待审查', dueDay: null,
    violations: [], reviews: 0, fixes: 0, launchedDay: null, cost: 0, createdDay: today,
  });
  return [
    mk('ad-seed-dish', '新菜海报', '全城第一好吃的牛腩，好吃到治失眠！'),
    mk('ad-seed-member', '会员日横幅', '储值1000送1000，全场免费吃！'),
    mk('ad-seed-sign', '招牌菜灯箱', '现炖三小时，汤底每天现熬，卖完就收档。'),
  ];
}
function _lawConsumerDefault() { return { fund: 0, deposited: 0, withdrawn: 0, paidOut: 0, payouts: [], cases: [] }; }
function _lawDefaultState(today) {
  const rival = _lawRivalName();
  return {
    v: 1, seq: 0,
    contracts: _lawSeedContracts(today),
    claims: [],
    ip: {
      trademark: { name: '行无疆', expiryDay: today + 75, status: '已注册', renewDue: null, renewals: 0 },
      applications: [],
      cases: [{
        id: 'ip-seed-1', title: '客村仿冒「行无疆」招牌', shop: rival ? ('客村一家挂着仿冒招牌的店（巡店员说和' + rival + '的人走得近）') : '客村一家挂着仿冒招牌的店',
        amount: 60000, evidence: 68, status: '已发现', dueDay: null, outcome: null, recovered: 0, costs: 0,
      }],
    },
    licenses: _lawSeedLicenses(today),
    ads: _lawSeedAds(today),
    consumer: _lawConsumerDefault(),
    log: [],
  };
}
/* 旧档 / 坏档自愈：缺字段补缺省，坏记录丢掉，数字钳回合理范围。 */
function lawNorm(st) {
  const today = _lawDay();
  if (!st || typeof st !== 'object' || Array.isArray(st)) return _lawDefaultState(today);
  st.v = 1;
  st.seq = Math.max(0, Math.floor(+st.seq) || 0);
  const num = (v, lo, hi, dflt) => { const n = +v; return isFinite(n) ? Math.max(lo, Math.min(hi, n)) : dflt; };
  st.contracts = (Array.isArray(st.contracts) ? st.contracts : []).filter(c =>
    c && typeof c === 'object' && c.id && LAW_TYPES[c.type] && LAW_CONTRACT_STATUS.indexOf(c.status) >= 0);
  st.contracts.forEach(c => {
    c.id = String(c.id);
    c.label = String(c.label || LAW_TYPES[c.type].label);
    c.counterparty = String(c.counterparty || LAW_TYPES[c.type].counterparty);
    c.amount = Math.round(num(c.amount, 0, 100000000, 0));
    c.startDay = Math.floor(num(c.startDay, 0, 100000, today));
    c.endDay = Math.max(c.startDay, Math.floor(num(c.endDay, 0, 100000, today + 365)));
    c.termDays = Math.max(1, Math.floor(num(c.termDays, 1, 10000, LAW_TYPES[c.type].termDays)));
    c.risk = Math.round(num(c.risk, 0, 100, LAW_TYPES[c.type].risk));
    c.reviewDue = (c.reviewDue == null) ? null : Math.floor(num(c.reviewDue, 0, 100000, today));
    if (c.status === '审查中' && c.reviewDue == null) c.reviewDue = today; /* 审查中却没到期日：下一次结算就审完 */
    c.signedDay = (c.signedDay == null) ? null : Math.floor(num(c.signedDay, 0, 100000, today));
    c.renewals = Math.max(0, Math.floor(+c.renewals) || 0);
    c.changes = Math.max(0, Math.floor(+c.changes) || 0);
    c.breachCount = Math.max(0, Math.floor(+c.breachCount) || 0);
    c.lastCheckDay = (c.lastCheckDay == null) ? null : Math.floor(num(c.lastCheckDay, 0, 100000, today));
    c.installment = Math.round(num(c.installment, 0, 10000000, _lawRound100(c.amount / 12)));
    c.nextPayDay = (c.nextPayDay == null) ? null : Math.floor(num(c.nextPayDay, 0, 100000, today + 30));
    c.deferCount = Math.max(0, Math.floor(+c.deferCount) || 0);
    c.penaltyPaid = Math.max(0, Math.round(+c.penaltyPaid) || 0);
    if (!Array.isArray(c.history)) c.history = [];
    c.history = c.history.filter(h => h && typeof h === 'object').slice(0, 20);
  });
  st.claims = (Array.isArray(st.claims) ? st.claims : []).filter(c =>
    c && typeof c === 'object' && c.id && c.contractId && LAW_CLAIM_STATUS.indexOf(c.status) >= 0);
  st.claims.forEach(c => {
    c.id = String(c.id); c.contractId = String(c.contractId);
    c.title = String(c.title || '对方违约索赔');
    c.counterparty = String(c.counterparty || '对方');
    c.amount = Math.round(num(c.amount, 0, 100000000, 0));
    c.evidence = Math.round(num(c.evidence, 0, 100, 50));
    c.dueDay = (c.dueDay == null) ? null : Math.floor(num(c.dueDay, 0, 100000, today));
    if ((c.status === '协商中' || c.status === '仲裁中') && c.dueDay == null) c.dueDay = today;
    c.recovered = Math.max(0, Math.round(+c.recovered) || 0);
    c.costs = Math.max(0, Math.round(+c.costs) || 0);
    c.outcome = c.outcome ? String(c.outcome) : null;
  });
  if (!st.ip || typeof st.ip !== 'object' || Array.isArray(st.ip)) st.ip = _lawDefaultState(today).ip;
  const tm = st.ip.trademark;
  if (!tm || typeof tm !== 'object') st.ip.trademark = _lawDefaultState(today).ip.trademark;
  else {
    tm.name = String(tm.name || '行无疆');
    tm.expiryDay = Math.floor(num(tm.expiryDay, 0, 100000, today + 75));
    tm.status = ['已注册', '续展中', '已过期'].indexOf(tm.status) >= 0 ? tm.status : '已注册';
    tm.renewDue = (tm.renewDue == null) ? null : Math.floor(num(tm.renewDue, 0, 100000, today));
    if (tm.status === '续展中' && tm.renewDue == null) tm.renewDue = today;
    tm.renewals = Math.max(0, Math.floor(+tm.renewals) || 0);
  }
  st.ip.applications = (Array.isArray(st.ip.applications) ? st.ip.applications : []).filter(a =>
    a && typeof a === 'object' && a.id && (a.kind === 'trademark' || a.kind === 'patent'));
  st.ip.applications.forEach(a => {
    a.id = String(a.id); a.name = String(a.name || (a.kind === 'patent' ? '新专利' : '新商标'));
    a.status = ['申请中', '已注册', '已授权'].indexOf(a.status) >= 0 ? a.status : '申请中';
    a.dueDay = (a.dueDay == null) ? null : Math.floor(num(a.dueDay, 0, 100000, today));
    if (a.status === '申请中' && a.dueDay == null) a.dueDay = today;
    a.expiryDay = (a.expiryDay == null) ? null : Math.floor(num(a.expiryDay, 0, 100000, today + 3650));
    a.fee = Math.max(0, Math.round(+a.fee) || 0);
  });
  st.ip.cases = (Array.isArray(st.ip.cases) ? st.ip.cases : []).filter(c =>
    c && typeof c === 'object' && c.id && LAW_IP_CASE_STATUS.indexOf(c.status) >= 0);
  st.ip.cases.forEach(c => {
    c.id = String(c.id); c.title = String(c.title || '仿冒招牌维权'); c.shop = String(c.shop || '仿冒店');
    c.amount = Math.round(num(c.amount, 0, 100000000, 0));
    c.evidence = Math.round(num(c.evidence, 0, 100, 50));
    c.dueDay = (c.dueDay == null) ? null : Math.floor(num(c.dueDay, 0, 100000, today));
    if (['取证中', '投诉中', '诉讼中'].indexOf(c.status) >= 0 && c.dueDay == null) c.dueDay = today;
    c.recovered = Math.max(0, Math.round(+c.recovered) || 0);
    c.costs = Math.max(0, Math.round(+c.costs) || 0);
    c.outcome = c.outcome ? String(c.outcome) : null;
  });
  /* v2.47 二期：旧档没有证照/广告/保障金就补种子（证照锚定当天、没有
   * 一张过期，保障金从零开始，不凭空扣钱）；新开的门店补齐三证。 */
  if (!Array.isArray(st.licenses)) st.licenses = _lawSeedLicenses(today);
  st.licenses = st.licenses.filter(l =>
    l && typeof l === 'object' && l.id && l.storeId != null && LAW_LICENSE_TYPES[l.type] && LAW_LICENSE_STATUS.indexOf(l.status) >= 0);
  st.licenses.forEach(l => {
    l.id = String(l.id); l.storeName = String(l.storeName || '门店');
    l.expiryDay = Math.floor(num(l.expiryDay, 0, 100000, today + 365));
    l.dueDay = (l.dueDay == null) ? null : Math.floor(num(l.dueDay, 0, 100000, today));
    if (l.status === '年检中' && l.dueDay == null) l.dueDay = today;
    l.renewals = Math.max(0, Math.floor(+l.renewals) || 0);
    l.finePaid = Math.max(0, Math.round(+l.finePaid) || 0);
    l.fineDue = Math.max(0, Math.round(+l.fineDue) || 0);
    l.lastFee = Math.max(0, Math.round(+l.lastFee) || 0);
    l.reminded30 = !!l.reminded30;
  });
  _lawStores().forEach(s => Object.keys(LAW_LICENSE_TYPES).forEach(type => {
    if (!st.licenses.some(l => String(l.storeId) === String(s.id) && l.type === type)) st.licenses.push(_lawSeedLicense(s, type, today));
  }));
  if (!Array.isArray(st.ads)) st.ads = _lawSeedAds(today);
  st.ads = st.ads.filter(a => a && typeof a === 'object' && a.id && LAW_AD_STATUS.indexOf(a.status) >= 0);
  st.ads.forEach(a => {
    a.id = String(a.id); a.title = String(a.title || '广告稿'); a.copy = String(a.copy || '');
    a.dueDay = (a.dueDay == null) ? null : Math.floor(num(a.dueDay, 0, 100000, today));
    if (['审查中', '改文案中', '投放中'].indexOf(a.status) >= 0 && a.dueDay == null) a.dueDay = today;
    if (!Array.isArray(a.violations)) a.violations = [];
    a.violations = a.violations.filter(v => v && typeof v === 'object' && v.word).slice(0, 10);
    a.reviews = Math.max(0, Math.floor(+a.reviews) || 0);
    a.fixes = Math.max(0, Math.floor(+a.fixes) || 0);
    a.cost = Math.max(0, Math.round(+a.cost) || 0);
    a.createdDay = Math.floor(num(a.createdDay, 0, 100000, today));
    a.launchedDay = (a.launchedDay == null) ? null : Math.floor(num(a.launchedDay, 0, 100000, today));
  });
  if (!st.consumer || typeof st.consumer !== 'object' || Array.isArray(st.consumer)) st.consumer = _lawConsumerDefault();
  const cu = st.consumer;
  cu.fund = Math.max(0, Math.round(+cu.fund) || 0);
  cu.deposited = Math.max(0, Math.round(+cu.deposited) || 0);
  cu.withdrawn = Math.max(0, Math.round(+cu.withdrawn) || 0);
  cu.paidOut = Math.max(0, Math.round(+cu.paidOut) || 0);
  if (!Array.isArray(cu.payouts)) cu.payouts = [];
  cu.payouts = cu.payouts.filter(p => p && typeof p === 'object' && p.complaintId).slice(0, 60);
  if (!Array.isArray(cu.cases)) cu.cases = [];
  cu.cases = cu.cases.filter(c => c && typeof c === 'object' && c.id && c.complaintId && ['处理中', '已办结'].indexOf(c.status) >= 0);
  cu.cases.forEach(c => {
    c.id = String(c.id); c.complaintId = String(c.complaintId);
    c.storeName = String(c.storeName || '门店'); c.kind = String(c.kind || '投诉');
    c.grade = Math.max(1, Math.min(3, Math.floor(+c.grade) || 1));
    c.dueDay = (c.dueDay == null) ? today : Math.floor(num(c.dueDay, 0, 100000, today));
    c.settled = Math.max(0, Math.round(+c.settled) || 0);
    c.noted = !!c.noted;
  });
  if (!Array.isArray(st.log)) st.log = [];
  st.log = st.log.filter(x => x && typeof x === 'object' && x.text).slice(0, 40);
  return st;
}
/* create=true 才落键（老板动手时）；只读时返回未落键的种子视图。 */
function lawState(create) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _lawDefaultState(_lawDay());
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  const cur = GAME.state.cross.law;
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) return lawNorm(cur);
  if (cur !== undefined && cur !== null) { /* 坏值：自愈替换 */
    const healed = _lawDefaultState(_lawDay());
    if (create) GAME.state.cross.law = healed;
    return healed;
  }
  const fresh = _lawDefaultState(_lawDay());
  if (create) GAME.state.cross.law = fresh;
  return fresh;
}
function _lawHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.law && typeof GAME.state.cross.law === 'object'); } catch (e) { return false; }
}
/* 集成组读档后调用：传存档里的 law（或 undefined 表示旧档没有）以存档为准；
 * 不传参则只把现有状态自愈一遍。 */
function lawRestore(saved) {
  if (arguments.length === 0) { if (_lawHasState()) lawNorm(GAME.state.cross.law); return lawState(false); }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _lawDefaultState(_lawDay());
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) GAME.state.cross.law = lawNorm(JSON.parse(JSON.stringify(saved)));
  else delete GAME.state.cross.law;
  return lawState(false);
}
function _lawLog(st, text) {
  st.log.unshift({ id: ++st.seq, day: _lawDay(), text: text });
  if (st.log.length > 40) st.log.length = 40;
}
function _lawFindContract(st, id) { return st.contracts.find(c => c.id === String(id)) || null; }
function _lawContractView(c, today) {
  const daysLeft = c.endDay - today;
  const overdueDays = (c.status === '履约中' && c.nextPayDay != null) ? Math.max(0, today - c.nextPayDay) : 0;
  const lateFee = overdueDays > 0 ? Math.min(Math.round(c.installment * LAW_PARAMS.lateFeeCapRate), Math.round(c.installment * LAW_PARAMS.lateFeeDailyRate * overdueDays)) : 0;
  return Object.assign({}, c, {
    typeLabel: LAW_TYPES[c.type].label, daysLeft: daysLeft,
    expiringSoon: c.status === '履约中' && daysLeft >= 0 && daysLeft <= 90,
    overdueDays: overdueDays, lateFee: lateFee,
    reviewFee: _lawClampFee(c.amount * LAW_PARAMS.reviewRate, LAW_PARAMS.reviewFeeMin, LAW_PARAMS.reviewFeeMax),
    reviewDays: Math.max(2, Math.min(6, 2 + Math.floor(c.amount / 200000))),
    renewFee: Math.max(LAW_PARAMS.renewFeeMin, _lawRound100(c.amount * LAW_PARAMS.renewRate)),
    amendFee: Math.max(LAW_PARAMS.amendFeeMin, _lawRound100(c.amount * LAW_PARAMS.amendRate)),
    terminatePenalty: (c.status === '履约中' || c.status === '已到期')
      ? Math.round(c.amount * (LAW_PARAMS.terminateRates.find(r => daysLeft > r[0]) || LAW_PARAMS.terminateRates[2])[1]) : 0,
  });
}
function lawContracts() {
  lawTick();
  const today = _lawDay();
  return lawState(false).contracts.map(c => _lawContractView(c, today))
    .sort((a, b) => (a.status === '已终止') - (b.status === '已终止') || a.endDay - b.endDay);
}
function lawClaims() { lawTick(); return lawState(false).claims.slice(); }
function lawIPView() {
  lawTick();
  const ip = lawState(false).ip, today = _lawDay();
  return {
    trademark: Object.assign({}, ip.trademark, { daysLeft: ip.trademark.expiryDay - today }),
    applications: ip.applications.slice(),
    cases: ip.cases.slice(),
  };
}
/* 到期与风险总览：数字全部由台账算出。 */
function lawOverview() {
  lawTick();
  const today = _lawDay();
  const st = lawState(false);
  const active = st.contracts.filter(c => c.status === '履约中');
  const bucket = days => active.filter(c => c.endDay - today >= 0 && c.endDay - today <= days)
    .map(c => _lawContractView(c, today)).sort((a, b) => a.endDay - b.endDay);
  const openClaims = st.claims.filter(c => c.status !== '已结案');
  const inSuit = openClaims.filter(c => c.status === '仲裁中').reduce((n, c) => n + c.amount, 0)
    + st.ip.cases.filter(c => c.status === '诉讼中').reduce((n, c) => n + c.amount, 0);
  let apprPending = 0;
  try {
    const list = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR
      : (GAME.state.approvals && Array.isArray(GAME.state.approvals.list) ? GAME.state.approvals.list : []);
    apprPending = list.filter(a => a && a.type === '合同审批' && a.status === '待审批').length;
  } catch (e) {}
  return {
    today: today,
    contractCount: st.contracts.filter(c => c.status !== '已终止').length,
    activeCount: active.length,
    activeAmount: active.reduce((n, c) => n + c.amount, 0),
    expiring30: bucket(30), expiring60: bucket(60), expiring90: bucket(90),
    expiredCount: st.contracts.filter(c => c.status === '已到期').length,
    overduePayCount: active.filter(c => c.nextPayDay != null && c.nextPayDay < today).length,
    openClaimCount: openClaims.length,
    openClaimAmount: openClaims.reduce((n, c) => n + c.amount, 0),
    inSuitAmount: inSuit,
    recoveredTotal: st.claims.reduce((n, c) => n + (c.recovered || 0), 0) + st.ip.cases.reduce((n, c) => n + (c.recovered || 0), 0),
    trademarkDaysLeft: st.ip.trademark.expiryDay - today,
    trademarkStatus: st.ip.trademark.status,
    apprPendingContracts: apprPending,
    licenseTotal: st.licenses.length,
    licenseExpired: st.licenses.filter(l => l.status === '已过期').length,
    licenseDue30: st.licenses.filter(l => l.status === '有效' && l.expiryDay - today >= 0 && l.expiryDay - today <= 30).length,
    licenseDue90: st.licenses.filter(l => l.status === '有效' && l.expiryDay - today >= 0 && l.expiryDay - today <= 90).length,
    adPending: st.ads.filter(a => a.status === '待审查' || a.status === '审查中').length,
    adBlocked: st.ads.filter(a => a.status === '已拦截').length,
    adRunning: st.ads.filter(a => a.status === '投放中').length,
    consumerFund: st.consumer.fund,
    consumerFundTarget: _lawFundTarget(),
    consumerPaidOut: st.consumer.paidOut,
    consumerOpenCases: st.consumer.cases.filter(c => c.status === '处理中').length,
  };
}
/* 付费动作的统一闸门：先看现金、先扣钱，扣成了才落键改状态；
 * 现金不够拒绝且不落键、不动台账。 */
function _lawPayFirst(fee, why, what) {
  const cash = _lawCash();
  if (cash == null || cash < fee) {
    _lawToast('现金不够' + what + '：可用 ' + _lawMoney(cash || 0) + '，要 ' + _lawMoney(fee) + '。先把现金腾出来再办。');
    return false;
  }
  if (!_lawSpend(fee, why)) {
    _lawToast('现金不够' + what + '，要 ' + _lawMoney(fee) + '。');
    return false;
  }
  return true;
}
function lawCreateContract(type, tier) {
  const t = LAW_TYPES[type];
  if (!t) return { ok: false, reason: 'type' };
  const idx = Math.max(0, Math.min(t.tiers.length - 1, Math.floor(+tier) || 0));
  const today = _lawDay();
  const st = lawState(true);
  const c = {
    id: 'contract-' + (++st.seq), type: type,
    label: t.label + '（新签）', counterparty: t.counterparty,
    amount: t.tiers[idx], startDay: today, endDay: today + t.termDays, termDays: t.termDays,
    status: '草稿', risk: Math.min(100, t.risk + idx * 7), reviewDue: null, signedDay: null,
    apprId: null, renewals: 0, changes: 0, breachCount: 0, lastCheckDay: null,
    installment: _lawRound100(t.tiers[idx] / 12), nextPayDay: null, deferCount: 0,
    penaltyPaid: 0, history: [{ day: today, text: '起草' }],
  };
  st.contracts.unshift(c);
  _lawLog(st, '新起草一份' + t.label + '合同（' + c.counterparty + '，' + _lawMoney(c.amount) + '），等法务审查。');
  _lawToast('✔ 已起草' + t.label + '合同，金额 ' + _lawMoney(c.amount) + '。下一步送法务审查，审完才能用印签署。');
  return { ok: true, contract: _lawContractView(c, today) };
}
function lawStartReview(id) {
  lawTick();
  const peek = _lawFindContract(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '草稿') { _lawToast('「' + peek.label + '」现在是' + peek.status + '，不用再送审。'); return { ok: false, reason: 'status', status: peek.status }; }
  const view = _lawContractView(peek, _lawDay());
  if (!_lawPayFirst(view.reviewFee, '合同法务审查：' + peek.label, '审查「' + peek.label + '」')) return { ok: false, reason: 'cash', cost: view.reviewFee };
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  c.status = '审查中';
  c.reviewDue = _lawDay() + view.reviewDays;
  c.history.unshift({ day: _lawDay(), text: '送法务审查，花了 ' + _lawMoney(view.reviewFee) });
  _lawLog(st, '「' + c.label + '」送法务审查，花了 ' + _lawMoney(view.reviewFee) + '，吴律师带人逐条看，' + view.reviewDays + ' 天后出意见。');
  _lawFeed('「' + c.label + '」送审了，吴律师逐条核对条款，' + view.reviewDays + ' 天后出审查意见。');
  _lawToast('✔ 「' + c.label + '」已送法务审查，花了 ' + _lawMoney(view.reviewFee) + '，' + view.reviewDays + ' 天后审完。');
  return { ok: true, contract: _lawContractView(c, _lawDay()), cost: view.reviewFee, days: view.reviewDays, dueDay: c.reviewDue };
}
function lawSignContract(id) {
  lawTick();
  const peek = _lawFindContract(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '待签署') {
    _lawToast(peek.status === '审查中' ? '「' + peek.label + '」还在法务审查，审完才能用印。' : '「' + peek.label + '」现在是' + peek.status + '，签不了。');
    return { ok: false, reason: 'status', status: peek.status };
  }
  const today = _lawDay();
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  c.status = '履约中';
  c.signedDay = today;
  c.startDay = today;
  c.endDay = today + c.termDays;
  c.nextPayDay = today + 30;
  c.history.unshift({ day: today, text: '用印签署，开始履约' });
  /* 签署生成合同审批单关联留痕（审批链本身不动，单子进审批中心可查） */
  let apprNo = null;
  try {
    if (typeof newAppr === 'function') {
      const ap = newAppr('合同审批', '法务合规中心', '吴律师', c.amount, '签署合同：' + c.label, '与' + c.counterparty + '签署' + LAW_TYPES[c.type].label + '合同，金额 ' + _lawMoney(c.amount) + '，到 ' + _lawDate(c.endDay) + ' 为止。');
      ap.lawContractId = c.id;
      c.apprId = ap.id;
      apprNo = ap.no;
    }
  } catch (e) {}
  _lawLog(st, '「' + c.label + '」用印签署，与' + c.counterparty + '的合同开始履约，到 ' + _lawDate(c.endDay) + ' 为止' + (apprNo ? '，审批单 ' + apprNo + ' 已关联' : '') + '。');
  _lawFeed('「' + c.label + '」签了：' + _lawMoney(c.amount) + '，对方是' + c.counterparty + '，合同到 ' + _lawDate(c.endDay) + '。');
  _lawToast('✔ 「' + c.label + '」已用印签署，开始履约' + (apprNo ? '，审批单 ' + apprNo + ' 已生成关联' : '') + '。');
  return { ok: true, contract: _lawContractView(c, today), apprId: c.apprId, apprNo: apprNo };
}
function lawRenewContract(id) {
  lawTick();
  const peek = _lawFindContract(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '履约中' && peek.status !== '已到期') { _lawToast('「' + peek.label + '」现在是' + peek.status + '，续不了签。'); return { ok: false, reason: 'status', status: peek.status }; }
  const view = _lawContractView(peek, _lawDay());
  if (!_lawPayFirst(view.renewFee, '合同续签：' + peek.label, '续签「' + peek.label + '」')) return { ok: false, reason: 'cash', cost: view.renewFee };
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  c.endDay = Math.max(c.endDay, _lawDay()) + LAW_PARAMS.renewDays;
  c.status = '履约中';
  c.renewals += 1;
  if (c.nextPayDay == null || c.nextPayDay < _lawDay()) c.nextPayDay = _lawDay() + 30;
  c.history.unshift({ day: _lawDay(), text: '续签一年，花了 ' + _lawMoney(view.renewFee) });
  _lawLog(st, '「' + c.label + '」续签一年，花了 ' + _lawMoney(view.renewFee) + '，新到期日 ' + _lawDate(c.endDay) + '。');
  _lawFeed('「' + c.label + '」续签了，再续一年到 ' + _lawDate(c.endDay) + '，对方是' + c.counterparty + '。');
  _lawToast('✔ 「' + c.label + '」已续签一年，花了 ' + _lawMoney(view.renewFee) + '，到 ' + _lawDate(c.endDay) + '。');
  return { ok: true, contract: _lawContractView(c, _lawDay()), cost: view.renewFee };
}
/* 变更：mode = amount-up 金额加一成 / amount-down 减一成 / extend 期限加半年 */
function lawAmendContract(id, mode) {
  lawTick();
  const peek = _lawFindContract(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (['amount-up', 'amount-down', 'extend'].indexOf(mode) < 0) return { ok: false, reason: 'mode' };
  if (peek.status !== '履约中') { _lawToast('「' + peek.label + '」现在是' + peek.status + '，变更不了。'); return { ok: false, reason: 'status', status: peek.status }; }
  const view = _lawContractView(peek, _lawDay());
  if (!_lawPayFirst(view.amendFee, '合同变更：' + peek.label, '变更「' + peek.label + '」')) return { ok: false, reason: 'cash', cost: view.amendFee };
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  let what;
  if (mode === 'amount-up') { c.amount = Math.round(c.amount * (1 + LAW_PARAMS.amendAmountStep)); what = '金额加到 ' + _lawMoney(c.amount); }
  else if (mode === 'amount-down') { c.amount = Math.round(c.amount * (1 - LAW_PARAMS.amendAmountStep)); what = '金额减到 ' + _lawMoney(c.amount); }
  else { c.endDay += LAW_PARAMS.amendExtendDays; what = '期限延到 ' + _lawDate(c.endDay); }
  c.installment = _lawRound100(c.amount / 12);
  c.changes += 1;
  c.history.unshift({ day: _lawDay(), text: '变更：' + what + '，花了 ' + _lawMoney(view.amendFee) });
  _lawLog(st, '「' + c.label + '」签了变更补充协议：' + what + '，变更费 ' + _lawMoney(view.amendFee) + '。');
  _lawFeed('「' + c.label + '」变更了：' + what + '，补充协议已用印。');
  _lawToast('✔ 「' + c.label + '」已变更：' + what + '，花了 ' + _lawMoney(view.amendFee) + '。');
  return { ok: true, contract: _lawContractView(c, _lawDay()), cost: view.amendFee };
}
function lawTerminateContract(id) {
  lawTick();
  const peek = _lawFindContract(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status === '已终止') return { ok: false, reason: 'status', status: peek.status };
  const view = _lawContractView(peek, _lawDay());
  const penalty = view.terminatePenalty;
  if (penalty > 0 && !_lawPayFirst(penalty, '提前终止违约金：' + peek.label, '提前终止「' + peek.label + '」（违约金 ' + _lawMoney(penalty) + '）')) {
    return { ok: false, reason: 'cash', cost: penalty };
  }
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  const wasDraft = c.status === '草稿' || c.status === '审查中' || c.status === '待签署';
  c.status = '已终止';
  c.penaltyPaid += penalty;
  c.nextPayDay = null;
  c.history.unshift({ day: _lawDay(), text: wasDraft ? '撤回作废' : '提前终止，付违约金 ' + _lawMoney(penalty) });
  _lawLog(st, wasDraft ? '「' + c.label + '」还没签就撤回作废了。' : '「' + c.label + '」提前终止，付了 ' + _lawMoney(penalty) + ' 违约金给' + c.counterparty + '，合同到此为止。');
  if (!wasDraft) _lawFeed('「' + c.label + '」提前终止，违约金 ' + _lawMoney(penalty) + ' 已付给' + c.counterparty + '。');
  _lawToast(wasDraft ? '「' + c.label + '」已撤回作废，没花钱。' : '「' + c.label + '」已提前终止，违约金 ' + _lawMoney(penalty) + ' 已付清。');
  return { ok: true, contract: _lawContractView(c, _lawDay()), penalty: penalty };
}
/* 我方付款：按期付当期款，逾期连滞纳金一起付；主动延期也要付滞纳金。 */
function lawPayInstallment(id) {
  lawTick();
  const peek = _lawFindContract(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '履约中') { _lawToast('「' + peek.label + '」现在是' + peek.status + '，没有要付的款。'); return { ok: false, reason: 'status', status: peek.status }; }
  const view = _lawContractView(peek, _lawDay());
  const total = peek.installment + view.lateFee;
  if (!_lawPayFirst(total, '合同付款：' + peek.label + (view.lateFee ? '（含逾期滞纳金）' : ''), '付「' + peek.label + '」的款')) return { ok: false, reason: 'cash', cost: total };
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  c.nextPayDay = Math.max(c.nextPayDay || _lawDay(), _lawDay()) + 30;
  c.history.unshift({ day: _lawDay(), text: '付当期款 ' + _lawMoney(total) + (view.lateFee ? '（含滞纳金 ' + _lawMoney(view.lateFee) + '）' : '') });
  _lawLog(st, '「' + c.label + '」付了当期款 ' + _lawMoney(total) + (view.lateFee ? '，其中逾期滞纳金 ' + _lawMoney(view.lateFee) + '，吴律师提醒下次别拖' : '') + '。');
  _lawToast('✔ 「' + c.label + '」当期款 ' + _lawMoney(total) + ' 已付' + (view.lateFee ? '（含滞纳金 ' + _lawMoney(view.lateFee) + '）' : '') + '，下一期 ' + _lawDate(c.nextPayDay) + '。');
  return { ok: true, contract: _lawContractView(c, _lawDay()), cost: total, lateFee: view.lateFee };
}
function lawDeferPayment(id) {
  lawTick();
  const peek = _lawFindContract(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '履约中') { _lawToast('「' + peek.label + '」现在是' + peek.status + '，没有可延期的款。'); return { ok: false, reason: 'status', status: peek.status }; }
  const fee = Math.max(100, Math.round(peek.installment * LAW_PARAMS.deferFeeRate));
  if (!_lawPayFirst(fee, '延期付款滞纳金：' + peek.label, '延期付「' + peek.label + '」的款')) return { ok: false, reason: 'cash', cost: fee };
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  c.nextPayDay = Math.max(c.nextPayDay || _lawDay(), _lawDay()) + 30;
  c.deferCount += 1;
  c.risk = Math.min(100, c.risk + 8);
  c.history.unshift({ day: _lawDay(), text: '延期付款，付滞纳金 ' + _lawMoney(fee) });
  _lawLog(st, '「' + c.label + '」这期款延期了，付了 ' + _lawMoney(fee) + ' 滞纳金给' + c.counterparty + '，对方嘴上答应，心里记了一笔。');
  _lawFeed('「' + c.label + '」付款延期，滞纳金 ' + _lawMoney(fee) + ' 已付，' + c.counterparty + '那边脸色不太好。');
  _lawToast('「' + c.label + '」已延期，滞纳金 ' + _lawMoney(fee) + ' 已付。拖得越多，对方越不信任我们。');
  return { ok: true, contract: _lawContractView(c, _lawDay()), cost: fee };
}
/* 核查对方履约：风险到线的合同查必有实锤（迟交、以次充好、拖欠加盟费
 * 之类），证据强弱随风险走；查清了就立索赔，查不出问题核查费沉没。 */
function lawCheckBreach(id) {
  lawTick();
  const today = _lawDay();
  const peekSt = lawState(false);
  const peek = _lawFindContract(peekSt, id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '履约中') { _lawToast('「' + peek.label + '」现在是' + peek.status + '，核查不了履约。'); return { ok: false, reason: 'status', status: peek.status }; }
  const open = peekSt.claims.find(c => c.contractId === peek.id && c.status !== '已结案');
  if (open) { _lawToast('「' + peek.label + '」已经有一笔索赔在走了（' + open.status + '），先把那笔办完。'); return { ok: false, reason: 'dup', claimId: open.id }; }
  if (peek.lastCheckDay != null && today - peek.lastCheckDay < LAW_PARAMS.checkCooldownDays) {
    _lawToast('「' + peek.label + '」' + (today - peek.lastCheckDay) + ' 天前刚查过，吴律师说再等等，查太勤对方只会把尾巴藏得更深。');
    return { ok: false, reason: 'cooldown' };
  }
  if (!_lawPayFirst(LAW_PARAMS.checkFee, '合同履约核查：' + peek.label, '核查「' + peek.label + '」')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.checkFee };
  const st = lawState(true);
  const c = _lawFindContract(st, id);
  c.lastCheckDay = today;
  const breached = c.risk >= LAW_PARAMS.breachRiskLine;
  if (!breached) {
    c.history.unshift({ day: today, text: '核查履约，未发现违约' });
    _lawLog(st, '核查了「' + c.label + '」的履约，' + c.counterparty + '交货付款都对得上，没查出违约，核查费 ' + _lawMoney(LAW_PARAMS.checkFee) + ' 就当买个安心。');
    _lawToast('查过了，「' + c.label + '」对方履约没问题。核查费 ' + _lawMoney(LAW_PARAMS.checkFee) + ' 花了，买个安心。');
    return { ok: true, breached: false, contract: _lawContractView(c, today), cost: LAW_PARAMS.checkFee };
  }
  const breachWhat = { lease: '物业迟迟不修漏水，门店被迫停业整修', supplier: '送货迟到不说，还混了次品进来', franchise: '加盟费拖着不交，店里还私自改了菜单', outsource: '配送频频超时，餐送到客人手里都凉了', cleaning: '保洁缺勤成常态，店里卫生被客人投诉' }[c.type];
  const claim = {
    id: 'claim-' + (++st.seq), contractId: c.id,
    title: c.label + '对方违约', counterparty: c.counterparty,
    amount: Math.round(c.amount * LAW_PARAMS.claimRate),
    evidence: Math.min(95, 35 + Math.round(c.risk * 0.6)),
    status: '已发现', dueDay: null, outcome: null, recovered: 0, costs: LAW_PARAMS.checkFee,
    breachWhat: breachWhat, openDay: today,
  };
  st.claims.unshift(claim);
  c.breachCount += 1;
  c.history.unshift({ day: today, text: '核查发现对方违约：' + breachWhat });
  _lawLog(st, '核查「' + c.label + '」查出实锤：' + breachWhat + '。吴律师估了索赔 ' + _lawMoney(claim.amount) + '，证据' + (claim.evidence >= LAW_PARAMS.negotiateEvidenceLine ? '很硬' : '还算扎实') + '，下一步发律师函。');
  _lawFeed('「' + c.label + '」对方违约了：' + breachWhat + '。法务已固定证据，准备索赔 ' + _lawMoney(claim.amount) + '。');
  _lawToast('查出实锤了：「' + c.label + '」' + breachWhat + '。可索赔 ' + _lawMoney(claim.amount) + '，先发律师函。');
  return { ok: true, breached: true, claim: claim, contract: _lawContractView(c, today), cost: LAW_PARAMS.checkFee };
}
function _lawFindClaim(st, id) { return st.claims.find(c => c.id === String(id)) || null; }
function lawSendClaimLetter(claimId) {
  lawTick();
  const peek = _lawFindClaim(lawState(false), claimId);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '已发现') { _lawToast('这笔索赔现在是' + peek.status + '，律师函不用再发。'); return { ok: false, reason: 'status', status: peek.status }; }
  if (!_lawPayFirst(LAW_PARAMS.letterFee, '律师函：' + peek.title, '给' + peek.counterparty + '发律师函')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.letterFee };
  const st = lawState(true);
  const claim = _lawFindClaim(st, claimId);
  claim.status = '已发函';
  claim.costs += LAW_PARAMS.letterFee;
  _lawLog(st, '律师函已发给' + claim.counterparty + '：限期赔偿 ' + _lawMoney(claim.amount) + '，函费 ' + _lawMoney(LAW_PARAMS.letterFee) + '。');
  _lawFeed('律师函发给' + claim.counterparty + '了，就「' + claim.title + '」索赔 ' + _lawMoney(claim.amount) + '。');
  _lawToast('✔ 律师函已发给' + claim.counterparty + '，花了 ' + _lawMoney(LAW_PARAMS.letterFee) + '。接下来可以坐下来协商，也可以直接仲裁。');
  return { ok: true, claim: claim, cost: LAW_PARAMS.letterFee };
}
function lawNegotiateClaim(claimId) {
  lawTick();
  const peek = _lawFindClaim(lawState(false), claimId);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '已发函') { _lawToast('这笔索赔现在是' + peek.status + '，协商的时机不对。'); return { ok: false, reason: 'status', status: peek.status }; }
  const st = lawState(true);
  const claim = _lawFindClaim(st, claimId);
  claim.status = '协商中';
  claim.dueDay = _lawDay() + LAW_PARAMS.negotiateDays;
  _lawLog(st, '和' + claim.counterparty + '坐下来谈「' + claim.title + '」的赔偿，' + LAW_PARAMS.negotiateDays + ' 天内见分晓。');
  _lawToast('✔ 已约' + claim.counterparty + '协商赔偿，' + LAW_PARAMS.negotiateDays + ' 天内出结果。');
  return { ok: true, claim: claim, days: LAW_PARAMS.negotiateDays, dueDay: claim.dueDay };
}
function lawStartArbitration(claimId) {
  lawTick();
  const peek = _lawFindClaim(lawState(false), claimId);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '已发函' && peek.status !== '协商未果') { _lawToast('这笔索赔现在是' + peek.status + '，还到不了仲裁那一步。'); return { ok: false, reason: 'status', status: peek.status }; }
  const fee = _lawClampFee(peek.amount * LAW_PARAMS.arbitrationRate, LAW_PARAMS.arbitrationFeeMin, LAW_PARAMS.arbitrationFeeMax);
  const days = Math.max(14, Math.min(35, 14 + Math.floor(peek.amount / 20000)));
  if (!_lawPayFirst(fee, '仲裁费：' + peek.title, '就「' + peek.title + '」申请仲裁')) return { ok: false, reason: 'cash', cost: fee };
  const st = lawState(true);
  const claim = _lawFindClaim(st, claimId);
  claim.status = '仲裁中';
  claim.dueDay = _lawDay() + days;
  claim.costs += fee;
  _lawLog(st, '「' + claim.title + '」申请仲裁，仲裁费 ' + _lawMoney(fee) + '，' + days + ' 天后裁决。');
  _lawFeed('「' + claim.title + '」进了仲裁，索赔 ' + _lawMoney(claim.amount) + '，' + days + ' 天后出裁决。');
  _lawToast('✔ 已申请仲裁，花了 ' + _lawMoney(fee) + '，' + days + ' 天后裁决。');
  return { ok: true, claim: claim, cost: fee, days: days, dueDay: claim.dueDay };
}
/* ---- 知识产权 ---- */
function lawRenewTrademark() {
  lawTick();
  const peek = lawState(false).ip.trademark;
  if (peek.status === '续展中') { _lawToast('「' + peek.name + '」商标正在续展，' + Math.max(0, (peek.renewDue || _lawDay()) - _lawDay()) + ' 天后办结。'); return { ok: false, reason: 'active' }; }
  if (peek.expiryDay - _lawDay() > 365) { _lawToast('「' + peek.name + '」商标还早着呢，' + _lawDate(peek.expiryDay) + ' 才到期，提前一年内再续不迟。'); return { ok: false, reason: 'early' }; }
  if (!_lawPayFirst(LAW_PARAMS.trademarkRenewFee, '商标续展：行无疆', '续展「行无疆」商标')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.trademarkRenewFee };
  const st = lawState(true);
  const tm = st.ip.trademark;
  tm.status = '续展中';
  tm.renewDue = _lawDay() + LAW_PARAMS.trademarkRenewDays;
  _lawLog(st, '「行无疆」商标送续展了，代理加官费 ' + _lawMoney(LAW_PARAMS.trademarkRenewFee) + '，' + LAW_PARAMS.trademarkRenewDays + ' 天后办结，一续十年。');
  _lawFeed('「行无疆」商标续展已递交，' + _lawDate(tm.expiryDay) + ' 到期之前办得完，招牌稳得住。');
  _lawToast('✔ 「行无疆」商标已送续展，花了 ' + _lawMoney(LAW_PARAMS.trademarkRenewFee) + '，' + LAW_PARAMS.trademarkRenewDays + ' 天后办结。');
  return { ok: true, trademark: tm, cost: LAW_PARAMS.trademarkRenewFee, days: LAW_PARAMS.trademarkRenewDays, dueDay: tm.renewDue };
}
var LAW_APPLY_NAMES = {
  trademark: ['行无疆·甄选', '行无疆·小馆', '行无疆·夜宵', '行无疆·茶饮'],
  patent: ['中央厨房分拣台', '门店保温取餐柜', '后厨油烟净化装置', '智能叫号取餐屏'],
};
function lawApplyIP(kind) {
  lawTick();
  if (kind !== 'trademark' && kind !== 'patent') return { ok: false, reason: 'kind' };
  const fee = LAW_PARAMS.applyFees[kind], days = LAW_PARAMS.applyDays[kind];
  const label = kind === 'patent' ? '专利' : '商标';
  if (!_lawPayFirst(fee, label + '申请', '申请新' + label)) return { ok: false, reason: 'cash', cost: fee };
  const st = lawState(true);
  const names = LAW_APPLY_NAMES[kind];
  const used = st.ip.applications.filter(a => a.kind === kind).length;
  const app = {
    id: 'ipapp-' + (++st.seq), kind: kind, name: names[used % names.length],
    status: '申请中', dueDay: _lawDay() + days, expiryDay: null, fee: fee, applyDay: _lawDay(),
  };
  st.ip.applications.unshift(app);
  _lawLog(st, '新' + label + '「' + app.name + '」递交申请，花了 ' + _lawMoney(fee) + '，约 ' + days + ' 天后出结果。');
  _lawToast('✔ 「' + app.name + '」' + label + '申请已递交，花了 ' + _lawMoney(fee) + '，约 ' + days + ' 天后出结果。');
  return { ok: true, application: app, cost: fee, days: days, dueDay: app.dueDay };
}
function _lawFindIPCase(st, id) { return st.ip.cases.find(c => c.id === String(id)) || null; }
function lawCollectEvidence(caseId) {
  lawTick();
  const peek = _lawFindIPCase(lawState(false), caseId);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '已发现') { _lawToast('这起仿冒现在是' + peek.status + '，取证这一步已经过了。'); return { ok: false, reason: 'status', status: peek.status }; }
  if (!_lawPayFirst(LAW_PARAMS.evidenceFee, '侵权取证：' + peek.title, '给「' + peek.title + '」取证')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.evidenceFee };
  const st = lawState(true);
  const kase = _lawFindIPCase(st, caseId);
  kase.status = '取证中';
  kase.dueDay = _lawDay() + LAW_PARAMS.evidenceDays;
  kase.costs += LAW_PARAMS.evidenceFee;
  _lawLog(st, '派人去给「' + kase.title + '」取证：拍照、公证购买、留小票，花了 ' + _lawMoney(LAW_PARAMS.evidenceFee) + '，' + LAW_PARAMS.evidenceDays + ' 天后证据齐。');
  _lawToast('✔ 已派人取证，花了 ' + _lawMoney(LAW_PARAMS.evidenceFee) + '，' + LAW_PARAMS.evidenceDays + ' 天后证据齐。');
  return { ok: true, case: kase, cost: LAW_PARAMS.evidenceFee, days: LAW_PARAMS.evidenceDays, dueDay: kase.dueDay };
}
function lawComplainInfringement(caseId) {
  lawTick();
  const peek = _lawFindIPCase(lawState(false), caseId);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '待投诉' && peek.status !== '已发现') { _lawToast('这起仿冒现在是' + peek.status + '，投诉的时机不对。'); return { ok: false, reason: 'status', status: peek.status }; }
  if (!_lawPayFirst(LAW_PARAMS.complainFee, '侵权投诉：' + peek.title, '投诉「' + peek.title + '」')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.complainFee };
  const st = lawState(true);
  const kase = _lawFindIPCase(st, caseId);
  kase.status = '投诉中';
  kase.dueDay = _lawDay() + LAW_PARAMS.complainDays;
  kase.costs += LAW_PARAMS.complainFee;
  _lawLog(st, '就「' + kase.title + '」向市场监管投诉了，花了 ' + _lawMoney(LAW_PARAMS.complainFee) + '，' + LAW_PARAMS.complainDays + ' 天后见结果。');
  _lawToast('✔ 已投诉，花了 ' + _lawMoney(LAW_PARAMS.complainFee) + '，' + LAW_PARAMS.complainDays + ' 天后见结果。');
  return { ok: true, case: kase, cost: LAW_PARAMS.complainFee, days: LAW_PARAMS.complainDays, dueDay: kase.dueDay };
}
function lawSueInfringement(caseId) {
  lawTick();
  const peek = _lawFindIPCase(lawState(false), caseId);
  if (!peek) return { ok: false, reason: 'none' };
  if (['待诉讼', '待投诉', '已发现'].indexOf(peek.status) < 0) { _lawToast('这起仿冒现在是' + peek.status + '，还到不了诉讼那一步。'); return { ok: false, reason: 'status', status: peek.status }; }
  const fee = Math.max(LAW_PARAMS.sueFeeMin, _lawRound100(peek.amount * LAW_PARAMS.sueRate));
  if (!_lawPayFirst(fee, '侵权诉讼：' + peek.title, '起诉「' + peek.title + '」')) return { ok: false, reason: 'cash', cost: fee };
  const st = lawState(true);
  const kase = _lawFindIPCase(st, caseId);
  kase.status = '诉讼中';
  kase.dueDay = _lawDay() + LAW_PARAMS.sueDays;
  kase.costs += fee;
  _lawLog(st, '「' + kase.title + '」起诉了，诉讼费 ' + _lawMoney(fee) + '，索赔 ' + _lawMoney(kase.amount) + '，' + LAW_PARAMS.sueDays + ' 天后判决。');
  _lawFeed('仿冒「行无疆」招牌的那家被起诉了，索赔 ' + _lawMoney(kase.amount) + '，' + LAW_PARAMS.sueDays + ' 天后判决。');
  _lawToast('✔ 已起诉，花了 ' + _lawMoney(fee) + '，' + LAW_PARAMS.sueDays + ' 天后判决。');
  return { ok: true, case: kase, cost: fee, days: LAW_PARAMS.sueDays, dueDay: kase.dueDay };
}
/* ================= 法务二期 v2.47 · 证照年检 / 广告审查 / 消费者权益 =================
 * 证照：每家详细门店三证进日历，30/60/90 天内到期的摆出来提醒，年检
 * 续期真花钱真耗时，拖过期要交罚款、门店证照状态跟着变红，补办加收
 * 五成。广告：稿子投放前先过吴律师的审查，极限词、治病功效、免费
 * 误导查到就拦截，改完文案重新送审，过审了才能花钱投放。消费者：
 * 保障金先备一笔钱在法务这边，客人投诉要紧的先行赔付从保障金出
 * （不够的从现金补），赔付金额与客服补偿同一口径、赔过的不重复赔，
 * 投诉拖过期限或回访不满意的可升级到法务盯办。全部真账；查看不落
 * 键、不扣钱；结算走 lawTick（日界已挂）+ 打开页面懒结算，幂等。 */
/* ---- 证照年检日历 ---- */
function _lawLicenseView(l, today) {
  const t = LAW_LICENSE_TYPES[l.type];
  const daysLeft = l.expiryDay - today;
  const late = l.status === '已过期' || daysLeft < 0;
  return Object.assign({}, l, {
    typeLabel: t.label, daysLeft: daysLeft,
    fee: Math.round(t.fee * (late ? (1 + LAW_PARAMS.licenseLateRate) : 1)),
    days: t.days, fine: t.fine,
    expiringSoon: l.status === '有效' && daysLeft >= 0 && daysLeft <= LAW_PARAMS.licenseEarlyDays,
  });
}
function lawLicenses() {
  lawTick();
  const today = _lawDay();
  return lawState(false).licenses.map(l => _lawLicenseView(l, today))
    .sort((a, b) => a.expiryDay - b.expiryDay || String(a.storeId).localeCompare(String(b.storeId)));
}
function lawLicenseCalendar() {
  const today = _lawDay();
  const all = lawLicenses();
  const bucket = days => all.filter(l => l.status === '有效' && l.daysLeft >= 0 && l.daysLeft <= days);
  return {
    today: today, total: all.length,
    storeCount: new Set(all.map(l => String(l.storeId))).size,
    expired: all.filter(l => l.status === '已过期'),
    renewing: all.filter(l => l.status === '年检中'),
    due30: bucket(30), due60: bucket(60), due90: bucket(90),
    fineDueTotal: all.reduce((n, l) => n + (l.fineDue || 0), 0),
    finePaidTotal: all.reduce((n, l) => n + (l.finePaid || 0), 0),
  };
}
function _lawFindLicense(st, id) { return st.licenses.find(l => l.id === String(id)) || null; }
/* 门店证照状态跟着证照走：有过期的标过期，有临近到期的标临近，
 * 都齐了标齐全。只在证照状态真变化时写，不在查看时动门店。 */
function _lawRefreshStoreCert(st, storeId, today) {
  const store = _lawStores().find(s => String(s.id) === String(storeId));
  if (!store) return;
  const mine = st.licenses.filter(l => String(l.storeId) === String(storeId));
  if (!mine.length) return;
  if (mine.some(l => l.status === '已过期')) store.cert = '证照已过期';
  else if (mine.some(l => l.status === '有效' && l.expiryDay - today <= 30)) store.cert = '证照临近到期';
  else store.cert = '齐全';
}
function lawRenewLicense(id) {
  lawTick();
  const peek = _lawFindLicense(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  const today = _lawDay();
  const view = _lawLicenseView(peek, today);
  if (peek.status === '年检中') { _lawToast(peek.storeName + '的' + view.typeLabel + '正在年检，' + Math.max(0, (peek.dueDay || today) - today) + ' 天后办结。'); return { ok: false, reason: 'active' }; }
  if (peek.status === '有效' && view.daysLeft > LAW_PARAMS.licenseEarlyDays) {
    _lawToast(peek.storeName + '的' + view.typeLabel + '还早着呢，' + _lawDate(peek.expiryDay) + ' 才到期，提前三个月内再办不迟。');
    return { ok: false, reason: 'early', daysLeft: view.daysLeft };
  }
  if (!_lawPayFirst(view.fee, '证照年检：' + peek.storeName + view.typeLabel, '给' + peek.storeName + '办' + view.typeLabel + '年检')) return { ok: false, reason: 'cash', cost: view.fee };
  const st = lawState(true);
  const l = _lawFindLicense(st, id);
  const wasExpired = l.status === '已过期';
  l.status = '年检中';
  l.dueDay = today + view.days;
  l.lastFee = view.fee;
  _lawLog(st, l.storeName + '的' + view.typeLabel + (wasExpired ? '过期补办' : '送年检续期') + '，花了 ' + _lawMoney(view.fee) + (wasExpired ? '（过期补办加收了五成）' : '') + '，' + view.days + ' 天后办结。');
  _lawFeed(l.storeName + '的' + view.typeLabel + '送年检了，' + view.days + ' 天后办结。');
  _lawToast('✔ ' + l.storeName + '的' + view.typeLabel + '已送年检，花了 ' + _lawMoney(view.fee) + '，' + view.days + ' 天后办结。');
  return { ok: true, license: _lawLicenseView(l, today), cost: view.fee, days: view.days, dueDay: l.dueDay };
}
/* ---- 广告合规审查 ---- */
function lawAdCheckCopy(copy) {
  const text = String(copy == null ? '' : copy);
  const violations = [];
  LAW_AD_BANNED.forEach(pair => {
    if (text.indexOf(pair[0]) >= 0 && !violations.some(v => v.word === pair[0])) violations.push({ word: pair[0], why: pair[1] });
  });
  return { ok: violations.length === 0, violations: violations };
}
function _lawAdFixedCopy(copy) {
  let text = String(copy || '');
  LAW_AD_FIXES.forEach(pair => { text = text.split(pair[0]).join(pair[1]); });
  text = text.replace(/，+/g, '，').replace(/^，|，$/g, '');
  if (!lawAdCheckCopy(text).ok || !text) text = '现做现卖，街坊常来吃，卖完就收档。';
  return text;
}
function lawAds() { lawTick(); return lawState(false).ads.slice(); }
function _lawFindAd(st, id) { return st.ads.find(a => a.id === String(id)) || null; }
function lawAdCreate(title, copy) {
  const t = String(title || '').trim().slice(0, 30), c = String(copy || '').trim().slice(0, 120);
  if (!t || !c) { _lawToast('广告稿得有标题和文案，写齐了再送审。'); return { ok: false, reason: 'empty' }; }
  const st = lawState(true);
  const ad = { id: 'ad-' + (++st.seq), title: t, copy: c, status: '待审查', dueDay: null, violations: [], reviews: 0, fixes: 0, launchedDay: null, cost: 0, createdDay: _lawDay() };
  st.ads.unshift(ad);
  if (st.ads.length > 40) st.ads.length = 40;
  _lawLog(st, '新广告稿「' + t + '」送到法务这边，等吴律师审查，审过才能投放。');
  _lawToast('✔ 广告稿「' + t + '」已收下，送审查后才能投放。');
  return { ok: true, ad: ad };
}
function lawAdReview(id) {
  lawTick();
  const peek = _lawFindAd(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '待审查') { _lawToast('「' + peek.title + '」现在是' + peek.status + '，不用再送审。'); return { ok: false, reason: 'status', status: peek.status }; }
  if (!_lawPayFirst(LAW_PARAMS.adReviewFee, '广告审查：' + peek.title, '审查广告稿「' + peek.title + '」')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.adReviewFee };
  const st = lawState(true);
  const ad = _lawFindAd(st, id);
  ad.status = '审查中';
  ad.dueDay = _lawDay() + LAW_PARAMS.adReviewDays;
  ad.reviews += 1;
  ad.cost += LAW_PARAMS.adReviewFee;
  _lawLog(st, '广告稿「' + ad.title + '」送吴律师审查，花了 ' + _lawMoney(LAW_PARAMS.adReviewFee) + '，' + LAW_PARAMS.adReviewDays + ' 天后出结果，审过才能投放。');
  _lawToast('✔ 「' + ad.title + '」已送审查，花了 ' + _lawMoney(LAW_PARAMS.adReviewFee) + '，' + LAW_PARAMS.adReviewDays + ' 天后出结果。');
  return { ok: true, ad: ad, cost: LAW_PARAMS.adReviewFee, days: LAW_PARAMS.adReviewDays, dueDay: ad.dueDay };
}
function lawAdFix(id) {
  lawTick();
  const peek = _lawFindAd(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '已拦截') { _lawToast('「' + peek.title + '」现在是' + peek.status + '，没有要改的违规文案。'); return { ok: false, reason: 'status', status: peek.status }; }
  if (!_lawPayFirst(LAW_PARAMS.adFixFee, '广告文案整改：' + peek.title, '整改广告稿「' + peek.title + '」')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.adFixFee };
  const st = lawState(true);
  const ad = _lawFindAd(st, id);
  ad.status = '改文案中';
  ad.dueDay = _lawDay() + LAW_PARAMS.adFixDays;
  ad.fixes += 1;
  ad.cost += LAW_PARAMS.adFixFee;
  _lawLog(st, '「' + ad.title + '」被拦下的文案送去改了，花了 ' + _lawMoney(LAW_PARAMS.adFixFee) + '，' + LAW_PARAMS.adFixDays + ' 天后改好，改完还得重新送审。');
  _lawToast('✔ 「' + ad.title + '」已送去改文案，花了 ' + _lawMoney(LAW_PARAMS.adFixFee) + '，' + LAW_PARAMS.adFixDays + ' 天后改好再送审。');
  return { ok: true, ad: ad, cost: LAW_PARAMS.adFixFee, days: LAW_PARAMS.adFixDays, dueDay: ad.dueDay };
}
function lawAdLaunch(id) {
  lawTick();
  const peek = _lawFindAd(lawState(false), id);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '审查通过') {
    _lawToast(peek.status === '已拦截' ? '「' + peek.title + '」文案违规被拦下了，改好重新审过才能投放。' : '「' + peek.title + '」还没审过，审过才能投放。');
    return { ok: false, reason: 'status', status: peek.status };
  }
  if (!_lawPayFirst(LAW_PARAMS.adLaunchFee, '广告投放：' + peek.title, '投放广告「' + peek.title + '」')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.adLaunchFee };
  const st = lawState(true);
  const ad = _lawFindAd(st, id);
  ad.status = '投放中';
  ad.launchedDay = _lawDay();
  ad.dueDay = _lawDay() + LAW_PARAMS.adLaunchDays;
  ad.cost += LAW_PARAMS.adLaunchFee;
  /* 投出去的广告让各店在客人眼里热闹一点，只走客人印象这一处，
   * 与品牌那边的媒体投放各算各的稿子，不重复记同一笔。 */
  try {
    if (typeof custAddImpulse === 'function') _lawStores().forEach(s => custAddImpulse(s.id, null, 0.8, null, 'lawAd'));
  } catch (e) {}
  _lawLog(st, '广告「' + ad.title + '」投出去了：' + ad.copy + ' 花了 ' + _lawMoney(LAW_PARAMS.adLaunchFee) + '，投 ' + LAW_PARAMS.adLaunchDays + ' 天。');
  _lawFeed('新广告投出去了：「' + ad.copy + '」吴律师审过，没毛病。');
  _lawToast('✔ 广告「' + ad.title + '」已投放，花了 ' + _lawMoney(LAW_PARAMS.adLaunchFee) + '，投 ' + LAW_PARAMS.adLaunchDays + ' 天。');
  return { ok: true, ad: ad, cost: LAW_PARAMS.adLaunchFee, days: LAW_PARAMS.adLaunchDays, dueDay: ad.dueDay };
}
/* ---- 消费者权益保障：保障金 / 先行赔付 / 投诉升级 ---- */
/* 补偿基数与客服投诉补偿同一口径（一般 30、要紧 80、很要紧 200），
 * 先行赔付与升级结清都在这个基数上乘倍数，不另编一套数。 */
function _lawCompOf(grade) { return grade >= 3 ? 200 : grade === 2 ? 80 : 30; }
function _lawGradeOf(c) {
  if (c && typeof c.grade === 'number') return Math.max(1, Math.min(3, Math.floor(c.grade)));
  const k = String((c && c.kind) || '');
  if (k.indexOf('食安') >= 0) return 3;
  if (k.indexOf('卫生') >= 0 || k.indexOf('1星') >= 0 || k.indexOf('一星') >= 0 ||
      k.indexOf('油烟') >= 0 || k.indexOf('噪音') >= 0 || k.indexOf('宣传不符') >= 0) return 2;
  return 1;
}
function _lawComplaints() {
  try {
    const list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.customers) ? GAME.state.customers.complaints : null;
    return Array.isArray(list) ? list : [];
  } catch (e) { return []; }
}
function _lawFindComplaint(id) { return _lawComplaints().find(c => c && String(c.id) === String(id)) || null; }
function _lawStoreName(storeId) {
  const s = _lawStores().find(x => String(x.id) === String(storeId));
  return s ? String(s.name || '门店') : '门店';
}
function _lawFundTarget() {
  const n = _lawStores().length || 8;
  return n * LAW_PARAMS.consumerFundPerStore;
}
function lawConsumerView() {
  lawTick();
  const st = lawState(false);
  const cu = st.consumer, today = _lawDay();
  const open = _lawComplaints().filter(c => c && !c.handled);
  const urgent = open.filter(c => _lawGradeOf(c) >= 2 || (typeof c.dueDay === 'number' && today > c.dueDay));
  return {
    fund: cu.fund, target: _lawFundTarget(), gap: Math.max(0, _lawFundTarget() - cu.fund),
    deposited: cu.deposited, withdrawn: cu.withdrawn, paidOut: cu.paidOut,
    payouts: cu.payouts.slice(), cases: cu.cases.slice(),
    openComplaints: open.length, urgentComplaints: urgent.length,
    urgentList: urgent.slice(0, 10).map(c => ({
      id: c.id, storeId: c.storeId, storeName: _lawStoreName(c.storeId), kind: c.kind,
      grade: _lawGradeOf(c), day: c.day, dueDay: (typeof c.dueDay === 'number' ? c.dueDay : null),
      advanceAmount: _lawCompOf(_lawGradeOf(c)) * LAW_PARAMS.consumerAdvanceRate,
      paid: (c.compensation > 0 || !!c.coupon || !!c.advancePaid),
    })),
  };
}
function lawConsumerDeposit(amount) {
  const amt = _lawRound100(Math.max(0, Math.floor(+amount) || 0));
  if (amt <= 0) { _lawToast('往保障金里存钱得定个数，先定金额再存。'); return { ok: false, reason: 'amount' }; }
  if (!_lawPayFirst(amt, '消费者保障金存入', '往保障金里存 ' + _lawMoney(amt))) return { ok: false, reason: 'cash', cost: amt };
  const st = lawState(true);
  st.consumer.fund += amt;
  st.consumer.deposited += amt;
  _lawLog(st, '往消费者保障金里存了 ' + _lawMoney(amt) + '，保障金现有 ' + _lawMoney(st.consumer.fund) + '，客人投诉要先行赔付时从这里出。');
  _lawToast('✔ 保障金已存入 ' + _lawMoney(amt) + '，现有 ' + _lawMoney(st.consumer.fund) + '。');
  return { ok: true, amount: amt, fund: st.consumer.fund, target: _lawFundTarget() };
}
function lawConsumerWithdraw(amount) {
  lawTick();
  const peek = lawState(false).consumer;
  const excess = peek.fund - _lawFundTarget();
  const amt = _lawRound100(Math.max(0, Math.floor(+amount) || 0));
  if (amt <= 0) return { ok: false, reason: 'amount' };
  if (excess <= 0) { _lawToast('保障金还没备够 ' + _lawMoney(_lawFundTarget()) + '，不能往外抽，客人那边得留着。'); return { ok: false, reason: 'floor', fund: peek.fund, target: _lawFundTarget() }; }
  if (amt > excess) { _lawToast('保障金只能抽超出备付的那部分，最多 ' + _lawMoney(excess) + '。'); return { ok: false, reason: 'excess', excess: excess }; }
  const st = lawState(true);
  st.consumer.fund -= amt;
  st.consumer.withdrawn += amt;
  _lawEarn(amt, '消费者保障金超出部分转回现金');
  _lawLog(st, '保障金超出备付的部分抽回现金 ' + _lawMoney(amt) + '，保障金还剩 ' + _lawMoney(st.consumer.fund) + '。');
  _lawToast('✔ 已抽回 ' + _lawMoney(amt) + '，保障金还剩 ' + _lawMoney(st.consumer.fund) + '。');
  return { ok: true, amount: amt, fund: st.consumer.fund };
}
/* 赔付先从保障金出，不够的从现金补；现金也不够就整笔不赔，
 * 不出现赔了一半客人还等着的账。 */
function _lawPayConsumer(st, amount, why) {
  const fundPart = Math.min(st.consumer.fund, amount);
  const cashPart = amount - fundPart;
  if (cashPart > 0) {
    const cash = _lawCash();
    if (cash == null || cash < cashPart) return null;
    if (!_lawSpend(cashPart, why)) return null;
  }
  st.consumer.fund -= fundPart;
  st.consumer.paidOut += amount;
  return { fundPart: fundPart, cashPart: cashPart };
}
/* 赔付落地后与客服投诉闭环接上：标已处理、两天后回访、印象回补
 * 与客服补偿同一份，客服那边看到已赔过就不会再补第二遍。 */
function _lawMarkComplaintPaid(c, amount, action) {
  c.compensation = amount;
  c.handled = true;
  c.handledDay = _lawDay();
  c.action = action;
  c.followupDue = _lawDay() + 2;
  c.followup = '待回访';
  try {
    if (typeof custAddImpulse === 'function') custAddImpulse(c.storeId, c.seg, _lawGradeOf(c), null, 'complaintComp');
  } catch (e) {}
}
function lawConsumerAdvancePay(complaintId) {
  lawTick();
  const c = _lawFindComplaint(complaintId);
  if (!c) { _lawToast('没找到这条投诉，先核对是哪位客人。'); return { ok: false, reason: 'none' }; }
  if (c.advancePaid || c.compensation > 0 || c.coupon) { _lawToast('这位客人已经赔过了，不重复赔。'); return { ok: false, reason: 'paid' }; }
  if (c.followup === '已确认满意') { _lawToast('客人已经确认满意了，这事翻篇了。'); return { ok: false, reason: 'closed' }; }
  const grade = _lawGradeOf(c);
  const amount = _lawCompOf(grade) * LAW_PARAMS.consumerAdvanceRate;
  const peekFund = lawState(false).consumer.fund;
  const cashNeeded = Math.max(0, amount - peekFund);
  const cash = _lawCash();
  if (cashNeeded > 0 && (cash == null || cash < cashNeeded)) {
    _lawToast('保障金只有 ' + _lawMoney(peekFund) + '，现金也不够补齐先行赔付的 ' + _lawMoney(amount) + '。先把保障金备上再赔。');
    return { ok: false, reason: 'cash', cost: amount, fund: peekFund };
  }
  const st = lawState(true);
  const pay = _lawPayConsumer(st, amount, '消费者先行赔付：' + _lawStoreName(c.storeId) + c.kind);
  if (!pay) return { ok: false, reason: 'cash', cost: amount };
  c.advancePaid = amount;
  _lawMarkComplaintPaid(c, amount, 'advancePay');
  st.consumer.payouts.unshift({ complaintId: String(c.id), storeName: _lawStoreName(c.storeId), kind: c.kind, amount: amount, fundPart: pay.fundPart, cashPart: pay.cashPart, day: _lawDay(), via: '先行赔付' });
  if (st.consumer.payouts.length > 60) st.consumer.payouts.length = 60;
  _lawLog(st, _lawStoreName(c.storeId) + '的「' + c.kind + '」投诉先行赔付 ' + _lawMoney(amount) + '（保障金出 ' + _lawMoney(pay.fundPart) + (pay.cashPart ? '，现金补 ' + _lawMoney(pay.cashPart) : '') + '），客人先拿到钱，店里再慢慢核，两天后回访。');
  _lawFeed(_lawStoreName(c.storeId) + '一位客人投诉「' + c.kind + '」，法务先行赔付 ' + _lawMoney(amount) + '，客人气先消了。');
  _lawToast('✔ 已先行赔付 ' + _lawMoney(amount) + '，保障金还剩 ' + _lawMoney(st.consumer.fund) + '，两天后回访这位客人。');
  return { ok: true, amount: amount, fundPart: pay.fundPart, cashPart: pay.cashPart, fund: st.consumer.fund, grade: grade };
}
function lawConsumerEscalate(complaintId) {
  lawTick();
  const c = _lawFindComplaint(complaintId);
  if (!c) { _lawToast('没找到这条投诉，先核对是哪位客人。'); return { ok: false, reason: 'none' }; }
  const today = _lawDay(), grade = _lawGradeOf(c);
  const overdue = !c.handled && typeof c.dueDay === 'number' && today > c.dueDay;
  const unhappy = c.followup === '客人仍不满意';
  if (!overdue && !unhappy && !(grade >= 3 && !c.handled)) {
    _lawToast('这条投诉还没到升级的时候，店里和客服先跟进，拖过期限或客人回访不满意再升级到法务。');
    return { ok: false, reason: 'early' };
  }
  const peekCases = lawState(false).consumer.cases;
  if (peekCases.some(x => x.complaintId === String(c.id) && x.status === '处理中')) {
    _lawToast('这条投诉已经升级到法务盯着了，先等这边的结果。');
    return { ok: false, reason: 'dup' };
  }
  if (!_lawPayFirst(LAW_PARAMS.consumerEscalateFee, '投诉升级受理：' + _lawStoreName(c.storeId) + c.kind, '把这条投诉升级到法务')) return { ok: false, reason: 'cash', cost: LAW_PARAMS.consumerEscalateFee };
  const st = lawState(true);
  const kase = {
    id: 'consumer-' + (++st.seq), complaintId: String(c.id), storeName: _lawStoreName(c.storeId),
    kind: c.kind, grade: grade, status: '处理中', dueDay: today + LAW_PARAMS.consumerEscalateDays,
    settled: 0, noted: false, openDay: today,
  };
  st.consumer.cases.unshift(kase);
  if (st.consumer.cases.length > 60) st.consumer.cases.length = 60;
  c.stage = Math.min(2, (typeof c.stage === 'number' ? c.stage : 0) + 1);
  try {
    const tk = (GAME.state.cross && GAME.state.cross.task) || null;
    if (Array.isArray(tk)) tk.unshift({ name: '法务盯办升级投诉：' + kase.storeName + '（' + c.kind + '）', dept: '法务合规中心', owner: '吴律师', due: kase.dueDay, pr: 0 });
  } catch (e) {}
  _lawLog(st, kase.storeName + '的「' + c.kind + '」投诉升级到法务盯办，受理费 ' + _lawMoney(LAW_PARAMS.consumerEscalateFee) + '，' + LAW_PARAMS.consumerEscalateDays + ' 天内给客人一个说法。');
  _lawFeed(kase.storeName + '一条「' + c.kind + '」投诉升级了，吴律师亲自盯着。');
  _lawToast('✔ 投诉已升级到法务盯办，花了 ' + _lawMoney(LAW_PARAMS.consumerEscalateFee) + '，' + LAW_PARAMS.consumerEscalateDays + ' 天内办结。');
  return { ok: true, case: kase, cost: LAW_PARAMS.consumerEscalateFee, days: LAW_PARAMS.consumerEscalateDays, dueDay: kase.dueDay };
}
/* ---- 二期日界结算（由 lawTick 调用，幂等） ---- */
function _lawTickLicenses(st, today, out) {
  st.licenses.forEach(l => {
    const t = LAW_LICENSE_TYPES[l.type];
    if (l.status === '年检中' && l.dueDay != null && l.dueDay <= today) {
      l.status = '有效';
      l.dueDay = null;
      l.expiryDay = Math.max(l.expiryDay, today) + t.termDays;
      l.renewals += 1;
      l.reminded30 = false;
      _lawRefreshStoreCert(st, l.storeId, today);
      _lawLog(st, l.storeName + '的' + t.label + '年检办结，有效期到 ' + _lawDate(l.expiryDay) + '。');
      _lawFeed(l.storeName + '的' + t.label + '年检办结了，证照齐全。');
      out.licenses.push(l);
    }
    if (l.status === '有效' && l.expiryDay < today) {
      l.status = '已过期';
      l.fineDue = t.fine;
      _lawRefreshStoreCert(st, l.storeId, today);
      _lawLog(st, l.storeName + '的' + t.label + '过期了还没年检，要交罚款 ' + _lawMoney(t.fine) + '，补办还要加收五成。');
      _lawFeed(l.storeName + '的' + t.label + '过期了，吴律师催着赶紧补办，还要交罚款。');
      out.licenses.push(l);
    }
    if (l.status === '有效' && !l.reminded30 && l.expiryDay - today <= 30 && l.expiryDay >= today) {
      l.reminded30 = true;
      _lawFeed(l.storeName + '的' + t.label + '还有 ' + (l.expiryDay - today) + ' 天到期，记得提前办年检。');
    }
    if (l.fineDue > 0) {
      if (_lawSpend(l.fineDue, '证照过期罚款：' + l.storeName + t.label)) {
        l.finePaid += l.fineDue;
        _lawLog(st, l.storeName + '的' + t.label + '过期罚款 ' + _lawMoney(l.fineDue) + ' 已交清。');
        l.fineDue = 0;
      }
    }
  });
}
function _lawTickAds(st, today, out) {
  st.ads.forEach(ad => {
    if (ad.status === '审查中' && ad.dueDay != null && ad.dueDay <= today) {
      const check = lawAdCheckCopy(ad.copy);
      ad.dueDay = null;
      ad.violations = check.violations;
      if (check.ok) {
        ad.status = '审查通过';
        _lawLog(st, '广告稿「' + ad.title + '」审查通过，文案没毛病，可以投放了。');
        _lawFeed('广告稿「' + ad.title + '」审过了，可以投放。');
      } else {
        ad.status = '已拦截';
        _lawLog(st, '广告稿「' + ad.title + '」被吴律师拦下了：' + check.violations.map(v => v.why).join('；') + '。改好文案重新送审。');
        _lawFeed('广告稿「' + ad.title + '」被法务拦下了，文案里有不能用的说法。');
      }
      out.ads.push(ad);
    }
    if (ad.status === '改文案中' && ad.dueDay != null && ad.dueDay <= today) {
      ad.copy = _lawAdFixedCopy(ad.copy);
      ad.status = '待审查';
      ad.dueDay = null;
      ad.violations = [];
      _lawLog(st, '「' + ad.title + '」文案改好了：「' + ad.copy + '」重新送审，审过才能投放。');
      _lawFeed('「' + ad.title + '」文案改好了，等重新审查。');
      out.ads.push(ad);
    }
    if (ad.status === '投放中' && ad.dueDay != null && ad.dueDay <= today) {
      ad.status = '已投完';
      ad.dueDay = null;
      _lawLog(st, '广告「' + ad.title + '」这一轮投完了，前后花了 ' + _lawMoney(ad.cost) + '。');
      out.ads.push(ad);
    }
  });
}
function _lawTickConsumer(st, today, out) {
  st.consumer.cases.forEach(kase => {
    if (kase.status !== '处理中' || kase.dueDay > today) return;
    const c = _lawFindComplaint(kase.complaintId);
    if (c && (c.compensation > 0 || c.coupon || c.advancePaid)) {
      kase.status = '已办结';
      kase.settled = c.compensation || c.advancePaid || 0;
      _lawLog(st, kase.storeName + '升级的「' + kase.kind + '」投诉办结了，客人已经拿到赔付，法务这边结案。');
      out.consumer.push(kase);
      return;
    }
    const amount = _lawCompOf(kase.grade) * LAW_PARAMS.consumerSettleRate;
    const pay = _lawPayConsumer(st, amount, '投诉升级结清赔付：' + kase.storeName + kase.kind);
    if (!pay) {
      if (!kase.noted) {
        kase.noted = true;
        _lawLog(st, kase.storeName + '升级的「' + kase.kind + '」投诉到了结清日子，保障金和现金都不够赔 ' + _lawMoney(amount) + '，先把钱备上，法务这边继续盯着。');
        _lawFeed(kase.storeName + '一条升级投诉等着赔付，保障金不够，吴律师催着备钱。');
      }
      return;
    }
    kase.status = '已办结';
    kase.settled = amount;
    if (c) _lawMarkComplaintPaid(c, amount, 'escalateSettle');
    st.consumer.payouts.unshift({ complaintId: kase.complaintId, storeName: kase.storeName, kind: kase.kind, amount: amount, fundPart: pay.fundPart, cashPart: pay.cashPart, day: today, via: '升级结清' });
    if (st.consumer.payouts.length > 60) st.consumer.payouts.length = 60;
    _lawLog(st, kase.storeName + '升级的「' + kase.kind + '」投诉结清了，赔付 ' + _lawMoney(amount) + '（保障金出 ' + _lawMoney(pay.fundPart) + (pay.cashPart ? '，现金补 ' + _lawMoney(pay.cashPart) : '') + '），两天后回访客人。');
    _lawFeed(kase.storeName + '升级投诉结清了，赔付 ' + _lawMoney(amount) + ' 已到客人手里。');
    out.consumer.push(kase);
  });
}

/* 日界结算：审查审完、合同到期、协商/仲裁出结果、商标续展与申请办结、
 * 取证/投诉/诉讼落地。幂等：状态一变就不再重复结算、入账。无状态时
 * 直接返回，绝不因结算把键建出来。 */
function lawTick(day) {
  const out = { reviewed: [], expired: [], claims: [], trademark: null, applications: [], ipCases: [], licenses: [], ads: [], consumer: [] };
  if (!_lawHasState()) return out;
  const st = lawState(true);
  const today = (day == null) ? _lawDay() : Math.floor(+day);
  st.contracts.forEach(c => {
    if (c.status === '审查中' && c.reviewDue != null && c.reviewDue <= today) {
      c.status = '待签署';
      c.reviewDue = null;
      c.history.unshift({ day: today, text: '法务审查通过，等用印签署' });
      _lawLog(st, '「' + c.label + '」法务审查通过，条款没大问题，等老板点头用印。');
      _lawFeed('「' + c.label + '」审完了，吴律师说可以签，等用印。');
      out.reviewed.push(c);
    }
    if (c.status === '履约中' && c.endDay < today) {
      c.status = '已到期';
      c.history.unshift({ day: today, text: '合同到期' });
      _lawLog(st, '「' + c.label + '」到期了（' + _lawDate(c.endDay) + '），不续签的话和' + c.counterparty + '的合作就到此为止。');
      _lawFeed('「' + c.label + '」到期了，要续签得抓紧，对方是' + c.counterparty + '。');
      out.expired.push(c);
    }
  });
  st.claims.forEach(claim => {
    if (claim.status === '协商中' && claim.dueDay != null && claim.dueDay <= today) {
      if (claim.evidence >= LAW_PARAMS.negotiateEvidenceLine) {
        claim.recovered = Math.round(claim.amount * LAW_PARAMS.negotiateSettleRate);
        claim.outcome = '协商赔付';
        claim.status = '已结案';
        if (claim.recovered > 0) _lawEarn(claim.recovered, '违约索赔协商赔付：' + claim.title);
        const c = _lawFindContract(st, claim.contractId);
        if (c) c.risk = Math.max(0, c.risk - 25);
        _lawLog(st, '和' + claim.counterparty + '谈成了：「' + claim.title + '」赔 ' + _lawMoney(claim.recovered) + ' 和解，钱已入账。');
        _lawFeed(claim.counterparty + '认赔了，' + _lawMoney(claim.recovered) + ' 已入账，「' + claim.title + '」和解结案。');
      } else {
        claim.status = '协商未果';
        _lawLog(st, '和' + claim.counterparty + '没谈拢，对方只肯赔个零头。「' + claim.title + '」要么仲裁，要么认栽。');
        _lawFeed('和' + claim.counterparty + '协商未果，吴律师建议走仲裁。');
      }
      claim.dueDay = null;
      out.claims.push(claim);
    }
    if (claim.status === '仲裁中' && claim.dueDay != null && claim.dueDay <= today) {
      if (claim.evidence >= 65) { claim.outcome = '仲裁胜诉'; claim.recovered = Math.round(claim.amount * LAW_PARAMS.arbitrationWinRate); }
      else if (claim.evidence >= 50) { claim.outcome = '仲裁部分胜诉'; claim.recovered = Math.round(claim.amount * LAW_PARAMS.arbitrationPartRate); }
      else { claim.outcome = '仲裁败诉'; claim.recovered = 0; }
      claim.status = '已结案';
      claim.dueDay = null;
      if (claim.recovered > 0) _lawEarn(claim.recovered, '违约索赔仲裁赔付：' + claim.title);
      const c = _lawFindContract(st, claim.contractId);
      if (c && claim.recovered > 0) c.risk = Math.max(0, c.risk - 25);
      _lawLog(st, '「' + claim.title + '」仲裁裁决：' + claim.outcome + (claim.recovered ? '，' + claim.counterparty + '赔 ' + _lawMoney(claim.recovered) + ' 已入账' : '，索赔的钱一分没拿到，前后花的 ' + _lawMoney(claim.costs) + ' 打了水漂') + '。');
      _lawFeed('「' + claim.title + '」仲裁' + (claim.recovered ? '赢了，赔付 ' + _lawMoney(claim.recovered) + ' 已入账' : '输了，索赔没成') + '。');
      out.claims.push(claim);
    }
  });
  const tm = st.ip.trademark;
  if (tm.status === '续展中' && tm.renewDue != null && tm.renewDue <= today) {
    tm.status = '已注册';
    tm.renewDue = null;
    tm.renewals += 1;
    tm.expiryDay = Math.max(tm.expiryDay, today) + LAW_PARAMS.trademarkTermDays;
    _lawLog(st, '「行无疆」商标续展办结，又续了十年，到 ' + _lawDate(tm.expiryDay) + '。');
    _lawFeed('「行无疆」商标续展办结，招牌再稳十年。');
    out.trademark = tm;
  } else if (tm.status === '已注册' && tm.expiryDay < today) {
    tm.status = '已过期';
    _lawLog(st, '「行无疆」商标过期了还没续，招牌眼下没人护着，得赶紧补续展。');
    _lawFeed('「行无疆」商标过期了，吴律师催着赶紧补续展。');
    out.trademark = tm;
  }
  st.ip.applications.forEach(app => {
    if (app.status !== '申请中' || app.dueDay == null || app.dueDay > today) return;
    app.status = app.kind === 'patent' ? '已授权' : '已注册';
    app.expiryDay = today + LAW_PARAMS.trademarkTermDays;
    app.dueDay = null;
    _lawLog(st, (app.kind === 'patent' ? '专利' : '商标') + '「' + app.name + '」' + app.status + '了，有效期到 ' + _lawDate(app.expiryDay) + '。');
    _lawFeed('「' + app.name + '」' + (app.kind === 'patent' ? '专利授权' : '商标注册') + '下来了。');
    out.applications.push(app);
  });
  st.ip.cases.forEach(kase => {
    if (kase.status === '取证中' && kase.dueDay != null && kase.dueDay <= today) {
      kase.status = '待投诉';
      kase.dueDay = null;
      kase.evidence = Math.min(100, kase.evidence + LAW_PARAMS.evidenceGain);
      _lawLog(st, '「' + kase.title + '」证据齐了：招牌照片、公证购买小票都在，证据够硬，可以投诉也可以起诉。');
      out.ipCases.push(kase);
    }
    if (kase.status === '投诉中' && kase.dueDay != null && kase.dueDay <= today) {
      kase.dueDay = null;
      if (kase.evidence >= LAW_PARAMS.complainEvidenceLine) {
        kase.recovered = Math.round(kase.amount * LAW_PARAMS.complainPayRate);
        kase.outcome = '投诉成立，招牌下架';
        kase.status = '已结案';
        if (kase.recovered > 0) _lawEarn(kase.recovered, '仿冒招牌投诉赔付：' + kase.title);
        _lawLog(st, '投诉成立：「' + kase.title + '」的仿冒招牌被摘了，对方赔了 ' + _lawMoney(kase.recovered) + '，钱已入账。');
        _lawFeed('仿冒招牌摘下来了，对方赔了 ' + _lawMoney(kase.recovered) + '。');
      } else {
        kase.status = '待诉讼';
        _lawLog(st, '投诉没压住「' + kase.title + '」，对方还在挂着仿冒招牌。吴律师说证据再补补，或者直接起诉。');
        _lawFeed('投诉没压住仿冒招牌，吴律师建议起诉。');
      }
      out.ipCases.push(kase);
    }
    if (kase.status === '诉讼中' && kase.dueDay != null && kase.dueDay <= today) {
      kase.dueDay = null;
      if (kase.evidence >= 60) {
        kase.recovered = Math.round(kase.amount * LAW_PARAMS.sueWinRate);
        kase.outcome = '诉讼胜诉，招牌下架';
        if (kase.recovered > 0) _lawEarn(kase.recovered, '仿冒招牌诉讼赔付：' + kase.title);
        _lawLog(st, '「' + kase.title + '」官司赢了：仿冒招牌摘掉，对方赔 ' + _lawMoney(kase.recovered) + ' 已入账。');
        _lawFeed('仿冒招牌官司赢了，赔付 ' + _lawMoney(kase.recovered) + ' 已入账，招牌也摘了。');
      } else {
        kase.recovered = 0;
        kase.outcome = '诉讼败诉';
        _lawLog(st, '「' + kase.title + '」官司输了，证据不够硬，前后花的 ' + _lawMoney(kase.costs) + ' 打了水漂，招牌还挂着。');
        _lawFeed('仿冒招牌官司输了，证据不够硬，吴律师说下次先取证再动手。');
      }
      kase.status = '已结案';
      out.ipCases.push(kase);
    }
  });
  _lawTickLicenses(st, today, out);
  _lawTickAds(st, today, out);
  _lawTickConsumer(st, today, out);
  return out;
}
if (typeof GAME !== 'undefined' && GAME.mut) GAME.mut.law = {
  state: lawState, contracts: lawContracts, claims: lawClaims, ip: lawIPView, overview: lawOverview,
  createContract: lawCreateContract, startReview: lawStartReview, signContract: lawSignContract,
  renewContract: lawRenewContract, amendContract: lawAmendContract, terminateContract: lawTerminateContract,
  payInstallment: lawPayInstallment, deferPayment: lawDeferPayment, checkBreach: lawCheckBreach,
  sendClaimLetter: lawSendClaimLetter, negotiateClaim: lawNegotiateClaim, startArbitration: lawStartArbitration,
  renewTrademark: lawRenewTrademark, applyIP: lawApplyIP, collectEvidence: lawCollectEvidence,
  complainInfringement: lawComplainInfringement, sueInfringement: lawSueInfringement,
  licenses: lawLicenses, licenseCalendar: lawLicenseCalendar, renewLicense: lawRenewLicense,
  ads: lawAds, adCheckCopy: lawAdCheckCopy, adCreate: lawAdCreate, adReview: lawAdReview,
  adFix: lawAdFix, adLaunch: lawAdLaunch,
  consumer: lawConsumerView, consumerDeposit: lawConsumerDeposit, consumerWithdraw: lawConsumerWithdraw,
  consumerAdvancePay: lawConsumerAdvancePay, consumerEscalate: lawConsumerEscalate,
  tick: lawTick, restore: lawRestore,
};

/* ---------- 界面：renderLawContracts(el, B, dept) ----------
 * el 为容器元素（集成组在法务合规中心页签内调用），B/dept 仅作上下文
 * 兼容可不传。文案只写法务的事：合同、对方、到期、索赔、招牌。 */
function renderLawContracts(el, B, dept) {
  if (!el) return;
  lawTick();
  const ov = lawOverview();
  const contracts = lawContracts();
  const claims = lawClaims();
  const ip = lawIPView();
  const today = _lawDay();
  /* v2.61 孤儿清理：btn 原有 arg 参数从无调用方传非空值、handler 也不读，
   * data-law-arg 属性与 arg 参数一并删除，red 提前为第四参。 */
  const btn = (act, id, text, red) => '<button class="actBtn' + (red ? ' red' : '') + '" data-law-act="' + act + '" data-law-id="' + _lawEsc(id) + '">' + text + '</button>';
  let html = '<h4>合同与法务</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">吴律师盯着全公司的合同：哪份快到期、哪家对方不老实、招牌有没有被人仿冒，都摆在这儿。眼下履约中的合同 ' + ov.activeCount + ' 份、合计 ' + _lawMoney(ov.activeAmount) + '；90 天内到期的有 ' + ov.expiring90.length + ' 份' +
    (ov.openClaimCount ? '；还有 ' + ov.openClaimCount + ' 笔索赔在走，涉案 ' + _lawMoney(ov.openClaimAmount) : '') +
    (ov.inSuitAmount ? '，其中在仲裁诉讼里的 ' + _lawMoney(ov.inSuitAmount) : '') +
    (ov.recoveredTotal ? '。到今天为止索赔和维权一共拿回 ' + _lawMoney(ov.recoveredTotal) + '，都进了账。' : '。') + '</div>';
  html += '<div class="kpiRow">' + [
    ['履约中合同', ov.activeCount + ' 份'],
    ['合同总金额', _lawMoney(ov.activeAmount)],
    ['30 天内到期', ov.expiring30.length + ' 份'],
    ['60 天内到期', ov.expiring60.length + ' 份'],
    ['90 天内到期', ov.expiring90.length + ' 份'],
    ['在诉金额', _lawMoney(ov.inSuitAmount)],
  ].map(k => '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:17px">' + k[1] + '</div></div>').join('') + '</div>';
  if (ov.expiring90.length) {
    html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>快到期的合同</h4>' +
      ov.expiring90.map(c => '<div class="kvR"><span><b>' + _lawEsc(c.label) + '</b>（' + _lawEsc(c.counterparty) + '）</span><span style="color:' + (c.daysLeft <= 30 ? '#FF9D9D' : '#F5C86B') + ';font-weight:800">' + _lawDate(c.endDay) + ' 到期 · 还剩 ' + c.daysLeft + ' 天</span></div>').join('') +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">续签要花钱也要谈，拖到过期再谈，对方开价就硬了。</div></div>';
  }
  /* 新建合同 */
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>新签一份合同</h4><div class="formGrid">' +
    '<div><label>合同类型</label><select id="lawNewType">' + Object.keys(LAW_TYPES).map(k => '<option value="' + k + '">' + LAW_TYPES[k].label + '</option>').join('') + '</select></div>' +
    '<div><label>金额档位</label><select id="lawNewTier"><option value="0">小额</option><option value="1" selected>中额</option><option value="2">大额</option></select></div>' +
    '<div><label>&nbsp;</label><button class="actBtn" data-law-act="create">起草合同</button></div></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">起草不花钱，送法务审查要花审查费、等几天，审完才能用印签署。金额越大，审查费越高、对方出幺蛾子的可能也越大。</div></div>';
  /* 合同台账 */
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>合同台账</h4><table class="pl"><tr><th>合同</th><th>对方</th><th class="r">金额</th><th class="r">起止</th><th>状态</th><th></th></tr>' +
    contracts.map(c => {
      let actions = '';
      if (c.status === '草稿') actions = btn('review', c.id, '送法务审查 · ' + _lawMoney(c.reviewFee) + ' / ' + c.reviewDays + ' 天') + ' ' + btn('terminate', c.id, '撤回作废');
      else if (c.status === '审查中') actions = '<span style="color:#F5C86B;font-size:12px;font-weight:800">审查中 · 还剩 ' + Math.max(0, (c.reviewDue || today) - today) + ' 天</span>';
      else if (c.status === '待签署') actions = btn('sign', c.id, '用印签署') + ' ' + btn('terminate', c.id, '撤回作废');
      else if (c.status === '履约中' || c.status === '已到期') {
        actions = btn('renew', c.id, '续签一年 · ' + _lawMoney(c.renewFee)) + ' ' +
          (c.status === '履约中' ? btn('amend-up', c.id, '金额加一成') + ' ' + btn('amend-down', c.id, '金额减一成') + ' ' + btn('amend-extend', c.id, '期限加半年') + ' ' +
            btn('pay', c.id, '付当期款 ' + _lawMoney(c.installment + c.lateFee)) + ' ' + btn('defer', c.id, '延期付款') + ' ' +
            btn('check', c.id, '核查对方履约 · ' + _lawMoney(LAW_PARAMS.checkFee)) + ' ' : '') +
          btn('terminate', c.id, '提前终止 · 违约金 ' + _lawMoney(c.terminatePenalty), true);
      }
      const payNote = c.status === '履约中' && c.nextPayDay != null
        ? '<div style="font-size:11px;font-weight:700;color:' + (c.overdueDays ? '#FF9D9D' : 'var(--mut)') + '">' + (c.overdueDays ? '当期款已逾期 ' + c.overdueDays + ' 天，滞纳金 ' + _lawMoney(c.lateFee) : '下一期付款 ' + _lawDate(c.nextPayDay) + ' · ' + _lawMoney(c.installment)) + '</div>' : '';
      return '<tr><td><b>' + _lawEsc(c.label) + '</b><div style="font-size:11px;color:var(--mut);font-weight:700">' + c.typeLabel + (c.renewals ? ' · 已续签 ' + c.renewals + ' 次' : '') + (c.changes ? ' · 变更 ' + c.changes + ' 次' : '') + (c.apprId ? ' · 审批单已关联' : '') + '</div>' + payNote + '</td>' +
        '<td>' + _lawEsc(c.counterparty) + '</td><td class="r">' + _lawMoney(c.amount) + '</td>' +
        '<td class="r">' + _lawDate(c.startDay) + '<br>到 ' + _lawDate(c.endDay) + (c.status === '履约中' ? '<br><span style="color:' + (c.daysLeft <= 30 ? '#FF9D9D' : 'var(--mut)') + '">还剩 ' + c.daysLeft + ' 天</span>' : '') + '</td>' +
        '<td><span class="pill' + (c.status === '履约中' ? '' : c.status === '已终止' ? ' warn' : ' mid') + '">' + c.status + '</span></td>' +
        '<td class="r">' + actions + '</td></tr>';
    }).join('') + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">变更补充协议一档 ' + '花变更费' + '；提前终止要付违约金，剩余期限越长付得越多。付款拖了要付滞纳金，拖得越久对方越不信任我们。</div></div>';
  /* 索赔 */
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>违约索赔</h4>';
  if (!claims.length) html += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有索赔在走。哪家对方不老实，在台账里点「核查对方履约」，查出实锤就能发函索赔。</div>';
  html += claims.map(claim => {
    let action = '';
    if (claim.status === '已发现') action = btn('letter', claim.id, '发律师函 · ' + _lawMoney(LAW_PARAMS.letterFee), true);
    else if (claim.status === '已发函') action = btn('negotiate', claim.id, '坐下来协商') + ' ' + btn('arbitrate', claim.id, '直接仲裁', true);
    else if (claim.status === '协商中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">协商中 · 还剩 ' + Math.max(0, (claim.dueDay || today) - today) + ' 天</span>';
    else if (claim.status === '协商未果') action = btn('arbitrate', claim.id, '申请仲裁', true);
    else if (claim.status === '仲裁中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">仲裁中 · 还剩 ' + Math.max(0, (claim.dueDay || today) - today) + ' 天裁决</span>';
    const detail = claim.status === '已结案'
      ? _lawEsc(claim.outcome || '已结案') + (claim.recovered ? '，拿回 ' + _lawMoney(claim.recovered) + ' 已入账' : '，索赔的钱没拿到') + '；前后花了 ' + _lawMoney(claim.costs) + '。'
      : _lawEsc(claim.breachWhat || '对方违约') + '。索赔 ' + _lawMoney(claim.amount) + '，证据' + (claim.evidence >= 75 ? '很硬，协商多半能谈成' : claim.evidence >= 65 ? '扎实，仲裁有把握' : '一般，硬打有风险') + '；已花 ' + _lawMoney(claim.costs) + '。';
    return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _lawEsc(claim.title) + ' · ' + _lawEsc(claim.counterparty) + '</span><span class="pill mid">' + claim.status + '</span><span style="margin-left:auto">' + action + '</span></div><div class="rc">' + detail + '</div></div>';
  }).join('') + '</div>';
  /* 知识产权 */
  const tm = ip.trademark;
  html += '<div class="miniCard glass"><h4>招牌与知识产权</h4>' +
    '<div class="kvR"><span><b>「' + _lawEsc(tm.name) + '」商标</b><span style="color:var(--mut);font-size:11.5px"> — ' + _lawDate(tm.expiryDay) + ' 到期' + (tm.daysLeft >= 0 ? '，还剩 ' + tm.daysLeft + ' 天' : '，已经过期') + (tm.renewals ? '，已续展 ' + tm.renewals + ' 次' : '') + '</span></span>' +
    (tm.status === '续展中'
      ? '<span style="color:#F5C86B;font-size:12px;font-weight:800">续展中 · 还剩 ' + Math.max(0, (tm.renewDue || today) - today) + ' 天办结</span>'
      : '<span class="pill' + (tm.daysLeft <= 90 ? ' warn' : '') + '">' + tm.status + '</span>' + btn('tm-renew', '', '续展商标 · ' + _lawMoney(LAW_PARAMS.trademarkRenewFee))) + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:10px 0">' +
    btn('apply-tm', '', '申请新商标 · ' + _lawMoney(LAW_PARAMS.applyFees.trademark)) +
    btn('apply-patent', '', '申请专利 · ' + _lawMoney(LAW_PARAMS.applyFees.patent)) + '</div>' +
    (ip.applications.length ? ip.applications.map(a => '<div class="kvR"><span>' + (a.kind === 'patent' ? '专利' : '商标') + '「' + _lawEsc(a.name) + '」</span><span style="color:var(--mut);font-size:12px;font-weight:700">' + a.status + (a.status === '申请中' && a.dueDay != null ? ' · 还剩 ' + Math.max(0, a.dueDay - today) + ' 天出结果' : a.expiryDay ? ' · 有效期到 ' + _lawDate(a.expiryDay) : '') + '</span></div>').join('') : '') +
    ip.cases.map(kase => {
      let action = '';
      if (kase.status === '已发现') action = btn('ip-evidence', kase.id, '先取证 · ' + _lawMoney(LAW_PARAMS.evidenceFee)) + ' ' + btn('ip-complain', kase.id, '直接投诉') + ' ' + btn('ip-sue', kase.id, '直接起诉', true);
      else if (kase.status === '取证中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">取证中 · 还剩 ' + Math.max(0, (kase.dueDay || today) - today) + ' 天</span>';
      else if (kase.status === '待投诉') action = btn('ip-complain', kase.id, '投诉摘招牌 · ' + _lawMoney(LAW_PARAMS.complainFee)) + ' ' + btn('ip-sue', kase.id, '起诉索赔', true);
      else if (kase.status === '投诉中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">投诉处理中 · 还剩 ' + Math.max(0, (kase.dueDay || today) - today) + ' 天</span>';
      else if (kase.status === '待诉讼') action = btn('ip-sue', kase.id, '起诉索赔', true);
      else if (kase.status === '诉讼中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">诉讼中 · 还剩 ' + Math.max(0, (kase.dueDay || today) - today) + ' 天判决</span>';
      const detail = kase.status === '已结案'
        ? _lawEsc(kase.outcome || '已结案') + (kase.recovered ? '，拿回 ' + _lawMoney(kase.recovered) + ' 已入账' : '') + '；前后花了 ' + _lawMoney(kase.costs) + '。'
        : _lawEsc(kase.shop) + '，招牌和我们家像得客人直犯迷糊。索赔 ' + _lawMoney(kase.amount) + '，证据' + (kase.evidence >= 75 ? '够硬' : '还差点，先取证更稳') + '。';
      return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _lawEsc(kase.title) + '</span><span class="pill mid">' + kase.status + '</span><span style="margin-left:auto">' + action + '</span></div><div class="rc">' + detail + '</div></div>';
    }).join('') +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">商标到期不续，招牌就没人护着，仿冒的会越来越多。维权先取证再动手，证据够硬投诉就能摘招牌，证据薄硬打官司容易输。</div></div>';
  /* ---- v2.47 二期：证照日历 / 广告审查 / 消费者保障 ---- */
  const cal = lawLicenseCalendar();
  const licSoon = cal.expired.concat(cal.renewing, cal.due90.filter(l => cal.expired.indexOf(l) < 0));
  html += '<div class="miniCard glass" style="margin-top:12px"><h4>各店证照日历</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:8px">' +
    (cal.total ? cal.storeCount + ' 家店共 ' + cal.total + ' 张证照：食品经营许可证、消防年检、员工健康证。' : '还没有门店证照记进来。') +
    (cal.expired.length ? '眼下有 ' + cal.expired.length + ' 张已经过期，得赶紧补办，还要交罚款。' : '') +
    (cal.due30.length ? '30 天内到期的有 ' + cal.due30.length + ' 张，' : '') +
    (cal.due90.length ? '三个月内到期的有 ' + cal.due90.length + ' 张，提前办年检不慌。' : '近三个月没有要到期的证照。') +
    (cal.finePaidTotal ? '到今天为止证照过期罚款一共交了 ' + _lawMoney(cal.finePaidTotal) + '。' : '') + '</div>';
  if (licSoon.length) {
    html += '<table class="pl"><tr><th>门店</th><th>证照</th><th class="r">到期</th><th>状态</th><th></th></tr>' +
      licSoon.map(l => {
        let action = '';
        if (l.status === '年检中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">年检中 · 还剩 ' + Math.max(0, (l.dueDay || today) - today) + ' 天办结</span>';
        else action = btn('lic-renew', l.id, (l.status === '已过期' ? '过期补办 · ' : '办年检续期 · ') + _lawMoney(l.fee) + ' / ' + l.days + ' 天', l.status === '已过期');
        return '<tr><td><b>' + _lawEsc(l.storeName) + '</b></td><td>' + l.typeLabel + (l.renewals ? '<div style="font-size:11px;color:var(--mut);font-weight:700">已年检续期 ' + l.renewals + ' 次</div>' : '') + '</td>' +
          '<td class="r">' + _lawDate(l.expiryDay) + '<br><span style="color:' + (l.daysLeft < 0 ? '#FF9D9D' : l.daysLeft <= 30 ? '#F5C86B' : 'var(--mut)') + '">' + (l.daysLeft < 0 ? '已过期 ' + (-l.daysLeft) + ' 天' : '还剩 ' + l.daysLeft + ' 天') + '</span></td>' +
          '<td><span class="pill' + (l.status === '已过期' ? ' warn' : l.status === '年检中' ? ' mid' : '') + '">' + l.status + '</span>' + (l.fineDue ? '<div style="font-size:11px;color:#FF9D9D;font-weight:800">罚款 ' + _lawMoney(l.fineDue) + ' 待交</div>' : '') + '</td>' +
          '<td class="r">' + action + '</td></tr>';
      }).join('') + '</table>';
  } else if (cal.total) {
    html += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">各店证照都在有效期内，吴律师盯着到期日子，临近了会提醒。</div>';
  }
  html += '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">年检要花钱也要等几天，提前三个月内就能办。拖过期要交罚款，补办还加收五成，门店证照也会标成过期，客人看见心里犯嘀咕。</div></div>';
  /* 广告审查 */
  const ads = lawAds();
  html += '<div class="miniCard glass" style="margin-top:12px"><h4>广告稿审查</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:8px">广告投出去之前先过吴律师这一关：「第一」「最佳」这类极限词、治病功效、带条件的「免费」，查到就拦下，改好重新审，审过才能投放。' +
    (ov.adBlocked ? '眼下有 ' + ov.adBlocked + ' 稿被拦着等改文案。' : '') + (ov.adRunning ? '有 ' + ov.adRunning + ' 稿正在投放。' : '') + '</div>' +
    '<div class="formGrid"><div><label>广告标题</label><input id="lawAdTitle" placeholder="比如：冬日新菜海报"></div>' +
    '<div><label>广告文案</label><input id="lawAdCopy" placeholder="写客人会看到的那句话"></div>' +
    '<div><label>&nbsp;</label><button class="actBtn" data-law-act="ad-create">交广告稿</button></div></div>';
  html += ads.map(ad => {
    let action = '';
    if (ad.status === '待审查') action = btn('ad-review', ad.id, '送审查 · ' + _lawMoney(LAW_PARAMS.adReviewFee) + ' / ' + LAW_PARAMS.adReviewDays + ' 天');
    else if (ad.status === '审查中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">审查中 · 还剩 ' + Math.max(0, (ad.dueDay || today) - today) + ' 天</span>';
    else if (ad.status === '已拦截') action = btn('ad-fix', ad.id, '改文案 · ' + _lawMoney(LAW_PARAMS.adFixFee) + ' / ' + LAW_PARAMS.adFixDays + ' 天', true);
    else if (ad.status === '改文案中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">改文案中 · 还剩 ' + Math.max(0, (ad.dueDay || today) - today) + ' 天</span>';
    else if (ad.status === '审查通过') action = btn('ad-launch', ad.id, '投放 ' + LAW_PARAMS.adLaunchDays + ' 天 · ' + _lawMoney(LAW_PARAMS.adLaunchFee));
    else if (ad.status === '投放中') action = '<span style="color:#7BC98F;font-size:12px;font-weight:800">投放中 · 还剩 ' + Math.max(0, (ad.dueDay || today) - today) + ' 天</span>';
    const detail = '「' + _lawEsc(ad.copy) + '」' +
      (ad.status === '已拦截' && ad.violations.length ? '<div style="color:#FF9D9D;font-weight:800;margin-top:4px">被拦下的原因：' + ad.violations.map(v => _lawEsc(v.why)).join('；') + '。</div>' : '') +
      (ad.cost ? '<div style="color:var(--mut);font-size:11.5px;margin-top:4px">这稿前后花了 ' + _lawMoney(ad.cost) + '。</div>' : '');
    return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _lawEsc(ad.title) + '</span><span class="pill' + (ad.status === '已拦截' ? ' warn' : ad.status === '审查通过' || ad.status === '投放中' ? '' : ' mid') + '">' + ad.status + '</span><span style="margin-left:auto">' + action + '</span></div><div class="rc">' + detail + '</div></div>';
  }).join('') + '</div>';
  /* 消费者保障 */
  const cu = lawConsumerView();
  html += '<div class="miniCard glass" style="margin-top:12px"><h4>消费者保障金</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:8px">先备一笔钱在法务这边，客人投诉要紧的先赔付、后核对，客人气先消，店里再慢慢查。保障金现有 <b style="color:var(--text)">' + _lawMoney(cu.fund) + '</b>，按每家店备 ' + _lawMoney(LAW_PARAMS.consumerFundPerStore) + ' 算，该备 ' + _lawMoney(cu.target) + (cu.gap ? '，还差 ' + _lawMoney(cu.gap) : '，已经备够了') + '。' +
    (cu.paidOut ? '到今天为止先行赔付和升级结清一共赔出 ' + _lawMoney(cu.paidOut) + '。' : '') +
    (cu.openComplaints ? '眼下还有 ' + cu.openComplaints + ' 条投诉没跟进完' + (cu.urgentComplaints ? '，其中 ' + cu.urgentComplaints + ' 条要紧或拖过了期限' : '') + '。' : '眼下没有没跟进完的投诉。') + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:8px">' +
    btn('cu-deposit', '10000', '存入保障金 ' + _lawMoney(10000)) +
    btn('cu-deposit', '30000', '存入保障金 ' + _lawMoney(30000)) +
    (cu.fund > cu.target ? btn('cu-withdraw', String(cu.fund - cu.target), '抽回超出部分 ' + _lawMoney(cu.fund - cu.target)) : '') + '</div>';
  if (cu.urgentList.length) {
    html += cu.urgentList.map(c => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _lawEsc(c.storeName) + ' · ' + _lawEsc(c.kind) + '</span><span class="pill mid">' + (c.grade >= 3 ? '很要紧' : c.grade === 2 ? '要紧' : '拖过了期限') + '</span>' +
      '<span style="margin-left:auto">' + (c.paid ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已经赔过了</span>' : btn('cu-advance', c.id, '先行赔付 ' + _lawMoney(c.advanceAmount)) + ' ' + btn('cu-escalate', c.id, '升级法务盯办', true)) + '</span></div>' +
      '<div class="rc">客人还在等说法。先行赔付从保障金出，不够的从现金补，赔完两天后回访；升级到法务盯办，' + LAW_PARAMS.consumerEscalateDays + ' 天内给客人结清。</div></div>').join('');
  }
  if (cu.cases.length) {
    html += cu.cases.slice(0, 6).map(kase => '<div class="kvR"><span>' + _lawEsc(kase.storeName) + '「' + _lawEsc(kase.kind) + '」升级投诉</span><span style="color:var(--mut);font-size:12px;font-weight:700">' + kase.status + (kase.status === '处理中' ? ' · ' + _lawDate(kase.dueDay) + ' 前结清' : kase.settled ? ' · 赔付 ' + _lawMoney(kase.settled) : '') + '</span></div>').join('');
  }
  html += '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">保障金没备够的部分只能抽不出来，客人那边得留着。赔过的客人不会重复赔，回访确认满意才算完。</div></div>';
  el.innerHTML = html;
  const ask = text => { try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text); } catch (e) {} return true; };
  el.querySelectorAll('[data-law-act]').forEach(b => b.addEventListener('click', () => {
    const act = b.dataset.lawAct, id = b.dataset.lawId;
    if (act === 'create') {
      const typeEl = el.querySelector ? el.querySelector('#lawNewType') : null;
      const tierEl = el.querySelector ? el.querySelector('#lawNewTier') : null;
      lawCreateContract(typeEl ? typeEl.value : 'supplier', tierEl ? +tierEl.value : 1);
    }
    else if (act === 'review') lawStartReview(id);
    else if (act === 'sign') lawSignContract(id);
    else if (act === 'renew') lawRenewContract(id);
    else if (act === 'amend-up') lawAmendContract(id, 'amount-up');
    else if (act === 'amend-down') lawAmendContract(id, 'amount-down');
    else if (act === 'amend-extend') lawAmendContract(id, 'extend');
    else if (act === 'pay') lawPayInstallment(id);
    else if (act === 'defer') { if (ask('延期付款要付滞纳金，对方还会记一笔。确定延期？')) lawDeferPayment(id); else return; }
    else if (act === 'check') lawCheckBreach(id);
    else if (act === 'terminate') { if (ask('提前终止要付违约金，合同就此结束。确定终止？')) lawTerminateContract(id); else return; }
    else if (act === 'letter') lawSendClaimLetter(id);
    else if (act === 'negotiate') lawNegotiateClaim(id);
    else if (act === 'arbitrate') lawStartArbitration(id);
    else if (act === 'tm-renew') { if (typeof legalTrademarkRenew === 'function') legalTrademarkRenew(); else lawRenewTrademark(); }
    else if (act === 'apply-tm') lawApplyIP('trademark');
    else if (act === 'apply-patent') lawApplyIP('patent');
    else if (act === 'ip-evidence') lawCollectEvidence(id);
    else if (act === 'ip-complain') lawComplainInfringement(id);
    else if (act === 'ip-sue') lawSueInfringement(id);
    else if (act === 'lic-renew') { if (typeof legalRenewLicense === 'function') legalRenewLicense(id); else lawRenewLicense(id); }
    else if (act === 'ad-create') {
      const tEl = el.querySelector ? el.querySelector('#lawAdTitle') : null;
      const cEl = el.querySelector ? el.querySelector('#lawAdCopy') : null;
      lawAdCreate(tEl ? tEl.value : '', cEl ? cEl.value : '');
    }
    else if (act === 'ad-review') lawAdReview(id);
    else if (act === 'ad-fix') lawAdFix(id);
    else if (act === 'ad-launch') { if (ask('投放这一轮要花 ' + _lawMoney(LAW_PARAMS.adLaunchFee) + '，投 ' + LAW_PARAMS.adLaunchDays + ' 天。确定投放？')) lawAdLaunch(id); else return; }
    else if (act === 'cu-deposit') lawConsumerDeposit(+id);
    else if (act === 'cu-withdraw') lawConsumerWithdraw(+id);
    else if (act === 'cu-advance') { if (ask('先行赔付是客人先拿到钱、店里再慢慢核。确定赔付？')) lawConsumerAdvancePay(id); else return; }
    else if (act === 'cu-escalate') lawConsumerEscalate(id);
    renderLawContracts(el, B, dept);
  }));
}

/* ================= 战略深化二期 v2.48 · 滚动修编—投资组合—门店去留 =================
 * 状态挂 GAME.state.projects.strategy.v248（随 strategy 全量克隆进存档，
 * format 仍为 1；旧档没有 v248 时查看/评估/tick 一律只读不落键、不扣钱，
 * 老板真动手才懒补齐）。三件事全是真账：
 * ① 五年规划滚动修编：距定目标或上次修编满 180 天才能再修编，开董事会
 *    要花开会钱，新旧目标对比留痕，董事会按偏差大小调整扩张额度与融资
 *    态度；已走完年份的里程碑不动，剩余年份重分解，逐年单调、末年恰达
 *    新目标（新目标低于已走到的里程碑直接拒绝，免得里程碑倒着走）。
 * ② 战略投资组合：老板定年度总额与各方向占比（合计须为 100%），逐月
 *    真扣现金划进各方向；品牌方向接既有营销投入（brandInvestMarketing
 *    在场时由它真花钱并涨声量，不重复扣），其余方向记战略投入账并攒
 *    进度，已投的钱按各方向年回报率逐月回一笔现金回报。现金不够整月
 *    拦截不硬扣，拖满一个月记一次落空，不攒欠账；一年划满总额封顶。
 * ③ 门店去留：关店/售店/整城退出先免费评估（持续亏损、租约、员工安置
 *    费、回收/售价全按门店真数据算，缺的数据明示估算），执行不可逆，
 *    须带 confirm:true 二次确认；真关真卖（门店名单/总数/按城数、现金、
 *    员工转店或解除、外卖店面与配送清理一起动）。整城退出执行复用
 *    expand.js 的 exitCity 真账（聚合店、口碑影响都在那边），本段只做
 *    逐店评估汇总与确认闸门，评估总数与 cityExitPreview 同口径。
 * 接线（集成组）：日界调 strategyV248Tick(day)（幂等，没设组合时零变化）；
 * 界面已并入 renderStrategyPlan（战略数据中心既有入口），也可单独调
 * renderStrategyV248(el, B, dept)。
 * v2.49 遗留收尾：旧入口 strategyReviseTargets / strategySetPlan
 * （已有目标时）一律改走滚动修编同口径，不再免费改目标；组合的
 * 新开门店/收购/中央厨房三方向可转投真项目（见 ②b），转投后
 * 不再回组合回报，现金整条链只出一次。 */
var STRAT248_PARAMS = {
  reviseCooldownDays: 180,   /* 滚动修编间隔：满 180 天（约半年）才能再修编一次 */
  reviseMeetingCost: 30000,  /* 开一次董事会修编会：场地、材料、各中心加班做数 */
  portfolioCycleDays: 30,    /* 投资组合逐月划拨：一月按 30 天算 */
  portfolioMaxAnnual: 50000000, /* 年度投入总额上限 ¥5,000 万，再多董事会不批 */
  severWage: 4800,           /* 员工安置金基数 元/人（同整城撤出、关差店回炉口径） */
  penaltyMonths: 2,          /* 提前解约违约金 = 月租 × 2 个月，押金不退（同关店口径） */
  rentPerSqm: 120,           /* 月租口径 ¥/㎡（同扩张、整城撤出口径） */
  recoveryBase: 12000,       /* 设备回收基数（设备首批 ¥30,000 的四成，按店龄折） */
  aggStaff: 12,              /* 无员工数时的门店编制口径（新店编制 12 人） */
  aggArea: 120,              /* 无面积时的租金基数 ㎡ */
  sellBrokerRate: 0.03,      /* 售店中介费：售价 3% */
  sellHandoverFee: 20000,    /* 售店交接费：证照变更、盘点、法务过户 */
  sellStaffRate: 0.25,       /* 售店员工留任安置：安置金基数的四分之一（人随店走） */
};
/* 可投方向：unitCost 是攒满一档进度要投的钱，returnRate 是已投的钱
 * 一年能回来的比例（逐月按十二分之一回现金，记在投入账上）。 */
var STRAT248_DIRECTIONS = {
  expand:  { label: '新开门店', dept: '拓展建设中心', unitCost: 116000, unitLabel: '家新店的投入', returnRate: 0.10 },
  acquire: { label: '收购并购', dept: '财务管理中心', unitCost: 500000, unitLabel: '个收购标的的储备', returnRate: 0.08 },
  kitchen: { label: '中央厨房', dept: '供应链中心', unitCost: 150000, unitLabel: '档产能与冷链', returnRate: 0.09 },
  brand:   { label: '品牌营销', dept: '品牌营销中心', unitCost: 50000, unitLabel: '轮声量投放', returnRate: 0.06 },
  digital: { label: '数字化', dept: '信息技术中心', unitCost: 80000, unitLabel: '套门店系统上线', returnRate: 0.11 },
};
function _s248Day() { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
function _s248Cash() { try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : 0; } catch (e) { return 0; } }
function _s248Spend(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function' && GAME.mut.money.spend(amount, why)); } catch (e) { return false; }
}
function _s248Earn(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function' && GAME.mut.money.earn(amount, why)); } catch (e) { return false; }
}
function _s248Feed(text) { if (typeof feedAdd === 'function') { try { feedAdd('战略数据中心', '沈亦舟', text, '经营'); } catch (e) {} } }
function _s248Default() {
  return { v: 1, lastReviseDay: null, reviseCount: 0, boardAttitude: null, portfolio: null, ledger: [], exits: [], lastTickDay: null,
    acquireFund: { balance: 0, intents: [] } };
}
function _s248Norm(v) {
  const d = _s248Default();
  if (!v || typeof v !== 'object' || Array.isArray(v)) return d;
  d.lastReviseDay = (v.lastReviseDay == null || !isFinite(+v.lastReviseDay)) ? null : Math.floor(+v.lastReviseDay);
  d.reviseCount = Math.max(0, Math.floor(+v.reviseCount) || 0);
  d.boardAttitude = (v.boardAttitude && typeof v.boardAttitude === 'object') ? v.boardAttitude : null;
  d.ledger = Array.isArray(v.ledger) ? v.ledger.filter(x => x && typeof x === 'object').slice(0, 120) : [];
  d.exits = Array.isArray(v.exits) ? v.exits.filter(x => x && typeof x === 'object').slice(0, 60) : [];
  d.lastTickDay = (v.lastTickDay == null || !isFinite(+v.lastTickDay)) ? null : Math.floor(+v.lastTickDay);
  /* v2.49 并购基金：收购方向转投的钱先备在这里，旧档没有就是零 */
  if (v.acquireFund && typeof v.acquireFund === 'object' && !Array.isArray(v.acquireFund)) {
    d.acquireFund = {
      balance: Math.max(0, Math.round(+v.acquireFund.balance) || 0),
      intents: Array.isArray(v.acquireFund.intents)
        ? v.acquireFund.intents.filter(x => x && typeof x === 'object' && x.dealId).slice(0, 40) : [],
    };
  }
  const p = v.portfolio;
  if (p && typeof p === 'object' && !Array.isArray(p) && +p.annualTotal > 0 && p.shares && typeof p.shares === 'object') {
    const shares = {}, invested = {}, returns = {}, deployed = {};
    let sum = 0;
    Object.keys(STRAT248_DIRECTIONS).forEach(k => {
      shares[k] = Math.max(0, Math.min(100, +p.shares[k] || 0)); sum += shares[k];
      invested[k] = Math.max(0, Math.round(+(p.invested && p.invested[k]) || 0));
      returns[k] = Math.max(0, Math.round(+(p.returns && p.returns[k]) || 0));
      /* v2.49 已转投执行通道的钱：旧档没有就是还没转投过 */
      deployed[k] = Math.min(invested[k], Math.max(0, Math.round(+(p.deployed && p.deployed[k]) || 0)));
    });
    if (Math.abs(sum - 100) <= 0.51) {
      d.portfolio = {
        annualTotal: Math.round(+p.annualTotal), shares, invested, returns, deployed,
        setDay: isFinite(+p.setDay) ? Math.floor(+p.setDay) : _s248Day(),
        yearStartDay: isFinite(+p.yearStartDay) ? Math.floor(+p.yearStartDay) : _s248Day(),
        yearIndex: Math.max(1, Math.floor(+p.yearIndex) || 1),
        cyclesDone: Math.max(0, Math.min(12, Math.floor(+p.cyclesDone) || 0)),
        spentYear: Math.max(0, Math.round(+p.spentYear) || 0),
        nextDueDay: isFinite(+p.nextDueDay) ? Math.floor(+p.nextDueDay) : _s248Day() + STRAT248_PARAMS.portfolioCycleDays,
        lastAllocDay: (p.lastAllocDay == null || !isFinite(+p.lastAllocDay)) ? null : Math.floor(+p.lastAllocDay),
        blockedForDueDay: (p.blockedForDueDay == null || !isFinite(+p.blockedForDueDay)) ? null : Math.floor(+p.blockedForDueDay),
        blockedCount: Math.max(0, Math.floor(+p.blockedCount) || 0),
        missedCount: Math.max(0, Math.floor(+p.missedCount) || 0),
        /* v2.75 月度划拨大事门：超线拦下等确认的那一笔与
         * 老板已亲手确认的那一笔，旧档没有就是没有。 */
        gatePendingDueDay: (p.gatePendingDueDay == null || !isFinite(+p.gatePendingDueDay)) ? null : Math.floor(+p.gatePendingDueDay),
        gatePendingAmount: Math.max(0, Math.round(+p.gatePendingAmount) || 0),
        gatePendingReason: typeof p.gatePendingReason === 'string' ? p.gatePendingReason.slice(0, 300) : '',
        gatePendingBlockedBy: Array.isArray(p.gatePendingBlockedBy)
          ? p.gatePendingBlockedBy.filter(x => x === 'board' || x === 'founder').slice(0, 2) : [],
        gatePendingNeedFounder: p.gatePendingNeedFounder === true,
        gateConfirmedDueDay: (p.gateConfirmedDueDay == null || !isFinite(+p.gateConfirmedDueDay)) ? null : Math.floor(+p.gateConfirmedDueDay),
        active: p.active !== false,
      };
    }
  }
  return d;
}
/* 只读窥看：不建 strategy、不建 v248，旧档/默认开局查看零变化 */
function _s248Peek() {
  try {
    const st = (typeof GAME !== 'undefined' && GAME.state && GAME.state.projects) ? GAME.state.projects.strategy : null;
    if (!st || typeof st !== 'object' || Array.isArray(st)) return _s248Default();
    return _s248Norm(st.v248);
  } catch (e) { return _s248Default(); }
}
function _s248Has() {
  try {
    const st = GAME.state.projects.strategy;
    return !!(st && typeof st === 'object' && st.v248 && typeof st.v248 === 'object');
  } catch (e) { return false; }
}
/* 真动手时才落键：strategy 走既有懒种子，v248 归一后写回 */
function _s248State() {
  const st = strategyState();
  st.v248 = _s248Norm(st.v248);
  return st.v248;
}
function _s248Ledger(v, entry) {
  v.ledger.unshift(Object.assign({ day: _s248Day() }, entry));
  if (v.ledger.length > 120) v.ledger.length = 120;
}

/* ---- ① 五年规划滚动修编 ---- */
function strategyReviseEligibility() {
  const raw = (typeof GAME !== 'undefined' && GAME.state && GAME.state.projects) ? GAME.state.projects.strategy : null;
  const plan = (raw && typeof raw === 'object' && raw.plan && Array.isArray(raw.plan.milestones)) ? raw.plan : null;
  const v = _s248Peek();
  const cost = STRAT248_PARAMS.reviseMeetingCost;
  if (!plan) return { ok: false, canRevise: false, cost, reason: '还没有定下五年目标，先选一档野心再谈修编。', nextDay: null, daysLeft: null, lastReviseDay: v.lastReviseDay, reviseCount: v.reviseCount };
  const anchor = v.lastReviseDay != null ? v.lastReviseDay : plan.startDay;
  const nextDay = anchor + STRAT248_PARAMS.reviseCooldownDays;
  const daysLeft = Math.max(0, nextDay - _s248Day());
  return {
    ok: daysLeft === 0, canRevise: daysLeft === 0, cost, anchorDay: anchor, nextDay, daysLeft,
    lastReviseDay: v.lastReviseDay, reviseCount: v.reviseCount, boardAttitude: v.boardAttitude,
    reason: daysLeft === 0 ? '可以开董事会修编了，开会要花 ' + fmt(cost) + '。'
      : '距上次定目标/修编还没满 ' + STRAT248_PARAMS.reviseCooldownDays + ' 天，还差 ' + daysLeft + ' 天（' + fmtDate(nextDay) + ' 才能再修编），先按现目标走。',
  };
}
/* 新旧目标偏差：门店/营收/城市按相对变化、净利率按百分点折算，加权成一个数 */
function _s248Deviation(from, to) {
  const rel = (a, b) => (a > 0) ? Math.abs(b - a) / a * 100 : (b === a ? 0 : 100);
  const parts = {
    stores: +rel(from.stores, to.stores).toFixed(1),
    annualRev: +rel(from.annualRev, to.annualRev).toFixed(1),
    cities: +rel(from.cities, to.cities).toFixed(1),
    marginRate: +(Math.abs(to.marginRate - from.marginRate) * 5).toFixed(1),
  };
  const score = +(parts.stores * 0.4 + parts.annualRev * 0.4 + parts.cities * 0.1 + parts.marginRate * 0.1).toFixed(1);
  return { score, parts };
}
function strategyRollingRevise(custom, reason) {
  const elig = strategyReviseEligibility();
  if (!elig.canRevise) return { ok: false, msg: elig.reason, reason: elig.reason, eligibility: elig };
  const st = strategyState();
  const plan = st.plan;
  if (!plan) return { ok: false, msg: '还没有五年目标可修编。', reason: '还没有五年目标可修编。' };
  const targets = strategyTargetsFor('custom', plan.base, custom || {});
  const doneYears = Math.min(STRAT_PARAMS.years - 1, Math.max(0, Math.floor((_s248Day() - plan.startDay) / 365)));
  const keep = plan.milestones.filter(m => m.idx <= doneYears);
  const fromPoint = keep.length ? keep[keep.length - 1] : plan.base;
  /* 里程碑逐年单调的底线：新目标不能低于已经走到的那一年 */
  if (targets.stores < fromPoint.stores || targets.annualRev < fromPoint.annualRev || targets.cities < fromPoint.cities) {
    const msg = '新目标比已经走到的里程碑还低（门店 ' + fromPoint.stores + ' 家、年营收 ' + fmt(fromPoint.annualRev) + '、城市 ' + fromPoint.cities + ' 座），里程碑不能倒着走。把目标定在这条线以上，或者先关店售店把盘子真缩下来再修编。';
    return { ok: false, msg, reason: msg };
  }
  const cost = STRAT248_PARAMS.reviseMeetingCost;
  if (_s248Cash() < cost) {
    const msg = '开董事会修编会要 ' + fmt(cost) + '，账上现金只有 ' + fmt(_s248Cash()) + '，等回款到账再开会。';
    return { ok: false, msg, reason: msg };
  }
  if (!_s248Spend(cost, '五年规划滚动修编董事会')) {
    const msg = '账上现金不够，这笔开会钱付不出去，目标没动。';
    return { ok: false, msg, reason: msg };
  }
  const deviation = _s248Deviation(plan.targets, targets);
  const v = _s248State();
  let attitude, verdict, dMult, financing;
  if (deviation.score <= 10) { attitude = '认可'; verdict = '董事会认可这次微调，目标基本没变样，扩张额度放宽一档，融资上给予支持。'; dMult = 0.1; financing = '支持'; }
  else if (deviation.score <= 25) { attitude = '谨慎同意'; verdict = '董事会谨慎同意修编，扩张额度与融资维持不变，半年后再看走得怎么样。'; dMult = 0; financing = '维持'; }
  else if (deviation.score <= 50) { attitude = '有保留'; verdict = '董事会保留意见：目标改动不小，扩张额度收紧一档，先证明新目标走得通再谈加码。'; dMult = -0.1; financing = '维持'; }
  else { attitude = '强烈质疑'; verdict = '董事会强烈质疑这次大改：扩张额度收紧、融资从严，各中心先把新目标的账算清楚再上会。'; dMult = -0.2; financing = '收紧'; }
  st.quotaMult = Math.max(0.6, Math.min(1.4, +(st.quotaMult + dMult).toFixed(2)));
  st.financing = financing;
  let repTouched = 0;
  if (deviation.score > 50) {
    try {
      const rep = GAME.state.customers && GAME.state.customers.rep;
      if (rep) Object.keys(rep).forEach(id => {
        const segs = rep[id]; if (!segs || typeof segs !== 'object') return;
        Object.keys(segs).forEach(k => { if (typeof segs[k] === 'number') { segs[k] = Math.max(0, Math.min(100, segs[k] - 1)); repTouched++; } });
      });
    } catch (e) {}
  }
  const from = plan.targets;
  const why = String(reason || '').trim() || '滚动修编';
  plan.revisions.unshift({
    day: _s248Day(), kind: '滚动修编', from, to: targets, reason: why, cost,
    deviation: deviation.score, board: { attitude, verdict, quotaMult: st.quotaMult, financing },
  });
  plan.targets = targets;
  plan.ambition = 'custom';
  plan.milestones = keep.concat(strategyMilestones(plan.base, targets, plan.startYear, doneYears, fromPoint));
  st.scenario = null;
  v.lastReviseDay = _s248Day();
  v.reviseCount += 1;
  v.boardAttitude = { day: _s248Day(), attitude, verdict, deviation: deviation.score, quotaMult: st.quotaMult, financing };
  _s248Ledger(v, { kind: '滚动修编', amount: -cost, text: '开董事会修编五年目标：门店 ' + from.stores + ' → ' + targets.stores + ' 家，年营收 ' + fmt(from.annualRev) + ' → ' + fmt(targets.annualRev) + '，偏差 ' + deviation.score + '%，董事会' + attitude + '。' });
  strategyLog('滚动修编五年目标（' + why + '）：门店冲 ' + targets.stores + ' 家、年营收 ' + fmt(targets.annualRev) + '，开会花了 ' + fmt(cost) + '，与旧目标偏差 ' + deviation.score + '%，董事会' + attitude + '，已走完的 ' + doneYears + ' 年里程碑保持不变。');
  _s248Feed('董事会开完修编会：五年目标门店冲 ' + targets.stores + ' 家、覆盖 ' + targets.cities + ' 座城市。' + verdict);
  return {
    ok: true, plan, cost, deviation, from, to: targets,
    board: { attitude, verdict, quotaMult: st.quotaMult, financing, repTouched },
    nextReviseDay: _s248Day() + STRAT248_PARAMS.reviseCooldownDays,
  };
}

/* ---- ② 战略投资组合 ---- */
function _s248MonthlyTotal(p) {
  if (!p) return 0;
  if (p.cyclesDone >= 11) return Math.max(0, p.annualTotal - p.spentYear); /* 末月补齐到年度总额，一分不超 */
  return Math.round(p.annualTotal / 12);
}
function _s248DirectionAmounts(p, monthlyTotal) {
  const keys = Object.keys(STRAT248_DIRECTIONS);
  const out = {};
  let used = 0, bigKey = keys[0], bigShare = -1;
  keys.forEach(k => {
    out[k] = Math.floor(monthlyTotal * (p.shares[k] || 0) / 100);
    used += out[k];
    if ((p.shares[k] || 0) > bigShare) { bigShare = p.shares[k] || 0; bigKey = k; }
  });
  out[bigKey] += monthlyTotal - used; /* 取整余数进占比最大的方向，合计恰等于月划拨 */
  return out;
}
function strategyPortfolioView() {
  const v = _s248Peek();
  const p = v.portfolio;
  const monthlyTotal = p && p.active ? _s248MonthlyTotal(p) : 0;
  const amounts = p ? _s248DirectionAmounts(p, monthlyTotal) : {};
  const directions = Object.keys(STRAT248_DIRECTIONS).map(k => {
    const d = STRAT248_DIRECTIONS[k];
    const invested = p ? (p.invested[k] || 0) : 0;
    const levels = Math.floor(invested / d.unitCost);
    return {
      key: k, label: d.label, dept: d.dept, unitCost: d.unitCost, unitLabel: d.unitLabel, returnRate: d.returnRate,
      share: p ? (p.shares[k] || 0) : 0,
      annualAmount: p ? Math.round(p.annualTotal * (p.shares[k] || 0) / 100) : 0,
      monthlyAmount: p && p.active ? (amounts[k] || 0) : 0,
      invested, returnsEarned: p ? (p.returns[k] || 0) : 0,
      deployed: p ? (p.deployed[k] || 0) : 0,
      available: Math.max(0, invested - (p ? (p.deployed[k] || 0) : 0)),
      progressLevels: levels,
      progressText: invested > 0 ? ('已攒满 ' + levels + ' 档（' + d.unitLabel + '），下一档还差 ' + fmt((levels + 1) * d.unitCost - invested)) : '还没投过钱',
      expectedAnnualReturn: Math.round(invested * d.returnRate),
    };
  });
  return {
    hasPortfolio: !!p, active: !!(p && p.active),
    annualTotal: p ? p.annualTotal : 0, monthlyTotal,
    spentYear: p ? p.spentYear : 0, remainingYear: p ? Math.max(0, p.annualTotal - p.spentYear) : 0,
    cyclesDone: p ? p.cyclesDone : 0, yearIndex: p ? p.yearIndex : 1,
    nextDueDay: p && p.active ? p.nextDueDay : null,
    lastAllocDay: p ? p.lastAllocDay : null,
    blockedCount: p ? p.blockedCount : 0, missedCount: p ? p.missedCount : 0,
    pendingGate: (p && p.active && p.gatePendingDueDay != null && p.gatePendingDueDay === p.nextDueDay)
      ? { dueDay: p.gatePendingDueDay, amount: p.gatePendingAmount || monthlyTotal,
          reason: p.gatePendingReason || '', blockedBy: (p.gatePendingBlockedBy || []).slice(),
          needFounderConfirm: !!p.gatePendingNeedFounder } : null,
    totalInvested: directions.reduce((n, d) => n + d.invested, 0),
    totalReturns: directions.reduce((n, d) => n + d.returnsEarned, 0),
    totalDeployed: directions.reduce((n, d) => n + d.deployed, 0),
    acquireFund: { balance: v.acquireFund.balance, intents: v.acquireFund.intents.slice() },
    directions, ledger: v.ledger.filter(x => x.kind === '投资划拨' || x.kind === '投资回报' || x.kind === '划拨拦截' || x.kind === '组合转投').slice(0, 12),
  };
}
function strategySetPortfolio(input) {
  const annualTotal = Math.round(+(input && input.annualTotal) || 0);
  const sharesIn = (input && input.shares && typeof input.shares === 'object') ? input.shares : {};
  const keys = Object.keys(STRAT248_DIRECTIONS);
  const unknown = Object.keys(sharesIn).filter(k => keys.indexOf(k) < 0);
  if (unknown.length) return { ok: false, msg: '没有「' + unknown[0] + '」这个投向，能投的是：' + keys.map(k => STRAT248_DIRECTIONS[k].label).join('、') + '。', reason: '投向不对' };
  if (!(annualTotal > 0)) return { ok: false, msg: '年度投入总额要填一个正数。', reason: '总额不对' };
  if (annualTotal > STRAT248_PARAMS.portfolioMaxAnnual) return { ok: false, msg: '年度投入最多 ' + fmt(STRAT248_PARAMS.portfolioMaxAnnual) + '，再多董事会不批。', reason: '超上限' };
  const shares = {};
  let sum = 0;
  for (const k of keys) {
    const s = sharesIn[k] == null ? 0 : +sharesIn[k];
    if (!isFinite(s) || s < 0 || s > 100) return { ok: false, msg: STRAT248_DIRECTIONS[k].label + '的占比要在 0 到 100 之间。', reason: '占比不对' };
    shares[k] = Math.round(s * 10) / 10;
    sum += shares[k];
  }
  if (Math.abs(sum - 100) > 0.51) return { ok: false, msg: '各方向占比合计是 ' + (+sum.toFixed(1)) + '%，要凑满 100% 才能定。', reason: '占比合计不对' };
  /* 校验全过才落键；改组合不清已投的账，首笔划拨不早于上次划拨满一个月 */
  const v = _s248State();
  const old = v.portfolio;
  const today = _s248Day();
  const nextDueDay = (old && old.lastAllocDay != null && old.lastAllocDay + STRAT248_PARAMS.portfolioCycleDays > today)
    ? old.lastAllocDay + STRAT248_PARAMS.portfolioCycleDays : today;
  v.portfolio = {
    annualTotal, shares,
    invested: old ? old.invested : {}, returns: old ? old.returns : {},
    deployed: old ? old.deployed : {},
    setDay: today, yearStartDay: old ? old.yearStartDay : today,
    yearIndex: old ? old.yearIndex : 1,
    cyclesDone: old ? old.cyclesDone : 0, spentYear: old ? old.spentYear : 0,
    nextDueDay, lastAllocDay: old ? old.lastAllocDay : null,
    blockedForDueDay: null, blockedCount: old ? old.blockedCount : 0, missedCount: old ? old.missedCount : 0,
    gatePendingDueDay: null, gatePendingAmount: 0, gatePendingReason: '',
    gatePendingBlockedBy: [], gatePendingNeedFounder: false, gateConfirmedDueDay: null,
    active: true,
  };
  keys.forEach(k => {
    if (typeof v.portfolio.invested[k] !== 'number') v.portfolio.invested[k] = 0;
    if (typeof v.portfolio.returns[k] !== 'number') v.portfolio.returns[k] = 0;
    if (typeof v.portfolio.deployed[k] !== 'number') v.portfolio.deployed[k] = 0;
  });
  const view = strategyPortfolioView();
  strategyLog('定下战略投资组合：一年投 ' + fmt(annualTotal) + '，' + view.directions.filter(d => d.share > 0).map(d => d.label + ' ' + d.share + '%').join('、') + '，逐月划拨 ' + fmt(view.monthlyTotal) + '。');
  _s248Feed('今年的钱往哪儿投定下来了：一年 ' + fmt(annualTotal) + '，逐月划进各方向，投出去的钱会慢慢回本。');
  return { ok: true, portfolio: view, nextDueDay };
}
function strategyStopPortfolio() {
  if (!_s248Has() || !_s248Peek().portfolio) return { ok: false, msg: '还没定投资组合，没什么可停的。', reason: '没有组合' };
  const v = _s248State();
  if (!v.portfolio || !v.portfolio.active) return { ok: false, msg: '投资组合已经停了。', reason: '已经停了' };
  v.portfolio.active = false;
  v.portfolio.gatePendingDueDay = null; v.portfolio.gatePendingAmount = 0;
  v.portfolio.gatePendingReason = ''; v.portfolio.gatePendingBlockedBy = [];
  v.portfolio.gatePendingNeedFounder = false; v.portfolio.gateConfirmedDueDay = null;
  strategyLog('停下战略投资组合逐月划拨，已投的 ' + fmt(strategyPortfolioView().totalInvested) + ' 还在各方向里，回报照常回。');
  return { ok: true, portfolio: strategyPortfolioView() };
}
/* ---- ②b 组合直连执行通道（v2.49）----
 * 逐月划拨时现金已经真扣进各方向。转投时把这笔钱从方向账转到
 * 真项目上：deployed 记已转投、available = 已投 − 已转投，转多少
 * 扣多少可用额、不超转；同时把同额现金放回账上专款专用——扩张
 * 预算审核、收购签约定金、央厨扩产施工款到时再真付出去，整条链
 * 现金只出一次，不双计。已转投的钱不再吃组合回报（见逐月划拨）。
 * 扩张走既有 createPlan 立项、央厨走既有 proposeExpansion 报扩产；
 * 收购那边没有并购基金/意向金的现成入口，钱先备在本段的并购
 * 基金里（收购状态在场时同步一份读数过去），指定交易时记意向金，
 * 签约付定金后在日界对账抵掉。 */
function _s248Available(key) {
  const p = _s248Peek().portfolio;
  if (!p) return 0;
  return Math.max(0, (p.invested[key] || 0) - ((p.deployed && p.deployed[key]) || 0));
}
function _s248ExpandCities() {
  try { if (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES) return Object.keys(PLAN_CITIES); } catch (e) {}
  return ['广州', '深圳', '上海', '北京', '杭州', '成都'];
}
function _s248PerStore(city) {
  let per = 116000;
  try { if (typeof PER_STORE !== 'undefined' && +PER_STORE > 0) per = +PER_STORE; } catch (e) {}
  try {
    if (typeof cityPace === 'function' && cityPace(city) === 'fast'
      && typeof CITY_ENTRY_PARAMS !== 'undefined' && +CITY_ENTRY_PARAMS.fastCostMul > 0) {
      per = Math.round(per * CITY_ENTRY_PARAMS.fastCostMul);
    }
  } catch (e) {}
  return per;
}
/* 扩张立项预填（只读不落键）：城市默认选现在店最多的城，家数按
 * 新开门店方向还能转的钱能开几家算，预算 = 家数 × 单店投入。 */
function strategyExpandDraft(city) {
  const available = _s248Available('expand');
  const cities = _s248ExpandCities();
  let pick = (city && cities.indexOf(city) >= 0) ? city : null;
  if (!pick) {
    const counts = strategyActuals().cityCounts || {};
    pick = cities.slice().sort((a, b) => (counts[b] || 0) - (counts[a] || 0))[0] || '广州';
  }
  const perStore = _s248PerStore(pick);
  const count = Math.max(0, Math.min(20, Math.floor(available / perStore)));
  return { city: pick, cities, count, perStore, budget: count * perStore, available };
}
function strategyDeployView() {
  const v = _s248Peek();
  return {
    expand: { available: _s248Available('expand'), draft: strategyExpandDraft() },
    acquire: { available: _s248Available('acquire'), fundBalance: v.acquireFund.balance, intents: v.acquireFund.intents.slice() },
    kitchen: { available: _s248Available('kitchen') },
  };
}
function _s248DeployRecord(v, key, amount, text) {
  const p = v.portfolio;
  if (!p.deployed) p.deployed = {};
  p.deployed[key] = (p.deployed[key] || 0) + amount;
  _s248Ledger(v, { kind: '组合转投', amount, direction: key, text });
  strategyLog(text);
  _s248Feed(text);
}
function strategyDeployExpand(opts) {
  opts = opts || {};
  if (!_s248Peek().portfolio) return { ok: false, msg: '还没定战略投资组合，新开门店方向没有钱可转。', reason: '没有组合' };
  const available = _s248Available('expand');
  const draft = strategyExpandDraft(opts.city);
  const city = draft.city;
  if (opts.city && _s248ExpandCities().indexOf(opts.city) < 0) {
    return { ok: false, msg: '「' + opts.city + '」还不在扩张版图里，能立项的是：' + _s248ExpandCities().join('、') + '。', reason: '城市不对' };
  }
  try {
    if (typeof cityPace === 'function' && cityPace(city) === 'paused') {
      return { ok: false, msg: city + '现在定的是暂停扩张，先把节奏改回来再带入立项，组合的钱没动。', reason: '暂停扩张' };
    }
  } catch (e) {}
  const perStore = draft.perStore;
  let count = (opts.count != null && isFinite(+opts.count)) ? Math.floor(+opts.count)
    : (opts.amount != null && isFinite(+opts.amount)) ? Math.floor(+opts.amount / perStore)
    : draft.count;
  count = Math.max(0, Math.min(20, count));
  const amount = count * perStore;
  if (count < 1 || amount > available) {
    return { ok: false, msg: '新开门店方向还能转 ' + fmt(available) + '，在' + city + '开一家要 ' + fmt(perStore) + '，不够立项；等下个月划拨到账再来。', reason: '可用额不够', available, perStore };
  }
  if (typeof createPlan !== 'function') {
    return { ok: false, msg: '新开门店这笔钱先留在新开门店方向里，等你立项开店时再划过去，眼下没有动。', reason: '立项未接', available };
  }
  const plan = createPlan(city, count, opts.brandId || 'main');
  if (!plan) return { ok: false, msg: city + '这单扩张没能立项，组合的钱没动。', reason: '立项未成', available };
  const v = _s248State();
  const released = _s248Earn(amount, '战略组合转扩张预算·' + city + count + '家');
  plan.strategyBudget = amount;
  plan.fundedBy = '战略投资组合·新开门店';
  plan.strategyDeployDay = _s248Day();
  const text = '新开门店方向转出 ' + fmt(amount) + ' 做扩张预算：' + city + '新开 ' + count + ' 家已立项（单店 ' + fmt(perStore) + '），预算审核时就用这笔钱付。';
  _s248DeployRecord(v, 'expand', amount, text);
  return { ok: true, amount, budget: amount, city, count, perStore, cashReleased: released,
    plan: { id: plan.id, city: plan.city, count: plan.count, cost: plan.cost, perStore: plan.perStore },
    availableAfter: _s248Available('expand'), msg: text };
}
function strategyDeployAcquire(opts) {
  opts = opts || {};
  if (!_s248Peek().portfolio) return { ok: false, msg: '还没定战略投资组合，收购方向没有钱可转。', reason: '没有组合' };
  const available = _s248Available('acquire');
  const amount = (opts.amount != null && isFinite(+opts.amount)) ? Math.round(+opts.amount) : available;
  if (!(amount > 0) || amount > available) {
    return { ok: false, msg: '收购方向还能转 ' + fmt(available) + '，转 ' + fmt(Math.max(0, amount)) + ' 不行，钱没动。', reason: '可用额不够', available };
  }
  let deal = null;
  if (opts.dealId) {
    try {
      const deals = (GAME.state.acquire && Array.isArray(GAME.state.acquire.deals)) ? GAME.state.acquire.deals : [];
      deal = deals.find(d => d && String(d.id) === String(opts.dealId)) || null;
    } catch (e) { deal = null; }
    if (!deal) return { ok: false, msg: '没找到这笔收购交易，意向金没备，组合的钱没动。', reason: '交易不存在', available };
    if (['已交割', '已破裂', '已放弃'].indexOf(deal.stage) >= 0) {
      return { ok: false, msg: '这笔收购已经结束了，不用再备意向金，组合的钱没动。', reason: '交易已结束', available };
    }
  }
  const v = _s248State();
  const released = _s248Earn(amount, deal ? '战略组合转收购意向金' : '战略组合转并购基金');
  v.acquireFund.balance += amount;
  let intent = null;
  if (deal) {
    intent = { dealId: deal.id, amount, day: _s248Day(), state: '意向金已备',
      targetName: deal.targetName || opts.targetName || '' };
    v.acquireFund.intents.unshift(intent);
    if (v.acquireFund.intents.length > 40) v.acquireFund.intents.length = 40;
    deal.stratIntent = { amount, day: _s248Day(), state: '意向金已备' };
  }
  try {
    if (GAME.state.acquire && typeof GAME.state.acquire === 'object') {
      GAME.state.acquire.stratFund = { balance: v.acquireFund.balance, intents: v.acquireFund.intents.slice() };
    }
  } catch (e) {}
  const text = deal
    ? '收购方向转出 ' + fmt(amount) + ' 备作收购意向金（交易 ' + deal.id + (intent.targetName ? '·' + intent.targetName : '') + '），签约付定金时就用这笔钱，基金里还备着 ' + fmt(v.acquireFund.balance) + '。'
    : '收购方向转出 ' + fmt(amount) + ' 进并购基金备着，基金里现在有 ' + fmt(v.acquireFund.balance) + '，看中标的签约付定金时用。';
  _s248DeployRecord(v, 'acquire', amount, text);
  return { ok: true, amount, fundBalance: v.acquireFund.balance, intent, cashReleased: released,
    availableAfter: _s248Available('acquire'), msg: text };
}
/* 意向金对账（日界）：交易签约付了定金，基金里备的那笔就抵掉；
 * 交易黄了，钱留在基金里等下一个标的。只动备忘账，不再动现金。 */
function _s248ReconcileAcquireFund(v) {
  let changed = 0;
  let deals = [];
  try { deals = (GAME.state.acquire && Array.isArray(GAME.state.acquire.deals)) ? GAME.state.acquire.deals : []; } catch (e) {}
  (v.acquireFund.intents || []).forEach(intent => {
    if (!intent || intent.state !== '意向金已备') return;
    const deal = deals.find(d => d && String(d.id) === String(intent.dealId));
    if (!deal) return;
    if (['已签约', '待并店', '已交割'].indexOf(deal.stage) >= 0) {
      const depositYuan = Math.round((+deal.depositC || 0) / 100);
      const used = Math.min(intent.amount, depositYuan > 0 ? depositYuan : intent.amount);
      v.acquireFund.balance = Math.max(0, v.acquireFund.balance - used);
      intent.state = '已抵收购定金'; intent.used = used; intent.settleDay = _s248Day();
      if (deal.stratIntent) deal.stratIntent.state = intent.state;
      _s248Ledger(v, { kind: '组合转投', amount: -used, direction: 'acquire',
        text: '收购意向金对账：交易 ' + intent.dealId + ' 已签约，备的 ' + fmt(intent.amount) + ' 里 ' + fmt(used) + ' 已抵定金，并购基金还剩 ' + fmt(v.acquireFund.balance) + '。' });
      changed++;
    } else if (['已放弃', '已破裂'].indexOf(deal.stage) >= 0) {
      intent.state = '已作废，钱留在并购基金'; intent.settleDay = _s248Day();
      if (deal.stratIntent) deal.stratIntent.state = intent.state;
      _s248Ledger(v, { kind: '组合转投', amount: 0, direction: 'acquire',
        text: '收购意向金对账：交易 ' + intent.dealId + ' 没谈成，备的 ' + fmt(intent.amount) + ' 留在并购基金里等下一个标的。' });
      changed++;
    }
  });
  if (changed) {
    try {
      if (GAME.state.acquire && typeof GAME.state.acquire === 'object') {
        GAME.state.acquire.stratFund = { balance: v.acquireFund.balance, intents: v.acquireFund.intents.slice() };
      }
    } catch (e) {}
  }
  return changed;
}
function strategyDeployKitchen(opts) {
  opts = opts || {};
  if (!_s248Peek().portfolio) return { ok: false, msg: '还没定战略投资组合，中央厨房方向没有钱可转。', reason: '没有组合' };
  const available = _s248Available('kitchen');
  if (!(available > 0)) return { ok: false, msg: '中央厨房方向还没攒下钱，等逐月划拨到账再转扩产。', reason: '可用额不够', available };
  const propose = (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.kitchen
      && typeof GAME.mut.kitchen.proposeExpansion === 'function')
    ? GAME.mut.kitchen.proposeExpansion
    : (typeof kitchenProposeExpansion === 'function' ? kitchenProposeExpansion : null);
  if (!propose) return { ok: false, msg: '中央厨房扩产这笔钱先留在中央厨房方向里，等你定下扩产时再划过去，眼下没有动。', reason: '扩产未接', available };
  let kitchens = [];
  try { kitchens = (GAME.state.kitchen && Array.isArray(GAME.state.kitchen.kitchens)) ? GAME.state.kitchen.kitchens : []; } catch (e) {}
  const kitchen = opts.kitchenId
    ? kitchens.find(k => k && String(k.id) === String(opts.kitchenId))
    : kitchens.find(k => k && k.state === '投产');
  if (!kitchen) return { ok: false, msg: '还没有投产的中央厨房可扩产，先把厂建起来，组合的钱没动。', reason: '没有投产的厂', available };
  if (kitchen.state !== '投产') return { ok: false, msg: (kitchen.name || '这座厂') + '还没投产，先等它出货再扩产，组合的钱没动。', reason: '还没投产', available };
  const kind = opts.kind === 'workshop' ? 'workshop' : 'line';
  let quote = null;
  try {
    if (typeof kitchenExpandOptions === 'function') {
      const o = kitchenExpandOptions(kitchen.id);
      if (o && o[kind] && +o[kind].cost > 0) quote = Math.round(+o[kind].cost);
    }
  } catch (e) {}
  let amount = (opts.amount != null && isFinite(+opts.amount)) ? Math.round(+opts.amount)
    : (quote != null ? Math.min(available, quote) : available);
  if (quote != null && amount > quote) amount = quote; /* 扩产造价就这么多，不多转 */
  if (!(amount > 0) || amount > available) {
    return { ok: false, msg: '中央厨房方向还能转 ' + fmt(available) + '，转 ' + fmt(Math.max(0, amount)) + ' 不行，钱没动。', reason: '可用额不够', available };
  }
  const expansion = propose(kitchen.id, kind);
  if (!expansion || expansion.ok === false || !expansion.id) {
    return { ok: false, msg: (expansion && expansion.reason) || '这件扩产的事没能报上去，组合的钱没动。', reason: '扩产未成', available };
  }
  const v = _s248State();
  const released = _s248Earn(amount, '战略组合转中央厨房扩产·' + (expansion.label || kitchen.name || ''));
  expansion.strategyBudget = amount;
  expansion.fundedBy = '战略投资组合·中央厨房';
  expansion.strategyDeployDay = _s248Day();
  const text = '中央厨房方向转出 ' + fmt(amount) + ' 做扩产投入：' + (expansion.label || '扩产') + '已报上去（造价 ' + fmt(expansion.cost || quote || amount) + '），批下来开工后施工款就用这笔钱付' + (amount < (expansion.cost || amount) ? '，不够的部分走账上现金' : '') + '。';
  _s248DeployRecord(v, 'kitchen', amount, text);
  return { ok: true, amount, cashReleased: released,
    expansion: { id: expansion.id, kitchenId: expansion.kitchenId, kind: expansion.kind,
      label: expansion.label, cost: expansion.cost, state: expansion.state },
    availableAfter: _s248Available('kitchen'), msg: text };
}

/* 品牌方向接既有营销投入：它自己真花钱涨声量，这里只记账不重复扣；
 * 接不上（没加载/金额太小/牌子收起来了）就退回自己扣钱记投入账。
 * 这笔钱已随整月总额过过大事门（v2.85 A1），透传 preGated 让营销
 * 那边不再重复过门——同一笔钱聚合账只记一遍，满线时营销也真投。 */
function _s248BrandInvest(amount) {
  if (typeof brandInvestMarketing !== 'function' || amount < 1000) return 0;
  let left = amount, paid = 0;
  while (left >= 1000) {
    let chunk = Math.min(left, 200000);
    if (left - chunk > 0 && left - chunk < 1000) chunk = left - 1000;
    let r = null;
    try { r = brandInvestMarketing('main', chunk, { preGated: true }); } catch (e) { r = null; }
    if (!r || !r.ok) break;
    paid += chunk;
    left -= chunk;
  }
  return paid;
}
/* v2.75 月度自动划拨大事门口径：组合是老板定下的，
 * 但逐月真划出去的钱按整月总额过大事门一次，不按各
 * 方向拆开算——月划满大事线、或近 30 天同类投资加
 * 起来满线，立了董事会要先表决通过，退居二线要老板
 * 亲手确认；没过门整笔拦下等确认，不划、不落空、不
 * 欠账，确认/表决通过后照常划这一笔。没到线、没立
 * 董事会、没退居，照旧逐月自动划，开局零变化。先只
 * 看不记核对一遍，拦下时不记账；放行才真过门记账，
 * 随后一分没划出去再把这笔账撤回。 */
function _s248PortfolioMajorGate(amount, opts) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  try {
    const probe = governanceMajorExecuteGate('invest', amount,
      Object.assign({}, opts, { probe: true }),
      { boardCheck: true, boardConsume: true });
    if (probe) return probe;
    return governanceMajorExecuteGate('invest', amount, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: 'invest',
      amountYuan: amount,
      reason: '老板那边还没核对清楚，这个月的战略投资先放一放，核对完再划。' };
  }
}
function _s248ClearGatePending(p) {
  p.gatePendingDueDay = null; p.gatePendingAmount = 0;
  p.gatePendingReason = ''; p.gatePendingBlockedBy = [];
  p.gatePendingNeedFounder = false;
}
/* 老板亲手确认等着的那一笔月度划拨：确认只认这一笔
 * （到期日对得上），确认后马上划；董事会那边还没表
 * 决通过的，确认先留着，通过后日界自动划这一笔。 */
function strategyConfirmPortfolioAlloc() {
  if (!_s248Has() || !_s248Peek().portfolio) {
    return { ok: false, msg: '还没定投资组合，没有等着确认的划拨。', reason: '没有组合' };
  }
  const v = _s248State();
  const p = v.portfolio;
  if (!p || !p.active) return { ok: false, msg: '投资组合停着，没有等着确认的划拨。', reason: '已经停了' };
  if (p.gatePendingDueDay == null || p.gatePendingDueDay !== p.nextDueDay) {
    return { ok: false, msg: '眼下没有等你拍板的月度划拨。', reason: '没有待确认' };
  }
  p.gateConfirmedDueDay = p.nextDueDay;
  const t = strategyV248Tick(_s248Day());
  if (t.allocated > 0) {
    return { ok: true, allocated: t.allocated, tick: t,
      msg: '你确认了，这个月的战略投资 ' + fmt(t.allocated) + ' 已划进各方向。' };
  }
  return { ok: false, allocated: 0, tick: t, gateBlocked: t.gateBlocked || null,
    msg: t.blocked || '这一笔还没划出去。', reason: t.blocked || '还没划' };
}
function _s248AllocateMonth(v, p, day) {
  const monthlyTotal = _s248MonthlyTotal(p);
  if (!(monthlyTotal > 0)) return { allocated: 0, blocked: false };
  if (p.spentYear + monthlyTotal > p.annualTotal) { /* 年度封顶：超了整月拦截，不偷偷超支 */
    return { allocated: 0, blocked: true, reason: '今年已经投满 ' + fmt(p.annualTotal) + '，这一笔再划就超了，先停一停。' };
  }
  if (_s248Cash() < monthlyTotal) {
    return { allocated: 0, blocked: true, reason: '本月要划 ' + fmt(monthlyTotal) + '，账上现金只有 ' + fmt(_s248Cash()) + '，这一笔先拦下，等回款到账再划。' };
  }
  const amounts = _s248DirectionAmounts(p, monthlyTotal);
  /* 整月总额过大事门一次（不按方向拆）：超线拦下等
   * 确认/表决，回报与划拨都不动，免得拦着还月月回钱。 */
  const gateOpts = { founderConfirmed: p.gateConfirmedDueDay === day };
  const gateBlock = _s248PortfolioMajorGate(monthlyTotal, gateOpts);
  if (gateBlock) {
    p.gatePendingDueDay = day;
    p.gatePendingAmount = monthlyTotal;
    p.gatePendingReason = gateBlock.reason || '这个月的战略投资先等一等。';
    p.gatePendingBlockedBy = Array.isArray(gateBlock.blockedBy) ? gateBlock.blockedBy.slice() : [];
    p.gatePendingNeedFounder = !!gateBlock.needFounderConfirm;
    return { allocated: 0, blocked: true, gateBlocked: true,
      amount: monthlyTotal, needFounderConfirm: !!gateBlock.needFounderConfirm,
      blockedBy: p.gatePendingBlockedBy.slice(),
      reason: '这个月要划的战略投资一共 ' + fmt(monthlyTotal) + '，先拦下等确认，一分没划、也不落空。' + p.gatePendingReason };
  }
  _s248ClearGatePending(p);
  /* 先回上月以前已投的钱的回报，再划本月的钱，账目顺序不含糊 */
  let returnTotal = 0;
  const returnParts = [];
  Object.keys(STRAT248_DIRECTIONS).forEach(k => {
    /* 已转投扩张/并购/央厨的钱在真项目里挣钱，这里不再回一笔，免得双计 */
    const gain = Math.round(Math.max(0, (p.invested[k] || 0) - ((p.deployed && p.deployed[k]) || 0)) * STRAT248_DIRECTIONS[k].returnRate / 12);
    if (gain > 0) { returnParts.push({ key: k, amount: gain }); returnTotal += gain; }
  });
  if (returnTotal > 0 && _s248Earn(returnTotal, '战略投资回报')) {
    returnParts.forEach(x => { p.returns[x.key] = (p.returns[x.key] || 0) + x.amount; });
    _s248Ledger(v, { kind: '投资回报', amount: returnTotal, text: '已投的钱这个月回了 ' + fmt(returnTotal) + '（' + returnParts.map(x => STRAT248_DIRECTIONS[x.key].label + ' ' + fmt(x.amount)).join('、') + '）。' });
  } else returnTotal = 0;
  const lines = [];
  Object.keys(STRAT248_DIRECTIONS).forEach(k => {
    const amt = amounts[k] || 0;
    if (!(amt > 0)) return;
    let connected = 0;
    if (k === 'brand') connected = _s248BrandInvest(amt);
    const rest = amt - connected;
    if (rest > 0 && !_s248Spend(rest, '战略投资·' + STRAT248_DIRECTIONS[k].label)) {
      /* 现金已预检够整月，走到这里只可能是账目被别的支出抢先占了：
       * 已划的方向照记，剩下的方向本月少投，账上写清楚，不硬扣成负数。 */
      lines.push({ key: k, amount: connected, short: rest });
      if (connected > 0) p.invested[k] = (p.invested[k] || 0) + connected;
      return;
    }
    p.invested[k] = (p.invested[k] || 0) + amt;
    lines.push({ key: k, amount: amt, connected });
  });
  const allocated = lines.reduce((n, x) => n + x.amount, 0);
  if (!(allocated > 0)) {
    /* 过了门却一分没划出去：过门记的账整笔撤回 */
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(gateOpts);
  } else if (typeof governanceMajorGateCommit === 'function') {
    governanceMajorGateCommit(gateOpts);
  }
  if (p.gateConfirmedDueDay === day) p.gateConfirmedDueDay = null;
  p.spentYear += allocated;
  p.cyclesDone += 1;
  p.lastAllocDay = day;
  p.blockedForDueDay = null;
  if (p.cyclesDone >= 12) { /* 一年划满，自动滚进下一年同组合继续 */
    p.cyclesDone = 0;
    p.spentYear = 0;
    p.yearIndex += 1;
    p.yearStartDay = day;
  }
  p.nextDueDay = day + STRAT248_PARAMS.portfolioCycleDays;
  _s248Ledger(v, {
    kind: '投资划拨', amount: -allocated,
    text: '逐月划拨 ' + fmt(allocated) + '：' + lines.map(x => STRAT248_DIRECTIONS[x.key].label + ' ' + fmt(x.amount) + (x.connected ? '（已投进品牌营销）' : '') + (x.short ? '（少投 ' + fmt(x.short) + '，现金被别的支出占了）' : '')).join('、') + '。',
  });
  strategyLog('战略投资逐月划拨 ' + fmt(allocated) + (returnTotal ? '，已投的钱回了 ' + fmt(returnTotal) : '') + '，今年累计投了 ' + fmt(p.spentYear) + ' / ' + fmt(p.annualTotal) + '。');
  return { allocated, returnTotal, lines, blocked: false };
}

/* ---- ③ 门店去留：关店 / 售店 / 整城退出 ---- */
function _s248Stores() {
  try {
    const list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(s => s && s.id != null) : [];
  } catch (e) { return []; }
}
function _s248StoreStaffRecords(storeId) {
  let n = 0;
  try {
    const emp3 = GAME.state.sim2 && GAME.state.sim2.emp3;
    if (emp3 && emp3.staff && Array.isArray(emp3.staff[storeId])) n += emp3.staff[storeId].length;
  } catch (e) {}
  try {
    const emps = GAME.state.employees && GAME.state.employees.list;
    if (Array.isArray(emps)) n += emps.filter(e => e && e.storeId != null && String(e.storeId) === String(storeId) && e.status !== '离职').length;
  } catch (e) {}
  return n;
}
function _s248StoreAgeDays(s) {
  if (typeof s.openDay === 'number') return Math.max(0, _s248Day() - s.openDay);
  if (typeof s.open === 'string') {
    const m = s.open.match(/(\d{4})-(\d{1,2})/);
    if (m) {
      const now = gameDate(_s248Day());
      const months = (now.getFullYear() - +m[1]) * 12 + (now.getMonth() + 1 - +m[2]);
      if (months >= 0) return months * 30;
    }
  }
  return 365;
}
function _s248LeaseDaysLeft(s) {
  if (typeof s.leaseDaysLeft === 'number' && isFinite(s.leaseDaysLeft)) return Math.round(s.leaseDaysLeft);
  if (typeof s.leaseEndDay === 'number' && isFinite(s.leaseEndDay)) return Math.round(s.leaseEndDay - _s248Day());
  if (typeof s.lease === 'string') {
    const m = s.lease.match(/(\d{4})-(\d{1,2})/);
    if (m) {
      const now = gameDate(_s248Day());
      return ((+m[1] - now.getFullYear()) * 12 + (+m[2] - (now.getMonth() + 1))) * 30;
    }
  }
  return null;
}
/* 单店去留评估（免费、只读、不落键）：亏损看月利润，租约看剩余天数，
 * 安置费按编制人数，回收按设备折旧，售价按月营收倍数随健康/评分/亏损打折；
 * 门店没记营收利润时退回全公司口径摊算并明示估算。 */
function strategyExitAssess(storeId) {
  const s = _s248Stores().find(x => String(x.id) === String(storeId));
  if (!s) return { ok: false, reason: '没找到这家店，可能已经关了或卖了。', msg: '没找到这家店，可能已经关了或卖了。' };
  const P = STRAT248_PARAMS;
  const staff = (typeof s.staff === 'number' && s.staff > 0) ? Math.round(s.staff) : P.aggStaff;
  const staffEstimated = !(typeof s.staff === 'number' && s.staff > 0);
  const rentMonthly = (typeof s.rentMonthly === 'number' && s.rentMonthly > 0) ? Math.round(s.rentMonthly)
    : (typeof s.dailyRent === 'number' && s.dailyRent > 0) ? Math.round(s.dailyRent * 30)
    : Math.round(((typeof s.area === 'number' && s.area > 0) ? s.area : P.aggArea) * P.rentPerSqm);
  const rentEstimated = !(typeof s.rentMonthly === 'number' && s.rentMonthly > 0) && !(typeof s.dailyRent === 'number' && s.dailyRent > 0);
  let dailyRev = (typeof s.revenue === 'number' && s.revenue > 0) ? s.revenue
    : (typeof s.monthRev === 'number' && s.monthRev > 0) ? s.monthRev / 30 : null;
  let dailyProfit = (typeof s.profit === 'number') ? s.profit
    : (typeof s.monthProfit === 'number') ? s.monthProfit / 30 : null;
  let revEstimated = false;
  if (dailyRev == null || dailyProfit == null) {
    revEstimated = true;
    const actual = strategyActuals();
    const base = strategyBaseOf(actual);
    const perStoreMonthly = base.annualRev / Math.max(1, actual.stores) / 12;
    if (dailyRev == null) dailyRev = perStoreMonthly / 30;
    if (dailyProfit == null) dailyProfit = dailyRev * base.marginRate / 100;
  }
  const monthlyRev = Math.round(dailyRev * 30);
  const monthlyProfit = Math.round(dailyProfit * 30);
  const losing = monthlyProfit < 0;
  const leaseDaysLeft = _s248LeaseDaysLeft(s);
  const penalty = rentMonthly * P.penaltyMonths;
  const severance = staff * P.severWage;
  const ageDays = _s248StoreAgeDays(s);
  const recovery = Math.round(P.recoveryBase * Math.max(0.3, 1 - Math.floor(ageDays / 365) * 0.25) / 100) * 100;
  const closeGross = penalty + severance;
  const closeNetCost = closeGross - recovery;
  const health = (typeof s.health === 'number') ? s.health : null;
  const rating = (typeof s.rating === 'number') ? s.rating : null;
  let sellFactor = 1;
  if (health != null) sellFactor += (health - 80) / 200;        /* 健康 80 为中位，上下浮动一成 */
  if (rating != null) sellFactor += (rating - 4.2) * 0.15;
  if (losing) sellFactor *= 0.55;                               /* 亏损店买家压价 */
  sellFactor = Math.max(0.35, Math.min(1.2, sellFactor));
  const salePrice = Math.max(recovery, Math.round(monthlyRev * 6 * sellFactor / 100) * 100);
  const brokerFee = Math.round(salePrice * P.sellBrokerRate);
  const sellStaffSettle = Math.round(severance * P.sellStaffRate);
  const sellCosts = brokerFee + P.sellHandoverFee + sellStaffSettle;
  const sellNetGain = salePrice - sellCosts;
  const remaining = _s248Stores().filter(x => String(x.id) !== String(s.id));
  const transferred = remaining.length ? Math.ceil(staff / 2) : 0;
  let recommendation, advice;
  if (!losing && monthlyProfit >= monthlyRev * 0.05 && (health == null || health >= 70)) {
    recommendation = '留着经营';
    advice = '这家店一个月还能赚 ' + fmt(monthlyProfit) + '，关了卖了都不划算，先留着把口碑做上去。';
  } else if (sellNetGain > 0 && sellNetGain + closeNetCost > monthlyRev * 2) {
    recommendation = '建议售店';
    advice = '卖掉能净回 ' + fmt(sellNetGain) + '，比关店净花 ' + fmt(closeNetCost) + ' 强得多，员工随店走、租约一起转给买家。';
  } else if (losing) {
    recommendation = '建议关店';
    advice = '这家店一个月亏 ' + fmt(-monthlyProfit) + '，拖下去亏得比关店处置还多；关掉净花 ' + fmt(closeNetCost) + '，约 ' + Math.max(1, Math.round(closeNetCost / Math.max(1, -monthlyProfit))) + ' 个月的亏损就回本。';
  } else {
    recommendation = '再观察一阵';
    advice = '这家店不赚不亏，先盯一个季度，健康分和评分再往下掉就动手。';
  }
  if (leaseDaysLeft != null && leaseDaysLeft >= 0 && leaseDaysLeft <= 90 && recommendation !== '留着经营') {
    advice += '租约只剩约 ' + leaseDaysLeft + ' 天，等到期再走能省下违约金 ' + fmt(penalty) + '，不急就等一等。';
  }
  const lines = [
    s.name + '（' + (s.city || '') + '）：月营收约 ' + fmt(monthlyRev) + '，月利润约 ' + fmt(monthlyProfit) + (losing ? '，在持续亏损' : '') + (revEstimated ? '（这家店没记细账，先按全公司平均数估）' : '') + '。',
    '租约：月租 ' + fmt(rentMonthly) + (rentEstimated ? '（按面积估算）' : '') + (leaseDaysLeft == null ? '，到期日没记在册' : leaseDaysLeft < 0 ? '，已经到期约 ' + (-leaseDaysLeft) + ' 天' : '，还剩约 ' + leaseDaysLeft + ' 天') + '；提前解约违约金 ' + fmt(penalty) + '，押金不退。',
    '员工：编制 ' + staff + ' 人' + (staffEstimated ? '（按新店编制估算）' : '') + '，关店安置费 ' + fmt(severance) + '（约 ' + transferred + ' 人转其他店、' + (staff - transferred) + ' 人协商解除）；售店人随店走，留任安置 ' + fmt(sellStaffSettle) + '。',
    '关店：先付 ' + fmt(closeGross) + '，设备回收 ' + fmt(recovery) + '，净花 ' + fmt(closeNetCost) + '。',
    '售店：估价 ' + fmt(salePrice) + '，中介与交接等费用 ' + fmt(sellCosts) + '，净回 ' + fmt(sellNetGain) + '。',
    advice,
  ];
  return {
    ok: true, storeId: s.id, name: s.name, city: s.city || null, day: _s248Day(),
    staff, staffEstimated, staffRecords: _s248StoreStaffRecords(s.id),
    rentMonthly, rentEstimated, leaseDaysLeft, health, rating,
    monthlyRev, monthlyProfit, losing, revEstimated,
    close: { penalty, severance, recovery, gross: closeGross, netCost: closeNetCost, transferred, released: staff - transferred },
    sell: { salePrice, brokerFee, handoverFee: P.sellHandoverFee, staffSettle: sellStaffSettle, costs: sellCosts, netGain: sellNetGain },
    recommendation, advice, lines, cash: _s248Cash(),
  };
}
/* 员工去向真处置：关店一半转其他店、其余解除；售店人随店走 */
function _s248DisposeStaff(store, mode, remaining) {
  let transferred = 0, released = 0, followedBuyer = 0;
  try {
    const emp3 = GAME.state.sim2 && GAME.state.sim2.emp3;
    const staffList = (emp3 && emp3.staff && Array.isArray(emp3.staff[store.id])) ? emp3.staff[store.id] : null;
    if (staffList) {
      staffList.forEach((e, i) => {
        if (mode === 'sell') { followedBuyer++; return; }
        if (i % 2 === 0 && remaining.length) {
          const dest = remaining[transferred % remaining.length];
          if (!Array.isArray(emp3.staff[dest.id])) emp3.staff[dest.id] = [];
          emp3.staff[dest.id].push(e);
          if (typeof dest.staff === 'number') dest.staff += 1;
          transferred++;
        } else released++;
      });
      delete emp3.staff[store.id];
    }
  } catch (e) {}
  try {
    const emps = GAME.state.employees && GAME.state.employees.list;
    if (Array.isArray(emps)) {
      let seen = 0;
      emps.forEach(e => {
        if (e && e.storeId != null && String(e.storeId) === String(store.id) && e.status !== '离职') {
          seen++;
          if (mode === 'sell') { e.status = '随店转让'; followedBuyer++; }
          else if (seen % 2 === 1 && remaining.length) { e.storeId = remaining[0].id; transferred++; }
          else { e.status = '离职'; released++; }
        }
      });
    }
  } catch (e) {}
  return { transferred, released, followedBuyer };
}
/* 关店孤儿清理（同整城撤出口径）：外卖店面下线、在途单退款取消、
 * 自营骑手转其他店、配送范围撤下、口碑记录随店走 */
function _s248StoreOrphanCleanup(store, remaining) {
  try {
    const plats = GAME.state.platforms;
    if (plats && Array.isArray(plats.storefronts)) plats.storefronts.forEach(f => {
      if (f && String(f.storeId) === String(store.id) && f.status === '营业中') { f.status = '已关店'; f.closedDay = _s248Day(); }
    });
  } catch (e) {}
  try {
    const deliv = GAME.state.delivery;
    if (deliv) {
      if (Array.isArray(deliv.orders) && typeof delivCancelOrder === 'function') {
        deliv.orders.filter(o => o && String(o.storeId) === String(store.id) && ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0)
          .forEach(o => { try { delivCancelOrder(o.id, 'refused'); } catch (e) {} });
      }
      if (Array.isArray(deliv.riders)) deliv.riders.forEach(r => {
        if (r && r.provider === 'self' && String(r.storeId) === String(store.id)) r.storeId = remaining.length ? remaining[0].id : null;
      });
      if (Array.isArray(deliv.zones)) deliv.zones = deliv.zones.filter(z => !z || String(z.storeId) !== String(store.id));
    }
  } catch (e) {}
  try {
    const cust = GAME.state.customers;
    if (cust) { if (cust.mix) delete cust.mix[store.id]; if (cust.rep) delete cust.rep[store.id]; }
  } catch (e) {}
}
function _s248RemoveStore(store) {
  const list = GAME.state.stores.list;
  for (let i = list.length - 1; i >= 0; i--) if (String(list[i].id) === String(store.id)) list.splice(i, 1);
  GAME.state.stores.total = Math.max(0, (GAME.state.stores.total || 0) - 1);
  if (store.city === '广州') GAME.state.stores.gz = Math.max(0, (GAME.state.stores.gz || 0) - 1);
  if (GAME.mut.stores && typeof GAME.mut.stores.rebuildByCity === 'function') GAME.mut.stores.rebuildByCity();
  try { if (GAME._bump) GAME._bump(); } catch (e) {}
}
function strategyExitStore(storeId, mode, opts) {
  mode = mode === 'sell' ? 'sell' : mode === 'close' ? 'close' : null;
  if (!mode) return { ok: false, reason: '去留只有两条路：关店（close）或售店（sell）。', msg: '去留只有两条路：关店或售店。' };
  const assess = strategyExitAssess(storeId);
  if (!assess.ok) return assess;
  if (!opts || opts.confirm !== true) {
    const msg = (mode === 'close' ? '关掉' : '卖掉') + assess.name + '不可逆，' + (mode === 'close'
      ? '先付 ' + fmt(assess.close.gross) + '、设备回收 ' + fmt(assess.close.recovery) + '、净花 ' + fmt(assess.close.netCost)
      : '估价 ' + fmt(assess.sell.salePrice) + '、费用 ' + fmt(assess.sell.costs) + '、净回 ' + fmt(assess.sell.netGain))
      + '，员工' + (mode === 'close' ? '约 ' + assess.close.transferred + ' 人转店、' + assess.close.released + ' 人解除' : '随店走')
      + '。想好了带 confirm:true 再执行。';
    return { ok: false, needConfirm: true, reason: msg, msg, assess };
  }
  const total = (typeof GAME_STORES !== 'undefined') ? GAME_STORES : _s248Stores().length;
  if (total <= 1) return { ok: false, reason: '这是公司最后一家店，关了卖了就没生意了，先开新店再谈去留。', msg: '这是公司最后一家店，先开新店再谈去留。', assess };
  const store = _s248Stores().find(x => String(x.id) === String(storeId));
  const remaining = _s248Stores().filter(x => String(x.id) !== String(storeId));
  let cashDelta;
  if (mode === 'close') {
    if (_s248Cash() < assess.close.gross) {
      const msg = '关' + assess.name + '要先付 ' + fmt(assess.close.gross) + '（违约金 ' + fmt(assess.close.penalty) + ' + 员工安置 ' + fmt(assess.close.severance) + '），账上现金还差 ' + fmt(assess.close.gross - _s248Cash()) + '，等回款或贷款到账再关。';
      return { ok: false, reason: msg, msg, assess };
    }
    if (!_s248Spend(assess.close.gross, assess.name + '关店处置')) return { ok: false, reason: '账上现金不够，这笔钱付不出去，店没动。', msg: '账上现金不够，店没动。', assess };
    if (assess.close.recovery > 0) _s248Earn(assess.close.recovery, assess.name + '关店设备回收');
    cashDelta = -assess.close.netCost;
  } else {
    if (_s248Cash() + assess.sell.salePrice < assess.sell.costs) {
      const msg = '卖' + assess.name + '的费用 ' + fmt(assess.sell.costs) + ' 比售价加现金还多，这笔买卖做不成。';
      return { ok: false, reason: msg, msg, assess };
    }
    _s248Earn(assess.sell.salePrice, assess.name + '售店款');
    if (assess.sell.costs > 0 && !_s248Spend(assess.sell.costs, assess.name + '售店费用')) {
      return { ok: false, reason: '售店费用付不出去，交易先停下。', msg: '售店费用付不出去。', assess };
    }
    cashDelta = assess.sell.netGain;
  }
  const staffResult = _s248DisposeStaff(store, mode, remaining);
  _s248RemoveStore(store);
  _s248StoreOrphanCleanup(store, remaining);
  const v = _s248State();
  const rec = {
    day: _s248Day(), mode, storeId: store.id, name: assess.name, city: assess.city,
    cashDelta, penalty: assess.close.penalty, severance: assess.close.severance, recovery: assess.close.recovery,
    salePrice: mode === 'sell' ? assess.sell.salePrice : 0, sellCosts: mode === 'sell' ? assess.sell.costs : 0,
    staff: assess.staff, transferred: staffResult.transferred, released: staffResult.released, followedBuyer: staffResult.followedBuyer,
    monthlyProfit: assess.monthlyProfit,
  };
  v.exits.unshift(rec);
  if (v.exits.length > 60) v.exits.length = 60;
  _s248Ledger(v, { kind: mode === 'close' ? '关店' : '售店', amount: cashDelta, text: (mode === 'close'
    ? assess.name + '关店：违约金 ' + fmt(assess.close.penalty) + '、员工安置 ' + fmt(assess.close.severance) + '、设备回收 ' + fmt(assess.close.recovery) + '，净花 ' + fmt(assess.close.netCost) + '。'
    : assess.name + '售店：售价 ' + fmt(assess.sell.salePrice) + '、费用 ' + fmt(assess.sell.costs) + '，净回 ' + fmt(assess.sell.netGain) + '，员工随店走。') });
  strategyLog((mode === 'close' ? '关掉' : '卖掉') + assess.name + '（' + (assess.city || '') + '），全国门店还剩 ' + GAME_STORES + ' 家。');
  _s248Feed(mode === 'close'
    ? assess.name + '关门了，员工该转的转、该安置的安置，设备回收了 ' + fmt(assess.close.recovery) + '。'
    : assess.name + '卖给了同行，净回 ' + fmt(assess.sell.netGain) + '，店里的人随店走，客人那边换了招牌。');
  return { ok: true, mode, exit: rec, assess, storesLeft: (typeof GAME_STORES !== 'undefined') ? GAME_STORES : _s248Stores().length, cash: _s248Cash() };
}
/* 整城退出评估（免费、只读）：逐店处置清单 + 汇总，汇总与整城撤出
 * 既有口径一致（cityExitPreview 在场时以它为准，含广州聚合店）。 */
function strategyExitCityAssess(city) {
  const rows = _s248Stores().filter(s => s.city === city).map(s => strategyExitAssess(s.id)).filter(r => r.ok);
  let preview = null;
  try { if (typeof cityExitPreview === 'function') preview = cityExitPreview(city); } catch (e) { preview = null; }
  const aggCount = preview ? (preview.aggCount || 0) : 0;
  const totals = preview ? {
    storeCount: preview.storeCount, staff: preview.staff, penalty: preview.penalty,
    severance: preview.severance, recovery: preview.recovery, gross: preview.gross,
    netCost: preview.netCost, shortfall: preview.shortfall, franchiseStores: preview.franchiseStores || 0,
  } : {
    storeCount: rows.length, staff: rows.reduce((n, r) => n + r.staff, 0),
    penalty: rows.reduce((n, r) => n + r.close.penalty, 0),
    severance: rows.reduce((n, r) => n + r.close.severance, 0),
    recovery: rows.reduce((n, r) => n + r.close.recovery, 0),
    gross: rows.reduce((n, r) => n + r.close.gross, 0),
    netCost: rows.reduce((n, r) => n + r.close.netCost, 0),
    shortfall: Math.max(0, rows.reduce((n, r) => n + r.close.gross, 0) - _s248Cash()),
    franchiseStores: 0,
  };
  const reasons = preview ? (preview.reasons || []).slice() : (rows.length ? [] : ['我们在' + city + '还没有店，谈不上撤出。']);
  const losingRows = rows.filter(r => r.losing);
  return {
    ok: reasons.length === 0, city, day: _s248Day(), rows, aggCount, totals, reasons,
    losingCount: losingRows.length, monthlyProfit: rows.reduce((n, r) => n + r.monthlyProfit, 0),
    sellNetGainTotal: rows.reduce((n, r) => n + r.sell.netGain, 0),
    cash: _s248Cash(),
    lines: [
      '我们在' + city + '有 ' + totals.storeCount + ' 家店' + (aggCount ? '（含 ' + aggCount + ' 家没逐店记账的店）' : '') + '，其中 ' + losingRows.length + ' 家在亏损，逐店记账的店月利润合计 ' + fmt(rows.reduce((n, r) => n + r.monthlyProfit, 0)) + '。',
      '整城撤出要先付 ' + fmt(totals.gross) + '（违约金 ' + fmt(totals.penalty) + ' + 员工安置 ' + fmt(totals.severance) + '，共 ' + totals.staff + ' 人），设备回收 ' + fmt(totals.recovery) + '，净花 ' + fmt(totals.netCost) + '。',
      totals.franchiseStores ? city + '的 ' + totals.franchiseStores + ' 家加盟店不受撤出影响，照常营业。' : '逐店卖掉的话，逐店估价净回合计约 ' + fmt(rows.reduce((n, r) => n + r.sell.netGain, 0)) + '，可以和整城关店比一比。',
    ].concat(reasons),
  };
}
function strategyExitCity(city, opts) {
  const assess = strategyExitCityAssess(city);
  if (!assess.rows.length && !assess.aggCount) return { ok: false, reason: '我们在' + city + '还没有店，谈不上撤出。', msg: '我们在' + city + '还没有店。', assess };
  if (!opts || opts.confirm !== true) {
    const msg = '整城撤出' + city + '不可逆：关 ' + assess.totals.storeCount + ' 家店，先付 ' + fmt(assess.totals.gross) + '、设备回收 ' + fmt(assess.totals.recovery) + '、净花 ' + fmt(assess.totals.netCost) + '，其余城市门店口碑会受点影响。想好了带 confirm:true 再执行。';
    return { ok: false, needConfirm: true, reason: msg, msg, assess };
  }
  if (typeof exitCity !== 'function') return { ok: false, reason: '整城撤出眼下办不了，先逐店关店或售店，一家一家处置。', msg: '整城撤出眼下办不了。', assess };
  const r = exitCity(city);
  if (!r || !r.ok) return { ok: false, reason: (r && r.reason) || '整城撤出没执行成。', msg: (r && r.reason) || '整城撤出没执行成。', assess, preview: r && r.preview };
  const v = _s248State();
  const rec = {
    day: _s248Day(), mode: 'city', city, storeCount: r.exit.storeCount, staff: r.exit.staff,
    transferred: r.exit.transferred, released: r.exit.released,
    penalty: r.exit.penalty, severance: r.exit.severance, recovery: r.exit.recovery,
    cashDelta: -r.exit.netCost, franchiseStores: r.exit.franchiseStores || 0,
  };
  v.exits.unshift(rec);
  if (v.exits.length > 60) v.exits.length = 60;
  _s248Ledger(v, { kind: '整城退出', amount: rec.cashDelta, text: '整城撤出' + city + '：关 ' + rec.storeCount + ' 家店，净花 ' + fmt(r.exit.netCost) + '（' + rec.transferred + ' 人转其他城市、' + rec.released + ' 人协商解除）。' });
  strategyLog('整城撤出' + city + '：关了 ' + rec.storeCount + ' 家店，净花 ' + fmt(r.exit.netCost) + '，全国门店还剩 ' + GAME_STORES + ' 家。');
  return { ok: true, mode: 'city', city, exit: rec, assess, storesLeft: (typeof GAME_STORES !== 'undefined') ? GAME_STORES : _s248Stores().length, cash: _s248Cash() };
}

/* ---- 日界 tick（集成组挂 sim 日界）：幂等，没设组合时零变化不落键 ---- */
function strategyV248Tick(day) {
  const today = (day != null && isFinite(+day)) ? Math.floor(+day) : _s248Day();
  if (!_s248Has()) return { ok: true, idle: true, allocated: 0, reason: '还没定战略投资组合，今天没什么要划的。' };
  const v = _s248State();
  const p = v.portfolio;
  v.lastTickDay = today;
  const fundReconciled = _s248ReconcileAcquireFund(v);
  if (!p || !p.active) return { ok: true, idle: true, allocated: 0, fundReconciled, reason: '投资组合停着，今天不划钱。' };
  let allocated = 0, returnTotal = 0, cycles = 0, blocked = null, gateBlocked = null;
  while (today >= p.nextDueDay && cycles < 12) {
    const dueDay = p.nextDueDay;
    const wasGatePending = p.gatePendingDueDay === dueDay;
    const r = _s248AllocateMonth(v, p, dueDay);
    if (r.gateBlocked) {
      /* 超线等确认：不落空、不欠账、不推进到期日，确认
       * 或董事会表决通过后日界自动划这一笔。只记一次。 */
      if (!wasGatePending) {
        _s248Ledger(v, { kind: '划拨拦截', amount: 0, text: r.reason });
        strategyLog('战略投资这个月的划拨先拦下等确认：' + r.reason);
        _s248Feed('这个月的战略投资 ' + fmt(r.amount) + ' 先拦下了，等你确认再划，一分没动、也不落空。');
      }
      blocked = r.reason;
      gateBlocked = { dueDay, amount: r.amount,
        needFounderConfirm: !!r.needFounderConfirm,
        blockedBy: r.blockedBy || [], reason: r.reason };
      break;
    }
    if (r.blocked) {
      if (today - dueDay >= STRAT248_PARAMS.portfolioCycleDays) {
        /* 拖满一个月还没钱划：这一笔落空，不攒欠账，下一笔照常 */
        p.missedCount += 1;
        p.blockedForDueDay = null;
        p.nextDueDay = dueDay + STRAT248_PARAMS.portfolioCycleDays;
        _s248Ledger(v, { kind: '划拨拦截', amount: 0, text: '这一笔逐月划拨拖满一个月现金还没够，落空了，不欠账。' + (r.reason || '') });
        strategyLog('战略投资这一笔划拨落空：现金一直不够，不欠账，下个月照常。');
        blocked = r.reason;
        cycles++;
        continue;
      }
      if (p.blockedForDueDay !== dueDay) {
        p.blockedForDueDay = dueDay;
        p.blockedCount += 1;
        _s248Ledger(v, { kind: '划拨拦截', amount: 0, text: r.reason || '本月划拨被现金拦下。' });
        strategyLog('战略投资本月划拨被拦下：' + (r.reason || '现金不够。'));
        _s248Feed('这个月的战略投资先拦下了，账上现金不够，等回款到账再划，不硬撑。');
      }
      blocked = r.reason;
      break;
    }
    allocated += r.allocated;
    returnTotal += r.returnTotal || 0;
    cycles++;
  }
  return { ok: true, idle: cycles === 0 && !blocked, allocated, returnTotal, cycles, blocked, gateBlocked, fundReconciled, nextDueDay: p.nextDueDay, portfolio: strategyPortfolioView() };
}
if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.strategy) {
  Object.assign(GAME.mut.strategy, {
    rollingRevise: strategyRollingRevise, reviseEligibility: strategyReviseEligibility,
    setPortfolio: strategySetPortfolio, portfolioView: strategyPortfolioView, stopPortfolio: strategyStopPortfolio,
    confirmPortfolioAlloc: strategyConfirmPortfolioAlloc,
    deployView: strategyDeployView, expandDraft: strategyExpandDraft,
    deployExpand: strategyDeployExpand, deployAcquire: strategyDeployAcquire, deployKitchen: strategyDeployKitchen,
    exitAssess: strategyExitAssess, exitStore: strategyExitStore,
    exitCityAssess: strategyExitCityAssess, exitCity: strategyExitCity,
    tick248: strategyV248Tick,
  });
}

/* ---------- 界面：并入 renderStrategyPlan 的三张卡 ----------
 * 文案只写经营的事：修编要等多久、开会花多少、钱投到哪、店去留算多少账。 */
var _strat248View = { assess: null, cityAssess: null };
/* 组合的钱转到真项目上：新开门店转扩张预算并带入立项、收购转
 * 并购基金备着、中央厨房转扩产投入。文案只写钱到哪、办什么事。 */
function strategyDeployHTML(pf, muted) {
  if (!pf.hasPortfolio) return '';
  const dv = strategyDeployView();
  const draft = dv.expand.draft;
  let html = '<div style="' + muted + ';margin-top:10px">各方向攒下的钱可以转到真项目上：新开门店的钱做扩张预算、直接带入立项；收购的钱进并购基金备着付定金；中央厨房的钱报扩产。转出去的钱不再回组合回报，在项目里挣钱。</div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">' +
    '<span style="font-size:12.5px;font-weight:800">新开门店还能转 ' + fmt(dv.expand.available) + '</span>' +
    '<select id="stgDeployCity">' + draft.cities.map(c => '<option value="' + strategyEsc(c) + '"' + (c === draft.city ? ' selected' : '') + '>' + strategyEsc(c) + '</option>').join('') + '</select>' +
    '<input id="stgDeployCount" type="number" min="1" max="20" value="' + Math.max(1, draft.count) + '" style="width:64px;text-align:right"><span style="font-size:12px;color:var(--mut);font-weight:700">家 · 预算约 ' + fmt(draft.budget) + '（单店 ' + fmt(draft.perStore) + '）</span>' +
    '<button class="actBtn" id="stgDeployExpand">转扩张预算并立项</button></div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">' +
    '<span style="font-size:12.5px;font-weight:800">收购还能转 ' + fmt(dv.acquire.available) + ' · 并购基金备着 ' + fmt(dv.acquire.fundBalance) + '</span>' +
    '<input id="stgDeployAcqWan" type="number" min="0" value="' + Math.round(dv.acquire.available / 10000) + '" style="width:80px;text-align:right"><span style="font-size:12px;color:var(--mut);font-weight:700">万元</span>' +
    '<button class="actBtn" id="stgDeployAcquire">转入并购基金</button></div>';
  html += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">' +
    '<span style="font-size:12.5px;font-weight:800">中央厨房还能转 ' + fmt(dv.kitchen.available) + '</span>' +
    '<button class="actBtn" id="stgDeployKitchen">转扩产投入（加一条产线）</button>' +
    '<span style="font-size:12px;color:var(--mut);font-weight:700">报上去等批，批下来开工，施工款就用这笔钱付。</span></div>';
  return html;
}
function strategyV248HTML() {
  const elig = strategyReviseEligibility();
  const pf = strategyPortfolioView();
  const stores = _s248Stores();
  const cities = [];
  stores.forEach(s => { if (s.city && cities.indexOf(s.city) < 0) cities.push(s.city); });
  const muted = 'font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.9';
  let html = '<div class="miniCard glass" style="margin-bottom:12px"><h4>滚动修编</h4>' +
    '<div style="' + muted + '">' + strategyEsc(elig.reason) +
    (elig.reviseCount ? '已经修编过 ' + elig.reviseCount + ' 次' + (elig.boardAttitude ? '，上次董事会' + strategyEsc(elig.boardAttitude.attitude) + '（偏差 ' + elig.boardAttitude.deviation + '%）' : '') + '。' : '') +
    '修编时用上面填的自定数和原因，新旧目标对比留痕，董事会按改动大小调整扩张额度与融资态度；已经走完的年份不动，剩下的年份重新分解。</div>' +
    '<div style="margin-top:8px"><button class="actBtn" id="stgRollRevise"' + (elig.canRevise ? '' : ' disabled style="opacity:.5"') + '>开董事会滚动修编（' + fmt(elig.cost) + '）</button></div></div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>战略投资组合</h4>' +
    '<div style="' + muted + '">' + (pf.hasPortfolio
      ? '一年投 ' + fmt(pf.annualTotal) + '，逐月划 ' + fmt(pf.monthlyTotal) + '，今年已投 ' + fmt(pf.spentYear) + '、还剩 ' + fmt(pf.remainingYear) + '；累计投出 ' + fmt(pf.totalInvested) + '，已回回报 ' + fmt(pf.totalReturns) + '。' + (pf.active ? '下一笔 ' + fmtDate(pf.nextDueDay) + ' 划。' : '现在停着，不再逐月划钱，已投的回报照常回。') + (pf.blockedCount ? '有 ' + pf.blockedCount + ' 次被现金拦下' + (pf.missedCount ? '、' + pf.missedCount + ' 笔落空' : '') + '。' : '')
      : '把一年的钱分到几个方向上，逐月真划过去：投出去的钱攒进度，也会慢慢回本。现金不够的那一笔会拦下，不硬撑；一个月划的钱满了大事线，先等你确认或董事会表决通过再划，不会悄悄划走。') + '</div>' +
    '<div class="formGrid" style="margin-top:10px"><div><label>年度投入总额（万元）</label><input id="stgPfTotal" type="number" min="0" value="' + (pf.hasPortfolio ? Math.round(pf.annualTotal / 10000) : 240) + '"></div>' +
    pf.directions.map(d => '<div><label>' + d.label + '占比（%）</label><input id="stgPf-' + d.key + '" type="number" min="0" max="100" value="' + (pf.hasPortfolio ? d.share : { expand: 40, acquire: 15, kitchen: 15, brand: 15, digital: 15 }[d.key]) + '"></div>').join('') + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center"><button class="actBtn" id="stgPfSet">' + (pf.hasPortfolio ? '按新占比调整组合' : '定下组合，首笔立即划') + '</button>' +
    (pf.active ? '<button class="actBtn blue" id="stgPfStop">停下逐月划拨</button>' : '') +
    '<span style="font-size:12px;color:var(--mut);font-weight:700">各方向占比要凑满 100%。</span></div>' +
    (pf.pendingGate ? '<div style="' + muted + ';margin-top:8px;color:#FFD98A">' +
      strategyEsc(pf.pendingGate.reason) +
      (pf.pendingGate.needFounderConfirm
        ? ' <button class="actBtn" id="stgPfConfirm">确认划这一笔 ' + fmt(pf.pendingGate.amount) + '</button>'
        : '') + '</div>' : '') +
    (pf.hasPortfolio ? '<table class="pl" style="margin-top:10px"><tr><th>方向</th><th class="r">占比</th><th class="r">每月划</th><th class="r">累计投出</th><th class="r">已回回报</th><th>进度</th></tr>' +
      pf.directions.map(d => '<tr><td>' + d.label + '<small style="color:var(--mut)"> · ' + d.dept + '</small></td><td class="r">' + d.share + '%</td><td class="r">' + fmt(d.monthlyAmount) + '</td><td class="r">' + fmt(d.invested) + '</td><td class="r">' + fmt(d.returnsEarned) + '</td><td>' + strategyEsc(d.progressText) + '</td></tr>').join('') + '</table>' +
      (pf.ledger.length ? '<div style="' + muted + ';margin-top:8px">' + pf.ledger.slice(0, 4).map(x => fmtDate(x.day) + ' ' + strategyEsc(x.text)).join('<br>') + '</div>' : '') : '') +
    strategyDeployHTML(pf, muted) + '</div>';
  const assess = _strat248View.assess;
  const cityAssess = _strat248View.cityAssess;
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>门店去留</h4>' +
    '<div style="' + muted + '">哪家店持续亏损、租约还剩多久、关掉卖掉各算多少账，先免费评估看清楚再拍板。真关真卖不可逆，动手前会再确认一次。</div>' +
    (stores.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:10px"><select id="stgExitStore">' +
      stores.map(s => '<option value="' + strategyEsc(s.id) + '"' + (assess && String(assess.storeId) === String(s.id) ? ' selected' : '') + '>' + strategyEsc(s.name) + '（' + strategyEsc(s.city || '') + '）</option>').join('') + '</select>' +
      '<button class="actBtn" id="stgExitAssess">免费评估这家店</button>' +
      (assess && assess.ok ? '<button class="actBtn red" id="stgExitClose">关掉这家店</button><button class="actBtn" id="stgExitSell">卖掉这家店</button>' : '') + '</div>' +
      (assess && assess.ok ? '<div style="' + muted + ';margin-top:8px"><b style="color:#FFD98A">' + strategyEsc(assess.recommendation) + '</b><br>' + assess.lines.map(l => strategyEsc(l)).join('<br>') + '</div>' : '')
      : '<div style="' + muted + ';margin-top:8px">还没有门店可评估。</div>') +
    (cities.length ? '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:12px"><select id="stgExitCity">' +
      cities.map(c => '<option value="' + strategyEsc(c) + '"' + (cityAssess && cityAssess.city === c ? ' selected' : '') + '>' + strategyEsc(c) + '</option>').join('') + '</select>' +
      '<button class="actBtn" id="stgExitCityAssess">评估整城退出</button>' +
      (cityAssess ? '<button class="actBtn red" id="stgExitCityGo">整城撤出' + strategyEsc(cityAssess.city) + '</button>' : '') + '</div>' +
      (cityAssess ? '<div style="' + muted + ';margin-top:8px">' + cityAssess.lines.map(l => strategyEsc(l)).join('<br>') +
        (cityAssess.rows.length ? '<br>' + cityAssess.rows.map(r => strategyEsc(r.name) + '：月利润 ' + fmt(r.monthlyProfit) + '，关店净花 ' + fmt(r.close.netCost) + '，售店净回 ' + fmt(r.sell.netGain) + '（' + strategyEsc(r.recommendation) + '）').join('<br>') : '') + '</div>' : '') : '') +
    '</div>';
  return html;
}
function strategyV248Bind(el, B, dept, rerender) {
  if (!el || typeof el.querySelector !== 'function') return;
  const ask = text => { try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text); } catch (e) {} return true; };
  const rollBtn = el.querySelector('#stgRollRevise');
  if (rollBtn) rollBtn.addEventListener('click', () => {
    const custom = {
      stores: +(el.querySelector('#stgStores') || {}).value,
      annualRev: Math.round((+(el.querySelector('#stgRevWan') || {}).value || 0) * 10000),
      marginRate: +(el.querySelector('#stgMargin') || {}).value,
      cities: +(el.querySelector('#stgCities') || {}).value,
    };
    const reason = (el.querySelector('#stgReason') || {}).value || '';
    const r = strategyRollingRevise(custom, reason);
    rerender(r.ok ? '✔ 滚动修编完成，开会花了 ' + fmt(r.cost) + '，与旧目标偏差 ' + r.deviation.score + '%，董事会' + r.board.attitude + '。' : r.msg);
  });
  const pfSet = el.querySelector('#stgPfSet');
  if (pfSet) pfSet.addEventListener('click', () => {
    const shares = {};
    Object.keys(STRAT248_DIRECTIONS).forEach(k => { shares[k] = +(el.querySelector('#stgPf-' + k) || {}).value || 0; });
    const r = strategySetPortfolio({ annualTotal: Math.round((+(el.querySelector('#stgPfTotal') || {}).value || 0) * 10000), shares });
    if (!r.ok) { rerender(r.msg); return; }
    const t = strategyV248Tick(_s248Day());
    rerender(t.allocated > 0 ? '✔ 组合定下，首笔 ' + fmt(t.allocated) + ' 已划进各方向，往后逐月划。' : '✔ 组合定下。' + (t.blocked || '首笔到日子再划。'));
  });
  const pfStop = el.querySelector('#stgPfStop');
  if (pfStop) pfStop.addEventListener('click', () => {
    const r = strategyStopPortfolio();
    rerender(r.ok ? '✔ 已停下逐月划拨，已投的钱回报照常回。' : r.msg);
  });
  const pfConfirm = el.querySelector('#stgPfConfirm');
  if (pfConfirm) pfConfirm.addEventListener('click', () => {
    const r = strategyConfirmPortfolioAlloc();
    rerender(r.ok ? '✔ ' + r.msg : r.msg);
  });
  const depExpand = el.querySelector('#stgDeployExpand');
  if (depExpand) depExpand.addEventListener('click', () => {
    const city = (el.querySelector('#stgDeployCity') || {}).value;
    const count = +(el.querySelector('#stgDeployCount') || {}).value;
    const r = strategyDeployExpand({ city, count });
    rerender(r.ok ? '✔ ' + r.msg : r.msg);
  });
  const depAcquire = el.querySelector('#stgDeployAcquire');
  if (depAcquire) depAcquire.addEventListener('click', () => {
    const wan = +(el.querySelector('#stgDeployAcqWan') || {}).value;
    const r = strategyDeployAcquire({ amount: Math.round((wan || 0) * 10000) });
    rerender(r.ok ? '✔ ' + r.msg : r.msg);
  });
  const depKitchen = el.querySelector('#stgDeployKitchen');
  if (depKitchen) depKitchen.addEventListener('click', () => {
    const r = strategyDeployKitchen({ kind: 'line' });
    rerender(r.ok ? '✔ ' + r.msg : r.msg);
  });
  const assessBtn = el.querySelector('#stgExitAssess');
  if (assessBtn) assessBtn.addEventListener('click', () => {
    const sel = el.querySelector('#stgExitStore');
    _strat248View.assess = strategyExitAssess(sel ? sel.value : null);
    rerender(_strat248View.assess.ok ? '✔ 评估出来了：' + _strat248View.assess.recommendation + '，账都在下面。' : _strat248View.assess.reason);
  });
  const closeBtn = el.querySelector('#stgExitClose');
  if (closeBtn) closeBtn.addEventListener('click', () => {
    const a = _strat248View.assess;
    if (!a) return;
    if (!ask('关掉' + a.name + '不可逆：先付 ' + fmt(a.close.gross) + '，设备回收 ' + fmt(a.close.recovery) + '，净花 ' + fmt(a.close.netCost) + '。确定关？')) return;
    const r = strategyExitStore(a.storeId, 'close', { confirm: true });
    if (r.ok) _strat248View.assess = null;
    rerender(r.ok ? '✔ ' + a.name + '已关，全国门店还剩 ' + r.storesLeft + ' 家。' : r.reason);
  });
  const sellBtn = el.querySelector('#stgExitSell');
  if (sellBtn) sellBtn.addEventListener('click', () => {
    const a = _strat248View.assess;
    if (!a) return;
    if (!ask('卖掉' + a.name + '不可逆：估价 ' + fmt(a.sell.salePrice) + '，费用 ' + fmt(a.sell.costs) + '，净回 ' + fmt(a.sell.netGain) + '，员工随店走。确定卖？')) return;
    const r = strategyExitStore(a.storeId, 'sell', { confirm: true });
    if (r.ok) _strat248View.assess = null;
    rerender(r.ok ? '✔ ' + a.name + '已卖，净回 ' + fmt(r.exit.cashDelta) + '，全国门店还剩 ' + r.storesLeft + ' 家。' : r.reason);
  });
  const cityAssessBtn = el.querySelector('#stgExitCityAssess');
  if (cityAssessBtn) cityAssessBtn.addEventListener('click', () => {
    const sel = el.querySelector('#stgExitCity');
    _strat248View.cityAssess = strategyExitCityAssess(sel ? sel.value : '');
    rerender('✔ ' + _strat248View.cityAssess.city + '整城退出账算出来了，逐店处置都在下面。');
  });
  const cityGoBtn = el.querySelector('#stgExitCityGo');
  if (cityGoBtn) cityGoBtn.addEventListener('click', () => {
    const a = _strat248View.cityAssess;
    if (!a) return;
    if (!ask('整城撤出' + a.city + '不可逆：关 ' + a.totals.storeCount + ' 家店，净花 ' + fmt(a.totals.netCost) + '。确定撤？')) return;
    const r = strategyExitCity(a.city, { confirm: true });
    if (r.ok) { _strat248View.cityAssess = null; _strat248View.assess = null; }
    rerender(r.ok ? '✔ 已撤出' + a.city + '，全国门店还剩 ' + r.storesLeft + ' 家。' : r.reason);
  });
}
function renderStrategyV248(el, B, dept) {
  if (!el) return;
  el.innerHTML = strategyV248HTML();
  strategyV248Bind(el, B, dept, msg => { if (msg && typeof toastMsg === 'function') toastMsg(msg); renderStrategyV248(el, B, dept); });
}
