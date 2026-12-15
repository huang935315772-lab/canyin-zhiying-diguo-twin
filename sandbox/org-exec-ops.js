/* ================= 集团组织 · 高管团队（sandbox/org-exec-ops.js）v3.30 =================
 * 组织路线第二小步（ORG-ARCHITECTURE-DESIGN §6/§11 路线 2）：
 * 总裁办公室与各中心共十二个单元的负责人，逐人摆出专业能力、
 * 管理能力、经验年数、诚信、行事风格（保守/稳健/激进）、
 * 任期与状态。负责人就是现有各中心原账上那个人，不另编人：
 * 名字与职务读 DEPTS 原账，专业能力与经验优先对上总部名册
 * 里本人那一行（能力、年资、绩效），名册还没摆出来时按中心
 * 眼下的办事水准定锚；其余属性按中心与姓名确定性生成——
 * 同一个人每次打开都是同一副样子，审计与法务的诚信底子
 * 更高、财务法务偏保守、营销投资偏进取。产品研发与行政
 * 管理尚无独立负责人，如实标待任命，不编人、不编属性。
 * 老板亲手能办两件事（都真扣钱、都有冷却）：
 *   ① 调风格：把一位高管往保守或往激进挪一档（一次只挪
 *      一档，保守不能直跳激进），老板亲自谈话定调子，
 *      花谈话与交接的钱，同一人三十天内只调一次；
 *   ② 送培训：送一位高管去进修带团队的本事，管理能力
 *      涨两分（封顶九十八），花学费，同一人九十天内只
 *      送一次。老板精力有限，任一件事办完，七天内不再
 *      办下一件，防一天把十二个人全调一遍刷好处。
 * 后果只走一处出口 orgExecSpeedFactor(中心)：这位负责人
 * 带队办事的快慢——风格往激进挪一档办事约快百分之一点二、
 * 往保守挪约慢百分之一点二，培训涨的管理能力每分约快
 * 百分之零点二五，合计封顶正负百分之三。运营管理中心
 * 负责人这一份就是督导带队巡店整改的快慢，单列
 * orgExecSupervisionFactor() 同一个数，集成只接一处，
 * 不要两处都乘。开局零变化：没调过、没培训过的负责人
 * 系数恒为一，只看卡片不落键；第一次动手时把当时的
 * 风格记为原样，之后只算与原样的差。钱只经
 * GAME.mut.money.spend 真扣（进人力账），过大额聚合门；
 * 被拦、现金不够、冷却没到、档位不对，一分不动、不落键。
 * 状态挂 GAME.state.cross.orgexec330（随全量克隆进存档，
 * 格式仍为 1），懒种子，只在真办成一件事后才建；台账记
 * 年月日并经 feedAdd 挂进公司动态。文案只写游戏世界里
 * 的事（谁、什么风格、办事快慢、花多少钱），日期年月日。
 * 集成（集成组）接线点：
 *   - 总部页挂 orgExecMount(el) 一行（按钮事件在挂载里
 *     绑好）；或自摆 orgExecCardHTML() 后调
 *     orgExecBind(box, 重画函数)。
 *   - 办事耗时接一处：审批/巡店/整改/筹开等耗时除以
 *     orgExecSpeedFactor(该中心 id 或原部门 id)，或督导
 *     巡店整改耗时除以 orgExecSupervisionFactor()；二选一，
 *     不要再叠一层封顶（本文件已封顶 ±3%）。
 *   - 读档后调 orgExecRestore(存档里的 cross.orgexec330，
 *     旧档传 undefined) 清洗残留。
 * 入口：orgExecView() 一屏读数、orgExecAdjustStyle(中心,
 * 'conservative'|'steady'|'aggressive', opts) 调风格、
 * orgExecTrain(中心, opts) 送培训、orgExecSpeedFactor(中心)
 * 办事快慢、orgExecSupervisionFactor() 督导快慢。 */
var ORG_EXEC_PARAMS = {
  styleCost: 3000,          /* 老板亲自谈话定调子：谈话与交接 */
  trainCost: 12000,         /* 送一位高管进修的学费 */
  trainGain: 2,             /* 一次培训管理能力涨两分 */
  mgmtCap: 98,              /* 管理能力封顶 */
  styleCooldownDays: 30,    /* 同一人调风格至少隔三十天 */
  trainCooldownDays: 90,    /* 同一人送培训至少隔九十天 */
  globalCooldownDays: 7,    /* 老板办完一件，七天内不再办下一件 */
  termDays: 1095,           /* 一届任期三年 */
  styleStep: 0.012,         /* 风格挪一档，办事快慢约百分之一点二 */
  mgmtStep: 0.0025,         /* 管理能力每涨一分，办事约快百分之零点二五 */
  speedCap: 0.03,           /* 办事快慢合计封顶正负百分之三 */
  logCap: 40,
};
var ORG_EXEC_STYLES = [
  { id: 'conservative', rank: 0, label: '保守', desc: '花钱先掂量、步子迈得小，办事慢一点但稳妥' },
  { id: 'steady', rank: 1, label: '稳健', desc: '该花的花、该等的等，节奏不紧不慢' },
  { id: 'aggressive', rank: 2, label: '激进', desc: '敢拍板、抢进度，办事快，但花钱也更舍得' },
];
/* 十二个单元与现有中心的对应（与中心归位同一口径）：
 * primaryDeptId 为现有中心原账，null 为尚无独立负责人；
 * styleBias 为行事倾向（负偏保守、正偏进取），
 * integrityFloor 为诚信底子。 */
var ORG_EXEC_CENTERS = [
  { id: 'president', name: '总裁办公室', primaryDeptId: 'ceo', styleBias: -0.2, integrityFloor: 84 },
  { id: 'fin', name: '财务管理中心', primaryDeptId: 'fin', styleBias: -0.7, integrityFloor: 85 },
  { id: 'hr', name: '人力资源中心', primaryDeptId: 'hr', styleBias: 0, integrityFloor: 80 },
  { id: 'ops', name: '运营管理中心', primaryDeptId: 'ops', styleBias: 0.1, integrityFloor: 78 },
  { id: 'scm', name: '供应链管理中心', primaryDeptId: 'scm', styleBias: -0.2, integrityFloor: 80 },
  { id: 'mkt', name: '市场营销中心', primaryDeptId: 'mkt', styleBias: 0.7, integrityFloor: 75 },
  { id: 'rnd', name: '产品研发中心', primaryDeptId: null, styleBias: 0.3, integrityFloor: 78 },
  { id: 'it', name: '信息技术中心', primaryDeptId: 'it', styleBias: 0.1, integrityFloor: 80 },
  { id: 'invest', name: '投资发展中心', primaryDeptId: 'exp', styleBias: 0.7, integrityFloor: 80 },
  { id: 'law', name: '法务与风控中心', primaryDeptId: 'law', styleBias: -0.8, integrityFloor: 86 },
  { id: 'aud', name: '审计监察中心', primaryDeptId: 'aud', styleBias: -0.8, integrityFloor: 88 },
  { id: 'adm', name: '行政管理中心', primaryDeptId: null, styleBias: -0.3, integrityFloor: 80 },
];
/* 原部门 id 也能查到归属的中心（下属职能随中心负责人走） */
var _oe330DeptToCenter = {
  ceo: 'president', fin: 'fin', hr: 'hr', ops: 'ops', scm: 'scm', dlv: 'scm',
  mkt: 'mkt', cs: 'mkt', it: 'it', exp: 'invest', law: 'law', qa: 'law',
  aud: 'aud', str: 'president',
};
var _oe330Msg = '';

function _oe330Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _oe330Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _oe330Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _oe330Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _oe330Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _oe330Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _oe330CenterDef(id) {
  var cid = _oe330DeptToCenter[id] || id;
  for (var i = 0; i < ORG_EXEC_CENTERS.length; i++) if (ORG_EXEC_CENTERS[i].id === cid) return ORG_EXEC_CENTERS[i];
  return null;
}
function _oe330StyleDef(id) {
  for (var i = 0; i < ORG_EXEC_STYLES.length; i++) if (ORG_EXEC_STYLES[i].id === id) return ORG_EXEC_STYLES[i];
  return null;
}
function _oe330Dept(id) {
  try {
    if (typeof DEPTS === 'undefined' || !Array.isArray(DEPTS)) return null;
    for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i] && DEPTS[i].id === id) return DEPTS[i];
  } catch (e) {}
  return null;
}
/* 负责人姓名与职务读原账那一行（如「王建国 · 运营总监」） */
function _oe330LeadParts(dept) {
  if (!dept || !dept.lead) return null;
  var parts = String(dept.lead).split('·').map(function (s) { return s.trim(); }).filter(Boolean);
  if (!parts.length) return null;
  if (parts.length < 2) return { name: parts[0].slice(0, 20), title: '负责人' };
  var firstIsTitle = /总监|总裁|秘书|主任|经理/.test(parts[0]);
  return firstIsTitle
    ? { name: parts[1].slice(0, 20), title: parts[0].slice(0, 20) }
    : { name: parts[0].slice(0, 20), title: parts[1].slice(0, 20) };
}
/* 总部名册里本人那一行（名册没摆出来就不硬摆，只读现成的） */
function _oe330EmpRow(deptId, name) {
  try {
    if (typeof EMP === 'undefined' || !Array.isArray(EMP)) return null;
    var byDept = null;
    for (var i = 0; i < EMP.length; i++) {
      var e = EMP[i];
      if (!e || e.dept !== deptId) continue;
      if (name && e.name === name) return e;
      if (!byDept && e.level === '总监') byDept = e;
    }
    return byDept;
  } catch (e) { return null; }
}
/* 确定性生成：同一个人每次打开同一副样子 */
function _oe330Rng(seedText) {
  var h = 2166136261;
  for (var i = 0; i < seedText.length; i++) {
    h ^= seedText.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  var a = h >>> 0;
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    var t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
/* 一位负责人的底子（不含老板后来的调整）：专业与经验对上
 * 名册本人，管理能力与专业相关但不相等，诚信与风格按
 * 中心的行事倾向生成。无负责人返回 null，不编人。 */
function _oe330Seed(def) {
  if (!def || !def.primaryDeptId) return null;
  var dept = _oe330Dept(def.primaryDeptId);
  var lead = _oe330LeadParts(dept);
  if (!lead) return null;
  var r = _oe330Rng('orgexec330|' + def.id + '|' + def.primaryDeptId + '|' + lead.name);
  var emp = _oe330EmpRow(def.primaryDeptId, lead.name);
  var eff = dept && isFinite(+dept.eff) ? _oe330Num(+dept.eff, 50, 98, 88) : 88;
  var professional = emp && isFinite(+emp.ability)
    ? Math.round(_oe330Num(+emp.ability, 55, 98, 84))
    : Math.round(_oe330Num(eff - 5 + r() * 10, 62, 96, 84));
  var perfAdj = emp && isFinite(+emp.perf) ? (+emp.perf - 80) * 0.15 : 0;
  var management = Math.round(_oe330Num(
    professional * 0.72 + 18 + (r() * 14 - 7) + perfAdj, 55, 96, 80));
  var experienceYears = emp && isFinite(+emp.yrs)
    ? Math.round(_oe330Num(+emp.yrs, 3, 30, 10))
    : 8 + Math.floor(r() * 12);
  var integrity = Math.round(_oe330Num(
    Math.max(def.integrityFloor, 76 + r() * 22), def.integrityFloor, 99, 85));
  var styleScore = def.styleBias + (r() * 2 - 1) * 1.1;
  var style = styleScore < -0.45 ? 'conservative' : styleScore > 0.45 ? 'aggressive' : 'steady';
  var termStartDay = 1 - Math.floor(r() * 720);
  return {
    centerId: def.id, centerName: def.name, deptId: def.primaryDeptId,
    name: lead.name, title: lead.title,
    professional: professional, management: management,
    experienceYears: experienceYears, integrity: integrity,
    style: style, termStartDay: termStartDay,
    termEndDay: termStartDay + ORG_EXEC_PARAMS.termDays,
    status: '在职',
  };
}

/* ---------- 状态：挂 cross.orgexec330，懒种子、坏档清洗 ---------- */
function _oe330HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.orgexec330 && typeof GAME.state.cross.orgexec330 === 'object' && !Array.isArray(GAME.state.cross.orgexec330)); } catch (e) { return false; }
}
function _oe330Blank() {
  return { v: 1, lastActionDay: null, execs: {}, stats: { styleChanges: 0, trainings: 0, spentTotal: 0 }, log: [] };
}
function _oe330Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _oe330Day();
  var out = _oe330Blank();
  out.lastActionDay = (st.lastActionDay == null || !isFinite(+st.lastActionDay)) ? null
    : Math.min(today, Math.round(_oe330Num(st.lastActionDay, 0, 100000, 0)));
  var raw = (st.execs && typeof st.execs === 'object' && !Array.isArray(st.execs)) ? st.execs : {};
  ORG_EXEC_CENTERS.forEach(function (def) {
    var rec = raw[def.id];
    if (!def.primaryDeptId || !rec || typeof rec !== 'object' || Array.isArray(rec)) return;
    var style = _oe330StyleDef(rec.style) ? rec.style : null;
    var baseStyle = _oe330StyleDef(rec.baseStyle) ? rec.baseStyle : style;
    if (!style || !baseStyle) return;
    /* 调整记录认人：负责人换了人，前任的风格、培训与冷却
     * 不带给新人，这位中心从新人的原样重新记 */
    var seedNow = _oe330Seed(def);
    var recName = rec.name ? String(rec.name).slice(0, 20) : null;
    if (recName && seedNow && recName !== seedNow.name) return;
    out.execs[def.id] = {
      name: recName,
      style: style, baseStyle: baseStyle,
      /* 加成上限按管理封顶减底子下限留足，办事快慢另有总封顶 */
      mgmtBonus: Math.round(_oe330Num(rec.mgmtBonus, 0, 43, 0)),
      styleCount: Math.round(_oe330Num(rec.styleCount, 0, 1000, 0)),
      trainCount: Math.round(_oe330Num(rec.trainCount, 0, 1000, 0)),
      lastStyleDay: (rec.lastStyleDay == null || !isFinite(+rec.lastStyleDay)) ? null
        : Math.min(today, Math.round(_oe330Num(rec.lastStyleDay, 0, 100000, 0))),
      lastTrainDay: (rec.lastTrainDay == null || !isFinite(+rec.lastTrainDay)) ? null
        : Math.min(today, Math.round(_oe330Num(rec.lastTrainDay, 0, 100000, 0))),
      /* 没有谁批准过休假、也没有回岗的日子：无来历的休假收回在职，免得人被永久锁死 */
      status: '在职',
    };
  });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    styleChanges: Math.round(_oe330Num(stats.styleChanges, 0, 100000, 0)),
    trainings: Math.round(_oe330Num(stats.trainings, 0, 100000, 0)),
    spentTotal: Math.round(_oe330Num(stats.spentTotal, 0, 100000000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, ORG_EXEC_PARAMS.logCap)
    .map(function (x) { return { day: Math.round(_oe330Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动 */
function _oe330Peek() {
  if (!_oe330HasState()) return null;
  try { return _oe330Clean(JSON.parse(JSON.stringify(GAME.state.cross.orgexec330))); } catch (e) { return null; }
}
function _oe330Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_oe330HasState()) GAME.state.cross.orgexec330 = _oe330Blank();
  var cleaned = _oe330Clean(GAME.state.cross.orgexec330);
  GAME.state.cross.orgexec330 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 orgexec330，旧档传 undefined 删掉残留。 */
function orgExecRestore(saved) {
  if (arguments.length === 0) return _oe330Peek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _oe330Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.orgexec330 = cleaned;
  else delete GAME.state.cross.orgexec330;
  return _oe330Peek();
}

/* 一位高管眼下的样子：底子加上老板后来的调整。待任命的
 * 中心只摆中心名与状态，不编人、不编属性。 */
function orgExecOf(centerId) {
  var def = _oe330CenterDef(centerId);
  if (!def) return null;
  var seed = _oe330Seed(def);
  if (!seed) {
    return { centerId: def.id, centerName: def.name, deptId: null, vacant: true,
      name: null, title: null, professional: null, management: null,
      experienceYears: null, integrity: null, style: null, styleLabel: null,
      termStartDay: null, termEndDay: null, termEndTxt: null, termExpired: false,
      status: '待任命', factor: 1, adjusted: false,
      note: def.name + '的负责人还没定下来，任命之后再摆他的本事与风格。' };
  }
  var st = _oe330Peek();
  var rec = st ? st.execs[def.id] : null;
  var style = rec ? rec.style : seed.style;
  var styleDef = _oe330StyleDef(style);
  var management = Math.min(ORG_EXEC_PARAMS.mgmtCap, seed.management + (rec ? rec.mgmtBonus : 0));
  var today = _oe330Day();
  return {
    centerId: def.id, centerName: def.name, deptId: def.primaryDeptId, vacant: false,
    name: seed.name, title: seed.title,
    professional: seed.professional, management: management,
    experienceYears: seed.experienceYears, integrity: seed.integrity,
    style: style, styleLabel: styleDef.label, styleDesc: styleDef.desc,
    baseStyle: rec ? rec.baseStyle : seed.style,
    termStartDay: seed.termStartDay, termEndDay: seed.termEndDay,
    termStartTxt: _oe330Date(seed.termStartDay), termEndTxt: _oe330Date(seed.termEndDay),
    termLeftDays: Math.max(0, seed.termEndDay - today),
    termExpired: today > seed.termEndDay,
    status: rec ? rec.status : seed.status,
    factor: orgExecSpeedFactor(def.id),
    adjusted: !!rec,
    styleCount: rec ? rec.styleCount : 0, trainCount: rec ? rec.trainCount : 0,
    lastStyleDay: rec ? rec.lastStyleDay : null, lastTrainDay: rec ? rec.lastTrainDay : null,
  };
}
function orgExecList() {
  return ORG_EXEC_CENTERS.map(function (def) { return orgExecOf(def.id); });
}

/* 因果单一出口：这位负责人带队办事的快慢。没调过没培训过
 * 恒为一（开局零变化）；风格与原样的档差、培训涨的管理
 * 能力合成，封顶正负百分之三。中心 id 与原部门 id 都认，
 * 查不到、待任命恒为一。 */
function orgExecSpeedFactor(centerId) {
  var def = _oe330CenterDef(centerId);
  if (!def || !def.primaryDeptId) return 1;
  var st = _oe330Peek();
  var rec = st ? st.execs[def.id] : null;
  if (!rec) return 1;
  var rankNow = _oe330StyleDef(rec.style).rank;
  var rankBase = _oe330StyleDef(rec.baseStyle).rank;
  var delta = (rankNow - rankBase) * ORG_EXEC_PARAMS.styleStep +
    rec.mgmtBonus * ORG_EXEC_PARAMS.mgmtStep;
  delta = Math.max(-ORG_EXEC_PARAMS.speedCap, Math.min(ORG_EXEC_PARAMS.speedCap, delta));
  return Math.round((1 + delta) * 10000) / 10000;
}
/* 运营负责人带督导的快慢：与上面同一个数，集成只接一处。 */
function orgExecSupervisionFactor() { return orgExecSpeedFactor('ops'); }

function _oe330Log(st, day, centerName, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > ORG_EXEC_PARAMS.logCap) st.log.length = ORG_EXEC_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd(centerName, '创始人', text, '组织'); } catch (e) {}
}
function _oe330Spend(amount, centerId, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'labor', bizRef: { type: 'orgexec330', id: String(centerId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _oe330Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _oe330Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _oe330GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _oe330Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 两件事共用的预检（纯读）：中心与人都在、冷却都过了。
 * 返回 {exec, today} 或拒绝结果。 */
function _oe330Precheck(centerId, kind) {
  var def = _oe330CenterDef(centerId);
  if (!def) return { ok: false, reason: 'none', msg: '先定好是哪一位高管，总部各中心的负责人都在名单上。' };
  var exec = orgExecOf(def.id);
  if (exec.vacant) {
    return { ok: false, reason: 'vacant', msg: def.name + '的负责人还没定下来，先任命了人，再谈风格与培训，钱一分没动。' };
  }
  if (exec.status !== '在职') {
    return { ok: false, reason: 'away', msg: exec.name + '眼下' + exec.status + '，等他回来上班再办，钱一分没动。' };
  }
  var today = _oe330Day();
  var st = _oe330Peek();
  if (st && st.lastActionDay != null && today - st.lastActionDay < ORG_EXEC_PARAMS.globalCooldownDays) {
    return { ok: false, reason: 'cooldown',
      msg: '老板刚亲自办过一位高管的事，' + _oe330Date(st.lastActionDay + ORG_EXEC_PARAMS.globalCooldownDays) +
        '之后再办下一件——调风格、送培训都得老板亲自盯，急不来，钱一分没动。' };
  }
  var last = kind === 'style' ? exec.lastStyleDay : exec.lastTrainDay;
  var cd = kind === 'style' ? ORG_EXEC_PARAMS.styleCooldownDays : ORG_EXEC_PARAMS.trainCooldownDays;
  if (last != null && today - last < cd) {
    return { ok: false, reason: 'cooldown',
      msg: exec.name + (kind === 'style' ? '的风格' : '的培训') + _oe330Date(last) + '刚办过，' +
        _oe330Date(last + cd) + '之后再办，刚定的调子先让他跑一阵子看看，钱一分没动。' };
  }
  return { ok: true, def: def, exec: exec, today: today };
}
/* 真扣钱才落键：现金、大额门都过了才花钱，花成之后才记账。
 * apply(st, rec) 在落键后改这位高管的记录。拒绝零副作用。 */
function _oe330Commit(pre, cost, what, why, opts, apply) {
  var cash = _oe330Cash();
  if (cash != null && cash < cost) {
    return { ok: false, reason: 'cash', cost: cost, cash: cash,
      msg: '账上现金只有 ' + _oe330Money(cash) + '，' + what + '要 ' + _oe330Money(cost) +
        '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _oe330Gate(cost, opts, what);
  if (blocked) return blocked;
  if (!_oe330Spend(cost, pre.def.id, why)) {
    _oe330GateRollback(opts);
    return { ok: false, reason: 'cash', cost: cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  var st = _oe330Ensure();
  var rec = st.execs[pre.def.id];
  if (!rec) {
    /* 第一次动手：把当时的风格记为原样，之后只算与原样的差 */
    rec = { name: pre.exec.name, style: pre.exec.style, baseStyle: pre.exec.style, mgmtBonus: 0,
      styleCount: 0, trainCount: 0, lastStyleDay: null, lastTrainDay: null, status: '在职' };
    st.execs[pre.def.id] = rec;
  }
  rec.name = pre.exec.name;
  apply(st, rec);
  st.lastActionDay = pre.today;
  st.stats.spentTotal += cost;
  return { ok: true, st: st, rec: rec };
}

/* 老板亲手调风格：往保守或往激进挪一档，真扣谈话交接的钱。 */
function orgExecAdjustStyle(centerId, targetStyle, opts) {
  opts = _oe330Opts(opts);
  var target = _oe330StyleDef(targetStyle);
  if (!target) return { ok: false, reason: 'none', msg: '先定好往哪边调：保守、稳健还是激进。' };
  var pre = _oe330Precheck(centerId, 'style');
  if (!pre.ok) return pre;
  var now = _oe330StyleDef(pre.exec.style);
  if (target.rank === now.rank) {
    return { ok: false, reason: 'same',
      msg: pre.exec.name + '本来就是' + now.label + '的路子，不用再调，钱一分没动。' };
  }
  if (Math.abs(target.rank - now.rank) > 1) {
    return { ok: false, reason: 'step',
      msg: pre.exec.name + '是' + now.label + '的路子，一次只能挪一档，先调到稳健跑一阵子，再往' +
        target.label + '走，钱一分没动。' };
  }
  var cost = ORG_EXEC_PARAMS.styleCost;
  var what = '给' + pre.exec.name + '调风格';
  var why = '高管谈话定调：' + pre.def.name + pre.exec.name + '由' + now.label + '调为' + target.label;
  var done = _oe330Commit(pre, cost, what, why, opts, function (st, rec) {
    rec.style = target.id;
    rec.styleCount++;
    rec.lastStyleDay = pre.today;
    st.stats.styleChanges++;
  });
  if (!done.ok) return done;
  var factor = orgExecSpeedFactor(pre.def.id);
  var pct = Math.round(Math.abs(factor - 1) * 1000) / 10;
  var pace = factor > 1 ? '带队办事约快百分之' + pct
    : factor < 1 ? '带队办事约慢百分之' + pct + '，换来花钱更掂量、步子更稳'
    : '带队办事的快慢回到原样';
  var text = '老板' + _oe330Date(pre.today) + '亲自找' + pre.def.name + pre.exec.name +
    '谈话定调：行事由' + now.label + '调为' + target.label + '，谈话与交接花了 ' +
    _oe330Money(cost) + '。' + target.desc + '，' + pace + '。';
  _oe330Log(done.st, pre.today, pre.def.name, text);
  _oe330Msg = '✔ ' + text;
  return { ok: true, centerId: pre.def.id, name: pre.exec.name,
    fromStyle: now.id, toStyle: target.id, cost: cost, factor: factor, msg: _oe330Msg };
}

/* 老板亲手送培训：进修带团队的本事，管理能力涨两分，真扣学费。 */
function orgExecTrain(centerId, opts) {
  opts = _oe330Opts(opts);
  var pre = _oe330Precheck(centerId, 'train');
  if (!pre.ok) return pre;
  var gain = Math.min(ORG_EXEC_PARAMS.trainGain, ORG_EXEC_PARAMS.mgmtCap - pre.exec.management);
  if (gain <= 0) {
    return { ok: false, reason: 'cap',
      msg: pre.exec.name + '带团队的本事已经到顶（管理能力 ' + pre.exec.management +
        ' 分），再送培训也是白花钱，钱一分没动。' };
  }
  var cost = ORG_EXEC_PARAMS.trainCost;
  var what = '送' + pre.exec.name + '去培训';
  var why = '高管进修培训：' + pre.def.name + pre.exec.name;
  var done = _oe330Commit(pre, cost, what, why, opts, function (st, rec) {
    rec.mgmtBonus += gain;
    rec.trainCount++;
    rec.lastTrainDay = pre.today;
    st.stats.trainings++;
  });
  if (!done.ok) return done;
  var after = orgExecOf(pre.def.id);
  var text = '老板' + _oe330Date(pre.today) + '送' + pre.def.name + pre.exec.name +
    '去进修带团队的本事，学费 ' + _oe330Money(cost) + '。回来管理能力由 ' +
    pre.exec.management + ' 分涨到 ' + after.management + ' 分，' +
    (pre.def.id === 'ops' ? '督导巡店整改跟着利索一点。' : '中心里排活、盯进度都利索一点。');
  _oe330Log(done.st, pre.today, pre.def.name, text);
  _oe330Msg = '✔ ' + text;
  return { ok: true, centerId: pre.def.id, name: pre.exec.name, cost: cost,
    gain: gain, management: after.management, factor: after.factor, msg: _oe330Msg };
}

/* 一屏读数（只读）：十二位负责人眼下的样子与台账。不落键。 */
function orgExecView() {
  var today = _oe330Day();
  var st = _oe330Peek();
  return {
    today: today, dateTxt: _oe330Date(today), engaged: !!st,
    execs: orgExecList(),
    nextTxt: (st && st.lastActionDay != null &&
      today - st.lastActionDay < ORG_EXEC_PARAMS.globalCooldownDays)
      ? _oe330Date(st.lastActionDay + ORG_EXEC_PARAMS.globalCooldownDays) : '',
    stats: st ? st.stats : { styleChanges: 0, trainings: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function orgExecKpis() {
  var v = orgExecView();
  var seated = v.execs.filter(function (e) { return !e.vacant; });
  var ops = v.execs.filter(function (e) { return e.centerId === 'ops'; })[0];
  return [
    ['高管团队', seated.length + ' 位在任', (v.execs.length - seated.length) + ' 个中心待任命'],
    ['运营负责人', ops && !ops.vacant ? ops.name + ' · ' + ops.styleLabel : '待任命',
      ops && !ops.vacant ? '管理能力 ' + ops.management + ' 分，带督导巡店整改' : ''],
    ['老板亲手办过', (v.stats.styleChanges + v.stats.trainings) + ' 件',
      '调风格 ' + v.stats.styleChanges + ' 次 · 送培训 ' + v.stats.trainings + ' 次'],
    ['下次可办', v.nextTxt || '随时', v.nextTxt ? '老板刚办过一件，先缓几天' : '调风格或送培训，老板亲自定'],
  ];
}

/* ---------- 界面：十二位负责人一张卡，老板亲手调风格、送培训 ---------- */
function _oe330PaceTxt(factor) {
  if (factor === 1) return '办事快慢如常';
  var pct = Math.round(Math.abs(factor - 1) * 1000) / 10;
  return factor > 1 ? '办事约快百分之' + pct : '办事约慢百分之' + pct;
}
function orgExecCardHTML() {
  var v = orgExecView();
  var msg = _oe330Msg;
  _oe330Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 12px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var tiles = v.execs.map(function (e) {
    if (e.vacant) {
      return '<div style="border:1px dashed var(--line,rgba(128,128,128,.45));border-radius:10px;padding:9px 11px">' +
        '<div style="font-size:13px;font-weight:800">' + _oe330Esc(e.centerName) + '</div>' +
        '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">负责人待任命，' +
        '任命之后再摆他的本事与风格。</div></div>';
    }
    var now = _oe330StyleDef(e.style);
    var calmer = ORG_EXEC_STYLES[now.rank - 1], bolder = ORG_EXEC_STYLES[now.rank + 1];
    var styleBtns = '';
    if (calmer) styleBtns += '<button class="actBtn" data-oe-style="' + e.centerId + ':' + calmer.id +
      '" style="' + btnStyle + '">调稳一档 · ' + calmer.label + '（' + _oe330Money(ORG_EXEC_PARAMS.styleCost) + '）</button>';
    if (bolder) styleBtns += '<button class="actBtn" data-oe-style="' + e.centerId + ':' + bolder.id +
      '" style="' + btnStyle + '">调进取一档 · ' + bolder.label + '（' + _oe330Money(ORG_EXEC_PARAMS.styleCost) + '）</button>';
    return '<div style="border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;background:rgba(128,160,200,.06)">' +
      '<div style="font-size:13px;font-weight:800">' + _oe330Esc(e.name) +
      ' <small style="color:var(--mut);font-weight:700">' + _oe330Esc(e.centerName) + ' · ' + _oe330Esc(e.title) + '</small></div>' +
      '<div style="font-size:11.5px;font-weight:700;line-height:1.8">专业 ' + e.professional +
      ' · 管理 ' + e.management + ' · 经验 ' + e.experienceYears + ' 年 · 诚信 ' + e.integrity +
      ' · 风格 <b>' + e.styleLabel + '</b> · ' + e.status + '</div>' +
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _oe330Esc(e.styleDesc) +
      (e.termExpired
        ? '；任期已满（到 ' + _oe330Esc(e.termEndTxt) + '），续任还没定，人还在岗带队；'
        : '；任期到 ' + _oe330Esc(e.termEndTxt) + '；') +
      _oe330PaceTxt(e.factor) + '。</div>' +
      '<div>' + styleBtns +
      '<button class="actBtn" data-oe-train="' + e.centerId + '" style="' + btnStyle + '">送培训 · 管理 +' +
      ORG_EXEC_PARAMS.trainGain + '（' + _oe330Money(ORG_EXEC_PARAMS.trainCost) + '）</button></div></div>';
  }).join('');
  var logRows = v.log.map(function (x) {
    return '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· ' +
      _oe330Esc(_oe330Date(x.day)) + ' ' + _oe330Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="orgExecCard" style="margin-bottom:12px"><h4>高管团队</h4>' +
    '<div class="cpNote" style="margin:6px 0">总裁办公室与各中心的负责人都在这里：本事、经验、诚信、' +
    '行事风格与任期摆在明处。老板可以亲自找一位谈话调风格（一次挪一档），或送一位去培训涨带团队的本事；' +
    '风格越进取办事越快、花钱也更舍得，越保守办事越慢、步子越稳。' +
    (v.nextTxt ? '老板刚办过一件，' + _oe330Esc(v.nextTxt) + '之后再办下一件。' : '') + '</div>' +
    (msg ? '<div style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0">' + _oe330Esc(msg) + '</div>' : '') +
    '<div style="display:grid;grid-template-columns:repeat(auto-fill,minmax(250px,1fr));gap:8px">' + tiles + '</div>' +
    (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '') +
    '</div>';
}
function _oe330Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function orgExecBind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var after = function (res) {
    if (res && !res.ok && res.msg) _oe330Msg = res.msg;
    if (typeof redraw === 'function') redraw();
  };
  /* 大事须老板亲手拍板时，确认后再办一次，不让老板被拦在卡面上 */
  var runWithGate = function (fn) {
    var r = fn({});
    if (r && r.needFounderConfirm && _oe330Confirm(r.msg + '\n确认要办吗？')) {
      r = fn({ founderConfirmed: true });
    }
    after(r);
  };
  box.querySelectorAll('[data-oe-style]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var parts = String(btn.getAttribute('data-oe-style') || '').split(':');
      runWithGate(function (opts) { return orgExecAdjustStyle(parts[0], parts[1], opts); });
    });
  });
  box.querySelectorAll('[data-oe-train]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var centerId = btn.getAttribute('data-oe-train');
      runWithGate(function (opts) { return orgExecTrain(centerId, opts); });
    });
  });
}
function orgExecMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="orgExecBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#orgExecBox');
  if (!box) return;
  var draw = function () { box.innerHTML = orgExecCardHTML(); orgExecBind(box, draw); };
  draw();
}
