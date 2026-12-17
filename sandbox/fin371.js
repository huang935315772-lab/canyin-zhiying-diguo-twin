/* ================= 钱够不够周转（sandbox/fin371.js）v3.71 =================
 * 财务一屏看清周转：账上现金、近三十天已记的进出、货款
 * 应付到期压力、贷款还剩多少哪天到期、工资税款房租水电
 * 利息近三十天已记多少，照最近进出算现金大约能撑多少
 * 天；老板还能亲手提前还一笔贷款本金。
 *   ① 只读现账，不替任何一本账落种子：现金与欠款总额读
 *      GAME.state.money.cash / loan；近三十天进出读流水
 *      日汇总 journalDaily 的 inC/outC 与 byAcct（labor
 *      工资、tax 税款、rent 房租、util 水电燃气、
 *      interest 利息的已记支出）；货款应付读中央厨房
 *      GAME.state.kitchen.supply.payables（state 不是
 *      「已付」、amount、dueDay、supName、lateFee）；
 *      银行贷款读 GAME.state.bank.bankLoans（status 为
 *      active/overdue、balance、rate、dueDay、schedule
 *      分期）；经营贷读 GAME.state.money.loans 里 kind
 *      为 op385 的余额与利率（没写到期日子，照实说）；
 *      代扣待缴的税与欠其他股东的分红读
 *      GAME.state.capital.taxPayableC / payablesC（分）。
 *      哪本账还没摆上桌就明说暂缺，不拿零冒充、不编数。
 *      本月损益那本账（finMonthPL）打开会给估值账落种
 *      子，本卡只看不动它，工资税款改读流水已记支出。
 *   ② 能撑多少天照实拆开摆：近三十天有账的日子里平均
 *      每天净出多少，现金除以这个数就是大约能撑的天
 *      数；没记账的日子没算进去，话说在明处。进比出
 *      多就直说照最近进出现金不靠存量硬撑。未来三十天
 *      已摆在桌上的到期要付（货款应付到期与逾期、贷款
 *      分期与到期本金）另摆一笔对现金，工资房租等还没
 *      摆上桌的没算进去，也说在明处。公司值多少钱和账
 *      上能花的现金是两回事，这里只看现金；老板个人账
 *      户的钱不在这里，两边不混。
 *   ③ 亲手动作：提前还一笔贷款本金，一回 ¥50,000，
 *      这笔欠得比这少就整笔还清。银行贷款走银行原有
 *      的还款出口 bankRepayLoan（现金、贷款余额、欠款
 *      总额、分期一处办清，抵押与银团一年内提前还的
 *      费用照银行规矩），经营贷走 GAME.mut.money.repay
 *      （先抵经营贷、现金与欠款总额只动一次）；本卡不
 *      另扣一遍钱、不另造好处，利息往后少付多少由贷款
 *      自己的规矩说了算。同一笔贷款隔七天再还下一回。
 *      没认出这笔贷款、还款的门还没开、隔的日子没到、
 *      公司现金不够连费用一起付，一律整笔不动——不扣
 *      钱、不落键、不留半张凭证。还完留单号凭证并记
 *      还时这笔还剩多少，方便回看对照。
 *   ④ 回看近一个月提前还款记录：近一个月还过几回、本
 *      金多少、费用多少、每回还时还剩多少眼下还剩多
 *      少，摆在一起对照；没还过就明说。
 * 状态挂 GAME.state.cross.fin371（随全量克隆进存档，格
 * 式仍为 1），懒种子：只看卡、看周转都不落键，第一次
 * 真还款才落键；旧档没有这一格照常打开，开局零变化。
 * 读档清洗只认白名单字段：记录须种类对、贷款认得出样
 * 子、金额在一回上限之内、费用合规矩（经营贷不收费、
 * 银行贷款费用照银行规矩的费率封顶）、还后余额正好是
 * 还前减本金、单号样子对且单号里的日子与记录日子对得
 * 上、日子不在往后，重复单号只留一笔；现账摆在桌上却
 * 认不出这笔贷款的记录不留，同一笔贷款挨得比七天还近
 * 的后到记录不留；先按日子新旧排好再留最近六十笔，流
 * 水里对得上这笔还款的先留（银行贷款认摘要「偿还银行
 * 贷款」、经营贷认科目 loan_out 与摘要「偿还贷款」，
 * 金额与日子都对得上，流水一笔只认一笔记录），假记录
 * 挤不掉真记录；每笔贷款上回还款日子与次数一律由留下
 * 录现算，单独塞进来的假日子不算数、堵不了真还款。文
 * 案只写游戏世界里的事，日期一律年月日，按钮不小于
 * 44px、带字带形，深玻璃面板浮在城市之上。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 org370.js、hqsplit370.js 之后，
 *     且在 store.js、ledger.js、bank/bank.js 之后（现
 *     账与还款出口都守卫读取，未拼入也不报错：读不到
 *     明说暂缺，还款会被婉拒、零副作用）；
 *   - 挂载：财务相关页面照同款加独立容器一行：
 *       var _fin371Box = document.createElement('div');
 *       _fin371Box.id = 'fin371Box'; B.appendChild(_fin371Box);
 *       try { if (typeof fin371Mount === 'function')
 *         fin371Mount(_fin371Box); } catch (e) {}
 *     或摆 fin371CardHTML() 后 fin371Bind(box, 重画函数)
 *     绑按钮。只读数据调 fin371View()，动作调
 *     fin371Repay(贷款key)（key 见 View 的 loans[].key，
 *     经营贷为 'op385'、银行贷款为 'bank:' 加贷款号），
 *     或统一走 fin371Act('repay', 贷款key)；
 *   - 日界：不需要。近三十天进出、到期压力、隔的日子
 *     都是看卡时按日子现算；
 *   - 读档后调 fin371Restore(存档里的 cross.fin371，旧
 *     档传 undefined 清残留)，与其它卡的 Restore 同处调
 *     用。
 * 函数名查重：fin371 / _fin371 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。 */
var _fin371Params = {
  repayChunkYuan: 50000, /* 一回提前还这么多本金，欠得少整笔还清 */
  repayCoolDays: 7,      /* 同一笔贷款隔这么久再还下一回 */
  windowDays: 30,        /* 近三十天进出与回看近一个月 */
  entryCap: 60,          /* 还款记录留最近这么多笔 */
  dueSoonDays: 7,        /* 货款应付一周内到期单列 */
};
var _fin371Msg = '';

/* ---------- 小工具 ---------- */
function _fin371Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>\"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _fin371Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _fin371Day() {
  try {
    var d = +GAME.state.time.day;
    if (isFinite(d) && d >= 1 && d <= 100000) return Math.floor(d);
  } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _fin371Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _fin371Ymd(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
}
function _fin371Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _fin371State() {
  try {
    return (typeof GAME !== 'undefined' && GAME && GAME.state &&
      typeof GAME.state === 'object') ? GAME.state : null;
  } catch (e) { return null; }
}
function _fin371Cash() {
  var st = _fin371State();
  var c = st && st.money ? st.money.cash : null;
  return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
}
function _fin371Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _fin371Msg = msg;
  return r;
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
/* 近三十天已记进出：读流水日汇总；账还没摆上桌返回
 * null 明说暂缺，本卡不替它落种子。 */
function _fin371Flow(today) {
  var st = _fin371State();
  var jd = st && st.money ? st.money.journalDaily : null;
  if (!jd || typeof jd !== 'object' || Array.isArray(jd)) return null;
  var P = _fin371Params;
  var inC = 0, outC = 0, recordedDays = 0;
  var rigidC = { labor: 0, tax: 0, rent: 0, util: 0, interest: 0 };
  Object.keys(jd).slice(0, 20000).forEach(function (k) {
    var day = +k;
    if (!isFinite(day) || day <= today - P.windowDays || day > today) return;
    var rec = jd[k];
    if (!rec || typeof rec !== 'object') return;
    recordedDays++;
    inC += Math.round(_fin371Num(rec.inC, 0, 1e14, 0));
    outC += Math.round(_fin371Num(rec.outC, 0, 1e14, 0));
    var ba = rec.byAcct && typeof rec.byAcct === 'object' ? rec.byAcct : {};
    Object.keys(rigidC).forEach(function (acct) {
      var v = ba[acct];
      if (typeof v === 'number' && isFinite(v)) {
        rigidC[acct] += Math.max(0, Math.round(-v));
      } else if (v && typeof v === 'object') {
        rigidC[acct] += Math.round(_fin371Num(v.outC, 0, 1e14, 0));
      }
    });
  });
  var rigid = {};
  Object.keys(rigidC).forEach(function (acct) {
    rigid[acct] = Math.round(rigidC[acct] / 100);
  });
  return {
    recordedDays: recordedDays,
    inYuan: Math.round(inC / 100), outYuan: Math.round(outC / 100),
    netYuan: Math.round((inC - outC) / 100), rigid: rigid,
  };
}
/* 货款应付：读中央厨房应付账；还没摆上桌返回 null。 */
function _fin371Payables(today) {
  var st = _fin371State();
  var list = st && st.kitchen && st.kitchen.supply
    ? st.kitchen.supply.payables : null;
  if (!Array.isArray(list)) return null;
  var P = _fin371Params;
  var rows = [];
  list.slice(0, 20000).forEach(function (p) {
    if (!p || typeof p !== 'object' || p.state === '已付') return;
    var amount = Math.round(_fin371Num(p.amount, 0, 1e12, 0));
    if (!(amount > 0)) return;
    var lateFee = Math.max(0, Math.round(_fin371Num(p.lateFee, 0, 1e12, 0)));
    var dueDay = (typeof p.dueDay === 'number' && isFinite(p.dueDay) &&
      p.dueDay >= 1 && p.dueDay <= 100000) ? Math.floor(p.dueDay) : null;
    rows.push({
      id: String(p.id || ''), supName: String(p.supName || '供应商').slice(0, 40),
      amountYuan: amount + lateFee, lateFeeYuan: lateFee,
      dueDay: dueDay, dueTxt: dueDay == null ? '' : _fin371Date(dueDay),
      dueInDays: dueDay == null ? null : dueDay - today,
      state: String(p.state || '待付').slice(0, 20),
    });
  });
  rows.sort(function (a, b) {
    var da = a.dueDay == null ? 999999 : a.dueDay;
    var db = b.dueDay == null ? 999999 : b.dueDay;
    return da !== db ? da - db : b.amountYuan - a.amountYuan;
  });
  var sum = function (f) {
    return rows.filter(f).reduce(function (n, r) { return n + r.amountYuan; }, 0);
  };
  return {
    count: rows.length, totalYuan: sum(function () { return true; }),
    overdueYuan: sum(function (r) { return r.dueInDays != null && r.dueInDays < 0; }),
    overdueCount: rows.filter(function (r) {
      return r.dueInDays != null && r.dueInDays < 0;
    }).length,
    weekYuan: sum(function (r) {
      return r.dueInDays != null && r.dueInDays >= 0 && r.dueInDays <= P.dueSoonDays;
    }),
    monthYuan: sum(function (r) {
      return r.dueInDays != null && r.dueInDays <= P.windowDays;
    }),
    noDateCount: rows.filter(function (r) { return r.dueDay == null; }).length,
    nearest: rows.length ? rows[0] : null,
    rows: rows.slice(0, 6),
  };
}
function _fin371BankName(bankId) {
  try {
    if (typeof bankById === 'function') {
      var prof = bankById(bankId);
      if (prof && prof.name) return String(prof.name);
    }
  } catch (e) {}
  return '银行';
}
function _fin371KindLabel(kind) {
  return {
    mortgage: '抵押贷款', synd: '银团贷款', acq: '并购贷款',
    green: '绿色项目贷款', payfin: '供应商付款融资',
    factor: '保理追索款', credit: '信用贷款', business: '经营贷款',
  }[kind] || '银行贷款';
}
/* 贷款一处算清：银行贷款逐笔、经营贷合一笔、其余欠款
 * （欠款总额减去上面认得出的）单独摆、到期日子暂缺。
 * 卡面与还款都认这一份。 */
function _fin371Loans(today) {
  var st = _fin371State();
  var P = _fin371Params;
  var bankList = st && st.bank && typeof st.bank === 'object' &&
    !Array.isArray(st.bank) ? st.bank.bankLoans : null;
  var bankKnown = Array.isArray(bankList);
  var rows = [];
  var bankTotal = 0, dueMonth = 0;
  if (bankKnown) {
    bankList.slice(0, 20000).forEach(function (ln) {
      if (!ln || typeof ln !== 'object' || !ln.id) return;
      if (ln.status !== 'active' && ln.status !== 'overdue') return;
      var balance = Math.round(_fin371Num(ln.balance, 0, 1e12, 0));
      if (!(balance > 0)) return;
      bankTotal += balance;
      var dueDay = (typeof ln.dueDay === 'number' && isFinite(ln.dueDay) &&
        ln.dueDay >= 1 && ln.dueDay <= 100000) ? Math.floor(ln.dueDay) : null;
      var next = null, instMonth = 0, hasSchedule = false;
      if (Array.isArray(ln.schedule)) {
        ln.schedule.slice(0, 1000).forEach(function (inst) {
          if (!inst || (inst.status !== '待付' && inst.status !== '逾期')) return;
          var amt = Math.round(_fin371Num(inst.amt, 0, 1e12, 0));
          var idue = (typeof inst.dueDay === 'number' && isFinite(inst.dueDay))
            ? Math.floor(inst.dueDay) : null;
          if (!(amt > 0) || idue == null) return;
          hasSchedule = true;
          if (idue <= today + P.windowDays) instMonth += amt;
          if (!next || idue < next.dueDay) {
            next = { amtYuan: amt, dueDay: idue, dueTxt: _fin371Date(idue),
              overdue: inst.status === '逾期' || idue < today };
          }
        });
      }
      var rowDueMonth = hasSchedule ? instMonth
        : (dueDay != null && dueDay <= today + P.windowDays ? balance : 0);
      dueMonth += rowDueMonth;
      rows.push({
        key: 'bank:' + String(ln.id), loanId: String(ln.id), source: 'bank',
        label: _fin371BankName(ln.bankId) + _fin371KindLabel(String(ln.kind || '')),
        kind: String(ln.kind || ''), balanceYuan: balance,
        ratePct: (typeof ln.rate === 'number' && isFinite(ln.rate) && ln.rate > 0)
          ? Math.round(Math.min(ln.rate, 1) * 10000) / 100 : null,
        dueDay: dueDay, dueTxt: dueDay == null ? '' : _fin371Date(dueDay),
        overdue: ln.status === 'overdue' || (dueDay != null && dueDay < today),
        nextInst: next, dueMonthYuan: rowDueMonth,
        takenDay: (typeof ln.takenDay === 'number' && isFinite(ln.takenDay))
          ? Math.floor(ln.takenDay) : null,
      });
    });
  }
  var opList = st && st.money ? st.money.loans : null;
  var opKnown = Array.isArray(opList);
  var opTotal = 0, opCount = 0, opRate = null;
  if (opKnown) {
    opList.slice(0, 20000).forEach(function (ln) {
      if (!ln || ln.kind !== 'op385') return;
      var balance = Math.round(_fin371Num(ln.balance, 0, 1e12, 0));
      if (!(balance > 0)) return;
      opTotal += balance; opCount++;
      if (typeof ln.rate === 'number' && isFinite(ln.rate) && ln.rate > 0) {
        opRate = Math.min(ln.rate, 1);
      }
    });
  }
  if (opTotal > 0) {
    rows.push({
      key: 'op385', loanId: '', source: 'op385',
      label: '经营贷' + (opCount > 1 ? '（' + opCount + '笔合看）' : ''),
      kind: 'op385', balanceYuan: opTotal,
      ratePct: opRate == null ? null : Math.round(opRate * 10000) / 100,
      dailyInterestYuan: opRate == null ? null
        : Math.round(opTotal * opRate / 365),
      dueDay: null, dueTxt: '', overdue: false, nextInst: null,
      dueMonthYuan: 0, takenDay: null,
    });
  }
  rows.sort(function (a, b) {
    if (a.overdue !== b.overdue) return a.overdue ? -1 : 1;
    var da = a.dueDay == null ? 999999 : a.dueDay;
    var db = b.dueDay == null ? 999999 : b.dueDay;
    return da !== db ? da - db : b.balanceYuan - a.balanceYuan;
  });
  var loanTotal = st && st.money && typeof st.money.loan === 'number' &&
    isFinite(st.money.loan) ? Math.round(st.money.loan) : null;
  var knownTotal = bankTotal + opTotal;
  /* 银行或经营贷的账暂缺时，其余欠款算不准，先不摆 */
  var otherYuan = (loanTotal == null || !bankKnown || !opKnown)
    ? null : loanTotal - knownTotal;
  return {
    rows: rows, bankKnown: bankKnown, opKnown: opKnown,
    bankTotalYuan: bankKnown ? bankTotal : null,
    opTotalYuan: opKnown ? opTotal : null,
    loanTotalYuan: loanTotal,
    otherYuan: otherYuan != null && otherYuan > 0 ? otherYuan : 0,
    otherMismatch: otherYuan != null && otherYuan < 0,
    dueMonthYuan: dueMonth,
  };
}
/* 代扣待缴的税与欠其他股东的分红：资本账还没摆上桌
 * 返回 null 明说暂缺。 */
function _fin371Capital() {
  var st = _fin371State();
  var cap = st ? st.capital : null;
  if (!cap || typeof cap !== 'object' || Array.isArray(cap)) return null;
  var read = function (v) {
    return (typeof v === 'number' && isFinite(v))
      ? Math.max(0, Math.round(v / 100)) : null;
  };
  return { taxYuan: read(cap.taxPayableC), dividendYuan: read(cap.payablesC) };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _fin371HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.fin371 &&
      typeof GAME.state.cross.fin371 === 'object' &&
      !Array.isArray(GAME.state.cross.fin371));
  } catch (e) { return false; }
}
function _fin371Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, loans: {}, entries: [] };
}
/* 下一张单号的序号：至多九位。旧记录序号顶到九位上限
 * 时，挑一个眼下记录没占用的小序号，单号样子始终认得
 * 出，冷却记录不会因为序号太长被清洗丢掉。 */
function _fin371NextSeq(st0) {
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
/* 银行提前还款费用率照银行规矩读；清洗认的费用上限跟
 * 着这条规矩走（至少千分之五、至多百分之五），银行改
 * 了费率，真还款记录也不会因为费用超旧上限被清洗丢掉、
 * 冷却失效。费率离谱（负数或超百分之五）时还款先拒绝，
 * 不扣款。 */
function _fin371BankFeeRate() {
  try {
    if (typeof BANK_PARAMS !== 'undefined' &&
        typeof BANK_PARAMS.mortgageEarlyFeeRate === 'number' &&
        isFinite(BANK_PARAMS.mortgageEarlyFeeRate)) {
      return BANK_PARAMS.mortgageEarlyFeeRate;
    }
  } catch (e) {}
  return null;
}
function _fin371FeeCapRate() {
  var rate = _fin371BankFeeRate();
  return rate == null ? 0.005 : Math.max(0.005, Math.min(0.05, rate));
}
/* 流水里对得上这笔还款的记录：日子、金额都对得上，摘要
 * 是还款出口写下的那句。清洗留记录时这类先留。流水整
 * 本扫，不先截断，前面堆多少别的流水也挤不掉这笔凭证。 */
function _fin371JournalVerified() {
  var hits = [];
  var st = _fin371State();
  var journal = st && st.money ? st.money.journal : null;
  if (!Array.isArray(journal)) return hits;
  journal.forEach(function (e) {
    if (!e || typeof e !== 'object') return;
    var memo = String(e.memo || '');
    var source = memo.indexOf('偿还银行贷款') >= 0 ? 'bank'
      : (memo.indexOf('偿还贷款') >= 0 && e.acct === 'loan_out') ? 'op385'
      : '';
    if (!source) return;
    hits.push({
      source: source, day: Math.floor(_fin371Num(e.day, 0, 100000, 0)),
      amountYuan: Math.round(-_fin371Num(e.amountC, -1e14, 0, 0) / 100),
    });
  });
  return hits;
}
/* 现账里认得出的贷款key：银行贷款不论还清没有都留在
 * 账上，经营贷同理。账还没摆上桌的那一类返回 null，
 * 清洗时不拿它卡记录。 */
function _fin371KnownLoanKeys() {
  var st = _fin371State();
  var bank = null, op = null;
  if (st && st.bank && Array.isArray(st.bank.bankLoans)) {
    bank = Object.create(null);
    st.bank.bankLoans.forEach(function (ln) {
      if (ln && ln.id) bank['bank:' + String(ln.id)] = true;
    });
  }
  if (st && st.money && Array.isArray(st.money.loans)) {
    op = st.money.loans.some(function (ln) {
      return ln && ln.kind === 'op385';
    });
  }
  return { bank: bank, op: op };
}
/* 坏档清洗：只认白名单字段。记录须种类对、贷款样子认得
 * 出、金额在一回上限之内、费用合规矩、还后余额正好是
 * 还前减本金、单号样子对（序号至多九位，太长的单号不
 * 认，免得序号撑爆、冷却失效连点重复扣款）且单号里的
 * 日子与记录日子对得上、日子不在往后。合格记录先全筛
 * 出来再排新旧截断，前面堆多少垃圾也挤不掉真记录；重
 * 复单号在流水验真排序之后才去重，同单号优先留流水对
 * 得上的那笔，假记录劫持不了真记录。先排好新旧再留最
 * 近六十笔；每笔贷款上回还款日子与次数由留下的记录现
 * 算，单独塞的假日子不算数。只清洗已有状态，不给旧档
 * 添格。 */
function _fin371Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _fin371Day();
  var hits = _fin371JournalVerified();
  var known = _fin371KnownLoanKeys();
  var entries = [];
  (Array.isArray(st.entries) ? st.entries : [])
    .forEach(function (o) {
      if (!o || typeof o !== 'object' || Array.isArray(o)) return;
      if (o.kind !== 'repay') return;
      var loanKey = String(o.loanKey || '');
      if (!/^(op385|bank:[A-Za-z0-9_-]{1,40})$/.test(loanKey)) return;
      /* 现账摆在桌上却认不出这笔贷款的记录不留 */
      if (loanKey === 'op385' ? known.op === false
        : known.bank && !known.bank[loanKey]) return;
      var amount = Math.round(_fin371Num(o.amountYuan, 0, 1e12, 0));
      if (!(amount >= 1) || amount > _fin371Params.repayChunkYuan) return;
      var fee = Math.round(_fin371Num(o.feeYuan, 0, 1e12, 0));
      if (loanKey === 'op385' ? fee !== 0
        : fee > Math.ceil(amount * _fin371FeeCapRate())) return;
      var before = Math.round(_fin371Num(o.balanceBeforeYuan, 0, 1e12, 0));
      var after = Math.round(_fin371Num(o.balanceAfterYuan, 0, 1e12, 0));
      if (before < amount || after !== before - amount) return;
      var day = Math.round(_fin371Num(o.day, 0, 100000, 0));
      if (!(day >= 1) || day > today) return;
      var docNo = String(o.docNo || '');
      var m = /^HK-(\d{8})-(\d{3,9})$/.exec(docNo);
      if (!m || m[1] !== _fin371Ymd(day)) return;
      entries.push({
        id: 'fin371-' + (+m[2]), docNo: docNo, kind: 'repay',
        loanKey: loanKey, amountYuan: amount, feeYuan: fee, day: day,
        balanceBeforeYuan: before, balanceAfterYuan: after,
        seqNo: +m[2], verified: false,
      });
    });
  /* 流水一笔只认一笔记录：按单号先后认领，同额同日的
   * 假记录抢不到真记录那笔流水；同单号两笔都合样子时，
   * 还后余额与这笔贷款眼下还剩多少对得上的先认领（眼下
   * 余额只会比还后更少，多出来就是冒充别的贷款），假记
   * 录劫持不了真记录。 */
  var balNow = Object.create(null), opBalNow = null;
  (function () {
    var stNow = _fin371State();
    if (stNow && stNow.bank && Array.isArray(stNow.bank.bankLoans)) {
      stNow.bank.bankLoans.forEach(function (ln) {
        if (ln && ln.id) {
          balNow[String(ln.id)] =
            Math.round(_fin371Num(ln.balance, 0, 1e12, 0));
        }
      });
    }
    if (stNow && stNow.money && Array.isArray(stNow.money.loans)) {
      opBalNow = 0;
      stNow.money.loans.forEach(function (ln) {
        if (ln && ln.kind === 'op385') {
          opBalNow += Math.round(_fin371Num(ln.balance, 0, 1e12, 0));
        }
      });
    }
  })();
  var claimScore = function (e) {
    if (e.loanKey === 'op385') {
      return opBalNow == null ? 1
        : e.balanceAfterYuan === opBalNow ? 2 : 1;
    }
    var cur = balNow[e.loanKey.slice(5)];
    if (cur == null) return 1;
    return cur === e.balanceAfterYuan ? 2
      : cur < e.balanceAfterYuan ? 1 : 0;
  };
  entries.slice().sort(function (a, b) {
    if (a.seqNo !== b.seqNo) return a.seqNo - b.seqNo;
    return claimScore(b) - claimScore(a);
  })
    .forEach(function (e) {
      var source = e.loanKey === 'op385' ? 'op385' : 'bank';
      var total = e.amountYuan + e.feeYuan;
      for (var i = 0; i < hits.length; i++) {
        if (hits[i].source === source && hits[i].day === e.day &&
            hits[i].amountYuan === total) {
          hits.splice(i, 1);
          e.verified = true;
          break;
        }
      }
    });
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
  /* 同一笔贷款真还款隔七天才有下一回，挨得太近的后到
   * 记录不留；流水对得上的先留，假记录挤不掉真记录。 */
  var kept = [];
  entries.forEach(function (e) {
    if (kept.length >= _fin371Params.entryCap) return;
    var clash = kept.some(function (k) {
      return k.loanKey === e.loanKey &&
        Math.abs(k.day - e.day) < _fin371Params.repayCoolDays;
    });
    if (!clash) kept.push(e);
  });
  entries = kept;
  entries.sort(function (a, b) {
    if (b.day !== a.day) return b.day - a.day;
    return b.seqNo - a.seqNo;
  });
  var loanRecs = {};
  var seq = 0;
  entries.forEach(function (e) {
    seq = Math.max(seq, e.seqNo);
    var rec = loanRecs[e.loanKey] ||
      (loanRecs[e.loanKey] = { loanKey: e.loanKey, lastRepayDay: 0, repayCount: 0 });
    rec.repayCount++;
    if (e.day > rec.lastRepayDay) rec.lastRepayDay = e.day;
  });
  return {
    v: 1, seq: seq,
    engagedDay: Math.min(today,
      Math.round(_fin371Num(st.engagedDay, 0, 100000, 0))),
    loans: loanRecs, entries: entries,
  };
}
function _fin371Peek() {
  if (!_fin371HasState()) return null;
  try {
    var clean = _fin371Clean(GAME.state.cross.fin371);
    if (clean) GAME.state.cross.fin371 = clean;
    return clean;
  } catch (e) { return null; }
}
function _fin371Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_fin371HasState()) GAME.state.cross.fin371 = _fin371Blank(_fin371Day());
  return _fin371Peek();
}
/* 读档后以存档为准：传存档里的 fin371，旧档传
 * undefined 删掉残留，不串档。 */
function fin371Restore(saved) {
  if (arguments.length === 0) return _fin371Peek();
  _fin371Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.fin371 = _fin371Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.fin371;
  }
  return _fin371Peek();
}

/* ---------- 回看对照：还时还剩对眼下还剩 ---------- */
function _fin371LoanLabel(loanKey, loans) {
  if (loanKey === 'op385') return '经营贷';
  var row = loans.rows.filter(function (r) { return r.key === loanKey; })[0];
  return row ? row.label : '银行贷款';
}
function _fin371BalanceNow(loanKey, loans) {
  var row = loans.rows.filter(function (r) { return r.key === loanKey; })[0];
  if (row) return row.balanceYuan;
  if (loanKey === 'op385') return loans.opKnown ? 0 : null;
  return loans.bankKnown ? 0 : null;
}
function _fin371EntryView(e, loans) {
  var label = _fin371LoanLabel(e.loanKey, loans);
  var now = _fin371BalanceNow(e.loanKey, loans);
  var text = _fin371Date(e.day) + '提前还了' + label + '本金' +
    _fin371Money(e.amountYuan) +
    (e.feeYuan > 0 ? '，另付费用' + _fin371Money(e.feeYuan) : '') +
    '（单号 ' + e.docNo + '），还时这笔还剩' +
    _fin371Money(e.balanceBeforeYuan) + '，还完剩' +
    _fin371Money(e.balanceAfterYuan);
  if (now == null) {
    text += '；眼下这笔的账暂缺，变化先对照不了。';
  } else if (now === 0) {
    text += '，眼下这笔已经不在欠款里了。';
  } else {
    text += '，眼下还剩' + _fin371Money(now) + '。';
  }
  return {
    docNo: e.docNo, loanKey: e.loanKey, label: label,
    amountYuan: e.amountYuan, feeYuan: e.feeYuan,
    day: e.day, dateTxt: _fin371Date(e.day),
    balanceBeforeYuan: e.balanceBeforeYuan,
    balanceAfterYuan: e.balanceAfterYuan, balanceNowYuan: now,
    text: text,
  };
}

/* ---------- 只读现状 ---------- */
function fin371View() {
  var P = _fin371Params;
  var today = _fin371Day();
  var cash = _fin371Cash();
  var flow = _fin371Flow(today);
  var pay = _fin371Payables(today);
  var loans = _fin371Loans(today);
  var cap = _fin371Capital();
  var st = _fin371Peek();
  var missing = [];
  if (cash == null) missing.push('公司现金的账还没对上，账上能花多少先看不了。');
  if (!flow) {
    missing.push('近三十天进出的账暂缺，进了多少出了多少先看不了，不拿零冒充。');
  } else if (!flow.recordedDays) {
    missing.push('近三十天没记到进出，现金能撑多少天先算不了，不编日子。');
  }
  if (!pay) {
    missing.push('货款应付的账暂缺，要付给供应商的钱到期压力先看不了，不拿零冒充。');
  } else if (pay.noDateCount > 0) {
    missing.push('有' + pay.noDateCount +
      '笔货款应付认不出到期日子，到期日子暂缺，没算进到期压力里。');
  }
  if (!loans.bankKnown) {
    missing.push('银行贷款的账暂缺，欠银行多少、哪天到期先看不了，不拿零冒充。');
  }
  if (!cap) {
    missing.push('代扣待缴的税与欠其他股东的分红这两笔账暂缺，先看不了。');
  }
  if (loans.otherMismatch) {
    missing.push('欠款总额比上面认得出的几笔还少，账还没对齐，其余欠款先不摆。');
  }
  /* 能撑多少天：有账的日子平均每天净出多少，现金除以它 */
  var runway = { days: null, burnPerDayYuan: null, text: '' };
  if (cash == null) {
    runway.text = '公司现金还没对上，能撑多少天先算不了。';
  } else if (cash <= 0) {
    /* 现金已为负（或见底）明说撑不到，不给负天数 */
    runway.days = 0;
    if (flow && flow.recordedDays && flow.netYuan < 0) {
      runway.burnPerDayYuan =
        Math.max(1, Math.round(-flow.netYuan / flow.recordedDays));
    }
    runway.text = cash < 0
      ? '账上现金已经是' + _fin371Money(cash) +
        '，现金已为负，眼下就撑不到，得先把现金补回来再谈周转。'
      : '账上现金已经见底，眼下就撑不到，得先把现金补回来再谈周转。';
  } else if (!flow || !flow.recordedDays) {
    runway.text = '近三十天进出暂缺，能撑多少天先算不了；等流水记上几天，这里照实算。';
  } else if (flow.netYuan >= 0) {
    runway.text = '近三十天有账的' + flow.recordedDays + '天里进了' +
      _fin371Money(flow.inYuan) + '、出了' + _fin371Money(flow.outYuan) +
      '，进比出多' + _fin371Money(flow.netYuan) +
      '；照最近这个进出，现金不靠存量硬撑。没记账的日子没算进去。';
  } else {
    var burn = Math.max(1, Math.round(-flow.netYuan / flow.recordedDays));
    runway.burnPerDayYuan = burn;
    runway.days = Math.max(0, Math.floor(cash / burn));
    runway.text = '近三十天有账的' + flow.recordedDays + '天里进了' +
      _fin371Money(flow.inYuan) + '、出了' + _fin371Money(flow.outYuan) +
      '，平均每天净出' + _fin371Money(burn) + '；账上现金' +
      _fin371Money(cash) + '照这个进出大约能撑' + runway.days +
      '天。没记账的日子没算进去，往后进出变了，天数跟着变。';
  }
  /* 未来三十天已摆在桌上的到期要付对现金 */
  var dueMonthKnown = (pay ? pay.monthYuan : 0) + loans.dueMonthYuan;
  var dueParts = [];
  if (pay) dueParts.push('货款应付' + _fin371Money(pay.monthYuan));
  dueParts.push('贷款到期与分期' + _fin371Money(loans.dueMonthYuan));
  var dueText = '未来三十天已摆在桌上的到期要付' +
    _fin371Money(dueMonthKnown) + '（' + dueParts.join('、') + '）' +
    (cash == null ? '，公司现金还没对上，盖不盖得住先看不了。'
      : dueMonthKnown <= cash
        ? '，账上现金' + _fin371Money(cash) + '盖得住，还剩' +
          _fin371Money(cash - dueMonthKnown) + '。'
        : '，账上现金' + _fin371Money(cash) + '还差' +
          _fin371Money(dueMonthKnown - cash) + '，得提前筹钱。') +
    '工资、房租这些还没摆上桌的没算进去' +
    (!pay || !loans.bankKnown ? '，暂缺的那几笔也没算进去' : '') + '。';
  var loanRows = loans.rows.map(function (r) {
    var rec = st && st.loans ? st.loans[r.key] : null;
    var lastDay = rec ? rec.lastRepayDay : 0;
    var nextDay = lastDay ? lastDay + P.repayCoolDays : 0;
    var chunk = Math.min(P.repayChunkYuan, r.balanceYuan);
    var fee = _fin371FeeEst(r, chunk, today);
    var canRepay = !(nextDay > today) && cash != null && cash >= chunk + fee &&
      _fin371ExitReady(r);
    return {
      key: r.key, loanId: r.loanId, source: r.source, label: r.label,
      kind: r.kind, balanceYuan: r.balanceYuan, ratePct: r.ratePct,
      dailyInterestYuan: r.dailyInterestYuan || null,
      dueDay: r.dueDay, dueTxt: r.dueTxt, overdue: r.overdue,
      nextInst: r.nextInst, dueMonthYuan: r.dueMonthYuan,
      chunkYuan: chunk, feeEstYuan: fee,
      repayCount: rec ? rec.repayCount : 0,
      lastRepayDay: lastDay,
      lastRepayTxt: lastDay ? _fin371Date(lastDay) : '',
      nextRepayDay: nextDay,
      nextRepayTxt: nextDay > today ? _fin371Date(nextDay) : '',
      canRepay: canRepay,
      repayWhy: nextDay > today
        ? '上回刚在' + _fin371Date(lastDay) + '还过，' +
          _fin371Date(nextDay) + '之后再还'
        : !_fin371ExitReady(r) ? '还款的门还没开，先不还'
        : cash == null ? '公司现金还没对上，先不还'
        : cash < chunk + fee
          ? '还这回要' + _fin371Money(chunk + fee) + '，现金不够，先缓一缓'
          : '现在就可以还',
    };
  });
  var entries = st ? st.entries.map(function (e) {
    return _fin371EntryView(e, loans);
  }) : [];
  var recent = entries.filter(function (e) {
    return e.day > today - P.windowDays && e.day <= today;
  });
  var recentPrincipal = recent.reduce(function (n, e) {
    return n + e.amountYuan;
  }, 0);
  var recentFee = recent.reduce(function (n, e) { return n + e.feeYuan; }, 0);
  var reviewText = recent.length
    ? '近一个月提前还过' + recent.length + '回，本金一共' +
      _fin371Money(recentPrincipal) +
      (recentFee > 0 ? '，费用' + _fin371Money(recentFee) : '') +
      '；每回还时还剩多少、眼下还剩多少都在下面对照。'
    : '近一个月还没提前还过贷款；现金宽裕、哪笔利息压得重，就先还哪笔。';
  var text = '公司现金眼下' + (cash == null ? '暂缺' : _fin371Money(cash)) +
    '，欠款一共' +
    (loans.loanTotalYuan == null ? '暂缺' : _fin371Money(loans.loanTotalYuan)) +
    '。' + runway.text;
  return {
    known: cash != null, day: today, dateTxt: _fin371Date(today),
    cashYuan: cash, chunkYuan: P.repayChunkYuan,
    flow: flow, runway: runway,
    payables: pay, loans: loanRows,
    loanTotalYuan: loans.loanTotalYuan,
    bankTotalYuan: loans.bankTotalYuan, opTotalYuan: loans.opTotalYuan,
    otherYuan: loans.otherYuan,
    capital: cap,
    dueMonth: { knownYuan: dueMonthKnown, text: dueText },
    review: { recent: recent, recentCount: recent.length,
      recentPrincipalYuan: recentPrincipal, recentFeeYuan: recentFee,
      text: reviewText },
    history: entries,
    missing: missing, text: text,
  };
}
function _fin371ExitReady(row) {
  try {
    if (row.source === 'bank') return typeof bankRepayLoan === 'function';
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.repay === 'function');
  } catch (e) { return false; }
}
/* 抵押与银团一年内提前还收费用，照银行规矩的费率先算
 * 清（银行改了费率这里跟着算，不按旧上限少算），现金不
 * 够连费用一起付就不动手。 */
function _fin371FeeEst(row, chunk, today) {
  if (row.source !== 'bank') return 0;
  if (row.kind !== 'mortgage' && row.kind !== 'synd') return 0;
  if (row.takenDay == null || today - row.takenDay >= 365) return 0;
  var raw = _fin371BankFeeRate();
  var rate = raw == null ? 0.005 : Math.max(0, Math.min(0.05, raw));
  return Math.round(chunk * rate);
}

/* ---------- 亲手动作：提前还一笔贷款本金 ---------- */
function fin371Repay(loanKey) {
  var P = _fin371Params;
  var today = _fin371Day();
  var loans = _fin371Loans(today);
  var row = loans.rows.filter(function (r) { return r.key === loanKey; })[0];
  if (!row) {
    return _fin371Reject('loan',
      '没认出这是哪笔贷款，先选一笔还欠着的再还，钱一分没动。');
  }
  if (!_fin371ExitReady(row)) {
    return _fin371Reject('missing',
      row.label + '还款的门还没开，这回先不还，钱一分没动。',
      { loanKey: row.key });
  }
  var st0 = _fin371Peek();
  var rec0 = st0 && st0.loans ? st0.loans[row.key] : null;
  if (rec0 && rec0.lastRepayDay &&
      rec0.lastRepayDay + P.repayCoolDays > today) {
    return _fin371Reject('repayCooldown',
      row.label + '上回刚在' + _fin371Date(rec0.lastRepayDay) + '还过，' +
        _fin371Date(rec0.lastRepayDay + P.repayCoolDays) +
        '之后再还下一回，钱一分没动。',
      { loanKey: row.key, balanceYuan: row.balanceYuan });
  }
  var chunk = Math.min(P.repayChunkYuan, row.balanceYuan);
  var feeRate = _fin371BankFeeRate();
  if (row.source === 'bank' &&
      (row.kind === 'mortgage' || row.kind === 'synd') &&
      row.takenDay != null && today - row.takenDay < 365 &&
      feeRate != null && (feeRate < 0 || feeRate > 0.05)) {
    return _fin371Reject('fee',
      row.label + '提前还款的费用规矩眼下对不上，先不还，钱一分没动。',
      { loanKey: row.key, balanceYuan: row.balanceYuan });
  }
  var feeEst = _fin371FeeEst(row, chunk, today);
  var cash = _fin371Cash();
  if (cash == null || cash < chunk + feeEst) {
    return _fin371Reject('cash',
      '提前还' + row.label + '本金' + _fin371Money(chunk) +
        (feeEst > 0 ? '加费用' + _fin371Money(feeEst) : '') +
        '，公司现金眼下' +
        (cash == null ? '对不上' : '只有' + _fin371Money(cash)) +
        '，不够付，先缓一缓，钱一分没动。',
      { loanKey: row.key, balanceYuan: row.balanceYuan, cost: chunk + feeEst });
  }
  var seq = _fin371NextSeq(st0);
  var docNo = 'HK-' + _fin371Ymd(today) + '-' + String(seq).padStart(3, '0');
  var paid = 0, fee = 0;
  try {
    if (row.source === 'bank') {
      var res = bankRepayLoan(row.loanId, chunk);
      if (res && res.ok) {
        paid = Math.round(+res.paid || 0);
        fee = Math.round(+res.fee || 0);
      }
    } else {
      paid = Math.round(+GAME.mut.money.repay(chunk) || 0);
    }
  } catch (e) { paid = 0; fee = 0; }
  if (!(paid > 0)) {
    return _fin371Reject('settle',
      row.label + '这回没能还上，钱一分没动，稍后再试。',
      { loanKey: row.key });
  }
  /* 钱已经真还出去了：费用哪怕超了旧上限，也照实落记录
   * 设冷却，绝不报钱没动让人连点重复扣款。 */
  fee = Math.max(0, fee);
  if (paid > chunk || paid > row.balanceYuan) {
    return _fin371Reject('state',
      row.label + '已经还上' + _fin371Money(paid) +
        '，记录却没记下，过会儿再来看。',
      { docNo: docNo, loanKey: row.key });
  }
  var st = _fin371Ensure();
  if (!st) {
    return _fin371Reject('state',
      row.label + '已经还上，记录却没记下，过会儿再来看。',
      { docNo: docNo });
  }
  st.seq = Math.max(Math.min(st.seq || 0, 999999999), seq);
  st.entries.unshift({
    id: 'fin371-' + seq, docNo: docNo, kind: 'repay',
    loanKey: row.key, amountYuan: paid, feeYuan: fee, day: today,
    balanceBeforeYuan: row.balanceYuan,
    balanceAfterYuan: row.balanceYuan - paid,
    seqNo: seq, verified: true,
  });
  _fin371Peek();
  var left = row.balanceYuan - paid;
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('财务管理中心', '资金岗',
        '老板提前还了' + row.label + '本金' + _fin371Money(paid) +
          (fee > 0 ? '，另付费用' + _fin371Money(fee) : '') +
          '（单号 ' + docNo + '），这笔还剩' + _fin371Money(left) +
          '，往后利息跟着少付。', '经营');
    }
  } catch (e) {}
  _fin371Msg = '✓ 已提前还' + row.label + '本金' + _fin371Money(paid) +
    (fee > 0 ? '，另付费用' + _fin371Money(fee) : '') +
    '（单号 ' + docNo + '），这笔还剩' + _fin371Money(left) +
    '；往后利息少付多少照这笔贷款自己的规矩算，这里不另算一遍。';
  return {
    ok: true, docNo: docNo, loanKey: row.key, label: row.label,
    paidYuan: paid, feeYuan: fee,
    balanceBeforeYuan: row.balanceYuan, balanceAfterYuan: left,
    msg: _fin371Msg,
  };
}
/* 统一动作入口：卡片按钮与别处调用都走这里 */
function fin371Act(act, arg) {
  if (act === 'repay') return fin371Repay(arg);
  return { ok: false, reason: 'act', msg: '这件事先不做，周转慢慢看。' };
}

/* ---------- 卡片：钱够不够周转（只看不落键） ---------- */
function _fin371BtnStyle(disabled) {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:999px;border:1px solid rgba(216,178,106,.65);' +
    'background:linear-gradient(165deg,rgba(46,74,84,.92),rgba(28,48,58,.92));' +
    'color:#F3EAD8;font-weight:700;cursor:' +
    (disabled ? 'default' : 'pointer') +
    ';opacity:' + (disabled ? '.55' : '1');
}
function _fin371HeadStyle() {
  return 'margin-top:10px;font-weight:700;color:#E8C87E';
}
function _fin371SubStyle() {
  return 'opacity:.82;font-size:12px;color:#D8E2DC';
}
function _fin371RowStyle() {
  return 'padding:5px 0;border-top:1px solid rgba(216,178,106,.28)';
}
function fin371CardHTML() {
  var view = fin371View();
  var html = '<div class="fin371-card" style="' +
    'background:linear-gradient(165deg,rgba(20,36,44,.92),' +
    'rgba(24,42,50,.88) 58%,rgba(18,32,40,.92));' +
    'backdrop-filter:blur(10px);-webkit-backdrop-filter:blur(10px);' +
    'border:1px solid rgba(216,178,106,.45);' +
    'border-left:4px solid #C99A3C;border-radius:16px;' +
    'padding:12px;color:#F3EAD8">';
  html += '<div style="' + _fin371SubStyle() + '">' +
    '账上现金、近三十天进出、货款到期、贷款还剩多少摆在一处：' +
    '照最近进出，现金大约能撑多少天，一眼看清。' +
    '现金宽裕时亲手提前还一笔贷款本金，一回' +
    _fin371Money(view.chunkYuan) + '，同一笔隔七天再还。' +
    '公司值多少钱和账上能花的现金是两回事，这里只看现金，' +
    '老板个人账户的钱不在这里。' +
    '</div>';
  if (_fin371Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _fin371Esc(_fin371Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _fin371Esc(view.text) + '</div>';
  html += '<div style="margin:4px 0">' +
    _fin371Esc(view.dueMonth.text) + '</div>';
  view.missing.forEach(function (m) {
    html += '<div style="' + _fin371SubStyle() + ';padding:2px 0">' +
      _fin371Esc(m) + '</div>';
  });
  /* 近三十天已记的刚性支出 */
  html += '<div style="' + _fin371HeadStyle() + '">◆ 近三十天已记的支出</div>';
  if (!view.flow || !view.flow.recordedDays) {
    html += '<div style="margin:4px 0">近三十天进出的账暂缺，' +
      '工资、税款这些已记多少先看不了。</div>';
  } else {
    var r = view.flow.rigid;
    html += '<div style="' + _fin371RowStyle() + '">' +
      '工资' + _fin371Money(r.labor) + ' · 税款' + _fin371Money(r.tax) +
      ' · 房租' + _fin371Money(r.rent) + ' · 水电燃气' +
      _fin371Money(r.util) + ' · 利息' + _fin371Money(r.interest) +
      '<div style="' + _fin371SubStyle() + ';padding:2px 0">' +
      '这是近三十天有账的' + view.flow.recordedDays +
      '天里已经付出去的，往后还要付多少不在这里编。</div></div>';
  }
  if (view.capital) {
    html += '<div style="' + _fin371SubStyle() + ';padding:2px 0">' +
      '代扣待缴的税' +
      (view.capital.taxYuan == null ? '暂缺' : _fin371Money(view.capital.taxYuan)) +
      ' · 欠其他股东的分红' +
      (view.capital.dividendYuan == null
        ? '暂缺' : _fin371Money(view.capital.dividendYuan)) +
      '，这两笔没写到期日子，没算进上面的到期要付里。</div>';
  }
  /* 货款应付到期压力 */
  html += '<div style="' + _fin371HeadStyle() + '">⏳ 货款应付到期</div>';
  if (!view.payables) {
    html += '<div style="margin:4px 0">货款应付的账暂缺，' +
      '要付给供应商的钱到期压力先看不了。</div>';
  } else if (!view.payables.count) {
    html += '<div style="margin:4px 0">● 眼下没有还没付的货款，' +
      '供应商那边不欠着。</div>';
  } else {
    var p = view.payables;
    html += '<div style="margin:4px 0">还没付的货款' + p.count +
      '笔共' + _fin371Money(p.totalYuan) +
      (p.overdueCount ? '，其中' + p.overdueCount + '笔已经过了日子共' +
        _fin371Money(p.overdueYuan) : '') +
      '，一周内到期' + _fin371Money(p.weekYuan) +
      '，三十天内到期' + _fin371Money(p.monthYuan) + '。</div>';
    p.rows.forEach(function (row) {
      var mark = row.dueInDays == null ? '?'
        : row.dueInDays < 0 ? '✕' : row.dueInDays <= 7 ? '▲' : '●';
      html += '<div style="' + _fin371RowStyle() + '">' + mark + ' ' +
        _fin371Esc(row.supName) + ' ' + _fin371Money(row.amountYuan) +
        ' <span style="' + _fin371SubStyle() + '">' +
        (row.dueDay == null ? '到期日子暂缺'
          : _fin371Esc(row.dueTxt) + '到期' +
            (row.dueInDays < 0 ? '，已经过了' + (-row.dueInDays) + '天'
              : row.dueInDays === 0 ? '，就是今天'
              : '，还有' + row.dueInDays + '天')) +
        (row.lateFeeYuan > 0
          ? ' · 含迟付费用' + _fin371Money(row.lateFeeYuan) : '') +
        ' · ' + _fin371Esc(row.state) + '</span></div>';
    });
  }
  /* 贷款还剩多少、哪天到期，亲手提前还一笔 */
  html += '<div style="' + _fin371HeadStyle() + '">¥ 贷款还剩多少</div>';
  if (!view.loans.length && view.otherYuan <= 0) {
    html += '<div style="margin:4px 0">' +
      (view.bankTotalYuan == null
        ? '银行贷款的账暂缺，欠银行多少先看不了。'
        : '● 眼下没有还欠着的贷款，不用还。') + '</div>';
  }
  view.loans.forEach(function (ln) {
    var mark = ln.overdue ? '✕'
      : ln.dueDay != null && ln.dueDay - view.day <= 30 ? '▲' : '●';
    html += '<div style="' + _fin371RowStyle() + '">' +
      '<div style="display:flex;justify-content:space-between;gap:12px;flex-wrap:wrap">' +
      '<span>' + mark + ' <b>' + _fin371Esc(ln.label) + '</b>' +
      ' <span style="' + _fin371SubStyle() + '">' +
      (ln.ratePct == null ? '年利率暂缺' : '年利率' + ln.ratePct + '%') +
      (ln.dailyInterestYuan != null
        ? ' · 每天利息约' + _fin371Money(ln.dailyInterestYuan) : '') +
      '</span></span>' +
      '<span style="font-weight:700;color:#E8C87E;white-space:nowrap">还剩' +
      _fin371Money(ln.balanceYuan) + '</span></div>' +
      '<div style="' + _fin371SubStyle() + ';padding:2px 0">' +
      (ln.dueDay == null ? '没写到期日子'
        : _fin371Esc(ln.dueTxt) + '到期' + (ln.overdue ? '，已经过了日子' : '')) +
      (ln.nextInst
        ? ' · 下一期' + _fin371Money(ln.nextInst.amtYuan) + '，' +
          _fin371Esc(ln.nextInst.dueTxt) + '到期' +
          (ln.nextInst.overdue ? '，已经过了日子' : '')
        : '') +
      (ln.lastRepayTxt ? ' · 上回' + _fin371Esc(ln.lastRepayTxt) + '提前还过' : '') +
      ' · ' + _fin371Esc(ln.repayWhy) + '。</div>' +
      '<button type="button" data-fin371-repay="' + _fin371Esc(ln.key) + '"' +
      (ln.canRepay ? '' : ' disabled') + ' style="' +
      _fin371BtnStyle(!ln.canRepay) + '">¥ 提前还' + _fin371Esc(ln.label) +
      '本金 · ' + _fin371Money(ln.chunkYuan) +
      (ln.feeEstYuan > 0 ? '加费用' + _fin371Money(ln.feeEstYuan) : '') +
      '</button></div>';
  });
  if (view.otherYuan > 0) {
    html += '<div style="' + _fin371RowStyle() + '">? <b>其余欠款</b> ' +
      _fin371Money(view.otherYuan) +
      ' <span style="' + _fin371SubStyle() + '">' +
      '不在上面几笔里，哪几笔、哪天到期暂缺，先不从这里还，免得还错了账。' +
      '</span></div>';
  }
  /* 回看近一个月提前还款记录 */
  html += '<div style="' + _fin371HeadStyle() + '">☰ 回看近一个月提前还款</div>';
  html += '<div style="margin:4px 0">' +
    _fin371Esc(view.review.text) + '</div>';
  view.review.recent.forEach(function (e) {
    html += '<div style="' + _fin371SubStyle() + ';padding:2px 0">' +
      _fin371Esc(e.text) + '</div>';
  });
  html += '</div>';
  return html;
}
function fin371Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _fin371Msg = m || '';
    if (typeof rerender === 'function') rerender();
    else if (root) { root.innerHTML = fin371CardHTML(); fin371Bind(root); }
  };
  root.querySelectorAll('[data-fin371-repay]').forEach(function (b) {
    if (b._fin371Bound) return; /* 同一按钮绑两次会点一次办两遍 */
    b._fin371Bound = true;
    b.addEventListener('click', function () {
      var r = fin371Repay(b.getAttribute('data-fin371-repay'));
      done(r && r.msg);
    });
  });
}
/* 财务页面挂载：整张卡摆到眼前，还完重画。 */
function fin371Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>钱够不够周转</h4><div id="fin371Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#fin371Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = fin371CardHTML();
    fin371Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 钱够不够周转结束 v3.71 ================= */
