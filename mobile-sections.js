/* ============================================================================
 * mobile-sections.js · 手机端复用的 twin 页签与壳逻辑（机械提取，勿手改）
 * 来源：ui-framework/prototype/twin.html（同一目录），由 build-mobile.py 生成。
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
function toastMsg(msg) { let el = $('#sheetToast'); if (!el) { el = document.createElement('div'); el.id = 'sheetToast'; document.body.appendChild(el); } el.textContent = msg; el.classList.add('on'); clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('on'), 2600); }

/* ---- clock + bottom live numbers（twin） ---- */
/* ---- clock state ---- */
let lastSync = 0; /* gDay/gMin/speed 已迁入 GAME.state.time（store.js 代理，见本文件顶部） */
const WK = ['周日', '周一', '周二', '周三', '周四', '周五', '周六'];
function phaseOf(h) { return h < 5 ? '深夜' : h < 8 ? '清晨' : h < 11.5 ? '上午' : h < 13.5 ? '午市' : h < 17 ? '下午' : h < 21 ? '傍晚' : '夜市'; }
function renderClock() {
  const hh = String(Math.floor(gMin / 60)).padStart(2, '0'), mm = String(Math.floor(gMin % 60)).padStart(2, '0');
  $('#ckDay').textContent = fmtDate(gDay); $('#ckTime').textContent = hh + ':' + mm;
  $('#ckWk').textContent = WK[gameWeekday(gDay)];
  const ph = phaseOf(gMin / 60);
  $('#ckWxIc').textContent = ph === '傍晚' ? '🌆' : ph === '夜市' || ph === '深夜' ? '🌙' : '☀️';
  $('#ckWx').textContent = '晴 26°C · ' + ph;
}
setInterval(() => {
  if (typeof SIM !== 'undefined') { SIM.speed = speed; SIM.tick(0.5 * speed); } /* 时钟 + 客流 + 日/小时边界 + 事件 + 部门协同全由引擎推进 */
  renderClock();
  const now = performance.now();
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
  setD($('#bkRev'), SIM.lastSettle ? '昨日结算 ' + fmt(SIM.lastSettle.rev) + ' · 利润 ' + fmt(SIM.lastSettle.profit) : '实时累计 · 广州 8 家');
  setD(ordEl, '实时累计 · 广州 8 家');
  setD(flowEl, '实时累计 · 广州 8 家');
}
setInterval(() => { if (speed <= 0) return; refreshBottom(); if (typeof refreshCityPanel === 'function') refreshCityPanel(); if (curSection === 'delivery' && typeof renderSection === 'function') renderSection('delivery', curTab || '今日订单'); if (typeof DeliveryMap !== 'undefined') DeliveryMap.refresh(); }, 2000);

/* ---- left rail NAV（twin） ---- */
/* ---- left rail ---- */
const NAV = [
  ['map', 'map', '城市地图', '全局运营'], ['stores', 'store', '门店管理', ''], ['analysis', 'chart', '经营分析', ''],
  ['hq', 'building', '总部管理', ''], ['supply', 'truck', '供应链', ''], ['delivery', 'truck', '配送', ''], ['hr', 'users', '人才管理', ''],
  ['market', 'mega', '营销活动', ''], ['develop', 'compass', '城市发展', ''], ['settings', 'gear', '系统设置', ''],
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
/* ---- districts + trade areas ---- */
const TRADES = {
  '天河商圈': { flow: '12.8 万/日', spend: '¥128/人', grade: 'S 级', comp: '激烈 · 214 家餐饮', hot: true },
  '北京路商圈': { flow: '11.2 万/日', spend: '¥86/人', grade: 'A 级', comp: '激烈 · 186 家餐饮', hot: true },
  '江南西商圈': { flow: '6.4 万/日', spend: '¥72/人', grade: 'A 级', comp: '中等 · 92 家餐饮', hot: false },
  '白云商圈': { flow: '5.1 万/日', spend: '¥64/人', grade: 'B 级', comp: '中等 · 77 家餐饮', hot: false },
  '科学城商圈': { flow: '3.1 万/日', spend: '¥95/人', grade: 'B 级', comp: '宽松 · 28 家餐饮', hot: false },
  '广州全市': { flow: '186 万/日', spend: '¥92/人', grade: '—', comp: '8 家直营门店运营中', hot: false },
};
const DISTS = [
  ['全市', [113.30, 23.175], 11.4, '广州全市'], ['天河区', [113.325, 23.135], 13.2, '天河商圈'],
  ['越秀区', [113.267, 23.128], 13.4, '北京路商圈'], ['海珠区', [113.317, 23.095], 13.0, '江南西商圈'],
  ['白云区', [113.273, 23.285], 12.4, '白云商圈'], ['更多 ▾', [113.30, 23.175], 10.8, '广州全市'],
];
const dWrap = $('#districts');
function setTrade(name) {
  /* 切城后商圈卡片已隐藏：非广州城市时点选区按钮也不应再弹出广州数据。 */
  if (typeof DeliveryMap !== 'undefined' && DeliveryMap && typeof DeliveryMap.city === 'function' && DeliveryMap.city() !== '广州') return;
  const t = TRADES[name]; if (!t) return;
  $('#tcName').textContent = name; $('#tcFlow').textContent = t.flow; $('#tcSpend').textContent = t.spend;
  $('#tcGrade').textContent = t.grade; const c = $('#tcComp'); c.textContent = t.comp; c.className = t.hot ? 'hot' : '';
  $('#tradeCard').style.display = 'block';
}
DISTS.forEach(([n, c, z, trade], i) => {
  const b = document.createElement('button'); b.textContent = n; if (i === 0) b.classList.add('on');
  b.addEventListener('click', () => {
    dWrap.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b));
    if (window.CITYREAL) CITYREAL.flyTo(c[0], c[1], z, 52);
    setTrade(trade);
  });
  dWrap.appendChild(b);
});
$('#tradeX').addEventListener('click', () => $('#tradeCard').style.display = 'none');
$('#oppBtn').addEventListener('click', e => { e.stopPropagation(); if (window.CITYREAL) CITYREAL.flyTo(113.443, 23.172, 13.4, 52); setTrade('科学城商圈'); });

/* ---- ranking + sparklines（twin） ---- */
/* ---- ranking ---- */
const top3 = [...window.MOCK.stores].sort((a, b) => b.revenue - a.revenue).slice(0, 3);
const crowns = [['♛', '#F5C86B'], ['♛', '#C9D4E0'], ['♛', '#D89A6A']];
$('#rankList').innerHTML = top3.map((s, i) => '<div class="rankRow"><span class="rk" style="color:' + crowns[i][1] + '">' + crowns[i][0] + '</span><span class="rn">' + s.name.replace(/（.*?）/, '') + '</span><span class="rv2">' + fmt(s.revenue) + '</span><span class="rd2">▲ ' + (12.6 - i * 2.3).toFixed(1) + '%</span></div>').join('');
/* ---- sparklines + heatmap ---- */
document.querySelectorAll('.spark').forEach(cv => {
  const x = cv.getContext('2d'); const w = cv.width = 240, h = cv.height = 40; const seed = +cv.dataset.seed;
  x.strokeStyle = '#F5A83D'; x.lineWidth = 2.4; x.beginPath();
  for (let i = 0; i <= 24; i++) { const px = i * (w / 24), py = h - 6 - (Math.sin(i * .55 + seed) * .5 + .5) * (h - 14) - i * .35; i ? x.lineTo(px, py) : x.moveTo(px, py); }
  x.stroke();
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
function pushEvent() {
  const e = EV_TPL[Math.random() * EV_TPL.length | 0]();
  EVENTS.unshift(e); evUnread++; renderEvents();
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
$('#btnStep').addEventListener('click', () => { if (typeof SIM !== 'undefined') { const _sp = SIM.speed; if (SIM.speed === 0) SIM.speed = 1; SIM.tick(1440); SIM.speed = _sp; } else { gDay++; gMin = 7 * 60; } renderClock(); if (window.CITYREAL) CITYREAL.syncClock(gDay, gMin / 60); });
$('#btnSave').addEventListener('click', () => twinSaveManual());
$('#btnSettings').addEventListener('click', () => openSheet('settings', '系统设置'));

/* ---- BIZ seed + wireBIZ（twin，与 mobile 旧种子同值） ---- */
/* ---- professional management suite ---- */
const MGR = ['王建国', '李秀英', '张伟', '陈小芳', '刘志强', '周敏', '吴海涛', '郑丽娟'];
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

/* ---- sheet vars + setTabs/openSheet/renderSection（twin） ---- */
let sheetTable = null, sheetCharts = [], curSection = null, curTab = '', curStore = null;
const AXD = { axisLine: { lineStyle: { color: 'rgba(255,255,255,.22)' } }, axisLabel: { color: '#8FA6BE' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.07)' } } };
function cleanupBody() { if (sheetTable) { sheetTable.destroy(); sheetTable = null; } sheetCharts.forEach(c => c.dispose()); sheetCharts = []; }
function closeSheet() { $('#sheetWrap').classList.remove('on'); cleanupBody(); }
$('#sheetX').addEventListener('click', closeSheet);
$('#sheetExport').addEventListener('click', () => {
  if (sheetTable) { sheetTable.download('csv', $('#sheetTitle').textContent + '.csv'); toastMsg('已导出 ' + $('#sheetTitle').textContent + '.csv'); }
  else toastMsg('当前视图没有表格可导出');
});
$('#sheetWrap').addEventListener('click', e => { if (e.target.id === 'sheetWrap') closeSheet(); });
document.addEventListener('keydown', e => { if (e.key === 'Escape') { closeSheet(); $('#evPanel').classList.remove('on'); } });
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
  if (k === 'settings') return secSettings(B);
}

/* ---- sections only in twin（sandbox 里没有或已过时） ---- */
let CAMPS = [['抖音团购 · 双人餐', '投放 ¥18,000 · 核销 3,214 单', 'ROI <b>3.8×</b> · 带动营收 ¥24.6 万', 72], ['会员日 · 每月 8 号', '会员 12.4 万人 · 复购率 41%', '客单价 <b>+16%</b>', 45], ['新品上市 · 秋季菜单', '6 道新品 · 试卖 14 天', '好评率 <b>94%</b> · 毛利 63%', 58], ['小红书探店合作', '12 位本地达人 · 曝光 86 万', '到店转化 <b>+9.2%</b>', 33], ['企业团餐拓展', '签约 7 家写字楼客户', '月增收 <b>¥11.8 万</b>', 26], ['外卖平台冲榜', '天河商圈类目第 3', '单量 <b>+22%</b> · 评分 4.8', 81]];

function secStores(B, tab, arg) {
  setTabs(['门店总览', '单店详情'], tab);
  $('#sheetSub').textContent = '直营门店全生命周期管理';
  if (tab === '单店详情') return storeDetail(B, arg || curStore || BIZ.storesX[0]);
  curStore = null;
  B.innerHTML = '<div class="toolRow"><input id="stQ" placeholder="搜索门店名称…" style="width:190px"><select id="stCity"><option value="">全部城市</option><option>广州</option><option>上海</option><option>北京</option><option>深圳</option><option>佛山</option></select><select id="stStatus"><option value="">全部状态</option><option>营业中</option><option>装修中</option><option>筹备中</option></select><span class="cnt" id="stCount"></span></div><div class="alertStrip"><span class="alertChip">🔴 行无疆·北京1店评分 3.6 · 差评预警</span><span class="alertChip warn">🟡 行无疆·广州1店健康证 3 人待续期</span><span class="alertChip warn">🟡 行无疆·杭州1店消防年检临近</span><span class="alertChip info">🔵 行无疆·杭州湖滨店装修 82% · 预计 6 天后试营业</span></div>' +
    '<div class="kpiRow">' + [['营业门店', '7<small> / 8 家</small>', '1 家装修中'], ['平均评分', '4.3<small> 分</small>', '▲ +0.1'], ['平均健康度', '88.6<small> 分</small>', '2 家低于 85'], ['本月总营收', '¥286.4<small> 万</small>', '▲ +12.6%']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div><div id="storeTbl"></div>';
  sheetTable = new Tabulator('#storeTbl', {
    data: BIZ.storesX, layout: 'fitColumns', height: 408,
    columns: [
      { title: '门店', field: 'name', widthGrow: 1.3 }, { title: '店长', field: 'mgr', width: 76 },
      { title: '城市 · 商圈', formatter: c => c.getRow().getData().city + ' · ' + c.getRow().getData().zone, widthGrow: 1.4 },
      { title: '今日营收', field: 'revenue', hozAlign: 'right', formatter: c => '<b>' + fmt(c.getValue()) + '</b>' },
      { title: '净利润', field: 'profit', hozAlign: 'right', formatter: c => '<span style="color:' + (c.getValue() < 0 ? '#FF9D9D' : '#7BC98F') + '">' + fmt(c.getValue()) + '</span>' },
      { title: '面积', field: 'area', hozAlign: 'right', width: 76, formatter: c => c.getValue() + '㎡' },
      { title: '开业', field: 'open', hozAlign: 'center', width: 96 },
      { title: '评分', field: 'rating', hozAlign: 'center', formatter: c => '<span style="color:' + (c.getValue() < 4 ? '#FF9D9D' : '#F5C86B') + '">' + c.getValue() + '</span>' },
      { title: '健康度', field: 'health', hozAlign: 'center', formatter: c => healthPill(c.getValue()) },
      { title: '证照', field: 'cert', widthGrow: 1.5, formatter: c => c.getValue() === '齐全' ? '<span style="color:#7BC98F">齐全</span>' : '<span style="color:#FF9D9D">' + c.getValue() + '</span>' },
      { title: '操作', width: 84, hozAlign: 'center', formatter: () => '<button class="actBtn">详情 →</button>' },
    ],
  });
  const applyStoreFilter = () => {
    const q = $('#stQ').value.trim(), city = $('#stCity').value, st = $('#stStatus').value;
    sheetTable.setFilter(d => (!q || d.name.includes(q)) && (!city || d.city === city) && (!st || d.status === st));
    $('#stCount').textContent = '共 ' + BIZ.storesX.filter(d => (!q || d.name.includes(q)) && (!city || d.city === city) && (!st || d.status === st)).length + ' 家门店';
  };
  ['stQ', 'stCity', 'stStatus'].forEach(id => $('#' + id).addEventListener('input', applyStoreFilter));
  applyStoreFilter();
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
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:22px;align-items:center;flex-wrap:wrap"><div><div style="font-size:17px;font-weight:900;color:#FFF3D6">' + s.name + '</div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:3px">店长 ' + s.mgr + ' · ' + s.city + ' ' + s.zone + ' · ' + s.area + '㎡ / ' + s.seats + ' 座 · 开业 ' + s.open + ' · 租约 ' + s.lease + '</div></div>' +
    '<div style="margin-left:auto;display:flex;gap:8px"><button class="actBtn blue" data-a="巡店任务已派发给运营督导">派巡店</button><button class="actBtn" data-a="调价方案已生成：招牌菜 +¥2 · 午市套餐 -¥3，待店长确认">调价</button><button class="actBtn" data-a="装修评估已立项，预算 ¥86,000 待审批">装修升级</button><button class="actBtn red" data-a="已生成经营诊断报告并发送店长">经营诊断</button></div></div>' +
    '<div id="sdMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>' +
    '<div class="grid2"><div class="miniCard glass"><h4>近 14 天营收</h4><div id="chStore" style="height:218px"></div><div class="kvR"><span>今日营收 / 净利润</span><b>' + fmt(s.revenue) + ' / ' + fmt(s.profit) + '</b></div><div class="kvR"><span>健康度 / 评分</span><b>' + s.health + ' 分 · ' + s.rating + ' 分</b></div></div>' +
    '<div class="miniCard glass"><h4>菜单 TOP5（本店）</h4><table class="pl"><tr><th>菜品</th><th class="r">日均销量</th><th class="r">售价</th></tr>' + BIZ.menuTop.map(m => '<tr><td>' + m[0] + '</td><td class="r">' + m[1] + ' 份</td><td class="r">' + m[2] + '</td></tr>').join('') + '</table>' +
    '<h4 style="margin-top:13px">最新评价</h4>' + BIZ.reviews.filter(r => r[0].slice(0, 3) === s.name.slice(0, 3)).concat(BIZ.reviews.slice(0, 1)).slice(0, 2).map(r => '<div style="font-size:12.3px;line-height:1.6;color:#DCE9F7;font-weight:600;padding:5px 0;border-bottom:1px dashed rgba(255,255,255,.08)"><span class="stars">' + '★'.repeat(r[1]) + '☆'.repeat(5 - r[1]) + '</span> ' + r[2] + '</div>').join('') + '</div></div>';
  B.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { $('#sdMsg').textContent = '✔ ' + b.dataset.a; }));
  const c = echarts.init($('#chStore')); c.setOption({ tooltip: { trigger: 'axis' }, grid: { left: 46, right: 12, top: 18, bottom: 22 }, xAxis: { type: 'category', data: days, ...AXD }, yAxis: { type: 'value', ...AXD }, series: [{ type: 'bar', data: sdata, itemStyle: { color: '#E8890C', borderRadius: [4, 4, 0, 0] } }] });
  sheetCharts = [c];
  /* 本店配送工作台（sandbox/delivery-center.js）：订单、骑手、出餐延迟、投诉、成本、范围申请 */
  B.insertAdjacentHTML('beforeend', '<div id="sdDeliv" style="margin-top:12px"></div>');
  if (typeof delivStoreBench === 'function') delivStoreBench($('#sdDeliv'), s);
}

function secAnalysis(B, tab) {
  setTabs(['损益总览', '单店对比', '成本中心', '城市市场'], tab);
  $('#sheetSub').textContent = '财务口径 · 本月（' + fmtDate(gDay) + '）';
  if (tab === '单店对比') {
    B.innerHTML = '<div class="miniCard glass"><h4>各门店月营收（柱）与利润率（线）</h4><div id="chCmp" style="height:400px"></div></div>';
    const ss = BIZ.storesX;
    const c = echarts.init($('#chCmp')); c.setOption({ tooltip: { trigger: 'axis' }, legend: { textStyle: { color: '#A9BCD2' } }, grid: { left: 56, right: 52, top: 34, bottom: 54 }, xAxis: { type: 'category', data: ss.map(s => s.name.replace(/（.*?）/, '').slice(0, 8)), axisLabel: { color: '#8FA6BE', rotate: 24 }, axisLine: AXD.axisLine }, yAxis: [{ type: 'value', name: '营收', ...AXD }, { type: 'value', name: '利润率%', ...AXD, splitLine: { show: false } }], series: [{ name: '月营收', type: 'bar', data: ss.map(s => s.revenue * 30), itemStyle: { color: '#E8890C', borderRadius: [5, 5, 0, 0] } }, { name: '利润率', type: 'line', yAxisIndex: 1, data: ss.map(s => +(s.profit / s.revenue * 100).toFixed(1)), itemStyle: { color: '#53B7F5' }, lineStyle: { width: 2.4 } }] });
    sheetCharts = [c]; return;
  }
  if (tab === '成本中心') {
    const costs = [['食材成本', 94.5, 33.0, '+1.8%', 'mid'], ['人力成本', 68.7, 24.0, '+0.9%', ''], ['租金物业', 37.2, 13.0, '持平', ''], ['水电燃气', 25.8, 9.0, '-1.2%', ''], ['营销推广', 17.2, 6.0, '+12.4%', 'warn'], ['平台佣金', 14.3, 5.0, '+3.1%', 'mid'], ['折旧摊销', 8.6, 3.0, '持平', ''], ['税费其他', 6.9, 2.4, '+0.4%', '']];
    B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比与同比</h4>' + costs.map(c => '<div class="staffBar"><span class="sn" style="width:96px">' + c[0] + '</span><span class="bar2"><i style="width:' + (c[2] * 2.6) + '%"></i></span><span style="width:118px;text-align:right;color:#EAF2FB">¥' + c[1] + ' 万 · ' + c[2].toFixed(1) + '%</span><span style="width:64px;text-align:right" class="' + (c[3].startsWith('+') && c[4] ? 'up' : '') + '">' + c[3] + '</span><span style="width:74px;text-align:right"><span class="pill ' + c[4] + '">' + (c[4] === 'warn' ? '需关注' : c[4] === 'mid' ? '观察' : '健康') + '</span></span></div>').join('') +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">营销推广同比 +12.4% 主要来自抖音团购投放，ROI 3.8× 仍在健康区间；食材占比 33% 接近 34% 红线，猪肉涨价是主因。</div></div>';
    return;
  }
  if (tab === '城市市场') return cityMarketTab(B);
  const pl = [['营业收入', 286.4, 100, '+12.6%'], ['食材成本', -94.5, 33.0, '+14.8%'], ['人力成本', -68.7, 24.0, '+11.2%'], ['租金物业', -37.2, 13.0, '+2.1%'], ['水电燃气', -25.8, 9.0, '+8.4%'], ['营销推广', -17.2, 6.0, '+31.0%'], ['平台佣金', -14.3, 5.0, '+15.6%'], ['折旧摊销', -8.6, 3.0, '+1.0%'], ['税费及其他', -6.9, 2.4, '+4.2%']];
  B.innerHTML = '<div class="kpiRow">' + [['本月营收', '¥286.4<small> 万</small>', '▲ +12.6%'], ['本月净利润', '¥28.1<small> 万</small>', '▲ +9.4%'], ['净利润率', '9.8<small> %</small>', '行业均值 8.1%'], ['现金余额', '¥265,700', '可支撑 2.3 个月']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
    '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><table class="pl"><tr><th>项目</th><th class="r">金额</th><th class="r">占营收</th><th class="r">环比</th></tr>' +
    pl.map(r => '<tr><td>' + r[0] + '</td><td class="r" style="color:' + (r[1] < 0 ? '#FF9D9D' : '#7BC98F') + '">' + (r[1] > 0 ? '+' : '') + r[1].toFixed(1) + '</td><td class="r">' + (r[0] === '营业收入' ? '100%' : r[2].toFixed(1) + '%') + '</td><td class="r">' + r[3] + '</td></tr>').join('') +
    '<tr class="tot"><td>净利润</td><td class="r">+28.1</td><td class="r">9.8%</td><td class="r">+9.4%</td></tr></table></div>';
}

function secHQ(B, tab) {
  $('#sheetTitle').textContent = '行无疆总部'; $('#sheetSub').textContent = '14 大中心'; $('#sheetCrumb').textContent = '';
  if (tab === '总部总览') curDept = null;
  if (tab === '组织架构') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return hqOrg(B); }
  if (tab === '审批中心') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return hqApprovals(B); }
  if (tab === '跨部门系统') { curDept = null; setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], tab); return renderCrossHub(B); }
  if (curDept) { setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], ''); return deptWorkbench(B, curDept, 0); }
  setTabs(['总部总览', '组织架构', '审批中心', '跨部门系统'], '总部总览');
  $('#sheetSub').textContent = '14 大中心';
  const totHc = DEPTS.reduce((n, d) => n + d.hc, 0), totBud = DEPTS.reduce((n, d) => n + d.budget, 0);
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>行无疆总部 · Lv.4</h4><div style="display:flex;gap:26px;font-size:12.5px;color:var(--mut);font-weight:700;flex-wrap:wrap"><span>办公评分 <b style="color:#fff">86 分</b></span><span>效率加成 <b style="color:#7BC98F">+14%</b></span><span>总部员工 <b style="color:#fff">' + totHc + ' 人</b></span><span>部门月预算 <b style="color:#fff">¥' + totBud + ' 万</b></span><span>待审批汇总 <b style="color:#F5C86B">' + apprCount() + ' 件</b></span><span style="margin-left:auto">距 Lv.5 还差 1,240 经验</span></div><div class="progWrap"><i style="width:72%"></i></div></div>' +
    '<div id="deptTbl"></div>';
  sheetTable = new Tabulator('#deptTbl', {
    data: DEPTS, layout: 'fitColumns', height: 428,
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
  });
  B.querySelector('#deptTbl').addEventListener('click', e => {
    const rowEl = e.target.closest('.tabulator-row');
    if (!rowEl || !sheetTable) return;
    const rc = sheetTable.getRow(rowEl);
    if (rc) { curDept = rc.getData(); deptWorkbench(B, curDept, 0); }
  });
}

function hqApprovals(B) {
  renderAppr(B);
}

function renderMod(el, d, mod) {
  if (!mod.sp) { el.innerHTML = '<h4>' + mod.t + '</h4>' + mod.rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] === 'warn' ? ' style="color:#FF9D9D"' : r[2] === 'mid' ? ' style="color:#F5C86B"' : '') + '>' + r[1] + '</b></div>').join(''); return; }
  if (mod.sp === 'diag') {
    el.innerHTML = '<h4>门店经营诊断系统 · 自动巡检 · 每日 06:00 全量扫描</h4><table class="pl"><tr><th>门店</th><th>问题类型</th><th>诊断指标</th><th>优先级</th><th>责任人</th><th></th></tr>' + [['行无疆·北京1店', '营业额下滑', '近 7 天营收 -23% · 评分 3.6', '高', '华南区经理 陈志强'], ['行无疆·杭州1店', '原料损耗异常', '肉类损耗率 11.2%（标准 ≤7%）', '高', '华南区经理 陈志强'], ['行无疆·广州1店', '人工成本过高', '人工占比 31%（红线 28%）', '中', '华南区经理 陈志强'], ['行无疆·上海1店', '出餐效率下降', '平均出餐 16 分钟（标准 12）', '中', '华南区经理 陈志强']].map((r, i) => '<tr><td>' + r[0] + '</td><td>' + r[1] + '</td><td>' + r[2] + '</td><td><span class="pill ' + (r[3] === '高' ? 'warn' : 'mid') + '">' + r[3] + '优先级</span></td><td>' + r[4] + '</td><td class="r" id="dgSt' + i + '"><button class="actBtn" data-dg="' + i + '">派单整改</button></td></tr>').join('') + '</table>';
    el.querySelectorAll('[data-dg]').forEach(b => b.addEventListener('click', () => { $('#dgSt' + b.dataset.dg).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已派单 · 督导 48h 内复查</span>'; }));
    return;
  }
  if (mod.sp === 'fraud') {
    el.innerHTML = '<h4>采购舞弊监控 · 价格 / 重复采购 / 关联交易</h4>' + [['价格异常', '大旺冻品冻品虾仁采购价较市场价高 18%，近 3 月累计多付约 ¥21,400', '高'], ['重复采购', 'PO-0831 与 PO-0836 同品类同数量间隔 2 天，疑似重复下单', '中'], ['关联交易疑似', '供应商「粤香调味」注册地址与采购员亲属公司相同，已移交审计风控中心', '高']].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span><span class="pill ' + (r[2] === '高' ? 'warn' : 'mid') + '">' + r[2] + '风险</span><span style="margin-left:auto" id="frSt' + i + '"><button class="actBtn red" data-fr="' + i + '">立案调查</button></span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-fr]').forEach(b => b.addEventListener('click', () => { $('#frSt' + b.dataset.fr).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已立案 · 审计风控中心接手</span>'; }));
    return;
  }
  if (mod.sp === 'abtest') {
    el.innerHTML = '<h4>营销实验 · 午市促销方案对照（华南 vs 华东 · 14 天）</h4>' +
      '<div style="font-size:12.5px;font-weight:700;color:var(--mut);margin:6px 0">A 方案 · 满 60 减 15（华南 32 店）</div><div class="bar2"><i style="width:62%"></i></div><div style="font-size:12px;color:#EAF2FB;font-weight:700;margin-top:4px">营业额 +9.4% · <b style="color:#7BC98F">增量利润 +¥18.6 万</b> · 毛利率 -1.2pt</div>' +
      '<div style="font-size:12.5px;font-weight:700;color:var(--mut);margin:12px 0 6px">B 方案 · 全场 8.8 折（华东 21 店）</div><div class="bar2 blue"><i style="width:48%"></i></div><div style="font-size:12px;color:#EAF2FB;font-weight:700;margin-top:4px">营业额 +13.1% · <b style="color:#FF9D9D">增量利润 +¥9.2 万</b> · 毛利率 -3.8pt</div>' +
      '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin-top:12px">结论：B 方案营业额更高但利润增量只有 A 的一半 → 全国推广 A 方案（满减），B 方案停止扩围。</div>';
    return;
  }
  if (mod.sp === 'forecast') {
    el.innerHTML = '<h4>人力资源预测系统</h4><div style="display:flex;gap:10px;align-items:center;font-size:13px;font-weight:700;color:var(--mut)">计划新开门店 <input id="fcN" type="number" value="20" min="1" max="200" style="width:76px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#fff;padding:6px 8px;font:inherit"> 家</div><div id="fcOut" style="margin-top:10px"></div>';
    const calc = () => { const n = Math.max(1, +$('#fcN').value || 0); const rows = [['店长', n, '1 人/店'], ['区域经理', Math.ceil(n / 8), '1 人 / 8 店'], ['厨师长', n, '1 人/店'], ['厨师', n * 3, '3 人/店'], ['服务员', n * 7, '7 人/店'], ['收银', n, '1 人/店'], ['储备培训周期', '约 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月', '分批入职']]; $('#fcOut').innerHTML = rows.map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[2] + '</span><b>' + (typeof r[1] === 'number' ? r[1] + ' 人' : r[1]) + '</b></div>').join('') + '<div style="font-size:12px;color:#F5C86B;font-weight:800;margin-top:8px">当前储备：店长 9 人（缺口 ' + Math.max(0, n - 9) + '）· 建议提前 ' + Math.max(2, Math.ceil(n / 6)) + ' 个月启动招聘与培训。</div>'; };
    $('#fcN').addEventListener('input', calc); calc();
    return;
  }
  if (mod.sp === 'monitor') {
    el.innerHTML = '<h4>7×24 运行监控</h4>' + [['核心业务系统（收银/点单）', '正常 · 可用性 99.95%', ''], ['门店网络（68 店）', '全部在线', ''], ['数据库与备份', '正常 · 今日备份完成', ''], ['云资源（23 台）', '利用率 61%', ''], ['安全监控', '本月拦截异常登录 14 次', 'mid'], ['故障工单', '行无疆·天河城店打印机离线 · 已派单', 'mid']].map(r => '<div class="kvR"><span>' + r[0] + '</span><b' + (r[2] ? ' style="color:#F5C86B"' : ' style="color:#7BC98F"') + '>' + r[1] + '</b></div>').join('');
    return;
  }
  if (mod.sp === 'veto') {
    el.innerHTML = '<h4>独立否决权 · 重大食品安全隐患</h4><div class="revCard" style="margin:8px 0;border-color:rgba(255,107,107,.5)"><div class="rh"><span>行无疆·北京1店 · 后厨卫生评分 58 分（红线 70）</span><span class="pill warn">重大隐患</span></div><div class="rc">巡检发现：生熟混放、留样缺失 2 天、冷藏温度超标 3 次。质量安全中心可不经运营审批，直接触发停业整顿。</div><div style="margin-top:9px" id="vtZone"><button class="actBtn red" id="vtBtn">触发停业整顿</button></div></div><div style="font-size:12px;color:var(--mut);font-weight:700">本年度已行使否决权 1 次（行无疆·白云店冷库故障停业 1 天），复查通过后恢复营业。</div>';
    $('#vtBtn').addEventListener('click', () => { $('#vtZone').innerHTML = '<span style="color:#FF9D9D;font-weight:900;font-size:13px">⛔ 已停业整顿 · 整改通知已下发店长与区域经理，复查合格后恢复营业（预计 2 天）</span>'; });
    return;
  }
  if (mod.sp === 'sim') {
    el.innerHTML = '<h4>经营情景模拟 · 拖动参数推演 1 / 3 / 5 年</h4>' +
      [['年新开门店', 'simOpen', 24, 4, 60, ' 家'], ['租金年涨幅', 'simRent', 4, 0, 10, '%'], ['人工年涨幅', 'simLabor', 6, 0, 12, '%'], ['原料年涨幅', 'simMat', 3, -5, 15, '%']].map(r => '<div style="display:flex;gap:12px;align-items:center;margin-top:10px;font-size:12.5px;font-weight:700;color:var(--mut)"><span style="width:96px">' + r[0] + '</span><input type="range" id="' + r[1] + '" min="' + r[3] + '" max="' + r[4] + '" value="' + r[2] + '" style="flex:1;accent-color:#E8890C"><b style="color:#fff;width:56px;text-align:right" id="' + r[1] + 'V">' + r[2] + r[5] + '</b></div>').join('') +
      '<div id="simOut" style="margin-top:14px"></div>';
    const calc = () => {
      const o = +$('#simOpen').value, rent = +$('#simRent').value / 100, lab = +$('#simLabor').value / 100, mat = +$('#simMat').value / 100;
      ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach((id, i) => { $('#' + id + 'V').textContent = $('#' + id).value + [' 家', '%', '%', '%'][i]; });
      const yrs = [1, 3, 5].map(y => { const stores = 68 + o * y; const revPer = 286.4 * 12 / 68 * Math.pow(1 - rent * .35 - lab * .3 - mat * .3, y); const profit = stores * revPer * .098 * Math.pow(1 - (rent + lab + mat) * .12, y); return [y, stores, Math.round(profit)]; });
      $('#simOut').innerHTML = yrs.map(r => '<div class="kvR"><span>' + r[0] + ' 年后 · 门店 ' + r[1] + ' 家</span><span style="flex:1;margin:0 14px"><span class="bar2" style="display:block"><i style="width:' + Math.min(100, r[2] / 30) + '%"></i></span></span><b>年利润 ¥' + r[2].toLocaleString() + ' 万</b></div>').join('') + '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">按当前趋势推算的结果，仅供参考。</div>';
    };
    ['simOpen', 'simRent', 'simLabor', 'simMat'].forEach(id => $('#' + id).addEventListener('input', calc)); calc();
    return;
  }
  if (mod.sp === 'tickets') {
    el.innerHTML = '<h4>客诉工单队列（今日）</h4>' + [['#CS-2214 · 行无疆·天河城店', '外卖洒漏 · 已致歉并补发', '普通', true], ['#CS-2211 · 行无疆·北京1店', '出餐等待 40 分钟 · 要求赔偿', '重大', false], ['#CS-2209 · 行无疆·广州2店', '会员积分未到账', '普通', false], ['#CS-2205 · 行无疆·白云店', '建议增加儿童餐椅', '建议', true]].map((r, i) => '<div class="revCard" style="margin:8px 0"><div class="rh"><span>' + r[0] + '</span>' + (r[2] === '重大' ? '<span class="pill warn">重大客诉</span>' : '<span class="pill">' + r[2] + '</span>') + '<span style="margin-left:auto" id="tkSt' + i + '">' + (r[3] ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已闭环</span>' : '<button class="actBtn" data-tk="' + i + '">处理闭环</button>') + '</span></div><div class="rc">' + r[1] + '</div></div>').join('');
    el.querySelectorAll('[data-tk]').forEach(b => b.addEventListener('click', () => { $('#tkSt' + b.dataset.tk).innerHTML = '<span style="color:#7BC98F;font-size:12px;font-weight:800">✔ 已闭环 · 满意度回访已安排</span>'; }));
    return;
  }
  el.innerHTML = '<h4>' + mod.t + '</h4>';
}

function secSupply(B, tab) {
  setTabs(['库存监控', '采购订单', '价格行情', '供应商'], tab);
  $('#sheetSub').textContent = '中央厨房 + 城市仓 · 实时库存口径';
  if (tab === '采购订单') {
    B.innerHTML = '<div class="miniCard glass"><h4>采购订单</h4><table class="pl"><tr><th>单号</th><th>供应商</th><th>品类</th><th class="r">金额</th><th>状态</th><th></th></tr>' +
      BIZ.pos.map((p, i) => '<tr><td>' + p[0] + '</td><td>' + p[1] + '</td><td>' + p[2] + '</td><td class="r">' + fmt(p[3]) + '</td><td><span class="pill' + (p[4] === '待审批' ? ' mid' : '') + '" id="poSt' + i + '">' + p[4] + '</span></td><td class="r">' + (p[4] === '待审批' ? '<button class="actBtn" data-po="' + i + '">批准</button>' : '') + '</td></tr>').join('') + '</table><div id="poMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
    B.querySelectorAll('[data-po]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.po; BIZ.pos[i][4] = '已批准 · 待发货'; $('#poSt' + i).textContent = '已批准 · 待发货'; $('#poSt' + i).className = 'pill'; b.remove(); $('#poMsg').textContent = '✔ 订单 ' + BIZ.pos[i][0] + ' 已批准，供应商将收到发货通知。'; }));
    return;
  }
  if (tab === '价格行情') {
    B.innerHTML = '<div class="miniCard glass"><h4>主要食材价格 · 近 30 天（元/斤）</h4><div id="chPrice" style="height:380px"></div></div>';
    const days = window.MOCK.days || Array.from({ length: 30 }, (_, i) => (i + 1) + '日');
    const gen = (base, drift, amp, seed) => days.map((_, i) => +(base + drift * i / 29 + Math.sin(i * .7 + seed) * amp).toFixed(2));
    const c = echarts.init($('#chPrice')); c.setOption({ tooltip: { trigger: 'axis' }, legend: { textStyle: { color: '#A9BCD2' } }, grid: { left: 44, right: 14, top: 32, bottom: 24 }, xAxis: { type: 'category', data: days, ...AXD }, yAxis: { type: 'value', ...AXD, scale: true }, series: [{ name: '五花肉', type: 'line', smooth: true, data: gen(17.5, 1.1, .3, 1), itemStyle: { color: '#FF9D5C' } }, { name: '鸡蛋', type: 'line', smooth: true, data: gen(5.05, -.16, .12, 4), itemStyle: { color: '#F5C86B' } }, { name: '大豆油', type: 'line', smooth: true, data: gen(9.7, .12, .08, 7), itemStyle: { color: '#53B7F5' } }, { name: '高筋面粉', type: 'line', smooth: true, data: gen(3.4, 0, .05, 9), itemStyle: { color: '#7BC98F' } }] });
    sheetCharts = [c]; return;
  }
  if (tab === '供应商') {
    B.innerHTML = '<div class="miniCard glass"><h4>合作供应商（26 家 · 节选）</h4><div id="supTbl"></div></div>';
    sheetTable = new Tabulator('#supTbl', {
      data: [{ n: '白云肉联食品', c: '肉类', p: 102, t: '99%', s: '主力' }, { n: '江南果菜批发', c: '蔬菜', p: 98, t: '97%', s: '主力' }, { n: '珠江水产', c: '水产', p: 105, t: '96%', s: '合作' }, { n: '南方面粉集团', c: '粮油', p: 100, t: '99%', s: '主力' }, { n: '粤香调味', c: '调味', p: 97, t: '98%', s: '合作' }, { n: '大旺冻品', c: '冻品', p: 101, t: '95%', s: '备选' }],
      layout: 'fitColumns', height: 300,
      columns: [{ title: '供应商', field: 'n', widthGrow: 1.6 }, { title: '品类', field: 'c' }, { title: '价格指数', field: 'p', hozAlign: 'center', formatter: c => '<span style="color:' + (c.getValue() > 103 ? '#FF9D9D' : '#EAF2FB') + '">' + c.getValue() + '</span>' }, { title: '准时率', field: 't', hozAlign: 'center' }, { title: '状态', field: 's', hozAlign: 'center', formatter: c => '<span class="pill' + (c.getValue() === '备选' ? ' mid' : '') + '">' + c.getValue() + '</span>' }],
    });
    return;
  }
  B.innerHTML = '<div class="alertStrip"><span class="alertChip">🔴 青菜可供 1.5 天 · 今晚必须补货</span><span class="alertChip warn">🟡 面粉 3.2 天 · 鸡精调味包 3.8 天</span><span class="alertChip info">🔵 冷链在途 7 车 · 准时率 98.2%</span></div>' +
    '<div class="miniCard glass"><h4>中央仓库存监控</h4><table class="pl"><tr><th>品名</th><th class="r">库存</th><th class="r">日均耗用</th><th class="r">可供天数</th><th>状态</th><th></th></tr>' +
    BIZ.inv.map((r, i) => '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td><td class="r">' + r[2] + '</td><td class="r" style="color:' + (r[3] < 2 ? '#FF9D9D' : r[3] < 4 ? '#F5C86B' : '#7BC98F') + ';font-weight:900">' + r[3].toFixed(1) + ' 天</td><td><span class="pill' + (r[4] === '告急' ? ' warn' : r[4] === '偏低' ? ' mid' : '') + '" id="invSt' + i + '">' + r[4] + '</span></td><td class="r">' + (r[4] !== '正常' ? '<button class="actBtn" data-inv="' + i + '">一键补货</button>' : '') + '</td></tr>').join('') + '</table><div id="invMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
  B.querySelectorAll('[data-inv]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.inv; $('#invSt' + i).textContent = '已下单'; $('#invSt' + i).className = 'pill'; b.remove(); $('#invMsg').textContent = '✔ 已向供应商下单补货「' + BIZ.inv[i][0] + '」，预计明晨送达中央仓。'; }));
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
    B.innerHTML = BIZ.reviews.map((r, i) => '<div class="revCard glass"><div class="rh"><span class="stars">' + '★'.repeat(r[1]) + '☆'.repeat(5 - r[1]) + '</span><span>' + r[0] + '</span><span style="color:var(--mut);font-weight:600">' + r[3] + '</span>' + (r[1] <= 2 ? '<span class="pill warn">差评 · 需处理</span>' : '') + '<span style="margin-left:auto">' + (r[4] ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已回复</span>' : '<button class="actBtn" data-rev="' + i + '">回复并跟进</button>') + '</span></div><div class="rc">' + r[2] + '</div></div>').join('') + '<div id="revMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800"></div>';
    B.querySelectorAll('[data-rev]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.rev; BIZ.reviews[i][4] = true; renderSection('market', '口碑评价'); $('#revMsg').textContent = '✔ 已回复该评价并生成门店整改任务，客服将在 24 小时内回访顾客。'; }));
    return;
  }
  if (tab === '竞品情报') {
    B.innerHTML = '<div class="campGrid">' + BIZ.rivals.map(r => '<div class="camp glass"><div class="ct2">🆚 ' + r[0] + '</div><div class="cm">' + r[1] + '<br>' + r[2] + '</div><div style="margin-top:8px"><span class="pill ' + (r[3] === '高' ? 'warn' : r[3] === '中' ? 'mid' : '') + '">威胁等级 · ' + r[3] + '</span></div></div>').join('') + '</div><div class="miniCard glass" style="margin-top:12px"><h4>应对建议（运营中心）</h4><div class="kvR"><span>粤陈记新店开业</span><b>行无疆·天河城店推「老客回馈周」· 预算 ¥8,000</b></div><div class="kvR"><span>味先生价格战</span><b>不跟降价 · 强化出品与翻台效率</b></div><div class="kvR"><span>老广记快餐线</span><b>关注午市客群重叠 · 观察 2 周</b></div></div>';
    return;
  }
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>➕ 新建营销活动</h4><div class="formGrid"><div><label>活动类型</label><select id="ncType"><option>抖音团购</option><option>会员储值</option><option>新品上市</option><option>外卖冲榜</option><option>企业团餐</option></select></div><div><label>预算（元）</label><input id="ncBudget" type="number" value="20000"></div><div><label>参与范围</label><select id="ncScope"><option>全部门店</option><option>广州门店</option><option>单店（行无疆·天河城店）</option></select></div><div><label>周期</label><select id="ncDays"><option>7 天</option><option>14 天</option><option>30 天</option></select></div></div>' +
    '<div style="display:flex;gap:18px;align-items:center;font-size:12.5px;font-weight:700;color:var(--mut)"><span>预估曝光 <b style="color:#fff" id="ncExp">42 万</b></span><span>预估到店 <b style="color:#fff" id="ncVisit">3,800 人</b></span><span>预估 ROI <b style="color:#7BC98F" id="ncRoi">3.4×</b></span><button class="actBtn" id="ncGo" style="margin-left:auto">发布活动</button></div><div id="ncMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div>' +
    '<div class="campGrid">' + CAMPS.map(c => '<div class="camp glass"><div class="ct2">' + c[0] + '</div><div class="cm">' + c[1] + '<br>' + c[2] + '</div><div style="font-size:10.8px;color:var(--mut);font-weight:700;margin-top:8px">投放进度 ' + c[3] + '%</div><div class="bar2"><i style="width:' + c[3] + '%"></i></div></div>').join('') + '</div>';
  const upd = () => { const bud = Math.max(0, +$('#ncBudget').value || 0); $('#ncExp').textContent = Math.round(bud * 21 / 10000 * 10) / 10 + ' 万'; $('#ncVisit').textContent = Math.round(bud * .19).toLocaleString() + ' 人'; $('#ncRoi').textContent = (2.6 + Math.min(1.6, bud / 30000)).toFixed(1) + '×'; };
  ['ncType', 'ncBudget', 'ncScope', 'ncDays'].forEach(id => $('#' + id).addEventListener('input', upd)); upd();
  $('#ncGo').addEventListener('click', () => { CAMPS.unshift([$('#ncType').value + ' · 新活动', '预算 ' + fmt(+$('#ncBudget').value || 0) + ' · ' + $('#ncScope').value + ' · ' + $('#ncDays').value, '刚刚发布 · 数据积累中', 2]); renderSection('market', '进行中活动'); $('#ncMsg').textContent = '✔ 活动已发布，投放数据将在 1 小时后开始回流。'; });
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
  const paths = (window.CHINA || []).map(p => '<path d="' + p.d + '" fill="' + (owned[p.name] || '#152A44') + '" fill-opacity="' + (owned[p.name] ? .88 : 1) + '"><title>' + p.name + '</title></path>').join('');
  B.innerHTML = '<div class="grid2" style="grid-template-columns:1.25fr 1fr"><div class="miniCard glass"><h4>全国布局版图</h4><svg id="cnMap" viewBox="0 0 560 470">' + paths + '</svg><div style="display:flex;gap:16px;font-size:11px;color:var(--mut);font-weight:700;margin-top:6px"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#E8890C;margin-right:4px"></i>已布局</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#53B7F5;margin-right:4px"></i>扩张中</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#3E6EA5;margin-right:4px"></i>候选</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#152A44;margin-right:4px"></i>未开发</span></div></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>城市布局</h4>' + [['广州', GAME_GZ_STORES + ' 家 · 总部所在', '¥' + (253.7 + (GAME_GZ_STORES - 8) * 18).toFixed(1) + ' 万/月'], ['上海', '6 家', '¥231.0 万/月'], ['北京', '5 家', '¥198.4 万/月'], ['深圳', '3 家 · 扩张中', '¥96.2 万/月'], ['佛山', '候选 · 评估中', '—']].map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[1] + '</span><b>' + r[2] + '</b></div>').join('') + '</div>' +
    '<div class="miniCard glass"><h4>扩张管线</h4><div class="kvR"><span>行无疆·科学城新店</span><b>选址已立项</b></div><div class="kvR"><span>行无疆·杭州湖滨店</span><b>装修 82%</b></div><div class="kvR"><span>成都太古里</span><b>商务谈判中</b></div><div class="kvR"><span>全国版图</span><b>覆盖 5 省 · ' + GAME_STORES + ' 家</b></div></div></div></div>';
}

function secSettings(B) {
  setTabs([], '');
  $('#sheetSub').textContent = '';
  B.innerHTML = '<div class="miniCard glass" style="max-width:640px"><h4>系统设置</h4>' +
    '<div class="setRow"><span>☁️ 云存档自动同步</span><span class="sd" id="cloudSetSub">主存档 · Supabase</span><span class="tgl" id="cloudTgl"></span></div>' +
    '<div id="cloudBox"></div>' +
    [['🏙', '3D 立体建筑', '地图性能影响：中', true], ['🌦', '天气与昼夜效果', '跟随游戏时间', true], ['🎵', '背景音乐', '', false], ['🔔', '城市事件推送', '异常与机会实时提醒', true]].map(r => '<div class="setRow"><span>' + r[0] + ' ' + r[1] + '</span><span class="sd">' + r[2] + '</span><span class="tgl' + (r[3] ? ' on' : '') + '"></span></div>').join('') +
    '<div class="kvR" style="margin-top:8px"><span>游戏版本</span><b>v1.0</b></div><div class="kvR" style="margin-top:8px"><span>保存进度</span><span><button class="actBtn" id="btnSaveSettings">保存进度</button> <span id="saveInfo" style="color:var(--mut);font-size:12px"></span></span></div></div>';
  B.querySelectorAll('.tgl:not(#cloudTgl)').forEach(t => t.addEventListener('click', () => t.classList.toggle('on')));
  /* 云存档开关是真实开关（sandbox/save-cloud.js 接线），其余开关仍是本地展示项 */
  if (typeof twinCloudWireSettings === 'function') twinCloudWireSettings(B);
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
