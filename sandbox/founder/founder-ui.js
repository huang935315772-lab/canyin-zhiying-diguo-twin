/* ================= 创始人 · 个人财富与企业档案界面（sandbox/founder/founder-ui.js，v2.36 界面组） =================
 * 只做界面 + 动作分发：读逻辑层给的数、拼 HTML、把按钮动作转给 GAME.mut.founder.*；
 * 不算钱、不直接写状态（写操作只走 mut）。跨模块一律 typeof 守卫，逻辑层未拼入时
 * 显示「稍后再看」占位、不报错。
 *
 * 入口（集成组执行，本文件不改 twin.html）：左导航新增「创始人」，renderSection 里
 * 调 fdrHome(B, tab)，B 为 #sheetBody，tab 为空时默认「个人财务」。
 * 五个页签：个人财务 / 我的资产 / 消费商城 / 决策历史 / 企业档案。
 *
 * 逻辑层契约（另一组实现，本文件按此调用）：
 *   fdrOverview() / fdrCatalog() / histArchive() / histDecisions(limit) 只读；
 *   GAME.mut.founder.buy/sell/cancelSell/rent/endRent/upgrade/bonus/sellEquity
 *   返回 {ok, reason?, note?}，reason 是写给玩家看的一句话，原样 toast。
 *
 * 动作习惯与 dish-ui 一致：普通动作直接执行 + toast 结果；大额且难回头的事
 * （买房买车、卖股权、急售）先 confirm 把金额说清再执行。买不起时按钮照样可点，
 * 由逻辑层拒绝并 toast 原因（房贷之类怎么算，逻辑层说了算，界面不预判）。
 *
 * 文案红线：只写游戏世界里的事（谁的钱、发生了什么、有什么影响），不写系统
 * 怎么算的；副标题不写功能清单；空态写世界内的事。
 * 样式：复用 twin 现有类名（miniCard glass / kpiRow / kpiS glass / kvR / pill /
 * actBtn / actBtn blue / alertStrip / alertChip / cpNote / pl 表格），不新增 CSS，
 * 内联 style 只做布局微调。深蓝 + 金随整站走。
 *
 * 就绪旗：函数声明会提升、var 初始化不会——守卫只认 FDRUI_READY
 * （同 DISHUI_READY 教训），本文件全部执行完才置 true。
 */
var FDRUI_READY = false;

var FDR_TABS = ['个人财务', '我的资产', '消费商城', '决策历史', '企业档案'];
var FDR_SUBS = {
  '个人财务': '你自己的账户，和公司的钱分开',
  '我的资产': '房子、车和收藏，都在这儿',
  '消费商城': '花自己的钱，买自己喜欢的',
  '决策历史': '这些年你拍过的大板',
  '企业档案': '公司一路走来的样子'
};

/* ================= 小工具 ================= */
function _fdrEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _fdrNum(v) { var n = +v; return isFinite(n) ? n : null; }
/* 金额：优先用全站 fmt（自带 ¥），没有就自己拼；负数写成 −¥1,234 */
function _fdrMoney(v) {
  var n = _fdrNum(v);
  if (n == null) return '—';
  var s = null;
  try { if (typeof fmt === 'function') s = String(fmt(Math.abs(n))); } catch (e) { s = null; }
  if (!s) s = '¥' + Math.round(Math.abs(n)).toLocaleString('zh-CN');
  if (s.indexOf('¥') < 0) s = '¥' + s;
  return (n < 0 ? '−' : '') + s;
}
function _fdrSigned(v) {
  var n = _fdrNum(v);
  if (n == null) return '—';
  return (n > 0 ? '+' : '') + _fdrMoney(n);
}
function _fdrUiDate(day) {
  var n = _fdrNum(day);
  if (n == null) return '—';
  try { if (typeof fmtDate === 'function') return fmtDate(n); } catch (e) {}
  return '第 ' + n + ' 天';
}
function _fdrToast(msg) {
  try { if (typeof toastMsg === 'function' && msg) toastMsg(msg); } catch (e) {}
}
function _fdrConfirm(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text);
    if (typeof confirm === 'function') return !!confirm(text);
  } catch (e) {}
  return true;
}
function _fdrOverview() {
  try { if (typeof fdrOverview === 'function') return fdrOverview() || null; } catch (e) {}
  return null;
}
function _fdrMut() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.founder) return GAME.mut.founder;
  } catch (e) {}
  return null;
}
function _fdrKindCn(kind) {
  var m = { house: '房产', car: '汽车', collect: '收藏品', fin: '金融产品' };
  return m[kind] || (kind ? String(kind) : '资产');
}
function _fdrStatusCn(status) {
  var s = String(status == null ? '' : status);
  var m = {
    owned: '在手里', holding: '在手里', active: '在手里',
    listed: '挂牌出售中', selling: '挂牌出售中', forSale: '挂牌出售中', for_sale: '挂牌出售中',
    rented: '租着用', renting: '租着用', leased: '租着用', lease: '租着用',
    pending: '待成交', sold: '已卖出'
  };
  return m[s] || s || '在手里';
}
function _fdrIsRented(a) { return /rent|lease|租/.test(String((a && a.status) || '')); }
function _fdrIsListed(a) { return /listed|selling|for_?sale|挂牌|出售中/.test(String((a && a.status) || '')); }
function _fdrLedgerKindCn(kind) {
  var m = {
    salary: '工资', bonus: '年终奖', dividend: '股东分红', equity: '股权交易',
    buy: '购置', sell: '出售', rent: '租金', spend: '日常开销', living: '生活开销',
    tax: '个人所得税', invest: '个人投资', loan: '还贷', interest: '利息',
    upkeep: '资产维护', upgrade: '升级改造', gift: '赠与', other: '其他往来'
  };
  return m[kind] || (kind ? String(kind) : '往来');
}
function _fdrDecisionKindCn(kind) {
  var m = {
    expand: '扩张', close: '关店', open: '开店', hire: '用人', fire: '裁员',
    invest: '投资', acquire: '收购', finance: '融资', loan: '贷款', price: '定价',
    menu: '菜品', dish: '菜品', crisis: '危机', dividend: '分红', equity: '股权',
    bonus: '奖金', marketing: '营销', supply: '供应链', org: '组织调整', other: '大事'
  };
  return m[kind] || (kind ? String(kind) : '大事');
}
function _fdrPlaceholder(title) {
  return '<div class="miniCard glass"><h4>' + _fdrEsc(title) + '</h4>' +
    '<div class="cpNote">这一页还没准备好，稍后再来看。</div></div>';
}
function _fdrKpiRow(items) {
  return '<div class="kpiRow">' + items.map(function (x) {
    return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + (x[2] || '') + '</div></div>';
  }).join('') + '</div>';
}
function _fdrKv(label, valueHTML) {
  return '<div class="kvR"><span>' + label + '</span><b>' + valueHTML + '</b></div>';
}
function _fdrFlowColor(n) { return n > 0 ? '#7ED491' : (n < 0 ? '#FF9A8A' : 'inherit'); }

/* 动作执行：调 mut → toast 结果 → 重渲染当前页签（成功失败都刷，数以逻辑层为准） */
function _fdrDo(B, tab, call, okMsg) {
  var res = null;
  try { res = call(); } catch (e) { res = null; }
  if (!res) res = { ok: false, reason: '这一步现在做不了，稍后再试' };
  if (res.ok) _fdrToast(res.note || res.msg || okMsg || '办好了');
  else _fdrToast(res.reason || '这一步现在做不了');
  fdrHome(B, tab);
}
function _fdrNeedMut(B, tab) {
  if (_fdrMut()) return true;
  _fdrToast('这边的事还没准备好，稍后再来');
  return false;
}

/* ================= 入口 ================= */
function fdrHome(B, tab) {
  if (!B) return false;
  if (FDR_TABS.indexOf(tab) < 0) tab = '个人财务';
  try { if (typeof setTabs === 'function') setTabs(FDR_TABS, tab); } catch (e) {}
  try {
    if (typeof $ === 'function') { var sub = $('#sheetSub'); if (sub) sub.textContent = FDR_SUBS[tab] || ''; }
  } catch (e) {}
  if (tab === '我的资产') _fdrTabAssets(B, tab);
  else if (tab === '消费商城') _fdrTabShop(B, tab);
  else if (tab === '决策历史') _fdrTabDecisions(B, tab);
  else if (tab === '企业档案') _fdrTabArchive(B, tab);
  else _fdrTabFinance(B, tab);
  _fdrBind(B, tab);
  return true;
}

/* ================= 页签一：个人财务 ================= */
function _fdrTabFinance(B, tab) {
  var ov = _fdrOverview();
  if (!ov) { B.innerHTML = _fdrPlaceholder('个人财务'); return; }
  var h = '';

  /* 关联交易审查提醒：有就顶在最前面，醒目 */
  var warns = Array.isArray(ov.relatedWarnings) ? ov.relatedWarnings : [];
  if (warns.length) {
    h += '<div class="alertStrip">' + warns.map(function (w) {
      var st = w && w.status ? String(w.status) : '审查中';
      var due = (w && _fdrNum(w.dueDay) != null) ? '，' + _fdrUiDate(w.dueDay) + '前要给审计一个交代' : '';
      return '<span class="alertChip">⚠ 关联交易审查：一笔 ' + _fdrMoney(w && w.amountYuan) +
        ' 还没说清来历（' + _fdrEsc(st) + '）' + due + '</span>';
    }).join('') + '</div>';
  }

  var pct = _fdrNum(ov.founderPct);
  var pctTxt = pct == null ? '—' : (Math.round(pct * 10) / 10) + '<small> %</small>';
  h += _fdrKpiRow([
    ['个人银行余额', _fdrMoney(ov.bankYuan), '私人消费只能花这里的钱'],
    ['个人净资产', _fdrMoney(ov.netWorthYuan), '资产 ' + _fdrMoney(ov.assetsValueYuan) + ' · 负债 ' + _fdrMoney(ov.debtYuan)],
    ['持股比例', pctTxt, '月薪 ' + _fdrMoney(ov.salaryMonthlyYuan) + '，每月发到个人账户'],
    ['今年已缴个税', _fdrMoney(ov.taxYearYuan), '工资、奖金、分红都要缴']
  ]);

  /* 近 30 天进出 */
  var cf = _fdrNum(ov.cashflow30Yuan);
  h += '<div class="miniCard glass"><h4>近 30 天，个人账户进出</h4>' +
    _fdrKv('进账', '<span style="color:' + _fdrFlowColor(_fdrNum(ov.monthIncomeYuan) || 0) + '">' + _fdrSigned(ov.monthIncomeYuan) + '</span>') +
    _fdrKv('花掉', '<span style="color:' + _fdrFlowColor(-(_fdrNum(ov.monthSpendYuan) || 0)) + '">' + _fdrMoney(-Math.abs(_fdrNum(ov.monthSpendYuan) || 0)) + '</span>') +
    _fdrKv('净剩', '<span style="color:' + _fdrFlowColor(cf || 0) + '">' + _fdrSigned(cf) + '</span>') +
    '<div class="cpNote">' + (cf != null && cf < 0
      ? '这一个月花得比进得多，照这样下去个人账户会见底——要么少花点，要么想办法多进点。'
      : '进账盖得住花销，个人账户还算宽裕。') + '</div></div>';

  /* 两本账，先说清 */
  h += '<div class="miniCard glass"><h4>个人账户和公司账户，是两本账</h4>' +
    '<div class="cpNote">私人消费只能花个人账户的钱。公司的钱要走工资、年终奖、分红这些正路，才能进到你个人账户；' +
    '直接拿公司的钱买私人东西，会被审计盯上，查出来要连本带利还回去，还伤公司的信用。</div></div>';

  /* 五条资金来源 */
  h += '<div class="miniCard glass"><h4>你的钱从哪儿来</h4>' +
    _fdrKv('工资', '每月 ' + _fdrMoney(ov.salaryMonthlyYuan) + '，固定发到个人账户') +
    '<div class="kvR"><span>年终奖 · 看今年公司赚了多少，还要董事会点头</span><b>' +
      '<button class="actBtn blue" data-fdr-act="bonus">申请年终奖</button></b></div>' +
    _fdrKv('股东分红', '公司有可分配利润时，按你 ' + (pct == null ? '—' : (Math.round(pct * 10) / 10) + '%') + ' 的持股分') +
    '<div class="kvR"><span>股权交易 · 卖掉一部分股份换现金，卖了持股就少，话语权也跟着少</span><b>' +
      '<label style="font-size:12.5px;font-weight:700">卖 <input id="fdrEquityPct" type="number" min="0" step="0.5" placeholder="百分点" style="width:76px;padding:6px;font-size:13px"> 个百分点</label> ' +
      '<button class="actBtn" data-fdr-act="sell-equity">出售股权</button></b></div>' +
    _fdrKv('个人投资', '用个人账户买房、买车、买理财，涨了跌了都算自己的（去「消费商城」逛逛）') +
    '</div>';

  /* 个人流水 */
  var led = (Array.isArray(ov.ledger) ? ov.ledger : []).slice(-30).reverse();
  var rows = led.map(function (l) {
    var amt = _fdrNum(l && l.amountYuan) || 0;
    return '<tr><td>' + _fdrUiDate(l && l.day) + '</td><td>' + _fdrEsc(_fdrLedgerKindCn(l && l.kind)) + '</td>' +
      '<td class="r" style="color:' + _fdrFlowColor(amt) + '">' + _fdrSigned(amt) + '</td>' +
      '<td>' + _fdrEsc((l && l.note) || '') + '</td></tr>';
  }).join('');
  h += '<div class="miniCard glass"><h4>个人流水</h4>' +
    (rows
      ? '<table class="pl"><tr><th>日期</th><th>往来</th><th class="r">金额</th><th>备注</th></tr>' + rows + '</table>'
      : '<div class="cpNote">个人账户还没什么往来，工资发下来就会记在这里。</div>') +
    '</div>';

  B.innerHTML = h;
}

/* ================= 页签二：我的资产 ================= */
function _fdrAssetCard(a) {
  var rented = _fdrIsRented(a), listed = _fdrIsListed(a);
  var val = _fdrNum(a.valueYuan), buy = _fdrNum(a.buyPriceYuan), cost = _fdrNum(a.monthCostYuan);
  var h = '<div class="miniCard glass" style="flex:1 1 300px;min-width:280px">';
  h += '<h4>' + _fdrEsc(a.name || '未命名资产') + ' <span class="pill">' + _fdrEsc(_fdrKindCn(a.kind)) + '</span>' +
    ' <span class="pill' + (listed ? ' warn' : '') + '">' + _fdrEsc(_fdrStatusCn(a.status)) + '</span></h4>';
  if (rented) {
    h += _fdrKv('每月租金', _fdrMoney(cost));
    if (val != null) h += _fdrKv('市价估值', _fdrMoney(val));
  } else {
    h += _fdrKv('现在值', _fdrMoney(val));
    if (buy != null && buy > 0) {
      var diff = (val != null) ? val - buy : null;
      var diffTxt = diff == null ? '' : ' <span style="color:' + _fdrFlowColor(diff) + '">' + _fdrSigned(diff) +
        '（' + (diff >= 0 ? '+' : '−') + Math.abs(Math.round(diff / buy * 1000) / 10) + '%）</span>';
      h += _fdrKv('买入价', _fdrMoney(buy) + diffTxt);
    }
    h += _fdrKv('每月持续支出', cost ? _fdrMoney(cost) : '不用额外花钱');
  }
  if (_fdrNum(a.buyDay) != null) h += _fdrKv(rented ? '租下日期' : '买入日期', _fdrUiDate(a.buyDay));
  if (a.note) h += '<div class="cpNote">' + _fdrEsc(a.note) + '</div>';

  var id = _fdrEsc(a.id);
  var btns = '';
  if (rented) {
    btns = '<button class="actBtn" data-fdr-act="end-rent" data-fdr-id="' + id + '">退租</button>';
  } else if (listed) {
    btns = '<button class="actBtn" data-fdr-act="cancel-sell" data-fdr-id="' + id + '">撤牌，不卖了</button> ' +
      '<button class="actBtn" data-fdr-act="urgent-sell" data-fdr-id="' + id + '" data-fdr-name="' + _fdrEsc(a.name || '') + '">急售，降价快出</button>';
  } else {
    btns = '<button class="actBtn blue" data-fdr-act="sell" data-fdr-id="' + id + '">挂牌出售</button> ' +
      '<button class="actBtn" data-fdr-act="urgent-sell" data-fdr-id="' + id + '" data-fdr-name="' + _fdrEsc(a.name || '') + '">急售</button>';
    if (a.kind === 'house' || a.kind === 'car') {
      btns += ' <button class="actBtn" data-fdr-act="upgrade" data-fdr-id="' + id + '">升级</button>';
    }
  }
  h += '<div style="margin-top:8px">' + btns + '</div></div>';
  return h;
}

function _fdrTabAssets(B, tab) {
  var ov = _fdrOverview();
  if (!ov) { B.innerHTML = _fdrPlaceholder('我的资产'); return; }
  var assets = Array.isArray(ov.assets) ? ov.assets : [];
  var debts = Array.isArray(ov.debts) ? ov.debts : [];
  var monthCost = 0;
  assets.forEach(function (a) { monthCost += Math.abs(_fdrNum(a && a.monthCostYuan) || 0); });
  var monthPay = 0;
  debts.forEach(function (d) { monthPay += Math.abs(_fdrNum(d && d.monthPayYuan) || 0); });

  var h = _fdrKpiRow([
    ['资产总值', _fdrMoney(ov.assetsValueYuan), '名下 ' + assets.length + ' 件'],
    ['负债合计', _fdrMoney(ov.debtYuan), debts.length ? debts.length + ' 笔要还' : '没有欠款'],
    ['每月持续支出', _fdrMoney(monthCost + monthPay), '养资产 ' + _fdrMoney(monthCost) + ' · 还月供 ' + _fdrMoney(monthPay)],
    ['个人银行余额', _fdrMoney(ov.bankYuan), '这些支出都从这里扣']
  ]);

  var pend = Array.isArray(ov.pendingSales) ? ov.pendingSales : [];
  if (pend.length) {
    h += '<div class="alertStrip">' + pend.map(function (p) {
      var name = (p && typeof p === 'object') ? (p.name || p.id || '一件资产') : String(p);
      var price = (p && typeof p === 'object' && _fdrNum(p.priceYuan) != null) ? '，挂牌 ' + _fdrMoney(p.priceYuan) : '';
      return '<span class="alertChip info">「' + _fdrEsc(name) + '」正在出售' + price + '，有人接手钱就进个人账户</span>';
    }).join('') + '</div>';
  }

  if (assets.length) {
    h += '<div style="display:flex;flex-wrap:wrap;gap:12px">' + assets.map(_fdrAssetCard).join('') + '</div>';
  } else {
    h += '<div class="miniCard glass"><h4>名下还没什么像样的资产</h4>' +
      '<div class="cpNote">辛苦这些年，也该给自己置办点什么了——去「消费商城」逛逛，房子、车、收藏都有。</div></div>';
  }

  h += '<div class="miniCard glass"><h4>欠着的钱</h4>' + (debts.length
    ? debts.map(function (d) {
        return _fdrKv(_fdrEsc((d && d.name) || '一笔负债'),
          '还剩 ' + _fdrMoney(d && d.amountYuan) + ' · 每月还 ' + _fdrMoney(d && d.monthPayYuan));
      }).join('')
    : '<div class="cpNote">没有房贷，也没有别的欠款，一身轻。</div>') + '</div>';

  B.innerHTML = h;
}

/* ================= 页签三：消费商城 ================= */
function _fdrShopCard(item, bankYuan) {
  var price = _fdrNum(item.priceYuan), cost = _fdrNum(item.monthCostYuan), rent = _fdrNum(item.rentYuan);
  var h = '<div class="miniCard glass" style="flex:1 1 300px;min-width:280px">';
  h += '<h4>' + _fdrEsc(item.name || '未命名') + ' <span class="pill">' + _fdrEsc(_fdrKindCn(item.kind)) + '</span></h4>';
  if (item.desc) h += '<div class="cpNote">' + _fdrEsc(item.desc) + '</div>';
  h += _fdrKv('价格', _fdrMoney(price));
  if (cost) h += _fdrKv('买下后每月支出', _fdrMoney(cost));
  if (rent) h += _fdrKv('月租', _fdrMoney(rent) + ' / 月');
  var short = (price != null && bankYuan != null && price > bankYuan) ? price - bankYuan : 0;
  if (short > 0) {
    h += '<div class="cpNote">个人账户还差 ' + _fdrMoney(short) + '，全款拿不下——能不能贷款、怎么贷，点购买时看银行怎么说。</div>';
  }
  h += '<div style="margin-top:8px"><button class="actBtn blue" data-fdr-act="buy" data-fdr-id="' + _fdrEsc(item.id) +
    '" data-fdr-name="' + _fdrEsc(item.name || '') + '" data-fdr-price="' + (price == null ? '' : price) +
    '" data-fdr-cost="' + (cost == null ? '' : cost) + '">购买</button>';
  if (rent) {
    h += ' <button class="actBtn" data-fdr-act="rent" data-fdr-id="' + _fdrEsc(item.id) + '">先租着用</button>';
  }
  h += '</div></div>';
  return h;
}

function _fdrTabShop(B, tab) {
  var catalog = null;
  try { if (typeof fdrCatalog === 'function') catalog = fdrCatalog(); } catch (e) { catalog = null; }
  if (!Array.isArray(catalog)) { B.innerHTML = _fdrPlaceholder('消费商城'); return; }
  if (!catalog.length) {
    B.innerHTML = '<div class="miniCard glass"><h4>商城这几天没什么好货</h4>' +
      '<div class="cpNote">过几天再来逛逛，好东西不等人，也不用抢。</div></div>';
    return;
  }
  var ov = _fdrOverview();
  var bank = ov ? _fdrNum(ov.bankYuan) : null;

  var h = '';
  if (bank != null) {
    h += '<div class="alertStrip"><span class="alertChip info">个人账户余额 ' + _fdrMoney(bank) +
      '，这里花的每一分都是你自己的钱</span></div>';
  }
  var order = ['house', 'car', 'collect', 'fin'];
  var seen = {};
  order.concat(catalog.map(function (c) { return c && c.kind; })).forEach(function (kind) {
    if (!kind || seen[kind]) return;
    seen[kind] = true;
    var items = catalog.filter(function (c) { return c && c.kind === kind; });
    if (!items.length) return;
    h += '<div class="miniCard glass"><h4>' + _fdrEsc(_fdrKindCn(kind)) + '</h4></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px">' +
      items.map(function (c) { return _fdrShopCard(c, bank); }).join('') + '</div>';
  });
  B.innerHTML = h;
}

/* ================= 页签四：决策历史 ================= */
function _fdrTimelineEntry(e, kindCn) {
  var amt = _fdrNum(e && e.amountYuan);
  var h = '<div style="padding:10px 0;border-top:1px solid rgba(255,255,255,.08)">';
  h += '<div><span class="pill">' + _fdrUiDate(e && e.day) + '</span> ' +
    '<span class="pill">' + _fdrEsc(kindCn(e && e.kind)) + '</span> ' +
    '<b>' + _fdrEsc((e && e.title) || '一件事') + '</b>' +
    (amt != null && amt !== 0 ? ' <span style="color:' + _fdrFlowColor(amt) + '">' + _fdrSigned(amt) + '</span>' : '') +
    '</div>';
  if (e && e.detail) h += '<div class="cpNote">' + _fdrEsc(e.detail) + '</div>';
  if (e && e.outcome) h += '<div class="cpNote">后来：' + _fdrEsc(e.outcome) + '</div>';
  h += '</div>';
  return h;
}

function _fdrTabDecisions(B, tab) {
  var list = null;
  try { if (typeof histDecisions === 'function') list = histDecisions(50); } catch (e) { list = null; }
  if (!Array.isArray(list)) { B.innerHTML = _fdrPlaceholder('决策历史'); return; }
  if (!list.length) {
    B.innerHTML = '<div class="miniCard glass"><h4>还没拍过什么大板</h4>' +
      '<div class="cpNote">往后每一次大决定——扩张、收购、融资、关店——都会记在这里，过几年回头看，全是故事。</div></div>';
    return;
  }
  B.innerHTML = '<div class="miniCard glass"><h4>你拍过的大板</h4>' +
    list.map(function (e) { return _fdrTimelineEntry(e, _fdrDecisionKindCn); }).join('') + '</div>';
}

/* ================= 页签五：企业档案 ================= */
function _fdrFoundedTxt(v) {
  if (v == null || v === '') return '—';
  if (_fdrNum(v) != null && typeof v !== 'string') return _fdrUiDate(v);
  return _fdrEsc(v);
}
function _fdrFirstStoreTxt(v) {
  if (!v) return '—';
  if (typeof v === 'string') return _fdrEsc(v);
  var parts = [];
  if (v.name) parts.push(_fdrEsc(v.name));
  if (v.city) parts.push(_fdrEsc(v.city));
  var day = _fdrNum(v.openDay != null ? v.openDay : v.day);
  if (day != null) parts.push(_fdrUiDate(day) + '开业');
  return parts.length ? parts.join(' · ') : '—';
}
function _fdrStoreEventTxt(e) {
  if (e == null) return '';
  if (typeof e === 'string') return '<div style="padding:8px 0;border-top:1px solid rgba(255,255,255,.08)">' + _fdrEsc(e) + '</div>';
  var day = _fdrNum(e.day != null ? e.day : e.openDay);
  var name = e.name || e.storeName || e.store || '';
  var what = e.title || e.action || e.kind || e.type || '';
  var detail = e.detail || e.note || '';
  var h = '<div style="padding:8px 0;border-top:1px solid rgba(255,255,255,.08)">';
  if (day != null) h += '<span class="pill">' + _fdrUiDate(day) + '</span> ';
  h += '<b>' + _fdrEsc(name || '一家门店') + '</b>';
  if (what) h += ' · ' + _fdrEsc(_fdrDecisionKindCn(what) === String(what) ? what : _fdrDecisionKindCn(what));
  if (detail) h += '<div class="cpNote">' + _fdrEsc(detail) + '</div>';
  return h + '</div>';
}

function _fdrTabArchive(B, tab) {
  var arc = null;
  try { if (typeof histArchive === 'function') arc = histArchive(); } catch (e) { arc = null; }
  if (!arc) { B.innerHTML = _fdrPlaceholder('企业档案'); return; }
  var h = '';

  h += '<div class="miniCard glass"><h4>从哪儿开始的</h4>' +
    _fdrKv('创立日期', _fdrFoundedTxt(arc.foundedDate)) +
    _fdrKv('第一家门店', _fdrFirstStoreTxt(arc.firstStore)) + '</div>';

  /* 历年账 */
  var years = Array.isArray(arc.years) ? arc.years : [];
  var yrows = years.map(function (y) {
    y = y || {};
    var profit = _fdrNum(y.profitYuan);
    return '<tr><td>' + (y.year == null ? '—' : _fdrEsc(y.year)) + '</td>' +
      '<td class="r">' + _fdrMoney(y.revYuan) + '</td>' +
      '<td class="r"' + (profit != null ? ' style="color:' + _fdrFlowColor(profit) + '"' : '') + '>' +
        (profit == null ? '—' : _fdrSigned(profit)) + '</td>' +
      '<td class="r">' + (y.storesEnd == null ? '—' : _fdrEsc(y.storesEnd) + ' 家') + '</td>' +
      '<td class="r">' + (y.staffEnd == null ? '—' : _fdrEsc(y.staffEnd) + ' 人') + '</td>' +
      '<td class="r">' + _fdrMoney(y.valuationYuan) + '</td></tr>';
  }).join('');
  h += '<div class="miniCard glass"><h4>历年账本</h4>' + (yrows
    ? '<table class="pl"><tr><th>年份</th><th class="r">营收</th><th class="r">净利润</th><th class="r">门店</th><th class="r">员工</th><th class="r">公司估值</th></tr>' + yrows + '</table>'
    : '<div class="cpNote">账本还薄，第一年的数结出来就会记在这里。</div>') + '</div>';

  /* 历任高管 */
  var execs = Array.isArray(arc.execHistory) ? arc.execHistory : [];
  h += '<div class="miniCard glass"><h4>历任高管</h4>' + (execs.length
    ? execs.map(function (x) {
        x = x || {};
        var span = _fdrUiDate(x.fromDay) + ' — ' + (_fdrNum(x.toDay) != null ? _fdrUiDate(x.toDay) : '至今');
        return _fdrKv(_fdrEsc(x.role || '高管'), _fdrEsc(x.name || '—') + ' <span style="opacity:.75">（' + span + '）</span>');
      }).join('')
    : '<div class="cpNote">班子还是创业时那几个人，没换过。</div>') + '</div>';

  /* 门店开开关关 */
  var sev = (Array.isArray(arc.storeEvents) ? arc.storeEvents.slice() : []);
  sev.sort(function (a, b) {
    var da = (a && typeof a === 'object') ? (_fdrNum(a.day != null ? a.day : a.openDay) || 0) : 0;
    var db = (b && typeof b === 'object') ? (_fdrNum(b.day != null ? b.day : b.openDay) || 0) : 0;
    return db - da;
  });
  h += '<div class="miniCard glass"><h4>门店开开关关</h4>' + (sev.length
    ? sev.slice(0, 50).map(_fdrStoreEventTxt).join('')
    : '<div class="cpNote">门店还没增减过，开新店、关差店都会记在这里。</div>') + '</div>';

  /* 大事记 */
  var miles = Array.isArray(arc.milestones) ? arc.milestones : [];
  h += '<div class="miniCard glass"><h4>大事记</h4>' + (miles.length
    ? miles.map(function (e) { return _fdrTimelineEntry(e, _fdrDecisionKindCn); }).join('')
    : '<div class="cpNote">还没什么值得大书特书的事，往后有了都记在这里。</div>') + '</div>';

  B.innerHTML = h;
}

/* ================= 按钮分发 =================
 * 每渲染一次给新按钮绑一次（按钮随 innerHTML 重建，不会叠绑）。
 * 大额难回头的事先 confirm 说清金额；其余直接执行，成败都 toast + 重渲染。 */
function _fdrBind(B, tab) {
  if (!B || !B.querySelectorAll) return;
  B.querySelectorAll('[data-fdr-act]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var act = btn.getAttribute('data-fdr-act');
      var id = btn.getAttribute('data-fdr-id');
      var name = btn.getAttribute('data-fdr-name') || '';
      if (!_fdrNeedMut(B, tab)) return;
      var m = _fdrMut();

      if (act === 'bonus') {
        _fdrDo(B, tab, function () { return m.bonus(); }, '年终奖申请递上去了');
      } else if (act === 'sell-equity') {
        var inp = B.querySelector ? B.querySelector('#fdrEquityPct') : null;
        var pct = inp ? _fdrNum(inp.value) : null;
        if (pct == null || pct <= 0) { _fdrToast('先填要卖几个百分点'); return; }
        if (!_fdrConfirm('卖掉 ' + pct + ' 个百分点的股份？钱进个人账户，持股和话语权都会变少。')) return;
        _fdrDo(B, tab, function () { return m.sellEquity(pct); }, '股权卖出去了，钱进了个人账户');
      } else if (act === 'buy') {
        var price = _fdrNum(btn.getAttribute('data-fdr-price'));
        var cost = _fdrNum(btn.getAttribute('data-fdr-cost'));
        var text = '用个人账户的钱买下「' + name + '」？价格 ' + _fdrMoney(price) +
          (cost ? '，买下后每月还要花 ' + _fdrMoney(cost) + ' 养着它。' : '。');
        if (!_fdrConfirm(text)) return;
        _fdrDo(B, tab, function () { return m.buy(id, {}); }, '买下来了，去「我的资产」看看');
      } else if (act === 'rent') {
        _fdrDo(B, tab, function () { return m.rent(id); }, '租下来了，租金每月从个人账户扣');
      } else if (act === 'sell') {
        _fdrDo(B, tab, function () { return m.sell(id, { urgent: false }); }, '挂牌了，有人接手钱就进个人账户');
      } else if (act === 'urgent-sell') {
        if (!_fdrConfirm('急售「' + name + '」？降价快出，拿到手的会比慢慢卖少一些。')) return;
        _fdrDo(B, tab, function () { return m.sell(id, { urgent: true }); }, '急售挂出去了');
      } else if (act === 'cancel-sell') {
        _fdrDo(B, tab, function () { return m.cancelSell(id); }, '撤牌了，先留着');
      } else if (act === 'upgrade') {
        _fdrDo(B, tab, function () { return m.upgrade(id); }, '升级好了');
      } else if (act === 'end-rent') {
        _fdrDo(B, tab, function () { return m.endRent(id); }, '退租了，往后不用再交这份租金');
      }
    });
  });
}

FDRUI_READY = true;
