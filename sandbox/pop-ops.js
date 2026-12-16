/* ================= 周边居民（sandbox/pop-ops.js）v3.26 =================
 * 每家店门口那一圈街坊是什么样的人，决定了这家店该主推什么、
 * 什么日子人多：大学城边上年轻人多、外卖夜宵旺、对价格敏感；
 * 写字楼底下上班族多、午市挤、开车地铁来；老社区家庭多、
 * 周末一家人下馆子。本文件把「周边居民」做成老板亲手管的
 * 一摊事，不造平行账：
 *   ① 街坊画像按门店真实落点（城市/商圈/业态/座位/营收）
 *      确定性演算：同一片商圈每次打开都是同一副样子，不掷
 *      骰子；属性互相咬合——收入高的人群价格敏感低、开车
 *      来的多，年轻人多外卖夜宵就旺、家庭多周末聚餐就旺，
 *      不是一堆互不相干的数字。周边人数只报门店步行一刻钟
 *      圈的估算区间并明说估算，不编城市统计；商圈没登记的
 *      店明说暂缺、只按城市与店况粗估。
 *   ② 天气/周末节假日/发薪旬/店里促销/路上拥堵会改变这片
 *      街坊今天出不出门、去哪家吃。天气读城里现成的天气账
 *      （DynCity.wxForecast），拥堵读现成的拥堵账，促销只看
 *      店里眼下有没有团购/推广在跑；读不到就按日期推导并
 *      明说。全国大盘的天气与节假日涨落已经在既有来客账里
 *      算过，这里只算这片街坊与别处不一样的那一小截（步行
 *      来的多雨天掉得狠、开车来的多堵车掉得狠），不重复算。
 *   ③ 因果单一出口：街坊带来的来客增减只经
 *      popTrafficFactor(store, day) 一处进既有来客账，封顶
 *      0.94–1.06。没做过调研、没按街坊口味调整过的店恒为
 *      1，开局零变化、旧档零变化；调整到期自动回落到 1。
 *   ④ 老板亲手两步：先花钱请人做一轮居民调研（真扣钱、等
 *      几天出结果），把粗估换成准数、拿到主推品类/价格带/
 *      时段的明说建议；再亲手按建议调整门店（换主推牌、
 *      套餐与时段安排，真扣小额、管一个月），调整期间街坊
 *      需求才咬进来客。建议只摆给老板看，绝不自动改价、
 *      不自动改菜单。拒绝时一分不动、不落键。
 * 状态挂 GAME.state.cross.popops326（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键；旧档没有这一格照常打开。
 * 文案只写游戏世界里的事（哪片商圈、街坊什么样、花多少钱、
 * 哪天出结果、来客约多几成），日期一律年月日。
 * 集成（集成组）：本文件可排在 queue-care-ops.js 之后拼入
 * （无硬依赖，天气/拥堵/促销都守卫读取，未拼入也不报错）；
 * 运营管理中心页挂 popOpsMount(el, d) 一行（d.id 为 'ops'
 * 或不传 d 都摆），或直接摆 popCardHTML() 并 popOpsBind 绑
 * 按钮；日界调 popOpsTick(day) 一行（调研出结果、调整到期
 * 提醒，不调也不丢账，打开卡片会懒结算，重复调不重复记）；
 * 读档后调 popOpsRestore(存档里的 cross.popops326，旧档传
 * undefined)。来客影响只接一处：storeops/storeops.js 的
 * storeOpsTrafficFactor 里、等位安抚那一行旁加
 *   try { if (typeof popTrafficFactor === 'function') {
 *     var _popF = popTrafficFactor(store, d);
 *     if (typeof _popF === 'number' && isFinite(_popF) && _popF > 0) f *= _popF;
 *   } } catch (e) {}
 * 不要再去 sim.js / abBrandTrafficFactor / 顾客需求基数另乘
 * 一截，同一批街坊客人只算一遍；本文件自身已封顶
 * 0.94–1.06，集成处不要再叠一层封顶。调研与调整的钱只经
 * GAME.mut.money.spend 一处真扣、过大额聚合门，不另记营收。 */
var _popParams = {
  factorFloor: 0.94,       /* 街坊来客系数下限，封顶只压 6% */
  factorCap: 1.06,         /* 街坊来客系数上限，封顶只抬 6% */
  envCap: 0.025,           /* 天气/节假日等环境差最多再挪 2.5 个百分点 */
  adjustBase: 0.01,        /* 按街坊口味调整后，来客保底多 1% */
  adjustFitGain: 0.03,     /* 业态越对街坊口味，再多至多 3% */
  surveyBase: 3000,        /* 居民调研：底子 3000 元 + 按周边人数 */
  surveyPerWan: 350,       /* 周边每多一万人，调研多花 350 元 */
  surveyDays: 3,           /* 调研等 3 天出结果，人多的商圈多等 1 天 */
  surveyFreshDays: 90,     /* 调研结果管 90 天，过期可再做一轮 */
  adjustBaseCost: 800,     /* 按口味调整：底子 800 元 + 按座位 */
  adjustPerSeat: 6,        /* 每座 6 元（换主推牌、套餐牌、时段排班） */
  adjustDays: 30,          /* 一轮调整管 30 天，到期回落、可续 */
  adjustRenewWindow: 7,    /* 还剩 7 天内可以提前续下一轮 */
  areaCap: 120, storeCap: 160, logCap: 40,
};
var _popMsg = '';
function _popNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _popClamp01(v) { return _popNum(v, 0, 1, 0); }
function _popBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _popDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _popDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _popMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _popEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _popCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _popStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_popBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _popStoreById(id) {
  if (_popBadId(id)) return null;
  var found = null;
  _popStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _popOpen(s) {
  return !!s && s.status !== '已关店' && s.status !== '停业整顿' && s.status !== '装修中' && s.status !== 'closed';
}
function _popSeats(s) {
  return (s && typeof s.seats === 'number' && isFinite(s.seats) && s.seats > 0)
    ? Math.min(1000, Math.floor(s.seats)) : 60;
}
function _popHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* 同一片商圈的确定性小偏差：-1..1，同一商圈恒定，不掷骰子。 */
function _popJitter(key, salt) {
  return ((_popHash(key + '|' + salt) % 2001) - 1000) / 1000;
}
function _popOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _popHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.popops326 && typeof GAME.state.cross.popops326 === 'object' && !Array.isArray(GAME.state.cross.popops326)); } catch (e) { return false; }
}
function _popBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, surveys: {}, adjusts: {},
    stats: { surveys: 0, adjusts: 0, costTotal: 0 }, log: [] };
}
/* 坏档清洗：原型键、天文数、假调研假调整收回界内。
 * 只清洗已有状态、不给旧档添新格（只看不落键）。 */
function _popClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _popDay();
  st.v = 1;
  st.seq = Math.round(_popNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_popNum(st.engagedDay, 0, 100000, 0)));
  var surveys = {};
  var rawS = (st.surveys && typeof st.surveys === 'object' && !Array.isArray(st.surveys)) ? st.surveys : {};
  Object.keys(rawS).slice(0, 400).forEach(function (k) {
    if (_popBadId(k) || Object.keys(surveys).length >= _popParams.areaCap) return;
    var r = rawS[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var start = Math.min(today, Math.round(_popNum(r.startDay, 0, 100000, 0)));
    surveys[k] = {
      city: String(r.city || '').slice(0, 20), zone: String(r.zone || '').slice(0, 40),
      startDay: start,
      doneDay: Math.round(_popNum(r.doneDay, start, start + 14, start + _popParams.surveyDays)),
      cost: Math.round(_popNum(r.cost, 0, 100000, 0)),
      notified: r.notified ? 1 : 0,
    };
  });
  st.surveys = surveys;
  var adjusts = {};
  var rawA = (st.adjusts && typeof st.adjusts === 'object' && !Array.isArray(st.adjusts)) ? st.adjusts : {};
  Object.keys(rawA).slice(0, 400).forEach(function (k) {
    if (_popBadId(k) || Object.keys(adjusts).length >= _popParams.storeCap) return;
    var r = rawA[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var start = Math.min(today, Math.round(_popNum(r.startDay, 0, 100000, 0)));
    adjusts[k] = {
      startDay: start,
      /* 续轮管到旧到期日之后三十天：上限按今天算（临到期续最多
       * 管到今天之后三十七天），不能按首轮开始日算，否则续的
       * 日子会被下一次清洗截掉大半、钱白花。 */
      untilDay: Math.round(_popNum(r.untilDay, start, today + _popParams.adjustDays + _popParams.adjustRenewWindow, start + _popParams.adjustDays)),
      cost: Math.round(_popNum(r.cost, 0, 100000, 0)),
      fit: Math.round(_popClamp01(r.fit) * 1000) / 1000,
      expiredNotified: r.expiredNotified ? 1 : 0,
    };
  });
  st.adjusts = adjusts;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    surveys: Math.round(_popNum(stats.surveys, 0, 100000, 0)),
    adjusts: Math.round(_popNum(stats.adjusts, 0, 100000, 0)),
    costTotal: Math.round(_popNum(stats.costTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _popParams.logCap).map(function (x) { return { day: Math.round(_popNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) }; });
  return st;
}
function _popPeek() {
  if (!_popHasState()) return null;
  try { return _popClean(GAME.state.cross.popops326); } catch (e) { return null; }
}
function _popEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_popHasState()) GAME.state.cross.popops326 = _popBlank(_popDay());
  return _popClean(GAME.state.cross.popops326);
}
/* 读档后以存档为准：传存档里的 popops326，旧档传 undefined 删掉残留。 */
function popOpsRestore(saved) {
  if (arguments.length === 0) return _popPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.popops326 = _popClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.popops326;
  }
  return _popPeek();
}
function _popLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _popParams.logCap) st.log.length = _popParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '经营'); } catch (e) {}
}
function _popSpend(amount, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'popops326', id: String(storeId == null ? '' : storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _popGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _popMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _popGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _popGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 街坊画像：商圈定大盘，属性互相咬合 ---------- */
var _popZoneTypes = [
  { id: 'campus', name: '大学城边', keys: ['大学', '下沙', '五角场', '学生'],
    youth: 0.62, income: 0.38, office: 0.16, family: 0.12, scaleWan: 6 },
  { id: 'office', name: '写字楼片区', keys: ['陆家嘴', '福田中心', '科技园', '高新', '滨江', '金融', 'CBD', '写字楼'],
    youth: 0.45, income: 0.78, office: 0.62, family: 0.18, scaleWan: 9 },
  { id: 'transit', name: '交通枢纽边', keys: ['交通枢纽', '虹桥', '车站', '机场', '枢纽'],
    youth: 0.42, income: 0.55, office: 0.30, family: 0.20, scaleWan: 5 },
  { id: 'oldtown', name: '老城街坊', keys: ['上下九', '东门', '北京路', '老城', '西单', '江南西'],
    youth: 0.34, income: 0.48, office: 0.22, family: 0.36, scaleWan: 6 },
  { id: 'residential', name: '居民社区', keys: ['社区', '客村', '员村', '同和', '嘉禾', '市桥', '闵行', '通州', '宝安', '龙岗', '大沙地', '新塘', '白云'],
    youth: 0.38, income: 0.52, office: 0.28, family: 0.46, scaleWan: 7 },
  { id: 'commercial', name: '繁华商圈', keys: ['天河', '静安寺', '徐家汇', '三里屯', '湖滨', '太古里', '春熙路', '海岸城', '东山口', '大悦城', '中关村', '望京', '西湖'],
    youth: 0.52, income: 0.66, office: 0.36, family: 0.24, scaleWan: 8 },
];
function _popZoneType(zone) {
  var z = String(zone || ''), found = null;
  _popZoneTypes.forEach(function (t) {
    if (found) return;
    t.keys.forEach(function (k) { if (!found && z.indexOf(k) >= 0) found = t; });
  });
  return found || { id: 'mixed', name: '街坊混居', youth: 0.42, income: 0.55, office: 0.30, family: 0.30, scaleWan: 5 };
}
function _popAreaKey(store) {
  var city = String((store && store.city) || '').slice(0, 20);
  var zone = String((store && store.zone) || '').slice(0, 40);
  return city + '|' + zone;
}
/* 品类偏好分：年龄/收入/家庭/上班族与所在城市一起决定，
 * 年轻人多火锅粉面就靠前，收入高日料西餐就靠前。 */
function _popCuisineScores(p, city) {
  var s = {
    '粤菜': 0.45 + p.family * 0.35 + (city === '广州' || city === '深圳' ? 0.25 : 0),
    '川湘菜': 0.35 + p.youth * 0.30 + (city === '成都' ? 0.35 : 0),
    '火锅': 0.30 + p.youth * 0.45 + p.family * 0.10,
    '粉面': 0.30 + p.youth * 0.25 + p.priceSens * 0.30,
    '快餐': 0.25 + p.office * 0.45 + p.priceSens * 0.15,
    '烘焙': 0.20 + p.youth * 0.25 + p.income * 0.20,
    '日料': 0.12 + p.income * 0.45 + p.youth * 0.10 + (city === '上海' ? 0.08 : 0),
    '西餐': 0.10 + p.income * 0.40 + p.office * 0.10 + (city === '上海' ? 0.08 : 0),
  };
  return Object.keys(s).map(function (k) { return { kind: k, score: Math.round(_popClamp01(s[k]) * 1000) / 1000 }; })
    .sort(function (a, b) { return b.score - a.score; });
}
var _popKindTicket = { '粤菜': 85, '川湘菜': 70, '火锅': 110, '粉面': 32, '快餐': 38, '烘焙': 45, '日料': 150, '西餐': 140 };
/* 一家店眼下的街坊画像（只读现算）：商圈定大盘，门店生意强度
 * 微调收入档；调研做完的商圈报准数，没做的报粗估区间。 */
function popProfileOf(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _popStoreById(storeOrId);
  if (!store) return null;
  var city = String(store.city || ''), zone = String(store.zone || '');
  var key = _popAreaKey(store);
  var t = _popZoneType(zone);
  var seats = _popSeats(store);
  var revenue = _popNum(store.revenue, 0, 10000000, 0);
  var revPerSeat = seats ? revenue / seats : 0;
  /* 生意越旺的店，门口人群的消费力多半越高——收入档跟着店况走一小截 */
  var income = _popClamp01(t.income + _popNum((revPerSeat - 90) / 600, -0.06, 0.08, 0) + _popJitter(key, 'inc') * 0.03);
  var youth = _popClamp01(t.youth + _popJitter(key, 'youth') * 0.04);
  var office = _popClamp01(t.office + _popJitter(key, 'office') * 0.03);
  var family = _popClamp01(t.family + _popJitter(key, 'family') * 0.03);
  var student = t.id === 'campus' ? 0.45 : _popClamp01(youth * 0.25 - 0.05);
  /* 属性互相咬合：收入高→对价格不敏感、开车来的多；
   * 年轻人多→外卖夜宵旺；上班族多→午市挤；家庭多→周末聚餐旺 */
  var priceSens = _popClamp01(0.92 - income * 0.62 + student * 0.28);
  var car = _popClamp01(0.10 + income * 0.42 - (t.id === 'transit' ? 0.10 : 0) - student * 0.12);
  var metro = _popClamp01(0.22 + office * 0.30 + (t.id === 'transit' ? 0.22 : 0) - car * 0.15);
  var walk = _popClamp01(1 - car - metro - 0.08);
  var bus = _popClamp01(1 - car - metro - walk);
  var takeout = _popClamp01(0.22 + youth * 0.48 + office * 0.18 - family * 0.14);
  var night = _popClamp01(0.12 + youth * 0.58 - family * 0.10);
  var avgSpend = Math.round(36 + income * 88 - student * 10);
  var scaleWan = Math.round((t.scaleWan * (1 + _popJitter(key, 'scale') * 0.15)) * 10) / 10;
  var p = {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: city, zone: zone, areaKey: key,
    zoneType: t.id, zoneName: t.name,
    zoneKnown: !!zone,
    youth: Math.round(youth * 1000) / 1000, income: Math.round(income * 1000) / 1000,
    office: Math.round(office * 1000) / 1000, family: Math.round(family * 1000) / 1000,
    student: Math.round(student * 1000) / 1000,
    priceSens: Math.round(priceSens * 1000) / 1000,
    car: Math.round(car * 1000) / 1000, metro: Math.round(metro * 1000) / 1000,
    walk: Math.round(walk * 1000) / 1000, bus: Math.round(bus * 1000) / 1000,
    takeout: Math.round(takeout * 1000) / 1000, night: Math.round(night * 1000) / 1000,
    avgSpend: avgSpend, scaleWan: scaleWan,
    incomeName: income >= 0.72 ? '收入偏高' : income >= 0.58 ? '收入中上' : income >= 0.45 ? '收入中等' : '收入偏紧',
    ageName: youth >= 0.55 ? '年轻人多' : youth >= 0.44 ? '中青年为主' : family >= 0.40 ? '家庭住户多' : '年龄偏长',
    priceName: priceSens >= 0.62 ? '对价格敏感' : priceSens >= 0.45 ? '价格适中就好' : '不太计较价格',
  };
  p.cuisines = _popCuisineScores(p, city);
  p.topKinds = p.cuisines.slice(0, 3).map(function (c) { return c.kind; });
  /* 业态对不对街坊口味：进了偏好前三、价格带贴得上，契合就高 */
  var kind = String(store.kind || '');
  var rank = p.topKinds.indexOf(kind);
  var kindFit = rank === 0 ? 0.92 : rank > 0 ? 0.72 : kind ? 0.45 : 0.55;
  var ticket = _popKindTicket[kind] || 70;
  var priceFit = _popClamp01(1 - Math.abs(ticket - avgSpend) / 160);
  p.kind = kind;
  p.fit = Math.round(_popClamp01(kindFit * 0.65 + priceFit * 0.35) * 1000) / 1000;
  var st = _popPeek();
  var sv = st ? st.surveys[key] : null;
  /* 所问的日子（不传为今天）：回看过去或推演将来时，调研与
   * 调整期都按那一天判，不拿今天的状态串过去。 */
  var today = (day == null) ? _popDay() : Math.round(_popNum(day, 0, 100000, _popDay()));
  p.surveyed = !!(sv && today >= sv.doneDay);
  p.surveyPending = !!(sv && today < sv.doneDay);
  p.surveyDoneDay = sv ? sv.doneDay : null;
  p.surveyFresh = !!(sv && today >= sv.doneDay && today - sv.doneDay <= _popParams.surveyFreshDays);
  /* 没调研报宽区间，调研完报窄区间——准不准明说，不装准 */
  var spread = p.surveyed ? 0.12 : 0.35;
  p.scaleLowWan = Math.round(scaleWan * (1 - spread) * 10) / 10;
  p.scaleHighWan = Math.round(scaleWan * (1 + spread) * 10) / 10;
  var adj = st ? st.adjusts[String(store.id)] : null;
  p.adjusting = !!(adj && today >= adj.startDay && today <= adj.untilDay);
  p.adjustUntilDay = adj ? adj.untilDay : null;
  return p;
}
/* 调研后才给的明说建议：主推什么、价格带放哪、哪个时段使劲。
 * 只摆给老板看，不自动改价、不自动改菜单。 */
function _popHints(p) {
  if (!p || !p.surveyed) return [];
  var hints = [];
  hints.push('街坊最爱' + p.topKinds[0] + '，其次' + p.topKinds[1] + '、' + p.topKinds[2] +
    '；本店业态' + (p.kind || '未登记') + (p.topKinds.indexOf(p.kind) >= 0 ? '正对口味，主推牌往这上面靠。' : '不在街坊前三，主推里带一道' + p.topKinds[0] + '招牌菜引人进门。'));
  hints.push('街坊一顿饭人均约 ' + _popMoney(p.avgSpend) + '，' + p.priceName +
    '；套餐价格带放在 ' + _popMoney(Math.round(p.avgSpend * 0.8)) + '–' + _popMoney(Math.round(p.avgSpend * 1.2)) + ' 最顺，改不改价老板自己定。');
  if (p.office >= 0.45) hints.push('上班族多，工作日午市最挤，出餐速度与午市套餐是命门，周末反而清淡。');
  if (p.night >= 0.42) hints.push('年轻人多，夜宵与外卖旺，晚档别太早收，外卖打包要跟得上。');
  if (p.family >= 0.38) hints.push('家庭住户多，周末一家人下馆子的多，大桌与儿童餐椅备齐。');
  if (p.car >= 0.38) hints.push('开车来的街坊多，门口停车与代客泊车招牌比传单管用；路上堵的日子来客会掉一截。');
  else if (p.walk >= 0.38) hints.push('步行来的街坊多，雨天来客掉得狠，门口雨棚与热汤试吃能留住人。');
  else if (p.metro >= 0.38) hints.push('坐地铁来的街坊多，地铁口方向的招牌与出站时段的迎宾最划算。');
  return hints;
}

/* ---------- 环境差：只算这片街坊与别处不一样的那一截 ---------- */
function _popWeather(city, day) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxForecast === 'function') {
      var w = DynCity.wxForecast(day, { city: city || '广州' });
      if (w) return { weather: String(w), known: true };
    }
  } catch (e) {}
  return { weather: '', known: false };
}
function _popHoliday(day) {
  var dt;
  try { dt = (typeof gameDate === 'function') ? gameDate(day) : new Date(2026, 4, 4 + (day - 1)); }
  catch (e) { dt = new Date(2026, 4, 4 + (day - 1)); }
  var m = dt.getMonth() + 1, d = dt.getDate(), wd = dt.getDay();
  var holiday = (m === 10 && d <= 7) || (m === 1 && d >= 28) || (m === 2 && d <= 4) || (m === 5 && d <= 5);
  return { date: dt, monthDay: d, weekend: wd === 0 || wd === 6, holiday: holiday };
}
function _popPromoRunning(day) {
  try { if (typeof groupbuyTrafficBonus === 'function' && (+groupbuyTrafficBonus(day) || 0) > 0) return true; } catch (e) {}
  try { if (typeof abBrandCampaignRunning === 'function' && abBrandCampaignRunning(day)) return true; } catch (e) {}
  return false;
}
function _popCongestion(p, day, weather, holiday) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.congestionIndex === 'function') {
      var c = +DynCity.congestionIndex({ hour: 12, flow: 0.6, weather: weather || 'sun', holiday: !!holiday });
      if (isFinite(c)) return { level: _popClamp01(c), known: true };
    }
  } catch (e) {}
  return { level: 0, known: false };
}
/* 今天这片街坊的需求热度与环境差（只读）：热度 0–100 摆给老板
 * 看，环境差是将来咬进来客的那一小截，封顶 ±2.5 个百分点。
 * 大盘天气/节假日涨落既有来客账已算，这里不重复。 */
function popDemandOf(storeOrId, day) {
  var d = (day == null) ? _popDay() : Math.round(_popNum(day, 0, 100000, _popDay()));
  var p = popProfileOf(storeOrId, d);
  if (!p) return null;
  var wx = _popWeather(p.city, d);
  var cal = _popHoliday(d);
  var promo = _popPromoRunning(d);
  var cong = _popCongestion(p, d, wx.weather, cal.holiday);
  var parts = [];
  var env = 0;
  if (wx.known) {
    if (wx.weather === 'rain' || wx.weather === 'storm' || wx.weather === 'snow') {
      var rainCut = -(p.walk * 0.035 + (wx.weather === 'storm' ? 0.008 : 0));
      env += rainCut;
      parts.push({ name: wx.weather === 'storm' ? '暴雨' : wx.weather === 'snow' ? '下雪' : '下雨',
        delta: rainCut, text: '步行来的街坊多，雨雪天出门吃饭的人少一截' });
    } else if (wx.weather === 'heat') {
      var heatUp = p.night * 0.018;
      env += heatUp;
      parts.push({ name: '高温', delta: heatUp, text: '天热，街坊晚上出来吃夜宵喝冰饮的多' });
    } else if (wx.weather === 'cold') {
      var coldUp = (p.kind === '火锅' ? 0.016 : p.family * 0.008);
      env += coldUp;
      parts.push({ name: '寒潮', delta: coldUp, text: p.kind === '火锅' ? '天冷，街坊想吃火锅暖身子' : '天冷，街坊更愿意就近下馆子' });
    } else if (wx.weather === 'fog') {
      var fogCut = -p.car * 0.015;
      env += fogCut;
      parts.push({ name: '大雾', delta: fogCut, text: '雾大，开车来的街坊出门谨慎' });
    }
  }
  if (cal.holiday) {
    var holUp = p.family * 0.03 + (p.zoneType === 'commercial' || p.zoneType === 'oldtown' ? 0.008 : 0) - p.office * 0.02;
    env += holUp;
    parts.push({ name: '节假日', delta: holUp, text: p.office >= 0.45 ? '放假写字楼空了，上班族那截客人没了' : '放假街坊一家人出来吃饭的多' });
  } else if (cal.weekend) {
    var wkDelta = p.family * 0.028 + p.youth * 0.008 - p.office * 0.032;
    env += wkDelta;
    parts.push({ name: '周末', delta: wkDelta, text: p.office >= 0.45 ? '周末写字楼清净，午市那截客人不在' : '周末街坊出来逛吃的多' });
  } else if (p.office >= 0.45) {
    env += 0.008;
    parts.push({ name: '工作日', delta: 0.008, text: '上班族都在，午市是这片街坊最旺的时候' });
  }
  /* 发薪旬：多数单位月中前后发工资，街坊手头松一截（按日期推导） */
  if (cal.monthDay >= 10 && cal.monthDay <= 16) {
    var payUp = 0.006 + (1 - p.income) * 0.008;
    env += payUp;
    parts.push({ name: '发薪旬', delta: payUp, text: '月中前后街坊刚发工资，下馆子舍得一截' });
  }
  if (promo) {
    var promoUp = p.priceSens * 0.012;
    env += promoUp;
    parts.push({ name: '店里促销', delta: promoUp, text: '这片街坊对价格敏感，促销一喊来得比别处齐' });
  }
  if (cong.known && cong.level >= 0.55) {
    var congDelta = -cong.level * p.car * 0.03 + (p.walk >= 0.38 ? 0.004 : 0);
    env += congDelta;
    parts.push({ name: '路上拥堵', delta: congDelta, text: p.car >= 0.38 ? '路上堵，开车来的街坊改天再来' : '路上堵，街坊改成就近步行下馆子' });
  }
  env = _popNum(env, -_popParams.envCap, _popParams.envCap, 0);
  var heat = Math.round(_popNum(50 + env * 900 + (p.fit - 0.6) * 30, 2, 98, 50));
  return {
    storeId: p.storeId, day: d, dateTxt: _popDate(d),
    weather: wx.weather, weatherKnown: wx.known,
    weekend: cal.weekend, holiday: cal.holiday, promo: promo,
    congestion: cong.known ? Math.round(cong.level * 100) / 100 : null,
    envDelta: Math.round(env * 10000) / 10000,
    heat: heat,
    heatName: heat >= 68 ? '街坊需求旺' : heat >= 54 ? '街坊需求偏旺' : heat >= 44 ? '街坊需求平稳' : '街坊需求偏淡',
    parts: parts.map(function (x) {
      return { name: x.name, deltaPct: Math.round(x.delta * 1000) / 10, text: x.text };
    }),
    profile: p,
  };
}
function _popClampFactor(f) {
  return Math.round(_popNum(f, _popParams.factorFloor, _popParams.factorCap, 1) * 10000) / 10000;
}
/* 因果单一出口：按街坊口味调整过的店，调整期内来客按契合度
 * 与今天的环境差增减，封顶 0.94–1.06；没调研没调整、调整
 * 到期、关了的店恒为 1，开局与旧档零变化。 */
function popTrafficFactor(storeOrId, day) {
  var st = _popPeek();
  if (!st) return 1;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _popStoreById(storeOrId);
  if (!store || _popBadId(store.id) || !_popOpen(store)) return 1;
  var adj = st.adjusts[String(store.id)];
  if (!adj) return 1;
  var d = (day == null) ? _popDay() : Math.round(_popNum(day, 0, 100000, _popDay()));
  if (d < adj.startDay || d > adj.untilDay) return 1;
  var demand = popDemandOf(store, d);
  if (!demand) return 1;
  var base = _popParams.adjustBase + adj.fit * _popParams.adjustFitGain;
  return _popClampFactor(1 + base + demand.envDelta);
}

/* ---------- 老板亲手：调研、按口味调整 ---------- */
function popSurveyQuote(storeId) {
  var store = _popStoreById(storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再定。' };
  var p = popProfileOf(store);
  var today = _popDay();
  var cost = Math.round((_popParams.surveyBase + p.scaleWan * _popParams.surveyPerWan) / 100) * 100;
  var days = _popParams.surveyDays + (p.scaleWan >= 8 ? 1 : 0);
  var can = true, reason = '';
  if (!_popOpen(store)) { can = false; reason = p.storeName + '眼下没在营业，街坊调研等开起来再做。'; }
  else if (p.surveyPending) { can = false; reason = '这片商圈的调研正在做，' + _popDate(p.surveyDoneDay) + '出结果，别重复花钱。'; }
  else if (p.surveyFresh) { can = false; reason = '这片商圈刚调研过，结果还新鲜，' + _popDate(p.surveyDoneDay + _popParams.surveyFreshDays) + '之后再做下一轮。'; }
  return {
    ok: true, can: can, reason: reason, today: today,
    storeId: store.id, storeName: p.storeName, city: p.city, zone: p.zone,
    areaKey: p.areaKey, cost: cost, days: days, doneDay: today + days,
    doneTxt: _popDate(today + days), profile: p,
  };
}
function popSurveyDo(storeId, opts) {
  opts = _popOpts(opts);
  var q = popSurveyQuote(storeId);
  if (!q.ok) return q;
  var what = '给' + q.storeName + '周边做居民调研';
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _popCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _popMoney(cash) + '，' + what + '要 ' + _popMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _popGate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = '居民调研：' + q.storeName + '周边' + (q.zone || q.city) + '街坊画像与口味偏好';
  if (!_popSpend(q.cost, why, q.storeId)) {
    _popGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _popGateCommit(opts);
  var st = _popEnsure();
  st.seq++;
  st.surveys[q.areaKey] = { city: q.city, zone: q.zone, startDay: q.today,
    doneDay: q.doneDay, cost: q.cost, notified: 0 };
  st.stats.surveys++;
  st.stats.costTotal += q.cost;
  var text = what + '安排上了：请人挨家挨户问街坊爱吃什么、人均舍得花多少、怎么出门，花了 ' +
    _popMoney(q.cost) + '，' + q.doneTxt + '出结果。结果出来前街坊画像还是粗估，来客一分不变。';
  _popLog(st, q.today, text);
  return { ok: true, storeId: q.storeId, cost: q.cost, days: q.days,
    doneDay: q.doneDay, doneTxt: q.doneTxt, msg: '✔ ' + text };
}
function popAdjustQuote(storeId) {
  var store = _popStoreById(storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再定。' };
  var p = popProfileOf(store);
  var today = _popDay();
  var cost = _popParams.adjustBaseCost + _popSeats(store) * _popParams.adjustPerSeat;
  var st = _popPeek();
  var adj = st ? st.adjusts[String(store.id)] : null;
  var renewing = !!(adj && today <= adj.untilDay);
  var untilDay = renewing ? adj.untilDay + _popParams.adjustDays : today + _popParams.adjustDays - 1;
  var can = true, reason = '';
  if (!_popOpen(store)) { can = false; reason = p.storeName + '眼下没在营业，调整等开起来再办。'; }
  else if (!p.surveyed) {
    can = false;
    reason = p.surveyPending
      ? '调研结果还没出来（' + _popDate(p.surveyDoneDay) + '），先看清街坊口味再调整，别瞎改。'
      : '还没做过居民调研，街坊口味只是粗估；先花钱调研看准了，再按口味调整。';
  } else if (adj && today <= adj.untilDay && adj.untilDay - today > _popParams.adjustRenewWindow) {
    can = false;
    reason = p.storeName + '正按街坊口味调整着（管到' + _popDate(adj.untilDay) + '），还剩 ' +
      (adj.untilDay - today) + ' 天，临到期再续，别重复花钱。';
  }
  var gainPct = Math.round((_popParams.adjustBase + p.fit * _popParams.adjustFitGain) * 1000) / 10;
  return {
    ok: true, can: can, reason: reason, today: today,
    storeId: store.id, storeName: p.storeName, cost: cost,
    fit: p.fit, gainPct: gainPct, renewing: renewing,
    untilDay: untilDay, untilTxt: _popDate(untilDay),
    hints: _popHints(p), profile: p,
  };
}
function popAdjustDo(storeId, opts) {
  opts = _popOpts(opts);
  var q = popAdjustQuote(storeId);
  if (!q.ok) return q;
  var what = '按街坊口味调整' + q.storeName;
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _popCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _popMoney(cash) + '，' + what + '要 ' + _popMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _popGate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = '按街坊口味调整：' + q.storeName + '换主推牌与套餐、时段排班跟街坊走';
  if (!_popSpend(q.cost, why, q.storeId)) {
    _popGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _popGateCommit(opts);
  var st = _popEnsure();
  st.seq++;
  var prev = st.adjusts[String(q.storeId)];
  st.adjusts[String(q.storeId)] = {
    startDay: (prev && q.today <= prev.untilDay) ? prev.startDay : q.today,
    untilDay: q.untilDay, cost: q.cost, fit: q.fit, expiredNotified: 0,
  };
  st.stats.adjusts++;
  st.stats.costTotal += q.cost;
  var text = what + '办完了：主推牌、套餐与时段安排都跟街坊口味走，花了 ' + _popMoney(q.cost) +
    '，管到' + q.untilTxt + '。街坊认这套，来客约多 ' + q.gainPct +
    '%（天气节假日还会再挪一小截，至多多 6%）；价格没动，改不改价老板自己定。';
  _popLog(st, q.today, text);
  return { ok: true, storeId: q.storeId, cost: q.cost, fit: q.fit,
    gainPct: q.gainPct, untilDay: q.untilDay, untilTxt: q.untilTxt, msg: '✔ ' + text };
}
/* 日界/懒结算：调研出结果、调整到期各提醒一次，重复调不重复
 * 记；没动过这摊事直接返回不落键。 */
function popOpsTick(day) {
  var out = { surveysDone: 0, adjustsExpired: 0 };
  if (!_popHasState()) return out;
  var today = (day == null) ? _popDay() : Math.round(_popNum(day, 0, 100000, _popDay()));
  var st = _popEnsure();
  if (!st) return out;
  Object.keys(st.surveys).forEach(function (k) {
    var sv = st.surveys[k];
    if (today >= sv.doneDay && !sv.notified) {
      sv.notified = 1;
      out.surveysDone++;
      var store = _popStores().filter(function (s) { return _popAreaKey(s) === k; })[0];
      var p = store ? popProfileOf(store) : null;
      _popLog(st, sv.doneDay, (sv.city || '') + (sv.zone || '') + '居民调研出结果了：' +
        (p ? '街坊' + p.ageName + '、' + p.incomeName + '、' + p.priceName + '，最爱' + p.topKinds[0] +
          '，一顿饭人均约 ' + _popMoney(p.avgSpend) + '。' : '') +
        '画像换成准数了，按口味调整的建议摆在周边居民卡上，调不调老板亲手定。');
    }
  });
  Object.keys(st.adjusts).forEach(function (k) {
    var adj = st.adjusts[k];
    if (today > adj.untilDay && !adj.expiredNotified) {
      adj.expiredNotified = 1;
      out.adjustsExpired++;
      var store = _popStoreById(k);
      _popLog(st, adj.untilDay + 1, (store ? String(store.name || '门店') : '门店') +
        '按街坊口味的调整到期了，主推牌还是那套，但街坊那截多出来的来客回落了；想接着吃这口，续一轮调整。');
    }
  });
  return out;
}
/* 一屏读数（只读）：每家营业门店的街坊画像、今天需求热度、
 * 调研与调整眼下能不能办。不落键。 */
function popOpsView() {
  var today = _popDay();
  var st = _popPeek();
  var rows = _popStores().filter(_popOpen).map(function (s) {
    var p = popProfileOf(s);
    var demand = popDemandOf(s, today);
    return {
      storeId: s.id, storeName: p.storeName, city: p.city, zone: p.zone,
      zoneName: p.zoneName, zoneKnown: p.zoneKnown, kind: p.kind,
      ageName: p.ageName, incomeName: p.incomeName, priceName: p.priceName,
      youth: p.youth, income: p.income, office: p.office, family: p.family,
      priceSens: p.priceSens, car: p.car, metro: p.metro, walk: p.walk, bus: p.bus,
      takeout: p.takeout, night: p.night, avgSpend: p.avgSpend,
      scaleLowWan: p.scaleLowWan, scaleHighWan: p.scaleHighWan,
      topKinds: p.topKinds, fit: p.fit,
      surveyed: p.surveyed, surveyPending: p.surveyPending,
      surveyDoneTxt: p.surveyDoneDay == null ? '' : _popDate(p.surveyDoneDay),
      adjusting: p.adjusting,
      adjustUntilTxt: p.adjustUntilDay == null ? '' : _popDate(p.adjustUntilDay),
      factor: popTrafficFactor(s, today),
      heat: demand.heat, heatName: demand.heatName, envParts: demand.parts,
      hints: _popHints(p),
      surveyQuote: popSurveyQuote(s.id),
      adjustQuote: popAdjustQuote(s.id),
    };
  });
  rows.sort(function (a, b) { return b.heat - a.heat; });
  var stats = st ? st.stats : { surveys: 0, adjusts: 0, costTotal: 0 };
  return {
    today: today, dateTxt: _popDate(today), engaged: !!st,
    stores: rows,
    surveyedCount: rows.filter(function (r) { return r.surveyed; }).length,
    adjustingCount: rows.filter(function (r) { return r.adjusting; }).length,
    stats: stats,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function popOpsKpis() {
  var v = popOpsView();
  return [
    ['摸清街坊的店', v.stores.length ? v.surveyedCount + ' / ' + v.stores.length + ' 家' : '没有营业门店'],
    ['按口味调整中', v.adjustingCount ? v.adjustingCount + ' 家' : '还没有'],
    ['今天最旺的街坊', v.stores.length ? v.stores[0].storeName + ' · 热度 ' + v.stores[0].heat : '暂无'],
    ['调研调整已花', v.stats.costTotal ? _popMoney(v.stats.costTotal) : '还没花过'],
  ];
}
function popOpsEffect() {
  var v = popOpsView();
  var byStore = {};
  v.stores.forEach(function (r) { if (r.factor !== 1) byStore[String(r.storeId)] = r.factor; });
  return { engaged: v.engaged, surveyed: v.surveyedCount,
    adjusting: v.adjustingCount, trafficByStore: byStore, stats: v.stats };
}

/* 周边居民卡：街坊画像、今天需求热度、调研与调整按钮摆在眼前。
 * 打开时先懒结算；没动过这摊事时只看不落键。 */
function popCardHTML() {
  popOpsTick();
  var v = popOpsView();
  var msg = _popMsg;
  _popMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var pct = function (x) { return Math.round(x * 100) + '%'; };
  var rows = v.stores.map(function (r) {
    var head = '<b>' + _popEsc(r.storeName) + '</b> <span class="pill">' + _popEsc(r.heatName) +
      ' · 热度 ' + r.heat + '</span><br>' +
      '<small style="color:var(--mut)">' + _popEsc(r.city) +
      (r.zoneKnown ? ' · ' + _popEsc(r.zone) : ' · 商圈暂缺，只按城市与店况粗估') +
      '（' + _popEsc(r.zoneName) + '）· 步行一刻钟圈约 ' + r.scaleLowWan + '–' + r.scaleHighWan +
      ' 万人（' + (r.surveyed ? '调研数' : '估算') + '）</small>' +
      '<div style="height:8px;border:1px solid var(--line,#888);border-radius:4px;margin-top:4px;overflow:hidden" aria-hidden="true">' +
      '<div style="height:100%;width:' + r.heat + '%;background:var(--acc,#F5C86B)"></div></div>';
    var profile = '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:4px">' +
      '街坊画像：' + _popEsc(r.ageName) + '（年轻人约' + pct(r.youth) + '）· ' + _popEsc(r.incomeName) +
      ' · ' + _popEsc(r.priceName) + ' · 一顿饭人均约 ' + _popMoney(r.avgSpend) + '<br>' +
      '上班族约' + pct(r.office) + ' · 家庭住户约' + pct(r.family) + ' · 爱点外卖约' + pct(r.takeout) +
      ' · 夜宵旺度' + pct(r.night) + '<br>' +
      '出门方式：开车' + pct(r.car) + ' · 地铁' + pct(r.metro) + ' · 步行' + pct(r.walk) + ' · 公交' + pct(r.bus) +
      '<br>街坊最爱：' + _popEsc(r.topKinds.join('、')) +
      (r.kind ? '（本店业态' + _popEsc(r.kind) + '，契合 ' + Math.round(r.fit * 100) + ' 分）' : '') +
      (r.surveyed ? '' : '——没调研前是粗估，调研后换准数') + '</div>';
    var envTxt = r.envParts.length
      ? '<div style="font-size:11.5px;font-weight:700;line-height:1.7;margin-top:2px">今天：' +
        r.envParts.map(function (x) {
          return _popEsc(x.name) + '（' + (x.deltaPct > 0 ? '+' : '') + x.deltaPct + '%）' + _popEsc(x.text);
        }).join('；') + '。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">今天街坊出门吃饭的劲头平稳。</div>';
    var hints = r.hints.length
      ? '<div style="font-size:11.5px;font-weight:700;line-height:1.7;margin-top:2px">' +
        r.hints.map(function (h) { return '· ' + _popEsc(h); }).join('<br>') + '</div>'
      : '';
    var _popDeltaPct = Math.round((r.factor - 1) * 100);
    var _popDeltaTxt = _popDeltaPct > 0 ? '今天街坊来客约多 ' + _popDeltaPct + '%'
      : _popDeltaPct < 0 ? '今天街坊来客约少 ' + (-_popDeltaPct) + '%'
      : '今天街坊来客和平时差不多';
    var status = r.adjusting
      ? '<div style="font-size:11.5px;font-weight:700;margin-top:2px">正按街坊口味调整着，管到' +
        _popEsc(r.adjustUntilTxt) + '，' + _popDeltaTxt + '。</div>'
      : r.surveyPending
        ? '<div style="font-size:11.5px;font-weight:700;margin-top:2px">居民调研正在做，' +
          _popEsc(r.surveyDoneTxt) + '出结果。</div>'
        : '';
    var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);';
    var sq = r.surveyQuote, aq = r.adjustQuote;
    var btns = '';
    btns += sq.can
      ? '<button class="actBtn" data-pop-survey="' + _popEsc(String(r.storeId)) + '" aria-pressed="false" style="' + btnStyle + '">' +
        '做居民调研 · 花 ' + _popMoney(sq.cost) + ' · ' + sq.days + ' 天出结果</button>'
      : '<button class="actBtn" disabled aria-pressed="false" style="' + btnStyle + '">✕ 做居民调研 · 花 ' + _popMoney(sq.cost) + '</button>';
    btns += aq.can
      ? '<button class="actBtn" data-pop-adjust="' + _popEsc(String(r.storeId)) + '" aria-pressed="false" style="' + btnStyle +
        'border:2px solid var(--acc,#F5C86B);font-weight:800;">' +
        (aq.renewing ? '续一轮按口味调整' : '按街坊口味调整') + ' · 花 ' + _popMoney(aq.cost) +
        ' · 来客约多 ' + aq.gainPct + '%</button>'
      : '<button class="actBtn" disabled aria-pressed="false" style="' + btnStyle + '">✕ 按街坊口味调整 · 花 ' + _popMoney(aq.cost) + '</button>';
    var whyNot = [sq.can ? '' : '调研：' + sq.reason, aq.can ? '' : '调整：' + aq.reason]
      .filter(Boolean).join('<br>');
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<div>' + head + '</div>' + profile + envTxt + hints + status +
      '<div style="margin-top:6px">' + btns + '</div>' +
      (whyNot ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _popEsc(whyNot).replace(/&lt;br&gt;/g, '<br>') + '</div>' : '') +
      '</div>';
  }).join('');
  return '<div class="miniCard glass" id="popCard" style="margin-bottom:12px"><h4>周边居民</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('摸清街坊的店', v.stores.length ? v.surveyedCount + ' / ' + v.stores.length + ' 家' : '没有营业门店', '调研过的商圈画像是准数') +
    kpi('按口味调整中', v.adjustingCount ? v.adjustingCount + ' 家' : '还没有', '调整期内街坊来客多一截，至多多 6%') +
    kpi('今天最旺的街坊', v.stores.length ? _popEsc(v.stores[0].storeName) : '暂无',
      v.stores.length ? '需求热度 ' + v.stores[0].heat : '有营业门店后摆在这里') +
    kpi('调研调整已花', v.stats.costTotal ? _popMoney(v.stats.costTotal) : '还没花过', '调研等几天出结果，调整管一个月') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">每家店门口那圈街坊是什么样的人，决定了该主推什么、什么日子人多。没调研前画像是粗估、来客一分不变；花钱调研把街坊摸准，再亲手按口味调整门店，街坊那截来客才多起来。建议只摆给老板看，不自动改价。</div>' +
    '<div class="toolRow"><span class="cnt popMsg">' + _popEsc(msg) + '</span></div>' +
    (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，街坊的事等门店开起来再办。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _popEsc(_popDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _popConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function popOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _popMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-pop-survey]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-pop-survey');
      var q = popSurveyQuote(id);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_popConfirm('给' + q.storeName + '周边做居民调研，花 ' + _popMoney(q.cost) + '，' + q.doneTxt + '出结果。确认吗？')) return;
      var run = function (opts) { return popSurveyDo(id, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _popConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-pop-adjust]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-pop-adjust');
      var q = popAdjustQuote(id);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_popConfirm('按街坊口味调整' + q.storeName + '，花 ' + _popMoney(q.cost) + '，管到' + q.untilTxt +
        '，来客约多 ' + q.gainPct + '%。价格不动。确认吗？')) return;
      var run = function (opts) { return popAdjustDo(id, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _popConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 运营管理中心页挂载：把周边居民卡摆到眼前，按钮点完重画。 */
function popOpsMount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="popBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#popBox');
  var draw = function () {
    box.innerHTML = popCardHTML();
    popOpsBind(box, draw);
  };
  draw();
}
