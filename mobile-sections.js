/* ============================================================================
 * mobile-sections.js · 手机端复用的 twin 页签与壳逻辑（机械提取，勿手改）
 * 来源：twin-repo/twin.html，由 /tmp/build-mobile-twinrepo.py 生成（v2.18 临时脚本）。
 * twin.html 改动后重跑 python3 build-mobile.py 即可同步；手改这里会在下次
 * 生成时被覆盖。提取时逐字原样，不改写业务逻辑。
 *
 * 提取内容：
 *   壳逻辑（与 PC 同款）：IC/ic/DICON 描边 SVG 图标、renderClock/refreshBottom、
 *   左导航 NAV、商圈 TRADES/DISTS、门店排名、城市事件 EVENTS/ticker、速度控制、
 *   BIZ 种子 + GAME.wireBIZ、setTabs/openSheet/renderSection/closeSheet、
 *   导出 CSV、openProfile（员工档案）。
 *   页签（twin 独有、sandbox 里没有或已过时）：secStores/storeDetail、
 *   secAnalysis、secHQ（密集表格版 + 跨部门系统页签）、hqApprovals（即 renderAppr）、
 *   renderMod（去 emoji 版）、secSupply、secMarket、secDevelop、secSettings、
 *   renderProjDetail（变更状态与 APPR 联动版）。
 * 不提的（直接走 sandbox/*.js 同一批源文件）：secHR、renderWb、deptWorkbench、
 *   renderCrossHub、crossProj、renderAppr、renderPlanList、renderPipelineTab、
 *   secDelivery、secCity、cityMarketTab、delivStoreBench、dlvCenterHome、renderEco、
 *   updateTopCounters（含 GAME.on 订阅，expand.js 里与 twin 逐字一致）。
 * 覆盖关系（后加载者胜）：本文件在 sandbox 模块之后加载，secHQ / hqApprovals /
 *   renderMod / renderProjDetail 会覆盖 sandbox 里的旧版（卡片墙总览、旧审批中心、
 *   带 emoji 的工作台模块、不同步变更状态的项目详情），以 twin 为准。
 * ========================================================================== */


/* ---- svg icon set + toast（twin） ---- */
/* ---- svg icon set (stroke, professional) ---- */
const IC = {
  map: '<path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2-6-2z"/><path d="M9 4v14M15 6v14"/>',
  store: '<path d="M4 10v10h16V10"/><path d="M2 10l1.5-5h17L22 10"/><path d="M2 10a2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0 2.5 2.5 0 0 0 5 0"/><path d="M9 20v-6h6v6"/>',
  chart: '<path d="M3 3v18h18"/><path d="M8 16v-5M13 16V7M18 16v-3"/>',
  building: '<path d="M5 21V5a2 2 0 0 1 2-2h6a2 2 0 0 1 2 2v16"/><path d="M15 9h4a2 2 0 0 1 2 2v10"/><path d="M3 21h18"/><path d="M7 8h2M7 12h2M7 16h2"/>',
  truck: '<path d="M1 7h13v9H1z"/><path d="M14 10h4l3 3v3h-7"/><circle cx="6" cy="18" r="1.6"/><circle cx="17" cy="18" r="1.6"/>',
  users: '<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M22 21v-2a4 4 0 0 0-3-3.87"/><path d="M16 3.13a4 4 0 0 1 0 7.75"/>',
  mega: '<path d="M3 11l14-5v12L3 13v-2z"/><path d="M11.5 6.5a4 4 0 0 1 4 4"/><path d="M7 13v4a2 2 0 0 0 4 0v-3"/>',
  compass: '<circle cx="12" cy="12" r="10"/><path d="M16 8l-2 6-6 2 2-6z"/>',
  gear: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 1 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 1 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 1 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 1 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  briefcase: '<rect x="2" y="7" width="20" height="14" rx="2"/><path d="M16 7V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v2"/>',
  target: '<circle cx="12" cy="12" r="9"/><circle cx="12" cy="12" r="5"/><circle cx="12" cy="12" r="1"/>',
  coin: '<circle cx="12" cy="12" r="9"/><path d="M12 7v10M15 9.5c0-1.4-1.3-2.5-3-2.5s-3 .9-3 2.2c0 2.9 6 1.4 6 4.3 0 1.3-1.3 2.5-3 2.5s-3-1.1-3-2.5"/>',
  cpu: '<rect x="5" y="5" width="14" height="14" rx="2"/><rect x="9.5" y="9.5" width="5" height="5"/><path d="M9 1v4M15 1v4M9 19v4M15 19v4M1 9h4M1 15h4M19 9h4M19 15h4"/>',
  shield: '<path d="M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z"/><path d="M9 12l2 2 4-4"/>',
  scale: '<path d="M12 3v18M3 21h18"/><path d="M5 7h14"/><path d="M7 7l-3 6a3.5 3.5 0 0 0 6 0L7 7zM17 7l-3 6a3.5 3.5 0 0 0 6 0l-3-6z"/>',
  search: '<circle cx="11" cy="11" r="7"/><path d="M21 21l-4.3-4.3"/>',
  headset: '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>',
  pin: '<path d="M21 10c0 7-9 12-9 12s-9-5-9-12a9 9 0 0 1 18 0z"/><circle cx="12" cy="10" r="3"/>',
  folder: '<path d="M3 7a2 2 0 0 1 2-2h4l2 2h8a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2z"/>',
  alert: '<path d="M12 3 2 20h20z"/><path d="M12 10v4M12 17.5v.5"/>',
  doc: '<path d="M6 2h9l5 5v15H6z"/><path d="M14 2v6h6M9 13h6M9 17h6"/>',
  flag: '<path d="M5 21V4"/><path d="M5 4h13l-2.5 4L18 12H5"/>',
};
function ic(name, size) { return '<svg width="' + (size || 18) + '" height="' + (size || 18) + '" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round">' + (IC[name] || IC.chart) + '</svg>'; }
const DICON = { ceo: 'briefcase', ops: 'target', scm: 'truck', mkt: 'mega', fin: 'coin', hr: 'users', it: 'cpu', exp: 'building', qa: 'shield', law: 'scale', aud: 'search', str: 'chart', cs: 'headset', dlv: 'truck' };
let toastT = null;
function toastMsg(msg) { if (typeof immToastGuard === 'function' && immToastGuard(msg)) return; let el = $('#sheetToast'); if (!el) { el = document.createElement('div'); el.id = 'sheetToast'; document.body.appendChild(el); } el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

/* ---- clock + bottom live numbers（twin） ---- */
/* ---- clock state ---- */
let lastSync = 0; /* gDay/gMin/speed 已迁入 GAME.state.time（store.js 代理，见本文件顶部） */
const WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
function phaseOf(h) { return h < 5 ? '深夜' : h < 8 ? '清晨' : h < 11.5 ? '上午' : h < 13.5 ? '午市' : h < 17 ? '下午' : h < 21 ? '傍晚' : '夜市'; }
let _lastCkKey = '';
function renderClock() {
  const k = gDay + '|' + Math.floor(gMin);
  if (k === _lastCkKey) return;
  _lastCkKey = k;
  const hh = String(Math.floor(gMin / 60)).padStart(2, '0'), mm = String(Math.floor(gMin % 60)).padStart(2, '0');
  $('#ckDay').textContent = fmtDate(gDay); $('#ckTime').textContent = hh + ':' + mm;
  $('#ckWk').textContent = WK[gameWeekday(gDay)];
  const ph = phaseOf(gMin / 60);
  $('#ckWxIc').textContent = ph === '傍晚' ? '🌆' : ph === '夜市' || ph === '深夜' ? '🌙' : '☀️';
  $('#ckWx').textContent = '晴 26°C · ' + ph;
}
let _lastSimAt = performance.now();
/* daySettle 刷新订阅位于 SIM 初始化之后（SIM.emit 定义处，v1.2.1 恢复），此处不再顶层访问 SIM：
   const/let 的 typeof 在声明前会抛 TDZ 错误，顶层同步访问会中断整个主脚本块。 */
setInterval(() => {
  const now = performance.now();
  const dtSec = Math.min(2.0, Math.max(0.05, (now - _lastSimAt) / 1000));
  _lastSimAt = now;
  if (typeof SIM !== 'undefined') { SIM.speed = speed; if (speed > 0) SIM.tick(dtSec * speed); }
  renderClock();
  if (window.CITYREAL && now - lastSync > 900) { lastSync = now; CITYREAL.syncClock(gDay, gMin / 60); }
  const curDay = gDay + gMin / 1440;
  if (lastPlanDay === null) lastPlanDay = curDay;
  const dDays = curDay - lastPlanDay;
  if (dDays > 0.001) { lastPlanDay = curDay; let ch = false; PLANS.forEach(p => { if (p.status === 'active' && advancePlan(p, dDays)) ch = true; }); if (ch) refreshPlansUI(); }
  if (typeof talentTick === 'function') talentTick();
}, 500);
renderClock();
/* ---- live business numbers ---- */
/* ---- 底栏经营数据：读引擎实时累计（SIM.today）与昨日真实结算（SIM.lastSettle），随机 ticker 已退役 ---- */
function refreshBottom() {
  if (typeof SIM === 'undefined') return;
  $('#bkRev').textContent = fmt(SIM.today.rev);
  const ordEl = $('#bkOrd'), flowEl = $('#bkFlow');
  ordEl.textContent = SIM.today.orders.toLocaleString('zh-CN');
  if (ordEl.nextElementSibling) ordEl.nextElementSibling.textContent = ' 单';
  flowEl.textContent = SIM.today.customers.toLocaleString('zh-CN');
  if (flowEl.nextElementSibling) flowEl.nextElementSibling.textContent = ' 人';
  const setD = (el, txt) => { const k = el.closest('.kpi3'); if (k) { const d = k.querySelector('.d'); if (d) d.textContent = txt; } };
  setD($('#bkRev'), SIM.lastSettle ? '昨日结算 ' + fmt(SIM.lastSettle.rev) + ' · 利润 ' + fmt(SIM.lastSettle.profit) : '实时累计');
  setD(ordEl, '实时累计');
  setD(flowEl, '实时累计');
  const revCardEl = $('#stRevVal');
  if (revCardEl) {
    const ledgerRevC = (typeof finTotalRevC === 'function') ? finTotalRevC() : 0;
    const totalRevYuan = ledgerRevC > 0 ? ledgerRevC / 100
      : ((BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX.reduce((n, x) => n + (x.revTotal || 0), 0) : 0) + (SIM.today.rev || 0);
    const totalWan = totalRevYuan / 10000;
    revCardEl.textContent = '¥' + Math.round(totalWan).toLocaleString('zh-CN') + ' 万';
  }
  if (typeof refreshRank === 'function') refreshRank();
  if (typeof refreshTodos === 'function') refreshTodos();
}
let _lastDelivUiKey = '';
setInterval(() => {
  if (speed <= 0) return;
  refreshBottom();
  if (typeof refreshCityPanel === 'function') refreshCityPanel();
  if (curSection === 'delivery' && typeof renderSection === 'function') {
    const d = GAME.state && GAME.state.delivery;
    const dk = d ? [d.orders ? d.orders.length : 0, d.stats ? d.stats.todayDeliv : 0, d.stats ? d.stats.todayProfit : 0, Math.floor(gMin / 5)].join('|') : '';
    if (dk !== _lastDelivUiKey) {
      _lastDelivUiKey = dk;
      const B = $('#sheetBody');
      const st = B ? B.scrollTop : 0;
      renderSection('delivery', curTab || '今日订单');
      if (B) B.scrollTop = st;
    }
  }
  if (typeof DeliveryMap !== 'undefined') DeliveryMap.refresh();
  if (typeof window.__refreshFinReport === 'function' && document.getElementById('finRepWrap')) window.__refreshFinReport();
}, 2000);

/* ---- left rail NAV（twin） ---- */
/* ---- left rail ---- */
const NAV = [
  ['map', 'map', '城市地图', '全局运营'], ['stores', 'store', '门店管理', ''], ['analysis', 'chart', '经营分析', ''],
  ['hq', 'building', '总部管理', ''], ['supply', 'truck', '供应链', ''], ['delivery', 'truck', '配送', ''], ['hr', 'users', '人才管理', ''],
  ['market', 'mega', '营销活动', ''], ['develop', 'compass', '城市发展', ''], ['capital', 'coin', '资本市场', ''], ['settings', 'gear', '系统设置', ''],
];
const rail = $('#rail');
NAV.forEach(([k, ik, t, sub], i) => {
  const b = document.createElement('button');
  b.innerHTML = '<span class="ic">' + ic(ik, 19) + '</span>' + t + (sub ? '<span class="sub">' + sub + '</span>' : '');
  if (k === 'map') b.classList.add('on'); b.dataset.k = k;
  b.addEventListener('click', () => {
    rail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    if (k === 'map') closeSheet(); else openSheet(k, t);
  });
  rail.appendChild(b);
  if (i === 0) { const g = document.createElement('div'); g.className = 'grow'; rail.appendChild(g); }
});

/* ---- districts + trade card（twin） ---- */
/* ================= 地图顶部区县 tabs · 按当前城市渲染（sandbox/map-tabs.js 拼入） =================
 * 替代 twin.html 里写死的 DISTS / TRADES（广州四区 + 更多 ▾）：
 * tabs 从 citystats.js 的 CITY_DISTRICTS_BY_CITY 取（广州 / 深圳 / 成都各五区），
 * 切城后重渲染；点 tab 飞到该区、按该区筛地图图钉（只筛我方门店图钉，对手/候选图钉不动）。
 * 商圈卡片只有广州有真实数（TRADES_GZ，与 twin.html 原 TRADES 同数；番禺「大学城商圈」
 * 一行按 CITY_DISTRICTS 番禺区基数补：客流 4.6 万/日 · ¥92/人 · 竞品 41 家，评级无来源记「—」）；
 * 深圳/成都各区客流/人均/竞品均无真实来源，卡片直接隐藏，不编数。
 * 无区县表的城市（上海/北京/杭州）：只留「全市」「更多 ▾」两颗 tab，不编区。
 * 深圳1店 zone 是通用词「居民区」，按现有 cityStoreDistrict 口径落不到任何区（不硬凑），
 * 故点深圳各区 tab 时该店不显示，只在「全市」下出现——与城市总览各区表的口径一致。
 * 界面文案只写游戏世界里的事；本文件不含架构术语。
 * 拼版：本文件内容拼在 twin.html 的「districts + trade areas」段
 * （twin.html 约 1558 行，TRADES / DISTS / setTrade / DISTS.forEach 渲染循环），
 * 在 scripts/build-twin.mjs 的 BLOCKS 里为本文件加一项（start 为本文件首行标记，
 * end 为下一区块「ranking + dynamic todos + shell quick actions」）。
 * 注意两点（2026-12-11 复核，见 AGENTS.md 拼版教训）：
 * ① districts 段在 shell 手写区，不属于任何 BLOCKS 区块（store.js 手工块 end
 * 在「/中央数据仓 GAME」，citypanel-render 块 start 在其后），delivery-map 的
 * end 保持 brands 不动——改它会使 build 按 start 往后找 end 找不到而跳过同步，
 * delivery-map 从此不同步；② 文件内容必须拼在 districts 位置：twin.html 是
 * 单个顶层脚本，districts 代码加载时立即执行，MAPTABS.render('广州') 必须在
 * MAPTABS 已定义后调用，拼到 delivery-map 之后会在启动时报 MAPTABS 未定义。
 * render 调用放在 ranking 标记之后（管理区之外），以免下次拼版被抹掉。
 */
var MAPTABS = (function () {
  /* 城市中心 [lng, lat]：与 expand.js CITY_CENTER_FALLBACK / geobase.js 校准表同数；
   * 无区中心坐标的区（深圳除福田外全部、成都全部）飞到市中心，不编区中心。 */
  var CITY_CENTER = {
    '广州': [113.330, 23.133], '深圳': [114.057, 22.543], '成都': [104.066, 30.660],
    '上海': [121.472, 31.230], '北京': [116.407, 39.904], '杭州': [120.155, 30.274],
  };
  /* 广州商圈卡片（真实数，与 twin.html 原 TRADES 同数；评级/竞争烈度词沿用原文案） */
  var TRADES_GZ = {
    '天河商圈': { flow: '12.8 万/日', spend: '¥128/人', grade: 'S 级', comp: '激烈 · 214 家餐饮', hot: true },
    '北京路商圈': { flow: '11.2 万/日', spend: '¥86/人', grade: 'A 级', comp: '激烈 · 186 家餐饮', hot: true },
    '江南西商圈': { flow: '6.4 万/日', spend: '¥72/人', grade: 'A 级', comp: '中等 · 92 家餐饮', hot: false },
    '白云商圈': { flow: '5.1 万/日', spend: '¥64/人', grade: 'B 级', comp: '中等 · 77 家餐饮', hot: false },
    '科学城商圈': { flow: '3.1 万/日', spend: '¥95/人', grade: 'B 级', comp: '宽松 · 28 家餐饮', hot: false },
    '大学城商圈': { flow: '4.6 万/日', spend: '¥92/人', grade: '—', comp: '41 家餐饮', hot: false },
    '广州全市': { flow: '186 万/日', spend: '¥92/人', grade: '—', comp: '8 家直营门店运营中', hot: false },
  };
  /* 广州四区旧缩放（twin.html 原 DISTS 同数）；番禺新区与白云同级 12.4；深圳/成都各区 13.2 */
  var GZ_ZOOM = { 'tianhe': 13.2, 'yuexiu': 13.4, 'haizhu': 13.0, 'baiyun': 12.4, 'panyu': 12.4 };

  function _cityKey(city) {
    if (city == null) return null;
    var n = String(city);
    if (CITY_CENTER[n]) return n;
    if (/市$/.test(n)) { var b = n.slice(0, -1); if (CITY_CENTER[b]) return b; }
    return null;
  }
  function _currentCity() {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.currentCity === 'function') {
        var c = _cityKey(GAME.sel.currentCity());
        if (c) return c;
      }
    } catch (e) {}
    try {
      if (typeof DeliveryMap !== 'undefined' && DeliveryMap && typeof DeliveryMap.city === 'function') {
        var d = _cityKey(DeliveryMap.city());
        if (d) return d;
      }
    } catch (e) {}
    return '广州';
  }
  function _cityCenter(city) {
    var k = _cityKey(city) || '广州';
    return CITY_CENTER[k] || CITY_CENTER['广州'];
  }
  function _districts(city) {
    var k = _cityKey(city) || '广州';
    try {
      if (typeof CITY_DISTRICTS_BY_CITY !== 'undefined' && CITY_DISTRICTS_BY_CITY && CITY_DISTRICTS_BY_CITY[k]) return CITY_DISTRICTS_BY_CITY[k];
    } catch (e) {}
    return [];
  }
  /* 某城 tabs：全市 + 本城区县 + 更多 ▾；区中心无核实坐标时飞市中心（不编坐标）；
   * trade 为 null 的 tab 点开后商圈卡片隐藏（深圳/成都全部、上海/北京/杭州全部）。 */
  function tabsFor(city) {
    var k = _cityKey(city) || _currentCity();
    var cc = _cityCenter(k);
    var tabs = [{ id: 'all', label: '全市', center: cc, zoom: 11.4, trade: (k === '广州') ? '广州全市' : null }];
    var dists = _districts(k);
    for (var i = 0; i < dists.length; i++) {
      var d = dists[i];
      tabs.push({
        id: d.id, label: d.name,
        center: (d.center && isFinite(d.center[0]) && isFinite(d.center[1])) ? d.center : cc,
        zoom: (k === '广州') ? (GZ_ZOOM[d.id] || 12.4) : 13.2,
        trade: (k === '广州') ? (d.trade || null) : null,
      });
    }
    tabs.push({ id: 'more', label: '更多 ▾', center: cc, zoom: 10.8, trade: (k === '广州') ? '广州全市' : null });
    return tabs;
  }
  /* 商圈卡片数据：只有广州有真实数；其余城市一律 null（调用方隐藏卡片，不编数） */
  function tradeFor(city, trade) {
    if (_cityKey(city) !== '广州' || !trade) return null;
    return TRADES_GZ[trade] || null;
  }
  /* 商圈卡片填充/隐藏（twin.html 原 setTrade 同款行为：无数据时隐藏） */
  function setTrade(name, city) {
    try {
      if (typeof document === 'undefined') return false;
      var card = document.getElementById('tradeCard');
      var t = tradeFor(city == null ? _currentCity() : city, name);
      if (!t) { if (card) card.style.display = 'none'; return false; }
      var set = function (id, v) { var el = document.getElementById(id); if (el) el.textContent = v; };
      set('tcName', name); set('tcFlow', t.flow); set('tcSpend', t.spend); set('tcGrade', t.grade);
      var c = document.getElementById('tcComp');
      if (c) { c.textContent = t.comp; c.className = t.hot ? 'hot' : ''; }
      if (card) card.style.display = 'block';
      return true;
    } catch (e) { return false; }
  }
  function _storeList() {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores && Array.isArray(GAME.state.stores.list)) return GAME.state.stores.list;
    } catch (e) {}
    try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {}
    try { if (typeof window !== 'undefined' && window.MOCK && Array.isArray(window.MOCK.stores)) return window.MOCK.stores; } catch (e) {}
    return [];
  }
  function _findStore(label) {
    var list = _storeList();
    for (var i = 0; i < list.length; i++) if (list[i] && list[i].name === label) return list[i];
    return null;
  }
  /* 按区筛我方门店图钉：districtId 为 'all' / 'more' 时全显；其余只显落到该区的店；
   * 落不到任何区的店（区县映射为 null，如深圳1店）只在「全市」下出现；
   * 查不到档案的图钉不隐藏（不因查不到就误杀）；对手/候选图钉不动。
   * 返回 { shown, total } 供测试与调用方核对。 */
  function filterPins(districtId, city) {
    var res = { shown: 0, total: 0 };
    try {
      if (typeof document === 'undefined' || !document.querySelectorAll) return res;
      var pins = document.querySelectorAll('.cr-pin');
      var k = _cityKey(city) || _currentCity();
      var filtering = districtId && districtId !== 'all' && districtId !== 'more';
      for (var i = 0; i < pins.length; i++) {
        var pin = pins[i];
        try {
          var cls = (pin.className && pin.className.baseVal !== undefined) ? pin.className.baseVal : String(pin.className || '');
          if (cls.indexOf('rival') >= 0 || cls.indexOf('cand') >= 0) continue; /* 对手/候选图钉不动 */
        } catch (e) {}
        res.total++;
        var show = true;
        if (filtering) {
          var label = '';
          try { var lb = (pin.querySelector && pin.querySelector('.lb')) || null; label = lb ? (lb.textContent || '') : ''; } catch (e) {}
          var store = label ? _findStore(label) : null;
          if (store) {
            var d = null;
            try { if (typeof cityStoreDistrict === 'function') d = cityStoreDistrict(store, k); } catch (e) {}
            show = (d === districtId);
          }
        }
        try { if (pin.style) pin.style.display = show ? '' : 'none'; } catch (e) {}
        if (show) res.shown++;
      }
    } catch (e) {}
    return res;
  }
  /* 渲染 tabs 到 #districts（host 省略时自动找）：切城后调 render(city) 即重渲染，
   * 首颗「全市」默认选中；点 tab：飞到该区 + 填商圈卡片 + 按区筛图钉。 */
  function render(city, host) {
    var k = _cityKey(city) || _currentCity();
    var tabs = tabsFor(k);
    try {
      if (typeof document === 'undefined') return tabs;
      host = host || document.getElementById('districts');
      if (!host) return tabs;
      host.innerHTML = '';
      tabs.forEach(function (t, i) {
        var b = document.createElement('button');
        b.textContent = t.label;
        if (i === 0 && b.classList) b.classList.add('on');
        b.addEventListener('click', function () {
          try {
            if (host.querySelectorAll) {
              var bs = host.querySelectorAll('button');
              for (var j = 0; j < bs.length; j++) if (bs[j].classList) bs[j].classList.toggle('on', bs[j] === b);
            }
          } catch (e) {}
          try { if (typeof CITYREAL !== 'undefined' && CITYREAL && typeof CITYREAL.flyTo === 'function') CITYREAL.flyTo(t.center[0], t.center[1], t.zoom, 52); } catch (e) {}
          setTrade(t.trade, k);
          filterPins(t.id, k);
        });
        host.appendChild(b);
      });
    } catch (e) {}
    return tabs;
  }
  /* 切城入口：重渲染 tabs（首颗「全市」选中，图钉全显——新城图钉由 CITYREAL.open 重建，
   * 旧的隐藏状态不带过去）；商圈卡片由 delivery-map 的切城逻辑按城市显隐。 */
  function onCity(city) {
    var tabs = render(city);
    try { filterPins('all', city); } catch (e) {}
    return tabs;
  }
  return {
    tabsFor: tabsFor, tradeFor: tradeFor, setTrade: setTrade,
    render: render, filterPins: filterPins, onCity: onCity, currentCity: _currentCity,
  };
})();

MAPTABS.render('广州');

/* ---- ranking + sparklines（twin） ---- */
/* ---- ranking + dynamic todos + shell quick actions ---- */
/* v2.4 返修：区县 tabs 首渲染已移至顶层脚本末尾（script 块结束前）——MAPTABS.render 读
 * citystats 块的 CITY_DISTRICTS_BY_CITY（约 :14223），放此处会在该变量赋值前执行、
 * _districts() 回退 []，首屏只剩「全市」「更多 ▾」两颗 tab。此处只留旧 districts 块
 * 保留的两个绑定（tradeX 关商圈卡、oppBtn 看科学城），放管理区之外，下次拼版不抹掉 */
$('#tradeX').addEventListener('click', () => $('#tradeCard').style.display = 'none');
$('#oppBtn').addEventListener('click', e => { e.stopPropagation(); if (window.CITYREAL) CITYREAL.flyTo(113.443, 23.172, 13.4, 52); MAPTABS.setTrade('科学城商圈'); });
const crowns = [['♛', '#F5C86B'], ['♛', '#C9D4E0'], ['♛', '#D89A6A']];
let _lastRankKey = '';
function refreshRank() {
  const list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores && GAME.state.stores.list) ? GAME.state.stores.list : window.MOCK.stores;
  const top3 = [...list].sort((a, b) => (b.revenue || 0) - (a.revenue || 0)).slice(0, 3);
  const rk = top3.map(s => s.id + ':' + Math.round(s.revenue || 0)).join('|');
  if (rk === _lastRankKey) return;
  _lastRankKey = rk;
  const el = $('#rankList');
  if (!el) return;
  el.innerHTML = top3.map((s, i) => '<div class="rankRow clickable" data-rank-id="' + s.id + '" title="点击查看单店详情"><span class="rk" style="color:' + crowns[i][1] + '">' + crowns[i][0] + '</span><span class="rn">' + s.name.replace(/（.*?）/, '') + '</span><span class="rv2">' + fmt(s.revenue) + '</span><span class="rd2">▲ ' + (12.6 - i * 2.3).toFixed(1) + '%</span></div>').join('');
  el.querySelectorAll('[data-rank-id]').forEach(row => row.addEventListener('click', () => {
    const sid = +row.dataset.rankId;
    const st = (typeof BIZ !== 'undefined' ? BIZ.storesX : list).find(x => x.id === sid);
    if (st) { openSheet('stores', '门店管理'); renderSection('stores', '单店详情', st); }
  }));
}
refreshRank();

let _lastTodoKey = '';
function refreshTodos() {
  const items = [];
  if (typeof apprCount === 'function') {
    const ac = apprCount();
    if (ac > 0) items.push({ ic: '📋', tx: '总部待审批事项 ' + ac + ' 件待处理', tg: '审批', act: () => { openSheet('hq', '总部管理'); renderSection('hq', '审批中心'); } });
  }
  if (typeof BIZ !== 'undefined' && Array.isArray(BIZ.inv)) {
    const low = BIZ.inv.filter(r => r[4] === '告急' || r[4] === '偏低');
    if (low.length) items.push({ ic: '📦', tx: low[0][0] + '库存' + low[0][4] + '（可供 ' + low[0][3].toFixed(1) + ' 天）', tg: '补货', act: () => openSheet('supply', '供应链') });
  }
  if (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX)) {
    const warnSt = BIZ.storesX.find(s => (s.health || 90) < 85 || (s.rating || 5) < 4);
    if (warnSt) items.push({ ic: '🏪', tx: warnSt.name.replace(/（.*?）/, '') + (warnSt.health < 85 ? '健康度偏低（' + warnSt.health + '分）' : '评分预警（' + warnSt.rating + '分）'), tg: '巡店', act: () => { openSheet('stores', '门店管理'); renderSection('stores', '单店详情', warnSt); } });
  }
  if (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) {
    const actPlan = PLANS.find(p => p.status === 'active');
    if (actPlan) items.push({ ic: '🏗️', tx: '开店管线推进中：' + (actPlan.city || '广州') + '新店筹建', tg: '进度', act: () => { openSheet('develop', '城市发展'); renderSection('develop', '开店管线'); } });
  }
  if (typeof SIM !== 'undefined' && SIM.tax && SIM.tax.pendingReturns && SIM.tax.pendingReturns.length) {
    const r0 = SIM.tax.pendingReturns[0];
    items.push({ ic: r0.status === '逾期' ? '⚠️' : '🧾', tx: r0.period + ' ' + r0.title + '（' + r0.freq + ' · ' + r0.status + '）', tg: '报税', act: () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'tax'); } });
  }
  if (!items.length) items.push({ ic: '✅', tx: '各项经营指标正常，可继续拓展门店', tg: '选址', act: () => openSheet('develop', '城市发展') });
  const tk = items.map(x => x.tx).join('|');
  if (tk === _lastTodoKey) return;
  _lastTodoKey = tk;
  const badge = $('#bkTodoBadge'), box = $('#todoList');
  if (badge) badge.textContent = items.length;
  if (!box) return;
  box.innerHTML = items.slice(0, 3).map((it, idx) => '<div class="todoRow clickable" data-todo="' + idx + '"><span>' + it.ic + '</span><span>' + it.tx + '</span><span class="tg">' + it.tg + '</span></div>').join('');
  box.querySelectorAll('[data-todo]').forEach(el => el.addEventListener('click', () => { const it = items[+el.dataset.todo]; if (it && it.act) it.act(); }));
}
/* ---- sparklines + heatmap ---- */
document.querySelectorAll('.spark').forEach(cv => {
  const x = cv.getContext('2d'); const w = cv.width = 240, h = cv.height = 40; const seed = +cv.dataset.seed;
  const pts = [];
  for (let i = 0; i <= 24; i++) pts.push([i * (w / 24), h - 6 - (Math.sin(i * .55 + seed) * .5 + .5) * (h - 16) - i * .35]);
  const g = x.createLinearGradient(0, 0, 0, h);
  g.addColorStop(0, 'rgba(245,168,61,0.28)'); g.addColorStop(1, 'rgba(245,168,61,0)');
  x.fillStyle = g; x.beginPath(); x.moveTo(0, h);
  pts.forEach(p => x.lineTo(p[0], p[1]));
  x.lineTo(w, h); x.closePath(); x.fill();
  x.strokeStyle = '#F5A83D'; x.lineWidth = 2.2; x.beginPath();
  pts.forEach((p, i) => i ? x.lineTo(p[0], p[1]) : x.moveTo(p[0], p[1]));
  x.stroke();
  const last = pts[pts.length - 1];
  x.fillStyle = '#FFD98A'; x.beginPath(); x.arc(last[0] - 2, last[1], 3, 0, 6.29); x.fill();
});

/* ---- dynamic events + ticker（twin） ---- */
/* ---- dynamic events ---- */
const EVSTORE = window.MOCK.stores.map(s => s.name);
const EVENTS = [
  { ic: '👥', tx: '天河城商圈今日客流同比上升 12.6%，餐饮消费持续走高', sub: '客流变化 · 天河区 · 刚刚', fly: [113.325, 23.135, 13.2] },
  { ic: '🆚', tx: '竞品「粤陈记」在珠江新城新开旗舰店，距我方行无疆·天河城店仅 800 米', sub: '竞品动态 · 天河区 · 12 分钟前', fly: [113.335, 23.12, 13.6] },
];
const EV_TPL = [
  () => ({ ic: '⚠️', tx: EVSTORE[Math.random() * EVSTORE.length | 0] + ' 评分波动，差评关键词：出餐慢，建议立即诊断', sub: '门店异常 · 实时推送', fly: [113.325, 23.135, 13.8] }),
  () => ({ ic: '👥', tx: ['北京路', '江南西', '白云新城'][Math.random() * 3 | 0] + '商圈客流' + (Math.random() > .5 ? '上升 ' : '回落 ') + (4 + Math.random() * 9).toFixed(1) + '%，晚市预订量同步变化', sub: '客流变化 · 实时推送', fly: [113.29, 23.12, 12.8] }),
  () => ({ ic: '🆚', tx: '竞品「' + ['味先生', '老广记', '点都德式茶楼'][Math.random() * 3 | 0] + '」推出 ' + (Math.random() > .5 ? '工作日双人餐 6.8 折' : '新品限时买一送一') + '，周边门店注意分流', sub: '竞品动态 · 实时推送', fly: [113.317, 23.095, 13.4] }),
  () => ({ ic: '📍', tx: '选址机会：科学城商圈新入驻 3 家写字楼，午市客群预计 +18%，竞争宽松', sub: '选址机会 · 黄埔区', fly: [113.443, 23.172, 13.4] }),
  () => ({ ic: '🚚', tx: '猪肉批发价本周 +6.1%，供应链已锁定替代供应商，毛利影响可控', sub: '供应链 · 实时推送', fly: null }),
];
let evUnread = 2, tickIdx = 0;
function renderEvents() {
  $('#evList').innerHTML = EVENTS.map(e => '<div class="ev"><div class="et">' + e.ic + ' ' + e.tx + '</div><div class="em">' + e.sub + '</div></div>').join('');
  $('#evBadge').textContent = evUnread; $('#evBadge').style.display = evUnread ? '' : 'none';
}
renderEvents();
setInterval(() => {
  const msgs = EVENTS.map(e => e.tx);
  tickIdx = (tickIdx + 1) % msgs.length;
  const el = $('#tickTxt'); el.style.opacity = 0;
  setTimeout(() => { el.textContent = msgs[tickIdx]; el.style.opacity = 1; }, 400);
}, 6000);
let toastTimer = null;
window.__TWIN_PREFS = window.__TWIN_PREFS || { d3: true, wx: true, bgm: false, events: true };
function pushEvent() {
  if (window.__TWIN_PREFS && window.__TWIN_PREFS.events === false) return;
  const e = EV_TPL[Math.random() * EV_TPL.length | 0]();
  EVENTS.unshift(e); evUnread++; renderEvents();
  // v1.5.2：弹层开着时当次推送跳过不弹（事件已记入列表，下一轮再判断）
  var _sw = document.querySelector('#sheetWrap');
  if (_sw && _sw.classList.contains('on')) return;
  $('#toastIc').textContent = e.ic; $('#toastTx').textContent = e.tx; $('#toastSub').textContent = e.sub;
  $('#toastBtn').onclick = () => { if (e.fly && window.CITYREAL) CITYREAL.flyTo(e.fly[0], e.fly[1], e.fly[2], 52); hideToast(); };
  $('#toast').classList.add('on');
  clearTimeout(toastTimer); toastTimer = setTimeout(hideToast, 7000);
}
function hideToast() { $('#toast').classList.remove('on'); }
setTimeout(pushEvent, 20000); setInterval(pushEvent, 45000);
$('#btnEvents').addEventListener('click', () => { $('#evPanel').classList.toggle('on'); evUnread = 0; renderEvents(); });

/* ---- transport controls（twin） ---- */
/* ---- transport controls ---- */
function setSpeed(s) {
  speed = s;
  if (typeof SIM !== 'undefined') SIM.speed = s;
  document.querySelectorAll('.spd button').forEach(b => b.classList.toggle('on', +b.dataset.spd === s));
  $('#btnPause').textContent = s === 0 ? '▶' : '⏸'; $('#btnPause').classList.toggle('on', s === 0);
}
document.querySelectorAll('.spd button').forEach(b => b.addEventListener('click', () => setSpeed(+b.dataset.spd)));
$('#btnPause').addEventListener('click', () => setSpeed(speed === 0 ? 1 : 0));
$('#btnStep').addEventListener('click', () => { if (typeof SIM !== 'undefined') { const _sp = SIM.speed; if (SIM.speed === 0) SIM.speed = 1; SIM.tick(1440); SIM.speed = _sp; } else { gDay++; gMin = 7 * 60; } renderClock(); if (window.CITYREAL) CITYREAL.syncClock(gDay, gMin / 60); if (typeof talentTick === 'function') talentTick(); if (typeof refreshBottom === 'function') refreshBottom(); if (typeof refreshCityPanel === 'function') refreshCityPanel(); });
$('#btnSave').addEventListener('click', () => twinSaveManual());
$('#btnSettings').addEventListener('click', () => openSheet('settings', '系统设置'));

/* ---- BIZ seed + wireBIZ（twin，与 mobile 旧种子同值） ---- */
/* ---- professional management suite ---- */
const MGR = ['赵明轩', '何丽娜', '马俊杰', '朱晓燕', '胡文斌', '郭雪梅', '林志鹏', '罗美玲'];
const BIZ = {
  storesX: window.MOCK.stores.map((s, i) => ({ ...s, mgr: MGR[i % MGR.length], area: [120, 210, 130, 60, 300, 110, 190, 260][i], seats: 40 + (i * 13) % 50, open: '20' + (21 + i % 3) + '-0' + (1 + i % 9) + '-15', lease: i === 2 ? '2026-03 到期' : i === 5 ? '2026-06 到期' : '2028 年后', health: [92, 74, 88, 95, 81, 90, 86, 97][i], cert: i === 1 ? '健康证 3 人待续期' : i === 4 ? '消防年检临近' : '齐全' })),
  menuTop: [['招牌麻辣烫（大份）', 1280, '¥32'], ['现炒回锅肉饭', 964, '¥28'], ['手工米线（酸辣）', 857, '¥24'], ['炭火烤鱼（小份）', 743, '¥68'], ['时令小炒拼盘', 512, '¥36']],
  inv: [
    ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常'], ['鸡蛋', '3,860 枚', '920 枚', 4.2, '正常'], ['食用油（大豆）', '420 升', '96 升', 4.4, '正常'],
    ['面粉（高筋）', '680 斤', '210 斤', 3.2, '偏低'], ['大米（东北）', '2,150 斤', '480 斤', 4.5, '正常'], ['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'],
    ['辣椒（干）', '96 斤', '18 斤', 5.3, '正常'], ['花椒', '42 斤', '6 斤', 7.0, '正常'], ['鸡精/调味包', '210 包', '55 包', 3.8, '偏低'], ['冻品虾仁', '160 斤', '34 斤', 4.7, '正常'],
  ],
  pos: [
    ['PO-2026-0841', '白云肉联食品', '肉类', 28600, '待审批'], ['PO-2026-0840', '江南果菜批发', '蔬菜', 9200, '待审批'],
    ['PO-2026-0839', '珠江水产', '水产', 15400, '已发货'], ['PO-2026-0838', '南方面粉集团', '粮油', 12800, '已入库'],
    ['PO-2026-0837', '大旺冻品', '冻品', 7600, '已发货'],
  ],
  cand: { '投递': [['何俊杰 · 服务员', '28 岁 · 2 年经验'], ['邓小琳 · 收银', '24 岁 · 1 年经验']], '面试': [['罗志强 · 厨师', '粤菜 6 年 · 已试菜'], ['谢安琪 · 服务员', '形象佳 · 英语流利']], '录用': [['冯子豪 · 店长储备', '连锁经验 3 年']], '入职': [['唐雨桐 · 服务员', '明日到店报到']] },
  reviews: [
    ['行无疆·天河城店', 5, '出餐快，麻辣烫汤底绝了，服务员还主动加汤，会再来！', '大众点评 · 2 小时前', true],
    ['行无疆·北京1店', 2, '等了 25 分钟才上菜，隔壁桌都吃完了，差评关键词：出餐慢。', '美团 · 5 小时前', false],
    ['行无疆·广州2店', 4, '环境不错，烤鱼分量足，就是晚市太吵。', '大众点评 · 昨天', true],
    ['行无疆·上海2店', 1, '收银排队很久，菜品口味也变淡了，希望改进。', '美团 · 昨天', false],
    ['行无疆·广州1店', 5, '米线劲道，酸辣度刚好，公司楼下宝藏店。', '大众点评 · 2 天前', true],
  ],
  rivals: [
    ['粤陈记', '广州 14 家', '珠江新城新开旗舰店 · 距我方 800 米', '高'], ['味先生', '广州 9 家', '工作日双人餐 6.8 折促销中', '中'],
    ['老广记', '广州 22 家', '老字号品牌 · 推出平价快餐线', '中'], ['点都德式茶楼', '广州 6 家', '早茶时段排队王 · 客群重叠低', '低'],
  ],
  sites: [
    ['行无疆·科学城·万达广场店', '科学城商圈', '260 ㎡', '¥86,000', '3.1 万', 28, 91, '14 个月'], ['行无疆·番禺·大学城北亭店', '大学城商圈', '190 ㎡', '¥42,000', '4.6 万', 41, 86, '11 个月'],
    ['行无疆·白云·嘉禾望岗店', '交通枢纽', '210 ㎡', '¥55,000', '5.2 万', 36, 84, '13 个月'], ['行无疆·海珠·客村丽影店', '客村商圈', '175 ㎡', '¥61,000', '3.8 万', 52, 79, '17 个月'],
    ['行无疆·荔湾·上下九步行街店', '老城商圈', '150 ㎡', '¥48,000', '6.1 万', 88, 72, '21 个月'],
  ],
  pipe: { '选址评估': [['行无疆·番禺大学城店', '评分 86 · 待立项会'], ['行无疆·客村丽影店', '评分 79 · 复核中']], '商务签约': [['行无疆·科学城万达店', '租金谈判 · 法务审约']], '装修施工': [['行无疆·杭州湖滨店', '进度 82% · 预计 6 天完工']], '招聘培训': [['深圳海岸城2店', '已招 14/18 人']], '筹备开业': [['行无疆·成都太古里店', '证照办理中 · 定档国庆']] },
};
GAME.wireBIZ(BIZ); /* 门店/库存/订单接进 GAME：MOCK.stores 与 BIZ.storesX 从此是同一张表 */
/* v1.1 修复：此处不再顶层调用 refreshTodos()——它经 apprCount→seedAppr→newAppr
   读到后文的 const APPR_TYPES，声明前调用会抛 TDZ 错误并中断整个主脚本块
   （const SIM 在 3643 行才初始化，之后区间回调会无限报 Cannot access 'SIM'）。
   基线本就没有这次提前调用；待办 ticker 由后文存档启动处的 refreshBottom() 与 500ms
   区间回调在同一次加载内填充，行为不变。 */
if (typeof refreshRank === 'function') refreshRank();
(function bindShellActions() {
  const go = (k, title, tab) => {
    rail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === k));
    openSheet(k, title);
    if (tab) renderSection(k, tab);
  };
  const sc = $('#stCashCard'); if (sc) sc.addEventListener('click', () => go('analysis', '经营分析', '损益总览'));
  const sr = $('#stRevCard'); if (sr) sr.addEventListener('click', () => go('analysis', '经营分析', '单店对比'));
  const ss = $('#stStoreCard'); if (ss) ss.addEventListener('click', () => go('stores', '门店管理', '门店总览'));
  const bm1 = $('#bkOverviewMore'); if (bm1) bm1.addEventListener('click', () => go('analysis', '经营分析', '损益总览'));
  const bm2 = $('#bkRankMore'); if (bm2) bm2.addEventListener('click', () => go('stores', '门店管理', '门店总览'));
  const bm3 = $('#bkTodoMore'); if (bm3) bm3.addEventListener('click', () => go('hq', '总部管理', '审批中心'));
  const ch = $('#cpHeatLayer'); if (ch) ch.addEventListener('click', () => {
    if (window.CITYREAL && typeof CITYREAL.toggleLayer === 'function') {
      const on = CITYREAL.toggleLayer('heat');
      const btn = $('#mapTools button[data-ml="heat"]'); if (btn) btn.classList.toggle('on', on);
      toastMsg(on ? '已开启商圈热力图层' : '已隐藏商圈热力图层');
    }
  });
  const mt = $('#mapTools');
  if (mt) mt.querySelectorAll('button').forEach(btn => btn.addEventListener('click', () => {
    const ml = btn.dataset.ml;
    if (ml === 'reset') {
      if (window.CITYREAL) CITYREAL.flyTo(113.30, 23.175, 11.4, 52);
      document.getElementById('districts').querySelectorAll('button').forEach((x, idx) => x.classList.toggle('on', idx === 0));
      return;
    }
    if (window.CITYREAL && typeof CITYREAL.toggleLayer === 'function') {
      const on = CITYREAL.toggleLayer(ml);
      btn.classList.toggle('on', on);
    }
  }));
  document.addEventListener('keydown', e => {
    const tag = e.target && e.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT') return;
    if (e.code === 'Space') { e.preventDefault(); setSpeed(speed === 0 ? 1 : 0); }
    else if (e.key === '1') setSpeed(1);
    else if (e.key === '2') setSpeed(2);
    else if (e.key === '3') setSpeed(4);
    else if ((e.key === 'm' || e.key === 'M') && $('#sheetWrap').classList.contains('on')) {
      closeSheet();
      rail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === 'map'));
    }
  });
})();

/* ---- sheet vars + setTabs/openSheet/renderSection（twin） ---- */
let sheetTable = null, sheetCharts = [], curSection = null, curTab = '', curStore = null;
const AXD = { axisLine: { lineStyle: { color: 'rgba(255,255,255,.22)' } }, axisLabel: { color: '#8FA6BE' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.07)' } } };
function loadCssOnce(href) {
  if (_assetPromises[href]) return _assetPromises[href];
  _assetPromises[href] = new Promise(res => {
    const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = href;
    l.onload = res; l.onerror = res; document.head.appendChild(l);
  });
  return _assetPromises[href];
}
function loadJsOnce(src) {
  if (_assetPromises[src]) return _assetPromises[src];
  _assetPromises[src] = new Promise((res, rej) => {
    const s = document.createElement('script'); s.src = src;
    s.onload = res; s.onerror = rej; document.head.appendChild(s);
  });
  return _assetPromises[src];
}
function ensureECharts() { return typeof echarts !== 'undefined' ? Promise.resolve() : loadJsOnce('vendor/echarts.min.js'); }
function ensureTabulator() {
  if (typeof Tabulator !== 'undefined') return Promise.resolve();
  return Promise.all([loadCssOnce('vendor/tabulator.min.css'), loadJsOnce('vendor/tabulator.min.js')]);
}
function ensureChina() { return window.CHINA ? Promise.resolve() : loadJsOnce('china.js'); }
function mountChart(elOrSel, option, onInit) {
  const el = typeof elOrSel === 'string' ? $(elOrSel) : elOrSel;
  if (!el) return;
  ensureECharts().then(() => {
    if (!(document.body && document.body.contains(el))) return;
    const c = echarts.init(el);
    c.setOption(option);
    sheetCharts.push(c);
    if (onInit) onInit(c);
  }).catch(() => {});
}
function mountTable(sel, config, onReady, onFail) {
  var _LOAD_TIMEOUT_MS = 10000; /* v2.19：config.listName 是这张名单的名字（如「部门名单」），失败占位按名显示；不传保持原句。签名行与行数不动（校验锚点/跳过区写死），listName 也不进 Tabulator 配置。 */
  const el = typeof sel === 'string' ? $(sel) : sel;
  if (!el) return;
  const seq = ++_tableSeq;
  var _done = false;
  var _fail = function () {
    if (_done || seq !== _tableSeq || !(document.body && document.body.contains(el))) return;
    _done = true; clearTimeout(_timer);
    try { delete _assetPromises['vendor/tabulator.min.js']; } catch (e) {}
    delete _assetPromises['vendor/tabulator.min.css'];
    el.innerHTML = '<div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">' + ((config && typeof config.listName === 'string' && config.listName) ? config.listName + '暂时打不开，稍后再进来看' : '名单暂时打不开，稍后再进来看') + '</div>';
    if (onFail) onFail(el, seq);
  };
  var _timer = setTimeout(_fail, _LOAD_TIMEOUT_MS);
  ensureTabulator().then(() => {
    if (_done) return;
    if (seq !== _tableSeq || !(document.body && document.body.contains(el))) return;
    _done = true; clearTimeout(_timer);
    el.innerHTML = '';
    if (sheetTable) { try { sheetTable.destroy(); } catch (e) {} sheetTable = null; }
    var _tabCfg = Object.assign({}, config); delete _tabCfg.listName; sheetTable = new Tabulator(el, _tabCfg);
    if (onReady) onReady(sheetTable, seq);
  }).catch(() => { _fail(); });
}
function cleanupBody() { if (sheetTable) { sheetTable.destroy(); sheetTable = null; } sheetCharts.forEach(c => c.dispose()); sheetCharts = []; }
function closeSheet() { $('#sheetWrap').classList.remove('on'); cleanupBody(); }
$('#sheetX').addEventListener('click', closeSheet);
$('#sheetExport').addEventListener('click', () => {
  if (sheetTable) { sheetTable.download('csv', $('#sheetTitle').textContent + '.csv'); toastMsg('已导出 ' + $('#sheetTitle').textContent + '.csv'); }
  else toastMsg('当前视图没有表格可导出');
});
$('#sheetWrap').addEventListener('click', e => { if (e.target.id === 'sheetWrap') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); $('#evPanel').classList.remove('on'); const cs = document.getElementById('crSheet'); if (cs) cs.classList.remove('on'); } });
/* v2.1 回看入口接线（REPLAY-SPLICE.md §3）：data-replay-* 统一委托；打开即快照、只读、不写存档，关闭即回 live 界面。 */
document.addEventListener('click', function (e) {
  var t = (e.target && e.target.closest) ? e.target.closest('[data-replay-day],[data-replay-open],[data-replay-tab],[data-replay-cat],[data-replay-chain]') : null;
  if (!t) return;
  if (typeof REPLAYUI === 'undefined' || typeof REPLAY_UI_READY === 'undefined' || !REPLAY_UI_READY) return;
  var B = document.getElementById('sheetBody'); if (!B) return;
  var _day = t.getAttribute('data-replay-day');
  var _store = t.getAttribute('data-replay-store');
  var d = (_day != null && _day !== '') ? +_day : null;
  var sId = (_store != null && _store !== '') ? +_store : null;
  var html = null;
  try {
    if (t.getAttribute('data-replay-open') === 'daylist') html = REPLAYUI.dayListHTML();
    else if (t.hasAttribute('data-replay-chain')) { var ch = (typeof REPLAY !== 'undefined' && REPLAY.chain) ? REPLAY.chain(+t.getAttribute('data-replay-chain')) : null; html = REPLAYUI.chainHTML(ch); }
    else if (t.getAttribute('data-replay-tab') === 'events') html = REPLAYUI.openEvents(d, sId);
    else if (t.hasAttribute('data-replay-cat')) html = REPLAYUI.openEvents(d, sId, t.getAttribute('data-replay-cat'));
    else if (t.hasAttribute('data-replay-day')) html = REPLAYUI.openDay(d, sId);
  } catch (err) { return; }
  if (!html) return;
  document.getElementById('sheetWrap').classList.add('on');
  var _st = document.getElementById('sheetTitle'); if (_st) _st.textContent = '回看';
  var _ss = document.getElementById('sheetSub'); if (_ss) _ss.textContent = '只能看，不能改——那天的账已经结了。';
  var _tabs = document.getElementById('sheetTabs'); if (_tabs) _tabs.innerHTML = '';
  B.innerHTML = html;
  B.scrollTop = 0;
});
window.twinOpenStoreDetail = function (nameOrId) {
  const st = (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX)) ? (BIZ.storesX.find(x => x.name === nameOrId || x.id === nameOrId) || BIZ.storesX[0]) : null;
  if (!st) return;
  rail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === 'stores'));
  openSheet('stores', '门店管理');
  renderSection('stores', '单店详情', st);
};
window.twinOpenDevelop = function (tab) {
  rail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === 'develop'));
  openSheet('develop', '城市发展');
  if (tab) renderSection('develop', tab);
};
$('#btnReport').addEventListener('click', () => openSheet('analysis', '经营分析'));
$('#btnMarket').addEventListener('click', () => openSheet('develop', '城市发展'));
function setTabs(list, active) {
  const T = $('#sheetTabs');
  T.innerHTML = list.map(t => '<button data-t="' + t + '"' + (t === active ? ' class="on"' : '') + '>' + t + '</button>').join('');
  T.querySelectorAll('button').forEach(b => b.addEventListener('click', () => renderSection(curSection, b.dataset.t)));
}
function openSheet(k, title) {
  closeSheet(); curSection = k; curStore = null;
  $('#sheetTitle').textContent = title; $('#sheetCrumb').textContent = title; $('#sheetWrap').classList.add('on');
  const DEF = { stores: '门店总览', analysis: '损益总览', hq: '总部总览', supply: '库存监控', delivery: '今日订单', hr: '人才总览', market: '进行中活动', develop: '全国版图', city: '广州市场', settings: '' };
  renderSection(k, DEF[k] || '');
}
function healthPill(h) { return '<span class="pill' + (h < 80 ? ' warn' : h < 88 ? ' mid' : '') + '">' + h + ' 分</span>'; }
function renderSection(k, tab, arg) {
  cleanupBody(); curTab = tab;
  const B = $('#sheetBody');
  if (k === 'stores') return secStores(B, tab, arg);
  if (k === 'analysis') return secAnalysis(B, tab);
  if (k === 'hq') return secHQ(B, tab);
  if (k === 'supply') return secSupply(B, tab);
  if (k === 'delivery') return secDelivery(B, tab);
  if (k === 'hr') return secHR(B, tab);
  if (k === 'market') return secMarket(B, tab);
  if (k === 'develop') return secDevelop(B, tab);
  if (k === 'city') return secCity(B, tab);
  if (k === 'capital') { setTabs([], ''); $('#sheetSub').textContent = ''; if (typeof capCapitalHome === 'function') { capCapitalHome(B, null); return; } B.innerHTML = '<div class="miniCard glass"><h4>资本市场</h4><div style="font-size:12px;color:var(--mut);font-weight:700">市场还没开门，稍后再看。</div></div>'; return; }
  if (k === 'settings') return secSettings(B);
}

/* ---- sections only in twin（sandbox 里没有或已过时） ---- */
let CAMPS = [['抖音团购 · 双人餐', '投放 ¥18,000 · 核销 3,214 单', 'ROI <b>3.8×</b> · 带动营收 ¥24.6 万', 72], ['会员日 · 每月 8 号', '会员 12.4 万人 · 复购率 41%', '客单价 <b>+16%</b>', 45], ['新品上市 · 秋季菜单', '6 道新品 · 试卖 14 天', '好评率 <b>94%</b> · 毛利 63%', 58], ['小红书探店合作', '12 位本地达人 · 曝光 86 万', '到店转化 <b>+9.2%</b>', 33], ['企业团餐拓展', '签约 7 家写字楼客户', '月增收 <b>¥11.8 万</b>', 26], ['外卖平台冲榜', '天河商圈类目第 3', '单量 <b>+22%</b> · 评分 4.8', 81]];

function secStores(B, tab, arg) {
  setTabs(['门店总览', '单店详情'], tab);
  $('#sheetSub').textContent = '';
  if (tab === '单店详情') return storeDetail(B, arg || curStore || BIZ.storesX[0]);
  curStore = null;
  const list = BIZ.storesX;
  const cities = [...new Set(list.map(s => s.city).filter(Boolean))];
  const openCnt = list.filter(s => (s.status || '营业中') === '营业中').length;
  const avgRating = list.length ? (list.reduce((n, s) => n + (s.rating || 4.2), 0) / list.length).toFixed(1) : '—';
  const avgHealth = list.length ? (list.reduce((n, s) => n + (s.health || 85), 0) / list.length).toFixed(1) : '—';
  const lowHealthCnt = list.filter(s => (s.health || 85) < 85).length;
  const dayRev = list.reduce((n, s) => n + (s.revenue || 0), 0);
  const dayProf = list.reduce((n, s) => n + (s.profit || 0), 0);
  const alerts = [];
  list.forEach(s => {
    if ((s.rating || 5) < 4) alerts.push({ cls: '', ic: '🔴', tx: s.name + ' 评分 ' + s.rating + ' · 差评预警', id: s.id });
    if (s.cert && s.cert !== '齐全') alerts.push({ cls: 'warn', ic: '🟡', tx: s.name + ' ' + s.cert, id: s.id });
    if ((s.health || 90) < 85) alerts.push({ cls: 'warn', ic: '🟡', tx: s.name + ' 健康度 ' + s.health + ' 分 · 需巡检', id: s.id });
    if (s.status && s.status !== '营业中') alerts.push({ cls: 'info', ic: '🔵', tx: s.name + ' · ' + s.status, id: s.id });
  });
  const alertHtml = alerts.length
    ? alerts.slice(0, 4).map(a => '<span class="alertChip ' + a.cls + '" data-al-id="' + a.id + '" style="cursor:pointer" title="点击进入该店处理">' + a.ic + ' ' + a.tx + '</span>').join('')
    : '<span class="alertChip info">🟢 全部门店证照齐全、运营健康</span>';
  B.innerHTML = '<div class="toolRow"><input id="stQ" placeholder="搜索门店名称 / 店长…" style="width:190px"><select id="stCity"><option value="">全部城市</option>' + cities.map(c => '<option>' + c + '</option>').join('') + '</select><select id="stStatus"><option value="">全部状态</option><option>营业中</option><option>停业整顿</option><option>装修中</option><option>筹备中</option></select><button class="actBtn blue" id="btnBatchInspect" title="为低健康度门店派发巡检">批量巡检</button><button class="actBtn" id="btnBatchCert" title="一键办理待续期证照">一键续期证照</button><span class="cnt" id="stCount"></span></div><div class="alertStrip">' + alertHtml + '</div>' +
    '<div class="kpiRow">' + [['明细门店', openCnt + '<small> / ' + list.length + ' 家营业</small>', '全公司共 ' + GAME_STORES + ' 家'], ['平均评分', avgRating + '<small> 分</small>', list.filter(s => (s.rating || 5) < 4).length ? list.filter(s => (s.rating || 5) < 4).length + ' 家待提升' : '口碑良好'], ['平均健康度', avgHealth + '<small> 分</small>', lowHealthCnt ? lowHealthCnt + ' 家低于 85' : '全员达标'], ['日均总营收', fmt(dayRev), '日净利润 ' + fmt(dayProf)]].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div><div id="storeTbl"></div>';
  B.querySelectorAll('[data-al-id]').forEach(el => el.addEventListener('click', () => {
    const st = list.find(x => x.id === +el.dataset.alId);
    if (st) storeDetail(B, st);
  }));
  $('#btnBatchInspect').addEventListener('click', () => {
    let cnt = 0;
    list.forEach(s => { if ((s.health || 85) < 88) { s.health = Math.min(100, (s.health || 80) + 4); cnt++; } });
    toastMsg(cnt ? '已对 ' + cnt + ' 家门店完成督导巡检，健康度提升' : '所有门店健康度良好，无需巡检');
    secStores(B, '门店总览');
  });
  $('#btnBatchCert').addEventListener('click', () => {
    let cnt = 0;
    list.forEach(s => { if (s.cert && s.cert !== '齐全') { s.cert = '齐全'; s.health = Math.min(100, (s.health || 85) + 3); cnt++; } });
    toastMsg(cnt ? '已为 ' + cnt + ' 家门店办理证照续期与年检' : '全部门店证照已齐全');
    secStores(B, '门店总览');
  });
  // 只刷新计数，不调 setFilter：dataFiltered 回调里再调 setFilter 会同步再触发
  // dataFiltered，回调里再调 applyStoreFilter 即无限递归（实测 Maximum call stack
  // size exceeded，设计稿 §2.4「重设同条件不形成递归触发」在实测中不成立）。
  const updateStoreCount = () => {
    if (!sheetTable) return;
    const q = $('#stQ').value.trim(), city = $('#stCity').value, st = $('#stStatus').value;
    var _n = sheetTable.getDataCount('active');
    // 表还没建好时计数为 0：无过滤条件不覆写（保留 list.length 的初始值），等 dataFiltered 来纠正；
    // 有过滤条件时 0 是真实空结果，照写。
    if (_n === 0 && !q && !city && !st) return;
    $('#stCount').textContent = '共 ' + _n + ' 家门店';
  };
  const applyStoreFilter = () => {
    if (!sheetTable) return;
    const q = $('#stQ').value.trim(), city = $('#stCity').value, st = $('#stStatus').value;
    sheetTable.setFilter(d => (!q || d.name.includes(q) || (d.mgr && d.mgr.includes(q))) && (!city || d.city === city) && (!st || (d.status || '营业中') === st));
    updateStoreCount();
  };
  ['stQ', 'stCity', 'stStatus'].forEach(id => $('#' + id).addEventListener('input', applyStoreFilter));
  $('#stCount').textContent = '共 ' + list.length + ' 家门店';
  mountTable('#storeTbl', {
    listName: '门店名单', data: list, layout: 'fitColumns', height: 408,
    columns: [
      { title: '门店', field: 'name', widthGrow: 1.3 }, { title: '店长', field: 'mgr', width: 110, formatter: c => portraitImg(c.getValue(), 24) + ' ' + c.getValue() },
      { title: '城市 · 商圈', formatter: c => c.getRow().getData().city + ' · ' + c.getRow().getData().zone, widthGrow: 1.4 },
      { title: '今日营收', field: 'revenue', hozAlign: 'right', formatter: c => '<b>' + fmt(c.getValue()) + '</b>' },
      { title: '净利润', field: 'profit', hozAlign: 'right', formatter: c => '<span style="color:' + (c.getValue() < 0 ? '#FF9D9D' : '#7BC98F') + '">' + fmt(c.getValue()) + '</span>' },
      { title: '面积', field: 'area', hozAlign: 'right', width: 76, formatter: c => c.getValue() + '㎡' },
      { title: '状态', field: 'status', hozAlign: 'center', width: 82, formatter: c => { const v = c.getValue() || '营业中'; return '<span class="pill' + (v === '营业中' ? '' : v === '停业整顿' ? ' warn' : ' mid') + '">' + v + '</span>'; } },
      { title: '评分', field: 'rating', hozAlign: 'center', formatter: c => '<span style="color:' + (c.getValue() < 4 ? '#FF9D9D' : '#F5C86B') + '">' + c.getValue() + '</span>' },
      { title: '健康度', field: 'health', hozAlign: 'center', formatter: c => healthPill(c.getValue()) },
      { title: '证照', field: 'cert', widthGrow: 1.4, formatter: c => c.getValue() === '齐全' ? '<span style="color:#7BC98F">齐全</span>' : '<span style="color:#FF9D9D">' + c.getValue() + '</span>' },
      { title: '操作', width: 84, hozAlign: 'center', formatter: () => '<button class="actBtn">详情 →</button>' },
    ],
  }, function (t) { t.on('dataFiltered', updateStoreCount); applyStoreFilter(); });
  B.querySelector('#storeTbl').addEventListener('click', e => {
    const rowEl = e.target.closest('.tabulator-row');
    if (!rowEl || !sheetTable) return;
    const rc = sheetTable.getRow(rowEl);
    if (rc) storeDetail(B, rc.getData());
  });
}

function storeDetail(B, s) {
  curStore = s; setTabs(['门店总览', '单店详情'], '单店详情');
  $('#sheetSub').textContent = s.name + ' · 单店经营档案';
  const days = Array.from({ length: 14 }, (_, i) => (i + 1) + '日');
  const sdata = days.map((_, i) => Math.round(s.revenue * (0.82 + ((i * 29 + s.id * 7) % 34) / 100)));
  const flow = (typeof SIM !== 'undefined' && typeof SIM.flowState === 'function') ? SIM.flowState(s) : null;
  const staffCnt = s.staff || 12;
  const isClosed = (s.status || '营业中') !== '营业中';
  const storeSel = '<select id="sdPick" style="background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:7px;color:#FFF3D6;padding:4px 8px;font:inherit;font-size:12px;font-weight:800">' + BIZ.storesX.map(x => '<option value="' + x.id + '"' + (x.id === s.id ? ' selected' : '') + '>' + x.name + '</option>').join('') + '</select>';
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:14px;align-items:center;flex-wrap:wrap"><div><div style="display:flex;align-items:center;gap:10px;flex-wrap:wrap">' + storeSel + '<span class="pill' + (isClosed ? ' warn' : '') + '">' + (s.status || '营业中') + '</span></div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:5px">店长 ' + portraitImg(s, 56) + ' ' + s.mgr + ' · ' + s.city + ' ' + s.zone + ' · ' + s.area + '㎡ / ' + (s.seats || 40) + ' 座 · 在店员工 <b>' + staffCnt + ' 人</b> · 证照 <b style="color:' + (s.cert === '齐全' ? '#7BC98F' : '#FF9D9D') + '">' + s.cert + '</b></div></div>' +
    '<div style="margin-left:auto;display:flex;gap:6px;flex-wrap:wrap"><button class="actBtn blue" id="sdLocate">地图定位</button><button class="actBtn blue" id="sdInspect">派巡店</button>' + (s.cert !== '齐全' ? '<button class="actBtn" id="sdCert">续期证照</button>' : '') + '<button class="actBtn" id="sdUpgrade">装修升级</button><button class="actBtn ' + (isClosed ? '' : 'red') + '" id="sdToggleOpen">' + (isClosed ? '恢复营业' : '停业整顿') + '</button></div></div>' +
    '<div id="sdMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>' +
    '<div class="grid2"><div class="miniCard glass"><h4>近 14 天营收</h4><div id="chStore" style="height:200px"></div><div class="kvR"><span>今日营收 / 净利润</span><b>' + fmt(s.revenue) + ' / ' + fmt(s.profit) + '</b></div><div class="kvR"><span>健康度 / 评分</span><b>' + s.health + ' 分 · ' + s.rating + ' 分</b></div><div class="kvR"><span>实时客流（排队 / 在座 / 做菜）</span><b>' + (flow ? (flow.queue + ' / ' + flow.seated + ' / ' + flow.cooking) : '0 / 0 / 0') + ' 人</b></div><div class="kvR"><span>人手编制调整（影响出餐与配送）</span><span><button class="actBtn" id="sdStaffSub" style="padding:2px 9px">-1 人</button> <b style="margin:0 8px">' + staffCnt + ' 人</b> <button class="actBtn" id="sdStaffAdd" style="padding:2px 9px">+1 人</button></span></div></div>' +
    '<div class="miniCard glass"><h4>本店菜单 · 今日销量前五</h4>' + ((typeof dishStoreMenuHTML === 'function') ? dishStoreMenuHTML(s) : '<table class="pl"><tr><th>菜品</th><th class="r">日均销量</th><th class="r">售价</th></tr>' + BIZ.menuTop.map(m => '<tr><td>' + m[0] + '</td><td class="r">' + m[1] + ' 份</td><td class="r">' + m[2] + '</td></tr>').join('') + '</table>') +
    '<h4 style="margin-top:13px">本店售价</h4><div style="display:flex;gap:7px;flex-wrap:wrap">' + [[0.85, '降两档价：来的人多约 12%，每单少收 15%'], [0.9, '降一档价：来的人多约 6%，每单少收 10%'], [1.0, '按平常价卖'], [1.1, '涨一档价：每单多收 10%，来的人会少一些']].map(function (p) { var _pf = (typeof rivalGetPriceFactor === 'function') ? rivalGetPriceFactor(s) : 1.0; return '<button class="actBtn' + (_pf === p[0] ? '' : ' blue') + '" data-pf="' + p[0] + '" title="' + p[1] + '">' + (p[0] === 1 ? '平常价' : p[0] === 0.85 ? '降两档' : p[0] === 0.9 ? '降一档' : '涨一档') + '</button>'; }).join('') + '</div>' +
    '<h4 style="margin-top:13px">最新评价（可一键回复）</h4>' + BIZ.reviews.filter(r => r[0].slice(0, 3) === s.name.slice(0, 3)).concat(BIZ.reviews.slice(0, 1)).slice(0, 2).map((r, idx) => '<div style="font-size:12px;line-height:1.6;color:#DCE9F7;font-weight:600;padding:5px 0;border-bottom:1px dashed rgba(255,255,255,.08);display:flex;align-items:center;gap:8px"><span style="flex:1"><span class="stars">' + '★'.repeat(r[1]) + '☆'.repeat(5 - r[1]) + '</span> ' + r[2] + '</span>' + (r[4] ? '<span style="color:#7BC98F;font-size:11px">已回</span>' : '<button class="actBtn" data-sd-rev="' + idx + '" style="padding:2px 8px">致歉补券</button>') + '</div>').join('') + '</div></div>';
  if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immStoreVisit === 'function' && typeof immStoreVisitUI === 'function') {
    try {
      var _iv = immStoreVisit(s.id);
      if (_iv) {
        var _ivHtml = immStoreVisitUI({ id: s.id, name: s.name, mgr: _iv.mgrName, health: _iv.health }, { line: _iv.line, orders: _iv.todayOrders, cookNote: _iv.cookLabel, cookMin: (typeof _iv.cookAvg === 'number' && _iv.cookAvg >= 0 ? Math.round(_iv.cookAvg) : null), praiseCooldown: !_iv.canPraise, mgrSatisfaction: _iv.mgrSatisfaction, mgrMood: _iv.mgrMood, mgrStress: _iv.mgrStress }, null);
        var _ivd = document.createElement('div'); _ivd.innerHTML = _ivHtml; B.insertBefore(_ivd, B.firstChild);
        immWireStoreVisit(_ivd, { onAction: function (act) {
          var r = null;
          try {
            if (act === 'praise' && typeof immVisitPraise === 'function') r = immVisitPraise(s.id);
            else if (act === 'scold' && typeof immVisitScold === 'function') r = immVisitScold(s.id);
            else if (act === 'rectify' && typeof immVisitRectify === 'function') r = immVisitRectify(s.id);
          } catch (e) {}
          if (r && r.ok === false && typeof toastMsg === 'function') toastMsg(r.reason || '这次没办成');
          storeDetail(B, s);
        } });
      }
    } catch (e) {}
  }
  if (typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    /* 危机状态条：涉事中 / 有苗头 / 需留意三态，无事时返回空串；条内「去处理」直达详情 */
    var _bar = CRISIS.storeBarHTML(s.id);
    if (_bar) { var _g = B.querySelector('.grid2'); if (_g) _g.insertAdjacentHTML('beforebegin', _bar); else B.insertAdjacentHTML('beforeend', _bar); }
    CRISIS.bindDetail(B, function () { renderSection('stores', '单店详情', s); });
  }
  if (typeof CUST2UI !== 'undefined' && CUST2UI.storeFlowHTML) { try {
    var _c2Html = CUST2UI.storeFlowHTML(s);
    if (_c2Html) { var _c2d = document.createElement('div'); _c2d.innerHTML = _c2Html;
      /* v2.1 回看深链（REPLAY-SPLICE.md §3.2）：「今天店里的客人」卡底部「看看这家店前几天」。 */
      if (typeof REPLAYUI !== 'undefined' && REPLAYUI.storeLinkHTML) { try { _c2d.innerHTML += REPLAYUI.storeLinkHTML(s.id); } catch (e) {} }
      var _g2 = B.querySelector('.grid2');
      if (_g2) B.insertBefore(_c2d, _g2); else B.appendChild(_c2d); } } catch (e) {} }
  if (typeof EMP3UI !== 'undefined' && EMP3UI.storeKitchenHTML) { try {
    var _e3Html = EMP3UI.storeKitchenHTML(s);
    if (_e3Html) { var _e3d = document.createElement('div'); _e3d.innerHTML = _e3Html;
      var _g2 = B.querySelector('.grid2');
      if (_g2) B.insertBefore(_e3d, _g2); else B.appendChild(_e3d); } } catch (e) {} }
  $('#sdPick').addEventListener('change', e => {
    const next = BIZ.storesX.find(x => x.id === +e.target.value);
    if (next) storeDetail(B, next);
  });
  B.querySelectorAll('[data-pf]').forEach(function (b) { b.addEventListener('click', function () {
    var v = +b.dataset.pf;
    if (typeof rivalSetPriceFactor === 'function') rivalSetPriceFactor(s, v);
    if (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY && v !== 1.0) CUST.notePriceChange(s.id, v > 1.0 ? 'up' : 'down');
    storeDetail(B, s);
  }); });
  $('#sdLocate').addEventListener('click', () => {
    if (window.CITYREAL && typeof s.lng === 'number' && typeof s.lat === 'number') {
      closeSheet();
      rail.querySelectorAll('button').forEach(x => x.classList.toggle('on', x.dataset.k === 'map'));
      CITYREAL.flyTo(s.lng, s.lat, 14.2, 52);
      toastMsg('已定位至 ' + s.name);
    } else {
      toastMsg('已高亮 ' + s.city + ' · ' + s.zone);
    }
  });
  $('#sdInspect').addEventListener('click', () => {
    if (s._inspectedDay === gDay) { $('#sdMsg').textContent = '今日已完成巡店，明日可再次巡检。'; return; }
    s._inspectedDay = gDay;
    s.health = Math.min(100, (s.health || 80) + 3);
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '门店巡检复核：' + s.name, dept: '运营管理中心', owner: s.mgr || '运营督导', due: gDay + 2, pr: 50 });
    storeDetail(B, s);
    $('#sdMsg').textContent = '✔ 已派发运营督导巡店，门店健康度提升至 ' + s.health + ' 分。';
  });
  const certBtn = $('#sdCert');
  if (certBtn) certBtn.addEventListener('click', () => {
    s.cert = '齐全'; s.health = Math.min(100, (s.health || 85) + 4);
    storeDetail(B, s);
    $('#sdMsg').textContent = '✔ 已完成证照续期与安全核验，当前证照齐全。';
  });
  $('#sdUpgrade').addEventListener('click', () => {
    if (typeof newAppr === 'function') {
      newAppr('门店装修', '拓展建设中心', s.mgr || '店长', 86000, s.name + ' 门店形象升级', '申请门店翻新改造，预算 ¥86,000');
      $('#sdMsg').textContent = '✔ 已提交 ¥86,000 装修升级申请至总部审批中心。';
    } else {
      $('#sdMsg').textContent = '✔ 装修升级评估已立项，预算 ¥86,000。';
    }
  });
  $('#sdToggleOpen').addEventListener('click', () => {
    s.status = isClosed ? '营业中' : '停业整顿';
    if (window.CITYREAL && CITYREAL.refreshPins) CITYREAL.refreshPins();
    storeDetail(B, s);
    $('#sdMsg').textContent = s.status === '营业中' ? '✔ 门店已恢复正常营业。' : '✔ 门店已切换为停业整顿状态。';
  });
  $('#sdStaffAdd').addEventListener('click', () => { s.staff = Math.min(40, (s.staff || 12) + 1); storeDetail(B, s); $('#sdMsg').textContent = '✔ 已增派 1 名门店员工（当前 ' + s.staff + ' 人），出餐与配送上限已同步提升。'; });
  $('#sdStaffSub').addEventListener('click', () => { if ((s.staff || 12) <= 4) { $('#sdMsg').textContent = '门店至少需保留 4 名基础员工。'; return; } s.staff = (s.staff || 12) - 1; storeDetail(B, s); $('#sdMsg').textContent = '✔ 已调减 1 名门店员工（当前 ' + s.staff + ' 人）。'; });
  B.querySelectorAll('[data-sd-rev]').forEach(b => b.addEventListener('click', () => {
    const matched = BIZ.reviews.filter(r => r[0].slice(0, 3) === s.name.slice(0, 3)).concat(BIZ.reviews.slice(0, 1));
    const rv = matched[+b.dataset.sdRev];
    if (rv) rv[4] = true;
    s.rating = Math.min(5, +(Number(s.rating || 4.2) + 0.1).toFixed(1));
    storeDetail(B, s);
    $('#sdMsg').textContent = '✔ 已回复顾客评价并发送补偿券，口碑评分回升至 ' + s.rating + ' 分。';
  }));
  mountChart('#chStore', { tooltip: { trigger: 'axis' }, grid: { left: 46, right: 12, top: 18, bottom: 22 }, xAxis: { type: 'category', data: days, ...AXD }, yAxis: { type: 'value', ...AXD }, series: [{ type: 'bar', data: sdata, itemStyle: { color: '#E8890C', borderRadius: [4, 4, 0, 0] } }] });
  /* 本店配送工作台（sandbox/delivery-center.js）：订单、骑手、出餐延迟、投诉、成本、范围申请 */
  B.insertAdjacentHTML('beforeend', '<div id="sdDeliv" style="margin-top:12px"></div>');
  if (typeof delivStoreBench === 'function') delivStoreBench($('#sdDeliv'), s);
}

function secAnalysis(B, tab) {
  setTabs(['损益总览', '单店对比', '成本中心', '城市市场'], tab);
  $('#sheetSub').textContent = '本月账目 · ' + fmtDate(gDay);
  if (tab === '单店对比') {
    B.innerHTML = '<div class="miniCard glass"><h4>各门店月营收（柱）与利润率（线）</h4><div id="chCmp" style="height:400px"></div></div>';
    const ss = BIZ.storesX;
    mountChart('#chCmp', { tooltip: { trigger: 'axis' }, legend: { textStyle: { color: '#A9BCD2' } }, grid: { left: 56, right: 52, top: 34, bottom: 54 }, xAxis: { type: 'category', data: ss.map(s => s.name.replace(/（.*?）/, '').slice(0, 8)), axisLabel: { color: '#8FA6BE', rotate: 24 }, axisLine: AXD.axisLine }, yAxis: [{ type: 'value', name: '营收', ...AXD }, { type: 'value', name: '利润率%', ...AXD, splitLine: { show: false } }], series: [{ name: '月营收', type: 'bar', data: ss.map(s => s.revenue * 30), itemStyle: { color: '#E8890C', borderRadius: [5, 5, 0, 0] } }, { name: '利润率', type: 'line', yAxisIndex: 1, data: ss.map(s => +(s.profit / s.revenue * 100).toFixed(1)), itemStyle: { color: '#53B7F5' }, lineStyle: { width: 2.4 } }] }); return;
  }
  var _pl = secMonthPL();
  var _dp = secPLDisplay(_pl);
  if (tab === '成本中心') {
    if (!_dp) {
      B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月账目还没产生，等今天打烊结算后再看。</div></div>';
      return;
    }
    if (_dp.partial) {
      B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月只有营收与盈亏汇总，没有成本明细，列不出成本构成；明细见「月度 / 年度经营总表」。</div></div>';
      return;
    }
    B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比</h4>' + _dp.rows.map(c => '<div class="staffBar"><span class="sn" style="width:96px">' + c.label + '</span><span class="bar2"><i style="width:' + Math.min(100, c.pct * 2.6) + '%"></i></span><span style="width:118px;text-align:right;color:#EAF2FB">¥' + secWan(c.wanU) + ' 万 · ' + c.pct.toFixed(1) + '%</span></div>').join('') +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">以上各行均取自本月账目；成本合计 ¥' + secWan(_dp.costU) + ' 万。</div></div>';
    return;
  }
  if (tab === '城市市场') return cityMarketTab(B);
  /* 损益总览：营收、成本、净利润全部取自当月账目同一口径，净利润 = 营收 − 成本（分毫不差）；无账目时不编数。 */
  if (!_dp) {
    B.innerHTML = '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月账目还没产生，等今天打烊结算后再看。</div></div>';
    return;
  }
  var _cashTxt = '—';
  try { if (typeof GAME_CASH !== 'undefined' && GAME_CASH != null) _cashTxt = fmt(GAME_CASH); } catch (e) {}
  var _srcNote = _dp.source === 'estimate' ? ' · 估算' : '';
  if (_dp.partial) {
    B.innerHTML = '<div class="kpiRow">' + [['本月营收', '¥' + secWan(_dp.revU) + '<small> 万</small>', '本月账目 · 估算'], ['本月净利润', '¥' + secWan(_dp.netU) + '<small> 万</small>', '本月账目 · 估算'], ['净利润率', _dp.rate + '<small> %</small>', '本月账目 · 估算'], ['现金余额', _cashTxt, '']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
      '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月只有营收与盈亏汇总，没有成本明细，列不出完整损益表；明细见「月度 / 年度经营总表」。</div></div>';
    return;
  }
  var _plRows = [['营业收入', _dp.revU, 100]].concat(_dp.rows.map(r => [r.label, -r.wanU, r.pct]));
  B.innerHTML = '<div class="kpiRow">' + [['本月营收', '¥' + secWan(_dp.revU) + '<small> 万</small>', '本月账目' + _srcNote], ['本月净利润', '¥' + secWan(_dp.netU) + '<small> 万</small>', '营收 − 成本'], ['净利润率', _dp.rate + '<small> %</small>', '行业均值 8.1%'], ['现金余额', _cashTxt, '']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
    '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><table class="pl"><tr><th>项目</th><th class="r">金额</th><th class="r">占营收</th></tr>' +
    _plRows.map(r => '<tr><td>' + r[0] + '</td><td class="r" style="color:' + (r[1] < 0 ? '#FF9D9D' : '#7BC98F') + '">' + (r[1] > 0 ? '+' : '') + secWan(r[1]) + '</td><td class="r">' + r[2].toFixed(1) + '%</td></tr>').join('') +
    '<tr class="tot"><td>净利润</td><td class="r">+' + secWan(_dp.netU) + '</td><td class="r">' + _dp.rate + '%</td></tr></table><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">按本月账目逐笔归拢；净利润 = 营业收入 − 各项成本' + _srcNote + '。</div></div>';
}

function secMonthPL() {
  try {
    if (typeof finMonthPL !== 'function') return null;
    var ym = null, y = 2026;
    if (typeof gameDate === 'function') { var dt = gameDate(gDay); y = dt.getFullYear(); ym = y + '-' + String(dt.getMonth() + 1).padStart(2, '0'); }
    else if (typeof SIM !== 'undefined' && SIM && typeof SIM._taxYm === 'function') { var t = SIM._taxYm(gDay); y = t.y; ym = t.ym; }
    if (!ym) return null;
    return finMonthPL(y, ym);
  } catch (e) { return null; }
}

function secPLDisplay(pl) {
  if (!pl) return null;
  try { if (typeof finPLDisplay === 'function') return finPLDisplay(pl); } catch (e) {}
  var u = function (c) { return Math.round((c || 0) / 100000); };
  var revU = u(pl.revC);
  if (pl.partial) return { ym: pl.ym, source: pl.source, days: pl.days, partial: true, revU: revU, rows: [], costU: null, netU: u(pl.netC), rate: pl.rate };
  var rows = pl.rows.map(function (r) { return { key: r.key, label: r.label, wanU: u(r.amtC), pct: revU > 0 ? +(u(r.amtC) / revU * 100).toFixed(1) : 0 }; });
  var costU = 0; rows.forEach(function (r) { costU += r.wanU; });
  return { ym: pl.ym, source: pl.source, days: pl.days, partial: false, revU: revU, rows: rows, costU: costU, netU: revU - costU, rate: revU > 0 ? +((revU - costU) / revU * 100).toFixed(1) : 0 };
}

function secWan(u) { return (u / 10).toFixed(1); }

function secHQ(B, tab) {
  $('#sheetTitle').textContent = '行无疆总部'; $('#sheetSub').textContent = '14 大中心'; $('#sheetCrumb').textContent = '';
  if (tab === '总部总览') curDept = null;
  if (tab === '组织架构') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return hqOrg(B); }
  if (tab === '审批中心') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return hqApprovals(B); }
  if (tab === '跨部门系统') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return renderCrossHub(B); }
  if (curDept) { setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], ''); return deptWorkbench(B, curDept, 0); }
  setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], '总部总览');
  var _deptTblFailed = false;
  $('#sheetSub').textContent = '14 大中心';
  const totHc = DEPTS.reduce((n, d) => n + d.hc, 0), totBud = DEPTS.reduce((n, d) => n + d.budget, 0);
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>行无疆总部 · Lv.4</h4><div style="display:flex;gap:26px;font-size:12.5px;color:var(--mut);font-weight:700;flex-wrap:wrap"><span>办公评分 <b style="color:#fff">86 分</b></span><span>效率加成 <b style="color:#7BC98F">+14%</b></span><span>总部员工 <b style="color:#fff">' + totHc + ' 人</b></span><span>部门月预算 <b style="color:#fff">¥' + totBud + ' 万</b></span><span>待审批汇总 <b style="color:#F5C86B">' + apprCount() + ' 件</b></span><span style="margin-left:auto">距 Lv.5 还差 1,240 经验</span></div><div class="progWrap"><i style="width:72%"></i></div></div>' +
    '<div id="deptTbl"><div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">正在打开部门名单…</div></div>';
  mountTable('#deptTbl', {
    listName: '部门名单', data: DEPTS, layout: 'fitColumns', height: 428,
    columns: [
      { title: '部门', field: 'name', widthGrow: 1.5, formatter: c => '<span style="color:var(--gold2);vertical-align:-3px;margin-right:6px">' + ic(DICON[c.getRow().getData().id] || 'building', 15) + '</span><b style="color:#EAF2FB">' + c.getValue() + '</b>' },
      { title: '负责人', formatter: c => leadName(c.getRow().getData()), width: 86 },
      { title: '编制', field: 'hc', hozAlign: 'center', width: 62, formatter: c => c.getValue() + ' 人' },
      { title: '月预算', field: 'budget', hozAlign: 'right', width: 88, formatter: c => '¥' + c.getValue() + ' 万' },
      { title: '预算消耗', field: 'used', hozAlign: 'center', widthGrow: 1, formatter: c => '<span style="display:inline-block;width:74px;height:6px;border-radius:3px;background:rgba(255,255,255,.12);vertical-align:middle;overflow:hidden"><i style="display:block;height:100%;width:' + c.getValue() + '%;background:' + (c.getValue() > 75 ? '#FF9D5C' : '#53B7F5') + '"></i></span> ' + c.getValue() + '%' },
      { title: '效率', field: 'eff', hozAlign: 'center', width: 64, formatter: c => { const v = (typeof deptEffLive === 'function') ? deptEffLive(c.getRow().getData()) : c.getValue(); return '<b style="color:' + (v >= 92 ? '#7BC98F' : '#EAF2FB') + '">' + v + '</b>'; } },
      { title: '待审批', field: 'appr', hozAlign: 'center', width: 74, formatter: c => { const d = c.getRow().getData(); const n = (typeof APPR !== 'undefined' && APPR) ? APPR.filter(a => a.dept === d.name && a.status === '待审批').length : 0; return n ? '<b style="color:#F5C86B">' + n + ' 件</b>' : '<span style="color:var(--mut)">—</span>'; } },
      { title: '状态', width: 76, hozAlign: 'center', formatter: c => { const d = c.getRow().getData(); const warn = d.used > 75 || ((typeof deptEffLive === 'function') ? deptEffLive(d) : d.eff) < 80; return '<span class="pill' + (warn ? ' mid' : '') + '">' + (warn ? '关注' : '正常') + '</span>'; } },
      { title: '操作', width: 92, hozAlign: 'center', formatter: () => '<button class="actBtn">工作台 →</button>' },
    ],
  }, null, function (el, seq) { _deptTblFailed = true; });
  B.querySelector('#deptTbl').addEventListener('click', e => {
    if (!sheetTable) {
      if (typeof toastMsg === 'function') toastMsg(_deptTblFailed ? '部门名单打不开，稍后再试' : '稍等一下，正在打开');
      return;
    }
    const rowEl = e.target.closest('.tabulator-row');
    if (!rowEl) return;
    const rc = sheetTable.getRow(rowEl);
    if (rc) { curDept = rc.getData(); deptWorkbench(B, curDept, 0); }
  });
}

function hqApprovals(B) {
  renderAppr(B);
}

function renderMod(el, d, mod) {
  if (!mod.sp) {
    if (d.id === 'fin' && typeof finPatchStaticRows === 'function') finPatchStaticRows(mod);
    if (d.id === 'str') {
      mod.rows.forEach(function (r) {
        if (r[0] === '企业估值') {
          var vs = (typeof valLatestSummary === 'function') ? valLatestSummary() : null;
          var _fmtV = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
          r[1] = vs ? (_fmtV(vs.midC / 100) + ' · ' + (vs.dateLabel || '')) : '尚未估值';
        }
      });
    }
    /* 会员运营行的复购率读实时值（RUN-7：锚点 41% 只是起点，跑起来后以
     * 配送 stats 的实时复购率为准；配送系统不在场时才留 41% 初值）。 */
    if (mod.t === '会员运营') {
      mod.rows.forEach(function (r) {
        if (r[0] === '复购率（30 天）') {
          try {
            var _rep = (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.delivRepurchase === 'function') ? GAME.sel.delivRepurchase() : null;
            if (typeof _rep === 'number') r[1] = _rep + '%';
          } catch (e) {}
        }
      });
    }
    el.innerHTML = '<h4>' + mod.t + '</h4>' + mod.rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] === 'warn' ? ' style="color:#FF9D9D"' : r[2] === 'mid' ? ' style="color:#F5C86B"' : '') + '>' + dispVal(r[1]) + '</b></div>').join(''); return; }
  if (mod.sp === 'ceohub') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（CEO 经营总览）。全局量全部 typeof 守卫，
    // 沙箱里缺失时用 fallback，不抛错；不动总部总览 secHQ。
    const _fmtC = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const _fdC = (typeof fmtDate === 'function') ? fmtDate : function (d0) { return '第' + d0 + ' 天'; };
    const _cashNow = function () { return (typeof GAME_CASH !== 'undefined') ? GAME_CASH : 0; };
    const _loanNow = function () { return (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : 0; };
    const _lead = function (dp) { return (typeof leadName === 'function') ? leadName(dp) : (dp.lead || ''); };
    if (typeof seedAppr === 'function') seedAppr();
    if (typeof seedCross === 'function') seedCross();
    const stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const totalStores = (typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68);
    const openCnt = stores.filter(s => (s.status || '营业中') === '营业中').length;
    const stoppedCnt = stores.length - openCnt;
    const avgHealth = stores.length ? (stores.reduce((n, s) => n + (s.health || 85), 0) / stores.length).toFixed(1) : '88.0';
    const avgRating = stores.length ? (stores.reduce((n, s) => n + (s.rating || 4.3), 0) / stores.length).toFixed(1) : '4.3';
    const dayRevSum = stores.reduce((n, s) => n + (s.revenue || 0), 0);
    const scale = totalStores / Math.max(1, stores.length);
    const annRevYi = +((dayRevSum * scale * 365) / 100000000).toFixed(2);
    const lastSet = (typeof SIM !== 'undefined' && SIM.lastSettle) ? SIM.lastSettle : null;
    const liveToday = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
    const dailyInt = Math.round(_loanNow() * 0.0385 / 365);
    const paySum = (typeof SIM !== 'undefined' && SIM.calcPayrollSummary) ? SIM.calcPayrollSummary() : null;
    const monthlyFixed = (paySum ? paySum.totalCost * 0.35 : 687000) + stores.reduce((n, s) => n + ((s.area || 180) * 120), 0) * scale;
    const safeDays = monthlyFixed > 0 ? Math.max(0, Math.round(_cashNow() / (monthlyFixed / 30))) : 99;

    // 2) Strategic OKRs & Plans
    const activePlans = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.filter(p => p.status === 'active') : [];
    const okrs = [
      ['全国门店规模目标', totalStores + ' / 100 家', Math.min(100, Math.round(totalStores))],
      ['年度营收目标（¥3.0 亿）', '年化 ¥' + annRevYi + ' 亿', Math.min(100, Math.round(annRevYi / 3 * 100))],
      ['门店平均健康度（目标 90）', avgHealth + ' 分 · 均分 ' + avgRating, Math.min(100, Math.round(+avgHealth))],
    ];

    // 3) CEO Sign-off Queue (APPR)
    const pendAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' || a.status === '已批准').sort((a, b) => (b.amount || 0) - (a.amount || 0)).slice(0, 5) : [];

    // 4) 14-Center Efficiency Leaderboard
    const deptRows = DEPTS.map(dp => {
      const eff = typeof deptEffLive === 'function' ? deptEffLive(dp) : dp.eff;
      const onJob = (typeof EMP !== 'undefined' && EMP) ? EMP.filter(e => e.dept === dp.id && e.status === '在职').length : dp.hc;
      const apCnt = (typeof APPR !== 'undefined' && APPR) ? APPR.filter(a => a.dept === dp.name && a.status === '待审批').length : 0;
      return { dp, eff, onJob, apCnt };
    }).sort((a, b) => b.eff - a.eff);

    // 5) Cross-center Red Flags
    const flags = [];
    stores.forEach(s => {
      if ((s.status || '营业中') !== '营业中') flags.push({ lv: '高', tx: s.name + ' 当前处于「' + s.status + '」状态', dept: '运营管理中心', act: () => { if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
      else if ((s.health || 90) < 80 || (s.rating || 5) < 4) flags.push({ lv: '中', tx: s.name + ' 评分 ' + s.rating + ' / 健康度 ' + s.health + ' 分', dept: '运营管理中心', act: () => { if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(s.id); } });
    });
    ((typeof BIZ !== 'undefined' && BIZ.inv) ? BIZ.inv : []).forEach(r => { if (r[4] === '告急') flags.push({ lv: '高', tx: '中央仓「' + r[0] + '」库存告急（仅够 ' + r[3].toFixed(1) + ' 天）', dept: '供应链中心', act: () => { if (typeof openSheet === 'function') openSheet('supply', '供应链'); } }); });
    if (typeof SIM !== 'undefined' && SIM.tax && SIM.tax.pendingReturns && SIM.tax.pendingReturns.length) {
      const rt = SIM.tax.pendingReturns[0];
      flags.push({ lv: rt.status === '逾期' ? '高' : '中', tx: rt.period + ' ' + rt.title + '（' + rt.status + ' · ' + _fmtC(rt.taxDue) + '）', dept: '财务管理中心', act: () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'tax'); } });
    }
    if (typeof EMP !== 'undefined' && EMP && typeof computeIntent === 'function') {
      const highRisk = EMP.filter(e => e.potential === '高' && computeIntent(e) >= 65);
      if (highRisk.length) flags.push({ lv: '中', tx: '高潜骨干 ' + highRisk[0].name + ' 离职意愿偏高（' + computeIntent(highRisk[0]) + '%）', dept: '人力资源中心', act: () => { if (typeof openProfile === 'function') openProfile(highRisk[0].id); } });
    }

    // 6) CEO Directives (XTASK)
    const tasks = (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) ? XTASK.filter(t => t.pr < 100).slice(0, 5) : [];

    // 8) Executive Briefing (LIFE.feed / SIM.logArr)
    const feeds = (typeof LIFE !== 'undefined' && LIFE && Array.isArray(LIFE.feed) && LIFE.feed.length)
      ? LIFE.feed.slice(0, 6).map(f => _fdC(f.day) + ' · ' + f.dept + ' · ' + f.actor + ' ' + f.text)
      : (typeof SIM !== 'undefined' && SIM.logArr ? SIM.logArr.slice(0, 6).map(l => _fdC(l.day) + ' ' + l.time + ' · [' + l.kind + '] ' + l.text) : []);

    el.innerHTML =
      '<div style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px">' +
        [['可用现金 / 安全天数', _fmtC(_cashNow()), '可支撑约 ' + safeDays + ' 天'], ['银行贷款（3.85%）', _fmtC(_loanNow()), '日息约 ' + _fmtC(dailyInt)], ['今日实时 / 昨日营收', _fmtC(liveToday), lastSet ? ('昨日全店 ' + _fmtC(lastSet.rev) + ' · 净利 ' + _fmtC(lastSet.profit)) : ('8 店日均 ' + _fmtC(dayRevSum))], ['门店网络健康', totalStores + ' 家', '营业 ' + openCnt + ' / 异常停业 ' + stoppedCnt]].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:15.5px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">年度战略目标与扩张管线</b>' +
          okrs.map(o => '<div style="margin-top:6px"><div style="display:flex;justify-content:space-between;font-size:11.5px;color:var(--mut);font-weight:700"><span>' + o[0] + '</span><b style="color:#EAF2FB">' + o[1] + '</b></div><div class="bar2" style="margin-top:3px"><i style="width:' + o[2] + '%"></i></div></div>').join('') +
          '<div class="kvR" style="margin-top:6px"><span>进行中扩张批次</span><b>' + (activePlans.length ? activePlans.length + ' 批筹建中' : '暂无进行中扩张') + '</b></div>' +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">资本运作与银行授信（年化 3.85%）</b>' +
          '<div class="kvR" style="margin-top:4px"><span>当前贷款余额</span><b>' + _fmtC(_loanNow()) + '（日息 ' + _fmtC(dailyInt) + '）</b></div>' +
          '<div class="kvR"><span>新开 1 家门店参考投资</span><b>¥116,000（当前现金可开 ' + Math.floor(_cashNow() / 116000) + ' 家）</b></div>' +
          '<div style="display:flex;gap:6px;flex-wrap:wrap;margin-top:8px"><button class="actBtn" id="ceoBorrow20">授信放款 +¥20万</button><button class="actBtn" id="ceoBorrow50">授信放款 +¥50万</button><button class="actBtn blue" id="ceoRepay20">提前还贷 ¥20万</button></div>' +
          '<div id="ceoCapMsg" style="font-size:11.5px;color:#7BC98F;font-weight:800;margin-top:5px"></div>' +
        '</div>' +
      '</div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;margin-bottom:10px">' +
        '<b style="font-size:12px;color:#FFD98A">CEO 终审与高额决策签批（待处理 ' + pendAppr.length + ' 件）</b>' +
        (pendAppr.length ? '<table class="pl" style="margin-top:5px"><tr><th>单号 · 事项</th><th>申请部门</th><th class="r">金额</th><th>状态</th><th></th></tr>' + pendAppr.map(a => '<tr><td>' + a.no + ' · ' + a.title + '</td><td>' + a.dept + '</td><td class="r">' + (a.amount ? _fmtC(a.amount) : '—') + '</td><td><span class="pill ' + (a.status === '待审批' ? 'mid' : '') + '">' + a.status + '</span></td><td class="r">' + (a.status === '待审批' ? '<button class="actBtn" data-ceo-ok="' + a.id + '" style="padding:2px 7px">批准</button> <button class="actBtn red" data-ceo-no="' + a.id + '" style="padding:2px 7px">驳回</button>' : '<button class="actBtn blue" data-ceo-ex="' + a.id + '" style="padding:2px 7px">执行</button>') + '</td></tr>').join('') + '</table>' : '<div class="cpNote" style="margin-top:4px">当前暂无需要 CEO 终审的待批单据。</div>') +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1fr 1fr;gap:10px;margin-bottom:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">全公司跨中心红线预警（' + flags.length + ' 项）</b>' +
          (flags.length ? flags.slice(0, 4).map((fl, fi) => '<div class="kvR"><span><span class="pill ' + (fl.lv === '高' ? 'warn' : 'mid') + '">' + fl.lv + '</span> ' + fl.tx + '</span><span style="display:flex;gap:4px"><button class="actBtn" data-ceo-fl="' + fi + '" style="padding:2px 6px;font-size:10.5px">处理</button><button class="actBtn blue" data-ceo-sup="' + fi + '" style="padding:2px 6px;font-size:10.5px">督办</button></span></div>').join('') : '<div class="cpNote" style="margin-top:4px">各中心运营平稳，暂无重大红线预警。</div>') +
        '</div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px"><b style="font-size:12px;color:#FFD98A">下发重点督办 / 重点任务（' + tasks.length + ' 项）</b>' +
          '<div style="display:flex;gap:5px;margin:6px 0"><input id="ceoDirTxt" placeholder="输入督办指令…" style="flex:1;background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#fff;padding:4px 8px;font:inherit;font-size:11.5px"><select id="ceoDirDept" style="background:rgba(18,40,68,.75);border:1px solid var(--line);border-radius:6px;color:#FFD98A;padding:4px;font:inherit;font-size:11.5px">' + DEPTS.filter(x => x.id !== 'ceo').map(x => '<option>' + x.name + '</option>').join('') + '</select><button class="actBtn" id="ceoDirSend" style="padding:4px 9px">派发</button></div>' +
          tasks.slice(0, 3).map((t, ti) => '<div class="kvR"><span>' + t.name + '（' + t.dept + '）</span><span><b>' + t.pr + '%</b> <button class="actBtn" data-ceo-tk="' + ti + '" style="padding:1px 6px;font-size:10.5px;margin-left:4px">催办</button></span></div>').join('') +
        '</div>' +
      '</div>' +
      '<div class="grid2" style="grid-template-columns:1.1fr 1fr;gap:10px">' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">14 大中心执行力透视（点击进入）</b>' +
          '<table class="pl" style="margin-top:4px"><tr><th>中心 · 负责人</th><th class="r">效率</th><th class="r">在岗/编</th><th class="r">预算</th><th class="r">待批</th></tr>' +
          deptRows.map(r => '<tr data-ceo-dp="' + r.dp.id + '" style="cursor:pointer"><td>' + r.dp.name + ' · <span style="color:var(--mut)">' + portraitImg(_lead(r.dp), 24) + ' ' + _lead(r.dp) + '</span></td><td class="r" style="color:' + (r.eff >= 90 ? '#7BC98F' : r.eff < 80 ? '#FF9D9D' : '#FFD98A') + '"><b>' + r.eff + '</b></td><td class="r">' + r.onJob + '/' + r.dp.hc + '</td><td class="r">' + r.dp.used + '%</td><td class="r">' + (r.apCnt || '—') + '</td></tr>').join('') +
        '</table></div>' +
        '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:9px 11px;max-height:190px;overflow:auto"><b style="font-size:12px;color:#FFD98A">高管经营简报与近期大事</b>' +
          (feeds.length ? feeds.map(f => '<div style="font-size:11.5px;color:var(--mut);padding:4px 0;border-bottom:1px dashed rgba(255,255,255,.07);line-height:1.5">' + f + '</div>').join('') : '<div class="cpNote" style="margin-top:4px">暂无新动态。</div>') +
        '</div>' +
      '</div>';

    // Wire interactions
    const _capMsg = function (txt, color) { const m = (typeof $ === 'function') ? $('#ceoCapMsg') : null; if (m) { if (color) m.style.color = color; m.textContent = txt; } };
    const borrowFn = amt => {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && GAME.mut.money.borrowOp385) {
        GAME.mut.money.borrowOp385(amt);
        renderMod(el, d, mod);
        _capMsg('✔ 已获批银行授信放款 ' + _fmtC(amt) + '（年利率 3.85%），可用现金已增加。');
      }
    };
    const _b20 = (typeof $ === 'function') ? $('#ceoBorrow20') : null; if (_b20) _b20.addEventListener('click', () => borrowFn(200000));
    const _b50 = (typeof $ === 'function') ? $('#ceoBorrow50') : null; if (_b50) _b50.addEventListener('click', () => borrowFn(500000));
    const _r20 = (typeof $ === 'function') ? $('#ceoRepay20') : null; if (_r20) _r20.addEventListener('click', () => {
      if (_loanNow() <= 0) { _capMsg('当前无待还银行贷款。', '#F5C86B'); return; }
      const amt = Math.min(200000, _loanNow());
      if (_cashNow() < amt) { _capMsg('⚠ 可用现金不足 ' + _fmtC(amt) + '。', '#FF9D9D'); return; }
      if (typeof GAME === 'undefined' || !GAME.mut || !GAME.mut.money || typeof GAME.mut.money.repay !== 'function') return;
      GAME.mut.money.repay(amt);
      renderMod(el, d, mod);
      _capMsg('✔ 已提前归还贷款 ' + _fmtC(amt) + '，年利息支出进一步降低。');
    });
    el.querySelectorAll('[data-ceo-ok]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoOk, 'approve', 'CEO 办公室终审同意'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-no]').forEach(b => b.addEventListener('click', () => { if (typeof apprAct === 'function') apprAct(+b.dataset.ceoNo, 'reject', 'CEO 办公室暂缓驳回'); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-ex]').forEach(b => b.addEventListener('click', () => { if (typeof execAppr === 'function') execAppr(+b.dataset.ceoEx); renderMod(el, d, mod); }));
    el.querySelectorAll('[data-ceo-fl]').forEach(b => b.addEventListener('click', () => { const fl = flags[+b.dataset.ceoFl]; if (fl && fl.act) fl.act(); }));
    el.querySelectorAll('[data-ceo-sup]').forEach(b => b.addEventListener('click', () => {
      const fl = flags[+b.dataset.ceoSup];
      if (fl && typeof XTASK !== 'undefined') { XTASK.unshift({ name: 'CEO 督办：' + fl.tx, dept: fl.dept, owner: (typeof leadName === 'function' && typeof deptByName === 'function') ? leadName(deptByName(fl.dept)) : '', due: (typeof gDay !== 'undefined' ? gDay : 0) + 2, pr: 0 }); if (typeof toastMsg === 'function') toastMsg('已向「' + fl.dept + '」下发重点督办'); renderMod(el, d, mod); }
    }));
    const _dirSend = (typeof $ === 'function') ? $('#ceoDirSend') : null; if (_dirSend) _dirSend.addEventListener('click', () => {
      const txt = ($('#ceoDirTxt').value || '').trim(), dpName = $('#ceoDirDept').value;
      if (!txt) { if (typeof toastMsg === 'function') toastMsg('请输入指令内容'); return; }
      if (typeof XTASK !== 'undefined') XTASK.unshift({ name: 'CEO 指令：' + txt, dept: dpName, owner: (typeof leadName === 'function' && typeof deptByName === 'function') ? leadName(deptByName(dpName)) : '', due: (typeof gDay !== 'undefined' ? gDay : 0) + 3, pr: 0 });
      if (typeof feedAdd === 'function') feedAdd('CEO 办公室', '创始人', '向 ' + dpName + ' 下发重点指令：「' + txt + '」', '决策');
      if (typeof toastMsg === 'function') toastMsg('✔ 已下发指令至 ' + dpName);
      renderMod(el, d, mod);
    });
    el.querySelectorAll('[data-ceo-tk]').forEach(b => b.addEventListener('click', () => {
      const tk = tasks[+b.dataset.ceoTk];
      if (tk) { tk.pr = Math.min(100, (tk.pr || 0) + 25); if (typeof toastMsg === 'function') toastMsg('已催办「' + tk.name + '」，当前进度 ' + tk.pr + '%'); renderMod(el, d, mod); }
    }));
    el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
      const target = deptById(tr.dataset.ceoDp);
      if (target) {
        curDept = target;
        var _B = (typeof $ === 'function') ? $('#sheetBody') : null;
        if (_B && typeof deptWorkbench === 'function') deptWorkbench(_B, target, 0);
      }
    }));
    return;
  }
  if (mod.sp === 'bankfin') {
    if (typeof bankFinanceHome === 'function') { bankFinanceHome(el, null, d); return; }
    el.innerHTML = '<h4>银行与融资</h4><div style="font-size:12px;color:var(--mut);font-weight:700">暂未加载。</div>';
    return;
  }
  if (mod.sp === 'credit') {
    if (typeof creditCenterHome === 'function') { creditCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>企业信用</h4><div style="font-size:12px;color:var(--mut);font-weight:700">信用账本还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'kitchen') {
    if (typeof kitchenCenterHome === 'function') { kitchenCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>中央厨房</h4><div style="font-size:12px;color:var(--mut);font-weight:700">厂里的事还没理顺，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'member') {
    if (typeof memberCenterHome === 'function') { memberCenterHome(el, d, mod); return; }
    el.innerHTML = '<h4>会员运营</h4><div style="font-size:12px;color:var(--mut);font-weight:700">会员账本还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'acquire') {
    if (typeof acqMarketHome === 'function') { acqMarketHome(el, null, d); return; }
    el.innerHTML = '<h4>并购与转让市场</h4><div style="font-size:12px;color:var(--mut);font-weight:700">近期没有合适的转让标的，过些日子再来看看。</div>';
    return;
  }
  if (mod.sp === 'franchise') {
    if (typeof franchiseCenterHome === 'function') { franchiseCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>加盟事业</h4><div style="font-size:12px;color:var(--mut);font-weight:700">加盟这摊事还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'franchiseInspect') {
    var _fst = (typeof franchiseState === 'function') ? franchiseState() : null;
    var _fstores = (_fst && _fst.stores) || [];
    el.innerHTML = '<h4>加盟店巡店</h4>' + (_fstores.length ? '<table class="pl"><tr><th>加盟店</th><th>加盟商</th><th class="r">巡店均分</th><th>状态</th><th class="r"></th></tr>' + _fstores.map(function (s) { return '<tr><td>' + s.name + '</td><td>' + (s.partnerName || '') + '</td><td class="r">' + (s.inspectCount ? s.inspectAvg : '还没巡过店') + '</td><td>' + (s.state || '') + '</td><td class="r"><button class="actBtn" data-fr-inspect="' + s.id + '">巡店</button></td></tr>'; }).join('') + '</table>' : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有加盟店开业，巡店等第一家店开起来再开始。</div>');
    el.querySelectorAll('[data-fr-inspect]').forEach(function (b) { b.addEventListener('click', function () { try { GAME.mut.franchise.inspect(b.getAttribute('data-fr-inspect')); } catch (e) {} renderMod(el, d, mod); }); });
    return;
  }
  if (mod.sp === 'franchiseLegal') {
    var _lst = (typeof franchiseState === 'function') ? franchiseState() : null;
    if (!_lst) { el.innerHTML = '<h4>特许合同与备案</h4><div style="font-size:12px;color:var(--mut);font-weight:700">加盟这摊事还没就绪，稍后再看。</div>'; return; }
    var _dep = 0; var _deps = _lst.deposits || {}; Object.keys(_deps).forEach(function (k) { _dep += (typeof _deps[k] === 'number' ? _deps[k] : ((_deps[k] && _deps[k].balance) || 0)); });
    var _candName = function (p) { var c = (_lst.candidates || []).find(function (x) { return x.id === p.candId; }); return c ? c.name : (p.partnerName || ''); };
    el.innerHTML = '<h4>特许合同与备案</h4>' +
      '<div class="kvR"><span>特许经营备案</span><b>' + (_lst.filed ? '已备案 · ' + fmtDate(_lst.filedDay) : '还没备案') + '</b></div>' +
      '<div class="kvR"><span>保证金专户余额</span><b>' + fmt(_dep) + '</b></div>' +
      '<h4 style="margin-top:12px">合同台账</h4>' + ((_lst.partners || []).length ? '<table class="pl"><tr><th>合同号</th><th>加盟商</th><th class="r">签约日</th><th class="r">合同期</th></tr>' + _lst.partners.map(function (p) { return '<tr><td>' + (p.contractId || p.id) + '</td><td>' + _candName(p) + '</td><td class="r">' + (p.signedDay ? fmtDate(p.signedDay) : '—') + '</td><td class="r">' + (p.termYears ? p.termYears + ' 年' : '—') + '</td></tr>'; }).join('') + '</table>' : '<div style="font-size:12px;color:var(--mut);font-weight:700">还没有签约的加盟商。</div>') +
      '<h4 style="margin-top:12px">加盟纠纷</h4>' + ((_lst.disputes || []).length ? _lst.disputes.map(function (x) { return '<div class="kvR"><span>' + (x.title || x.name || '纠纷') + '</span><b>' + (x.state || '') + '</b></div>'; }).join('') : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有加盟纠纷。</div>');
    return;
  }
  if (mod.sp === 'brands') {
    if (typeof brandsCenterHome === 'function') { brandsCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>品牌矩阵</h4><div style="font-size:12px;color:var(--mut);font-weight:700">品牌矩阵还没就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'valuation') {
    if (typeof valRenderReportPage === 'function') { valRenderReportPage(el, d, mod); return; }
    el.innerHTML = '<h4>企业估值</h4><div style="font-size:12px;color:var(--mut);font-weight:700">估值报告尚未就绪，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'dishes') {
    if (typeof dishWorkbenchHome === 'function') { dishWorkbenchHome(el, d, mod); return; }
    if (typeof dishPanelHTML === 'function') { el.innerHTML = dishPanelHTML(); return; }
    el.innerHTML = '<h4>菜品研发</h4><div style="font-size:12px;color:var(--mut);font-weight:700">研发组还没组起来，稍后再看。</div>';
    return;
  }
  if (mod.sp === 'finreport') {
    // SIM V2 阶段 4（财务真实化）：总表只读 finance 月度快照 + 总账 journalDaily 拼月，
    // 上线前月份按 cashHistory 日汇总回填并标「估算」；无账目的月份不编数、显示「—」。
    // 全局量全部 typeof 守卫，沙箱里缺失时用 fallback，不抛错。
    const _fmt = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const _cash = (typeof GAME_CASH !== 'undefined') ? GAME_CASH : 0;
    const _loan = (typeof GAME_LOAN !== 'undefined') ? GAME_LOAN : 0;
    const _stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const curYm = (typeof SIM !== 'undefined' && SIM._taxYm) ? SIM._taxYm(SIM.day) : { y: 2026, m: 12, q: 4 };
    const curYmStr = curYm.y + '-' + String(curYm.m).padStart(2, '0');
    let mode = el.dataset.frMode || 'month';
    let winDays = +(el.dataset.frDays || 30);
    el.innerHTML = '<div id="finRepWrap">' +
      '<div style="display:flex;align-items:center;gap:8px;margin-bottom:8px;flex-wrap:wrap">' +
        '<h4 style="margin:0" id="frTitle">' + curYm.y + '年经营总表</h4>' +
        '<div style="margin-left:auto;display:flex;gap:6px"><button class="actBtn" id="frBtnM">月度总表</button><button class="actBtn blue" id="frBtnY">年度总表</button></div>' +
      '</div>' +
      '<div id="frLiveKpis" style="display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin-bottom:10px"></div>' +
      '<div id="frCostBox" style="margin-bottom:10px"></div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:10px 12px;margin-bottom:10px">' +
        '<div style="display:flex;align-items:center;gap:8px;flex-wrap:wrap;margin-bottom:6px">' +
          '<b style="font-size:12.5px;color:#FFD98A">现金流与日均经营趋势</b>' +
          '<div id="frDaysBtns" style="margin-left:auto;display:flex;gap:4px">' + [7, 15, 30, 60, 90].map(d0 => '<button class="actBtn ' + (d0 === winDays ? '' : 'blue') + '" data-frd="' + d0 + '" style="padding:3px 8px;font-size:11px">' + d0 + '天</button>').join('') + '</div>' +
        '</div>' +
        '<div id="frRangeMetrics" style="display:flex;gap:16px;font-size:11.5px;color:var(--mut);font-weight:700;margin-bottom:6px;flex-wrap:wrap"></div>' +
        '<div id="frCashChart" style="height:175px"></div>' +
      '</div>' +
      '<div id="frSummaryTbl" style="max-height:220px;overflow:auto;margin-bottom:10px"></div>' +
      '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:10px 12px">' +
        '<div style="display:flex;align-items:center;margin-bottom:6px"><b style="font-size:12.5px;color:#FFD98A" id="frStoreTitle">单店损益表</b><span style="margin-left:auto;font-size:11px;color:var(--mut)">点击门店可看详情</span></div>' +
        '<div id="frStoreTbl" style="max-height:220px;overflow:auto"></div>' +
      '</div>' +
    '</div>';

    /* v2.1 回看主入口（REPLAY-SPLICE.md §3.1 退化形态：总表是按月行、无按日行表，故放单个入口按钮 + 日期列表）。 */
    if (typeof REPLAYUI !== 'undefined' && REPLAYUI.dayListButtonHTML) { try { var _frBtnM = document.getElementById('frBtnM'); if (_frBtnM) { _frBtnM.insertAdjacentHTML('beforebegin', REPLAYUI.dayListButtonHTML()); var _frRb = _frBtnM.previousElementSibling; if (_frRb) _frRb.className = 'actBtn blue'; } } catch (e) {} }

    let _frChart = null;
    const updateFinReport = () => {
      if (!document.getElementById('finRepWrap')) return;
      el.dataset.frMode = mode; el.dataset.frDays = String(winDays);
      $('#frBtnM').className = 'actBtn ' + (mode === 'month' ? '' : 'blue');
      $('#frBtnY').className = 'actBtn ' + (mode === 'year' ? '' : 'blue');
      $('#frDaysBtns').querySelectorAll('button').forEach(b => { b.className = 'actBtn ' + (+b.dataset.frd === winDays ? '' : 'blue'); });
      $('#frTitle').textContent = curYm.y + '年' + (mode === 'month' ? '月度经营总表' : '年度经营总表（分季）');

      const fmtWC = v => (v == null ? '—' : '¥' + (v / 1000000).toFixed(1) + '万'); // 分 → 万元展示
      const months = (typeof finLedgerMonths === 'function') ? finLedgerMonths(curYm.y, curYmStr) : [];
      const dataMonths = months.filter(r => r.source !== 'empty');
      const curM = months.find(r => r.isCur) || null;
      const tot = dataMonths.reduce((a, r) => ({ revC: a.revC + (r.revC || 0), netC: a.netC + (r.netC || 0) }), { revC: 0, netC: 0 });
      const hasEst = dataMonths.some(r => r.source === 'estimate');
      const liveTodayRev = (typeof SIM !== 'undefined' && SIM.today) ? (SIM.today.rev || 0) : 0;
      const lastSet = (typeof SIM !== 'undefined' && SIM.lastSettle) ? SIM.lastSettle : null;

      // 1) Live KPIs（营收累计读总账营收科目，逐分对齐）
      const cumRevC = (typeof finTotalRevC === 'function') ? finTotalRevC() : 0;
      $('#frLiveKpis').innerHTML = [
        ['门店今日实时营收', _fmt(liveTodayRev), lastSet ? ('昨日全店实收 ' + _fmt(lastSet.rev)) : '今日尚未结算'],
        ['本月净利（按账目）', curM && curM.netC != null ? fmtWC(curM.netC) : '—', curM && curM.netC != null ? ('净利率 ' + curM.rate + '%' + (curM.source === 'estimate' ? ' · 估算' : ' · 已记 ' + curM.days + ' 天')) : '本月账目还没产生'],
        ['可用现金余额', _fmt(_cash), '贷款余额 ' + _fmt(_loan)],
        ['累计营收（开业至今）', cumRevC > 0 ? fmtWC(cumRevC) : '—', '年度已入账净利 ' + (dataMonths.length ? fmtWC(tot.netC) : '—') + (hasEst ? '（含估算月份）' : '')],
      ].map(k => '<div class="kpiS glass" style="padding:7px 10px"><div class="l">' + k[0] + '</div><div class="v" style="font-size:16px">' + k[1] + '</div><div class="d">' + k[2] + '</div></div>').join('');

      // 2) 本月成本结构（只用当月真实账目列；缺列不显示，不拿比例凑数）
      if (curM && curM.revC != null && curM.foodC != null) {
        const costItems = [
          ['食材采购', curM.foodC, '#FF9D5C'],
          ['人力与五险一金', curM.laborC, '#53B7F5'],
          ['房租物业', curM.rentC, '#F5C86B'],
          ['水电与配送等运营', (curM.utilC || 0) + (curM.otherC || 0), '#7BC98F'],
          ['税费', curM.taxC, '#C3A6E0'],
        ];
        $('#frCostBox').innerHTML = '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:8px 12px"><div style="font-size:12px;font-weight:900;color:#FFD98A;margin-bottom:5px">本月成本结构（占本月营收 ' + fmtWC(curM.revC) + ' 比例）' + (curM.source === 'estimate' ? ' · 估算' : '') + '</div>' +
          costItems.map(c => {
            const pct = curM.revC > 0 ? +(c[1] / curM.revC * 100).toFixed(1) : 0;
            return '<div class="staffBar" style="padding:2.5px 0"><span class="sn" style="width:120px">' + c[0] + '</span><span class="bar2"><i style="width:' + Math.min(100, pct * 2) + '%;background:' + c[2] + '"></i></span><span style="width:116px;text-align:right;color:#EAF2FB">' + fmtWC(c[1]) + ' · ' + pct + '%</span></div>';
          }).join('') + '</div>';
      } else {
        $('#frCostBox').innerHTML = '<div style="background:rgba(10,20,36,.45);border:1px solid rgba(125,195,255,.2);border-radius:9px;padding:8px 12px"><div style="font-size:12px;color:var(--mut);font-weight:700">本月成本明细还没入账，等当月账目产生后再看。</div></div>';
      }

      // 3) 现金流趋势图 + 区间统计（只画有账目的日子，缺日不补）
      const series = (typeof finLedgerDailySeries === 'function') ? finLedgerDailySeries(winDays) : [];
      if (series.length) {
        let sumRev = 0, sumProf = 0, peakProf = -Infinity, peakLabel = '—';
        series.forEach(r => { sumRev += r.revC; sumProf += r.profitC; if (r.profitC > peakProf) { peakProf = r.profitC; peakLabel = r.label; } });
        const n = series.length;
        $('#frRangeMetrics').innerHTML = '<span>区间日均营收 <b style="color:#FFF3D6">' + _fmt(Math.round(sumRev / n / 100)) + '</b></span><span>区间日均净利 <b style="color:#7BC98F">' + _fmt(Math.round(sumProf / n / 100)) + '</b></span><span>单日净利峰值 <b style="color:#FFD98A">' + _fmt(Math.round(peakProf / 100)) + '（' + peakLabel + '）</b></span>' + (n < winDays ? '<span style="color:#F5C86B">账目共 ' + n + ' 天，更早的日子没有留下账目</span>' : '');
        const opt = {
          tooltip: { trigger: 'axis', formatter: ps => { const r0 = (ps && ps[0]) ? series[ps[0].dataIndex] : null; let s = (r0 ? r0.label : ''); (ps || []).forEach(p => { s += '<br/>' + p.marker + p.seriesName + '：' + _fmt(Math.round(p.value / 100)); }); return s; } },
          legend: { textStyle: { color: '#A9BCD2', fontSize: 11 }, top: 0 },
          grid: { left: 52, right: 52, top: 28, bottom: 24 },
          xAxis: { type: 'category', data: series.map(x => x.label), axisLabel: { color: '#8FA6BE', fontSize: 10 }, axisLine: { lineStyle: { color: 'rgba(255,255,255,.2)' } } },
          yAxis: [
            { type: 'value', name: '现金', axisLabel: { color: '#8FA6BE', fontSize: 10, formatter: v => (v / 1000000).toFixed(0) + '万' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.06)' } } },
            { type: 'value', name: '日净利', axisLabel: { color: '#8FA6BE', fontSize: 10, formatter: v => (v / 1000000).toFixed(1) + '万' }, splitLine: { show: false } }
          ],
          series: [
            { name: '可用现金', type: 'line', smooth: true, showSymbol: false, data: series.map(x => x.cashC), itemStyle: { color: '#F5C86B' }, areaStyle: { color: 'rgba(245,200,107,.14)' } },
            { name: '单日净利', type: 'bar', yAxisIndex: 1, data: series.map(x => x.profitC), itemStyle: { color: '#53B7F5', borderRadius: [3, 3, 0, 0] } }
          ]
        };
        if (typeof mountChart === 'function') {
          if (_frChart && !_frChart.isDisposed()) { _frChart.setOption(opt, true); }
          else { mountChart('#frCashChart', opt, c => { _frChart = c; }); }
        }
      } else {
        // 空区间也要随窗口变化：写明是哪个区间、账本里一共留了多少天账目；
        // 若此前画过图，先清掉旧图，避免旧图配新文案误导。
        if (_frChart && !_frChart.isDisposed() && typeof _frChart.clear === 'function') { try { _frChart.clear(); } catch (e) {} }
        var _daySet = {};
        try {
          var _ms0 = (typeof finMoneyState === 'function') ? finMoneyState() : null;
          if (_ms0 && _ms0.journalDaily) Object.keys(_ms0.journalDaily).forEach(function (k) { _daySet[+k] = 1; });
          if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory)) SIM.cashHistory.forEach(function (h) { if (h && typeof h.day === 'number') _daySet[h.day] = 1; });
        } catch (e) {}
        var _totDays = Object.keys(_daySet).length;
        $('#frRangeMetrics').innerHTML = '<span style="color:#F5C86B">近 ' + winDays + ' 天暂无逐日账目' + (_totDays > 0 ? '（账本里共有 ' + _totDays + ' 天账目，换更大的区间试试）' : '') + '，趋势图等有账目后再看。</span>';
      }

      // 4) 月度 / 年度汇总表（只列有账目的月份；估算月份逐行标注）
      const srcPill = r => (r.isCur ? ' <span class="pill mid">当期</span>' : '') + (r.source === 'estimate' ? ' <span class="pill warn">估算</span>' : '');
      const cell = v => '<td class="r">' + fmtWC(v) + '</td>';
      const rowHtml = (label, r) => '<tr' + (r.isCur ? ' style="background:rgba(240,154,31,.12)"' : '') + '><td>' + label + srcPill(r) + '</td>' + cell(r.revC) + cell(r.foodC) + cell(r.laborC) + cell(r.opsC) + cell(r.taxC) + '<td class="r" style="color:' + (r.netC == null ? '' : (r.netC >= 0 ? '#7BC98F' : '#FF9D9D')) + ';font-weight:800">' + fmtWC(r.netC) + '</td><td class="r">' + (r.revC ? r.rate + '%' : '—') + '</td></tr>';
      let rowsHtml = '', totRow = null;
      if (mode === 'month') {
        rowsHtml = dataMonths.map(r => rowHtml(curYm.y + '年' + r.m + '月', r)).join('');
        if (curM && curM.source === 'empty') rowsHtml += '<tr style="background:rgba(240,154,31,.12)"><td>' + curYm.y + '年' + curM.m + '月 <span class="pill mid">当期</span></td><td class="r" colspan="7" style="text-align:left;color:var(--mut)">本月账目还没产生</td></tr>';
      } else {
        const quarters = [0, 1, 2, 3].map(qi => {
          const qs = dataMonths.filter(r => Math.floor((r.m - 1) / 3) === qi);
          if (!qs.length) return null;
          const sum = f => qs.every(r => r[f] != null) ? qs.reduce((a, r) => a + r[f], 0) : null;
          const q = { revC: sum('revC'), foodC: sum('foodC'), laborC: sum('laborC'), opsC: sum('opsC'), taxC: sum('taxC'), netC: sum('netC'), source: qs.some(r => r.source === 'estimate') ? 'estimate' : 'journal', isCur: qs.some(r => r.isCur) };
          q.rate = q.revC > 0 ? +(q.netC / q.revC * 100).toFixed(1) : 0;
          return { label: curYm.y + '年 Q' + (qi + 1), q };
        }).filter(Boolean);
        rowsHtml = quarters.map(x => rowHtml('<b>' + x.label + '</b>', x.q)).join('');
      }
      if (dataMonths.length) {
        const sumY = f => dataMonths.every(r => r[f] != null) ? dataMonths.reduce((a, r) => a + r[f], 0) : null;
        totRow = { revC: sumY('revC'), foodC: sumY('foodC'), laborC: sumY('laborC'), opsC: sumY('opsC'), taxC: sumY('taxC'), netC: sumY('netC') };
      }
      const note = '<div class="cpNote" style="margin-bottom:4px">' + (hasEst ? '带「估算」的月份是公司早年账目：当时只留下每日营收与盈亏，明细按月归拢，金额供参考；' : '') + '其余月份按当月账目逐笔归拢，只列已有账目的月份。</div>';
      $('#frSummaryTbl').innerHTML = note + '<table class="pl"><tr><th>期间</th><th class="r">营业收入</th><th class="r">食材</th><th class="r">人力</th><th class="r">房租运营</th><th class="r">税费</th><th class="r">净利润</th><th class="r">净利率</th></tr>' + rowsHtml + (totRow ? '<tr class="tot"><td>已入账合计</td>' + cell(totRow.revC) + cell(totRow.foodC) + cell(totRow.laborC) + cell(totRow.opsC) + cell(totRow.taxC) + '<td class="r">' + fmtWC(totRow.netC) + '</td><td class="r">' + (totRow.revC > 0 ? (totRow.netC / totRow.revC * 100).toFixed(1) + '%' : '—') + '</td></tr>' : '') + '</table>';

      // 5) 单店损益表（读昨日结算的逐店实数；没有结算时只列今日营收，成本不编数）
      const perStore = (lastSet && Array.isArray(lastSet.perStore)) ? lastSet.perStore : null;
      $('#frStoreTitle').textContent = perStore ? '单店损益表（昨日结算）' : '单店损益表（今日进行中）';
      const stRows = _stores.map(s => {
        const ps = perStore ? perStore.find(x => x.store === s.name) : null;
        const fl = (typeof SIM !== 'undefined' && SIM.flowState) ? SIM.flowState(s) : null;
        const revShow = ps ? ps.rev : (fl && fl.todayRev > 0 ? fl.todayRev : (s.revenue || 0));
        const foodS = ps ? ps.food : null, rentLabS = ps ? (ps.rent + ps.labor) : null, profS = ps ? ps.profit : null;
        const rateS = ps && revShow > 0 ? +(profS / revShow * 100).toFixed(1) : null;
        return '<tr data-fr-sid="' + s.id + '" style="cursor:pointer"><td><b>' + s.name + '</b> <span style="font-size:10.5px;color:var(--mut)">' + (s.status || '营业中') + '</span></td><td class="r" style="color:#FFE9AD">' + _fmt(revShow) + '</td><td class="r">' + (foodS == null ? '—' : _fmt(foodS)) + '</td><td class="r">' + (rentLabS == null ? '—' : _fmt(rentLabS)) + '</td><td class="r" style="color:' + (profS == null ? '' : (profS >= 0 ? '#7BC98F' : '#FF9D9D')) + ';font-weight:800">' + (profS == null ? '—' : _fmt(profS)) + '</td><td class="r">' + (rateS == null ? '—' : rateS + '%') + '</td><td class="r"><button class="actBtn" style="padding:2px 7px;font-size:11px">详情</button></td></tr>';
      }).join('');
      $('#frStoreTbl').innerHTML = '<table class="pl"><tr><th>门店</th><th class="r">' + (perStore ? '昨日营收' : '今日营收') + '</th><th class="r">食材</th><th class="r">房租+人工</th><th class="r">净利</th><th class="r">净利率</th><th></th></tr>' + stRows + '</table>';
      $('#frStoreTbl').querySelectorAll('[data-fr-sid]').forEach(tr => tr.addEventListener('click', () => {
        if (typeof window !== 'undefined' && typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(+tr.dataset.frSid);
      }));
    };

    $('#frBtnM').addEventListener('click', () => { mode = 'month'; updateFinReport(); });
    $('#frBtnY').addEventListener('click', () => { mode = 'year'; updateFinReport(); });
    $('#frDaysBtns').querySelectorAll('button').forEach(b => b.addEventListener('click', () => { winDays = +b.dataset.frd; updateFinReport(); }));
    if (typeof window !== 'undefined') window.__refreshFinReport = updateFinReport;
    updateFinReport();
    return;
  }
  if (mod.sp === 'benefits') {
    if (typeof SIM === 'undefined' || typeof SIM.calcPayrollSummary !== 'function') { el.innerHTML = '<h4>五险一金与企业年金</h4><div class="cpNote">数据初始化中…</div>'; return; }
    const cfg = SIM.benefits, sum = SIM.calcPayrollSummary();
    const fundPct = Math.round(cfg.fundRate * 100);
    const annCorpPct = Math.round(cfg.annuityCorpRate * 100);
    const annEmpPct = Math.round(cfg.annuityEmpRate * 100);
    el.innerHTML = '<h4>五险一金与企业年金 · 社保基数 ¥5,500–¥28,000（由财务管理中心核算发放）</h4>' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0">' +
      '<label style="font-size:12px;color:var(--mut);font-weight:700">住房公积金（双边）<select id="hrFundRate" style="margin-left:4px;background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit">' + [5,6,7,8,9,10,11,12].map(p => '<option value="' + (p/100) + '"' + (p === fundPct ? ' selected' : '') + '>' + p + '% + ' + p + '%</option>').join('') + '</select></label>' +
      '<label style="font-size:12px;color:var(--mut);font-weight:700">企业年金·单位 <select id="hrAnnCorp" style="margin-left:4px;background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit">' + [0,1,2,3,4,5,6,8].map(p => '<option value="' + (p/100) + '"' + (p === annCorpPct ? ' selected' : '') + '>' + p + '%</option>').join('') + '</select></label>' +
      '<label style="font-size:12px;color:var(--mut);font-weight:700">企业年金·个人 <select id="hrAnnEmp" style="margin-left:4px;background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit">' + [0,1,2,3,4].map(p => '<option value="' + (p/100) + '"' + (p === annEmpPct ? ' selected' : '') + '>' + p + '%</option>').join('') + '</select></label>' +
      '<button class="actBtn blue" id="hrGoFin" style="margin-left:auto">去财务核发 →</button></div>' +
      '<table class="pl"><tr><th>项目</th><th>单位比例 / 个人比例</th><th class="r">单位月承担</th><th class="r">个人月代扣</th></tr>' +
      '<tr><td>法定五险（养老15/8 · 医疗含生育6.85/2 · 失业0.8/0.2 · 工伤0.2/0）</td><td>22.85% / 10.20%</td><td class="r">' + fmt(sum.insCorp) + '</td><td class="r">' + fmt(sum.insEmp) + '</td></tr>' +
      '<tr><td>住房公积金（自定义）</td><td>' + fundPct + '% / ' + fundPct + '%</td><td class="r">' + fmt(sum.fundCorp) + '</td><td class="r">' + fmt(sum.fundEmp) + '</td></tr>' +
      '<tr><td>企业年金（自定义）</td><td>' + annCorpPct + '% / ' + annEmpPct + '%</td><td class="r">' + fmt(sum.annCorp) + '</td><td class="r">' + fmt(sum.annEmp) + '</td></tr>' +
      '<tr class="tot"><td>月度合计（' + sum.count + ' 人 · 应发 ' + fmt(sum.gross) + '）</td><td>员工实发 ' + fmt(sum.netPay) + '</td><td class="r">' + fmt(sum.corpExtra) + '</td><td class="r">' + fmt(sum.empDeduct) + '</td></tr></table>';
    $('#hrFundRate').addEventListener('change', e => { cfg.fundRate = +e.target.value; renderMod(el, d, mod); });
    $('#hrAnnCorp').addEventListener('change', e => { cfg.annuityCorpRate = +e.target.value; renderMod(el, d, mod); });
    $('#hrAnnEmp').addEventListener('change', e => { cfg.annuityEmpRate = +e.target.value; renderMod(el, d, mod); });
    $('#hrGoFin').addEventListener('click', () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'payroll'); });
    return;
  }
  if (mod.sp === 'payroll') {
    if (typeof SIM === 'undefined' || typeof SIM.calcPayrollSummary !== 'function') { el.innerHTML = '<h4>薪酬与五险一金核发</h4><div class="cpNote">数据初始化中…</div>'; return; }
    const sum = SIM.calcPayrollSummary(), cfg = SIM.benefits;
    el.innerHTML = '<h4>薪酬与五险一金核发 · 本月用工总支出 ' + fmt(sum.totalCost) + '</h4>' +
      '<div class="kvR"><span>在职人数 / 应发工资总额</span><b>' + sum.count + ' 人 · ' + fmt(sum.gross) + '</b></div>' +
      '<div class="kvR"><span>个人代扣（五险 ' + fmt(sum.insEmp) + ' + 公积金 ' + fmt(sum.fundEmp) + ' + 年金 ' + fmt(sum.annEmp) + '）</span><b style="color:#FF9D9D">−' + fmt(sum.empDeduct) + '</b></div>' +
      '<div class="kvR"><span>员工实发到手总额</span><b style="color:#7BC98F">' + fmt(sum.netPay) + '</b></div>' +
      '<div class="kvR"><span>企业承担（五险 ' + fmt(sum.insCorp) + ' + 公积金 ' + fmt(sum.fundCorp) + ' + 年金 ' + fmt(sum.annCorp) + '）</span><b style="color:#FFD98A">' + fmt(sum.corpExtra) + '</b></div>' +
      '<div style="display:flex;align-items:center;gap:10px;margin-top:10px"><button class="actBtn" id="finBtnPay">提前核发本月薪酬（' + fmt(sum.totalCost) + '）</button><span style="font-size:11.5px;color:var(--mut)">累计已核发 ' + fmt(cfg.paidTotal) + '</span></div>' +
      '<div id="finPayMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    $('#finBtnPay').addEventListener('click', () => {
      const r = SIM.disbursePayroll();
      if (!r.ok) { $('#finPayMsg').style.color = '#FF9D9D'; $('#finPayMsg').textContent = '⚠ ' + r.reason + (Number.isFinite(r.need) ? '（需 ' + fmt(r.need) + '）' : ''); return; }
      renderMod(el, d, mod);
      $('#finPayMsg').style.color = '#7BC98F';
      $('#finPayMsg').textContent = '✔ 已核发本月薪酬（实发 ' + fmt(r.sum.netPay) + '，企业承担五险一金/年金 ' + fmt(r.sum.corpExtra) + '）。';
    });
    return;
  }
  if (mod.sp === 'tax') {
    if (typeof SIM === 'undefined' || typeof SIM.calcTax !== 'function') { el.innerHTML = '<h4>税务筹划与申报</h4><div class="cpNote">税务数据初始化中…</div>'; return; }
    const tx = SIM.tax, am = tx.accruedMonth, aq = tx.accruedQuarter;
    /* 无累计账目时不再用写死旧数回退：读当月账目（finMonthPL）现算；当月无账目或只有汇总时计 0，不编数。 */
    var _taxPL = null;
    try { if (typeof finMonthPL === 'function') { var _tym = SIM._taxYm(SIM.day); _taxPL = finMonthPL(_tym.y, _tym.ym); } } catch (e) {}
    var _taxRow = function (k) { if (!_taxPL || _taxPL.partial || !_taxPL.rows) return 0; for (var _i = 0; _i < _taxPL.rows.length; _i++) if (_taxPL.rows[_i].key === k) return _taxPL.rows[_i].amtC / 100; return 0; };
    const mBase = am.days > 0 ? am : { rev: _taxPL ? _taxPL.revC / 100 : 0, food: _taxRow('food'), rent: _taxRow('rent'), labor: _taxRow('labor'), util: _taxRow('util'), other: _taxRow('other') };
    const qBase = aq.days > 0 ? aq : { rev: mBase.rev * 3, food: mBase.food * 3, rent: mBase.rent * 3, labor: mBase.labor * 3, util: mBase.util * 3, other: mBase.other * 3 };
    const mRes = SIM.calcTax({ ...mBase, periodType: tx.taxpayerType === 'small' ? 'quarter' : 'month', carryoverCredit: tx.carryoverCredit });
    const qRes = SIM.calcTax({ ...qBase, periodType: 'quarter', carryoverCredit: 0 });
    const curYm = SIM._taxYm(SIM.day);
    const pendingHtml = tx.pendingReturns.length
      ? tx.pendingReturns.map(r => {
          const late = SIM.day > r.dueDay ? (SIM.day - r.dueDay) : 0;
          const lf = late > 0 ? Math.round(r.taxDue * SIM.TAX_RATES.lateFeeRatePerDay * late) : 0;
          return '<tr><td><b>' + r.period + '</b> · ' + r.title + ' <span class="pill ' + (r.status === '逾期' ? 'warn' : 'mid') + '">' + r.freq + ' · ' + r.status + '</span></td><td style="color:var(--mut);font-size:11px">' + r.detail + (lf ? ' · 滞纳金 ' + fmt(lf) : '') + '</td><td class="r" style="color:#FFD98A;font-weight:800">' + fmt(r.taxDue + lf) + '</td><td class="r"><button class="actBtn" data-file-ret="' + r.id + '">申报缴税</button></td></tr>';
        }).join('')
      : '<tr><td colspan="4" style="color:var(--mut)">当前无待申报期次（每月1–15日申报上月增值税，1/4/7/10月1–15日预缴上季所得税）</td></tr>';
    const histHtml = tx.history.length
      ? '<div style="margin-top:8px;font-size:11.5px;color:var(--mut)"><b>最近申报：</b>' + tx.history.slice(0, 3).map(h => h.period + ' ' + h.title + '（' + fmt(h.totalPaid) + '）').join(' · ') + '</div>'
      : '';
    el.innerHTML = '<h4>税务筹划与按期申报 · ' + curYm.y + '年' + curYm.m + '月（' + (tx.taxpayerType === 'general' ? '增值税月报 + 所得税季报' : '增值税季报 + 所得税季报') + '）' + (am.days > 0 || _taxPL ? '' : ' · 本月账目未产生，测算为 0') + '</h4>' +
      '<div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap;margin:8px 0">' +
      '<select id="finTxType" style="background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit;font-size:12px"><option value="general"' + (tx.taxpayerType === 'general' ? ' selected' : '') + '>一般纳税人（月报 6%）</option><option value="small"' + (tx.taxpayerType === 'small' ? ' selected' : '') + '>小规模纳税人（季报 1%）</option></select>' +
      '<select id="finTxInv" style="background:rgba(18,40,68,.85);border:1px solid var(--line);border-radius:6px;color:#FFF3D6;padding:4px 8px;font:inherit;font-size:12px"><option value="0.6"' + (tx.invoiceRatio === 0.6 ? ' selected' : '') + '>专票 60%</option><option value="0.8"' + (tx.invoiceRatio === 0.8 ? ' selected' : '') + '>专票 80%</option><option value="1"' + (tx.invoiceRatio === 1 ? ' selected' : '') + '>专票 100%</option></select>' +
      '<label style="font-size:11.5px;color:var(--mut);font-weight:700;cursor:pointer"><input type="checkbox" id="finTxCit"' + (tx.smallMicroCit ? ' checked' : '') + '> 小微 5%</label>' +
      '<label style="font-size:11.5px;color:var(--mut);font-weight:700;cursor:pointer"><input type="checkbox" id="finTxHalf"' + (tx.surtaxHalf ? ' checked' : '') + '> 附加减半</label>' +
      '<span style="margin-left:auto;font-size:12px;color:#7BC98F;font-weight:800">累计已缴 ' + fmt(tx.paidTotal) + '</span></div>' +
      '<table class="pl"><tr><th>待申报期次</th><th>计税说明</th><th class="r">应缴金额</th><th></th></tr>' + pendingHtml + '</table>' +
      '<div class="kvR" style="margin-top:8px"><span>当期未出账预估（' + (tx.taxpayerType === 'general' ? ('本月已累 ' + am.days + ' 天增值税及附加') : ('本季已累 ' + aq.days + ' 天增值税及附加')) + '）</span><b>' + fmt(mRes.vatDue + mRes.surtaxTotal) + '</b></div>' +
      '<div class="kvR"><span>本季（' + curYm.yq + '）预估企业所得税（已累 ' + aq.days + ' 天）</span><b>' + fmt(qRes.citDue) + '</b></div>' +
      histHtml + '<div id="finTxMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    $('#finTxType').addEventListener('change', e => { tx.taxpayerType = e.target.value; renderMod(el, d, mod); });
    $('#finTxInv').addEventListener('change', e => { tx.invoiceRatio = +e.target.value; renderMod(el, d, mod); });
    $('#finTxCit').addEventListener('change', e => { tx.smallMicroCit = e.target.checked; renderMod(el, d, mod); });
    $('#finTxHalf').addEventListener('change', e => { tx.surtaxHalf = e.target.checked; renderMod(el, d, mod); });
    el.querySelectorAll('[data-file-ret]').forEach(btn => btn.addEventListener('click', () => {
      const r = SIM.fileReturn(btn.dataset.fileRet);
      if (!r.ok) { $('#finTxMsg').style.color = '#FF9D9D'; $('#finTxMsg').textContent = '⚠ ' + r.reason + '（需 ' + fmt(r.need) + '）'; return; }
      renderMod(el, d, mod);
      $('#finTxMsg').style.color = '#7BC98F';
      $('#finTxMsg').textContent = '✔ 已申报 ' + r.item.period + ' ' + r.item.title + '，实缴 ' + fmt(r.paid) + '。';
      if (typeof refreshTodos === 'function') refreshTodos();
    }));
    return;
  }
  if (mod.sp === 'expops') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（选址评估与工程督办）。全局量 typeof 守卫。
    const sites = (typeof BIZ !== 'undefined' && BIZ.sites) ? BIZ.sites : [];
    const activePlan = (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) ? PLANS.find(p => p.status === 'active') : null;
    // v2.11：盯梢中的铺位在评分旁加标记、附「付定金锁点」按钮（只读 rivals 域，不改选址流程）。
    let _rvSt = null; try { if (typeof rivalState === 'function') _rvSt = rivalState(); } catch (e) {}
    const _rvDay = (typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0;
    const _watchOf = (i) => {
      if (!_rvSt || !_rvSt.siteWatch) return null;
      const w = _rvSt.siteWatch[i];
      return (w && w.state === '盯梢中') ? w : null;
    };
    const _watchBrand = (w) => {
      try { if (typeof rivalBrand === 'function') { const b = rivalBrand(w.brandId); if (b) return b.name; } } catch (e) {}
      return '对手';
    };
    el.innerHTML = '<h4>选址评估与工程督办</h4>' +
      (activePlan ? '<div class="kvR"><span>当前筹建：' + activePlan.city + ' ' + activePlan.count + ' 家（' + (activePlan.stages[activePlan.cur] ? activePlan.stages[activePlan.cur].name : '') + '）</span><button class="actBtn" id="expGoPipe">进入开店管线 →</button></div>' : '<div class="cpNote">当前暂无进行中的新店筹建批次，可在下面选址立项或进入开店管线发起。</div>') +
      '<table class="pl" style="margin-top:8px"><tr><th>候选铺位</th><th>商圈</th><th class="r">月租</th><th class="r">评分</th><th></th></tr>' +
      sites.map((s, i) => {
        const w = _watchOf(i);
        const mark = w ? ' <span class="pill warn" id="expWatch' + i + '">「' + _watchBrand(w) + '已在接触 · 还剩 ' + Math.max(0, w.deadlineDay - _rvDay) + ' 天」</span>' : '';
        const lockBtn = (w && !(w.lockedUntil > 0)) ? ' <button class="actBtn" data-exp-lock="' + i + '">付定金锁点</button>' : '';
        return '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td class="r">' + s[3] + '</td><td class="r"><b>' + s[6] + '</b>' + mark + '</td><td class="r" id="expSt' + i + '"><button class="actBtn" data-exp-site="' + i + '">立项签约</button>' + lockBtn + '</td></tr>';
      }).join('') + '</table><div id="expMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    const gp = (typeof $ === 'function') ? $('#expGoPipe') : null;
    if (gp) gp.addEventListener('click', () => { if (typeof closeSheet === 'function') closeSheet(); if (typeof openSheet === 'function') openSheet('develop', '城市发展'); if (typeof renderSection === 'function') renderSection('develop', '开店管线'); });
    el.querySelectorAll('[data-exp-site]').forEach(b => b.addEventListener('click', () => {
      const s = sites[+b.dataset.expSite];
      if (typeof newAppr === 'function') newAppr('门店选址', '拓展建设中心', '刘志强', 116000, '选址立项：' + s[0], s[1] + ' · 面积 ' + s[2] + ' · 月租 ' + s[3]);
      // v2.11：盯梢中的铺位，立项当场保住（对手退出，标记随之消失；审批创建即保住，不等审批执行）
      try { if (typeof rivalKeepSite === 'function') rivalKeepSite(+b.dataset.expSite); } catch (e) {}
      const wEl = (typeof $ === 'function') ? $('#expWatch' + b.dataset.expSite) : null; if (wEl && wEl.remove) wEl.remove();
      const stEl = (typeof $ === 'function') ? $('#expSt' + b.dataset.expSite) : null; if (stEl) stEl.innerHTML = '<span class="pill">已报批</span>';
      const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + s[0] + '」提交选址立项审批。';
    }));
    el.querySelectorAll('[data-exp-lock]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.expLock;
      let ok = false;
      try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.rivals && typeof GAME.mut.rivals.lockSite === 'function') ok = GAME.mut.rivals.lockSite(i); } catch (e) { ok = false; }
      if (ok) {
        if (b.remove) b.remove();
        // 倒计时已延长 30 天，刷新行内标记
        let left = null;
        try { const w2 = rivalState().siteWatch[i]; if (w2) left = Math.max(0, w2.deadlineDay - ((typeof gDay !== 'undefined' && typeof gDay === 'number') ? gDay : 0)); } catch (e) {}
        const wEl = (typeof $ === 'function') ? $('#expWatch' + i) : null;
        if (wEl && left != null) { const bn = (() => { try { const w3 = rivalState().siteWatch[i]; return w3 ? _watchBrand(w3) : '对手'; } catch (e) { return '对手'; } })(); wEl.textContent = '「' + bn + '已在接触 · 还剩 ' + left + ' 天」'; }
        const mEl = (typeof $ === 'function') ? $('#expMsg') : null; if (mEl) mEl.textContent = '✔ 已为「' + sites[i][0] + '」付定金锁点，30 天内不会签给别人。';
      } else {
        if (typeof toastMsg === 'function') toastMsg('可用现金不足，付不了这笔定金。');
      }
    }));
    return;
  }
  if (mod.sp === 'lawreview') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（合同审查与证照合规）。全局量 typeof 守卫。
    const _fmtL = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const stores = (typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : [];
    const issues = stores.filter(s => (s.cert && s.cert !== '齐全') || (s.lease && s.lease.indexOf('2026') >= 0));
    const contracts = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.type === '合同审批' || a.amount >= 50000)) : [];
    el.innerHTML = '<h4>合同审查与门店证照/租约合规</h4>' +
      (issues.length ? '<table class="pl"><tr><th>门店</th><th>合规风险项</th><th></th></tr>' + issues.map((s, i) => '<tr><td>' + s.name + '</td><td style="color:#FF9D9D">' + (s.cert !== '齐全' ? s.cert : ('租约 ' + s.lease)) + '</td><td class="r"><button class="actBtn" data-law-fix="' + s.id + '">合规处理</button></td></tr>').join('') + '</table>' : '<div class="cpNote">全部门店证照与租约均处于合规有效期内。</div>') +
      '<div style="margin-top:10px"><b style="font-size:12px;color:#FFD98A">高额/合同待审（' + contracts.length + ' 份）</b>' +
      (contracts.length ? contracts.slice(0, 3).map(c => '<div class="kvR"><span>' + c.no + ' · ' + c.title + '（' + _fmtL(c.amount || 0) + '）</span><button class="actBtn blue" data-law-ok="' + c.id + '">法务审签</button></div>').join('') : '<div class="cpNote" style="margin-top:4px">当前无积压待审合同。</div>') +
      '</div><div id="lawMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    el.querySelectorAll('[data-law-fix]').forEach(b => b.addEventListener('click', () => {
      const s = stores.find(x => x.id === +b.dataset.lawFix);
      if (s) { s.cert = '齐全'; s.lease = '2029 年后'; s.health = Math.min(100, (s.health || 85) + 3); }
      renderMod(el, d, mod);
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '✔ 已完成门店证照续期与租约备案，合规状态已更新。';
    }));
    el.querySelectorAll('[data-law-ok]').forEach(b => b.addEventListener('click', () => {
      if (typeof apprAct === 'function') apprAct(+b.dataset.lawOk, 'approve', '法务合规中心审查通过');
      renderMod(el, d, mod);
      const mEl = (typeof $ === 'function') ? $('#lawMsg') : null; if (mEl) mEl.textContent = '✔ 合同法务审查已签署通过。';
    }));
    return;
  }
  if (mod.sp === 'audcheck') {
    // v1.2.1 补：与原型 twin.html 的同名分支等效（专项审计与风控核查）。全局量 typeof 守卫；
    // 督办 owner 用审计总监郑丽娟（花名册无“周审”其人，与 twin.html v1.2.1 修复同步）。
    const _fmtA = (typeof fmt === 'function') ? fmt : function (n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); };
    const hiBud = DEPTS.filter(x => x.used >= 70);
    const lossSt = ((typeof BIZ !== 'undefined' && BIZ.storesX) ? BIZ.storesX : []).filter(s => (s.profit || 0) < 0 || (s.health || 90) < 80);
    const bigAppr = (typeof APPR !== 'undefined' && Array.isArray(APPR)) ? APPR.filter(a => a.status === '待审批' && (a.amount || 0) >= 100000) : [];
    const items = [
      ...hiBud.map(x => ({ kind: '预算预警', target: x.name, desc: '本月预算已消耗 ' + x.used + '%', dept: x.name })),
      ...lossSt.map(s => ({ kind: '经营异常', target: s.name, desc: '利润 ' + _fmtA(s.profit) + ' · 健康度 ' + s.health + ' 分', dept: '运营管理中心' })),
      ...bigAppr.map(a => ({ kind: '大额审批', target: a.no + ' · ' + a.title, desc: '金额 ' + _fmtA(a.amount), dept: a.dept })),
    ];
    el.innerHTML = '<h4>专项审计与全公司风控扫描（发现 ' + items.length + ' 项）</h4>' +
      (items.length ? '<table class="pl"><tr><th>类别</th><th>审计对象</th><th>风险说明</th><th></th></tr>' + items.slice(0, 6).map((it, i) => '<tr><td><span class="pill warn">' + it.kind + '</span></td><td>' + it.target + '</td><td style="color:var(--mut);font-size:11.5px">' + it.desc + '</td><td class="r" id="audSt' + i + '"><button class="actBtn red" data-aud="' + i + '">专项核查</button></td></tr>').join('') + '</table>' : '<div class="cpNote">经审计扫描，各中心预算与大额支出均在受控范围内。</div>') +
      '<div id="audMsg" style="font-size:12px;color:#7BC98F;font-weight:800;margin-top:6px"></div>';
    el.querySelectorAll('[data-aud]').forEach(b => b.addEventListener('click', () => {
      const it = items[+b.dataset.aud];
      if (it && typeof XTASK !== 'undefined') XTASK.unshift({ name: '审计核查：' + it.target, dept: '审计风控中心', owner: '郑丽娟', due: (typeof gDay !== 'undefined' ? gDay : 0) + 3, pr: 0 });
      const stEl = (typeof $ === 'function') ? $('#audSt' + b.dataset.aud) : null; if (stEl) stEl.innerHTML = '<span class="pill">已立案</span>';
      const mEl = (typeof $ === 'function') ? $('#audMsg') : null; if (mEl && it) mEl.textContent = '✔ 已对「' + it.target + '」下发专项审计整改督办。';
    }));
    return;
  }
  if (mod.sp === 'diag') {
    el.innerHTML = '<h4>门店经营诊断系统 · 自动巡检 · 每日 06:00 全量扫描</h4><table class="pl"><tr><th>门店</th><th>问题类型</th><th>诊断指标</th><th>优先级</th><th>责任人</th><th></th></tr>' + [['行无疆·北京1店', '营业额下滑', '近 7 天营收 -23% · 评分 3.6', '高', '华南区经理 陈志强'], ['行无疆·杭州1店', '原料损耗异常', '肉类损耗率 11.2%（标准 ≤7%）', '高', '华南区经理 陈志强'], ['行无疆·广州1店', '人工成本过高', '人工占比 31%（红线 28%）', '中', '华南区经理 陈志强'], ['行无疆·上海1店', '出餐效率下降', '平均出餐 16 分钟（标准 12）', '中', '华南区经理 陈志强']].map((r, i) => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td><span class="pill ' + (r[3] === '高' ? 'warn' : 'mid') + '">' + r[3] + '优先级</span></td><td>' + r[4] + '</td><td class="r" id="dgSt' + i + '"><button class="actBtn" data-dg="' + i + '">派单整改</button></td></tr>').join('') + '</table>';
    el.querySelectorAll('[data-dg]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.dg; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '门店经营整改：' + ['北京1店','杭州1店','广州1店','上海1店'][i], dept: '运营管理中心', owner: '陈志强', due: gDay + 2, pr: 0 }); $('#dgSt' + i).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已派单进督办 · 48h 内复查</span>'; }));
    return;
  }
  if (mod.sp === 'fraud') {
    el.innerHTML = '<h4>采购舞弊监控 · 价格 / 重复采购 / 关联交易</h4>' + [['价格异常', '大旺冻品冻品虾仁采购价较市场价高 18%，近 3 月累计多付约 ¥21,400', '高'], ['重复采购', 'PO-0831 与 PO-0836 同品类同数量间隔 2 天，疑似重复下单', '中'], ['关联交易疑似', '供应商「粤香调味」注册地址与采购员亲属公司相同，已移交审计风控中心', '高']].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span><span class="pill ' + (r[2] === '高' ? 'warn' : 'mid') + '">' + r[2] + '风险</span><span style="margin-left:auto" id="frSt' + i + '"><button class="actBtn red" data-fr="' + i + '">立案调查</button></span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-fr]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.fr; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '采购舞弊核查 #' + (i + 1), dept: '审计风控中心', owner: '审计总监', due: gDay + 3, pr: 0 }); $('#frSt' + i).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已立案 · 审计风控中心接手</span>'; }));
    return;
  }
  if (mod.sp === 'abtest') {
    el.innerHTML = '<h4>营销实验 · 午市促销方案对照（华南 vs 华东 · 14 天）</h4>' +
      '<div style="font-size:12.5px;font-weight:700;color:var(--mut);margin:6px 0">A 方案 · 满 60 减 15（华南 32 店）</div><div class="bar2"><i style="width:62%"></i></div><div style="font-size:12px;color:#EAF2FB;font-weight:700;margin-top:4px">营业额 +9.4% · <b style="color:#7BC98F">增量利润 +¥18.6 万</b> · 毛利率 -1.2pt</div>' +
      '<div style="font-size:12.5px;font-weight:700;color:var(--mut);margin:12px 0 6px">B 方案 · 全场 8.8 折（华东 21 店）</div><div class="bar2 blue"><i style="width:48%"></i></div><div style="font-size:12px;color:#EAF2FB;font-weight:700;margin-top:4px">营业额 +13.1% · <b style="color:#FF9D9D">增量利润 +¥9.2 万</b> · 毛利率 -3.8pt</div>' +
      '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin-top:12px">结论：B 方案营业额更高但利润增量只有 A 的一半 → 建议全网推广 A 方案，停止 B 方案。</div>' +
      '<div style="display:flex;gap:8px;align-items:center;margin-top:10px"><button class="actBtn" id="abAdoptA">采纳推广 A 方案（投入 ¥15,000）</button><span id="abMsg" style="font-size:12px;color:#7BC98F;font-weight:800"></span></div>';
    $('#abAdoptA').addEventListener('click', () => {
      if (GAME_CASH < 15000) { $('#abMsg').style.color = '#FF9D9D'; $('#abMsg').textContent = '⚠ 可用现金不足 ¥15,000'; return; }
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money) GAME.mut.money.spend(15000, '推广 A 方案（满60减15）');
      if (typeof SIM !== 'undefined') SIM._mktBoostUntil = Math.max(SIM._mktBoostUntil || 0, gDay + 14);
      if (typeof CAMPS !== 'undefined') CAMPS.unshift(['满60减15全网推广', '预算 ¥15,000 · 全部门店 · 14 天', '投放中 · 客流加成生效', 10]);
      $('#abMsg').style.color = '#7BC98F'; $('#abMsg').textContent = '✔ 已扣款并全网推广 A 方案，未来 14 天客流提升！';
    });
    return;
  }
  if (mod.sp === 'forecast') {
    el.innerHTML = '<h4>人力资源预测系统</h4><div style="display:flex;gap:10px;align-items:center;font-size:13px;font-weight:700;color:var(--mut)">计划新开门店 <input id="fcN" type="number" value="20" min="1" max="200" style="width:76px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#fff;padding:6px 8px;font:inherit"> 家</div><div id="fcOut" style="margin-top:10px"></div>';
    const calc = () => { const n = Math.max(1, +$('#fcN').value || 0); const rows = [['店长', n, '1 人/店'], ['区域经理', Math.ceil(n / 8), '1 人 / 8 店'], ['厨师长', n, '1 人/店'], ['厨师', n * 3, '3 人/店'], ['服务员', n * 7, '7 人/店'], ['收银', n, '1 人/店'], ['储备培训周期', '约 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月', '分批入职']]; $('#fcOut').innerHTML = rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[2] + '</span><b>' + (typeof r[1] === 'number' ? r[1] + ' 人' : r[1]) + '</b></div>').join('') + '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:8px">当前储备：店长 9 人（缺口 ' + Math.max(0, n - 9) + '）· 建议提前 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月启动招聘与培训。</div>'; };
    $('#fcN').addEventListener('input', calc); calc();
    return;
  }
  if (mod.sp === 'monitor') {
    const fixed = !!el.dataset.itFixed;
    const backed = el.dataset.itBackupDay == gDay;
    el.innerHTML = '<h4>7×24 运行监控</h4>' + [['核心业务系统（收银/点单）', '正常 · 可用性 99.95%', ''], ['门店网络（' + (typeof GAME_STORES !== 'undefined' ? GAME_STORES : 68) + ' 店）', '全部在线', ''], ['数据库与备份', backed ? '刚刚完成异地双活备份' : '正常 · 今日备份待执行', backed ? '' : 'mid'], ['云资源（23 台）', '利用率 61%', ''], ['安全监控', '本月拦截异常登录 14 次', 'mid'], ['故障工单', fixed ? '已远程修复 · 打印机恢复在线' : '行无疆·天河城店打印机离线 · 待处理', fixed ? '' : 'mid']].map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] ? ' style="color:#F5C86B"' : ' style="color:#7BC98F"') + '>' + r[1] + '</b></div>').join('') +
      '<div style="display:flex;gap:8px;margin-top:10px"><button class="actBtn" id="itFixBtn"' + (fixed ? ' disabled' : '') + '>' + (fixed ? '设备已恢复' : '远程修复故障设备') + '</button><button class="actBtn blue" id="itBakBtn">立即容灾备份</button><span id="itMsg" style="font-size:12px;color:#7BC98F;font-weight:800;align-self:center"></span></div>';
    $('#itFixBtn').addEventListener('click', () => { el.dataset.itFixed = '1'; if (typeof SIM !== 'undefined' && SIM.log) SIM.log('运维', '信息技术中心远程修复天河城店收银打印机故障'); renderMod(el, d, mod); $('#itMsg').textContent = '✔ 故障工单已闭环'; });
    $('#itBakBtn').addEventListener('click', () => { el.dataset.itBackupDay = String(gDay); if (typeof SIM !== 'undefined' && SIM.log) SIM.log('运维', '信息技术中心完成全库异地容灾备份'); renderMod(el, d, mod); $('#itMsg').textContent = '✔ 异地双份备份完成'; });
    return;
  }
  if (mod.sp === 'veto') {
    el.innerHTML = '<h4>独立否决权 · 重大食品安全隐患</h4><div class="revCard" style="margin:8px 0;border-color:rgba(255,107,107,.5)"><div class="rh"><span>行无疆·北京1店 · 后厨卫生评分 58 分（红线 70）</span><span class="pill warn">重大隐患</span></div><div class="rc">巡检发现：生熟混放、留样缺失 2 天、冷藏温度超标 3 次。质量安全中心可不经运营审批，直接触发停业整顿。</div><div style="margin-top:9px" id="vtZone"><button class="actBtn red" id="vtBtn">触发停业整顿</button></div></div><div style="font-size:12px;color:var(--mut);font-weight:700">本年度已行使否决权 1 次（行无疆·白云店冷库故障停业 1 天），复查通过后恢复营业。</div>';
    $('#vtBtn').addEventListener('click', () => { const bj = (BIZ.storesX || []).find(s => s.name.indexOf('北京1店') >= 0); if (bj) bj.status = '停业整顿'; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '北京1店食品安全停业整改', dept: '质量安全中心', owner: '孙丽', due: gDay + 2, pr: 0 }); if (window.CITYREAL && CITYREAL.refreshPins) CITYREAL.refreshPins(); $('#vtZone').innerHTML = '<span style="color:#FF9D9D;font-weight:900;font-size:13px">⛔ 已停业整顿 · 门店已停止接单并下发整改任务</span>'; });
    return;
  }
  if (mod.sp === 'sim') {
    el.innerHTML = '<h4>经营情景模拟 · 拖动参数推演 1 / 3 / 5 年</h4>' +
      [['年新开门店', 'simOpen', 24, 4, 60, ' 家'], ['租金年涨幅', 'simRent', 4, 0, 10, '%'], ['人工年涨幅', 'simLabor', 6, 0, 12, '%'], ['原料年涨幅', 'simMat', 3, -5, 15, '%']].map(r => '<div style="display:flex;gap:12px;align-items:center;margin-top:10px;font-size:12.5px;font-weight:700;color:var(--mut)"><span style="width:96px">' + r[0] + '</span><input type="range" id="' + r[1] + '" min="' + r[3] + '" max="' + r[4] + '" value="' + r[2] + '" style="flex:1;accent-color:#E8890C"><b style="color:#fff;width:56px;text-align:right" id="' + r[1] + 'V">' + r[2] + r[5] + '</b></div>').join('') +
      '<div id="simOut" style="margin-top:14px"></div>';
    const calc = () => {
      const o = +$('#simOpen').value, rent = +$('#simRent').value / 100, lab = +$('#simLabor').value / 100, mat = +$('#simMat').value / 100;
      ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach((id, i) => { $('#' + id + 'V').textContent = $('#' + id).value + [' 家', '%', '%', '%'][i]; });
      const yrs = [1, 3, 5].map(y => { const stores = 68 + o * y; const revPer = 286.4 * 12 / 68 * Math.pow(1 - rent * .35 - lab * .3 - mat * .3, y); const profit = stores * revPer * (13.2 / 286.4) * Math.pow(1 - (rent + lab + mat) * .12, y); /* 新利润率（RUN-5 定案）：净利润 13.2 / 营收 286.4（万元），约 4.6%，不再用旧 9.8% */ return [y, stores, Math.round(profit)]; });
      $('#simOut').innerHTML = yrs.map(r => '<div class="kvR"><span>' + r[0] + ' 年后 · 门店 ' + r[1] + ' 家</span><span style="flex:1;margin:0 14px"><span class="bar2" style="display:block"><i style="width:' + Math.min(100, r[2] / 30) + '%"></i></span></span><b>年利润 ¥' + r[2].toLocaleString() + ' 万</b></div>').join('') + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">按当前趋势推算的结果，仅供参考。</div>';
    };
    ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach(id => $('#' + id).addEventListener('input', calc)); calc();
    return;
  }
  if (mod.sp === 'tickets') {
    el.innerHTML = '<h4>客诉工单队列（今日）</h4>' + [['#CS-2214 · 行无疆·天河城店', '外卖洒漏 · 已致歉并补发', '普通', true], ['#CS-2211 · 行无疆·北京1店', '出餐等待 40 分钟 · 要求赔偿', '重大', false], ['#CS-2209 · 行无疆·广州2店', '会员积分未到账', '普通', false], ['#CS-2205 · 行无疆·白云店', '建议增加儿童餐椅', '建议', true]].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span>' + (r[2] === '重大' ? '<span class="pill warn">重大客诉</span>' : '<span class="pill">' + r[2] + '</span>') + '<span style="margin-left:auto" id="tkSt' + i + '">' + (r[3] ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已闭环</span>' : '<button class="actBtn" data-tk="' + i + '">处理闭环</button>') + '</span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-tk]').forEach(b => b.addEventListener('click', () => {
      const idx = +b.dataset.tk;
      const stNames = ['天河城店', '北京1店', '广州2店', '白云店'];
      const st = (BIZ.storesX || []).find(s => s.name.indexOf(stNames[idx]) >= 0);
      if (st) st.rating = Math.min(5, +(Number(st.rating || 4.2) + 0.1).toFixed(1));
      if (typeof SIM !== 'undefined' && SIM.log) SIM.log('客服', '客户服务中心闭环工单 #' + idx + '，门店口碑回升');
      $('#tkSt' + idx).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已闭环 · 口碑与满意度回升</span>';
    }));
    return;
  }
  el.innerHTML = '<h4>' + mod.t + '</h4>';
}

function secSupply(B, tab) {
  setTabs(['库存监控', '采购订单', '价格行情', '供应商'], tab);
  $('#sheetSub').textContent = '中央厨房 + 城市仓';
  if (tab === '采购订单') {
    B.innerHTML = '<div class="miniCard glass"><h4>采购订单</h4><table class="pl"><tr><th>单号</th><th>供应商</th><th>品类</th><th class="r">金额</th><th>状态</th><th></th></tr>' +
      BIZ.pos.map((p, i) => '<tr><td>' + p[0] + '</td><td>' + p[1] + '</td><td>' + p[2] + '</td><td class="r">' + fmt(p[3]) + '</td><td><span class="pill' + (p[4] === '待审批' ? ' mid' : '') + '" id="poSt' + i + '">' + p[4] + '</span></td><td class="r">' + (p[4] === '待审批' ? '<button class="actBtn" data-po="' + i + '">批准</button>' : '') + '</td></tr>').join('') + '</table><div id="poMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
    B.querySelectorAll('[data-po]').forEach(b => b.addEventListener('click', () => {
      const i = +b.dataset.po, po = BIZ.pos[i];
      po[4] = '已发货';
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money) GAME.mut.money.spend(po[3], '采购付款：' + po[0]);
      if (typeof SIM !== 'undefined' && SIM.schedule) SIM.schedule({ day: gDay + 1, min: 9 * 60, kind: 'delivery', payload: { poNo: po[0] }, label: '采购到货：' + po[0] });
      $('#poSt' + i).textContent = '已发货（明日到货）'; $('#poSt' + i).className = 'pill'; b.remove();
      $('#poMsg').textContent = '✔ 订单 ' + po[0] + ' 已付款发货，预计明日 09:00 自动入库。';
    }));
    return;
  }
  if (tab === '价格行情') {
    B.innerHTML = '<div class="miniCard glass"><h4>主要食材价格 · 近 30 天（元/斤）</h4><div id="chPrice" style="height:380px"></div></div>';
    const days = window.MOCK.days || Array.from({ length: 30 }, (_, i) => (i + 1) + '日');
    const gen = (base, drift, amp, seed) => days.map((_, i) => +(base + drift * i / 29 + Math.sin(i * .7 + seed) * amp).toFixed(2));
    mountChart('#chPrice', { tooltip: { trigger: 'axis' }, legend: { textStyle: { color: '#A9BCD2' } }, grid: { left: 44, right: 14, top: 32, bottom: 24 }, xAxis: { type: 'category', data: days, ...AXD }, yAxis: { type: 'value', ...AXD, scale: true }, series: [{ name: '五花肉', type: 'line', smooth: true, data: gen(17.5, 1.1, .3, 1), itemStyle: { color: '#FF9D5C' } }, { name: '鸡蛋', type: 'line', smooth: true, data: gen(5.05, -.16, .12, 4), itemStyle: { color: '#F5C86B' } }, { name: '大豆油', type: 'line', smooth: true, data: gen(9.7, .12, .08, 7), itemStyle: { color: '#53B7F5' } }, { name: '高筋面粉', type: 'line', smooth: true, data: gen(3.4, 0, .05, 9), itemStyle: { color: '#7BC98F' } }] }); return;
  }
  if (tab === '供应商') {
    B.innerHTML = '<div class="miniCard glass"><h4>合作供应商（26 家 · 节选）</h4><div id="supTbl"></div></div>';
    mountTable('#supTbl', {
      listName: '供应商名单', data: [{ n: '白云肉联食品', c: '肉类', p: 102, t: '99%', s: '主力' }, { n: '江南果菜批发', c: '蔬菜', p: 98, t: '97%', s: '主力' }, { n: '珠江水产', c: '水产', p: 105, t: '96%', s: '合作' }, { n: '南方面粉集团', c: '粮油', p: 100, t: '99%', s: '主力' }, { n: '粤香调味', c: '调味', p: 97, t: '98%', s: '合作' }, { n: '大旺冻品', c: '冻品', p: 101, t: '95%', s: '备选' }],
      layout: 'fitColumns', height: 300,
      columns: [{ title: '供应商', field: 'n', widthGrow: 1.6 }, { title: '品类', field: 'c' }, { title: '价格指数', field: 'p', hozAlign: 'center', formatter: c => '<span style="color:' + (c.getValue() > 103 ? '#FF9D9D' : '#EAF2FB') + '">' + c.getValue() + '</span>' }, { title: '准时率', field: 't', hozAlign: 'center' }, { title: '状态', field: 's', hozAlign: 'center', formatter: c => '<span class="pill' + (c.getValue() === '备选' ? ' mid' : '') + '">' + c.getValue() + '</span>' }],
    });
    return;
  }
  B.innerHTML = '<div class="alertStrip"><span class="alertChip">🔴 青菜可供 1.5 天 · 今晚必须补货</span><span class="alertChip warn">🟡 面粉 3.2 天 · 鸡精调味包 3.8 天</span><span class="alertChip info">🔵 冷链在途 7 车 · 准时率 98.2%</span></div>' +
    '<div class="miniCard glass"><h4>中央仓库存监控</h4><table class="pl"><tr><th>品名</th><th class="r">库存</th><th class="r">日均耗用</th><th class="r">可供天数</th><th>在售菜占用</th><th>状态</th><th></th></tr>' +
    BIZ.inv.map((r, i) => '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td><td class="r">' + r[2] + '</td><td class="r" style="color:' + (r[3] < 2 ? '#FF9D9D' : r[3] < 4 ? '#F5C86B' : '#7BC98F') + ';font-weight:900">' + r[3].toFixed(1) + ' 天</td><td>' + (function () { var _u = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.dishStockUse === 'function') ? GAME.sel.dishStockUse(r[0]) : null; return _u ? (_u.dishes.map(function (x) { return x.name + '在用'; }).join('、') + ' · 还够 ' + (typeof _u.daysLeft === 'number' ? _u.daysLeft.toFixed(1) : _u.daysLeft) + ' 天') : '—'; })() + '</td><td><span class="pill' + (r[4] === '告急' ? ' warn' : r[4] === '偏低' ? ' mid' : '') + '" id="invSt' + i + '">' + r[4] + '</span></td><td class="r">' + (r[4] !== '正常' ? '<button class="actBtn" data-inv="' + i + '">一键补货</button>' : '') + (r[4] === '告急' ? ' <button class="actBtn red" data-urg="' + i + '">加急采购</button>' : '') + '</td></tr>').join('') + '</table><div id="invMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
  B.querySelectorAll('[data-inv]').forEach(b => b.addEventListener('click', () => {
    const i = +b.dataset.inv, row = BIZ.inv[i];
    const poNo = 'PO-' + gDay + '-' + (100 + i);
    const cat = /肉|猪/.test(row[0]) ? '肉类' : /菜/.test(row[0]) ? '蔬菜' : /虾|鱼/.test(row[0]) ? '水产' : /面|油|米/.test(row[0]) ? '粮油' : '调味';
    BIZ.pos.unshift([poNo, '直供中央仓补货', cat, 6800, '已发货']);
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money) GAME.mut.money.spend(6800, '一键补货：' + row[0]);
    if (typeof SIM !== 'undefined' && SIM.schedule) SIM.schedule({ day: gDay + 1, min: 8 * 60, kind: 'delivery', payload: { poNo }, label: '补货到货：' + row[0] });
    row[4] = '补货在途';
    $('#invSt' + i).textContent = '补货在途'; $('#invSt' + i).className = 'pill'; b.remove();
    $('#invMsg').textContent = '✔ 已下单补货「' + row[0] + '」（' + poNo + '，¥6,800），预计明日 08:00 送达入库。';
    if (typeof refreshTodos === 'function') refreshTodos();
  }));
  B.querySelectorAll('[data-urg]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.urg; if (typeof GAME !== 'undefined' && GAME.mut.dishes && typeof GAME.mut.dishes.urgentBuy === 'function') GAME.mut.dishes.urgentBuy(BIZ.inv[i][0], BIZ.inv[i][2]); const m = $('#invMsg'); if (m) m.textContent = '✔ 已加急采购「' + BIZ.inv[i][0] + '」，加急货今天就送到中央仓。'; }));
}

function secMarket(B, tab) {
  setTabs(['进行中活动', '会员 CRM', '口碑评价', '竞品情报'], tab);
  $('#sheetSub').textContent = '品牌与增长 · 本月营销预算 ¥60,000';
  if (tab === '会员 CRM') {
    B.innerHTML = '<div class="kpiRow">' + [['会员总数', '124,380<small> 人</small>', '▲ 本月 +3,214'], ['储值余额', '¥386<small> 万</small>', '锁定未来消费'], ['复购率（30 天）', '41<small> %</small>', '▲ +2.3pt'], ['会员客单价', '¥86', '非会员 ¥61']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
      '<div class="miniCard glass"><h4>会员等级体系</h4><table class="pl"><tr><th>等级</th><th class="r">人数</th><th class="r">占比</th><th class="r">客单价</th><th>核心权益</th></tr>' + [['普通会员', '86,240', '69.3%', '¥64', '积分兑换 · 生日券'], ['银卡会员', '24,860', '20.0%', '¥82', '9.5 折 · 免排队通道'], ['金卡会员', '10,420', '8.4%', '¥108', '9 折 · 新品优先尝'], ['黑金会员', '2,860', '2.3%', '¥156', '8.8 折 · 专属客服 · 包间预留']].map(r => '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td><td class="r">' + r[2] + '</td><td class="r">' + r[3] + '</td><td>' + r[4] + '</td></tr>').join('') + '</table></div>';
    return;
  }
  if (tab === '口碑评价') {
    var _custOn = (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY);
    B.innerHTML = (_custOn ? CUST.matrixHTML() : '') +
      BIZ.reviews.map((r, i) => '<div class="revCard glass"><div class="rh"><span class="stars">' + '★'.repeat(r[1]) + '☆'.repeat(5 - r[1]) + '</span><span>' + r[0] + '</span><span style="color:var(--mut);font-weight:600">' + r[3] + '</span>' + (r[1] <= 2 ? '<span class="pill warn">差评 · 需处理</span>' : '') + '<span style="margin-left:auto">' + (r[4] ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已回复</span>' : '<button class="actBtn" data-rev="' + i + '">回复并跟进</button>') + '</span></div><div class="rc">' + r[2] + '</div></div>').join('') +
      (_custOn ? CUST.complaintsHTML() : '') +
      '<div id="revMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800"></div>';
    if (_custOn) CUST.bindComplaints(B);
    B.querySelectorAll('[data-rev]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.rev, rv = BIZ.reviews[i]; rv[4] = true; if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) XTASK.unshift({ name: '差评回访整改：' + rv[0], dept: '客户服务中心', owner: '客服主管', due: gDay + 2, pr: 0 }); renderSection('market', '口碑评价'); $('#revMsg').textContent = '✔ 已回复该评价并生成整改回访任务，客服将在 24 小时内跟进。'; }));
    return;
  }
  if (tab === '竞品情报') {
    if (typeof rivalIntelHTML === 'function') { B.innerHTML = rivalIntelHTML(); return; }
    B.innerHTML = '<div class="campGrid">' + BIZ.rivals.map(r => '<div class="camp glass"><div class="ct2">🆚 ' + r[0] + '</div><div class="cm">' + r[1] + '<br>' + r[2] + '</div><div style="margin-top:8px"><span class="pill ' + (r[3] === '高' ? 'warn' : r[3] === '中' ? 'mid' : '') + '">威胁等级 · ' + r[3] + '</span></div></div>').join('') + '</div><div class="miniCard glass" style="margin-top:12px"><h4>应对建议（运营中心）</h4><div class="kvR"><span>粤陈记新店开业</span><b>行无疆·天河城店推「老客回馈周」· 预算 ¥8,000</b></div><div class="kvR"><span>味先生价格战</span><b>不跟降价 · 强化出品与翻台效率</b></div><div class="kvR"><span>老广记快餐线</span><b>关注午市客群重叠 · 观察 2 周</b></div></div>';
    return;
  }
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>➕ 新建营销活动</h4><div class="formGrid"><div><label>活动类型</label><select id="ncType"><option>抖音团购</option><option>会员储值</option><option>新品上市</option><option>外卖冲榜</option><option>企业团餐</option></select></div><div><label>预算（元）</label><input id="ncBudget" type="number" value="20000"></div><div><label>参与范围</label><select id="ncScope"><option>全部门店</option><option>广州门店</option><option>单店（行无疆·天河城店）</option></select></div><div><label>周期</label><select id="ncDays"><option>7 天</option><option>14 天</option><option>30 天</option></select></div></div>' +
    '<div style="display:flex;gap:18px;align-items:center;font-size:12.5px;font-weight:700;color:var(--mut)"><span>预估曝光 <b style="color:#fff" id="ncExp">42 万</b></span><span>预估到店 <b style="color:#fff" id="ncVisit">3,800 人</b></span><span>预估 ROI <b style="color:#7BC98F" id="ncRoi">3.4×</b></span><button class="actBtn" id="ncGo" style="margin-left:auto">发布活动</button></div><div id="ncMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div>' +
    '<div class="campGrid">' + CAMPS.map(c => '<div class="camp glass"><div class="ct2">' + c[0] + '</div><div class="cm">' + c[1] + '<br>' + c[2] + '</div><div style="font-size:10.8px;color:var(--mut);font-weight:700;margin-top:8px">投放进度 ' + c[3] + '%</div><div class="bar2"><i style="width:' + c[3] + '%"></i></div></div>').join('') + '</div>';
  const upd = () => { const bud = Math.max(0, +$('#ncBudget').value || 0); $('#ncExp').textContent = Math.round(bud * 21 / 10000 * 10) / 10 + ' 万'; $('#ncVisit').textContent = Math.round(bud * .19).toLocaleString() + ' 人'; $('#ncRoi').textContent = (2.6 + Math.min(1.6, bud / 30000)).toFixed(1) + '×'; };
  ['ncType', 'ncBudget', 'ncScope', 'ncDays'].forEach(id => $('#' + id).addEventListener('input', upd)); upd();
  $('#ncGo').addEventListener('click', () => {
    const bud = Math.max(0, +$('#ncBudget').value || 0), days = parseInt($('#ncDays').value, 10) || 7;
    if (bud > GAME_CASH) { $('#ncMsg').style.color = '#FF9D9D'; $('#ncMsg').textContent = '⚠ 可用现金不足，无法投放 ' + fmt(bud) + '。'; return; }
    if (bud > 0 && typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money) GAME.mut.money.spend(bud, '营销活动：' + $('#ncType').value);
    if (typeof SIM !== 'undefined') SIM._mktBoostUntil = Math.max(SIM._mktBoostUntil || 0, gDay + days);
    CAMPS.unshift([$('#ncType').value + ' · 新活动', '预算 ' + fmt(bud) + ' · ' + $('#ncScope').value + ' · ' + days + ' 天', '投放中 · 客流加成生效', 5]);
    renderSection('market', '进行中活动');
    $('#ncMsg').style.color = '#7BC98F';
    $('#ncMsg').textContent = '✔ 活动已扣款并上线，未来 ' + days + ' 天门店客流将获得提升。';
  });
}

function secDevelop(B, tab) {
  setTabs(['全国版图', '选址评估', '开店管线'], tab);
  $('#sheetSub').textContent = '扩张战略 · 客流 / 租金 / 竞品 / 回本';
  if (tab === '选址评估') {
    B.innerHTML = '<div class="miniCard glass"><h4>候选铺位评估（广州 · 本期 5 个）</h4><table class="pl"><tr><th>候选点</th><th>商圈</th><th class="r">面积</th><th class="r">月租</th><th class="r">日客流</th><th class="r">竞品</th><th class="r">综合评分</th><th class="r">预计回本</th><th></th></tr>' +
      BIZ.sites.map((s, i) => '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td class="r">' + s[2] + '</td><td class="r">' + s[3] + '</td><td class="r">' + s[4] + '</td><td class="r">' + s[5] + ' 家</td><td class="r"><b style="color:' + (s[6] >= 85 ? '#7BC98F' : s[6] >= 78 ? '#F5C86B' : '#FF9D9D') + '">' + s[6] + '</b></td><td class="r">' + s[7] + '</td><td class="r"><span id="siteSt' + i + '"><button class="actBtn" data-site="' + i + '">立项</button></span></td></tr>').join('') + '</table><div id="siteMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
    B.querySelectorAll('[data-site]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.site; $('#siteSt' + i).innerHTML = '<span class="pill">已立项</span>'; $('#siteMsg').textContent = '✔ 「' + BIZ.sites[i][0] + '」已立项，进入商务签约阶段，可在「开店管线」跟踪。'; }));
    return;
  }
  if (tab === '开店管线') { renderPipelineTab(B); return; }
  const owned = { '广东省': '#E8890C', '上海市': '#E8890C', '北京市': '#E8890C', '浙江省': '#E8890C', '四川省': '#53B7F5', '江苏省': '#3E6EA5', '湖北省': '#3E6EA5' };
  const buildCnPaths = () => (window.CHINA || []).map(p => '<path d="' + p.d + '" fill="' + (owned[p.name] || '#152A44') + '" fill-opacity="' + (owned[p.name] ? .88 : 1) + '"><title>' + p.name + '</title></path>').join('');
  const paths = buildCnPaths();
  B.innerHTML = '<div class="grid2" style="grid-template-columns:1.25fr 1fr"><div class="miniCard glass"><h4>全国布局版图</h4><svg id="cnMap" viewBox="0 0 560 470">' + paths + '</svg><div style="display:flex;gap:16px;font-size:11px;color:var(--mut);font-weight:700;margin-top:6px"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#E8890C;margin-right:4px"></i>已布局</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#53B7F5;margin-right:4px"></i>扩张中</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#3E6EA5;margin-right:4px"></i>候选</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#152A44;margin-right:4px"></i>未开发</span></div></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>城市布局</h4>' + [['广州', GAME_GZ_STORES + ' 家 · 总部所在', '¥' + (253.7 + (GAME_GZ_STORES - 8) * 18).toFixed(1) + ' 万/月'], ['上海', '6 家', '¥231.0 万/月'], ['北京', '5 家', '¥198.4 万/月'], ['深圳', '3 家 · 扩张中', '¥96.2 万/月'], ['佛山', '候选 · 评估中', '—']].map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[1] + '</span><b>' + r[2] + '</b></div>').join('') + '</div>' +
    '<div class="miniCard glass"><h4>扩张管线</h4><div class="kvR"><span>行无疆·科学城新店</span><b>选址已立项</b></div><div class="kvR"><span>行无疆·杭州湖滨店</span><b>装修 82%</b></div><div class="kvR"><span>成都太古里</span><b>商务谈判中</b></div><div class="kvR"><span>全国版图</span><b>覆盖 5 省 · ' + GAME_STORES + ' 家</b></div></div></div></div>';
  if (!window.CHINA) ensureChina().then(() => { const svg = $('#cnMap'); if (svg) svg.innerHTML = buildCnPaths(); }).catch(() => {});
}

function secSettings(B) {
  setTabs([], '');
  $('#sheetSub').textContent = '';
  B.innerHTML = '<div class="miniCard glass" style="max-width:640px"><h4>系统设置</h4>' +
    '<div class="setRow"><span>☁️ 云存档自动同步</span><span class="sd" id="cloudSetSub">换台设备也能接着经营</span><span class="tgl" id="cloudTgl"></span></div>' +
    '<div id="cloudBox"></div>' +
    '<div id="slotBox"><div class="setSub" style="font-size:12px;color:var(--mut);font-weight:700;margin:10px 0 4px">三个存档位，想留个分支进度时用</div><div id="slotList"></div></div>' +
    [['d3', '🏙', '3D 立体建筑', '地图性能影响：中'], ['wx', '🌦', '天气与昼夜效果', '跟随游戏时间'], ['bgm', '🎵', '背景音乐', '环境音效'], ['events', '🔔', '城市事件推送', '异常与机会实时提醒']].map(r => '<div class="setRow"><span>' + r[1] + ' ' + r[2] + '</span><span class="sd">' + r[3] + '</span><span class="tgl' + (window.__TWIN_PREFS[r[0]] ? ' on' : '') + '" data-pref="' + r[0] + '"></span></div>').join('') +
    '<div class="kvR" style="margin-top:8px"><span>游戏版本</span><b>v2.19</b></div><div class="kvR" style="margin-top:8px"><span>保存进度</span><span><button class="actBtn" id="btnSaveSettings">保存进度</button> <span id="saveInfo" style="color:var(--mut);font-size:12px"></span></span></div></div>';
  B.querySelectorAll('.tgl[data-pref]').forEach(t => t.addEventListener('click', () => {
    const k = t.dataset.pref;
    const on = t.classList.toggle('on');
    window.__TWIN_PREFS[k] = on;
    if (k === 'd3' && window.CITYREAL && typeof CITYREAL.toggleLayer === 'function') {
      const cur = CITYREAL.layers ? CITYREAL.layers().d3 : !on;
      if (cur !== on) CITYREAL.toggleLayer('d3');
      const mb = $('#mapTools button[data-ml="d3"]'); if (mb) mb.classList.toggle('on', on);
    } else if (k === 'wx' && window.CITYREAL) {
      if (!on) CITYREAL.setWx(0);
    }
    toastMsg((k === 'd3' ? '3D 建筑' : k === 'wx' ? '天气效果' : k === 'events' ? '城市事件推送' : '背景音乐') + (on ? '已开启' : '已关闭'));
  }));
  if (typeof twinCloudWireSettings === 'function') twinCloudWireSettings(B);
  if (typeof renderSlotBox === 'function') renderSlotBox();
  var _sb = document.getElementById('btnSaveSettings');
  if (_sb) _sb.addEventListener('click', function () { var r = twinSaveManual(); var el = document.getElementById('saveInfo'); if (el && r.ok) el.textContent = '已保存：' + fmtDate(r.day) + ' · ' + r.savedAt; });
}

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
    '<div class="miniCard glass"><h4>收入与消费（月）</h4><div class="kvR"><span>月薪</span><b>' + fmt(e.salary) + '</b></div><div class="kvR"><span>个人存款</span><b>' + fmt(e.deposit) + '</b></div><div class="kvR"><span>房租 / 房贷</span><b>' + fmt(spend.rent) + '</b></div><div class="kvR"><span>生活开销</span><b>' + fmt(spend.living) + '</b></div><div class="kvR"><span>交通及其他</span><b>' + fmt(spend.transport + spend.other) + '</b></div><div class="kvR"><span>月结余</span><b style="color:' + (e.salary - spend.rent - spend.living - spend.transport - spend.other >= 0 ? '#7BC98F' : '#FF9D9D') + '">' + fmt(e.salary - spend.rent - spend.living - spend.transport - spend.other) + '</b></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">每月 1 日发薪、扣消费后入账；存款为负会推高压力、拉低满意度。</div></div>' +
    '</div><div>' +
    '<div class="miniCard glass"><h4>情绪 · 压力 · 精力 · 满意度</h4>' + meter('情绪', e.mood, 'green') + meter('工作满意度', e.satisfaction, 'blue') + meter('身体精力', e.energy, '') + meter('工作压力', e.stress, 'red') + meter('离职意愿', intent, 'red') + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">长期加班会耗尽精力、推高压力；压力超过 75 会拉低满意度，离职意愿超过 75% 就可能真的提出离职。</div></div>' +
    '<div class="miniCard glass"><h4>家庭与生活状态</h4><div class="kvR"><span>家庭</span><b>' + e.family + '</b></div><div class="kvR"><span>工作负荷</span><b>' + e.workload + '%</b></div><div class="kvR"><span>职业声誉</span><b>' + e.reputation + ' 分</b></div><div class="kvR"><span>技能</span><b>' + e.skills.join('、') + '</b></div></div>' +
    '<div class="miniCard glass"><h4>人际关系</h4>' + (e.rels.length ? e.rels.map(r => { const o = EMP.find(x => x.id === r.id); return '<div class="kvR"><span>' + (o ? o.name : '—') + ' · ' + r.type + '</span><b style="color:' + (r.score >= 70 ? '#7BC98F' : r.score >= 50 ? '#F5C86B' : '#FF9D9D') + '">' + r.score + ' 分</b></div>'; }).join('') : '<div style="font-size:12.5px;color:var(--mut)">暂无关系记录。</div>') + '</div>' +
    '<div class="miniCard glass"><h4>记忆 · 重要经历与历史决策</h4>' + (e.memory.length ? e.memory.map(m => '<div class="kvR"><span>' + fmtDate(m.day) + '</span><b>' + m.text + '</b></div>').join('') : '<div style="font-size:12.5px;color:var(--mut)">尚无记录。员工的重大决策、晋升、培训与冲突都会留在这里，影响他以后的判断。</div>') + '</div>' +
    '</div></div>';
  $('#bkRoster').addEventListener('click', () => renderSection('hr', '员工档案'));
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

function renderProjDetail(B) {
  const p = findProj(curProjId);
  if (!p) { crossProj(B); return; }
  seedProj();
  if (typeof APPR !== 'undefined' && APPR) p.changes.forEach(c => { if (c.apprId) { const ap = APPR.find(x => x.id === c.apprId); if (ap) { if (ap.status === '已驳回') c.status = '已驳回'; else if (['已付款', '已执行'].includes(ap.status)) c.status = '已批准'; } } });
  const pr = projPr(p), spent = projSpent(p);
  const tabs = ['任务与甘特', '费用管理', '变更管理', '验收与结项'];
  let body = '';
  if (projTab === 0) {
    body = '<div class="miniCard glass" style="margin-bottom:12px"><h4>任务拆分 · ' + p.tasks.length + ' 个任务 · 整体进度 ' + pr + '%</h4><table class="pl"><tr><th>任务</th><th>负责部门</th><th>负责人</th><th class="r">计划</th><th class="r">进度</th><th>状态</th><th></th></tr>' +
      p.tasks.map((t, i) => '<tr><td>' + t.name + '</td><td>' + t.dept + '</td><td>' + t.owner + '</td><td class="r">' + fmtDateShort(t.start) + '–' + fmtDateShort(t.end) + '</td><td class="r"><span style="display:inline-block;width:60px"><span class="bar2"><i style="width:' + t.pr + '%"></i></span></span> ' + t.pr + '%</td><td>' + taskStatus(t) + '</td><td>' + (p.live ? '' : t.pr < 100 ? '<button class="actBtn" data-tp="' + i + '">推进 +25%</button><button class="actBtn" data-td="' + i + '" style="margin-left:5px">完成</button>' : '') + '</td></tr>').join('') + '</table></div>' +
      '<div class="miniCard glass"><h4>甘特图 · ' + fmtDateShort(p.start) + ' → ' + fmtDateShort(p.due) + '</h4>' + ganttHTML(p) + '</div>';
  } else if (projTab === 1) {
    body = kvCard('费用总览', [['项目预算', fmt(p.budget)], ['已花费用', fmt(spent)], ['剩余预算', fmt(p.budget - spent)], ['预算执行率', Math.round(spent / p.budget * 100) + '%']]) +
      (spent > p.budget ? '<div style="font-size:12.5px;color:#FF9D9D;font-weight:800;margin-bottom:10px">⚠ 已超预算 ' + fmt(spent - p.budget) + '，请发起变更申请追加预算。</div>' : '') +
      '<div class="miniCard glass" style="margin-bottom:12px"><h4>新增费用</h4><div class="formGrid"><div><label>费用事项</label><input id="exName" placeholder="如：首批原料采购"></div><div><label>金额（¥）</label><input id="exAmt" type="number" value="20000" min="0"></div><div><label>经办部门</label><select id="exDept">' + DEPTS.map(d => '<option>' + d.name + '</option>').join('') + '</select></div><div><label>&nbsp;</label><button class="actBtn" id="exAdd">记账</button></div></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">≥¥50,000 的费用自动生成付款申请进入审批中心，审批通过并执行付款后才计入已花费用；小额费用直接记账并扣现金。</div></div>' +
      plCard('费用明细', [{ t: '事项' }, { t: '经办部门' }, { t: '金额', r: 1 }, { t: '日期' }, { t: '状态' }], p.expenses.length ? p.expenses.map(e => [e.name, e.dept, fmt(e.amount), fmtDate(e.day), e.status === '已付款' ? '<span style="color:#7BC98F">已付款</span>' : '<span class="pill mid">待审批付款</span>']) : [['—', '—', '—', '—', '暂无费用记录']]);
  } else if (projTab === 2) {
    body = '<div class="miniCard glass" style="margin-bottom:12px"><h4>发起变更</h4><div class="formGrid"><div><label>变更内容</label><input id="chTitle" placeholder="如：追加装修预算"></div><div><label>变更类型</label><select id="chKind"><option>预算</option><option>时间</option><option>范围</option></select></div><div><label>追加金额（¥，仅预算）</label><input id="chAmt" type="number" value="50000" min="0"></div><div><label>延期天数（仅时间）</label><input id="chDays" type="number" value="5" min="0"></div><div><label>变更原因</label><input id="chWhy" placeholder="如：材料涨价"></div><div><label>&nbsp;</label><button class="actBtn" id="chAdd">提交变更</button></div></div><div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">预算变更 ≥¥50,000 进入审批中心走预算申请流程，批准并执行后自动生效；小额变更由项目负责人直接审批。</div></div>' +
      plCard('变更记录', [{ t: '变更' }, { t: '类型' }, { t: '影响' }, { t: '原因' }, { t: '状态' }, { t: '' }], p.changes.length ? p.changes.map(c => [c.title, c.kind, c.kind === '预算' ? '+' + fmt(c.amount) : c.kind === '时间' ? '+' + c.days + ' 天' : '范围调整', c.reason, c.status === '已批准' ? '<span class="pill">已批准</span>' : c.status === '已驳回' ? '<span class="pill warn">已驳回</span>' : '<span class="pill mid">待审批</span>', c.status === '待审批' && !c.apprId ? '<button class="actBtn" data-chok="' + c.id + '">批准</button><button class="actBtn red" data-chno="' + c.id + '" style="margin-left:5px">驳回</button>' : c.apprId ? '<button class="actBtn" data-chgo="' + c.apprId + '">查看审批</button>' : '']) : [['—', '—', '—', '—', '暂无变更记录', '']]);
  } else {
    const done = p.tasks.filter(t => t.pr >= 100).length;
    const allDone = done === p.tasks.length;
    const over = Math.max(0, gDay - p.due);
    body = kvCard('验收条件', [['任务完成', done + ' / ' + p.tasks.length], ['预算执行率', Math.round(spent / p.budget * 100) + '%'], ['计划周期', (p.due - p.start) + ' 天'], ['实际用时', (gDay - p.start) + ' 天' + (over ? ' · 延期 ' + over + ' 天' : ' · 按期')]]) +
      (allDone && p.status === '进行中' ? '<button class="actBtn" id="accBtn" style="margin-bottom:12px">验收通过</button>' : p.status === '已验收' ? '<div style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-bottom:10px">✔ 已验收通过 · 可生成结项报告并归档。</div>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:800;margin-bottom:10px">任务全部完成后方可验收（当前 ' + done + '/' + p.tasks.length + '）。</div>') +
      '<div class="miniCard glass"><h4>结项报告</h4>' + (p.status === '已验收' || p.status === '已结项' ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.9">项目「' + p.name + '」于' + fmtDate(p.start) + '立项，' + fmtDate(gDay) + '验收，实际用时 ' + (gDay - p.start) + ' 天（计划 ' + (p.due - p.start) + ' 天' + (over ? '，延期 ' + over + ' 天' : '，按期完成') + '）。预算 ' + fmt(p.budget) + '，实际花费 ' + fmt(spent) + '，执行率 ' + Math.round(spent / p.budget * 100) + '%。任务 ' + done + '/' + p.tasks.length + ' 全部完成，变更 ' + p.changes.length + ' 次。结论：项目目标达成，' + (spent > p.budget ? '费用超支需复盘' : '费用控制良好') + '。</div><textarea id="sumTx" placeholder="补充经验教训…" style="width:100%;min-height:56px;margin-top:8px">' + (p.summary || '') + '</textarea><div style="display:flex;gap:8px;margin-top:8px"><button class="actBtn" id="sumSave">保存总结</button>' + (p.status === '已验收' ? '<button class="actBtn" id="closeBtn">归档结项</button>' : '<span class="pill">已结项</span>') + '</div>' : '<div style="font-size:12.5px;color:var(--mut);font-weight:700">验收通过后自动生成结项报告。</div>') + '</div>';
  }
  B.innerHTML = '<button class="actBtn blue" id="bkProj" style="margin-bottom:10px">← 返回项目列表</button>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:16px;align-items:center;flex-wrap:wrap"><div style="font-size:15.5px;font-weight:900;color:#FFF3D6">' + p.name + '</div><span class="pill' + (p.status === '进行中' ? ' mid' : '') + '">' + p.status + '</span><div style="font-size:12px;color:var(--mut);font-weight:700">' + p.type + ' · ' + p.dept + ' · 负责人 ' + p.pm + ' · 成员 ' + p.members.join('、') + '</div><div style="margin-left:auto;font-size:12px;color:var(--mut);font-weight:700">预算 ' + fmt(p.budget) + ' · 已花 ' + fmt(spent) + ' · 进度 ' + pr + '%</div></div><div class="bar2" style="margin-top:8px"><i style="width:' + pr + '%"></i></div></div>' +
    '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' + tabs.map((t, i) => '<button class="actBtn' + (i === projTab ? '' : ' blue') + '" data-ptab="' + i + '">' + t + '</button>').join('') + '</div><div id="projBody">' + body + '</div>';
  $('#bkProj').addEventListener('click', () => { curProjId = null; crossProj(B); });
  B.querySelectorAll('[data-ptab]').forEach(b => b.addEventListener('click', () => { projTab = +b.dataset.ptab; renderProjDetail(B); }));
  if (projTab === 0 && !p.live) {
    B.querySelectorAll('[data-tp]').forEach(b => b.addEventListener('click', () => { const t = p.tasks[+b.dataset.tp]; t.pr = Math.min(100, t.pr + 25); renderProjDetail(B); }));
    B.querySelectorAll('[data-td]').forEach(b => b.addEventListener('click', () => { const t = p.tasks[+b.dataset.td]; t.pr = 100; toastMsg('✔ 任务「' + t.name + '」已完成。'); renderProjDetail(B); }));
  }
  if (projTab === 1 && !p.live) {
    $('#exAdd').addEventListener('click', () => {
      const nm = $('#exName').value.trim(), amt = +$('#exAmt').value || 0;
      if (!nm || !amt) { toastMsg('请填写费用事项与金额。'); return; }
      const ex = { id: Date.now(), name: nm, dept: $('#exDept').value, amount: amt, day: gDay, status: '已付款' };
      if (amt >= 50000) {
        ex.status = '待审批付款';
        const ap = newAppr('付款申请', p.dept, p.pm, amt, '项目费用：' + nm, '项目「' + p.name + '」费用');
        ap.projectId = p.id; ap.expenseId = ex.id;
        toastMsg('费用 ≥¥50,000 已生成付款申请 ' + ap.no + '，审批通过并执行付款后计入已花费用。');
      } else {
        if (!GAME.mut.money.spend(amt, '项目费用：' + nm)) { toastMsg('现金不足，无法记账。'); return; }
      }
      p.expenses.unshift(ex);
      renderProjDetail(B);
    });
  }
  if (projTab === 2 && !p.live) {
    $('#chAdd').addEventListener('click', () => {
      const title = $('#chTitle').value.trim(), kind = $('#chKind').value, amt = +$('#chAmt').value || 0, days = +$('#chDays').value || 0;
      if (!title) { toastMsg('请填写变更内容。'); return; }
      const ch = { id: Date.now(), title, kind, amount: amt, days, reason: $('#chWhy').value.trim() || '—', status: '待审批', apprId: null };
      if (kind === '预算' && amt >= 50000) {
        const ap = newAppr('预算申请', p.dept, p.pm, amt, '项目变更：' + title, '项目「' + p.name + '」变更：' + ch.reason);
        ap.projectId = p.id; ap.changeId = ch.id; ch.apprId = ap.id;
        toastMsg('预算变更 ≥¥50,000 已生成预算申请 ' + ap.no + '，审批通过并执行后自动生效。');
      }
      p.changes.unshift(ch);
      renderProjDetail(B);
    });
    B.querySelectorAll('[data-chok]').forEach(b => b.addEventListener('click', () => { const ch = p.changes.find(c => c.id === +b.dataset.chok); if (!ch) return; ch.status = '已批准'; if (ch.kind === '预算') p.budget += ch.amount; if (ch.kind === '时间') p.due += ch.days; toastMsg('✔ 变更已批准并生效。'); renderProjDetail(B); }));
    B.querySelectorAll('[data-chno]').forEach(b => b.addEventListener('click', () => { const ch = p.changes.find(c => c.id === +b.dataset.chno); if (!ch) return; ch.status = '已驳回'; renderProjDetail(B); }));
    B.querySelectorAll('[data-chgo]').forEach(b => b.addEventListener('click', () => { renderSection('hq', '审批中心'); }));
  }
  if (projTab === 3 && !p.live) {
    const ab = $('#accBtn'); if (ab) ab.addEventListener('click', () => { p.status = '已验收'; p.history = p.history || []; toastMsg('✔ 项目「' + p.name + '」验收通过。'); renderProjDetail(B); });
    const sb = $('#sumSave'); if (sb) sb.addEventListener('click', () => { p.summary = $('#sumTx').value.trim(); toastMsg('✔ 结项总结已保存。'); });
    const cb = $('#closeBtn'); if (cb) cb.addEventListener('click', () => { p.status = '已结项'; toastMsg('✔ 项目「' + p.name + '」已归档结项。'); renderProjDetail(B); });
  }
}
