/* ================= 店门口的街坊（sandbox/pop-near-ops.js）v3.35 B组 =================
 * 街坊构成摆的是整片商圈的样子，这一份摆的是店门口实实在在的
 * 人：选一家店，门口步行一刻钟圈里约十二位具名街坊一一摆在
 * 眼前——多大年纪、做什么营生、家里几口人、收入宽不宽裕、
 * 爱吃什么、对价格计不计较、常哪个时段来、跟本店熟不熟。
 *   ① 十二位街坊按既有街坊构成（读 popProfileOf 的上班族/
 *      学生/家庭/年轻人/收入/价格敏感，画像不在场时按商圈
 *      确定性派生粗构成并明说粗估）确定性生成：写字楼底下
 *      上班族多、大学城边学生多、居民社区带娃的与老人多。
 *      属性互相咬合不随机堆数——学生收入紧、对价格敏感、
 *      夜里出来；上班族收入中上、午市来；带娃的周末来；
 *      老人步行近、爱清淡、早晚来。同一家店同一天每次打开
 *      都是同一批人；日子久了跟本店慢慢熟起来，个把季度的
 *      工夫还会换一两张新面孔，不是一夜变样。
 *   ② 每人今日一句话日程：上班午餐、接娃顺路、夜宵、买菜
 *      回家，跟着日子（工作日/周末/节假日/发薪旬）与天气
 *      （读城里现成的天气账，读不到就不提天气）走。日程只
 *      摆给老板看清门口的人今天怎么过，不另造一本账——这
 *      些人平日本来就在既有来客里。
 *   ③ 老板亲手两件事二选一：街坊试吃日（门口摆试吃小摊，
 *      招还没进过门与对价格敏感的街坊尝一口）或熟客招呼
 *      （店员认人、热茶小菜招呼常客），真扣钱、管 7 天。
 *      来客增量只经 popNearTrafficClaim(store, day) 一处交
 *      出去认领：至多多 0.8 个百分点，没办、到期、关了的
 *      店恒为 0，开局与旧档零变化。本文件不直接乘任何账。
 *   ④ 防双计：认领的那一小截与巡店、结伴、人流是同一批门
 *      口客人，集成处只补差额、共用 0.94–1.06 总封顶（见
 *      下），不许在本文件之外再乘一遍。
 * 状态挂 GAME.state.cross.popnear335（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次办试吃/招呼才落键；
 * 旧档没有这一格照常打开。文案只写游戏世界里的事（门口是
 * 谁、今天怎么过、花多少钱管到哪天、来客约多几成），日期
 * 一律年月日，按钮不小于 44px。
 * 集成（集成组）：本文件排在 pop-flow-ops.js 之后拼入（无硬
 * 依赖，画像/天气都守卫读取，未拼入也不报错）。来客接线只
 * 改既有那一处出口：在 storeops 里乘
 * popFlowCombinedTrafficFactor(store, d)（或更早的结伴/街坊
 * 出口）的那一行，把系数改成「原系数 + popNearTrafficClaim
 * (store, d) 的差额」再压回 0.94–1.06，即
 *   var _pnBase = popFlowCombinedTrafficFactor(store, d);
 *   var _pnClaim = (typeof popNearTrafficClaim === 'function')
 *     ? popNearTrafficClaim(store, d) : 0;
 *   f *= Math.max(0.94, Math.min(1.06, _pnBase + _pnClaim));
 * 原系数已到 1.06 时认领一分不加（同一批客人只算一遍）；
 * 不要把认领当系数再乘一遍、不要另叠一层封顶。运营页摆
 * popNearCardHTML() 并 popNearBind 绑按钮，或
 * popNearMount(el, d) 一行（d.id 为 'ops'）；日界调
 * popNearTick(day) 一行（到期提醒，不调也不丢账，打开卡片
 * 会懒结算）；读档后调 popNearRestore(存档里的
 * cross.popnear335，旧档传 undefined)。试吃与招呼的钱只经
 * GAME.mut.money.spend 一处真扣、过大额聚合门，不另记营收。 */
var _pnearParams = {
  claimCap: 0.008,         /* 试吃/招呼来客增量至多多 0.8 个百分点 */
  rosterSize: 12,          /* 店门口摆约十二位具名街坊 */
  actDays: 7,              /* 一轮试吃/招呼管 7 天 */
  actRenewWindow: 2,       /* 还剩 2 天内可以续或换一件事 */
  storeCap: 160, logCap: 40,
};
var _pnearActs = [
  { id: 'tasting', name: '街坊试吃日', costBase: 400, costPerSeat: 3,
    when: '门口摆试吃小摊，招还没进过门、对价格敏感的街坊先尝一口' },
  { id: 'greeting', name: '熟客招呼', costBase: 250, costPerSeat: 2,
    when: '店员认人招呼、热茶小菜跟上，让常客觉得这家店记得自己' },
];
/* 六类门口街坊：营生、年纪、家里、时段、口味都跟着身份走，
 * 收入与价格敏感在生成时再与整片街坊构成咬合。 */
var _pnearKinds = [
  { id: 'student', name: '学生', jobs: ['在读大学生', '考研备考的学生', '职业学校学生'],
    ages: ['18–22岁', '20–24岁'], families: ['住宿舍', '与同学合租'],
    slot: '夜里与周末', slotId: 'night', incomeOff: -0.34, priceOff: 0.22,
    dietBias: ['粉面', '火锅', '川湘菜', '快餐'] },
  { id: 'office', name: '上班族', jobs: ['写字楼行政', '银行柜员', '软件工程师', '销售代表', '会计'],
    ages: ['26–35岁', '30–40岁'], families: ['单身独住', '小两口', '三口之家'],
    slot: '工作日午市', slotId: 'lunch', incomeOff: 0.14, priceOff: -0.04,
    dietBias: ['快餐', '川湘菜', '粤菜', '西餐'] },
  { id: 'parent', name: '带娃的街坊', jobs: ['小学老师', '护士', '超市店员', '全职照看孩子', '社区工作者'],
    ages: ['30–40岁', '35–45岁'], families: ['三口之家', '四口之家', '与老人同住'],
    slot: '傍晚与周末', slotId: 'evening', incomeOff: -0.02, priceOff: 0.08,
    dietBias: ['粤菜', '火锅', '烘焙', '粉面'] },
  { id: 'retiree', name: '退休街坊', jobs: ['退休教师', '退休工人', '退休医生'],
    ages: ['60–70岁', '65岁以上'], families: ['老两口', '与子女同住', '独住'],
    slot: '清早与傍晚', slotId: 'morning', incomeOff: -0.10, priceOff: 0.14,
    dietBias: ['粤菜', '粉面', '烘焙'] },
  { id: 'young', name: '年轻住户', jobs: ['设计师', '新媒体运营', '咖啡店店员', '自由撰稿人', '健身教练'],
    ages: ['23–30岁', '25–32岁'], families: ['单身独住', '与朋友合租', '小两口'],
    slot: '晚市与夜里', slotId: 'night', incomeOff: 0.02, priceOff: 0.02,
    dietBias: ['火锅', '日料', '川湘菜', '烘焙'] },
  { id: 'shopkeeper', name: '周边店主', jobs: ['便利店店主', '药店店员', '理发店师傅', '菜市场摊主', '打印店店主'],
    ages: ['35–45岁', '40–50岁'], families: ['三口之家', '小两口', '与老人同住'],
    slot: '午后空档与晚市', slotId: 'lunch', incomeOff: 0.04, priceOff: 0.10,
    dietBias: ['快餐', '粉面', '粤菜'] },
];
var _pnearSurnames = ['陈', '林', '黄', '张', '李', '王', '刘', '周', '吴', '郑', '何', '罗', '梁', '谢', '宋', '唐'];
var _pnearGiven = ['小梅', '建国', '晓彤', '子豪', '美玲', '志强', '佳怡', '浩然', '淑芬', '天宇',
  '若琳', '俊杰', '秀英', '嘉豪', '思远', '玉兰', '文博', '海燕', '子墨', '春花',
  '一鸣', '婉婷', '国强', '小雨', '泽宇', '丽华', '明轩', '雪儿', '大勇', '欣怡'];
var _pnearMsg = '';
var _pnearSel = null; /* 卡上眼下选的店，只记在眼前、不进存档 */
function _pnearNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _pnearClamp01(v) { return _pnearNum(v, 0, 1, 0); }
function _pnearBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _pnearDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _pnearDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _pnearMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _pnearEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _pnearCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _pnearStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_pnearBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _pnearStoreById(id) {
  if (_pnearBadId(id)) return null;
  var found = null;
  _pnearStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _pnearOpen(s) {
  /* 白名单：只有营业中算开门（缺失状态按旧档兼容）；筹备中、
   * 停业等未知状态一律不算营业。 */
  return !!s && (!s.status || s.status === '营业中');
}
function _pnearSeats(s) {
  return (s && typeof s.seats === 'number' && isFinite(s.seats) && s.seats > 0)
    ? Math.min(1000, Math.floor(s.seats)) : 60;
}
function _pnearHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
/* 确定性小偏差：同一家店同一位街坊恒定，不掷骰子。 */
function _pnearJitter(key, salt) {
  return ((_pnearHash(key + '|' + salt) % 2001) - 1000) / 1000;
}
function _pnearU(key, salt) { return (_pnearHash(key + '|' + salt) % 10000) / 10000; }
function _pnearOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _pnearAct(actId) {
  var found = null;
  _pnearActs.forEach(function (a) { if (a.id === actId) found = a; });
  return found;
}
function _pnearCalendar(day) {
  var dt;
  try { dt = (typeof gameDate === 'function') ? gameDate(day) : new Date(2026, 4, 4 + (day - 1)); }
  catch (e) { dt = new Date(2026, 4, 4 + (day - 1)); }
  var m = dt.getMonth() + 1, d = dt.getDate(), wd = dt.getDay();
  return {
    weekday: wd, friday: wd === 5, weekend: wd === 0 || wd === 6,
    holiday: (m === 10 && d <= 7) || (m === 1 && d >= 28) || (m === 2 && d <= 4) || (m === 5 && d <= 5),
    payday: d >= 10 && d <= 16,
  };
}
function _pnearWeather(city, day) {
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxForecast === 'function') {
      var w = DynCity.wxForecast(day, { city: city || '广州' });
      if (w) return String(w);
    }
  } catch (e) {}
  return '';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _pnearHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.popnear335 && typeof GAME.state.cross.popnear335 === 'object' && !Array.isArray(GAME.state.cross.popnear335)); } catch (e) { return false; }
}
function _pnearBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, programs: {},
    stats: { launches: 0, costTotal: 0 }, log: [] };
}
/* 坏档清洗：原型键、天文数、假活动（不认识的那件事、管到天荒
 * 地老）收回界内，多余的格子删掉。只清洗已有状态、不给旧档
 * 添新格（只看不落键）。 */
function _pnearClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _pnearDay();
  st.v = 1;
  st.seq = Math.round(_pnearNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_pnearNum(st.engagedDay, 0, 100000, 0)));
  var programs = {};
  var raw = (st.programs && typeof st.programs === 'object' && !Array.isArray(st.programs)) ? st.programs : {};
  var cleaned = [];
  Object.keys(raw).slice(0, 400).forEach(function (k) {
    if (_pnearBadId(k)) return;
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r) || !_pnearAct(r.act)) return;
    var start = Math.min(today, Math.round(_pnearNum(r.startDay, 0, 100000, 0)));
    var cost = Math.round(_pnearNum(r.cost, 0, 100000, 0));
    /* 没花过钱（或花的钱远低于办一轮的量级）的记录不算真办过：
     * 管期钳回首轮七天内，认领那边再按没付钱归零，不白给好处。
     * 真付过钱的续一轮管到旧到期日之后 7 天：上限按今天算
     * （临到期续最多管到今天之后 9 天），不能按首轮开始日算。 */
    var untilCap = cost >= 250
      ? today + _pnearParams.actDays + _pnearParams.actRenewWindow
      : start + _pnearParams.actDays - 1;
    cleaned.push({ key: k, prog: {
      act: r.act, startDay: start,
      untilDay: Math.round(_pnearNum(r.untilDay, start, untilCap, start + _pnearParams.actDays - 1)),
      cost: cost,
      fit: Math.round(_pnearClamp01(r.fit) * 1000) / 1000,
      expiredNotified: r.expiredNotified ? 1 : 0,
    } });
  });
  /* 台账记满时先留正办着的，早已到期的排后面腾位，不顶掉在办。 */
  cleaned.sort(function (a, b) {
    return (b.prog.untilDay >= today ? 1 : 0) - (a.prog.untilDay >= today ? 1 : 0);
  });
  cleaned.slice(0, _pnearParams.storeCap).forEach(function (x) { programs[x.key] = x.prog; });
  st.programs = programs;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    launches: Math.round(_pnearNum(stats.launches, 0, 100000, 0)),
    costTotal: Math.round(_pnearNum(stats.costTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _pnearParams.logCap).map(function (x) { return { day: Math.round(_pnearNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) }; });
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'programs', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _pnearPeek() {
  if (!_pnearHasState()) return null;
  try { return _pnearClean(GAME.state.cross.popnear335); } catch (e) { return null; }
}
function _pnearEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_pnearHasState()) GAME.state.cross.popnear335 = _pnearBlank(_pnearDay());
  return _pnearClean(GAME.state.cross.popnear335);
}
/* 读档后以存档为准：传存档里的 popnear335，旧档传 undefined
 * 删掉残留。 */
function popNearRestore(saved) {
  if (arguments.length === 0) return _pnearPeek();
  _pnearMsg = ''; _pnearSel = null; /* 读档不串档：卡上话与选店回默认 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.popnear335 = _pnearClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.popnear335;
  }
  return _pnearPeek();
}
function _pnearLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _pnearParams.logCap) st.log.length = _pnearParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '经营'); } catch (e) {}
}
function _pnearSpend(amount, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'popnear335', id: String(storeId == null ? '' : storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _pnearGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _pnearMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _pnearGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _pnearGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 街坊构成：优先读既有画像，缺席确定性派生 ---------- */
function _pnearCleanMix(raw) {
  var m = {
    youth: _pnearClamp01(raw.youth), income: _pnearClamp01(raw.income),
    office: _pnearClamp01(raw.office), family: _pnearClamp01(raw.family),
    student: _pnearClamp01(raw.student), priceSens: _pnearClamp01(raw.priceSens),
    night: _pnearClamp01(raw.night), avgSpend: _pnearNum(raw.avgSpend, 15, 300, 70),
  };
  ['youth', 'income', 'office', 'family', 'student', 'priceSens', 'night'].forEach(function (k) {
    m[k] = Math.round(m[k] * 1000) / 1000;
  });
  m.avgSpend = Math.round(m.avgSpend);
  return m;
}
function _pnearDeriveMix(store) {
  var zone = String(store.zone || ''), key = String(store.city || '') + '|' + zone;
  var base = { youth: 0.42, income: 0.55, office: 0.30, family: 0.30, student: 0.06 };
  if (/大学|下沙|五角场|学生/.test(zone)) base = { youth: 0.62, income: 0.38, office: 0.16, family: 0.12, student: 0.45 };
  else if (/陆家嘴|福田中心|科技园|高新|滨江|金融|CBD|写字楼/.test(zone)) base = { youth: 0.45, income: 0.78, office: 0.62, family: 0.18, student: 0.04 };
  else if (/社区|客村|员村|同和|嘉禾|市桥|闵行|通州|宝安|龙岗|白云/.test(zone)) base = { youth: 0.38, income: 0.52, office: 0.28, family: 0.46, student: 0.05 };
  else if (/天河|静安寺|徐家汇|三里屯|湖滨|太古里|春熙路|海岸城|中关村|望京|西湖/.test(zone)) base = { youth: 0.52, income: 0.66, office: 0.36, family: 0.24, student: 0.08 };
  var income = _pnearClamp01(base.income + _pnearJitter(key, 'inc') * 0.03);
  var youth = _pnearClamp01(base.youth + _pnearJitter(key, 'youth') * 0.04);
  var office = _pnearClamp01(base.office + _pnearJitter(key, 'office') * 0.03);
  var family = _pnearClamp01(base.family + _pnearJitter(key, 'family') * 0.03);
  return _pnearCleanMix({
    youth: youth, income: income, office: office, family: family, student: base.student,
    priceSens: _pnearClamp01(0.92 - income * 0.62 + base.student * 0.28),
    night: _pnearClamp01(0.12 + youth * 0.58 - family * 0.10),
    avgSpend: Math.round(36 + income * 88 - base.student * 10),
  });
}
function _pnearMixOf(store, day) {
  try {
    if (typeof popProfileOf === 'function') {
      var p = popProfileOf(store, day);
      if (p && typeof p === 'object') {
        return { mix: _pnearCleanMix(p), profile: p, rough: false,
          topKinds: Array.isArray(p.topKinds) && p.topKinds.length ? p.topKinds.slice(0, 3) : [] };
      }
    }
  } catch (e) {}
  var mix = _pnearDeriveMix(store);
  var city = String(store.city || '');
  var top = mix.student >= 0.3 ? ['火锅', '粉面', '川湘菜']
    : mix.office >= 0.45 ? ['快餐', '川湘菜', '西餐']
    : mix.family >= 0.4 ? [(city === '广州' || city === '深圳') ? '粤菜' : '火锅', '粉面', '烘焙']
    : ['火锅', '粤菜', '川湘菜'];
  return { mix: mix, profile: null, rough: true, topKinds: top };
}

/* ---------- 十二位街坊：构成定人数，身份定属性 ---------- */
/* 每类先保底一位（门口总有这么几张脸），余下六位按街坊构成
 * 分：学生多的商圈学生多、上班族多的商圈上班族多。 */
function _pnearCounts(mix) {
  var weights = {
    student: 0.04 + mix.student * 1.6,
    office: 0.04 + mix.office * 1.5,
    parent: 0.04 + mix.family * 1.3,
    retiree: 0.04 + (1 - mix.youth) * 0.55,
    young: 0.04 + mix.youth * 0.8,
    shopkeeper: 0.22,
  };
  var counts = {}, rest = _pnearParams.rosterSize - _pnearKinds.length, total = 0;
  _pnearKinds.forEach(function (k) { counts[k.id] = 1; total += weights[k.id]; });
  var frac = _pnearKinds.map(function (k) {
    var exact = rest * weights[k.id] / total;
    counts[k.id] += Math.floor(exact);
    return { id: k.id, frac: exact - Math.floor(exact) };
  }).sort(function (a, b) { return b.frac - a.frac; });
  var assigned = 0;
  _pnearKinds.forEach(function (k) { assigned += counts[k.id]; });
  for (var i = 0; assigned < _pnearParams.rosterSize && i < frac.length; i++, assigned++) {
    counts[frac[i].id]++;
  }
  return counts;
}
function _pnearPick(list, key, salt) {
  return list[_pnearHash(key + '|' + salt) % list.length];
}
/* 今日日程一句话：身份 × 日子 × 天气。工作日上班上学接娃，
 * 周末逛街带娃聚餐，节假日走亲访友；下雨就近、高温想清爽、
 * 天冷想热乎。只摆样子，不另记账。 */
function _pnearPlanOf(person, cal, weather, day) {
  var rest = cal.weekend || cal.holiday;
  var plan;
  if (person.kindId === 'student') {
    plan = cal.holiday ? '放假没回家，在附近逛逛，晚上想跟同学凑一顿热闹的'
      : rest ? '睡到自然醒，下午去图书馆，晚上跟同学出来吃夜宵'
      : '白天上课，晚自习后想吃口热乎的再回宿舍';
  } else if (person.kindId === 'office') {
    plan = cal.holiday ? '放假在家歇着，傍晚出来逛逛顺便下馆子'
      : rest ? '周末睡个懒觉，中午出来逛街吃饭，不赶时间'
      : '在附近上班，中午就一个钟头，想就近吃口热乎的';
  } else if (person.kindId === 'parent') {
    plan = cal.holiday ? '带孩子走亲访友，路上想找个地方一家人坐下来吃'
      : rest ? '带孩子出来玩，中午一家人下馆子，要有大桌才坐得下'
      : '白天忙工作，傍晚接孩子放学顺路买吃的回家';
  } else if (person.kindId === 'retiree') {
    plan = rest ? '清早去公园走走，中午儿女回来，一家人吃顿好的'
      : '清早买菜散步，傍晚在楼下跟老街坊聊天，吃饭图个清淡就近';
  } else if (person.kindId === 'young') {
    plan = cal.friday ? '周五晚上约了朋友，先吃饭再去逛逛'
      : rest ? '周末跟朋友约了逛街，晚上找家好吃的慢慢吃'
      : '白天赶活，晚上想吃点有滋味的犒劳自己';
  } else {
    plan = rest ? '周末店里忙，抽空在附近对付一口，图快图近'
      : '守着自己的小店，午后空档出来吃口饭，顺便看看街坊生意';
  }
  if (weather === 'rain' || weather === 'storm' || weather === 'snow') {
    plan += '；今天下雨雪，不想走远，就近解决';
  } else if (weather === 'heat') {
    plan += '；天热，想吃清爽的、喝点冰的';
  } else if (weather === 'cold') {
    plan += '；天冷，想吃口热乎的暖暖身子';
  }
  if (cal.payday && person.priceSens >= 0.55 && !rest) {
    plan += '；刚发工资，今天舍得下馆子';
  }
  return plan;
}
/* 今天多半来不来：跟本店越熟、今天越对他的时段，越可能来；
 * 雨雪天步行远的打折扣。摆给老板看，不进账。 */
function _pnearVisitOf(person, cal, weather, day, storeKey) {
  var rest = cal.weekend || cal.holiday;
  var slotFit = 0.5;
  if (person.slotId === 'lunch') slotFit = rest ? 0.3 : 0.85;
  else if (person.slotId === 'evening') slotFit = rest ? 0.85 : 0.65;
  else if (person.slotId === 'night') slotFit = (cal.friday || cal.weekend) ? 0.9 : 0.55;
  else if (person.slotId === 'morning') slotFit = 0.6;
  var score = person.familiarity * 0.55 + slotFit * 0.35
    + _pnearJitter(storeKey + '|' + person.name, 'visit' + day) * 0.12;
  if ((weather === 'rain' || weather === 'storm' || weather === 'snow') && person.walkMinutes >= 10) score -= 0.12;
  if (cal.payday && person.priceSens >= 0.55) score += 0.05;
  score = _pnearClamp01(score);
  return {
    visitScore: Math.round(score * 1000) / 1000,
    visitName: score >= 0.62 ? '今天多半会来' : score >= 0.42 ? '今天看情况' : '今天多半不来',
  };
}
function _pnearActiveProg(storeId, day) {
  var st = _pnearPeek();
  if (!st) return null;
  var prog = st.programs[String(storeId)];
  if (!prog || day < prog.startDay || day > prog.untilDay) return null;
  return prog;
}
/* 一家店门口的街坊册（只读，不落键不动账）：约十二位具名
 * 街坊与今日日程。关店与坏输入返回 null。 */
function popNearRosterOf(storeOrId, day) {
  /* 先核真实名单：传进来的假店对象不认，以名单里那家为准。 */
  var store = _pnearStoreById(
    (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId);
  if (!store || _pnearBadId(store.id) || !_pnearOpen(store)) return null;
  var d = (day == null) ? _pnearDay() : Math.round(_pnearNum(day, 0, 100000, _pnearDay()));
  var got = _pnearMixOf(store, d);
  var mix = got.mix;
  var cal = _pnearCalendar(d);
  var weather = _pnearWeather(String(store.city || ''), d);
  var storeKey = String(store.city || '') + '|' + String(store.zone || '') + '|' + String(store.id);
  var counts = _pnearCounts(mix);
  var prog = _pnearActiveProg(store.id, d);
  /* 日子久了慢慢熟：每过一个月熟络多一分，封顶；个把季度
   * 换一张新面孔（册子末位），其余人不动。 */
  var tenure = Math.min(0.10, Math.floor(Math.max(0, d - 1) / 30) * 0.012);
  var epoch = Math.floor(Math.max(0, d - 1) / 90);
  var people = [], usedNames = {};
  var slotIndex = 0;
  _pnearKinds.forEach(function (kind) {
    for (var n = 0; n < counts[kind.id]; n++, slotIndex++) {
      var isLast = slotIndex === _pnearParams.rosterSize - 1;
      var seed = storeKey + '|' + kind.id + '|' + n + (isLast ? '|e' + epoch : '');
      var name = '', probe = 0;
      while (!name || usedNames[name]) {
        name = _pnearPick(_pnearSurnames, seed, 'sur' + probe)
          + _pnearPick(_pnearGiven, seed, 'giv' + probe);
        probe++;
        if (probe > 40) { name = name + '·街坊'; break; }
      }
      usedNames[name] = 1;
      var income = _pnearClamp01(mix.income + kind.incomeOff + _pnearJitter(seed, 'inc') * 0.07);
      /* 收入越高越不计较价格，学生与老人再敏感一截——与整片
       * 街坊同一把尺 */
      var priceSens = _pnearClamp01(0.92 - income * 0.62 + kind.priceOff
        + _pnearJitter(seed, 'price') * 0.05);
      var diet = _pnearU(seed, 'diet') < 0.55 && got.topKinds.length
        ? got.topKinds[_pnearHash(seed + '|dietTop') % got.topKinds.length]
        : _pnearPick(kind.dietBias, seed, 'dietBias');
      var walkMinutes = 3 + (_pnearHash(seed + '|walk') % 13);
      var kindMatch = diet === String(store.kind || '') ? 0.20
        : got.topKinds.indexOf(String(store.kind || '')) >= 0 ? 0.08 : 0;
      var familiarity = _pnearClamp01(0.08 + _pnearU(seed, 'fam') * 0.52 + kindMatch
        + (walkMinutes <= 6 ? 0.12 : walkMinutes >= 12 ? -0.06 : 0) + tenure
        + (prog ? 0.04 : 0));
      var person = {
        name: name, kindId: kind.id, kindName: kind.name,
        ageBand: _pnearPick(kind.ages, seed, 'age'),
        job: _pnearPick(kind.jobs, seed, 'job'),
        family: _pnearPick(kind.families, seed, 'fam2'),
        income: Math.round(income * 1000) / 1000,
        incomeName: income >= 0.72 ? '收入宽裕' : income >= 0.56 ? '收入中上'
          : income >= 0.42 ? '收入中等' : '收入偏紧',
        spendPerMeal: Math.max(15, Math.round(mix.avgSpend * (0.55 + income * 0.7))),
        diet: diet,
        priceSens: Math.round(priceSens * 1000) / 1000,
        priceName: priceSens >= 0.62 ? '对价格敏感' : priceSens >= 0.45 ? '价格适中就好' : '不太计较价格',
        slot: kind.slot, slotId: kind.slotId,
        walkMinutes: walkMinutes,
        familiarity: Math.round(familiarity * 1000) / 1000,
        relation: familiarity >= 0.72 ? '熟客' : familiarity >= 0.52 ? '常客'
          : familiarity >= 0.34 ? '偶尔来' : familiarity >= 0.18 ? '路过看看' : '还没进过门',
        visitsPerMonth: Math.round(familiarity * 12),
      };
      person.todayPlan = _pnearPlanOf(person, cal, weather, d);
      var visit = _pnearVisitOf(person, cal, weather, d, storeKey);
      person.visitScore = visit.visitScore;
      person.visitName = visit.visitName;
      people.push(person);
    }
  });
  var regulars = people.filter(function (p) { return p.relation === '熟客' || p.relation === '常客'; }).length;
  var freshFaces = people.filter(function (p) { return p.relation === '还没进过门' || p.relation === '路过看看'; }).length;
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''),
    day: d, dateTxt: _pnearDate(d),
    weekend: cal.weekend, holiday: cal.holiday, friday: cal.friday, payday: cal.payday,
    dayName: cal.holiday ? '节假日' : cal.weekend ? '周末' : cal.friday ? '周五' : '工作日',
    weather: weather, rough: got.rough, mix: mix, topKinds: got.topKinds,
    counts: counts, people: people,
    regulars: regulars, freshFaces: freshFaces,
    likelyToday: people.filter(function (p) { return p.visitName === '今天多半会来'; }).length,
    prog: prog ? {
      act: prog.act, actName: _pnearAct(prog.act).name,
      startDay: prog.startDay, untilDay: prog.untilDay,
      untilTxt: _pnearDate(prog.untilDay), cost: prog.cost, fit: prog.fit,
    } : null,
    running: !!prog,
  };
}

/* ---------- 认领：只交差额，不直接乘账 ---------- */
/* 这件事对门口这批人使不使劲：试吃招价格敏感与还没进过门的，
 * 招呼留熟客常客。册子里这样的人越多，增量越大。 */
function _pnearResponderShare(roster, actId) {
  if (!roster || !roster.people.length) return 0;
  var hits = roster.people.filter(function (p) {
    return actId === 'tasting'
      ? (p.priceSens >= 0.5 || p.familiarity < 0.34 || p.kindId === 'student')
      : (p.familiarity >= 0.52);
  }).length;
  return hits / roster.people.length;
}
function _pnearClaimFor(store, actId, day) {
  var roster = popNearRosterOf(store, day);
  if (!roster) return 0;
  var share = _pnearResponderShare(roster, actId);
  var cal = _pnearCalendar(day);
  var adj = 1;
  if (actId === 'tasting') {
    if (cal.weekend || cal.holiday) adj += 0.08;      /* 周末门口逛的人多，试吃摊前热闹 */
    if (roster.weather === 'rain' || roster.weather === 'storm') adj -= 0.12;
    if (cal.payday) adj += 0.04;
  } else {
    if (roster.weather === 'rain' || roster.weather === 'snow') adj += 0.05; /* 熟客就近，招呼更管用 */
    if (cal.holiday) adj -= 0.06;                     /* 放假熟客走亲访友去了 */
  }
  var claim = _pnearParams.claimCap * _pnearNum(0.45 + 0.75 * share, 0.45, 1, 0.6) * adj;
  return Math.round(_pnearNum(claim, 0.0025, _pnearParams.claimCap, 0) * 10000) / 10000;
}
/* 来客认领（只读）：正办着试吃/招呼的店，今天至多多招 0.8 个
 * 百分点的客；没办、到期、关了的店恒 0。集成处拿它与巡店、
 * 结伴、人流那几截补差额、共用 0.94–1.06 总封顶，见文件头；
 * 不要把认领当系数再乘一遍。 */
function popNearTrafficClaim(storeOrId, day) {
  var store = _pnearStoreById(
    (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId);
  if (!store || _pnearBadId(store.id) || !_pnearOpen(store)) return 0;
  var d = (day == null) ? _pnearDay() : Math.round(_pnearNum(day, 0, 100000, _pnearDay()));
  var prog = _pnearActiveProg(store.id, d);
  if (!prog || !(prog.cost >= 250)) return 0; /* 没真花过钱不白招客 */
  return _pnearClaimFor(store, prog.act, d);
}

/* ---------- 老板亲手：试吃日 / 熟客招呼 ---------- */
/* 报价（只读）：两件事各自的花费、对门口这批人的契合、管期
 * 内平均约多招多少客（按未来 7 天的日子逐日演算平均），并
 * 点出更划算的一件。actId 不传时按更划算的那件报价。 */
function popNearQuote(storeId, actId) {
  var store = _pnearStoreById(storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再定。' };
  if (actId != null && !_pnearAct(actId)) {
    return { ok: false, reason: 'act', msg: '门口街坊的事只有街坊试吃日与熟客招呼两件，选一件再办。' };
  }
  var today = _pnearDay();
  var seats = _pnearSeats(store);
  var roster = _pnearOpen(store) ? popNearRosterOf(store, today) : null;
  var options = _pnearActs.map(function (a) {
    var cost = Math.round((a.costBase + seats * a.costPerSeat) / 10) * 10;
    var share = roster ? _pnearResponderShare(roster, a.id) : 0;
    var sum = 0;
    if (roster) {
      for (var i = 0; i < _pnearParams.actDays; i++) sum += _pnearClaimFor(store, a.id, today + i);
    }
    return {
      act: a.id, name: a.name, when: a.when, cost: cost,
      fit: Math.round(share * 1000) / 1000,
      trafficGainPct: Math.round(sum / _pnearParams.actDays * 1000) / 10,
    };
  });
  var best = options.slice().sort(function (x, y) { return y.trafficGainPct - x.trafficGainPct; })[0];
  var chosen = actId ? options.filter(function (o) { return o.act === actId; })[0] : best;
  var st = _pnearPeek();
  var prog = st ? st.programs[String(store.id)] : null;
  var active = !!(prog && today >= prog.startDay && today <= prog.untilDay);
  /* 同一件续办接旧到期日往后延；换一件从今天起算自己那一轮，
   * 旧的剩下的天数不白送给新的 */
  var renewing = !!(active && prog.act === chosen.act);
  var switching = !!(active && prog.act !== chosen.act);
  var untilDay = renewing ? prog.untilDay + _pnearParams.actDays : today + _pnearParams.actDays - 1;
  var can = true, reason = '';
  if (!_pnearOpen(store)) {
    can = false;
    reason = String(store.name || '这家店') + '眼下没在营业，门口街坊的事等开起来再办。';
  } else if (!prog && st && Object.keys(st.programs).filter(function (k) {
      return st.programs[k].untilDay >= today;
    }).length >= _pnearParams.storeCap) {
    /* 台账正办着的已记满：先拒绝、不收钱，免得付了钱记录被
     * 上限挤掉。已到期的不占位，办的时候腾掉。 */
    can = false;
    reason = '眼下正办试吃招呼的店已经很多了，' + String(store.name || '这家店')
      + '先等一轮到期再办，免得花了钱没人跟进。';
  } else if (active && prog.untilDay - today > _pnearParams.actRenewWindow) {
    can = false;
    reason = String(store.name || '这家店') + '正办着' + _pnearAct(prog.act).name +
      '（管到' + _pnearDate(prog.untilDay) + '），还剩 ' + (prog.untilDay - today) +
      ' 天，临到期再续或换一件，别重复花钱。';
  }
  return {
    ok: true, can: can, reason: reason, today: today,
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    act: chosen.act, actName: chosen.name,
    cost: chosen.cost, fit: chosen.fit, days: _pnearParams.actDays,
    renewing: renewing, switching: switching,
    startDay: renewing ? prog.startDay : today,
    untilDay: untilDay, untilTxt: _pnearDate(untilDay),
    trafficGainPct: chosen.trafficGainPct,
    recommended: best.act, recommendedName: best.name,
    options: options, rough: roster ? roster.rough : true,
  };
}
function popNearDo(storeId, actId, opts) {
  /* 兼容 popNearDo(id, { founderConfirmed: true }) 写法 */
  if (actId && typeof actId === 'object' && !Array.isArray(actId)) {
    opts = actId; actId = null;
  }
  opts = _pnearOpts(opts);
  var q = popNearQuote(storeId, actId);
  if (!q.ok) return q;
  var what = '给' + q.storeName + '办' + q.actName;
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _pnearCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _pnearMoney(cash) + '，' + what + '要 ' + _pnearMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _pnearGate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = q.actName + '：' + q.storeName + (q.act === 'tasting'
    ? '门口摆试吃小摊，请街坊先尝一口' : '店员认人招呼常客，热茶小菜跟上');
  if (!_pnearSpend(q.cost, why, q.storeId)) {
    _pnearGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _pnearGateCommit(opts);
  var st = _pnearEnsure();
  st.seq++;
  if (!st.programs[String(q.storeId)]
      && Object.keys(st.programs).length >= _pnearParams.storeCap) {
    Object.keys(st.programs).forEach(function (k) {
      if (st.programs[k].untilDay < q.today) delete st.programs[k];
    });
  }
  var prev = st.programs[String(q.storeId)];
  st.programs[String(q.storeId)] = {
    act: q.act,
    startDay: (prev && prev.act === q.act && q.today <= prev.untilDay) ? prev.startDay : q.today,
    untilDay: q.untilDay, cost: q.cost, fit: q.fit, expiredNotified: 0,
  };
  st.stats.launches++;
  st.stats.costTotal += q.cost;
  var text = what + '办上了：' + (q.act === 'tasting'
      ? '试吃小摊摆到门口，招牌菜切小份请街坊尝' : '店员把常客的口味记在心里，进门先招呼一声')
    + '，花了 ' + _pnearMoney(q.cost)
    + (q.switching ? '，旧的那件到今天为止、新的从今天起算' : '')
    + '，管到' + q.untilTxt + '。门口街坊平日本来就在来客里，这件事只多招一小截——'
    + '管期内来客平均约多 ' + q.trafficGainPct + '%（与巡店、结伴、人流合起来至多多 6%）。';
  _pnearLog(st, q.today, text);
  return { ok: true, storeId: q.storeId, act: q.act, actName: q.actName,
    cost: q.cost, fit: q.fit, untilDay: q.untilDay, untilTxt: q.untilTxt,
    trafficGainPct: q.trafficGainPct,
    msg: '✔ ' + text };
}
/* 日界/懒结算：到期提醒一次，重复调不重复记；没办过直接
 * 返回不落键。 */
function popNearTick(day) {
  var out = { programsExpired: 0 };
  if (!_pnearHasState()) return out;
  /* 目标日钳到今天：传未来日子等同今天，不提前到期。 */
  var today = (day == null) ? _pnearDay()
    : Math.min(_pnearDay(), Math.round(_pnearNum(day, 0, 100000, _pnearDay())));
  var st = _pnearEnsure();
  if (!st) return out;
  Object.keys(st.programs).forEach(function (k) {
    var prog = st.programs[k];
    if (today > prog.untilDay && !prog.expiredNotified) {
      prog.expiredNotified = 1;
      out.programsExpired++;
      var store = _pnearStoreById(k);
      _pnearLog(st, prog.untilDay + 1, (store ? String(store.name || '门店') : '门店') +
        '的' + _pnearAct(prog.act).name + '到期了，门口那摊收起来，多招的那一小截街坊回落了；想接着吃这口，再办一轮。');
    }
  });
  return out;
}
/* 一屏读数（只读）：营业门店名单与眼下选的那家的街坊册、
 * 报价。不落键。 */
function popNearView(selectedId) {
  var today = _pnearDay();
  var st = _pnearPeek();
  var open = _pnearStores().filter(_pnearOpen);
  var sel = null;
  open.forEach(function (s) {
    if (selectedId != null && String(s.id) === String(selectedId)) sel = s;
  });
  if (!sel && _pnearSel != null) {
    open.forEach(function (s) { if (String(s.id) === String(_pnearSel)) sel = s; });
  }
  if (!sel) sel = open[0] || null;
  var stores = open.map(function (s) {
    var prog = _pnearActiveProg(s.id, today);
    return {
      storeId: s.id, storeName: String(s.name || '未命名门店'),
      city: String(s.city || ''), zone: String(s.zone || ''),
      kind: String(s.kind || ''),
      selected: !!sel && String(s.id) === String(sel.id),
      running: !!prog,
      actName: prog ? _pnearAct(prog.act).name : '',
      untilTxt: prog ? _pnearDate(prog.untilDay) : '',
      trafficClaim: popNearTrafficClaim(s, today),
    };
  });
  var roster = sel ? popNearRosterOf(sel, today) : null;
  if (roster) roster.quote = popNearQuote(sel.id);
  var stats = st ? st.stats : { launches: 0, costTotal: 0 };
  return {
    today: today, dateTxt: _pnearDate(today), engaged: !!st,
    stores: stores, selectedId: sel ? sel.id : null, roster: roster,
    runningCount: stores.filter(function (r) { return r.running; }).length,
    stats: stats,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function popNearKpis() {
  var v = popNearView();
  return [
    ['正办试吃招呼的店', v.runningCount ? v.runningCount + ' 家' : '还没有'],
    ['眼下这家门口熟客常客', v.roster ? v.roster.regulars + ' / ' + v.roster.people.length + ' 位' : '没有营业门店'],
    ['还没进过门的街坊', v.roster ? v.roster.freshFaces + ' 位' : '暂无'],
    ['试吃招呼已花', v.stats.costTotal ? _pnearMoney(v.stats.costTotal) : '还没花过'],
  ];
}
function popNearEffect() {
  var v = popNearView();
  var byStore = {};
  v.stores.forEach(function (r) {
    if (r.running) byStore[String(r.storeId)] = { actName: r.actName, trafficClaim: r.trafficClaim };
  });
  return { engaged: v.engaged, running: v.runningCount, byStore: byStore, stats: v.stats };
}

/* 店门口的街坊卡：选一家店，十二位街坊与今日日程摆在眼前，
 * 试吃与招呼按钮在册子底下。打开时先懒结算；没办过时只看
 * 不落键。 */
function popNearCardHTML(selectedId) {
  popNearTick();
  var v = popNearView(selectedId);
  var msg = _pnearMsg;
  _pnearMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);';
  var selBtns = v.stores.map(function (r) {
    var hot = r.selected ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;' : '';
    return '<button class="actBtn" data-popnear-store="' + _pnearEsc(String(r.storeId)) +
      '" aria-pressed="' + (r.selected ? 'true' : 'false') + '" style="' + btnStyle + hot + '">' +
      _pnearEsc(r.storeName) + (r.running ? ' · 正办' + _pnearEsc(r.actName) : '') + '</button>';
  }).join('');
  var body = '';
  if (v.roster) {
    var r = v.roster;
    var head = '<div style="margin-top:6px"><b>' + _pnearEsc(r.storeName) + '门口的街坊</b> ' +
      '<span class="pill">今天' + _pnearEsc(r.dayName) + ' · ' + _pnearEsc(r.dateTxt) + '</span><br>' +
      '<small style="color:var(--mut)">' + _pnearEsc(r.city) +
      (r.zone ? ' · ' + _pnearEsc(r.zone) : ' · 商圈暂缺') +
      (r.kind ? ' · 本店业态' + _pnearEsc(r.kind) : '') +
      ' · 册子里熟客常客 ' + r.regulars + ' 位、还没进过门的 ' + r.freshFaces +
      ' 位、今天多半会来的 ' + r.likelyToday + ' 位' +
      (r.rough ? '（街坊构成粗估）' : '') + '</small></div>';
    var cards = r.people.map(function (p) {
      return '<div style="flex:1;min-width:230px;max-width:340px;padding:8px 10px;border:1px solid var(--line,rgba(128,128,128,.3));border-radius:10px">' +
        '<b>' + _pnearEsc(p.name) + '</b> <span class="pill' +
        (p.relation === '熟客' || p.relation === '常客' ? ' gold'
          : p.relation === '还没进过门' || p.relation === '路过看看' ? ' warn' : '') +
        '">' + _pnearEsc(p.relation) + '</span> ' +
        '<span class="pill">' + _pnearEsc(p.visitName) + '</span>' +
        '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:2px">' +
        _pnearEsc(p.ageBand) + ' · ' + _pnearEsc(p.job) + ' · ' + _pnearEsc(p.family) + '<br>' +
        _pnearEsc(p.incomeName) + ' · 一顿饭舍得花约 ' + _pnearMoney(p.spendPerMeal) +
        ' · ' + _pnearEsc(p.priceName) + '<br>' +
        '爱吃' + _pnearEsc(p.diet) + ' · 常' + _pnearEsc(p.slot) + '来 · 步行约 ' + p.walkMinutes +
        ' 分钟 · 一个月约来 ' + p.visitsPerMonth + ' 回</div>' +
        '<div style="font-size:11.5px;font-weight:700;line-height:1.7;margin-top:2px">今天：' +
        _pnearEsc(p.todayPlan) + '。</div></div>';
    }).join('');
    var status = r.running
      ? '<div style="font-size:11.5px;font-weight:700;margin-top:6px">正办着' + _pnearEsc(r.prog.actName) +
        '，管到' + _pnearEsc(r.prog.untilTxt) + '；今天来客约多 ' +
        (Math.round(popNearTrafficClaim(r.storeId) * 1000) / 10) + '%。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">还没办试吃或招呼，门口街坊照平日来，来客一分不变；更划算的是' +
        _pnearEsc(r.quote.recommendedName) + '。</div>';
    var btns = r.quote.options.map(function (o) {
      var label = '办' + o.name + ' · 花 ' + _pnearMoney(o.cost) +
        ' · 管 7 天 · 来客约多 ' + o.trafficGainPct + '%';
      if (!r.quote.can) {
        return '<button class="actBtn" disabled style="' + btnStyle + '">✕ ' + _pnearEsc(label) + '</button>';
      }
      var hot = o.act === r.quote.recommended
        ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;' : '';
      return '<button class="actBtn" data-popnear-act="' + _pnearEsc(String(r.storeId)) + '|' + o.act +
        '" style="' + btnStyle + hot + '">' +
        (o.act === r.quote.recommended ? '★更划算 · ' : '') + _pnearEsc(label) + '</button>';
    }).join('');
    var whyNot = r.quote.can ? ''
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _pnearEsc(r.quote.reason) + '</div>';
    body = head +
      '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:8px">' + cards + '</div>' +
      status + '<div style="margin-top:6px">' + btns + '</div>' + whyNot;
  }
  return '<div class="miniCard glass" id="popNearCard" style="margin-bottom:12px"><h4>店门口的街坊</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('正办试吃招呼的店', v.runningCount ? v.runningCount + ' 家' : '还没有', '一轮管 7 天，到期自动回落') +
    kpi('眼下这家门口熟客常客', v.roster ? v.roster.regulars + ' / ' + v.roster.people.length + ' 位' : '暂无', '认得店员、常来常往的那几位') +
    kpi('还没进过门的街坊', v.roster ? v.roster.freshFaces + ' 位' : '暂无', '试吃小摊最招这几位') +
    kpi('试吃招呼已花', v.stats.costTotal ? _pnearMoney(v.stats.costTotal) : '还没花过', '只多招一小截，不重复算平日的街坊客') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">选一家店，看看门口步行一刻钟圈里住着、忙着的都是谁：多大年纪、做什么营生、家里几口人、爱吃什么、常哪个时段来、跟本店熟不熟，今天又打算怎么过。门口街坊平日本来就在来客里，办一轮试吃或招呼只多招一小截，没办一分不变。</div>' +
    '<div class="toolRow"><span class="cnt popNearMsg" role="status" aria-live="polite">' + _pnearEsc(msg) + '</span></div>' +
    (v.stores.length
      ? '<div style="margin-top:4px">' + selBtns + '</div>' + body
      : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，门口街坊的事等门店开起来再办。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _pnearEsc(_pnearDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _pnearConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function popNearBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _pnearMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-popnear-store]').forEach(function (b) {
    b.addEventListener('click', function () {
      _pnearSel = b.getAttribute('data-popnear-store');
      done('');
    });
  });
  root.querySelectorAll('[data-popnear-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.getAttribute('data-popnear-act') || '').split('|');
      var id = parts[0], actId = parts[1];
      var q = popNearQuote(id, actId);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_pnearConfirm('给' + q.storeName + '办' + q.actName + '，花 ' + _pnearMoney(q.cost) +
        '，管到' + q.untilTxt + '，管期内来客平均约多 ' + q.trafficGainPct + '%。确认吗？')) return;
      var run = function (opts) { return popNearDo(id, actId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _pnearConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 运营管理中心页挂载：把店门口的街坊卡摆到眼前，按钮点完重画。 */
function popNearMount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="popNearBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#popNearBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = popNearCardHTML();
    popNearBind(box, draw);
  };
  draw();
}
