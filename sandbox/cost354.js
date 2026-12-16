/* ================= 门店成本结构卡 · v3.54 C组（sandbox/cost354.js） =================
 * 老板翻到一家店，想知道这个月赚的钱花在哪：本卡把这家店
 * 本月的账摆成四截——营业收入，减变动成本（食材、水电燃
 * 气这类跟着生意量走的），减固定及半固定成本（租金、人
 * 工这类开着门就要花的），减期间及其他费用（退款、税费
 * 这类），剩下就是这家店本月的经营利润。公司一层同月同
 * 口径摆在卡下半截，两层能对着看。
 *
 * 只读现账，绝不另扣钱、绝不落键：
 *   - 单店数只认总账流水里挂着这家店号的科目：营收认
 *     rev_store + rev_dlv，变动认 food + util，固定半固定
 *     认 rent + labor，期间认 refund + tax。同一科目只进
 *     一截，四个截相加减逐分成立。押金、买铺卖铺、装修设
 *     备、借款利息这类流水（misc / capex / loan_in /
 *     loan_out / interest / opening）不是这家店本月的经营
 *     成本，不进经营利润，只在卡尾报一句有几笔、多少钱，
 *     免得把押金退回当成利润。
 *   - 公司数只认当月损益那一本账（finMonthPL 守卫读）：
 *     食材 + 水电燃气 + 其他运营（配送等）归变动，租金物
 *     业 + 人力归固定半固定，税费归期间，算出的经营利润
 *     与那本账的净利润逐分对上；对不上或那本账只有汇总
 *     没拆分，就明说暂缺，不编拆分。
 *   - 水电燃气账单（账单卡那份，window.__utility354Bill
 *     守卫读）只作对照摆在卡上：本卡的水电只认总账 util
 *     科目一处，账单合计不另加一遍。账单缴付若已进 util
 *     科目，这里自然认到；还没进账的账单只提醒待缴，不
 *     提前算进利润，免得同一度电算两遍。
 *   - 现账还没单列的：包装、支付手续费、设备折旧、网络
 *     费，卡上逐项明说暂缺、没算进来，不按比例估。哪天
 *     这些有了自己的科目，进对应那一截即可，公式不变。
 *   - 总账流水只留最近一段（滚动上限），月初的流水若已
 *     被滚掉，本月单店数会少一截——卡上报流水覆盖到哪一
 *     天，读数的人心里有数；公司层认拼月账，不受此限。
 * 只看不落键、开局零变化、不改存档。文案只写游戏世界里
 * 的事，日期一律年月日，金额整笔摆明，按钮不小于 44px，
 * 赚亏带字带形不只靠颜色。
 *
 * 集成（集成组）接线点：
 *   - 拼版清单加本文件一块（排在 hq.js 之后最好，公司层
 *     要读 finMonthPL / finYmOfDay；不在场也守卫降级，单
 *     店层照常摆），并同步 twin 仓库 sandbox/ 镜像再拼版。
 *   - 界面：单店详情或财务管理中心挂 cost354Mount(el, 店
 *     id) 一行（自带门店切换按钮）；或摆 cost354CardHTML
 *     (店id) 后 cost354Bind(box, 重画函数) 绑切换。只摆
 *     数据给别处用调 cost354View(店id)，单店调
 *     cost354StoreView(店id)，公司调 cost354CompanyView()。
 *   - 不需要日界调用、不需要读档恢复：全是现读现算。
 *   - 与水电账单的衔接只认一条：账单缴付进总账 util 科
 *     目（挂门店号）后本卡自动认到；在那之前账单合计只
 *     对照不计入。若集成决定账单未缴也按权责计提，须先
 *     停掉日结里已含的那份水电再计提，不要两处都算。
 * 函数名查重：cost354 / _cost354 前缀在 sandbox 内无重名
 * （2026-12-16 grep 核过，node_modules 除外）。 */
var _cost354Sel = null; /* 卡上点选的门店 id，只存页面变量，不落存档 */
var _cost354AcctBucket = {
  rev_store: 'rev', rev_dlv: 'rev',
  food: 'variable', util: 'variable',
  rent: 'fixed', labor: 'fixed',
  refund: 'period', tax: 'period',
};
var _cost354AcctLabel = {
  rev_store: '门店营收', rev_dlv: '外卖营收', food: '食材', util: '水电燃气',
  rent: '租金', labor: '人工', refund: '顾客退款', tax: '税费',
};
var _cost354Missing = ['包装', '支付手续费', '设备折旧', '网络费'];

function _cost354Num(v) {
  var n = +v;
  return isFinite(n) ? n : null;
}
function _cost354Esc(t) {
  return String(t == null ? '' : t).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _cost354MoneyC(c) {
  if (c == null || !isFinite(+c)) return '暂缺';
  var yuan = Math.round(+c) / 100;
  var sign = yuan < 0 ? '-¥' : '¥';
  return sign + Math.abs(yuan).toLocaleString('zh-CN',
    { minimumFractionDigits: Number.isInteger(yuan) ? 0 : 2, maximumFractionDigits: 2 });
}
function _cost354Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 1; }
  catch (e) { return 1; }
}
function _cost354Date(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _cost354YmOfDay(day) {
  try { if (typeof finYmOfDay === 'function') return finYmOfDay(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '-' + String(dt.getMonth() + 1).padStart(2, '0');
}
function _cost354YmTxt(ym) {
  var p = String(ym || '').split('-');
  return (p.length === 2) ? (+p[0]) + '年' + (+p[1]) + '月' : '本月';
}
function _cost354Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores)
      ? GAME.state.stores.list : null;
    if (Array.isArray(list) && list.length) {
      return list.filter(function (s) { return s && s.id != null && s.id !== ''; });
    }
  } catch (e) {}
  try {
    return (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX))
      ? BIZ.storesX.filter(function (s) { return s && s.id != null && s.id !== ''; }) : [];
  } catch (e) { return []; }
}
function _cost354Store(storeId) {
  var list = _cost354Stores();
  if (!list.length) return null;
  var want = (storeId != null && storeId !== '') ? storeId : _cost354Sel;
  var found = null;
  list.forEach(function (s) { if (String(s.id) === String(want)) found = s; });
  return found || list[0];
}
function _cost354Journal() {
  try {
    var j = (typeof GAME !== 'undefined' && GAME.state && GAME.state.money)
      ? GAME.state.money.journal : null;
    return Array.isArray(j) ? j : null;
  } catch (e) { return null; }
}
/* 一截的摆法：合计（分，正数是花出去的）+ 逐科目行 + 占营收比。
 * 没流水认到的科目摆「暂缺」不摆零——零和没记上是两回事。 */
function _cost354Bucket(key, label, acctC, revC) {
  var rows = [];
  var totalC = 0, any = false;
  Object.keys(_cost354AcctBucket).forEach(function (acct) {
    if (_cost354AcctBucket[acct] !== key) return;
    var has = Object.prototype.hasOwnProperty.call(acctC, acct);
    var amtC = has ? -acctC[acct] : null; /* 流水出账为负，卡上花出去摆正数 */
    if (has) { any = true; totalC += amtC; }
    rows.push({ acct: acct, label: _cost354AcctLabel[acct], amtC: amtC,
      pct: (has && revC > 0) ? +(amtC / revC * 100).toFixed(1) : null });
  });
  return { key: key, label: label, rows: rows, totalC: any ? totalC : null,
    pct: (any && revC > 0) ? +(totalC / revC * 100).toFixed(1) : null };
}
/* 水电账单只作对照：读得到报合计与缴付样子，读不到明说暂缺。
 * 合计绝不加进上面的水电科目，防同一度电算两遍。 */
function _cost354BillMemo(store) {
  var bill = null;
  try {
    var fn = (typeof window !== 'undefined' && window) ? window.__utility354Bill : null;
    if (typeof fn === 'function') {
      var got = fn(store);
      if (got && typeof got === 'object') bill = got;
    }
  } catch (e) {}
  if (!bill) return { has: false, totalC: null, statusTxt: '水电燃气账单暂缺，本卡水电只认总账那一笔。' };
  var total = _cost354Num(bill.total != null ? bill.total : bill.totalAmount);
  if (total == null && bill.items && typeof bill.items === 'object') {
    var sum = 0, any = false;
    var items = Array.isArray(bill.items) ? bill.items
      : Object.keys(bill.items).map(function (k) { return bill.items[k]; });
    items.forEach(function (it) {
      var a = it ? _cost354Num(it.amount != null ? it.amount : it.cost) : null;
      if (a != null) { sum += a; any = true; }
    });
    if (any) total = sum;
  }
  var st = String(bill.status == null ? '' : bill.status);
  var statusTxt = (st === 'paid' || st === '已缴清') ? '账单已缴清'
    : (st === 'overdue' || st === '已逾期') ? '账单已逾期，还没缴'
    : (st === 'partial' || st === '部分缴付') ? '账单只缴了一部分'
    : '账单待缴付';
  return { has: true, totalC: total == null ? null : Math.round(total * 100),
    statusTxt: statusTxt + '；账单合计只作对照，不另加一遍，缴付进了总账才算进本月成本。' };
}

/* 单店本月成本结构：读总账流水里挂这家店号的科目现算。
 * opts.ym 可指定月份（'2026-12'），缺省认今天所在月。 */
function cost354StoreView(storeId, opts) {
  opts = opts || {};
  var store = _cost354Store(storeId);
  var ym = (typeof opts.ym === 'string' && /^\d{4}-\d{2}$/.test(opts.ym))
    ? opts.ym : _cost354YmOfDay(_cost354Day());
  var base = { ym: ym, ymTxt: _cost354YmTxt(ym), dateTxt: _cost354Date(_cost354Day()),
    store: store ? { id: store.id, name: String(store.name || '这家店'),
      place: [store.city, store.zone].filter(Boolean).join(' · ') } : null,
    missing: _cost354Missing.slice() };
  if (!store) {
    base.known = false;
    base.note = '还没找到门店，这张卡先空着。';
    return base;
  }
  var journal = _cost354Journal();
  if (!journal) {
    base.known = false;
    base.note = '总账流水暂缺，这家店本月的钱花在哪还摆不出来，不编数。';
    base.bill = _cost354BillMemo(store);
    return base;
  }
  var acctC = {}, entries = 0, excludedN = 0, excludedC = 0, firstDay = null;
  journal.forEach(function (e) {
    if (!e || !e.bizRef || String(e.bizRef.id) !== String(store.id)) return;
    if (typeof e.day !== 'number' || _cost354YmOfDay(e.day) !== ym) return;
    var amtC = isFinite(+e.amountC) ? Math.max(-10000000000, Math.min(10000000000, Math.round(+e.amountC))) : 0;
    if (Object.prototype.hasOwnProperty.call(_cost354AcctBucket, e.acct)) {
      acctC[e.acct] = (acctC[e.acct] || 0) + amtC;
      entries++;
      if (firstDay == null || e.day < firstDay) firstDay = e.day;
    } else {
      excludedN++; excludedC += amtC;
    }
  });
  var revC = (acctC.rev_store || 0) + (acctC.rev_dlv || 0);
  var hasRev = Object.prototype.hasOwnProperty.call(acctC, 'rev_store') ||
    Object.prototype.hasOwnProperty.call(acctC, 'rev_dlv');
  var variable = _cost354Bucket('variable', '变动成本', acctC, revC);
  var fixed = _cost354Bucket('fixed', '固定及半固定成本', acctC, revC);
  var period = _cost354Bucket('period', '期间及其他费用', acctC, revC);
  var known = entries > 0;
  var profitC = known
    ? revC - (variable.totalC || 0) - (fixed.totalC || 0) - (period.totalC || 0) : null;
  base.known = known;
  base.entries = entries;
  base.revC = hasRev ? revC : null;
  base.variable = variable; base.fixed = fixed; base.period = period;
  base.profitC = profitC;
  base.profitPct = (known && revC > 0) ? +(profitC / revC * 100).toFixed(1) : null;
  base.excluded = { n: excludedN, amtC: excludedC };
  base.coverTxt = firstDay == null ? null
    : '本月认到的流水从' + _cost354Date(firstDay) + '起，共 ' + entries + ' 笔。';
  base.bill = _cost354BillMemo(store);
  base.note = known
    ? '经营利润 = 营业收入 − 变动成本 − 固定及半固定成本 − 期间及其他费用，逐分对得上。'
    : '这家店' + base.ymTxt + '还没认到挂店号的流水，成本结构暂缺，不编数。';
  return base;
}

/* 公司本月同口径：只认当月损益那一本账的拆分，算出的经营
 * 利润必须与它的净利润逐分对上，对不上就明说暂缺。 */
function cost354CompanyView(opts) {
  opts = opts || {};
  var ym = (typeof opts.ym === 'string' && /^\d{4}-\d{2}$/.test(opts.ym))
    ? opts.ym : _cost354YmOfDay(_cost354Day());
  var base = { ym: ym, ymTxt: _cost354YmTxt(ym), missing: _cost354Missing.slice() };
  var pl = null;
  try {
    if (typeof finMonthPL === 'function') pl = finMonthPL(+ym.slice(0, 4), ym);
  } catch (e) {}
  if (!pl || pl.partial || !Array.isArray(pl.rows)) {
    base.known = false;
    base.note = pl && pl.partial
      ? '公司' + base.ymTxt + '只有营收与净利润汇总，成本还没拆开，暂缺不编。'
      : '公司' + base.ymTxt + '的损益账暂缺，成本结构摆不出来，不编数。';
    if (pl && pl.revC != null) { base.revC = pl.revC; base.profitC = pl.netC; }
    return base;
  }
  var byKey = {};
  pl.rows.forEach(function (r) { byKey[r.key] = r.amtC || 0; });
  var mk = function (key, label, keys) {
    var rows = keys.map(function (k) {
      var row = null;
      pl.rows.forEach(function (r) { if (r.key === k) row = r; });
      return { acct: k, label: row ? row.label : k, amtC: byKey[k] || 0,
        pct: pl.revC > 0 ? +((byKey[k] || 0) / pl.revC * 100).toFixed(1) : null };
    });
    var totalC = rows.reduce(function (s, r) { return s + r.amtC; }, 0);
    return { key: key, label: label, rows: rows, totalC: totalC,
      pct: pl.revC > 0 ? +(totalC / pl.revC * 100).toFixed(1) : null };
  };
  var variable = mk('variable', '变动成本', ['food', 'util', 'other']);
  var fixed = mk('fixed', '固定及半固定成本', ['rent', 'labor']);
  var period = mk('period', '期间及其他费用', ['tax']);
  var profitC = pl.revC - variable.totalC - fixed.totalC - period.totalC;
  if (profitC !== pl.netC) {
    base.known = false;
    base.note = '公司' + base.ymTxt + '的账对不上，成本结构先不摆，等财务对完账再看。';
    return base;
  }
  base.known = true;
  base.revC = pl.revC;
  base.variable = variable; base.fixed = fixed; base.period = period;
  base.profitC = profitC;
  base.profitPct = pl.revC > 0 ? +(profitC / pl.revC * 100).toFixed(1) : null;
  base.note = '公司这一层与当月净利润逐分对得上。';
  return base;
}

function cost354View(storeId, opts) {
  return { dateTxt: _cost354Date(_cost354Day()),
    stores: _cost354Stores().map(function (s) {
      return { id: s.id, name: String(s.name || '门店') };
    }),
    store: cost354StoreView(storeId, opts),
    company: cost354CompanyView(opts) };
}

function _cost354BucketHTML(b) {
  var head = '<div style="display:flex;justify-content:space-between;gap:12px;margin-top:10px">'
    + '<b>' + _cost354Esc(b.label) + '</b><span>'
    + (b.totalC == null ? '暂缺' : _cost354MoneyC(b.totalC)
      + (b.pct == null ? '' : ' · 占营收 ' + b.pct + '%')) + '</span></div>';
  var rows = b.rows.map(function (r) {
    return '<div style="display:flex;justify-content:space-between;gap:12px;padding:2px 0 2px 14px">'
      + '<span>' + _cost354Esc(r.label) + '</span><span>'
      + (r.amtC == null ? '暂缺' : _cost354MoneyC(r.amtC)
        + (r.pct == null ? '' : ' · ' + r.pct + '%')) + '</span></div>';
  }).join('');
  return head + rows;
}
function _cost354SectionHTML(title, v) {
  var h = '<div style="margin-top:12px"><b>' + _cost354Esc(title) + '</b>';
  if (!v.known) {
    return h + '<div style="margin-top:6px">' + _cost354Esc(v.note) + '</div></div>';
  }
  h += '<div style="display:flex;justify-content:space-between;gap:12px;margin-top:8px">'
    + '<b>营业收入</b><span>' + (v.revC == null ? '暂缺' : _cost354MoneyC(v.revC)) + '</span></div>';
  h += _cost354BucketHTML(v.variable) + _cost354BucketHTML(v.fixed) + _cost354BucketHTML(v.period);
  var gain = v.profitC >= 0;
  h += '<div style="display:flex;justify-content:space-between;gap:12px;margin-top:10px;'
    + 'border-top:1px solid currentColor;padding-top:8px"><b>经营利润</b><span>'
    + (gain ? '▲ 赚 ' : '▼ 亏 ') + _cost354MoneyC(Math.abs(v.profitC))
    + (v.profitPct == null ? '' : ' · 利润率 ' + v.profitPct + '%') + '</span></div>';
  h += '<div style="margin-top:6px">' + _cost354Esc(v.note) + '</div></div>';
  return h;
}
function cost354CardHTML(storeId) {
  var v = cost354View(storeId);
  var selId = v.store.store ? String(v.store.store.id) : '';
  var chips = v.stores.map(function (s) {
    var on = String(s.id) === selId;
    return '<button class="actBtn" data-cost354-store="' + _cost354Esc(s.id) + '" '
      + 'style="min-height:44px;margin:0 6px 6px 0' + (on ? ';font-weight:700' : '') + '">'
      + (on ? '● ' : '○ ') + _cost354Esc(s.name) + '</button>';
  }).join('');
  var title = v.store.store
    ? v.store.store.name + (v.store.store.place ? ' · ' + v.store.store.place : '') : '门店';
  var h = '<div class="miniCard glass"><h4>门店成本结构 · ' + _cost354Esc(v.store.ymTxt) + '</h4>'
    + '<div>' + _cost354Esc(title) + '，截至' + _cost354Esc(v.dateTxt)
    + '。财务把这个月的账摊在桌上。</div>'
    + (chips ? '<div style="margin-top:8px">' + chips + '</div>' : '')
    + _cost354SectionHTML('这家店', v.store);
  if (v.store.known && v.store.coverTxt) {
    h += '<div style="margin-top:6px">' + _cost354Esc(v.store.coverTxt) + '</div>';
  }
  if (v.store.bill) {
    h += '<div style="margin-top:6px">水电燃气账单'
      + (v.store.bill.totalC == null ? '合计暂缺' : '合计 ' + _cost354MoneyC(v.store.bill.totalC))
      + '，' + _cost354Esc(v.store.bill.statusTxt) + '</div>';
  }
  if (v.store.known && v.store.excluded && v.store.excluded.n > 0) {
    h += '<div style="margin-top:6px">另有 ' + v.store.excluded.n
      + ' 笔押金、买铺卖铺、借款利息这类流水共 ' + _cost354MoneyC(v.store.excluded.amtC)
      + '，不是本月经营成本，没算进经营利润。</div>';
  }
  h += _cost354SectionHTML('全公司', v.company);
  h += '<div style="margin-top:8px">' + _cost354Esc(v.store.missing.join('、'))
    + '现账还没单列，暂缺，没算进来，不按比例估。</div></div>';
  return h;
}
function cost354Bind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var btns = root.querySelectorAll('[data-cost354-store]');
  Array.prototype.forEach.call(btns, function (btn) {
    btn.addEventListener('click', function () {
      _cost354Sel = btn.getAttribute('data-cost354-store');
      if (typeof rerender === 'function') rerender();
      else { root.innerHTML = cost354CardHTML(_cost354Sel); cost354Bind(root); }
    });
  });
}
function cost354Mount(el, storeId) {
  if (!el) return;
  if (storeId != null && storeId !== '') _cost354Sel = storeId;
  el.innerHTML = cost354CardHTML(_cost354Sel);
  cost354Bind(el);
}
