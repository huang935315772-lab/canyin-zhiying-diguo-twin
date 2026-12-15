/* ================= 街坊环境反应深化（sandbox/pop-env-ops.js）v3.27 B组 =================
 * v3.26 已把周边居民画像与一截环境差（天气/周末节假日/发薪旬/
 * 促销/拥堵，封顶 ±2.5 个百分点）接进来客。本文件在它之上把
 * 「同一场雨、同一场堵，对不同街坊不一样」算细一层：
 *   ① 构成差异化：步行来的多，雨天掉得狠但外卖补一截；开车
 *      来的多，堵车与大雾掉得狠；家庭多，节假日周末涨、雨天
 *      带孩子出门更谨慎；年轻人多，高温夜宵与促销响应旺；
 *      上班族多，工作日午市旺、节假日周末空；价格敏感的街坊
 *      发薪旬松、月底紧、促销来得齐。另有两处叠加：雨天撞上
 *      周末，家庭那截再掉一点；雨天又堵车，开车那截再掉一点。
 *   ② 防双计（关键）：本文件先算「算细之后环境差应有的样子」
 *      （目标值，封顶 ±3.5 个百分点），再减去 v3.26 已经算进
 *      来客的那一截（popDemandOf 的 envDelta），只留差额这一
 *      小截增量（再封顶 ±1.2 个百分点）。同一场雨只算一遍，
 *      本文件补的只是 v3.26 没算细的构成差异。
 *   ③ 单一出口、共用总封顶：来客只经 popEnvCombinedFactor
 *      一处出口 = v3.26 街坊系数 + 本文件增量，仍共用
 *      0.94–1.06 总封顶，不另开一层。没按街坊口味调整过的
 *      店增量恒为 0、系数恒为 1，开局与旧档零变化；调整到期
 *      自动回落。只看反应明细（popEnvReactionOf / 卡片）不落
 *      键、不动账、不改任何状态。
 *   ④ 街坊构成读 v3.26 画像（popProfileOf）；画像不在场时按
 *      门店城市/商圈/业态确定性派生一副粗构成并明说粗估。
 *      天气/拥堵/促销同样优先读 v3.26 已读到的那份（经
 *      popDemandOf），不在场时守卫直读城里天气账，读不到
 *      明说暂缺、那一截不瞎编。坏数据（天文数、假占比、原型
 *      键、关了的店）一律清洗或拒绝，系数恒回 1。
 * 文案只写游戏世界里的事（哪片街坊、什么天气、谁多谁少、
 * 来客约多几成），日期一律年月日。
 * 集成（集成组）：本文件排在 pop-ops.js 之后拼入。来客接线
 * 只改一处：把 v3.26 建议接的 popTrafficFactor(store, d)
 * 换成 popEnvCombinedFactor(store, d)（它内部已含 v3.26 那
 * 一截），不要两个系数相乘、不要再叠封顶。运营页可摆
 * popEnvCardHTML() 一张卡（纯展示无按钮）；不摆也不影响
 * 来客。无需日界调用、无需读档恢复（本文件无自有状态）。 */
var _penvParams = {
  targetCap: 0.035,        /* 算细后环境差目标值封顶 ±3.5 个百分点 */
  incrementCap: 0.012,     /* 只补 v3.26 没算细的增量，封顶 ±1.2 个百分点 */
  factorFloor: 0.94,       /* 与 v3.26 共用总封顶下限 */
  factorCap: 1.06,         /* 与 v3.26 共用总封顶上限 */
};
function _penvNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _penvClamp01(v) { return _penvNum(v, 0, 1, 0); }
function _penvBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _penvDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _penvDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _penvEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _penvHash(str) {
  var h = 2166136261, s = String(str);
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return h >>> 0;
}
function _penvJitter(key, salt) {
  return ((_penvHash(key + '|' + salt) % 2001) - 1000) / 1000;
}
function _penvStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_penvBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _penvStoreById(id) {
  if (_penvBadId(id)) return null;
  var found = null;
  _penvStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _penvOpen(s) {
  return !!s && s.status !== '已关店' && s.status !== '停业整顿' && s.status !== '装修中' && s.status !== 'closed';
}

/* ---------- 街坊构成：优先读 v3.26 画像，缺席确定性派生 ---------- */
/* 坏占比清洗：每项钳回 0–1，出行四项按比例归一凑满一整份。 */
function _penvCleanMix(raw) {
  var m = {
    walk: _penvClamp01(raw.walk), car: _penvClamp01(raw.car),
    metro: _penvClamp01(raw.metro), bus: _penvClamp01(raw.bus),
    family: _penvClamp01(raw.family), youth: _penvClamp01(raw.youth),
    office: _penvClamp01(raw.office), student: _penvClamp01(raw.student),
    income: _penvClamp01(raw.income), priceSens: _penvClamp01(raw.priceSens),
    takeout: _penvClamp01(raw.takeout), night: _penvClamp01(raw.night),
  };
  var sum = m.walk + m.car + m.metro + m.bus;
  if (sum > 0.01) {
    m.walk /= sum; m.car /= sum; m.metro /= sum; m.bus /= sum;
  } else {
    m.walk = 0.34; m.car = 0.26; m.metro = 0.24; m.bus = 0.16;
  }
  Object.keys(m).forEach(function (k) { m[k] = Math.round(m[k] * 1000) / 1000; });
  return m;
}
/* 画像不在场时的粗构成：商圈关键词定大盘，与 v3.26 同方向，
 * 同一片商圈每次派生都是同一副样子。 */
function _penvDeriveMix(store) {
  var zone = String(store.zone || ''), key = String(store.city || '') + '|' + zone;
  var base = { youth: 0.42, income: 0.55, office: 0.30, family: 0.30, student: 0.06 };
  if (/大学|下沙|五角场|学生/.test(zone)) base = { youth: 0.62, income: 0.38, office: 0.16, family: 0.12, student: 0.45 };
  else if (/陆家嘴|福田中心|科技园|高新|滨江|金融|CBD|写字楼/.test(zone)) base = { youth: 0.45, income: 0.78, office: 0.62, family: 0.18, student: 0.04 };
  else if (/社区|客村|员村|同和|嘉禾|市桥|闵行|通州|宝安|龙岗|白云/.test(zone)) base = { youth: 0.38, income: 0.52, office: 0.28, family: 0.46, student: 0.05 };
  else if (/天河|静安寺|徐家汇|三里屯|湖滨|太古里|春熙路|海岸城|中关村|望京|西湖/.test(zone)) base = { youth: 0.52, income: 0.66, office: 0.36, family: 0.24, student: 0.08 };
  var income = _penvClamp01(base.income + _penvJitter(key, 'inc') * 0.03);
  var youth = _penvClamp01(base.youth + _penvJitter(key, 'youth') * 0.04);
  var office = _penvClamp01(base.office + _penvJitter(key, 'office') * 0.03);
  var family = _penvClamp01(base.family + _penvJitter(key, 'family') * 0.03);
  var car = _penvClamp01(0.10 + income * 0.42 - base.student * 0.12);
  var metro = _penvClamp01(0.22 + office * 0.30 - car * 0.15);
  var walk = _penvClamp01(1 - car - metro - 0.08);
  return _penvCleanMix({
    walk: walk, car: car, metro: metro, bus: 1 - car - metro - walk,
    family: family, youth: youth, office: office, student: base.student,
    income: income,
    priceSens: _penvClamp01(0.92 - income * 0.62 + base.student * 0.28),
    takeout: _penvClamp01(0.22 + youth * 0.48 + office * 0.18 - family * 0.14),
    night: _penvClamp01(0.12 + youth * 0.58 - family * 0.10),
  });
}
function _penvMixOf(store, day) {
  try {
    if (typeof popProfileOf === 'function') {
      var p = popProfileOf(store, day);
      if (p && typeof p === 'object') {
        return { mix: _penvCleanMix(p), profile: p, rough: false };
      }
    }
  } catch (e) {}
  return { mix: _penvDeriveMix(store), profile: null, rough: true };
}

/* ---------- 环境输入：优先用 v3.26 已读到的那份 ---------- */
function _penvCalendar(day) {
  var dt;
  try { dt = (typeof gameDate === 'function') ? gameDate(day) : new Date(2026, 4, 4 + (day - 1)); }
  catch (e) { dt = new Date(2026, 4, 4 + (day - 1)); }
  var m = dt.getMonth() + 1, d = dt.getDate(), wd = dt.getDay();
  return {
    monthDay: d, weekend: wd === 0 || wd === 6,
    holiday: (m === 10 && d <= 7) || (m === 1 && d >= 28) || (m === 2 && d <= 4) || (m === 5 && d <= 5),
  };
}
function _penvEnvInputs(store, day) {
  /* v3.26 在场：天气/节假日/促销/拥堵与已算进的那一截同源读，
   * 保证减法减的正是已经算过的数，不各读各的对不上。 */
  try {
    if (typeof popDemandOf === 'function') {
      var dm = popDemandOf(store, day);
      if (dm && typeof dm === 'object') {
        var cal = _penvCalendar(day);
        return {
          weather: String(dm.weather || ''), weatherKnown: !!dm.weatherKnown,
          weekend: !!dm.weekend, holiday: !!dm.holiday, monthDay: cal.monthDay,
          promo: !!dm.promo,
          congestion: (dm.congestion == null || !isFinite(+dm.congestion)) ? null : _penvClamp01(dm.congestion),
          countedDelta: _penvNum(dm.envDelta, -0.025, 0.025, 0),
          countedKnown: true,
        };
      }
    }
  } catch (e) {}
  var cal2 = _penvCalendar(day);
  var weather = '', weatherKnown = false, congestion = null, promo = false;
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.wxForecast === 'function') {
      var w = DynCity.wxForecast(day, { city: String(store.city || '广州') });
      if (w) { weather = String(w); weatherKnown = true; }
    }
  } catch (e) {}
  try {
    if (typeof DynCity !== 'undefined' && DynCity && typeof DynCity.congestionIndex === 'function') {
      var c = +DynCity.congestionIndex({ hour: 12, flow: 0.6, weather: weather || 'sun', holiday: cal2.holiday });
      if (isFinite(c)) congestion = _penvClamp01(c);
    }
  } catch (e) {}
  try { if (typeof groupbuyTrafficBonus === 'function' && (+groupbuyTrafficBonus(day) || 0) > 0) promo = true; } catch (e) {}
  try { if (typeof abBrandCampaignRunning === 'function' && abBrandCampaignRunning(day)) promo = true; } catch (e) {}
  return {
    weather: weather, weatherKnown: weatherKnown,
    weekend: cal2.weekend, holiday: cal2.holiday, monthDay: cal2.monthDay,
    promo: promo, congestion: congestion,
    countedDelta: 0, countedKnown: false,
  };
}
function _penvAdjusting(store, profile, day) {
  /* 调整期判定与 v3.26 同口径：画像说了算；画像不在场恒否，
   * 增量不咬进来客，开局零变化不靠猜。 */
  if (!profile) return false;
  try {
    if (typeof popTrafficFactor === 'function') {
      /* 系数不为 1 必在调整期；系数恰为 1 也可能在调整期被环境
       * 抵消，故再看画像的调整标记与到期日。 */
      if (popTrafficFactor(store, day) !== 1) return true;
    }
  } catch (e) {}
  return !!(profile.adjusting && (profile.adjustUntilDay == null || day <= profile.adjustUntilDay));
}

/* ---------- 差异化反应：算细后的目标值 ---------- */
function _penvTargetParts(store, mix, env) {
  var parts = [];
  var add = function (name, delta, text) {
    if (Math.abs(delta) < 0.0005) return;
    parts.push({ name: name, delta: delta, text: text });
  };
  var rainy = env.weatherKnown && (env.weather === 'rain' || env.weather === 'storm' || env.weather === 'snow');
  if (rainy) {
    var rainCut = -(mix.walk * 0.05 + mix.bus * 0.02 + mix.family * 0.018)
      - (env.weather === 'storm' ? mix.walk * 0.02 + mix.car * 0.01 : 0)
      + mix.takeout * 0.02;
    add(env.weather === 'storm' ? '暴雨' : env.weather === 'snow' ? '下雪' : '下雨', rainCut,
      '步行与坐公交来的街坊出门少了，带孩子的家庭更谨慎；爱点外卖的那截改点外卖，补回一点');
    if (env.weekend || env.holiday) {
      add('雨天撞上休息日', -mix.family * mix.walk * 0.03,
        '休息日本是家庭下馆子的日子，雨一淋，步行来的家庭多半改天再来');
    }
  } else if (env.weatherKnown && env.weather === 'heat') {
    add('高温', mix.night * 0.03 + mix.youth * 0.012 - mix.family * 0.01 - mix.office * 0.008,
      '天热，年轻人晚上出来吃夜宵喝冰饮的多，家庭与上班族白天出门反倒少');
  } else if (env.weatherKnown && env.weather === 'cold') {
    var hotpot = String(store.kind || '') === '火锅';
    add('寒潮', hotpot ? 0.025 + mix.family * 0.008 : mix.family * 0.012 - mix.walk * 0.01,
      hotpot ? '天冷，街坊想吃火锅暖身子，家庭客也愿意就近下馆子'
        : '天冷，家庭客愿意就近下馆子，步行来的那截出门少一点');
  } else if (env.weatherKnown && env.weather === 'fog') {
    add('大雾', -(mix.car * 0.03 + mix.bus * 0.01),
      '雾大，开车与坐公交来的街坊出门谨慎，步行地铁那截不受影响');
  }
  if (env.holiday) {
    add('节假日', mix.family * 0.045 + mix.youth * 0.015 - mix.office * 0.035,
      mix.office >= 0.45 ? '放假写字楼空了，上班族那截客人没了，家庭与年轻人补不回来'
        : '放假街坊一家人出来吃饭的多，年轻人也出来逛吃');
  } else if (env.weekend) {
    add('周末', mix.family * 0.04 + mix.youth * 0.012 - mix.office * 0.045,
      mix.office >= 0.45 ? '周末写字楼清净，午市那截上班族不在，家庭客补不回来'
        : '周末家庭与年轻人出来逛吃的多');
  } else {
    add('工作日', mix.office * 0.018 - mix.family * 0.004,
      mix.office >= 0.45 ? '上班族都在，午市是这片街坊最旺的时候'
        : '工作日街坊各忙各的，午市上班族撑起一截');
  }
  if (env.monthDay >= 10 && env.monthDay <= 16) {
    add('发薪旬', 0.004 + mix.priceSens * 0.014 + (1 - mix.income) * 0.008,
      '月中前后街坊刚发工资，手头紧的那截也舍得下馆子');
  } else if (env.monthDay >= 25) {
    add('月底', -mix.priceSens * 0.01,
      '月底街坊手头紧，对价格敏感的那截先把下馆子往后推');
  }
  if (env.promo) {
    add('店里促销', mix.priceSens * 0.02 + mix.youth * 0.008 - mix.income * 0.004,
      '这片街坊对价格敏感、年轻人又爱凑热闹，促销一喊来得比别处齐');
  }
  if (env.congestion != null && env.congestion >= 0.55) {
    var congDelta = -env.congestion * (mix.car * 0.045 + mix.bus * 0.015)
      + mix.walk * 0.01 + mix.metro * 0.008;
    add('路上拥堵', congDelta,
      mix.car >= 0.38 ? '路上堵，开车来的街坊改天再来，步行地铁那截改成就近吃'
        : '路上堵，街坊改成就近步行下馆子，地铁来的不受影响');
    if (rainy) {
      add('雨天又堵车', -mix.car * 0.015,
        '雨天路面更堵，开车来的街坊又少一截');
    }
  }
  return parts;
}

/* 今天这家店街坊的环境反应明细（只读，不落键不动账）：
 * targetDelta 是算细后的环境差，countedDelta 是 v3.26 已算进
 * 来客的那一截，incrementDelta 是本文件只补的差额小截；
 * 没在调整期的店 appliedDelta 恒 0——明细摆给老板看，
 * 来客一分不变。关了的店与坏输入返回 null。 */
function popEnvReactionOf(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _penvStoreById(storeOrId);
  if (!store || _penvBadId(store.id) || !_penvOpen(store)) return null;
  var d = (day == null) ? _penvDay() : Math.round(_penvNum(day, 0, 100000, _penvDay()));
  var got = _penvMixOf(store, d);
  var mix = got.mix, profile = got.profile;
  var env = _penvEnvInputs(store, d);
  var rawParts = _penvTargetParts(store, mix, env);
  var rawTarget = rawParts.reduce(function (a, x) { return a + x.delta; }, 0);
  var target = _penvNum(rawTarget, -_penvParams.targetCap, _penvParams.targetCap, 0);
  var increment = _penvNum(target - env.countedDelta,
    -_penvParams.incrementCap, _penvParams.incrementCap, 0);
  var adjusting = _penvAdjusting(store, profile, d);
  var round4 = function (x) { return Math.round(x * 10000) / 10000; };
  return {
    storeId: store.id,
    storeName: String(store.name || '未命名门店'),
    city: String(store.city || ''), zone: String(store.zone || ''),
    day: d, dateTxt: _penvDate(d),
    rough: got.rough,
    weather: env.weather, weatherKnown: env.weatherKnown,
    weekend: env.weekend, holiday: env.holiday, promo: env.promo,
    congestion: env.congestion == null ? null : Math.round(env.congestion * 100) / 100,
    mix: mix,
    parts: rawParts.map(function (x) {
      return { name: x.name, deltaPct: Math.round(x.delta * 1000) / 10, text: x.text };
    }),
    targetDelta: round4(target),
    countedDelta: round4(env.countedDelta),
    incrementDelta: round4(increment),
    adjusting: adjusting,
    appliedDelta: adjusting ? round4(increment) : 0,
  };
}
/* 本文件增量单独看的系数：1 + 已生效增量。没调整/关店/坏
 * 输入恒 1。集成处不要拿它再乘 v3.26 系数——用下面的
 * popEnvCombinedFactor 一处出口。 */
function popEnvIncrementFactor(storeOrId, day) {
  var r = popEnvReactionOf(storeOrId, day);
  if (!r) return 1;
  return Math.round((1 + r.appliedDelta) * 10000) / 10000;
}
function _penvClampFactor(f) {
  return Math.round(_penvNum(f, _penvParams.factorFloor, _penvParams.factorCap, 1) * 10000) / 10000;
}
/* 因果单一出口：v3.26 街坊系数 + 本文件环境增量，共用
 * 0.94–1.06 总封顶。没调整过的店恒 1，开局零变化。 */
function popEnvCombinedFactor(storeOrId, day) {
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _penvStoreById(storeOrId);
  if (!store || _penvBadId(store.id) || !_penvOpen(store)) return 1;
  var base = 1;
  try {
    if (typeof popTrafficFactor === 'function') {
      var f = +popTrafficFactor(store, day);
      if (isFinite(f) && f > 0) base = f;
    }
  } catch (e) {}
  if (base === 1) {
    /* v3.26 系数恒 1 时增量也不生效（没调整或已到期），
     * 避免环境差绕过「先调研再调整」直接咬进来客。 */
    var r0 = popEnvReactionOf(store, day);
    if (!r0 || !r0.adjusting) return 1;
    return _penvClampFactor(1 + r0.appliedDelta);
  }
  var r = popEnvReactionOf(store, day);
  return _penvClampFactor(base + (r ? r.appliedDelta : 0));
}
/* 一屏读数（只读）：每家营业门店今天的环境反应与增量。 */
function popEnvView(day) {
  var d = (day == null) ? _penvDay() : Math.round(_penvNum(day, 0, 100000, _penvDay()));
  var rows = _penvStores().filter(_penvOpen).map(function (s) {
    var r = popEnvReactionOf(s, d);
    r.factor = popEnvCombinedFactor(s, d);
    return r;
  }).filter(Boolean);
  rows.sort(function (a, b) { return b.targetDelta - a.targetDelta; });
  return { day: d, dateTxt: _penvDate(d), stores: rows,
    adjustingCount: rows.filter(function (r) { return r.adjusting; }).length };
}
function popEnvKpis() {
  var v = popEnvView();
  var top = v.stores[0], bottom = v.stores[v.stores.length - 1];
  var pctTxt = function (x) { return (x > 0 ? '+' : '') + (Math.round(x * 1000) / 10) + '%'; };
  return [
    ['今天环境最帮衬的店', top ? top.storeName + ' · ' + pctTxt(top.targetDelta) : '没有营业门店'],
    ['今天环境最拖后腿的店', bottom && v.stores.length > 1 ? bottom.storeName + ' · ' + pctTxt(bottom.targetDelta) : '暂无'],
    ['环境增量生效中', v.adjustingCount ? v.adjustingCount + ' 家' : '还没有'],
  ];
}

/* 街坊环境反应卡：今天天气日子对每片街坊意味着什么、增量
 * 生效没有。纯展示无按钮，只看不落键。 */
function popEnvCardHTML() {
  var v = popEnvView();
  var pct = function (x) { return Math.round(x * 100) + '%'; };
  var pctTxt = function (x) { return (x > 0 ? '+' : '') + (Math.round(x * 1000) / 10) + '%'; };
  var rows = v.stores.map(function (r) {
    var head = '<b>' + _penvEsc(r.storeName) + '</b> <span class="pill">今天环境 ' +
      pctTxt(r.targetDelta) + '</span><br>' +
      '<small style="color:var(--mut)">' + _penvEsc(r.city) +
      (r.zone ? ' · ' + _penvEsc(r.zone) : ' · 商圈暂缺') +
      ' · 步行' + pct(r.mix.walk) + ' 开车' + pct(r.mix.car) +
      ' 地铁' + pct(r.mix.metro) + ' 公交' + pct(r.mix.bus) +
      ' · 家庭' + pct(r.mix.family) + ' 年轻人' + pct(r.mix.youth) +
      (r.rough ? '（构成粗估）' : '') + '</small>';
    var parts = r.parts.length
      ? '<div style="font-size:11.5px;font-weight:700;line-height:1.7;margin-top:2px">' +
        r.parts.map(function (x) {
          return _penvEsc(x.name) + '（' + (x.deltaPct > 0 ? '+' : '') + x.deltaPct + '%）' + _penvEsc(x.text);
        }).join('；') + '。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">今天天气日子都平稳，街坊出门吃饭的劲头没什么变化。</div>';
    var applied = r.adjusting
      ? '<div style="font-size:11.5px;font-weight:700;margin-top:2px">正按街坊口味调整着，今天环境这一截来客约 ' +
        pctTxt(r.appliedDelta) + '（与街坊调整合起来至多多 6%、至多少 6%）。</div>'
      : '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:2px">还没按街坊口味调整，这截环境反应只摆给老板看，来客一分不变；先做居民调研、再按口味调整才咬得进来。</div>';
    var wxNote = r.weatherKnown ? '' :
      '<div style="font-size:11.5px;color:var(--mut);font-weight:700">今天天气暂缺，天气那截没算进去。</div>';
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      head + parts + applied + wxNote + '</div>';
  }).join('');
  return '<div class="miniCard glass" id="popEnvCard" style="margin-bottom:12px"><h4>街坊环境反应</h4>' +
    '<div class="cpNote" style="margin:6px 0">同一场雨、同一场堵，对不同街坊不一样：步行来的多雨天掉得狠，开车来的多堵车掉得狠，家庭多节假日旺，上班族多周末空。' +
    _penvEsc(v.dateTxt) + '每家店门口那圈街坊的反应摆在下面；按口味调整过的店，这截差异才进当天的来客。</div>' +
    (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，街坊环境的事等门店开起来再看。</div>') +
    '</div>';
}
