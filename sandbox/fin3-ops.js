/* ================= 企业三表与融资菜单（sandbox/fin3-ops.js）v3.31 =================
 * 老板打开财务页，先看清公司家底再谈借钱：资产负债表把现金、
 * 银行存款、还没收回来的钱、仓里存货、门店装修设备净值摆一边，
 * 借款、还没付出去的货款、会员储值、待缴税费摆另一边，股东
 * 权益按资产减负债倒算，两边配平；哪一行还没有账就明说暂缺、
 * 不编数，暂缺的行没算进合计，差额就藏在倒算的权益里，卡上
 * 明说。利润表只读当月损益那一本账（finMonthPL），读不到就
 * 明说暂缺，绝不在这里另算一遍。现金流量表只汇总资金总账里
 * 已经落下的流水：卖货收钱与日常开支归经营，置办家当归投资，
 * 借钱还钱归筹资；没有流水就明说还没有。创始人个人账户的钱
 * 与公司账严格分开，这里一分不算进来。
 * 融资菜单把七条路摆在一张卡上：银行贷款、未上市股权融资、
 * 上市筹备、定向增发、配股、公司债、可转债，每条都写清成本、
 * 条件、风险与眼下能不能办、不能办是为什么。能亲手办的是
 * 发行公司债一笔真单：钱真进公司现金、债真记进债务总额，
 * 承销费真扣，每年付息、到期还本，办完半年内不能再发；
 * 银行那边已有发债通道时就走银行的通道（付息到期归银行账
 * 管），没有时才记在本卡自己的债单上由日界付息兑付，同一笔
 * 债只记一处。其余六条只指引到各自已有的办事入口，不在这里
 * 造假单。借钱之前先看预览：借一笔之后资产负债率从多少变
 * 到多少，摆在眼前再拍板。
 * 因果一处：公司自己的资产负债率越过六成，银行给新授信时
 * 就开始打折，越借越紧，最多打九折；六成以内不打折，开局
 * 家底在六成以内、新授信恒不打折。这一截只认咱们自己的
 * 负债率，银行家底那一截（bankCreditFactor）只认银行自己的
 * 坏账与资本，两截各管一摊、不要把同一截紧缩算两遍。
 * 状态挂 GAME.state.cross.fin331（随全量克隆进存档，格式仍
 * 为 1），懒种子只看不落键：看三表、看菜单、算预览都不落键、
 * 不动钱，第一次真发债才落键。文案只写游戏世界里的事，
 * 日期一律年月日，按钮不小于 44px。
 * 集成（集成组）接线点：
 *   - 新授信额度：bank/bank.js 算新贷款额度（bankCreditLine
 *     的 line）那一处，在乘 bankCreditFactor() 之外再乘
 *     fin3CreditFactor() 一次——前者是银行家底的松紧，后者是
 *     咱们负债率的松紧，各乘一次、不要叠第二层，也不要再拿
 *     借款约定冻结或负债率上限把同一截重复压。已签合同读
 *     合同自己的余额与利率，不乘。没接上时恒为 1，不跳账。
 *   - 日界调 fin3Tick(day) 一行（本卡自记的公司债付息与到期
 *     兑付；走银行通道发的债不在这里重复付息。不调也不丢账，
 *     打开卡片会补齐，重复调不重复付，快进与逐日结果一致）；
 *     读档后调 fin3Restore(存档里的 cross.fin331，旧档传
 *     undefined)。
 *   - 界面：财务中心页挂 fin3Mount(el) 一行（自带发债按钮与
 *     事件绑定），或摆 fin3CardHTML() 后 fin3Bind(box, 重画
 *     函数) 绑按钮。 */
var _fin3Params = {
  bondMin: 2000000,          /* 公司债起步规模，与银行发债同一条线 */
  bondMax: 50000000,         /* 单期公司债上限 */
  bondMinYears: 2, bondMaxYears: 5,
  bondFeeRate: 0.008,        /* 承销费按发行规模，与银行发债同口径 */
  bondCooldownDays: 180,     /* 发完一期，半年内不再发 */
  bondRatioGate: 0.75,       /* 负债率到七成五，承销商不接新债 */
  creditScoreGate: 55,       /* 信用分低于这条线，债券卖不出去 */
  factorFreeRatio: 0.55,     /* 负债率五成五以内，新授信不打折 */
  factorFloorRatio: 0.85,    /* 负债率八成五以上，新授信打满九折 */
  factorFloor: 0.90,         /* 新授信最多打九折，不进死局 */
  perStoreYuan: 116000,      /* 单店装修设备投入，与备考表同一锚点 */
  deprLifeMonths: 60,        /* 装修设备五年摊完 */
  aggAgeMonths: 36,          /* 没个体账的门店按三年店龄估净值 */
  rentPerSqm: 120, depositMonths: 2,
  bondCap: 40, logCap: 40,
};
/* 仓里食材的进价（与供应链现行进价同值，读得到时以那边为准） */
var _fin3PriceFallback = {
  '五花肉（冷鲜）': 17.5, '鸡蛋': 5.05, '食用油（大豆）': 9.7, '面粉（高筋）': 3.4,
  '大米（东北）': 3.2, '青菜（时令）': 4.5, '辣椒（干）': 18, '花椒': 32,
  '鸡精/调味包': 1.1, '冻品虾仁': 26,
};
var _fin3Msg = '';
function _fin3Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _fin3Round(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _fin3BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _fin3Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _fin3DateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (Math.floor(day) - 1));
}
function _fin3Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _fin3DateOf(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _fin3YmOf(day) {
  var dt = _fin3DateOf(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _fin3YmLabel(ym) {
  var p = String(ym || '').split('-');
  return p.length === 2 ? (p[0] + '年' + (+p[1]) + '月') : String(ym || '');
}
function _fin3Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _fin3Money(v) {
  if (v == null || !isFinite(+v)) return '暂缺';
  var n = Math.round(+v);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _fin3Pct(ratio, digits) {
  if (ratio == null || !isFinite(+ratio)) return '暂缺';
  return _fin3Round(ratio * 100, digits == null ? 1 : digits) + '%';
}
function _fin3Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _fin3State() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _fin3Domain(key) {
  var st = _fin3State();
  var d = st ? st[key] : null;
  return (d && typeof d === 'object' && !Array.isArray(d)) ? d : null;
}
function _fin3Cash() {
  var st = _fin3State();
  return (st && st.money && isFinite(+st.money.cash)) ? Math.round(+st.money.cash) : null;
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _fin3HasState() {
  var st = _fin3State();
  return !!(st && st.cross && st.cross.fin331
    && typeof st.cross.fin331 === 'object' && !Array.isArray(st.cross.fin331));
}
function _fin3Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, anchorRatio: null, cooldownUntil: { bond: 0 }, bonds: [], log: [] };
}
function _fin3CleanBond(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || _fin3BadId(raw.id)) return null;
  var principal = Math.round(_fin3Num(raw.principal, 0, _fin3Params.bondMax, 0));
  var balance = Math.round(_fin3Num(raw.balance, 0, _fin3Params.bondMax * 2, 0));
  if (principal <= 0) return null;
  var issueDay = Math.min(today, Math.round(_fin3Num(raw.issueDay, 1, 100000, today)));
  var years = Math.round(_fin3Num(raw.years, _fin3Params.bondMinYears, _fin3Params.bondMaxYears, 3));
  var dueDay = Math.round(_fin3Num(raw.dueDay, issueDay + 365, issueDay + years * 365 + 3650, issueDay + years * 365));
  var status = ['active', 'overdue', 'closed'].indexOf(raw.status) >= 0 ? raw.status : (balance > 0 ? 'active' : 'closed');
  if (balance <= 0) { balance = 0; status = 'closed'; }
  /* 还欠着钱的债单不许写成已结清藏起来：状态收回在存/逾期，
   * 负债与日界付息兑付都照常认这笔钱。 */
  else if (status === 'closed') status = (raw.maturityOwed || dueDay < today) ? 'overdue' : 'active';
  return {
    id: String(raw.id).slice(0, 40), source: 'fin3',
    principal: principal, balance: balance,
    couponRate: _fin3Round(_fin3Num(raw.couponRate, 0.001, 0.30, 0.045), 4),
    issueDay: issueDay, years: years, dueDay: dueDay,
    nextCouponDay: Math.round(_fin3Num(raw.nextCouponDay, issueDay + 365, dueDay + 3650, Math.min(dueDay, issueDay + 365))),
    maturityOwed: raw.maturityOwed ? 1 : 0,
    fee: Math.round(_fin3Num(raw.fee, 0, _fin3Params.bondMax, 0)),
    couponPaid: Math.round(_fin3Num(raw.couponPaid, 0, _fin3Params.bondMax, 0)),
    status: status,
  };
}
function _fin3Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _fin3Day();
  var out = _fin3Blank(today);
  out.seq = Math.round(_fin3Num(st.seq, 0, 1000000, 0));
  out.engagedDay = Math.min(today, Math.round(_fin3Num(st.engagedDay, 0, 100000, today)));
  out.anchorRatio = (st.anchorRatio == null || !isFinite(+st.anchorRatio)) ? null
    : _fin3Round(_fin3Num(st.anchorRatio, 0, 10, 0), 4);
  var cd = (st.cooldownUntil && typeof st.cooldownUntil === 'object' && !Array.isArray(st.cooldownUntil))
    ? st.cooldownUntil : {};
  out.cooldownUntil = { bond: Math.round(_fin3Num(cd.bond, 0, today + _fin3Params.bondCooldownDays, 0)) };
  var seen = Object.create(null);
  out.bonds = (Array.isArray(st.bonds) ? st.bonds : []).slice(0, 200)
    .map(function (raw) {
      var b = _fin3CleanBond(raw, today);
      if (!b || seen[b.id]) return null;
      seen[b.id] = true;
      return b;
    }).filter(Boolean);
  /* 台账超上限只挤已结清的债单；在存债单还欠着钱，一笔都
   * 不许挤掉，宁可台账暂时超上限也不能让债凭空消失。 */
  while (out.bonds.length > _fin3Params.bondCap) {
    var closedIx = -1;
    for (var bi = 0; bi < out.bonds.length; bi++) {
      if (out.bonds[bi].status === 'closed' || !(out.bonds[bi].balance > 0)) { closedIx = bi; break; }
    }
    if (closedIx < 0) break;
    out.bonds.splice(closedIx, 1);
  }
  /* 序号抬到已有债单编号之上，坏档序号归零也不撞号。 */
  out.bonds.forEach(function (b) {
    var m = String(b.id).match(/^fin3bond-(\d+)$/);
    if (m) out.seq = Math.max(out.seq, Math.round(+m[1]) || 0);
  });
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _fin3Params.logCap).map(function (x) {
      return { day: Math.round(_fin3Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  /* 只保留认得的格子：串档带进来的原型键与陌生字段一律丢掉 */
  Object.keys(st).forEach(function (k) { delete st[k]; });
  Object.keys(out).forEach(function (k) { st[k] = out[k]; });
  return st;
}
function _fin3Peek() {
  if (!_fin3HasState()) return null;
  try { return _fin3Clean(GAME.state.cross.fin331); } catch (e) { return null; }
}
function _fin3Ensure() {
  var st = _fin3State();
  if (!st) return null;
  if (!st.cross || typeof st.cross !== 'object' || Array.isArray(st.cross)) {
    st.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_fin3HasState()) st.cross.fin331 = _fin3Blank(_fin3Day());
  return _fin3Clean(st.cross.fin331);
}
/* 读档后以存档为准：传存档里的 fin331，旧档传 undefined 删掉残留。 */
function fin3Restore(saved) {
  if (arguments.length === 0) return _fin3Peek();
  _fin3Msg = ''; /* 上一局卡上的话不带进这一局 */
  var st = _fin3State();
  if (!st) return null;
  if (!st.cross || typeof st.cross !== 'object' || Array.isArray(st.cross)) {
    st.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    st.cross.fin331 = _fin3Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete st.cross.fin331;
  }
  return _fin3Peek();
}
function _fin3Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _fin3Params.logCap) st.log.length = _fin3Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('财务中心', '公司三表', text, '经营'); } catch (e) {}
}

/* ---------- 真实账只读推导：各行从哪本账来 ---------- */
function _fin3BankDeposits() {
  var bank = _fin3Domain('bank');
  if (!bank || !Array.isArray(bank.deposits)) return null;
  var sum = 0;
  bank.deposits.forEach(function (d) {
    if (d && d.status === 'active') sum += Math.max(0, +d.principal || 0);
  });
  return Math.round(sum);
}
function _fin3Receivables() {
  var parts = [], missing = [], sum = 0, seen = false;
  var plat = _fin3Domain('platforms');
  if (plat && Array.isArray(plat.settlements)) {
    seen = true;
    var p = 0;
    plat.settlements.forEach(function (s) {
      if (s && s.status === '待结') p += Math.max(0, +s.amount || 0);
    });
    parts.push('外卖平台还没结过来的 ' + _fin3Money(p));
    sum += p;
  } else missing.push('外卖平台应收');
  var fr = _fin3Domain('franchise');
  if (fr && Array.isArray(fr.stores)) {
    seen = true;
    var f = 0;
    fr.stores.forEach(function (s) { if (s) f += Math.max(0, +s.arrears || 0); });
    parts.push('加盟店欠着的 ' + _fin3Money(f));
    sum += f;
  } else missing.push('加盟应收');
  missing.push('团餐与团购应收还没单列账');
  return { amount: seen ? Math.round(sum) : null, parts: parts, missing: missing };
}
function _fin3InventoryValue() {
  var st = _fin3State();
  var items = (st && st.inventory && Array.isArray(st.inventory.items)) ? st.inventory.items : null;
  if (!items) return { amount: null, unknown: 0 };
  var prices = _fin3PriceFallback;
  try {
    if (typeof SCMOPS_PRICE !== 'undefined' && SCMOPS_PRICE && typeof SCMOPS_PRICE === 'object') prices = SCMOPS_PRICE;
  } catch (e) {}
  var sum = 0, unknown = 0;
  items.forEach(function (row) {
    if (!Array.isArray(row) || row[0] == null) return;
    var qty = Math.max(0, +row[1] || 0);
    var price = +prices[row[0]];
    if (isFinite(price) && price > 0) sum += qty * price;
    else if (qty > 0) unknown++;
  });
  return { amount: Math.round(sum), unknown: unknown };
}
function _fin3StoreAgeMonths(store, today) {
  if (store && typeof store.openDay === 'number' && isFinite(store.openDay)) {
    return Math.max(0, (today - store.openDay) / 30.44);
  }
  var m = store && store.open ? String(store.open).match(/(\d{4})-(\d{1,2})/) : null;
  if (m) {
    var now = _fin3DateOf(today);
    return Math.max(0, (now.getFullYear() - +m[1]) * 12 + (now.getMonth() + 1 - +m[2]));
  }
  return null;
}
function _fin3FixedAssets(today) {
  var st = _fin3State();
  var stores = (st && st.stores && Array.isArray(st.stores.list)) ? st.stores.list : [];
  /* 门店总数与单店投入都收回界内：天文数会把资产撑到几十
   * 兆、把负债率稀释没了，发债的杠杆门就形同虚设。 */
  var total = (st && st.stores && isFinite(+st.stores.total))
    ? Math.round(_fin3Num(st.stores.total, 0, 100000, stores.length)) : stores.length;
  total = Math.max(total, 0);
  var perStore = _fin3Params.perStoreYuan;
  try {
    if (typeof PER_STORE === 'number' && PER_STORE > 0) {
      perStore = Math.round(_fin3Num(PER_STORE, 1, 2000000, _fin3Params.perStoreYuan));
    }
  } catch (e) {}
  var life = _fin3Params.deprLifeMonths;
  var gross = 0, net = 0, deposit = 0, detailed = 0, assumedAge = 0;
  stores.forEach(function (s) {
    if (!s || /关店|已关闭|停业/.test(String(s.status || ''))) return;
    detailed++;
    gross += perStore;
    var age = _fin3StoreAgeMonths(s, today);
    if (age == null) { age = _fin3Params.aggAgeMonths; assumedAge++; }
    net += Math.round(perStore * Math.max(0, life - age) / life);
    var area = (+s.area > 0 && isFinite(+s.area)) ? Math.min(100000, +s.area) : 200;
    deposit += Math.round(area * _fin3Params.rentPerSqm) * _fin3Params.depositMonths;
  });
  /* 没个体账的门店 = 总数减名册上所有店（含已关店）：关了的
   * 店装修设备已经处置，不许再当没个体账的店估一份净值。 */
  var agg = Math.max(0, total - stores.length);
  if (agg > 0) {
    gross += agg * perStore;
    net += agg * Math.round(perStore * Math.max(0, life - _fin3Params.aggAgeMonths) / life);
  }
  return { gross: Math.round(gross), net: Math.round(net), deposit: Math.round(deposit),
    detailed: detailed, agg: agg, assumedAge: assumedAge, total: total };
}
function _fin3DebtBreakdown(today) {
  var st = _fin3State();
  var bank = _fin3Domain('bank');
  var bankLoans = 0, bankLoansDueYear = 0, overdue = 0, annualInterest = 0, hasBank = !!bank;
  if (bank && Array.isArray(bank.bankLoans)) {
    bank.bankLoans.forEach(function (ln) {
      if (!ln || ['active', 'overdue', 'closed'].indexOf(ln.status) < 0) return;
      var bal = Math.max(0, +ln.balance || 0);
      if (!(bal > 0)) return; /* 写成已结清却还欠着钱的合同照样算负债 */
      bankLoans += bal;
      if (ln.status === 'overdue') overdue += bal;
      if (typeof ln.dueDay === 'number' && ln.dueDay <= today + 365) bankLoansDueYear += bal;
      if (isFinite(+ln.rate)) annualInterest += bal * _fin3Num(ln.rate, 0, 0.5, 0);
    });
  }
  var deepBonds = 0, deepDueYear = 0;
  var deep = (bank && bank.deep && typeof bank.deep === 'object' && !Array.isArray(bank.deep)) ? bank.deep : null;
  if (deep && Array.isArray(deep.bonds)) {
    deep.bonds.forEach(function (b) {
      if (!b || ['active', 'overdue', 'closed'].indexOf(b.status) < 0) return;
      var bal = Math.max(0, +b.balance || 0);
      if (!(bal > 0)) return;
      deepBonds += bal;
      if (b.status === 'overdue') overdue += bal;
      if (typeof b.dueDay === 'number' && b.dueDay <= today + 365) deepDueYear += bal;
      annualInterest += Math.max(0, +b.principal || 0) * _fin3Num(b.couponRate, 0, 0.5, 0);
    });
  }
  var op385 = 0;
  if (st && st.money && Array.isArray(st.money.loans)) {
    st.money.loans.forEach(function (ln) {
      if (!ln || ln.kind !== 'op385' || !(+ln.balance > 0)) return;
      op385 += +ln.balance;
      annualInterest += (+ln.balance) * _fin3Num(ln.rate, 0.001, 0.5, 0.0385);
    });
  }
  var fin3Bonds = 0, fin3DueYear = 0;
  var own = _fin3Peek();
  if (own) own.bonds.forEach(function (b) {
    if (b.status !== 'active' && b.status !== 'overdue') return;
    fin3Bonds += b.balance;
    if (b.status === 'overdue') overdue += b.balance;
    if (b.dueDay <= today + 365) fin3DueYear += b.balance;
    annualInterest += b.principal * b.couponRate;
  });
  var loanTotal = (st && st.money && isFinite(+st.money.loan)) ? Math.round(+st.money.loan) : null;
  var known = Math.round(bankLoans + deepBonds + op385 + fin3Bonds);
  /* 负债按大的那本账算：各笔合同加起来比债务总额还多时，
   * 不许按小了的总额把债藏起来，差额在卡上明说。 */
  var effective = loanTotal == null ? (known > 0 ? known : null) : Math.max(loanTotal, known);
  return {
    loanTotal: loanTotal, known: known, effective: effective,
    bankLoans: Math.round(bankLoans), deepBonds: Math.round(deepBonds),
    op385: Math.round(op385), fin3Bonds: Math.round(fin3Bonds),
    residual: loanTotal == null ? null : loanTotal - known,
    dueWithinYear: Math.round(bankLoansDueYear + deepDueYear + fin3DueYear),
    overdue: Math.round(overdue), annualInterest: Math.round(annualInterest), hasBank: hasBank,
  };
}
function _fin3Payables() {
  var st = _fin3State();
  var orders = (st && st.inventory && Array.isArray(st.inventory.orders)) ? st.inventory.orders : null;
  if (!orders) return null;
  var sum = 0;
  orders.forEach(function (o) {
    if (Array.isArray(o)) {
      if (['已发货', '待付款', '未付'].indexOf(o[4]) >= 0 && isFinite(+o[3])) sum += Math.max(0, +o[3]);
    } else if (o && typeof o === 'object' && ['已发货', '待付款', '未付'].indexOf(o.status) >= 0
      && isFinite(+o.amount)) {
      sum += Math.max(0, +o.amount);
    }
  });
  return Math.round(sum);
}
function _fin3OtherLiabilities() {
  var rows = [], missing = [];
  var cap = _fin3Domain('capital');
  if (cap) {
    if (isFinite(+cap.payablesC) && +cap.payablesC > 0) {
      rows.push({ key: 'dividendPayable', label: '欠其他股东的分红', amount: Math.round(+cap.payablesC / 100), note: '分红时其他股东那份还没付出去' });
    }
    if (isFinite(+cap.taxPayableC) && +cap.taxPayableC > 0) {
      rows.push({ key: 'withholdTax', label: '代扣待缴的税', amount: Math.round(+cap.taxPayableC / 100), note: '分红与薪酬代扣的个税' });
    }
    var cb = (cap.accounts && cap.accounts.corp && isFinite(+cap.accounts.corp.bondLiabC))
      ? Math.round(+cap.accounts.corp.bondLiabC / 100) : 0;
    if (cb > 0) rows.push({ key: 'cbLiab', label: '可转债面值', amount: cb, note: '持有人将来可转成股份，到期没转要按面值兑付' });
  }
  var member = _fin3Domain('member');
  if (member && member.stored && isFinite(+member.stored.balance)) {
    if (+member.stored.balance > 0) {
      rows.push({ key: 'stored', label: '会员储值还没花的钱', amount: Math.round(+member.stored.balance), note: '客人预付的钱，将来要拿菜和服务还' });
    }
  } else missing.push('会员储值');
  var fr = _fin3Domain('franchise');
  if (fr && fr.deposits && typeof fr.deposits === 'object' && !Array.isArray(fr.deposits)) {
    var dep = 0;
    Object.keys(fr.deposits).forEach(function (k) {
      if (!_fin3BadId(k)) dep += Math.max(0, +fr.deposits[k] || 0);
    });
    if (dep > 0) rows.push({ key: 'franchiseDeposit', label: '加盟保证金专户', amount: Math.round(dep), note: '加盟伙伴押在专户里的钱，不是公司收入' });
  }
  var taxDue = null;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.tax && Array.isArray(SIM.tax.pendingReturns)) {
      taxDue = 0;
      SIM.tax.pendingReturns.forEach(function (r) {
        if (r && r.status !== '已申报') taxDue += Math.max(0, +r.taxDue || 0);
      });
      taxDue = Math.round(taxDue);
    }
  } catch (e) { taxDue = null; }
  if (taxDue == null) missing.push('待缴税费');
  else if (taxDue > 0) rows.push({ key: 'taxDue', label: '待缴税费', amount: taxDue, note: '已经算出来、还没申报缴出去的税' });
  return { rows: rows, missing: missing };
}
function _fin3Listed() {
  var cap = _fin3Domain('capital');
  var L = (cap && cap.listed && typeof cap.listed === 'object' && !Array.isArray(cap.listed)) ? cap.listed : null;
  var listed = !!(L && L.listed && L.code && +L.sharesTotal > 0);
  var ipo = (cap && cap.ipo && typeof cap.ipo === 'object' && !Array.isArray(cap.ipo)) ? cap.ipo : null;
  var eq = (cap && cap.equityStruct && typeof cap.equityStruct === 'object') ? cap.equityStruct : null;
  return {
    listed: listed, code: listed ? String(L.code) : '',
    sharesTotal: listed ? Math.round(+L.sharesTotal) : 0,
    ipoStage: ipo && ipo.stage ? String(ipo.stage) : '',
    founderPct: eq && isFinite(+eq.founderPct) ? +eq.founderPct : null,
    regCapital: eq && isFinite(+eq.regCapitalC) ? Math.round(+eq.regCapitalC / 100) : null,
    hasCapital: !!cap,
  };
}
function _fin3Credit() {
  var bank = _fin3Domain('bank');
  var score = (bank && bank.credit && isFinite(+bank.credit.score)) ? +bank.credit.score : null;
  var deep = (bank && bank.deep && typeof bank.deep === 'object') ? bank.deep : null;
  var cov = (deep && deep.covenant && typeof deep.covenant === 'object') ? deep.covenant : null;
  return {
    score: score,
    lprY1: (bank && bank.lpr && isFinite(+bank.lpr.y1)) ? +bank.lpr.y1 : null,
    lprY5: (bank && bank.lpr && isFinite(+bank.lpr.y5)) ? +bank.lpr.y5 : null,
    covenantFrozen: !!(cov && (cov.frozen || cov.status === '违约')),
    covenantStatus: cov && cov.status ? String(cov.status) : '',
  };
}

/* ---------- 资产负债表：只读真实账推导，暂缺明说 ---------- */
function fin3BalanceSheet() {
  var today = _fin3Day();
  var missing = [];
  var cash = _fin3Cash();
  if (cash == null) missing.push('公司现金');
  var deposits = _fin3BankDeposits();
  if (deposits == null) missing.push('银行存款');
  var recv = _fin3Receivables();
  if (recv.amount == null) missing.push('应收账款');
  recv.missing.forEach(function (m) { if (missing.indexOf(m) < 0) missing.push(m); });
  var inv = _fin3InventoryValue();
  if (inv.amount == null) missing.push('存货');
  if (inv.unknown > 0) missing.push('仓里有 ' + inv.unknown + ' 样货没记进价，存货只算了有价的那部分');
  var fixed = _fin3FixedAssets(today);
  var cap = _fin3Domain('capital');
  var corpSec = null;
  if (cap && cap.accounts && cap.accounts.corp && cap.accounts.corp.sec) {
    var sec = cap.accounts.corp.sec;
    corpSec = Math.round(((+sec.availC || 0) + (+sec.frozenC || 0) + (+sec.unsettledC || 0)) / 100);
    var pos = cap.accounts.corp.pos;
    if (pos && typeof pos === 'object' && Object.keys(pos).length) {
      missing.push('公司持有的证券还没按市价算进资产');
    }
  }
  var assetRows = [
    { key: 'cash', label: '公司现金', amount: cash, note: '各门店与总部能直接动用的钱' },
    { key: 'deposits', label: '银行存款', amount: deposits, note: deposits == null ? '还没跟银行建存款账，这行暂缺' : '存在银行还没到期的钱' },
    { key: 'receivables', label: '应收账款', amount: recv.amount,
      note: recv.amount == null ? '外卖与加盟的应收账还没建起来，这行暂缺，不编数'
        : (recv.parts.join('；') || '眼下没有还没收回来的钱') },
    { key: 'inventory', label: '存货', amount: inv.amount,
      note: inv.amount == null ? '中央仓还没建库存账，这行暂缺' : '中央仓里的货按进价算' },
    { key: 'fixedNet', label: '门店装修设备净值', amount: fixed.net,
      note: '共 ' + (fixed.detailed + fixed.agg) + ' 家店，装修设备原值 ' + _fin3Money(fixed.gross)
        + '，这些年摊掉 ' + _fin3Money(fixed.gross - fixed.net)
        + (fixed.agg ? '；其中 ' + fixed.agg + ' 家没个体账，按平均店龄估' : '') },
    { key: 'leaseDeposit', label: '租赁押金', amount: fixed.deposit, note: '按有档案门店的面积与月租估的押金' },
  ];
  if (corpSec != null && corpSec > 0) {
    assetRows.push({ key: 'corpSec', label: '公司证券账户现金', amount: corpSec, note: '公司自己账户里还没买成证券的钱' });
  }
  var groupProp = null;
  try {
    if (typeof property348GroupAssetYuan === 'function') {
      var gp = +property348GroupAssetYuan();
      if (isFinite(gp) && gp >= 0) groupProp = Math.round(gp);
    }
  } catch (e) { groupProp = null; }
  if (groupProp != null && groupProp > 0) {
    assetRows.push({ key: 'groupProperty', label: '集团名下房产估值', amount: groupProp,
      note: '集团名下整栋与商铺按眼下估值算；老板个人名下的房子不算进公司家底，卖掉的也不算' });
  }
  var assets = 0;
  assetRows.forEach(function (r) { if (r.amount != null) assets += r.amount; });

  var debt = _fin3DebtBreakdown(today);
  if (debt.loanTotal == null) missing.push('借款总额');
  var payables = _fin3Payables();
  if (payables == null) missing.push('应付货款');
  var other = _fin3OtherLiabilities();
  other.missing.forEach(function (m) { if (missing.indexOf(m) < 0) missing.push(m); });
  var debtNote = '银行贷款 ' + _fin3Money(debt.bankLoans)
    + ' · 公司债券 ' + _fin3Money(debt.deepBonds + debt.fin3Bonds)
    + ' · 经营贷 ' + _fin3Money(debt.op385)
    + (debt.residual != null && debt.residual > 0
      ? ' · 早年借款及其他 ' + _fin3Money(debt.residual)
      : debt.residual != null && debt.residual < 0
        ? ' · 各笔合同加起来比债务总额还多 ' + _fin3Money(-debt.residual)
          + '，账上有出入，负债先按合同合计 ' + _fin3Money(debt.known) + ' 算，不按小了的总额算'
        : '');
  var liabRows = [
    { key: 'debt', label: '借款与债券', amount: debt.effective, note: debtNote },
    { key: 'payables', label: '应付货款', amount: payables,
      note: payables == null ? '采购单账还没建起来，这行暂缺' : '货已发来、钱还没付出去的采购单' },
  ].concat(other.rows);
  var liabilities = 0;
  liabRows.forEach(function (r) { if (r.amount != null) liabilities += r.amount; });

  var listed = _fin3Listed();
  var equity = assets - liabilities;
  var equityRows = [];
  if (listed.regCapital != null) {
    equityRows.push({ key: 'regCapital', label: '股东投入', amount: listed.regCapital, note: '登记在册的股东出资' });
    equityRows.push({ key: 'retained', label: '这些年留下的家底', amount: equity - listed.regCapital,
      note: equity - listed.regCapital < 0 ? '历年亏空已经吃掉一部分股东投入' : '赚下没分掉、留在公司里的钱' });
  } else {
    equityRows.push({ key: 'equity', label: '股东权益', amount: equity, note: '股东出资还没登记拆分，整笔按资产减负债倒算' });
    missing.push('股东出资拆分');
  }
  var currentAssets = (cash || 0) + (deposits || 0) + (recv.amount || 0) + (inv.amount || 0);
  var otherCurrent = 0;
  other.rows.forEach(function (r) { if (r.key !== 'cbLiab') otherCurrent += r.amount || 0; });
  var currentLiabilities = (payables || 0) + otherCurrent + debt.dueWithinYear;
  return {
    today: today, dateTxt: _fin3Date(today),
    assetRows: assetRows, liabRows: liabRows, equityRows: equityRows,
    assets: Math.round(assets), liabilities: Math.round(liabilities), equity: Math.round(equity),
    currentAssets: Math.round(currentAssets), currentLiabilities: Math.round(currentLiabilities),
    debt: debt, fixed: fixed, missing: missing,
    check: {
      balanced: Math.round(assets) === Math.round(liabilities + equity),
      diff: Math.round(assets - liabilities - equity),
      note: missing.length
        ? '两边配平：股东权益是资产减负债倒算的。还有 ' + missing.join('、')
          + ' 没算进来，差额藏在倒算的权益里，账建起来后这行会自己变准。'
        : '两边配平：股东权益是资产减负债倒算的，各行都有账可查。',
    },
  };
}

/* ---------- 利润表：只读当月损益那一本账 ---------- */
function fin3Profit() {
  var today = _fin3Day();
  var ym = _fin3YmOf(today);
  var pl = null;
  try {
    if (typeof finMonthPL === 'function') pl = finMonthPL(+ym.slice(0, 4), ym);
  } catch (e) { pl = null; }
  if (!pl || typeof pl !== 'object' || !isFinite(+pl.revC) || !isFinite(+pl.netC)) {
    return { available: false, ym: ym, ymLabel: _fin3YmLabel(ym),
      msg: _fin3YmLabel(ym) + '的利润表暂缺：当月损益账还没算出来，这里不另算一遍、不编数，等月账出来再看。' };
  }
  var rows = (Array.isArray(pl.rows) ? pl.rows : []).map(function (r) {
    return { key: String(r.key || ''), label: String(r.label || ''), amount: Math.round((+r.amtC || 0) / 100) };
  });
  return {
    available: true, ym: pl.ym || ym, ymLabel: _fin3YmLabel(pl.ym || ym),
    partial: !!pl.partial, days: Math.round(+pl.days || 0),
    revenue: Math.round(+pl.revC / 100),
    rows: rows,
    cost: pl.costC == null ? null : Math.round(+pl.costC / 100),
    net: Math.round(+pl.netC / 100),
    rate: isFinite(+pl.rate) ? +pl.rate : null,
    msg: pl.partial
      ? '这个月只有营收与净利润的汇总，成本还没拆开，先看汇总数。'
      : '营收减去各项成本就是净利润，逐项对得上。',
  };
}

/* ---------- 现金流量表：只汇总已经落下的流水 ---------- */
var _fin3AcctKind = {
  rev_store: 'operating', rev_dlv: 'operating', food: 'operating', labor: 'operating',
  rent: 'operating', util: 'operating', tax: 'operating', refund: 'operating',
  interest: 'operating', misc: 'operating', capex: 'investing',
  loan_in: 'financing', loan_out: 'financing',
};
var _fin3AcctLabel = {
  rev_store: '门店卖货收钱', rev_dlv: '配送收钱', food: '买食材付钱', labor: '发工资付钱',
  rent: '交房租付钱', util: '水电燃气付钱', tax: '缴税付钱', refund: '退款付钱',
  interest: '付利息', misc: '其他进出', capex: '置办家当与房产买卖',
  loan_in: '借钱进来', loan_out: '还钱出去',
};
function _fin3AcctNet(v) {
  if (typeof v === 'number') return v;
  if (v && typeof v === 'object') return (+v.inC || 0) - (+v.outC || 0);
  return 0;
}
function fin3CashFlow() {
  var today = _fin3Day();
  var ym = _fin3YmOf(today);
  var st = _fin3State();
  var byAcct = Object.create(null), days = 0; /* 科目名可能是 toString 这类词，不许被原型骗 */
  var jd = (st && st.money && st.money.journalDaily
    && typeof st.money.journalDaily === 'object' && !Array.isArray(st.money.journalDaily))
    ? st.money.journalDaily : null;
  if (jd) {
    Object.keys(jd).forEach(function (dk) {
      var d = Math.round(+dk);
      if (!isFinite(d) || _fin3YmOf(d) !== ym) return;
      var rec = jd[dk];
      if (!rec || typeof rec !== 'object') return;
      days++;
      var ba = (rec.byAcct && typeof rec.byAcct === 'object') ? rec.byAcct : {};
      Object.keys(ba).forEach(function (a) {
        if (_fin3BadId(a) || a === 'opening') return;
        byAcct[a] = (byAcct[a] || 0) + _fin3AcctNet(ba[a]);
      });
    });
  }
  if (!days && st && st.money && Array.isArray(st.money.journal)) {
    var seenDay = {};
    st.money.journal.forEach(function (e) {
      if (!e || typeof e.day !== 'number' || _fin3YmOf(e.day) !== ym) return;
      if (_fin3BadId(e.acct) || e.acct === 'opening') return;
      seenDay[e.day] = true;
      byAcct[e.acct] = (byAcct[e.acct] || 0) + (+e.amountC || 0);
    });
    days = Object.keys(seenDay).length;
  }
  var accts = Object.keys(byAcct).filter(function (a) { return byAcct[a] !== 0; });
  if (!days || !accts.length) {
    return { available: false, ym: ym, ymLabel: _fin3YmLabel(ym), days: 0,
      msg: _fin3YmLabel(ym) + '的现金流量表暂缺：资金流水还没落下几笔，没有流水就不编表，等店里真金白银进出几日再看。' };
  }
  var sections = {
    operating: { key: 'operating', label: '经营活动', rows: [], net: 0 },
    investing: { key: 'investing', label: '投资活动', rows: [], net: 0 },
    financing: { key: 'financing', label: '筹资活动', rows: [], net: 0 },
  };
  accts.sort().forEach(function (a) {
    var kind = Object.prototype.hasOwnProperty.call(_fin3AcctKind, a)
      ? _fin3AcctKind[a] : 'operating';
    var label = Object.prototype.hasOwnProperty.call(_fin3AcctLabel, a)
      ? _fin3AcctLabel[a] : '其他进出';
    var amount = Math.round(byAcct[a] / 100);
    sections[kind].rows.push({ acct: a, label: label, amount: amount });
    sections[kind].net += amount;
  });
  var net = sections.operating.net + sections.investing.net + sections.financing.net;
  return {
    available: true, ym: ym, ymLabel: _fin3YmLabel(ym), days: days,
    sections: [sections.operating, sections.investing, sections.financing],
    net: net,
    msg: '只汇总这个月已经落下的 ' + days + ' 天流水：经营净进出 ' + _fin3Money(sections.operating.net)
      + '，投资 ' + _fin3Money(sections.investing.net) + '，筹资 ' + _fin3Money(sections.financing.net)
      + '，合起来现金净变 ' + _fin3Money(net) + '。其他进出里混着承销费一类零碎账目。',
  };
}

/* ---------- 财务健康度与借钱预览 ---------- */
/* 打折线以第一次日界落锚时的负债率为准（不低于五成五）：
 * 开局/旧档接上时恒 1 不跳账，之后负债率比落锚时再涨三成
 * 打满九折；没落锚前恒 1。 */
function _fin3FreeRatio() {
  var own = _fin3Peek();
  var anchor = own && own.anchorRatio != null ? own.anchorRatio : null;
  return anchor == null ? _fin3Params.factorFreeRatio
    : Math.max(_fin3Params.factorFreeRatio, anchor);
}
/* 打折线的人话：没落锚或落锚在五成五以内就是五成五，
 * 落锚更高时明说那条线，不许拿五成五糊弄老板。 */
function _fin3FreeLabel() {
  var free = _fin3FreeRatio();
  return free <= _fin3Params.factorFreeRatio ? '五成五' : _fin3Pct(free, 0);
}
function _fin3FactorOfRatio(ratio) {
  if (ratio == null || !isFinite(+ratio)) return 1;
  var r = +ratio;
  var free = _fin3FreeRatio();
  var floorRatio = free + (_fin3Params.factorFloorRatio - _fin3Params.factorFreeRatio);
  if (r <= free) return 1;
  if (r >= floorRatio) return _fin3Params.factorFloor;
  var t = (r - free) / (floorRatio - free);
  return _fin3Round(1 - t * (1 - _fin3Params.factorFloor), 4);
}
function fin3Health() {
  var bs = fin3BalanceSheet();
  var debtRatio = bs.assets > 0 ? _fin3Round(bs.liabilities / bs.assets, 4) : null;
  var currentRatio = bs.currentLiabilities > 0
    ? _fin3Round(bs.currentAssets / bs.currentLiabilities, 2) : null;
  var pl = fin3Profit();
  var annualInterest = bs.debt.annualInterest;
  var coverage = null;
  if (pl.available && annualInterest > 0) {
    coverage = _fin3Round((pl.net * 12 + annualInterest) / annualInterest, 2);
  }
  var _own = _fin3Peek();
  var anchored = !!(_own && _own.anchorRatio != null);
  var factor = anchored ? _fin3FactorOfRatio(debtRatio) : 1;
  var freeRatio = _fin3FreeRatio();
  var verdict;
  if (debtRatio == null) verdict = '家底账还没建齐，健康度暂缺，先把三表看全再谈借钱。';
  else if (debtRatio <= 0.4) verdict = '家底厚实：欠的钱不到家底四成，借钱的余地大。';
  else if (factor < 1 && debtRatio > 0.7) verdict = '杠杆危险：欠的钱占了家底七成以上，又越过了' + _fin3FreeLabel() + '这条线，新授信打折明显，先还债、补家底再谈扩张。';
  else if (factor < 1) verdict = '杠杆偏高：欠的钱越过' + _fin3FreeLabel() + '，银行给新授信开始打折，再借要掂量。';
  else if (debtRatio <= _fin3Params.factorFreeRatio) verdict = '家底稳当：欠的钱在五成五以内，银行给新授信不打折。';
  else if (!anchored) verdict = '欠的钱占家底 ' + _fin3Pct(debtRatio) + '，这本账刚接上、水位还没落定，银行给新授信暂不因咱们的负债率打折。';
  else verdict = '欠的钱占家底 ' + _fin3Pct(debtRatio) + '，还没越过接账时 ' + _fin3FreeLabel() + ' 的水位，银行给新授信暂不因咱们的负债率打折；再借就逼近这条线了。';
  return {
    debtRatio: debtRatio, freeRatio: freeRatio, anchored: anchored,
    currentRatio: currentRatio, interestCoverage: coverage,
    annualInterest: annualInterest,
    currentAssets: bs.currentAssets, currentLiabilities: bs.currentLiabilities,
    assets: bs.assets, liabilities: bs.liabilities, equity: bs.equity,
    creditFactor: factor, verdict: verdict,
    coverageNote: coverage == null
      ? (annualInterest > 0 ? '当月利润暂缺，利息覆盖算不出来，不编数。' : '眼下没有要付利息的借款，利息覆盖无从算起。')
      : '按本月净利润折成年、加回利息，再除以一年要付的利息。',
    currentNote: (currentRatio == null
      ? '一年内要付的钱还没记下几笔，流动比算不出来，不编数。'
      : '手头能变现的钱除以一年内要付的钱，越过一倍才算宽裕。')
      + (bs.debt.residual > 0 ? '早年借款没记到期日，没算进一年内要付的钱。' : ''),
  };
}
/* 新授信额度因咱们自己负债率打的折：五成五以内不打折，
 * 八成五以上打满九折，中间线性。开局家底在五成五以内恒为 1；
 * 账没建齐时也恒为 1，不跳账。 */
function fin3CreditFactor() {
  try {
    var own = _fin3Peek();
    if (!own || own.anchorRatio == null) return 1;
    var bs = fin3BalanceSheet();
    if (!(bs.assets > 0)) return 1;
    return _fin3FactorOfRatio(bs.liabilities / bs.assets);
  } catch (e) { return 1; }
}
/* 借钱（或引股东钱）之前先看：这笔进来之后负债率与新授信
 * 打折变成多少。纯看不落键、不动钱。 */
function fin3PreviewBorrow(amount, opts) {
  opts = _fin3Opts(opts);
  var amt = Math.round(+amount || 0);
  var bs = fin3BalanceSheet();
  var kind = opts.kind === 'equity' ? 'equity' : 'debt';
  if (!(amt > 0) || amt > 1e11) {
    return { ok: false, reason: 'amount', msg: '预览的金额得是正数，先把数目说准。' };
  }
  if (!(bs.assets > 0)) {
    return { ok: false, reason: 'state', msg: '家底账还没建齐，预览算不准，先把三表看全。' };
  }
  var before = bs.liabilities / bs.assets;
  var after = kind === 'equity'
    ? bs.liabilities / (bs.assets + amt)
    : (bs.liabilities + amt) / (bs.assets + amt);
  var rate = isFinite(+opts.rate) ? _fin3Num(opts.rate, 0, 0.5, 0) : null;
  return {
    ok: true, kind: kind, amount: amt,
    assetsBefore: bs.assets, liabilitiesBefore: bs.liabilities,
    assetsAfter: bs.assets + amt,
    liabilitiesAfter: kind === 'equity' ? bs.liabilities : bs.liabilities + amt,
    ratioBefore: _fin3Round(before, 4), ratioAfter: _fin3Round(after, 4),
    factorBefore: _fin3FactorOfRatio(before), factorAfter: _fin3FactorOfRatio(after),
    annualInterestAdd: rate == null ? null : Math.round(amt * rate),
    msg: (kind === 'equity' ? '引股东钱 ' : '借 ') + _fin3Money(amt)
      + ' 之后，资产负债率从 ' + _fin3Pct(before) + ' 变成 ' + _fin3Pct(after)
      + (after > _fin3FreeRatio() && before <= _fin3FreeRatio()
        ? '，越过' + _fin3FreeLabel() + '，银行给新授信开始打折。'
        : after <= _fin3FreeRatio()
          ? '，还在' + _fin3FreeLabel() + '以内，新授信不打折。'
          : '，新授信打折会更明显。'),
  };
}

/* ---------- 融资菜单：七条路摆一张卡 ---------- */
function _fin3BondCouponEstimate(ratio) {
  var credit = _fin3Credit();
  var base = credit.lprY5 != null ? credit.lprY5 : 0.031;
  var spread = ratio == null ? 0.010 : ratio < 0.4 ? 0.006 : ratio < 0.6 ? 0.010 : 0.016;
  return _fin3Round(base + spread, 4);
}
function _fin3BondBlockReason(bs, health) {
  var today = _fin3Day();
  var own = _fin3Peek();
  if (!(bs.assets > 0)) return '家底账还没建齐，资产一分都算不出来，这时候发债没人敢接，先把三表看全。';
  if (own && own.cooldownUntil.bond > today) {
    return '刚发过一期公司债，' + _fin3Date(own.cooldownUntil.bond) + ' 之后再发，免得债摞债。';
  }
  if (bs.debt.overdue > 0) return '公司还有逾期没还的借款 ' + _fin3Money(bs.debt.overdue) + '，先处理干净再发债。';
  var credit = _fin3Credit();
  if (credit.covenantFrozen) return '公司触碰了与银行的借款约定，新借款已被冻结，先把约定事项处理好。';
  if (credit.score != null && credit.score < _fin3Params.creditScoreGate) {
    return '眼下信用分只有 ' + Math.round(credit.score) + '，债券卖不出去，先把信用养回来。';
  }
  if (health.debtRatio != null && health.debtRatio >= _fin3Params.bondRatioGate) {
    return '资产负债率已到 ' + _fin3Pct(health.debtRatio) + '，承销商不接新债，先把负债降下来。';
  }
  return '';
}
function fin3FinancingMenu() {
  var bs = fin3BalanceSheet();
  var health = fin3Health();
  var listed = _fin3Listed();
  var credit = _fin3Credit();
  var bondBlock = _fin3BondBlockReason(bs, health);
  var coupon = _fin3BondCouponEstimate(health.debtRatio);
  var preview = fin3PreviewBorrow(_fin3Params.bondMin, { rate: coupon });
  var menu = [
    {
      key: 'bankLoan', name: '银行贷款',
      available: !credit.covenantFrozen,
      reason: credit.covenantFrozen
        ? '触碰了与银行的借款约定，新借款已被冻结，先处理约定事项。'
        : (bs.debt.overdue > 0 ? '还有逾期借款，银行多半先让还清逾期再谈新贷。' : '眼下可以向合作银行申请。'),
      cost: credit.lprY1 != null
        ? '利率在市场报价 ' + _fin3Pct(credit.lprY1, 2) + ' 上下浮动，看信用与担保，签约时定死。'
        : '利率以银行签约报价为准，看信用与担保。',
      condition: '看经营流水、信用分与担保；负债率越过' + _fin3FreeLabel() + '，新授信开始打折。',
      risk: '到期要还本付息；逾期伤信用，触碰借款约定会被冻结新借款。',
      guide: '去财务中心的银行页申请，额度与报价在那边看。',
      action: null,
    },
    {
      key: 'privateEquity', name: '股权融资（未上市）',
      available: !listed.listed,
      reason: listed.listed ? '公司已经上市，增发股份走定向增发或配股，不再私下引股东。'
        : '眼下还没上市，可以谈投资人增资入股。',
      cost: '不付利息，代价是分股份：'
        + (listed.founderPct != null ? '你眼下占 ' + listed.founderPct + '%，引钱进来占比会被摊薄。' : '创始人占比会被摊薄。'),
      condition: '投资人看营收、利润与门店家底，谈估值与占股，钱进公司账户。',
      risk: '股份分出去收不回来；估值谈低了等于贱卖家底，还要让投资人进董事会。',
      guide: '去资本市场的股权页看股东结构，再与投资人谈增资。',
      action: null,
    },
    {
      key: 'ipo', name: '上市筹备（IPO）',
      available: !listed.listed,
      reason: listed.listed ? '公司已经在 ' + listed.code + ' 挂牌上市，不必再筹备。'
        : (listed.ipoStage ? '上市筹备正在走，走到「' + listed.ipoStage + '」这一步。' : '眼下还没启动上市筹备。'),
      cost: '保荐、审计、律师等筹备费要先花出去，上市后还要年年披露、接受监管。',
      condition: '利润、营收、治理都要过线，筹备以年计，募资到账前一分钱不进公司。',
      risk: '筹备可能被否、被拖；上市后股价涨跌不等于公司现金，减持解禁都有规矩。',
      guide: '去资本市场的上市筹备页启动与推进。',
      action: null,
    },
    {
      key: 'placement', name: '定向增发',
      available: listed.listed,
      reason: listed.listed ? '公司已上市，可以向机构与战略投资者定向增发。'
        : '还没上市，没有股票可增发，先走上市筹备或未上市股权融资。',
      cost: '承销保荐费按募资规模扣，新增股份摊薄老股东占比。',
      condition: '董事会审议、披露预案、拿到批文后才能发行缴款，认购股份有锁定期。',
      risk: '股价低迷时发行价难看；募资用途要按披露走，不能乱花。',
      guide: '去上市公司的定向增发页填方案、看预览。',
      action: null,
    },
    {
      key: 'rights', name: '配股',
      available: false,
      reason: listed.listed
        ? '公司虽已上市，眼下还没有配股通道，先走定向增发引钱。'
        : '还没上市，没有股票可配，先走上市筹备。',
      cost: '承销费照付，老股东按持股比例出钱认购，不认的占比被摊薄。',
      condition: '要全体老股东出钱，行情差时认购不足，发行可能失败。',
      risk: '等于向老股东伸手要钱，创始人自己也要掏腰包跟投。',
      guide: '眼下无入口；上市后先用定向增发。',
      action: null,
    },
    {
      key: 'corpBond', name: '公司债',
      available: !bondBlock,
      reason: bondBlock || '眼下可以发，点下面按钮亲手办一期。',
      cost: '票面利率估算约 ' + _fin3Pct(coupon, 2) + '（发行时以承销报价定死），承销费按规模 '
        + _fin3Pct(_fin3Params.bondFeeRate, 1) + ' 真扣，每年付息一次。',
      condition: '一期至少 ' + _fin3Money(_fin3Params.bondMin) + '、二到五年期；没逾期、信用够、负债率没到七成五才发得出去。',
      risk: '到期要整笔还本，付息日现金不够就逾期伤信用；发完半年内不能再发。'
        + (preview.ok ? '发最低一期后负债率 ' + _fin3Pct(preview.ratioBefore) + ' → ' + _fin3Pct(preview.ratioAfter) + '。' : ''),
      guide: '就在这张卡上办，钱真进公司现金、债真记进债务总额。',
      action: 'bond',
    },
    {
      key: 'convertible', name: '可转债',
      available: listed.listed,
      reason: listed.listed ? '公司已上市，可以发行可转债募资。'
        : '还没上市，不能发行可转债，先走上市筹备。',
      cost: '票面利率比普通公司债低，承销保荐费照扣；将来转股会摊薄老股东。',
      condition: '董事会预案、披露、批文齐了才能发行，转股价不低于发行前均价。',
      risk: '股价涨不上去没人转股，到期要按面值整笔兑付；转股太多创始人占比被摊薄。',
      guide: '去上市公司的可转债页填方案、看预览。',
      action: null,
    },
  ];
  return { today: bs.today, dateTxt: bs.dateTxt, listed: listed.listed,
    debtRatio: health.debtRatio, menu: menu };
}

/* ---------- 亲手真单：发行公司债 ---------- */
function _fin3Gate(amount, opts) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', amount, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', msg: '老板那边还没核对清楚，发债先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide, blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。发债 ' + _fin3Money(amount) + ' 没确认之前一分钱不动。',
  };
}
function _fin3GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _fin3GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
/* 现金进出一处：优先资金总账落科目，账本没拼入时走现金出入口。 */
function _fin3PostCash(deltaYuan, acct, memo) {
  var delta = Math.round(deltaYuan);
  if (!delta) return true;
  try {
    if (typeof LEDGER !== 'undefined' && LEDGER && typeof LEDGER.post === 'function') {
      var entry = LEDGER.post({ acct: acct, amountC: delta * 100,
        bizRef: { type: 'fin331', id: '' }, memo: memo });
      if (entry && !entry.rejected) return true;
      if (entry && entry.rejected) return false;
    }
  } catch (e) {}
  try {
    if (GAME.mut && GAME.mut.money) {
      if (delta > 0) return !!GAME.mut.money.earn(delta, memo, { acct: acct, bizRef: { type: 'fin331' }, memo: memo });
      return !!GAME.mut.money.spend(-delta, memo, { acct: acct, bizRef: { type: 'fin331' }, memo: memo });
    }
  } catch (e) { return false; }
  var st = _fin3State();
  if (!st || !st.money) return false;
  if (delta < 0 && (+st.money.cash || 0) < -delta) return false;
  st.money.cash = Math.round(+st.money.cash || 0) + delta;
  return true;
}
function fin3IssueBond(opts) {
  opts = _fin3Opts(opts);
  var today = _fin3Day();
  var years = Math.round(+opts.years || 3);
  var amount = Math.floor((+opts.amount || 0) / 10000) * 10000;
  if (years < _fin3Params.bondMinYears || years > _fin3Params.bondMaxYears) {
    return { ok: false, reason: 'years', msg: '公司债期限只能选二到五年，定准了再发，钱一分没动。' };
  }
  if (amount < _fin3Params.bondMin || amount > _fin3Params.bondMax) {
    return { ok: false, reason: 'amount',
      msg: '一期公司债得在 ' + _fin3Money(_fin3Params.bondMin) + ' 到 ' + _fin3Money(_fin3Params.bondMax)
        + ' 之间，规模太小没人承销，钱一分没动。' };
  }
  var st0 = _fin3State();
  if (!st0 || !st0.money) return { ok: false, reason: 'state', msg: '公司现金账还没建起来，眼下发不了债。' };
  var bs = fin3BalanceSheet();
  var health = fin3Health();
  var block = _fin3BondBlockReason(bs, health);
  if (block) return { ok: false, reason: 'blocked', msg: block + '钱一分没动。' };
  var preview = fin3PreviewBorrow(amount);
  /* 预览算不准不是放行：家底账没建齐、负债率算不出来时
   * 直接拒绝，不许零资产发几千万。 */
  if (!preview.ok) {
    return { ok: false, reason: 'state',
      msg: '家底账还没建齐，借完之后负债率算不准，这期债先不发，钱一分没动。' };
  }
  if (preview.ratioAfter > 0.85) {
    return { ok: false, reason: 'leverage',
      msg: '发完这期资产负债率会到 ' + _fin3Pct(preview.ratioAfter) + '，家底撑不住这么多债，少发一点或先补家底，钱一分没动。' };
  }
  /* 本卡债单台账摞满且没有已结清的可挤时，先拒绝再发：
   * 不许为了记新债把还欠着钱的旧债单挤掉。走银行通道的
   * 债不记本卡台账，不受这一条拦。 */
  if (typeof bankBondIssue !== 'function') {
    var own0 = _fin3Peek();
    if (own0 && own0.bonds.length >= _fin3Params.bondCap
      && !own0.bonds.some(function (b) { return b.status === 'closed' || !(b.balance > 0); })) {
      return { ok: false, reason: 'cap',
        msg: '手头在存的公司债已经摞满 ' + _fin3Params.bondCap + ' 期，先结清一期再发新的，钱一分没动。' };
    }
  }
  var gated = _fin3Gate(amount, opts);
  if (gated) return gated;

  /* 银行已有发债通道就走银行的：付息、到期、逾期都归银行账管，
   * 本卡只记冷却与一笔日志，同一笔债不在两处记。 */
  if (typeof bankBondIssue === 'function') {
    var res = null;
    try { res = bankBondIssue({ amount: amount, years: years }); } catch (e) { res = null; }
    if (!res || !res.ok) {
      _fin3GateRollback(opts);
      return { ok: false, reason: 'bank', msg: ((res && res.reason) || '承销商没接这期债') + '，钱一分没动。' };
    }
    _fin3GateCommit(opts);
    var stB = _fin3Ensure();
    stB.cooldownUntil.bond = today + _fin3Params.bondCooldownDays;
    var rateB = res.quote && isFinite(+res.quote.couponRate) ? +res.quote.couponRate : null;
    var textB = '发行 ' + years + ' 年期公司债 ' + _fin3Money(amount)
      + (rateB != null ? '，票面利率 ' + _fin3Pct(rateB, 2) : '')
      + '，承销费 ' + _fin3Money(res.fee || 0) + ' 已扣，净进公司现金 '
      + _fin3Money(res.netCash != null ? res.netCash : amount - (res.fee || 0))
      + '，每年付息一次、' + _fin3Date(today + years * 365) + ' 到期还本。'
      + (preview.ok ? '发完资产负债率 ' + _fin3Pct(preview.ratioAfter) + '。' : '');
    _fin3Log(stB, today, textB);
    return { ok: true, via: 'bank', amount: amount, years: years, fee: res.fee || 0,
      netCash: res.netCash != null ? res.netCash : amount - (res.fee || 0),
      couponRate: rateB, preview: preview, msg: '✔ ' + textB };
  }

  /* 银行通道没拼入时记在本卡自己的债单上：借钱进来、承销费
   * 出去、债记进债务总额，日界负责付息与到期兑付。 */
  var coupon = _fin3BondCouponEstimate(health.debtRatio);
  var fee = Math.round(amount * _fin3Params.bondFeeRate);
  var got = 0;
  try { got = GAME.mut.money.borrow(amount); } catch (e) { got = 0; }
  if (got !== amount) {
    _fin3GateRollback(opts);
    return { ok: false, reason: 'cash', msg: '发债的钱没能进公司账户，整笔停下，钱一分没动。' };
  }
  if (!_fin3PostCash(-fee, 'misc', '公司债承销费')) {
    try { GAME.mut.money.repay(amount); } catch (e) {}
    _fin3GateRollback(opts);
    return { ok: false, reason: 'cash', msg: '承销费没付出去，这期债整笔退回，钱一分没动。' };
  }
  _fin3GateCommit(opts);
  var st = _fin3Ensure();
  st.seq++;
  var bond = {
    id: 'fin3bond-' + st.seq, source: 'fin3', principal: amount, balance: amount,
    couponRate: coupon, issueDay: today, years: years, dueDay: today + years * 365,
    nextCouponDay: today + 365, maturityOwed: 0, fee: fee, couponPaid: 0, status: 'active',
  };
  st.bonds.push(bond);
  while (st.bonds.length > _fin3Params.bondCap) {
    var closedIx = -1;
    for (var bi = 0; bi < st.bonds.length; bi++) {
      if (st.bonds[bi].status === 'closed' || !(st.bonds[bi].balance > 0)) { closedIx = bi; break; }
    }
    if (closedIx < 0) break;
    st.bonds.splice(closedIx, 1);
  }
  st.cooldownUntil.bond = today + _fin3Params.bondCooldownDays;
  var text = '发行 ' + years + ' 年期公司债 ' + _fin3Money(amount)
    + '，票面利率 ' + _fin3Pct(coupon, 2) + '，承销费 ' + _fin3Money(fee)
    + ' 已扣，净进公司现金 ' + _fin3Money(amount - fee)
    + '，每年付息 ' + _fin3Money(Math.round(amount * coupon))
    + '，' + _fin3Date(bond.dueDay) + ' 到期还本。'
    + (preview.ok ? '发完资产负债率 ' + _fin3Pct(preview.ratioAfter) + '。' : '');
  _fin3Log(st, today, text);
  return { ok: true, via: 'fin3', bond: bond, amount: amount, years: years, fee: fee,
    netCash: amount - fee, couponRate: coupon, preview: preview, msg: '✔ ' + text };
}
function fin3Act(action, opts) {
  if (action === 'bond') return fin3IssueBond(opts);
  return { ok: false, reason: 'none', msg: '没有这一手，先看融资菜单再定。' };
}

/* ---------- 日界：本卡自记公司债付息与到期兑付 ---------- */
/* 逐笔把到期的付息与兑付按日子顺序补齐：快进跳很多天与逐日
 * 走结果一致，重复调不重复付。现金不够付息就把利息滚进债里
 * 并记逾期，到期还不上同样记逾期、之后每年按票面一倍半计
 * 罚息滚进余额，直到现金够了整笔兑付。 */
function fin3Tick(day) {
  var st = _fin3Ensure();
  if (!st) return { paid: 0, settled: 0, changed: false };
  if (st.anchorRatio == null) {
    try { var _bs0 = fin3BalanceSheet(); if (_bs0.assets > 0) st.anchorRatio = _fin3Round(_bs0.liabilities / _bs0.assets, 4); } catch (e) {}
  }
  var today = (day == null) ? _fin3Day() : Math.round(_fin3Num(day, 1, 100000, _fin3Day()));
  var paid = 0, settled = 0, guard = 0;
  var changed = false;
  /* 守卫按债单笔数与跨过的年数放宽：一次快进跳几十年，
   * 每笔债每年一件事，都得在这一趟补齐，与逐日走一致；
   * 每处理一件事日子必往前推，不会转圈。 */
  var guardLimit = st.bonds.length * (Math.ceil(today / 365) + 5) + 10;
  while (guard++ < guardLimit) {
    var next = null;
    st.bonds.forEach(function (b) {
      if (b.status === 'closed' || !(b.balance > 0)) return;
      var when = b.maturityOwed ? b.nextCouponDay : Math.min(b.nextCouponDay, b.dueDay);
      if (when <= today && (!next || when < next.when)) next = { bond: b, when: when };
    });
    if (!next) break;
    var b = next.bond;
    var cash = _fin3Cash() || 0;
    if (!b.maturityOwed && b.nextCouponDay < b.dueDay) {
      var coupon = Math.round(b.principal * b.couponRate);
      if (cash >= coupon && _fin3PostCash(-coupon, 'interest', '公司债付息')) {
        b.couponPaid += coupon; paid += coupon;
        _fin3Log(st, b.nextCouponDay, '公司债付息 ' + _fin3Money(coupon)
          + '，下一次付息在 ' + _fin3Date(b.nextCouponDay + 365) + '。');
      } else {
        b.balance += coupon;
        try { GAME.state.money.loan = Math.round(+GAME.state.money.loan || 0) + coupon; } catch (e) {}
        b.status = 'overdue';
        _fin3Log(st, b.nextCouponDay, '公司债利息 ' + _fin3Money(coupon)
          + ' 现金不够付，先滚进债里记逾期，现金宽裕了优先补上。');
      }
      b.nextCouponDay += 365;
      changed = true;
    } else if (!b.maturityOwed) {
      var finalCoupon = Math.round(b.principal * b.couponRate);
      var totalDue = b.balance + finalCoupon;
      /* 利息与还本分开记：利息付出去之后还本没付成，已付的
       * 利息不许再滚回余额让老板付第二遍，余额只剩本金。 */
      var interestPaid = cash >= totalDue
        && _fin3PostCash(-finalCoupon, 'interest', '公司债最后一期利息');
      if (interestPaid && _fin3PostCash(-b.balance, 'loan_out', '公司债到期还本')) {
        try { GAME.state.money.loan = Math.max(0, Math.round(+GAME.state.money.loan || 0) - b.balance); } catch (e) {}
        b.couponPaid += finalCoupon; paid += totalDue;
        b.balance = 0; b.status = 'closed'; settled++;
        _fin3Log(st, b.dueDay, '公司债到期兑付：还本 ' + _fin3Money(b.principal)
          + ' 加最后一期利息 ' + _fin3Money(finalCoupon) + '，这期债结清了。');
      } else if (interestPaid) {
        b.couponPaid += finalCoupon; paid += finalCoupon;
        b.maturityOwed = 1; b.status = 'overdue';
        b.nextCouponDay = b.dueDay + 365;
        _fin3Log(st, b.dueDay, '公司债到期最后一期利息 ' + _fin3Money(finalCoupon)
          + ' 已付，本金 ' + _fin3Money(b.balance) + ' 没能付出去，整笔本金记逾期，之后每年加罚息，先筹钱兑付。');
      } else {
        b.balance += finalCoupon;
        try { GAME.state.money.loan = Math.round(+GAME.state.money.loan || 0) + finalCoupon; } catch (e) {}
        b.maturityOwed = 1; b.status = 'overdue';
        b.nextCouponDay = b.dueDay + 365;
        _fin3Log(st, b.dueDay, '公司债到期要还 ' + _fin3Money(totalDue)
          + '，现金不够，整笔记逾期，之后每年加罚息，先筹钱兑付。');
      }
      changed = true;
    } else {
      if (cash >= b.balance && _fin3PostCash(-b.balance, 'loan_out', '公司债逾期兑付')) {
        try { GAME.state.money.loan = Math.max(0, Math.round(+GAME.state.money.loan || 0) - b.balance); } catch (e) {}
        paid += b.balance;
        _fin3Log(st, next.when, '逾期公司债整笔兑付 ' + _fin3Money(b.balance) + '，这期债结清了。');
        b.balance = 0; b.status = 'closed'; settled++;
      } else {
        var penalty = Math.round(b.balance * b.couponRate * 1.5);
        b.balance += penalty;
        try { GAME.state.money.loan = Math.round(+GAME.state.money.loan || 0) + penalty; } catch (e) {}
        b.nextCouponDay += 365;
        _fin3Log(st, next.when, '逾期公司债还没兑付上，罚息 ' + _fin3Money(penalty)
          + ' 滚进债里，余额到了 ' + _fin3Money(b.balance) + '。');
      }
      changed = true;
    }
  }
  return { paid: paid, settled: settled, changed: changed };
}

/* ---------- 一屏读数（只看不落键） ---------- */
function fin3View() {
  var bs = fin3BalanceSheet();
  var own = _fin3Peek();
  return {
    today: bs.today, dateTxt: bs.dateTxt, engaged: !!own,
    balanceSheet: bs, profit: fin3Profit(), cashFlow: fin3CashFlow(),
    health: fin3Health(), menu: fin3FinancingMenu().menu,
    bonds: own ? own.bonds.slice().reverse() : [],
    cooldownUntil: own ? own.cooldownUntil : { bond: 0 },
    log: own ? own.log.slice(0, 6) : [],
  };
}
function fin3Kpis() {
  var h = fin3Health();
  var pl = fin3Profit();
  return [
    ['资产负债率', _fin3Pct(h.debtRatio), h.verdict],
    ['家底（股东权益）', _fin3Money(h.equity),
      '资产 ' + _fin3Money(h.assets) + ' · 负债 ' + _fin3Money(h.liabilities)],
    ['利息覆盖', h.interestCoverage == null ? '暂缺' : h.interestCoverage + ' 倍', h.coverageNote],
    ['本月净利润', pl.available ? _fin3Money(pl.net) : '暂缺',
      pl.available ? pl.ymLabel + '营收 ' + _fin3Money(pl.revenue) : pl.msg],
  ];
}

/* ---------- 界面卡 ---------- */
function _fin3RowHtml(r, bold) {
  return '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;padding:5px 0;'
    + 'border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
    + '<span style="font-size:12.5px;font-weight:' + (bold ? '800' : '700') + '">' + _fin3Esc(r.label)
    + '<span style="display:block;font-size:11px;color:var(--mut);font-weight:700;line-height:1.6">'
    + _fin3Esc(r.note || '') + '</span></span>'
    + '<span style="font-size:13px;font-weight:800">' + _fin3Money(r.amount) + '</span></div>';
}
function _fin3SectionHtml(title, inner) {
  return '<div style="margin-top:12px"><div style="font-size:13.5px;font-weight:800">' + _fin3Esc(title)
    + '</div>' + inner + '</div>';
}
function fin3CardHTML() {
  if (_fin3HasState()) fin3Tick();
  var v = fin3View();
  var bs = v.balanceSheet, pl = v.profit, cf = v.cashFlow, h = v.health;
  var msg = _fin3Msg;
  _fin3Msg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:140px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">'
      + _fin3Esc(label) + '</div><div style="font-size:17px;font-weight:800">' + _fin3Esc(val)
      + '</div><div style="font-size:11px;color:var(--mut);font-weight:700;line-height:1.6">'
      + _fin3Esc(sub) + '</div></div>';
  };
  var kpis = fin3Kpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var bsHtml = bs.assetRows.map(function (r) { return _fin3RowHtml(r); }).join('')
    + _fin3RowHtml({ label: '资产合计', amount: bs.assets, note: '暂缺的行没算进来' }, true)
    + bs.liabRows.map(function (r) { return _fin3RowHtml(r); }).join('')
    + _fin3RowHtml({ label: '负债合计', amount: bs.liabilities, note: '欠银行、供应商、会员与税局的钱' }, true)
    + bs.equityRows.map(function (r) { return _fin3RowHtml(r); }).join('')
    + _fin3RowHtml({ label: '负债加股东权益', amount: bs.liabilities + bs.equity, note: bs.check.note }, true);
  var plHtml = pl.available
    ? _fin3RowHtml({ label: pl.ymLabel + '营收', amount: pl.revenue, note: '这个月已经营 ' + pl.days + ' 天' }, true)
      + pl.rows.map(function (r) { return _fin3RowHtml({ label: r.label, amount: -r.amount, note: '' }); }).join('')
      + (pl.partial ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
          + _fin3Esc(pl.msg) + '</div>' : '')
      + _fin3RowHtml({ label: '净利润', amount: pl.net,
          note: pl.rate == null ? '' : '净利率 ' + pl.rate + '%' }, true)
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.7">' + _fin3Esc(pl.msg) + '</div>';
  var cfHtml = cf.available
    ? cf.sections.map(function (s) {
        return '<div style="font-size:12.5px;font-weight:800;margin-top:6px">' + _fin3Esc(s.label)
          + '净进出 ' + _fin3Money(s.net) + '</div>'
          + (s.rows.length ? s.rows.map(function (r) {
              return _fin3RowHtml({ label: r.label, amount: r.amount, note: '' });
            }).join('') : '<div style="font-size:11.5px;color:var(--mut);font-weight:700">这个月还没有这一段的流水。</div>');
      }).join('')
      + _fin3RowHtml({ label: '现金净变化', amount: cf.net, note: cf.msg }, true)
    : '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.7">' + _fin3Esc(cf.msg) + '</div>';
  var healthHtml = '<div style="font-size:12px;font-weight:700;line-height:1.8">'
    + '资产负债率 ' + _fin3Pct(h.debtRatio) + ' · 流动比 '
    + (h.currentRatio == null ? '暂缺' : h.currentRatio + ' 倍')
    + ' · 利息覆盖 ' + (h.interestCoverage == null ? '暂缺' : h.interestCoverage + ' 倍')
    + ' · 一年要付利息约 ' + _fin3Money(h.annualInterest) + '<br>'
    + _fin3Esc(h.verdict) + '<br>' + _fin3Esc(h.currentNote) + ' ' + _fin3Esc(h.coverageNote)
    + (h.creditFactor < 1
      ? '<br>负债率已越过' + _fin3FreeLabel() + '这条线，银行给新授信时额度会打到约 '
        + Math.round(h.creditFactor * 100) + ' 折；把负债率降回这条线以内就不打折。'
      : h.debtRatio == null
        ? '<br>家底账还没建齐，银行给新授信打不打折眼下算不准。'
        : h.debtRatio <= _fin3Params.factorFreeRatio
          ? '<br>负债率在五成五以内，银行给新授信不因咱们的负债率打折。'
          : !h.anchored
            ? '<br>负债率眼下 ' + _fin3Pct(h.debtRatio) + '，这本账刚接上、水位还没落定，银行给新授信暂不因咱们的负债率打折。'
            : '<br>负债率眼下 ' + _fin3Pct(h.debtRatio) + '，还没越过接账时 ' + _fin3FreeLabel()
              + ' 的水位，银行给新授信暂不因咱们的负债率打折。')
    + '</div>';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);cursor:pointer';
  var menuHtml = v.menu.map(function (m) {
    var head = '<div style="padding:8px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + (m.available ? '● ' : '○ ') + _fin3Esc(m.name) + '</b> '
      + '<span class="pill">' + (m.available ? '眼下能办' : '眼下办不了') + '</span>'
      + '<div style="font-size:11.5px;font-weight:700;line-height:1.7">'
      + _fin3Esc(m.reason) + '<br>成本：' + _fin3Esc(m.cost)
      + '<br>条件：' + _fin3Esc(m.condition)
      + '<br>风险：' + _fin3Esc(m.risk)
      + '<br>去哪办：' + _fin3Esc(m.guide) + '</div>';
    var btn = '';
    if (m.action === 'bond') {
      var preview = fin3PreviewBorrow(_fin3Params.bondMin);
      btn = '<div><button type="button" class="actBtn" data-fin3-act="bond"'
        + (m.available ? '' : ' disabled aria-disabled="true"')
        + ' style="' + btnStyle + (m.available ? '' : ';opacity:.55;cursor:not-allowed') + '">'
        + '发行公司债 ' + _fin3Money(_fin3Params.bondMin) + ' · 三年期'
        + (preview.ok ? '（负债率 ' + _fin3Pct(preview.ratioBefore) + ' → ' + _fin3Pct(preview.ratioAfter) + '）' : '')
        + '</button></div>';
    }
    return head + btn + '</div>';
  }).join('');
  var bondRows = v.bonds.filter(function (b) { return b.status !== 'closed'; }).map(function (b) {
    return '<div style="font-size:11.5px;font-weight:700;line-height:1.7">本卡记的公司债还欠 '
      + _fin3Money(b.balance) + '，票面利率 ' + _fin3Pct(b.couponRate, 2)
      + '，下一次付息 ' + _fin3Date(Math.min(b.nextCouponDay, b.dueDay))
      + '，' + _fin3Date(b.dueDay) + ' 到期' + (b.status === 'overdue' ? '（已逾期）' : '') + '。</div>';
  }).join('');
  return '<div class="miniCard glass" id="fin3Card" style="margin-bottom:12px"><h4>公司三表与融资</h4>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700">' + _fin3Esc(v.dateTxt)
    + ' · 先看家底，再谈借钱；创始人个人账户的钱不算进公司账。</div>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="toolRow"><span class="cnt fin3Msg">' + _fin3Esc(msg) + '</span></div>'
    + _fin3SectionHtml('资产负债表', bsHtml)
    + _fin3SectionHtml('利润表', plHtml)
    + _fin3SectionHtml('现金流量表', cfHtml)
    + _fin3SectionHtml('财务健康度', healthHtml)
    + _fin3SectionHtml('融资菜单', menuHtml + bondRows)
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) { return _fin3Esc(_fin3Date(x.day) + ' · ' + x.text); }).join('<br>')
      + '</div>' : '')
    + '</div>';
}
function _fin3Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function fin3Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _fin3Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-fin3-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      if (b.disabled) return;
      var act = b.getAttribute('data-fin3-act');
      if (act !== 'bond') return;
      var preview = fin3PreviewBorrow(_fin3Params.bondMin);
      var ask = '发行三年期公司债 ' + _fin3Money(_fin3Params.bondMin)
        + '，承销费真扣、每年付息、到期还本'
        + (preview.ok ? '；发完资产负债率 ' + _fin3Pct(preview.ratioBefore)
          + ' → ' + _fin3Pct(preview.ratioAfter) : '')
        + '。确认发吗？';
      if (!_fin3Confirm(ask)) return;
      var r = fin3IssueBond({ amount: _fin3Params.bondMin, years: 3, founderConfirmed: true });
      done(r && r.msg);
      try { if (typeof toastMsg === 'function') toastMsg(r && r.msg); } catch (e) {}
    });
  });
}
/* 财务中心页挂载：摆卡并绑发债按钮，办完整卡刷新。 */
function fin3Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="fin3Box"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#fin3Box');
  if (!box) return;
  var draw = function () {
    box.innerHTML = fin3CardHTML();
    fin3Bind(box, draw);
  };
  draw();
}
