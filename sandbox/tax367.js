/* ================= 申报对账台账（sandbox/tax367.js）v3.67 =================
 * 税务深化一步：申报这本账怎么对上。纳税主体分开摆、本期
 * 申报五步对账、发票销项进项红冲对平、个税代扣与社保企
 * 业承担分开摆，再亲手补齐申报材料、缴纳已计提税款、做
 * 一回发票对平自查。
 *
 * 读数从哪来（只读现账，不另造一本、不另算税）：
 *   - 待申报单、应缴已缴、发票销项进项、代扣待缴、纳税
 *     信用、申报期限先读 tax363View()；不在场退而直读财
 *     务现账 SIM.tax，发票只认增值税待申报单说明里已写明
 *     的销项进项红冲数。都读不到明说暂缺，不编税额发票
 *     数；本卡不写税率、不拿营收利润再算税额，应缴以申
 *     报单生成时那本账为准。
 *   - 纳税主体：总部统一申报缴纳；分公司读登记账（没有
 *     就明说暂缺，不编）；子公司读 GAME.state.groupfin
 *     .subs 登记账（只窥视不落键），独立的公司自己的税
 *     自己报、不并进总部；门店独立核算不等于每家店单独
 *     去报税，门店的税汇到总部缴。
 *   - 五步对账：销售开票→采购进项→应缴计提→申报提交→
 *     缴款凭证，逐步照现账摆，账缺明说暂缺、不倒推。政
 *     策版本可追溯：现账记了照摆，没记明说暂缺、以现行
 *     政策账为准，不写死政策不编版本。
 *   - 发票对平：销项减进项减单上写明的红冲，与待申报增
 *     值税应缴对；红冲没写明明说暂缺按未记红冲对。对不
 *     平只摆差额提醒核对，不改申报单金额、不下认定。
 *   - 个税社保分开：个税代扣读代扣待缴现账（与待申报单
 *     分开、不加进应缴合计）；社保公积金年金读薪酬现账
 *     SIM.calcPayrollSummary()，个人代扣与企业承担分两
 *     行；薪酬汇总没单列个税就明说，不拿工资倒推个税。
 * 风险提示不等于违法：期限临近或已过、发票对不平、信用
 * 偏低只提醒可能核对约谈，有没有问题以税务核实认定为
 * 准；不下认定、不改信用等级、不改申报单金额。
 *
 * 三件亲手动作（凭证、冷却、拒绝零副作用、防双计）：
 *   - 补齐申报材料透传 tax363Submit、缴纳已计提税款透传
 *     tax363Pay(opts 一并带过)，在场才办；钱只经原申报
 *     单缴款一处出口扣一次，本卡只记追踪台账（记原凭证
 *     号）绝不另扣。重复、冷却、现金不够、大额核对的拒
 *     绝照那边原样带回，本卡不落键不留半张凭证。
 *   - 发票对平自查只记本卡台账留凭证，不扣钱不改原账；
 *     发票账暂缺拒绝零副作用，两回自查隔两天。
 * 状态挂 GAME.state.cross.tax367（随全量克隆进存档，格
 * 式仍为 1），懒种子只看不落键、真办事才落键，旧档照常
 * 打开；读档清洗只认白名单，原型键多余格子写不进来、未
 * 来日子收回。文案只写游戏世界的事，日期年月日，按钮不
 * 小于 44px，深玻璃暖象牙墨绿黄铜金自带样式。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块，并同步 twin 仓库 sandbox/
 *     镜像再拼版；排在 tax363.js 之后（待申报单、发票与
 *     两件亲手动作读它那本台账、透传它的出口），sim.js
 *     之后（财务与薪酬现账）；不在场也守卫降级、明说暂
 *     缺，亲手补材料缴款在 tax363 不在场时办不了。
 *   - 界面：总部总览或财务页挂 tax367Mount(el) 一行；
 *     或摆 tax367CardHTML() 后 tax367Bind(box, 重画函数)
 *     绑按钮。只读数据调 tax367View()，动作调
 *     tax367Materials(申报单号) / tax367Pay(申报单号,
 *     opts) / tax367InvoiceCheck()，不填单号就办期限最
 *     靠前那张。
 *   - 日界：不需要。五步走到哪、期限、冷却都是看卡时按
 *     现账与日子现算，不替财务改单子。
 *   - 读档后调 tax367Restore(存档里的 cross.tax367，
 *     旧档传 undefined 清残留)。
 * 函数名查重：tax367 / _tax367 前缀在 sandbox 内无重名
 * （2026-12-17 grep 核过，node_modules 除外）。
 */
var _tax367Params = {
  checkCoolDays: 2,    /* 两回发票对平自查之间隔两天 */
  dueSoonDays: 7,      /* 七天内到期算挂着事 */
  dueWatchDays: 30,    /* 三十天内到期算留意 */
  entryCap: 80,        /* 对账追踪台账留最近这么多张凭证 */
  subCap: 12,          /* 子公司最多摆这么多家 */
};
var _tax367Msg = '';

/* ---------- 小工具 ---------- */
function _tax367Esc(s) {
  return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
    return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
  });
}
function _tax367Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _tax367BadId(id) {
  return id == null || id === '' || id === '__proto__' ||
    id === 'constructor' || id === 'prototype';
}
function _tax367OkId(id) {
  if (typeof id === 'number') return isFinite(id);
  return typeof id === 'string' && id.length > 0 && id.length <= 64 &&
    !_tax367BadId(id);
}
function _tax367Day() {
  try { var _d=+GAME.state.time.day; if (isFinite(_d) && _d>=1 && _d<=100000) return Math.floor(_d); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; }
  catch (e) { return 214; }
}
function _tax367Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _tax367Money(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _tax367Cash() {
  try {
    var c = GAME.state.money.cash;
    return (typeof c === 'number' && isFinite(c)) ? Math.round(c) : null;
  } catch (e) { return null; }
}
function _tax367Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _tax367LevelTxt(level) {
  if (level == null) return '? 暂缺';
  return ['● 平稳', '▲ 留意', '▲ 挂着事', '✕ 要紧'][level] || '? 暂缺';
}
function _tax367Company() {
  try {
    if (typeof COMPANY !== 'undefined' && typeof COMPANY === 'string' && COMPANY) {
      return COMPANY.slice(0, 40);
    }
  } catch (e) {}
  return '行无疆餐饮管理有限公司';
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _tax367HasState() {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross &&
      GAME.state.cross.tax367 &&
      typeof GAME.state.cross.tax367 === 'object' &&
      !Array.isArray(GAME.state.cross.tax367));
  } catch (e) { return false; }
}
function _tax367Blank(today) {
  return {
    v: 1, seq: 0, engagedDay: today,
    lastCheckDay: 0, checkCount: 0,
    materialsCount: 0, payCount: 0, entries: [],
  };
}
/* 坏档清洗：只认白名单字段，日子收回今天之前，原型键和多
 * 余格子一律丢掉。只清洗已有状态，不给旧档添格。 */
function _tax367Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _tax367Day();
  var dayOr0 = function (v) {
    var n = Math.round(_tax367Num(v, 0, 100000, 0));
    return n > today ? 0 : n;
  };
  var kinds = { materials: 1, pay: 1, check: 1 };
  var seen = Object.create(null);
  var entries = [];
  /* 全量验真、去重、排序后再截 entryCap：不先截一段，
   * 免得前面堆假记录把后面的真记录挤掉。 */
  (Array.isArray(st.entries) ? st.entries : []).forEach(function (o) {
    if (!o || typeof o !== 'object' || Array.isArray(o)) return;
    var docNo = String(o.docNo || '').slice(0, 32);
    if (!docNo || !kinds[o.kind] || seen[docNo]) return;
    if (o.returnId != null && !_tax367OkId(o.returnId)) return;
    seen[docNo] = true;
    entries.push({
      id: String(o.id || docNo).slice(0, 32), docNo: docNo, kind: o.kind,
      returnId: o.returnId == null ? null : o.returnId,
      period: String(o.period || '').slice(0, 24),
      title: String(o.title || '').slice(0, 24),
      amountYuan: Math.round(_tax367Num(o.amountYuan, -1000000000, 1000000000, 0)),
      diffYuan: (o.diffYuan == null || !isFinite(+o.diffYuan)) ? null
        : Math.round(_tax367Num(o.diffYuan, -1000000000, 1000000000, 0)),
      balanced: o.balanced === true ? true : o.balanced === false ? false : null,
      upstreamDocNo: String(o.upstreamDocNo || '').slice(0, 32),
      day: Math.min(today, Math.round(_tax367Num(o.day, 0, 100000, 0))),
      basis: String(o.basis || '').slice(0, 300),
    });
  });
  entries.sort(function (a, b) { return b.day - a.day; });
  if (entries.length > _tax367Params.entryCap) {
    entries = entries.slice(0, _tax367Params.entryCap);
  }
  var seqSeen = 0;
  entries.forEach(function (o) {
    var m = /-(\d+)$/.exec(o.docNo);
    if (m) seqSeen = Math.max(seqSeen, +m[1]);
  });
  return {
    v: 1,
    seq: Math.max(seqSeen,
      Math.round(_tax367Num(st.seq, 0, 1000000, entries.length))),
    engagedDay: Math.min(today,
      Math.round(_tax367Num(st.engagedDay, 0, 100000, 0))),
    lastCheckDay: dayOr0(st.lastCheckDay),
    checkCount: Math.round(_tax367Num(st.checkCount, 0, 10000, 0)),
    materialsCount: Math.round(_tax367Num(st.materialsCount, 0, 10000, 0)),
    payCount: Math.round(_tax367Num(st.payCount, 0, 10000, 0)),
    entries: entries,
  };
}
function _tax367Peek() {
  if (!_tax367HasState()) return null;
  try {
    return _tax367Clean(JSON.parse(JSON.stringify(GAME.state.cross.tax367)));
  } catch (e) { return null; }
}
function _tax367Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_tax367HasState()) {
    GAME.state.cross.tax367 = _tax367Blank(_tax367Day());
  }
  GAME.state.cross.tax367 = _tax367Clean(GAME.state.cross.tax367);
  return GAME.state.cross.tax367;
}
/* 读档后以存档为准：传存档里的 tax367，旧档传 undefined
 * 删掉残留，不串档。 */
function tax367Restore(saved) {
  if (arguments.length === 0) return _tax367Peek();
  _tax367Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' ||
      Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.tax367 =
      _tax367Clean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.tax367;
  }
  return _tax367Peek();
}

/* ---------- 读现账（只读，不落键、不改原账） ---------- */
/* 先读集团税务台账的现成视图；不在场或读坏了返回 null，
 * 由财务现账兜底摆数，亲手动作则明说办不了。 */
function _tax367BaseView() {
  try {
    if (typeof tax363View !== 'function') return null;
    var v = tax363View();
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
  } catch (e) { return null; }
}
function _tax367SimTax() {
  try {
    return (typeof SIM !== 'undefined' && SIM && SIM.tax &&
      typeof SIM.tax === 'object' && !Array.isArray(SIM.tax)) ? SIM.tax : null;
  } catch (e) { return null; }
}
function _tax367Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    return Array.isArray(list)
      ? list.filter(function (s) { return s && !_tax367BadId(s.id); }) : [];
  } catch (e) { return []; }
}
/* 财务现账兜底：待申报单逐单照原账摆，单号重复只认第一
 * 张，坏单不认；材料交没交这本账上没有，记暂缺。 */
function _tax367SimPending(tx, today) {
  var out = [];
  if (!tx || !Array.isArray(tx.pendingReturns)) return out;
  var seen = Object.create(null);
  tx.pendingReturns.slice(0, 200).forEach(function (r) {
    if (!r || typeof r !== 'object' || Array.isArray(r)) return;
    if (!_tax367OkId(r.id) || seen[String(r.id)]) return;
    if (typeof r.taxDue !== 'number' || !isFinite(r.taxDue)) return;
    seen[String(r.id)] = true;
    var dueDay = (typeof r.dueDay === 'number' && isFinite(r.dueDay))
      ? Math.max(today - 3650, Math.min(today + 3650, Math.round(r.dueDay)))
      : null;
    out.push({
      id: r.id,
      kind: String(r.kind || '').slice(0, 12),
      title: String(r.title || '税款申报').slice(0, 24),
      period: String(r.period || '期次暂缺').slice(0, 24),
      freq: String(r.freq || '').slice(0, 8),
      taxDueYuan: Math.max(0, Math.round(r.taxDue)),
      dueDay: dueDay,
      dueTxt: dueDay == null ? '暂缺' : _tax367Date(dueDay),
      daysLeft: dueDay == null ? null : dueDay - today,
      overdue: dueDay != null && dueDay < today,
      detail: String(r.detail || '').slice(0, 200),
      submitted: null, submittedTxt: '', submitDocNo: '',
    });
  });
  out.sort(function (a, b) {
    var da = a.dueDay == null ? 1e9 : a.dueDay;
    var db = b.dueDay == null ? 1e9 : b.dueDay;
    return da - db;
  });
  return out;
}
/* 发票销项进项红冲：只认增值税待申报单说明里已写明的数。 */
function _tax367InvoiceFrom(pending, tx) {
  var inv = {
    known: false, outputYuan: null, inputYuan: null,
    redKnown: false, redYuan: null, counted: 0, vatDueYuan: null,
    carryoverYuan: null,
    text: '发票销项进项的账暂缺：眼下没有写明销项进项的增值税待申报单，先不编发票数，等申报单生成再对。',
  };
  if (tx && typeof tx.carryoverCredit === 'number' && isFinite(tx.carryoverCredit)) {
    inv.carryoverYuan = Math.max(0, Math.round(tx.carryoverCredit));
  }
  var outSum = 0, inSum = 0, redSum = 0, vatDue = 0;
  pending.forEach(function (r) {
    if (r.kind !== 'vat') return;
    var detail = String(r.detail || '');
    var mo = /销项\s*([\d,]+)/.exec(detail);
    var mi = /进项\s*([\d,]+)/.exec(detail);
    if (!mo || !mi) return;
    outSum += Math.round(_tax367Num(mo[1].replace(/,/g, ''), 0, 1000000000, 0));
    inSum += Math.round(_tax367Num(mi[1].replace(/,/g, ''), 0, 1000000000, 0));
    var mr = /(?:红冲|红字)\s*([\d,]+)/.exec(detail);
    if (mr) {
      redSum += Math.round(_tax367Num(mr[1].replace(/,/g, ''), 0, 1000000000, 0));
      inv.redKnown = true;
    }
    vatDue += Math.max(0, Math.round(r.taxDueYuan || 0));
    inv.counted++;
  });
  if (inv.counted > 0) {
    inv.known = true;
    inv.outputYuan = outSum;
    inv.inputYuan = inSum;
    inv.redYuan = inv.redKnown ? redSum : null;
    inv.vatDueYuan = vatDue;
    inv.text = '待申报增值税单上写明销项 ' + _tax367Money(outSum) +
      '、进项 ' + _tax367Money(inSum) + '（' + inv.counted +
      ' 张单合计，照原单摆）' +
      (inv.redKnown ? '，红冲 ' + _tax367Money(redSum) + ' 照单上写明的摆'
        : '，红冲账暂缺：单上没写明红冲，先按未记红冲对，不编红冲数') +
      '。';
  }
  if (inv.carryoverYuan != null && inv.carryoverYuan > 0) {
    inv.text += '另有留抵 ' + _tax367Money(inv.carryoverYuan) +
      ' 挂在账上，往后申报时抵。';
  }
  return inv;
}
/* 把两处现账归成一副样子摆：优先集团税务台账，退而财务
 * 现账；都读不到就整副暂缺。 */
function _tax367Ledger(today) {
  var base = _tax367BaseView();
  var tx = _tax367SimTax();
  var led = {
    source: null, pendingKnown: false, pending: [],
    dueYuan: null, paidYuan: null, overdueYuan: null, overdueCount: 0,
    invoice: null, withholding: null, grade: null,
    history: [], journalPaid: null, taxpayerTxt: '暂缺',
    subjectTxt: '', deadlineTxt: '', baseLevel: null,
    baseActions: null, baseEntries: [],
  };
  if (base) {
    led.source = 'tax363';
    led.pendingKnown = !!base.pendingKnown;
    led.pending = Array.isArray(base.pending) ? base.pending : [];
    led.dueYuan = (typeof base.dueYuan === 'number') ? base.dueYuan : null;
    led.paidYuan = (typeof base.paidYuan === 'number') ? base.paidYuan : null;
    led.overdueYuan = (typeof base.overdueYuan === 'number')
      ? base.overdueYuan : null;
    led.overdueCount = Math.round(_tax367Num(base.overdueCount, 0, 10000, 0));
    /* 红冲那边没摆，这里照待申报单说明再认一遍，只认写明的。 */
    led.invoice = _tax367InvoiceFrom(led.pending, tx);
    if (!led.invoice.known && base.invoice && base.invoice.known) {
      led.invoice.known = true;
      led.invoice.outputYuan = base.invoice.outputYuan;
      led.invoice.inputYuan = base.invoice.inputYuan;
      led.invoice.carryoverYuan = base.invoice.carryoverYuan;
      led.invoice.text = String(base.invoice.text || led.invoice.text);
    }
    led.withholding = (base.withholding && typeof base.withholding === 'object')
      ? base.withholding : null;
    led.grade = (base.grade && typeof base.grade === 'object') ? base.grade : null;
    led.history = Array.isArray(base.history) ? base.history : [];
    led.journalPaid = (base.journalPaid && typeof base.journalPaid === 'object')
      ? base.journalPaid : null;
    led.taxpayerTxt = String(base.taxpayerTxt || '暂缺').slice(0, 12);
    led.subjectTxt = String(base.subjectTxt || '');
    led.deadlineTxt = String(base.deadlineTxt || '');
    led.baseLevel = (typeof base.level === 'number') ? base.level : null;
    led.baseActions = (base.actions && typeof base.actions === 'object')
      ? base.actions : null;
    led.baseEntries = Array.isArray(base.entries) ? base.entries : [];
    return led;
  }
  if (tx) {
    led.source = 'sim';
    led.pendingKnown = Array.isArray(tx.pendingReturns);
    led.pending = _tax367SimPending(tx, today);
    if (led.pendingKnown) {
      led.dueYuan = 0;
      led.overdueYuan = 0;
      led.pending.forEach(function (r) {
        led.dueYuan += r.taxDueYuan;
        if (r.overdue) { led.overdueYuan += r.taxDueYuan; led.overdueCount++; }
      });
    }
    if (typeof tx.paidTotal === 'number' && isFinite(tx.paidTotal)) {
      led.paidYuan = Math.max(0, Math.round(tx.paidTotal));
    }
    led.invoice = _tax367InvoiceFrom(led.pending, tx);
    led.taxpayerTxt = tx.taxpayerType === 'general' ? '一般纳税人'
      : tx.taxpayerType === 'small' ? '小规模纳税人' : '暂缺';
    if (Array.isArray(tx.history)) {
      led.history = tx.history.slice(0, 24).filter(function (h) {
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
            ? _tax367Date(Math.min(today, Math.round(h.day))) : '',
        };
      });
    }
  } else {
    led.invoice = _tax367InvoiceFrom([], null);
  }
  return led;
}
/* 纳税主体分开摆：总部 / 分公司 / 子公司 / 门店。分公司
 * 与子公司只窥视登记账原格，不调用对方入口免得看卡落键。 */
function _tax367Subjects(led) {
  var stores = _tax367Stores();
  var operating = stores.filter(function (s) {
    return !s.status || s.status === '营业中';
  }).length;
  var subjects = [];
  subjects.push({
    kind: 'hq', name: _tax367Company() + '（总部）',
    roleTxt: '集团统一申报缴纳的主体',
    detailTxt: '纳税人身份' + led.taxpayerTxt +
      '，各门店的税汇到总部这一本台账上申报缴纳。',
    known: true,
  });
  var branches = null;
  try {
    var st = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state : null;
    if (st && Array.isArray(st.branches)) branches = st.branches;
    else if (st && st.groupfin && Array.isArray(st.groupfin.branches)) {
      branches = st.groupfin.branches;
    }
  } catch (e) { branches = null; }
  if (branches && branches.length) {
    branches.slice(0, _tax367Params.subCap).forEach(function (b) {
      if (!b || typeof b !== 'object' || _tax367BadId(b.id)) return;
      subjects.push({
        kind: 'branch',
        name: String(b.name || '分公司').slice(0, 40),
        roleTxt: '分公司，照登记账摆',
        detailTxt: '分公司不是独立的公司，申报缴纳照总部统一安排与登记账摆，不另编一本。',
        known: true,
      });
    });
  } else {
    subjects.push({
      kind: 'branch', name: '分公司',
      roleTxt: '登记账暂缺',
      detailTxt: '分公司登记账暂缺：眼下没有这本账，先不编分公司；日后登记了分公司，这里会照登记账摆。',
      known: false,
    });
  }
  var subs = null;
  try {
    var gf = (typeof GAME !== 'undefined' && GAME.state)
      ? GAME.state.groupfin : null;
    if (gf && Array.isArray(gf.subs)) subs = gf.subs;
  } catch (e) { subs = null; }
  var activeSubs = subs ? subs.filter(function (s) {
    return s && typeof s === 'object' && s.active &&
      typeof s.name === 'string' && s.name;
  }) : [];
  if (activeSubs.length) {
    activeSubs.slice(0, _tax367Params.subCap).forEach(function (s) {
      subjects.push({
        kind: 'sub', name: String(s.name).slice(0, 40),
        roleTxt: '子公司，独立的公司',
        detailTxt: '子公司自己的税自己申报缴纳，不并进总部这一本；这里只摆登记着的名单，不替它算税。',
        known: true,
      });
    });
  } else {
    subjects.push({
      kind: 'sub', name: '子公司',
      roleTxt: subs ? '眼下没有登记着的子公司' : '登记账暂缺',
      detailTxt: subs
        ? '集团登记账上眼下没有登记着的子公司，先不编；登记了之后会摆在这里，子公司自己的税自己报。'
        : '子公司登记账暂缺，先不编子公司；登记了之后会照登记账摆，子公司自己的税自己报。',
      known: false,
    });
  }
  subjects.push({
    kind: 'stores',
    name: '各门店' + (stores.length
      ? '（眼下 ' + stores.length + ' 家' +
        (operating !== stores.length ? '、营业中 ' + operating + ' 家' : '') + '）'
      : ''),
    roleTxt: '独立核算，不单独报税',
    detailTxt: '门店各自算账看盈亏，门店独立核算不等于每家店单独去报税，税款都汇到总部统一申报缴纳。',
    known: stores.length > 0,
  });
  return { subjects: subjects, storeCount: stores.length,
    operatingCount: operating, subCount: activeSubs.length };
}
/* 政策版本可追溯：现账记了就照摆，没记明说暂缺。 */
function _tax367Policy() {
  var tx = _tax367SimTax();
  var ver = '';
  if (tx) {
    ['policyVersion', 'policyVer', 'policy'].forEach(function (k) {
      if (!ver && typeof tx[k] === 'string' && tx[k]) ver = tx[k].slice(0, 40);
      if (!ver && typeof tx[k] === 'number' && isFinite(tx[k])) {
        ver = String(tx[k]).slice(0, 40);
      }
    });
  }
  return {
    known: !!ver, versionTxt: ver || '暂缺',
    text: ver
      ? '本期申报照财务现账记的政策版本「' + ver +
        '」摆，版本可追溯；政策有变以现行政策账为准，本卡不写死政策。'
      : '政策版本的账暂缺：财务现账上没记版本，先不编版本；' +
        '申报以现行政策账为准，政策版本可追溯到现账记进来为止，本卡不写死政策。',
  };
}
/* 个税代扣与社保分开摆：个税读代扣待缴现账，社保公积金
 * 年金读薪酬汇总，个人代扣与企业承担分两行。 */
function _tax367Payroll(led) {
  var out = {
    known: false, count: null, grossYuan: null, netPayYuan: null,
    empDeductYuan: null, corpExtraYuan: null,
    insEmpYuan: null, fundEmpYuan: null, annEmpYuan: null,
    insCorpYuan: null, fundCorpYuan: null, annCorpYuan: null,
    withholdingKnown: !!(led.withholding && led.withholding.known),
    withholdingYuan: (led.withholding && led.withholding.known)
      ? led.withholding.payableYuan : null,
    text: '薪酬的账暂缺：个税代扣与社保企业承担先判不了，不编数，等薪酬账记进来再看。',
    withholdingTxt: '',
  };
  out.withholdingTxt = out.withholdingKnown
    ? '个税等代扣待缴 ' + _tax367Money(out.withholdingYuan) +
      '（分红、薪酬等代扣挂的账），与待申报单分开摆，不加进应缴合计，免得算两遍。'
    : '个税代扣的账暂缺，先不编数，等分红薪酬代扣记进来再看。';
  var sum = null;
  try {
    if (typeof SIM !== 'undefined' && SIM &&
        typeof SIM.calcPayrollSummary === 'function') {
      sum = SIM.calcPayrollSummary();
    }
  } catch (e) { sum = null; }
  if (!sum || typeof sum !== 'object' ||
      typeof sum.count !== 'number' || !isFinite(sum.count) ||
      sum.count <= 0) return out;
  var pick = function (k) {
    return (typeof sum[k] === 'number' && isFinite(sum[k]))
      ? Math.round(_tax367Num(sum[k], 0, 1000000000, 0)) : null;
  };
  out.count = Math.round(sum.count);
  out.grossYuan = pick('gross');
  out.netPayYuan = pick('netPay');
  out.empDeductYuan = pick('empDeduct');
  out.corpExtraYuan = pick('corpExtra');
  out.insEmpYuan = pick('insEmp');
  out.fundEmpYuan = pick('fundEmp');
  out.annEmpYuan = pick('annEmp');
  out.insCorpYuan = pick('insCorp');
  out.fundCorpYuan = pick('fundCorp');
  out.annCorpYuan = pick('annCorp');
  if (out.empDeductYuan == null || out.corpExtraYuan == null) return out;
  out.known = true;
  out.text = '薪酬现账 ' + out.count + ' 人：个人代扣 ' +
    _tax367Money(out.empDeductYuan) +
    '（社保、公积金、年金从工资里扣的），企业承担 ' +
    _tax367Money(out.corpExtraYuan) +
    '（公司另外出的），两笔分开摆、不混成一笔。' +
    '薪酬汇总里没有单列个税数，个税代扣照代扣待缴账摆，不拿工资倒推。';
  return out;
}
/* 发票对平：销项减进项减红冲，与待申报增值税应缴对。 */
function _tax367InvoiceCheck(led) {
  var inv = led.invoice;
  var out = {
    known: !!inv.known, outputYuan: inv.outputYuan,
    inputYuan: inv.inputYuan, redKnown: !!inv.redKnown,
    redYuan: inv.redYuan, vatDueYuan: inv.vatDueYuan,
    carryoverYuan: inv.carryoverYuan, netYuan: null,
    diffYuan: null, balanced: null, text: inv.text,
  };
  if (!inv.known) return out;
  var red = inv.redKnown ? inv.redYuan : 0;
  out.netYuan = inv.outputYuan - inv.inputYuan - red;
  if (inv.vatDueYuan == null) {
    out.text += '待申报增值税应缴暂缺，先对不了平，等申报单记进来再对。';
    return out;
  }
  out.diffYuan = out.netYuan - inv.vatDueYuan;
  out.balanced = out.diffYuan === 0;
  out.text += '销项减进项' + (inv.redKnown ? '再减红冲' : '') + '是 ' +
    _tax367Money(out.netYuan) + '，待申报增值税应缴 ' +
    _tax367Money(inv.vatDueYuan) + '，' +
    (out.balanced
      ? '两边对平。'
      : '差 ' + _tax367Money(Math.abs(out.diffYuan)) +
        ' 对不平，先核对发票与申报单（留抵、附加等也可能在里面），' +
        '差额只提醒核对，不改申报单金额。');
  if (out.netYuan < 0) {
    out.text += '进项比销项多，多出的往留抵方向挂，往后申报时抵。';
  }
  return out;
}
/* 本期申报五步对账：逐步照现账摆走到哪一步。 */
function _tax367Steps(led, check, st) {
  var inv = led.invoice;
  var submitted = led.pending.filter(function (r) {
    return r.submitted === true;
  });
  var unsubmitted = led.pending.filter(function (r) {
    return r.submitted === false;
  });
  var lastPay = null;
  if (st) {
    st.entries.forEach(function (o) {
      if (!lastPay && o.kind === 'pay') lastPay = o;
    });
  }
  var mk = function (no, name, status, amountYuan, text) {
    return {
      no: no, name: name, status: status,
      statusTxt: { done: '✓ 已对上', doing: '▲ 进行中',
        missing: '? 暂缺', todo: '○ 还没到' }[status] || '? 暂缺',
      amountYuan: amountYuan, text: text,
    };
  };
  var steps = [];
  steps.push(inv.known
    ? mk(1, '销售开票', 'done', inv.outputYuan,
        '销项发票 ' + _tax367Money(inv.outputYuan) +
        ' 照待申报增值税单上写明的摆，销售开票这一步对上了。')
    : mk(1, '销售开票', 'missing', null,
        '销项发票的账暂缺：没有写明销项的增值税待申报单，先不编开票数，等申报单生成再对。'));
  steps.push(inv.known
    ? mk(2, '采购进项', 'done', inv.inputYuan,
        '进项发票 ' + _tax367Money(inv.inputYuan) +
        ' 照单上写明的摆' +
        (inv.redKnown ? '，红冲 ' + _tax367Money(inv.redYuan) + ' 一并摆'
          : '，红冲账暂缺、单上没写明') +
        (inv.carryoverYuan > 0
          ? '，另有留抵 ' + _tax367Money(inv.carryoverYuan) + ' 挂着' : '') +
        '，进项发票留好备查。')
    : mk(2, '采购进项', 'missing', null,
        '进项发票的账暂缺，先不编进项数，等申报单生成再对；采购发票照常留好。'));
  steps.push(!led.pendingKnown
    ? mk(3, '应缴计提', 'missing', null,
        '待申报单的账暂缺，本期应缴计提先判不了，不编税额，等财务的申报单记进来再对。')
    : led.pending.length
      ? mk(3, '应缴计提', 'doing', led.dueYuan,
          '本期应缴已计提 ' + _tax367Money(led.dueYuan) + '（' +
          led.pending.length + ' 张待申报单合计，照原单摆），' +
          (led.overdueCount > 0
            ? '其中 ' + led.overdueCount + ' 张已过期限还没缴，赶紧办。'
            : '还没到缴款那一步。'))
      : mk(3, '应缴计提', 'done', 0,
          '眼下没有待申报单，本期应缴都已计提并办完，下一张单子生成后会摆在这里。'));
  steps.push(!led.pendingKnown
    ? mk(4, '申报提交', 'missing', null,
        '待申报单的账暂缺，材料交没交先判不了，不编提交记录。')
    : !led.pending.length
      ? mk(4, '申报提交', 'done', null,
          '眼下没有待申报单，要交的材料都交完了。')
      : led.source !== 'tax363'
        ? mk(4, '申报提交', 'missing', null,
            '材料交没交的账暂缺：集团税务台账不在场，先不编提交记录，等它记进来再对。')
        : unsubmitted.length
          ? mk(4, '申报提交', 'doing', null,
              '待申报单 ' + led.pending.length + ' 张，材料已交 ' +
              submitted.length + ' 张、还没交 ' + unsubmitted.length +
              ' 张（最近一张是' + unsubmitted[0].period +
              unsubmitted[0].title + '，期限到' + unsubmitted[0].dueTxt +
              '），补齐材料亲手交。')
          : mk(4, '申报提交', 'done', null,
              '待申报单 ' + led.pending.length +
              ' 张的材料都交过了，等缴款。'));
  steps.push(led.paidYuan == null
    ? mk(5, '缴款凭证', 'missing', null,
        '已缴税款的账暂缺，先不编缴款凭证，等缴款记录记进来再对。')
    : mk(5, '缴款凭证', led.pending.length ? 'doing' : 'done',
        led.paidYuan,
        '已缴税款 ' + _tax367Money(led.paidYuan) +
        ' 照已缴记录摆' +
        (led.history.length
          ? '，最近缴清的是' + led.history[0].period + led.history[0].title +
            (led.history[0].dateTxt ? '（' + led.history[0].dateTxt + '）' : '')
          : '') +
        (lastPay ? '，本卡追踪的最近一笔缴款凭证 ' + lastPay.docNo : '') +
        (led.journalPaid && led.journalPaid.known &&
          led.journalPaid.monthYuan != null
          ? '；本月总账缴税出账 ' + _tax367Money(led.journalPaid.monthYuan) +
            ' 与已缴是同一笔钱的两面，只作对照、不相加' : '') +
        '。'));
  if (check.known && check.balanced === false) {
    steps[1].status = 'doing';
    steps[1].statusTxt = '▲ 进行中';
    steps[1].text += '销项进项与应缴差 ' +
      _tax367Money(Math.abs(check.diffYuan)) +
      ' 对不平，先核对发票。';
  }
  return steps;
}

/* ---------- 对账视图（只看不落键） ---------- */
function tax367View() {
  var P = _tax367Params;
  var today = _tax367Day();
  var st = _tax367Peek();
  var led = _tax367Ledger(today);
  var subj = _tax367Subjects(led);
  var policy = _tax367Policy();
  var payroll = _tax367Payroll(led);
  var check = _tax367InvoiceCheck(led);
  var steps = _tax367Steps(led, check, st);
  var base = {
    known: false, day: today, dateTxt: _tax367Date(today),
    company: _tax367Company(),
    source: led.source, taxpayerTxt: led.taxpayerTxt,
    subjects: subj.subjects, storeCount: subj.storeCount,
    operatingCount: subj.operatingCount, subCount: subj.subCount,
    subjectTxt: '纳税主体分开摆：总部统一申报缴纳，分公司与子公司照登记账摆，' +
      '门店独立核算不等于每家店单独去报税。',
    cashYuan: _tax367Cash(),
    pendingKnown: led.pendingKnown, pending: led.pending,
    dueYuan: led.dueYuan, paidYuan: led.paidYuan,
    overdueYuan: led.overdueYuan, overdueCount: led.overdueCount,
    steps: steps, policy: policy,
    invoice: led.invoice, invoiceCheck: check,
    payroll: payroll,
    withholding: led.withholding, grade: led.grade,
    deadlineTxt: led.deadlineTxt,
    level: null, levelTxt: _tax367LevelTxt(null), riskTxt: '',
    actions: null, entries: [], missing: [], text: '',
  };
  if (!led.pendingKnown) {
    base.missing.push('待申报单的账暂缺，本期应缴与申报提交先判不了，不编税额，等财务的申报单记进来再看。');
  }
  if (led.paidYuan == null) {
    base.missing.push('已缴税款的账暂缺，先不编已缴数，等缴款记录记进来再看。');
  }
  if (!check.known) base.missing.push(check.text);
  if (check.known && !check.redKnown) {
    base.missing.push('红冲账暂缺：待申报增值税单上没写明红冲，先按未记红冲对，不编红冲数。');
  }
  if (!policy.known) base.missing.push(policy.text);
  if (!payroll.known) base.missing.push(payroll.text);
  if (!payroll.withholdingKnown) base.missing.push(payroll.withholdingTxt);
  subj.subjects.forEach(function (s) {
    if (!s.known) base.missing.push(s.name + '：' + s.detailTxt);
  });
  if (led.source === 'sim') {
    base.missing.push('集团税务台账的账暂缺：这里照财务现账摆数，补齐材料与缴款眼下办不了，等台账记进来再亲手办。');
  }
  /* 风险只看已知事项最要紧的一档；提示不等于违法。 */
  var levels = [];
  if (led.baseLevel != null) levels.push(led.baseLevel);
  else if (led.pendingKnown) {
    if (led.overdueCount > 0) levels.push(3);
    else if (led.pending.some(function (r) {
      return r.daysLeft != null && r.daysLeft <= P.dueSoonDays;
    })) levels.push(2);
    else if (led.pending.some(function (r) {
      return r.daysLeft != null && r.daysLeft <= P.dueWatchDays;
    })) levels.push(1);
    else levels.push(0);
  }
  if (check.known && check.balanced === false) levels.push(2);
  if (levels.length) {
    base.level = Math.max.apply(null, levels);
    base.levelTxt = _tax367LevelTxt(base.level);
  }
  base.riskTxt = base.level == null
    ? '税务风险先判不了：待申报单与发票的账都暂缺，不凭空说没事。'
    : base.level >= 3
      ? '✕ 有要紧的风险提示：有申报单已过期限还没缴或纳税信用偏低，' +
        '税务那边可能核对、约谈说明，先把材料、缴款与发票核对办完。' +
        '风险提示不等于违法，有没有问题以税务那边核实认定为准。'
      : base.level === 2
        ? '▲ 有挂着事的风险提示：申报期限临近或发票对不平，' +
          '提前把材料备齐、发票核对清、缴款排上。风险提示不等于违法，' +
          '有没有问题以税务那边核实认定为准。'
        : base.level === 1
          ? '▲ 眼下只有留意级的提示，照五步把申报缴款办完就是。' +
            '风险提示不等于违法。'
          : '● 眼下没有税务风险提示，照常按期限申报缴款、留好发票凭证。' +
            '风险提示不等于违法，这里只提醒不下认定。';
  base.known = led.pendingKnown || check.known || payroll.known ||
    led.paidYuan != null;
  /* 三件亲手动作能不能办：补材料缴款照集团税务台账那边的
   * 现成判断摆，自查看发票账与冷却。 */
  var mkPassthrough = function (kind, name, ba) {
    var a = {
      kind: kind, name: name,
      returnId: ba ? ba.returnId : null,
      period: ba ? ba.period : '', title: ba ? ba.title : '',
      amountYuan: ba ? ba.amountYuan : null,
      can: false, why: '',
      lastTxt: ba ? ba.lastTxt : '还没办过',
    };
    if (led.source !== 'tax363' || !ba) {
      a.why = '集团税务台账不在场，' + name +
        '眼下办不了，先等台账记进来再亲手办，什么都没动。';
    } else if (!ba.can) {
      a.why = ba.why || '';
      if (ba.noneReason) a.noneReason = ba.noneReason;
      if (ba.cooldown) a.cooldown = true;
    } else a.can = true;
    return a;
  };
  var checkAction = {
    kind: 'check', name: '发票对平自查', returnId: null,
    period: '', title: '', amountYuan: check.netYuan,
    can: false, why: '',
    lastDay: st ? st.lastCheckDay : 0,
    lastTxt: st && st.lastCheckDay ? _tax367Date(st.lastCheckDay) : '还没办过',
  };
  if (!check.known) {
    checkAction.why = '发票销项进项的账暂缺，先等写明销项进项的增值税待申报单生成，再做对平自查，不凭空对账。';
  } else if (st && st.lastCheckDay &&
      st.lastCheckDay + P.checkCoolDays > today) {
    checkAction.why = _tax367Date(st.lastCheckDay) +
      '刚做过一回发票对平自查，先缓一缓，' +
      _tax367Date(st.lastCheckDay + P.checkCoolDays) +
      '之后再对下一回，同一本账不用反复对。';
    checkAction.cooldown = true;
  } else checkAction.can = true;
  base.actions = {
    materials: mkPassthrough('materials', '补齐申报材料',
      led.baseActions ? led.baseActions.submit : null),
    pay: mkPassthrough('pay', '缴纳已计提税款',
      led.baseActions ? led.baseActions.pay : null),
    check: checkAction,
  };
  if (st) {
    var kindTxt = { materials: '补齐申报材料', pay: '缴纳税款',
      check: '发票对平自查' };
    base.entries = st.entries.slice(0, 6).map(function (o) {
      return {
        docNo: o.docNo, kind: o.kind, kindTxt: kindTxt[o.kind],
        returnId: o.returnId, period: o.period, title: o.title,
        amountYuan: o.amountYuan, diffYuan: o.diffYuan,
        balanced: o.balanced, upstreamDocNo: o.upstreamDocNo,
        day: o.day, dateTxt: _tax367Date(o.day), basis: o.basis,
      };
    });
  }
  if (!base.known) {
    base.text = '申报对账的账都暂缺，先不编应缴已缴与发票数；申报单、发票与薪酬账' +
      '记进来这里就会逐步对出来。' + base.subjectTxt;
    return base;
  }
  var doneSteps = steps.filter(function (s) {
    return s.status === 'done';
  }).length;
  base.text = base.company + '申报对账' + base.levelTxt +
    '（只看已知事项里最要紧的一档，账缺的不算没事）；五步对账已对上 ' +
    doneSteps + ' 步，本期应缴' +
    (base.dueYuan == null ? '暂缺' : _tax367Money(base.dueYuan) +
      '（' + led.pending.length + ' 张待申报单）') +
    '，已缴' + (base.paidYuan == null ? '暂缺' : _tax367Money(base.paidYuan)) +
    '，发票' + (check.known
      ? (check.balanced === true ? '对平'
        : check.balanced === false
          ? '差 ' + _tax367Money(Math.abs(check.diffYuan)) + ' 对不平'
          : '销项进项已摆、应缴暂缺对不了')
      : '暂缺') +
    '。' + base.riskTxt;
  return base;
}

/* ---------- 凭证与追踪台账 ---------- */
function _tax367DocNo(prefix, seq, today) {
  var dt = new Date(2026, 4, 4 + (Math.floor(today) - 1));
  try { if (typeof gameDate === 'function') dt = gameDate(today); } catch (e) {}
  var ymd = dt.getFullYear() + String(dt.getMonth() + 1).padStart(2, '0') +
    String(dt.getDate()).padStart(2, '0');
  return prefix + '-' + ymd + '-' + String(seq).padStart(3, '0');
}
function _tax367Reject(reason, msg, extra) {
  var r = { ok: false, reason: reason, msg: msg };
  if (extra) Object.keys(extra).forEach(function (k) { r[k] = extra[k]; });
  _tax367Msg = msg;
  return r;
}
function _tax367NextSeq() {
  var st = _tax367Peek();
  return (st ? st.seq : 0) + 1;
}
function _tax367Feed(text) {
  try {
    if (typeof feedAdd === 'function') {
      feedAdd('财务管理中心', '财务总监', text, '财务');
    }
  } catch (e) {}
}
/* 真办成才把追踪记进本卡台账并留凭证；钱与材料都在原账
 * 那边办，这里只记追踪，绝不另扣一遍。 */
function _tax367Record(kind, docNo, rec) {
  var st = _tax367Ensure();
  if (!st) return null;
  var today = _tax367Day();
  var seq = Math.round(_tax367Num(docNo.split('-').pop(), 0, 1000000, 0));
  st.seq = Math.max(st.seq + 1, seq);
  if (kind === 'materials') st.materialsCount++;
  else if (kind === 'pay') st.payCount++;
  else if (kind === 'check') { st.checkCount++; st.lastCheckDay = today; }
  st.entries.unshift({
    id: 'tax367-' + seq, docNo: docNo, kind: kind,
    returnId: rec.returnId == null ? null : rec.returnId,
    period: rec.period || '', title: rec.title || '',
    amountYuan: rec.amountYuan || 0,
    diffYuan: rec.diffYuan == null ? null : rec.diffYuan,
    balanced: rec.balanced == null ? null : rec.balanced,
    upstreamDocNo: rec.upstreamDocNo || '',
    day: today, basis: rec.basis || '',
  });
  _tax367Clean(st);
  return st.entries[0];
}
function _tax367Target(view, returnId) {
  var hit = null;
  view.pending.forEach(function (r) {
    if (!hit && returnId != null && returnId !== '' &&
        String(r.id) === String(returnId)) hit = r;
  });
  return hit;
}

/* ---------- 亲手动作：补齐申报材料（透传原台账） ---------- */
function tax367Materials(returnId, opts) {
  opts = _tax367Opts(opts);
  var today = _tax367Day();
  if (returnId != null && returnId !== '' && _tax367BadId(returnId)) {
    return _tax367Reject('return',
      '没认出这是哪张申报单，先从对账卡里选一张再补材料，什么都没动。');
  }
  if (typeof tax363Submit !== 'function') {
    return _tax367Reject('missing',
      '集团税务台账不在场，补齐申报材料眼下办不了，先等台账记进来再亲手办，什么都没动。');
  }
  var res = null;
  try { res = tax363Submit(returnId, opts); } catch (e) { res = null; }
  if (!res || !res.ok) {
    var why = (res && typeof res.msg === 'string' && res.msg)
      ? res.msg : '这回材料没能交出去，什么都没动，稍后再试。';
    return _tax367Reject((res && res.reason) || 'settle', why,
      res && res.cost != null ? { cost: res.cost } : null);
  }
  var view = tax367View();
  var target = _tax367Target(view, res.returnId) || {};
  var period = target.period || '';
  var title = target.title || '';
  var seq = _tax367NextSeq();
  var docNo = _tax367DocNo('DZ', seq, today);
  var basis = period + title + '补齐申报材料：申报表、发票清单、进销与工资记录' +
    '由财务整理成册亲手提交，原提交凭证 ' + String(res.docNo || '') +
    '，应缴 ' + _tax367Money(res.amountYuan || 0) +
    ' 照原申报单，期限到' + String(res.dueTxt || '暂缺') +
    '；本卡追踪凭证 ' + docNo + '。补材料不花钱、不改应缴金额，缴款另行亲手办。';
  _tax367Record('materials', docNo, {
    returnId: res.returnId, period: period, title: title,
    amountYuan: Math.round(_tax367Num(res.amountYuan, 0, 1000000000, 0)),
    upstreamDocNo: String(res.docNo || ''), basis: basis,
  });
  _tax367Feed(period + title + '申报材料补齐提交了（原凭证 ' +
    String(res.docNo || '') + '），五步对账走到申报提交，缴款等老板亲手办。');
  _tax367Msg = '✓ 申报材料补齐了：' + period + title + '（原凭证 ' +
    String(res.docNo || '') + '，追踪凭证 ' + docNo + '），应缴 ' +
    _tax367Money(res.amountYuan || 0) + '。补材料不花钱，接下来亲手缴款。';
  return {
    ok: true, docNo: docNo, upstreamDocNo: res.docNo,
    returnId: res.returnId, kind: 'materials',
    amountYuan: res.amountYuan, dueTxt: res.dueTxt,
    basis: basis, msg: _tax367Msg,
  };
}

/* ---------- 亲手动作：缴纳已计提税款（透传原台账） ---------- */
function tax367Pay(returnId, opts) {
  opts = _tax367Opts(opts);
  var today = _tax367Day();
  if (returnId != null && returnId !== '' && _tax367BadId(returnId)) {
    return _tax367Reject('return',
      '没认出这是哪张申报单，先从对账卡里选一张再缴款，钱一分没动。');
  }
  if (typeof tax363Pay !== 'function') {
    return _tax367Reject('missing',
      '集团税务台账不在场，缴纳已计提税款眼下办不了，先等台账记进来再亲手办，钱一分没动。');
  }
  var before = tax367View();
  var target = _tax367Target(before, returnId) ||
    (before.actions.pay.returnId != null
      ? _tax367Target(before, before.actions.pay.returnId) : null) || {};
  var res = null;
  try { res = tax363Pay(returnId, opts); } catch (e) { res = null; }
  if (!res || !res.ok) {
    var why = (res && typeof res.msg === 'string' && res.msg)
      ? res.msg : '这笔税款没能缴出去，钱一分没动，稍后再试。';
    var extra = {};
    if (res) {
      ['cost', 'needFounderConfirm', 'founderMustDecide', 'blockedBy']
        .forEach(function (k) {
          if (res[k] != null) extra[k] = res[k];
        });
    }
    return _tax367Reject((res && res.reason) || 'settle', why, extra);
  }
  var period = target.period || '';
  var title = target.title || '';
  var paid = Math.round(_tax367Num(
    res.paidYuan != null ? res.paidYuan : res.cost, 0, 1000000000, 0));
  var seq = _tax367NextSeq();
  var docNo = _tax367DocNo('DZ', seq, today);
  var basis = period + title + '缴纳已计提税款：实缴 ' + _tax367Money(paid) +
    (res.lateFeeYuan > 0
      ? '（含逾期滞纳金 ' + _tax367Money(res.lateFeeYuan) +
        '，以原单结算为准）' : '') +
    '，钱照原申报单缴款一处扣清，原缴款凭证 ' + String(res.docNo || '') +
    '，申报单号 ' + String(res.returnId) + '；本卡追踪凭证 ' + docNo +
    '，只记追踪不另扣。缴完原单进已缴记录，同一笔不会再缴第二遍。';
  _tax367Record('pay', docNo, {
    returnId: res.returnId, period: period, title: title,
    amountYuan: paid, upstreamDocNo: String(res.docNo || ''),
    basis: basis,
  });
  _tax367Feed(period + title + '缴清了，实缴 ' + _tax367Money(paid) +
    '（原凭证 ' + String(res.docNo || '') +
    '），五步对账走到缴款凭证，原单进已缴记录。');
  _tax367Msg = '✓ 税款缴清了：' + period + title + '实缴 ' +
    _tax367Money(paid) + (res.lateFeeYuan > 0
      ? '（含逾期滞纳金 ' + _tax367Money(res.lateFeeYuan) + '）' : '') +
    '（原凭证 ' + String(res.docNo || '') + '，追踪凭证 ' + docNo +
    '）。钱只扣了一回，同一笔不会再缴第二遍。';
  return {
    ok: true, docNo: docNo, upstreamDocNo: res.docNo,
    returnId: res.returnId, kind: 'pay',
    cost: paid, paidYuan: paid,
    lateFeeYuan: Math.round(_tax367Num(res.lateFeeYuan, 0, 1000000000, 0)),
    basis: basis, msg: _tax367Msg,
  };
}

/* ---------- 亲手动作：发票对平自查（只记台账不扣钱） ---------- */
function tax367InvoiceCheck(opts) {
  opts = _tax367Opts(opts);
  var today = _tax367Day();
  var view = tax367View();
  var check = view.invoiceCheck;
  if (!check.known) {
    return _tax367Reject('missing',
      view.actions.check.why + '什么都没动。');
  }
  var st = _tax367Peek();
  var P = _tax367Params;
  if (st && st.lastCheckDay && st.lastCheckDay + P.checkCoolDays > today) {
    return _tax367Reject('cooldown', view.actions.check.why + '什么都没动。');
  }
  var seq = _tax367NextSeq();
  var docNo = _tax367DocNo('FP', seq, today);
  var basis = '发票对平自查：销项 ' + _tax367Money(check.outputYuan) +
    '、进项 ' + _tax367Money(check.inputYuan) +
    (check.redKnown ? '、红冲 ' + _tax367Money(check.redYuan)
      : '、红冲账暂缺按未记红冲对') +
    '，销项减进项' + (check.redKnown ? '再减红冲' : '') + '是 ' +
    _tax367Money(check.netYuan) + '，待申报增值税应缴 ' +
    (check.vatDueYuan == null ? '暂缺' : _tax367Money(check.vatDueYuan)) +
    '，' + (check.balanced === true ? '两边对平'
      : check.balanced === false
        ? '差 ' + _tax367Money(Math.abs(check.diffYuan)) +
          ' 对不平，先核对发票与申报单，差额只提醒核对'
        : '应缴暂缺先对不了平') +
    '；自查凭证 ' + docNo + '。自查不扣钱、不改申报单金额，' +
    '风险提示不等于违法。';
  _tax367Record('check', docNo, {
    returnId: null, period: '', title: '增值税发票',
    amountYuan: check.netYuan, diffYuan: check.diffYuan,
    balanced: check.balanced, basis: basis,
  });
  _tax367Feed('发票对平自查做完了：' +
    (check.balanced === true ? '销项进项与应缴对平'
      : check.balanced === false
        ? '差 ' + _tax367Money(Math.abs(check.diffYuan)) + ' 对不平，先核对发票'
        : '应缴暂缺先对不了平') +
    '（凭证 ' + docNo + '），自查不扣钱。');
  _tax367Msg = (check.balanced === true
    ? '✓ 发票对平了：销项 ' + _tax367Money(check.outputYuan) +
      ' 减进项 ' + _tax367Money(check.inputYuan) +
      (check.redKnown ? ' 减红冲 ' + _tax367Money(check.redYuan) : '') +
      '，与待申报增值税应缴 ' + _tax367Money(check.vatDueYuan) + ' 对平'
    : check.balanced === false
      ? '▲ 发票差 ' + _tax367Money(Math.abs(check.diffYuan)) +
        ' 对不平：销项减进项是 ' + _tax367Money(check.netYuan) +
        '，待申报增值税应缴 ' + _tax367Money(check.vatDueYuan) +
        '，先核对发票与申报单'
      : '▲ 发票销项进项已对，应缴暂缺先对不了平') +
    '（凭证 ' + docNo + '）。自查不扣钱、不改申报单金额。';
  return {
    ok: true, docNo: docNo, kind: 'check',
    outputYuan: check.outputYuan, inputYuan: check.inputYuan,
    redYuan: check.redYuan, netYuan: check.netYuan,
    vatDueYuan: check.vatDueYuan, diffYuan: check.diffYuan,
    balanced: check.balanced, basis: basis, msg: _tax367Msg,
  };
}

/* ---------- 卡片（深玻璃、暖象牙、墨绿、黄铜金） ---------- */
function _tax367BtnStyle() {
  return 'min-height:44px;padding:8px 14px;margin:4px 6px 4px 0;' +
    'border-radius:10px;border:1px solid #b08d3e;cursor:pointer;' +
    'background:#fbf6ea;color:#17352b';
}
function _tax367Row(label, valueTxt, note) {
  return '<div style="display:flex;justify-content:space-between;gap:12px;' +
    'padding:5px 0;border-top:1px solid rgba(176,141,62,.35)">' +
    '<span>' + _tax367Esc(label) +
    (note ? ' <span style="opacity:.78;font-size:12px">' +
      _tax367Esc(note) + '</span>' : '') +
    '</span><span style="font-weight:600;white-space:nowrap;color:#f3d98b">' +
    _tax367Esc(valueTxt) + '</span></div>';
}
function tax367CardHTML() {
  var view = tax367View();
  var html = '<div class="tax367-card" style="' +
    'background:linear-gradient(180deg,rgba(16,37,30,.96),#14532d);' +
    'color:#fbf6ea;border:1px solid #b08d3e;border-radius:14px;' +
    'padding:14px 16px;box-shadow:0 10px 28px rgba(0,0,0,.28)">';
  html += '<div style="opacity:.88;font-size:12px">' +
    '财务总监把申报这本账摊开对：纳税主体都有谁、五步走到哪一步、' +
    '发票销项进项红冲对不对得平、个税代扣与社保企业承担各是多少，' +
    '都在下面。数都照现账摆，账上没记上的就写暂缺，不另算一遍。' +
    '补材料、缴款与发票自查都亲手办。' +
    '</div>';
  if (_tax367Msg) {
    html += '<div role="status" style="margin:6px 0">' +
      _tax367Esc(_tax367Msg) + '</div>';
  }
  html += '<div style="margin:6px 0">' + _tax367Esc(view.text) +
    (view.cashYuan == null ? ''
      : '公司现金眼下 ' + _tax367Money(view.cashYuan) + '。') +
    '</div>';
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '纳税主体分开摆　' + _tax367Esc(view.levelTxt) + '</div>';
  view.subjects.forEach(function (s) {
    html += _tax367Row(s.name, s.roleTxt, s.detailTxt);
  });
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '本期申报五步对账</div>';
  view.steps.forEach(function (s) {
    html += _tax367Row('第' + s.no + '步 · ' + s.name, s.statusTxt +
      (s.amountYuan == null ? '' : ' ' + _tax367Money(s.amountYuan)),
      s.text);
  });
  html += '<div style="margin:3px 0">' + _tax367Esc(view.policy.text) +
    '</div>';
  if (view.deadlineTxt) {
    html += '<div style="margin:3px 0">' +
      _tax367Esc(view.deadlineTxt) + '</div>';
  }
  var check = view.invoiceCheck;
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '发票销项进项红冲对平</div>';
  html += _tax367Row('发票销项',
    check.known ? _tax367Money(check.outputYuan) : '暂缺',
    check.known ? '照待申报增值税单上写明的摆'
      : '没有写明销项的单子，不编发票数');
  html += _tax367Row('发票进项',
    check.known ? _tax367Money(check.inputYuan) : '暂缺',
    check.known ? '进项发票留好备查'
      : '没有写明进项的单子，不编发票数');
  html += _tax367Row('发票红冲',
    check.redKnown ? _tax367Money(check.redYuan) : '暂缺',
    check.redKnown ? '照单上写明的红冲摆'
      : '单上没写明红冲，先按未记红冲对，不编红冲数');
  html += _tax367Row('对平检查',
    !check.known ? '暂缺'
      : check.balanced === true ? '✓ 对平'
      : check.balanced === false
        ? '▲ 差 ' + _tax367Money(Math.abs(check.diffYuan))
        : '? 应缴暂缺',
    check.known
      ? '销项减进项' + (check.redKnown ? '再减红冲' : '') + '是 ' +
        _tax367Money(check.netYuan) + '，待申报增值税应缴 ' +
        (check.vatDueYuan == null ? '暂缺' : _tax367Money(check.vatDueYuan))
      : '发票账暂缺，先对不了平');
  if (check.carryoverYuan != null && check.carryoverYuan > 0) {
    html += _tax367Row('留抵', _tax367Money(check.carryoverYuan),
      '挂在账上，往后申报时抵');
  }
  var pay = view.payroll;
  html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
    '个税代扣与社保分开摆</div>';
  html += _tax367Row('个税等代扣待缴',
    pay.withholdingKnown ? _tax367Money(pay.withholdingYuan) : '暂缺',
    '与待申报单分开摆，不加进应缴合计');
  html += _tax367Row('社保公积金年金 · 个人代扣',
    pay.known ? _tax367Money(pay.empDeductYuan) : '暂缺',
    pay.known
      ? pay.count + ' 人，从工资里扣的（社保 ' +
        _tax367Money(pay.insEmpYuan) + '、公积金 ' +
        _tax367Money(pay.fundEmpYuan) + '、年金 ' +
        _tax367Money(pay.annEmpYuan) + '）'
      : '薪酬账暂缺，不编数');
  html += _tax367Row('社保公积金年金 · 企业承担',
    pay.known ? _tax367Money(pay.corpExtraYuan) : '暂缺',
    pay.known
      ? '公司另外出的（社保 ' + _tax367Money(pay.insCorpYuan) +
        '、公积金 ' + _tax367Money(pay.fundCorpYuan) + '、年金 ' +
        _tax367Money(pay.annCorpYuan) + '），与个人代扣分开摆'
      : '薪酬账暂缺，不编数');
  html += '<div style="margin:3px 0">' + _tax367Esc(pay.text) + '</div>';
  html += '<div style="margin:3px 0">' + _tax367Esc(view.riskTxt) + '</div>';
  var acts = [view.actions.materials, view.actions.pay, view.actions.check];
  html += '<div style="margin:6px 0">';
  acts.forEach(function (a) {
    if (!a.can) return;
    if (a.kind === 'materials') {
      html += '<button type="button" data-tax367-materials="' +
        _tax367Esc(a.returnId) + '" style="' + _tax367BtnStyle() + '">' +
        '补齐申报材料 · ' + _tax367Esc(a.period + a.title) + '</button>';
    } else if (a.kind === 'pay') {
      html += '<button type="button" data-tax367-pay="' +
        _tax367Esc(a.returnId) + '" style="' + _tax367BtnStyle() + '">' +
        '缴纳已计提税款 · ' + _tax367Money(a.amountYuan) + '</button>';
    } else {
      html += '<button type="button" data-tax367-check="1" style="' +
        _tax367BtnStyle() + '">发票对平自查</button>';
    }
  });
  html += '</div>';
  acts.forEach(function (a) {
    html += '<div style="opacity:.85;font-size:12px;margin:2px 0">' +
      _tax367Esc(a.name + '：上回' + a.lastTxt + '。' +
        (a.can ? '' : a.why)) + '</div>';
  });
  view.missing.forEach(function (m) {
    html += '<div style="opacity:.78;font-size:12px;margin:4px 0">' +
      _tax367Esc(m) + '</div>';
  });
  if (view.entries.length) {
    html += '<div style="font-weight:700;color:#f3d98b;margin-top:8px">' +
      '申报对账追踪台账</div>';
    view.entries.forEach(function (o) {
      html += _tax367Row(o.dateTxt + ' · ' + o.docNo,
        o.kindTxt + ' ' + _tax367Money(o.amountYuan),
        (o.period + o.title) +
          (o.upstreamDocNo ? '，原凭证 ' + o.upstreamDocNo : '') +
          (o.kind === 'check'
            ? (o.balanced === true ? '，对平'
              : o.balanced === false
                ? '，差 ' + _tax367Money(Math.abs(o.diffYuan || 0)) + ' 对不平'
                : '，应缴暂缺')
            : ''));
    });
  }
  html += '</div>';
  return html;
}
function tax367Bind(box, rerender) {
  if (!box || !box.querySelectorAll) return;
  var draw = (typeof rerender === 'function') ? rerender
    : function () {
        if (box) {
          box.innerHTML = tax367CardHTML();
          tax367Bind(box);
        }
      };
  var bindAll = function (sel, fn) {
    box.querySelectorAll(sel).forEach(function (b) {
      if (b._tax367Bound) return; /* 同一按钮绑两次会点一次办两遍 */
      b._tax367Bound = true;
      b.addEventListener('click', function () { fn(b); });
    });
  };
  bindAll('[data-tax367-materials]', function (b) {
    tax367Materials(b.getAttribute('data-tax367-materials'));
    draw();
  });
  bindAll('[data-tax367-pay]', function (b) {
    var id = b.getAttribute('data-tax367-pay');
    var r = tax367Pay(id);
    if (r && !r.ok && r.needFounderConfirm &&
        typeof confirm === 'function' && confirm(r.msg)) {
      tax367Pay(id, { founderConfirmed: true });
    }
    draw();
  });
  bindAll('[data-tax367-check]', function () {
    tax367InvoiceCheck();
    draw();
  });
}
/* 总部总览挂载：整张卡摆到眼前，办事后重画。 */
function tax367Mount(el, rerender) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  var card = document.createElement('div');
  card.className = 'miniCard glass';
  card.style.marginBottom = '12px';
  card.innerHTML = '<h4>申报对账台账</h4><div id="tax367Box"></div>';
  el.appendChild(card);
  var box = card.querySelector ? card.querySelector('#tax367Box') : null;
  if (!box) return false;
  var draw = function () {
    box.innerHTML = tax367CardHTML();
    tax367Bind(box, typeof rerender === 'function' ? rerender : draw);
  };
  draw();
  return true;
}
/* ================= 申报对账台账结束 v3.67 ================= */
