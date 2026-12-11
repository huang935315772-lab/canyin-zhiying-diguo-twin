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
