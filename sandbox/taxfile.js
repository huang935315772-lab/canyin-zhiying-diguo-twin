/* ================= 税务申报深化（sandbox/taxfile.js）v2.59 起 =================
 * 老板亲手办三件事，默认开局零变化：没办过就不落键
 * （GAME.state.taxfile），只读与渲染不落键、不动现金；第一次
 * 成功申报 / 预缴 / 聘顾问才落键。
 *
 *  1) 代缴个税申报缴清：新股东分红代扣的个税记在资本运作的
 *     代缴账上（只读窥视 GAME.state.capops.newHolderDiv，不
 *     调用对方的落键入口、不改对方的账）。这里按代扣发生的
 *     月份逐月列申报表，次月 15 日前缴清；缴清真扣现金，逾期
 *     按日加收万分之五滞纳金一并真扣，申报记录逐笔留台账。
 *     防双扣的账这样对平：待缴余额 = 代缴账累计代扣 − 本域
 *     台账里已申报缴清的本金。缴清后这一截待缴在本域归零，
 *     同一笔不会再缴第二遍；代缴账那边的累计代扣不抹掉，
 *     本域只读出口 taxfileWithholdingPaidYuan() 报已缴本金，
 *     供资本运作与资本账那边展示待缴时扣减对平（资本账
 *     taxPayableC 还含创始人分红、薪酬等代扣，本域只缴新
 *     股东这一截，不替别的代扣缴清）。代缴账读不到就明示
 *     暂无，不能申报，绝不编一个待缴数。代扣月份读不到的
 *     那一截单列「此前累计」，月份标暂无、不算滞纳金。
 *
 *  2) 增值税 / 企业所得税预缴与汇算：按真实月账的营收与
 *     利润估算应缴，明示是估算——增值税按餐饮 6% 从含税
 *     营收里拆，食材进项按 9% 与八成取票估算抵扣，附加
 *     按增值税的 12% 估算；企业所得税按税前利润的 25%
 *     估算（还没算顾问建议里的小微优惠）。税率都集中在
 *     TAXFILE_PARAMS。月账读不到标暂无、不编数，读到的
 *     月份不全就明说还不全。每季老板亲手预缴一次：今年
 *     以来估算应缴，扣掉已经申报过的（财务那边已生成的
 *     增值税 / 企税申报单，已缴的与待缴的都算已申报，不
 *     重复缴）、这边亲手已预缴的、顾问建议已省下的，剩下的
 *     真扣现金。年度汇算多退少补：全年估算应缴与上述已
 *     申报、已预缴、已省下对平，少缴的补真扣、多缴的退
 *     真进现金，一年只汇算一次。
 *
 *  3) 税务筹划顾问：聘请一年真扣费。顾问按真实月账给节税
 *     建议清单（补齐食材进项发票、用足小微企税优惠、附加
 *     税费减半），每条明示预计省多少、风险在哪；老板亲手
 *     落地一条，省下的钱记进台账、抵减往后的预缴与汇算，
 *     真省多少逐笔对得上。月账读不到，建议标暂无、不编
 *     省钱数。已省的超过估算应缴两成时明示核查风险、提醒
 *     留好凭证；顾问到期不自动续费，老板亲手续聘。
 *
 *  4) 估算口径标注统一（v2.60）：凡是估算出来的数——估算
 *     应缴总额与增值税/附加/企税分项、按估算算出的还差多少
 *     与预缴金额、顾问建议预计省多少与已按估算记下的省税——
 *     界面与记录里统一标注「估算」，不与已申报、已预缴、
 *     已缴清这类实缴数混着写；计算本身一点不改。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend / earn），整笔
 * 办、办不动整笔拒绝、零副作用。日界推进走
 * taxfileV259Tick(day)，幂等；没这个键时直接返回、零变化，
 * tick 只提醒逾期与顾问到期，不替老板自动扣税。旧档残缺
 * 字段由 taxfileRestore() 自愈，只修自己的键，换档不会把
 * 旧申报重放到新档上。界面文案只写游戏世界里的事。
 * 加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 数值集中于此 ---- */
var TAXFILE_PARAMS = {
  vatRate: 0.06,            // 餐饮增值税 6%（含税营收拆税）
  inputFoodRate: 0.09,      // 食材进项 9%
  invoiceRatio: 0.80,       // 食材取票八成（估算）
  invoiceRatioImproved: 0.95, // 顾问建议补齐发票后取票九成半
  surtaxRate: 0.12,         // 附加税费按增值税 12%（城建 7% + 教育 3% + 地方教育 2%）
  citRate: 0.25,            // 企业所得税 25%（估算未含小微优惠）
  citSmallMicroRate: 0.05,  // 小微企业实际税负 5%
  citSmallMicroCapYuan: 3000000, // 小微应纳税所得额上限 ¥300万
  lateFeeRatePerDay: 0.0005, // 逾期滞纳金按日万分之五
  filingDueDayOfMonth: 15,  // 代缴个税次月 15 日前申报缴清
  advisorFeeYuan: 60000,    // 税务筹划顾问一年费用
  advisorTermDays: 360,     // 顾问聘期一年
  savingsRiskRatio: 0.20,   // 已省超过估算应缴两成，提示核查风险
  logCap: 80,
  recordCap: 60
};

/* 估算数统一标注说法（v2.60）：估算应缴、分项、还差、预缴
 * 金额、预计省多少都带这个标注，实缴数不带。 */
var TAXFILE_ESTIMATE_LABEL = '估算';

/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _tfDateText(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _tfState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _tfDay() { var st = _tfState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _tfNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _tfMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _tfEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _tfJsId(s) { return _tfEsc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")); }
function _tfCash() { var st = _tfState(); return st && st.money ? _tfNum(st.money.cash) : null; }
function _tfSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'tax', bizRef: { type: 'taxfile' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _tfEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'tax', bizRef: { type: 'taxfile' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _tfBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _tfFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', title + '：' + body, '经营'); } catch (e) {}
}

/* ---- 日期：游戏日与年月互换（守卫，锚点第 1 天 = 2026-05-04） ---- */
function _tfDateOfDay(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.dateOf === 'function') return SIM.dateOf(day); } catch (e) {}
  return new Date(2026, 4, 4 + (Math.floor(day) - 1));
}
function _tfDayOfDate(y, m, d) {
  var base = Date.UTC(2026, 4, 4);
  return 1 + Math.round((Date.UTC(y, m - 1, d) - base) / 86400000);
}
function _tfYmOfDay(day) {
  try {
    var ym = null;
    if (typeof finYmOfDay === 'function') ym = finYmOfDay(day);
    else if (typeof SIM !== 'undefined' && SIM && typeof SIM._taxYm === 'function') ym = SIM._taxYm(day).ym;
    if (typeof ym === 'string' && /^\d{4}-\d{2}$/.test(ym)) return ym;
  } catch (e) {}
  var dt = _tfDateOfDay(day);
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _tfYmParts(ym) {
  if (typeof ym !== 'string' || !/^\d{4}-\d{2}$/.test(ym)) return null;
  return { y: +ym.slice(0, 4), m: +ym.slice(5, 7) };
}
function _tfYmLabel(ym) {
  var p = _tfYmParts(ym);
  return p ? (p.y + '年' + p.m + '月') : '月份暂无';
}
/* 代扣月份 ym 的申报期限：次月 15 日对应的游戏日。 */
function _tfFilingDueDay(ym) {
  var p = _tfYmParts(ym);
  if (!p) return null;
  var y = p.m === 12 ? p.y + 1 : p.y;
  var m = p.m === 12 ? 1 : p.m + 1;
  return _tfDayOfDate(y, m, TAXFILE_PARAMS.filingDueDayOfMonth);
}

/* 只读现有状态（不落键）；第一次成功办事时才 _tfEnsure 落键。 */
function _tfPeek() {
  var st = _tfState();
  return (st && st.taxfile && typeof st.taxfile === 'object' && !Array.isArray(st.taxfile)) ? st.taxfile : null;
}
function _tfEnsure() {
  var st = _tfState();
  if (!st) return null;
  if (!st.taxfile || typeof st.taxfile !== 'object' || Array.isArray(st.taxfile)) {
    st.taxfile = { filings: [], prepayments: [], settlements: [],
      advisor: null, suggestionsApplied: [], savingsByYear: {},
      notices: {}, log: [], lastDay: _tfDay(), lastTickDay: _tfDay(), seq: 0 };
  }
  _tfHeal(st.taxfile);
  return st.taxfile;
}
function _tfHealRec(r, kinds) {
  if (!r || typeof r !== 'object' || Array.isArray(r)) return null;
  if (kinds && kinds.indexOf(r.kind) < 0) return null;
  if (_tfNum(r.day) == null) r.day = _tfDay();
  ['principalYuan', 'lateFeeYuan', 'amountYuan', 'savingYuan', 'balanceYuan'].forEach(function (k) {
    if (r[k] != null && (_tfNum(r[k]) == null)) r[k] = 0;
    if (_tfNum(r[k]) != null) r[k] = Math.round(r[k]);
  });
  if (typeof r.note !== 'string') r.note = '';
  return r;
}
function _tfHeal(s) {
  if (!Array.isArray(s.filings)) s.filings = [];
  s.filings = s.filings.map(function (r) { return _tfHealRec(r, ['代缴个税']); })
    .filter(Boolean).slice(-TAXFILE_PARAMS.recordCap);
  if (!Array.isArray(s.prepayments)) s.prepayments = [];
  s.prepayments = s.prepayments.map(function (r) { return _tfHealRec(r, ['季度预缴']); })
    .filter(Boolean).slice(-TAXFILE_PARAMS.recordCap);
  if (!Array.isArray(s.settlements)) s.settlements = [];
  s.settlements = s.settlements.map(function (r) { return _tfHealRec(r, ['年度汇算']); })
    .filter(Boolean).slice(-TAXFILE_PARAMS.recordCap);
  if (!Array.isArray(s.suggestionsApplied)) s.suggestionsApplied = [];
  s.suggestionsApplied = s.suggestionsApplied.filter(function (r) {
    return r && typeof r === 'object' && typeof r.id === 'string' && r.id &&
      _tfNum(r.year) != null && _tfNum(r.savingYuan) != null && r.savingYuan > 0;
  }).slice(-TAXFILE_PARAMS.recordCap);
  if (!s.savingsByYear || typeof s.savingsByYear !== 'object' || Array.isArray(s.savingsByYear)) {
    s.savingsByYear = {};
  }
  Object.keys(s.savingsByYear).forEach(function (y) {
    if (!/^\d{4}$/.test(y) || _tfNum(s.savingsByYear[y]) == null || s.savingsByYear[y] < 0) {
      delete s.savingsByYear[y];
    } else s.savingsByYear[y] = Math.round(s.savingsByYear[y]);
  });
  /* 已省的钱以落地记录为准重算，免得残档两边对不上。 */
  var rebuilt = {};
  s.suggestionsApplied.forEach(function (r) {
    rebuilt[r.year] = (rebuilt[r.year] || 0) + Math.round(r.savingYuan);
  });
  Object.keys(rebuilt).forEach(function (y) {
    if (!s.savingsByYear[y]) s.savingsByYear[y] = rebuilt[y];
  });
  if (s.advisor != null) {
    var a = s.advisor;
    if (!a || typeof a !== 'object' || Array.isArray(a) || _tfNum(a.untilDay) == null) {
      s.advisor = null;
    } else {
      if (_tfNum(a.hiredDay) == null) a.hiredDay = _tfDay();
      if (_tfNum(a.feesPaidYuan) == null || a.feesPaidYuan < 0) a.feesPaidYuan = 0;
      a.feesPaidYuan = Math.round(a.feesPaidYuan);
      if (_tfNum(a.renewals) == null || a.renewals < 0) a.renewals = 0;
      a.renewals = Math.round(a.renewals);
    }
  }
  if (!s.notices || typeof s.notices !== 'object' || Array.isArray(s.notices)) s.notices = {};
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > TAXFILE_PARAMS.logCap) s.log = s.log.slice(s.log.length - TAXFILE_PARAMS.logCap);
  if (_tfNum(s.lastDay) == null) s.lastDay = _tfDay();
  if (_tfNum(s.lastTickDay) == null) s.lastTickDay = _tfDay();
  if (_tfNum(s.seq) == null) s.seq = 0;
  return s;
}
function taxfileRestore() {
  var s = _tfPeek();
  if (!s) return false; /* 没这个键就不落键，开局样子照旧 */
  _tfHeal(s); /* 只修自己的台账，不碰代缴账与月账，防串档重放 */
  return true;
}
function _tfLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'tf' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > TAXFILE_PARAMS.logCap) s.log.splice(0, s.log.length - TAXFILE_PARAMS.logCap);
}

/* ================= 1) 代缴个税：只读代缴账，按月申报 ================= */
/* 只读窥视资本运作的代缴账，绝不调用对方落键入口。 */
function _tfWithholdingRaw() {
  var st = _tfState();
  var co = (st && st.capops && typeof st.capops === 'object' && !Array.isArray(st.capops)) ? st.capops : null;
  if (!co) return null;
  var div = (co.newHolderDiv && typeof co.newHolderDiv === 'object' && !Array.isArray(co.newHolderDiv))
    ? co.newHolderDiv : null;
  if (!div) return null;
  if (_tfNum(div.taxWithheldYuan) == null || _tfNum(div.taxPayableYuan) == null) return null;
  return div;
}
/* 本域已申报缴清的代缴个税本金（只读出口）：资本运作与资本账
 * 展示待缴时扣掉这一截，三边对平、不重复缴。 */
function taxfileWithholdingPaidYuan() {
  var s = _tfPeek();
  if (!s || !Array.isArray(s.filings)) return 0;
  return s.filings.reduce(function (sum, r) {
    return sum + Math.max(0, Math.round(_tfNum(r && r.principalYuan) || 0));
  }, 0);
}
function _tfWithholdingView() {
  var div = _tfWithholdingRaw();
  var paid = taxfileWithholdingPaidYuan();
  var st = _tfState();
  var capTaxYuan = null;
  if (st && st.capital && typeof st.capital === 'object' && _tfNum(st.capital.taxPayableC) != null) {
    /* 展示口径：已申报缴清的新股东那截从合计里扣掉，不重复算待缴；
     * 资本账本身的累计数不动。 */
    capTaxYuan = Math.max(0, Math.round(st.capital.taxPayableC / 100) - paid);
  }
  if (!div) {
    return { available: false, withheldYuan: null, payableRawYuan: null,
      paidYuan: paid, outstandingYuan: null, buckets: [],
      capitalTaxPayableYuan: capTaxYuan,
      note: '新股东分红代缴账暂无：还没有新股东分红代扣过个税，或这本账眼下读不到。' };
  }
  var withheld = Math.max(0, Math.round(div.taxWithheldYuan));
  var payableRaw = Math.max(0, Math.round(div.taxPayableYuan));
  /* 按代扣发生的月份分桶；月份读不到的那截单列此前累计。 */
  var byYm = {}, entrySum = 0;
  (Array.isArray(div.entries) ? div.entries : []).forEach(function (e) {
    if (!e || e.kind !== '计提' || _tfNum(e.taxYuan) == null || e.taxYuan <= 0) return;
    var ym = _tfNum(e.day) != null ? _tfYmOfDay(Math.floor(e.day)) : null;
    if (!ym) return;
    byYm[ym] = (byYm[ym] || 0) + Math.round(e.taxYuan);
    entrySum += Math.round(e.taxYuan);
  });
  var buckets = Object.keys(byYm).sort().map(function (ym) {
    return { ym: ym, label: _tfYmLabel(ym), withheldYuan: byYm[ym],
      dueDay: _tfFilingDueDay(ym) };
  });
  var unknown = withheld - entrySum;
  if (unknown > 0) {
    buckets.unshift({ ym: null, label: '此前累计（代扣月份暂无）',
      withheldYuan: unknown, dueDay: null });
  } else if (unknown < 0) {
    /* 逐笔记录比累计代扣还多时以累计代扣为准，从最晚的月份往回收。 */
    var excess = -unknown;
    for (var i = buckets.length - 1; i >= 0 && excess > 0; i--) {
      var cut = Math.min(buckets[i].withheldYuan, excess);
      buckets[i].withheldYuan -= cut;
      excess -= cut;
    }
    buckets = buckets.filter(function (b) { return b.withheldYuan > 0; });
  }
  /* 已缴本金按先到期先缴的顺序摊到各月，剩下的就是待缴。 */
  var today = _tfDay(), leftPaid = paid;
  buckets.forEach(function (b) {
    b.paidYuan = Math.min(b.withheldYuan, leftPaid);
    leftPaid -= b.paidYuan;
    b.outstandingYuan = b.withheldYuan - b.paidYuan;
    b.overdueDays = (b.outstandingYuan > 0 && b.dueDay != null && today > b.dueDay)
      ? today - b.dueDay : 0;
    b.lateFeeYuan = b.overdueDays > 0
      ? Math.round(b.outstandingYuan * TAXFILE_PARAMS.lateFeeRatePerDay * b.overdueDays) : 0;
    b.status = b.outstandingYuan <= 0 ? '已缴清'
      : (b.overdueDays > 0 ? '已逾期' : (b.dueDay == null ? '待申报' : '待申报'));
  });
  var outstanding = buckets.reduce(function (sum, b) { return sum + b.outstandingYuan; }, 0);
  return { available: true, withheldYuan: withheld, payableRawYuan: payableRaw,
    paidYuan: paid, outstandingYuan: outstanding, buckets: buckets,
    capitalTaxPayableYuan: capTaxYuan,
    note: outstanding > 0
      ? '累计代扣 ' + _tfMoney(withheld) + '，已申报缴清 ' + _tfMoney(paid) +
        '，还待缴 ' + _tfMoney(outstanding) + '。缴清的不会重复缴。'
      : (withheld > 0
        ? '累计代扣 ' + _tfMoney(withheld) + ' 已全部申报缴清，待缴归零。'
        : '还没有代扣过新股东分红个税，眼下没有要申报的。') };
}
/* 申报缴清某个月的代缴个税；不填月份就缴最早待缴的那个月。
 * 本金加逾期滞纳金整笔真扣，现金不够整笔拒绝、零副作用。 */
function taxfileFileWithholding(ym) {
  var view = _tfWithholdingView();
  if (!view.available) return { ok: false, reason: view.note };
  var bucket = null;
  view.buckets.forEach(function (b) {
    if (bucket) return;
    if (ym != null && ym !== '') { if (b.ym === ym) bucket = b; }
    else if (b.outstandingYuan > 0) bucket = b;
  });
  if (!bucket) {
    return { ok: false, reason: ym
      ? _tfYmLabel(ym) + '没有代缴个税要申报。'
      : '眼下没有待缴的代缴个税，不用申报。' };
  }
  if (bucket.outstandingYuan <= 0) {
    return { ok: false, already: true, reason: bucket.label + '的代缴个税已经缴清了，不会重复缴。' };
  }
  /* 先到期先缴：前面的月份还欠着，先缴前面的，台账才对得平。 */
  var earlier = view.buckets.filter(function (b) {
    return b !== bucket && b.outstandingYuan > 0 &&
      String(b.ym || '') < String(bucket.ym || '9999');
  });
  if (earlier.length) {
    return { ok: false, reason: '先把' + earlier[0].label + '待缴的 ' +
      _tfMoney(earlier[0].outstandingYuan) + ' 申报缴清，再缴' + bucket.label + '的。' };
  }
  var principal = bucket.outstandingYuan, lateFee = bucket.lateFeeYuan;
  var total = principal + lateFee;
  var cash = _tfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不申报缴清。' };
  if (cash < total) {
    return { ok: false, reason: bucket.label + '代缴个税要缴 ' + _tfMoney(total) +
      (lateFee > 0 ? '（含逾期滞纳金 ' + _tfMoney(lateFee) + '）' : '') +
      '，账上现金不够，这回先不缴，什么都没动。' };
  }
  if (!_tfSpend(total, '申报缴清' + bucket.label + '新股东分红代缴个税')) {
    return { ok: false, reason: '这笔个税没缴成，先等等。' };
  }
  var s = _tfEnsure();
  if (!s) return { ok: false, reason: '眼下还申报不了。' };
  var day = _tfDay();
  var rec = { kind: '代缴个税', ym: bucket.ym, label: bucket.label, day: day,
    principalYuan: principal, lateFeeYuan: lateFee, amountYuan: total,
    overdueDays: bucket.overdueDays,
    note: bucket.label + '新股东分红代缴个税申报缴清 ' + _tfMoney(principal) +
      (lateFee > 0 ? '，逾期 ' + bucket.overdueDays + ' 天滞纳金 ' + _tfMoney(lateFee) + ' 一并缴了' : '，在期限内缴清') + '。' };
  s.filings.push(rec);
  if (s.filings.length > TAXFILE_PARAMS.recordCap) {
    s.filings.splice(0, s.filings.length - TAXFILE_PARAMS.recordCap);
  }
  s.lastDay = day;
  _tfLog(s, day, rec.note + '现金已真扣，这笔不会重复缴。', -total);
  _tfBump();
  var after = _tfWithholdingView();
  return { ok: true, filing: rec, principalYuan: principal, lateFeeYuan: lateFee,
    amountYuan: total, outstandingYuan: after.outstandingYuan,
    text: rec.note };
}

/* ================= 2) 增值税 / 企税：估算、预缴、汇算 ================= */
/* 真实月账只读：优先逐月账目，读不到退到当月账目；都没有标暂无。 */
function _tfMonthRows(year) {
  var rows = null;
  try {
    if (typeof finLedgerMonths === 'function') {
      var ymNow = _tfYmOfDay(_tfDay());
      var list = finLedgerMonths(year, ymNow);
      if (Array.isArray(list)) {
        rows = list.filter(function (r) {
          return r && typeof r.ym === 'string' && +r.ym.slice(0, 4) === year &&
            _tfNum(r.revC) != null && _tfNum(r.netC) != null;
        }).map(function (r) {
          return { ym: r.ym, revYuan: Math.round(r.revC / 100),
            netYuan: Math.round(r.netC / 100),
            foodYuan: _tfNum(r.foodC) != null ? Math.round(r.foodC / 100) : null,
            taxYuan: _tfNum(r.taxC) != null ? Math.round(r.taxC / 100) : null,
            partial: r.foodC == null };
        });
      }
    }
  } catch (e) { rows = null; }
  if (rows && rows.length) return rows;
  try {
    if (typeof finMonthPL === 'function') {
      var ym = _tfYmOfDay(_tfDay());
      if (+ym.slice(0, 4) === year) {
        var pl = finMonthPL(year, ym);
        if (pl && _tfNum(pl.revC) != null && _tfNum(pl.netC) != null) {
          var food = null, tax = null;
          (Array.isArray(pl.rows) ? pl.rows : []).forEach(function (r) {
            if (r && r.key === 'food' && _tfNum(r.amtC) != null) food = Math.round(r.amtC / 100);
            if (r && r.key === 'tax' && _tfNum(r.amtC) != null) tax = Math.round(r.amtC / 100);
          });
          return [{ ym: pl.ym || ym, revYuan: Math.round(pl.revC / 100),
            netYuan: Math.round(pl.netC / 100), foodYuan: food,
            taxYuan: tax, partial: !!pl.partial }];
        }
      }
    }
  } catch (e) {}
  return rows || [];
}
/* 某年（可只算到某月）估算应缴。读不到月账返回 available:false。 */
function _tfEstimate(year, throughMonth) {
  var all = _tfMonthRows(year);
  var rows = all.filter(function (r) {
    return throughMonth == null || +r.ym.slice(5, 7) <= throughMonth;
  });
  if (!rows.length) {
    return { available: false, year: year, months: [], monthCount: 0,
      revYuan: null, preTaxProfitYuan: null, foodYuan: null,
      vatYuan: null, surtaxYuan: null, citYuan: null, totalYuan: null,
      complete: false, basisLabel: TAXFILE_ESTIMATE_LABEL,
      note: year + '年的月账暂无，增值税与企业所得税先标暂无，不编数。' };
  }
  var rev = 0, net = 0, taxPaidInBooks = 0, food = 0, foodKnown = true, taxKnown = true;
  rows.forEach(function (r) {
    rev += r.revYuan; net += r.netYuan;
    if (r.foodYuan == null) foodKnown = false; else food += r.foodYuan;
    if (r.taxYuan == null) taxKnown = false; else taxPaidInBooks += r.taxYuan;
  });
  /* 税前利润：月账净利润已扣过税费，读得到税费就加回来。 */
  var preTax = net + (taxKnown ? taxPaidInBooks : 0);
  var outputVat = rev / (1 + TAXFILE_PARAMS.vatRate) * TAXFILE_PARAMS.vatRate;
  var inputVat = foodKnown
    ? food / (1 + TAXFILE_PARAMS.inputFoodRate) * TAXFILE_PARAMS.inputFoodRate * TAXFILE_PARAMS.invoiceRatio
    : 0;
  var vat = Math.max(0, Math.round(outputVat - inputVat));
  var surtax = Math.round(vat * TAXFILE_PARAMS.surtaxRate);
  var cit = preTax > 0 ? Math.round(preTax * TAXFILE_PARAMS.citRate) : 0;
  var expectedMonths = throughMonth == null
    ? (year < +_tfYmOfDay(_tfDay()).slice(0, 4) ? 12 : +_tfYmOfDay(_tfDay()).slice(5, 7))
    : throughMonth;
  var complete = rows.length >= expectedMonths;
  return { available: true, year: year, months: rows.map(function (r) { return r.ym; }),
    monthCount: rows.length, revYuan: rev, netYuan: net,
    preTaxProfitYuan: preTax, foodYuan: foodKnown ? food : null,
    vatYuan: vat, surtaxYuan: surtax, citYuan: cit,
    totalYuan: vat + surtax + cit, complete: complete,
    basisLabel: TAXFILE_ESTIMATE_LABEL,
    note: '这是估算（' + TAXFILE_ESTIMATE_LABEL + '）：营收 ' + _tfMoney(rev) +
      ' 按餐饮增值税 6% 拆税' +
      (foodKnown ? '，食材进项按八成取票抵扣' : '，食材账读不到、进项还没抵，估算偏高') +
      '，附加按增值税的 12%，企业所得税按税前利润 ' + _tfMoney(preTax) +
      ' 的 25%（还没算小微优惠）。' +
      (complete ? '' : '读到的月账还不全（' + rows.length + ' 个月），' +
        TAXFILE_ESTIMATE_LABEL + '只算读到的月份。') };
}
/* 财务那边已生成的申报单（只读）：已缴与待缴都算已申报，
 * 预缴与汇算时抵减，不重复缴同一笔税。 */
function _tfSimTaxCredits(year, throughMonth) {
  var paid = 0, pending = 0, seen = false;
  function periodMonth(period) {
    if (typeof period !== 'string') return null;
    var m = period.match(/^(\d{4})年(?:(\d{1,2})月|Q([1-4]))$/);
    if (!m || +m[1] !== year) return -1;
    if (m[2]) return +m[2];
    return +m[3] * 3; /* 季度申报单算到季末月 */
  }
  try {
    var tx = (typeof SIM !== 'undefined' && SIM && SIM.tax && typeof SIM.tax === 'object') ? SIM.tax : null;
    if (!tx) return { paidYuan: 0, pendingYuan: 0, seen: false };
    (Array.isArray(tx.history) ? tx.history : []).forEach(function (h) {
      if (!h || _tfNum(h.taxDue) == null) return;
      var pm = periodMonth(h.period);
      if (pm == null || pm < 0) return;
      if (throughMonth != null && pm > throughMonth) return;
      paid += Math.round(h.taxDue); seen = true;
    });
    (Array.isArray(tx.pendingReturns) ? tx.pendingReturns : []).forEach(function (r) {
      if (!r || _tfNum(r.taxDue) == null) return;
      var pm = periodMonth(r.period);
      if (pm == null || pm < 0) return;
      if (throughMonth != null && pm > throughMonth) return;
      pending += Math.round(r.taxDue); seen = true;
    });
  } catch (e) {}
  return { paidYuan: paid, pendingYuan: pending, seen: seen };
}
function _tfPrepaidYuan(year) {
  var s = _tfPeek();
  if (!s || !Array.isArray(s.prepayments)) return 0;
  return s.prepayments.reduce(function (sum, r) {
    return sum + (r && r.year === year ? Math.max(0, Math.round(_tfNum(r.amountYuan) || 0)) : 0);
  }, 0);
}
function _tfSavingsYuan(year) {
  var s = _tfPeek();
  if (!s || !s.savingsByYear) return 0;
  return Math.max(0, Math.round(_tfNum(s.savingsByYear[year]) || 0));
}
/* 估算应缴与已申报 / 已预缴 / 已省下对平后的余额。 */
function _tfBalance(year, throughMonth) {
  var est = _tfEstimate(year, throughMonth);
  var sim = _tfSimTaxCredits(year, throughMonth);
  var prepaid = _tfPrepaidYuan(year);
  var savings = _tfSavingsYuan(year);
  return { estimate: est, simPaidYuan: sim.paidYuan, simPendingYuan: sim.pendingYuan,
    prepaidYuan: prepaid, savingsYuan: savings,
    balanceYuan: est.available
      ? est.totalYuan - sim.paidYuan - sim.pendingYuan - prepaid - savings
      : null };
}
/* 季度预缴：今年以来估算应缴扣掉已申报、已预缴、已省下，
 * 剩下的真扣。一季只预缴一次。 */
function taxfilePrepayQuarter() {
  var ym = _tfYmOfDay(_tfDay());
  var p = _tfYmParts(ym);
  if (!p) return { ok: false, reason: '眼下是哪一年哪一月读不到，先不预缴。' };
  var quarter = Math.ceil(p.m / 3);
  var s0 = _tfPeek();
  var done = s0 && Array.isArray(s0.prepayments) && s0.prepayments.some(function (r) {
    return r && r.year === p.y && r.quarter === quarter;
  });
  if (done) {
    return { ok: false, already: true,
      reason: p.y + '年第' + quarter + '季度已经预缴过了，不会重复预缴。' };
  }
  var bal = _tfBalance(p.y, p.m);
  if (!bal.estimate.available) return { ok: false, reason: bal.estimate.note };
  if (bal.balanceYuan <= 0) {
    return { ok: false, reason: '今年以来估算应缴（' + TAXFILE_ESTIMATE_LABEL + '）' +
      _tfMoney(bal.estimate.totalYuan) +
      '，已申报、已预缴与顾问已按' + TAXFILE_ESTIMATE_LABEL +
      '省下的已经够了，这一季不用再预缴，什么都没动。' };
  }
  var amount = bal.balanceYuan;
  var cash = _tfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不预缴。' };
  if (cash < amount) {
    return { ok: false, reason: '这一季预缴要 ' + _tfMoney(amount) +
      '，账上现金不够，这回先不预缴，什么都没动。' };
  }
  if (!_tfSpend(amount, p.y + '年第' + quarter + '季度增值税与企业所得税预缴')) {
    return { ok: false, reason: '预缴没办成，钱没动。' };
  }
  var s = _tfEnsure();
  if (!s) return { ok: false, reason: '眼下还预缴不了。' };
  var day = _tfDay();
  var rec = { kind: '季度预缴', year: p.y, quarter: quarter, day: day,
    amountYuan: amount, estimateYuan: bal.estimate.totalYuan,
    note: p.y + '年第' + quarter + '季度预缴 ' + _tfMoney(amount) +
      '（按' + TAXFILE_ESTIMATE_LABEL + '算：今年以来估算应缴 ' +
      _tfMoney(bal.estimate.totalYuan) +
      '，扣掉已申报 ' + _tfMoney(bal.simPaidYuan + bal.simPendingYuan) +
      '、此前已预缴 ' + _tfMoney(bal.prepaidYuan) +
      '、顾问已按' + TAXFILE_ESTIMATE_LABEL + '省下 ' +
      _tfMoney(bal.savingsYuan) + '），现金已真扣。' };
  s.prepayments.push(rec);
  if (s.prepayments.length > TAXFILE_PARAMS.recordCap) {
    s.prepayments.splice(0, s.prepayments.length - TAXFILE_PARAMS.recordCap);
  }
  s.lastDay = day;
  _tfLog(s, day, rec.note, -amount);
  _tfBump();
  return { ok: true, prepayment: rec, amountYuan: amount, text: rec.note };
}
/* 年度汇算多退少补：全年估算与已申报、已预缴、已省下对平。
 * 不填年份就汇算上一年；一年只汇算一次。 */
function taxfileAnnualSettle(year) {
  var ym = _tfYmOfDay(_tfDay());
  var p = _tfYmParts(ym);
  if (!p) return { ok: false, reason: '眼下是哪一年读不到，先不汇算。' };
  var y = _tfNum(year) != null ? Math.floor(year) : p.y - 1;
  if (y > p.y) return { ok: false, reason: y + '年还没到，不能提前汇算。' };
  if (y === p.y && p.m < 12) {
    return { ok: false, reason: y + '年还没过完，等年底再汇算；眼下可以先按季预缴。' };
  }
  var s0 = _tfPeek();
  var done = s0 && Array.isArray(s0.settlements) && s0.settlements.some(function (r) {
    return r && r.year === y;
  });
  if (done) {
    return { ok: false, already: true, reason: y + '年已经汇算过了，不会重复汇算。' };
  }
  var bal = _tfBalance(y, null);
  if (!bal.estimate.available) return { ok: false, reason: bal.estimate.note };
  var balance = bal.balanceYuan;
  var cash = _tfCash();
  if (balance > 0) {
    if (cash == null) return { ok: false, reason: '账上现金读不到，先不汇算补缴。' };
    if (cash < balance) {
      return { ok: false, reason: y + '年汇算要补缴 ' + _tfMoney(balance) +
        '，账上现金不够，这回先不汇算，什么都没动。' };
    }
    if (!_tfSpend(balance, y + '年增值税与企业所得税汇算补缴')) {
      return { ok: false, reason: '汇算补缴没办成，钱没动。' };
    }
  } else if (balance < 0) {
    if (!_tfEarn(-balance, y + '年增值税与企业所得税汇算退税')) {
      return { ok: false, reason: '汇算退税没办成，钱没动。' };
    }
  }
  var s = _tfEnsure();
  if (!s) return { ok: false, reason: '眼下还汇算不了。' };
  var day = _tfDay();
  var rec = { kind: '年度汇算', year: y, day: day, balanceYuan: balance,
    amountYuan: balance, estimateYuan: bal.estimate.totalYuan,
    note: y + '年汇算：全年估算应缴（' + TAXFILE_ESTIMATE_LABEL + '）' +
      _tfMoney(bal.estimate.totalYuan) +
      '，已申报 ' + _tfMoney(bal.simPaidYuan + bal.simPendingYuan) +
      '、已预缴 ' + _tfMoney(bal.prepaidYuan) +
      '、顾问已按' + TAXFILE_ESTIMATE_LABEL + '省下 ' +
      _tfMoney(bal.savingsYuan) + '，' +
      (balance > 0 ? '少缴的 ' + _tfMoney(balance) + ' 已补缴，现金真扣了。'
        : balance < 0 ? '多缴的 ' + _tfMoney(-balance) + ' 已退回，现金真进账了。'
        : '正好对平，不用补也不用退。') +
      (bal.estimate.complete ? '' : '月账还不全，这次汇算按' +
        TAXFILE_ESTIMATE_LABEL + '只算读到的月份。') };
  s.settlements.push(rec);
  if (s.settlements.length > TAXFILE_PARAMS.recordCap) {
    s.settlements.splice(0, s.settlements.length - TAXFILE_PARAMS.recordCap);
  }
  s.lastDay = day;
  _tfLog(s, day, rec.note, -balance);
  _tfBump();
  return { ok: true, settlement: rec, balanceYuan: balance,
    refundYuan: balance < 0 ? -balance : 0,
    payYuan: balance > 0 ? balance : 0, text: rec.note };
}

/* ================= 3) 税务筹划顾问 ================= */
function _tfAdvisorView() {
  var s = _tfPeek();
  var a = (s && s.advisor && typeof s.advisor === 'object') ? s.advisor : null;
  if (!a || _tfNum(a.untilDay) == null) {
    return { hired: false, active: false, untilDay: null, feesPaidYuan: 0,
      feeYuan: TAXFILE_PARAMS.advisorFeeYuan, termDays: TAXFILE_PARAMS.advisorTermDays };
  }
  return { hired: true, active: _tfDay() <= a.untilDay,
    hiredDay: a.hiredDay, untilDay: a.untilDay,
    feesPaidYuan: Math.max(0, Math.round(_tfNum(a.feesPaidYuan) || 0)),
    renewals: Math.max(0, Math.round(_tfNum(a.renewals) || 0)),
    feeYuan: TAXFILE_PARAMS.advisorFeeYuan, termDays: TAXFILE_PARAMS.advisorTermDays };
}
function taxfileHireAdvisor() {
  var fee = TAXFILE_PARAMS.advisorFeeYuan;
  var cash = _tfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不聘顾问。' };
  if (cash < fee) {
    return { ok: false, reason: '聘税务筹划顾问一年要 ' + _tfMoney(fee) +
      '，账上现金不够，这回先不聘，什么都没动。' };
  }
  if (!_tfSpend(fee, '聘请税务筹划顾问一年')) {
    return { ok: false, reason: '顾问费没扣成，先不聘。' };
  }
  var s = _tfEnsure();
  if (!s) return { ok: false, reason: '眼下还聘不了顾问。' };
  var day = _tfDay();
  var renewing = !!(s.advisor && _tfNum(s.advisor.untilDay) != null);
  var from = renewing ? Math.max(day, s.advisor.untilDay) : day;
  s.advisor = { hiredDay: renewing ? s.advisor.hiredDay : day,
    untilDay: from + TAXFILE_PARAMS.advisorTermDays,
    feesPaidYuan: (renewing ? Math.max(0, Math.round(_tfNum(s.advisor.feesPaidYuan) || 0)) : 0) + fee,
    renewals: renewing ? Math.max(0, Math.round(_tfNum(s.advisor.renewals) || 0)) + 1 : 0 };
  s.lastDay = day;
  var text = (renewing ? '税务筹划顾问续聘一年' : '税务筹划顾问聘好了') +
    '，顾问费 ' + _tfMoney(fee) + ' 已付清，聘期到' + _tfDateText(s.advisor.untilDay) + '。顾问会按真实月账给节税建议，落地一条省一条，省下的按' +
    TAXFILE_ESTIMATE_LABEL + '记台账。';
  _tfLog(s, day, text, -fee);
  _tfBump();
  return { ok: true, advisor: _tfAdvisorView(), feeYuan: fee, text: text };
}
/* 顾问建议清单：按今年真实月账现算预计省多少，读不到标暂无。 */
function _tfSuggestions() {
  var ym = _tfYmOfDay(_tfDay());
  var p = _tfYmParts(ym);
  var year = p ? p.y : null;
  var est = year != null ? _tfEstimate(year, p.m) : { available: false };
  var s = _tfPeek();
  var applied = {};
  (s && Array.isArray(s.suggestionsApplied) ? s.suggestionsApplied : []).forEach(function (r) {
    if (r && r.year === year) applied[r.id] = r;
  });
  function item(id, title, saving, desc, risk) {
    return { id: id, year: year, title: title,
      savingYuan: saving, basisLabel: TAXFILE_ESTIMATE_LABEL,
      available: saving != null && saving > 0,
      applied: !!applied[id],
      appliedSavingYuan: applied[id] ? Math.round(applied[id].savingYuan) : 0,
      desc: desc, risk: risk };
  }
  if (!est.available) {
    var na = '今年的月账暂无，这条建议预计省多少（' + TAXFILE_ESTIMATE_LABEL +
      '）先标暂无，不编数。';
    return [item('invoice', '补齐食材进项发票', null, na, '发票须是真实交易开的，虚开是大事。'),
      item('smallmicro', '用足小微企业所得税优惠', null, na, '要核对从业人数与资产总额，超了就享不了。'),
      item('surtaxhalf', '附加税费减半', null, na, '减半有政策期限，过期要按全额缴。')];
  }
  var invoiceSaving = est.foodYuan == null ? null : Math.round(
    est.foodYuan / (1 + TAXFILE_PARAMS.inputFoodRate) * TAXFILE_PARAMS.inputFoodRate *
    (TAXFILE_PARAMS.invoiceRatioImproved - TAXFILE_PARAMS.invoiceRatio) *
    (1 + TAXFILE_PARAMS.surtaxRate));
  var smallSaving = (est.preTaxProfitYuan > 0 &&
      est.preTaxProfitYuan <= TAXFILE_PARAMS.citSmallMicroCapYuan)
    ? Math.round(est.preTaxProfitYuan *
        (TAXFILE_PARAMS.citRate - TAXFILE_PARAMS.citSmallMicroRate))
    : 0;
  var surtaxSaving = Math.round(est.surtaxYuan / 2);
  return [
    item('invoice', '补齐食材进项发票', invoiceSaving,
      est.foodYuan == null
        ? '食材账读不到，这条预计省多少（' + TAXFILE_ESTIMATE_LABEL + '）先标暂无。'
        : '食材取票从八成补到九成半，进项抵扣多一截，增值税与附加一起少缴，预计省（' +
          TAXFILE_ESTIMATE_LABEL + '）' + _tfMoney(invoiceSaving) + '。',
      '发票须是真实交易开的，虚开是大事；补票要赶在申报前。'),
    item('smallmicro', '用足小微企业所得税优惠', smallSaving > 0 ? smallSaving : null,
      smallSaving > 0
        ? '今年税前利润（' + TAXFILE_ESTIMATE_LABEL + '）' +
          _tfMoney(est.preTaxProfitYuan) + ' 没超过 ¥3,000,000，' +
          '企业所得税按小微实际税负 5% 算比 25% 预计省（' + TAXFILE_ESTIMATE_LABEL +
          '）' + _tfMoney(smallSaving) + '。'
        : '今年税前利润（' + TAXFILE_ESTIMATE_LABEL + '）' +
          _tfMoney(est.preTaxProfitYuan) +
          '，眼下享不了小微优惠，这条先标暂无。',
      '要核对从业人数与资产总额，任一超了就享不了，顾问会先核对再落地。'),
    item('surtaxhalf', '附加税费减半', surtaxSaving > 0 ? surtaxSaving : null,
      surtaxSaving > 0
        ? '附加税费按减半缴，预计省（' + TAXFILE_ESTIMATE_LABEL + '）' +
          _tfMoney(surtaxSaving) + '。'
        : '眼下附加税费估算（' + TAXFILE_ESTIMATE_LABEL + '）是零，这条先标暂无。',
      '减半有政策期限，过期要按全额缴，顾问会盯着期限提醒。')
  ];
}
/* 落地一条顾问建议：省下的钱记台账，抵减预缴与汇算。 */
function taxfileApplySuggestion(id) {
  var adv = _tfAdvisorView();
  if (!adv.active) {
    return { ok: false, reason: adv.hired
      ? '税务筹划顾问聘期已到，先续聘再落地建议。'
      : '还没聘税务筹划顾问，先聘了再落地建议。' };
  }
  var sug = null;
  _tfSuggestions().forEach(function (x) { if (x.id === id) sug = x; });
  if (!sug) return { ok: false, reason: '顾问清单里没有这条建议。' };
  if (sug.applied) {
    return { ok: false, already: true,
      reason: '「' + sug.title + '」今年已经落地了，按' + TAXFILE_ESTIMATE_LABEL +
        '省下的 ' + _tfMoney(sug.appliedSavingYuan) + ' 已记台账，不会重复省。' };
  }
  if (!sug.available) {
    return { ok: false, reason: '「' + sug.title + '」预计省多少（' +
      TAXFILE_ESTIMATE_LABEL + '）暂无，' + sug.desc };
  }
  var s = _tfEnsure();
  if (!s) return { ok: false, reason: '眼下还落地不了。' };
  var day = _tfDay();
  var rec = { id: sug.id, title: sug.title, year: sug.year, day: day,
    savingYuan: sug.savingYuan };
  s.suggestionsApplied.push(rec);
  if (s.suggestionsApplied.length > TAXFILE_PARAMS.recordCap) {
    s.suggestionsApplied.splice(0, s.suggestionsApplied.length - TAXFILE_PARAMS.recordCap);
  }
  s.savingsByYear[sug.year] = _tfSavingsYuan(sug.year) + sug.savingYuan;
  s.lastDay = day;
  var text = '顾问建议「' + sug.title + '」落地了，' + sug.year + '年预计省下（' +
    TAXFILE_ESTIMATE_LABEL + '）' + _tfMoney(sug.savingYuan) +
    '，已记台账，往后预缴与汇算时抵减。风险提醒：' + sug.risk;
  _tfLog(s, day, text, 0);
  _tfBump();
  return { ok: true, suggestion: rec, savingYuan: sug.savingYuan,
    savingsYuan: _tfSavingsYuan(sug.year), text: text };
}

/* ================= 日界推进（幂等） =================
 * 只提醒：代缴个税逾期、顾问到期。不替老板自动扣税。 */
function taxfileV259Tick(day) {
  var s = _tfPeek();
  if (!s) return { ok: true, changed: false }; /* 没办过就零变化 */
  _tfHeal(s);
  var target = _tfNum(day) != null ? Math.floor(day) : _tfDay();
  if (target <= s.lastTickDay) return { ok: true, changed: false };
  var changed = false;
  var view = _tfWithholdingView();
  if (view.available) {
    view.buckets.forEach(function (b) {
      if (b.outstandingYuan > 0 && b.dueDay != null && target > b.dueDay) {
        var key = 'overdue:' + (b.ym || '此前');
        if (!s.notices[key]) {
          s.notices[key] = target;
          _tfLog(s, target, b.label + '代缴个税 ' + _tfMoney(b.outstandingYuan) +
            ' 已过申报期限，滞纳金按日万分之五在涨，请尽快申报缴清。', 0);
          _tfFeed('代缴个税逾期', b.label + '待缴 ' + _tfMoney(b.outstandingYuan) + '，请尽快申报缴清。');
          changed = true;
        }
      }
    });
  }
  var adv = _tfAdvisorView();
  if (adv.hired && target > adv.untilDay) {
    var akey = 'advisor-expired:' + adv.untilDay;
    if (!s.notices[akey]) {
      s.notices[akey] = target;
      _tfLog(s, target, '税务筹划顾问聘期已到（到' + _tfDateText(adv.untilDay) + '），没有自动续费；要继续用顾问的建议，请亲手续聘。', 0);
      _tfFeed('顾问聘期已到', '税务筹划顾问聘期已到，没有自动续费。');
      changed = true;
    }
  }
  s.lastTickDay = target;
  s.lastDay = Math.max(s.lastDay, target);
  if (changed) _tfBump();
  return { ok: true, changed: changed };
}

/* ================= 总览（只读现算，不落键、不动现金） ================= */
function taxfileOverview() {
  var s = _tfPeek();
  var ym = _tfYmOfDay(_tfDay());
  var p = _tfYmParts(ym);
  var year = p ? p.y : null;
  var bal = year != null ? _tfBalance(year, p.m) : null;
  var adv = _tfAdvisorView();
  var savings = year != null ? _tfSavingsYuan(year) : 0;
  var estTotal = bal && bal.estimate.available ? bal.estimate.totalYuan : null;
  return {
    started: !!s,
    withholding: _tfWithholdingView(),
    filings: s && Array.isArray(s.filings) ? s.filings.slice() : [],
    currentYear: year,
    currentQuarter: p ? Math.ceil(p.m / 3) : null,
    estimate: bal ? bal.estimate : null,
    simPaidYuan: bal ? bal.simPaidYuan : null,
    simPendingYuan: bal ? bal.simPendingYuan : null,
    prepaidYuan: bal ? bal.prepaidYuan : 0,
    savingsYuan: savings,
    balanceYuan: bal ? bal.balanceYuan : null,
    prepayments: s && Array.isArray(s.prepayments) ? s.prepayments.slice() : [],
    settlements: s && Array.isArray(s.settlements) ? s.settlements.slice() : [],
    advisor: adv,
    suggestions: _tfSuggestions(),
    savingsRiskNote: (estTotal != null && estTotal > 0 &&
        savings > estTotal * TAXFILE_PARAMS.savingsRiskRatio)
      ? '今年顾问建议已按' + TAXFILE_ESTIMATE_LABEL + '省下的 ' +
        _tfMoney(savings) + ' 超过估算应缴（' + TAXFILE_ESTIMATE_LABEL + '）两成，' +
        '税务核查的风险在涨，发票、合同与申报凭证务必留齐。'
      : '',
    netBenefitYuan: savings - adv.feesPaidYuan,
    estimateLabel: TAXFILE_ESTIMATE_LABEL,
    log: s && Array.isArray(s.log) ? s.log.slice() : []
  };
}

/* ================= 界面 ================= */
function taxfileHTML() {
  var ov = taxfileOverview();
  var w = ov.withholding;
  var h = '<div class="taxfile-card">';
  h += '<h3>税务申报</h3>';
  h += '<p>代扣的个税按月申报缴清，增值税与企业所得税按季预缴、年底汇算多退少补。' +
    '不办就什么都不动，每一笔缴清都记台账，不会重复缴。</p>';

  h += '<h4>新股东分红代缴个税</h4>';
  if (!w.available) {
    h += '<p>' + _tfEsc(w.note) + '</p>';
  } else {
    h += '<p>' + _tfEsc(w.note) +
      (w.capitalTaxPayableYuan != null
        ? '公司代扣待缴合计 ' + _tfMoney(w.capitalTaxPayableYuan) +
          '（含创始人分红、薪酬等代扣），这里只申报新股东分红这一截。'
        : '') + '</p>';
    if (w.buckets.length) {
      h += '<ul>';
      w.buckets.forEach(function (b) {
        h += '<li>' + _tfEsc(b.label) + '代扣 ' + _tfMoney(b.withheldYuan) +
          '，已缴 ' + _tfMoney(b.paidYuan) + '，待缴 ' + _tfMoney(b.outstandingYuan);
        if (b.outstandingYuan > 0 && b.dueDay != null) {
          h += '，申报期限到' + _tfDateText(b.dueDay);
        }
        if (b.overdueDays > 0) {
          h += '，已逾期 ' + b.overdueDays + ' 天，滞纳金 ' + _tfMoney(b.lateFeeYuan);
        }
        h += '。';
        if (b.outstandingYuan > 0 && b.ym) {
          h += ' <button onclick="GAME.mut.taxfile.fileWithholding(\'' + _tfJsId(b.ym) +
            '\')">申报缴清 ' + _tfMoney(b.outstandingYuan + b.lateFeeYuan) + '</button>';
        } else if (b.outstandingYuan > 0) {
          h += ' <button onclick="GAME.mut.taxfile.fileWithholding()">申报缴清 ' +
            _tfMoney(b.outstandingYuan + b.lateFeeYuan) + '</button>';
        }
        h += '</li>';
      });
      h += '</ul>';
    }
  }

  h += '<h4>增值税与企业所得税</h4>';
  var est = ov.estimate;
  if (!est || !est.available) {
    h += '<p>' + _tfEsc(est ? est.note : '今年的月账暂无，应缴先标暂无，不编数。') + '</p>';
  } else {
    h += '<p>' + ov.currentYear + '年以来估算应缴（' + TAXFILE_ESTIMATE_LABEL + '）' +
      _tfMoney(est.totalYuan) +
      '：增值税（' + TAXFILE_ESTIMATE_LABEL + '）' + _tfMoney(est.vatYuan) +
      '、附加（' + TAXFILE_ESTIMATE_LABEL + '）' + _tfMoney(est.surtaxYuan) +
      '、企业所得税（' + TAXFILE_ESTIMATE_LABEL + '）' + _tfMoney(est.citYuan) +
      '。' + _tfEsc(est.note) + '</p>';
    h += '<p>已申报 ' + _tfMoney((ov.simPaidYuan || 0) + (ov.simPendingYuan || 0)) +
      '（已缴 ' + _tfMoney(ov.simPaidYuan) + '、申报单待缴 ' + _tfMoney(ov.simPendingYuan) +
      '），本域已预缴 ' + _tfMoney(ov.prepaidYuan) + '，顾问已按' +
      TAXFILE_ESTIMATE_LABEL + '省下 ' + _tfMoney(ov.savingsYuan) +
      '，按' + TAXFILE_ESTIMATE_LABEL + '还差 ' +
      _tfMoney(Math.max(0, ov.balanceYuan || 0)) + '。已申报的不重复缴。</p>';
    if (ov.balanceYuan > 0) {
      h += '<p><button onclick="GAME.mut.taxfile.prepayQuarter()">第' +
        ov.currentQuarter + '季度预缴（按' + TAXFILE_ESTIMATE_LABEL + '）' +
        _tfMoney(ov.balanceYuan) + '</button></p>';
    }
    h += '<p><button onclick="GAME.mut.taxfile.annualSettle(' + (ov.currentYear - 1) +
      ')">' + (ov.currentYear - 1) + '年汇算多退少补（按全年' +
      TAXFILE_ESTIMATE_LABEL + '）</button></p>';
  }
  if (ov.prepayments.length || ov.settlements.length) {
    h += '<ul>';
    ov.prepayments.slice(-4).forEach(function (r) {
      h += '<li>' + _tfDateText(r.day) + '：' + _tfEsc(r.note) + '</li>';
    });
    ov.settlements.slice(-4).forEach(function (r) {
      h += '<li>' + _tfDateText(r.day) + '：' + _tfEsc(r.note) + '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>税务筹划顾问</h4>';
  var adv = ov.advisor;
  if (!adv.hired) {
    h += '<p>还没聘顾问。聘一年 ' + _tfMoney(adv.feeYuan) +
      '，顾问按真实月账给节税建议，落地一条省一条，省下的按' +
      TAXFILE_ESTIMATE_LABEL + '记台账抵减预缴与汇算。</p>';
    h += '<p><button onclick="GAME.mut.taxfile.hireAdvisor()">聘请顾问一年（' +
      _tfMoney(adv.feeYuan) + '）</button></p>';
  } else {
    h += '<p>顾问聘期到' + _tfDateText(adv.untilDay) +
      (adv.active ? '' : '，已经到期，没有自动续费') +
      '，一共付了顾问费 ' + _tfMoney(adv.feesPaidYuan) +
      '，今年建议已按' + TAXFILE_ESTIMATE_LABEL + '省下 ' +
      _tfMoney(ov.savingsYuan) + '。</p>';
    h += '<p><button onclick="GAME.mut.taxfile.hireAdvisor()">续聘顾问一年（' +
      _tfMoney(adv.feeYuan) + '）</button></p>';
    h += '<ul>';
    ov.suggestions.forEach(function (sg) {
      h += '<li>' + _tfEsc(sg.title) + '：' + _tfEsc(sg.desc) +
        '风险提醒：' + _tfEsc(sg.risk);
      if (sg.applied) {
        h += '今年已落地，按' + TAXFILE_ESTIMATE_LABEL + '省下的 ' +
          _tfMoney(sg.appliedSavingYuan) + ' 已记台账。';
      } else if (sg.available && adv.active) {
        h += ' <button onclick="GAME.mut.taxfile.applySuggestion(\'' + _tfJsId(sg.id) +
          '\')">落地这条，预计省（' + TAXFILE_ESTIMATE_LABEL + '）' +
          _tfMoney(sg.savingYuan) + '</button>';
      }
      h += '</li>';
    });
    h += '</ul>';
    if (ov.savingsRiskNote) h += '<p>' + _tfEsc(ov.savingsRiskNote) + '</p>';
  }

  h += '<h4>申报记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。申报缴清、预缴、汇算与顾问建议落地的每一笔都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (entry) {
      h += '<li>' + _tfDateText(entry.day) + '：' + _tfEsc(entry.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel) {
      GAME.sel.taxfileOverview = taxfileOverview;
      GAME.sel.taxfileWithholdingPaidYuan = taxfileWithholdingPaidYuan;
    }
    if (GAME.mut) {
      if (!GAME.mut.taxfile) GAME.mut.taxfile = {};
      GAME.mut.taxfile.fileWithholding = taxfileFileWithholding;
      GAME.mut.taxfile.prepayQuarter = taxfilePrepayQuarter;
      GAME.mut.taxfile.annualSettle = taxfileAnnualSettle;
      GAME.mut.taxfile.hireAdvisor = taxfileHireAdvisor;
      GAME.mut.taxfile.applySuggestion = taxfileApplySuggestion;
      GAME.mut.taxfile.tick = taxfileV259Tick;
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/taxfile.js，store.js 之后
 *    即可（全守卫；代缴账只读窥视 GAME.state.capops
 *    .newHolderDiv，月账守卫读 finLedgerMonths / finMonthPL，
 *    已申报单只读 SIM.tax，加载顺序不限）。全局名：
 *    TAXFILE_PARAMS / taxfileFileWithholding /
 *    taxfilePrepayQuarter / taxfileAnnualSettle /
 *    taxfileHireAdvisor / taxfileApplySuggestion /
 *    taxfileV259Tick / taxfileRestore / taxfileOverview /
 *    taxfileHTML / taxfileWithholdingPaidYuan。
 * 2) 日界 tick：在日界推进处调 taxfileV259Tick(day)（幂等；
 *    没办过时零变化，只提醒代缴逾期与顾问到期，不自动扣税）。
 * 3) save.js：白名单加 taxfile 一键，恢复段调
 *    taxfileRestore()（没这个键不落键；只自愈自己的台账，
 *    防串档重放）。format 不用升。
 * 4) 界面挂载：财务或 CEO 总览拼 taxfileHTML()；按钮 onclick
 *    直调 GAME.mut.taxfile.*（fileWithholding / prepayQuarter /
 *    annualSettle / hireAdvisor / applySuggestion），宿主在
 *    调用后重渲染本卡片，失败时把返回的 reason 显示给老板。
 *    只读入口 taxfileOverview() / GAME.sel.taxfileOverview()。
 * 5) 防双扣对平（需 capops / capital 侧配合展示）：本域不改
 *    capops 代缴账与资本账 taxPayableC。待缴余额以「累计
 *    代扣 − taxfileWithholdingPaidYuan()」为准，缴清后归零；
 *    capops 界面展示待缴、capital 展示代缴合计时请扣减只读
 *    出口 taxfileWithholdingPaidYuan()（新股东这一截），
 *    否则那边仍显示未扣减的累计数。增值税 / 企税预缴与汇算
 *    已抵减 SIM.tax 已缴与待缴申报单，不与财务申报单双扣。
 * 6) 估算口径标注（v2.60）：估算数统一标注「估算」
 *    （TAXFILE_ESTIMATE_LABEL，overview.estimateLabel 与
 *    estimate/suggestions 的 basisLabel 同值），实缴数不带；
 *    宿主若另行展示本域估算数，请带同一标注，计算未改。 */
