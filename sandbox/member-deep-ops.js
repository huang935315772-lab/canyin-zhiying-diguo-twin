/* ================= 会员经营深化（sandbox/member-deep-ops.js）v3.36 =================
 * 会员账上的人分四等：注册会员人数最多、客单最低，银卡、金卡、
 * 黑金一级比一级少、也一级比一级认店。卡里还压着储值余额与没
 * 用掉的积分，另有一批九十天没来、已经沉睡的会员——这三样都
 * 只读既有会员账（GAME.state.member 的等级人数、储值余额、积分
 * 台账与沉睡批次）摆到台面上；账还没记到、读不到的那一格明说
 * 暂缺，绝不拿种子数或估算数冒充。本卡只读不唤起会员账：只看
 * 不落键，没办过事开局零变化。
 * 老板亲手办两件事，办之前先把预计多回来多少人、让利多少、
 * 真扣多少摆清楚，确认了才扣钱：
 *   · 会员日一期：定办几天、多打几折。备货宣传钱真扣；多回来
 *     的人按活跃会员（在册减沉睡与太久没来的人）与等级脾气估，
 *     等级越高越认店；本来就会来的会员照常走门店的账，这里只
 *     算多回来的那截。每月固定会员日已经开着时不再另办一期，
 *     免得同一批会员一个月被招呼两回。两期会员日至少歇三十天。
 *   · 沉睡召回一期：定预算、招呼法子（短信提醒/电话邀约/店长
 *     亲邀）与回店窗口。招呼钱加按预计回来的人预提的回店券钱
 *     一并真扣，不超预算；找的人不超过沉睡池、也不超过四千人
 *     （客服与店员能认真招呼的量级），睡得越久越难请回来，招
 *     呼越贵回来的人越多、账却越难看。会员运营那边正有一期认
 *     真请老会员没结账时不再另办，同一批沉睡会员不找两遍。两
 *     期召回至少歇二十一天。
 * 来客增量只经营销活动账一处出口：本模块只交一笔「会员」认领
 * （memberDeep336TrafficClaim，至多多招 1.5 个百分点），活动账
 * 拿它与活动、团购、临期特价、优惠券认同一批客人，只补差额，
 * 与那几处不双计；没办、办完到期、店关着门一律恒零。这里不另
 * 加一截来客、不另记一笔营收——多回来的人消费走门店结算，复
 * 盘只拿预计增量算账：扣食材后的增量毛利，减让利（会员日多
 * 打的折／召回的回店券）、减真扣的办的钱、减新增履约，剩下
 * 的除以总花费是回报率，亏了明说亏在哪。客单与回来比例按会
 * 员账既有口径（等级客单、召回响应）估，卡面明说是估的。
 * 状态挂 GAME.state.cross.memberdeep336（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看不落键，第一次办成才落键；旧档没有
 * 这一格照常打开。拒绝时一分不动、不落键，大额过大事门。文案
 * 只写游戏世界里的事，日期一律年月日。
 * 集成（集成组）接线点：
 *   - 本文件排在 marketing-ledger-ops.js 与 coupon-ops.js 之后
 *     拼入（拼版脚本加一截，勿手拼）。
 *   - 活动账差额合并（marketing-ledger-ops.js）：仿优惠券那笔
 *     加 _mklMemberDeepClaim(storeId, day)：读
 *     memberDeep336TrafficClaim，钳到 0.015，source 记「会员」
 *     （归属先后表里已有「会员」排第三：联名、团购在前，其它
 *     活动、优惠券、临期特价在后，同级认招客多的那项，会员活
 *     动在办时本认领自动认零）；mktLedgerTrafficBonus 的早退条
 *     件与 claims 拼装各加这一笔，差额算法与封顶一字不改。本
 *     函数不在场时活动账行为逐位不变。
 *   - 界面：品牌营销中心页（marketing/abtest.js 的 abCenterHTML
 *     在 couponCardHTML 之后加 memberDeep336CardHTML()，
 *     abBindCenter 里加 memberDeep336Bind(el, rerender)）；也可
 *     挂 memberDeep336Mount(el) 一行。
 *   - 日界调 memberDeep336Tick(day) 一行（到期提醒复盘，不调也
 *     不丢账，打开卡片会补，重复调不重复记）；读档后调
 *     memberDeep336Restore(存档里的 cross.memberdeep336，旧档传
 *     undefined)，save.js 仿 couponRestore 那一行加一行，函数
 *     不在场时走 _saveForceSubkey 兜底。另建议把
 *     'memberdeep336' 添进 customer/cust2.js 的
 *     _CUST2_RESID_CROSS_KEYS，免得同日办完来客读数还用旧指纹。 */
var _md336Params = {
  trafficCap: 0.015,        /* 会员这一笔来客增量至多多 1.5 个百分点 */
  marginAfterFood: 0.68,    /* 增量消费扣食材（三成二）后剩的毛利份量 */
  fulfillPerOrder: 3,       /* 多回来一单多花的履约钱（元，复盘估） */
  campaignCap: 40, logCap: 40,
  memberDay: {
    daysMin: 1, daysMax: 7, cooldownDays: 30,
    prepBase: 6000, prepPerStore: 300, prepCap: 12000, /* 备货宣传，同每月会员日口径 */
    discounts: [0, 0.05, 0.10],
    /* 活跃会员里当天多回来的份量与回店客单，同会员账既有口径 */
    rate: { normal: 0.0015, silver: 0.0022, gold: 0.003, black: 0.004 },
  },
  recall: {
    daysMin: 7, daysMax: 21, cooldownDays: 21,
    budgetMin: 1000, budgetMax: 100000, targetedCap: 4000, minPool: 100,
    /* 回来比例、回店券、客单同会员账沉睡召回口径；招呼法子同认真请老会员 */
    baseRate: { normal: 0.05, silver: 0.07, gold: 0.09, black: 0.12 },
    couponEach: { normal: 10, silver: 15, gold: 25, black: 40 },
    channels: {
      sms:  { name: '短信提醒', touchEach: 0.8, rateMult: 0.85 },
      call: { name: '电话邀约', touchEach: 2.5, rateMult: 1.25 },
      host: { name: '店长亲邀', touchEach: 5, rateMult: 1.6 },
    },
  },
  ticket: { normal: 42, silver: 55, gold: 68, black: 85 },
};
var _md336Tiers = ['normal', 'silver', 'gold', 'black'];
var _md336TierNames = { normal: '注册会员', silver: '银卡会员', gold: '金卡会员', black: '黑金会员' };
var _md336Kinds = {
  memberday: { name: '会员日' },
  recall: { name: '沉睡召回' },
};
var _md336Msg = '';
function _md336Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _md336Round(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _md336Has(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function _md336BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _md336IsObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
/* 账上读到的数：是有限非负数才认，读不到返回 null（暂缺，不编）；
 * 认下的数钳到量级上限，天文坏账不毒报价与卡面。 */
function _md336ReadNum(v, cap) {
  var n = +v;
  if (v == null || !isFinite(n) || n < 0) return null;
  return Math.min(n, cap == null ? 1000000000000 : cap);
}
function _md336Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _md336Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _md336Money(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _md336People(n) { return Math.round(n || 0).toLocaleString('zh-CN') + ' 人'; }
function _md336Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _md336Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _md336Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _md336Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_md336BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _md336Open(s) {
  /* 白名单：只有营业中算开门（缺失状态按旧档兼容）。 */
  return !!s && (!s.status || s.status === '营业中');
}
function _md336KindId(v) {
  if (_md336Has(_md336Kinds, v)) return v;
  if (v === '会员日') return 'memberday';
  if (v === '沉睡召回' || v === '召回') return 'recall';
  return null;
}

/* ---------- 既有会员账（只读原始台账，不唤起、不清洗、不落键） ---------- */
/* 等级/储值/积分/沉睡都从 GAME.state.member 现读；会员账还没记
 * 到时退一步读顾客账里的会员总数与储值，其余格子明说暂缺。 */
function _md336MemberBook() {
  var book = {
    source: null, total: null, storedBalance: null,
    pointsOutstanding: null, pointsLiability: null, concessionMonth: null,
    tiers: _md336Tiers.map(function (t) {
      return { id: t, name: _md336TierNames[t], count: null, share: null,
        sleep: null, lost: null, active: null };
    }),
    tierTotal: null, sleepTotal: null, lostTotal: null, activeTotal: null,
    avgSleepDays: null, monthlyMemberDay: null, openWinback: null,
    missing: [],
  };
  var st = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && _md336IsObj(GAME.state.member)) {
      st = GAME.state.member;
    }
  } catch (e) { st = null; }
  if (!st) {
    var cm = null;
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.state && _md336IsObj(GAME.state.customers)
          && _md336IsObj(GAME.state.customers.members)) cm = GAME.state.customers.members;
    } catch (e) { cm = null; }
    if (cm) {
      book.source = 'customers';
      book.total = _md336ReadNum(cm.total, 50000000);
      book.storedBalance = _md336ReadNum(cm.stored, 100000000000);
    }
    book.missing = ['等级人数', '积分', '沉睡会员'];
    if (book.total == null) book.missing.unshift('会员总数');
    if (book.storedBalance == null) book.missing.push('储值余额');
    return book;
  }
  book.source = 'member';
  book.total = _md336ReadNum(st.total, 50000000);
  if (_md336IsObj(st.stored)) book.storedBalance = _md336ReadNum(st.stored.balance, 100000000000);
  if (_md336IsObj(st.points)) {
    var issued = _md336ReadNum(st.points.issued);
    var redeemed = _md336ReadNum(st.points.redeemed);
    var expired = _md336ReadNum(st.points.expired);
    if (issued != null && redeemed != null && expired != null) {
      book.pointsOutstanding = Math.max(0, Math.round(issued - redeemed - expired));
    }
    book.pointsLiability = _md336ReadNum(st.points.liabilityYuan, 100000000000);
  }
  if (_md336IsObj(st.concession)) book.concessionMonth = _md336ReadNum(st.concession.monthYuan, 10000000000);
  var byTier = _md336IsObj(st.byTier) ? st.byTier : null;
  var tierSum = 0, tierKnown = 0;
  book.tiers.forEach(function (row) {
    row.count = byTier ? _md336ReadNum(byTier[row.id], 50000000) : null;
    if (row.count != null) { row.count = Math.round(row.count); tierSum += row.count; tierKnown++; }
  });
  if (tierKnown === _md336Tiers.length) {
    book.tierTotal = tierSum;
    book.tiers.forEach(function (row) {
      row.share = tierSum > 0 ? _md336Round(row.count / tierSum, 4) : 0;
    });
  }
  if (Array.isArray(st.sleep)) {
    var sleepSum = 0, lostSum = 0, weightedDays = 0, daysWeight = 0;
    book.tiers.forEach(function (row) { row.sleep = 0; row.lost = 0; });
    st.sleep.slice(0, 1000).forEach(function (b) {
      if (!_md336IsObj(b) || !_md336Has(_md336TierNames, b.tier)) return;
      var row = null;
      book.tiers.forEach(function (r) { if (r.id === b.tier) row = r; });
      var count = _md336ReadNum(b.count, 50000000);
      var lost = _md336ReadNum(b.lost, 50000000);
      if (count != null) {
        row.sleep += Math.round(count); sleepSum += Math.round(count);
        var sd = _md336ReadNum(b.sleepDays, 3650);
        if (sd != null && count > 0) { weightedDays += sd * count; daysWeight += count; }
      }
      if (lost != null) { row.lost += Math.round(lost); lostSum += Math.round(lost); }
    });
    book.tiers.forEach(function (row) {
      row.sleep = Math.min(row.sleep, 50000000);
      row.lost = Math.min(row.lost, 50000000);
    });
    book.sleepTotal = Math.min(sleepSum, 50000000);
    book.lostTotal = Math.min(lostSum, 50000000);
    book.avgSleepDays = daysWeight > 0 ? Math.round(weightedDays / daysWeight) : null;
  }
  if (book.tierTotal != null && book.sleepTotal != null) {
    var activeSum = 0;
    book.tiers.forEach(function (row) {
      row.active = Math.max(0, row.count - (row.sleep || 0) - (row.lost || 0));
      activeSum += row.active;
    });
    book.activeTotal = activeSum;
  }
  if (_md336IsObj(st.deep)) {
    if (_md336IsObj(st.deep.memberDay)) {
      book.monthlyMemberDay = {
        enabled: !!st.deep.memberDay.enabled,
        dayOfMonth: _md336ReadNum(st.deep.memberDay.dayOfMonth, 31),
      };
    }
    if (_md336IsObj(st.deep.winback) && Array.isArray(st.deep.winback.campaigns)) {
      book.openWinback = st.deep.winback.campaigns.filter(function (c) {
        return _md336IsObj(c) && c.state === 'open';
      }).length;
    }
  }
  if (book.total == null) book.missing.push('会员总数');
  if (book.tierTotal == null) book.missing.push('等级人数');
  if (book.storedBalance == null) book.missing.push('储值余额');
  if (book.pointsOutstanding == null && book.pointsLiability == null) book.missing.push('积分');
  if (book.sleepTotal == null) book.missing.push('沉睡会员');
  return book;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _md336HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.memberdeep336 && typeof GAME.state.cross.memberdeep336 === 'object' && !Array.isArray(GAME.state.cross.memberdeep336)); } catch (e) { return false; }
}
function _md336Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, campaigns: [],
    stats: { runs: 0, spent: 0, people: 0 }, log: [] };
}
function _md336CleanCampaign(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || _md336BadId(raw.id)) return null;
  var kind = _md336KindId(raw.kind);
  if (!kind) return null;
  var p = kind === 'memberday' ? _md336Params.memberDay : _md336Params.recall;
  var startDay = Math.round(_md336Num(raw.startDay, 0, 100000, today));
  if (startDay > today) return null; /* 还没办的那一期不认 */
  var days = Math.round(_md336Num(raw.days, p.daysMin, p.daysMax, p.daysMin));
  var discount = 0, budget = 0, channel = null;
  if (kind === 'memberday') {
    discount = +raw.discount;
    if (_md336Params.memberDay.discounts.indexOf(discount) < 0) return null;
  } else {
    budget = Math.round(_md336Num(raw.budget, _md336Params.recall.budgetMin, _md336Params.recall.budgetMax, 0));
    if (!(budget > 0) || !_md336Has(_md336Params.recall.channels, raw.channel)) return null;
    channel = raw.channel;
  }
  var targeted = kind === 'recall'
    ? Math.round(_md336Num(raw.targeted, 0, _md336Params.recall.targetedCap, 0)) : 0;
  var people = Math.round(_md336Num(raw.people, 0, 500000, 0));
  /* 召回回来的人不超过找过的人、也不超过回来比例的上限；
   * 没找过人却回来几十万的坏档收回零。 */
  if (kind === 'recall') people = Math.min(people, Math.ceil(targeted * 0.22) + 4);
  /* 真扣的钱与办的事对账：会员日备货宣传至少底费量级、至多
   * 封顶量级；召回真扣不超预算。没花钱的在办记录不给来客
   * 好处（dailyFresh 归零），免得无成本白招客。 */
  var upfront = kind === 'memberday'
    ? Math.round(_md336Num(raw.upfront, 0, 60000, 0))
    : Math.min(budget, Math.round(_md336Num(raw.upfront, 0, _md336Params.recall.budgetMax, 0)));
  var paid = kind === 'memberday' ? upfront >= _md336Params.memberDay.prepBase : upfront > 0;
  var gross = Math.min(Math.round(_md336Num(raw.gross, 0, 50000000, 0)), people * 85);
  var couponCost = kind === 'recall'
    ? Math.min(Math.round(_md336Num(raw.couponCost, 0, 5000000, 0)), people * 40) : 0;
  var concession = kind === 'memberday'
    ? Math.min(Math.round(_md336Num(raw.concession, 0, 5000000, 0)),
        Math.round(gross * discount) + 1)
    : couponCost;
  /* 每日多回来的人按总人数与天数重算封顶，不认坏档自报的
   * 天文 dailyFresh；会员日按逐日衰减的份量摊。 */
  var dayFactor = days;
  if (kind === 'memberday') {
    dayFactor = 0;
    for (var di = 0; di < days; di++) dayFactor += Math.pow(0.75, di);
  }
  var dailyCap = dayFactor > 0 ? people / dayFactor + 1 : 0;
  return {
    id: String(raw.id).slice(0, 40), kind: kind, days: days,
    startDay: startDay, endDay: startDay + days - 1,
    discount: discount, budget: budget, channel: channel,
    targeted: targeted,
    people: people, gross: gross,
    grossGain: Math.min(
      Math.round(_md336Num(raw.grossGain, 0, 50000000, Math.round(gross * _md336Params.marginAfterFood))),
      Math.round(gross * _md336Params.marginAfterFood) + 1),
    concession: concession,
    upfront: upfront,
    touch: kind === 'recall'
      ? Math.min(Math.round(_md336Num(raw.touch, 0, 5000000, 0)), targeted * 5) : 0,
    couponCost: couponCost,
    fulfill: people * _md336Params.fulfillPerOrder,
    dailyFresh: paid
      ? _md336Round(Math.min(_md336Num(raw.dailyFresh, 0, 100000, dailyCap), dailyCap), 2) : 0,
    expiredNotified: raw.expiredNotified ? 1 : 0,
  };
}
function _md336Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _md336Day();
  st.v = 1;
  st.seq = Math.round(_md336Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_md336Num(st.engagedDay, 0, 100000, 0)));
  var seen = Object.create(null);
  st.campaigns = (Array.isArray(st.campaigns) ? st.campaigns : []).slice(0, 400)
    .map(function (raw) {
      var c = _md336CleanCampaign(raw, today);
      if (!c || seen[c.id]) return null;
      seen[c.id] = true;
      return c;
    }).filter(Boolean);
  /* 记满时先腾早已办完的，在办的绝不顶掉 */
  while (st.campaigns.length > _md336Params.campaignCap) {
    var idx = -1;
    for (var i = 0; i < st.campaigns.length; i++) {
      if (st.campaigns[i].endDay < today) { idx = i; break; }
    }
    if (idx < 0) break;
    st.campaigns.splice(idx, 1);
  }
  st.campaigns.forEach(function (c) {
    var m = /^md336-(\d+)$/.exec(c.id);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var stats = _md336IsObj(st.stats) ? st.stats : {};
  st.stats = {
    runs: Math.round(_md336Num(stats.runs, 0, 100000, 0)),
    spent: Math.round(_md336Num(stats.spent, 0, 100000000, 0)),
    people: Math.round(_md336Num(stats.people, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _md336Params.logCap).map(function (x) {
      return { day: Math.round(_md336Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'campaigns', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _md336Peek() {
  if (!_md336HasState()) return null;
  try { return _md336Clean(GAME.state.cross.memberdeep336); } catch (e) { return null; }
}
function _md336Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_md336HasState()) GAME.state.cross.memberdeep336 = _md336Blank(_md336Day());
  return _md336Clean(GAME.state.cross.memberdeep336);
}
/* 读档后以存档为准：传存档里的 memberdeep336，旧档传 undefined 删掉残留。 */
function memberDeep336Restore(saved) {
  if (arguments.length === 0) return _md336Peek();
  _md336Msg = ''; /* 读档不串档：上一局卡上话不带进新局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.memberdeep336 = _md336Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.memberdeep336;
  }
  return _md336Peek();
}
function _md336Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _md336Params.logCap) st.log.length = _md336Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '会员经营', text, '经营'); } catch (e) {}
}
function _md336Active(st, day) {
  return (st ? st.campaigns : []).filter(function (c) {
    return day >= c.startDay && day <= c.endDay;
  });
}
function _md336Find(st, id) {
  if (!st || _md336BadId(id)) return null;
  var found = null;
  st.campaigns.forEach(function (c) { if (c.id === String(id)) found = c; });
  return found;
}

/* ---------- 付钱：现金一处真扣，大额过大事门 ---------- */
function _md336Spend(amount, why, campaignId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'memberdeep336', id: String(campaignId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _md336Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _md336Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _md336GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _md336GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 办之前先算清（纯算）：多回来多少人、让利多少、亏不亏 ---------- */
function _md336ClaimOf(dailyFresh) {
  if (!(dailyFresh > 0)) return 0;
  var claim = _md336Params.trafficCap * (1 - Math.exp(-dailyFresh / 120));
  return _md336Round(Math.min(_md336Params.trafficCap, claim), 4);
}
function _md336EstimateMemberDay(book, days, discount, openStores) {
  var p = _md336Params.memberDay;
  var perk = 1 + discount * 2;
  var dayFactor = 0;
  for (var i = 0; i < days; i++) dayFactor += Math.pow(0.75, i);
  var peoplePerDay = 0, grossPerDay = 0;
  var rows = book.tiers.map(function (row) {
    /* 估算入口再钳：每等活跃会员按一千万封顶演算，天文坏账
     * 也估不出天文人数（预计多回来至多五十万人）。 */
    var perDay = Math.min(row.active || 0, 10000000) * p.rate[row.id] * perk;
    peoplePerDay += perDay;
    grossPerDay += perDay * _md336Params.ticket[row.id];
    return { tier: row.id, tierName: row.name, active: row.active,
      people: Math.round(perDay * dayFactor) };
  });
  var people = Math.round(peoplePerDay * dayFactor);
  var gross = Math.round(grossPerDay * dayFactor);
  var concession = Math.round(gross * discount);
  var prep = Math.round(Math.min(p.prepCap, p.prepBase + p.prepPerStore * openStores)
    * Math.pow(days, 0.75));
  var grossGain = Math.round(gross * _md336Params.marginAfterFood);
  var fulfill = Math.round(people * _md336Params.fulfillPerOrder);
  var totalCost = concession + prep + fulfill;
  var net = grossGain - totalCost;
  return {
    kind: 'memberday', days: days, discount: discount, rows: rows,
    people: people, peoplePerDay: Math.round(peoplePerDay),
    dailyFresh: _md336Round(peoplePerDay, 2),
    gross: gross, grossGain: grossGain, concession: concession,
    upfront: prep, touch: 0, couponCost: 0, fulfill: fulfill,
    totalCost: totalCost, net: net,
    roi: totalCost > 0 ? _md336Round(net / totalCost, 4) : null,
    trafficClaim: _md336ClaimOf(peoplePerDay),
  };
}
function _md336EstimateRecall(book, days, budget, channel) {
  var p = _md336Params.recall;
  var ch = p.channels[channel];
  var pool = book.sleepTotal || 0;
  var sleepFactor = book.avgSleepDays == null ? 1
    : Math.max(0.45, Math.exp(-Math.max(0, book.avgSleepDays - 90) / 240));
  var windowFactor = Math.max(0.7, Math.min(1.15, Math.sqrt(days / 14)));
  var rateOf = function (tier) {
    return Math.min(0.22, p.baseRate[tier] * sleepFactor * ch.rateMult * windowFactor);
  };
  var avgPerCost = 0;
  book.tiers.forEach(function (row) {
    if (pool > 0) avgPerCost += (row.sleep || 0) / pool
      * (ch.touchEach + rateOf(row.id) * p.couponEach[row.id]);
  });
  var targeted = Math.min(p.targetedCap, pool,
    avgPerCost > 0 ? Math.floor(budget / avgPerCost) : 0);
  var build = function (total) {
    var rows = book.tiers.map(function (row) {
      var share = pool > 0 ? (row.sleep || 0) / pool : 0;
      var t = Math.round(total * share);
      var returned = Math.round(t * rateOf(row.id));
      return { tier: row.id, tierName: row.name, sleep: row.sleep,
        targeted: t, returned: returned,
        rate: _md336Round(rateOf(row.id), 4),
        couponCost: returned * p.couponEach[row.id],
        gross: returned * _md336Params.ticket[row.id] };
    });
    var people = rows.reduce(function (s, r) { return s + r.returned; }, 0);
    var gross = rows.reduce(function (s, r) { return s + r.gross; }, 0);
    var couponCost = rows.reduce(function (s, r) { return s + r.couponCost; }, 0);
    var touch = Math.round(total * ch.touchEach);
    return { rows: rows, people: people, gross: gross,
      couponCost: couponCost, touch: touch, upfront: touch + couponCost };
  };
  var built = build(targeted);
  var guard = 0;
  while (built.upfront > budget && targeted > 0 && guard++ < 20) {
    targeted = Math.max(0, Math.floor(targeted * budget / built.upfront) - 1);
    built = build(targeted);
  }
  var grossGain = Math.round(built.gross * _md336Params.marginAfterFood);
  var fulfill = Math.round(built.people * _md336Params.fulfillPerOrder);
  var totalCost = built.upfront + fulfill;
  var net = grossGain - totalCost;
  return {
    kind: 'recall', days: days, budget: budget, channel: channel,
    channelName: ch.name, rows: built.rows, pool: pool,
    avgSleepDays: book.avgSleepDays,
    targeted: targeted, people: built.people,
    rate: targeted > 0 ? _md336Round(built.people / targeted, 4) : 0,
    dailyFresh: _md336Round(days > 0 ? built.people / days : 0, 2),
    gross: built.gross, grossGain: grossGain,
    concession: built.couponCost, couponCost: built.couponCost,
    touch: built.touch, upfront: built.upfront, fulfill: fulfill,
    totalCost: totalCost, net: net,
    roi: totalCost > 0 ? _md336Round(net / totalCost, 4) : null,
    trafficClaim: _md336ClaimOf(days > 0 ? built.people / days : 0),
  };
}
/* 同期已经在招客的几处（只读）：摆出来提醒老板同一批客人只算
 * 一处，活动账认下别处时这一期多招的客会打折。读不到就不摆。 */
function _md336RivalClaims(today) {
  var out = [];
  var open = _md336Stores().filter(_md336Open);
  var storeId = open.length ? open[0].id : null;
  try {
    if (typeof mktLedgerWinnerOf === 'function') {
      var w = mktLedgerWinnerOf(storeId, today);
      if (w) out.push({ source: w.claim || '活动', name: w.name || '在办的活动',
        bonus: _md336Round(+w.traffic || 0, 4) });
    }
  } catch (e) {}
  try {
    if (typeof groupbuyTrafficBonus === 'function') {
      var gb = +groupbuyTrafficBonus(today);
      if (isFinite(gb) && gb > 0) out.push({ source: '团购', name: '团购在招客', bonus: _md336Round(gb, 4) });
    }
  } catch (e) {}
  try {
    if (typeof couponTrafficClaim === 'function') {
      var cpn = +couponTrafficClaim(storeId, today);
      if (isFinite(cpn) && cpn > 0) out.push({ source: '优惠券', name: '优惠券在发', bonus: _md336Round(cpn, 4) });
    }
  } catch (e) {}
  try {
    if (typeof expiryOpsTrafficBonus === 'function' && storeId != null) {
      var exo = +expiryOpsTrafficBonus(storeId, today);
      if (isFinite(exo) && exo > 0) out.push({ source: '临期特价', name: '临期特价在招客', bonus: _md336Round(exo, 4) });
    }
  } catch (e) {}
  return out;
}
function memberDeep336Quote(opts) {
  opts = _md336Opts(opts);
  var today = _md336Day();
  var kind = _md336KindId(opts.kind);
  if (!kind) {
    return { ok: false, reason: 'kind',
      msg: '得说清办哪一件事：会员日，或沉睡召回，一分没动。' };
  }
  var p = kind === 'memberday' ? _md336Params.memberDay : _md336Params.recall;
  var days = opts.days == null ? (kind === 'memberday' ? 3 : 14) : Math.round(+opts.days);
  if (!isFinite(days) || days < p.daysMin || days > p.daysMax) {
    return { ok: false, reason: 'days',
      msg: _md336Kinds[kind].name + '一期办 ' + p.daysMin + ' 到 ' + p.daysMax + ' 天，日子定准了再办，一分没动。' };
  }
  var discount = 0, budget = 0, channel = null;
  if (kind === 'memberday') {
    discount = opts.discount == null ? 0.05 : +opts.discount;
    if (_md336Params.memberDay.discounts.indexOf(discount) < 0) {
      return { ok: false, reason: 'discount',
        msg: '会员日多打折只有不多打、多打九五折、多打九折三档，选准了再办，一分没动。' };
    }
  } else {
    budget = opts.budget == null ? 15000 : Math.round(+opts.budget);
    if (!isFinite(budget) || budget < _md336Params.recall.budgetMin || budget > _md336Params.recall.budgetMax) {
      return { ok: false, reason: 'budget',
        msg: '沉睡召回一期预算得在 ' + _md336Money(_md336Params.recall.budgetMin) + ' 到 '
          + _md336Money(_md336Params.recall.budgetMax) + ' 之间，定准了再办，一分没动。' };
    }
    channel = opts.channel == null ? 'sms' : opts.channel;
    if (!_md336Has(_md336Params.recall.channels, channel)) {
      return { ok: false, reason: 'channel',
        msg: '招呼法子只有短信提醒、电话邀约、店长亲邀三样，选准了再办，一分没动。' };
    }
  }
  var book = _md336MemberBook();
  var openStores = _md336Stores().filter(_md336Open).length;
  var estimate = kind === 'memberday'
    ? _md336EstimateMemberDay(book, days, discount, openStores)
    : _md336EstimateRecall(book, days, budget, channel);
  var st = _md336Peek();
  var can = true, reason = '', why = '';
  var activeSame = _md336Active(st, today).filter(function (c) { return c.kind === kind; })[0];
  var lastSame = null;
  (st ? st.campaigns : []).forEach(function (c) {
    if (c.kind === kind && (!lastSame || c.startDay > lastSame.startDay)) lastSame = c;
  });
  if (kind === 'memberday' && book.activeTotal == null) {
    can = false; reason = 'memberbook';
    why = '会员账上等级人数与沉睡会员暂缺，算不清会员日能多回来多少人；等会员账记细了再办，免得闭着眼睛花钱。';
  } else if (kind === 'recall' && book.sleepTotal == null) {
    can = false; reason = 'memberbook';
    why = '会员账上沉睡会员暂缺，不知道该找谁回来；等会员账记细了再办，免得闭着眼睛花钱。';
  } else if (kind === 'recall' && book.sleepTotal < _md336Params.recall.minPool) {
    can = false; reason = 'pool';
    why = '眼下沉睡会员只有 ' + _md336People(book.sleepTotal) + '，太少了不值得专门办一期召回，等沉下来的人多些再找。';
  } else if (kind === 'memberday' && book.monthlyMemberDay && book.monthlyMemberDay.enabled) {
    can = false; reason = 'monthly';
    why = '每月固定会员日已经开着'
      + (book.monthlyMemberDay.dayOfMonth ? '（每月 ' + Math.round(book.monthlyMemberDay.dayOfMonth) + ' 日）' : '')
      + '，同一批会员一个月招呼两回只会惹人烦；想另办一期，先把每月会员日停一停。';
  } else if (kind === 'recall' && book.openWinback > 0) {
    can = false; reason = 'winback';
    why = '会员运营那边正有一期认真请老会员没结账，同一批沉睡会员不找两遍；等那期结完再办这一期。';
  } else if (activeSame) {
    can = false; reason = 'active';
    why = '这一期' + _md336Kinds[kind].name + '正办着（' + _md336Date(activeSame.startDay)
      + '至' + _md336Date(activeSame.endDay) + '），办完再办下一期。';
  } else if (lastSame && today < lastSame.startDay + lastSame.days + p.cooldownDays) {
    /* 歇期从办完那天起算：办满一期再歇够天数，不从开始日算。 */
    can = false; reason = 'cooldown';
    why = '上一期' + _md336Kinds[kind].name + '是' + _md336Date(lastSame.startDay)
      + '办的，办完至少歇 ' + p.cooldownDays + ' 天，'
      + _md336Date(lastSame.startDay + lastSame.days + p.cooldownDays)
      + '再办下一期，免得会员被招呼烦了。';
  }
  var cash = _md336Cash();
  if (can && cash != null && cash < estimate.upfront) {
    can = false; reason = 'cash';
    why = '账上现金只有 ' + _md336Money(cash) + '，这一期要先真扣 ' + _md336Money(estimate.upfront)
      + '，先把现金腾出来再办。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    kind: kind, kindName: _md336Kinds[kind].name, days: days,
    discount: discount, budget: budget, channel: channel,
    startDay: today, endDay: today + days - 1,
    startTxt: _md336Date(today), endTxt: _md336Date(today + days - 1),
    book: book, estimate: estimate, cost: estimate.upfront,
    rivals: _md336RivalClaims(today),
  };
}
/* 老板亲手办一期：全过了才真扣、才落键；拒绝零副作用。 */
function memberDeep336Run(opts) {
  opts = _md336Opts(opts);
  var q = memberDeep336Quote(opts);
  if (!q.ok) return q;
  var est = q.estimate;
  var what = q.kind === 'memberday'
    ? '办一期会员日（' + q.days + ' 天'
      + (q.discount > 0 ? '、多打' + (q.discount === 0.10 ? '九折' : '九五折') : '、不多打折') + '）'
    : '办一期沉睡召回（' + est.channelName + '找约 ' + est.targeted.toLocaleString('zh-CN') + ' 人）';
  if (!q.can) return { ok: false, reason: q.reason, cost: q.cost, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  if (!_md336Stores().filter(_md336Open).length) {
    return { ok: false, reason: 'store', cost: q.cost,
      msg: '眼下没有营业中的门店，会员回来也没地方坐；把店开起来再办，一分没动。' };
  }
  var blocked = _md336Gate(q.cost, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = q.kind === 'memberday'
    ? '会员日备货与宣传（' + q.startTxt + '至' + q.endTxt + '）'
    : '沉睡召回招呼与回店券预提（' + est.channelName + '，找约 '
      + est.targeted.toLocaleString('zh-CN') + ' 人）';
  if (!_md336Spend(q.cost, why, '')) {
    _md336GateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, quote: q, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _md336GateCommit(opts);
  var st = _md336Ensure();
  st.seq++;
  var campaign = {
    id: 'md336-' + st.seq, kind: q.kind, days: q.days,
    startDay: q.startDay, endDay: q.endDay,
    discount: q.discount, budget: q.budget, channel: q.channel,
    targeted: est.targeted || 0, people: est.people, gross: est.gross,
    grossGain: est.grossGain, concession: est.concession,
    upfront: est.upfront, touch: est.touch || 0,
    couponCost: est.couponCost || 0, fulfill: est.fulfill,
    dailyFresh: est.dailyFresh, expiredNotified: 0,
  };
  st.campaigns.push(campaign);
  st.stats.runs++;
  st.stats.spent += q.cost;
  st.stats.people += est.people;
  var text = q.kind === 'memberday'
    ? '会员日办起来了：' + q.startTxt + '至' + q.endTxt + '共 ' + q.days + ' 天'
      + (q.discount > 0 ? '，会员多打' + (q.discount === 0.10 ? '九折' : '九五折') : '，不多打折')
      + '，备货宣传真扣 ' + _md336Money(q.cost) + '。预计多回来约 '
      + _md336People(est.people) + '、多花约 ' + _md336Money(est.gross)
      + '，让利约 ' + _md336Money(est.concession) + '；本来就会来的会员照常走门店的账，这里只算多回来的。'
    : '沉睡召回办起来了：用' + est.channelName + '找约 ' + est.targeted.toLocaleString('zh-CN')
      + ' 位久没来的会员，' + q.startTxt + '至' + q.endTxt + '回来都算这一期，招呼与回店券预提真扣 '
      + _md336Money(q.cost) + '（预算 ' + _md336Money(q.budget) + ' 内）。预计回来约 '
      + _md336People(est.people) + '、多花约 ' + _md336Money(est.gross) + '。';
  _md336Log(st, q.today, text);
  _md336Msg = '✔ ' + text;
  return { ok: true, campaign: campaign, quote: q, estimate: est, cost: q.cost, msg: '✔ ' + text };
}

/* ---------- 来客增量：只交活动账差额合并，认「会员」那一笔 ---------- */
/* 眼下在办的会员日与召回合起来能多招多少客（只读）：按当日预
 * 计多回来的人饱和合算，至多多 1.5 个百分点；没办、到期、店
 * 关着门一律恒零。活动账拿它与活动/团购/临期特价/优惠券认同
 * 一批客人，只补差额，不在这里另加一截。 */
function memberDeep336TrafficClaim(storeOrId, day) {
  var st = _md336Peek();
  if (!st) return 0;
  var d = (day == null) ? _md336Day() : Math.round(_md336Num(day, 0, 100000, _md336Day()));
  var storeId = (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId;
  if (storeId != null) {
    /* 指定了店就先核真实名单：不存在的店、没营业的店一律零。 */
    if (_md336BadId(storeId)) return 0;
    var store = null;
    _md336Stores().forEach(function (s) { if (String(s.id) === String(storeId)) store = s; });
    if (!store || !_md336Open(store)) return 0;
  }
  var dailyFresh = 0;
  _md336Active(st, d).forEach(function (c) {
    var decay = c.kind === 'memberday' ? Math.pow(0.75, d - c.startDay) : 1;
    dailyFresh += c.dailyFresh * decay;
  });
  return _md336ClaimOf(dailyFresh);
}

/* ---------- 到期复盘：增量扣让利与成本，亏了明说 ---------- */
function _md336ReviewOf(c) {
  /* 会员日让利在备货宣传之外另算；召回的回店券让利已含在真扣的
   * 预提里，只算一遍，免得同一笔让利扣两次。 */
  var totalCost = c.upfront + c.fulfill + (c.kind === 'memberday' ? c.concession : 0);
  var net = c.grossGain - totalCost;
  var name = _md336Kinds[c.kind].name;
  var verdict = net > 0
    ? '这一期' + name + '真挣了 ' + _md336Money(net)
    : net < 0
      ? '这一期' + name + '亏了 ' + _md336Money(-net) + '：'
        + (c.kind === 'memberday'
          ? '多回来的人花的钱扣掉食材只剩 ' + _md336Money(c.grossGain)
            + '，盖不住让利 ' + _md336Money(c.concession) + ' 与备货宣传 ' + _md336Money(c.upfront)
            + '，热闹没换成钱'
          : '回来的人太少，花的钱扣掉食材只剩 ' + _md336Money(c.grossGain)
            + '，盖不住招呼与回店券 ' + _md336Money(c.upfront)
            + '；人是重新热乎起来了，账上这一期是亏的')
      : '这一期' + name + '不赚不亏，钱花了个平手';
  return {
    id: c.id, kind: c.kind, kindName: name, days: c.days,
    startDay: c.startDay, endDay: c.endDay,
    startTxt: _md336Date(c.startDay), endTxt: _md336Date(c.endDay),
    discount: c.discount, budget: c.budget, channel: c.channel,
    channelName: c.channel ? _md336Params.recall.channels[c.channel].name : null,
    targeted: c.targeted, people: c.people, gross: c.gross,
    grossGain: c.grossGain, concession: c.concession,
    upfront: c.upfront, touch: c.touch, couponCost: c.couponCost,
    fulfill: c.fulfill, totalCost: totalCost, net: net,
    roi: totalCost > 0 ? _md336Round(net / totalCost, 4) : null,
    verdict: verdict,
    basisTxt: '多回来的人与客单按会员账平日口径估，增量毛利是多花的钱扣食材三成二后剩下的，是按平日估的数，不是逐单对出来的。',
  };
}
function _md336Progress(c, day) {
  var elapsed = Math.max(0, Math.min(c.days, day - c.startDay + 1));
  var frac;
  if (c.kind === 'memberday') {
    var done = 0, whole = 0, i;
    for (i = 0; i < c.days; i++) whole += Math.pow(0.75, i);
    for (i = 0; i < elapsed; i++) done += Math.pow(0.75, i);
    frac = whole > 0 ? done / whole : 1;
  } else {
    frac = c.days > 0 ? 1 - Math.pow(1 - elapsed / c.days, 1.3) : 1;
  }
  return {
    elapsedDays: elapsed, frac: _md336Round(frac, 4),
    peopleSoFar: Math.round(c.people * frac),
    grossSoFar: Math.round(c.gross * frac),
  };
}
function memberDeep336Review(id) {
  var st = _md336Peek();
  var today = _md336Day();
  if (id != null) {
    var c = _md336Find(st, id);
    if (!c) return { ok: false, reason: 'none', msg: '没找着这一期，先看在办与办完的再复盘。' };
    if (today <= c.endDay) {
      var prog = _md336Progress(c, today);
      return { ok: false, reason: 'running', campaign: c, progress: prog,
        msg: '这一期' + _md336Kinds[c.kind].name + _md336Date(c.endDay)
          + '才办完，眼下预计已多回来约 ' + _md336People(prog.peopleSoFar)
          + '；办完后再复盘定性。' };
    }
    var review = _md336ReviewOf(c);
    return { ok: true, review: review,
      msg: '「' + review.kindName + '」复盘（' + review.startTxt + '至' + review.endTxt
        + '）：多回来约 ' + _md336People(review.people) + '、多花约 ' + _md336Money(review.gross)
        + '，扣食材后增量毛利 ' + _md336Money(review.grossGain)
        + (review.kind === 'memberday'
          ? '，减让利 ' + _md336Money(review.concession) + '、备货宣传 ' + _md336Money(review.upfront)
          : '，减招呼与回店券 ' + _md336Money(review.upfront)
            + '（其中回店券让利 ' + _md336Money(review.concession) + '）')
        + '、新增履约 ' + _md336Money(review.fulfill) + '，' + review.verdict
        + (review.roi == null ? '' : '，回报率 ' + _md336Round(review.roi * 100, 1) + '%') + '。' };
  }
  var reviews = (st ? st.campaigns : []).filter(function (x) { return today > x.endDay; })
    .map(_md336ReviewOf);
  var netTotal = reviews.reduce(function (s, r) { return s + r.net; }, 0);
  return {
    ok: true, reviews: reviews, netTotal: netTotal,
    msg: reviews.length
      ? '办完的共 ' + reviews.length + ' 期，增量收益合计 '
        + (netTotal >= 0 ? '挣了 ' : '亏了 ') + _md336Money(Math.abs(netTotal)) + '。'
      : '还没有办完的期，等一期办完再复盘。',
  };
}
/* 日界/懒推进：到期提醒复盘一次，重复调不重复记；没办过直接
 * 返回、不落键。 */
function memberDeep336Tick(day) {
  var out = { expired: 0 };
  if (!_md336HasState()) return out;
  /* 目标日钳到今天：传未来日子等同今天，不提前结算。 */
  var today = (day == null) ? _md336Day()
    : Math.min(_md336Day(), Math.round(_md336Num(day, 0, 100000, _md336Day())));
  var st = _md336Ensure();
  if (!st) return out;
  st.campaigns.forEach(function (c) {
    if (today > c.endDay && !c.expiredNotified) {
      c.expiredNotified = 1;
      out.expired++;
      var r = _md336ReviewOf(c);
      _md336Log(st, c.endDay + 1, '「' + r.kindName + '」办完了（' + r.startTxt + '至' + r.endTxt
        + '）：多回来约 ' + _md336People(r.people) + '，' + r.verdict + '。');
    }
  });
  return out;
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function _md336CampaignView(c, today) {
  var prog = _md336Progress(c, Math.min(today, c.endDay));
  return {
    id: c.id, kind: c.kind, kindName: _md336Kinds[c.kind].name,
    days: c.days, startDay: c.startDay, endDay: c.endDay,
    startTxt: _md336Date(c.startDay), endTxt: _md336Date(c.endDay),
    discount: c.discount, budget: c.budget, channel: c.channel,
    channelName: c.channel ? _md336Params.recall.channels[c.channel].name : null,
    targeted: c.targeted, people: c.people, gross: c.gross,
    concession: c.concession, upfront: c.upfront,
    status: today > c.endDay ? '已办完' : '在办',
    peopleSoFar: prog.peopleSoFar, grossSoFar: prog.grossSoFar,
    review: today > c.endDay ? _md336ReviewOf(c) : null,
  };
}
function memberDeep336View() {
  var today = _md336Day();
  var st = _md336Peek();
  var campaigns = (st ? st.campaigns.slice().reverse() : []).map(function (c) {
    return _md336CampaignView(c, today);
  });
  var active = campaigns.filter(function (c) { return c.status === '在办'; });
  var expired = campaigns.filter(function (c) { return c.status === '已办完'; });
  return {
    today: today, dateTxt: _md336Date(today), engaged: !!st,
    book: _md336MemberBook(),
    campaigns: campaigns, active: active, expired: expired,
    trafficClaim: memberDeep336TrafficClaim(null, today),
    stats: st ? st.stats : { runs: 0, spent: 0, people: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function memberDeep336Kpis() {
  var v = memberDeep336View();
  var b = v.book;
  var reviewedNet = v.expired.reduce(function (s, c) { return s + (c.review ? c.review.net : 0); }, 0);
  return [
    ['会员总数', b.total == null ? '暂缺' : _md336People(b.total),
      b.activeTotal == null ? '活跃人数暂缺' : '活跃约 ' + _md336People(b.activeTotal)],
    ['沉睡会员', b.sleepTotal == null ? '暂缺' : _md336People(b.sleepTotal),
      b.lostTotal == null ? '太久没来的人暂缺' : '太久没来、先不打扰 ' + _md336People(b.lostTotal)],
    ['储值与积分', b.storedBalance == null ? '暂缺' : _md336Money(b.storedBalance),
      b.pointsOutstanding == null ? '没用掉的积分暂缺'
        : '没用掉的积分 ' + b.pointsOutstanding.toLocaleString('zh-CN') + ' 分'],
    ['眼下在办', v.active.length ? v.active.length + ' 期' : '没有',
      v.expired.length
        ? '办完复盘合计' + (reviewedNet >= 0 ? '挣了 ' : '亏了 ') + _md336Money(Math.abs(reviewedNet))
        : '办一期会员日或沉睡召回'],
  ];
}
function memberDeep336Effect() {
  var v = memberDeep336View();
  return { engaged: v.engaged, active: v.active.length,
    trafficClaim: v.trafficClaim, expired: v.expired.length,
    sleepTotal: v.book.sleepTotal, total: v.book.total };
}

/* ---------- 界面卡 ---------- */
function _md336BtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);' + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _md336InputStyle() {
  return 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);width:118px;box-sizing:border-box;';
}
function _md336PreviewHTML(q) {
  if (!q || !q.ok) return _md336Esc(q ? q.msg : '');
  var e = q.estimate;
  var head = q.kind === 'memberday'
    ? '办 <b>' + q.days + ' 天会员日</b>（' + _md336Esc(q.startTxt) + '至' + _md336Esc(q.endTxt)
      + (q.discount > 0 ? '，多打' + (q.discount === 0.10 ? '九折' : '九五折') : '，不多打折')
      + '），备货宣传真扣 ' + _md336Money(q.cost) + '。'
    : '用<b>' + _md336Esc(e.channelName) + '</b>找约 ' + e.targeted.toLocaleString('zh-CN')
      + ' 位沉睡会员（' + _md336Esc(q.startTxt) + '至' + _md336Esc(q.endTxt)
      + '回来都算这一期），招呼与回店券预提真扣 ' + _md336Money(q.cost)
      + '，在预算 ' + _md336Money(q.budget) + ' 内。';
  var rivalTxt = q.rivals && q.rivals.length
    ? '同期' + q.rivals.map(function (r) { return r.name; }).join('、')
      + '也在招客，同一批客人只算一处，这一期多招的客可能打折。'
    : '';
  return head
    + '预计多回来约 ' + _md336People(e.people) + '、多花约 ' + _md336Money(e.gross)
    + '，让利约 ' + _md336Money(e.concession) + '。按平日估，办完约'
    + (e.net >= 0 ? '▲挣 ' + _md336Money(e.net) : '▼亏 ' + _md336Money(-e.net))
    + (e.roi == null ? '' : '，回报率约 ' + _md336Round(e.roi * 100, 1) + '%')
    + '。' + rivalTxt
    + (q.can ? '' : '<b>' + _md336Esc(q.why) + '</b>');
}
function memberDeep336CardHTML() {
  memberDeep336Tick();
  var v = memberDeep336View();
  var b = v.book;
  var msg = _md336Msg;
  _md336Msg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + val + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var kpis = memberDeep336Kpis().map(function (r) { return kpi(r[0], _md336Esc(r[1]), _md336Esc(r[2])); }).join('');
  var tierRows = b.tiers.map(function (row) {
    return '<div style="display:flex;gap:10px;flex-wrap:wrap;padding:5px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));font-size:12px;font-weight:700">'
      + '<span style="min-width:76px">' + _md336Esc(row.name) + '</span>'
      + '<span>' + (row.count == null ? '人数暂缺'
        : _md336People(row.count) + (row.share == null ? '' : ' · 占 ' + _md336Round(row.share * 100, 1) + '%')) + '</span>'
      + '<span style="color:var(--mut)">' + (row.sleep == null ? '沉睡暂缺'
        : '沉睡 ' + _md336People(row.sleep) + ' · 太久没来 ' + _md336People(row.lost || 0)) + '</span>'
      + '<span style="color:var(--mut)">' + (row.active == null ? '活跃暂缺' : '活跃约 ' + _md336People(row.active)) + '</span>'
      + '</div>';
  }).join('');
  var bookNote = b.missing.length
    ? '会员账上' + b.missing.join('、') + '暂缺，读到多少摆多少，不拿估算数充数；暂缺的那格记细了，这里自然摆得出来。'
    : '等级、储值、积分与沉睡都读会员账现数；储值余额是欠会员的钱、积分是欠会员的分，办活动时心里有数。';
  var previewDay = _md336PreviewHTML(memberDeep336Quote(
    { kind: 'memberday', days: 3, discount: 0.05 }));
  var previewRecall = _md336PreviewHTML(memberDeep336Quote(
    { kind: 'recall', days: 14, budget: 15000, channel: 'sms' }));
  var activeRows = v.active.map(function (c) {
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _md336Esc(c.kindName) + (c.channelName ? ' · ' + _md336Esc(c.channelName) : '') + '</b> '
      + '<span class="pill blue">在办 · ' + _md336Esc(c.startTxt) + '至' + _md336Esc(c.endTxt) + '</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + '真扣了 ' + _md336Money(c.upfront) + '，预计多回来约 ' + _md336People(c.people)
      + '，眼下约已多回来 ' + _md336People(c.peopleSoFar) + '、多花约 '
      + _md336Money(c.grossSoFar) + '；办完再复盘定性。</div></div>';
  }).join('');
  var reviewRows = v.expired.slice(0, 6).map(function (c) {
    var r = c.review;
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _md336Esc(r.kindName) + (r.channelName ? ' · ' + _md336Esc(r.channelName) : '') + '</b> '
      + '<span class="pill gold">已办完复盘</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + _md336Esc(r.startTxt) + '至' + _md336Esc(r.endTxt) + '：多回来约 ' + _md336People(r.people)
      + '、多花约 ' + _md336Money(r.gross) + '，扣食材后增量毛利 ' + _md336Money(r.grossGain)
      + (r.kind === 'memberday'
        ? '，减让利 ' + _md336Money(r.concession) + '、备货宣传 ' + _md336Money(r.upfront)
        : '，减招呼与回店券 ' + _md336Money(r.upfront)
          + '（其中回店券让利 ' + _md336Money(r.concession) + '）')
      + '、新增履约 ' + _md336Money(r.fulfill) + '，' + _md336Esc(r.verdict)
      + (r.roi == null ? '' : '，回报率 ' + _md336Round(r.roi * 100, 1) + '%')
      + '。' + _md336Esc(r.basisTxt) + '</div></div>';
  }).join('');
  return '<div class="miniCard glass" id="memberDeep336Card" style="margin-bottom:12px"><h4>会员经营 · 会员日与沉睡召回</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">会员不是一个总数：注册会员最多、客单最低，黑金最少、最认店；沉睡会员是九十天没来的人，找回来最实在，也最难找。办之前先看预计多回来多少人、让利多少、亏不亏，再亲手办；同期活动、团购、优惠券也在招客时，同一批客人只算一处。</div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">会员都是谁</div>'
    + tierRows
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:4px">'
    + '储值余额 ' + (b.storedBalance == null ? '暂缺' : _md336Money(b.storedBalance))
    + ' · 没用掉的积分 ' + (b.pointsOutstanding == null ? '暂缺'
      : b.pointsOutstanding.toLocaleString('zh-CN') + ' 分'
        + (b.pointsLiability == null ? '' : '（值约 ' + _md336Money(b.pointsLiability) + '）'))
    + (b.concessionMonth == null ? '' : ' · 本月会员让利 ' + _md336Money(b.concessionMonth))
    + '。' + _md336Esc(bookNote) + '</div></div>'
    + '<div class="toolRow"><span class="cnt memberDeep336Msg" role="status" aria-live="polite">' + _md336Esc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">办一期会员日</div>'
    + '<label style="font-size:11.5px;font-weight:700">办几天 <input type="number" min="1" max="7" step="1" value="3" data-md336-field="dayDays" style="'
    + _md336InputStyle() + '"></label>'
    + '<label style="font-size:11.5px;font-weight:700">多打折 <select data-md336-field="dayDiscount" style="'
    + _md336InputStyle() + 'width:auto">'
    + '<option value="0">不多打</option><option value="0.05" selected>多打九五折</option>'
    + '<option value="0.10">多打九折</option></select></label>'
    + '<div data-md336-preview="memberday" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">' + previewDay + '</div>'
    + '<button class="actBtn" data-md336-run="memberday" style="' + _md336BtnStyle(true)
    + '">按上面选的办会员日</button>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">备货宣传钱真扣；两期会员日至少歇三十天，每月固定会员日开着时不再另办。</div></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">办一期沉睡召回</div>'
    + '<label style="font-size:11.5px;font-weight:700">预算（元） <input type="number" min="1000" max="100000" step="1000" value="15000" data-md336-field="recallBudget" style="'
    + _md336InputStyle() + '"></label>'
    + '<label style="font-size:11.5px;font-weight:700">招呼法子 <select data-md336-field="recallChannel" style="'
    + _md336InputStyle() + 'width:auto">'
    + '<option value="sms" selected>短信提醒</option><option value="call">电话邀约</option>'
    + '<option value="host">店长亲邀</option></select></label>'
    + '<label style="font-size:11.5px;font-weight:700">回店窗口（天） <input type="number" min="7" max="21" step="1" value="14" data-md336-field="recallDays" style="'
    + _md336InputStyle() + '"></label>'
    + '<div data-md336-preview="recall" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">' + previewRecall + '</div>'
    + '<button class="actBtn" data-md336-run="recall" style="' + _md336BtnStyle(true)
    + '">按上面选的办沉睡召回</button>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">招呼与回店券预提真扣、不超预算；找的人不超过沉睡池与四千人，两期召回至少歇二十一天，招呼越贵回来的人越多、账越难看。</div></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">在办的</div>'
    + (activeRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">眼下没有在办的。办一期会员日或沉睡召回，进度摆在这里。</div>')
    + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">办完复盘</div>'
    + (reviewRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">还没有办完的。办完后在这里算增量收益与回报率，亏了明说亏在哪。</div>')
    + '</div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) { return _md336Esc(_md336Date(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _md336Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function _md336ReadForm(root, kind) {
  var fields = {};
  root.querySelectorAll('[data-md336-field]').forEach(function (inp) {
    fields[inp.getAttribute('data-md336-field')] = inp.value;
  });
  if (kind === 'memberday') {
    return { kind: 'memberday',
      days: Math.round(+fields.dayDays || 0),
      discount: +fields.dayDiscount };
  }
  return { kind: 'recall',
    days: Math.round(+fields.recallDays || 0),
    budget: Math.round(+fields.recallBudget || 0),
    channel: fields.recallChannel || 'sms' };
}
function memberDeep336Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _md336Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var refreshPreview = function () {
    root.querySelectorAll('[data-md336-preview]').forEach(function (box) {
      var kind = box.getAttribute('data-md336-preview');
      box.innerHTML = _md336PreviewHTML(memberDeep336Quote(_md336ReadForm(root, kind)));
    });
  };
  root.querySelectorAll('[data-md336-field]').forEach(function (inp) {
    if (inp.addEventListener) {
      inp.addEventListener('change', refreshPreview);
      inp.addEventListener('input', refreshPreview);
    }
  });
  root.querySelectorAll('[data-md336-run]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute('data-md336-run');
      var form = _md336ReadForm(root, kind);
      var q = memberDeep336Quote(form);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      var e = q.estimate;
      var label = kind === 'memberday'
        ? '办 ' + q.days + ' 天会员日（' + q.startTxt + '至' + q.endTxt + '）'
        : '用' + e.channelName + '办一期沉睡召回（找约 ' + e.targeted.toLocaleString('zh-CN') + ' 人）';
      if (!_md336Confirm(label + '，真扣 ' + _md336Money(q.cost)
        + '。预计多回来约 ' + _md336People(e.people) + '，按平日估办完约'
        + (e.net >= 0 ? '挣 ' + _md336Money(e.net) : '亏 ' + _md336Money(-e.net))
        + '。确认吗？')) return;
      var run = function (opts) {
        var o = {}; Object.keys(form).forEach(function (k) { o[k] = form[k]; });
        Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
        return memberDeep336Run(o);
      };
      var r = run({});
      if (r && r.needFounderConfirm && _md336Confirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 品牌营销中心页挂载：把会员经营卡摆到眼前，按钮点完重画。 */
function memberDeep336Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="memberDeep336Box"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#memberDeep336Box');
  if (!box) return;
  var draw = function () {
    box.innerHTML = memberDeep336CardHTML();
    memberDeep336Bind(box, draw);
  };
  draw();
}
