/* ================= 动态城市 · v2.35 起，v2.42 五动态深化（sandbox/dyncity.js 拼入，务必与源文件同步改） =================
   行人 / 配送 / 商业街区 / 城市环境四动态的纯演算：输入是游戏世界里真实的
   时段、门店客流、外卖单量、天气、街区门店与空置，输出决定地图上人流、
   骑手、招牌与空铺的多少快慢。无随机、无副作用，可单测。 */
(function (root) {
  'use strict';
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : d; };

  /* 时段人气：凌晨近乎无人，早市起、午市满、下午茶回落、晚市再满、夜宵渐收 */
  function hourCurve(hour) {
    var h = ((num(hour, 12) % 24) + 24) % 24;
    if (h < 5) return 0.04;
    if (h < 7) return 0.18;
    if (h < 10) return 0.55;          /* 早市 */
    if (h < 11) return 0.72;
    if (h < 14) return 1;             /* 午市 */
    if (h < 17) return 0.58;          /* 下午茶 */
    if (h < 21) return 0.96;          /* 晚市 */
    if (h < 23) return 0.42;          /* 夜宵 */
    return 0.14;
  }

  var WX_PED = { sun: 1, cloud: 0.96, rain: 0.78, storm: 0.52, snow: 0.7, fog: 0.82 };

  /* 行人强度 0.03–1：时段 × 客流倍率 × 天气 × 节假日 */
  function pedLevel(o) {
    o = o || {};
    var flow = clamp(num(o.flow, 1), 0.2, 2.2);
    var wx = WX_PED[o.weather] != null ? WX_PED[o.weather] : 1;
    var v = hourCurve(o.hour) * (0.55 + 0.45 * flow) * wx * (o.holiday ? 1.18 : 1);
    return clamp(v, 0.03, 1);
  }

  /* 每店在路上骑手数 0–6：外卖单量是主因，雨天单子涌向外卖、凌晨收工 */
  function riderDemand(o) {
    o = o || {};
    var orders = clamp(num(o.orders, 0), 0, 400);
    var wxMul = o.weather === 'storm' ? 1.45 : o.weather === 'rain' ? 1.24 : o.weather === 'snow' ? 1.3 : o.weather === 'fog' ? 1.08 : 1;
    var base = hourCurve(o.hour) * 2.2 + orders / 28;
    return clamp(Math.round(base * wxMul), 0, 6);
  }

  /* 骑手速度系数：雨雪雾与路面拥堵都拖慢 */
  function riderSpeedFactor(o) {
    o = o || {};
    var wx = { sun: 1, cloud: 0.98, rain: 0.86, storm: 0.68, snow: 0.62, fog: 0.8 }[o.weather];
    if (wx == null) wx = 1;
    var traffic = clamp(num(o.traffic, 0), 0, 1);
    return clamp(wx * (1 - 0.28 * traffic), 0.45, 1);
  }

  /* 街区繁荣度：自家与同行门店撑场面、客流定热度、空铺拉低；
     sign=招牌亮度 0–1，vacantShown=图上要画的空铺数 */
  function streetProsperity(o) {
    o = o || {};
    var own = clamp(num(o.own, 0), 0, 40), rivals = clamp(num(o.rivals, 0), 0, 60);
    var flow = clamp(num(o.flow, 1), 0.2, 2.2);
    var vacant = clamp(num(o.vacant, 0.15), 0, 0.9);
    var score = 18 + own * 4.5 + rivals * 1.6 + (flow - 1) * 26 - vacant * 46;
    score = clamp(Math.round(score), 0, 100);
    return {
      score: score,
      sign: clamp(0.25 + score / 100 * 0.75, 0, 1),
      vacantShown: Math.round(vacant * 14)
    };
  }

  /* 城市环境系数：天气改到店/外卖/行人/骑手，季节微调，雾决定能见度 */
  function envFactors(o) {
    o = o || {};
    var base = {
      sun:   { dine: 1,    takeout: 1,    ped: 1,    riderSpeed: 1,    fog: 0 },
      cloud: { dine: 0.99, takeout: 1.02, ped: 0.96, riderSpeed: 0.98, fog: 0.05 },
      rain:  { dine: 0.92, takeout: 1.24, ped: 0.78, riderSpeed: 0.86, fog: 0.18 },
      storm: { dine: 0.78, takeout: 1.45, ped: 0.52, riderSpeed: 0.68, fog: 0.3 },
      snow:  { dine: 0.94, takeout: 1.3,  ped: 0.7,  riderSpeed: 0.62, fog: 0.22 },
      fog:   { dine: 0.88, takeout: 1.08, ped: 0.82, riderSpeed: 0.8,  fog: 0.85 }
    }[o.weather] || { dine: 1, takeout: 1, ped: 1, riderSpeed: 1, fog: 0 };
    var seasonMul = { '春': 1.02, '夏': 1.05, '秋': 1.03, '冬': 0.96 }[o.season] || 1;
    return {
      dine: +(base.dine * seasonMul).toFixed(3),
      takeout: base.takeout,
      ped: base.ped,
      riderSpeed: base.riderSpeed,
      fog: base.fog
    };
  }

  /* ================= v2.42 五动态深化 =================
     拥堵与绕行 / 行人进店转化 / 配送轨迹回放 / 街区繁荣度走势 / 天气预警应对。
     纯演算部分无随机、无副作用；要落账与留痕的部分挂在已持久化的
     GAME.state.eco.dyn242 上（eco 随存档整体克隆、读档有新键兜底，
     format 仍为 1，旧档没有这个键时懒补齐，不编造历史）。 */

  /* ---- 1. 车流拥堵与绕行 ---- */
  /* 拥堵指数 0–1：早晚高峰打底，门店客流越旺路上车越多，雨雪雾再添堵。 */
  function congestionIndex(o) {
    o = o || {};
    var h = ((num(o.hour, 12) % 24) + 24) % 24;
    var base;
    if (h < 5.5) base = 0.08; else if (h < 7) base = 0.34;
    else if (h < 9.5) base = 0.82; else if (h < 11) base = 0.46;
    else if (h < 13.5) base = 0.62; else if (h < 16.5) base = 0.42;
    else if (h < 19.5) base = 0.86; else if (h < 21.5) base = 0.5;
    else if (h < 23) base = 0.26; else base = 0.12;
    var flow = clamp(num(o.flow, 1), 0.2, 2.2);
    var wxAdd = { sun: 0, cloud: 0.02, rain: 0.13, storm: 0.24, snow: 0.2, fog: 0.1 }[o.weather] || 0;
    return +clamp(base + (flow - 1) * 0.16 + wxAdd + (o.holiday ? 0.07 : 0), 0, 1).toFixed(3);
  }
  /* 车速系数：越堵越慢，暴雨大雾再压一截。 */
  function carSpeedFactor(o) {
    o = o || {};
    var cong = o.congestion != null ? clamp(num(o.congestion, 0), 0, 1) : congestionIndex(o);
    var wx = { sun: 1, cloud: 0.98, rain: 0.88, storm: 0.72, snow: 0.66, fog: 0.82 }[o.weather];
    if (wx == null) wx = 1;
    return +clamp(wx * (1 - 0.62 * cong), 0.3, 1).toFixed(3);
  }
  /* 绕行次干道的车占几成：不堵没人绕，堵到六成以上约三成车改走小路。 */
  function detourShare(congestion) {
    var c = clamp(num(congestion, 0), 0, 1);
    if (c < 0.45) return 0;
    return +clamp((c - 0.45) * 0.85, 0, 0.5).toFixed(3);
  }
  /* 配送时效系数（配送侧可直接读）：预计用时要乘的倍数。
     入参 {hour, flow, weather, holiday} 或直接 {congestion}；
     o.prepSpeed 为天气应对给骑手的提速（见 wxPrepFactors），默认 1。 */
  function deliveryTimeFactor(o) {
    o = o || {};
    var cong = o.congestion != null ? clamp(num(o.congestion, 0), 0, 1) : congestionIndex(o);
    var prep = clamp(num(o.prepSpeed, 1), 0.8, 1.3);
    return +clamp((1 + 0.6 * Math.pow(cong, 1.35)) / prep, 0.9, 1.75).toFixed(3);
  }
  function congestionLabel(c) {
    c = clamp(num(c, 0), 0, 1);
    return c < 0.3 ? '路上畅通' : c < 0.55 ? '车流渐密' : c < 0.75 ? '主干道拥堵' : '全城堵得厉害';
  }

  /* ---- 2. 行人进店转化（与真实到店对账，不双计） ---- */
  /* 路过的人里几成进店：口碑好多进，门口排长队吓退人，暴雨天少出门也少进。 */
  function pedConversion(o) {
    o = o || {};
    var rating = num(o.rating, 4.3);
    if (rating > 5) rating = rating / 20; /* 口碑 0–100 的写法折回 5 分制 */
    rating = clamp(rating, 2.5, 5);
    var seats = Math.max(10, num(o.seats, 60));
    var queueRatio = clamp(num(o.queue, 0) / seats, 0, 1.5);
    var wxAdd = { sun: 0, cloud: 0, rain: 0.03, storm: -0.05, snow: -0.02, fog: -0.03 }[o.weather] || 0;
    return +clamp(0.16 + (rating - 4) * 0.09 - queueRatio * 0.11 + wxAdd, 0.03, 0.55).toFixed(3);
  }
  /* 分流对账：给了真实到店人数 arrived 时，进店数就等于它（图上的人只是
     把真实客人画出来，绝不另造一批）；路过人数按转化率反推。
     没给 arrived 时按路过人数正推。entered + walkedOn 恒等于 passersby。 */
  function pedSplit(o) {
    o = o || {};
    var rate = o.rate != null ? clamp(num(o.rate, 0.16), 0.01, 0.9) : pedConversion(o);
    var entered, passersby;
    if (o.arrived != null) {
      entered = Math.max(0, Math.round(num(o.arrived, 0)));
      passersby = entered > 0 ? Math.max(entered, Math.round(entered / rate)) : Math.max(0, Math.round(num(o.passersby, 0)));
    } else {
      passersby = Math.max(0, Math.round(num(o.passersby, 0)));
      entered = Math.min(passersby, Math.round(passersby * rate));
    }
    return { rate: rate, passersby: passersby, entered: entered, walkedOn: passersby - entered };
  }

  /* ---- 持久化状态（旧档懒补齐） ---- */
  function gameRef() {
    try { if (typeof GAME !== 'undefined' && GAME && GAME.state) return GAME; } catch (e) {}
    return (root && root.GAME && root.GAME.state) ? root.GAME : null;
  }
  /* v2.93 C4 坏档形状：数组也算 typeof object，旧守卫会把数组形
   * 子表当正经对象用（streetHist 数组、wxPrep 数组等），后面按
   * 键读写就串味。统一只认普通对象，坏形状回空表懒重建。 */
  function isObj(v) { return !!v && typeof v === 'object' && !Array.isArray(v); }
  function dynState() {
    var G = gameRef(); if (!G) return null;
    if (!isObj(G.state.eco)) {
      G.state.eco = { feed: [], plans: [], planSeq: 0, trend: null, lastDay: null, lastPayDay: -1, resignMonth: -1 };
    }
    var d = G.state.eco.dyn242;
    if (!isObj(d)) d = G.state.eco.dyn242 = {};
    if (!isObj(d.streetHist)) d.streetHist = {};
    if (!Array.isArray(d.traj)) d.traj = [];
    if (d.traj.length > 30) d.traj = d.traj.slice(0, 30);
    if (!isObj(d.wxPrep)) d.wxPrep = {};
    if (!Array.isArray(d.wxLog)) d.wxLog = [];
    if (d.wxLog.length > 30) d.wxLog = d.wxLog.slice(0, 30);
    if (!isObj(d.settled)) d.settled = {};
    if (typeof d.wxLat !== 'number' || !isFinite(d.wxLat)) d.wxLat = null; /* v2.43：最近一次看天气的城市纬度，预报/结账同口径 */
    if (typeof d.lastDay !== 'number' || !isFinite(d.lastDay)) d.lastDay = null;
    /* v2.44：夜景灯光秀与节假日装饰（旧档懒补齐，不编造历史） */
    if (!isObj(d.v244)) d.v244 = {};
    if (!isObj(d.v244.light)) d.v244.light = { mode: 'auto', charged: {}, log: [] };
    if (['auto', 'on', 'off'].indexOf(d.v244.light.mode) < 0) d.v244.light.mode = 'auto';
    if (!isObj(d.v244.light.charged)) d.v244.light.charged = {};
    if (!Array.isArray(d.v244.light.log)) d.v244.light.log = [];
    if (d.v244.light.log.length > 30) d.v244.light.log = d.v244.light.log.slice(0, 30);
    if (!isObj(d.v244.fest)) d.v244.fest = { decor: {}, log: [] };
    if (!isObj(d.v244.fest.decor)) d.v244.fest.decor = {};
    if (!Array.isArray(d.v244.fest.log)) d.v244.fest.log = [];
    if (d.v244.fest.log.length > 20) d.v244.fest.log = d.v244.fest.log.slice(0, 20);
    return d;
  }
  function nowDay() {
    var G = gameRef();
    if (G && G.sel && typeof G.sel.day === 'function') return G.sel.day();
    if (G && G.state.time) return G.state.time.day;
    return 214;
  }
  function openStores() {
    var G = gameRef();
    var list = (G && G.state.stores && Array.isArray(G.state.stores.list)) ? G.state.stores.list : [];
    return list.filter(function (s) { return s && s.status !== '停业整顿' && s.status !== '已关闭'; });
  }

  /* ---- 4. 街区繁荣度走势（按日留痕） ---- */
  var HIST_CAP = 90, HIST_DISTRICT_CAP = 24;
  function recordProsperity(day, scores) {
    var d = dynState(); if (!d || !scores) return null;
    day = Math.round(num(day, nowDay()));
    Object.keys(scores).slice(0, HIST_DISTRICT_CAP).forEach(function (name) {
      /* 原型键街区名不记：往 __proto__ 写会换掉 streetHist 的原型 */
      if (name === '__proto__' || name === 'constructor' || name === 'prototype') return;
      var score = clamp(Math.round(num(scores[name], NaN)), 0, 100);
      if (!isFinite(score)) return;
      if (!Array.isArray(d.streetHist[name])) d.streetHist[name] = [];
      var arr = d.streetHist[name];
      /* 尾巴是坏条目先清掉再比日子，免得 last.day 读到坏值 */
      while (arr.length && (!isObj(arr[arr.length - 1]) || !isFinite(num(arr[arr.length - 1].day, NaN)))) arr.pop();
      var last = arr[arr.length - 1];
      if (last && last.day === day) last.score = score;          /* 同日重记只更新 */
      else if (!last || day > last.day) arr.push({ day: day, score: score });
      else return;                                               /* 不往过去补编 */
      if (arr.length > HIST_CAP) arr.splice(0, arr.length - HIST_CAP); /* v2.81 超长一次截断 */
    });
    return d.streetHist;
  }
  function prosperitySeries(name) {
    var d = dynState(); if (!d) return [];
    var raw = null;
    if (name && Array.isArray(d.streetHist[name])) raw = d.streetHist[name];
    else {
      var keys = Object.keys(d.streetHist).filter(function (k) { return Array.isArray(d.streetHist[k]); });
      raw = keys.length ? d.streetHist[keys[0]] : [];
    }
    /* 坏条目（日子/分数不是数）不进走势图，免得画出 NaN */
    return raw.filter(function (p) {
      return isObj(p) && isFinite(num(p.day, NaN)) && isFinite(num(p.score, NaN));
    }).slice(-HIST_CAP).map(function (p) {
      return { day: Math.round(num(p.day, 0)), score: clamp(Math.round(num(p.score, 0)), 0, 100) };
    });
  }
  function prosperityDistricts() {
    var d = dynState();
    return d ? Object.keys(d.streetHist).filter(function (k) { return Array.isArray(d.streetHist[k]); }) : [];
  }
  /* 走势小图：纯 SVG 折线；没记录时诚实说从今天起记。 */
  function prosperityHTML(name) {
    var s = prosperitySeries(name);
    var label = name || prosperityDistricts()[0] || '';
    if (s.length < 2) {
      return '<div class="dyn-hist"><div>' + (label ? esc(label) + '街区繁荣度' : '街区繁荣度') +
        (s.length ? '今天 ' + s[0].score + ' 分。' : '。') + '从今天起按日记录，过几天再来看走势。</div></div>';
    }
    var W = 232, H = 52, pad = 6;
    var pts = s.map(function (p, i) {
      var x = pad + (W - pad * 2) * (s.length === 1 ? 0 : i / (s.length - 1));
      var y = H - pad - (H - pad * 2) * (p.score / 100);
      return x.toFixed(1) + ',' + y.toFixed(1);
    }).join(' ');
    var first = s[0], last = s[s.length - 1];
    var delta = last.score - first.score;
    return '<div class="dyn-hist"><div>' + esc(label) + '街区繁荣度 ' + first.score + ' → ' + last.score +
      ' 分（' + s.length + ' 天，' + (delta >= 0 ? '涨了 ' + delta : '跌了 ' + (-delta)) + ' 分）</div>' +
      '<svg width="' + W + '" height="' + H + '" viewBox="0 0 ' + W + ' ' + H + '" role="img">' +
      '<polyline fill="none" stroke="#C9A227" stroke-width="2" points="' + pts + '"/></svg></div>';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }

  /* ---- 3. 配送轨迹回放（只存真实送完/在途单的路线） ---- */
  var TRAJ_CAP = 30, TRAJ_PTS = 24;
  function samplePts(coords) {
    var pts = (Array.isArray(coords) ? coords : []).filter(function (c) {
      return Array.isArray(c) && isFinite(Number(c[0])) && isFinite(Number(c[1])) &&
        Math.abs(Number(c[0])) <= 180 && Math.abs(Number(c[1])) <= 90;
    }).map(function (c) { return [+Number(c[0]).toFixed(5), +Number(c[1]).toFixed(5)]; });
    if (pts.length <= TRAJ_PTS) return pts;
    var out = [], step = (pts.length - 1) / (TRAJ_PTS - 1);
    for (var i = 0; i < TRAJ_PTS; i++) out.push(pts[Math.round(i * step)]);
    return out;
  }
  /* order 为真实配送单；coords 为地图上实际走的路线点。重复记同一单只更新。 */
  function trajRecord(order, coords, opts) {
    var d = dynState(); if (!d || !order || order.id == null) return null;
    opts = opts || {};
    var pts = samplePts(coords);
    if (pts.length < 2) return null;
    var tl = order.timeline || {};
    var actual = (typeof tl.signed === 'number' && typeof tl.placed === 'number')
      ? Math.max(0, Math.round(tl.signed - tl.placed)) : (opts.actualMin != null ? Math.round(num(opts.actualMin, 0)) : null);
    var rec = {
      id: String(order.id), storeId: order.storeId != null ? order.storeId : null,
      city: order.city || opts.city || '', day: Math.round(num(opts.day, nowDay())),
      state: order.state || '', etaMin: order.etaMin != null ? Math.round(num(order.etaMin, 0)) : null,
      actualMin: actual, late: !!(order._timeoutFlag || (order.anomaly && order.anomaly.type === 'timeout')),
      distKm: order.distKm != null ? +num(order.distKm, 0).toFixed(1) : null,
      amount: order.amount != null ? Math.round(num(order.amount, 0)) : null, pts: pts
    };
    var i = d.traj.findIndex(function (r) { return isObj(r) && r.id === rec.id; });
    if (i >= 0) d.traj[i] = rec; else d.traj.unshift(rec);
    while (d.traj.length > TRAJ_CAP) d.traj.pop();
    return rec;
  }
  /* 从真实订单表收割已签收单：coordOf(storeId) 给门店坐标，路线为门店→顾客。 */
  function trajHarvest(orders, coordOf) {
    var G = gameRef();
    if (!orders && G && G.state.delivery) orders = G.state.delivery.orders;
    if (!Array.isArray(orders)) return 0;
    var n = 0;
    orders.forEach(function (o) {
      if (!o || o.state !== 'signed' || !o.address || !isFinite(o.address.lng)) return;
      var from = coordOf ? coordOf(o.storeId) : null;
      if (!from) {
        var st = openStores().concat((G && G.state.stores && G.state.stores.list) || [])
          .filter(function (s) { return s && s.id === o.storeId; })[0];
        if (st && isFinite(st.lng) && isFinite(st.lat)) from = [st.lng, st.lat];
      }
      if (!from) return;
      if (trajRecord(o, [from, [o.address.lng, o.address.lat]])) n++;
    });
    return n;
  }
  function trajList() {
    var d = dynState();
    return d ? d.traj.filter(function (r) { return isObj(r); }) : [];
  }
  function trajGet(id) {
    var d = dynState(); if (!d) return null;
    return d.traj.filter(function (r) { return isObj(r) && r.id === String(id); })[0] || null;
  }
  /* 回放取点：frac 0 出店、1 送达；带上走到这一步花了几分钟。
   * 路线点写坏（不是数组/坐标不是数/只剩一个点）回 null 不崩。 */
  function trajReplay(id, frac) {
    var r = trajGet(id); if (!r) return null;
    frac = clamp(num(frac, 0), 0, 1);
    var pts = samplePts(r.pts);
    if (pts.length < 2) return null;
    var lens = [0], total = 0, i;
    for (i = 1; i < pts.length; i++) {
      var dx = (pts[i][0] - pts[i - 1][0]) * 95500, dy = (pts[i][1] - pts[i - 1][1]) * 111320;
      total += Math.hypot(dx, dy); lens.push(total);
    }
    var target = total * frac; i = 1;
    while (i < lens.length - 1 && lens[i] < target) i++;
    var f = total > 0 ? (target - lens[i - 1]) / Math.max(1e-9, lens[i] - lens[i - 1]) : 0;
    var pt = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f,
              pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
    var actualMin = r.actualMin != null && isFinite(num(r.actualMin, NaN)) ? Math.round(num(r.actualMin, 0)) : null;
    return {
      id: r.id, frac: frac, point: pt, routeM: Math.round(total),
      elapsedMin: actualMin != null ? Math.round(actualMin * frac) : null,
      etaMin: r.etaMin != null && isFinite(num(r.etaMin, NaN)) ? Math.round(num(r.etaMin, 0)) : null,
      actualMin: actualMin, late: !!r.late, pts: pts
    };
  }

  /* ---- 5. 天气预警与应对 ---- */
  /* 明天的天气提前一天定下来（同一天怎么查都一样），预警才有得应对；
     季节权重与地图上平日的天气分布同口径。lat 高的城市才有雪。 */
  function wxForecast(day, opts) {
    opts = opts || {};
    day = Math.round(num(day, nowDay() + 1));
    var dt = new Date(Date.UTC(2026, 4, 4) + (day - 1) * 864e5); /* 第 1 天 = 2026-05-04 */
    var m = dt.getUTCMonth() + 1;
    var season = m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬';
    var lat = num(opts.lat, 23.1);
    var w;
    if (season === '春') w = { sun: 40, cloud: 30, rain: 20, storm: 3, fog: 5, snow: lat > 36 && m === 3 ? 2 : 0 };
    else if (season === '夏') w = { sun: 38, cloud: 27, rain: 17, storm: 13, fog: 3, snow: 0 };
    else if (season === '秋') w = { sun: 54, cloud: 30, rain: 8, storm: 1, fog: 7, snow: 0 };
    else w = { sun: 40, cloud: 32, rain: 8, storm: 0, fog: 12, snow: lat > 37 ? 16 : lat > 30 ? 6 : 0 };
    var h = (day * 2654435761) >>> 0; h ^= h >> 13; h = (h * 2246822519) >>> 0; h ^= h >> 15;
    var tot = 0, k; for (k in w) tot += w[k];
    var r = (h % 10000) / 10000 * tot;
    var keys = ['sun', 'cloud', 'rain', 'storm', 'fog', 'snow'];
    for (var i = 0; i < keys.length; i++) { r -= w[keys[i]] || 0; if (r <= 0) return keys[i]; }
    return 'sun';
  }
  var WX_NAME = { sun: '晴', cloud: '多云', rain: '小雨', storm: '暴雨', snow: '雪', fog: '大雾' };
  var WX_SEVERE = { storm: 0.06, fog: 0.035, snow: 0.045 }; /* 没应对时约占当日营收的损耗 */
  /* ---- v2.43 天气唯一口径 ----
     某一天是什么天气，只认 wxOfDay 这一处：提前一天的预警、当天的
     结账、配送拥堵里读的天气、地图画面要画的天气，都从这里取，
     同一天怎么查都一样，不再各算各的。纬度决定有没有雪：调用方
     带了 lat 就记住（当前城市），之后没带 lat 的结账也按同一纬度
     算，预警说下雪、结账就不会变成晴天。
     集成组接线（地图画面在 twin-repo/cityreal.js，不在本文件内）：
     画面选天气时改读 DynCity.wxOfDay(day, { lat: curLat }).weather，
     按 WXS 的 k 对到下标；不要再用随机重抽或点按轮换改当天的
     天气（点按只作预览时，松手要回到 wxOfDay 的结果）。 */
  function wxOfDay(day, opts) {
    opts = opts || {};
    day = Math.round(num(day, nowDay()));
    var d = dynState();
    var lat;
    if (opts.lat != null && isFinite(Number(opts.lat))) {
      lat = Number(opts.lat);
      if (d) d.wxLat = lat;
    } else {
      lat = (d && typeof d.wxLat === 'number') ? d.wxLat : 23.1;
    }
    var wx = wxForecast(day, { lat: lat });
    return {
      day: day, weather: wx, name: WX_NAME[wx], lat: lat,
      severe: !!WX_SEVERE[wx], lossRate: WX_SEVERE[wx] || 0
    };
  }
  function wxToday(opts) { return wxOfDay(nowDay(), opts); }
  /* 预警：查的是 forDay（默认明天）的天气；不严重返回 null。 */
  function wxWarning(forDay, opts) {
    opts = opts || {};
    var day = Math.round(num(forDay, nowDay() + 1));
    var wx = wxOfDay(day, opts).weather;
    if (!WX_SEVERE[wx]) return null;
    var rev = openStores().reduce(function (a, s) { return a + Math.max(0, num(s.revenue, 0)); }, 0);
    var baseLoss = Math.round(rev * WX_SEVERE[wx]);
    return {
      forDay: day, weather: wx, name: WX_NAME[wx],
      level: wx === 'storm' ? 'alert' : 'warn', baseLoss: baseLoss,
      title: '明天' + WX_NAME[wx] + (wx === 'storm' ? '，外卖单会涌进来，路上也慢' : wx === 'fog' ? '，能见度低，骑手跑不快' : '，路滑难行'),
      text: baseLoss > 0 ? '不提前安排，食材损耗、临时用工和超时退款约要多花 ¥' + baseLoss.toLocaleString() + '。'
                          : '提前安排骑手和备货，能少些手忙脚乱。'
    };
  }
  var WX_ACTIONS = {
    rider: { name: '给骑手加补贴', perStore: 90, lossMul: 0.62, riderSpeedMul: 1.12, note: '雨天也有人愿意多跑几单' },
    stock: { name: '提前备货', perStore: 140, lossMul: 0.72, riderSpeedMul: 1, note: '爆单时厨房不断档' },
    hours: { name: '调整营业安排', perStore: 50, lossMul: 0.82, riderSpeedMul: 1, note: '人手往高峰挪，低峰少留人' }
  };
  function wxPrepOf(forDay) {
    var d = dynState(); if (!d) return null;
    var p = d.wxPrep[String(Math.round(num(forDay, nowDay() + 1)))];
    return isObj(p) ? p : null;
  }
  /* 应对后的真实系数：损失打几折、骑手快几成。没应对就是 1。 */
  function wxPrepFactors(forDay) {
    /* 不指定日子时读「现在生效的」：今天的安排优先，没有再看明天的 */
    var p = forDay != null ? wxPrepOf(forDay) : (wxPrepOf(nowDay()) || wxPrepOf(nowDay() + 1));
    var lossMul = 1, speed = 1;
    if (p && isObj(p.actions)) Object.keys(p.actions).forEach(function (k) {
      if (WX_ACTIONS[k]) { lossMul *= WX_ACTIONS[k].lossMul; speed *= WX_ACTIONS[k].riderSpeedMul; }
    });
    return { lossMul: +clamp(lossMul, 0.35, 1).toFixed(3), riderSpeedMul: +clamp(speed, 1, 1.25).toFixed(3),
      spent: p ? Math.max(0, Math.round(num(p.spent, 0))) : 0 };
  }
  /* 花真钱应对：按在营门店数收费，走公司现金账；同一项同一天只安排一次。 */
  function wxRespond(action, opts) {
    opts = opts || {};
    var d = dynState(); var G = gameRef();
    var def = WX_ACTIONS[action];
    if (!d || !G || !def) return { ok: false, reason: '这项安排现在做不了。' };
    var forDay = Math.round(num(opts.forDay, nowDay() + 1));
    if (forDay < nowDay()) return { ok: false, reason: '那天的天气已经过去了。' };
    if (d.settled[String(forDay)]) return { ok: false, reason: '那天的账已经结了。' };
    if (!wxOfDay(forDay, opts).severe) return { ok: false, reason: '那天天气不严重，不用额外花钱。' };
    var p = d.wxPrep[String(forDay)];
    if (!isObj(p) || !isObj(p.actions)) {
      p = d.wxPrep[String(forDay)] = { forDay: forDay, actions: {}, spent: 0 };
    }
    p.spent = Math.max(0, Math.round(num(p.spent, 0)));
    if (p.actions[action]) return { ok: false, reason: def.name + '已经安排过了。' };
    var stores = Math.max(1, openStores().length);
    var cost = def.perStore * stores;
    if (!G.mut || !G.mut.money || !G.mut.money.spend(cost, '天气应对·' + def.name + '（' + stores + ' 家店）')) {
      return { ok: false, reason: '现金不够安排' + def.name + '（要 ¥' + cost.toLocaleString() + '）。', cost: cost };
    }
    p.actions[action] = { cost: cost, day: nowDay() };
    p.spent += cost;
    return { ok: true, action: action, cost: cost, stores: stores, factors: wxPrepFactors(forDay) };
  }
  /* 严重天气当天结账：没应对掉的那部分损耗真金白银扣账（食材损耗、
     临时用工、超时退款），应对过的按系数少扣；同一天只结一次。
     现金不够时扣到账上有的为止，差额记在日志里不假装付清。 */
  function wxSettle(day, opts) {
    opts = opts || {};
    var d = dynState(); var G = gameRef();
    day = Math.round(num(day, nowDay()));
    if (!d || !G || d.settled[String(day)]) return null;
    var wx = wxOfDay(day, opts).weather;
    if (!WX_SEVERE[wx]) { d.settled[String(day)] = { day: day, weather: wx, charged: 0 }; return null; }
    var rev = openStores().reduce(function (a, s) { return a + Math.max(0, num(s.revenue, 0)); }, 0);
    var baseLoss = Math.round(rev * WX_SEVERE[wx]);
    var f = wxPrepFactors(day);
    var due = Math.round(baseLoss * f.lossMul);
    var charged = 0;
    if (due > 0 && G.mut && G.mut.money && typeof G.mut.money.spend === 'function') {
      if (G.mut.money.spend(due, WX_NAME[wx] + '损耗（食材损耗、临时用工与超时退款）')) charged = due;
      else {
        var cash = (G.sel && typeof G.sel.cash === 'function') ? G.sel.cash() : 0;
        if (cash > 0 && G.mut.money.spend(cash, WX_NAME[wx] + '损耗（食材损耗、临时用工与超时退款）')) charged = cash;
      }
    }
    var rec = { day: day, weather: wx, name: WX_NAME[wx], baseLoss: baseLoss, prepSpent: f.spent,
                charged: charged, unpaid: due - charged, avoided: baseLoss - due };
    d.settled[String(day)] = rec;
    d.wxLog.unshift(rec); while (d.wxLog.length > 30) d.wxLog.pop();
    return rec;
  }

  /* v2.93 C4 按日记账老键回收：settled/charged 是「这天结过账」
   * 的记号，留最近 400 天（与日汇总保留窗同口径）足够防重复结；
   * wxPrep 只对近三天结账与明天预警有用，留 -2..+30 天。未来
   * 日子的 settled/charged 是串档记号（会挡住那天真结账），清掉。
   * 不回收的话三张表随天数线性涨进存档。 */
  function pruneDayKeys(d, today) {
    var floor = today - 400;
    [d.settled, d.v244.light.charged].forEach(function (tbl) {
      Object.keys(tbl).forEach(function (k) {
        var day = Number(k);
        if (!isFinite(day) || Math.floor(day) !== day || day <= floor || day > today) delete tbl[k];
      });
    });
    Object.keys(d.wxPrep).forEach(function (k) {
      var day = Number(k);
      if (!isFinite(day) || Math.floor(day) !== day || day < today - 2 || day > today + 30) delete d.wxPrep[k];
    });
  }

  /* ---- 日推进：记繁荣度、收轨迹、结天气账（按 day 去重，快进只补近三天账） ---- */
  function dynDayTick(today) {
    var d = dynState(); if (!d) return null;
    today = Math.round(num(today, nowDay()));
    pruneDayKeys(d, today);
    if (d.lastDay != null && today <= d.lastDay) return d;
    var from = d.lastDay == null ? today : d.lastDay + 1;
    for (var day = Math.max(from, today - 2); day <= today; day++) { wxSettle(day); lightSettle(day); }
    /* 繁荣度只记今天的真实门店面貌，过去的日子不补编 */
    var groups = {};
    openStores().forEach(function (s) {
      var key = (s.city || '') + (s.zone ? '·' + s.zone : '');
      if (!key) return;
      var g = groups[key] || (groups[key] = { own: 0, rev: 0, closed: 0 });
      g.own++; g.rev += Math.max(0, num(s.revenue, 0));
    });
    var scores = {};
    Object.keys(groups).forEach(function (key) {
      var g = groups[key];
      scores[key] = streetProsperity({
        own: g.own, rivals: 0,
        flow: clamp(g.own ? (g.rev / g.own) / 6000 : 1, 0.2, 2.2), vacant: 0.12
      }).score;
    });
    if (Object.keys(scores).length) recordProsperity(today, scores);
    trajHarvest();
    d.lastDay = today;
    return d;
  }


  /* ================= v2.44 地图深化 =================
     五动态联动总览 / 城市夜景灯光秀 / 节假日街区氛围。
     数字全部同源：总览只读前面五动态的演算与真实门店、订单、天气；
     灯光与装饰花真钱走公司现金账，客流增量只给系数供经营侧读取，
     不在这里另造客人（防与到店双计）。画面编排在地图侧
     （twin-repo/cityreal.js）：集成组按 lightShowPlan 的 scene/palette
     与 festivalOf 的 decor 给地标和街区上色，本文件不画图。 */

  function dateOfDay(day) { return new Date(Date.UTC(2026, 4, 4) + (Math.round(num(day, nowDay())) - 1) * 864e5); }

  /* ---- 节假日历（真实日期；农历节日按当年实际日子） ---- */
  var FESTIVALS = [
    { name: '元旦', md: '01-01', before: 0, after: 2, decor: '跨年灯牌与新年橱窗', perStore: 220, boost: 1.03 },
    { name: '春节', dates: { 2026: '02-17', 2027: '02-06', 2028: '01-26' }, before: 2, after: 6, decor: '红灯笼、春联与年货街摊位', perStore: 680, boost: 1.06 },
    { name: '五一', md: '05-01', before: 0, after: 4, decor: '假日花坛与户外市集', perStore: 320, boost: 1.04 },
    { name: '端午', dates: { 2026: '06-19', 2027: '06-09', 2028: '05-28' }, before: 1, after: 2, decor: '艾草香囊与龙舟主题橱窗', perStore: 260, boost: 1.03 },
    { name: '中秋', dates: { 2026: '09-25', 2027: '09-15', 2028: '10-03' }, before: 1, after: 2, decor: '月亮灯组与团圆主题橱窗', perStore: 380, boost: 1.05 },
    { name: '国庆', md: '10-01', before: 0, after: 6, decor: '红旗街景与庆典花坛', perStore: 460, boost: 1.05 }
  ];
  function festivalOf(day) {
    day = Math.round(num(day, nowDay()));
    var dt = dateOfDay(day), y = dt.getUTCFullYear();
    for (var i = 0; i < FESTIVALS.length; i++) {
      var f = FESTIVALS[i];
      for (var yy = y - 1; yy <= y + 1; yy++) {
        var md = f.md || (f.dates && f.dates[yy]);
        if (!md) continue;
        var parts = md.split('-');
        var start = Date.UTC(yy, +parts[0] - 1, +parts[1]);
        var diff = Math.round((Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()) - start) / 864e5);
        if (diff >= -f.before && diff <= f.after) {
          return { name: f.name, year: yy, key: f.name + '-' + yy, offset: diff,
            phase: diff < 0 ? '临近' : diff === 0 ? '当天' : '假期中',
            decor: f.decor, perStore: f.perStore, boost: f.boost,
            daysLeft: f.after - diff };
        }
      }
    }
    return null;
  }
  function nextFestival(day) {
    day = Math.round(num(day, nowDay()));
    for (var d = day; d < day + 370; d++) {
      var f = festivalOf(d);
      if (f && f.offset <= 0) return { name: f.name, inDays: d - day, decor: f.decor, perStore: f.perStore, boost: f.boost };
    }
    return null;
  }
  /* 装饰真账：一次节日只布置一次，按在营门店收费；增量系数只在
     节日期间且布置过才生效，过期自动失效（装饰撤场不另收费）。 */
  function festDecorState(day) {
    var f = festivalOf(day);
    if (!f) return { festival: null, decorated: false, cost: 0, boost: 1 };
    var d = dynState();
    var rec = d && isObj(d.v244.fest.decor[f.key]) ? d.v244.fest.decor[f.key] : null;
    var stores = Math.max(1, openStores().length);
    return { festival: f, decorated: !!rec,
      cost: rec ? Math.max(0, Math.round(num(rec.cost, f.perStore * stores))) : f.perStore * stores,
      stores: stores, boost: rec ? f.boost : 1,
      boughtDay: rec && isFinite(num(rec.day, NaN)) ? Math.round(num(rec.day, 0)) : null };
  }
  function festDecorBuy(opts) {
    opts = opts || {};
    var d = dynState(); var G = gameRef();
    var st = festDecorState(opts.day);
    if (!d || !G) return { ok: false, reason: '现在布置不了。' };
    if (!st.festival) return { ok: false, reason: '这几天没有节日，不用布置。' };
    if (st.decorated) return { ok: false, reason: st.festival.name + '的装饰已经布置过了。' };
    if (!G.mut || !G.mut.money || !G.mut.money.spend(st.cost,
      st.festival.name + '街区装饰（' + st.stores + ' 家店：' + st.festival.decor + '）')) {
      return { ok: false, reason: '现金不够布置' + st.festival.name + '装饰（要 ¥' + st.cost.toLocaleString() + '）。', cost: st.cost };
    }
    var rec = { key: st.festival.key, name: st.festival.name, cost: st.cost, stores: st.stores,
      day: nowDay(), boost: st.festival.boost };
    d.v244.fest.decor[st.festival.key] = rec;
    d.v244.fest.log.unshift(rec); while (d.v244.fest.log.length > 20) d.v244.fest.log.pop();
    return { ok: true, festival: st.festival.name, cost: st.cost, stores: st.stores, boost: st.festival.boost };
  }
  /* 经营侧读这个系数乘到店客流（节日本身的假期效应已在别处计，
     这里只是自家装饰多招来的人，不重复算假期）。 */
  function festFlowFactor(day) { return festDecorState(day).boost; }

  /* ---- 城市夜景灯光秀 ---- */
  var LIGHT_SCENES = {
    '平日夜景': ['暖金', '月白'],
    '节日庆典': ['中国红', '暖金', '琥珀'],
    '跨年倒数': ['深蓝', '银白', '暖金'],
    '雨夜倒影': ['青蓝', '暖金']
  };
  function lightShowPlan(o) {
    o = o || {};
    var day = Math.round(num(o.day, nowDay()));
    var hour = num(o.hour, 20);
    var fest = o.festival !== undefined ? o.festival : festivalOf(day);
    var wx = o.weather || wxOfDay(day, o).weather;
    var night = hour >= 18.5 || hour < 5.5;
    var scene = '平日夜景';
    if (fest && fest.name === '元旦' && fest.offset === 0) scene = '跨年倒数';
    else if (fest) scene = '节日庆典';
    else if (wx === 'rain' || wx === 'storm') scene = '雨夜倒影';
    var intensity = !night ? 0 : fest ? 1 : (wx === 'storm' || wx === 'fog') ? 0.55 : 0.72;
    var stores = Math.max(1, o.stores != null ? Math.round(num(o.stores, 1)) : openStores().length);
    /* 能耗真账：地标与街区灯组一晚的电费，按店面街区数摊，强度越高越费电 */
    var kwh = Math.round(stores * 46 * intensity);
    var cost = Math.round(kwh * 0.82); /* 工商业电价约 ¥0.82/度 */
    return { day: day, night: night, scene: scene, palette: LIGHT_SCENES[scene].slice(),
      intensity: intensity, festival: fest ? fest.name : null, weather: wx,
      stores: stores, kwh: kwh, costPerNight: cost,
      flowBoost: night && intensity > 0 ? +(1 + 0.05 * intensity).toFixed(3) : 1 };
  }
  function lightMode() { var d = dynState(); return d ? d.v244.light.mode : 'auto'; }
  function lightSetMode(mode) {
    var d = dynState(); if (!d) return { ok: false, reason: '现在调不了灯光。' };
    if (['auto', 'on', 'off'].indexOf(mode) < 0) return { ok: false, reason: '灯光只有自动、每晚开、关三种。' };
    d.v244.light.mode = mode;
    return { ok: true, mode: mode };
  }
  /* 今晚开不开：自动=节日期间开，on=每晚开，off=不开。 */
  function lightOnTonight(day) {
    var mode = lightMode();
    if (mode === 'off') return false;
    if (mode === 'on') return true;
    return !!festivalOf(day);
  }
  /* 每晚结一次电费（走公司现金账）；现金不够扣到账上有的为止并记差额。 */
  function lightSettle(day, opts) {
    opts = opts || {};
    var d = dynState(); var G = gameRef();
    day = Math.round(num(day, nowDay()));
    if (!d || !G || d.v244.light.charged[String(day)]) return null;
    if (!lightOnTonight(day)) { d.v244.light.charged[String(day)] = { day: day, charged: 0, scene: null }; return null; }
    var plan = lightShowPlan({ day: day, hour: 20, lat: opts.lat });
    var charged = 0;
    if (plan.costPerNight > 0 && G.mut && G.mut.money && typeof G.mut.money.spend === 'function') {
      var why = '夜景灯光秀电费（' + plan.scene + '，约 ' + plan.kwh + ' 度）';
      if (G.mut.money.spend(plan.costPerNight, why)) charged = plan.costPerNight;
      else {
        var cash = (G.sel && typeof G.sel.cash === 'function') ? G.sel.cash() : 0;
        if (cash > 0 && G.mut.money.spend(cash, why)) charged = cash;
      }
    }
    var rec = { day: day, scene: plan.scene, festival: plan.festival, kwh: plan.kwh,
      cost: plan.costPerNight, charged: charged, unpaid: plan.costPerNight - charged,
      flowBoost: plan.flowBoost };
    d.v244.light.charged[String(day)] = rec;
    d.v244.light.log.unshift(rec); while (d.v244.light.log.length > 30) d.v244.light.log.pop();
    return rec;
  }
  /* 晚市客流系数：今晚开了灯才有，经营侧读它乘晚市到店。 */
  function lightFlowFactor(day, hour) {
    day = Math.round(num(day, nowDay()));
    if (!lightOnTonight(day)) return 1;
    return lightShowPlan({ day: day, hour: hour == null ? 20 : hour }).flowBoost;
  }

  /* ---- 五动态联动总览：一屏看清强度、走势与对经营的影响 ---- */
  function trendOf(now, next, eps) {
    var d = next - now;
    return Math.abs(d) <= (eps || 0.03) ? 'flat' : d > 0 ? 'up' : 'down';
  }
  function dynOverview(o) {
    o = o || {};
    var day = Math.round(num(o.day, nowDay()));
    var hour = num(o.hour, 12);
    var stores = openStores();
    var rev = stores.reduce(function (a, s) { return a + Math.max(0, num(s.revenue, 0)); }, 0);
    var flow = o.flow != null ? clamp(num(o.flow, 1), 0.2, 2.2)
      : clamp(stores.length ? (rev / stores.length) / 6000 : 1, 0.2, 2.2);
    /* 坏天气名回退当天唯一口径，坏单量归零，不出 undefined/NaN */
    var wx = WX_NAME[o.weather] ? o.weather : wxOfDay(day, o).weather;
    var fest = festivalOf(day);
    var holiday = o.holiday != null ? !!o.holiday : !!fest;
    var orders = o.orders;
    if (orders == null) {
      var G = gameRef();
      var list = (G && G.state.delivery && Array.isArray(G.state.delivery.orders)) ? G.state.delivery.orders : [];
      orders = list.filter(function (x) { return x && x.day === day; }).length;
    }
    orders = Math.max(0, Math.round(num(orders, 0)));
    /* 交通 */
    var cong = congestionIndex({ hour: hour, flow: flow, weather: wx, holiday: holiday });
    var congNext = congestionIndex({ hour: hour + 1, flow: flow, weather: wx, holiday: holiday });
    var dtf = deliveryTimeFactor({ congestion: cong, prepSpeed: wxPrepFactors(day).riderSpeedMul });
    /* 行人 */
    var ped = pedLevel({ hour: hour, flow: flow, weather: wx, holiday: holiday });
    var pedNext = pedLevel({ hour: hour + 1, flow: flow, weather: wx, holiday: holiday });
    var split = pedSplit(o);
    /* 街区：优先读按日记录的走势，没有记录就用当前门店面貌现算 */
    var series = prosperitySeries(o.district);
    var streetScore, streetTrend;
    if (series.length) {
      streetScore = series[series.length - 1].score;
      var prev = series.length > 1 ? series[series.length - 2].score : streetScore;
      streetTrend = trendOf(prev, streetScore, 1);
    } else {
      streetScore = streetProsperity({ own: stores.length, rivals: num(o.rivals, 0), flow: flow, vacant: num(o.vacant, 0.12) }).score;
      streetTrend = 'flat';
    }
    /* 配送 */
    var riders = riderDemand({ hour: hour, orders: orders, weather: wx });
    var traj = trajList();
    var lateN = traj.filter(function (r) { return r.late; }).length;
    /* 环境 */
    var env = envFactors({ weather: wx, season: o.season });
    var wxTomorrow = wxOfDay(day + 1, o);
    var items = [
      { key: 'traffic', name: '道路交通', level: Math.round(cong * 100), label: congestionLabel(cong),
        trend: trendOf(cong, congNext), trendText: congNext > cong + 0.03 ? '接下来一小时更堵' : congNext < cong - 0.03 ? '接下来一小时渐松' : '接下来一小时差不多',
        impact: '外卖预计用时约为平时的 ' + dtf + ' 倍' + (detourShare(cong) > 0 ? '，约 ' + Math.round(detourShare(cong) * 100) + '% 的车改走次干道' : '') },
      { key: 'ped', name: '街上行人', level: Math.round(ped * 100),
        label: ped > 0.75 ? '人流如织' : ped > 0.45 ? '人来人往' : ped > 0.2 ? '三三两两' : '街上冷清',
        trend: trendOf(ped, pedNext), trendText: pedNext > ped + 0.03 ? '接下来一小时人更多' : pedNext < ped - 0.03 ? '接下来一小时人渐少' : '接下来一小时差不多',
        impact: split.entered > 0 ? '今天进店 ' + split.entered.toLocaleString() + ' 人，约占路过客人的 ' + Math.round(split.rate * 100) + '%' : '路过客人约 ' + Math.round(split.rate * 100) + '% 会进店' },
      { key: 'street', name: '商业街区', level: streetScore,
        label: streetScore >= 70 ? '街区红火' : streetScore >= 45 ? '街区平稳' : '街区冷清',
        trend: streetTrend, trendText: series.length > 1 ? (streetTrend === 'up' ? '比昨天更热闹' : streetTrend === 'down' ? '比昨天冷清了些' : '和昨天差不多') : '从今天起按日记录走势',
        impact: fest ? fest.name + '期间，街区是' + fest.decor : '招牌亮度与空铺多少随街区热度走' },
      { key: 'delivery', name: '外卖配送', level: Math.round(riders / 6 * 100),
        label: riders >= 5 ? '骑手满街跑' : riders >= 3 ? '骑手忙碌' : riders >= 1 ? '骑手在路上' : '暂无骑手出车',
        trend: trendOf(riders, riderDemand({ hour: hour + 1, orders: orders, weather: wx }), 0),
        trendText: '今天已下 ' + orders + ' 单外卖',
        impact: traj.length ? '最近 ' + traj.length + ' 单里 ' + lateN + ' 单超时' : '送完第一单后这里会记准时情况' },
      { key: 'env', name: '城市环境', level: Math.round(clamp((env.dine + env.takeout) / 2, 0.5, 1.3) / 1.3 * 100),
        label: '今天' + WX_NAME[wx],
        trend: wxTomorrow.severe ? 'down' : 'flat',
        trendText: '明天' + wxTomorrow.name + (wxTomorrow.severe ? '，要提前安排' : ''),
        impact: '到店客流约为平时的 ' + env.dine + ' 倍，外卖约为 ' + env.takeout + ' 倍' }
    ];
    return { day: day, hour: hour, weather: wx, festival: fest ? fest.name : null,
      flow: +flow.toFixed(3), orders: orders, items: items,
      light: lightShowPlan({ day: day, hour: Math.max(hour, 20), weather: wx }),
      lightOn: lightOnTonight(day), lightMode: lightMode(),
      festDecor: festDecorState(day) };
  }
  var TREND_MARK = { up: '↑', down: '↓', flat: '→' };
  function overviewHTML(o) {
    var ov = dynOverview(o);
    var html = '<div class="dyn-overview"><h4>城里今天的样子' +
      (ov.festival ? ' · ' + esc(ov.festival) + '期间' : '') + '</h4>';
    html += ov.items.map(function (it) {
      return '<p><b>' + esc(it.name) + '</b> ' + it.level + ' ' + TREND_MARK[it.trend] + ' ' +
        esc(it.label) + '；' + esc(it.trendText) + '。' + esc(it.impact) + '。</p>';
    }).join('');
    /* 夜景灯光秀 */
    var lp = ov.light;
    html += '<div class="dyn-sec"><h4>夜景灯光秀</h4><p>今晚' +
      (ov.lightOn ? '开灯：「' + esc(lp.scene) + '」（' + lp.palette.join('、') + '），约耗电 ' + lp.kwh +
        ' 度、电费约 ¥' + lp.costPerNight.toLocaleString() + '，晚市客流预计多约 ' +
        Math.round((lp.flowBoost - 1) * 100) + '%。'
        : '不开灯（' + (ov.lightMode === 'off' ? '已关' : '自动档只在节日期间开') + '）。') + '</p>' +
      '<p>' + ['auto', 'on', 'off'].map(function (m) {
        var label = m === 'auto' ? '自动（节日开）' : m === 'on' ? '每晚开' : '关';
        return '<button data-dyn-light="' + m + '"' + (ov.lightMode === m ? ' disabled' : '') + '>' + label + '</button>';
      }).join(' ') + '</p></div>';
    /* 节假日街区氛围 */
    var fd = ov.festDecor;
    html += '<div class="dyn-sec"><h4>节假日街区</h4>';
    if (fd.festival) {
      html += '<p>' + esc(fd.festival.name) + esc(fd.festival.phase) + '，街区是' + esc(fd.festival.decor) + '。' +
        (fd.decorated ? '自家门店已布置，节日期间到店客流预计多约 ' + Math.round((fd.boost - 1) * 100) + '%。'
          : '自家门店还没布置。</p><p><button data-dyn-fest="buy">布置' + esc(fd.festival.name) +
            '装饰 ¥' + fd.cost.toLocaleString() + '（' + fd.stores + ' 家店）</button> 布置后节日期间到店客流预计多约 ' +
            Math.round((fd.festival.boost - 1) * 100) + '%。') + '</p>';
    } else {
      var nf = nextFestival(ov.day);
      html += '<p>这几天没有节日' + (nf ? '，下一个是' + esc(nf.name) + '（还有 ' + nf.inDays + ' 天），到时街区会换上' + esc(nf.decor) : '') + '。</p>';
    }
    html += '</div></div>';
    return html;
  }

  /* ---- 面板：路上 / 进店 / 街区 / 配送 / 明天天气 ---- */
  function dynPanelHTML(o) {
    o = o || {};
    /* 没人传天气时读今天的唯一口径，面板上的拥堵与预警不各说各话 */
    if (o.weather == null) o = Object.assign({}, o, { weather: wxToday(o).weather });
    var cong = o.congestion != null ? clamp(num(o.congestion, 0), 0, 1)
      : congestionIndex({ hour: o.hour, flow: o.flow, weather: o.weather, holiday: o.holiday });
    var split = pedSplit(o);
    var warn = wxWarning(o.forDay, o);
    var traj = trajList().slice(0, 5);
    var html = '<div class="dyn-panel">' + overviewHTML(o);
    html += '<div class="dyn-sec"><h4>路上</h4><p>' + congestionLabel(cong) + '，拥堵指数 ' + Math.round(cong * 100) +
      '。' + (detourShare(cong) > 0 ? '约 ' + Math.round(detourShare(cong) * 100) + '% 的车改走次干道，' : '') +
      '外卖预计用时约为平时的 ' + deliveryTimeFactor({ congestion: cong, prepSpeed: wxPrepFactors(nowDay()).riderSpeedMul }) + ' 倍。</p></div>';
    html += '<div class="dyn-sec"><h4>路过的人</h4><p>今天路过约 ' + split.passersby.toLocaleString() +
      ' 人，进店 ' + split.entered.toLocaleString() + ' 人（约 ' + Math.round(split.rate * 100) + '%），其余逛过去了。</p></div>';
    html += '<div class="dyn-sec"><h4>街区这阵子</h4>' + prosperityHTML(o.district) + '</div>';
    html += '<div class="dyn-sec"><h4>最近送完的单</h4>';
    if (!traj.length) html += '<p>还没有可回放的配送记录，送完第一单就能在这里看路线。</p>';
    else html += traj.map(function (r) {
      var distKm = r.distKm != null && isFinite(num(r.distKm, NaN)) ? +num(r.distKm, 0).toFixed(1) : null;
      var actualMin = r.actualMin != null && isFinite(num(r.actualMin, NaN)) ? Math.round(num(r.actualMin, 0)) : null;
      var etaMin = r.etaMin != null && isFinite(num(r.etaMin, NaN)) ? Math.round(num(r.etaMin, 0)) : null;
      return '<p><button data-dyn-traj="' + esc(r.id) + '">回放 ' + esc(r.id) + '</button> ' +
        (r.city ? esc(r.city) + ' · ' : '') + (distKm != null ? distKm + ' 公里 · ' : '') +
        (actualMin != null ? '用了 ' + actualMin + ' 分钟' : '用时未记') +
        (etaMin != null ? '（预计 ' + etaMin + ' 分钟）' : '') + (r.late ? ' · 超时了' : ' · 准时') + '</p>';
    }).join('');
    html += '</div>';
    html += '<div class="dyn-sec"><h4>明天天气</h4>';
    if (!warn) html += '<p>明天' + wxOfDay(nowDay() + 1, o).name + '，不用额外安排。</p>';
    else {
      var prep = wxPrepOf(warn.forDay);
      html += '<p>' + esc(warn.title) + '。' + esc(warn.text) + '</p>';
      html += Object.keys(WX_ACTIONS).map(function (k) {
        var def = WX_ACTIONS[k];
        var done = prep && prep.actions && prep.actions[k];
        var cost = def.perStore * Math.max(1, openStores().length);
        return '<p><button data-dyn-wx="' + k + '"' + (done ? ' disabled' : '') + '>' +
          (done ? def.name + '已安排' : def.name + ' ¥' + cost.toLocaleString()) + '</button> ' + def.note + '。</p>';
      }).join('');
    }
    var lastWx = (dynState() || { wxLog: [] }).wxLog.filter(function (x) { return isObj(x); })[0];
    if (lastWx) {
      var chargedTxt = Math.max(0, Math.round(num(lastWx.charged, 0))).toLocaleString();
      var avoidedN = Math.max(0, Math.round(num(lastWx.avoided, 0)));
      html += '<p>上回' + esc(lastWx.name || '坏天气') + '：损耗扣了 ¥' + chargedTxt +
        (avoidedN > 0 ? '，提前安排省下约 ¥' + avoidedN.toLocaleString() : '') + '。</p>';
    }
    html += '</div></div>';
    return html;
  }
  /* 面板按钮接线：天气应对花真钱后重画；回放按钮把路线交给调用方画。 */
  function dynBindPanel(el, opts) {
    if (!el || typeof el.addEventListener !== 'function') return false;
    opts = opts || {};
    el.addEventListener('click', function (ev) {
      var t = ev.target;
      var wxBtn = t && t.closest ? t.closest('[data-dyn-wx]') : null;
      var lightBtn = t && t.closest ? t.closest('[data-dyn-light]') : null;
      var festBtn = t && t.closest ? t.closest('[data-dyn-fest]') : null;
      var trajBtn = t && t.closest ? t.closest('[data-dyn-traj]') : null;
      if (lightBtn && !lightBtn.disabled) {
        var lr = lightSetMode(lightBtn.getAttribute('data-dyn-light'));
        if (typeof opts.onRespond === 'function') opts.onRespond(lr);
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (festBtn && !festBtn.disabled) {
        var fr = festDecorBuy(opts);
        if (typeof opts.onRespond === 'function') opts.onRespond(fr);
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (wxBtn && !wxBtn.disabled) {
        var r = wxRespond(wxBtn.getAttribute('data-dyn-wx'), opts);
        if (typeof opts.onRespond === 'function') opts.onRespond(r);
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (trajBtn && typeof opts.onReplay === 'function') {
        opts.onReplay(trajReplay(trajBtn.getAttribute('data-dyn-traj'), 0), trajGet(trajBtn.getAttribute('data-dyn-traj')));
      }
    });
    return true;
  }

  /* ================= v2.94 地图渲染再靠一档（建模组+美术组） =================
     向照片级 3D 鸟瞰参考图与 inZOI 云族裔画风（写实拟真、高饱和明快、
     柔和光影）再靠一档，本批做实四项，均为纯演算编排、无随机、无副作用、
     不写存档（存档格式仍为 1），五动态与经营联动口径一字不动：
       ① 建筑立面窗格密度与反光 + 屋顶细节（女儿墙/水箱/空调机组/退台）
       ② 道路标线与人行道（车道虚线/边线/斑马线/路缘铺装，夜间反光提亮）
       ③ 江面波光与桥梁拉索（波光密度随日照与天气、拉索级数随跨长）
       ④ 远景雾效与天空渐变 + 绿化层次 + 商业街招牌亮度（随街区繁荣度）
     画面在 twin-repo/cityreal.js 与 landmarks.js（集成组持有，本文件不画图）：
     集成组接线时按 mapRenderPlan 的返回值给既有图层上色/定密度即可——
     facade/roof 喂 b3-* 与 crowns，road 喂标线/人行道层，river 喂 reflect/
     bridges，atmo 喂 setSky 与 skyline/skyline-halo，green 喂 trees/
     tree-canopy 与绿地，sign 喂 b3-sign/street-sign。示意体量图例
     （crBlockNote）保留原文，不贴实景图，离线图不接高德。
     性能预算不放宽：detailBudget 给出硬上限，缩放拉远或门店多（68 店
     快进）时 detailScale 只降不升，窗格/波光/树冠实例数都有封顶。 */
  function hash01(id, salt) {
    var h = 2166136261 >>> 0, s = String(id == null ? 0 : id) + ':' + (salt || '');
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h ^= h >> 13; h = Math.imul(h, 2654435761) >>> 0; h ^= h >> 16;
    return (h >>> 0) / 4294967296;
  }
  function r3(v) { return +clamp(v, -9, 9).toFixed(3); }
  /* 细节预算：zoom 越远、门店越多，细节越省；上限写死，任何输入都不超。 */
  /* v2.95 追加三项硬上限（桥梁体量/倒影带/桥面灯带），数值即地图侧
     既有封顶（桥梁 650 体量、倒影 80 栋×3 带、每桥 2 条灯带×10 座），
     只把既有封顶纳入预算随 detailScale 只降不升，不放宽任何一项。 */
  var DETAIL_CAPS = { windowInstances: 9000, roofUnits: 1400, sparklePoints: 900, canopyBlobs: 2600, cableSegments: 480, bridgeFeats: 650, reflectBands: 240, deckLightStrips: 20 };
  function detailBudget(o) {
    o = o || {};
    var zoom = clamp(num(o.zoom, 14), 10, 18);
    var stores = clamp(Math.round(num(o.stores, 8)), 0, 400);
    var byZoom = zoom >= 15 ? 1 : zoom >= 14 ? 0.82 : zoom >= 13 ? 0.58 : zoom >= 12 ? 0.36 : 0.2;
    var byStores = stores <= 24 ? 1 : stores <= 48 ? 0.88 : stores <= 80 ? 0.76 : 0.62;
    var scale = r3(Math.min(byZoom, byStores));
    return { zoom: zoom, stores: stores, detailScale: scale,
      caps: { windowInstances: Math.floor(DETAIL_CAPS.windowInstances * scale),
        roofUnits: Math.floor(DETAIL_CAPS.roofUnits * scale),
        sparklePoints: Math.floor(DETAIL_CAPS.sparklePoints * scale),
        canopyBlobs: Math.floor(DETAIL_CAPS.canopyBlobs * scale),
        cableSegments: Math.floor(DETAIL_CAPS.cableSegments * scale),
        bridgeFeats: Math.floor(DETAIL_CAPS.bridgeFeats * scale),
        reflectBands: Math.floor(DETAIL_CAPS.reflectBands * scale),
        deckLightStrips: Math.floor(DETAIL_CAPS.deckLightStrips * scale) },
      hardCaps: Object.assign({}, DETAIL_CAPS) };
  }
  /* ① 立面：层高约 3.1m 一层窗带；写字楼/酒店玻璃面密、住宅阳台窗疏一档；
     白天蓝灰反光随高度与朝向散列分档，夜间亮窗率随繁荣度（有人气才亮）。 */
  function facadePlan(o) {
    o = o || {};
    var height = clamp(num(o.height, 18), 3, 320);
    var kind = o.kind || 'resi';
    var dark = clamp(num(o.dark, 0), 0, 1);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var glass = kind === 'office' || kind === 'hotel' || kind === 'landmark' || height >= 90;
    var floors = Math.max(1, Math.round(height / 3.1));
    var colsPer10m = glass ? 3.2 : 2.1;
    var reflect = clamp((glass ? 0.62 : 0.34) + hash01(o.id, 'refl') * 0.22 + Math.min(0.12, height / 900) - dark * 0.38, 0.04, 0.92);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100) / 100;
    return { kind: kind, height: height, floors: floors, glass: glass,
      windowRows: Math.max(1, Math.round(floors * scale)),
      colsPer10m: r3(colsPer10m * (0.7 + 0.3 * scale)),
      mullionSpacingM: r3(10 / colsPer10m),
      reflect: r3(reflect),
      glassTone: glass ? (dark > 0.5 ? '#2E4A63' : '#7FA8C4') : (dark > 0.5 ? '#33465C' : '#A8BCC9'),
      frameTone: dark > 0.5 ? '#1E2A38' : '#E8E6DE',
      litRatio: r3(dark * clamp(0.18 + prosperity * 0.5 + hash01(o.id, 'lit') * 0.14, 0, 0.85)),
      podiumBand: height >= 35 };
  }
  /* ① 屋顶：女儿墙一圈收边；水箱/空调机组按楼高与散列定有无与个数，
     低层多水箱、高层多机组；屋面灰调四档轮换，与 v2.92 屋顶盖同口径。 */
  function roofPlan(o) {
    o = o || {};
    var height = clamp(num(o.height, 18), 3, 320);
    var dark = clamp(num(o.dark, 0), 0, 1);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var tones = dark > 0.5 ? ['#39434F', '#313A46', '#424C58', '#2C343F'] : ['#B8BCBE', '#A9ADB0', '#C4C7C5', '#9FA5A8'];
    var toneIdx = Math.floor(hash01(o.id, 'roof') * 4) % 4;
    var ac = height < 12 ? 0 : Math.round(clamp(height / 28, 1, 6) * scale * (0.6 + hash01(o.id, 'ac') * 0.7));
    return { parapetM: height >= 35 ? 1.1 : 0.7,
      roofTone: tones[toneIdx], toneIdx: toneIdx,
      waterTank: height >= 12 && height < 70 && hash01(o.id, 'tank') > 0.45,
      acUnits: clamp(ac, 0, 6),
      setback: height >= 90,
      unitTone: dark > 0.5 ? '#46525F' : '#C9CDCE' };
  }
  /* ② 道路：主干道车道虚线+双边线+斑马线，支路只边线；人行道浅铺装
     与路缘石分开两档；夜间标线靠反光提亮，拥堵不压暗标线（看得清）。 */
  function roadDetailPlan(o) {
    o = o || {};
    var kind = o.kind || 'major';
    var dark = clamp(num(o.dark, 0), 0, 1);
    var zoom = clamp(num(o.zoom, 14), 10, 18);
    var near = clamp((zoom - 12.8) / 2.2, 0, 1);
    var major = kind === 'major' || kind === 'highway';
    return { kind: kind,
      asphaltTone: dark > 0.5 ? '#2B3138' : (major ? '#8B9096' : '#A8ADB2'),
      laneDash: major, dashLenM: 3, dashGapM: 4.5,
      markingOpacity: r3(clamp((0.35 + 0.6 * near) * (1 + dark * 0.12), 0, 0.98)),
      markingTone: dark > 0.5 ? '#F2E9C8' : '#FFFFFF',
      edgeLine: true, crosswalk: major && zoom >= 13.6,
      sidewalkTone: dark > 0.5 ? '#3A434D' : '#D8D2C4',
      curbTone: dark > 0.5 ? '#2E3742' : '#B9B2A2',
      sidewalkWidthM: major ? 4.5 : 2.6 };
  }
  /* ③ 江面与桥梁：波光随日照强、阴雨雾弱，夜间转两岸灯倒影；
     拉索级数随跨长（4–9 级台阶逼近斜线，与 v2.34 桥梁同做法）。 */
  function riverPlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = WX_NAME[o.weather] ? o.weather : 'sun';
    var wxMul = { sun: 1, cloud: 0.62, rain: 0.3, storm: 0.18, snow: 0.4, fog: 0.22 }[wx];
    var span = clamp(num(o.spanM, 220), 40, 900);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    return { waterTone: dark > 0.5 ? '#0F2C47' : '#478FB5',
      sparkle: r3(clamp((1 - dark) * wxMul, 0, 1)),
      sparklePoints: Math.floor(DETAIL_CAPS.sparklePoints * scale * clamp((1 - dark) * wxMul, 0, 1)),
      reflection: r3(clamp(0.25 + dark * 0.55 + (wx === 'rain' || wx === 'storm' ? 0.12 : 0), 0, 0.95)),
      cableTiers: clamp(Math.round(span / 55) + 2, 4, 9),
      cableTone: dark > 0.5 ? '#E8C98A' : '#EDEFF0',
      cableGlow: r3(dark * 0.7),
      towerHeightM: Math.round(clamp(span * 0.22, 26, 120)) };
  }
  /* ④ 天空与远景雾：清晨/黄昏暖一档、正午通透蓝、夜间深蓝；
     雨雾天雾更浓、远景楼群更淡，晴天只留一层薄雾托天际线。 */
  function atmospherePlan(o) {
    o = o || {};
    var hour = ((num(o.hour, 12) % 24) + 24) % 24;
    var dark = o.dark != null ? clamp(num(o.dark, 0), 0, 1)
      : (hour >= 19 || hour < 5.5 ? 1 : hour >= 17.5 || hour < 7 ? 0.45 : 0);
    var wx = WX_NAME[o.weather] ? o.weather : 'sun';
    var warm = (hour >= 6 && hour < 8.5) || (hour >= 16.5 && hour < 19) ? 1 : 0;
    var fogBase = { sun: 0.32, cloud: 0.45, rain: 0.62, storm: 0.72, snow: 0.58, fog: 0.92 }[wx];
    return { hour: r3(hour), dark: dark, warm: warm, weather: wx,
      skyTone: dark > 0.6 ? '#0B1626' : warm ? '#7FB2DE' : '#5FA8E6',
      horizonTone: dark > 0.6 ? '#16283E' : warm ? '#F0D3A8' : '#D9E8F2',
      fogTone: dark > 0.6 ? '#132238' : warm ? '#EBC9A0' : '#D3E2EC',
      fogStrength: r3(clamp(fogBase * (1 - dark * 0.25), 0.1, 0.95)),
      skylineOpacity: r3(clamp(0.46 - fogBase * 0.22, 0.14, 0.46)),
      atmosphereBlend: r3(clamp(0.62 - dark * 0.3 - (wx === 'fog' ? 0.18 : 0), 0.15, 0.7)) };
  }
  /* ④ 绿化层次：林地深、草坪亮、行道树冠三档体积色，季节微调；
     街区越红火行道树越密（与街区繁荣度同源，不另造绿化账）。 */
  function greenPlan(o) {
    o = o || {};
    var season = o.season || '夏';
    var dark = clamp(num(o.dark, 0), 0, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100) / 100;
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var seasonMul = { '春': 1.05, '夏': 1, '秋': 0.88, '冬': 0.74 }[season] || 1;
    return { season: season,
      woodlandTone: dark > 0.5 ? '#1B2B22' : '#4E7D3A',
      lawnTone: dark > 0.5 ? '#1D3020' : '#7FB069',
      canopyTones: dark > 0.5 ? ['#22402A', '#2A4D30', '#1C3624'] : ['#5C9450', '#6FAE56', '#4E8547'],
      canopyDensity: r3(clamp((0.45 + prosperity * 0.45) * seasonMul * scale, 0.08, 1)),
      canopyBlobs: Math.floor(DETAIL_CAPS.canopyBlobs * scale * clamp((0.45 + prosperity * 0.45) * seasonMul, 0, 1)) };
  }
  /* ④ 招牌亮度：白天靠底色、入夜随繁荣度提亮加辉光，节日染庆典色；
     封顶不刺眼，冷清街区招牌自然暗（与 streetProsperity.sign 同源）。 */
  function signPlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100);
    var sign = streetProsperity({ own: prosperity / 12, flow: 1, vacant: 1 - prosperity / 100 }).sign;
    var fest = !!o.festival;
    return { prosperity: prosperity,
      brightness: r3(clamp(0.35 + sign * 0.4 + dark * sign * 0.35 + (fest ? 0.08 : 0), 0.2, 1)),
      glow: r3(clamp(dark * sign * (fest ? 0.95 : 0.7), 0, 0.95)),
      palette: fest ? ['#D8433A', '#E8A33D', '#F2C14E'] : ['#3A7BD5', '#E4572E', '#2FA36B', '#E8A33D', '#7A5FA8'] };
  }
  /* ================= v2.95 地图渲染深化：滨江/桥梁/立面材质 =================
     向照片级 3D 鸟瞰参考图再靠一档，重点三处，纯演算、无随机、无副作用、
     不写存档，五动态与经营联动口径不动。画面在 twin-repo/cityreal.js
     既有图层落地（本文件不画图）：bridgePlan 定 bridges 层的桥塔高/
     拉索级数与锚点/桥面灯带条数与四类体量色，waterfrontPlan 定
     reflect 倒影带栋数与强度、water-shine 岸线波光、water-line 堤岸
     收边与 water 江面色，facadeMaterialPlan 定 b3-* 立面材质分档色、
     b3-podium 裙楼石材边与 winlights 亮窗。预算沿 v2.94：detailScale
     只降不升，桥梁体量≤650、拉索段≤480、倒影带≤240、灯带≤20、
     波光点≤900 全部封顶；示意体量图例照旧，不贴实景图。 */
  function wxKey(o) { return WX_NAME[o && o.weather] ? o.weather : 'sun'; }
  /* 桥梁：跨长定桥塔高与拉索锚点，细节预算定拉索台阶级数（级数越
     多斜线越顺，但段数乘锚点不得越 cableSegments 封顶，地图侧再按
     总量截断）；桥面两侧灯带白天是浅色护栏带、入夜转暖金，节日染
     庆典红；雨雾天拉索与灯带对比压低、桥面转湿灰。 */
  function bridgePlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = wxKey(o);
    var span = clamp(num(o.spanM, 220), 40, 900);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100) / 100;
    var fest = !!o.festival;
    var tiersBase = clamp(Math.round(span / 80) + 2, 3, 7);
    var cableTiers = clamp(Math.round(tiersBase * (0.55 + 0.45 * scale)), 3, 7);
    var anchors = span >= 300 ? 6 : span >= 180 ? 4 : 2;
    if (scale < 0.45) anchors = Math.min(anchors, 4);
    var towers = span > 420 ? 2 : 1;
    var fogMul = { sun: 1, cloud: 0.92, rain: 0.78, storm: 0.66, snow: 0.8, fog: 0.55 }[wx];
    var deckGlow = clamp(dark * (0.55 + prosperity * 0.45) * fogMul * (fest ? 1.15 : 1), 0, 1);
    return { spanM: Math.round(span), towers: towers,
      towerHeightM: Math.round(clamp(30 + span * 0.085, 40, 84)),
      cableTiers: cableTiers, cableAnchors: anchors,
      cableSegments: Math.min(DETAIL_CAPS.cableSegments, towers * anchors * cableTiers),
      deckLightStrips: scale >= 0.3 ? 2 : 0,
      deckTone: dark > 0.5 ? '#2E3E52' : (wx === 'rain' || wx === 'storm' ? '#9AA0A4' : '#D8D2C2'),
      towerTone: dark > 0.5 ? '#46586E' : '#EFE6D2',
      cableTone: dark > 0.5 ? '#FFC978' : '#EDEFF0',
      cableGlow: r3(clamp(dark * 0.75 * fogMul, 0, 0.85)),
      deckLightTone: fest && dark > 0.3 ? '#E8452C' : dark > 0.5 ? '#FFD98A' : '#F2E9C8',
      deckGlow: r3(deckGlow), contrast: r3(fogMul) };
  }
  /* 滨江：江面倒影与波光、滨江步道灯带、堤岸收边。白天波光随日照
     与天气，入夜转两岸灯火倒影（繁荣的江岸倒影更亮更长）；步道灯
     带沿岸线走（地图侧 water-shine 岸线光带），堤岸是岸线收边
     （water-line）。倒影栋数与带数只由细节预算定，昼夜天气只改
     强度与颜色，切换昼夜不重建几何。 */
  function waterfrontPlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = wxKey(o);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100) / 100;
    var fest = !!o.festival;
    var wxMul = { sun: 1, cloud: 0.62, rain: 0.3, storm: 0.18, snow: 0.4, fog: 0.22 }[wx];
    var sparkle = clamp((1 - dark) * wxMul, 0, 1);
    var reflection = clamp(0.22 + dark * (0.38 + prosperity * 0.3) + (wx === 'rain' || wx === 'storm' ? 0.1 : 0) + (fest ? dark * 0.08 : 0), 0, 0.95);
    var bands = scale < 0.4 ? 2 : 3;
    var reflectBuildings = Math.min(80, Math.floor(DETAIL_CAPS.reflectBands * scale / bands));
    return { waterTone: dark > 0.5 ? '#0F2C47' : wx === 'fog' ? '#6E93AC' : wx === 'rain' || wx === 'storm' ? '#3E708C' : '#478FB5',
      sparkle: r3(sparkle),
      sparklePoints: Math.floor(DETAIL_CAPS.sparklePoints * scale * sparkle),
      reflection: r3(reflection),
      reflectBuildings: reflectBuildings, reflectBandsPer: bands,
      reflectBandTotal: Math.min(DETAIL_CAPS.reflectBands, reflectBuildings * bands),
      reflectTone: fest && dark > 0.3 ? '#E8A33D' : dark > 0.5 ? '#C9A86A' : '#BFD9EA',
      promenadeGlow: r3(clamp(dark * (0.4 + prosperity * 0.6) * (wx === 'fog' ? 0.6 : 1), 0, 1)),
      promenadeTone: dark > 0.5 ? '#FFD98A' : '#EAF2F8',
      promenadeBlur: r3(2.5 + dark * 3.5 + prosperity * 1.5),
      embankmentTone: dark > 0.5 ? '#3A4A5E' : '#CFC4A8',
      embankmentOpacity: r3(clamp(0.55 + dark * 0.3, 0, 0.92)),
      embankmentWidthScale: r3(clamp(0.8 + scale * 0.5, 0.8, 1.3)) };
  }
  /* 立面材质分档：玻璃幕墙（写字楼/地标/90 米以上）、石材（酒店/
     商业与中高层）、涂料（住宅与低层）。玻璃白天蓝灰反光、晨昏吃
     暖光由地图侧太阳口径叠加，这里定基色与反光强度；石材暖灰、
     涂料米白，雨天三档都转湿润深一档，雾天向雾色收对比，雪天
     涂料与石材泛白。夜间亮窗率随繁荣度，裙楼石材边随预算定宽。 */
  function facadeMaterialPlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = wxKey(o);
    var height = clamp(num(o.height, 18), 3, 320);
    var kind = o.kind || 'resi';
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100) / 100;
    var material = (kind === 'office' || kind === 'landmark' || height >= 90) ? 'glass'
      : (kind === 'hotel' || kind === 'commercial' || kind === 'retail' || height >= 35) ? 'stone' : 'coating';
    var wet = wx === 'rain' || wx === 'storm' ? 1 : 0;
    var tones = {
      glass: dark > 0.5 ? '#2F4E6E' : wet ? '#5E8FB4' : '#8FB4D6',
      stone: dark > 0.5 ? '#5A4A3E' : wet ? '#A98A6E' : '#C9A189',
      coating: dark > 0.5 ? '#3A4656' : wx === 'snow' ? '#E4DFD2' : wet ? '#B8AE9C' : '#D3C8B8'
    };
    var reflectBase = { glass: 0.68, stone: 0.3, coating: 0.18 }[material];
    return { material: material, kind: kind, height: height,
      tone: tones[material], tones: tones,
      reflect: r3(clamp(reflectBase + wet * 0.14 - dark * 0.34 - (wx === 'fog' ? 0.18 : 0), 0.03, 0.92)),
      contrast: r3(clamp(1 - (wx === 'fog' ? 0.42 : wx === 'storm' ? 0.22 : 0), 0.5, 1)),
      litRatio: r3(clamp(dark * (0.16 + prosperity * 0.52), 0, 0.85)),
      podiumTone: dark > 0.5 ? '#4A3E30' : '#9A7E62',
      podiumOpacity: r3(clamp(0.55 + scale * 0.4, 0, 0.95)),
      podiumWidthScale: r3(clamp(0.7 + scale * 0.5, 0.7, 1.2)) };
  }
  /* 总编排：一处取齐四项，输入全是游戏世界已有口径（时段/天气/繁荣度/
     缩放/门店数），集成组每帧或每档变化时读一次即可，不新增请求。
     v2.95 追加 bridge/waterfront/facadeMaterial 三项，原有键值不变。 */
  function mapRenderPlan(o) {
    o = o || {};
    var budget = detailBudget(o);
    var atmo = atmospherePlan(o);
    var dark = atmo.dark;
    var prosperity = clamp(num(o.prosperity, 50), 0, 100);
    var fest = o.festival !== undefined ? o.festival : festivalOf(Math.round(num(o.day, nowDay())));
    return { budget: budget, atmosphere: atmo,
      facade: { office: facadePlan({ id: 'office', kind: 'office', height: 110, dark: dark, prosperity: prosperity, detailScale: budget.detailScale }),
        resi: facadePlan({ id: 'resi', kind: 'resi', height: 54, dark: dark, prosperity: prosperity, detailScale: budget.detailScale }),
        low: facadePlan({ id: 'low', kind: 'resi', height: 15, dark: dark, prosperity: prosperity, detailScale: budget.detailScale }) },
      roof: { high: roofPlan({ id: 'high', height: 110, dark: dark, detailScale: budget.detailScale }),
        mid: roofPlan({ id: 'mid', height: 45, dark: dark, detailScale: budget.detailScale }) },
      road: { major: roadDetailPlan({ kind: 'major', dark: dark, zoom: budget.zoom }),
        minor: roadDetailPlan({ kind: 'minor', dark: dark, zoom: budget.zoom }) },
      river: riverPlan({ dark: dark, weather: atmo.weather, spanM: o.spanM, detailScale: budget.detailScale }),
      green: greenPlan({ season: o.season, dark: dark, prosperity: prosperity, detailScale: budget.detailScale }),
      sign: signPlan({ dark: dark, prosperity: prosperity, festival: !!fest }),
      bridge: bridgePlan({ dark: dark, weather: atmo.weather, spanM: o.spanM, prosperity: prosperity, festival: !!fest, detailScale: budget.detailScale }),
      waterfront: waterfrontPlan({ dark: dark, weather: atmo.weather, prosperity: prosperity, festival: !!fest, detailScale: budget.detailScale }),
      facadeMaterial: { glass: facadeMaterialPlan({ kind: 'office', height: 110, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }),
        stone: facadeMaterialPlan({ kind: 'hotel', height: 54, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }),
        coating: facadeMaterialPlan({ kind: 'resi', height: 18, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }) },
      festival: fest ? fest.name : null };
  }

  var api = { hourCurve: hourCurve, pedLevel: pedLevel, riderDemand: riderDemand, riderSpeedFactor: riderSpeedFactor, streetProsperity: streetProsperity, envFactors: envFactors,
    congestionIndex: congestionIndex, carSpeedFactor: carSpeedFactor, detourShare: detourShare,
    deliveryTimeFactor: deliveryTimeFactor, congestionLabel: congestionLabel,
    pedConversion: pedConversion, pedSplit: pedSplit,
    dynState: dynState, recordProsperity: recordProsperity, prosperitySeries: prosperitySeries,
    prosperityDistricts: prosperityDistricts, prosperityHTML: prosperityHTML,
    trajRecord: trajRecord, trajHarvest: trajHarvest, trajList: trajList, trajGet: trajGet, trajReplay: trajReplay,
    wxForecast: wxForecast, wxOfDay: wxOfDay, wxToday: wxToday, WX_NAME: WX_NAME,
    wxWarning: wxWarning, wxRespond: wxRespond, wxPrepFactors: wxPrepFactors,
    wxSettle: wxSettle, WX_ACTIONS: WX_ACTIONS, dynDayTick: dynDayTick,
    dynPanelHTML: dynPanelHTML, dynBindPanel: dynBindPanel,
    festivalOf: festivalOf, nextFestival: nextFestival, festDecorState: festDecorState,
    festDecorBuy: festDecorBuy, festFlowFactor: festFlowFactor,
    lightShowPlan: lightShowPlan, lightMode: lightMode, lightSetMode: lightSetMode,
    lightOnTonight: lightOnTonight, lightSettle: lightSettle, lightFlowFactor: lightFlowFactor,
    dynOverview: dynOverview, overviewHTML: overviewHTML,
    detailBudget: detailBudget, facadePlan: facadePlan, roofPlan: roofPlan,
    roadDetailPlan: roadDetailPlan, riverPlan: riverPlan, atmospherePlan: atmospherePlan,
    greenPlan: greenPlan, signPlan: signPlan, mapRenderPlan: mapRenderPlan,
    bridgePlan: bridgePlan, waterfrontPlan: waterfrontPlan, facadeMaterialPlan: facadeMaterialPlan };
  root.DynCity = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  /* 日推进自订阅（与其它系统同一通道）；GAME 不在场时只留纯演算。 */
  try {
    var _G = gameRef();
    if (_G && typeof _G.on === 'function' && !root.__dyn242Hooked) {
      root.__dyn242Hooked = true;
      _G.on('time', function (p) { try { dynDayTick(p && typeof p.day === 'number' ? p.day : nowDay()); } catch (e) {} });
    }
  } catch (e) {}
})(typeof globalThis !== 'undefined' ? globalThis : this);
