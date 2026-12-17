/* ================= 创始人一屏总览（sandbox/founder-view-ops.js）v3.39 =================
 * 资本页上给老板一屏看清自己的家底与公司的盘子，全是现账只读：
 * 个人持股数量、持股市值、控股比例、限售与解禁日子、质押股数、
 * 持股成本；前十大股东与机构持仓近九十天的增减；增减持与解禁
 * 日历（解禁、分红除权、已披露的减持计划窗口）。还没挂牌上市
 * 就明说在筹备的哪一步、还差什么，绝不假装已经上市：未上市
 * 只摆控股比例，股数与市值等挂牌后按总股本与股价核定，读不到
 * 的一律明说暂缺，不编数。个人账户与集团账户严格隔离摆在一
 * 处：个人银行与证券现金是老板自己的钱，集团现金是公司的钱，
 * 两边分开记、分开花；总市值不是公司现金，股价涨了只是持股
 * 市值好看，不给集团加一分现金，只有发行股份、出售持股这类
 * 真金白银的买卖才产生资金流动。
 * 老板亲手一动作：设定增减持意向提醒（盯控股比例或解禁日子，
 * 到点提醒亲手决定），或分红再投资计划（分红到账后按定好的
 * 比例留作再投资意向，到账时提醒）。设定与改动真扣小额咨询
 * 费，只扣个人账户、绝不扣集团现金；同一种计划三十天内只能
 * 改一次。计划只是意向与提醒：不自动买卖、不自动再投资、不
 * 直接产生现金，到点仍由老板亲手拍板。任何拒绝（计划种类
 * 不对、比例定得不对、与现有计划一模一样、冷却中、个人账户
 * 钱不够、个人账户账目暂缺）都一分不动、不落键。开局零变化：
 * 只看卡不落键，第一次设定计划才落键。
 * 状态挂 GAME.state.cross.founderview339（随全量克隆进存档，
 * 格式仍为 1），懒种子清洗；旧档没有这一格照常打开。文案只
 * 写游戏世界里的事，日期一律年月日，金额元记账（个人与集团
 * 账户原账以分记，摆出来时换算成元）。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 capital/capital.js、capital/listed.js 之后
 *     （读股权结构、上市账、前十大股东与日历现账；两者不在场
 *     时对应读数明说暂缺，不编数、不替它们落键）。
 *   - 界面：资本页私人银行卡附近挂 founderViewMount(el) 一行；
 *     或摆 founderViewCardHTML() 后 founderViewBind(box, 重画)。
 *   - 日界调 founderViewTick(day) 一行（到点提醒：解禁临近、
 *     控股比例越过定好的线、分红到账；幂等，没设定过计划时
 *     不落键）；读档后调 founderViewRestore(存档里的
 *     cross.founderview339，旧档传 undefined)——恢复强制覆盖。
 *   - 本卡只读汇总不进资产负债：持股市值、个人与集团现金都
 *     是现账的影子，汇总时认原账，不要把这里的数再加一遍。 */
var _fvParams = {
  feeYuan: 3000,        /* 设定或改动一种计划的咨询费（元，只扣个人账户） */
  cooldownDays: 30,     /* 同一种计划两次设定之间至少隔这么多天 */
  leadDaysMin: 1, leadDaysMax: 180,   /* 解禁提醒提前天数 */
  leadDaysDft: 30,
  logCap: 40,
};
var _fvMsg = '';
var _fvUi = { direction: 'watch', thresholdPct: '', leadDays: '30', reinvestPct: '50' };
function _fvNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _fvRound(v, digits) {
  if (!isFinite(+v)) return 0;
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _fvBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _fvDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _fvDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _fvMoney(n) {
  var v = Math.round(+n || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
function _fvMoneyShort(n) {
  var v = +n || 0;
  if (Math.abs(v) >= 100000000) return '约 ¥' + _fvRound(v / 100000000, 2).toLocaleString('zh-CN') + ' 亿元';
  if (Math.abs(v) >= 10000) return '约 ¥' + _fvRound(v / 10000, 1).toLocaleString('zh-CN') + ' 万元';
  return _fvMoney(v);
}
function _fvPriceC(c) {
  var v = Math.round(+c || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v / 100).toLocaleString('zh-CN',
    { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}
function _fvEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _fvOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _fvGroupCash() {
  try {
    return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money
      && isFinite(+GAME.state.money.cash)) ? +GAME.state.money.cash : null;
  } catch (e) { return null; }
}

/* ---------- 现账只读：股权、上市账、两个账户 ----------
 * 只读 GAME.state.capital 原账并钳回界内，不替资本账落键、
 * 不替它清洗；资本账还没建时一律暂缺。 */
function _fvCap() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.capital : null;
    return (st && typeof st === 'object' && !Array.isArray(st)) ? st : null;
  } catch (e) { return null; }
}
function _fvPct(v) { return _fvRound(_fvNum(v, 0, 100, 0), 2); }
function _fvBooks(day) {
  var st = _fvCap();
  var eq = (st && st.equityStruct && typeof st.equityStruct === 'object') ? st.equityStruct : null;
  var L = (st && st.listed && typeof st.listed === 'object' && !Array.isArray(st.listed)) ? st.listed : null;
  var sharesTotal = L ? Math.round(_fvNum(L.sharesTotal, 0, 1e12, 0)) : 0;
  var listDayRaw = L ? Math.round(_fvNum(L.listDay, 0, 100000, 0)) : 0;
  /* 挂牌日在未来就不算已上市：不提前摆股数市值、不假上市 */
  var listed = !!(L && L.listed && typeof L.code === 'string' && L.code && sharesTotal > 0
    && !(listDayRaw > day));
  /* 控股比例账缺就明说暂缺，不拿零冒充 */
  var founderPct = (eq && typeof eq.founderPct === 'number' && isFinite(eq.founderPct))
    ? _fvPct(eq.founderPct) : null;
  var founderShares = listed && founderPct != null
    ? Math.round(sharesTotal * founderPct / 100) : null;
  /* 股价认最近一根已发生的行情，没有行情认发行价，都没有就暂缺 */
  var priceC = null, prevCloseC = null, barDay = null;
  if (listed) {
    var bars = Array.isArray(L.bars) ? L.bars : [];
    bars.forEach(function (b) {
      if (!b || typeof b !== 'object') return;
      var d = Math.round(+b.d || 0), c = Math.round(+b.c || 0);
      if (!(d > 0 && c > 0) || d > day) return;
      if (barDay == null || d >= barDay) {
        barDay = d; priceC = c;
        prevCloseC = Math.round(+b.prevCloseC || 0) > 0 ? Math.round(+b.prevCloseC) : null;
      }
    });
    if (priceC == null && Math.round(+L.issuePriceC || 0) > 0) {
      priceC = Math.round(+L.issuePriceC);
    }
  }
  var listDay = listed ? Math.round(_fvNum(L.listDay, 0, 100000, 0)) : 0;
  var founderUnlockDay = listed && listDay > 0 ? listDay + 1095 : null;
  var placementLocked = 0;
  if (listed && Array.isArray(L.placementLocks)) {
    L.placementLocks.forEach(function (x) {
      if (x && x.holder === '创始人' && !x.released) {
        placementLocked += Math.round(_fvNum(x.shares, 0, 1e12, 0));
      }
    });
  }
  if (founderShares != null) placementLocked = Math.min(placementLocked, founderShares);
  var pledgeShares = listed && L.pledge && typeof L.pledge === 'object'
    ? Math.round(_fvNum(L.pledge.shares, 0, 1e12, 0)) : 0;
  if (founderShares != null) pledgeShares = Math.min(pledgeShares, founderShares);
  var locked = !!(listed && founderUnlockDay != null && day < founderUnlockDay);
  var restrictedShares = founderShares == null ? null
    : locked ? founderShares : placementLocked;
  var costC = null, costShares = null;
  if (listed && Array.isArray(L.costLots) && L.costLots.length) {
    costC = 0; costShares = 0;
    L.costLots.forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      costShares += Math.round(_fvNum(x.shares, 0, 1e12, 0));
      costC += Math.round(_fvNum(x.costC, 0, 1e15, 0));
    });
    if (!(costShares > 0)) { costC = null; costShares = null; }
  }
  var fAcct = st && st.accounts && st.accounts.founder
    && typeof st.accounts.founder === 'object' ? st.accounts.founder : null;
  var cAcct = st && st.accounts && st.accounts.corp
    && typeof st.accounts.corp === 'object' ? st.accounts.corp : null;
  var secCashC = function (a) {
    if (!a || !a.sec || typeof a.sec !== 'object') return null;
    var s = 0, seen = false;
    ['availC', 'frozenC', 'unsettledC'].forEach(function (k) {
      if (isFinite(+a.sec[k])) { s += Math.round(+a.sec[k]); seen = true; }
    });
    return seen ? s : null;
  };
  var personalBankC = fAcct && isFinite(+fAcct.bankC) ? Math.round(+fAcct.bankC) : null;
  var ipo = st && st.ipo && typeof st.ipo === 'object' && !Array.isArray(st.ipo) ? st.ipo : null;
  return {
    st: st, eq: eq, L: L, listed: listed,
    code: listed ? String(L.code).slice(0, 20) : '',
    name: L && typeof L.name === 'string' && L.name ? String(L.name).slice(0, 40) : '行无疆',
    stage: listed ? '已上市' : (ipo && typeof ipo.stage === 'string' && ipo.stage
      ? String(ipo.stage).slice(0, 20) : '未启动'),
    sharesTotal: listed ? sharesTotal : null,
    sharesFloat: listed ? Math.min(sharesTotal,
      Math.round(_fvNum(L.sharesFloat, 0, 1e12, 0))) : null,
    founderPct: founderPct, founderShares: founderShares,
    priceC: priceC, prevCloseC: prevCloseC, barDay: barDay,
    changePct: priceC != null && prevCloseC > 0
      ? _fvRound((priceC / prevCloseC - 1) * 100, 2) : null,
    listDay: listDay || null, founderUnlockDay: founderUnlockDay,
    locked: locked, restrictedShares: restrictedShares,
    placementLockedShares: listed ? placementLocked : null,
    pledgeShares: listed ? pledgeShares : null,
    sellableShares: founderShares == null ? null
      : locked ? 0 : Math.max(0, founderShares - pledgeShares - placementLocked),
    costC: costC, costShares: costShares,
    personalBankC: personalBankC,
    personalSecCashC: secCashC(fAcct),
    corpSecCashC: secCashC(cAcct),
    divTaxHist: fAcct && Array.isArray(fAcct.divTaxHist) ? fAcct.divTaxHist : [],
  };
}
var _fvHolderLabels = {
  founderPct: '创始人（控股股东）', familyPct: '家族持股',
  platformPct: '员工持股平台', investorPct: '早期投资人',
  employeePct: '员工行权持股', esop2Pct: '二期员工持股',
  bondholderPct: '可转债转股股东', treasuryPct: '库存股',
  placementPct: '定向增发认购股东',
};
/* 前十大股东：已上市认股东名册现账（含机构近九十天增减）；
 * 名册读不到时按股权结构与配售名册摆，机构变化明说暂缺。 */
function _fvTopHolders(books, day) {
  if (!books.listed) return { rows: [], changeKnown: false };
  if (typeof capListedTopHolders === 'function') {
    try {
      var rows = capListedTopHolders();
      if (Array.isArray(rows) && rows.length) {
        return { changeKnown: true, rows: rows.slice(0, 10).map(function (r, i) {
          return { rank: i + 1, name: String(r.name || '').slice(0, 40),
            shares: Math.round(_fvNum(r.shares, 0, 1e12, 0)),
            pct: _fvPct(r.pct),
            changeShares: isFinite(+r.changeShares) ? Math.round(+r.changeShares) : null,
            kind: String(r.kind || '').slice(0, 20),
            lockNote: String(r.lockNote || '').slice(0, 40) };
        }) };
      }
    } catch (e) {}
  }
  var total = books.sharesTotal, out = [];
  if (books.eq) {
    Object.keys(_fvHolderLabels).forEach(function (k) {
      var pct = _fvPct(books.eq[k]);
      if (pct > 0) out.push({ name: _fvHolderLabels[k],
        shares: Math.round(total * pct / 100), pct: pct,
        changeShares: null, kind: '上市前股东',
        lockNote: k === 'founderPct' || k === 'familyPct' ? '限售36个月'
          : k === 'platformPct' || k === 'esop2Pct' || k === 'investorPct'
            ? '限售12个月' : '' });
    });
  }
  var instTotal = 0;
  var insts = books.L && Array.isArray(books.L.institutions) ? books.L.institutions : [];
  insts.forEach(function (inst) {
    if (!inst || !inst.name) return;
    var shares = Math.min(books.sharesFloat || total,
      Math.round(_fvNum(inst.shares0, 0, 1e12, 0)));
    if (!(shares > 0)) return;
    instTotal += shares;
    out.push({ name: String(inst.name).slice(0, 40), shares: shares,
      pct: _fvRound(shares / total * 100, 2),
      changeShares: isFinite(+inst.changeShares) ? Math.round(+inst.changeShares) : null,
      kind: '机构股东', lockNote: '' });
  });
  if (books.sharesFloat != null) {
    var pub = Math.max(0, books.sharesFloat - instTotal);
    out.push({ name: '公众股东（散户合计）', shares: pub,
      pct: _fvRound(pub / total * 100, 2), changeShares: null,
      kind: '流通股', lockNote: '' });
  }
  out.sort(function (a, b) { return b.shares - a.shares; });
  return { changeKnown: false, rows: out.slice(0, 10).map(function (r, i) {
    r.rank = i + 1; return r;
  }) };
}
/* 增减持与解禁日历：已上市认合规日程现账，只留解禁、分红
 * 除权与已披露的减持计划窗口；未上市没有解禁日程，明说暂缺。 */
function _fvCalendar(books, day) {
  if (!books.listed) return [];
  var out = [];
  if (typeof capListedCalendar === 'function') {
    try {
      var rows = capListedCalendar();
      if (Array.isArray(rows)) {
        rows.forEach(function (r) {
          if (!r || ['解禁', '分红除权'].indexOf(r.kind) < 0) return;
          var d = Math.round(+r.day || 0);
          if (!(d > 0)) return;
          out.push({ day: d, dateTxt: _fvDate(d), kind: r.kind,
            title: String(r.title || '').slice(0, 60),
            note: String(r.note || '').slice(0, 160),
            daysLeft: d - day, past: d < day });
        });
      }
    } catch (e) {}
  }
  if (!out.length && books.listDay) {
    [[365, '员工持股平台限售股解禁', '上市满12个月，平台持股可上市流通'],
     [365, '早期投资人限售股解禁', '上市满12个月'],
     [1095, '创始人限售股解禁', '控股股东限售36个月，解禁后减持仍须预披露并受额度限制'],
    ].forEach(function (x) {
      var d = books.listDay + x[0];
      if (d < day - 30) return;
      out.push({ day: d, dateTxt: _fvDate(d), kind: '解禁', title: x[1],
        note: x[2], daysLeft: d - day, past: d < day });
    });
  }
  var plan = books.L && books.L.reducePlan
    && typeof books.L.reducePlan === 'object' ? books.L.reducePlan : null;
  if (plan && Math.round(+plan.sellFromDay || 0) > 0) {
    var from = Math.round(+plan.sellFromDay);
    var expire = Math.round(+plan.expireDay || 0);
    out.push({ day: from, dateTxt: _fvDate(from), kind: '减持计划',
      title: '已披露减持计划可卖窗口',
      note: '计划减持 ' + Math.round(_fvNum(plan.shares, 0, 1e12, 0)).toLocaleString('zh-CN')
        + ' 股，' + _fvDate(from) + '起可卖'
        + (expire > 0 ? '，到 ' + _fvDate(expire) + '止' : ''),
      daysLeft: from - day, past: from < day });
  }
  out.sort(function (a, b) { return a.day - b.day; });
  return out.slice(0, 12);
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _fvHasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross
      && GAME.state.cross.founderview339
      && typeof GAME.state.cross.founderview339 === 'object'
      && !Array.isArray(GAME.state.cross.founderview339));
  } catch (e) { return false; }
}
function _fvBlank(today) {
  return { v: 1, engagedDay: today, lastTickDay: today,
    plans: { stake: null, dividend: null },
    lastSetDay: { stake: 0, dividend: 0 },
    fired: {}, stats: { sets: 0, feesYuan: 0, reminders: 0 }, log: [] };
}
function _fvCleanPlan(raw, kind, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var setDay = Math.min(today, Math.round(_fvNum(raw.setDay, 0, 100000, 0)));
  if (!(setDay > 0)) return null;
  /* 没真付过咨询费的计划不认：坏档自报计划不白盯解禁与分红 */
  if (!(+raw.feeYuan >= _fvParams.feeYuan)) return null;
  if (kind === 'stake') {
    var direction = ['increase', 'decrease', 'watch'].indexOf(raw.direction) >= 0
      ? raw.direction : null;
    if (!direction) return null;
    var thresholdPct = raw.thresholdPct == null ? null
      : _fvRound(_fvNum(raw.thresholdPct, 0, 100, NaN), 2);
    if (thresholdPct != null && !(thresholdPct > 0 && thresholdPct < 100)) {
      thresholdPct = null;
    }
    return { direction: direction, thresholdPct: thresholdPct,
      leadDays: Math.round(_fvNum(raw.leadDays,
        _fvParams.leadDaysMin, _fvParams.leadDaysMax, _fvParams.leadDaysDft)),
      setDay: setDay,
      feeYuan: Math.round(_fvNum(raw.feeYuan, 0, 1000000, 0)) };
  }
  if (!isFinite(+raw.reinvestPct)) return null;
  var reinvestPct = _fvRound(+raw.reinvestPct, 2);
  if (!(reinvestPct > 0 && reinvestPct <= 100)) return null;
  return { reinvestPct: reinvestPct, setDay: setDay,
    feeYuan: Math.round(_fvNum(raw.feeYuan, 0, 1000000, 0)),
    divSeen: Math.round(_fvNum(raw.divSeen, 0, 100000, 0)) };
}
function _fvClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _fvDay();
  st.v = 1;
  st.engagedDay = Math.min(today, Math.round(_fvNum(st.engagedDay, 0, 100000, 0)));
  st.lastTickDay = Math.max(st.engagedDay || today,
    Math.min(today, Math.round(_fvNum(st.lastTickDay, 0, 100000, st.engagedDay || today))));
  var plans = (st.plans && typeof st.plans === 'object' && !Array.isArray(st.plans))
    ? st.plans : {};
  st.plans = { stake: _fvCleanPlan(plans.stake, 'stake', today),
    dividend: _fvCleanPlan(plans.dividend, 'dividend', today) };
  var lastSet = (st.lastSetDay && typeof st.lastSetDay === 'object'
    && !Array.isArray(st.lastSetDay)) ? st.lastSetDay : {};
  st.lastSetDay = {
    stake: Math.min(today, Math.round(_fvNum(lastSet.stake, 0, 100000, 0))),
    dividend: Math.min(today, Math.round(_fvNum(lastSet.dividend, 0, 100000, 0))),
  };
  /* 冷却从计划设定日算起：坏档把 lastSetDay 抹零绕不过三十天 */
  ['stake', 'dividend'].forEach(function (k) {
    if (st.plans[k]) st.lastSetDay[k] = Math.max(st.lastSetDay[k], st.plans[k].setDay);
  });
  var firedSrc = (st.fired && typeof st.fired === 'object' && !Array.isArray(st.fired))
    ? st.fired : {};
  var fired = {};
  Object.keys(firedSrc).slice(-100).forEach(function (k) {
    if (_fvBadId(k)) return;
    fired[String(k).slice(0, 80)] = Math.min(today,
      Math.round(_fvNum(firedSrc[k], 0, 100000, 0)));
  });
  st.fired = fired;
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats))
    ? st.stats : {};
  st.stats = {
    sets: Math.round(_fvNum(stats.sets, 0, 100000, 0)),
    feesYuan: Math.round(_fvNum(stats.feesYuan, 0, 1000000000, 0)),
    reminders: Math.round(_fvNum(stats.reminders, 0, 100000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _fvParams.logCap).map(function (x) {
      return { day: Math.round(_fvNum(x.day, 0, 100000, 0)),
        text: String(x.text).slice(0, 320) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'engagedDay', 'lastTickDay', 'plans', 'lastSetDay',
      'fired', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _fvPeek() {
  if (!_fvHasState()) return null;
  try { return _fvClean(GAME.state.cross.founderview339); } catch (e) { return null; }
}
function _fvEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_fvHasState()) GAME.state.cross.founderview339 = _fvBlank(_fvDay());
  return _fvClean(GAME.state.cross.founderview339);
}
/* 读档后以存档为准、强制覆盖：传存档里的 founderview339，
 * 旧档传 undefined 删掉残留；上一局卡上的话与选择一并清掉。 */
function founderViewRestore(saved) {
  if (arguments.length === 0) return _fvPeek();
  _fvMsg = '';
  _fvUi = { direction: 'watch', thresholdPct: '', leadDays: '30', reinvestPct: '50' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.founderview339 = _fvClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.founderview339;
  }
  return _fvPeek();
}
function _fvLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _fvParams.logCap) st.log.length = _fvParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('资本市场', '创始人总览', text, '经营'); } catch (e) {}
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function _fvStageTxt(books) {
  if (!books.st) return '股权与上市账目眼下暂缺，先到资本页看上市筹备。';
  if (books.listed) {
    return books.name + '（' + books.code + '）已挂牌上市'
      + (books.listDay ? '（' + _fvDate(books.listDay) + '挂牌）' : '')
      + '，下面是持股、股东与解禁眼下的账。';
  }
  if (books.stage === '未启动') {
    return '公司还没启动上市筹备，没有挂牌、没有股价：下面只摆控股比例与两个账户，'
      + '股数与持股市值等挂牌后按总股本与股价核定，不假装已经上市。';
  }
  return '公司上市筹备在「' + books.stage + '」阶段，还没挂牌、没有股价：'
    + '下面只摆控股比例与两个账户，股数与持股市值等挂牌后按总股本与股价核定，'
    + '不假装已经上市。';
}
function _fvPlanTxt(kind, plan) {
  if (!plan) return null;
  if (kind === 'stake') {
    var dir = plan.direction === 'increase' ? '有增持意向'
      : plan.direction === 'decrease' ? '有减持意向' : '先观望、不预设增减';
    return '增减持意向提醒（' + _fvDate(plan.setDay) + '设定）：' + dir
      + (plan.thresholdPct != null
        ? '，控股比例越过 ' + plan.thresholdPct + '% 这条线时提醒' : '')
      + '，解禁前 ' + plan.leadDays + ' 天提醒。到点只是提醒，'
      + '买不买卖多少仍由老板亲手拍板，不自动下单。';
  }
  return '分红再投资计划（' + _fvDate(plan.setDay) + '设定）：分红到账后'
    + '留 ' + plan.reinvestPct + '% 作再投资意向，到账时提醒亲手决定买什么。'
    + '计划本身不自动买入、不直接产生现金。';
}
function founderViewView(day) {
  var today = (day == null) ? _fvDay()
    : Math.round(_fvNum(day, 1, 100000, _fvDay()));
  var books = _fvBooks(today);
  var st = _fvPeek();
  var holders = _fvTopHolders(books, today);
  var calendar = _fvCalendar(books, today);
  var marketValueYuan = books.founderShares != null && books.priceC != null
    ? Math.round(books.founderShares * books.priceC / 100) : null;
  var marketCapYuan = books.sharesTotal != null && books.priceC != null
    ? Math.round(books.sharesTotal * books.priceC / 100) : null;
  var costYuan = books.costC != null ? Math.round(books.costC / 100) : null;
  var personalCashYuan = books.personalBankC == null ? null
    : Math.round((books.personalBankC + (books.personalSecCashC || 0)) / 100);
  var groupCash = _fvGroupCash();
  var instRows = holders.rows.filter(function (r) { return r.kind === '机构股东'; });
  var instChange = holders.changeKnown
    ? instRows.reduce(function (s, r) { return s + (r.changeShares || 0); }, 0)
    : null;
  return {
    today: today, dateTxt: _fvDate(today), engaged: !!st,
    listed: books.listed, code: books.code, name: books.name,
    stage: books.stage, stageTxt: _fvStageTxt(books),
    founderPct: books.founderPct,
    controlTxt: books.founderPct == null ? '控股比例暂缺'
      : books.founderPct > 50 ? '控股 ' + books.founderPct + '%，过半数，话语权在老板手里'
      : books.founderPct > 30 ? '持股 ' + books.founderPct + '%，是第一大股东，未过半数'
      : '持股 ' + books.founderPct + '%，控股地位要留意',
    founderShares: books.founderShares,
    sharesTotal: books.sharesTotal, sharesFloat: books.sharesFloat,
    priceC: books.priceC, changePct: books.changePct,
    marketValueYuan: marketValueYuan, marketCapYuan: marketCapYuan,
    costYuan: costYuan,
    floatPnlYuan: marketValueYuan != null && costYuan != null
      ? marketValueYuan - costYuan : null,
    locked: books.locked, restrictedShares: books.restrictedShares,
    placementLockedShares: books.placementLockedShares,
    pledgeShares: books.pledgeShares, sellableShares: books.sellableShares,
    founderUnlockDay: books.founderUnlockDay,
    unlockTxt: !books.listed ? '还没挂牌，没有解禁日子，解禁日历暂缺'
      : books.locked ? '发起人股限售中，' + _fvDate(books.founderUnlockDay)
        + '解禁，解禁前不能减持'
      : books.placementLockedShares > 0
        ? '发起人股限售已解除，定向增发认购的 '
          + books.placementLockedShares.toLocaleString('zh-CN')
          + ' 股还在限售期内'
        : '限售已解除',
    topHolders: holders.rows, holdersChangeKnown: holders.changeKnown,
    holdersTxt: !books.listed
      ? '还没挂牌，前十大股东与机构持仓暂缺，挂牌后按股东名册摆明。'
      : holders.changeKnown
        ? '前十大股东按股东名册眼下的账摆明，机构持仓变化是近九十天的增减'
          + (instChange != null
            ? '：前十大里的机构合计' + (instChange > 0 ? '增持 ' : instChange < 0 ? '减持 ' : '持平 ')
              + Math.abs(instChange).toLocaleString('zh-CN') + ' 股。' : '。')
        : '前十大股东按股权结构与配售名册摆明，机构持仓变化眼下暂缺，不编增减。',
    calendar: calendar,
    calendarTxt: !books.listed
      ? '还没挂牌，增减持与解禁日历暂缺：没有解禁日子，也不能在二级市场增减持。'
      : calendar.length ? '解禁、分红除权与已披露减持计划的日子都在下面，日期写年月日。'
      : '眼下日历上没有待办的解禁与分红日子。',
    personalBankYuan: books.personalBankC == null ? null
      : Math.round(books.personalBankC / 100),
    personalSecCashYuan: books.personalSecCashC == null ? null
      : Math.round(books.personalSecCashC / 100),
    personalCashYuan: personalCashYuan,
    groupCashYuan: groupCash == null ? null : Math.round(groupCash),
    corpSecCashYuan: books.corpSecCashC == null ? null
      : Math.round(books.corpSecCashC / 100),
    isolationTxt: '个人账户与集团账户严格隔离：个人银行与证券现金是老板自己的钱，'
      + '只从工资、股东分红、股权交易与个人投资来；集团现金是公司的钱，'
      + '经营与融资进出都在集团账上。两边分开记、分开花，私人开销不走公司账，'
      + '公司开销也不从个人账户出。总市值不是公司现金，股价涨了只是持股市值好看，'
      + '不会给集团加现金；只有发行股份、出售持股这类真金白银的买卖，'
      + '才会产生资金流动。',
    plans: st ? st.plans : { stake: null, dividend: null },
    planTxt: {
      stake: _fvPlanTxt('stake', st ? st.plans.stake : null),
      dividend: _fvPlanTxt('dividend', st ? st.plans.dividend : null),
    },
    feeYuan: _fvParams.feeYuan, cooldownDays: _fvParams.cooldownDays,
    cooldownUntil: {
      stake: st && st.lastSetDay.stake > 0
        ? st.lastSetDay.stake + _fvParams.cooldownDays : 0,
      dividend: st && st.lastSetDay.dividend > 0
        ? st.lastSetDay.dividend + _fvParams.cooldownDays : 0,
    },
    stats: st ? st.stats : { sets: 0, feesYuan: 0, reminders: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function founderViewSummary() {
  var v = founderViewView();
  return { listed: v.listed, stage: v.stage, founderPct: v.founderPct,
    founderShares: v.founderShares, marketValueYuan: v.marketValueYuan,
    marketCapYuan: v.marketCapYuan, personalCashYuan: v.personalCashYuan,
    groupCashYuan: v.groupCashYuan,
    topHolders: v.topHolders.length, calendar: v.calendar.length,
    hasStakePlan: !!v.plans.stake, hasDividendPlan: !!v.plans.dividend };
}
function founderViewKpis() {
  var v = founderViewView();
  return [
    ['控股比例', v.founderPct == null ? '暂缺' : v.founderPct + '%',
      v.listed ? v.name + '（' + v.code + '）已挂牌' : '上市筹备：' + v.stage],
    ['个人持股', v.founderShares == null ? '挂牌后核定'
      : v.founderShares.toLocaleString('zh-CN') + ' 股',
      v.founderShares == null ? '还没挂牌，不假装有股数'
        : '可卖 ' + (v.sellableShares || 0).toLocaleString('zh-CN') + ' 股'],
    ['持股市值', v.marketValueYuan == null ? '挂牌后核定'
      : _fvMoneyShort(v.marketValueYuan),
      v.priceC == null ? '没有股价，不编市值'
        : '每股 ' + _fvPriceC(v.priceC) + '，涨了不给集团加现金'],
    ['个人账户', v.personalCashYuan == null ? '暂缺'
      : _fvMoneyShort(v.personalCashYuan),
      '与集团现金 ' + (v.groupCashYuan == null ? '暂缺' : _fvMoneyShort(v.groupCashYuan))
        + ' 严格隔离'],
  ];
}

/* ---------- 老板亲手设定计划：真扣个人咨询费、冷却 ---------- */
function _fvPlanInput(kind, opts) {
  if (kind === 'stake') {
    var direction = opts.direction == null ? 'watch' : String(opts.direction);
    if (['increase', 'decrease', 'watch'].indexOf(direction) < 0) return null;
    var thresholdPct = null;
    if (opts.thresholdPct != null && opts.thresholdPct !== '') {
      if (!isFinite(+opts.thresholdPct)) return null;
      thresholdPct = _fvRound(+opts.thresholdPct, 2);
      if (!(thresholdPct > 0 && thresholdPct < 100)) return null;
    }
    var leadDays = opts.leadDays == null || opts.leadDays === ''
      ? _fvParams.leadDaysDft : Math.round(+opts.leadDays);
    if (!isFinite(leadDays) || leadDays < _fvParams.leadDaysMin
      || leadDays > _fvParams.leadDaysMax) return null;
    return { direction: direction, thresholdPct: thresholdPct, leadDays: leadDays };
  }
  if (kind === 'dividend') {
    if (opts.reinvestPct == null || opts.reinvestPct === ''
      || !isFinite(+opts.reinvestPct)) return null;
    var reinvestPct = _fvRound(+opts.reinvestPct, 2);
    if (!(reinvestPct > 0 && reinvestPct <= 100)) return null;
    return { reinvestPct: reinvestPct };
  }
  return null;
}
function _fvSamePlan(kind, plan, input) {
  if (!plan || !input) return false;
  if (kind === 'stake') {
    return plan.direction === input.direction
      && plan.thresholdPct === input.thresholdPct
      && plan.leadDays === input.leadDays;
  }
  return plan.reinvestPct === input.reinvestPct;
}
function founderViewQuotePlan(kind, opts) {
  opts = _fvOpts(opts);
  if (kind && typeof kind === 'object') { opts = kind; kind = opts.kind; }
  var today = _fvDay();
  if (kind !== 'stake' && kind !== 'dividend') {
    return { ok: false, reason: 'kind',
      msg: '只能设定增减持意向提醒或分红再投资计划，先定准一种，一分没动。' };
  }
  var input = _fvPlanInput(kind, opts);
  if (!input) {
    return { ok: false, reason: 'input',
      msg: kind === 'stake'
        ? '意向提醒要定准：增持、减持还是观望，控股比例提醒线在 0–100% 之间，'
          + '解禁提前提醒 ' + _fvParams.leadDaysMin + '–' + _fvParams.leadDaysMax
          + ' 天，定准了再设定，一分没动。'
        : '分红再投资比例要在 0–100% 之间（不含 0），定准了再设定，一分没动。' };
  }
  var books = _fvBooks(today);
  var st = _fvPeek();
  var feeYuan = _fvParams.feeYuan;
  var can = true, reason = '', why = '';
  if (books.personalBankC == null) {
    can = false; reason = 'account';
    why = '个人账户账目眼下暂缺，咨询费没处扣，先到资本页把个人账户看清再设定。';
  } else if (_fvSamePlan(kind, st ? st.plans[kind] : null, input)) {
    can = false; reason = 'same';
    why = '这与现有计划一模一样，不用重复设定，也不重复收咨询费。';
  } else if (st && st.lastSetDay[kind] > 0
    && today < st.lastSetDay[kind] + _fvParams.cooldownDays) {
    can = false; reason = 'cooldown';
    why = '这种计划 ' + _fvDate(st.lastSetDay[kind]) + '刚设定过，'
      + _fvParams.cooldownDays + ' 天内只能改一次，'
      + _fvDate(st.lastSetDay[kind] + _fvParams.cooldownDays) + '起再改。';
  } else if (books.personalBankC < feeYuan * 100) {
    can = false; reason = 'cash';
    why = '咨询费 ' + _fvMoney(feeYuan) + ' 只扣个人账户，个人银行账户只有 '
      + _fvMoneyShort(books.personalBankC / 100)
      + '，不够付；集团现金是公司的钱，不能拿来付这笔。';
  }
  return { ok: true, can: can, reason: reason, why: why, today: today,
    dateTxt: _fvDate(today), kind: kind, input: input, feeYuan: feeYuan,
    listed: books.listed, stage: books.stage,
    personalBankYuan: books.personalBankC == null ? null
      : Math.round(books.personalBankC / 100),
    planTxt: _fvPlanTxt(kind, Object.assign({ setDay: today }, input)) };
}
function founderViewSetPlan(kind, opts) {
  opts = _fvOpts(opts);
  if (kind && typeof kind === 'object') { opts = kind; kind = opts.kind; }
  var q = founderViewQuotePlan(kind, opts);
  if (!q.ok) return q;
  if (!q.can) return { ok: false, reason: q.reason, cost: q.feeYuan, quote: q,
    msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.feeYuan,
      msg: '这份计划眼下设定不了，钱一分没动。' };
  }
  /* 咨询费只扣个人账户：扣前再核一遍余额，集团现金一分不动 */
  var books = _fvBooks(q.today);
  var fAcct = books.st && books.st.accounts ? books.st.accounts.founder : null;
  if (!fAcct || !isFinite(+fAcct.bankC) || +fAcct.bankC < q.feeYuan * 100) {
    return { ok: false, reason: 'cash', cost: q.feeYuan, quote: q,
      msg: '个人账户眼下付不了这笔咨询费，计划没有设定，一分没动。' };
  }
  fAcct.bankC = Math.round(+fAcct.bankC) - q.feeYuan * 100;
  var kindTxt = kind === 'stake' ? '增减持意向提醒' : '分红再投资计划';
  try {
    if (typeof _capLedger === 'function') {
      _capLedger(books.st, 'founderBank', '持股咨询费', -q.feeYuan * 100,
        '设定' + kindTxt + '咨询费，只扣个人账户', 'founderview339');
    }
  } catch (e) {}
  var st = _fvEnsure();
  var plan = Object.assign({}, q.input,
    { setDay: q.today, feeYuan: q.feeYuan });
  if (kind === 'dividend') plan.divSeen = books.divTaxHist.length;
  st.plans[kind] = plan;
  st.lastSetDay[kind] = q.today;
  st.stats.sets += 1;
  st.stats.feesYuan += q.feeYuan;
  var text = '老板亲手设定了' + kindTxt + '：' + _fvPlanTxt(kind, plan)
    + '咨询费 ' + _fvMoney(q.feeYuan) + ' 已真扣个人账户，集团现金一分没动；'
    + '同一种计划 ' + _fvParams.cooldownDays + ' 天内只能改一次，'
    + _fvDate(q.today + _fvParams.cooldownDays) + '起可改。'
    + (q.listed ? '' : '公司还没挂牌（上市筹备：' + q.stage
      + '），意向先记下，挂牌后才盯得上解禁与比例。')
    + '计划只是意向与提醒，不自动买卖、不直接产生现金。';
  _fvLog(st, q.today, text);
  _fvMsg = '✔ ' + text;
  return { ok: true, kind: kind, plan: plan, feeYuan: q.feeYuan,
    quote: q, msg: '✔ ' + text };
}
/* 撤销计划不收费、不产生现金；冷却照旧，免得撤销再设定绕开。 */
function founderViewCancelPlan(kind, opts) {
  opts = _fvOpts(opts);
  if (kind && typeof kind === 'object') { opts = kind; kind = opts.kind; }
  if (kind !== 'stake' && kind !== 'dividend') {
    return { ok: false, reason: 'kind',
      msg: '只能撤销增减持意向提醒或分红再投资计划，一分没动。' };
  }
  var st = _fvPeek();
  if (!st || !st.plans[kind]) {
    return { ok: false, reason: 'none',
      msg: '眼下没有这份计划，不用撤销，一分没动。' };
  }
  st.plans[kind] = null;
  var text = '老板撤销了' + (kind === 'stake' ? '增减持意向提醒' : '分红再投资计划')
    + '，撤销不收费、不产生现金；同一种计划的改动冷却照旧，到 '
    + _fvDate(st.lastSetDay[kind] + _fvParams.cooldownDays) + '起才能重新设定。';
  _fvLog(st, _fvDay(), text);
  _fvMsg = '✔ ' + text;
  return { ok: true, kind: kind, msg: '✔ ' + text };
}

/* ---------- 逐日提醒：到点只提醒，不动钱不动股 ----------
 * 解禁临近（提前天数内）、控股比例越过定好的线、分红新到账，
 * 各提醒一次；重复调不重复提醒。没设定过计划时不落键。 */
function founderViewTick(day) {
  var out = { ok: true, reminders: 0, msgs: [] };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return out;
  var today = _fvDay();
  var target = (day == null) ? today
    : Math.min(today, Math.round(_fvNum(day, 1, 100000, today)));
  var st = _fvPeek();
  if (!st || (!st.plans.stake && !st.plans.dividend)) return out;
  if (target <= st.lastTickDay && target < today) return out;
  var books = _fvBooks(target);
  var fire = function (key, text) {
    if (st.fired[key]) return;
    st.fired[key] = target;
    st.stats.reminders += 1;
    out.reminders += 1;
    out.msgs.push(text);
    _fvLog(st, target, text);
  };
  var stake = st.plans.stake;
  if (stake && books.listed) {
    if (books.founderUnlockDay != null) {
      var left = books.founderUnlockDay - target;
      /* 快进一次跳过整个提醒窗口也补提醒一次，与逐日调一致；
       * 计划是解禁之后才设的就不追认这一回 */
      var winStart = Math.max(stake.setDay, books.founderUnlockDay - stake.leadDays);
      if (stake.setDay <= books.founderUnlockDay && target >= winStart) {
        fire('unlock|' + books.founderUnlockDay + '|' + stake.setDay,
          '提醒：发起人股 ' + _fvDate(books.founderUnlockDay) + '解禁'
          + (left === 0 ? '，就是今天' : left > 0 ? '，还有 ' + left + ' 天'
            : '，已经解禁了')
          + '。老板定的意向是'
          + (stake.direction === 'increase' ? '增持'
            : stake.direction === 'decrease' ? '减持' : '观望')
          + '，解禁后减持仍须预披露并受额度限制，动不动手亲手拍板，'
          + '提醒本身不动钱不动股。');
      }
    }
    if (stake.thresholdPct != null && books.founderPct != null
      && books.founderPct <= stake.thresholdPct) {
      fire('pct|' + stake.thresholdPct + '|' + stake.setDay,
        '提醒：控股比例眼下 ' + books.founderPct + '%，已经到老板定的 '
        + stake.thresholdPct + '% 提醒线。增持还是守住，亲手拍板，'
        + '提醒本身不动钱不动股。');
    }
  }
  var div = st.plans.dividend;
  if (div && books.divTaxHist.length > div.divSeen) {
    var fresh = books.divTaxHist.slice(div.divSeen);
    var netC = 0;
    fresh.forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      netC += Math.round(_fvNum(x.grossC, 0, 1e15, 0))
        - Math.round(_fvNum(x.taxC, 0, 1e15, 0));
    });
    div.divSeen = books.divTaxHist.length;
    if (netC > 0) {
      fire('div|' + div.setDay + '|' + books.divTaxHist.length,
        '提醒：分红已到个人账户，税后 ' + _fvMoney(netC / 100)
        + '。按老板定的分红再投资计划，留 ' + div.reinvestPct + '%（约 '
        + _fvMoney(netC / 100 * div.reinvestPct / 100)
        + '）作再投资意向，买什么亲手决定；计划本身没有自动买入，'
        + '也没有直接产生现金。');
    }
  }
  st.lastTickDay = Math.max(st.lastTickDay, target);
  return out;
}

/* ---------- 界面卡 ---------- */
var _fvCss = '.fvBtn{min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;'
  + 'border-radius:10px;border:1px solid var(--line,#888);cursor:pointer}'
  + '.fvBtnHot{border:2px solid var(--acc,#2e7d5b);font-weight:800}'
  + '.fvInput{min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;'
  + 'border-radius:10px;border:1px solid var(--line,#888);width:130px;box-sizing:border-box}';
function _fvInstallStyle() {
  try {
    if (typeof document === 'undefined' || !document.createElement || !document.head) return;
    if (document.getElementById && document.getElementById('fvStyle')) return;
    var s = document.createElement('style');
    s.id = 'fvStyle';
    s.textContent = _fvCss;
    document.head.appendChild(s);
  } catch (e) {}
}
function _fvBtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);'
    + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _fvInputStyle() {
  return 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);width:130px;box-sizing:border-box;';
}
function _fvChangeTxt(changePct) {
  if (changePct == null) return '<span style="color:var(--mut)">涨跌暂缺</span>';
  var v = _fvRound(changePct, 2);
  if (v > 0) return '<span style="color:#d33">▲ +' + v + '%</span>';
  if (v < 0) return '<span style="color:#1a9e54">▼ ' + v + '%</span>';
  return '<span style="color:var(--mut)">● 0%</span>';
}
function _fvStakePreviewHTML(q) {
  if (!q || !q.ok) return _fvEsc(q ? q.msg : '');
  return _fvEsc(q.planTxt) + '设定咨询费只扣个人账户 ' + _fvMoney(q.feeYuan)
    + '，集团现金一分不动；同一种计划 ' + _fvParams.cooldownDays
    + ' 天内只能改一次。'
    + (q.can ? '' : '<b>' + _fvEsc(q.why) + '</b>');
}
function _fvDividendPreviewHTML(q) {
  if (!q || !q.ok) return _fvEsc(q ? q.msg : '');
  return _fvEsc(q.planTxt) + '设定咨询费只扣个人账户 ' + _fvMoney(q.feeYuan)
    + '，集团现金一分不动；同一种计划 ' + _fvParams.cooldownDays
    + ' 天内只能改一次。'
    + (q.can ? '' : '<b>' + _fvEsc(q.why) + '</b>');
}
function founderViewCardHTML() {
  var v = founderViewView();
  var msg = _fvMsg;
  _fvMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">'
      + label + '</div><div style="font-size:17px;font-weight:800">' + _fvEsc(val)
      + '</div><div style="font-size:11px;color:var(--mut);font-weight:700">'
      + _fvEsc(sub) + '</div></div>';
  };
  var kpis = founderViewKpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var holdingLine = v.listed
    ? '个人持股 ' + v.founderShares.toLocaleString('zh-CN') + ' 股（控股 '
      + v.founderPct + '%，总股本 ' + v.sharesTotal.toLocaleString('zh-CN')
      + ' 股），每股 ' + (v.priceC == null ? '暂缺' : _fvPriceC(v.priceC))
      + '，持股市值 ' + (v.marketValueYuan == null ? '暂缺' : _fvMoneyShort(v.marketValueYuan))
      + '，公司总市值 ' + (v.marketCapYuan == null ? '暂缺' : _fvMoneyShort(v.marketCapYuan))
      + (v.costYuan == null ? '，持股成本暂缺'
        : '，持股成本 ' + _fvMoneyShort(v.costYuan)
          + '，浮动盈亏 ' + (v.floatPnlYuan > 0 ? '▲ +' : v.floatPnlYuan < 0 ? '▼ ' : '● ')
          + _fvMoneyShort(v.floatPnlYuan))
      + '。限售 ' + (v.restrictedShares || 0).toLocaleString('zh-CN')
      + ' 股，质押 ' + (v.pledgeShares || 0).toLocaleString('zh-CN')
      + ' 股，眼下可卖 ' + (v.sellableShares || 0).toLocaleString('zh-CN')
      + ' 股。' + v.unlockTxt + '。'
    : '控股比例 ' + (v.founderPct == null ? '暂缺' : v.founderPct + '%')
      + '。还没挂牌，个人持股数量与持股市值暂缺，挂牌后按总股本与股价核定，'
      + '不假装已经上市。';
  var holderRows = v.topHolders.length ? v.topHolders.map(function (r) {
    var chg = r.changeShares == null ? '增减暂缺'
      : r.changeShares > 0 ? '▲ 增持 ' + r.changeShares.toLocaleString('zh-CN') + ' 股'
      : r.changeShares < 0 ? '▼ 减持 ' + Math.abs(r.changeShares).toLocaleString('zh-CN') + ' 股'
      : '● 持平';
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));'
      + 'font-size:12px;font-weight:700;line-height:1.7">' + r.rank + '. <b>'
      + _fvEsc(r.name) + '</b>（' + _fvEsc(r.kind) + '）'
      + r.shares.toLocaleString('zh-CN') + ' 股 · ' + r.pct + '% · ' + chg
      + (r.lockNote ? ' · ' + _fvEsc(r.lockNote) : '') + '</div>';
  }).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0">'
      + _fvEsc(v.holdersTxt) + '</div>';
  var calRows = v.calendar.length ? v.calendar.map(function (r) {
    return '<div style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25));'
      + 'font-size:12px;font-weight:700;line-height:1.7"><b>' + _fvEsc(r.kind)
      + ' · ' + _fvEsc(r.title) + '</b>（' + r.dateTxt
      + (r.past ? '，已过' : r.daysLeft === 0 ? '，就是今天' : '，还有 ' + r.daysLeft + ' 天')
      + '）<br>' + _fvEsc(r.note) + '</div>';
  }).join('')
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;padding:4px 0">'
      + _fvEsc(v.calendarTxt) + '</div>';
  var stakeQ = founderViewQuotePlan('stake', {
    direction: _fvUi.direction,
    thresholdPct: _fvUi.thresholdPct === '' ? null : +_fvUi.thresholdPct,
    leadDays: _fvUi.leadDays === '' ? null : +_fvUi.leadDays });
  var divQ = founderViewQuotePlan('dividend', {
    reinvestPct: _fvUi.reinvestPct === '' ? null : +_fvUi.reinvestPct });
  var dirOptions = [['watch', '先观望'], ['increase', '有增持意向'],
    ['decrease', '有减持意向']].map(function (x) {
      return '<option value="' + x[0] + '"'
        + (_fvUi.direction === x[0] ? ' selected' : '') + '>' + x[1] + '</option>';
    }).join('');
  return '<div class="miniCard glass" id="founderViewCard" style="margin-bottom:12px">'
    + '<h4>创始人一屏总览</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">' + _fvEsc(v.dateTxt) + '，'
    + _fvEsc(v.stageTxt) + _fvEsc(v.controlTxt) + '。'
    + (v.listed ? '今日股价 ' + _fvChangeTxt(v.changePct) + '。' : '')
    + '</div>'
    + '<div class="toolRow"><span class="cnt fvMsg" role="status" aria-live="polite">'
    + _fvEsc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">个人持股</div>'
    + '<div style="font-size:12px;font-weight:700;line-height:1.7">' + holdingLine + '</div></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">两个账户分开摆</div>'
    + '<div style="font-size:12px;font-weight:700;line-height:1.7">个人账户：银行 '
    + (v.personalBankYuan == null ? '暂缺' : _fvMoneyShort(v.personalBankYuan))
    + '，证券现金 ' + (v.personalSecCashYuan == null ? '暂缺' : _fvMoneyShort(v.personalSecCashYuan))
    + '。集团账户：集团现金 '
    + (v.groupCashYuan == null ? '暂缺' : _fvMoneyShort(v.groupCashYuan))
    + '，集团证券现金 ' + (v.corpSecCashYuan == null ? '暂缺' : _fvMoneyShort(v.corpSecCashYuan))
    + '。<br>' + _fvEsc(v.isolationTxt) + '</div></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">前十大股东</div>'
    + '<div style="font-size:12px;font-weight:700;line-height:1.7">' + _fvEsc(v.holdersTxt) + '</div>'
    + holderRows + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">增减持与解禁日历</div>'
    + calRows + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">增减持意向提醒</div>'
    + (v.planTxt.stake
      ? '<div style="font-size:12px;font-weight:700;line-height:1.7">'
        + _fvEsc(v.planTxt.stake) + '</div>' : '')
    + '<label style="font-size:11.5px;font-weight:700">意向 <select data-fv-field="direction" class="fvInput" style="'
    + _fvInputStyle() + 'width:auto">' + dirOptions + '</select></label>'
    + '<label style="font-size:11.5px;font-weight:700">控股比例提醒线（%，留空不盯比例） '
    + '<input type="number" inputmode="decimal" min="0" max="100" step="1" value="'
    + _fvEsc(_fvUi.thresholdPct) + '" data-fv-field="thresholdPct" class="fvInput" style="'
    + _fvInputStyle() + '"></label>'
    + '<label style="font-size:11.5px;font-weight:700">解禁提前提醒（天） '
    + '<input type="number" inputmode="numeric" min="' + _fvParams.leadDaysMin
    + '" max="' + _fvParams.leadDaysMax + '" step="1" value="'
    + _fvEsc(_fvUi.leadDays) + '" data-fv-field="leadDays" class="fvInput" style="'
    + _fvInputStyle() + '"></label>'
    + '<div data-fv-stake-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
    + _fvStakePreviewHTML(stakeQ) + '</div>'
    + '<button class="actBtn fvBtn fvBtnHot" data-fv-set-stake="1" style="' + _fvBtnStyle(true)
    + '">亲手设定增减持意向提醒（咨询费 ' + _fvMoney(v.feeYuan) + '）</button>'
    + (v.plans.stake
      ? '<button class="actBtn fvBtn" data-fv-cancel-stake="1" style="' + _fvBtnStyle(false)
        + '">撤销这份提醒</button>' : '')
    + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">分红再投资计划</div>'
    + (v.planTxt.dividend
      ? '<div style="font-size:12px;font-weight:700;line-height:1.7">'
        + _fvEsc(v.planTxt.dividend) + '</div>' : '')
    + '<label style="font-size:11.5px;font-weight:700">分红到账后留作再投资（%） '
    + '<input type="number" inputmode="decimal" min="0" max="100" step="5" value="'
    + _fvEsc(_fvUi.reinvestPct) + '" data-fv-field="reinvestPct" class="fvInput" style="'
    + _fvInputStyle() + '"></label>'
    + '<div data-fv-dividend-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">'
    + _fvDividendPreviewHTML(divQ) + '</div>'
    + '<button class="actBtn fvBtn fvBtnHot" data-fv-set-dividend="1" style="' + _fvBtnStyle(true)
    + '">亲手设定分红再投资计划（咨询费 ' + _fvMoney(v.feeYuan) + '）</button>'
    + (v.plans.dividend
      ? '<button class="actBtn fvBtn" data-fv-cancel-dividend="1" style="' + _fvBtnStyle(false)
        + '">撤销这份计划</button>' : '')
    + '</div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) {
        return _fvEsc(_fvDate(x.day) + ' · ' + x.text);
      }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _fvConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function _fvReadForm(root) {
  var fields = {};
  root.querySelectorAll('[data-fv-field]').forEach(function (inp) {
    fields[inp.getAttribute('data-fv-field')] = inp.value;
  });
  return fields;
}
function _fvSyncUi(form) {
  if (['increase', 'decrease', 'watch'].indexOf(form.direction) >= 0) {
    _fvUi.direction = form.direction;
  }
  _fvUi.thresholdPct = form.thresholdPct == null ? '' : String(form.thresholdPct);
  _fvUi.leadDays = form.leadDays == null ? '' : String(form.leadDays);
  _fvUi.reinvestPct = form.reinvestPct == null ? '' : String(form.reinvestPct);
}
function _fvStakeInput() {
  return { direction: _fvUi.direction,
    thresholdPct: _fvUi.thresholdPct === '' ? null : +_fvUi.thresholdPct,
    leadDays: _fvUi.leadDays === '' ? null : +_fvUi.leadDays };
}
function _fvDividendInput() {
  return { reinvestPct: _fvUi.reinvestPct === '' ? null : +_fvUi.reinvestPct };
}
function founderViewBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _fvMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var refreshPreview = function () {
    _fvSyncUi(_fvReadForm(root));
    root.querySelectorAll('[data-fv-stake-preview]').forEach(function (el) {
      el.innerHTML = _fvStakePreviewHTML(founderViewQuotePlan('stake', _fvStakeInput()));
    });
    root.querySelectorAll('[data-fv-dividend-preview]').forEach(function (el) {
      el.innerHTML = _fvDividendPreviewHTML(
        founderViewQuotePlan('dividend', _fvDividendInput()));
    });
  };
  root.querySelectorAll('[data-fv-field]').forEach(function (inp) {
    if (inp.addEventListener) {
      inp.addEventListener('change', refreshPreview);
      inp.addEventListener('input', refreshPreview);
    }
  });
  var bindSet = function (selector, kind, inputFn, label) {
    root.querySelectorAll(selector).forEach(function (b) {
      b.addEventListener('click', function () {
        _fvSyncUi(_fvReadForm(root));
        var q = founderViewQuotePlan(kind, inputFn());
        if (!q.ok) { done(q.msg); return; }
        if (!q.can) { done(q.why + '一分没动。'); return; }
        if (!_fvConfirm('亲手设定' + label + '，咨询费 ' + _fvMoney(q.feeYuan)
          + ' 只扣个人账户，集团现金一分不动；计划只是意向与提醒，'
          + '不自动买卖、不直接产生现金，确认吗？')) return;
        var r = founderViewSetPlan(kind, inputFn());
        done(r && r.msg);
      });
    });
  };
  bindSet('[data-fv-set-stake]', 'stake', _fvStakeInput, '增减持意向提醒');
  bindSet('[data-fv-set-dividend]', 'dividend', _fvDividendInput, '分红再投资计划');
  root.querySelectorAll('[data-fv-cancel-stake]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!_fvConfirm('撤销增减持意向提醒，撤销不收费、不产生现金，确认吗？')) return;
      var r = founderViewCancelPlan('stake');
      done(r && r.msg);
    });
  });
  root.querySelectorAll('[data-fv-cancel-dividend]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (!_fvConfirm('撤销分红再投资计划，撤销不收费、不产生现金，确认吗？')) return;
      var r = founderViewCancelPlan('dividend');
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：把创始人一屏总览卡摆到私人银行卡附近，打开时
 * 先补跑到点提醒，按钮点完重画。 */
function founderViewMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  _fvInstallStyle();
  try { founderViewTick(); } catch (e) {}
  var card = document.createElement('div');
  card.innerHTML = '<div id="founderViewBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#founderViewBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = founderViewCardHTML();
    founderViewBind(box, draw);
  };
  draw();
}
