/* ================= 区域扩张（sandbox/region.js）v2.54 =================
 * 老板在三大城市群里落子到一定规模后，可以亲手给这一片设一个
 * 区域总部，把几座城的店拢到一处管、货拢到一处送。全部玩家
 * 亲手开启，默认开局零变化：
 *  1) 城市群总览（只读现算）：粤港澳大湾区（广州 / 深圳）、
 *     长三角（上海 / 杭州）、京津冀（北京）。门店数读
 *     GAME.state.stores.list 里每家店的 city 现数；读不到门店
 *     名册就标「暂无」，不编数。只看不落键、不动现金。
 *  2) 区域总部：某个城市群里有 3 家（含）以上的店，老板可以
 *     亲手设立。设立费 ¥300,000 当场真扣，现金不够整笔拒绝、
 *     什么都不改。运营费 ¥40,000 / 月，按设立日起每满 30 天
 *     在日界结算一次（设立当天不另收当月运营费，设立费里含
 *     头一个月）。撤销后往后不再扣运营费；已经欠下的运营费
 *     还欠着，补清了才能在这一片重新设立。
 *  3) 跨城供应链协同：设了区域总部的城市群可以亲手开启，
 *     不另收费，含在运营费里。几座城的货统一订、统一送，
 *     省下的钱按群内门店数算：每家店每月省 ¥12,000，单群
 *     每月封顶 ¥96,000（8 家店封顶），随运营费同一天结算、
 *     真进现金。只算这一份，不在别处重复算。
 *  4) 欠费：结算日现金不够付运营费，这笔记成欠账，协同省下
 *     的钱那一期停发（不补发）；老板亲手补清欠账后，从下一
 *     期起协同照常。补付现金不够同样整笔拒绝、零副作用。
 *  5) 设立费留账（v2.59）：每一次设立实付多少、第几天付的，
 *     逐笔记在这一片自己的账上（setupFeeRecords），不随往来
 *     记录滚动丢失；撤销再设立接着往后记，累计数逐笔相加。
 *     旧档往来记录里还找得到设立那笔的，读档时补进这本账；
 *     已经找不到了就标暂无，绝不拿眼下设立费的价钱冒充当年
 *     实付。往后新设立的那笔照常记上，只是更早那截仍标暂无。
 * 状态挂 GAME.state.region，玩家第一次成功设立才落键；只读、
 * 渲染、被拒绝的操作都不落键、不动现金；旧档没有这个键照常
 * 读（regionRestore 自愈残缺字段）。日界推进走
 * regionV254Tick(day)，同一期只结算一次，重复调不重复扣发；
 * 没这个键时直接返回、零变化。
 * 界面文案只写游戏世界里的事（城市群、区域总部、协同省钱），
 * 不写实现说法。
 * 加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 三大城市群与各自的城市 ---- */
var REGION_CLUSTERS = [
  { id: 'gba', name: '粤港澳大湾区', cities: ['广州', '深圳'],
    desc: '广州、深圳两座城挨得近，货和人都能互相照应。' },
  { id: 'yrd', name: '长三角', cities: ['上海', '杭州'],
    desc: '上海、杭州一带客人多、店也密，值得拢到一处管。' },
  { id: 'jjj', name: '京津冀', cities: ['北京'],
    desc: '眼下在北京落子，站稳了再往周边铺。' }
];
/* ---- 区域总部的规矩：门槛、设立费、运营费、协同省多少 ---- */
var REGION_HQ_MIN_STORES = 3;        // 群内满 3 家店才能设区域总部
var REGION_HQ_SETUP_FEE = 300000;    // 设立费，当场付清，含头一个月
var REGION_HQ_MONTHLY_FEE = 40000;   // 运营费，每满 30 天结算一次
var REGION_BILL_CYCLE_DAYS = 30;     // 结算周期（天），自设立日起算
var REGION_SYNERGY_PER_STORE = 12000; // 协同开启后每家店每月省下的钱
var REGION_SYNERGY_CAP = 96000;      // 单个城市群每月协同封顶
var REGION_LOG_CAP = 60;

/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _regionDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _regionState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _regionDay() { var st = _regionState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _regionNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _regionMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _regionEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _regionDef(id) {
  for (var i = 0; i < REGION_CLUSTERS.length; i++) if (REGION_CLUSTERS[i].id === id) return REGION_CLUSTERS[i];
  return null;
}
function _regionCash() { var st = _regionState(); return st && st.money ? _regionNum(st.money.cash) : null; }
/* 真扣 / 真补：走公司总账，办不动返回 false、什么都不改。 */
function _regionSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'region' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _regionEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'region' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _regionBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }

/* 群内门店现数：读门店名册的 city；名册读不到返回 null（暂无）。 */
function _regionStoreCounts(def) {
  var st = _regionState();
  var list = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : null;
  if (!list) return null;
  var perCity = {}, total = 0;
  def.cities.forEach(function (c) { perCity[c] = 0; });
  list.forEach(function (s) {
    if (s && typeof s === 'object' && perCity.hasOwnProperty(s.city)) {
      perCity[s.city] += 1;
      total += 1;
    }
  });
  return { perCity: perCity, total: total };
}
/* 这一片眼下做得怎么样，一句老板听得懂的话。 */
function _regionRating(total, covered, cityCount) {
  if (total == null) return '门店数暂无，先把店开起来再看这一片。';
  if (total === 0) return '还没落子，这一带是片空地。';
  if (total < REGION_HQ_MIN_STORES) return '刚起步，再开 ' + (REGION_HQ_MIN_STORES - total) + ' 家就能设区域总部。';
  if (total < 6) return '站稳了，够格设区域总部把这一片拢起来管。';
  if (total < 10) return '已经成气候了，是家里的一片重镇。';
  return '这一片的头牌，客人提起行无疆先想到这里。';
}
/* 协同每月能省多少：按群内门店数算，封顶；门店数暂无返回 null。 */
function _regionSynergySaving(total) {
  if (total == null) return null;
  return Math.min(REGION_SYNERGY_CAP, total * REGION_SYNERGY_PER_STORE);
}

/* 只读现有状态（不落键）；第一次成功设立时才 _regionEnsure 落键。 */
function _regionPeek() {
  var st = _regionState();
  return (st && st.region && typeof st.region === 'object' && !Array.isArray(st.region)) ? st.region : null;
}
function _regionEnsure() {
  var st = _regionState();
  if (!st) return null;
  if (!st.region || typeof st.region !== 'object' || Array.isArray(st.region)) {
    st.region = { clusters: {}, log: [], lastDay: _regionDay(), lastTickDay: _regionDay(), seq: 0 };
  }
  _regionHeal(st.region);
  return st.region;
}
/* 设立费逐笔留账：从往来记录里认设立那几笔实付（旧档补账用）。
 * 认不出、金额不对的都不算，绝不拿眼下价钱冒充。 */
function _regionSetupFeesFromLog(log, def) {
  var out = [];
  if (!Array.isArray(log) || !def) return out;
  log.forEach(function (e) {
    if (e && typeof e.text === 'string' && _regionNum(e.amount) != null && e.amount < 0 &&
        e.text.indexOf(def.name + '区域总部设立了') === 0) {
      out.push({ day: _regionNum(e.day) != null ? Math.floor(e.day) : null,
        amount: Math.round(-e.amount) });
    }
  });
  return out;
}
function _regionCleanSetupRecords(list) {
  if (!Array.isArray(list)) return null;
  var out = [];
  list.forEach(function (e) {
    if (e && typeof e === 'object' && _regionNum(e.amount) != null && e.amount > 0) {
      out.push({ day: _regionNum(e.day) != null ? Math.floor(e.day) : null,
        amount: Math.round(e.amount) });
    }
  });
  return out;
}
/* 这一片设立费眼下读得到的账（只读现算，不落键、不改账）：
 * 先读逐笔留下的账，留账还没补过的旧档退回往来记录里认；
 * 两处都找不到了标暂无（totalYuan 为 null），不编数。 */
function _regionSetupFeeView(r, id) {
  var def = _regionDef(id);
  var rec = _regionRec(r, id);
  if (!def || !rec) {
    return { clusterId: id, available: false, totalYuan: null, complete: false,
      records: [], note: '这一片还没设过区域总部，设立费暂无。' };
  }
  var records = _regionCleanSetupRecords(rec.setupFeeRecords);
  if (records && records.length) {
    var total = records.reduce(function (a, e) { return a + e.amount; }, 0);
    var complete = rec.setupFeeComplete === true;
    return { clusterId: id, available: true, totalYuan: total, complete: complete,
      records: records,
      note: complete
        ? def.name + '设立费一共付过 ' + _regionMoney(total) + '，逐笔都留着账。'
        : def.name + '设立费里读得到的 ' + _regionMoney(total) +
          ' 逐笔留着账；更早那截记录没留下来，先标暂无。' };
  }
  if (records && rec.setupFeeComplete === true) {
    return { clusterId: id, available: true, totalYuan: 0, complete: true,
      records: [], note: def.name + '还没付过设立费。' };
  }
  var fromLog = _regionSetupFeesFromLog(r && r.log, def);
  if (fromLog.length) {
    var logTotal = fromLog.reduce(function (a, e) { return a + e.amount; }, 0);
    return { clusterId: id, available: true, totalYuan: logTotal, complete: true,
      records: fromLog,
      note: def.name + '设立费一共付过 ' + _regionMoney(logTotal) + '，按往来记录里设立那笔算。' };
  }
  return { clusterId: id, available: false, totalYuan: null, complete: false,
    records: [],
    note: def.name + '早先设立费的记录没留下来，这截先标暂无，不拿眼下的价钱顶替。' };
}
function regionSetupFeeHistory(clusterId) {
  return _regionSetupFeeView(_regionPeek(), clusterId);
}
/* 自愈残缺字段（原地修，不新建键）。设立费留账在这里补齐：
 * 旧档没有逐笔账的，从往来记录里把设立那笔补进来；往来记录
 * 里也找不到了就留空并标不全，往后新设立只往后记，不回头
 * 编更早那截。已经有逐笔账的绝不从往来记录重复补。 */
function _regionHeal(r) {
  if (!r.clusters || typeof r.clusters !== 'object' || Array.isArray(r.clusters)) r.clusters = {};
  Object.keys(r.clusters).forEach(function (id) {
    var c = r.clusters[id];
    if (!_regionDef(id) || !c || typeof c !== 'object' || Array.isArray(c)) { delete r.clusters[id]; return; }
    c.active = !!c.active;
    c.synergy = !!c.synergy && c.active;
    if (_regionNum(c.sinceDay) == null) c.sinceDay = null;
    if (_regionNum(c.closedDay) == null) c.closedDay = null;
    if (_regionNum(c.nextBillDay) == null) {
      c.nextBillDay = c.active ? _regionDay() + REGION_BILL_CYCLE_DAYS : null;
    }
    if (!c.active) c.nextBillDay = _regionNum(c.nextBillDay);
    c.arrears = Math.max(0, Math.round(_regionNum(c.arrears) || 0));
    c.feesPaid = Math.max(0, Math.round(_regionNum(c.feesPaid) || 0));
    c.savingsGot = Math.max(0, Math.round(_regionNum(c.savingsGot) || 0));
    var kept = _regionCleanSetupRecords(c.setupFeeRecords);
    if (kept == null) {
      kept = _regionSetupFeesFromLog(r.log, _regionDef(id));
      c.setupFeeComplete = kept.length > 0;
    } else if (c.setupFeeComplete !== true) {
      c.setupFeeComplete = false;
    }
    c.setupFeeRecords = kept;
    c.setupFeesPaid = kept.length
      ? kept.reduce(function (a, e) { return a + e.amount; }, 0)
      : (c.setupFeeComplete ? 0 : null);
  });
  if (!Array.isArray(r.log)) r.log = [];
  r.log = r.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (r.log.length > REGION_LOG_CAP) r.log = r.log.slice(r.log.length - REGION_LOG_CAP);
  if (_regionNum(r.lastDay) == null) r.lastDay = _regionDay();
  if (_regionNum(r.lastTickDay) == null) r.lastTickDay = _regionDay();
  if (_regionNum(r.seq) == null) r.seq = 0;
  return r;
}
function regionRestore() {
  var r = _regionPeek();
  if (!r) return false; /* 没这个键就不落键，开局样子照旧 */
  _regionHeal(r);
  return true;
}
function _regionLog(r, day, text, amount) {
  r.seq += 1;
  r.log.push({ id: 'region' + r.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (r.log.length > REGION_LOG_CAP) r.log.splice(0, r.log.length - REGION_LOG_CAP);
}
function _regionRec(r, id) {
  return (r && r.clusters && r.clusters[id] && typeof r.clusters[id] === 'object') ? r.clusters[id] : null;
}

/* ================= 总览（只读现算，不落键、不动现金） ================= */
function regionOverview() {
  var r = _regionPeek();
  var clusters = REGION_CLUSTERS.map(function (def) {
    var counts = _regionStoreCounts(def);
    var total = counts ? counts.total : null;
    var cities = def.cities.map(function (c) {
      return { city: c, stores: counts ? counts.perCity[c] : null };
    });
    var covered = counts ? cities.filter(function (x) { return x.stores > 0; }).length : null;
    var rec = _regionRec(r, def.id);
    var active = !!(rec && rec.active);
    var setupFeeView = _regionSetupFeeView(r, def.id);
    return {
      id: def.id, name: def.name, desc: def.desc, cities: cities,
      storeCount: total, coveredCities: covered, cityCount: def.cities.length,
      rating: _regionRating(total, covered, def.cities.length),
      hqMinStores: REGION_HQ_MIN_STORES,
      eligible: total != null && total >= REGION_HQ_MIN_STORES && !active &&
        !(rec && rec.arrears > 0),
      hq: active ? {
        sinceDay: rec.sinceDay, nextBillDay: rec.nextBillDay,
        monthlyFee: REGION_HQ_MONTHLY_FEE, synergy: !!rec.synergy,
        arrears: rec.arrears || 0, feesPaid: rec.feesPaid || 0,
        savingsGot: rec.savingsGot || 0
      } : null,
      arrears: rec ? (rec.arrears || 0) : 0,
      setupFeesPaidTotal: setupFeeView.totalYuan,
      setupFeeComplete: setupFeeView.complete,
      setupFeeRecords: setupFeeView.records,
      setupFeeNote: rec ? setupFeeView.note : '',
      synergyMonthly: _regionSynergySaving(total),
      setupFee: REGION_HQ_SETUP_FEE, monthlyFee: REGION_HQ_MONTHLY_FEE
    };
  });
  return { clusters: clusters, started: !!r,
    log: (r && Array.isArray(r.log)) ? r.log.slice() : [] };
}

/* ================= 设立 / 撤销 / 补付 / 协同开关 ================= */
/* 设立区域总部：先把门槛、欠账、现金都验完，设立费真扣成了
 * 才落键记账；任何一步不过，整笔拒绝、什么都不改。 */
function regionSetupHQ(clusterId) {
  var def = _regionDef(clusterId);
  if (!def) return { ok: false, reason: '没有这一片城市群。' };
  var rec = _regionRec(_regionPeek(), clusterId);
  if (rec && rec.active) return { ok: false, already: true, reason: def.name + '已经有区域总部了。' };
  if (rec && rec.arrears > 0) {
    return { ok: false, reason: def.name + '还欠着 ' + _regionMoney(rec.arrears) +
      ' 运营费，先补清了再重新设立。' };
  }
  var counts = _regionStoreCounts(def);
  if (!counts) return { ok: false, reason: def.name + '的门店数暂无，先把店开起来再说。' };
  if (counts.total < REGION_HQ_MIN_STORES) {
    return { ok: false, reason: def.name + '眼下只有 ' + counts.total + ' 家店，满 ' +
      REGION_HQ_MIN_STORES + ' 家才能设区域总部。' };
  }
  var cash = _regionCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不设立。' };
  if (cash < REGION_HQ_SETUP_FEE) {
    return { ok: false, reason: '设立区域总部要 ' + _regionMoney(REGION_HQ_SETUP_FEE) +
      '，账上现金不够，这回先不设。' };
  }
  if (!_regionSpend(REGION_HQ_SETUP_FEE, '设立' + def.name + '区域总部')) {
    return { ok: false, reason: '设立费没扣成，区域总部先不设。' };
  }
  var r = _regionEnsure();
  if (!r) return { ok: false, reason: '眼下还设不了区域总部。' };
  var day = _regionDay();
  /* 设立费逐笔留账：以前付过的接着记，这一笔实付多少记多少；
   * 更早那截旧档找不到了仍标不全，不因为新设立就冒充齐全。 */
  var prev = _regionRec(r, clusterId);
  var setupRecords = prev ? (_regionCleanSetupRecords(prev.setupFeeRecords) || []) : [];
  var setupComplete = prev ? prev.setupFeeComplete === true : true;
  setupRecords.push({ day: day, amount: REGION_HQ_SETUP_FEE });
  r.clusters[clusterId] = {
    active: true, synergy: false, sinceDay: day, closedDay: null,
    nextBillDay: day + REGION_BILL_CYCLE_DAYS, arrears: 0,
    feesPaid: (prev && prev.feesPaid) || 0, savingsGot: (prev && prev.savingsGot) || 0,
    setupFeeRecords: setupRecords,
    setupFeesPaid: setupRecords.reduce(function (a, e) { return a + e.amount; }, 0),
    setupFeeComplete: setupComplete
  };
  r.lastDay = day;
  _regionLog(r, day, def.name + '区域总部设立了，设立费 ' + _regionMoney(REGION_HQ_SETUP_FEE) +
    ' 已付清（含头一个月），往后每满 ' + REGION_BILL_CYCLE_DAYS + ' 天运营费 ' +
    _regionMoney(REGION_HQ_MONTHLY_FEE) + '。', -REGION_HQ_SETUP_FEE);
  _regionBump();
  return { ok: true, clusterId: clusterId, setupFee: REGION_HQ_SETUP_FEE,
    setupFeesPaidTotal: r.clusters[clusterId].setupFeesPaid,
    setupFeeComplete: setupComplete,
    nextBillDay: day + REGION_BILL_CYCLE_DAYS,
    text: def.name + '区域总部设立了，设立费 ' + _regionMoney(REGION_HQ_SETUP_FEE) + ' 已付清。' };
}
/* 撤销区域总部：往后停扣运营费、协同停下；欠账还欠着，要补。 */
function regionCloseHQ(clusterId) {
  var def = _regionDef(clusterId);
  if (!def) return { ok: false, reason: '没有这一片城市群。' };
  var r = _regionPeek();
  var rec = _regionRec(r, clusterId);
  if (!rec || !rec.active) return { ok: false, reason: def.name + '眼下没有区域总部。' };
  _regionHeal(r);
  rec.active = false;
  rec.synergy = false;
  rec.closedDay = _regionDay();
  rec.nextBillDay = null;
  r.lastDay = _regionDay();
  _regionLog(r, _regionDay(), def.name + '区域总部撤销了，往后不再扣运营费' +
    (rec.arrears > 0 ? '；还欠着 ' + _regionMoney(rec.arrears) + ' 运营费，补清了才能重新设立' : '') + '。', 0);
  _regionBump();
  return { ok: true, clusterId: clusterId, arrears: rec.arrears,
    text: def.name + '区域总部撤销了，往后不再扣运营费。' };
}
/* 补清欠下的运营费：整笔补，现金不够整笔拒绝、零副作用。
 * 补清后协同从下一期起恢复，欠费那一期省下的钱不补发。 */
function regionPayArrears(clusterId) {
  var def = _regionDef(clusterId);
  if (!def) return { ok: false, reason: '没有这一片城市群。' };
  var r = _regionPeek();
  var rec = _regionRec(r, clusterId);
  if (!rec || !(rec.arrears > 0)) return { ok: false, reason: def.name + '眼下不欠运营费。' };
  var due = Math.round(rec.arrears);
  var cash = _regionCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不补付。' };
  if (cash < due) {
    return { ok: false, reason: '补清欠费要 ' + _regionMoney(due) + '，账上现金不够，这回先不补。' };
  }
  if (!_regionSpend(due, '补付' + def.name + '区域总部欠下的运营费')) {
    return { ok: false, reason: '欠费没补成，先等等。' };
  }
  _regionHeal(r);
  rec.arrears = 0;
  rec.feesPaid = (rec.feesPaid || 0) + due;
  r.lastDay = _regionDay();
  _regionLog(r, _regionDay(), def.name + '欠下的运营费 ' + _regionMoney(due) + ' 补清了' +
    (rec.active && rec.synergy ? '，协同从下一期起照常省钱' : '') + '。', -due);
  _regionBump();
  return { ok: true, clusterId: clusterId, paid: due,
    text: def.name + '欠下的运营费 ' + _regionMoney(due) + ' 补清了。' };
}
/* 开 / 关跨城供应链协同：含在运营费里，不另收费；
 * 没设区域总部开不了，欠费期间开了也不发，补清后下一期恢复。 */
function regionSetSynergy(clusterId, on) {
  var def = _regionDef(clusterId);
  if (!def) return { ok: false, reason: '没有这一片城市群。' };
  var r = _regionPeek();
  var rec = _regionRec(r, clusterId);
  if (!rec || !rec.active) {
    return { ok: false, reason: def.name + '还没设区域总部，协同先开不了。' };
  }
  _regionHeal(r);
  rec.synergy = !!on;
  r.lastDay = _regionDay();
  var counts = _regionStoreCounts(def);
  var saving = counts ? _regionSynergySaving(counts.total) : null;
  _regionLog(r, _regionDay(), on
    ? def.name + '跨城供应链协同开启了，几座城的货统一订、统一送' +
      (saving != null ? '，按眼下 ' + counts.total + ' 家店算每月约省 ' + _regionMoney(saving) : '') +
      '，随运营费同一天结算。'
    : def.name + '跨城供应链协同关了，往后不再省这笔钱。', 0);
  _regionBump();
  return { ok: true, clusterId: clusterId, synergy: !!on, monthlySaving: saving,
    text: on ? def.name + '协同开启了。' : def.name + '协同关了。' };
}

/* ================= 日界结算 =================
 * 每满 30 天一期：先扣运营费，扣成了、协同开着、没欠账，
 * 再把这一期省下的钱进账。现金不够扣运营费就记欠账，这一期
 * 协同停发。nextBillDay 每期往后推 30 天，同一期只算一次，
 * 重复调、跳天补算都不会重复扣发。 */
function regionV254Tick(day) {
  var r = _regionPeek();
  if (!r) return { ok: true, changed: false }; /* 没动过就零变化 */
  _regionHeal(r);
  var target = _regionNum(day) != null ? Math.floor(day) : _regionDay();
  if (target <= r.lastTickDay) return { ok: true, changed: false };
  var charged = 0, saved = 0, arrearsAdded = 0;
  REGION_CLUSTERS.forEach(function (def) {
    var rec = _regionRec(r, def.id);
    if (!rec || !rec.active) return;
    var guard = 0;
    while (rec.nextBillDay != null && rec.nextBillDay <= target && guard < 400) {
      guard += 1;
      var billDay = rec.nextBillDay;
      rec.nextBillDay = billDay + REGION_BILL_CYCLE_DAYS;
      var cash = _regionCash();
      if (cash == null || cash < REGION_HQ_MONTHLY_FEE ||
          !_regionSpend(REGION_HQ_MONTHLY_FEE, def.name + '区域总部运营费')) {
        rec.arrears += REGION_HQ_MONTHLY_FEE;
        arrearsAdded += REGION_HQ_MONTHLY_FEE;
        _regionLog(r, billDay, def.name + '区域总部这一期运营费 ' +
          _regionMoney(REGION_HQ_MONTHLY_FEE) + ' 现金不够付，先记成欠账' +
          (rec.synergy ? '，协同省下的钱这一期停发' : '') + '。补清了，协同从下一期起恢复。', 0);
        continue;
      }
      rec.feesPaid += REGION_HQ_MONTHLY_FEE;
      charged += REGION_HQ_MONTHLY_FEE;
      var note = def.name + '区域总部运营费 ' + _regionMoney(REGION_HQ_MONTHLY_FEE) + ' 已付。';
      var amount = -REGION_HQ_MONTHLY_FEE;
      if (rec.synergy && rec.arrears <= 0) {
        var counts = _regionStoreCounts(def);
        var saving = counts ? _regionSynergySaving(counts.total) : null;
        if (saving != null && saving > 0 &&
            _regionEarn(saving, def.name + '跨城供应链协同省下的钱')) {
          rec.savingsGot += saving;
          saved += saving;
          amount += saving;
          note += '协同把几座城的货拢到一处订送，按 ' + counts.total +
            ' 家店算，这一期省下 ' + _regionMoney(saving) + '，已经进账。';
        } else if (saving == null) {
          note += '协同开着，可门店数暂无，这一期先不算省下的钱。';
        }
      } else if (rec.synergy && rec.arrears > 0) {
        note += '还欠着 ' + _regionMoney(rec.arrears) + ' 运营费，协同省下的钱这一期停发，补清后下一期恢复。';
      }
      _regionLog(r, billDay, note, amount);
    }
  });
  r.lastTickDay = target;
  r.lastDay = Math.max(r.lastDay, target);
  var changed = !!(charged || saved || arrearsAdded);
  if (changed) _regionBump();
  return { ok: true, changed: changed, charged: charged, saved: saved, arrearsAdded: arrearsAdded };
}

/* ================= 界面 ================= */
function regionHTML() {
  var ov = regionOverview();
  var h = '<div class="region-card">';
  h += '<h3>城市群与区域总部</h3>';
  h += '<p>店开到哪一片、那一片做得怎么样，都在这里看。某一片满 ' +
    REGION_HQ_MIN_STORES + ' 家店，可以设个区域总部把这一片拢起来管，' +
    '几座城的货统一订、统一送，还能省下一笔钱。</p>';
  ov.clusters.forEach(function (c) {
    h += '<div class="region-cluster">';
    h += '<h4>' + _regionEsc(c.name) + '</h4>';
    h += '<p>' + _regionEsc(c.desc) + '</p>';
    if (c.storeCount == null) {
      h += '<p>这一片的门店数暂无。</p>';
    } else {
      h += '<p>眼下 ' + c.storeCount + ' 家店（' +
        c.cities.map(function (x) { return _regionEsc(x.city) + ' ' + x.stores + ' 家'; }).join('、') +
        '），' + c.cityCount + ' 座城里占了 ' + c.coveredCities + ' 座。' +
        _regionEsc(c.rating) + '</p>';
    }
    if (c.setupFeeNote) {
      h += '<p>' + _regionEsc(c.setupFeeNote) + '</p>';
    }
    if (c.hq) {
      h += '<p>区域总部开着（' + _regionDateTxt(c.hq.sinceDay) + '设立），运营费每月 ' +
        _regionMoney(c.hq.monthlyFee) + '，下一期' + _regionDateTxt(c.hq.nextBillDay) + '结算。' +
        '到现在付过运营费 ' + _regionMoney(c.hq.feesPaid) +
        (c.hq.savingsGot ? '，协同一共省下 ' + _regionMoney(c.hq.savingsGot) : '') + '。</p>';
      if (c.hq.arrears > 0) {
        h += '<p>还欠着运营费 ' + _regionMoney(c.hq.arrears) +
          '，欠着的时候协同省下的钱停发，补清了从下一期起恢复。</p>';
        h += '<p><button data-region-action="payArrears" data-cluster="' + c.id +
          '" onclick="GAME.mut.region.payArrears(\'' + c.id + '\')">补清欠费 ' +
          _regionMoney(c.hq.arrears) + '</button></p>';
      }
      if (c.hq.synergy) {
        h += '<p>跨城供应链协同开着，含在运营费里不另收费' +
          (c.synergyMonthly != null ? '，按眼下门店数每月约省 ' + _regionMoney(c.synergyMonthly) +
            '（每家店每月 ' + _regionMoney(REGION_SYNERGY_PER_STORE) + '，单群封顶 ' +
            _regionMoney(REGION_SYNERGY_CAP) + '）' : '') + '。</p>';
        h += '<p><button data-region-action="setSynergy" data-cluster="' + c.id +
          '" onclick="GAME.mut.region.setSynergy(\'' + c.id + '\',false)">关掉协同</button> ';
      } else {
        h += '<p>跨城供应链协同还没开：开了以后几座城的货统一订、统一送' +
          (c.synergyMonthly != null ? '，按眼下门店数每月约省 ' + _regionMoney(c.synergyMonthly) +
            '（每家店每月 ' + _regionMoney(REGION_SYNERGY_PER_STORE) + '，单群封顶 ' +
            _regionMoney(REGION_SYNERGY_CAP) + '）' : '') + '，含在运营费里不另收费。</p>';
        h += '<p><button data-region-action="setSynergy" data-cluster="' + c.id +
          '" onclick="GAME.mut.region.setSynergy(\'' + c.id + '\',true)">开启协同</button> ';
      }
      h += '<button data-region-action="closeHQ" data-cluster="' + c.id +
        '" onclick="GAME.mut.region.closeHQ(\'' + c.id + '\')">撤销区域总部</button></p>';
    } else {
      if (c.arrears > 0) {
        h += '<p>这一片的区域总部已经撤销，还欠着运营费 ' + _regionMoney(c.arrears) +
          '，补清了才能重新设立。</p>';
        h += '<p><button data-region-action="payArrears" data-cluster="' + c.id +
          '" onclick="GAME.mut.region.payArrears(\'' + c.id + '\')">补清欠费 ' +
          _regionMoney(c.arrears) + '</button></p>';
      } else if (c.storeCount != null && c.storeCount >= REGION_HQ_MIN_STORES) {
        h += '<p>这一片够格设区域总部了：设立费 ' + _regionMoney(REGION_HQ_SETUP_FEE) +
          '（含头一个月），往后运营费每月 ' + _regionMoney(REGION_HQ_MONTHLY_FEE) + '。</p>';
        h += '<p><button data-region-action="setupHQ" data-cluster="' + c.id +
          '" onclick="GAME.mut.region.setupHQ(\'' + c.id + '\')">设立区域总部</button></p>';
      } else if (c.storeCount != null) {
        h += '<p>满 ' + REGION_HQ_MIN_STORES + ' 家店就能设区域总部（设立费 ' +
          _regionMoney(REGION_HQ_SETUP_FEE) + '，运营费每月 ' +
          _regionMoney(REGION_HQ_MONTHLY_FEE) + '），还差 ' +
          (REGION_HQ_MIN_STORES - c.storeCount) + ' 家。</p>';
      }
    }
    h += '</div>';
  });
  h += '<h4>区域往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。设立区域总部、付运营费、协同省下的钱，都会一笔笔记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (e) {
      h += '<li>' + _regionDateTxt(e.day) + '：' + _regionEsc(e.text) + '</li>';
    });
    h += '</ul>';
    if (ov.log.length > 10) h += '<p>更早的还有 ' + (ov.log.length - 10) + ' 条，先收着。</p>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册（同 pace.js 手法） ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.regionOverview) {
      GAME.sel.regionOverview = regionOverview;
    }
    if (GAME.sel && !GAME.sel.regionSetupFeeHistory) {
      GAME.sel.regionSetupFeeHistory = regionSetupFeeHistory;
    }
    if (GAME.mut && !GAME.mut.region) {
      GAME.mut.region = { setupHQ: regionSetupHQ, closeHQ: regionCloseHQ,
        payArrears: regionPayArrears, setSynergy: regionSetSynergy,
        tick: regionV254Tick };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/region.js，store.js 之后即可（全守卫）。
 *    全局名：REGION_CLUSTERS / REGION_* 常量 / regionOverview /
 *    regionSetupHQ / regionCloseHQ / regionPayArrears /
 *    regionSetSynergy / regionV254Tick / regionRestore / regionHTML /
 *    regionSetupFeeHistory（设立费逐笔留账只读出口，v2.59；
 *    状态仍只有 GAME.state.region 一键，save.js 不用改）。
 * 2) 日界 tick：在日界推进处调 regionV254Tick(day)（幂等；玩家没
 *    设立过时零变化）。运营费、欠账、协同省钱都在里面结算，
 *    每满 30 天一期，同一期只算一次。
 * 3) save.js 恢复段加一行（format 仍为 1）：
 *      if (g && g.region) { try { GAME.state.region = _saveClone(g.region);
 *        if (typeof regionRestore === 'function') regionRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.region 一个。不加这一行，
 *    区域总部只在本次打开期间有效，读档回开局样子（不丢档）。
 * 4) 界面挂载：总部或扩张相关页面拼 regionHTML()；按钮 onclick
 *    直调 GAME.mut.region.setupHQ / closeHQ / payArrears /
 *    setSynergy，并带 data-region-action 与 data-cluster 属性，
 *    宿主调用后统一重渲染本卡片，失败时把返回的 reason 显示
 *    给老板。（v2.61 孤儿清理判定保留：两属性是本卡片对宿主的
 *    标记契约，按钮本身靠 onclick 直调，不靠属性绑定。）
 * 5) 钱的口径只此一处：设立费 ¥300,000、运营费 ¥40,000/月、
 *    协同每店每月省 ¥12,000 封顶 ¥96,000，全走 GAME.mut.money
 *    真扣真进，别处不要再叠一份区域收益或费用。 */
