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
/* 修订目标留痕：已走完的年份里程碑不动，剩余年份从上一个里程碑
 * （或基期）重新分解到新目标，旧目标与原因记进 revisions。 */
function strategyReviseTargets(custom, reason) {
  const st = strategyState();
  if (!st.plan) return { ok: false, msg: '还没有五年目标可修订。' };
  const plan = st.plan;
  const targets = strategyTargetsFor('custom', plan.base, custom);
  const doneYears = Math.min(STRAT_PARAMS.years - 1, Math.floor((gDay - plan.startDay) / 365));
  const keep = plan.milestones.filter(m => m.idx <= doneYears);
  const fromPoint = keep.length ? keep[keep.length - 1] : plan.base;
  plan.revisions.unshift({ day: gDay, kind: '修订五年目标', from: plan.targets, to: targets, reason: String(reason || '').trim() || '复盘后调整' });
  plan.targets = targets;
  plan.ambition = 'custom';
  plan.milestones = keep.concat(strategyMilestones(plan.base, targets, plan.startYear, doneYears, fromPoint));
  st.scenario = null;
  strategyLog('修订五年目标：门店冲 ' + targets.stores + ' 家、年营收 ' + fmt(targets.annualRev) + '（' + plan.revisions[0].reason + '），已走完的 ' + doneYears + ' 年里程碑保持不变。');
  return { ok: true, plan };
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
    '<div class="formGrid" style="margin-top:10px">' +
    '<div><label>自定门店数（五年后）</label><input id="stgStores" type="number" min="1" value="' + (plan ? plan.targets.stores : Math.round(actual.stores * 2.2)) + '"></div>' +
    '<div><label>自定年营收（万元）</label><input id="stgRevWan" type="number" min="0" value="' + Math.round((plan ? plan.targets.annualRev : strategyBaseOf(actual).annualRev * 2.8) / 10000) + '"></div>' +
    '<div><label>自定净利率（%）</label><input id="stgMargin" type="number" step="0.1" value="' + (plan ? plan.targets.marginRate : +(strategyBaseOf(actual).marginRate + 2.5).toFixed(1)) + '"></div>' +
    '<div><label>自定覆盖城市（座）</label><input id="stgCities" type="number" min="1" max="6" value="' + (plan ? plan.targets.cities : Math.min(6, actual.cities + 2)) + '"></div></div>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="actBtn" id="stgCustom">' + (plan ? '按自定数修订目标' : '按自定数定目标') + '</button>' +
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
  el.innerHTML = html;
  const rerender = msg => { if (msg && typeof toastMsg === 'function') toastMsg(msg); renderStrategyPlan(el, B, dept); };
  el.querySelectorAll('[data-stg-amb]').forEach(b => b.addEventListener('click', () => {
    const r = strategySetPlan(b.dataset.stgAmb);
    rerender('✔ 五年目标已定（' + STRAT_AMBITIONS[b.dataset.stgAmb].label + '）：门店冲 ' + r.plan.targets.stores + ' 家，逐年里程碑已分解。');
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
      const r = strategyReviseTargets(custom, reason);
      rerender(r.ok ? '✔ 目标已修订并留痕，剩余年份里程碑已重新分解。' : r.msg);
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
}
