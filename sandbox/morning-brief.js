/* ================= 老板今日三件事 · 晨间简报卡 v3.23（sandbox/morning-brief.js） =================
 * 早上打开总部，先看这一张卡：账上现金多少、昨日卖了多少、
 * 几件单子等着批，再按要紧程度排出今日最该处理的三件事，
 * 每件点一下直达那一页。只读现账：不落键、不扣钱、不播种，
 * 开局数值零变化；哪一项账上读不到就整项不摆，绝不编数。
 *
 * 数据来源（全部读现有真实状态，不另建账）：
 *   现金     GAME.state.money.cash
 *   昨日营收 SIM.lastSettle（只认 day 正好是昨天的那份日结；
 *            没有就退到 money.journalDaily[昨日] 的 rev_store
 *            + rev_dlv 科目净额，两处都没有就不摆昨日）
 *   待审批   GAME.state.approvals.list 里 status 为「待审批」
 *            的单子（列表还没摆出来时不替它播种，整项不摆）
 *   证照     GAME.state.cross.law.licenses（法务台账现账，
 *            只摆已过期或 90 天内到期的，名称走
 *            LAW_LICENSE_TYPES，读不到名称就只写「证照」）
 *   租约     每家详细门店 propLeaseOf(store).endDay（物业
 *            台账只读读数；自有/自建/已撤的店不算租约到期）
 *   应付     GAME.state.scfinance.payTerms.entries 未付货款
 *            + scfinance.notes 未兑付票据（只摆逾期或 14 天
 *            内到期的，合计含已记的罚息 penaltyOwed）
 *   停业     GAME.state.stores.list 里 status 为「停业整顿」
 *   现金告急 只在现金盖不住 14 天内到期应付时才摆，拿两笔
 *            真账相比，不另设拍脑袋的门槛。
 * 要紧程度按后果排：证照已过期、应付已逾期、租约已到期、
 * 门店停业在最前，临近到期的按日子远近，待审批按件数与
 * 最大一单金额；实在没有要紧事时，用昨日账与现金两件
 * 真事垫底摆满三件，垫底的明说「留意」，不装紧急。
 *
 * 集成（集成组照此接一行）：
 *   本文件排在 store.js 之后、immersion-ui.js 之前拼入
 *   （要用 fmtDate 与 immJumpTo 时它们在场最好，不在场
 *   本文件自带年月日换算与 openSheet 兜底）；
 *   总部总览页顶部挂 morningBriefMount(el) 一行（el 为
 *   总览内容容器，卡片插到最上面）；不需要日界调用、
 *   不需要读档恢复、不用改存档。点件走现有导航：
 *   待审批 immJumpTo('appr')、证照去法务合规中心、
 *   租约去拓展建设中心、应付与现金去财务管理中心、
 *   昨日账去经营分析、停业门店去门店总览，导航函数
 *   不在场时按钮点了无事发生，不报错。
 * 文案只写游戏世界里的事，日子一律年月日；要紧程度
 * 有文字标签与名次，不只靠颜色；每件按钮高至少 44px；
 * 系统开了「减少动态」就直换，不滑不动。 */
var MORNING_BRIEF_PARAMS = {
  licenseWindowDays: 90,   /* 证照 90 天内到期摆上卡（与法务提醒同口径） */
  leaseWindowDays: 90,    /* 租约 90 天内到期摆上卡（续约窗口） */
  payableWindowDays: 14,   /* 应付 14 天内到期摆上卡 */
};
function _mbNum(v) {
  return (typeof v === 'number' && isFinite(v)) ? v : null;
}
function _mbState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; }
  catch (e) { return null; }
}
function _mbDay() {
  var st = _mbState();
  if (st && st.time && _mbNum(st.time.day) != null) return Math.floor(st.time.day);
  try { if (typeof gDay !== 'undefined' && _mbNum(+gDay) != null) return Math.floor(+gDay); } catch (e) {}
  return null;
}
function _mbDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1)); /* 第 1 天 = 2026年5月4日 */
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _mbMoney(n) {
  var v = Math.round(n || 0);
  return (v < 0 ? '-¥' : '¥') + Math.abs(v).toLocaleString('zh-CN');
}
function _mbEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _mbStores(st) {
  var list = st && st.stores ? st.stores.list : null;
  return Array.isArray(list) ? list.filter(function (s) { return s && s.id != null; }) : [];
}
/* 昨日营收：先认昨日那份日结，再认总账昨日营收科目；都没有返回 null。 */
function _mbYesterday(st, today) {
  if (today == null) return null;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle &&
        SIM.lastSettle.day === today - 1 && _mbNum(SIM.lastSettle.rev) != null) {
      return { rev: Math.round(SIM.lastSettle.rev),
        profit: _mbNum(SIM.lastSettle.profit) != null ? Math.round(SIM.lastSettle.profit) : null,
        warnCount: Math.max(0, Math.floor(_mbNum(SIM.lastSettle.warnCount) || 0)),
        topStore: typeof SIM.lastSettle.topStore === 'string' ? SIM.lastSettle.topStore : '' };
    }
  } catch (e) {}
  try {
    var jd = st && st.money && st.money.journalDaily
      ? st.money.journalDaily[today - 1] : null;
    var ba = jd && jd.byAcct ? jd.byAcct : null;
    if (ba && (ba.rev_store != null || ba.rev_dlv != null)) {
      var net = function (v) {
        if (typeof v === 'number' && isFinite(v)) return v;
        if (v && typeof v === 'object') {
          var inC = (typeof v.inC === 'number' && isFinite(v.inC)) ? v.inC : 0;
          var outC = (typeof v.outC === 'number' && isFinite(v.outC)) ? v.outC : 0;
          return inC - outC;
        }
        return 0;
      };
      return { rev: Math.round((net(ba.rev_store) + net(ba.rev_dlv)) / 100),
        profit: null, warnCount: 0, topStore: '' };
    }
  } catch (e) {}
  return null;
}
/* 应付汇总：未付货款 + 未兑付票据里逾期或临近到期的那部分。 */
function _mbPayableDue(st, today) {
  var out = { count: 0, total: 0, overdueCount: 0, nearestDay: null, nearestName: '' };
  if (today == null) return out;
  var scf = st && st.scfinance && typeof st.scfinance === 'object' ? st.scfinance : null;
  if (!scf) return out;
  var rows = [];
  var entries = scf.payTerms && Array.isArray(scf.payTerms.entries) ? scf.payTerms.entries : [];
  entries.forEach(function (e) {
    if (e && e.status !== '已付' && _mbNum(e.dueDay) != null && _mbNum(e.amount) != null && e.amount > 0)
      rows.push({ dueDay: Math.floor(e.dueDay), amount: e.amount + Math.max(0, _mbNum(e.penaltyOwed) || 0),
        name: typeof e.supName === 'string' ? e.supName : '' });
  });
  var notes = Array.isArray(scf.notes) ? scf.notes : [];
  notes.forEach(function (n) {
    if (n && n.status !== '已兑付' && _mbNum(n.dueDay) != null && _mbNum(n.amount) != null && n.amount > 0)
      rows.push({ dueDay: Math.floor(n.dueDay), amount: n.amount + Math.max(0, _mbNum(n.penaltyOwed) || 0),
        name: typeof n.supName === 'string' ? n.supName : '' });
  });
  rows.forEach(function (r) {
    if (r.dueDay - today > MORNING_BRIEF_PARAMS.payableWindowDays) return;
    out.count++; out.total += Math.round(r.amount);
    if (r.dueDay < today) out.overdueCount++;
    if (out.nearestDay == null || r.dueDay < out.nearestDay) {
      out.nearestDay = r.dueDay; out.nearestName = r.name;
    }
  });
  return out;
}
function _mbLevel(score) {
  return score >= 850 ? '最要紧' : score >= 600 ? '要紧' : '留意';
}
/* 一屏读数（只读现算）：卡上摆的数与三件事都在这里，
 * 读不到的项为 null / 不进 items，界面照此少摆。 */
function morningBriefView() {
  var st = _mbState();
  var today = _mbDay();
  var cash = st && st.money ? _mbNum(st.money.cash) : null;
  var yesterday = _mbYesterday(st, today);
  var apprList = st && st.approvals && Array.isArray(st.approvals.list)
    ? st.approvals.list.filter(function (a) { return a && a.status === '待审批'; }) : null;
  var items = [];
  var push = function (kind, score, title, detail) {
    items.push({ kind: kind, score: Math.round(score), level: _mbLevel(score),
      title: title, detail: detail });
  };

  /* 证照：已过期最前，其次按到期远近 */
  if (today != null && st && st.cross && st.cross.law &&
      Array.isArray(st.cross.law.licenses)) {
    var lics = st.cross.law.licenses.filter(function (l) {
      return l && _mbNum(l.expiryDay) != null && l.status !== '年检中' &&
        l.status !== '已注销' && l.status !== '已失效' &&
        (l.expiryDay - today <= MORNING_BRIEF_PARAMS.licenseWindowDays);
    }).sort(function (a, b) { return a.expiryDay - b.expiryDay; });
    if (lics.length) {
      var l0 = lics[0], lLeft = Math.floor(l0.expiryDay) - today;
      var lName = '证照';
      try {
        if (typeof LAW_LICENSE_TYPES !== 'undefined' && LAW_LICENSE_TYPES[l0.type])
          lName = LAW_LICENSE_TYPES[l0.type].label;
      } catch (e) {}
      var lStore = typeof l0.storeName === 'string' && l0.storeName ? l0.storeName : '门店';
      push('license',
        lLeft < 0 ? 1000 + Math.min(60, -lLeft) : 900 - Math.min(500, lLeft * 5),
        lLeft < 0 ? lStore + '的' + lName + '已经过期'
          : lStore + '的' + lName + (lLeft === 0 ? '今天到期' : '快到期了'),
        (lLeft < 0 ? '到期日是' + _mbDate(l0.expiryDay) + '，拖着要挨罚，先去法务合规中心续办'
          : _mbDate(l0.expiryDay) + '到期，还剩 ' + lLeft + ' 天，去法务合规中心续办') +
          (lics.length > 1 ? '；眼下共有 ' + lics.length + ' 张证照在到期窗口里' : ''));
    }
  }

  /* 应付：逾期最前，其次临近到期 */
  var due = _mbPayableDue(st, today);
  if (due.count > 0) {
    var dLeft = due.nearestDay - today;
    push('payable',
      due.overdueCount > 0 ? 980 + Math.min(40, due.overdueCount * 5)
        : 860 - Math.min(400, Math.max(0, dLeft) * 25),
      due.overdueCount > 0
        ? '有 ' + due.overdueCount + ' 笔应付已经逾期'
        : (dLeft === 0 ? '今天有应付到期' : '临近到期的应付要安排付款'),
      '逾期与 ' + MORNING_BRIEF_PARAMS.payableWindowDays + ' 天内到期的共 ' + due.count +
        ' 笔、合计 ' + _mbMoney(due.total) + '，最近一笔' +
        (due.nearestName ? '是' + due.nearestName + '的，' : '') +
        _mbDate(due.nearestDay) + '到期，去财务管理中心看账期');
  }

  /* 现金盖不住临近应付：两笔真账相比才摆 */
  if (cash != null && due.count > 0 && cash < due.total) {
    push('cash', 940, '账上现金盖不住临近到期的应付',
      '现金 ' + _mbMoney(cash) + '，临近到期的应付合计 ' + _mbMoney(due.total) +
      '，差 ' + _mbMoney(due.total - cash) + '，先去财务管理中心把付款次序排好');
  } else if (cash != null && cash <= 0) {
    push('cash', 990, '账上现金已经见底',
      '现金 ' + _mbMoney(cash) + '，先去财务管理中心看钱都压在哪儿');
  }

  /* 租约：已到期或续约窗口内 */
  if (today != null && typeof propLeaseOf === 'function') {
    var leases = [];
    _mbStores(st).forEach(function (s) {
      if (s.status === '已关店') return;
      var lease = null;
      try { lease = propLeaseOf(s); } catch (e) {}
      if (!lease || _mbNum(lease.endDay) == null) return;
      if (lease.mode === 'owned' || lease.mode === 'selfDev' || lease.mode === 'closed') return;
      if (lease.endDay - today <= MORNING_BRIEF_PARAMS.leaseWindowDays)
        leases.push({ store: s, endDay: Math.floor(lease.endDay) });
    });
    leases.sort(function (a, b) { return a.endDay - b.endDay; });
    if (leases.length) {
      var r0 = leases[0], rLeft = r0.endDay - today;
      push('lease',
        rLeft < 0 ? 960 + Math.min(40, -rLeft) : 820 - Math.min(350, rLeft * 4),
        rLeft < 0 ? r0.store.name + '的租约已经到期'
          : r0.store.name + '的租约快到期了',
        _mbDate(r0.endDay) + '到期' +
          (rLeft < 0 ? '，续不续、搬不搬今天得有说法' : '，还剩 ' + rLeft + ' 天，续约要提前谈') +
          '，去拓展建设中心看租约' +
          (leases.length > 1 ? '；共有 ' + leases.length + ' 家店在续约窗口里' : ''));
    }
  }

  /* 门店停业整顿 */
  var stopped = _mbStores(st).filter(function (s) { return s.status === '停业整顿'; });
  if (stopped.length) {
    push('stopped', 880, stopped[0].name + '停业整顿中',
      '共有 ' + stopped.length + ' 家店停着没开门，去门店总览看是哪儿卡住了');
  }

  /* 待审批：件数与最大一单决定排位 */
  if (apprList && apprList.length) {
    var big = apprList.slice().sort(function (a, b) {
      return (Math.max(0, _mbNum(b.amount) || 0)) - (Math.max(0, _mbNum(a.amount) || 0));
    })[0];
    var bigAmt = Math.max(0, _mbNum(big.amount) || 0);
    push('appr',
      620 + Math.min(200, bigAmt / 5000) + Math.min(40, apprList.length * 4),
      '有 ' + apprList.length + ' 件单子等着你批',
      '最大一单是' + (big.dept ? big.dept + '的' : '') + '「' +
        (typeof big.title === 'string' && big.title ? big.title : '未命名单子') + '」' +
        (bigAmt > 0 ? '，金额 ' + _mbMoney(bigAmt) : '') + '，点开去审批中心签字');
  }

  /* 昨日账：亏了或有店亏，排前面些；赚了只作垫底留意 */
  if (yesterday) {
    var yDetail = '昨日全店营收 ' + _mbMoney(yesterday.rev) +
      (yesterday.profit != null
        ? (yesterday.profit >= 0 ? '，净利 ' + _mbMoney(yesterday.profit)
          : '，净亏 ' + _mbMoney(-yesterday.profit)) : '') +
      (yesterday.warnCount > 0 ? '，有 ' + yesterday.warnCount + ' 家店昨日亏着' : '') +
      (yesterday.topStore ? '，卖得最好的是' + yesterday.topStore : '');
    if (yesterday.profit != null && yesterday.profit < 0)
      push('yesterday', 640, '昨日全店是亏的', yDetail + '，去经营分析看亏在哪儿');
    else if (yesterday.warnCount > 0)
      push('yesterday', 560, '昨日有门店亏着', yDetail + '，去经营分析看是哪几家');
    else
      push('yesterday', 120, '昨日账目摆在这里', yDetail + '，点开去经营分析细看');
  }

  /* 现金垫底：没有告急时也摆一件真事，不装紧急 */
  if (cash != null && !items.some(function (i) { return i.kind === 'cash'; })) {
    push('cash', 100, '账上现金 ' + _mbMoney(cash),
      due.count > 0
        ? '临近到期的应付合计 ' + _mbMoney(due.total) + '，盖得住，去财务管理中心看细账'
        : '眼下没有临近到期的应付压着，去财务管理中心看细账');
  }

  var order = { license: 0, payable: 1, cash: 2, lease: 3, stopped: 4, appr: 5, yesterday: 6 };
  items.sort(function (a, b) {
    return b.score - a.score || (order[a.kind] - order[b.kind]);
  });
  return {
    dateTxt: today != null ? _mbDate(today) : '',
    cash: cash != null ? Math.round(cash) : null,
    yesterday: yesterday,
    apprCount: apprList ? apprList.length : null,
    items: items.slice(0, 3),
  };
}
var MORNING_BRIEF_CSS = [
  '.mbCard{margin-bottom:12px}',
  '.mbHead{display:flex;align-items:baseline;gap:10px;flex-wrap:wrap}',
  '.mbHead h4{margin:0}',
  '.mbDate{font-size:12px;color:var(--mut,#9db4cc);font-weight:700}',
  '.mbStats{display:flex;gap:18px;flex-wrap:wrap;margin:8px 0 4px;font-size:12.5px;font-weight:700}',
  '.mbStats b{font-variant-numeric:tabular-nums}',
  '.mbItem{display:flex;gap:10px;align-items:flex-start;width:100%;min-height:44px;',
  '  text-align:left;padding:10px 12px;margin-top:8px;border-radius:10px;cursor:pointer;',
  '  background:rgba(255,255,255,.04);color:inherit;font:inherit}',
  '.mbItem:hover{background:rgba(255,255,255,.08)}',
  '.mbItem:focus-visible{outline:2px solid #FFD98A;outline-offset:2px}',
  '.mbItem.lv2{border:1px solid rgba(255,157,157,.55);border-left:5px solid #FF9D9D}',
  '.mbItem.lv1{border:1px solid rgba(245,200,107,.45);border-left:4px solid #F5C86B}',
  '.mbItem.lv0{border:1px dashed rgba(157,180,204,.45);border-left:3px solid #9db4cc}',
  '.mbRank{flex:none;font-weight:900;font-size:13px;padding-top:1px}',
  '.mbBody{flex:1;min-width:0}',
  '.mbTitle{font-weight:800;font-size:13.5px;overflow-wrap:break-word}',
  '.mbDetail{font-size:12px;color:var(--mut,#9db4cc);font-weight:600;margin-top:2px;overflow-wrap:break-word}',
  '.mbTag{flex:none;font-size:11px;font-weight:900;padding:2px 8px;border-radius:99px;',
  '  border:1px solid currentColor}',
  '.mbGo{flex:none;font-weight:900;padding-top:1px}',
  '@media (prefers-reduced-motion:reduce){.mbItem{transition:none}}',
].join('\n');
function morningBriefHTML() {
  var v = morningBriefView();
  var stats = [];
  if (v.cash != null) stats.push('<span>账上现金 <b>' + _mbMoney(v.cash) + '</b></span>');
  if (v.yesterday) stats.push('<span>昨日营收 <b>' + _mbMoney(v.yesterday.rev) + '</b>' +
    (v.yesterday.profit != null
      ? '（' + (v.yesterday.profit >= 0 ? '净利 ' + _mbMoney(v.yesterday.profit)
        : '净亏 ' + _mbMoney(-v.yesterday.profit)) + '）' : '') + '</span>');
  if (v.apprCount != null) stats.push('<span>等着批的单子 <b>' + v.apprCount + ' 件</b></span>');
  var ranks = ['第一件', '第二件', '第三件'];
  var body;
  if (!v.items.length) {
    body = '<div class="mbDetail" style="margin-top:8px">账目还没摆上桌，' +
      '等门店开张、单子进来，这里会把今日最该处理的三件事排好。</div>';
  } else {
    body = v.items.map(function (it, i) {
      var lv = it.level === '最要紧' ? 'lv2' : it.level === '要紧' ? 'lv1' : 'lv0';
      return '<button type="button" class="mbItem ' + lv + '" data-mb-go="' + it.kind + '"' +
        ' aria-label="' + ranks[i] + '，' + it.level + '：' + _mbEsc(it.title) + '">' +
        '<span class="mbRank">' + ranks[i] + '</span>' +
        '<span class="mbBody"><span class="mbTitle">' + _mbEsc(it.title) + '</span>' +
        '<span class="mbDetail" style="display:block">' + _mbEsc(it.detail) + '</span></span>' +
        '<span class="mbTag">' + it.level + '</span>' +
        '<span class="mbGo" aria-hidden="true">去办 ›</span></button>';
    }).join('');
    if (v.items.length < 3)
      body += '<div class="mbDetail" style="margin-top:8px">其余照常经营，' +
        '没有别的要紧事压着。</div>';
  }
  return '<div class="miniCard glass mbCard" id="mbCard">' +
    '<div class="mbHead"><h4>老板今日三件事</h4>' +
    (v.dateTxt ? '<span class="mbDate">' + v.dateTxt + ' · 晨间简报</span>' : '') + '</div>' +
    (stats.length ? '<div class="mbStats">' + stats.join('') + '</div>' : '') +
    body + '</div>';
}
/* 点一件直达那一页：全走现有导航，函数不在场就无事发生。 */
function _mbOpenSheet(k, title, tab) {
  var ok = false;
  try { if (typeof openSheet === 'function') { openSheet(k, title); ok = true; } } catch (e) {}
  if (ok && tab) {
    try { if (typeof renderSection === 'function') renderSection(k, tab); } catch (e) {}
  }
  return ok;
}
function _mbDept(deptId) {
  try {
    var d = (typeof deptById === 'function') ? deptById(deptId) : null;
    if (!d) return false;
    try { curDept = d; } catch (e) {}
    var opened = false;
    if (typeof openSheet === 'function') { openSheet('hq', '总部管理'); opened = true; }
    try { curDept = d; } catch (e) {} /* 总览页会清掉当前部门，补置一次 */
    var B = (typeof $ === 'function') ? $('#sheetBody') : null;
    if (B && typeof deptWorkbench === 'function') { deptWorkbench(B, d, 0); return true; }
    return opened;
  } catch (e) { return false; }
}
function morningBriefGo(kind) {
  try {
    if (kind === 'appr') {
      try { if (typeof immJumpTo === 'function' && immJumpTo('appr')) return true; } catch (e) {}
      return _mbOpenSheet('hq', '总部管理', '审批中心');
    }
    if (kind === 'license') return _mbDept('law') || _mbOpenSheet('hq', '总部管理');
    if (kind === 'lease') return _mbDept('exp') || _mbOpenSheet('develop', '城市发展');
    if (kind === 'payable' || kind === 'cash') {
      try { if (typeof immJumpTo === 'function' && immJumpTo('finance')) return true; } catch (e) {}
      return _mbDept('fin') || _mbOpenSheet('analysis', '经营分析');
    }
    if (kind === 'stopped') return _mbOpenSheet('stores', '门店总览');
    if (kind === 'yesterday') return _mbOpenSheet('analysis', '经营分析');
  } catch (e) {}
  return false;
}
function _mbInstallStyle() {
  try {
    if (typeof document === 'undefined' || !document.createElement || !document.head) return;
    if (document.getElementById && document.getElementById('mbStyle')) return;
    var s = document.createElement('style');
    s.id = 'mbStyle';
    s.textContent = MORNING_BRIEF_CSS;
    document.head.appendChild(s);
  } catch (e) {}
}
/* 总部总览页顶部挂一行：morningBriefMount(el)。
 * 卡片插到容器最上面，点件走 morningBriefGo；重复挂
 * 只换内容不叠卡。挂不上返回 false，不报错。 */
function morningBriefMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return false;
  try {
    _mbInstallStyle();
    var old = el.querySelector ? el.querySelector('#mbWrap') : null;
    if (old && old.parentNode && old.parentNode.removeChild) old.parentNode.removeChild(old);
    var wrap = document.createElement('div');
    wrap.id = 'mbWrap';
    wrap.innerHTML = morningBriefHTML();
    if (el.insertBefore && el.firstChild) el.insertBefore(wrap, el.firstChild);
    else if (el.appendChild) el.appendChild(wrap);
    else return false;
    if (!el._mbBound && el.addEventListener) {
      el._mbBound = true;
      el.addEventListener('click', function (ev) {
        var t = ev && ev.target;
        var btn = t && t.closest ? t.closest('[data-mb-go]') : null;
        if (btn && btn.getAttribute) morningBriefGo(btn.getAttribute('data-mb-go'));
      });
    }
    return true;
  } catch (e) { return false; }
}
