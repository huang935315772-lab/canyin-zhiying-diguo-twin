/* ================= 未来30天现金日历 · v3.24（sandbox/cashcal-ui.js） =================
 * 老板问一句「接下来一个月，钱都要往哪儿出」，这张卡把现有
 * 真账里未来 30 天到期的事项按日排成一条日历：哪天、哪家店
 * 或哪一摊、要付多少，一眼看清；点某一天只看那天的事项，
 * 再点一次或点「看全部」恢复。纯只读聚合：不落键、不扣钱、
 * 不播种，开局数值零变化；哪一类账读不到就整类不摆，金额
 * 还没定的事项明说没定、不进合计，绝不编数。
 *
 * 数据来源（全部读现有真实状态，不另建账）：
 *   供应商应付 GAME.state.scfinance.payTerms.entries 未付货款
 *            （金额含已记罚息 penaltyOwed）+ scfinance.notes
 *            未兑付票据，两者都认 dueDay。
 *   租约续租   每家详细门店 propLeaseOf(store).endDay（物业
 *            台账只读读数；自有/自建/已撤的店不算）。续租
 *            价钱要谈了才定，只摆现月租作参照、不进合计。
 *   租金对账   GAME.state.cross.rentops.contracts 提成租金
 *            合同的对账日（cycleStartDay 起每 30 天一结，
 *            不越过合同 endDay）；差额要等对账月营收出来
 *            才定，金额不编、不进合计。
 *   证照年检   GAME.state.cross.law.licenses 到期日（年检中
 *            的不重复摆），续办费读 LAW_LICENSE_TYPES 的
 *            fee，读不到就只摆到期日、金额留空。
 *   合同期款   GAME.state.cross.law.contracts 履约中合同的
 *            nextPayDay 与 installment 当期款。
 *   贷款还款   GAME.state.bank.bankLoans 在还贷款：有还款
 *            计划 schedule 的逐期摆（待付/逾期期次），没有
 *            计划的摆整笔到期日与余额。经营贷 op385 台账
 *            （money.loans）没有到期日、利息按日走，不摆，
 *            不替它编一个还款日。
 *   保险保费   雇主责任险 cross.insureops.nextPremiumDay
 *            （保费按当下在职人数扣，金额没定、不进合计）；
 *            财产/公众责任/营业中断险 GAME.state.riskmgmt
 *            .policies 各保单 endDay（续保保费按当下重算，
 *            只摆上期保费作参照、不进合计）。
 *   代缴个税   taxfileOverview() 只读总览里 withholding 的
 *            按月待缴（outstandingYuan + 已记滞纳金
 *            lateFeeYuan，认 dueDay）；函数不在场就不摆。
 * 已逾期的事项不藏：排在最前、标「已逾期」，在日历条上
 * 归到今天这一格（到期日仍写真实年月日）。
 * 现金提醒只拿真实现金（money.cash）跟已知金额合计相比：
 * 盖得住就说还剩多少，盖不住就说差多少、累计到哪一天
 * 开始超过现金；只提醒，不扣钱、不替老板排付款。
 *
 * 集成（集成组照此接一行）：
 *   本文件排在 store.js 之后拼入即可（要用 fmtDate、
 *   propLeaseOf、bankById、taxfileOverview 时它们在场
 *   最好，不在场本文件自带年月日换算、对应类别整类不摆，
 *   不报错）；建议挂财务管理中心页顶部 cashCalMount(el)
 *   一行，或总部总览页晨间简报卡下方挂同一行。点某一天
 *   筛选只存页面变量、不进存档；不需要日界调用、不需要
 *   读档恢复、不用改存档。
 * 文案只写游戏世界里的事，日子一律年月日；要紧程度有
 * 文字标签与名次，选中那天有「已选」字样，都不只靠颜色；
 * 每颗按钮高至少 44px；系统开了「减少动态」就直换。 */
var CASH_CAL_PARAMS = {
  windowDays: 30,   /* 未来 30 天：今天起往后数 30 天，含已逾期未了的 */
  itemCap: 200,     /* 一屏最多摆这么多件，防坏档把页面撑爆 */
};
var _ccalSel = null;   /* 点选的那一天（游戏日），只存页面变量，不落存档 */
var _ccalWrap = null;  /* 挂载容器，点选后就地重画 */
function _ccalNum(v) {
  return (typeof v === 'number' && isFinite(v)) ? v : null;
}
function _ccalState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; }
  catch (e) { return null; }
}
function _ccalDay() {
  var st = _ccalState();
  if (st && st.time && _ccalNum(st.time.day) != null) return Math.floor(st.time.day);
  try { if (typeof gDay !== 'undefined' && _ccalNum(+gDay) != null) return Math.floor(+gDay); } catch (e) {}
  return null;
}
function _ccalDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1)); /* 第 1 天 = 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ccalShort(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _ccalWeek(day) {
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return '周' + '日一二三四五六'.charAt(dt.getDay());
}
function _ccalMoney(n) {
  var v = Math.round(n || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
function _ccalEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _ccalStr(v) { return (typeof v === 'string' && v) ? v : ''; }
function _ccalStores(st) {
  var list = st && st.stores ? st.stores.list : null;
  return Array.isArray(list)
    ? list.filter(function (s) { return s && s.id != null; }).slice(0, 200) : [];
}
function _ccalLevel(daysLeft) {
  return daysLeft <= 2 ? '最要紧' : daysLeft <= 7 ? '要紧' : '留意';
}
/* 一屏读数（只读现算）：未来 30 天到期事项逐件摆，
 * 读不到的类别整类不进 items；selDay 传游戏日只看那天，
 * 不传就认页面点选的那天（_ccalSel）。 */
function cashCalView(selDay) {
  var st = _ccalState();
  var today = _ccalDay();
  var cash = st && st.money ? _ccalNum(st.money.cash) : null;
  var items = [];
  var sources = 0;   /* 读到了几类账，一类都没有时话要说清 */
  if (today == null || !st) {
    return { today: today, dateTxt: '', endTxt: '', cash: cash, items: [], shown: [],
      days: [], selDay: null, totalKnown: 0, knownCount: 0, unknownCount: 0,
      overdueCount: 0, overdueTotal: 0, next7Total: 0, shortfall: null,
      enough: null, tightDay: null, tightCum: null, sources: 0 };
  }
  var endDay = today + CASH_CAL_PARAMS.windowDays;
  var inWin = function (d) { return d != null && d <= endDay; }; /* 含已逾期 */
  var push = function (kind, kindLabel, dueDay, amount, title, source, detail) {
    var d = Math.floor(dueDay);
    items.push({ kind: kind, kindLabel: kindLabel, dueDay: d, dueTxt: _ccalDate(d),
      displayDay: Math.max(today, d), daysLeft: d - today, overdue: d < today,
      amount: amount == null ? null : Math.round(amount),
      title: title, source: source, detail: detail || '',
      level: _ccalLevel(d - today) });
  };

  /* 供应商应付：未付货款 + 未兑付票据，含已记罚息 */
  var scf = st.scfinance && typeof st.scfinance === 'object' ? st.scfinance : null;
  if (scf) {
    sources++;
    var entries = scf.payTerms && Array.isArray(scf.payTerms.entries)
      ? scf.payTerms.entries : [];
    entries.forEach(function (e) {
      if (!e || e.status === '已付') return;
      var due = _ccalNum(e.dueDay), amt = _ccalNum(e.amount);
      if (!inWin(due) || amt == null || amt <= 0) return;
      var pen = Math.max(0, _ccalNum(e.penaltyOwed) || 0);
      push('payable', '供应商应付', due, amt + pen,
        (_ccalStr(e.supName) || '供应商') + '的货款',
        _ccalStr(e.supName) || '供应商',
        pen > 0 ? '货款 ' + _ccalMoney(amt) + '，另有已记罚息 ' + _ccalMoney(pen) : '');
    });
    (Array.isArray(scf.notes) ? scf.notes : []).forEach(function (n) {
      if (!n || n.status === '已兑付') return;
      var due = _ccalNum(n.dueDay), amt = _ccalNum(n.amount);
      if (!inWin(due) || amt == null || amt <= 0) return;
      var pen = Math.max(0, _ccalNum(n.penaltyOwed) || 0);
      push('note', '承兑票据', due, amt + pen,
        (_ccalStr(n.supName) || '供应商') + '的承兑票据到期兑付',
        _ccalStr(n.supName) || '供应商',
        pen > 0 ? '票面 ' + _ccalMoney(amt) + '，另有已记罚息 ' + _ccalMoney(pen) : '');
    });
  }

  /* 租约续租：到期日摆上，续租价没谈定，只给现月租参照 */
  if (typeof propLeaseOf === 'function') {
    sources++;
    _ccalStores(st).forEach(function (s) {
      if (s.status === '已关店') return;
      var lease = null;
      try { lease = propLeaseOf(s); } catch (e) {}
      if (!lease || _ccalNum(lease.endDay) == null) return;
      if (lease.mode === 'owned' || lease.mode === 'selfDev' || lease.mode === 'closed') return;
      if (!inWin(lease.endDay)) return;
      var rent = _ccalNum(lease.monthlyRent);
      push('lease', '租约续租', lease.endDay, null,
        (_ccalStr(s.name) || '门店') + '租约到期，续不续要谈',
        _ccalStr(s.name) || '门店',
        rent != null && rent > 0
          ? '现月租 ' + _ccalMoney(rent) + '，续租价钱谈了才定，没算进合计'
          : '续租价钱谈了才定，没算进合计');
    });
  }

  /* 租金对账：提成租金合同的下一个对账日，差额对账才定 */
  var rentops = st.cross && st.cross.rentops && typeof st.cross.rentops === 'object'
    ? st.cross.rentops : null;
  if (rentops && rentops.contracts && typeof rentops.contracts === 'object') {
    sources++;
    var storeById = {};
    _ccalStores(st).forEach(function (s) { storeById[String(s.id)] = s; });
    Object.keys(rentops.contracts).slice(0, 200).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype') return;
      var c = rentops.contracts[k];
      if (!c || typeof c !== 'object') return;
      if (c.mode !== 'baseShare' && c.mode !== 'pureShare') return;
      var cyc = _ccalNum(c.cycleStartDay), cEnd = _ccalNum(c.endDay);
      if (cyc == null) return;
      var settle = Math.floor(cyc) + 30;
      while (settle + 30 <= today) settle += 30; /* 逾期的只摆最近一期 */
      var store = storeById[String(c.storeId != null ? c.storeId : k)];
      var name = store && _ccalStr(store.name) ? store.name : '门店';
      var base = _ccalNum(c.baseMonthly);
      while (inWin(settle) && (cEnd == null || settle <= Math.floor(cEnd))) {
        push('rentcheck', '租金对账', settle, null,
          name + '租金对账日',
          name,
          (c.mode === 'baseShare'
            ? '保底加提成' + (base != null && base > 0 ? '，保底 ' + _ccalMoney(base) : '')
            : '纯提成，没有保底') + '；差额按这个月营收对账才定，没算进合计');
        settle += 30; /* 窗口内下一期对账也摆上 */
      }
    });
  }

  /* 证照年检：续办费读得到才摆金额 */
  var law = st.cross && st.cross.law && typeof st.cross.law === 'object' ? st.cross.law : null;
  if (law && Array.isArray(law.licenses)) {
    sources++;
    law.licenses.forEach(function (l) {
      if (!l || l.status === '年检中' || _ccalNum(l.expiryDay) == null) return;
      if (!inWin(l.expiryDay)) return;
      var label = '证照', fee = null;
      try {
        if (typeof LAW_LICENSE_TYPES !== 'undefined' && LAW_LICENSE_TYPES[l.type]) {
          label = LAW_LICENSE_TYPES[l.type].label || label;
          fee = _ccalNum(LAW_LICENSE_TYPES[l.type].fee);
        }
      } catch (e) {}
      var storeName = _ccalStr(l.storeName) || '门店';
      push('license', '证照年检', l.expiryDay,
        fee != null && fee > 0 ? fee : null,
        storeName + '的' + label + '到期续办', storeName,
        fee != null && fee > 0 ? '续办费 ' + _ccalMoney(fee) : '续办费到法务合规中心才定，没算进合计');
    });
  }

  /* 合同期款：履约中合同的当期款 */
  if (law && Array.isArray(law.contracts)) {
    sources++;
    law.contracts.forEach(function (c) {
      if (!c || c.status !== '履约中') return;
      var due = _ccalNum(c.nextPayDay), amt = _ccalNum(c.installment);
      if (!inWin(due) || amt == null || amt <= 0) return;
      var label = _ccalStr(c.label) || '合同';
      var party = _ccalStr(c.counterparty);
      push('contract', '合同期款', due, amt,
        label + '当期款', party || label,
        party ? '付给' + party : '');
    });
  }

  /* 贷款还款：有计划逐期摆，没计划摆整笔到期 */
  var bank = st.bank && typeof st.bank === 'object' ? st.bank : null;
  if (bank && Array.isArray(bank.bankLoans)) {
    sources++;
    var kindNames = { credit: '信用贷款', op: '经营贷款', mortgage: '抵押贷款',
      acq: '并购贷款', synd: '银团贷款', payfin: '供应商付款融资',
      factor: '保理追索款', green: '绿色项目贷款' };
    bank.bankLoans.forEach(function (ln) {
      if (!ln || (ln.status !== 'active' && ln.status !== 'overdue')) return;
      var bankName = '';
      try {
        if (typeof bankById === 'function') {
          var prof = bankById(ln.bankId);
          if (prof && _ccalStr(prof.name)) bankName = prof.name;
        }
      } catch (e) {}
      var loanName = (bankName ? bankName : '银行') + (kindNames[ln.kind] || '贷款');
      var purpose = _ccalStr(ln.purpose);
      if (Array.isArray(ln.schedule) && ln.schedule.length) {
        ln.schedule.forEach(function (inst) {
          if (!inst || (inst.status !== '待付' && inst.status !== '逾期')) return;
          var due = _ccalNum(inst.dueDay), amt = _ccalNum(inst.amt);
          if (!inWin(due) || amt == null || amt <= 0) return;
          push('loan', '贷款还款', due, amt,
            loanName + (_ccalNum(inst.n) != null ? '第 ' + Math.floor(inst.n) + ' 期还款' : '还款'),
            loanName, purpose ? '用途：' + purpose : '');
        });
      } else {
        var due2 = _ccalNum(ln.dueDay), bal = _ccalNum(ln.balance);
        if (!inWin(due2) || bal == null || bal <= 0) return;
        push('loan', '贷款还款', due2, bal,
          loanName + '到期还清', loanName,
          purpose ? '用途：' + purpose : '');
      }
    });
  }

  /* 保险保费：雇主责任险下一期 + 三类保单到期续保 */
  var insure = st.cross && st.cross.insureops && typeof st.cross.insureops === 'object'
    ? st.cross.insureops : null;
  if (insure) {
    sources++;
    if (insure.tier && insure.tier !== 'none' &&
        _ccalNum(insure.nextPremiumDay) != null) {
      var tierName = insure.tier === 'full' ? '足额档' : insure.tier === 'basic' ? '基础档' : '';
      var premDay = Math.floor(insure.nextPremiumDay);
      while (premDay + 30 <= today) premDay += 30;
      while (inWin(premDay)) {
        push('insure', '保险保费', premDay, null,
          '雇主责任险' + tierName + '下一期保费', '全公司员工',
          '按当下在职人数扣，金额到那天才定，没算进合计');
        premDay += 30;
      }
    }
  }
  var risk = st.riskmgmt && typeof st.riskmgmt === 'object' ? st.riskmgmt : null;
  if (risk && risk.policies && typeof risk.policies === 'object') {
    sources++;
    var polNames = { property: '财产险', public: '公众责任险', interruption: '营业中断险' };
    Object.keys(risk.policies).slice(0, 50).forEach(function (k) {
      var p = risk.policies[k];
      if (!p || typeof p !== 'object' || _ccalNum(p.endDay) == null) return;
      if (!inWin(p.endDay)) return;
      var prem = _ccalNum(p.premiumYuan);
      push('insure', '保险保费', p.endDay, null,
        (polNames[k] || '保险') + '到期续保', '全部门店',
        prem != null && prem > 0
          ? '上期保费 ' + _ccalMoney(prem) + '，续保按当下重算，没算进合计'
          : '续保保费按当下重算，没算进合计');
    });
  }

  /* 代缴个税：只读总览的按月待缴，函数不在场就不摆 */
  try {
    if (typeof taxfileOverview === 'function') {
      var ov = taxfileOverview();
      var buckets = ov && ov.withholding && Array.isArray(ov.withholding.buckets)
        ? ov.withholding.buckets : null;
      if (buckets) {
        sources++;
        buckets.forEach(function (b) {
          if (!b || _ccalNum(b.dueDay) == null || !inWin(b.dueDay)) return;
          var out = _ccalNum(b.outstandingYuan);
          if (out == null || out <= 0) return;
          var late = Math.max(0, _ccalNum(b.lateFeeYuan) || 0);
          push('tax', '代缴个税', b.dueDay, out + late,
            '代缴个税申报缴清', '新股东分红代扣',
            (_ccalStr(b.label) ? b.label + '代扣的' : '') +
            (late > 0 ? '，另有滞纳金 ' + _ccalMoney(late) : ''));
        });
      }
    }
  } catch (e) {}

  items.sort(function (a, b) {
    return a.dueDay - b.dueDay ||
      (b.amount || 0) - (a.amount || 0) ||
      (a.title < b.title ? -1 : a.title > b.title ? 1 : 0);
  });
  items.forEach(function (it, i) { it.rank = i + 1; });
  var truncated = Math.max(0, items.length - CASH_CAL_PARAMS.itemCap);

  /* 合计认全部真账，摆件上限只截列表，不截金额 */
  var totalKnown = 0, knownCount = 0, unknownCount = 0;
  var overdueCount = 0, overdueTotal = 0, next7Total = 0;
  var byDay = {};
  items.forEach(function (it) {
    if (it.amount != null) {
      totalKnown += it.amount; knownCount++;
      if (it.daysLeft <= 7) next7Total += it.amount;
    } else unknownCount++;
    if (it.overdue) { overdueCount++; overdueTotal += it.amount || 0; }
    var slot = byDay[it.displayDay] || (byDay[it.displayDay] = { count: 0, total: 0 });
    slot.count++; slot.total += it.amount || 0;
  });

  var days = [];
  for (var d = today; d <= endDay; d++) {
    var slot2 = byDay[d] || { count: 0, total: 0 };
    days.push({ day: d, dateTxt: _ccalDate(d), shortTxt: _ccalShort(d),
      weekTxt: _ccalWeek(d), count: slot2.count, total: slot2.total,
      isToday: d === today });
  }

  /* 现金够不够：只比真实现金与已知合计，并算累计到哪天吃紧 */
  var enough = null, shortfall = null, tightDay = null, tightCum = null;
  if (cash != null) {
    enough = cash >= totalKnown;
    shortfall = enough ? 0 : Math.round(totalKnown - cash);
    if (!enough) {
      var cum = 0;
      for (var i = 0; i < days.length; i++) {
        cum += days[i].total;
        if (cum > cash) { tightDay = days[i].day; tightCum = cum; break; }
      }
    }
  }

  var sel = selDay === undefined ? _ccalSel : selDay;
  if (sel != null && (_ccalNum(sel) == null || sel < today || sel > endDay)) sel = null;
  var shownAll = sel == null ? items
    : items.filter(function (it) { return it.displayDay === sel; });
  var shown = shownAll.slice(0, CASH_CAL_PARAMS.itemCap);
  items = items.slice(0, CASH_CAL_PARAMS.itemCap);

  return { today: today, dateTxt: _ccalDate(today), endTxt: _ccalDate(endDay),
    cash: cash != null ? Math.round(cash) : null,
    items: items, shown: shown, days: days, selDay: sel,
    totalKnown: totalKnown, knownCount: knownCount, unknownCount: unknownCount,
    overdueCount: overdueCount, overdueTotal: overdueTotal,
    next7Total: next7Total, shortfall: shortfall, enough: enough,
    tightDay: tightDay, tightCum: tightCum, sources: sources,
    truncated: truncated };
}
/* 点某一天筛选（传 null 看全部）：只存页面变量，不落存档。
 * 返回当前选中的游戏日或 null。 */
function cashCalSelect(day) {
  _ccalSel = (day == null || _ccalNum(day) == null) ? null : Math.floor(day);
  return _ccalSel;
}
var CASH_CAL_CSS = [
  '.ccalCard{margin-bottom:12px}',
  '.ccalHead{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}',
  '.ccalHead h4{margin:0}',
  '.ccalRange{font-size:12px;color:var(--mut,#9db4cc);font-weight:700}',
  '.ccalStats{display:flex;gap:18px;flex-wrap:wrap;margin:8px 0 4px;font-size:12.5px;font-weight:700}',
  '.ccalStats b{font-variant-numeric:tabular-nums}',
  '.ccalWarn{margin-top:8px;padding:10px 12px;border-radius:10px;font-size:12.5px;font-weight:700;',
  '  border:1px solid rgba(255,157,157,.55);border-left:5px solid #FF9D9D}',
  '.ccalOk{margin-top:8px;padding:10px 12px;border-radius:10px;font-size:12.5px;font-weight:700;',
  '  border:1px dashed rgba(157,180,204,.45);border-left:3px solid #9db4cc}',
  '.ccalStrip{display:flex;gap:6px;overflow-x:auto;padding:10px 2px 4px}',
  '.ccalDay{flex:none;min-width:52px;min-height:44px;padding:6px 6px;border-radius:10px;cursor:pointer;',
  '  background:rgba(255,255,255,.04);color:inherit;font:inherit;text-align:center;',
  '  border:1px solid rgba(157,180,204,.35)}',
  '.ccalDay:hover{background:rgba(255,255,255,.08)}',
  '.ccalDay:focus-visible{outline:2px solid #FFD98A;outline-offset:2px}',
  '.ccalDay.has{border-color:rgba(245,200,107,.6)}',
  '.ccalDay.sel{border:2px solid #FFD98A;background:rgba(255,217,138,.14)}',
  '.ccalDayD{display:block;font-size:12px;font-weight:900}',
  '.ccalDayW{display:block;font-size:10.5px;color:var(--mut,#9db4cc);font-weight:700}',
  '.ccalDayN{display:block;font-size:10.5px;font-weight:800;margin-top:2px}',
  '.ccalAll{min-height:44px;padding:6px 14px;border-radius:10px;cursor:pointer;font:inherit;',
  '  background:rgba(255,255,255,.04);color:inherit;border:1px solid rgba(157,180,204,.35);font-weight:800}',
  '.ccalAll:focus-visible{outline:2px solid #FFD98A;outline-offset:2px}',
  '.ccalAll.sel{border:2px solid #FFD98A;background:rgba(255,217,138,.14)}',
  '.ccalItem{display:flex;gap:10px;align-items:flex-start;padding:10px 12px;margin-top:8px;',
  '  border-radius:10px;background:rgba(255,255,255,.04)}',
  '.ccalItem.lv2{border:1px solid rgba(255,157,157,.55);border-left:5px solid #FF9D9D}',
  '.ccalItem.lv1{border:1px solid rgba(245,200,107,.45);border-left:4px solid #F5C86B}',
  '.ccalItem.lv0{border:1px dashed rgba(157,180,204,.45);border-left:3px solid #9db4cc}',
  '.ccalRank{flex:none;font-weight:900;font-size:13px;padding-top:1px}',
  '.ccalBody{flex:1;min-width:0}',
  '.ccalTitle{font-weight:800;font-size:13.5px;overflow-wrap:break-word}',
  '.ccalDetail{font-size:12px;color:var(--mut,#9db4cc);font-weight:600;margin-top:2px;overflow-wrap:break-word}',
  '.ccalAmt{flex:none;text-align:right;font-weight:900;font-variant-numeric:tabular-nums}',
  '.ccalAmt small{display:block;font-size:11px;color:var(--mut,#9db4cc);font-weight:700}',
  '.ccalTag{flex:none;font-size:11px;font-weight:900;padding:2px 8px;border-radius:99px;',
  '  border:1px solid currentColor}',
  '@media (prefers-reduced-motion:reduce){.ccalDay,.ccalAll{transition:none}}',
].join('\n');
function cashCalHTML() {
  var v = cashCalView();
  var head = '<div class="ccalHead"><h4>未来30天现金日历</h4>' +
    (v.dateTxt ? '<span class="ccalRange">' + v.dateTxt + ' 起，看到' + v.endTxt + '</span>' : '') +
    '</div>';
  if (!v.sources && !v.items.length) {
    return '<div class="miniCard glass ccalCard" id="ccalCard">' + head +
      '<div class="ccalDetail" style="margin-top:8px">账目还没摆上桌，' +
      '等供应商账期、租约、证照这些账进来，这里会把未来30天要付的钱按日排好。</div></div>';
  }
  var stats = [];
  if (v.cash != null) stats.push('<span>账上现金 <b>' + _ccalMoney(v.cash) + '</b></span>');
  stats.push('<span>这30天已知要付 <b>' + _ccalMoney(v.totalKnown) + '</b>（' +
    v.knownCount + ' 件）</span>');
  if (v.overdueCount > 0)
    stats.push('<span>已逾期 <b>' + v.overdueCount + ' 件 · ' +
      _ccalMoney(v.overdueTotal) + '</b></span>');
  stats.push('<span>七天内到期 <b>' + _ccalMoney(v.next7Total) + '</b></span>');
  if (v.unknownCount > 0)
    stats.push('<span>金额还没定的 <b>' + v.unknownCount + ' 件</b>，没算进合计</span>');

  var remind = '';
  if (v.cash != null && v.knownCount > 0) {
    if (v.enough) {
      remind = '<div class="ccalOk">账上现金 ' + _ccalMoney(v.cash) +
        '，盖得住这30天已知要付的 ' + _ccalMoney(v.totalKnown) + '，付完还剩 ' +
        _ccalMoney(v.cash - v.totalKnown) + '。' +
        (v.unknownCount > 0
          ? '另有 ' + v.unknownCount + ' 件金额还没定（续租、保费、租金对账这类），到时再看。'
          : '这只是提醒，钱不会自己动。') + '</div>';
    } else {
      remind = '<div class="ccalWarn">账上现金 ' + _ccalMoney(v.cash) +
        '，盖不住这30天已知要付的 ' + _ccalMoney(v.totalKnown) + '，差 ' +
        _ccalMoney(v.shortfall) +
        (v.tightDay != null
          ? '；累计到' + _ccalDate(v.tightDay) + '要付 ' + _ccalMoney(v.tightCum) +
            '，从那天起就超过现金了'
          : '') +
        '。先把付款次序排好、把回款盯紧，这只是提醒，不会替你扣钱。</div>';
    }
  }

  var strip = '<div class="ccalStrip" role="group" aria-label="按日筛选">' +
    v.days.map(function (d) {
      var sel = v.selDay === d.day;
      return '<button type="button" class="ccalDay' + (d.count ? ' has' : '') +
        (sel ? ' sel' : '') + '" data-ccal-day="' + d.day + '"' +
        ' aria-pressed="' + (sel ? 'true' : 'false') + '"' +
        ' aria-label="' + d.dateTxt + (d.isToday ? '，今天' : '') + '，' +
        (d.count ? d.count + ' 件到期' + (d.total ? '，已知要付 ' + _ccalMoney(d.total) : '')
          : '没有到期事项') + (sel ? '，已选，再点一次看全部' : '') + '">' +
        '<span class="ccalDayD">' + d.shortTxt + '</span>' +
        '<span class="ccalDayW">' + (d.isToday ? '今天' : d.weekTxt) + '</span>' +
        '<span class="ccalDayN">' + (sel ? '已选 · ' : '') +
        (d.count ? d.count + ' 件' : '—') + '</span></button>';
    }).join('') + '</div>' +
    '<button type="button" class="ccalAll' + (v.selDay == null ? ' sel' : '') +
    '" data-ccal-day="all" aria-pressed="' + (v.selDay == null ? 'true' : 'false') + '">' +
    (v.selDay == null ? '已选 · ' : '') + '看全部30天</button>';

  var list;
  if (!v.items.length) {
    list = '<div class="ccalDetail" style="margin-top:8px">未来30天账上没有到期事项压着，' +
      '供应商账期、租约、证照、贷款、保费都还远。</div>';
  } else if (!v.shown.length) {
    list = '<div class="ccalDetail" style="margin-top:8px">' + _ccalDate(v.selDay) +
      '没有到期事项，点「看全部30天」看整月。</div>';
  } else {
    list = v.shown.map(function (it) {
      var lv = it.level === '最要紧' ? 'lv2' : it.level === '要紧' ? 'lv1' : 'lv0';
      var when = it.overdue ? '已逾期 ' + (-it.daysLeft) + ' 天'
        : it.daysLeft === 0 ? '今天到期'
        : '还有 ' + it.daysLeft + ' 天';
      return '<div class="ccalItem ' + lv + '">' +
        '<span class="ccalRank">第' + it.rank + '件</span>' +
        '<span class="ccalBody"><span class="ccalTitle">' + _ccalEsc(it.title) + '</span>' +
        '<span class="ccalDetail" style="display:block">' + it.kindLabel + ' · ' +
        _ccalEsc(it.source) + ' · ' + it.dueTxt + '到期（' + when + '）' +
        (it.detail ? '；' + _ccalEsc(it.detail) : '') + '</span></span>' +
        '<span class="ccalAmt">' +
        (it.amount != null ? _ccalMoney(it.amount) : '金额未定') +
        '<small>' + it.level + '</small></span>' +
        '<span class="ccalTag">' + it.level + '</span></div>';
    }).join('');
  }
  return '<div class="miniCard glass ccalCard" id="ccalCard">' + head +
    '<div class="ccalStats">' + stats.join('') + '</div>' + remind + strip + list + '</div>';
}
function _ccalInstallStyle() {
  try {
    if (typeof document === 'undefined' || !document.createElement || !document.head) return;
    if (document.getElementById && document.getElementById('ccalStyle')) return;
    var s = document.createElement('style');
    s.id = 'ccalStyle';
    s.textContent = CASH_CAL_CSS;
    document.head.appendChild(s);
  } catch (e) {}
}
/* 财务管理中心页顶部（或总部总览简报卡下方）挂一行：
 * cashCalMount(el)。点某天筛选、再点一次恢复全部，
 * 就地重画；重复挂只换内容不叠卡。挂不上返回 false。 */
function cashCalMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  try {
    _ccalInstallStyle();
    var old = el.querySelector ? el.querySelector('#ccalWrap') : null;
    if (old && old.parentNode && old.parentNode.removeChild) old.parentNode.removeChild(old);
    var wrap = document.createElement('div');
    wrap.id = 'ccalWrap';
    wrap.innerHTML = cashCalHTML();
    if (el.appendChild) el.appendChild(wrap);
    else return false;
    _ccalWrap = wrap;
    if (!el._ccalBound && el.addEventListener) {
      el._ccalBound = true;
      el.addEventListener('click', function (ev) {
        var t = ev && ev.target;
        var btn = t && t.closest ? t.closest('[data-ccal-day]') : null;
        if (!btn || !btn.getAttribute) return;
        var val = btn.getAttribute('data-ccal-day');
        if (val === 'all') cashCalSelect(null);
        else {
          var day = parseInt(val, 10);
          if (!isFinite(day)) return;
          cashCalSelect(_ccalSel === day ? null : day); /* 再点一次看全部 */
        }
        if (_ccalWrap) _ccalWrap.innerHTML = cashCalHTML();
      });
    }
    return true;
  } catch (e) { return false; }
}
