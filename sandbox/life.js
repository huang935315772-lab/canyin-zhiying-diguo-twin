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
function empWorkload(e) {
  var w = (e && typeof e.workload === 'number') ? e.workload : 0;
  try {
    if (e && typeof dishState === 'function' && typeof DISH_READY !== 'undefined' && DISH_READY) {
      var st = dishState();
      var inTeam = (st.team || []).some(function (t) { return t && (t.empId === e.id || t.id === e.id); });
      if (!inTeam && (st.borrowLog || []).length) inTeam = st.borrowLog.some(function (b) { return b && (b.empId === e.id || b.id === e.id) && !b.endedDay; });
      if (inTeam) w += 15;
    }
  } catch (err) {}
  return w;
}
function _lr(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
/* 性能（v2.7 O6a）：关系图谱已处理标记——按对象身份的 WeakSet + 建图时花名册
 * 总数。同一批活对象且总数不变时跳过重建；新入职（新对象）、离职/入职致总数
 * 变化、读档后对象换新时都重新建图。标记不写进员工对象、不进存档。等价性：
 * 建图用每人固定种子 RNG + add() 去重，重建结果与首次逐位一致。 */
var _lifeRelsDone = (typeof WeakSet !== 'undefined') ? new WeakSet() : null;
var _lifeRelsBuiltN = -1;
function enrichEMP() {
  seedTalent();
  const r = _lr(4242);
  EMP.forEach(e => {
    if (!e.persona) {
    const lvl = e.level;
    const tagA = PERSONA_TAGS[Math.floor(r() * PERSONA_TAGS.length)];
    let tagB = PERSONA_TAGS[Math.floor(r() * PERSONA_TAGS.length)];
    if (tagB === tagA) tagB = PERSONA_TAGS[(PERSONA_TAGS.indexOf(tagA) + 3) % PERSONA_TAGS.length];
    e.persona = { tags: [tagA, tagB], extra: Math.round(40 + r() * 55), con: Math.round(45 + r() * 50), agree: Math.round(40 + r() * 55), stable: Math.round(40 + r() * 55), open: Math.round(40 + r() * 55) };
    e.edu = { lv: lvl === '总监' || lvl === '副总监' || lvl === '办公室副主任' ? EDU_LV[3 + Math.floor(r() * 3)] : EDU_LV[Math.floor(r() * 4)], school: EDU_SCHOOL[Math.floor(r() * EDU_SCHOOL.length)], major: EDU_MAJOR[Math.floor(r() * EDU_MAJOR.length)] };
    const prev = ['海底捞', '西贝', '老乡鸡', '太二酸菜鱼', '喜茶', '瑞幸', '九毛九', '真功夫', '味千拉面', '永和大王'][Math.floor(r() * 10)];
    e.career = [{ co: prev, role: e.pos, yrs: Math.max(1, e.yrs - 1) }, { co: (typeof COMPANY !== 'undefined' ? COMPANY : '行无疆餐饮管理有限公司'), role: e.pos, yrs: Math.max(1, Math.min(e.yrs, Math.floor((gDay - e.joinDay) / 365))) }];
    e.goal = GOALS[Math.floor(r() * GOALS.length)];
    e.plan = { target: lvl === '总监' ? '进入核心管理层' : lvl === '副总监' ? '晋升总监' : lvl === '办公室副主任' ? '晋升董事会秘书' : lvl === '经理' ? '晋升副总监' : lvl === '主管' ? '晋升经理' : '晋升主管', eta: (2 + Math.floor(r() * 16)) + ' 个月' };
    e.mood = Math.round(55 + r() * 35); e.stress = Math.round(25 + r() * 40); e.energy = Math.round(60 + r() * 35);
    e.satisfaction = Math.round(55 + r() * 35);
    e.reputation = Math.round(55 + e.ability * 0.35 + r() * 10);
    e.family = FAMILY_ST[Math.floor(r() * FAMILY_ST.length)];
    const rent = e.family.includes('房贷') ? 6200 : e.family.includes('租房') ? 2800 : 0;
    e.spend = { rent, living: Math.round(e.salary * 0.28), transport: 420, other: Math.round(e.salary * 0.08) };
    e.deposit = Math.round(e.salary * (3 + r() * 8) / 100) * 100;
    e.memory = [
      { day: Math.max(1, e.joinDay), text: '离开' + prev + '，正式加入行无疆担任' + e.pos, kind: '履历' },
      { day: Math.max(1, gDay - 18 - (e.id % 40)), text: (e.ability >= 80 ? '牵头梳理部门日常标准流程，获团队认可' : '在门店高峰期支援一线，积累了不少实战经验'), kind: '工作' }
    ];
    e.state = '工作中';
    e.trainDue = 0; e.leaveDays = 0;
    e.rels = [];
    }
    /* v2.38：期望月薪/培训次数等职业字段，旧档没有就确定性补齐 */
    if (typeof careerEnsure === 'function') careerEnsure(e);
  });
  // 关系图谱：上下级 / 同事 / 好友 / 师徒 / 竞争 / 矛盾（稀疏生成，每人 3–6 条）
  const byId = {};
  EMP.forEach(e => byId[e.id] = e);
  EMP.forEach(e => {
    /* v2.7 O6a：已建图且花名册总数未变时跳过（重建与首次逐位一致，见文件头注释） */
    if (_lifeRelsDone && _lifeRelsDone.has(e) && _lifeRelsBuiltN === EMP.length) return;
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
    if (_lifeRelsDone) _lifeRelsDone.add(e);
  });
  _lifeRelsBuiltN = EMP.length;
  DEPTS.forEach(d => d._x = null);
}
function empName(id) { const e = EMP.find(x => x.id === id); return e ? e.name : '—'; }
function relScore(a, b) { const e = EMP.find(x => x.id === a); const r = e && e.rels.find(x => x.id === b); return r ? r.score : null; }
function bumpRel(a, b, d, map) {
  const get = id => (map && map[id]) || EMP.find(y => y.id === id);
  [a, b].forEach(x => { const e = get(x); if (!e || !e.rels) return; const o = x === a ? b : a; const rel = e.rels.find(y => y.id === o); if (rel) rel.score = Math.max(5, Math.min(98, rel.score + d)); });
}
function feedAdd(dept, actor, text, kind) {
  const hh = String(Math.floor(gMin / 60)).padStart(2, '0'), mm = String(Math.floor(gMin % 60)).padStart(2, '0');
  LIFE.feed.unshift({ day: gDay, time: hh + ':' + mm, dept, actor, text, kind: kind || '经营' });
  if (LIFE.feed.length > 40) LIFE.feed.length = 40;
}
function memAdd(e, text, kind) { e.memory.unshift({ day: gDay, text, kind: kind || '工作' }); if (e.memory.length > 8) e.memory.length = 8; }

function _empHasTag(e, t) { return e && e.persona && Array.isArray(e.persona.tags) && e.persona.tags.indexOf(t) >= 0; }
function _empTone(e) {
  if (_empHasTag(e, '雷厉风行') || _empHasTag(e, '目标导向')) return 'direct';
  if (_empHasTag(e, '细致谨慎') || _empHasTag(e, '稳重务实')) return 'careful';
  if (_empHasTag(e, '开朗外向') || _empHasTag(e, '乐于助人')) return 'warm';
  if (_empHasTag(e, '竞争心强') || _empHasTag(e, '创新进取')) return 'driven';
  return 'steady';
}
function _empLeaveText(e, reason) {
  const tone = _empTone(e);
  if (reason === 'overwork') {
    if (tone === 'direct') return '“连轴转好几天扛不住了，今天必须休一天回血，手头急事已转给同事盯。”';
    if (tone === 'careful') return '“把交接清单逐项核对完才敢请假，连续加班太透支了，今日调休一天。”';
    return '“最近精力实在见底了，申请调休一天喘口气，明天满血回来。”';
  }
  if (e.family && e.family.indexOf('有孩') >= 0) return '“家里孩子有点事需要照看，今天休年假一天，重要事项已托付同组同事。”';
  if (tone === 'warm') return '“今天休一天年假陪家人吃饭逛街，工作群有急事随时@我！”';
  if (tone === 'careful') return '“按计划休年假一天，本周进度表和对接人已发在部门群里。”';
  return '“今日休年假一天，手头工作已提前交接妥当。”';
}
function _empMentorText(m, stu) {
  const tone = _empTone(m);
  if (tone === 'direct') return '直接拉着 ' + stu.name + ' 跑了一遍实战现场，手把手指出关键卡点，' + stu.name + ' 很快开了窍';
  if (tone === 'careful') return '拿过往台账陪 ' + stu.name + ' 逐行复盘细节，帮他避开了好几个常见坑';
  if (tone === 'warm') return '午休时请 ' + stu.name + ' 喝了杯咖啡聊工作心得，帮他理顺了手头最头疼的难题';
  return '抽空带 ' + stu.name + ' 复盘最近的工作节奏，点拨了几招实用方法';
}
function _empConflictText(e, o) {
  const topics = ['排班与人手调配', '促销方案折扣力度', '物料验收标准', '跨部门响应节奏'];
  const topic = topics[(e.id + o.id + gDay) % topics.length];
  if (_empTone(e) === 'direct' || _empTone(o) === 'driven') return '和 ' + o.name + ' 在「' + topic + '」上各执一词，会议室里火药味有点重，一时没谈拢';
  return '和 ' + o.name + ' 对「' + topic + '」的理解不太一致，各自保留意见，推进节奏慢了下来';
}
function _empChatReply(e) {
  const intent = computeIntent(e);
  const p = e.persona || { extra: 60, con: 60, agree: 60, stable: 60, open: 60 };
  if (e.stress >= 75) {
    if (p.stable < 52) return '“说实话最近压力有点顶不住了（负荷 ' + empWorkload(e) + '%），晚上睡得不太踏实，很怕手头出纰漏。”';
    return '“最近连轴转负荷 ' + empWorkload(e) + '%，节奏确实偏紧，抽空休整一天应该就能缓过来。”';
  }
  if (e.deposit < 2000 || (e.family && e.family.indexOf('房贷') >= 0 && e.salary < 12000)) {
    return '“家里' + e.family + '开销不小，每月供完生活费结余有限，就盼着把业绩和' + e.goal + '做出来。”';
  }
  if (intent >= 60) return '“干了这么久，其实挺希望看到更明确的成长空间和回报，不然心里总有点动摇。”';
  if (p.open >= 80) return '“最近一直在琢磨怎么把新工具和门店流程结合起来，有机会的话很想多参加些跨部门新项目！”';
  if (p.con >= 80) return '“我习惯先把台账和风险点核对三遍再推进，最近节奏挺稳，' + (e.memory[0] ? '之前「' + e.memory[0].text + '」也让我收获很大。' : '每项指标都在按计划落。') + '”';
  if (p.agree >= 80) return '“团队里大家配合挺默契的，新人上手有卡点我都会搭把手，氛围好干活才顺。”';
  if (p.extra >= 78) return '“刚跟其他中心同事对完进展顺便聊了会儿，大家干劲都很足，下班准备约着去吃顿好的！”';
  return '“目前节奏挺顺的，一直盯着「' + e.goal + '」这个目标一步步往前赶。”';
}
function computeIntent(e) {
  const payBelow = e.salary < _parseBand(((DEPT_POS[e.dept] || []).find(p => p[0] === e.slot) || [0, 0, 0, '¥7–9k'])[3])[0] * 1.1;
  const p = e.persona || {};
  const traitAdj = (p.stable != null && p.stable < 50 ? 5 : 0) - ((p.con >= 80 && p.agree >= 75) ? 4 : 0) + ((p.open >= 82 && !e.trainDue && e.yrs >= 2) ? 2 : 0);
  const payGapAdd = (typeof careerIntentAdd === 'function') ? careerIntentAdd(e) : 0; /* v2.38：期望月薪差距拉开，意愿往上走（挖角/流失都读这里） */
  return Math.max(0, Math.min(100, Math.round((100 - e.satisfaction) * 0.9 + e.stress * 0.5 + (payBelow ? 15 : 0) + traitAdj + payGapAdd - e.reputation * 0.1 - (e.potential === '高' ? 10 : 0))));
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
  const plan = { id: ++LIFE.planSeq, owner: mgr.id, store: problem.store.name, storeId: (problem.store && problem.store.id != null) ? problem.store.id : null, pct: problem.pct, goalKind: problem.goalKind || null, goalScore: (typeof problem.score === 'number') ? problem.score : null, steps: [], ix: 0, status: '进行中', kind: ab >= 85 ? 'A' : ab >= 70 ? 'B' : 'C', created: gDay, _lastSeq: 0 };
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
  /* SIM V2 阶段 3：建计划发 emp.plan.created（Tier A，causeSeq 链起点）；emp3 未加载时跳过 */
  if (typeof emp3EmitPlanCreated === 'function') { try { emp3EmitPlanCreated(plan); } catch (e) {} }
  mgr.state = '处理问题';
  if (mgr.persona && mgr.persona.stable < 52) mgr.stress = Math.min(98, (mgr.stress || 40) + 5);
  memAdd(mgr, '发现 ' + problem.store.name + ' 营收连续 3 天下滑 ' + problem.pct + '%，启动处理', '决策');
  feedAdd('运营管理中心', mgr.name, '发现 ' + problem.store.name + ' 营收连续 3 天下滑 ' + problem.pct + '%，' + (ab >= 85 ? '已启动诊断并制定改善方案' : ab >= 70 ? '已联系店长并收集数据，将向上级请示' : '已记录问题，正在跟进'), '经营');
  return plan;
}
/* 健康写入收敛口径（SIM V2 阶段 3 §4.1）：优先走 GAME.mut.stores.setHealth
 *（发 store.health.drop 穿越事件），不可用时回退直接写（不改数值口径）。 */
function _lifeSetHealth(st, h) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.setHealth === 'function' && st && st.id != null) {
      if (GAME.mut.stores.setHealth(st.id, h)) return;
    }
  } catch (e) {}
  if (st) st.health = h;
}
function advancePlans() {
  LIFE.plans.filter(p => p.status === '进行中').forEach(p => {
    const owner = EMP.find(e => e.id === p.owner);
    /* 阶段 3：每执行一步发一个 emp.act（Tier A，causeSeq 链）；emp3 未加载时跳过 */
    const _emitStep = () => {
      if (typeof emp3EmitPlanStep === 'function') { try { emp3EmitPlanStep(p, p.steps[p.ix - 1]); } catch (e) {} }
    };
    if (p.kind === 'C') {
      if (p.ix < p.steps.length) { p.ix++; _emitStep(); return; }
      if (gDay - p.created < (p.delay || 2)) return;
      p.status = '已升级';
      if (typeof emp3EmitPlanEscalated === 'function') { try { emp3EmitPlanEscalated(p); } catch (e) {} }
      const lead = EMP.find(e => e.dept === 'ops' && e.level === '总监');
      feedAdd('运营管理中心', owner ? owner.name : '区域经理', p.store + ' 营收下滑未及时查明原因，已升级至 ' + (lead ? lead.name : '运营总监') + ' 接手', '预警');
      if (lead) { const np = decideAndAct(lead, { store: { name: p.store, id: (p.storeId != null ? p.storeId : undefined) }, pct: p.pct }); np.title = '接手处理 ' + p.store + ' 营收下滑'; }
      const st = (BIZ.storesX || []).find(s => s.name === p.store); if (st) _lifeSetHealth(st, Math.max(40, (st.health || 80) - 3));
      return;
    }
    if (p.ix < p.steps.length) {
      p.ix++;
      _emitStep();
      if (p.ix >= p.steps.length) {
        p.status = '已完成';
        const st = (BIZ.storesX || []).find(s => s.name === p.store);
        let _healthDelta = 0;
        if (p.kind === 'A') {
          const conExtra = (owner && owner.persona && owner.persona.con >= 78) ? 1 : 0;
          _healthDelta = 5 + conExtra;
          if (st) _lifeSetHealth(st, Math.min(99, (st.health || 80) + _healthDelta));
          feedAdd('运营管理中心', owner ? owner.name : '', p.store + ' 经营改善方案已提交：' + (p.diag || ''), '决策');
          if (typeof seedCross === 'function') { seedCross(); XTASK.unshift({ name: '执行「' + p.store + '」经营改善方案', dept: '运营管理中心', owner: owner ? owner.name : '', due: gDay + 7, pr: 0 }); }
          if (owner) { owner.reputation = Math.min(99, owner.reputation + 3); memAdd(owner, '主导 ' + p.store + ' 营收下滑诊断，方案获通过', '成就'); }
        } else if (p.kind === 'B') {
          _healthDelta = 2;
          if (st) _lifeSetHealth(st, Math.min(99, (st.health || 80) + _healthDelta));
          feedAdd('运营管理中心', owner ? owner.name : '', p.store + ' 已按上级指导完成改善，营收开始企稳', '经营');
          if (owner) { owner.reputation = Math.min(99, owner.reputation + 1); memAdd(owner, '在上级指导下完成 ' + p.store + ' 改善', '成长'); }
        }
        if (typeof emp3EmitPlanCompleted === 'function') { try { emp3EmitPlanCompleted(p, _healthDelta); } catch (e) {} }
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
  /* v3.06 总部办公环境只进满意度落点这一处（talent.js
   * hqOfficeSatView 防御式读数；总部没重新布置过恒为 0，
   * 开局与旧档逐位不变）。 */
  const hqOfficeAdj = (typeof hqOfficeSatView === 'function')
    ? hqOfficeSatView().adj : 0;
  // 1) 性格驱动的每日身心状态演化（五维人格底层持续作用）
  EMP.forEach(e => {
    const p = e.persona || { extra: 60, con: 60, agree: 60, stable: 60, open: 60 };
    /* v2.7 O6b：负荷每人每循环只算一次存局部变量复用（旧版同一循环内调 5 次，
     * 每次都走 dishState + 团队扫描；循环体内不改 workload 与研发组构成，结果逐位一致） */
    const wl = empWorkload(e);
    const over = wl > 115;
    const stableBonus = p.stable >= 78 ? -1.5 : p.stable < 52 ? 2.0 : 0;
    const conStress = (p.con >= 80 && over) ? 1.5 : 0;
    e.energy = Math.max(15, Math.min(100, e.energy + 22 - (wl - 80) * 0.22 - (e.stress > 70 ? 6 : 0)));
    e.stress = Math.max(5, Math.min(98, e.stress + (wl - 100) * 0.18 + (over ? 4 : 0) + stableBonus + conStress - (e.leaveDays > 0 ? 12 : 0)));
    const payOk = e.salary >= _parseBand(((DEPT_POS[e.dept] || []).find(p => p[0] === e.slot) || [0, 0, 0, '¥7–9k'])[3])[0] * 1.15;
    const payDrag = (typeof careerSatDrag === 'function') ? careerSatDrag(e) : 0; /* v2.38：期望月薪差距拉开，满意度往下走 */
    const target = 70 + (payOk ? 6 : -8) + (wl > 115 ? -12 : wl < 95 ? 3 : 0) + (e.potential === '高' ? 4 : 0) + (e.reputation > 80 ? 4 : 0) - (e.stress > 75 ? 8 : 0) + (p.agree >= 78 ? 2 : 0) - payDrag + hqOfficeAdj;
    e.satisfaction = Math.max(15, Math.min(98, Math.round(e.satisfaction * 0.7 + target * 0.3)));
    const moodSwing = p.stable < 52 && e.stress > 68 ? -2 : (p.extra >= 78 && e.stress < 50 ? 2 : 0);
    e.mood = Math.max(10, Math.min(98, Math.round(e.mood * 0.75 + (e.satisfaction - e.stress * 0.4) * 0.25 + moodSwing)));
    if (p.con >= 82 && !over && (gDay + e.id) % 15 === 0) e.reputation = Math.min(99, (e.reputation || 70) + 1);
    if (e.leaveDays > 0) { e.leaveDays--; if (e.leaveDays === 0) { e.state = '工作中'; } }
    if (e.energy < 25 && e.leaveDays === 0 && e.state !== '休假中') { e.leaveDays = 1; e.state = '休假中'; e.energy = 55; feedAdd(deptById(e.dept).name, e.name, _empLeaveText(e, 'overwork'), '生活'); }
    /* 培训完成改由 SIM 的 training-done 事件处理（安排培训时排入 3 天后），此处不再重复结算 */
  });
  // 2) 发薪日（每月第 1 天）：薪资到账、扣消费
  if ((gDay - 1) % 30 === 0 && LIFE.lastPayDay !== gDay) {
    LIFE.lastPayDay = gDay;
    /* 存款入账只读发薪单据实发（SIM.payrollNetFor：已发单据按人实发；单据体系在场
     * 但本月无已发单据/欠薪时为 0，不再按 calcEmpBenefits 自行推算，堵无中生有）。
     * 仅当 SIM 发薪单据体系完全不在场时才回退旧口径。 */
    EMP.forEach(e => { const spend = e.spend.rent + e.spend.living + e.spend.transport + e.spend.other; const slipNet = (typeof SIM !== 'undefined' && typeof SIM.payrollNetFor === 'function') ? SIM.payrollNetFor(e.id) : null; const net = slipNet != null ? slipNet : ((typeof SIM !== 'undefined' && typeof SIM.calcEmpBenefits === 'function') ? SIM.calcEmpBenefits(e).netPay : e.salary); e.deposit += net - spend; if (e.deposit < 0) { e.stress = Math.min(98, e.stress + 8); e.satisfaction = Math.max(15, e.satisfaction - 4); } });
    if (typeof SIM !== 'undefined' && typeof SIM.calcPayrollSummary === 'function') {
      const ps = SIM.calcPayrollSummary();
      feedAdd('财务管理中心', '财务总监', '本月薪酬及五险一金已核算：实发 ' + fmt(ps.netPay) + '（代扣 ' + fmt(ps.empDeduct) + ' · 企业承担 ' + fmt(ps.corpExtra) + '）', '财务');
    } else {
      feedAdd('财务管理中心', '财务总监', '本月薪资已发放：总部 ' + EMP.length + ' 人，合计 ' + fmt(EMP.reduce((n, e) => n + e.salary, 0)), '财务');
    }
  }
  // 3) 休假安排：每天 1–2 人休年假
  const onLeave = EMP.filter(e => e.state === '休假中').length;
  if (onLeave < 3) { const c = EMP.filter(e => e.leaveDays === 0 && e.state === '工作中' && empWorkload(e) < 105); if (c.length) { const e = c[(gDay * 13) % c.length]; e.leaveDays = 1; e.state = '休假中'; feedAdd(deptById(e.dept).name, e.name, _empLeaveText(e, 'annual'), '生活'); } }
  // 4) 性格驱动的社交与关系演化（O(1) 索引查表）
  const empById = {};
  for (let i = 0; i < EMP.length; i++) empById[EMP[i].id] = EMP[i];
  const r = _lr(gDay * 31 + 7);
  const mentors = EMP.filter(e => e.rels.some(x => x.type === '师徒' && x.score >= 70));
  if (mentors.length && r() < 0.7) {
    const m = mentors[Math.floor(r() * mentors.length)];
    const rel = m.rels.find(x => x.type === '师徒');
    const stu = rel && empById[rel.id];
    if (stu) {
      stu.ability = Math.min(98, stu.ability + 1);
      if (m.persona && m.persona.agree >= 75) stu.satisfaction = Math.min(98, (stu.satisfaction || 70) + 2);
      bumpRel(m.id, stu.id, 3, empById);
      memAdd(stu, '得到 ' + m.name + ' 的指导，实操更稳了', '成长');
      feedAdd(deptById(m.dept).name, m.name, _empMentorText(m, stu), '关系');
    }
  }
  const conflicts = EMP.filter(e => e.rels.some(x => x.type === '矛盾' && x.score < 40));
  if (conflicts.length && r() < 0.4) {
    const e = conflicts[Math.floor(r() * conflicts.length)];
    const rel = e.rels.find(x => x.type === '矛盾');
    const o = rel && empById[rel.id];
    if (o) {
      e.mood = Math.max(10, e.mood - 8); o.mood = Math.max(10, o.mood - 8);
      e.stress = Math.min(98, e.stress + 6);
      bumpRel(e.id, o.id, -4, empById);
      feedAdd(deptById(e.dept).name, e.name, _empConflictText(e, o), '关系');
    }
  }
  if (conflicts.length && r() < 0.3) {
    const c0 = conflicts[0];
    const cr = c0.rels.find(x => x.type === '矛盾');
    const o0 = cr && empById[cr.id];
    const peace = EMP.find(x => x.dept === c0.dept && x.id !== c0.id && x.persona && x.persona.agree >= 76);
    if (peace && o0) {
      bumpRel(c0.id, o0.id, 6, empById);
      c0.mood = Math.min(98, c0.mood + 4); o0.mood = Math.min(98, o0.mood + 4);
      feedAdd(deptById(peace.dept).name, peace.name, '主动约了 ' + c0.name + ' 和 ' + o0.name + ' 一起喝茶聊开，两人之前的隔阂缓和了不少', '关系');
    }
  }
  // 外向度高且关系较少的员工主动结识跨部门新朋友（上限 6 条关系）
  if (r() < 0.25) {
    const ext = EMP.filter(e => e.state === '工作中' && e.persona && e.persona.extra >= 80 && e.rels.length < 6);
    if (ext.length) {
      const a = ext[Math.floor(r() * ext.length)];
      const cand = EMP.filter(x => x.dept !== a.dept && x.id !== a.id && !a.rels.some(rl => rl.id === x.id));
      if (cand.length) {
        const b = cand[Math.floor(r() * cand.length)];
        a.rels.push({ id: b.id, type: '好友', score: 62 });
        if (b.rels.length < 6) b.rels.push({ id: a.id, type: '好友', score: 62 });
        feedAdd(deptById(a.dept).name, a.name, '在跨部门项目对接中与 ' + deptById(b.dept).name + ' 的 ' + b.name + ' 很投缘，成了熟络搭档', '关系');
      }
    }
  }
  // 4b) 日常职场人情味片段（朋友倾诉/请喝奶茶/相互打气，每天最多 1 条）
  if (r() < 0.55) {
    const friends = EMP.filter(x => x.state === '工作中' && x.rels.some(rl => rl.type === '好友'));
    if (friends.length) {
      const a = friends[Math.floor(r() * friends.length)];
      const fRel = a.rels.find(rl => rl.type === '好友');
      const b = fRel && EMP.find(y => y.id === fRel.id);
      if (b) {
        if (a.stress > 68) {
          a.stress = Math.max(10, a.stress - 5); a.mood = Math.min(98, a.mood + 6);
          feedAdd(deptById(a.dept).name, a.name, '下班和好友 ' + b.name + ' 约着吃了顿夜宵吐槽近况，心情松快了不少', '生活');
        } else if (a.deposit > a.salary * 2 && _empTone(a) === 'warm') {
          a.mood = Math.min(98, a.mood + 4); b.mood = Math.min(98, b.mood + 4);
          feedAdd(deptById(a.dept).name, a.name, '顺手请同组同事和 ' + b.name + ' 喝了下午茶，办公区气氛热闹了起来', '生活');
        } else {
          bumpRel(a.id, b.id, 2);
          feedAdd(deptById(a.dept).name, a.name, '和 ' + b.name + ' 聊起最近门店一线的新鲜事，顺手互相帮了个忙', '关系');
        }
      }
    }
  }
  /* 晋升考察改由 SIM.deptTick 的人力规则每天扫描（30 天去重），此处退役 */
  // 5) 业务感知：门店营收下滑 → 区域经理自主决策
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3TakeEscalation === 'function') {
    /* SIM V2 阶段 3：升级队列优先，其次真信号打分；senseStoreDecline 只留作
     * emp3 未加载时的回退（轮值挑店与 pct = 15 + (gDay%7) 不再是主路径）。 */
    var _esc = null;
    try { _esc = emp3PeekEscalation(); } catch (e) { _esc = null; }
    var _inFlight = {};
    try {
      for (var _pi = 0; _pi < LIFE.plans.length; _pi++) {
        var _pp = LIFE.plans[_pi];
        if (_pp.status === '进行中') { if (_pp.storeId != null) _inFlight[_pp.storeId] = true; _inFlight['name:' + _pp.store] = true; }
      }
    } catch (e) {}
    var _acted = false;
    if (_esc) {
      var _es = null;
      try {
        var _stores = (typeof SIM !== 'undefined' && SIM && SIM.data && typeof SIM.data.stores === 'function') ? SIM.data.stores() : (BIZ.storesX || []);
        for (var _si = 0; _si < _stores.length; _si++) { if (_stores[_si] && _stores[_si].id === _esc.storeId) { _es = _stores[_si]; break; } }
      } catch (e) {}
      if (_es && !_inFlight[_es.id] && !_inFlight['name:' + _es.name]) {
        try { emp3TakeEscalation(); } catch (e) {}
        var _mgr = regionalMgrFor(_es);
        var _pct = 0;
        try { if (typeof emp3RevPct === 'function') { var _p = emp3RevPct(_es.id); if (typeof _p === 'number') _pct = _p; } } catch (e) {}
        if (_mgr) { decideAndAct(_mgr, { store: _es, pct: _pct, goalKind: _esc.goalKind, score: _esc.score }); _acted = true; }
      }
    }
    if (!_acted) {
      var _tgt = null;
      try { if (typeof emp3PickRegionalTarget === 'function') _tgt = emp3PickRegionalTarget(_inFlight); } catch (e) {}
      if (_tgt && _tgt.store) {
        var _mgr2 = regionalMgrFor(_tgt.store);
        if (_mgr2) decideAndAct(_mgr2, { store: _tgt.store, pct: (_tgt.pct != null ? _tgt.pct : 0), goalKind: null, score: _tgt.score });
      }
    }
  } else {
    const trend = senseStoreDecline();
    if (trend && !trend.handled) {
      trend.days++;
      if (trend.days >= 3) {
        trend.handled = true;
        const mgr = regionalMgrFor(trend.store);
        if (mgr) decideAndAct(mgr, trend);
      }
    }
  }
  advancePlans();
  // 6) 部门关系影响经营：供应链与运营协作差 → 供应确认变慢（作用于扩张计划，见 stageFactor）
  // v1.6 沉浸感 #8/#2：日界扫描后读扫描结果入队（员工找老板三类、离职风险请示；去重在 immEnqueue，不改 life.js 扫描逻辑）
  try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY) { if (typeof immTalkScan === 'function') immTalkScan(gDay); if (typeof immAskScan === 'function') immAskScan(gDay); } } catch (e) {}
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
  const overtime = EMP.filter(e => empWorkload(e) > 115);
  const intentTop = EMP.map(e => ({ e, intent: computeIntent(e) })).sort((a, b) => b.intent - a.intent).slice(0, 3);
  const nextPay = 30 - ((gDay - 1) % 30);
  B.innerHTML =
    '<div class="kpiRow">' + [['自主行动进行中', active.length + '<small> 项</small>', '管理人员主动发现并处理问题'], ['今日休假', onLeave.length + '<small> 人</small>', '年假与调休 · 工作已交接'], ['今晚加班', overtime.length + '<small> 人</small>', '负荷 >115% · 压力与流失风险上升'], ['下次发薪', nextPay + '<small> 天后</small>', '每月 1 日发放 · 扣消费后入账'], ['离职意愿最高', intentTop[0] ? intentTop[0].e.name + ' ' + intentTop[0].intent + '<small> %</small>' : '—', '满意度低 + 压力高 + 薪酬偏低'], ['企业动态', LIFE.feed.length + '<small> 条</small>', '公司内部最新动向']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v" style="font-size:19px">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
    '<div class="grid2" style="grid-template-columns:1.2fr 1fr"><div class="miniCard glass"><h4>企业实时动态</h4>' + (LIFE.feed.length ? LIFE.feed.slice(0, 12).map(f => '<div class="kvR" style="align-items:flex-start"><span style="white-space:nowrap">' + f.time + ' · ' + fmtDate(f.day) + '<br><b style="color:#fff">' + f.dept + '</b></span><span style="text-align:left;flex:1"><b style="color:#fff">' + f.actor + '</b> ' + f.text + '</span><span class="pill">' + f.kind + '</span></div>').join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">暂无动态。明天开始，这里会记录公司里每天发生的事。</div>') + '</div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>自主行动进行中</h4>' + (active.length ? active.slice(0, 4).map(p => { const o = EMP.find(e => e.id === p.owner); return '<div style="margin-bottom:10px"><div style="font-size:12.5px;font-weight:800;color:#EAF2FB">' + (p.title || ('处理 ' + p.store + ' 营收下滑')) + ' <span class="pill ' + (p.kind === 'A' ? '' : p.kind === 'B' ? 'mid' : 'warn') + '">' + (p.kind === 'A' ? '资深经理' : p.kind === 'B' ? '新晋经理' : '能力待提升') + '</span></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin:3px 0">负责人 ' + (o ? o.name : '—') + ' · ' + p.ix + '/' + p.steps.length + ' 步</div>' + p.steps.map((s, i) => '<div style="font-size:12px;color:' + (i < p.ix ? '#7BC98F' : '#EAF2FB') + ';font-weight:700">' + (i < p.ix ? '✔ ' : '○ ') + s + '</div>').join('') + '</div>'; }).join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">暂无进行中的自主行动。门店出现连续下滑时，区域经理会自主启动处理。</div>') + '</div>' +
    '<div class="miniCard glass"><h4>今日生活</h4><div class="kvR"><span>休假中</span><b>' + (onLeave.map(e => e.name).join('、') || '无') + '</b></div><div class="kvR"><span>加班（负荷>115%）</span><b>' + overtime.length + ' 人</b></div><div class="kvR"><span>离职意愿前 3</span><b>' + intentTop.map(x => x.e.name + ' ' + x.intent + '%').join(' · ') + '</b></div><div class="kvR"><span>在训员工</span><b>' + EMP.filter(e => e.trainDue > 0).length + ' 人</b></div><div style="display:flex;gap:8px;margin-top:8px"><select id="trSel" style="flex:1;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:7px;font:inherit;font-size:12.5px">' + EMP.filter(e => e.potential === '高' || e.potential === '中').slice(0, 30).map(e => '<option value="' + e.id + '">' + e.name + ' · ' + deptById(e.dept).name + '</option>').join('') + '</select><button class="actBtn" id="trBtn">安排培训（3 天）</button></div><div id="trMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div></div></div>' +
    '<div class="miniCard glass"><h4>关系网络 · 选一位员工，看看他和谁走得近、和谁有摩擦</h4><div style="display:flex;gap:8px;margin-bottom:10px"><select id="relSel" style="flex:1;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px;font:inherit;font-size:12.5px">' + EMP.filter(e => e.level === '总监' || e.level === '副总监' || e.level === '办公室副主任' || e.level === '经理').slice(0, 40).map(e => '<option value="' + e.id + '">' + e.name + ' · ' + deptById(e.dept).name + ' ' + e.pos + '</option>').join('') + '</select></div><div id="relBox"></div>' +
    '<div style="margin-top:10px;font-size:12px;color:var(--mut);font-weight:700">部门关系最紧张的三对（影响跨部门合作效率）：</div>' + DEPTS.map(d => DEPTS.filter(o => o.id !== d.id).map(o => [d, o, collabScore(d.id, o.id)])).flat().filter((v, i, a) => a.findIndex(x => (x[0].id === v[1].id && x[1].id === v[0].id)) < i).sort((a, b) => a[2] - b[2]).slice(0, 3).map(x => '<div class="kvR"><span>' + x[0].name + ' × ' + x[1].name + '</span><b style="color:#F5C86B">' + x[2] + ' 分 · 协作偏慢</b></div>').join('') + '</div>';
  const showRel = id => {
    const e = EMP.find(x => x.id === +id); if (!e) return;
    const REL_FX = { '上下级': '信任 · 服从 · 管理能力', '同事': '协作效率 · 工作氛围', '好友': '信息交流 · 相互帮助', '竞争': '晋升竞争 · 绩效竞争', '师徒': '培训 · 技能传承', '矛盾': '沟通障碍 · 团队冲突' };
    $('#relBox').innerHTML = '<div style="font-size:12.5px;font-weight:800;color:#FFF3D6;margin-bottom:6px">' + e.name + ' · ' + e.pos + ' · 性格：' + e.persona.tags.join('、') + '</div>' + (e.rels.length ? e.rels.map(r => { const o = EMP.find(x => x.id === r.id); return '<div class="kvR"><span>' + (o ? o.name : '—') + ' · ' + r.type + '</span><span style="color:var(--mut);font-size:11.5px">' + REL_FX[r.type] + '</span><b style="color:' + (r.score >= 70 ? '#7BC98F' : r.score >= 50 ? '#F5C86B' : '#FF9D9D') + '">' + r.score + ' 分</b></div>'; }).join('') : '<div style="font-size:12.5px;color:var(--mut)">暂无关系记录。</div>') + '<div style="margin-top:8px"><button class="actBtn" id="profBtn">查看 ' + e.name + ' 的完整人物档案 →</button></div>';
    $('#profBtn').addEventListener('click', () => openProfile(e.id));
  };
  $('#relSel').addEventListener('change', () => showRel($('#relSel').value));
  showRel($('#relSel').value);
  $('#trBtn').addEventListener('click', () => { const e = EMP.find(x => x.id === +$('#trSel').value); if (!e) return; e.trainDue = gDay + 3; e.trainCourse = '专项技能提升'; e.state = '培训中'; if (typeof SIM !== 'undefined' && SIM.schedule) SIM.schedule({ day: gDay + 3, min: 9 * 60, kind: 'training-done', payload: { empId: e.id }, label: '培训完成：' + e.name }); $('#trMsg').textContent = '✔ 已安排 ' + e.name + ' 参加培训，3 天后完成，能力 +' + (2 + ((e.persona && e.persona.open >= 78) ? 1 : 0)) + '、满意度 +' + (3 + ((e.persona && e.persona.open >= 78) ? 2 : 0)) + '。'; });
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
  const hasConflict = e.rels.some(r => r.type === '矛盾' && r.score < 55);
  B.innerHTML = '<button class="actBtn blue" id="bkRoster" style="margin-bottom:10px">← 返回员工档案</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:18px;align-items:flex-start;flex-wrap:wrap">' + portraitImg(e, 72) + '<div><div style="font-size:18px;font-weight:900;color:#FFF3D6">' + e.name + ' <span style="font-size:12px;color:var(--gold2)">· ' + d.name + ' · ' + e.pos + ' · ' + e.level + '</span></div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">性格：' + e.persona.tags.join('、') + ' · 职业声誉 ' + e.reputation + ' 分 · 当前状态：' + e.state + '</div></div><div style="margin-left:auto;display:flex;gap:8px;align-items:center;flex-wrap:wrap"><button class="actBtn blue" id="pfChat">找 TA 聊聊</button><button class="actBtn" id="pfCare">批 1 天带薪调休</button>' + (hasConflict ? '<button class="actBtn" id="pfMediate">出面调解矛盾</button>' : '') + '<div style="text-align:right;margin-left:8px"><div style="font-size:11px;color:var(--mut);font-weight:700">能力 / 绩效</div><div style="font-size:20px;font-weight:900;color:#FFD98A">' + e.ability + ' <span style="font-size:13px;color:var(--mut)">/ ' + e.perf + '</span></div></div></div></div><div id="pfReply" style="font-size:12.5px;color:#FFE9AD;font-weight:700;margin-top:9px;line-height:1.6"></div></div>' +
    '<div class="grid2"><div>' +
    '<div class="miniCard glass"><h4>性格五维</h4>' + [['外向', e.persona.extra], ['严谨', e.persona.con], ['亲和', e.persona.agree], ['情绪稳定', e.persona.stable], ['开放', e.persona.open]].map(x => '<div style="display:flex;gap:10px;align-items:center;margin-top:7px;font-size:12px;font-weight:700;color:var(--mut)"><span style="width:64px">' + x[0] + '</span><span class="bar2" style="flex:1"><i style="width:' + x[1] + '%"></i></span><b style="width:28px;text-align:right;color:#EAF2FB">' + x[1] + '</b></div>').join('') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">性格影响决策：严谨度高的人更倾向查清原因再行动；外向高的人更主动沟通；情绪稳定低的人在高压下更容易出问题。</div></div>' +
    '<div class="miniCard glass"><h4>学历与工作经历</h4><div class="kvR"><span>学历</span><b>' + e.edu.lv + ' · ' + e.edu.school + ' · ' + e.edu.major + '</b></div>' + e.career.map(c => '<div class="kvR"><span>' + c.co + '</span><b>' + c.role + ' · ' + c.yrs + ' 年</b></div>').join('') + '<div class="kvR"><span>入职本公司</span><b>' + Math.max(1, Math.round((gDay - e.joinDay) / 30)) + ' 个月前</b></div></div>' +
    '<div class="miniCard glass"><h4>个人目标与职业规划</h4><div class="kvR"><span>个人目标</span><b>' + e.goal + '</b></div><div class="kvR"><span>下一步</span><b>' + e.plan.target + ' · 预计 ' + e.plan.eta + '</b></div><div class="kvR"><span>潜力</span><b>' + e.potential + '</b></div></div>' +
    (typeof careerCardHTML === 'function' ? careerCardHTML(e) : '') +
    '<div class="miniCard glass"><h4>收入与消费（月）</h4><div class="kvR"><span>月薪</span><b>' + fmt(e.salary) + '</b></div><div class="kvR"><span>个人存款</span><b>' + fmt(e.deposit) + '</b></div><div class="kvR"><span>房租 / 房贷</span><b>' + fmt(spend.rent) + '</b></div><div class="kvR"><span>生活开销</span><b>' + fmt(spend.living) + '</b></div><div class="kvR"><span>交通及其他</span><b>' + fmt(spend.transport + spend.other) + '</b></div><div class="kvR"><span>月结余</span><b style="color:' + (e.salary - spend.rent - spend.living - spend.transport - spend.other >= 0 ? '#7BC98F' : '#FF9D9D') + '">' + fmt(e.salary - spend.rent - spend.living - spend.transport - spend.other) + '</b></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">每月 1 日发薪、扣消费后入账；存款为负会推高压力、拉低满意度。</div></div>' +
    '</div><div>' +
    '<div class="miniCard glass"><h4>情绪 · 压力 · 精力 · 满意度</h4>' + meter('情绪', e.mood, 'green') + meter('工作满意度', e.satisfaction, 'blue') + meter('身体精力', e.energy, '') + meter('工作压力', e.stress, 'red') + meter('离职意愿', intent, 'red') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">长期加班会耗尽精力、推高压力；压力超过 75 会拉低满意度，离职意愿超过 75% 就可能真的提出离职。</div></div>' +
    '<div class="miniCard glass"><h4>家庭与生活状态</h4><div class="kvR"><span>家庭</span><b>' + e.family + '</b></div><div class="kvR"><span>工作负荷</span><b>' + e.workload + '%</b></div><div class="kvR"><span>职业声誉</span><b>' + e.reputation + ' 分</b></div><div class="kvR"><span>技能</span><b>' + e.skills.join('、') + '</b></div></div>' +
    '<div class="miniCard glass"><h4>人际关系</h4>' + (e.rels.length ? e.rels.map(r => { const o = EMP.find(x => x.id === r.id); return '<div class="kvR"><span>' + (o ? o.name : '—') + ' · ' + r.type + '</span><b style="color:' + (r.score >= 70 ? '#7BC98F' : r.score >= 50 ? '#F5C86B' : '#FF9D9D') + '">' + r.score + ' 分</b></div>'; }).join('') : '<div style="font-size:12.5px;color:var(--mut)">暂无关系记录。</div>') + '</div>' +
    '<div class="miniCard glass"><h4>记忆 · 重要经历与历史决策</h4>' + (e.memory.length ? e.memory.map(m => '<div class="kvR"><span>' + fmtDate(m.day) + '</span><b>' + m.text + '</b></div>').join('') : '<div style="font-size:12.5px;color:var(--mut)">尚无记录。员工的重大决策、晋升、培训与冲突都会留在这里，影响他以后的判断。</div>') + '</div>' +
    '</div></div>';
  $('#bkRoster').addEventListener('click', () => renderSection('hr', '员工档案'));
  if (typeof careerCardBind === 'function') careerCardBind(B, () => openProfile(e.id));
  $('#pfChat').addEventListener('click', () => {
    e.mood = Math.min(98, (e.mood || 70) + 3);
    $('#pfReply').textContent = e.name + '：' + _empChatReply(e);
  });
  $('#pfCare').addEventListener('click', () => {
    e.leaveDays = Math.max(e.leaveDays || 0, 1); e.state = '休假中';
    e.stress = Math.max(5, (e.stress || 40) - 12);
    e.energy = Math.min(100, (e.energy || 60) + 25);
    e.satisfaction = Math.min(98, (e.satisfaction || 70) + 5);
    memAdd(e, '老板亲自批了一天带薪调休，感觉被看见和重视', '关怀');
    feedAdd(d.name, e.name, '收到创始人批的一天带薪调休，干劲回升了不少', '生活');
    openProfile(e.id);
    $('#pfReply').textContent = e.name + '：“谢谢老板体谅！休整一天回来我把手头重点事全拎起来。”';
  });
  const medBtn = $('#pfMediate');
  if (medBtn) medBtn.addEventListener('click', () => {
    const cr = e.rels.find(r => r.type === '矛盾' && r.score < 55);
    if (cr) {
      bumpRel(e.id, cr.id, 14);
      const other = EMP.find(x => x.id === cr.id);
      e.mood = Math.min(98, e.mood + 8);
      if (other) other.mood = Math.min(98, other.mood + 8);
      memAdd(e, '创始人出面调解了与 ' + (other ? other.name : '同事') + ' 的工作分歧', '关系');
      openProfile(e.id);
      $('#pfReply').textContent = e.name + '：“刚才把话摊开聊透了，其实都是为了把店做好，以后配合会顺畅很多。”';
    }
  });
}
