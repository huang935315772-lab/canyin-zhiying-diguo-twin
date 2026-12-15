/* ================= 结伴下馆子（sandbox/pop-social-ops.js）v3.30 =================
 * 街坊来吃饭不全是单人单桌：朋友聚餐一桌三四个人、同事工作日
 * 午市凑一桌、周末一家人下馆子、情侣两个人慢慢吃。本文件把
 * 「结伴客人」做成老板看得见、亲手能推的一摊事，不造平行账：
 *   ① 四类群体（朋友聚餐/同事午餐/家庭消费/情侣约会）的订单
 *      占比、每桌人数、每桌花费倍数，按街坊构成（年轻人/家庭/
 *      上班族/收入/价格敏感，读 v3.26 画像 popProfileOf，画像
 *      不在场时按商圈确定性派生粗构成并明说粗估）与日子时段
 *      （周末家庭多、工作日同事午餐齐、周五朋友与情侣多、
 *      节假日写字楼空）确定性演算：同一家店同一天每次打开都
 *      是同一副样子，不掷骰子。占比是订单占比，四类加散客凑
 *      满一整份；每桌花费倍数是相对散客一桌的倍数（人多桌大，
 *      人均反倒略省，情侣人均最舍得）。
 *   ② 防双计（关键）：结伴客人平日本来就在既有来客与客单里，
 *      上面的占比与倍数只是摆给老板看清构成，绝不整份再乘进
 *      经营账。老板亲手推一档群体套餐（四选一、真扣钱、管
 *      21 天）之后，才多引一小截增量：来客增量封顶 1.8 个
 *      百分点、每桌花费增量封顶 1.5 个百分点，且随日子走——
 *      同事午餐套餐周末几乎没人、家庭套餐周末最旺。没推过、
 *      套餐到期、关了的店增量恒为 0，开局与旧档零变化。
 *   ③ 单一出口、共用总封顶：来客只经
 *      popSocialCombinedTrafficFactor 一处出口 = 街坊调整系数
 *      （popEnvCombinedFactor，已含 v3.26/v3.27 两截）+ 本文件
 *      套餐增量，仍共用 0.94–1.06 总封顶，不另开一层；客单
 *      只经 popSocialCombinedTicketFactor 一处出口 = 既有每桌
 *      花费系数（storeDesignTicketFactor）+ 套餐增量，仍压在
 *      既有客单封顶 1.45 之内。两个增量单独看的函数只供摆数，
 *      集成处不要拿它们再乘一遍。
 *   ④ 一家店同时只推一档套餐，还剩 5 天内可续或换一档（再花
 *      一份钱、日子顺延）；正推着且还剩多于 5 天时拒绝重复
 *      花钱。现金不够、大额门没确认、关店、坏输入一律拒绝且
 *      零副作用（一分不动、不落键）。只看构成与卡片不落键。
 * 状态挂 GAME.state.cross.popsocial330（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键；旧档没有这一格照常打开。
 * 文案只写游戏世界里的事（哪类客人多、哪天旺、套餐花多少钱
 * 管到哪天、来客约多几成），日期一律年月日。
 * 集成（集成组）：本文件排在 pop-env-ops.js 之后拼入。来客
 * 接线只改一处：storeops/storeops.js 里原来乘
 * popEnvCombinedFactor(store, d) 的那一行，换成
 * popSocialCombinedTrafficFactor(store, d)（它内部已含街坊那
 * 一截），不要两个系数相乘、不要再叠封顶。客单接线只改
 * sim.js 结账处取 storeDesignTicketFactor 的地方，换成
 * popSocialCombinedTicketFactor(store)（它内部已含设计那一
 * 截；外卖单同走 c.ticket 的那处一并换，同一桌只算一遍）。
 * 运营页可摆 popSocialCardHTML() 并 popSocialBind 绑按钮，
 * 或 popSocialMount(el, d) 一行；日界调 popSocialTick(day)
 * 一行（套餐到期提醒，不调也不丢账，打开卡片会懒结算）；
 * 读档后调 popSocialRestore(存档里的 cross.popsocial330，
 * 旧档传 undefined)。套餐的钱只经 GAME.mut.money.spend 一处
 * 真扣、过大额聚合门，不另记营收。 */
var _psocParams = {
  factorFloor: 0.94,       /* 与街坊调整共用总封顶下限 */
  factorCap: 1.06,         /* 与街坊调整共用总封顶上限 */
  ticketCap: 1.45,         /* 既有每桌花费封顶，套餐增量也压在里面 */
  trafficDeltaCap: 0.018,  /* 套餐来客增量封顶 1.8 个百分点 */
  ticketDeltaCap: 0.015,   /* 套餐每桌花费增量封顶 1.5 个百分点 */
  shareCapEach: 0.20,      /* 单类群体订单占比封顶两成 */
  shareCapTotal: 0.42,     /* 四类结伴订单合计封顶四成二，其余是散客 */
  pkgBaseCost: 600,        /* 群体套餐：底子 600 元 + 按座位 */
  pkgPerSeat: 5,           /* 每座 5 元（套餐牌、大桌布置、迎宾话术） */
  pkgDays: 21,             /* 一档套餐管 21 天，够过三个周末与工作日 */
  pkgRenewWindow: 5,       /* 还剩 5 天内可以续或换一档 */
  storeCap: 160, logCap: 40,
};
var _psocGroups = [
  { id: 'friends', name: '朋友聚餐', pkgName: '朋友聚餐套餐', costMul: 1.15,
    when: '周五晚上与周末最齐，年轻人多的街坊更旺',
    kindFit: { '火锅': 0.95, '川湘菜': 0.90, '粤菜': 0.85, '西餐': 0.75, '日料': 0.70, '粉面': 0.45, '快餐': 0.40, '烘焙': 0.35 } },
  { id: 'colleagues', name: '同事午餐', pkgName: '同事午餐套餐', costMul: 1.0,
    when: '工作日午市最齐，周末与节假日散了',
    kindFit: { '快餐': 0.95, '粉面': 0.85, '川湘菜': 0.75, '粤菜': 0.70, '西餐': 0.65, '日料': 0.60, '火锅': 0.55, '烘焙': 0.50 } },
  { id: 'family', name: '家庭消费', pkgName: '家庭套餐', costMul: 1.10,
    when: '周末与节假日一家人下馆子的多',
    kindFit: { '粤菜': 0.95, '火锅': 0.85, '西餐': 0.75, '川湘菜': 0.70, '日料': 0.65, '烘焙': 0.60, '粉面': 0.55, '快餐': 0.50 } },
  { id: 'couple', name: '情侣约会', pkgName: '情侣套餐', costMul: 0.90,
    when: '周五晚上与周末多，两个人慢慢吃、人均最舍得',
    kindFit: { '西餐': 0.95, '日料': 0.90, '烘焙': 0.80, '粤菜': 0.70, '火锅': 0.65, '川湘菜': 0.60, '粉面': 0.40, '快餐': 0.35 } },
];
var _psocMsg = '';
function _psocNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _psocClamp01(v) { return _psocNum(v, 0, 1, 0); }
function _psocBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _psocDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _psocDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _psocMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _psocEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _psocCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _psocStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_psocBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _psocStoreById(id) {
  if (_psocBadId(id)) return null;
  var found = null;
  _psocStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _psocOpen(s) {
  return !!s && s.status !== '已关店' && s.status !== '停业整顿' && s.status !== '装修中' && s.status !== 'closed';
}
function _psocSeats(s) {
  return (s && typeof s.seats === 'number' && isFinite(s.seats) && s.seats > 0)
    ? Math.min(1000, Math.floor(s.seats)) : 60;
}
function _psocHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _psocJitter(key, salt) {
  return ((_psocHash(key + '|' + salt) % 2001) - 1000) / 1000;
}
function _psocOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _psocGroup(groupId) {
  var found = null;
  _psocGroups.forEach(function (g) { if (g.id === groupId) found = g; });
  return found;
}
function _psocCalendar(day) {
  var dt;
  try { dt = (typeof gameDate === 'function') ? gameDate(day) : new Date(2026, 4, 4 + (day - 1)); }
  catch (e) { dt = new Date(2026, 4, 4 + (day - 1)); }
  var m = dt.getMonth() + 1, d = dt.getDate(), wd = dt.getDay();
  return {
    weekday: wd, friday: wd === 5, weekend: wd === 0 || wd === 6,
    holiday: (m === 10 && d <= 7) || (m === 1 && d >= 28) || (m === 2 && d <= 4) || (m === 5 && d <= 5),
  };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _psocHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.popsocial330 && typeof GAME.state.cross.popsocial330 === 'object' && !Array.isArray(GAME.state.cross.popsocial330)); } catch (e) { return false; }
}
function _psocBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, packages: {},
    stats: { pushes: 0, costTotal: 0 }, log: [] };
}
/* 坏档清洗：原型键、天文数、假套餐（不认识的群体、管到天荒
 * 地老）收回界内。只清洗已有状态、不给旧档添新格。 */
function _psocClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _psocDay();
  st.v = 1;
  st.seq = Math.round(_psocNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_psocNum(st.engagedDay, 0, 100000, 0)));
  var packages = {};
  var raw = (st.packages && typeof st.packages === 'object' && !Array.isArray(st.packages)) ? st.packages : {};
  Object.keys(raw).slice(0, 400).forEach(function (k) {
    if (_psocBadId(k) || Object.keys(packages).length >= _psocParams.storeCap) return;
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r) || !_psocGroup(r.group)) return;
    var start = Math.min(today, Math.round(_psocNum(r.startDay, 0, 100000, 0)));
    packages[k] = {
      group: r.group, startDay: start,
      /* 续档管到旧到期日之后 21 天：上限按今天算（临到期续最
       * 多管到今天之后 26 天），不能按首档开始日算。 */
      untilDay: Math.round(_psocNum(r.untilDay, start, today + _psocParams.pkgDays + _psocParams.pkgRenewWindow, start + _psocParams.pkgDays - 1)),
      cost: Math.round(_psocNum(r.cost, 0, 100000, 0)),
      fit: Math.round(_psocClamp01(r.fit) * 1000) / 1000,
      expiredNotified: r.expiredNotified ? 1 : 0,
    };
  });
  st.packages = packages;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    pushes: Math.round(_psocNum(stats.pushes, 0, 100000, 0)),
    costTotal: Math.round(_psocNum(stats.costTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _psocParams.logCap).map(function (x) { return { day: Math.round(_psocNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) }; });
  return st;
}
function _psocPeek() {
  if (!_psocHasState()) return null;
  try { return _psocClean(GAME.state.cross.popsocial330); } catch (e) { return null; }
}
function _psocEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_psocHasState()) GAME.state.cross.popsocial330 = _psocBlank(_psocDay());
  return _psocClean(GAME.state.cross.popsocial330);
}
/* 读档后以存档为准：传存档里的 popsocial330，旧档传 undefined 删掉残留。 */
function popSocialRestore(saved) {
  if (arguments.length === 0) return _psocPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.popsocial330 = _psocClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.popsocial330;
  }
  return _psocPeek();
}
function _psocLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _psocParams.logCap) st.log.length = _psocParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '运营', text, '经营'); } catch (e) {}
}
function _psocSpend(amount, why, storeId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'popsocial330', id: String(storeId == null ? '' : storeId) }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _psocGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _psocMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _psocGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _psocGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 街坊构成：优先读 v3.26 画像，缺席确定性派生 ---------- */
function _psocCleanMix(raw) {
  var m = {
    youth: _psocClamp01(raw.youth), income: _psocClamp01(raw.income),
    office: _psocClamp01(raw.office), family: _psocClamp01(raw.family),
    student: _psocClamp01(raw.student), priceSens: _psocClamp01(raw.priceSens),
    night: _psocClamp01(raw.night), takeout: _psocClamp01(raw.takeout),
  };
  Object.keys(m).forEach(function (k) { m[k] = Math.round(m[k] * 1000) / 1000; });
  return m;
}
/* 画像不在场时的粗构成：商圈关键词定大盘，与 v3.26 同方向。 */
function _psocDeriveMix(store) {
  var zone = String(store.zone || ''), key = String(store.city || '') + '|' + zone;
  var base = { youth: 0.42, income: 0.55, office: 0.30, family: 0.30, student: 0.06 };
  if (/大学|下沙|五角场|学生/.test(zone)) base = { youth: 0.62, income: 0.38, office: 0.16, family: 0.12, student: 0.45 };
  else if (/陆家嘴|福田中心|科技园|高新|滨江|金融|CBD|写字楼/.test(zone)) base = { youth: 0.45, income: 0.78, office: 0.62, family: 0.18, student: 0.04 };
  else if (/社区|客村|员村|同和|嘉禾|市桥|闵行|通州|宝安|龙岗|白云/.test(zone)) base = { youth: 0.38, income: 0.52, office: 0.28, family: 0.46, student: 0.05 };
  else if (/天河|静安寺|徐家汇|三里屯|湖滨|太古里|春熙路|海岸城|中关村|望京|西湖/.test(zone)) base = { youth: 0.52, income: 0.66, office: 0.36, family: 0.24, student: 0.08 };
  var income = _psocClamp01(base.income + _psocJitter(key, 'inc') * 0.03);
  var youth = _psocClamp01(base.youth + _psocJitter(key, 'youth') * 0.04);
  var office = _psocClamp01(base.office + _psocJitter(key, 'office') * 0.03);
  var family = _psocClamp01(base.family + _psocJitter(key, 'family') * 0.03);
  return _psocCleanMix({
    youth: youth, income: income, office: office, family: family, student: base.student,
    priceSens: _psocClamp01(0.92 - income * 0.62 + base.student * 0.28),
    takeout: _psocClamp01(0.22 + youth * 0.48 + office * 0.18 - family * 0.14),
    night: _psocClamp01(0.12 + youth * 0.58 - family * 0.10),
  });
}
function _psocMixOf(store, day) {
  try {
    if (typeof popProfileOf === 'function') {
      var p = popProfileOf(store, day);
      if (p && typeof p === 'object') return { mix: _psocCleanMix(p), profile: p, rough: false };
    }
  } catch (e) {}
  return { mix: _psocDeriveMix(store), profile: null, rough: true };
}

/* ---------- 四类群体：占比、人数、每桌花费倍数 ---------- */
/* 业态与座位对不对这档套餐：火锅招朋友、快餐招同事午餐、
 * 粤菜招家庭、西餐日料招情侣；店大摆得开大桌，店小情侣更自在。 */
function _psocFitOf(store, group) {
  var kind = String(store.kind || '');
  var fit = (group.kindFit[kind] != null) ? group.kindFit[kind] : 0.55;
  var seats = _psocSeats(store);
  if (group.id === 'friends' || group.id === 'family') {
    if (seats >= 90) fit += 0.05;
    else if (seats < 45) fit -= 0.08;
  }
  if (group.id === 'couple' && seats < 60) fit += 0.04;
  if (group.id === 'colleagues' && seats >= 80) fit += 0.03;
  return Math.round(_psocNum(fit, 0.25, 0.98, 0.55) * 1000) / 1000;
}
/* 某一天四类结伴订单的构成（纯算）：街坊构成定底子，日子时段
 * 挪份额——同事午餐工作日齐、周末散；家庭周末节假日旺；
 * 朋友与情侣周五晚上和周末多。占比封顶、合计封顶，余下散客。 */
function _psocGroupsOf(store, mix, day) {
  var cal = _psocCalendar(day);
  var rest = cal.weekend || cal.holiday;
  var raw = {
    friends: (0.020 + mix.youth * 0.070 + mix.night * 0.025 + mix.income * 0.025
      - mix.family * 0.040) * (rest ? 1.35 : cal.friday ? 1.25 : 1),
    colleagues: (0.015 + mix.office * 0.200) * (rest ? 0.18 : 1),
    family: (0.015 + mix.family * 0.190) * (rest ? 1.45 : 0.75),
    couple: (0.020 + mix.youth * 0.055 + mix.income * 0.050 - mix.family * 0.015)
      * (rest ? 1.30 : cal.friday ? 1.25 : 1),
  };
  var people = {
    friends: 3.4 + mix.youth * 0.8,
    colleagues: 2.8 + mix.office * 0.7,
    family: 2.9 + mix.family * 0.9,
    couple: 2,
  };
  /* 人均花费相对散客：结伴点菜摊薄、套餐划算，人均略省；
   * 情侣约会反倒舍得。收入高舍得、价格敏感省着点。 */
  var perPerson = {
    friends: 0.82 - mix.priceSens * 0.08 + mix.income * 0.06,
    colleagues: 0.78 + mix.income * 0.05 - mix.priceSens * 0.04,
    family: 0.80 - mix.priceSens * 0.06 + mix.income * 0.03,
    couple: 0.98 + mix.income * 0.12 - mix.priceSens * 0.05,
  };
  var shares = {}, total = 0;
  _psocGroups.forEach(function (g) {
    shares[g.id] = _psocNum(raw[g.id], 0, _psocParams.shareCapEach, 0);
    total += shares[g.id];
  });
  if (total > _psocParams.shareCapTotal) {
    var scale = _psocParams.shareCapTotal / total;
    _psocGroups.forEach(function (g) { shares[g.id] *= scale; });
    total = _psocParams.shareCapTotal;
  }
  return _psocGroups.map(function (g) {
    var ppl = Math.round(people[g.id] * 10) / 10;
    return {
      id: g.id, name: g.name, pkgName: g.pkgName, when: g.when,
      share: Math.round(shares[g.id] * 1000) / 1000,
      people: ppl,
      perPerson: Math.round(perPerson[g.id] * 100) / 100,
      ticketMul: Math.round(ppl * perPerson[g.id] * 100) / 100,
      fit: _psocFitOf(store, g),
    };
  });
}
/* 套餐增量（纯算）：只多引一小截，绝不把整份结伴占比再乘一
 * 遍。当天这类客人占比越高、业态越对路，增量越大；同事套餐
 * 撞上周末占比塌下去，增量跟着塌。两截各自封顶。 */
function _psocDeltas(groupRow, fit) {
  var fitAdj = 0.65 + 0.55 * _psocClamp01(fit);
  var traffic = Math.min(_psocParams.trafficDeltaCap,
    Math.max(0, groupRow.share) * 0.10 * fitAdj);
  var ticket = Math.min(_psocParams.ticketDeltaCap,
    Math.max(0, groupRow.share) * 0.055 * fitAdj *
    Math.min(1.6, Math.max(0, groupRow.ticketMul - 1) / 1.2));
  return {
    trafficDelta: Math.round(traffic * 10000) / 10000,
    ticketDelta: Math.round(ticket * 10000) / 10000,
  };
}
function _psocActivePkg(storeId, day) {
  var st = _psocPeek();
  if (!st) return null;
  var pkg = st.packages[String(storeId)];
  if (!pkg || day < pkg.startDay || day > pkg.untilDay) return null;
  return pkg;
}
/* 今天这家店结伴客人的构成（只读，不落键不动账）：四类占比、
 * 人数、每桌花费倍数摆给老板看；正推着套餐时 applied 两截
 * 才是真正进经营账的增量，没推恒 0。关店与坏输入返回 null。 */
function popSocialOf(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _psocStoreById(storeOrId);
  if (!store || _psocBadId(store.id) || !_psocOpen(store)) return null;
  var d = (day == null) ? _psocDay() : Math.round(_psocNum(day, 0, 100000, _psocDay()));
  var got = _psocMixOf(store, d);
  var cal = _psocCalendar(d);
  var groups = _psocGroupsOf(store, got.mix, d);
  var groupShare = Math.round(groups.reduce(function (a, g) { return a + g.share; }, 0) * 1000) / 1000;
  var groupTicket = groups.reduce(function (a, g) { return a + g.share * g.ticketMul; }, 0);
  /* blended：全店每桌花费相对纯散客；groupTicketMul：结伴桌本身 */
  var blended = Math.round(((1 - groupShare) + groupTicket) * 100) / 100;
  var groupTicketMul = groupShare > 0 ? Math.round(groupTicket / groupShare * 100) / 100 : 1;
  var top = groups.slice().sort(function (a, b) { return b.share - a.share; })[0];
  var pkg = _psocActivePkg(store.id, d);
  var applied = { trafficDelta: 0, ticketDelta: 0 };
  var pkgInfo = null;
  if (pkg) {
    var row = groups.filter(function (g) { return g.id === pkg.group; })[0];
    applied = _psocDeltas(row, pkg.fit);
    var gdef = _psocGroup(pkg.group);
    pkgInfo = {
      group: pkg.group, pkgName: gdef.pkgName,
      startDay: pkg.startDay, untilDay: pkg.untilDay,
      untilTxt: _psocDate(pkg.untilDay), cost: pkg.cost, fit: pkg.fit,
    };
  }
  return {
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    kind: String(store.kind || ''),
    day: d, dateTxt: _psocDate(d),
    weekend: cal.weekend, holiday: cal.holiday, friday: cal.friday,
    dayName: cal.holiday ? '节假日' : cal.weekend ? '周末' : cal.friday ? '周五' : '工作日',
    rough: got.rough, mix: got.mix,
    groups: groups, groupShare: groupShare,
    soloShare: Math.round((1 - groupShare) * 1000) / 1000,
    blendedTicketMul: blended, groupTicketMul: groupTicketMul,
    topGroup: top.id, topGroupName: top.name,
    pkg: pkgInfo, pushing: !!pkg,
    trafficDelta: applied.trafficDelta, ticketDelta: applied.ticketDelta,
  };
}
/* 增量单独看（只供摆数）：没推套餐恒 0。集成处不要拿它再乘
 * 街坊系数——用下面的 popSocialCombinedTrafficFactor。 */
function _psocHasActivePkg(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _psocStoreById(storeOrId);
  if (!store || _psocBadId(store.id) || !_psocOpen(store)) return false;
  var d = (day == null) ? _psocDay() : Math.round(_psocNum(day, 0, 100000, _psocDay()));
  return !!_psocActivePkg(store.id, d);
}
function popSocialTrafficDelta(storeOrId, day) {
  if (!_psocHasActivePkg(storeOrId, day)) return 0;
  var r = popSocialOf(storeOrId, day);
  return r ? r.trafficDelta : 0;
}
function popSocialTicketDelta(storeOrId, day) {
  if (!_psocHasActivePkg(storeOrId, day)) return 0;
  var r = popSocialOf(storeOrId, day);
  return r ? r.ticketDelta : 0;
}
function _psocClampFactor(f) {
  return Math.round(_psocNum(f, _psocParams.factorFloor, _psocParams.factorCap, 1) * 10000) / 10000;
}
/* 因果单一出口（来客）：街坊调整系数 + 套餐增量，共用
 * 0.94–1.06 总封顶。街坊那截读 popEnvCombinedFactor（已含
 * v3.26/v3.27），它不在场时退 popTrafficFactor，再不在场
 * 按 1。没推套餐时原样返回街坊系数；都没动过恒 1。 */
function popSocialCombinedTrafficFactor(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _psocStoreById(storeOrId);
  if (!store || _psocBadId(store.id) || !_psocOpen(store)) return 1;
  var base = 1;
  try {
    var f = null;
    if (typeof popEnvCombinedFactor === 'function') f = +popEnvCombinedFactor(store, day);
    else if (typeof popTrafficFactor === 'function') f = +popTrafficFactor(store, day);
    if (f != null && isFinite(f) && f > 0) base = f;
  } catch (e) {}
  var delta = popSocialTrafficDelta(store, day);
  if (!delta) return _psocClampFactor(base);
  return _psocClampFactor(base + delta);
}
/* 因果单一出口（客单）：既有每桌花费系数 + 套餐增量，压在
 * 既有客单封顶 1.45 之内、且不低于既有系数本身（设计那截
 * 不被套餐吃掉）。没推套餐原样返回既有系数；既有系数不在
 * 场按 1。 */
function popSocialCombinedTicketFactor(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _psocStoreById(storeOrId);
  if (!store || _psocBadId(store.id) || !_psocOpen(store)) return 1;
  var base = 1;
  try {
    if (typeof storeDesignTicketFactor === 'function') {
      var f = +storeDesignTicketFactor(store);
      if (isFinite(f) && f > 0) base = f;
    }
  } catch (e) {}
  var delta = popSocialTicketDelta(store, day);
  if (!delta) return Math.round(base * 10000) / 10000;
  return Math.round(Math.max(base, Math.min(_psocParams.ticketCap, base + delta)) * 10000) / 10000;
}

/* ---------- 老板亲手：推一档群体套餐 ---------- */
/* 报价（只读）：四档套餐各自的花费、契合、管期内平均约多引
 * 多少来客与每桌花费（按未来 21 天的日子逐日演算平均，周末
 * 与工作日都算进去），并点出最划算的一档。groupId 不传时
 * 按最划算的那档报价。 */
function popSocialQuote(storeId, groupId) {
  var store = _psocStoreById(storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再定。' };
  if (groupId != null && !_psocGroup(groupId)) {
    return { ok: false, reason: 'group', msg: '套餐只有朋友聚餐、同事午餐、家庭、情侣四档，选一档再推。' };
  }
  var today = _psocDay();
  var got = _psocMixOf(store, today);
  var seats = _psocSeats(store);
  var options = _psocGroups.map(function (g) {
    var fit = _psocFitOf(store, g);
    var cost = Math.round((_psocParams.pkgBaseCost + seats * _psocParams.pkgPerSeat) * g.costMul / 10) * 10;
    var tSum = 0, kSum = 0, shareSum = 0;
    for (var i = 0; i < _psocParams.pkgDays; i++) {
      var row = _psocGroupsOf(store, got.mix, today + i)
        .filter(function (x) { return x.id === g.id; })[0];
      var dl = _psocDeltas(row, fit);
      tSum += dl.trafficDelta; kSum += dl.ticketDelta; shareSum += row.share;
    }
    var todayRow = _psocGroupsOf(store, got.mix, today)
      .filter(function (x) { return x.id === g.id; })[0];
    return {
      group: g.id, name: g.name, pkgName: g.pkgName, when: g.when,
      cost: cost, fit: fit,
      shareToday: todayRow.share, people: todayRow.people, ticketMul: todayRow.ticketMul,
      avgShare: Math.round(shareSum / _psocParams.pkgDays * 1000) / 1000,
      trafficGainPct: Math.round(tSum / _psocParams.pkgDays * 1000) / 10,
      ticketGainPct: Math.round(kSum / _psocParams.pkgDays * 1000) / 10,
    };
  });
  var best = options.slice().sort(function (a, b) {
    return (b.trafficGainPct + b.ticketGainPct) - (a.trafficGainPct + a.ticketGainPct);
  })[0];
  var chosen = groupId ? options.filter(function (o) { return o.group === groupId; })[0] : best;
  var st = _psocPeek();
  var pkg = st ? st.packages[String(store.id)] : null;
  var active = !!(pkg && today >= pkg.startDay && today <= pkg.untilDay);
  /* 同档续推接旧到期日往后延；换档从今天起算自己那一轮，
   * 旧档剩下的天数不白送给新档 */
  var renewing = !!(active && pkg.group === chosen.group);
  var switching = !!(active && pkg.group !== chosen.group);
  var untilDay = renewing ? pkg.untilDay + _psocParams.pkgDays : today + _psocParams.pkgDays - 1;
  var can = true, reason = '';
  if (!_psocOpen(store)) {
    can = false;
    reason = String(store.name || '这家店') + '眼下没在营业，群体套餐等开起来再推。';
  } else if (active && pkg.untilDay - today > _psocParams.pkgRenewWindow) {
    can = false;
    reason = String(store.name || '这家店') + '正推着' + _psocGroup(pkg.group).pkgName +
      '（管到' + _psocDate(pkg.untilDay) + '），还剩 ' + (pkg.untilDay - today) +
      ' 天，临到期再续或换一档，别重复花钱。';
  }
  return {
    ok: true, can: can, reason: reason, today: today,
    storeId: store.id, storeName: String(store.name || '未命名门店'),
    group: chosen.group, pkgName: chosen.pkgName,
    cost: chosen.cost, fit: chosen.fit, days: _psocParams.pkgDays,
    renewing: renewing, switching: switching,
    startDay: renewing ? pkg.startDay : today,
    untilDay: untilDay, untilTxt: _psocDate(untilDay),
    trafficGainPct: chosen.trafficGainPct, ticketGainPct: chosen.ticketGainPct,
    recommended: best.group, recommendedName: best.pkgName,
    options: options, rough: got.rough,
  };
}
function popSocialPushDo(storeId, groupId, opts) {
  /* 兼容 popSocialPushDo(id, { founderConfirmed: true }) 写法 */
  if (groupId && typeof groupId === 'object' && !Array.isArray(groupId)) {
    opts = groupId; groupId = null;
  }
  opts = _psocOpts(opts);
  var q = popSocialQuote(storeId, groupId);
  if (!q.ok) return q;
  var what = '给' + q.storeName + '推' + q.pkgName;
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _psocCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _psocMoney(cash) + '，' + what + '要 ' + _psocMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _psocGate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = '群体套餐：' + q.storeName + '推' + q.pkgName + '，大桌布置与套餐牌跟上';
  if (!_psocSpend(q.cost, why, q.storeId)) {
    _psocGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _psocGateCommit(opts);
  var st = _psocEnsure();
  st.seq++;
  var prev = st.packages[String(q.storeId)];
  st.packages[String(q.storeId)] = {
    group: q.group,
    startDay: (prev && prev.group === q.group && q.today <= prev.untilDay) ? prev.startDay : q.today,
    untilDay: q.untilDay, cost: q.cost, fit: q.fit, expiredNotified: 0,
  };
  st.stats.pushes++;
  st.stats.costTotal += q.cost;
  var text = what + '推上了：套餐牌摆到门口、大桌提前留好，花了 ' + _psocMoney(q.cost) +
    (q.switching ? '，旧档到今天为止、新档从今天起算' : '') +
    '，管到' + q.untilTxt + '。结伴客人平日本来就在来客里，这档套餐只多引一小截——' +
    '管期内来客平均约多 ' + q.trafficGainPct + '%、每桌花费约多 ' + q.ticketGainPct +
    '%（哪天这类客人多，哪天多得明显；与街坊调整合起来至多多 6%）。';
  _psocLog(st, q.today, text);
  return { ok: true, storeId: q.storeId, group: q.group, pkgName: q.pkgName,
    cost: q.cost, fit: q.fit, untilDay: q.untilDay, untilTxt: q.untilTxt,
    trafficGainPct: q.trafficGainPct, ticketGainPct: q.ticketGainPct,
    msg: '✔ ' + text };
}
/* 日界/懒结算：套餐到期提醒一次，重复调不重复记；没动过这
 * 摊事直接返回不落键。 */
function popSocialTick(day) {
  var out = { packagesExpired: 0 };
  if (!_psocHasState()) return out;
  var today = (day == null) ? _psocDay() : Math.round(_psocNum(day, 0, 100000, _psocDay()));
  var st = _psocEnsure();
  if (!st) return out;
  Object.keys(st.packages).forEach(function (k) {
    var pkg = st.packages[k];
    if (today > pkg.untilDay && !pkg.expiredNotified) {
      pkg.expiredNotified = 1;
      out.packagesExpired++;
      var store = _psocStoreById(k);
      _psocLog(st, pkg.untilDay + 1, (store ? String(store.name || '门店') : '门店') +
        '的' + _psocGroup(pkg.group).pkgName + '到期了，套餐牌撤下来，多引的那一小截结伴客人回落了；想接着吃这口，再推一档。');
    }
  });
  return out;
}
/* 一屏读数（只读）：每家营业门店今天的结伴构成与套餐报价。
 * 不落键。 */
function popSocialView() {
  var today = _psocDay();
  var st = _psocPeek();
  var rows = _psocStores().filter(_psocOpen).map(function (s) {
    var r = popSocialOf(s, today);
    r.quote = popSocialQuote(s.id);
    r.trafficFactor = popSocialCombinedTrafficFactor(s, today);
    r.ticketFactor = popSocialCombinedTicketFactor(s, today);
    return r;
  }).filter(Boolean);
  rows.sort(function (a, b) { return b.groupShare - a.groupShare; });
  var stats = st ? st.stats : { pushes: 0, costTotal: 0 };
  return {
    today: today, dateTxt: _psocDate(today), engaged: !!st,
    stores: rows,
    pushingCount: rows.filter(function (r) { return r.pushing; }).length,
    stats: stats,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function popSocialKpis() {
  var v = popSocialView();
  return [
    ['正推群体套餐的店', v.pushingCount ? v.pushingCount + ' 家' : '还没有'],
    ['今天结伴客人最旺的店', v.stores.length
      ? v.stores[0].storeName + ' · 结伴订单约占 ' + Math.round(v.stores[0].groupShare * 100) + '%'
      : '没有营业门店'],
    ['今天最旺的一类', v.stores.length ? v.stores[0].topGroupName : '暂无'],
    ['群体套餐已花', v.stats.costTotal ? _psocMoney(v.stats.costTotal) : '还没花过'],
  ];
}
function popSocialEffect() {
  var v = popSocialView();
  var byStore = {};
  v.stores.forEach(function (r) {
    if (r.pushing) {
      byStore[String(r.storeId)] = {
        group: r.pkg.group, trafficDelta: r.trafficDelta, ticketDelta: r.ticketDelta,
        trafficFactor: r.trafficFactor, ticketFactor: r.ticketFactor,
      };
    }
  });
  return { engaged: v.engaged, pushing: v.pushingCount, byStore: byStore, stats: v.stats };
}

/* 结伴下馆子卡：四类客人占比、人数、每桌花费与套餐按钮摆在
 * 眼前。打开时先懒结算；没动过这摊事时只看不落键。 */
function popSocialCardHTML() {
  popSocialTick();
  var v = popSocialView();
  var msg = _psocMsg;
  _psocMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var pct = function (x) { return Math.round(x * 100) + '%'; };
  var rows = v.stores.map(function (r) {
    var head = '<b>' + _psocEsc(r.storeName) + '</b> <span class="pill">今天' + _psocEsc(r.dayName) +
      ' · 结伴订单约占 ' + pct(r.groupShare) + '</span><br>' +
      '<small style="color:var(--mut)">' + _psocEsc(r.city) +
      (r.zone ? ' · ' + _psocEsc(r.zone) : ' · 商圈暂缺') +
      ' · 散客约占 ' + pct(r.soloShare) + ' · 结伴桌每桌花费约是散客的 ' + r.groupTicketMul.toFixed(2) + ' 倍' +
      (r.rough ? '（街坊构成粗估）' : '') + '</small>';
    var bars = r.groups.map(function (g) {
      return '<div style="display:flex;align-items:center;gap:8px;font-size:11.5px;font-weight:700;line-height:1.7">' +
        '<span style="min-width:64px">' + _psocEsc(g.name) + '</span>' +
        '<span style="flex:1;height:8px;border:1px solid var(--line,#888);border-radius:4px;overflow:hidden" aria-hidden="true">' +
        '<span style="display:block;height:100%;width:' + Math.round(g.share * 100) + '%;background:var(--acc,#F5C86B)"></span></span>' +
        '<span>订单约' + pct(g.share) + ' · 每桌约' + g.people + '人 · 每桌花费约' + g.ticketMul.toFixed(2) + '倍</span></div>' +
        '<div style="font-size:11px;color:var(--mut);font-weight:700;margin-left:72px">' + _psocEsc(g.when) + '</div>';
    }).join('');
    var status = r.pushing
      ? '<div style="font-size:11.5px;font-weight:700;margin-top:2px">正推着' + _psocEsc(r.pkg.pkgName) +
        '，管到' + _psocEsc(r.pkg.untilTxt) + '；今天来客约多 ' +
        (Math.round(r.trafficDelta * 1000) / 10) + '%、每桌花费约多 ' +
        (Math.round(r.ticketDelta * 1000) / 10) + '%。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">还没推群体套餐，结伴客人照平日来，来客与每桌花费一分不变；最划算的是' +
        _psocEsc(r.quote.recommendedName) + '。</div>';
    var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);';
    var btns = r.quote.options.map(function (o) {
      var label = '推' + o.pkgName + ' · 花 ' + _psocMoney(o.cost) +
        ' · 来客约多 ' + o.trafficGainPct + '%';
      if (!r.quote.can) {
        return '<button class="actBtn" disabled aria-pressed="false" style="' + btnStyle + '">✕ ' + _psocEsc(label) + '</button>';
      }
      var hot = o.group === r.quote.recommended
        ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;' : '';
      return '<button class="actBtn" data-popsoc-push="' + _psocEsc(String(r.storeId)) + '|' + o.group +
        '" aria-pressed="false" style="' + btnStyle + hot + '">' + _psocEsc(label) + '</button>';
    }).join('');
    var whyNot = r.quote.can ? ''
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _psocEsc(r.quote.reason) + '</div>';
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<div>' + head + '</div>' + bars + status +
      '<div style="margin-top:6px">' + btns + '</div>' + whyNot + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="popSocialCard" style="margin-bottom:12px"><h4>结伴下馆子</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('正推群体套餐的店', v.pushingCount ? v.pushingCount + ' 家' : '还没有', '一档管 21 天，到期自动回落') +
    kpi('今天结伴客人最旺的店', v.stores.length ? _psocEsc(v.stores[0].storeName) : '暂无',
      v.stores.length ? '结伴订单约占 ' + pct(v.stores[0].groupShare) : '有营业门店后摆在这里') +
    kpi('今天最旺的一类', v.stores.length ? _psocEsc(v.stores[0].topGroupName) : '暂无', '周末家庭多，工作日同事午餐齐') +
    kpi('群体套餐已花', v.stats.costTotal ? _psocMoney(v.stats.costTotal) : '还没花过', '套餐只多引一小截，不重复算平日的结伴客') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">朋友聚餐、同事午餐、一家人下馆子、情侣约会——哪类客人多，看街坊构成，也看日子：周末家庭多，工作日午市同事齐，周五晚上朋友与情侣多。结伴客人平日本来就在来客里，推一档群体套餐只多引一小截，没推一分不变。</div>' +
    '<div class="toolRow"><span class="cnt popSocialMsg">' + _psocEsc(msg) + '</span></div>' +
    (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，结伴客人的事等门店开起来再办。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _psocEsc(_psocDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _psocConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function popSocialBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _psocMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-popsoc-push]').forEach(function (b) {
    b.addEventListener('click', function () {
      var parts = String(b.getAttribute('data-popsoc-push') || '').split('|');
      var id = parts[0], groupId = parts[1];
      var q = popSocialQuote(id, groupId);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_psocConfirm('给' + q.storeName + '推' + q.pkgName + '，花 ' + _psocMoney(q.cost) +
        '，管到' + q.untilTxt + '，管期内来客平均约多 ' + q.trafficGainPct +
        '%、每桌花费约多 ' + q.ticketGainPct + '%。确认吗？')) return;
      var run = function (opts) { return popSocialPushDo(id, groupId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _psocConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 运营管理中心页挂载：把结伴下馆子卡摆到眼前，按钮点完重画。 */
function popSocialMount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="popSocialBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#popSocialBox');
  var draw = function () {
    box.innerHTML = popSocialCardHTML();
    popSocialBind(box, draw);
  };
  draw();
}
