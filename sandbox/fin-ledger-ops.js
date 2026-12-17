/* ================= 集团钱账一屏（sandbox/fin-ledger-ops.js）v3.42 C组 =================
 * 资本页上给老板一屏看清集团的钱都在哪、欠谁的、净家底还剩
 * 多少。全是现账只读汇总，绝不另算一本账：集团现金认经营账，
 * 银行存款与银行贷款、公司债认银行账与三表那边的债务拆分，
 * 同业股票市值认同业投资账（只算集团账户那截），举牌股票认
 * 大宗与要约那截（与同业小额持仓分开记、相加不重复），信用
 * 账户股票与两融欠款认信用账户那本账，基金份额与赎回在途认
 * 基金账。哪本账读不到就明说暂缺、没算进净家底，不编数；
 * 读得到但眼下是零，就老实摆零。净家底只算这一屏摆出来的
 * 钱与欠款：门店装修设备、仓里存货、还没收回来的钱、还没付
 * 出去的货款不在这一屏，去财务页三表看，卡上明说，免得把
 * 这一屏的净数当成整家公司的家底。股价涨了只是持股市值好
 * 看，不给集团加一分现金，卖掉落袋才算数；基金净值涨了同
 * 理，赎回到账才算数。创始人个人账户严格隔离，单列一行摆
 * 明，不并入集团净家底，个人开销不走公司账、公司开销也不
 * 从个人账户出。
 * 对账提示只读派生摆明：各笔合同加起来比债务总额还多（账对
 * 不上、先按合同合计摆不藏债）、借款债券已逾期、公司债付息
 * 日与到期还本临近、银行贷款临近到期、两融维持担保比例接近
 * 预警线或已跌破、基金赎回在途与过了到账日还没落袋、哪本
 * 账暂缺。读不到的日子明说暂缺，不猜。
 * 老板亲手一动作：发起月度对账。财务与审计把这一屏的钱与欠
 * 款逐笔核对，真扣审计费（只扣集团现金，过大额核对门，点按
 * 时先确认），九十天内只办一次；对完给一句结论——账目齐整，
 * 或有几处要留意（对不上、快到期、担保比例吃紧、账暂缺都算
 * 一处）——记进台账并挂公司动态。拒绝（冷却没到、现金不够、
 * 现金账暂缺、大额门没过、审计费没扣成）一分不动、不落键。
 * 后果二选一选前者：对账之后六十天，各中心心里有数、问钱的
 * 事少扯皮，办事约快百分之零点零六。只经部门办事速度一处出
 * 口 finLedger342SpeedFactor(中心)：先读既有那几截（组织闭
 * 环合并后的 orgLoopSpeedFactor，里面已含调整、盘点、编制、
 * 区域与高管那几截；不在场依次退读组织调整、组织管理页、
 * 编制、区域、高管那几截；都不在场为一），再乘对账这一截，
 * 合并压在正负百分之五之内，与组织各截同一合并算法。集成若
 * 保留原调用，改加 finLedger342SpeedClaim(中心) 这一笔差额
 * 认领也行——两条路只走一条，不要既换出口又加差额，免得同
 * 一截快两遍。没对过账这一截恒为零、恒等于既有那几截，开
 * 局恒为一。
 * 状态挂 GAME.state.cross.finledger342（随全量克隆进存档，
 * 格式仍为 1），懒种子只在真办成对账后建：看卡、看汇总、算
 * 预览都不落键、不动钱。坏档清洗防自报白拿：没真付过审计费
 * 的对账轮次不认，起止日子不许拖到天荒地老，台账与统计截断
 * 封顶，原型键与陌生字段一律丢掉。文案只写游戏世界里的事，
 * 日期一律年月日，金额整笔摆明不缩写，按钮不小于 44px，
 * 状态带字带形不只靠颜色。
 * 集成（集成组）接线点：
 *   - 拼版顺序排在 fin3-ops.js 与 founder-view-ops.js 之后，
 *     最好也排在 sector-invest-ops.js、fund-ops.js、margin-
 *     ops.js、takeover-ops.js、org-loop-ops.js 之后（读它们
 *     的现账与既有办事那几截时全守卫，先后不致命，缺哪本账
 *     对应行明说暂缺，不替它们落键）。
 *   - 界面：资本页创始人一屏总览卡附近挂 finLedger342Mount
 *     (el) 一行（自带对账按钮与事件绑定，打开时先补跑到期
 *     提醒）；或摆 finLedger342CardHTML() 后 finLedger342Bind
 *     (box, 重画函数) 绑按钮。
 *   - 日界调 finLedger342Tick(day) 一行（对账好处到期提醒一
 *     次；不调也不丢账，打开卡片会补上；没对过账不落键）；
 *     读档后调 finLedger342Restore(存档里的 cross.
 *     finledger342，旧档传 undefined)——恢复强制覆盖。
 *   - 办事耗时只改一处：talent.js 里 orgLoopSpeedFactor(d.id)
 *     调用换成 finLedger342SpeedFactor(d.id)（它内部已含组织
 *     那几截，不要再乘一遍、不要再叠一层上限）；或保留原调
 *     用、另加 finLedger342SpeedClaim(d.id) 差额，二选一，
 *     不要两条路都走。
 *   - 本卡只读汇总不进资产负债：净家底是各账现值的影子，汇
 *     总时认原账，不要把这里的数再加一遍。
 * 入口：finLedger342View() 一屏读数、finLedger342Summary()、
 * finLedger342Kpis()、finLedger342QuoteReconcile(opts) 对账
 * 预览、finLedger342Reconcile(opts) 发起月度对账、
 * finLedger342Delta() 对账这一截、finLedger342SpeedFactor
 * (中心) 办事快慢单一出口、finLedger342SpeedClaim(中心)
 * 差额认领、finLedger342Tick(day)、finLedger342Restore(存档)、
 * finLedger342CardHTML()、finLedger342Bind(box, 重画)、
 * finLedger342Mount(el)。 */
var _fl342Params = {
  feeYuan: 12000,        /* 月度对账审计费（元，只扣集团现金） */
  cooldownDays: 90,      /* 对账九十天内只办一次 */
  benefitDays: 60,       /* 对账之后心里有数，管六十天 */
  gain: 0.0006,          /* 对账这一截：各中心办事约快百分之零点零六 */
  combinedFloor: 0.95,   /* 与组织各截合并后压在正负百分之五内 */
  combinedCap: 1.05,
  couponSoonDays: 90,    /* 公司债付息日九十天内摆出来 */
  dueSoonDays: 30,       /* 到期还本、贷款到期三十天内算临近 */
  marginNearPoints: 20,  /* 担保比例高出预警线不到二十个百分点算接近 */
  logCap: 40,
};
var _fl342Msg = '';
function _fl342Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _fl342Round(v, digits) {
  if (!isFinite(+v)) return 0;
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _fl342BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _fl342Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _fl342Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _fl342Money(n) {
  if (n == null || !isFinite(+n)) return '暂缺';
  var v = Math.round(_fl342Num(n, -10000000000000, 10000000000000, 0));
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
function _fl342Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _fl342Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _fl342State() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _fl342Domain(key) {
  var st = _fl342State();
  var d = st ? st[key] : null;
  return (d && typeof d === 'object' && !Array.isArray(d)) ? d : null;
}
function _fl342Cash() {
  var st = _fl342State();
  return (st && st.money && isFinite(+st.money.cash))
    ? Math.round(_fl342Num(st.money.cash, -1000000000000, 1000000000000, 0)) : null;
}
/* 读一本现账的汇总：那本账不在场或读坏了就返回 null，
 * 对应行明说暂缺，绝不拿零冒充、绝不替它落键。 */
function _fl342Read(fn, arg) {
  if (typeof fn !== 'function') return null;
  try {
    var v = arg === undefined ? fn() : fn(arg);
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
  } catch (e) { return null; }
}
function _fl342Amt(v) {
  if (v == null || v === '') return null; /* 暂缺不许读成零 */
  return isFinite(+v) ? Math.round(_fl342Num(v, 0, 1e12, 0)) : null;
}

/* ---------- 状态：懒种子只在真办成后建、坏档清洗 ---------- */
function _fl342HasState() {
  var st = _fl342State();
  return !!(st && st.cross && st.cross.finledger342
    && typeof st.cross.finledger342 === 'object' && !Array.isArray(st.cross.finledger342));
}
function _fl342Blank() {
  return { v: 1, lastDay: null, round: null,
    stats: { rounds: 0, spentTotal: 0 }, log: [] };
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进来；
 * 没真付过审计费的对账轮次不认（自报一轮不白给办事好处），
 * 起止日子校验在界内（一次至多管六十天、不晚于今天之后六十
 * 天，未来日子开的轮次整轮不认），结论由要留意处数定、不认
 * 自报，台账与统计截断封顶。 */
function _fl342Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _fl342Day();
  var out = _fl342Blank();
  out.lastDay = (st.lastDay == null || !isFinite(+st.lastDay)) ? null
    : Math.min(today, Math.round(_fl342Num(st.lastDay, 0, 100000, 0)));
  if (out.lastDay != null && out.lastDay < 1) out.lastDay = null;
  var rd = (st.round && typeof st.round === 'object' && !Array.isArray(st.round)) ? st.round : null;
  if (rd && isFinite(+rd.startDay) && +rd.startDay >= 1 && +rd.startDay <= today
      && isFinite(+rd.untilDay) && +rd.cost >= _fl342Params.feeYuan) {
    var startDay = Math.round(+rd.startDay);
    var untilDay = Math.round(_fl342Num(rd.untilDay, startDay,
      Math.min(startDay + _fl342Params.benefitDays - 1,
        today + _fl342Params.benefitDays - 1), startDay));
    var alertCount = Math.round(_fl342Num(rd.alertCount, 0, 999, 0));
    out.round = {
      startDay: startDay, untilDay: untilDay,
      cost: Math.round(_fl342Num(rd.cost, 0, 1000000, 0)),
      alertCount: alertCount,
      conclusion: alertCount > 0 ? 'watch' : 'clean',
      notified: rd.notified ? 1 : 0,
    };
    /* 冷却从对账那天算起：坏档把 lastDay 抹掉绕不过九十天 */
    if (out.lastDay == null || out.lastDay < startDay) out.lastDay = startDay;
  }
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    rounds: Math.round(_fl342Num(stats.rounds, 0, 100000, 0)),
    spentTotal: Math.round(_fl342Num(stats.spentTotal, 0, 100000000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _fl342Params.logCap).map(function (x) {
      return { day: Math.min(today, Math.round(_fl342Num(x.day, 0, 100000, 0))),
        text: String(x.text).slice(0, 420) };
    });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _fl342Peek() {
  if (!_fl342HasState()) return null;
  try { return _fl342Clean(JSON.parse(JSON.stringify(_fl342State().cross.finledger342))); }
  catch (e) { return null; }
}
function _fl342Ensure() {
  var st = _fl342State();
  if (!st) return null;
  if (!st.cross || typeof st.cross !== 'object' || Array.isArray(st.cross)) {
    st.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_fl342HasState()) st.cross.finledger342 = _fl342Blank();
  var cleaned = _fl342Clean(st.cross.finledger342);
  st.cross.finledger342 = cleaned;
  return cleaned;
}
/* 读档后以存档为准、强制覆盖：传存档里的 finledger342，
 * 旧档传 undefined 删掉残留；上一局卡上的话不带进这一局。 */
function finLedger342Restore(saved) {
  if (arguments.length === 0) return _fl342Peek();
  _fl342Msg = '';
  var st = _fl342State();
  if (!st) return null;
  if (!st.cross || typeof st.cross !== 'object' || Array.isArray(st.cross)) {
    st.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _fl342Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) st.cross.finledger342 = cleaned;
  else delete st.cross.finledger342;
  return _fl342Peek();
}
function _fl342Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _fl342Params.logCap) st.log.length = _fl342Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('财务中心', '月度对账', text, '经营'); } catch (e) {}
}

/* ---------- 现账只读：钱在哪、欠谁的 ----------
 * 债务拆分优先认三表那边的现账（fin3BalanceSheet 的 debt 与
 * 存款行），那边不在场才照同一拆法直读银行账与债务总额；
 * 两条路读的都是同一批原账，不另算一本。 */
function _fl342DebtDirect(today) {
  var st = _fl342State();
  var bank = _fl342Domain('bank');
  var bankLoans = 0, overdue = 0;
  if (bank && Array.isArray(bank.bankLoans)) {
    bank.bankLoans.forEach(function (ln) {
      if (!ln || ['active', 'overdue', 'closed'].indexOf(ln.status) < 0) return;
      var bal = Math.round(_fl342Num(ln.balance, 0, 1000000000000, 0));
      if (!(bal > 0)) return; /* 写成已结清却还欠着钱的合同照样算欠款 */
      bankLoans += bal;
      if (ln.status === 'overdue') overdue += bal;
    });
  }
  var deepBonds = 0;
  var deep = (bank && bank.deep && typeof bank.deep === 'object' && !Array.isArray(bank.deep)) ? bank.deep : null;
  if (deep && Array.isArray(deep.bonds)) {
    deep.bonds.forEach(function (b) {
      if (!b || ['active', 'overdue', 'closed'].indexOf(b.status) < 0) return;
      var bal = Math.round(_fl342Num(b.balance, 0, 1000000000000, 0));
      if (!(bal > 0)) return;
      deepBonds += bal;
      if (b.status === 'overdue') overdue += bal;
    });
  }
  var op385 = 0;
  if (st && st.money && Array.isArray(st.money.loans)) {
    st.money.loans.forEach(function (ln) {
      if (ln && ln.kind === 'op385' && +ln.balance > 0) op385 += Math.round(_fl342Num(ln.balance, 0, 1000000000000, 0));
    });
  }
  var fin3Bonds = 0, hasFin3 = false;
  var own = (st && st.cross && st.cross.fin331 && typeof st.cross.fin331 === 'object'
    && !Array.isArray(st.cross.fin331)) ? st.cross.fin331 : null;
  if (own) {
    hasFin3 = true;
    (Array.isArray(own.bonds) ? own.bonds : []).forEach(function (b) {
      if (!b || (b.status !== 'active' && b.status !== 'overdue')) return;
      var bal = Math.round(_fl342Num(b.balance, 0, 1000000000000, 0));
      if (!(bal > 0)) return;
      fin3Bonds += bal;
      if (b.status === 'overdue') overdue += bal;
    });
  }
  var loanTotal = (st && st.money && isFinite(+st.money.loan)) ? Math.round(_fl342Num(st.money.loan, -1000000000000, 1000000000000, 0)) : null;
  var known = Math.round(bankLoans + deepBonds + op385 + fin3Bonds);
  return {
    loanTotal: loanTotal, known: known,
    effective: loanTotal == null ? (known > 0 ? known : null) : Math.max(loanTotal, known),
    bankLoans: Math.round(bankLoans), deepBonds: Math.round(deepBonds),
    op385: Math.round(op385), fin3Bonds: Math.round(fin3Bonds),
    residual: loanTotal == null ? null : loanTotal - known,
    overdue: Math.round(overdue), hasBank: !!bank, hasFin3: hasFin3,
  };
}
function _fl342Books(today) {
  var bs = _fl342Read(typeof fin3BalanceSheet === 'function' ? fin3BalanceSheet : null);
  var debt = (bs && bs.debt && typeof bs.debt === 'object') ? bs.debt : _fl342DebtDirect(today);
  var deposits = null;
  if (bs && Array.isArray(bs.assetRows)) {
    bs.assetRows.forEach(function (r) { if (r && r.key === 'deposits') deposits = _fl342Amt(r.amount); });
  } else {
    var bank = _fl342Domain('bank');
    if (bank && Array.isArray(bank.deposits)) {
      var sum = 0;
      bank.deposits.forEach(function (d) {
        if (d && d.status === 'active') sum += Math.round(_fl342Num(d.principal, 0, 1000000000000, 0));
      });
      deposits = Math.min(1000000000000, Math.round(sum));
    }
  }
  var sector = _fl342Read(typeof sectorInvSummary === 'function' ? sectorInvSummary : null, 'corp');
  var takeover = _fl342Read(typeof takeoverSummary === 'function' ? takeoverSummary : null);
  var fund = _fl342Read(typeof fundSummary === 'function' ? fundSummary : null);
  var fundFull = fund ? _fl342Read(typeof fundView === 'function' ? fundView : null) : null;
  var margin = _fl342Read(typeof marginSummary === 'function' ? marginSummary : null);
  var marginFull = margin ? _fl342Read(typeof marginView === 'function' ? marginView : null) : null;
  var cap = _fl342Domain('capital');
  var secCashOf = function (acct) {
    var a = cap && cap.accounts && cap.accounts[acct]
      && typeof cap.accounts[acct] === 'object' ? cap.accounts[acct] : null;
    if (!a || !a.sec || typeof a.sec !== 'object') return null;
    var s = 0, seen = false;
    ['availC', 'frozenC', 'unsettledC'].forEach(function (k) {
      if (isFinite(+a.sec[k])) { s += Math.round(+a.sec[k]); seen = true; }
    });
    return seen ? Math.round(_fl342Num(s / 100, -1000000000000, 1000000000000, 0)) : null;
  };
  var corpSecCash = secCashOf('corp');
  if (corpSecCash == null && sector) {
    var sv = _fl342Read(typeof sectorInvView === 'function' ? sectorInvView : null, 'corp');
    if (sv && sv.accountOpen && isFinite(+sv.secAvailC)) {
      corpSecCash = Math.round(_fl342Num(((+sv.secAvailC || 0) + (+sv.secFrozenC || 0)
        + (+sv.secUnsettledC || 0)) / 100, -1000000000000, 1000000000000, 0));
    }
  }
  var fAcct = cap && cap.accounts && cap.accounts.founder
    && typeof cap.accounts.founder === 'object' ? cap.accounts.founder : null;
  var personalBank = fAcct && isFinite(+fAcct.bankC) ? Math.round(_fl342Num(+fAcct.bankC / 100, -1000000000000, 1000000000000, 0)) : null;
  var personalSec = secCashOf('founder');
  var personal = personalBank == null && personalSec == null ? null
    : (personalBank || 0) + (personalSec || 0);
  return {
    cash: _fl342Cash(), deposits: deposits, debt: debt,
    sector: sector, takeover: takeover, fund: fund, fundFull: fundFull,
    margin: margin, marginFull: marginFull,
    corpSecCash: corpSecCash, personal: personal,
    personalBank: personalBank, personalSec: personalSec,
  };
}
/* 公司债与银行贷款的到期日子：直读原账里还欠着钱的单子，
 * 只摆日子不改账；日子读不到的单子不猜。 */
function _fl342BondRows() {
  var st = _fl342State();
  var bank = _fl342Domain('bank');
  var out = [];
  var push = function (b, where) {
    if (!b || (b.status !== 'active' && b.status !== 'overdue')) return;
    var bal = Math.round(_fl342Num(b.balance, 0, 1000000000000, 0));
    if (!(bal > 0)) return;
    out.push({
      where: where, balance: Math.round(bal),
      principal: Math.round(_fl342Num(b.principal, 0, 1000000000000, bal)),
      couponRate: isFinite(+b.couponRate) ? _fl342Num(b.couponRate, 0, 0.5, 0) : null,
      nextCouponDay: isFinite(+b.nextCouponDay) && +b.nextCouponDay > 0
        ? Math.round(+b.nextCouponDay) : null,
      dueDay: isFinite(+b.dueDay) && +b.dueDay > 0 ? Math.round(+b.dueDay) : null,
      status: b.status,
    });
  };
  var deep = (bank && bank.deep && typeof bank.deep === 'object' && !Array.isArray(bank.deep)) ? bank.deep : null;
  if (deep && Array.isArray(deep.bonds)) deep.bonds.forEach(function (b) { push(b, '银行那边发行的'); });
  var own = (st && st.cross && st.cross.fin331 && typeof st.cross.fin331 === 'object'
    && !Array.isArray(st.cross.fin331)) ? st.cross.fin331 : null;
  if (own && Array.isArray(own.bonds)) own.bonds.forEach(function (b) { push(b, '公司自己记着的'); });
  return out;
}
function _fl342LoanRows() {
  var bank = _fl342Domain('bank');
  var out = [];
  if (bank && Array.isArray(bank.bankLoans)) {
    bank.bankLoans.forEach(function (ln) {
      if (!ln || ['active', 'overdue', 'closed'].indexOf(ln.status) < 0) return;
      var bal = Math.round(_fl342Num(ln.balance, 0, 1000000000000, 0));
      if (!(bal > 0)) return;
      out.push({ balance: Math.round(bal), status: ln.status,
        dueDay: isFinite(+ln.dueDay) && +ln.dueDay > 0 ? Math.round(+ln.dueDay) : null });
    });
  }
  return out;
}

/* ---------- 一屏读数（只读，不落键、不动钱） ---------- */
function finLedger342View() {
  var today = _fl342Day();
  var books = _fl342Books(today);
  var debt = books.debt;
  var missing = [];
  var row = function (key, label, amount, source, note) {
    if (amount == null) missing.push(label);
    return { key: key, label: label, amount: amount, source: source,
      note: amount == null ? '这本账眼下暂缺，没算进净家底，不编数。' : note };
  };
  var sectorAmt = books.sector ? _fl342Amt(books.sector.posValueYuan) : null;
  var takeoverAmt = books.takeover ? _fl342Amt(books.takeover.blockValue) : null;
  var fundAmt = books.fund ? _fl342Amt(books.fund.posValue) : null;
  var fundPendingAmt = books.fund ? _fl342Amt(books.fund.pendingNet) : null;
  var marginStockAmt = books.margin
    ? (_fl342Amt(books.margin.posValue) == null ? null
      : _fl342Amt(books.margin.posValue) + (_fl342Amt(books.margin.creditCash) || 0)) : null;
  var assetRows = [
    row('cash', '集团现金', books.cash, '经营账上能直接动用的钱',
      '各门店与总部日常进出都在这笔钱里。'),
    row('deposits', '银行存款', books.deposits, '银行那边存着的',
      '存在银行还没到期的钱，到期或提前支取才回到集团现金。'),
    row('corpSecCash', '集团证券账户现金', books.corpSecCash, '集团证券账户里还没买成股票的钱',
      '可用、挂单冻着与待交收的都在里面，与下面的股票市值分开摆、不重复。'),
    row('sector', '集团持有的同业股票', sectorAmt, '同业投资账里集团账户那截',
      books.sector && +books.sector.holdingsCount > 0
        ? '持有 ' + Math.min(100000, Math.max(0, Math.round(+books.sector.holdingsCount) || 0)) + ' 家，按眼下股价算市值；股价涨了只是市值好看，不给集团加现金，卖掉落袋才算数。'
        : '眼下集团账户还没持有同业股票。'),
    row('takeover', '举牌增持的股票', takeoverAmt, '大宗与要约那截',
      books.takeover && +books.takeover.holdingsCount > 0
        ? '持有 ' + Math.min(100000, Math.max(0, Math.round(+books.takeover.holdingsCount) || 0)) + ' 家大宗与要约股，与上面小额同业持仓分开记、相加不重复；涨了不给集团加现金。'
        : '眼下还没有大宗与要约增持的股票。'),
    row('marginStock', '信用账户股票与现金', marginStockAmt, '信用账户那本账',
      books.margin && +books.margin.posValue > 0
        ? '股票市值 ' + _fl342Money(books.margin.posValue) + ' 加账户现金 '
          + _fl342Money(books.margin.creditCash) + '，借来的钱在下面欠款里摆。'
        : '眼下信用账户没有股票。'),
    row('fund', '基金份额', fundAmt, '基金账里按眼下净值算的',
      books.fund && +books.fund.holdingsCount > 0
        ? '持有 ' + Math.min(100000, Math.max(0, Math.round(+books.fund.holdingsCount) || 0)) + ' 只，按眼下净值算；净值涨了只是账面好看，赎回到账才算数。'
        : '眼下集团还没有持有基金份额。'),
    row('fundPending', '基金赎回在途', fundPendingAmt, '基金账里申请了还没到账的',
      books.fund && +books.fund.pendingCount > 0
        ? '已申请赎回、还没落袋的钱，到账日子见下面提醒。'
        : '眼下没有在途的赎回款。'),
  ];
  var hasBank = !!debt.hasBank;
  var bankLoanAmt = (hasBank || +debt.op385 > 0)
    ? Math.round((+debt.bankLoans || 0) + (+debt.op385 || 0)) : null;
  var bondAmt = (hasBank || +debt.fin3Bonds > 0 || debt.hasFin3)
    ? Math.round((+debt.deepBonds || 0) + (+debt.fin3Bonds || 0)) : null;
  var marginDebtAmt = books.margin ? _fl342Amt(books.margin.debt) : null;
  var liabRows = [
    row('bankLoans', '银行贷款', bankLoanAmt, '银行那边借的',
      '银行贷款 ' + _fl342Money(debt.bankLoans) + ' 加经营贷 ' + _fl342Money(debt.op385)
        + '，还没还清的本金都在这里。'),
    row('bonds', '公司债', bondAmt, '发出去还没还的债券',
      '银行那边发行的 ' + _fl342Money(debt.deepBonds) + ' 加公司自己记着的 '
        + _fl342Money(debt.fin3Bonds) + '，付息与到期日子见下面提醒。'),
  ];
  if (debt.residual != null && debt.residual > 0) {
    liabRows.push(row('residual', '早年借款及其他', Math.round(debt.residual),
      '债务总额里还没拆到具体合同的那截',
      '早年借的与还没逐笔拆开的欠款，先整笔摆明，不藏进别的行。'));
  }
  liabRows.push(row('marginDebt', '两融欠款', marginDebtAmt, '信用账户借钱买股还没还的',
    marginDebtAmt > 0
      ? '融资欠款还没还清，利息逐日算；担保比例见下面提醒。'
      : '眼下信用账户没有融资欠款。'));
  if (debt.loanTotal == null) missing.push('借款总额');
  var assetsTotal = 0, liabTotal = 0;
  assetRows.forEach(function (r) { if (r.amount != null) assetsTotal += r.amount; });
  liabRows.forEach(function (r) { if (r.amount != null) liabTotal += r.amount; });
  var net = assetsTotal - liabTotal;

  /* 对账提示：对不上、快到期、担保吃紧、在途未落、账暂缺 */
  var alerts = [];
  var alert = function (level, text) { alerts.push({ level: level, text: text }); };
  if (books.cash != null && books.cash < 0) {
    alert('bad', '集团现金是负数 ' + _fl342Money(books.cash) + '，先把现金窟窿堵上再谈别的。');
  }
  if (debt.residual != null && debt.residual < 0) {
    alert('bad', '账对不上：各笔借款与债券合同加起来比债务总额还多 '
      + _fl342Money(-debt.residual) + '，欠款先按合同合计 ' + _fl342Money(debt.known)
      + ' 摆明，不按小了的总额把债藏起来。');
  }
  if (+debt.overdue > 0) {
    alert('bad', '有 ' + _fl342Money(debt.overdue) + ' 借款或债券已经逾期，罚息与信用都受影响，先处理这几笔。');
  }
  var bonds = _fl342BondRows();
  if (bondAmt > 0 && !bonds.length) {
    alert('missing', '公司债还欠 ' + _fl342Money(bondAmt) + '，但付息日与到期日子眼下暂缺，先去债券账上核对。');
  }
  bonds.forEach(function (b) {
    var coupon = b.couponRate != null ? Math.round(b.principal * b.couponRate) : null;
    if (b.nextCouponDay != null && b.nextCouponDay < today && b.status === 'active') {
      alert('bad', '公司债（' + b.where + '，还欠 ' + _fl342Money(b.balance) + '）付息日 '
        + _fl342Date(b.nextCouponDay) + ' 已经过了还没摆平，先核对这一期利息'
        + (coupon != null ? '约 ' + _fl342Money(coupon) : '') + '。');
    } else if (b.nextCouponDay != null && b.nextCouponDay - today <= _fl342Params.couponSoonDays) {
      var days = b.nextCouponDay - today;
      alert(days <= _fl342Params.dueSoonDays ? 'warn' : 'info',
        '公司债（' + b.where + '，还欠 ' + _fl342Money(b.balance) + '）'
        + _fl342Date(b.nextCouponDay) + ' 付息'
        + (days === 0 ? '，就是今天' : '，还有 ' + days + ' 天')
        + (coupon != null ? '，这一期利息约 ' + _fl342Money(coupon) : '')
        + '，先把现金留出来。');
    }
    if (b.dueDay != null && b.dueDay < today) {
      alert('bad', '公司债（' + b.where + '）到期还本的日子 ' + _fl342Date(b.dueDay)
        + ' 已经过了，还欠 ' + _fl342Money(b.balance) + ' 没还清，先把这笔本金摆平。');
    } else if (b.dueDay != null && b.dueDay - today <= _fl342Params.dueSoonDays) {
      alert('warn', '公司债（' + b.where + '）' + _fl342Date(b.dueDay) + ' 到期还本 '
        + _fl342Money(b.balance) + '，还有 ' + (b.dueDay - today) + ' 天，还款的钱要提前备好。');
    }
  });
  _fl342LoanRows().forEach(function (ln) {
    if (ln.status === 'overdue') return; /* 逾期已在上面整笔摆明 */
    if (ln.dueDay != null && ln.dueDay < today) {
      alert('bad', '一笔银行贷款 ' + _fl342Money(ln.balance) + ' 到期的日子 '
        + _fl342Date(ln.dueDay) + ' 已经过了还没还清，先定好还还是续，别拖成逾期。');
    } else if (ln.dueDay != null && ln.dueDay - today <= _fl342Params.dueSoonDays) {
      alert('warn', '一笔银行贷款 ' + _fl342Money(ln.balance) + ' 在 ' + _fl342Date(ln.dueDay)
        + ' 到期，还有 ' + (ln.dueDay - today) + ' 天，先定好还还是续。');
    }
  });
  if (books.margin && marginDebtAmt > 0) {
    var ratio = isFinite(+books.margin.ratioPct)
      ? Math.round(_fl342Num(books.margin.ratioPct, 0, 10000, 0)) : null;
    var warnLine = books.marginFull && isFinite(+books.marginFull.warnRatioPct)
      ? Math.round(_fl342Num(books.marginFull.warnRatioPct, 0, 10000, 150)) : 150;
    var liqLine = books.marginFull && isFinite(+books.marginFull.liqRatioPct)
      ? Math.round(_fl342Num(books.marginFull.liqRatioPct, 0, 10000, 130)) : 130;
    var status = String(books.margin.status || '');
    if (status === 'debtOnly') {
      alert('bad', '信用账户股票已卖光，还欠融资款 ' + _fl342Money(marginDebtAmt)
        + '，利息逐日照算，拿集团现金还清或等现金宽裕了再还。');
    } else if (status === 'liquidate' || (ratio != null && ratio < liqLine)) {
      alert('bad', '两融维持担保比例 ' + (ratio == null ? '暂缺' : ratio + '%')
        + '，已跌破 ' + liqLine + '% 平仓线，信用账户会逐日强行卖股还融资。');
    } else if (status === 'warn' || (ratio != null && ratio < warnLine)) {
      alert('warn', '两融维持担保比例 ' + (ratio == null ? '暂缺' : ratio + '%')
        + '，已跌破 ' + warnLine + '% 预警线，再跌到 ' + liqLine
        + '% 平仓线就要强行卖股，先追加保证金或自己卖股还一部分。');
    } else if (ratio != null && ratio < warnLine + _fl342Params.marginNearPoints) {
      alert('warn', '两融维持担保比例 ' + ratio + '%，接近 ' + warnLine
        + '% 预警线，股价再跌一截就吃紧，先盯着。');
    }
  }
  var pendingRows = books.fundFull && Array.isArray(books.fundFull.pending)
    ? books.fundFull.pending : [];
  if (books.fund && +books.fund.pendingCount > 0 && !pendingRows.length) {
    alert('info', '基金赎回在途 ' + _fl342Money(fundPendingAmt) + '，到账日子眼下暂缺，去基金账上核对。');
  }
  pendingRows.forEach(function (p) {
    var payDay = isFinite(+p.payDay) ? Math.round(+p.payDay) : null;
    var name = String(p.fundName || '基金').slice(0, 40);
    if (payDay != null && payDay < today) {
      alert('warn', name + '赎回款 ' + _fl342Money(p.net) + ' 本该 ' + _fl342Date(payDay)
        + ' 到账，眼下还没落进集团现金，去基金账上核对。');
    } else {
      alert('info', name + '赎回在途 ' + _fl342Money(p.net)
        + (payDay != null ? '，' + _fl342Date(payDay) + ' 到账' : '，到账日子暂缺')
        + '，落袋之前不算集团现金。');
    }
  });
  missing.forEach(function (label) {
    alert('missing', label + '暂缺，没算进净家底；账建起来后这一行会自己摆明。');
  });
  if (net < 0) {
    alert('warn', '这一屏的钱账净家底是负数 ' + _fl342Money(net)
      + '，摆出来的欠款比摆出来的钱多；门店家当与存货不在这一屏，整家底去财务页三表看。');
  }
  var watchCount = alerts.filter(function (a) { return a.level !== 'info'; }).length;
  var st = _fl342Peek();
  return {
    today: today, dateTxt: _fl342Date(today), engaged: !!st,
    assetRows: assetRows, liabRows: liabRows,
    assetsTotal: assetsTotal, liabTotal: liabTotal, net: net,
    missing: missing, complete: missing.length === 0,
    netTxt: '净家底 ' + _fl342Money(net) + '（这一屏摆出来的钱 ' + _fl342Money(assetsTotal)
      + ' 减欠款 ' + _fl342Money(liabTotal) + '）'
      + (missing.length ? '；' + missing.join('、') + '暂缺、没算进来，这个净数还不完整。'
        : '；这一屏各行都有账可查。')
      + '门店装修设备、仓里存货、还没收回来的钱与还没付出去的货款不在这一屏，整家底去财务页三表看。',
    personal: {
      amount: books.personal, bank: books.personalBank, secCash: books.personalSec,
      txt: books.personal == null
        ? '创始人个人账户眼下暂缺，不并入集团净家底。'
        : '创始人个人账户 ' + _fl342Money(books.personal)
          + '（个人银行 ' + _fl342Money(books.personalBank) + ' 加个人证券现金 '
          + _fl342Money(books.personalSec) + '），与集团账户严格隔离，不并入集团净家底：'
          + '个人钱只从工资、股东分红、股权交易与个人投资来，私人开销不走公司账。',
    },
    isolationTxt: '个人账户与集团账户严格隔离，两边分开记、分开花。总市值不是公司现金，'
      + '股价涨了只是持股市值好看，不会给集团加现金；只有发行股份、出售持股这类真金白银的买卖，'
      + '才会产生资金流动。',
    alerts: alerts, watchCount: watchCount,
    conclusion: watchCount > 0 ? 'watch' : 'clean',
    conclusionTxt: watchCount > 0
      ? '眼下对一遍，有 ' + watchCount + ' 处要留意，逐条摆在下面。'
      : '眼下对一遍，账目齐整：钱在哪、欠谁的都对得上，没有临近到期与吃紧的提醒。',
    feeYuan: _fl342Params.feeYuan, cooldownDays: _fl342Params.cooldownDays,
    lastDay: st ? st.lastDay : null,
    cooldownUntil: st && st.lastDay != null ? st.lastDay + _fl342Params.cooldownDays : 0,
    round: st ? st.round : null,
    stats: st ? st.stats : { rounds: 0, spentTotal: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function finLedger342Summary() {
  var v = finLedger342View();
  return { assetsTotal: v.assetsTotal, liabTotal: v.liabTotal, net: v.net,
    missing: v.missing, complete: v.complete,
    watchCount: v.watchCount, conclusion: v.conclusion,
    personalAmount: v.personal.amount,
    lastDay: v.lastDay, engaged: v.engaged };
}
function finLedger342Kpis() {
  var v = finLedger342View();
  var cashRow = v.assetRows[0];
  return [
    ['集团钱账净家底', _fl342Money(v.net),
      v.complete ? '这一屏各行都有账可查' : v.missing.join('、') + '暂缺没算进来'],
    ['摆出来的钱', _fl342Money(v.assetsTotal),
      '集团现金 ' + _fl342Money(cashRow.amount) + '，其余在银行、证券与基金账上'],
    ['摆出来的欠款', _fl342Money(v.liabTotal),
      '银行贷款、公司债与两融欠款都在下面逐行摆明'],
    ['对账提醒', v.watchCount > 0 ? '有 ' + v.watchCount + ' 处要留意' : '账目齐整',
      v.lastDay != null ? '上次对账 ' + _fl342Date(v.lastDay) : '还没发起过月度对账'],
  ];
}

/* ---------- 因果一处：部门办事速度 ---------- */
/* 对账这一截（只供摆数）：对账管着的日子里约快百分之零点
 * 零六；没对过、对账到期恒为零——开局不快任何人。集成处不
 * 要拿它再乘一遍，用下面的 finLedger342SpeedFactor 或差额。 */
function finLedger342Delta() {
  var st = _fl342Peek();
  if (!st || !st.round) return 0;
  var today = _fl342Day();
  if (today < st.round.startDay || today > st.round.untilDay) return 0;
  return _fl342Params.gain;
}
/* 既有那几截：组织闭环合并后的办事快慢（已含调整、盘点、
 * 编制、区域与高管），在场才读；不在场依次退读组织调整、
 * 组织管理页、编制、区域、高管；都不在场为一。 */
function _fl342BaseFactor(deptId) {
  var fns = [
    typeof orgLoopSpeedFactor === 'function' ? orgLoopSpeedFactor : null,
    typeof orgDynSpeedFactor === 'function' ? orgDynSpeedFactor : null,
    typeof orgPageSpeedFactor === 'function' ? orgPageSpeedFactor : null,
    typeof orgStaffSpeedFactor === 'function' ? orgStaffSpeedFactor : null,
    typeof orgRegionCombinedSpeedFactor === 'function' ? orgRegionCombinedSpeedFactor : null,
    typeof orgExecSpeedFactor === 'function' ? orgExecSpeedFactor : null,
  ];
  for (var i = 0; i < fns.length; i++) {
    if (!fns[i]) continue;
    try {
      var f = +fns[i](deptId);
      if (isFinite(f) && f > 0) return f;
    } catch (e) {}
  }
  return 1;
}
/* 办事快慢单一出口：既有那几截乘对账这一截，合并压在正负
 * 百分之五内。对账的事利索所有中心，不分部门；没对过时恒
 * 等于既有那几截，开局恒为一。 */
function finLedger342SpeedFactor(deptId) {
  var base = _fl342BaseFactor(deptId);
  var combined = base * (1 + finLedger342Delta());
  combined = Math.max(_fl342Params.combinedFloor,
    Math.min(_fl342Params.combinedCap, combined));
  return Math.round(combined * 10000) / 10000;
}
/* 差额认领：集成若保留原调用，只加这一笔差额即得合并后的
 * 快慢。换出口与加差额二选一，不要两条路都走。 */
function finLedger342SpeedClaim(deptId) {
  /* 没对过账这一截恒为零：既有那几截已超合并线时，也不
   * 借差额之名倒扣回去。 */
  if (!(finLedger342Delta() > 0)) return 0;
  var base = _fl342BaseFactor(deptId);
  return Math.round((finLedger342SpeedFactor(deptId) - base) * 10000) / 10000;
}

/* ---------- 老板亲手：发起月度对账 ---------- */
function _fl342Spend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money
      && typeof GAME.mut.money.spend === 'function'
      && GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'finledger342', id: 'hq' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额核对门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _fl342Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 '
      + _fl342Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _fl342GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _fl342GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
/* 对账预览（只看不落键）：能不能办、审计费多少、对完大概
 * 是什么结论，先摆在眼前再拍板。 */
function finLedger342QuoteReconcile(opts) {
  opts = _fl342Opts(opts);
  var v = finLedger342View();
  var fee = _fl342Params.feeYuan;
  var cash = _fl342Cash();
  var can = true, reason = '', why = '';
  if (v.lastDay != null && v.today - v.lastDay < _fl342Params.cooldownDays) {
    can = false; reason = 'cooldown';
    why = '月度对账 ' + _fl342Date(v.lastDay) + '刚办过，' + _fl342Params.cooldownDays
      + ' 天内只办一次，' + _fl342Date(v.lastDay + _fl342Params.cooldownDays)
      + '起再对下一轮——刚核对过的账先让各中心跑一阵子看看。';
  } else if (cash == null) {
    can = false; reason = 'state';
    why = '集团现金账眼下暂缺，审计费没处扣，先把现金账看清再对账。';
  } else if (cash < fee) {
    can = false; reason = 'cash';
    why = '集团现金只有 ' + _fl342Money(cash) + '，月度对账审计费要 ' + _fl342Money(fee)
      + '，先把现金腾出来再办；创始人个人账户的钱不能拿来付这笔。';
  }
  return { ok: true, can: can, reason: reason, why: why, today: v.today,
    dateTxt: v.dateTxt, feeYuan: fee, cash: cash,
    watchCount: v.watchCount, conclusion: v.conclusion,
    conclusionTxt: v.conclusionTxt, net: v.net,
    untilDay: v.today + _fl342Params.benefitDays - 1,
    untilTxt: _fl342Date(v.today + _fl342Params.benefitDays - 1) };
}
/* 真扣钱才落键：冷却过了、现金够、大额门过了才花钱，花成
 * 之后才记台账。任何拒绝一分不动、不落键。 */
function finLedger342Reconcile(opts) {
  opts = _fl342Opts(opts);
  var q = finLedger342QuoteReconcile(opts);
  if (!q.can) return { ok: false, reason: q.reason, cost: q.feeYuan, quote: q,
    msg: q.why + '钱一分没动。' };
  var blocked = _fl342Gate(q.feeYuan, opts, '发起月度对账');
  if (blocked) return blocked;
  var why = '月度对账：财务与审计逐笔核对集团的钱与欠款';
  if (!_fl342Spend(q.feeYuan, why)) {
    _fl342GateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.feeYuan, quote: q,
      msg: '月度对账没办成，审计费没扣出去，钱一分没动，稍后再办。' };
  }
  _fl342GateCommit(opts);
  var st = _fl342Ensure();
  st.lastDay = q.today;
  st.round = { startDay: q.today, untilDay: q.untilDay, cost: q.feeYuan,
    alertCount: q.watchCount, conclusion: q.conclusion, notified: 0 };
  st.stats.rounds += 1;
  st.stats.spentTotal += q.feeYuan;
  var verdict = q.conclusion === 'clean'
    ? '结论：账目齐整，钱在哪、欠谁的都对得上。'
    : '结论：有 ' + q.watchCount + ' 处要留意，逐条摆在钱账卡上，先处理对不上与快到期的。';
  var text = '老板' + _fl342Date(q.today) + '发起月度对账：财务与审计把集团现金、银行存款、'
    + '同业与举牌股票、基金份额、银行贷款、公司债与两融欠款逐笔核对，审计费 '
    + _fl342Money(q.feeYuan) + ' 已真扣集团现金，创始人个人账户一分没动。' + verdict
    + '各中心心里有数到' + q.untilTxt + '为止，这段日子问钱的事少扯皮，办事约快百分之零点零六；'
    + _fl342Date(q.today + _fl342Params.cooldownDays) + '起可再对下一轮。';
  _fl342Log(st, q.today, text);
  _fl342Msg = '✔ ' + text;
  return { ok: true, cost: q.feeYuan, untilDay: q.untilDay, untilTxt: q.untilTxt,
    alertCount: q.watchCount, conclusion: q.conclusion, quote: q,
    factor: finLedger342SpeedFactor('ops'), msg: _fl342Msg };
}
/* 日界/懒结算：对账好处到期提醒一次，重复调不重复记；
 * 没对过账直接返回不落键。 */
function finLedger342Tick(day) {
  var out = { ended: 0 };
  if (!_fl342HasState()) return out;
  var today = (day == null) ? _fl342Day()
    : Math.min(_fl342Day(), Math.round(_fl342Num(day, 0, 100000, _fl342Day())));
  var st = _fl342Ensure();
  if (!st) return out;
  if (st.round && today > st.round.untilDay && !st.round.notified) {
    st.round.notified = 1;
    out.ended++;
    _fl342Log(st, st.round.untilDay + 1, '月度对账核对过的账到期了，管到'
      + _fl342Date(st.round.untilDay) + '为止，各中心办事回到如常；'
      + (st.lastDay != null && today - st.lastDay < _fl342Params.cooldownDays
        ? _fl342Date(st.lastDay + _fl342Params.cooldownDays) + '之后老板可以再对一轮。'
        : '老板随时可以再对一轮。'));
  }
  return out;
}

/* ---------- 界面卡（样式自带，金额整笔摆明） ---------- */
function _fl342RowHTML(r, bold) {
  return '<div style="display:flex;justify-content:space-between;gap:10px;flex-wrap:wrap;'
    + 'padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
    + '<span style="font-size:12.5px;font-weight:' + (bold ? '800' : '700') + '">'
    + _fl342Esc(r.label)
    + '<span style="display:block;font-size:11px;color:var(--mut);font-weight:700;line-height:1.6">'
    + _fl342Esc(r.source) + '。' + _fl342Esc(r.note) + '</span></span>'
    + '<span style="font-size:13px;font-weight:800;white-space:nowrap">'
    + (r.amount == null ? '○ 暂缺' : _fl342Money(r.amount)) + '</span></div>';
}
function _fl342AlertHTML(a) {
  var mark = a.level === 'bad' ? '■ 要紧：'
    : a.level === 'warn' ? '▲ 留意：'
    : a.level === 'missing' ? '○ 暂缺：' : '● 知道：';
  return '<div style="font-size:11.5px;font-weight:700;line-height:1.8">'
    + mark + _fl342Esc(a.text) + '</div>';
}
function finLedger342CardHTML() {
  if (_fl342HasState()) finLedger342Tick();
  var v = finLedger342View();
  var q = finLedger342QuoteReconcile();
  var msg = _fl342Msg;
  _fl342Msg = '';
  var section = function (title, inner) {
    return '<div style="margin-top:12px"><div style="font-size:13.5px;font-weight:800">'
      + _fl342Esc(title) + '</div>' + inner + '</div>';
  };
  var kpi = function (label, val, sub) {
    return '<div style="flex:1 1 150px;min-width:140px;padding:8px 10px;border-radius:10px;'
      + 'border:1px solid var(--line,rgba(128,128,128,.3))">'
      + '<div style="font-size:11px;color:var(--mut);font-weight:800">' + _fl342Esc(label) + '</div>'
      + '<div style="font-size:15px;font-weight:800;white-space:nowrap">' + _fl342Esc(val) + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700;line-height:1.6">'
      + _fl342Esc(sub) + '</div></div>';
  };
  var html = '<div style="padding:12px;border-radius:12px;'
    + 'border:1px solid var(--line,rgba(128,128,128,.3))">'
    + '<div style="font-size:16px;font-weight:800">集团钱账一屏</div>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
    + _fl342Esc(v.dateTxt) + '眼下的账：钱在哪、欠谁的、净家底还剩多少，一屏摆明；'
    + '哪本账暂缺就明说、没算进净家底。股价涨了不给集团加现金，卖掉落袋才算数。</div>'
    + (msg ? '<div role="status" aria-live="polite" style="margin-top:8px;font-size:12px;font-weight:700;line-height:1.7">'
      + _fl342Esc(msg) + '</div>' : '')
    + '<div style="display:flex;gap:8px;flex-wrap:wrap;margin-top:10px">'
    + kpi('净家底（这一屏）', _fl342Money(v.net),
      v.complete ? '各行都有账可查' : v.missing.join('、') + '暂缺没算进来')
    + kpi('摆出来的钱', _fl342Money(v.assetsTotal), '现金、存款、股票与基金逐行在下面')
    + kpi('摆出来的欠款', _fl342Money(v.liabTotal), '银行贷款、公司债与两融欠款逐行在下面')
    + kpi('对账提醒', v.watchCount > 0 ? '▲ 有 ' + v.watchCount + ' 处要留意' : '● 账目齐整',
      v.lastDay != null ? '上次对账 ' + _fl342Date(v.lastDay) : '还没发起过月度对账')
    + '</div>';
  html += section('钱在哪', v.assetRows.map(function (r) { return _fl342RowHTML(r); }).join('')
    + _fl342RowHTML({ label: '摆出来的钱合计', amount: v.assetsTotal,
      source: '上面各行相加', note: v.missing.length ? '暂缺的行没算进来。' : '各行都有账可查。' }, true));
  html += section('欠谁的', v.liabRows.map(function (r) { return _fl342RowHTML(r); }).join('')
    + _fl342RowHTML({ label: '摆出来的欠款合计', amount: v.liabTotal,
      source: '上面各行相加', note: '欠款先按合同合计摆明，不把债藏起来。' }, true));
  html += section('净家底',
    '<div style="font-size:12px;font-weight:700;line-height:1.8">' + _fl342Esc(v.netTxt) + '</div>'
    + '<div style="margin-top:6px;padding:8px 10px;border-radius:10px;'
    + 'border:1px dashed var(--line,rgba(128,128,128,.45))">'
    + '<div style="font-size:12.5px;font-weight:800">创始人个人账户（不并入集团）</div>'
    + '<div style="font-size:11.5px;font-weight:700;line-height:1.8">'
    + _fl342Esc(v.personal.txt) + '</div>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">'
    + _fl342Esc(v.isolationTxt) + '</div></div>');
  html += section('对账提示',
    '<div style="font-size:12px;font-weight:800;line-height:1.8">'
    + (v.watchCount > 0 ? '▲ ' : '● ') + _fl342Esc(v.conclusionTxt) + '</div>'
    + (v.alerts.length ? v.alerts.map(_fl342AlertHTML).join('')
      : '<div style="font-size:11.5px;font-weight:700;line-height:1.8">● 没有要提醒的事。</div>'));
  var roundTxt = v.round
    ? '上次对账 ' + _fl342Date(v.round.startDay) + '，结论：'
      + (v.round.conclusion === 'clean' ? '账目齐整' : '有 ' + v.round.alertCount + ' 处要留意')
      + '；各中心心里有数到' + _fl342Date(v.round.untilDay) + '为止。'
    : '还没发起过月度对账。';
  html += section('老板亲手：发起月度对账',
    '<div style="font-size:11.5px;font-weight:700;line-height:1.8">' + _fl342Esc(roundTxt) + '</div>'
    + '<div style="font-size:11.5px;font-weight:700;line-height:1.8">财务与审计逐笔核对这一屏的钱与欠款，'
    + '审计费 ' + _fl342Money(q.feeYuan) + ' 真扣集团现金，创始人个人账户一分不动；'
    + _fl342Params.cooldownDays + ' 天内只办一次。对完给一句结论记进台账，之后 '
    + _fl342Params.benefitDays + ' 天各中心问钱的事少扯皮、办事约快百分之零点零六。</div>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">'
    + _fl342Esc(q.can
      ? '眼下可以办：对完结论会是「' + (q.conclusion === 'clean' ? '账目齐整' : '有 ' + q.watchCount + ' 处要留意')
        + '」，管到' + q.untilTxt + '为止。'
      : q.why) + '</div>'
    + '<button class="actBtn" data-fl342-reconcile="1" style="min-height:44px;padding:10px 16px;'
    + 'margin-top:8px;border-radius:10px;border:1px solid var(--line,#888);font-weight:800">'
    + '发起月度对账（审计费 ' + _fl342Money(q.feeYuan) + '）</button>');
  if (v.log.length) {
    html += section('对账台账', v.log.slice(0, 3).map(function (x) {
      return '<div style="font-size:11.5px;font-weight:700;line-height:1.8">'
        + _fl342Esc(_fl342Date(x.day)) + ' · ' + _fl342Esc(x.text) + '</div>';
    }).join(''));
  }
  html += '</div>';
  return html;
}
function _fl342Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function finLedger342Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _fl342Msg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  root.querySelectorAll('[data-fl342-reconcile]').forEach(function (b) {
    b.addEventListener('click', function () {
      var q = finLedger342QuoteReconcile();
      if (!q.can) { done(q.why + '钱一分没动。'); return; }
      if (!_fl342Confirm('亲手发起月度对账，审计费 ' + _fl342Money(q.feeYuan)
        + ' 真扣集团现金，创始人个人账户一分不动；对完给一句结论记进台账，确认吗？')) return;
      var r = finLedger342Reconcile();
      done(r && r.msg);
    });
  });
}
/* 资本页挂载：把集团钱账一屏卡摆到创始人一屏总览附近，
 * 打开时先补跑到期提醒，按钮点完重画。 */
function finLedger342Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  try { finLedger342Tick(); } catch (e) {}
  var card = document.createElement('div');
  card.innerHTML = '<div id="finLedger342Box"></div>';
  if (el.insertBefore && el.firstChild) el.insertBefore(card, el.firstChild);
  else if (el.appendChild) el.appendChild(card);
  else return;
  var box = card.querySelector ? card.querySelector('#finLedger342Box') : null;
  if (!box) return;
  var draw = function () {
    box.innerHTML = finLedger342CardHTML();
    finLedger342Bind(box, draw);
  };
  draw();
}
