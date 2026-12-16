/* ================= 营销活动账（sandbox/marketing-ledger-ops.js）v3.30 =================
 * 店里办的每一场活动，从今往后都记在同一本账上：开业、促销、
 * 会员、广告、节日、联名六类活动走同一条路——先立项说清办什么、
 * 花多少、哪几天、哪几家店，再审批占预算，排期定日子，到日子
 * 执行，办完拿真实花费来结算，最后复盘算这场活动到底多赚了
 * 还是白花钱。旧活动各自的账不搬家，同一场活动不要两边都登记，
 * 免得同一批客人算两遍。
 * 钱分三层管：集团先定一个总池子，总池子分到各个渠道的预算桶
 * 里，门店想自己办活动先向渠道桶申请一笔额度，批下来才占得住；
 * 活动审批时把预算占住，结算时按真实花费付钱，没花完的退回
 * 桶里。哪一层不够都当场拒绝，一分钱不动、账面零变化。
 * 同一批客人只认一场活动：几场活动撞在同一家店同一天，归属按
 * 联名、团购、会员、其它活动、临期特价的先后认，认下的那场算
 * 来客，其余不重复算；团购和临期特价已经在招客时，账上活动
 * 只补认下那场与已招来客之间的差额，认下的比已招的少就把多算
 * 的那截扣回来。没办活动时来客增量恒为零，开局与旧档零变化。
 * 复盘算增量不算热闹：活动期多出来的毛利，先扣掉本来就会有的
 * 自然消费，再扣优惠让利（其中本就会来的人也享了优惠的那截
 * 单独标出来）、多花的履约钱和投放钱，剩下的才是这场活动真
 * 挣的；拿它除以活动总花费就是回报率，亏了就明说亏了。
 * 结算付钱只经现金一处真扣，大额过大事门；让利只在这里进
 * 营销花费一处，营收那边不要再扣一遍。拒绝时一分不动、不落键。
 * 状态挂 GAME.state.cross.mktledger330（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次定预算或立项才落键；
 * 旧档没有这一格照常打开。文案只写游戏世界里的事，日期一律
 * 年月日。
 * 集成（集成组）接线点，每处只接一截、不要叠第二层封顶：
 *   - 来客增量：marketing/abtest.js 的 abBrandTrafficFactor 里、
 *     团购与临期特价那两截之后加一行
 *       try { if (typeof mktLedgerTrafficBonus === 'function')
 *         bonus += mktLedgerTrafficBonus(store, day); } catch (e) {}
 *     与促销/联名/团购共用 factorCap=1.35 总封顶，不要再去
 *     sim.js 或门店来客系数另乘一截。返回值可为负（认下的活动
 *     招客比团购/临期已招的少时扣回多算的那截），照加即可。
 *   - 日界调 mktLedgerTick(day) 一行（排期到日子转执行、办完
 *     提醒结算；不调也不丢账，打开卡片会补，重复调不重复记）；
 *     读档后调 mktLedgerRestore(存档里的 cross.mktledger330，
 *     旧档传 undefined)。
 *   - 界面：品牌营销中心页挂 mktLedgerMount(el) 一行，或摆
 *     mktLedgerCardHTML() 后 mktLedgerBind(box, 重画函数) 绑
 *     审批/复盘按钮；立项、定预算、门店申请、排期、结算走
 *     下面的办事函数，表单由营销中心页摆。 */
var _mklParams = {
  poolCap: 5000000,          /* 集团营销总池上限 */
  budgetMin: 1000,           /* 单场活动预算下限，与品牌立项活动同口径 */
  budgetMax: 500000,         /* 单场活动预算上限，与品牌立项活动同口径 */
  requestMax: 500000,        /* 门店单次申请额度上限 */
  daysMax: 30,               /* 单场活动最长三十天 */
  startAheadMax: 90,         /* 最多提前九十天排期 */
  trafficCap: 0.12,          /* 单场活动招客上限，与第二份半价同口径 */
  campaignCap: 120, requestCap: 120, logCap: 40,
};
/* 六类活动与招客底子：促销按套餐立减、会员按会员日、联名按
 * 便利站联名的既有口径，其余按同类活动常见水平，立项时可改。 */
var _mklTypes = {
  '开业': { traffic: 0.10, claim: '开业' },
  '促销': { traffic: 0.09, claim: '促销' },
  '会员': { traffic: 0.07, claim: '会员' },
  '广告': { traffic: 0.08, claim: '广告' },
  '节日': { traffic: 0.09, claim: '节日' },
  '联名': { traffic: 0.10, claim: '联名' },
};
/* 渠道预算桶：集团总池分到这四个桶，门店申请也从桶里出。 */
var _mklChannels = {
  ad: '广告投放', social: '社交私域', offline: '线下门店', delivery: '外卖平台',
};
/* 同一批客人认谁：联名最先，其次团购、会员，其它活动在后，
 * 优惠券排在活动之后，临期特价最后。数字越小越先认。 */
var _mklClaimRank = { '联名': 1, '团购': 2, '会员': 3, '优惠券': 4.5, '临期特价': 5 };
var _mklStatuses = ['立项', '审批', '排期', '执行', '结算', '复盘', '已驳回', '已取消'];
var _mklMsg = '';
function _mklNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _mklRound(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _mklHas(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function _mklBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _mklDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _mklDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mklMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _mklEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _mklOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _mklCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _mklStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_mklBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _mklStoreById(id) {
  if (_mklBadId(id)) return null;
  var found = null;
  _mklStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _mklRankOf(claim) {
  return _mklHas(_mklClaimRank, claim) ? _mklClaimRank[claim] : 4;
}

/* ---------- 增量归因（纯算）：扣自然消费、让利蚕食、履约、投放 ---------- */
/* 活动期多出来的毛利不全是活动的功劳：本来就会来的客人那截
 * 自然消费先扣掉，优惠让利全扣（其中本就会来的人享掉的那截
 * 蚕食单独标出、不重复扣），再扣多花的履约钱与投放钱。 */
function mktLedgerAttribution(actuals) {
  var a = _mklOpts(actuals);
  var gross = Math.round(_mklNum(a.grossMarginGain, -1e9, 1e9, 0));
  var baseline = Math.round(_mklNum(a.baseline, 0, 1e9, 0));
  var discount = Math.round(_mklNum(a.discount, 0, 1e9, 0));
  var cannibalization = Math.min(discount, Math.round(_mklNum(a.cannibalization, 0, 1e9, 0)));
  var fulfillment = Math.round(_mklNum(a.fulfillment, 0, 1e9, 0));
  var media = Math.round(_mklNum(a.media, 0, 1e9, 0));
  var totalCost = discount + fulfillment + media;
  var incremental = gross - baseline - totalCost;
  var newCustomers = Math.round(_mklNum(a.newCustomers, 0, 1e9, 0));
  return {
    grossMarginGain: gross, baseline: baseline, discount: discount,
    cannibalization: cannibalization, fulfillment: fulfillment, media: media,
    totalCost: totalCost, incremental: incremental,
    roi: totalCost > 0 ? _mklRound(incremental / totalCost, 4) : null,
    newCustomers: newCustomers,
    cac: newCustomers > 0 ? Math.round(totalCost / newCustomers) : null,
    verdict: incremental > 0 ? '这场活动真挣了 ' + _mklMoney(incremental)
      : incremental < 0 ? '这场活动亏了 ' + _mklMoney(-incremental) + '，热闹没换成钱'
      : '这场活动不赚不亏，钱花了个平手',
  };
}
/* 同一批客人只认一项（纯算）：几项招客撞在一起，按联名、团购、
 * 会员、其它活动、临期特价的先后认下第一项，其余认零；同级认
 * 招客多的那项。认下的总量就是这批客人该算的来客增量。 */
function mktLedgerResolveClaims(claims) {
  var list = (Array.isArray(claims) ? claims : []).filter(function (c) {
    return c && typeof c === 'object' && !_mklBadId(c.source) && isFinite(+c.bonus) && +c.bonus > 0;
  }).map(function (c) {
    return { source: String(c.source).slice(0, 20),
      bonus: _mklRound(_mklNum(c.bonus, 0, 0.35, 0), 4),
      rank: _mklRankOf(String(c.source)) };
  });
  var winner = null;
  list.forEach(function (c) {
    if (!winner || c.rank < winner.rank
      || (c.rank === winner.rank && c.bonus > winner.bonus)) winner = c;
  });
  return {
    winner: winner ? winner.source : null,
    total: winner ? winner.bonus : 0,
    recognized: list.map(function (c) {
      return { source: c.source, bonus: c.bonus,
        recognized: c === winner ? c.bonus : 0 };
    }),
  };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _mklHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.mktledger330 && typeof GAME.state.cross.mktledger330 === 'object' && !Array.isArray(GAME.state.cross.mktledger330)); } catch (e) { return false; }
}
function _mklBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, pool: 0,
    buckets: { ad: 0, social: 0, offline: 0, delivery: 0 },
    requests: [], campaigns: [], log: [] };
}
function _mklCleanCampaign(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || _mklBadId(raw.id)) return null;
  if (!_mklHas(_mklTypes, raw.type) || !_mklHas(_mklChannels, raw.channel)) return null;
  var status = _mklStatuses.indexOf(raw.status) >= 0 ? raw.status : '立项';
  var startDay = Math.round(_mklNum(raw.startDay, 1, today + _mklParams.startAheadMax + 365, today));
  var days = Math.round(_mklNum(raw.days, 1, _mklParams.daysMax, 7));
  var c = {
    id: String(raw.id).slice(0, 40),
    name: String(raw.name || '未命名活动').slice(0, 60),
    type: raw.type, channel: raw.channel,
    claim: _mklTypes[raw.type].claim, /* 归属只认活动类型，立项时自报的不算 */
    storeIds: (Array.isArray(raw.storeIds) ? raw.storeIds : [])
      .filter(function (x) { return !_mklBadId(x); }).slice(0, 200)
      .map(function (x) { return String(x); }),
    requestId: _mklBadId(raw.requestId) ? null : String(raw.requestId).slice(0, 40),
    budget: Math.round(_mklNum(raw.budget, 0, _mklParams.budgetMax, 0)),
    traffic: _mklRound(_mklNum(raw.traffic, 0, _mklParams.trafficCap, _mklTypes[raw.type].traffic), 4),
    startDay: startDay, days: days, endDay: startDay + days - 1,
    status: status,
    createdDay: Math.min(today, Math.round(_mklNum(raw.createdDay, 0, 100000, today))),
    approvedDay: Math.round(_mklNum(raw.approvedDay, 0, 100000, 0)),
    settledDay: Math.round(_mklNum(raw.settledDay, 0, 100000, 0)),
    reviewedDay: Math.round(_mklNum(raw.reviewedDay, 0, 100000, 0)),
    endedNotified: raw.endedNotified ? 1 : 0,
    note: String(raw.note || '').slice(0, 200),
    actuals: null, attribution: null,
  };
  if (raw.actuals && typeof raw.actuals === 'object' && !Array.isArray(raw.actuals)) {
    c.attribution = mktLedgerAttribution(raw.actuals);
    c.actuals = {
      grossMarginGain: c.attribution.grossMarginGain, baseline: c.attribution.baseline,
      discount: c.attribution.discount, cannibalization: c.attribution.cannibalization,
      fulfillment: c.attribution.fulfillment, media: c.attribution.media,
      newCustomers: c.attribution.newCustomers,
    };
    /* 花费超过预算的结算不认：坏档把结算退回执行，等重新结算 */
    if (c.attribution.totalCost > c.budget && (status === '结算' || status === '复盘')) {
      c.status = '执行'; c.actuals = null; c.attribution = null; c.settledDay = 0;
    }
  } else if (status === '结算' || status === '复盘') {
    c.status = '执行';
  }
  return c;
}
/* 台账记满时只腾已终结的记录：取消/驳回的先腾，复盘完的其次；
 * 还占着预算、还没办完的绝不顶掉，腾不出地方就拒绝新立项。 */
function _mklCampaignEvictable(c) {
  return c.status === '已取消' || c.status === '已驳回' || c.status === '复盘';
}
function _mklTrimCampaigns(list) {
  while (list.length > _mklParams.campaignCap) {
    var idx = -1, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].status === '已取消' || list[i].status === '已驳回') { idx = i; break; }
    }
    if (idx < 0) for (i = 0; i < list.length; i++) {
      if (list[i].status === '复盘') { idx = i; break; }
    }
    if (idx < 0) for (i = 0; i < list.length; i++) {
      if (list[i].status === '立项') { idx = i; break; }
    }
    if (idx < 0) break; /* 剩下的都占着预算，宁可超记也不删未结清的 */
    list.splice(idx, 1);
  }
  return list;
}
function _mklTrimRequests(list) {
  while (list.length > _mklParams.requestCap) {
    var idx = -1, i;
    for (i = 0; i < list.length; i++) {
      if (list[i].status === '已驳回') { idx = i; break; }
    }
    if (idx < 0) for (i = 0; i < list.length; i++) {
      if (list[i].status === '待审批') { idx = i; break; }
    }
    if (idx < 0) break; /* 已批准的额度圈着桶里的钱，绝不顶掉 */
    list.splice(idx, 1);
  }
  return list;
}
/* 聚合占用不许超桶：坏档把一堆活动/额度塞进小桶时，超出的
 * 活动退回立项、超出的额度退回待审批（从最后记的先退），
 * 直到桶里占的钱不超过桶本身；已结算花掉的钱是真花了，
 * 不在这里抹掉，桶不够时结算会被拦下等补桶。 */
function _mklEnforceBuckets(st) {
  Object.keys(_mklChannels).forEach(function (k) {
    var guard = 0;
    while (guard++ < 1000) {
      if (_mklAccounts(st).channels[k].free >= 0) break;
      var demoted = false, i, c, r;
      for (i = st.campaigns.length - 1; i >= 0; i--) {
        c = st.campaigns[i];
        if (c.channel === k && (c.status === '审批' || c.status === '排期' || c.status === '执行')) {
          c.status = '立项'; c.approvedDay = 0; c.endedNotified = 0;
          demoted = true; break;
        }
      }
      if (demoted) continue;
      for (i = st.requests.length - 1; i >= 0; i--) {
        r = st.requests[i];
        if (r.channel === k && r.status === '已批准') {
          r.status = '待审批'; r.decidedDay = 0;
          demoted = true; break;
        }
      }
      if (!demoted) break;
    }
  });
}
function _mklClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _mklDay();
  st.v = 1;
  st.seq = Math.round(_mklNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_mklNum(st.engagedDay, 0, 100000, 0)));
  st.pool = Math.round(_mklNum(st.pool, 0, _mklParams.poolCap, 0));
  var buckets = {};
  var rawB = (st.buckets && typeof st.buckets === 'object' && !Array.isArray(st.buckets)) ? st.buckets : {};
  Object.keys(_mklChannels).forEach(function (k) {
    buckets[k] = Math.round(_mklNum(rawB[k], 0, _mklParams.poolCap, 0));
  });
  /* 渠道桶合计不许超过集团总池：坏档按比例收回池内 */
  var bucketSum = Object.keys(buckets).reduce(function (s, k) { return s + buckets[k]; }, 0);
  if (bucketSum > st.pool && bucketSum > 0) {
    Object.keys(buckets).forEach(function (k) {
      buckets[k] = Math.floor(buckets[k] * st.pool / bucketSum);
    });
  }
  st.buckets = buckets;
  var seenReq = Object.create(null);
  st.requests = (Array.isArray(st.requests) ? st.requests : []).slice(0, 400)
    .map(function (r) {
      if (!r || typeof r !== 'object' || Array.isArray(r) || _mklBadId(r.id) || seenReq[r.id]) return null;
      if (!_mklHas(_mklChannels, r.channel) || _mklBadId(r.storeId)) return null;
      seenReq[r.id] = true;
      return {
        id: String(r.id).slice(0, 40), storeId: String(r.storeId),
        storeName: String(r.storeName || '').slice(0, 60), channel: r.channel,
        amount: Math.round(_mklNum(r.amount, 0, _mklParams.requestMax, 0)),
        reason: String(r.reason || '').slice(0, 200),
        status: ['待审批', '已批准', '已驳回'].indexOf(r.status) >= 0 ? r.status : '待审批',
        createdDay: Math.min(today, Math.round(_mklNum(r.createdDay, 0, 100000, today))),
        decidedDay: Math.round(_mklNum(r.decidedDay, 0, 100000, 0)),
      };
    }).filter(Boolean);
  st.requests = _mklTrimRequests(st.requests);
  var seenCamp = Object.create(null);
  st.campaigns = (Array.isArray(st.campaigns) ? st.campaigns : []).slice(0, 400)
    .map(function (raw) {
      var c = _mklCleanCampaign(raw, today);
      if (!c || seenCamp[c.id]) return null;
      seenCamp[c.id] = true;
      return c;
    }).filter(Boolean);
  st.campaigns = _mklTrimCampaigns(st.campaigns);
  /* 序号抬到已有编号之上：坏档 seq 归零时新活动不与旧活动撞号 */
  st.campaigns.concat(st.requests).forEach(function (x) {
    var m = /^mk[lr](\d+)$/.exec(String(x.id || ''));
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  _mklEnforceBuckets(st);
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _mklParams.logCap).map(function (x) {
      return { day: Math.round(_mklNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  return st;
}
function _mklPeek() {
  if (!_mklHasState()) return null;
  try { return _mklClean(GAME.state.cross.mktledger330); } catch (e) { return null; }
}
function _mklEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_mklHasState()) GAME.state.cross.mktledger330 = _mklBlank(_mklDay());
  return _mklClean(GAME.state.cross.mktledger330);
}
/* 读档后以存档为准：传存档里的 mktledger330，旧档传 undefined 删掉残留。 */
function mktLedgerRestore(saved) {
  if (arguments.length === 0) return _mklPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.mktledger330 = _mklClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.mktledger330;
  }
  return _mklPeek();
}
function _mklLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _mklParams.logCap) st.log.length = _mklParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '营销活动', text, '经营'); } catch (e) {}
}

/* ---------- 三层预算账（现算）：总池→渠道桶→门店额度 ---------- */
/* 占用与已花都从活动和申请现算，不另记一本会漂的账：审批/排期/
 * 执行的活动占住预算，结算/复盘的按真实花费算已花；门店批下
 * 的额度先在渠道桶里圈住，活动用了额度就从圈住转成占用，
 * 同一笔钱不占两遍。 */
function _mklAccounts(st) {
  var channels = {};
  Object.keys(_mklChannels).forEach(function (k) {
    channels[k] = { channel: k, name: _mklChannels[k],
      budget: st ? st.buckets[k] : 0, reserved: 0, spent: 0, grantHeld: 0, free: 0 };
  });
  var grants = Object.create(null);
  if (st) {
    st.requests.forEach(function (r) {
      if (r.status === '已批准') grants[r.id] = { request: r, amount: r.amount, used: 0, remaining: r.amount };
    });
    st.campaigns.forEach(function (c) {
      var ch = channels[c.channel];
      var held = 0;
      if (c.status === '审批' || c.status === '排期' || c.status === '执行') held = c.budget;
      else if ((c.status === '结算' || c.status === '复盘') && c.attribution) held = c.attribution.totalCost;
      if (!held) return;
      if (c.status === '结算' || c.status === '复盘') ch.spent += held;
      else ch.reserved += held;
      if (c.requestId && grants[c.requestId]) grants[c.requestId].used += held;
    });
    Object.keys(grants).forEach(function (id) {
      var g = grants[id];
      g.remaining = Math.max(0, g.amount - g.used);
      channels[g.request.channel].grantHeld += g.remaining;
    });
  }
  var bucketSum = 0;
  Object.keys(channels).forEach(function (k) {
    var ch = channels[k];
    ch.free = ch.budget - ch.reserved - ch.spent - ch.grantHeld;
    bucketSum += ch.budget;
  });
  return { pool: st ? st.pool : 0, bucketSum: bucketSum,
    poolFree: (st ? st.pool : 0) - bucketSum, channels: channels, grants: grants };
}
function _mklFindCampaign(st, id) {
  if (!st || _mklBadId(id)) return null;
  var found = null;
  st.campaigns.forEach(function (c) { if (c.id === String(id)) found = c; });
  return found;
}
function _mklFindRequest(st, id) {
  if (!st || _mklBadId(id)) return null;
  var found = null;
  st.requests.forEach(function (r) { if (r.id === String(id)) found = r; });
  return found;
}

/* ---------- 付钱：现金一处真扣，大额过大事门 ---------- */
function _mklSpend(amount, why, campaignId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'mktledger330', id: String(campaignId || '') }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _mklGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _mklMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _mklGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _mklGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 老板定预算：集团总池、渠道桶 ---------- */
function mktLedgerSetPool(amount) {
  var amt = Math.round(+amount || 0);
  var st = _mklPeek();
  var acc = _mklAccounts(st);
  if (!(amt >= 0) || amt > _mklParams.poolCap) {
    return { ok: false, reason: 'amount', msg: '集团营销总池得在 ' + _mklMoney(0) + ' 到 ' + _mklMoney(_mklParams.poolCap) + ' 之间，一分没动。' };
  }
  if (amt < acc.bucketSum) {
    return { ok: false, reason: 'allocated', msg: '渠道桶里已经分出去 ' + _mklMoney(acc.bucketSum) + '，总池不能比这还小；先把渠道桶收回来再改总池，一分没动。' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', msg: '眼下定不了预算，一分没动。' };
  }
  st = _mklEnsure();
  st.pool = amt;
  var text = '集团营销总池定为 ' + _mklMoney(amt) + '，已分到渠道桶 ' + _mklMoney(acc.bucketSum) + '，池里还剩 ' + _mklMoney(amt - acc.bucketSum) + ' 没分。';
  _mklLog(st, _mklDay(), text);
  return { ok: true, pool: amt, poolFree: amt - acc.bucketSum, msg: '✔ ' + text };
}
function mktLedgerAllocateChannel(channel, amount) {
  var amt = Math.round(+amount || 0);
  if (!_mklHas(_mklChannels, channel)) {
    return { ok: false, reason: 'channel', msg: '没有这个渠道桶，钱一分没动。' };
  }
  var st = _mklPeek();
  var acc = _mklAccounts(st);
  var ch = acc.channels[channel];
  var committed = ch.reserved + ch.spent + ch.grantHeld;
  if (!(amt >= 0) || amt > _mklParams.poolCap) {
    return { ok: false, reason: 'amount', msg: _mklChannels[channel] + '预算桶金额不对，一分没动。' };
  }
  if (amt < committed) {
    return { ok: false, reason: 'committed', msg: _mklChannels[channel] + '桶里已有 ' + _mklMoney(committed) + ' 被活动和门店额度占住，桶不能收得比这还小，一分没动。' };
  }
  if (acc.bucketSum - ch.budget + amt > acc.pool) {
    return { ok: false, reason: 'pool', msg: '集团总池只有 ' + _mklMoney(acc.pool) + '，渠道桶合计分不下 ' + _mklMoney(acc.bucketSum - ch.budget + amt) + '；先把总池定大些，一分没动。' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', msg: '眼下分不了预算，一分没动。' };
  }
  st = _mklEnsure();
  st.buckets[channel] = amt;
  var text = _mklChannels[channel] + '预算桶定为 ' + _mklMoney(amt) + '，其中已被占住 ' + _mklMoney(committed) + '，还能用 ' + _mklMoney(amt - committed) + '。';
  _mklLog(st, _mklDay(), text);
  return { ok: true, channel: channel, budget: amt, free: amt - committed, msg: '✔ ' + text };
}

/* ---------- 门店申请额度 ---------- */
function mktLedgerStoreRequest(opts) {
  opts = _mklOpts(opts);
  var store = _mklStoreById(opts.storeId);
  if (!store) return { ok: false, reason: 'none', msg: '没找着这家店，先看门店名单再申请。' };
  if (!_mklHas(_mklChannels, opts.channel)) return { ok: false, reason: 'channel', msg: '申请得说清从哪个渠道桶出钱，一分没动。' };
  var amt = Math.round(+opts.amount || 0);
  if (amt < _mklParams.budgetMin || amt > _mklParams.requestMax) {
    return { ok: false, reason: 'amount', msg: '门店一次申请的额度得在 ' + _mklMoney(_mklParams.budgetMin) + ' 到 ' + _mklMoney(_mklParams.requestMax) + ' 之间，一分没动。' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', msg: '眼下递不了申请，一分没动。' };
  }
  var existingReq = _mklPeek();
  if (existingReq && existingReq.requests.length >= _mklParams.requestCap
      && !existingReq.requests.some(function (r) { return r.status === '已驳回'; })) {
    return { ok: false, reason: 'full', msg: '门店额度申请账上已经记满了，前面待审批和已批准的都还没结清，先处理完再递新的，一分没动。' };
  }
  var st = _mklEnsure();
  if (st.requests.length >= _mklParams.requestCap) {
    for (var ri = 0; ri < st.requests.length; ri++) {
      if (st.requests[ri].status === '已驳回') { st.requests.splice(ri, 1); break; }
    }
  }
  st.seq++;
  var req = { id: 'mkr' + st.seq, storeId: String(store.id),
    storeName: String(store.name || '未命名门店'), channel: opts.channel,
    amount: amt, reason: String(opts.reason || '').slice(0, 200),
    status: '待审批', createdDay: _mklDay(), decidedDay: 0 };
  st.requests.push(req);
  var text = req.storeName + '向' + _mklChannels[opts.channel] + '桶申请 ' + _mklMoney(amt) + ' 本地活动额度'
    + (req.reason ? '（' + req.reason + '）' : '') + '，等审批，批下来才占得住桶里的钱。';
  _mklLog(st, _mklDay(), text);
  return { ok: true, request: req, msg: '✔ ' + text };
}
function mktLedgerDecideStoreRequest(id, opts) {
  opts = _mklOpts(opts);
  var st = _mklPeek();
  var req = _mklFindRequest(st, id);
  if (!req) return { ok: false, reason: 'none', msg: '没找着这笔门店申请，先看申请名单再定。' };
  if (req.status !== '待审批') {
    return { ok: false, reason: 'status', msg: '这笔申请已经' + req.status + '了，不能再改，一分没动。' };
  }
  if (opts.approve === false) {
    st = _mklEnsure();
    req = _mklFindRequest(st, id);
    req.status = '已驳回'; req.decidedDay = _mklDay();
    var rejText = req.storeName + '申请的 ' + _mklMoney(req.amount) + ' 本地活动额度被驳回，' + _mklChannels[req.channel] + '桶一分没占。';
    _mklLog(st, _mklDay(), rejText);
    return { ok: true, request: req, msg: '✔ ' + rejText };
  }
  var acc = _mklAccounts(st);
  var free = acc.channels[req.channel].free;
  if (free < req.amount) {
    return { ok: false, reason: 'budget', msg: _mklChannels[req.channel] + '桶还能用 ' + _mklMoney(Math.max(0, free)) + '，批不下 ' + _mklMoney(req.amount) + '；申请先挂着，桶里腾出钱再批，一分没动。' };
  }
  st = _mklEnsure();
  req = _mklFindRequest(st, id);
  req.status = '已批准'; req.decidedDay = _mklDay();
  var text = req.storeName + '申请的 ' + _mklMoney(req.amount) + ' 本地活动额度批下来了，从' + _mklChannels[req.channel] + '桶里圈住，店里立项活动时用这笔额度。';
  _mklLog(st, _mklDay(), text);
  return { ok: true, request: req, msg: '✔ ' + text };
}

/* ---------- 活动一生：立项→审批→排期→执行→结算→复盘 ---------- */
function mktLedgerCreateCampaign(opts) {
  opts = _mklOpts(opts);
  var today = _mklDay();
  if (!_mklHas(_mklTypes, opts.type)) {
    return { ok: false, reason: 'type', msg: '活动类型得是开业、促销、会员、广告、节日、联名里的一样，一分没动。' };
  }
  if (!_mklHas(_mklChannels, opts.channel)) {
    return { ok: false, reason: 'channel', msg: '活动得说清花哪个渠道桶的钱，一分没动。' };
  }
  var budget = Math.round(+opts.budget || 0);
  if (budget < _mklParams.budgetMin || budget > _mklParams.budgetMax) {
    return { ok: false, reason: 'amount', msg: '单场活动预算得在 ' + _mklMoney(_mklParams.budgetMin) + ' 到 ' + _mklMoney(_mklParams.budgetMax) + ' 之间，一分没动。' };
  }
  var days = Math.round(+opts.days || 7);
  if (days < 1 || days > _mklParams.daysMax) {
    return { ok: false, reason: 'days', msg: '一场活动办一到三十天，日子定准了再立项，一分没动。' };
  }
  var startDay = Math.round(+opts.startDay || today);
  if (startDay < today || startDay > today + _mklParams.startAheadMax) {
    return { ok: false, reason: 'start', msg: '活动开始日子得在今天到九十天内（' + _mklDate(today) + '至' + _mklDate(today + _mklParams.startAheadMax) + '），一分没动。' };
  }
  var storeIds = (Array.isArray(opts.storeIds) ? opts.storeIds : [])
    .filter(function (x) { return !_mklBadId(x); }).map(function (x) { return String(x); });
  for (var i = 0; i < storeIds.length; i++) {
    if (!_mklStoreById(storeIds[i])) {
      return { ok: false, reason: 'store', msg: '活动名单里有家店没找着，先核对门店再立项，一分没动。' };
    }
  }
  var st = _mklPeek();
  var requestId = null;
  if (!_mklBadId(opts.requestId)) {
    var req = _mklFindRequest(st, opts.requestId);
    if (!req || req.status !== '已批准') {
      return { ok: false, reason: 'request', msg: '这笔门店额度还没批下来，活动先按渠道桶立项，或等额度批了再挂，一分没动。' };
    }
    if (req.channel !== opts.channel) {
      return { ok: false, reason: 'request', msg: '门店额度是从' + _mklChannels[req.channel] + '桶批的，活动渠道对不上，一分没动。' };
    }
    if (storeIds.length && storeIds.indexOf(req.storeId) < 0) {
      return { ok: false, reason: 'request', msg: '这笔额度是批给' + req.storeName + '的，活动名单里得有这家店，一分没动。' };
    }
    if (!storeIds.length) storeIds = [req.storeId];
    requestId = req.id;
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', msg: '眼下立不了项，一分没动。' };
  }
  if (st && st.campaigns.length >= _mklParams.campaignCap
      && !st.campaigns.some(_mklCampaignEvictable)) {
    return { ok: false, reason: 'full', msg: '活动账上已经记满了，前面没办完、没复盘的活动都还没结清，先办完或取消几场再立新的，一分没动。' };
  }
  st = _mklEnsure();
  if (st.campaigns.length >= _mklParams.campaignCap) {
    for (var ci = 0; ci < st.campaigns.length; ci++) {
      if (_mklCampaignEvictable(st.campaigns[ci])) { st.campaigns.splice(ci, 1); break; }
    }
  }
  st.seq++;
  var c = {
    id: 'mkl' + st.seq,
    name: String(opts.name || (opts.type + '活动')).slice(0, 60),
    type: opts.type, channel: opts.channel,
    claim: _mklTypes[opts.type].claim, /* 归属只认活动类型，立项时自报的不算 */
    storeIds: storeIds, requestId: requestId, budget: budget,
    traffic: _mklRound(_mklNum(opts.traffic, 0, _mklParams.trafficCap, _mklTypes[opts.type].traffic), 4),
    startDay: startDay, days: days, endDay: startDay + days - 1,
    status: '立项', createdDay: today, approvedDay: 0, settledDay: 0,
    reviewedDay: 0, endedNotified: 0, note: String(opts.note || '').slice(0, 200),
    actuals: null, attribution: null,
  };
  st.campaigns.push(c);
  var text = '「' + c.name + '」立项了：' + c.type + '活动，花' + _mklChannels[c.channel] + '桶的钱，预算 ' + _mklMoney(budget)
    + '，' + _mklDate(startDay) + '起办 ' + days + ' 天'
    + (storeIds.length ? '，涉及 ' + storeIds.length + ' 家店' : '，全部门店都参加')
    + '。立项还不占预算，审批过了才占住。';
  _mklLog(st, today, text);
  return { ok: true, campaign: c, msg: '✔ ' + text };
}
function mktLedgerApproveCampaign(id, opts) {
  opts = _mklOpts(opts);
  var st = _mklPeek();
  var c = _mklFindCampaign(st, id);
  if (!c) return { ok: false, reason: 'none', msg: '没找着这场活动，先看活动名单再定。' };
  if (c.status !== '立项') {
    return { ok: false, reason: 'status', msg: '「' + c.name + '」眼下在' + c.status + '这一步，不能再审批，一分没动。' };
  }
  if (opts.approve === false) {
    st = _mklEnsure(); c = _mklFindCampaign(st, id);
    c.status = '已驳回';
    var rejText = '「' + c.name + '」审批没过，预算一分没占，' + _mklChannels[c.channel] + '桶照旧。';
    _mklLog(st, _mklDay(), rejText);
    return { ok: true, campaign: c, msg: '✔ ' + rejText };
  }
  var acc = _mklAccounts(st);
  if (c.requestId) {
    var grant = acc.grants[c.requestId];
    var remaining = grant ? grant.remaining : 0;
    if (remaining < c.budget) {
      return { ok: false, reason: 'budget', msg: '门店额度还剩 ' + _mklMoney(remaining) + '，占不住「' + c.name + '」的预算 ' + _mklMoney(c.budget) + '；活动先挂在立项，额度补足再批，一分没动。' };
    }
  } else if (acc.channels[c.channel].free < c.budget) {
    return { ok: false, reason: 'budget', msg: _mklChannels[c.channel] + '桶还能用 ' + _mklMoney(Math.max(0, acc.channels[c.channel].free)) + '，占不住「' + c.name + '」的预算 ' + _mklMoney(c.budget) + '；活动先挂在立项，桶里腾出钱再批，一分没动。' };
  }
  st = _mklEnsure(); c = _mklFindCampaign(st, id);
  c.status = '审批'; c.approvedDay = _mklDay();
  var text = '「' + c.name + '」审批过了，预算 ' + _mklMoney(c.budget) + ' 从'
    + (c.requestId ? '门店额度' : _mklChannels[c.channel] + '桶') + '里占住，排好日子就能办。';
  _mklLog(st, _mklDay(), text);
  return { ok: true, campaign: c, msg: '✔ ' + text };
}
function mktLedgerScheduleCampaign(id, opts) {
  opts = _mklOpts(opts);
  var today = _mklDay();
  var st = _mklPeek();
  var c = _mklFindCampaign(st, id);
  if (!c) return { ok: false, reason: 'none', msg: '没找着这场活动，先看活动名单再定。' };
  if (c.status !== '审批' && c.status !== '排期') {
    return { ok: false, reason: 'status', msg: '「' + c.name + '」眼下在' + c.status + '这一步，审批过了才能排期，一分没动。' };
  }
  var startDay = Math.round(+opts.startDay || c.startDay);
  var days = Math.round(+opts.days || c.days);
  if (days < 1 || days > _mklParams.daysMax) {
    return { ok: false, reason: 'days', msg: '一场活动办一到三十天，日子定准了再排期，一分没动。' };
  }
  if (startDay < today || startDay > today + _mklParams.startAheadMax) {
    return { ok: false, reason: 'start', msg: '活动开始日子得在今天到九十天内（' + _mklDate(today) + '至' + _mklDate(today + _mklParams.startAheadMax) + '），一分没动。' };
  }
  st = _mklEnsure(); c = _mklFindCampaign(st, id);
  c.startDay = startDay; c.days = days; c.endDay = startDay + days - 1;
  c.status = '排期'; c.endedNotified = 0;
  var text = '「' + c.name + '」排好期了：' + _mklDate(startDay) + '至' + _mklDate(c.endDay) + '，共 ' + days + ' 天，到日子自动开办。';
  _mklLog(st, today, text);
  return { ok: true, campaign: c, msg: '✔ ' + text };
}
function mktLedgerCancelCampaign(id) {
  var st = _mklPeek();
  var c = _mklFindCampaign(st, id);
  if (!c) return { ok: false, reason: 'none', msg: '没找着这场活动，先看活动名单再定。' };
  if (['立项', '审批', '排期'].indexOf(c.status) < 0) {
    return { ok: false, reason: 'status', msg: '「' + c.name + '」已经在' + c.status + '这一步，取消不了；办完拿真实花费结算，一分没动。' };
  }
  st = _mklEnsure(); c = _mklFindCampaign(st, id);
  var held = c.status === '立项' ? 0 : c.budget;
  c.status = '已取消';
  var text = '「' + c.name + '」取消了' + (held ? '，占住的预算 ' + _mklMoney(held) + ' 退回' + _mklChannels[c.channel] + '桶' : '，预算本来就没占') + '。';
  _mklLog(st, _mklDay(), text);
  return { ok: true, campaign: c, msg: '✔ ' + text };
}
/* 日界/懒推进：排期到日子转执行，办完的日子过了提醒结算。
 * 重复调不重复记；没动过这摊事直接返回、不落键。 */
function mktLedgerTick(day) {
  var out = { started: 0, ended: 0 };
  if (!_mklHasState()) return out;
  var today = (day == null) ? _mklDay() : Math.round(_mklNum(day, 0, 100000, _mklDay()));
  var st = _mklEnsure();
  if (!st) return out;
  st.campaigns.forEach(function (c) {
    if (c.status === '排期' && today >= c.startDay) {
      c.status = '执行';
      out.started++;
      _mklLog(st, c.startDay, '「' + c.name + '」开办了：' + _mklDate(c.startDay) + '至' + _mklDate(c.endDay)
        + (c.storeIds.length ? '，' + c.storeIds.length + ' 家店参加' : '，全部门店参加')
        + '，预算 ' + _mklMoney(c.budget) + '。');
    }
    if (c.status === '执行' && today > c.endDay && !c.endedNotified) {
      c.endedNotified = 1;
      out.ended++;
      _mklLog(st, c.endDay + 1, '「' + c.name + '」办完了（' + _mklDate(c.startDay) + '至' + _mklDate(c.endDay)
        + '），拿真实花费来结算：多出来的毛利、自然消费、让利、履约和投放各是多少，算清这场到底挣没挣。');
    }
  });
  return out;
}
/* 结算：拿真实花费付钱。花费超预算、现金不够、大事门没过，
 * 都当场拒绝、零副作用；付成之后没花完的预算退回桶里。 */
function mktLedgerSettleCampaign(id, actuals, opts) {
  opts = _mklOpts(opts);
  var today = _mklDay();
  var st = _mklPeek();
  var c = _mklFindCampaign(st, id);
  if (!c) return { ok: false, reason: 'none', msg: '没找着这场活动，先看活动名单再定。' };
  var running = c.status === '执行' || (c.status === '排期' && today >= c.startDay);
  if (!running) {
    return { ok: false, reason: 'status', msg: '「' + c.name + '」眼下在' + c.status + '这一步，还没开办，结算不了，一分没动。' };
  }
  var att = mktLedgerAttribution(actuals);
  if (att.totalCost > c.budget) {
    return { ok: false, reason: 'budget', cost: att.totalCost,
      msg: '「' + c.name + '」真实花费 ' + _mklMoney(att.totalCost) + ' 超过预算 ' + _mklMoney(c.budget)
        + '，超支的账结不了；先核对花费，或把预算补批了再结，一分没动。' };
  }
  var accNow = _mklAccounts(st);
  var chFree = accNow.channels[c.channel].free;
  if (chFree < 0 && (c.requestId || chFree + c.budget - att.totalCost < 0)) {
    return { ok: false, reason: 'budget', cost: att.totalCost,
      msg: _mklChannels[c.channel] + '桶里占住的钱已经超过桶本身，「' + c.name + '」这笔结算先停一停；把桶补足或取消几场没办的活动再结，一分没动。' };
  }
  var what = '结算「' + c.name + '」活动花费';
  if (att.totalCost > 0) {
    var cash = _mklCash();
    if (cash != null && cash < att.totalCost) {
      return { ok: false, reason: 'cash', cost: att.totalCost, cash: cash,
        msg: '账上现金只有 ' + _mklMoney(cash) + '，' + what + '要 ' + _mklMoney(att.totalCost) + '，先把现金腾出来再结，一分没动。' };
    }
    var blocked = _mklGate(att.totalCost, opts, what);
    if (blocked) return blocked;
    var why = '营销活动结算：' + c.name + '（让利 ' + _mklMoney(att.discount)
      + '、履约 ' + _mklMoney(att.fulfillment) + '、投放 ' + _mklMoney(att.media) + '）';
    if (!_mklSpend(att.totalCost, why, c.id)) {
      _mklGateRollback(opts);
      return { ok: false, reason: 'cash', cost: att.totalCost, msg: what + '没办成，钱一分没动，稍后再结。' };
    }
    _mklGateCommit(opts);
  }
  st = _mklEnsure(); c = _mklFindCampaign(st, id);
  c.status = '执行';
  c.actuals = {
    grossMarginGain: att.grossMarginGain, baseline: att.baseline,
    discount: att.discount, cannibalization: att.cannibalization,
    fulfillment: att.fulfillment, media: att.media, newCustomers: att.newCustomers,
  };
  c.attribution = att;
  c.status = '结算'; c.settledDay = today;
  var refund = c.budget - att.totalCost;
  var text = '「' + c.name + '」结算完了：真实花费 ' + _mklMoney(att.totalCost)
    + '（让利 ' + _mklMoney(att.discount) + '、履约 ' + _mklMoney(att.fulfillment)
    + '、投放 ' + _mklMoney(att.media) + '）'
    + (refund > 0 ? '，没花完的预算 ' + _mklMoney(refund) + ' 退回' + _mklChannels[c.channel] + '桶' : '')
    + '。扣掉自然消费 ' + _mklMoney(att.baseline) + ' 后，' + att.verdict + '，等复盘定性。';
  _mklLog(st, today, text);
  return { ok: true, campaign: c, attribution: att, refund: refund, msg: '✔ ' + text };
}
function mktLedgerReviewCampaign(id, opts) {
  opts = _mklOpts(opts);
  var st = _mklPeek();
  var c = _mklFindCampaign(st, id);
  if (!c) return { ok: false, reason: 'none', msg: '没找着这场活动，先看活动名单再定。' };
  if (c.status !== '结算') {
    return { ok: false, reason: 'status', msg: '「' + c.name + '」眼下在' + c.status + '这一步，结算完了才能复盘，一分没动。' };
  }
  st = _mklEnsure(); c = _mklFindCampaign(st, id);
  var att = c.attribution || mktLedgerAttribution(c.actuals);
  c.attribution = att;
  c.status = '复盘'; c.reviewedDay = _mklDay();
  if (opts.note) c.note = String(opts.note).slice(0, 200);
  var roiTxt = att.roi == null ? '没花钱，回报率不算'
    : '回报率 ' + _mklRound(att.roi * 100, 1) + '%';
  var text = '「' + c.name + '」复盘定性：活动期多出毛利 ' + _mklMoney(att.grossMarginGain)
    + '，扣自然消费 ' + _mklMoney(att.baseline) + '、让利 ' + _mklMoney(att.discount)
    + '（其中本就会来的客人享掉 ' + _mklMoney(att.cannibalization) + '）、履约 '
    + _mklMoney(att.fulfillment) + '、投放 ' + _mklMoney(att.media) + '，'
    + att.verdict + '，' + roiTxt
    + (att.cac != null ? '，拉来一位新客花 ' + _mklMoney(att.cac) : '')
    + '。' + (c.note ? '记下：' + c.note : '下次同类活动照这个数定预算。');
  _mklLog(st, _mklDay(), text);
  return { ok: true, campaign: c, attribution: att, msg: '✔ ' + text };
}

/* ---------- 来客增量单一出口：只认一场，差额补齐 ---------- */
function _mklClampBonus(v) {
  var n = +v;
  if (!isFinite(n)) return 0;
  return Math.max(0, Math.min(0.35, n));
}
function _mklExistingClaims(storeId, day) {
  var claims = [];
  try {
    if (typeof groupbuyTrafficBonus === 'function') {
      var gb = _mklClampBonus(groupbuyTrafficBonus(day));
      if (gb > 0) claims.push({ source: '团购', bonus: gb });
    }
  } catch (e) {}
  try {
    if (typeof expiryOpsTrafficBonus === 'function' && !_mklBadId(storeId)) {
      var exo = _mklClampBonus(expiryOpsTrafficBonus(storeId, day));
      if (exo > 0) claims.push({ source: '临期特价', bonus: exo });
    }
  } catch (e) {}
  return claims;
}
/* 优惠券那一笔认领（v3.34）：券本身至多多招 1.2 个百分点，
 * 排在活动之后认同一批客人。优惠券不在场时恒为零，活动账
 * 行为逐位不变。 */
function _mklCouponClaim(storeId, day) {
  try {
    if (typeof couponTrafficClaim === 'function') {
      var cpn = +couponTrafficClaim(storeId, day);
      if (isFinite(cpn) && cpn > 0) {
        return { source: '优惠券', bonus: _mklRound(Math.min(0.012, cpn), 4) };
      }
    }
  } catch (e) {}
  return null;
}
/* 会员那一笔认领（v3.36）：会员日/沉睡召回至多多招 1.5 个
 * 百分点，归属排在联名、团购之后认同一批客人。会员深化
 * 不在场时恒为零，活动账行为逐位不变。 */
function _mklMemberDeepClaim(storeId, day) {
  try {
    if (typeof memberDeep336TrafficClaim === 'function') {
      var md = +memberDeep336TrafficClaim(storeId, day);
      if (isFinite(md) && md > 0) {
        return { source: '会员', bonus: _mklRound(Math.min(0.015, md), 4) };
      }
    }
  } catch (e) {}
  return null;
}
/* 眼下这家店认下的活动（只读）：执行中、日子对上、店在名单里
 * 的活动按归属先后认一场，其余不重复算来客。 */
function mktLedgerWinnerOf(storeOrId, day) {
  var st = _mklPeek();
  if (!st) return null;
  var storeId = (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId;
  var d = (day == null) ? _mklDay() : Math.round(_mklNum(day, 0, 100000, _mklDay()));
  var winner = null;
  st.campaigns.forEach(function (c) {
    if (c.status !== '排期' && c.status !== '执行') return;
    if (d < c.startDay || d > c.endDay || !(c.traffic > 0)) return;
    if (c.storeIds.length && (_mklBadId(storeId) || c.storeIds.indexOf(String(storeId)) < 0)) return;
    if (!winner || _mklRankOf(c.claim) < _mklRankOf(winner.claim)
      || (_mklRankOf(c.claim) === _mklRankOf(winner.claim) && c.traffic > winner.traffic)) {
      winner = c;
    }
  });
  return winner;
}
/* 来客增量只经这一处进既有来客账，与促销/联名/团购共用总封顶。
 * 团购、临期特价已经在招的客不重复算：认下的活动（或排在活
 * 动之后的优惠券）与它们比归属先后，只补差额，认下的招客更
 * 少时把多算的那截扣回来（返回值可为负）。活动在办时同一批
 * 客人认活动，券不另加一截；没办活动、没发券恒为零。 */
function mktLedgerTrafficBonus(storeOrId, day) {
  var d = (day == null) ? _mklDay() : Math.round(_mklNum(day, 0, 100000, _mklDay()));
  var winner = mktLedgerWinnerOf(storeOrId, d);
  var storeId = (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId;
  var coupon = _mklCouponClaim(storeId, d);
  var member = _mklMemberDeepClaim(storeId, d);
  var rivalDrag = (typeof rivalSent338TrafficClaim === 'function') ? rivalSent338TrafficClaim(storeId, d) : 0;
  if (!winner && !coupon && !member) return rivalDrag;
  var existing = _mklExistingClaims(storeId, d);
  var existingSum = existing.reduce(function (s, x) { return s + x.bonus; }, 0);
  var claims = existing.slice();
  if (winner) claims.unshift({ source: winner.claim, bonus: winner.traffic });
  if (coupon) claims.push(coupon);
  if (member) claims.push(member);
  var resolved = mktLedgerResolveClaims(claims);
  var base = _mklRound(Math.max(-0.35, Math.min(0.12, resolved.total - existingSum)), 4);
  /* v3.43 市场研究结论先并招客更准那一截，再并对手拖累，同一批客人只算一遍。 */
  var withExpect = (typeof mktExpect343MergeBonus === 'function') ? mktExpect343MergeBonus(base, storeId, d) : base;
  /* v3.44 品牌焕新/口碑维护再并一截，合算守既有总封顶，同一批客人只算一遍。 */
  var withBrand = (typeof brand344MergeBonus === 'function') ? brand344MergeBonus(withExpect, storeId, d) : withExpect;
  return (typeof rivalSent338MergeBonus === 'function') ? rivalSent338MergeBonus(withBrand, storeId, d) : withBrand;
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function mktLedgerView() {
  var today = _mklDay();
  var st = _mklPeek();
  var acc = _mklAccounts(st);
  var campaigns = st ? st.campaigns.slice().reverse() : [];
  var requests = st ? st.requests.slice().reverse() : [];
  var byStatus = {};
  campaigns.forEach(function (c) { byStatus[c.status] = (byStatus[c.status] || 0) + 1; });
  var reviewed = campaigns.filter(function (c) { return c.status === '复盘' && c.attribution; });
  return {
    today: today, dateTxt: _mklDate(today), engaged: !!st,
    pool: acc.pool, poolFree: acc.poolFree, bucketSum: acc.bucketSum,
    channels: Object.keys(_mklChannels).map(function (k) { return acc.channels[k]; }),
    campaigns: campaigns, requests: requests, byStatus: byStatus,
    running: campaigns.filter(function (c) {
      return (c.status === '排期' || c.status === '执行') && today >= c.startDay && today <= c.endDay;
    }),
    pendingRequests: requests.filter(function (r) { return r.status === '待审批'; }),
    reviewedCount: reviewed.length,
    incrementalTotal: reviewed.reduce(function (s, c) { return s + c.attribution.incremental; }, 0),
    log: st ? st.log.slice(0, 6) : [],
  };
}
function mktLedgerKpis() {
  var v = mktLedgerView();
  var reserved = v.channels.reduce(function (s, c) { return s + c.reserved; }, 0);
  var spent = v.channels.reduce(function (s, c) { return s + c.spent; }, 0);
  return [
    ['集团营销总池', v.pool ? _mklMoney(v.pool) : '还没定',
      v.pool ? '池里没分 ' + _mklMoney(v.poolFree) : '先定总池再分渠道桶'],
    ['预算占用与已花', '占用 ' + _mklMoney(reserved), '已结算花费 ' + _mklMoney(spent)],
    ['眼下在办的活动', v.running.length ? v.running.length + ' 场' : '没有',
      v.pendingRequests.length ? '门店申请待审批 ' + v.pendingRequests.length + ' 笔' : '门店申请都处理完了'],
    ['复盘定性的活动', v.reviewedCount ? v.reviewedCount + ' 场' : '还没有',
      v.reviewedCount ? '增量合计 ' + _mklMoney(v.incrementalTotal) : '结算复盘后摆在这里'],
  ];
}
function mktLedgerEffect() {
  var v = mktLedgerView();
  return { engaged: v.engaged, pool: v.pool, running: v.running.length,
    pendingRequests: v.pendingRequests.length,
    reviewed: v.reviewedCount, incrementalTotal: v.incrementalTotal };
}

/* ---------- 界面卡 ---------- */
function _mklCampaignRow(c, today) {
  var when = _mklDate(c.startDay) + '至' + _mklDate(c.endDay);
  var att = c.attribution;
  var detail = c.type + ' · ' + _mklChannels[c.channel] + ' · 预算 ' + _mklMoney(c.budget)
    + ' · ' + when + (c.storeIds.length ? ' · ' + c.storeIds.length + ' 家店' : ' · 全部门店');
  if (att && (c.status === '结算' || c.status === '复盘')) {
    detail += '<br>真实花费 ' + _mklMoney(att.totalCost) + ' · ' + _mklEsc(att.verdict)
      + (att.roi == null ? '' : ' · 回报率 ' + _mklRound(att.roi * 100, 1) + '%');
  }
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888);';
  var btn = '';
  if (c.status === '立项') {
    btn = '<button class="actBtn" data-mkl-approve="' + _mklEsc(c.id) + '" style="' + btnStyle + '">审批占预算 · ' + _mklMoney(c.budget) + '</button>';
  } else if (c.status === '审批') {
    btn = '<button class="actBtn" data-mkl-schedule="' + _mklEsc(c.id) + '" style="' + btnStyle + '">排期开办 · 共 ' + c.days + ' 天</button>';
  } else if (c.status === '结算') {
    btn = '<button class="actBtn" data-mkl-review="' + _mklEsc(c.id) + '" style="' + btnStyle + '">复盘定性</button>';
  }
  return '<div style="padding:8px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
    + '<b>' + _mklEsc(c.name) + '</b> <span class="pill">' + _mklEsc(c.status) + '</span>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">' + detail + '</div>'
    + (btn ? '<div>' + btn + '</div>' : '') + '</div>';
}
/* 营销活动账卡：总池与渠道桶、每场活动走到哪一步摆在眼前。
 * 打开时先补日界推进；没动过这摊事时只看不落键。 */
function mktLedgerCardHTML() {
  mktLedgerTick();
  var v = mktLedgerView();
  var msg = _mklMsg;
  _mklMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + val + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var kpis = mktLedgerKpis().map(function (r) { return kpi(r[0], _mklEsc(r[1]), _mklEsc(r[2])); }).join('');
  var buckets = v.channels.map(function (ch) {
    var used = ch.reserved + ch.spent + ch.grantHeld;
    var pct = ch.budget > 0 ? Math.max(0, Math.min(100, Math.round(used / ch.budget * 100))) : 0;
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap">'
      + '<span style="font-size:12.5px;font-weight:800">' + _mklEsc(ch.name) + '桶</span>'
      + '<span style="font-size:11.5px;font-weight:700;color:var(--mut)">预算 ' + _mklMoney(ch.budget)
      + ' · 还能用 ' + _mklMoney(Math.max(0, ch.free)) + '</span></div>'
      + '<div role="img" aria-label="' + _mklEsc(ch.name) + '桶已用 ' + pct + '%" '
      + 'style="height:10px;border-radius:5px;background:var(--line,rgba(128,128,128,.25));margin:5px 0;overflow:hidden">'
      + '<div style="height:100%;width:' + pct + '%;background:var(--acc,#2e7d5b)"></div></div>'
      + '<div style="font-size:11.5px;font-weight:700;line-height:1.7">活动占用 ' + _mklMoney(ch.reserved)
      + ' · 已结算花费 ' + _mklMoney(ch.spent) + ' · 门店额度圈住 ' + _mklMoney(ch.grantHeld) + '</div></div>';
  }).join('');
  var rows = v.campaigns.slice(0, 12).map(function (c) { return _mklCampaignRow(c, v.today); }).join('');
  var reqRows = v.pendingRequests.map(function (r) {
    return '<div style="font-size:11.5px;font-weight:700;line-height:1.7">'
      + _mklEsc(r.storeName) + '向' + _mklEsc(_mklChannels[r.channel]) + '桶申请 '
      + _mklMoney(r.amount) + (r.reason ? '（' + _mklEsc(r.reason) + '）' : '') + '，等审批。</div>';
  }).join('');
  return '<div class="miniCard glass" id="mktLedgerCard" style="margin-bottom:12px"><h4>营销活动账</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">每一场活动都记在同一本账上：立项、审批占预算、排期、执行、结算、复盘，一步不少。集团总池分到渠道桶，门店办本地活动先申请额度；同一批客人只认一场活动，复盘时扣掉本来就会来的客人那截，再算这场到底挣没挣。</div>'
    + '<div class="toolRow"><span class="cnt mklMsg">' + _mklEsc(msg) + '</span></div>'
    + '<div style="margin:8px 0"><button class="actBtn" data-mkl-act="pool" style="min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px">定集团总池 ¥300,000</button>'
    + '<button class="actBtn" data-mkl-act="bucket" style="min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px">线下门店桶 ¥120,000</button>'
    + '<button class="actBtn" data-mkl-act="create" style="min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px">立项周末促销 · 预算 ¥20,000 · 办 7 天</button></div>'
    + buckets + reqRows
    + (rows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">还没办过活动。先定集团总池、分好渠道桶，再立项第一场活动。</div>')
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) { return _mklEsc(_mklDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _mklConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function mktLedgerBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _mklMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-mkl-approve]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-mkl-approve');
      if (!_mklConfirm('审批这场活动并占住预算，确认吗？')) return;
      var r = mktLedgerApproveCampaign(id);
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mkl-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.getAttribute('data-mkl-act');
      var r = null;
      if (act === 'pool') r = mktLedgerSetPool(300000);
      else if (act === 'bucket') r = mktLedgerAllocateChannel('offline', 120000);
      else if (act === 'create') r = mktLedgerCreateCampaign({ name: '周末促销', type: '促销', channel: 'offline', budget: 20000, days: 7 });
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mkl-schedule]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = mktLedgerScheduleCampaign(b.getAttribute('data-mkl-schedule'), { startDay: _mklDay() });
      if (r && r.ok) mktLedgerTick();
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mkl-review]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = mktLedgerReviewCampaign(b.getAttribute('data-mkl-review'));
      done(r && r.msg);
    });
  });
}
/* 品牌营销中心页挂载：把营销活动账卡摆到眼前，按钮点完重画。 */
function mktLedgerMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="mktLedgerBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#mktLedgerBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = mktLedgerCardHTML();
    mktLedgerBind(box, draw);
  };
  draw();
}
