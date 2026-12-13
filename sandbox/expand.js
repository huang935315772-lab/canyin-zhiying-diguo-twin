/* ================= 扩张计划 · 跨部门协作流程（与经营系统真实联动） ================= */
/* 资金与门店计数已迁入 GAME.state.money / GAME.state.stores（store.js 代理 GAME_CASH / GAME_LOAN / GAME_STORES / GAME_GZ_STORES） */
const PER_STORE = 116000; // 单店投资：装修 ¥86,000 + 设备首批 ¥30,000
const EXP_STAGES = [
  { dept: 'ceo', name: '扩张计划审批', sub: '批准年度扩张计划与投资额度', days: 1, gate: true, collab: '战略数据中心' },
  { dept: 'str', name: '市场可行性分析', sub: '市场容量 · 竞争密度 · 可行性评分', days: 2, collab: '拓展建设中心' },
  { dept: 'exp', name: '选址与建设', sub: '选址评分 · 租赁谈判 · 施工建设', days: 0, dyn: c => 3 + c * 0.2, collab: '法务合规中心' },
  { dept: 'fin', name: '投资预算审核', sub: '投资预算 · 现金流 · 回报周期', days: 1.5, gate: true, collab: 'CEO 办公室' },
  { dept: 'scm', name: '供应能力确认', sub: '原料 · 设备 · 供应商 · 配送', days: 2, collab: '运营管理中心' },
  { dept: 'hr', name: '招聘与培训', sub: '店长 · 厨师 · 服务员', days: 0, dyn: c => 2 + c * 0.2, collab: '运营管理中心' },
  { dept: 'ops', name: '开业准备与验收', sub: '开业筹备 · 运营验收 · 门店接管', days: 2, collab: '质量安全中心' },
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
  const cost = count * PER_STORE;
  const stages = EXP_STAGES.map(s => {
    const base = s.dyn ? s.dyn(count) : s.days;
    const fc = stageFactor(s.dept);
    return { ...s, base, effDays: Math.max(0.5, +(base * fc.f).toFixed(1)), factor: fc, status: 'wait', remain: 0, note: '' };
  });
  const p = { id: ++planSeq, city, count, cost, status: 'active', cur: 0, stages, createdDay: gDay, spent: 0, brandId: brandId || 'main' };
  PLANS.unshift(p);
  const region = checkPlanRegion(p);
  enterStage(p, 0);
  firePlanToast('📋', '扩张计划已立项：' + city + ' ' + count + ' 家直营店', '总投资 ' + fmt(cost) + ' · 预计 ' + p.stages.reduce((n, s) => n + s.effDays, 0).toFixed(1) + ' 天 · 首站 CEO 办公室审批' + (region.length ? ' · 有 ' + region.length + ' 处撞上加盟商保护范围，开业前先协商' : ''));
  return p;
}

/* 直营新店也要过加盟区域保护：立项先查、开业再查。商圈名归到所在区，
 * 与加盟合同的保护范围同口径；协商没完不开业，协商定下不开的那家不再开。 */
function planAreas(p) {
  const areas = PLAN_CITIES[p.city] || [];
  return Array.from({ length: p.count }, (_, i) => areas[(p.id * 3 + i) % areas.length]);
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
function approvePlanStage(p) {
  const s = p.stages[p.cur];
  if (!s || s.status !== 'gate') return;
  if (p.cur === 3) { if (!GAME.mut.money.spend(p.cost, '扩张计划预算')) { toastMsg('现金不足，无法支付预算。'); return; } p.spent = p.cost; }
  s.status = 'done'; s.note = '已审批通过';
  firePlanToast('✔', '「' + s.name + '」审批通过', p.city + ' ' + p.count + ' 家计划继续推进');
  p.cur++;
  if (p.cur >= p.stages.length) { completePlan(p); return; }
  enterStage(p, p.cur);
  refreshPlansUI();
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
  for (let i = 0; i < p.count; i++) {
    if (region.refused.has(i)) continue;
    const area = areas[(p.id * 3 + i) % areas.length];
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
  firePlanToast('🏪', p.city + ' ' + newStores.length + ' 家新店正式营业！', '已并入经营系统 · 开始产生订单、营收与利润 · 全国门店 ' + GAME_STORES + ' 家' + (region.refused.size ? ' · 另有 ' + region.refused.size + ' 家按区域保护协商不开' : ''));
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
      (done ? '<div style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px">✔ 已正式营业 · ' + p.count + ' 家门店已并入经营系统，开始产生订单、营收、成本与利润；员工绩效已纳入考核。</div>' : '') + '</div>';
  }).join('');
}
function renderPipelineTab(B) {
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>新建门店计划 · 跨部门协作流程</h4><div class="formGrid"><div><label>城市</label><select id="npCity"><option>广州</option><option>深圳</option><option>上海</option><option>北京</option><option>杭州</option><option>成都</option></select></div><div><label>新建门店数</label><input id="npCount" type="number" value="10" min="1" max="20"></div><div><label>单店投资</label><input value="¥116,000（装修 8.6 万 + 设备 3 万）" disabled></div><div><label>总投资 / 预计周期</label><input id="npSum" value="" disabled></div></div>' +
    '<div style="display:flex;gap:10px;align-items:center"><button class="actBtn" id="npGo">立项启动</button><span style="font-size:12px;color:var(--mut);font-weight:700">流程：CEO 审批 → 市场分析 → 选址建设 → 预算审核 → 供应确认 → 招聘培训 → 开业验收 → 安全检查 → 正式营业。部门效率、在岗率、现金都会影响进度。</span></div><div id="npMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div>' +
    '<div id="planList"></div>' +
    '<div class="miniCard glass"><h4>在建项目（既有）</h4><div class="kanban" style="grid-template-columns:repeat(5,1fr)">' + Object.entries(BIZ.pipe).map(([stage, list]) => '<div class="kbCol glass"><h5>' + stage + '<span>' + list.length + '</span></h5>' + list.map(c => '<div class="kbCard">' + c[0] + '<br><small>' + c[1] + '</small></div>').join('') + '</div>').join('') + '</div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">全周期平均 74 天：选址 12 天 → 签约 15 天 → 装修 32 天 → 招聘培训 10 天 → 筹备 5 天。</div></div>';
  const upd = () => { const n = Math.max(1, Math.min(20, +$('#npCount').value || 1)); const cost = n * PER_STORE; let days = 0; EXP_STAGES.forEach(s => { const base = s.dyn ? s.dyn(n) : s.days; days += Math.max(0.5, base * stageFactor(s.dept).f); }); $('#npSum').value = fmt(cost) + ' · 约 ' + days.toFixed(1) + ' 天'; };
  ['npCity', 'npCount'].forEach(id => $('#' + id).addEventListener('input', upd)); upd();
  $('#npGo').addEventListener('click', () => { const p = createPlan($('#npCity').value, $('#npCount').value); $('#npMsg').textContent = '✔ 计划已立项：' + p.city + ' ' + p.count + ' 家 · 总投资 ' + fmt(p.cost) + '，首站 CEO 办公室审批。'; renderPlanList(); });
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
  if (act === 'approve') { approvePlanStage(p); }
  else if (act === 'cancel') { p.status = 'cancelled'; firePlanToast('✘', '扩张计划已取消', p.city + ' ' + p.count + ' 家 · 未产生费用'); refreshPlansUI(); }
  else if (act === 'loan') { takeOp385Loan(p); }
  else if (act === 'reduce') {
    const n = Math.max(1, Math.floor(GAME_CASH / PER_STORE));
    p.count = n; p.cost = n * PER_STORE;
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
