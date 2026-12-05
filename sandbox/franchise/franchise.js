/* ================= 加盟体系 · 一期框架（sandbox/franchise/franchise.js） =================
 * 依据 FRANCHISE-DESIGN.md 一期范围（§17 一期行）实现：
 *   · franchise 域懒种子：未开放只建 enabled:false 空壳，零生成、零现金差；
 *   · 开放四门槛（直营 ≥10 家 / brandRep 加权 ≥65 且单层 ≥55 / 纳税 ≥B 且梯度 0 /
 *     目标城市有中央厨房覆盖）+ 立项走 appr 现行审批链 + 备案 15 天（备案前可洽谈不可签约）；
 *   · 费用结构照 §16 参数按城市档分档；加盟费与保证金签约走 GAME.mut.money，
 *     保证金专户记账（depositHeld）、不算收入；
 *   · 候选生成（种子确定性、四维可见 + 隐藏属性、基础背调 ¥2,000 给结论、
 *     如实披露一档；乐观/模糊档字段预留不开放，深度背调二期）；
 *   · 五站开店管线：签约 → 选址审核（≥70 通过）→ 装修验收 → 培训考核 → 开业（广州先行）；
 *   · 聚合月结 franchiseSettleMonth：权利金按 §7.1 估算营业额公式 + 供货款
 *     （一期供货款按聚合口径估算，ledger 索引标明口径；批次级汇总待 KITCHEN 三期）；
 *     每笔走 money 总账，franchise.ledger 只存索引；
 *   · sel.franchisePressure（同商圈单家 0.94、督导期 0.92）与合并口径
 *     franchiseCombinedFactor（与 rivalPressure 连乘后共享下限 0.72，SIM 注入口见 SPLICE）；
 *   · 巡店评分（100 分表）+ 整改 / 罚款两档处置（停业整顿 / 解约属二期，梯度框架预留）；
 *   · 地图第三标记数据口 franchiseMapMarkers()（渲染补丁规格见 SPLICE）。
 * 二期（深度背调/换料查处/欠款梯度/停业整顿/金牌店）、三期（跑路/抱团/续约/外埠）
 * 本轮不做，相关字段与守卫函数按契约预留。
 * 红线：钱只走 GAME.mut.money.*；信用事实只走 GAME.mut.credit.record（守卫）；
 * 口碑只读 GAME.sel.brandRep（customers 域派生，不另存品牌分）；
 * 厨房覆盖只读 GAME.sel.kitchenCoverage（KITCHEN 未就绪/无厨房时门槛不达标，守卫降级）；
 * 界面文案只写游戏世界的事，加盟店营业额一律称「加盟店月报数」。
 * 日推进：订阅 GAME 'time' 按 _day 幂等自跑；无月界事件，月结在 dayTick 内按月份变化触发。
 * 就绪旗 FRANCHISE_READY：函数声明会提升、var 初始化不会，守卫只认它。
 */
var FRANCHISE_READY = false;

/* ================= 参数区（§16 集中，函数内不散写数值） ================= */
var FR_PARAMS = {
  minDirectStores: 10,          // FR_MIN_DIRECT_STORES 开放直营门槛
  minBrandRepAvg: 65,           // FR_MIN_BRAND_REP 加权均值门槛
  minBrandRepSeg: 55,           // FR_MIN_BRAND_REP 任一客层下限
  minTaxGrade: 'B',             // 纳税信用等级门槛（≥B 且梯度 0）
  fileDays: 15,                 // 备案期（天）：备案完成前可洽谈不可签约
  fee: { T1: 200000, T2: 150000, T3: 100000 },        // FR_FEE_* 加盟费（元）
  royalty: { T1: 0.05, T2: 0.045, T3: 0.04 },         // FR_ROYALTY_* 权利金率
  deposit: { T1: 150000, T2: 100000, T3: 80000 },     // FR_DEPOSIT_* 保证金（元，专户不算收入）
  invest: { T1: 1100000, T2: 975000, T3: 825000 },    // 单店总投资披露口径中值（元，§4.1）
  baseRev: { T1: 230000, T2: 190000, T3: 150000 },    // 加盟店月营业额商圈基线（聚合口径，元/月）
  supplyRatio: 0.30,            // 供货款占加盟店月报数比例（聚合估算口径，一期）
  supplyMarkup: 0.12,           // FR_SUPPLY_MARKUP 供货加价率（供货款中差价占比口径注记用）
  termYears: 5,                 // FR_TERM_YEARS 合同期
  quotaPerCityMin: 2, quotaPerCityMax: 4,             // FR_QUOTA_PER_CITY 每期每城名额
  quotaGapDays: 45,             // FR_QUOTA_GAP_DAYS 期次间隔
  checkBasic: 2000,             // FR_CHECK_BASIC 基础背调费
  checkDeep: 12000,             // FR_CHECK_DEEP 深度背调费（二期）
  fundsQualifyRatio: 1.2,       // 候选资金合格线：覆盖单店总投资的倍数（§5.1）
  sitePass: 70, siteCond: 60,   // 选址审核：≥70 通过 / 60–69 有条件通过 / <60 否决（§6）
  fitoutDays: { T1: 45, T2: 38, T3: 30 },             // 装修期（天，按城市档，§6）
  trainDays: 14,                // 培训期（天，§5.3）
  superviseDays: 90,            // 督导期（首 90 天，§6）
  pressurePerStore: 0.94,       // FR_PRESSURE_PER_STORE 单店分流
  pressureSupervise: 0.92,      // 督导期分流
  pressureFloor: 0.72,          // FR_PRESSURE_FLOOR 与 rival 共享下限
  maxRatio: 0.60,               // FR_MAX_RATIO 加盟/直营比上限
  fineRectify: 20000,           // 巡店 50–59 档罚款（元）
  fineSwitch: 50000,            // FR_FINE_SWITCH 换料罚款（二期用，一期参数先行）
  rectifyDays: 15,              // 整改限期（天，§9）
  ledgerCap: 600,               // ledger 索引上限（§2.1）
  phase1Cities: ['广州'],       // 一期先行城市（§19 外埠三期）
};
var FR_T1 = ['北京', '上海', '广州', '深圳'];
var FR_T2 = ['杭州', '成都', '武汉', '南京', '西安', '重庆', '天津', '苏州', '长沙', '郑州'];
var FR_SEGS = ['office', 'student', 'family', 'tourist'];
var FR_SEG_LABEL = { office: '上班族', student: '学生', family: '家庭客', tourist: '游客' };
var FR_ZONES_GZ = ['天河', '海珠', '越秀', '番禺', '白云', '黄埔'];
var FR_NAMES = ['陈国强', '刘建军', '张秀英', '王志明', '李春花', '黄伟杰', '吴美玲', '郑文斌', '林淑芬', '何俊豪', '罗建国', '梁玉珍', '谢志远', '唐丽华', '冯国栋', '于海燕', '董建平', '萧淑珍', '程文涛', '曹丽娟'];
var FR_DISPOSITIONS = ['优秀', '合格', '整改', '罚款整改', '停业整顿', '解约']; // 后两档二期启用，梯度框架预留

/* ================= 工具 ================= */
function frDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function frDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + ((day || 1) - 1)); return dt;
}
function frMonthKey(day) { var d = frDateOf(day); return d.getFullYear() * 100 + (d.getMonth() + 1); }
function frFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var d = frDateOf(day); return d.getFullYear() + '年' + (d.getMonth() + 1) + '月' + d.getDate() + '日';
}
function frMoney(n) { try { if (typeof fmt === 'function') return fmt(n); } catch (e) {} return '¥' + Math.round(n || 0).toLocaleString(); }
function frHash(str) { var h = 2166136261; str = String(str); for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; } return h >>> 0; }
function frRand(seedStr) { var h = frHash(seedStr); return function () { h = (h * 1664525 + 1013904223) >>> 0; return h / 4294967296; }; }
function frTierOf(city) { if (FR_T1.indexOf(city) >= 0) return 'T1'; if (FR_T2.indexOf(city) >= 0) return 'T2'; return 'T3'; }
function frBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function frEmit(type, payload) { try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('franchise', Object.assign({ type: type }, payload || {})); } catch (e) {} }
function frFeed(text, sub) {
  try { if (typeof EVENTS !== 'undefined' && Array.isArray(EVENTS)) EVENTS.unshift({ ic: '🤝', tx: text, sub: sub || '加盟动态', fly: null }); } catch (e) {}
  try { if (typeof feedAdd === 'function') feedAdd('战略数据中心', '加盟事业', text, '经营'); } catch (e) {}
}

/* ================= 状态：GAME.state.franchise 懒种子（§2.1） ================= */
function franchiseState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.franchise : null; } catch (e) { st = null; }
  if (!st) {
    st = {
      enabled: false, openDay: 0, filed: false, filedDay: 0, paused: false, pauseNote: '',
      openApprovalId: null, openState: '', // '' | '审批中' | '已驳回'
      quota: [], candidates: [], partners: [], stores: [], ledger: [], disputes: [],
      settlements: {}, deposits: {}, // deposits: { [partnerId]: 专户余额 }（保证金，不算收入）
      seq: 0, _day: -1, _monthKey: 0,
    };
    try { GAME.state.franchise = st; } catch (e) {}
  }
  if (!Array.isArray(st.quota)) st.quota = [];
  if (!Array.isArray(st.candidates)) st.candidates = [];
  if (!Array.isArray(st.partners)) st.partners = [];
  if (!Array.isArray(st.stores)) st.stores = [];
  if (!Array.isArray(st.ledger)) st.ledger = [];
  if (!Array.isArray(st.disputes)) st.disputes = [];
  if (!st.settlements) st.settlements = {};
  if (!st.deposits) st.deposits = {};
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st._day !== 'number') st._day = -1;
  return st;
}
/* 存档恢复（save.js 恢复行调用，规格见 SPLICE）：缺字段补齐 + 门槛复核——
 * 不达标只暂停招商、不动存量店（§15）。 */
function franchiseRestore() {
  var st = franchiseState();
  st._day = frDay();
  st._monthKey = frMonthKey(frDay());
  if (st.enabled) {
    var g = frGates(null);
    var bad = g.filter(function (x) { return (x.key === 'credit' || x.key === 'rep') && !x.ok; });
    if (bad.length) { st.paused = true; st.pauseNote = '读档复核：' + bad.map(function (x) { return x.label; }).join('、') + '暂未达标，先暂停招商，在营加盟店照常经营'; }
  }
  return st;
}

/* ================= 宿主读口（全部守卫降级） ================= */
/* 中央厨房覆盖：读 GAME.sel.kitchenCoverage（KITCHEN 稿 §2.3/§3.4，逐店判、返回主供厨房或 null）。
 * 城市级判定：先按城市名直查，再逐家该城直营店查，任一命中即覆盖；
 * kitchen 未就绪 / 无厨房 / 读口缺失 → 不达标（§18-②：品控抓手不在手里不许卖牌子）。 */
function frKitchenCovered(city) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel || typeof GAME.sel.kitchenCoverage !== 'function') return false;
    /* 集成联调（组长定案）：kitchenCoverage 真口是逐店签名（storeId），
     * 不再按城市名直查（那一路只是框架期桩），逐家该城直营店查、任一命中即覆盖。 */
    var list = (typeof GAME.sel.storeList === 'function') ? (GAME.sel.storeList() || []) : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].city === city && GAME.sel.kitchenCoverage(list[i].id)) return true;
    }
  } catch (e) {}
  return false;
}
function frBrandRep() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.brandRep === 'function') {
      var per = {}, sum = 0;
      FR_SEGS.forEach(function (s) { per[s] = GAME.sel.brandRep(s); sum += per[s]; });
      var avg = sum / FR_SEGS.length;
      var min = Math.min.apply(null, FR_SEGS.map(function (s) { return per[s]; }));
      return { avg: Math.round(avg * 10) / 10, min: Math.round(min * 10) / 10, per: per };
    }
  } catch (e) {}
  return null;
}
function frCreditGate() {
  var grade = null, tier = null;
  try { if (GAME && GAME.sel && typeof GAME.sel.creditTaxGrade === 'function') grade = GAME.sel.creditTaxGrade(); } catch (e) {}
  try { if (GAME && GAME.sel && typeof GAME.sel.creditTier === 'function') tier = GAME.sel.creditTier(); } catch (e) {}
  if (grade == null && tier == null) return { grade: 'B', tier: 0, assumed: true }; // 信用域未加载：按存量推定 B / 正常（credit 种子同口径）
  var ladder = ['D', 'C', 'B', 'A', 'M'];
  var gOk = grade == null ? true : (grade === 'M' ? false : ladder.indexOf(grade) >= ladder.indexOf(FR_PARAMS.minTaxGrade));
  return { grade: grade || 'B', tier: tier || 0, ok: gOk && (tier || 0) === 0 };
}
function frDirectCount() {
  try { if (GAME && GAME.sel && typeof GAME.sel.storeCount === 'function') return GAME.sel.storeCount(); } catch (e) {}
  return 0;
}
/* 四门槛逐项判定（界面亮灯与立项校验共用）。city 省略时厨房项按一期先行城市广州判。 */
function frGates(city) {
  city = city || FR_PARAMS.phase1Cities[0];
  var dc = frDirectCount();
  var rep = frBrandRep();
  var cr = frCreditGate();
  var crOk = (typeof cr.ok === 'boolean') ? cr.ok : true;
  var kit = frKitchenCovered(city);
  return [
    { key: 'stores', label: '直营门店', ok: dc >= FR_PARAMS.minDirectStores, detail: '现有直营 ' + dc + ' 家，需满 ' + FR_PARAMS.minDirectStores + ' 家' },
    { key: 'rep', label: '品牌口碑', ok: !!rep && rep.avg >= FR_PARAMS.minBrandRepAvg && rep.min >= FR_PARAMS.minBrandRepSeg, detail: rep ? ('各方客人评价综合 ' + rep.avg + ' 分，最低一层 ' + rep.min + ' 分') : '客人评价还没攒起来' },
    { key: 'credit', label: '公司信用', ok: crOk, detail: '纳税信用 ' + cr.grade + ' 级' + ((cr.tier || 0) === 0 ? '，没有失信记录' : '，信用状况需要先处理') },
    { key: 'kitchen', label: city + '中央厨房供货', ok: kit, detail: kit ? city + '的加盟店能吃上中央厨房的半成品' : city + '还没有中央厨房供货，加盟店的出品没人兜底，先不开' },
  ];
}
function frGatesPass(city) { return frGates(city).every(function (g) { return g.ok; }); }

/* ================= ledger 索引（只存索引，金额以 money 总账为准，§2.1/§7.2） ================= */
function frLedger(st, kind, amount, partnerId, storeId, ref) {
  st.seq++;
  var e = { id: 'FR' + st.seq, day: frDay(), kind: kind, amount: Math.round(amount), partnerId: partnerId || null, storeId: storeId || null, ref: ref || '' };
  st.ledger.push(e);
  while (st.ledger.length > FR_PARAMS.ledgerCap) st.ledger.shift();
  return e;
}

/* ================= 开放立项 / 审批 / 备案（§3） ================= */
function frPollApproval(st) {
  if (!st || st.enabled || !st.openApprovalId) return;
  try {
    if (typeof APPR === 'undefined' || !Array.isArray(APPR)) return;
    var a = null;
    for (var i = 0; i < APPR.length; i++) if (APPR[i].id === st.openApprovalId) a = APPR[i];
    if (!a) return;
    if (a.status === '已批准' || a.status === '已执行' || a.status === '已付款') frEnableOpen(st);
    else if (a.status === '已驳回') { st.openState = '已驳回'; st.openApprovalId = null; }
  } catch (e) {}
}
function frEnableOpen(st) {
  st.enabled = true; st.openDay = frDay(); st.openState = ''; st.openApprovalId = null;
  st._monthKey = frMonthKey(st.openDay);
  frFeed('加盟事业获批开放，法务正在办特许经营备案', '备案办好之前可以先谈，合同要等备案完成');
  frBump(); frEmit('open', { day: st.openDay });
}
function franchiseOpen(opts) {
  opts = opts || {};
  var st = franchiseState();
  var city = opts.city || FR_PARAMS.phase1Cities[0];
  if (st.enabled) return { ok: false, reason: '加盟已经开放，不能重复立项' };
  if (st.openState === '审批中') return { ok: false, reason: '开放加盟的立项正在审批中' };
  var gates = frGates(city);
  var bad = gates.filter(function (g) { return !g.ok; });
  if (bad.length) return { ok: false, reason: '门槛未达：' + bad.map(function (g) { return g.label; }).join('、'), gates: gates };
  /* 立项审批链挂靠 appr 现行链：战略数据中心发起「重大投资」类，
   * apprLevels 按金额/类型自动定级（部门总监 → 财务总监 → CEO，重大投资加董事会），
   * 法务复核备案材料在备案期落实（§3 三级口径的现行链映射，详见 SPLICE）。 */
  var apprId = null;
  try {
    if (typeof seedAppr === 'function') seedAppr(); // APPR 列表懒种子（appr.js 现行口径）
    if (typeof newAppr === 'function') {
      var a = newAppr('重大投资', '战略数据中心', '战略部', 0, '开放加盟立项', '直营根基、品牌口碑、公司信用与' + city + '中央厨房供货四项条件均已具备，申请开放加盟招商；备案材料由法务合规复核。');
      if (a) apprId = a.id;
    }
  } catch (e) { apprId = null; }
  st.openApprovalId = apprId;
  st.openState = '审批中';
  frBump(); frEmit('openSubmit', { approvalId: apprId });
  return { ok: true, approvalId: apprId, note: apprId ? '立项已提交审批，批下来当日开放，备案还需 ' + FR_PARAMS.fileDays + ' 天' : '审批链暂不可用，立项已登记（集成期接 appr 后生效）' };
}

/* ================= 招商期次与候选生成（§5） ================= */
function franchiseOpenQuota(city, slots) {
  var st = franchiseState();
  city = city || FR_PARAMS.phase1Cities[0];
  if (!st.enabled) return { ok: false, reason: '加盟还没有开放' };
  if (st.paused) return { ok: false, reason: st.pauseNote || '招商已暂停' };
  if (FR_PARAMS.phase1Cities.indexOf(city) < 0) return { ok: false, reason: city + '暂未开放加盟，先把广州做扎实' };
  if (!frKitchenCovered(city)) return { ok: false, reason: city + '没有中央厨房供货，不能开放招商' };
  var day = frDay();
  var last = st.quota.length ? st.quota[st.quota.length - 1] : null;
  if (last && day - last.openedDay < FR_PARAMS.quotaGapDays) return { ok: false, reason: '上一期招商刚开不久，先把这一批带出来，下一期 ' + (FR_PARAMS.quotaGapDays - (day - last.openedDay)) + ' 天后开' };
  var direct = frDirectCount();
  if (st.stores.length + (slots || FR_PARAMS.quotaPerCityMin) > Math.floor(direct * FR_PARAMS.maxRatio)) return { ok: false, reason: '加盟店快赶上直营的六成了，先停一停' };
  slots = Math.max(FR_PARAMS.quotaPerCityMin, Math.min(FR_PARAMS.quotaPerCityMax, Math.round(slots || 3)));
  st.seq++;
  var q = { id: 'FRQ' + st.seq, city: city, slots: slots, openedDay: day, closedDay: null };
  st.quota.push(q);
  var tier = frTierOf(city), made = [];
  for (var i = 0; i < slots * 2; i++) { // 每名额生成 2 名候选供挑选
    var rnd = frRand(q.id + '|' + i);
    st.seq++;
    var c = {
      id: 'FRC' + st.seq, quotaId: q.id, name: FR_NAMES[frHash(q.id + 'n' + i) % FR_NAMES.length] + (frHash(q.id + 's' + i) % 7 === 0 ? '·二店主' : ''),
      city: city, zone: FR_ZONES_GZ[Math.floor(rnd() * FR_ZONES_GZ.length)],
      funds: Math.round(FR_PARAMS.invest[tier] * (0.9 + rnd() * 1.5) / 10000) * 10000,
      exp: Math.round(25 + rnd() * 70), local: Math.round(25 + rnd() * 70), discipline: Math.round(30 + rnd() * 65),
      hidden: { riskAppetite: Math.round(rnd() * 100), honesty: Math.round(20 + rnd() * 80) }, // 玩家不可见（§5.1）
      checked: 0, checkNote: '', interviewGrade: '', disclose: '如实', discloseOptionsReserved: ['乐观', '模糊'], // 后两档二期开放（§5.3）
      state: '待面谈', siteScore: Math.round(55 + rnd() * 45), siteAttempts: 0,
    };
    st.candidates.push(c); made.push(c);
  }
  frFeed(city + '加盟招商新一期开始，共 ' + slots + ' 个名额', '已有 ' + made.length + ' 位有意向的加盟商登记');
  frBump(); frEmit('quota', { quota: q });
  return { ok: true, quota: q, candidates: made };
}
function frCand(id) { var st = franchiseState(); for (var i = 0; i < st.candidates.length; i++) if (st.candidates[i].id === id) return st.candidates[i]; return null; }
function frPartner(id) { var st = franchiseState(); for (var i = 0; i < st.partners.length; i++) if (st.partners[i].id === id) return st.partners[i]; return null; }
function frStore(id) { var st = franchiseState(); for (var i = 0; i < st.stores.length; i++) if (st.stores[i].id === id) return st.stores[i]; return null; }
function franchiseCheckCandidate(id, level) {
  var st = franchiseState();
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  level = level || 1;
  if (level >= 2) return { ok: false, reason: '深度背调要请第三方细查，这一项随后开放' }; // 二期（§5.2）
  if (c.checked >= 1) return { ok: true, cand: c, note: c.checkNote };
  try { if (!GAME.mut.money.spend(FR_PARAMS.checkBasic, '加盟商背景核验')) return { ok: false, reason: '现金不足，背调费付不出' }; } catch (e) { return { ok: false, reason: '现金不足，背调费付不出' }; }
  frLedger(st, '背调费', -FR_PARAMS.checkBasic, null, null, c.id);
  c.checked = 1;
  c.checkNote = c.hidden.honesty < 35 ? '名下企业有过被执行记录，建议谨慎，签约前多留个心眼'
    : c.hidden.honesty < 60 ? '身份与名下企业核验无异常，过往经营记录一般'
    : '身份与名下企业核验无异常，没有公开失信记录';
  frBump(); frEmit('check', { candId: id });
  return { ok: true, cand: c, note: c.checkNote };
}
function franchiseInterview(id) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  var total = c.exp + c.local + c.discipline;
  c.interviewGrade = total >= 240 ? 'A' : total >= 195 ? 'B' : 'C';
  if (c.state === '待面谈') c.state = '面谈中';
  frBump();
  return { ok: true, cand: c, grade: c.interviewGrade };
}
function franchiseSetDisclosure(id, mode) {
  var c = frCand(id); if (!c) return { ok: false, reason: '候选人不存在' };
  if (mode && mode !== '如实') return { ok: false, reason: '一期只按如实披露签约：把单店投资与回本周期照实说清' }; // 乐观/模糊二期（§5.3）
  c.disclose = '如实';
  return { ok: true, cand: c };
}

/* ================= 签约（§4 / §6 第一站） ================= */
function franchiseSignContract(candId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var c = frCand(candId); if (!c) return { ok: false, reason: '候选人不存在' };
  if (!st.enabled) return { ok: false, reason: '加盟还没有开放' };
  if (!st.filed) return { ok: false, reason: '特许经营备案还没办完，可以先谈，合同要等备案完成才能签' };
  if (st.paused) return { ok: false, reason: st.pauseNote || '招商已暂停' };
  if (c.state === '已签约' || c.state === '已淘汰') return { ok: false, reason: '这位候选人的状态不对' };
  if (!frKitchenCovered(c.city)) return { ok: false, reason: c.city + '的中央厨房供货断了，这份合同先签不了' };
  var tier = frTierOf(c.city);
  var invest = FR_PARAMS.invest[tier];
  if (c.funds < Math.round(invest * FR_PARAMS.fundsQualifyRatio)) return { ok: false, reason: '他的可投现金不够覆盖单店投资，签了也开不起来' };
  if (opts.disclose && opts.disclose !== '如实') return { ok: false, reason: '一期只按如实披露签约' };
  var fee = FR_PARAMS.fee[tier], dep = FR_PARAMS.deposit[tier];
  st.seq++;
  var p = {
    id: 'FRP' + st.seq, candId: c.id, contractId: 'FR-HT-' + st.seq, signedDay: frDay(), termYears: FR_PARAMS.termYears,
    city: c.city, zone: c.zone, tier: tier, fee: fee, deposit: dep, disclose: '如实',
    stage: '选址审核', siteScore: null, siteAttempts: 0, fitoutEndDay: 0, fitoutFails: 0, trainFails: 0,
    state: '履约中', storeId: null, abilityK: null,
  };
  p.abilityK = Math.round(Math.max(0.75, Math.min(1.25, 0.75 + ((c.exp + c.discipline) / 200) * 0.5)) * 100) / 100;
  /* 现金：加盟费确认收入；保证金同走总账进账，但记专户 depositHeld、不算收入（§4.2） */
  try { GAME.mut.money.earn(fee, '加盟费收入'); } catch (e) {}
  frLedger(st, '加盟费', fee, p.id, null, p.contractId);
  try { GAME.mut.money.earn(dep, '品牌保证金（专户）'); } catch (e) {}
  st.deposits[p.id] = dep;
  frLedger(st, '保证金', dep, p.id, null, p.contractId);
  st.partners.push(p);
  c.state = '已签约';
  try { if (GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') GAME.mut.credit.record('合同', '特许经营签约', p.contractId, { amount: fee + dep, level: '良好', note: c.name + ' · ' + c.city + c.zone + ' · 如实披露' }); } catch (e) {}
  frFeed(c.name + '签下' + c.city + c.zone + '的加盟合同', '加盟费 ' + frMoney(fee) + ' 已到账，保证金 ' + frMoney(dep) + ' 进专户');
  frBump(); frEmit('sign', { partner: p });
  return { ok: true, partner: p };
}

/* ================= 五站管线其余四站（§6） ================= */
function franchiseApproveSite(partnerId, scoreOverride) {
  var st = franchiseState();
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '选址审核') return { ok: false, reason: '还没到选址审核这一站，或已经过了' };
  var c = frCand(p.candId);
  var score = (typeof scoreOverride === 'number') ? Math.round(scoreOverride) : (c ? c.siteScore : 0);
  p.siteScore = score;
  if (score >= FR_PARAMS.sitePass) {
    p.stage = '装修验收'; p.fitoutEndDay = frDay() + FR_PARAMS.fitoutDays[p.tier];
    frBump(); return { ok: true, partner: p, score: score, verdict: '通过' };
  }
  if (score >= FR_PARAMS.siteCond) {
    p.stage = '装修验收'; p.fitoutEndDay = frDay() + FR_PARAMS.fitoutDays[p.tier]; p.siteNote = '有条件通过，限期补齐条件';
    frBump(); return { ok: true, partner: p, score: score, verdict: '有条件通过' };
  }
  p.siteAttempts++;
  if (p.siteAttempts >= 2) { p.state = '已解约'; p.stage = '已终止'; frFeed('一份加盟合同因选址两次没过审终止', '按合同约定处理退费'); }
  frBump();
  return { ok: false, partner: p, score: score, reason: score + ' 分没到 ' + FR_PARAMS.sitePass + ' 分的线' + (p.siteAttempts >= 2 ? '，两次不过，合同终止' : '，可以换一个点位再报一次') };
}
function franchiseAcceptFitout(partnerId, pass) {
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '装修验收') return { ok: false, reason: '还没到装修验收这一站' };
  if (pass === false) { p.fitoutFails++; frBump(); return { ok: false, partner: p, reason: p.fitoutFails >= 2 ? '二次验收仍不过，先暂停开业，整改后再报' : '验收没过，整改一次再报' }; }
  p.stage = '培训考核'; p.trainEndDay = frDay() + FR_PARAMS.trainDays;
  frBump(); return { ok: true, partner: p };
}
function franchiseCompleteTraining(partnerId, pass) {
  var st = franchiseState();
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '培训考核') return { ok: false, reason: '还没到培训考核这一站' };
  if (pass === false) {
    p.trainFails++;
    if (p.trainFails >= 2) { // 两次不过：合同暂缓、加盟费退 80%（§5.3）
      var refund = Math.round(p.fee * 0.8);
      try { GAME.mut.money.spend(refund, '加盟培训考核未过退费'); } catch (e) {}
      frLedger(st, '退费', -refund, p.id, null, p.contractId);
      p.state = '已解约'; p.stage = '已终止';
      frBump(); return { ok: false, partner: p, reason: '两次考核没过，合同暂缓，加盟费退八成' };
    }
    frBump(); return { ok: false, partner: p, reason: '考核没过，还有一次机会' };
  }
  p.stage = '待开业';
  frBump(); return { ok: true, partner: p };
}
function frRepK() {
  var rep = frBrandRep();
  if (!rep) return 1;
  return Math.round(Math.max(0.85, Math.min(1.10, 0.85 + (rep.avg - 55) * (0.25 / 45))) * 1000) / 1000; // franchiseRepK（§7.1）
}
function frEstRevFor(p) {
  return Math.round(FR_PARAMS.baseRev[p.tier] * (p.abilityK || 1) * frRepK());
}
function franchiseOpenStore(partnerId) {
  var st = franchiseState();
  var p = frPartner(partnerId); if (!p) return { ok: false, reason: '合同不存在' };
  if (p.stage !== '待开业') return { ok: false, reason: '培训考核过了才能开业' };
  st.seq++;
  var c = frCand(p.candId);
  var s = {
    id: 'FRS' + st.seq, partnerId: p.id, city: p.city, zone: p.zone,
    name: '行无疆·' + p.zone + '加盟店', openDay: frDay(), state: '营业中',
    estRev: 0, lastRev: 0, lastInspectDay: 0, inspectAvg: 0, inspectCount: 0,
    superviseUntil: frDay() + FR_PARAMS.superviseDays, rectifyDue: 0, disposition: '',
    partnerName: c ? c.name : '', tier: p.tier,
  };
  s.estRev = frEstRevFor(p); s.lastRev = s.estRev;
  st.stores.push(s);
  p.storeId = s.id; p.stage = '已开业';
  frFeed(s.name + '开业了', '头三个月有督导驻店带着做');
  frBump(); frEmit('openStore', { store: s });
  return { ok: true, store: s };
}
/* 二期守卫（§9 梯度后两档 / §8 欠款梯度）：一期只留口，不执行 */
function franchiseSuspendStore() { return { ok: false, reason: '停业整顿由质量安全中心下令，这一项随后开放' }; }
function franchiseTerminate() { return { ok: false, reason: '解约摘牌随后开放' }; }
function franchiseCollectArrears() { return { ok: false, reason: '欠款催收随后开放' }; }

/* ================= 月结（§7.2）：权利金 + 供货款，逐笔走总账 ================= */
function franchiseSettleMonth(monthKey) {
  var st = franchiseState();
  if (!st.enabled) return { ok: false, reason: '加盟还没有开放', total: 0 };
  monthKey = monthKey || frMonthKey(frDay());
  if (st.settlements[monthKey]) return { ok: true, already: true, total: st.settlements[monthKey].total, rows: st.settlements[monthKey].rows };
  var rows = [], total = 0;
  st.stores.forEach(function (s) {
    if (s.state !== '营业中') return;
    var p = frPartner(s.partnerId); if (!p) return;
    s.estRev = frEstRevFor(p); s.lastRev = s.estRev;
    var royalty = Math.round(s.estRev * FR_PARAMS.royalty[s.tier]);
    var supply = Math.round(s.estRev * FR_PARAMS.supplyRatio);
    try { GAME.mut.money.earn(royalty, '特许权使用费收入'); } catch (e) {}
    frLedger(st, '权利金', royalty, p.id, s.id, '月结' + monthKey);
    try { GAME.mut.money.earn(supply, '供货收入'); } catch (e) {}
    frLedger(st, '供货款', supply, p.id, s.id, '月结' + monthKey + '·聚合口径估算（批次汇总随后）');
    rows.push({ storeId: s.id, rev: s.estRev, royalty: royalty, supply: supply });
    total += royalty + supply;
  });
  st.settlements[monthKey] = { day: frDay(), total: total, rows: rows };
  if (rows.length) frFeed('加盟店本月结清：权利金与供货款共 ' + frMoney(total), '按加盟店月报数结算');
  frBump(); frEmit('settle', { monthKey: monthKey, total: total });
  return { ok: true, total: total, rows: rows };
}

/* ================= 巡店评分与处置（§9，一期两档） ================= */
function franchiseInspect(storeId, opts) {
  opts = opts || {};
  var st = franchiseState();
  var s = frStore(storeId); if (!s) return { ok: false, reason: '加盟店不存在' };
  var score;
  if (typeof opts.score === 'number') score = Math.max(0, Math.min(100, Math.round(opts.score)));
  else { var rnd = frRand('insp|' + frDay() + '|' + storeId); score = Math.round(52 + rnd() * 46); }
  var parts = { foodSafety: Math.round(score * 0.30), standard: Math.round(score * 0.25), service: Math.round(score * 0.20), hygiene: Math.round(score * 0.15), records: 0 };
  parts.records = Math.max(0, score - parts.foodSafety - parts.standard - parts.service - parts.hygiene);
  s.lastInspectDay = frDay();
  s.inspectAvg = s.inspectCount ? Math.round(((s.inspectAvg * s.inspectCount) + score) / (s.inspectCount + 1)) : score;
  s.inspectCount++;
  var disp = '', fine = 0;
  if (score >= 70) { disp = score >= 85 ? '优秀' : '合格'; s.rectifyDue = 0; }
  else if (score >= 60) { disp = '整改'; s.rectifyDue = frDay() + FR_PARAMS.rectifyDays; }
  else if (score >= 50) {
    disp = '罚款整改'; fine = FR_PARAMS.fineRectify; s.rectifyDue = frDay() + FR_PARAMS.rectifyDays;
    try { GAME.mut.money.earn(fine, '加盟店巡店罚款'); } catch (e) {}
    frLedger(st, '罚款', fine, s.partnerId, s.id, '巡店' + score + '分');
    var p = frPartner(s.partnerId); if (p) p.state = '整改中';
  } else { disp = '整改'; s.rectifyDue = frDay() + FR_PARAMS.rectifyDays; } // <50 的停业整顿属二期，一期先按整改从严（梯度框架预留）
  s.disposition = disp;
  frBump(); frEmit('inspect', { storeId: storeId, score: score, disposition: disp, fine: fine });
  return { ok: true, store: s, score: score, parts: parts, disposition: disp, fine: fine };
}
function franchisePenalize(storeId, amount, reason) {
  var st = franchiseState();
  var s = frStore(storeId); if (!s) return { ok: false, reason: '加盟店不存在' };
  amount = Math.round(amount || 0); if (amount <= 0) return { ok: false, reason: '罚款金额不对' };
  try { GAME.mut.money.earn(amount, '加盟店罚款'); } catch (e) {}
  frLedger(st, '罚款', amount, s.partnerId, s.id, reason || '违规处置');
  frBump();
  return { ok: true, amount: amount };
}

/* ================= 派生读数（GAME.sel.franchise*） ================= */
function franchiseEnabled() { return franchiseState().enabled; }
function franchiseOpenCities() {
  var st = franchiseState();
  if (!st.enabled || st.paused) return [];
  return FR_PARAMS.phase1Cities.filter(function (c) { return frKitchenCovered(c); });
}
function franchiseStoreCount(city) {
  var st = franchiseState();
  return st.stores.filter(function (s) { return s.state === '营业中' && (!city || s.city === city); }).length;
}
function franchiseMonthlyIncome() {
  var st = franchiseState();
  var keys = Object.keys(st.settlements).sort();
  if (!keys.length) return 0;
  var last = st.settlements[keys[keys.length - 1]];
  return last.rows.reduce(function (n, r) { return n + r.royalty + r.supply; }, 0);
}
function franchiseBrandExposure() {
  var st = franchiseState();
  var direct = frDirectCount(), fr = st.stores.length;
  return (direct + fr) ? Math.round(fr / (direct + fr) * 1000) / 1000 : 0;
}
/* 同商圈分流（§10）：同城同商圈（zone）营业中加盟店连乘，单家 0.94、督导期 0.92；
 * 本函数不自带下限——下限与 rival 共享，在合并口径 franchiseCombinedFactor 处钳制。 */
function franchisePressure(store) {
  if (!store) return 1;
  var st = franchiseState();
  if (!st.enabled || !st.stores.length) return 1;
  var day = frDay(), f = 1, hit = false;
  st.stores.forEach(function (s) {
    if (s.state !== '营业中') return;
    if (store.city && s.city !== store.city) return;
    if (store.zone && s.zone && store.zone !== s.zone) return;
    hit = true;
    f *= (day <= s.superviseUntil) ? FR_PARAMS.pressureSupervise : FR_PARAMS.pressurePerStore;
  });
  return hit ? Math.round(f * 10000) / 10000 : 1;
}
/* 合并口径（SIM 注入口用，规格见 SPLICE）：rivalRaw 为未钳制的竞争压力连乘积，
 * 与 franchisePressure 连乘后共享同一下限 0.72（不是各享一个下限）。 */
function franchiseCombinedFactor(store, rivalRaw) {
  var r = (typeof rivalRaw === 'number') ? rivalRaw : 1;
  var combined = r * franchisePressure(store);
  return Math.round(Math.max(FR_PARAMS.pressureFloor, combined) * 10000) / 10000;
}
function franchiseDiversionLoss() { // 台账对照：估算被加盟店分走的直营营业额（月）
  var st = franchiseState();
  var loss = 0;
  st.stores.forEach(function (s) { if (s.state === '营业中') loss += Math.round(s.lastRev * 0.35); }); // 分流来源估算（对照展示口径）
  return loss;
}
function franchiseMapMarkers() { // 地图第三标记数据口（渲染补丁见 SPLICE：菱形、金边蓝心）
  var st = franchiseState();
  return st.stores.map(function (s) {
    return { id: s.id, kind: 'franchise', name: s.name, city: s.city, zone: s.zone, partnerName: s.partnerName, openDay: s.openDay, lastScore: s.inspectCount ? s.inspectAvg : null, state: s.state, shape: 'diamond', stroke: '#C9A227', fill: '#2E6FB7' };
  });
}

/* ================= 日推进（幂等；月结按月份变化触发，§12.1） ================= */
function franchiseDayTick(day) {
  var st = franchiseState();
  if (typeof day !== 'number') day = frDay();
  if (st._day < 0) { frPollApproval(st); st._day = day; st._monthKey = frMonthKey(day); return st; }
  if (day <= st._day) return st;
  var cursor = st._day;
  while (cursor < day) {
    cursor++;
    frPollApproval(st);
    if (st.enabled && !st.filed && cursor >= st.openDay + FR_PARAMS.fileDays) {
      st.filed = true; st.filedDay = cursor;
      frFeed('特许经营备案办完了', '从今天起可以正式签加盟合同了');
    }
    var mk = frMonthKey(cursor);
    if (st._monthKey && mk !== st._monthKey && st.enabled && st.stores.some(function (s) { return s.state === '营业中'; })) {
      franchiseSettleMonth(st._monthKey); // 结算刚结束的那个月
    }
    st._monthKey = mk;
  }
  st._day = day;
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function franchiseInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.franchiseEnabled) {
      GAME.sel.franchiseEnabled = franchiseEnabled;
      GAME.sel.franchiseOpenCities = franchiseOpenCities;
      GAME.sel.franchiseStoreCount = franchiseStoreCount;
      GAME.sel.franchiseMonthlyIncome = franchiseMonthlyIncome;
      GAME.sel.franchiseBrandExposure = franchiseBrandExposure;
      GAME.sel.franchisePressure = franchisePressure;
      GAME.sel.franchiseCombinedFactor = franchiseCombinedFactor;
      GAME.sel.franchiseGates = frGates;
      GAME.sel.franchiseMapMarkers = franchiseMapMarkers;
    }
    if (GAME.mut && !GAME.mut.franchise) {
      GAME.mut.franchise = {
        openFranchise: franchiseOpen, fileRecord: function () { var st = franchiseState(); if (st.enabled && frDay() >= st.openDay + FR_PARAMS.fileDays) { st.filed = true; st.filedDay = frDay(); } return st.filed; },
        openQuota: franchiseOpenQuota, checkCandidate: franchiseCheckCandidate, interview: franchiseInterview,
        setDisclosure: franchiseSetDisclosure, signContract: franchiseSignContract, approveSite: franchiseApproveSite,
        acceptFitout: franchiseAcceptFitout, completeTraining: franchiseCompleteTraining, openStore: franchiseOpenStore,
        inspect: franchiseInspect, penalize: franchisePenalize,
        suspendStore: franchiseSuspendStore, terminate: franchiseTerminate, collectArrears: franchiseCollectArrears,
        settleMonth: franchiseSettleMonth,
      };
    }
    return true;
  } catch (e) { return false; }
}
franchiseInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { franchiseDayTick(frDay()); } catch (e) {} });
  }
} catch (e) {}
var FRANCHISE = { PARAMS: FR_PARAMS, state: franchiseState, restore: franchiseRestore, gates: frGates, dayTick: franchiseDayTick, settleMonth: franchiseSettleMonth, pressure: franchisePressure, combinedFactor: franchiseCombinedFactor, centerHome: null };
FRANCHISE_READY = true;

/* ================= 界面：战略数据中心「加盟事业」模块（§14） =================
 * 门槛逐项亮灯 / 候选档案 / 加盟台账对照（分流损失 vs 权利金+供货实收）。
 * 文案只写游戏世界的事；加盟店营业额称「加盟店月报数」。 */
function franchiseGateHTML() {
  var gates = frGates(FR_PARAMS.phase1Cities[0]);
  return gates.map(function (g) {
    return '<div class="kvR"><span>' + (g.ok ? '🟢' : '⚪') + ' ' + g.label + '</span><b>' + g.detail + '</b></div>';
  }).join('');
}
function franchiseCenterHome(el, B, d) {
  if (!el) return;
  var st = franchiseState();
  var html = '<h3 style="margin:0 0 8px">加盟事业</h3>';
  if (!st.enabled) {
    html += '<div class="miniCard glass"><h4>开放加盟要先过四道门槛</h4>' + franchiseGateHTML() +
      (st.openState === '审批中' ? '<p>开放加盟的立项已经交上去了，等审批结果。</p>' : '<button class="actBtn" id="frOpenBtn">提交开放加盟立项</button>') +
      (st.openState === '已驳回' ? '<p>上一份立项被驳回了，条件齐了可以再交。</p>' : '') + '</div>';
  } else {
    html += '<div class="miniCard glass"><h4>' + (st.filed ? '备案已完成，可以签约' : '备案办理中，还剩 ' + Math.max(0, st.openDay + FR_PARAMS.fileDays - frDay()) + ' 天，期间可以先谈不能签') + '</h4>' + franchiseGateHTML() + '</div>';
    var cands = st.candidates.filter(function (c) { return c.state !== '已签约' && c.state !== '已淘汰'; });
    html += '<div class="miniCard glass" style="margin-top:10px"><h4>有意向的加盟商</h4>' + (cands.length ? cands.map(function (c) {
      return '<div class="kvR"><span>' + c.name + ' · ' + c.city + c.zone + '</span><b>能投 ' + frMoney(c.funds) + ' · 做过 ' + c.exp + ' 分经验 · 本地熟 ' + c.local + ' 分 · 守规矩 ' + c.discipline + ' 分' + (c.checked ? ' · 已核验：' + c.checkNote : ' · 还没核验') + '</b></div>';
    }).join('') : '<p>这一期还没有人登记，先开一期招商看看。</p>') + '<button class="actBtn" id="frQuotaBtn">开一期招商（广州）</button></div>';
    var income = franchiseMonthlyIncome();
    html += '<div class="miniCard glass" style="margin-top:10px"><h4>加盟台账</h4>' +
      '<div class="kvR"><span>在营加盟店</span><b>' + franchiseStoreCount() + ' 家</b></div>' +
      st.stores.map(function (s) { return '<div class="kvR"><span>' + s.name + '（' + s.partnerName + '）</span><b>加盟店月报数 ' + frMoney(s.lastRev) + (s.inspectCount ? ' · 最近巡店均分 ' + s.inspectAvg : ' · 还没巡过店') + '</b></div>'; }).join('') +
      '<div class="kvR"><span>上月权利金与供货款实收</span><b>' + frMoney(income) + '</b></div>' +
      '<div class="kvR"><span>同商圈直营被分走的生意（估算）</span><b>' + frMoney(franchiseDiversionLoss()) + ' / 月</b></div></div>';
  }
  el.innerHTML = html;
  try {
    var ob = el.querySelector('#frOpenBtn'); if (ob) ob.addEventListener('click', function () { var r = franchiseOpen({}); if (!r.ok && typeof toastMsg === 'function') toastMsg(r.reason); franchiseCenterHome(el, B, d); });
    var qb = el.querySelector('#frQuotaBtn'); if (qb) qb.addEventListener('click', function () { var r = franchiseOpenQuota('广州', 3); if (!r.ok && typeof toastMsg === 'function') toastMsg(r.reason); franchiseCenterHome(el, B, d); });
  } catch (e) {}
}
FRANCHISE.centerHome = franchiseCenterHome;
