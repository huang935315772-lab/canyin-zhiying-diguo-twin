/* ================= 集团财务深化（sandbox/groupfin.js）v2.57 =================
 * 老板亲手把已经在做的生意登记成子公司，再看一本合并账。
 * 默认开局零变化：没登记就不落键（GAME.state.groupfin），只读
 * 与渲染不落键、不动现金；第一次成功登记才落键。
 *
 *  1) 子公司登记：能登记的只有已经真实存在的两类生意——海外
 *     正在营业（或暂停营业）的门店（只读窥视 GAME.state.overseas，
 *     不惊动那边的账、不替它落键），和已经设立的区域总部（只读
 *     窥视 GAME.state.region）。读不到对应生意就明示暂无、不能
 *     登记，绝不编一家出来。登记费 ¥100,000 当场真扣（含头一个
 *     月），往后每满 30 天管理费 ¥12,000 真扣；现金不够付管理
 *     费就记欠账明示，往后每天重试补付，老板也可亲手补清。
 *     可以撤销登记：往后不再扣管理费，登记费不退，欠账还欠着，
 *     补清了才能把同一门生意重新登记。登记只是把这门生意纳入
 *     集团账目，海外店、区域总部原来的经营与收费照旧，不另起
 *     一套账、不重复收费。
 *
 *  2) 合并报表（只读现算，不动现金）：母公司一行读真实账——
 *     现金与贷款读公司总账，本月营收与净利润读当月账目
 *     （finMonthPL，守卫式调用，读不到标暂无不编数）；子公司
 *     逐家列示真实数并注明来源：海外店读它自己的累计营收、
 *     成本、净额与已进母公司现金的数，区域总部读它累计协同
 *     省下的钱、已付运营费与欠账。没登记的生意不进合并范围；
 *     登记了但原来的账读不到时，那一家标暂无、合并数明示不全，
 *     不拿零冒充。
 *
 *  3) 内部往来抵消：海外净额、区域协同省下的钱、区域运营费、
 *     登记费与管理费，这些钱都已经真实进出过母公司现金。合并
 *     时逐笔列示抵消，同一笔钱不算两遍，并给出对平的账：
 *     母公司现金 + 子公司已进出母公司现金的数 + 抵消数 =
 *     合并现金（就是母公司现金这一口袋钱）；子公司累计贡献 =
 *     已进出母公司现金的数 + 尚未结清的内部往来（海外还没结清
 *     的净额、区域运营费欠账、管理费欠账），两边逐分对平。
 *     本月合并净利润就是母公司当月净利润——子公司的钱发生时
 *     已经流进母公司的月账，再加一遍就是双计；区域协同按月
 *     拆不开的数明示暂无，不硬拆。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend），整笔办、办不
 * 动整笔拒绝、零副作用。日界推进走 groupfinV257Tick(day)，
 * 幂等；没这个键时直接返回、零变化。旧档残缺字段由
 * groupfinRestore() 自愈，只修自己的键，不碰海外与区域的账，
 * 换档不会把旧登记重放到新档上。界面文案只写游戏世界里的事。
 * 加载位置建议：store.js 之后即可，其余全守卫。
 */

/* ---- 数值集中于此 ---- */
var GROUPFIN_PARAMS = {
  setupFeeYuan: 100000,     // 登记一家子公司的登记费，含头一个月
  monthlyFeeYuan: 12000,    // 每家子公司每 30 天的管理费
  billCycleDays: 30,        // 管理费周期（天），自登记日起算
  logCap: 60
};
/* 候选生意的叫法：只认这几个已有的市场与城市群，读不到不编。 */
var GROUPFIN_MARKET_NAMES = {
  singapore: '新加坡', bangkok: '曼谷', kualalumpur: '吉隆坡', sydney: '悉尼'
};
var GROUPFIN_CLUSTER_NAMES = {
  gba: '粤港澳大湾区', yrd: '长三角', jjj: '京津冀'
};

function _gfState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _gfDay() { var st = _gfState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _gfNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _gfMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _gfEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _gfJsId(s) { return _gfEsc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'")); }
function _gfCash() { var st = _gfState(); return st && st.money ? _gfNum(st.money.cash) : null; }
function _gfSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'groupfin' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _gfBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _gfFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', title + '：' + body, '经营'); } catch (e) {}
}

/* 只读现有状态（不落键）；第一次成功登记时才 _gfEnsure 落键。 */
function _gfPeek() {
  var st = _gfState();
  return (st && st.groupfin && typeof st.groupfin === 'object' && !Array.isArray(st.groupfin)) ? st.groupfin : null;
}
function _gfEnsure() {
  var st = _gfState();
  if (!st) return null;
  if (!st.groupfin || typeof st.groupfin !== 'object' || Array.isArray(st.groupfin)) {
    st.groupfin = { subs: [], log: [], lastDay: _gfDay(), lastTickDay: _gfDay(), seq: 0 };
  }
  _gfHeal(st.groupfin);
  return st.groupfin;
}
function _gfHealSub(sub) {
  if (!sub || typeof sub !== 'object' || Array.isArray(sub)) return null;
  if (sub.kind !== 'overseas' && sub.kind !== 'region') return null;
  if (typeof sub.sourceId !== 'string' || !sub.sourceId) return null;
  if (typeof sub.name !== 'string' || !sub.name) return null;
  if (typeof sub.id !== 'string' || !sub.id) sub.id = 'sub-' + sub.sourceId;
  sub.active = !!sub.active;
  if (_gfNum(sub.registeredDay) == null) sub.registeredDay = _gfDay();
  if (_gfNum(sub.closedDay) == null) sub.closedDay = null;
  if (sub.active && _gfNum(sub.nextBillDay) == null) {
    sub.nextBillDay = sub.registeredDay + GROUPFIN_PARAMS.billCycleDays;
    if (sub.nextBillDay <= _gfDay()) sub.nextBillDay = _gfDay() + GROUPFIN_PARAMS.billCycleDays;
  }
  if (!sub.active) sub.nextBillDay = _gfNum(sub.nextBillDay);
  ['setupFeesPaidYuan', 'mgmtFeesPaidYuan', 'arrearsYuan', 'registerCount'].forEach(function (k) {
    if (_gfNum(sub[k]) == null || sub[k] < 0) sub[k] = 0;
    sub[k] = Math.round(sub[k]);
  });
  if (sub.registerCount < 1) sub.registerCount = 1;
  return sub;
}
function _gfHeal(s) {
  if (!Array.isArray(s.subs)) s.subs = [];
  var seen = {};
  s.subs = s.subs.map(_gfHealSub).filter(function (sub) {
    if (!sub || seen[sub.sourceId]) return false; /* 同一门生意只留一本登记账 */
    seen[sub.sourceId] = true;
    return true;
  });
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > GROUPFIN_PARAMS.logCap) s.log = s.log.slice(s.log.length - GROUPFIN_PARAMS.logCap);
  if (_gfNum(s.lastDay) == null) s.lastDay = _gfDay();
  if (_gfNum(s.lastTickDay) == null) s.lastTickDay = _gfDay();
  if (_gfNum(s.seq) == null) s.seq = 0;
  return s;
}
function groupfinRestore() {
  var s = _gfPeek();
  if (!s) return false; /* 没这个键就不落键，开局样子照旧 */
  _gfHeal(s); /* 只修自己的登记账，不碰海外与区域的账，防串档重放 */
  return true;
}
function _gfLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'gf' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > GROUPFIN_PARAMS.logCap) s.log.splice(0, s.log.length - GROUPFIN_PARAMS.logCap);
}
function _gfFindSub(s, idOrSource) {
  if (!s || !Array.isArray(s.subs)) return null;
  for (var i = 0; i < s.subs.length; i++) {
    if (s.subs[i].id === idOrSource || s.subs[i].sourceId === idOrSource) return s.subs[i];
  }
  return null;
}

/* ---- 守卫窥视：海外与区域的账只读，不调用对方的落键入口 ---- */
function _gfOverseasRaw() {
  var st = _gfState();
  return (st && st.overseas && typeof st.overseas === 'object' && !Array.isArray(st.overseas)) ? st.overseas : null;
}
function _gfRegionRaw() {
  var st = _gfState();
  return (st && st.region && typeof st.region === 'object' && !Array.isArray(st.region)) ? st.region : null;
}
function _gfOverseasStores() {
  var o = _gfOverseasRaw();
  if (!o) return null;
  var list = Array.isArray(o.stores) ? o.stores.slice() : [];
  if (!list.length && o.store && typeof o.store === 'object') list = [o.store];
  return list.filter(function (x) { return x && typeof x === 'object' && !Array.isArray(x); });
}
function _gfStoreSourceId(store) {
  var id = (typeof store.id === 'string' && store.id) ? store.id
    : ('ov-store-' + (_gfNum(store.storeNo) != null ? Math.round(store.storeNo) : 1));
  return 'overseas:' + id;
}
function _gfStoreName(store) {
  var market = GROUPFIN_MARKET_NAMES[store.marketId] || null;
  if (!market) return null;
  var no = _gfNum(store.storeNo) != null ? Math.round(store.storeNo) : 1;
  return '行无疆·' + market + (no > 1 ? no + '店' : '') + '子公司';
}
function _gfRegionRec(clusterId) {
  var r = _gfRegionRaw();
  if (!r || !r.clusters || typeof r.clusters !== 'object' || Array.isArray(r.clusters)) return null;
  var rec = r.clusters[clusterId];
  return (rec && typeof rec === 'object' && !Array.isArray(rec)) ? rec : null;
}

/* 能登记的生意清单（只读现算）：海外活店 + 已设立的区域总部。
 * 读不到就把暂无的原因写明，清单里不编造。 */
function _gfCandidates() {
  var s = _gfPeek();
  var out = [], notes = [];
  var stores = _gfOverseasStores();
  if (stores == null) {
    notes.push('海外业务暂无：还没有海外门店的账，先把海外首店开起来再来登记。');
  } else {
    var live = stores.filter(function (x) {
      return (x.status === 'open' || x.status === 'paused') && _gfStoreName(x);
    });
    if (!live.length) {
      notes.push('海外业务暂无可登记的门店：海外店还没开业，或已经关了。');
    }
    live.forEach(function (store) {
      var sourceId = _gfStoreSourceId(store);
      var sub = _gfFindSub(s, sourceId);
      out.push({ sourceId: sourceId, kind: 'overseas', name: _gfStoreName(store),
        sourceLabel: '海外门店（' + (GROUPFIN_MARKET_NAMES[store.marketId]) + '，' +
          (store.status === 'paused' ? '暂停营业' : '正在营业') + '）',
        registered: !!(sub && sub.active),
        blockedArrearsYuan: (sub && !sub.active && sub.arrearsYuan > 0) ? sub.arrearsYuan : 0,
        detail: _gfOverseasDetail(store) });
    });
  }
  var region = _gfRegionRaw();
  if (!region) {
    notes.push('区域总部暂无：还没有设立过区域总部，先在城市群里设起来再来登记。');
  } else {
    var activeClusters = Object.keys(GROUPFIN_CLUSTER_NAMES).filter(function (id) {
      var rec = _gfRegionRec(id);
      return !!(rec && rec.active);
    });
    if (!activeClusters.length) {
      notes.push('区域总部暂无可登记的：眼下没有正在运作的区域总部。');
    }
    activeClusters.forEach(function (id) {
      var sourceId = 'region:' + id;
      var sub = _gfFindSub(s, sourceId);
      out.push({ sourceId: sourceId, kind: 'region',
        name: GROUPFIN_CLUSTER_NAMES[id] + '子公司',
        sourceLabel: '区域总部（' + GROUPFIN_CLUSTER_NAMES[id] + '）',
        registered: !!(sub && sub.active),
        blockedArrearsYuan: (sub && !sub.active && sub.arrearsYuan > 0) ? sub.arrearsYuan : 0,
        detail: _gfRegionDetail(_gfRegionRec(id)) });
    });
  }
  out.forEach(function (c) {
    c.eligible = !c.registered && !(c.blockedArrearsYuan > 0);
    c.reason = c.registered ? '已经登记为子公司了。'
      : (c.blockedArrearsYuan > 0
        ? '上次撤销后还欠着 ' + _gfMoney(c.blockedArrearsYuan) + ' 管理费，补清了才能重新登记。'
        : '');
  });
  return { candidates: out, notes: notes };
}
function _gfOverseasDetail(store) {
  var t = (store.totals && typeof store.totals === 'object' && !Array.isArray(store.totals)) ? store.totals : null;
  return {
    status: store.status || null,
    revenueYuan: t ? _gfNum(t.revenueCny) : null,
    costYuan: t ? _gfNum(t.costCny) : null,
    netYuan: t ? _gfNum(t.netCny) : null,
    cashSettledYuan: t ? _gfNum(t.cashDeltaCny) : null,
    debtYuan: _gfNum(store.debtCny),
    receivableYuan: _gfNum(store.receivableCny)
  };
}
function _gfRegionDetail(rec) {
  if (!rec) return null;
  return {
    active: !!rec.active, synergy: !!rec.synergy,
    savingsGotYuan: _gfNum(rec.savingsGot),
    feesPaidYuan: _gfNum(rec.feesPaid),
    arrearsYuan: _gfNum(rec.arrears)
  };
}
/* 登记着的子公司眼下对应的真实账：读不到返回 available:false。 */
function _gfSubSource(sub) {
  if (sub.kind === 'overseas') {
    var stores = _gfOverseasStores();
    if (!stores) return { available: false, note: '海外门店的账眼下读不到（暂无）。' };
    for (var i = 0; i < stores.length; i++) {
      if (_gfStoreSourceId(stores[i]) === sub.sourceId) {
        var d = _gfOverseasDetail(stores[i]);
        if (d.netYuan == null || d.cashSettledYuan == null) {
          return { available: false, note: '这家海外店的经营账不全（暂无），先不算进合并数。' };
        }
        return { available: true, detail: d, status: stores[i].status || null };
      }
    }
    return { available: false, note: '这家海外店的账眼下读不到（暂无）。' };
  }
  var clusterId = sub.sourceId.slice('region:'.length);
  var rec = _gfRegionRec(clusterId);
  if (!rec) return { available: false, note: '这个区域总部的账眼下读不到（暂无）。' };
  var rd = _gfRegionDetail(rec);
  if (rd.savingsGotYuan == null || rd.feesPaidYuan == null || rd.arrearsYuan == null) {
    return { available: false, note: '这个区域总部的账不全（暂无），先不算进合并数。' };
  }
  return { available: true, detail: rd, status: rec.active ? '正在运作' : '已撤销' };
}

/* ---- 母公司真实账：现金、贷款、当月营收与净利润，读不到标暂无 ---- */
function _gfParent() {
  var st = _gfState();
  var cash = _gfCash();
  var loan = (st && st.money) ? _gfNum(st.money.loan) : null;
  var monthRev = null, monthNet = null, monthYm = null, monthPartial = null;
  try {
    if (typeof finMonthPL === 'function') {
      var day = _gfDay(), ym = null;
      if (typeof finYmOfDay === 'function') ym = finYmOfDay(day);
      else if (typeof SIM !== 'undefined' && SIM && typeof SIM._taxYm === 'function') ym = SIM._taxYm(day).ym;
      if (typeof ym === 'string' && /^\d{4}-\d{2}$/.test(ym)) {
        var pl = finMonthPL(+ym.slice(0, 4), ym);
        if (pl && _gfNum(pl.revC) != null && _gfNum(pl.netC) != null) {
          monthRev = Math.round(pl.revC / 100);
          monthNet = Math.round(pl.netC / 100);
          monthYm = (typeof pl.ym === 'string' && pl.ym) ? pl.ym : ym;
          monthPartial = !!pl.partial;
        }
      }
    }
  } catch (e) {}
  return { cashYuan: cash, loanYuan: loan, monthRevYuan: monthRev,
    monthNetYuan: monthNet, monthYm: monthYm, monthPartial: monthPartial };
}

/* ================= 登记 / 撤销 / 补清欠账 ================= */
function groupfinRegister(sourceId) {
  var cand = null;
  var found = _gfCandidates();
  found.candidates.forEach(function (c) { if (c.sourceId === sourceId) cand = c; });
  if (!cand) {
    return { ok: false, reason: '这门生意眼下暂无，不能登记为子公司。' +
      (found.notes.length ? found.notes.join('') : '先把海外店开起来、或把区域总部设起来再来。') };
  }
  if (cand.registered) return { ok: false, already: true, reason: cand.name + '已经登记为子公司了。' };
  if (cand.blockedArrearsYuan > 0) {
    return { ok: false, reason: cand.name + '上次撤销后还欠着 ' + _gfMoney(cand.blockedArrearsYuan) +
      ' 管理费，先补清了再重新登记。' };
  }
  var cash = _gfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不登记。' };
  if (cash < GROUPFIN_PARAMS.setupFeeYuan) {
    return { ok: false, reason: '登记一家子公司要 ' + _gfMoney(GROUPFIN_PARAMS.setupFeeYuan) +
      ' 登记费，账上现金不够，这回先不登记，什么都没动。' };
  }
  if (!_gfSpend(GROUPFIN_PARAMS.setupFeeYuan, '登记子公司：' + cand.name)) {
    return { ok: false, reason: '登记费没扣成，子公司先不登记。' };
  }
  var s = _gfEnsure();
  if (!s) return { ok: false, reason: '眼下还登记不了。' };
  var day = _gfDay();
  var sub = _gfFindSub(s, sourceId);
  if (sub) { /* 撤销后重新登记：同一本账接着记，累计费用不抹掉 */
    sub.active = true;
    sub.name = cand.name;
    sub.registeredDay = day;
    sub.closedDay = null;
    sub.nextBillDay = day + GROUPFIN_PARAMS.billCycleDays;
    sub.setupFeesPaidYuan += GROUPFIN_PARAMS.setupFeeYuan;
    sub.registerCount += 1;
  } else {
    s.seq += 1;
    sub = { id: 'sub-' + s.seq, sourceId: sourceId, kind: cand.kind, name: cand.name,
      active: true, registeredDay: day, closedDay: null,
      nextBillDay: day + GROUPFIN_PARAMS.billCycleDays,
      setupFeesPaidYuan: GROUPFIN_PARAMS.setupFeeYuan,
      mgmtFeesPaidYuan: 0, arrearsYuan: 0, registerCount: 1 };
    s.subs.push(sub);
  }
  s.lastDay = day;
  _gfLog(s, day, cand.name + '登记为子公司了，登记费 ' + _gfMoney(GROUPFIN_PARAMS.setupFeeYuan) +
    ' 已付清（含头一个月），往后每满 ' + GROUPFIN_PARAMS.billCycleDays + ' 天管理费 ' +
    _gfMoney(GROUPFIN_PARAMS.monthlyFeeYuan) + '。这门生意原来的经营照旧，只是从今往后进集团的合并账。',
    -GROUPFIN_PARAMS.setupFeeYuan);
  _gfBump();
  return { ok: true, sub: sub, setupFeeYuan: GROUPFIN_PARAMS.setupFeeYuan,
    nextBillDay: sub.nextBillDay,
    text: cand.name + '登记为子公司了，登记费 ' + _gfMoney(GROUPFIN_PARAMS.setupFeeYuan) + ' 已付清。' };
}
function groupfinRevoke(idOrSource) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !sub.active) return { ok: false, reason: '眼下没有这家登记着的子公司。' };
  _gfHeal(s);
  sub.active = false;
  sub.closedDay = _gfDay();
  sub.nextBillDay = null;
  s.lastDay = _gfDay();
  _gfLog(s, _gfDay(), sub.name + '撤销登记了，往后不再扣管理费，登记费不退' +
    (sub.arrearsYuan > 0 ? '；还欠着 ' + _gfMoney(sub.arrearsYuan) + ' 管理费，补清了才能重新登记' : '') +
    '。这门生意本身照旧经营，只是不再进集团的合并账。', 0);
  _gfBump();
  return { ok: true, sub: sub, arrearsYuan: sub.arrearsYuan,
    text: sub.name + '撤销登记了，往后不再扣管理费。' };
}
function groupfinPayArrears(idOrSource) {
  var s = _gfPeek();
  var sub = _gfFindSub(s, idOrSource);
  if (!sub || !(sub.arrearsYuan > 0)) return { ok: false, reason: '这家子公司眼下不欠管理费。' };
  var due = Math.round(sub.arrearsYuan);
  var cash = _gfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，先不补付。' };
  if (cash < due) {
    return { ok: false, reason: '补清欠下的管理费要 ' + _gfMoney(due) + '，账上现金不够，这回先不补，什么都没动。' };
  }
  if (!_gfSpend(due, '补付' + sub.name + '欠下的管理费')) {
    return { ok: false, reason: '欠费没补成，先等等。' };
  }
  _gfHeal(s);
  sub.arrearsYuan = 0;
  sub.mgmtFeesPaidYuan += due;
  s.lastDay = _gfDay();
  _gfLog(s, _gfDay(), sub.name + '欠下的管理费 ' + _gfMoney(due) + ' 补清了。', -due);
  _gfBump();
  return { ok: true, sub: sub, paidYuan: due,
    text: sub.name + '欠下的管理费 ' + _gfMoney(due) + ' 补清了。' };
}

/* ================= 日界推进（幂等） =================
 * 每家登记着的子公司每满 30 天扣一次管理费；现金不够记欠账，
 * 欠账往后每天重试整笔补付。撤销了的不再扣，欠账照样重试。 */
function groupfinV257Tick(day) {
  var s = _gfPeek();
  if (!s) return { ok: true, changed: false }; /* 没登记过就零变化 */
  _gfHeal(s);
  var target = _gfNum(day) != null ? Math.floor(day) : _gfDay();
  if (target <= s.lastTickDay) return { ok: true, changed: false };
  var charged = 0, arrearsAdded = 0, arrearsPaid = 0;
  while (s.lastTickDay < target) {
    var d = s.lastTickDay + 1;
    s.subs.forEach(function (sub) {
      if (sub.arrearsYuan > 0) {
        var cash0 = _gfCash();
        if (cash0 != null && cash0 >= sub.arrearsYuan &&
            _gfSpend(sub.arrearsYuan, '补付' + sub.name + '欠下的管理费')) {
          _gfLog(s, d, sub.name + '把欠着的管理费 ' + _gfMoney(sub.arrearsYuan) + ' 补付清了。', -sub.arrearsYuan);
          arrearsPaid += sub.arrearsYuan;
          sub.mgmtFeesPaidYuan += sub.arrearsYuan;
          sub.arrearsYuan = 0;
        }
      }
      if (!sub.active) return;
      var guard = 0;
      while (sub.nextBillDay != null && sub.nextBillDay <= d && guard < 400) {
        guard += 1;
        var billDay = sub.nextBillDay;
        sub.nextBillDay = billDay + GROUPFIN_PARAMS.billCycleDays;
        var cash = _gfCash();
        if (cash == null || cash < GROUPFIN_PARAMS.monthlyFeeYuan ||
            !_gfSpend(GROUPFIN_PARAMS.monthlyFeeYuan, sub.name + '管理费')) {
          sub.arrearsYuan += GROUPFIN_PARAMS.monthlyFeeYuan;
          arrearsAdded += GROUPFIN_PARAMS.monthlyFeeYuan;
          _gfLog(s, billDay, sub.name + '这一期管理费 ' + _gfMoney(GROUPFIN_PARAMS.monthlyFeeYuan) +
            ' 现金不够付，先记成欠账，现金宽裕了马上补付。', 0);
          _gfFeed('子公司管理费没付上', sub.name + '欠管理费 ' + _gfMoney(sub.arrearsYuan) + '，等现金宽裕补付。');
        } else {
          sub.mgmtFeesPaidYuan += GROUPFIN_PARAMS.monthlyFeeYuan;
          charged += GROUPFIN_PARAMS.monthlyFeeYuan;
          _gfLog(s, billDay, sub.name + '这一期管理费 ' + _gfMoney(GROUPFIN_PARAMS.monthlyFeeYuan) + ' 已付。',
            -GROUPFIN_PARAMS.monthlyFeeYuan);
        }
      }
    });
    s.lastTickDay = d;
  }
  s.lastDay = Math.max(s.lastDay, target);
  var changed = !!(charged || arrearsAdded || arrearsPaid);
  if (changed) _gfBump();
  return { ok: true, changed: changed, chargedYuan: charged,
    arrearsAddedYuan: arrearsAdded, arrearsPaidYuan: arrearsPaid };
}

/* ================= 合并账（只读现算，不落键、不动现金） =================
 * 每家登记着的子公司算三笔账，逐分对平：
 *   累计贡献 = 已进出母公司现金的数 + 尚未结清的内部往来
 * 海外店：贡献是累计净额减登记与管理费；已进出的是净额里已经
 *   进了母公司现金的那截（cashDelta）减已付的登记与管理费；
 *   没结清的是净额与已进现金之差（母公司替它垫的、或欠它的）
 *   再减管理费欠账。
 * 区域总部：贡献是协同省下的钱减运营费（已付加欠账）再减登记
 *   与管理费；已进出的是省下的钱减已付运营费再减已付登记与
 *   管理费；没结清的是运营费欠账与管理费欠账（还没付出去）。
 * 抵消逐笔列示：已进出母公司现金的每一截，合并时抵消掉，
 * 不与母公司现金再加一遍。 */
function _gfSubConsolidation(sub) {
  var src = _gfSubSource(sub);
  var feesPaid = sub.setupFeesPaidYuan + sub.mgmtFeesPaidYuan;
  var base = { id: sub.id, sourceId: sub.sourceId, kind: sub.kind, name: sub.name,
    active: sub.active, registeredDay: sub.registeredDay, closedDay: sub.closedDay,
    nextBillDay: sub.nextBillDay, setupFeesPaidYuan: sub.setupFeesPaidYuan,
    mgmtFeesPaidYuan: sub.mgmtFeesPaidYuan, arrearsYuan: sub.arrearsYuan,
    registerCount: sub.registerCount,
    sourceAvailable: src.available, sourceNote: src.available ? '' : src.note,
    detail: src.available ? src.detail : null,
    lines: [], eliminations: [],
    standaloneYuan: null, settledYuan: null, unsettledYuan: null };
  if (!src.available) return base;
  var d = src.detail;
  if (sub.kind === 'overseas') {
    if (d.revenueYuan != null) {
      base.lines.push({ label: '累计营收', amountYuan: Math.round(d.revenueYuan), source: '这家海外店自己的经营账' });
    }
    if (d.costYuan != null) {
      base.lines.push({ label: '累计成本', amountYuan: -Math.round(d.costYuan), source: '这家海外店自己的经营账' });
    }
    base.lines.push({ label: '累计净额', amountYuan: Math.round(d.netYuan),
      source: '这家海外店自己的经营账，折人民币' });
    var unsettledOv = Math.round(d.netYuan) - Math.round(d.cashSettledYuan);
    base.standaloneYuan = Math.round(d.netYuan) - feesPaid - sub.arrearsYuan;
    base.settledYuan = Math.round(d.cashSettledYuan) - feesPaid;
    base.unsettledYuan = unsettledOv - sub.arrearsYuan;
    base.eliminations.push({ label: sub.name + '净额已进母公司现金的那截，合并时不再加一遍',
      amountYuan: -Math.round(d.cashSettledYuan),
      basis: '海外店每天结算，净额折人民币已经真进真出母公司现金（累计 ' +
        _gfMoney(Math.round(d.cashSettledYuan)) + '），合并现金里已经含着它。' });
    base.unsettledNote = '尚未结清 ' + _gfMoney(base.unsettledYuan) + '：净额里还没进母公司现金的 ' +
      _gfMoney(unsettledOv) +
      (d.debtYuan != null && d.debtYuan > 0 ? '（含母公司替它垫付、它还欠着的 ' + _gfMoney(Math.round(d.debtYuan)) + '）' : '') +
      (d.receivableYuan != null && d.receivableYuan > 0 ? '（含母公司还欠它的 ' + _gfMoney(Math.round(d.receivableYuan)) + '）' : '') +
      (sub.arrearsYuan > 0 ? '，再减欠着的管理费 ' + _gfMoney(sub.arrearsYuan) : '') +
      '。这是集团内部的往来，合并现金里不另算。';
  } else {
    base.lines.push({ label: '协同累计省下的钱', amountYuan: Math.round(d.savingsGotYuan),
      source: '这个区域总部自己的账，省下的钱已进母公司现金' });
    base.lines.push({ label: '区域总部运营费（已付）', amountYuan: -Math.round(d.feesPaidYuan),
      source: '这个区域总部自己的账，已从母公司现金付出' });
    if (d.arrearsYuan > 0) {
      base.lines.push({ label: '区域总部运营费欠账', amountYuan: -Math.round(d.arrearsYuan),
        source: '这个区域总部自己的账，还没付出去' });
    }
    base.standaloneYuan = Math.round(d.savingsGotYuan) - Math.round(d.feesPaidYuan) -
      Math.round(d.arrearsYuan) - feesPaid - sub.arrearsYuan;
    base.settledYuan = Math.round(d.savingsGotYuan) - Math.round(d.feesPaidYuan) - feesPaid;
    base.unsettledYuan = -Math.round(d.arrearsYuan) - sub.arrearsYuan;
    base.eliminations.push({ label: sub.name + '协同省下的钱与运营费已进出母公司现金，合并时不再算一遍',
      amountYuan: -(Math.round(d.savingsGotYuan) - Math.round(d.feesPaidYuan)),
      basis: '协同省下的 ' + _gfMoney(Math.round(d.savingsGotYuan)) + ' 已经进账，运营费已付 ' +
        _gfMoney(Math.round(d.feesPaidYuan)) + ' 已经出账，合并现金里都已经含着。' });
    base.unsettledNote = '尚未结清 ' + _gfMoney(base.unsettledYuan) + '：' +
      (d.arrearsYuan > 0 ? '区域运营费欠账 ' + _gfMoney(Math.round(d.arrearsYuan)) : '区域运营费没欠账') +
      (sub.arrearsYuan > 0 ? '，管理费欠账 ' + _gfMoney(sub.arrearsYuan) : '，管理费没欠账') +
      '，都还没付出去，合并现金里不另算。';
  }
  base.lines.push({ label: '登记费与管理费（已付）', amountYuan: -feesPaid,
    source: '登记这家子公司时与往后每期从母公司现金付出的' });
  if (sub.arrearsYuan > 0) {
    base.lines.push({ label: '管理费欠账', amountYuan: -sub.arrearsYuan,
      source: '这家子公司的登记账，还没付出去' });
  }
  base.eliminations.push({ label: sub.name + '登记费与管理费已从母公司现金付出，子公司账上同一笔不再扣一遍',
    amountYuan: feesPaid,
    basis: '登记费与已付管理费共 ' + _gfMoney(feesPaid) +
      ' 已经从母公司现金出去，合并时把子公司账上这一扣抵消掉，只扣一次。' });
  return base;
}
function groupfinOverview() {
  var s = _gfPeek();
  var found = _gfCandidates();
  var parent = _gfParent();
  var subs = s ? s.subs.map(_gfSubConsolidation) : [];
  var activeSubs = subs.filter(function (x) { return x.active; });
  var counted = activeSubs.filter(function (x) { return x.sourceAvailable; });
  var complete = counted.length === activeSubs.length && parent.cashYuan != null;
  var standaloneTotal = counted.reduce(function (sum, x) { return sum + x.standaloneYuan; }, 0);
  var settledTotal = counted.reduce(function (sum, x) { return sum + x.settledYuan; }, 0);
  var unsettledTotal = counted.reduce(function (sum, x) { return sum + x.unsettledYuan; }, 0);
  var eliminations = [];
  counted.forEach(function (x) { eliminations = eliminations.concat(x.eliminations); });
  var eliminationTotal = eliminations.reduce(function (sum, e) { return sum + e.amountYuan; }, 0);
  var arrearsTotal = subs.reduce(function (sum, x) { return sum + x.arrearsYuan; }, 0);
  return {
    started: !!s,
    setupFeeYuan: GROUPFIN_PARAMS.setupFeeYuan,
    monthlyFeeYuan: GROUPFIN_PARAMS.monthlyFeeYuan,
    billCycleDays: GROUPFIN_PARAMS.billCycleDays,
    candidates: found.candidates,
    candidateNotes: found.notes,
    subs: subs,
    activeSubCount: activeSubs.length,
    arrearsTotalYuan: arrearsTotal,
    parent: parent,
    consolidated: {
      complete: complete,
      countedSubCount: counted.length,
      /* 合并现金就是母公司现金这一口袋钱；子公司已进出的数
       * 逐笔抵消，不再加一遍。对平：母公司现金 + 已进出数 +
       * 抵消数 = 合并现金。 */
      cashYuan: parent.cashYuan,
      loanYuan: parent.loanYuan,
      monthRevYuan: parent.monthRevYuan,
      monthNetYuan: parent.monthNetYuan,
      monthYm: parent.monthYm,
      monthPartial: parent.monthPartial,
      monthNote: parent.monthNetYuan == null
        ? '母公司本月账目暂无，合并的本月营收与净利润先标暂无，不拿子公司的累计数顶替。'
        : '子公司的钱发生时已经流进母公司的月账，本月合并净利润就是母公司当月净利润，再加一遍就是双计。' +
          '区域协同按月拆不开，子公司本月单列数暂无。',
      standaloneTotalYuan: counted.length ? standaloneTotal : (activeSubs.length ? null : 0),
      settledTotalYuan: counted.length ? settledTotal : (activeSubs.length ? null : 0),
      unsettledTotalYuan: counted.length ? unsettledTotal : (activeSubs.length ? null : 0),
      contributionBalanced: counted.length
        ? (standaloneTotal === settledTotal + unsettledTotal) : null,
      eliminations: eliminations,
      eliminationTotalYuan: counted.length ? eliminationTotal : (activeSubs.length ? null : 0),
      cashReconciliation: parent.cashYuan == null ? null : {
        parentCashYuan: parent.cashYuan,
        settledYuan: counted.length ? settledTotal : (activeSubs.length ? null : 0),
        eliminationYuan: counted.length ? eliminationTotal : (activeSubs.length ? null : 0),
        consolidatedCashYuan: parent.cashYuan,
        balanced: counted.length
          ? (parent.cashYuan + settledTotal + eliminationTotal === parent.cashYuan)
          : (activeSubs.length ? null : true)
      }
    },
    log: s ? s.log.slice() : []
  };
}

/* ================= 界面 ================= */
function groupfinHTML() {
  var ov = groupfinOverview();
  var con = ov.consolidated;
  var h = '<div class="groupfin-card">';
  h += '<h3>集团账目与子公司</h3>';
  h += '<p>已经在做的海外店、区域总部，可以登记成子公司，把账并到集团一本账上看。' +
    '不登记就什么都不动；登记费 ' + _gfMoney(ov.setupFeeYuan) + '（含头一个月），往后每满 ' +
    ov.billCycleDays + ' 天管理费 ' + _gfMoney(ov.monthlyFeeYuan) +
    '。登记只是并账，这门生意原来的经营照旧。</p>';

  h += '<h4>可以登记的生意</h4>';
  if (!ov.candidates.length) {
    ov.candidateNotes.forEach(function (note) { h += '<p>' + _gfEsc(note) + '</p>'; });
    if (!ov.candidateNotes.length) h += '<p>眼下暂无可以登记的生意。</p>';
  } else {
    h += '<ul>';
    ov.candidates.forEach(function (c) {
      h += '<li>' + _gfEsc(c.name) + '，来自' + _gfEsc(c.sourceLabel) + '。';
      if (c.registered) h += '已经登记为子公司了。';
      else if (c.reason) h += _gfEsc(c.reason);
      else {
        h += '<button onclick="GAME.mut.groupfin.register(\'' + _gfJsId(c.sourceId) +
          '\')">登记为子公司（登记费 ' + _gfMoney(ov.setupFeeYuan) + '）</button>';
      }
      h += '</li>';
    });
    h += '</ul>';
    ov.candidateNotes.forEach(function (note) { h += '<p>' + _gfEsc(note) + '</p>'; });
  }

  h += '<h4>子公司名单</h4>';
  if (!ov.subs.length) {
    h += '<p>还没有登记过子公司。登记了的生意会列在这里，每家的账也并进下面的合并账。</p>';
  } else {
    h += '<ul>';
    ov.subs.forEach(function (sub) {
      h += '<li>' + _gfEsc(sub.name) + '，第 ' + sub.registeredDay + ' 天登记，' +
        (sub.active ? '登记着，下一次管理费在第 ' + sub.nextBillDay + ' 天' : '已撤销登记') +
        '。登记费与已付管理费共 ' + _gfMoney(sub.setupFeesPaidYuan + sub.mgmtFeesPaidYuan) +
        (sub.arrearsYuan > 0 ? '，还欠着管理费 ' + _gfMoney(sub.arrearsYuan) : '') + '。';
      if (!sub.sourceAvailable) h += _gfEsc(sub.sourceNote);
      if (sub.active) {
        h += ' <button onclick="GAME.mut.groupfin.revoke(\'' + _gfJsId(sub.id) + '\')">撤销登记</button>';
      }
      if (sub.arrearsYuan > 0) {
        h += ' <button onclick="GAME.mut.groupfin.payArrears(\'' + _gfJsId(sub.id) +
          '\')">补清欠下的管理费 ' + _gfMoney(sub.arrearsYuan) + '</button>';
      }
      h += '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>合并报表</h4>';
  h += '<table><tr><th>账目</th><th>金额</th><th>这笔数从哪来</th></tr>';
  h += '<tr><td>母公司现金</td><td>' + _gfMoney(ov.parent.cashYuan) + '</td><td>公司总账</td></tr>';
  h += '<tr><td>母公司贷款</td><td>' + _gfMoney(ov.parent.loanYuan) + '</td><td>公司总账</td></tr>';
  h += '<tr><td>母公司本月营收' + (ov.parent.monthYm ? '（' + _gfEsc(ov.parent.monthYm) + '）' : '') +
    '</td><td>' + _gfMoney(ov.parent.monthRevYuan) + '</td><td>' +
    (ov.parent.monthRevYuan == null ? '本月账目暂无' : '母公司当月账目') + '</td></tr>';
  h += '<tr><td>母公司本月净利润</td><td>' + _gfMoney(ov.parent.monthNetYuan) + '</td><td>' +
    (ov.parent.monthNetYuan == null ? '本月账目暂无' : '母公司当月账目') + '</td></tr>';
  ov.subs.filter(function (x) { return x.active; }).forEach(function (sub) {
    if (!sub.sourceAvailable) {
      h += '<tr><td>' + _gfEsc(sub.name) + '</td><td>暂无</td><td>' + _gfEsc(sub.sourceNote) + '</td></tr>';
      return;
    }
    sub.lines.forEach(function (line) {
      h += '<tr><td>' + _gfEsc(sub.name) + ' · ' + _gfEsc(line.label) + '</td><td>' +
        _gfMoney(line.amountYuan) + '</td><td>' + _gfEsc(line.source) + '</td></tr>';
    });
    h += '<tr><td>' + _gfEsc(sub.name) + ' · 累计贡献</td><td>' + _gfMoney(sub.standaloneYuan) +
      '</td><td>上面几笔相加</td></tr>';
  });
  h += '<tr><td>合并现金</td><td>' + _gfMoney(con.cashYuan) +
    '</td><td>就是母公司现金这一口袋钱，子公司进出的钱已经含在里面</td></tr>';
  h += '<tr><td>合并本月净利润</td><td>' + _gfMoney(con.monthNetYuan) + '</td><td>' +
    (con.monthNetYuan == null ? '本月账目暂无' : '母公司当月净利润，子公司的钱已流进月账') + '</td></tr>';
  h += '</table>';
  h += '<p>' + _gfEsc(con.monthNote) + '</p>';
  if (!con.complete && ov.activeSubCount > 0) {
    h += '<p>有登记着的子公司账目暂无，下面的合并数还不全，读得到账了会自动补上。</p>';
  }
  if (con.standaloneTotalYuan != null) {
    h += '<p>登记着的子公司累计贡献共 ' + _gfMoney(con.standaloneTotalYuan) + '，其中已经进出母公司现金的 ' +
      _gfMoney(con.settledTotalYuan) + '，尚未结清的内部往来 ' + _gfMoney(con.unsettledTotalYuan) +
      '，两笔相加正好是累计贡献，账是对平的。</p>';
  }

  h += '<h4>内部往来抵消</h4>';
  if (!con.eliminations.length) {
    h += '<p>眼下没有要抵消的内部往来。登记了子公司之后，海外净额、区域协同省下的钱、登记与管理费，' +
      '这些已经进出母公司现金的钱会逐笔列在这里，合并时不算两遍。</p>';
  } else {
    h += '<ul>';
    con.eliminations.forEach(function (e) {
      h += '<li>' + _gfEsc(e.label) + '：抵消 ' + _gfMoney(e.amountYuan) + '。' + _gfEsc(e.basis) + '</li>';
    });
    h += '</ul>';
    if (con.cashReconciliation && con.cashReconciliation.settledYuan != null) {
      var rec = con.cashReconciliation;
      h += '<p>对平账：母公司现金 ' + _gfMoney(rec.parentCashYuan) + '，加上子公司已进出母公司现金的 ' +
        _gfMoney(rec.settledYuan) + '，再加上抵消 ' + _gfMoney(rec.eliminationYuan) +
        '，正好等于合并现金 ' + _gfMoney(rec.consolidatedCashYuan) + '，同一笔钱没有算两遍。</p>';
    }
    ov.subs.filter(function (x) { return x.active && x.sourceAvailable; }).forEach(function (sub) {
      if (sub.unsettledNote) h += '<p>' + _gfEsc(sub.name) + '：' + _gfEsc(sub.unsettledNote) + '</p>';
    });
  }

  h += '<h4>往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。登记、管理费、欠账补付的每一笔都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (entry) {
      h += '<li>第 ' + _gfEsc(entry.day) + ' 天：' + _gfEsc(entry.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.groupfinOverview) GAME.sel.groupfinOverview = groupfinOverview;
    if (GAME.mut && !GAME.mut.groupfin) {
      GAME.mut.groupfin = { register: groupfinRegister, revoke: groupfinRevoke,
        payArrears: groupfinPayArrears, tick: groupfinV257Tick };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/groupfin.js，store.js 之后即可
 *    （全守卫；海外与区域只读窥视 GAME.state.overseas /
 *    GAME.state.region，不调用对方落键入口，加载顺序不限）。
 *    全局名：GROUPFIN_PARAMS / GROUPFIN_MARKET_NAMES /
 *    GROUPFIN_CLUSTER_NAMES / groupfinRegister / groupfinRevoke /
 *    groupfinPayArrears / groupfinV257Tick / groupfinRestore /
 *    groupfinOverview / groupfinHTML。
 * 2) 日界 tick：在日界推进处调 groupfinV257Tick(day)（幂等；
 *    没登记过时零变化）。每家子公司每满 30 天管理费 ¥12,000
 *    真扣，现金不够记欠账、往后每天重试整笔补付。
 * 3) save.js：白名单加 groupfin 一键，恢复段调 groupfinRestore()
 *    （没这个键不落键；只自愈自己的登记账，不碰海外与区域的
 *    账，防串档重放）。format 不用升。
 * 4) 界面挂载：财务或总览拼 groupfinHTML()；按钮 onclick 直调
 *    GAME.mut.groupfin.*（register / revoke / payArrears），宿主
 *    在调用后重渲染本卡片，失败时把返回的 reason 显示给老板。
 *    只读入口 groupfinOverview() / GAME.sel.groupfinOverview()，
 *    合并数与抵消明细都在 overview.consolidated 里。
 * 5) 母公司本月营收与净利润守卫式读 finMonthPL（年月经
 *    finYmOfDay 或 SIM._taxYm 取），读不到标暂无；现金与贷款
 *    读 GAME.state.money。合并只读现算不动现金，只有登记费、
 *    管理费与欠账补付真扣。 */
