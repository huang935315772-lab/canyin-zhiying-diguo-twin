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
  const ss = $('#stStoreSub'); if (ss) ss.textContent = '门店数 · 本市 ' + ((typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.ourStoreCountByCity === 'function') ? GAME.sel.ourStoreCountByCity() : GAME_GZ_STORES) + ' 家';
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
  for (let i = 0; i < p.count; i++) {
    if (region.refused.has(i)) continue;
    const area = chosenAreas[i];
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
  firePlanToast('🏪', p.city + ' ' + newStores.length + ' 家新店正式营业！', '已经开门迎客，开始有订单、营收与利润 · 全国门店 ' + GAME_STORES + ' 家' + (region.refused.size ? ' · 另有 ' + region.refused.size + ' 家按区域保护协商不开' : ''));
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
    '<div id="planList"></div>' + renderCityEntryCard() +
    (typeof renderPropertyPortfolioCard === 'function' ? renderPropertyPortfolioCard() : '') +
    '<div class="miniCard glass"><h4>在建项目（既有）</h4><div class="kanban" style="grid-template-columns:repeat(5,1fr)">' + Object.entries(BIZ.pipe).map(([stage, list]) => '<div class="kbCol glass"><h5>' + stage + '<span>' + list.length + '</span></h5>' + list.map(c => '<div class="kbCard">' + c[0] + '<br><small>' + c[1] + '</small></div>').join('') + '</div>').join('') + '</div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">全周期平均 74 天：选址 12 天 → 签约 15 天 → 装修 32 天 → 招聘培训 10 天 → 筹备 5 天。</div></div>';
  const upd = () => { const n = Math.max(1, Math.min(20, +$('#npCount').value || 1)); const pace = cityPace($('#npCity').value); const per = pace === 'fast' ? Math.round(PER_STORE * CITY_ENTRY_PARAMS.fastCostMul) : PER_STORE; const cost = n * per; let days = 0; EXP_STAGES.forEach(s => { const base = s.dyn ? s.dyn(n) : s.days; days += Math.max(0.5, base * stageFactor(s.dept).f * ((pace === 'fast' && s.dyn) ? CITY_ENTRY_PARAMS.fastDaysMul : 1)); }); $('#npSum').value = pace === 'paused' ? '这座城暂停扩张中' : fmt(cost) + ' · 约 ' + days.toFixed(1) + ' 天' + (pace === 'fast' ? '（加速赶工）' : ''); };
  ['npCity', 'npCount'].forEach(id => $('#' + id).addEventListener('input', upd)); upd();
  $('#npGo').addEventListener('click', () => { const p = createPlan($('#npCity').value, $('#npCount').value); $('#npMsg').textContent = p ? '✔ 计划已立项：' + p.city + ' ' + p.count + ' 家 · 总投资 ' + fmt(p.cost) + '，首站 CEO 办公室审批。' : '这座城现在是暂停扩张，先在下面把节奏改回来。'; renderPlanList(); });
  renderPlanList();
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
  if (!PLAN_CITIES[city]) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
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
  if (!PLAN_CITIES[city]) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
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
  if (!PLAN_CITIES[city]) return { ok: false, reason: '这座城还不在我们的版图打算里。' };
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
  let h = '<div style="font-size:13px;font-weight:900;color:#FFF3D6;margin-bottom:6px">' + city + '调研报告' + (r.done ? (r.stale ? '（半年前的了，该复核了）' : '') : '（第 ' + (r.elapsed + 1) + ' 天，报告还没齐）') + '</div>';
  if (!r.scale.revealed) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">调研队刚到' + city + '，人口和盘子大小要到第 2 天才回来。</div>';
  else {
    h += row('常住人口', _ceNum(r.scale.population, v => (v / 10000).toFixed(1) + ' 万人'));
    h += row('全市生产总值', _ceNum(r.scale.gdp, v => '¥' + (v / 1e8).toLocaleString() + ' 亿'));
    h += row('人均生产总值', _ceNum(r.scale.gdpPerCapita, v => fmt(v)));
    h += row('社会消费品零售', _ceNum(r.scale.retailSales, v => '¥' + (v / 1e8).toLocaleString() + ' 亿'));
    if (r.scale.source) h += '<div style="font-size:11px;color:var(--mut);font-weight:700;margin:4px 0 8px">数字出处：' + r.scale.source + '</div>';
  }
  if (r.scale.revealed && !r.market.revealed) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">餐饮盘子、竞争和租金要到第 4 天才回来。</div>';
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
