/* ================= 企业信用 · 记录与报告（sandbox/credit/credit.js） =================
 * 依据 CREDIT-DESIGN.md 一期范围实现：
 *   · GAME.state.credit 域（懒种子，模式同 delivery.js 的 delivState）：
 *     ledger 事实流水 / loanNotes 信贷账户索引 / taxGrade 纳税等级 /
 *     public 公共记录 / inquiries 查询记录 / repairs 修复申请 / tier 梯度缓存。
 *   · 一期落账三类：信贷（op385 台账逐笔转记 + 利息滚本 + 结清；银行贷款
 *     到期逾期分档，银行域未上线时只留判定函数）、纳税（账单生成 / 逾期 /
 *     缴纳 / 欠税，全部由日界巡查 SIM.tax 的真实状态差分产生，不改 SIM）、
 *     查询（银行申请时硬查询、玩家自查软查询）。
 *   · 追溯种子（§10.3）：¥180 万旧贷建存量账户（只有账户、无逐笔流水）；
 *     已有 op385 逐笔按 takenDay 转记；SIM.tax.history 现存条目逐条转记；
 *     用工 / 供应商 / 公共一律空账开局，不编造。
 *   · 纳税等级：初始 B（存量推定）+ 即时调整（欠税降一档、税务处罚直降 D）
 *     + 年度评定（每年 4 月评上一年度）+ 复评通道（15 天出结果）。
 *   · 信用报告五部分现算、信用日历（还款日 / 申报日）、财务中心「企业信用」页。
 *   · 银行读数走 GAME.sel.creditBankFeed()（§13），公式在银行侧，本文件只供事实。
 * 供应商 / 房东 / 公共记录一期只记不用：落账入口与数据结构到位，使用方
 * 效果（账期梯度、押金、拒租、公示外溢）不在一期接。
 * 红线：3.85% 存量贷款一行不改（只读 money.loans 原台账，金额不存第二份）；
 * 现有规则数值不改；不新增总部部门；写钱只走 GAME.mut.money（本模块一期
 * 不产生任何现金支出，罚款在二期）。
 * 日推进：订阅 GAME 'time' 事件按天去重自跑，不改 SIM。
 * 就绪旗 CREDIT_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 CREDIT_PARAMS 参数区，可调数值集中于此。
 */
var CREDIT_READY = false;

/* ================= 参数区（可调数值集中于此，函数内不散写） ================= */
var CREDIT_PARAMS = {
  openDay: 214,              // 开局锚定日（设计稿 §10.1 示例 tierDay/sinceDay=214；store.js 日历锚点同日）
  ledgerCap: 800,            // 事实流水上限，滚动只丢「良好」级旧账（§10.1，与配送 ledger 同量级）
  retainBadDays: 180,        // 逾期记录结清后在报告正文保留天数，满后转历史区、银行读数权重归零（§3.3，§16-③推荐值）
  inquiryKeepDays: 180,      // 查询记录保留天数（§3.5 / §10.1）
  inquiryWindowDays: 30,     // 硬查询收紧统计窗（§3.5）
  hardInquiryTighten: 3,     // 近 30 天硬查询 ≥3 次起收紧（§3.5，§16-⑤推荐值）
  hardInquiryReject: 5,      // 近 30 天硬查询 ≥5 次四大行与招行拒新申请（§3.5）
  overdueStage1Max: 30,      // 逾期分档：1–30 天轻微（§3.2）
  overdueStage2Max: 90,      // 逾期分档：31–90 天一般、90+ 严重（§3.2）
  tier2OverdueDays: 15,      // 逾期 >15 天未结清进 2 档（§7）
  publicityDays: { '轻微': 30, '一般': 90, '严重': 180 }, // 公共记录公示期（§5.2 / §8 最短公示期同数）
  repairReviewDays: 10,      // 公共记录修复审核天数，现实口径 7–15 天取中值（§8）
  repairRepeatWindowDays: 90, // 修复后 90 天内再犯同类，公示期翻倍（§8）
  taxReevalDays: 15,         // 纳税复评出结果天数（§4.2 / §8）
  taxEvalMonth: 4,           // 年度评定月份：每年 4 月评上一年度（§4.2，§16-①推荐值）
  taxArrearsPenaltyDays: 15, // 欠税经催告期（账单逾期 >15 天）仍未缴 → 税务处罚记录（§5.1）
  initialTaxGrade: 'B',      // 初始纳税等级（§4.2，§16-②推荐值：已运营多年、无已知不良）
  dGradeInvoiceCap: 0.5,     // D 级期间进项发票取得比例的制度上限（§4.3，§16-⑥推荐值；一期只供读数，不回压 SIM）
  protectionDays: 30,        // 开局保护期天数：只记不用，梯度后果不生效（§13 / §14，与观察期同窗 214–243）
  readGraceDays: 7,          // 老存档读档宽限天数：宽限内负面事实只记提示级、不进梯度（§14）
  calendarAheadDays: 60,     // 信用日历默认向后看的天数（§11）
  oldLoanRef: 'old180',      // ¥180 万存量旧贷的账户号（§3.1 / §10.3）
  oldLoanAmount: 1800000,    // 旧贷金额仅用于种子时校验总额构成，报告金额仍读 GAME 债务总额减台账余额，不存第二份
};
var CREDIT_TIER_NAMES = ['正常', '关注', '不良', '严重失信']; // §7 四档（名单档三期，一期不进）
var CREDIT_GRADE_LADDER = ['D', 'C', 'B', 'A'];               // 纳税等级升降梯（M 为资料不足档，不在升降梯上，§4.2）

/* ================= 工具：时间 / 金额 / 文案 ================= */
function creditNow() {
  /* 时间源以 GAME.state.time 为准（中央数据仓是唯一时间源，store.js 契约；
   * 与 capital/bank/finance 各模块同口径）。2026-12-04 修复：此前优先读
   * SIM.day，而宿主直跳路径（GAME.mut.time.advanceDays / advanceMinutes）
   * 只推 GAME 时间、不推 SIM.day，creditDay() 永远停在种子日，creditDaily
   * 被 _tickDay 去重永久挡住——借款后推进一天也落不了「借款发生」流水。
   * SIM.tick 路径下两者经 gDay 代理同步，改序不影响真实推进。 */
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return { day: GAME.state.time.day, min: GAME.state.time.min || 0 }; } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.day === 'number') return { day: SIM.day, min: SIM.min || 0 }; } catch (e) {}
  return { day: CREDIT_PARAMS.openDay, min: 630 };
}
function creditDay() { return creditNow().day; }
function creditFmtDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1)); // 第 1 天 = 2026-05-04（store.js 日历锚点）
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function creditDateOf(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4); dt.setDate(dt.getDate() + (day - 1)); return dt;
}
function creditMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function creditCompany() {
  try { if (typeof COMPANY !== 'undefined' && COMPANY) return COMPANY; } catch (e) {}
  return '行无疆餐饮管理有限公司';
}
function creditEsc(s) { return String(s == null ? '' : s); }

/* ================= 状态：GAME.state.credit 懒种子 ================= */
function creditState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.credit : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      ledger: [],        // 事实流水（唯一底账）：{ id, day, cat, kind, ref, amount?, days?, level, note }
      loanNotes: {},     // 信贷账户索引：{ [loanRef]: { src:'op385'|'old180'|'bank', takenDay, dueDay|null } }，金额永远读原台账
      taxGrade: null,    // 种子时建：{ grade, sinceDay, lastEvalDay, nextEvalDay, hist:[{day,grade,via,why}] }
      public: [],        // 公共记录：{ id, day, kind, title, storeId?, amount?, level, status, publicUntil, repairDay? }
      inquiries: [],     // 查询记录：{ day, by, reason, hard }
      repairs: [],       // 修复申请：{ id, publicId?, taxRef?, applyDay, status, doneDay? }
      tier: 0, tierDay: 0, // 失信梯度缓存（日界重算；真值可由 ledger+public 复算）
      seq: 0,
      _seedDay: 0, _tickDay: 0,
      _loanBal: {},      // 各信贷账户上次巡查到的余额（差分判还款 / 结清 / 滚本，不进报告）
      _ovStage: {},      // 银行贷款逾期档位：{ [loanRef]: 0|1|2|3 }
      _taxSeen: {},      // 已落账的税务账单 id：{ [billId]: 'seen'|'overdue'|'arrears'|'filed' }
      _taxHistSeen: 0,   // SIM.tax.history 已转记条数（history 是 unshift 新在前，按内容指纹去重见 _creditTaxSync）
      _taxHistKeys: {},
      _lastEvalYear: 0,  // 已评定的年度（评的是上一年）
      _droppedFrom: null, // 即时降级前的等级（复评恢复上限用）
      protectUntil: 0,   // 开局保护期截止日（含）：此前负面事实只记不用（梯度不生效）
      graceUntil: 0,     // 读档宽限截止日（含）：宽限内负面事实记提示级、不进梯度判定
    };
    try { GAME.state.credit = st; } catch (e) {}
    creditSeed(st);
  }
  if (!st.ledger) st.ledger = [];
  if (!st.loanNotes) st.loanNotes = {};
  if (!st.public) st.public = [];
  if (!st.inquiries) st.inquiries = [];
  if (!st.repairs) st.repairs = [];
  if (!st._loanBal) st._loanBal = {};
  if (!st._ovStage) st._ovStage = {};
  if (!st._taxSeen) st._taxSeen = {};
  if (!st._taxHistKeys) st._taxHistKeys = {};
  if (!st.taxGrade) creditSeedTaxGrade(st);
  return st;
}
function creditNextEvalDay(fromDay) {
  // 下一个 4 月 1 日对应的游戏日（§4.2 年度评定）
  var dt = creditDateOf(fromDay);
  var y = dt.getFullYear();
  var cand = new Date(y, CREDIT_PARAMS.taxEvalMonth - 1, 1);
  if (dt >= cand) cand = new Date(y + 1, CREDIT_PARAMS.taxEvalMonth - 1, 1);
  // 游戏日换算：第 1 天 = 2026-05-04
  var base = new Date(2026, 4, 4);
  return Math.round((cand - base) / 86400000) + 1;
}
function creditSeedTaxGrade(st) {
  var day = creditDay();
  st.taxGrade = {
    grade: CREDIT_PARAMS.initialTaxGrade, sinceDay: day, lastEvalDay: 0,
    nextEvalDay: creditNextEvalDay(day),
    hist: [{ day: day, grade: CREDIT_PARAMS.initialTaxGrade, via: '存量推定', why: '公司已运营多年，无已知不良' }],
  };
  return st.taxGrade;
}
/* 追溯种子（§10.3）：只把台账里真实存在的存量转成底账起点，无台账的一律空账。 */
function creditSeed(st) {
  st = st || creditState();
  var day = creditDay();
  st._seedDay = day;
  st.tierDay = day;
  /* 保护窗 = 开局日起 protectionDays 天（含首尾）：第 214–243 天，第 244 天起全量生效（§13） */
  st.protectUntil = (day <= CREDIT_PARAMS.openDay + CREDIT_PARAMS.protectionDays - 1)
    ? CREDIT_PARAMS.openDay + CREDIT_PARAMS.protectionDays - 1 : day;
  st.graceUntil = day + CREDIT_PARAMS.readGraceDays;
  /* 信贷：¥180 万旧贷建存量账户——只有账户、没有逐笔流水，状态推定正常 */
  st.loanNotes[CREDIT_PARAMS.oldLoanRef] = { src: 'old180', takenDay: day, dueDay: null };
  /* 信贷：已有 op385 逐笔按 takenDay 转记借款事实（老存档读档时服务此条） */
  var loans = [];
  try { loans = (GAME.state.money && GAME.state.money.loans) || []; } catch (e) { loans = []; }
  loans.forEach(function (ln) {
    if (!ln || ln.kind !== 'op385' || !ln.id) return;
    st.loanNotes[ln.id] = { src: 'op385', takenDay: ln.takenDay || day, dueDay: null };
    st._loanBal[ln.id] = ln.balance || 0;
    creditRecord('信贷', '借款发生', ln.id, { day: ln.takenDay || day, amount: ln.principal || ln.balance || 0, level: '良好', note: '存量推定' });
  });
  /* 纳税：SIM.tax.history 现存条目逐条转记；无条目时不生成逐期事实，只给 B 级推定 */
  creditSeedTaxGrade(st);
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.tax && Array.isArray(SIM.tax.history)) {
      SIM.tax.history.forEach(function (h) {
        if (!h) return;
        var key = (h.day || 0) + '|' + (h.period || '') + '|' + (h.title || '');
        st._taxHistKeys[key] = true;
        creditRecord('纳税', (h.lateFee > 0) ? '逾期缴纳' : '按时缴纳', h.period || h.title || '', {
          day: h.day || day, amount: h.totalPaid || h.taxDue || 0, level: '良好', note: '存量推定',
        });
      });
    }
  } catch (e) {}
  /* 用工 / 供应商 / 公共：空账开局（§10.3，不编造） */
  st._tickDay = day;
  return st;
}
/* 存档恢复后调用（save.js ②c）：宽限 7 天、巡查基线对齐到今天，不重放历史。 */
function creditRestore() {
  var st = creditState();
  var day = creditDay();
  st.graceUntil = Math.max(st.graceUntil || 0, day + CREDIT_PARAMS.readGraceDays);
  st._tickDay = day;
  /* 余额基线按当前台账对齐：恢复后第一天的差分不把存量误判成还款 / 滚本 */
  try {
    var loans = (GAME.state.money && GAME.state.money.loans) || [];
    loans.forEach(function (ln) {
      if (ln && ln.kind === 'op385' && ln.id) {
        if (!st.loanNotes[ln.id]) st.loanNotes[ln.id] = { src: 'op385', takenDay: ln.takenDay || day, dueDay: null };
        st._loanBal[ln.id] = ln.balance || 0;
      }
    });
  } catch (e) {}
  creditExpirePublic(st, day);
  creditRecomputeTier(st, day);
  return st;
}

/* ================= 落账：事实流水唯一入口（只许追加） ================= */
/* GAME.mut.credit.record 的实现。各系统落账都走这里；本模块内部巡查也走这里。 */
function creditRecord(cat, kind, ref, opts) {
  opts = opts || {};
  var st = creditState();
  var day = (typeof opts.day === 'number') ? opts.day : creditDay();
  var level = opts.level || '良好';
  /* 保护期与读档宽限：负面事实照记，但只记提示级、不进梯度判定（§13 / §14） */
  var noTier = false;
  if ((level === '不良' || level === '严重') && day > (st._seedDay || 0)) {
    if (day <= (st.protectUntil || 0) || day <= (st.graceUntil || 0)) noTier = true;
  }
  if (noTier) level = '提示';
  st.seq++;
  var e = {
    id: 'CR' + st.seq, day: day, cat: cat, kind: kind, ref: (ref == null ? '' : String(ref)),
    level: level, note: opts.note || '',
  };
  if (typeof opts.amount === 'number') e.amount = Math.round(opts.amount);
  if (typeof opts.days === 'number') e.days = opts.days;
  if (noTier) {
    e._noTier = true;
    /* 梯度生效时点分两种（§13 / §14）：保护期内产生的事实只是保护期内不生效，
     * 保护期满（且不在读档宽限内）后全量生效，_tierFrom 记生效首日；
     * 纯读档宽限内（已过保护期）产生的负面事实永不进梯度判定。 */
    if (day > (st.protectUntil || 0)) e._neverTier = true;
    else e._tierFrom = Math.max(st.protectUntil || 0, st.graceUntil || 0) + 1;
  }
  st.ledger.push(e);
  /* 上限滚动：只丢最旧的「良好」级，不良 / 严重永不滚动掉（§10.1） */
  while (st.ledger.length > CREDIT_PARAMS.ledgerCap) {
    var idx = -1;
    for (var i = 0; i < st.ledger.length; i++) { if (st.ledger[i].level === '良好') { idx = i; break; } }
    if (idx < 0) break;
    st.ledger.splice(idx, 1);
  }
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('credit', { type: 'record', entry: e }); } catch (err) {}
  /* 纳税即时调整（§4.2）：欠税发生降一档、税务处罚直降 D，在落账时点同步发生。
   * 保护期 / 宽限只拦失信梯度判定（§13 / §14），不拦纳税等级的即时调整。 */
  if (cat === '纳税') {
    if (kind === '欠税发生') creditTaxInstantDrop(st, '欠税未缴');
    if (kind === '税务处罚') creditTaxInstantDrop(st, '税务处罚', true);
  }
  return e;
}
/* 查询记录（§3.5）：银行申请贷款时由银行侧调 creditNoteInquiry(bankId,'贷款审批',true)；
 * 玩家自查报告记软查询，不产生任何负面效果。 */
function creditNoteInquiry(by, reason, hard) {
  var st = creditState();
  var day = creditDay();
  st.inquiries.push({ day: day, by: String(by || 'self'), reason: String(reason || ''), hard: !!hard });
  var cut = day - CREDIT_PARAMS.inquiryKeepDays;
  st.inquiries = st.inquiries.filter(function (q) { return q.day > cut; });
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('credit', { type: 'inquiry', by: by, hard: !!hard }); } catch (e) {}
  return st.inquiries[st.inquiries.length - 1];
}

/* ================= 纳税等级：即时调整 / 年度评定 / 复评 ================= */
function creditGradeIdx(g) { return CREDIT_GRADE_LADDER.indexOf(g); } // D=0 C=1 B=2 A=3；M 不在梯上
function creditSetGrade(st, grade, via, why) {
  var tg = st.taxGrade;
  if (!tg || tg.grade === grade) return false;
  tg.grade = grade;
  tg.sinceDay = creditDay();
  tg.hist.push({ day: creditDay(), grade: grade, via: via, why: why || '' });
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('credit', { type: 'taxGrade', grade: grade, via: via }); } catch (e) {}
  return true;
}
function creditTaxInstantDrop(st, why, toD) {
  var tg = st.taxGrade;
  if (!tg) return;
  var cur = (tg.grade === 'M') ? 'B' : tg.grade; // M 按 B 下限读（§4.3）
  if (st._droppedFrom == null) st._droppedFrom = cur;
  if (toD) { creditSetGrade(st, 'D', '即时调整', why); return; }
  var idx = creditGradeIdx(cur);
  if (idx > 0) creditSetGrade(st, CREDIT_GRADE_LADDER[idx - 1], '即时调整', why);
}
/* 年度评定（§4.2 指标查表）：读上一个日历年度的纳税事实出档。 */
function creditTaxYearFacts(year) {
  var st = creditState();
  var f = { filed: 0, onTime: 0, overdueFiled: 0, overduePeriods: 0, arrearsOpen: 0, arrearsPaid: 0, penalty: 0, taxPaid: 0 };
  var arrearsByRef = {};
  st.ledger.forEach(function (e) {
    if (e.cat !== '纳税') return;
    if (creditDateOf(e.day).getFullYear() !== year) return;
    if (e.kind === '按时缴纳') { f.filed++; f.onTime++; f.taxPaid += e.amount || 0; }
    else if (e.kind === '逾期缴纳') { f.filed++; f.overdueFiled++; f.taxPaid += e.amount || 0; }
    else if (e.kind === '逾期申报') { f.overduePeriods++; }
    else if (e.kind === '欠税发生') { arrearsByRef[e.ref] = (arrearsByRef[e.ref] || 0) + (e.amount || 0); }
    else if (e.kind === '欠税缴清') { f.arrearsPaid++; if (arrearsByRef[e.ref] != null) delete arrearsByRef[e.ref]; }
    else if (e.kind === '税务处罚') { f.penalty++; }
  });
  Object.keys(arrearsByRef).forEach(function (k) { f.arrearsOpen += arrearsByRef[k]; });
  f.arrearsOpenCount = Object.keys(arrearsByRef).length;
  return f;
}
function creditTaxEvalYear(year) {
  var st = creditState();
  var f = creditTaxYearFacts(year);
  var grade, why;
  if (f.filed === 0 && f.overduePeriods === 0) { grade = 'M'; why = year + ' 年度无申报记录，资料不足'; }
  else if (f.arrearsOpen > 0) { grade = 'D'; why = year + ' 年度有欠税未缴清'; }
  else if (f.penalty > 0) { grade = 'D'; why = year + ' 年度有税务处罚'; }
  else if (f.arrearsPaid > 0 || f.overduePeriods + f.overdueFiled > 2) { grade = 'C'; why = year + ' 年度欠税已缴清或逾期超过 2 期'; }
  else if (f.overduePeriods + f.overdueFiled >= 1) { grade = 'B'; why = year + ' 年度逾期申报 ' + (f.overduePeriods + f.overdueFiled) + ' 期，均已补正'; }
  else { grade = 'A'; why = year + ' 年度按时申报、足额缴纳，无逾期无欠税'; }
  st.taxGrade.lastEvalDay = creditDay();
  st.taxGrade.nextEvalDay = creditNextEvalDay(creditDay());
  st._lastEvalYear = year;
  st._droppedFrom = null;
  creditSetGrade(st, grade, '年度评定', why);
  return { year: year, grade: st.taxGrade.grade, facts: f };
}
/* 复评申请（§4.2 / §8）：缴清欠税 + 补申报后可申请，15 天出结果，
 * 最多恢复到降级前一档之下，不一步回满。 */
function creditApplyTaxReeval() {
  var st = creditState();
  if (creditTaxOpenArrears(st).length) return null; // 还有欠税没缴清，不能申请
  for (var i = 0; i < st.repairs.length; i++) if (st.repairs[i].taxRef && st.repairs[i].status === '审核中') return null;
  st.seq++;
  var r = { id: 'CRF' + st.seq, taxRef: '纳税复评', applyDay: creditDay(), status: '审核中' };
  st.repairs.push(r);
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return r;
}
function creditTaxOpenArrears(st) {
  st = st || creditState();
  var open = {};
  st.ledger.forEach(function (e) {
    if (e.cat !== '纳税') return;
    if (e.kind === '欠税发生') open[e.ref] = { ref: e.ref, day: e.day, amount: e.amount || 0 };
    if (e.kind === '欠税缴清') delete open[e.ref];
  });
  return Object.keys(open).map(function (k) { return open[k]; });
}

/* ================= 公共记录与修复（一期：结构与修复线，生成规则二期） ================= */
/* 落一条公共记录（§5.1 字段）。一期不自动生成处罚（生成规则二期），
 * 本函数供二期事件源与协调员拼接时调用；公示期按等级查参数表。 */
function creditAddPublic(kind, title, opts) {
  opts = opts || {};
  var st = creditState();
  var day = creditDay();
  var level = opts.level || '一般';
  var pubDays = CREDIT_PARAMS.publicityDays[level] || CREDIT_PARAMS.publicityDays['一般'];
  /* 修复后 90 天内再犯同类：公示期翻倍（§8） */
  var doubled = st.public.some(function (p) {
    return p.kind === kind && p.status === '已修复' && p.repairDay && (day - p.repairDay) <= CREDIT_PARAMS.repairRepeatWindowDays;
  });
  if (doubled) pubDays *= 2;
  st.seq++;
  var rec = {
    id: 'CP' + st.seq, day: day, kind: kind, title: title, level: level,
    status: '公示中', publicUntil: day + pubDays,
  };
  if (opts.storeId != null) rec.storeId = opts.storeId;
  if (typeof opts.amount === 'number') rec.amount = Math.round(opts.amount);
  /* v2.5 修复 · 履行标记：调用方在义务已履行时传 fulfilled（危机结案扣款口），
   * 只记一个标记，不改状态——记录公示期内仍为「公示中」（梯度与公示可见性
   * 不变），公示期满后凭此标记可走修复线。无此标记的记录（老记录、税务处罚）
   * 仍按原口径（status === '已履行'）进修复线。 */
  if (opts.fulfilled) rec.fulfilled = true;
  st.public.push(rec);
  /* v2.5 裁决 1(b)：内调 creditRecord 的宽限标记透传到 public 记录上——
   * 保护期内产生的事实只记提示级、保护期满后生效（_tierFrom），纯读档宽限内
   * 产生的事实永不进梯度（_neverTier）；梯度计数时由 creditPublicCounts 过滤。
   * 不改任何梯度公式、公示期表、修复流程。 */
  var le = creditRecord('公共', kind, rec.id, { day: day, amount: opts.amount, level: level === '严重' ? '严重' : '不良', note: title });
  if (le) {
    if (le._noTier) rec._noTier = true;
    if (le._neverTier) rec._neverTier = true;
    if (typeof le._tierFrom === 'number') rec._tierFrom = le._tierFrom;
  }
  return rec;
}
/* 修复申请（§8 公共记录线）：义务已履行 + 最短公示期已满才能申请。
 * 义务已履行认两处：status === '已履行'（老口径），或 fulfilled 标记
 * （v2.5 修复：危机结案扣款时由落账方记，见 creditAddPublic）。 */
function creditApplyRepair(publicId) {
  var st = creditState();
  var rec = null;
  st.public.forEach(function (p) { if (p.id === publicId) rec = p; });
  if (!rec || (rec.status !== '已履行' && !rec.fulfilled)) return null;
  if (creditDay() < rec.publicUntil) return null;
  for (var i = 0; i < st.repairs.length; i++) if (st.repairs[i].publicId === publicId && st.repairs[i].status === '审核中') return null;
  st.seq++;
  var r = { id: 'CRF' + st.seq, publicId: publicId, applyDay: creditDay(), status: '审核中' };
  st.repairs.push(r);
  rec.status = '修复审核中';
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  return r;
}
function creditProcessRepairs(st, day) {
  st.repairs.forEach(function (r) {
    if (r.status !== '审核中') return;
    if (r.publicId) {
      if (day - r.applyDay < CREDIT_PARAMS.repairReviewDays) return;
      st.public.forEach(function (p) { if (p.id === r.publicId) { p.status = '已修复'; p.repairDay = day; } });
      r.status = '通过'; r.doneDay = day;
      creditRecord('公共', '信用修复', r.publicId, { day: day, level: '良好', note: '公示已撤下' });
    } else if (r.taxRef) {
      if (day - r.applyDay < CREDIT_PARAMS.taxReevalDays) return;
      r.status = '通过'; r.doneDay = day;
      /* 恢复上限：降级前一档之下（§4.2）；没有降级记录时维持现档 */
      var tg = st.taxGrade;
      if (st._droppedFrom) {
        var fromIdx = creditGradeIdx(st._droppedFrom);
        var capIdx = Math.max(0, fromIdx - 1);
        var curIdx = creditGradeIdx(tg.grade === 'M' ? 'B' : tg.grade);
        if (curIdx < capIdx) creditSetGrade(st, CREDIT_GRADE_LADDER[capIdx], '复评', '欠税已缴清，复评恢复');
        st._droppedFrom = null;
      }
      creditRecord('纳税', '复评通过', r.taxRef, { day: day, level: '良好', note: '现等级 ' + tg.grade + ' 级' });
    }
  });
}

/* ================= 失信梯度（§7，日界重算；真值可由 ledger+public 复算） ================= */
/* 一条事实在 day 这一天是否计入梯度判定：普通事实恒计入；保护期事实自
 * _tierFrom 起计入；纯读档宽限事实（_neverTier）永不计入。旧档条目无标记时按计入处理。 */
function creditTierCounts(e, day) {
  if (!e._noTier) return true;
  if (e._neverTier) return false;
  if (e._tierFrom && day < e._tierFrom) return false;
  return true;
}
/* v2.5 裁决 1(b)：public 记录的梯度计数与 ledger 事实同口径——无标记恒计入；
 * 保护期事实自 _tierFrom 起计入；纯读档宽限事实（_neverTier）永不计入。
 * 只在 creditComputeTier 内过滤；creditPublicActive（公示可见性）不过滤。 */
function creditPublicCounts(p, day) {
  if (!p._noTier) return true;
  if (p._neverTier) return false;
  if (p._tierFrom && day < p._tierFrom) return false;
  return true;
}
function creditComputeTier(st, day) {
  st = st || creditState();
  day = day || creditDay();
  var openOverdueSevere = 0, openOverdue15 = 0, openOverdueAny = 0;
  var clearedMinorRetained = 0;
  var loanState = {}; // ref -> { openStage, clearedDay }
  st.ledger.forEach(function (e) {
    if (!creditTierCounts(e, day)) return;
    if (e.cat !== '信贷') return;
    var s = loanState[e.ref] || (loanState[e.ref] = { openDays: 0, clearedDay: 0 });
    if (e.kind === '逾期') {
      /* 未结清逾期天数按到期日现算（§7「逾期 >15 天未结清」看的是今天欠了多久），
       * 不冻结在升档落账那一天的天数上 */
      var dd = st.loanNotes[e.ref] ? st.loanNotes[e.ref].dueDay : null;
      var odNow = (typeof dd === 'number') ? Math.max(e.days || 1, day - dd) : (e.days || 1);
      s.openDays = Math.max(s.openDays, odNow); s.clearedDay = 0;
    }
    if (e.kind === '利息滚本') { /* 滚本是提示级信号，不单独进梯度（§3.2） */ }
    if (e.kind === '逾期结清' || e.kind === '结清') { if (s.openDays > 0) { s.wasOverdue = true; } s.openDays = 0; s.clearedDay = e.day; }
  });
  Object.keys(loanState).forEach(function (k) {
    var s = loanState[k];
    if (s.openDays > CREDIT_PARAMS.overdueStage2Max) openOverdueSevere++;
    if (s.openDays > CREDIT_PARAMS.tier2OverdueDays) openOverdue15++;
    if (s.openDays > 0) openOverdueAny++;
    if (!s.openDays && s.clearedDay && (day - s.clearedDay) <= CREDIT_PARAMS.retainBadDays && s.wasOverdue) clearedMinorRetained++;
  });
  /* 梯度用的未缴欠税只数「计入判定」的事实（宽限事实不进梯度，§14）；
   * creditTaxOpenArrears 本身是事实口径（银行读数 / 复评前置），不在这里过滤 */
  var arrearsByRef = {};
  st.ledger.forEach(function (e) {
    if (e.cat !== '纳税' || !creditTierCounts(e, day)) return;
    if (e.kind === '欠税发生') arrearsByRef[e.ref] = true;
    if (e.kind === '欠税缴清') delete arrearsByRef[e.ref];
  });
  var arrears = Object.keys(arrearsByRef).map(function (k) { return { ref: k }; });
  var arrearsCounted = 0;
  st.ledger.forEach(function (e) { if (e.cat === '纳税' && e.kind === '欠税发生' && creditTierCounts(e, day)) arrearsCounted++; });
  var arrearsCleared = 0;
  st.ledger.forEach(function (e) { if (e.cat === '纳税' && e.kind === '欠税缴清' && creditTierCounts(e, day)) arrearsCleared++; });
  var pubActive = st.public.filter(function (p) { return (p.status === '修复审核中' || (p.status === '公示中' && p.publicUntil > day)) && creditPublicCounts(p, day); });
  var lawsuit = st.public.some(function (p) { return p.kind === '司法诉讼' && p.status !== '已修复'; });
  var taxPenalty = st.ledger.some(function (e) { return e.cat === '纳税' && e.kind === '税务处罚' && creditTierCounts(e, day); });
  var tier = 0;
  if (clearedMinorRetained > 0 || pubActive.length === 1 || (arrearsCounted > 0 && arrears.length === 0)) tier = Math.max(tier, 1);
  if (openOverdue15 > 0 || arrears.length > 0 || pubActive.length >= 2 || lawsuit) tier = Math.max(tier, 2);
  if (openOverdueSevere >= 2 || (arrears.length > 0 && taxPenalty)) tier = Math.max(tier, 3);
  return tier;
}
function creditRecomputeTier(st, day) {
  st = st || creditState();
  day = day || creditDay();
  var t = creditComputeTier(st, day);
  /* 2/3 档解除要走观察期（§7）：全部不良结清后先回 1 档观察，不直接回 0。
   * 观察期只认 _observeUntil 本身：进入观察后缓存 tier 已写成 1，不能再拿
   * tier>=2 当观察中的判据（那样观察期第二天就塌回 0）。 */
  if (t === 0) {
    if (st._observeUntil) {
      if (day < st._observeUntil) t = 1;
      else st._observeUntil = 0;
    } else if (st.tier >= 2) {
      st._observeUntil = day + (st.tier >= 3 ? 60 : 30);
      t = 1;
    }
  } else {
    /* 纯函数算出仍有不良（t>0 来自事实本身）：观察期作废，回到事实档位 */
    st._observeUntil = 0;
  }
  /* 保护期内梯度后果不生效（§13）：缓存照记 0，真实读数由 creditComputeTier 现算可得 */
  if (day <= (st.protectUntil || 0)) t = 0;
  st.tier = t;
  st.tierDay = day;
  return t;
}

/* ================= 派生读数（GAME.sel.credit*，全游戏唯一读口） ================= */
function creditTier() { var st = creditState(); return st.tier || 0; }
function creditTaxGrade() { var st = creditState(); return st.taxGrade ? st.taxGrade.grade : CREDIT_PARAMS.initialTaxGrade; }
function creditPublicActive() {
  var st = creditState();
  var day = creditDay();
  return st.public.filter(function (p) { if (p.status === '修复审核中') return true; return p.status === '公示中' && (typeof p.publicUntil !== 'number' || p.publicUntil > day); });
}
function creditLoanView(loanRef) {
  var st = creditState();
  var note = st.loanNotes[loanRef] || null;
  var bal = null, principal = null, status = '在贷';
  try {
    if (note && note.src === 'op385') {
      var loans = (GAME.state.money && GAME.state.money.loans) || [];
      for (var i = 0; i < loans.length; i++) if (loans[i].id === loanRef) { bal = loans[i].balance; principal = loans[i].principal; }
      if (bal === 0) status = '已结清';
      if (bal === null) status = '已结清';
    } else if (note && note.src === 'old180') {
      var total = (GAME.state.money && GAME.state.money.loan) || 0;
      var op = 0;
      try { if (GAME.sel && GAME.sel.op385Balance) op = GAME.sel.op385Balance(); } catch (e) {}
      bal = Math.max(0, total - op); principal = CREDIT_PARAMS.oldLoanAmount;
      if (bal === 0) status = '已结清';
    } else if (note && note.src === 'bank') {
      var bl = creditBankLoanByRef(loanRef);
      if (bl) { bal = bl.balance != null ? bl.balance : bl.principal; principal = bl.principal; if (bl.status === 'cleared' || bal === 0) status = '已结清'; }
    }
  } catch (e) {}
  var hist = st.ledger.filter(function (e) { return e.cat === '信贷' && e.ref === loanRef; });
  var wasOverdue = hist.some(function (e) { return e.kind === '逾期' || e.kind === '利息滚本'; });
  if (status === '已结清' && wasOverdue) status = '已结清（曾逾期）';
  return { ref: loanRef, note: note, balance: bal, principal: principal, status: status, history: hist };
}
function creditBankLoanByRef(ref) {
  try {
    var bank = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.bank : null;
    var list = (bank && bank.bankLoans) || [];
    for (var i = 0; i < list.length; i++) if (list[i] && (list[i].id === ref || list[i].ref === ref)) return list[i];
  } catch (e) {}
  return null;
}
/* 银行读数包（§13）：repay / tax 两因子换源到本账；inquiries30d 供硬查询收紧规则读。 */
function creditBankFeed() {
  var st = creditState();
  var day = creditDay();
  var rollovers = 0, overdueCount = 0, maxOverdueDays = 0, clearedCount = 0, openOverdue = 0, openOverdueDays = 0;
  var openByRef = {};
  st.ledger.forEach(function (e) {
    if (e.cat !== '信贷') return;
    if (e.kind === '利息滚本') rollovers++;
    if (e.kind === '逾期') {
      overdueCount++; maxOverdueDays = Math.max(maxOverdueDays, e.days || 0);
      /* 未结清天数按到期日现算到今天，不冻结在升档落账日（与梯度同一口径） */
      var dd = st.loanNotes[e.ref] ? st.loanNotes[e.ref].dueDay : null;
      openByRef[e.ref] = (typeof dd === 'number') ? Math.max(e.days || 0, day - dd) : (e.days || 0);
    }
    if (e.kind === '逾期结清') { clearedCount++; delete openByRef[e.ref]; }
    if (e.kind === '结清') { clearedCount++; delete openByRef[e.ref]; }
  });
  Object.keys(openByRef).forEach(function (k) { openOverdue++; openOverdueDays = Math.max(openOverdueDays, openByRef[k]); });
  var taxOverdue365 = 0, taxPaidYear = 0;
  st.ledger.forEach(function (e) {
    if (e.cat !== '纳税' || (day - e.day) > 365) return;
    if (e.kind === '逾期申报' || e.kind === '逾期缴纳') taxOverdue365++;
    if (e.kind === '按时缴纳' || e.kind === '逾期缴纳') taxPaidYear += e.amount || 0;
  });
  var arrears = creditTaxOpenArrears(st);
  var arrearsAmt = arrears.reduce(function (n, a) { return n + (a.amount || 0); }, 0);
  var hard30 = 0;
  st.inquiries.forEach(function (q) { if (q.hard && (day - q.day) <= CREDIT_PARAMS.inquiryWindowDays && q.day <= day) hard30++; });
  return {
    repay: { rollovers: rollovers, overdueCount: overdueCount, maxOverdueDays: maxOverdueDays, clearedCount: clearedCount, openOverdue: openOverdue, openOverdueDays: openOverdueDays },
    tax: { grade: creditTaxGrade(), overduePeriods365: taxOverdue365, arrearsOpen: arrears.length, arrearsAmount: arrearsAmt, paid365: taxPaidYear },
    inquiries30d: hard30,
    tier: creditTier(),
    publicActive: creditPublicActive().length,
  };
}
/* 供应商读的付款画像（§10.2）：一期只有结构与真实落账（二期起有数），不编造。 */
function creditPayFacts(days) {
  var st = creditState();
  var day = creditDay();
  var win = (typeof days === 'number') ? days : 180;
  var f = { days: win, total: 0, onTime: 0, late: 0, openLate: 0, maxLateDays: 0 };
  var open = {};
  st.ledger.forEach(function (e) {
    if (e.cat !== '供应商' || (day - e.day) > win) return;
    if (e.kind === '按时付款') { f.total++; f.onTime++; }
    if (e.kind === '拖欠') { f.total++; f.late++; f.maxLateDays = Math.max(f.maxLateDays, e.days || 0); open[e.ref] = true; }
    if (e.kind === '拖欠结清') { delete open[e.ref]; }
  });
  f.openLate = Object.keys(open).length;
  return f;
}
/* D 级发票上限读数（§4.3）：D 级期间 0.5，其余 1（不回压 SIM，只供读数与拼接时接线）。 */
function creditInvoiceCap() { return creditTaxGrade() === 'D' ? CREDIT_PARAMS.dGradeInvoiceCap : 1; }
/* 信用报告（§3.4 五部分，全部现算、不另存） */
function creditReport() {
  var st = creditState();
  var day = creditDay();
  creditNoteInquirySoft(st, day);
  var openLoans = [];
  Object.keys(st.loanNotes).forEach(function (ref) {
    var v = creditLoanView(ref);
    if (v.balance == null || v.balance > 0) openLoans.push(v);
  });
  var badCurrent = [], badHistory = [];
  var clearedOverdue = {}; // ref -> { clearDay, kinds }
  st.ledger.forEach(function (e) {
    if (e.cat !== '信贷') return;
    if (e.kind === '逾期结清') clearedOverdue[e.ref] = { clearDay: e.day };
  });
  st.ledger.forEach(function (e) {
    if (e.cat !== '信贷') return;
    if (e.kind === '逾期') {
      var cd = clearedOverdue[e.ref];
      if (!cd) badCurrent.push(e);
      else if ((day - cd.clearDay) <= CREDIT_PARAMS.retainBadDays) badCurrent.push({ entry: e, clearDay: cd.clearDay, retainUntil: cd.clearDay + CREDIT_PARAMS.retainBadDays, retained: true });
      else badHistory.push({ entry: e, clearDay: cd.clearDay, retainUntil: cd.clearDay + CREDIT_PARAMS.retainBadDays });
    }
    if (e.kind === '利息滚本' && !clearedOverdue[e.ref]) badCurrent.push(e);
  });
  var pub = creditPublicActive();
  var inq = st.inquiries.filter(function (q) { return (day - q.day) <= CREDIT_PARAMS.inquiryKeepDays; }).slice(-30).reverse();
  return {
    basic: {
      company: creditCompany(),
      founded: creditFmtDate(CREDIT_PARAMS.openDay),
      accountBank: null, // 基本户行随银行系统开户后才有，一期无数据不编造
      taxGrade: creditTaxGrade(),
      tier: creditTier(),
      tierName: CREDIT_TIER_NAMES[creditTier()] || '正常',
      day: day,
    },
    openLoans: openLoans,
    badCurrent: badCurrent,
    badHistory: badHistory,
    publicInfo: { taxGrade: creditTaxGrade(), active: pub, total: st.public.length },
    inquiries: inq,
  };
}
var _creditSelfCheckDay = -1;
function creditNoteInquirySoft(st, day) {
  /* 玩家自查记软查询；同一天多次打开报告只记一笔，避免报告自带刷屏 */
  if (_creditSelfCheckDay === day) return;
  _creditSelfCheckDay = day;
  st.inquiries.push({ day: day, by: 'self', reason: '自查报告', hard: false });
}
/* 信用日历（§11 / §10.2）：还款日（银行贷款到期日）+ 申报日（税务账单到期日）
 * + 评定日 + 公示到期日，全部读真实状态。 */
function creditCalendar(fromDay, toDay) {
  var st = creditState();
  var out = [];
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.tax && Array.isArray(SIM.tax.pendingReturns)) {
      SIM.tax.pendingReturns.forEach(function (r) {
        if (r.dueDay >= fromDay && r.dueDay <= toDay) out.push({ day: r.dueDay, kind: '申报', label: r.period + ' ' + r.title, amount: r.taxDue, overdue: r.status === '逾期' });
      });
    }
  } catch (e) {}
  Object.keys(st.loanNotes).forEach(function (ref) {
    var n = st.loanNotes[ref];
    if (n && n.dueDay && n.dueDay >= fromDay && n.dueDay <= toDay) {
      var v = creditLoanView(ref);
      out.push({ day: n.dueDay, kind: '还款', label: '贷款到期 · ' + ref, amount: v.balance });
    }
  });
  if (st.taxGrade && st.taxGrade.nextEvalDay >= fromDay && st.taxGrade.nextEvalDay <= toDay) {
    out.push({ day: st.taxGrade.nextEvalDay, kind: '评定', label: '纳税信用年度评定', amount: null });
  }
  st.public.forEach(function (p) {
    if ((p.status === '公示中' || p.status === '修复审核中') && p.publicUntil >= fromDay && p.publicUntil <= toDay) {
      out.push({ day: p.publicUntil, kind: '公示到期', label: p.title, amount: p.amount != null ? p.amount : null });
    }
  });
  out.sort(function (a, b) { return a.day - b.day; });
  return out;
}

/* ================= 日界巡查：信贷差分 / 税务差分 / 逾期判定 / 年度评定 ================= */
function creditDailyLoans(st, day) {
  var loans = [];
  try { loans = (GAME.state.money && GAME.state.money.loans) || []; } catch (e) { loans = []; }
  loans.forEach(function (ln) {
    if (!ln || ln.kind !== 'op385' || !ln.id) return;
    if (!st.loanNotes[ln.id]) {
      st.loanNotes[ln.id] = { src: 'op385', takenDay: ln.takenDay || day, dueDay: null };
      st._loanBal[ln.id] = ln.balance || 0;
      creditRecord('信贷', '借款发生', ln.id, { day: ln.takenDay || day, amount: ln.principal || ln.balance || 0, level: '良好', note: '' });
      return;
    }
    var prev = st._loanBal[ln.id];
    if (typeof prev !== 'number') { st._loanBal[ln.id] = ln.balance || 0; return; }
    var bal = ln.balance || 0;
    if (bal < prev) {
      var wasOver = st.ledger.some(function (e) { return e.cat === '信贷' && e.ref === ln.id && (e.kind === '利息滚本'); });
      creditRecord('信贷', '还款', ln.id, { day: day, amount: prev - bal, level: '良好', note: '' });
      if (bal === 0) creditRecord('信贷', wasOver ? '逾期结清' : '结清', ln.id, { day: day, level: '良好', note: wasOver ? '曾有利息滚本' : '' });
    } else if (bal > prev) {
      /* op385 余额只增于利息滚本（新借款是新账户）：现金不足付息、差额滚入本金（§3.2） */
      creditRecord('信贷', '利息滚本', ln.id, { day: day, amount: bal - prev, level: '不良', note: '利息未能按时扣付，差额计入本金' });
    }
    st._loanBal[ln.id] = bal;
  });
  /* 银行贷款（银行域上线后）：到期逾期统一判定（§3.2），每升一档落一笔 */
  try {
    var bank = GAME.state.bank;
    var bl = (bank && bank.bankLoans) || [];
    bl.forEach(function (ln) {
      if (!ln || !ln.id) return;
      var ref = ln.id;
      if (!st.loanNotes[ref]) st.loanNotes[ref] = { src: 'bank', takenDay: ln.takenDay || day, dueDay: ln.dueDay || null };
      var cleared = (ln.status === 'cleared') || (ln.balance != null && ln.balance <= 0);
      var stage = st._ovStage[ref] || 0;
      if (cleared) {
        if (stage > 0) { creditRecord('信贷', '逾期结清', ref, { day: day, level: '良好', note: '逾期后结清' }); st._ovStage[ref] = 0; }
        return;
      }
      if (!ln.dueDay || day <= ln.dueDay) return;
      var od = day - ln.dueDay;
      var want = od > CREDIT_PARAMS.overdueStage2Max ? 3 : od > CREDIT_PARAMS.overdueStage1Max ? 2 : 1;
      if (want > stage) {
        st._ovStage[ref] = want;
        creditRecord('信贷', '逾期', ref, {
          day: day, days: od, amount: ln.balance != null ? ln.balance : ln.principal,
          level: want >= 3 ? '严重' : '不良',
          note: want === 1 ? '逾期（轻微）' : want === 2 ? '逾期（一般）' : '逾期（严重）',
        });
      }
    });
  } catch (e) {}
}
function creditDailyTax(st, day) {
  var tx = null;
  try { tx = (typeof SIM !== 'undefined' && SIM) ? SIM.tax : null; } catch (e) { tx = null; }
  if (!tx) return;
  /* 账单生成 / 逾期 / 欠税：巡查 pendingReturns 的真实状态差分（§2 / §12） */
  (tx.pendingReturns || []).forEach(function (r) {
    if (!r || !r.id) return;
    var seen = st._taxSeen[r.id];
    if (!seen) {
      st._taxSeen[r.id] = 'seen';
      creditRecord('纳税', '应申报', r.id, { day: day, amount: r.taxDue || 0, level: '提示', note: r.period + ' ' + (r.title || '') });
      seen = 'seen';
    }
    if (r.status === '逾期' && seen === 'seen') {
      st._taxSeen[r.id] = 'overdue';
      creditRecord('纳税', '逾期申报', r.id, { day: day, days: Math.max(1, day - (r.dueDay || day)), amount: r.taxDue || 0, level: '不良', note: r.period + ' ' + (r.title || '') });
      creditRecord('纳税', '欠税发生', r.id, { day: day, amount: r.taxDue || 0, level: '不良', note: r.period + ' ' + (r.title || '') });
    }
    /* 欠税催告期满仍未缴 → 税务处罚（§5.1）：落公共记录 + 纳税事实各一笔 */
    if (st._taxSeen[r.id] === 'overdue' && (day - (r.dueDay || day)) > CREDIT_PARAMS.taxArrearsPenaltyDays) {
      st._taxSeen[r.id] = 'penalized';
      creditAddPublic('税务处罚', r.period + ' ' + (r.title || '') + '欠税逾期未缴', { level: '一般' });
      creditRecord('纳税', '税务处罚', r.id, { day: day, amount: r.taxDue || 0, level: '严重', note: '欠税经催告仍未缴纳' });
    }
  });
  /* 缴纳：SIM.tax.history 新增条目逐条转记（history 上限 24 条滚动，本账是全量底账，§13） */
  (tx.history || []).forEach(function (h) {
    if (!h) return;
    var key = (h.day || 0) + '|' + (h.period || '') + '|' + (h.title || '');
    if (st._taxHistKeys[key]) return;
    st._taxHistKeys[key] = true;
    var late = (h.lateFee || 0) > 0;
    /* 找到对应账单 id：按期间 + 名称在已见账单里对（history 不带 id） */
    var ref = h.period || h.title || '';
    creditRecord('纳税', late ? '逾期缴纳' : '按时缴纳', ref, { day: h.day || day, amount: h.totalPaid || h.taxDue || 0, level: late ? '不良' : '良好', note: h.period + ' ' + (h.title || '') + (late ? '（含滞纳金）' : '') });
    /* 该期间若有未缴清的欠税 → 记欠税缴清（即时调整的恢复前置）。
     * 欠税缴清必须记在欠税发生那笔的 ref（账单 id）上：欠税开/关账按 ref 配对
     * （creditTaxOpenArrears / 年度评定同口径），记成期间字符串永远配不上对。 */
    var openArr = null;
    st.ledger.forEach(function (e) {
      if (openArr || e.cat !== '纳税' || e.kind !== '欠税发生') return;
      if ((e.note || '').indexOf(h.period || '∅') < 0) return;
      var cleared = st.ledger.some(function (x) { return x.cat === '纳税' && x.kind === '欠税缴清' && x.ref === e.ref; });
      if (!cleared) openArr = e;
    });
    if (openArr) {
      creditRecord('纳税', '欠税缴清', openArr.ref, { day: h.day || day, amount: h.taxDue || 0, level: '良好', note: h.period + ' 欠税已缴清' });
      /* v2.16：税务处罚缴清联动——同期间的税务处罚公共记录置 fulfilled，
       * status 翻转由同日稍后的 creditExpirePublic 按 day >= publicUntil 执行。 */
      if (h.period) {
        st.public.forEach(function (p) {
          if (p && p.kind === '税务处罚' && p.status === '公示中' && !p.fulfilled && (p.title || '').indexOf(h.period) >= 0) p.fulfilled = true;
        });
      }
    }
  });
}
/* 公示期满流转（v2.16）：到期日当天（day >= publicUntil）执行。
 * 已履行 → status 置「已履行」（撤下公示，写 1 笔公示期满流水）；
 * 未履行 → status 保持「公示中」（不写假状态），但梯度与公示读数到期剔除
 * （读数层见 creditPublicActive / creditComputeTier）。修复审核中的记录
 * 不动（由 creditProcessRepairs 全权负责）。遍历式：快进多日时中间日不补跑，
 * 落点日一次判定全部到期记录，与 advanceDays 单次 emit 同口径。 */
function creditExpirePublic(st, day) {
  st = st || creditState();
  day = day || creditDay();
  var flipped = 0, pending = 0;
  st.public.forEach(function (p) {
    if (!p || p.status !== '公示中') return;
    if (typeof p.publicUntil !== 'number') return;
    if (day < p.publicUntil) return;
    if (p.fulfilled) {
      p.status = '已履行';
      flipped++;
      creditRecord('公共', '公示期满', p.id, { day: day, level: '良好', note: '公示期满，撤下公示' });
    } else {
      pending++;
    }
  });
  return { flipped: flipped, pending: pending };
}
function creditDaily(day) {
  var st = creditState();
  if (st._tickDay === day) return st;
  st._tickDay = day;
  creditDailyLoans(st, day);
  creditDailyTax(st, day);
  creditProcessRepairs(st, day);
  /* 公示期满流转（v2.16）：到期日当天执行，见 creditExpirePublic；已履行 → 已履行（撤下公示），未履行 → 保持公示中但梯度与公示读数到期剔除。 */
  creditExpirePublic(st, day);
  /* 查询记录滚动清理（§3.5） */
  var cut = day - CREDIT_PARAMS.inquiryKeepDays;
  if (st.inquiries.some(function (q) { return q.day <= cut; })) st.inquiries = st.inquiries.filter(function (q) { return q.day > cut; });
  /* 年度评定：每年 4 月第一个游戏日评上一年度（§4.2 / §12） */
  try {
    var dt = creditDateOf(day);
    if (dt.getMonth() + 1 === CREDIT_PARAMS.taxEvalMonth && st._lastEvalYear !== dt.getFullYear() - 1) {
      /* 只评已经完整走完、且开局之后开始的年度：第一个完整评定年度从开局后第一个纳税年度算起（§10.3） */
      var seedYear = creditDateOf(st._seedDay || CREDIT_PARAMS.openDay).getFullYear();
      if (dt.getFullYear() - 1 >= seedYear) creditTaxEvalYear(dt.getFullYear() - 1);
      else st._lastEvalYear = dt.getFullYear() - 1;
    }
  } catch (e) {}
  creditRecomputeTier(st, day);
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut（§10.2，不改 store.js） ================= */
function creditInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.creditTier) {
      GAME.sel.creditTier = creditTier;
      GAME.sel.creditTaxGrade = creditTaxGrade;
      GAME.sel.creditLoanView = creditLoanView;
      GAME.sel.creditReport = creditReport;
      GAME.sel.creditBankFeed = creditBankFeed;
      GAME.sel.creditPayFacts = creditPayFacts;
      GAME.sel.creditPublicActive = creditPublicActive;
      GAME.sel.creditCalendar = creditCalendar;
      GAME.sel.creditInvoiceCap = creditInvoiceCap;
    }
    if (GAME.mut && !GAME.mut.credit) {
      GAME.mut.credit = {
        record: function (cat, kind, ref, opts) { return creditRecord(cat, kind, ref, opts); },
        /* v2.5：暴露 addPublic（双写 public + ledger），危机处罚落账改调此口，
         * 否则 ledger 里的公共条目不进梯度（v2.3 缺口）。不改梯度公式与公示期表。 */
        addPublic: function (kind, title, opts) { return creditAddPublic(kind, title, opts); },
        applyRepair: function (publicId) { return creditApplyRepair(publicId); },
        applyTaxReeval: function () { return creditApplyTaxReeval(); },
        noteInquiry: function (by, reason, hard) { return creditNoteInquiry(by, reason, hard); },
      };
    }
    return true;
  } catch (e) { return false; }
}
creditInstall();
/* 日推进：订阅 GAME 'time'，按天去重（§契约 4 / §12，不改 SIM） */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { creditDaily(creditDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：财务中心「企业信用」页 =================
 * 五个子页（§11）：信用报告 / 纳税信用 / 公共记录 / 信用日历 / 修复事项。
 * 面板风格同配送中心：深色扁平、表格、真实状态现算，无占位假数。
 * 文案只写公司、银行、税务局、记录、等级这些游戏世界里的事。 */
var CREDIT_TABS = [['report', '信用报告'], ['tax', '纳税信用'], ['public', '公共记录'], ['calendar', '信用日历'], ['repairs', '修复事项']];
var creditTab = 'report';
function creditKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function creditTierColor(t) { return t <= 0 ? '#7BC98F' : t === 1 ? '#F5C86B' : t === 2 ? '#FF9D5C' : '#FF9D9D'; }
function creditCenterHome(el, B, d) {
  if (!el) return;
  var st = creditState();
  var rep = creditReport();
  var tier = rep.basic.tier;
  el.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap">' +
    CREDIT_TABS.map(function (t) { return '<button class="actBtn' + (creditTab === t[0] ? '' : ' blue') + '" data-ctab="' + t[0] + '">' + t[1] + '</button>'; }).join('') + '</div>' +
    creditKpiRow([
      ['纳税信用等级', rep.basic.taxGrade + ' 级', '自 ' + creditFmtDate(st.taxGrade.sinceDay) + ' 起'],
      ['公司信用状况', '<span style="color:' + creditTierColor(tier) + '">' + rep.basic.tierName + '</span>', tier <= 0 ? '没有未结清的不良记录' : '详见信用报告'],
      ['未结清信贷', rep.openLoans.length + ' 笔', rep.openLoans.reduce(function (n, v) { return n + (v.balance || 0); }, 0) ? '余额 ' + creditMoney(rep.openLoans.reduce(function (n, v) { return n + (v.balance || 0); }, 0)) : '无余额'],
      ['公示中的记录', rep.publicInfo.active.length + ' 条', rep.publicInfo.active.length ? '正在公示期' : '公共记录干净'],
    ]) +
    '<div class="miniCard glass" id="creditBody" style="margin-top:10px"></div>';
  el.querySelectorAll('[data-ctab]').forEach(function (b) { b.addEventListener('click', function () { creditTab = b.dataset.ctab; creditCenterHome(el, B, d); }); });
  var body = el.querySelector('#creditBody');
  if (!body) return;
  if (creditTab === 'tax') return creditTabTax(body, el, B, d);
  if (creditTab === 'public') return creditTabPublic(body, el, B, d);
  if (creditTab === 'calendar') return creditTabCalendar(body, el, B, d);
  if (creditTab === 'repairs') return creditTabRepairs(body, el, B, d);
  return creditTabReport(body, el, B, d);
}
function creditEntryLabel(e) {
  if (!e) return '';
  if (e.retained) return '逾期 · ' + e.entry.ref + '（已结清，保留至 ' + creditFmtDate(e.retainUntil) + '）';
  if (e.entry) return (e.entry.kind || '') + ' · ' + e.entry.ref;
  return (e.kind || '') + ' · ' + (e.ref || '');
}
function creditTabReport(body, el, B, d) {
  var rep = creditReport();
  var refLabel = function (ref, src) { return (src === 'old180' || ref === CREDIT_PARAMS.oldLoanRef) ? '早年经营贷' : ref; };
  var loanRows = rep.openLoans.map(function (v) {
    return '<tr><td>' + refLabel(v.ref, v.note && v.note.src) + '</td><td>' + (v.note && v.note.src === 'old180' ? '存量贷款' : v.note && v.note.src === 'bank' ? '银行贷款' : '经营贷') + '</td><td>' + creditFmtDate(v.note ? v.note.takenDay : rep.basic.day) + '</td><td class="r">' + (v.principal != null ? creditMoney(v.principal) : '—') + '</td><td class="r">' + (v.balance != null ? creditMoney(v.balance) : '—') + '</td><td>' + v.status + '</td></tr>';
  }).join('');
  var badRows = rep.badCurrent.map(function (e) {
    var en = e.entry || e;
    return '<tr><td>' + creditFmtDate(en.day) + '</td><td>' + en.kind + '</td><td>' + refLabel(en.ref) + '</td><td>' + (en.note || '') + '</td><td class="r">' + (e.retainUntil ? '保留至 ' + creditFmtDate(e.retainUntil) : '未结清') + '</td></tr>';
  }).join('');
  var histRows = rep.badHistory.map(function (e) {
    return '<tr><td>' + creditFmtDate(e.entry.day) + '</td><td>' + e.entry.kind + '</td><td>' + refLabel(e.entry.ref) + '</td><td>' + (e.entry.note || '') + '</td><td class="r">已过保留期</td></tr>';
  }).join('');
  var pubRows = rep.publicInfo.active.map(function (p) {
    return '<tr><td>' + creditFmtDate(p.day) + '</td><td>' + p.kind + '</td><td>' + p.title + '</td><td>' + p.status + '</td><td class="r">公示至 ' + creditFmtDate(p.publicUntil) + '</td></tr>';
  }).join('');
  var inqRows = rep.inquiries.map(function (q) {
    return '<tr><td>' + creditFmtDate(q.day) + '</td><td>' + (q.by === 'self' ? '公司自查' : q.by === 'gov' ? '税务 / 政府' : q.by) + '</td><td>' + q.reason + '</td><td>' + (q.hard ? '贷款审批查询' : '例行查询') + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>信用报告</h4>' +
    '<table class="pl"><tr><th>公司</th><th>成立</th><th>纳税信用等级</th><th>公司信用状况</th></tr>' +
    '<tr><td>' + rep.basic.company + '</td><td>' + rep.basic.founded + '</td><td>' + rep.basic.taxGrade + ' 级</td><td><span style="color:' + creditTierColor(rep.basic.tier) + ';font-weight:800">' + rep.basic.tierName + '</span></td></tr></table>' +
    '<h4 style="margin-top:12px">未结清信贷</h4><table class="pl"><tr><th>账户</th><th>来源</th><th>借款日</th><th class="r">本金</th><th class="r">余额</th><th>状态</th></tr>' + (loanRows || '<tr><td colspan="6">现在没有未结清的贷款</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">逾期与不良</h4><table class="pl"><tr><th>日期</th><th>事项</th><th>账户</th><th>说明</th><th class="r">保留</th></tr>' + (badRows || '<tr><td colspan="5">没有不良记录</td></tr>') + '</table>' +
    (histRows ? '<h4 style="margin-top:12px">历史记录</h4><table class="pl"><tr><th>日期</th><th>事项</th><th>账户</th><th>说明</th><th class="r">状态</th></tr>' + histRows + '</table>' : '') +
    '<h4 style="margin-top:12px">公共信息</h4><div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:6px">纳税信用等级 ' + rep.publicInfo.taxGrade + ' 级 · 公共记录共 ' + rep.publicInfo.total + ' 条</div>' +
    '<table class="pl"><tr><th>日期</th><th>类别</th><th>事项</th><th>状态</th><th class="r">公示</th></tr>' + (pubRows || '<tr><td colspan="5">没有公示中的记录</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">查询记录 · 近 180 天</h4><table class="pl"><tr><th>日期</th><th>查询方</th><th>事由</th><th>类型</th></tr>' + (inqRows || '<tr><td colspan="4">近 180 天没有查询记录</td></tr>') + '</table>';
}
function creditTabTax(body, el, B, d) {
  var st = creditState();
  var tg = st.taxGrade;
  var year = creditDateOf(creditDay()).getFullYear();
  var f = creditTaxYearFacts(year);
  var arrears = creditTaxOpenArrears(st);
  var arrAmt = arrears.reduce(function (n, a) { return n + (a.amount || 0); }, 0);
  var silver = tg.grade === 'A' ? '可凭纳税信用直接向合作银行申请低息信用贷' : tg.grade === 'B' ? '可走银行信用贷的正常通道' : tg.grade === 'M' ? '暂未开放，先把申报记录攒齐' : tg.grade === 'C' ? '已关闭，银行信用贷额度减半' : '已关闭，银行信用贷基本不批';
  var histRows = tg.hist.slice().reverse().map(function (h) {
    return '<tr><td>' + creditFmtDate(h.day) + '</td><td>' + h.grade + ' 级</td><td>' + h.via + '</td><td>' + (h.why || '') + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>纳税信用</h4>' +
    creditKpiRow([
      ['当前等级', tg.grade + ' 级', '自 ' + creditFmtDate(tg.sinceDay) + ' 起'],
      ['下次年度评定', creditFmtDate(tg.nextEvalDay), '评定上一年度的申报与缴纳'],
      ['本年已申报', f.filed + ' 期', '其中逾期 ' + (f.overdueFiled + f.overduePeriods) + ' 期'],
      ['欠税余额', creditMoney(arrAmt), arrears.length ? arrears.length + ' 笔未缴' : '无欠税'],
    ]) +
    '<div class="cpNote" style="margin:8px 0">银税互动：' + silver + '。等级每年 4 月按上一年的申报、缴纳与处罚重新评定；欠税发生会即时降级，缴清后可申请复评。</div>' +
    '<h4 style="margin-top:10px">评级历史</h4><table class="pl"><tr><th>日期</th><th>等级</th><th>方式</th><th>原因</th></tr>' + (histRows || '<tr><td colspan="4">暂无评级记录</td></tr>') + '</table>';
}
function creditTabPublic(body, el, B, d) {
  var st = creditState();
  var act = creditPublicActive();
  var done = st.public.filter(function (p) { return p.status === '已修复' || p.status === '已履行'; });
  var day = creditDay();
  var arows = act.map(function (p) {
    return '<tr><td>' + creditFmtDate(p.day) + '</td><td>' + p.kind + '</td><td>' + p.title + '</td><td>' + p.level + '</td><td>' + p.status + '</td><td class="r">' + (p.status === '修复审核中' ? '审核中' : (day >= p.publicUntil ? '已到期' : '还剩 ' + (p.publicUntil - day) + ' 天')) + '</td></tr>';
  }).join('');
  var expired = st.public.filter(function (p) { return p.status === '公示中' && !p.fulfilled && day >= p.publicUntil; });
  var erows = expired.map(function (p) {
    return '<tr><td>' + creditFmtDate(p.day) + '</td><td>' + p.kind + '</td><td>' + p.title + '</td><td>' + p.level + '</td><td>' + p.status + '</td><td class="r">已到期</td></tr>';
  }).join('');
  var drows = done.map(function (p) {
    return '<tr><td>' + creditFmtDate(p.day) + '</td><td>' + p.kind + '</td><td>' + p.title + '</td><td>' + p.status + '</td><td class="r">' + (p.repairDay ? creditFmtDate(p.repairDay) : '—') + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>公共记录</h4>' +
    '<table class="pl"><tr><th>日期</th><th>类别</th><th>事项</th><th>程度</th><th>状态</th><th class="r">公示剩余</th></tr>' + (arows || '<tr><td colspan="6">没有公示中的记录</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">公示期满 · 待履行</h4><table class="pl"><tr><th>日期</th><th>类别</th><th>事项</th><th>程度</th><th>状态</th><th class="r">公示状态</th></tr>' + (erows || '<tr><td colspan="6">没有公示期满未履行的记录</td></tr>') + '</table>' +
    '<h4 style="margin-top:12px">已履行与已修复</h4><table class="pl"><tr><th>日期</th><th>类别</th><th>事项</th><th>状态</th><th class="r">修复日</th></tr>' + (drows || '<tr><td colspan="5">暂无已处理完的记录</td></tr>') + '</table>';
}
function creditTabCalendar(body, el, B, d) {
  var day = creditDay();
  var items = creditCalendar(day, day + CREDIT_PARAMS.calendarAheadDays);
  var rows = items.map(function (it) {
    var left = it.day - day;
    return '<tr><td>' + creditFmtDate(it.day) + '</td><td>' + it.kind + '</td><td>' + it.label + '</td><td class="r">' + (it.amount != null ? creditMoney(it.amount) : '—') + '</td><td class="r">' + (left <= 0 ? '<b style="color:#FF9D9D">已到期</b>' : left <= 7 ? '<b style="color:#F5C86B">' + left + ' 天后</b>' : left + ' 天后') + '</td></tr>';
  }).join('');
  body.innerHTML = '<h4>信用日历 · 未来 ' + CREDIT_PARAMS.calendarAheadDays + ' 天</h4>' +
    '<table class="pl"><tr><th>日期</th><th>类别</th><th>事项</th><th class="r">金额</th><th class="r">倒计时</th></tr>' + (rows || '<tr><td colspan="5">未来 ' + CREDIT_PARAMS.calendarAheadDays + ' 天没有到期事项</td></tr>') + '</table>';
}
function creditTabRepairs(body, el, B, d) {
  var st = creditState();
  var day = creditDay();
  var fixable = st.public.filter(function (p) { return (p.status === '已履行' || p.fulfilled) && day >= p.publicUntil; });
  var pending = st.repairs.filter(function (r) { return r.status === '审核中'; });
  var arrears = creditTaxOpenArrears(st);
  var canReeval = !arrears.length && st._droppedFrom && !pending.some(function (r) { return !!r.taxRef; });
  var frows = fixable.map(function (p) {
    return '<div class="kvR"><span>' + p.title + '<br><small style="color:var(--mut)">' + p.kind + ' · 公示期已满，可以申请修复</small></span><button class="actBtn" data-fix="' + p.id + '">申请修复</button></div>';
  }).join('');
  var prows = pending.map(function (r) {
    var label = r.publicId ? '公共记录修复' : '纳税信用复评';
    var total = r.publicId ? CREDIT_PARAMS.repairReviewDays : CREDIT_PARAMS.taxReevalDays;
    return '<div class="kvR"><span>' + label + '<br><small style="color:var(--mut)">已等待 ' + (day - r.applyDay) + ' 天，约 ' + total + ' 天出结果</small></span><span class="pill mid">审核中</span></div>';
  }).join('');
  body.innerHTML = '<h4>修复事项</h4><span class="cnt" id="creditFixMsg"></span>' +
    (frows || '<div style="font-size:12px;color:var(--mut);font-weight:700">现在没有可以申请修复的记录</div>') +
    (canReeval ? '<div class="kvR" style="margin-top:8px"><span>纳税信用复评<br><small style="color:var(--mut)">欠税已缴清，可以申请复评，' + CREDIT_PARAMS.taxReevalDays + ' 天出结果</small></span><button class="actBtn" id="creditReeval">申请复评</button></div>' : '') +
    (arrears.length ? '<div style="font-size:12px;color:#F5C86B;font-weight:700;margin-top:8px">还有 ' + arrears.length + ' 笔欠税未缴清，缴清后才能申请复评。</div>' : '') +
    '<h4 style="margin-top:12px">审核中的申请（' + pending.length + '）</h4>' + (prows || '<div style="font-size:12px;color:var(--mut);font-weight:700">暂无审核中的申请</div>') +
    '<div class="cpNote" style="margin-top:10px">不良记录不能申请删除，只能结清后等保留期过去；报告里每条不良都标着保留到期日。</div>';
  body.querySelectorAll('[data-fix]').forEach(function (b) {
    b.addEventListener('click', function () {
      var r = creditApplyRepair(b.dataset.fix);
      var m = body.querySelector('#creditFixMsg');
      if (m) m.textContent = r ? '✔ 修复申请已提交，审核约 ' + CREDIT_PARAMS.repairReviewDays + ' 天。' : '提交不了：义务还没履行完，或公示期未满。';
      if (r) creditCenterHome(el, B, d);
    });
  });
  var rv = body.querySelector('#creditReeval');
  if (rv) rv.addEventListener('click', function () {
    var r = creditApplyTaxReeval();
    var m = body.querySelector('#creditFixMsg');
    if (m) m.textContent = r ? '✔ 复评申请已提交，' + CREDIT_PARAMS.taxReevalDays + ' 天出结果。' : '提交不了：还有欠税未缴清，或已有复评在审核中。';
    if (r) creditCenterHome(el, B, d);
  });
}
/* 部门页签指标（协调员挂财务中心时可选用） */
function creditKpis() {
  var rep = creditReport();
  return [['纳税信用等级', rep.basic.taxGrade + ' 级'], ['公司信用状况', rep.basic.tierName], ['未结清信贷', rep.openLoans.length + ' 笔'], ['公示中的记录', rep.publicInfo.active.length + ' 条']];
}

CREDIT_READY = true; // 本文件全部执行完，常量与函数都已就位
