/* ================= 品牌声量与口碑（sandbox/brand-ops.js）v3.44 =================
 * 品牌营销中心再深一截：牌子眼下到底响不响、客人嘴里怎么说，
 * 摆三样读数——品牌知名度（活动账复盘投入回报、拉来多少新客，
 * 会员有多少、活跃占几成）、声量热度（竞品舆情热度、眼下几
 * 场活动在办、对手几招在跟进）、口碑走向（逐单评价评分与差
 * 评、舆情走向）。三样都从现有账面现算、确定性摆明，带字带
 * 形；哪本账不在场或还没记上数，就明说暂缺，不编结论。只看
 * 这张卡不落键、不动钱。声量只是大家对牌子的看法，不直接产
 * 生现金；真金白银仍认活动复盘与门店经营那本账，这句话不进
 * 任何一本钱账，防双计。
 * 老板亲手办两件事，同一时间只办一轮：品牌焕新宣传（真扣
 * ¥24,000，明日起管 21 天，到期后至少歇 14 天）或口碑维护
 * （真扣 ¥9,000，明日起管 14 天，到期后至少歇 10 天）；管期
 * 内不重复办。四本账一本都查不到时不收这笔钱，当场拒绝、零
 * 副作用；查到的账越多，招呼得越准。拒绝一律零副作用：现金
 * 不够、还在管期或冷却里、四账全缺，一分不动、不落键；大额
 * 过大事门。
 * 后果单一出口：办着的日子里，在办的活动借着牌子的声量招客
 * 更准一小截，焕新宣传至多多 0.4 个百分点、口碑维护至多多
 * 0.25 个百分点，只经营销活动账差额合并那一处进门
 * （brand344MergeBonus 交给活动账合并），不另开来客出口。定
 * 向主攻与市场研究也是让活动招客更准的那一截，同一批客人只
 * 算一遍：三截合算守既有总封顶 0.5 个百分点，本卡只补主攻
 * 与研究没吃满的那部分（读 mktFunnelFocusBonus 与
 * mktExpect343TrafficClaim 算已占），不双计。没办、还没到日
 * 子、已到期、或当天这家店没有活动在办时恒为零，开局与旧档
 * 零变化。
 * 状态挂 GAME.state.cross.brand344（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次亲手办才落键；旧档没
 * 有这一格照常打开。文案只写游戏世界里的事，日期一律年月
 * 日，状态带字带形，按钮不小于四十四像素，界面类名一律
 * brand344- 前缀。
 * 集成（集成组）接线点：
 *   - 本文件排在 marketing-ledger-ops.js、member-deep-ops.js、
 *     order-review-ops.js、rival-sentiment-ops.js、
 *     mkt-funnel-ops.js、mkt-expect-ops.js 之后拼入（读活动
 *     账、会员、逐单评价、竞品舆情时全守卫，先后不致命，但
 *     按此序最稳）；定向主攻与市场研究在场时自动与它们合算
 *     封顶，不在场按零算。
 *   - 品牌营销中心页在市场研究卡旁挂 brand344Mount(el) 一行
 *     （两个按钮事件在挂载里绑好）；或自摆
 *     brand344CardHTML() 后调 brand344Bind(box, 重画函数)。
 *   - 读档后调 brand344Restore(存档里的 cross.brand344，旧档
 *     传 undefined) 清洗残留、防串档；save.js 读档段照
 *     mktexpect343 那行同法加一行，即
 *       try { if (typeof brand344Restore === 'function') brand344Restore(g && g.cross ? _saveClone(g.cross.brand344) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'brand344'); } catch (e) { notePartial('domain:cross:restore-threw'); }
 *     日界可调 brand344Tick(day) 一行（到期提醒，不调也不丢
 *     账，打开卡片会补，重复调不重复记）。
 *   - 来客差额合并只接一处：marketing-ledger-ops.js 的
 *     mktLedgerTrafficBonus 末尾，在研究那一截之后、对手拖累
 *     之前并品牌这一截，即把现有的
 *       var withExpect = (typeof mktExpect343MergeBonus === 'function') ? mktExpect343MergeBonus(base, storeId, d) : base;
 *       return (typeof rivalSent338MergeBonus === 'function') ? rivalSent338MergeBonus(withExpect, storeId, d) : withExpect;
 *     改成
 *       var withExpect = (typeof mktExpect343MergeBonus === 'function') ? mktExpect343MergeBonus(base, storeId, d) : base;
 *       var withBrand = (typeof brand344MergeBonus === 'function') ? brand344MergeBonus(withExpect, storeId, d) : withExpect;
 *       return (typeof rivalSent338MergeBonus === 'function') ? rivalSent338MergeBonus(withBrand, storeId, d) : withBrand;
 *     不要在 abtest.js 的 abBrandTrafficFactor 里为本卡另加一
 *     截（定向主攻那一截照旧，品牌这一截已在活动账里与主攻、
 *     研究合算守既有总封顶）。股价那处不用改接线：声量只是
 *     看法，不进钱账。
 *   - 残差指纹登记：customer/cust2.js 的
 *     _CUST2_RESID_CROSS_KEYS 数组里加 'brand344' 一项（亲手
 *     办的次日生效，今天预读过明天需求后办，明天需求不得吃旧
 *     缓存）；本文件状态带 seq，亲手办时 seq++，指纹照既有读
 *     法自动变。
 * 入口：brand344View() 一屏读数、brand344Quote(kind) 办前算
 * 清（brand344Arrange 同义）、brand344Act(kind, opts) 亲手办
 * （brand344Refresh 焕新宣传、brand344Care 口碑维护）、
 * brand344TrafficClaim(store, day) 品牌招客认领（brand344Bonus
 * 同义）、brand344MergeBonus(活动账差额, store, day) 差额合并。 */
var _br344Params = {
  precisionCap: 0.005,   /* 与定向主攻、市场研究合算守既有总封顶 0.5 个百分点 */
  logCap: 40,
  kinds: {
    refresh: { name: '品牌焕新宣传', cost: 24000, days: 21, cooldownDays: 14, claimCap: 0.004 },
    care: { name: '口碑维护', cost: 9000, days: 14, cooldownDays: 10, claimCap: 0.0025 },
  },
};
var _br344KindIds = ['refresh', 'care'];
var _br344ReadingIds = ['awareness', 'heat', 'reputation'];
var _br344Msg = '';

function _br344Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _br344Round(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _br344BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _br344Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _br344Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _br344Money(n) { return '¥' + Math.round(_br344Num(n, -1000000000000, 1000000000000, 0)).toLocaleString('zh-CN'); }
function _br344People(n) { return Math.round(_br344Num(n, 0, 1000000000000, 0)).toLocaleString('zh-CN'); }
function _br344Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _br344Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _br344Kind(kind) {
  return (typeof kind === 'string' && _br344Params.kinds[kind]) ? kind : null;
}
function _br344Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _br344Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_br344BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _br344StoreById(id) {
  if (_br344BadId(id)) return null;
  var found = null;
  _br344Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _br344Open(s) {
  /* 白名单：只有营业中算开门（缺失状态按旧档兼容），筹备中、
   * 停业、装修等一律不招客，与生活圈/班组同一口径。 */
  return !!s && (!s.status || s.status === '营业中');
}
function _br344Pct(x, digits) {
  return _br344Round((x || 0) * 100, digits == null ? 1 : digits) + '%';
}

/* ---------- 状态：挂 cross.brand344，懒种子、坏档清洗 ---------- */
function _br344HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.brand344 && typeof GAME.state.cross.brand344 === 'object' && !Array.isArray(GAME.state.cross.brand344)); } catch (e) { return false; }
}
function _br344Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, program: null,
    stats: { runs: 0, spent: 0, refreshRuns: 0, careRuns: 0 }, log: [] };
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进来；
 * 办的日子收回界内、管期日子照办的日子与办的种类重算（存
 * 档里写的天荒地老不认），没真花够钱的一轮不认（不占管期、
 * 不挡真办、不白招客），定版读数只认三样、截断封顶。 */
function _br344Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _br344Day();
  var out = _br344Blank(0);
  out.seq = Math.round(_br344Num(st.seq, 0, 1000000000000, 0)); /* 上限远大于真办次数，免序号撞号 */
  out.engagedDay = Math.min(today, Math.round(_br344Num(st.engagedDay, 0, 100000, 0)));
  var p = (st.program && typeof st.program === 'object' && !Array.isArray(st.program))
    ? st.program : null;
  var kind = p ? _br344Kind(p.kind) : null;
  var rawStats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  var statsOk = kind && Math.round(_br344Num(rawStats.runs, 0, 100000, 0)) >= 1
    && Math.round(_br344Num(rawStats.spent, 0, 100000000, 0)) >= _br344Params.kinds[kind].cost
    && Math.round(_br344Num(kind === 'refresh' ? rawStats.refreshRuns : rawStats.careRuns, 0, 100000, 0)) >= 1;
  if (p && kind && statsOk && +p.cost >= _br344Params.kinds[kind].cost) {
    /* 安排日排到未来的自报轮次不认（不钳回今天冒充刚办的）；
     * 轮次还须与总账对得上，总账一分没记的不白招客。 */
    var arranged = (typeof p.arrangedDay === 'number' && isFinite(p.arrangedDay))
      ? Math.round(p.arrangedDay) : 0;
    if (arranged >= 1 && arranged <= today) {
      var snapshot = {};
      var rawS = (p.snapshot && typeof p.snapshot === 'object' && !Array.isArray(p.snapshot))
        ? p.snapshot : {};
      _br344ReadingIds.forEach(function (id) {
        if (typeof rawS[id] === 'string' && rawS[id]) snapshot[id] = rawS[id].slice(0, 320);
      });
      var sources = Math.round(_br344Num(p.sourcesPresent, 0, 4, 0));
      if (sources >= 1) {
        out.program = {
          id: (typeof p.id === 'string' && /^br344-\d{1,12}$/.test(p.id)) ? p.id : 'br344-1',
          kind: kind, arrangedDay: arranged,
          startDay: arranged + 1,
          untilDay: arranged + _br344Params.kinds[kind].days,
          cost: Math.round(_br344Num(p.cost, _br344Params.kinds[kind].cost, 1000000, _br344Params.kinds[kind].cost)),
          sourcesPresent: sources,
          snapshot: snapshot,
          expiredNotified: p.expiredNotified ? 1 : 0,
        };
        var m = /^br344-(\d+)$/.exec(out.program.id);
        if (m) out.seq = Math.max(out.seq, Math.round(+m[1]) || 0);
      }
    }
  }
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    runs: Math.round(_br344Num(stats.runs, 0, 100000, 0)),
    spent: Math.round(_br344Num(stats.spent, 0, 100000000, 0)),
    refreshRuns: Math.round(_br344Num(stats.refreshRuns, 0, 100000, 0)),
    careRuns: Math.round(_br344Num(stats.careRuns, 0, 100000, 0)),
  };
  out.log = (Array.isArray(st.log) ? st.log.slice(0, 400) : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _br344Params.logCap)
    .map(function (x) { return { day: Math.round(_br344Num(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 420) }; });
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _br344Peek() {
  if (!_br344HasState()) return null;
  try { return _br344Clean(JSON.parse(JSON.stringify(GAME.state.cross.brand344))); } catch (e) { return null; }
}
function _br344Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_br344HasState()) GAME.state.cross.brand344 = _br344Blank(_br344Day());
  var cleaned = _br344Clean(GAME.state.cross.brand344);
  GAME.state.cross.brand344 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 brand344，旧档传 undefined
 * 删掉残留，上一局卡上的话不带进这一局。 */
function brand344Restore(saved) {
  if (arguments.length === 0) return _br344Peek();
  _br344Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _br344Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.brand344 = cleaned;
  else delete GAME.state.cross.brand344;
  return _br344Peek();
}
function _br344Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _br344Params.logCap) st.log.length = _br344Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '品牌声量', text, '经营'); } catch (e) {}
}

/* ---------- 读现有账：活动账、会员、逐单评价、竞品舆情 ---------- */
function _br344LedgerBook() {
  var book = { present: false, reviewedCount: 0, invested: 0, incremental: 0,
    roi: null, newCustomers: 0, runningCount: 0 };
  var v = null;
  try {
    if (typeof mktLedgerView === 'function') v = mktLedgerView();
  } catch (e) { v = null; }
  if (!v || typeof v !== 'object') return book;
  var campaigns = Array.isArray(v.campaigns) ? v.campaigns : [];
  campaigns.forEach(function (c) {
    if (!c || c.status !== '复盘' || !c.attribution || typeof c.attribution !== 'object') return;
    book.reviewedCount++;
    book.invested += Math.round(_br344Num(c.attribution.totalCost, 0, 1000000000, 0));
    book.incremental += Math.round(_br344Num(c.attribution.incremental, -1000000000, 1000000000, 0));
    book.newCustomers += Math.round(_br344Num(c.attribution.newCustomers, 0, 100000000, 0));
  });
  book.runningCount = Array.isArray(v.running) ? Math.min(10000, v.running.length) : 0;
  if (book.invested > 0) book.roi = _br344Round(book.incremental / book.invested, 4);
  book.present = book.reviewedCount > 0 || book.runningCount > 0;
  return book;
}
function _br344MemberBook() {
  var book = { present: false, total: null, activeTotal: null, activeRatio: null, sleepTotal: null };
  var v = null;
  try {
    if (typeof memberDeep336View === 'function') v = memberDeep336View();
  } catch (e) { v = null; }
  var b = (v && v.book && typeof v.book === 'object') ? v.book : null;
  if (!b) return book;
  if (isFinite(+b.total) && +b.total > 0) book.total = Math.round(_br344Num(b.total, 0, 1000000000, 0));
  if (isFinite(+b.activeTotal) && b.activeTotal != null) book.activeTotal = Math.round(_br344Num(b.activeTotal, 0, 1000000000, 0));
  if (isFinite(+b.sleepTotal) && b.sleepTotal != null) book.sleepTotal = Math.round(_br344Num(b.sleepTotal, 0, 1000000000, 0));
  if (book.total && book.activeTotal != null) {
    book.activeRatio = _br344Round(Math.max(0, Math.min(1, book.activeTotal / book.total)), 4);
  }
  book.present = book.total != null;
  return book;
}
function _br344ReviewBook(today) {
  var book = { present: false, reviews: 0, goodCount: 0, badCount: 0, badPct: null, score: null };
  var rows = null;
  try {
    if (typeof orderReview336Worst === 'function') rows = orderReview336Worst(today);
  } catch (e) { rows = null; }
  if (!Array.isArray(rows)) return book;
  var scoreSum = 0;
  rows.forEach(function (r) {
    if (!r || !(+r.reviews > 0)) return;
    var rv = Math.round(_br344Num(r.reviews, 0, 100000000, 0));
    book.reviews += rv;
    book.goodCount += Math.round(_br344Num(r.goodCount, 0, 100000000, 0));
    book.badCount += Math.round(_br344Num(r.badCount, 0, 100000000, 0));
    scoreSum += _br344Num(r.score, 0, 5, 0) * rv;
  });
  if (book.reviews > 0) {
    book.badPct = _br344Round(Math.min(100, book.badCount / book.reviews * 100), 1);
    book.score = _br344Round(scoreSum / book.reviews, 2);
    book.present = true;
  }
  return book;
}
function _br344RivalBook() {
  var book = { present: false, activeCount: 0, drag: 0, heat: null, heatLabel: null,
    trend: null, trendMark: null, score: null, badPct: null };
  var v = null;
  try {
    if (typeof rivalSent338View === 'function') v = rivalSent338View();
  } catch (e) { v = null; }
  if (!v || typeof v !== 'object') return book;
  book.activeCount = Array.isArray(v.active) ? Math.min(10000, v.active.length) : 0;
  book.drag = _br344Num(v.drag, 0, 1, 0);
  var s = (v.sentiment && typeof v.sentiment === 'object') ? v.sentiment : {};
  if (s.heat != null && isFinite(+s.heat)) book.heat = Math.round(_br344Num(s.heat, 0, 999, 0));
  if (typeof s.heatLabel === 'string' && s.heatLabel && s.heatLabel !== '暂缺') book.heatLabel = s.heatLabel;
  if (typeof s.trend === 'string' && s.trend && s.trend !== '暂缺') book.trend = s.trend;
  if (typeof s.trendMark === 'string' && s.trendMark) book.trendMark = s.trendMark;
  if (s.score != null && isFinite(+s.score)) book.score = _br344Num(s.score, 0, 5, 0);
  if (s.badPct != null && isFinite(+s.badPct)) book.badPct = _br344Num(s.badPct, 0, 100, 0);
  book.present = book.heat != null || book.trend != null || book.activeCount > 0;
  return book;
}
function _br344Books() {
  var today = _br344Day();
  var books = {
    ledger: _br344LedgerBook(), member: _br344MemberBook(),
    review: _br344ReviewBook(today), rival: _br344RivalBook(),
  };
  books.sourcesPresent = ['ledger', 'member', 'review', 'rival']
    .filter(function (k) { return books[k].present; }).length;
  books.missing = [];
  if (!books.ledger.present) books.missing.push('营销活动账');
  if (!books.member.present) books.missing.push('会员账');
  if (!books.review.present) books.missing.push('逐单评价');
  if (!books.rival.present) books.missing.push('竞品舆情');
  return books;
}
/* 查到的账越多招呼得越准：焕新查满四账吃满 0.4 个百分点，
 * 只查到一本账给 0.28 个百分点；口碑维护同法，至多 0.25。 */
function _br344ClaimRaw(kind, sourcesPresent) {
  var k = _br344Kind(kind);
  if (!k) return 0;
  var n = Math.max(0, Math.min(4, Math.round(+sourcesPresent || 0)));
  if (!n) return 0;
  return _br344Round(_br344Params.kinds[k].claimCap * (0.6 + 0.4 * n / 4), 4);
}

/* ---------- 三读数：只读现账，带字带形，账缺明说暂缺 ---------- */
function _br344ReadingAwareness(books) {
  var base = { id: 'awareness', name: '品牌知名度' };
  var L = books.ledger, M = books.member;
  if (!L.present && !M.present) {
    base.present = false; base.mark = '▲'; base.headline = '暂缺';
    base.text = '营销活动账与会员账都还没记上数，牌子有多少人认暂缺；办完活动复盘、会员记上数了再看。';
    base.facts = {};
    return base;
  }
  var points = 0;
  if (L.newCustomers >= 300) points += 2; else if (L.newCustomers > 0) points += 1;
  if (L.roi != null && L.roi > 0) points += 1;
  if (L.runningCount > 0) points += 1;
  if (M.activeRatio != null && M.activeRatio >= 0.7) points += 2;
  else if (M.activeRatio != null && M.activeRatio >= 0.5) points += 1;
  if (M.total != null && M.total >= 100000) points += 1;
  base.present = true;
  base.headline = points >= 4 ? '牌子叫得响' : points >= 2 ? '有人认牌子' : '牌子还静';
  base.mark = points >= 4 ? '▲' : points >= 2 ? '●' : '○';
  var parts = [];
  if (L.present) {
    parts.push(L.reviewedCount
      ? '复盘 ' + L.reviewedCount + ' 场活动共投入 ' + _br344Money(L.invested)
        + '，扣掉本来就会来的客人后' + (L.incremental >= 0 ? '真多挣 ' : '反而亏了 ')
        + _br344Money(Math.abs(L.incremental))
        + (L.roi == null ? '' : '，回报率 ' + _br344Pct(L.roi))
        + (L.newCustomers > 0 ? '，拉来新客约 ' + _br344People(L.newCustomers) + ' 位' : '，还没拉来新客')
      : '眼下有 ' + L.runningCount + ' 场活动在办，还没复盘完的活动');
    if (L.reviewedCount && L.runningCount) parts.push('眼下另有 ' + L.runningCount + ' 场活动在办');
  } else {
    parts.push('营销活动账暂缺，活动拉来多少新客还看不到');
  }
  if (M.present) {
    parts.push('会员约 ' + _br344People(M.total) + ' 位'
      + (M.activeRatio == null ? '，活跃人数暂缺'
        : '，活跃约 ' + _br344Pct(M.activeRatio, 0))
      + (M.sleepTotal ? '，沉睡约 ' + _br344People(M.sleepTotal) + ' 位' : ''));
  } else {
    parts.push('会员账暂缺，认牌子的老客有多少还看不到');
  }
  base.text = parts.join('；') + '。';
  base.facts = {
    reviewedCount: L.reviewedCount, invested: L.invested, incremental: L.incremental,
    roi: L.roi, newCustomers: L.newCustomers, runningCount: L.runningCount,
    memberTotal: M.total, activeRatio: M.activeRatio, sleepTotal: M.sleepTotal,
  };
  return base;
}
function _br344ReadingHeat(books) {
  var base = { id: 'heat', name: '声量热度' };
  var L = books.ledger, R = books.rival;
  if (!R.present && !L.runningCount) {
    base.present = false; base.mark = '▲'; base.headline = '暂缺';
    base.text = '竞品舆情还没记上数，眼下也没有活动在办，牌子眼下热不热暂缺；把活动办起来、舆情记上数了再看。';
    base.facts = {};
    return base;
  }
  base.present = true;
  if (R.heat != null) {
    base.headline = R.heat >= 65 ? '声量很热' : R.heat >= 45 ? '声量升温' : '声量平稳';
    base.mark = R.heat >= 45 ? '▲' : '●';
  } else {
    base.headline = '活动在办，声量有动静';
    base.mark = '●';
  }
  var parts = [];
  parts.push(R.heat == null
    ? '舆情热度暂缺'
    : '舆情热度 ' + R.heat + (R.heatLabel ? '（' + R.heatLabel + '）' : ''));
  parts.push(L.runningCount
    ? '眼下有 ' + L.runningCount + ' 场活动在办，牌子在街面上露着脸'
    : '眼下没有活动在办，牌子没在街面上露脸');
  parts.push(R.activeCount
    ? '对手有 ' + R.activeCount + ' 招在跟进'
      + (R.drag > 0 ? '，约拖累来客 ' + _br344Round(R.drag * 100, 2) + ' 个百分点' : '')
    : '对手没新招，没人跟我们抢声量');
  base.text = parts.join('；') + '。';
  base.facts = {
    heat: R.heat, heatLabel: R.heatLabel, runningCount: L.runningCount,
    rivalActiveCount: R.activeCount, drag: _br344Round(R.drag, 4),
  };
  return base;
}
function _br344ReadingReputation(books) {
  var base = { id: 'reputation', name: '口碑走向' };
  var V = books.review, R = books.rival;
  if (!V.present && !R.trend) {
    base.present = false; base.mark = '▲'; base.headline = '暂缺';
    base.text = '逐单评价与竞品舆情都还没记上数，客人嘴里怎么说我们暂缺；客人留了评价再看。';
    base.facts = {};
    return base;
  }
  var score = V.score != null ? V.score : R.score;
  base.present = true;
  if (R.trend) {
    base.headline = R.trend;
    base.mark = R.trendMark || '●';
  } else {
    base.headline = score >= 4.5 ? '口碑向好' : score >= 4.0 ? '口碑平稳' : '口碑承压';
    base.mark = score >= 4.5 ? '▲' : score >= 4.0 ? '●' : '▼';
  }
  var parts = [];
  if (V.present) {
    parts.push('逐单评价约 ' + _br344People(V.reviews) + ' 条，评分约 ' + V.score + ' 分，差评约占 '
      + V.badPct + '%（' + _br344People(V.badCount) + ' 条）');
  } else {
    parts.push('逐单评价暂缺');
  }
  parts.push(R.trend
    ? '舆情那边看，口碑走向是' + R.trend
      + (R.score == null ? '' : '，评价约 ' + R.score + ' 分')
    : '竞品舆情暂缺，口碑走向只照逐单评价摆');
  base.text = parts.join('；') + '。';
  base.facts = {
    reviews: V.reviews, goodCount: V.goodCount, badCount: V.badCount,
    badPct: V.badPct, score: score, trend: R.trend,
  };
  return base;
}
function _br344Readings(books) {
  return [_br344ReadingAwareness(books), _br344ReadingHeat(books), _br344ReadingReputation(books)];
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function _br344ProgramView(st, today) {
  var p = st ? st.program : null;
  if (!p) return null;
  var cfg = _br344Params.kinds[p.kind];
  var active = today >= p.startDay && today <= p.untilDay;
  var upcoming = today < p.startDay;
  var expired = today > p.untilDay;
  var cooldownUntil = p.untilDay + cfg.cooldownDays;
  return {
    id: p.id, kind: p.kind, kindName: cfg.name, arrangedDay: p.arrangedDay,
    startDay: p.startDay, untilDay: p.untilDay, cost: p.cost,
    sourcesPresent: p.sourcesPresent, snapshot: p.snapshot,
    arrangedTxt: _br344Date(p.arrangedDay),
    startTxt: _br344Date(p.startDay), untilTxt: _br344Date(p.untilDay),
    active: active, upcoming: upcoming, expired: expired,
    daysLeft: active ? p.untilDay - today + 1 : 0,
    cooldownUntilDay: cooldownUntil,
    cooldownUntilTxt: _br344Date(cooldownUntil),
    inCooldown: expired && today <= cooldownUntil,
    claimMax: _br344ClaimRaw(p.kind, p.sourcesPresent),
    status: active ? cfg.name + '在办' : upcoming ? cfg.name + '明日起办' : cfg.name + '已办完',
    statusMark: active ? '●' : upcoming ? '○' : '■',
  };
}
function brand344View() {
  var today = _br344Day();
  var st = _br344Peek();
  var books = _br344Books();
  return {
    today: today, dateTxt: _br344Date(today), engaged: !!st,
    readings: _br344Readings(books),
    sourcesPresent: books.sourcesPresent, missing: books.missing,
    program: _br344ProgramView(st, today),
    quotes: { refresh: brand344Quote('refresh'), care: brand344Quote('care') },
    note: '声量只是大家对牌子的看法，不直接产生现金；真金白银仍认活动复盘与门店经营那本账。',
    stats: st ? st.stats : { runs: 0, spent: 0, refreshRuns: 0, careRuns: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function brand344Kpis() {
  var v = brand344View();
  var rows = v.readings.map(function (r) {
    return [r.name, r.mark + ' ' + r.headline,
      r.present ? r.text : '账还没记上数，明说暂缺'];
  });
  var p = v.program;
  rows.push(['眼下在办', p && !p.expired ? p.status : '还没办',
    p && !p.expired
      ? '管到' + p.untilTxt + '，活动招客至多多 ' + _br344Round(p.claimMax * 100, 2) + '%'
      : '焕新宣传花 ' + _br344Money(_br344Params.kinds.refresh.cost) + ' 管 21 天，口碑维护花 '
        + _br344Money(_br344Params.kinds.care.cost) + ' 管 14 天']);
  return rows;
}
function brand344Effect() {
  var v = brand344View();
  return {
    engaged: v.engaged, sourcesPresent: v.sourcesPresent,
    readings: v.readings.map(function (r) {
      return { id: r.id, present: r.present, headline: r.headline };
    }),
    program: v.program ? {
      kind: v.program.kind, active: v.program.active, upcoming: v.program.upcoming,
      expired: v.program.expired, claimMax: v.program.claimMax,
      untilDay: v.program.untilDay,
    } : null,
    trafficClaim: brand344TrafficClaim(null, v.today),
  };
}

/* ---------- 办前算清：能不能办、管到哪天、冷却到哪天 ---------- */
function brand344Quote(kind) {
  var today = _br344Day();
  var k = _br344Kind(kind);
  if (!k) {
    return { ok: false, can: false, reason: 'kind', today: today, kind: null,
      why: '这一轮要办的是品牌焕新宣传还是口碑维护，先说清再办，钱一分没动。' };
  }
  var cfg = _br344Params.kinds[k];
  var st = _br344Peek();
  var books = _br344Books();
  var p = st ? st.program : null;
  var can = true, reason = '', why = '';
  if (p && today <= p.untilDay) {
    can = false; reason = 'active';
    why = '已经在办一轮' + _br344Params.kinds[p.kind].name + '了，'
      + _br344Date(p.startDay) + '起管到' + _br344Date(p.untilDay)
      + '，同一时间只办一轮，管期内不重复办，别重复花钱。';
  } else if (p && today <= p.untilDay + _br344Params.kinds[p.kind].cooldownDays) {
    can = false; reason = 'cooldown';
    why = '上一轮' + _br344Params.kinds[p.kind].name + _br344Date(p.untilDay)
      + '办完，办完至少歇 ' + _br344Params.kinds[p.kind].cooldownDays + ' 天，'
      + _br344Date(p.untilDay + _br344Params.kinds[p.kind].cooldownDays + 1)
      + '起才能办下一轮，牌子得先静一静再招呼。';
  } else if (!books.sourcesPresent) {
    can = false; reason = 'missing';
    why = '营销活动账、会员账、逐单评价、竞品舆情四本账眼下都暂缺，一本都查不到，'
      + '这笔钱先不收；把这几本账接上、记上数了再办。';
  }
  var startDay = today + 1;
  var untilDay = today + cfg.days;
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    kind: k, kindName: cfg.name, cost: cfg.cost, days: cfg.days,
    cooldownDays: cfg.cooldownDays,
    startDay: startDay, untilDay: untilDay,
    startTxt: _br344Date(startDay), untilTxt: _br344Date(untilDay),
    sourcesPresent: books.sourcesPresent, missing: books.missing,
    claimMax: _br344ClaimRaw(k, books.sourcesPresent),
  };
}
/* 办前算清同义入口：先把这一轮安排明白再亲手办。 */
function brand344Arrange(kind) { return brand344Quote(kind); }

/* ---------- 付钱：现金一处真扣，大额过大事门 ---------- */
function _br344Spend(amount, why, id) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'brand344', id: String(id || '') }, memo: why }));
  } catch (e) { return false; }
}
function _br344Gate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _br344Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _br344GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _br344GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 老板亲手办：先算清，真扣钱，冷却，拒绝零副作用 ---------- */
var _br344Busy = false;
function brand344Act(kind, opts) {
  if (_br344Busy) {
    return { ok: false, reason: 'busy', msg: '上一轮品牌的事还在办，先等它办完再安排，钱一分没动。' };
  }
  _br344Busy = true;
  try { return _br344ActInner(kind, opts); }
  finally { _br344Busy = false; }
}
function _br344ActInner(kind, opts) {
  if (kind && typeof kind === 'object' && !Array.isArray(kind)) {
    opts = kind; kind = opts.kind;
  }
  opts = _br344Opts(opts);
  var q = brand344Quote(kind);
  if (!q.ok) return { ok: false, reason: q.reason, msg: q.why };
  var what = '办一轮' + q.kindName;
  if (!q.can) return { ok: false, reason: q.reason, cost: q.cost, msg: q.why };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _br344Cash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _br344Money(cash) + '，' + what + '要 ' + _br344Money(q.cost)
        + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _br344Gate(q.cost, opts, what);
  if (blocked) return blocked;
  /* 三读数在扣钱前先定版算好，扣成之后原样记下 */
  var books = _br344Books();
  if (!books.sourcesPresent) {
    _br344GateRollback(opts);
    return { ok: false, reason: 'missing', cost: q.cost,
      msg: '四本账眼下都暂缺，一本都查不到，这笔钱先不收，一分没动。' };
  }
  var snapshot = {};
  _br344Readings(books).forEach(function (r) {
    if (r.present) snapshot[r.id] = (r.headline + '：' + r.text).slice(0, 320);
  });
  var why = q.kind === 'refresh'
    ? '品牌焕新宣传：把牌子重新招呼一遍，让街坊重新认得行无疆'
    : '口碑维护：回访客人、把差评里的话听进去，稳住牌子口碑';
  if (!_br344Spend(q.cost, why, q.kind)) {
    _br344GateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _br344GateCommit(opts);
  var st = _br344Ensure();
  st.seq++;
  st.program = {
    id: 'br344-' + st.seq, kind: q.kind, arrangedDay: q.today,
    startDay: q.startDay, untilDay: q.untilDay, cost: q.cost,
    sourcesPresent: books.sourcesPresent, snapshot: snapshot, expiredNotified: 0,
  };
  st.stats.runs++;
  st.stats.spent += q.cost;
  if (q.kind === 'refresh') st.stats.refreshRuns++; else st.stats.careRuns++;
  var text = '老板' + _br344Date(q.today) + '办了一轮' + q.kindName + '，花了 ' + _br344Money(q.cost)
    + '，' + q.startTxt + '起管到' + q.untilTxt + '。查到了 ' + books.sourcesPresent + ' 本账'
    + (books.missing.length ? '（' + books.missing.join('、') + '暂缺，这一轮没照着它招呼）' : '（活动账、会员、逐单评价、竞品舆情四本齐全）')
    + '；这段时间办的活动借着牌子的声量招客更准，至多多 '
    + _br344Round(_br344ClaimRaw(q.kind, books.sourcesPresent) * 100, 2)
    + '%，没办活动的日子一分不变。声量只是看法，不直接产生现金。';
  _br344Log(st, q.today, text);
  _br344Msg = '✔ ' + text;
  return {
    ok: true, kind: q.kind, kindName: q.kindName, cost: q.cost,
    sourcesPresent: books.sourcesPresent,
    startDay: q.startDay, untilDay: q.untilDay,
    startTxt: q.startTxt, untilTxt: q.untilTxt,
    claimMax: _br344ClaimRaw(q.kind, books.sourcesPresent), snapshot: snapshot,
    msg: '✔ ' + text,
  };
}
function brand344Refresh(opts) { return brand344Act('refresh', opts); }
function brand344Care(opts) { return brand344Act('care', opts); }
/* 日界/懒结算：这一轮办完提醒一次，重复调不重复记；没办过
 * 直接返回不落键。 */
function brand344Tick(day) {
  var out = { programExpired: 0 };
  if (!_br344HasState()) return out;
  var today = (day == null) ? _br344Day()
    : Math.min(_br344Day(), Math.round(_br344Num(day, 0, 100000, _br344Day()))); /* 传未来日子不提前过期 */
  var st = _br344Ensure();
  if (!st || !st.program) return out;
  if (today > st.program.untilDay && !st.program.expiredNotified) {
    st.program.expiredNotified = 1;
    out.programExpired++;
    _br344Log(st, st.program.untilDay + 1, _br344Params.kinds[st.program.kind].name
      + '办完了（管到' + _br344Date(st.program.untilDay)
      + '），活动招客回到寻常样子；歇满 '
      + _br344Params.kinds[st.program.kind].cooldownDays
      + ' 天后，牌子静一静再办下一轮。');
  }
  return out;
}

/* ---------- 来客认领与差额合并：只交活动账合并，封顶、不双计 ---------- */
/* 品牌让在办活动招客更准多少（只读不落键）：这一轮在管期
 * 内、这家店开着门、当天真有活动在办（活动账认下的那场）才
 * 有，焕新自身至多多 0.4 个百分点、维护至多多 0.25 个百分
 * 点；定向主攻与市场研究已经让活动招客更准的那截不重复算，
 * 三截合算守既有总封顶 0.5 个百分点，这里只补它们没吃满的
 * 那部分。没办、没到日子、已到期、没活动、关店一律恒零。 */
function brand344TrafficClaim(storeOrId, day) {
  var st = _br344Peek();
  if (!st || !st.program) return 0;
  var d = (day == null) ? _br344Day() : Math.round(_br344Num(day, 0, 100000, _br344Day()));
  if (d < st.program.startDay || d > st.program.untilDay) return 0;
  var store = _br344StoreById((storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId); /* 直传对象只认真实名单那一家，冒充营业不算 */
  if (!store || _br344BadId(store.id) || !_br344Open(store)) return 0;
  var winner = null;
  try {
    if (typeof mktLedgerWinnerOf === 'function') winner = mktLedgerWinnerOf(store, d);
  } catch (e) { winner = null; }
  if (!winner) return 0;
  var raw = _br344ClaimRaw(st.program.kind, st.program.sourcesPresent);
  var occupied = 0;
  try {
    if (typeof mktFunnelFocusBonus === 'function') {
      occupied += _br344Num(+mktFunnelFocusBonus(store, d), 0, _br344Params.precisionCap, 0);
    }
  } catch (e) {}
  try {
    if (typeof mktExpect343TrafficClaim === 'function') {
      occupied += _br344Num(+mktExpect343TrafficClaim(store, d), 0, _br344Params.precisionCap, 0);
    }
  } catch (e) {}
  occupied = Math.min(_br344Params.precisionCap, occupied);
  var net = Math.min(raw, Math.max(0, _br344Params.precisionCap - occupied));
  return _br344Round(net, 4);
}
/* 品牌招客认领同义入口。 */
function brand344Bonus(storeOrId, day) { return brand344TrafficClaim(storeOrId, day); }
/* 活动账差额合并一处：活动账原差额（认下的招客减已招的）加
 * 上品牌这一截。集成组在 mktLedgerTrafficBonus 末尾、研究那
 * 一截之后调这一处，不要在别处另加。 */
function brand344MergeBonus(ledgerBonus, storeOrId, day) {
  var base = isFinite(+ledgerBonus) ? +ledgerBonus : 0;
  return _br344Round(base + brand344TrafficClaim(storeOrId, day), 4);
}

/* ---------- 界面：品牌营销中心一张卡，类名 brand344- 前缀 ---------- */
function _br344Line(text) {
  return '<div class="brand344-line" style="font-size:11.5px;font-weight:700;line-height:1.8">'
    + _br344Esc(text) + '</div>';
}
function _br344MutLine(text) {
  return '<div class="brand344-mut" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">'
    + _br344Esc(text) + '</div>';
}
function brand344CardHTML() {
  brand344Tick();
  var v = brand344View();
  var msg = _br344Msg;
  _br344Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  var kpi = function (label, val, sub) {
    return '<div class="brand344-kpi" style="flex:1;min-width:120px">'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700">' + _br344Esc(label) + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + _br344Esc(val) + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + _br344Esc(sub) + '</div></div>';
  };
  var kpis = brand344Kpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var readingRows = v.readings.map(function (r) {
    return '<div class="brand344-reading" style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + _br344Line(r.mark + ' ' + r.name + '：' + r.headline + '。')
      + _br344MutLine(r.text)
      + '</div>';
  }).join('');
  var p = v.program;
  var readingName = { awareness: '品牌知名度', heat: '声量热度', reputation: '口碑走向' };
  var snapshotRows = p ? _br344ReadingIds.filter(function (id) { return p.snapshot[id]; })
    .map(function (id) {
      return _br344MutLine('· 办时' + readingName[id] + '：' + p.snapshot[id]);
    }).join('') : '';
  var programBox;
  if (p && !p.expired) {
    programBox = _br344Line(p.statusMark + ' ' + p.status + '：' + p.arrangedTxt
      + '办的，花了 ' + _br344Money(p.cost) + '，' + p.startTxt + '起管到' + p.untilTxt
      + (p.active ? '，还剩 ' + p.daysLeft + ' 天' : '')
      + '。查到了 ' + p.sourcesPresent + ' 本账，这段时间办的活动借着牌子的声量招客更准，至多多 '
      + _br344Round(p.claimMax * 100, 2) + '%；没办活动的日子一分不变。同一时间只办一轮，管期内不重复办。')
      + snapshotRows;
  } else if (p && p.inCooldown) {
    programBox = _br344Line('■ 上一轮' + p.kindName + '已办完：管到' + p.untilTxt
      + '，活动招客已回到寻常样子。办完至少歇 '
      + _br344Params.kinds[p.kind].cooldownDays + ' 天，'
      + _br344Date(p.cooldownUntilDay + 1) + '起才能办下一轮。');
  } else {
    programBox = _br344Line('○ 还没办品牌焕新宣传，也没办口碑维护。焕新宣传花 '
      + _br344Money(_br344Params.kinds.refresh.cost) + '，明日起管 21 天，活动招客至多多 0.4%；'
      + '口碑维护花 ' + _br344Money(_br344Params.kinds.care.cost)
      + '，明日起管 14 天，活动招客至多多 0.25%。没办活动的日子一分不变，同一时间只办一轮。')
      + _br344KindIds.map(function (kind) {
        var q = v.quotes[kind];
        return q.can
          ? '<div><button class="actBtn brand344-btn" data-brand344-act="' + kind + '" style="' + btnStyle
            + '">' + q.kindName + ' · 花 ' + _br344Money(q.cost) + ' · 管 ' + q.days + ' 天</button></div>'
          : _br344MutLine('▲ ' + q.why);
      }).join('');
  }
  var logRows = v.log.map(function (x) {
    return '<div class="brand344-log" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· '
      + _br344Esc(_br344Date(x.day)) + ' ' + _br344Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass brand344-card" id="brand344-card" style="margin-bottom:12px">'
    + '<h4>品牌声量与口碑</h4>'
    + '<div class="brand344-kpis" style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote brand344-note" style="margin:6px 0">牌子眼下响不响、客人嘴里怎么说，照活动账、会员、逐单评价、竞品舆情四本账摆三样读数，'
    + '查不到的明说暂缺。' + _br344Esc(v.note) + '</div>'
    + (msg ? '<div class="brand344-msg" role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">'
      + _br344Esc(msg) + '</div>' : '')
    + _br344MutLine('眼下是' + v.dateTxt + '。')
    + '<div class="brand344-box" style="' + boxStyle + '">'
    + '<div style="font-size:13px;font-weight:800">三样读数</div>'
    + readingRows + '</div>'
    + '<div class="brand344-box" style="' + boxStyle + '">'
    + '<div style="font-size:13px;font-weight:800">亲手办一轮</div>'
    + programBox + '</div>'
    + (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '')
    + '</div>';
}
function _br344Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function brand344Bind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var done = function (r) {
    if (r && !r.ok && r.msg) _br344Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-brand344-act]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var kind = btn.getAttribute ? btn.getAttribute('data-brand344-act') : btn.dataset.brand344Act;
      var q = brand344Quote(kind);
      if (!q.can) { done({ ok: false, msg: q.why }); return; }
      if (!_br344Confirm('办一轮' + q.kindName + '，花 ' + _br344Money(q.cost)
        + '，' + q.startTxt + '起管到' + q.untilTxt
        + '，这段时间办的活动招客至多多 ' + _br344Round(q.claimMax * 100, 2)
        + '%。声量只是看法，不直接产生现金。钱从账上真扣，确认吗？')) return;
      var run = function (opts) { return brand344Act(kind, opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _br344Confirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r);
    });
  });
}
function brand344Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="brand344-box"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#brand344-box');
  if (!box) return;
  var draw = function () {
    box.innerHTML = brand344CardHTML();
    brand344Bind(box, draw);
  };
  draw();
}
