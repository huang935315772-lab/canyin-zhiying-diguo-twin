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
/* 部门办事速度单一出口的回退链：闭环→组织调整→组织管理页
 * →编制→区域→高管，前一截内部已含后几截、合并封顶 ±5%，
 * 只认最靠前在场的那一截。v3.41 B 组补上此前漏掉的组织
 * 管理页一截（orgPageSpeedFactor），并收成一处免得两处
 * 回退链再漂移。 */
function _deptSpeedFactor(id) {
  const fns = [
    typeof orgReportSpeedFactor === 'function' ? orgReportSpeedFactor : null,
    typeof orgPeopleSpeedFactor === 'function' ? orgPeopleSpeedFactor : null,
    typeof finLedger342SpeedFactor === 'function' ? finLedger342SpeedFactor : null,
    typeof orgLoopSpeedFactor === 'function' ? orgLoopSpeedFactor : null,
    typeof orgDynSpeedFactor === 'function' ? orgDynSpeedFactor : null,
    typeof orgPageSpeedFactor === 'function' ? orgPageSpeedFactor : null,
    typeof orgStaffSpeedFactor === 'function' ? orgStaffSpeedFactor : null,
    typeof orgRegionCombinedSpeedFactor === 'function' ? orgRegionCombinedSpeedFactor : null,
    typeof orgExecSpeedFactor === 'function' ? orgExecSpeedFactor : null,
  ];
  for (const fn of fns) {
    if (!fn) continue;
    try {
      const f = +fn(id);
      if (isFinite(f) && f > 0) return f;
    } catch (e) {}
  }
  return 1;
}
function deptEffLive(d) {
  if (!EMP) {
    const f0 = _deptSpeedFactor(d.id);
    return Math.max(50, Math.min(98, Math.round(d.eff * f0)));
  }
  const ab = deptAvgAbility(d), ratio = Math.min(1, deptStaffed(d.id) / d.hc), wl = deptAvgWorkload(d), at = deptAttrition(d);
  const es = deptEmps(d.id);
  const sat = es.length ? es.reduce((n, e) => n + (e.satisfaction || 70), 0) / es.length : 75;
  const en = es.length ? es.reduce((n, e) => n + (e.energy || 75), 0) / es.length : 75;
  const orgMod = (typeof orgEffMod === 'function') ? orgEffMod(d) : 0;
  /* v3.20 内控评价消费方：低分与逾期未销问题只经 auditOpsEffDrag
   * 一处压效率、封顶 5 分；没评过/没逾期时恒为 0，开局零变化。 */
  const audDrag = (typeof auditOpsEffDrag === 'function') ? auditOpsEffDrag(d.id) : 0;
  /* v3.30 高管团队：负责人风格与培训只经部门办事速度这一处
   * 进效率（封顶正负百分之三已在高管那摊算好）；没调过恒 1。 */
  const execF = _deptSpeedFactor(d.id);
  const effBase = Math.round(30 + ab * 0.5 + ratio * 22 + (wl > 100 ? -(wl - 100) * 0.15 : (100 - wl) * 0.06) - at * 1.0 + (sat - 75) * 0.05 + (en - 70) * 0.03) + orgMod + audDrag;
  return Math.max(50, Math.min(98, Math.round(effBase * execF)));
}
/* v2.73 员工满意度 → 门店来客（单一出口）；v2.74 细到单店；
 * v2.75 店员个体满意度补齐（employee/emp3.js 生成种子 68–77 分、
 * 老档补齐、日界按疲劳/缺编漂移、召回扣分）：在岗店员人人有分，
 * 单店平均真读店员，详情里明示店长/店员构成。店员满意度不到
 * 50 分先在说法里提醒怕走人，跌到 35 分及以下当晚真走人（每店
 * 每天至多 1 人，排班缺口是人手的事）；来客仍只乘下面这一个
 * 值，不因走人再另扣一截——一条链：满意度低 → 招呼慢、来客少，
 * 再拖下去人走、排班缺口更忙不过来。
 * 传门店（对象或 id）时只算这家店读得到的人——店长（巡店
 * 表扬/训话留下的店长记录优先，与进店视察看到的店长满意
 * 度同一个数；没有记录时读换店长后在总部名册里的本人，
 * 再没有读在岗名单里的店长个体，三处是同一个人只算一
 * 次）+ 在岗店员里登记了满意度的人，能读到多少算多少；
 * 这家店一个人都读不到时回退全公司平均并在说法里明示。
 * 不传门店时仍是全公司平均（人才总览那一行）。
 * 口径不变：平均 65–80 分是寻常日子，来客不动（开局各店
 * 店员种子分 68–77、整店平均在死区内，逐店恒 1，来客与
 * 旧版逐位一致；巡店后店长记录初值 70 分也在死区内）；
 * 跌破 65 分，店里人手提不起劲、招呼客人慢半拍，来客按每
 * 低 1 分少约 0.25% 往下走，最多压到九成五五；涨过 80 分，
 * 干劲足、客人更愿意常来，每高 1 分多约 0.2%，最多多 3%。
 * 部门效率里满意度那一截算的是总部各中心办事快慢，这里算
 * 的是门店招呼客人，两件事各算一次。只读现有记录，不落新
 * 键（查看/算来客都不替店长建记录）；没人登记时恒为 1。 */
var STAFF_SERVICE_PARAMS = { calmLo: 65, calmHi: 80, downSlope: 0.0025, upSlope: 0.002, floor: 0.955, ceil: 1.03, quitWarn: 50 };
function _staffSatNum(v) {
  /* 读数同钳 5–98（v2.77）：残缺档越界值不进平均分。 */
  return (typeof v === 'number' && isFinite(v))
    ? Math.max(5, Math.min(98, v)) : null;
}
function _staffSatFactorFor(avg) {
  var P = STAFF_SERVICE_PARAMS, f = 1;
  if (avg == null) return 1;
  if (avg < P.calmLo) f = Math.max(P.floor, 1 - (P.calmLo - avg) * P.downSlope);
  else if (avg > P.calmHi) f = Math.min(P.ceil, 1 + (avg - P.calmHi) * P.upSlope);
  return Math.round(f * 1000) / 1000;
}
function _staffCompanyView() {
  var list = [];
  try { seedTalent(); list = (typeof EMP !== 'undefined' && Array.isArray(EMP)) ? EMP : []; } catch (e) { list = []; }
  var sum = 0, n = 0;
  list.forEach(function (e) {
    var v = e ? _staffSatNum(e.satisfaction) : null;
    if (v != null) { sum += v; n++; }
  });
  if (!n) return { avg: null, count: 0, mgrSat: null, crewAvg: null, quitWarnCount: 0, factor: 1, text: '' };
  var avg = Math.round(sum / n * 10) / 10;
  var f = _staffSatFactorFor(avg);
  var text = f < 1
    ? '大家平均满意度 ' + avg + ' 分，店里招呼客人慢了半拍，来客比平常少约 ' + Math.round((1 - f) * 100) + '%；把负荷与待遇理顺，满意度回来，来客也回来。'
    : f > 1
      ? '大家平均满意度 ' + avg + ' 分，干劲足，客人更愿意常来，来客比平常多约 ' + Math.round((f - 1) * 100) + '%。'
      : '大家平均满意度 ' + avg + ' 分，日子过得寻常，招呼客人没受影响。';
  return { avg: avg, count: n, mgrSat: null, crewAvg: null, quitWarnCount: 0, factor: f, text: text };
}
function _staffStoreOf(store) {
  if (store && typeof store === 'object') return store;
  if (store == null) return null;
  try {
    var list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores
      && Array.isArray(GAME.state.stores.list)) ? GAME.state.stores.list : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && String(list[i].id) === String(store)) return list[i];
    }
  } catch (e) {}
  return { id: store };
}
function staffServiceView(store) {
  if (store == null) return _staffCompanyView();
  var s = _staffStoreOf(store);
  var storeId = s ? s.id : null;
  var sum = 0, mgrCount = 0, crewCount = 0, crewTotal = 0, crewSum = 0, quitWarnCount = 0;
  /* 店员：在岗名单里登记了满意度的人（店长个体不在此重复算） */
  var crew = null, crewMgrSat = null;
  try {
    var emp3 = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.sim2)
      ? GAME.state.sim2.emp3 : null;
    if (emp3 && emp3.staff && Array.isArray(emp3.staff[storeId])) crew = emp3.staff[storeId];
  } catch (e) { crew = null; }
  if (crew) {
    crew.forEach(function (e) {
      if (!e) return;
      var v = _staffSatNum(e.satisfaction);
      if (e.role === 'manager') { if (v != null) crewMgrSat = v; return; }
      crewTotal++;
      if (v != null) {
        sum += v; crewSum += v; crewCount++;
        if (v < STAFF_SERVICE_PARAMS.quitWarn) quitWarnCount++;
      }
    });
  }
  /* 店长：巡店留下的店长记录 → 名册里的本人 → 在岗名单里的店长 */
  var mgrSat = null;
  try {
    var imm = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.immersion : null;
    var rec = (imm && imm.mgrs) ? imm.mgrs[String(storeId)] : null;
    if (rec) mgrSat = _staffSatNum(rec.satisfaction);
  } catch (e) { mgrSat = null; }
  if (mgrSat == null) {
    try {
      seedTalent();
      var list = (typeof EMP !== 'undefined' && Array.isArray(EMP)) ? EMP : [];
      var emp = null;
      if (s && s.mgrEmpId != null) {
        for (var i = 0; i < list.length; i++) {
          if (list[i] && String(list[i].id) === String(s.mgrEmpId)) { emp = list[i]; break; }
        }
      }
      if (!emp && s && s.mgr) {
        for (var j = 0; j < list.length; j++) {
          if (list[j] && list[j].name === s.mgr) { emp = list[j]; break; }
        }
      }
      if (emp) mgrSat = _staffSatNum(emp.satisfaction);
    } catch (e) { mgrSat = null; }
  }
  if (mgrSat == null) mgrSat = crewMgrSat;
  if (mgrSat != null) { sum += mgrSat; mgrCount = 1; }
  var count = mgrCount + crewCount;
  if (!count) {
    var co = _staffCompanyView();
    if (co.avg == null) {
      return { storeId: storeId, avg: null, count: 0, mgrCount: 0, crewCount: 0, crewTotal: crewTotal, mgrSat: null, crewAvg: null, quitWarnCount: 0, fallback: true, companyAvg: null, companyCount: 0, factor: 1, text: '' };
    }
    var ff = co.factor;
    var ftext = '本店员工还没逐个登记满意度，先按全公司平均 ' + co.avg + ' 分看，'
      + (ff < 1
        ? '店里招呼客人慢了半拍，本店来客比平常少约 ' + Math.round((1 - ff) * 100) + '%。'
        : ff > 1
          ? '大家干劲足，客人更愿意常来，本店来客比平常多约 ' + Math.round((ff - 1) * 100) + '%。'
          : '招呼客人没受影响。');
    return { storeId: storeId, avg: co.avg, count: 0, mgrCount: 0, crewCount: 0, crewTotal: crewTotal, mgrSat: null, crewAvg: null, quitWarnCount: 0, fallback: true, companyAvg: co.avg, companyCount: co.count, factor: ff, text: ftext };
  }
  var avg = Math.round(sum / count * 10) / 10;
  var f = _staffSatFactorFor(avg);
  var mgrSatOut = mgrCount ? Math.round(mgrSat * 10) / 10 : null;
  var crewAvg = crewCount ? Math.round(crewSum / crewCount * 10) / 10 : null;
  var crewAll = crewCount > 0 && crewCount === crewTotal;
  var who = mgrCount && crewCount
    ? (crewAll ? '（店长和 ' + crewCount + ' 名店员）' : '（店长和 ' + crewCount + ' 名登记了的店员）')
    : mgrCount
      ? '（眼下只有店长一人有记录，店员还没逐个登记）'
      : (crewAll ? '（' + crewCount + ' 名店员）' : '（' + crewCount + ' 名登记了的店员）');
  /* 构成明示：店长多少分、店员平均多少分（v2.75 单店详情） */
  var comp = mgrCount && crewCount
    ? '店长 ' + mgrSatOut + ' 分，店员平均 ' + crewAvg + ' 分。'
    : mgrCount
      ? '店长 ' + mgrSatOut + ' 分。'
      : '店员平均 ' + crewAvg + ' 分。';
  /* 因果提醒：店员满意度见底先说怕走人，真走人后是排班缺口 */
  var quitNote = quitWarnCount > 0
    ? '店员里有 ' + quitWarnCount + ' 人满意度不到 ' + STAFF_SERVICE_PARAMS.quitWarn
      + ' 分，再拖下去怕是要走人，排班一缺口更忙不过来。'
    : '';
  var text = '本店员工满意度 ' + avg + ' 分' + who + '，'
    + (f < 1
      ? '店里招呼客人慢了半拍，本店来客比平常少约 ' + Math.round((1 - f) * 100) + '%；把负荷与待遇理顺，满意度回来，来客也回来。'
      : f > 1
        ? '干劲足，客人更愿意常来，本店来客比平常多约 ' + Math.round((f - 1) * 100) + '%。'
        : '日子过得寻常，招呼客人没受影响。')
    + comp + quitNote;
  return { storeId: storeId, avg: avg, count: count, mgrCount: mgrCount, crewCount: crewCount, crewTotal: crewTotal, mgrSat: mgrSatOut, crewAvg: crewAvg, quitWarnCount: quitWarnCount, fallback: false, companyAvg: null, companyCount: 0, factor: f, text: text };
}
function staffServiceFactor(store) { return staffServiceView(store).factor; }
/* 单店详情里的一行：本店员工满意度 + 对来客的影响说法。
 * 说法里只有数字与固定话术，不拼店名等外部文字。 */
function storeStaffServiceHTML(store) {
  var v = staffServiceView(store);
  if (v.avg == null) return '';
  var compRow = (!v.fallback && (v.mgrSat != null || v.crewAvg != null))
    ? '<div class="kvR"><span>店长 / 店员平均</span><b>'
      + (v.mgrSat != null ? v.mgrSat + ' 分' : '—') + ' / '
      + (v.crewAvg != null ? v.crewAvg + ' 分' : '—') + '</b></div>'
    : '';
  return '<div class="kvR"><span>本店员工满意度</span><b>' + v.avg + ' 分'
    + (v.fallback ? '（按全公司平均）' : '') + '</b></div>'
    + compRow
    + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin:4px 0 8px">' + v.text + '</div>';
}
/* v3.06 总部办公环境 → 总部员工满意度（因果联动，单一出口）。
 * 老板把总部摆得更舒适、工位更够、会议更顺手，在总部上班的
 * 人日子就过得舒坦些；摆得拥挤局促，人心里也堵。这一截只进
 * life.js 每日满意度落点一处：部门办事快慢、离职意愿都顺着
 * 满意度本身走，不再另加一截，免得同一件事算两遍。门店店员
 * 不在总部上班，不受这一截影响，来客那条链照旧。
 * 读数防御式：总部装修那边给的只读派生在场才读（系数恒以
 * 开局样子为原点、封顶 0.96–1.06）；不在场、读数坏了、或
 * 总部还没重新布置过，一律按开局样子算，满意度一分不动。
 * 换算：系数每高 0.01，满意度落点高 1 分，最高 +6 分；
 * 每低 0.01 低 1 分，最多 −4 分（系数下限 0.96）。 */
var HQ_OFFICE_SAT_PARAMS = { factorMin: 0.96, factorMax: 1.06, adjMin: -4, adjMax: 6 };
function hqOfficeSatView() {
  var P = HQ_OFFICE_SAT_PARAMS;
  var neutral = { applied: false, factor: 1, adj: 0, grade: '开局样子',
    text: '总部还是开局的样子，办公环境没给满意度添分，也没扣分；把总部摆得更舒适、工位更够，大家上班舒坦，满意度会慢慢往上走。' };
  var rep = null, factor = null;
  try {
    if (typeof hqDecorReport === 'function') rep = hqDecorReport();
  } catch (e) { rep = null; }
  if (rep && typeof rep === 'object' && !Array.isArray(rep)) {
    if (rep.applied !== true) return neutral;
    factor = rep.factor;
  } else {
    try {
      if (typeof hqDecorFactor === 'function') factor = hqDecorFactor();
    } catch (e2) { factor = null; }
    if (factor == null || factor === 1) return neutral;
    rep = { applied: true, grade: '' };
  }
  if (typeof factor !== 'number' || !isFinite(factor)) return neutral;
  factor = Math.max(P.factorMin, Math.min(P.factorMax, factor));
  var adj = Math.max(P.adjMin, Math.min(P.adjMax,
    Math.round((factor - 1) * 1000) / 10));
  var grade = (rep && typeof rep.grade === 'string' && rep.grade)
    ? rep.grade
    : (adj >= 3 ? '气派舒适' : adj >= 0.5 ? '宽敞顺手'
      : adj <= -1.5 ? '拥挤局促' : '中规中矩');
  var text = adj > 0
    ? '总部现在' + grade + '，在总部上班舒坦些，大家的满意度落点比开局样子高约 ' + adj + ' 分，日子久了离职意愿也会低一些。'
    : adj < 0
      ? '总部现在' + grade + '，工位和会议都挤，大家的满意度落点比开局样子低约 ' + Math.abs(adj) + ' 分；把总部重新摆一摆，满意度能回来。'
      : '总部重新布置过，样子和开局差不多，办公环境没给满意度添分，也没扣分。';
  return { applied: true, factor: Math.round(factor * 10000) / 10000,
    adj: adj, grade: grade, text: text };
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
  const e = { id: ++empSeq, name: name || '新员工', dept: deptId, pos: posName, slot: p ? p[0] : posName, level: /经理/.test(posName) ? '经理' : /主管/.test(posName) ? '主管' : '中级', ability, yrs: 1 + Math.floor(r() * 4), salary, workload: 85, perf: 72 + Math.floor(r() * 15), skills: [...DEPT_SKILLS[deptId]].slice(0, 2).map(s => s + '·熟练'), risk: '低', potential: ability >= 75 ? '中' : '一般', joinDay: gDay, status: '试用期', succ: '',
    probationDueDay: gDay + HR_CONTRACT_PARAMS.probationDays,
    contractEndDay: gDay + HR_CONTRACT_PARAMS.contractDays, contractTermCount: 1 };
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
/* ================= 试用期转正与劳动合同（v3.06 人力资源轮动） =================
 * 此前试用期的人永远转不了正：提拔、培训、晋升考核都挡在
 * 「转正后再谈」，人却没有转正的路；劳动合同到期也只有一句
 * 写死的提醒。照真实连锁餐饮总部人事走：入职签三年合同、
 * 试用期三个月；到期看绩效，70 分过线转正，月薪涨 5%（不
 * 超过岗位薪资带上限，本来就在带外的不降），满意度涨一点，
 * 之后提拔培训考核照常能走。干得特别好（满一个月、绩效
 * 85 分以上）可以提前转正。到期绩效没过线，先延长观察一个
 * 月（只延一次，人心里会堵，满意度跌一点）；延完还不过线，
 * 老板亲手拍板转不转。合同到期前两个月起可以续签，一续
 * 三年；连签两次之后第三次签无固定期限，不再到期。拖过
 * 到期日还没续的单列出来催办，续上从续签日重新算三年。
 * 老花名册没有这些日子记录：按入职日推算（试用期入职满
 * 三个月、合同入职满三年），只看不写，开局数字不动；真办
 * 转正/延长/续签时才把日子记到本人档案上，随花名册存档。
 * 拒绝一律零副作用：先验完再动人。 */
var HR_CONTRACT_PARAMS = {
  probationDays: 90, earlyDays: 30, earlyPerf: 85, passPerf: 70,
  extendDays: 30, raiseRate: 1.05, confirmSatUp: 4, extendSatDown: 3,
  contractDays: 1095, renewWindowDays: 60, renewSatUp: 2,
};
function _hrDayNum(v) {
  return (typeof v === 'number' && isFinite(v) && v > 0 && v <= 36500)
    ? Math.floor(v) : null;
}
function _hrJoinDay(e) {
  var j = _hrDayNum(e && e.joinDay);
  return (j != null && j <= gDay) ? j : gDay;
}
function _hrProbationDue(e) {
  var d = _hrDayNum(e && e.probationDueDay);
  return d != null ? d : _hrJoinDay(e) + HR_CONTRACT_PARAMS.probationDays;
}
function _hrContractEnd(e) {
  if (e && e.contractOpenEnded === true) return null;
  var d = _hrDayNum(e && e.contractEndDay);
  return d != null ? d : _hrJoinDay(e) + HR_CONTRACT_PARAMS.contractDays;
}
function _hrTermCount(e) {
  var n = e && e.contractTermCount;
  return (typeof n === 'number' && isFinite(n) && n >= 1)
    ? Math.min(9, Math.floor(n)) : 1;
}
function _hrPerf(e) {
  var p = e && e.perf;
  return (typeof p === 'number' && isFinite(p))
    ? Math.max(0, Math.min(100, p)) : 0;
}
function _hrRaiseTo(e) {
  var sal = (typeof e.salary === 'number' && isFinite(e.salary) && e.salary > 0)
    ? e.salary : 0;
  if (!sal) return 0;
  var band = _parseBand(((DEPT_POS[e.dept] || [])
    .find(function (p) { return p[0] === e.slot; }) || [0, 0, 0, '¥7–9k'])[3]);
  var up = Math.round(sal * HR_CONTRACT_PARAMS.raiseRate / 100) * 100;
  return Math.max(sal, Math.min(band[1], up));
}
function _hrSatShift(e, delta) {
  if (typeof e.satisfaction === 'number' && isFinite(e.satisfaction)) {
    e.satisfaction = Math.max(15, Math.min(98, e.satisfaction + delta));
  }
}
function _hrFindEmp(id) {
  seedTalent();
  var list = (typeof EMP !== 'undefined' && Array.isArray(EMP)) ? EMP : [];
  for (var i = 0; i < list.length; i++) {
    if (list[i] && String(list[i].id) === String(id)) return list[i];
  }
  return null;
}
function _hrProbationRow(e) {
  var P = HR_CONTRACT_PARAMS;
  var due = _hrProbationDue(e), perf = _hrPerf(e);
  var served = Math.max(0, gDay - _hrJoinDay(e));
  var extended = e.probationExtended === true;
  var dueReached = gDay >= due;
  var early = !dueReached && served >= P.earlyDays && perf >= P.earlyPerf;
  var canConfirm = early || (dueReached && (perf >= P.passPerf || extended));
  var d = deptById(e.dept);
  return { id: e.id, name: e.name, deptName: d ? d.name : e.dept, pos: e.pos,
    joinDay: _hrJoinDay(e), dueDay: due, daysLeft: due - gDay,
    overdueDays: Math.max(0, gDay - due), perf: perf, servedDays: served,
    extended: extended, early: early, canConfirm: canConfirm,
    perfLow: perf < P.passPerf,
    canExtend: dueReached && perf < P.passPerf && !extended,
    salary: e.salary, raiseTo: _hrRaiseTo(e) };
}
function hrContractInfo() {
  seedTalent();
  var P = HR_CONTRACT_PARAMS;
  var list = (typeof EMP !== 'undefined' && Array.isArray(EMP)) ? EMP : [];
  var probation = [], contractsDue = [], openEnded = 0, vacancy = 0;
  list.forEach(function (e) {
    if (!e || (e.status !== '在职' && e.status !== '试用期')) return;
    if (e.status === '试用期') probation.push(_hrProbationRow(e));
    var end = _hrContractEnd(e);
    if (end == null) { openEnded++; return; }
    if (end - gDay <= P.renewWindowDays) {
      var d = deptById(e.dept);
      contractsDue.push({ id: e.id, name: e.name,
        deptName: d ? d.name : e.dept, pos: e.pos, endDay: end,
        daysLeft: end - gDay, overdueDays: Math.max(0, gDay - end),
        termCount: _hrTermCount(e),
        nextOpenEnded: _hrTermCount(e) >= 2 });
    }
  });
  probation.sort(function (a, b) { return a.dueDay - b.dueDay; });
  contractsDue.sort(function (a, b) { return a.endDay - b.endDay; });
  DEPTS.forEach(function (d) {
    (DEPT_POS[d.id] || []).forEach(function (p) {
      vacancy += Math.max(0, p[1] - posStaffed(d.id, p[0]));
    });
  });
  return { ok: true, probation: probation, contractsDue: contractsDue,
    probationDueCount: probation.filter(function (r) {
      return r.daysLeft <= 0; }).length,
    openEndedCount: openEnded, vacancy: vacancy, staff: list.length };
}
function hrProbationConfirm(id) {
  var e = _hrFindEmp(id);
  if (!e) return { ok: false, reason: '花名册里找不到这个人，先刷新名单再看。' };
  if (e.status !== '试用期') {
    return { ok: false, reason: e.name + ' 已经是正式员工了，不用再办转正。' };
  }
  var row = _hrProbationRow(e), P = HR_CONTRACT_PARAMS;
  if (!row.canConfirm) {
    if (row.daysLeft > 0) {
      return { ok: false, reason: e.name + ' 试用期到 ' + fmtDate(row.dueDay) +
        ' 才满三个月，眼下绩效 ' + row.perf + ' 分；满一个月且绩效 ' +
        P.earlyPerf + ' 分以上才能提前转正，先让他再干一阵。' };
    }
    return { ok: false, reason: e.name + ' 试用期满了，但绩效 ' + row.perf +
      ' 分没到 ' + P.passPerf + ' 分过线，先延长观察一个月再看。' };
  }
  var raiseTo = row.raiseTo, salBefore = e.salary;
  e.status = '在职';
  if (raiseTo > 0) e.salary = raiseTo;
  e.probationDoneDay = gDay;
  _hrSatShift(e, P.confirmSatUp);
  var deptName = row.deptName;
  logFlow('转正', e.name + '（' + deptName + ' · ' + e.pos + '）试用期满转正' +
    (row.early ? '（提前转正）' : '') + '，月薪 ' + _talentMoney(salBefore) +
    ' → ' + _talentMoney(e.salary));
  try {
    if (typeof feedAdd === 'function') feedAdd('人力资源中心', e.name,
      '试用期满转正，月薪涨到 ' + _talentMoney(e.salary) +
      '，提拔、培训、晋升考核往后都能走了', '人事');
  } catch (err) {}
  return { ok: true, emp: e, early: row.early, salaryBefore: salBefore,
    salaryAfter: e.salary,
    text: '✔ ' + e.name + ' 已转正，月薪 ' + _talentMoney(salBefore) +
      ' → ' + _talentMoney(e.salary) + '，提拔、培训、晋升考核都能走了。' };
}
function hrProbationExtend(id) {
  var e = _hrFindEmp(id);
  if (!e) return { ok: false, reason: '花名册里找不到这个人，先刷新名单再看。' };
  if (e.status !== '试用期') {
    return { ok: false, reason: e.name + ' 已经是正式员工了，没有试用期可延。' };
  }
  var row = _hrProbationRow(e), P = HR_CONTRACT_PARAMS;
  if (!row.canExtend) {
    if (row.extended) {
      return { ok: false, reason: e.name + ' 的试用期已经延长过一次了，不能再延；转不转正老板亲手拍板。' };
    }
    if (row.daysLeft > 0) {
      return { ok: false, reason: e.name + ' 试用期还没满，到 ' +
        fmtDate(row.dueDay) + ' 再看绩效定转正还是延长。' };
    }
    return { ok: false, reason: e.name + ' 绩效 ' + row.perf + ' 分已经过线，直接转正就行，不用延长。' };
  }
  e.probationDueDay = Math.max(row.dueDay, gDay) + P.extendDays;
  e.probationExtended = true;
  _hrSatShift(e, -P.extendSatDown);
  logFlow('转正', e.name + '（' + row.deptName + ' · ' + e.pos +
    '）试用期绩效 ' + row.perf + ' 分没过线，延长观察一个月，到 ' +
    fmtDate(e.probationDueDay) + ' 再定');
  return { ok: true, emp: e, dueDay: e.probationDueDay,
    text: '✔ ' + e.name + ' 试用期延长观察一个月，到 ' +
      fmtDate(e.probationDueDay) + ' 再看绩效定转正。' };
}
function hrContractRenew(id) {
  var e = _hrFindEmp(id);
  if (!e) return { ok: false, reason: '花名册里找不到这个人，先刷新名单再看。' };
  if (e.status !== '在职' && e.status !== '试用期') {
    return { ok: false, reason: e.name + ' 已经不在公司了，合同不用再续。' };
  }
  var P = HR_CONTRACT_PARAMS, end = _hrContractEnd(e);
  if (end == null) {
    return { ok: false, reason: e.name + ' 签的是无固定期限合同，不用到期再续。' };
  }
  if (end - gDay > P.renewWindowDays) {
    return { ok: false, reason: e.name + ' 的合同到 ' + fmtDate(end) +
      ' 才到期，还早；到期前两个月再谈续签。' };
  }
  var count = _hrTermCount(e) + 1;
  e.contractTermCount = count;
  var openEnded = count >= 3;
  if (openEnded) {
    e.contractOpenEnded = true;
    e.contractEndDay = null;
  } else {
    e.contractEndDay = (gDay > end ? gDay : end) + P.contractDays;
  }
  _hrSatShift(e, P.renewSatUp);
  var d = deptById(e.dept);
  logFlow('合同', e.name + '（' + (d ? d.name : e.dept) + ' · ' + e.pos +
    '）劳动合同续签' + (openEnded
      ? '，连签两次后这次签无固定期限'
      : '三年，到 ' + fmtDate(e.contractEndDay)));
  try {
    if (typeof feedAdd === 'function') feedAdd('人力资源中心', e.name,
      openEnded ? '劳动合同续签，这次签的是无固定期限，心里踏实了'
        : '劳动合同续签三年，到 ' + fmtDate(e.contractEndDay), '人事');
  } catch (err) {}
  return { ok: true, emp: e, openEnded: openEnded,
    endDay: openEnded ? null : e.contractEndDay,
    text: openEnded
      ? '✔ ' + e.name + ' 已续签无固定期限合同，往后不用再惦记到期。'
      : '✔ ' + e.name + ' 合同已续签三年，到 ' + fmtDate(e.contractEndDay) + '。' };
}
function _hrEsc(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}
function hrContractHTML() {
  var info = hrContractInfo(), P = HR_CONTRACT_PARAMS;
  var note = 'style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.7"';
  var probRows = info.probation.slice(0, 12).map(function (r) {
    var when = r.overdueDays > 0
      ? '<b style="color:#FF9D9D">已逾期 ' + r.overdueDays + ' 天</b>'
      : r.daysLeft === 0 ? '<b style="color:#F5C86B">今天到期</b>'
        : '还剩 ' + r.daysLeft + ' 天';
    var btn = r.canConfirm
      ? '<button class="actBtn" data-hr-confirm="' + r.id + '">'
        + (r.early ? '提前转正' : '转正') + ' · 月薪涨到 '
        + _talentMoney(r.raiseTo) + '</button>'
      : r.canExtend
        ? '<button class="actBtn" data-hr-extend="' + r.id + '">延长观察一个月</button>'
        : '<span style="color:var(--mut);font-size:12px;font-weight:700">'
          + (r.daysLeft > 0 ? '等期满再定' : '等老板拍板') + '</span>';
    return '<div class="kvR"><span>' + _hrEsc(r.name) + ' · '
      + _hrEsc(r.deptName) + ' ' + _hrEsc(r.pos) + '<br><small style="color:var(--mut)">'
      + fmtDate(r.joinDay) + ' 入职 · 试用期到 ' + fmtDate(r.dueDay)
      + ' · 绩效 ' + r.perf + ' 分' + (r.extended ? ' · 已延长过一次' : '')
      + '</small></span><b>' + when + ' ' + btn + '</b></div>';
  }).join('');
  var conRows = info.contractsDue.slice(0, 12).map(function (r) {
    var when = r.overdueDays > 0
      ? '<b style="color:#FF9D9D">已过期 ' + r.overdueDays + ' 天没续</b>'
      : '还剩 ' + r.daysLeft + ' 天';
    return '<div class="kvR"><span>' + _hrEsc(r.name) + ' · '
      + _hrEsc(r.deptName) + ' ' + _hrEsc(r.pos) + '<br><small style="color:var(--mut)">'
      + '第 ' + r.termCount + ' 次合同到 ' + fmtDate(r.endDay)
      + (r.nextOpenEnded ? ' · 这次续签无固定期限' : ' · 续签三年')
      + '</small></span><b>' + when
      + ' <button class="actBtn" data-hr-renew="' + r.id + '">续签</button></b></div>';
  }).join('');
  return '<div class="miniCard glass"><h4>试用期转正与劳动合同</h4>' +
    '<div class="kvR"><span>总部在岗</span><b>' + info.staff + ' 人 · 岗位空缺 '
    + info.vacancy + ' 人</b></div>' +
    '<div class="kvR"><span>试用期</span><b>' + info.probation.length
    + ' 人（到期未定 ' + info.probationDueCount + ' 人）</b></div>' +
    '<div class="kvR"><span>合同临近到期</span><b>' + info.contractsDue.length
    + ' 份 · 无固定期限 ' + info.openEndedCount + ' 份</b></div>' +
    (probRows || '<div ' + note + '>眼下没有人在试用期。</div>') +
    (info.probation.length > 12
      ? '<div ' + note + '>试用期名单先列到期最近的 12 人，其余 ' +
        (info.probation.length - 12) + ' 人到期前会排到前面来。</div>' : '') +
    (conRows || '<div ' + note + '>近两个月没有合同到期。</div>') +
    (info.contractsDue.length > 12
      ? '<div ' + note + '>合同名单先列到期最近的 12 份，其余 ' +
        (info.contractsDue.length - 12) + ' 份随后排到前面来。</div>' : '') +
    '<div ' + note + '>试用期三个月，绩效 ' + P.passPerf +
    ' 分过线转正、月薪涨 5%；满一个月绩效 ' + P.earlyPerf +
    ' 分以上可以提前转正。没过线先延长观察一个月，只延一次。' +
    '合同三年一签，到期前两个月续签；连签两次后第三次签无固定期限。' +
    '转正之前提拔、培训、晋升考核都走不了，逾期的人先办。</div></div>';
}
function hrContractBind(el, redraw) {
  if (!el || !el.querySelectorAll) return;
  var act = function (fn, id) {
    var r = fn(id);
    if (typeof toastMsg === 'function') {
      toastMsg(r.ok ? r.text : r.reason);
    }
    if (r.ok && typeof redraw === 'function') redraw();
  };
  el.querySelectorAll('[data-hr-confirm]').forEach(function (b) {
    b.addEventListener('click', function () {
      act(hrProbationConfirm, b.getAttribute('data-hr-confirm'));
    });
  });
  el.querySelectorAll('[data-hr-extend]').forEach(function (b) {
    b.addEventListener('click', function () {
      act(hrProbationExtend, b.getAttribute('data-hr-extend'));
    });
  });
  el.querySelectorAll('[data-hr-renew]').forEach(function (b) {
    b.addEventListener('click', function () {
      act(hrContractRenew, b.getAttribute('data-hr-renew'));
    });
  });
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
  /* v2.39 组织变革深化：层级/授权/考核/重组，默认全为现行口径 */
  layerDefault: 3, layerDownBase: 10000, layerDownPerHead: 4000,
  layerUpBase: 20000, layerUpPerHead: 2000, layerDays: 21, layerPenalty: 3,
  authDefault: 50000, authCost: 8000, authReviewDays: 30,
  kpiCost: 15000, reorgConsultBase: 30000, reorgConsultPerHead: 500,
};
var ORG_AUTH_TIERS = [20000, 50000, 150000, 500000];
var ORG_KPI_SCHEMES = {
  balanced: { name: '均衡考核', bonusRate: 0.08, effMod: 0 },
  growth: { name: '业绩冲刺', bonusRate: 0.15, effMod: 1 },
  quality: { name: '质量服务', bonusRate: 0.10, effMod: 1 },
  cost: { name: '成本管控', bonusRate: 0.05, effMod: 0 },
};
var ORG_KPI_CYCLES = [30, 90, 180];
function _orgState(create) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.employees) return null;
    let o = GAME.state.employees.org;
    if (!o || typeof o !== 'object') {
      if (!create) return null;
      o = { seq: 0, merged: {}, splits: {}, reports: {}, succ: {}, transitions: [], vacancies: {}, lastDay: gDay, history: [],
        layers: {}, layerMoved: {}, layerBudgetDelta: {}, auth: {}, authSince: {},
        authStats: { skipped: 0, savedDays: 0, riskLoss: 0, reviews: 0 }, kpi: null, reorg: null, reorgReports: [] };
      GAME.state.employees.org = o;
      return o;
    }
    if (!o.merged) o.merged = {}; if (!o.splits) o.splits = {}; if (!o.reports) o.reports = {};
    if (!o.succ) o.succ = {}; if (!Array.isArray(o.transitions)) o.transitions = [];
    if (!o.vacancies) o.vacancies = {}; if (!Array.isArray(o.history)) o.history = [];
    /* v2.39 懒补齐：旧档没有这些键即现行层级/授权/考核，数字不变 */
    if (!o.layers) o.layers = {}; if (!o.layerMoved) o.layerMoved = {};
    if (!o.layerBudgetDelta) o.layerBudgetDelta = {};
    if (!o.auth) o.auth = {}; if (!o.authSince) o.authSince = {};
    if (!o.authStats) o.authStats = { skipped: 0, savedDays: 0, riskLoss: 0, reviews: 0 };
    if (!('kpi' in o)) o.kpi = null;
    if (!('reorg' in o)) o.reorg = null;
    if (!Array.isArray(o.reorgReports)) o.reorgReports = [];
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
/* v3.17 审批积压拖办事速度：桌上压着的待批件数，过去只在
 * 健康分里报个数，不真拖事。真实公司里采购、招聘、装修款
 * 都等签字，压得越多，下面的人越只能干等。本中心待批在
 * 4 件以内是寻常日子（开局每中心至多 4 件，恒为 0、开局
 * 零变化）；超出后每多压 2 件办事慢 1 分，封顶慢 3 分。
 * 只经 orgEffMod 一处进部门效率（单一出口），不另扣钱、
 * 不另扣来客；健康分那一维只是报数，不重复算。只读现有
 * 审批单，不替玩家建单、不落新键；单子还没打开时恒为 0。 */
var APPR_DRAG_PARAMS = { free: 4, per: 2, cap: 3 };
function apprDragView(d) {
  var none = { pending: 0, drag: 0, text: '' };
  if (!d || !d.name) return none;
  var list = null;
  try { list = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR : null; } catch (e) { list = null; }
  if (!list) return none;
  var pending = 0;
  list.forEach(function (a) {
    if (a && a.status === '待审批' && a.dept === d.name) pending++;
  });
  var over = pending - APPR_DRAG_PARAMS.free;
  var drag = over > 0
    ? -Math.min(APPR_DRAG_PARAMS.cap, Math.ceil(over / APPR_DRAG_PARAMS.per)) : 0;
  return { pending: pending, drag: drag,
    text: drag < 0
      ? '桌上压着 ' + pending + ' 件待批的事，采购和排期都得等签字，这阵子办事慢了约 ' +
        (-drag) + ' 分；批掉几件，手头就顺了。'
      : '' };
}
function apprDragMod(d) { return apprDragView(d).drag; }
/* 组织对部门效率的长期/过渡影响（默认开局恒为 0，不动既有数值） */
function orgEffMod(d) {
  const drag = apprDragMod(d);
  const o = _orgState(false);
  if (!o || !d) return drag;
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
  /* v2.39：层级少拍板快、层级多多一道手（大部门有人分担不扣）；
   * 授权下放少等审批、收回事事上报；考核方案与周期同理。
   * 默认 3 层 / 授权 ¥5 万 / 均衡考核 90 天恒为 0。 */
  const layer = (o.layers && o.layers[d.id]) || ORG_PARAMS.layerDefault;
  if (layer === 2) mod += 2;
  else if (layer === 4 && (d.hc || 0) < 24) mod -= 1;
  const auth = (o.auth && o.auth[d.id]) || ORG_PARAMS.authDefault;
  if (auth > ORG_PARAMS.authDefault) mod += 1;
  else if (auth < ORG_PARAMS.authDefault) mod -= 1;
  if (o.kpi && ORG_KPI_SCHEMES[o.kpi.scheme]) {
    mod += ORG_KPI_SCHEMES[o.kpi.scheme].effMod;
    if (o.kpi.cycle === 30) mod -= 1;
  }
  return mod + drag;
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
  /* v2.39 日界：授权审批生效与抽查、考核到期结算、重组过渡采样与复盘 */
  try { orgAuthTick(); } catch (err) {}
  try { orgKpiTick(); } catch (err) {}
  try { orgReorgTick(); } catch (err) {}
  o.lastDay = gDay;
}
/* ================= 组织变革深化（v2.39） =================
 * ① 管理层级：每个中心现行 3 层（总监—副总监—经理主管）。撤到
 *    2 层拍板快一截、月预算省下副总监层的管理开支，但副总监改任
 *    经理、总监直管、经理负荷
 *    上升；加到 4 层多一位副总监分担，大部门不拖慢、小部门多一道手。
 * ② 授权额度：现行总监能拍板 ¥5 万以内的事。下放到 ¥15 万/¥50 万，
 *    额度内的花钱审批总监批了就生效、不再等财务与 CEO；收回到
 *    ¥2 万，连 ¥5 万以内的也要 CEO 再看一眼。额度放得越大，审计
 *    每 30 天抽查时查出的虚报浪费越多，真金白银扣现金。
 * ③ 考核制度：方案（均衡/业绩冲刺/质量服务/成本管控）与周期
 *    （30/90/180 天）到期真结算——绩效按方案重新排布，前两成发
 *    奖金（真扣现金）、士气涨，末两成士气跌；周期越短奖金付得
 *    越勤、填表越烦，周期越长绩效越跟不上近况。
 * ④ 组织重组：先定方案（请咨询、摸清阻力与士气、算过渡期效率
 *    曲线），再发补偿执行（合并/拆分/层级/授权/考核都走各自的
 *    真账），过渡期逐日记录效率，期满出复盘报告对照当初的估算。
 * 全部状态挂 employees.org 懒补齐，默认开局与 v2.38 数字一致。 */
function orgLayerOf(deptId) {
  const o = _orgState(false);
  return (o && o.layers && o.layers[deptId]) || ORG_PARAMS.layerDefault;
}
function orgDecisionDays(deptId) {
  const layer = orgLayerOf(deptId);
  return layer === 2 ? 1 : layer === 4 ? 3 : 2;
}
function _orgManagers(deptId) {
  return deptEmps(deptId).filter(e => ['经理', '主管', '副总监', '办公室副主任'].includes(e.level));
}
function orgSetLayerCheck(deptId, target) {
  seedTalent(); orgEnsure();
  const d = deptById(deptId);
  if (!d) return { ok: false, reason: '没找到这个部门。' };
  if (deptId === 'ceo') return { ok: false, reason: 'CEO 办公室就这么几个人，层级不动。' };
  target = Math.round(+target);
  if (![2, 3, 4].includes(target)) return { ok: false, reason: '管理层级只能是 2 层、3 层或 4 层。' };
  const from = orgLayerOf(deptId);
  if (target === from) return { ok: false, reason: d.name + '现在就是 ' + from + ' 层，不用调整。' };
  if (Math.abs(target - from) > 1) return { ok: false, reason: '一次只调整一层，先从 ' + from + ' 层走到 ' + (from + Math.sign(target - from)) + ' 层，稳住了再说。' };
  const mgrs = _orgManagers(deptId);
  const down = target < from;
  const cost = down
    ? ORG_PARAMS.layerDownBase + mgrs.length * ORG_PARAMS.layerDownPerHead
    : ORG_PARAMS.layerUpBase + mgrs.length * ORG_PARAMS.layerUpPerHead;
  if (_orgCash() < cost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，把' + d.name + '从 ' + from + ' 层调整到 ' + target + ' 层要花 ' + _talentMoney(cost) + '（' + (down ? '安抚补偿与交接' : '新设岗位与交接') + '），还差 ' + _talentMoney(cost - _orgCash()) + '。', dept: d, from, target, cost, affected: mgrs.length };
  return { ok: true, dept: d, from, target, cost, affected: mgrs.length, days: ORG_PARAMS.layerDays, penalty: ORG_PARAMS.layerPenalty };
}
function orgSetLayer(deptId, target) {
  const chk = orgSetLayerCheck(deptId, target);
  if (!chk.ok) return chk;
  if (!_orgSpend(chk.cost, '组织调整：' + chk.dept.name + '管理层级 ' + chk.from + ' 层改 ' + chk.target + ' 层')) return { ok: false, reason: '现金不够，这笔调整的钱没付出去，层级没改成。' };
  const o = _orgState(true), d = chk.dept, es = deptEmps(deptId);
  const moved = [];
  let budgetDelta = 0;
  if (chk.from === 3 && chk.target === 2) {
    /* 撤掉副总监这一层：副总监改任经理，总监直管经理主管 */
    es.filter(e => e.level === '副总监' || e.level === '办公室副主任').forEach(e => {
      e._layerFrom = e.level; e.level = '经理'; moved.push(e.id);
    });
    _orgMorale(_orgManagers(deptId), -4, 5, 6);
    budgetDelta = -0.3;
  } else if (chk.from === 2 && chk.target === 3) {
    const ids = (o.layerMoved[deptId] || {}).ids || [];
    es.filter(e => ids.includes(e.id)).forEach(e => {
      if (e._layerFrom) e.level = e._layerFrom;
      delete e._layerFrom;
      moved.push(e.id);
    });
    _orgMorale(es.filter(e => moved.includes(e.id)), 3, -3, -4);
    budgetDelta = 0;
  } else if (chk.from === 3 && chk.target === 4) {
    const cands = es.filter(e => e.level === '经理').sort((a, b) => (b.ability + b.perf) - (a.ability + a.perf)).slice(0, 2);
    const pool = cands.length ? cands : es.filter(e => ['主管', '资深', '高级'].includes(e.level)).sort((a, b) => (b.ability + b.perf) - (a.ability + a.perf)).slice(0, 2);
    pool.forEach(e => {
      moved.push(e.id);
      e._layerFrom = e.level; e._layerSalary = e.salary;
      e.level = e.level === '经理' ? '副总监' : '经理';
      e.salary = Math.round(e.salary * 1.08 / 100) * 100;
    });
    _orgMorale(pool, 3, -2, -5);
    budgetDelta = 0.4;
  } else if (chk.from === 4 && chk.target === 3) {
    const ids = (o.layerMoved[deptId] || {}).ids || [];
    es.filter(e => ids.includes(e.id)).forEach(e => {
      moved.push(e.id);
      if (e._layerFrom) e.level = e._layerFrom;
      if (e._layerSalary) e.salary = e._layerSalary;
      delete e._layerFrom; delete e._layerSalary;
    });
    _orgMorale(es.filter(e => moved.includes(e.id)), -3, 3, 4);
    budgetDelta = 0;
  }
  const oldDelta = o.layerBudgetDelta[deptId] || 0;
  d.budget = Math.round((d.budget + budgetDelta - oldDelta) * 10) / 10;
  o.layerBudgetDelta[deptId] = budgetDelta;
  o.layers[deptId] = chk.target;
  o.layerMoved[deptId] = { ids: moved, from: chk.from, target: chk.target, day: gDay };
  d._x = null;
  _orgTransition(o, deptId, 'layer', ORG_PARAMS.layerDays, ORG_PARAMS.layerPenalty, '层级调整后的磨合');
  const text = d.name + '管理层级从 ' + chk.from + ' 层调整到 ' + chk.target + ' 层：' + moved.length + ' 位同事的职级跟着变，月预算 ' + (budgetDelta < 0 ? '省下 ¥' + Math.abs(budgetDelta) + ' 万管理开支' : budgetDelta > 0 ? '多出 ¥' + budgetDelta + ' 万管理开支' : '回到原数') + '，往后拍板约 ' + orgDecisionDays(deptId) + ' 天，花费 ' + _talentMoney(chk.cost) + '，磨合 ' + ORG_PARAMS.layerDays + ' 天';
  _orgHistory(o, text);
  logFlow('组织调整', text);
  try { if (typeof histRecord === 'function') histRecord('组织', d.name + '管理层级改 ' + chk.target + ' 层', text, -chk.cost); } catch (err) {}
  if (typeof feedAdd === 'function') { try { feedAdd(d.name, leadName(d), d.name + '从今天起按 ' + chk.target + ' 层管事，找谁拍板先认清新层级', '人事'); } catch (err) {} }
  return { ok: true, dept: d.name, from: chk.from, target: chk.target, cost: chk.cost, affected: moved.length, budgetDelta, decisionDays: orgDecisionDays(deptId), days: ORG_PARAMS.layerDays, effMod: orgEffMod(d) };
}
function orgAuthOf(deptId) {
  const o = _orgState(false);
  return (o && o.auth && o.auth[deptId]) || ORG_PARAMS.authDefault;
}
function orgApprovalRoute(deptId, amount) {
  const limit = orgAuthOf(deptId);
  const days = orgDecisionDays(deptId);
  if (amount <= limit) return { withinAuth: true, limit, steps: 1, days, finalBy: '部门总监' };
  if (amount <= 50000) return { withinAuth: false, limit, steps: 3, days: days + 2, finalBy: 'CEO' };
  if (amount <= 500000) return { withinAuth: false, limit, steps: 3, days: days + 2, finalBy: 'CEO' };
  return { withinAuth: false, limit, steps: 4, days: days + 3, finalBy: '董事会' };
}
function orgSetAuthCheck(deptId, limit) {
  seedTalent(); orgEnsure();
  const d = deptById(deptId);
  if (!d) return { ok: false, reason: '没找到这个部门。' };
  if (deptId === 'ceo') return { ok: false, reason: 'CEO 办公室本来就是最后一道，授权额度不用给它定。' };
  if (deptId === 'aud') return { ok: false, reason: '审计风控中心是查账的，给它下放花钱的额度就查不了自己了。' };
  limit = Math.round(+limit);
  if (!ORG_AUTH_TIERS.includes(limit)) return { ok: false, reason: '授权额度只能定 ¥2 万、¥5 万、¥15 万或 ¥50 万四档。' };
  const from = orgAuthOf(deptId);
  if (limit === from) return { ok: false, reason: d.name + '总监现在就能拍板 ' + _talentMoney(from) + ' 以内的事，不用调整。' };
  if (_orgCash() < ORG_PARAMS.authCost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，调整授权要发文、培训、改审批名单，花费 ' + _talentMoney(ORG_PARAMS.authCost) + '，还差 ' + _talentMoney(ORG_PARAMS.authCost - _orgCash()) + '。', dept: d, from, limit, cost: ORG_PARAMS.authCost };
  return { ok: true, dept: d, from, limit, cost: ORG_PARAMS.authCost };
}
function orgSetAuth(deptId, limit) {
  const chk = orgSetAuthCheck(deptId, limit);
  if (!chk.ok) return chk;
  if (!_orgSpend(chk.cost, '组织调整：' + chk.dept.name + '授权额度 ' + _talentMoney(chk.from) + ' 改 ' + _talentMoney(chk.limit))) return { ok: false, reason: '现金不够，这笔调整的钱没付出去，授权没改成。' };
  const o = _orgState(true), d = chk.dept;
  o.auth[deptId] = chk.limit;
  o.authSince[deptId] = gDay;
  if (chk.limit > chk.from) _orgMorale(deptEmps(deptId), 2, -1, 0);
  else _orgMorale(deptEmps(deptId), -3, 2, 0);
  const text = d.name + '总监的授权额度从 ' + _talentMoney(chk.from) + ' 调整到 ' + _talentMoney(chk.limit) + '：' + (chk.limit > chk.from ? '额度内的花钱审批总监批了就生效，不再等财务与 CEO，部门少等一截；额度放得大，审计每 ' + ORG_PARAMS.authReviewDays + ' 天抽查一次，虚报浪费查出来真扣现金' : '超过额度的事要多过 CEO 一道，部门效率先慢一截，换来花钱更稳') + '，花费 ' + _talentMoney(chk.cost);
  _orgHistory(o, text);
  logFlow('组织调整', text);
  try { if (typeof histRecord === 'function') histRecord('组织', d.name + '授权额度改 ' + _talentMoney(chk.limit), text, -chk.cost); } catch (err) {}
  return { ok: true, dept: d.name, from: chk.from, limit: chk.limit, cost: chk.cost, effMod: orgEffMod(d) };
}
/* 授权在审批单上真生效：下放的额度内总监批完即通过；收回后
 * 超额度的单子补一道 CEO。默认 ¥5 万时两条都不触发，零变化。 */
function orgAuthTick() {
  const o = _orgState(false);
  if (!o || typeof APPR === 'undefined' || !Array.isArray(APPR)) return { skipped: 0, added: 0 };
  let skipped = 0, added = 0;
  APPR.forEach(a => {
    if (!a || a.status !== '待审批' || !a.money || !a.amount) return;
    if (a.type === '重大投资' || a.capitalChannelId || a.brandId) return;
    const d = DEPTS.find(x => x.name === a.dept);
    if (!d || d.id === 'ceo' || d.id === 'aud') return;
    const limit = orgAuthOf(d.id);
    if (limit > ORG_PARAMS.authDefault && a.amount > ORG_PARAMS.authDefault && a.amount <= limit) {
      const first = (a.levels || [])[0];
      if (!first || first.status !== 'done') return;
      (a.levels || []).forEach(l => {
        if (l.status !== 'done') { l.status = 'done'; l.opinion = '在' + d.name + '总监授权额度（' + _talentMoney(limit) + '）内，总监批准即生效'; l.time = (typeof gameTimeStr === 'function') ? gameTimeStr() : ''; }
      });
      a.status = '已批准';
      a.history = a.history || [];
      a.history.push({ time: (typeof gameTimeStr === 'function') ? gameTimeStr() : '', who: leadName(d) + '（' + d.name + '）', action: '授权内批准', opinion: '金额 ' + _talentMoney(a.amount) + ' 在总监授权额度内，不再等财务与 CEO' });
      o.authStats.skipped++;
      o.authStats.savedDays += 2;
      skipped++;
      logFlow('审批', '「' + a.title + '」' + _talentMoney(a.amount) + ' 在' + d.name + '总监授权额度内，批准即生效，少等财务与 CEO 两道');
    } else if (limit < ORG_PARAMS.authDefault && a.amount > limit && a.amount <= ORG_PARAMS.authDefault) {
      if ((a.levels || []).some(l => l.role === 'CEO')) return;
      a.levels.push({ role: 'CEO', name: '创始人', limit: '≤¥500 万', status: 'wait', opinion: '', time: '' });
      added++;
      logFlow('审批', '「' + a.title + '」' + _talentMoney(a.amount) + ' 超出' + d.name + '总监收回后的授权额度（' + _talentMoney(limit) + '），补一道 CEO 审批');
    }
  });
  /* 额度放大的代价：审计每 30 天抽查，虚报浪费按额度与部门
   * 底子（效率、总监能力）算，真扣现金。 */
  Object.keys(o.auth || {}).forEach(deptId => {
    const limit = o.auth[deptId];
    if (limit <= ORG_PARAMS.authDefault) return;
    const since = o.authSince[deptId] || gDay;
    const periods = Math.floor((gDay - since) / ORG_PARAMS.authReviewDays);
    const doneKey = deptId + 'Reviews';
    o.authStats[doneKey] = o.authStats[doneKey] || 0;
    if (periods <= o.authStats[doneKey]) return;
    const d = deptById(deptId);
    if (!d) return;
    o.authStats[doneKey] = periods;
    o.authStats.reviews++;
    const lead = deptEmps(deptId).find(e => e.level === '总监');
    let rate = 0.02;
    if ((typeof deptEffLive === 'function' ? deptEffLive(d) : d.eff) < 88) rate += 0.02;
    if (!lead || lead.ability < 80) rate += 0.02;
    let h = 0; const s = deptId + '|' + periods;
    for (let i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) % 997;
    const loss = Math.round(limit * rate * (0.5 + (h % 100) / 100));
    if (loss > 0 && _orgSpend(loss, '授权抽查损失：' + d.name)) {
      o.authStats.riskLoss += loss;
      const text = '审计抽查' + d.name + '授权额度内的花销，查出虚报与浪费 ' + _talentMoney(loss) + '，已从现金里扣回（累计抽查损失 ' + _talentMoney(o.authStats.riskLoss) + '）；额度放得越大，这笔账越要盯紧';
      _orgHistory(o, text);
      logFlow('审计', text);
      if (typeof feedAdd === 'function') { try { feedAdd('审计风控中心', leadName(deptById('aud') || d), '抽查' + d.name + '授权花销，查出虚报浪费 ' + _talentMoney(loss), '审计'); } catch (err) {} }
    }
  });
  return { skipped, added };
}
/* ---- 考核制度 ---- */
function orgKpiView() {
  const o = _orgState(false);
  if (!o || !o.kpi) return { scheme: 'balanced', schemeName: '均衡考核', cycle: 90, custom: false, nextDay: null, lastRun: null, runs: 0 };
  return {
    scheme: o.kpi.scheme, schemeName: (ORG_KPI_SCHEMES[o.kpi.scheme] || {}).name || o.kpi.scheme,
    cycle: o.kpi.cycle, custom: true, sinceDay: o.kpi.sinceDay,
    nextDay: o.kpi.lastRunDay + o.kpi.cycle, lastRun: o.kpi.lastRun || null, runs: o.kpi.runs || 0,
  };
}
function orgSetKpiCheck(scheme, cycle) {
  seedTalent(); orgEnsure();
  if (!ORG_KPI_SCHEMES[scheme]) return { ok: false, reason: '考核方案只有均衡考核、业绩冲刺、质量服务、成本管控四种。' };
  cycle = Math.round(+cycle);
  if (!ORG_KPI_CYCLES.includes(cycle)) return { ok: false, reason: '考核周期只能定 30 天、90 天或 180 天。' };
  const cur = orgKpiView();
  if (cur.custom && cur.scheme === scheme && cur.cycle === cycle) return { ok: false, reason: '现在就是「' + cur.schemeName + ' · 每 ' + cycle + ' 天结算」，不用重复定。' };
  if (_orgCash() < ORG_PARAMS.kpiCost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，换考核方案要宣贯、培训、改打分表，花费 ' + _talentMoney(ORG_PARAMS.kpiCost) + '，还差 ' + _talentMoney(ORG_PARAMS.kpiCost - _orgCash()) + '。', scheme, cycle, cost: ORG_PARAMS.kpiCost };
  return { ok: true, scheme, schemeName: ORG_KPI_SCHEMES[scheme].name, cycle, cost: ORG_PARAMS.kpiCost, fromName: cur.schemeName, fromCycle: cur.cycle };
}
function orgSetKpi(scheme, cycle) {
  const chk = orgSetKpiCheck(scheme, cycle);
  if (!chk.ok) return chk;
  if (!_orgSpend(chk.cost, '组织调整：考核改「' + chk.schemeName + '」每 ' + chk.cycle + ' 天结算')) return { ok: false, reason: '现金不够，这笔调整的钱没付出去，考核没改成。' };
  const o = _orgState(true);
  o.kpi = { scheme, cycle, sinceDay: gDay, lastRunDay: gDay, runs: 0, lastRun: null };
  const mood = { growth: [-2, 3], quality: [2, -1], cost: [-3, 2], balanced: [1, 0] }[scheme];
  _orgMorale(EMP.slice(), mood[0], mood[1], 0);
  const text = '考核改成「' + chk.schemeName + '」，每 ' + cycle + ' 天结算一轮（原来「' + chk.fromName + ' · 每 ' + chk.fromCycle + ' 天」）：到期按新方案重排绩效，前两成发奖金、末两成士气受影响，花费 ' + _talentMoney(chk.cost) + '，第一轮 ' + fmtDate(gDay + cycle) + ' 结算';
  _orgHistory(o, text);
  logFlow('考核', text);
  try { if (typeof histRecord === 'function') histRecord('组织', '考核改「' + chk.schemeName + '」', text, -chk.cost); } catch (err) {}
  return { ok: true, scheme, schemeName: chk.schemeName, cycle, cost: chk.cost, nextDay: gDay + cycle };
}
function _orgKpiScore(e, scheme) {
  const sat = (typeof e.satisfaction === 'number') ? e.satisfaction : 72;
  const stress = (typeof e.stress === 'number') ? e.stress : 50;
  if (scheme === 'growth') return e.perf * 0.65 + e.ability * 0.35 + ((e.workload || 85) > 100 ? 3 : 0);
  if (scheme === 'quality') return e.perf * 0.35 + e.ability * 0.35 + sat * 0.30 - Math.max(0, stress - 70) * 0.2;
  if (scheme === 'cost') return e.perf * 0.5 + e.ability * 0.3 + sat * 0.2 - Math.max(-3, Math.min(3, (e.salary - 10000) / 2000));
  return e.perf * 0.45 + e.ability * 0.35 + sat * 0.20;
}
function _orgPerfStats() {
  const n = Math.max(1, EMP.length);
  return {
    avg: Math.round(EMP.reduce((s, e) => s + e.perf, 0) / n * 10) / 10,
    excellentPct: Math.round(EMP.filter(e => e.perf >= 85).length / n * 100),
    lowPct: Math.round(EMP.filter(e => e.perf < 70).length / n * 100),
  };
}
/* 到期结算一轮：绩效按方案重排、奖金真扣、士气分化 */
function orgKpiRun() {
  const o = _orgState(false);
  if (!o || !o.kpi || !EMP || !EMP.length) return null;
  const scheme = o.kpi.scheme, cycle = o.kpi.cycle;
  const before = _orgPerfStats();
  const factor = cycle === 30 ? 0.35 : cycle === 180 ? 0.30 : 0.50;
  const scored = EMP.map(e => ({ e, score: _orgKpiScore(e, scheme) })).sort((a, b) => b.score - a.score);
  scored.forEach(({ e, score }) => {
    e.perf = Math.max(40, Math.min(98, Math.round(e.perf + (score - e.perf) * factor)));
  });
  const topN = Math.max(1, Math.round(EMP.length * 0.2));
  const top = scored.slice(0, topN).map(x => x.e);
  const bottom = scored.slice(-topN).map(x => x.e);
  const middle = scored.slice(topN, -topN).map(x => x.e);
  const bonusDue = top.reduce((s, e) => s + Math.round(e.salary * ORG_KPI_SCHEMES[scheme].bonusRate), 0);
  const bonusPaid = bonusDue > 0 && _orgSpend(bonusDue, '考核奖金：「' + ORG_KPI_SCHEMES[scheme].name + '」前两成') ? bonusDue : 0;
  _orgMorale(top, bonusPaid ? 4 : -2, -2, 0);
  _orgMorale(middle, 1, cycle === 30 ? 2 : 0, 0);
  _orgMorale(bottom, scheme === 'quality' ? -2 : scheme === 'growth' ? -6 : -4, scheme === 'growth' ? 6 : 4, 0);
  const after = _orgPerfStats();
  const run = {
    day: gDay, scheme, schemeName: ORG_KPI_SCHEMES[scheme].name, cycle,
    avgBefore: before.avg, avgAfter: after.avg,
    excellentBefore: before.excellentPct, excellentAfter: after.excellentPct,
    lowBefore: before.lowPct, lowAfter: after.lowPct,
    topCount: top.length, bonusDue, bonusPaid,
    topNames: top.slice(0, 3).map(e => e.name),
  };
  o.kpi.lastRun = run;
  o.kpi.lastRunDay = gDay;
  o.kpi.runs = (o.kpi.runs || 0) + 1;
  const text = '「' + run.schemeName + '」考核结算：平均绩效 ' + before.avg + ' → ' + after.avg + ' 分，优秀（85 分以上）占 ' + before.excellentPct + '% → ' + after.excellentPct + '%，靠后（70 分以下）占 ' + before.lowPct + '% → ' + after.lowPct + '%；前两成 ' + top.length + ' 人' + (bonusPaid ? '发奖金共 ' + _talentMoney(bonusPaid) + '，士气涨' : '本该发奖金 ' + _talentMoney(bonusDue) + '，现金不够没发出去，士气反而跌') + '，末两成士气受影响';
  _orgHistory(o, text);
  logFlow('考核', text);
  if (typeof feedAdd === 'function') { try { feedAdd('人力资源中心', leadName(deptById('hr') || DEPTS[0]), '「' + run.schemeName + '」考核结算完成，前两成 ' + top.length + ' 人' + (bonusPaid ? '奖金已发' : '奖金因现金不足未发'), '人事'); } catch (err) {} }
  return run;
}
function orgKpiTick() {
  const o = _orgState(false);
  if (!o || !o.kpi) return null;
  if (gDay - o.kpi.lastRunDay < o.kpi.cycle) return null;
  return orgKpiRun();
}
/* ---- 组织重组全流程 ---- */
function _orgReorgUnderlying(kind, params) {
  params = params || {};
  if (kind === 'merge') {
    const chk = orgMergeCheck(params.fromId, params.intoId);
    return { chk, label: chk.ok ? chk.from.name + '并入' + chk.into.name : '部门合并', affected: chk.ok ? deptEmps(params.fromId) : [], deptIds: [params.intoId], penalty: ORG_PARAMS.mergePenalty, days: ORG_PARAMS.mergeDays };
  }
  if (kind === 'split') {
    const chk = orgSplitCheck(params.deptId, params.name, params.positions);
    const moved = chk.ok ? deptEmps(params.deptId).filter(e => chk.positions.includes((e.slot || '').replace(/·晋升岗$/, ''))) : [];
    return { chk, label: chk.ok ? '从' + chk.dept.name + '拆出「' + chk.name + '」' : '部门拆分', affected: moved, deptIds: [params.deptId], penalty: ORG_PARAMS.splitPenalty, days: ORG_PARAMS.splitDays };
  }
  if (kind === 'layer') {
    const chk = orgSetLayerCheck(params.deptId, params.target);
    return { chk, label: chk.ok ? chk.dept.name + '管理层级改 ' + chk.target + ' 层' : '管理层级调整', affected: chk.ok ? deptEmps(params.deptId) : [], deptIds: [params.deptId], penalty: ORG_PARAMS.layerPenalty, days: ORG_PARAMS.layerDays };
  }
  if (kind === 'auth') {
    const chk = orgSetAuthCheck(params.deptId, params.limit);
    return { chk, label: chk.ok ? chk.dept.name + '授权额度改 ' + _talentMoney(chk.limit) : '授权额度调整', affected: chk.ok ? deptEmps(params.deptId) : [], deptIds: [params.deptId], penalty: 0, days: 0 };
  }
  if (kind === 'kpi') {
    const chk = orgSetKpiCheck(params.scheme, params.cycle);
    return { chk, label: chk.ok ? '考核改「' + chk.schemeName + '」每 ' + chk.cycle + ' 天结算' : '考核制度调整', affected: chk.ok ? EMP.slice() : [], deptIds: DEPTS.map(d => d.id), penalty: 0, days: 0 };
  }
  return { chk: { ok: false, reason: '重组方案只能选合并、拆分、管理层级、授权额度或考核制度。' }, label: '组织重组', affected: [], deptIds: [], penalty: 0, days: 0 };
}
function _orgAvg(es, key, dflt) {
  if (!es.length) return dflt;
  return Math.round(es.reduce((s, e) => s + ((typeof e[key] === 'number') ? e[key] : dflt), 0) / es.length * 10) / 10;
}
function orgReorgDesign(kind, params) {
  seedTalent(); orgEnsure();
  const existing = _orgState(false);
  if (existing && existing.reorg) return { ok: false, reason: '已经有一份重组方案在手上（' + existing.reorg.label + '，' + existing.reorg.stage + '），先执行或放弃它，再定下一份。' };
  const u = _orgReorgUnderlying(kind, params);
  if (!u.chk.ok) return u.chk;
  const affected = u.affected;
  const consultHeads = Math.min(affected.length, 60);
  const consulting = ORG_PARAMS.reorgConsultBase + consultHeads * ORG_PARAMS.reorgConsultPerHead;
  if (_orgCash() < consulting) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，请外部顾问摸底定方案要 ' + _talentMoney(consulting) + '，还差 ' + _talentMoney(consulting - _orgCash()) + '。', consulting };
  if (!_orgSpend(consulting, '组织重组咨询：' + u.label)) return { ok: false, reason: '现金不够，咨询费没付出去，方案没定成。' };
  const o = _orgState(true);
  const avgSat = _orgAvg(affected, 'satisfaction', 72);
  const avgStress = _orgAvg(affected, 'stress', 50);
  const avgWl = _orgAvg(affected, 'workload', 85);
  const baseRes = { merge: 55, split: 45, layer: 40, auth: 30, kpi: 35 }[kind] || 40;
  let resistance = baseRes + (avgStress - 55) * 0.5 + (72 - avgSat) * 0.5 + Math.max(0, avgWl - 100) * 0.3;
  const succViews = u.deptIds.map(id => (typeof orgSuccView === 'function') ? orgSuccView(id) : null).filter(Boolean);
  const weakSucc = succViews.some(v => v.gone || v.readiness < ORG_PARAMS.succAutoReady);
  const hasVacancy = u.deptIds.some(id => o.vacancies[id]);
  if (weakSucc) resistance += 8;
  if (hasVacancy) resistance += 10;
  resistance = Math.max(5, Math.min(95, Math.round(resistance)));
  const compPerHead = 1000 + resistance * 30;
  const compEst = Math.min(affected.length, 60) * compPerHead;
  const forecastCurve = [0, 7, 14, 21, 30].map(off => ({
    dayOffset: off,
    effMod: (u.days && off < u.days) ? -Math.round(u.penalty * (u.days - off) / u.days) : 0,
  }));
  const plan = {
    id: ++o.seq, kind, params: JSON.parse(JSON.stringify(params || {})), label: u.label,
    stage: '方案已定', designDay: gDay, consulting,
    execCostEst: u.chk.cost || 0, compPerHead, compEst,
    affectedIds: affected.map(e => e.id), affectedCount: affected.length,
    deptIds: u.deptIds, resistance,
    moraleForecast: -Math.round(resistance / 10),
    forecastCurve, penalty: u.penalty, transitionDays: u.days,
    baseline: {
      avgSat, avgStress, deptCount: DEPTS.length,
      effMod: u.deptIds.reduce((s, id) => { const d = deptById(id); return s + (d ? orgEffMod(d) : 0); }, 0),
      weakSucc, hasVacancy,
    },
    curveActual: [], execDay: null, reviewDay: null, totalCost: consulting,
  };
  o.reorg = plan;
  const text = '重组方案定下来了：' + plan.label + '，涉及 ' + plan.affectedCount + ' 人。请顾问摸底花了 ' + _talentMoney(consulting) + '，摸出的阻力 ' + resistance + ' 分（大家现在平均满意度 ' + avgSat + '、压力 ' + avgStress + (hasVacancy ? '，还有总监岗位空着' : '') + (weakSucc ? '，继任人选还没准备好' : '') + '），预计士气先跌约 ' + Math.abs(plan.moraleForecast) + ' 分，过渡期效率最多少 ' + u.penalty + ' 分、' + (u.days || 0) + ' 天回升；执行还要花约 ' + _talentMoney(plan.execCostEst) + '，安抚补偿约 ' + _talentMoney(compEst);
  _orgHistory(o, text);
  logFlow('组织调整', text);
  return { ok: true, plan: JSON.parse(JSON.stringify(plan)), consulting, resistance, compEst, execCostEst: plan.execCostEst, forecastCurve };
}
function orgReorgCancel() {
  const o = _orgState(false);
  if (!o || !o.reorg) return { ok: false, reason: '现在没有待执行的重组方案。' };
  if (o.reorg.stage !== '方案已定') return { ok: false, reason: '方案已经执行、正在过渡期，不能中途放弃，等复盘报告出来。' };
  const label = o.reorg.label, consulting = o.reorg.consulting;
  o.reorg = null;
  logFlow('组织调整', '放弃重组方案「' + label + '」，已花的咨询费 ' + _talentMoney(consulting) + ' 就当买个教训');
  return { ok: true, label, consulting };
}
function orgReorgExecute(compLevel) {
  seedTalent(); orgEnsure();
  const o = _orgState(false);
  if (!o || !o.reorg) return { ok: false, reason: '先定一份重组方案，再谈执行。' };
  const plan = o.reorg;
  if (plan.stage !== '方案已定') return { ok: false, reason: '这份方案已经执行过了，正在过渡期，等复盘。' };
  compLevel = ['lean', 'standard', 'generous'].includes(compLevel) ? compLevel : 'standard';
  const u = _orgReorgUnderlying(plan.kind, plan.params);
  if (!u.chk.ok) return u.chk;
  const mult = compLevel === 'lean' ? 0.4 : compLevel === 'generous' ? 1.8 : 1;
  const compensation = Math.round(Math.min(plan.affectedCount, 60) * plan.compPerHead * mult);
  const execCost = u.chk.cost || 0;
  if (_orgCash() < compensation + execCost) return { ok: false, reason: '现金只有 ' + _talentMoney(_orgCash()) + '，执行「' + plan.label + '」要补偿 ' + _talentMoney(compensation) + ' 加调整花费 ' + _talentMoney(execCost) + '，还差 ' + _talentMoney(compensation + execCost - _orgCash()) + '。', compensation, execCost };
  if (!_orgSpend(compensation, '组织重组补偿：' + plan.label)) return { ok: false, reason: '现金不够，补偿没付出去，方案没执行。' };
  let r;
  if (plan.kind === 'merge') r = orgMerge(plan.params.fromId, plan.params.intoId);
  else if (plan.kind === 'split') r = orgSplit(plan.params.deptId, plan.params.name, plan.params.positions);
  else if (plan.kind === 'layer') r = orgSetLayer(plan.params.deptId, plan.params.target);
  else if (plan.kind === 'auth') r = orgSetAuth(plan.params.deptId, plan.params.limit);
  else r = orgSetKpi(plan.params.scheme, plan.params.cycle);
  if (!r.ok) return { ok: false, reason: '补偿已经发出，但执行时出了岔子：' + r.reason, compensation };
  if (plan.kind === 'split' && r.id) plan.deptIds = [plan.params.deptId, r.id];
  const affectedNow = EMP.filter(e => plan.affectedIds.includes(e.id));
  _orgMorale(affectedNow, compLevel === 'generous' ? 6 : compLevel === 'standard' ? 3 : 0, compLevel === 'lean' ? 3 : -2, 0);
  let leaver = null;
  if (compLevel === 'lean' && plan.resistance >= 70) {
    const cand = affectedNow.filter(e => e.level !== '总监').sort((a, b) => ((b.stress || 50) - (a.stress || 50)))[0];
    if (cand) { leaver = cand.name; empLeave(cand, '重组补偿没谈拢，主动离职'); }
  }
  plan.stage = '过渡期';
  plan.execDay = gDay;
  plan.compLevel = compLevel;
  plan.compensation = compensation;
  plan.execCost = r.cost || execCost;
  plan.totalCost = plan.consulting + compensation + plan.execCost;
  plan.reviewDay = gDay + Math.max(30, plan.transitionDays || 0);
  plan.leaver = leaver;
  plan.curveActual = [{ day: gDay, effMod: plan.deptIds.reduce((s, id) => { const d = deptById(id); return s + (d ? orgEffMod(d) : 0); }, 0) }];
  const text = '重组方案执行了：' + plan.label + '。补偿发了 ' + _talentMoney(compensation) + '（' + (compLevel === 'generous' ? '厚道档' : compLevel === 'lean' ? '省钱档' : '标准档') + '），加上咨询与调整花费，这件事一共花了 ' + _talentMoney(plan.totalCost) + (leaver ? '；补偿没谈拢，' + leaver + '已经主动离职' : '') + '。过渡期到 ' + fmtDate(plan.reviewDay) + ' 出复盘报告';
  _orgHistory(o, text);
  logFlow('组织调整', text);
  try { if (typeof histRecord === 'function') histRecord('组织', '重组执行：' + plan.label, text, -plan.totalCost); } catch (err) {}
  return { ok: true, label: plan.label, compensation, execCost: plan.execCost, totalCost: plan.totalCost, leaver, reviewDay: plan.reviewDay, result: r };
}
function orgReorgReview(force) {
  const o = _orgState(false);
  if (!o || !o.reorg || o.reorg.stage !== '过渡期') return null;
  const plan = o.reorg;
  if (!force && gDay < plan.reviewDay) return null;
  const affectedNow = EMP.filter(e => plan.affectedIds.includes(e.id));
  const avgSat = _orgAvg(affectedNow, 'satisfaction', 72);
  const satDelta = Math.round((avgSat - plan.baseline.avgSat) * 10) / 10;
  const curve = plan.curveActual.length ? plan.curveActual : [{ day: gDay, effMod: 0 }];
  const avgEffMod = Math.round(curve.reduce((s, c) => s + c.effMod, 0) / curve.length * 10) / 10;
  const worstEffMod = Math.min(...curve.map(c => c.effMod));
  const forecastWorst = Math.min(...plan.forecastCurve.map(c => c.effMod));
  const verdict = satDelta >= -2 && worstEffMod >= forecastWorst - 1
    ? '比当初估的顺，队伍稳住了'
    : satDelta < -6 ? '士气跌得比估的狠，接下来要多安抚、多沟通' : '大体按估算走，过渡期的疼是躲不掉的';
  const report = {
    day: gDay, label: plan.label, kind: plan.kind, resistance: plan.resistance,
    totalCost: plan.totalCost, consulting: plan.consulting,
    compensation: plan.compensation || 0, execCost: plan.execCost || 0,
    affectedCount: plan.affectedCount, stillHere: affectedNow.length,
    leaver: plan.leaver || null, deptCountBefore: plan.baseline.deptCount, deptCountAfter: DEPTS.length,
    satBefore: plan.baseline.avgSat, satAfter: avgSat, satDelta,
    moraleForecast: plan.moraleForecast, avgEffMod, worstEffMod, forecastWorst, verdict,
  };
  o.reorgReports.unshift(report);
  if (o.reorgReports.length > 5) o.reorgReports.length = 5;
  o.reorg = null;
  if (satDelta >= -2) _orgMorale(affectedNow, 2, -2, 0);
  const text = '重组复盘：「' + report.label + '」一共花了 ' + _talentMoney(report.totalCost) + '（咨询 ' + _talentMoney(report.consulting) + '、补偿 ' + _talentMoney(report.compensation) + '、调整 ' + _talentMoney(report.execCost) + '），涉及 ' + report.affectedCount + ' 人、还在岗 ' + report.stillHere + ' 人' + (report.leaver ? '，' + report.leaver + '离职' : '') + '；大家平均满意度 ' + report.satBefore + ' → ' + report.satAfter + '（当初估跌 ' + Math.abs(report.moraleForecast) + ' 分），过渡期效率最差少 ' + Math.abs(worstEffMod) + ' 分（当初估少 ' + Math.abs(forecastWorst) + ' 分），总部现在 ' + report.deptCountAfter + ' 大中心。' + verdict + '。';
  _orgHistory(o, text);
  logFlow('组织调整', text);
  if (typeof feedAdd === 'function') { try { feedAdd('人力资源中心', leadName(deptById('hr') || DEPTS[0]), '重组复盘出来了：' + report.label + '，' + verdict, '人事'); } catch (err) {} }
  return report;
}
function orgReorgTick() {
  const o = _orgState(false);
  if (!o || !o.reorg || o.reorg.stage !== '过渡期') return null;
  const plan = o.reorg;
  const last = plan.curveActual[plan.curveActual.length - 1];
  if (!last || last.day !== gDay) {
    plan.curveActual.push({ day: gDay, effMod: plan.deptIds.reduce((s, id) => { const d = deptById(id); return s + (d ? orgEffMod(d) : 0); }, 0) });
    if (plan.curveActual.length > 40) plan.curveActual.splice(1, plan.curveActual.length - 40);
  }
  if (gDay >= plan.reviewDay) return orgReorgReview(false);
  return null;
}
/* 组织调整操作卡（组织编制页）：合并、拆分、汇报线都在这里发起，
 * 点之前先把花费、随迁人数、磨合天数摆明，确认了才真办。 */
var _orgSplitDeptId = 'ops';
function _orgDeptOptions(excludeIds, selectedId) {
  return DEPTS.filter(d => !excludeIds.includes(d.id)).map(d => '<option value="' + d.id + '"' + (d.id === selectedId ? ' selected' : '') + '>' + d.name + '（' + deptStaffed(d.id) + ' 人）</option>').join('');
}
/* v2.39 操作卡：管理层级、授权额度、考核制度、组织重组 */
function orgReformHTML() {
  seedTalent(); orgEnsure();
  const o = _orgState(false);
  const selStyle = 'background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:7px;font:inherit;font-size:12.5px';
  const note = 'font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7';
  const kpi = orgKpiView();
  const layerRows = DEPTS.filter(d => d.id !== 'ceo').map(d => {
    const layer = orgLayerOf(d.id), auth = orgAuthOf(d.id);
    const marks = (layer !== 3 ? ' · <b style="color:#FFD98A">' + layer + ' 层</b>' : ' · 3 层') +
      (d.id === 'aud' ? ' · 查账不花钱' : auth !== ORG_PARAMS.authDefault ? ' · <b style="color:#FFD98A">授权 ' + _talentMoney(auth) + '</b>' : ' · 授权 ' + _talentMoney(auth));
    return '<div class="kvR"><span>' + d.name + marks + '</span><b>拍板约 ' + orgDecisionDays(d.id) + ' 天 · 月预算 ¥' + d.budget + ' 万</b></div>';
  }).join('');
  const kpiLast = kpi.lastRun
    ? '<div class="kvR"><span>上一轮 ' + fmtDate(kpi.lastRun.day) + '「' + kpi.lastRun.schemeName + '」</span><b>平均绩效 ' + kpi.lastRun.avgBefore + ' → ' + kpi.lastRun.avgAfter + ' 分 · 优秀占 ' + kpi.lastRun.excellentAfter + '% · 奖金 ' + _talentMoney(kpi.lastRun.bonusPaid) + '</b></div>'
    : '';
  const authStats = o && o.authStats && (o.authStats.skipped || o.authStats.riskLoss)
    ? '<div class="kvR"><span>授权内已批 ' + o.authStats.skipped + ' 单，少等约 ' + o.authStats.savedDays + ' 天</span><b>审计抽查累计查出虚报浪费 ' + _talentMoney(o.authStats.riskLoss) + '</b></div>'
    : '';
  let reorgCard = '';
  const plan = o && o.reorg;
  if (plan && plan.stage === '方案已定') {
    reorgCard = '<div class="kvR"><span><b style="color:#FFD98A">' + plan.label + '</b> · 涉及 ' + plan.affectedCount + ' 人</span><b>阻力 ' + plan.resistance + ' 分 · 预计士气先跌约 ' + Math.abs(plan.moraleForecast) + ' 分</b></div>' +
      '<div class="kvR"><span>过渡期效率估算</span><b>' + plan.forecastCurve.map(c => '第 ' + c.dayOffset + ' 天 ' + (c.effMod ? '少 ' + Math.abs(c.effMod) + ' 分' : '回升完')).join(' · ') + '</b></div>' +
      '<div class="kvR"><span>已花咨询费 ' + _talentMoney(plan.consulting) + '</span><b>执行还要约 ' + _talentMoney(plan.execCostEst) + '，安抚补偿约 ' + _talentMoney(plan.compEst) + '（标准档）</b></div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:9px"><select id="orgReorgComp" style="' + selStyle + '"><option value="lean">补偿省钱档（阻力大时有人会走）</option><option value="standard" selected>补偿标准档</option><option value="generous">补偿厚道档（士气稳）</option></select><button class="actBtn" data-org-reorg-exec="1">执行这份方案</button><button class="actBtn red" data-org-reorg-cancel="1">放弃方案</button></div>';
  } else if (plan && plan.stage === '过渡期') {
    reorgCard = '<div class="kvR"><span><b style="color:#FFD98A">' + plan.label + '</b> · 已执行</span><b>一共花了 ' + _talentMoney(plan.totalCost) + (plan.leaver ? ' · ' + plan.leaver + '已离职' : '') + '</b></div>' +
      '<div class="kvR"><span>过渡期还剩 ' + Math.max(0, plan.reviewDay - gDay) + ' 天</span><b>' + fmtDate(plan.reviewDay) + ' 出复盘报告，对照当初的估算</b></div>';
  } else {
    reorgCard = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap">' +
      '<select id="orgReorgKind" style="' + selStyle + '"><option value="merge">部门合并</option><option value="split">部门拆分</option><option value="layer">管理层级</option><option value="auth">授权额度</option><option value="kpi">考核制度</option></select>' +
      '<select id="orgReorgA" style="' + selStyle + '">' + _orgDeptOptions(['ceo', 'aud'], 'cs') + '</select>' +
      '<span style="font-weight:800;color:var(--mut)">到</span>' +
      '<select id="orgReorgB" style="' + selStyle + '">' + _orgDeptOptions(['ceo', 'aud'], 'ops') + '</select>' +
      '<input id="orgReorgName" placeholder="拆分时新中心名字" style="' + selStyle + ';min-width:170px">' +
      '<button class="actBtn" data-org-reorg-design="1">请顾问定方案</button></div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px"><span style="font-weight:800;color:var(--mut);font-size:12px">层级方案改到</span><select id="orgReorgLayer" style="' + selStyle + '"><option value="2">2 层</option><option value="4">4 层</option></select>' +
      '<span style="font-weight:800;color:var(--mut);font-size:12px">授权方案改到</span><select id="orgReorgAuth" style="' + selStyle + '">' + ORG_AUTH_TIERS.map(t => '<option value="' + t + '"' + (t === 150000 ? ' selected' : '') + '>' + _talentMoney(t) + '</option>').join('') + '</select>' +
      '<span style="font-weight:800;color:var(--mut);font-size:12px">考核方案</span><select id="orgReorgKpi" style="' + selStyle + '">' + Object.keys(ORG_KPI_SCHEMES).map(k => '<option value="' + k + '">' + ORG_KPI_SCHEMES[k].name + '</option>').join('') + '</select>' +
      '<select id="orgReorgCycle" style="' + selStyle + '">' + ORG_KPI_CYCLES.map(c => '<option value="' + c + '"' + (c === 90 ? ' selected' : '') + '>每 ' + c + ' 天</option>').join('') + '</select></div>' +
      '<div style="' + note + '">合并是左边部门并入右边；拆分是从左边部门拆出新中心（先拆前两个岗位，想细选岗位用上面的部门拆分）；层级、授权只看左边部门；考核是全公司的事。定方案先花咨询费 ' + _talentMoney(ORG_PARAMS.reorgConsultBase) + ' 起，顾问会摸清大家的阻力与士气、算过渡期效率怎么走，方案摆在面前再决定执行不执行，放弃了咨询费不退。</div>';
  }
  const reports = o && o.reorgReports && o.reorgReports.length
    ? o.reorgReports.slice(0, 3).map(r => '<div class="kvR"><span>' + fmtDate(r.day) + ' 复盘 · ' + r.label + '</span><b>花了 ' + _talentMoney(r.totalCost) + ' · 满意度 ' + r.satBefore + ' → ' + r.satAfter + ' · ' + r.verdict + '</b></div>').join('')
    : '';
  return '<div class="miniCard glass"><h4>管理层级与授权额度</h4>' + layerRows +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px"><select id="orgLayerDept" style="' + selStyle + '">' + _orgDeptOptions(['ceo'], 'ops') + '</select>' +
    '<select id="orgLayerTarget" style="' + selStyle + '"><option value="2">撤到 2 层</option><option value="3">回到 3 层</option><option value="4">加到 4 层</option></select>' +
    '<button class="actBtn" data-org-layer="1">调整层级</button>' +
    '<select id="orgAuthTarget" style="' + selStyle + '">' + ORG_AUTH_TIERS.map(t => '<option value="' + t + '"' + (t === 150000 ? ' selected' : '') + '>授权 ' + _talentMoney(t) + '</option>').join('') + '</select>' +
    '<button class="actBtn" data-org-auth="1">调整授权</button></div>' +
    '<div style="' + note + '">现行每个中心 3 层（总监—副总监—经理主管）、总监能拍板 ' + _talentMoney(ORG_PARAMS.authDefault) + ' 以内的事。撤到 2 层拍板约 1 天、效率 +2 分、月预算省下副总监层的管理开支，但副总监改任经理、总监直管、经理负荷上升，安抚补偿 ' + _talentMoney(ORG_PARAMS.layerDownBase) + ' 起；加到 4 层多一位副总监分担并涨薪，大部门不拖慢、小部门多一道手效率 −1 分。层级一次只动一层，磨合 ' + ORG_PARAMS.layerDays + ' 天。授权下放到 ¥15 万或 ¥50 万，额度内的花钱审批总监批了就生效、部门效率 +1 分，但审计每 ' + ORG_PARAMS.authReviewDays + ' 天抽查，虚报浪费查出来真扣现金；收回到 ¥2 万，超额度的事多过 CEO 一道、效率 −1 分，花钱更稳。调整授权花费 ' + _talentMoney(ORG_PARAMS.authCost) + '。审计风控中心查账不花钱，不给它下放额度。</div>' + authStats + '</div>' +
    '<div class="miniCard glass"><h4>考核制度</h4>' +
    '<div class="kvR"><span>现在是「<b style="color:#FFD98A">' + kpi.schemeName + '</b>」，每 ' + kpi.cycle + ' 天结算一轮</span><b>' + (kpi.custom ? '下一轮 ' + fmtDate(kpi.nextDay) + ' 结算，已结算 ' + kpi.runs + ' 轮' : '还没动过，是开局的定法') + '</b></div>' + kpiLast +
    '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:9px"><select id="orgKpiScheme" style="' + selStyle + '">' + Object.keys(ORG_KPI_SCHEMES).map(k => '<option value="' + k + '"' + (k === kpi.scheme ? ' selected' : '') + '>' + ORG_KPI_SCHEMES[k].name + '</option>').join('') + '</select>' +
    '<select id="orgKpiCycle" style="' + selStyle + '">' + ORG_KPI_CYCLES.map(c => '<option value="' + c + '"' + (c === kpi.cycle ? ' selected' : '') + '>每 ' + c + ' 天结算</option>').join('') + '</select>' +
    '<button class="actBtn" data-org-kpi="1">定下新考核</button></div>' +
    '<div style="' + note + '">业绩冲刺最看绩效与能力，奖金最厚、部门效率 +1 分，末两成士气跌得也最狠；质量服务看重满意度与稳重，效率 +1 分、士气跌得轻；成本管控盯着高薪低产，奖金最薄；均衡考核三头兼顾。到期真结算：绩效按方案重排，前两成发奖金（从现金里扣）、末两成士气受影响。每 30 天结算奖金付得勤、填表也烦，效率 −1 分；每 180 天才结算，绩效跟不上近况。换方案花费 ' + _talentMoney(ORG_PARAMS.kpiCost) + '。</div></div>' +
    '<div class="miniCard glass"><h4>组织重组</h4>' + reorgCard + reports + '</div>';
}
function orgReformBind(B) {
  const val = sel => { const el = B.querySelector(sel); return el ? el.value : ''; };
  const rerender = () => renderSection('hr', '组织编制');
  B.querySelectorAll('[data-org-layer]').forEach(b => b.addEventListener('click', () => {
    const chk = orgSetLayerCheck(val('#orgLayerDept'), +val('#orgLayerTarget'));
    if (!chk.ok) { toastMsg(chk.reason); return; }
    if (!_talentConfirm(chk.dept.name + '管理层级从 ' + chk.from + ' 层调整到 ' + chk.target + ' 层？\n涉及 ' + chk.affected + ' 位经理主管，花费 ' + _talentMoney(chk.cost) + '，现在就从现金里扣；磨合 ' + chk.days + ' 天，效率先降 ' + chk.penalty + ' 分再逐日回升。')) return;
    const r = orgSetLayer(val('#orgLayerDept'), +val('#orgLayerTarget'));
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ ' + r.dept + '已调整到 ' + r.target + ' 层，拍板约 ' + r.decisionDays + ' 天，磨合 ' + r.days + ' 天。');
    rerender();
  }));
  B.querySelectorAll('[data-org-auth]').forEach(b => b.addEventListener('click', () => {
    const chk = orgSetAuthCheck(val('#orgLayerDept'), +val('#orgAuthTarget'));
    if (!chk.ok) { toastMsg(chk.reason); return; }
    if (!_talentConfirm(chk.dept.name + '总监授权额度从 ' + _talentMoney(chk.from) + ' 调整到 ' + _talentMoney(chk.limit) + '？\n花费 ' + _talentMoney(chk.cost) + '，现在就从现金里扣。' + (chk.limit > chk.from ? '额度内的花钱审批总监批了就生效，审计每 ' + ORG_PARAMS.authReviewDays + ' 天抽查，虚报浪费真扣现金。' : '超额度的事要多过 CEO 一道。'))) return;
    const r = orgSetAuth(val('#orgLayerDept'), +val('#orgAuthTarget'));
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ ' + r.dept + '授权额度已调整到 ' + _talentMoney(r.limit) + '。');
    rerender();
  }));
  B.querySelectorAll('[data-org-kpi]').forEach(b => b.addEventListener('click', () => {
    const chk = orgSetKpiCheck(val('#orgKpiScheme'), +val('#orgKpiCycle'));
    if (!chk.ok) { toastMsg(chk.reason); return; }
    if (!_talentConfirm('考核改成「' + chk.schemeName + '」，每 ' + chk.cycle + ' 天结算一轮？\n花费 ' + _talentMoney(chk.cost) + '，现在就从现金里扣；到期按新方案重排绩效，前两成发奖金、末两成士气受影响。')) return;
    const r = orgSetKpi(val('#orgKpiScheme'), +val('#orgKpiCycle'));
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ 考核已改成「' + r.schemeName + '」，' + fmtDate(r.nextDay) + ' 第一轮结算。');
    rerender();
  }));
  B.querySelectorAll('[data-org-reorg-design]').forEach(b => b.addEventListener('click', () => {
    const kind = val('#orgReorgKind'), a = val('#orgReorgA'), bb = val('#orgReorgB');
    let params = {};
    if (kind === 'merge') params = { fromId: a, intoId: bb };
    else if (kind === 'split') params = { deptId: a, name: val('#orgReorgName'), positions: ((typeof DEPT_POS !== 'undefined' && DEPT_POS[a]) || []).slice(0, 2).map(p => p[0]) };
    else if (kind === 'layer') params = { deptId: a, target: +val('#orgReorgLayer') };
    else if (kind === 'auth') params = { deptId: a, limit: +val('#orgReorgAuth') };
    else params = { scheme: val('#orgReorgKpi'), cycle: +val('#orgReorgCycle') };
    if (!_talentConfirm('请外部顾问定这份重组方案？\n咨询费 ' + _talentMoney(ORG_PARAMS.reorgConsultBase) + ' 起，现在就从现金里扣；顾问摸清阻力与士气、算好过渡期效率，方案摆出来再决定执行不执行，放弃了咨询费不退。')) return;
    const r = orgReorgDesign(kind, params);
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ 方案定好了：' + r.plan.label + '，阻力 ' + r.resistance + ' 分，先看清再执行。');
    rerender();
  }));
  B.querySelectorAll('[data-org-reorg-exec]').forEach(b => b.addEventListener('click', () => {
    const o = _orgState(false);
    if (!o || !o.reorg) { toastMsg('现在没有待执行的重组方案。'); return; }
    if (!_talentConfirm('执行「' + o.reorg.label + '」？\n补偿与调整花费现在就从现金里扣，过渡期效率先降后升，期满出复盘报告。')) return;
    const r = orgReorgExecute(val('#orgReorgComp') || 'standard');
    if (!r.ok) { toastMsg(r.reason); return; }
    toastMsg('✔ 已执行：' + r.label + '，一共花了 ' + _talentMoney(r.totalCost) + '，' + fmtDate(r.reviewDay) + ' 出复盘。');
    rerender();
  }));
  B.querySelectorAll('[data-org-reorg-cancel]').forEach(b => b.addEventListener('click', () => {
    const r = orgReorgCancel();
    toastMsg(r.ok ? '已放弃「' + r.label + '」，咨询费 ' + _talentMoney(r.consulting) + ' 不退。' : r.reason);
    if (r.ok) rerender();
  }));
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
    '<div style="' + note + '">改一次汇报线花费 ' + _talentMoney(ORG_PARAMS.reportCost) + '，对接磨合 ' + ORG_PARAMS.reportDays + ' 天、效率先降 ' + ORG_PARAMS.reportPenalty + ' 分再逐日回升。直达董事会的中心效率 +1 分；挂到效率 90 分以上的中心名下 +2 分、85 分以下 −2 分；一个中心直管超过 ' + ORG_PARAMS.spanFree + ' 个中心（CEO 办公室除外），多管一个，下级效率少 1 分。审计风控中心独立向董事会汇报，不在这里改。</div></div>' + orgReformHTML();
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
  orgReformBind(B);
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
      '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:10px">' + staffServiceView().text + '</div>' +
      '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:10px">' + hqOfficeSatView().text + '</div>' +
      plCard('部门人力健康', [{ t: '部门' }, { t: '编制 / 在岗 / 空缺', r: 1 }, { t: '平均能力', r: 1 }, { t: '平均负荷', r: 1 }, { t: '效率（实时）', r: 1 }, { t: '月流失率', r: 1 }, { t: '协作', r: 1 }, { t: '状态' }], DEPTS.map(d => { const st = deptStaffed(d.id), at = deptAttrition(d), ef = deptEffLive(d); return [d.name, d.hc + ' / ' + st + ' / ' + Math.max(0, d.hc - st), deptAvgAbility(d) + ' 分', deptAvgWorkload(d) + '%', '<b style="color:' + (ef >= 88 ? '#7BC98F' : ef >= 78 ? '#F5C86B' : '#FF9D9D') + '">' + ef + '</b>', at + '%', deptCollabIdx(d) + ' 分', ef < 78 || at > 3 ? '<span class="pill warn">关注</span>' : '<span class="pill">健康</span>']; })) +
      plCard('离职风险 · 前 5 名', [{ t: '员工' }, { t: '部门 / 岗位' }, { t: '能力', r: 1 }, { t: '负荷', r: 1 }, { t: '绩效', r: 1 }, { t: '风险' }, { t: '' }], EMP.filter(e => e.risk === '高').sort((a, b) => b.workload - a.workload).slice(0, 5).map(e => [portraitImg(e, 24) + ' ' + '<span data-prof="' + e.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + e.name + '</span>' + _poachPill(e), deptById(e.dept).name + ' · ' + e.pos, e.ability + ' 分', '<b style="color:#FF9D9D">' + e.workload + '%</b>', e.perf + ' 分', '<span class="pill warn">高</span>', '<button class="actBtn" data-risk="' + e.id + '">面谈挽留</button><button class="actBtn" data-raise="' + e.id + '" style="margin-left:5px">加薪 10%</button>'])) +
      (function () { const gapList = EMP.filter(e => careerGapPct(e) > CAREER_PARAMS.payGapFree).sort((a, b) => careerGapPct(b) - careerGapPct(a)).slice(0, 5); return gapList.length ? plCard('期望月薪差距拉开的人', [{ t: '员工' }, { t: '部门 / 岗位' }, { t: '现月薪', r: 1 }, { t: '期望月薪', r: 1 }, { t: '差距', r: 1 }, { t: '' }], gapList.map(e => [portraitImg(e, 24) + ' ' + '<span data-prof="' + e.id + '" style="color:#FFD98A;cursor:pointer;font-weight:800">' + e.name + '</span>' + _poachPill(e), deptById(e.dept).name + ' · ' + e.pos, _talentMoney(e.salary), _talentMoney(e.payWant), '<b style="color:#FF9D9D">高 ' + Math.round(careerGapPct(e)) + '%</b>', '<button class="actBtn" data-raise="' + e.id + '">加薪 10%</button>'])) : ''; })() +
      plCard('人员变动记录', [{ t: '日期' }, { t: '类型' }, { t: '内容' }], XFLOWS.length ? XFLOWS.slice(0, 8).map(f => [fmtDate(f.day), f.kind, f.text]) : [['—', '—', '暂无变动（每月 30 天结算一次流失）']]) +
      ((typeof EMP3UI !== 'undefined' && EMP3UI && typeof EMP3UI.talentDeepHTML === 'function') ? EMP3UI.talentDeepHTML() : '') +
      ((typeof EMP3UI !== 'undefined' && EMP3UI && typeof EMP3UI.hrV249HTML === 'function') ? EMP3UI.hrV249HTML() : '');
    B.querySelectorAll('[data-prof]').forEach(sp => sp.addEventListener('click', () => { if (typeof openProfile === 'function') openProfile(+sp.dataset.prof); }));
    B.querySelectorAll('[data-risk]').forEach(b => b.addEventListener('click', () => { const e = EMP.find(x => x.id === +b.dataset.risk); talentTalkRetain(e); renderSection('hr', '人才总览'); }));
    B.querySelectorAll('[data-raise]').forEach(b => b.addEventListener('click', () => { const e = EMP.find(x => x.id === +b.dataset.raise); const amt = Math.round(e.salary * 0.1); const ap = newAppr('薪资调整', deptById(e.dept).name, leadName(deptById(e.dept)), amt * 12, '薪资调整：' + e.name + ' 加薪 10%', '挽留核心员工，月薪 ¥' + e.salary.toLocaleString() + ' → ¥' + (e.salary + amt).toLocaleString()); ap.empId = e.id; ap.raiseAmt = amt; toastMsg('已生成薪资调整审批 ' + ap.no + '，批准执行后 ' + e.name + ' 月薪上调 ¥' + amt.toLocaleString() + '。'); renderSection('hr', '人才总览'); }));
    if (typeof EMP3UI !== 'undefined' && EMP3UI && typeof EMP3UI.talentDeepBind === 'function') { try { EMP3UI.talentDeepBind(B, () => renderSection('hr', '人才总览')); } catch (e) {} }
    if (typeof EMP3UI !== 'undefined' && EMP3UI && typeof EMP3UI.hrV249Bind === 'function') { try { EMP3UI.hrV249Bind(B, () => renderSection('hr', '人才总览')); } catch (e) {} }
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
      '<div class="kanban">' + Object.entries(BIZ.cand).map(([stage, list]) => '<div class="kbCol glass"><h5>' + stage + '<span>' + list.length + ' 人</span></h5>' + list.map(c => '<div class="kbCard">' + c[0] + '<br><small>' + c[1] + (c[2] ? ' · ' + deptById(c[2]).name + ' ' + c[3] : '') + '</small>' + (stage === '面试' ? '<br><button class="actBtn" style="margin-top:5px" data-cand="' + c[0] + '">推进录用 →</button>' : '') + (stage === '录用' ? '<br><button class="actBtn" style="margin-top:5px" data-hire="' + c[0] + '">办理入职</button>' : '') + '</div>').join('') + '</div>').join('') + '</div><div id="cdMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div>' + hrContractHTML();
    hrContractBind(B, () => renderSection('hr', '招聘与空缺'));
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
      $('#cdMsg').textContent = '✔ ' + e.name + ' 已入职 ' + deptById(deptId).name + ' · ' + pos + '（能力 ' + e.ability + ' · 月薪 ' + fmt(e.salary) + '），试用期三个月，到 ' + fmtDate(e.probationDueDay) + ' 看绩效转正。';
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
