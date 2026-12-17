/* ================= 集团税务台账（sandbox/tax363.js）v3.63 =================
 * 税务第一步：老板在一张卡上看清集团眼下要缴什么税、缴
 * 过多少、哪张申报单哪天到期，再亲手提交申报材料、缴纳
 * 一笔已经算好挂在申报单上的税款。
 *
 * 读数从哪来（只读现账，不另造一本、不另算税）：
 *   - 待申报单读财务现账 SIM.tax.pendingReturns：期次、
 *     税种、应缴、申报期限、状态照原单摆；已缴读
 *     SIM.tax.paidTotal 与 history。本卡不在这里写税率、
 *     不拿营收利润再算一遍税额——税额以申报单生成时那
 *     本账为准，申报单还没生成就明说等单子，不编应缴。
 *   - 本期经营账读 SIM.tax.accruedMonth / accruedQuarter
 *     已累的营收与天数，只摆经营账累到哪一步；这不是税
 *     额，不拿它推算要缴多少。
 *   - 发票销项进项只认待申报增值税单上已经写明的销项、
 *     进项数（原单说明里记的），逐单认、合计摆；原单没
 *     写明、或眼下没有增值税待申报单，就明说暂缺，不编
 *     发票数。留抵读 SIM.tax.carryoverCredit 现账。
 *   - 纳税信用读企业信用现账 GAME.state.credit.taxGrade
 *     原格（只窥视、不调用对方入口，免得看卡顺手给信用
 *     那边落键）；那格不在场就明说暂缺，不替它评级。
 *   - 代扣待缴读资本账 GAME.state.capital.taxPayableC，
 *     扣掉税务申报那边已申报缴清的新股东那一截
 *     （taxfileWithholdingPaidYuan 只读出口，在场才扣）。
 *     代扣待缴与待申报单是两摊事，分开摆、不加进同一
 *     个应缴合计，免得同一笔算两遍。
 *   - 本月已缴流水读总账 journal 里 tax 科目的出账，只
 *     作对照：它与已缴合计是同一笔钱的两面，不相加。
 *   - 纳税主体摆游戏世界的话：集团总部统一申报缴纳，
 *     门店各自算账看盈亏，不等于每家店单独去报税。
 *
 * 风险提示不等于违法：已过期限、期限临近、纳税信用偏
 * 低，只提醒老板税务那边可能核对、约谈说明，先把材料与
 * 缴款办完；有没有问题以税务那边核实认定为准，本卡不
 * 下认定、不改纳税信用等级、不改申报单金额。
 *
 * 两件亲手动作（凭证、冷却、大额核对、拒绝零副作用）：
 *   - 提交申报材料：对一张待申报单亲手交材料（申报表、
 *     发票清单、进销与工资记录由财务整理成册），不花
 *     钱，留提交凭证；同一张单只交一回。两回提交之间
 *     隔两天，期限只剩七天内或已过期限的不受这条挡，
 *     先赶期限。
 *   - 缴纳已计提税款：须先交过这张单的材料。钱只经原
 *     申报单缴款一处出口（SIM.fileReturn，科目 tax、挂
 *     申报单号），本卡不另扣一遍；缴完原单从待申报里
 *     摘掉、进已缴记录，同一笔不会再缴第二遍。逾期滞
 *     纳金以原单结算为准，本卡不另算。两回缴款之间隔
 *     两天，期限临近或已过期限的不受这条挡。应缴为零
 *     的单子照样办完，不动现金。大额另走与其它部门同
 *     一道核对门（governanceMajorExecuteGate 守卫读）。
 *   - 拒绝零副作用：假单号、单子不在待申报里、材料还
 *     没交、重复提交、冷却没到、现金不够、核对没过，
 *     一律整笔不动——不扣钱、不落键、不留半张凭证。
 * 状态挂 GAME.state.cross.tax363（随全量克隆进存档，存
 * 档格式仍为 1），懒种子：只看卡不落键，第一次真办事
 * 才落键；旧档没有这一格照常打开，开局零变化。读档清
 * 洗只认白名单字段，原型键和多余格子写不进来，未来的
 * 日子收回。
 * 文案只写游戏世界的事，日期一律年月日，按钮不小于
 * 44px，状态带字带形不只靠颜色，卡面深玻璃、暖象牙、
 * 墨绿、黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 sim.js 之后（待申报单与缴款读那
 *     本现账），taxfile.js 之后更好（代扣已缴截只读出
 *     口在场才扣减）；不在场也守卫降级、明说暂缺。
 *   - 界面：总部总览或财务页挂 tax363Mount(el) 一行；
 *     或摆 tax363CardHTML() 后 tax363Bind(box, 重画函数)
 *     绑按钮。只读数据调 tax363View()，动作调
 *     tax363Submit(申报单号) / tax363Pay(申报单号)，不
 *     填单号就办期限最靠前那张。
 *   - 日界：不需要。期限、冷却都是看卡时按日子现算，
 *     逾期状态照原单与日子摆，不替财务改单子。
 *   - 读档后调 tax363Restore(存档里的 cross.tax363，
 *     旧档传 undefined 清残留)。
 * 函数名查重：tax363 / _tax363 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。
 */
var _tax363Params = {
  submitCoolDays: 2,   /* 两回提交材料之间隔两天 */
  payCoolDays: 2,      /* 两回缴款之间隔两天 */
  urgentDays: 7,       /* 期限只剩七天内算赶期限，不受冷却挡 */
  dueSoonDays: 7,      /* 七天内到期算挂着事 */
  dueWatchDays: 30,    /* 三十天内到期算留意 */
  entryCap: 80,        /* 税务台账留最近这么多张凭证 */
  filingCap: 500,
};
var _tax363Msg = '';

/* ---------- 小工具 ---------- */
function _tax363Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _tax363Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _tax363BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _tax363OkId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_tax363BadId(id);
}
function _tax363Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _tax363Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _tax363Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _tax363Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _tax363Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _tax363LevelTxt(level) {
  if (level == null) return '? 暂缺';
  return ['● 平稳', '▲ 留意', '▲ 挂着事', '✕ 要紧'][level] || '? 暂缺';
}
function _tax363Ym(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(day); } catch (e) {}
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _tax363HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.tax363 &&
      typeof GAME.state.cross.tax363 === 'object' &&
      !Array.isArray(GAME.state.cross.tax363));
  } catch (e) { return false; }
}
function _tax363Blank(today) {
  return {
    v: 1, seq: 0, engagedDay: today,
    lastSubmitDay: 0, lastPayDay: 0, submitCount: 0, payCount: 0,
    filings: {}, entries: [],
  };
}
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉。只清洗已有状态，不给旧档添格。 */
function _tax363Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _tax363Day();
  var dayOr0 = function (v) {
    var n = Math.round(_tax363Num(v, 0, 100000, 0));
    return n > today ? 0 : n;
  };
  var filings = {};
  var rawF = (st.filings && typeof st.filings === 'object' &&
    !Array.isArray(st.filings)) ? st.filings : {};
  Object.keys(rawF).sort(function (a, b) {
    var oa = rawF[a] || {}, ob = rawF[b] || {};
    var pa = oa.paidDay ? 1 : 0, pb = ob.paidDay ? 1 : 0;
    return pa - pb || (ob.submittedDay || 0) - (oa.submittedDay || 0);
  }).forEach(function (k) {
    if (Object.keys(filings).length >= _tax363Params.filingCap) return;
    var o = rawF[k];
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    if (!_tax363OkId(o.returnId)) return;
    var key = String(o.returnId);
    if (filings[key]) return;
    filings[key] = {
      returnId: o.returnId,
      period: String(o.period || '').slice(0, 24),
      title: String(o.title || '').slice(0, 24),
      submittedDay: dayOr0(o.submittedDay),
      submitDocNo: String(o.submitDocNo || '').slice(0, 32),
      paidDay: dayOr0(o.paidDay),
      paidYuan: Math.round(_tax363Num(o.paidYuan, 0, 1000000000, 0)),
      payDocNo: String(o.payDocNo || '').slice(0, 32),
    };
  });
  var kinds = { submit: 1, pay: 1 };
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    if (!docNo || !kinds[o.kind] || seen[docNo] || !_tax363OkId(o.returnId)) return;
    seen[docNo] = true;
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      returnId: o.returnId,
      period: String(o.period || '').slice(0, 24),
      title: String(o.title || '').slice(0, 24),
      amountYuan: Math.round(_tax363Num(o.amountYuan, 0, 1000000000, 0)),
      lateFeeYuan: Math.round(_tax363Num(o.lateFeeYuan, 0, 1000000000, 0)),
      day: Math.min(today, Math.round(_tax363Num(o.day, 0, 100000, 0))),
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _tax363Params.entryCap) {
    entries = entries.slice(0, _tax363Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen,
      Math.round(_tax363Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today,
      Math.round(_tax363Num(st.engagedDay, 0, 100000, 0))),
    lastSubmitDay: dayOr0(st.lastSubmitDay),
    lastPayDay: dayOr0(st.lastPayDay),
    submitCount: Math.round(_tax363Num(st.submitCount, 0, 10000, 0)),
    payCount: Math.round(_tax363Num(st.payCount, 0, 10000, 0)),
    filings: filings, entries: entries,
  };
}
function _tax363Peek() {
  if (!_tax363HasState()) return null;
  try {
    var clean = _tax363Clean(GAME.state.cross.tax363);
    if (clean) GAME.state.cross.tax363 = clean;
    return clean;
  } catch (e) { return null; }
}
function _tax363Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_tax363HasState()) {
    GAME.state.cross.tax363 = _tax363Blank(_tax363Day());
  }
  return _tax363Peek();
}
/* 读档后以存档为准：传存档里的 tax363，旧档传 undefined
 * 删掉残留，不串档。 */
function tax363Restore(saved) {
  if (arguments.length === 0) return _tax363Peek();
  _tax363Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.tax363 =
      _tax363Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.tax363;
  }
  return _tax363Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
function _tax363SimTax() {
  try {
    var tx = (typeof SIM !== 'undefined' && SIM && SIM.tax &&
      typeof SIM.tax === 'object' && !Array.isArray(SIM.tax)) ? SIM.tax : null;
    return tx;
  } catch (e) { return null; }
}
function _tax363Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_tax363BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _tax363Company() {
  try {
    if (typeof COMPANY !== 'undefined' && typeof COMPANY === 'string' && COMPANY) {
      return COMPANY.slice(0, 40);
    }
  } catch (e) {}
  return '行无疆餐饮管理有限公司';
}
/* 待申报单逐单照原账摆；单号重复只认第一张，坏单不认。 */
function _tax363Pending(tx, today, st) {
  var out = [];
  if (!tx || !Array.isArray(tx.pendingReturns)) return out;
  var seen = Object.create(null);
  tx.pendingReturns.slice(0, 200).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    if (!_tax363OkId(r.id) || seen[String(r.id)]) return;
    if (typeof r.taxDue !== 'number' || !isFinite(r.taxDue)) return;
    seen[String(r.id)] = true;
    var dueDay = (typeof r.dueDay === 'number' && isFinite(r.dueDay))
      ? Math.max(today - 3650, Math.min(today + 3650, Math.round(r.dueDay)))
      : null;
    var rec = st ? st.filings[String(r.id)] : null;
    var submitted = !!(rec && rec.submittedDay > 0);
    out.push({
      id: r.id,
      kind: String(r.kind || '').slice(0, 12),
      title: String(r.title || '税款申报').slice(0, 24),
      period: String(r.period || '期次暂缺').slice(0, 24),
      freq: String(r.freq || '').slice(0, 8),
      taxDueYuan: Math.max(0, Math.round(r.taxDue)),
      dueDay: dueDay,
      dueTxt: dueDay == null ? '暂缺' : _tax363Date(dueDay),
      daysLeft: dueDay == null ? null : dueDay - today,
      overdue: dueDay != null && dueDay < today,
      status: String(r.status || '').slice(0, 12),
      detail: String(r.detail || '').slice(0, 200),
      submitted: submitted,
      submittedTxt: submitted ? _tax363Date(rec.submittedDay) : '',
      submitDocNo: submitted ? rec.submitDocNo : '',
    });
  });
  out.sort(function (a, b) {
    var da = a.dueDay == null ? 1e9 : a.dueDay;
    var db = b.dueDay == null ? 1e9 : b.dueDay;
    return da - db;
  });
  return out;
}
/* 发票销项进项：只认增值税待申报单说明里已写明的数。 */
function _tax363Invoice(pending, tx) {
  var inv = {
    known: false, outputYuan: null, inputYuan: null, counted: 0,
    carryoverYuan: null,
    text: '发票销项进项的账暂缺：眼下没有写明销项进项的增值税待申报单，先不编发票数，等申报单生成再看。',
  };
  if (tx && typeof tx.carryoverCredit === 'number' && isFinite(tx.carryoverCredit)) {
    inv.carryoverYuan = Math.max(0, Math.round(tx.carryoverCredit));
  }
  var outSum = 0, inSum = 0;
  pending.forEach(function (r) {
    if (r.kind !== 'vat') return;
    var mo = /销项\s*([\d,]+)/.exec(r.detail);
    var mi = /进项\s*([\d,]+)/.exec(r.detail);
    if (!mo || !mi) return;
    outSum += Math.round(_tax363Num(mo[1].replace(/,/g, ''), 0, 1000000000, 0));
    inSum += Math.round(_tax363Num(mi[1].replace(/,/g, ''), 0, 1000000000, 0));
    inv.counted++;
  });
  if (inv.counted > 0) {
    inv.known = true;
    inv.outputYuan = outSum;
    inv.inputYuan = inSum;
    inv.text = '待申报增值税单上写明销项 ' + _tax363Money(outSum) +
      '、进项 ' + _tax363Money(inSum) + '（' + inv.counted +
      ' 张单合计，照原单摆），进项发票留好，申报时一并核对。';
  }
  if (inv.carryoverYuan != null && inv.carryoverYuan > 0) {
    inv.text += '另有留抵 ' + _tax363Money(inv.carryoverYuan) +
      ' 挂在账上，往后申报时抵。';
  }
  return inv;
}
/* 纳税信用：只窥视原格，不调用对方入口免得看卡落键。 */
function _tax363Grade() {
  var out = { known: false, grade: null, sinceTxt: '', nextEvalTxt: '',
    text: '纳税信用的账暂缺，先不编等级，等信用那边记进来再看。' };
  var tg = null;
  try {
    tg = (typeof GAME !== 'undefined' && GAME.state && GAME.state.credit)
      ? GAME.state.credit.taxGrade : null;
  } catch (e) { tg = null; }
  if (!tg || typeof tg !== 'object' || Array.isArray(tg)) return out;
  var grade = String(tg.grade || '').slice(0, 2);
  if (['A', 'B', 'C', 'D', 'M'].indexOf(grade) < 0) return out;
  out.known = true;
  out.grade = grade;
  if (typeof tg.sinceDay === 'number' && isFinite(tg.sinceDay) && tg.sinceDay > 0) {
    out.sinceTxt = _tax363Date(Math.min(_tax363Day(), Math.round(tg.sinceDay)));
  }
  if (typeof tg.nextEvalDay === 'number' && isFinite(tg.nextEvalDay) &&
      tg.nextEvalDay > 0) {
    out.nextEvalTxt = _tax363Date(Math.round(tg.nextEvalDay));
  }
  out.text = '纳税信用 ' + grade + ' 级' +
    (out.sinceTxt ? '，自' + out.sinceTxt + '起' : '') +
    (out.nextEvalTxt ? '，下回评定在' + out.nextEvalTxt : '') +
    '，照信用那边的账摆，本卡不替它评级。';
  return out;
}
/* 代扣待缴：资本账合计扣掉已申报缴清的新股东那一截。 */
function _tax363Withholding() {
  var out = { known: false, payableYuan: null, filedPaidYuan: null,
    text: '代扣待缴的账暂缺，先不编数，等分红薪酬代扣记进来再看。' };
  var cap = null;
  try {
    cap = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.capital : null;
  } catch (e) { cap = null; }
  if (!cap || typeof cap !== 'object' ||
      typeof cap.taxPayableC !== 'number' || !isFinite(cap.taxPayableC)) return out;
  var filed = 0, filedKnown = false;
  try {
    if (typeof taxfileWithholdingPaidYuan === 'function') {
      filed = Math.max(0, Math.round(_tax363Num(
        taxfileWithholdingPaidYuan(), 0, 1000000000, 0)));
      filedKnown = true;
    }
  } catch (e) { filed = 0; }
  out.known = true;
  out.filedPaidYuan = filedKnown ? filed : null;
  out.payableYuan = Math.max(0,
    Math.round(cap.taxPayableC / 100) - (filedKnown ? filed : 0));
  out.text = '公司代扣待缴 ' + _tax363Money(out.payableYuan) +
    '（分红、薪酬等代扣挂的账' +
    (filedKnown && filed > 0
      ? '，已申报缴清的新股东那截 ' + _tax363Money(filed) + ' 已扣掉，不重复算'
      : '') +
    '）。这摊与待申报单分开摆，不加进应缴合计，免得算两遍。';
  return out;
}
/* 本月缴税流水：总账 tax 科目出账，只作对照不相加。 */
function _tax363JournalPaid(today) {
  var out = { known: false, monthYuan: null, count: 0,
    text: '本月缴税流水的账暂缺，先不编数。' };
  var journal = null;
  try {
    journal = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
  } catch (e) { journal = null; }
  if (!Array.isArray(journal)) return out;
  out.known = true;
  var ym = _tax363Ym(today), sumC = 0;
  journal.slice(0, 20000).forEach(function (e) {
    if (!e || typeof e !== 'object' || e.acct !== 'tax') return;
    if (typeof e.day !== 'number' || !isFinite(e.day) ||
        _tax363Ym(e.day) !== ym) return;
    var amtC = isFinite(+e.amountC)
      ? Math.max(-100000000000, Math.min(100000000000, Math.round(+e.amountC))) : 0;
    if (amtC >= 0) return;
    sumC += -amtC;
    out.count++;
  });
  if (out.count > 0) {
    out.monthYuan = Math.round(sumC / 100);
    out.text = '本月总账里缴税出账 ' + _tax363Money(out.monthYuan) +
      '（' + out.count + ' 笔），与已缴合计是同一笔钱的两面，只作对照、不相加。';
  } else {
    out.text = '本月总账里还没记到缴税出账，先不摆零充数。';
  }
  return out;
}
function _tax363Accrued(tx) {
  var pick = function (a) {
    if (!a || typeof a !== 'object' || Array.isArray(a)) return null;
    if (typeof a.days !== 'number' || !isFinite(a.days) || a.days <= 0) return null;
    return {
      days: Math.round(_tax363Num(a.days, 0, 10000, 0)),
      revYuan: (typeof a.rev === 'number' && isFinite(a.rev))
        ? Math.round(_tax363Num(a.rev, 0, 1000000000, 0)) : null,
    };
  };
  if (!tx) return { month: null, quarter: null };
  return { month: pick(tx.accruedMonth), quarter: pick(tx.accruedQuarter) };
}

/* ---------- 税务视图（只看不落键） ---------- */
function tax363View() {
  var P = _tax363Params;
  var today = _tax363Day();
  var tx = _tax363SimTax();
  var st = _tax363Peek();
  var stores = _tax363Stores();
  var operating = stores.filter(function (s) {
    return !s.status || s.status === '营业中';
  }).length;
  var pending = _tax363Pending(tx, today, st);
  var taxpayerType = (tx && (tx.taxpayerType === 'general' ||
    tx.taxpayerType === 'small')) ? tx.taxpayerType : null;
  var base = {
    known: false, day: today, dateTxt: _tax363Date(today),
    company: _tax363Company(),
    taxpayerType: taxpayerType,
    taxpayerTxt: taxpayerType === 'general' ? '一般纳税人'
      : taxpayerType === 'small' ? '小规模纳税人' : '暂缺',
    storeCount: stores.length, operatingCount: operating,
    subjectTxt: '纳税主体是' + _tax363Company() +
      '，集团总部统一申报缴纳；各门店' +
      (stores.length ? '（眼下 ' + stores.length + ' 家' +
        (operating !== stores.length ? '、营业中 ' + operating + ' 家' : '') + '）' : '') +
      '各自算账看盈亏，门店独立核算不等于每家店单独去报税，' +
      '税款都汇到总部这一本台账上缴。',
    cashYuan: _tax363Cash(),
    pendingKnown: !!(tx && Array.isArray(tx.pendingReturns)),
    pending: pending,
    dueYuan: null, overdueYuan: null, overdueCount: 0,
    paidYuan: null, history: [],
    accrued: _tax363Accrued(tx),
    invoice: _tax363Invoice(pending, tx),
    grade: _tax363Grade(),
    withholding: _tax363Withholding(),
    journalPaid: _tax363JournalPaid(today),
    nearestDue: null, deadlineTxt: '',
    level: null, levelTxt: _tax363LevelTxt(null), riskTxt: '',
    actions: null, entries: [], missing: [], text: '',
  };
  if (base.pendingKnown) {
    base.dueYuan = 0;
    base.overdueYuan = 0;
    pending.forEach(function (r) {
      base.dueYuan += r.taxDueYuan;
      if (r.overdue) { base.overdueYuan += r.taxDueYuan; base.overdueCount++; }
    });
    base.nearestDue = pending.length ? pending[0] : null;
  } else {
    base.missing.push('待申报单的账暂缺，本期应缴与欠缴先判不了，不编税额，等财务的申报单记进来再看。');
  }
  if (tx && typeof tx.paidTotal === 'number' && isFinite(tx.paidTotal)) {
    base.paidYuan = Math.max(0, Math.round(tx.paidTotal));
  }
  if (tx && Array.isArray(tx.history)) {
    base.history = tx.history.slice(0, 24).filter(function (h) {
      return h && typeof h === 'object' &&
        typeof h.totalPaid === 'number' && isFinite(h.totalPaid);
    }).slice(0, 6).map(function (h) {
      return {
        period: String(h.period || '').slice(0, 24),
        title: String(h.title || '').slice(0, 24),
        totalPaidYuan: Math.max(0, Math.round(h.totalPaid)),
        lateFeeYuan: (typeof h.lateFee === 'number' && isFinite(h.lateFee))
          ? Math.max(0, Math.round(h.lateFee)) : null,
        dateTxt: (typeof h.day === 'number' && isFinite(h.day) && h.day > 0)
          ? _tax363Date(Math.min(today, Math.round(h.day))) : '',
      };
    });
    if (base.paidYuan == null && base.history.length) {
      base.paidYuan = base.history.reduce(function (s, h) {
        return s + h.totalPaidYuan;
      }, 0);
    }
  }
  if (base.paidYuan == null) {
    base.missing.push('已缴税款的账暂缺，先不编已缴数，等缴款记录记进来再看。');
  }
  if (!base.invoice.known) base.missing.push(base.invoice.text);
  if (!base.grade.known) base.missing.push(base.grade.text);
  if (!base.withholding.known) base.missing.push(base.withholding.text);
  if (!base.journalPaid.known) base.missing.push(base.journalPaid.text);
  if (!base.accrued.month && !base.accrued.quarter) {
    base.missing.push('本期经营账已累多少的账暂缺，先不编营收，等门店经营记进来再看。');
  }
  /* 申报期限提醒：照待申报单上写的期限摆，不另定日子。 */
  if (!base.pendingKnown) {
    base.deadlineTxt = '申报期限暂缺：待申报单的账不在场，先不编期限。';
  } else if (!pending.length) {
    base.deadlineTxt = '眼下没有待申报单，下一张单子生成后，期限会摆在这里提醒，' +
      '不用先编日子。';
  } else {
    var nd = base.nearestDue;
    base.deadlineTxt = '最近一张是' + nd.period + nd.title + '，申报期限到' +
      nd.dueTxt +
      (nd.daysLeft == null ? '（期限暂缺，先向财务核对）'
        : nd.daysLeft < 0 ? '，已经过了 ' + (-nd.daysLeft) +
          ' 天还没缴，赶紧办，逾期另有滞纳金以原单结算为准'
        : nd.daysLeft === 0 ? '，就是今天到期，今天就得办完'
        : '，还有 ' + nd.daysLeft + ' 天') + '。';
  }
  /* 风险只看已知事项最要紧的一档；提示不等于违法。 */
  var levels = [];
  if (base.pendingKnown) {
    if (base.overdueCount > 0) levels.push(3);
    else if (pending.some(function (r) {
      return r.daysLeft != null && r.daysLeft <= P.dueSoonDays;
    })) levels.push(2);
    else if (pending.some(function (r) {
      return r.daysLeft != null && r.daysLeft <= P.dueWatchDays;
    })) levels.push(1);
    else levels.push(0);
  }
  if (base.grade.known) {
    levels.push(base.grade.grade === 'D' ? 3
      : base.grade.grade === 'C' ? 2
      : base.grade.grade === 'M' ? 1 : 0);
  }
  if (levels.length) {
    base.level = Math.max.apply(null, levels);
    base.levelTxt = _tax363LevelTxt(base.level);
  }
  base.riskTxt = base.level == null
    ? '税务风险先判不了：待申报单与纳税信用的账都暂缺，不凭空说没事。'
    : base.level >= 3
      ? '✕ 有要紧的风险提示：' +
        (base.overdueCount > 0
          ? '有 ' + base.overdueCount + ' 张申报单已过期限还没缴'
          : '纳税信用等级偏低') +
        '，税务那边可能核对、约谈说明，先把材料与缴款办完。' +
        '风险提示不等于违法，有没有问题以税务那边核实认定为准。'
      : base.level === 2
        ? '▲ 有挂着事的风险提示：申报期限临近或纳税信用要留意，' +
          '提前把材料备齐、缴款排上。风险提示不等于违法，' +
          '有没有问题以税务那边核实认定为准。'
        : base.level === 1
          ? '▲ 眼下只有留意级的提示，照期限把申报缴款办完就是。' +
            '风险提示不等于违法。'
          : '● 眼下没有税务风险提示，照常按期限申报缴款、留好发票凭证。' +
            '风险提示不等于违法，这里只提醒不下认定。';
  base.known = base.pendingKnown || base.grade.known ||
    base.withholding.known || base.paidYuan != null;
  /* 两件亲手动作能不能办：默认办期限最靠前那张。 */
  var submitTarget = null, payTarget = null;
  pending.forEach(function (r) {
    if (!submitTarget && !r.submitted) submitTarget = r;
    if (!payTarget && r.submitted) payTarget = r;
  });
  var urgentOf = function (r) {
    return !!r && (r.overdue ||
      (r.daysLeft != null && r.daysLeft <= P.urgentDays));
  };
  var mkAction = function (cfg) {
    var a = {
      kind: cfg.kind, name: cfg.name,
      returnId: cfg.target ? cfg.target.id : null,
      period: cfg.target ? cfg.target.period : '',
      title: cfg.target ? cfg.target.title : '',
      amountYuan: cfg.target ? cfg.target.taxDueYuan : null,
      can: false, why: '',
      lastDay: cfg.lastDay || null,
      lastTxt: cfg.lastDay ? _tax363Date(cfg.lastDay) : '还没办过',
    };
    if (!base.pendingKnown) {
      a.why = '待申报单的账暂缺，先等财务的申报单记进来，再办' + cfg.name +
        '，不凭空办事。';
    } else if (!cfg.target) {
      a.why = cfg.noneWhy;
      if (cfg.noneReason) a.noneReason = cfg.noneReason;
    } else if (cfg.lastDay && cfg.lastDay + cfg.coolDays > today &&
        !urgentOf(cfg.target)) {
      a.why = _tax363Date(cfg.lastDay) + '刚办过一回' + cfg.name +
        '，先缓一缓，' + _tax363Date(cfg.lastDay + cfg.coolDays) +
        '之后再办下一张；期限临近的单子不受这条挡。';
      a.cooldown = true;
    } else a.can = true;
    return a;
  };
  base.actions = {
    submit: mkAction({
      kind: 'submit', name: '提交申报材料', target: submitTarget,
      lastDay: st ? st.lastSubmitDay : 0, coolDays: P.submitCoolDays,
      noneWhy: pending.length
        ? '待申报单的材料都交过了，眼下没有要再交的，重复交是白忙。'
        : '眼下没有待申报单，没有材料要交，等下一张单子生成再说。',
      noneReason: pending.length ? 'already' : 'none',
    }),
    pay: mkAction({
      kind: 'pay', name: '缴纳已计提税款', target: payTarget,
      lastDay: st ? st.lastPayDay : 0, coolDays: P.payCoolDays,
      noneWhy: pending.length
        ? '待申报单的材料还没交，先提交申报材料，财务核对完再缴款。'
        : '眼下没有待申报单，没有已计提的税款要缴。',
      noneReason: pending.length ? 'notsubmitted' : 'none',
    }),
  };
  if (st) {
    var kindTxt = { submit: '提交申报材料', pay: '缴纳税款' };
    base.entries = st.entries.slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, kind: o.kind, kindTxt: kindTxt[o.kind],
        returnId: o.returnId, period: o.period, title: o.title,
        amountYuan: o.amountYuan, lateFeeYuan: o.lateFeeYuan,
        day: o.day, dateTxt: _tax363Date(o.day), basis: o.basis,
      };
    });
  }
  if (!base.known) {
    base.text = '集团税务的账都暂缺，先不编应缴已缴；申报单、纳税信用与代扣账' +
      '记进来这里就会列出来。' + base.subjectTxt;
    return base;
  }
  base.text = base.company + '税务台账' + base.levelTxt +
    '（只看已知事项里最要紧的一档，账缺的不算没事）；本期应缴' +
    (base.dueYuan == null ? '暂缺' : _tax363Money(base.dueYuan) +
      '（' + pending.length + ' 张待申报单）') +
    '，已缴' + (base.paidYuan == null ? '暂缺' : _tax363Money(base.paidYuan)) +
    '，已过期限还没缴的' +
    (base.overdueYuan == null ? '暂缺' : _tax363Money(base.overdueYuan)) +
    '；纳税信用' + (base.grade.known ? base.grade.grade + ' 级' : '暂缺') +
    '。' + base.deadlineTxt + base.riskTxt;
  return base;
}

/* ---------- 核对门与凭证 ---------- */
function _tax363Gate(fee, opts, what) {
  if (fee <= 0 || typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try {
    gate = governanceMajorExecuteGate('invest', fee, opts,
      { boardCheck: true, boardConsume: true });
  } catch (e) {
    return { ok: false, reason: 'gate', cost: fee,
      msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要缴 ' +
      _tax363Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _tax363GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _tax363GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}
function _tax363DocNo(prefix, seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _tax363Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _tax363Msg = msg;
  return r;
}
function _tax363NextSeq() {
  var st = _tax363Peek();
  return (st ? st.seq : 0) + 1;
}
function _tax363Feed(text) {
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('财务管理中心', '财务总监', text, '财务');
    }
  } catch (e) {}
}
/* 办事后把日子冻进本卡台账并留凭证（真办成才走到这）。 */
function _tax363Record(kind, target, docNo, amount, lateFee, basis) {
  var st = _tax363Ensure();
  if (!st) return null;
  var today = _tax363Day();
  var seq = Math.round(_tax363Num(docNo.split('-').pop(), 0, 1000000, 0));
  st.seq = Math.max(st.seq + 1, seq);
  var key = String(target.id);
  var rec = st.filings[key] || {
    returnId: target.id, period: target.period, title: target.title,
    submittedDay: 0, submitDocNo: '', paidDay: 0, paidYuan: 0, payDocNo: '',
  };
  rec.period = target.period;
  rec.title = target.title;
  if (kind === 'submit') {
    rec.submittedDay = today;
    rec.submitDocNo = docNo;
    st.lastSubmitDay = today;
    st.submitCount++;
  } else {
    rec.paidDay = today;
    rec.paidYuan = amount;
    rec.payDocNo = docNo;
    st.lastPayDay = today;
    st.payCount++;
  }
  st.filings[key] = rec;
  st.entries.unshift({
    id: 'tax363-' + seq, docNo: docNo, kind: kind, returnId: target.id,
    period: target.period, title: target.title,
    amountYuan: amount, lateFeeYuan: lateFee || 0,
    day: today, basis: basis,
  });
  _tax363Peek();
  return rec;
}
function _tax363Target(view, returnId, wantSubmitted) {
  var hit = null;
  view.pending.forEach(function (r) {
    if (hit) return;
    if (returnId != null && returnId !== '') {
      if (String(r.id) === String(returnId)) hit = r;
    } else if (r.submitted === wantSubmitted) hit = r;
  });
  return hit;
}

/* ---------- 亲手动作：提交申报材料 ---------- */
function tax363Submit(returnId, opts) {
  opts = _tax363Opts(opts);
  var today = _tax363Day();
  if (returnId != null && returnId !== '' && _tax363BadId(returnId)) {
    return _tax363Reject('return',
      '没认出这是哪张申报单，先从台账里选一张再交材料，什么都没动。');
  }
  var view = tax363View();
  if (!view.pendingKnown) {
    return _tax363Reject('missing', view.actions.submit.why + '什么都没动。');
  }
  var target = _tax363Target(view, returnId, false);
  if (!target) {
    return _tax363Reject(
      returnId != null && returnId !== '' ? 'return' : view.actions.submit.noneReason || 'none',
      (returnId != null && returnId !== ''
        ? '这张单子不在待申报里，可能已经缴完或单号对不上，先核对再交。'
        : view.actions.submit.why) + '什么都没动。');
  }
  if (target.submitted) {
    return _tax363Reject('already', target.period + target.title +
      '的材料' + target.submittedTxt + '已经交过了（凭证 ' +
      target.submitDocNo + '），不用重复交，什么都没动。');
  }
  var P = _tax363Params;
  var st = _tax363Peek();
  var urgent = target.overdue ||
    (target.daysLeft != null && target.daysLeft <= P.urgentDays);
  if (st && st.lastSubmitDay && st.lastSubmitDay + P.submitCoolDays > today &&
      !urgent) {
    return _tax363Reject('cooldown', _tax363Date(st.lastSubmitDay) +
      '刚交过一回申报材料，先缓一缓，' +
      _tax363Date(st.lastSubmitDay + P.submitCoolDays) +
      '之后再交下一张；期限临近的单子不受这条挡。什么都没动。');
  }
  var seq = _tax363NextSeq();
  var docNo = _tax363DocNo('SB', seq, today);
  var basis = target.period + target.title + '提交申报材料：应缴 ' +
    _tax363Money(target.taxDueYuan) + ' 照原申报单，申报期限到' +
    target.dueTxt + '；申报表、发票清单、进销与工资记录由财务整理成册' +
    '一并提交，提交凭证 ' + docNo + '。交材料不花钱、不改应缴金额，' +
    '缴款另行亲手办。';
  _tax363Record('submit', target, docNo, target.taxDueYuan, 0, basis);
  _tax363Feed(target.period + target.title + '申报材料提交了（凭证 ' +
    docNo + '），应缴 ' + _tax363Money(target.taxDueYuan) +
    '，期限到' + target.dueTxt + '，缴款等老板亲手办。');
  _tax363Msg = '✓ 申报材料提交了：' + target.period + target.title +
    '（凭证 ' + docNo + '），应缴 ' + _tax363Money(target.taxDueYuan) +
    '，期限到' + target.dueTxt + '。交材料不花钱，接下来亲手缴款。';
  return {
    ok: true, docNo: docNo, returnId: target.id, kind: 'submit',
    amountYuan: target.taxDueYuan, dueTxt: target.dueTxt,
    basis: basis, msg: _tax363Msg,
  };
}

/* ---------- 亲手动作：缴纳已计提税款 ---------- */
function tax363Pay(returnId, opts) {
  opts = _tax363Opts(opts);
  var today = _tax363Day();
  if (returnId != null && returnId !== '' && _tax363BadId(returnId)) {
    return _tax363Reject('return',
      '没认出这是哪张申报单，先从台账里选一张再缴款，钱一分没动。');
  }
  var view = tax363View();
  if (!view.pendingKnown) {
    return _tax363Reject('missing', view.actions.pay.why + '钱一分没动。');
  }
  var target = _tax363Target(view, returnId, true);
  if (!target) {
    return _tax363Reject(
      returnId != null && returnId !== '' ? 'return' : view.actions.pay.noneReason || 'none',
      (returnId != null && returnId !== ''
        ? '这张单子不在待申报里，可能已经缴完或单号对不上，先核对再缴。'
        : view.actions.pay.why) + '钱一分没动。');
  }
  if (!target.submitted) {
    return _tax363Reject('notsubmitted', target.period + target.title +
      '的材料还没交，先提交申报材料，财务核对完再缴款，钱一分没动。',
      { cost: target.taxDueYuan });
  }
  var P = _tax363Params;
  var st = _tax363Peek();
  var urgent = target.overdue ||
    (target.daysLeft != null && target.daysLeft <= P.urgentDays);
  if (st && st.lastPayDay && st.lastPayDay + P.payCoolDays > today && !urgent) {
    return _tax363Reject('cooldown', _tax363Date(st.lastPayDay) +
      '刚缴过一笔税款，先缓一缓，' +
      _tax363Date(st.lastPayDay + P.payCoolDays) +
      '之后再缴下一张；期限临近的单子不受这条挡。钱一分没动。',
      { cost: target.taxDueYuan });
  }
  var due = target.taxDueYuan;
  var cash = _tax363Cash();
  if (due > 0 && (cash == null || cash < due)) {
    return _tax363Reject('cash', target.period + target.title + '要缴 ' +
      _tax363Money(due) + (target.overdue ? '（逾期滞纳金另按原单结算）' : '') +
      '，公司现金眼下' + (cash == null ? '对不上' : '只有 ' + _tax363Money(cash)) +
      '，不够付，先缓一缓，钱一分没动。', { cost: due });
  }
  if (typeof SIM === 'undefined' || !SIM ||
      typeof SIM.fileReturn !== 'function') {
    return _tax363Reject('missing',
      '财务那边的缴款眼下办不了，这笔先缴不了，钱一分没动，稍后再试。',
      { cost: due });
  }
  var gate = _tax363Gate(due, opts,
    '缴纳' + target.period + target.title);
  if (gate) { _tax363Msg = gate.msg; return gate; }
  var res = null;
  try { res = SIM.fileReturn(target.id); } catch (e) { res = null; }
  if (!res || !res.ok) {
    _tax363GateRollback(opts);
    var why = (res && typeof res.reason === 'string' && res.reason)
      ? res.reason.slice(0, 80) : '这笔税款没能缴出去';
    return _tax363Reject('settle', why + '，这回没办成，钱一分没动，稍后再试。',
      { cost: due });
  }
  _tax363GateCommit(opts);
  var paid = (typeof res.paid === 'number' && isFinite(res.paid))
    ? Math.max(0, Math.round(res.paid)) : due;
  var lateFee = (typeof res.lateFee === 'number' && isFinite(res.lateFee))
    ? Math.max(0, Math.round(res.lateFee)) : 0;
  var seq = _tax363NextSeq();
  var docNo = _tax363DocNo('JS', seq, today);
  var basis = target.period + target.title + '缴纳已计提税款：应缴 ' +
    _tax363Money(due) + ' 照原申报单，材料已于' + target.submittedTxt +
    '提交（凭证 ' + target.submitDocNo + '），实缴 ' + _tax363Money(paid) +
    (lateFee > 0 ? '（含逾期滞纳金 ' + _tax363Money(lateFee) +
      '，以原单结算为准）' : '') +
    '，缴款凭证 ' + docNo + '，申报单号 ' + String(target.id) +
    '。缴完原单进已缴记录，同一笔不会再缴第二遍。';
  _tax363Record('pay', target, docNo, paid, lateFee, basis);
  _tax363Feed(target.period + target.title + '缴清了，实缴 ' +
    _tax363Money(paid) + (lateFee > 0
      ? '（含滞纳金 ' + _tax363Money(lateFee) + '）' : '') +
    '（凭证 ' + docNo + '），原单进已缴记录。');
  _tax363Msg = '✓ 税款缴清了：' + target.period + target.title + '实缴 ' +
    _tax363Money(paid) + (lateFee > 0
      ? '（含逾期滞纳金 ' + _tax363Money(lateFee) + '）' : '') +
    '（凭证 ' + docNo + '）。原单进已缴记录，同一笔不会再缴第二遍。';
  return {
    ok: true, docNo: docNo, returnId: target.id, kind: 'pay',
    cost: paid, paidYuan: paid, lateFeeYuan: lateFee,
    basis: basis, msg: _tax363Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _tax363BtnStyle() {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    'background:#fbf6ea;color:#17352b';
}
function _tax363Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _tax363Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _tax363Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _tax363Esc(valueTxt) + '</span></div>';
}
function tax363CardHTML() {
  var view = tax363View();
  var html = '<div class="tax363-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),#14532d);' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '财务总监把集团的税摆在桌上：哪张申报单应缴多少、哪天到期、' +
    '缴过多少、发票销项进项多少，都在下面。税额照申报单摆，' +
    '账上没记上的就写暂缺，不另算一遍。提交材料与缴款都亲手办。' +
    '</div>';
  if (_tax363Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _tax363Esc(_tax363Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _tax363Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下 ' + _tax363Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '纳税主体与本期税款　' + _tax363Esc(view.levelTxt) + '</div>';
  html += '<div style="margin:3px 0">' + _tax363Esc(view.subjectTxt) + '</div>';
  html += _tax363Row('纳税人身份', view.taxpayerTxt,
    view.taxpayerType ? '照财务现账摆' : '账暂缺，不编身份');
  html += _tax363Row('本期应缴',
    view.dueYuan == null ? '暂缺' : _tax363Money(view.dueYuan),
    view.dueYuan == null ? '待申报单的账暂缺'
      : view.pending.length + ' 张待申报单合计');
  html += _tax363Row('已缴税款',
    view.paidYuan == null ? '暂缺' : _tax363Money(view.paidYuan),
    view.paidYuan == null ? '已缴记录暂缺' : '照已缴记录摆');
  html += _tax363Row('已过期限还没缴',
    view.overdueYuan == null ? '暂缺' : _tax363Money(view.overdueYuan),
    view.overdueYuan == null ? '待申报单的账暂缺'
      : view.overdueCount > 0
        ? '✕ ' + view.overdueCount + ' 张单已过期限，赶紧办'
        : '● 没有过期限还没缴的单子');
  var acc = view.accrued.month || view.accrued.quarter;
  html += _tax363Row('本期经营账已累',
    acc ? (acc.revYuan == null ? '营收暂缺' : _tax363Money(acc.revYuan))
      : '暂缺',
    acc ? (view.accrued.month ? '本月' : '本季') + '已累 ' + acc.days +
        ' 天经营账，税额等申报单生成后照单摆，这里不另算'
      : '经营账暂缺，不编营收');
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '待申报单与申报期限</div>';
  if (!view.pendingKnown) {
    html += '<div style="margin:4px 0">待申报单的账暂缺，应缴与期限先判不了，不编税额。</div>';
  } else if (!view.pending.length) {
    html += '<div style="margin:4px 0">眼下没有待申报单，下一张单子生成后会摆在这里。</div>';
  } else {
    view.pending.forEach(function (r) {
      html += _tax363Row(
        r.period + ' · ' + r.title + (r.freq ? '（' + r.freq + '）' : ''),
        _tax363Money(r.taxDueYuan),
        '期限到' + r.dueTxt +
          (r.daysLeft == null ? '，期限暂缺先核对'
            : r.daysLeft < 0 ? '，✕ 已过 ' + (-r.daysLeft) + ' 天'
            : r.daysLeft === 0 ? '，▲ 就是今天到期'
            : '，还有 ' + r.daysLeft + ' 天') +
          (r.submitted ? '，材料已于' + r.submittedTxt + '提交'
            : '，材料还没交'));
    });
  }
  html += '<div style="margin:3px 0">' + _tax363Esc(view.deadlineTxt) + '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '发票与代扣</div>';
  html += _tax363Row('发票销项',
    view.invoice.known ? _tax363Money(view.invoice.outputYuan) : '暂缺',
    view.invoice.known ? '照待申报增值税单上写明的摆'
      : '没有写明销项的单子，不编发票数');
  html += _tax363Row('发票进项',
    view.invoice.known ? _tax363Money(view.invoice.inputYuan) : '暂缺',
    view.invoice.known ? '进项发票留好，申报时一并核对'
      : '没有写明进项的单子，不编发票数');
  if (view.invoice.carryoverYuan != null && view.invoice.carryoverYuan > 0) {
    html += _tax363Row('留抵', _tax363Money(view.invoice.carryoverYuan),
      '挂在账上，往后申报时抵');
  }
  html += _tax363Row('代扣待缴',
    view.withholding.known
      ? _tax363Money(view.withholding.payableYuan) : '暂缺',
    '与待申报单分开摆，不加进应缴合计');
  html += _tax363Row('纳税信用',
    view.grade.known ? view.grade.grade + ' 级' : '暂缺',
    view.grade.known
      ? (view.grade.nextEvalTxt
          ? '下回评定在' + view.grade.nextEvalTxt : '照信用那边的账摆')
      : '账暂缺，不编等级');
  html += '<div style="margin:3px 0">' + _tax363Esc(view.journalPaid.text) +
    '</div>';
  html += '<div style="margin:3px 0">' + _tax363Esc(view.riskTxt) + '</div>';
  var acts = [view.actions.submit, view.actions.pay];
  html += '<div style="margin:6px 0">';
  acts.forEach(function (a) {
    if (!a.can) return;
    html += (a.kind === 'submit'
      ? '<button type="button" data-tax363-submit="'
      : '<button type="button" data-tax363-pay="') +
      _tax363Esc(a.returnId) + '" style="' + _tax363BtnStyle() + '">' +
      (a.kind === 'submit'
        ? '提交申报材料 · ' + _tax363Esc(a.period + a.title)
        : '缴纳已计提税款 · ' + _tax363Money(a.amountYuan)) +
      '</button>';
  });
  html += '</div>';
  acts.forEach(function (a) {
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _tax363Esc(a.name + '：上回' + a.lastTxt + '。' +
        (a.can ? '' : a.why)) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _tax363Esc(m) + '</div>';
  });
  if (view.history.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '最近缴清的申报单</div>';
    view.history.forEach(function (h) {
      html += _tax363Row(
        (h.dateTxt ? h.dateTxt + ' · ' : '') + h.period + h.title,
        _tax363Money(h.totalPaidYuan),
        h.lateFeeYuan > 0
          ? '含滞纳金 ' + _tax363Money(h.lateFeeYuan) : '已缴清');
    });
  }
  if (view.entries.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '集团税务台账</div>';
    view.entries.forEach(function (o) {
      html += _tax363Row(o.dateTxt + ' · ' + o.docNo,
        o.kindTxt + ' ' + _tax363Money(o.amountYuan),
        o.period + o.title +
          (o.lateFeeYuan > 0
            ? '，含滞纳金 ' + _tax363Money(o.lateFeeYuan) : ''));
    });
  }
  html += '</div>';
  return html;
}
function tax363Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = tax363CardHTML();
          tax363Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._tax363Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._tax363Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-tax363-submit]', function (b) {
    tax363Submit(b.getAttribute('data-tax363-submit'));
    draw();
  });
  bindAll('[data-tax363-pay]', function (b) {
    var id = b.getAttribute('data-tax363-pay');
    var r = tax363Pay(id);
    if (r && !r.ok && r.needFounderConfirm &&
        typeof confirm === 'function' && confirm(r.msg)) {
      tax363Pay(id, { founderConfirmed: true });
    }
    draw();
  });
}
/* 总部总览挂载：整张卡摆到眼前，办事后重画。 */
function tax363Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>集团税务台账</h4><div id="tax363Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#tax363Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = tax363CardHTML();
    tax363Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 集团税务台账结束 v3.63 ================= */
