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
