/* ================= 扩张计划 · 跨部门协作流程（与经营系统真实联动） ================= */
/* 资金与门店计数已迁入 GAME.state.money / GAME.state.stores（store.js 代理 GAME_CASH / GAME_LOAN / GAME_STORES / GAME_GZ_STORES） */
const PER_STORE = 116000; // 单店投资：装修 ¥86,000 + 设备首批 ¥30,000
const EXP_STAGES = [
  { dept: 'ceo', name: '扩张计划审批', sub: '批准年度扩张计划与投资额度', days: 1, gate: true, collab: '战略数据中心' },
  { dept: 'str', name: '市场可行性分析', sub: '先看这座城容得下多少店、同行挤不挤，值不值得进', days: 2, collab: '拓展建设中心' },
  { dept: 'exp', name: '选址与建设', sub: '挑铺子、跟房东谈租金，把店面装出来', days: 0, dyn: c => 3 + c * 0.2, collab: '法务合规中心' },
  { dept: 'fin', name: '投资预算审核', sub: '算清要投多少钱、多久能回本', days: 1.5, gate: true, collab: 'CEO 办公室' },
  { dept: 'scm', name: '供应能力确认', sub: '把原料、设备和配送都安排妥当', days: 2, collab: '运营管理中心' },
  { dept: 'hr', name: '招聘与培训', sub: '把店长、厨师、服务员招齐培训好', days: 0, dyn: c => 2 + c * 0.2, collab: '运营管理中心' },
  { dept: 'ops', name: '开业准备与验收', sub: '开业前逐项验收，交到店长手里', days: 2, collab: '质量安全中心' },
  { dept: 'qa', name: '食品安全检查', sub: '食品卫生 · 设备安全', days: 1, collab: '运营管理中心' },
];
const PLAN_CITIES = { '广州': ['科学城', '番禺大学城', '白云嘉禾', '海珠客村', '荔湾上下九', '天河员村', '黄埔大沙地', '越秀东山口', '海珠江南西', '番禺市桥', '白云同和', '增城新塘'], '深圳': ['海岸城', '福田中心', '南山科技园', '宝安中心', '龙岗大运', '罗湖东门'], '上海': ['陆家嘴', '静安寺', '五角场', '徐家汇', '虹桥', '闵行'], '北京': ['三里屯', '中关村', '望京', '西单', '朝阳大悦城', '通州'], '杭州': ['湖滨', '滨江', '西湖', '下沙'], '成都': ['太古里', '春熙路', '高新', '金牛'] };
const PLANS = [];
let planSeq = 0, lastPlanDay = null;
function stageFactor(deptId) {
  const d = deptById(deptId), x = deptX(d);
  const ratio = x.staffed / d.hc;
  const eff = (typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff;
  let f = (100 / eff) * (1 + (1 - ratio) * 1.5);
  if (deptId === 'scm' && typeof collabScore === 'function') f *= 1 + Math.max(0, 88 - collabScore('scm', 'ops')) / 100 * 0.3;
  return { f, eff, ratio };
}
function dispVal(v) { if (v !== 'LOAN') return v; var o = GAME.sel.op385Balance(); return o > 0 ? '贷款 ¥' + (GAME_LOAN / 10000).toFixed(0) + ' 万（含 3.85% 经营贷 ¥' + (o / 10000).toFixed(0) + ' 万）' : '贷款 ¥' + (GAME_LOAN / 10000).toFixed(0) + ' 万'; }
function gameDateStr() { const dt = gameDate(gDay); return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0') + '-' + String(dt.getDate()).padStart(2, '0'); }
function updateTopCounters() {
  $('#stCash').textContent = fmt(GAME_CASH);
  const sc = $('#stStoreCount'); if (sc) sc.textContent = GAME_STORES;
  /* v2.4 本市店数跟随当前城市：按城市从门店登记取真实店数（广州 8 家是旧口径
   * 2 家详细 + 6 家聚合；深圳 1 / 上海 2 / 北京 2 / 杭州 1 为详细档案现数；
   * 成都 0 家）；GAME.sel 未就绪时回退广州口径，不抛错。 */
  const ss = $('#stStoreSub'); if (ss) ss.textContent = '全国门店 · 本市 ' + ((typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.ourStoreCountByCity === 'function') ? GAME.sel.ourStoreCountByCity() : GAME_GZ_STORES) + ' 家';
}
/* 顶栏计数器订阅 GAME 事件：资金/门店变动后自动刷新，各模块不再手动调 updateTopCounters */
if (typeof GAME !== 'undefined' && GAME.on) { GAME.on('money', updateTopCounters); GAME.on('stores', updateTopCounters); }
/* 弹层（#sheetWrap.on）开着时，事件推送先不盖面板：顺延 15 秒再弹，最多顺延 4 次，
 * 弹层一直开着就跳过本次（不丢事件本身，只是不盖住正在看的面板；v1.5.2）。
 * twin.html 里的同名函数是本函数的拼接副本，随构建脚本同步；pushEvent 无 sandbox
 * 源码，见 team-prep/v152/splice-notes.md，由集成组在 twin.html / mobile-sections.js 里加同款判断。 */
var __toastDeferTimer = null, __toastDeferCount = 0;
function firePlanToast(icn, tx, sub) {
  try {
    if (typeof document !== 'undefined' && document.querySelector) {
      var _sw = document.querySelector('#sheetWrap');
      if (_sw && _sw.classList && _sw.classList.contains('on')) {
        if (__toastDeferCount < 4) { __toastDeferCount++; var _a = [icn, tx, sub]; clearTimeout(__toastDeferTimer); __toastDeferTimer = setTimeout(function () { firePlanToast(_a[0], _a[1], _a[2]); }, 15000); return; }
        __toastDeferCount = 0; return;
      }
      __toastDeferCount = 0;
    }
  } catch (e) {}
  $('#toastIc').textContent = icn; $('#toastTx').textContent = tx; $('#toastSub').textContent = sub;
  $('#toast').classList.add('on'); clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, 7000);
}
function createPlan(city, count, brandId) {
  count = Math.max(1, Math.min(20, +count || 1));
  /* 城市扩张节奏（v2.32）：暂停的城不立新计划；加速档单店多花 15% 赶工钱，
   * 选址建设与招聘培训两站快 25%。档位在立项时定格进计划，中途改档只影响
   * 之后的计划（暂停除外：暂停立刻冻住在跑的计划，见 advancePlan）。 */
  const pace = (typeof cityPace === 'function') ? cityPace(city) : 'steady';
  if (pace === 'paused') { firePlanToast('⏸', city + '先停一停', '这座城现在定的是暂停扩张，想再开店先把节奏改回来'); return null; }
  const perStore = pace === 'fast' ? Math.round(PER_STORE * CITY_ENTRY_PARAMS.fastCostMul) : PER_STORE;
  const cost = count * perStore;
  const stages = EXP_STAGES.map(s => {
    const base = s.dyn ? s.dyn(count) : s.days;
    const fc = stageFactor(s.dept);
    const paceMul = (pace === 'fast' && s.dyn) ? CITY_ENTRY_PARAMS.fastDaysMul : 1;
    return { ...s, base, effDays: Math.max(0.5, +(base * fc.f * paceMul).toFixed(1)), factor: fc, status: 'wait', remain: 0, note: '' };
  });
  const firstArea = (typeof cityPreferredArea === 'function') ? cityPreferredArea(city) : null;
  /* v3.13：批量计划与一家一家筹开不许同城同商圈双开。立项前
   * 按拟用编号预演落点商圈，撞上已筹开/已开的筹开项目就整笔
   * 不立（不占编号、不花钱），换个时点或先把那家了结再说。 */
  const prepConflict = _expPrepBlockingProjects().find(pr =>
    pr.city === city && planAreas({ id: planSeq + 1, city, count, firstArea: firstArea || null }).indexOf(pr.area) >= 0);
  if (prepConflict) {
    firePlanToast('🏪', city + '·' + prepConflict.area + '已经在筹开了',
      '这批计划有一家会落在同一商圈，两条路开同一家店会重名重账，先把筹开那家开出来或放下再立项');
    return null;
  }
  const p = { id: ++planSeq, city, count, cost, perStore, pace, firstArea: firstArea || null, status: 'active', cur: 0, stages, createdDay: gDay, spent: 0, brandId: brandId || 'main' };
  PLANS.unshift(p);
  try { if (typeof histRecord === 'function') histRecord('扩张', city + '新开 ' + count + ' 家直营店立项', '总投资 ¥' + cost.toLocaleString() + '，预计 ' + p.stages.reduce((n, s) => n + s.effDays, 0).toFixed(1) + ' 天走完开业流程', cost); } catch (e) {}
  const region = checkPlanRegion(p);
  enterStage(p, 0);
  firePlanToast('📋', '扩张计划已立项：' + city + ' ' + count + ' 家直营店', '总投资 ' + fmt(cost) + ' · 预计 ' + p.stages.reduce((n, s) => n + s.effDays, 0).toFixed(1) + ' 天 · 首站 CEO 办公室审批' + (region.length ? ' · 有 ' + region.length + ' 处撞上加盟商保护范围，开业前先协商' : ''));
  return p;
}

/* 直营新店也要过加盟区域保护：立项先查、开业再查。商圈名归到所在区，
 * 与加盟合同的保护范围同口径；协商没完不开业，协商定下不开的那家不再开。 */
function planAreas(p) {
  const areas = PLAN_CITIES[p.city] || [];
  const rotated = Array.from({ length: p.count }, (_, i) => areas[(p.id * 3 + i) % areas.length]);
  /* 首店位置是选址评估后定下的（v2.32）：第一家落在定好的商圈，其余照旧轮换且不与首店重名 */
  if (p.firstArea && areas.indexOf(p.firstArea) >= 0 && rotated.length) {
    const rest = rotated.filter(a => a !== p.firstArea);
    let j = 0;
    while (rest.length < p.count - 1) { const a = areas[(p.id * 3 + p.count + j) % areas.length]; j++; if (a !== p.firstArea && rest.indexOf(a) < 0) rest.push(a); if (j > areas.length * 2) break; }
    return [p.firstArea].concat(rest.slice(0, p.count - 1));
  }
  return rotated;
}
function planZone(area) {
  const zones = ['天河', '海珠', '越秀', '番禺', '白云', '黄埔', '荔湾', '增城'];
  if (area === '科学城') return '黄埔';
  const z = zones.find(x => String(area || '').indexOf(x) === 0);
  return z || area || '';
}
function planStoreName(p, i, area) { return '直营计划' + p.id + '·' + p.city + area + '店'; }
function checkPlanRegion(p) {
  const out = [];
  try {
    const fr = (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.franchise) ? GAME.mut.franchise : null;
    if (!fr || typeof fr.checkRegionConflict !== 'function') return out;
    const refusedNames = new Set((typeof fr.regionConflicts === 'function' ? fr.regionConflicts(false) : [])
      .filter(c => c.state === '已拒绝开店').map(c => c.incomingName));
    planAreas(p).forEach((area, i) => {
      if (refusedNames.has(planStoreName(p, i, area))) return;
      const r = fr.checkRegionConflict({ kind: '直营', city: p.city, zone: planZone(area), name: planStoreName(p, i, area) });
      if (r && r.conflicts) out.push(...r.conflicts.filter(c => c.state === '待协商'));
    });
  } catch (e) {}
  return out;
}
function planRegionState(p) {
  const pending = [], refused = new Set();
  try {
    const fr = (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.franchise) ? GAME.mut.franchise : null;
    if (!fr || typeof fr.regionConflicts !== 'function') return { pending, refused };
    const names = planAreas(p).map((area, i) => planStoreName(p, i, area));
    fr.regionConflicts(false).forEach(c => {
      const idx = names.indexOf(c.incomingName);
      if (idx < 0) return;
      if (c.state === '待协商') pending.push(c);
      if (c.state === '已拒绝开店') refused.add(idx);
    });
  } catch (e) {}
  return { pending, refused };
}
function enterStage(p, i) {
  const s = p.stages[i];
  if (i === 3 && GAME_CASH < p.cost) { s.status = 'blocked'; s.note = '现金不足：可用 ' + fmt(GAME_CASH) + '，需 ' + fmt(p.cost) + '，请贷款或缩减规模'; return; }
  if (s.gate) { s.status = 'gate'; s.note = '等待审批'; return; }
  s.status = 'active'; s.remain = s.effDays; s.note = '';
}
function advancePlan(p, days) {
  /* 这座城定了暂停：在跑的计划也先停住，改回稳扎或加速再继续（v2.32） */
  if (typeof cityPace === 'function' && cityPace(p.city) === 'paused') return false;
  let changed = false;
  while (days > 0 && p.status === 'active') {
    const s = p.stages[p.cur];
    if (!s) break;
    if (s.status === 'gate' || s.status === 'blocked') break;
    if (s.status === 'wait') { enterStage(p, p.cur); changed = true; continue; }
    const use = Math.min(s.remain, days);
    s.remain = +(s.remain - use).toFixed(2); days = +(days - use).toFixed(2); changed = true;
    if (s.remain <= 0) {
      s.status = 'done'; s.note = '已完成';
      firePlanToast('✔', '「' + s.name + '」完成 · ' + p.city + ' ' + p.count + ' 家计划', deptById(s.dept).name + '已交付 · 下一站：' + (p.stages[p.cur + 1] ? p.stages[p.cur + 1].name : '正式营业'));
      p.cur++;
      if (p.cur >= p.stages.length) { completePlan(p); break; }
      enterStage(p, p.cur);
    }
  }
  return changed;
}
/* v2.65 大事拦截接线：扩张计划走到投资预算审核站要真划款，
 * 总投资满 ¥500,000 是大额投资；退居二线时不由接班人代行，
 * 须创始人亲手拍板（判定口 GAME.sel.fdrBackstageMajorGate，
 * 只读）。首次批准整笔拦下、零副作用（不划款、计划停在这一
 * 站），返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再批才放行。没退居二线、没到那
 * 条线、判定口未拼入，一律照旧。 */
function _expandFounderGate(amountYuan, opts) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = 'invest';
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + '这笔投资' + '先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
    return null;
  }
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (!fn) return null;
  var g = null;
  try { g = fn(_kind, _amt, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: _kind,
      amountYuan: _amt,
      reason: '老板那边还没核对清楚，' + '这笔投资' + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '这笔大额投资须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
function approvePlanStage(p, opts) {
  opts = opts || {};
  const s = p.stages[p.cur];
  if (!s || s.status !== 'gate') return { ok: false, reason: '这一站眼下不用审批' };
  if (typeof cityPace === 'function' && cityPace(p.city) === 'paused') { toastMsg(p.city + '现在是暂停扩张，先把节奏改回来再批。'); return { ok: false, reason: p.city + '现在是暂停扩张' }; }
  if (p.cur === 3) {
    const _fg = _expandFounderGate(p.cost, opts);
    if (_fg) { toastMsg('⚠ ' + _fg.reason); return _fg; }
    if (!GAME.mut.money.spend(p.cost, '扩张计划预算')) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); toastMsg('现金不足，无法支付预算。'); return { ok: false, reason: '现金不足，无法支付预算' }; }
    /* 钱真付了、事办成了：过门那笔账落定，事后撤不回（v2.77） */
    if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
    p.spent = p.cost;
  }
  s.status = 'done'; s.note = '已审批通过';
  firePlanToast('✔', '「' + s.name + '」审批通过', p.city + ' ' + p.count + ' 家计划继续推进');
  p.cur++;
  if (p.cur >= p.stages.length) { completePlan(p); return { ok: true }; }
  enterStage(p, p.cur);
  refreshPlansUI();
  return { ok: true };
}
/* 新店业态轮换：与 8 家明细店的业态一致；面积按业态在已批准区间内确定性取值（基准 ±10 浮动，钳制在区间内） */
const STORE_KINDS = ['粉面', '快餐', '米线', '茶饮', '烧烤', '面馆', '烘焙', '酒馆'];
const KIND_AREA_RANGE = { '粉面': [80, 150], '快餐': [150, 250], '米线': [80, 150], '茶饮': [40, 80], '烧烤': [200, 350], '面馆': [80, 150], '烘焙': [80, 200], '酒馆': [200, 350] };
const KIND_AREA_BASE = { '粉面': 120, '快餐': 210, '米线': 130, '茶饮': 60, '烧烤': 300, '面馆': 110, '烘焙': 120, '酒馆': 260 };
function kindArea(kind, idx) { const r = KIND_AREA_RANGE[kind]; const v = KIND_AREA_BASE[kind] + ((idx * 11) % 21) - 10; return Math.max(r[0], Math.min(r[1], v)); }
/* 城市中心坐标：扩张新店按所在城市落点（地标点近似，±1km）；抖动 ±0.04°（约 4km），同城多家店不重叠；未知城市直接抛错，禁止悄悄回退广州。
 * 中心点唯一事实源是 geobase.js 的 GEOBASE 校准表（本表为 [lat, lng]，经 cityCenterLatLng 派生）；
 * GEOBASE 不在场时用与校准表逐字一致的 [lat, lng] 字面量兜底。
 * 注意：存量已开店坐标不迁移，新口径只影响今后新开的店。 */
const CITY_CENTER_FALLBACK = { '广州': [23.133, 113.330], '深圳': [22.543, 114.057], '上海': [31.230, 121.472], '北京': [39.904, 116.407], '杭州': [30.274, 120.155], '成都': [30.660, 104.066] };
const CITY_CENTER = {};
for (const _ccCity of Object.keys(CITY_CENTER_FALLBACK)) {
  const _ccFromBase = (typeof GEOBASE !== 'undefined' && GEOBASE && typeof GEOBASE.cityCenterLatLng === 'function') ? GEOBASE.cityCenterLatLng(_ccCity) : null;
  CITY_CENTER[_ccCity] = _ccFromBase || CITY_CENTER_FALLBACK[_ccCity];
}
function cityCoord(city, seed) { const c = CITY_CENTER[city]; if (!c) throw new Error('未知城市坐标：' + city); const jLa = (((seed * 37) % 81) - 40) / 1000, jLn = (((seed * 53) % 81) - 40) / 1000; return [+(c[0] + jLa).toFixed(4), +(c[1] + jLn).toFixed(4)]; }
function completePlan(p) {
  checkPlanRegion(p);
  const region = planRegionState(p);
  if (region.pending.length) {
    p.status = 'active'; p.cur = p.stages.length - 1;
    const last = p.stages[p.cur];
    last.status = 'gate'; last.note = '有 ' + region.pending.length + ' 处加盟区域保护还没协商完，先到加盟事业里谈妥再开业';
    firePlanToast('⚠', p.city + '新店先缓一缓', last.note);
    refreshPlansUI();
    return false;
  }
  if (region.refused.size >= p.count) {
    p.status = 'cancelled'; p.doneDay = gDay;
    firePlanToast('📋', p.city + '直营计划已取消', '协商定下这些位置不开，计划就此了结');
    refreshPlansUI();
    return false;
  }
  p.status = 'done'; p.doneDay = gDay;
  const areas = PLAN_CITIES[p.city];
  if (!areas) throw new Error('未知城市商圈：' + p.city); /* 未知城市直接抛错，禁止悄悄回退广州（与 cityCoord 同口径） */
  const mgrPool = ['赵明轩', '何丽娜', '马俊杰', '朱晓燕', '胡文斌', '郭雪梅', '林志鹏', '罗美玲'];
  const newStores = [];
  const chosenAreas = planAreas(p);
  const prepAreas = new Set(_expPrepBlockingProjects()
    .filter(pr => pr.city === p.city).map(pr => pr.area));
  let prepSkipped = 0;
  for (let i = 0; i < p.count; i++) {
    if (region.refused.has(i)) continue;
    const area = chosenAreas[i];
    /* 立项后状态变了也兜底：同商圈已有筹开项目/筹开开出的店，
     * 这家不再重复开。 */
    if (prepAreas.has(area)) { prepSkipped++; continue; }
    const kind = STORE_KINDS[(p.id * 3 + i) % STORE_KINDS.length];
    const coord = cityCoord(p.city, p.id * 3 + i);
    const _pb = (p.brandId && p.brandId !== 'main' && typeof GAME !== 'undefined' && GAME.sel && GAME.sel.brandById) ? GAME.sel.brandById(p.brandId) : null;
    const base = { id: 1000 + p.id * 20 + i, name: (_pb ? _pb.name : (typeof BRAND !== 'undefined' ? BRAND : '行无疆')) + '·' + area + '店', city: p.city, zone: area, kind: kind, brandId: p.brandId || 'main', revenue: 5200 + ((p.id * 7 + i * 13) % 2600), profit: 520 + ((i * 37) % 420), rating: 4.3, staff: 12, status: '营业中', lat: coord[0], lng: coord[1] };
    newStores.push({ ...base, mgr: mgrPool[i % mgrPool.length], area: kindArea(kind, p.id * 3 + i), seats: 40 + (i * 13) % 50, open: gameDateStr(), lease: '2030 年后', health: 88, cert: '齐全' });
  }
  GAME.mut.stores.addMany(newStores); /* 单张门店表：MOCK.stores 与 BIZ.storesX 同为 GAME.state.stores.list，只写一次 */
  /* v2.8：开业当天即补种新店口碑（稿 §4.3 同口径，见 customer/customers.js
   * custSeedNewStores）：此前要等次日界才补种，首日口碑按公式现算；
   * customers.js 未加载时 typeof 守卫静默跳过，次日界仍会补种。 */
  try { if (typeof custSeedNewStores === 'function') custSeedNewStores(); } catch (e) {}
  if (!newStores.length) p.status = 'cancelled';
  firePlanToast('🏪', p.city + ' ' + newStores.length + ' 家新店正式营业！', '已经开门迎客，开始有订单、营收与利润 · 全国门店 ' + GAME_STORES + ' 家' + (region.refused.size ? ' · 另有 ' + region.refused.size + ' 家按区域保护协商不开' : '') + (prepSkipped ? ' · 另有 ' + prepSkipped + ' 家同商圈已在筹开，不重复开' : ''));
  refreshPlansUI();
}
function ffDays(n) {
  gDay += n; lastPlanDay = gDay + gMin / 1440; renderClock();
  /* 计划快进不走 SIM 日边界，这里直接计经营贷利息；按 lastInterestDay 去重，与 SIM 边界不重复计 */
  if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.accrueOp385Interest === 'function') GAME.mut.money.accrueOp385Interest();
  if (window.CITYREAL) CITYREAL.syncClock(gDay, gMin / 60);
  PLANS.forEach(p => { if (p.status === 'active') advancePlan(p, n); });
  refreshPlansUI();
}
function refreshPlansUI() { if (document.getElementById('planList')) renderPlanList(); }
function planStageNode(s, i, cur) {
  const st = s.status;
  const pill = st === 'done' ? '<span class="pill">已完成</span>' : st === 'active' ? '<span class="pill mid">进行中 · 剩 ' + s.remain + ' 天</span>' : st === 'gate' ? '<span class="pill warn">待审批</span>' : st === 'blocked' ? '<span class="pill warn">阻塞</span>' : '<span class="pill" style="opacity:.55">待开始</span>';
  return '<div class="pipeNode' + (st === 'active' ? ' on' : st === 'done' ? ' done' : '') + '"><div class="pnIc" style="color:var(--gold2)">' + ic(DICON[s.dept] || 'building', 16) + '</div><div class="pnN">' + s.name + '</div><div class="pnD">' + deptById(s.dept).name.replace('管理中心', '中心') + ' · ' + s.effDays + ' 天</div>' + pill + (s.note && st !== 'done' ? '<div class="pnNote">' + s.note + '</div>' : '') + '</div>';
}
function renderPlanList() {
  const host = $('#planList'); if (!host) return;
  const opBal = GAME.sel.op385Balance();
  const repayBtn = opBal > 0 ? '<button class="actBtn" data-act="repayOp385">还经营贷 ' + fmt(opBal) + '</button>' : '';
  if (!PLANS.length) {
    host.innerHTML = '<div style="font-size:12.5px;color:var(--mut);font-weight:700;padding:6px 2px">暂无扩张计划 · 上方新建一个，看看 8 个部门如何接力把一家店开出来。</div>' +
      (opBal > 0 ? '<div class="miniCard glass" style="margin-bottom:12px;display:flex;gap:10px;align-items:center;flex-wrap:wrap"><span style="font-size:12.5px;color:var(--mut);font-weight:700">经营贷还剩 ' + fmt(opBal) + ' · 每天利息 ' + fmt(GAME.sel.op385DailyInterest()) + '</span>' + repayBtn + '</div>' : '');
    return;
  }
  host.innerHTML = PLANS.map(p => {
    const done = p.status === 'done', cancelled = p.status === 'cancelled';
    const cur = p.stages[p.cur];
    const bott = [...p.stages].sort((a, b) => b.effDays - a.effDays).slice(0, 3);
    const totalDays = p.stages.reduce((n, s) => n + s.effDays, 0).toFixed(1);
    let act = '';
    if (p.status === 'active' && cur) {
      if (cur.status === 'gate') act = '<button class="actBtn" data-act="approve" data-p="' + p.id + '">批准「' + cur.name + '」</button>' + (p.cur < 3 ? '<button class="actBtn red" data-act="cancel" data-p="' + p.id + '">取消计划</button>' : '');
      else if (cur.status === 'blocked') act = '<button class="actBtn" data-act="loan" data-p="' + p.id + '">申请经营贷款（缺口 ' + fmt(p.cost - GAME_CASH) + ' · 利率 3.85%）</button><button class="actBtn" data-act="reduce" data-p="' + p.id + '">缩减规模至现金可承受</button>';
      else if (cur.status === 'active') act = '<button class="actBtn" data-act="overtime" data-p="' + p.id + '">加班赶工（¥8,000 · 剩余时间减半）</button>';
      act += '<button class="actBtn blue" data-act="ff1" data-p="' + p.id + '">快进 1 天</button><button class="actBtn blue" data-act="ff3" data-p="' + p.id + '">快进 3 天</button>';
    }
    if (opBal > 0) act += repayBtn;
    return '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="font-size:15px;font-weight:900;color:#FFF3D6">' + p.city + ' · ' + p.count + ' 家直营店</div><div style="font-size:12px;color:var(--mut);font-weight:700">总投资 ' + fmt(p.cost) + ' · 预计 ' + totalDays + ' 天 · 立项 ' + fmtDate(p.createdDay) + '</div><div style="margin-left:auto">' + (done ? '<span class="pill">已营业 · ' + fmtDate(p.doneDay) + '开业</span>' : cancelled ? '<span class="pill warn">已取消</span>' : '<span class="pill mid">进行中 · 当前：' + (cur ? cur.name : '') + '</span>') + '</div></div>' +
      '<div class="pipeChain">' + p.stages.map((s, i) => planStageNode(s, i, p.cur)).join('<div class="pipeArr">→</div>') + '</div>' +
      '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">' + act + '</div>' +
      (p.status === 'active' ? '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">瓶颈分析（耗时最长的三个环节）: ' + bott.map(s => s.name + ' ' + s.effDays + ' 天（' + deptById(s.dept).name.replace('管理中心', '中心') + '效率 ' + s.factor.eff + ' · 在岗率 ' + Math.round(s.factor.ratio * 100) + '%）').join('；') + '</div>' : '') +
      (done ? '<div style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px">✔ 已正式营业 · ' + p.count + ' 家门店已经开门迎客，开始有订单、营收、成本与利润；员工绩效已纳入考核。</div>' : '') + '</div>';
  }).join('');
}
function renderPipelineTab(B) {
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>新建门店计划 · 跨部门协作流程</h4><div class="formGrid"><div><label>城市</label><select id="npCity"><option>广州</option><option>深圳</option><option>上海</option><option>北京</option><option>杭州</option><option>成都</option></select></div><div><label>新建门店数</label><input id="npCount" type="number" value="10" min="1" max="20"></div><div><label>单店投资</label><input value="¥116,000（装修 8.6 万 + 设备 3 万）" disabled></div><div><label>总投资 / 预计周期</label><input id="npSum" value="" disabled></div></div>' +
    '<div style="display:flex;gap:10px;align-items:center"><button class="actBtn" id="npGo">立项启动</button><span style="font-size:12px;color:var(--mut);font-weight:700">从立项到开业要走好几站：先过你这一关，再看市场、挑铺子、审预算、备供应、招人培训，验收合格、安全检查过关，才能正式开门。部门效率、在岗率、现金都会影响进度。</span></div><div id="npMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div>' +
    '<div id="planList"></div><div id="expPrepHost"></div>' + renderCityEntryCard() +
    (typeof renderPropertyPortfolioCard === 'function' ? renderPropertyPortfolioCard() : '') +
    '<div class="miniCard glass"><h4>在建项目（既有）</h4><div class="kanban" style="grid-template-columns:repeat(5,1fr)">' + Object.entries(BIZ.pipe).map(([stage, list]) => '<div class="kbCol glass"><h5>' + stage + '<span>' + list.length + '</span></h5>' + list.map(c => '<div class="kbCard">' + c[0] + '<br><small>' + c[1] + '</small></div>').join('') + '</div>').join('') + '</div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">全周期平均 74 天：选址 12 天 → 签约 15 天 → 装修 32 天 → 招聘培训 10 天 → 筹备 5 天。</div></div>';
  const upd = () => { const n = Math.max(1, Math.min(20, +$('#npCount').value || 1)); const pace = cityPace($('#npCity').value); const per = pace === 'fast' ? Math.round(PER_STORE * CITY_ENTRY_PARAMS.fastCostMul) : PER_STORE; const cost = n * per; let days = 0; EXP_STAGES.forEach(s => { const base = s.dyn ? s.dyn(n) : s.days; days += Math.max(0.5, base * stageFactor(s.dept).f * ((pace === 'fast' && s.dyn) ? CITY_ENTRY_PARAMS.fastDaysMul : 1)); }); $('#npSum').value = pace === 'paused' ? '这座城暂停扩张中' : fmt(cost) + ' · 约 ' + days.toFixed(1) + ' 天' + (pace === 'fast' ? '（加速赶工）' : ''); };
  ['npCity', 'npCount'].forEach(id => $('#' + id).addEventListener('input', upd)); upd();
  $('#npGo').addEventListener('click', () => { const p = createPlan($('#npCity').value, $('#npCount').value); $('#npMsg').textContent = p ? '✔ 计划已立项：' + p.city + ' ' + p.count + ' 家 · 总投资 ' + fmt(p.cost) + '，首站 CEO 办公室审批。' : '这座城现在是暂停扩张，先在下面把节奏改回来。'; renderPlanList(); });
  renderPlanList();
  expPrepMount(document.getElementById('expPrepHost'));
}
/* 扩张贷款按钮走公司经营贷 op385：缺口向上取整到万，借多少到手多少（不扣手续费），
 * 唯一记账入口是 GAME.mut.money.borrowOp385（只在那里产生台账记录）。 */
function takeOp385Loan(p) {
  const short = p.cost - GAME_CASH; const borrow = Math.ceil(short / 10000) * 10000;
  if (borrow <= 0) return 0;
  GAME.mut.money.borrowOp385(borrow);
  p.stages[p.cur].status = 'gate'; p.stages[p.cur].note = '贷款已到账 · 等待审批';
  firePlanToast('💰', '经营贷款已获批 ' + fmt(borrow), '利率 3.85% · 贷款余额 ' + fmt(GAME_LOAN) + ' · 预算审核可继续'); refreshPlansUI();
  return borrow;
}
/* 还经营贷：一次还清台账余额（现金不够时先还现金够的部分）；还清一笔则其利息停计。
 * 走 GAME.mut.money.repay，还款先抵 op385 台账，现金与债务总额只动一次。 */
function repayOp385Loan() {
  const bal = GAME.sel.op385Balance();
  if (bal <= 0) { toastMsg('目前没有经营贷要还。'); return 0; }
  const paid = GAME.mut.money.repay(bal);
  if (paid <= 0) { toastMsg('现金不足，先等门店回款再还经营贷。'); return 0; }
  const left = GAME.sel.op385Balance();
  firePlanToast('💰', '已还经营贷 ' + fmt(paid), left > 0 ? '还剩 ' + fmt(left) + ' · 每天利息 ' + fmt(GAME.sel.op385DailyInterest()) : '经营贷已还清 · 不再计利息');
  refreshPlansUI();
  return paid;
}
document.addEventListener('click', e => {
  const b = e.target.closest('[data-act]'); if (!b) return;
  const act = b.dataset.act;
  if (act === 'repayOp385') { repayOp385Loan(); return; } // 还款不属于某个计划，先处理，不查计划
  const p = PLANS.find(x => x.id === +b.dataset.p); if (!p) return;
  if (act === 'approve') {
    /* v2.65：退居二线时大额投资先拦下请老板确认，亲手点确认才划款 */
    let r = approvePlanStage(p);
    if (r && !r.ok && r.needFounderConfirm) {
      let yes = false;
      try { yes = typeof window !== 'undefined' && window && typeof window.confirm === 'function'
        ? !!window.confirm(r.reason + '\n\n你确认亲手拍板批这笔投资吗？') : false; } catch (e) {}
      if (yes) approvePlanStage(p, { founderConfirmed: true });
    }
  }
  else if (act === 'cancel') { p.status = 'cancelled'; firePlanToast('✘', '扩张计划已取消', p.city + ' ' + p.count + ' 家 · 未产生费用'); refreshPlansUI(); }
  else if (act === 'loan') { takeOp385Loan(p); }
  else if (act === 'reduce') {
    const per = p.perStore || PER_STORE;
    const n = Math.max(1, Math.floor(GAME_CASH / per));
    p.count = n; p.cost = n * per;
    p.stages.forEach(s => { const base = s.dyn ? s.dyn(n) : s.days; s.effDays = Math.max(0.5, +(base * s.factor.f).toFixed(1)); if (s.status === 'active') s.remain = s.effDays; });
    p.stages[p.cur].status = 'gate'; p.stages[p.cur].note = '已缩减至 ' + n + ' 家 · 等待审批';
    firePlanToast('✂', '计划已缩减至 ' + n + ' 家', '总投资 ' + fmt(p.cost) + ' · 现金可承受'); refreshPlansUI();
  }
  else if (act === 'overtime') {
    if (!GAME.mut.money.spend(8000, '加班费')) { toastMsg('现金不足，无法安排加班。'); return; }
    const s = p.stages[p.cur]; s.remain = Math.max(0.1, +(s.remain * 0.5).toFixed(1));
    firePlanToast('⚡', '「' + s.name + '」加班赶工中', '剩余 ' + s.remain + ' 天 · 已支付加班费 ¥8,000'); refreshPlansUI();
  }
  else if (act === 'ff1') ffDays(1);
  else if (act === 'ff3') ffDays(3);
});

/* ================= 城市进入策略（v2.32 扩张深水区） =================
 * 进一座城之前先调研、首店先评估选址、每座城定扩张节奏、站不住整城撤出。
 * 状态挂 GAME.state.stores.cityEntry：存档整体克隆 GAME.state 时自动进
 * twin_save_v1，恢复时 stores 整体覆盖（含新键），format 仍为 1；旧档没有
 * 这个键，cityEntryState() 懒种子补齐，不丢档。
 * 城市数字只读 citystats.js 的 cityEntryFacts（已核实口径）；查不到的城
 * （上海 / 北京 / 杭州）与查不到的项（深圳 / 成都餐饮规模）一律 null，
 * 界面写「暂无」，不编造。租金按自家门店现行口径 ¥120/㎡/月（与 sim 日
 * 租金、brands 月租同数），不是各城市场租金。 */
const CITY_ENTRY_PARAMS = {
  researchCost: 25000,     // 一趟调研：派人跑城、买数据、请当地同行吃饭
  researchDays: 5,         // 调研队在外天数；第 2 天先回人口与规模，第 4 天回租金与竞争
  researchFreshDays: 180,  // 报告半年后过期，选址评估要重新调研
  researchRedoDays: 90,    // 报告做完 90 天内不重复派队（撤出后重进除外）
  fastCostMul: 1.15,       // 加速档单店投资 ×1.15（赶工溢价，预算审核真扣）
  fastDaysMul: 0.75,       // 加速档选址建设 / 招聘培训两站天数 ×0.75
  rentPerSqm: 120,         // 月租口径 ¥/㎡（sim RENT_PER_SQM / brands rentPerSqm 同数）
  severWage: 4800,         // 员工安置金基数 元/人（与关差店回炉、收购遣散同口径）
  penaltyMonths: 2,        // 提前解约违约金 = 月租 × 2 个月，押金不退（同关店口径）
  recoveryBase: 12000,     // 设备回收基数（设备首批 ¥30,000 的四成，按店龄折）
  aggStaff: 12,            // 广州聚合店员工数（新店编制 12 人口径）
  aggArea: 120,            // 聚合店面积口径 ㎡（无明细时的租金基数，同 brands 兜底）
  repHit: 3,               // 整城撤出后其余门店口碑各扣 3 分（客人会念叨）
  ratingHit: 0.1,          // 其余门店评分各降 0.1，下限 3.0
};
const CITY_PACE_LABEL = { steady: '稳扎', fast: '加速', paused: '暂停' };

function cityEntryState() {
  const stores = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.stores : null;
  if (!stores) return { seq: 0, cities: {}, log: [] };
  let st = stores.cityEntry;
  if (!st || typeof st !== 'object' || Array.isArray(st)) st = stores.cityEntry = { seq: 0, cities: {}, log: [] };
  if (!st.cities || typeof st.cities !== 'object') st.cities = {};
  if (!Array.isArray(st.log)) st.log = [];
  if (typeof st.seq !== 'number') st.seq = 0;
  return st;
}
function cityEntryOf(city) {
  const st = cityEntryState();
  let c = st.cities[city];
  if (!c || typeof c !== 'object') c = st.cities[city] = { pace: 'steady', research: null, preferredArea: null, siteEvals: [], exitedDay: null };
  if (!CITY_PACE_LABEL[c.pace]) c.pace = 'steady';
  if (!Array.isArray(c.siteEvals)) c.siteEvals = [];
  return c;
}
function cityPace(city) { return PLAN_CITIES[city] ? cityEntryOf(city).pace : 'steady'; }
function cityPreferredArea(city) { return PLAN_CITIES[city] ? (cityEntryOf(city).preferredArea || null) : null; }
function cityEntryLog(city, text) {
  const st = cityEntryState();
  st.log.unshift({ id: ++st.seq, day: gDay, city, text });
  if (st.log.length > 40) st.log.length = 40;
}
function cityEntryFeed(text) { try { if (typeof feedAdd === 'function') feedAdd('拓展建设中心', '拓展总监', text, '经营'); } catch (e) {} }
function cityOurStoreCount(city) {
  try { if (GAME.sel && typeof GAME.sel.ourStoreCountByCity === 'function') return GAME.sel.ourStoreCountByCity(city); } catch (e) {}
  return (GAME.state.stores.list || []).filter(s => s && s.city === city).length;
}
function cityFactsOf(city) {
  if (typeof cityEntryFacts === 'function') return cityEntryFacts(city);
  return { city, hasReal: false, population: null, gdp: null, gdpPerCapita: null, retailSales: null, cateringTurnover: null, cateringStores: null, cateringPerCapita: null, compPer10k: null, districts: [] };
}

/* ---- 新城市调研：花钱派队，报告分三段回来 ---- */
function cityResearchStatus(city) {
  const c = cityEntryOf(city), r = c.research;
  if (!r) return { state: 'none', city };
  const elapsed = gDay - r.startedDay;
  if (elapsed >= CITY_ENTRY_PARAMS.researchDays) return { state: 'done', city, research: r, elapsed, stale: elapsed > CITY_ENTRY_PARAMS.researchFreshDays };
  return { state: 'running', city, research: r, elapsed, remainDays: CITY_ENTRY_PARAMS.researchDays - elapsed };
}
function startCityResearch(city) {
  if (!_planCityOk(city)) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
  const c = cityEntryOf(city);
  const cur = cityResearchStatus(city);
  const reentry = c.exitedDay != null && (!c.research || c.research.startedDay <= c.exitedDay);
  if (cur.state === 'running') return { ok: false, reason: city + '的调研队还在外头，第 ' + (cur.elapsed + 1) + ' 天了，再等 ' + cur.remainDays + ' 天报告就齐了。' };
  if (cur.state === 'done' && !reentry && cur.elapsed <= CITY_ENTRY_PARAMS.researchRedoDays) return { ok: false, reason: city + '的报告才做完 ' + cur.elapsed + ' 天，先按这份报告走，过一阵子再复核。' };
  if (!GAME.mut.money.spend(CITY_ENTRY_PARAMS.researchCost, city + '入城调研')) return { ok: false, reason: '现金不够派调研队去' + city + '（要 ' + fmt(CITY_ENTRY_PARAMS.researchCost) + '）。' };
  c.research = { startedDay: gDay, dueDay: gDay + CITY_ENTRY_PARAMS.researchDays, cost: CITY_ENTRY_PARAMS.researchCost, notified: false };
  cityEntryLog(city, '派调研队去' + city + '摸底，花了 ' + fmt(CITY_ENTRY_PARAMS.researchCost) + '，' + CITY_ENTRY_PARAMS.researchDays + ' 天后报告齐全。');
  cityEntryFeed('调研队出发去' + city + '了，先看人多不多、餐饮盘子大不大，再看租金和对手。');
  firePlanToast('🧭', '调研队出发去' + city, '花了 ' + fmt(CITY_ENTRY_PARAMS.researchCost) + ' · 报告分段回来，' + CITY_ENTRY_PARAMS.researchDays + ' 天齐全');
  refreshPlansUI();
  return { ok: true, city, cost: CITY_ENTRY_PARAMS.researchCost, dueDay: c.research.dueDay };
}
/* 报告：没回来的段落 revealed=false、数字不给；查不到的数字为 null 写暂无 */
function cityResearchReport(city) {
  const c = cityEntryOf(city), r = c.research, f = cityFactsOf(city);
  const elapsed = r ? gDay - r.startedDay : -1;
  const seg1 = !!r && elapsed >= 2;   // 人口与城市规模
  const seg2 = !!r && elapsed >= 4;   // 餐饮盘子、竞争、租金
  const done = !!r && elapsed >= CITY_ENTRY_PARAMS.researchDays;
  const rent120 = CITY_ENTRY_PARAMS.aggArea * CITY_ENTRY_PARAMS.rentPerSqm;
  let conclusion = null;
  if (done) {
    const ours = cityOurStoreCount(city);
    const bits = [];
    if (!f.hasReal) bits.push(city + '的公开数字我们手里暂无，这趟主要看商圈和铺位，首店更要小步试水');
    else {
      if (f.cateringPerCapita) bits.push('当地人一年在外头吃掉约 ' + fmt(f.cateringPerCapita) + '，盘子不小');
      if (f.compPer10k != null) bits.push(f.compPer10k >= 80 ? '每万人就有 ' + f.compPer10k + ' 家餐饮店，竞争很挤，位置选不好容易被淹没' : '每万人 ' + f.compPer10k + ' 家餐饮店，竞争还没到贴身肉搏的地步');
      if (f.cateringStores == null) bits.push('全市餐饮门店数暂无可信数字，竞争强弱只能到商圈里实地看');
    }
    bits.push(ours > 0 ? '我们在' + city + '已经有 ' + ours + ' 家店，这份报告主要帮下一家店选位置' : '我们在' + city + '还没有店，首店位置先评估再立项，别一上来铺太多');
    conclusion = bits.join('；') + '。';
  }
  return {
    city, started: !!r, elapsed: r ? elapsed : null, done,
    stale: done && elapsed > CITY_ENTRY_PARAMS.researchFreshDays,
    ourStores: cityOurStoreCount(city), pace: c.pace, exitedDay: c.exitedDay,
    scale: { revealed: seg1, population: seg1 ? f.population : null, gdp: seg1 ? f.gdp : null, gdpPerCapita: seg1 ? f.gdpPerCapita : null, retailSales: seg1 ? f.retailSales : null, tag: seg1 ? f.tag : null, source: seg1 ? (f.sourceShort || f.source) : null },
    market: { revealed: seg2, cateringTurnover: seg2 ? f.cateringTurnover : null, cateringStores: seg2 ? f.cateringStores : null, cateringPerCapita: seg2 ? f.cateringPerCapita : null, compPer10k: seg2 ? f.compPer10k : null, rentPerSqm: seg2 ? CITY_ENTRY_PARAMS.rentPerSqm : null, rentExample120: seg2 ? rent120 : null },
    conclusion,
  };
}
function cityResearchValid(city) {
  const c = cityEntryOf(city), r = c.research;
  if (!r || gDay - r.startedDay < CITY_ENTRY_PARAMS.researchDays) return false;
  if (gDay - r.startedDay > CITY_ENTRY_PARAMS.researchFreshDays) return false;
  if (c.exitedDay != null && r.startedDay <= c.exitedDay) return false;
  return true;
}
/* 报告齐全那天提醒一次（时钟推进时查；旧档读入不补发过期的） */
function cityEntryCheckResearch() {
  const st = cityEntryState();
  Object.keys(st.cities).forEach(city => {
    const r = st.cities[city] && st.cities[city].research;
    if (r && !r.notified && gDay - r.startedDay >= CITY_ENTRY_PARAMS.researchDays) {
      r.notified = true;
      if (gDay - r.startedDay <= CITY_ENTRY_PARAMS.researchDays + 1) {
        firePlanToast('📄', city + '的调研报告齐了', '人口、餐饮盘子、租金与竞争都回来了，可以评估首店位置了');
        cityEntryFeed(city + '的调研报告齐了，首店开在哪儿可以定下来了。');
      }
    }
  });
}
if (typeof GAME !== 'undefined' && GAME.on) GAME.on('time', cityEntryCheckResearch);

/* ---- 首店选址评估：商圈客流 / 竞对 / 租金 / 与自家店距离 ---- */
function cityAreaFacts(city, area) {
  /* 广州商圈有客流与竞品基数（citystats 五区 + 科学城）；深圳 / 成都区表
   * 只有商圈名，客流竞品暂无；上海 / 北京 / 杭州连区表都没有，同样暂无。 */
  let flow = null, comp = null, spend = null, trade = null;
  try {
    if (typeof CITY_TRADE_EXTRA !== 'undefined' && city === '广州' && area === '科学城') {
      const x = CITY_TRADE_EXTRA['科学城商圈']; flow = x.flow; comp = x.comp; spend = x.spend; trade = '科学城商圈';
    } else if (typeof CITY_DISTRICTS_BY_CITY !== 'undefined' && CITY_DISTRICTS_BY_CITY[city]) {
      const maps = { '广州': (typeof CITY_TRADE_DISTRICT !== 'undefined' ? CITY_TRADE_DISTRICT : {}), '深圳': (typeof CITY_TRADE_DISTRICT_SHENZHEN !== 'undefined' ? CITY_TRADE_DISTRICT_SHENZHEN : {}), '成都': (typeof CITY_TRADE_DISTRICT_CHENGDU !== 'undefined' ? CITY_TRADE_DISTRICT_CHENGDU : {}) };
      const map = maps[city] || {};
      let distId = null;
      Object.keys(map).forEach(k => { if (area.indexOf(k) >= 0) distId = map[k]; });
      const d = CITY_DISTRICTS_BY_CITY[city].find(x => x.id === distId);
      if (d) { flow = d.flow; comp = d.comp; spend = d.spend; trade = d.trade; }
    }
  } catch (e) {}
  return { flow, comp, spend, trade };
}
function cityDistKm(a, b) {
  const R = 6371, rad = x => x * Math.PI / 180;
  const dLa = rad(b[0] - a[0]), dLn = rad(b[1] - a[1]);
  const h = Math.sin(dLa / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLn / 2) ** 2;
  return +(2 * R * Math.asin(Math.sqrt(h))).toFixed(2);
}
function evaluateCitySite(city, area, kind) {
  if (!_planCityOk(city)) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
  if (PLAN_CITIES[city].indexOf(area) < 0) return { ok: false, reason: area + '不在' + city + '的候选商圈里。' };
  if (!cityResearchValid(city)) {
    const s = cityResearchStatus(city);
    return { ok: false, reason: s.state === 'running' ? city + '的调研还没回来，先等报告齐了再评估位置。' : '先派调研队去' + city + '摸底，报告齐了再评估首店位置。' };
  }
  kind = STORE_KINDS.indexOf(kind) >= 0 ? kind : '快餐';
  const idx = PLAN_CITIES[city].indexOf(area);
  const areaSqm = kindArea(kind, idx);
  const rentMonthly = areaSqm * CITY_ENTRY_PARAMS.rentPerSqm;
  const af = cityAreaFacts(city, area);
  const coord = cityCoord(city, idx * 7 + 3);
  const ownInCity = (GAME.state.stores.list || []).filter(s => s && s.city === city && isFinite(+s.lat) && isFinite(+s.lng));
  let nearestOwnKm = null, nearestOwnName = null;
  ownInCity.forEach(s => { const d = cityDistKm(coord, [+s.lat, +s.lng]); if (nearestOwnKm == null || d < nearestOwnKm) { nearestOwnKm = d; nearestOwnName = s.name; } });
  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const parts = [];
  if (af.flow != null) parts.push({ key: 'flow', label: '商圈客流', score: Math.round(clamp(af.flow / 128000 * 100, 5, 100)), weight: 35 });
  if (af.comp != null) parts.push({ key: 'comp', label: '竞对多少', score: Math.round(clamp(100 - af.comp * 0.35, 5, 100)), weight: 25 });
  const rentBurden = rentMonthly / (6500 * 30); /* 新店日营收按开店口径中位 ¥6,500 粗算 */
  parts.push({ key: 'rent', label: '租金压力', score: Math.round(clamp(110 - rentBurden * 400, 5, 100)), weight: 20 });
  const distScore = nearestOwnKm == null ? 85 : nearestOwnKm >= 3 ? 90 : nearestOwnKm >= 1.5 ? 75 : nearestOwnKm >= 0.8 ? 55 : 35;
  parts.push({ key: 'dist', label: '与自家店距离', score: distScore, weight: 20 });
  const wSum = parts.reduce((n, p) => n + p.weight, 0);
  const score = Math.round(parts.reduce((n, p) => n + p.score * p.weight, 0) / wSum);
  const partial = af.flow == null || af.comp == null;
  const grade = score >= 80 ? '值得先看' : score >= 65 ? '可以谈' : score >= 50 ? '谨慎' : '先放一放';
  const risks = [];
  if (af.comp != null && af.comp >= 150) risks.push('这个商圈里同行有 ' + af.comp + ' 家，客人选择太多，新店容易被淹没');
  if (af.flow != null && af.flow < 50000) risks.push('商圈日客流约 ' + (af.flow / 10000).toFixed(1) + ' 万，不算热闹，靠回头客撑');
  if (nearestOwnKm != null && nearestOwnKm < 1.5) risks.push('离自家' + nearestOwnName + '只有约 ' + nearestOwnKm + ' 公里，两家店会互相分客人');
  if (rentBurden > 0.12) risks.push('月租 ' + fmt(rentMonthly) + ' 不低，营收跟不上时租金先把利润吃掉');
  if (partial) risks.push('这个商圈的客流与竞对数暂无，分数只算了租金和距离，签约前要实地蹲点数人头');
  if (cityPace(city) === 'paused') risks.push(city + '现在是暂停扩张，位置看好了也先别立项');
  const advice = (score >= 80 ? area + '可以作为' + city + '的首选位置，先去谈铺位。' : score >= 65 ? area + '能谈，但租金和租期要压一压再签。' : score >= 50 ? area + '先别急着定，再看看同城其他商圈。' : area + '暂时不建议，换个商圈再评估。') + (partial ? '（客流竞对暂无，这个分数仅供参考。）' : '');
  const rec = { day: gDay, city, area, kind, areaSqm, rentMonthly, flow: af.flow, comp: af.comp, spend: af.spend, trade: af.trade, nearestOwnKm, nearestOwnName, score, grade, partial, risks, advice, parts };
  const c = cityEntryOf(city);
  c.siteEvals.unshift(rec);
  if (c.siteEvals.length > 12) c.siteEvals.length = 12;
  return { ok: true, eval: rec };
}
function setCityPreferredArea(city, area) {
  if (!PLAN_CITIES[city] || PLAN_CITIES[city].indexOf(area) < 0) return { ok: false, reason: '这个位置不在' + city + '的候选商圈里。' };
  if (!cityResearchValid(city)) return { ok: false, reason: '先把' + city + '的调研做完，再定首店位置。' };
  const c = cityEntryOf(city);
  c.preferredArea = area;
  cityEntryLog(city, city + '首店位置定在' + area + '，下一次立项第一家就开在那里。');
  firePlanToast('📍', city + '首店定在' + area, '下一次在' + city + '立项，第一家店就落在这个商圈');
  refreshPlansUI();
  return { ok: true, city, area };
}

/* ---- 城市扩张节奏：稳扎 / 加速 / 暂停 ---- */
function setCityPace(city, pace) {
  if (!_planCityOk(city)) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
  if (!CITY_PACE_LABEL[pace]) return { ok: false, reason: '节奏只有稳扎、加速、暂停三档。' };
  const c = cityEntryOf(city);
  if (c.pace === pace) return { ok: true, city, pace, unchanged: true };
  c.pace = pace;
  const say = pace === 'fast' ? city + '改成加速扩张：新计划单店多花 15% 赶工钱，选址建设和招聘培训快一截。'
    : pace === 'paused' ? city + '暂停扩张：不再立新计划，在跑的计划也先停住。'
    : city + '回到稳扎稳打：按正常速度和正常投资开店。';
  cityEntryLog(city, say);
  cityEntryFeed(say);
  firePlanToast(pace === 'paused' ? '⏸' : pace === 'fast' ? '⚡' : '🧭', city + '扩张节奏：' + CITY_PACE_LABEL[pace], say);
  refreshPlansUI();
  return { ok: true, city, pace };
}

/* ---- 整城撤出：关店处置、员工安置、品牌影响，全是真账 ---- */
function cityExitPreview(city) {
  const pv = { ok: false, city, reasons: [] };
  if (!PLAN_CITIES[city]) { pv.reasons.push('这座城还不在我们的版图打算里。'); return pv; }
  const list = GAME.state.stores.list || [];
  const detailed = list.filter(s => s && s.city === city);
  /* 广州有 6 家聚合店不在明细表里：撤广州要连聚合店一起算，员工与面积
   * 按新店编制口径估（每店 12 人、120㎡），其余城市明细即全部。 */
  const aggCount = city === '广州' ? Math.max(0, (GAME.state.stores.gz || 0) - detailed.length) : 0;
  pv.detailed = detailed; pv.aggCount = aggCount;
  pv.storeCount = detailed.length + aggCount;
  if (!pv.storeCount) { pv.reasons.push('我们在' + city + '还没有店，谈不上撤出。'); return pv; }
  const active = PLANS.filter(p => p.city === city && p.status === 'active');
  if (active.length) pv.reasons.push(city + '还有 ' + active.length + ' 个扩张计划在跑，先把计划了结（开业或取消）再撤城。');
  let staff = 0, penalty = 0, recovery = 0;
  detailed.forEach(s => {
    const rent = (typeof s.rentMonthly === 'number' && s.rentMonthly > 0) ? s.rentMonthly
      : ((typeof s.area === 'number' && s.area > 0) ? s.area : CITY_ENTRY_PARAMS.aggArea) * CITY_ENTRY_PARAMS.rentPerSqm;
    penalty += rent * CITY_ENTRY_PARAMS.penaltyMonths;
    staff += (typeof s.staff === 'number' && s.staff > 0) ? s.staff : CITY_ENTRY_PARAMS.aggStaff;
    const ageDays = (typeof s.openDay === 'number') ? Math.max(0, gDay - s.openDay) : 365;
    recovery += Math.round(CITY_ENTRY_PARAMS.recoveryBase * Math.max(0.3, 1 - Math.floor(ageDays / 365) * 0.25) / 100) * 100;
  });
  if (aggCount) {
    penalty += aggCount * CITY_ENTRY_PARAMS.aggArea * CITY_ENTRY_PARAMS.rentPerSqm * CITY_ENTRY_PARAMS.penaltyMonths;
    staff += aggCount * CITY_ENTRY_PARAMS.aggStaff;
    recovery += aggCount * Math.round(CITY_ENTRY_PARAMS.recoveryBase * 0.75 / 100) * 100;
  }
  pv.staff = staff;
  pv.penalty = Math.round(penalty);
  pv.severance = staff * CITY_ENTRY_PARAMS.severWage;
  pv.recovery = recovery;
  pv.gross = pv.penalty + pv.severance;
  pv.netCost = pv.gross - pv.recovery;
  pv.cash = GAME_CASH;
  pv.shortfall = Math.max(0, pv.gross - GAME_CASH);
  if (pv.shortfall > 0) pv.reasons.push('撤出' + city + '要先付 ' + fmt(pv.gross) + '（违约金 ' + fmt(pv.penalty) + ' + 员工安置 ' + fmt(pv.severance) + '），账上现金还差 ' + fmt(pv.shortfall) + '，等回款或贷款到账再撤。');
  try {
    const fr = GAME.state.franchise;
    pv.franchiseStores = (fr && Array.isArray(fr.stores)) ? fr.stores.filter(s => s && s.city === city && s.status !== '已关店').length : 0;
  } catch (e) { pv.franchiseStores = 0; }
  pv.ok = pv.reasons.length === 0;
  return pv;
}
function exitCity(city, opts) {
  opts = opts || {};
  const pv = cityExitPreview(city);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), preview: pv };
  /* v2.66 大事拦截扩围：整城撤出处置款满 ¥500,000 是大笔投入，
   * 退居二线时须创始人亲手拍板（同扩张预算那道门）。 */
  const _fgExit = _expandFounderGate(pv.gross, opts);
  if (_fgExit) { _fgExit.preview = pv; return _fgExit; }
  /* 先付后收：违约金与安置费一次付清，设备回收随后入账；付不出去零副作用 */
  if (!GAME.mut.money.spend(pv.gross, city + '整城撤出处置')) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '账上现金不够，这笔钱付不出去。', preview: pv }; }
  if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
  if (pv.recovery > 0) GAME.mut.money.earn(pv.recovery, city + '撤出设备回收');
  const closing = pv.detailed.slice();
  const closingIds = new Set(closing.map(s => String(s.id)));
  const remaining = (GAME.state.stores.list || []).filter(s => s && !closingIds.has(String(s.id)));
  /* 员工去向：一半转到其他城市的店，其余协商解除；没有店可转就全部解除 */
  let transferred = 0, released = 0;
  try {
    const emp3 = GAME.state.sim2 && GAME.state.sim2.emp3;
    if (emp3 && emp3.staff) {
      closing.forEach(s => {
        const staffList = Array.isArray(emp3.staff[s.id]) ? emp3.staff[s.id] : null;
        if (!staffList) return;
        staffList.forEach((e, i) => {
          if (i % 2 === 0 && remaining.length) {
            const dest = remaining[transferred % remaining.length];
            if (!Array.isArray(emp3.staff[dest.id])) emp3.staff[dest.id] = [];
            emp3.staff[dest.id].push(e); transferred++;
          } else released++;
        });
        delete emp3.staff[s.id];
      });
    }
  } catch (e) {}
  if (!transferred && !released) {
    transferred = remaining.length ? Math.ceil(pv.staff / 2) : 0;
    released = pv.staff - transferred;
  }
  try {
    const emps = GAME.state.employees && GAME.state.employees.list;
    if (Array.isArray(emps)) {
      let seen = 0;
      emps.forEach(e => {
        if (e && e.storeId != null && closingIds.has(String(e.storeId))) {
          seen++;
          if (seen % 2 === 1 && remaining.length) e.storeId = remaining[0].id;
          else e.status = '离职';
        }
      });
    }
  } catch (e) {}
  /* 门店真实退出：明细表、总数、广州数、按城数一起减 */
  const list = GAME.state.stores.list;
  for (let i = list.length - 1; i >= 0; i--) if (closingIds.has(String(list[i].id))) list.splice(i, 1);
  GAME.state.stores.total = Math.max(0, (GAME.state.stores.total || 0) - pv.storeCount);
  if (city === '广州') GAME.state.stores.gz = Math.max(0, (GAME.state.stores.gz || 0) - pv.storeCount);
  else if (GAME.state.stores.byCity) GAME.state.stores.byCity[city] = 0;
  if (GAME.mut.stores && typeof GAME.mut.stores.rebuildByCity === 'function') GAME.mut.stores.rebuildByCity();
  /* 关店孤儿清理（与关差店回炉同口径）：外卖店面下线、在途单退款取消、
   * 自营骑手转其他店、配送范围撤下、口碑记录随店走 */
  try {
    const plats = GAME.state.platforms;
    if (plats && Array.isArray(plats.storefronts)) plats.storefronts.forEach(f => {
      if (f && closingIds.has(String(f.storeId)) && f.status === '营业中') { f.status = '已关店'; f.closedDay = gDay; }
    });
  } catch (e) {}
  try {
    const deliv = GAME.state.delivery;
    if (deliv) {
      if (Array.isArray(deliv.orders) && typeof delivCancelOrder === 'function') {
        deliv.orders.filter(o => o && closingIds.has(String(o.storeId)) && ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0)
          .forEach(o => { try { delivCancelOrder(o.id, 'refused'); } catch (e) {} });
      }
      if (Array.isArray(deliv.riders)) deliv.riders.forEach(r => {
        if (r && r.provider === 'self' && closingIds.has(String(r.storeId))) r.storeId = remaining.length ? remaining[0].id : null;
      });
      if (Array.isArray(deliv.zones)) deliv.zones = deliv.zones.filter(z => !z || !closingIds.has(String(z.storeId)));
    }
  } catch (e) {}
  /* 品牌影响：客人会念叨一阵，其余门店口碑与评分各降一截 */
  let repStores = 0;
  try {
    const cust = GAME.state.customers;
    if (cust) {
      closing.forEach(s => { if (cust.mix) delete cust.mix[s.id]; if (cust.rep) delete cust.rep[s.id]; });
      if (cust.rep) remaining.forEach(s => {
        const rep = cust.rep[s.id];
        if (rep && typeof rep === 'object') { Object.keys(rep).forEach(k => { if (typeof rep[k] === 'number') rep[k] = Math.max(25, Math.min(95, rep[k] - CITY_ENTRY_PARAMS.repHit)); }); repStores++; }
      });
    }
  } catch (e) {}
  remaining.forEach(s => { if (typeof s.rating === 'number') s.rating = Math.max(3.0, +(s.rating - CITY_ENTRY_PARAMS.ratingHit).toFixed(1)); });
  const c = cityEntryOf(city);
  c.exitedDay = gDay; c.pace = 'paused'; c.preferredArea = null;
  const rec = { day: gDay, city, storeCount: pv.storeCount, staff: pv.staff, transferred, released, penalty: pv.penalty, severance: pv.severance, recovery: pv.recovery, netCost: pv.netCost, franchiseStores: pv.franchiseStores || 0 };
  if (!Array.isArray(c.exitLog)) c.exitLog = [];
  c.exitLog.unshift(rec);
  cityEntryLog(city, '整城撤出' + city + '：关了 ' + pv.storeCount + ' 家店，违约金 ' + fmt(pv.penalty) + '、员工安置 ' + fmt(pv.severance) + '（' + transferred + ' 人转其他城市、' + released + ' 人协商解除），设备回收 ' + fmt(pv.recovery) + '，净花 ' + fmt(pv.netCost) + '。');
  cityEntryFeed('我们从' + city + '撤出来了，' + pv.storeCount + ' 家店关门，员工该转的转、该安置的安置。客人多少会念叨一阵，其余门店更得把口碑守住。' + (pv.franchiseStores ? city + '的加盟店还在照常营业，不受这次撤出影响。' : ''));
  firePlanToast('🏳', '已撤出' + city, pv.storeCount + ' 家店关门 · 净花 ' + fmt(pv.netCost) + ' · 全国门店 ' + GAME_STORES + ' 家');
  if (typeof GAME !== 'undefined' && GAME._bump) GAME._bump();
  refreshPlansUI();
  return { ok: true, city, exit: rec, preview: pv, repStores };
}

/* ---- 界面：扩张页里的「城市进退」卡片 ---- */
function _ceNum(v, render) { return v == null ? '暂无' : render(v); }
function renderCityResearchReport(city) {
  const r = cityResearchReport(city);
  if (!r.started) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">' + city + '还没派过调研队。进一座新城之前，先花 ' + fmt(CITY_ENTRY_PARAMS.researchCost) + '、' + CITY_ENTRY_PARAMS.researchDays + ' 天把底摸清。</div>';
  const row = (k, v) => '<div class="kvR"><span>' + k + '</span><b>' + v + '</b></div>';
  let h = '<div style="font-size:13px;font-weight:900;color:#FFF3D6;margin-bottom:6px">' + city + '调研报告' + (r.done ? (r.stale ? '（半年前的了，该复核了）' : '') : '（报告还没齐，整份还要等 ' + Math.max(0, CITY_ENTRY_PARAMS.researchDays - r.elapsed) + ' 天）') + '</div>';
  if (!r.scale.revealed) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">调研队刚到' + city + '，人口和盘子大小还要等 ' + Math.max(0, 2 - r.elapsed) + ' 天才回来。</div>';
  else {
    h += row('常住人口', _ceNum(r.scale.population, v => (v / 10000).toFixed(1) + ' 万人'));
    h += row('全市生产总值', _ceNum(r.scale.gdp, v => '¥' + (v / 1e8).toLocaleString() + ' 亿'));
    h += row('人均生产总值', _ceNum(r.scale.gdpPerCapita, v => fmt(v)));
    h += row('社会消费品零售', _ceNum(r.scale.retailSales, v => '¥' + (v / 1e8).toLocaleString() + ' 亿'));
    if (r.scale.source) h += '<div style="font-size:11px;color:var(--mut);font-weight:700;margin:4px 0 8px">数字出处：' + r.scale.source + '</div>';
  }
  if (r.scale.revealed && !r.market.revealed) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">餐饮盘子、竞争和租金还要等 ' + Math.max(0, 4 - r.elapsed) + ' 天才回来。</div>';
  if (r.market.revealed) {
    h += row('全年餐饮营业额', _ceNum(r.market.cateringTurnover, v => '¥' + (v / 1e8).toLocaleString() + ' 亿'));
    h += row('全市餐饮门店', _ceNum(r.market.cateringStores, v => (v / 10000).toFixed(1) + ' 万家'));
    h += row('每万人餐饮店', _ceNum(r.market.compPer10k, v => v + ' 家'));
    h += row('人均年餐饮消费', _ceNum(r.market.cateringPerCapita, v => fmt(v)));
    h += row('参考月租', '120㎡ 店约 ' + fmt(r.market.rentExample120) + '（按自家现行 ' + fmt(r.market.rentPerSqm) + '/㎡）');
  }
  if (r.conclusion) h += '<div style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px">' + r.conclusion + '</div>';
  return h;
}
function renderCitySiteEval(rec) {
  if (!rec) return '';
  const row = (k, v) => '<div class="kvR"><span>' + k + '</span><b>' + v + '</b></div>';
  let h = '<div style="font-size:13px;font-weight:900;color:#FFF3D6;margin-bottom:6px">' + rec.city + '·' + rec.area + '（' + rec.kind + ' ' + rec.areaSqm + '㎡）综合 ' + rec.score + ' 分 · ' + rec.grade + '</div>';
  h += row('商圈日客流', _ceNum(rec.flow, v => (v / 10000).toFixed(1) + ' 万人'));
  h += row('商圈同行', _ceNum(rec.comp, v => v + ' 家'));
  h += row('预计月租', fmt(rec.rentMonthly));
  h += row('离自家最近店', rec.nearestOwnKm == null ? '同城还没有自家店' : rec.nearestOwnName + ' 约 ' + rec.nearestOwnKm + ' 公里');
  h += '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">' + rec.parts.map(p => p.label + ' ' + p.score + ' 分').join(' · ') + '</div>';
  if (rec.risks.length) h += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">要当心：' + rec.risks.join('；') + '。</div>';
  h += '<div style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:6px">' + rec.advice + '</div>';
  h += '<button class="actBtn" data-ce-act="prefer" data-city="' + rec.city + '" data-area="' + rec.area + '" style="margin-top:8px">首店就定在这里</button>';
  return h;
}
var _ceView = { city: '成都', area: null, kind: '快餐', lastEval: null };
function renderCityEntryCard() {
  const cities = Object.keys(PLAN_CITIES);
  if (!PLAN_CITIES[_ceView.city]) _ceView.city = '成都';
  if (!_ceView.area || PLAN_CITIES[_ceView.city].indexOf(_ceView.area) < 0) _ceView.area = PLAN_CITIES[_ceView.city][0];
  const rows = cities.map(city => {
    const c = cityEntryOf(city), ours = cityOurStoreCount(city);
    const rs = cityResearchStatus(city);
    const rsTxt = rs.state === 'none' ? '没调研过' : rs.state === 'running' ? '调研中 · 还剩 ' + rs.remainDays + ' 天' : rs.stale ? '报告过期了' : '报告已齐';
    const paceBtns = ['steady', 'fast', 'paused'].map(p => '<button class="actBtn' + (c.pace === p ? '' : ' blue') + '" data-ce-act="pace" data-city="' + city + '" data-pace="' + p + '" style="padding:4px 10px;min-height:32px">' + CITY_PACE_LABEL[p] + '</button>').join(' ');
    const exitBtn = ours > 0 ? '<button class="actBtn red" data-ce-act="exit" data-city="' + city + '" style="padding:4px 10px;min-height:32px">撤出' + city + '</button>' : '';
    return '<tr><td><b style="color:#FFF3D6">' + city + '</b>' + (c.exitedDay != null && ours === 0 ? '<br><small style="color:var(--mut)">已撤出</small>' : '') + '</td>'
      + '<td class="r">' + (ours > 0 ? ours + ' 家' : '还没进') + '</td>'
      + '<td>' + rsTxt + (c.preferredArea ? '<br><small style="color:var(--mut)">首店定在' + c.preferredArea + '</small>' : '') + '</td>'
      + '<td><button class="actBtn blue" data-ce-act="research" data-city="' + city + '" style="padding:4px 10px;min-height:32px">派调研队 ' + fmt(CITY_ENTRY_PARAMS.researchCost) + '</button> '
      + '<button class="actBtn blue" data-ce-act="report" data-city="' + city + '" style="padding:4px 10px;min-height:32px">看报告</button></td>'
      + '<td>' + paceBtns + '</td><td>' + exitBtn + '</td></tr>';
  }).join('');
  const areaOpts = PLAN_CITIES[_ceView.city].map(a => '<option' + (a === _ceView.area ? ' selected' : '') + '>' + a + '</option>').join('');
  const cityOpts = cities.map(c => '<option' + (c === _ceView.city ? ' selected' : '') + '>' + c + '</option>').join('');
  const kindOpts = STORE_KINDS.map(k => '<option' + (k === _ceView.kind ? ' selected' : '') + '>' + k + '</option>').join('');
  return '<div class="miniCard glass" style="margin-bottom:12px" id="cityEntryCard"><h4>城市进退</h4>'
    + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:10px">进一座新城之前，先派人去摸底，首店位置评估好了再立项；站不住的城，撤出来也要把违约金和员工安置算清。加速扩张单店多花 15% 赶工钱，选址建设和招聘培训快一截；暂停的城不再立新计划，在跑的也先停住。</div>'
    + '<table class="pl"><tr><th>城市</th><th class="r">我们的店</th><th>调研</th><th></th><th>扩张节奏</th><th></th></tr>' + rows + '</table>'
    + '<div id="ceReport" style="margin-top:12px">' + renderCityResearchReport(_ceView.city) + '</div>'
    + '<div style="border-top:1px solid rgba(255,255,255,.08);margin-top:12px;padding-top:12px"><div style="font-size:13px;font-weight:900;color:#FFF3D6;margin-bottom:8px">首店开在哪儿</div>'
    + '<div class="formGrid"><div><label>城市</label><select id="ceCity">' + cityOpts + '</select></div><div><label>商圈</label><select id="ceArea">' + areaOpts + '</select></div><div><label>业态</label><select id="ceKind">' + kindOpts + '</select></div></div>'
    + '<button class="actBtn" data-ce-act="eval">评估这个位置</button>'
    + '<div id="ceEval" style="margin-top:10px">' + renderCitySiteEval(_ceView.lastEval) + '</div>'
    + '<div id="ceMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div></div>';
}
function _ceRerender(msg) {
  const card = document.getElementById('cityEntryCard');
  if (card && card.parentNode) { const tmp = document.createElement('div'); tmp.innerHTML = renderCityEntryCard(); card.parentNode.replaceChild(tmp.firstChild, card); }
  if (msg) { const m = document.getElementById('ceMsg'); if (m) m.textContent = msg; }
}
document.addEventListener('click', e => {
  const b = e.target.closest && e.target.closest('[data-ce-act]');
  if (!b) return;
  const act = b.dataset.ceAct, city = b.dataset.city;
  if (act === 'research') { const r = startCityResearch(city); _ceView.city = city; _ceRerender(r.ok ? '✔ 调研队已出发去' + city + '，报告分段回来。' : r.reason); }
  else if (act === 'report') { _ceView.city = city; _ceView.area = PLAN_CITIES[city][0]; _ceRerender(); }
  else if (act === 'pace') { const r = setCityPace(city, b.dataset.pace); _ceRerender(r.ok ? '✔ ' + city + '扩张节奏：' + CITY_PACE_LABEL[b.dataset.pace] : r.reason); }
  else if (act === 'prefer') { const r = setCityPreferredArea(city, b.dataset.area); _ceRerender(r.ok ? '✔ ' + city + '首店定在' + b.dataset.area + '，下一次立项第一家就开在那里。' : r.reason); }
  else if (act === 'eval') {
    const cs = document.getElementById('ceCity'), as = document.getElementById('ceArea'), ks = document.getElementById('ceKind');
    _ceView.city = cs ? cs.value : _ceView.city; _ceView.area = as ? as.value : _ceView.area; _ceView.kind = ks ? ks.value : _ceView.kind;
    const r = evaluateCitySite(_ceView.city, _ceView.area, _ceView.kind);
    _ceView.lastEval = r.ok ? r.eval : null;
    _ceRerender(r.ok ? '' : r.reason);
  }
  else if (act === 'exit') {
    if (b.dataset.armed !== '1') {
      const pv = cityExitPreview(city);
      b.dataset.armed = '1'; b.textContent = '确认撤出' + city;
      const m = document.getElementById('ceMsg');
      if (m) m.textContent = pv.ok
        ? '撤出' + city + '要关 ' + pv.storeCount + ' 家店：违约金 ' + fmt(pv.penalty) + '、员工安置 ' + fmt(pv.severance) + '（' + pv.staff + ' 人），设备回收 ' + fmt(pv.recovery) + '，净花 ' + fmt(pv.netCost) + '。其余门店口碑会受点影响。想好了再点一次确认。'
        : pv.reasons.join('');
      return;
    }
    let r = exitCity(city);
    if (r && !r.ok && r.needFounderConfirm) {
      let yes = false;
      try { yes = typeof window !== 'undefined' && window && typeof window.confirm === 'function'
        ? !!window.confirm(r.reason + '\n\n你确认亲手拍板撤出' + city + '吗？') : false; } catch (e) {}
      if (yes) r = exitCity(city, { founderConfirmed: true });
    }
    _ceView.city = city;
    _ceRerender(r.ok ? '✔ 已撤出' + city + '，净花 ' + fmt(r.exit.netCost) + '。想再回去，先重新调研。' : r.reason);
  }
});
document.addEventListener('change', e => {
  if (e.target && e.target.id === 'ceCity') { _ceView.city = e.target.value; _ceView.area = PLAN_CITIES[_ceView.city][0]; _ceView.lastEval = null; _ceRerender(); }
});
/* 对外入口（与 brands 等域同款挂法，方便其他页面调用） */
try {
  if (typeof GAME !== 'undefined' && GAME.mut) GAME.mut.cityEntry = { research: startCityResearch, report: cityResearchReport, evaluateSite: evaluateCitySite, preferArea: setCityPreferredArea, setPace: setCityPace, exitPreview: cityExitPreview, exit: exitCity };
} catch (e) {}

/* ================= 新店筹开全流程（v3.12 拓展中心校准） =================
 * 真实连锁餐饮开一家直营店的规矩：一家店一个筹开项目，先评
 * 估选址（商圈客流、同行多少、租金压不压得住、外卖能不能
 * 覆盖、离自家店远不远，读的都是现成真数，查不到的项不算
 * 分、明说暂无），再跟房东谈租约（免租期、押金、租期、每
 * 年递增，位置越好谈得越松），签约付押金和首月租金（押二
 * 付一的规矩）；装修按工程进度付首付、中期款、尾款，中期
 * 款没付施工队就停在半程，尾款没付不交付；证照与装修并行
 * 办：营业执照签约后就能办，食品经营许可要等后厨成形、消
 * 防要等装修接近完工才受理，各有办理天数和费用；免租期和
 * 预付的首月租金用完还没开业，铺子空转的租金按天真扣，拖
 * 得越久扣得越多；证照齐、尾款清、空转租金结清、设备进场，
 * 才能开门，开出的店真进门店名册营业。开业后满 30/60/90
 * 天各复盘一次，拿这家店当下的日营业额对开业时定的预期，
 * 站没站稳写进项目账。所有花钱都真扣公司现金、进大事聚合
 * 口径（同其它部门：近 30 天同类满线先上会、退居二线须老
 * 板亲手拍板，被拦整笔不动，付款失败撤凭据）；没立过筹开
 * 项目之前只看页面不落账、不扣钱；项目账随存档走，写坏的
 * 读时清洗。批量扩张计划（上面八站）照旧走它自己的账，这
 * 里是一家店一家店细算的筹开账，两边不重复扣同一笔钱；同
 * 城同商圈两条路互斥，谁先占了另一条不许再开。租约满周年
 * 递增：开业后日租金已扣基础月租，只按天补递增差额。 */
var EXP_PREP_PARAMS = {
  rentPerSqm: 120,        /* 月租口径与城市进退同一数 ¥/㎡ */
  buildPerSqm: 720,       /* 装修预算 ¥/㎡（120㎡ 约 ¥86,000，与单店投资装修那份对齐） */
  equipCost: 30000,       /* 设备首批，与单店投资设备那份同数 */
  buildPay: [0.3, 0.4, 0.3], /* 工程款：首付 / 中期 / 尾款 */
  penaltyMonths: 2,       /* 签约后放弃：违约金 = 月租 × 2，押金不退（同整城撤出口径） */
  reviewDays: [30, 60, 90],  /* 开业后爬坡复盘的三个日子 */
};
var EXP_PREP_CERTS = [
  { key: 'license', name: '营业执照', days: 3, fee: 800, needProgress: 0, hint: '签约后就能办，刻章开户一起走' },
  { key: 'food', name: '食品经营许可', days: 10, fee: 1500, needProgress: 60, hint: '后厨成形了才受理，现场要核查' },
  { key: 'fire', name: '消防验收', days: 7, fee: 1200, needProgress: 80, hint: '装修接近完工才受理' },
];
var EXP_PREP_STAGES = ['选址评估', '装修工程', '开业筹备', '爬坡跟踪', '已复盘', '已放弃'];
function _expPrepNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _expPrepClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _expPrepDay() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time
        && _expPrepNum(GAME.state.time.day) != null) return Math.floor(GAME.state.time.day);
  } catch (e) {}
  return (typeof gDay === 'number' && isFinite(gDay)) ? Math.floor(gDay) : 214;
}
function _expPrepDate(day) {
  if (typeof fmtDate === 'function') return fmtDate(day);
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _expPrepMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _expPrepEsc(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _expPrepNumOr(v, fallback) { var n = _expPrepNum(v); return n == null ? fallback : n; }
/* 筹开占着的商圈（已放弃的除外）：批量扩张立项/开业都避开 */
function _expPrepBlockingProjects() {
  if (!_expPrepHasState()) return [];
  return expPrepState(false).projects.filter(function (pr) { return pr.stage !== '已放弃'; });
}
/* 租约递增：起租满一年涨一档，封顶到租期最后一年。开业后门店
 * 日租金已经按基础月租天天扣，这里只补递增那一截，不双计。 */
function _expPrepBaseRent(p) {
  return (p.lease && _expPrepNum(p.lease.baseRentMonthly) > 0)
    ? p.lease.baseRentMonthly : p.rentMonthly;
}
function _expPrepRentYears(p, day) {
  if (!p.lease) return 0;
  var years = Math.floor((day - p.lease.rentStartDay) / 365);
  return _expPrepClamp(years, 0, Math.max(0, p.lease.termYears - 1));
}
function _expPrepRentAt(p, day) {
  if (!p.lease) return p.rentMonthly;
  var base = _expPrepBaseRent(p);
  return Math.round(base * Math.pow(1 + p.lease.escalatePct / 100, _expPrepRentYears(p, day)));
}
function _expPrepFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('拓展建设中心', '郑强', text, '经营'); } catch (e) {}
}
/* ---- 台账：只在老板动手立项时落键，只看页面不落账 ---- */
function _expPrepDefault() { return { v: 1, seq: 0, projects: [] }; }
function _expPrepNormProject(p) {
  if (!p || typeof p !== 'object' || typeof p.id !== 'string' || !p.id) return null;
  if (!PLAN_CITIES[p.city] || PLAN_CITIES[p.city].indexOf(p.area) < 0) return null;
  if (STORE_KINDS.indexOf(p.kind) < 0) return null;
  if (EXP_PREP_STAGES.indexOf(p.stage) < 0) return null;
  var areaSqm = Math.round(_expPrepClamp(_expPrepNumOr(p.areaSqm, 120), 20, 600));
  /* 月租不低于面积口径：坏档把月租改小/改 0 也不能白签铺子 */
  var rentFloor = areaSqm * EXP_PREP_PARAMS.rentPerSqm;
  var rentMonthly = Math.round(_expPrepClamp(_expPrepNumOr(p.rentMonthly, rentFloor), rentFloor, 1000000));
  var lease = null;
  if (p.lease && typeof p.lease === 'object' && _expPrepNum(p.lease.signedDay) != null) {
    var signedDay = Math.max(0, Math.floor(p.lease.signedDay));
    /* 合法的 0（无免租/无押金/不递增）是谈下来的条款，不改写 */
    var freeDays = Math.round(_expPrepClamp(_expPrepNumOr(p.lease.freeDays, 45), 0, 180));
    var termYears = [3, 5].indexOf(p.lease.termYears) >= 0 ? p.lease.termYears : 5;
    lease = { signedDay: signedDay, freeDays: freeDays,
      termYears: termYears,
      escalatePct: Math.round(_expPrepClamp(_expPrepNumOr(p.lease.escalatePct, 4), 0, 15) * 10) / 10,
      depositMonths: Math.round(_expPrepClamp(_expPrepNumOr(p.lease.depositMonths, 2), 0, 6)),
      baseRentMonthly: Math.round(_expPrepClamp(_expPrepNumOr(p.lease.baseRentMonthly, rentMonthly), rentFloor, 1000000)),
      escSettledThroughDay: _expPrepNum(p.lease.escSettledThroughDay) != null
        ? Math.floor(p.lease.escSettledThroughDay) : null,
      escBlockedDay: _expPrepNum(p.lease.escBlockedDay) != null
        ? Math.floor(p.lease.escBlockedDay) : null,
      rentStartDay: signedDay + freeDays,
      prepaidThroughDay: signedDay + freeDays + 30,
      endDay: signedDay + termYears * 365 };
  }
  var build = { budget: Math.round(areaSqm * EXP_PREP_PARAMS.buildPerSqm / 100) * 100,
    days: Math.round(_expPrepClamp(18 + areaSqm / 8, 25, 45)),
    startDay: null, paid: [false, false, false] };
  if (p.build && typeof p.build === 'object') {
    /* 装修预算不低于面积口径，坏档改 0 也不能免费装修 */
    if (_expPrepNum(p.build.budget) != null) build.budget = Math.round(_expPrepClamp(p.build.budget, build.budget, 5000000));
    if (_expPrepNum(p.build.days) != null) build.days = Math.round(_expPrepClamp(p.build.days, 5, 120));
    if (_expPrepNum(p.build.startDay) != null) build.startDay = Math.max(0, Math.floor(p.build.startDay));
    if (Array.isArray(p.build.paid)) build.paid = [p.build.paid[0] === true, p.build.paid[1] === true, p.build.paid[2] === true];
  }
  var certs = {};
  EXP_PREP_CERTS.forEach(function (c) {
    var got = (p.certs && typeof p.certs === 'object') ? p.certs[c.key] : null;
    if (got && typeof got === 'object' && _expPrepNum(got.appliedDay) != null) {
      var appliedDay = Math.max(0, Math.floor(got.appliedDay));
      certs[c.key] = { appliedDay: appliedDay, readyDay: appliedDay + c.days, fee: c.fee };
    }
  });
  var parts = (Array.isArray(p.parts) ? p.parts : []).filter(function (x) {
    return x && typeof x === 'object' && typeof x.label === 'string';
  }).slice(0, 8).map(function (x) {
    return { label: x.label.slice(0, 20),
      score: Math.round(_expPrepClamp(_expPrepNum(x.score) || 0, 0, 100)),
      basis: typeof x.basis === 'string' ? x.basis.slice(0, 120) : '' };
  });
  var reviews = (Array.isArray(p.reviews) ? p.reviews : []).filter(function (r) {
    return r && typeof r === 'object' && EXP_PREP_PARAMS.reviewDays.indexOf(r.milestone) >= 0;
  }).slice(0, 3).map(function (r) {
    return { milestone: r.milestone,
      day: Math.max(0, Math.floor(_expPrepNum(r.day) || 0)),
      revenue: Math.max(0, Math.round(_expPrepNum(r.revenue) || 0)),
      attainment: Math.round(_expPrepClamp(_expPrepNum(r.attainment) || 0, 0, 300)),
      verdict: String(r.verdict || '').slice(0, 60) };
  });
  return { id: p.id.slice(0, 40), city: p.city, area: p.area, kind: p.kind,
    areaSqm: areaSqm, rentMonthly: rentMonthly,
    score: Math.round(_expPrepClamp(_expPrepNum(p.score) || 0, 0, 100)),
    grade: String(p.grade || '').slice(0, 20), partial: p.partial === true,
    parts: parts,
    risks: (Array.isArray(p.risks) ? p.risks : []).filter(function (x) { return typeof x === 'string'; }).slice(0, 6).map(function (x) { return x.slice(0, 120); }),
    stage: p.stage,
    createdDay: Math.max(0, Math.floor(_expPrepNum(p.createdDay) || 0)),
    lease: lease, build: build, certs: certs,
    equipPaid: p.equipPaid === true,
    plannedOpenDay: _expPrepNum(p.plannedOpenDay) != null ? Math.max(0, Math.floor(p.plannedOpenDay)) : null,
    paidIdleDays: Math.max(0, Math.floor(_expPrepNum(p.paidIdleDays) || 0)),
    idleBlockedDay: _expPrepNum(p.idleBlockedDay) != null ? Math.floor(p.idleBlockedDay) : null,
    spent: Math.max(0, Math.round(_expPrepNum(p.spent) || 0)),
    depositPaid: Math.max(0, Math.round(_expPrepNum(p.depositPaid) || 0)),
    storeId: p.storeId != null ? p.storeId : null,
    storeName: String(p.storeName || '').slice(0, 60),
    openDay: _expPrepNum(p.openDay) != null ? Math.max(0, Math.floor(p.openDay)) : null,
    targetRevenue: Math.max(0, Math.round(_expPrepNum(p.targetRevenue) || 0)),
    reviews: reviews,
    closedDay: _expPrepNum(p.closedDay) != null ? Math.max(0, Math.floor(p.closedDay)) : null };
}
function _expPrepNorm(st) {
  var out = _expPrepDefault();
  if (!st || typeof st !== 'object' || Array.isArray(st)) return out;
  out.seq = Math.max(0, Math.floor(_expPrepNumOr(st.seq, 0)));
  var seenId = {};
  out.projects = (Array.isArray(st.projects) ? st.projects : [])
    .map(_expPrepNormProject).filter(Boolean)
    .filter(function (pr) {
      if (seenId[pr.id]) return false; /* 重号项目只留一本账 */
      seenId[pr.id] = true;
      return true;
    }).slice(0, 60);
  /* 项目号不许回退：新项目/新门店编号不与旧账撞号 */
  out.projects.forEach(function (pr) {
    var m = /^prep-(\d+)$/.exec(pr.id);
    if (m) out.seq = Math.max(out.seq, +m[1]);
  });
  return out;
}
function _expPrepHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.expPrep && typeof GAME.state.cross.expPrep === 'object'
      && !Array.isArray(GAME.state.cross.expPrep));
  } catch (e) { return false; }
}
function expPrepState(create) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _expPrepDefault();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') {
    if (!create) return _expPrepDefault();
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cur = GAME.state.cross.expPrep;
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
    var norm = _expPrepNorm(cur);
    if (!create) return norm;
    /* 原地清洗、保住项目对象身份：动作里先拿到的项目引用，
     * 中途懒结算再清洗也不会变陈旧、改了不落账。 */
    var byId = {};
    (Array.isArray(cur.projects) ? cur.projects : []).forEach(function (p) {
      if (p && typeof p.id === 'string' && !byId[p.id]) byId[p.id] = p;
    });
    cur.v = 1;
    cur.seq = norm.seq;
    cur.projects = norm.projects.map(function (np) {
      var orig = byId[np.id];
      if (orig) { Object.assign(orig, np); return orig; }
      return np;
    });
    return cur;
  }
  var fresh = _expPrepDefault();
  if (create) GAME.state.cross.expPrep = fresh;
  return fresh;
}
/* 读档后以存档为准：传存档里的筹开台账（或 undefined 表示旧
 * 档没有），坏数据清洗、原型键不进账；不传参只自愈现有台账。 */
function expPrepRestore(saved) {
  if (arguments.length === 0) {
    if (_expPrepHasState()) expPrepState(true);
    return expPrepState(false);
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _expPrepDefault();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.expPrep = _expPrepNorm(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.expPrep;
  }
  return expPrepState(false);
}
/* 筹开的钱真扣公司现金，进大事聚合口径（同扩张预算那道门：
 * 满线先上会、退居二线须老板亲手拍板；被拦整笔不动，付款
 * 失败撤凭据，成功销账）。现金不够先说清，不进门。 */
function _expPrepPay(cost, why, opts) {
  opts = opts || {};
  cost = Math.round(cost || 0);
  var cash = null;
  try {
    if (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) cash = _expPrepNum(GAME.state.money.cash);
  } catch (e) {}
  if (cash == null || cash < cost) {
    return { ok: false, reason: 'cash', cost: cost,
      text: '账上现金不够' + why + '（要 ' + _expPrepMoney(cost) + '），先缓一缓，什么都没动。' };
  }
  var gate = _expandFounderGate(cost, opts);
  if (gate && gate.ok === false) {
    if (!gate.text) gate.text = gate.reason;
    gate.cost = cost;
    return gate;
  }
  var spent = false;
  try {
    spent = !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.spend === 'function' && GAME.mut.money.spend(cost, why));
  } catch (e) { spent = false; }
  if (!spent) {
    try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
    return { ok: false, reason: 'cash', cost: cost,
      text: '账上现金不够' + why + '（要 ' + _expPrepMoney(cost) + '），什么都没动。' };
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  return { ok: true, cost: cost };
}
/* ---- 选址评估：读商圈与自家真数打分，查不到的项不算分 ---- */
function _expPrepDeliveryCover(city) {
  /* 外卖覆盖读平台店面账：这座城里自家店上了外卖的有几家、
   * 占自家在城门店多少；平台账还没起来就说暂无，不编。 */
  try {
    var plats = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.platforms : null;
    if (!plats || !Array.isArray(plats.storefronts) || !plats.storefronts.length) return null;
    var list = (GAME.state.stores && GAME.state.stores.list) || [];
    var cityOf = {};
    list.forEach(function (s) { if (s) cityOf[String(s.id)] = s.city; });
    var inCity = plats.storefronts.filter(function (f) {
      return f && f.status !== '已关店' && cityOf[String(f.storeId)] === city;
    }).length;
    var own = list.filter(function (s) { return s && s.city === city && s.status !== '已关店'; }).length;
    if (!own) return { storefronts: inCity, own: 0, ratio: null };
    return { storefronts: inCity, own: own, ratio: inCity / own };
  } catch (e) { return null; }
}
function expPrepScore(city, area, kind) {
  if (!_planCityOk(city)) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
  if (PLAN_CITIES[city].indexOf(area) < 0) return { ok: false, reason: area + '不在' + city + '的候选商圈里。' };
  kind = STORE_KINDS.indexOf(kind) >= 0 ? kind : '快餐';
  var idx = PLAN_CITIES[city].indexOf(area);
  var areaSqm = kindArea(kind, idx);
  var rentMonthly = areaSqm * EXP_PREP_PARAMS.rentPerSqm;
  var af = cityAreaFacts(city, area);
  var coord = cityCoord(city, idx * 7 + 3);
  var ownInCity = ((typeof GAME !== 'undefined' && GAME.state.stores && GAME.state.stores.list) || [])
    .filter(function (s) { return s && s.city === city && isFinite(+s.lat) && isFinite(+s.lng); });
  var nearestOwnKm = null, nearestOwnName = null;
  ownInCity.forEach(function (s) {
    var d = cityDistKm(coord, [+s.lat, +s.lng]);
    if (nearestOwnKm == null || d < nearestOwnKm) { nearestOwnKm = d; nearestOwnName = s.name; }
  });
  var parts = [];
  if (af.flow != null) parts.push({ key: 'flow', label: '商圈客流', weight: 35,
    score: Math.round(_expPrepClamp(af.flow / 128000 * 100, 5, 100)),
    basis: '商圈日客流约 ' + (af.flow / 10000).toFixed(1) + ' 万人' + (af.spend != null ? '，客均消费约 ' + _expPrepMoney(af.spend) : '') });
  if (af.comp != null) parts.push({ key: 'comp', label: '同行多少', weight: 25,
    score: Math.round(_expPrepClamp(100 - af.comp * 0.35, 5, 100)),
    basis: '商圈里同行 ' + af.comp + ' 家' });
  var rentBurden = rentMonthly / (6500 * 30);
  parts.push({ key: 'rent', label: '租金压力', weight: 20,
    score: Math.round(_expPrepClamp(110 - rentBurden * 400, 5, 100)),
    basis: areaSqm + '㎡ 月租 ' + _expPrepMoney(rentMonthly) + '，约占预期月营收 ' + Math.round(rentBurden * 100) + '%' });
  var cover = _expPrepDeliveryCover(city);
  if (cover && cover.ratio != null) parts.push({ key: 'delivery', label: '外卖覆盖', weight: 10,
    score: Math.round(_expPrepClamp(45 + cover.ratio * 55, 5, 100)),
    basis: city + '自家 ' + cover.own + ' 家店里 ' + cover.storefronts + ' 家上了外卖' });
  else if (cover) parts.push({ key: 'delivery', label: '外卖覆盖', weight: 10, score: 60,
    basis: city + '还没有自家店，外卖要从零上架' });
  var distScore = nearestOwnKm == null ? 85 : nearestOwnKm >= 3 ? 90 : nearestOwnKm >= 1.5 ? 75 : nearestOwnKm >= 0.8 ? 55 : 35;
  parts.push({ key: 'dist', label: '与自家店距离', weight: 10, score: distScore,
    basis: nearestOwnKm == null ? '同城还没有自家店，不抢自家客人' : '离自家' + nearestOwnName + '约 ' + nearestOwnKm + ' 公里' });
  var wSum = parts.reduce(function (n, p) { return n + p.weight; }, 0);
  var score = Math.round(parts.reduce(function (n, p) { return n + p.score * p.weight; }, 0) / wSum);
  var partial = af.flow == null || af.comp == null || !cover;
  var grade = score >= 80 ? '值得先看' : score >= 65 ? '可以谈' : score >= 50 ? '谨慎' : '先放一放';
  var risks = [];
  if (af.comp != null && af.comp >= 150) risks.push('这个商圈里同行有 ' + af.comp + ' 家，客人选择太多，新店容易被淹没');
  if (af.flow != null && af.flow < 50000) risks.push('商圈日客流约 ' + (af.flow / 10000).toFixed(1) + ' 万，不算热闹，靠回头客撑');
  if (nearestOwnKm != null && nearestOwnKm < 1.5) risks.push('离自家' + nearestOwnName + '只有约 ' + nearestOwnKm + ' 公里，两家店会互相分客人');
  if (rentBurden > 0.12) risks.push('月租 ' + _expPrepMoney(rentMonthly) + ' 不低，营收跟不上时租金先把利润吃掉');
  if (partial) risks.push('有几项数暂无（客流、同行或外卖覆盖），分数只算了手里有的，签约前要实地蹲点数人头');
  if (typeof cityPace === 'function' && cityPace(city) === 'paused') risks.push(city + '现在是暂停扩张，位置看好了也先别签约');
  return { ok: true, city: city, area: area, kind: kind, areaSqm: areaSqm,
    rentMonthly: rentMonthly, flow: af.flow, comp: af.comp, spend: af.spend,
    nearestOwnKm: nearestOwnKm, nearestOwnName: nearestOwnName,
    score: score, grade: grade, partial: partial, risks: risks, parts: parts };
}
/* 租约谈判结果按位置好坏定：越抢手的位置房东越松口 */
function _expPrepLeaseTerms(score, termYears) {
  var t = score >= 80 ? { freeDays: 60, escalatePct: 3, depositMonths: 2 }
    : score >= 65 ? { freeDays: 45, escalatePct: 4, depositMonths: 2 }
    : { freeDays: 30, escalatePct: 5, depositMonths: 3 };
  t.termYears = [3, 5].indexOf(termYears) >= 0 ? termYears : 5;
  if (t.termYears === 5) t.escalatePct = Math.max(2, t.escalatePct - 1);
  return t;
}
function expPrepStart(city, area, kind) {
  var ev = expPrepScore(city, area, kind);
  if (!ev.ok) return ev;
  /* v3.13：批量扩张计划已经占了这个商圈，筹开不再同商圈双开，
   * 被拦不落筹开账。 */
  var bulk = (typeof PLANS !== 'undefined' ? PLANS : []).find(function (pl) {
    return pl && pl.status === 'active' && pl.city === city && planAreas(pl).indexOf(area) >= 0;
  });
  if (bulk) return { ok: false, reason: city + '·' + area + '已经在批量扩张计划里了，同一商圈不开两家。等那批开完或计划取消再筹开。' };
  var st = expPrepState(true);
  var dup = st.projects.find(function (p) {
    return p.city === city && p.area === area && ['已复盘', '已放弃'].indexOf(p.stage) < 0;
  });
  if (dup) return { ok: false, reason: city + '·' + area + '已经有一家在筹开了，先把那家开出来再说。', project: dup };
  var today = _expPrepDay();
  var p = { id: 'prep-' + (++st.seq), city: city, area: area, kind: ev.kind,
    areaSqm: ev.areaSqm, rentMonthly: ev.rentMonthly, score: ev.score,
    grade: ev.grade, partial: ev.partial,
    parts: ev.parts.map(function (x) { return { label: x.label, score: x.score, basis: x.basis }; }),
    risks: ev.risks, stage: '选址评估', createdDay: today, lease: null,
    build: { budget: Math.round(ev.areaSqm * EXP_PREP_PARAMS.buildPerSqm / 100) * 100,
      days: Math.round(_expPrepClamp(18 + ev.areaSqm / 8, 25, 45)),
      startDay: null, paid: [false, false, false] },
    certs: {}, equipPaid: false, plannedOpenDay: null, paidIdleDays: 0,
    idleBlockedDay: null, spent: 0, depositPaid: 0, storeId: null,
    storeName: '', openDay: null, targetRevenue: 0, reviews: [], closedDay: null };
  st.projects.unshift(p);
  if (st.projects.length > 60) st.projects.length = 60;
  _expPrepFeed(city + '·' + area + '的铺位评估完了：' + ev.score + ' 分（' + ev.grade + '），'
    + ev.areaSqm + '㎡ 做' + ev.kind + '，月租约 ' + _expPrepMoney(ev.rentMonthly) + '。谈得拢就签约。');
  return { ok: true, project: p, eval: ev };
}
function _expPrepFind(id) {
  return expPrepState(false).projects.find(function (p) { return p.id === id; }) || null;
}
function _expPrepFindLive(id) {
  var st = expPrepState(true);
  return st.projects.find(function (p) { return p.id === id; }) || null;
}
/* 工程进度按日子走，但工程款卡着：首付没付不开工，中期款没
 * 付施工队停在半程，日子照样烧免租期。 */
function _expPrepProgress(p, today) {
  if (!p.build.startDay && p.build.startDay !== 0) return 0;
  if (p.build.startDay == null) return 0;
  var raw = Math.floor(_expPrepClamp((today - p.build.startDay) / p.build.days * 100, 0, 100));
  if (!p.build.paid[1]) raw = Math.min(raw, 50);
  if (p.build.paid[2]) return 100;
  return raw;
}
function _expPrepCertView(p, today) {
  var prog = _expPrepProgress(p, today);
  return EXP_PREP_CERTS.map(function (c) {
    var got = p.certs[c.key] || null;
    var status = !got ? '还没办' : today >= got.readyDay ? '已办妥' : '办理中';
    return { key: c.key, name: c.name, days: c.days, fee: c.fee,
      needProgress: c.needProgress, hint: c.hint, status: status,
      appliedDay: got ? got.appliedDay : null,
      readyDay: got ? got.readyDay : null,
      readyText: got ? _expPrepDate(got.readyDay) : '',
      canApply: !got && !!p.lease && prog >= c.needProgress
        && ['装修工程', '开业筹备'].indexOf(p.stage) >= 0,
      waitText: !got && p.lease && prog < c.needProgress
        ? '装修进度到 ' + c.needProgress + '% 才受理（现在 ' + prog + '%）' : '' };
  });
}
/* 空转租金：免租期加预付首月用完还没开业，按天欠租；拖过
 * 起租周年，空转那几天按递增后的月租算（整租，不是增量）。 */
function _expPrepIdleAmount(p, fromDay, days) {
  var total = 0, left = days, day = fromDay;
  while (left > 0) {
    var years = _expPrepRentYears(p, day);
    var segEnd = p.lease ? p.lease.rentStartDay + (years + 1) * 365 : day + left;
    var seg = Math.min(left, Math.max(1, segEnd - day));
    total += seg * Math.round(_expPrepRentAt(p, day) / 30);
    day += seg; left -= seg;
  }
  return total;
}
function _expPrepIdle(p, today) {
  var daily = Math.round(_expPrepRentAt(p, today) / 30);
  if (!p.lease || ['装修工程', '开业筹备'].indexOf(p.stage) < 0) {
    return { daily: daily, dueDays: 0, due: 0 };
  }
  var elapsed = Math.max(0, today - p.lease.prepaidThroughDay);
  var dueDays = Math.max(0, elapsed - p.paidIdleDays);
  var due = dueDays ? _expPrepIdleAmount(p, p.lease.prepaidThroughDay + p.paidIdleDays, dueDays) : 0;
  return { daily: daily, dueDays: dueDays, due: due };
}
/* 开业后递增差额：日租金已按基础月租扣，满周年后每天只补
 * (当年月租 - 基础月租)/30。逐日打开与快进一次算清同一笔；
 * 现金不够先补够得着的天数，被大事门拦下就欠着摆在卡上。 */
function _expPrepEscDue(p, today) {
  var none = { dueDays: 0, due: 0, fromDay: null, throughDay: null };
  if (!p.lease || !(p.lease.escalatePct > 0)) return none;
  if (['爬坡跟踪', '已复盘'].indexOf(p.stage) < 0) return none;
  var startDay = Math.max(p.openDay || p.lease.rentStartDay, p.lease.rentStartDay + 365);
  var settled = p.lease.escSettledThroughDay;
  if (settled == null) settled = Math.max(startDay, today - 365) - 1; /* 旧账最多回补一年 */
  var throughDay = today - 1;
  if (throughDay <= settled) return none;
  var fromDay = Math.max(settled + 1, startDay);
  if (throughDay < fromDay) return { dueDays: 0, due: 0, fromDay: fromDay, throughDay: throughDay };
  var base = _expPrepBaseRent(p), total = 0, day = fromDay;
  while (day <= throughDay) {
    var years = _expPrepRentYears(p, day);
    var segEnd = Math.min(throughDay, p.lease.rentStartDay + (years + 1) * 365 - 1);
    total += (segEnd - day + 1) * (_expPrepRentAt(p, day) - base) / 30;
    day = segEnd + 1;
  }
  return { dueDays: throughDay - fromDay + 1, due: Math.round(total),
    fromDay: fromDay, throughDay: throughDay };
}
function _expPrepEscAmountForDays(p, fromDay, days) {
  var base = _expPrepBaseRent(p), total = 0, left = days, day = fromDay;
  while (left > 0) {
    var years = _expPrepRentYears(p, day);
    var segEnd = p.lease.rentStartDay + (years + 1) * 365;
    var seg = Math.min(left, Math.max(1, segEnd - day));
    total += seg * (_expPrepRentAt(p, day) - base) / 30;
    day += seg; left -= seg;
  }
  return Math.round(total);
}
/* 懒结算：打开这页或办下一件事时，欠着的空转租金与开业后
 * 递增差额按天真扣（现金够几天的先扣几天）；大事聚合满线被
 * 拦就先欠着，账摆在卡上，老板确认后一笔结清。同一天被拦
 * 不反复敲门。 */
function expPrepTick(day) {
  var out = { charged: [] };
  if (!_expPrepHasState()) return out;
  var today = day == null ? _expPrepDay() : Math.floor(+day);
  if (!isFinite(today)) today = _expPrepDay();
  var st = expPrepState(true);
  st.projects.forEach(function (p) {
    if (p.lease && p.stage !== '已放弃') {
      p.rentMonthly = _expPrepRentAt(p, today);
      if (p.storeId != null) {
        try {
          var store = ((GAME.state.stores && GAME.state.stores.list) || [])
            .find(function (x) { return x && String(x.id) === String(p.storeId); });
          if (store && store.status !== '已关店') store.rentMonthly = p.rentMonthly;
        } catch (e) {}
      }
    }
    var cash = 0;
    try { cash = _expPrepNum(GAME.state.money.cash) || 0; } catch (e) {}
    var idle = _expPrepIdle(p, today);
    if (idle.due && p.idleBlockedDay !== today) {
      var payDays = idle.dueDays;
      while (payDays > 0 && _expPrepIdleAmount(p, p.lease.prepaidThroughDay + p.paidIdleDays, payDays) > cash) payDays--;
      if (payDays > 0) {
        var idleCost = _expPrepIdleAmount(p, p.lease.prepaidThroughDay + p.paidIdleDays, payDays);
        var pay = _expPrepPay(idleCost, p.city + '·' + p.area + '新店空转租金', {});
        if (!pay.ok) { p.idleBlockedDay = today; }
        else {
          p.paidIdleDays += payDays;
          p.spent += pay.cost;
          out.charged.push({ id: p.id, days: payDays, cost: pay.cost });
          _expPrepFeed(p.city + '·' + p.area + '的铺子还没开业，免租期和预付租金已经用完，'
            + '空转 ' + payDays + ' 天的租金 ' + _expPrepMoney(pay.cost) + ' 已经扣了。拖一天，多扣 '
            + _expPrepMoney(idle.daily) + '。');
        }
      }
    }
    var esc = _expPrepEscDue(p, today);
    if (esc.due > 0 && p.lease.escBlockedDay !== today) {
      try { cash = _expPrepNum(GAME.state.money.cash) || 0; } catch (e) {}
      var escDays = esc.dueDays;
      while (escDays > 0 && _expPrepEscAmountForDays(p, esc.fromDay, escDays) > cash) escDays--;
      if (escDays > 0) {
        var escCost = _expPrepEscAmountForDays(p, esc.fromDay, escDays);
        var escPay = _expPrepPay(escCost,
          p.city + '·' + p.area + '店租金递增差额', {});
        if (!escPay.ok) { p.lease.escBlockedDay = today; }
        else {
          p.lease.escSettledThroughDay = esc.fromDay + escDays - 1;
          p.spent += escPay.cost;
          out.charged.push({ id: p.id, days: escDays, cost: escPay.cost, escalation: true });
          _expPrepFeed(p.city + '·' + p.area + '店的租约满一年递增了，现在月租 '
            + _expPrepMoney(p.rentMonthly) + '。日租金照旧扣基础那份，递增的差额 '
            + escDays + ' 天共 ' + _expPrepMoney(escPay.cost) + ' 已经补扣。');
        }
      }
    }
  });
  return out;
}
function expPrepPayEscalation(id, opts) {
  opts = opts || {};
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  var today = _expPrepDay();
  if (!opts.founderConfirmed) expPrepTick(today);
  var esc = _expPrepEscDue(p, today);
  if (!esc.due) return { ok: false, reason: '眼下没有欠着的租金递增差额。' };
  var pay = _expPrepPay(esc.due, p.city + '·' + p.area + '店租金递增差额', opts);
  if (!pay.ok) return pay;
  p.lease.escSettledThroughDay = esc.throughDay;
  p.lease.escBlockedDay = null;
  p.spent += pay.cost;
  return { ok: true, cost: pay.cost, days: esc.dueDays, project: _expPrepView(p, today) };
}
function _expPrepNextStep(p, today) {
  if (p.stage === '选址评估') return { act: 'sign', label: '跟房东签约', text: '租约谈妥就签，签约付押金和首月租金' };
  if (p.stage === '装修工程') {
    if (!p.build.paid[0]) return { act: 'build0', label: '付工程首付开工', text: '首付到了施工队才进场' };
    var prog = _expPrepProgress(p, today);
    if (!p.build.paid[1] && prog >= 50) return { act: 'build1', label: '付工程中期款', text: '中期款没付，施工队停在半程，免租期照样在烧' };
    if (!p.build.paid[2] && prog >= 100) return { act: 'build2', label: '付工程尾款验收', text: '装修做完了，付尾款验收交付' };
    var certs = _expPrepCertView(p, today);
    var can = certs.find(function (c) { return c.canApply; });
    if (can) return { act: 'cert', arg: can.key, label: '办' + can.name, text: can.hint + '，约 ' + can.days + ' 天办妥' };
    return { act: '', label: '', text: '装修进度 ' + prog + '%，证照跟着进度办' };
  }
  if (p.stage === '开业筹备') {
    var certs2 = _expPrepCertView(p, today);
    var can2 = certs2.find(function (c) { return c.canApply; });
    if (can2) return { act: 'cert', arg: can2.key, label: '办' + can2.name, text: can2.hint + '，约 ' + can2.days + ' 天办妥' };
    var waiting = certs2.find(function (c) { return c.status === '办理中'; });
    if (waiting) return { act: '', label: '', text: waiting.name + '办理中，预计 ' + waiting.readyText + ' 办妥' };
    if (!p.equipPaid) return { act: 'equip', label: '设备进场', text: '后厨设备和首批家当进场，付 ' + _expPrepMoney(EXP_PREP_PARAMS.equipCost) };
    var idle = _expPrepIdle(p, today);
    if (idle.due > 0) return { act: 'idle', label: '结清空转租金', text: '还欠 ' + idle.dueDays + ' 天空转租金 ' + _expPrepMoney(idle.due) + '，结清才能开门' };
    return { act: 'open', label: '正式开业', text: '证照齐、设备齐，可以开门迎客了' };
  }
  if (p.stage === '爬坡跟踪') {
    var due = EXP_PREP_PARAMS.reviewDays.find(function (m) {
      return today >= p.openDay + m && !p.reviews.some(function (r) { return r.milestone === m; });
    });
    if (due) return { act: 'review', label: '做开业满 ' + due + ' 天复盘', text: '拿这家店当下的日营业额对开业预期' };
    var next = EXP_PREP_PARAMS.reviewDays.find(function (m) {
      return !p.reviews.some(function (r) { return r.milestone === m; });
    });
    return { act: '', label: '', text: next ? '下一次复盘在 ' + _expPrepDate(p.openDay + next) : '' };
  }
  return { act: '', label: '', text: p.stage === '已复盘' ? '爬坡复盘做完了，这家店交给运营盯日常' : '这个铺位已经放下了' };
}
function _expPrepView(p, today) {
  var prog = _expPrepProgress(p, today);
  var idle = _expPrepIdle(p, today);
  var terms = p.lease || _expPrepLeaseTerms(p.score, 5);
  var countdown = p.plannedOpenDay != null ? p.plannedOpenDay - today : null;
  return { id: p.id, city: p.city, area: p.area, kind: p.kind,
    name: p.storeName || ('行无疆·' + p.area + '店'),
    areaSqm: p.areaSqm, rentMonthly: _expPrepRentAt(p, today), score: p.score,
    grade: p.grade, partial: p.partial, parts: p.parts, risks: p.risks,
    stage: p.stage, createdText: _expPrepDate(p.createdDay),
    lease: p.lease ? { signedText: _expPrepDate(p.lease.signedDay),
      freeDays: p.lease.freeDays, termYears: p.lease.termYears,
      escalatePct: p.lease.escalatePct, depositMonths: p.lease.depositMonths,
      rentStartText: _expPrepDate(p.lease.rentStartDay),
      prepaidThroughText: _expPrepDate(p.lease.prepaidThroughDay),
      endText: _expPrepDate(p.lease.endDay), depositPaid: p.depositPaid,
      baseRentMonthly: _expPrepBaseRent(p),
      escalationDue: _expPrepEscDue(p, today).due,
      escalationDueDays: _expPrepEscDue(p, today).dueDays } : null,
    leasePreview: p.lease ? null : { freeDays: terms.freeDays,
      termYears: terms.termYears, escalatePct: terms.escalatePct,
      depositMonths: terms.depositMonths,
      signPay: p.rentMonthly * (terms.depositMonths + 1) },
    build: { budget: p.build.budget, days: p.build.days, progress: prog,
      paid: p.build.paid.slice(),
      pays: EXP_PREP_PARAMS.buildPay.map(function (r) { return Math.round(p.build.budget * r); }),
      startText: p.build.startDay != null ? _expPrepDate(p.build.startDay) : '' },
    certs: _expPrepCertView(p, today),
    equipPaid: p.equipPaid, equipCost: EXP_PREP_PARAMS.equipCost,
    plannedOpenDay: p.plannedOpenDay,
    plannedOpenText: p.plannedOpenDay != null ? _expPrepDate(p.plannedOpenDay) : '',
    countdownDays: countdown,
    countdownText: countdown == null ? ''
      : countdown > 0 ? '离计划开业还有 ' + countdown + ' 天'
      : countdown === 0 ? '计划今天开业'
      : '已经比计划晚了 ' + (-countdown) + ' 天',
    idle: idle, spent: p.spent, storeId: p.storeId,
    openText: p.openDay != null ? _expPrepDate(p.openDay) : '',
    targetRevenue: p.targetRevenue, reviews: p.reviews,
    nextStep: _expPrepNextStep(p, today) };
}
function expPrepInfo() {
  var today = _expPrepDay();
  expPrepTick(today);
  var st = expPrepState(false);
  return { ok: true, day: today, dateText: _expPrepDate(today),
    projects: st.projects.map(function (p) { return _expPrepView(p, today); }),
    activeCount: st.projects.filter(function (p) {
      return ['已复盘', '已放弃'].indexOf(p.stage) < 0;
    }).length };
}
function expPrepSign(id, opts) {
  opts = opts || {};
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  if (p.stage !== '选址评估') return { ok: false, reason: '这个铺位已经签过约了。' };
  if (typeof cityPace === 'function' && cityPace(p.city) === 'paused') {
    return { ok: false, reason: p.city + '现在是暂停扩张，先把节奏改回来再签约。' };
  }
  var today = _expPrepDay();
  var terms = _expPrepLeaseTerms(p.score, opts.termYears);
  var deposit = p.rentMonthly * terms.depositMonths;
  var pay = _expPrepPay(deposit + p.rentMonthly,
    p.city + '·' + p.area + '新店押金与首月租金', opts);
  if (!pay.ok) return pay;
  p.lease = { signedDay: today, freeDays: terms.freeDays,
    termYears: terms.termYears, escalatePct: terms.escalatePct,
    depositMonths: terms.depositMonths,
    baseRentMonthly: p.rentMonthly, escSettledThroughDay: null, escBlockedDay: null,
    rentStartDay: today + terms.freeDays,
    prepaidThroughDay: today + terms.freeDays + 30,
    endDay: today + terms.termYears * 365 };
  p.depositPaid = deposit;
  p.spent += pay.cost;
  p.stage = '装修工程';
  p.plannedOpenDay = today + p.build.days + 3;
  _expPrepFeed(p.city + '·' + p.area + '的铺子签下来了：租期 ' + terms.termYears
    + ' 年、免租 ' + terms.freeDays + ' 天、租金每年递增 ' + terms.escalatePct
    + '%，押金和首月租金一共付了 ' + _expPrepMoney(pay.cost)
    + '。计划 ' + _expPrepDate(p.plannedOpenDay) + ' 开业，免租期别浪费。');
  return { ok: true, cost: pay.cost, deposit: deposit, terms: terms,
    project: _expPrepView(p, today) };
}
function expPrepBuildPay(id, phase, opts) {
  opts = opts || {};
  phase = Math.floor(+phase);
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  if (p.stage !== '装修工程' || [0, 1, 2].indexOf(phase) < 0) {
    return { ok: false, reason: '眼下不在付工程款的时候。' };
  }
  if (p.build.paid[phase]) return { ok: false, reason: '这一笔工程款已经付过了。' };
  if (phase > 0 && !p.build.paid[phase - 1]) return { ok: false, reason: '工程款按首付、中期、尾款的顺序付。' };
  var today = _expPrepDay();
  var prog = _expPrepProgress(p, today);
  if (phase === 1 && prog < 50) return { ok: false, reason: '装修还没到半程（现在 ' + prog + '%），中期款等进度到了再付。' };
  if (phase === 2 && prog < 100) return { ok: false, reason: '装修还没做完（现在 ' + prog + '%），尾款验收时再付。' };
  var amount = Math.round(p.build.budget * EXP_PREP_PARAMS.buildPay[phase]);
  var label = ['工程首付', '工程中期款', '工程尾款'][phase];
  var pay = _expPrepPay(amount, p.city + '·' + p.area + '新店' + label, opts);
  if (!pay.ok) return pay;
  p.build.paid[phase] = true;
  p.spent += pay.cost;
  if (phase === 0) p.build.startDay = today;
  if (phase === 2) p.stage = '开业筹备';
  _expPrepFeed(p.city + '·' + p.area + '新店' + label + ' ' + _expPrepMoney(amount) + ' 付了。'
    + (phase === 0 ? '施工队进场，工期约 ' + p.build.days + ' 天。'
      : phase === 1 ? '施工队继续赶工。' : '装修验收交付，转入开业筹备。'));
  return { ok: true, cost: pay.cost, phase: phase, project: _expPrepView(p, today) };
}
function expPrepCertApply(id, key, opts) {
  opts = opts || {};
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  var cert = EXP_PREP_CERTS.find(function (c) { return c.key === key; });
  if (!cert) return { ok: false, reason: '没这张证要办。' };
  var today = _expPrepDay();
  var view = _expPrepCertView(p, today).find(function (c) { return c.key === key; });
  if (view.status !== '还没办') return { ok: false, reason: cert.name + '已经' + (view.status === '已办妥' ? '办妥了' : '在办了') + '。' };
  if (!view.canApply) {
    return { ok: false, reason: !p.lease ? '先签约，再办证照。'
      : view.waitText || '眼下还办不了这张证。' };
  }
  var pay = _expPrepPay(cert.fee, p.city + '·' + p.area + '新店' + cert.name + '办理费', opts);
  if (!pay.ok) return pay;
  p.certs[key] = { appliedDay: today, readyDay: today + cert.days, fee: cert.fee };
  p.spent += pay.cost;
  _expPrepFeed(p.city + '·' + p.area + '新店的' + cert.name + '送去办了，花了 '
    + _expPrepMoney(cert.fee) + '，预计 ' + _expPrepDate(today + cert.days) + ' 办妥。');
  return { ok: true, cost: pay.cost, readyDay: today + cert.days,
    readyText: _expPrepDate(today + cert.days), project: _expPrepView(p, today) };
}
function expPrepEquip(id, opts) {
  opts = opts || {};
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  if (p.stage !== '开业筹备') return { ok: false, reason: '装修验收交付后，设备才进场。' };
  if (p.equipPaid) return { ok: false, reason: '设备已经进场了。' };
  var pay = _expPrepPay(EXP_PREP_PARAMS.equipCost,
    p.city + '·' + p.area + '新店设备进场', opts);
  if (!pay.ok) return pay;
  p.equipPaid = true;
  p.spent += pay.cost;
  _expPrepFeed(p.city + '·' + p.area + '新店的后厨设备进场了，花了 '
    + _expPrepMoney(pay.cost) + '，店里就差证照齐了开门。');
  return { ok: true, cost: pay.cost, project: _expPrepView(p, _expPrepDay()) };
}
function expPrepPayIdle(id, opts) {
  opts = opts || {};
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  var today = _expPrepDay();
  if (!opts.founderConfirmed) expPrepTick(today);
  var idle = _expPrepIdle(p, today);
  if (!idle.due) return { ok: false, reason: '眼下没有欠着的空转租金。' };
  var cash = 0;
  try { cash = _expPrepNum(GAME.state.money.cash) || 0; } catch (e) {}
  var payDays = idle.dueDays;
  while (payDays > 0 && _expPrepIdleAmount(p, p.lease.prepaidThroughDay + p.paidIdleDays, payDays) > cash) payDays--;
  if (payDays <= 0) {
    return { ok: false, reason: 'cash', cost: idle.due,
      text: '账上现金不够结清空转租金（欠 ' + _expPrepMoney(idle.due) + '），什么都没动。' };
  }
  var pay = _expPrepPay(_expPrepIdleAmount(p, p.lease.prepaidThroughDay + p.paidIdleDays, payDays),
    p.city + '·' + p.area + '新店空转租金', opts);
  if (!pay.ok) return pay;
  p.paidIdleDays += payDays;
  p.spent += pay.cost;
  p.idleBlockedDay = null;
  var left = _expPrepIdle(p, today);
  return { ok: true, cost: pay.cost, days: payDays, leftDue: left.due,
    project: _expPrepView(p, today) };
}
function expPrepOpen(id, opts) {
  opts = opts || {};
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  if (p.stage !== '开业筹备') return { ok: false, reason: '还没到开业筹备这一步，开不了门。' };
  var today = _expPrepDay();
  expPrepTick(today);
  var certs = _expPrepCertView(p, today);
  var notReady = certs.filter(function (c) { return c.status !== '已办妥'; });
  if (notReady.length) {
    return { ok: false, reason: notReady.map(function (c) {
      return c.name + (c.status === '办理中' ? '预计 ' + c.readyText + ' 办妥' : '还没办');
    }).join('，') + '，证照不齐不能开门。' };
  }
  if (!p.equipPaid) return { ok: false, reason: '设备还没进场，开门也做不了生意。' };
  var idle = _expPrepIdle(p, today);
  if (idle.due > 0) {
    return { ok: false, reason: '还欠 ' + idle.dueDays + ' 天空转租金 '
      + _expPrepMoney(idle.due) + '，结清了再开门。' };
  }
  /* 开业兜底：批量计划/已开门店同城同商圈同名，不重复开 */
  var bulkOpen = (typeof PLANS !== 'undefined' ? PLANS : []).find(function (pl) {
    return pl && pl.status === 'active' && pl.city === p.city && planAreas(pl).indexOf(p.area) >= 0;
  });
  if (bulkOpen) return { ok: false, reason: p.city + '·' + p.area + '已经在批量扩张计划里了，同一商圈不开两家。' };
  var storeName = (typeof BRAND !== 'undefined' ? BRAND : '行无疆') + '·' + p.area + '店';
  var dupStore = (((typeof GAME !== 'undefined' && GAME.state.stores && GAME.state.stores.list) || []))
    .find(function (x) { return x && x.city === p.city && x.zone === p.area && x.name === storeName && x.status !== '已关店'; });
  if (dupStore) return { ok: false, reason: storeName + '已经开着了，同一商圈不开同名的第二家。' };
  var st = expPrepState(true);
  var mgrPool = ['赵明轩', '何丽娜', '马俊杰', '朱晓燕', '胡文斌', '郭雪梅', '林志鹏', '罗美玲'];
  var coord = cityCoord(p.city, st.seq * 11 + 5);
  var target = Math.round(4500 + p.score * 30);
  var storeId = 900000 + st.seq;
  var existingIds = {};
  (((typeof GAME !== 'undefined' && GAME.state.stores && GAME.state.stores.list) || []))
    .forEach(function (x) { if (x) existingIds[String(x.id)] = true; });
  while (existingIds[String(storeId)]) { st.seq++; storeId = 900000 + st.seq; }
  var store = { id: storeId,
    name: storeName,
    city: p.city, zone: p.area, kind: p.kind, brandId: 'main',
    revenue: target, profit: Math.round(target * 0.09), rating: 4.3,
    staff: 12, status: '营业中', lat: coord[0], lng: coord[1],
    mgr: mgrPool[st.seq % mgrPool.length], area: p.areaSqm,
    seats: Math.max(16, Math.round(p.areaSqm / 3)),
    open: gameDateStr(), openDay: today,
    lease: _expPrepDate(p.lease.endDay) + '到期',
    rentMonthly: _expPrepRentAt(p, today), health: 88, cert: '齐全' };
  GAME.mut.stores.addMany([store]);
  try { if (typeof custSeedNewStores === 'function') custSeedNewStores(); } catch (e) {}
  p.stage = '爬坡跟踪';
  if (p.lease && p.lease.escSettledThroughDay == null) p.lease.escSettledThroughDay = today - 1;
  p.rentMonthly = store.rentMonthly;
  p.storeId = store.id;
  p.storeName = store.name;
  p.openDay = today;
  p.targetRevenue = target;
  var late = p.plannedOpenDay != null ? today - p.plannedOpenDay : 0;
  _expPrepFeed(store.name + '正式开业了。选址 ' + p.score + ' 分，筹开一共花了 '
    + _expPrepMoney(p.spent) + (late > 0 ? '，比计划晚了 ' + late + ' 天' : '，赶在计划日子前开的门')
    + '。开业预期日营业额 ' + _expPrepMoney(target) + '，满 30 天回来复盘。');
  try { firePlanToast('🏪', store.name + '正式营业！', '筹开花了 ' + _expPrepMoney(p.spent) + ' · 全国门店 ' + GAME_STORES + ' 家'); } catch (e) {}
  return { ok: true, store: store, targetRevenue: target,
    project: _expPrepView(p, today) };
}
function expPrepReview(id) {
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  if (p.stage !== '爬坡跟踪') return { ok: false, reason: '这家店不在爬坡跟踪的时候。' };
  var today = _expPrepDay();
  var milestone = EXP_PREP_PARAMS.reviewDays.find(function (m) {
    return today >= p.openDay + m && !p.reviews.some(function (r) { return r.milestone === m; });
  });
  if (!milestone) return { ok: false, reason: '还没到复盘的日子，下一次在'
    + _expPrepDate(p.openDay + (EXP_PREP_PARAMS.reviewDays.find(function (m) {
      return !p.reviews.some(function (r) { return r.milestone === m; });
    }) || 90)) + '。' };
  var store = null;
  try {
    store = ((GAME.state.stores && GAME.state.stores.list) || [])
      .find(function (s) { return s && String(s.id) === String(p.storeId); }) || null;
  } catch (e) {}
  var revenue = store ? Math.max(0, Math.round(_expPrepNum(store.revenue) || 0)) : 0;
  var attainment = p.targetRevenue > 0 ? Math.round(revenue / p.targetRevenue * 100) : 0;
  var verdict = attainment >= 90 ? '站稳了，营收对得上开业预期'
    : attainment >= 70 ? '还在爬坡，离预期差一截，盯紧回头客和外卖'
    : '没站稳，营收离预期差得远，要复盘选址和品类对不对路';
  var rec = { milestone: milestone, day: today, revenue: revenue,
    attainment: attainment, verdict: verdict };
  p.reviews.push(rec);
  if (milestone === 90) p.stage = '已复盘';
  _expPrepFeed(p.storeName + '开业满 ' + milestone + ' 天复盘：日营业额 '
    + _expPrepMoney(revenue) + '，是开业预期的 ' + attainment + '%。' + verdict + '。');
  return { ok: true, review: rec, project: _expPrepView(p, today) };
}
function expPrepAbandon(id, opts) {
  opts = opts || {};
  var p = _expPrepFindLive(id);
  if (!p) return { ok: false, reason: '没找到这个筹开项目，先刷新再看。' };
  if (['选址评估', '装修工程', '开业筹备'].indexOf(p.stage) < 0) {
    return { ok: false, reason: '这家店已经开门了，放下铺位谈不上，关店走关店的规矩。' };
  }
  var today = _expPrepDay();
  var cost = 0;
  if (p.lease) {
    expPrepTick(today);
    var idle = _expPrepIdle(p, today);
    cost = _expPrepRentAt(p, today) * EXP_PREP_PARAMS.penaltyMonths + idle.due;
    var pay = _expPrepPay(cost, p.city + '·' + p.area + '新店退租违约金与空转租金', opts);
    if (!pay.ok) return pay;
    p.spent += pay.cost;
    if (idle.dueDays) p.paidIdleDays += idle.dueDays;
  }
  p.stage = '已放弃';
  p.closedDay = today;
  _expPrepFeed(p.city + '·' + p.area + '的铺位放下了。'
    + (p.lease ? '退租违约金和空转租金一共付了 ' + _expPrepMoney(cost)
      + '，押金 ' + _expPrepMoney(p.depositPaid) + ' 按合同不退。'
      : '还没签约，没花钱。'));
  return { ok: true, cost: cost, project: _expPrepView(p, today) };
}
/* ---- 界面：拓展建设中心工作台的「新店筹开」卡 ---- */
var _expPrepViewState = { city: '广州', area: null, kind: '快餐', msg: '' };
function expPrepHTML(info) {
  info = info && info.ok ? info : expPrepInfo();
  var v = _expPrepViewState;
  if (!PLAN_CITIES[v.city]) v.city = '广州';
  if (!v.area || PLAN_CITIES[v.city].indexOf(v.area) < 0) v.area = PLAN_CITIES[v.city][0];
  if (STORE_KINDS.indexOf(v.kind) < 0) v.kind = '快餐';
  var row = function (k, val) { return '<div class="kvR"><span>' + k + '</span><b>' + val + '</b></div>'; };
  var cityOpts = Object.keys(PLAN_CITIES).map(function (c) {
    return '<option' + (c === v.city ? ' selected' : '') + '>' + c + '</option>';
  }).join('');
  var areaOpts = PLAN_CITIES[v.city].map(function (a) {
    return '<option' + (a === v.area ? ' selected' : '') + '>' + a + '</option>';
  }).join('');
  var kindOpts = STORE_KINDS.map(function (k) {
    return '<option' + (k === v.kind ? ' selected' : '') + '>' + k + '</option>';
  }).join('');
  var h = '<h4>新店筹开</h4>'
    + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:10px">一家店一家店地开：先评估铺位，谈下租约，装修按进度付款，证照跟着办，免租期用完还没开门，空转租金按天扣。开业后满 30、60、90 天各复盘一次，看这家店站没站稳。今天是 ' + info.dateText + '。</div>'
    + '<div class="formGrid"><div><label>城市</label><select id="expPrepCity">' + cityOpts + '</select></div>'
    + '<div><label>商圈</label><select id="expPrepArea">' + areaOpts + '</select></div>'
    + '<div><label>业态</label><select id="expPrepKind">' + kindOpts + '</select></div></div>'
    + '<button class="actBtn" data-exp-prep-act="start">评估这个铺位并立项</button>'
    + '<div id="expPrepMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px">' + _expPrepEsc(v.msg) + '</div>';
  if (!info.projects.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:10px">还没有在筹开的店。挑个商圈评估一下，分数和租金摆在眼前，再决定签不签。</div>';
  }
  h += info.projects.map(function (p) {
    var s = '<div style="border-top:1px solid rgba(255,255,255,.08);margin-top:12px;padding-top:12px">'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="font-size:14px;font-weight:900;color:#FFF3D6">'
      + _expPrepEsc(p.city) + '·' + _expPrepEsc(p.area) + '（' + _expPrepEsc(p.kind) + ' ' + p.areaSqm + '㎡）</div>'
      + '<span class="pill mid">' + p.stage + '</span>'
      + '<span style="font-size:12px;color:var(--mut);font-weight:700">选址 ' + p.score + ' 分 · ' + _expPrepEsc(p.grade)
      + (p.partial ? '（有几项数暂无）' : '') + ' · 月租 ' + _expPrepMoney(p.rentMonthly) + '</span></div>';
    s += '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">'
      + p.parts.map(function (x) { return x.label + ' ' + x.score + ' 分（' + _expPrepEsc(x.basis) + '）'; }).join(' · ') + '</div>';
    if (p.risks.length) s += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">要当心：' + _expPrepEsc(p.risks.join('；')) + '。</div>';
    if (p.leasePreview) {
      s += row('房东开出的条件', '租期 ' + p.leasePreview.termYears + ' 年 · 免租 ' + p.leasePreview.freeDays
        + ' 天 · 租金每年递增 ' + p.leasePreview.escalatePct + '% · 押 ' + p.leasePreview.depositMonths + ' 付 1');
      s += row('签约要付', _expPrepMoney(p.leasePreview.signPay) + '（押金加首月租金）');
      s += row('装修预算', _expPrepMoney(p.build.budget) + '，工期约 ' + p.build.days + ' 天，设备另备 ' + _expPrepMoney(p.equipCost));
    }
    if (p.lease) {
      s += row('租约', p.lease.signedText + ' 签 · 租期 ' + p.lease.termYears + ' 年（' + p.lease.endText
        + ' 到期）· 免租 ' + p.lease.freeDays + ' 天 · 每年递增 ' + p.lease.escalatePct + '% · 押金 ' + _expPrepMoney(p.lease.depositPaid));
      s += row('租金从哪天算', p.lease.rentStartText + ' 起租，预付的首月租金用到 ' + p.lease.prepaidThroughText);
    }
    if (p.plannedOpenText && ['装修工程', '开业筹备'].indexOf(p.stage) >= 0) {
      s += row('计划开业', p.plannedOpenText + ' · ' + p.countdownText);
    }
    if (['装修工程', '开业筹备', '爬坡跟踪', '已复盘'].indexOf(p.stage) >= 0) {
      s += '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:8px">装修进度 ' + p.build.progress + '%'
        + '（首付 ' + _expPrepMoney(p.build.pays[0]) + (p.build.paid[0] ? ' 已付' : ' 未付')
        + ' · 中期 ' + _expPrepMoney(p.build.pays[1]) + (p.build.paid[1] ? ' 已付' : ' 未付')
        + ' · 尾款 ' + _expPrepMoney(p.build.pays[2]) + (p.build.paid[2] ? ' 已付' : ' 未付') + '）</div>'
        + '<div class="bar2 blue"><i style="width:' + p.build.progress + '%"></i></div>';
      s += p.certs.map(function (c) {
        return row(c.name, c.status + (c.status === '办理中' ? ' · 预计 ' + c.readyText + ' 办妥' : '')
          + (c.waitText ? ' · ' + c.waitText : '') + ' · 办理费 ' + _expPrepMoney(c.fee));
      }).join('');
      s += row('设备', p.equipPaid ? '已进场' : '还没进场（' + _expPrepMoney(p.equipCost) + '）');
    }
    if (p.lease && p.lease.escalationDue > 0) {
      s += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">租约递增后现在月租 '
        + _expPrepMoney(p.rentMonthly) + '，还欠递增差额 ' + _expPrepMoney(p.lease.escalationDue) + '。</div>';
    }
    if (p.idle.due > 0) {
      s += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">铺子空转欠租 '
        + p.idle.dueDays + ' 天、' + _expPrepMoney(p.idle.due) + '，再拖一天多扣 ' + _expPrepMoney(p.idle.daily) + '。</div>';
    }
    if (p.openText) {
      s += row('开业', p.openText + ' · 开业预期日营业额 ' + _expPrepMoney(p.targetRevenue));
      s += p.reviews.map(function (r) {
        return row('开业满 ' + r.milestone + ' 天复盘', '日营业额 ' + _expPrepMoney(r.revenue)
          + '，是预期的 ' + r.attainment + '% · ' + _expPrepEsc(r.verdict));
      }).join('');
    }
    s += row('这个项目已花', _expPrepMoney(p.spent));
    var ns = p.nextStep;
    s += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">';
    if (ns.act) {
      s += '<button class="actBtn" data-exp-prep-act="' + ns.act + '" data-id="' + p.id + '"'
        + (ns.arg ? ' data-arg="' + ns.arg + '"' : '') + '>' + _expPrepEsc(ns.label) + '</button>';
    }
    p.certs.forEach(function (c) {
      if (c.canApply && !(ns.act === 'cert' && ns.arg === c.key)) {
        s += '<button class="actBtn blue" data-exp-prep-act="cert" data-id="' + p.id + '" data-arg="' + c.key + '">办' + c.name + ' ' + _expPrepMoney(c.fee) + '</button>';
      }
    });
    if (p.lease && p.lease.escalationDue > 0) {
      s += '<button class="actBtn blue" data-exp-prep-act="escrent" data-id="' + p.id + '">结清递增差额 ' + _expPrepMoney(p.lease.escalationDue) + '</button>';
    }
    if (p.idle.due > 0 && ns.act !== 'idle') {
      s += '<button class="actBtn blue" data-exp-prep-act="idle" data-id="' + p.id + '">结清空转租金 ' + _expPrepMoney(p.idle.due) + '</button>';
    }
    if (['选址评估', '装修工程', '开业筹备'].indexOf(p.stage) >= 0) {
      s += '<button class="actBtn red" data-exp-prep-act="abandon" data-id="' + p.id + '">放下这个铺位</button>';
    }
    if (ns.text) s += '<span style="font-size:12px;color:var(--mut);font-weight:700">' + _expPrepEsc(ns.text) + '</span>';
    s += '</div></div>';
    return s;
  }).join('');
  return h;
}
function expPrepBind(el, redraw) {
  if (!el || !el.querySelectorAll) return;
  var citySel = el.querySelector('#expPrepCity');
  var areaSel = el.querySelector('#expPrepArea');
  var kindSel = el.querySelector('#expPrepKind');
  if (citySel) citySel.addEventListener('change', function () {
    _expPrepViewState.city = citySel.value;
    _expPrepViewState.area = PLAN_CITIES[citySel.value][0];
    redraw();
  });
  if (areaSel) areaSel.addEventListener('change', function () { _expPrepViewState.area = areaSel.value; });
  if (kindSel) kindSel.addEventListener('change', function () { _expPrepViewState.kind = kindSel.value; });
  el.querySelectorAll('[data-exp-prep-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.dataset.expPrepAct, id = b.dataset.id, arg = b.dataset.arg;
      var run = function (opts) {
        if (act === 'start') return expPrepStart(_expPrepViewState.city, _expPrepViewState.area, _expPrepViewState.kind);
        if (act === 'sign') return expPrepSign(id, opts);
        if (act === 'build0') return expPrepBuildPay(id, 0, opts);
        if (act === 'build1') return expPrepBuildPay(id, 1, opts);
        if (act === 'build2') return expPrepBuildPay(id, 2, opts);
        if (act === 'cert') return expPrepCertApply(id, arg, opts);
        if (act === 'equip') return expPrepEquip(id, opts);
        if (act === 'idle') return expPrepPayIdle(id, opts);
        if (act === 'escrent') return expPrepPayEscalation(id, opts);
        if (act === 'open') return expPrepOpen(id, opts);
        if (act === 'review') return expPrepReview(id);
        if (act === 'abandon') {
          if (b.dataset.armed !== '1') {
            b.dataset.armed = '1';
            b.textContent = '确认放下这个铺位';
            _expPrepViewState.msg = '签过约的铺位放下要付退租违约金，押金不退。想好了再点一次。';
            redraw();
            return null;
          }
          return expPrepAbandon(id, opts);
        }
        return null;
      };
      var r = run({});
      if (r && !r.ok && r.needFounderConfirm) {
        var yes = false;
        try {
          yes = typeof window !== 'undefined' && window && typeof window.confirm === 'function'
            ? !!window.confirm(r.reason + '\n\n你确认亲手拍板办这件事吗？') : false;
        } catch (e) {}
        if (yes) r = run({ founderConfirmed: true });
      }
      if (r) {
        _expPrepViewState.msg = r.ok
          ? (act === 'start' ? '✔ 评估完了：' + r.project.city + '·' + r.project.area + ' ' + r.project.score + ' 分，租约条件摆在下面。'
            : act === 'open' ? '✔ ' + r.store.name + '开业了，满 30 天回来复盘。'
            : act === 'review' ? '✔ 复盘做完了：' + r.review.verdict + '。'
            : '✔ 办好了。')
          : (r.text || r.reason || '没办成，再看看。');
      }
      redraw();
    });
  });
}
function expPrepMount(host) {
  if (!host) return;
  var draw = function () {
    host.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px" id="expPrepCard">' + expPrepHTML() + '</div>';
    expPrepBind(host, draw);
  };
  draw();
}
/* 拓展建设中心工作台挂卡（wb.js wbHome 里一行调用，同运营督导卡挂法） */
function wbExpPrepCard(el, d) {
  if (!d || d.id !== 'exp') return;
  var card = document.createElement('div');
  card.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px" id="expPrepCard"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#expPrepCard');
  var draw = function () {
    box.innerHTML = expPrepHTML();
    expPrepBind(box, draw);
  };
  draw();
}
try {
  if (typeof GAME !== 'undefined' && GAME.mut) GAME.mut.expPrep = {
    score: expPrepScore, start: expPrepStart, info: expPrepInfo,
    sign: expPrepSign, buildPay: expPrepBuildPay, certApply: expPrepCertApply,
    equip: expPrepEquip, payIdle: expPrepPayIdle, payEscalation: expPrepPayEscalation, open: expPrepOpen,
    review: expPrepReview, abandon: expPrepAbandon, tick: expPrepTick,
  };
} catch (e) {}

/* ================= 卫星厨房（v3.18 B 组：只做外卖自提的小厨房） =================
 * 真实连锁的外卖卫星店打法：在大店够不着的商圈后巷租一间小铺，
 * 只出外卖和自提单、不设堂食，租金只有正经门店的一截；食品经营
 * 许可挂靠附近自家大店，附近没有自家大店就不许开（资质无处挂靠，
 * 明说拒绝）。开设付简装设备钱加首月租金，之后租金按天真扣，欠租
 * 就停单、现金回来先补扣；关停付半个月租金退租，现金不够也先关
 * 停止损、欠着的钱记在账上慢慢补。
 * 单量只从一处进：satKitchenFactor() 给平台曝光那一处读，与活动、
 * 竞价、自家入口推广共用同一道封顶，堂食来客和口碑都不碰，不双计。
 * 同城开得太密会同品牌内卷：同城第二座起边际增量逐座打六折，离
 * 已有卫星厨房太近再打对折，预览和台账都明说；同商圈已有营业中
 * 的卫星厨房直接拒绝重复开。没开过之前只看页面不落账、不扣钱；
 * 台账随存档走，写坏的读时清洗。 */
var SAT_KITCHEN_PARAMS = {
  areaSqm: 40,          /* 后巷小铺面积 */
  rentPerSqm: 90,       /* 月租 ¥/㎡：无堂食后巷铺，比正经门店的 120 低一截 */
  setupCost: 32000,     /* 简装加设备（灶台、冷柜、打包台），一次付清 */
  anchorRadiusKm: 6,    /* 挂靠大店须在这圈内，太远资质和督导都够不着 */
  baseBoost: 0.04,      /* 第一座约多来 4% 外卖单 */
  decayPerSameCity: 0.6, /* 同城每多一座，边际增量打六折（内卷） */
  nearOtherKm: 1.5,     /* 离已有卫星厨房这么近，覆盖圈大半重叠 */
  nearOtherMul: 0.5,
  boostCap: 0.10,       /* 卫星厨房合计最多多来一成单，再多也不涨 */
  closeFeeMonths: 0.5,  /* 关停退租费：半个月租金 */
};
function _satKitchenDefault() { return { v: 1, seq: 0, list: [] }; }
function _planCityOk(city) {
  return typeof city === 'string'
    && Object.prototype.hasOwnProperty.call(PLAN_CITIES, city)
    && Array.isArray(PLAN_CITIES[city]);
}
function _satKitchenSiteCoord(city, area) {
  var idx = PLAN_CITIES[city].indexOf(area);
  return cityCoord(city, idx * 7 + 3);
}
function _satKitchenNormOne(k) {
  if (!k || typeof k !== 'object' || typeof k.id !== 'string' || !k.id) return null;
  if (!_planCityOk(k.city) || PLAN_CITIES[k.city].indexOf(k.area) < 0) return null;
  if (['营业中', '已关停'].indexOf(k.status) < 0) return null;
  var areaSqm = Math.round(_expPrepClamp(_expPrepNumOr(k.areaSqm, SAT_KITCHEN_PARAMS.areaSqm), 20, 80));
  /* 月租不低于面积口径：坏档把月租改小/改 0 也不能白占铺子 */
  var rentFloor = areaSqm * SAT_KITCHEN_PARAMS.rentPerSqm;
  var coord = _satKitchenSiteCoord(k.city, k.area);
  var openDay = Math.max(0, Math.floor(_expPrepNumOr(k.openDay, 0)));
  return { id: k.id.slice(0, 40), city: k.city, area: k.area,
    lat: coord[0], lng: coord[1],
    anchorId: k.anchorId != null ? k.anchorId : null,
    anchorName: String(k.anchorName || '').slice(0, 60),
    anchorDistKm: _expPrepNum(k.anchorDistKm) != null
      ? Math.round(_expPrepClamp(k.anchorDistKm, 0, 100) * 100) / 100 : null,
    areaSqm: areaSqm,
    rentMonthly: Math.round(_expPrepClamp(_expPrepNumOr(k.rentMonthly, rentFloor), rentFloor, 20000)),
    setupCost: Math.round(_expPrepClamp(_expPrepNumOr(k.setupCost, SAT_KITCHEN_PARAMS.setupCost),
      SAT_KITCHEN_PARAMS.setupCost, 500000)),
    openDay: openDay,
    /* 预付至多首月：坏档把预付日写到天边也不能白占铺子免租金 */
    prepaidThroughDay: Math.min(Math.max(openDay - 1,
      Math.floor(_expPrepNumOr(k.prepaidThroughDay, openDay + 29))),
      Math.max(openDay + 29, _expPrepDay() + 29)),
    status: k.status,
    closedDay: _expPrepNum(k.closedDay) != null ? Math.max(0, Math.floor(k.closedDay)) : null,
    dueAmount: Math.max(0, Math.round(_expPrepNumOr(k.dueAmount, 0))),
    spent: Math.max(0, Math.round(_expPrepNumOr(k.spent, 0))),
    blockedDay: _expPrepNum(k.blockedDay) != null ? Math.floor(k.blockedDay) : null,
    arrearsFeedDay: _expPrepNum(k.arrearsFeedDay) != null ? Math.floor(k.arrearsFeedDay) : null };
}
function _satKitchenNorm(st) {
  var out = _satKitchenDefault();
  if (!st || typeof st !== 'object' || Array.isArray(st)) return out;
  out.seq = Math.max(0, Math.floor(_expPrepNumOr(st.seq, 0)));
  var seenId = Object.create(null), seenOpen = Object.create(null);
  out.list = (Array.isArray(st.list) ? st.list : [])
    .map(_satKitchenNormOne).filter(Boolean)
    .filter(function (k) {
      if (seenId[k.id]) return false; /* 重号厨房只留一本账 */
      seenId[k.id] = true;
      if (k.status === '营业中') {
        var spot = k.city + '|' + k.area;
        if (seenOpen[spot]) return false; /* 同商圈重复营业只留一座 */
        seenOpen[spot] = true;
      }
      return true;
    }).slice(0, 40);
  out.list.forEach(function (k) {
    var m = /^sat-(\d+)$/.exec(k.id);
    if (m) out.seq = Math.max(out.seq, +m[1]);
  });
  return out;
}
function _satKitchenHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.satKitchen && typeof GAME.state.cross.satKitchen === 'object'
      && !Array.isArray(GAME.state.cross.satKitchen));
  } catch (e) { return false; }
}
function satKitchenState(create) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _satKitchenDefault();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') {
    if (!create) return _satKitchenDefault();
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cur = GAME.state.cross.satKitchen;
  if (cur && typeof cur === 'object' && !Array.isArray(cur)) {
    var norm = _satKitchenNorm(cur);
    if (!create) return norm;
    /* 原地清洗、保住厨房对象身份，动作中途懒结算不落空账 */
    var byId = Object.create(null);
    (Array.isArray(cur.list) ? cur.list : []).forEach(function (k) {
      if (k && typeof k.id === 'string' && !byId[k.id]) byId[k.id] = k;
    });
    cur.v = 1;
    cur.seq = norm.seq;
    cur.list = norm.list.map(function (nk) {
      var orig = byId[nk.id];
      if (orig) { Object.assign(orig, nk); return orig; }
      return nk;
    });
    return cur;
  }
  var fresh = _satKitchenDefault();
  if (create) GAME.state.cross.satKitchen = fresh;
  return fresh;
}
/* 读档后以存档为准：传存档里的台账（或 undefined 表示旧档没有），
 * 坏数据清洗、原型键不进账；不传参只自愈现有台账。 */
function satKitchenRestore(saved) {
  if (arguments.length === 0) {
    if (_satKitchenHasState()) satKitchenState(true);
    return satKitchenState(false);
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return _satKitchenDefault();
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object') {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.satKitchen = _satKitchenNorm(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.satKitchen;
  }
  return satKitchenState(false);
}
/* 挂靠大店：同城营业中的自家大店里离选址最近的一家。大店看在册
 * 人数、面积或日营业额，任一够格；三样都没记的店按大店算（老账
 * 不误伤）。坐标没记的店只能同城挂靠，距离明说暂无。 */
function _satKitchenIsBigStore(s) {
  var staff = _expPrepNum(s.staff), area = _expPrepNum(s.area), rev = _expPrepNum(s.revenue);
  if (staff == null && area == null && rev == null) return true;
  return (staff != null && staff >= 8) || (area != null && area >= 100)
    || (rev != null && rev >= 4000);
}
function _satKitchenAnchor(city, coord) {
  var list = [];
  try { list = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  var closed = ['已关店', '已关闭', '暂停营业', '装修中', '筹建中'];
  var best = null, fallback = null;
  list.forEach(function (s) {
    if (!s || s.city !== city || closed.indexOf(s.status) >= 0) return;
    if (!_satKitchenIsBigStore(s)) return;
    var lat = _expPrepNum(s.lat), lng = _expPrepNum(s.lng);
    if (lat == null || lng == null || (lat === 0 && lng === 0)) {
      if (!fallback) fallback = { store: s, distKm: null };
      return;
    }
    var d = cityDistKm(coord, [lat, lng]);
    if (!best || d < best.distKm) best = { store: s, distKm: d };
  });
  return best || fallback;
}
function _satKitchenDailyRent(k) { return Math.round(k.rentMonthly / 30); }
function _satKitchenArrears(k, today) {
  if (k.status !== '营业中') return { days: 0, amount: 0 };
  var days = Math.max(0, today - k.prepaidThroughDay);
  return { days: days, amount: days * _satKitchenDailyRent(k) };
}
/* 挂靠还算不算数：挂靠大店关了/缩成小店/挪远了，许可无处挂靠，
 * 先停单；同城还有别的大店够格挂靠的，自动改挂过去照常出单。 */
function _satKitchenAnchorAlive(k) {
  var anchor = _satKitchenAnchor(k.city, [k.lat, k.lng]);
  if (!anchor) return false;
  return anchor.distKm == null
    || anchor.distKm <= SAT_KITCHEN_PARAMS.anchorRadiusKm;
}
/* 每座营业中卫星厨房的边际增量：同城按开设先后逐座打六折，离别家
 * 卫星厨房太近再对折，欠租停单的那座增量为零。合计封顶一成。 */
function _satKitchenContribs(list, today) {
  var open = list.filter(function (k) { return k.status === '营业中'; })
    .slice().sort(function (a, b) {
      return (a.openDay - b.openDay) || (a.id < b.id ? -1 : 1);
    });
  var rankByCity = Object.create(null), byId = Object.create(null), total = 0;
  open.forEach(function (k) {
    var rank = rankByCity[k.city] || 0;
    rankByCity[k.city] = rank + 1;
    var near = open.some(function (o) {
      return o.id !== k.id && cityDistKm([k.lat, k.lng], [o.lat, o.lng]) < SAT_KITCHEN_PARAMS.nearOtherKm;
    });
    var arrears = _satKitchenArrears(k, today);
    var anchorOk = _satKitchenAnchorAlive(k);
    var contrib = (arrears.days > 0 || today < k.openDay || !anchorOk) ? 0
      : SAT_KITCHEN_PARAMS.baseBoost * Math.pow(SAT_KITCHEN_PARAMS.decayPerSameCity, rank)
        * (near ? SAT_KITCHEN_PARAMS.nearOtherMul : 1);
    byId[k.id] = { rank: rank, nearOther: near, arrears: arrears,
      anchorOk: anchorOk, contrib: contrib };
    total += contrib;
  });
  return { byId: byId, total: Math.min(SAT_KITCHEN_PARAMS.boostCap, total), rawTotal: total };
}
/* 外卖单量唯一出口读这里：没开过恒为 1，开局零变化。 */
function satKitchenFactor() {
  if (!_satKitchenHasState()) return 1;
  var c = _satKitchenContribs(satKitchenState(false).list, _expPrepDay());
  return 1 + c.total;
}
function satKitchenPreview(city, area) {
  if (!_planCityOk(city)) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
  if (PLAN_CITIES[city].indexOf(area) < 0) {
    return { ok: false, reason: area + '不在' + city + '的候选商圈里。' };
  }
  var st = satKitchenState(false);
  var dup = st.list.find(function (k) {
    return k.status === '营业中' && k.city === city && k.area === area;
  });
  if (dup) {
    return { ok: false, dup: true,
      reason: city + '·' + area + '已经有一座营业中的卫星厨房，同商圈再开一座只会抢自家单，先换个商圈。' };
  }
  var coord = _satKitchenSiteCoord(city, area);
  var anchor = _satKitchenAnchor(city, coord);
  if (!anchor) {
    return { ok: false, noAnchor: true,
      reason: city + '还没有自家大店，卫星厨房的食品经营许可无处挂靠，先在' + city + '开一家大店再说。' };
  }
  if (anchor.distKm != null && anchor.distKm > SAT_KITCHEN_PARAMS.anchorRadiusKm) {
    return { ok: false, noAnchor: true,
      reason: '离' + city + '·' + area + '最近的自家大店是' + anchor.store.name + '，隔着约 '
        + anchor.distKm + ' 公里，超出挂靠圈，资质和督导都够不着，这里开不了。' };
  }
  var today = _expPrepDay();
  var open = st.list.filter(function (k) { return k.status === '营业中'; });
  var rank = open.filter(function (k) { return k.city === city; }).length;
  var near = open.some(function (k) {
    return cityDistKm(coord, [k.lat, k.lng]) < SAT_KITCHEN_PARAMS.nearOtherKm;
  });
  var contrib = SAT_KITCHEN_PARAMS.baseBoost
    * Math.pow(SAT_KITCHEN_PARAMS.decayPerSameCity, rank)
    * (near ? SAT_KITCHEN_PARAMS.nearOtherMul : 1);
  var curTotal = _satKitchenContribs(st.list, today).total;
  var warnings = [];
  if (rank >= 1) {
    warnings.push(city + '已经有 ' + rank + ' 座卫星厨房在营业，同品牌覆盖圈越叠越密，这一座的边际增量只剩约 '
      + Math.round(contrib * 1000) / 10 + '%，内卷在吃掉增量');
  }
  if (near) warnings.push('选址离已有卫星厨房不到 ' + SAT_KITCHEN_PARAMS.nearOtherKm + ' 公里，两座覆盖的客人高度重叠，增量再打对折');
  if (curTotal + contrib > SAT_KITCHEN_PARAMS.boostCap) {
    warnings.push('卫星厨房合计增量已经接近一成封顶，再开也多来不了几单');
  }
  var rentMonthly = SAT_KITCHEN_PARAMS.areaSqm * SAT_KITCHEN_PARAMS.rentPerSqm;
  return { ok: true, city: city, area: area, coord: coord,
    anchorId: anchor.store.id != null ? anchor.store.id : null,
    anchorName: anchor.store.name || '', anchorDistKm: anchor.distKm,
    areaSqm: SAT_KITCHEN_PARAMS.areaSqm, rentMonthly: rentMonthly,
    setupCost: SAT_KITCHEN_PARAMS.setupCost,
    openCost: SAT_KITCHEN_PARAMS.setupCost + rentMonthly,
    contrib: contrib, contribPct: Math.round(contrib * 1000) / 10,
    rank: rank, nearOther: near, warnings: warnings };
}
function satKitchenOpen(city, area, opts) {
  opts = opts || {};
  var pv = satKitchenPreview(city, area);
  if (!pv.ok) return pv;
  var pay = _expPrepPay(pv.openCost,
    city + '·' + area + '卫星厨房简装设备与首月租金', opts);
  if (!pay.ok) return pay;
  var st = satKitchenState(true);
  var today = _expPrepDay();
  var k = { id: 'sat-' + (++st.seq), city: city, area: area,
    lat: pv.coord[0], lng: pv.coord[1],
    anchorId: pv.anchorId, anchorName: pv.anchorName, anchorDistKm: pv.anchorDistKm,
    areaSqm: pv.areaSqm, rentMonthly: pv.rentMonthly, setupCost: pv.setupCost,
    openDay: today, prepaidThroughDay: today + 29,
    status: '营业中', closedDay: null, dueAmount: 0, spent: pay.cost,
    blockedDay: null, arrearsFeedDay: null };
  st.list.push(k);
  _expPrepFeed(city + '·' + area + '卫星厨房开业了：只做外卖和自提、不设堂食，食品经营许可挂靠'
    + pv.anchorName + '，月租 ' + _expPrepMoney(pv.rentMonthly) + '。');
  return { ok: true, cost: pay.cost, kitchen: _satKitchenView(k, today), preview: pv };
}
function satKitchenClose(id, opts) {
  opts = opts || {};
  if (typeof id !== 'string' || !_satKitchenHasState()) {
    return { ok: false, reason: '没找到这座卫星厨房，先刷新再看。' };
  }
  var st = satKitchenState(true);
  var k = st.list.find(function (x) { return x.id === id; });
  if (!k) return { ok: false, reason: '没找到这座卫星厨房，先刷新再看。' };
  if (k.status !== '营业中') return { ok: false, reason: '这座卫星厨房已经关停了。' };
  var today = _expPrepDay();
  satKitchenTick(today);
  var arrears = _satKitchenArrears(k, today);
  var fee = Math.round(k.rentMonthly * SAT_KITCHEN_PARAMS.closeFeeMonths);
  var total = fee + arrears.amount + k.dueAmount;
  var pay = _expPrepPay(total, k.city + '·' + k.area + '卫星厨房退租与欠租结清', opts);
  if (!pay.ok && pay.reason !== 'cash') return pay; /* 大事门拦下先不关，老板拍板再办 */
  k.status = '已关停';
  k.closedDay = today;
  if (pay.ok) {
    k.spent += pay.cost;
    k.dueAmount = 0;
    k.prepaidThroughDay = Math.max(k.prepaidThroughDay, today);
  } else {
    /* 现金不够也先关停止损，欠着的退租费和租金记账，现金回来补扣 */
    k.dueAmount = total;
  }
  _expPrepFeed(k.city + '·' + k.area + '卫星厨房关停了，租金从此停扣。'
    + (pay.ok ? '退租与欠租一共结清 ' + _expPrepMoney(total) + '。'
      : '还欠着 ' + _expPrepMoney(total) + '，记在账上，现金宽裕了先补上。'));
  return { ok: true, cost: pay.ok ? pay.cost : 0, dueAmount: k.dueAmount,
    kitchen: _satKitchenView(k, today) };
}
/* 日推进：预付租金用完后按天真扣，现金够几天的先扣几天，欠租期间
 * 停单；关停后欠着的钱现金回来自动补扣。没开过不落键、不动账。 */
function satKitchenTick(day) {
  var out = { charged: [] };
  if (!_satKitchenHasState()) return out;
  var today = day == null ? _expPrepDay() : Math.floor(+day);
  if (!isFinite(today)) today = _expPrepDay();
  var st = satKitchenState(true);
  st.list.forEach(function (k) {
    if (k.status === '营业中') {
      var arrears = _satKitchenArrears(k, today);
      if (arrears.days > 0 && k.blockedDay !== today) {
        var cash = 0;
        try { cash = _expPrepNum(GAME.state.money.cash) || 0; } catch (e) {}
        var daily = _satKitchenDailyRent(k);
        var payDays = Math.min(arrears.days,
          daily > 0 ? Math.floor(Math.max(0, cash) / daily) : arrears.days);
        if (payDays > 0) {
          var pay = _expPrepPay(payDays * daily,
            k.city + '·' + k.area + '卫星厨房租金', {});
          if (!pay.ok) { k.blockedDay = today; }
          else {
            k.prepaidThroughDay += payDays;
            k.spent += pay.cost;
            out.charged.push({ id: k.id, days: payDays, cost: pay.cost });
            if (payDays < arrears.days) {
              _expPrepFeed(k.city + '·' + k.area + '卫星厨房租金只补上 ' + payDays
                + ' 天，还欠 ' + (arrears.days - payDays) + ' 天，欠租期间先停单。');
            }
          }
        } else if (arrears.days > 0 && k.arrearsFeedDay !== today) {
          /* 现金不够只提醒一次，不记 blockedDay：同日现金回来还要能补扣 */
          _expPrepFeed(k.city + '·' + k.area + '卫星厨房欠租 ' + arrears.days
            + ' 天、' + _expPrepMoney(arrears.amount) + '，现金不够补，欠租期间先停单。');
          k.arrearsFeedDay = today;
        }
      }
    } else if (k.dueAmount > 0 && k.blockedDay !== today) {
      var cash2 = 0;
      try { cash2 = _expPrepNum(GAME.state.money.cash) || 0; } catch (e) {}
      var amount = Math.min(k.dueAmount, Math.floor(cash2));
      if (amount > 0) {
        var pay2 = _expPrepPay(amount,
          k.city + '·' + k.area + '卫星厨房欠款补扣', {});
        if (!pay2.ok) { k.blockedDay = today; }
        else {
          k.dueAmount -= pay2.cost;
          k.spent += pay2.cost;
          out.charged.push({ id: k.id, days: 0, cost: pay2.cost });
        }
      }
    }
  });
  return out;
}
function _satKitchenView(k, today, contribInfo) {
  var arrears = _satKitchenArrears(k, today);
  var ci = contribInfo
    || _satKitchenContribs(satKitchenState(false).list, today).byId[k.id]
    || { rank: 0, nearOther: false, contrib: 0 };
  var warnings = [];
  if (k.status === '营业中' && ci.rank >= 1) {
    warnings.push('同城已有 ' + ci.rank + ' 座卫星厨房排在它前面，覆盖圈叠着，这一座边际增量只剩约 '
      + Math.round(ci.contrib * 1000) / 10 + '%');
  }
  if (k.status === '营业中' && ci.nearOther) {
    warnings.push('离另一座卫星厨房不到 ' + SAT_KITCHEN_PARAMS.nearOtherKm + ' 公里，客人高度重叠，增量打了对折');
  }
  if (arrears.days > 0) {
    warnings.push('欠租 ' + arrears.days + ' 天、' + _expPrepMoney(arrears.amount) + '，欠租期间停单，补上才恢复');
  }
  if (k.status === '营业中' && ci.anchorOk === false) {
    warnings.push('挂靠的大店不在了，食品经营许可无处挂靠，先停单；在' + k.city
      + '再开一家大店挂靠上，或者把这座厨房关停');
  }
  return { id: k.id, city: k.city, area: k.area, status: k.status,
    anchorName: k.anchorName, anchorDistKm: k.anchorDistKm,
    areaSqm: k.areaSqm, rentMonthly: k.rentMonthly,
    dailyRent: _satKitchenDailyRent(k), setupCost: k.setupCost,
    openText: _expPrepDate(k.openDay),
    prepaidThroughText: _expPrepDate(k.prepaidThroughDay),
    closedText: k.closedDay != null ? _expPrepDate(k.closedDay) : null,
    arrearsDays: arrears.days, arrearsAmount: arrears.amount,
    dueAmount: k.dueAmount, spent: k.spent,
    contrib: ci.contrib, contribPct: Math.round(ci.contrib * 1000) / 10,
    rank: ci.rank, nearOther: ci.nearOther, warnings: warnings };
}
function satKitchenInfo() {
  var today = _expPrepDay();
  if (_satKitchenHasState()) satKitchenTick(today);
  var st = satKitchenState(false);
  var contribs = _satKitchenContribs(st.list, today);
  return { ok: true, dateText: _expPrepDate(today),
    factor: 1 + contribs.total,
    boostPct: Math.round(contribs.total * 1000) / 10,
    openCount: st.list.filter(function (k) { return k.status === '营业中'; }).length,
    kitchens: st.list.map(function (k) {
      return _satKitchenView(k, today, contribs.byId[k.id]);
    }) };
}
/* ---- 界面：拓展建设中心工作台的「卫星厨房」卡 ---- */
var _satKitchenViewState = { city: '广州', area: null, msg: '' };
function satKitchenHTML(info) {
  info = info && info.ok ? info : satKitchenInfo();
  var v = _satKitchenViewState;
  if (!PLAN_CITIES[v.city]) v.city = '广州';
  if (!v.area || PLAN_CITIES[v.city].indexOf(v.area) < 0) v.area = PLAN_CITIES[v.city][0];
  var row = function (k, val) { return '<div class="kvR"><span>' + k + '</span><b>' + val + '</b></div>'; };
  var cityOpts = Object.keys(PLAN_CITIES).map(function (c) {
    return '<option' + (c === v.city ? ' selected' : '') + '>' + c + '</option>';
  }).join('');
  var areaOpts = PLAN_CITIES[v.city].map(function (a) {
    return '<option' + (a === v.area ? ' selected' : '') + '>' + a + '</option>';
  }).join('');
  var pv = satKitchenPreview(v.city, v.area);
  var h = '<h4>卫星厨房</h4>'
    + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:10px">在大店够不着的商圈后巷租一间小铺，只做外卖和自提、不设堂食，租金只有正经门店的一截。食品经营许可挂靠附近自家大店，附近没有大店就开不了。同城开得太密会抢自家单，增量逐座变少，账摆在下面。今天是 ' + info.dateText + '。</div>'
    + '<div class="formGrid"><div><label>城市</label><select id="satKitchenCity">' + cityOpts + '</select></div>'
    + '<div><label>商圈</label><select id="satKitchenArea">' + areaOpts + '</select></div></div>';
  if (pv.ok) {
    h += row('挂靠大店', _expPrepEsc(pv.anchorName)
      + (pv.anchorDistKm != null ? '（约 ' + pv.anchorDistKm + ' 公里）' : '（同城，距离暂无）')
      + '，食品经营许可挂靠这家店');
    h += row('铺子与租金', pv.areaSqm + '㎡ 后巷铺 · 月租 ' + _expPrepMoney(pv.rentMonthly)
      + ' · 简装设备 ' + _expPrepMoney(pv.setupCost));
    h += row('开设要付', _expPrepMoney(pv.openCost) + '（简装设备加首月租金，之后租金按天扣）');
    h += row('预计多来的外卖单', '约 +' + pv.contribPct + '%');
    if (pv.warnings.length) {
      h += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">内卷提醒：'
        + _expPrepEsc(pv.warnings.join('；')) + '。</div>';
    }
    h += '<button class="actBtn" data-sat-kitchen-act="open" style="margin-top:10px">在'
      + _expPrepEsc(v.city) + '·' + _expPrepEsc(v.area) + '开卫星厨房</button>';
  } else {
    h += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">'
      + _expPrepEsc(pv.reason) + '</div>';
  }
  h += '<div id="satKitchenMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px">'
    + _expPrepEsc(v.msg) + '</div>';
  if (!info.kitchens.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:10px">还没有卫星厨房。挑个大店覆盖不到的商圈，先看挂靠哪家大店、租金多少，再决定开不开。</div>';
  } else {
    h += row('营业中的卫星厨房', info.openCount + ' 座 · 合计约多来 ' + info.boostPct + '% 外卖单');
  }
  h += info.kitchens.map(function (k) {
    var s = '<div style="border-top:1px solid rgba(255,255,255,.08);margin-top:12px;padding-top:12px">'
      + '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="font-size:14px;font-weight:900;color:#FFF3D6">'
      + _expPrepEsc(k.city) + '·' + _expPrepEsc(k.area) + '卫星厨房（' + k.areaSqm + '㎡）</div>'
      + '<span class="pill mid">' + k.status + '</span>'
      + '<span style="font-size:12px;color:var(--mut);font-weight:700">月租 ' + _expPrepMoney(k.rentMonthly)
      + ' · ' + k.openText + ' 开业</span></div>';
    s += row('挂靠大店', _expPrepEsc(k.anchorName)
      + (k.anchorDistKm != null ? '（约 ' + k.anchorDistKm + ' 公里）' : '（同城）')
      + '，只做外卖和自提');
    if (k.status === '营业中') {
      s += row('租金预付到', k.prepaidThroughText + '，之后每天扣 ' + _expPrepMoney(k.dailyRent));
      s += row('多来的外卖单', '约 +' + k.contribPct + '%');
    } else {
      s += row('关停', k.closedText || '');
      if (k.dueAmount > 0) s += row('还欠着', _expPrepMoney(k.dueAmount) + '，现金宽裕了自动补扣');
    }
    if (k.warnings.length) {
      s += '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-top:6px">要当心：'
        + _expPrepEsc(k.warnings.join('；')) + '。</div>';
    }
    s += row('这座厨房已花', _expPrepMoney(k.spent));
    if (k.status === '营业中') {
      s += '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:10px">'
        + '<button class="actBtn red" data-sat-kitchen-act="close" data-id="' + k.id + '">关停止损</button>'
        + '<span style="font-size:12px;color:var(--mut);font-weight:700">关停付半个月租金退租，欠租一并结清；现金不够也先关，欠着的记账补扣。</span></div>';
    }
    return s + '</div>';
  }).join('');
  return h;
}
function satKitchenBind(el, redraw) {
  if (!el || !el.querySelectorAll) return;
  var citySel = el.querySelector('#satKitchenCity');
  var areaSel = el.querySelector('#satKitchenArea');
  if (citySel) citySel.addEventListener('change', function () {
    _satKitchenViewState.city = citySel.value;
    _satKitchenViewState.area = PLAN_CITIES[citySel.value][0];
    redraw();
  });
  if (areaSel) areaSel.addEventListener('change', function () {
    _satKitchenViewState.area = areaSel.value;
    redraw();
  });
  el.querySelectorAll('[data-sat-kitchen-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.dataset.satKitchenAct, id = b.dataset.id;
      var run = function (opts) {
        if (act === 'open') return satKitchenOpen(_satKitchenViewState.city, _satKitchenViewState.area, opts);
        if (act === 'close') return satKitchenClose(id, opts);
        return null;
      };
      if (act === 'close' && b.dataset.armed !== '1') {
        b.dataset.armed = '1';
        b.textContent = '确认关停这座卫星厨房';
        _satKitchenViewState.msg = '关停后这座厨房不再出单，租金停扣，退租费和欠租要结清。想好了再点一次。';
        redraw();
        return;
      }
      var r = run({});
      if (r && !r.ok && r.needFounderConfirm) {
        var yes = false;
        try {
          yes = typeof window !== 'undefined' && window && typeof window.confirm === 'function'
            ? !!window.confirm(r.reason + '\n\n你确认亲手拍板办这件事吗？') : false;
        } catch (e) {}
        if (yes) r = run({ founderConfirmed: true });
      }
      if (r) {
        _satKitchenViewState.msg = r.ok
          ? (act === 'open'
            ? '✔ ' + r.kitchen.city + '·' + r.kitchen.area + '卫星厨房开业了，挂靠' + r.kitchen.anchorName + '。'
            : '✔ 关停了，租金停扣。')
          : (r.text || r.reason || '没办成，再看看。');
      }
      redraw();
    });
  });
}
/* 拓展建设中心工作台挂卡（wb.js wbHome 里一行调用，同新店筹开卡挂法） */
function wbSatKitchenCard(el, d) {
  if (!d || d.id !== 'exp') return;
  var card = document.createElement('div');
  card.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px" id="satKitchenCard"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#satKitchenCard');
  var draw = function () {
    box.innerHTML = satKitchenHTML();
    satKitchenBind(box, draw);
  };
  draw();
}
try {
  if (typeof GAME !== 'undefined' && GAME.mut) GAME.mut.satKitchen = {
    preview: satKitchenPreview, open: satKitchenOpen, close: satKitchenClose,
    info: satKitchenInfo, tick: satKitchenTick, factor: satKitchenFactor,
  };
} catch (e) {}
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { satKitchenTick(_expPrepDay()); } catch (e) {} });
  }
} catch (e) {}
