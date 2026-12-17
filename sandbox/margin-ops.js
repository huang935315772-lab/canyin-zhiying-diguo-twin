/* ================= 融资融券与监管（sandbox/margin-ops.js）v3.38 B组 =================
 * 信用账户开在集团名下：老板亲手融资买入同业二十八家股票，
 * 保证金从集团现金真扣，借来的那截记成融资欠款；杠杆有上限
 * （保证金至少占成交额一半，借的钱至多与保证金一样多），
 * 融资利率随城里基准利率走、逐日计息真扣集团现金，现金不够
 * 扣的利息并入欠款并明说。信用账户的股单独记一本账，不塞进
 * 同业投资账、也不与举牌的大宗股重复：三本账各记各的，汇总
 * 时相加。卖出信用账户的股，卖得的钱先还融资欠款，还清后
 * 余款才回集团现金；卖光了还差钱，差额记成欠款摆明，老板
 * 可亲手拿现金还。股价涨了只是浮动盈亏好看，不给集团加现金。
 * 维持担保比例（信用账户股票市值加账户现金，除以融资欠款）
 * 实时摆明：跌破 150% 预警线明示提醒，跌破 130% 平仓线逐日
 * 强行卖股真卖真还，卖到比例回到平仓线以上或卖光为止，不足
 * 部分记欠款。融券暂未开通：券源还没谈下来，卡上明说，不下
 * 假单、不借不存在的券。
 * 监管问询只认真实行为：近期单笔大额挂单或大额成交、持股
 * 临近举牌披露线（5%/10%/15%/20%/30% 还差半个百分点以内）、
 * 信用账户单笔大额买卖，都会招来问询函，给五天回复。老板
 * 亲手回复说明要真扣合规费用；逾期不回，罚款真扣集团现金
 * （现金不够的差额并入欠款明说），并限制融资买入三十天。
 * 触发、费用、罚款都按金额与持股定死，不掷骰子。
 * 规矩：买入按 100 股一手、同一家一天一笔、今天买的明天才
 * 能卖；信用账户持仓成本合计上限 ¥3,000,000、融资欠款上限
 * ¥1,500,000（涨上去、利息滚上去不强卖，只是不许再借）。
 * 任何拒绝（没这家公司、股数不对、保证金不够一半或超过成
 * 交额、现金不够、超上限、冷却中、被限制融资、没持仓、问
 * 询函不在或已回复已逾期）都一分不动、不落键；大额支出过
 * 大事门。开局零持仓、零欠款、零变化，只看卡不落键。
 * 状态挂 GAME.state.cross.margin338（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次融资买入、或监管问询
 * 真触发时才落键；旧档没有这一格照常打开。文案只写游戏世
 * 界里的事（融资、保证金、担保比例、强平、问询函都是市场
 * 里的话），日期一律年月日，金额元记账。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 sector-index-ops.js、sector-invest-ops.js、
 *     orderbook-ops.js、takeover-ops.js、macro-ops.js 之后
 *     （读同业价、近期挂单、举牌持股与基准利率；后三者不在
 *     场时对应触发与利率按中性处理，不编数）。
 *   - 界面：资本页举牌收购卡下方挂 marginMount(el) 一行
 *     （打开时先补跑逐日结算）；或摆 marginCardHTML() 后
 *     marginBind(box, 重画函数)。
 *   - 日界调 marginTick(day) 一行（逐日计息、担保比例检查与
 *     强平、监管问询触发与逾期罚款；幂等，快进与逐日一致，
 *     没开过信用账户且无触发行为时不落键）；读档后调
 *     marginRestore(存档里的 cross.margin338，旧档传
 *     undefined)——恢复强制覆盖。
 *   - 资产负债只读汇总：marginSummary() 的 posValue（信用账
 *     户股票市值，元）加 creditCash（账户现金）进集团资产一
 *     侧，与同业投资、举牌汇总相加不重复；debt（融资欠款）
 *     进负债一侧；floatPnl 只作附注，现金已在买入时真扣、
 *     卖出余款真入，不要重复加。 */
var _mgParams = {
  lot: 100,                  /* 买入一手股数 */
  qtyCap: 200000,            /* 单家信用持仓股数上限 */
  costCap: 3000000,          /* 信用账户持仓成本合计上限（元） */
  debtCap: 1500000,          /* 融资欠款上限（元），新借时把关 */
  debtCleanCap: 6000000,     /* 欠款清洗上限（元）：利息罚款并入后可超借入上限 */
  marginMinRatio: 0.5,       /* 保证金至少占成交额一半（杠杆至多两倍） */
  warnRatioPct: 150,         /* 维持担保比例预警线（%） */
  liqRatioPct: 130,          /* 维持担保比例平仓线（%） */
  openMinRatioPct: 140,      /* 买入后担保比例至少这么高才许再借 */
  rateSpreadPct: 5.0,        /* 融资利率 = 基准利率 + 5 个百分点 */
  rateMinPct: 5, rateMaxPct: 12,
  bigTradeAmount: 500000,    /* 单笔大额挂单/成交/信用买卖问询门槛（元） */
  stakeNearPoints: 0.5,      /* 持股临近披露线半个百分点以内触发问询 */
  inquiryReplyDays: 5,       /* 问询函回复期限（天） */
  restrictDays: 30,          /* 逾期受罚后限制融资买入天数 */
  replyFeeRate: 0.002, replyFeeMin: 2000, replyFeeMax: 50000,
  fineRate: 0.01, fineMin: 5000, fineMax: 100000,
  inquiryCap: 40, tradeCap: 40, logCap: 40,
};
var _mgMsg = '';
var _mgUiSym = null, _mgUiQty = 1000, _mgUiMargin = '', _mgUiSellQty = '', _mgUiRepay = '';
function _mgNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _mgClamp(v, lo, hi) {
  var n = +v;
  if (!isFinite(n)) return lo;
  return Math.max(lo, Math.min(hi, n));
}
function _mgRound(v, digits) {
  if (!isFinite(+v)) return 0;
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _mgBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _mgDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _mgDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mgMoney(n) {
  var v = Math.round(+n || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
function _mgMoneyShort(n) {
  var v = +n || 0;
  if (Math.abs(v) >= 100000000) return '约 ¥' + _mgRound(v / 100000000, 2).toLocaleString('zh-CN') + ' 亿元';
  if (Math.abs(v) >= 10000) return '约 ¥' + _mgRound(v / 10000, 1).toLocaleString('zh-CN') + ' 万元';
  return _mgMoney(v);
}
function _mgPriceC(c) {
  var v = Math.round(+c || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v / 100).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _mgEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _mgOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _mgCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
/* 融资利率：城里基准利率加五个百分点，基准读不到按平常水平。 */
function marginRatePct() {
  var base = 3.10;
  try {
    if (typeof macroOpsView === 'function') {
      var v = macroOpsView();
      if (v && v.indicators) base = _mgNum(v.indicators.baseRate, 0.5, 8, 3.10);
    }
  } catch (e) {}
  return _mgRound(_mgClamp(base + _mgParams.rateSpreadPct,
    _mgParams.rateMinPct, _mgParams.rateMaxPct), 2);
}
function _mgDailyInterest(debt) {
  if (!(debt > 0)) return 0;
  return Math.max(1, Math.round(debt * marginRatePct() / 100 / 365));
}
/* 交易费用与股票面板同一口径：佣金 0.025% 最低 ¥5、印花税
 * 只卖出 0.05%、过户费 0.001%（元记账，向上取整到元）。 */
function _mgFee(side, amount) {
  var commission = Math.max(5, Math.round(amount * 0.00025));
  var stamp = side === 'sell' ? Math.round(amount * 0.0005) : 0;
  var transfer = Math.round(amount * 0.00001);
  return commission + stamp + transfer;
}

/* ---------- 同业公司与价格（只读现账） ---------- */
function _mgCompanies(day) {
  if (typeof sectorInvCompanies !== 'function') return [];
  try { return sectorInvCompanies(day) || []; } catch (e) { return []; }
}
function _mgComp(sym, day) {
  if (_mgBadId(sym)) return null;
  var found = null;
  _mgCompanies(day).forEach(function (c) { if (c.sym === String(sym)) found = c; });
  return found;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _mgHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.margin338
      && typeof GAME.state.cross.margin338 === 'object'
      && !Array.isArray(GAME.state.cross.margin338));
  } catch (e) { return false; }
}
function _mgBlank(today) {
  return { v: 1, engagedDay: today, lastTickDay: today, seq: 0,
    holdings: {}, debt: 0, creditCash: 0, restrictedUntilDay: 0,
    lastWarnDay: 0, inquiries: [], seen: {}, trades: [],
    stats: { bought: 0, soldNet: 0, interestPaid: 0, interestOwed: 0,
      forcedSold: 0, repaid: 0, replyFees: 0, fines: 0, inquiries: 0 },
    log: [] };
}
function _mgCleanHolding(raw, comp, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var qty = Math.round(_mgNum(raw.qty, 0, _mgParams.qtyCap, 0));
  var cost = Math.round(_mgNum(raw.cost, 0, _mgParams.costCap, 0));
  /* 有股却没花过一分成本是坏账：股数收回，不白捡股票。 */
  if (qty > 0 && cost <= 0) qty = 0;
  /* 成本与股数市值量级对不上（一元成本拿下几十万股）也是坏
   * 账：股数按成本能撑住的量收回，成本不该低于市值五十分之一。 */
  if (qty > 0 && comp && comp.priceC > 0) {
    var supported = Math.floor(cost * 100 / (comp.priceC * 0.02));
    if (qty > supported) qty = Math.max(0, supported);
  }
  if (!(qty > 0)) return null;
  var buyDayLast = Math.min(today, Math.round(_mgNum(raw.buyDayLast, 0, 100000, 0)));
  var availQty = buyDayLast < today ? qty
    : Math.min(qty, Math.round(_mgNum(raw.availQty, 0, _mgParams.qtyCap, 0)));
  return { qty: qty, cost: cost, buyDayLast: buyDayLast,
    availQty: availQty,
    lastBuyDay: Math.min(today, Math.round(_mgNum(raw.lastBuyDay, 0, 100000, 0))) };
}
function _mgCleanInquiry(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (_mgBadId(raw.id)) return null;
  var kind = ['bigorder', 'stake', 'margin'].indexOf(raw.kind) >= 0 ? raw.kind : null;
  if (!kind) return null;
  var status = ['open', 'replied', 'penalized'].indexOf(raw.status) >= 0 ? raw.status : 'open';
  var day = Math.min(today, Math.round(_mgNum(raw.day, 1, 100000, today)));
  return {
    id: String(raw.id).slice(0, 40), kind: kind,
    sym: _mgBadId(raw.sym) ? '' : String(raw.sym).slice(0, 20),
    name: String(raw.name || '').slice(0, 40),
    day: day,
    dueDay: Math.round(_mgNum(raw.dueDay, day, day + 30, day + _mgParams.inquiryReplyDays)),
    amount: Math.round(_mgNum(raw.amount, 0, 100000000000, 0)),
    detail: String(raw.detail || '').slice(0, 240),
    status: status,
    replyDay: Math.min(today, Math.round(_mgNum(raw.replyDay, 0, 100000, 0))),
    fee: Math.round(_mgNum(raw.fee, 0, _mgParams.replyFeeMax, 0)),
    fine: Math.round(_mgNum(raw.fine, 0, _mgParams.fineMax, 0)),
  };
}
function _mgClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _mgDay();
  st.v = 1;
  st.engagedDay = Math.min(today, Math.round(_mgNum(st.engagedDay, 0, 100000, 0)));
  /* 结算日不能早于开户日：坏档写成 0 不能把利息从远古补起 */
  st.lastTickDay = Math.max(st.engagedDay || today,
    Math.min(today, Math.round(_mgNum(st.lastTickDay, 0, 100000, st.engagedDay || today))));
  st.seq = Math.round(_mgNum(st.seq, 0, 100000000, 0));
  var comps = _mgCompanies();
  var bySym = {};
  comps.forEach(function (c) { bySym[c.sym] = c; });
  var src = (st.holdings && typeof st.holdings === 'object' && !Array.isArray(st.holdings))
    ? st.holdings : {};
  var holdings = {}, totalCost = 0;
  Object.keys(src).forEach(function (sym) {
    if (_mgBadId(sym)) return;
    var comp = Object.prototype.hasOwnProperty.call(bySym, sym) ? bySym[sym] : null;
    if (comps.length ? !comp : !/^\d{6}\.(SH|SZ)$/.test(sym)) return;
    var row = _mgCleanHolding(src[sym], comp, today);
    if (!row) return;
    /* 持仓成本合计不越上限：超出的那截按比例收回成本与股数 */
    if (totalCost + row.cost > _mgParams.costCap) {
      var room = _mgParams.costCap - totalCost;
      if (!(room > 0)) return;
      row.qty = Math.max(0, Math.floor(row.qty * room / row.cost));
      row.availQty = Math.min(row.availQty, row.qty);
      row.cost = room;
      if (!(row.qty > 0)) return;
    }
    totalCost += row.cost;
    holdings[sym] = row;
  });
  st.holdings = holdings;
  st.debt = Math.round(_mgNum(st.debt, 0, _mgParams.debtCleanCap, 0));
  st.creditCash = Math.round(_mgNum(st.creditCash, 0, _mgParams.costCap * 2, 0));
  st.restrictedUntilDay = Math.round(_mgNum(st.restrictedUntilDay, 0, today + 365, 0));
  st.lastWarnDay = Math.min(today, Math.round(_mgNum(st.lastWarnDay, 0, 100000, 0)));
  var seenInq = Object.create(null);
  var cleanedInq = (Array.isArray(st.inquiries) ? st.inquiries : [])
    .map(function (x) { return _mgCleanInquiry(x, today); })
    .filter(function (x) {
      if (!x || seenInq[x.id]) return false;
      seenInq[x.id] = true; return true;
    });
  /* 上限先挤已了结的：还没回的函绝不被已回复/已受罚的顶掉 */
  var openInq = cleanedInq.filter(function (x) { return x.status === 'open'; });
  var closedInq = cleanedInq.filter(function (x) { return x.status !== 'open'; });
  st.inquiries = openInq.concat(closedInq).slice(0, _mgParams.inquiryCap);
  /* 序号抬到已有函号之上：坏档 seq 归零时新函不与旧函撞号被去重吞掉 */
  st.inquiries.forEach(function (x) {
    var m = /^MG\d+-(\d+)$/.exec(x.id);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var seenSrc = (st.seen && typeof st.seen === 'object' && !Array.isArray(st.seen)) ? st.seen : {};
  var seen = {};
  Object.keys(seenSrc).slice(-200).forEach(function (k) {
    if (_mgBadId(k)) return;
    seen[String(k).slice(0, 80)] = Math.min(today,
      Math.round(_mgNum(seenSrc[k], 0, 100000, 0)));
  });
  st.seen = seen;
  st.trades = (Array.isArray(st.trades) ? st.trades : [])
    .filter(function (x) { return x && typeof x === 'object' && !_mgBadId(x.sym); })
    .slice(0, _mgParams.tradeCap).map(function (x) {
      return { day: Math.min(today, Math.round(_mgNum(x.day, 0, 100000, 0))),
        sym: String(x.sym).slice(0, 20),
        side: x.side === 'sell' ? 'sell' : 'buy',
        amount: Math.round(_mgNum(x.amount, 0, _mgParams.costCap, 0)) };
    }).filter(function (x) { return x.amount > 0; });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  var cleanStat = function (v) { return Math.round(_mgNum(v, 0, 1000000000, 0)); };
  st.stats = {
    bought: cleanStat(stats.bought), soldNet: cleanStat(stats.soldNet),
    interestPaid: cleanStat(stats.interestPaid),
    interestOwed: cleanStat(stats.interestOwed),
    forcedSold: cleanStat(stats.forcedSold), repaid: cleanStat(stats.repaid),
    replyFees: cleanStat(stats.replyFees), fines: cleanStat(stats.fines),
    inquiries: Math.round(_mgNum(stats.inquiries, 0, 100000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _mgParams.logCap).map(function (x) {
      return { day: Math.round(_mgNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'engagedDay', 'lastTickDay', 'seq', 'holdings', 'debt',
      'creditCash', 'restrictedUntilDay', 'lastWarnDay', 'inquiries',
      'seen', 'trades', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _mgPeek() {
  if (!_mgHasState()) return null;
  try { return _mgClean(GAME.state.cross.margin338); } catch (e) { return null; }
}
function _mgEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_mgHasState()) GAME.state.cross.margin338 = _mgBlank(_mgDay());
  return _mgClean(GAME.state.cross.margin338);
}
/* 读档后以存档为准、强制覆盖：传存档里的 margin338，旧档传
 * undefined 删掉残留；上一局卡上的话与选择一并清掉。 */
function marginRestore(saved) {
  if (arguments.length === 0) return _mgPeek();
  _mgMsg = '';
  _mgUiSym = null; _mgUiQty = 1000; _mgUiMargin = ''; _mgUiSellQty = ''; _mgUiRepay = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.margin338 = _mgClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.margin338;
  }
  return _mgPeek();
}
function _mgLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _mgParams.logCap) st.log.length = _mgParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('资本市场', '融资融券与监管', text, '经营'); } catch (e) {}
}

/* ---------- 付钱与落袋：集团现金一处真扣真入 ---------- */
function _mgSpend(amount, why, refId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.spend === 'function'
      && GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'margin338', id: String(refId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _mgEarn(amount, why, refId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.earn === 'function'
      && GAME.mut.money.earn(amount, why,
        { acct: 'misc', bizRef: { type: 'margin338', id: String(refId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _mgGate(amount, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', amount, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: amount,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: amount,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 '
      + _mgMoneyShort(amount) + '，没确认之前一分钱不动。',
  };
}
function _mgGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _mgGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function _mgAccountAt(st, day) {
  var comps = _mgCompanies(day);
  var bySym = {};
  comps.forEach(function (c) { bySym[c.sym] = c; });
  var rows = [], posValue = 0, totalCost = 0;
  if (st) {
    Object.keys(st.holdings).forEach(function (sym) {
      var h = st.holdings[sym];
      var comp = bySym[sym] || null;
      var priceC = comp ? comp.priceC : 0;
      var value = Math.round(h.qty * priceC / 100);
      posValue += value;
      totalCost += h.cost;
      rows.push({
        sym: sym, name: comp ? comp.name : sym,
        sectorName: comp ? comp.sectorName : '',
        priceC: priceC, changePct: comp ? comp.changePct : 0,
        qty: h.qty, availQty: h.buyDayLast < day ? h.qty : h.availQty,
        cost: h.cost, value: value, floatPnl: value - h.cost,
        lastBuyDay: h.lastBuyDay,
      });
    });
  }
  rows.sort(function (a, b) { return b.value - a.value; });
  var debt = st ? st.debt : 0;
  var creditCash = st ? st.creditCash : 0;
  var ratioPct = debt > 0 ? _mgRound((posValue + creditCash) / debt * 100, 1) : null;
  var status = debt <= 0 ? 'nodebt'
    : posValue + creditCash <= 0 ? 'debtOnly'
    : ratioPct < _mgParams.liqRatioPct ? 'liquidate'
    : ratioPct < _mgParams.warnRatioPct ? 'warn' : 'safe';
  return { rows: rows, posValue: posValue, totalCost: totalCost,
    debt: debt, creditCash: creditCash, ratioPct: ratioPct, status: status,
    floatPnl: posValue - totalCost,
    netEquity: posValue + creditCash - debt };
}
function _mgRatioTxt(acct) {
  if (acct.debt <= 0) return '没有融资欠款，不用看担保比例';
  if (acct.status === 'debtOnly') {
    return '信用账户股票已卖光，还欠融资款 ' + _mgMoney(acct.debt)
      + '，这笔欠款摆明了：拿集团现金还清，或等现金宽裕了再还，利息逐日照算。';
  }
  var base = '维持担保比例 ' + acct.ratioPct + '%（股票市值 '
    + _mgMoneyShort(acct.posValue)
    + (acct.creditCash > 0 ? '加账户现金 ' + _mgMoneyShort(acct.creditCash) : '')
    + '，除以融资欠款 ' + _mgMoneyShort(acct.debt) + '）';
  if (acct.status === 'liquidate') {
    return base + '，已经跌破 ' + _mgParams.liqRatioPct
      + '% 平仓线：逐日强行卖股还融资，卖到比例回到平仓线以上或卖光为止。';
  }
  if (acct.status === 'warn') {
    return base + '，已经跌破 ' + _mgParams.warnRatioPct
      + '% 预警线：再跌到 ' + _mgParams.liqRatioPct
      + '% 平仓线就要强行卖股，先追加保证金还一部分欠款，或自己卖股还融资。';
  }
  return base + '，在 ' + _mgParams.warnRatioPct + '% 预警线以上，眼下安稳。';
}
function marginView(day) {
  var today = (day == null) ? _mgDay()
    : Math.round(_mgNum(day, 1, 100000, _mgDay()));
  var st = _mgPeek();
  var acct = _mgAccountAt(st, today);
  var companies = _mgCompanies(today).map(function (c) {
    var h = st && st.holdings[c.sym] ? st.holdings[c.sym] : null;
    return { sym: c.sym, name: c.name, kind: c.kind, sectorId: c.sectorId,
      sectorName: c.sectorName, priceC: c.priceC, changePct: c.changePct,
      capYi: c.capYi, heldQty: h ? h.qty : 0 };
  });
  var openInquiries = st ? st.inquiries.filter(function (x) { return x.status === 'open'; }) : [];
  return {
    today: today, dateTxt: _mgDate(today), engaged: !!st, cash: _mgCash(),
    ratePct: marginRatePct(),
    dailyInterest: _mgDailyInterest(acct.debt),
    companies: companies, holdings: acct.rows,
    holdingsCount: acct.rows.length,
    posValue: acct.posValue, totalCost: acct.totalCost,
    floatPnl: acct.floatPnl, debt: acct.debt, creditCash: acct.creditCash,
    netEquity: acct.netEquity, ratioPct: acct.ratioPct, status: acct.status,
    ratioTxt: _mgRatioTxt(acct),
    warnRatioPct: _mgParams.warnRatioPct, liqRatioPct: _mgParams.liqRatioPct,
    costCap: _mgParams.costCap, debtCap: _mgParams.debtCap,
    restrictedUntilDay: st ? st.restrictedUntilDay : 0,
    restricted: !!(st && st.restrictedUntilDay >= today),
    restrictedTxt: st && st.restrictedUntilDay >= today
      ? '逾期未回问询函，限制融资买入到 ' + _mgDate(st.restrictedUntilDay) + '，卖股还欠款不受限制。'
      : null,
    shortOpen: false,
    shortTxt: '融券暂未开通：券源还没谈下来，眼下只能融资买入，不能借券卖出，不下假单。',
    inquiries: st ? st.inquiries.slice() : [],
    openInquiries: openInquiries,
    stats: st ? st.stats : { bought: 0, soldNet: 0, interestPaid: 0,
      interestOwed: 0, forcedSold: 0, repaid: 0, replyFees: 0, fines: 0, inquiries: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function marginSummary() {
  var v = marginView();
  return { holdingsCount: v.holdingsCount, posValue: v.posValue,
    creditCash: v.creditCash, debt: v.debt, totalCost: v.totalCost,
    floatPnl: v.floatPnl, netEquity: v.netEquity,
    ratioPct: v.ratioPct, status: v.status,
    openInquiries: v.openInquiries.length };
}
function marginKpis() {
  var v = marginView();
  return [
    ['维持担保比例', v.debt > 0 ? v.ratioPct + '%' : '没有欠款',
      v.debt > 0 ? '预警线 ' + v.warnRatioPct + '% · 平仓线 ' + v.liqRatioPct + '%'
        : '融资买入后逐日盯着这条线'],
    ['融资欠款', v.debt > 0 ? _mgMoneyShort(v.debt) : '还没有借',
      v.debt > 0 ? '利率年 ' + v.ratePct + '% · 每天利息约 ' + _mgMoney(v.dailyInterest)
        : '保证金至少占成交额一半'],
    ['信用账户股票', v.holdingsCount
      ? v.holdingsCount + ' 家 · 市值 ' + _mgMoneyShort(v.posValue) : '还没有',
      v.holdingsCount ? '成本 ' + _mgMoneyShort(v.totalCost) : '二十八家同业都能融资买'],
    ['浮动盈亏', (v.floatPnl > 0 ? '+' : '') + _mgMoneyShort(v.floatPnl),
      '只是账面，股价涨不给集团加现金'],
  ];
}

/* ---------- 融资买入：先算清保证金与借多少，再亲手买 ---------- */
function marginQuoteBuy(sym, qty, margin, opts) {
  opts = _mgOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; qty = opts.qty; margin = opts.margin; sym = opts.sym;
  }
  var comp = _mgComp(sym);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一分没动。' };
  /* 先校验原始输入再取整：150 股不能凑成一手、保证金不能靠
   * 四舍五入过半。 */
  if (!isFinite(+qty) || +qty < _mgParams.lot || +qty % _mgParams.lot !== 0
    || +qty > _mgParams.qtyCap) {
    return { ok: false, reason: 'qty',
      msg: '融资买入按 ' + _mgParams.lot + ' 股一手来，一笔至多 '
        + _mgParams.qtyCap.toLocaleString('zh-CN') + ' 股，股数定准了再买，一分没动。' };
  }
  var q = Math.round(+qty);
  var amount = Math.round(q * comp.priceC / 100);
  var fee = _mgFee('buy', amount);
  var total = amount + fee;
  var marginMin = Math.ceil(total * _mgParams.marginMinRatio);
  var marginAmt = margin == null || margin === '' ? marginMin : Math.round(+margin);
  if (!isFinite(+marginAmt) || marginAmt < marginMin || marginAmt >= total) {
    return { ok: false, reason: 'margin',
      msg: '保证金至少占成交额一半（这一笔至少 ' + _mgMoney(marginMin)
        + '），又得留一截真借钱（少于 ' + _mgMoney(total)
        + '），定准了再买，一分没动。' };
  }
  var borrow = total - marginAmt;
  var today = _mgDay();
  var st = _mgPeek();
  var acct = _mgAccountAt(st, today);
  var h = st && st.holdings[comp.sym] ? st.holdings[comp.sym] : null;
  var ratioAfter = _mgRound((acct.posValue + acct.creditCash + amount)
    / (acct.debt + borrow) * 100, 1);
  var can = true, reason = '', why = '';
  if (st && st.restrictedUntilDay >= today) {
    can = false; reason = 'restricted';
    why = '逾期未回问询函受了罚，限制融资买入到 ' + _mgDate(st.restrictedUntilDay)
      + '，这段日子只能卖股还欠款。';
  } else if (h && h.lastBuyDay === today) {
    can = false; reason = 'cooldown';
    why = comp.name + '今天已经融资买过一笔，明天再买，免得一天连借几笔。';
  } else if (h && h.qty + q > _mgParams.qtyCap) {
    can = false; reason = 'qtycap';
    why = comp.name + '信用账户里已有 ' + h.qty.toLocaleString('zh-CN')
      + ' 股，一家至多 ' + _mgParams.qtyCap.toLocaleString('zh-CN') + ' 股。';
  } else if (acct.totalCost + total > _mgParams.costCap) {
    can = false; reason = 'costcap';
    why = '信用账户持仓成本已有 ' + _mgMoneyShort(acct.totalCost)
      + '，合计上限 ' + _mgMoneyShort(_mgParams.costCap)
      + '，先卖掉一些或还清欠款再借。';
  } else if (acct.debt + borrow > _mgParams.debtCap) {
    can = false; reason = 'debtcap';
    why = '融资欠款已有 ' + _mgMoneyShort(acct.debt) + '，再借 '
      + _mgMoneyShort(borrow) + ' 就越过 ' + _mgMoneyShort(_mgParams.debtCap)
      + ' 上限，先还一部分再借。';
  } else if (ratioAfter < _mgParams.openMinRatioPct) {
    can = false; reason = 'ratio';
    why = '眼下维持担保比例已经偏低，这一笔买完只有 ' + ratioAfter
      + '%，低于 ' + _mgParams.openMinRatioPct
      + '% 就不许再借，先还欠款或卖股把比例抬回来。';
  }
  var cash = _mgCash();
  if (can && cash != null && cash < marginAmt) {
    can = false; reason = 'cash';
    why = '集团账上现金只有 ' + _mgMoneyShort(cash) + '，保证金要 '
      + _mgMoneyShort(marginAmt) + '，先把现金腾出来再融资买入。';
  }
  return { ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _mgDate(today), sym: comp.sym, name: comp.name,
    sectorName: comp.sectorName, qty: q, priceC: comp.priceC,
    changePct: comp.changePct, amount: amount, fee: fee, total: total,
    margin: marginAmt, marginMin: marginMin, borrow: borrow,
    leverage: _mgRound(total / marginAmt, 2),
    ratePct: marginRatePct(),
    dailyInterestAfter: _mgDailyInterest(acct.debt + borrow),
    debtBefore: acct.debt, debtAfter: acct.debt + borrow,
    ratioBeforePct: acct.ratioPct, ratioAfterPct: ratioAfter, cash: cash };
}
function marginBuy(sym, qty, margin, opts) {
  opts = _mgOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; qty = opts.qty; margin = opts.margin; sym = opts.sym;
  }
  var q = marginQuoteBuy(sym, qty, margin, opts);
  if (!q.ok) return q;
  var what = '融资买入' + q.name;
  if (!q.can) return { ok: false, reason: q.reason, cost: q.margin, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.margin, msg: what + '眼下办不了，钱一分没动。' };
  }
  var blocked = _mgGate(q.margin, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = '融资买入同业股保证金：' + q.name + ' ' + q.qty.toLocaleString('zh-CN')
    + ' 股，保证金 ' + _mgMoney(q.margin) + '，融资借入 ' + _mgMoney(q.borrow);
  if (!_mgSpend(q.margin, why, q.sym)) {
    _mgGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.margin, quote: q,
      msg: what + '没办成，保证金一分没动，稍后再买。' };
  }
  _mgGateCommit(opts);
  var st = _mgEnsure();
  var h = st.holdings[q.sym] || (st.holdings[q.sym] = {
    qty: 0, cost: 0, buyDayLast: 0, availQty: 0, lastBuyDay: 0 });
  var availBefore = h.buyDayLast < q.today ? h.qty : h.availQty;
  h.qty += q.qty;
  h.cost += q.total;
  h.availQty = availBefore; /* 今天买的明天才能卖 */
  h.buyDayLast = q.today;
  h.lastBuyDay = q.today;
  st.debt += q.borrow;
  st.stats.bought += q.total;
  st.trades.unshift({ day: q.today, sym: q.sym, side: 'buy', amount: q.total });
  if (st.trades.length > _mgParams.tradeCap) st.trades.length = _mgParams.tradeCap;
  var text = '集团信用账户融资买入' + q.name + '（' + q.sectorName + '）'
    + q.qty.toLocaleString('zh-CN') + ' 股，每股 ' + _mgPriceC(q.priceC)
    + '，连费用成交 ' + _mgMoney(q.total) + '：保证金真扣集团现金 '
    + _mgMoney(q.margin) + '，融资借入 ' + _mgMoney(q.borrow)
    + '（杠杆约 ' + q.leverage + ' 倍，利率年 ' + q.ratePct
    + '%，逐日计息）。融资欠款共 ' + _mgMoney(st.debt)
    + '，维持担保比例约 ' + q.ratioAfterPct + '%，预警线 '
    + _mgParams.warnRatioPct + '%、平仓线 ' + _mgParams.liqRatioPct
    + '%。今天买的明天才能卖；股价涨了只是浮动盈亏好看，'
    + '不会给集团加现金，卖掉先还融资、余款才回现金。';
  _mgLog(st, q.today, text);
  _mgMsg = '✔ ' + text;
  return { ok: true, sym: q.sym, name: q.name, qty: q.qty,
    amount: q.amount, fee: q.fee, total: q.total, margin: q.margin,
    borrow: q.borrow, debtAfter: st.debt, ratioAfterPct: q.ratioAfterPct,
    quote: q, msg: '✔ ' + text };
}

/* ---------- 卖出还融资：卖得的钱先还欠款，余款回现金 ---------- */
function marginQuoteSell(sym, qty, opts) {
  opts = _mgOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; qty = opts.qty; sym = opts.sym;
  }
  var comp = _mgComp(sym);
  if (!comp) return { ok: false, reason: 'none', msg: '没找着这家同业公司，先看同业榜再定，一分没动。' };
  var today = _mgDay();
  var st = _mgPeek();
  var h = st && st.holdings[comp.sym] ? st.holdings[comp.sym] : null;
  var availQty = h ? (h.buyDayLast < today ? h.qty : h.availQty) : 0;
  var q = qty == null || qty === '' ? availQty : Math.round(+qty);
  if (!isFinite(+q) || q <= 0 || (q % _mgParams.lot !== 0 && q !== availQty)) {
    return { ok: false, reason: 'qty',
      msg: '卖出按 ' + _mgParams.lot + ' 股一手来，不足一手的零股一次卖清，'
        + '股数定准了再卖，一分没动。' };
  }
  var amount = Math.round(q * comp.priceC / 100);
  var fee = _mgFee('sell', amount);
  var net = amount - fee;
  var debt = st ? st.debt : 0;
  var repay = Math.min(debt, Math.max(0, net));
  var can = true, reason = '', why = '';
  if (!h || !(h.qty > 0)) {
    can = false; reason = 'none';
    why = '信用账户里没有' + comp.name + '的股票，先融资买入再说卖。';
  } else if (q > availQty) {
    can = false; reason = 't1';
    why = comp.name + '信用账户里眼下可卖 ' + availQty.toLocaleString('zh-CN')
      + ' 股（今天买的明天才能卖），卖 ' + q.toLocaleString('zh-CN') + ' 股超了。';
  }
  return { ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _mgDate(today), sym: comp.sym, name: comp.name,
    sectorName: comp.sectorName, qty: q, priceC: comp.priceC,
    changePct: comp.changePct, amount: amount, fee: fee, net: net,
    repay: repay, backToCash: Math.max(0, net - repay),
    debtBefore: debt, debtAfter: debt - repay,
    heldQty: h ? h.qty : 0, availQty: availQty };
}
/* 真卖一笔并把钱分好：先还欠款，余款回集团现金（回不去先
 * 留在信用账户现金里摆明）。买入、卖出、强平共用这一处。 */
function _mgSellInto(st, sym, qty, day, forced) {
  var comp = _mgComp(sym, day);
  var h = st.holdings[sym];
  if (!comp || !h || !(qty > 0)) return null;
  qty = Math.min(qty, h.qty);
  var amount = Math.round(qty * comp.priceC / 100);
  var fee = _mgFee('sell', amount);
  var net = amount - fee;
  var costOut = qty >= h.qty ? h.cost : Math.round(h.cost * qty / h.qty);
  var availBefore = h.buyDayLast < day ? h.qty : h.availQty;
  h.qty -= qty;
  h.cost -= costOut;
  h.availQty = Math.max(0, Math.min(h.qty, availBefore - qty));
  if (!(h.qty > 0)) delete st.holdings[sym];
  var repay = Math.min(st.debt, Math.max(0, net));
  st.debt -= repay;
  var back = Math.max(0, net - repay);
  var backPaid = 0;
  if (back > 0) {
    var why = (forced ? '信用账户强行卖股余款回现金：' : '信用账户卖股余款回现金：')
      + comp.name + ' ' + qty.toLocaleString('zh-CN') + ' 股，余款 ' + _mgMoney(back);
    if (_mgEarn(back, why, sym)) backPaid = back;
    else st.creditCash += back;
  }
  st.stats.soldNet += net;
  st.stats.repaid += repay;
  if (forced) st.stats.forcedSold += net;
  return { sym: sym, name: comp.name, qty: qty, priceC: comp.priceC,
    amount: amount, fee: fee, net: net, repay: repay,
    backToCash: back, backPaid: backPaid, costOut: costOut,
    realized: net - costOut, debtAfter: st.debt };
}
function marginSell(sym, qty, opts) {
  opts = _mgOpts(opts);
  if (sym && typeof sym === 'object') {
    opts = sym; qty = opts.qty; sym = opts.sym;
  }
  var q = marginQuoteSell(sym, qty, opts);
  if (!q.ok) return q;
  if (!q.can) return { ok: false, reason: q.reason, quote: q, msg: q.why + '一分没动。' };
  var st = _mgPeek();
  if (!st) return { ok: false, reason: 'none', quote: q, msg: '信用账户还没开，一分没动。' };
  var r = _mgSellInto(st, q.sym, q.qty, q.today, false);
  if (!r) return { ok: false, reason: 'none', quote: q, msg: '这笔卖出没办成，一分没动。' };
  st.trades.unshift({ day: q.today, sym: q.sym, side: 'sell', amount: r.amount });
  if (st.trades.length > _mgParams.tradeCap) st.trades.length = _mgParams.tradeCap;
  var acct = _mgAccountAt(st, q.today);
  var text = '集团信用账户卖出' + r.name + ' ' + r.qty.toLocaleString('zh-CN')
    + ' 股，每股 ' + _mgPriceC(r.priceC) + '，扣费用后卖得 ' + _mgMoney(r.net)
    + '：先还融资欠款 ' + _mgMoney(r.repay)
    + (r.backToCash > 0
      ? '，余款 ' + _mgMoney(r.backToCash)
        + (r.backPaid > 0 ? ' 已回集团现金。' : ' 先留在信用账户现金里摆明。')
      : '，没有余款回现金。')
    + (st.debt > 0
      ? '还欠融资款 ' + _mgMoney(st.debt) + '，' + _mgRatioTxt(acct)
      : '融资欠款已经还清。')
    + (r.realized > 0 ? '这一笔真挣了 ' + _mgMoney(r.realized) + '（已算进卖得的钱里）。'
      : r.realized < 0 ? '这一笔亏了 ' + _mgMoney(-r.realized) + '。' : '这一笔不赚不亏。');
  _mgLog(st, q.today, text);
  _mgMsg = '✔ ' + text;
  return { ok: true, sym: r.sym, name: r.name, qty: r.qty,
    amount: r.amount, fee: r.fee, net: r.net, repay: r.repay,
    backToCash: r.backToCash, backPaid: r.backPaid,
    realized: r.realized, debtAfter: st.debt,
    ratioAfterPct: acct.ratioPct, quote: q, msg: '✔ ' + text };
}
/* 老板亲手拿集团现金还融资欠款（追加保证金还欠款同一回事）。 */
function marginRepay(amount, opts) {
  opts = _mgOpts(opts);
  if (amount && typeof amount === 'object') {
    opts = amount; amount = opts.amount;
  }
  var st = _mgPeek();
  var today = _mgDay();
  if (!st || !(st.debt > 0)) {
    return { ok: false, reason: 'nodebt', msg: '眼下没有融资欠款，不用还，一分没动。' };
  }
  var amt = amount == null || amount === '' ? st.debt : Math.round(+amount);
  if (!isFinite(+amt) || amt <= 0 || amt > st.debt) {
    return { ok: false, reason: 'amount',
      msg: '还款金额得在 ' + _mgMoney(1) + ' 到欠款 ' + _mgMoney(st.debt)
        + ' 之间，定准了再还，一分没动。' };
  }
  var cash = _mgCash();
  if (cash != null && cash < amt) {
    return { ok: false, reason: 'cash',
      msg: '集团账上现金只有 ' + _mgMoneyShort(cash) + '，还 ' + _mgMoneyShort(amt)
        + ' 不够，先少还一截或把现金腾出来，一分没动。' };
  }
  var blocked = _mgGate(amt, opts, '偿还融资欠款');
  if (blocked) return blocked;
  if (!_mgSpend(amt, '偿还信用账户融资欠款 ' + _mgMoney(amt), 'repay')) {
    _mgGateRollback(opts);
    return { ok: false, reason: 'cash', msg: '这笔还款没办成，钱一分没动，稍后再还。' };
  }
  _mgGateCommit(opts);
  st.debt -= amt;
  st.stats.repaid += amt;
  var acct = _mgAccountAt(st, today);
  var text = '集团拿现金偿还信用账户融资欠款 ' + _mgMoney(amt) + '，'
    + (st.debt > 0 ? '还欠 ' + _mgMoney(st.debt) + '，' + _mgRatioTxt(acct)
      : '融资欠款已经还清。');
  _mgLog(st, today, text);
  _mgMsg = '✔ ' + text;
  return { ok: true, amount: amt, debtAfter: st.debt,
    ratioAfterPct: acct.ratioPct, msg: '✔ ' + text };
}
/* 信用账户现金（卖股余款没回成现金时留在这里）亲手转回。 */
function marginWithdraw(opts) {
  opts = _mgOpts(opts);
  var st = _mgPeek();
  if (!st || !(st.creditCash > 0)) {
    return { ok: false, reason: 'none', msg: '信用账户里没有待转回的现金，一分没动。' };
  }
  var amt = st.creditCash;
  if (!_mgEarn(amt, '信用账户现金转回集团现金 ' + _mgMoney(amt), 'withdraw')) {
    return { ok: false, reason: 'cash', msg: '这笔现金眼下转不回去，先留在信用账户里摆明。' };
  }
  st.creditCash = 0;
  var text = '信用账户现金 ' + _mgMoney(amt) + ' 已转回集团现金。';
  _mgLog(st, _mgDay(), text);
  _mgMsg = '✔ ' + text;
  return { ok: true, amount: amt, msg: '✔ ' + text };
}
/* 融券暂未开通：如实明说，不造假单、不落键。 */
function marginShortSell(sym, qty, opts) {
  opts = _mgOpts(opts);
  if (sym && typeof sym === 'object') { opts = sym; qty = opts.qty; sym = opts.sym; }
  var msg = '融券暂未开通：券源还没谈下来，眼下不能借券卖出'
    + (sym ? '（' + String(sym) + '也不例外）' : '')
    + '，不下假单、一分没动。能办的是融资买入二十八家同业股票。';
  _mgMsg = msg;
  return { ok: false, reason: 'notopen', shortOpen: false, msg: msg };
}

/* ---------- 监管问询：只认真实行为，定死不掷骰 ---------- */
function _mgReplyFee(amount) {
  return Math.round(_mgClamp(amount * _mgParams.replyFeeRate,
    _mgParams.replyFeeMin, _mgParams.replyFeeMax));
}
function _mgFine(amount) {
  return Math.round(_mgClamp(amount * _mgParams.fineRate,
    _mgParams.fineMin, _mgParams.fineMax));
}
/* 扫一遍真实行为，列出该发问询函的触发（只读，不落键）：
 * 近七天单笔大额挂单/成交、信用账户单笔大额买卖、持股临近
 * 举牌披露线。key 定死，同一行为只问一次。 */
function _mgTriggers(st, day) {
  var out = [];
  var seen = st ? st.seen : {};
  var push = function (t) {
    if (!seen[t.key]) out.push(t);
  };
  /* 近期大额挂单与成交（盘口账） */
  try {
    var ob = (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross)
      ? GAME.state.cross.orderbook334 : null;
    if (ob && typeof ob === 'object') {
      (Array.isArray(ob.orders) ? ob.orders : []).forEach(function (o) {
        if (!o || _mgBadId(o.sym) || _mgBadId(o.id)) return;
        var placed = Math.round(+o.placedDay || 0);
        if (placed > day || placed < day - 6) return;
        var amount = Math.round((+o.priceC || 0) * (+o.qty || 0) / 100);
        if (amount < _mgParams.bigTradeAmount) return;
        push({ key: 'bigorder|' + String(o.id).slice(0, 40), kind: 'bigorder',
          sym: String(o.sym), name: String(o.name || o.sym).slice(0, 40),
          amount: amount,
          detail: _mgDate(placed) + '挂了一笔' + (o.side === 'sell' ? '卖单' : '买单')
            + '，金额约 ' + _mgMoney(amount) + '，单笔金额偏大，请说明挂单意图与资金来源。' });
      });
      (Array.isArray(ob.fills) ? ob.fills : []).forEach(function (f) {
        if (!f || _mgBadId(f.sym)) return;
        var fillDay = Math.round(+f.day || 0);
        if (fillDay > day || fillDay < day - 6) return;
        var amount = Math.round((+f.amountC || 0) / 100);
        if (amount < _mgParams.bigTradeAmount) return;
        push({ key: 'bigfill|' + String(f.orderId || f.sym) + '|' + fillDay,
          kind: 'bigorder', sym: String(f.sym),
          name: String(f.name || f.sym).slice(0, 40), amount: amount,
          detail: _mgDate(fillDay) + '一笔成交金额约 ' + _mgMoney(amount)
            + '，单笔金额偏大，请说明交易意图与资金来源。' });
      });
    }
  } catch (e) {}
  /* 信用账户单笔大额买卖 */
  if (st) {
    st.trades.forEach(function (t) {
      if (t.day > day || t.day < day - 6) return;
      if (t.amount < _mgParams.bigTradeAmount) return;
      var comp = _mgComp(t.sym, day);
      push({ key: 'margin|' + t.sym + '|' + t.side + '|' + t.day + '|' + t.amount,
        kind: 'margin', sym: t.sym, name: comp ? comp.name : t.sym,
        amount: t.amount,
        detail: _mgDate(t.day) + '信用账户' + (t.side === 'sell' ? '卖出' : '融资买入')
          + (comp ? comp.name : t.sym) + '约 ' + _mgMoney(t.amount)
          + '，单笔金额偏大，请说明交易意图与保证金来源。' });
    });
  }
  /* 持股临近举牌披露线：举牌账的持股比例加信用账户的股 */
  try {
    if (typeof takeoverView === 'function') {
      var tv = takeoverView(day);
      (tv.rows || []).forEach(function (r) {
        var marginQty = st && st.holdings[r.sym] ? st.holdings[r.sym].qty : 0;
        var stakePct = r.stakePct + (r.totalShares > 0
          ? marginQty / r.totalShares * 100 : 0);
        [5, 10, 15, 20, 30].forEach(function (pct) {
          if (stakePct < pct - _mgParams.stakeNearPoints || stakePct >= pct) return;
          var amount = Math.round(r.totalShares * stakePct / 100 * r.priceC / 100);
          push({ key: 'stake|' + r.sym + '|' + pct, kind: 'stake',
            sym: r.sym, name: r.name, amount: amount,
            detail: '持有' + r.name + '约 ' + _mgRound(stakePct, 2)
              + '%，临近 ' + pct + '% 举牌披露线，请说明增持意图，'
              + '跨过披露线时按规矩披露。' });
        });
      });
    }
  } catch (e) {}
  return out;
}
function _mgIssueInquiries(st, day, out) {
  _mgTriggers(st, day).forEach(function (t) {
    /* 满员先腾已了结的旧函：监管不会因为旧函记满就不再发函 */
    while (st.inquiries.length >= _mgParams.inquiryCap) {
      var closedIx = -1;
      for (var ci = st.inquiries.length - 1; ci >= 0; ci--) {
        if (st.inquiries[ci].status !== 'open') { closedIx = ci; break; }
      }
      if (closedIx < 0) break;
      st.inquiries.splice(closedIx, 1);
    }
    if (st.inquiries.length >= _mgParams.inquiryCap) return;
    st.seq += 1;
    var inq = { id: 'MG' + day + '-' + st.seq, kind: t.kind, sym: t.sym,
      name: t.name, day: day, dueDay: day + _mgParams.inquiryReplyDays,
      amount: t.amount, detail: t.detail, status: 'open',
      replyDay: 0, fee: 0, fine: 0 };
    st.inquiries.unshift(inq);
    st.seen[t.key] = day;
    st.stats.inquiries += 1;
    var text = '监管问询函到了（' + _mgDate(day) + '）：' + t.detail
      + '请在 ' + _mgDate(inq.dueDay) + '前回复说明，回复要付合规费用约 '
      + _mgMoney(_mgReplyFee(t.amount)) + '；逾期不回要罚款约 '
      + _mgMoney(_mgFine(t.amount)) + '，并限制融资买入 '
      + _mgParams.restrictDays + ' 天。';
    _mgLog(st, day, text);
    out.inquiriesIssued += 1;
    out.msgs.push(text);
  });
}
/* 老板亲手回复问询函：真扣合规费用，回复完这函就了结。 */
function marginReplyInquiry(id, opts) {
  opts = _mgOpts(opts);
  if (id && typeof id === 'object') { opts = id; id = opts.id; }
  var st = _mgPeek();
  var today = _mgDay();
  var inq = null;
  if (st) st.inquiries.forEach(function (x) { if (x.id === String(id)) inq = x; });
  if (!inq) {
    return { ok: false, reason: 'none', msg: '没找着这封问询函，先看监管问询一栏，一分没动。' };
  }
  if (inq.status === 'replied') {
    return { ok: false, reason: 'replied', msg: '这封问询函已经回复过了，不用再回，一分没动。' };
  }
  if (inq.status === 'penalized') {
    return { ok: false, reason: 'penalized', msg: '这封问询函逾期已经受罚了结，回复也晚了，一分没动。' };
  }
  if (today > inq.dueDay) {
    return { ok: false, reason: 'overdue',
      msg: '这封问询函回复期限是 ' + _mgDate(inq.dueDay)
        + '，已经逾期，罚款与限制融资按规矩办，一分没动。' };
  }
  var fee = _mgReplyFee(inq.amount);
  var cash = _mgCash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash',
      msg: '回复说明要付合规费用 ' + _mgMoney(fee) + '，集团账上现金只有 '
        + _mgMoneyShort(cash) + '，先把现金腾出来再回复，一分没动。' };
  }
  var blocked = _mgGate(fee, opts, '回复监管问询函');
  if (blocked) return blocked;
  if (!_mgSpend(fee, '回复监管问询函合规费用：' + (inq.name || inq.sym)
    + ' ' + _mgMoney(fee), inq.id)) {
    _mgGateRollback(opts);
    return { ok: false, reason: 'cash', msg: '回复没办成，合规费用一分没动，稍后再回。' };
  }
  _mgGateCommit(opts);
  inq.status = 'replied';
  inq.replyDay = today;
  inq.fee = fee;
  st.stats.replyFees += fee;
  var text = '集团已回复监管问询函（' + (inq.name || inq.sym) + '，'
    + _mgDate(inq.day) + '来函）：说明了交易意图与资金来源，'
    + '合规费用真扣集团现金 ' + _mgMoney(fee) + '，这封函了结，不受罚。';
  _mgLog(st, today, text);
  _mgMsg = '✔ ' + text;
  return { ok: true, id: inq.id, fee: fee, msg: '✔ ' + text };
}

/* ---------- 逐日结算：计息、担保检查强平、问询与逾期 ----------
 * 按日子一格一格往前结：每天先计息真扣（扣不成的并入欠款），
 * 再看担保比例，跌破平仓线强行卖股真卖真还；然后扫真实行为
 * 发问询函，最后逾期未回的罚款限制融资。重复调不重复扣，
 * 快进多天与逐日调结果一致。没开过信用账户且无触发行为时
 * 调用不落键。 */
function marginTick(day) {
  var out = { ok: true, settledDays: 0, interestPaid: 0, interestOwed: 0,
    forced: [], inquiriesIssued: 0, penalized: 0, msgs: [] };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return out;
  var today = _mgDay();
  var target = (day == null) ? today
    : Math.min(today, Math.round(_mgNum(day, 1, 100000, today)));
  var st = _mgPeek();
  if (!st) {
    /* 没开过信用账户：只有真触发监管问询才落键发函 */
    if (!_mgTriggers(null, target).length) return out;
    st = _mgEnsure();
    if (!st) return out;
    st.lastTickDay = target;
    _mgIssueInquiries(st, target, out);
    out.settledDays = 1;
    return out;
  }
  if (target <= st.lastTickDay) return out;
  for (var d = st.lastTickDay + 1; d <= target; d++) {
    out.settledDays += 1;
    /* 逐日计息：真扣集团现金，现金不够的并入欠款明说 */
    if (st.debt > 0) {
      var interest = _mgDailyInterest(st.debt);
      if (_mgSpend(interest, '信用账户融资利息（' + _mgDate(d)
        + '，年 ' + marginRatePct() + '%）：' + _mgMoney(interest), 'interest')) {
        st.stats.interestPaid += interest;
        out.interestPaid += interest;
      } else {
        st.debt += interest;
        st.stats.interestOwed += interest;
        out.interestOwed += interest;
        var owedTxt = _mgDate(d) + '融资利息 ' + _mgMoney(interest)
          + ' 集团现金不够扣，已并入融资欠款，欠款共 ' + _mgMoney(st.debt) + '。';
        _mgLog(st, d, owedTxt);
        out.msgs.push(owedTxt);
      }
    }
    /* 担保比例检查：预警明示，跌破平仓线强行卖股 */
    var acct = _mgAccountAt(st, d);
    if (acct.status === 'warn' && st.lastWarnDay < d) {
      st.lastWarnDay = d;
      var warnTxt = _mgDate(d) + '，' + _mgRatioTxt(acct);
      _mgLog(st, d, warnTxt);
      out.msgs.push(warnTxt);
    } else if (acct.status === 'liquidate') {
      var guard = 0;
      while (guard++ < 60) {
        acct = _mgAccountAt(st, d);
        if (acct.status !== 'liquidate' || !acct.rows.length) break;
        var row = acct.rows[0]; /* 先卖市值最大的一家 */
        /* 卖多少：卖到比例回到平仓线以上估算股数，至少一手，
         * 不足一手卖清；估不准就整家卖，下一轮再看比例。 */
        var needNet = Math.max(0, Math.ceil(
          (acct.debt * _mgParams.liqRatioPct / 100
            - acct.posValue - acct.creditCash)
          / (1 - _mgParams.liqRatioPct / 100) * -1));
        var priceYuan = row.priceC / 100;
        var sellQty = priceYuan > 0
          ? Math.min(row.qty, Math.max(_mgParams.lot,
              Math.ceil(needNet / priceYuan / _mgParams.lot) * _mgParams.lot))
          : row.qty;
        if (sellQty > row.qty) sellQty = row.qty;
        var r = _mgSellInto(st, row.sym, sellQty, d, true);
        if (!r) break;
        out.forced.push(r);
        var after = _mgAccountAt(st, d);
        var forceTxt = _mgDate(d) + '维持担保比例跌破 ' + _mgParams.liqRatioPct
          + '% 平仓线，强行卖出' + r.name + ' ' + r.qty.toLocaleString('zh-CN')
          + ' 股，每股 ' + _mgPriceC(r.priceC) + '，扣费用后卖得 '
          + _mgMoney(r.net) + '，先还融资欠款 ' + _mgMoney(r.repay)
          + (r.backToCash > 0 ? '，余款 ' + _mgMoney(r.backToCash) + ' 回集团现金。' : '。')
          + (st.debt > 0 ? '还欠融资款 ' + _mgMoney(st.debt) + '，' + _mgRatioTxt(after)
            : '融资欠款已经还清。');
        _mgLog(st, d, forceTxt);
        out.msgs.push(forceTxt);
      }
      acct = _mgAccountAt(st, d);
      if (acct.status === 'debtOnly') {
        var shortTxt = _mgDate(d) + '信用账户股票强行卖光后还差融资款 '
          + _mgMoney(st.debt) + '，差额记成欠款摆明：利息逐日照算，'
          + '老板拿集团现金亲手还清。';
        _mgLog(st, d, shortTxt);
        out.msgs.push(shortTxt);
      }
    }
    /* 监管问询触发与逾期受罚 */
    _mgIssueInquiries(st, d, out);
    st.inquiries.forEach(function (inq) {
      if (inq.status !== 'open' || inq.dueDay >= d) return;
      var fine = _mgFine(inq.amount);
      var paid = 0;
      var cash = _mgCash();
      if (cash != null && cash >= fine) {
        if (_mgSpend(fine, '监管问询逾期罚款：' + (inq.name || inq.sym)
          + ' ' + _mgMoney(fine), inq.id)) paid = fine;
      } else if (cash != null && cash > 0) {
        if (_mgSpend(cash, '监管问询逾期罚款（先付一部分）：'
          + (inq.name || inq.sym) + ' ' + _mgMoney(cash), inq.id)) paid = cash;
      }
      var unpaid = fine - paid;
      if (unpaid > 0) st.debt += unpaid;
      inq.status = 'penalized';
      inq.fine = fine;
      st.stats.fines += fine;
      st.restrictedUntilDay = Math.max(st.restrictedUntilDay,
        d + _mgParams.restrictDays);
      out.penalized += 1;
      var fineTxt = '监管问询函逾期未回（' + (inq.name || inq.sym) + '，'
        + _mgDate(inq.day) + '来函、' + _mgDate(inq.dueDay) + '到期）：罚款 '
        + _mgMoney(fine)
        + (paid >= fine ? '已真扣集团现金。'
          : paid > 0 ? '集团现金只够先付 ' + _mgMoney(paid)
            + '，差额 ' + _mgMoney(unpaid) + ' 并入融资欠款摆明。'
          : '集团现金不够扣，整笔 ' + _mgMoney(unpaid) + ' 并入融资欠款摆明。')
        + '限制融资买入到 ' + _mgDate(st.restrictedUntilDay)
        + '，卖股还欠款不受限制。';
      _mgLog(st, d, fineTxt);
      out.msgs.push(fineTxt);
    });
    st.lastTickDay = d;
  }
  return out;
}

/* ---------- 界面卡 ---------- */
var _mgCss = '.mgBtn{min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;'
  + 'border-radius:10px;border:1px solid var(--line,#888);cursor:pointer}'
  + '.mgBtnHot{border:2px solid var(--acc,#2e7d5b);font-weight:800}'
  + '.mgInput{min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;'
  + 'border-radius:10px;border:1px solid var(--line,#888);width:130px;box-sizing:border-box}';
function _mgInstallStyle() {
  try {
    if (typeof document === 'undefined' || !document.createElement || !document.head) return;
    if (document.getElementById && document.getElementById('mgStyle')) return;
    var s = document.createElement('style');
    s.id = 'mgStyle';
    s.textContent = _mgCss;
    document.head.appendChild(s);
  } catch (e) {}
}
function _mgBtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);'
    + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _mgInputStyle() {
  return 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);width:130px;box-sizing:border-box;';
}
function _mgChangeTxt(changePct) {
  var v = _mgRound(changePct, 2);
  if (v > 0) return '<span style="color:#d33">▲ +' + v + '%</span>';
  if (v < 0) return '<span style="color:#1a9e54">▼ ' + v + '%</span>';
  return '<span style="color:var(--mut)">● 0%</span>';
}
function _mgBuyPreviewHTML(q) {
  if (!q || !q.ok) return _mgEsc(q ? q.msg : '');
  return '融资买入<b>' + _mgEsc(q.name) + '</b> ' + q.qty.toLocaleString('zh-CN')
    + ' 股，每股 ' + _mgPriceC(q.priceC) + '（今日 ' + _mgChangeTxt(q.changePct)
    + '），连费用成交 ' + _mgMoney(q.total) + '：保证金真扣集团现金 '
    + _mgMoney(q.margin) + '，融资借入 ' + _mgMoney(q.borrow) + '（杠杆约 '
    + q.leverage + ' 倍，至多两倍）。利率年 ' + q.ratePct
    + '% 逐日计息，买完每天利息约 ' + _mgMoney(q.dailyInterestAfter)
    + '；维持担保比例约 ' + q.ratioAfterPct + '%，预警线 '
    + _mgParams.warnRatioPct + '%、平仓线 ' + _mgParams.liqRatioPct
    + '%，跌破平仓线逐日强行卖股。卖掉先还融资、余款才回现金。'
    + (q.can ? '' : '<b>' + _mgEsc(q.why) + '</b>');
}
function _mgSellPreviewHTML(q) {
  if (!q || !q.ok) return _mgEsc(q ? q.msg : '');
  if (!q.can) return '<b>' + _mgEsc(q.why) + '</b>';
  return '卖出<b>' + _mgEsc(q.name) + '</b> ' + q.qty.toLocaleString('zh-CN')
    + ' 股，每股 ' + _mgPriceC(q.priceC) + '（今日 ' + _mgChangeTxt(q.changePct)
    + '），扣费用后卖得 ' + _mgMoney(q.net) + '：先还融资欠款 '
    + _mgMoney(q.repay)
    + (q.backToCash > 0 ? '，余款 ' + _mgMoney(q.backToCash) + ' 回集团现金。'
      : '，没有余款回现金。')
    + (q.debtAfter > 0 ? '还欠融资款 ' + _mgMoney(q.debtAfter) + '。'
      : '融资欠款还清。');
}
function marginCardHTML() {
  var v = marginView();
  var msg = _mgMsg;
  _mgMsg = '';
  if (!v.companies.length) {
    return '<div class="miniCard glass" id="marginCard" style="margin-bottom:12px">'
      + '<h4>融资融券与监管</h4><div style="font-size:12px;color:var(--mut);font-weight:700">'
      + '同业公司名单眼下暂缺，先看七行业指数。</div></div>';
  }
  var sel = null;
  v.companies.forEach(function (c) { if (c.sym === _mgUiSym) sel = c; });
  if (!sel) { sel = v.companies[0]; _mgUiSym = sel.sym; }
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">'
      + label + '</div><div style="font-size:17px;font-weight:800">' + _mgEsc(val)
      + '</div><div style="font-size:11px;color:var(--mut);font-weight:700">'
      + _mgEsc(sub) + '</div></div>';
  };
  var kpis = marginKpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var options = v.companies.map(function (c) {
    return '<option value="' + _mgEsc(c.sym) + '"'
      + (c.sym === sel.sym ? ' selected' : '') + '>'
      + _mgEsc(c.name) + '（' + _mgEsc(c.sectorName) + '）每股 '
      + _mgPriceC(c.priceC)
      + (c.heldQty > 0 ? ' · 信用账户持有 ' + c.heldQty.toLocaleString('zh-CN') + ' 股' : '')
      + '</option>';
  }).join('');
  var holdingRows = v.holdings.length ? v.holdings.map(function (r) {
    var pnlColor = r.floatPnl > 0 ? '#d33' : r.floatPnl < 0 ? '#1a9e54' : 'var(--mut)';
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));'
      + 'font-size:12px;font-weight:700;line-height:1.7"><b>' + _mgEsc(r.name) + '</b>（'
      + _mgEsc(r.sectorName) + '）' + r.qty.toLocaleString('zh-CN') + ' 股（可卖 '
      + r.availQty.toLocaleString('zh-CN') + ' 股）· 每股 ' + _mgPriceC(r.priceC)
      + ' ' + _mgChangeTxt(r.changePct) + ' · 市值 ' + _mgMoneyShort(r.value)
      + ' · 成本 ' + _mgMoneyShort(r.cost) + ' · <span style="color:' + pnlColor + '">'
      + (r.floatPnl > 0 ? '▲ ' : r.floatPnl < 0 ? '▼ ' : '● ')
      + '浮动盈亏 ' + (r.floatPnl > 0 ? '+' : '') + _mgMoneyShort(r.floatPnl)
      + '</span></div>';
  }).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0">'
      + '信用账户里还没有股票。保证金至少占成交额一半，借来的钱逐日计息。</div>';
  var inquiryRows = v.inquiries.length ? v.inquiries.slice(0, 6).map(function (x) {
    var state = x.status === 'open'
      ? '待回复 · ' + _mgDate(x.dueDay) + '前回复，合规费用约 ' + _mgMoney(_mgReplyFee(x.amount))
        + '，逾期罚款约 ' + _mgMoney(_mgFine(x.amount)) + ' 并限制融资 '
        + _mgParams.restrictDays + ' 天'
      : x.status === 'replied'
        ? '已回复（' + _mgDate(x.replyDay) + '，合规费用 ' + _mgMoney(x.fee) + '）'
        : '逾期受罚（罚款 ' + _mgMoney(x.fine) + '）';
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));'
      + 'font-size:12px;font-weight:700;line-height:1.7"><b>问询函 · '
      + _mgEsc(x.name || x.sym) + '</b>（' + _mgDate(x.day) + '来函）<br>'
      + _mgEsc(x.detail) + '<br>' + state
      + (x.status === 'open'
        ? '<br><button class="actBtn mgBtn mgBtnHot" data-mg-reply="' + _mgEsc(x.id)
          + '" style="' + _mgBtnStyle(true) + '">亲手回复说明（付合规费用 '
          + _mgMoney(_mgReplyFee(x.amount)) + '）</button>'
        : '')
      + '</div>';
  }).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0">'
      + '眼下没有问询函。单笔大额挂单、持股临近举牌披露线、信用账户大额买卖，'
      + '都会招来问询函，给五天回复。</div>';
  var buyQ = marginQuoteBuy(sel.sym, _mgUiQty,
    _mgUiMargin === '' ? null : +_mgUiMargin);
  var sellQ = marginQuoteSell(sel.sym,
    _mgUiSellQty === '' ? null : +_mgUiSellQty);
  return '<div class="miniCard glass" id="marginCard" style="margin-bottom:12px"><h4>融资融券与监管</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">' + _mgEsc(v.dateTxt)
    + '，集团信用账户可以融资买入二十八家同业股票：保证金真扣集团现金，'
    + '借来的钱逐日计息，信用账户的股单独记账，卖掉先还融资、余款才回现金。'
    + _mgEsc(v.ratioTxt)
    + (v.restrictedTxt ? _mgEsc(v.restrictedTxt) : '')
    + '集团账上现金 ' + (v.cash == null ? '暂缺' : _mgMoneyShort(v.cash)) + '。</div>'
    + '<div class="toolRow"><span class="cnt mgMsg" role="status" aria-live="polite">'
    + _mgEsc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">融资买入</div>'
    + '<label style="font-size:11.5px;font-weight:700">公司 <select data-mg-field="sym" class="mgInput" style="'
    + _mgInputStyle() + 'width:auto">' + options + '</select></label>'
    + '<label style="font-size:11.5px;font-weight:700">股数 <input type="number" inputmode="numeric" min="'
    + _mgParams.lot + '" step="' + _mgParams.lot + '" value="' + _mgUiQty
    + '" data-mg-field="qty" class="mgInput" style="' + _mgInputStyle() + '"></label>'
    + '<label style="font-size:11.5px;font-weight:700">保证金（元，留空按一半） '
    + '<input type="number" inputmode="numeric" min="0" step="1000" value="'
    + _mgEsc(_mgUiMargin) + '" data-mg-field="margin" class="mgInput" style="'
    + _mgInputStyle() + '"></label>'
    + '<div data-mg-buy-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
    + _mgBuyPreviewHTML(buyQ) + '</div>'
    + '<button class="actBtn mgBtn mgBtnHot" data-mg-buy="1" style="' + _mgBtnStyle(true)
    + '">按上面选的融资买入</button></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">卖出还融资</div>'
    + '<label style="font-size:11.5px;font-weight:700">卖出股数（留空卖可卖的全部） '
    + '<input type="number" inputmode="numeric" min="0" step="' + _mgParams.lot
    + '" value="' + _mgEsc(_mgUiSellQty) + '" data-mg-field="sellQty" class="mgInput" style="'
    + _mgInputStyle() + '"></label>'
    + '<div data-mg-sell-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
    + _mgSellPreviewHTML(sellQ) + '</div>'
    + '<button class="actBtn mgBtn mgBtnHot" data-mg-sell="1" style="' + _mgBtnStyle(true)
    + '">卖出上面选的公司股票还融资</button>'
    + (v.debt > 0
      ? '<div style="margin-top:6px"><label style="font-size:11.5px;font-weight:700">'
        + '拿现金还欠款（元，留空还清 ' + _mgMoney(v.debt) + '） '
        + '<input type="number" inputmode="numeric" min="0" step="1000" value="'
        + _mgEsc(_mgUiRepay) + '" data-mg-field="repay" class="mgInput" style="'
        + _mgInputStyle() + '"></label>'
        + '<button class="actBtn mgBtn" data-mg-repay="1" style="' + _mgBtnStyle(false)
        + '">亲手还融资欠款</button></div>'
      : '')
    + (v.creditCash > 0
      ? '<div style="font-size:12px;font-weight:700;line-height:1.7">信用账户现金 '
        + _mgMoney(v.creditCash) + ' 待转回。'
        + '<button class="actBtn mgBtn" data-mg-withdraw="1" style="' + _mgBtnStyle(false)
        + '">转回集团现金</button></div>'
      : '')
    + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">融券</div>'
    + '<div style="font-size:12px;font-weight:700;line-height:1.7">' + _mgEsc(v.shortTxt) + '</div>'
    + '<button class="actBtn mgBtn" data-mg-short="1" style="' + _mgBtnStyle(false)
    + '">融券卖出（暂未开通）</button></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">信用账户持股</div>'
    + holdingRows + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">监管问询</div>'
    + inquiryRows + '</div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) {
        return _mgEsc(_mgDate(x.day) + ' · ' + x.text);
      }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _mgConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function _mgReadForm(root) {
  var fields = {};
  root.querySelectorAll('[data-mg-field]').forEach(function (inp) {
    fields[inp.getAttribute('data-mg-field')] = inp.value;
  });
  return { sym: fields.sym || _mgUiSym, qty: fields.qty,
    margin: fields.margin, sellQty: fields.sellQty, repay: fields.repay };
}
function _mgSyncUi(form) {
  if (_mgComp(form.sym)) _mgUiSym = form.sym;
  if (isFinite(+form.qty) && +form.qty > 0) _mgUiQty = Math.round(+form.qty);
  _mgUiMargin = form.margin == null ? '' : String(form.margin);
  _mgUiSellQty = form.sellQty == null ? '' : String(form.sellQty);
  _mgUiRepay = form.repay == null ? '' : String(form.repay);
}
function marginBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _mgMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var refreshPreview = function () {
    var form = _mgReadForm(root);
    _mgSyncUi(form);
    root.querySelectorAll('[data-mg-buy-preview]').forEach(function (el) {
      el.innerHTML = _mgBuyPreviewHTML(marginQuoteBuy(_mgUiSym, _mgUiQty,
        _mgUiMargin === '' ? null : +_mgUiMargin));
    });
    root.querySelectorAll('[data-mg-sell-preview]').forEach(function (el) {
      el.innerHTML = _mgSellPreviewHTML(marginQuoteSell(_mgUiSym,
        _mgUiSellQty === '' ? null : +_mgUiSellQty));
    });
  };
  root.querySelectorAll('[data-mg-field]').forEach(function (inp) {
    if (inp.addEventListener) {
      inp.addEventListener('change', refreshPreview);
      inp.addEventListener('input', refreshPreview);
    }
  });
  var withGate = function (run) {
    var r = run({});
    if (r && r.needFounderConfirm && _mgConfirm(r.msg + '\n确认要办吗？')) {
      r = run({ founderConfirmed: true });
    }
    return r;
  };
  root.querySelectorAll('[data-mg-buy]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _mgReadForm(root);
      _mgSyncUi(form);
      var margin = _mgUiMargin === '' ? null : +_mgUiMargin;
      var q = marginQuoteBuy(_mgUiSym, _mgUiQty, margin);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_mgConfirm('集团信用账户融资买入' + q.name + ' '
        + q.qty.toLocaleString('zh-CN') + ' 股，连费用成交 ' + _mgMoney(q.total)
        + '：保证金真扣集团现金 ' + _mgMoney(q.margin) + '，融资借入 '
        + _mgMoney(q.borrow) + '，利率年 ' + q.ratePct + '% 逐日计息，确认吗？')) return;
      var r = withGate(function (opts) {
        return marginBuy(_mgUiSym, _mgUiQty, margin, opts);
      });
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mg-sell]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _mgReadForm(root);
      _mgSyncUi(form);
      var sellQty = _mgUiSellQty === '' ? null : +_mgUiSellQty;
      var q = marginQuoteSell(_mgUiSym, sellQty);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      if (!_mgConfirm('集团信用账户卖出' + q.name + ' '
        + q.qty.toLocaleString('zh-CN') + ' 股，扣费用后卖得 ' + _mgMoney(q.net)
        + '，先还融资欠款 ' + _mgMoney(q.repay)
        + (q.backToCash > 0 ? '，余款 ' + _mgMoney(q.backToCash) + ' 回集团现金' : '')
        + '，确认吗？')) return;
      var r = marginSell(_mgUiSym, sellQty);
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mg-repay]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _mgReadForm(root);
      _mgSyncUi(form);
      var amount = _mgUiRepay === '' ? null : +_mgUiRepay;
      if (!_mgConfirm('拿集团现金偿还信用账户融资欠款'
        + (amount == null ? '（还清）' : ' ' + _mgMoney(amount)) + '，确认吗？')) return;
      var r = withGate(function (opts) { return marginRepay(amount, opts); });
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mg-withdraw]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = marginWithdraw();
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mg-short]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _mgReadForm(root);
      _mgSyncUi(form);
      var r = marginShortSell(_mgUiSym, _mgUiQty);
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-mg-reply]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.getAttribute('data-mg-reply');
      if (!_mgConfirm('亲手回复这封监管问询函，说明交易意图与资金来源，'
        + '合规费用真扣集团现金，确认吗？')) return;
      var r = withGate(function (opts) { return marginReplyInquiry(id, opts); });
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：把融资融券与监管卡摆到举牌收购卡下方，打开时
 * 先补跑逐日结算（计息、强平、问询），按钮点完重画。 */
function marginMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  _mgInstallStyle();
  try { marginTick(); } catch (e) {}
  var card = document.createElement('div');
  card.innerHTML = '<div id="marginBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#marginBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = marginCardHTML();
    marginBind(box, draw);
  };
  draw();
}
