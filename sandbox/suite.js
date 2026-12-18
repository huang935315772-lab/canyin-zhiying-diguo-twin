/* ================= 已废弃 · 归档快照（勿拼回） =================
 * 本文件已与 twin 脱钩，仅作历史归档快照保留，不要拼回 twin.html，
 * 也不要在此改现行功能；设置页的现行实现不在此文件，以现行拼版模块为准。
 * ============================================================ */
/* ---- professional management suite ---- */
const MGR = ['赵明轩', '何丽娜', '马俊杰', '朱晓燕', '胡文斌', '郭雪梅', '林志鹏', '罗美玲'];
/* 店长-门店对应（定案口径，与店长册/头像清单一致）：按店名落点配 mgr，不靠数组顺序轮配，
 * MOCK 门店顺序变化也不会错位；店名无落点标记时才回退轮配。 */
const MGR_BY_STORE = [['上海1', '赵明轩'], ['北京1', '何丽娜'], ['广州1', '马俊杰'], ['深圳1', '朱晓燕'], ['杭州1', '胡文斌'], ['上海2', '郭雪梅'], ['北京2', '林志鹏'], ['广州2', '罗美玲']];
function mgrForStore(s, i) { const nm = (s && s.name) || ''; for (let k = 0; k < MGR_BY_STORE.length; k++) { if (nm.indexOf(MGR_BY_STORE[k][0]) >= 0) return MGR_BY_STORE[k][1]; } return MGR[i % MGR.length]; }
const BIZ = {
  storesX: window.MOCK.stores.map((s, i) => ({ ...s, mgr: mgrForStore(s, i), area: 180 + (i * 37) % 160, seats: 40 + (i * 13) % 50, open: '20' + (21 + i % 3) + '-0' + (1 + i % 9) + '-15', lease: i === 2 ? '2026-03 到期' : i === 5 ? '2026-06 到期' : '2028 年后', health: [92, 74, 88, 95, 81, 90, 86, 97][i], cert: i === 1 ? '健康证 3 人待续' : i === 4 ? '消防年检临近' : '齐全' })),
  menuTop: [['招牌麻辣烫（大份）', 1280, '¥32'], ['现炒回锅肉饭', 964, '¥28'], ['手工米线（酸辣）', 857, '¥24'], ['炭火烤鱼（小份）', 743, '¥68'], ['时令小炒拼盘', 512, '¥36']],
  emps: [
    ['赵明轩', '店长', '行无疆·上海1店', 12000, 94, '3.2 年', '在职'], ['何丽娜', '店长', '行无疆·北京1店', 11500, 91, '2.8 年', '在职'],
    ['郑海峰', '厨师长', '天河城店', 9800, 92, '4.1 年', '在职'], ['徐春梅', '服务员领班', '北京路店', 5600, 89, '1.6 年', '在职'],
    ['田国强', '厨师', '白云店', 7200, 78, '0.9 年', '试用期'], ['陈玉兰', '收银主管', '江南西店', 6100, 93, '2.2 年', '在职'],
    ['杨志强', '店长储备', '深圳海岸城店', 8500, 87, '1.1 年', '培训中'], ['周美华', '厨师', '天河城店', 6900, 84, '1.9 年', '在职'],
    ['黄子健', '服务员', '科学城店（筹备）', 4800, 81, '0.3 年', '试用期'], ['林小梅', '人事专员', '总部', 7000, 90, '2.5 年', '在职'],
    ['赵天宇', '供应链专员', '总部', 7600, 88, '1.4 年', '在职'], ['孙悦', '市场专员', '总部', 7300, 86, '0.8 年', '在职'],
  ],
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
    ['天河城店', 5, '出餐快，麻辣烫汤底绝了，服务员还主动加汤，会再来！', '大众点评 · 2 小时前', true],
    ['巷子口2号店', 2, '等了 25 分钟才上菜，隔壁桌都吃完了，差评关键词：出餐慢。', '美团 · 5 小时前', false],
    ['江洲小酒馆·8号店', 4, '环境不错，烤鱼分量足，就是晚市太吵。', '大众点评 · 昨天', true],
    ['阿婆面馆·6号店', 1, '收银排队很久，菜品口味也变淡了，希望改进。', '美团 · 昨天', false],
    ['禾谷香米线·3号店', 5, '米线劲道，酸辣度刚好，公司楼下宝藏店。', '大众点评 · 2 天前', true],
  ],
  rivals: [
    ['粤陈记', '广州 14 家', '珠江新城新开旗舰店 · 距我方 800 米', '高'], ['味先生', '广州 9 家', '工作日双人餐 6.8 折促销中', '中'],
    ['老广记', '广州 22 家', '老字号品牌 · 推出平价快餐线', '中'], ['点都德式茶楼', '广州 6 家', '早茶时段排队王 · 客群重叠低', '低'],
  ],
  sites: [
    ['科学城·万达广场店', '科学城商圈', '260 ㎡', '¥86,000', '3.1 万', 28, 91, '14 个月'], ['番禺·大学城北亭店', '大学城商圈', '190 ㎡', '¥42,000', '4.6 万', 41, 86, '11 个月'],
    ['白云·嘉禾望岗店', '交通枢纽', '210 ㎡', '¥55,000', '5.2 万', 36, 84, '13 个月'], ['海珠·客村丽影店', '客村商圈', '175 ㎡', '¥61,000', '3.8 万', 52, 79, '17 个月'],
    ['荔湾·上下九步行街店', '老城商圈', '150 ㎡', '¥48,000', '6.1 万', 88, 72, '21 个月'],
  ],
  pipe: { '选址评估': [['番禺大学城店', '评分 86 · 待立项会'], ['客村丽影店', '评分 79 · 复核中']], '商务签约': [['科学城万达店', '租金谈判 · 法务审约']], '装修施工': [['杭州湖滨店', '进度 82% · 预计 6 天完工']], '招聘培训': [['深圳海岸城2店', '已招 14/18 人']], '筹备开业': [['成都太古里店', '证照办理中 · 定档国庆']] },
};
let sheetTable = null, sheetCharts = [], curSection = null, curTab = '', curStore = null;
const AXD = { axisLine: { lineStyle: { color: 'rgba(255,255,255,.22)' } }, axisLabel: { color: '#8FA6BE' }, splitLine: { lineStyle: { color: 'rgba(255,255,255,.07)' } } };
function cleanupBody() { if (sheetTable) { sheetTable.destroy(); sheetTable = null; } sheetCharts.forEach(c => c.dispose()); sheetCharts = []; }
function closeSheet() { $('#sheetWrap').classList.remove('on'); cleanupBody(); }
$('#sheetX').addEventListener('click', closeSheet);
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
  $('#sheetTitle').textContent = title; $('#sheetWrap').classList.add('on');
  const DEF = { stores: '门店总览', analysis: '损益总览', hq: '部门总览', supply: '库存监控', hr: '员工花名册', market: '进行中活动', develop: '全国版图', settings: '' };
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
  if (k === 'hr') return secHR(B, tab);
  if (k === 'market') return secMarket(B, tab);
  if (k === 'develop') return secDevelop(B, tab);
  if (k === 'settings') return secSettings(B);
}
/* ================= 门店管理 ================= */
function secStores(B, tab, arg) {
  setTabs(['门店总览', '单店详情'], tab);
  $('#sheetSub').textContent = '各家店今天开得怎么样';
  if (tab === '单店详情') return storeDetail(B, arg || curStore || BIZ.storesX[0]);
  curStore = null;
  B.innerHTML = '<div class="alertStrip"><span class="alertChip">🔴 巷子口2号店评分 3.6 · 差评预警</span><span class="alertChip warn">🟡 禾谷香3号店健康证 3 人待续期</span><span class="alertChip warn">🟡 炭火里5号店消防年检临近</span><span class="alertChip info">🔵 杭州湖滨店装修 82% · 预计 6 天后试营业</span></div>' +
    '<div class="kpiRow">' + [['营业门店', '7<small> / 8 家</small>', '1 家装修中'], ['平均评分', '4.3<small> 分</small>', '▲ +0.1'], ['平均健康度', '88.6<small> 分</small>', '2 家低于 85'], ['本月总营收', (function () { var _p = suiteMonthPL(); return _p ? ('¥' + suiteWan(suitePLDisplay(_p).revU) + '<small> 万</small>') : '—<small> · 本月尚无账目</small>'; })(), '按本月账目']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div><div id="storeTbl"></div>';
  sheetTable = new Tabulator('#storeTbl', {
    data: BIZ.storesX, layout: 'fitColumns', height: 408,
    columns: [
      { title: '门店', field: 'name', widthGrow: 1.9 }, { title: '店长', field: 'mgr', width: 110, formatter: c => portraitImg(c.getValue(), 24) + ' ' + c.getValue() },
      { title: '城市 · 商圈', formatter: c => c.getRow().getData().city + ' · ' + c.getRow().getData().zone, widthGrow: 1.1 },
      { title: '今日营收', field: 'revenue', hozAlign: 'right', formatter: c => '<b>' + fmt(c.getValue()) + '</b>' },
      { title: '净利润', field: 'profit', hozAlign: 'right', formatter: c => '<span style="color:' + (c.getValue() < 0 ? '#FF9D9D' : '#7BC98F') + '">' + fmt(c.getValue()) + '</span>' },
      { title: '评分', field: 'rating', hozAlign: 'center', formatter: c => '<span style="color:' + (c.getValue() < 4 ? '#FF9D9D' : '#F5C86B') + '">' + c.getValue() + '</span>' },
      { title: '健康度', field: 'health', hozAlign: 'center', formatter: c => healthPill(c.getValue()) },
      { title: '证照', field: 'cert', widthGrow: 1, formatter: c => c.getValue() === '齐全' ? '<span style="color:#7BC98F">齐全</span>' : '<span style="color:#FF9D9D">' + c.getValue() + '</span>' },
      { title: '操作', width: 84, hozAlign: 'center', formatter: () => '<button class="actBtn">详情 →</button>' },
    ],
    rowClick: (e, row) => storeDetail(B, row.getData()),
  });
}
function storeDetail(B, s) {
  curStore = s; setTabs(['门店总览', '单店详情'], '单店详情');
  $('#sheetSub').textContent = s.name + ' · 今天开得怎么样';
  const days = Array.from({ length: 14 }, (_, i) => (i + 1) + '日');
  const sdata = days.map((_, i) => Math.round(s.revenue * (0.82 + ((i * 29 + s.id * 7) % 34) / 100)));
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:22px;align-items:center;flex-wrap:wrap"><div><div style="font-size:17px;font-weight:900;color:#FFF3D6">' + s.name + '</div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:3px">店长 ' + portraitImg(s, 56) + ' ' + s.mgr + ' · ' + s.city + ' ' + s.zone + ' · ' + s.area + '㎡ / ' + s.seats + ' 座 · 开业 ' + s.open + ' · 租约 ' + s.lease + '</div></div>' +
    '<div style="margin-left:auto;display:flex;gap:8px"><button class="actBtn blue" data-a="巡店任务已派发给运营督导">📋 派巡店</button><button class="actBtn" data-a="调价方案已生成：招牌菜 +¥2 · 午市套餐 -¥3，待店长确认">💲 调价</button><button class="actBtn" data-a="装修评估已立项，预算 ¥86,000 待审批">🔧 装修升级</button><button class="actBtn red" data-a="已生成经营诊断报告并发送店长">🩺 经营诊断</button></div></div>' +
    ((typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxStoreLine === 'function')
      ? '<div style="font-size:12.5px;color:#9FD8FF;font-weight:800;margin-top:9px">' + DynCity.wxStoreLine(s, (typeof gDay !== 'undefined' ? gDay : undefined)) + '</div>' : '') +
    '<div id="sdMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>' +
    '<div class="grid2"><div class="miniCard glass"><h4>近 14 天营收</h4><div id="chStore" style="height:218px"></div><div class="kvR"><span>今日营收 / 净利润</span><b>' + fmt(s.revenue) + ' / ' + fmt(s.profit) + '</b></div><div class="kvR"><span>健康度 / 评分</span><b>' + s.health + ' 分 · ' + s.rating + ' 分</b></div>' + ((typeof storeStaffServiceHTML === 'function') ? storeStaffServiceHTML(s) : '') + '</div>' +
    '<div class="miniCard glass"><h4>本店菜单 · 今日销量前五</h4>' + ((typeof dishStoreMenuHTML === 'function') ? dishStoreMenuHTML(s) : '<table class="pl"><tr><th>菜品</th><th class="r">日均销量</th><th class="r">售价</th></tr>' + BIZ.menuTop.map(m => '<tr><td>' + m[0] + '</td><td class="r">' + m[1] + ' 份</td><td class="r">' + m[2] + '</td></tr>').join('') + '</table>') +
    '<h4 style="margin-top:13px">本店售价</h4><div style="display:flex;gap:7px;flex-wrap:wrap">' + [[0.85, '降两档价：来的人多约 12%，每单少收 15%'], [0.9, '降一档价：来的人多约 6%，每单少收 10%'], [1.0, '按平常价卖'], [1.1, '涨一档价：每单多收 10%，来的人会少一些']].map(function (p) { var _pf = (typeof rivalGetPriceFactor === 'function') ? rivalGetPriceFactor(s) : 1.0; return '<button class="actBtn' + (_pf === p[0] ? '' : ' blue') + '" data-pf="' + p[0] + '" title="' + p[1] + '">' + (p[0] === 1 ? '平常价' : p[0] === 0.85 ? '降两档' : p[0] === 0.9 ? '降一档' : '涨一档') + '</button>'; }).join('') + '</div>' +
    '<h4 style="margin-top:13px">最新评价</h4>' + BIZ.reviews.filter(r => r[0].slice(0, 3) === s.name.slice(0, 3)).concat(BIZ.reviews.slice(0, 1)).slice(0, 2).map(r => '<div style="font-size:12.3px;line-height:1.6;color:#DCE9F7;font-weight:600;padding:5px 0;border-bottom:1px dashed rgba(255,255,255,.08)"><span class="stars">' + '★'.repeat(r[1]) + '☆'.repeat(5 - r[1]) + '</span> ' + r[2] + '</div>').join('') + '</div></div>';
  B.querySelectorAll('[data-a]').forEach(b => b.addEventListener('click', () => { $('#sdMsg').textContent = '✔ ' + b.dataset.a; }));
  B.querySelectorAll('[data-pf]').forEach(function (b) { b.addEventListener('click', function () {
    var v = +b.dataset.pf;
    if (typeof rivalSetPriceFactor === 'function') rivalSetPriceFactor(s, v);
    if (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY && v !== 1.0) CUST.notePriceChange(s.id, v > 1.0 ? 'up' : 'down');
    renderSection('stores', '单店详情', s);
  }); });
  const c = echarts.init($('#chStore')); c.setOption({ tooltip: { trigger: 'axis' }, grid: { left: 46, right: 12, top: 18, bottom: 22 }, xAxis: { type: 'category', data: days, ...AXD }, yAxis: { type: 'value', ...AXD }, series: [{ type: 'bar', data: sdata, itemStyle: { color: '#E8890C', borderRadius: [4, 4, 0, 0] } }] });
  sheetCharts = [c];
  /* 本店配送工作台（sandbox/delivery-center.js）：订单、骑手、出餐延迟、投诉、成本、范围申请 */
  B.insertAdjacentHTML('beforeend', '<div id="sdDeliv" style="margin-top:12px"></div>');
  if (typeof delivStoreBench === 'function') delivStoreBench($('#sdDeliv'), s);
}
/* 当月损益唯一口径（RUN-5）：读总账拼月（hq.js finMonthPL），无账目或
 * 无成本拆分时返回 null，不编数。suite.js 是归档快照，本函数只做口径
 * 归一；线上 twin.html 的同名页签由集成组按同一口径移植（见汇报）。 */
function suiteMonthPL() {
  try {
    if (typeof finMonthPL !== 'function') return null;
    var ym = null, y = 2026;
    if (typeof gameDate === 'function') { var dt = gameDate(gDay); y = dt.getFullYear(); ym = y + '-' + String(dt.getMonth() + 1).padStart(2, '0'); }
    else if (typeof SIM !== 'undefined' && SIM && typeof SIM._taxYm === 'function') { var t = SIM._taxYm(gDay); y = t.y; ym = t.ym; }
    if (!ym) return null;
    return finMonthPL(y, ym);
  } catch (e) { return null; }
}
/* 0.1 万元展示换算（分 → 千元取整）：净利由取整后的行相减，展示精度上
 * 营收 − 成本 = 净利润精确成立；finPLDisplay 在场时优先用它。 */
function suitePLDisplay(pl) {
  if (!pl) return null;
  try { if (typeof finPLDisplay === 'function') return finPLDisplay(pl); } catch (e) {}
  var u = function (c) { return Math.round((c || 0) / 100000); };
  var revU = u(pl.revC);
  if (pl.partial) return { ym: pl.ym, source: pl.source, days: pl.days, partial: true, revU: revU, rows: [], costU: null, netU: u(pl.netC), rate: pl.rate };
  var rows = pl.rows.map(function (r) { return { key: r.key, label: r.label, wanU: u(r.amtC), pct: revU > 0 ? +(u(r.amtC) / revU * 100).toFixed(1) : 0 }; });
  var costU = 0; rows.forEach(function (r) { costU += r.wanU; });
  return { ym: pl.ym, source: pl.source, days: pl.days, partial: false, revU: revU, rows: rows, costU: costU, netU: revU - costU, rate: revU > 0 ? +((revU - costU) / revU * 100).toFixed(1) : 0 };
}
function suiteWan(u) { return (u / 10).toFixed(1); } // 0.1 万元单位 → 万元显示
/* v4.29 合理性：员工/会员读真账，读不到明说暂缺，不摆写死数。 */
function suiteEmpCount() {
  try {
    var list = GAME.state.employees.list;
    if (Array.isArray(list) && list.length) {
      return list.filter(p => p && p.status !== '离职' && p.status !== '已离职').length;
    }
  } catch (e) {}
  return null;
}
function suiteMemberTotal() {
  try {
    if (GAME.sel && typeof GAME.sel.memberTotal === 'function') {
      var v = GAME.sel.memberTotal();
      if (typeof v === 'number' && isFinite(v) && v > 0) return Math.round(v);
    }
  } catch (e) {}
  return null;
}
function suiteStoredWan() {
  try {
    if (GAME.sel && typeof GAME.sel.storedLiability === 'function') {
      var v = GAME.sel.storedLiability();
      if (typeof v === 'number' && isFinite(v)) return Math.round(v / 10000);
    }
  } catch (e) {}
  return null;
}
/* ================= 经营分析 ================= */
function secAnalysis(B, tab) {
  setTabs(['损益总览', '单店对比', '成本中心'], tab);
  $('#sheetSub').textContent = '本月账目 · ' + fmtDate(gDay);
  if (tab === '单店对比') {
    B.innerHTML = '<div class="miniCard glass"><h4>各门店月营收（柱）与利润率（线）</h4><div id="chCmp" style="height:400px"></div></div>';
    const ss = BIZ.storesX;
    const c = echarts.init($('#chCmp')); c.setOption({ tooltip: { trigger: 'axis' }, legend: { textStyle: { color: '#A9BCD2' } }, grid: { left: 56, right: 52, top: 34, bottom: 54 }, xAxis: { type: 'category', data: ss.map(s => s.name.replace(/（.*?）/, '').slice(0, 8)), axisLabel: { color: '#8FA6BE', rotate: 24 }, axisLine: AXD.axisLine }, yAxis: [{ type: 'value', name: '营收', ...AXD }, { type: 'value', name: '利润率%', ...AXD, splitLine: { show: false } }], series: [{ name: '月营收', type: 'bar', data: ss.map(s => s.revenue * 30), itemStyle: { color: '#E8890C', borderRadius: [5, 5, 0, 0] } }, { name: '利润率', type: 'line', yAxisIndex: 1, data: ss.map(s => +(s.profit / s.revenue * 100).toFixed(1)), itemStyle: { color: '#53B7F5' }, lineStyle: { width: 2.4 } }] });
    sheetCharts = [c]; return;
  }
  var _pl = suiteMonthPL();
  var _dp = suitePLDisplay(_pl);
  if (tab === '成本中心') {
    if (!_dp) {
      B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月账目还没产生，等今天打烊结算后再看。</div></div>';
      return;
    }
    if (_dp.partial) {
      B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月只有营收与盈亏汇总，没有成本明细，列不出成本构成；明细见「月度 / 年度经营总表」。</div></div>';
      return;
    }
    B.innerHTML = '<div class="miniCard glass"><h4>成本中心 · 占营收比</h4>' + _dp.rows.map(c => '<div class="staffBar"><span class="sn" style="width:96px">' + c.label + '</span><span class="bar2"><i style="width:' + Math.min(100, c.pct * 2.6) + '%"></i></span><span style="width:118px;text-align:right;color:#EAF2FB">¥' + suiteWan(c.wanU) + ' 万 · ' + c.pct.toFixed(1) + '%</span></div>').join('') +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">以上各行均取自本月账目；成本合计 ¥' + suiteWan(_dp.costU) + ' 万。</div></div>';
    return;
  }
  /* 损益总览：营收、成本、净利润全部取自当月账目同一口径，净利润 = 营收 − 成本（分毫不差）；无账目时不编数。 */
  if (!_dp) {
    B.innerHTML = '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月账目还没产生，等今天打烊结算后再看。</div></div>';
    return;
  }
  var _cashTxt = '—';
  try { if (typeof GAME_CASH !== 'undefined' && GAME_CASH != null) _cashTxt = fmt(GAME_CASH); } catch (e) {}
  var _srcNote = _dp.source === 'estimate' ? ' · 估算' : '';
  if (_dp.partial) {
    B.innerHTML = '<div class="kpiRow">' + [['本月营收', '¥' + suiteWan(_dp.revU) + '<small> 万</small>', '本月账目 · 估算'], ['本月净利润', '¥' + suiteWan(_dp.netU) + '<small> 万</small>', '本月账目 · 估算'], ['净利润率', _dp.rate + '<small> %</small>', '本月账目 · 估算'], ['现金余额', _cashTxt, '']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
      '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><div style="font-size:12px;color:var(--mut);font-weight:700">本月只有营收与盈亏汇总，没有成本明细，列不出完整损益表；明细见「月度 / 年度经营总表」。</div></div>';
    return;
  }
  var _plRows = [['营业收入', _dp.revU, _dp.revU > 0 ? 100 : 0]].concat(_dp.rows.map(r => [r.label, -r.wanU, r.pct]));
  B.innerHTML = '<div class="kpiRow">' + [['本月营收', '¥' + suiteWan(_dp.revU) + '<small> 万</small>', '本月账目' + _srcNote], ['本月净利润', '¥' + suiteWan(_dp.netU) + '<small> 万</small>', '营收 − 成本'], ['净利润率', _dp.rate + '<small> %</small>', '行业均值 8.1%'], ['现金余额', _cashTxt, '']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' +
    '<div class="miniCard glass"><h4>合并损益表 · 本月（万元）</h4><table class="pl"><tr><th>项目</th><th class="r">金额</th><th class="r">占营收</th></tr>' +
    _plRows.map(r => '<tr><td>' + r[0] + '</td><td class="r" style="color:' + (r[1] < 0 ? '#FF9D9D' : '#7BC98F') + '">' + (r[1] > 0 ? '+' : '') + suiteWan(r[1]) + '</td><td class="r">' + r[2].toFixed(1) + '%</td></tr>').join('') +
    '<tr class="tot"><td>净利润</td><td class="r">' + (_dp.netU > 0 ? '+' : '') + suiteWan(_dp.netU) + '</td><td class="r">' + _dp.rate + '%</td></tr></table><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">按本月账目逐笔归拢；净利润 = 营业收入 − 各项成本' + _srcNote + '。</div></div>';
}
/* ================= 总部管理 ================= */
function secHQ(B, tab) {
  setTabs(['部门总览', '组织架构', '总部项目'], tab);
  $('#sheetSub').textContent = '星火总部 · 组织与资产';
  if (tab === '组织架构') {
    B.innerHTML = '<div class="miniCard glass"><h4>组织架构</h4><div class="orgTree">' +
      '<div class="orgNode gold">创始人 · 陈默<small>持股 68% · 董事长</small></div><div class="orgLink"></div>' +
      '<div class="orgNode">CEO 办公室<small>战略 / 法务 / 审计 · 8 人</small></div><div class="orgLink"></div>' +
      '<div class="orgRow">' + [['运营中心', '46 人 · 门店运营/督导'], ['供应链中心', '28 人 · 采购/仓储/中央厨房'], ['市场中心', '22 人 · 品牌/投放/会员'], ['财务中心', '14 人 · 会计/出纳/风控'], ['人力中心', '11 人 · 招聘/培训/薪酬'], ['信息中心', '9 人 · 系统/数据']].map(d => '<div class="orgNode" style="font-size:12.3px;padding:7px 13px">' + d[0] + '<small>' + d[1] + '</small></div>').join('') + '</div><div class="orgLink"></div>' +
      '<div class="orgRow">' + [['华南大区', '广州 8 店 · 深圳 3 店'], ['华东大区', '上海 6 店 · 杭州筹备'], ['华北大区', '北京 5 店']].map(d => '<div class="orgNode" style="font-size:12.3px;padding:7px 13px;background:rgba(123,201,143,.13);border-color:rgba(123,201,143,.45)">' + d[0] + '<small style="color:#7BC98F">' + d[1] + '</small></div>').join('') + '</div></div></div>';
    return;
  }
  if (tab === '总部项目') {
    B.innerHTML = '<div class="campGrid">' + [['🏭 研发厨房扩建', '进度 62% · 已投 ¥41 万 / 预算 ¥66 万', '新品研发周期预计缩短 40%'], ['🎓 餐饮培训中心', '进度 35% · 已投 ¥18 万 / 预算 ¥52 万', '年培训 600 人次 · 店长储备池'], ['🏢 新总部大楼（购置）', '进度 12% · 已付定金 ¥120 万', '科学城 · 2027 年入驻']].map(p => '<div class="camp glass"><div class="ct2">' + p[0] + '</div><div class="cm">' + p[1] + '<br>' + p[2] + '</div><div class="bar2" style="margin-top:9px"><i style="width:' + p[1].match(/(\d+)%/)[1] + '%"></i></div><button data-proj="' + p[0] + '">追加投资</button></div>').join('') + '</div><div id="pjMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div>';
    B.querySelectorAll('[data-proj]').forEach(b => b.addEventListener('click', () => { $('#pjMsg').textContent = '✔ 已为「' + b.dataset.proj + '」提交 ¥50,000 追加投资，待财务审批。'; }));
    return;
  }
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>🏛 星火总部 · Lv.4</h4><div style="display:flex;gap:26px;font-size:12.5px;color:var(--mut);font-weight:700"><span>办公评分 <b style="color:#fff">86 分</b></span><span>效率加成 <b style="color:#7BC98F">+14%</b></span><span>员工总数 <b style="color:#fff">' + (suiteEmpCount() != null ? suiteEmpCount() + ' 人（有档案）' : '暂缺') + '</b></span><span>年度预算已用 <b style="color:#fff">57%</b></span><span style="margin-left:auto">距 Lv.5 还差 1,240 经验</span></div><div class="progWrap"><i style="width:72%"></i></div></div>' +
    '<div class="deptGrid">' + [['🎯', '运营部', 46, 92, '¥18.2 万', 64], ['🚚', '供应链部', 28, 88, '¥26.4 万', 71], ['📣', '市场部', 22, 90, '¥22.0 万', 83], ['💰', '财务部', 14, 95, '¥8.6 万', 48], ['👥', '人事部', 11, 89, '¥6.4 万', 52], ['💻', 'IT 部', 9, 87, '¥11.8 万', 66]].map(d => '<div class="dept glass"><div class="dt2">' + d[0] + ' ' + d[1] + '</div><div class="dm">' + d[2] + ' 人 · 效率 ' + d[3] + ' · 本月预算 ' + d[4] + '</div><div class="bar2 blue"><i style="width:' + d[3] + '%"></i></div><div style="font-size:10.8px;color:var(--mut);font-weight:700;margin-top:5px">预算消耗 ' + d[5] + '%</div></div>').join('') + '</div>' +
    '<div class="miniCard glass" style="margin-top:12px"><h4>办公资产</h4><div class="kvR"><span>工位 / 高级工位</span><b>48 / 12</b></div><div class="kvR"><span>服务器机柜</span><b>6 台 · 运行正常</b></div><div class="kvR"><span>待审批采购</span><b>2 项 · 双屏工位 ×4、咖啡机 ×1</b></div></div>';
}
/* ================= 供应链 ================= */
function secSupply(B, tab) {
  setTabs(['库存监控', '采购订单', '价格行情', '供应商'], tab);
  $('#sheetSub').textContent = '中央厨房 + 城市仓';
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
    '<div class="miniCard glass"><h4>中央仓库存监控</h4><table class="pl"><tr><th>品名</th><th class="r">库存</th><th class="r">日均耗用</th><th class="r">可供天数</th><th>在售菜占用</th><th>状态</th><th></th></tr>' +
    BIZ.inv.map((r, i) => '<tr><td>' + r[0] + '</td><td class="r">' + r[1] + '</td><td class="r">' + r[2] + '</td><td class="r" style="color:' + (r[3] < 2 ? '#FF9D9D' : r[3] < 4 ? '#F5C86B' : '#7BC98F') + ';font-weight:900">' + r[3].toFixed(1) + ' 天</td><td>' + (function () { var _u = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.dishStockUse === 'function') ? GAME.sel.dishStockUse(r[0]) : null; return _u ? (_u.dishes.map(function (x) { return x.name + '在用'; }).join('、') + ' · 还够 ' + (typeof _u.daysLeft === 'number' ? _u.daysLeft.toFixed(1) : _u.daysLeft) + ' 天') : '—'; })() + '</td><td><span class="pill' + (r[4] === '告急' ? ' warn' : r[4] === '偏低' ? ' mid' : '') + '" id="invSt' + i + '">' + r[4] + '</span></td><td class="r">' + (r[4] !== '正常' ? '<button class="actBtn" data-inv="' + i + '">一键补货</button>' : '') + (r[4] === '告急' ? ' <button class="actBtn red" data-urg="' + i + '">加急采购</button>' : '') + '</td></tr>').join('') + '</table><div id="invMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
  B.querySelectorAll('[data-inv]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.inv; $('#invSt' + i).textContent = '已下单'; $('#invSt' + i).className = 'pill'; b.remove(); $('#invMsg').textContent = '✔ 已向供应商下单补货「' + BIZ.inv[i][0] + '」，预计明晨送达中央仓。'; }));
  B.querySelectorAll('[data-urg]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.urg; if (typeof GAME !== 'undefined' && GAME.mut.dishes && typeof GAME.mut.dishes.urgentBuy === 'function') GAME.mut.dishes.urgentBuy(BIZ.inv[i][0], BIZ.inv[i][2]); $('#invMsg').textContent = '✔ 已加急采购「' + BIZ.inv[i][0] + '」，加急货今天就送到中央仓。'; }));
}
/* ================= 人才管理 ================= */
function secHR(B, tab) {
  setTabs(['员工花名册', '招聘管线', '排班培训'], tab);
  $('#sheetSub').textContent = suiteEmpCount() != null ? '有档案员工 ' + suiteEmpCount() + ' 人' : '员工名册暂缺';
  if (tab === '招聘管线') {
    B.innerHTML = '<div class="kanban">' + Object.entries(BIZ.cand).map(([stage, list]) => '<div class="kbCol glass"><h5>' + stage + '<span>' + list.length + ' 人</span></h5>' + list.map(c => '<div class="kbCard">' + c[0] + '<br><small>' + c[1] + '</small>' + (stage === '面试' ? '<br><button class="actBtn" style="margin-top:5px" data-cand="' + c[0] + '">推进录用 →</button>' : '') + '</div>').join('') + '</div>').join('') + '</div><div id="cdMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:10px"></div>';
    B.querySelectorAll('[data-cand]').forEach(b => b.addEventListener('click', () => { const name = b.dataset.cand; const i = BIZ.cand['面试'].findIndex(c => c[0] === name); if (i >= 0) { BIZ.cand['录用'].push(BIZ.cand['面试'].splice(i, 1)[0]); } renderSection('hr', '招聘管线'); $('#cdMsg').textContent = '✔ ' + name + ' 已推进到「录用」，HR 将发送 offer。'; }));
    return;
  }
  if (tab === '排班培训') {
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
      '<div class="miniCard glass"><h4>培训计划</h4>' + [['食品安全（全员必修）', 96], ['服务礼仪（门店）', 92], ['新品制作（后厨）', 78], ['店长领导力（储备）', 64]].map(r => '<div style="font-size:12px;font-weight:700;color:var(--mut);margin-top:9px">' + r[0] + ' · ' + r[1] + '%</div><div class="bar2 blue"><i style="width:' + r[1] + '%"></i></div>').join('') + '<div class="kvR" style="margin-top:10px"><span>下期培训</span><b>秋季新品制作 · 本周四 14:00</b></div></div></div>';
    return;
  }
  B.innerHTML = '<div class="kpiRow">' + [['在职员工（有档案）', suiteEmpCount() != null ? suiteEmpCount() + '<small> 人</small>' : '暂缺', '照员工名册现算'], ['平均绩效', '暂缺', '照绩效账现算'], ['月度流失率', '暂缺', '照人事账现算'], ['人力成本占比', '暂缺', '照月账现算']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div><div id="empTbl"></div>';
  sheetTable = new Tabulator('#empTbl', {
    data: BIZ.emps.map(e => ({ n: e[0], role: e[1], store: e[2], sal: e[3], perf: e[4], yrs: e[5], st: e[6] })),
    layout: 'fitColumns', height: 392,
    columns: [{ title: '姓名', field: 'n', width: 92 }, { title: '岗位', field: 'role', widthGrow: 1.1 }, { title: '所属', field: 'store', widthGrow: 1.3 }, { title: '月薪', field: 'sal', hozAlign: 'right', formatter: c => fmt(c.getValue()) }, { title: '绩效', field: 'perf', hozAlign: 'center', formatter: c => '<b style="color:' + (c.getValue() >= 90 ? '#7BC98F' : c.getValue() >= 85 ? '#F5C86B' : '#FF9D9D') + '">' + c.getValue() + '</b>' }, { title: '司龄', field: 'yrs', hozAlign: 'center' }, { title: '状态', field: 'st', hozAlign: 'center', formatter: c => '<span class="pill' + (c.getValue() !== '在职' ? ' mid' : '') + '">' + c.getValue() + '</span>' }],
  });
}
/* ================= 营销活动 ================= */
let CAMPS = []; /* v4.29：活动照真账摆，没记的活动不摆写死投放与核销 */
function secMarket(B, tab) {
  setTabs(['进行中活动', '会员 CRM', '口碑评价', '竞品情报'], tab);
  $('#sheetSub').textContent = '品牌与增长 · 本月营销预算 ¥60,000';
  if (tab === '会员 CRM') {
    var _rep = 41;
    try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.delivRepurchase === 'function') { var _rv = GAME.sel.delivRepurchase(); if (typeof _rv === 'number') _rep = _rv; } } catch (e) {}
    B.innerHTML = '<div class="kpiRow">' + [['会员总数', suiteMemberTotal() != null ? suiteMemberTotal().toLocaleString('zh-CN') + '<small> 人</small>' : '暂缺', '照会员账现算'], ['储值余额', suiteStoredWan() != null ? '¥' + suiteStoredWan() + '<small> 万</small>' : '暂缺', '锁定未来消费'], ['复购率（30 天）', _rep + '<small> %</small>', '照配送账现算'], ['会员客单价', '暂缺', '照订单账现算']].map(x => '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>').join('') + '</div>' + '<div class="miniCard glass"><h4>会员等级体系</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">各等级人数与客单暂缺，照会员账记细了再摆，不编分层数。</div></div>';
    return;
  }
  if (tab === '口碑评价') {
    var _custOn = (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY);
    B.innerHTML = (_custOn ? CUST.matrixHTML() : '') +
      BIZ.reviews.map((r, i) => '<div class="revCard glass"><div class="rh"><span class="stars">' + '★'.repeat(r[1]) + '☆'.repeat(5 - r[1]) + '</span><span>' + r[0] + '</span><span style="color:var(--mut);font-weight:600">' + r[3] + '</span>' + (r[1] <= 2 ? '<span class="pill warn">差评 · 需处理</span>' : '') + '<span style="margin-left:auto">' + (r[4] ? '<span style="color:#7BC98F;font-size:12px;font-weight:800">已回复</span>' : '<button class="actBtn" data-rev="' + i + '">回复并跟进</button>') + '</span></div><div class="rc">' + r[2] + '</div></div>').join('') +
      (_custOn ? CUST.complaintsHTML() : '') +
      '<div id="revMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800"></div>';
    if (_custOn) CUST.bindComplaints(B);
    B.querySelectorAll('[data-rev]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.rev; BIZ.reviews[i][4] = true; renderSection('market', '口碑评价'); $('#revMsg').textContent = '✔ 已回复该评价并生成门店整改任务，客服将在 24 小时内回访顾客。'; }));
    return;
  }
  if (tab === '竞品情报') {
    if (typeof rivalIntelHTML === 'function') { B.innerHTML = rivalIntelHTML(); return; }
    B.innerHTML = '<div class="campGrid">' + BIZ.rivals.map(r => '<div class="camp glass"><div class="ct2">🆚 ' + r[0] + '</div><div class="cm">' + r[1] + '<br>' + r[2] + '</div><div style="margin-top:8px"><span class="pill ' + (r[3] === '高' ? 'warn' : r[3] === '中' ? 'mid' : '') + '">威胁等级 · ' + r[3] + '</span></div></div>').join('') + '</div><div class="miniCard glass" style="margin-top:12px"><h4>应对建议（运营中心）</h4><div class="kvR"><span>粤陈记新店开业</span><b>天河城店推「老客回馈周」· 预算 ¥8,000</b></div><div class="kvR"><span>味先生价格战</span><b>不跟降价 · 强化出品与翻台效率</b></div><div class="kvR"><span>老广记快餐线</span><b>关注午市客群重叠 · 观察 2 周</b></div></div>';
    return;
  }
  B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>➕ 新建营销活动</h4><div class="formGrid"><div><label>活动类型</label><select id="ncType"><option>抖音团购</option><option>会员储值</option><option>新品上市</option><option>外卖冲榜</option><option>企业团餐</option></select></div><div><label>预算（元）</label><input id="ncBudget" type="number" value="20000"></div><div><label>参与范围</label><select id="ncScope"><option>全部门店</option><option>广州门店</option><option>单店（天河城店）</option></select></div><div><label>周期</label><select id="ncDays"><option>7 天</option><option>14 天</option><option>30 天</option></select></div></div>' +
    '<div style="display:flex;gap:18px;align-items:center;font-size:12.5px;font-weight:700;color:var(--mut)"><span>预估曝光 <b style="color:#fff" id="ncExp">42 万</b></span><span>预估到店 <b style="color:#fff" id="ncVisit">3,800 人</b></span><span>预估 ROI <b style="color:#7BC98F" id="ncRoi">3.4×</b></span><button class="actBtn" id="ncGo" style="margin-left:auto">发布活动</button></div><div id="ncMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:8px"></div></div>' +
    (CAMPS.length ? '<div class="campGrid">' + CAMPS.map(c => '<div class="camp glass"><div class="ct2">' + c[0] + '</div><div class="cm">' + c[1] + '<br>' + c[2] + '</div><div style="font-size:10.8px;color:var(--mut);font-weight:700;margin-top:8px">投放进度 ' + c[3] + '%</div><div class="bar2"><i style="width:' + c[3] + '%"></i></div></div>').join('') + '</div>' : '<div class="miniCard glass"><div style="font-size:12.5px;color:var(--mut);font-weight:700">眼下没有记着的进行中活动，投放与核销暂缺；新建活动发布后在这里跟。</div></div>');
  const upd = () => { const bud = Math.max(0, +$('#ncBudget').value || 0); $('#ncExp').textContent = Math.round(bud * 21 / 10000 * 10) / 10 + ' 万'; $('#ncVisit').textContent = Math.round(bud * .19).toLocaleString() + ' 人'; $('#ncRoi').textContent = (2.6 + Math.min(1.6, bud / 30000)).toFixed(1) + '×'; };
  ['ncType', 'ncBudget', 'ncScope', 'ncDays'].forEach(id => $('#' + id).addEventListener('input', upd)); upd();
  $('#ncGo').addEventListener('click', () => { CAMPS.unshift([$('#ncType').value + ' · 新活动', '预算 ' + fmt(+$('#ncBudget').value || 0) + ' · ' + $('#ncScope').value + ' · ' + $('#ncDays').value, '刚刚发布 · 数据积累中', 2]); renderSection('market', '进行中活动'); $('#ncMsg').textContent = '✔ 活动已发布，投放数据将在 1 小时后开始回流。'; });
}
/* ================= 城市发展 ================= */
function secDevelop(B, tab) {
  setTabs(['全国版图', '选址评估', '开店管线'], tab);
  $('#sheetSub').textContent = '扩张战略 · 下一家店开在哪儿，先看清再拍板';
  if (tab === '选址评估') {
    B.innerHTML = '<div class="miniCard glass"><h4>候选铺位评估（广州 · 本期 5 个）</h4><table class="pl"><tr><th>候选点</th><th>商圈</th><th class="r">面积</th><th class="r">月租</th><th class="r">日客流</th><th class="r">竞品</th><th class="r">综合评分</th><th class="r">预计回本</th><th></th></tr>' +
      BIZ.sites.map((s, i) => '<tr><td>' + s[0] + '</td><td>' + s[1] + '</td><td class="r">' + s[2] + '</td><td class="r">' + s[3] + '</td><td class="r">' + s[4] + '</td><td class="r">' + s[5] + ' 家</td><td class="r"><b style="color:' + (s[6] >= 85 ? '#7BC98F' : s[6] >= 78 ? '#F5C86B' : '#FF9D9D') + '">' + s[6] + '</b></td><td class="r">' + s[7] + '</td><td class="r"><span id="siteSt' + i + '"><button class="actBtn" data-site="' + i + '">立项</button></span></td></tr>').join('') + '</table><div id="siteMsg" style="font-size:12.5px;color:#7BC98F;font-weight:800;margin-top:9px"></div></div>';
    B.querySelectorAll('[data-site]').forEach(b => b.addEventListener('click', () => { const i = +b.dataset.site; $('#siteSt' + i).innerHTML = '<span class="pill">已立项</span>'; $('#siteMsg').textContent = '✔ 「' + BIZ.sites[i][0] + '」已立项，进入商务签约阶段，可在「开店管线」跟踪。'; }));
    return;
  }
  if (tab === '开店管线') {
    B.innerHTML = '<div class="kanban" style="grid-template-columns:repeat(5,1fr)">' + Object.entries(BIZ.pipe).map(([stage, list]) => '<div class="kbCol glass"><h5>' + stage + '<span>' + list.length + '</span></h5>' + list.map(c => '<div class="kbCard">' + c[0] + '<br><small>' + c[1] + '</small></div>').join('') + '</div>').join('') + '</div><div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:10px">全周期平均 74 天：选址 12 天 → 签约 15 天 → 装修 32 天 → 招聘培训 10 天 → 筹备 5 天。</div>';
    return;
  }
  const owned = { '广东省': '#E8890C', '上海市': '#E8890C', '北京市': '#E8890C', '浙江省': '#E8890C', '四川省': '#53B7F5', '江苏省': '#3E6EA5', '湖北省': '#3E6EA5' };
  const paths = (window.CHINA || []).map(p => '<path d="' + p.d + '" fill="' + (owned[p.name] || '#152A44') + '" fill-opacity="' + (owned[p.name] ? .88 : 1) + '"><title>' + p.name + '</title></path>').join('');
  B.innerHTML = '<div class="grid2" style="grid-template-columns:1.25fr 1fr"><div class="miniCard glass"><h4>全国布局版图</h4><svg id="cnMap" viewBox="0 0 560 470">' + paths + '</svg><div style="display:flex;gap:16px;font-size:11px;color:var(--mut);font-weight:700;margin-top:6px"><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#E8890C;margin-right:4px"></i>已布局</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#53B7F5;margin-right:4px"></i>扩张中</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#3E6EA5;margin-right:4px"></i>候选</span><span><i style="display:inline-block;width:9px;height:9px;border-radius:2px;background:#152A44;margin-right:4px"></i>未开发</span></div></div>' +
    '<div><div class="miniCard glass" style="margin-bottom:12px"><h4>城市布局</h4>' + [['广州', '8 家 · 总部所在', '¥253.7 万/月'], ['上海', '6 家', '¥231.0 万/月'], ['北京', '5 家', '¥198.4 万/月'], ['深圳', '3 家 · 扩张中', '¥96.2 万/月'], ['佛山', '候选 · 评估中', '—']].map(r => '<div class="kvR"><span>' + r[0] + '</span><span>' + r[1] + '</span><b>' + r[2] + '</b></div>').join('') + '</div>' +
    '<div class="miniCard glass"><h4>扩张管线</h4><div class="kvR"><span>科学城新店</span><b>选址已立项</b></div><div class="kvR"><span>杭州湖滨店</span><b>装修 82%</b></div><div class="kvR"><span>成都太古里</span><b>商务谈判中</b></div><div class="kvR"><span>全国版图</span><b>覆盖 5 省 · 68 家</b></div></div></div></div>';
}
/* ================= 系统设置 ================= */
/* v2.72 票据/担保金额草稿状态进设置页；v2.73 设置页这张卡
 * 直接可改：票面/担保金额与「记住我填的数」勾选都走
 * scfinance 同一份草稿（scfNoteAmountUI / scfGuaranteeAmountUI /
 * scfSetAmountDraftRememberUI），与票据、担保那一页双向一致，
 * 改一处另一处跟上；填错逐样明说、原样留着，改数不开票、
 * 不担保。摆卡本身只读草稿、不改草稿、不落键。集成拼版时
 * 本函数须与 secSettings 的调用一同带上，只带调用会找不到
 * 函数。 */
function suiteScfDraftEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function suiteScfDraftSettingsHTML() {
  var head = '<div class="miniCard glass" style="max-width:640px;margin-top:12px">' +
    '<h4>票据与担保金额</h4>';
  var draft = null, remembered = null, noteText = '', guaranteeText = '', statusText = '';
  try {
    if (typeof scfAmountDraftUI === 'function' &&
        typeof scfAmountDraftRememberUI === 'function') {
      draft = scfAmountDraftUI();
      remembered = !!scfAmountDraftRememberUI();
      if (typeof scfNoteAmountPreview === 'function') {
        noteText = scfNoteAmountPreview(draft.noteAmount).text;
      }
      if (typeof scfGuaranteeAmountPreview === 'function') {
        guaranteeText = scfGuaranteeAmountPreview(draft.guaranteeAmount).text;
      }
      if (typeof scfAmountDraftRememberStatusText === 'function') {
        statusText = scfAmountDraftRememberStatusText();
      }
    }
  } catch (e) { draft = null; remembered = null; }
  if (!draft || typeof draft !== 'object') {
    return head +
      '<div class="kvR"><span>记住我填的数</span><b>暂无</b></div>' +
      '<div class="kvR"><span>票面金额（眼下填的数）</span><b>暂无</b></div>' +
      '<div class="kvR"><span>担保金额（眼下填的数）</span><b>暂无</b></div>' +
      '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">' +
      '票据与担保的金额眼下暂无，等那一页摆出来再看。</div></div>';
  }
  return head +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">' +
    '在这里改的数，票据、担保那一页也跟着改；那一页改了，这里也跟着改。' +
    '只改填的数，不会开票，也不会替加盟店担保。</div>' +
    '<p><label>票面金额（元）<input id="suiteScfNoteAmount" type="text" inputmode="numeric" value="' +
      suiteScfDraftEsc(draft.noteAmount) +
      '" oninput="scfNoteAmountUI(this.value)" onchange="scfNoteAmountUI(this.value)"></label></p>' +
    '<p id="suiteScfNotePreview">' + suiteScfDraftEsc(noteText) + '</p>' +
    '<p><label>担保金额（元）<input id="suiteScfGuaranteeAmount" type="text" inputmode="numeric" value="' +
      suiteScfDraftEsc(draft.guaranteeAmount) +
      '" oninput="scfGuaranteeAmountUI(this.value)" onchange="scfGuaranteeAmountUI(this.value)"></label></p>' +
    '<p id="suiteScfGuaranteePreview">' + suiteScfDraftEsc(guaranteeText) + '</p>' +
    '<p><label><input id="suiteScfRememberAmountDraft" type="checkbox"' +
      (remembered ? ' checked' : '') +
      ' onchange="scfSetAmountDraftRememberUI(this.checked,true)">记住我填的数</label> ' +
      '<span id="suiteScfRememberAmountDraftStatus">' +
      suiteScfDraftEsc(statusText) + '</span></p></div>';
}
function secSettings(B) {
  setTabs([], '');
  $('#sheetSub').textContent = '偏好与系统';
  B.innerHTML = '<div class="miniCard glass" style="max-width:640px"><h4>系统设置</h4>' +
    [['☁️', '云存档自动同步', '主存档 · Supabase', true], ['🏙', '3D 立体建筑', '默认开 · 地图上点「立体建筑」可关', true], ['🌦', '天气与昼夜效果', '跟随游戏时间', true], ['🎵', '背景音乐', '', false], ['🔔', '城市事件推送', '异常与机会实时提醒', true]].map(r => '<div class="setRow"><span>' + r[0] + ' ' + r[1] + '</span><span class="sd">' + r[2] + '</span><span class="tgl' + (r[3] ? ' on' : '') + '"></span></div>').join('') +
    '<div class="kvR" style="margin-top:8px"><span>游戏版本</span><b>V23 · 真实地图版</b></div><div class="kvR"><span>界面框架</span><b>数字孪生指挥中心（专业版原型）</b></div></div>' +
    suiteScfDraftSettingsHTML();
  B.querySelectorAll('.tgl').forEach(t => t.addEventListener('click', () => t.classList.toggle('on')));
}
