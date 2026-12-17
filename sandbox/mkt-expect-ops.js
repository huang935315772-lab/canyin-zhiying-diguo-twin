/* ================= 市场研究与市场对增长的看法（sandbox/mkt-expect-ops.js）v3.43 =================
 * 营销辅线再深一截：老板办活动之前，先看清三件事——商圈里
 * 客人眼下爱为什么花钱（读营销活动账复盘：哪类活动、哪个渠
 * 道真挣了钱）、对手眼下在使什么招（读竞品动向与舆情那本
 * 账）、店门口的街坊眼下是什么样的人（读街坊构成）。三题都
 * 从现有账面现算、确定性摆明，哪本账不在场或还没记上数，
 * 就明说暂缺，不编结论。只看这张卡不落键、不动钱。
 * 老板亲手委托一轮市场研究：真扣 ¥15,000，请人把三题查清
 * 定版成结论，明日起管 30 天，管期内不重复委托，到期后至少
 * 歇 15 天才能再委托下一轮（冷却）。三题一题都查不到时不收
 * 这笔钱，当场拒绝、零副作用；查到的题越多，结论越扎实。
 * 市场对增长的看法深化：拿营销投入回报（复盘真挣多少）、品
 * 牌声量（眼下有几件把牌子做响的事在办）、营收趋势（近来
 * 每天卖的钱比之前涨还是跌）三样合看，摆一句市场眼下怎么
 * 看行无疆的增长。铁律：这只是看法，摆给老板参考——不改股
 * 价、不产生现金，公司值多少钱仍认经营与业绩那本账，这句
 * 话不进任何一本钱账，防双计。
 * 后果单一出口：研究结论在有效期内，在办的活动照着结论招
 * 客更准一小截，至多多 0.3 个百分点，只经营销活动账差额合
 * 并那一处进门（mktExpect343MergeBonus 交给活动账合并），
 * 不另开来客出口。定向主攻也是让活动招客更准的那一截，同
 * 一批客人只算一遍：两截合算至多 0.5 个百分点，研究这一
 * 截只补主攻没吃满的那部分，不双计。没委托、还没到日子、
 * 已到期、或当天这家店没有活动在办时恒为零，开局与旧档零
 * 变化。拒绝一律零副作用：现金不够、还在管期或冷却里、三
 * 题全缺，一分不动、不落键。
 * 状态挂 GAME.state.cross.mktexpect343（随全量克隆进存档，
 * 格式仍为 1），懒种子：只看不落键，第一次委托才落键；旧
 * 档没有这一格照常打开。文案只写游戏世界里的事，日期一律
 * 年月日，状态带字带形，按钮不小于四十四像素，界面类名一
 * 律 mktexpect- 前缀。
 * 集成（集成组）接线点：
 *   - 本文件排在 marketing-ledger-ops.js 之后拼入（读活动
 *     账、竞品舆情、街坊构成时全守卫，先后不致命，但按此序
 *     最稳）；定向主攻 mktFunnelFocusBonus 在场时自动与它合
 *     算封顶，不在场按零算。
 *   - 品牌营销中心页在营销活动账卡旁挂 mktExpect343Mount(el)
 *     一行（委托按钮事件在挂载里绑好）；或自摆
 *     mktExpect343CardHTML() 后调 mktExpect343Bind(box, 重画
 *     函数)。
 *   - 读档后调 mktExpect343Restore(存档里的
 *     cross.mktexpect343，旧档传 undefined) 清洗残留、防串
 *     档；save.js 读档段照 mktregion340 那行同法加一行
 *     mktexpect343。日界可调 mktExpect343Tick(day) 一行（到
 *     期提醒，不调也不丢账，打开卡片会补，重复调不重复记）。
 *   - 来客差额合并只接一处：marketing-ledger-ops.js 的
 *     mktLedgerTrafficBonus 末尾，把 rivalSent338MergeBonus
 *     那一行改成先并研究这一截、再并对手拖累，即
 *       var withExpect = (typeof mktExpect343MergeBonus === 'function')
 *         ? mktExpect343MergeBonus(base, storeId, d) : base;
 *       return (typeof rivalSent338MergeBonus === 'function')
 *         ? rivalSent338MergeBonus(withExpect, storeId, d) : withExpect;
 *     不要在 abtest.js 的 abBrandTrafficFactor 里为本卡另加
 *     一截（定向主攻那一截照旧，研究这一截已在活动账里与它
 *     合算封顶）。股价那处不用改接线：看法不进钱账。
 *   - 残差指纹登记：customer/cust2.js 的
 *     _CUST2_RESID_CROSS_KEYS 数组里加 'mktexpect343' 一项
 *     （委托次日生效，今天预读过明天需求后委托，明天需求不
 *     得吃旧缓存）；本文件状态带 seq，委托时 seq++，指纹照
 *     既有读法自动变。
 * 入口：mktExpect343View() 一屏读数、mktExpect343Quote()
 * 委托前算清、mktExpect343Commission(opts) 亲手委托、
 * mktExpect343MarketView() 市场对增长的看法、
 * mktExpect343TrafficClaim(store, day) 研究招客认领、
 * mktExpect343MergeBonus(活动账差额, store, day) 差额合并。 */
var _me343Params = {
  cost: 15000,           /* 委托一轮市场研究真扣 */
  days: 30,              /* 结论明日起管 30 天 */
  cooldownDays: 15,      /* 到期后至少歇 15 天再委托下一轮 */
  claimCap: 0.003,       /* 研究让在办活动招客至多多 0.3 个百分点 */
  precisionCap: 0.005,   /* 与定向主攻合算至多 0.5 个百分点，不双计 */
  logCap: 40,
};
var _me343ChannelNames = {
  ad: '广告投放', social: '社交私域', offline: '线下门店', delivery: '外卖平台',
};
var _me343TypeOrder = ['开业', '促销', '会员', '广告', '节日', '联名'];
var _me343TopicIds = ['trend', 'rival', 'guests'];
var _me343Msg = '';

function _me343Num(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _me343Round(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _me343Has(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function _me343BadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _me343Day() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _me343Date(day) {
  var d = Math.floor(day);
  if (d >= 1) { try { if (typeof fmtDate === 'function') return fmtDate(d); } catch (e) {} }
  var dt = new Date(2026, 4, 4 + (d - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _me343Money(n) {
  return '¥' + Math.round(_me343Num(n, -10000000000000, 10000000000000, 0)).toLocaleString('zh-CN');
}
/* 一笔账面数收回界内：天文数不进结论、不摆无穷大。 */
function _me343CapAmt(v) { return Math.round(_me343Num(v, -1000000000, 1000000000, 0)); }
function _me343Esc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _me343Opts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _me343Cash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _me343Stores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_me343BadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _me343StoreById(id) {
  if (_me343BadId(id)) return null;
  var found = null;
  _me343Stores().forEach(function (s) { if (String(s.id) === String(id)) found = s; });
  return found;
}
function _me343Open(s) {
  /* 白名单：只有营业中算开门（缺失状态按旧档兼容）；筹备
   * 中、停业、装修等一律不认领招客。 */
  return !!s && (!s.status || s.status === '营业中');
}
function _me343Pct(x, digits) {
  return _me343Round((x || 0) * 100, digits == null ? 1 : digits) + '%';
}

/* ---------- 状态：挂 cross.mktexpect343，懒种子、坏档清洗 ---------- */
function _me343HasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.mktexpect343 && typeof GAME.state.cross.mktexpect343 === 'object' && !Array.isArray(GAME.state.cross.mktexpect343)); } catch (e) { return false; }
}
function _me343Blank(today) {
  return { v: 1, seq: 0, engagedDay: today, research: null,
    stats: { commissions: 0, spent: 0 }, log: [] };
}
/* 坏档清洗：只认自家字段，原型键与陌生字段一律不带进来；
 * 委托日子收回界内、管期日子照委托日重算（存档里写的天荒
 * 地老不认），没真花够钱的委托不认（不占管期、不挡真委
 * 托、不白招客），结论只认三题、截断封顶。 */
function _me343Clean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _me343Day();
  var out = _me343Blank(0);
  out.seq = Math.round(_me343Num(st.seq, 0, 1000000, 0));
  out.engagedDay = Math.min(today, Math.round(_me343Num(st.engagedDay, 0, 100000, 0)));
  var r = (st.research && typeof st.research === 'object' && !Array.isArray(st.research))
    ? st.research : null;
  if (r && +r.cost >= _me343Params.cost) {
    /* 委托日子排到明天以后整轮不认，不钳回今天复活。 */
    var commissioned = isFinite(+r.commissionedDay) ? Math.round(+r.commissionedDay) : 0;
    if (commissioned >= 1 && commissioned <= today) {
      var verdicts = {};
      var rawV = (r.verdicts && typeof r.verdicts === 'object' && !Array.isArray(r.verdicts))
        ? r.verdicts : {};
      _me343TopicIds.forEach(function (id) {
        if (typeof rawV[id] === 'string' && rawV[id]) verdicts[id] = rawV[id].slice(0, 320);
      });
      var sources = Math.round(_me343Num(r.sourcesPresent, 0, 3, 0));
      /* 查到的题数与结论对得上才认：结论几题，题数至多几题 */
      sources = Math.min(sources, Object.keys(verdicts).length);
      if (sources >= 1) {
        out.research = {
          id: (typeof r.id === 'string' && /^me343-\d{1,7}$/.test(r.id)) ? r.id : 'me343-1',
          commissionedDay: commissioned,
          startDay: commissioned + 1,
          untilDay: commissioned + _me343Params.days,
          cost: Math.round(_me343Num(r.cost, _me343Params.cost, 1000000, _me343Params.cost)),
          sourcesPresent: sources,
          verdicts: verdicts,
          expiredNotified: r.expiredNotified ? 1 : 0,
        };
        var m = /^me343-(\d+)$/.exec(out.research.id);
        if (m) out.seq = Math.max(out.seq, Math.round(+m[1]) || 0);
      }
    }
  }
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  out.stats = {
    commissions: Math.round(_me343Num(stats.commissions, 0, 100000, 0)),
    spent: Math.round(_me343Num(stats.spent, 0, 100000000, 0)),
  };
  out.seq = Math.max(out.seq, out.stats.commissions);
  out.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .map(function (x) { return { day: Math.min(today, Math.round(_me343Num(x.day, 0, 100000, 0))), text: String(x.text).slice(0, 420) }; })
    .sort(function (a, b) { return b.day - a.day; })
    .slice(0, _me343Params.logCap);
  return out;
}
/* 只看不落键：清洗的是副本，原账一个字不动。 */
function _me343Peek() {
  if (!_me343HasState()) return null;
  try { return _me343Clean(JSON.parse(JSON.stringify(GAME.state.cross.mktexpect343))); } catch (e) { return null; }
}
function _me343Ensure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_me343HasState()) GAME.state.cross.mktexpect343 = _me343Blank(_me343Day());
  var cleaned = _me343Clean(GAME.state.cross.mktexpect343);
  GAME.state.cross.mktexpect343 = cleaned;
  return cleaned;
}
/* 读档后以存档为准：传存档里的 mktexpect343，旧档传
 * undefined 删掉残留，上一局卡上的话不带进这一局。 */
function mktExpect343Restore(saved) {
  if (arguments.length === 0) return _me343Peek();
  _me343Msg = '';
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  var cleaned = (saved && typeof saved === 'object' && !Array.isArray(saved))
    ? _me343Clean(JSON.parse(JSON.stringify(saved))) : null;
  if (cleaned) GAME.state.cross.mktexpect343 = cleaned;
  else delete GAME.state.cross.mktexpect343;
  return _me343Peek();
}
function _me343Log(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _me343Params.logCap) st.log.length = _me343Params.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '市场研究', text, '经营'); } catch (e) {}
}

/* ---------- 读现有账：活动账复盘、竞品舆情、街坊构成 ---------- */
function _me343Ledger() {
  try {
    if (typeof mktLedgerView !== 'function') return null;
    var v = mktLedgerView();
    return (v && typeof v === 'object') ? v : null;
  } catch (e) { return null; }
}
function _me343Reviewed(ledger) {
  var campaigns = (ledger && Array.isArray(ledger.campaigns)) ? ledger.campaigns : [];
  return campaigns.filter(function (c) {
    return c && c.status === '复盘' && c.attribution && typeof c.attribution === 'object';
  });
}
function _me343BestGroup(reviewed, keyOf, order) {
  var sums = {};
  reviewed.forEach(function (c) {
    var k = keyOf(c);
    if (k == null || k === '') return;
    if (!sums[k]) sums[k] = { key: k, count: 0, incremental: 0, invested: 0 };
    sums[k].count++;
    sums[k].incremental += _me343CapAmt(c.attribution.incremental);
    sums[k].invested += Math.max(0, _me343CapAmt(c.attribution.totalCost));
  });
  var best = null;
  Object.keys(sums).forEach(function (k) {
    var g = sums[k];
    if (!best || g.incremental > best.incremental
      || (g.incremental === best.incremental
        && order.indexOf(g.key) >= 0
        && (order.indexOf(best.key) < 0 || order.indexOf(g.key) < order.indexOf(best.key)))) {
      best = g;
    }
  });
  return best;
}
/* 一题：商圈消费趋势，读活动账复盘。哪类活动、哪个渠道真
 * 挣了钱，最近复盘的比早先的更挣还是更差，都摆明；没复盘
 * 过就明说暂缺，不拿预算热闹充数。 */
function _me343TopicTrend(ledger) {
  var base = { id: 'trend', name: '商圈消费趋势' };
  if (!ledger) {
    base.present = false;
    base.headline = '暂缺';
    base.text = '营销活动账还没摆到眼前，商圈里客人爱为什么花钱暂缺，先把活动账接上再看。';
    base.facts = {};
    return base;
  }
  var reviewed = _me343Reviewed(ledger);
  if (!reviewed.length) {
    base.present = false;
    base.headline = '暂缺';
    base.text = '还没复盘完的活动，商圈消费趋势暂缺；办完一场、复盘定性了，哪类活动真挣钱才看得出来。';
    base.facts = { reviewedCount: 0 };
    return base;
  }
  var invested = 0, incremental = 0, newCustomers = 0;
  reviewed.forEach(function (c) {
    invested += Math.max(0, _me343CapAmt(c.attribution.totalCost));
    incremental += _me343CapAmt(c.attribution.incremental);
    newCustomers += Math.max(0, _me343CapAmt(c.attribution.newCustomers));
  });
  var roi = invested > 0 ? _me343Round(incremental / invested, 4) : null;
  var bestType = _me343BestGroup(reviewed, function (c) { return c.type; }, _me343TypeOrder);
  var bestChannel = _me343BestGroup(reviewed, function (c) { return c.channel; },
    Object.keys(_me343ChannelNames));
  /* 最近一半与早先一半比：按复盘日子排，场均真挣多少 */
  var sorted = reviewed.slice().sort(function (a, b) {
    return (+a.reviewedDay || 0) - (+b.reviewedDay || 0);
  });
  var trendTxt = '', trendPct = null;
  if (sorted.length >= 2) {
    var half = Math.floor(sorted.length / 2);
    var earlier = sorted.slice(0, half), later = sorted.slice(half);
    var avg = function (list) {
      return list.reduce(function (s, c) { return s + _me343CapAmt(c.attribution.incremental); }, 0) / list.length;
    };
    var eAvg = avg(earlier), lAvg = avg(later);
    if (Math.abs(eAvg) >= 1) trendPct = _me343Round((lAvg - eAvg) / Math.abs(eAvg), 4);
    trendTxt = lAvg > eAvg
      ? '最近复盘的活动场均真挣 ' + _me343Money(lAvg) + '，比早先的 ' + _me343Money(eAvg) + ' 更挣，客人越来越认这一套。'
      : lAvg < eAvg
        ? '最近复盘的活动场均真挣 ' + _me343Money(lAvg) + '，不如早先的 ' + _me343Money(eAvg) + '，老打法在退潮，下一场得换个招呼法。'
        : '最近与早先复盘的活动场均真挣都在 ' + _me343Money(lAvg) + ' 上下，商圈口味没大变。';
  }
  base.present = true;
  base.headline = bestType ? '「' + bestType.key + '」活动最挣钱' : '复盘 ' + reviewed.length + ' 场';
  base.text = '复盘 ' + reviewed.length + ' 场活动共投入 ' + _me343Money(invested)
    + '，扣掉本来就会来的客人后' + (incremental >= 0 ? '真多挣 ' : '反而亏了 ')
    + _me343Money(Math.abs(incremental))
    + (roi == null ? '' : '，回报率 ' + _me343Pct(roi))
    + (newCustomers > 0 ? '，拉来新客约 ' + newCustomers.toLocaleString('zh-CN') + ' 位' : '')
    + '。'
    + (bestType ? '其中「' + bestType.key + '」活动最挣钱（' + bestType.count + ' 场真多挣 '
      + _me343Money(bestType.incremental) + '）' : '')
    + (bestChannel ? '，' + (_me343ChannelNames[bestChannel.key] || bestChannel.key)
      + '渠道来的客人最实在（真多挣 ' + _me343Money(bestChannel.incremental) + '）。' : '。')
    + trendTxt;
  base.facts = {
    reviewedCount: reviewed.length, invested: invested, incremental: incremental,
    roi: roi, newCustomers: newCustomers,
    bestType: bestType ? bestType.key : null,
    bestChannel: bestChannel ? bestChannel.key : null,
    trendPct: trendPct,
  };
  return base;
}
/* 二题：竞品打法，读竞品动向与舆情那本账。对手在使什么
 * 招、拖累多少来客、舆情热不热，都照那本账摆；那本账不在
 * 场明说暂缺。 */
function _me343TopicRival() {
  var base = { id: 'rival', name: '竞品打法' };
  var v = null;
  try {
    if (typeof rivalSent338View === 'function') v = rivalSent338View();
  } catch (e) { v = null; }
  if (!v || typeof v !== 'object') {
    base.present = false;
    base.headline = '暂缺';
    base.text = '竞品动向与舆情那本账还没摆到眼前，对手在使什么招暂缺，先把那本账接上再看。';
    base.facts = {};
    return base;
  }
  var active = Array.isArray(v.active) ? v.active.slice(0, 1000) : [];
  var drag = _me343Num(v.drag, 0, 1, 0);
  var s = (v.sentiment && typeof v.sentiment === 'object') ? v.sentiment : {};
  base.present = true;
  base.headline = active.length ? '对手有 ' + active.length + ' 招在跟进' : '对手没新招';
  base.text = (active.length
    ? '对手眼下有 ' + active.length + ' 招在跟进：'
      + active.slice(0, 4).map(function (m) {
        return String(m.rivalName || '对手') + '使' + String(m.tacticName || '新招');
      }).join('、')
      + (drag > 0 ? '，约拖累来客 ' + _me343Round(drag * 100, 2) + ' 个百分点' : '')
      + '。下一场活动避开对手正使的招，钱花得更值。'
    : '对手眼下没新招，我们没大动作，他们也没跟进；下一场活动先出手，客人先认我们。')
    + (s.heat == null
      ? '舆情热度暂缺，逐单评价还没记上数。'
      : '舆情热度 ' + Math.round(_me343Num(s.heat, 0, 1000, 0)) + '（'
        + String(s.heatLabel || '') + '），口碑走向'
        + String(s.trend || '暂缺')
        + (s.score == null ? '。'
          : '，评价约 ' + _me343Round(_me343Num(s.score, 0, 100, 0), 1) + ' 分。'));
  base.facts = {
    activeCount: active.length, drag: _me343Round(drag, 4),
    heat: (s.heat == null ? null : Math.round(_me343Num(s.heat, 0, 1000, 0))),
    trend: s.trend || null,
    score: (s.score == null ? null : _me343Round(_me343Num(s.score, 0, 100, 0), 1)),
  };
  return base;
}
/* 三题：客群变化，读街坊构成。店门口多半是什么样的人、爱
 * 点外卖还是堂食、人均肯花多少，照街坊画像摆；街坊那本账
 * 不在场或没有营业门店明说暂缺。 */
function _me343TopicGuests() {
  var base = { id: 'guests', name: '客群变化' };
  var v = null;
  try {
    if (typeof popOpsView === 'function') v = popOpsView();
  } catch (e) { v = null; }
  var rows = (v && Array.isArray(v.stores)) ? v.stores : [];
  if (!rows.length) {
    base.present = false;
    base.headline = '暂缺';
    base.text = '街坊构成还没摆到眼前，店门口多半是什么样的人暂缺；把店开起来、街坊画像记上数了再看。';
    base.facts = {};
    return base;
  }
  var avg = function (key, lo, hi) {
    var sum = 0, n = 0;
    rows.slice(0, 10000).forEach(function (r) {
      if (isFinite(+r[key])) { sum += _me343Num(r[key], lo, hi, 0); n++; }
    });
    return n ? sum / n : 0;
  };
  var office = avg('office', 0, 1), family = avg('family', 0, 1), youth = avg('youth', 0, 1);
  var priceSens = avg('priceSens', 0, 1), takeout = avg('takeout', 0, 1), night = avg('night', 0, 1);
  var avgSpend = Math.round(avg('avgSpend', 0, 100000));
  var dominant = office >= family ? '上班族' : '家庭住户';
  var kindCount = {};
  rows.forEach(function (r) {
    (Array.isArray(r.topKinds) ? r.topKinds : []).forEach(function (k) {
      kindCount[String(k)] = (kindCount[String(k)] || 0) + 1;
    });
  });
  var topKinds = Object.keys(kindCount).sort(function (a, b) {
    return kindCount[b] - kindCount[a] || (a < b ? -1 : 1);
  }).slice(0, 3);
  base.present = true;
  base.headline = '街坊以' + dominant + '居多';
  base.text = rows.length + ' 家营业门店门口，街坊以' + dominant + '居多'
    + '（上班族约 ' + _me343Pct(office, 0) + '、家庭住户约 ' + _me343Pct(family, 0)
    + '、年轻人约 ' + _me343Pct(youth, 0) + '），一顿饭人均约 ' + _me343Money(avgSpend)
    + '，' + (priceSens >= 0.55 ? '对价格挺敏感，优惠招呼得动' : '不太盯着价格，图的是味道与新鲜')
    + '；爱点外卖的约 ' + _me343Pct(takeout, 0) + '，夜宵旺度 ' + _me343Pct(night, 0)
    + (topKinds.length ? '，街坊最爱' + topKinds.join('、') : '')
    + '。下一场活动照着这群人的喜好招呼，钱不白花。';
  base.facts = {
    storeCount: rows.length, office: _me343Round(office, 4),
    family: _me343Round(family, 4), youth: _me343Round(youth, 4),
    priceSens: _me343Round(priceSens, 4), takeout: _me343Round(takeout, 4),
    night: _me343Round(night, 4), avgSpend: avgSpend, dominant: dominant,
    topKinds: topKinds,
  };
  return base;
}
function _me343Topics() {
  var ledger = _me343Ledger();
  return [_me343TopicTrend(ledger), _me343TopicRival(), _me343TopicGuests()];
}
function _me343SourcesPresent(topics) {
  return topics.filter(function (t) { return t.present; }).length;
}
/* 查到的题越多结论越扎实：招客更准那一截照题数给，查满
 * 三题吃满 0.3 个百分点，只查到一题给 0.22 个百分点。 */
function _me343ClaimRaw(sourcesPresent) {
  var n = Math.max(0, Math.min(3, Math.round(+sourcesPresent || 0)));
  if (!n) return 0;
  return _me343Round(_me343Params.claimCap * (0.6 + 0.4 * n / 3), 4);
}

/* ---------- 市场对增长的看法：三样合看，只摆数不进钱账 ---------- */
function _me343BrandVoice(today) {
  var brand = null;
  try {
    brand = (typeof GAME !== 'undefined' && GAME.state && GAME.state.abtest)
      ? GAME.state.abtest.brand : null;
  } catch (e) { brand = null; }
  if (!brand || typeof brand !== 'object' || Array.isArray(brand)) return null;
  var lists = ['promos', 'collabs', 'endorsers', 'ipCollabs', 'launches', 'media'];
  var active = 0, spent = 0, seenAny = false;
  lists.forEach(function (k) {
    (Array.isArray(brand[k]) ? brand[k] : []).forEach(function (x) {
      if (!x || typeof x !== 'object') return;
      seenAny = true;
      spent += Math.max(0, _me343CapAmt(x.cost));
      var running = x.status === '进行中'
        && (x.startDay == null || today >= +x.startDay)
        && (x.endDay == null || today <= +x.endDay);
      if (running) active++;
    });
  });
  return { active: Math.min(100000, active), spent: Math.min(10000000000, spent), seenAny: seenAny, pausedAll: !!brand.pausedAll };
}
function _me343RevenueTrend() {
  var hist = null;
  try {
    hist = (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory))
      ? SIM.cashHistory : null;
  } catch (e) { hist = null; }
  if (!hist) return null;
  var revs = hist.filter(function (x) { return x && isFinite(+x.rev); })
    .map(function (x) { return _me343CapAmt(x.rev); });
  if (revs.length < 4) return null;
  var recent = revs.slice(-7);
  var before = revs.slice(-14, -7);
  if (before.length < 2) before = revs.slice(0, revs.length - recent.length);
  if (!before.length) return null;
  var avg = function (list) {
    return list.reduce(function (s, x) { return s + x; }, 0) / list.length;
  };
  var rAvg = avg(recent), bAvg = avg(before);
  if (!(bAvg > 0)) return null;
  return {
    recentAvg: Math.round(rAvg), beforeAvg: Math.round(bAvg),
    pct: _me343Round((rAvg - bAvg) / bAvg, 4),
    recentDays: recent.length, beforeDays: before.length,
  };
}
function mktExpect343MarketView() {
  var today = _me343Day();
  var ledger = _me343Ledger();
  var reviewed = _me343Reviewed(ledger);
  var invested = 0, incremental = 0;
  reviewed.forEach(function (c) {
    invested += Math.max(0, _me343CapAmt(c.attribution.totalCost));
    incremental += _me343CapAmt(c.attribution.incremental);
  });
  var roi = invested > 0 ? _me343Round(incremental / invested, 4) : null;
  var voice = _me343BrandVoice(today);
  var rev = _me343RevenueTrend();
  var parts = [];
  var roiScore = null, voiceScore = null, revScore = null;
  if (roi != null) {
    roiScore = Math.max(-1, Math.min(1, roi / 0.5));
    parts.push('营销投入回报：复盘 ' + reviewed.length + ' 场投入 ' + _me343Money(invested)
      + '，真多挣 ' + _me343Money(incremental) + '，回报率 ' + _me343Pct(roi));
  } else {
    parts.push('营销投入回报暂缺（还没复盘完的活动）');
  }
  if (voice) {
    voiceScore = voice.pausedAll ? -0.4
      : voice.active > 0 ? Math.min(1, 0.3 + voice.active * 0.2)
      : voice.seenAny ? -0.1 : -0.2;
    parts.push('品牌声量：' + (voice.pausedAll
      ? '推广暂停着，牌子一时没声响'
      : voice.active > 0
        ? '眼下有 ' + voice.active + ' 件把牌子做响的事在办'
        : '眼下没有把牌子做响的事在办，声量静着'));
  } else {
    parts.push('品牌声量暂缺（品牌那本账还没摆到眼前）');
  }
  if (rev) {
    revScore = Math.max(-1, Math.min(1, rev.pct / 0.1));
    parts.push('营收趋势：近来每天约卖 ' + _me343Money(rev.recentAvg)
      + '，比之前每天约 ' + _me343Money(rev.beforeAvg)
      + (rev.pct > 0.005 ? '，涨了 ' + _me343Pct(rev.pct)
        : rev.pct < -0.005 ? '，跌了 ' + _me343Pct(-rev.pct) : '，基本持平'));
  } else {
    parts.push('营收趋势暂缺（每天卖多少钱还没记够日子）');
  }
  var scores = [];
  if (roiScore != null) scores.push({ v: roiScore, w: 0.45 });
  if (voiceScore != null) scores.push({ v: voiceScore, w: 0.2 });
  if (revScore != null) scores.push({ v: revScore, w: 0.35 });
  var label, score = null;
  if (!scores.length) {
    label = '还没看法';
  } else {
    var wSum = scores.reduce(function (s, x) { return s + x.w; }, 0);
    score = _me343Round(scores.reduce(function (s, x) { return s + x.v * x.w; }, 0) / wSum, 4);
    label = score >= 0.45 ? '看好增长'
      : score >= 0.15 ? '偏向看好'
      : score > -0.15 ? '看法平稳'
      : score > -0.45 ? '偏向谨慎' : '看衰增长';
  }
  var text = label === '还没看法'
    ? '营销回报、品牌声量、营收趋势三样都暂缺，市场还没看出行无疆的增长势头；'
      + '办完活动复盘、把牌子做响、营收记够日子，这句话才有依据。'
    : '市场眼下' + label + '：' + parts.join('；') + '。';
  return {
    label: label, score: score, text: text,
    note: '这只是市场的一句话看法，摆给老板参考：不改股价、不产生现金，公司值多少钱仍认经营与业绩那本账。',
    reviewedCount: reviewed.length, invested: invested, incremental: incremental,
    roi: roi, voice: voice, revenue: rev,
    parts: parts,
  };
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function _me343ResearchView(st, today) {
  var r = st ? st.research : null;
  if (!r) return null;
  var active = today >= r.startDay && today <= r.untilDay;
  var upcoming = today < r.startDay;
  var expired = today > r.untilDay;
  var cooldownUntil = r.untilDay + _me343Params.cooldownDays;
  return {
    id: r.id, commissionedDay: r.commissionedDay,
    startDay: r.startDay, untilDay: r.untilDay, cost: r.cost,
    sourcesPresent: r.sourcesPresent, verdicts: r.verdicts,
    commissionedTxt: _me343Date(r.commissionedDay),
    startTxt: _me343Date(r.startDay), untilTxt: _me343Date(r.untilDay),
    active: active, upcoming: upcoming, expired: expired,
    daysLeft: active ? r.untilDay - today + 1 : 0,
    cooldownUntilDay: cooldownUntil,
    cooldownUntilTxt: _me343Date(cooldownUntil),
    inCooldown: expired && today <= cooldownUntil,
    claimMax: _me343ClaimRaw(r.sourcesPresent),
    status: active ? '结论在用' : upcoming ? '结论明日起用' : '结论已到期',
    statusMark: active ? '●' : upcoming ? '○' : '■',
  };
}
function mktExpect343View() {
  var today = _me343Day();
  var st = _me343Peek();
  var topics = _me343Topics();
  return {
    today: today, dateTxt: _me343Date(today), engaged: !!st,
    topics: topics, sourcesPresent: _me343SourcesPresent(topics),
    research: _me343ResearchView(st, today),
    market: mktExpect343MarketView(),
    quote: mktExpect343Quote(),
    stats: st ? st.stats : { commissions: 0, spent: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function mktExpect343Kpis() {
  var v = mktExpect343View();
  var r = v.research;
  return [
    ['三题查清几题', v.sourcesPresent + ' / 3 题',
      v.sourcesPresent === 3 ? '商圈、竞品、客群都看得清'
        : '查不到的题卡上明说暂缺'],
    ['市场研究', r && !r.expired ? r.status : '还没委托',
      r && !r.expired
        ? '管到' + r.untilTxt + '，活动招客至多多 ' + _me343Round(r.claimMax * 100, 2) + '%'
        : '委托一轮花 ' + _me343Money(_me343Params.cost) + '，管 ' + _me343Params.days + ' 天'],
    ['市场对增长的看法', v.market.label,
      v.market.reviewedCount ? '复盘 ' + v.market.reviewedCount + ' 场活动合看出来的看法'
        : '三样合看，缺的明说暂缺'],
    ['研究已花', v.stats.spent ? _me343Money(v.stats.spent) : '还没花过',
      v.stats.commissions ? '共委托 ' + v.stats.commissions + ' 轮' : '委托了才花钱'],
  ];
}
function mktExpect343Effect() {
  var v = mktExpect343View();
  return {
    engaged: v.engaged, sourcesPresent: v.sourcesPresent,
    research: v.research ? {
      active: v.research.active, upcoming: v.research.upcoming,
      expired: v.research.expired, claimMax: v.research.claimMax,
      untilDay: v.research.untilDay,
    } : null,
    trafficClaim: mktExpect343TrafficClaim(null, v.today),
    marketLabel: v.market.label,
  };
}

/* ---------- 委托前算清：能不能委托、管到哪天、冷却到哪天 ---------- */
function mktExpect343Quote() {
  var today = _me343Day();
  var st = _me343Peek();
  var topics = _me343Topics();
  var sources = _me343SourcesPresent(topics);
  var r = st ? st.research : null;
  var can = true, reason = '', why = '';
  if (r && today <= r.untilDay) {
    can = false; reason = 'active';
    why = '已经委托过一轮市场研究了，结论' + _me343Date(r.startDay) + '起管到'
      + _me343Date(r.untilDay) + '，管期内不重复委托，别重复花钱。';
  } else if (r && today <= r.untilDay + _me343Params.cooldownDays) {
    can = false; reason = 'cooldown';
    why = '上一轮研究结论' + _me343Date(r.untilDay) + '到期，办完至少歇 '
      + _me343Params.cooldownDays + ' 天，' + _me343Date(r.untilDay + _me343Params.cooldownDays + 1)
      + '起才能委托下一轮，商圈得先变一变再查。';
  } else if (!sources) {
    can = false; reason = 'missing';
    why = '商圈消费趋势、竞品打法、客群变化三题眼下都暂缺，一题都查不到，'
      + '这笔钱先不收；把活动账、竞品舆情、街坊构成接上再委托。';
  } else if (!_me343Stores().some(_me343Open)) {
    can = false; reason = 'state';
    why = '眼下没有营业中的门店，研究结论没处用，这笔钱先不收；等门店开起来再委托。';
  }
  var startDay = today + 1;
  var untilDay = today + _me343Params.days;
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    cost: _me343Params.cost, days: _me343Params.days,
    cooldownDays: _me343Params.cooldownDays,
    startDay: startDay, untilDay: untilDay,
    startTxt: _me343Date(startDay), untilTxt: _me343Date(untilDay),
    sourcesPresent: sources,
    missingTopics: topics.filter(function (t) { return !t.present; })
      .map(function (t) { return t.name; }),
    claimMax: _me343ClaimRaw(sources),
  };
}

/* ---------- 付钱：现金一处真扣，大额过大事门 ---------- */
function _me343Spend(amount, why, id) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'mktexpect343', id: String(id || '') }, memo: why }));
  } catch (e) { return false; }
}
function _me343Gate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _me343Money(fee) + '，没确认之前一分钱不动。',
  };
}
function _me343GateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _me343GateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 老板亲手委托：先算清，真扣钱，冷却，拒绝零副作用 ---------- */
function mktExpect343Commission(opts) {
  opts = _me343Opts(opts);
  var q = mktExpect343Quote();
  var what = '委托一轮市场研究';
  if (!q.can) return { ok: false, reason: q.reason, cost: q.cost, msg: q.why };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  var cash = _me343Cash();
  if (cash != null && cash < q.cost) {
    return { ok: false, reason: 'cash', cost: q.cost, cash: cash,
      msg: '账上现金只有 ' + _me343Money(cash) + '，' + what + '要 ' + _me343Money(q.cost)
        + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _me343Gate(q.cost, opts, what);
  if (blocked) return blocked;
  /* 结论在扣钱前先定版算好，扣成之后原样记下 */
  var topics = _me343Topics();
  var verdicts = {};
  topics.forEach(function (t) { if (t.present) verdicts[t.id] = t.text.slice(0, 320); });
  var sources = Object.keys(verdicts).length;
  if (!sources) {
    _me343GateRollback(opts);
    return { ok: false, reason: 'missing', cost: q.cost,
      msg: '三题眼下都暂缺，一题都查不到，这笔钱先不收，一分没动。' };
  }
  var why = '委托市场研究：商圈消费趋势、竞品打法、客群变化三题查清';
  if (!_me343Spend(q.cost, why, 'research')) {
    _me343GateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  _me343GateCommit(opts);
  var st = _me343Ensure();
  st.seq++;
  st.research = {
    id: 'me343-' + st.seq, commissionedDay: q.today,
    startDay: q.startDay, untilDay: q.untilDay, cost: q.cost,
    sourcesPresent: sources, verdicts: verdicts, expiredNotified: 0,
  };
  st.stats.commissions++;
  st.stats.spent += q.cost;
  var missing = topics.filter(function (t) { return !t.present; })
    .map(function (t) { return t.name; });
  var text = '老板' + _me343Date(q.today) + '委托了一轮市场研究，花了 ' + _me343Money(q.cost)
    + '，结论' + q.startTxt + '起管到' + q.untilTxt + '。查清了 ' + sources + ' 题'
    + (missing.length ? '（' + missing.join('、') + '暂缺，结论里没这一题）' : '（商圈、竞品、客群三题齐全）')
    + '；这段时间办的活动照着结论招客更准，至多多 '
    + _me343Round(_me343ClaimRaw(sources) * 100, 2) + '%，没办活动的日子一分不变。';
  _me343Log(st, q.today, text);
  _me343Msg = '✔ ' + text;
  return {
    ok: true, cost: q.cost, sourcesPresent: sources,
    startDay: q.startDay, untilDay: q.untilDay,
    startTxt: q.startTxt, untilTxt: q.untilTxt,
    claimMax: _me343ClaimRaw(sources), verdicts: verdicts,
    msg: '✔ ' + text,
  };
}
/* 日界/懒结算：结论到期提醒一次，重复调不重复记；没委托
 * 过直接返回不落键。 */
function mktExpect343Tick(day) {
  var out = { researchExpired: 0 };
  if (!_me343HasState()) return out;
  /* 目标日钳到今天：传未来日子等同今天，不提前到期。 */
  var today = (day == null) ? _me343Day()
    : Math.min(_me343Day(), Math.round(_me343Num(day, 0, 100000, _me343Day())));
  var st = _me343Ensure();
  if (!st || !st.research) return out;
  if (today > st.research.untilDay && !st.research.expiredNotified) {
    st.research.expiredNotified = 1;
    out.researchExpired++;
    _me343Log(st, st.research.untilDay + 1, '市场研究结论到期了（管到'
      + _me343Date(st.research.untilDay) + '），活动招客回到寻常样子；歇满 '
      + _me343Params.cooldownDays + ' 天后，商圈变一变再委托下一轮。');
  }
  return out;
}

/* ---------- 来客认领与差额合并：只交活动账合并，封顶、不双计 ---------- */
/* 研究让在办活动招客更准多少（只读不落键）：结论在有效期
 * 内、这家店开着门、当天真有活动在办（活动账认下的那场）
 * 才有，自身至多多 0.3 个百分点；定向主攻已经让活动招客
 * 更准的那截不重复算，两截合算至多 0.5 个百分点，这里只
 * 补主攻没吃满的那部分。没委托、没到日子、已到期、没活
 * 动、关店一律恒零。 */
function mktExpect343TrafficClaim(storeOrId, day) {
  var st = _me343Peek();
  if (!st || !st.research) return 0;
  var d = (day == null) ? _me343Day() : Math.round(_me343Num(day, 0, 100000, _me343Day()));
  if (d < st.research.startDay || d > st.research.untilDay) return 0;
  /* 直传门店对象也只认真实名单里那一家，假店不认领。 */
  var store = _me343StoreById(
    (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId);
  if (!store || _me343BadId(store.id) || !_me343Open(store)) return 0;
  var winner = null;
  try {
    if (typeof mktLedgerWinnerOf === 'function') winner = mktLedgerWinnerOf(store, d);
  } catch (e) { winner = null; }
  if (!winner) return 0;
  var raw = _me343ClaimRaw(st.research.sourcesPresent);
  var focus = 0;
  try {
    if (typeof mktFunnelFocusBonus === 'function') {
      focus = _me343Num(+mktFunnelFocusBonus(store, d), 0, _me343Params.precisionCap, 0);
    }
  } catch (e) { focus = 0; }
  var net = Math.min(raw, Math.max(0, _me343Params.precisionCap - focus));
  return _me343Round(net, 4);
}
/* 活动账差额合并一处：活动账原差额（认下的招客减已招的）
 * 加上研究这一截。集成组在 mktLedgerTrafficBonus 末尾调这
 * 一处，不要在别处另加。 */
function mktExpect343MergeBonus(ledgerBonus, storeOrId, day) {
  var base = _me343Num(ledgerBonus, -1, 1, 0);
  return _me343Round(base + mktExpect343TrafficClaim(storeOrId, day), 4);
}

/* ---------- 界面：品牌营销中心一张卡，类名 mktexpect- 前缀 ---------- */
function _me343Line(text) {
  return '<div class="mktexpect-line" style="font-size:11.5px;font-weight:700;line-height:1.8">'
    + _me343Esc(text) + '</div>';
}
function _me343MutLine(text) {
  return '<div class="mktexpect-mut" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">'
    + _me343Esc(text) + '</div>';
}
function mktExpect343CardHTML() {
  mktExpect343Tick();
  var v = mktExpect343View();
  var msg = _me343Msg;
  _me343Msg = '';
  var btnStyle = 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;border:1px solid var(--line,#888)';
  var boxStyle = 'border:1px solid var(--line,rgba(128,128,128,.35));border-radius:10px;padding:9px 11px;margin-top:9px;background:rgba(128,160,200,.05)';
  var kpi = function (label, val, sub) {
    return '<div class="mktexpect-kpi" style="flex:1;min-width:120px">'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700">' + _me343Esc(label) + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + _me343Esc(val) + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + _me343Esc(sub) + '</div></div>';
  };
  var kpis = mktExpect343Kpis().map(function (r) { return kpi(r[0], r[1], r[2]); }).join('');
  var topicRows = v.topics.map(function (t) {
    return '<div class="mktexpect-topic" style="padding:6px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + _me343Line((t.present ? '● ' : '▲ ') + t.name + '：' + t.headline + '。')
      + _me343MutLine(t.text)
      + '</div>';
  }).join('');
  var r = v.research;
  var topicName = { trend: '商圈消费趋势', rival: '竞品打法', guests: '客群变化' };
  var verdictRows = r ? _me343TopicIds.filter(function (id) { return r.verdicts[id]; })
    .map(function (id) {
      return _me343MutLine('· ' + topicName[id] + '结论：' + r.verdicts[id]);
    }).join('') : '';
  var researchBox;
  if (r && !r.expired) {
    researchBox = _me343Line(r.statusMark + ' ' + r.status + '：' + r.commissionedTxt
      + '委托，花了 ' + _me343Money(r.cost) + '，结论' + r.startTxt + '起管到' + r.untilTxt
      + (r.active ? '，还剩 ' + r.daysLeft + ' 天' : '')
      + '。查清了 ' + r.sourcesPresent + ' 题，这段时间办的活动照着结论招客更准，至多多 '
      + _me343Round(r.claimMax * 100, 2) + '%；没办活动的日子一分不变。管期内不重复委托。')
      + verdictRows;
  } else if (r && r.inCooldown) {
    researchBox = _me343Line('■ 上一轮结论已到期：管到' + r.untilTxt
      + '，活动招客已回到寻常样子。办完至少歇 ' + _me343Params.cooldownDays + ' 天，'
      + _me343Date(r.cooldownUntilDay + 1) + '起才能委托下一轮。');
  } else {
    researchBox = _me343Line('○ 还没委托市场研究。委托一轮花 ' + _me343Money(_me343Params.cost)
      + '，请人把商圈、竞品、客群三题查清定版，结论明日起管 ' + _me343Params.days
      + ' 天；这段时间办的活动招客至多多 0.3%，没办活动的日子一分不变。')
      + (v.quote.can
        ? '<div><button class="actBtn mktexpect-btn" data-mktexpect-commission="1" style="' + btnStyle
          + '">委托市场研究 · 花 ' + _me343Money(_me343Params.cost) + ' · 管 ' + _me343Params.days + ' 天</button></div>'
        : _me343MutLine('▲ ' + v.quote.why));
  }
  var logRows = v.log.map(function (x) {
    return '<div class="mktexpect-log" style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.8">· '
      + _me343Esc(_me343Date(x.day)) + ' ' + _me343Esc(x.text) + '</div>';
  }).join('');
  return '<div class="miniCard glass mktexpect-card" id="mktexpect-card" style="margin-bottom:12px">'
    + '<h4>市场研究与市场对增长的看法</h4>'
    + '<div class="mktexpect-kpis" style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote mktexpect-note" style="margin:6px 0">办活动之前先看清三件事：商圈里客人爱为什么花钱、对手在使什么招、店门口多半是什么样的人。'
    + '三题都照现有账面摆，查不到的明说暂缺；委托一轮研究把结论定版，活动照着结论招客更准一小截。</div>'
    + (msg ? '<div class="mktexpect-msg" role="status" aria-live="polite" style="font-size:12px;font-weight:800;line-height:1.8;margin:6px 0;border-left:3px solid var(--gold,#F09A1F);padding-left:10px">'
      + _me343Esc(msg) + '</div>' : '')
    + _me343MutLine('眼下是' + v.dateTxt + '。')
    + '<div class="mktexpect-box" style="' + boxStyle + '">'
    + '<div style="font-size:13px;font-weight:800">三题速览</div>'
    + topicRows + '</div>'
    + '<div class="mktexpect-box" style="' + boxStyle + '">'
    + '<div style="font-size:13px;font-weight:800">委托市场研究</div>'
    + researchBox + '</div>'
    + '<div class="mktexpect-box" style="' + boxStyle + '">'
    + '<div style="font-size:13px;font-weight:800">市场对增长的看法</div>'
    + _me343Line('● ' + v.market.label + '：' + v.market.text)
    + _me343MutLine(v.market.note)
    + '</div>'
    + (logRows ? '<div style="margin-top:9px">' + logRows + '</div>' : '')
    + '</div>';
}
function _me343Confirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function mktExpect343Bind(box, redraw) {
  if (!box || !box.querySelectorAll) return;
  var done = function (r) {
    if (r && !r.ok && r.msg) _me343Msg = r.msg;
    if (typeof redraw === 'function') redraw();
  };
  box.querySelectorAll('[data-mktexpect-commission]').forEach(function (btn) {
    btn.addEventListener('click', function () {
      var q = mktExpect343Quote();
      if (!q.can) { done({ ok: false, msg: q.why }); return; }
      if (!_me343Confirm('委托一轮市场研究，花 ' + _me343Money(q.cost)
        + ' 把商圈、竞品、客群三题查清定版，结论' + q.startTxt + '起管到' + q.untilTxt
        + '，这段时间办的活动招客至多多 ' + _me343Round(q.claimMax * 100, 2)
        + '%。钱从账上真扣，确认吗？')) return;
      var run = function (opts) { return mktExpect343Commission(opts); };
      var r = run({});
      if (r && r.needFounderConfirm && _me343Confirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r);
    });
  });
}
function mktExpect343Mount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="mktexpect-box"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#mktexpect-box');
  if (!box) return;
  var draw = function () {
    box.innerHTML = mktExpect343CardHTML();
    mktExpect343Bind(box, draw);
  };
  draw();
}
