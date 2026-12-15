/* ================= 门店设备维保与能耗账 · v3.24（sandbox/equip-ops.js） =================
 * 每家营业门店的后厨设备（灶台、冷柜、空调、排烟）都有个健康
 * 状况，摆在运营管理中心页上，老板亲手三选一管这摊事：
 *   ① 巡检保养：师傅上门查一遍、清油污换滤芯，真扣小额，
 *      健康回升一截，同一家店隔两周才能再办；
 *   ② 大修换件：换压缩机、换主板这类大件，真扣大额，健康大
 *      回升，要等几天完工，施工分区进行、门店照常营业；
 *   ③ 节能改造：换变频空调与节能灶，真扣一笔，之后水电费
 *      按日真省回来（见下账怎么走），回本要多少天报价里明说，
 *      省回来的钱有封顶、封顶后这一轮就结了。
 * 设备健康不造平行账：没管过的店按门店真实店况（health）、
 * 口碑（rating）与生意强度（营收/面积，灶台转得越狠磨损越
 * 大）确定性演算，同一家店每次打开都是同一个数，不掷骰子；
 * 管过之后以办完那天的健康为锚，之后按日慢慢磨损，保养/大
 * 修/改造把锚抬回去。设备太差（健康跌破 60）就有故障停摆
 * 风险，来客打折，只经 equipOpsTrafficFactor 一处出口（系数
 * 0.92–1.00 封顶）；老板还没开始管这摊事之前恒为 1、开局
 * 零变化，开始管了才生效，之前的账不追溯。
 *
 * 账怎么走（防双计，集成组照此接，不要另开扣款路）：
 * 巡检保养的钱只经 _eqoPost 一处进杂项科目（misc），大修换
 * 件与节能改造进资本开支科目（capex），都是真扣公司现金、
 * 过大额聚合门，被拦或现金不够一分不动、不落键。门店日结的
 * 水电钱照旧按营收 6% 进水电科目（util），本文件不碰日结；
 * 节能改造省下的水电按日经 _eqoPost 以正数冲回 util 同一科
 * 目——日结照收全额、这里把省下的那截退回来，同一度电只省
 * 一遍。每日节省按改造当天的真实营收算（营收 6% 水电的
 * 22%，单日封顶 ¥200），累计省回封顶为改造成本的 1.6 倍，
 * 到顶自动结清；关店期间不省、不追溯补。重复调日界不重复
 * 回账（按上次结算日算天数）。
 *
 * 状态挂 GAME.state.cross.equipops（随全量克隆进存档，存档
 * 格式仍为 1），懒种子：只看不落键、开局零变化；旧档没有
 * 这一格照常打开。文案只写游戏世界里的事（哪家店、设备怎
 * 么样、花多少钱、哪天完工、哪天回本），日期一律年月日。
 * 集成（集成组）：本文件可排在 expiry-ops.js 之后拼入（无硬
 * 依赖，读 GAME.state.stores.list 真实门店字段）；运营管理
 * 中心页挂 equipOpsMount(el, d) 一行（d.id 为 'ops' 或不传 d
 * 都摆）；日界调 equipOpsTick(day) 一行（大修完工、节能按日
 * 回账、故障提醒都在这里，不调也不丢账，打开运营页会懒结
 * 算，重复调不重复入账）；读档后调 equipOpsRestore(存档里的
 * cross.equipops，旧档传 undefined)。
 * 来客入口（关键一处）：marketing/abtest.js 的
 * abBrandTrafficFactor 里，与临期特价同一处乘：
 *   var eqoFactor = 1;
 *   try { if (typeof equipOpsTrafficFactor === 'function')
 *     eqoFactor = Math.max(0.92, Math.min(1,
 *       +equipOpsTrafficFactor(store ? store.id : null, day) || 1));
 *   } catch (e) {}
 * 并把 eqoFactor 乘进两条返回路：品牌没状态时的早退返回
 * Math.min(factorCap, (1 + gbBonus) * eqoFactor)，与末尾
 * f = (1 + bonus) * eqoFactor 后再夹 factorFloor/factorCap，
 * 这样故障折客与促销/联名/团购/特价共用既有总封顶与下限，
 * 本文件自身另有 0.92 下限。没开始管设备时恒为 1，开局与
 * 旧档零变化。不要再去 sim.js 另乘一截，同一批客人只算一遍。 */
var EQUIP_OPS_PARAMS = {
  careBase: 600, carePerSqm: 4,       /* 巡检保养：基础价 + 按面积 */
  careCooldownDays: 14,               /* 同一家店两次保养至少隔两周 */
  careGainCap: 12,                    /* 保养健康回升上限 */
  careSkipHealth: 95,                 /* 健康到这条线别再花保养钱 */
  overhaulBase: 12000, overhaulPerSqm: 45, /* 大修换件：大额 */
  overhaulGainCap: 35,                /* 大修健康回升上限 */
  overhaulSkipHealth: 85,             /* 健康还行就别大修，不值 */
  retrofitBase: 5000, retrofitPerSqm: 22,  /* 节能改造 */
  retrofitHealthUp: 4,                /* 新节能设备顺带把健康抬一截 */
  utilRateOfRev: 0.06,                /* 水电占营收（与门店日结同口径） */
  saveRateOfUtil: 0.22,               /* 改造后水电省下两成二 */
  dailySaveCap: 200,                  /* 单店单日节省封顶（元） */
  dailySaveMin: 10,                   /* 一天省不到这条线不值得改 */
  totalSaveCapMul: 1.6,               /* 累计省回封顶为改造成本 1.6 倍 */
  decayPerDay: 0.15,                  /* 管过之后设备按日磨损 */
  faultStartHealth: 60,               /* 健康跌破这条线开始折客 */
  faultSlope: 0.002,                  /* 健康每低 1 点来客少 0.2% */
  faultFactorFloor: 0.92,             /* 来客系数下限，封顶折客 8% */
  faultWarnHealth: 45,                /* 健康跌破这条线提醒老板 */
  storeCap: 80, logCap: 40,
};
var EQUIP_OPS_MODES = [
  { id: 'care', name: '巡检保养', desc: '师傅上门查一遍、清油污换滤芯，花小钱，健康回升一截' },
  { id: 'overhaul', name: '大修换件', desc: '换压缩机、换主板这类大件，花大钱等几天完工，健康大回升' },
  { id: 'retrofit', name: '节能改造', desc: '换变频空调与节能灶，之后水电费按日省回来，回本天数明说' },
];
var eqoMsg = '';
function _eqoNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _eqoBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _eqoDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _eqoDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _eqoMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _eqoEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _eqoCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _eqoMode(modeId) {
  var found = null;
  EQUIP_OPS_MODES.forEach(function (m) { if (m.id === modeId) found = m; });
  return found;
}
function _eqoStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    if (Array.isArray(list) && list.length) return list.filter(function (s) { return s && !_eqoBadId(s.id); });
  } catch (e) {}
  try { return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) ? BIZ.storesX.filter(function (s) { return s && !_eqoBadId(s.id); }) : []; } catch (e) { return []; }
}
function _eqoIsOpen(s) {
  return s && s.status !== '已关店' && s.status !== '停业整顿' && s.status !== '装修中' && s.status !== 'closed';
}
function _eqoStore(storeId) {
  if (_eqoBadId(storeId)) return null;
  var found = null;
  _eqoStores().forEach(function (s) { if (String(s.id) === String(storeId)) found = s; });
  return found;
}
function _eqoArea(s) { return _eqoNum(s && s.area, 30, 2000, 180); }
function _eqoRevenue(s) { return _eqoNum(s && s.revenue, 0, 1000000, 0); }
/* 没管过的店设备健康：读门店真实店况/口碑/生意强度确定性演算，
 * 同一家店每次打开同一个数；店况变了它跟着变，不另记一本账。 */
function _eqoBaseHealth(s) {
  var h = _eqoNum(s && s.health, 0, 100, 80);
  var rating = _eqoNum(s && s.rating, 3, 5, 4.2);
  var intensity = _eqoRevenue(s) / _eqoArea(s); /* 每平米日营收，灶台转速 */
  var wear = intensity > 45 ? 3 : intensity > 35 ? 2 : intensity > 25 ? 1 : 0;
  var seed = 0;
  var idNum = +s.id;
  if (isFinite(idNum)) seed = ((Math.round(idNum) * 37) % 7) - 3;
  else {
    var str = String(s.id), acc = 0;
    for (var i = 0; i < str.length; i++) acc += str.charCodeAt(i) * (i + 1);
    seed = (acc % 7) - 3;
  }
  return Math.round(_eqoNum(h + Math.round((rating - 4.2) * 5) - wear + seed, 8, 97, 80));
}
function _eqoHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.equipops && typeof GAME.state.cross.equipops === 'object' && !Array.isArray(GAME.state.cross.equipops)); } catch (e) { return false; }
}
function _eqoBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, stores: {},
    stats: { care: 0, overhaul: 0, retrofit: 0, costTotal: 0, savedTotal: 0 },
    log: [] };
}
/* 坏档清洗：原型键、天文数、假大修/假改造收回界内。
 * 只清洗已有状态、不给旧档添新格（只看不落键）。 */
function _eqoClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _eqoDay();
  st.v = 1;
  st.seq = Math.round(_eqoNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_eqoNum(st.engagedDay, 0, 100000, 0)));
  var stores = {};
  var raw = (st.stores && typeof st.stores === 'object' && !Array.isArray(st.stores)) ? st.stores : {};
  Object.keys(raw).slice(0, 400).forEach(function (k) {
    if (_eqoBadId(k) || Object.keys(stores).length >= EQUIP_OPS_PARAMS.storeCap) return;
    var r = raw[k];
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    var rec = {
      health: (r.health == null || !isFinite(+r.health)) ? null : Math.round(_eqoNum(r.health, 0, 98, 80) * 10) / 10,
      healthDay: Math.min(today, Math.round(_eqoNum(r.healthDay, 0, 100000, st.engagedDay))),
      lastCareDay: (r.lastCareDay == null || !isFinite(+r.lastCareDay)) ? null
        : (Math.round(_eqoNum(r.lastCareDay, 0, 100000, 0)) > today ? 0
          : Math.round(_eqoNum(r.lastCareDay, 0, 100000, 0))),
      overhaul: null, retrofit: null,
      faultWarned: r.faultWarned ? 1 : 0,
    };
    var oh = r.overhaul;
    if (oh && typeof oh === 'object' && !Array.isArray(oh)) {
      var start = Math.min(today, Math.round(_eqoNum(oh.startDay, 0, 100000, 0)));
      rec.overhaul = {
        startDay: start,
        doneDay: Math.round(_eqoNum(oh.doneDay, start, start + 30, start + 3)),
        gain: Math.round(_eqoNum(oh.gain, 0, EQUIP_OPS_PARAMS.overhaulGainCap, 0)),
        cost: Math.round(_eqoNum(oh.cost, 0, 200000, 0)),
      };
    }
    var rt = r.retrofit;
    if (rt && typeof rt === 'object' && !Array.isArray(rt)) {
      var cost = Math.round(_eqoNum(rt.cost, 0, 200000, 0));
      var capTotal = Math.round(_eqoNum(rt.capTotal, 0, Math.round(cost * EQUIP_OPS_PARAMS.totalSaveCapMul), Math.round(cost * EQUIP_OPS_PARAMS.totalSaveCapMul)));
      var rtDay = Math.min(today, Math.round(_eqoNum(rt.day, 0, 100000, 0)));
      rec.retrofit = {
        day: rtDay,
        cost: cost,
        dailySave: Math.round(_eqoNum(rt.dailySave, 0, EQUIP_OPS_PARAMS.dailySaveCap, 0)),
        capTotal: capTotal,
        savedTotal: Math.round(_eqoNum(rt.savedTotal, 0, capTotal, 0)),
        lastSettleDay: Math.round(_eqoNum(rt.lastSettleDay, rtDay, today, rtDay)),
        paybackDays: Math.round(_eqoNum(rt.paybackDays, 0, 10000, 0)),
        paybackLogged: rt.paybackLogged ? 1 : 0,
        done: rt.done ? 1 : 0,
      };
      if (rec.retrofit.savedTotal >= capTotal && capTotal > 0) rec.retrofit.done = 1;
    }
    stores[k] = rec;
  });
  st.stores = stores;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    care: Math.round(_eqoNum(stats.care, 0, 100000, 0)),
    overhaul: Math.round(_eqoNum(stats.overhaul, 0, 100000, 0)),
    retrofit: Math.round(_eqoNum(stats.retrofit, 0, 100000, 0)),
    costTotal: Math.round(_eqoNum(stats.costTotal, 0, 100000000, 0)),
    savedTotal: Math.round(_eqoNum(stats.savedTotal, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, EQUIP_OPS_PARAMS.logCap).map(function (x) { return { day: Math.round(_eqoNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 220) }; });
  return st;
}
function _eqoPeek() {
  if (!_eqoHasState()) return null;
  try { return _eqoClean(GAME.state.cross.equipops); } catch (e) { return null; }
}
function _eqoEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_eqoHasState()) GAME.state.cross.equipops = _eqoBlank(_eqoDay());
  return _eqoClean(GAME.state.cross.equipops);
}
/* 读档后以存档为准：传存档里的 equipops，旧档传 undefined 删掉残留。 */
function equipOpsRestore(saved) {
  if (arguments.length === 0) return _eqoPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.equipops = _eqoClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.equipops;
  }
  return _eqoPeek();
}
function _eqoLog(st, today, text) {
  st.log.unshift({ day: today, text: text });
  if (st.log.length > EQUIP_OPS_PARAMS.logCap) st.log.length = EQUIP_OPS_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '王建国', text, '经营'); } catch (e) {}
}
function _eqoRec(st, storeId) {
  return (st && st.stores[String(storeId)]) || null;
}
/* 某家店某天的设备健康（只读）：没管过读真实店况演算；管过以
 * 办完那天的锚按日磨损；大修到了完工日健康自己抬上去（日界
 * 再把完工记进日志，两处算出来的是同一个数）。 */
function _eqoHealthAt(s, st, day) {
  var rec = _eqoRec(st, s.id);
  if (!rec || rec.health == null) return _eqoBaseHealth(s);
  var h = rec.health - EQUIP_OPS_PARAMS.decayPerDay * Math.max(0, day - rec.healthDay);
  if (rec.overhaul && day >= rec.overhaul.doneDay) h += rec.overhaul.gain;
  return Math.round(_eqoNum(h, 5, 98, 80) * 10) / 10;
}
function _eqoLabel(h) {
  if (h >= 85) return '● 运转顺畅';
  if (h >= 70) return '● 运转正常';
  if (h >= 60) return '▲ 有点老化';
  if (h >= EQUIP_OPS_PARAMS.faultWarnHealth) return '▲ 故障风险高';
  return '✕ 随时停摆';
}
function _eqoFactorOf(h) {
  if (h >= EQUIP_OPS_PARAMS.faultStartHealth) return 1;
  var f = 1 - (EQUIP_OPS_PARAMS.faultStartHealth - h) * EQUIP_OPS_PARAMS.faultSlope;
  return Math.round(Math.max(EQUIP_OPS_PARAMS.faultFactorFloor, Math.min(1, f)) * 10000) / 10000;
}
/* 故障折客单一出口：老板开始管设备之后、健康跌破 60 的营业
 * 门店来客打折，0.92 封底；没开始管、开始管之前的日子、关了
 * 的店一律恒 1。集成组把它乘进 abBrandTrafficFactor 共用既有
 * 总封顶（见文件头），不要另开一处。 */
function equipOpsTrafficFactor(storeId, day) {
  if (_eqoBadId(storeId)) return 1;
  var st = _eqoPeek();
  if (!st) return 1;
  var d = (day == null || !isFinite(+day)) ? _eqoDay() : Math.round(+day);
  if (d < st.engagedDay) return 1; /* 开始管之前不追溯 */
  var s = _eqoStore(storeId);
  if (!s || !_eqoIsOpen(s)) return 1;
  return _eqoFactorOf(_eqoHealthAt(s, st, d));
}
function _eqoCareGain(h) {
  return Math.round(_eqoNum(Math.round((100 - h) * 0.22), 3, EQUIP_OPS_PARAMS.careGainCap, 3));
}
function _eqoOverhaulGain(h) {
  return Math.round(_eqoNum(Math.round((100 - h) * 0.55), 10, EQUIP_OPS_PARAMS.overhaulGainCap, 10));
}
function _eqoOverhaulDays(s) {
  return 3 + Math.floor(_eqoArea(s) / 150);
}
function _eqoDailySave(s) {
  var util = _eqoRevenue(s) * EQUIP_OPS_PARAMS.utilRateOfRev;
  return Math.round(Math.min(EQUIP_OPS_PARAMS.dailySaveCap, util * EQUIP_OPS_PARAMS.saveRateOfUtil));
}
/* 三选一报价（只读不落键）：花多少钱、健康抬到多少、大修哪天
 * 完工、节能一天省多少多少天回本、眼下能不能办不能办为什么。 */
function equipOpsQuote(storeId, modeId) {
  var mode = _eqoMode(modeId);
  var s = _eqoStore(storeId);
  if (!mode || !s) return null;
  var today = _eqoDay();
  var st = _eqoPeek();
  var rec = _eqoRec(st, s.id);
  var health = _eqoHealthAt(s, st, today);
  var area = _eqoArea(s);
  var cost = modeId === 'care' ? Math.round(EQUIP_OPS_PARAMS.careBase + area * EQUIP_OPS_PARAMS.carePerSqm)
    : modeId === 'overhaul' ? Math.round(EQUIP_OPS_PARAMS.overhaulBase + area * EQUIP_OPS_PARAMS.overhaulPerSqm)
    : Math.round(EQUIP_OPS_PARAMS.retrofitBase + area * EQUIP_OPS_PARAMS.retrofitPerSqm);
  var gain = modeId === 'care' ? _eqoCareGain(health)
    : modeId === 'overhaul' ? _eqoOverhaulGain(health)
    : EQUIP_OPS_PARAMS.retrofitHealthUp;
  var days = modeId === 'overhaul' ? _eqoOverhaulDays(s) : 0;
  var dailySave = modeId === 'retrofit' ? _eqoDailySave(s) : 0;
  var paybackDays = (modeId === 'retrofit' && dailySave > 0) ? Math.ceil(cost / dailySave) : 0;
  var capTotal = modeId === 'retrofit' ? Math.round(cost * EQUIP_OPS_PARAMS.totalSaveCapMul) : 0;
  var can = true, reason = '';
  var ohPending = rec && rec.overhaul && today < rec.overhaul.doneDay;
  if (!_eqoIsOpen(s)) {
    can = false;
    reason = String(s.name || '这家店') + '眼下没在营业，设备的事等开起来再办。';
  } else if (ohPending) {
    can = false;
    reason = String(s.name || '这家店') + '大修还没完工（' + _eqoDate(rec.overhaul.doneDay) +
      '完工），师傅还在店里分区施工，这几天先别再动设备。';
  } else if (modeId === 'care' && rec && rec.lastCareDay != null &&
      today - rec.lastCareDay < EQUIP_OPS_PARAMS.careCooldownDays) {
    can = false;
    reason = String(s.name || '这家店') + '刚巡检保养过，' +
      _eqoDate(rec.lastCareDay + EQUIP_OPS_PARAMS.careCooldownDays) +
      '之后再办，滤芯刚换的，天天查是白花钱。';
  } else if (modeId === 'care' && health >= EQUIP_OPS_PARAMS.careSkipHealth) {
    can = false;
    reason = String(s.name || '这家店') + '设备健康 ' + Math.round(health) + '，运转顺畅，眼下保养是白花钱。';
  } else if (modeId === 'overhaul' && health >= EQUIP_OPS_PARAMS.overhaulSkipHealth) {
    can = false;
    reason = String(s.name || '这家店') + '设备健康 ' + Math.round(health) + '，还不到大修换件的时候，巡检保养就够了。';
  } else if (modeId === 'retrofit' && rec && rec.retrofit && !rec.retrofit.done) {
    can = false;
    reason = String(s.name || '这家店') + '节能改造正在省钱（已省回 ' + _eqoMoney(rec.retrofit.savedTotal) +
      '，封顶 ' + _eqoMoney(rec.retrofit.capTotal) + '），这一轮省完再谈下一轮。';
  } else if (modeId === 'retrofit' && dailySave < EQUIP_OPS_PARAMS.dailySaveMin) {
    can = false;
    reason = String(s.name || '这家店') + '眼下生意淡、水电费低，一天省不下几个钱，节能改造不划算，等生意旺了再改。';
  }
  var recommended = can && ((health < EQUIP_OPS_PARAMS.faultWarnHealth && modeId === 'overhaul') ||
    (health >= EQUIP_OPS_PARAMS.faultWarnHealth && health < 75 && modeId === 'care') ||
    (health >= 75 && modeId === 'retrofit' && paybackDays > 0 && paybackDays <= 180));
  return {
    storeId: s.id, storeName: String(s.name || '未命名门店'),
    mode: modeId, modeName: mode.name, cost: cost,
    healthNow: Math.round(health * 10) / 10,
    healthAfter: Math.round(Math.min(98, health + gain) * 10) / 10,
    gain: gain, days: days,
    doneTxt: days ? _eqoDate(today + days) : '',
    dailySave: dailySave, paybackDays: paybackDays,
    paybackTxt: paybackDays ? _eqoDate(today + paybackDays) : '',
    capTotal: capTotal, can: can, reason: reason, recommended: !!recommended,
  };
}
/* 一屏读数（只读）：每家营业门店设备健康多少、故障折客多少、
 * 三选一各花多少钱。不落键。健康差的排前面，老板先看要紧的。 */
function equipOpsView() {
  var today = _eqoDay();
  var st = _eqoPeek();
  var rows = _eqoStores().filter(_eqoIsOpen).map(function (s) {
    var rec = _eqoRec(st, s.id);
    var health = _eqoHealthAt(s, st, today);
    var rt = rec && rec.retrofit ? rec.retrofit : null;
    var oh = rec && rec.overhaul ? rec.overhaul : null;
    return {
      storeId: s.id, storeName: String(s.name || '未命名门店'),
      city: String(s.city || ''), area: Math.round(_eqoArea(s)),
      revenue: Math.round(_eqoRevenue(s)),
      rating: _eqoNum(s.rating, 3, 5, 4.2),
      health: Math.round(health * 10) / 10, label: _eqoLabel(health),
      factor: st ? _eqoFactorOf(health) : 1,
      overhaul: oh ? { startDay: oh.startDay, doneDay: oh.doneDay, doneTxt: _eqoDate(oh.doneDay),
        gain: oh.gain, pending: today < oh.doneDay } : null,
      retrofit: rt ? { day: rt.day, cost: rt.cost, dailySave: rt.dailySave,
        capTotal: rt.capTotal, savedTotal: rt.savedTotal, done: !!rt.done,
        paybackDays: rt.paybackDays, paybackTxt: _eqoDate(rt.day + rt.paybackDays) } : null,
      lastCareTxt: (rec && rec.lastCareDay != null) ? _eqoDate(rec.lastCareDay) : '',
      quotes: EQUIP_OPS_MODES.map(function (m) { return equipOpsQuote(s.id, m.id); }),
    };
  });
  rows.sort(function (a, b) { return a.health - b.health; });
  var stats = st ? st.stats : { care: 0, overhaul: 0, retrofit: 0, costTotal: 0, savedTotal: 0 };
  return {
    today: today, dateTxt: _eqoDate(today),
    engaged: !!st,
    stores: rows,
    avgHealth: rows.length ? Math.round(rows.reduce(function (n, r) { return n + r.health; }, 0) / rows.length) : 0,
    faultCount: rows.filter(function (r) { return r.health < EQUIP_OPS_PARAMS.faultStartHealth; }).length,
    dailySaveTotal: rows.reduce(function (n, r) {
      return n + ((r.retrofit && !r.retrofit.done) ? r.retrofit.dailySave : 0);
    }, 0),
    stats: stats,
    log: st ? st.log.slice(0, 6) : [],
  };
}
function equipOpsKpis() {
  var v = equipOpsView();
  return [
    ['设备平均健康', v.stores.length ? v.avgHealth + ' 分' : '没有营业门店'],
    ['故障风险门店', v.faultCount ? v.faultCount + ' 家' : '没有'],
    ['节能每日省回', v.dailySaveTotal ? _eqoMoney(v.dailySaveTotal) : '还没改造过'],
    ['累计已省回', v.stats.savedTotal ? _eqoMoney(v.stats.savedTotal) : '还没省回过'],
  ];
}
/* 维保与能耗的钱只经这一处：保养进杂项、大修/改造进资本开支、
 * 节能省回以正数冲水电科目。优先走资金总账，总账不在场时退
 * 回现金支出/收入，付不出返回 false 交上层拒绝。 */
function _eqoPost(signedAmount, acct, store, memo) {
  var amount = Math.round(signedAmount || 0);
  if (!amount) return true;
  try {
    if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') {
      var entry = LEDGER.post({ acct: acct, amountC: amount * 100,
        bizRef: { type: 'equipops', id: store ? String(store.id) : '' }, memo: memo || '' });
      if (entry) {
        try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('money', { type: 'equipops', amount: amount, cash: _eqoCash() }); } catch (e) {}
        return true;
      }
    }
  } catch (e) {}
  try {
    if (amount < 0) {
      return !!(GAME.mut.money.spend(-amount, memo, { acct: acct, bizRef: { type: 'equipops', id: store ? String(store.id) : '' }, memo: memo }));
    }
    return !!(GAME.mut.money.earn(amount, memo, { acct: acct, bizRef: { type: 'equipops', id: store ? String(store.id) : '' }, memo: memo }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _eqoGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _eqoMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _eqoGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _eqoOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 老板亲手办一件事：先校验、看现金、过大额门，全过了才落键
 * 真扣钱。拒绝时不落键、一分不动。 */
function equipOpsDo(storeId, modeId, opts) {
  opts = _eqoOpts(opts);
  /* 这家店有到期未结的大修/节能账时先懒结算，报价认最新账；
   * 没到期账时不惊动别家店，拒绝保持零副作用。 */
  var preSt = _eqoPeek();
  var preRec = preSt ? _eqoRec(preSt, storeId) : null;
  if (preRec && ((preRec.overhaul && _eqoDay() >= preRec.overhaul.doneDay) ||
      (preRec.retrofit && !preRec.retrofit.done &&
        _eqoDay() > preRec.retrofit.lastSettleDay))) {
    equipOpsTick();
  }
  var s = _eqoStore(storeId);
  if (!s || !_eqoMode(modeId)) {
    return { ok: false, reason: 'none', msg: '没找着这家门店或这种办法，先看各店设备状况再办。' };
  }
  var today = _eqoDay();
  var q = equipOpsQuote(storeId, modeId);
  var what = '给' + q.storeName + q.modeName;
  if (!q.can) return { ok: false, reason: 'active', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _eqoCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash, msg: '账上现金只有 ' + _eqoMoney(cash) + '，' + what + '要 ' + _eqoMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _eqoGate(q.cost, opts, what);
  if (blocked) return blocked;
  var acct = modeId === 'care' ? 'misc' : 'capex';
  var memo = q.storeName + q.modeName + '（设备健康 ' + Math.round(q.healthNow) + '）';
  if (!_eqoPost(-q.cost, acct, s, memo)) {
    _eqoGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  var st = _eqoEnsure();
  st.seq++;
  var rec = _eqoRec(st, s.id);
  if (!rec) {
    rec = { health: null, healthDay: today, lastCareDay: null, overhaul: null, retrofit: null, faultWarned: 0 };
    st.stores[String(s.id)] = rec;
  }
  /* 锚到今天的真实健康（含已完工大修抬上去的那截），再办新事 */
  rec.health = q.healthNow;
  rec.healthDay = today;
  if (rec.overhaul && today >= rec.overhaul.doneDay) rec.overhaul = null;
  st.stats[modeId]++;
  st.stats.costTotal += q.cost;
  var msg = '';
  if (modeId === 'care') {
    rec.health = q.healthAfter;
    rec.lastCareDay = today;
    if (rec.health >= 55) rec.faultWarned = 0;
    msg = q.storeName + '巡检保养办完了：师傅查了灶台、冷柜与排烟，清油污换滤芯，花了 ' +
      _eqoMoney(q.cost) + '，设备健康从 ' + Math.round(q.healthNow) + ' 抬到 ' + Math.round(q.healthAfter) +
      '。下次保养' + _eqoDate(today + EQUIP_OPS_PARAMS.careCooldownDays) + '之后再办。';
  } else if (modeId === 'overhaul') {
    rec.overhaul = { startDay: today, doneDay: today + q.days, gain: q.gain, cost: q.cost };
    msg = q.storeName + '大修换件开工了：换大件花了 ' + _eqoMoney(q.cost) + '，分区施工、照常营业，' +
      q.doneTxt + '完工，设备健康预计从 ' + Math.round(q.healthNow) + ' 抬到 ' + Math.round(q.healthAfter) + '。';
  } else {
    rec.health = q.healthAfter;
    if (rec.health >= 55) rec.faultWarned = 0;
    rec.retrofit = { day: today, cost: q.cost, dailySave: q.dailySave, capTotal: q.capTotal,
      savedTotal: 0, lastSettleDay: today, paybackDays: q.paybackDays, paybackLogged: 0, done: 0 };
    msg = q.storeName + '节能改造办完了：变频空调与节能灶换上，花了 ' + _eqoMoney(q.cost) +
      '，设备健康抬到 ' + Math.round(q.healthAfter) + '。之后水电费一天省约 ' + _eqoMoney(q.dailySave) +
      '，按日省回来，约 ' + q.paybackDays + ' 天回本（' + q.paybackTxt + '前后），累计省回封顶 ' +
      _eqoMoney(q.capTotal) + '，到顶这一轮就结了。';
  }
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
  _eqoLog(st, today, msg);
  return { ok: true, storeId: s.id, mode: modeId, cost: q.cost,
    healthNow: q.healthNow, healthAfter: q.healthAfter, gain: q.gain,
    days: q.days, dailySave: q.dailySave, paybackDays: q.paybackDays,
    msg: '✔ ' + msg };
}
/* 日界/懒结算：大修到了完工日记一笔完工、节能按天数把省下
 * 的水电冲回账上（封顶到顶自动结清）、设备太差提醒一次。
 * 重复调用不重复入账不重复提醒；没动过这摊事直接返回不落键。 */
function equipOpsTick(day) {
  var out = { savedCredited: 0, overhaulsDone: 0, faultWarned: 0 };
  if (!_eqoHasState()) return out;
  var today = (day == null) ? _eqoDay() : Math.round(_eqoNum(day, 0, 100000, _eqoDay()));
  var st = _eqoEnsure();
  if (!st) return out;
  Object.keys(st.stores).forEach(function (k) {
    var rec = st.stores[k];
    var s = _eqoStore(k);
    var name = s ? String(s.name || '未命名门店') : '门店';
    if (rec.overhaul && today >= rec.overhaul.doneDay) {
      if (s) {
        rec.health = _eqoHealthAt(s, st, today);
        rec.healthDay = today;
      }
      var gain = rec.overhaul.gain;
      rec.overhaul = null;
      if (rec.health != null && rec.health >= 55) rec.faultWarned = 0;
      out.overhaulsDone++;
      _eqoLog(st, today, name + '大修换件完工了：大件换上、试运行正常，设备健康抬了 ' + gain +
        ' 点' + (rec.health != null ? '，眼下 ' + Math.round(rec.health) + '（' + _eqoLabel(rec.health) + '）' : '') + '。');
    }
    var rt = rec.retrofit;
    if (rt && !rt.done && today > rt.lastSettleDay) {
      var days = today - rt.lastSettleDay;
      if (!s || !_eqoIsOpen(s)) {
        rt.lastSettleDay = today; /* 关店期间不省，之后不追溯补 */
      } else {
        /* 省回不超当下真水电：改造当天营收定的是上限，生意淡了
         * 水电本身就少，省下的不能比账单还多。 */
        var perDay = Math.min(rt.dailySave, _eqoDailySave(s));
        var amount = Math.min(perDay * days, rt.capTotal - rt.savedTotal);
        if (amount > 0 && _eqoPost(amount, 'util', s, name + '节能改造省回水电费')) {
          rt.savedTotal += amount;
          st.stats.savedTotal += amount;
          out.savedCredited += amount;
          rt.lastSettleDay = today;
          if (rt.savedTotal >= rt.cost && !rt.paybackLogged) {
            rt.paybackLogged = 1;
            _eqoLog(st, today, name + '节能改造回本了：水电费累计省回 ' + _eqoMoney(rt.savedTotal) +
              '，改造成本 ' + _eqoMoney(rt.cost) + ' 已经挣回来，之后省下的都是净赚，封顶 ' + _eqoMoney(rt.capTotal) + '。');
          }
          if (rt.savedTotal >= rt.capTotal) {
            rt.done = 1;
            _eqoLog(st, today, name + '这一轮节能改造省满封顶了：累计省回 ' + _eqoMoney(rt.savedTotal) +
              '（改造成本 ' + _eqoMoney(rt.cost) + ' 的 1.6 倍），这一轮结清，想再省可以再办一轮改造。');
          }
        } else if (perDay <= 0) {
          rt.lastSettleDay = today; /* 这阵子没水电可省，不追溯补 */
        } else if (amount <= 0) {
          rt.done = 1;
          rt.lastSettleDay = today;
        }
      }
    }
  });
  _eqoStores().filter(_eqoIsOpen).forEach(function (s) {
    var health = _eqoHealthAt(s, st, today);
    var rec = _eqoRec(st, s.id);
    if (health >= 55) {
      if (rec && rec.faultWarned) rec.faultWarned = 0;
      return;
    }
    if (health >= EQUIP_OPS_PARAMS.faultWarnHealth) return;
    if (rec && rec.faultWarned) return;
    if (!rec) {
      rec = { health: null, healthDay: today, lastCareDay: null, overhaul: null, retrofit: null, faultWarned: 0 };
      st.stores[String(s.id)] = rec;
    }
    rec.faultWarned = 1;
    out.faultWarned++;
    _eqoLog(st, today, String(s.name || '未命名门店') + '设备健康只剩 ' + Math.round(health) +
      '（' + _eqoLabel(health) + '），灶台冷柜随时可能停摆，来客已经打了折。运营管理中心页上巡检保养或大修换件，别等真停摆了再修。');
  });
  return out;
}
/* 设备卡：每家店健康多少、折客多少摆在眼前，三选一都能点着
 * 办；推荐那件标 ★ 并加粗边框，不只靠颜色。打开时先懒结算；
 * 没动过这摊事时只看不落键。 */
function equipOpsHTML() {
  equipOpsTick();
  var v = equipOpsView();
  var msg = eqoMsg;
  eqoMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var rows = v.stores.map(function (r) {
    var head = '<b>' + _eqoEsc(r.storeName) + '</b> <span class="pill">' + _eqoEsc(r.label) +
      ' · 健康 ' + Math.round(r.health) + '</span><br>' +
      '<small style="color:var(--mut)">' + (r.city ? _eqoEsc(r.city) + ' · ' : '') + r.area + ' 平米 · 日营收 ' +
      _eqoMoney(r.revenue) + ' · 口碑 ' + r.rating.toFixed(1) +
      (r.factor < 1 ? ' · 设备拖累来客少约 ' + Math.round((1 - r.factor) * 100) + '%'
        : (r.health < EQUIP_OPS_PARAMS.faultStartHealth && !v.engaged
          ? ' · 健康跌破 60，开始管设备后故障会折客' : ' · 来客不受设备拖累')) +
      (r.lastCareTxt ? ' · 上次保养 ' + r.lastCareTxt : '') + '</small>' +
      '<div style="height:8px;border:1px solid var(--line,#888);border-radius:4px;margin-top:4px;overflow:hidden">' +
      '<div style="height:100%;width:' + Math.round(r.health) + '%;background:var(--acc,#F5C86B)"></div></div>';
    var extra = '';
    if (r.overhaul && r.overhaul.pending) {
      extra += '<div style="font-size:11.5px;font-weight:700;margin-top:4px">大修换件施工中，' +
        r.overhaul.doneTxt + '完工，健康预计抬 ' + r.overhaul.gain + ' 点。</div>';
    }
    if (r.retrofit) {
      extra += '<div style="font-size:11.5px;font-weight:700;margin-top:4px">节能改造' +
        (r.retrofit.done ? '已省满封顶' : '省钱中') + '：一天省约 ' + _eqoMoney(r.retrofit.dailySave) +
        '，已省回 ' + _eqoMoney(r.retrofit.savedTotal) + ' / 封顶 ' + _eqoMoney(r.retrofit.capTotal) +
        '，回本约在 ' + r.retrofit.paybackTxt + '。</div>';
    }
    var btns = r.quotes.map(function (q) {
      var detail = q.mode === 'care' ? '健康抬到 ' + Math.round(q.healthAfter)
        : q.mode === 'overhaul' ? q.doneTxt + '完工 · 健康抬到 ' + Math.round(q.healthAfter)
        : '一天省 ' + _eqoMoney(q.dailySave) + ' · 约 ' + q.paybackDays + ' 天回本';
      var label = (q.can ? (q.recommended ? '★ 推荐 · ' : '') : '✕ ') + q.modeName +
        ' · 花 ' + _eqoMoney(q.cost) + ' · ' + detail;
      var style = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;' +
        (q.recommended && q.can
          ? 'border:2px solid var(--acc,#F5C86B);font-weight:800;'
          : 'border:1px solid var(--line,#888);');
      if (!q.can) {
        return '<button class="actBtn" disabled aria-pressed="false" style="' + style + '">' + _eqoEsc(label) + '</button>';
      }
      return '<button class="actBtn" data-eqo="' + q.mode + '|' + _eqoEsc(String(r.storeId)) +
        '" aria-pressed="false" style="' + style + '">' + _eqoEsc(label) + '</button>';
    }).join('');
    var hints = r.quotes.filter(function (q) { return !q.can; }).map(function (q) {
      return q.modeName + '：' + q.reason;
    }).join('<br>');
    return '<div style="padding:10px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">' +
      '<div>' + head + '</div>' + extra +
      '<div style="margin-top:6px">' + btns + '</div>' +
      (hints ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + _eqoEsc(hints).replace(/&lt;br&gt;/g, '<br>') + '</div>' : '') +
      '</div>';
  }).join('');
  return '<div class="miniCard glass" id="eqoCard" style="margin-bottom:12px"><h4>门店设备 · 维保与能耗账</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('设备平均健康', v.stores.length ? v.avgHealth + ' 分' : '没有营业门店', '健康差的店排在前面') +
    kpi('故障风险门店', v.faultCount ? v.faultCount + ' 家' : '没有', '健康跌破 60 就开始折客') +
    kpi('节能每日省回', v.dailySaveTotal ? _eqoMoney(v.dailySaveTotal) : '还没改造过', '水电费按日省回账上') +
    kpi('累计已省回', v.stats.savedTotal ? _eqoMoney(v.stats.savedTotal) : '还没省回过', '改造成本挣回来多少') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">灶台、冷柜、空调、排烟转得越狠磨损越大，健康跌破 60 就有故障停摆风险、来客打折。巡检保养花小钱、大修换件花大钱等完工、节能改造之后水电费按日省回来，三选一老板亲手办。还没开始管这摊事之前，设备再差也不折客，办了第一件之后就按真实健康算。</div>' +
    '<div class="toolRow"><span class="cnt eqoMsg">' + _eqoEsc(msg) + '</span></div>' +
    (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，设备的事等门店开起来再办。</div>') +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">' +
      v.log.slice(0, 3).map(function (x) { return _eqoEsc(_eqoDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _eqoConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function equipOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    eqoMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-eqo]').forEach(function (b) {
    b.addEventListener('click', function () {
      var raw = String(b.dataset.eqo || '');
      var cut = raw.indexOf('|');
      var modeId = raw.slice(0, cut), storeId = raw.slice(cut + 1);
      var run = function (opts) { return equipOpsDo(storeId, modeId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _eqoConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 运营管理中心页挂载：把设备卡摆到眼前，按钮点完重画。 */
function equipOpsMount(el, d) {
  if (!el || (d && d.id !== 'ops') || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="eqoBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#eqoBox');
  var draw = function () {
    box.innerHTML = equipOpsHTML();
    equipOpsBind(box, draw);
  };
  draw();
}
