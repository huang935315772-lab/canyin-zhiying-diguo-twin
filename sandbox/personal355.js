/* ================= 个人月度账单（sandbox/personal355.js）v3.55 =================
 * 创始人「私人生活」页新增「个人月度账单」卡：老板个人这本
 * 账一个月进多少、出多少，一屏看清，与公司账严格分开。
 *   ① 本月到手收入分列，全部读真账：薪酬读个人银行流水
 *      （capital 域 ledger 里 founderBank 的「薪酬」，随发
 *      薪链到账那一笔；读不到时退回创始人流水 salary），
 *      年终奖读创始人流水 bonus，公司分红读 founderBank
 *      的「分红」（读不到退回 divTaxHist 里公司分红税后
 *      额），租金读创始人流水里正数的 rent（个人房产收
 *      租进个人账户那一笔），投资收益读证券账户到账的
 *      股息（founderSec 的「分红」）。没到账的月薪只说
 *      还没到账，不算进本月收入；理财和房产的估值涨跌
 *      没卖出就不算到手收入。公司营收不是个人收入，股
 *      权值多少钱也不是现金，都不进这张卡的收入。
 *   ② 每月固定账单分列：每套个人房产、每辆车、每件收
 *      藏各自每月打理费（创始人名下资产 monthCostC，房
 *      子是物业水电合在一笔、车是保险油费保养合在一
 *      笔，账上暂未拆开，卡上明说，不编分项）；车辆另
 *      列每月估值约少多少（按车龄折旧率 driftAnnual 与
 *      现估值 valueC 算，只看不扣现金）；租着用的房车
 *      列每月租金（rentC）；房贷列每月月供（debts 里
 *      mortgage 的 monthPayC）；日常开支列生活开销基线
 *      （FDR_PARAMS.livingMonthlyYuan）与家里、私人团
 *      队等每月支出（fdr2MonthlyC 的分项，在场才列）。
 *   ③ 账单到期真扣、只扣一处：每月 1 日的扣款走既有
 *      唯一出口 fdrTick（生活开销+资产打理+租金+房贷月
 *      供+家里团队支出，个人账户不够的差额记个人消费
 *      贷年化 18%，绝不动公司现金），本卡不另开扣款路、
 *      不重复扣。personal355Tick(day) 是日界入口：转交
 *      fdrTick 并把这一期账单记进本卡历史；与 sim 日界
 *      的 fdrTick 重复调不重复扣（fdrTick 按月份键与天
 *      防重）。余额不够付下一期时卡上明说差多少，并给
 *      去向：卖哪件资产急售约能到手多少（估值八二折，
 *      既有急售口径），或去银行谈个人贷款；到期实在不
 *      够，差额会记个人消费贷，公司钱不能拿来补。
 *   ④ 个人现金 / 资产 / 负债 / 净资产四数读真账：现金
 *      是个人银行账户（capital 域 accounts.founder.
 *      bankC），资产是名下持有资产估值加证券账户市值，
 *      负债是房贷消费贷等欠款合计，净资产=现金+资产−
 *      负债。净现金流照本月到手收入减每月固定账单算，
 *      卡上把这句话写明，不冒充已发生的全部进出。
 * 状态挂 GAME.state.cross.personal355（随全量克隆进存
 * 档，存档格式仍为 1），懒种子：只看卡、看账单、展开明
 * 细都不落键，第一次真扣到一期账单才落键记历史；旧档没
 * 有这一格照常打开，开局零变化。读不到的账明说暂缺，不
 * 编数。文案只写游戏世界的事，日期一律年月日，按钮不小
 * 于 44px。
 * 集成（集成组）：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 founder/founder.js 之后即可
 *     （founder2、capital 都守卫读取，缺席明说暂缺）；
 *   - 挂载：创始人私人生活页 personal355Mount(el,
 *     rerender) 一行（与 social350Mount 同页，rerender
 *     为整页重画回调，不给则卡内自重画）；或
 *     personal355CardHTML() 摆卡 + personal355Bind(root,
 *     rerender) 绑按钮；展开/收起账单明细即本版可见交
 *     互改进；
 *   - 日界：personal355Tick(day) 排在 sim 日界 fdrTick
 *     之前调一行即可（它转交 fdrTick，真扣只发生一
 *     次）；不接日界时卡照常看，扣款仍由既有 fdrTick
 *     在每月 1 日完成，只是本卡不记那一期历史；
 *   - 读档后调 personal355Restore(存档里的
 *     cross.personal355，旧档传 undefined 清残留）；
 *     只读看调 personal355View()。
 * 函数名查重：personal355 / _per355 前缀在 sandbox 内无
 * 重名（2026-12-16 grep 核过）。 */
var _per355Params = {
  billCap: 24,        /* 账单历史留最近二十四期 */
  sellableCap: 3,     /* 余额不够时最多摆三件可卖资产 */
};
var _per355Msg = '';
var _per355Open = false; /* 卡上明细展开与否，只记在眼前、不进存档 */

/* ---------- 小工具 ---------- */
function _per355Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _per355Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _per355Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
/* 日历锚点：第 1 天 = 2026年5月4日（store.js 唯一来源） */
function _per355DateObj(day) {
  try { if (typeof gameDate === 'function') return gameDate(day); } catch (e) {}
  return new Date(2026, 4, 4 + (Math.floor(day) - 1));
}
function _per355Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = _per355DateObj(day);
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _per355MonthKey(day) {
  var d = _per355DateObj(day);
  return d.getFullYear() + '-' + (d.getMonth() + 1);
}
function _per355Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _per355Y(c) { return Math.round((+c || 0)) / 100; }

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _per355HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.personal355 &&
      typeof GAME.state.cross.personal355 === 'object' &&
      !Array.isArray(GAME.state.cross.personal355));
  } catch (e) { return false; }
}
function _per355Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, bills: [] };
}
/* 坏档清洗：假月份、未来日子、天文金额、重复期、多余格子
 * 一律收回界内。只清洗已有状态，不给旧档添格。 */
function _per355Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _per355Day();
  st.v = 1;
  st.seq = Math.round(_per355Num(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_per355Num(st.engagedDay, 0, 100000, 0)));
  var seen = {};
  var bills = [];
  (Array.isArray(st.bills) ? st.bills : []).slice(0, 200).forEach(function (b) {
    if (!b || typeof b !== 'object' || Array.isArray(b)) return;
    var mk = String(b.monthKey || '');
    if (!/^\d{4}-(1[0-2]|[1-9])$/.test(mk) || seen[mk]) return;
    seen[mk] = true;
    bills.push({
      monthKey: mk,
      day: Math.min(today, Math.round(_per355Num(b.day, 0, 100000, 0))),
      chargedYuan: Math.round(_per355Num(b.chargedYuan, 0, 1000000000, 0)),
      borrowedYuan: Math.round(_per355Num(b.borrowedYuan, 0, 1000000000, 0)),
      salaryNetYuan: Math.round(_per355Num(b.salaryNetYuan, 0, 1000000000, 0)),
    });
  });
  bills.sort(function (a, b) { return b.day - a.day; });
  st.bills = bills.slice(0, _per355Params.billCap);
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'bills'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _per355Peek() {
  if (!_per355HasState()) return null;
  try { return _per355Clean(GAME.state.cross.personal355); } catch (e) { return null; }
}
function _per355Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_per355HasState()) GAME.state.cross.personal355 = _per355Blank(_per355Day());
  return _per355Clean(GAME.state.cross.personal355);
}
/* 读档后以存档为准：传存档里的 personal355，旧档传
 * undefined 删掉残留，不串档。 */
function personal355Restore(saved) {
  if (arguments.length === 0) return _per355Peek();
  _per355Msg = ''; _per355Open = false;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.personal355 = _per355Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.personal355;
  }
  return _per355Peek();
}

/* ---------- 读真账（只读，不落键、不改原账） ---------- */
function _per355RawFl() {
  try {
    var fl = GAME.state.founderLife;
    if (fl && typeof fl === 'object' && !Array.isArray(fl)) return fl;
  } catch (e) {}
  return null;
}
function _per355RawCap() {
  try {
    var cap = GAME.state.capital;
    if (cap && typeof cap === 'object' && !Array.isArray(cap)) return cap;
  } catch (e) {}
  return null;
}
/* 名下资产与欠款的账：已有原账读原账；还没落键时读开局
 * 名下那套房那辆车的样子（fdrState(false) 只看不落键）；
 * 两样都读不到就明说暂缺。 */
function _per355FlView() {
  var raw = _per355RawFl();
  if (raw) return { fl: raw, landed: true };
  try {
    if (typeof fdrState === 'function') {
      var seed = fdrState(false);
      if (seed && typeof seed === 'object') return { fl: seed, landed: false };
    }
  } catch (e) {}
  return null;
}
function _per355BankC(cap) {
  var a = cap && cap.accounts ? cap.accounts.founder : null;
  if (a && typeof a.bankC === 'number' && isFinite(a.bankC)) return Math.round(a.bankC);
  try { if (typeof _fdrBankC === 'function') return Math.round(_fdrBankC()); } catch (e) {}
  return null;
}
function _per355SecC(cap) {
  if (!cap || !cap.accounts || !cap.accounts.founder) return null;
  var sec = cap.accounts.founder.sec || {};
  var v = (+sec.availC || 0) + (+sec.frozenC || 0) + (+sec.unsettledC || 0);
  try { if (typeof capPosValueC === 'function') v += capPosValueC(cap, 'founder') || 0; }
  catch (e) {}
  return Math.round(v);
}
function _per355InMonth(day, monthStart, today) {
  return typeof day === 'number' && isFinite(day) &&
    Math.floor(day) >= monthStart && Math.floor(day) <= today;
}
function _per355LedgerSum(fl, kind, monthStart, today, positiveOnly) {
  var sumC = 0;
  (Array.isArray(fl.ledger) ? fl.ledger : []).forEach(function (l) {
    if (!l || l.kind !== kind || !_per355InMonth(l.day, monthStart, today)) return;
    var amt = +l.amountC;
    if (!isFinite(amt)) return;
    if (positiveOnly && amt <= 0) return;
    sumC += amt;
  });
  return Math.round(sumC);
}
function _per355CapLedgerSum(cap, acct, kind, monthStart, today) {
  var sumC = 0;
  (cap && Array.isArray(cap.ledger) ? cap.ledger : []).forEach(function (l) {
    if (!l || l.acct !== acct || l.kind !== kind) return;
    if (!_per355InMonth(l.day, monthStart, today)) return;
    var amt = +l.deltaC;
    if (isFinite(amt) && amt > 0) sumC += amt;
  });
  return Math.round(sumC);
}
var _per355KindNames = { house: '房产', car: '车辆', collect: '收藏', fin: '理财' };

/* ---------- 账单视图（只看不落键） ---------- */
function personal355View() {
  var today = _per355Day();
  var dt = _per355DateObj(today);
  var monthKey = _per355MonthKey(today);
  var monthStart = today - (dt.getDate() - 1);
  var daysInMonth = new Date(dt.getFullYear(), dt.getMonth() + 1, 0).getDate();
  var nextMonthStart = monthStart + daysInMonth;
  var base = {
    known: false, day: today, dateTxt: _per355Date(today),
    monthKey: monthKey,
    monthTxt: dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月',
    income: null, holding: null, daily: null, bill: null,
    netCashflowYuan: null, four: null, shortfallYuan: 0,
    guidance: [], sellable: [], missing: [], bills: [], text: '',
  };
  var flv = _per355FlView();
  if (!flv) {
    base.text = '你名下资产和个人流水的账还没对上，个人月度账单先看不了；' +
      '到创始人页看过一回，账对上了这里就会列出来。';
    base.missing.push('名下资产与个人流水暂缺');
    return base;
  }
  var fl = flv.fl;
  var cap = _per355RawCap();
  var missing = [];
  if (!cap) missing.push('个人银行与证券的账还没对上，分红和股息先按个人流水看，证券市值暂缺。');

  /* 本月到手收入分列 */
  var salaryCapC = _per355CapLedgerSum(cap, 'founderBank', '薪酬', monthStart, today);
  var salaryFlC = _per355LedgerSum(fl, 'salary', monthStart, today, true);
  var salaryC = salaryCapC > 0 ? salaryCapC : salaryFlC;
  var bonusC = _per355LedgerSum(fl, 'bonus', monthStart, today, true);
  var dividendCapC = _per355CapLedgerSum(cap, 'founderBank', '分红', monthStart, today);
  var dividendFlC = _per355LedgerSum(fl, 'dividend', monthStart, today, true);
  var dividendC = dividendCapC > 0 ? dividendCapC : dividendFlC;
  if (!(dividendC > 0) && cap && cap.accounts && cap.accounts.founder &&
      Array.isArray(cap.accounts.founder.divTaxHist)) {
    var divHistC = 0;
    cap.accounts.founder.divTaxHist.forEach(function (t) {
      if (t && t.kind === '公司分红' && _per355InMonth(t.day, monthStart, today)) {
        divHistC += Math.max(0, (+t.grossC || 0) - (+t.taxC || 0));
      }
    });
    dividendC = Math.round(divHistC);
  }
  var rentInC = _per355LedgerSum(fl, 'rent', monthStart, today, true);
  var investC = _per355CapLedgerSum(cap, 'founderSec', '分红', monthStart, today);
  var salaryMonthlyC = null;
  var fa = cap && cap.accounts ? cap.accounts.founder : null;
  if (fa && typeof fa.salaryMonthlyC === 'number' && fa.salaryMonthlyC > 0) {
    salaryMonthlyC = Math.round(fa.salaryMonthlyC);
  } else {
    try {
      if (typeof _fdrSalaryMonthlyC === 'function') salaryMonthlyC = Math.round(_fdrSalaryMonthlyC());
    } catch (e) {}
  }
  var salaryPaid = salaryC > 0 || !!(fa && fa.lastSalaryKey === monthKey);
  var income = {
    salaryYuan: _per355Y(salaryC), bonusYuan: _per355Y(bonusC),
    dividendYuan: _per355Y(dividendC), rentYuan: _per355Y(rentInC),
    investYuan: _per355Y(investC),
    totalYuan: _per355Y(salaryC + bonusC + dividendC + rentInC + investC),
    salaryMonthlyYuan: salaryMonthlyC == null ? null : _per355Y(salaryMonthlyC),
    salaryPaidThisMonth: salaryPaid,
  };

  /* 每月固定账单：持有成本逐件列、日常开支、房贷月供 */
  var assets = (Array.isArray(fl.assets) ? fl.assets : []).filter(function (a) {
    return a && typeof a === 'object' && a.status !== '已售';
  });
  var holdingLines = [];
  var holdingCashC = 0, depreciationC = 0;
  assets.forEach(function (a) {
    var name = String(a.name || '没名字的资产').slice(0, 40);
    if (a.status === '租赁中') {
      var rentC = Math.max(0, Math.round(+a.rentC || 0));
      if (rentC > 0) {
        holdingLines.push({ id: String(a.id || name), name: name, kind: a.kind,
          kindName: _per355KindNames[a.kind] || '资产', rented: true,
          cashYuan: _per355Y(rentC), depreciationYuan: 0,
          note: '租着用的，每月租金从个人账户出，不算自己的资产。' });
        holdingCashC += rentC;
      }
      return;
    }
    var costC = Math.max(0, Math.round(+a.monthCostC || 0));
    var depC = 0;
    if (a.kind === 'car' && typeof a.driftAnnual === 'number' && a.driftAnnual < 0) {
      depC = Math.round(Math.max(0, +a.valueC || 0) * (-a.driftAnnual) / 12);
    }
    if (costC > 0 || depC > 0) {
      holdingLines.push({ id: String(a.id || name), name: name, kind: a.kind,
        kindName: _per355KindNames[a.kind] || '资产', rented: false,
        cashYuan: _per355Y(costC), depreciationYuan: _per355Y(depC),
        note: a.kind === 'house' ? '物业、水电合在一笔每月打理费里，账上暂未分开记。'
          : a.kind === 'car' ? '保险、油费、保养合在一笔里，账上暂未分开记；估值每月约少的那截是折旧，不扣现金。'
          : a.kind === 'collect' ? '存放养护的钱。' : '每月打理费。' });
      holdingCashC += costC;
      depreciationC += depC;
    }
  });
  var livingC = null;
  try {
    if (typeof FDR_PARAMS !== 'undefined' && FDR_PARAMS &&
        typeof FDR_PARAMS.livingMonthlyYuan === 'number') {
      livingC = Math.round(FDR_PARAMS.livingMonthlyYuan * 100);
    }
  } catch (e) {}
  if (livingC == null) {
    livingC = 0;
    missing.push('日常开支的每月数暂缺，先不算进账单。');
  }
  var dailyParts = [];
  var dailyExtraC = 0;
  try {
    if (typeof fdr2MonthlyC === 'function') {
      var lifeMonthly = fdr2MonthlyC(fl);
      if (lifeMonthly && Array.isArray(lifeMonthly.parts)) {
        lifeMonthly.parts.forEach(function (p) {
          var amtC = Math.round(+p.amountC || 0);
          if (amtC > 0) {
            dailyParts.push({ label: String(p.label || '家里支出').slice(0, 40),
              amountYuan: _per355Y(amtC) });
            dailyExtraC += amtC;
          }
        });
      }
    }
  } catch (e) { dailyParts = []; dailyExtraC = 0; }
  var debts = (Array.isArray(fl.debts) ? fl.debts : []).filter(function (d) {
    return d && typeof d === 'object' && (+d.balanceC || 0) > 0;
  });
  var mortgageLines = [];
  var mortgageC = 0, debtTotalC = 0;
  debts.forEach(function (d) {
    debtTotalC += Math.round(+d.balanceC || 0);
    if (d.kind === 'mortgage') {
      var interestC = Math.round((+d.balanceC || 0) * (+d.rateAnnual || 0) / 12);
      var payC = Math.min(Math.max(0, Math.round(+d.monthPayC || 0)),
        Math.round(+d.balanceC || 0) + interestC);
      if (payC > 0) {
        mortgageLines.push({ id: String(d.id || 'mortgage'),
          name: String(d.name || '房贷').slice(0, 40),
          cashYuan: _per355Y(payC), balanceYuan: _per355Y(d.balanceC) });
        mortgageC += payC;
      }
    }
  });
  var billTotalC = holdingCashC + livingC + dailyExtraC + mortgageC;
  var chargedThisMonth = fl.lastMonthlyKey === monthKey;
  var chargedC = 0, chargedDay = null;
  (Array.isArray(fl.ledger) ? fl.ledger : []).forEach(function (l) {
    if (l && l.kind === 'living' && (+l.amountC || 0) < 0 &&
        _per355InMonth(l.day, monthStart, today)) {
      chargedC += -Math.round(+l.amountC);
      chargedDay = Math.floor(l.day);
    }
  });
  var nextDueDay = chargedThisMonth ? nextMonthStart
    : (today === monthStart ? today : nextMonthStart);
  var bill = {
    totalYuan: _per355Y(billTotalC),
    holdingCashYuan: _per355Y(holdingCashC),
    depreciationYuan: _per355Y(depreciationC),
    livingYuan: _per355Y(livingC),
    dailyExtraYuan: _per355Y(dailyExtraC),
    mortgageYuan: _per355Y(mortgageC),
    chargedThisMonth: chargedThisMonth,
    chargedYuan: _per355Y(chargedC),
    chargedDateTxt: chargedDay == null ? null : _per355Date(chargedDay),
    nextDueDay: nextDueDay, nextDueTxt: _per355Date(nextDueDay),
    statusTxt: chargedThisMonth
      ? '这个月的账单已经在' + (chargedDay == null ? '本月1日' : _per355Date(chargedDay)) +
        '从你个人账户扣过了' + (chargedC > 0 ? '，一共' + _per355Money(_per355Y(chargedC)) : '') +
        '；下一期' + _per355Date(nextDueDay) + '扣。'
      : (today === monthStart
        ? '今天是扣账单的日子，一共约' + _per355Money(_per355Y(billTotalC)) +
          '，会从你个人账户扣。'
        : '下一期账单' + _per355Date(nextDueDay) + '扣，一共约' +
          _per355Money(_per355Y(billTotalC)) + '，从你个人账户出。'),
  };

  /* 四数：现金 / 资产 / 负债 / 净资产 */
  var bankC = _per355BankC(cap);
  var secC = _per355SecC(cap);
  var assetsValueC = 0;
  assets.forEach(function (a) {
    if (a.status === '持有' || a.status === '出售中') {
      assetsValueC += Math.max(0, Math.round(+a.valueC || 0));
    }
  });
  if (bankC == null) missing.push('个人银行账户余额暂缺，现金和净资产先看不了。');
  if (secC == null) secC = 0;
  var four = {
    cashYuan: bankC == null ? null : _per355Y(bankC),
    assetsYuan: _per355Y(assetsValueC + secC),
    holdingsYuan: _per355Y(assetsValueC),
    secYuan: _per355Y(secC),
    debtsYuan: _per355Y(debtTotalC),
    netWorthYuan: bankC == null ? null
      : _per355Y(bankC + assetsValueC + secC - debtTotalC),
  };

  /* 余额够不够付下一期，不够给去向 */
  var shortfallC = bankC == null ? 0 : Math.max(0, billTotalC - Math.max(0, bankC));
  var urgentFactor = 0.82;
  try {
    if (typeof FDR_PARAMS !== 'undefined' && FDR_PARAMS &&
        typeof FDR_PARAMS.urgentFactor === 'number') urgentFactor = FDR_PARAMS.urgentFactor;
  } catch (e) {}
  var sellable = assets.filter(function (a) {
    return a.status === '持有' && (+a.valueC || 0) > 0;
  }).map(function (a) {
    return { id: String(a.id || ''), name: String(a.name || '资产').slice(0, 40),
      kindName: _per355KindNames[a.kind] || '资产',
      valueYuan: _per355Y(a.valueC),
      urgentYuan: _per355Y(Math.round((+a.valueC || 0) * urgentFactor)) };
  }).sort(function (x, y) { return y.urgentYuan - x.urgentYuan; })
    .slice(0, _per355Params.sellableCap);
  var guidance = [];
  if (shortfallC > 0) {
    guidance.push('你个人账户里的钱不够付下一期账单，还差约' +
      _per355Money(_per355Y(shortfallC)) +
      '。公司的钱不能拿来补私人账单；到期还不够，差额会记成个人消费贷（年化18%，利息按天算）。');
    if (sellable.length) {
      guidance.push('想先凑齐，可以卖资产：' + sellable.map(function (s) {
        return s.name + '急售约到手' + _per355Money(s.urgentYuan);
      }).join('，') + '；挂牌慢慢卖能多拿些，就是要等日子。');
    }
    guidance.push('也可以去银行谈一笔个人贷款或拿房产抵押，先把账单付清，再慢慢还。');
  }

  var st = _per355Peek();
  base.known = true;
  base.income = income;
  base.holding = { lines: holdingLines, cashTotalYuan: _per355Y(holdingCashC),
    depreciationTotalYuan: _per355Y(depreciationC) };
  base.daily = { livingYuan: _per355Y(livingC), parts: dailyParts,
    totalYuan: _per355Y(livingC + dailyExtraC) };
  base.mortgageLines = mortgageLines;
  base.bill = bill;
  base.netCashflowYuan = _per355Y(
    salaryC + bonusC + dividendC + rentInC + investC - billTotalC);
  base.four = four;
  base.shortfallYuan = _per355Y(shortfallC);
  base.guidance = guidance;
  base.sellable = sellable;
  base.missing = missing;
  base.bills = st ? st.bills.map(function (b) {
    return { monthKey: b.monthKey, day: b.day, dateTxt: _per355Date(b.day),
      chargedYuan: b.chargedYuan, borrowedYuan: b.borrowedYuan,
      salaryNetYuan: b.salaryNetYuan };
  }) : [];
  base.text = base.monthTxt + '你个人到手' + _per355Money(income.totalYuan) +
    '，每月固定账单约' + _per355Money(bill.totalYuan) +
    '，照这样算净现金流' + _per355Money(base.netCashflowYuan) + '。';
  return base;
}

/* ---------- 日界：到期真扣只走既有出口，本卡记历史 ---------- */
function personal355Tick(day) {
  day = (typeof day === 'number' && isFinite(day)) ? Math.floor(day) : _per355Day();
  if (typeof fdrTick !== 'function') {
    return { ok: false, day: day, dateTxt: _per355Date(day), chargedYuan: 0,
      borrowedYuan: 0,
      msg: '今天先不扣这期账单，钱一分没动。' };
  }
  var summary = null;
  try { summary = fdrTick(day); } catch (e) { summary = null; }
  if (!summary || typeof summary !== 'object') {
    return { ok: false, day: day, dateTxt: _per355Date(day), chargedYuan: 0,
      borrowedYuan: 0, msg: '今天的个人账单没扣成，钱一分没动，过会儿再试。' };
  }
  var chargedYuan = Math.round(+summary.monthlyChargedYuan || 0);
  var borrowedYuan = Math.round(+summary.monthlyBorrowedYuan || 0);
  var bill = null;
  if (chargedYuan > 0) {
    var st = _per355Ensure();
    if (st) {
      var mk = _per355MonthKey(day);
      var exists = st.bills.some(function (b) { return b.monthKey === mk; });
      if (!exists) {
        st.seq += 1;
        st.bills.unshift({ monthKey: mk, day: day, chargedYuan: chargedYuan,
          borrowedYuan: borrowedYuan,
          salaryNetYuan: summary.salary ? Math.round(+summary.salary.netYuan || 0) : 0 });
        if (st.bills.length > _per355Params.billCap) {
          st.bills.length = _per355Params.billCap;
        }
      }
      bill = { monthKey: mk, day: day, dateTxt: _per355Date(day),
        chargedYuan: chargedYuan, borrowedYuan: borrowedYuan };
    }
  }
  var view = personal355View();
  var msg = chargedYuan > 0
    ? _per355Date(day) + '，个人月度账单' + _per355Money(chargedYuan) +
      '已经从你个人账户扣了' +
      (borrowedYuan > 0
        ? '，其中' + _per355Money(borrowedYuan) +
          '账户里不够，记成了个人消费贷（年化18%）；想还清可以卖资产或去银行谈个人贷款，公司的钱不能拿来补。'
        : '，没动公司的钱。')
    : '今天没有到期的个人账单，钱一分没动。';
  _per355Msg = chargedYuan > 0 ? msg : _per355Msg;
  return { ok: true, day: day, dateTxt: _per355Date(day),
    chargedYuan: chargedYuan, borrowedYuan: borrowedYuan,
    salary: summary.salary || null, bill: bill,
    shortfallYuan: view.shortfallYuan, guidance: view.guidance, msg: msg };
}

/* ---------- 卡片：展开明细（只看不落键） ---------- */
function _per355BtnStyle() {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid rgba(128,128,128,.45);' +
    'background:rgba(128,128,128,.12);color:inherit;cursor:pointer';
}
function _per355Row(label, amountTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:4px 0;border-top:1px solid rgba(128,128,128,.25)">' +
    '<span>' + _per355Esc(label) +
    (note ? ' <span style="opacity:.75;font-size:12px">' + _per355Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap">' +
    _per355Esc(amountTxt) + '</span></div>';
}
function personal355CardHTML(open) {
  var view = personal355View();
  var isOpen = open != null ? !!open : _per355Open;
  var html = '<div class="personal355-card">';
  html += '<div style="opacity:.85;font-size:12px">' +
    '你个人这本账和公司账分开记：工资分红进个人账户，房子车子日常开支也从个人账户出。' +
    '</div>';
  if (_per355Msg) {
    html += '<div role="status" style="margin:6px 0">' + _per355Esc(_per355Msg) + '</div>';
  }
  if (!view.known) {
    html += '<div style="margin:6px 0">' + _per355Esc(view.text) + '</div></div>';
    return html;
  }
  var inc = view.income, bill = view.bill, four = view.four;
  html += '<div style="margin:6px 0">' + _per355Esc(view.text) + '</div>';
  html += '<div style="font-weight:600;margin-top:8px">' +
    _per355Esc(view.monthTxt) + '到手收入</div>';
  html += _per355Row('薪酬', _per355Money(inc.salaryYuan),
    inc.salaryPaidThisMonth ? '已到账，扣过个税'
      : (inc.salaryMonthlyYuan != null
        ? '月薪' + _per355Money(inc.salaryMonthlyYuan) + '还没到账' : '还没到账'));
  if (inc.bonusYuan > 0) html += _per355Row('年终奖', _per355Money(inc.bonusYuan), '已到账，扣过个税');
  html += _per355Row('公司分红', _per355Money(inc.dividendYuan),
    inc.dividendYuan > 0 ? '按持股到账，扣过个税' : '这个月没有分红到账');
  html += _per355Row('租金', _per355Money(inc.rentYuan),
    inc.rentYuan > 0 ? '个人房产收租进个人账户' : '这个月没有租金进账');
  html += _per355Row('投资收益', _per355Money(inc.investYuan),
    inc.investYuan > 0 ? '股息已到证券账户' : '这个月没有股息到账，估值涨跌没卖出不算到手');
  html += _per355Row('收入合计', _per355Money(inc.totalYuan), '');
  html += '<div style="font-weight:600;margin-top:8px">每月固定账单</div>';
  html += _per355Row('房子车子等打理费', _per355Money(bill.holdingCashYuan),
    view.holding.lines.length ? '逐件在明细里' : '名下没有要打理的资产');
  if (bill.depreciationYuan > 0) {
    html += _per355Row('车辆折旧', '约少' + _per355Money(bill.depreciationYuan),
      '估值往下走，不扣现金');
  }
  html += _per355Row('日常开支', _per355Money(view.daily.totalYuan),
    '吃穿住行、人情往来' + (view.daily.parts.length ? '和家里团队支出' : ''));
  if (bill.mortgageYuan > 0) {
    html += _per355Row('房贷月供', _per355Money(bill.mortgageYuan), '');
  }
  html += _per355Row('账单合计', _per355Money(bill.totalYuan), '');
  html += '<div style="margin:6px 0">' + _per355Esc(bill.statusTxt) + '</div>';
  html += _per355Row('净现金流', _per355Money(view.netCashflowYuan),
    '照本月到手收入减每月固定账单算');
  html += '<div style="font-weight:600;margin-top:8px">你个人有多少钱</div>';
  html += _per355Row('个人现金', four.cashYuan == null ? '暂缺' : _per355Money(four.cashYuan),
    '个人银行账户');
  html += _per355Row('个人资产', _per355Money(four.assetsYuan),
    '名下资产' + _per355Money(four.holdingsYuan) +
    (four.secYuan > 0 ? '，证券账户' + _per355Money(four.secYuan) : ''));
  html += _per355Row('个人负债', _per355Money(four.debtsYuan),
    four.debtsYuan > 0 ? '房贷、消费贷等欠款' : '没有欠款');
  html += _per355Row('个人净资产', four.netWorthYuan == null ? '暂缺' : _per355Money(four.netWorthYuan),
    '现金加资产减负债');
  view.guidance.forEach(function (g) {
    html += '<div style="margin:6px 0">▲ ' + _per355Esc(g) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.75;font-size:12px;margin:4px 0">' +
      _per355Esc(m) + '</div>';
  });
  html += '<div style="margin-top:6px"><button type="button" data-per355-toggle="1" ' +
    'aria-expanded="' + (isOpen ? 'true' : 'false') + '" style="' +
    _per355BtnStyle() + '">' + (isOpen ? '收起账单明细' : '展开账单明细') +
    '</button></div>';
  if (isOpen) {
    html += '<div style="font-weight:600;margin-top:6px">逐件看持有成本</div>';
    if (!view.holding.lines.length) {
      html += '<div style="opacity:.75;font-size:12px">名下没有每月要花钱打理的房子车子。</div>';
    }
    view.holding.lines.forEach(function (l) {
      html += _per355Row(l.name + '（' + l.kindName + (l.rented ? '·租着用' : '') + '）',
        _per355Money(l.cashYuan) + '/月' +
        (l.depreciationYuan > 0 ? '，折旧约少' + _per355Money(l.depreciationYuan) : ''),
        l.note);
    });
    view.mortgageLines.forEach(function (l) {
      html += _per355Row(l.name, _per355Money(l.cashYuan) + '/月',
        '还欠' + _per355Money(l.balanceYuan));
    });
    html += '<div style="font-weight:600;margin-top:6px">日常开支分项</div>';
    html += _per355Row('生活开销', _per355Money(view.daily.livingYuan) + '/月', '');
    view.daily.parts.forEach(function (p) {
      html += _per355Row(p.label, _per355Money(p.amountYuan) + '/月', '');
    });
    if (view.bills.length) {
      html += '<div style="font-weight:600;margin-top:6px">扣过的账单</div>';
      view.bills.slice(0, 6).forEach(function (b) {
        html += _per355Row(b.dateTxt + '扣账单', _per355Money(b.chargedYuan),
          b.borrowedYuan > 0 ? '其中' + _per355Money(b.borrowedYuan) + '记了消费贷' : '个人账户付清');
      });
    }
    html += '<div style="opacity:.75;font-size:12px;margin-top:6px">' +
      '账单每月1日从你个人账户扣，不够的差额记个人消费贷，公司的钱不会拿来补私人账单。' +
      '</div>';
  }
  html += '</div>';
  return html;
}
function personal355Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  root.querySelectorAll('[data-per355-toggle]').forEach(function (b) {
    if (b._per355Bound) return; /* 同一按钮绑两次会点一次开关两遍 */
    b._per355Bound = true;
    b.addEventListener('click', function () {
      _per355Open = !_per355Open;
      if (typeof rerender === 'function') rerender();
      else if (root) { root.innerHTML = personal355CardHTML(); personal355Bind(root); }
    });
  });
}
/* 创始人私人生活页挂载：整张卡摆到眼前，展开明细后重画。 */
function personal355Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>个人月度账单</h4><div id="personal355Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#personal355Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = personal355CardHTML();
    personal355Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 个人月度账单结束 v3.55 ================= */
