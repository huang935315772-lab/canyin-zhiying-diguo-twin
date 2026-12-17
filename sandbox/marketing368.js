/* ================= 这回活动值不值（sandbox/marketing368.js）v3.68 =================
 * 营销线一步：活动办完、券到期、会员日过完，老板回头看一
 * 眼——这回到底值不值。花了多少、来了多少人、其中多少是
 * 本来就会来的、让利与履约各占多少，摆在同一张卡上对照，
 * 再亲手定去留：继续照办、缩小再办、还是停掉不办了。
 *   ① 只读现账，不另造数：活动读营销活动账（mktLedgerView
 *      的结算与复盘现账）、券读优惠券账（couponView 的到
 *      期复盘）、会员读会员账（memberDeep336View 的办完
 *      复盘与会员家底），三本账都守卫读取，读不到就明说
 *      暂缺。哪本账没记的数——比如活动账只记了新客人数
 *      与自然消费的钱、没记总来客与本来就会来的人数——
 *      就明说暂缺，绝不拿别的数凑一个增量出来。券与会
 *      员那两本的核销、多回来的人是按平日估的约数，卡
 *      面照实标「约」，不冒充逐单对出来的真账；
 *   ② 让利与履约拆开摆：每一件都拆成让利（其中本来就
 *      会来的人享掉、白让的那截单标）、多花的履约钱、
 *      投放与发放的钱三笔，加起来是这回真花的钱；活动
 *      期多出的毛利扣掉本来就会有的自然消费、再扣这三
 *      笔，剩下的挣亏与回报率都读各本账自己算好的现
 *      数，这里不重算一遍、更不另造来客系数——这张卡
 *      对来客与营收一分影响都没有；
 *   ③ 定去留只记决定、不扣钱（二选一选了这一条，写清
 *      缘由）：活动、券、会员日的钱早在各自账里真扣过
 *      了，这里再扣一笔调研费就是同一件事收两遍钱，所
 *      以定去留只在 GAME.state.cross.marketing368 记下
 *      决定、定那天账上的数与日子，不动公司现金、不改
 *      活动现账、不替老板把活动停掉或续上——真要再办
 *      或停办，去各自那张卡亲手办。同一件定过去留，隔
 *      十四天再改，免得今天说停明天又说办、自己跟自己
 *      打架；还没结算、还没到期的先不定，挣亏没算清就
 *      定去留是拍脑袋，婉拒且零副作用；
 *   ④ 回看对照只读现账：近一个月办完的与再往前一个月
 *      办完的，花费与挣亏摆在一起；定过去留的，把定那
 *      天记下的数与今天账上的数对照，账没变就明说没
 *      变，那件已不在最近名单里就明说、定那天的数还
 *      在。不另记一份经营账。
 * 状态挂 GAME.state.cross.marketing368（随全量克隆进存
 * 档，格式仍为 1），懒种子：只看卡、看现状都不落键，第
 * 一次真定去留才落键；旧档没有这一格照常打开。文案只写
 * 游戏世界里的事，日期一律年月日，按钮不小于 44px、带
 * 字带形，深玻璃面板浮在城市之上。
 * 集成（集成组）：
 *   - 拼入顺序：排在 marketing-ledger-ops.js、coupon-ops.js、
 *     member-deep-ops.js 之后（三本账都守卫读取，未拼入
 *     也不报错：读不到的那本明说暂缺，定去留无从下手
 *     时婉拒、零副作用）；拼版清单加本文件一块，并同步
 *     twin 仓库 sandbox/ 镜像再拼版；
 *   - 挂载：品牌营销中心页在营销活动账卡与优惠券卡之后
 *     加 marketing368Mount(el, rerender) 一行（rerender
 *     为整页重画回调，不给则卡内自重画）；或
 *     marketing368CardHTML() 摆卡 + marketing368Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 marketing368Restore(存档里的
 *     cross.marketing368，旧档传 undefined 清残留），与
 *     mktLedgerRestore/couponRestore 同处调用；只读看现
 *     状调 marketing368View()。动作入口：
 *     marketing368Decide(key, decision) 定去留（key 取
 *     marketing368View().rows[].key，decision 为 keep /
 *     shrink / stop），或统一走 marketing368Act('decide',
 *     { key: key, decision: decision })。没有日界动作，
 *     不用接时间推进；来客那截仍只经营销活动账一处，
 *     本文件不提供任何来客加成。
 * 函数名查重：marketing368 / _marketing368 前缀在 sandbox
 * 内无重名（2026-12-17 grep 核过）。 */
var _marketing368Params = {
  recentCap: 6,              /* 最近办的摆六件，再多去各本账里看 */
  histCap: 24,               /* 定过去留的记录留最近二十四条 */
  decisionCap: 60,           /* 去留决定至多记六十件，旧的先腾 */
  cooldownDays: 14,          /* 同一件定过去留，隔这么久再改 */
  windowDays: 30,            /* 回看对照：近一个月对再往前一个月 */
};
var _marketing368Decisions = [
  { id: 'keep', name: '继续照办', mark: '▶',
    when: '这回挣着了，下回照这个样子再办' },
  { id: 'shrink', name: '缩小再办', mark: '◐',
    when: '人是来了，可让利太厚，下回少花点、挑准人再办' },
  { id: 'stop', name: '停掉不办了', mark: '■',
    when: '热闹没换成钱，这类活动先停，钱留给别的用处' },
];
var _marketing368Msg = '';

/* ---------- 小工具 ---------- */
function _marketing368Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _marketing368Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
/* 读现账的数：读不到、不是数、离谱大，一律当暂缺，不编 */
function _marketing368ReadNum(v, cap) {
  if (v == null || v === '' || typeof v === 'boolean') return null;
  var n = +v;
  if (!isFinite(n) || Math.abs(n) > (cap || 1e9)) return null;
  return Math.round(n);
}
function _marketing368BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _marketing368KeyOk(key) {
  return typeof key === 'string' &&
    /^(mkt|cpn|md):[A-Za-z0-9_-]{1,40}$/.test(key);
}
function _marketing368Day() {
  try { var _d = +GAME.state.time.day; if (isFinite(_d) && _d >= 1 && _d <= 100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _marketing368Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _marketing368Money(yuan) {
  return '¥' + Math.round(yuan || 0).toLocaleString('zh-CN');
}
function _marketing368People(n) {
  return Math.round(n || 0).toLocaleString('zh-CN') + ' 人';
}
function _marketing368DecisionOf(id) {
  var found = null;
  _marketing368Decisions.forEach(function (d) { if (d.id === id) found = d; });
  return found;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _marketing368HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.marketing368 &&
      typeof GAME.state.cross.marketing368 === 'object' &&
      !Array.isArray(GAME.state.cross.marketing368));
  } catch (e) { return false; }
}
function _marketing368Blank(today) {
  return { v: 1, seq: 0, startedDay: today, decisions: {}, history: [],
    stats: { decided: 0, keep: 0, shrink: 0, stop: 0 } };
}
function _marketing368CleanSnapshot(raw) {
  var s = (raw && typeof raw === 'object' && !Array.isArray(raw)) ? raw : {};
  return {
    spent: _marketing368ReadNum(s.spent, 1e9),
    came: _marketing368ReadNum(s.came, 1e8),
    fresh: _marketing368ReadNum(s.fresh, 1e8),
    wouldCome: _marketing368ReadNum(s.wouldCome, 1e8),
    net: _marketing368ReadNum(s.net, 1e9),
  };
}
/* 坏档清洗：认不出的活动与决定、未来日子、天文数、多余格
 * 子一律收回界内。只清洗已有状态，不给旧档添格。 */
function _marketing368Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _marketing368Day();
  var clampDay = function (v) {
    return Math.min(today, Math.round(_marketing368Num(v, 0, 100000, 0)));
  };
  st.v = 1;
  st.seq = Math.round(_marketing368Num(st.seq, 0, 1000000, 0));
  st.startedDay = clampDay(st.startedDay);
  var decisions = {};
  var rawDec = (st.decisions && typeof st.decisions === 'object' &&
    !Array.isArray(st.decisions)) ? st.decisions : {};
  Object.keys(rawDec).forEach(function (key) {
    var raw = rawDec[key];
    if (!_marketing368KeyOk(key) || !raw || typeof raw !== 'object' ||
        Array.isArray(raw) || !_marketing368DecisionOf(raw.decision)) return;
    var day = clampDay(raw.day);
    if (!day) return;
    decisions[key] = {
      key: key,
      kind: ['活动', '优惠券', '会员'].indexOf(raw.kind) >= 0 ? raw.kind : '活动',
      name: String(raw.name || '').slice(0, 60),
      decision: raw.decision, day: day,
      snapshot: _marketing368CleanSnapshot(raw.snapshot),
    };
  });
  /* 记满了先腾定得最早的，眼下还热乎的决定不顶掉 */
  var keys = Object.keys(decisions).sort(function (a, b) {
    return decisions[b].day - decisions[a].day;
  });
  if (keys.length > _marketing368Params.decisionCap) {
    keys.slice(_marketing368Params.decisionCap).forEach(function (k) {
      delete decisions[k];
    });
  }
  st.decisions = decisions;
  st.history = (Array.isArray(st.history) ? st.history : [])
    .filter(function (x) {
      return x && typeof x === 'object' && x.text &&
        _marketing368KeyOk(x.key) && _marketing368DecisionOf(x.decision);
    })
    .slice(0, _marketing368Params.histCap)
    .map(function (x) {
      return { day: clampDay(x.day), key: x.key,
        name: String(x.name || '').slice(0, 60),
        decision: x.decision, text: String(x.text).slice(0, 300),
        spent: _marketing368ReadNum(x.spent, 1e9),
        net: _marketing368ReadNum(x.net, 1e9) };
    });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    decided: Math.round(_marketing368Num(stats.decided, 0, 100000, 0)),
    keep: Math.round(_marketing368Num(stats.keep, 0, 100000, 0)),
    shrink: Math.round(_marketing368Num(stats.shrink, 0, 100000, 0)),
    stop: Math.round(_marketing368Num(stats.stop, 0, 100000, 0)),
  };
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'startedDay', 'decisions', 'history', 'stats']
        .indexOf(k) < 0) {
      delete st[k];
    }
  });
  return st;
}
function _marketing368Peek() {
  if (!_marketing368HasState()) return null;
  try { return _marketing368Clean(JSON.parse(JSON.stringify(GAME.state.cross.marketing368))); }
  catch (e) { return null; }
}
function _marketing368Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_marketing368HasState()) {
    GAME.state.cross.marketing368 = _marketing368Blank(_marketing368Day());
  }
  return _marketing368Clean(GAME.state.cross.marketing368);
}
/* 读档后以存档为准：传存档里的 marketing368，旧档传
 * undefined 删掉残留，不串档。 */
function marketing368Restore(saved) {
  if (arguments.length === 0) return _marketing368Peek();
  _marketing368Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.marketing368 =
      _marketing368Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.marketing368;
  }
  return _marketing368Peek();
}

/* ---------- 三本现账：守卫读取，读不到明说暂缺 ---------- */
/* 每一件统一摆成一行：花了多少、来了多少、其中本来就会
 * 来多少、让利与履约各多少、挣亏多少。哪本账没记的数留
 * 空并记进 missing，卡面明说暂缺，绝不凑数。 */
function _marketing368RowBase(key, kind, name, statusTxt, startDay, endDay) {
  return {
    key: key, kind: kind, name: name, statusTxt: statusTxt,
    startDay: startDay, endDay: endDay,
    startTxt: startDay ? _marketing368Date(startDay) : '',
    endTxt: endDay ? _marketing368Date(endDay) : '',
    settled: false, approx: false, budget: null, spent: null,
    discount: null, cannibalization: null, fulfillment: null,
    media: null, mediaName: '投放', baselineYuan: null,
    grossGain: null, net: null, roi: null,
    came: null, cameName: '来了', fresh: null, freshName: '多招来的',
    wouldCome: null, newCustomers: null,
    cameSoFar: null, freshSoFar: null, discountSoFar: null,
    missing: [], basisTxt: '', verdictTxt: '', hintTxt: '',
    decision: null, canDecide: false, decideTxt: '',
  };
}
function _marketing368FinishRow(row) {
  if (row.settled && row.net != null) {
    var roiTxt = row.roi == null ? ''
      : '，回报率 ' + Math.round(row.roi * 1000) / 10 + '%';
    row.verdictTxt = row.net > 0
      ? '这回值：真挣了 ' + _marketing368Money(row.net) + roiTxt + '。'
      : row.net < 0
        ? '这回不值：亏了 ' + _marketing368Money(-row.net) + roiTxt +
          '，热闹没换成钱。'
        : '这回不赚不亏，钱花了个平手' + roiTxt + '。';
    row.hintTxt = row.net > 0
      ? '账上是挣的，继续照办不亏；想再多挣，看看让利那截还能不能收一收。'
      : row.net < 0
        ? '账上是亏的：要么缩小、挑准人再办，要么停掉，别照原样再花一遍。'
        : '平手最磨人：缩小一点试试，或者把钱挪去别处。';
  } else if (!row.settled) {
    row.verdictTxt = '还没办完，挣亏暂缺，办完结算了再看值不值。';
    row.hintTxt = '眼下先盯着办，别急着定去留。';
  } else {
    row.verdictTxt = '挣亏这本账没记清，暂缺，先不定性。';
    row.hintTxt = '数没记清之前，照原样再办一遍要慎重。';
  }
  return row;
}
/* 营销活动账：结算/复盘的读归因现账，在办的只摆预算与日
 * 子。这本账记了新客人数与自然消费的钱，没记总来客、也
 * 没记本来就会来的人数——那两样明说暂缺。 */
function _marketing368LedgerRows(today) {
  var out = { present: false, engaged: false, rows: [] };
  var view = null;
  try {
    if (typeof mktLedgerView === 'function') view = mktLedgerView();
  } catch (e) { view = null; }
  if (!view || !Array.isArray(view.campaigns)) return out;
  out.present = true;
  out.engaged = !!view.engaged;
  view.campaigns.forEach(function (c) {
    if (!c || _marketing368BadId(c.id)) return;
    var key = 'mkt:' + String(c.id).slice(0, 40);
    if (!_marketing368KeyOk(key)) return;
    var startDay = _marketing368ReadNum(c.startDay, 100000) || 0;
    var endDay = _marketing368ReadNum(c.endDay, 100000) || 0;
    var settled = (c.status === '结算' || c.status === '复盘') &&
      c.attribution && typeof c.attribution === 'object';
    var running = (c.status === '排期' || c.status === '执行') &&
      startDay && today >= startDay && today <= endDay;
    if (!settled && !running) return;
    var row = _marketing368RowBase(key, '活动',
      String(c.name || '未命名活动').slice(0, 60),
      settled ? (c.status === '复盘' ? '已复盘' : '已结算') : '在办',
      startDay, endDay);
    row.budget = _marketing368ReadNum(c.budget, 1e9);
    if (settled) {
      var att = c.attribution;
      row.settled = true;
      row.spent = _marketing368ReadNum(att.totalCost, 1e9);
      row.discount = _marketing368ReadNum(att.discount, 1e9);
      row.cannibalization = _marketing368ReadNum(att.cannibalization, 1e9);
      row.fulfillment = _marketing368ReadNum(att.fulfillment, 1e9);
      row.media = _marketing368ReadNum(att.media, 1e9);
      row.baselineYuan = _marketing368ReadNum(att.baseline, 1e9);
      row.grossGain = _marketing368ReadNum(att.grossMarginGain, 1e9);
      row.net = _marketing368ReadNum(att.incremental, 1e9);
      row.roi = (att.roi == null || !isFinite(+att.roi)) ? null : +att.roi;
      row.newCustomers = _marketing368ReadNum(att.newCustomers, 1e8);
      row.missing.push('总来客人数', '本来就会来的人数');
      row.basisTxt = '数是活动结算账上记的；这本账只记了新客人数与' +
        '自然消费的钱，总来客与本来就会来的人数没记，暂缺不凑。';
    } else {
      row.missing.push('真花的钱', '来了多少人', '挣亏');
      row.basisTxt = '活动还在办，眼下只看得见预算；花了多少、来了' +
        '多少人，结算时才记，暂缺。';
    }
    out.rows.push(_marketing368FinishRow(row));
  });
  return out;
}
/* 优惠券账：到期的读复盘现账（核销、多招来的单、本来就
 * 会来用的单、白让利都记着），在发的只摆眼下约数。核销
 * 是按平日估的约数，照实标约。 */
function _marketing368CouponRows(today) {
  var out = { present: false, engaged: false, rows: [] };
  var view = null;
  try {
    if (typeof couponView === 'function') view = couponView();
  } catch (e) { view = null; }
  if (!view || !Array.isArray(view.batches)) return out;
  out.present = true;
  out.engaged = !!view.engaged;
  view.batches.forEach(function (b) {
    if (!b || _marketing368BadId(b.id)) return;
    var key = 'cpn:' + String(b.id).slice(0, 40);
    if (!_marketing368KeyOk(key)) return;
    var startDay = _marketing368ReadNum(b.startDay, 100000) || 0;
    var endDay = _marketing368ReadNum(b.endDay, 100000) || 0;
    var name = String(b.label || '优惠券').slice(0, 30) + '发给' +
      String(b.audienceName || '') + '客人';
    var row = _marketing368RowBase(key, '优惠券', name,
      b.status === '已到期' ? '已到期' : '在发', startDay, endDay);
    row.approx = true;
    row.mediaName = '发放费';
    row.cameName = '核销了约';
    row.freshName = '真多招来的约';
    if (b.status === '已到期' && b.review) {
      var r = b.review;
      row.settled = true;
      row.spent = _marketing368ReadNum(r.totalCost, 1e9);
      row.discount = _marketing368ReadNum(r.discount, 1e9);
      row.cannibalization = _marketing368ReadNum(r.cannibalization, 1e9);
      row.fulfillment = _marketing368ReadNum(r.fulfillment, 1e9);
      row.media = _marketing368ReadNum(r.issueFee, 1e9);
      row.grossGain = _marketing368ReadNum(r.grossGain, 1e9);
      row.net = _marketing368ReadNum(r.net, 1e9);
      row.roi = (r.roi == null || !isFinite(+r.roi)) ? null : +r.roi;
      row.came = _marketing368ReadNum(r.redeemed, 1e8);
      row.fresh = _marketing368ReadNum(r.freshOrders, 1e8);
      row.wouldCome = _marketing368ReadNum(r.wouldComeOrders, 1e8);
      row.basisTxt = String(r.basisTxt || '核销与增量单是按平日估的约数。')
        .slice(0, 200);
    } else if (b.status !== '已到期') {
      row.cameSoFar = _marketing368ReadNum(b.redeemedSoFar, 1e8);
      row.freshSoFar = _marketing368ReadNum(b.freshSoFar, 1e8);
      row.discountSoFar = _marketing368ReadNum(b.discountSoFar, 1e9);
      row.missing.push('真花的钱', '挣亏');
      row.basisTxt = '券还在发，眼下核销是按平日估的约数；到期后' +
        '才算得清这批券挣没挣，暂缺。';
    } else {
      return;
    }
    out.rows.push(_marketing368FinishRow(row));
  });
  return out;
}
/* 会员账：办完的读复盘现账（多回来的人、让利、履约、备
 * 货宣传都记着），在办的只摆眼下约数。这本账记的是多回
 * 来的人，本来就会来的人数没记，明说暂缺。会员家底（总
 * 数、活跃、沉睡）一并读，读不到明说暂缺。 */
function _marketing368MemberRows(today) {
  var out = { present: false, engaged: false, rows: [], book: null };
  var view = null;
  try {
    if (typeof memberDeep336View === 'function') view = memberDeep336View();
  } catch (e) { view = null; }
  if (!view || !Array.isArray(view.campaigns)) return out;
  out.present = true;
  out.engaged = !!view.engaged;
  var book = (view.book && typeof view.book === 'object') ? view.book : null;
  out.book = {
    total: book ? _marketing368ReadNum(book.total, 1e8) : null,
    activeTotal: book ? _marketing368ReadNum(book.activeTotal, 1e8) : null,
    sleepTotal: book ? _marketing368ReadNum(book.sleepTotal, 1e8) : null,
  };
  view.campaigns.forEach(function (c) {
    if (!c || _marketing368BadId(c.id)) return;
    var key = 'md:' + String(c.id).slice(0, 40);
    if (!_marketing368KeyOk(key)) return;
    var startDay = _marketing368ReadNum(c.startDay, 100000) || 0;
    var endDay = _marketing368ReadNum(c.endDay, 100000) || 0;
    var name = String(c.kindName || '会员活动').slice(0, 30) +
      (c.channelName ? '（' + String(c.channelName).slice(0, 20) + '）' : '');
    var row = _marketing368RowBase(key, '会员', name,
      c.status === '已办完' ? '已办完' : '在办', startDay, endDay);
    row.approx = true;
    row.mediaName = c.kind === 'recall' ? '招呼与回店券' : '备货宣传';
    row.freshName = '多回来约';
    row.budget = _marketing368ReadNum(c.budget, 1e9);
    if (c.status === '已办完' && c.review) {
      var r = c.review;
      row.settled = true;
      row.spent = _marketing368ReadNum(r.totalCost, 1e9);
      row.discount = _marketing368ReadNum(r.concession, 1e9);
      row.fulfillment = _marketing368ReadNum(r.fulfill, 1e9);
      row.media = _marketing368ReadNum(r.upfront, 1e9);
      row.grossGain = _marketing368ReadNum(r.grossGain, 1e9);
      row.net = _marketing368ReadNum(r.net, 1e9);
      row.roi = (r.roi == null || !isFinite(+r.roi)) ? null : +r.roi;
      row.fresh = _marketing368ReadNum(r.people, 1e8);
      row.missing.push('总来客人数', '本来就会来的人数');
      row.basisTxt = String(r.basisTxt || '多回来的人是按会员平日的样子估的约数。')
        .slice(0, 200) + '本来就会来的人数这本账没记，暂缺不凑。';
    } else if (c.status !== '已办完') {
      row.freshSoFar = _marketing368ReadNum(c.peopleSoFar, 1e8);
      row.missing.push('真花的钱', '挣亏');
      row.basisTxt = '这一期还在办，眼下多回来的人是按平日估的约数；' +
        '办完后才算得清挣没挣，暂缺。';
    } else {
      return;
    }
    out.rows.push(_marketing368FinishRow(row));
  });
  return out;
}
/* 三本账合起来看：最近的在前。合计只加各本账自己记的
 * 数，摆在一起对照，不是一笔新账、更不重复扣钱。 */
function _marketing368Collect(today) {
  var ledger = _marketing368LedgerRows(today);
  var coupon = _marketing368CouponRows(today);
  var member = _marketing368MemberRows(today);
  var all = ledger.rows.concat(coupon.rows).concat(member.rows);
  all.sort(function (a, b) {
    if (a.settled !== b.settled) return a.settled ? 1 : -1;
    return (b.endDay || 0) - (a.endDay || 0);
  });
  return {
    sources: {
      ledger: { present: ledger.present, engaged: ledger.engaged },
      coupon: { present: coupon.present, engaged: coupon.engaged },
      member: { present: member.present, engaged: member.engaged },
    },
    book: member.book,
    all: all,
    settled: all.filter(function (r) { return r.settled; }),
    running: all.filter(function (r) { return !r.settled; }),
  };
}
function _marketing368Totals(settled) {
  var sum = function (field) {
    var total = 0, known = 0;
    settled.forEach(function (r) {
      if (r[field] != null) { total += r[field]; known++; }
    });
    return known ? total : null;
  };
  return {
    count: settled.length,
    spent: sum('spent'), discount: sum('discount'),
    cannibalization: sum('cannibalization'),
    fulfillment: sum('fulfillment'), media: sum('media'),
    net: sum('net'),
    worth: settled.filter(function (r) { return r.net != null && r.net > 0; }).length,
    notWorth: settled.filter(function (r) { return r.net != null && r.net < 0; }).length,
  };
}
/* 回看对照：近一个月办完的对再往前一个月办完的。哪段没
 * 办完的，明说暂缺，不拿零冒充。 */
function _marketing368Compare(settled, today) {
  var win = _marketing368Params.windowDays;
  var seg = function (fromDay, toDay) {
    var rows = settled.filter(function (r) {
      return r.endDay > fromDay && r.endDay <= toDay;
    });
    var t = _marketing368Totals(rows);
    return { count: t.count, spent: t.spent, net: t.net,
      fromTxt: _marketing368Date(fromDay + 1), toTxt: _marketing368Date(toDay) };
  };
  var recent = seg(today - win, today);
  var before = seg(today - win * 2, today - win);
  var segTxt = function (label, s) {
    return s.count
      ? label + '（' + s.fromTxt + '至' + s.toTxt + '）办完 ' + s.count +
        ' 件，花了 ' + (s.spent == null ? '暂缺' : _marketing368Money(s.spent)) +
        '，各本账算下来' +
        (s.net == null ? '挣亏暂缺'
          : s.net >= 0 ? '挣了 ' + _marketing368Money(s.net)
          : '亏了 ' + _marketing368Money(-s.net))
      : label + '（' + s.fromTxt + '至' + s.toTxt + '）没有办完的，暂缺对照';
  };
  return {
    recent: recent, before: before,
    text: segTxt('近一个月', recent) + '；' + segTxt('再往前一个月', before) +
      '。各本账各自算的，摆在一起对照，不是一笔新账。',
  };
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function marketing368View() {
  var today = _marketing368Day();
  var st = _marketing368Peek();
  var got = _marketing368Collect(today);
  var decisions = st ? st.decisions : {};
  var rows = got.all.slice(0, _marketing368Params.recentCap).map(function (row) {
    var dec = decisions[row.key] || null;
    var readyDay = dec ? dec.day + _marketing368Params.cooldownDays : 0;
    row.decision = dec ? {
      decision: dec.decision,
      name: _marketing368DecisionOf(dec.decision).name,
      mark: _marketing368DecisionOf(dec.decision).mark,
      day: dec.day, dateTxt: _marketing368Date(dec.day),
      snapshot: dec.snapshot,
      /* 定那天记下的数与今天账上的数对照 */
      driftTxt: (dec.snapshot.net != null && row.net != null &&
          dec.snapshot.net !== row.net)
        ? '定去留那天记的挣亏是 ' + _marketing368Money(dec.snapshot.net) +
          '，今天账上是 ' + _marketing368Money(row.net) + '，账后来动过。'
        : '定去留那天记下的数与今天账上对得上，账没动过。',
    } : null;
    row.canDecide = row.settled && readyDay <= today;
    row.decideTxt = !row.settled
      ? '还没办完，办完结算了再定去留'
      : readyDay > today
        ? _marketing368Date(readyDay) + '之后再改这件的去留'
        : dec ? '想改主意，现在就可以重新定' : '这件可以定去留了';
    return row;
  });
  var totals = _marketing368Totals(got.settled);
  var compare = _marketing368Compare(got.settled, today);
  var missingSources = [];
  if (!got.sources.ledger.present) missingSources.push('营销活动账');
  if (!got.sources.coupon.present) missingSources.push('优惠券账');
  if (!got.sources.member.present) missingSources.push('会员账');
  var book = got.book;
  var bookTxt = !got.sources.member.present
    ? '会员家底暂缺：会员那本账还没摆到这里。'
    : book && book.total != null
      ? '会员家底：注册会员 ' + _marketing368People(book.total) +
        (book.activeTotal == null ? '，活跃人数暂缺'
          : '，活跃约 ' + _marketing368People(book.activeTotal)) +
        (book.sleepTotal == null ? '，沉睡人数暂缺'
          : '，沉睡约 ' + _marketing368People(book.sleepTotal)) + '。'
      : '会员家底暂缺：会员总数还没记到账上。';
  var text = got.all.length
    ? '最近办的 ' + rows.length + ' 件摆在这里：花了多少、来了多少、' +
      '其中多少是本来就会来的，账上记了的都摆清，没记的明说暂缺。' +
      (totals.count
        ? '办完的共 ' + totals.count + ' 件，其中挣着的 ' + totals.worth +
          ' 件、亏了的 ' + totals.notWorth + ' 件。'
        : '还没有办完的，挣亏暂缺。')
    : '最近还没办过活动、没发过券、没办过会员日，没有可看的账。' +
      '先去办一场，办完回来这里看值不值。';
  if (missingSources.length) {
    text += missingSources.join('、') + '还没摆到这里，那部分的数暂缺。';
  }
  return {
    today: today, dateTxt: _marketing368Date(today), engaged: !!st,
    sources: got.sources, missingSources: missingSources,
    rows: rows, runningCount: got.running.length,
    settledCount: got.settled.length, totals: totals,
    compare: compare, book: book, bookTxt: bookTxt,
    decisionOptions: _marketing368Decisions.map(function (d) {
      return { id: d.id, name: d.name, mark: d.mark, when: d.when };
    }),
    stats: st ? st.stats : { decided: 0, keep: 0, shrink: 0, stop: 0 },
    history: st ? st.history.map(function (h) {
      return { day: h.day, dateTxt: _marketing368Date(h.day), key: h.key,
        name: h.name, decision: h.decision, text: h.text,
        spent: h.spent, net: h.net };
    }) : [],
    text: text,
  };
}
function marketing368Kpis() {
  var v = marketing368View();
  var t = v.totals;
  return [
    ['办完的活动与券', t.count ? t.count + ' 件' : '还没有',
      t.count ? '挣着的 ' + t.worth + ' 件、亏了的 ' + t.notWorth + ' 件'
        : '办完结算后摆在这里'],
    ['这些真花了多少', t.spent == null ? '暂缺' : _marketing368Money(t.spent),
      t.discount == null ? '让利暂缺'
        : '其中让利 ' + _marketing368Money(t.discount) +
          (t.cannibalization == null ? ''
            : '（白让 ' + _marketing368Money(t.cannibalization) + '）')],
    ['算下来挣没挣', t.net == null ? '暂缺'
        : (t.net >= 0 ? '挣了 ' : '亏了 ') + _marketing368Money(Math.abs(t.net)),
      '各本账各自算的，摆在一起对照'],
    ['定过去留的', v.stats.decided ? v.stats.decided + ' 次' : '还没定过',
      v.stats.decided
        ? '继续 ' + v.stats.keep + ' · 缩小 ' + v.stats.shrink +
          ' · 停掉 ' + v.stats.stop
        : '看完账，亲手定一件的去留'],
  ];
}
function marketing368Effect() {
  var v = marketing368View();
  return { engaged: v.engaged, settled: v.settledCount,
    running: v.runningCount, spent: v.totals.spent, net: v.totals.net,
    decided: v.stats.decided };
}

/* ---------- 亲手定去留：只记决定，不扣钱、不改现账 ---------- */
function marketing368Decide(key, decision) {
  var preset = _marketing368DecisionOf(decision);
  if (!preset) {
    return { ok: false, reason: 'decision',
      msg: '去留只有继续照办、缩小再办、停掉不办了三种，选一种再定，一分没动。' };
  }
  if (!_marketing368KeyOk(key)) {
    return { ok: false, reason: 'none',
      msg: '没找着这件活动，先看最近办的名单再定，一分没动。' };
  }
  var today = _marketing368Day();
  var got = _marketing368Collect(today);
  var row = null;
  got.all.forEach(function (r) { if (r.key === key) row = r; });
  if (!row) {
    return { ok: false, reason: 'none',
      msg: '没找着这件活动，它可能还没办、或已不在最近名单里，一分没动。' };
  }
  if (!row.settled) {
    return { ok: false, reason: 'running', row: row,
      msg: '「' + row.name + '」还没办完，挣亏暂缺；' +
        (row.endTxt ? row.endTxt + '办完、结算了再定去留' : '办完结算了再定去留') +
        '，一分没动。' };
  }
  var st = _marketing368Peek();
  var prev = st && st.decisions ? st.decisions[key] : null;
  if (prev && prev.day + _marketing368Params.cooldownDays > today) {
    return { ok: false, reason: 'cooldown', row: row,
      msg: '「' + row.name + '」' + _marketing368Date(prev.day) + '刚定过' +
        _marketing368DecisionOf(prev.decision).name + '，' +
        _marketing368Date(prev.day + _marketing368Params.cooldownDays) +
        '之后再改，免得自己跟自己打架，一分没动。' };
  }
  /* 都核对完了才落键：拒绝时不落键、不动钱、不改现账 */
  st = _marketing368Ensure();
  if (!st) {
    return { ok: false, reason: 'none', msg: '这会儿记不下决定，稍后再定，一分没动。' };
  }
  var snapshot = {
    spent: row.spent, came: row.came, fresh: row.fresh,
    wouldCome: row.wouldCome, net: row.net,
  };
  st.seq += 1;
  st.decisions[key] = {
    key: key, kind: row.kind, name: row.name,
    decision: preset.id, day: today, snapshot: snapshot,
  };
  st.stats.decided += 1;
  st.stats[preset.id] += 1;
  var text = '「' + row.name + '」定为' + preset.name + '：' +
    (row.spent == null ? '真花的钱暂缺' : '真花了 ' + _marketing368Money(row.spent)) +
    (row.net == null ? '，挣亏暂缺'
      : row.net >= 0 ? '，真挣了 ' + _marketing368Money(row.net)
      : '，亏了 ' + _marketing368Money(-row.net)) +
    '。' + preset.when + '。';
  st.history.unshift({
    day: today, key: key, name: row.name, decision: preset.id,
    text: text, spent: row.spent, net: row.net,
  });
  if (st.history.length > _marketing368Params.histCap) {
    st.history.length = _marketing368Params.histCap;
  }
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('品牌营销中心', '活动去留', text, '经营');
    }
  } catch (e) {}
  return {
    ok: true, key: key, decision: preset.id, row: row, snapshot: snapshot,
    msg: '✔ ' + text + '这笔钱早在各自账里扣过了，这里只记下你的决定，' +
      '不再扣一分、也不改活动现账；真要再办或停办，去那张卡亲手办。',
  };
}
function marketing368Act(act, arg) {
  if (act === 'decide' && arg && typeof arg === 'object') {
    return marketing368Decide(arg.key, arg.decision);
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，看完账再定去留。' };
}

/* ---------- 卡片：这回活动值不值（只看不落键） ---------- */
function _marketing368BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _marketing368HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E';
}
function _marketing368SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC';
}
function _marketing368RowLines(row) {
  var lines = [];
  var approx = row.approx ? '约 ' : '';
  if (row.settled) {
    lines.push('真花了 ' + (row.spent == null ? '暂缺'
      : approx + _marketing368Money(row.spent)) +
      (row.budget == null ? '' : '（预算 ' + _marketing368Money(row.budget) + '）'));
    var parts = [];
    if (row.discount != null) {
      parts.push('让利 ' + approx + _marketing368Money(row.discount) +
        (row.cannibalization == null ? ''
          : '，其中本来就会来的人享掉、白让 ' + approx +
            _marketing368Money(row.cannibalization)));
    }
    if (row.fulfillment != null) {
      parts.push('多花的履约钱 ' + approx + _marketing368Money(row.fulfillment));
    }
    if (row.media != null) {
      parts.push(row.mediaName + ' ' + approx + _marketing368Money(row.media));
    }
    if (parts.length) lines.push(parts.join('；') + '。');
    if (row.came != null || row.fresh != null || row.wouldCome != null ||
        row.newCustomers != null) {
      var people = [];
      if (row.came != null) {
        people.push(row.cameName + ' ' + _marketing368People(row.came));
      }
      if (row.fresh != null) {
        people.push(row.freshName + ' ' + _marketing368People(row.fresh));
      }
      if (row.wouldCome != null) {
        people.push('本来就会来的约 ' + _marketing368People(row.wouldCome));
      }
      if (row.newCustomers != null) {
        people.push('新客 ' + _marketing368People(row.newCustomers));
      }
      lines.push(people.join('，') + '。');
    }
    if (row.baselineYuan != null) {
      lines.push('本来就会有的自然消费那截毛利 ' +
        _marketing368Money(row.baselineYuan) + '，算挣亏时已扣掉。');
    }
  } else {
    lines.push(row.budget == null ? '预算暂缺'
      : '预算 ' + _marketing368Money(row.budget) + '，真花了多少结算时才记');
    if (row.cameSoFar != null || row.freshSoFar != null) {
      lines.push('眼下' +
        (row.cameSoFar == null ? '' : '核销了约 ' + _marketing368People(row.cameSoFar)) +
        (row.freshSoFar == null ? ''
          : (row.cameSoFar == null ? '' : '，') + '真多招来的约 ' +
            _marketing368People(row.freshSoFar)) +
        (row.discountSoFar == null ? ''
          : '，让利约 ' + _marketing368Money(row.discountSoFar)) + '。');
    }
  }
  if (row.missing.length) {
    lines.push(row.missing.join('、') + '暂缺：这本账没记，不凑数。');
  }
  lines.push(row.verdictTxt);
  lines.push(row.hintTxt);
  if (row.basisTxt) lines.push(row.basisTxt);
  return lines;
}
function marketing368CardHTML() {
  var view = marketing368View();
  var html = '<div class="marketing368-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _marketing368SubStyle() + '">' +
    '活动办完回头看一眼：花了多少、来了多少、其中多少是本来就会来的，' +
    '看清了再定去留。不摆弄这张卡，活动照样办、券照样发。' + '</div>';
  if (_marketing368Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _marketing368Esc(_marketing368Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _marketing368Esc(view.text) + '</div>';
  html += '<div style="' + _marketing368SubStyle() + '">' +
    _marketing368Esc(view.bookTxt) + '</div>';
  html += '<div style="' + _marketing368HeadStyle() + '">⚖ 最近办的值不值</div>';
  if (!view.rows.length) {
    html += '<div style="' + _marketing368SubStyle() + '">' +
      '还没有可看的账。办一场活动、发一批券或办一期会员日，' +
      '办完回来这里对照。' + '</div>';
  }
  view.rows.forEach(function (row) {
    html += '<div style="margin-top:8px"><b>' + _marketing368Esc(row.name) +
      '</b> <span style="' + _marketing368SubStyle() + '">' +
      _marketing368Esc(row.kind) + ' · ' + _marketing368Esc(row.statusTxt) +
      (row.startTxt ? ' · ' + _marketing368Esc(row.startTxt) + '至' +
        _marketing368Esc(row.endTxt) : '') + '</span></div>';
    _marketing368RowLines(row).forEach(function (line) {
      html += '<div style="' + _marketing368SubStyle() + ';padding:2px 0">' +
        _marketing368Esc(line) + '</div>';
    });
    if (row.decision) {
      html += '<div style="margin:4px 0">' + row.decision.mark + ' ' +
        _marketing368Esc(row.decision.dateTxt) + '定为' +
        _marketing368Esc(row.decision.name) + '。' +
        _marketing368Esc(row.decision.driftTxt) + '</div>';
    }
    if (row.settled) {
      view.decisionOptions.forEach(function (d) {
        html += '<button type="button" data-marketing368-key="' +
          _marketing368Esc(row.key) + '" data-marketing368-decision="' +
          _marketing368Esc(d.id) + '"' + (row.canDecide ? '' : ' disabled') +
          ' style="' + _marketing368BtnStyle(!row.canDecide) + '">' +
          d.mark + ' ' + _marketing368Esc(d.name) + '</button>';
      });
      html += '<div style="' + _marketing368SubStyle() + '">' +
        _marketing368Esc(row.decideTxt) +
        '。定去留只记下你的决定，不再扣钱、不改活动现账。</div>';
    } else {
      html += '<div style="' + _marketing368SubStyle() + '">' +
        _marketing368Esc(row.decideTxt) + '。</div>';
    }
  });
  html += '<div style="' + _marketing368HeadStyle() + '">☰ 回看对照</div>';
  html += '<div style="margin:4px 0">' +
    _marketing368Esc(view.compare.text) + '</div>';
  if (view.history.length) {
    html += '<div style="' + _marketing368HeadStyle() + '">定过去留的记录</div>';
    view.history.slice(0, 6).forEach(function (h) {
      html += '<div style="' + _marketing368SubStyle() + ';padding:2px 0">' +
        _marketing368Esc(h.dateTxt) + '，' + _marketing368Esc(h.text) +
        '</div>';
    });
  }
  html += '</div>';
  return html;
}
function marketing368Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _marketing368Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) {
      root.innerHTML = marketing368CardHTML();
      marketing368Bind(root);
    }
  };
  root.querySelectorAll('[data-marketing368-decision]').forEach(function (b) {
    if (b._marketing368Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._marketing368Bound = true;
    b.addEventListener('click', function () {
      var r = marketing368Decide(
        b.getAttribute('data-marketing368-key'),
        b.getAttribute('data-marketing368-decision'));
      done(r && r.msg);
    });
  });
}
/* 品牌营销中心页挂载：整张卡摆到眼前，定完去留重画。 */
function marketing368Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) {
    return false;
  }
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>这回活动值不值</h4><div id="marketing368Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#marketing368Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = marketing368CardHTML();
    marketing368Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 这回活动值不值结束 v3.68 ================= */
