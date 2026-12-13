/* ================= 总部 · 8 大跨部门管理系统 ================= */
/* v2.4：城市面板订阅（原在扩张计划块内，expand.js 纳入 BLOCKS 前移到块外，行为不变） */
if (typeof GAME !== 'undefined' && GAME.on && typeof refreshCityPanel === 'function') { GAME.on('stores', refreshCityPanel); GAME.on('time', refreshCityPanel); }
const CROSS = [
  { id: 'appr', name: '企业审批中心', ic: 'scale', desc: '采购 · 付款 · 招聘 · 预算 · 合同 · 投资 · 门店建设', stat: () => '待审批 ' + apprCount() + ' 件' },
  { id: 'proj', name: '企业项目管理中心', ic: 'briefcase', desc: '新店建设 · 系统开发 · 品牌活动 · 组织改革', stat: () => '进行中 ' + projAll().filter(p => p.status === '进行中').length + ' 个' },
  { id: 'meet', name: '企业会议管理中心', ic: 'users', desc: '会议安排 · 议题 · 纪要 · 决议与任务追踪', stat: () => '待召开 ' + XMEET.filter(m => m.st === '待召开').length + ' 场' },
  { id: 'reg', name: '企业制度管理中心', ic: 'doc', desc: '制度发布 · 修订 · 版本管理 · 员工签收 · 执行检查', stat: () => '制度 42 项 · 签收率 91%' },
  { id: 'arch', name: '企业档案中心', ic: 'folder', desc: '合同 · 证照 · 财务凭证 · 员工档案 · 项目文件', stat: () => '已归档 1,786 份' },
  { id: 'task', name: '企业任务督办中心', ic: 'flag', desc: '跨部门任务分配 · 责任人 · 截止日期 · 逾期提醒', stat: () => '逾期 ' + XTASK.filter(t => t.due < gDay && t.pr < 100).length + ' 件' },
  { id: 'perf', name: '企业绩效管理中心', ic: 'target', desc: '部门 KPI · 员工绩效 · 目标完成率 · 奖金与考核周期', stat: () => '本月考核进行中' },
  { id: 'risk', name: '企业风险预警中心', ic: 'alert', desc: '哪家店不对劲、哪件事快出问题，提前给老板提个醒', stat: () => XRISK().filter(r => r.lv >= 3).length + ' 项高风险' },
];
/* XPROJ / XMEET / XREG / XARCH / XTASK / XWARN 已迁入 GAME.state.cross（store.js 代理） */
function seedCross() {
  if (XPROJ) return;
  XPROJ = [
    { name: '中央厨房二期', type: '新店建设', dept: '拓展建设中心', lead: '郑强', pr: 82, st: '进行中', due: gDay + 9, bud: 320 },
    { name: '国庆营销活动', type: '品牌活动', dept: '品牌营销中心', lead: '赵思远', pr: 74, st: '进行中', due: gDay + 6, bud: 86 },
    { name: '云存档二期（手动槽同步）', type: '系统开发', dept: '信息技术中心', lead: '吴磊', pr: 48, st: '进行中', due: gDay + 12, bud: 28 },
    { name: '大区架构调整', type: '组织改革', dept: 'CEO 办公室', lead: '林静姝', pr: 35, st: '进行中', due: gDay + 25, bud: 12 },
    { name: '供应链冷链改造', type: '新店建设', dept: '供应链中心', lead: '王磊', pr: 20, st: '立项', due: gDay + 40, bud: 150 },
    { name: '会员体系升级', type: '系统开发', dept: '信息技术中心', lead: '吴磊', pr: 100, st: '已完成', due: gDay - 2, bud: 46 },
  ];
  XMEET = [
    { name: '经营周例会', when: '每周一 10:00', depts: '运营 + 财务 + 人力', host: '王建国', st: '已归档', res: 2 },
    { name: '食品安全专项会', when: fmtDate(gDay + 1) + ' 14:00', depts: '质量安全 + 运营', host: '孙丽', st: '待召开', res: 0 },
    { name: '预算评审会', when: fmtDate(gDay + 2) + ' 10:00', depts: '财务 + CEO 办公室', host: '刘芳', st: '待召开', res: 0 },
    { name: '跨部门协调会', when: '本周三 14:00', depts: '运营 + 供应链 + 客服', host: '王建国', st: '待召开', res: 0 },
    { name: '扩张推进会', when: fmtDate(gDay + 4) + ' 15:00', depts: '拓展 + 战略 + 财务', host: '郑强', st: '待召开', res: 0 },
  ];
  XREG = [
    { name: '食品安全操作规范', ver: '3.2', dept: '质量安全中心', eff: '2026-10-01', sign: 96 },
    { name: '采购审批权限表', ver: '2.0', dept: '供应链中心', eff: '2026-09-15', sign: 91 },
    { name: '员工手册', ver: '4.1', dept: '人力资源中心', eff: '2026-08-01', sign: 98 },
    { name: '门店运营标准', ver: '3.0', dept: '运营管理中心', eff: '2026-10-08', sign: 88 },
    { name: '财务报销制度', ver: '2.4', dept: '财务管理中心', eff: '2026-09-01', sign: 93 },
    { name: '数据安全管理办法', ver: '1.8', dept: '信息技术中心', eff: '2026-07-20', sign: 85 },
  ];
  XARCH = [
    ['行无疆·广州天河城店租赁合同', '合同', '法务合规中心', '2026-03-12', '机密'], ['食品经营许可证（总部）', '证照', '法务合规中心', '2026-01-05', '公开'],
    ['2026 年 8 月财务凭证', '财务凭证', '财务管理中心', '2026-09-05', '内部'], ['店长劳动合同模板', '员工档案', '人力资源中心', '2026-06-18', '内部'],
    ['云存档项目验收报告', '项目文件', '信息技术中心', '2026-11-20', '内部'], ['行无疆·上海陆家嘴店装修合同', '合同', '拓展建设中心', '2026-04-22', '机密'],
    ['供应商准入评审记录', '合同', '供应链中心', '2026-08-30', '内部'], ['食品安全巡检记录（9 月）', '项目文件', '质量安全中心', '2026-10-02', '内部'],
  ];
  XTASK = [
    { name: '完成 Q3 门店经营诊断复盘', dept: '运营管理中心', owner: '陈志强', due: gDay + 2, pr: 60 },
    { name: '供应商价格异常调查', dept: '供应链中心', owner: '王磊', due: gDay - 1, pr: 40 },
    { name: '国庆营销物料终审', dept: '品牌营销中心', owner: '赵思远', due: gDay + 1, pr: 80 },
    { name: '预算执行偏差说明', dept: '财务管理中心', owner: '刘芳', due: gDay + 3, pr: 30 },
    { name: '新店店长招聘（10 人）', dept: '人力资源中心', owner: '张慧', due: gDay + 5, pr: 55 },
    { name: '冷链温度监控系统上线', dept: '信息技术中心', owner: '吴磊', due: gDay - 2, pr: 90 },
    { name: '行无疆·北京1店整改复查', dept: '质量安全中心', owner: '孙丽', due: gDay + 0, pr: 70 },
  ];
  XWARN = [
    { name: '可用现金低于安全线', cat: '资金', lv: 3, dept: '财务管理中心', when: '今日' },
    { name: '行无疆·北京1店卫生评分 58 分', cat: '食品安全', lv: 3, dept: '质量安全中心', when: '昨日' },
    { name: '原材料价格环比上涨 9.2%', cat: '供应链', lv: 2, dept: '供应链中心', when: '今日' },
    { name: '3 份租赁合同 90 天内到期', cat: '法律', lv: 2, dept: '法务合规中心', when: '本周' },
    { name: '门店网络中断 2 起', cat: '信息安全', lv: 2, dept: '信息技术中心', when: '昨日' },
  ];
}
function XRISK() {
  seedCross();
  const cashLv = GAME_CASH < 50000 ? 4 : GAME_CASH < 300000 ? 3 : GAME_CASH < 1000000 ? 2 : 1;
  const cats = [
    { cat: '资金', ind: '可用现金 ' + fmt(GAME_CASH) + ' · 贷款 ' + fmt(GAME_LOAN), base: cashLv },
    { cat: '食品安全', ind: '本月巡检 64 家 · 食品安全事件 0 起', base: 1 },
    { cat: '经营', ind: '异常门店 3 家 · 平均健康度 88.6 分', base: 2 },
    { cat: '供应链', ind: '在供供应商 42 家 · 2 家履约预警', base: 1 },
    { cat: '法律', ind: '合同到期提醒 3 份 · 诉讼 0 起', base: 1 },
    { cat: '信息安全', ind: '系统可用率 99.9% · 本周告警 2 起', base: 1 },
  ];
  return cats.map(c => ({ ...c, lv: Math.max(c.base, ...XWARN.filter(w => w.cat === c.cat).map(w => w.lv), 0) }));
}
function lvPill(lv) { return ['<span class="pill">低</span>', '<span class="pill">低</span>', '<span class="pill mid">中</span>', '<span class="pill warn">高</span>', '<span class="pill warn">严重</span>'][lv] || ''; }
function renderCrossHub(B) {
  seedCross();
  B.innerHTML = '<div style="display:grid;grid-template-columns:1fr 1fr;gap:12px">' + CROSS.map(c => '<div class="miniCard glass" style="margin:0;display:flex;gap:12px;align-items:center"><div style="color:var(--gold2);display:grid;place-items:center;width:38px;height:38px;border:1px solid var(--line);border-radius:9px;background:rgba(18,40,68,.6);flex:none">' + ic(c.ic, 20) + '</div><div style="flex:1;min-width:0"><div style="font-size:14px;font-weight:900;color:#FFF3D6">' + c.name + '</div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">' + c.desc + '</div><div style="font-size:12px;color:#E8A94C;font-weight:800;margin-top:3px">' + c.stat() + '</div></div><button class="actBtn" data-sys="' + c.id + '">进入</button></div>').join('') + '</div>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:12px">这 8 个系统横贯 13 个部门：审批、项目、会议、制度、档案、任务、绩效、风险的数据互相流通——会议决议会变成督办任务，扩张计划会变成项目，现金告警会变成风险预警。</div>';
  B.querySelectorAll('[data-sys]').forEach(b => b.addEventListener('click', () => {
    const id = b.dataset.sys;
    if (id === 'appr') { renderSection('hq', '审批中心'); return; }
    crossSys(B, id);
  }));
}
function crossBack(B, title) {
  return '<button class="actBtn blue" id="bkCross" style="margin-bottom:10px">← 返回跨部门系统</button>';
}
function crossSys(B, id) {
  seedCross();
  const c = CROSS.find(x => x.id === id);
  $('#sheetSub').textContent = c.name;
  if (id === 'proj') return crossProj(B);
  if (id === 'meet') return crossMeet(B);
  if (id === 'reg') return crossReg(B);
  if (id === 'arch') return crossArch(B);
  if (id === 'task') return crossTask(B);
  if (id === 'perf') return crossPerf(B);
  if (id === 'risk') return crossRisk(B);
}
function crossMeet(B) {
  B.innerHTML = crossBack(B) + kvCard('会议总览', [['本月会议', XMEET.length + ' 场'], ['待召开', XMEET.filter(m => m.st === '待召开').length + ' 场'], ['已归档纪要', XMEET.filter(m => m.st === '已归档').length + ' 份'], ['决议任务', XMEET.reduce((n, m) => n + m.res, 0) + ' 项']]) +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>发起会议</h4><div class="formGrid"><div><label>会议名称</label><input id="mtName" placeholder="如：Q4 经营目标研讨会"></div><div><label>时间</label><input id="mtWhen" placeholder="如：2027年1月6日 10:00"></div><div><label>参会部门</label><select id="mtDepts"><option>运营 + 财务 + 人力</option><option>拓展 + 战略 + 财务</option><option>质量安全 + 运营</option><option>全体部门</option></select></div><div><label>&nbsp;</label><button class="actBtn" id="mtAdd">发起</button></div></div></div>' +
    plCard('会议列表', [{ t: '会议' }, { t: '时间' }, { t: '参会部门' }, { t: '主持人' }, { t: '纪要' }, { t: '决议任务', r: 1 }, { t: '' }], XMEET.map((m, i) => [m.name, m.when, m.depts, m.host, m.st === '已归档' ? '<span style="color:#7BC98F">已归档</span>' : '<span class="pill mid">待召开</span>', m.res + ' 项', m.st === '待召开' ? '<button class="actBtn" data-mn="' + i + '">写纪要</button>' : '']));
  $('#bkCross').addEventListener('click', () => renderCrossHub(B));
  $('#mtAdd').addEventListener('click', () => { const nm = $('#mtName').value.trim(); if (!nm) { toastMsg('请填写会议名称。'); return; } XMEET.unshift({ name: nm, when: $('#mtWhen').value || '待定', depts: $('#mtDepts').value, host: '待定', st: '待召开', res: 0 }); toastMsg('✔ 会议「' + nm + '」已发起，邀请已发送。'); crossMeet(B); });
  B.querySelectorAll('[data-mn]').forEach(b => b.addEventListener('click', () => { const m = XMEET[+b.dataset.mn]; m.st = '已归档'; m.res = 2; XTASK.unshift({ name: '执行「' + m.name + '」决议', dept: m.depts.split(' + ')[0] + '中心', owner: m.host, due: gDay + 3, pr: 0 }); toastMsg('✔ 「' + m.name + '」纪要已归档 · 2 项决议任务已下发至任务督办中心。'); crossMeet(B); }));
}
function crossReg(B) {
  B.innerHTML = crossBack(B) + kvCard('制度总览', [['现行制度', '42 项'], ['平均签收率', '91%'], ['本月修订', '3 项'], ['最近执行检查', '本月 12 日 · 合格率 94% · 整改 2 项']]) +
    plCard('制度清单', [{ t: '制度' }, { t: '版本' }, { t: '发布部门' }, { t: '生效日期' }, { t: '签收率', r: 1 }, { t: '' }], XREG.map((r, i) => [r.name, 'V' + r.ver, r.dept, r.eff, '<span style="display:inline-block;width:70px"><span class="bar2"><i style="width:' + r.sign + '%"></i></span></span> ' + r.sign + '%', '<button class="actBtn" data-rv="' + i + '">修订</button>']));
  $('#bkCross').addEventListener('click', () => renderCrossHub(B));
  B.querySelectorAll('[data-rv]').forEach(b => b.addEventListener('click', () => { const r = XREG[+b.dataset.rv]; r.ver = (+r.ver + 0.1).toFixed(1); r.sign = 62; toastMsg('✔ 「' + r.name + '」已发布 V' + r.ver + '，待全员重新签收。'); crossReg(B); }));
}
function crossArch(B) {
  B.innerHTML = crossBack(B) + '<div class="kpiRow">' + [['合同', '486 份'], ['证照', '128 份'], ['财务凭证', '342 份'], ['员工档案', '515 份'], ['项目文件', '315 份']].map(k => '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:19px">' + k[1] + '</div></div>').join('') + '</div>' +
    '<div class="toolRow" style="margin-bottom:10px"><input id="arQ" placeholder="搜索档案名称 / 类别 / 部门…" style="flex:1"></div>' +
    '<div id="arTbl">' + plCard('档案目录', [{ t: '档案名称' }, { t: '类别' }, { t: '归档部门' }, { t: '归档日期' }, { t: '密级' }, { t: '' }], XARCH.map((a, i) => [a[0], a[1], a[2], a[3], a[4], '<button class="actBtn" data-bw="' + i + '">借阅</button>'])) + '</div>';
  $('#bkCross').addEventListener('click', () => renderCrossHub(B));
  const draw = q => { const list = XARCH.map((a, i) => ({ a, i })).filter(x => !q || (x.a[0] + x.a[1] + x.a[2]).includes(q)); $('#arTbl').innerHTML = plCard('档案目录', [{ t: '档案名称' }, { t: '类别' }, { t: '归档部门' }, { t: '归档日期' }, { t: '密级' }, { t: '' }], list.map(x => [x.a[0], x.a[1], x.a[2], x.a[3], x.a[4], '<button class="actBtn" data-bw="' + x.i + '">借阅</button>'])); wireBw(); };
  const wireBw = () => B.querySelectorAll('[data-bw]').forEach(b => b.addEventListener('click', () => { b.textContent = '已借出'; b.disabled = true; toastMsg('✔ 「' + XARCH[+b.dataset.bw][0] + '」已借出，归还期限 7 天。'); }));
  wireBw();
  $('#arQ').addEventListener('input', e => draw(e.target.value.trim()));
}
/* v2.21 任务催办做实：两处入口（任务督办中心 / CEO 办公室）共用 urgeTask。
 * 涨幅随负责部门当下效率走；催后 2 天内不能连催；同一件催到第 3 次起，
 * 责任人压力上升、满意度下滑（进真实员工状态，部门效率随之小幅受损）。
 * 催办次数 / 上次催办日 / 负责人回话都记在任务本身，随任务一起存档。 */
var TASK_URGE_COOLDOWN = 2;
function taskUrgeDept(t) {
  if (!t || typeof DEPTS === 'undefined' || !Array.isArray(DEPTS)) return null;
  return DEPTS.find(d => d.name === t.dept || d.id === t.dept) || null;
}
function taskUrgeEff(t) {
  const d = taskUrgeDept(t);
  let eff = 85;
  if (d) eff = (typeof deptEffLive === 'function') ? deptEffLive(d) : (d.eff || 85);
  return Math.max(50, Math.min(98, Math.round(eff) || 85));
}
function taskUrgeWait(t) {
  if (!t || t.urgeDay == null || typeof gDay === 'undefined') return 0;
  return Math.max(0, t.urgeDay + TASK_URGE_COOLDOWN - gDay);
}
function taskUrgeGain(t) { return Math.max(4, Math.round(12 * taskUrgeEff(t) / 85)); }
function taskUrgeReply(t) {
  const who = t.owner || '负责人';
  const dateTxt = day => (typeof fmtDate === 'function') ? fmtDate(day) : ('第 ' + day + ' 天');
  if (t.pr >= 100) return who + '回话：「这件交完了，您过目。」';
  if (t.due < gDay) {
    const promise = gDay + Math.max(1, Math.ceil((100 - t.pr) / 25));
    return who + '回话：「对不住，已经拖了 ' + (gDay - t.due) + ' 天。我今晚加班赶，' + dateTxt(promise) + '前一定交。」';
  }
  if (t.pr >= 70) return who + '回话：「就差收尾了，' + dateTxt(t.due) + '前交到您手上。」';
  if (t.pr < 40) return who + '回话：「刚把人手排开，今晚加班赶，' + dateTxt(t.due) + '前交。」';
  return who + '回话：「在赶了，人手都压在这件上，' + dateTxt(t.due) + '前交。」';
}
function urgeTask(t) {
  if (!t) return { ok: false, reason: 'none' };
  if (t.pr >= 100) return { ok: false, reason: 'done', pr: t.pr };
  const wait = taskUrgeWait(t);
  if (wait > 0) {
    if (typeof toastMsg === 'function') toastMsg('刚催过，' + (t.owner || '负责人') + '正在赶，' + wait + ' 天后再催吧。');
    return { ok: false, reason: 'cooldown', wait: wait, pr: t.pr, urges: t.urgeN || 0 };
  }
  const gain = Math.min(taskUrgeGain(t), 100 - t.pr);
  t.pr = Math.min(100, t.pr + gain);
  t.urgeN = (t.urgeN || 0) + 1;
  t.urgeDay = gDay;
  let cost = false;
  if (t.urgeN >= 3 && typeof EMP !== 'undefined' && Array.isArray(EMP)) {
    const d = taskUrgeDept(t);
    const emp = EMP.find(e => e.name === t.owner) || (d ? EMP.find(e => e.dept === d.id && e.level === '总监') : null);
    if (emp) {
      emp.stress = Math.min(98, (emp.stress == null ? 40 : emp.stress) + 6);
      emp.satisfaction = Math.max(15, (emp.satisfaction == null ? 70 : emp.satisfaction) - 3);
      cost = true;
    }
  }
  t.urgeReply = taskUrgeReply(t) + (cost ? '（连催几次了，组里有点吃不消，怕赶工出岔子。）' : '');
  if (typeof feedAdd === 'function') { try { feedAdd(t.dept, t.owner || '负责人', '「' + t.name + '」' + t.urgeReply + '进度 ' + t.pr + '%。', '督办'); } catch (e) {} }
  if (typeof toastMsg === 'function') toastMsg(t.urgeReply + '（进度 ' + t.pr + '%）');
  return { ok: true, gain: gain, pr: t.pr, urges: t.urgeN, reply: t.urgeReply, done: t.pr >= 100, cost: cost };
}
/* v2.22 赶工推进加成本与冷却：推进保留一次 +20% 的强效果，但每次花
 * ¥3,000（加班餐补 / 外包支援，真扣集团现金记账），同一件 3 天内不能再推。
 * 与催办分工：催办不花钱、涨得慢些（约 +7~14%、隔 2 天），赶工花钱、涨得快；
 * 两条线互不占用对方的等待天数。赶工次数 / 上次赶工日记在任务本身，随任务存档；
 * 旧档没有这两个字段（或字段损坏）时按没赶过工处理，读到即自愈。 */
var TASK_PUSH_COST = 3000;
var TASK_PUSH_GAIN = 20;
var TASK_PUSH_COOLDOWN = 3;
function taskPushNorm(t) {
  if (!t) return t;
  t.pr = Math.max(0, Math.min(100, Math.round(+t.pr) || 0));
  t.pushN = Math.max(0, Math.floor(+t.pushN) || 0);
  t.pushDay = (t.pushDay != null && isFinite(+t.pushDay) && +t.pushDay >= 0) ? Math.floor(+t.pushDay) : null;
  return t;
}
function taskPushWait(t) {
  if (!t) return 0;
  taskPushNorm(t);
  if (t.pushDay == null || typeof gDay === 'undefined') return 0;
  return Math.max(0, t.pushDay + TASK_PUSH_COOLDOWN - gDay);
}
function taskPushGain(t) { taskPushNorm(t); return Math.min(TASK_PUSH_GAIN, 100 - t.pr); }
function _taskPushMoney(n) { return (typeof fmt === 'function') ? fmt(n) : ('¥' + Math.round(n || 0).toLocaleString()); }
function taskPushConfirmText(t) {
  taskPushNorm(t);
  const gain = taskPushGain(t);
  return '给「' + t.name + '」赶工？\n花 ' + _taskPushMoney(TASK_PUSH_COST) + '（加班餐补和外包支援），进度 ' + t.pr + '% → ' + (t.pr + gain) + '%' + (gain < TASK_PUSH_GAIN ? '（就差这 ' + gain + '% 就交完了，钱还是照花）' : '') + '。\n同一件 ' + TASK_PUSH_COOLDOWN + ' 天内不能再赶工推进。催办不花钱，只是涨得慢些。';
}
function taskPushAsk(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text);
  } catch (e) {}
  return true;
}
function pushTask(t) {
  if (!t) return { ok: false, reason: 'none' };
  taskPushNorm(t);
  if (t.pr >= 100) return { ok: false, reason: 'done', pr: t.pr, pushes: t.pushN };
  const wait = taskPushWait(t);
  if (wait > 0) {
    if (typeof toastMsg === 'function') toastMsg('这件刚赶过工，' + (t.owner || '负责人') + '正在加班赶，' + wait + ' 天后才能再推。催办不花钱，可以先催一催。');
    return { ok: false, reason: 'cooldown', wait: wait, pr: t.pr, pushes: t.pushN };
  }
  const cash = (typeof GAME_CASH !== 'undefined') ? GAME_CASH : null;
  if (cash == null || cash < TASK_PUSH_COST || typeof GAME === 'undefined' || !GAME.mut || !GAME.mut.money || typeof GAME.mut.money.spend !== 'function'
      || !GAME.mut.money.spend(TASK_PUSH_COST, '任务赶工：' + t.name)) {
    if (typeof toastMsg === 'function') toastMsg('现金不够赶工：可用 ' + _taskPushMoney(cash || 0) + '，赶工一次要 ' + _taskPushMoney(TASK_PUSH_COST) + '。先催办吧，不花钱。');
    return { ok: false, reason: 'cash', cost: TASK_PUSH_COST, pr: t.pr, pushes: t.pushN };
  }
  const from = t.pr;
  const gain = taskPushGain(t);
  t.pr = Math.min(100, t.pr + gain);
  t.pushN += 1;
  t.pushDay = gDay;
  if (typeof feedAdd === 'function') { try { feedAdd(t.dept, t.owner || '负责人', '「' + t.name + '」赶工推进，花了 ' + _taskPushMoney(TASK_PUSH_COST) + '，进度 ' + from + '% → ' + t.pr + '%' + (t.pr >= 100 ? '，已完成并销项。' : '。'), '督办'); } catch (e) {} }
  if (typeof toastMsg === 'function') toastMsg(t.pr >= 100
    ? '✔ 「' + t.name + '」赶工完成，花了 ' + _taskPushMoney(TASK_PUSH_COST) + '，已完成并销项。'
    : '✔ 已给「' + t.name + '」赶工，花了 ' + _taskPushMoney(TASK_PUSH_COST) + '，进度 ' + from + '% → ' + t.pr + '%。' + TASK_PUSH_COOLDOWN + ' 天内不能再推这件，催办照常。');
  return { ok: true, gain: gain, from: from, pr: t.pr, cost: TASK_PUSH_COST, pushes: t.pushN, done: t.pr >= 100 };
}
function crossTask(B) {
  const over = XTASK.filter(t => t.due < gDay && t.pr < 100).length;
  const stPill = t => t.pr >= 100 ? '<span class="pill">已完成</span>' : t.due < gDay ? '<span class="pill warn">逾期 ' + (gDay - t.due) + ' 天</span>' : t.due === gDay ? '<span class="pill mid">今天到期</span>' : t.due - gDay <= 2 ? '<span class="pill mid">还剩 ' + (t.due - gDay) + ' 天</span>' : '<span class="pill">还剩 ' + (t.due - gDay) + ' 天</span>';
  const urgeBtn = (t, i) => { const w = taskUrgeWait(t); return w > 0 ? '<button class="actBtn red" data-ur="' + i + '" disabled style="margin-left:5px;opacity:.55">已催 · ' + w + ' 天后再催</button>' : '<button class="actBtn red" data-ur="' + i + '" style="margin-left:5px">催办</button>'; };
  const pushBtn = (t, i) => { const w = taskPushWait(t); return w > 0 ? '<button class="actBtn" data-tk="' + i + '" disabled style="opacity:.55">已赶工 · ' + w + ' 天后再推</button>' : '<button class="actBtn" data-tk="' + i + '">赶工 +20% · ¥3,000</button>'; };
  const taskCell = t => { taskPushNorm(t); const bits = []; if ((t.urgeN || 0) > 0) bits.push('催过 ' + t.urgeN + ' 次' + (t.urgeReply ? ' · ' + t.urgeReply : '')); if (t.pushN > 0) bits.push('赶工过 ' + t.pushN + ' 次'); return t.name + (bits.length ? '<div style="font-size:11px;color:var(--mut);font-weight:700;margin-top:2px">' + bits.join(' · ') + '</div>' : ''); };
  B.innerHTML = crossBack(B) + kvCard('任务督办', [['在督办任务', XTASK.filter(t => t.pr < 100).length + ' 件'], ['已逾期', over + ' 件'], ['本周到期', XTASK.filter(t => t.due >= gDay && t.due - gDay <= 7 && t.pr < 100).length + ' 件'], ['平均完成率', Math.round(XTASK.reduce((n, t) => n + t.pr, 0) / XTASK.length) + '%']]) +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:10px">催办不花钱、涨得慢些，隔 2 天能再催；赶工一次花 ¥3,000、涨 20%，同一件隔 3 天才能再推。急件花钱赶，不急就催一催。</div>' +
    plCard('跨部门任务', [{ t: '任务' }, { t: '负责部门' }, { t: '责任人' }, { t: '截止', r: 1 }, { t: '进度', r: 1 }, { t: '状态' }, { t: '' }], XTASK.map((t, i) => [taskCell(t), t.dept, t.owner, fmtDate(t.due), '<span style="display:inline-block;width:60px"><span class="bar2"><i style="width:' + t.pr + '%"></i></span></span> ' + t.pr + '%', stPill(t), t.pr < 100 ? pushBtn(t, i) + urgeBtn(t, i) : '']));
  $('#bkCross').addEventListener('click', () => renderCrossHub(B));
  B.querySelectorAll('[data-tk]').forEach(b => b.addEventListener('click', () => { const t = XTASK[+b.dataset.tk]; if (t && t.pr < 100 && taskPushWait(t) === 0 && typeof GAME_CASH !== 'undefined' && GAME_CASH >= TASK_PUSH_COST && !taskPushAsk(taskPushConfirmText(t))) return; pushTask(t); crossTask(B); }));
  B.querySelectorAll('[data-ur]').forEach(b => b.addEventListener('click', () => { urgeTask(XTASK[+b.dataset.ur]); crossTask(B); }));
}
function crossPerf(B) {
  const rank = [...DEPTS].sort((a, b) => ((typeof deptEffLive === 'function') ? deptEffLive(b) : b.eff) - ((typeof deptEffLive === 'function') ? deptEffLive(a) : a.eff));
  B.innerHTML = crossBack(B) + kvCard('考核周期', [['本月考核', '进行中'], ['截止', fmtDate(gDay + 5)], ['已提交部门', '9 / 14'], ['绩效奖金池', '¥38.6 万']]) +
    plCard('部门绩效排名', [{ t: '排名' }, { t: '部门' }, { t: 'KPI 评分', r: 1 }, { t: '目标完成率', r: 1 }, { t: '等级' }, { t: '奖金系数', r: 1 }, { t: '' }], rank.map((d, i) => { const ef = (typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff; const comp = Math.min(99, 82 + (ef - 85)); const lv = ef >= 93 ? '<span class="pill">S</span>' : ef >= 90 ? '<span class="pill">A</span>' : '<span class="pill mid">B</span>'; const cf = ef >= 93 ? '×1.5' : ef >= 90 ? '×1.2' : '×1.0'; return [i + 1, d.name, ef + ' 分', comp + '%', lv, cf, '<button class="actBtn" data-mt="' + i + '">绩效面谈</button>']; }));
  $('#bkCross').addEventListener('click', () => renderCrossHub(B));
  B.querySelectorAll('[data-mt]').forEach(b => b.addEventListener('click', () => { toastMsg('✔ 已安排与 ' + rank[+b.dataset.mt].name + '总监的绩效面谈，本周四 15:00。'); }));
}
function crossRisk(B) {
  const risks = XRISK();
  B.innerHTML = crossBack(B) + '<div style="display:grid;grid-template-columns:repeat(3,1fr);gap:12px;margin-bottom:12px">' + risks.map(r => '<div class="miniCard glass" style="margin:0"><h4>' + r.cat + '风险 ' + lvPill(r.lv) + '</h4><div style="font-size:12px;color:var(--mut);font-weight:700">' + r.ind + '</div></div>').join('') + '</div>' +
    plCard('在控风险预警', [{ t: '预警' }, { t: '类别' }, { t: '级别' }, { t: '触发部门' }, { t: '发现' }, { t: '' }], XWARN.map((w, i) => [w.name, w.cat, lvPill(w.lv), w.dept, w.when, '<button class="actBtn" data-wx="' + i + '">处理</button>']));
  $('#bkCross').addEventListener('click', () => renderCrossHub(B));
  B.querySelectorAll('[data-wx]').forEach(b => b.addEventListener('click', () => { const w = XWARN[+b.dataset.wx]; if (w && (w.crisisOmenId || w.crisisCaseId)) { if (typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) { const _id = w.crisisCaseId || w.crisisOmenId; B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>危机处置</h4><div id="crisisDetail"></div></div>'; const _d = B.querySelector('#crisisDetail'); const _draw = () => { _d.innerHTML = CRISIS.detailHTML(_id); CRISIS.bindDetail(_d, _draw, () => crossRisk(B)); }; _draw(); } else { toastMsg('这条预警先记下了，去出事的那家门店里看看情况再动手。'); } return; } XWARN.splice(+b.dataset.wx, 1); toastMsg('✔ 「' + w.name + '」已处理并归档，' + w.cat + '风险等级已下调。'); crossRisk(B); }));
}

/* ================= 内控体系建设（v2.33 审计深水区） =================
 * 郑丽娟带审计风控中心把公司的钱路逐条体检：采购、付款、库存、人事、
 * 门店现金、合同用印六条流程按当下真实经营数据判风险，老板可立项整改
 * （真花钱、真耗时，完工后风险真降）；不相容的两件事若同一个人包办，
 * 出事时多付的钱会被放大，分开两个人做则有一部分在钱出去之前就被拦下；
 * 采购舞弊监控与日常经营里冒出的线索可立案深挖，调查耗预算耗天数，
 * 查实追回的钱真入账，责任人扣绩效或辞退（接花名册），查无实据结案。
 * 状态挂 GAME.state.cross.ictrl，随全量克隆进存档；只在老板动手时才建
 * 这个键，渲染只读不建，免得读档前先建空键把存档里的内控状态挡掉
 * （同培训 / 组织调整的路子；恢复时集成组须像 employees.org 那样以
 * 存档为准强制覆盖 cross.ictrl，旧档无此键则删掉 live 残留）。
 * 整改与调查到期结算走 ictrlTick（集成组挂日界）+ 打开页面时懒结算，
 * 两条路都按 dueDay 与状态判，重复调用不重复入账。 */
var ICTRL_PARAMS = {
  sepCost: 6000,          /* 把两件事拆给两个人：调岗交接与双人排班的钱 */
  fixGains: [18, 12, 8, 5], /* 同一条流程第 1/2/3/4 次整改降的风险分，越改越难降 */
  fixMitigationCap: 42,
  unsepLossUp: 0.35,      /* 同一个人包办：出事多付的钱再涨三成半 */
  sepBlockRate: 0.4,      /* 分开两个人做：四成在钱出去之前被拦下 */
  recoverFull: 0.7,       /* 查实追回七成（供应商退赔 + 责任人退赔） */
  recoverPart: 0.35,      /* 只查实一部分追回三成半 */
};
var ICTRL_FLOWS = [
  { id: 'purchase', name: '采购下单', owner: '供应链中心', deptId: 'scm', pairs: ['buyAccept'] },
  { id: 'payment', name: '付款出账', owner: '财务管理中心', deptId: 'fin', pairs: ['payBook'] },
  { id: 'stock', name: '库存盘点', owner: '供应链中心', deptId: 'scm', pairs: ['stockCount'] },
  { id: 'hr', name: '人事任免与定薪', owner: '人力资源中心', deptId: 'hr', pairs: ['hirePay'] },
  { id: 'storecash', name: '门店现金与日结', owner: '运营管理中心', deptId: 'ops', pairs: ['cashRecon'] },
  { id: 'contract', name: '合同谈判与用印', owner: '法务合规中心', deptId: 'law', pairs: ['contractSeal'] },
];
var ICTRL_PAIRS = [
  { id: 'buyAccept', a: '采购下单', b: '到货验收', dept: '供应链中心', flowId: 'purchase', def: false, why: '下单的人自己验收，少送了、送次了都没人吭声' },
  { id: 'payBook', a: '付款出账', b: '记账复核', dept: '财务管理中心', flowId: 'payment', def: true, why: '付钱的人自己记账，多付一笔账面上看不出来' },
  { id: 'hirePay', a: '入职定薪', b: '工资发放', dept: '人力资源中心', flowId: 'hr', def: false, why: '定薪的人自己发工资，虚报一个人头就能月月领钱' },
  { id: 'stockCount', a: '仓库保管', b: '盘点清点', dept: '供应链中心', flowId: 'stock', def: false, why: '管仓的人自己盘点，货少了自己改个数就平了' },
  { id: 'cashRecon', a: '门店收银', b: '日结对账', dept: '运营管理中心', flowId: 'storecash', def: true, why: '收钱的人自己对账，少报营业额没人发现' },
  { id: 'contractSeal', a: '合同谈判', b: '用印保管', dept: '法务合规中心', flowId: 'contract', def: false, why: '谈合同的人自己盖章，私下改条款也能盖出去' },
];
function _icDay() { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
function _icMoney(n) { return (typeof fmt === 'function') ? fmt(n) : ('¥' + Math.round(n || 0).toLocaleString('zh-CN')); }
function _icEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _icDept(id) { try { return (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) ? (DEPTS.find(d => d.id === id) || null) : null; } catch (e) { return null; } }
function _icDeptByName(name) { try { return (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) ? (DEPTS.find(d => d.name === name) || null) : null; } catch (e) { return null; } }
function _icEmps() { try { return (typeof EMP !== 'undefined' && Array.isArray(EMP)) ? EMP : []; } catch (e) { return []; } }
function _icApprs() {
  try { if (typeof APPR !== 'undefined' && Array.isArray(APPR)) return APPR; } catch (e) {}
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.approvals && Array.isArray(GAME.state.approvals.list)) ? GAME.state.approvals.list : []; } catch (e) { return []; }
}
function _icStores() {
  try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list)) return GAME.state.stores.list; } catch (e) {}
  try { return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX : []; } catch (e) { return []; }
}
function _icInv() { try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.inventory && Array.isArray(GAME.state.inventory.items)) ? GAME.state.inventory.items : []; } catch (e) { return []; } }
function _icCash() { try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; } }
function _icSpend(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function' && GAME.mut.money.spend(amount, why)); } catch (e) { return false; }
}
function _icEarn(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function' && GAME.mut.money.earn(amount, why)); } catch (e) { return false; }
}
function _icFeed(text) { if (typeof feedAdd === 'function') { try { feedAdd('审计风控中心', '郑丽娟', text, '审计'); } catch (e) {} } }
function _icToast(text) { if (typeof toastMsg === 'function') toastMsg(text); }
function _icDefaultState() {
  const separations = {};
  ICTRL_PAIRS.forEach(p => { separations[p.id] = p.def; });
  return { v: 1, seq: 0, fixes: {}, projects: [], separations: separations, cases: [], handledClues: [] };
}
/* 旧档 / 坏档自愈：缺字段补缺省，坏记录丢掉，数字钳回合理范围。 */
function ictrlNorm(st) {
  const dflt = _icDefaultState();
  if (!st || typeof st !== 'object' || Array.isArray(st)) return dflt;
  st.v = 1;
  st.seq = Math.max(0, Math.floor(+st.seq) || 0);
  if (!st.fixes || typeof st.fixes !== 'object' || Array.isArray(st.fixes)) st.fixes = {};
  ICTRL_FLOWS.forEach(f => {
    const x = st.fixes[f.id];
    if (!x || typeof x !== 'object') { delete st.fixes[f.id]; return; }
    x.done = Math.max(0, Math.floor(+x.done) || 0);
    x.mitigation = Math.max(0, Math.min(ICTRL_PARAMS.fixMitigationCap, Math.round(+x.mitigation) || 0));
    if (!x.done && !x.mitigation) delete st.fixes[f.id];
  });
  Object.keys(st.fixes).forEach(k => { if (!ICTRL_FLOWS.some(f => f.id === k)) delete st.fixes[k]; });
  st.projects = (Array.isArray(st.projects) ? st.projects : []).filter(p => p && typeof p === 'object' && ICTRL_FLOWS.some(f => f.id === p.flowId) && (p.status === '整改中' || p.status === '已完成'));
  st.projects.forEach(p => {
    p.id = String(p.id || ('fix-' + (++st.seq)));
    p.startDay = Math.max(0, Math.floor(+p.startDay) || 0);
    p.dueDay = Math.max(p.startDay, Math.floor(+p.dueDay) || p.startDay);
    p.cost = Math.max(0, Math.round(+p.cost) || 0);
    p.gain = Math.max(0, Math.min(30, Math.round(+p.gain) || 0));
  });
  if (!st.separations || typeof st.separations !== 'object' || Array.isArray(st.separations)) st.separations = {};
  ICTRL_PAIRS.forEach(p => { st.separations[p.id] = (typeof st.separations[p.id] === 'boolean') ? st.separations[p.id] : p.def; });
  Object.keys(st.separations).forEach(k => { if (!ICTRL_PAIRS.some(p => p.id === k)) delete st.separations[k]; });
  st.cases = (Array.isArray(st.cases) ? st.cases : []).filter(c => c && typeof c === 'object' && c.id && c.clueId && ['已立案', '调查中', '待处置', '已结案'].indexOf(c.status) >= 0);
  st.cases.forEach(c => {
    c.title = String(c.title || '舞弊线索'); c.kind = String(c.kind || '线索');
    c.baseAmount = Math.max(0, Math.round(+c.baseAmount) || 0);
    c.blocked = Math.max(0, Math.round(+c.blocked) || 0);
    c.atRisk = Math.max(0, Math.round(+c.atRisk) || 0);
    c.evidence = Math.max(0, Math.min(100, Math.round(+c.evidence) || 0));
    c.investCost = Math.max(0, Math.round(+c.investCost) || 0);
    c.recovered = Math.max(0, Math.round(+c.recovered) || 0);
    c.openDay = Math.max(0, Math.floor(+c.openDay) || 0);
    c.dueDay = (c.dueDay == null) ? null : Math.max(0, Math.floor(+c.dueDay) || 0);
  });
  st.handledClues = (Array.isArray(st.handledClues) ? st.handledClues : []).filter(x => typeof x === 'string');
  return st;
}
/* create=true 才落键（老板动手时）；只读时返回未落键的缺省视图。 */
function ictrlState(create) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _icDefaultState();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  const cur = GAME.state.cross.ictrl;
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) return ictrlNorm(cur);
  if (cur !== undefined && cur !== null) { /* 坏值：自愈替换 */
    const healed = _icDefaultState();
    if (create) GAME.state.cross.ictrl = healed;
    return healed;
  }
  const fresh = _icDefaultState();
  if (create) GAME.state.cross.ictrl = fresh;
  return fresh;
}
function _icHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.ictrl && typeof GAME.state.cross.ictrl === 'object'); } catch (e) { return false; }
}
/* 集成组读档后调用：传存档里的 ictrl（或 undefined 表示旧档没有）以存档为准；
 * 不传参则只把现有状态自愈一遍。 */
function ictrlRestore(saved) {
  if (arguments.length === 0) { if (_icHasState()) ictrlNorm(GAME.state.cross.ictrl); return ictrlState(false); }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _icDefaultState();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) GAME.state.cross.ictrl = ictrlNorm(JSON.parse(JSON.stringify(saved)));
  else delete GAME.state.cross.ictrl;
  return ictrlState(false);
}
function _icLevel(score) { return score >= 75 ? '严重' : score >= 55 ? '高' : score >= 35 ? '中' : '低'; }
function _icFlowSignals(flowId) {
  const apprs = _icApprs().filter(a => a && a.status === '待审批');
  const dept = _icDept((ICTRL_FLOWS.find(f => f.id === flowId) || {}).deptId);
  const findings = [];
  let score = 24;
  const deptUsed = () => { if (dept && dept.used > 60) { score += Math.round((dept.used - 60) * 0.5); findings.push(dept.name + '本月预算已用掉 ' + dept.used + '%，花钱的口子收得不紧'); } };
  if (flowId === 'purchase') {
    const pend = apprs.filter(a => a.type === '采购申请' || a.type === '设备采购');
    const amt = pend.reduce((n, a) => n + (+a.amount || 0), 0);
    if (pend.length) { score += Math.min(22, pend.length * 4 + Math.floor(amt / 50000) * 3); findings.push('有 ' + pend.length + ' 张采购单压在审批里，合计 ' + _icMoney(amt) + '，越压越容易有人绕开审批先下单'); }
    deptUsed();
  } else if (flowId === 'payment') {
    const big = apprs.filter(a => (+a.amount || 0) >= 100000);
    if (big.length) { score += Math.min(24, big.length * 6); findings.push('有 ' + big.length + ' 笔十万以上的钱等着批，批错一笔就是大窟窿'); }
    const cash = _icCash();
    if (cash != null && cash < 300000) { score += 10; findings.push('账上可用现金只剩 ' + _icMoney(cash) + '，付款排队时最容易有人插队先付自己的'); }
    deptUsed();
  } else if (flowId === 'stock') {
    const inv = _icInv();
    const low = inv.filter(it => Array.isArray(it) && (it[3] == null ? 99 : +it[3]) < 2);
    if (low.length) { score += Math.min(24, low.length * 6); findings.push(low.length + ' 样原料只够用不到两天（' + low.slice(0, 3).map(it => it[0]).join('、') + '），急着补货时验收最容易走过场'); }
    let pendOrders = 0;
    try { pendOrders = (GAME.state.inventory.orders || []).filter(o => Array.isArray(o) && o[4] === '待审批').length; } catch (e) {}
    if (pendOrders) { score += Math.min(12, pendOrders * 3); findings.push('有 ' + pendOrders + ' 张进货单还没批完，货和单对不上就说不清'); }
    deptUsed();
  } else if (flowId === 'hr') {
    const emps = _icEmps();
    const tired = emps.filter(e => (+e.workload || 0) >= 120);
    const risky = emps.filter(e => e.risk === '高');
    if (tired.length) { score += Math.min(18, Math.ceil(tired.length / 3) * 3); findings.push(tired.length + ' 个人负荷压到 120% 以上，忙中出错、忙中动手脚都难查'); }
    if (risky.length) { score += Math.min(14, risky.length * 2); findings.push(risky.length + ' 个人被标了离职高风险，走之前经手的钱和单子要有人接住'); }
    deptUsed();
  } else if (flowId === 'storecash') {
    const stores = _icStores();
    const bad = stores.filter(s => s && ((+s.profit || 0) < 0 || (s.health != null && +s.health < 80)));
    if (bad.length) { score += Math.min(24, bad.length * 7); findings.push(bad.map(s => s.name).slice(0, 3).join('、') + ' 等 ' + bad.length + ' 家店要么亏钱要么健康度不到 80 分，店里的现金最容易在这里漏'); }
    deptUsed();
  } else if (flowId === 'contract') {
    const pend = apprs.filter(a => a.type === '合同审批');
    if (pend.length) { score += Math.min(18, pend.length * 5); findings.push('有 ' + pend.length + ' 份合同等着审，审得越急，条款里的坑越看不见'); }
    deptUsed();
  }
  if (!findings.length) findings.push('这条线最近没冒出什么异常，郑丽娟说先盯着，别等出事再补');
  return { score: score, findings: findings };
}
function ictrlProcessView() {
  ictrlSettle();
  const st = ictrlState(false);
  return ICTRL_FLOWS.map(f => {
    const sig = _icFlowSignals(f.id);
    const unsep = f.pairs.filter(pid => !st.separations[pid]);
    const fix = st.fixes[f.id] || { done: 0, mitigation: 0 };
    const raw = sig.score + unsep.length * 7;
    const score = Math.max(5, Math.min(98, Math.round(raw - fix.mitigation)));
    const active = st.projects.find(p => p.flowId === f.id && p.status === '整改中') || null;
    const gain = Math.min(ICTRL_PARAMS.fixGains[Math.min(fix.done, ICTRL_PARAMS.fixGains.length - 1)], ICTRL_PARAMS.fixMitigationCap - fix.mitigation);
    return {
      id: f.id, name: f.name, owner: f.owner, score: score, level: _icLevel(score),
      findings: sig.findings, unseparated: unsep, mitigation: fix.mitigation, fixDone: fix.done,
      activeProject: active ? { id: active.id, dueDay: active.dueDay, cost: active.cost, gain: active.gain, daysLeft: Math.max(0, active.dueDay - _icDay()) } : null,
      fixCost: Math.round((8000 + score * 220) / 100) * 100,
      fixDays: 4 + Math.floor(score / 18),
      fixGain: Math.max(0, gain),
    };
  });
}
function ictrlStartFix(flowId) {
  const view = ictrlProcessView().find(v => v.id === flowId);
  if (!view) return { ok: false, reason: 'none' };
  if (view.activeProject) { _icToast('「' + view.name + '」正在整改，' + view.activeProject.daysLeft + ' 天后验收，先等这一轮做完。'); return { ok: false, reason: 'active', project: view.activeProject }; }
  if (view.fixGain <= 0) { _icToast('「' + view.name + '」已经改到头了，再花钱也降不下多少，先盯别的线。'); return { ok: false, reason: 'maxed' }; }
  const cash = _icCash();
  if (cash == null || cash < view.fixCost) { _icToast('现金不够整改「' + view.name + '」：可用 ' + _icMoney(cash || 0) + '，这一轮要 ' + _icMoney(view.fixCost) + '。'); return { ok: false, reason: 'cash', cost: view.fixCost }; }
  if (!_icSpend(view.fixCost, '内控整改：' + view.name)) { _icToast('现金不够整改「' + view.name + '」，这一轮要 ' + _icMoney(view.fixCost) + '。'); return { ok: false, reason: 'cash', cost: view.fixCost }; }
  const st = ictrlState(true);
  const project = { id: 'fix-' + (++st.seq), flowId: flowId, startDay: _icDay(), dueDay: _icDay() + view.fixDays, cost: view.fixCost, gain: view.fixGain, status: '整改中' };
  st.projects.push(project);
  _icFeed('「' + view.name + '」立项整改，花了 ' + _icMoney(view.fixCost) + '，' + view.owner + '牵头，' + view.fixDays + ' 天后审计来验收。');
  _icToast('✔ 「' + view.name + '」已立项整改，花了 ' + _icMoney(view.fixCost) + '，' + view.fixDays + ' 天后验收，风险预计降 ' + view.fixGain + ' 分。');
  return { ok: true, project: project, cost: view.fixCost, days: view.fixDays, gain: view.fixGain };
}
function ictrlSeparationView() {
  const st = ictrlState(false);
  return ICTRL_PAIRS.map(p => ({ id: p.id, a: p.a, b: p.b, dept: p.dept, flowId: p.flowId, why: p.why, separated: !!st.separations[p.id], cost: ICTRL_PARAMS.sepCost }));
}
function ictrlFraudExposure() {
  const view = ictrlSeparationView();
  const unsep = view.filter(p => !p.separated).length;
  return {
    separated: view.length - unsep, unseparated: unsep, total: view.length,
    lossMultiplier: +(1 + 0.12 * unsep).toFixed(2),
    interceptRate: +((view.length - unsep) / view.length * ICTRL_PARAMS.sepBlockRate).toFixed(2),
    pairs: view,
  };
}
function ictrlSetSeparation(pairId, on) {
  const pair = ICTRL_PAIRS.find(p => p.id === pairId);
  if (!pair) return { ok: false, reason: 'none' };
  const want = !!on;
  const cur = !!ictrlState(false).separations[pairId];
  if (cur === want) return { ok: false, reason: 'same', separated: cur };
  if (want) {
    const cash = _icCash();
    if (cash == null || cash < ICTRL_PARAMS.sepCost) { _icToast('现金不够拆岗：可用 ' + _icMoney(cash || 0) + '，把「' + pair.a + '」和「' + pair.b + '」拆给两个人要 ' + _icMoney(ICTRL_PARAMS.sepCost) + '。'); return { ok: false, reason: 'cash', cost: ICTRL_PARAMS.sepCost }; }
    if (!_icSpend(ICTRL_PARAMS.sepCost, '内控拆岗：' + pair.a + '与' + pair.b + '分开')) { _icToast('现金不够拆岗，这一拆要 ' + _icMoney(ICTRL_PARAMS.sepCost) + '。'); return { ok: false, reason: 'cash', cost: ICTRL_PARAMS.sepCost }; }
  }
  const st = ictrlState(true);
  st.separations[pairId] = want;
  if (want) {
    _icFeed('「' + pair.a + '」和「' + pair.b + '」从今天起分开两个人做（' + pair.dept + '），花了 ' + _icMoney(ICTRL_PARAMS.sepCost) + ' 办交接排班。');
    _icToast('✔ 「' + pair.a + '」与「' + pair.b + '」已拆给两个人，花了 ' + _icMoney(ICTRL_PARAMS.sepCost) + '。以后这条线上动手脚，四成钱还没出去就会被拦下。');
  } else {
    _icFeed('「' + pair.a + '」和「' + pair.b + '」又并回一个人包办了（' + pair.dept + '），郑丽娟提醒这条线以后出事损失会放大。');
    _icToast('「' + pair.a + '」与「' + pair.b + '」已并回一个人包办。省了人手，但这条线出事时多付的钱会再涨三成半。');
  }
  return { ok: true, separated: want, cost: want ? ICTRL_PARAMS.sepCost : 0, exposure: ictrlFraudExposure() };
}
function _icSuspect(deptId, keywords) {
  const emps = _icEmps().filter(e => e.dept === deptId);
  let emp = null;
  for (const kw of (keywords || [])) { emp = emps.find(e => String(e.pos || '').indexOf(kw) >= 0 && e.level !== '总监'); if (emp) break; }
  if (!emp) emp = emps.find(e => e.level === '经理' || e.level === '主管') || emps[0] || null;
  if (emp) return { empId: emp.id, name: emp.name, pos: emp.pos || '' };
  const d = _icDept(deptId);
  const lead = d && d.lead ? String(d.lead).split('·')[0].trim() : '待查';
  return { empId: null, name: lead, pos: d ? d.name : '' };
}
/* 线索：采购舞弊监控原有三条 + 日常经营里现冒的。id 稳定，立案去重。 */
function ictrlClues() {
  ictrlSettle();
  const st = ictrlState(false);
  const handled = new Set(st.handledClues);
  const openByClue = {};
  st.cases.forEach(c => { if (c.status !== '已结案') openByClue[c.clueId] = c; });
  const clues = [];
  const add = c => { if (!handled.has(c.id)) clues.push(Object.assign({}, c, { caseId: openByClue[c.id] ? openByClue[c.id].id : null, caseStatus: openByClue[c.id] ? openByClue[c.id].status : null })); };
  const scmSuspect = _icSuspect('scm', ['采购']);
  add({ id: 'fraud-price', kind: '价格异常', title: '大旺冻品虾仁买贵了', desc: '大旺冻品的冻品虾仁采购价比市价高 18%，近 3 个月累计多付约 ¥21,400，单子都过同一个采购员的手。', amount: 21400, evidence: 72, pairId: 'buyAccept', flowId: 'purchase', deptId: 'scm', suspect: scmSuspect });
  add({ id: 'fraud-dup', kind: '重复采购', title: '两张进货单长得一模一样', desc: 'PO-0831 与 PO-0836 同品类同数量只隔 2 天，疑似重复下单，货到没到没人说得清。', amount: 12800, evidence: 55, pairId: 'buyAccept', flowId: 'purchase', deptId: 'scm', suspect: scmSuspect });
  add({ id: 'fraud-related', kind: '关联交易疑似', title: '供应商和采购员沾亲', desc: '供应商「粤香调味」的注册地址与采购员亲属的公司相同，这家供应商的单子一直没断过。', amount: 36000, evidence: 78, pairId: 'contractSeal', flowId: 'contract', deptId: 'scm', suspect: scmSuspect });
  const dyn = [];
  _icApprs().filter(a => a && a.status === '待审批' && (+a.amount || 0) >= 100000).slice(0, 3).forEach(a => {
    const d = _icDeptByName(a.dept);
    dyn.push({ id: 'appr-' + a.id, kind: '大额待付', title: (a.no || '大额单') + ' · ' + (a.title || a.type), desc: '一笔 ' + _icMoney(a.amount) + ' 的钱压在审批里，申请人是' + (a.applicant || '—') + '，金额越大越要查清再付。', amount: Math.round(+a.amount || 0), evidence: Math.min(80, 50 + Math.floor((+a.amount || 0) / 20000)), pairId: 'payBook', flowId: 'payment', deptId: d ? d.id : 'fin', suspect: { empId: null, name: a.applicant || '申请人', pos: a.dept || '' } });
  });
  try {
    (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS) ? DEPTS : []).filter(d => d.used >= 80).forEach(d => {
      dyn.push({ id: 'budget-' + d.id, kind: '预算花得太快', title: d.name + '预算已用掉 ' + d.used + '%', desc: d.name + '这个月预算花得比别家快得多，郑丽娟想翻一翻钱都花在哪了。', amount: Math.round((+d.budget || 0) * 10000 * 0.02), evidence: 48, pairId: 'payBook', flowId: 'payment', deptId: d.id, suspect: _icSuspect(d.id, ['经理', '主管']) });
    });
  } catch (e) {}
  const low = _icInv().filter(it => Array.isArray(it) && (it[3] == null ? 99 : +it[3]) < 2);
  if (low.length >= 2) dyn.push({ id: 'stock-low', kind: '库存对不上', title: low.length + ' 样原料快见底', desc: low.slice(0, 3).map(it => it[0]).join('、') + ' 都只够用不到两天，账面数和仓里实数对不对得上，得盘一盘。', amount: low.length * 9000, evidence: 52, pairId: 'stockCount', flowId: 'stock', deptId: 'scm', suspect: _icSuspect('scm', ['仓', '库存']) });
  _icEmps().filter(e => (+e.workload || 0) >= 125).sort((x, y) => (+y.workload || 0) - (+x.workload || 0)).slice(0, 2).forEach(e => {
    dyn.push({ id: 'emp-load-' + e.id, kind: '一人包办太多', title: e.name + '负荷压到 ' + e.workload + '%', desc: e.name + '（' + e.pos + '）一个人扛了太多事，经手的单子没人复核，出错和动手脚都难发现。', amount: Math.round((+e.salary || 8000) * 0.5), evidence: 44, pairId: 'hirePay', flowId: 'hr', deptId: e.dept, suspect: { empId: e.id, name: e.name, pos: e.pos || '' } });
  });
  _icStores().filter(s => s && ((+s.profit || 0) < 0 || (s.health != null && +s.health < 75))).slice(0, 2).forEach(s => {
    dyn.push({ id: 'store-' + s.id, kind: '门店现金存疑', title: s.name + '账面不对劲', desc: s.name + '最近' + ((+s.profit || 0) < 0 ? '在亏钱' : '健康度只有 ' + s.health + ' 分') + '，店里的现金日结得有人去对一对。', amount: 15000, evidence: 46, pairId: 'cashRecon', flowId: 'storecash', deptId: 'ops', suspect: _icSuspect('ops', ['区域', '督导']) });
  });
  dyn.sort((x, y) => y.amount - x.amount).slice(0, 6).forEach(add);
  return clues;
}
function _icCaseAmounts(clue, st) {
  const separated = !!st.separations[clue.pairId];
  if (separated) {
    const blocked = Math.round(clue.amount * ICTRL_PARAMS.sepBlockRate);
    return { separated: true, blocked: blocked, atRisk: Math.max(0, clue.amount - blocked) };
  }
  return { separated: false, blocked: 0, atRisk: Math.round(clue.amount * (1 + ICTRL_PARAMS.unsepLossUp)) };
}
function ictrlOpenCase(clueId) {
  const clue = ictrlClues().find(c => c.id === clueId);
  if (!clue) return { ok: false, reason: 'none' };
  if (clue.caseId) { _icToast('这条线索已经立案了（' + clue.caseStatus + '），审计正在跟。'); return { ok: false, reason: 'dup', caseId: clue.caseId }; }
  const st = ictrlState(true);
  const amt = _icCaseAmounts(clue, st);
  const kase = {
    id: 'case-' + (++st.seq), clueId: clue.id, kind: clue.kind, title: clue.title, desc: clue.desc,
    pairId: clue.pairId, flowId: clue.flowId, deptId: clue.deptId,
    suspectName: clue.suspect ? clue.suspect.name : '待查', suspectEmpId: clue.suspect ? clue.suspect.empId : null, suspectPos: clue.suspect ? clue.suspect.pos : '',
    baseAmount: clue.amount, blocked: amt.blocked, atRisk: amt.atRisk, separatedAtOpen: amt.separated,
    evidence: clue.evidence, status: '已立案', openDay: _icDay(), dueDay: null, investCost: 0, recovered: 0, outcome: null, discipline: null,
  };
  st.cases.unshift(kase);
  try {
    if (typeof seedCross === 'function') seedCross();
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '舞弊调查：' + clue.title, dept: '审计风控中心', owner: '郑丽娟', due: _icDay() + 7, pr: 0, ictrlCaseId: kase.id });
  } catch (e) {}
  _icFeed('线索立案：「' + clue.title + '」，牵涉约 ' + _icMoney(amt.atRisk) + (amt.blocked ? '，另有 ' + _icMoney(amt.blocked) + ' 在付款前被双人复核拦下了' : '') + '。');
  _icToast('✔ 已立案：「' + clue.title + '」。' + (amt.blocked ? '双人复核先拦下了 ' + _icMoney(amt.blocked) + '，剩下 ' + _icMoney(amt.atRisk) + ' 要查清。' : '这条线是一个人包办的，牵涉的钱已放大到 ' + _icMoney(amt.atRisk) + '。') + '下一步派人深挖要花调查预算。');
  return { ok: true, case: kase };
}
function ictrlCases() { ictrlSettle(); return ictrlState(false).cases.slice(); }
function _icInvestQuote(kase) {
  return {
    cost: Math.max(3000, Math.min(20000, Math.round(kase.atRisk * 0.08 / 100) * 100)),
    days: Math.max(3, Math.min(10, 3 + Math.floor(kase.atRisk / 30000))),
  };
}
function ictrlStartInvestigation(caseId) {
  ictrlSettle();
  const st = ictrlState(false);
  const kase = st.cases.find(c => c.id === caseId);
  if (!kase) return { ok: false, reason: 'none' };
  if (kase.status !== '已立案') { _icToast('「' + kase.title + '」现在是' + kase.status + '，不用再派一轮调查。'); return { ok: false, reason: 'status', status: kase.status }; }
  const quote = _icInvestQuote(kase);
  const cash = _icCash();
  if (cash == null || cash < quote.cost) { _icToast('现金不够调查「' + kase.title + '」：可用 ' + _icMoney(cash || 0) + '，派人深挖要 ' + _icMoney(quote.cost) + '。'); return { ok: false, reason: 'cash', cost: quote.cost }; }
  if (!_icSpend(quote.cost, '舞弊调查：' + kase.title)) { _icToast('现金不够调查「' + kase.title + '」，要 ' + _icMoney(quote.cost) + '。'); return { ok: false, reason: 'cash', cost: quote.cost }; }
  kase.status = '调查中';
  kase.investCost = quote.cost;
  kase.dueDay = _icDay() + quote.days;
  try {
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) { const t = XTASK.find(x => x.ictrlCaseId === kase.id); if (t) { t.due = kase.dueDay; t.pr = Math.max(t.pr || 0, 30); } }
  } catch (e) {}
  _icFeed('「' + kase.title + '」开始深挖，花了 ' + _icMoney(quote.cost) + ' 调查预算，郑丽娟带队翻单据对流水，' + quote.days + ' 天后出结果。');
  _icToast('✔ 已派人深挖「' + kase.title + '」，花了 ' + _icMoney(quote.cost) + '，' + quote.days + ' 天后出结果。');
  return { ok: true, case: kase, cost: quote.cost, days: quote.days, dueDay: kase.dueDay };
}
function _icCloseTask(kase) {
  try {
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) { const t = XTASK.find(x => x.ictrlCaseId === kase.id); if (t) t.pr = 100; }
  } catch (e) {}
}
/* 到期结算：整改完工降风险；调查出结果，查实追回真入账。幂等。 */
function ictrlSettle(day) {
  if (!_icHasState()) return { fixes: [], cases: [] };
  const st = ictrlState(true);
  const today = (day == null) ? _icDay() : Math.floor(+day);
  const doneFixes = [], doneCases = [];
  st.projects.forEach(p => {
    if (p.status !== '整改中' || p.dueDay > today) return;
    p.status = '已完成';
    const fix = st.fixes[p.flowId] || (st.fixes[p.flowId] = { done: 0, mitigation: 0 });
    fix.done += 1;
    fix.mitigation = Math.min(ICTRL_PARAMS.fixMitigationCap, fix.mitigation + p.gain);
    const flow = ICTRL_FLOWS.find(f => f.id === p.flowId);
    _icFeed('「' + (flow ? flow.name : p.flowId) + '」整改验收通过，这条线的风险降了 ' + p.gain + ' 分。');
    doneFixes.push(p);
  });
  st.cases.forEach(kase => {
    if (kase.status !== '调查中' || kase.dueDay == null || kase.dueDay > today) return;
    const fix = st.fixes[kase.flowId] || { mitigation: 0 };
    const strength = kase.evidence + (kase.separatedAtOpen ? 8 : 0) + Math.floor((fix.mitigation || 0) / 3);
    kase.strength = strength;
    if (strength >= 62) { kase.outcome = '查实'; kase.recovered = Math.round(kase.atRisk * ICTRL_PARAMS.recoverFull); }
    else if (strength >= 45) { kase.outcome = '查实一部分'; kase.recovered = Math.round(kase.atRisk * ICTRL_PARAMS.recoverPart); }
    else { kase.outcome = '查无实据'; kase.recovered = 0; }
    if (kase.recovered > 0) _icEarn(kase.recovered, '舞弊追回：' + kase.title);
    if (kase.outcome === '查无实据') {
      kase.status = '已结案';
      if (st.handledClues.indexOf(kase.clueId) < 0) st.handledClues.push(kase.clueId);
      _icCloseTask(kase);
      _icFeed('「' + kase.title + '」查完了，单据流水都对得上，查无实据，结案。调查花的 ' + _icMoney(kase.investCost) + ' 就当买个安心。');
    } else {
      kase.status = '待处置';
      _icFeed('「' + kase.title + '」' + kase.outcome + '，追回 ' + _icMoney(kase.recovered) + ' 已入账。' + kase.suspectName + ' 怎么处置，等老板拍板。');
    }
    doneCases.push(kase);
  });
  return { fixes: doneFixes, cases: doneCases };
}
function ictrlTick(day) { return ictrlSettle(day); }
function ictrlDiscipline(caseId, mode) {
  ictrlSettle();
  const st = ictrlState(false);
  const kase = st.cases.find(c => c.id === caseId);
  if (!kase) return { ok: false, reason: 'none' };
  if (kase.status !== '待处置') { _icToast('「' + kase.title + '」现在是' + kase.status + '，还没到处置这一步。'); return { ok: false, reason: 'status', status: kase.status }; }
  if (['perf', 'dismiss', 'warn'].indexOf(mode) < 0) return { ok: false, reason: 'mode' };
  const emp = _icEmps().find(e => (kase.suspectEmpId != null && e.id === kase.suspectEmpId) || e.name === kase.suspectName) || null;
  let note = '';
  if (mode === 'dismiss') {
    if (emp && typeof empLeave === 'function') { empLeave(emp, '因舞弊查实被辞退'); note = kase.suspectName + ' 已辞退，岗位空出来了，人力那边会补人。'; }
    else if (emp) { try { EMP = EMP.filter(x => x.id !== emp.id); } catch (e) {} note = kase.suspectName + ' 已辞退。'; }
    else note = kase.suspectName + ' 已经不在花名册里了，辞退无从办起，案子照样结。';
  } else if (mode === 'perf') {
    if (emp) {
      emp.perf = Math.max(30, (emp.perf == null ? 70 : +emp.perf) - 12);
      emp.risk = '高';
      if (emp.satisfaction != null) emp.satisfaction = Math.max(15, +emp.satisfaction - 10);
      note = kase.suspectName + ' 绩效扣了 12 分（现 ' + emp.perf + ' 分），今年提拔奖金都没他的份，人先留着盯。';
    } else note = kase.suspectName + ' 已经不在花名册里了，绩效无从扣起，案子照样结。';
  } else {
    if (emp) { emp.perf = Math.max(30, (emp.perf == null ? 70 : +emp.perf) - 4); note = kase.suspectName + ' 被警告谈话，绩效扣 4 分，再犯就走人。'; }
    else note = kase.suspectName + ' 已经不在花名册里了，警告记在案卷里。';
  }
  kase.discipline = mode;
  kase.disciplineNote = note;
  kase.status = '已结案';
  if (st.handledClues.indexOf(kase.clueId) < 0) st.handledClues.push(kase.clueId);
  _icCloseTask(kase);
  _icFeed('「' + kase.title + '」结案：' + kase.outcome + '，追回 ' + _icMoney(kase.recovered) + '。' + note);
  _icToast('✔ 「' + kase.title + '」已结案。' + note);
  return { ok: true, case: kase, note: note };
}
function _icPill(level) {
  if (level === '严重' || level === '高') return '<span class="pill warn">' + level + '风险</span>';
  if (level === '中') return '<span class="pill mid">中风险</span>';
  return '<span class="pill">低风险</span>';
}
/* 渲染入口：集成组在审计风控中心（或采购舞弊监控旁）挂新页签时调用
 * renderInternalControl(el, dept, mod)，el 是容器，后两参可省。 */
function renderInternalControl(el, B, dept) {
  if (!el) return;
  ictrlSettle();
  const flows = ictrlProcessView();
  const seps = ictrlSeparationView();
  const exposure = ictrlFraudExposure();
  const clues = ictrlClues();
  const cases = ictrlState(false).cases;
  const openCases = cases.filter(c => c.status !== '已结案');
  const closedCases = cases.filter(c => c.status === '已结案');
  const recoveredTotal = cases.reduce((n, c) => n + (c.recovered || 0), 0);
  const worst = flows.slice().sort((x, y) => y.score - x.score)[0];
  let html = '<h4>内控体系建设</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">郑丽娟带队把公司的钱路一条条摸过去：哪条线最容易漏钱、哪两件事不该同一个人包办、哪条线索值得深挖，都摆在这儿。眼下最悬的是「' + _icEsc(worst.name) + '」（' + worst.score + ' 分，' + worst.level + '风险）。' +
    (recoveredTotal ? '到今天为止，深挖追回的钱一共 ' + _icMoney(recoveredTotal) + '，都进了账。' : '还没追回过钱，线索在下面，立了案才能深挖。') + '</div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>六条钱路体检</h4><table class="pl"><tr><th>钱路</th><th>谁牵头</th><th>郑丽娟查到的事</th><th class="r">风险</th><th></th></tr>' +
    flows.map(v => '<tr><td><b>' + _icEsc(v.name) + '</b>' + (v.mitigation ? '<div style="font-size:11px;color:#7BC98F;font-weight:700">已整改 ' + v.fixDone + ' 轮，风险压下 ' + v.mitigation + ' 分</div>' : '') + '</td><td>' + _icEsc(v.owner) + '</td><td style="color:var(--mut);font-size:11.5px">' + v.findings.map(_icEsc).join('；') + (v.unseparated.length ? '；还有两件事同一个人包办着' : '') + '</td><td class="r">' + v.score + ' 分<br>' + _icPill(v.level) + '</td><td class="r">' +
      (v.activeProject ? '<span style="color:#F5C86B;font-size:12px;font-weight:800">整改中 · 还剩 ' + v.activeProject.daysLeft + ' 天验收</span>'
        : v.fixGain <= 0 ? '<span style="color:var(--mut);font-size:12px;font-weight:700">已改到头</span>'
        : '<button class="actBtn" data-ic-act="fix" data-ic-id="' + v.id + '">立项整改 · ' + _icMoney(v.fixCost) + ' / ' + v.fixDays + ' 天</button>') +
      '</td></tr>').join('') + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">整改的钱花在补人手、改单据、培训上，验收过了风险真降；同一条线改第二轮降得就少些，改到头再花钱也不管用。</div></div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>不该同一个人包办的事</h4>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">六对里已经分开 ' + exposure.separated + ' 对，还包办着 ' + exposure.unseparated + ' 对。包办的越多，出事时多付的钱涨得越狠；分开的越多，钱还没出去就被拦下的越多。</div>' +
    seps.map(p => '<div class="kvR"><span><b>' + _icEsc(p.a) + '</b> 与 <b>' + _icEsc(p.b) + '</b>（' + _icEsc(p.dept) + '）<span style="color:var(--mut);font-size:11.5px"> — ' + _icEsc(p.why) + '</span></span>' +
      (p.separated
        ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已分开两个人</span><button class="actBtn" data-ic-act="sep-off" data-ic-id="' + p.id + '" style="margin-left:8px">并回一人</button>'
        : '<span style="color:#FF9D9D;font-size:12px;font-weight:800">同一个人包办</span><button class="actBtn red" data-ic-act="sep-on" data-ic-id="' + p.id + '" style="margin-left:8px">拆给两个人 · ' + _icMoney(p.cost) + '</button>') +
      '</div>').join('') + '</div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>线索与深挖</h4>';
  if (!clues.length && !openCases.length) html += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没什么新线索，郑丽娟说钱路还算干净，过阵子再来摸一遍。</div>';
  html += clues.filter(c => !c.caseId).map(c => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _icEsc(c.kind) + ' · ' + _icEsc(c.title) + '</span>' + _icPill(c.evidence >= 65 ? '高' : c.evidence >= 50 ? '中' : '低') +
    '<span style="margin-left:auto"><button class="actBtn red" data-ic-act="open" data-ic-id="' + _icEsc(c.id) + '">立案调查</button></span></div>' +
    '<div class="rc">' + _icEsc(c.desc) + '牵涉约 ' + _icMoney(c.amount) + '，经手的是' + _icEsc(c.suspect ? c.suspect.name : '待查') + (c.suspect && c.suspect.pos ? '（' + _icEsc(c.suspect.pos) + '）' : '') + '。</div></div>').join('');
  html += openCases.map(kase => {
    const quote = _icInvestQuote(kase);
    let action = '';
    if (kase.status === '已立案') action = '<button class="actBtn red" data-ic-act="investigate" data-ic-id="' + kase.id + '">派人深挖 · ' + _icMoney(quote.cost) + ' / ' + quote.days + ' 天</button>';
    else if (kase.status === '调查中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">深挖中 · 还剩 ' + Math.max(0, (kase.dueDay || _icDay()) - _icDay()) + ' 天出结果</span>';
    else if (kase.status === '待处置') action = '<button class="actBtn" data-ic-act="warn" data-ic-id="' + kase.id + '">警告谈话</button> <button class="actBtn" data-ic-act="perf" data-ic-id="' + kase.id + '">扣绩效 12 分</button> <button class="actBtn red" data-ic-act="dismiss" data-ic-id="' + kase.id + '">辞退' + _icEsc(kase.suspectName) + '</button>';
    const detail = kase.status === '待处置'
      ? kase.outcome + '，追回 ' + _icMoney(kase.recovered) + ' 已入账。' + _icEsc(kase.suspectName) + ' 怎么处置，老板拍板。'
      : '牵涉 ' + _icMoney(kase.atRisk) + (kase.blocked ? '，另有 ' + _icMoney(kase.blocked) + ' 已被双人复核拦下' : '（同一个人包办，损失已放大）') + '，经手的是' + _icEsc(kase.suspectName) + '。' + (kase.investCost ? '调查已花 ' + _icMoney(kase.investCost) + '。' : '还没派人深挖。');
    return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _icEsc(kase.kind) + ' · ' + _icEsc(kase.title) + '</span><span class="pill mid">' + kase.status + '</span><span style="margin-left:auto">' + action + '</span></div><div class="rc">' + detail + '</div></div>';
  }).join('');
  if (closedCases.length) {
    html += '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">已结案 ' + closedCases.length + ' 件：' +
      closedCases.slice(0, 4).map(c => '「' + _icEsc(c.title) + '」' + _icEsc(c.outcome || '') + (c.recovered ? '，追回 ' + _icMoney(c.recovered) : '')).join('；') + '。</div>';
  }
  html += '</div>';
  el.innerHTML = html;
  const ask = text => { try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text); } catch (e) {} return true; };
  el.querySelectorAll('[data-ic-act]').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.icAct, id = btn.dataset.icId;
    if (act === 'fix') ictrlStartFix(id);
    else if (act === 'sep-on') ictrlSetSeparation(id, true);
    else if (act === 'sep-off') { const p = ICTRL_PAIRS.find(x => x.id === id); if (p && !ask('把「' + p.a + '」和「' + p.b + '」并回一个人包办？省人手，但这条线出事时多付的钱会再涨三成半。')) return; ictrlSetSeparation(id, false); }
    else if (act === 'open') ictrlOpenCase(id);
    else if (act === 'investigate') ictrlStartInvestigation(id);
    else if (act === 'warn' || act === 'perf' || act === 'dismiss') {
      if (act === 'dismiss' && !ask('辞退查实的人？岗位会空出来，人力那边要重新补人。')) return;
      ictrlDiscipline(id, act);
    }
    renderInternalControl(el, B, dept);
  }));
}

/* ================= 食品安全体系认证（v2.34 质量安全深水区） =================
 * 周敏带质量安全中心把食品安全这件事做成真账：HACCP 与 ISO 22000 两条
 * 认证线逐阶段花钱耗时推进，获证后团餐与加盟客户更愿意下单（每 30 天
 * 一笔信任订单真入账）、监管抽检来得没那么勤；飞检与巡检按门店当下
 * 卫生状况判分，查出重大问题直接停业整顿（与独立否决权同一口径，
 * 改 store.status 并下整改任务），整改复查过了才恢复营业；召回演练
 * 练得越好，真出批次问题时召回完成得越快、口碑掉得越少，真实召回的
 * 下架、退款、赔偿当场真扣。
 * 状态挂 GAME.state.cross.qa，随全量克隆进存档；只在老板动手时才建
 * 这个键，渲染/查看只读不建，免得读档前先建空键把存档里的状态挡掉
 * （同内控的路子；恢复时集成组须以存档为准强制覆盖 cross.qa，旧档无
 * 此键则删掉 live 残留，入口 qaRestore）。
 * 到期结算走 qaTick(day)（集成组挂日界）+ 打开页面时懒结算，两条路都
 * 按 dueDay 与状态判，重复调用不重复入账。飞检结果由门店评分与天数
 * 哈希确定性判定，不掷骰子：同一家店同一天查几次结果都一样。 */
var QA_PARAMS = {
  certValidDays: 365,        /* 证书有效期：获证后一年 */
  survIntervalDays: 180,     /* 监督审核（年审）间隔：每半年审一次 */
  survWarnDays: 30,          /* 监督审核到期前多少天开始提醒 */
  survWindowDays: 60,        /* 距监督审核还有多少天时可以提前约审 */
  benefitPeriodDays: 30,     /* 获证好处落账周期：每 30 天一笔信任订单 */
  flyBaseIntervalDays: 30,   /* 没获证时监管飞检大约每 30 天来一次 */
  auditPassScore: 60,        /* 外审过线分：到这个分才发证 */
  flyDrillCost: 3000,        /* 老板主动请第三方来迎检演练的花费 */
  patrolCostPerStore: 1200,  /* 巡检一家店的花费（巡检员差旅与抽样） */
  patrolBatch: 3,            /* 一次巡检计划最多跑几家店 */
  patrolCoverDays: 30,       /* 巡检覆盖率按最近 30 天算 */
  recheckCost: 1000,         /* 整改后请人复查的花费 */
  recallDeadlineDays: 3,     /* 真实召回要在几天内把货收回来 */
  recallPassRate: 85,        /* 召回完成率到这个数才算按时收尾 */
  fixByLevel: {              /* 问题单整改：花多少钱、改几天 */
    '一般': { cost: 2000, days: 2 },
    '较重': { cost: 6000, days: 4 },
    '重大': { cost: 15000, days: 5 },
  },
};
var QA_STAGES = ['体系文件建立', '人员培训', '内审', '整改', '外审'];
var QA_CERTS = [
  { id: 'haccp', name: 'HACCP', full: 'HACCP 危害分析与关键控制点',
    stageCost: [12000, 9000, 8000, 10000, 15000], stageDays: [7, 5, 4, 6, 3],
    survCost: 8000, survDays: 3,
    trustIncome: 18000,      /* 获证后每 30 天多接的团餐/加盟信任订单 */
    flyIntervalAdd: 15 },    /* 获证后飞检间隔拉长多少天 */
  { id: 'iso', name: 'ISO 22000', full: 'ISO 22000 食品安全管理体系',
    stageCost: [17000, 13000, 11000, 14000, 21000], stageDays: [9, 6, 5, 7, 4],
    survCost: 11000, survDays: 4,
    trustIncome: 26000,
    flyIntervalAdd: 30 },
];
var QA_CATEGORIES = [
  { id: 'shrimp', name: '冻品虾仁', units: 420, price: 38, drillCost: 4000, drillDays: 2 },
  { id: 'beef', name: '预制牛腩', units: 300, price: 56, drillCost: 5000, drillDays: 2 },
  { id: 'cold', name: '凉拌菜', units: 650, price: 16, drillCost: 3500, drillDays: 1 },
  { id: 'bakery', name: '烘焙面团', units: 500, price: 22, drillCost: 3800, drillDays: 2 },
];
function _qaDay() { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
function _qaMoney(n) { return (typeof fmt === 'function') ? fmt(n) : ('¥' + Math.round(n || 0).toLocaleString('zh-CN')); }
function _qaEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _qaStores() {
  try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list) && GAME.state.stores.list.length) return GAME.state.stores.list; } catch (e) {}
  try { return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX : []; } catch (e) { return []; }
}
function _qaStore(id) { return _qaStores().find(s => s && String(s.id) === String(id)) || null; }
function _qaCash() { try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; } }
function _qaSpend(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function' && GAME.mut.money.spend(amount, why)); } catch (e) { return false; }
}
function _qaEarn(amount, why) {
  try { return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function' && GAME.mut.money.earn(amount, why)); } catch (e) { return false; }
}
function _qaFeed(text) { if (typeof feedAdd === 'function') { try { feedAdd('质量安全中心', '周敏', text, '品控'); } catch (e) {} } }
function _qaToast(text) { if (typeof toastMsg === 'function') toastMsg(text); }
function _qaTask(name, due, extra) {
  try {
    if (typeof seedCross === 'function') seedCross();
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift(Object.assign({ name: name, dept: '质量安全中心', owner: '周敏', due: due, pr: 0 }, extra || {}));
  } catch (e) {}
}
function _qaHash(str) {
  let h = 2166136261;
  const s = String(str);
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0);
}
function _qaCertDef(id) { return QA_CERTS.find(c => c.id === id) || null; }
function _qaCat(id) { return QA_CATEGORIES.find(c => c.id === id) || null; }
function _qaDefaultCert() {
  return { status: '未启动', stageIdx: 0, busyStage: null, dueDay: null, paid: 0, attempts: 0,
    certDay: null, expireDay: null, nextSurvDay: null, survBusyUntil: null, survWarnedFor: null, lastBenefitDay: null };
}
function _qaDefaultState() {
  const certs = {};
  QA_CERTS.forEach(c => { certs[c.id] = _qaDefaultCert(); });
  return { v: 1, seq: 0, certs: certs, issues: [], inspections: [], recalls: [],
    lastFlyDay: _qaDay(), repScore: 100, benefitEarned: 0 };
}
/* 旧档 / 坏档自愈：缺字段补缺省，坏记录丢掉，数字钳回合理范围。 */
function qaNorm(st) {
  const dflt = _qaDefaultState();
  if (!st || typeof st !== 'object' || Array.isArray(st)) return dflt;
  st.v = 1;
  st.seq = Math.max(0, Math.floor(+st.seq) || 0);
  if (!st.certs || typeof st.certs !== 'object' || Array.isArray(st.certs)) st.certs = {};
  QA_CERTS.forEach(def => {
    let c = st.certs[def.id];
    if (!c || typeof c !== 'object' || Array.isArray(c)) { st.certs[def.id] = _qaDefaultCert(); return; }
    if (['未启动', '推进中', '已获证', '已过期'].indexOf(c.status) < 0) c.status = '未启动';
    c.stageIdx = Math.max(0, Math.min(QA_STAGES.length, Math.floor(+c.stageIdx) || 0));
    c.busyStage = (c.busyStage != null && Math.floor(+c.busyStage) >= 0 && Math.floor(+c.busyStage) < QA_STAGES.length) ? Math.floor(+c.busyStage) : null;
    c.dueDay = (c.dueDay == null || !isFinite(+c.dueDay)) ? null : Math.max(0, Math.floor(+c.dueDay));
    if (c.busyStage == null) c.dueDay = null;
    c.paid = Math.max(0, Math.round(+c.paid) || 0);
    c.attempts = Math.max(0, Math.floor(+c.attempts) || 0);
    ['certDay', 'expireDay', 'nextSurvDay', 'survBusyUntil', 'survWarnedFor', 'lastBenefitDay'].forEach(k => {
      c[k] = (c[k] == null || !isFinite(+c[k])) ? null : Math.max(0, Math.floor(+c[k]));
    });
    if (c.status === '已获证') {
      c.stageIdx = QA_STAGES.length; c.busyStage = null; c.dueDay = null;
      if (c.certDay == null) c.certDay = _qaDay();
      if (c.expireDay == null) c.expireDay = c.certDay + QA_PARAMS.certValidDays;
      if (c.nextSurvDay == null) c.nextSurvDay = c.certDay + QA_PARAMS.survIntervalDays;
      if (c.lastBenefitDay == null) c.lastBenefitDay = c.certDay;
    } else if (c.status === '推进中' && c.busyStage == null) {
      c.status = c.stageIdx > 0 ? '推进中' : '未启动';
    }
  });
  Object.keys(st.certs).forEach(k => { if (!_qaCertDef(k)) delete st.certs[k]; });
  st.issues = (Array.isArray(st.issues) ? st.issues : []).filter(x => x && typeof x === 'object' && x.id &&
    ['一般', '较重', '重大'].indexOf(x.level) >= 0 && ['待整改', '整改中', '待复查', '已关闭'].indexOf(x.status) >= 0);
  st.issues.forEach(x => {
    x.source = String(x.source || '巡检'); x.storeName = String(x.storeName || '门店');
    x.title = String(x.title || '食品安全问题');
    x.score = Math.max(0, Math.min(100, Math.round(+x.score) || 0));
    x.openDay = Math.max(0, Math.floor(+x.openDay) || 0);
    x.dueDay = Math.max(x.openDay, Math.floor(+x.dueDay) || x.openDay);
    x.fixDueDay = (x.fixDueDay == null || !isFinite(+x.fixDueDay)) ? null : Math.max(0, Math.floor(+x.fixDueDay));
    x.closedDay = (x.closedDay == null || !isFinite(+x.closedDay)) ? null : Math.max(0, Math.floor(+x.closedDay));
    x.findings = (Array.isArray(x.findings) ? x.findings : []).filter(f => typeof f === 'string');
  });
  st.inspections = (Array.isArray(st.inspections) ? st.inspections : []).filter(x => x && typeof x === 'object' && x.id &&
    ['飞检', '迎检演练', '巡检'].indexOf(x.kind) >= 0);
  st.inspections.forEach(x => {
    x.day = Math.max(0, Math.floor(+x.day) || 0);
    x.storeName = String(x.storeName || '门店');
    x.score = Math.max(0, Math.min(100, Math.round(+x.score) || 0));
    x.level = ['合格', '一般', '较重', '重大'].indexOf(x.level) >= 0 ? x.level : '合格';
    x.findings = (Array.isArray(x.findings) ? x.findings : []).filter(f => typeof f === 'string');
  });
  st.recalls = (Array.isArray(st.recalls) ? st.recalls : []).filter(x => x && typeof x === 'object' && x.id && _qaCat(x.categoryId) &&
    ['演练', '真实'].indexOf(x.kind) >= 0 && ['进行中', '已完成'].indexOf(x.status) >= 0);
  st.recalls.forEach(x => {
    x.startDay = Math.max(0, Math.floor(+x.startDay) || 0);
    x.dueDay = Math.max(x.startDay, Math.floor(+x.dueDay) || x.startDay);
    x.doneDay = (x.doneDay == null || !isFinite(+x.doneDay)) ? null : Math.max(0, Math.floor(+x.doneDay));
    x.cost = Math.max(0, Math.round(+x.cost) || 0);
    x.refund = Math.max(0, Math.round(+x.refund) || 0);
    x.comp = Math.max(0, Math.round(+x.comp) || 0);
    x.score = (x.score == null) ? null : Math.max(0, Math.min(100, Math.round(+x.score) || 0));
    x.rate = (x.rate == null) ? null : Math.max(0, Math.min(100, Math.round(+x.rate) || 0));
    x.onTime = (typeof x.onTime === 'boolean') ? x.onTime : null;
  });
  st.lastFlyDay = (st.lastFlyDay == null || !isFinite(+st.lastFlyDay)) ? _qaDay() : Math.max(0, Math.floor(+st.lastFlyDay));
  st.repScore = Math.max(0, Math.min(100, Math.round(+st.repScore == null || isNaN(+st.repScore) ? 100 : +st.repScore)));
  st.benefitEarned = Math.max(0, Math.round(+st.benefitEarned) || 0);
  return st;
}
/* create=true 才落键（老板动手时）；只读时返回未落键的缺省视图。 */
function qaState(create) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _qaDefaultState();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  const cur = GAME.state.cross.qa;
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) return qaNorm(cur);
  if (cur !== undefined && cur !== null) { /* 坏值：自愈替换 */
    const healed = _qaDefaultState();
    if (create) GAME.state.cross.qa = healed;
    return healed;
  }
  const fresh = _qaDefaultState();
  if (create) GAME.state.cross.qa = fresh;
  return fresh;
}
function _qaHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.qa && typeof GAME.state.cross.qa === 'object' && !Array.isArray(GAME.state.cross.qa)); } catch (e) { return false; }
}
/* 集成组读档后调用：传存档里的 qa（或 undefined 表示旧档没有）以存档为准；
 * 不传参则只把现有状态自愈一遍。 */
function qaRestore(saved) {
  if (arguments.length === 0) { if (_qaHasState()) qaNorm(GAME.state.cross.qa); return qaState(false); }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _qaDefaultState();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) GAME.state.cross.qa = qaNorm(JSON.parse(JSON.stringify(saved)));
  else delete GAME.state.cross.qa;
  return qaState(false);
}
/* 门店当下卫生分：优先用门店自己的卫生评分，没有就用健康度顶上，
 * 再按店与天数哈希抖动几分——同一家店同一天查几次结果都一样。 */
function qaStoreScore(store, day) {
  if (!store) return 0;
  const today = (day == null) ? _qaDay() : Math.floor(+day);
  let base = 80;
  if (typeof store.hygieneScore === 'number' && isFinite(store.hygieneScore)) base = store.hygieneScore;
  else if (typeof store.health === 'number' && isFinite(store.health)) base = store.health;
  const adj = (_qaHash(String(store.id) + '|' + (store.name || '') + '|' + today) % 9) - 4;
  return Math.max(0, Math.min(100, Math.round(base + adj)));
}
function _qaLevelOf(score) { return score < 60 ? '重大' : score < 75 ? '较重' : score < 85 ? '一般' : '合格'; }
function _qaFindings(store, score, day) {
  const h = _qaHash('find|' + (store && store.id) + '|' + day);
  const out = [];
  if (score < 60) out.push('生熟混放，后厨分区形同虚设');
  if (score < 70) out.push('食品留样缺了 ' + (1 + (h % 3)) + ' 天，查不到留样记录');
  if (score < 78) out.push('冷藏温度超标 ' + (1 + ((h >> 3) % 3)) + ' 次，温度记录还有空缺');
  if (score < 85) out.push('操作台面与地面油污未清，员工健康证有 ' + (1 + ((h >> 5) % 2)) + ' 人临近到期');
  if (!out.length) out.push('留样、温度记录齐全，后厨分区清楚');
  return out;
}
function _qaOpenIssues(st) { return st.issues.filter(x => x.status !== '已关闭'); }
function _qaCertCount(st) { return QA_CERTS.filter(d => st.certs[d.id] && st.certs[d.id].status === '已获证').length; }
function _qaBenefits(st) {
  let trust = 0, flyAdd = 0;
  QA_CERTS.forEach(d => {
    if (st.certs[d.id] && st.certs[d.id].status === '已获证') { trust += d.trustIncome; flyAdd += d.flyIntervalAdd; }
  });
  return { certCount: _qaCertCount(st), trustIncome30d: trust,
    flyIntervalDays: QA_PARAMS.flyBaseIntervalDays + flyAdd, benefitEarned: st.benefitEarned };
}
function qaCertBenefits() { qaTick(); return _qaBenefits(qaState(false)); }
/* 外审能拿多少分：门店卫生越好、没改完的问题越少，分越高。 */
function qaAuditScore(certId) {
  const st = qaState(false);
  const stores = _qaStores();
  const avg = stores.length ? stores.reduce((n, s) => n + qaStoreScore(s), 0) / stores.length : 80;
  const open = _qaOpenIssues(st);
  const major = open.filter(x => x.level === '重大').length;
  const serious = open.filter(x => x.level === '较重').length;
  const minor = open.filter(x => x.level === '一般').length;
  const recentMajorFly = st.inspections.filter(x => (x.kind === '飞检' || x.kind === '迎检演练') &&
    x.level === '重大' && _qaDay() - x.day <= 30).length;
  const otherCert = QA_CERTS.some(d => d.id !== certId && st.certs[d.id] && st.certs[d.id].status === '已获证') ? 8 : 0;
  const score = 58 + (avg - 70) * 0.7 - major * 15 - serious * 6 - minor * 2 - recentMajorFly * 10 + otherCert;
  return Math.max(5, Math.min(98, Math.round(score)));
}
function qaCertView() {
  qaTick();
  const st = qaState(false);
  return QA_CERTS.map(def => {
    const c = st.certs[def.id];
    const busy = c.busyStage != null;
    const nextIdx = busy ? c.busyStage : c.stageIdx;
    return {
      id: def.id, name: def.name, full: def.full, status: c.status,
      stageIdx: c.stageIdx, stageName: c.status === '已获证' ? '已获证' : (QA_STAGES[Math.min(nextIdx, QA_STAGES.length - 1)] || ''),
      busy: busy, dueDay: c.dueDay, daysLeft: busy && c.dueDay != null ? Math.max(0, c.dueDay - _qaDay()) : 0,
      nextCost: c.status === '已获证' || busy ? 0 : def.stageCost[Math.min(c.stageIdx, QA_STAGES.length - 1)],
      nextDays: c.status === '已获证' || busy ? 0 : def.stageDays[Math.min(c.stageIdx, QA_STAGES.length - 1)],
      paid: c.paid, attempts: c.attempts, certDay: c.certDay, expireDay: c.expireDay,
      nextSurvDay: c.nextSurvDay,
      survDaysLeft: c.nextSurvDay != null ? c.nextSurvDay - _qaDay() : null,
      survBusy: c.survBusyUntil != null, survCost: def.survCost, survDays: def.survDays,
      trustIncome30d: c.status === '已获证' ? def.trustIncome : 0,
      auditScore: qaAuditScore(def.id),
    };
  });
}
/* 推进一阶段：先报价验现金，钱够了才落键扣钱。 */
function qaAdvanceCert(certId) {
  qaTick();
  const def = _qaCertDef(certId);
  if (!def) return { ok: false, reason: 'none' };
  const peek = qaState(false).certs[certId];
  if (peek.status === '已获证') { _qaToast(def.name + ' 已经获证了，下一步是等监督审核，别重复花钱。'); return { ok: false, reason: 'certified' }; }
  if (peek.busyStage != null) { _qaToast(def.name + ' 的「' + QA_STAGES[peek.busyStage] + '」正在做，还剩 ' + Math.max(0, peek.dueDay - _qaDay()) + ' 天，做完再推下一步。'); return { ok: false, reason: 'busy', dueDay: peek.dueDay }; }
  const idx = Math.min(peek.stageIdx, QA_STAGES.length - 1);
  const cost = def.stageCost[idx], days = def.stageDays[idx];
  const cash = _qaCash();
  if (cash == null || cash < cost) { _qaToast('现金不够推进 ' + def.name + '「' + QA_STAGES[idx] + '」：可用 ' + _qaMoney(cash || 0) + '，这一阶段要 ' + _qaMoney(cost) + '。'); return { ok: false, reason: 'cash', cost: cost }; }
  if (!_qaSpend(cost, '食品安全认证：' + def.name + ' ' + QA_STAGES[idx])) { _qaToast('现金不够推进 ' + def.name + '，这一阶段要 ' + _qaMoney(cost) + '。'); return { ok: false, reason: 'cash', cost: cost }; }
  const st = qaState(true);
  const c = st.certs[certId];
  if (c.status === '已过期') { c.stageIdx = 0; c.certDay = null; c.expireDay = null; c.nextSurvDay = null; c.lastBenefitDay = null; }
  c.status = '推进中';
  c.busyStage = Math.min(c.stageIdx, QA_STAGES.length - 1);
  c.dueDay = _qaDay() + days;
  c.paid += cost;
  _qaFeed(def.name + ' 认证推进到「' + QA_STAGES[c.busyStage] + '」，花了 ' + _qaMoney(cost) + '，周敏盯着，' + days + ' 天后见结果。');
  _qaToast('✔ ' + def.name + '「' + QA_STAGES[c.busyStage] + '」已开工，花了 ' + _qaMoney(cost) + '，' + days + ' 天后完成。');
  return { ok: true, certId: certId, stage: QA_STAGES[c.busyStage], stageIdx: c.busyStage, cost: cost, days: days, dueDay: c.dueDay };
}
function qaStartSurveillance(certId) {
  qaTick();
  const def = _qaCertDef(certId);
  if (!def) return { ok: false, reason: 'none' };
  const peek = qaState(false).certs[certId];
  if (peek.status !== '已获证') { _qaToast(def.name + ' 还没获证，谈不上监督审核，先把认证推完。'); return { ok: false, reason: 'not-certified' }; }
  if (peek.survBusyUntil != null) { _qaToast(def.name + ' 的监督审核正在审，还剩 ' + Math.max(0, peek.survBusyUntil - _qaDay()) + ' 天出结果。'); return { ok: false, reason: 'busy', dueDay: peek.survBusyUntil }; }
  if (peek.nextSurvDay != null && peek.nextSurvDay - _qaDay() > QA_PARAMS.survWindowDays) {
    _qaToast(def.name + ' 的监督审核还有 ' + (peek.nextSurvDay - _qaDay()) + ' 天才到期，提前 ' + QA_PARAMS.survWindowDays + ' 天内再约审不迟。');
    return { ok: false, reason: 'early', nextSurvDay: peek.nextSurvDay };
  }
  const cash = _qaCash();
  if (cash == null || cash < def.survCost) { _qaToast('现金不够约 ' + def.name + ' 监督审核：可用 ' + _qaMoney(cash || 0) + '，审一次要 ' + _qaMoney(def.survCost) + '。'); return { ok: false, reason: 'cash', cost: def.survCost }; }
  if (!_qaSpend(def.survCost, '食品安全认证监督审核：' + def.name)) { _qaToast('现金不够约监督审核，要 ' + _qaMoney(def.survCost) + '。'); return { ok: false, reason: 'cash', cost: def.survCost }; }
  const st = qaState(true);
  const c = st.certs[certId];
  c.survBusyUntil = _qaDay() + def.survDays;
  c.paid += def.survCost;
  _qaFeed(def.name + ' 监督审核已约上，花了 ' + _qaMoney(def.survCost) + '，审核员 ' + def.survDays + ' 天后到店看现场。');
  _qaToast('✔ ' + def.name + ' 监督审核已约上，花了 ' + _qaMoney(def.survCost) + '，' + def.survDays + ' 天后出结果。');
  return { ok: true, certId: certId, cost: def.survCost, days: def.survDays, dueDay: c.survBusyUntil };
}
/* 查一家店并落记录：飞检/迎检演练/巡检共用，问题单也共用一张表。
 * 重大问题直接停业整顿（独立否决权口径），并下整改任务。 */
function _qaInspect(st, store, kind, day) {
  const score = qaStoreScore(store, day);
  const level = _qaLevelOf(score);
  const findings = _qaFindings(store, score, day);
  const rec = { id: 'insp-' + (++st.seq), kind: kind, day: day, storeId: store.id, storeName: store.name || '门店',
    score: score, level: level, findings: findings };
  st.inspections.unshift(rec);
  let issue = null;
  if (level !== '合格') {
    issue = { id: 'issue-' + (++st.seq), source: kind, storeId: store.id, storeName: store.name || '门店',
      level: level, title: (store.name || '门店') + ' ' + findings[0], score: score, findings: findings,
      status: '待整改', openDay: day, dueDay: day + QA_PARAMS.fixByLevel[level].days + 2, fixDueDay: null, closedDay: null };
    st.issues.unshift(issue);
    _qaTask((store.name || '门店') + '食品安全整改（' + level + '）', issue.dueDay, { qaIssueId: issue.id });
  }
  if (level === '重大') {
    store.status = '停业整顿';
    _qaFeed(kind + '查到' + (store.name || '门店') + '卫生只有 ' + score + ' 分：' + findings.join('；') + '。周敏动用独立否决权，这家店停业整顿，整改复查过了才能开门。');
  } else if (level === '合格') {
    _qaFeed(kind + '去了' + (store.name || '门店') + '，卫生 ' + score + ' 分，留样和温度记录都齐全，没查出问题。');
  } else {
    _qaFeed(kind + '查到' + (store.name || '门店') + '卫生 ' + score + ' 分（' + level + '问题）：' + findings.join('；') + '。问题单已下，限期整改。');
  }
  return { record: rec, issue: issue };
}
/* 老板主动请第三方来迎检演练：花钱，查哪家由老板点。 */
function qaFlyInspect(storeId) {
  qaTick();
  const store = _qaStore(storeId) || _qaStores()[0] || null;
  if (!store) return { ok: false, reason: 'none' };
  const today = _qaDay();
  const dup = qaState(false).inspections.some(x => (x.kind === '飞检' || x.kind === '迎检演练') &&
    String(x.storeId) === String(store.id) && x.day === today);
  if (dup) { _qaToast((store.name || '这家店') + ' 今天已经查过了，结果摆在下面，明天再查才有新情况。'); return { ok: false, reason: 'dup' }; }
  const cash = _qaCash();
  if (cash == null || cash < QA_PARAMS.flyDrillCost) { _qaToast('现金不够请第三方迎检演练：可用 ' + _qaMoney(cash || 0) + '，请一次要 ' + _qaMoney(QA_PARAMS.flyDrillCost) + '。'); return { ok: false, reason: 'cash', cost: QA_PARAMS.flyDrillCost }; }
  if (!_qaSpend(QA_PARAMS.flyDrillCost, '食品安全迎检演练：' + (store.name || '门店'))) { _qaToast('现金不够迎检演练，要 ' + _qaMoney(QA_PARAMS.flyDrillCost) + '。'); return { ok: false, reason: 'cash', cost: QA_PARAMS.flyDrillCost }; }
  const st = qaState(true);
  const r = _qaInspect(st, store, '迎检演练', today);
  _qaToast(r.record.level === '重大'
    ? '迎检演练查出大问题：' + r.record.storeName + ' 卫生 ' + r.record.score + ' 分，已停业整顿，先整改再复查。'
    : '✔ 迎检演练查完 ' + r.record.storeName + '，卫生 ' + r.record.score + ' 分' + (r.issue ? '，' + r.record.level + '问题单已下。' : '，没查出问题。'));
  return { ok: true, cost: QA_PARAMS.flyDrillCost, record: r.record, issue: r.issue };
}
/* 巡检计划：不点店就先跑最久没查过的几家，覆盖率与关闭率都按真记录算。 */
function qaRunPatrol(storeId) {
  qaTick();
  const stores = _qaStores().filter(s => s && s.status !== '已关店');
  if (!stores.length) return { ok: false, reason: 'none' };
  const today = _qaDay();
  const peek = qaState(false);
  let targets;
  if (storeId != null) {
    const one = _qaStore(storeId);
    if (!one) return { ok: false, reason: 'none' };
    targets = [one];
  } else {
    const lastDay = {};
    peek.inspections.filter(x => x.kind === '巡检').forEach(x => {
      const k = String(x.storeId);
      if (lastDay[k] == null || x.day > lastDay[k]) lastDay[k] = x.day;
    });
    targets = stores.slice().sort((a, b) => (lastDay[String(a.id)] == null ? -1 : lastDay[String(a.id)]) -
      (lastDay[String(b.id)] == null ? -1 : lastDay[String(b.id)])).slice(0, QA_PARAMS.patrolBatch);
  }
  targets = targets.filter(s => !peek.inspections.some(x => x.kind === '巡检' && String(x.storeId) === String(s.id) && x.day === today));
  if (!targets.length) { _qaToast('这几家店今天已经巡检过了，明天再跑才有新情况。'); return { ok: false, reason: 'dup' }; }
  const cost = QA_PARAMS.patrolCostPerStore * targets.length;
  const cash = _qaCash();
  if (cash == null || cash < cost) { _qaToast('现金不够跑巡检：可用 ' + _qaMoney(cash || 0) + '，跑 ' + targets.length + ' 家店要 ' + _qaMoney(cost) + '。'); return { ok: false, reason: 'cash', cost: cost }; }
  if (!_qaSpend(cost, '食品安全门店巡检（' + targets.length + ' 家）')) { _qaToast('现金不够跑巡检，要 ' + _qaMoney(cost) + '。'); return { ok: false, reason: 'cash', cost: cost }; }
  const st = qaState(true);
  const results = targets.map(s => _qaInspect(st, s, '巡检', today));
  const bad = results.filter(r => r.issue).length;
  _qaToast('✔ 巡检跑完 ' + targets.length + ' 家店，花了 ' + _qaMoney(cost) + (bad ? '，查出 ' + bad + ' 张问题单。' : '，都没查出问题。'));
  return { ok: true, cost: cost, records: results.map(r => r.record), issues: results.map(r => r.issue).filter(Boolean) };
}
function qaStats() {
  qaTick();
  const st = qaState(false);
  const stores = _qaStores().filter(s => s && s.status !== '已关店');
  const today = _qaDay();
  const covered = new Set(st.inspections.filter(x => x.kind === '巡检' && today - x.day < QA_PARAMS.patrolCoverDays)
    .map(x => String(x.storeId)));
  const closed = st.issues.filter(x => x.status === '已关闭').length;
  return {
    storeCount: stores.length,
    patrolCoverage: stores.length ? Math.round(covered.size / stores.length * 100) : 0,
    coveredStores: covered.size,
    issueTotal: st.issues.length, issueOpen: _qaOpenIssues(st).length, issueClosed: closed,
    closureRate: st.issues.length ? Math.round(closed / st.issues.length * 100) : 100,
    flyCount: st.inspections.filter(x => x.kind === '飞检' || x.kind === '迎检演练').length,
    patrolCount: st.inspections.filter(x => x.kind === '巡检').length,
    repScore: st.repScore,
    bestDrillScore: st.recalls.filter(r => r.kind === '演练' && r.score != null)
      .reduce((m, r) => Math.max(m, r.score), 0),
  };
}
function qaIssues() { qaTick(); return qaState(false).issues.slice(); }
function qaFixIssue(issueId) {
  qaTick();
  const peek = qaState(false).issues.find(x => x.id === issueId);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '待整改') { _qaToast('这张问题单现在是' + peek.status + '，不用再立一轮整改。'); return { ok: false, reason: 'status', status: peek.status }; }
  const quote = QA_PARAMS.fixByLevel[peek.level];
  const cash = _qaCash();
  if (cash == null || cash < quote.cost) { _qaToast('现金不够整改' + peek.storeName + '：可用 ' + _qaMoney(cash || 0) + '，' + peek.level + '问题整改要 ' + _qaMoney(quote.cost) + '。'); return { ok: false, reason: 'cash', cost: quote.cost }; }
  if (!_qaSpend(quote.cost, '食品安全整改：' + peek.storeName + '（' + peek.level + '）')) { _qaToast('现金不够整改，要 ' + _qaMoney(quote.cost) + '。'); return { ok: false, reason: 'cash', cost: quote.cost }; }
  const st = qaState(true);
  const issue = st.issues.find(x => x.id === issueId);
  issue.status = '整改中';
  issue.fixDueDay = _qaDay() + quote.days;
  _qaFeed(peek.storeName + '开始整改（' + peek.level + '问题），花了 ' + _qaMoney(quote.cost) + '，' + quote.days + ' 天后复查。');
  _qaToast('✔ ' + peek.storeName + ' 已开始整改，花了 ' + _qaMoney(quote.cost) + '，' + quote.days + ' 天后复查。');
  return { ok: true, issue: issue, cost: quote.cost, days: quote.days, dueDay: issue.fixDueDay };
}
function qaRecheckIssue(issueId) {
  qaTick();
  const peek = qaState(false).issues.find(x => x.id === issueId);
  if (!peek) return { ok: false, reason: 'none' };
  if (peek.status !== '待复查') { _qaToast('这张问题单现在是' + peek.status + '，还没到复查这一步。'); return { ok: false, reason: 'status', status: peek.status }; }
  const cash = _qaCash();
  if (cash == null || cash < QA_PARAMS.recheckCost) { _qaToast('现金不够请人复查：可用 ' + _qaMoney(cash || 0) + '，复查一次要 ' + _qaMoney(QA_PARAMS.recheckCost) + '。'); return { ok: false, reason: 'cash', cost: QA_PARAMS.recheckCost }; }
  if (!_qaSpend(QA_PARAMS.recheckCost, '食品安全整改复查：' + peek.storeName)) { _qaToast('现金不够复查，要 ' + _qaMoney(QA_PARAMS.recheckCost) + '。'); return { ok: false, reason: 'cash', cost: QA_PARAMS.recheckCost }; }
  const st = qaState(true);
  const issue = st.issues.find(x => x.id === issueId);
  const store = _qaStore(issue.storeId);
  /* 整改真改了现场：卫生分按整改力度回升，复查以回升后的分判。 */
  const lift = issue.level === '重大' ? 28 : issue.level === '较重' ? 20 : 12;
  const score = Math.min(100, issue.score + lift);
  if (score >= 70) {
    issue.status = '已关闭';
    issue.closedDay = _qaDay();
    issue.recheckScore = score;
    let reopened = false;
    if (store) {
      if (typeof store.health === 'number') store.health = Math.max(store.health, Math.min(95, score));
      if (typeof store.hygieneScore === 'number') store.hygieneScore = Math.max(store.hygieneScore, score);
      const stillMajor = st.issues.some(x => String(x.storeId) === String(store.id) && x.level === '重大' && x.status !== '已关闭');
      if (store.status === '停业整顿' && !stillMajor) { store.status = '营业中'; reopened = true; }
    }
    try {
      if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) {
        const t = XTASK.find(x => x.qaIssueId === issue.id);
        if (t) t.pr = 100;
      }
    } catch (e) {}
    _qaFeed(issue.storeName + '整改复查通过，卫生回到 ' + score + ' 分，问题单关闭' + (reopened ? '，门店恢复营业' : '') + '。');
    _qaToast('✔ ' + issue.storeName + ' 复查通过（' + score + ' 分），问题单关闭' + (reopened ? '，恢复营业。' : '。'));
    return { ok: true, passed: true, score: score, reopened: reopened, issue: issue, cost: QA_PARAMS.recheckCost };
  }
  issue.status = '待整改';
  issue.score = score;
  _qaFeed(issue.storeName + '整改复查没过，卫生只回到 ' + score + ' 分，还得再改一轮' + (store && store.status === '停业整顿' ? '，门店继续停业' : '') + '。');
  _qaToast(issue.storeName + ' 复查没过（' + score + ' 分），还得再整改一轮。');
  return { ok: true, passed: false, score: score, reopened: false, issue: issue, cost: QA_PARAMS.recheckCost };
}
function qaRecallQuote(categoryId) {
  const cat = _qaCat(categoryId);
  if (!cat) return null;
  const refund = cat.units * cat.price;
  const comp = Math.round(refund * 0.5);
  const logistics = 6000 + cat.units * 4;
  return { categoryId: cat.id, name: cat.name, units: cat.units, price: cat.price,
    refund: refund, comp: comp, logistics: logistics, total: refund + comp + logistics,
    drillCost: cat.drillCost, drillDays: cat.drillDays, deadlineDays: QA_PARAMS.recallDeadlineDays };
}
function qaStartRecallDrill(categoryId) {
  qaTick();
  const cat = _qaCat(categoryId);
  if (!cat) return { ok: false, reason: 'none' };
  const busy = qaState(false).recalls.some(r => r.kind === '演练' && r.categoryId === categoryId && r.status === '进行中');
  if (busy) { _qaToast(cat.name + ' 的召回演练正在练，练完再开下一轮。'); return { ok: false, reason: 'busy' }; }
  const cash = _qaCash();
  if (cash == null || cash < cat.drillCost) { _qaToast('现金不够练 ' + cat.name + ' 召回：可用 ' + _qaMoney(cash || 0) + '，演练一次要 ' + _qaMoney(cat.drillCost) + '。'); return { ok: false, reason: 'cash', cost: cat.drillCost }; }
  if (!_qaSpend(cat.drillCost, '食品召回演练：' + cat.name)) { _qaToast('现金不够召回演练，要 ' + _qaMoney(cat.drillCost) + '。'); return { ok: false, reason: 'cash', cost: cat.drillCost }; }
  const st = qaState(true);
  const rec = { id: 'recall-' + (++st.seq), kind: '演练', categoryId: cat.id, categoryName: cat.name,
    status: '进行中', startDay: _qaDay(), dueDay: _qaDay() + cat.drillDays, doneDay: null,
    cost: cat.drillCost, refund: 0, comp: 0, score: null, rate: null, onTime: null };
  st.recalls.unshift(rec);
  _qaFeed('召回演练开练：假设一批' + cat.name + '出了问题，各店按批次追溯下架，周敏掐着表看多久能收干净。');
  _qaToast('✔ ' + cat.name + ' 召回演练已开练，花了 ' + _qaMoney(cat.drillCost) + '，' + cat.drillDays + ' 天后出评分。');
  return { ok: true, recall: rec, cost: cat.drillCost, days: cat.drillDays, dueDay: rec.dueDay };
}
/* 真实召回：下架、退款、赔偿当场真扣，口碑当场掉分，收尾快慢看演练底子。 */
function qaStartRecall(categoryId) {
  qaTick();
  const quote = qaRecallQuote(categoryId);
  if (!quote) return { ok: false, reason: 'none' };
  const busy = qaState(false).recalls.some(r => r.kind === '真实' && r.categoryId === categoryId && r.status === '进行中');
  if (busy) { _qaToast(quote.name + ' 正在召回中，先把这一批收干净。'); return { ok: false, reason: 'busy' }; }
  const cash = _qaCash();
  if (cash == null || cash < quote.total) { _qaToast('现金不够召回 ' + quote.name + '：可用 ' + _qaMoney(cash || 0) + '，下架退款赔偿一共要 ' + _qaMoney(quote.total) + '。'); return { ok: false, reason: 'cash', cost: quote.total, quote: quote }; }
  if (!_qaSpend(quote.total, '食品召回：' + quote.name + '（退款 ' + _qaMoney(quote.refund) + ' + 赔偿 ' + _qaMoney(quote.comp) + ' + 物流 ' + _qaMoney(quote.logistics) + '）')) {
    _qaToast('现金不够召回 ' + quote.name + '，一共要 ' + _qaMoney(quote.total) + '。');
    return { ok: false, reason: 'cash', cost: quote.total, quote: quote };
  }
  const st = qaState(true);
  const bestDrill = st.recalls.filter(r => r.kind === '演练' && r.score != null).reduce((m, r) => Math.max(m, r.score), 0);
  const repHit = Math.max(2, 9 - Math.floor(bestDrill / 20) - _qaCertCount(st));
  st.repScore = Math.max(0, st.repScore - repHit);
  _qaStores().forEach(s => { if (s && typeof s.rating === 'number') s.rating = Math.max(2.5, +(s.rating - 0.1).toFixed(1)); });
  const rec = { id: 'recall-' + (++st.seq), kind: '真实', categoryId: quote.categoryId, categoryName: quote.name,
    status: '进行中', startDay: _qaDay(), dueDay: _qaDay() + QA_PARAMS.recallDeadlineDays, doneDay: null,
    cost: quote.total, refund: quote.refund, comp: quote.comp, logistics: quote.logistics,
    units: quote.units, score: null, rate: null, onTime: null, repHit: repHit };
  st.recalls.unshift(rec);
  _qaTask(quote.name + '批次召回收尾', rec.dueDay, { qaRecallId: rec.id });
  _qaFeed('一批' + quote.name + '查出问题，周敏当场拍板召回：' + quote.units + ' 份全部下架，退款 ' + _qaMoney(quote.refund) + '、赔偿 ' + _qaMoney(quote.comp) + ' 已付出去。客人们有点慌，口碑掉了 ' + repHit + ' 分（现 ' + st.repScore + ' 分），' + QA_PARAMS.recallDeadlineDays + ' 天内要把货收干净。');
  _qaToast('已召回 ' + quote.name + '：下架 ' + quote.units + ' 份，退款赔偿物流共花 ' + _qaMoney(quote.total) + '，口碑掉 ' + repHit + ' 分。' + QA_PARAMS.recallDeadlineDays + ' 天内收尾。');
  return { ok: true, recall: rec, quote: quote, cost: quote.total, repHit: repHit, dueDay: rec.dueDay };
}
function qaRecalls() { qaTick(); return qaState(false).recalls.slice(); }
/* 日界结算：认证阶段、监督审核、整改、召回、获证好处、到期提醒与
 * 监管飞检都在这里落。没落过键就不结算（查看不建键）；重复调用幂等。 */
function qaTick(day) {
  const out = { certs: [], surveillance: [], issues: [], recalls: [], benefits: [], fly: null, expired: [], warnings: [] };
  if (!_qaHasState()) return out;
  const st = qaState(true);
  const today = (day == null) ? _qaDay() : Math.floor(+day);
  QA_CERTS.forEach(def => {
    const c = st.certs[def.id];
    if (c.busyStage != null && c.dueDay != null && c.dueDay <= today) {
      const stage = c.busyStage;
      c.busyStage = null; c.dueDay = null;
      if (stage < QA_STAGES.length - 1) {
        c.stageIdx = stage + 1;
        _qaFeed(def.name + '「' + QA_STAGES[stage] + '」做完了，下一阶段是「' + QA_STAGES[c.stageIdx] + '」，等老板点头开工。');
        out.certs.push({ certId: def.id, stage: QA_STAGES[stage], result: '完成', nextStage: QA_STAGES[c.stageIdx] });
      } else {
        const score = qaAuditScore(def.id);
        c.attempts += 1;
        if (score >= QA_PARAMS.auditPassScore) {
          c.status = '已获证'; c.stageIdx = QA_STAGES.length;
          c.certDay = today; c.expireDay = today + QA_PARAMS.certValidDays;
          c.nextSurvDay = today + QA_PARAMS.survIntervalDays; c.survWarnedFor = null;
          c.lastBenefitDay = today;
          st.repScore = Math.min(100, st.repScore + 3);
          _qaFeed(def.name + ' 外审过了（' + score + ' 分），证书到手，有效期到第 ' + c.expireDay + ' 天。团餐和加盟客户听说后更愿意下单，监管抽检也会来得没那么勤。');
          out.certs.push({ certId: def.id, stage: '外审', result: '获证', score: score, expireDay: c.expireDay });
        } else {
          c.stageIdx = 3;
          _qaFeed(def.name + ' 外审没过（' + score + ' 分，过线要 ' + QA_PARAMS.auditPassScore + ' 分），审核员把问题列了一页纸。先整改，再约外审。');
          out.certs.push({ certId: def.id, stage: '外审', result: '未通过', score: score, nextStage: '整改' });
        }
      }
    }
    if (c.survBusyUntil != null && c.survBusyUntil <= today) {
      c.survBusyUntil = null;
      const majorOpen = _qaOpenIssues(st).filter(x => x.level === '重大').length;
      if (majorOpen > 0) {
        _qaFeed(def.name + ' 监督审核没过：还有 ' + majorOpen + ' 张重大问题单没改完，审核员说改完再约。证书先保留，监督审核还欠着。');
        out.surveillance.push({ certId: def.id, result: '未通过', majorOpen: majorOpen });
      } else {
        c.nextSurvDay = Math.max(c.nextSurvDay || today, today) + QA_PARAMS.survIntervalDays;
        c.survWarnedFor = null;
        if (c.expireDay != null && c.expireDay - today < 60) c.expireDay += QA_PARAMS.certValidDays;
        _qaFeed(def.name + ' 监督审核通过，证书继续有效，下一次监督审核在第 ' + c.nextSurvDay + ' 天。');
        out.surveillance.push({ certId: def.id, result: '通过', nextSurvDay: c.nextSurvDay, expireDay: c.expireDay });
      }
    }
    if (c.status === '已获证' && c.lastBenefitDay != null && Math.min(today, c.expireDay == null ? today : c.expireDay) - c.lastBenefitDay >= QA_PARAMS.benefitPeriodDays) {
      const periods = Math.floor((Math.min(today, c.expireDay == null ? today : c.expireDay) - c.lastBenefitDay) / QA_PARAMS.benefitPeriodDays);
      const amount = def.trustIncome * periods;
      if (_qaEarn(amount, '团餐与加盟客户信任订单（' + def.name + ' 获证）')) {
        c.lastBenefitDay += periods * QA_PARAMS.benefitPeriodDays;
        st.benefitEarned += amount;
        _qaFeed(def.name + ' 获证的好处落账了：团餐和加盟客户这阵子多下了 ' + _qaMoney(amount) + ' 的单，钱已入账。');
        out.benefits.push({ certId: def.id, amount: amount, periods: periods });
      }
    }
    if (c.status === '已获证' && c.expireDay != null && today > c.expireDay && c.survBusyUntil == null) {
      c.status = '已过期'; c.stageIdx = 0;
      _qaFeed(def.name + ' 证书到期了还没续上，团餐和加盟客户那边的好处先停了，监管抽检也会恢复原来的勤劲。想再拿证，得从头推进。');
      out.expired.push({ certId: def.id });
    }
    if (c.status === '已获证' && c.nextSurvDay != null && c.survBusyUntil == null &&
        c.nextSurvDay - today <= QA_PARAMS.survWarnDays && c.survWarnedFor !== c.nextSurvDay) {
      c.survWarnedFor = c.nextSurvDay;
      _qaFeed('提醒一句：' + def.name + ' 监督审核第 ' + c.nextSurvDay + ' 天到期' + (c.nextSurvDay < today ? '，已经逾期了' : '，还剩 ' + (c.nextSurvDay - today) + ' 天') + '，记得提前约审，拖久了证书要出问题。');
      out.warnings.push({ certId: def.id, nextSurvDay: c.nextSurvDay });
    }
  });
  st.issues.forEach(issue => {
    if (issue.status === '整改中' && issue.fixDueDay != null && issue.fixDueDay <= today) {
      issue.status = '待复查';
      _qaFeed(issue.storeName + '整改做完了，等复查。复查过了' + (issue.level === '重大' ? '才能恢复营业' : '问题单才算关闭') + '。');
      out.issues.push(issue);
    }
  });
  st.recalls.forEach(rec => {
    if (rec.status !== '进行中' || rec.dueDay > today) return;
    rec.status = '已完成';
    rec.doneDay = today;
    if (rec.kind === '演练') {
      const stats = qaStatsLite(st);
      const adj = (_qaHash('drill|' + rec.categoryId + '|' + rec.startDay) % 11) - 5;
      rec.score = Math.max(0, Math.min(100, Math.round(55 + _qaCertCount(st) * 10 +
        stats.patrolCoverage * 0.15 - stats.majorOpen * 10 + adj)));
      _qaFeed(rec.categoryName + '召回演练收尾，评分 ' + rec.score + ' 分。' +
        (rec.score >= 80 ? '各店下架追溯都利索，真出事时心里有底。' : '还有几家店追溯慢半拍，真出事前得再练。'));
    } else {
      const bestDrill = st.recalls.filter(r => r.kind === '演练' && r.score != null)
        .reduce((m, r) => Math.max(m, r.score), 0);
      const majorOpen = _qaOpenIssues(st).filter(x => x.level === '重大').length;
      rec.rate = Math.max(40, Math.min(99, Math.round(70 + bestDrill * 0.25 + _qaCertCount(st) * 5 - majorOpen * 8)));
      rec.onTime = rec.rate >= QA_PARAMS.recallPassRate;
      if (rec.onTime) st.repScore = Math.min(100, st.repScore + 2);
      try {
        if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) {
          const t = XTASK.find(x => x.qaRecallId === rec.id);
          if (t) t.pr = 100;
        }
      } catch (e) {}
      _qaFeed(rec.categoryName + '召回收尾：' + rec.rate + '% 的货收回来了，' +
        (rec.onTime ? '在时限内收干净，客人们看在眼里，口碑回了 2 分（现 ' + st.repScore + ' 分）。'
          : '没赶上时限，还有货在外面，口碑一时半会儿回不来（现 ' + st.repScore + ' 分）。'));
    }
    out.recalls.push(rec);
  });
  /* 监管飞检：间隔到了就上门，查哪家由天数定，获证后间隔拉长。 */
  const interval = _qaBenefits(st).flyIntervalDays;
  if (today - st.lastFlyDay >= interval) {
    const stores = _qaStores().filter(s => s && s.status !== '已关店' && s.status !== '停业整顿');
    if (stores.length) {
      const store = stores[_qaHash('fly|' + today) % stores.length];
      st.lastFlyDay = today;
      const r = _qaInspect(st, store, '飞检', today);
      out.fly = r.record;
    } else {
      st.lastFlyDay = today;
    }
  }
  return out;
}
/* qaTick 内部用的轻量统计，避免和 qaStats 互相调用打转。 */
function qaStatsLite(st) {
  const stores = _qaStores().filter(s => s && s.status !== '已关店');
  const today = _qaDay();
  const covered = new Set(st.inspections.filter(x => x.kind === '巡检' && today - x.day < QA_PARAMS.patrolCoverDays)
    .map(x => String(x.storeId)));
  return { patrolCoverage: stores.length ? Math.round(covered.size / stores.length * 100) : 0,
    majorOpen: _qaOpenIssues(st).filter(x => x.level === '重大').length };
}
function _qaPill(level) {
  if (level === '重大') return '<span class="pill warn">重大问题</span>';
  if (level === '较重') return '<span class="pill warn">较重问题</span>';
  if (level === '一般') return '<span class="pill mid">一般问题</span>';
  return '<span class="pill">合格</span>';
}
/* 渲染入口：集成组在质量安全中心挂新页签时调用
 * renderFoodSafety(el, B, dept)，el 是容器，后两参可省。 */
function renderFoodSafety(el, B, dept) {
  if (!el) return;
  qaTick();
  const certs = qaCertView();
  const benefits = _qaBenefits(qaState(false));
  const stats = qaStats();
  const issues = qaIssues();
  const recalls = qaRecalls();
  const stores = _qaStores().filter(s => s && s.status !== '已关店');
  let html = '<h4>食品安全体系认证</h4>' +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:12px">周敏说，食品安全不能只靠巡检员跑腿，得把规矩做成体系、把证拿到手。' +
    (benefits.certCount
      ? '现在手里有 ' + benefits.certCount + ' 张证，团餐和加盟客户每 30 天多下约 ' + _qaMoney(benefits.trustIncome30d) + ' 的单，监管飞检大约每 ' + benefits.flyIntervalDays + ' 天才来一次' + (benefits.benefitEarned ? '，到今天好处已落账 ' + _qaMoney(benefits.benefitEarned) : '') + '。'
      : '还没拿到证，团餐和加盟客户总要多问几句，监管飞检大约每 ' + benefits.flyIntervalDays + ' 天就来一次。') +
    '眼下口碑 ' + stats.repScore + ' 分，巡检覆盖了 ' + stats.coveredStores + ' / ' + stats.storeCount + ' 家店，问题单关闭率 ' + stats.closureRate + '%。</div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>两条认证线</h4>' +
    certs.map(v => {
      let action = '';
      if (v.busy) action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">「' + _qaEsc(v.stageName) + '」进行中 · 还剩 ' + v.daysLeft + ' 天</span>';
      else if (v.status === '已获证') {
        action = v.survBusy ? '<span style="color:#F5C86B;font-size:12px;font-weight:800">监督审核中</span>'
          : '<button class="actBtn" data-qa-act="surv" data-qa-id="' + v.id + '">约监督审核 · ' + _qaMoney(v.survCost) + ' / ' + v.survDays + ' 天</button>';
      } else {
        action = '<button class="actBtn" data-qa-act="cert" data-qa-id="' + v.id + '">' +
          (v.status === '未启动' ? '启动认证 · ' : v.status === '已过期' ? '重新认证 · ' : '推进「' + _qaEsc(v.stageName) + '」 · ') +
          _qaMoney(v.nextCost) + ' / ' + v.nextDays + ' 天</button>';
      }
      const detail = v.status === '已获证'
        ? '证书有效期到第 ' + v.expireDay + ' 天，监督审核第 ' + v.nextSurvDay + ' 天到期' +
          (v.survDaysLeft != null && v.survDaysLeft < 0 ? '（已逾期，赶紧约审）' : v.survDaysLeft != null && v.survDaysLeft <= QA_PARAMS.survWarnDays ? '（快到期了，记得约审）' : '') +
          '。获证后每 30 天多接约 ' + _qaMoney(v.trustIncome30d) + ' 信任订单。'
        : v.status === '已过期'
          ? '证书已经到期，好处都停了。想再拿证，得从体系文件重新做起。'
          : '已花 ' + _qaMoney(v.paid) + (v.attempts ? '，外审考过 ' + v.attempts + ' 次' : '') +
            '。按门店现在的样子，外审大约能拿 ' + v.auditScore + ' 分（过线 ' + QA_PARAMS.auditPassScore + ' 分），没改完的问题单越多分越低。';
      const steps = QA_STAGES.map((s, i) => {
        const done = v.status === '已获证' || i < v.stageIdx;
        const cur = v.busy && i === v.stageIdx || (!v.busy && v.status !== '已获证' && i === v.stageIdx);
        return '<span style="color:' + (done ? '#7BC98F' : cur ? '#F5C86B' : 'var(--mut)') + ';font-weight:800">' + (done ? '✔ ' : '') + s + '</span>';
      }).join(' <span style="color:var(--mut)">→</span> ') +
        ' <span style="color:var(--mut)">→</span> <span style="color:' + (v.status === '已获证' ? '#7BC98F' : 'var(--mut)') + ';font-weight:800">' + (v.status === '已获证' ? '✔ ' : '') + '获证</span>';
      return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _qaEsc(v.full) + '</span>' +
        '<span class="pill' + (v.status === '已获证' ? '' : v.status === '已过期' ? ' warn' : ' mid') + '">' + v.status + '</span>' +
        '<span style="margin-left:auto">' + action + '</span></div>' +
        '<div class="rc"><div style="margin-bottom:4px">' + steps + '</div>' + detail + '</div></div>';
    }).join('') + '</div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>飞检与巡检</h4>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">监管飞检不打招呼，大约每 ' + benefits.flyIntervalDays + ' 天来一次，查到重大问题周敏会直接停业整顿。老板也可以先请第三方来迎检演练，提前看看哪家店要出事；巡检则是自己人跑，先跑最久没查过的店。</div>' +
    '<div style="margin-bottom:8px"><button class="actBtn" data-qa-act="patrol">跑一轮巡检 · ' + _qaMoney(QA_PARAMS.patrolCostPerStore) + ' / 家</button></div>' +
    stores.map(s => {
      const score = qaStoreScore(s);
      return '<div class="kvR"><span><b>' + _qaEsc(s.name || '门店') + '</b> <span style="color:var(--mut);font-size:11.5px">' +
        _qaEsc(s.status || '营业中') + ' · 今天去查大约 ' + score + ' 分</span></span>' + _qaPill(_qaLevelOf(score)) +
        '<button class="actBtn" data-qa-act="fly" data-qa-id="' + _qaEsc(s.id) + '" style="margin-left:8px">迎检演练 · ' + _qaMoney(QA_PARAMS.flyDrillCost) + '</button></div>';
    }).join('') + '</div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>问题单</h4>';
  const open = issues.filter(x => x.status !== '已关闭');
  if (!open.length) html += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有没改完的问题单，周敏说这才像个样子，继续保持。</div>';
  html += open.map(x => {
    const quote = QA_PARAMS.fixByLevel[x.level];
    let action = '';
    if (x.status === '待整改') action = '<button class="actBtn red" data-qa-act="fix" data-qa-id="' + x.id + '">开始整改 · ' + _qaMoney(quote.cost) + ' / ' + quote.days + ' 天</button>';
    else if (x.status === '整改中') action = '<span style="color:#F5C86B;font-size:12px;font-weight:800">整改中 · 还剩 ' + Math.max(0, (x.fixDueDay || _qaDay()) - _qaDay()) + ' 天</span>';
    else if (x.status === '待复查') action = '<button class="actBtn" data-qa-act="recheck" data-qa-id="' + x.id + '">请人复查 · ' + _qaMoney(QA_PARAMS.recheckCost) + '</button>';
    return '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + _qaEsc(x.storeName) + ' · ' + _qaEsc(x.source) + '查出</span>' + _qaPill(x.level) +
      '<span class="pill mid">' + x.status + '</span><span style="margin-left:auto">' + action + '</span></div>' +
      '<div class="rc">卫生 ' + x.score + ' 分：' + x.findings.map(_qaEsc).join('；') + '。' +
      (x.level === '重大' ? '这家店已经停业整顿，复查过了才能开门。' : '限第 ' + x.dueDay + ' 天前改完。') + '</div></div>';
  }).join('');
  const closedN = issues.length - open.length;
  if (closedN) html += '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">已经改完关闭 ' + closedN + ' 张问题单。</div>';
  html += '</div>';
  html += '<div class="miniCard glass" style="margin-bottom:12px"><h4>召回演练与真实召回</h4>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:8px">平时练得越熟，真出批次问题时货收得越快、客人们慌得越少。' +
    (stats.bestDrillScore ? '到今天演练最好成绩 ' + stats.bestDrillScore + ' 分。' : '还没练过，真出事只能硬着头皮上。') +
    '真实召回下架、退款、赔偿都要真金白银，' + QA_PARAMS.recallDeadlineDays + ' 天内收不干净，口碑就难回来。</div>' +
    QA_CATEGORIES.map(cat => {
      const q = qaRecallQuote(cat.id);
      const busyDrill = recalls.some(r => r.kind === '演练' && r.categoryId === cat.id && r.status === '进行中');
      const busyReal = recalls.some(r => r.kind === '真实' && r.categoryId === cat.id && r.status === '进行中');
      const last = recalls.find(r => r.categoryId === cat.id && r.status === '已完成');
      return '<div class="kvR"><span><b>' + _qaEsc(cat.name) + '</b> <span style="color:var(--mut);font-size:11.5px">在售约 ' + cat.units + ' 份 · 真召回要花约 ' + _qaMoney(q.total) + '（退款 ' + _qaMoney(q.refund) + ' + 赔偿 ' + _qaMoney(q.comp) + '）' +
        (last ? ' · 上次' + last.kind + (last.kind === '演练' ? '评分 ' + last.score + ' 分' : '收回 ' + last.rate + '%' + (last.onTime ? '，按时收尾' : '，没赶上时限')) : '') + '</span></span>' +
        (busyDrill ? '<span style="color:#F5C86B;font-size:12px;font-weight:800">演练中</span>'
          : '<button class="actBtn" data-qa-act="drill" data-qa-id="' + cat.id + '">召回演练 · ' + _qaMoney(cat.drillCost) + ' / ' + cat.drillDays + ' 天</button>') +
        (busyReal ? '<span style="color:#FF9D9D;font-size:12px;font-weight:800;margin-left:8px">召回中</span>'
          : '<button class="actBtn red" data-qa-act="recall" data-qa-id="' + cat.id + '" style="margin-left:8px">发起召回</button>') +
        '</div>';
    }).join('') + '</div>';
  el.innerHTML = html;
  const ask = text => { try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text); } catch (e) {} return true; };
  el.querySelectorAll('[data-qa-act]').forEach(btn => btn.addEventListener('click', () => {
    const act = btn.dataset.qaAct, id = btn.dataset.qaId;
    if (act === 'cert') qaAdvanceCert(id);
    else if (act === 'surv') qaStartSurveillance(id);
    else if (act === 'fly') qaFlyInspect(id);
    else if (act === 'patrol') qaRunPatrol();
    else if (act === 'fix') qaFixIssue(id);
    else if (act === 'recheck') qaRecheckIssue(id);
    else if (act === 'drill') qaStartRecallDrill(id);
    else if (act === 'recall') {
      const q = qaRecallQuote(id);
      if (q && !ask('真要召回' + q.name + '？' + q.units + ' 份全部下架，退款 ' + _qaMoney(q.refund) + '、赔偿 ' + _qaMoney(q.comp) + '、物流 ' + _qaMoney(q.logistics) + '，一共 ' + _qaMoney(q.total) + ' 当场付出去，口碑还会掉分。')) return;
      qaStartRecall(id);
    }
    renderFoodSafety(el, B, dept);
  }));
}
