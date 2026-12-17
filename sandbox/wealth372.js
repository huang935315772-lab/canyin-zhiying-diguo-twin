/* ================= 个人钱往哪放（sandbox/wealth372.js）v3.72 =================
 * 财富中心第二步：老板个人的钱眼下分别放在哪儿，一屏
 * 摆清占比；手边闲钱多、欠款利息压得重时，亲手提前
 * 还一笔个人欠款。与公司账严格分开，公司的钱一分不
 * 摆进个人家底、也一分不动。
 *   ① 一屏摆现账与占比：个人现金、备用金（单独放着的
 *      个人钱，现金挪过去时已经从个人账户扣过，这里只
 *      摆一次、不和现金重复算）、证券账户现金、证券持
 *      仓估值、自家公司持股估值、房产、车辆、收藏理财
 *      估值，各占摆得清的家底多少；再摆个人负债与净资
 *      产（上面几样加起来减负债）。还没上市，自家持股
 *      只摆控股比例、估值明说暂缺、未计入家底与净资
 *      产，绝不假上市编数，也明说持股不是现金；上市了
 *      读总股本、控股比例与最近股价算估值，标明估值不
 *      是现金、股价涨了不给个人账户更不给公司加现金。
 *      读不到的账明说暂缺、不编数：缺了要紧的一笔，净
 *      资产与占比就明说暂缺，不拿零冒充。
 *   ② 钱放得合不合算照现账说：手边能动的钱（个人现金
 *      加备用金加证券账户现金）多少、占多少；押在估值
 *      里的钱（持仓、持股、房车收藏理财）多少、占多
 *      少，没卖出不是到手钱；欠着多少、哪笔年化利息压
 *      得最重、备用金那格空不空，都摆在明处。只照现账
 *      说眼下怎么摆，不许诺收益、不替老板做主。
 *   ③ 亲手动作一件：提前还一笔个人欠款。选一笔欠款、
 *      选一档（¥10,000 / ¥20,000 / ¥50,000，欠得比这
 *      档少就整笔还清），先问一句、确认了才真还。钱只
 *      从个人账户出、只走一处出口
 *      （_wealth372PayPersonal）：个人账户扣多少、这笔
 *      欠款就少多少，个人流水留一笔带单号的凭证；绝不
 *      动公司现金，个人账户不够就明说差多少、整笔不
 *      动，绝不借新的个人欠款来还旧的。还的那一刻净资
 *      产不变（现金少多少、欠款少多少），不是一笔新开
 *      支、不重复算；往后利息照剩下的欠款算，每月照常
 *      还的那笔不变，整笔还清了每月那格才没了。同一笔
 *      欠款隔七天再还下一回，别笔不受影响。
 *   ④ 回看对照只读现账：近一个月与再往前一个月提前还
 *      过几回、共还多少；每回还时这笔还剩多少、还完剩
 *      多少、眼下还剩多少，摆在一起对照。不另记一份
 *      账，不给经营添任何好处，来客与营收一分不受影响。
 * 状态挂 GAME.state.cross.wealth372（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看卡、看占比都不落键，第一次
 * 真确认提前还款才落键；旧档没有这一格照常打开，开局
 * 零变化。读档清洗只认白名单字段：记录须种类对、欠款
 * 认得出样子、金额在一档上限之内、还后余额正好是还前
 * 减这笔、单号样子对且单号里的日子与记录日子对得上、
 * 日子不在往后，重复单号只留一笔；名下欠款账摆在桌上
 * 却认不出这笔欠款、个人流水里又对不上凭证的记录不
 * 留；同一笔欠款挨得比七天还近的后到记录不留；先按日
 * 子新旧排好再留最近六十笔，个人流水里对得上凭证的先
 * 留，假记录挤不掉真记录；每笔欠款上回还款日子与次数
 * 一律由留下的记录现算，单独塞进来的假日子不算数、堵
 * 不了真还款。文案只写游戏世界里的事，日期一律年月
 * 日，按钮不小于 44px、带字带形，深玻璃面板浮在城市
 * 之上；行与按钮都能折行、不写死不换行，窄处也不重叠
 * 不裁切。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 founder/founder.js 与
 *     wealth368.js 之后（个人账户、名下资产欠款、备用
 *     金、上市与持股现账都守卫读取，未拼入也不报错：
 *     读不到明说暂缺，还款会被婉拒、零副作用）；
 *   - 挂载：创始人私人生活页 wealth368Mount 之后加
 *     wealth372Mount(el, rerender) 一行（rerender 为整
 *     页重画回调，不给则卡内自重画）；或
 *     wealth372CardHTML() 摆卡 + wealth372Bind(root,
 *     rerender) 绑按钮；
 *   - 读档后调 wealth372Restore(存档里的
 *     cross.wealth372，旧档传 undefined 清残留），与
 *     wealth368Restore 同处调用；只读看现状调
 *     wealth372View()。动作入口：
 *     wealth372Repay(欠款id, 档位元) 先问一句、
 *     wealth372Repay(欠款id, 档位元, true) 确认真还
 *     （欠款 id 与档位见 View 的 debts[].id / steps），
 *     或统一走 wealth372Act('repay', { debtId: 欠款id,
 *     yuan: 档位元 }, confirmed)。
 * 函数名查重：wealth372 / _wealth372 前缀在 sandbox 内无
 * 重名（2026-12-17 grep 核过，node_modules 除外）。 */
var _wealth372Params = {
  repaySteps: [10000, 20000, 50000], /* 提前还一档选一档，欠得少整笔还清 */
  repayCoolDays: 7,      /* 同一笔欠款隔这么久再还下一回 */
  windowDays: 30,        /* 回看对照：近一个月对再往前一个月 */
  entryCap: 60,          /* 还款记录留最近这么多笔 */
  dearRate: 0.10,        /* 年化到这个数，利息就算压得重 */
};
var _wealth372Msg = '';
var _wealth372Confirm = ''; /* 先问一句时记下欠款与档位，只记在眼前 */

/* ---------- 小工具 ---------- */
function _wealth372Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _wealth372Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _wealth372Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _wealth372Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _wealth372Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _wealth372Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _wealth372Round1(v) { return Math.round(v * 10) / 10; }
function _wealth372State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _wealth372Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _wealth372Msg = msg;
  return r;
}
function _wealth372DebtIdOk(id) {
  return typeof id === 'string' && id.length >= 1 && id.length <= 60 &&
    !/[\s\x00-\x1f\x7f]/.test(id) &&
    id !== '__proto__' && id !== 'constructor' && id !== 'prototype';
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
/* 名下资产与欠款的账：已有原账读原账；还没落键时读开局
 * 名下那套房那辆车的样子（fdrState(false) 只看不落键）；
 * 两样都读不到就明说暂缺。与个人与财富中心同一本账。 */
function _wealth372FlView() {
  try {
    var fl = GAME.state.founderLife;
    if (fl && typeof fl === 'object' && !Array.isArray(fl)) return { fl: fl, landed: true };
  } catch (e) {}
  try {
    if (typeof fdrState === 'function') {
      var seed = fdrState(false);
      if (seed && typeof seed === 'object') return { fl: seed, landed: false };
    }
  } catch (e) {}
  return null;
}
function _wealth372Cap() {
  var st = _wealth372State();
  var cap = st ? st.capital : null;
  return (cap && typeof cap === 'object' && !Array.isArray(cap)) ? cap : null;
}
function _wealth372BankC() {
  var cap = _wealth372Cap();
  var a = cap && cap.accounts ? cap.accounts.founder : null;
  if (a && typeof a.bankC === 'number' && isFinite(a.bankC)) {
    return Math.round(_wealth372Num(a.bankC, -10000000000000, 10000000000000, 0));
  }
  try {
    if (typeof _fdrBankC === 'function') {
      var b = _fdrBankC();
      if (typeof b === 'number' && isFinite(b)) return Math.round(b);
    }
  } catch (e) {}
  return null;
}
/* 备用金读财富中心那一格：只认真挪进挪出的差额，改档塞
 * 进来的数不认。现金挪过去时已经扣过，这里摆一次。 */
function _wealth372ReserveYuan() {
  var st = _wealth372State();
  var w = st && st.cross && typeof st.cross === 'object' &&
    !Array.isArray(st.cross) ? st.cross.wealth368 : null;
  if (!w || typeof w !== 'object' || Array.isArray(w)) return 0;
  var stats = w.stats && typeof w.stats === 'object' && !Array.isArray(w.stats)
    ? w.stats : {};
  var movedIn = Math.round(_wealth372Num(stats.movedInTotal, 0, 1000000000, 0));
  var movedOut = Math.round(_wealth372Num(stats.movedOutTotal, 0, 1000000000, 0));
  var reserve = Math.round(_wealth372Num(w.reserveYuan, 0, 1000000000, 0));
  return Math.min(reserve, Math.max(0, movedIn - movedOut));
}
/* 证券账户现金与持仓估值：账户账还没建时按零看并明说；
 * 账在、持仓在、却认不出价钱时明说暂缺，不拿零冒充。 */
function _wealth372Sec(cap) {
  var a = cap && cap.accounts ? cap.accounts.founder : null;
  if (!a || typeof a !== 'object') {
    return { cashYuan: 0, positionsYuan: 0, known: false };
  }
  var sec = a.sec && typeof a.sec === 'object' ? a.sec : {};
  var cashC = 0;
  ['availC', 'frozenC', 'unsettledC'].forEach(function (k) {
    if (typeof sec[k] === 'number' && isFinite(sec[k])) {
      cashC += _wealth372Num(sec[k], -10000000000000, 10000000000000, 0);
    }
  });
  var pos = a.pos && typeof a.pos === 'object' && !Array.isArray(a.pos) ? a.pos : {};
  var hasPos = Object.keys(pos).some(function (sym) {
    return pos[sym] && (+pos[sym].qty || 0) > 0;
  });
  var positionsYuan = 0;
  if (hasPos) {
    var priced = null;
    try {
      if (typeof capPosValueC === 'function') priced = capPosValueC(cap, 'founder');
    } catch (e) { priced = null; }
    if (typeof priced !== 'number' || !isFinite(priced)) {
      return { cashYuan: Math.round(cashC) / 100, positionsYuan: null, known: true };
    }
    positionsYuan = Math.min(100000000000, Math.max(0, Math.round(priced) / 100));
  }
  return { cashYuan: Math.round(cashC) / 100, positionsYuan: positionsYuan, known: true };
}
/* 自家公司持股：未上市只摆控股比例、估值暂缺；上市了读
 * 总股本与最近股价算估值。挂牌日在往后就不算已上市。 */
function _wealth372OwnShares(cap, today) {
  var eq = cap && cap.equityStruct && typeof cap.equityStruct === 'object'
    ? cap.equityStruct : null;
  var pct = eq && typeof eq.founderPct === 'number' && isFinite(eq.founderPct)
    ? Math.round(_wealth372Num(eq.founderPct, 0, 100, 0) * 100) / 100 : null;
  var L = cap && cap.listed && typeof cap.listed === 'object' && !Array.isArray(cap.listed)
    ? cap.listed : null;
  var sharesTotal = L ? Math.round(_wealth372Num(L.sharesTotal, 0, 1000000000000, 0)) : 0;
  var listDay = L ? Math.round(_wealth372Num(L.listDay, 0, 100000, 0)) : 0;
  var listed = !!(L && L.listed && typeof L.code === 'string' && L.code &&
    sharesTotal > 0 && !(listDay > today));
  if (!listed) {
    return { listed: false, pct: pct, shares: null, priceYuan: null,
      valueYuan: null,
      text: pct == null
        ? '自家公司还没上市，控股比例的账也还没对上，持股估值暂缺，未计入家底与净资产；持股不是现金。'
        : '自家公司还没上市，你控股' + pct +
          '%，持股估值暂缺，未计入家底与净资产；持股不是现金，等真挂牌上市了再按股价算。' };
  }
  var priceC = null, barDay = null;
  (Array.isArray(L.bars) ? L.bars.slice(-2000) : []).forEach(function (b) {
    if (!b || typeof b !== 'object') return;
    var d = Math.round(+b.d || 0), c = Math.round(+b.c || 0);
    if (!(d > 0 && c > 0 && c <= 10000000) || d > today) return;
    if (barDay == null || d >= barDay) { barDay = d; priceC = c; }
  });
  if (priceC == null && Math.round(+L.issuePriceC || 0) > 0 &&
      Math.round(+L.issuePriceC) <= 10000000) {
    priceC = Math.round(+L.issuePriceC);
  }
  var shares = pct == null ? null : Math.round(sharesTotal * pct / 100);
  if (shares == null || priceC == null) {
    return { listed: true, pct: pct, shares: shares,
      priceYuan: priceC == null ? null : priceC / 100, valueYuan: null,
      text: '自家公司已经上市，但' +
        (shares == null ? '你持有多少股的账还没对上' : '最近股价还没对上') +
        '，持股估值暂缺，家底占比与净资产先看不了，不编数。' };
  }
  var valueYuan = Math.min(1000000000000, Math.round(shares * priceC / 100));
  return { listed: true, pct: pct, shares: shares, priceYuan: priceC / 100,
    valueYuan: valueYuan,
    text: '自家公司持股' + shares.toLocaleString('zh-CN') + '股（控股' + pct +
      '%），按股价' + _wealth372Money(priceC / 100) + '算估值' +
      _wealth372Money(valueYuan) +
      '。这是估值、不是现金：股价涨了只是账面好看，不给个人账户、更不给公司加现金，真卖出才有钱到账。' };
}
/* 名下资产读数封顶：单件估值最高二十亿、每月还款最高一
 * 百万，坏账塞个天文数不毒卡面与净资产。 */
function _wealth372AssetYuan(c, capYuan) {
  var n = +c;
  if (!isFinite(n) || n <= 0) return 0;
  return Math.min(capYuan, Math.round(n) / 100);
}
/* 个人钱放在哪儿现账：各格金额、欠款、净资产一处算清，
 * 卡面与还款都认这一份。 */
function _wealth372Books() {
  var today = _wealth372Day();
  var flv = _wealth372FlView();
  var cap = _wealth372Cap();
  var missing = [];
  var bankC = _wealth372BankC();
  var cashYuan = bankC == null ? null : bankC / 100;
  if (cashYuan == null) {
    missing.push('个人银行账户余额暂缺，现金、占比和净资产先看不了。');
  }
  var reserveYuan = _wealth372ReserveYuan();
  var sec = _wealth372Sec(cap);
  if (!sec.known) {
    missing.push('个人银行与证券的账还没对上，证券账户现金与持仓先按零看，账对上了再摆。');
  }
  if (sec.positionsYuan == null) {
    missing.push('证券持仓的价钱还没对上，持仓估值暂缺，占比与净资产先看不了。');
  }
  var own = _wealth372OwnShares(cap, today);
  var houseYuan = null, carYuan = null, otherYuan = null;
  var debtsYuan = null, debtRows = [];
  if (!flv) {
    missing.push('你名下房子车子和欠款的账还没对上，房车估值、负债、占比和净资产先看不了。');
  } else {
    var fl = flv.fl;
    houseYuan = 0; carYuan = 0; otherYuan = 0;
    (Array.isArray(fl.assets) ? fl.assets.slice(0, 1000) : []).forEach(function (a) {
      if (!a || typeof a !== 'object' || a.status === '已售' || a.status === '租赁中') return;
      if (a.status !== '持有' && a.status !== '出售中') return;
      var v = _wealth372AssetYuan(a.valueC, 2000000000);
      if (a.kind === 'house') houseYuan += v;
      else if (a.kind === 'car') carYuan += v;
      else otherYuan += v;
    });
    debtsYuan = 0;
    (Array.isArray(fl.debts) ? fl.debts.slice(0, 200) : []).forEach(function (d) {
      if (!d || typeof d !== 'object' || !(+d.balanceC > 0)) return;
      var balanceC = Math.min(200000000000, Math.round(+d.balanceC));
      var rate = (typeof d.rateAnnual === 'number' && isFinite(d.rateAnnual) &&
        d.rateAnnual > 0 && d.rateAnnual <= 1) ? d.rateAnnual : null;
      debtsYuan += balanceC / 100;
      debtRows.push({
        id: String(d.id || ''), kind: String(d.kind || ''),
        name: String(d.name || '一笔欠款').slice(0, 40),
        balanceC: balanceC, balanceYuan: balanceC / 100,
        rateAnnual: rate,
        ratePct: rate == null ? null : Math.round(rate * 10000) / 100,
        monthPayYuan: _wealth372AssetYuan(d.monthPayC, 1000000),
      });
    });
    debtsYuan = Math.round(debtsYuan * 100) / 100;
  }
  /* 缺了要紧的一笔，家底、占比、净资产一并明说暂缺 */
  var complete = cashYuan != null && sec.positionsYuan != null &&
    houseYuan != null && debtsYuan != null &&
    !(own.listed && own.valueYuan == null);
  var buckets = [
    { key: 'cash', label: '个人现金', mark: '¥', color: '#E8C87E',
      amountYuan: cashYuan, liquid: true,
      note: '个人银行账户，手边能动的钱' },
    { key: 'reserve', label: '备用金', mark: '▣', color: '#8FC1A9',
      amountYuan: reserveYuan, liquid: true,
      note: '单独放着，还是你个人的钱，只摆一次' },
    { key: 'secCash', label: '证券账户现金', mark: '◎', color: '#7FA8C9',
      amountYuan: sec.cashYuan, liquid: true,
      note: '在证券账户里，还没买成股票' },
    { key: 'positions', label: '证券持仓估值', mark: '↗', color: '#5B8DB8',
      amountYuan: sec.positionsYuan, liquid: false,
      note: '估值、不是现金，真卖出才有钱到账' },
    { key: 'ownShares', label: '自家公司持股估值', mark: '◆', color: '#C99A3C',
      amountYuan: own.valueYuan, liquid: false,
      note: own.listed ? '估值、不是现金' : '还没上市，未计入家底与净资产' },
    { key: 'house', label: '房产估值', mark: '⌂', color: '#B08968',
      amountYuan: houseYuan, liquid: false,
      note: '估算，没卖出不算到手钱' },
    { key: 'car', label: '车辆估值', mark: '▭', color: '#7D8597',
      amountYuan: carYuan, liquid: false,
      note: '估算，没卖出不算到手钱' },
    { key: 'other', label: '收藏理财估值', mark: '✦', color: '#C97B84',
      amountYuan: otherYuan, liquid: false,
      note: '估算，没卖出不算到手钱' },
  ];
  var grossYuan = null, liquidYuan = null, valuationYuan = null;
  var netWorthYuan = null;
  if (complete) {
    grossYuan = 0; liquidYuan = 0; valuationYuan = 0;
    buckets.forEach(function (b) {
      var amt = b.amountYuan || 0; /* 未上市持股估值暂缺，未计入 */
      grossYuan += amt;
      if (b.liquid) liquidYuan += amt; else valuationYuan += amt;
    });
    grossYuan = Math.round(grossYuan * 100) / 100;
    liquidYuan = Math.round(liquidYuan * 100) / 100;
    valuationYuan = Math.round(valuationYuan * 100) / 100;
    netWorthYuan = Math.round((grossYuan - debtsYuan) * 100) / 100;
  }
  buckets.forEach(function (b) {
    b.pct = (grossYuan != null && grossYuan > 0 && b.amountYuan != null &&
      b.amountYuan >= 0)
      ? _wealth372Round1(b.amountYuan * 100 / grossYuan) : null;
  });
  var pctOf = function (amt) {
    return (grossYuan != null && grossYuan > 0 && amt != null && amt >= 0)
      ? _wealth372Round1(amt * 100 / grossYuan) : null;
  };
  return {
    today: today, flv: flv, cap: cap,
    known: !!(flv || cap || cashYuan != null),
    bankC: bankC, cashYuan: cashYuan, reserveYuan: reserveYuan,
    secCashYuan: sec.cashYuan, secKnown: sec.known,
    positionsYuan: sec.positionsYuan, own: own,
    houseYuan: houseYuan, carYuan: carYuan, otherYuan: otherYuan,
    buckets: buckets, grossYuan: grossYuan,
    liquidYuan: liquidYuan, liquidPct: pctOf(liquidYuan),
    valuationYuan: valuationYuan, valuationPct: pctOf(valuationYuan),
    debtsYuan: debtsYuan, debtRows: debtRows,
    debtPct: pctOf(debtsYuan), netWorthYuan: netWorthYuan,
    missing: missing,
  };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _wealth372HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.wealth372 &&
      typeof GAME.state.cross.wealth372 === 'object' &&
      !Array.isArray(GAME.state.cross.wealth372));
  } catch (e) { return false; }
}
function _wealth372Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, debts: {}, entries: [] };
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，冷却记录不会因为序号太长被清洗丢掉。 */
function _wealth372NextSeq(st0) {
  var seq = (st0 ? st0.seq : 0) + 1;
  if (isFinite(seq) && seq >= 1 && seq <= 999999999) return seq;
  var used = Object.create(null);
  (st0 && Array.isArray(st0.entries) ? st0.entries : []).forEach(function (e) {
    if (e && isFinite(e.seqNo)) used[e.seqNo] = true;
  });
  seq = 1;
  while (used[seq]) seq++;
  return seq;
}
/* 个人流水里对得上凭证的还款：单号、日子、金额都对得上，
 * 摘要是还款出口写下的那句，还认得出还的是哪笔欠款、还
 * 完剩多少，清洗留记录时这类先留；同单号的假记录冒充不
 * 了别的欠款。个人流水整本扫，不先截断，前面堆多少别的
 * 流水也挤不掉这笔凭证。 */
function _wealth372LedgerVerified() {
  var hits = [];
  var st = _wealth372State();
  var fl = st ? st.founderLife : null;
  var ledger = fl && typeof fl === 'object' && !Array.isArray(fl) ? fl.ledger : null;
  if (!Array.isArray(ledger)) return hits;
  ledger.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var note = String(e.note || '');
    if (note.indexOf('提前还') < 0) return;
    var m = /GR-(\d{8})-(\d{3,9})(?!\d)/.exec(note);
    if (!m) return;
    var nameM = /提前还了(.+?)¥[\d,]+个人欠款/.exec(note);
    var leftM = /这笔还剩¥([\d,]+)/.exec(note);
    hits.push({
      docNo: m[0],
      day: Math.floor(_wealth372Num(e.day, 0, 100000, 0)),
      amountC: Math.round(-_wealth372Num(e.amountC, -10000000000000, 0, 0)),
      debtName: nameM ? nameM[1] : '',
      balanceAfterYuan: leftM
        ? Math.round(+leftM[1].replace(/,/g, '')) : null,
    });
  });
  return hits;
}
/* 名下欠款账里认得出的欠款 id 与名字：账还没摆上桌返回
 * null，清洗时不拿它卡记录。 */
function _wealth372KnownDebtIds() {
  var st = _wealth372State();
  var fl = st ? st.founderLife : null;
  if (!fl || typeof fl !== 'object' || Array.isArray(fl) ||
      !Array.isArray(fl.debts)) return null;
  var ids = Object.create(null);
  fl.debts.forEach(function (d) {
    if (d && _wealth372DebtIdOk(String(d.id || ''))) {
      ids[String(d.id)] = String(d.name || '一笔欠款').slice(0, 40);
    }
  });
  return ids;
}
/* 坏档清洗：只认白名单字段。记录须种类对、欠款样子认得
 * 出、金额在一档上限之内、还后余额正好是还前减这笔、
 * 单号样子对（序号至多九位，太长的单号不认，免得序号
 * 撑爆、冷却失效连点重复扣款）且单号里的日子与记录日
 * 子对得上、日子不在往后。合格记录先全筛出来再排新旧
 * 截断，前面堆多少垃圾也挤不掉真记录；重复单号在个人
 * 流水验真排序之后才去重，同单号优先留流水对得上的那
 * 笔，假记录劫持不了真记录。先排好新旧再留最近六十
 * 笔；每笔欠款上回还款日子与次数由留下的记录现算，单
 * 独塞的假日子不算数。只清洗已有状态，不给旧档添格。 */
function _wealth372Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _wealth372Day();
  var P = _wealth372Params;
  var maxStepC = Math.max.apply(null, P.repaySteps) * 100;
  var hits = _wealth372LedgerVerified();
  var knownIds = _wealth372KnownDebtIds();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'repay') return;
      var debtId = String(o.debtId || '');
      if (!_wealth372DebtIdOk(debtId)) return;
      var amountC = Math.round(_wealth372Num(o.amountYuan, 0, 1e12, 0) * 100);
      if (!(amountC >= 1) || amountC > maxStepC) return;
      var beforeC = Math.round(_wealth372Num(o.balanceBeforeYuan, 0, 1e12, 0) * 100);
      var afterC = Math.round(_wealth372Num(o.balanceAfterYuan, 0, 1e12, 0) * 100);
      if (beforeC < amountC || afterC !== beforeC - amountC) return;
      var day = Math.round(_wealth372Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^GR-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _wealth372Ymd(day)) return;
      entries.push({
        id: 'wealth372-' + (+m[2]), docNo: docNo, kind: 'repay',
        debtId: debtId,
        debtName: String(o.debtName || '一笔欠款').slice(0, 40),
        amountYuan: amountC / 100, day: day,
        balanceBeforeYuan: beforeC / 100,
        balanceAfterYuan: afterC / 100,
        seqNo: +m[2], verified: false,
      });
    });
  /* 个人流水一笔只认一笔记录：按单号先后认领，还认还的
   * 是哪笔欠款、还完剩多少；同单号两笔都合样子时，名字
   * 与名下欠款账对得上的先认领，假记录抢不到真记录那笔
   * 流水。 */
  var claimScore = function (e) {
    if (!knownIds || !knownIds[e.debtId]) return 1;
    return knownIds[e.debtId] === e.debtName ? 2 : 0;
  };
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    return claimScore(b) - claimScore(a);
  })
    .forEach(function (e) {
      for (var i = 0; i < hits.length; i++) {
        if (hits[i].docNo === e.docNo && hits[i].day === e.day &&
            hits[i].amountC === Math.round(e.amountYuan * 100) &&
            (!hits[i].debtName || hits[i].debtName === e.debtName) &&
            (hits[i].balanceAfterYuan == null ||
              hits[i].balanceAfterYuan ===
                Math.round(e.balanceAfterYuan))) {
          hits.splice(i, 1);
          e.verified = true;
          break;
        }
      }
    });
  /* 名下欠款账摆在桌上却认不出这笔欠款、流水又对不上
   * 凭证的记录不留（整笔还清的欠款不在账上，认凭证留） */
  if (knownIds) {
    entries = entries.filter(function (e) {
      return !!knownIds[e.debtId] || e.verified;
    });
  }
  entries.sort(function (a, b) {
    if (a.verified !== b.verified) return a.verified ? -1 : 1;
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var seenDoc = Object.create(null);
  entries = entries.filter(function (e) {
    if (seenDoc[e.docNo]) return false;
    seenDoc[e.docNo] = true;
    return true;
  });
  /* 同一笔欠款真还款隔七天才有下一回，挨得太近的后到
   * 记录不留；流水对得上的先留，假记录挤不掉真记录。 */
  var kept = [];
  entries.forEach(function (e) {
    if (kept.length >= P.entryCap) return;
    var clash = kept.some(function (k) {
      return k.debtId === e.debtId && Math.abs(k.day - e.day) < P.repayCoolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var debtRecs = {};
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = debtRecs[e.debtId] ||
      (debtRecs[e.debtId] = { debtId: e.debtId, lastRepayDay: 0, repayCount: 0 });
    rec.repayCount++;
    if (e.day > rec.lastRepayDay) rec.lastRepayDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_wealth372Num(st.engagedDay, 0, 100000, 0))),
    debts: debtRecs, entries: entries,
  };
}
function _wealth372Peek() {
  if (!_wealth372HasState()) return null;
  try {
    var clean = _wealth372Clean(GAME.state.cross.wealth372);
    if (clean) GAME.state.cross.wealth372 = clean;
    return clean;
  } catch (e) { return null; }
}
function _wealth372Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_wealth372HasState()) GAME.state.cross.wealth372 = _wealth372Blank(_wealth372Day());
  return _wealth372Peek();
}
/* 读档后以存档为准：传存档里的 wealth372，旧档传
 * undefined 删掉残留，不串档。 */
function wealth372Restore(saved) {
  if (arguments.length === 0) return _wealth372Peek();
  _wealth372Msg = ''; _wealth372Confirm = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.wealth372 = _wealth372Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.wealth372;
  }
  return _wealth372Peek();
}

/* ---------- 钱放得合不合算：照现账说眼下怎么摆 ---------- */
function _wealth372Placement(books) {
  var lines = [];
  if (books.grossYuan == null) {
    lines.push('有几笔账还没对上，钱分别放在哪儿先摆不全，占比暂缺，不编数。');
  } else {
    lines.push('手边能动的钱' + _wealth372Money(books.liquidYuan) +
      '（个人现金、备用金与证券账户现金），占摆得清的家底' +
      (books.liquidPct == null ? '暂缺' : books.liquidPct + '%') +
      '；押在估值里的' + _wealth372Money(books.valuationYuan) +
      '，占' + (books.valuationPct == null ? '暂缺' : books.valuationPct + '%') +
      '，没卖出不是到手钱。');
    lines.push('欠着' + _wealth372Money(books.debtsYuan) +
      '，家底减欠款净资产' + _wealth372Money(books.netWorthYuan) +
      (books.own.valueYuan == null && !books.own.listed
        ? '；自家持股还没上市、估值暂缺，没算进这里。' : '。'));
  }
  var dear = null;
  books.debtRows.forEach(function (d) {
    if (d.rateAnnual != null && (!dear || d.rateAnnual > dear.rateAnnual)) dear = d;
  });
  if (dear && dear.rateAnnual >= _wealth372Params.dearRate) {
    lines.push(dear.name + '还欠' + _wealth372Money(dear.balanceYuan) +
      '，年化' + dear.ratePct + '%，是眼下利息压得最重的一笔' +
      (books.cashYuan != null && books.cashYuan > 0
        ? '；手边有闲钱，先还它，往后利息照剩下的欠款算。' : '。'));
  }
  if (books.reserveYuan <= 0 && books.cashYuan != null && books.cashYuan > 0) {
    lines.push('备用金那格还空着，闲钱都放在个人现金里；家里店里有个急事，先有单独放着的一笔更稳当。');
  }
  return lines;
}

/* ---------- 回看对照：还时还剩对眼下还剩 ---------- */
function _wealth372EntryView(e, books) {
  var row = books.debtRows.filter(function (r) { return r.id === e.debtId; })[0];
  var label = row ? row.name : e.debtName;
  var now = row ? row.balanceYuan : (books.flv ? 0 : null);
  var text = _wealth372Date(e.day) + '提前还了' + label +
    _wealth372Money(e.amountYuan) + '（单号 ' + e.docNo +
    '），还时这笔还剩' + _wealth372Money(e.balanceBeforeYuan) +
    '，还完剩' + _wealth372Money(e.balanceAfterYuan);
  if (now == null) {
    text += '；眼下这笔的账暂缺，变化先对照不了。';
  } else if (now === 0) {
    text += '，眼下这笔已经不在欠款里了。';
  } else {
    text += '，眼下还剩' + _wealth372Money(now) + '。';
  }
  return {
    docNo: e.docNo, debtId: e.debtId, label: label,
    amountYuan: e.amountYuan, day: e.day, dateTxt: _wealth372Date(e.day),
    balanceBeforeYuan: e.balanceBeforeYuan,
    balanceAfterYuan: e.balanceAfterYuan, balanceNowYuan: now,
    text: text,
  };
}

/* ---------- 个人账户一处出口：提前还款只从这里走 ---------- */
function _wealth372BankReady() {
  if (typeof _fdrBankC !== 'function' ||
      typeof _fdrBankAddC !== 'function' ||
      typeof fdrState !== 'function') return false;
  var cap = _wealth372Cap();
  var a = cap && cap.accounts ? cap.accounts.founder : null;
  /* 个人账户的账在桌上，或能当场对上，才动手 */
  return !!((a && typeof a.bankC === 'number' && isFinite(a.bankC)) ||
    typeof capState === 'function');
}
/* 先扣个人账户，再减欠款、留凭证；凭证记不下就原样退
 * 回。绝不借新的个人欠款来还旧的，绝不动公司现金。 */
function _wealth372PayPersonal(fl, debt, amountC, docNo, today) {
  var moved = false;
  try { moved = !!_fdrBankAddC(-amountC); } catch (e) { moved = false; }
  if (!moved) {
    return { ok: false, reason: 'bank',
      msg: '你个人账户这笔钱划不出去，先不还，钱一分没动。' };
  }
  var beforeC = Math.round(+debt.balanceC || 0);
  debt.balanceC = beforeC - amountC;
  var noted = false;
  try {
    fl.ledger.push({ day: today, kind: 'loan', amountC: -amountC,
      note: '提前还了' + String(debt.name || '一笔欠款') +
        _wealth372Money(amountC / 100) + '个人欠款（单号 ' + docNo +
        '），这笔还剩' + _wealth372Money(debt.balanceC / 100) +
        '；从个人账户出，公司的账没动。' });
    noted = true;
  } catch (e) { noted = false; }
  if (!noted) {
    debt.balanceC = beforeC;
    try { _fdrBankAddC(amountC); } catch (e) {}
    return { ok: false, reason: 'bank',
      msg: '这笔钱记不下凭证，先不还，钱已经原样留在个人账户。' };
  }
  return { ok: true };
}

/* ---------- 只读现状 ---------- */
function wealth372View() {
  var P = _wealth372Params;
  var books = _wealth372Books();
  var today = books.today;
  var st = _wealth372Peek();
  var bankReady = _wealth372BankReady();
  var debtRows = books.debtRows.map(function (d) {
    var rec = st && st.debts ? st.debts[d.id] : null;
    var lastDay = rec ? rec.lastRepayDay : 0;
    var nextDay = lastDay ? lastDay + P.repayCoolDays : 0;
    var steps = P.repaySteps.map(function (step) {
      var realC = Math.min(step * 100, d.balanceC);
      var can = _wealth372DebtIdOk(d.id) && !(nextDay > today) &&
        bankReady && books.bankC != null && books.bankC >= realC;
      return {
        yuan: step, realYuan: realC / 100, canRepay: can,
        payoff: realC >= d.balanceC,
      };
    });
    var canAny = steps.some(function (s) { return s.canRepay; });
    return {
      id: d.id, kind: d.kind, name: d.name,
      balanceYuan: d.balanceYuan, ratePct: d.ratePct,
      monthPayYuan: d.monthPayYuan,
      yearlyInterestYuan: d.rateAnnual == null ? null
        : Math.round(d.balanceYuan * d.rateAnnual),
      steps: steps, canRepay: canAny,
      repayCount: rec ? rec.repayCount : 0,
      lastRepayDay: lastDay,
      lastRepayTxt: lastDay ? _wealth372Date(lastDay) : '',
      nextRepayDay: nextDay,
      nextRepayTxt: nextDay > today ? _wealth372Date(nextDay) : '',
      repayWhy: !_wealth372DebtIdOk(d.id) ? '这笔欠款认不准，先不从这里还'
        : nextDay > today
          ? '上回刚在' + _wealth372Date(lastDay) + '还过，' +
            _wealth372Date(nextDay) + '之后再还'
          : !bankReady ? '你个人账户的账还没对上，先不还'
          : books.bankC == null ? '你个人现金还没对上，先不还'
          : !canAny ? '个人现金不够还最小的一档，先缓一缓'
          : '现在就可以还',
    };
  });
  var entries = st ? st.entries.map(function (e) {
    return _wealth372EntryView(e, books);
  }) : [];
  var bucket = function (fromDay, toDay) {
    var rows = entries.filter(function (e) {
      return e.day > fromDay && e.day <= toDay;
    });
    return {
      count: rows.length,
      totalYuan: Math.round(rows.reduce(function (n, e) {
        return n + e.amountYuan;
      }, 0) * 100) / 100,
    };
  };
  var recent = bucket(today - P.windowDays, today);
  var earlier = bucket(today - P.windowDays * 2, today - P.windowDays);
  var reviewText = recent.count
    ? '近一个月提前还过' + recent.count + '回，共还' +
      _wealth372Money(recent.totalYuan) + '；再往前一个月还过' +
      earlier.count + '回，共还' + _wealth372Money(earlier.totalYuan) +
      '。每回还时还剩多少、眼下还剩多少都在下面对照。'
    : '近一个月还没提前还过个人欠款' +
      (earlier.count
        ? '；再往前一个月还过' + earlier.count + '回，共还' +
          _wealth372Money(earlier.totalYuan) + '。'
        : '；手边闲钱多、哪笔利息压得重，就先还哪笔。');
  var placement = _wealth372Placement(books);
  var text = !books.known
    ? '你个人家底的账还没对上，钱分别放在哪儿这里先看不了；到创始人页看过一回，账对上了就会一屏摆出来。公司的账不在这里摆。'
    : '你的钱手边能动的' +
      (books.liquidYuan == null ? '暂缺' : _wealth372Money(books.liquidYuan)) +
      '，押在估值里的' +
      (books.valuationYuan == null ? '暂缺' : _wealth372Money(books.valuationYuan)) +
      '，欠着' +
      (books.debtsYuan == null ? '暂缺' : _wealth372Money(books.debtsYuan)) +
      '，净资产' +
      (books.netWorthYuan == null ? '暂缺' : _wealth372Money(books.netWorthYuan)) +
      '。持股与房车都是估值、不是现金，公司的钱不在个人家底里。';
  return {
    known: books.known, day: today, dateTxt: _wealth372Date(today),
    cashYuan: books.cashYuan, reserveYuan: books.reserveYuan,
    secCashYuan: books.secCashYuan, positionsYuan: books.positionsYuan,
    ownShares: books.own,
    houseYuan: books.houseYuan, carYuan: books.carYuan,
    otherAssetsYuan: books.otherYuan,
    buckets: books.buckets, grossYuan: books.grossYuan,
    liquidYuan: books.liquidYuan, liquidPct: books.liquidPct,
    valuationYuan: books.valuationYuan, valuationPct: books.valuationPct,
    debtsYuan: books.debtsYuan, debtPct: books.debtPct,
    debts: debtRows, repaySteps: P.repaySteps.slice(),
    netWorthYuan: books.netWorthYuan,
    netWorthNote: '个人现金、备用金、证券账户现金、持仓与房车收藏理财估值加起来减个人负债；' +
      (books.own.valueYuan == null
        ? '自家持股估值暂缺、未计入。' : '自家持股按估值计入，不是现金。'),
    placement: placement,
    review: { recent: recent, earlier: earlier, text: reviewText },
    history: entries,
    missing: books.missing.slice(),
    text: text,
  };
}

/* ---------- 亲手动作：提前还一笔个人欠款（两步确认） ---------- */
function wealth372Repay(debtId, yuan, confirmed) {
  var P = _wealth372Params;
  var step = Math.round(+yuan || 0);
  if (P.repaySteps.indexOf(step) < 0) {
    return _wealth372Reject('amount',
      '提前还个人欠款就这几档：' +
        P.repaySteps.map(function (s) {
          return _wealth372Money(s);
        }).join('、') + '，选一档再还，钱一分没动。');
  }
  var today = _wealth372Day();
  var books = _wealth372Books();
  if (!books.flv) {
    return _wealth372Reject('missing',
      '你名下欠款的账还没对上，先不还，钱一分没动。');
  }
  var row = books.debtRows.filter(function (d) { return d.id === debtId; })[0];
  if (!row || !_wealth372DebtIdOk(row.id)) {
    return _wealth372Reject('debt',
      '没认出这是哪笔个人欠款，先选一笔还欠着的再还，钱一分没动。');
  }
  if (books.flv.landed && !Array.isArray(books.flv.fl.ledger)) {
    return _wealth372Reject('missing',
      '你个人流水的账还没对上，这笔先不还，钱一分没动。',
      { debtId: row.id });
  }
  if (!_wealth372BankReady()) {
    return _wealth372Reject('bank',
      '你个人账户的账还没对上，先不还，钱一分没动。',
      { debtId: row.id });
  }
  var st0 = _wealth372Peek();
  var rec0 = st0 && st0.debts ? st0.debts[row.id] : null;
  if (rec0 && rec0.lastRepayDay &&
      rec0.lastRepayDay + P.repayCoolDays > today) {
    return _wealth372Reject('repayCooldown',
      row.name + '上回刚在' + _wealth372Date(rec0.lastRepayDay) + '还过，' +
        _wealth372Date(rec0.lastRepayDay + P.repayCoolDays) +
        '之后再还下一回，钱一分没动。',
      { debtId: row.id, balanceYuan: row.balanceYuan });
  }
  var realC = Math.min(step * 100, row.balanceC);
  var realYuan = realC / 100;
  if (books.bankC == null || books.bankC < realC) {
    var haveYuan = books.bankC == null ? null : Math.max(0, Math.floor(books.bankC / 100));
    return _wealth372Reject('balance',
      '提前还' + row.name + _wealth372Money(realYuan) +
        '，你个人账户里' +
        (haveYuan == null ? '的钱对不上' : '只剩' + _wealth372Money(haveYuan) +
          '，还差' + _wealth372Money(realYuan - haveYuan)) +
        '；只能用自己的闲钱还，不能动公司的钱，也不借新的欠款来还旧的，钱一分没动。',
      { debtId: row.id, balanceYuan: row.balanceYuan, amountYuan: realYuan });
  }
  var payoff = realC >= row.balanceC;
  var interestNote = row.rateAnnual == null
    ? '这笔的年化利率暂缺，往后少付多少利息先算不了'
    : '照眼下年化' + row.ratePct + '%算，这笔一年利息约少' +
      _wealth372Money(Math.round(realYuan * row.rateAnnual));
  if (confirmed !== true) {
    _wealth372Confirm = row.id + ':' + step;
    return _wealth372Reject('confirm',
      '真要提前还' + row.name + _wealth372Money(realYuan) + '吗？' +
        '钱从你个人账户出，还完这笔还剩' +
        _wealth372Money(row.balanceYuan - realYuan) +
        (payoff ? '，这笔就还清了，每月照常还的那格也没了' : '') +
        '；' + interestNote +
        '。还的那一刻净资产不变，现金少多少、欠款少多少。' +
        '想好了再确认，什么都还没变。',
      { needConfirm: true, debtId: row.id, amountYuan: realYuan,
        balanceYuan: row.balanceYuan, payoff: payoff });
  }
  /* 确认了才落键、才落名下账的种子；还不成把新格收走 */
  var hadKey = _wealth372HasState();
  var st = _wealth372Ensure();
  if (!st) {
    return _wealth372Reject('state', '眼下记不下这一笔，过会儿再试，钱一分没动。');
  }
  var fl = null, debt = null;
  try {
    fl = fdrState(true);
    if (fl && Array.isArray(fl.debts)) {
      fl.debts.forEach(function (d) {
        if (d && String(d.id || '') === row.id) debt = d;
      });
    }
  } catch (e) { fl = null; debt = null; }
  var undoKey = function () {
    if (!hadKey) {
      try { delete GAME.state.cross.wealth372; } catch (e) {}
    }
  };
  if (!fl || !debt || !Array.isArray(fl.ledger) ||
      !(Math.round(+debt.balanceC || 0) >= realC)) {
    undoKey();
    return _wealth372Reject('debt',
      '这笔欠款眼下对不上，先不还，钱一分没动。', { debtId: row.id });
  }
  var bankNowC = _wealth372BankC();
  if (bankNowC == null || bankNowC < realC) {
    undoKey();
    return _wealth372Reject('balance',
      '你个人账户里的钱眼下不够还这笔，先缓一缓，钱一分没动。',
      { debtId: row.id, amountYuan: realYuan });
  }
  var seq = _wealth372NextSeq(st0);
  var docNo = 'GR-' + _wealth372Ymd(today) + '-' + String(seq).padStart(3, '0');
  var beforeYuan = Math.round(+debt.balanceC || 0) / 100;
  var paid = _wealth372PayPersonal(fl, debt, realC, docNo, today);
  if (!paid.ok) {
    undoKey();
    return _wealth372Reject(paid.reason, paid.msg, { debtId: row.id });
  }
  var afterYuan = Math.round(+debt.balanceC || 0) / 100;
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'wealth372-' + seq, docNo: docNo, kind: 'repay',
    debtId: row.id, debtName: row.name, amountYuan: realYuan, day: today,
    balanceBeforeYuan: beforeYuan, balanceAfterYuan: afterYuan,
    seqNo: seq, verified: true,
  });
  _wealth372Peek(); /* 照白名单再收一遍，次数与日子现算 */
  _wealth372Confirm = '';
  _wealth372Msg = '✓ ' + _wealth372Date(today) + '，提前还了' + row.name +
    _wealth372Money(realYuan) + '（单号 ' + docNo + '），这笔还剩' +
    _wealth372Money(afterYuan) +
    (payoff ? '，还清了，每月照常还的那格也没了' : '') +
    '；钱从你个人账户出，没动公司的账。' + interestNote +
    '。还的那一刻净资产不变，现金少多少、欠款少多少。';
  return {
    ok: true, docNo: docNo, debtId: row.id, debtName: row.name,
    amountYuan: realYuan, costYuan: realYuan, payoff: payoff,
    balanceBeforeYuan: beforeYuan, balanceAfterYuan: afterYuan,
    dateTxt: _wealth372Date(today), msg: _wealth372Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function wealth372Act(act, arg, confirmed) {
  if (act === 'repay') {
    var a = arg && typeof arg === 'object' ? arg : {};
    return wealth372Repay(a.debtId, a.yuan, confirmed === true);
  }
  return { ok: false, reason: 'act', msg: '这件事先不做，钱放哪儿慢慢看。' };
}

/* ---------- 卡片：个人钱往哪放（只看不落键） ---------- */
function _wealth372BtnStyle(disabled) {
  return 'box-sizing:border-box;max-width:100%;min-height:44px;' +
    'padding:8px 14px;margin:4px 6px 4px 0;white-space:normal;' +
    'overflow-wrap:anywhere;text-align:center;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _wealth372HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E;overflow-wrap:anywhere';
}
function _wealth372SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC;overflow-wrap:anywhere';
}
function _wealth372Row(label, amountTxt, note) {
  return '<div style="box-sizing:border-box;display:flex;flex-wrap:wrap;' +
    'justify-content:space-between;gap:4px 12px;min-width:0;' +
    'padding:4px 0;border-top:1px solid rgba(216,178,106,.28)">' +
    '<span style="flex:1 1 160px;min-width:0;overflow-wrap:anywhere">' +
    _wealth372Esc(label) +
    (note ? ' <span style="' + _wealth372SubStyle() + '">' +
      _wealth372Esc(note) + '</span>' : '') +
    '</span><span style="flex:0 1 auto;min-width:0;text-align:right;' +
    'font-weight:700;overflow-wrap:anywhere;color:#E8C87E">' +
    _wealth372Esc(amountTxt) + '</span></div>';
}
function _wealth372Amt(yuan) {
  return yuan == null ? '暂缺' : _wealth372Money(yuan);
}
function wealth372CardHTML() {
  var view = wealth372View();
  var html = '<div class="wealth372-card" style="' +
    'box-sizing:border-box;min-width:0;overflow-wrap:anywhere;' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _wealth372SubStyle() + '">' +
    '你的钱眼下分别放在哪儿、各占多少，摆在一处看清；手边闲钱多、哪笔欠款利息压得重，就亲手提前还一笔。' +
    '你个人这本账和公司账分开记，公司的钱不在个人家底里。' +
    '</div>';
  if (_wealth372Msg) {
    html += '<div role="status" style="margin:6px 0;overflow-wrap:anywhere">' +
      _wealth372Esc(_wealth372Msg) + '</div>';
  }
  html += '<div style="margin:6px 0;overflow-wrap:anywhere">' +
    _wealth372Esc(view.text) + '</div>';
  if (!view.known) {
    html += '<div style="' + _wealth372SubStyle() + '">' +
      '账对上了，这里会把现金、备用金、证券、持股、房车收藏、负债与净资产一屏摆出来。' +
      '</div></div>';
    return html;
  }
  /* 钱都放在哪儿：占比条加逐格对照 */
  html += '<div style="' + _wealth372HeadStyle() + '">◆ 钱都放在哪儿</div>';
  if (view.grossYuan != null && view.grossYuan > 0) {
    html += '<div style="box-sizing:border-box;display:flex;height:12px;' +
      'border-radius:999px;overflow:hidden;margin:6px 0;' +
      'background:rgba(243,234,216,.18)">';
    view.buckets.forEach(function (b) {
      if (b.pct == null || b.pct <= 0) return;
      html += '<div title="' + _wealth372Esc(b.label) + ' ' + b.pct + '%"' +
        ' style="flex:0 0 ' + b.pct + '%;min-width:0;background:' +
        b.color + '"></div>';
    });
    html += '</div>';
  }
  view.buckets.forEach(function (b) {
    if (b.key === 'other' && !(b.amountYuan > 0)) return;
    html += _wealth372Row(b.mark + ' ' + b.label,
      _wealth372Amt(b.amountYuan) +
        (b.pct == null ? '' : ' · ' + b.pct + '%'), b.note);
  });
  html += '<div style="' + _wealth372SubStyle() + ';padding:2px 0">' +
    _wealth372Esc(view.ownShares.text) + '</div>';
  html += _wealth372Row('个人负债', _wealth372Amt(view.debtsYuan),
    view.debtsYuan > 0 ? '房贷、消费贷等欠款' : '没有欠款');
  html += _wealth372Row('个人净资产', _wealth372Amt(view.netWorthYuan),
    view.netWorthNote);
  /* 放得合不合算 */
  html += '<div style="' + _wealth372HeadStyle() + '">⚖ 放得合不合算</div>';
  view.placement.forEach(function (line) {
    html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
      _wealth372Esc(line) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="' + _wealth372SubStyle() + ';padding:2px 0">' +
      _wealth372Esc(m) + '</div>';
  });
  /* 个人欠款，提前还一笔 */
  html += '<div style="' + _wealth372HeadStyle() + '">¥ 个人欠款，提前还一笔</div>';
  if (!view.debts.length) {
    html += '<div style="margin:4px 0">' +
      (view.debtsYuan == null
        ? '个人欠款的账暂缺，欠多少先看不了。'
        : '● 眼下没有还欠着的个人欠款，不用还。') + '</div>';
  }
  view.debts.forEach(function (d) {
    var mark = d.ratePct != null && d.ratePct >= 10 ? '▲' : '●';
    html += '<div style="box-sizing:border-box;min-width:0;padding:5px 0;' +
      'border-top:1px solid rgba(216,178,106,.28)">';
    html += _wealth372Row(mark + ' ' + d.name,
      '还剩' + _wealth372Money(d.balanceYuan),
      (d.ratePct == null ? '年化利率暂缺' : '年化' + d.ratePct + '%') +
        (d.yearlyInterestYuan != null
          ? ' · 一年利息约' + _wealth372Money(d.yearlyInterestYuan) : '') +
        (d.monthPayYuan > 0
          ? ' · 每月照常还' + _wealth372Money(d.monthPayYuan) : '') +
        (d.lastRepayTxt ? ' · 上回' + d.lastRepayTxt + '提前还过' : '') +
        ' · ' + d.repayWhy);
    html += '<div style="display:flex;flex-wrap:wrap;min-width:0">';
    d.steps.forEach(function (s) {
      var key = d.id + ':' + s.yuan;
      if (_wealth372Confirm === key) {
        html += '<span style="flex:1 1 200px;min-width:0;margin:4px 0;' +
          'overflow-wrap:anywhere">真要提前还' + _wealth372Esc(d.name) +
          _wealth372Money(s.realYuan) + '吗？钱从你个人账户出。</span>';
        html += '<button type="button" data-wealth372-act="repay-yes:' +
          _wealth372Esc(encodeURIComponent(d.id)) + ':' + s.yuan +
          '" style="' + _wealth372BtnStyle(false) + '">¥ 就这样还</button>';
        html += '<button type="button" data-wealth372-act="repay-no"' +
          ' style="' + _wealth372BtnStyle(false) + '">✦ 再想想</button>';
      } else {
        html += '<button type="button" data-wealth372-act="repay-ask:' +
          _wealth372Esc(encodeURIComponent(d.id)) + ':' + s.yuan + '"' +
          (s.canRepay ? '' : ' disabled') + ' style="' +
          _wealth372BtnStyle(!s.canRepay) + '">¥ 提前还' +
          _wealth372Esc(d.name) + ' · ' + _wealth372Money(s.realYuan) +
          (s.payoff ? '（还清）' : '') + '</button>';
      }
    });
    html += '</div></div>';
  });
  /* 回看对照 */
  html += '<div style="' + _wealth372HeadStyle() + '">☰ 回看近一个月提前还款</div>';
  html += '<div style="margin:4px 0;overflow-wrap:anywhere">' +
    _wealth372Esc(view.review.text) + '</div>';
  view.history.slice(0, 6).forEach(function (e) {
    html += '<div style="' + _wealth372SubStyle() + ';padding:2px 0">' +
      _wealth372Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function wealth372Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _wealth372Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = wealth372CardHTML(); wealth372Bind(root); }
  };
  var parse = function (act, prefix) {
    var rest = act.slice(prefix.length);
    var cut = rest.lastIndexOf(':');
    if (cut < 0) return null;
    var id = rest.slice(0, cut);
    try { id = decodeURIComponent(id); } catch (e) {}
    return { debtId: id, yuan: +rest.slice(cut + 1) };
  };
  root.querySelectorAll('[data-wealth372-act]').forEach(function (b) {
    if (b._wealth372Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._wealth372Bound = true;
    b.addEventListener('click', function () {
      var act = String(b.getAttribute('data-wealth372-act') || '');
      var r = null;
      if (act.indexOf('repay-ask:') === 0) {
        var a = parse(act, 'repay-ask:');
        r = a ? wealth372Repay(a.debtId, a.yuan) : null;
        if (!r || !r.needConfirm) _wealth372Confirm = '';
      } else if (act.indexOf('repay-yes:') === 0) {
        var c = parse(act, 'repay-yes:');
        r = c ? wealth372Repay(c.debtId, c.yuan, true) : null;
        _wealth372Confirm = '';
      } else if (act === 'repay-no') {
        _wealth372Confirm = '';
        done('先不还，钱还放在个人账户里。');
        return;
      }
      done(r && r.msg);
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，办完事重画。 */
function wealth372Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>个人钱往哪放</h4><div id="wealth372Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#wealth372Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = wealth372CardHTML();
    wealth372Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 个人钱往哪放结束 v3.72 ================= */
