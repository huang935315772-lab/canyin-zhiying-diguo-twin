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
  function dynState() {
    var G = gameRef(); if (!G) return null;
    if (!G.state.eco || typeof G.state.eco !== 'object') {
      G.state.eco = { feed: [], plans: [], planSeq: 0, trend: null, lastDay: null, lastPayDay: -1, resignMonth: -1 };
    }
    var d = G.state.eco.dyn242;
    if (!d || typeof d !== 'object') d = G.state.eco.dyn242 = {};
    if (!d.streetHist || typeof d.streetHist !== 'object') d.streetHist = {};
    if (!Array.isArray(d.traj)) d.traj = [];
    if (!d.wxPrep || typeof d.wxPrep !== 'object') d.wxPrep = {};
    if (!Array.isArray(d.wxLog)) d.wxLog = [];
    if (!d.settled || typeof d.settled !== 'object') d.settled = {};
    if (typeof d.wxLat !== 'number') d.wxLat = null; /* v2.43：最近一次看天气的城市纬度，预报/结账同口径 */
    if (typeof d.lastDay !== 'number') d.lastDay = null;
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
      var score = clamp(Math.round(num(scores[name], NaN)), 0, 100);
      if (!isFinite(score)) return;
      var arr = d.streetHist[name] || (d.streetHist[name] = []);
      var last = arr[arr.length - 1];
      if (last && last.day === day) last.score = score;          /* 同日重记只更新 */
      else if (!last || day > last.day) arr.push({ day: day, score: score });
      else return;                                               /* 不往过去补编 */
      while (arr.length > HIST_CAP) arr.shift();
    });
    return d.streetHist;
  }
  function prosperitySeries(name) {
    var d = dynState(); if (!d) return [];
    if (name && Array.isArray(d.streetHist[name])) return d.streetHist[name].slice();
    var keys = Object.keys(d.streetHist);
    return keys.length ? d.streetHist[keys[0]].slice() : [];
  }
  function prosperityDistricts() {
    var d = dynState(); return d ? Object.keys(d.streetHist) : [];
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
    var pts = (coords || []).filter(function (c) {
      return Array.isArray(c) && isFinite(c[0]) && isFinite(c[1]);
    }).map(function (c) { return [+c[0].toFixed(5), +c[1].toFixed(5)]; });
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
    var i = d.traj.findIndex(function (r) { return r.id === rec.id; });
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
  function trajList() { var d = dynState(); return d ? d.traj.slice() : []; }
  function trajGet(id) {
    var d = dynState(); if (!d) return null;
    return d.traj.filter(function (r) { return r.id === String(id); })[0] || null;
  }
  /* 回放取点：frac 0 出店、1 送达；带上走到这一步花了几分钟。 */
  function trajReplay(id, frac) {
    var r = trajGet(id); if (!r) return null;
    frac = clamp(num(frac, 0), 0, 1);
    var pts = r.pts, lens = [0], total = 0, i;
    for (i = 1; i < pts.length; i++) {
      var dx = (pts[i][0] - pts[i - 1][0]) * 95500, dy = (pts[i][1] - pts[i - 1][1]) * 111320;
      total += Math.hypot(dx, dy); lens.push(total);
    }
    var target = total * frac; i = 1;
    while (i < lens.length - 1 && lens[i] < target) i++;
    var f = total > 0 ? (target - lens[i - 1]) / Math.max(1e-9, lens[i] - lens[i - 1]) : 0;
    var pt = [pts[i - 1][0] + (pts[i][0] - pts[i - 1][0]) * f,
              pts[i - 1][1] + (pts[i][1] - pts[i - 1][1]) * f];
    return {
      id: r.id, frac: frac, point: pt, routeM: Math.round(total),
      elapsedMin: r.actualMin != null ? Math.round(r.actualMin * frac) : null,
      etaMin: r.etaMin, actualMin: r.actualMin, late: r.late, pts: pts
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
    return d.wxPrep[String(Math.round(num(forDay, nowDay() + 1)))] || null;
  }
  /* 应对后的真实系数：损失打几折、骑手快几成。没应对就是 1。 */
  function wxPrepFactors(forDay) {
    /* 不指定日子时读「现在生效的」：今天的安排优先，没有再看明天的 */
    var p = forDay != null ? wxPrepOf(forDay) : (wxPrepOf(nowDay()) || wxPrepOf(nowDay() + 1));
    var lossMul = 1, speed = 1;
    if (p && p.actions) Object.keys(p.actions).forEach(function (k) {
      if (WX_ACTIONS[k]) { lossMul *= WX_ACTIONS[k].lossMul; speed *= WX_ACTIONS[k].riderSpeedMul; }
    });
    return { lossMul: +clamp(lossMul, 0.35, 1).toFixed(3), riderSpeedMul: +clamp(speed, 1, 1.25).toFixed(3), spent: p ? (p.spent || 0) : 0 };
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
    var p = d.wxPrep[String(forDay)] || (d.wxPrep[String(forDay)] = { forDay: forDay, actions: {}, spent: 0 });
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

  /* ---- 日推进：记繁荣度、收轨迹、结天气账（按 day 去重，快进只补近三天账） ---- */
  function dynDayTick(today) {
    var d = dynState(); if (!d) return null;
    today = Math.round(num(today, nowDay()));
    if (d.lastDay != null && today <= d.lastDay) return d;
    var from = d.lastDay == null ? today : d.lastDay + 1;
    for (var day = Math.max(from, today - 2); day <= today; day++) wxSettle(day);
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
    var html = '<div class="dyn-panel">';
    html += '<div class="dyn-sec"><h4>路上</h4><p>' + congestionLabel(cong) + '，拥堵指数 ' + Math.round(cong * 100) +
      '。' + (detourShare(cong) > 0 ? '约 ' + Math.round(detourShare(cong) * 100) + '% 的车改走次干道，' : '') +
      '外卖预计用时约为平时的 ' + deliveryTimeFactor({ congestion: cong, prepSpeed: wxPrepFactors(nowDay()).riderSpeedMul }) + ' 倍。</p></div>';
    html += '<div class="dyn-sec"><h4>路过的人</h4><p>今天路过约 ' + split.passersby.toLocaleString() +
      ' 人，进店 ' + split.entered.toLocaleString() + ' 人（约 ' + Math.round(split.rate * 100) + '%），其余逛过去了。</p></div>';
    html += '<div class="dyn-sec"><h4>街区这阵子</h4>' + prosperityHTML(o.district) + '</div>';
    html += '<div class="dyn-sec"><h4>最近送完的单</h4>';
    if (!traj.length) html += '<p>还没有可回放的配送记录，送完第一单就能在这里看路线。</p>';
    else html += traj.map(function (r) {
      return '<p><button data-dyn-traj="' + esc(r.id) + '">回放 ' + esc(r.id) + '</button> ' +
        (r.city ? esc(r.city) + ' · ' : '') + (r.distKm != null ? r.distKm + ' 公里 · ' : '') +
        (r.actualMin != null ? '用了 ' + r.actualMin + ' 分钟' : '用时未记') +
        (r.etaMin != null ? '（预计 ' + r.etaMin + ' 分钟）' : '') + (r.late ? ' · 超时了' : ' · 准时') + '</p>';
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
    var lastWx = (dynState() || { wxLog: [] }).wxLog[0];
    if (lastWx) html += '<p>上回' + esc(lastWx.name) + '：损耗扣了 ¥' + lastWx.charged.toLocaleString() +
      (lastWx.avoided > 0 ? '，提前安排省下约 ¥' + lastWx.avoided.toLocaleString() : '') + '。</p>';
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
      var trajBtn = t && t.closest ? t.closest('[data-dyn-traj]') : null;
      if (wxBtn && !wxBtn.disabled) {
        var r = wxRespond(wxBtn.getAttribute('data-dyn-wx'), opts);
        if (typeof opts.onRespond === 'function') opts.onRespond(r);
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (trajBtn && typeof opts.onReplay === 'function') {
        opts.onReplay(trajReplay(trajBtn.getAttribute('data-dyn-traj'), 0), trajGet(trajBtn.getAttribute('data-dyn-traj')));
      }
    });
    return true;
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
    dynPanelHTML: dynPanelHTML, dynBindPanel: dynBindPanel };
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
