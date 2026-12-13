/* ================= 企业人才与组织成长系统 · 员工不是名字，是能力/经验/薪资/负荷/绩效 ================= */
let empSeq = 0, lastAttrDay = null; /* EMP / XFLOWS 已迁入 GAME.state.employees（store.js 代理） */
/* 面谈挽留参数（v2.11 返修，见 v211-scope.md §5.1 R2）：面谈一次直接降压力的点数。
 * 定值依据：computeIntent（life.js）里 stress 项权重为 0.5，降 25 点 → 意愿直降约 12.5；
 * 意愿 67 的员工面谈后意愿约 55（仍高于结算线 50，不会谈完立刻翻转），再经 3 天决策期
 * 漂移（负荷 100→80 后压力每天 −3.6、满意度向 65 回升）到约 46，结算翻转为「未挖动」；
 * 只降 workload 时意愿不动，3 天后仍在 50 以上，留不住人。 */
var TALENT_TALK_STRESS_DROP = 25;
function _rng(seed) { let a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const _SURN = ['王', '李', '张', '刘', '陈', '杨', '黄', '周', '吴', '徐', '孙', '胡', '朱', '高', '林', '何', '郭', '马', '罗', '梁', '宋', '郑', '谢', '韩', '唐', '冯', '于', '董', '萧', '程', '曹', '袁', '邓', '许', '傅', '沈', '曾', '彭', '吕', '苏', '卢', '蒋', '蔡', '贾', '丁', '魏', '薛', '叶', '阎', '余'];
const _GIVEN = ['伟', '芳', '娜', '敏', '静', '磊', '洋', '艳', '勇', '杰', '涛', '明', '超', '雪', '晨', '阳', '志强', '晓东', '丽华', '建国', '小红', '建军', '玉兰', '志远', '文博', '子涵', '雨泽', '思远', '一诺', '浩然', '欣怡', '嘉琪', '梓航', '天宇', '雨萱', '俊杰', '婉婷', '子豪', '诗涵', '宇轩', '梦琪', '天翔', '雪儿', '博文', '思琪', '嘉豪', '晓彤', '志豪', '丽娟', '建华', '晓峰', '丽丽', '海涛', '春梅', '文杰', '慧敏', '志刚', '玉梅', '立军', '晓燕'];
const DEPT_SKILLS = {
  ceo: ['战略决策', '组织管理', '对外合作', '危机管理'], ops: ['门店运营', '数据分析', '团队管理', '成本控制'],
  scm: ['采购谈判', '供应商管理', '物流调度', '库存优化'], mkt: ['品牌策划', '新媒体', '用户增长', '活动执行'],
  fin: ['财务分析', '成本核算', '预算管理', '税务筹划'], hr: ['招聘甄选', '培训发展', '薪酬绩效', '员工关系'],
  it: ['系统开发', '数据架构', '运维保障', '产品设计'], exp: ['选址评估', '租赁谈判', '工程管理', '项目管理'],
  qa: ['食品安全', '品控检验', '合规审计', '风险评估'], law: ['合同审查', '合规管理', '知识产权', '纠纷处理'],
  aud: ['内部审计', '风险控制', '舞弊调查', '流程审计'], str: ['数据建模', '市场分析', '战略规划', '商业智能'],
  cs: ['客户服务', '投诉处理', '会员运营', '舆情管理'],
  dlv: ['配送调度', '运力管理', '时效管控', '服务商管理'],
};
function _parseBand(band) { const m = (band || '¥7–9k').replace(/¥|k/g, '').split('–'); return [+(m[0] || 7) * 1000, +(m[1] || 9) * 1000]; }
function seedTalent() {
  if (EMP) return;
  EMP = [];
  const used = new Set();
  // 先把 26 名总监/副总监的真实姓名占住，防止后面随机取名撞上（曾出现 何静/何晓彤 重名）
  DEPTS.forEach(d => { used.add(leadName(d)); if (DEPT_VP[d.id]) used.add(DEPT_VP[d.id]); });
  DEPTS.forEach((d, di) => {
    const r = _rng(1000 + di * 77);
    const pos = DEPT_POS[d.id] || [];
    d.cap = d.hc + Math.max(2, Math.round(d.hc * 0.15));
    const ratio0 = pos.reduce((n, p) => n + p[2], 0) / d.hc;
    pos.forEach((p, pi) => {
      const [lo, hi] = _parseBand(p[3]);
      const isLeadPos = pi === 0;
      for (let k = 0; k < p[2]; k++) {
        let name;
        if (isLeadPos && k === 0) name = leadName(d);
        else if (pi === 1 && k === 0 && DEPT_VP[d.id]) name = DEPT_VP[d.id];
        else { do { name = _SURN[Math.floor(r() * _SURN.length)] + _GIVEN[Math.floor(r() * _GIVEN.length)]; } while (used.has(name)); }
        used.add(name);
        const isVP = pi === 1 && k === 0 && DEPT_VP[d.id];
        const lvl = isLeadPos && k === 0 ? '总监' : isVP ? vpTitle(d) : /总监|总裁/.test(p[0]) ? '总监' : /经理/.test(p[0]) ? '经理' : /主管/.test(p[0]) ? '主管' : (r() < .18 ? '资深' : r() < .5 ? '高级' : r() < .82 ? '中级' : '初级');
        const abBase = { '总监': 84, '副总监': 80, '办公室副主任': 80, '经理': 74, '主管': 68, '资深': 72, '高级': 64, '中级': 57, '初级': 48 }[lvl] || 60;
        const ability = Math.max(40, Math.min(98, Math.round(abBase + (r() * 12 - 6))));
        const yrs = lvl === '总监' ? 8 + Math.floor(r() * 10) : (lvl === '副总监' || lvl === '办公室副主任') ? 6 + Math.floor(r() * 8) : lvl === '经理' ? 4 + Math.floor(r() * 7) : lvl === '主管' ? 3 + Math.floor(r() * 5) : lvl === '资深' ? 5 + Math.floor(r() * 5) : lvl === '高级' ? 2 + Math.floor(r() * 4) : lvl === '中级' ? 1 + Math.floor(r() * 3) : Math.floor(r() * 2);
        const salary = Math.round((lo + (hi - lo) * (0.35 + ability / 220)) / 100) * 100;
        const workload = Math.max(45, Math.min(140, Math.round(78 + r() * 42 + (ratio0 < 0.9 ? 12 : 0))));
        const perf = Math.max(45, Math.min(99, Math.round(ability * 0.68 + r() * 24 + 6)));
        const skills = [...DEPT_SKILLS[d.id]].sort(() => r() - .5).slice(0, 2 + Math.floor(r() * 2)).map(s => s + '·' + (ability >= 80 ? '精通' : ability >= 65 ? '熟练' : '了解'));
        const riskPts = Math.max(0, (workload - 100) / 10) + (perf < 60 ? (60 - perf) / 10 : 0) + (salary < lo * 1.05 ? 1.5 : 0);
        const risk = riskPts >= 2.5 ? '高' : riskPts >= 1.2 ? '中' : '低';
        const potential = ability >= 80 && perf >= 85 ? '高' : ability >= 65 ? '中' : '一般';
        EMP.push({ id: ++empSeq, name, dept: d.id, pos: isVP ? vpTitle(d) : p[0], slot: p[0], level: lvl, ability, yrs, salary, workload, perf, skills, risk, potential, joinDay: gDay - Math.floor(30 + r() * 870), status: yrs < 1 && r() < .4 ? '试用期' : '在职', succ: '' });
      }
    });
  });
  // RUN-8 种子校准：提名门槛已降到绩效 ≥85，但真实花名册上潜力“高”的唯一一人是总监林静姝（总监不提名），
  // 非总监最高分只有 84，提名一次都跑不起来。把离门槛最近的张慧（人力资源中心副总监，能力 80、绩效 84）
  // 校准为 85，使提名在真实花名册上大约每月触发一次；其余 202 人不动。
  // （能力 80 ∧ 绩效 85 正好满足 talent.js:48 的潜力“高”口径，故同步改 potential；薪资/技能/风险只与能力/负荷有关，不受影响。）
  const _cal = EMP.find(e => e.name === '张慧' && e.dept === 'hr');
  if (_cal) { _cal.perf = 85; _cal.potential = '高'; }
  DEPTS.forEach(d => d._x = null);
}
function deptEmps(id) { seedTalent(); return EMP.filter(e => e.dept === id); }
function deptStaffed(id) { seedTalent(); return EMP.filter(e => e.dept === id).length; }
function posStaffed(id, posName) { if (!EMP) { const p = (DEPT_POS[id] || []).find(x => x[0] === posName); return p ? p[2] : 0; } return EMP.filter(e => e.dept === id && e.slot === posName).length; }
function deptAvgAbility(d) { const es = deptEmps(d.id); return es.length ? Math.round(es.reduce((n, e) => n + e.ability, 0) / es.length) : 70; }
function deptAvgWorkload(d) { const es = deptEmps(d.id); return es.length ? Math.round(es.reduce((n, e) => n + e.workload, 0) / es.length) : 100; }
function deptLaborCost(d) { return deptEmps(d.id).reduce((n, e) => n + e.salary, 0); }
function deptAttrition(d) {
  const es = deptEmps(d.id); if (!es.length) return 0.9;
  const wl = deptAvgWorkload(d), ratio = es.length / d.hc;
  const lowPay = es.filter(e => e.salary < _parseBand(((DEPT_POS[d.id] || []).find(p => p[0] === e.slot) || [0, 0, 0, '¥7–9k'])[3])[0] * 1.05).length / es.length;
  return Math.max(0.5, Math.min(6.5, +(0.9 + Math.max(0, wl - 100) * 0.06 + lowPay * 1.2 + (ratio < 0.85 ? 0.6 : 0)).toFixed(1)));
}
function deptEffLive(d) {
  if (!EMP) return d.eff;
  const ab = deptAvgAbility(d), ratio = Math.min(1, deptStaffed(d.id) / d.hc), wl = deptAvgWorkload(d), at = deptAttrition(d);
  const es = deptEmps(d.id);
  const sat = es.length ? es.reduce((n, e) => n + (e.satisfaction || 70), 0) / es.length : 75;
  const en = es.length ? es.reduce((n, e) => n + (e.energy || 75), 0) / es.length : 75;
  const orgMod = (typeof orgEffMod === 'function') ? orgEffMod(d) : 0;
  return Math.max(50, Math.min(98, Math.round(30 + ab * 0.5 + ratio * 22 + (wl > 100 ? -(wl - 100) * 0.15 : (100 - wl) * 0.06) - at * 1.0 + (sat - 75) * 0.05 + (en - 70) * 0.03) + orgMod));
}
function collabScore(a, b) {
  if (a === b) return 100;
  seedTalent(); seedProj();
  let h = 0; const s = a + '|' + b; for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
  let base = 72 + h % 21;
  const joint = XPROJ2.filter(p => p.tasks.some(t => deptByName(t.dept).id === a) && p.tasks.some(t => deptByName(t.dept).id === b)).length;
  return Math.min(98, base + joint * 2);
}
function deptCollabIdx(d) { const others = DEPTS.filter(x => x.id !== d.id); return Math.round(others.reduce((n, x) => n + collabScore(d.id, x.id), 0) / others.length); }
function succession(d) {
  const designated = (typeof orgSuccView === 'function') ? orgSuccView(d.id) : null;
  if (designated && !designated.gone) return { name: designated.name, pos: designated.pos, readiness: designated.readiness, designated: true };
  const es = deptEmps(d.id).filter(e => e.level !== '总监' && e.level !== '副总监' && e.level !== vpTitle(d)).sort((a, b) => (b.ability * 0.5 + b.yrs * 2 + b.perf * 0.3) - (a.ability * 0.5 + a.yrs * 2 + a.perf * 0.3));
  const top = es[0];
  if (!top) return null;
  return { name: top.name, pos: top.pos, readiness: Math.max(40, Math.min(98, Math.round(top.ability * 0.5 + top.yrs * 2 + top.perf * 0.3))) };
}
function logFlow(kind, text) { XFLOWS.unshift({ day: gDay, kind, text }); }
/* v2.11：被同行接触的员工，姓名后挂「有同行接触 · 还剩 N 天」（标记随挖角结算删除） */
function _poachPill(e) {
  if (!e || !e.poachMark) return '';
  var left = 0;
  try { left = Math.max(0, e.poachMark.deadlineDay - gDay); } catch (err) { left = 0; }
  return ' <span class="pill warn">有同行接触 · 还剩 ' + left + ' 天</span>';
}
function empLeave(e, reason) {
  seedTalent(); orgEnsure();
  EMP = EMP.filter(x => x.id !== e.id);
  const d = deptById(e.dept); if (d) d._x = null;
  logFlow('离职', e.name + '（' + (d ? d.name : e.dept) + ' · ' + e.pos + '）' + (reason || '离职') + '，编制出现空缺');
  /* 决策历史续挂（v2.38）：公司辞退/裁员记一笔，主动离职、人才流失不算裁员 */
  if (/辞退|裁员|解雇/.test(String(reason || ''))) {
    try {
      if (typeof histRecord === 'function') histRecord('裁员',
        '辞退' + e.name + '（' + (d ? d.name : e.dept) + ' · ' + e.pos + '）',
        String(reason) + '，岗位空出来了' + (e.salary ? '，往后每月少付月薪 ' + _talentMoney(e.salary) : ''),
        null);
    } catch (err) {}
  }
  if (d && e.level === '总监') orgOnLeadLeave(d, e);
}
function empHire(deptId, posName, name, desc) {
  seedTalent();
  const d = deptById(deptId), p = (DEPT_POS[deptId] || []).find(x => x[0] === posName) || (DEPT_POS[deptId] || [])[0];
  const [lo, hi] = _parseBand(p ? p[3] : '¥7–9k');
  const r = _rng(Date.now() % 100000 + empSeq * 13);
  const ability = 55 + Math.floor(r() * 25);
  const salary = Math.round((lo + (hi - lo) * 0.4) / 100) * 100;
  const e = { id: ++empSeq, name: name || '新员工', dept: deptId, pos: posName, slot: p ? p[0] : posName, level: /经理/.test(posName) ? '经理' : /主管/.test(posName) ? '主管' : '中级', ability, yrs: 1 + Math.floor(r() * 4), salary, workload: 85, perf: 72 + Math.floor(r() * 15), skills: [...DEPT_SKILLS[deptId]].slice(0, 2).map(s => s + '·熟练'), risk: '低', potential: ability >= 75 ? '中' : '一般', joinDay: gDay, status: '试用期', succ: '' };
  careerEnsure(e);
  EMP.push(e); d._x = null;
  logFlow('入职', e.name + ' 入职 ' + d.name + ' · ' + posName + '（' + (desc || '通过招聘') + '）');
  return e;
}
/* 面谈挽留（人才总览 data-risk 处理的真实动作；测试直接调本函数，不走 DOM 点击）：
 * 风险降为低、负荷减 25（下限 80）、压力直降 TALENT_TALK_STRESS_DROP（下限 5）。
 * 压力是 computeIntent 可读的量（权重 0.5），面谈由此推得动结算日意愿判定；
 * 只改 workload 时意愿不动（v2.11 测试组探针：意愿 67 的员工 3 天后仍在 50 以上）。 */
function talentTalkRetain(e) {
  if (!e) return false;
  e.risk = '低';
  e.workload = Math.max(80, e.workload - 25);
  e.stress = Math.max(5, (typeof e.stress === 'number' ? e.stress : 50) - TALENT_TALK_STRESS_DROP);
  logFlow('面谈', '与 ' + e.name + ' 面谈后调整工作负荷，离职风险解除');
  return true;
}
/* ================= 提拔与培训（v2.21）：老板亲手提人、亲手开课 =================
 * 提拔：候选 = 绩效 ≥80 或能力 ≥85、在职、入职/上次提拔满 90 天；
 *   职级梯子 初级→中级→高级→资深→主管→经理→副总监（总监走「管理层与
 *   继任」的任免，副总监再升即总监，故副总监/办公室副主任不在此提拔）。
 *   效果全是真的：职级升一级、月薪 ×1.15（发薪读 e.salary）、满意度/情绪
 *   上升、压力与负荷小幅上升；第一次提拔时原岗位空出来（slot 改为
 *   「原岗位·晋升岗」，posStaffed 不再计他，「招聘与空缺」出现空缺），
 *   部门编制 +1（新设的晋升岗），上限不低于编制；补人入职后编制重新满员。
 *   再次提拔不再空出新岗位（他已在晋升岗上），编制也不再增加。
 *   与 SIM 的晋升考察不冲突：那只是人力资源中心提交考察建议的消息，
 *   不改职级/薪资；真提拔只走这里，同一人 90 天内不能连提两次。
 * 培训：四门课真开课、真扣现金（GAME.mut.money.spend）、到期真结业。
 *   在训状态挂 GAME.state.employees.training（随全量克隆进存档，恢复时
 *   save.js 的新键兜底把 employees 域的新键补写回来）；只在开课时才建
 *   这个键，渲染只读不建，避免读档前先建空键把存档里的在训状态挡掉。
 *   结业结算挂 talentTick（日界每天调）+ 打开人才管理时懒结算，两条路
 *   都按 endDay 判断、结业后即删在训记录，快进多天不丢、不重复结算。
 *   参训名单在开课时按当时花名册圈定并存下 empIds，结业只提升名单上
 *   还在职的人；中途离职的人不提升，结业人数按实际结业算。
 * 界面文案只写谁、多少钱、几天、什么影响。 */
var TALENT_PROMOTE_PARAMS = {
  perfMin: 80, abilityMin: 85, cooldownDays: 90, salaryRate: 1.15,
  satisfactionUp: 8, moodUp: 6, stressUp: 4, workloadUp: 5,
  ladder: ['初级', '中级', '高级', '资深', '主管', '经理', '副总监'],
};
var TALENT_COURSES = [
  { id: 'food', name: '食品安全（全员必修）', cost: 8000, days: 3, scopeText: '全公司总部员工', skill: '食品安全', perfUp: 2, abilityUp: 0 },
  { id: 'service', name: '服务礼仪（门店）', cost: 10000, days: 5, scopeText: '运营管理中心与客户服务中心', skill: '客户服务', perfUp: 3, abilityUp: 0 },
  { id: 'dish', name: '新品制作（后厨）', cost: 15000, days: 7, scopeText: '质量安全中心、品控岗位与店长教练', skill: '食品安全', perfUp: 2, abilityUp: 3 },
  { id: 'leader', name: '店长领导力（储备）', cost: 20000, days: 10, scopeText: '区域经理、运营督导、店长教练与已指定的继任者', skill: '团队管理', perfUp: 2, abilityUp: 4 },
];
function _talentMoney(n) { return '¥' + Math.round(n || 0).toLocaleString(); }
function _talentConfirm(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text);
  } catch (err) {}
  return true;
}
function talentNextLevel(level) {
  const ix = TALENT_PROMOTE_PARAMS.ladder.indexOf(level);
  if (ix < 0 || ix >= TALENT_PROMOTE_PARAMS.ladder.length - 1) return null;
  return TALENT_PROMOTE_PARAMS.ladder[ix + 1];
}
function talentPromoteCheck(e, opts) {
  if (!e) return { ok: false, reason: '没找到这位员工。' };
  const P = TALENT_PROMOTE_PARAMS;
  const viaExam = !!(opts && opts.viaExam); /* v2.38：晋升考核通过者走考核自己的门槛，不再叠加直提门槛 */
  if (e.level === '总监') return { ok: false, reason: e.name + ' 已经是' + deptById(e.dept).name + '总监，再往上是董事会任命，不在这里提拔。' };
  if (e.level === '副总监' || e.level === '办公室副主任') return { ok: false, reason: e.name + ' 是' + e.level + '，再升就是总监——总监换人请到「管理层与继任」里走任免。' };
  const nextLevel = talentNextLevel(e.level);
  if (!nextLevel) return { ok: false, reason: e.name + ' 现在的职级（' + e.level + '）没有上一级可提。' };
  if (e.status !== '在职') return { ok: false, reason: e.name + ' 还在' + e.status + '，转正后再谈提拔。' };
  if (!viaExam && e.perf < P.perfMin && e.ability < P.abilityMin) return { ok: false, reason: e.name + ' 现在绩效 ' + e.perf + ' 分、能力 ' + e.ability + ' 分，提拔要绩效满 ' + P.perfMin + ' 分或能力满 ' + P.abilityMin + ' 分，先让他把业绩做上去。' };
  const since = Math.max(e.joinDay || 0, e.lastPromoteDay || 0);
  const waited = gDay - since;
  if (!viaExam && waited < P.cooldownDays) {
    const what = e.lastPromoteDay && e.lastPromoteDay >= (e.joinDay || 0) ? '上次提拔' : '入职';
    return { ok: false, reason: e.name + ' ' + what + '才 ' + waited + ' 天，满 ' + P.cooldownDays + ' 天才能提拔，还差 ' + (P.cooldownDays - waited) + ' 天。' };
  }
  const newSalary = Math.round(e.salary * P.salaryRate / 100) * 100;
  const vacates = !/·晋升岗$/.test(e.slot || '');
  return { ok: true, nextLevel, newSalary, vacates, oldSlot: e.slot };
}
function talentPromoteCandidates() {
  seedTalent();
  return EMP.filter(e => talentPromoteCheck(e).ok).sort((a, b) => (b.perf - a.perf) || (b.ability - a.ability));
}
function talentPromote(e, opts) {
  seedTalent();
  const chk = talentPromoteCheck(e, opts);
  if (!chk.ok) return chk;
  const d = deptById(e.dept);
  const oldLevel = e.level, oldSalary = e.salary;
  e.level = chk.nextLevel;
  e.salary = chk.newSalary;
  if (typeof e.satisfaction === 'number') e.satisfaction = Math.min(98, e.satisfaction + TALENT_PROMOTE_PARAMS.satisfactionUp);
  if (typeof e.mood === 'number') e.mood = Math.min(98, e.mood + TALENT_PROMOTE_PARAMS.moodUp);
  e.stress = Math.min(98, (typeof e.stress === 'number' ? e.stress : 50) + TALENT_PROMOTE_PARAMS.stressUp);
  e.workload = Math.min(140, (e.workload || 85) + TALENT_PROMOTE_PARAMS.workloadUp);
  e.potential = e.ability >= 80 && e.perf >= 85 ? '高' : e.ability >= 65 ? '中' : '一般';
  e.lastPromoteDay = gDay;
  e.promoteCount = (e.promoteCount || 0) + 1;
  if (chk.vacates) {
    e.slot = chk.oldSlot + '·晋升岗';
    d.hc += 1;
    if ((d.cap || d.hc) < d.hc) d.cap = d.hc;
  }
  d._x = null;
  if (e.plan) e.plan = { target: chk.nextLevel === '副总监' ? '晋升总监' : chk.nextLevel === '经理' ? '晋升副总监' : chk.nextLevel === '主管' ? '晋升经理' : '晋升主管', eta: e.plan.eta || '12 个月' };
  logFlow('提拔', e.name + '（' + d.name + ' · ' + e.pos + '）由' + oldLevel + '提拔为' + chk.nextLevel + '，月薪 ' + _talentMoney(oldSalary) + ' → ' + _talentMoney(chk.newSalary) + (chk.vacates ? '，原岗位「' + chk.oldSlot + '」空出待补' : ''));
  if (typeof memAdd === 'function' && Array.isArray(e.memory)) { try { memAdd(e, '被提拔为' + chk.nextLevel + '，月薪涨到 ' + _talentMoney(chk.newSalary), '履历'); } catch (err) {} }
  if (typeof feedAdd === 'function') { try { feedAdd(d.name, e.name, '提拔为' + chk.nextLevel + '，月薪 ' + _talentMoney(oldSalary) + ' → ' + _talentMoney(chk.newSalary) + (chk.vacates ? '，原岗位「' + chk.oldSlot + '」空出来要补人' : ''), '人事'); } catch (err) {} }
  return { ok: true, emp: e, oldLevel, nextLevel: chk.nextLevel, oldSalary, newSalary: chk.newSalary, vacates: chk.vacates, oldSlot: chk.oldSlot };
}
/* 提拔的点击流程：先预检（不合资格直接说明原因）→ 确认写清新职级/新月薪/
 * 原岗位空缺 → 真提拔 → 回音。员工档案与「可提拔的人」共用这一条。 */
function talentPromoteAsk(e, after) {
  const chk = talentPromoteCheck(e);
  if (!chk.ok) { toastMsg(chk.reason); return false; }
  const d = deptById(e.dept);
  const text = '把 ' + e.name + '（' + d.name + ' · ' + e.pos + '）从' + e.level + '提拔为' + chk.nextLevel + '？\n' +
    '月薪 ' + _talentMoney(e.salary) + ' → ' + _talentMoney(chk.newSalary) + '（涨 15%），从下次发薪起按新月薪算。\n' +
    (chk.vacates ? '他现在的岗位「' + chk.oldSlot + '」会空出来，要到「招聘与空缺」补人；补上之前这摊活要靠同事分担。' : '他已在上次提拔新设的岗位上，这次不再空出新岗位。') + '\n' +
    '提拔后 90 天内不能再提他。';
  if (!_talentConfirm(text)) return false;
  const r = talentPromote(e);
  if (!r.ok) { toastMsg(r.reason); return false; }
  toastMsg('✔ ' + e.name + ' 已提拔为' + r.nextLevel + '，月薪 ' + _talentMoney(r.oldSalary) + ' → ' + _talentMoney(r.newSalary) + (r.vacates ? '，「' + r.oldSlot + '」空出来了，记得补人。' : '。'));
  if (typeof after === 'function') after();
  return true;
}
/* 培训状态：读不建（create=false 时无状态返回空壳，不写回 GAME.state） */
function _talentTraining(create) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.employees) return { seq: 0, active: {}, history: [] };
    let t = GAME.state.employees.training;
    if (!t || typeof t !== 'object') {
      t = { seq: 0, active: {}, history: [] };
      if (create) GAME.state.employees.training = t;
      return t;
    }
    if (!t.active || typeof t.active !== 'object') t.active = {};
    if (!Array.isArray(t.history)) t.history = [];
    if (typeof t.seq !== 'number') t.seq = 0;
    return t;
  } catch (err) { return { seq: 0, active: {}, history: [] }; }
}
function talentCourseById(id) { return TALENT_COURSES.find(c => c.id === id) || null; }
function talentCourseScope(course) {
  seedTalent();
  if (!course) return [];
  /* 按 slot（原岗位）圈人：副总监的 pos 显示为「副总监」，slot 才是他的岗位；
   * 提拔后 slot 带「·晋升岗」后缀，圈人时剥掉，提拔过的人照样能参训。 */
  const baseSlot = e => (e.slot || '').replace(/·晋升岗$/, '');
  if (course.id === 'food') return EMP.slice();
  if (course.id === 'service') return EMP.filter(e => e.dept === 'ops' || e.dept === 'cs');
  if (course.id === 'dish') return EMP.filter(e => e.dept === 'qa' || /品控/.test(baseSlot(e)) || baseSlot(e) === '店长教练');
  if (course.id === 'leader') return EMP.filter(e => baseSlot(e) === '区域经理' || baseSlot(e) === '运营督导' || baseSlot(e) === '店长教练' || e.succ === '已指定');
  return [];
}
function talentCourseStartCheck(courseId) {
  const course = talentCourseById(courseId);
  if (!course) return { ok: false, reason: '没找到这门课。' };
  const t = _talentTraining(false);
  const run = t.active[course.id];
  if (run) return { ok: false, reason: '「' + course.name + '」正在上课，' + run.empIds.length + ' 人参训，还剩 ' + Math.max(0, run.endDay - gDay) + ' 天结业，结业后才能再开。', course, run };
  const scope = talentCourseScope(course);
  if (!scope.length) return { ok: false, reason: '「' + course.name + '」现在圈不到参训的人，先把人招齐再开课。', course, scope };
  let cash = 0;
  try { cash = (GAME.sel && typeof GAME.sel.cash === 'function') ? GAME.sel.cash() : GAME.state.money.cash; } catch (err) { cash = 0; }
  if (cash < course.cost) return { ok: false, reason: '现金只有 ' + _talentMoney(cash) + '，开「' + course.name + '」要 ' + _talentMoney(course.cost) + '，还差 ' + _talentMoney(course.cost - cash) + '。', course, scope, cash };
  return { ok: true, course, scope, cash };
}
function talentCourseStart(courseId) {
  const chk = talentCourseStartCheck(courseId);
  if (!chk.ok) return chk;
  const course = chk.course;
  let paid = false;
  try { paid = !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(course.cost, '培训开课：' + course.name)); } catch (err) { paid = false; }
  if (!paid) return { ok: false, reason: '现金不够，这门课的钱没付出去，课没开成。', course };
  const t = _talentTraining(true);
  const run = { id: ++t.seq, courseId: course.id, name: course.name, startDay: gDay, endDay: gDay + course.days, cost: course.cost, empIds: chk.scope.map(e => e.id) };
  t.active[course.id] = run;
  logFlow('培训', '「' + course.name + '」开课，' + run.empIds.length + ' 人参训，上 ' + course.days + ' 天，花费 ' + _talentMoney(course.cost));
  if (typeof feedAdd === 'function') { try { feedAdd('人力资源中心', '林小梅', '「' + course.name + '」开课，' + run.empIds.length + ' 人参训，' + fmtDate(run.endDay) + '结业', '人事'); } catch (err) {} }
  return { ok: true, course, run };
}
function _talentSkillUp(e, skill) {
  if (!Array.isArray(e.skills)) e.skills = [];
  const ix = e.skills.findIndex(s => s.indexOf(skill + '·') === 0);
  if (ix < 0) { e.skills.push(skill + '·熟练'); return; }
  if (/·了解$/.test(e.skills[ix])) e.skills[ix] = skill + '·熟练';
  else if (/·熟练$/.test(e.skills[ix])) e.skills[ix] = skill + '·精通';
}
function talentTrainingSettle() {
  const t = _talentTraining(false);
  const settled = [];
  Object.keys(t.active).forEach(courseId => {
    const run = t.active[courseId];
    if (!run || gDay < run.endDay) return;
    const course = talentCourseById(courseId);
    delete t.active[courseId];
    let done = 0;
    if (run.careerEmpId && EMP) {
      /* v2.38 晋升储备培训（单人）：结业涨能力与绩效，培训次数记进档案，考核时加分 */
      const e = EMP.find(x => x.id === run.careerEmpId);
      if (e) {
        careerEnsure(e);
        e.ability = Math.min(98, e.ability + CAREER_PARAMS.trainAbilityUp);
        e.perf = Math.min(98, e.perf + CAREER_PARAMS.trainPerfUp);
        e.trainCount = (e.trainCount || 0) + 1;
        e.potential = e.ability >= 80 && e.perf >= 85 ? '高' : e.ability >= 65 ? '中' : '一般';
        careerLogAdd(e, '完成晋升储备培训，能力涨到 ' + e.ability + ' 分');
        if (typeof memAdd === 'function' && Array.isArray(e.memory)) { try { memAdd(e, '完成晋升储备培训，离晋升又近了一步', '成长'); } catch (err) {} }
        done = 1;
      }
    } else if (course && EMP) {
      run.empIds.forEach(id => {
        const e = EMP.find(x => x.id === id);
        if (!e) return;
        if (course.perfUp) e.perf = Math.min(98, e.perf + course.perfUp);
        if (course.abilityUp) e.ability = Math.min(98, e.ability + course.abilityUp);
        _talentSkillUp(e, course.skill);
        e.trainCount = (e.trainCount || 0) + 1; /* v2.38：结业次数进档案，晋升考核加分 */
        e.potential = e.ability >= 80 && e.perf >= 85 ? '高' : e.ability >= 65 ? '中' : '一般';
        done++;
      });
    }
    const rec = { courseId, name: run.name, startDay: run.startDay, endDay: run.endDay, doneDay: gDay, count: done, enrolled: run.empIds.length, cost: run.cost };
    t.history.unshift(rec);
    if (t.history.length > 12) t.history.length = 12;
    logFlow('培训', '「' + run.name + '」结业，' + done + ' 人完成' + (run.careerEmpId ? '，能力 +' + CAREER_PARAMS.trainAbilityUp + '、绩效 +' + CAREER_PARAMS.trainPerfUp : course ? '，绩效 +' + course.perfUp + (course.abilityUp ? '、能力 +' + course.abilityUp : '') : ''));
    if (typeof feedAdd === 'function') { try { feedAdd('人力资源中心', '林小梅', '「' + run.name + '」结业，' + done + ' 人完成培训', '人事'); } catch (err) {} }
    settled.push(rec);
  });
  return settled;
}
/* ================= 员工职业发展（v2.38） =================
 * 每个人心里有一条路：普通员工 → 店长层 → 区域经理层 → 总部高管，
 * 职级（初级…副总监）在这条路上逐级往上走。晋升不再是老板一句话：
 * 先过考核——绩效、能力、在公司待的时长三道门槛，评分够 70 才升；
 * 参加培训（团课结业或单人晋升储备培训）考核加分，差几分的人先送去
 * 培训再考。考核通过真升职级、真涨月薪 15%、原岗位真空出来（走
 * talentPromote 的既有落账）；没通过要缓 30 天再考，人也会失落一阵。
 * 每个人还有期望月薪：开局不高于现月薪 8%（开局数字与此前一致），
 * 每满 180 天期望涨 5%（封顶现月薪的 130%）；差距超过 8% 后满意度
 * 往下走、离职意愿往上走——挖角与「核心店长想走」都看这个意愿，
 * 加薪或晋升把差距收回来，人就稳得住。字段按员工编号确定性生成，
 * 旧存档打开档案/过日界时自愈补齐，不动既有经营数字。 */
var CAREER_PARAMS = {
  perfMin: 75, abilityMin: 68, tenureMin: 120, passScore: 70, retryDays: 30,
  promoteCooldownDays: 90, trainBonusPer: 3, trainBonusCap: 9,
  failSat: -3, failStress: 4,
  trainCost: 3000, trainDays: 5, trainAbilityUp: 2, trainPerfUp: 1,
  payReviewDays: 180, payWantUp: 1.05, payGapFree: 8, payWantCap: 1.3,
};
var CAREER_RUNGS = ['普通员工', '店长层', '区域经理层', '总部高管'];
function careerEnsure(e) {
  if (!e || typeof e !== 'object') return e;
  if (typeof e.trainCount !== 'number' || !(e.trainCount >= 0)) e.trainCount = 0;
  if (typeof e.examFails !== 'number' || !(e.examFails >= 0)) e.examFails = 0;
  if (!Array.isArray(e.careerLog)) e.careerLog = [];
  if (typeof e.payWant !== 'number' || !(e.payWant > 0)) {
    let h = (e.id || 1) * 131 + 7;
    const nm = String(e.name || '');
    for (let i = 0; i < nm.length; i++) h = (h * 31 + nm.charCodeAt(i)) % 100000;
    const r = _rng(h);
    let want = (e.salary || 8000) * (0.97 + r() * 0.09);
    if (e.family && /房贷|有孩/.test(e.family)) want *= 1.02;
    want = Math.round(want / 100) * 100;
    const cap = Math.floor((e.salary || 8000) * (1 + CAREER_PARAMS.payGapFree / 100) / 100) * 100;
    e.payWant = Math.max(100, Math.min(want, cap));
  }
  if (typeof e.payWantDay !== 'number' || !(e.payWantDay > 0)) {
    const base = (typeof e.joinDay === 'number' && e.joinDay > 0) ? e.joinDay : gDay;
    const k = Math.max(1, Math.ceil((gDay - base + 1) / CAREER_PARAMS.payReviewDays));
    e.payWantDay = base + k * CAREER_PARAMS.payReviewDays;
  }
  return e;
}
function careerLogAdd(e, text) {
  if (!e) return;
  if (!Array.isArray(e.careerLog)) e.careerLog = [];
  e.careerLog.unshift({ day: gDay, text });
  if (e.careerLog.length > 6) e.careerLog.length = 6;
}
function careerGapPct(e) {
  if (!e || typeof e.payWant !== 'number' || !(e.salary > 0)) return 0;
  return (e.payWant / e.salary - 1) * 100;
}
/* 期望与现月薪差距超过 8% 后，离职意愿多出来的点数（挖角/流失都读意愿） */
function careerIntentAdd(e) {
  if (!e || !e.payWantHot) return 0; /* 差距是期望上调拉开的才算数，开局/调薪当下不凭空加压 */
  const gap = careerGapPct(e);
  if (gap <= CAREER_PARAMS.payGapFree) return 0;
  return Math.min(20, Math.round((gap - CAREER_PARAMS.payGapFree) * 1.2));
}
/* 同一差距对满意度落点的拖累（life.js 每日演化读） */
function careerSatDrag(e) {
  if (!e || !e.payWantHot) return 0;
  const gap = careerGapPct(e);
  if (gap <= CAREER_PARAMS.payGapFree) return 0;
  return Math.min(12, (gap - CAREER_PARAMS.payGapFree) * 0.8);
}
function careerStageIdx(e) {
  if (!e) return 0;
  let ix = 0;
  if (e.level === '资深' || e.level === '主管') ix = 1;
  if (e.level === '经理') ix = 2;
  if (e.level === '副总监' || e.level === '总监' || e.level === '办公室副主任') ix = 3;
  const slot = String(e.slot || '').replace(/·晋升岗$/, '');
  if (slot === '店长' || slot === '店长教练') ix = Math.max(ix, 1);
  if (slot === '区域经理') ix = Math.max(ix, 2);
  return ix;
}
function careerStage(e) { return CAREER_RUNGS[careerStageIdx(e)]; }
function careerExamScore(e) {
  careerEnsure(e);
  const tenureDays = Math.max(0, gDay - (e.joinDay || gDay));
  const perfPts = (e.perf || 0) * 0.4;
  const abilityPts = (e.ability || 0) * 0.35;
  const tenurePts = Math.min(15, (e.yrs || 0) * 1.5 + tenureDays / 365 * 3);
  const trainPts = Math.min(CAREER_PARAMS.trainBonusCap, (e.trainCount || 0) * CAREER_PARAMS.trainBonusPer);
  let personaPts = 0;
  if (e.persona) {
    if (e.persona.con >= 75) personaPts += 2;
    if (e.persona.open >= 80) personaPts += 1;
    if (e.persona.stable < 45) personaPts -= 2;
  }
  const score = Math.round((perfPts + abilityPts + tenurePts + trainPts + personaPts) * 10) / 10;
  return { score, perfPts: Math.round(perfPts * 10) / 10, abilityPts: Math.round(abilityPts * 10) / 10, tenurePts: Math.round(tenurePts * 10) / 10, trainPts, personaPts, tenureDays, pass: score >= CAREER_PARAMS.passScore };
}
function careerExamCheck(e) {
  if (!e) return { ok: false, reason: '没找到这位员工。' };
  careerEnsure(e);
  const P = CAREER_PARAMS;
  const sc = careerExamScore(e);
  if (e.level === '总监') return { ok: false, reason: e.name + ' 已经是' + deptById(e.dept).name + '总监，站在总部高管这一层了，再往上是董事会任命。', score: sc };
  if (e.level === '副总监' || e.level === '办公室副主任') return { ok: false, reason: e.name + ' 是' + e.level + '，再升就是总监——总监换人请到「管理层与继任」里走任免。', score: sc };
  const nextLevel = talentNextLevel(e.level);
  if (!nextLevel) return { ok: false, reason: e.name + ' 现在的职级（' + e.level + '）没有上一级可升。', score: sc };
  if (e.status !== '在职') return { ok: false, reason: e.name + ' 还在' + e.status + '，转正后再参加晋升考核。', score: sc };
  if (e.perf < P.perfMin) return { ok: false, reason: e.name + ' 绩效 ' + e.perf + ' 分，晋升考核要绩效满 ' + P.perfMin + ' 分，先把业绩做上去。', score: sc };
  if (e.ability < P.abilityMin) return { ok: false, reason: e.name + ' 能力 ' + e.ability + ' 分，晋升考核要能力满 ' + P.abilityMin + ' 分，送去培训能涨能力。', score: sc };
  if (sc.tenureDays < P.tenureMin) return { ok: false, reason: e.name + ' 来公司才 ' + sc.tenureDays + ' 天，晋升考核要在公司待满 ' + P.tenureMin + ' 天，还差 ' + (P.tenureMin - sc.tenureDays) + ' 天。', score: sc };
  if (e.lastPromoteDay && gDay - e.lastPromoteDay < P.promoteCooldownDays) return { ok: false, reason: e.name + ' 上次晋升才 ' + (gDay - e.lastPromoteDay) + ' 天，满 ' + P.promoteCooldownDays + ' 天才能再考下一级。', score: sc };
  if (e.lastExamFailDay && gDay - e.lastExamFailDay < P.retryDays) return { ok: false, reason: e.name + ' 上次考核没通过，才过去 ' + (gDay - e.lastExamFailDay) + ' 天，缓满 ' + P.retryDays + ' 天再考，这段时间正好去培训补一补。', score: sc };
  return { ok: true, nextLevel, score: sc, pass: sc.pass };
}
function careerExamCandidates() {
  seedTalent();
  return EMP.filter(e => careerExamCheck(e).ok)
    .map(e => ({ e, chk: careerExamCheck(e) }))
    .sort((a, b) => b.chk.score.score - a.chk.score.score)
    .map(x => x.e);
}
function careerExam(e) {
  seedTalent();
  const chk = careerExamCheck(e);
  if (!chk.ok) return chk;
  const d = deptById(e.dept);
  const stageBefore = careerStageIdx(e);
  e.lastExamDay = gDay;
  if (!chk.pass) {
    e.lastExamFailDay = gDay;
    e.examFails = (e.examFails || 0) + 1;
    if (typeof e.satisfaction === 'number') e.satisfaction = Math.max(5, e.satisfaction + CAREER_PARAMS.failSat);
    e.stress = Math.min(98, (typeof e.stress === 'number' ? e.stress : 50) + CAREER_PARAMS.failStress);
    const short = Math.round((CAREER_PARAMS.passScore - chk.score.score) * 10) / 10;
    careerLogAdd(e, '晋升考核没通过（评分 ' + chk.score.score + ' 分，差 ' + short + ' 分）');
    logFlow('考核', e.name + '（' + d.name + ' · ' + e.pos + '）晋升考核没通过，评分 ' + chk.score.score + ' 分，差 ' + short + ' 分，' + CAREER_PARAMS.retryDays + ' 天后再考；参加培训能把分数补上来');
    if (typeof memAdd === 'function' && Array.isArray(e.memory)) { try { memAdd(e, '晋升考核差 ' + short + ' 分没通过，心里有点失落，想先去培训补一补', '成长'); } catch (err) {} }
    if (typeof feedAdd === 'function') { try { feedAdd(d.name, e.name, '晋升考核差 ' + short + ' 分没通过，准备先去培训再考', '人事'); } catch (err) {} }
    return { ok: true, passed: false, emp: e, score: chk.score, short, nextLevel: chk.nextLevel };
  }
  const r = talentPromote(e, { viaExam: true });
  if (!r.ok) return r;
  delete e.lastExamFailDay;
  e.payWant = Math.max(e.payWant || 0, Math.min(Math.round(r.newSalary * 1.02 / 100) * 100, Math.floor(r.newSalary * 1.08 / 100) * 100));
  const stageAfter = careerStageIdx(e);
  const stageText = stageAfter > stageBefore ? '，走上' + CAREER_RUNGS[stageAfter] + '这一层' : '';
  careerLogAdd(e, '晋升考核通过（评分 ' + chk.score.score + ' 分），升为' + r.nextLevel + stageText);
  logFlow('考核', e.name + ' 晋升考核通过（评分 ' + chk.score.score + ' 分），由' + r.oldLevel + '升为' + r.nextLevel + stageText);
  return { ok: true, passed: true, emp: e, score: chk.score, oldLevel: r.oldLevel, nextLevel: r.nextLevel, oldSalary: r.oldSalary, newSalary: r.newSalary, vacates: r.vacates, oldSlot: r.oldSlot, stageBefore, stageAfter };
}
function careerExamAsk(e, after) {
  const chk = careerExamCheck(e);
  if (!chk.ok) { toastMsg(chk.reason); return false; }
  const d = deptById(e.dept);
  const sc = chk.score;
  const text = '让 ' + e.name + '（' + d.name + ' · ' + e.pos + '）参加晋升考核，考' + chk.nextLevel + '？\n' +
    '他现在绩效 ' + e.perf + ' 分、能力 ' + e.ability + ' 分，在公司待了 ' + sc.tenureDays + ' 天，完成过 ' + (e.trainCount || 0) + ' 次培训，考核评分 ' + sc.score + ' 分（' + CAREER_PARAMS.passScore + ' 分通过）。\n' +
    (chk.pass
      ? '分数够了：通过后升为' + chk.nextLevel + '，月薪涨 15% 到 ' + _talentMoney(Math.round(e.salary * TALENT_PROMOTE_PARAMS.salaryRate / 100) * 100) + '，原岗位会空出来要补人。'
      : '分数还差 ' + Math.round((CAREER_PARAMS.passScore - sc.score) * 10) / 10 + ' 分：现在考多半过不了，没通过要缓 ' + CAREER_PARAMS.retryDays + ' 天再考，他也会失落一阵。先送去培训，结业考核加分，再考更稳。');
  if (!_talentConfirm(text)) return false;
  const r = careerExam(e);
  if (!r.ok) { toastMsg(r.reason); return false; }
  toastMsg(r.passed
    ? '✔ ' + e.name + ' 考核通过（' + r.score.score + ' 分），升为' + r.nextLevel + '，月薪 ' + _talentMoney(r.oldSalary) + ' → ' + _talentMoney(r.newSalary) + (r.vacates ? '，「' + r.oldSlot + '」空出来了，记得补人。' : '。')
    : e.name + ' 考核没通过（' + r.score.score + ' 分，差 ' + r.short + ' 分），' + CAREER_PARAMS.retryDays + ' 天后再考；先安排培训能把分数补上来。');
  if (typeof after === 'function') after();
  return true;
}
/* 单人晋升储备培训：花钱、占 5 天，结业涨能力与绩效，考核加分 */
function careerTrainRun(e) {
  if (!e) return null;
  const t = _talentTraining(false);
  return t.active['career-' + e.id] || null;
}
function careerTrainCheck(e) {
  if (!e) return { ok: false, reason: '没找到这位员工。' };
  careerEnsure(e);
  const run = careerTrainRun(e);
  if (run) return { ok: false, reason: e.name + ' 正在上晋升储备培训，还剩 ' + Math.max(0, run.endDay - gDay) + ' 天结业。', run };
  if (e.status !== '在职') return { ok: false, reason: e.name + ' 还在' + e.status + '，转正后再安排培训。' };
  let cash = 0;
  try { cash = (GAME.sel && typeof GAME.sel.cash === 'function') ? GAME.sel.cash() : GAME.state.money.cash; } catch (err) { cash = 0; }
  if (cash < CAREER_PARAMS.trainCost) return { ok: false, reason: '现金只有 ' + _talentMoney(cash) + '，给 ' + e.name + ' 安排晋升储备培训要 ' + _talentMoney(CAREER_PARAMS.trainCost) + '，还差 ' + _talentMoney(CAREER_PARAMS.trainCost - cash) + '。', cash };
  return { ok: true, cash };
}
function careerTrainStart(e) {
  seedTalent();
  const chk = careerTrainCheck(e);
  if (!chk.ok) return chk;
  let paid = false;
  try { paid = !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(CAREER_PARAMS.trainCost, '晋升储备培训：' + e.name)); } catch (err) { paid = false; }
  if (!paid) return { ok: false, reason: '现金不够，培训的钱没付出去，课没安排成。' };
  const t = _talentTraining(true);
  const run = { id: ++t.seq, courseId: 'career-' + e.id, name: '晋升储备培训 · ' + e.name, startDay: gDay, endDay: gDay + CAREER_PARAMS.trainDays, cost: CAREER_PARAMS.trainCost, empIds: [e.id], careerEmpId: e.id };
  t.active[run.courseId] = run;
  careerLogAdd(e, '开始晋升储备培训，' + CAREER_PARAMS.trainDays + ' 天后结业');
  logFlow('培训', e.name + ' 开始晋升储备培训，上 ' + CAREER_PARAMS.trainDays + ' 天，花费 ' + _talentMoney(CAREER_PARAMS.trainCost));
  return { ok: true, run };
}
function careerTrainAsk(e, after) {
  const chk = careerTrainCheck(e);
  if (!chk.ok) { toastMsg(chk.reason); return false; }
  const text = '给 ' + e.name + ' 安排晋升储备培训？\n上 ' + CAREER_PARAMS.trainDays + ' 天，花费 ' + _talentMoney(CAREER_PARAMS.trainCost) + '，现在就从现金里扣。\n结业后能力 +' + CAREER_PARAMS.trainAbilityUp + '、绩效 +' + CAREER_PARAMS.trainPerfUp + '，晋升考核再加 ' + CAREER_PARAMS.trainBonusPer + ' 分（培训加分最多 ' + CAREER_PARAMS.trainBonusCap + ' 分）。';
  if (!_talentConfirm(text)) return false;
  const r = careerTrainStart(e);
  if (!r.ok) { toastMsg(r.reason); return false; }
  toastMsg('✔ ' + e.name + ' 已开始晋升储备培训，' + fmtDate(r.run.endDay) + '结业，已扣 ' + _talentMoney(CAREER_PARAMS.trainCost) + '。');
  if (typeof after === 'function') after();
  return true;
}
/* 日界：期望月薪每满 180 天涨一截；差距刚拉开到 8% 以上时记一笔提醒老板 */
function careerDayTick() {
  if (!EMP) return;
  EMP.forEach(e => {
    careerEnsure(e);
    let guard = 0;
    while (gDay >= e.payWantDay && guard++ < 8) {
      const gapBefore = careerGapPct(e);
      const cap = Math.round(e.salary * CAREER_PARAMS.payWantCap / 100) * 100;
      e.payWant = Math.min(cap, Math.round(e.payWant * CAREER_PARAMS.payWantUp / 100) * 100);
      e.payWantDay += CAREER_PARAMS.payReviewDays;
      const gapAfter = careerGapPct(e);
      if (gapAfter > CAREER_PARAMS.payGapFree) e.payWantHot = true;
      if (gapBefore <= CAREER_PARAMS.payGapFree && gapAfter > CAREER_PARAMS.payGapFree) {
        careerLogAdd(e, '期望月薪涨到 ' + _talentMoney(e.payWant) + '，比现月薪高 ' + Math.round(gapAfter) + '%');
        logFlow('薪酬', e.name + '（' + (deptById(e.dept) ? deptById(e.dept).name : e.dept) + ' · ' + e.pos + '）期望月薪涨到 ' + _talentMoney(e.payWant) + '，现月薪 ' + _talentMoney(e.salary) + '，差距拉开了，不处理容易被同行开高价带走');
      }
    }
  });
}
/* 员工档案里的职业发展卡（life.js 档案页挂载；文案只写人、钱和下一步） */
function careerCardHTML(e) {
  careerEnsure(e);
  const ix = careerStageIdx(e);
  const ladder = CAREER_RUNGS.map((s, i) => i === ix
    ? '<b style="color:#FFD98A">' + s + '（现在）</b>'
    : '<span style="color:var(--mut)">' + s + '</span>').join(' → ');
  const gap = careerGapPct(e);
  const gapText = gap > CAREER_PARAMS.payGapFree
    ? '<b style="color:#FF9D9D">期望比现月薪高 ' + Math.round(gap) + '%，差距再拉大他容易动摇，加薪或晋升能把人稳住</b>'
    : '期望和现月薪差距不大，心里还算踏实';
  const chk = careerExamCheck(e);
  const examText = chk.ok
    ? '可以考' + chk.nextLevel + ' · 评分 ' + chk.score.score + ' 分（' + CAREER_PARAMS.passScore + ' 分通过）' + (chk.pass ? '，分数已经够了' : '，还差 ' + Math.round((CAREER_PARAMS.passScore - chk.score.score) * 10) / 10 + ' 分，先培训再考更稳')
    : chk.reason;
  const run = careerTrainRun(e);
  const logRows = (e.careerLog || []).slice(0, 3).map(l => '<div class="kvR"><span>' + fmtDate(l.day) + '</span><b>' + l.text + '</b></div>').join('');
  return '<div class="miniCard glass"><h4>职业发展</h4>' +
    '<div style="font-size:12.5px;font-weight:800;line-height:1.8">' + ladder + '</div>' +
    '<div class="kvR"><span>期望月薪</span><b>' + _talentMoney(e.payWant) + '（现月薪 ' + _talentMoney(e.salary) + '）</b></div>' +
    '<div style="font-size:11.5px;font-weight:700;margin-top:4px;line-height:1.7">' + gapText + '。每满半年，他对月薪的期望都会往上走一截。</div>' +
    '<div class="kvR"><span>晋升考核</span><b>' + examText + '</b></div>' +
    '<div class="kvR"><span>已完成培训</span><b>' + (e.trainCount || 0) + ' 次' + (run ? ' · 晋升储备培训还剩 ' + Math.max(0, run.endDay - gDay) + ' 天结业' : '') + '</b></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:4px;line-height:1.7">考核看绩效、能力、在公司待的时长，参加培训能加分；通过后升一级、月薪涨 15%，原岗位空出来要补人。</div>' +
    logRows +
    '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap"><button class="actBtn" data-career-exam="' + e.id + '">发起晋升考核</button>' +
    (run ? '<button class="actBtn" disabled style="opacity:.45">培训中</button>' : '<button class="actBtn" data-career-train="' + e.id + '">安排储备培训（' + _talentMoney(CAREER_PARAMS.trainCost) + ' · ' + CAREER_PARAMS.trainDays + ' 天）</button>') + '</div></div>';
}
function careerCardBind(B, after) {
  if (!B || !B.querySelectorAll) return;
  B.querySelectorAll('[data-career-exam]').forEach(b => b.addEventListener('click', () => {
    const e = EMP.find(x => x.id === +b.getAttribute('data-career-exam')); if (e) careerExamAsk(e, after);
  }));
  B.querySelectorAll('[data-career-train]').forEach(b => b.addEventListener('click', () => {
    const e = EMP.find(x => x.id === +b.getAttribute('data-career-train')); if (e) careerTrainAsk(e, after);
  }));
}
let _attrDoneDay = -1;
function talentTick() {
  try { talentTrainingSettle(); } catch (err) {}
  try { careerDayTick(); } catch (err) {}
  try { orgDayTick(); } catch (err) {}
  if (!EMP || gDay % 30 !== 0 || _attrDoneDay === gDay) return;
  _attrDoneDay = gDay;
  if (typeof lifeAttrition === 'function') { lifeAttrition(); return; }
  const left = [];
  EMP.filter(e => e.risk === '高').forEach(e => { if ((e.id * 7 + gDay) % 100 < 12) left.push(e); });
  EMP.filter(e => e.risk === '中').forEach(e => { if ((e.id * 13 + gDay) % 100 < 3) left.push(e); });
  if (!left.length) return;
  left.forEach(e => empLeave(e, '因工作负荷与发展空间离职'));
  firePlanToast('💼', '本月人才流失 ' + left.length + ' 人：' + left.slice(0, 3).map(e => e.name).join('、') + (left.length > 3 ? '等' : ''), '离职多为高负荷岗位，建议关注工作负荷与薪资。');
}
/* ================= 组织调整（v2.30 人力深水区） =================
 * 三件事都动真格：
 * ① 部门合并/拆分：人、编制、月预算、项目、待审批一起随迁；合并后被并
 *    部门从总部名单消失，拆分新设一个中心（岗位、技能、薪资带宽一并
 *    登记，招聘/入职照常走）。一次性花费从现金扣，调整后 30 天过渡期
 *    部门效率打折、逐日回升，员工士气（满意度/压力/负荷）同步起伏。
 * ② 汇报线变更：每个中心向谁汇报可改（CEO 办公室/董事会/其他中心），
 *    审计风控中心独立向董事会汇报不可改；改完 14 天过渡期效率打折，
 *    上级中心带的人太多（非 CEO 办公室上级直管超过 4 个中心）或上级
 *    本身效率低，都会长期拖累下级效率；直达董事会 +1。
 * ③ 关键岗位继任：为每个中心总监指定继任人选，准备度随指定天数成长
 *    （每满 30 天 +1，上限 +10）；总监离职时准备度 ≥60 的继任者自动
 *    接任（月薪 ×1.2、过渡期按准备度打折），没人接得上则岗位空缺：
 *    部门效率 −8，且每天真扣一笔空缺损失（月预算的 1%/天），直到
 *    老板亲手任命新总监为止。
 * 状态挂 GAME.state.employees.org（同培训的存档路子，旧档无此键即
 * 14 大中心原样）；部门表的增减在 orgEnsure 里按记录重建，读档后
 * 第一次打开总部/人才或算效率时自动对齐。默认开局不建此键。 */
var ORG_PARAMS = {
  mergeBase: 30000, mergePerHead: 2000, mergeDays: 30, mergePenalty: 6,
  splitBase: 50000, splitPerHead: 2000, splitDays: 30, splitPenalty: 5,
  reportCost: 10000, reportDays: 14, reportPenalty: 3, spanFree: 4, spanCap: 4,
  succMinAbility: 65, succAutoReady: 60, succSalaryRate: 1.2,
  vacancyEffPenalty: 8, vacancyLossRate: 0.01, appointCost: 5000,
};
function _orgState(create) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.employees) return null;
    let o = GAME.state.employees.org;
    if (!o || typeof o !== 'object') {
      if (!create) return null;
      o = { seq: 0, merged: {}, splits: {}, reports: {}, succ: {}, transitions: [], vacancies: {}, lastDay: gDay, history: [] };
      GAME.state.employees.org = o;
      return o;
    }
    if (!o.merged) o.merged = {}; if (!o.splits) o.splits = {}; if (!o.reports) o.reports = {};
    if (!o.succ) o.succ = {}; if (!Array.isArray(o.transitions)) o.transitions = [];
    if (!o.vacancies) o.vacancies = {}; if (!Array.isArray(o.history)) o.history = [];
    if (typeof o.seq !== 'number') o.seq = 0;
    if (typeof o.lastDay !== 'number') o.lastDay = gDay;
    return o;
  } catch (err) { return null; }
}
function _orgCash() { try { return (GAME.sel && typeof GAME.sel.cash === 'function') ? GAME.sel.cash() : GAME.state.money.cash; } catch (err) { return 0; } }
function _orgSpend(amount, why) {
  if (amount <= 0) return true;
  try { return !!(GAME.mut && GAME.mut.money && GAME.mut.money.spend(amount, why)); } catch (err) { return false; }
}
function _orgMorale(es, sat, stress, wl) {
  es.forEach(e => {
    if (typeof e.satisfaction === 'number') e.satisfaction = Math.max(5, Math.min(98, e.satisfaction + sat));
    e.stress = Math.max(5, Math.min(98, (typeof e.stress === 'number' ? e.stress : 50) + stress));
    e.workload = Math.max(45, Math.min(140, (e.workload || 85) + wl));
  });
}
function _orgTransition(o, deptId, kind, days, penalty, label) {
  o.transitions = o.transitions.filter(t => !(t.deptId === deptId && t.kind === kind));
  o.transitions.push({ deptId, kind, startDay: gDay, untilDay: gDay + days, days, penalty, label });
}
function _orgHistory(o, text) { o.history.unshift({ day: gDay, text }); if (o.history.length > 20) o.history.length = 20; }
/* 按组织记录重建部门表（读档对齐）：被并部门移出、拆分新部门补回并登记
 * 岗位/技能/薪资带宽/使命/副职；已在表中的拆分部门把最新编制预算回写记录。 */
function orgEnsure() {
  const o = _orgState(false);
  if (!o || !EMP) return;
  Object.keys(o.splits).forEach(id => {
    const rec = o.splits[id];
    let d = deptById(id);
    if (!d) {
      d = JSON.parse(JSON.stringify(rec.dept));
      d.icon = d.id; d._x = null;
      DEPTS.push(d);
    } else {
      rec.dept.hc = d.hc; rec.dept.cap = d.cap || d.hc; rec.dept.budget = d.budget;
      rec.dept.used = d.used; rec.dept.lead = d.lead; rec.dept.eff = d.eff;
    }
    if (typeof DEPT_POS !== 'undefined' && !DEPT_POS[id]) DEPT_POS[id] = JSON.parse(JSON.stringify(rec.pos || []));
    if (!DEPT_SKILLS[id]) DEPT_SKILLS[id] = (rec.skills || []).slice();
    if (typeof DEPT_AVG_SAL !== 'undefined' && !DEPT_AVG_SAL[id]) DEPT_AVG_SAL[id] = rec.avgSal || 8500;
    if (typeof DEPT_MISSION !== 'undefined' && !DEPT_MISSION[id]) DEPT_MISSION[id] = rec.mission || '';
    if (typeof DEPT_VP !== 'undefined' && rec.vp && !DEPT_VP[id]) DEPT_VP[id] = rec.vp;
  });
  Object.keys(o.merged).forEach(id => {
    const ix = DEPTS.findIndex(d => d.id === id);
    if (ix >= 0) DEPTS.splice(ix, 1);
  });
}
function orgReportOf(deptId) {
  const o = _orgState(false);
  if (o && o.reports[deptId]) return o.reports[deptId];
  return (deptId === 'ceo' || deptId === 'aud') ? 'board' : 'ceo';
}
function orgBossName(bossId) {
  if (bossId === 'board') return '董事会';
  const d = deptById(bossId);
  return d ? d.name : '董事会';
}
/* 组织对部门效率的长期/过渡影响（默认开局恒为 0，不动既有数值） */
function orgEffMod(d) {
  const o = _orgState(false);
  if (!o || !d) return 0;
  let mod = 0;
  o.transitions.forEach(t => {
    if (t.deptId !== d.id || gDay >= t.untilDay) return;
    mod -= Math.round(t.penalty * (t.untilDay - gDay) / Math.max(1, t.days));
  });
  if (o.vacancies[d.id]) mod -= ORG_PARAMS.vacancyEffPenalty;
  const boss = orgReportOf(d.id);
  const changed = !!(o.reports[d.id]);
  if (changed && boss === 'board' && d.id !== 'ceo' && d.id !== 'aud') mod += 1;
  if (boss !== 'board' && boss !== 'ceo') {
    const bd = deptById(boss);
    if (bd) {
      const span = DEPTS.filter(x => orgReportOf(x.id) === boss).length;
      mod -= Math.min(ORG_PARAMS.spanCap, Math.max(0, span - ORG_PARAMS.spanFree));
      const be = (typeof bd.eff === 'number') ? bd.eff : 88;
      mod += be >= 90 ? 2 : be < 85 ? -2 : 0;
    }
  }
  return mod;
}
function orgMergeCheck(fromId, intoId) {
  seedTalent(); orgEnsure();
  const from = deptById(fromId), into = deptById(intoId);
  if (!from || !into) return { ok: false, reason: '没找到要合并的部门。' };
  if (fromId === intoId) return { ok: false, reason: '同一个部门不用合并。' };
  if (fromId === 'ceo' || intoId === 'ceo') return { ok: false, reason: 'CEO 办公室统筹全公司，不能并入其他中心，也不能把其他中心并进来。' };
  if (fromId === 'aud' || intoId === 'aud') return { ok: false, reason: '审计风控中心独立向董事会汇报，合并进去就查不了自己人了，这一步不能走。' };
  const people = deptEmps(fromId).length;
  const cost = ORG_PARAMS.mergeBase + people * ORG_PARAMS.mergePerHead;
  if (_orgCash() < cost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，把' + from.name + '并入' + into.name + '要花 ' + _talentMoney(cost) + '（搬迁、交接、安抚人心），还差 ' + _talentMoney(cost - _orgCash()) + '。', from, into, people, cost };
  return { ok: true, from, into, people, cost, days: ORG_PARAMS.mergeDays, penalty: ORG_PARAMS.mergePenalty };
}
function orgMerge(fromId, intoId) {
  const chk = orgMergeCheck(fromId, intoId);
  if (!chk.ok) return chk;
  if (!_orgSpend(chk.cost, '组织调整：' + chk.from.name + '并入' + chk.into.name)) return { ok: false, reason: '现金不够，这笔调整的钱没付出去，合并没办成。' };
  const o = _orgState(true), from = chk.from, into = chk.into;
  const moved = deptEmps(fromId);
  const oldLeadName = leadName(from);
  moved.forEach(e => { e.dept = intoId; });
  _orgMorale(moved, -6, 8, 5);
  const oldLead = moved.find(e => e.name === oldLeadName);
  if (oldLead && oldLead.level === '总监') { oldLead.level = '副总监'; _orgMorale([oldLead], -4, 4, 0); }
  into.hc += from.hc;
  into.cap = (into.cap || into.hc) + (from.cap || from.hc);
  into.used = Math.round((into.used * into.budget + from.used * from.budget) / Math.max(1, into.budget + from.budget));
  into.budget += from.budget;
  (from.proj || []).forEach(p => { if (!(into.proj || []).some(x => x[0] === p[0])) into.proj.push(p); });
  (from.appr || []).forEach(a => into.appr.push(a));
  (from.mods || []).forEach(m => { if (!m.sp || !(into.mods || []).some(x => x.sp === m.sp)) into.mods.push(m); });
  if (typeof DEPT_POS !== 'undefined') {
    (DEPT_POS[fromId] || []).forEach(p => {
      const hit = (DEPT_POS[intoId] || []).find(x => x[0] === p[0]);
      if (hit) { hit[1] += p[1]; hit[2] += p[2]; } else DEPT_POS[intoId].push(p.slice());
    });
  }
  (DEPT_SKILLS[fromId] || []).forEach(s => { if (!DEPT_SKILLS[intoId].includes(s)) DEPT_SKILLS[intoId].push(s); });
  try { if (typeof XPROJ2 !== 'undefined' && XPROJ2) XPROJ2.forEach(p => { if (p.dept === from.name) p.dept = into.name; (p.tasks || []).forEach(t => { if (t.dept === from.name) t.dept = into.name; }); }); } catch (err) {}
  try { if (typeof XTASK !== 'undefined' && XTASK) XTASK.forEach(t => { if (t.dept === from.name) t.dept = into.name; }); } catch (err) {}
  try { if (typeof APPR !== 'undefined' && APPR) APPR.forEach(a => { if (a.dept === from.name) a.dept = into.name; }); } catch (err) {}
  Object.keys(o.reports).forEach(k => { if (o.reports[k] === fromId) o.reports[k] = intoId; });
  delete o.reports[fromId]; delete o.succ[fromId]; delete o.vacancies[fromId];
  if (o.splits[fromId]) delete o.splits[fromId];
  o.merged[fromId] = { into: intoId, name: from.name, day: gDay };
  DEPTS.splice(DEPTS.findIndex(d => d.id === fromId), 1);
  into._x = null;
  _orgTransition(o, intoId, 'merge', ORG_PARAMS.mergeDays, ORG_PARAMS.mergePenalty, from.name + '并入后的磨合');
  const text = from.name + '并入' + into.name + '：' + chk.people + ' 人、编制 ' + from.hc + ' 人、月预算 ¥' + from.budget + ' 万与在手项目一并随迁，花费 ' + _talentMoney(chk.cost) + '，磨合期 ' + ORG_PARAMS.mergeDays + ' 天';
  _orgHistory(o, text);
  logFlow('组织调整', text);
  try { if (typeof histRecord === 'function') histRecord('组织', from.name + '并入' + into.name, text, -chk.cost); } catch (err) {}
  if (typeof feedAdd === 'function') { try { feedAdd(into.name, leadName(into), from.name + '整体并入，' + chk.people + ' 位同事从今天起在' + into.name + '办公', '人事'); } catch (err) {} }
  return { ok: true, from: from.name, into: into.name, people: chk.people, cost: chk.cost, days: ORG_PARAMS.mergeDays, deptCount: DEPTS.length };
}
function orgSplitCheck(deptId, name, positions) {
  seedTalent(); orgEnsure();
  const d = deptById(deptId);
  if (!d) return { ok: false, reason: '没找到要拆分的部门。' };
  if (deptId === 'ceo') return { ok: false, reason: 'CEO 办公室就这么几个人，拆不开。' };
  if (deptId === 'aud') return { ok: false, reason: '审计风控中心独立向董事会汇报，拆开就没人能完整查一件事了。' };
  const nm = String(name || '').trim();
  if (!nm) return { ok: false, reason: '先给新中心起个名字。' };
  if (DEPTS.some(x => x.name === nm)) return { ok: false, reason: '已经有「' + nm + '」了，换个名字。' };
  const posAll = (typeof DEPT_POS !== 'undefined' && DEPT_POS[deptId]) || [];
  const pos = (positions || []).filter(p => posAll.some(x => x[0] === p));
  if (!pos.length) return { ok: false, reason: '至少选一个岗位拆出去，新中心不能是空壳。' };
  if (pos.length >= posAll.length) return { ok: false, reason: '岗位全拆出去，' + d.name + '就剩个空名了——那是改名，不是拆分。' };
  const moved = deptEmps(deptId).filter(e => pos.includes((e.slot || '').replace(/·晋升岗$/, '')));
  const stay = deptEmps(deptId).length - moved.length;
  if (moved.length < 2) return { ok: false, reason: '选中的岗位只有 ' + moved.length + ' 人，新中心至少要有 2 个人才立得起来。' };
  if (stay < 2) return { ok: false, reason: '拆完' + d.name + '只剩 ' + stay + ' 人，原部门也要留得住人。' };
  const cost = ORG_PARAMS.splitBase + moved.length * ORG_PARAMS.splitPerHead;
  if (_orgCash() < cost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，从' + d.name + '拆出「' + nm + '」要花 ' + _talentMoney(cost) + '（新设岗位、交接、办公安排），还差 ' + _talentMoney(cost - _orgCash()) + '。', dept: d, name: nm, positions: pos, people: moved.length, cost };
  return { ok: true, dept: d, name: nm, positions: pos, people: moved.length, cost, days: ORG_PARAMS.splitDays, penalty: ORG_PARAMS.splitPenalty };
}
function orgSplit(deptId, name, positions) {
  const chk = orgSplitCheck(deptId, name, positions);
  if (!chk.ok) return chk;
  if (!_orgSpend(chk.cost, '组织调整：从' + chk.dept.name + '拆出' + chk.name)) return { ok: false, reason: '现金不够，这笔调整的钱没付出去，拆分没办成。' };
  const o = _orgState(true), d = chk.dept;
  const id = 'sp' + (++o.seq);
  const posAll = DEPT_POS[deptId] || [];
  const movedPos = posAll.filter(p => chk.positions.includes(p[0])).map(p => p.slice());
  const movedHc = movedPos.reduce((n, p) => n + p[1], 0);
  const movedBudget = Math.max(1, Math.round(d.budget * movedHc / Math.max(1, d.hc)));
  const moved = deptEmps(deptId).filter(e => chk.positions.includes((e.slot || '').replace(/·晋升岗$/, '')));
  moved.forEach(e => { e.dept = id; });
  _orgMorale(moved, -4, 6, 5);
  const ranked = moved.slice().sort((a, b) => (b.ability + b.perf) - (a.ability + a.perf));
  const newLead = ranked[0], newVp = ranked[1];
  const oldSalary = newLead.salary;
  newLead.level = '总监';
  newLead.salary = Math.round(newLead.salary * 1.15 / 100) * 100;
  if (newVp && newVp.level !== '总监') newVp.level = '副总监';
  const nd = {
    id, icon: id, name: chk.name, lead: newLead.name + ' · ' + chk.name.replace(/中心$/, '') + '总监',
    hc: movedHc, cap: movedHc + Math.max(2, Math.round(movedHc * 0.15)),
    budget: movedBudget, used: d.used, eff: d.eff,
    kpis: [['编制', movedHc + ' 人'], ['在岗', moved.length + ' 人'], ['月预算', '¥' + movedBudget + ' 万'], ['负责人', newLead.name]],
    mods: [{ t: '本部门工作', rows: [['从' + d.name + '拆出', chk.positions.join('、'), ''], ['在岗人数', moved.length + ' 人', ''], ['月预算', '¥' + movedBudget + ' 万', '']] }],
    appr: [], proj: [['新部门组建与交接', 10]],
  };
  d.hc -= movedHc; d.cap = Math.max(d.hc, (d.cap || d.hc) - movedHc); d.budget -= movedBudget; d._x = null;
  DEPT_POS[deptId] = posAll.filter(p => !chk.positions.includes(p[0]));
  DEPT_POS[id] = movedPos;
  DEPT_SKILLS[id] = (DEPT_SKILLS[deptId] || []).slice();
  const rec = {
    dept: JSON.parse(JSON.stringify(nd)), pos: movedPos,
    skills: DEPT_SKILLS[id].slice(),
    avgSal: (typeof DEPT_AVG_SAL !== 'undefined' && DEPT_AVG_SAL[deptId]) || 8500,
    mission: '把' + chk.name + '这摊事单独扛起来，先把交接过来的活儿接稳。',
    vp: newVp ? newVp.name : '', from: deptId, day: gDay,
  };
  o.splits[id] = rec;
  if (typeof DEPT_AVG_SAL !== 'undefined') DEPT_AVG_SAL[id] = rec.avgSal;
  if (typeof DEPT_MISSION !== 'undefined') DEPT_MISSION[id] = rec.mission;
  if (typeof DEPT_VP !== 'undefined' && rec.vp) DEPT_VP[id] = rec.vp;
  DEPTS.push(nd);
  _orgTransition(o, id, 'split', ORG_PARAMS.splitDays, ORG_PARAMS.splitPenalty, '新部门组建磨合');
  _orgTransition(o, deptId, 'split', ORG_PARAMS.splitDays, ORG_PARAMS.splitPenalty, '拆分后的交接磨合');
  const text = '从' + d.name + '拆出「' + chk.name + '」：' + chk.positions.join('、') + '共 ' + moved.length + ' 人随迁，' + newLead.name + '任总监（月薪 ' + _talentMoney(oldSalary) + ' → ' + _talentMoney(newLead.salary) + '），编制 ' + movedHc + ' 人、月预算 ¥' + movedBudget + ' 万一并划出，花费 ' + _talentMoney(chk.cost) + '，磨合期 ' + ORG_PARAMS.splitDays + ' 天';
  _orgHistory(o, text);
  logFlow('组织调整', text);
  try { if (typeof histRecord === 'function') histRecord('组织', '从' + d.name + '拆出「' + chk.name + '」', text, -chk.cost); } catch (err) {}
  if (typeof feedAdd === 'function') { try { feedAdd(chk.name, newLead.name, chk.name + '今天挂牌，' + moved.length + ' 位同事从' + d.name + '搬过来', '人事'); } catch (err) {} }
  return { ok: true, id, name: chk.name, from: d.name, people: moved.length, hc: movedHc, budget: movedBudget, cost: chk.cost, days: ORG_PARAMS.splitDays, lead: newLead.name, deptCount: DEPTS.length };
}
function orgSetReportCheck(deptId, bossId) {
  seedTalent(); orgEnsure();
  const d = deptById(deptId);
  if (!d) return { ok: false, reason: '没找到这个部门。' };
  if (deptId === 'ceo') return { ok: false, reason: 'CEO 办公室向董事会汇报，这是定死的。' };
  if (deptId === 'aud') return { ok: false, reason: '审计风控中心独立向董事会汇报，改到谁手下都查不了谁。' };
  if (bossId !== 'board' && !deptById(bossId)) return { ok: false, reason: '没找到要汇报的部门。' };
  if (bossId === deptId) return { ok: false, reason: d.name + '不能向自己汇报。' };
  if (bossId === 'aud') return { ok: false, reason: '审计风控中心是查账的，不能管业务部门。' };
  let cur = bossId, guard = 0;
  while (cur && cur !== 'board' && guard++ < 30) {
    if (cur === deptId) return { ok: false, reason: orgBossName(bossId) + '本来就向' + d.name + '汇报，再反过来就成死循环了。' };
    cur = orgReportOf(cur);
  }
  if (orgReportOf(deptId) === bossId) return { ok: false, reason: d.name + '现在就向' + orgBossName(bossId) + '汇报，不用改。' };
  if (_orgCash() < ORG_PARAMS.reportCost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，改汇报线要发文、交接、重新对接，花费 ' + _talentMoney(ORG_PARAMS.reportCost) + '，还差 ' + _talentMoney(ORG_PARAMS.reportCost - _orgCash()) + '。', dept: d, bossId, cost: ORG_PARAMS.reportCost };
  return { ok: true, dept: d, bossId, bossName: orgBossName(bossId), fromName: orgBossName(orgReportOf(deptId)), cost: ORG_PARAMS.reportCost, days: ORG_PARAMS.reportDays, penalty: ORG_PARAMS.reportPenalty };
}
function orgSetReport(deptId, bossId) {
  const chk = orgSetReportCheck(deptId, bossId);
  if (!chk.ok) return chk;
  if (!_orgSpend(chk.cost, '组织调整：' + chk.dept.name + '汇报线变更')) return { ok: false, reason: '现金不够，这笔调整的钱没付出去，汇报线没改成。' };
  const o = _orgState(true);
  o.reports[deptId] = bossId;
  const bossDept = deptById(bossId);
  _orgMorale(deptEmps(deptId), bossDept && bossDept.eff >= 90 ? 2 : -3, 4, 3);
  _orgTransition(o, deptId, 'report', ORG_PARAMS.reportDays, ORG_PARAMS.reportPenalty, '汇报线变更后的对接磨合');
  const text = chk.dept.name + '改向' + chk.bossName + '汇报（原来向' + chk.fromName + '汇报），花费 ' + _talentMoney(chk.cost) + '，对接磨合 ' + ORG_PARAMS.reportDays + ' 天';
  _orgHistory(o, text);
  logFlow('组织调整', text);
  try { if (typeof histRecord === 'function') histRecord('组织', chk.dept.name + '改向' + chk.bossName + '汇报', text, -chk.cost); } catch (err) {}
  return { ok: true, dept: chk.dept.name, bossName: chk.bossName, fromName: chk.fromName, cost: chk.cost, days: ORG_PARAMS.reportDays, effMod: orgEffMod(chk.dept) };
}
function orgSuccReadiness(e, sinceDay) {
  if (!e) return 0;
  const base = Math.round(e.ability * 0.5 + e.yrs * 2 + e.perf * 0.3);
  const grown = sinceDay ? Math.min(10, Math.floor(Math.max(0, gDay - sinceDay) / 30)) : 0;
  return Math.max(40, Math.min(98, base + grown));
}
function orgSuccView(deptId) {
  const o = _orgState(false);
  const rec = o && o.succ[deptId];
  if (!rec) return null;
  const e = EMP ? EMP.find(x => x.id === rec.empId) : null;
  if (!e || e.dept !== deptId) return { empId: rec.empId, name: rec.name, gone: true, readiness: 0, sinceDay: rec.day };
  return { empId: e.id, name: e.name, pos: e.pos, readiness: orgSuccReadiness(e, rec.day), sinceDay: rec.day, emp: e };
}
function orgSetSucc(deptId, empId) {
  seedTalent(); orgEnsure();
  const d = deptById(deptId);
  if (!d) return { ok: false, reason: '没找到这个部门。' };
  const e = EMP.find(x => x.id === empId);
  if (!e) return { ok: false, reason: '没找到这位员工。' };
  if (e.dept !== deptId) return { ok: false, reason: e.name + '不在' + d.name + '，继任者得是本部门的人。' };
  if (e.level === '总监') return { ok: false, reason: e.name + '已经是' + d.name + '总监了，不用再指定自己接自己的班。' };
  if (e.ability < ORG_PARAMS.succMinAbility) return { ok: false, reason: e.name + '能力 ' + e.ability + ' 分，扛一个中心至少要 ' + ORG_PARAMS.succMinAbility + ' 分，先培养再指定。' };
  const o = _orgState(true);
  const prev = o.succ[deptId];
  if (prev && prev.empId !== empId) { const pe = EMP.find(x => x.id === prev.empId); if (pe && pe.succ === '已指定') pe.succ = ''; }
  o.succ[deptId] = { empId: e.id, name: e.name, day: gDay };
  e.succ = '已指定';
  const readiness = orgSuccReadiness(e, gDay);
  logFlow('任免', '指定 ' + e.name + ' 为 ' + d.name + '总监继任者（准备度 ' + readiness + '%，每培养满 30 天再涨 1 个点）');
  return { ok: true, dept: d.name, name: e.name, readiness };
}
/* 总监离职后的接任/空缺（empLeave 调用，e 已从花名册移除） */
function orgOnLeadLeave(d, e) {
  if (!d || !e || e.level !== '总监') return null;
  const o = _orgState(true);
  const view = orgSuccView(d.id);
  if (view && !view.gone && view.readiness >= ORG_PARAMS.succAutoReady) {
    const nw = view.emp, oldSalary = nw.salary;
    nw.level = '总监';
    nw.pos = ((typeof DEPT_POS !== 'undefined' && DEPT_POS[d.id]) || [])[0] ? DEPT_POS[d.id][0][0] : nw.pos;
    nw.slot = nw.pos;
    nw.salary = Math.round(nw.salary * ORG_PARAMS.succSalaryRate / 100) * 100;
    nw.succ = '';
    d.lead = nw.name + ' · ' + leadRole(d); d._x = null;
    delete o.succ[d.id]; delete o.vacancies[d.id];
    const penalty = Math.max(1, Math.round((100 - view.readiness) / 10));
    _orgTransition(o, d.id, 'succession', 14, penalty, '新总监接任磨合');
    const text = e.name + '离职，继任者 ' + nw.name + ' 当天接任' + d.name + '总监（准备度 ' + view.readiness + '%，月薪 ' + _talentMoney(oldSalary) + ' → ' + _talentMoney(nw.salary) + '），磨合 14 天';
    _orgHistory(o, text); logFlow('任免', text);
    if (typeof feedAdd === 'function') { try { feedAdd(d.name, nw.name, '接任' + d.name + '总监，' + e.name + '的工作从今天起由他接手', '人事'); } catch (err) {} }
    return { ok: true, mode: '接任', name: nw.name, readiness: view.readiness, penalty };
  }
  const lossPerDay = Math.round(d.budget * 10000 * ORG_PARAMS.vacancyLossRate);
  o.vacancies[d.id] = { role: leadRole(d), sinceDay: gDay, lossPerDay, chargedThrough: gDay, totalLoss: 0, prevLead: e.name };
  d.lead = '暂缺 · 待任命'; d._x = null;
  const why = view && !view.gone ? '继任者 ' + view.name + ' 准备度只有 ' + view.readiness + '%，还接不住' : '没有指定继任者';
  const text = d.name + '总监 ' + e.name + ' 离职，' + why + '，岗位空缺：部门效率先降 ' + ORG_PARAMS.vacancyEffPenalty + ' 分，没人拍板的事每天约损失 ' + _talentMoney(lossPerDay) + '，尽快任命新总监';
  _orgHistory(o, text); logFlow('任免', text);
  if (typeof feedAdd === 'function') { try { feedAdd(d.name, leadName(d) || d.name, '总监岗位空缺，' + why + '，等老板任命新人', '人事'); } catch (err) {} }
  return { ok: true, mode: '空缺', lossPerDay, readiness: view ? view.readiness : 0 };
}
function orgAppoint(deptId, empId) {
  seedTalent(); orgEnsure();
  const d = deptById(deptId);
  if (!d) return { ok: false, reason: '没找到这个部门。' };
  const o = _orgState(false);
  if (!o || !o.vacancies[deptId]) return { ok: false, reason: d.name + '总监岗位没空缺，不用在这里任命。' };
  const e = EMP.find(x => x.id === empId);
  if (!e || e.dept !== deptId) return { ok: false, reason: '任命的人得是' + d.name + '在册的员工。' };
  if (e.level === '总监') return { ok: false, reason: e.name + '已经是总监了。' };
  if (_orgCash() < ORG_PARAMS.appointCost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，任命交接要花 ' + _talentMoney(ORG_PARAMS.appointCost) + '，还差 ' + _talentMoney(ORG_PARAMS.appointCost - _orgCash()) + '。' };
  if (!_orgSpend(ORG_PARAMS.appointCost, '组织调整：任命' + d.name + '总监')) return { ok: false, reason: '现金不够，任命没办成。' };
  const vac = o.vacancies[deptId];
  const readiness = orgSuccReadiness(e, null);
  const oldSalary = e.salary;
  e.level = '总监';
  e.pos = ((typeof DEPT_POS !== 'undefined' && DEPT_POS[d.id]) || [])[0] ? DEPT_POS[d.id][0][0] : e.pos;
  e.slot = e.pos;
  e.salary = Math.round(e.salary * ORG_PARAMS.succSalaryRate / 100) * 100;
  e.succ = '';
  d.lead = e.name + ' · ' + (vac.role || (d.name.replace(/中心$/, '') + '总监')); d._x = null;
  delete o.vacancies[deptId];
  if (o.succ[deptId] && o.succ[deptId].empId === e.id) delete o.succ[deptId];
  const penalty = Math.max(1, Math.round((100 - readiness) / 10));
  _orgTransition(o, d.id, 'succession', 14, penalty, '新总监接任磨合');
  const text = '任命 ' + e.name + ' 为' + d.name + '总监（准备度 ' + readiness + '%，月薪 ' + _talentMoney(oldSalary) + ' → ' + _talentMoney(e.salary) + '），空缺 ' + (gDay - vac.sinceDay) + ' 天共损失 ' + _talentMoney(vac.totalLoss || 0) + '，磨合 14 天';
  _orgHistory(o, text); logFlow('任免', text);
  return { ok: true, dept: d.name, name: e.name, readiness, vacancyDays: gDay - vac.sinceDay, totalLoss: vac.totalLoss || 0, cost: ORG_PARAMS.appointCost };
}
/* 日界结算：过渡期到期清理、空缺损失逐日真扣（快进多天一次补齐不重复） */
function orgDayTick() {
  const o = _orgState(false);
  if (!o) return;
  orgEnsure();
  o.transitions = o.transitions.filter(t => gDay < t.untilDay);
  Object.keys(o.vacancies).forEach(deptId => {
    const vac = o.vacancies[deptId], d = deptById(deptId);
    if (!d) { delete o.vacancies[deptId]; return; }
    const days = gDay - (vac.chargedThrough || vac.sinceDay);
    if (days <= 0) return;
    const amount = days * (vac.lossPerDay || 0);
    if (amount > 0 && _orgSpend(amount, '总监空缺损失：' + d.name)) {
      vac.totalLoss = (vac.totalLoss || 0) + amount;
      vac.chargedThrough = gDay;
      logFlow('任免', d.name + '总监空缺第 ' + (gDay - vac.sinceDay) + ' 天，没人拍板耽误的事损失 ' + _talentMoney(amount) + '（累计 ' + _talentMoney(vac.totalLoss) + '）');
    }
  });
  o.lastDay = gDay;
}
/* 组织调整操作卡（组织编制页）：合并、拆分、汇报线都在这里发起，
 * 点之前先把花费、随迁人数、磨合天数摆明，确认了才真办。 */
var _orgSplitDeptId = 'ops';
function _orgDeptOptions(excludeIds, selectedId) {
  return DEPTS.filter(d => !excludeIds.includes(d.id)).map(d => '<option value="' + d.id + '"' + (d.id === selectedId ? ' selected' : '') + '>' + d.name + '（' + deptStaffed(d.id) + ' 人）</option>').join('');
}
function orgAdjustHTML() {
  seedTalent(); orgEnsure();
  const o = _orgState(false);
  const selStyle = 'background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:7px;font:inherit;font-size:12.5px';
  const note = 'font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7';
  if (!deptById(_orgSplitDeptId) || _orgSplitDeptId === 'ceo' || _orgSplitDeptId === 'aud') _orgSplitDeptId = (DEPTS.find(d => d.id !== 'ceo' && d.id !== 'aud') || DEPTS[0]).id;
  const splitDept = deptById(_orgSplitDeptId);
  const splitPos = ((typeof DEPT_POS !== 'undefined' && DEPT_POS[_orgSplitDeptId]) || []).map(p => '<label style="display:inline-flex;gap:5px;align-items:center;margin:0 12px 7px 0;font-size:12.5px;font-weight:700;color:#EAF2FB"><input type="checkbox" data-org-pos="' + p[0] + '"> ' + p[0] + '（编制 ' + p[1] + ' 人）</label>').join('');
  const trans = o ? o.transitions.filter(t => gDay < t.untilDay) : [];
  const vacs = o ? Object.keys(o.vacancies) : [];
  const statusCard = (trans.length || vacs.length || (o && o.history.length))
    ? '<div class="miniCard glass"><h4>正在磨合与空缺</h4>' +
      vacs.map(id => { const v = o.vacancies[id], d = deptById(id); return '<div class="kvR"><span style="color:#FF9D9D">' + (d ? d.name : id) + '总监空缺 ' + (gDay - v.sinceDay) + ' 天</span><b>每天损失 ' + _talentMoney(v.lossPerDay) + ' · 累计 ' + _talentMoney(v.totalLoss || 0) + '，去「管理层与继任」任命新人</b></div>'; }).join('') +
      trans.map(t => { const d = deptById(t.deptId); return '<div class="kvR"><span>' + (d ? d.name : t.deptId) + ' · ' + t.label + '</span><b>还剩 ' + (t.untilDay - gDay) + ' 天，效率少 ' + Math.round(t.penalty * (t.untilDay - gDay) / Math.max(1, t.days)) + ' 分并逐日回升</b></div>'; }).join('') +
      (o && o.history.length ? o.history.slice(0, 5).map(h => '<div class="kvR"><span>' + fmtDate(h.day) + '</span><b>' + h.text + '</b></div>').join('') : '') + '</div>'
    : '';
  return statusCard +
    '<div class="miniCard glass"><h4>部门合并</h4>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><select id="orgMergeFrom" style="' + selStyle + '">' + _orgDeptOptions(['ceo', 'aud'], 'cs') + '</select><span style="font-weight:800;color:var(--mut)">并入</span><select id="orgMergeInto" style="' + selStyle + '">' + _orgDeptOptions(['ceo', 'aud'], 'ops') + '</select><button class="actBtn" data-org-merge="1">发起合并</button></div>' +
    '<div style="' + note + '">被并部门的人、编制、月预算和在手项目全部随迁到新部门，原总监改任副总监。花费 ' + _talentMoney(ORG_PARAMS.mergeBase) + ' 起、每随迁一人再加 ' + _talentMoney(ORG_PARAMS.mergePerHead) + '，从现金里扣；合并后磨合 ' + ORG_PARAMS.mergeDays + ' 天，部门效率先降 ' + ORG_PARAMS.mergePenalty + ' 分再逐日回升，同事们也要适应一阵子。CEO 办公室与审计风控中心不能参与合并。</div></div>' +
    '<div class="miniCard glass"><h4>部门拆分</h4>' +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-bottom:9px"><select id="orgSplitDept" style="' + selStyle + '">' + _orgDeptOptions(['ceo', 'aud'], _orgSplitDeptId) + '</select><span style="font-weight:800;color:var(--mut)">拆出新中心</span><input id="orgSplitName" placeholder="新中心名字，如：会员运营中心" style="' + selStyle + ';min-width:210px"><button class="actBtn" data-org-split="1">发起拆分</button></div>' +
    '<div>' + splitPos + '</div>' +
    '<div style="' + note + '">勾选要拆出去的岗位，这些岗位的人、编制和相应月预算划到新中心，能力最强的一位任新中心总监并涨薪。花费 ' + _talentMoney(ORG_PARAMS.splitBase) + ' 起、每随迁一人再加 ' + _talentMoney(ORG_PARAMS.splitPerHead) + '；两边磨合 ' + ORG_PARAMS.splitDays + ' 天，效率先降 ' + ORG_PARAMS.splitPenalty + ' 分再逐日回升。' + (splitDept ? splitDept.name + '现在 ' + deptStaffed(splitDept.id) + ' 人，拆完两边都至少要留 2 个人。' : '') + '</div></div>' +
    '<div class="miniCard glass"><h4>汇报线</h4>' +
    DEPTS.filter(d => d.id !== 'ceo' && d.id !== 'aud').map(d => {
      const boss = orgReportOf(d.id);
      const opts = ['<option value="board"' + (boss === 'board' ? ' selected' : '') + '>董事会</option>'].concat(DEPTS.filter(x => x.id !== d.id && x.id !== 'aud').map(x => '<option value="' + x.id + '"' + (boss === x.id ? ' selected' : '') + '>' + x.name + '</option>')).join('');
      return '<div class="kvR"><span>' + d.name + ' · 现在向<b style="color:#FFD98A">' + orgBossName(boss) + '</b>汇报</span><span style="display:inline-flex;gap:6px;align-items:center"><select data-org-boss="' + d.id + '" style="' + selStyle + ';padding:5px">' + opts + '</select><button class="actBtn" data-org-report="' + d.id + '">调整</button></span></div>';
    }).join('') +
    '<div style="' + note + '">改一次汇报线花费 ' + _talentMoney(ORG_PARAMS.reportCost) + '，对接磨合 ' + ORG_PARAMS.reportDays + ' 天、效率先降 ' + ORG_PARAMS.reportPenalty + ' 分再逐日回升。直达董事会的中心效率 +1 分；挂到效率 90 分以上的中心名下 +2 分、85 分以下 −2 分；一个中心直管超过 ' + ORG_PARAMS.spanFree + ' 个中心（CEO 办公室除外），多管一个，下级效率少 1 分。审计风控中心独立向董事会汇报，不在这里改。</div></div>';
}
function orgAdjustBind(B) {
  const val = sel => { const el = B.querySelector(sel); return el ? el.value : ''; };
  const splitSel = B.querySelector('#orgSplitDept');
  if (splitSel) splitSel.addEventListener('change', () => { _orgSplitDeptId = splitSel.value; renderSection('hr', '组织编制'); });
  B.querySelectorAll('[data-org-merge]').forEach(b => b.addEventListener('click', () => {
    const chk = orgMergeCheck(val('#orgMergeFrom'), val('#orgMergeInto'));
    if (!chk.ok) { toastMsg(chk.reason); return; }
    if (!_talentConfirm('把' + chk.from.name + '整体并入' + chk.into.name + '？\n' + chk.people + ' 人、编制 ' + chk.from.hc + ' 人、月预算 ¥' + chk.from.budget + ' 万和在手项目全部随迁，' + chk.from.name + '从总部名单里消失，原总监改任副总监。\n花费 ' + _talentMoney(chk.cost) + '，现在就从现金里扣；磨合 ' + chk.days + ' 天，' + chk.into.name + '效率先降 ' + chk.penalty + ' 分再逐日回升。')) return;
    const r = orgMerge(val('#orgMergeFrom'), val('#orgMergeInto'));
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ ' + r.from + '已并入' + r.into + '，' + r.people + ' 人随迁，总部现在 ' + r.deptCount + ' 大中心，磨合 ' + r.days + ' 天。');
    renderSection('hr', '组织编制');
  }));
  B.querySelectorAll('[data-org-split]').forEach(b => b.addEventListener('click', () => {
    const positions = [];
    B.querySelectorAll('[data-org-pos]').forEach(c => { if (c.checked) positions.push(c.getAttribute('data-org-pos')); });
    const chk = orgSplitCheck(val('#orgSplitDept'), val('#orgSplitName'), positions);
    if (!chk.ok) { toastMsg(chk.reason); return; }
    if (!_talentConfirm('从' + chk.dept.name + '拆出「' + chk.name + '」？\n' + chk.positions.join('、') + '共 ' + chk.people + ' 人随迁，编制和月预算按岗位划出，能力最强的一位任新中心总监并涨薪。\n花费 ' + _talentMoney(chk.cost) + '，现在就从现金里扣；两边磨合 ' + chk.days + ' 天，效率先降 ' + chk.penalty + ' 分再逐日回升。')) return;
    const r = orgSplit(val('#orgSplitDept'), val('#orgSplitName'), positions);
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ 「' + r.name + '」已从' + r.from + '拆出，' + r.lead + '任总监，总部现在 ' + r.deptCount + ' 大中心，磨合 ' + r.days + ' 天。');
    renderSection('hr', '组织编制');
  }));
  B.querySelectorAll('[data-org-report]').forEach(b => b.addEventListener('click', () => {
    const deptId = b.getAttribute('data-org-report');
    let bossId = '';
    B.querySelectorAll('[data-org-boss]').forEach(sel => { if (sel.getAttribute('data-org-boss') === deptId) bossId = sel.value; });
    const chk = orgSetReportCheck(deptId, bossId);
    if (!chk.ok) { toastMsg(chk.reason); return; }
    if (!_talentConfirm(chk.dept.name + '改向' + chk.bossName + '汇报（原来向' + chk.fromName + '汇报）？\n花费 ' + _talentMoney(chk.cost) + '，对接磨合 ' + chk.days + ' 天，效率先降 ' + chk.penalty + ' 分再逐日回升；之后长期受上级效率与直管多少影响。')) return;
    const r = orgSetReport(deptId, bossId);
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ ' + r.dept + '已改向' + r.bossName + '汇报，对接磨合 ' + r.days + ' 天。');
    renderSection('hr', '组织编制');
  }));
}
/* ================= 人才管理（升级） ================= */
function secHR(B, tab) {
  seedTalent(); orgEnsure(); orgDayTick();
  talentTrainingSettle(); /* 打开人才管理时先把到期的培训结业（日界没赶上也不丢） */
  setTabs(['人才总览', '员工档案', '招聘与空缺', '组织编制', '管理层与继任', '薪酬与协作', '企业生态', '排班培训'], tab);
  const totStaff = EMP.length, totCost = EMP.reduce((n, e) => n + e.salary, 0);
  const avgAb = Math.round(EMP.reduce((n, e) => n + e.ability, 0) / totStaff), avgPf = Math.round(EMP.reduce((n, e) => n + e.perf, 0) / totStaff);
  const avgAt = (DEPTS.reduce((n, d) => n + deptAttrition(d), 0) / DEPTS.length).toFixed(1);
  $('#sheetSub').textContent = '总部 ' + totStaff + ' 人 · 月人力成本 ¥' + (totCost / 10000).toFixed(1) + ' 万 · 平均能力 ' + avgAb;
  if (tab === '人才总览') {
    B.innerHTML = '<div class="kpiRow">' + [['总部在岗', totStaff + '<small> 人</small>', '编制 ' + DEPTS.reduce((n, d) => n + d.hc, 0) + ' 人 · 在岗率 ' + Math.round(totStaff / DEPTS.reduce((n, d) => n + d.hc, 0) * 100) + '%'], ['平均能力', avgAb + '<small> 分</small>', '平均绩效 ' + avgPf + ' 分'], ['月人力成本', '¥' + (totCost / 10000).toFixed(1) + '<small> 万</small>', '人均 ¥' + Math.round(totCost / totStaff).toLocaleString() + ' · 总部 ' + totStaff + ' 人'], ['平均月流失率', avgAt + '<small> %</small>', '行业均值 3.4% · 留意负荷高的部门'], ['平均工作负荷', Math.round(EMP.reduce((n, e) => n + e.workload, 0) / totStaff) + '<small> %</small>', '超过 115% 为高负荷'], ['协作效率均值', Math.round(DEPTS.reduce((n, d) => n + deptCollabIdx(d), 0) / DEPTS.length) + '<small> 分</small>', '跨部门共享项目越多越高']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
      plCard('部门人力健康', [{ t: '部门' }, { t: '编制 / 在岗 / 空缺', r: 1 }, { t: '平均能力', r: 1 }, { t: '平均负荷', r: 1 }, { t: '效率（实时）', r: 1 }, { t: '月流失率', r: 1 }, { t: '协作', r: 1 }, { t: '状态' }], DEPTS.map(d => { const st = deptStaffed(d.id), at = deptAttrition(d), ef = deptEffLive(d); return [d.name, d.hc + ' / ' + st + ' / ' + Math.max(0, d.hc - st), deptAvgAbility(d) + ' 分', deptAvgWorkload(d) + '%', '<b style="color:' + (ef >= 88 ? '#7BC98F' : ef >= 78 ? '#F5C86B' : '#FF9D9D') + '">' + ef + '</b>', at + '%', deptCollabIdx(d) + ' 分', ef < 78 || at > 3 ? '<span class="pill warn">关注</span>' : '<span class="pill">健康</span>']; })) +
      plCard('离职风险 · 前 5 名', [{ t: '员工' }, { t: '部门 / 岗位' }, { t: '能力', r: 1 }, { t: '负荷', r: 1 }, { t: '绩效', r: 1 }, { t: '风险' }, { t: '' }], EMP.filter(e => e.risk === '高').sort((a, b) => b.workload - a.workload).slice(0, 5).map(e => [portraitImg(e, 24) + ' ' + '<span data-prof="' + e.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + e.name + '</span>' + _poachPill(e), deptById(e.dept).name + ' · ' + e.pos, e.ability + ' 分', '<b style="color:#FF9D9D">' + e.workload + '%</b>', e.perf + ' 分', '<span class="pill warn">高</span>', '<button class="actBtn" data-risk="' + e.id + '">面谈挽留</button><button class="actBtn" data-raise="' + e.id + '" style="margin-left:5px">加薪 10%</button>'])) +
      (function () { const gapList = EMP.filter(e => careerGapPct(e) > CAREER_PARAMS.payGapFree).sort((a, b) => careerGapPct(b) - careerGapPct(a)).slice(0, 5); return gapList.length ? plCard('期望月薪差距拉开的人', [{ t: '员工' }, { t: '部门 / 岗位' }, { t: '现月薪', r: 1 }, { t: '期望月薪', r: 1 }, { t: '差距', r: 1 }, { t: '' }], gapList.map(e => [portraitImg(e, 24) + ' ' + '<span data-prof="' + e.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + e.name + '</span>' + _poachPill(e), deptById(e.dept).name + ' · ' + e.pos, _talentMoney(e.salary), _talentMoney(e.payWant), '<b style="color:#FF9D9D">高 ' + Math.round(careerGapPct(e)) + '%</b>', '<button class="actBtn" data-raise="' + e.id + '">加薪 10%</button>'])) : ''; })() +
      plCard('人员变动记录', [{ t: '日期' }, { t: '类型' }, { t: '内容' }], XFLOWS.length ? XFLOWS.slice(0, 8).map(f => [fmtDate(f.day), f.kind, f.text]) : [['—', '—', '暂无变动（每月 30 天结算一次流失）']]);
    B.querySelectorAll('[data-prof]').forEach(sp => sp.addEventListener('click', () => { if (typeof openProfile === 'function') openProfile(+sp.dataset.prof); }));
    B.querySelectorAll('[data-risk]').forEach(b => b.addEventListener('click', () => { const e = EMP.find(x => x.id === +b.dataset.risk); talentTalkRetain(e); renderSection('hr', '人才总览'); }));
    B.querySelectorAll('[data-raise]').forEach(b => b.addEventListener('click', () => { const e = EMP.find(x => x.id === +b.dataset.raise); const amt = Math.round(e.salary * 0.1); const ap = newAppr('薪资调整', deptById(e.dept).name, leadName(deptById(e.dept)), amt * 12, '薪资调整：' + e.name + ' 加薪 10%', '挽留核心员工，月薪 ¥' + e.salary.toLocaleString() + ' → ¥' + (e.salary + amt).toLocaleString()); ap.empId = e.id; ap.raiseAmt = amt; toastMsg('已生成薪资调整审批 ' + ap.no + '，批准执行后 ' + e.name + ' 月薪上调 ¥' + amt.toLocaleString() + '。'); renderSection('hr', '人才总览'); }));
    return;
  }
  if (tab === '员工档案') {
    B.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:10px"><input id="empQ" placeholder="搜索姓名 / 岗位…" style="flex:1;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px 10px;font:inherit;font-size:12.5px"><select id="empD" style="background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px;font:inherit;font-size:12.5px"><option value="">全部部门</option>' + DEPTS.map(d => '<option value="' + d.id + '">' + d.name + '</option>').join('') + '</select></div><div id="empTbl"><div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">正在打开员工名单…</div></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">每名员工都有能力、经验、薪资、工作负荷与绩效数据；负荷过高的员工更容易离职，请多留意高负荷的员工。</div>';
    const build = () => {
      const q = ($('#empQ').value || '').trim(), dd = $('#empD').value;
      const data = EMP.filter(e => (!dd || e.dept === dd) && (!q || e.name.includes(q) || e.pos.includes(q))).map(e => { careerEnsure(e); return { id: e.id, n: e.name, dept: deptById(e.dept).name, pos: e.pos, lv: e.level, ab: e.ability, yrs: e.yrs, sal: e.salary, want: e.payWant, gap: Math.round(careerGapPct(e)), wl: e.workload, pf: e.perf, pot: e.potential, st: e.status, risk: e.risk, sk: e.skills.join(' '), pm: e.poachMark ? Math.max(0, e.poachMark.deadlineDay - gDay) : null }; });
      mountTable('#empTbl', { listName: '员工名单', data, layout: 'fitColumns', height: 400, pagination: true, paginationSize: 15, columns: [
        { title: '姓名', field: 'n', width: 150, formatter: c => { const d = c.getRow().getData(); return portraitImg(c.getValue(), 28) + ' <span data-prof="' + d.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + c.getValue() + '</span>' + (d.pm != null ? ' <span class="pill warn">有同行接触 · 还剩 ' + d.pm + ' 天</span>' : ''); } }, { title: '部门', field: 'dept', width: 106 }, { title: '岗位', field: 'pos', widthGrow: 0.7 },
        { title: '职级', field: 'lv', width: 60, hozAlign: 'center' },
        { title: '能力', field: 'ab', width: 60, hozAlign: 'center', formatter: c => '<b style="color:' + (c.getValue() >= 80 ? '#7BC98F' : c.getValue() >= 65 ? '#F5C86B' : '#FF9D9D') + '">' + c.getValue() + '</b>' },
        { title: '经验', field: 'yrs', width: 60, hozAlign: 'center', formatter: c => c.getValue() + ' 年' },
        { title: '月薪', field: 'sal', width: 74, hozAlign: 'right', formatter: c => fmt(c.getValue()) },
        { title: '期望月薪', field: 'want', width: 86, hozAlign: 'right', formatter: c => { const d = c.getRow().getData(); return fmt(c.getValue()) + (d.gap > CAREER_PARAMS.payGapFree ? ' <b style="color:#FF9D9D">高' + d.gap + '%</b>' : ''); } },
        { title: '负荷', field: 'wl', width: 64, hozAlign: 'center', formatter: c => '<b style="color:' + (c.getValue() > 115 ? '#FF9D9D' : c.getValue() > 100 ? '#F5C86B' : '#7BC98F') + '">' + c.getValue() + '%</b>' },
        { title: '绩效', field: 'pf', width: 60, hozAlign: 'center', formatter: c => '<b style="color:' + (c.getValue() >= 90 ? '#7BC98F' : c.getValue() >= 80 ? '#F5C86B' : '#FF9D9D') + '">' + c.getValue() + '</b>' },
        { title: '潜力', field: 'pot', width: 64, hozAlign: 'center' },
        { title: '状态', field: 'st', width: 66, hozAlign: 'center', formatter: c => '<span class="pill' + (c.getValue() !== '在职' ? ' mid' : '') + '">' + c.getValue() + '</span>' },
        { title: '技能', field: 'sk', widthGrow: 1 },
        { title: '操作', width: 232, hozAlign: 'center', formatter: c => { const id = c.getRow().getData().id; return '<button class="actBtn" data-ea="promote" data-id="' + id + '" style="padding:4px 7px">晋升考核</button> <button class="actBtn" data-ea="raise" data-id="' + id + '" style="padding:4px 7px">加薪</button> <button class="actBtn" data-ea="move" data-id="' + id + '" style="padding:4px 7px">调岗</button> <button class="actBtn red" data-ea="leave" data-id="' + id + '" style="padding:4px 7px">离职</button>'; } },
      ] });
    };
    build();
    $('#empQ').addEventListener('input', build); $('#empD').addEventListener('change', build);
    B.querySelector('#empTbl').addEventListener('click', e => {
      if (e.target.closest('[data-ea]')) return;
      const s = e.target.closest('[data-prof]');
      if (s && typeof openProfile === 'function') { openProfile(+s.dataset.prof); return; }
      const rowEl = e.target.closest('.tabulator-row');
      if (rowEl && sheetTable && typeof openProfile === 'function') {
        const rc = sheetTable.getRow(rowEl);
        if (rc && rc.getData()) openProfile(rc.getData().id);
      }
    });
    B.querySelector('#empTbl').addEventListener('click', e => {
      const b = e.target.closest('[data-ea]'); if (!b) return;
      const emp = EMP.find(x => x.id === +b.dataset.id); if (!emp) return;
      if (b.dataset.ea === 'promote') { careerExamAsk(emp, () => build()); return; }
      if (b.dataset.ea === 'raise') { const amt = Math.round(emp.salary * 0.1); const ap = newAppr('薪资调整', deptById(emp.dept).name, leadName(deptById(emp.dept)), amt * 12, '薪资调整：' + emp.name + ' 加薪 10%', '月薪 ¥' + emp.salary.toLocaleString() + ' → ¥' + (emp.salary + amt).toLocaleString()); ap.empId = emp.id; ap.raiseAmt = amt; toastMsg('已生成薪资调整审批 ' + ap.no + '，批准执行后生效。'); }
      if (b.dataset.ea === 'move') { const others = DEPTS.filter(d => d.id !== emp.dept); const to = others[Math.floor(Math.random() * others.length)]; const fromDept = deptById(emp.dept); const from = fromDept.name; emp.dept = to.id; emp.workload = 85; emp.risk = '低'; fromDept._x = null; to._x = null; logFlow('调岗', emp.name + ' 从' + from + '调岗至 ' + to.name + ' · ' + emp.pos); toastMsg('✔ ' + emp.name + ' 已调岗至 ' + to.name + '。'); build(); }
      if (b.dataset.ea === 'leave') { empLeave(emp, '主动离职'); toastMsg('✔ ' + emp.name + ' 已办理离职，岗位出现空缺。'); build(); }
    });
    return;
  }
  if (tab === '招聘与空缺') {
    const vacs = [];
    DEPTS.forEach(d => (DEPT_POS[d.id] || []).forEach(p => { const st = posStaffed(d.id, p[0]); if (st < p[1]) vacs.push({ dept: d.id, deptName: d.name, pos: p[0], hc: p[1], st, gap: p[1] - st }); }));
    B.innerHTML = plCard('岗位空缺（编制 − 在岗）', [{ t: '部门' }, { t: '岗位' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '空缺', r: 1 }, { t: '' }], vacs.map((v, i) => [v.deptName, v.pos, v.hc + ' 人', v.st + ' 人', '<b style="color:#F5C86B">' + v.gap + ' 人</b>', '<button class="actBtn" data-vac="' + i + '">发布招聘</button>'])) +
      '<div class="kanban">' + Object.entries(BIZ.cand).map(([stage, list]) => '<div class="kbCol glass"><h5>' + stage + '<span>' + list.length + ' 人</span></h5>' + list.map(c => '<div class="kbCard">' + c[0] + '<br><small>' + c[1] + (c[2] ? ' · ' + deptById(c[2]).name + ' ' + c[3] : '') + '</small>' + (stage === '面试' ? '<br><button class="actBtn" style="margin-top:5px" data-cand="' + c[0] + '">推进录用 →</button>' : '') + (stage === '录用' ? '<br><button class="actBtn" style="margin-top:5px" data-hire="' + c[0] + '">办理入职</button>' : '') + '</div>').join('') + '</div>').join('') + '</div><div id="cdMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div>';
    B.querySelectorAll('[data-vac]').forEach(b => b.addEventListener('click', () => { const v = vacs[+b.dataset.vac]; const names = ['陈晓', '李明', '王芳', '张伟', '刘洋', '赵静', '孙强', '周洁', '郑浩', '吴倩']; const nm = names[Math.floor(Math.random() * names.length)] + '（新）'; BIZ.cand['投递'].unshift([nm, '3 年经验 · 待筛选', v.dept, v.pos]); renderSection('hr', '招聘与空缺'); $('#cdMsg').textContent = '✔ 已为「' + v.deptName + ' · ' + v.pos + '」发布招聘，候选人进入投递池。'; }));
    B.querySelectorAll('[data-cand]').forEach(b => b.addEventListener('click', () => { const name = b.dataset.cand; const i = BIZ.cand['面试'].findIndex(c => c[0] === name); if (i >= 0) { BIZ.cand['录用'].push(BIZ.cand['面试'].splice(i, 1)[0]); } renderSection('hr', '招聘与空缺'); $('#cdMsg').textContent = '✔ ' + name + ' 已推进到「录用」，HR 将发送 offer。'; }));
    B.querySelectorAll('[data-hire]').forEach(b => b.addEventListener('click', () => {
      const name = b.dataset.hire; const i = BIZ.cand['录用'].findIndex(c => c[0] === name); if (i < 0) return;
      const c = BIZ.cand['录用'][i];
      let deptId = c[2], pos = c[3];
      if (!deptId) { const v = vacs.sort((a, b) => b.gap - a.gap)[0]; if (!v) { toastMsg('暂无空缺岗位，无法办理入职。'); return; } deptId = v.dept; pos = v.pos; }
      if (posStaffed(deptId, pos) >= ((DEPT_POS[deptId] || []).find(p => p[0] === pos) || [0, 99])[1]) { toastMsg('该岗位已无空缺，请先扩编。'); return; }
      BIZ.cand['录用'].splice(i, 1);
      const e = empHire(deptId, pos, name.replace('（新）', ''), c[1]);
      renderSection('hr', '招聘与空缺');
      $('#cdMsg').textContent = '✔ ' + e.name + ' 已入职 ' + deptById(deptId).name + ' · ' + pos + '（能力 ' + e.ability + ' · 月薪 ' + fmt(e.salary) + '）。';
    }));
    return;
  }
  if (tab === '组织编制') {
    B.innerHTML = plCard('部门编制与上限', [{ t: '部门' }, { t: '总监' }, { t: '编制', r: 1 }, { t: '在岗', r: 1 }, { t: '上限', r: 1 }, { t: '空缺', r: 1 }, { t: '效率', r: 1 }, { t: '流失率', r: 1 }, { t: '' }], DEPTS.map(d => { const st = deptStaffed(d.id); return [d.name, leadName(d), d.hc + ' 人', st + ' 人', (d.cap || d.hc) + ' 人', Math.max(0, d.hc - st) + ' 人', deptEffLive(d) + ' 分', deptAttrition(d) + '%', '<button class="actBtn" data-exp="' + d.id + '">扩编 +2</button><button class="actBtn red" data-cut="' + d.id + '" style="margin-left:5px">缩编 −1</button>']; })) +
      '<div class="miniCard glass"><h4>组织调整记录</h4>' + (XFLOWS.filter(f => ['扩编', '缩编', '任免', '调岗'].includes(f.kind)).length ? XFLOWS.filter(f => ['扩编', '缩编', '任免', '调岗'].includes(f.kind)).slice(0, 6).map(f => '<div class="kvR"><span>' + fmtDate(f.day) + '</span><b>' + f.text + '</b></div>').join('') : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">暂无组织调整记录。扩编需经审批中心批准后生效；缩编需经组织调整审批。</div>') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">扩编：新增编制需人力资源中心与 CEO 审批，批准执行后编制与上限同步提升，并自动发布招聘；缩编：编制下调，若在岗人数超过新编制，超编人员需调岗或离职。</div></div>' + orgAdjustHTML();
    B.querySelectorAll('[data-exp]').forEach(b => b.addEventListener('click', () => {
      const d = deptById(b.dataset.exp);
      if (d.hc + 2 > (d.cap || d.hc)) { toastMsg('已达编制上限 ' + (d.cap || d.hc) + ' 人，请先申请提高上限。'); return; }
      const amt = Math.round((DEPT_AVG_SAL[d.id] || 8500) * 2 * 12);
      const ap = newAppr('招聘申请', d.name, leadName(d), amt, d.name + '扩编 2 人', '新增 2 个编制，年度人力成本约 ' + fmt(amt) + '，需招聘2人');
      ap.expand = { deptId: d.id, n: 2 };
      toastMsg('已生成扩编审批 ' + ap.no + '，批准执行后编制 +2 并自动发布招聘。');
    }));
    B.querySelectorAll('[data-cut]').forEach(b => b.addEventListener('click', () => {
      const d = deptById(b.dataset.cut);
      if (deptStaffed(d.id) >= d.hc) { toastMsg('在岗人数已满编，缩编前需先调岗或办理离职。'); return; }
      const ap = newAppr('组织调整', '人力资源中心', leadName(deptByName('人力资源中心')), 0, d.name + '缩编 1 人', '编制 ' + d.hc + ' → ' + (d.hc - 1) + '，上限同步下调');
      ap.orgChange = { deptId: d.id, kind: 'shrink', n: 1 };
      toastMsg('已生成组织调整审批 ' + ap.no + '，批准执行后编制 −1。');
    }));
    orgAdjustBind(B);
    return;
  }
  if (tab === '管理层与继任') {
    const mgrs = [];
    DEPTS.forEach(d => {
      const lead = deptEmps(d.id).find(e => e.level === '总监') || { name: leadName(d), ability: 85, yrs: 10, perf: 88 };
      const vp = deptEmps(d.id).find(e => e.level === '副总监' || e.level === vpTitle(d)) || { name: deptX(d).vp, ability: 80, yrs: 8, perf: 85 };
      [lead, vp].forEach((m, i) => { const sc = succession(d); mgrs.push({ dept: d, m, role: i === 0 ? '总监' : vpTitle(d), succ: sc, ready: sc ? sc.readiness : 0 }); });
    });
    const _orgO = _orgState(false);
    const _orgVacIds = _orgO ? Object.keys(_orgO.vacancies) : [];
    const _orgVacHTML = _orgVacIds.length ? '<div class="miniCard glass" style="border-color:rgba(255,157,157,.55)"><h4>总监岗位空缺，急需任命</h4>' + _orgVacIds.map(id => { const d = deptById(id), v = _orgO.vacancies[id]; const cands = deptEmps(id).filter(e => e.level !== '总监').sort((a, c) => (c.ability + c.perf) - (a.ability + a.perf)).slice(0, 3); return '<div class="kvR"><span>' + d.name + ' · ' + v.prevLead + '离职后空缺 ' + (gDay - v.sinceDay) + ' 天，每天损失 ' + _talentMoney(v.lossPerDay) + '（累计 ' + _talentMoney(v.totalLoss || 0) + '），部门效率少 ' + ORG_PARAMS.vacancyEffPenalty + ' 分</span><span>' + cands.map(e => '<button class="actBtn" data-org-appoint="' + id + ':' + e.id + '" style="margin-left:6px">任命 ' + e.name + '（能力 ' + e.ability + '）</button>').join('') + '</span></div>'; }).join('') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">任命交接花费 ' + _talentMoney(ORG_PARAMS.appointCost) + '，新总监月薪涨 20%，接任后磨合 14 天。提前指定好继任者、准备度够 ' + ORG_PARAMS.succAutoReady + '%，总监离职当天就能自动接上，不用付这笔空缺损失。</div></div>' : '';
    B.innerHTML = _orgVacHTML + plCard('管理层能力与继任计划', [{ t: '管理人员' }, { t: '部门 / 职务' }, { t: '能力', r: 1 }, { t: '经验', r: 1 }, { t: '绩效', r: 1 }, { t: '继任者' }, { t: '准备度', r: 1 }, { t: '' }], mgrs.map((g, i) => [portraitImg(g.m, 32) + ' ' + g.m.name, g.dept.name + ' · ' + g.role, '<b style="color:' + (g.m.ability >= 85 ? '#7BC98F' : '#F5C86B') + '">' + g.m.ability + '</b>', g.m.yrs + ' 年', g.m.perf + ' 分', g.succ ? portraitImg(g.succ.name, 24) + ' ' + g.succ.name + '（' + g.succ.pos + (g.succ.designated ? ' · 已指定' : ' · 建议人选') + '）' : '—', '<b style="color:' + (g.ready >= 80 ? '#7BC98F' : g.ready >= 65 ? '#F5C86B' : '#FF9D9D') + '">' + g.ready + '%</b>', g.role === '总监' ? '<button class="actBtn" data-rm="' + g.dept.id + '">任免</button>' : '<button class="actBtn" data-sc="' + g.dept.id + '">指定继任</button>'])) +
      plCard('可提拔的人 · 晋升考核名单', [{ t: '员工' }, { t: '部门 / 岗位' }, { t: '职级', r: 1 }, { t: '绩效', r: 1 }, { t: '能力', r: 1 }, { t: '培训', r: 1 }, { t: '考核评分', r: 1 }, { t: '' }], careerExamCandidates().length ? careerExamCandidates().map(e => { const chk = careerExamCheck(e); return [portraitImg(e, 24) + ' ' + '<span data-prof="' + e.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + e.name + '</span>' + _poachPill(e), deptById(e.dept).name + ' · ' + e.pos + ' · ' + careerStage(e), e.level + ' → <b style="color:#7BC98F">' + chk.nextLevel + '</b>', e.perf + ' 分', e.ability + ' 分', (e.trainCount || 0) + ' 次', '<b style="color:' + (chk.pass ? '#7BC98F' : '#F5C86B') + '">' + chk.score.score + ' 分</b>', '<button class="actBtn" data-promote="' + e.id + '">发起考核</button>']; }) : [['—', '现在没人够格参加考核：要绩效满 ' + CAREER_PARAMS.perfMin + ' 分、能力满 ' + CAREER_PARAMS.abilityMin + ' 分、在公司待满 ' + CAREER_PARAMS.tenureMin + ' 天。开培训能把绩效和能力提上来，结业考核还加分。', '', '', '', '', '', '']]) +
      '<div class="miniCard glass"><h4>这条路怎么走</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.8">普通员工 → 店长层 → 区域经理层 → 总部高管，职级一级一级往上考。考核评分 ' + CAREER_PARAMS.passScore + ' 分通过：升一级、月薪涨 15%、原岗位空出来要补人。差几分的人先送去培训——团课结业和单人储备培训都给考核加分，最多加 ' + CAREER_PARAMS.trainBonusCap + ' 分。没通过要缓 ' + CAREER_PARAMS.retryDays + ' 天再考。点员工名字能看他的履历、性格、家庭和期望月薪。</div></div>' +
      '<div class="miniCard glass"><h4>继任风险提示</h4>' + DEPTS.filter(d => (succession(d) || { readiness: 0 }).readiness < 65).map(d => { const sc = succession(d); return '<div class="kvR"><span>' + d.name + ' · 总监 ' + leadName(d) + '</span><b style="color:#FF9D9D">继任准备度仅 ' + (sc ? sc.readiness : 0) + '% · 建议启动管理培训</b></div>'; }).join('') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">准备度由继任者能力、经验与绩效综合计算，指定后每培养满 30 天再涨 1 个点（最多涨 10 点）；总监离职时准备度够 60% 的已指定继任者当天自动接任，不够或没指定，岗位空缺、部门效率少 8 分且每天真金白银损失，直到任命新人。低于 65% 的部门建议提前 6 个月启动继任培养。</div></div>';
    B.querySelectorAll('[data-rm]').forEach(b => b.addEventListener('click', () => {
      const d = deptById(b.dataset.rm);
      const _o = _orgState(false);
      if (_o && _o.vacancies[d.id]) {
        const cand = deptEmps(d.id).filter(e => e.level !== '总监').sort((a, c) => (c.ability + c.perf) - (a.ability + a.perf))[0];
        if (!cand) { toastMsg(d.name + '现在没人能接总监，先招人或调人进来。'); return; }
        const r = orgAppoint(d.id, cand.id);
        toastMsg(r.ok ? '✔ 已任命 ' + r.name + ' 为' + r.dept + '总监，空缺 ' + r.vacancyDays + ' 天共损失 ' + _talentMoney(r.totalLoss) + '，磨合 14 天。' : r.reason);
        if (r.ok) renderSection('hr', '管理层与继任');
        return;
      }
      const cands = deptEmps(d.id).filter(e => e.level !== '总监' && e.ability >= 75).sort((a, c) => c.ability - a.ability).slice(0, 3);
      if (!cands.length) { toastMsg('该部门暂无能力 ≥75 的继任人选，请先培养。'); return; }
      const old = leadName(d), nw = cands[0];
      d.lead = nw.name + ' · ' + leadRole(d); d._x = null;
      nw.level = '总监'; nw.pos = (DEPT_POS[d.id] || [])[0][0];
      const oldEmp = EMP.find(e => e.name === old && e.dept === d.id); if (oldEmp) { oldEmp.level = '经理'; oldEmp.pos = (DEPT_POS[d.id] || [])[1] ? (DEPT_POS[d.id] || [])[1][0] : oldEmp.pos; }
      logFlow('任免', d.name + '总监由 ' + old + ' 变更为 ' + nw.name + '（能力 ' + nw.ability + ' · 继任准备度 ' + (succession(d) || { readiness: 0 }).readiness + '%），已联签归档');
      toastMsg('✔ ' + d.name + '总监已变更为 ' + nw.name + '。'); renderSection('hr', '管理层与继任');
    }));
    B.querySelectorAll('[data-sc]').forEach(b => b.addEventListener('click', () => {
      const d = deptById(b.dataset.sc); const sc = succession(d);
      if (!sc) return;
      if (sc.designated) { toastMsg(sc.name + '已经是' + d.name + '总监的指定继任者（准备度 ' + sc.readiness + '%），总监离职时够 60% 就当天自动接任。'); return; }
      const e = EMP.find(x => x.name === sc.name && x.dept === d.id);
      if (!e) return;
      const r = orgSetSucc(d.id, e.id);
      toastMsg(r.ok ? '✔ 已指定 ' + r.name + ' 为' + r.dept + '总监继任者（准备度 ' + r.readiness + '%，每培养满 30 天涨 1 个点；总监离职时够 60% 当天自动接任）。' : r.reason);
      if (r.ok) renderSection('hr', '管理层与继任');
    }));
    B.querySelectorAll('[data-org-appoint]').forEach(b => b.addEventListener('click', () => {
      const parts = b.getAttribute('data-org-appoint').split(':');
      const r = orgAppoint(parts[0], +parts[1]);
      toastMsg(r.ok ? '✔ 已任命 ' + r.name + ' 为' + r.dept + '总监，空缺 ' + r.vacancyDays + ' 天共损失 ' + _talentMoney(r.totalLoss) + '，磨合 14 天。' : r.reason);
      if (r.ok) renderSection('hr', '管理层与继任');
    }));
    B.querySelectorAll('[data-promote]').forEach(b => b.addEventListener('click', () => {
      const e = EMP.find(x => x.id === +b.dataset.promote); if (!e) return;
      careerExamAsk(e, () => renderSection('hr', '管理层与继任'));
    }));
    B.querySelectorAll('[data-prof]').forEach(sp => sp.addEventListener('click', () => { if (typeof openProfile === 'function') openProfile(+sp.dataset.prof); }));
    return;
  }
  if (tab === '薪酬与协作') {
    B.innerHTML = plCard('薪酬与人力成本（月）', [{ t: '部门' }, { t: '人数', r: 1 }, { t: '月人力成本', r: 1 }, { t: '人均月薪', r: 1 }, { t: '占人力成本', r: 1 }, { t: '薪资带宽' }], DEPTS.map(d => { const es = deptEmps(d.id), cost = deptLaborCost(d); return [d.name, es.length + ' 人', fmt(cost), fmt(Math.round(cost / Math.max(1, es.length))), (cost / totCost * 100).toFixed(1) + '%', ((DEPT_POS[d.id] || [])[0] || [0, 0, 0, '—'])[3]]; }).concat([['<b>合计</b>', '<b>' + totStaff + ' 人</b>', '<b>' + fmt(totCost) + '</b>', '<b>' + fmt(Math.round(totCost / totStaff)) + '</b>', '<b>100%</b>', '']])) +
      '<div class="miniCard glass"><h4>部门协作效率矩阵 · 共享项目越多协作越顺畅</h4><div style="overflow-x:auto"><div class="heatGrid">' + [''].concat(DEPTS.map(d => d.name.slice(0, 2))).map(h => '<div class="heatH">' + h + '</div>').join('') + DEPTS.map(d => '<div class="heatH">' + d.name.slice(0, 2) + '</div>' + DEPTS.map(o => { const s = collabScore(d.id, o.id); return '<div class="heatC" data-a="' + d.id + '" data-b="' + o.id + '" style="background:rgba(232,137,12,' + (d.id === o.id ? .06 : (.08 + (s - 70) / 30 * .8)).toFixed(2) + ');color:' + (s >= 88 ? '#FFD98A' : '#EAF2FB') + '">' + (d.id === o.id ? '—' : s) + '</div>'; }).join('')).join('') + '</div></div><div id="heatMsg" style="font-size:12.5px;color:var(--mut);font-weight:800;margin-top:8px">点击任意格子查看两部门协作详情。</div>' +
      plCard('协作指数排名', [{ t: '排名' }, { t: '部门' }, { t: '协作指数', r: 1 }, { t: '主要协作方' }], DEPTS.map(d => [d.name, deptCollabIdx(d)]).sort((a, b) => b[1] - a[1]).slice(0, 6).map((r, i) => { const d = deptById(DEPTS.find(x => x.name === r[0]).id); const top = DEPTS.filter(x => x.id !== d.id).map(x => [x.name, collabScore(d.id, x.id)]).sort((a, b) => b[1] - a[1])[0]; return [i + 1, r[0], '<b>' + r[1] + ' 分</b>', top[0] + '（' + top[1] + ' 分）']; })) + '</div>';
    B.querySelectorAll('.heatC').forEach(c => c.addEventListener('click', () => {
      const a = deptById(c.dataset.a), b = deptById(c.dataset.b);
      if (a.id === b.id) return;
      const s = collabScore(a.id, b.id);
      const joint = XPROJ2.filter(p => p.tasks.some(t => deptByName(t.dept).id === a.id) && p.tasks.some(t => deptByName(t.dept).id === b.id));
      $('#heatMsg').textContent = a.name + ' × ' + b.name + '：协作效率 ' + s + ' 分 · 共同参与项目 ' + joint.length + ' 个' + (joint.length ? '（' + joint.map(p => p.name).join('、') + '）' : ' · 暂无共同项目，协作主要靠日常对接') + '。';
    }));
    return;
  }
  if (tab === '企业生态') { renderEco(B); return; }
  if (tab === '排班培训') {
    const tr = _talentTraining(false);
    const courseRow = (course) => {
      const scopeN = talentCourseScope(course).length;
      const run = tr.active[course.id];
      const last = tr.history.find(h => h.courseId === course.id);
      let pct, status, btn;
      if (run) {
        const elapsed = Math.max(0, Math.min(course.days, gDay - run.startDay));
        pct = Math.round(elapsed / course.days * 100);
        status = '正在上课 · ' + run.empIds.length + ' 人参训 · 还剩 ' + Math.max(0, run.endDay - gDay) + ' 天，' + fmtDate(run.endDay) + '结业';
        btn = '<button class="actBtn" disabled style="opacity:.45">上课中</button>';
      } else if (last) {
        pct = scopeN ? Math.min(100, Math.round(last.count / scopeN * 100)) : 100;
        status = '上期 ' + fmtDate(last.doneDay) + '结业 · ' + last.count + ' 人完成 · 现在可参训 ' + scopeN + ' 人';
        btn = '<button class="actBtn" data-course="' + course.id + '">再开一期</button>';
      } else {
        pct = 0;
        status = '还没开过这门课 · 可参训 ' + scopeN + ' 人（' + course.scopeText + '）';
        btn = '<button class="actBtn" data-course="' + course.id + '">开课</button>';
      }
      return '<div style="margin-top:12px"><div style="display:flex;justify-content:space-between;align-items:center;gap:8px"><div style="font-size:12.5px;font-weight:800;color:#EAF2FB">' + course.name + ' <span style="color:var(--mut);font-weight:700">' + _talentMoney(course.cost) + ' · 上 ' + course.days + ' 天 · 结业绩效 +' + course.perfUp + (course.abilityUp ? '、能力 +' + course.abilityUp : '') + '</span></div>' + btn + '</div>' +
        '<div style="font-size:11.5px;font-weight:700;color:var(--mut);margin-top:3px">' + status + ' · ' + pct + '%</div><div class="bar2 blue"><i style="width:' + pct + '%"></i></div></div>';
    };
    const nextRun = Object.values(tr.active).sort((a, b) => a.endDay - b.endDay)[0];
    /* 左卡读各店在岗个体的真实班次（店长计早班）；排班还没出来就明说，不估数 */
    const schedRows = BIZ.storesX.slice(0, 6).map(s => {
      let c = null;
      try {
        if (typeof emp3EnsureStore === 'function') emp3EnsureStore(s);
        if (typeof emp3ShiftCounts === 'function') c = emp3ShiftCounts(s.id);
      } catch (e) { c = null; }
      if (!c) return '<tr><td>' + s.name.slice(0, 10) + '</td><td class="r" colspan="3" style="color:var(--mut)">排班还没排出来</td></tr>';
      return '<tr><td>' + s.name.slice(0, 10) + '</td><td class="r">' + c.early + ' 人</td><td class="r">' + c.late + ' 人</td><td class="r" style="color:' + (c.gap > 0 ? '#FF9D9D' : '#7BC98F') + '">' + (c.gap > 0 ? '缺 ' + c.gap + ' 人' : '人齐了') + '</td></tr>';
    });
    const schedCard = '<div class="miniCard glass"><h4>本周排班概览（门店）</h4>' +
      (schedRows.length
        ? '<table class="pl"><tr><th>门店</th><th class="r">早班</th><th class="r">晚班</th><th class="r">缺口</th></tr>' + schedRows.join('') + '</table>' +
          '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">店长上早班开档，早晚两班按店里在岗的人排；缺口是离满员还差几个人。</div>'
        : '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:8px">各店的排班还没排出来，等店长排好再来看。</div>') +
      '</div>';
    B.innerHTML = '<div class="grid2">' + schedCard +
      '<div class="miniCard glass"><h4>培训课程</h4>' + TALENT_COURSES.map(courseRow).join('') +
      '<div class="kvR" style="margin-top:12px"><span>最近结业</span><b>' + (nextRun ? '「' + nextRun.name + '」' + fmtDate(nextRun.endDay) + ' · ' + nextRun.empIds.length + ' 人' : '现在没有正在上的课') + '</b></div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">开课的钱从现金里扣；结业当天参训的人绩效和能力真的涨，涨满 98 分为止。同一门课上课期间不能重复开。</div></div></div>';
    B.querySelectorAll('[data-course]').forEach(b => b.addEventListener('click', () => {
      const chk = talentCourseStartCheck(b.dataset.course);
      if (!chk.ok) { toastMsg(chk.reason); return; }
      const course = chk.course;
      const text = '开「' + course.name + '」？\n' + chk.scope.length + ' 人参训（' + course.scopeText + '），上 ' + course.days + ' 天，' + fmtDate(gDay + course.days) + '结业。\n' +
        '花费 ' + _talentMoney(course.cost) + '，现在就从现金里扣（现金还剩 ' + _talentMoney(chk.cash) + '）。\n' +
        '结业后参训的人绩效 +' + course.perfUp + (course.abilityUp ? '、能力 +' + course.abilityUp : '') + '，涨满 98 分为止。';
      if (!_talentConfirm(text)) return;
      const r = talentCourseStart(course.id);
      if (!r.ok) { toastMsg(r.reason); return; }
      toastMsg('✔ 「' + course.name + '」开课，' + r.run.empIds.length + ' 人参训，' + fmtDate(r.run.endDay) + '结业，已扣 ' + _talentMoney(course.cost) + '。');
      renderSection('hr', '排班培训');
    }));
    return;
  }
}
