/* ================= 活动招客四步与定向主攻（sandbox/mkt-funnel-ops.js）v3.32 =================
 * 活动办出去之后，客人不是一下子涌进来的：先看见活动，再点开
 * 细看，然后走进店里，最后下单付款。本文件把这四步摆给老板
 * 看，并按五类客人分开算同一场活动的不同反应——价格敏感的
 * 客人见优惠最容易动心，品牌忠诚的客人本来就常来、不靠优惠，
 * 高收入客人更看重新品与联名，低频客人能被活动唤醒，高频
 * 客人下单虽多、却有大半本来就会来（让利多半是白让的）。
 * 读数从营销活动账的真实活动与花费派生：已结算的按真实花费，
 * 还在办的按预算摊到今天；还没办过活动时摆平日自然客流的
 * 常态样子，并明说这不是活动带来的。只看不落键、不动账。
 * 结算与门店申请上卡面：待结算活动每场摆真实花费输入框与
 * 结算按钮，点按直接调用活动账既有的结算函数真扣钱；门店
 * 申请额度与待审批申请的批准/驳回同样调用活动账既有函数。
 * 本文件不另记一本账，钱与预算只在活动账里动一处。
 * 定向主攻（定案）：老板亲手选下一场活动主攻哪类客人，真扣
 * ¥800 调研与定向投放费，明日起管 14 天，管期内不能换、到期
 * 后可再选再付。主攻只让正在办的活动招客更准一点：来客增量
 * 经 mktFunnelFocusBonus 一处给出，至多多 0.5 个百分点；没选、
 * 还没到日子、已到期、或当天这家店没有活动在办时恒为 0，
 * 开局与旧档零变化。
 * 状态挂 GAME.state.cross.mktfunnel332（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次选主攻才落键；旧档没有
 * 这一格照常打开。文案只写游戏世界里的事，日期一律年月日。
 * 集成（集成组）接线点：
 *   - 本文件排在 marketing-ledger-ops.js 之后拼入。
 *   - 来客增量：与活动账同一处出口相加、共用同一个总上限，
 *     不要另乘一截。marketing/abtest.js 的 abBrandTrafficFactor
 *     里活动账那一行改为
 *       try { if (typeof mktLedgerTrafficBonus === 'function')
 *         bonus += mktLedgerTrafficBonus(store, day); } catch (e) {}
 *       try { if (typeof mktFunnelFocusBonus === 'function')
 *         bonus += mktFunnelFocusBonus(store, day); } catch (e) {}
 *     两截相加后仍由既有 factorCap=1.35 一处收口，防双计；
 *     主攻增量本身至多 0.005，且只在活动账认下的活动在办时
 *     才有，不会凭空招客。
 *   - 日界调 mktFunnelTick(day) 一行（主攻到期提醒，不调也不
 *     丢账，打开卡片会补，重复调不重复记）；读档后调
 *     mktFunnelRestore(存档里的 cross.mktfunnel332，旧档传
 *     undefined)。
 *   - 界面：品牌营销中心页在活动账卡旁挂 mktFunnelMount(el)
 *     一行，或摆 mktFunnelCardHTML() 后 mktFunnelBind(box, 重画
 *     函数) 绑结算/申请/主攻按钮。 */
var _mfParams = {
  focusCost: 800,          /* 定向主攻：调研与定向投放费，真扣 */
  focusDays: 14,           /* 明日起管 14 天，够罩住下一场活动 */
  focusBonusCap: 0.005,    /* 主攻来客增量至多多 0.5 个百分点 */
  exposureCap: 2000000,
  logCap: 40,
};
/* 五类客人：同一张券摆在面前，五类人的反应不一样。
 * share 是这类客人在街坊里约占的份量；reach 是活动多容易被
 * 这类人看见；click/visit/order 是四步里每一步的动心程度；
 * fresh 是下单的人里真正被活动多招来的份量（余下是本来就
 * 会来的，让利让给他们多半是白让）。 */
var _mfSegments = [
  { id: 'price', name: '价格敏感', share: 0.26, reach: 1.00,
    click: 1.25, visit: 1.10, order: 1.18, fresh: 0.78,
    trait: '见优惠最容易动心，券面够大就肯专程跑一趟' },
  { id: 'loyal', name: '品牌忠诚', share: 0.18, reach: 1.15,
    click: 0.72, visit: 1.18, order: 1.15, fresh: 0.35,
    trait: '认准了这家店，不靠优惠也常来，会员日与联名更对胃口' },
  { id: 'affluent', name: '高收入', share: 0.16, reach: 0.90,
    click: 0.88, visit: 1.05, order: 1.12, fresh: 0.72,
    trait: '不图便宜，图新鲜：新品、联名与开业首尝最招他们' },
  { id: 'infrequent', name: '低频', share: 0.22, reach: 0.80,
    click: 0.95, visit: 0.92, order: 0.90, fresh: 0.85,
    trait: '平日很少下馆子，一场对路的活动能把他们唤醒' },
  { id: 'frequent', name: '高频', share: 0.18, reach: 1.25,
    click: 1.18, visit: 1.22, order: 1.20, fresh: 0.28,
    trait: '下单最勤，可大半本来就会来，优惠多半让给了熟客' },
];
/* 渠道：同样的钱在不同渠道能被多少人看见、看见的人多容易
 * 点开细看、走进店里、下单付款。线下门店的「点开细看」是
 * 路过时停下看牌子、扫码领券那一下。 */
var _mfChannels = {
  ad:       { name: '广告投放', perSeen: 0.35, click: 0.045, visit: 0.16, order: 0.52 },
  social:   { name: '社交私域', perSeen: 0.22, click: 0.075, visit: 0.20, order: 0.55 },
  offline:  { name: '线下门店', perSeen: 0.90, click: 0.110, visit: 0.34, order: 0.62 },
  delivery: { name: '外卖平台', perSeen: 0.55, click: 0.140, visit: 0.30, order: 0.68 },
};
/* 六类活动对五类客人的招呼程度（1 为寻常）：促销招价格敏感
 * 与低频、招不动忠诚与高收入；会员招忠诚与高频；广告与联名
 * 招高收入；节日把低频客人唤出来。reach 是这类活动天生能
 * 被多少人看见。 */
var _mfTypes = {
  '开业': { reach: 1.10, fit: { price: 1.05, loyal: 1.10, affluent: 1.25, infrequent: 1.15, frequent: 1.00 } },
  '促销': { reach: 1.00, fit: { price: 1.45, loyal: 0.65, affluent: 0.70, infrequent: 1.20, frequent: 1.15 } },
  '会员': { reach: 0.80, fit: { price: 1.00, loyal: 1.35, affluent: 0.95, infrequent: 1.25, frequent: 1.30 } },
  '广告': { reach: 1.25, fit: { price: 0.95, loyal: 0.80, affluent: 1.30, infrequent: 1.05, frequent: 0.90 } },
  '节日': { reach: 1.15, fit: { price: 1.20, loyal: 1.00, affluent: 1.05, infrequent: 1.30, frequent: 1.05 } },
  '联名': { reach: 1.20, fit: { price: 1.00, loyal: 1.15, affluent: 1.35, infrequent: 1.10, frequent: 1.00 } },
};
var _mfStageNames = ['看见活动', '点开细看', '走进店里', '下单付款'];
var _mfMsg = '';
function _mfNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _mfRound(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _mfHas(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function _mfChannelName(channel) {
  return _mfHas(_mfChannels, channel) ? _mfChannels[channel].name : String(channel || '');
}
function _mfBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _mfDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _mfDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mfMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _mfEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _mfOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _mfCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _mfStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_mfBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _mfStoreById(id) {
  if (_mfBadId(id)) return null;
  var found = null;
  _mfStores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _mfOpen(s) {
  return !!s && s.status !== '已关店' && s.status !== '停业整顿' && s.status !== '装修中' && s.status !== 'closed' && s.status !== '停业';
}
function _mfSegment(id) {
  var found = null;
  _mfSegments.forEach(function (s) { if (s.id === id) found = s; });
  return found;
}

/* ---------- 四步招客（纯算）：看见→点开→到店→下单 ---------- */
/* 同一笔花费摆在不同渠道、办不同活动、招不同客人，四步每
 * 一步留下的人都不一样；每一步都比上一步少。五类客人各自
 * 算完再相加，总数正好是五类之和，不另凑数。 */
function _mfFunnel(type, channel, seenTotal, spend) {
  var ch = _mfHas(_mfChannels, channel) ? _mfChannels[channel] : _mfChannels.offline;
  var ty = _mfHas(_mfTypes, type) ? _mfTypes[type] : { reach: 1, fit: {} };
  var seen = Math.max(0, Math.min(_mfParams.exposureCap, seenTotal || 0));
  var weights = _mfSegments.map(function (s) { return s.share * s.reach; });
  var wSum = weights.reduce(function (a, b) { return a + b; }, 0) || 1;
  var segments = _mfSegments.map(function (s, i) {
    var fit = (ty.fit[s.id] != null) ? ty.fit[s.id] : 1;
    var sSeen = seen * weights[i] / wSum;
    var clickRate = Math.min(0.45, ch.click * s.click * fit);
    var visitRate = Math.min(0.75, ch.visit * s.visit * (0.7 + 0.3 * fit));
    var orderRate = Math.min(0.92, ch.order * s.order * (0.75 + 0.25 * fit));
    var clicked = sSeen * clickRate;
    var visited = clicked * visitRate;
    var ordered = visited * orderRate;
    return {
      id: s.id, name: s.name, trait: s.trait, share: s.share, fit: fit,
      seen: Math.round(sSeen), clicked: Math.round(clicked),
      visited: Math.round(visited), ordered: Math.round(ordered),
      clickRate: _mfRound(clickRate, 4), visitRate: _mfRound(visitRate, 4),
      orderRate: _mfRound(orderRate, 4),
      seenToOrder: sSeen > 0 ? _mfRound(ordered / sSeen, 4) : 0,
      freshRatio: s.fresh,
      freshOrders: Math.round(ordered * s.fresh),
      /* 本来就会来的那截 = 下单总数减多招来的，两截正好凑满 */
      wouldComeOrders: Math.round(ordered) - Math.round(ordered * s.fresh),
    };
  });
  var total = { seen: 0, clicked: 0, visited: 0, ordered: 0, freshOrders: 0, wouldComeOrders: 0 };
  segments.forEach(function (s) {
    total.seen += s.seen; total.clicked += s.clicked;
    total.visited += s.visited; total.ordered += s.ordered;
    total.freshOrders += s.freshOrders; total.wouldComeOrders += s.wouldComeOrders;
  });
  total.clickRate = total.seen > 0 ? _mfRound(total.clicked / total.seen, 4) : 0;
  total.visitRate = total.clicked > 0 ? _mfRound(total.visited / total.clicked, 4) : 0;
  total.orderRate = total.visited > 0 ? _mfRound(total.ordered / total.visited, 4) : 0;
  total.seenToOrder = total.seen > 0 ? _mfRound(total.ordered / total.seen, 4) : 0;
  total.costPerOrder = (spend > 0 && total.ordered > 0) ? Math.round(spend / total.ordered) : null;
  total.costPerFreshOrder = (spend > 0 && total.freshOrders > 0) ? Math.round(spend / total.freshOrders) : null;
  return {
    type: type || '常态', channel: channel || 'offline',
    channelName: ch.name, spend: Math.round(spend || 0),
    stages: _mfStageNames.map(function (name, i) {
      return { name: name, count: [total.seen, total.clicked, total.visited, total.ordered][i] };
    }),
    total: total, segments: segments,
  };
}
/* 按花费算一场活动的四步：钱先换成被看见的人数，再逐级往下。 */
function mktFunnelCalc(opts) {
  opts = _mfOpts(opts);
  var type = _mfHas(_mfTypes, opts.type) ? opts.type : '促销';
  var channel = _mfHas(_mfChannels, opts.channel) ? opts.channel : 'offline';
  var spend = Math.max(0, Math.min(5000000, +opts.spend || 0));
  var seen = spend / _mfChannels[channel].perSeen * _mfTypes[type].reach;
  return _mfFunnel(type, channel, seen, spend);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _mfHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.mktfunnel332 && typeof GAME.state.cross.mktfunnel332 === 'object' && !Array.isArray(GAME.state.cross.mktfunnel332)); } catch (e) { return false; }
}
function _mfBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, focus: null,
    stats: { picks: 0, spent: 0 }, log: [] };
}
/* 坏档清洗：不认识的客人类别、原型键、天文数、管到天荒地老
 * 的主攻都收回界内。只清洗已有状态、不给旧档添新格。 */
function _mfClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _mfDay();
  st.v = 1;
  st.seq = Math.round(_mfNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_mfNum(st.engagedDay, 0, 100000, 0)));
  var f = (st.focus && typeof st.focus === 'object' && !Array.isArray(st.focus)) ? st.focus : null;
  if (f && _mfSegment(f.segment)) {
    var picked = Math.min(today, Math.round(_mfNum(f.pickedDay, 0, 100000, today)));
    var start = picked + 1;
    st.focus = {
      segment: f.segment, pickedDay: picked, startDay: start,
      untilDay: start + _mfParams.focusDays - 1,
      cost: Math.round(_mfNum(f.cost, 0, 100000, 0)),
      expiredNotified: f.expiredNotified ? 1 : 0,
    };
  } else {
    st.focus = null;
  }
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    picks: Math.round(_mfNum(stats.picks, 0, 100000, 0)),
    spent: Math.round(_mfNum(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _mfParams.logCap).map(function (x) {
      return { day: Math.round(_mfNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  /* 陌生键一律丢掉，原型键更不留 */
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'focus', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _mfPeek() {
  if (!_mfHasState()) return null;
  try { return _mfClean(GAME.state.cross.mktfunnel332); } catch (e) { return null; }
}
function _mfEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_mfHasState()) GAME.state.cross.mktfunnel332 = _mfBlank(_mfDay());
  return _mfClean(GAME.state.cross.mktfunnel332);
}
/* 读档后以存档为准：传存档里的 mktfunnel332，旧档传 undefined 删掉残留。 */
function mktFunnelRestore(saved) {
  if (arguments.length === 0) return _mfPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.mktfunnel332 = _mfClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.mktfunnel332;
  }
  return _mfPeek();
}
function _mfLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _mfParams.logCap) st.log.length = _mfParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '营销活动', text, '经营'); } catch (e) {}
}

/* ---------- 付钱：现金一处真扣，大额过大事门 ---------- */
function _mfSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'mktfunnel332', id: 'focus' }, memo: why }));
  } catch (e) { return false; }
}
function _mfGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _mfMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _mfGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _mfGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 读活动账：真实活动与花费，不另记账 ---------- */
function _mfLedgerView() {
  try {
    if (typeof mktLedgerView === 'function') {
      var v = mktLedgerView();
      if (v && typeof v === 'object') return v;
    }
  } catch (e) {}
  return null;
}
/* 一场活动眼下算花了多少：结算/复盘按真实花费，还在办的按
 * 预算摊到今天（办了几天摊几天的份），没开办的不算花钱。 */
function _mfCampaignSpend(c, today) {
  if (!c) return 0;
  if ((c.status === '结算' || c.status === '复盘') && c.attribution) {
    return Math.max(0, +c.attribution.totalCost || 0);
  }
  if (c.status === '执行' || c.status === '排期') {
    if (today < c.startDay) return 0;
    var elapsed = Math.min(c.days || 1, today - c.startDay + 1);
    return Math.round((+c.budget || 0) * elapsed / Math.max(1, c.days || 1));
  }
  return 0;
}
/* 平日自然客流的常态样子：按营业门店平日的营收与座位估一天
 * 有多少人下单，再倒推前面三步。明说是常态，不是活动招的。 */
function _mfBaseline() {
  var open = _mfStores().filter(_mfOpen);
  var orders = 0;
  open.forEach(function (s) {
    var rev = +s.revenue || 0;
    var seats = (typeof s.seats === 'number' && isFinite(s.seats) && s.seats > 0) ? Math.min(1000, s.seats) : 60;
    orders += rev > 0 ? rev / 48 : seats * 1.6;
  });
  /* 没有营业门店就没有自然客流，四步归零，不编常态数字 */
  /* 线下常态四步的寻常留存：看见的人里约 2.3% 最后下单 */
  var seen = orders / 0.023;
  return _mfFunnel('常态', 'offline', seen, 0);
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function mktFunnelView() {
  var today = _mfDay();
  var st = _mfPeek();
  var lv = _mfLedgerView();
  var campaigns = lv ? (lv.campaigns || []) : [];
  /* 按活动类别与渠道归堆：同类同渠道的花费合起来算四步 */
  var groupMap = {}, groupOrder = [];
  var spendTotal = 0, settledSpend = 0, runningSpend = 0;
  campaigns.forEach(function (c) {
    var spend = _mfCampaignSpend(c, today);
    if (!(spend > 0)) return;
    spendTotal += spend;
    if (c.status === '结算' || c.status === '复盘') settledSpend += spend;
    else runningSpend += spend;
    var key = c.type + '|' + c.channel;
    if (!groupMap[key]) {
      groupMap[key] = { type: c.type, channel: c.channel, count: 0, spend: 0, names: [] };
      groupOrder.push(key);
    }
    groupMap[key].count++;
    groupMap[key].spend += spend;
    if (groupMap[key].names.length < 3) groupMap[key].names.push(c.name);
  });
  var groups = groupOrder.map(function (key) {
    var g = groupMap[key];
    var f = mktFunnelCalc({ type: g.type, channel: g.channel, spend: g.spend });
    f.count = g.count; f.names = g.names;
    return f;
  }).sort(function (a, b) { return b.spend - a.spend; });
  var baseline = !groups.length;
  var overall;
  if (baseline) {
    overall = _mfBaseline();
  } else {
    /* 总四步 = 各堆四步相加，五类客人也逐类相加 */
    overall = _mfFunnel('合计', 'offline', 0, spendTotal);
    overall.type = '合计'; overall.channelName = '各渠道合计';
    overall.total = { seen: 0, clicked: 0, visited: 0, ordered: 0, freshOrders: 0, wouldComeOrders: 0 };
    overall.segments.forEach(function (s) {
      s.seen = 0; s.clicked = 0; s.visited = 0; s.ordered = 0;
      s.freshOrders = 0; s.wouldComeOrders = 0;
    });
    groups.forEach(function (g) {
      ['seen', 'clicked', 'visited', 'ordered', 'freshOrders', 'wouldComeOrders'].forEach(function (k) {
        overall.total[k] += g.total[k];
      });
      g.segments.forEach(function (gs, i) {
        var s = overall.segments[i];
        s.seen += gs.seen; s.clicked += gs.clicked; s.visited += gs.visited;
        s.ordered += gs.ordered; s.freshOrders += gs.freshOrders;
        s.wouldComeOrders += gs.wouldComeOrders;
      });
    });
    overall.segments.forEach(function (s) {
      s.clickRate = s.seen > 0 ? _mfRound(s.clicked / s.seen, 4) : 0;
      s.visitRate = s.clicked > 0 ? _mfRound(s.visited / s.clicked, 4) : 0;
      s.orderRate = s.visited > 0 ? _mfRound(s.ordered / s.visited, 4) : 0;
      s.seenToOrder = s.seen > 0 ? _mfRound(s.ordered / s.seen, 4) : 0;
    });
    var t = overall.total;
    t.clickRate = t.seen > 0 ? _mfRound(t.clicked / t.seen, 4) : 0;
    t.visitRate = t.clicked > 0 ? _mfRound(t.visited / t.clicked, 4) : 0;
    t.orderRate = t.visited > 0 ? _mfRound(t.ordered / t.visited, 4) : 0;
    t.seenToOrder = t.seen > 0 ? _mfRound(t.ordered / t.seen, 4) : 0;
    t.costPerOrder = t.ordered > 0 ? Math.round(spendTotal / t.ordered) : null;
    t.costPerFreshOrder = t.freshOrders > 0 ? Math.round(spendTotal / t.freshOrders) : null;
    overall.stages = _mfStageNames.map(function (name, i) {
      return { name: name, count: [t.seen, t.clicked, t.visited, t.ordered][i] };
    });
  }
  var pendingSettle = campaigns.filter(function (c) {
    return c.status === '执行' || (c.status === '排期' && today >= c.startDay);
  }).map(function (c) {
    return {
      id: c.id, name: c.name, type: c.type, channel: c.channel,
      channelName: _mfChannelName(c.channel),
      budget: c.budget, startDay: c.startDay, endDay: c.endDay,
      startTxt: _mfDate(c.startDay), endTxt: _mfDate(c.endDay),
      ended: today > c.endDay,
      storeCount: (c.storeIds || []).length,
    };
  });
  var pendingRequests = lv ? (lv.pendingRequests || []) : [];
  var focus = null;
  if (st && st.focus) {
    var seg = _mfSegment(st.focus.segment);
    focus = {
      segment: st.focus.segment, name: seg ? seg.name : st.focus.segment,
      pickedDay: st.focus.pickedDay, startDay: st.focus.startDay,
      untilDay: st.focus.untilDay, cost: st.focus.cost,
      startTxt: _mfDate(st.focus.startDay), untilTxt: _mfDate(st.focus.untilDay),
      active: today >= st.focus.startDay && today <= st.focus.untilDay,
      upcoming: today < st.focus.startDay,
      expired: today > st.focus.untilDay,
    };
  }
  return {
    today: today, dateTxt: _mfDate(today), engaged: !!st,
    baseline: baseline,
    basisTxt: baseline
      ? (_mfStores().filter(_mfOpen).length
        ? '还没办过花钱的活动，下面摆的是平日自然客流一天的常态样子，不是活动招来的客人。办起活动后，这里就换成活动真实花费招来的客人。'
        : '眼下没有营业中的门店，平日自然客流暂缺，四步先归零；把店开起来，这里再摆一天的常态样子。')
      : '按活动账里的真实活动算：已结算的按真实花费 ' + _mfMoney(settledSpend)
        + '，还在办的按预算摊到今天 ' + _mfMoney(runningSpend) + '，合计 ' + _mfMoney(spendTotal) + '。',
    spendTotal: spendTotal, settledSpend: settledSpend, runningSpend: runningSpend,
    overall: overall, groups: groups,
    pendingSettle: pendingSettle, pendingRequests: pendingRequests,
    focus: focus,
    stores: _mfStores().filter(_mfOpen).map(function (s) {
      return { id: s.id, name: String(s.name || '未命名门店') };
    }),
    stats: st ? st.stats : { picks: 0, spent: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function mktFunnelKpis() {
  var v = mktFunnelView();
  var t = v.overall.total;
  return [
    [v.baseline ? '平日常态下单（一天约）' : '活动招来下单（约）',
      t.ordered.toLocaleString('zh-CN') + ' 单',
      v.baseline ? '自然客流，不是活动招的' : '其中多招来的约 ' + t.freshOrders.toLocaleString('zh-CN') + ' 单'],
    ['看见活动的人（约）', t.seen.toLocaleString('zh-CN') + ' 人',
      '点开细看约 ' + t.clicked.toLocaleString('zh-CN') + ' 人'],
    ['走进店里（约）', t.visited.toLocaleString('zh-CN') + ' 人',
      t.seen > 0 ? '每 100 个看见的人里约 ' + _mfRound(t.ordered / t.seen * 100, 1) + ' 个下单' : '暂无'],
    ['下一场主攻', v.focus && !v.focus.expired ? v.focus.name + '客人' : '还没选',
      v.focus && !v.focus.expired
        ? '管到' + v.focus.untilTxt + '，活动招客至多多 0.5%'
        : '选一类客人主攻，花 ' + _mfMoney(_mfParams.focusCost) + ' 管 ' + _mfParams.focusDays + ' 天'],
  ];
}
function mktFunnelEffect() {
  var v = mktFunnelView();
  return { engaged: v.engaged, baseline: v.baseline, spendTotal: v.spendTotal,
    ordered: v.overall.total.ordered, freshOrders: v.overall.total.freshOrders,
    pendingSettle: v.pendingSettle.length, focus: v.focus };
}

/* ---------- 结算与门店申请上卡面：调用活动账既有函数 ---------- */
function _mfCleanActuals(actuals) {
  var a = _mfOpts(actuals);
  var fields = ['grossMarginGain', 'baseline', 'discount', 'cannibalization',
    'fulfillment', 'media', 'newCustomers'];
  var out = {};
  for (var i = 0; i < fields.length; i++) {
    var raw = a[fields[i]];
    if (raw == null || raw === '') { out[fields[i]] = 0; continue; }
    var n = +raw;
    if (!isFinite(n) || n < 0) return null;
    out[fields[i]] = Math.round(n);
  }
  return out;
}
/* 结算一场活动：真实花费填好后交给活动账的结算函数真扣钱，
 * 本文件不另记账。花费填错、超预算、现金不够都由活动账当场
 * 拒绝，零副作用；结果原样回显到卡面。 */
function mktFunnelSettleDo(id, actuals, opts) {
  opts = _mfOpts(opts);
  if (_mfBadId(id)) return { ok: false, reason: 'none', msg: '没找着这场活动，先看待结算名单再定，一分没动。' };
  var cleaned = _mfCleanActuals(actuals);
  if (!cleaned) {
    return { ok: false, reason: 'amount', msg: '真实花费得填不小于零的数，核对好了再结算，一分没动。' };
  }
  if (typeof mktLedgerSettleCampaign !== 'function') {
    return { ok: false, reason: 'state', msg: '活动账眼下不在手边，结算先放一放，一分没动。' };
  }
  var r = null;
  try { r = mktLedgerSettleCampaign(id, cleaned, opts); } catch (e) { r = null; }
  if (!r) return { ok: false, reason: 'state', msg: '结算没办成，钱一分没动，稍后再结。' };
  _mfMsg = r.msg || '';
  return r;
}
/* 门店申请本地活动额度：交给活动账的申请函数，批下来才占桶。 */
function mktFunnelStoreRequestDo(opts) {
  opts = _mfOpts(opts);
  if (typeof mktLedgerStoreRequest !== 'function') {
    return { ok: false, reason: 'state', msg: '活动账眼下不在手边，申请先放一放，一分没动。' };
  }
  var r = null;
  try {
    r = mktLedgerStoreRequest({
      storeId: opts.storeId, channel: opts.channel,
      amount: Math.round(+opts.amount || 0),
      reason: String(opts.reason || '').slice(0, 200),
    });
  } catch (e) { r = null; }
  if (!r) return { ok: false, reason: 'state', msg: '申请没递上去，一分没动，稍后再递。' };
  _mfMsg = r.msg || '';
  return r;
}
/* 批准或驳回门店申请：交给活动账的审批函数，桶不够批不下。 */
function mktFunnelDecideRequestDo(id, approve) {
  if (_mfBadId(id)) return { ok: false, reason: 'none', msg: '没找着这笔门店申请，先看申请名单再定，一分没动。' };
  if (typeof mktLedgerDecideStoreRequest !== 'function') {
    return { ok: false, reason: 'state', msg: '活动账眼下不在手边，审批先放一放，一分没动。' };
  }
  var r = null;
  try { r = mktLedgerDecideStoreRequest(id, { approve: approve !== false }); } catch (e) { r = null; }
  if (!r) return { ok: false, reason: 'state', msg: '审批没办成，一分没动，稍后再定。' };
  _mfMsg = r.msg || '';
  return r;
}

/* ---------- 定向主攻：老板亲手选下一场主攻哪类客人 ---------- */
function mktFunnelFocusQuote(segmentId) {
  var seg = _mfSegment(segmentId);
  if (!seg) {
    return { ok: false, reason: 'segment',
      msg: '主攻只能选价格敏感、品牌忠诚、高收入、低频、高频五类客人里的一类，一分没动。' };
  }
  var today = _mfDay();
  var st = _mfPeek();
  var cur = st ? st.focus : null;
  var can = true, reason = '';
  if (cur && today <= cur.untilDay) {
    var curSeg = _mfSegment(cur.segment);
    can = false;
    reason = '已经定下主攻' + (curSeg ? curSeg.name : '') + '客人了，管到' + _mfDate(cur.untilDay)
      + '，管期内不换；到期后再选下一类，别重复花钱。';
  }
  var startDay = today + 1;
  var untilDay = startDay + _mfParams.focusDays - 1;
  return {
    ok: true, can: can, reason: reason, today: today,
    segment: seg.id, name: seg.name, trait: seg.trait,
    cost: _mfParams.focusCost, days: _mfParams.focusDays,
    startDay: startDay, untilDay: untilDay,
    startTxt: _mfDate(startDay), untilTxt: _mfDate(untilDay),
    bonusMaxPct: 0.5,
  };
}
function mktFunnelFocusPick(segmentId, opts) {
  opts = _mfOpts(opts);
  var q = mktFunnelFocusQuote(segmentId);
  if (!q.ok) return q;
  var what = '定下主攻' + q.name + '客人';
  if (!q.can) return { ok: false, reason: 'blocked', cost: q.cost, msg: q.reason };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _mfCash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _mfMoney(cash) + '，' + what + '要 ' + _mfMoney(q.cost) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _mfGate(q.cost, opts, what);
  if (blocked) return blocked;
  var why = '定向主攻' + q.name + '客人：街坊调研与定向投放';
  if (!_mfSpend(q.cost, why)) {
    _mfGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _mfGateCommit(opts);
  var st = _mfEnsure();
  st.seq++;
  st.focus = {
    segment: q.segment, pickedDay: q.today, startDay: q.startDay,
    untilDay: q.untilDay, cost: q.cost, expiredNotified: 0,
  };
  st.stats.picks++;
  st.stats.spent += q.cost;
  var text = '下一场活动主攻' + q.name + '客人定下了：调研与定向投放花了 ' + _mfMoney(q.cost)
    + '，' + q.startTxt + '起管到' + q.untilTxt + '。这段时间里办的活动会照着这类客人的喜好招呼，'
    + '招客至多多 0.5%；没办活动的日子一分不变。' + q.trait + '。';
  _mfLog(st, q.today, text);
  _mfMsg = '✔ ' + text;
  return { ok: true, segment: q.segment, name: q.name, cost: q.cost,
    startDay: q.startDay, untilDay: q.untilDay,
    startTxt: q.startTxt, untilTxt: q.untilTxt, msg: '✔ ' + text };
}
/* 主攻带来的来客增量（单一出口）：只在主攻管期内、且当天这
 * 家店真有活动在办（活动账认下的那场）时才有，至多多 0.5 个
 * 百分点；活动越对这类客人的胃口，多得越接近上限。没选、
 * 没到日子、已到期、没活动、关店一律恒 0。集成处与活动账
 * 的来客差额相加、共用同一个总上限，不要另乘。 */
function mktFunnelFocusBonus(storeOrId, day) {
  var st = _mfPeek();
  if (!st || !st.focus) return 0;
  var d = (day == null) ? _mfDay() : Math.round(_mfNum(day, 0, 100000, _mfDay()));
  if (d < st.focus.startDay || d > st.focus.untilDay) return 0;
  var store = (storeOrId && typeof storeOrId === 'object') ? storeOrId : _mfStoreById(storeOrId);
  if (!store || _mfBadId(store.id) || !_mfOpen(store)) return 0;
  var winner = null;
  try {
    if (typeof mktLedgerWinnerOf === 'function') winner = mktLedgerWinnerOf(store, d);
  } catch (e) { winner = null; }
  if (!winner) return 0;
  var ty = _mfHas(_mfTypes, winner.type) ? _mfTypes[winner.type] : { fit: {} };
  var fit = (ty.fit[st.focus.segment] != null) ? ty.fit[st.focus.segment] : 1;
  /* 对胃口的活动吃满上限，不对胃口的也多招一点：0.55–1.0 份 */
  var score = Math.max(0.55, Math.min(1, 0.55 + (fit - 0.65) * 0.5625));
  return _mfRound(Math.min(_mfParams.focusBonusCap, _mfParams.focusBonusCap * score), 4);
}
/* 日界/懒结算：主攻到期提醒一次，重复调不重复记；没选过
 * 主攻直接返回不落键。 */
function mktFunnelTick(day) {
  var out = { focusExpired: 0 };
  if (!_mfHasState()) return out;
  var today = (day == null) ? _mfDay() : Math.round(_mfNum(day, 0, 100000, _mfDay()));
  var st = _mfEnsure();
  if (!st || !st.focus) return out;
  if (today > st.focus.untilDay && !st.focus.expiredNotified) {
    st.focus.expiredNotified = 1;
    out.focusExpired++;
    var seg = _mfSegment(st.focus.segment);
    _mfLog(st, st.focus.untilDay + 1, '主攻' + (seg ? seg.name : '') + '客人的定向投放到期了（管到'
      + _mfDate(st.focus.untilDay) + '），活动招客回到寻常样子；下一场想主攻哪类客人，再定一次。');
  }
  return out;
}

/* ---------- 界面卡 ---------- */
function _mfPct(x, digits) {
  return _mfRound((x || 0) * 100, digits == null ? 1 : digits) + '%';
}
function _mfBtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);' + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _mfInputStyle() {
  return 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);width:118px;box-sizing:border-box;';
}
function mktFunnelCardHTML() {
  mktFunnelTick();
  var v = mktFunnelView();
  var msg = _mfMsg;
  _mfMsg = '';
  var t = v.overall.total;
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + val + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var kpis = mktFunnelKpis().map(function (r) { return kpi(r[0], _mfEsc(r[1]), _mfEsc(r[2])); }).join('');
  /* 四步条：每一步留下多少人、比上一步留住几成 */
  var stageMax = Math.max(1, t.seen);
  var stages = v.overall.stages.map(function (s, i) {
    var prev = i === 0 ? null : v.overall.stages[i - 1].count;
    var keep = prev ? ' · 留住上一步的 ' + _mfPct(s.count / prev, 0) : '';
    return '<div style="display:flex;align-items:center;gap:8px;font-size:12px;font-weight:700;line-height:1.7">'
      + '<span style="min-width:64px">' + _mfEsc(s.name) + '</span>'
      + '<span style="flex:1;height:12px;border:1px solid var(--line,#888);border-radius:6px;overflow:hidden" aria-hidden="true">'
      + '<span style="display:block;height:100%;width:' + Math.max(1, Math.round(s.count / stageMax * 100)) + '%;background:var(--acc,#2e7d5b)"></span></span>'
      + '<span>约 ' + s.count.toLocaleString('zh-CN') + ' 人' + keep + '</span></div>';
  }).join('');
  var segRows = v.overall.segments.map(function (s) {
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _mfEsc(s.name) + '客人</b> <span class="pill">下单约 ' + s.ordered.toLocaleString('zh-CN')
      + ' 单 · 多招来的约 ' + s.freshOrders.toLocaleString('zh-CN') + ' 单</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + '看见约 ' + s.seen.toLocaleString('zh-CN') + ' 人 → 点开 ' + _mfPct(s.clickRate, 0)
      + ' → 到店 ' + _mfPct(s.visitRate, 0) + ' → 下单 ' + _mfPct(s.orderRate, 0)
      + '；下单里本来就会来的约 ' + s.wouldComeOrders.toLocaleString('zh-CN') + ' 单。'
      + _mfEsc(s.trait) + '。</div></div>';
  }).join('');
  var groupRows = v.groups.map(function (g) {
    return '<div style="font-size:11.5px;font-weight:700;line-height:1.7;padding:5px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _mfEsc(g.type) + '活动 · ' + _mfEsc(g.channelName) + '</b>（' + g.count + ' 场，花费 '
      + _mfMoney(g.spend) + '）：看见约 ' + g.total.seen.toLocaleString('zh-CN')
      + ' 人 → 点开约 ' + g.total.clicked.toLocaleString('zh-CN')
      + ' → 到店约 ' + g.total.visited.toLocaleString('zh-CN')
      + ' → 下单约 ' + g.total.ordered.toLocaleString('zh-CN') + ' 单'
      + (g.total.costPerFreshOrder != null
        ? '，多招来一位下单客人约花 ' + _mfMoney(g.total.costPerFreshOrder) : '')
      + '。</div>';
  }).join('');
  /* 待结算：每场摆真实花费输入框与结算按钮，点按真扣钱 */
  var settleFields = [
    ['discount', '优惠让利 ¥'], ['fulfillment', '多花的履约钱 ¥'], ['media', '投放钱 ¥'],
    ['grossMarginGain', '多出来的毛利 ¥'], ['baseline', '本来就会有的那截 ¥'],
    ['cannibalization', '熟客享掉的优惠 ¥'],
  ];
  var settleRows = v.pendingSettle.map(function (c) {
    var inputs = settleFields.map(function (f) {
      return '<label style="font-size:11.5px;font-weight:700">' + f[1]
        + '<input type="number" min="0" step="1" value="0" data-mf-in="' + _mfEsc(c.id) + '|' + f[0]
        + '" style="' + _mfInputStyle() + '"></label>';
    }).join('');
    return '<div style="padding:8px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _mfEsc(c.name) + '</b> <span class="pill">' + (c.ended ? '已办完，等结算' : '还在办') + '</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + _mfEsc(c.type) + '活动 · ' + _mfEsc(c.channelName) + ' · 预算 ' + _mfMoney(c.budget)
      + ' · ' + _mfEsc(c.startTxt) + '至' + _mfEsc(c.endTxt)
      + (c.storeCount ? ' · ' + c.storeCount + ' 家店' : ' · 全部门店')
      + '。把真实花费填好再结算，没花完的预算退回渠道桶。</div>'
      + '<div>' + inputs + '</div>'
      + '<button class="actBtn" data-mf-settle="' + _mfEsc(c.id) + '" style="' + _mfBtnStyle(true)
      + '">按真实花费结算「' + _mfEsc(c.name) + '」</button></div>';
  }).join('');
  /* 门店申请：待审批的批准/驳回，新申请当场递 */
  var reqRows = v.pendingRequests.map(function (r) {
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<div style="font-size:12px;font-weight:700;line-height:1.7">'
      + _mfEsc(r.storeName) + '向' + _mfEsc(_mfChannelName(r.channel))
      + '桶申请 ' + _mfMoney(r.amount) + ' 本地活动额度'
      + (r.reason ? '（' + _mfEsc(r.reason) + '）' : '') + '，等审批。</div>'
      + '<button class="actBtn" data-mf-req-approve="' + _mfEsc(r.id) + '" style="' + _mfBtnStyle(true)
      + '">批准这笔额度 · ' + _mfMoney(r.amount) + '</button>'
      + '<button class="actBtn" data-mf-req-reject="' + _mfEsc(r.id) + '" style="' + _mfBtnStyle(false)
      + '">驳回</button></div>';
  }).join('');
  var storeOpts = v.stores.map(function (s) {
    return '<option value="' + _mfEsc(String(s.id)) + '">' + _mfEsc(s.name) + '</option>';
  }).join('');
  var channelOpts = Object.keys(_mfChannels).map(function (k) {
    return '<option value="' + k + '">' + _mfChannels[k].name + '桶</option>';
  }).join('');
  var reqForm = v.stores.length
    ? '<div style="padding:8px 0"><div style="font-size:12px;font-weight:800">门店申请本地活动额度</div>'
      + '<label style="font-size:11.5px;font-weight:700">门店 <select data-mf-req-field="storeId" style="'
      + _mfInputStyle() + 'width:auto">' + storeOpts + '</select></label>'
      + '<label style="font-size:11.5px;font-weight:700">从哪个桶出 <select data-mf-req-field="channel" style="'
      + _mfInputStyle() + 'width:auto">' + channelOpts + '</select></label>'
      + '<label style="font-size:11.5px;font-weight:700">申请额度 ¥<input type="number" min="0" step="1" value="10000" data-mf-req-field="amount" style="'
      + _mfInputStyle() + '"></label>'
      + '<label style="font-size:11.5px;font-weight:700">办什么 <input type="text" value="" placeholder="如商圈周年庆" data-mf-req-field="reason" style="'
      + _mfInputStyle() + 'width:160px"></label>'
      + '<button class="actBtn" data-mf-req-submit="1" style="' + _mfBtnStyle(true)
      + '">递交门店申请</button></div>'
    : '<div style="font-size:12px;color:var(--mut);font-weight:700">眼下没有营业中的门店，门店申请等门店开起来再递。</div>';
  /* 定向主攻：五类客人五选一 */
  var focusStatus = (v.focus && !v.focus.expired)
    ? '<div style="font-size:12px;font-weight:700;line-height:1.7">下一场主攻<b>' + _mfEsc(v.focus.name)
      + '客人</b>，' + _mfEsc(v.focus.startTxt) + '起管到' + _mfEsc(v.focus.untilTxt)
      + '；这段时间办的活动招客至多多 0.5%，没办活动的日子一分不变。管期内不换，到期后再选。</div>'
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.7">还没定主攻。选一类客人，下一场活动就照着他们的喜好招呼，招客至多多 0.5%；没选时活动照寻常样子办，一分不变。</div>';
  var focusBtns = _mfSegments.map(function (s) {
    var hot = !!(v.focus && !v.focus.expired && v.focus.segment === s.id);
    var label = '主攻' + s.name + '客人 · 花 ' + _mfMoney(_mfParams.focusCost)
      + ' · 明日起管 ' + _mfParams.focusDays + ' 天';
    if (v.focus && !v.focus.expired) {
      return '<button class="actBtn" disabled aria-pressed="' + (hot ? 'true' : 'false') + '" style="'
        + _mfBtnStyle(hot) + '">' + (hot ? '✔ ' : '✕ ') + _mfEsc(label) + '</button>';
    }
    return '<button class="actBtn" data-mf-focus="' + s.id + '" aria-pressed="false" style="'
      + _mfBtnStyle(false) + '">' + _mfEsc(label) + '</button>';
  }).join('');
  return '<div class="miniCard glass" id="mktFunnelCard" style="margin-bottom:12px"><h4>活动招客 · 谁被招来了</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">客人不是一下子涌进来的：先看见活动，再点开细看，然后走进店里，最后下单付款。同一张券摆在五类客人面前反应不一样——价格敏感的见优惠动心，忠诚的本来就常来，高收入的图新鲜，低频的能被唤醒，高频的下单多却大半本来就会来。'
    + _mfEsc(v.basisTxt) + '</div>'
    + '<div class="toolRow"><span class="cnt mktFunnelMsg">' + _mfEsc(msg) + '</span></div>'
    + '<div style="margin:8px 0">' + stages + '</div>'
    + segRows
    + (groupRows ? '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">每类活动各招来多少</div>' + groupRows + '</div>' : '')
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">待结算的活动</div>'
    + (settleRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">眼下没有等结算的活动。活动开办后摆在这里，办完填真实花费结算。</div>')
    + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">门店申请额度</div>'
    + reqRows + reqForm + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">下一场活动主攻哪类客人</div>'
    + focusStatus + '<div>' + focusBtns + '</div></div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) { return _mfEsc(_mfDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _mfConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function mktFunnelBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _mfMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-mf-settle]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-mf-settle');
      var actuals = {};
      root.querySelectorAll('[data-mf-in]').forEach(function (inp) {
        var parts = String(inp.getAttribute('data-mf-in') || '').split('|');
        if (parts[0] === String(id)) actuals[parts[1]] = inp.value;
      });
      var cleaned = _mfCleanActuals(actuals);
      if (!cleaned) { done('真实花费得填不小于零的数，核对好了再结算，一分没动。'); return; }
      var total = cleaned.discount + cleaned.fulfillment + cleaned.media;
      if (!_mfConfirm('按真实花费 ' + _mfMoney(total) + ' 结算这场活动（让利 ' + _mfMoney(cleaned.discount)
        + '、履约 ' + _mfMoney(cleaned.fulfillment) + '、投放 ' + _mfMoney(cleaned.media)
        + '），钱从账上真扣，确认吗？')) return;
      var run = function (opts) { return mktFunnelSettleDo(id, cleaned, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _mfConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mf-req-approve]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!_mfConfirm('批准这笔门店额度，从渠道桶里圈住这笔钱，确认吗？')) return;
      var r = mktFunnelDecideRequestDo(b.getAttribute('data-mf-req-approve'), true);
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mf-req-reject]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!_mfConfirm('驳回这笔门店申请，渠道桶一分不占，确认吗？')) return;
      var r = mktFunnelDecideRequestDo(b.getAttribute('data-mf-req-reject'), false);
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mf-req-submit]').forEach(function (b) {
    b.addEventListener('click', function () {
      var fields = {};
      root.querySelectorAll('[data-mf-req-field]').forEach(function (inp) {
        fields[inp.getAttribute('data-mf-req-field')] = inp.value;
      });
      var r = mktFunnelStoreRequestDo({
        storeId: fields.storeId, channel: fields.channel,
        amount: fields.amount, reason: fields.reason,
      });
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mf-focus]').forEach(function (b) {
    b.addEventListener('click', function () {
      var segmentId = b.getAttribute('data-mf-focus');
      var q = mktFunnelFocusQuote(segmentId);
      if (!q.ok || !q.can) { done(q.msg || q.reason); return; }
      if (!_mfConfirm('下一场活动主攻' + q.name + '客人，花 ' + _mfMoney(q.cost)
        + ' 做调研与定向投放，' + q.startTxt + '起管到' + q.untilTxt
        + '，这段时间办的活动招客至多多 0.5%。确认吗？')) return;
      var run = function (opts) { return mktFunnelFocusPick(segmentId, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _mfConfirm(r.msg + '\n确认要办吗？')) r = run({ founderConfirmed: true });
      done(r && r.msg);
    });
  });
}
/* 品牌营销中心页挂载：把活动招客卡摆到眼前，按钮点完重画。 */
function mktFunnelMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="mktFunnelBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#mktFunnelBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = mktFunnelCardHTML();
    mktFunnelBind(box, draw);
  };
  draw();
}
