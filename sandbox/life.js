/* ================= 员工自主生活与企业生态 · 三层架构 =================
 * 第一层：个体状态系统（性格/能力/精力/情绪/目标/关系/记忆）
 * 第二层：自主行为决策引擎（感知问题 → 判断优先级 → 制定计划 → 执行 → 评估）
 * 第三层：企业世界模拟（部门协作/门店运营/人员流动/组织变化/企业事件）
 * 技术路线：本地规则引擎 + Utility AI + GOAP-lite 任务规划 + 行为状态机 + 事件总线 + 关系图谱 + 记忆系统。
 * 不调用大模型做逐人决策：普通员工走本地规则引擎，高级管理者走更复杂的决策链；
 * llmNarrate() 是预留的 LLM 叙事接口（重要管理者的复杂决策、报告、事件叙述），原型内用模板生成，迁入本体时再接模型。
 */
/* LIFE 已迁入 GAME.state.eco（store.js 代理，初始值见 store.js） */
const PERSONA_TAGS = ['稳重务实', '雷厉风行', '细致谨慎', '开朗外向', '创新进取', '温和耐心', '目标导向', '风险厌恶', '乐于助人', '竞争心强'];
const EDU_LV = ['大专', '本科', '本科', '本科', '硕士', 'MBA'];
const EDU_SCHOOL = ['中山大学', '华南理工大学', '暨南大学', '广东外语外贸大学', '华南师范大学', '深圳大学', '广州大学', '广东工业大学', '厦门大学', '武汉大学'];
const EDU_MAJOR = ['工商管理', '市场营销', '财务管理', '人力资源', '物流管理', '食品科学与工程', '计算机科学与技术', '旅游管理', '会计学', '电子商务'];
const GOALS = ['一年内晋升一级', '成为区域负责人', '月薪突破 ¥20,000', '考取高级职业证书', '带出一支金牌团队', '工作与生活平衡', '主导一个跨部门项目', '成为公司技术专家'];
const FAMILY_ST = ['单身 · 租房', '单身 · 有房', '已婚 · 租房', '已婚 · 有房贷', '已婚有孩 · 房贷', '已婚有孩 · 二胎', '单亲 · 抚养一孩'];
function _lr(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function enrichEMP() {
  seedTalent();
  const r = _lr(4242);
  EMP.forEach(e => {
    if (e.persona) return;
    const lvl = e.level;
    const tagA = PERSONA_TAGS[Math.floor(r() * PERSONA_TAGS.length)];
    let tagB = PERSONA_TAGS[Math.floor(r() * PERSONA_TAGS.length)];
    if (tagB === tagA) tagB = PERSONA_TAGS[(PERSONA_TAGS.indexOf(tagA) + 3) % PERSONA_TAGS.length];
    e.persona = { tags: [tagA, tagB], extra: Math.round(40 + r() * 55), con: Math.round(45 + r() * 50), agree: Math.round(40 + r() * 55), stable: Math.round(40 + r() * 55), open: Math.round(40 + r() * 55) };
    e.edu = { lv: lvl === '总监' || lvl === '副总监' ? EDU_LV[3 + Math.floor(r() * 3)] : EDU_LV[Math.floor(r() * 4)], school: EDU_SCHOOL[Math.floor(r() * EDU_SCHOOL.length)], major: EDU_MAJOR[Math.floor(r() * EDU_MAJOR.length)] };
    const prev = ['海底捞', '西贝', '老乡鸡', '太二酸菜鱼', '喜茶', '瑞幸', '九毛九', '真功夫', '味千拉面', '永和大王'][Math.floor(r() * 10)];
    e.career = [{ co: prev, role: e.pos, yrs: Math.max(1, e.yrs - 1) }, { co: (typeof COMPANY !== 'undefined' ? COMPANY : '行无疆餐饮管理有限公司'), role: e.pos, yrs: Math.max(1, Math.min(e.yrs, Math.floor((gDay - e.joinDay) / 365))) }];
    e.goal = GOALS[Math.floor(r() * GOALS.length)];
    e.plan = { target: lvl === '总监' ? '进入核心管理层' : lvl === '副总监' ? '晋升总监' : lvl === '经理' ? '晋升副总监' : lvl === '主管' ? '晋升经理' : '晋升主管', eta: (2 + Math.floor(r() * 16)) + ' 个月' };
    e.mood = Math.round(55 + r() * 35); e.stress = Math.round(25 + r() * 40); e.energy = Math.round(60 + r() * 35);
    e.satisfaction = Math.round(55 + r() * 35);
    e.reputation = Math.round(55 + e.ability * 0.35 + r() * 10);
    e.family = FAMILY_ST[Math.floor(r() * FAMILY_ST.length)];
    const rent = e.family.includes('房贷') ? 6200 : e.family.includes('租房') ? 2800 : 0;
    e.spend = { rent, living: Math.round(e.salary * 0.28), transport: 420, other: Math.round(e.salary * 0.08) };
    e.deposit = Math.round(e.salary * (3 + r() * 8) / 100) * 100;
    e.memory = [];
    e.state = '工作中';
    e.trainDue = 0; e.leaveDays = 0;
    e.rels = [];
  });
  // 关系图谱：上下级 / 同事 / 好友 / 师徒 / 竞争 / 矛盾（稀疏生成，每人 3–6 条）
  const byId = {};
  EMP.forEach(e => byId[e.id] = e);
  EMP.forEach(e => {
    const r = _lr(e.id * 97 + 11);
    const add = (oid, type, score) => { if (oid === e.id) return; if (e.rels.some(x => x.id === oid && x.type === type)) return; e.rels.push({ id: oid, type, score }); };
    const lead = EMP.find(x => x.dept === e.dept && x.level === '总监');
    if (lead && lead.id !== e.id) add(lead.id, '上下级', 55 + Math.floor(r() * 35));
    const mates = EMP.filter(x => x.dept === e.dept && x.id !== e.id);
    mates.sort(() => r() - .5).slice(0, 2).forEach(m => add(m.id, '同事', 50 + Math.floor(r() * 40)));
    const cross = EMP.filter(x => x.dept !== e.dept);
    const fr = cross[Math.floor(r() * cross.length)]; if (fr) add(fr.id, '好友', 60 + Math.floor(r() * 35));
    if (e.level === '初级' || e.level === '中级') { const senior = mates.filter(m => ['高级', '资深', '主管', '经理'].includes(m.level)).sort((a, b) => b.ability - a.ability)[0]; if (senior) add(senior.id, '师徒', 65 + Math.floor(r() * 30)); }
    if (['主管', '经理', '高级', '资深'].includes(e.level)) { const peer = mates.filter(m => m.level === e.level && m.id !== e.id)[0]; if (peer) add(peer.id, '竞争', 45 + Math.floor(r() * 30)); }
    if (r() < 0.06) { const c = mates[Math.floor(r() * mates.length)]; if (c) add(c.id, '矛盾', 22 + Math.floor(r() * 18)); }
  });
  DEPTS.forEach(d => d._x = null);
}
function empName(id) { const e = EMP.find(x => x.id === id); return e ? e.name : '—'; }
function relScore(a, b) { const e = EMP.find(x => x.id === a); const r = e && e.rels.find(x => x.id === b); return r ? r.score : null; }
function bumpRel(a, b, d) {
  [a, b].forEach(x => { const e = EMP.find(y => y.id === x); if (!e) return; const o = x === a ? b : a; const rel = e.rels.find(y => y.id === o); if (rel) rel.score = Math.max(5, Math.min(98, rel.score + d)); });
}
function feedAdd(dept, actor, text, kind) {
  const hh = String(Math.floor(gMin / 60)).padStart(2, '0'), mm = String(Math.floor(gMin % 60)).padStart(2, '0');
  LIFE.feed.unshift({ day: gDay, time: hh + ':' + mm, dept, actor, text, kind: kind || '经营' });
  if (LIFE.feed.length > 40) LIFE.feed.length = 40;
}
function memAdd(e, text, kind) { e.memory.unshift({ day: gDay, text, kind: kind || '工作' }); if (e.memory.length > 8) e.memory.length = 8; }
function computeIntent(e) {
  const payBelow = e.salary < _parseBand(((DEPT_POS[e.dept] || []).find(p => p[0] === e.slot) || [0, 0, 0, '¥7–9k'])[3])[0] * 1.1;
  return Math.max(0, Math.min(100, Math.round((100 - e.satisfaction) * 0.9 + e.stress * 0.5 + (payBelow ? 15 : 0) - e.reputation * 0.1 - (e.potential === '高' ? 10 : 0))));
}
/* ---- LLM 叙事预留接口：重要管理者的复杂决策/报告/事件叙述，未来接模型；原型内模板生成 ---- */
function llmNarrate(kind, ctx) {
  if (kind === 'diag') return '诊断：' + ctx.store + ' 近 3 日营收 −' + ctx.pct + '%。客流 −' + Math.round(ctx.pct * 0.6) + '%（商圈活动分流），排班缺口 ' + ctx.gap + ' 人次，出餐超时率 +' + Math.round(ctx.pct * 0.4) + 'pt。建议：调整午市排班、增加外卖接单人力、推出午市套餐引流，预计 7 天内恢复。';
  if (kind === 'report') return ctx.actor + ' 提交「' + ctx.title + '」，结论已同步至 ' + ctx.dept + '，待审批后执行。';
  return ctx.text || '';
}
/* ---- 第二层：自主行为决策引擎（Utility AI + GOAP-lite） ---- */
function senseStoreDecline() {
  if (LIFE.trend) return LIFE.trend;
  const stores = BIZ.storesX || [];
  if (!stores.length) return null;
  const s = stores[(gDay * 7 + 3) % stores.length];
  LIFE.trend = { store: s, pct: 15 + (gDay % 7), days: 0, handled: false };
  return LIFE.trend;
}
function regionalMgrFor(store) {
  const mgrs = EMP.filter(e => e.dept === 'ops' && /区域经理/.test(e.slot));
  if (!mgrs.length) return EMP.find(e => e.dept === 'ops' && e.level === '总监');
  return mgrs[(store.id || 1) % mgrs.length];
}
function decideAndAct(mgr, problem) {
  const ab = mgr.ability;
  const plan = { id: ++LIFE.planSeq, owner: mgr.id, store: problem.store.name, pct: problem.pct, steps: [], ix: 0, status: '进行中', kind: ab >= 85 ? 'A' : ab >= 70 ? 'B' : 'C', created: gDay };
  if (ab >= 85) {
    plan.steps = ['查看门店经营数据', '分析下滑原因（客流/竞品/排班）', '联系门店店长核对现场', '安排区域巡店', '提交经营改善方案', '向上级汇报'];
    plan.diag = llmNarrate('diag', { store: problem.store.name, pct: problem.pct, gap: 2 });
  } else if (ab >= 70) {
    plan.steps = ['联系门店店长了解情况', '收集门店经营数据', '向上级寻求指导', '按指导执行改善'];
  } else {
    plan.steps = ['记录问题（未深入调查）'];
    plan.delay = 2;
  }
  LIFE.plans.unshift(plan);
  mgr.state = '处理问题';
  memAdd(mgr, '发现 ' + problem.store.name + ' 营收连续 3 天下滑 ' + problem.pct + '%，启动处理', '决策');
  feedAdd('运营管理中心', mgr.name, '发现 ' + problem.store.name + ' 营收连续 3 天下滑 ' + problem.pct + '%，' + (ab >= 85 ? '已启动诊断并制定改善方案' : ab >= 70 ? '已联系店长并收集数据，将向上级请示' : '已记录问题，正在跟进'), '经营');
  return plan;
}
function advancePlans() {
  LIFE.plans.filter(p => p.status === '进行中').forEach(p => {
    const owner = EMP.find(e => e.id === p.owner);
    if (p.kind === 'C') {
      if (p.ix < p.steps.length) { p.ix++; return; }
      if (gDay - p.created < (p.delay || 2)) return;
      p.status = '已升级';
      const lead = EMP.find(e => e.dept === 'ops' && e.level === '总监');
      feedAdd('运营管理中心', owner ? owner.name : '区域经理', p.store + ' 营收下滑未及时查明原因，已升级至 ' + (lead ? lead.name : '运营总监') + ' 接手', '预警');
      if (lead) { const np = decideAndAct(lead, { store: { name: p.store }, pct: p.pct }); np.title = '接手处理 ' + p.store + ' 营收下滑'; }
      const st = (BIZ.storesX || []).find(s => s.name === p.store); if (st) st.health = Math.max(40, (st.health || 80) - 3);
      return;
    }
    if (p.ix < p.steps.length) {
      p.ix++;
      if (p.ix >= p.steps.length) {
        p.status = '已完成';
        const st = (BIZ.storesX || []).find(s => s.name === p.store);
        if (p.kind === 'A') {
          if (st) st.health = Math.min(99, (st.health || 80) + 5);
          feedAdd('运营管理中心', owner ? owner.name : '', p.store + ' 经营改善方案已提交：' + (p.diag || ''), '决策');
          if (typeof seedCross === 'function') { seedCross(); XTASK.unshift({ name: '执行「' + p.store + '」经营改善方案', dept: '运营管理中心', owner: owner ? owner.name : '', due: gDay + 7, pr: 0 }); }
          if (owner) { owner.reputation = Math.min(99, owner.reputation + 3); memAdd(owner, '主导 ' + p.store + ' 营收下滑诊断，方案获通过', '成就'); }
        } else if (p.kind === 'B') {
          if (st) st.health = Math.min(99, (st.health || 80) + 2);
          feedAdd('运营管理中心', owner ? owner.name : '', p.store + ' 已按上级指导完成改善，营收开始企稳', '经营');
          if (owner) { owner.reputation = Math.min(99, owner.reputation + 1); memAdd(owner, '在上级指导下完成 ' + p.store + ' 改善', '成长'); }
        }
        if (owner) owner.state = '工作中';
        LIFE.trend = null;
      }
    }
  });
}
/* ---- 第三层：企业世界模拟（生活/关系/事件） ---- */
function lifeAttrition() {
  enrichEMP();
  const cands = EMP.map(e => ({ e, intent: computeIntent(e) })).filter(x => x.intent >= 75).sort((a, b) => b.intent - a.intent).slice(0, 2);
  cands.forEach(({ e, intent }) => {
    feedAdd(deptById(e.dept).name, e.name, '因职业发展与薪酬提出离职（离职意愿 ' + intent + '%），人事已启动交接', '人事');
    empLeave(e, '因职业发展与薪酬提出离职');
  });
}
function lifeDayTick() {
  enrichEMP();
  // 1) 生活模拟：精力/压力/情绪/满意度每日演化
  EMP.forEach(e => {
    const over = e.workload > 115;
    e.energy = Math.max(15, Math.min(100, e.energy + 22 - (e.workload - 80) * 0.22 - (e.stress > 70 ? 6 : 0)));
    e.stress = Math.max(5, Math.min(98, e.stress + (e.workload - 100) * 0.18 + (over ? 4 : 0) - (e.leaveDays > 0 ? 12 : 0)));
    const payOk = e.salary >= _parseBand(((DEPT_POS[e.dept] || []).find(p => p[0] === e.slot) || [0, 0, 0, '¥7–9k'])[3])[0] * 1.15;
    const target = 70 + (payOk ? 6 : -8) + (e.workload > 115 ? -12 : e.workload < 95 ? 3 : 0) + (e.potential === '高' ? 4 : 0) + (e.reputation > 80 ? 4 : 0) - (e.stress > 75 ? 8 : 0);
    e.satisfaction = Math.max(15, Math.min(98, Math.round(e.satisfaction * 0.7 + target * 0.3)));
    e.mood = Math.max(10, Math.min(98, Math.round(e.mood * 0.75 + (e.satisfaction - e.stress * 0.4) * 0.25)));
    if (e.leaveDays > 0) { e.leaveDays--; if (e.leaveDays === 0) { e.state = '工作中'; } }
    if (e.energy < 25 && e.leaveDays === 0 && e.state !== '休假中') { e.leaveDays = 1; e.state = '休假中'; e.energy = 55; feedAdd(deptById(e.dept).name, e.name, '因连续高强度工作精力透支，申请 1 天调休', '生活'); }
    /* 培训完成改由 SIM 的 training-done 事件处理（安排培训时排入 3 天后），此处不再重复结算 */
  });
  // 2) 发薪日（每月第 1 天）：薪资到账、扣消费
  if ((gDay - 1) % 30 === 0 && LIFE.lastPayDay !== gDay) {
    LIFE.lastPayDay = gDay;
    EMP.forEach(e => { const spend = e.spend.rent + e.spend.living + e.spend.transport + e.spend.other; const net = (typeof SIM !== 'undefined' && typeof SIM.calcEmpBenefits === 'function') ? SIM.calcEmpBenefits(e).netPay : e.salary; e.deposit += net - spend; if (e.deposit < 0) { e.stress = Math.min(98, e.stress + 8); e.satisfaction = Math.max(15, e.satisfaction - 4); } });
    if (typeof SIM !== 'undefined' && typeof SIM.calcPayrollSummary === 'function') {
      const ps = SIM.calcPayrollSummary();
      feedAdd('财务管理中心', '财务总监', '本月薪酬及五险一金已核算：实发 ' + fmt(ps.netPay) + '（代扣 ' + fmt(ps.empDeduct) + ' · 企业承担 ' + fmt(ps.corpExtra) + '）', '财务');
    } else {
      feedAdd('财务管理中心', '财务总监', '本月薪资已发放：总部 ' + EMP.length + ' 人，合计 ' + fmt(EMP.reduce((n, e) => n + e.salary, 0)), '财务');
    }
  }
  // 3) 休假安排：每天 1–2 人休年假
  const onLeave = EMP.filter(e => e.state === '休假中').length;
  if (onLeave < 3) { const c = EMP.filter(e => e.leaveDays === 0 && e.state === '工作中' && e.workload < 105); if (c.length) { const e = c[(gDay * 13) % c.length]; e.leaveDays = 1; e.state = '休假中'; feedAdd(deptById(e.dept).name, e.name, '今日休年假 1 天，工作已交接给同事', '生活'); } }
  // 4) 关系演化：师徒帮带、好友互助、矛盾摩擦
  const r = _lr(gDay * 31 + 7);
  const mentors = EMP.filter(e => e.rels.some(x => x.type === '师徒' && x.score >= 70));
  if (mentors.length && r() < 0.7) { const m = mentors[Math.floor(r() * mentors.length)]; const rel = m.rels.find(x => x.type === '师徒'); const stu = EMP.find(x => x.id === rel.id); if (stu) { stu.ability = Math.min(98, stu.ability + 1); bumpRel(m.id, stu.id, 3); memAdd(stu, '得到 ' + m.name + ' 的指导，技能提升', '成长'); feedAdd(deptById(m.dept).name, m.name, '主动指导新人 ' + stu.name + '，' + stu.pos + '技能 +1', '关系'); } }
  const conflicts = EMP.filter(e => e.rels.some(x => x.type === '矛盾' && x.score < 40));
  if (conflicts.length && r() < 0.4) { const e = conflicts[Math.floor(r() * conflicts.length)]; const rel = e.rels.find(x => x.type === '矛盾'); const o = EMP.find(x => x.id === rel.id); if (o) { e.mood = Math.max(10, e.mood - 8); o.mood = Math.max(10, o.mood - 8); e.stress = Math.min(98, e.stress + 6); bumpRel(e.id, o.id, -4); feedAdd(deptById(e.dept).name, e.name, '与同事 ' + o.name + ' 在' + (e.dept === o.dept ? '工作安排' : '跨部门协作') + '上产生分歧，沟通出现延误', '关系'); } }
  /* 晋升考察改由 SIM.deptTick 的人力规则每天扫描（30 天去重），此处退役 */
  // 5) 业务感知：门店营收下滑 → 区域经理自主决策
  const trend = senseStoreDecline();
  if (trend && !trend.handled) {
    trend.days++;
    if (trend.days >= 3) {
      trend.handled = true;
      const mgr = regionalMgrFor(trend.store);
      if (mgr) decideAndAct(mgr, trend);
    }
  }
  advancePlans();
  // 6) 部门关系影响经营：供应链与运营协作差 → 供应确认变慢（作用于扩张计划，见 stageFactor）
}
function lifeTick() {
  if (gDay === LIFE.lastDay) return;
  LIFE.lastDay = gDay;
  lifeDayTick();
}
/* ================= 企业生态 tab ================= */
function renderEco(B) {
  enrichEMP();
  seedCross();
  const active = LIFE.plans.filter(p => p.status === '进行中' || p.status === '已升级');
  const onLeave = EMP.filter(e => e.state === '休假中' || e.state === '病假中');
  const overtime = EMP.filter(e => e.workload > 115);
  const intentTop = EMP.map(e => ({ e, intent: computeIntent(e) })).sort((a, b) => b.intent - a.intent).slice(0, 3);
  const nextPay = 30 - ((gDay - 1) % 30);
  B.innerHTML =
    '<div class="kpiRow">' + [['自主行动进行中', active.length + '<small> 项</small>', '管理人员主动发现并处理问题'], ['今日休假', onLeave.length + '<small> 人</small>', '年假与调休 · 工作已交接'], ['今晚加班', overtime.length + '<small> 人</small>', '负荷 >115% · 压力与流失风险上升'], ['下次发薪', nextPay + '<small> 天后</small>', '每月 1 日发放 · 扣消费后入账'], ['离职意愿最高', intentTop[0] ? intentTop[0].e.name + ' ' + intentTop[0].intent + '<small> %</small>' : '—', '满意度低 + 压力高 + 薪酬偏低'], ['企业动态', LIFE.feed.length + '<small> 条</small>', '公司内部最新动向']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v" style="font-size:19px">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.2fr 1fr"><div class="miniCard glass"><h4>企业实时动态</h4>' + (LIFE.feed.length ? LIFE.feed.slice(0, 12).map(f => '<div class="kvR" style="align-items:flex-start"><span style="white-space:nowrap">' + f.time + ' · ' + fmtDate(f.day) + '<br><b style="color:#fff">' + f.dept + '</b></span><span style="text-align:left;flex:1"><b style="color:#fff">' + f.actor + '</b> ' + f.text + '</span><span class="pill">' + f.kind + '</span></div>').join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">暂无动态。明天开始，这里会记录公司里每天发生的事。</div>') + '</div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>自主行动进行中</h4>' + (active.length ? active.slice(0, 4).map(p => { const o = EMP.find(e => e.id === p.owner); return '<div style="margin-bottom:10px"><div style="font-size:12.5px;font-weight:800;color:#EAF2FB">' + (p.title || ('处理 ' + p.store + ' 营收下滑')) + ' <span class="pill ' + (p.kind === 'A' ? '' : p.kind === 'B' ? 'mid' : 'warn') + '">' + (p.kind === 'A' ? '资深经理' : p.kind === 'B' ? '新晋经理' : '能力待提升') + '</span></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin:3px 0">负责人 ' + (o ? o.name : '—') + ' · ' + p.ix + '/' + p.steps.length + ' 步</div>' + p.steps.map((s, i) => '<div style="font-size:12px;color:' + (i < p.ix ? '#7BC98F' : '#EAF2FB') + ';font-weight:700">' + (i < p.ix ? '✔ ' : '○ ') + s + '</div>').join('') + '</div>'; }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">暂无进行中的自主行动。门店出现连续下滑时，区域经理会自主启动处理。</div>') + '</div>' +
    '<div class="miniCard glass"><h4>今日生活</h4><div class="kvR"><span>休假中</span><b>' + (onLeave.map(e => e.name).join('、') || '无') + '</b></div><div class="kvR"><span>加班（负荷>115%）</span><b>' + overtime.length + ' 人</b></div><div class="kvR"><span>离职意愿前 3</span><b>' + intentTop.map(x => x.e.name + ' ' + x.intent + '%').join(' · ') + '</b></div><div class="kvR"><span>在训员工</span><b>' + EMP.filter(e => e.trainDue > 0).length + ' 人</b></div><div style="display:flex;gap:8px;margin-top:8px"><select id="trSel" style="flex:1;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:7px;font:inherit;font-size:12.5px">' + EMP.filter(e => e.potential === '高' || e.potential === '中').slice(0, 30).map(e => '<option value="' + e.id + '">' + e.name + ' · ' + deptById(e.dept).name + '</option>').join('') + '</select><button class="actBtn" id="trBtn">安排培训（3 天）</button></div><div id="trMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div></div></div>' +
    '<div class="miniCard glass"><h4>关系网络 · 选一位员工，看看他和谁走得近、和谁有摩擦</h4><div style="display:flex;gap:8px;margin-bottom:10px"><select id="relSel" style="flex:1;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px;font:inherit;font-size:12.5px">' + EMP.filter(e => e.level === '总监' || e.level === '副总监' || e.level === '经理').slice(0, 40).map(e => '<option value="' + e.id + '">' + e.name + ' · ' + deptById(e.dept).name + ' ' + e.pos + '</option>').join('') + '</select></div><div id="relBox"></div>' +
    '<div style="margin-top:10px;font-size:12px;color:var(--mut);font-weight:700">部门关系最紧张的三对（影响跨部门合作效率）：</div>' + DEPTS.map(d => DEPTS.filter(o => o.id !== d.id).map(o => [d, o, collabScore(d.id, o.id)])).flat().filter((v, i, a) => a.findIndex(x => (x[0].id === v[1].id && x[1].id === v[0].id)) < i).sort((a, b) => a[2] - b[2]).slice(0, 3).map(x => '<div class="kvR"><span>' + x[0].name + ' × ' + x[1].name + '</span><b style="color:#F5C86B">' + x[2] + ' 分 · 协作偏慢</b></div>').join('') + '</div>';
  const showRel = id => {
    const e = EMP.find(x => x.id === +id); if (!e) return;
    const REL_FX = { '上下级': '信任 · 服从 · 管理能力', '同事': '协作效率 · 工作氛围', '好友': '信息交流 · 相互帮助', '竞争': '晋升竞争 · 绩效竞争', '师徒': '培训 · 技能传承', '矛盾': '沟通障碍 · 团队冲突' };
    $('#relBox').innerHTML = '<div style="font-size:12.5px;font-weight:800;color:#FFF3D6;margin-bottom:6px">' + e.name + ' · ' + e.pos + ' · 性格：' + e.persona.tags.join('、') + '</div>' + (e.rels.length ? e.rels.map(r => { const o = EMP.find(x => x.id === r.id); return '<div class="kvR"><span>' + (o ? o.name : '—') + ' · ' + r.type + '</span><span style="color:var(--mut);font-size:11.5px">' + REL_FX[r.type] + '</span><b style="color:' + (r.score >= 70 ? '#7BC98F' : r.score >= 50 ? '#F5C86B' : '#FF9D9D') + '">' + r.score + ' 分</b></div>'; }).join('') : '<div style="font-size:12.5px;color:var(--mut)">暂无关系记录。</div>') + '<div style="margin-top:8px"><button class="actBtn" id="profBtn">查看 ' + e.name + ' 的完整人物档案 →</button></div>';
    $('#profBtn').addEventListener('click', () => openProfile(e.id));
  };
  $('#relSel').addEventListener('change', () => showRel($('#relSel').value));
  showRel($('#relSel').value);
  $('#trBtn').addEventListener('click', () => { const e = EMP.find(x => x.id === +$('#trSel').value); if (!e) return; e.trainDue = gDay + 3; e.trainCourse = '专项技能提升'; e.state = '培训中'; if (typeof SIM !== 'undefined' && SIM.schedule) SIM.schedule({ day: gDay + 3, min: 9 * 60, kind: 'training-done', payload: { empId: e.id }, label: '培训完成：' + e.name }); $('#trMsg').textContent = '✔ 已安排 ' + e.name + ' 参加培训，3 天后完成，能力 +2、满意度 +3。'; });
}
/* ================= 员工完整人物档案 ================= */
function openProfile(id) {
  enrichEMP();
  const e = EMP.find(x => x.id === id); if (!e) return;
  const d = deptById(e.dept);
  const intent = computeIntent(e);
  const spend = e.spend;
  const meter = (label, v0, color) => { const v = Math.round(v0); return '<div style="margin-top:8px"><div style="display:flex;justify-content:space-between;font-size:12px;font-weight:700;color:var(--mut)"><span>' + label + '</span><b style="color:#fff">' + v + '</b></div><div class="bar2' + (color === 'blue' ? ' blue' : '') + '"><i style="width:' + v + '%;background:' + (color === 'red' ? '#FF9D5C' : color === 'green' ? '#53B7F5' : '#E8890C') + '"></i></div></div>'; };
  const B = $('#sheetBody');
  $('#sheetSub').textContent = '人才管理 · 员工档案 / ' + e.name;
  B.innerHTML = '<button class="actBtn blue" id="bkRoster" style="margin-bottom:10px">← 返回员工档案</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap"><div><div style="font-size:18px;font-weight:900;color:#FFF3D6">' + e.name + ' <span style="font-size:12px;color:var(--gold2)">· ' + d.name + ' · ' + e.pos + ' · ' + e.level + '</span></div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">性格：' + e.persona.tags.join('、') + ' · 职业声誉 ' + e.reputation + ' 分 · 当前状态：' + e.state + '</div></div><div style="margin-left:auto;text-align:right"><div style="font-size:12px;color:var(--mut);font-weight:700">能力 / 绩效</div><div style="font-size:22px;font-weight:900;color:#FFD98A">' + e.ability + ' <span style="font-size:13px;color:var(--mut)">/ ' + e.perf + '</span></div></div></div></div>' +
    '<div class="grid2"><div>' +
    '<div class="miniCard glass"><h4>性格五维</h4>' + [['外向', e.persona.extra], ['严谨', e.persona.con], ['亲和', e.persona.agree], ['情绪稳定', e.persona.stable], ['开放', e.persona.open]].map(x => '<div style="display:flex;gap:10px;align-items:center;margin-top:7px;font-size:12px;font-weight:700;color:var(--mut)"><span style="width:64px">' + x[0] + '</span><span class="bar2" style="flex:1"><i style="width:' + x[1] + '%"></i></span><b style="width:28px;text-align:right;color:#EAF2FB">' + x[1] + '</b></div>').join('') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">性格影响决策：严谨度高的人更倾向查清原因再行动；外向高的人更主动沟通；情绪稳定低的人在高压下更容易出问题。</div></div>' +
    '<div class="miniCard glass"><h4>学历与工作经历</h4><div class="kvR"><span>学历</span><b>' + e.edu.lv + ' · ' + e.edu.school + ' · ' + e.edu.major + '</b></div>' + e.career.map(c => '<div class="kvR"><span>' + c.co + '</span><b>' + c.role + ' · ' + c.yrs + ' 年</b></div>').join('') + '<div class="kvR"><span>入职本公司</span><b>' + Math.max(1, Math.round((gDay - e.joinDay) / 30)) + ' 个月前</b></div></div>' +
    '<div class="miniCard glass"><h4>个人目标与职业规划</h4><div class="kvR"><span>个人目标</span><b>' + e.goal + '</b></div><div class="kvR"><span>下一步</span><b>' + e.plan.target + ' · 预计 ' + e.plan.eta + '</b></div><div class="kvR"><span>潜力</span><b>' + e.potential + '</b></div></div>' +
    '<div class="miniCard glass"><h4>收入与消费（月）</h4><div class="kvR"><span>月薪</span><b>' + fmt(e.salary) + '</b></div><div class="kvR"><span>个人存款</span><b>' + fmt(e.deposit) + '</b></div><div class="kvR"><span>房租 / 房贷</span><b>' + fmt(spend.rent) + '</b></div><div class="kvR"><span>生活开销</span><b>' + fmt(spend.living) + '</b></div><div class="kvR"><span>交通及其他</span><b>' + fmt(spend.transport + spend.other) + '</b></div><div class="kvR"><span>月结余</span><b style="color:' + (e.salary - spend.rent - spend.living - spend.transport - spend.other >= 0 ? '#7BC98F' : '#FF9D9D') + '">' + fmt(e.salary - spend.rent - spend.living - spend.transport - spend.other) + '</b></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">每月 1 日发薪、扣消费后入账；存款为负会推高压力、拉低满意度。</div></div>' +
    '</div><div>' +
    '<div class="miniCard glass"><h4>情绪 · 压力 · 精力 · 满意度</h4>' + meter('情绪', e.mood, 'green') + meter('工作满意度', e.satisfaction, 'blue') + meter('身体精力', e.energy, '') + meter('工作压力', e.stress, 'red') + meter('离职意愿', intent, 'red') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">长期加班会耗尽精力、推高压力；压力超过 75 会拉低满意度，离职意愿超过 75% 就可能真的提出离职。</div></div>' +
    '<div class="miniCard glass"><h4>家庭与生活状态</h4><div class="kvR"><span>家庭</span><b>' + e.family + '</b></div><div class="kvR"><span>工作负荷</span><b>' + e.workload + '%</b></div><div class="kvR"><span>职业声誉</span><b>' + e.reputation + ' 分</b></div><div class="kvR"><span>技能</span><b>' + e.skills.join('、') + '</b></div></div>' +
    '<div class="miniCard glass"><h4>人际关系</h4>' + (e.rels.length ? e.rels.map(r => { const o = EMP.find(x => x.id === r.id); return '<div class="kvR"><span>' + (o ? o.name : '—') + ' · ' + r.type + '</span><b style="color:' + (r.score >= 70 ? '#7BC98F' : r.score >= 50 ? '#F5C86B' : '#FF9D9D') + '">' + r.score + ' 分</b></div>'; }).join('') : '<div style="font-size:12.5px;color:var(--mut)">暂无关系记录。</div>') + '</div>' +
    '<div class="miniCard glass"><h4>记忆 · 重要经历与历史决策</h4>' + (e.memory.length ? e.memory.map(m => '<div class="kvR"><span>' + fmtDate(m.day) + '</span><b>' + m.text + '</b></div>').join('') : '<div style="font-size:12.5px;color:var(--mut)">尚无记录。员工的重大决策、晋升、培训与冲突都会留在这里，影响他以后的判断。</div>') + '</div>' +
    '</div></div>';
  $('#bkRoster').addEventListener('click', () => renderSection('hr', '员工档案'));
}
