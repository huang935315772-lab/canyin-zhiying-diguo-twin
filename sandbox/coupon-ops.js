/* ================= 优惠券中心（sandbox/coupon-ops.js）v3.34 =================
 * 券发给谁，比发多少更要紧。同一张满50减10摆在五类客人面前：
 * 价格敏感与低频客人多半是被券多招来的，忠诚与高频客人核销
 * 也不少，可大半本来就会来，券面让给他们多半是白让；高收入
 * 客人图新鲜不图便宜，券对他们也使不上劲。全客群无差别发券
 * 看着热闹，增量最差——发之前卡面就把预计核销、增量单与白
 * 让利摆清楚，老板亲手选人群、档位、张数再发。
 * 发放费真扣现金（制券、投放、客服），大额过大事门；拒绝时
 * 一分不动、不落键。同时在发的券至多三批，同一类客人七天内
 * 只发一批，防着券发滥了客人就不当回事。
 * 核销按人群脾气确定性演算：定向人群核销高、增量单占比高；
 * 忠诚/高频核销不低但多为本就会来，蚕食让利单独摆明。每日
 * 核销张数、让利额、增量单都摆在卡面；来客增量只经营销活动
 * 账一处出口（couponTrafficClaim 交给活动账差额合并，券排在
 * 活动之后认同一批客人，与活动/团购/临期特价不双计），券
 * 本身至多多招 1.2 个百分点，没发券恒为零、开局零变化。
 * 到期复盘算增量不算热闹：增量收益＝增量单×每单毛利－让利
 * －发放费－新增履约成本，回报率摆明，亏了明说哪类客人白
 * 让利。客单按券门槛上浮估、每单毛利按平日约剩三成八估，
 * 卡面明说这是按平日估的，不冒充精确数。让利只在复盘里算
 * 营销花费一处，营收那边不要再扣一遍。
 * 金额口径与营销活动账一致用元；入参 faceC/thresholdC 是分
 * （满50减10 即 thresholdC=5000、faceC=1000）。
 * 状态挂 GAME.state.cross.coupon334（随全量克隆进存档，格式
 * 仍为 1），懒种子：只看不落键，第一次发券才落键；旧档没有
 * 这一格照常打开。文案只写游戏世界里的事，日期一律年月日。
 * 集成（集成组）接线点：
 *   - 本文件排在 marketing-ledger-ops.js 之后拼入（活动账里
 *     已把 couponTrafficClaim 作为一笔认领纳入差额合并，函数
 *     不在场时活动账行为逐位不变）。
 *   - 界面：品牌营销中心页（marketing/abtest.js 的
 *     abCenterHTML/abBindCenter）摆 couponCardHTML() 后
 *     couponBind(box, 重画函数) 绑发券按钮与预览；也可挂
 *     couponMount(el) 一行。
 *   - 日界调 couponTick(day) 一行（到期提醒复盘，不调也不丢
 *     账，打开卡片会补，重复调不重复记）；读档后调
 *     couponRestore(存档里的 cross.coupon334，旧档传
 *     undefined)。 */
var _cpnParams = {
  activeCap: 3,            /* 同时在发的券至多三批 */
  cooldownDays: 7,         /* 同一类客人七天内只发一批 */
  countMin: 100, countMax: 20000,
  daysMin: 3, daysMax: 30,
  trafficCap: 0.012,       /* 券本身来客增量至多多 1.2 个百分点 */
  issueBaseFee: 200,       /* 每批制券与投放底费（元，真扣） */
  issuePerCoupon: 0.2,     /* 每张券的发放费（元，真扣） */
  fulfillPerOrder: 3,      /* 增量单每单多花的履约钱（元，复盘估） */
  marginRate: 0.38,        /* 每单约剩的毛利份量，按平日估 */
  batchCap: 60, logCap: 40,
};
/* 五类客人对券的脾气：redeem 是发出去的券最后被用掉的份量，
 * fresh 是核销的单里真正被券多招来的份量（余下是本来就会来
 * 的，券面让给他们是白让）。与招客四步的五类客人同一口径：
 * 价格敏感/低频增量占比高，忠诚/高频多半蚕食。 */
var _cpnAudiences = {
  price:      { name: '价格敏感', redeem: 0.62, fresh: 0.78,
    trait: '见优惠最容易动心，券发给他们多半是真多招来客人' },
  loyal:      { name: '品牌忠诚', redeem: 0.58, fresh: 0.35,
    trait: '认准了这家店，不靠券也常来，券多半让给了本来就会来的人' },
  affluent:   { name: '高收入', redeem: 0.38, fresh: 0.60,
    trait: '不图便宜图新鲜，券使不上劲，新品与联名更招他们' },
  infrequent: { name: '低频', redeem: 0.48, fresh: 0.85,
    trait: '平日很少下馆子，一张对路的券能把他们唤醒，增量最实在' },
  frequent:   { name: '高频', redeem: 0.68, fresh: 0.28,
    trait: '下单最勤、核销最高，可大半本来就会来，优惠多半白让' },
  all:        { name: '全客群', redeem: 0.55, fresh: 0.58,
    trait: '无差别发给所有人：忠诚与高频客人顺手就把券用了，增量最差' },
};
var _cpnAudienceOrder = ['price', 'infrequent', 'affluent', 'loyal', 'frequent', 'all'];
/* 档位：满多少减多少（元）。折扣太深的券不发，免得卖一单亏一单。 */
var _cpnTiers = [
  { threshold: 30, face: 5 }, { threshold: 50, face: 10 },
  { threshold: 80, face: 15 }, { threshold: 100, face: 20 },
  { threshold: 150, face: 30 },
];
var _cpnMsg = '';
function _cpnNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _cpnRound(v, digits) {
  var p = Math.pow(10, digits == null ? 2 : digits);
  return Math.round(v * p) / p;
}
function _cpnHas(obj, key) {
  return !!obj && Object.prototype.hasOwnProperty.call(obj, key);
}
function _cpnBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _cpnDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _cpnDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _cpnMoney(n) { return '¥' + Math.round(n || 0).toLocaleString('zh-CN'); }
function _cpnEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _cpnOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
function _cpnCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _cpnStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_cpnBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _cpnOpen(s) {
  /* 白名单：只有营业中算开门（缺失状态按旧档兼容）；筹备中、
   * 装修中、停业等未知状态一律不算营业。 */
  return !!s && (!s.status || s.status === '营业中');
}
/* 人群入参：五类客人标识或中文名、全客群都认，其余不认。 */
function _cpnAudienceId(v) {
  if (_cpnHas(_cpnAudiences, v)) return v;
  var found = null;
  _cpnAudienceOrder.forEach(function (id) {
    if (_cpnAudiences[id].name === v || _cpnAudiences[id].name + '客人' === v) found = id;
  });
  return found;
}

/* ---------- 核销演算（纯算）：同一张券，五类人两种结局 ---------- */
/* 折扣越深越有人用、有效期越长用得越完，但都有边际：满50减10
 * 用七天是寻常样子，偏离它按份量缩放。增量单与本就会来的单
 * 两截正好凑满核销单，白让利＝本就会来那截的券面。 */
function _cpnEstimate(audience, faceYuan, thresholdYuan, count, days) {
  var a = _cpnAudiences[audience];
  var depth = thresholdYuan > 0 ? faceYuan / thresholdYuan : 0;
  var depthFactor = Math.max(0.6, Math.min(1.4, depth / 0.2));
  var daysFactor = Math.max(0.7, Math.min(1.25, Math.sqrt(days / 7)));
  var redeemRate = Math.max(0.05, Math.min(0.92, a.redeem * depthFactor * daysFactor));
  var freshShare = Math.max(0.05, Math.min(0.95,
    a.fresh + (depthFactor - 1) * 0.05));
  var redeemed = Math.round(count * redeemRate);
  var freshOrders = Math.round(redeemed * freshShare);
  var wouldComeOrders = redeemed - freshOrders;
  var discount = Math.round(redeemed * faceYuan);
  var cannibalization = Math.round(wouldComeOrders * faceYuan);
  var issueFee = Math.round(_cpnParams.issueBaseFee + count * _cpnParams.issuePerCoupon);
  /* 客单按门槛上浮估（用券的客人多半凑过门槛再添一点），
   * 每单毛利按平日约剩三成八估，卡面明说是估的。 */
  var ticket = Math.round(thresholdYuan * 1.1);
  var marginPerOrder = _cpnRound(ticket * _cpnParams.marginRate, 2);
  var grossGain = Math.round(freshOrders * marginPerOrder);
  var fulfillment = Math.round(freshOrders * _cpnParams.fulfillPerOrder);
  var totalCost = discount + issueFee + fulfillment;
  var net = grossGain - totalCost;
  return {
    audience: audience, audienceName: a.name, trait: a.trait,
    faceYuan: faceYuan, thresholdYuan: thresholdYuan,
    count: count, days: days,
    redeemRate: _cpnRound(redeemRate, 4), freshShare: _cpnRound(freshShare, 4),
    redeemed: redeemed, freshOrders: freshOrders,
    wouldComeOrders: wouldComeOrders,
    discount: discount, cannibalization: cannibalization,
    issueFee: issueFee, fulfillment: fulfillment,
    ticket: ticket, marginPerOrder: marginPerOrder,
    grossGain: grossGain, totalCost: totalCost, net: net,
    roi: totalCost > 0 ? _cpnRound(net / totalCost, 4) : null,
    /* 来客增量随增量单饱和：券发得再多，同一批街坊也就这么多，
     * 至多多招 1.2 个百分点。 */
    trafficClaim: _cpnRound(_cpnParams.trafficCap * (1 - Math.exp(-freshOrders / 800)), 4),
  };
}
/* 一批券用到某一天为止的进度：核销前多后少地摊到有效期内，
 * 累计到到期日正好是全批核销数，不多不少。 */
function _cpnProgress(batch, day) {
  var est = _cpnEstimate(batch.audience, batch.faceC / 100, batch.thresholdC / 100,
    batch.count, batch.days);
  var elapsed = Math.max(0, Math.min(batch.days, day - batch.startDay + 1));
  var frac = batch.days > 0 ? 1 - Math.pow(1 - elapsed / batch.days, 1.3) : 1;
  var redeemed = Math.round(est.redeemed * frac);
  var freshOrders = Math.round(est.freshOrders * frac);
  return {
    elapsedDays: elapsed, frac: _cpnRound(frac, 4),
    redeemed: redeemed, freshOrders: freshOrders,
    wouldComeOrders: redeemed - freshOrders,
    discount: Math.round(redeemed * batch.faceC / 100),
    cannibalization: Math.round((redeemed - freshOrders) * batch.faceC / 100),
    estimate: est,
  };
}
/* 某一天这一批券的当日核销（累计相减，当天没在有效期恒零）。 */
function _cpnDaily(batch, day) {
  if (day < batch.startDay || day > batch.endDay) {
    return { redeemed: 0, freshOrders: 0, discount: 0, cannibalization: 0 };
  }
  var upTo = _cpnProgress(batch, day);
  var before = _cpnProgress(batch, day - 1);
  return {
    redeemed: upTo.redeemed - before.redeemed,
    freshOrders: upTo.freshOrders - before.freshOrders,
    discount: upTo.discount - before.discount,
    cannibalization: upTo.cannibalization - before.cannibalization,
  };
}

/* ---------- 状态：懒种子只看不落键、坏档清洗 ---------- */
function _cpnHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.coupon334 && typeof GAME.state.cross.coupon334 === 'object' && !Array.isArray(GAME.state.cross.coupon334)); } catch (e) { return false; }
}
function _cpnBlank(today) {
  return { v: 1, seq: 0, engagedDay: today, batches: [],
    stats: { issued: 0, coupons: 0, spent: 0 }, log: [] };
}
function _cpnCleanBatch(raw, today) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw) || _cpnBadId(raw.id)) return null;
  var audience = _cpnAudienceId(raw.audience);
  if (!audience) return null;
  var faceC = Math.round(_cpnNum(raw.faceC, 100, 5000, 1000));
  var thresholdC = Math.round(_cpnNum(raw.thresholdC, 1000, 30000, 5000));
  /* 与发券报价同一档位口径：减得达到门槛四成的券不认
   * （满11减10 这类坏档整批作废，不钳成寻常券白给好处）。 */
  if (faceC >= thresholdC || faceC / thresholdC > 0.4) return null;
  var issuedDay = Math.round(_cpnNum(raw.issuedDay, 0, 100000, today));
  if (issuedDay > today) return null; /* 还没发出去的批次不认 */
  var days = Math.round(_cpnNum(raw.days, _cpnParams.daysMin, _cpnParams.daysMax, 7));
  var count = Math.round(_cpnNum(raw.count, 1, _cpnParams.countMax, 0));
  if (!(count > 0)) return null;
  /* 发放费按张数重算下限：零费/少费的坏档按真发一批的费记账，
   * 复盘里一分不少算，免得白发券还显得挣钱。 */
  var feeFloor = Math.round(_cpnParams.issueBaseFee + count * _cpnParams.issuePerCoupon);
  return {
    id: String(raw.id).slice(0, 40), audience: audience,
    faceC: faceC, thresholdC: thresholdC, count: count, days: days,
    issuedDay: issuedDay, startDay: issuedDay, endDay: issuedDay + days - 1,
    issueFee: Math.max(feeFloor, Math.round(_cpnNum(raw.issueFee, 0, 100000, 0))),
    expiredNotified: raw.expiredNotified ? 1 : 0,
  };
}
function _cpnClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  var today = _cpnDay();
  st.v = 1;
  st.seq = Math.round(_cpnNum(st.seq, 0, 1000000, 0));
  st.engagedDay = Math.min(today, Math.round(_cpnNum(st.engagedDay, 0, 100000, 0)));
  var seen = Object.create(null);
  var kept = [];
  (Array.isArray(st.batches) ? st.batches : []).slice(0, 400).forEach(function (raw) {
    var b = _cpnCleanBatch(raw, today);
    if (!b || seen[b.id]) return;
    /* 与发券同一规矩清洗：同一类客人七天内只发一批、同时在发
     * 至多三批（按有效期重叠算）。坏档塞十批同发，超出的整批
     * 作废，不让聚合与档位被坏档绕过。 */
    var sameTooSoon = kept.some(function (k) {
      return k.audience === b.audience
        && Math.abs(b.issuedDay - k.issuedDay) < _cpnParams.cooldownDays;
    });
    if (sameTooSoon) return;
    var overlapping = kept.filter(function (k) {
      return b.startDay <= k.endDay && k.startDay <= b.endDay;
    }).length;
    if (overlapping >= _cpnParams.activeCap) return;
    seen[b.id] = true;
    kept.push(b);
  });
  st.batches = kept;
  /* 记满时先腾早已到期的批次，在发的绝不顶掉 */
  while (st.batches.length > _cpnParams.batchCap) {
    var idx = -1;
    for (var i = 0; i < st.batches.length; i++) {
      if (st.batches[i].endDay < today) { idx = i; break; }
    }
    if (idx < 0) break;
    st.batches.splice(idx, 1);
  }
  st.batches.forEach(function (b) {
    var m = /^cpn(\d+)$/.exec(b.id);
    if (m) st.seq = Math.max(st.seq, Math.round(+m[1]) || 0);
  });
  var stats = (st.stats && typeof st.stats === 'object' && !Array.isArray(st.stats)) ? st.stats : {};
  st.stats = {
    issued: Math.round(_cpnNum(stats.issued, 0, 100000, 0)),
    coupons: Math.round(_cpnNum(stats.coupons, 0, 100000000, 0)),
    spent: Math.round(_cpnNum(stats.spent, 0, 100000000, 0)),
  };
  st.log = (Array.isArray(st.log) ? st.log : [])
    .filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, _cpnParams.logCap).map(function (x) {
      return { day: Math.round(_cpnNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 320) };
    });
  Object.keys(st).forEach(function (k) {
    if (['v', 'seq', 'engagedDay', 'batches', 'stats', 'log'].indexOf(k) < 0) delete st[k];
  });
  return st;
}
function _cpnPeek() {
  if (!_cpnHasState()) return null;
  try { return _cpnClean(GAME.state.cross.coupon334); } catch (e) { return null; }
}
function _cpnEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_cpnHasState()) GAME.state.cross.coupon334 = _cpnBlank(_cpnDay());
  return _cpnClean(GAME.state.cross.coupon334);
}
/* 读档后以存档为准：传存档里的 coupon334，旧档传 undefined 删掉残留。 */
function couponRestore(saved) {
  if (arguments.length === 0) return _cpnPeek();
  _cpnMsg = ''; /* 读档不串档：上一局卡上话不带进新局 */
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.coupon334 = _cpnClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.coupon334;
  }
  return _cpnPeek();
}
function _cpnLog(st, day, text) {
  st.log.unshift({ day: day, text: text });
  if (st.log.length > _cpnParams.logCap) st.log.length = _cpnParams.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('品牌营销中心', '优惠券', text, '经营'); } catch (e) {}
}
function _cpnActive(st, day) {
  return (st ? st.batches : []).filter(function (b) {
    return day >= b.startDay && day <= b.endDay;
  });
}
function _cpnFind(st, id) {
  if (!st || _cpnBadId(id)) return null;
  var found = null;
  st.batches.forEach(function (b) { if (b.id === String(id)) found = b; });
  return found;
}

/* ---------- 付钱：现金一处真扣，大额过大事门 ---------- */
function _cpnSpend(amount, why, batchId) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why,
        { acct: 'misc', bizRef: { type: 'coupon334', id: String(batchId || '') }, memo: why }));
  } catch (e) { return false; }
}
function _cpnGate(fee, opts, what) {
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
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _cpnMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _cpnGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _cpnGateCommit(opts) {
  try { if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts); } catch (e) {}
}

/* ---------- 发券前先算清：预计核销、增量与白让利摆在眼前 ---------- */
function couponQuote(opts) {
  opts = _cpnOpts(opts);
  var today = _cpnDay();
  var audience = _cpnAudienceId(opts.audience);
  if (!audience) {
    return { ok: false, reason: 'audience',
      msg: '券得说清发给哪类客人：价格敏感、品牌忠诚、高收入、低频、高频，或全客群无差别发，一分没动。' };
  }
  /* faceC/thresholdC 是分；也认 face/threshold 按元填 */
  var faceC = opts.faceC != null ? Math.round(+opts.faceC || 0)
    : Math.round((+opts.face || 0) * 100);
  var thresholdC = opts.thresholdC != null ? Math.round(+opts.thresholdC || 0)
    : Math.round((+opts.threshold || 0) * 100);
  if (!(faceC >= 100 && faceC <= 5000) || !(thresholdC >= 1000 && thresholdC <= 30000)
      || faceC >= thresholdC || faceC / thresholdC > 0.4) {
    return { ok: false, reason: 'tier',
      msg: '券面档位不对：满多少减多少得在寻常档位里（如满50减10），减得比满的还多、或一减就是四成以上的券不发，一分没动。' };
  }
  var count = Math.round(+opts.count || 0);
  if (count < _cpnParams.countMin || count > _cpnParams.countMax) {
    return { ok: false, reason: 'count',
      msg: '一批券发 ' + _cpnParams.countMin.toLocaleString('zh-CN') + ' 到 '
        + _cpnParams.countMax.toLocaleString('zh-CN') + ' 张，张数定准了再发，一分没动。' };
  }
  var days = Math.round(+opts.days || 7);
  if (days < _cpnParams.daysMin || days > _cpnParams.daysMax) {
    return { ok: false, reason: 'days',
      msg: '券的有效期定 ' + _cpnParams.daysMin + ' 到 ' + _cpnParams.daysMax + ' 天，日子定准了再发，一分没动。' };
  }
  var est = _cpnEstimate(audience, faceC / 100, thresholdC / 100, count, days);
  var st = _cpnPeek();
  var active = _cpnActive(st, today);
  var can = true, reason = '', why = '';
  var lastSame = null;
  (st ? st.batches : []).forEach(function (b) {
    if (b.audience === audience && (!lastSame || b.issuedDay > lastSame.issuedDay)) lastSame = b;
  });
  if (lastSame && today < lastSame.issuedDay + _cpnParams.cooldownDays) {
    can = false; reason = 'cooldown';
    why = '上一批给' + est.audienceName + '客人的券是' + _cpnDate(lastSame.issuedDay)
      + '发的，同一类客人七天内只发一批，' + _cpnDate(lastSame.issuedDay + _cpnParams.cooldownDays)
      + '再发下一批，免得券发滥了客人就不当回事。';
  } else if (active.length >= _cpnParams.activeCap) {
    can = false; reason = 'full';
    why = '眼下已经有 ' + active.length + ' 批券在发（至多同时三批），等一批到期再发新的，免得客人手里攒一堆券分不清。';
  }
  var cash = _cpnCash();
  if (can && cash != null && cash < est.issueFee) {
    can = false; reason = 'cash';
    why = '账上现金只有 ' + _cpnMoney(cash) + '，这批券的发放费要 ' + _cpnMoney(est.issueFee)
      + '，先把现金腾出来再发。';
  }
  return {
    ok: true, can: can, reason: reason, why: why, today: today,
    audience: audience, audienceName: est.audienceName, trait: est.trait,
    faceC: faceC, thresholdC: thresholdC, count: count, days: days,
    startDay: today, endDay: today + days - 1,
    startTxt: _cpnDate(today), endTxt: _cpnDate(today + days - 1),
    activeCount: active.length, estimate: est, cost: est.issueFee,
  };
}
/* 老板亲手定向发券：全过了才真扣发放费、才落键；拒绝零副作用。 */
function couponIssue(opts) {
  opts = _cpnOpts(opts);
  var q = couponQuote(opts);
  if (!q.ok) return q;
  var est = q.estimate;
  var label = '满' + (q.thresholdC / 100) + '减' + (q.faceC / 100);
  var what = '给' + q.audienceName + '客人发 ' + q.count.toLocaleString('zh-CN') + ' 张' + label + '券';
  if (!q.can) return { ok: false, reason: q.reason, cost: q.cost, quote: q, msg: q.why + '一分没动。' };
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) {
    return { ok: false, reason: 'state', cost: q.cost, msg: what + '眼下办不了，钱一分没动。' };
  }
  if (!_cpnStores().filter(_cpnOpen).length) {
    return { ok: false, reason: 'store', cost: q.cost,
      msg: '眼下没有营业中的门店，券发出去也没地方用；把店开起来再发，一分没动。' };
  }
  var blocked = _cpnGate(q.cost, opts, what);
  if (blocked) { blocked.quote = q; return blocked; }
  var why = '优惠券发放：' + label + '发给' + q.audienceName + '客人 '
    + q.count.toLocaleString('zh-CN') + ' 张（制券、投放与客服）';
  if (!_cpnSpend(q.cost, why, '')) {
    _cpnGateRollback(opts);
    return { ok: false, reason: 'cash', cost: q.cost, quote: q, msg: what + '没办成，钱一分没动，稍后再发。' };
  }
  _cpnGateCommit(opts);
  var st = _cpnEnsure();
  st.seq++;
  var batch = {
    id: 'cpn' + st.seq, audience: q.audience,
    faceC: q.faceC, thresholdC: q.thresholdC, count: q.count, days: q.days,
    issuedDay: q.today, startDay: q.startDay, endDay: q.endDay,
    issueFee: q.cost, expiredNotified: 0,
  };
  st.batches.push(batch);
  st.stats.issued++;
  st.stats.coupons += q.count;
  st.stats.spent += q.cost;
  var text = label + '券发给' + q.audienceName + '客人了：共 ' + q.count.toLocaleString('zh-CN')
    + ' 张，' + q.startTxt + '至' + q.endTxt + '可用，发放费花了 ' + _cpnMoney(q.cost)
    + '。预计核销约 ' + est.redeemed.toLocaleString('zh-CN') + ' 张，其中真多招来的约 '
    + est.freshOrders.toLocaleString('zh-CN') + ' 单，本来就会来、白让利约 '
    + _cpnMoney(est.cannibalization) + '。' + q.trait + '。';
  _cpnLog(st, q.today, text);
  _cpnMsg = '✔ ' + text;
  return { ok: true, batch: batch, quote: q, estimate: est, cost: q.cost, msg: '✔ ' + text };
}

/* ---------- 来客增量：只交活动账差额合并，券排活动之后 ---------- */
/* 眼下在发的券合起来能多招多少客（只读）：各批按当日增量单
 * 饱和合算，至多多 1.2 个百分点；没发券、券到期、店关着门
 * 一律恒零。活动账拿它与活动/团购/临期特价认同一批客人，
 * 只补差额，不在这里另加一截。 */
function couponTrafficClaim(storeOrId, day) {
  var st = _cpnPeek();
  if (!st) return 0;
  var d = (day == null) ? _cpnDay() : Math.round(_cpnNum(day, 0, 100000, _cpnDay()));
  var storeId = (storeOrId && typeof storeOrId === 'object') ? storeOrId.id : storeOrId;
  if (storeId != null) {
    /* 指定了店就先核真实名单：不存在的店、没营业的店一律零，
     * 不认传进来的假店对象自报营业。没指定店才是全店合算。 */
    if (_cpnBadId(storeId)) return 0;
    var store = null;
    _cpnStores().forEach(function (s) { if (String(s.id) === String(storeId)) store = s; });
    if (!store || !_cpnOpen(store)) return 0;
  }
  var freshToday = 0;
  _cpnActive(st, d).forEach(function (b) {
    freshToday += _cpnDaily(b, d).freshOrders;
  });
  if (!(freshToday > 0)) return 0;
  /* 当日增量单摊到全批口径再饱和，与发券预览同一把尺 */
  var claim = _cpnParams.trafficCap * (1 - Math.exp(-freshToday * 7 / 800));
  return _cpnRound(Math.min(_cpnParams.trafficCap, claim), 4);
}

/* ---------- 到期复盘：增量收益与回报率，亏了明说白让利 ---------- */
function _cpnReviewOf(batch) {
  var est = _cpnEstimate(batch.audience, batch.faceC / 100, batch.thresholdC / 100,
    batch.count, batch.days);
  /* 发放费按真扣的那笔算，不按今天重估 */
  var totalCost = est.discount + batch.issueFee + est.fulfillment;
  var net = est.grossGain - totalCost;
  var name = _cpnAudiences[batch.audience].name;
  var verdict = net > 0
    ? '这批券真挣了 ' + _cpnMoney(net)
    : net < 0
      ? '这批券亏了 ' + _cpnMoney(-net) + '：核销的 ' + est.redeemed.toLocaleString('zh-CN')
        + ' 张里有 ' + est.wouldComeOrders.toLocaleString('zh-CN') + ' 张是' + name
        + '客人本来就会来用的，白让利 ' + _cpnMoney(est.cannibalization)
        + '，热闹没换成钱'
      : '这批券不赚不亏，钱花了个平手';
  return {
    id: batch.id, audience: batch.audience, audienceName: name,
    label: '满' + (batch.thresholdC / 100) + '减' + (batch.faceC / 100),
    count: batch.count, days: batch.days,
    startDay: batch.startDay, endDay: batch.endDay,
    startTxt: _cpnDate(batch.startDay), endTxt: _cpnDate(batch.endDay),
    redeemed: est.redeemed, freshOrders: est.freshOrders,
    wouldComeOrders: est.wouldComeOrders,
    ticket: est.ticket, marginPerOrder: est.marginPerOrder,
    grossGain: est.grossGain, discount: est.discount,
    cannibalization: est.cannibalization, issueFee: batch.issueFee,
    fulfillment: est.fulfillment, totalCost: totalCost, net: net,
    roi: totalCost > 0 ? _cpnRound(net / totalCost, 4) : null,
    verdict: verdict,
    basisTxt: '客单按用券客人凑过门槛估约 ' + _cpnMoney(est.ticket)
      + '、每单毛利按平日约剩三成八估 ' + _cpnMoney(est.marginPerOrder)
      + '，是按平日估的数，不是逐单对出来的。',
  };
}
function couponReview(id) {
  var st = _cpnPeek();
  var today = _cpnDay();
  if (id != null) {
    var batch = _cpnFind(st, id);
    if (!batch) return { ok: false, reason: 'none', msg: '没找着这批券，先看在发与到期的券再复盘。' };
    if (today <= batch.endDay) {
      var prog = _cpnProgress(batch, today);
      return { ok: false, reason: 'running', batch: batch, progress: prog,
        msg: '这批券' + _cpnDate(batch.endDay) + '才到期，眼下已核销约 '
          + prog.redeemed.toLocaleString('zh-CN') + ' 张、增量单约 '
          + prog.freshOrders.toLocaleString('zh-CN') + ' 单；到期后再复盘定性。' };
    }
    var review = _cpnReviewOf(batch);
    return { ok: true, review: review,
      msg: '「' + review.label + '发给' + review.audienceName + '客人」复盘：增量单 '
        + review.freshOrders.toLocaleString('zh-CN') + ' 单带来毛利 ' + _cpnMoney(review.grossGain)
        + '，扣让利 ' + _cpnMoney(review.discount) + '（其中白让利 '
        + _cpnMoney(review.cannibalization) + '）、发放费 ' + _cpnMoney(review.issueFee)
        + '、新增履约 ' + _cpnMoney(review.fulfillment) + '，' + review.verdict
        + (review.roi == null ? '' : '，回报率 ' + _cpnRound(review.roi * 100, 1) + '%') + '。' };
  }
  var reviews = (st ? st.batches : []).filter(function (b) { return today > b.endDay; })
    .map(_cpnReviewOf);
  return {
    ok: true, reviews: reviews,
    netTotal: reviews.reduce(function (s, r) { return s + r.net; }, 0),
    msg: reviews.length
      ? '到期的券共 ' + reviews.length + ' 批，增量收益合计 '
        + (reviews.reduce(function (s, r) { return s + r.net; }, 0) >= 0 ? '挣了 ' : '亏了 ')
        + _cpnMoney(Math.abs(reviews.reduce(function (s, r) { return s + r.net; }, 0))) + '。'
      : '还没有到期的券，等一批券到期了再复盘。',
  };
}
/* 日界/懒推进：到期提醒复盘一次，重复调不重复记；没发过券
 * 直接返回、不落键。 */
function couponTick(day) {
  var out = { expired: 0 };
  if (!_cpnHasState()) return out;
  /* 目标日钳到今天：传未来日子等同今天，不提前标过期。 */
  var today = (day == null) ? _cpnDay()
    : Math.min(_cpnDay(), Math.round(_cpnNum(day, 0, 100000, _cpnDay())));
  var st = _cpnEnsure();
  if (!st) return out;
  st.batches.forEach(function (b) {
    if (today > b.endDay && !b.expiredNotified) {
      b.expiredNotified = 1;
      out.expired++;
      var r = _cpnReviewOf(b);
      _cpnLog(st, b.endDay + 1, '「' + r.label + '发给' + r.audienceName + '客人」到期了（'
        + r.startTxt + '至' + r.endTxt + '）：核销约 ' + r.redeemed.toLocaleString('zh-CN')
        + ' 张、增量单约 ' + r.freshOrders.toLocaleString('zh-CN') + ' 单，' + r.verdict + '。');
    }
  });
  return out;
}

/* ---------- 一屏读数（只读，不落键） ---------- */
function _cpnBatchView(b, today) {
  var prog = _cpnProgress(b, Math.min(today, b.endDay));
  var daily = _cpnDaily(b, today);
  return {
    id: b.id, audience: b.audience, audienceName: _cpnAudiences[b.audience].name,
    label: '满' + (b.thresholdC / 100) + '减' + (b.faceC / 100),
    faceC: b.faceC, thresholdC: b.thresholdC, count: b.count, days: b.days,
    startDay: b.startDay, endDay: b.endDay,
    startTxt: _cpnDate(b.startDay), endTxt: _cpnDate(b.endDay),
    issueFee: b.issueFee,
    status: today > b.endDay ? '已到期' : '在发',
    redeemedSoFar: prog.redeemed, freshSoFar: prog.freshOrders,
    discountSoFar: prog.discount, cannibalizationSoFar: prog.cannibalization,
    redeemedExpected: prog.estimate.redeemed,
    freshExpected: prog.estimate.freshOrders,
    todayRedeemed: daily.redeemed, todayFresh: daily.freshOrders,
    todayDiscount: daily.discount,
    review: today > b.endDay ? _cpnReviewOf(b) : null,
  };
}
function couponView() {
  var today = _cpnDay();
  var st = _cpnPeek();
  var batches = (st ? st.batches.slice().reverse() : []).map(function (b) {
    return _cpnBatchView(b, today);
  });
  var active = batches.filter(function (b) { return b.status === '在发'; });
  var expired = batches.filter(function (b) { return b.status === '已到期'; });
  return {
    today: today, dateTxt: _cpnDate(today), engaged: !!st,
    audiences: _cpnAudienceOrder.map(function (id) {
      return { id: id, name: _cpnAudiences[id].name, trait: _cpnAudiences[id].trait };
    }),
    tiers: _cpnTiers.map(function (t) {
      return { threshold: t.threshold, face: t.face,
        thresholdC: t.threshold * 100, faceC: t.face * 100,
        label: '满' + t.threshold + '减' + t.face };
    }),
    batches: batches, active: active, expired: expired,
    activeCount: active.length, activeCap: _cpnParams.activeCap,
    todayRedeemed: active.reduce(function (s, b) { return s + b.todayRedeemed; }, 0),
    todayFresh: active.reduce(function (s, b) { return s + b.todayFresh; }, 0),
    todayDiscount: active.reduce(function (s, b) { return s + b.todayDiscount; }, 0),
    trafficClaim: couponTrafficClaim(null, today),
    stats: st ? st.stats : { issued: 0, coupons: 0, spent: 0 },
    log: st ? st.log.slice(0, 6) : [],
  };
}
function couponKpis() {
  var v = couponView();
  var reviewedNet = v.expired.reduce(function (s, b) { return s + (b.review ? b.review.net : 0); }, 0);
  return [
    ['眼下在发的券', v.activeCount ? v.activeCount + ' 批' : '没有',
      v.activeCount ? '今日预计核销约 ' + v.todayRedeemed.toLocaleString('zh-CN') + ' 张' : '选一类客人定向发券'],
    ['今日增量单（约）', v.todayFresh.toLocaleString('zh-CN') + ' 单',
      '今日让利约 ' + _cpnMoney(v.todayDiscount)],
    ['券多招的客', v.trafficClaim > 0 ? '约多 ' + _cpnRound(v.trafficClaim * 100, 2) + '%' : '暂无',
      '与活动同一批客人只认一处'],
    ['到期复盘合计', v.expired.length ? (reviewedNet >= 0 ? '挣了 ' : '亏了 ') + _cpnMoney(Math.abs(reviewedNet)) : '还没有',
      v.expired.length ? '共 ' + v.expired.length + ' 批到期' : '到期后摆在这里'],
  ];
}
function couponEffect() {
  var v = couponView();
  return { engaged: v.engaged, active: v.activeCount,
    todayRedeemed: v.todayRedeemed, todayFresh: v.todayFresh,
    trafficClaim: v.trafficClaim, expired: v.expired.length };
}

/* ---------- 界面卡 ---------- */
function _cpnBtnStyle(hot) {
  return 'min-height:44px;padding:10px 14px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);' + (hot ? 'border:2px solid var(--acc,#2e7d5b);font-weight:800;' : '');
}
function _cpnInputStyle() {
  return 'min-height:44px;padding:8px 10px;margin:4px 6px 4px 0;border-radius:10px;'
    + 'border:1px solid var(--line,#888);width:118px;box-sizing:border-box;';
}
function _cpnPreviewHTML(q) {
  if (!q || !q.ok) return _cpnEsc(q ? q.msg : '');
  var e = q.estimate;
  return '发给<b>' + _cpnEsc(q.audienceName) + '客人</b> ' + q.count.toLocaleString('zh-CN')
    + ' 张满' + (q.thresholdC / 100) + '减' + (q.faceC / 100) + '，' + _cpnEsc(q.startTxt)
    + '至' + _cpnEsc(q.endTxt) + '可用，发放费真扣 ' + _cpnMoney(q.cost) + '。'
    + '预计核销约 ' + e.redeemed.toLocaleString('zh-CN') + ' 张、让利约 ' + _cpnMoney(e.discount)
    + '，其中真多招来的约 ' + e.freshOrders.toLocaleString('zh-CN') + ' 单，'
    + '本来就会来、白让利约 ' + _cpnMoney(e.cannibalization) + '。'
    + '按平日估，这批券到期约' + (e.net >= 0 ? '▲挣 ' + _cpnMoney(e.net) : '▼亏 ' + _cpnMoney(-e.net))
    + (e.roi == null ? '' : '，回报率约 ' + _cpnRound(e.roi * 100, 1) + '%')
    + '。' + _cpnEsc(q.trait) + '。'
    + (q.can ? '' : '<b>' + _cpnEsc(q.why) + '</b>');
}
function couponCardHTML() {
  couponTick();
  var v = couponView();
  var msg = _cpnMsg;
  _cpnMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>'
      + '<div style="font-size:17px;font-weight:800">' + val + '</div>'
      + '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var kpis = couponKpis().map(function (r) { return kpi(r[0], _cpnEsc(r[1]), _cpnEsc(r[2])); }).join('');
  var audienceOpts = v.audiences.map(function (a) {
    return '<option value="' + a.id + '"' + (a.id === 'price' ? ' selected' : '') + '>'
      + _cpnEsc(a.name) + '客人</option>';
  }).join('');
  var tierOpts = v.tiers.map(function (t) {
    return '<option value="' + t.thresholdC + '|' + t.faceC + '"'
      + (t.threshold === 50 ? ' selected' : '') + '>' + _cpnEsc(t.label) + '</option>';
  }).join('');
  var preview = _cpnPreviewHTML(couponQuote(
    { audience: 'price', faceC: 1000, thresholdC: 5000, count: 1000, days: 7 }));
  var activeRows = v.active.map(function (b) {
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _cpnEsc(b.label) + ' · 发给' + _cpnEsc(b.audienceName) + '客人</b> '
      + '<span class="pill blue">在发 · 共 ' + b.count.toLocaleString('zh-CN') + ' 张</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + _cpnEsc(b.startTxt) + '至' + _cpnEsc(b.endTxt) + '可用。已核销约 '
      + b.redeemedSoFar.toLocaleString('zh-CN') + ' 张（预计全批约 '
      + b.redeemedExpected.toLocaleString('zh-CN') + ' 张），增量单约 '
      + b.freshSoFar.toLocaleString('zh-CN') + ' 单，让利约 ' + _cpnMoney(b.discountSoFar)
      + '，其中白让利约 ' + _cpnMoney(b.cannibalizationSoFar)
      + '。今日预计核销约 ' + b.todayRedeemed.toLocaleString('zh-CN') + ' 张、增量单约 '
      + b.todayFresh.toLocaleString('zh-CN') + ' 单。</div></div>';
  }).join('');
  var reviewRows = v.expired.slice(0, 6).map(function (b) {
    var r = b.review;
    return '<div style="padding:7px 0;border-bottom:1px solid var(--line,rgba(128,128,128,.25))">'
      + '<b>' + _cpnEsc(r.label) + ' · 发给' + _cpnEsc(r.audienceName) + '客人</b> '
      + '<span class="pill gold">已到期复盘</span>'
      + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + _cpnEsc(r.startTxt) + '至' + _cpnEsc(r.endTxt) + '：核销约 '
      + r.redeemed.toLocaleString('zh-CN') + ' 张、增量单约 ' + r.freshOrders.toLocaleString('zh-CN')
      + ' 单带来毛利 ' + _cpnMoney(r.grossGain) + '，扣让利 ' + _cpnMoney(r.discount)
      + '（白让利 ' + _cpnMoney(r.cannibalization) + '）、发放费 ' + _cpnMoney(r.issueFee)
      + '、新增履约 ' + _cpnMoney(r.fulfillment) + '，' + _cpnEsc(r.verdict)
      + (r.roi == null ? '' : '，回报率 ' + _cpnRound(r.roi * 100, 1) + '%')
      + '。' + _cpnEsc(r.basisTxt) + '</div></div>';
  }).join('');
  return '<div class="miniCard glass" id="couponCard" style="margin-bottom:12px"><h4>优惠券中心 · 定向发券</h4>'
    + '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' + kpis + '</div>'
    + '<div class="cpNote" style="margin:6px 0">券发给谁比发多少更要紧：价格敏感与低频客人多半是被券多招来的，忠诚与高频客人核销不少却大半本来就会来、券面多半白让，高收入客人图新鲜不图便宜。全客群无差别发券看着热闹，增量最差。发之前先看预计核销与白让利，再亲手发。</div>'
    + '<div class="toolRow"><span class="cnt couponMsg" role="status" aria-live="polite">' + _cpnEsc(msg) + '</span></div>'
    + '<div style="margin-top:8px"><div style="font-size:12.5px;font-weight:800">发一批券</div>'
    + '<label style="font-size:11.5px;font-weight:700">发给哪类客人 <select data-cpn-field="audience" style="'
    + _cpnInputStyle() + 'width:auto">' + audienceOpts + '</select></label>'
    + '<label style="font-size:11.5px;font-weight:700">档位 <select data-cpn-field="tier" style="'
    + _cpnInputStyle() + 'width:auto">' + tierOpts + '</select></label>'
    + '<label style="font-size:11.5px;font-weight:700">张数 <input type="number" min="100" max="20000" step="100" value="1000" data-cpn-field="count" style="'
    + _cpnInputStyle() + '"></label>'
    + '<label style="font-size:11.5px;font-weight:700">有效天数 <input type="number" min="3" max="30" step="1" value="7" data-cpn-field="days" style="'
    + _cpnInputStyle() + '"></label>'
    + '<div data-cpn-preview="1" aria-live="polite" style="font-size:12px;font-weight:700;line-height:1.7;margin:6px 0">' + preview + '</div>'
    + '<button class="actBtn" data-cpn-issue="1" style="' + _cpnBtnStyle(true)
    + '">按上面选的定向发券</button>'
    + '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.7">同时在发的券至多三批，同一类客人七天内只发一批；发放费从账上真扣，让利到期复盘时一并算清。</div></div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">在发的券</div>'
    + (activeRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">眼下没有在发的券。选一类客人定向发一批，核销进度摆在这里。</div>')
    + '</div>'
    + '<div style="margin-top:10px"><div style="font-size:12.5px;font-weight:800">到期复盘</div>'
    + (reviewRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:4px">还没有到期的券。到期后在这里算增量收益与回报率，亏了明说哪类客人白让利。</div>')
    + '</div>'
    + (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px;line-height:1.7">'
      + v.log.slice(0, 3).map(function (x) { return _cpnEsc(_cpnDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '')
    + '</div>';
}
function _cpnConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function _cpnReadForm(root) {
  var fields = {};
  root.querySelectorAll('[data-cpn-field]').forEach(function (inp) {
    fields[inp.getAttribute('data-cpn-field')] = inp.value;
  });
  var tier = String(fields.tier || '5000|1000').split('|');
  return {
    audience: fields.audience || 'price',
    thresholdC: Math.round(+tier[0] || 5000),
    faceC: Math.round(+tier[1] || 1000),
    count: Math.round(+fields.count || 0),
    days: Math.round(+fields.days || 0),
  };
}
function couponBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    _cpnMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var refreshPreview = function () {
    var box = null;
    root.querySelectorAll('[data-cpn-preview]').forEach(function (el) { box = el; });
    if (box) box.innerHTML = _cpnPreviewHTML(couponQuote(_cpnReadForm(root)));
  };
  root.querySelectorAll('[data-cpn-field]').forEach(function (inp) {
    if (inp.addEventListener) {
      inp.addEventListener('change', refreshPreview);
      inp.addEventListener('input', refreshPreview);
    }
  });
  root.querySelectorAll('[data-cpn-issue]').forEach(function (b) {
    b.addEventListener('click', function () {
      var form = _cpnReadForm(root);
      var q = couponQuote(form);
      if (!q.ok) { done(q.msg); return; }
      if (!q.can) { done(q.why + '一分没动。'); return; }
      var e = q.estimate;
      if (!_cpnConfirm('给' + q.audienceName + '客人发 ' + q.count.toLocaleString('zh-CN')
        + ' 张满' + (q.thresholdC / 100) + '减' + (q.faceC / 100) + '券，' + q.startTxt
        + '至' + q.endTxt + '可用，发放费真扣 ' + _cpnMoney(q.cost)
        + '。预计核销约 ' + e.redeemed.toLocaleString('zh-CN') + ' 张，其中白让利约 '
        + _cpnMoney(e.cannibalization) + '。确认吗？')) return;
      var run = function (opts) {
        var o = {}; Object.keys(form).forEach(function (k) { o[k] = form[k]; });
        Object.keys(opts || {}).forEach(function (k) { o[k] = opts[k]; });
        return couponIssue(o);
      };
      var r = run({});
      if (r && r.needFounderConfirm && _cpnConfirm(r.msg + '\n确认要办吗？')) {
        r = run({ founderConfirmed: true });
      }
      done(r && r.msg);
    });
  });
}
/* 品牌营销中心页挂载：把优惠券卡摆到眼前，按钮点完重画。 */
function couponMount(el) {
  if (!el || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="couponBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#couponBox');
  if (!box) return;
  var draw = function () {
    box.innerHTML = couponCardHTML();
    couponBind(box, draw);
  };
  draw();
}
