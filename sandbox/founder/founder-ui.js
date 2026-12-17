/* ================= 创始人 · 个人财富与企业档案界面（sandbox/founder/founder-ui.js，v2.36 界面组） =================
 * 只做界面 + 动作分发：读逻辑层给的数、拼 HTML、把按钮动作转给 GAME.mut.founder.*；
 * 不算钱、不直接写状态（写操作只走 mut）。跨模块一律 typeof 守卫，逻辑层未拼入时
 * 显示「稍后再看」占位、不报错。
 *
 * 入口（集成组执行，本文件不改 twin.html）：左导航新增「创始人」，renderSection 里
 * 调 fdrHome(B, tab)，B 为 #sheetBody，tab 为空时默认「个人财务」。
 * 八个页签：个人财务 / 我的资产 / 消费商城 / 私人生活 / 私人团队 / 财富传承 /
 * 决策历史 / 企业档案（后三页签 v2.37 下半场，读 fdrLifeOverview、调 mut 追加动作）。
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

var FDR_TABS = ['个人财务', '我的资产', '消费商城', '私人生活', '私人团队', '财富传承', '名声与家族', '决策历史', '企业档案', '私人银行'];
var FDR_SUBS = {
  '个人财务': '你自己的账户，和公司的钱分开',
  '我的资产': '房子、车和收藏，都在这儿',
  '消费商城': '花自己的钱，买自己喜欢的',
  '私人生活': '家里过得怎么样，你说了算',
  '私人银行': '你的股权和钱，单独一本账',
  '私人团队': '身边这几个人，替你把日子打理好',
  '财富传承': '挣下的家业，往后怎么安排',
  '名声与家族': '外面怎么看你，家里怎么安排',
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
  var dt = new Date(2026, 4, 4 + (Math.floor(n) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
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
function _fdrLifeOverview() {
  try { if (typeof fdrLifeOverview === 'function') return fdrLifeOverview() || null; } catch (e) {}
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
    upkeep: '资产维护', upgrade: '升级改造', gift: '赠与', other: '其他往来',
    life: '家里安排', family: '家庭开销', 'family-dividend': '家族分红', travel: '旅行', social: '社交人脉',
    hobby: '爱好', team: '私人团队', will: '遗嘱', trust: '家族信托', legacy: '家族持股',
    health: '身子骨', charity: '慈善捐赠', brand: '个人形象', 'family-office': '家族办公室', succession: '接班安排'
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
  else if (tab === '私人生活') _fdrTabLife(B, tab);
  else if (tab === '私人团队') _fdrTabTeam(B, tab);
  else if (tab === '财富传承') _fdrTabLegacy(B, tab);
  else if (tab === '名声与家族') _fdrTabBrandFamily(B, tab);
  else if (tab === '决策历史') _fdrTabDecisions(B, tab);
  else if (tab === '企业档案') _fdrTabArchive(B, tab);
  else if (tab === '私人银行') { if (typeof capRenderFounderBank === 'function') capRenderFounderBank(B, null, B, null, null); else B.innerHTML = _fdrPlaceholder('私人银行'); }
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

  /* 你的名声，外面都看着 */
  if (ov.reputation && _fdrNum(ov.reputation.score) != null) {
    var rep = ov.reputation;
    var repTxt = rep.score >= 65 ? '外面提起你都竖大拇指，客人更愿意进店，想加盟的人也更信得过，银行谈条件时也客气些。'
      : rep.score >= 45 ? '名声平平常常，不拖公司的后腿，也没帮上什么忙。做点慈善、把圈子关系处好，慢慢就立起来了。'
      : '最近外面的话不太好听，客人、想加盟的人和银行都会多留个心眼。把难看的事收拾干净，名声能一点点挣回来。';
    h += '<div class="miniCard glass"><h4>你的名声</h4>' +
      _fdrKv('名声分', rep.score + ' 分') +
      '<div class="cpNote">' + repTxt + '</div></div>';
  }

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

  /* 住人的房子可以进屋装修布置；商铺不住人、租来的与挂牌
   * 出售的不能装，原因写在卡上，不让老板白点。 */
  var homeNote = '';
  var homeBtn = '';
  if (a.kind === 'house') {
    if (rented) {
      homeNote = '租来的房子不能自己掏钱装修，买下自己的再布置。';
    } else if (listed) {
      homeNote = '正在挂牌出售，先撤牌、不卖了再进屋装修。';
    } else {
      var canHome = null;
      try {
        if (typeof homeDecorCanDecorate === 'function') canHome = homeDecorCanDecorate(a.id);
      } catch (e) { canHome = null; }
      if (canHome && !canHome.ok) homeNote = canHome.reason;
      else homeBtn = ' <button class="actBtn blue" data-fdr-act="home-decor" data-fdr-id="' + id + '">进屋装修</button>';
    }
  }
  if (homeNote) h += '<div class="cpNote">' + _fdrEsc(homeNote) + '</div>';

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
    btns += homeBtn;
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
  /* v3.48 名下房产出租买卖卡（集团与个人分账同卡）+ 这栋楼楼层卡（楼外看看/选层/进屋装修）。 */
  if (typeof property348Mount === 'function') property348Mount(B);
  if (typeof property3d348Mount === 'function') {
    var _house348 = null;
    for (var _i348 = 0; _i348 < assets.length; _i348++) {
      if (assets[_i348] && assets[_i348].kind === 'house') { _house348 = assets[_i348]; break; }
    }
    if (_house348) {
      var _note348 = document.createElement('div');
      _note348.className = 'cpNote';
      _note348.textContent = '下面这栋楼先看「' + (_house348.name || '名下房产') +
        '」；想看别套房子，点那套房子的「进屋装修」，进屋后点「楼外看看」。';
      B.appendChild(_note348);
      property3d348Mount(B, _house348, {});
    } else {
      var _empty348 = document.createElement('div');
      _empty348.className = 'cpNote';
      _empty348.textContent = '名下还没有房子，买了房就能在这里看整栋楼、进屋布置。';
      B.appendChild(_empty348);
    }
  }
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

  B.innerHTML = h + '<div id="fdrArchiveDeep"></div>';
  try { var deep = B.querySelector('#fdrArchiveDeep'); if (deep && typeof histArchiveHome === 'function') histArchiveHome(deep); } catch (e) {}
}
function _fdrLifeOptionCard(o, act, btnTxt, extraKv) {
  var h = '<div class="miniCard glass" style="flex:1 1 280px;min-width:260px">';
  h += '<h4>' + _fdrEsc(o.name) + (o.current ? ' <span class="pill">现在这样</span>' : '') + '</h4>';
  if (o.desc) h += '<div class="cpNote">' + _fdrEsc(o.desc) + '</div>';
  h += extraKv || '';
  if (!o.current) {
    h += '<div style="margin-top:8px"><button class="actBtn blue" data-fdr-act="' + act + '" data-fdr-id="' + _fdrEsc(o.id) +
      '" data-fdr-name="' + _fdrEsc(o.name) + '">' + btnTxt + '</button></div>';
  }
  return h + '</div>';
}
function _fdrTabLife(B, tab) {
  var o = _fdrLifeOverview();
  if (!o) { B.innerHTML = _fdrPlaceholder('私人生活'); return; }
  var fam = o.family || {};
  var h = _fdrKpiRow([
    ['生活品质', (o.qualityScore == null ? '—' : o.qualityScore), '住得怎么样、身边人齐不齐、精神好不好'],
    ['身心状态', (o.energy == null ? '—' : o.energy), '累了就歇歇，旅行和爱好都能补回来'],
    ['人脉', (o.network == null ? '—' : o.network), '圈子里说得上话的人越多，生意机会越多'],
    ['每月家里要花', _fdrMoney(o.monthlyTotalYuan), '每月 1 日从个人账户扣']
  ]);

  h += '<div class="miniCard glass"><h4>住的地方</h4><div class="cpNote">现在是' + _fdrEsc(o.housingName || '自住现状') +
    '。换个住法要花一笔自己的钱，往后每月的打理费也跟着变。</div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px">' +
    (o.housingOptions || []).map(function (x) {
      return _fdrLifeOptionCard(x, 'set-housing', '换到这里',
        _fdrKv('换过去要花', x.changeCostYuan ? _fdrMoney(x.changeCostYuan) : '不用额外花钱') +
        _fdrKv('每月多花', x.extraMonthlyYuan ? _fdrMoney(x.extraMonthlyYuan) : '不多花'));
    }).join('') + '</div>';

  h += '<div class="miniCard glass"><h4>家里人</h4>' +
    _fdrKv('家里构成', (fam.spouse ? '配偶' : '一个人') + ' · ' + (fam.children || 0) + ' 个孩子') +
    _fdrKv('家庭每月开销', _fdrMoney(fam.monthlyYuan)) +
    '<div class="cpNote">孩子上什么学校、家里医疗怎么安排，都在这里定，每月从个人账户出。</div>' +
    '<div style="margin-top:8px">' +
    (fam.educationOptions || []).map(function (x) {
      return '<button class="actBtn' + (x.current ? ' blue' : '') + '" data-fdr-act="set-education" data-fdr-id="' + _fdrEsc(x.id) + '">' +
        _fdrEsc(x.name) + ' · 每月 ' + _fdrMoney(x.monthlyYuan) + '</button> ';
    }).join('') + '</div><div style="margin-top:8px">' +
    (fam.medicalOptions || []).map(function (x) {
      return '<button class="actBtn' + (x.current ? ' blue' : '') + '" data-fdr-act="set-medical" data-fdr-id="' + _fdrEsc(x.id) + '">' +
        _fdrEsc(x.name) + ' · 每月 ' + _fdrMoney(x.monthlyYuan) + '</button> ';
    }).join('') + '</div></div>';

  h += '<div class="miniCard glass"><h4>出去走走</h4><div class="cpNote">带家人出去歇一歇，花的是自己的钱，回来精神好，谈生意都有劲。</div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px">' +
    (o.travelOptions || []).map(function (x) {
      return _fdrLifeOptionCard(x, 'travel', '就去这个', _fdrKv('要花', _fdrMoney(x.costYuan)));
    }).join('') + '</div>';

  h += '<div class="miniCard glass"><h4>圈子里走动</h4><div class="cpNote">请客、打球、晚宴露脸，花的是自己的钱；人脉攒够了，团餐和加盟的生意会自己找上门，收入进公司账。</div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px">' +
    (o.socialOptions || []).map(function (x) {
      return _fdrLifeOptionCard(x, 'social', '去一趟', _fdrKv('要花', _fdrMoney(x.costYuan)));
    }).join('') + '</div>';

  h += '<div class="miniCard glass"><h4>自己的爱好</h4><div class="cpNote">挣钱之外，也得有点自己的日子。</div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px">' +
    (o.hobbyOptions || []).map(function (x) {
      return _fdrLifeOptionCard(x, 'hobby', '安排上', _fdrKv('要花', _fdrMoney(x.costYuan)));
    }).join('') + '</div>';

  /* 家里人一个个看：多大了、在干什么、书怎么读 */
  if (Array.isArray(o.members) && o.members.length) {
    h += '<div class="miniCard glass"><h4>家里人</h4><div class="cpNote">孩子一天天长大，书读得怎么样、见识打开多少，都看这些年的安排。学费从个人账户出，每月 1 日扣。</div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px">' + o.members.map(function (m) {
        var c = '<div class="miniCard glass" style="flex:1 1 280px;min-width:260px">';
        c += '<h4>' + _fdrEsc(m.name) + ' <span class="pill">' + m.age + ' 岁 · ' + _fdrEsc(m.stage) + '</span></h4>';
        c += _fdrKv('本事 / 见识', m.ability + ' / ' + m.horizon);
        if (m.role === 'child' && m.eduPathName) c += _fdrKv('读书的路', _fdrEsc(m.eduPathName) + (m.eduMonthlyYuan ? ' · 每月学费 ' + _fdrMoney(m.eduMonthlyYuan) : ''));
        if (m.role === 'child' && !m.career) {
          c += '<div style="margin-top:8px">' + (m.eduPathOptions || []).map(function (p) {
            return '<button class="actBtn' + (p.current ? ' blue' : '') + '" data-fdr-act="set-edu-path" data-fdr-id="' + _fdrEsc(m.id) +
              '" data-fdr-path="' + _fdrEsc(p.id) + '">' + _fdrEsc(p.name) + ' · 每月 ' + _fdrMoney(p.monthlyYuan) + (p.tooYoung ? '（还太小）' : '') + '</button> ';
          }).join('') + '</div>';
        }
        if (m.canChooseCareer) {
          c += '<div class="cpNote">' + _fdrEsc(m.name) + '成年了，往后怎么走，你帮着拿个主意。</div><div style="margin-top:8px">' +
            '<button class="actBtn blue" data-fdr-act="set-career" data-fdr-id="' + _fdrEsc(m.id) + '" data-fdr-career="company">进公司历练</button> ' +
            '<button class="actBtn" data-fdr-act="set-career" data-fdr-id="' + _fdrEsc(m.id) + '" data-fdr-career="study">继续深造</button> ' +
            '<button class="actBtn" data-fdr-act="set-career" data-fdr-id="' + _fdrEsc(m.id) + '" data-fdr-career="independent">自立门户</button></div>';
        }
        return c + '</div>';
      }).join('') + '</div>';
    if (o.successor) {
      h += '<div class="miniCard glass"><h4>往后谁接班，心里先有个数</h4><div class="cpNote">' +
        _fdrEsc(o.successor.name) + '眼下最拿得出手（接班底子 ' + o.successor.score + ' 分）。家业怎么分还是遗嘱说了算，这里只是让你看清孩子们的长进。</div></div>';
    }
    var fev = (o.familyEvents || []).slice().reverse();
    if (fev.length) {
      h += '<div class="miniCard glass"><h4>家里的事</h4>' + fev.map(function (e) {
        return '<div style="padding:6px 0;border-top:1px solid rgba(255,255,255,.08)"><span class="pill">' + _fdrUiDate(e.day) + '</span> ' + _fdrEsc(e.note) + '</div>';
      }).join('') + '</div>';
    }
  }

  /* 圈层关系与待拿主意的事 */
  if (Array.isArray(o.circles) && o.circles.length) {
    h += '<div class="miniCard glass"><h4>圈子里的人</h4>' + o.circles.map(function (c) {
      return _fdrKv(_fdrEsc(c.name), '关系 ' + c.relation + ' <span style="opacity:.75">' + _fdrEsc(c.desc) + '</span>');
    }).join('') + '</div>';
  }
  (o.socialEvents || []).forEach(function (e) {
    h += '<div class="miniCard glass"><h4>' + _fdrEsc(e.title) + '</h4><div class="cpNote">' + _fdrEsc(e.desc) + '</div>' +
      '<div style="margin-top:8px">' + (e.choices || []).map(function (ch) {
        return '<button class="actBtn' + (ch.costYuan ? '' : ' blue') + '" data-fdr-act="resolve-social" data-fdr-id="' + _fdrEsc(e.id) +
          '" data-fdr-choice="' + _fdrEsc(ch.id) + '">' + _fdrEsc(ch.label) + (ch.costYuan ? ' · 花 ' + _fdrMoney(ch.costYuan) : '') + '</button> ';
      }).join('') + '</div></div>';
  });

  /* 身子骨 */
  if (o.health) {
    var hl = o.health;
    h += '<div class="miniCard glass"><h4>身子骨</h4>' +
      _fdrKv('健康', hl.score + ' 分') +
      _fdrKv('压力', hl.stress + ' 分') +
      _fdrKv('今天能使上的劲', Math.round((hl.workCapacity || 1) * 100) + '%') +
      (hl.illness ? '<div class="cpNote">眼下' + _fdrEsc(hl.illness.name) + '，要歇到' + _fdrUiDate(hl.illness.untilDay) + '，医药费花了 ' + _fdrMoney(hl.illness.costYuan) + '。这几天谈生意使不上劲，公司的事也只能遥控。</div>'
        : '<div class="cpNote">作息、压力、运动都影响身子骨；垮下来住院，不光花钱，公司的事也跟着耽误。体检和私人医生花的都是个人账户的钱。</div>') +
      '<div style="margin-top:8px">' + (hl.checkupOptions || []).map(function (x) {
        return '<button class="actBtn" data-fdr-act="health-checkup" data-fdr-id="' + _fdrEsc(x.id) + '">' + _fdrEsc(x.name) + ' · ' + _fdrMoney(x.costYuan) + '</button> ';
      }).join('') + '</div>' +
      '<div style="margin-top:8px">' + (hl.doctorOptions || []).map(function (x) {
        return '<button class="actBtn' + (x.current ? ' blue' : '') + '" data-fdr-act="set-doctor" data-fdr-id="' + _fdrEsc(x.id) + '">' + _fdrEsc(x.name) + (x.monthlyYuan ? ' · 每月 ' + _fdrMoney(x.monthlyYuan) : '') + '</button> ';
      }).join('') + '</div>' +
      '<div style="margin-top:8px">' + (hl.routineOptions || []).map(function (x) {
        return '<button class="actBtn' + (x.current ? ' blue' : '') + '" data-fdr-act="set-routine" data-fdr-id="' + _fdrEsc(x.id) + '">' + _fdrEsc(x.name) + '</button> ';
      }).join('') + '</div></div>';
  }

  /* 名声与慈善 */
  if (o.reputation) {
    h += '<div class="miniCard glass"><h4>名声</h4>' +
      _fdrKv('名声分', o.reputation.score + ' 分') +
      _fdrKv('这些年捐出去的', _fdrMoney(o.reputation.charityYuan)) +
      '<div class="cpNote">' + _fdrEsc(o.reputation.perfTxt || '') + '。名声好，客人更愿意进店、想加盟的人更信得过、银行谈条件也客气些；名声差，这些都反过来。捐款花的是个人账户的钱。</div>' +
      '<div style="margin-top:8px"><input id="fdrDonateAmount" type="number" min="0" step="10000" placeholder="捐多少（元）" style="width:140px;padding:6px;font-size:13px"> ' +
      '<button class="actBtn blue" data-fdr-act="donate">捐出去</button></div></div>';
  }

  B.innerHTML = h;

  /* v3.50 社交卡挂在私人生活页末尾；模块未拼入时页面照常。 */
  if (typeof social350Mount === 'function') {
    var _socialBox = document.createElement('div');
    B.appendChild(_socialBox);
    social350Mount(_socialBox, function () { fdrHome(B, tab); });
  }
  /* v3.51 公共场所卡紧挨认识的人之后；模块未拼入时页面照常。 */
  if (typeof social351Mount === 'function') {
    var _social351Box = document.createElement('div');
    B.appendChild(_social351Box);
    social351Mount(_social351Box, function () { fdrHome(B, tab); });
  }
  /* v3.55 个人月度账单卡紧挨公共场所之后；模块未拼入时页面照常。 */
  if (typeof personal355Mount === 'function') {
    var _personal355Box = document.createElement('div');
    B.appendChild(_personal355Box);
    personal355Mount(_personal355Box, function () { fdrHome(B, tab); });
  }
  /* v3.59 我的房子和车卡紧挨个人账单之后；模块未拼入时页面照常。 */
  if (typeof personal359Mount === 'function') {
    var _personal359Box = document.createElement('div');
    B.appendChild(_personal359Box);
    personal359Mount(_personal359Box, function () { fdrHome(B, tab); });
  }
  /* v3.56 心里有个人卡紧挨个人账单之后；模块未拼入时页面照常。 */
  if (typeof romance356Mount === 'function') {
    var _romance356Box = document.createElement('div');
    B.appendChild(_romance356Box);
    romance356Mount(_romance356Box, function () { fdrHome(B, tab); });
  }
  /* v3.64 成家这一步卡紧挨心里有个人之后；模块未拼入时页面照常。 */
  if (typeof marry364Mount === 'function') {
    var _marry364Box = document.createElement('div');
    B.appendChild(_marry364Box);
    marry364Mount(_marry364Box, function () { fdrHome(B, tab); });
  }
}

/* ================= 页签五：私人团队 ================= */
function _fdrTabTeam(B, tab) {
  var o = _fdrLifeOverview();
  if (!o) { B.innerHTML = _fdrPlaceholder('私人团队'); return; }
  var h = _fdrKpiRow([
    ['团队每月工资', _fdrMoney(o.teamMonthlyYuan), '每月 1 日从个人账户扣'],
    ['身边人齐整度', (o.teamScore == null ? '—' : o.teamScore), '人越齐、越得力，日子越省心'],
    ['社交评价', (o.socialScore == null ? '—' : o.socialScore), '客人来了有人接待，面子上也过得去'],
    ['个人银行余额', _fdrMoney(o.bankYuan), '工资都从这里出']
  ]);
  h += '<div style="display:flex;flex-wrap:wrap;gap:12px">' + (o.team || []).map(function (t) {
    var c = '<div class="miniCard glass" style="flex:1 1 300px;min-width:280px">';
    c += '<h4>' + _fdrEsc(t.roleName) + (t.member ? ' <span class="pill">' + _fdrEsc(t.member.name) + ' · ' + _fdrEsc(t.member.tierName) + '</span>' : ' <span class="pill warn">还没请</span>') + '</h4>';
    if (t.desc) c += '<div class="cpNote">' + _fdrEsc(t.desc) + '</div>';
    if (t.member) {
      c += _fdrKv('每月工资', _fdrMoney(t.member.salaryYuan)) +
        _fdrKv('请来的日子', _fdrUiDate(t.member.hireDay)) +
        '<div style="margin-top:8px"><button class="actBtn" data-fdr-act="fire-team" data-fdr-id="' + _fdrEsc(t.roleId) +
        '" data-fdr-name="' + _fdrEsc(t.roleName + t.member.name) + '">辞了，补偿一个月工资</button></div>';
    } else {
      c += '<div style="margin-top:8px">' + (t.salaryOptions || []).map(function (s) {
        return '<button class="actBtn" data-fdr-act="hire-team" data-fdr-id="' + _fdrEsc(t.roleId) + '" data-fdr-tier="' + _fdrEsc(s.tier) +
          '" data-fdr-name="' + _fdrEsc(s.tierName + t.roleName) + '">请' + _fdrEsc(s.tierName) + '的 · 月薪 ' + _fdrMoney(s.salaryYuan) + '</button> ';
      }).join('') + '</div><div class="cpNote">请人要付一个月工资的中介费，往后每月工资从个人账户出。</div>';
    }
    return c + '</div>';
  }).join('') + '</div>';
  B.innerHTML = h;
}

/* ================= 页签六：财富传承 ================= */
function _fdrTabLegacy(B, tab) {
  var o = _fdrLifeOverview();
  if (!o) { B.innerHTML = _fdrPlaceholder('财富传承'); return; }
  var h = _fdrKpiRow([
    ['你和家族的持股', (o.combinedPct == null ? '—' : o.combinedPct + '<small> %</small>'), '你 ' + o.founderPct + '% · 家族 ' + o.familyPct + '%，守住 51% 才算控股'],
    ['信托里的钱', o.trust ? _fdrMoney(o.trust.balanceYuan) : '还没设立', o.trust ? '受保护着，每年分给家人' : '设立后不能随意取回'],
    ['今年赠与免税额度还剩', _fdrMoney(o.giftExemptLeftYuan), '超出的部分按 3% 缴税'],
    ['遗嘱', o.will ? '已立好' : '还没立', o.will ? '配偶 ' + o.will.spousePct + '% · 子女 ' + o.will.childrenPct + '% · 慈善 ' + o.will.charityPct + '%' : '身后事早点安排明白']
  ]);

  h += '<div class="miniCard glass"><h4>遗嘱</h4>' +
    '<div class="cpNote">' + (o.will
      ? '现在这份是' + _fdrUiDate(o.will.day) + '立的：配偶 ' + o.will.spousePct + '%、子女 ' + o.will.childrenPct + '%、慈善 ' + o.will.charityPct + '%。想改就重新写，律师费 ' + _fdrMoney(o.willFeeYuan) + '。'
      : '把身后的家业怎么分写清楚，家里人才不会乱。配偶、子女、慈善三份加起来要正好 100%，律师费 ' + _fdrMoney(o.willFeeYuan) + ' 从个人账户出。') + '</div>' +
    '<div style="margin-top:8px">配偶 <input id="fdrWillSpouse" type="number" min="0" max="100" step="5" placeholder="%" style="width:64px;padding:6px;font-size:13px"> % ' +
    '子女 <input id="fdrWillChildren" type="number" min="0" max="100" step="5" placeholder="%" style="width:64px;padding:6px;font-size:13px"> % ' +
    '慈善 <input id="fdrWillCharity" type="number" min="0" max="100" step="5" placeholder="%" style="width:64px;padding:6px;font-size:13px"> % ' +
    '<button class="actBtn blue" data-fdr-act="set-will">' + (o.will ? '改遗嘱' : '立遗嘱') + '</button></div></div>';

  var giftRows = (o.gifts || []).slice().reverse().map(function (g) {
    return '<tr><td>' + _fdrUiDate(g.day) + '</td><td>赠与' + _fdrEsc(g.to) + '</td>' +
      '<td class="r">' + _fdrMoney(-Math.abs(g.amountYuan || 0)) + '</td>' +
      '<td>' + (g.taxYuan ? '缴税 ' + _fdrMoney(g.taxYuan) : '免税额度内') + '</td></tr>';
  }).join('');
  h += '<div class="miniCard glass"><h4>赠与家人</h4>' +
    '<div class="cpNote">给子女或父母的钱，每年 ' + _fdrMoney(o.giftExemptYearYuan) + ' 以内免税，超出的部分按 3% 缴税，都从个人账户出。</div>' +
    '<div style="margin-top:8px"><select id="fdrGiftTo" style="padding:6px;font-size:13px"><option value="children">给子女</option><option value="parents">给父母</option></select> ' +
    '<input id="fdrGiftAmount" type="number" min="0" step="10000" placeholder="金额（元）" style="width:130px;padding:6px;font-size:13px"> ' +
    '<button class="actBtn blue" data-fdr-act="gift">赠与</button></div>' +
    (giftRows ? '<table class="pl"><tr><th>日期</th><th>给了谁</th><th class="r">金额</th><th>税</th></tr>' + giftRows + '</table>'
      : '<div class="cpNote">还没赠与过家人什么。</div>') + '</div>';

  h += '<div class="miniCard glass"><h4>家族信托</h4>' +
    (o.trust
      ? _fdrKv('信托里有', _fdrMoney(o.trust.balanceYuan)) +
        _fdrKv('设立的日子', _fdrUiDate(o.trust.setupDay)) +
        _fdrKv('每月管理费', _fdrMoney(o.trust.feeMonthlyYuan)) +
        _fdrKv('已经分给家人', _fdrMoney(o.trust.distributedYuan)) +
        (o.trust.divInYuan > 0 ? _fdrKv('家族分红进信托累计', _fdrMoney(o.trust.divInYuan)) : '') +
        '<div class="cpNote">这笔钱受保护，不能随意取回；每年按余额的 4% 分给家人，细水长流。</div>'
      : '<div class="cpNote">把一笔钱放进家族信托，它就受保护了——不能随意取回，每年按余额的 4% 分给家人。至少划入 ' +
        _fdrMoney(o.trustMinYuan) + '，设立费 ' + _fdrMoney(o.trustSetupFeeYuan) + '，都从个人账户出。</div>' +
        '<div style="margin-top:8px"><input id="fdrTrustAmount" type="number" min="0" step="100000" placeholder="划入金额（元）" style="width:150px;padding:6px;font-size:13px"> ' +
        '<button class="actBtn blue" data-fdr-act="setup-trust">设立家族信托</button></div>') +
    '</div>';

  h += '<div class="miniCard glass"><h4>家族持股</h4>' +
    '<div class="cpNote">把你名下的一部分股份转到家族成员名下，家业慢慢交到自家人手里。你和家族合计守住 51%，公司就还是自家说了算。现在你 ' +
    o.founderPct + '%、家族 ' + o.familyPct + '%。公司分红时，家族那份单独走账，不进你的个人账户' +
    (o.trust ? '，直接进家族信托受保护着' : '，进家族账户单独留着') + '。</div>' +
    (o.familyDiv && (o.familyDiv.totalYuan > 0 || o.familyPct > 0)
      ? _fdrKv('家族分红累计到账', _fdrMoney(o.familyDiv.totalYuan)) +
        (o.familyDiv.trustInYuan > 0 ? _fdrKv('其中进了家族信托', _fdrMoney(o.familyDiv.trustInYuan)) : '') +
        (o.familyDiv.accountYuan > 0 ? _fdrKv('家族账户里留着', _fdrMoney(o.familyDiv.accountYuan)) : '')
      : '') +
    '<div style="margin-top:8px">转 <input id="fdrFamilyPct" type="number" min="0" step="1" placeholder="百分点" style="width:76px;padding:6px;font-size:13px"> 个百分点到家族名下 ' +
    '<button class="actBtn" data-fdr-act="transfer-family-equity">划转</button></div></div>';

  // v2.60 传承深化：接班人培养 / 宪章复盘 / 资产配置（founder2.js 卡片）
  if (typeof fdr2SuccessionHTML === 'function') { try { h += fdr2SuccessionHTML(); } catch (e) {} }

  B.innerHTML = h;
}

/* ================= 页签：名声与家族（v2.44） ================= */
function _fdrTabBrandFamily(B, tab) {
  var o = _fdrLifeOverview();
  if (!o || !o.brand) { B.innerHTML = _fdrPlaceholder('名声与家族'); return; }
  var brand = o.brand, charity = o.charity || {}, office = o.familyOffice || {};
  var h = _fdrKpiRow([
    ['形象分', brand.imageScore + '<small> 分</small>', '关注你的人约 ' + (brand.followers || 0).toLocaleString('zh-CN')],
    ['这些年捐出去的', _fdrMoney(charity.totalYuan), charity.monthlyYuan ? '公益项目每月贴补 ' + _fdrMoney(charity.monthlyYuan) : '还没办公益项目'],
    ['家族办公室', office.established ? _fdrEsc(office.tierName) : '还没办', office.established ? '每月管理费 ' + _fdrMoney(office.monthlyYuan) : '家里几本账还靠自己盯'],
    ['个人银行余额', _fdrMoney(o.bankYuan), '这一页花的都是自己的钱']
  ]);

  /* 个人品牌 */
  h += '<div class="miniCard glass"><h4>你在外面的样子</h4>' +
    _fdrKv('形象分', brand.imageScore + ' 分') +
    _fdrKv('关注你的人', (brand.followers || 0).toLocaleString('zh-CN')) +
    _fdrKv('账号', _fdrEsc(brand.accountName) + (brand.accountMonthlyYuan ? ' · 每月 ' + _fdrMoney(brand.accountMonthlyYuan) : '')) +
    '<div class="cpNote">' + _fdrEsc(brand.impactText) + '露面花的都是个人账户的钱；演讲有出场费，扣了税进个人账户。</div>' +
    (brand.crisis ? '<div class="cpNote" style="color:#FF9A8A">' + _fdrEsc(brand.crisis.note) + '。先把话说清，再露面不迟。</div>' +
      '<div style="margin-top:8px">' + (brand.repairOptions || []).map(function (r) {
        return '<button class="actBtn blue" data-fdr-act="repair-brand" data-fdr-id="' + _fdrEsc(r.id) + '">' + _fdrEsc(r.name) + ' · ' + _fdrMoney(r.costYuan) + '</button> ';
      }).join('') + '</div>' : '') +
    '</div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px">' + (brand.activities || []).map(function (a) {
      return _fdrLifeOptionCard({ id: a.id, name: a.name, desc: a.desc, current: false }, 'brand-activity', a.waitDays ? '再等 ' + a.waitDays + ' 天' : '去一趟',
        _fdrKv('要花', _fdrMoney(a.costYuan)));
    }).join('') + '</div>' +
    '<div class="miniCard glass"><h4>你的账号</h4><div style="margin-top:8px">' +
    (brand.accountOptions || []).map(function (a) {
      return '<button class="actBtn' + (a.current ? ' blue' : '') + '" data-fdr-act="set-brand-account" data-fdr-id="' + _fdrEsc(a.id) + '">' +
        _fdrEsc(a.name) + (a.monthlyYuan ? ' · 每月 ' + _fdrMoney(a.monthlyYuan) : '') + '</button> ';
    }).join('') + '</div><div class="cpNote">账号做得好，关注你的人慢慢多，印象也慢慢好；停了就清净些，印象慢慢回到平平常常。</div></div>';

  /* 慈善公益 */
  h += '<div class="miniCard glass"><h4>慈善公益</h4>' +
    _fdrKv('今年捐了', _fdrMoney(charity.yearDonatedYuan)) +
    _fdrKv('今年还能抵扣的额度', _fdrMoney(charity.deductLeftYuan)) +
    (charity.pendingRefundYuan ? _fdrKv('明年 3 月汇算约退税', _fdrMoney(charity.pendingRefundYuan)) : '') +
    '<div class="cpNote">以个人名义捐的钱，每年不超过年工资三成的部分能在个人所得税里抵扣，省下的税明年 3 月汇算时退回个人账户。捐的都是自己的钱，公司账不动。</div>' +
    '<div style="margin-top:8px"><input id="fdrDonateAmount2" type="number" min="0" step="10000" placeholder="捐多少（元）" style="width:140px;padding:6px;font-size:13px"> ' +
    '<button class="actBtn blue" data-fdr-act="donate2">捐出去</button></div></div>' +
    '<div style="display:flex;flex-wrap:wrap;gap:12px">' + (charity.projects || []).map(function (p) {
      var c = '<div class="miniCard glass" style="flex:1 1 280px;min-width:260px">';
      c += '<h4>' + _fdrEsc(p.name) + (p.active ? ' <span class="pill">在办</span>' : '') + '</h4>';
      c += '<div class="cpNote">' + _fdrEsc(p.desc) + '</div>';
      c += _fdrKv('办起来先花', _fdrMoney(p.setupYuan)) + _fdrKv('每月贴补', _fdrMoney(p.monthlyYuan));
      if (p.started) c += _fdrKv('已经帮到', p.helped.toLocaleString('zh-CN') + ' ' + _fdrEsc(p.unitName) + ' · 办了 ' + p.months + ' 个月');
      c += '<div style="margin-top:8px">' + (p.active
        ? '<button class="actBtn" data-fdr-act="stop-charity-project" data-fdr-id="' + _fdrEsc(p.id) + '" data-fdr-name="' + _fdrEsc(p.name) + '">停了，每月少贴 ' + _fdrMoney(p.monthlyYuan) + '</button>'
        : '<button class="actBtn blue" data-fdr-act="start-charity-project" data-fdr-id="' + _fdrEsc(p.id) + '" data-fdr-name="' + _fdrEsc(p.name) + '">办起来</button>') + '</div>';
      return c + '</div>';
    }).join('') + '</div>';

  /* 家族办公室 */
  var cons = office.consolidated || {};
  h += '<div class="miniCard glass"><h4>家族的家底，一处看全</h4>' +
    _fdrKv('个人银行余额', _fdrMoney(cons.bankYuan)) +
    _fdrKv('名下资产', _fdrMoney(cons.assetsYuan)) +
    _fdrKv('家族信托里', _fdrMoney(cons.trustYuan)) +
    _fdrKv('家族账户里', _fdrMoney(cons.familyAccountYuan)) +
    _fdrKv('家族储备', _fdrMoney(cons.reserveYuan)) +
    _fdrKv('欠着的钱', _fdrMoney(cons.debtYuan)) +
    _fdrKv('现金类的家底净剩', _fdrMoney(cons.netYuan)) +
    _fdrKv('你和家族的股份', (cons.combinedPct == null ? '—' : cons.combinedPct + '%') +
      (cons.equityValueYuan != null ? ' · 约值 ' + _fdrMoney(cons.equityValueYuan) + '（单列，不和上面的现金重复算）' : '')) +
    '</div>';
  if (!office.established) {
    h += '<div class="miniCard glass"><h4>家族办公室</h4><div class="cpNote">请一小班人专门打理家族的账、信托和传承，管理费从个人账户出。还没办的时候，每月不花这份钱。</div></div>' +
      '<div style="display:flex;flex-wrap:wrap;gap:12px">' + (office.tierOptions || []).map(function (t) {
        return _fdrLifeOptionCard({ id: t.id, name: t.name, desc: t.desc, current: false }, 'setup-family-office', '办这个',
          _fdrKv('办起来先花', _fdrMoney(t.setupYuan)) + _fdrKv('每月管理费', _fdrMoney(t.monthlyYuan)));
      }).join('') + '</div>';
  } else {
    h += '<div class="miniCard glass"><h4>家族办公室 · ' + _fdrEsc(office.tierName) + '</h4>' +
      _fdrKv('每月管理费', _fdrMoney(office.monthlyYuan)) +
      _fdrKv('这些年付的管理费', _fdrMoney(office.feesPaidYuan)) +
      '<div style="margin-top:8px">' + (office.tierOptions || []).filter(function (t) { return !t.current; }).map(function (t) {
        return '<button class="actBtn" data-fdr-act="setup-family-office" data-fdr-id="' + _fdrEsc(t.id) + '">扩成' + _fdrEsc(t.name) + ' · 每月 ' + _fdrMoney(t.monthlyYuan) + '</button> ';
      }).join('') + '</div></div>';
    h += '<div class="miniCard glass"><h4>家里人分工</h4><div class="cpNote">谁管家族财务、谁盯公益、谁往后接班，先分清。配偶管家族财务，管理费省一成。</div>' +
      (office.roles || []).map(function (r) {
        return '<div style="margin-top:8px"><b>' + _fdrEsc(r.name) + '</b>' + (r.roleName ? ' · ' + _fdrEsc(r.roleName) : ' · 还没分工') + '<br>' +
          (office.roleOptions || []).map(function (opt) {
            return '<button class="actBtn' + (opt.id === r.role ? ' blue' : '') + '" data-fdr-act="assign-family-role" data-fdr-id="' + _fdrEsc(r.memberId) +
              '" data-fdr-role="' + _fdrEsc(opt.id) + '">' + _fdrEsc(opt.name) + '</button> ';
          }).join('') + '</div>';
      }).join('') + '</div>';
    var ch = office.charter;
    h += '<div class="miniCard glass"><h4>家族宪章</h4>' +
      '<div class="cpNote">' + (ch
        ? '现在的规矩：每年从个人收入里留存 ' + ch.reservePct + '% 进家族储备' +
          (ch.charityAnnualYuan ? '，每年拿 ' + _fdrMoney(ch.charityAnnualYuan) + ' 做公益' : '') +
          '。每年 1 月照规矩从个人账户划钱，不动公司现金。改规矩律师费 ' + _fdrMoney(office.charterFeeYuan) + '。'
        : '把规矩写下来：每年留存多少进家族储备、每年拿多少做公益、接班人选先定谁。每年 1 月照规矩从个人账户划钱，不动公司现金。律师费 ' + _fdrMoney(office.charterFeeYuan) + '。') + '</div>' +
      '<div style="margin-top:8px">每年留存 <input id="fdrCharterReserve" type="number" min="0" max="50" step="5" placeholder="%" style="width:64px;padding:6px;font-size:13px"> % ' +
      '每年公益 <input id="fdrCharterCharity" type="number" min="0" step="10000" placeholder="元" style="width:110px;padding:6px;font-size:13px"> ' +
      '<button class="actBtn blue" data-fdr-act="set-family-charter">' + (ch ? '改宪章' : '立宪章') + '</button></div></div>';
  }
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
      /* 代行日志翻看哪一类（v2.66）：只换这一页的看法，
       * 不动手、不动账，逻辑层没拼入时也只是重看一遍。 */
      if (act === 'succ-delegate-log-filter') {
        try {
          if (typeof fdr2SetDelegateLogFilter === 'function') {
            fdr2SetDelegateLogFilter(id);
          }
        } catch (e) {}
        fdrHome(B, tab);
        return;
      }
      /* 确认记录导出一份留底（v2.68）：只把抄好的那一
       * 份摆出来供整段复制，不花钱、不改记录；收起也
       * 只是不再摆，留档照旧。 */
      if (act === 'succ-major-export' || act === 'succ-major-export-hide') {
        try {
          if (typeof fdr2ShowMajorConfirmExport === 'function') {
            var exp = fdr2ShowMajorConfirmExport(
              act === 'succ-major-export-hide' ? 'hide' : id);
            if (exp && exp.note) _fdrToast(exp.note);
            if (exp && !exp.ok && exp.reason) _fdrToast(exp.reason);
          }
        } catch (e) {}
        fdrHome(B, tab);
        return;
      }
      /* 确认记录存成一份文件带走（v2.69）：表格/文字
       * 两种，文件名带日子；不花钱、不改记录。存不了
       * 就明说，请整段复制留底。 */
      if (act === 'succ-major-download') {
        try {
          if (typeof fdr2DownloadMajorConfirm === 'function') {
            var dl = fdr2DownloadMajorConfirm(id);
            if (dl && dl.ok && dl.note) _fdrToast(dl.note);
            if (dl && !dl.ok && dl.reason) _fdrToast(dl.reason);
          } else {
            _fdrToast('眼下存不了文件，先把确认记录整段复制留底。');
          }
        } catch (e) {
          _fdrToast('眼下存不了文件，先把确认记录整段复制留底。');
        }
        fdrHome(B, tab);
        return;
      }
      /* 进屋装修：打开这套房的全屏布置画面，摆法与价钱在
       * 里面说清；商铺、已售、出售中、租赁中会在里面明说。 */
      if (act === 'home-decor') {
        var opened = false;
        try {
          if (typeof openHomeDecor3D === 'function') opened = openHomeDecor3D(id);
        } catch (e) { opened = false; }
        if (!opened && typeof openHomeDecor3D !== 'function') {
          _fdrToast('这边的事还没准备好，稍后再来');
        }
        return;
      }
      if (!_fdrNeedMut(B, tab)) return;
      var m = _fdrMut();

      if (act === 'bonus') {
        _fdrDo(B, tab, function () { return m.bonus(); }, '年终奖申请递上去了');
      } else if (act === 'sell-equity') {
        var inp = B.querySelector ? B.querySelector('#fdrEquityPct') : null;
        var pct = inp ? _fdrNum(inp.value) : null;
        if (pct == null || pct <= 0) { _fdrToast('先填要卖几个百分点'); return; }
        if (!_fdrConfirm('卖掉 ' + pct + ' 个百分点的股份？钱进个人账户，持股和话语权都会变少。')) return;
        /* v2.65：退居二线时股权变动先拦下请老板确认，亲手点确认才卖 */
        _fdrDo(B, tab, function () {
          var r = m.sellEquity(pct);
          if (r && !r.ok && r.needFounderConfirm &&
              _fdrConfirm((r.reason || '这件大事得等老板亲自拍板。') + '\n\n你确认亲手拍板卖这部分股份吗？'))
            r = m.sellEquity(pct, { founderConfirmed: true });
          return r;
        }, '股权卖出去了，钱进了个人账户');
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
      } else if (act === 'set-housing') {
        if (!_fdrConfirm('家里换成「' + name + '」？花的是个人账户的钱，往后每月的打理费也会变。')) return;
        _fdrDo(B, tab, function () { return m.setHousing(id); }, '家里换好了');
      } else if (act === 'set-education') {
        _fdrDo(B, tab, function () { return m.setFamily({ education: id }); }, '孩子的学校安排好了');
      } else if (act === 'set-medical') {
        _fdrDo(B, tab, function () { return m.setFamily({ medical: id }); }, '家里的医疗安排好了');
      } else if (act === 'travel') {
        _fdrDo(B, tab, function () { return m.travel(id); }, '出去走走，回来精神好');
      } else if (act === 'social') {
        _fdrDo(B, tab, function () { return m.social(id); }, '圈子里又多了几个朋友');
      } else if (act === 'hobby') {
        _fdrDo(B, tab, function () { return m.hobby(id); }, '自己的日子也得过好');
      } else if (act === 'hire-team') {
        var tier = btn.getAttribute('data-fdr-tier') || 'normal';
        _fdrDo(B, tab, function () { return m.hireTeam(id, tier); }, '人请来了');
      } else if (act === 'fire-team') {
        if (!_fdrConfirm('把' + name + '辞了？要付一个月工资的补偿金，从个人账户出。')) return;
        _fdrDo(B, tab, function () { return m.fireTeam(id); }, '补偿金付清了');
      } else if (act === 'set-will') {
        var spInp = B.querySelector ? B.querySelector('#fdrWillSpouse') : null;
        var chInp = B.querySelector ? B.querySelector('#fdrWillChildren') : null;
        var caInp = B.querySelector ? B.querySelector('#fdrWillCharity') : null;
        var sp = spInp ? _fdrNum(spInp.value) : null;
        var ch = chInp ? _fdrNum(chInp.value) : null;
        var ca = caInp ? _fdrNum(caInp.value) : null;
        if (sp == null || ch == null || ca == null) { _fdrToast('配偶、子女、慈善三份比例都填上，加起来正好 100%'); return; }
        _fdrDo(B, tab, function () { return m.setWill(sp, ch, ca); }, '遗嘱落笔了，身后事安排明白');
      } else if (act === 'gift') {
        var toSel = B.querySelector ? B.querySelector('#fdrGiftTo') : null;
        var amtInp = B.querySelector ? B.querySelector('#fdrGiftAmount') : null;
        var giftAmt = amtInp ? _fdrNum(amtInp.value) : null;
        if (giftAmt == null || giftAmt <= 0) { _fdrToast('先填要赠与多少钱'); return; }
        if (!_fdrConfirm('赠与家人 ' + _fdrMoney(giftAmt) + '？从个人账户出，超出今年免税额度的部分要缴 3% 的税。')) return;
        _fdrDo(B, tab, function () { return m.gift(toSel ? toSel.value : 'children', giftAmt); }, '赠与家人了');
      } else if (act === 'setup-trust') {
        var trustInp = B.querySelector ? B.querySelector('#fdrTrustAmount') : null;
        var trustAmt = trustInp ? _fdrNum(trustInp.value) : null;
        if (trustAmt == null || trustAmt <= 0) { _fdrToast('先填要划入信托多少钱'); return; }
        if (!_fdrConfirm('设立家族信托，划入 ' + _fdrMoney(trustAmt) + '？这笔钱从此受保护，不能随意取回，每年分给家人。')) return;
        _fdrDo(B, tab, function () { return m.setupTrust(trustAmt); }, '家族信托设立好了');
      } else if (act === 'set-edu-path') {
        _fdrDo(B, tab, function () { return m.setEduPath(id, btn.getAttribute('data-fdr-path')); }, '读书的路定下了');
      } else if (act === 'set-career') {
        _fdrDo(B, tab, function () { return m.setMemberCareer(id, btn.getAttribute('data-fdr-career')); }, '往后的路定下了');
      } else if (act === 'resolve-social') {
        _fdrDo(B, tab, function () { return m.resolveSocialEvent(id, btn.getAttribute('data-fdr-choice')); }, '这件事有着落了');
      } else if (act === 'health-checkup') {
        _fdrDo(B, tab, function () { return m.healthCheckup(id); }, '体检做完了');
      } else if (act === 'set-doctor') {
        _fdrDo(B, tab, function () { return m.setPrivateDoctor(id); }, '安排好了');
      } else if (act === 'set-routine') {
        _fdrDo(B, tab, function () { return m.setRoutine(id); }, '作息改好了');
      } else if (act === 'donate') {
        var donInp = B.querySelector ? B.querySelector('#fdrDonateAmount') : null;
        var donAmt = donInp ? _fdrNum(donInp.value) : null;
        if (donAmt == null || donAmt <= 0) { _fdrToast('先填要捐多少钱'); return; }
        if (!_fdrConfirm('以个人名义捐 ' + _fdrMoney(donAmt) + ' 做慈善？从个人账户出。')) return;
        _fdrDo(B, tab, function () { return m.donate(donAmt); }, '捐出去了，名声立在明处');
      } else if (act === 'brand-activity') {
        _fdrDo(B, tab, function () { return m.brandActivity(id); }, '露面做完了');
      } else if (act === 'set-brand-account') {
        _fdrDo(B, tab, function () { return m.setBrandAccount(id); }, '账号安排好了');
      } else if (act === 'repair-brand') {
        _fdrDo(B, tab, function () { return m.repairBrand(id); }, '话说清了');
      } else if (act === 'donate2') {
        var don2Inp = B.querySelector ? B.querySelector('#fdrDonateAmount2') : null;
        var don2Amt = don2Inp ? _fdrNum(don2Inp.value) : null;
        if (don2Amt == null || don2Amt <= 0) { _fdrToast('先填要捐多少钱'); return; }
        if (!_fdrConfirm('以个人名义捐 ' + _fdrMoney(don2Amt) + '？从个人账户出，能抵扣的部分明年 3 月汇算退税。')) return;
        _fdrDo(B, tab, function () { return m.donate(don2Amt); }, '捐出去了，名声立在明处');
      } else if (act === 'start-charity-project') {
        if (!_fdrConfirm('把「' + name + '」办起来？先花一笔自己的钱，往后每月还要贴补。')) return;
        _fdrDo(B, tab, function () { return m.startCharityProject(id); }, '公益项目办起来了');
      } else if (act === 'stop-charity-project') {
        if (!_fdrConfirm('把「' + name + '」停了？每月不用再贴钱，帮过的人难免念叨。')) return;
        _fdrDo(B, tab, function () { return m.stopCharityProject(id); }, '停了');
      } else if (act === 'setup-family-office') {
        if (!_fdrConfirm('把家族办公室办起来？设立费和每月管理费都从个人账户出。')) return;
        _fdrDo(B, tab, function () { return m.setupFamilyOffice(id); }, '家族办公室办起来了');
      } else if (act === 'assign-family-role') {
        _fdrDo(B, tab, function () { return m.assignFamilyRole(id, btn.getAttribute('data-fdr-role')); }, '分工定下了');
      } else if (act === 'set-family-charter') {
        var resInp = B.querySelector ? B.querySelector('#fdrCharterReserve') : null;
        var chaInp = B.querySelector ? B.querySelector('#fdrCharterCharity') : null;
        var resPct = resInp ? _fdrNum(resInp.value) : null;
        var chaAmt = chaInp ? _fdrNum(chaInp.value) : null;
        if (resPct == null && chaAmt == null) { _fdrToast('先填每年留存比例或每年公益的钱'); return; }
        _fdrDo(B, tab, function () {
          return m.setFamilyCharter({ reservePct: resPct == null ? undefined : resPct, charityAnnualYuan: chaAmt == null ? undefined : chaAmt });
        }, '家族宪章落笔了');
      } else if (act === 'transfer-family-equity') {
        var famInp = B.querySelector ? B.querySelector('#fdrFamilyPct') : null;
        var famPct = famInp ? _fdrNum(famInp.value) : null;
        if (famPct == null || famPct <= 0) { _fdrToast('先填要转几个百分点到家族名下'); return; }
        if (!_fdrConfirm('把 ' + famPct + ' 个百分点股份转到家族成员名下？你和家族合计守住 51%，公司还是自家说了算。')) return;
        /* v2.65：退居二线时股权变动先拦下请老板确认，亲手点确认才转 */
        _fdrDo(B, tab, function () {
          var r = m.transferFamilyEquity(famPct);
          if (r && !r.ok && r.needFounderConfirm &&
              _fdrConfirm((r.reason || '这件大事得等老板亲自拍板。') + '\n\n你确认亲手拍板转这部分股份吗？'))
            r = m.transferFamilyEquity(famPct, { founderConfirmed: true });
          return r;
        }, '股份转到家族名下了');
      } else if (act === 'succ-start-plan') {
        _fdrDo(B, tab, function () { return m.startSuccessionPlan(); }, '培养计划定下了');
      } else if (act === 'succ-enroll') {
        _fdrDo(B, tab, function () { return m.enrollSuccessor(id); }, '进培养名单了');
      } else if (act === 'succ-rotation') {
        _fdrDo(B, tab, function () { return m.startRotation(id); }, '轮岗开始了');
      } else if (act === 'succ-assess') {
        _fdrDo(B, tab, function () { return m.assessSuccessor(id); }, '考核定级完了');
      } else if (act === 'succ-planb') {
        var whoSel = B.querySelector ? B.querySelector('#fdrSuccPlanBWho') : null;
        var trigInp = B.querySelector ? B.querySelector('#fdrSuccPlanBTrigger') : null;
        var trig = trigInp ? String(trigInp.value || '').trim() : '';
        if (!whoSel || !whoSel.value) { _fdrToast('先挑托付的人'); return; }
        if (!trig) { _fdrToast('先写明什么情形下由他接手'); return; }
        _fdrDo(B, tab, function () { return m.setSuccessionPlanB(whoSel.value, trig); }, '接班预案落纸了');
      } else if (act === 'succ-charter-review') {
        _fdrDo(B, tab, function () { return m.charterReview(); }, '今年的宪章复盘做完了');
      } else if (act === 'succ-pilot-start') {
        var pilotWho = B.querySelector ? B.querySelector('#fdrPilotWho') : null;
        var pilotTarget = B.querySelector ? B.querySelector('#fdrPilotTarget') : null;
        if (!pilotWho || !pilotWho.value) { _fdrToast('先挑派去代管的人'); return; }
        if (!pilotTarget || !pilotTarget.value) { _fdrToast('先挑代管的摊子'); return; }
        _fdrDo(B, tab, function () { return m.startSuccessionPilot(pilotWho.value, pilotTarget.value); }, '代管试点开始了');
      } else if (act === 'succ-pilot-stop') {
        _fdrDo(B, tab, function () { return m.stopSuccessionPilot(id); }, '代管试点叫停了');
      } else if (act === 'succ-pilot-renew') {
        _fdrDo(B, tab, function () { return m.renewSuccessionPilot(id); }, '下一期代管开始了');
      } else if (act === 'succ-board-eval') {
        _fdrDo(B, tab, function () { return m.boardEvalSuccessor(id); }, '评估结论出来了');
      } else if (act === 'succ-family-meeting') {
        _fdrDo(B, tab, function () { return m.holdFamilyMeeting(); }, '家族会议开完了');
      } else if (act === 'succ-alloc-target') {
        var acInp = B.querySelector ? B.querySelector('#fdrAllocCash') : null;
        var asInp = B.querySelector ? B.querySelector('#fdrAllocSteady') : null;
        var agInp = B.querySelector ? B.querySelector('#fdrAllocGrowth') : null;
        var ac = acInp ? _fdrNum(acInp.value) : null;
        var asv = asInp ? _fdrNum(asInp.value) : null;
        var ag = agInp ? _fdrNum(agInp.value) : null;
        if (ac == null || asv == null || ag == null) { _fdrToast('现金、稳健、进取三份比例都填上，加起来正好 100%'); return; }
        _fdrDo(B, tab, function () { return m.setAllocTarget({ cash: ac, steady: asv, growth: ag }); }, '目标配置定下了');
      } else if (act === 'succ-rebalance') {
        _fdrDo(B, tab, function () { return m.rebalance(); }, '按目标调完仓了');
      } else if (act === 'succ-appoint') {
        var roleId = btn.getAttribute('data-fdr-role');
        if (!_fdrConfirm('正式任命他？交接仪式费从个人账户出，交接期满才正式在任。')) return;
        _fdrDo(B, tab, function () { return m.appointSuccessor(id, roleId); }, '交接开始了');
      } else if (act === 'succ-revoke-appointment') {
        if (!_fdrConfirm('撤销这次任命？文书费从个人账户出，已花的交接仪式费不退，隔 90 天才能再任命。')) return;
        _fdrDo(B, tab, function () { return m.revokeSuccessorAppointment(); }, '任命撤销了');
      } else if (act === 'succ-backstage-on') {
        if (!_fdrConfirm('退居二线？日常决策由接班人代行，你只看大事，精力慢慢养回来。随时可以恢复亲政。')) return;
        _fdrDo(B, tab, function () { return m.setFounderBackstage(true); }, '退居二线了');
      } else if (act === 'succ-backstage-off') {
        _fdrDo(B, tab, function () { return m.setFounderBackstage(false); }, '恢复亲政了');
      } else if (act === 'succ-alert-observe') {
        if (!_fdrConfirm('先定观察期？任命留着，看他定级能不能回到「可接班」，回不来再处置。')) return;
        _fdrDo(B, tab, function () { return m.resolveSuccessorAppointmentAlert('observe'); }, '观察期定下了');
      } else if (act === 'succ-alert-revoke') {
        if (!_fdrConfirm('撤销这次任命？文书费从个人账户出，已花的交接仪式费不退，隔 90 天才能再任命。')) return;
        _fdrDo(B, tab, function () { return m.resolveSuccessorAppointmentAlert('revoke'); }, '任命撤销了');
      } else if (act === 'succ-advisor-meeting') {
        if (!_fdrConfirm('开一次顾问会议？你以顾问身份把关，场地与记录费从个人账户出，也耗些精力，往后慢慢养回来。')) return;
        _fdrDo(B, tab, function () { return m.holdAdvisorMeeting(); }, '顾问会议开完了');
      } else if (act === 'succ-major-reign-record-on') {
        /* 亲政留档打开：往后亲政时办的满线大事也逐笔
         * 留档，与退居二线确认放行的分开标注。不花钱。 */
        _fdrDo(B, tab, function () {
          return m.setMajorConfirmReignRecord
            ? m.setMajorConfirmReignRecord(true)
            : { ok: false, reason: '亲政留档眼下定不了，稍后再试' };
        }, '亲政留档打开了');
      } else if (act === 'succ-major-reign-record-off') {
        _fdrDo(B, tab, function () {
          return m.setMajorConfirmReignRecord
            ? m.setMajorConfirmReignRecord(false)
            : { ok: false, reason: '亲政留档眼下定不了，稍后再试' };
        }, '亲政留档关掉了');
      } else if (act === 'succ-dismiss-delegate-notice') {
        /* 代行范围恢复的提醒看过了，亲手收起：卡上不再
         * 摆这条，留档本身还在代行日志里查得到。 */
        _fdrDo(B, tab, function () {
          return m.dismissDelegateLimitNotice
            ? m.dismissDelegateLimitNotice()
            : { ok: false, reason: '眼下没有要收起的提醒，代行照旧' };
        }, '这条提醒收起来了');
      } else if (act === 'succ-delegate-limit') {
        var limitTxt = id === 'paused' ? '暂停代行？日常事都不由他代行，等你过目，他先歇着。'
          : id === 'small' ? '只让他代行小事？稍大一点的日常事等你过目。'
          : '恢复照常代行？日常事照旧由他代行，你只看大事。';
        if (!_fdrConfirm(limitTxt + '预警解除或观察期满，自动恢复照常代行。')) return;
        _fdrDo(B, tab, function () { return m.setDelegateLimit(id); }, '代行范围定下了');
      }
    });
  });
}

FDRUI_READY = true;
