/* ================= 动态城市 · v2.35 起，v2.42 五动态深化（sandbox/dyncity.js 拼入，务必与源文件同步改） =================
   行人 / 配送 / 商业街区 / 城市环境四动态的纯演算：输入是游戏世界里真实的
   时段、门店客流、外卖单量、天气、街区门店与空置，输出决定地图上人流、
   骑手、招牌与空铺的多少快慢。无随机、无副作用，可单测。 */
(function (root) {
  'use strict';
  var clamp = function (v, lo, hi) { return Math.max(lo, Math.min(hi, v)); };
  var num = function (v, d) { var n = Number(v); return isFinite(n) ? n : d; };
  /* v3.01 C1 原型键守卫：城市/天气/动作等外部键查表只认自有键，
     '__proto__'/'constructor'/'toString' 不再命中 Object 原型
     （此前地标编排抛错、天气系数变 NaN 毒化经营口径）。 */
  var own = function (o, k) {
    return o != null && Object.prototype.hasOwnProperty.call(o, k) ? o[k] : undefined;
  };
  /* v3.01 C2 节日坏值统一口径：只有 true 或带名字的节日对象才算
     节日，字符串/数字/空对象一律不算（与总编排同一判法）。 */
  var festFlagOf = function (v) {
    return v === true || (!!v && typeof v === 'object' && !Array.isArray(v) &&
      typeof v.name === 'string' && !!v.name);
  };
  /* v2.97 C4 坏天数守卫：天数钳在 1–36500（约一百年），极端/坏值
     不再算出 NaN 气温与 NaN 月日上屏。 */
  var wxDay = function (v, dflt) { return clamp(Math.round(num(v, dflt)), 1, 36500); };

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

  var WX_PED = { sun: 1, cloud: 0.96, rain: 0.78, storm: 0.52, snow: 0.7, fog: 0.82, heat: 0.92, cold: 0.8 };

  /* 行人强度 0.03–1：时段 × 客流倍率 × 天气 × 节假日。
     v2.96 夜市：寒潮夜里街上更冷清，高温夜里出来纳凉逛夜市的人更多。 */
  function pedLevel(o) {
    o = o || {};
    var flow = clamp(num(o.flow, 1), 0.2, 2.2);
    var wx = own(WX_PED, o.weather) != null ? own(WX_PED, o.weather) : 1;
    var h = ((num(o.hour, 12) % 24) + 24) % 24;
    var night = (h >= 20 || h < 2) ? (o.weather === 'cold' ? 0.78 : o.weather === 'heat' ? 1.1 : 1) : 1;
    var v = hourCurve(o.hour) * (0.55 + 0.45 * flow) * wx * night * (o.holiday ? 1.18 : 1);
    return clamp(v, 0.03, 1);
  }

  /* 每店在路上骑手数 0–6：外卖单量是主因，雨天单子涌向外卖、凌晨收工 */
  function riderDemand(o) {
    o = o || {};
    var orders = clamp(num(o.orders, 0), 0, 400);
    var wxMul = o.weather === 'storm' ? 1.45 : o.weather === 'rain' ? 1.24 : o.weather === 'snow' ? 1.3 : o.weather === 'fog' ? 1.08 : o.weather === 'heat' ? 1.12 : o.weather === 'cold' ? 1.18 : 1;
    var base = hourCurve(o.hour) * 2.2 + orders / 28;
    return clamp(Math.round(base * wxMul), 0, 6);
  }

  /* 骑手速度系数：雨雪雾与路面拥堵都拖慢 */
  function riderSpeedFactor(o) {
    o = o || {};
    var wx = own({ sun: 1, cloud: 0.98, rain: 0.86, storm: 0.68, snow: 0.62, fog: 0.8, heat: 0.94, cold: 0.82 }, o.weather);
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

  /* v2.96 天气经营系数唯一表：一种天气对经营的全部影响只认这一处，
     界面明说的幅度与经营侧读的系数同源。dine=到店来客，takeout=外卖单量，
     drink=饮品冰品销量，hotpot=火锅汤品销量，util=水电费，nightPed=夜市人流，
     timeout=配送超时风险。晴天全 1（常态零变化），各项都有界：
     dine 0.78–1、takeout 1–1.45、drink 0.85–1.35、hotpot 0.88–1.32、
     util 1–1.22、nightPed 0.55–1.1、timeout 1–1.6。 */
  var WX_OPS = {
    sun:   { dine: 1,    takeout: 1,    ped: 1,    riderSpeed: 1,    fog: 0,    drink: 1,    hotpot: 1,    util: 1,    nightPed: 1,    timeout: 1 },
    cloud: { dine: 0.99, takeout: 1.02, ped: 0.96, riderSpeed: 0.98, fog: 0.05, drink: 1,    hotpot: 1,    util: 1,    nightPed: 0.98, timeout: 1 },
    rain:  { dine: 0.92, takeout: 1.24, ped: 0.78, riderSpeed: 0.86, fog: 0.18, drink: 0.98, hotpot: 1.08, util: 1.02, nightPed: 0.82, timeout: 1.25 },
    storm: { dine: 0.78, takeout: 1.45, ped: 0.52, riderSpeed: 0.68, fog: 0.3,  drink: 0.95, hotpot: 1.12, util: 1.05, nightPed: 0.55, timeout: 1.6 },
    snow:  { dine: 0.94, takeout: 1.3,  ped: 0.7,  riderSpeed: 0.62, fog: 0.22, drink: 0.9,  hotpot: 1.25, util: 1.08, nightPed: 0.65, timeout: 1.45 },
    fog:   { dine: 0.88, takeout: 1.08, ped: 0.82, riderSpeed: 0.8,  fog: 0.85, drink: 0.98, hotpot: 1.05, util: 1.01, nightPed: 0.8,  timeout: 1.3 },
    heat:  { dine: 0.96, takeout: 1.12, ped: 0.92, riderSpeed: 0.94, fog: 0.02, drink: 1.35, hotpot: 0.88, util: 1.22, nightPed: 1.1,  timeout: 1.1 },
    cold:  { dine: 0.94, takeout: 1.18, ped: 0.8,  riderSpeed: 0.82, fog: 0.1,  drink: 0.85, hotpot: 1.32, util: 1.15, nightPed: 0.62, timeout: 1.35 }
  };
  /* v2.97 C4 系数表定版后冻结：外部改写一处会毒化全部经营口径。 */
  Object.keys(WX_OPS).forEach(function (k) { Object.freeze(WX_OPS[k]); });
  Object.freeze(WX_OPS);
  function wxOpsFactors(weather) {
    var b = own(WX_OPS, weather) || WX_OPS.sun;
    return { dine: b.dine, takeout: b.takeout, ped: b.ped, riderSpeed: b.riderSpeed, fog: b.fog,
      drink: b.drink, hotpot: b.hotpot, util: b.util, nightPed: b.nightPed, timeout: b.timeout };
  }

  /* 城市环境系数：天气改到店/外卖/行人/骑手，季节微调，雾决定能见度 */
  function envFactors(o) {
    o = o || {};
    var base = own(WX_OPS, o.weather) || WX_OPS.sun;
    var seasonMul = own({ '春': 1.02, '夏': 1.05, '秋': 1.03, '冬': 0.96 }, o.season) || 1;
    return {
      dine: +(base.dine * seasonMul).toFixed(3),
      takeout: base.takeout,
      ped: base.ped,
      riderSpeed: base.riderSpeed,
      fog: base.fog,
      drink: base.drink, hotpot: base.hotpot, util: base.util,
      nightPed: base.nightPed, timeout: base.timeout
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
    var wxAdd = own({ sun: 0, cloud: 0.02, rain: 0.13, storm: 0.24, snow: 0.2, fog: 0.1, heat: 0.03, cold: 0.08 }, o.weather) || 0;
    return +clamp(base + (flow - 1) * 0.16 + wxAdd + (o.holiday ? 0.07 : 0), 0, 1).toFixed(3);
  }
  /* 车速系数：越堵越慢，暴雨大雾再压一截。 */
  function carSpeedFactor(o) {
    o = o || {};
    var cong = o.congestion != null ? clamp(num(o.congestion, 0), 0, 1) : congestionIndex(o);
    var wx = own({ sun: 1, cloud: 0.98, rain: 0.88, storm: 0.72, snow: 0.66, fog: 0.82, heat: 0.97, cold: 0.85 }, o.weather);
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
    var wxAdd = own({ sun: 0, cloud: 0, rain: 0.03, storm: -0.05, snow: -0.02, fog: -0.03, heat: -0.02, cold: -0.03 }, o.weather) || 0;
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
    if (typeof d.wxLat !== 'number' || !isFinite(d.wxLat) || Math.abs(d.wxLat) > 90) d.wxLat = null; /* v2.43：最近一次看天气的城市纬度，预报/结账同口径；v2.97 坏纬度清洗 */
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
    /* v2.96：最近看天气的城市 + 极端天气消息去重（旧档懒补齐，坏形状清洗） */
    if (typeof d.wxCity !== 'string' || !d.wxCity || d.wxCity.length > 12) d.wxCity = null;
    if (!isObj(d.v296)) d.v296 = {};
    if (!isObj(d.v296.news)) d.v296.news = {};
    Object.keys(d.v296.news).forEach(function (k) {
      if (!isFinite(num(d.v296.news[k], NaN))) delete d.v296.news[k];
    });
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
    /* v2.97 C5 街区总数封顶：商圈增减多年不让走势表线性涨档，
       超出时删最后记录最旧的街区。 */
    var districts = Object.keys(d.streetHist);
    if (districts.length > 48) {
      districts.sort(function (a, b) {
        var la = Array.isArray(d.streetHist[a]) ? d.streetHist[a][d.streetHist[a].length - 1] : null;
        var lb = Array.isArray(d.streetHist[b]) ? d.streetHist[b][d.streetHist[b].length - 1] : null;
        return num(la && la.day, -1e9) - num(lb && lb.day, -1e9);
      });
      districts.slice(0, districts.length - 48).forEach(function (k) { delete d.streetHist[k]; });
    }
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
  /* v2.96 天气按城市与季节演算：同一天广州暴雨、北京寒潮可以并存。
     城市气候只调各天气出现的多少（成都多雾、北京多寒潮、南方夏日
     多暴雨与高温），季节定大盘，种子定具体哪天——同一种子、同一天、
     同一座城，怎么查、快进还是逐日走，结果都一样。明天的天气提前
     定下来，预警才有得应对。 */
  var WX_CITY = {
    '广州': { lat: 23.13, rain: 1.15, storm: 1.2, fog: 0.9, heat: 1.2, cold: 0.4 },
    '深圳': { lat: 22.54, rain: 1.15, storm: 1.25, fog: 0.8, heat: 1.2, cold: 0.35 },
    '上海': { lat: 31.23, rain: 1.1, storm: 0.9, fog: 1.1, heat: 1, cold: 0.8 },
    '北京': { lat: 39.9, rain: 0.6, storm: 0.5, fog: 1.2, heat: 0.9, cold: 1.6 },
    '杭州': { lat: 30.27, rain: 1.25, storm: 0.9, fog: 1.1, heat: 1.1, cold: 0.8 },
    '成都': { lat: 30.66, rain: 1.1, storm: 0.7, fog: 1.8, heat: 0.9, cold: 0.7 }
  };
  function wxCityKey(name) {
    if (name == null) return null;
    if (own(WX_CITY, name)) return name; /* 热路径直查，免正则 */
    var n = String(name).replace(/市$/, '');
    return own(WX_CITY, n) ? n : null;
  }
  /* 只带纬度时认最近的已知城市（地图传当前城市纬度，与按城市名查同口径） */
  function wxCityByLat(lat) {
    var best = null, bd = 1.6;
    Object.keys(WX_CITY).forEach(function (k) {
      var d = Math.abs(WX_CITY[k].lat - lat);
      if (d < bd) { bd = d; best = k; }
    });
    return best;
  }
  function wxSeedOf(opts) {
    if (opts && isFinite(Number(opts.seed))) return Math.round(Number(opts.seed));
    try { if (typeof SIM !== 'undefined' && SIM && isFinite(Number(SIM.seed))) return Math.round(Number(SIM.seed)); } catch (e) {}
    return 0;
  }
  function wxHash01(s) {
    var h = 2166136261 >>> 0;
    for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619) >>> 0; }
    h = Math.imul(h ^ (h >>> 15), 2246822519) >>> 0;
    h = Math.imul(h ^ (h >>> 13), 3266489917) >>> 0;
    h ^= h >>> 16;
    return (h >>> 0) / 4294967296;
  }
  function wxSeasonOf(day) {
    day = wxDay(day, 214);
    var dt = new Date(Date.UTC(2026, 4, 4) + (day - 1) * 864e5); /* 第 1 天 = 2026-05-04 */
    var m = dt.getUTCMonth() + 1;
    return { month: m, season: m >= 3 && m <= 5 ? '春' : m >= 6 && m <= 8 ? '夏' : m >= 9 && m <= 11 ? '秋' : '冬' };
  }
  /* 解析查天气的城市：opts.city 在先，其次 opts.lat 就近认城，
     都没有就用记住的城市（wxCity/wxLat），旧档没有记录回退广州。 */
  function wxResolve(opts, remember) {
    opts = opts || {};
    var d = dynState();
    var city = wxCityKey(opts.city);
    var lat = (opts.lat != null && isFinite(Number(opts.lat)) && Math.abs(Number(opts.lat)) <= 90)
      ? Number(opts.lat) : null;
    /* v2.97 C4 只有真认出的城市才记下来：未知城市名/坏纬度回退
       广州查天气可以，但不许把记住的当前城市冲掉。 */
    var known = !!city;
    if (!city && lat != null) { city = wxCityByLat(lat); known = !!city; }
    if (!city && opts.city == null && lat == null && d) {
      city = wxCityKey(d.wxCity) || (typeof d.wxLat === 'number' ? wxCityByLat(d.wxLat) : null);
      if (lat == null && typeof d.wxLat === 'number') lat = d.wxLat;
    }
    if (!city) city = '广州';
    if (lat == null) lat = (city === '广州' && !(opts.city || (d && d.wxCity))) ? 23.1 : own(WX_CITY, city).lat;
    if (remember && d && known && (opts.city != null || opts.lat != null)) { d.wxCity = city; d.wxLat = lat; }
    return { city: city, lat: lat, profile: own(WX_CITY, city) };
  }
  var _wxCache = {}, _wxCacheN = 0;
  function wxForecast(day, opts) {
    opts = opts || {};
    day = wxDay(day, nowDay() + 1);
    var r = wxResolve(opts, false);
    var seed = wxSeedOf(opts);
    var key = seed + '|' + day + '|' + r.city;
    if (_wxCache[key]) return _wxCache[key];
    var sm = wxSeasonOf(day), m = sm.month, season = sm.season, lat = r.profile.lat, p = r.profile;
    var w;
    if (season === '春') w = { sun: 38, cloud: 28, rain: 20, storm: 3, fog: 5, heat: 2, cold: 4, snow: lat > 36 && m === 3 ? 3 : 0 };
    else if (season === '夏') w = { sun: 30, cloud: 24, rain: 17, storm: 13, fog: 3, heat: 13, cold: 0, snow: 0 };
    else if (season === '秋') w = { sun: 50, cloud: 28, rain: 8, storm: 1, fog: 7, heat: 4, cold: 2, snow: 0 };
    else w = { sun: 36, cloud: 28, rain: 7, storm: 0, fog: 11, heat: 0, cold: 10, snow: lat > 37 ? 16 : lat > 30 ? 6 : lat > 26 ? 2 : 0 };
    w.rain *= p.rain; w.storm *= p.storm; w.fog *= p.fog;
    w.heat *= p.heat * (lat > 38 ? 0.8 : 1);
    w.cold *= p.cold * (lat < 25 ? 0.35 : lat < 29 ? 0.7 : 1);
    var tot = 0, k; for (k in w) tot += w[k];
    var roll = wxHash01(seed + '|wx1|' + day + '|' + r.city) * tot; /* 盐值定版：开局广州大雾与既有口径一致 */
    var keys = ['sun', 'cloud', 'rain', 'storm', 'fog', 'heat', 'cold', 'snow'];
    var out = 'sun';
    for (var i = 0; i < keys.length; i++) { roll -= w[keys[i]] || 0; if (roll <= 0) { out = keys[i]; break; } }
    if (_wxCacheN > 512) { _wxCache = {}; _wxCacheN = 0; }
    _wxCache[key] = out; _wxCacheN++;
    return out;
  }
  var WX_NAME = { sun: '晴', cloud: '多云', rain: '小雨', storm: '暴雨', snow: '雪', fog: '大雾', heat: '高温', cold: '寒潮' };
  Object.freeze(WX_NAME);
  var WX_SEVERE = { storm: 0.06, fog: 0.035, snow: 0.045 }; /* 没应对时约占当日营收的损耗 */
  var WX_EXTREME = { storm: 1, fog: 1, snow: 1, heat: 1, cold: 1 }; /* 要预警、要安排的天气 */
  /* 当天气温：城市纬度与时节定大盘，天气再推一把，同日同城恒定 */
  function wxTempOf(day, city, weather, seed) {
    day = wxDay(day, 214);
    var lat = (own(WX_CITY, city) || WX_CITY['广州']).lat;
    var dt = new Date(Date.UTC(2026, 4, 4) + (day - 1) * 864e5);
    var doy = Math.round((Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()) -
      Date.UTC(dt.getUTCFullYear(), 0, 0)) / 864e5);
    var base = 29 - lat * 0.35 + (8 + lat * 0.12) * Math.cos((doy - 200) / 365 * 2 * Math.PI);
    var adj = own({ sun: 2, cloud: 0, rain: -2, storm: -3, fog: -1, snow: -4, heat: 6, cold: -8 }, weather) || 0;
    var jitter = Math.round((wxHash01(seed + '|temp|' + day + '|' + city) - 0.5) * 4);
    var t = Math.round(base + adj + jitter);
    if (weather === 'heat') t = Math.max(t, 33);
    if (weather === 'cold') t = Math.min(t, Math.round(base) - 6);
    return clamp(t, -18, 42);
  }
  /* ---- 天气唯一口径 ----
     某一天某座城是什么天气，只认 wxOfDay 这一处：提前一天的预警、
     当天的结账、配送拥堵里读的天气、地图画面要画的天气、门店来客
     的城市偏离，都从这里取，同一天同一座城怎么查都一样。
     集成组接线（地图画面在 twin-repo/cityreal.js，不在本文件内）：
     画面选天气时读 DynCity.wxOfDay(day, { city: 当前城市 }).weather，
     高温按晴天光照再加热浪泛白、寒潮按多云转冷色加雾（见 wxVisualPlan）；
     不要再用随机重抽或点按轮换改当天的天气。 */
  function wxOfDay(day, opts) {
    opts = opts || {};
    day = wxDay(day, nowDay());
    var r = wxResolve(opts, true);
    var wx = wxForecast(day, { city: r.city, seed: opts.seed });
    return {
      day: day, weather: wx, name: WX_NAME[wx], city: r.city, lat: r.lat,
      temp: wxTempOf(day, r.city, wx, wxSeedOf(opts)),
      season: wxSeasonOf(day).season,
      severe: !!WX_EXTREME[wx], extreme: !!WX_EXTREME[wx], lossRate: WX_SEVERE[wx] || 0
    };
  }
  function wxToday(opts) { return wxOfDay(nowDay(), opts); }
  /* 未来几天预报：大体准、留偏差——约七成与当天实际一致，
     其余偏到相近的天气（预报小雨、实际多云这类），气温差两度上下。
     预报本身也定死：同一天怎么查都是同一份预报。 */
  var WX_NEAR = { sun: 'cloud', cloud: 'sun', rain: 'cloud', storm: 'rain', fog: 'cloud', snow: 'cold', heat: 'sun', cold: 'cloud' };
  function wxOutlook(fromDay, opts, days) {
    opts = opts || {};
    var start = wxDay(fromDay, nowDay() + 1);
    var n = clamp(Math.round(num(days, 3)), 1, 7);
    var r = wxResolve(opts, false), seed = wxSeedOf(opts), out = [];
    for (var i = 0; i < n; i++) {
      var day = start + i;
      var actual = wxForecast(day, { city: r.city, seed: opts.seed });
      var hit = wxHash01(seed + '|outlook|' + day + '|' + r.city) < 0.72;
      var fc = hit ? actual : WX_NEAR[actual];
      var temp = wxTempOf(day, r.city, actual, seed) +
        Math.round((wxHash01(seed + '|outlookT|' + day + '|' + r.city) - 0.5) * 4);
      out.push({ day: day, city: r.city, weather: fc, name: WX_NAME[fc], temp: clamp(temp, -18, 42),
        extreme: !!WX_EXTREME[fc], hit: hit });
    }
    return out;
  }
  /* 经营影响一句话：方向与幅度都读 WX_OPS，与经营侧系数同源 */
  function wxImpactText(weather) {
    var o = wxOpsFactors(weather), parts = [];
    function pct(v, label) {
      var d = Math.round((v - 1) * 100);
      if (d !== 0) parts.push(label + (d > 0 ? '约 +' : '约 ') + d + '%');
    }
    pct(o.dine, '到店来客'); pct(o.takeout, '外卖单量');
    if (weather === 'heat') { pct(o.drink, '饮品冰品'); pct(o.util, '水电费'); pct(o.nightPed, '夜市人流'); }
    else if (weather === 'cold' || weather === 'snow') { pct(o.hotpot, '火锅汤品'); pct(o.nightPed, '夜市人流'); pct(o.util, '水电费'); }
    else if (weather === 'storm' || weather === 'fog') { pct(o.timeout, '配送超时风险'); }
    return parts.length ? parts.join(' · ') : '到店与外卖都平稳';
  }
  /* 一座城某天的天气账：暴雨/大雾/雪按营收比例算损耗（食材损耗、
     临时用工、超时退款），高温/寒潮算多出来的水电费（空调/取暖全开，
     平日水电约占营收 6%，多出的部分按 WX_OPS.util 折算，单店封顶）。
     结账与预警共用这一处，不各算各的。 */
  function wxCityLoss(day, city, stores) {
    /* 不记住城市：结账逐城查不能把面板的当前城市改掉 */
    var c = wxCityKey(city) || '广州';
    var wx = wxForecast(day, { city: c });
    var w = { city: c, weather: wx, name: WX_NAME[wx], extreme: !!WX_EXTREME[wx],
      temp: wxTempOf(day, c, wx, wxSeedOf(null)) };
    var list = (stores || openStores()).filter(function (s) {
      return (wxCityKey(s && s.city) || '广州') === w.city;
    });
    var rev = list.reduce(function (a, s) { return a + Math.max(0, num(s.revenue, 0)); }, 0);
    var baseLoss = 0;
    if (WX_SEVERE[w.weather]) baseLoss = Math.round(rev * WX_SEVERE[w.weather]);
    else if (w.weather === 'heat' || w.weather === 'cold') {
      var utilMul = wxOpsFactors(w.weather).util - 1;
      baseLoss = Math.round(list.reduce(function (a, s) {
        return a + Math.min(220, Math.max(0, num(s.revenue, 0)) * 0.06 * utilMul);
      }, 0));
    }
    return { day: day, city: w.city, weather: w.weather, name: w.name, temp: w.temp,
      extreme: w.extreme, stores: list.length, rev: Math.round(rev), baseLoss: baseLoss };
  }
  /* 预警：查的是 forDay（默认明天）某座城的天气；不极端返回 null。
     没指定城市时按记住的城市（与 wxOfDay 同口径）。 */
  function wxWarning(forDay, opts) {
    opts = opts || {};
    var day = wxDay(forDay, nowDay() + 1);
    var w = wxOfDay(day, opts);
    if (!w.extreme) return null;
    var loss = wxCityLoss(day, w.city);
    var baseLoss = loss.baseLoss;
    var tail = { storm: '，外卖单会涌进来，路上也慢', fog: '，能见度低，骑手跑不快',
      snow: '，路滑难行', heat: '，饮品冰品会卖爆，空调电费也跟着涨',
      cold: '，火锅汤品会卖爆，夜市街区人会少' }[w.weather] || '';
    /* v2.97 C7 只在真的是明天/今天时那么说，其余日子报月日。 */
    var dt = dateOfDay(day);
    var when = day === nowDay() + 1 ? '明天' : day === nowDay() ? '今天'
      : (dt.getUTCMonth() + 1) + '月' + dt.getUTCDate() + '日';
    return {
      forDay: day, weather: w.weather, name: w.name, city: w.city, temp: w.temp,
      level: w.weather === 'storm' ? 'alert' : 'warn', baseLoss: baseLoss,
      title: when + w.city + w.name + tail,
      text: baseLoss > 0
        ? '不提前安排，' + (w.weather === 'heat' || w.weather === 'cold'
            ? '多出来的水电费约 ¥' : '食材损耗、临时用工和超时退款约要多花 ¥') + baseLoss.toLocaleString() + '。'
        : '提前安排骑手和备货，能少些手忙脚乱。'
    };
  }
  var WX_ACTIONS = {
    rider: { name: '给骑手加补贴', perStore: 90, lossMul: 0.62, riderSpeedMul: 1.12, note: '雨天也有人愿意多跑几单' },
    stock: { name: '提前备货', perStore: 140, lossMul: 0.72, riderSpeedMul: 1, note: '爆单时厨房不断档' },
    hours: { name: '调整营业安排', perStore: 50, lossMul: 0.82, riderSpeedMul: 1, note: '人手往高峰挪，低峰少留人' }
  };
  Object.keys(WX_ACTIONS).forEach(function (k) { Object.freeze(own(WX_ACTIONS, k)); });
  Object.freeze(WX_ACTIONS);
  function wxPrepOf(forDay) {
    var d = dynState(); if (!d) return null;
    var p = d.wxPrep[String(Math.round(num(forDay, nowDay() + 1)))];
    return isObj(p) ? p : null;
  }
  /* 应对后的真实系数：损失打几折、骑手快几成。没应对就是 1。 */
  function wxPrepFactors(forDay) {
    /* v2.97 C3 不指定日子时只读今天生效的安排：明天的骑手补贴
       不提速今天的配送预计（地图预计与配送本体同口径）。 */
    var p = forDay != null ? wxPrepOf(forDay) : wxPrepOf(nowDay());
    var lossMul = 1, speed = 1;
    if (p && isObj(p.actions)) Object.keys(p.actions).forEach(function (k) {
      if (own(WX_ACTIONS, k)) { lossMul *= own(WX_ACTIONS, k).lossMul; speed *= own(WX_ACTIONS, k).riderSpeedMul; }
    });
    return { lossMul: +clamp(lossMul, 0.35, 1).toFixed(3), riderSpeedMul: +clamp(speed, 1, 1.25).toFixed(3),
      spent: p ? Math.max(0, Math.round(num(p.spent, 0))) : 0 };
  }
  /* 花真钱应对：按在营门店数收费，走公司现金账；同一项同一天只安排一次。 */
  function wxRespond(action, opts) {
    opts = opts || {};
    var d = dynState(); var G = gameRef();
    var def = own(WX_ACTIONS, action);
    if (!d || !G || !def) return { ok: false, reason: '这项安排现在做不了。' };
    var forDay = Math.round(num(opts.forDay, nowDay() + 1));
    if (forDay < nowDay()) return { ok: false, reason: '那天的天气已经过去了。' };
    /* v2.97 C3 只安排今天/明天：远期安排的记号会被老键回收，
       花的钱就白花了，索性不收。 */
    if (forDay > nowDay() + 1) return { ok: false, reason: '天气安排只能提前一天，明天再安排也不迟。' };
    if (d.settled[String(forDay)]) return { ok: false, reason: '那天的账已经结了。' };
    /* 指定城市看那座城，没指定时任一门店城市极端都值得安排 */
    var anyExtreme = wxOfDay(forDay, opts).extreme;
    if (!anyExtreme && opts.city == null && opts.lat == null) {
      var seen = {};
      openStores().forEach(function (s) {
        var c = wxCityKey(s && s.city) || '广州';
        if (!seen[c]) { seen[c] = 1; if (wxOfDay(forDay, { city: c }).extreme) anyExtreme = true; }
      });
    }
    if (!anyExtreme) return { ok: false, reason: '那天天气不严重，不用额外花钱。' };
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
  /* 极端天气当天结账：各座城按自己的天气算账、汇总一次扣——暴雨
     大雾下雪扣损耗（食材损耗、临时用工、超时退款），高温寒潮扣多
     出来的水电费；提前安排过的按系数少扣。同一天只结一次，现金
     不够时扣到账上有的为止，差额记在日志里不假装付清。 */
  function wxSettle(day, opts) {
    opts = opts || {};
    var d = dynState(); var G = gameRef();
    day = Math.round(num(day, nowDay()));
    if (!d || !G || d.settled[String(day)]) return null;
    var stores = openStores();
    var cities = {};
    stores.forEach(function (s) { cities[wxCityKey(s && s.city) || '广州'] = 1; });
    if (!Object.keys(cities).length) cities[wxResolve(opts, false).city] = 1;
    var parts = Object.keys(cities).map(function (c) { return wxCityLoss(day, c, stores); });
    var baseLoss = parts.reduce(function (a, p) { return a + p.baseLoss; }, 0);
    var home = wxOfDay(day, opts);
    if (baseLoss <= 0) {
      d.settled[String(day)] = { day: day, weather: home.weather, name: home.name, city: home.city, charged: 0 };
      return null;
    }
    var f = wxPrepFactors(day);
    var due = Math.round(baseLoss * f.lossMul);
    var worst = parts.slice().sort(function (a, b) { return b.baseLoss - a.baseLoss; })[0];
    var why = parts.filter(function (p) { return p.baseLoss > 0; }).map(function (p) {
      return p.city + p.name + (p.weather === 'heat' || p.weather === 'cold' ? '多出的水电费' : '损耗');
    }).join('、') + '（食材损耗、临时用工、超时退款与水电费）';
    var charged = 0;
    if (due > 0 && G.mut && G.mut.money && typeof G.mut.money.spend === 'function') {
      if (G.mut.money.spend(due, why)) charged = due;
      else {
        var cash = (G.sel && typeof G.sel.cash === 'function') ? G.sel.cash() : 0;
        if (cash > 0 && G.mut.money.spend(cash, why)) charged = cash;
      }
    }
    var rec = { day: day, weather: home.weather, name: home.name, city: home.city,
                worstCity: worst.city, worstWeather: worst.weather, worstName: worst.name,
                cities: parts, baseLoss: baseLoss, prepSpent: f.spent,
                charged: charged, unpaid: due - charged, avoided: baseLoss - due };
    d.settled[String(day)] = rec;
    d.wxLog.unshift(rec); while (d.wxLog.length > 30) d.wxLog.pop();
    return rec;
  }

  /* ---- v2.96 门店天气系数（经营侧单一出口） ----
     全国大盘的天气压制已在来客大盘里（晴天为 1、坏天气打折），这里
     只补两截没算过的：一是这座城与广州的天气差（广州晴、北京寒潮，
     北京店来客再少一截；各城同天气时为 1，不重复压），二是品类
     （高温天饮品冰品卖爆、寒潮天火锅汤品卖爆，按门店业态里这类
     生意的占比折算到整店来客）。两截封顶合并 0.8–1.2，晴/多云
     且各城无差时恒为 1。来客两条路（sim expectedTraffic 与顾客
     需求基数）乘同一个值、互斥不叠乘。结果按天/城/业态缓存，
     快进逐店查表不重算天气。 */
  var _wxStoreCache = {}, _wxStoreCacheN = 0;
  function wxStorePartsRaw(store, day) {
    day = Math.round(num(day, nowDay()));
    var city = wxCityKey(store && store.city) || '广州';
    var kind = (store && typeof store.kind === 'string') ? store.kind : '';
    var seed = wxSeedOf(null);
    var key = seed + '|' + day + '|' + city + '|' + kind;
    if (_wxStoreCache[key]) return _wxStoreCache[key];
    var wxCity = wxForecast(day, { city: city });
    var wxRef = city === '广州' ? wxCity : wxForecast(day, { city: '广州' });
    var ops = wxOpsFactors(wxCity), ref = wxOpsFactors(wxRef);
    /* 比广州天气差：全额少一截；比广州天气好：只给三成相对优势
       （晴天城市是回到常态，不是凭空多一成客人）。 */
    var dineRaw = ops.dine / ref.dine;
    var dineRatio = clamp(dineRaw > 1 ? 1 + (dineRaw - 1) * 0.3 : dineRaw, 0.82, 1.05);
    var takeRaw = ops.takeout / ref.takeout;
    var takeoutRatio = clamp(takeRaw < 1 ? 1 + (takeRaw - 1) * 0.3 : takeRaw, 0.9, 1.3);
    var catF = 1;
    if (wxCity === 'heat' || wxCity === 'cold') {
      var drinkShare = /茶饮|咖啡|饮品|甜品|烘焙/.test(kind) ? 0.5 : /火锅|汤/.test(kind) ? 0.05 : 0.15;
      var hotpotShare = /火锅|汤|串串|麻辣烫/.test(kind) ? 0.55 : /茶饮|咖啡|饮品|甜品|烘焙/.test(kind) ? 0.03 : 0.12;
      catF = 1 + (ops.drink - 1) * drinkShare + (ops.hotpot - 1) * hotpotShare;
    }
    var parts = { city: city, weather: wxCity, name: WX_NAME[wxCity],
      factor: +clamp(dineRatio * catF, 0.8, 1.2).toFixed(4),
      dineRatio: +dineRatio.toFixed(4), catFactor: +clamp(catF, 0.9, 1.2).toFixed(4),
      takeoutFactor: +takeoutRatio.toFixed(4) };
    if (_wxStoreCacheN > 1024) { _wxStoreCache = {}; _wxStoreCacheN = 0; }
    _wxStoreCache[key] = parts; _wxStoreCacheN++;
    return parts;
  }
  /* v2.97 C4 对外返回副本：调用方改写不许毒化缓存；内部读数
     走 Raw 不拷贝，快进热路径不付拷贝钱。 */
  function wxStoreParts(store, day) { return Object.assign({}, wxStorePartsRaw(store, day)); }
  function wxStoreFactor(store, day) { return wxStorePartsRaw(store, day).factor; }
  /* 外卖单量的城市偏离：全国雨天外卖加成已在配送分流里，这里只补
     这座城比广州更差/更好天气的那一截。 */
  function wxTakeoutFactor(store, day) { return wxStorePartsRaw(store, day).takeoutFactor; }

  /* ---- v2.96 极端天气进城里消息：预警 → 当日 → 复盘 ----
     与城里的动静同一条消息流（feedAdd「城里消息」），复盘同时记入
     企业大事。每天每阶段只报影响最大的一座城，不刷屏；同一件事
     只报一次（去重记号随存档走，旧档懒补齐）。 */
  function wxNewsTick(today) {
    var d = dynState(); if (!d) return null;
    today = wxDay(today, nowDay());
    if (today > nowDay() + 1) today = nowDay() + 1;
    /* v2.97 C5 未来记号是串档/坏档，先清掉再发，免得真预警被
       一条假记号永久挡住。 */
    Object.keys(d.v296.news).forEach(function (k) {
      if (num(d.v296.news[k], 0) > today + 1) delete d.v296.news[k];
    });
    var stores = openStores();
    var cities = {};
    stores.forEach(function (s) { cities[wxCityKey(s && s.city) || '广州'] = 1; });
    var cityList = Object.keys(cities);
    if (!cityList.length) return null;
    var sent = [];
    function feed(key, text) {
      if (d.v296.news[key] != null) return false;
      d.v296.news[key] = today;
      try { if (typeof feedAdd === 'function') feedAdd('城里消息', text); } catch (e) {}
      sent.push(text);
      return true;
    }
    function worst(day) {
      var parts = cityList.map(function (c) { return wxCityLoss(day, c, stores); })
        .filter(function (p) { return p.extreme; })
        .sort(function (a, b) { return b.baseLoss - a.baseLoss; });
      return parts[0] || null;
    }
    /* 预警：明天有极端天气 */
    var wm = worst(today + 1);
    if (wm) {
      feed('warn|' + (today + 1) + '|' + wm.city,
        '气象台说明天' + wm.city + wm.name + '（约 ' + wm.temp + '°C）：' + wxImpactText(wm.weather) +
        '。提前安排骑手、备货和人手，能少花冤枉钱。');
    }
    /* 当日：今天正赶上 */
    var td = worst(today);
    if (td) {
      feed('today|' + today + '|' + td.city,
        '今天' + td.city + td.name + '（' + td.temp + '°C）：' + wxImpactText(td.weather) +
        '。店里已经按这个节奏在跑了。');
    }
    /* 复盘：昨天的账结完了 */
    var rec = d.settled[String(today - 1)];
    if (isObj(rec) && num(rec.baseLoss, 0) > 0) {
      var label = (rec.worstCity || rec.city || '') + (rec.worstName || rec.name || '坏天气');
      var detail = '昨天' + label + '的账结完了：多花了 ¥' + Math.max(0, Math.round(num(rec.charged, 0))).toLocaleString() +
        (num(rec.avoided, 0) > 0 ? '，提前安排省下约 ¥' + Math.round(num(rec.avoided, 0)).toLocaleString() : '，这次没提前安排') +
        (num(rec.unpaid, 0) > 0 ? '，还有 ¥' + Math.round(num(rec.unpaid, 0)).toLocaleString() + ' 现金不够没付清' : '') + '。';
      if (feed('review|' + (today - 1), detail)) {
        try {
          if (typeof histRecord === 'function') {
            histRecord('经营', label + '复盘', detail, -Math.max(0, Math.round(num(rec.charged, 0))));
          }
        } catch (e) {}
      }
    }
    /* 去重记号只留近 60 天，总数封顶（坏档塞再多也不涨档） */
    Object.keys(d.v296.news).forEach(function (k) {
      if (num(d.v296.news[k], 0) < today - 60) delete d.v296.news[k];
    });
    var newsKeys = Object.keys(d.v296.news);
    if (newsKeys.length > 200) {
      newsKeys.sort(function (a, b) { return num(d.v296.news[b], 0) - num(d.v296.news[a], 0); });
      newsKeys.slice(200).forEach(function (k) { delete d.v296.news[k]; });
    }
    return sent;
  }

  /* ---- v2.96 天气卡：今日天气 + 未来三日预报 + 经营影响 ----
     城市页、地图面板共用这一张；文案只写游戏世界的事。 */
  function wxCardHTML(opts) {
    opts = opts || {};
    var day = wxDay(opts.day, nowDay());
    var w = wxOfDay(day, opts);
    var out = wxOutlook(day + 1, { city: w.city }, 3);
    /* v2.97 C7 不是今天就报月日，不冒充今日天气。 */
    var dt0 = dateOfDay(day);
    var dayLabel = day === nowDay() ? '今日天气'
      : (dt0.getUTCMonth() + 1) + '月' + dt0.getUTCDate() + '日天气';
    var html = '<div class="dyn-wxcard"><h4>' + dayLabel + ' · ' + esc(w.city) + ' ' + esc(w.name) +
      ' ' + w.temp + '°C</h4><p>' + esc(wxImpactText(w.weather)) + '。</p>';
    html += '<p>未来三日：' + out.map(function (o) {
      var dt = dateOfDay(o.day);
      return (dt.getUTCMonth() + 1) + '月' + dt.getUTCDate() + '日 ' + esc(o.name) + ' 约' + o.temp + '°C' +
        (o.extreme ? '（要提前安排）' : '');
    }).join('；') + '。预报大体准，偶尔会偏一档。</p></div>';
    return html;
  }
  /* 门店页一行：这家店所在城市今天什么天气、对生意什么影响 */
  function wxStoreLine(store, day) {
    day = wxDay(day, nowDay());
    var w = wxOfDay(day, { city: wxCityKey(store && store.city) || '广州' });
    var dt = dateOfDay(day);
    var dayLabel = day === nowDay() ? '今日天气'
      : (dt.getUTCMonth() + 1) + '月' + dt.getUTCDate() + '日天气';
    return dayLabel + ' · ' + w.city + ' ' + w.name + ' ' + w.temp + '°C：' + wxImpactText(w.weather) + '。';
  }
  /* ---- v2.96 地图天气画面编排：雨幕/雾/光照沿既有图层 ----
     集成组按返回值给既有图层上色定密度：rainCurtain 喂雨幕层、
     fog 喂远景雾、lightMul 喂天空与建筑光照、heatHaze 喂高温泛白、
     coldTint 喂寒潮冷色。密度随细节预算只降不升、全部封顶，
     不新增图层请求。
     v2.98 高温/寒潮两档细化（只定色定强度，不动经营系数）：高温
     雾比晴天更薄、天空偏暖（warmth 正），寒潮雾更厚、天空偏冷灰
     （warmth 负）；晴天与坏天气值回退晴天，数值与从前一字不差。
     各图层的波光/反光/亮窗细化在 mapRenderPlan 各子项里已含天气，
     这里只作总览定色，勿与子项强度叠乘。 */
  function wxVisualPlan(o) {
    o = o || {};
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var dark = clamp(num(o.dark, 0), 0, 1);
    var rain = { sun: 0, cloud: 0, rain: 0.45, storm: 1, snow: 0.35, fog: 0.08, heat: 0, cold: 0 }[wx];
    var fog = wxOpsFactors(wx).fog;
    var fogAdj = wx === 'heat' ? -0.05 : wx === 'cold' ? 0.05 : 0;
    return { weather: wx, name: WX_NAME[wx],
      rainCurtain: +clamp(rain * scale, 0, 1).toFixed(3),
      rainStreaks: Math.floor(1400 * scale * rain),
      fogStrength: +clamp((0.12 + fog * 0.8 + fogAdj) * (1 - dark * 0.25), 0.05, 0.95).toFixed(3),
      lightMul: +clamp({ sun: 1, cloud: 0.92, rain: 0.78, storm: 0.62, snow: 0.88, fog: 0.8, heat: 1.08, cold: 0.9 }[wx] * (1 - dark * 0.55), 0.25, 1.1).toFixed(3),
      warmth: wx === 'heat' ? 0.6 : wx === 'cold' ? -0.6 : 0,
      heatHaze: wx === 'heat' ? +clamp(0.55 * scale, 0, 0.6).toFixed(3) : 0,
      coldTint: wx === 'cold' || wx === 'snow' ? 0.5 : 0,
      wetGround: wx === 'rain' || wx === 'storm' ? 0.85 : wx === 'snow' ? 0.4 : 0 };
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
    /* v2.97 C5 节日装饰记号只留今年与去年：每年六个节日，
       不回收会随年份线性涨档。 */
    var year = dateOfDay(today).getUTCFullYear();
    /* v3.01 C4 装饰记号只认六个真节日近三年：假节日名/远未来
       年份是坏档塞的，不回收会随塞入量线性涨档。 */
    var festNames = {};
    FESTIVALS.forEach(function (f) { festNames[f.name] = 1; });
    Object.keys(d.v244.fest.decor).forEach(function (k) {
      var m = /^(.+)-(\d{4})$/.exec(k);
      var y = m ? Number(m[2]) : NaN;
      if (!m || !own(festNames, m[1]) || y < year - 1 || y > year + 1) delete d.v244.fest.decor[k];
    });
    /* v3.01 C4 街区走势坏条目回收：非数组/原型键删掉，超长
       一次截到保留窗（此前只有被记到的街区才截，坏档塞的
       超长走势会一直随存档走）。 */
    Object.keys(d.streetHist).forEach(function (k) {
      if (k === '__proto__' || k === 'constructor' || k === 'prototype' ||
          !Array.isArray(d.streetHist[k])) delete d.streetHist[k];
      else if (d.streetHist[k].length > HIST_CAP) {
        d.streetHist[k].splice(0, d.streetHist[k].length - HIST_CAP);
      }
    });
  }

  /* ---- 日推进：记繁荣度、收轨迹、结天气账（按 day 去重，快进只补近三天账） ---- */
  function dynDayTick(today) {
    var d = dynState(); if (!d) return null;
    today = wxDay(today, nowDay());
    if (today > nowDay() + 1) today = nowDay() + 1;
    /* v2.97 C5 日推进单调：时钟回退直接无操作，不许先回收再
       返回——回收会删掉未来结账记号，时钟再走回来就重复扣。
       lastDay 荒谬地远在未来是坏档，清掉自愈。 */
    if (d.lastDay != null && d.lastDay > today + 30) d.lastDay = null;
    if (d.lastDay != null && today <= d.lastDay) return d;
    pruneDayKeys(d, today);
    var from = d.lastDay == null ? today : d.lastDay + 1;
    for (var day = Math.max(from, today - 2); day <= today; day++) { wxSettle(day); lightSettle(day); }
    wxNewsTick(today); /* v2.96 极端天气预警/当日/复盘进城里消息 */
    /* 繁荣度只记今天的真实门店面貌，过去的日子不补编 */
    var groups = {};
    openStores().forEach(function (s) {
      var key = (s.city || '') + (s.zone ? '·' + s.zone : '');
      if (!key || key === '__proto__' || key === 'constructor' || key === 'prototype') return;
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

  function dateOfDay(day) { return new Date(Date.UTC(2026, 4, 4) + (wxDay(day, nowDay()) - 1) * 864e5); }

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
    /* 布置完立刻生效：清掉经营侧按小时缓存的节日/灯光系数。 */
    try { if (typeof SIM !== 'undefined' && SIM) SIM._dynFlowKey = null; } catch (e) {}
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
    var fest = o.festival !== undefined ? (festFlagOf(o.festival) ? (o.festival === true ? {} : o.festival) : null) : festivalOf(day);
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
    /* v2.97 C2 关灯过日结再开灯不许白嫖：今晚若已按不开灯结过
       （scene 为空的记号），重新开灯当场补结今晚电费，只扣一次；
       已付过电费的记号不动，反复开关不重复扣。 */
    if (mode !== 'off' && lightOnTonight(nowDay())) {
      var rec = d.v244.light.charged[String(nowDay())];
      if (rec && !rec.scene) {
        delete d.v244.light.charged[String(nowDay())];
        lightSettle(nowDay());
      }
    }
    try { if (typeof SIM !== 'undefined' && SIM) SIM._dynFlowKey = null; } catch (e) {}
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
    var wx = own(WX_NAME, o.weather) ? o.weather : wxOfDay(day, o).weather;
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
        impact: '到店客流约为平时的 ' + env.dine + ' 倍，外卖约为 ' + env.takeout + ' 倍' +
          (wx === 'heat' ? '，饮品冰品约为 ' + env.drink + ' 倍，水电费约为 ' + env.util + ' 倍' :
           wx === 'cold' || wx === 'snow' ? '，火锅汤品约为 ' + env.hotpot + ' 倍，夜市人流约为 ' + env.nightPed + ' 倍' : '') }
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
    var html = '<div class="dyn-panel">' + overviewHTML(o) + daylightHTML(o) + mapLayerHTML(o);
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
    html += '<div class="dyn-sec">' + wxCardHTML(o) + '</div>';
    html += '<div class="dyn-sec"><h4>明天天气</h4>';
    if (!warn) html += '<p>明天' + wxOfDay(nowDay() + 1, o).name + '，不用额外安排。</p>';
    else {
      var prep = wxPrepOf(warn.forDay);
      html += '<p>' + esc(warn.title) + '。' + esc(warn.text) + '</p>';
      html += Object.keys(WX_ACTIONS).map(function (k) {
        var def = own(WX_ACTIONS, k);
        var done = prep && prep.actions && prep.actions[k];
        var cost = def.perStore * Math.max(1, openStores().length);
        return '<p><button data-dyn-wx="' + k + '"' + (done ? ' disabled' : '') + '>' +
          (done ? def.name + '已安排' : def.name + ' ¥' + cost.toLocaleString()) + '</button> ' + def.note + '。</p>';
      }).join('');
    }
    html += landmarkLabelHTML(o);
    var lastWx = (dynState() || { wxLog: [] }).wxLog.filter(function (x) { return isObj(x); })[0];
    if (lastWx) {
      var chargedTxt = Math.max(0, Math.round(num(lastWx.charged, 0))).toLocaleString();
      var avoidedN = Math.max(0, Math.round(num(lastWx.avoided, 0)));
      html += '<p>上回' + esc((lastWx.worstCity || '') + (lastWx.worstName || lastWx.name || '坏天气')) + '：多花了 ¥' + chargedTxt +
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
      var lmLabelBtn = t && t.closest ? t.closest('[data-dyn-lm-label]') : null;
      var lmSeenBtn = t && t.closest ? t.closest('[data-dyn-lm-seen]') : null;
      var daylightBtn = t && t.closest ? t.closest('[data-dyn-daylight]') : null;
      var layerBtn = t && t.closest ? t.closest('[data-dyn-layer]') : null;
      if (layerBtn && !layerBtn.disabled) {
        mapLayerToggle(layerBtn.getAttribute('data-dyn-layer'));
        if (typeof opts.onLayer === 'function') opts.onLayer(mapLayerPlan(opts));
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (daylightBtn && !daylightBtn.disabled) {
        daylightPreviewSet(daylightBtn.getAttribute('data-dyn-daylight'));
        if (typeof opts.onDaylight === 'function') opts.onDaylight(daylightPreviewPlan(opts), daylightPreviewMode());
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (lmSeenBtn && !lmSeenBtn.disabled) {
        landmarkSeenToggle(lmSeenBtn.getAttribute('data-dyn-lm-seen'));
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (lmLabelBtn && !lmLabelBtn.disabled) {
        landmarkLabelSet(lmLabelBtn.getAttribute('data-dyn-lm-label'));
        try { if (typeof window !== 'undefined' && window.LANDMARKS && window.LANDMARKS.refreshLabels) window.LANDMARKS.refreshLabels(); } catch (e) {}
        if (typeof opts.rerender === 'function') opts.rerender();
      } else if (lightBtn && !lightBtn.disabled) {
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
     白天蓝灰反光随高度与朝向散列分档，夜间亮窗率随繁荣度（有人气才亮）。
     v2.98 高温日照强、玻璃反光提一档；寒潮天光冷灰、建筑反光降一档，
     入夜亮着的窗里暖光占比更高（屋里开着暖气灯火更暖），亮窗率本身
     不动。晴天与坏天气值回退晴天，数值不变。 */
  function facadePlan(o) {
    o = o || {};
    var height = clamp(num(o.height, 18), 3, 320);
    var kind = o.kind || 'resi';
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var glass = kind === 'office' || kind === 'hotel' || kind === 'landmark' || height >= 90;
    var floors = Math.max(1, Math.round(height / 3.1));
    var colsPer10m = glass ? 3.2 : 2.1;
    var reflectAdj = wx === 'heat' ? 0.05 : wx === 'cold' ? -0.12 : 0;
    var reflect = clamp((glass ? 0.62 : 0.34) + hash01(o.id, 'refl') * 0.22 + Math.min(0.12, height / 900) - dark * 0.38 + reflectAdj * (1 - dark * 0.5), 0.04, 0.92);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100) / 100;
    return { kind: kind, height: height, floors: floors, glass: glass,
      windowRows: Math.max(1, Math.round(floors * scale)),
      colsPer10m: r3(colsPer10m * (0.7 + 0.3 * scale)),
      mullionSpacingM: r3(10 / colsPer10m),
      reflect: r3(reflect),
      glassTone: dark > 0.5 ? (glass ? '#2E4A63' : '#33465C')
        : wx === 'heat' ? (glass ? '#8FB8D4' : '#B4C6CE')
        : wx === 'cold' ? (glass ? '#7496AE' : '#9DB0BC')
        : (glass ? '#7FA8C4' : '#A8BCC9'),
      frameTone: dark > 0.5 ? '#1E2A38' : '#E8E6DE',
      litRatio: r3(dark * clamp(0.18 + prosperity * 0.5 + hash01(o.id, 'lit') * 0.14, 0, 0.85)),
      litWarmShare: wx === 'cold' ? 0.78 : wx === 'heat' ? 0.48 : 0.55,
      litTone: wx === 'cold' ? '#FFC978' : '#FFD98A',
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
     与路缘石分开两档；夜间标线靠反光提亮，拥堵不压暗标线（看得清）。
     v2.98 高温日头毒，标线反光提亮一档、泛暖白；寒潮标线照旧。 */
  function roadDetailPlan(o) {
    o = o || {};
    var kind = o.kind || 'major';
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var zoom = clamp(num(o.zoom, 14), 10, 18);
    var near = clamp((zoom - 12.8) / 2.2, 0, 1);
    var major = kind === 'major' || kind === 'highway';
    return { kind: kind,
      asphaltTone: dark > 0.5 ? '#2B3138' : (major ? '#8B9096' : '#A8ADB2'),
      laneDash: major, dashLenM: 3, dashGapM: 4.5,
      markingOpacity: r3(clamp((0.35 + 0.6 * near) * (1 + dark * 0.12) + (wx === 'heat' ? 0.08 * (1 - dark) : 0), 0, 0.98)),
      markingTone: dark > 0.5 ? '#F2E9C8' : wx === 'heat' ? '#FFF6DE' : '#FFFFFF',
      edgeLine: true, crosswalk: major && zoom >= 13.6,
      sidewalkTone: dark > 0.5 ? '#3A434D' : '#D8D2C4',
      curbTone: dark > 0.5 ? '#2E3742' : '#B9B2A2',
      sidewalkWidthM: major ? 4.5 : 2.6 };
  }
  /* ③ 江面与桥梁：波光随日照强、阴雨雾弱，夜间转两岸灯倒影；
     拉索级数随跨长（4–9 级台阶逼近斜线，与 v2.34 桥梁同做法）。
     v2.98 高温江面波光更刺眼：glint 是波光亮度（晴天与 sparkle
     同值、高温高一截、寒潮低一截），sparkle 与波光点数仍封顶
     不超预算——只提亮度，不多画点。 */
  function riverPlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var wxMul = { sun: 1, cloud: 0.62, rain: 0.3, storm: 0.18, snow: 0.4, fog: 0.22, heat: 1.18, cold: 0.42 }[wx];
    var span = clamp(num(o.spanM, 220), 40, 900);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    return { waterTone: dark > 0.5 ? '#0F2C47' : wx === 'heat' ? '#4FA3C4' : wx === 'cold' ? '#3E7396' : '#478FB5',
      sparkle: r3(clamp((1 - dark) * wxMul, 0, 1)),
      glint: r3(clamp((1 - dark) * wxMul, 0, 1.18)),
      sparkleTone: wx === 'heat' ? '#FFF3D6' : wx === 'cold' ? '#D8E4EC' : '#FFFFFF',
      sparklePoints: Math.floor(DETAIL_CAPS.sparklePoints * scale * clamp((1 - dark) * wxMul, 0, 1)),
      reflection: r3(clamp(0.25 + dark * 0.55 + (wx === 'rain' || wx === 'storm' ? 0.12 : 0), 0, 0.95)),
      cableTiers: clamp(Math.round(span / 55) + 2, 4, 9),
      cableTone: dark > 0.5 ? '#E8C98A' : '#EDEFF0',
      cableGlow: r3(dark * 0.7),
      towerHeightM: Math.round(clamp(span * 0.22, 26, 120)) };
  }
  /* ④ 天空与远景雾：清晨/黄昏暖一档、正午通透蓝、夜间深蓝；
     雨雾天雾更浓、远景楼群更淡，晴天只留一层薄雾托天际线。
     v2.98 高温天空更透亮偏暖、雾更薄、远景楼群更实；寒潮天空
     偏冷灰、雾增厚、远景更淡。夜里天空照旧，只留雾的厚薄差。
     晴天与坏天气值回退晴天，数值不变。
     v3.01 C3 时段如实回报：此前 hour 过通用钳制 r3（上限 9），
     正午与夜里都被压成 9 点，集成组按 hour 定光照会错位。 */
  function atmospherePlan(o) {
    o = o || {};
    var hour = ((num(o.hour, 12) % 24) + 24) % 24;
    var dark = o.dark != null ? clamp(num(o.dark, 0), 0, 1)
      : (hour >= 19 || hour < 5.5 ? 1 : hour >= 17.5 || hour < 7 ? 0.45 : 0);
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var warm = (hour >= 6 && hour < 8.5) || (hour >= 16.5 && hour < 19) ? 1 : 0;
    var fogBase = { sun: 0.32, cloud: 0.45, rain: 0.62, storm: 0.72, snow: 0.58, fog: 0.92, heat: 0.2, cold: 0.56 }[wx];
    var sky = dark > 0.6 ? '#0B1626'
      : wx === 'heat' ? (warm ? '#8FC4E8' : '#74BCEC')
      : wx === 'cold' ? (warm ? '#93AEC2' : '#7E9DB4')
      : warm ? '#7FB2DE' : '#5FA8E6';
    var horizon = dark > 0.6 ? '#16283E'
      : wx === 'heat' ? (warm ? '#F6D9A8' : '#F6E3BE')
      : wx === 'cold' ? (warm ? '#D8D2C2' : '#CBD8DF')
      : warm ? '#F0D3A8' : '#D9E8F2';
    var fogTone = dark > 0.6 ? '#132238'
      : wx === 'heat' ? '#EFE0C2'
      : wx === 'cold' ? '#C3D0D8'
      : warm ? '#EBC9A0' : '#D3E2EC';
    return { hour: +hour.toFixed(3), dark: dark, warm: warm, weather: wx,
      skyTone: sky,
      horizonTone: horizon,
      fogTone: fogTone,
      fogStrength: r3(clamp(fogBase * (1 - dark * 0.25), 0.1, 0.95)),
      skylineOpacity: r3(clamp(0.46 - fogBase * 0.22, 0.14, 0.46)),
      atmosphereBlend: r3(clamp(0.62 - dark * 0.3 - (wx === 'fog' ? 0.18 : 0)
        + (wx === 'heat' ? 0.04 * (1 - dark) : wx === 'cold' ? -0.06 * (1 - dark) : 0), 0.15, 0.7)) };
  }
  /* ④ 绿化层次：林地深、草坪亮、行道树冠三档体积色，季节微调；
     街区越红火行道树越密（与街区繁荣度同源，不另造绿化账）。
     v2.98 高温日照下绿化略提饱和（saturation 晴天为 1、高温
     1.12），树冠密度与株数不动、预算不涨；寒潮绿化照旧。 */
  function greenPlan(o) {
    o = o || {};
    var seasonMulMap = { '春': 1.05, '夏': 1, '秋': 0.88, '冬': 0.74 };
    var season = own(seasonMulMap, o.season) != null ? o.season : '夏';
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var heatDay = wx === 'heat' && dark <= 0.5;
    var prosperity = clamp(num(o.prosperity, 50), 0, 100) / 100;
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var seasonMul = seasonMulMap[season];
    return { season: season,
      woodlandTone: dark > 0.5 ? '#1B2B22' : heatDay ? '#478236' : '#4E7D3A',
      lawnTone: dark > 0.5 ? '#1D3020' : heatDay ? '#86BC5A' : '#7FB069',
      canopyTones: dark > 0.5 ? ['#22402A', '#2A4D30', '#1C3624']
        : heatDay ? ['#55A047', '#74BC4E', '#478A3E'] : ['#5C9450', '#6FAE56', '#4E8547'],
      saturation: heatDay ? 1.12 : 1,
      canopyDensity: r3(clamp((0.45 + prosperity * 0.45) * seasonMul * scale, 0.08, 1)),
      canopyBlobs: Math.floor(DETAIL_CAPS.canopyBlobs * scale * clamp((0.45 + prosperity * 0.45) * seasonMul, 0, 1)) };
  }
  /* ④ 招牌亮度：白天靠底色、入夜随繁荣度提亮加辉光，节日染庆典色；
     封顶不刺眼，冷清街区招牌自然暗（与 streetProsperity.sign 同源）。
     v2.98 高温白天招牌反光提亮、带一层日照泛光，仍封顶不刺眼；
     寒潮招牌照旧。 */
  function signPlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var prosperity = clamp(num(o.prosperity, 50), 0, 100);
    var sign = streetProsperity({ own: prosperity / 12, flow: 1, vacant: 1 - prosperity / 100 }).sign;
    var fest = festFlagOf(o.festival);
    return { prosperity: prosperity,
      brightness: r3(clamp(0.35 + sign * 0.4 + dark * sign * 0.35 + (fest ? 0.08 : 0)
        + (wx === 'heat' ? 0.06 * (1 - dark) : 0), 0.2, 1)),
      glow: r3(clamp(dark * sign * (fest ? 0.95 : 0.7)
        + (wx === 'heat' ? 0.12 * (1 - dark) * sign : 0), 0, 0.95)),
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
  /* v3.20 补原型键守卫：此前直查 WX_NAME，'constructor'/'__proto__'
     会命中 Object 原型被当成合法天气（与 v3.01 C1 同一口径）。 */
  function wxKey(o) { return own(WX_NAME, o && o.weather) ? o.weather : 'sun'; }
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
    var fest = festFlagOf(o.festival);
    var tiersBase = clamp(Math.round(span / 80) + 2, 3, 7);
    var cableTiers = clamp(Math.round(tiersBase * (0.55 + 0.45 * scale)), 3, 7);
    var anchors = span >= 300 ? 6 : span >= 180 ? 4 : 2;
    if (scale < 0.45) anchors = Math.min(anchors, 4);
    var towers = span > 420 ? 2 : 1;
    /* v2.98 高温雾薄、桥面对比与晴天同档；寒潮雾厚压对比照旧。 */
    var fogMul = { sun: 1, cloud: 0.92, rain: 0.78, storm: 0.66, snow: 0.8, fog: 0.55, heat: 1, cold: 0.82 }[wx];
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
    var fest = festFlagOf(o.festival);
    /* v2.98 与 riverPlan 同口径：高温波光亮度（glint）提一截、
       寒潮弱一截，波光点数与倒影栋数仍封顶，只提亮不多画。 */
    var wxMul = { sun: 1, cloud: 0.62, rain: 0.3, storm: 0.18, snow: 0.4, fog: 0.22, heat: 1.18, cold: 0.42 }[wx];
    var sparkle = clamp((1 - dark) * wxMul, 0, 1);
    var reflection = clamp(0.22 + dark * (0.38 + prosperity * 0.3) + (wx === 'rain' || wx === 'storm' ? 0.1 : 0) + (fest ? dark * 0.08 : 0), 0, 0.95);
    var bands = scale < 0.4 ? 2 : 3;
    var reflectBuildings = Math.min(80, Math.floor(DETAIL_CAPS.reflectBands * scale / bands));
    return { waterTone: dark > 0.5 ? '#0F2C47' : wx === 'fog' ? '#6E93AC' : wx === 'rain' || wx === 'storm' ? '#3E708C' : wx === 'heat' ? '#4FA3C4' : wx === 'cold' ? '#3E7396' : '#478FB5',
      sparkle: r3(sparkle),
      glint: r3(clamp((1 - dark) * wxMul, 0, 1.18)),
      sparkleTone: wx === 'heat' ? '#FFF3D6' : wx === 'cold' ? '#D8E4EC' : '#FFFFFF',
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
     涂料与石材泛白。夜间亮窗率随繁荣度，裙楼石材边随预算定宽。
     v2.98 高温三档基色更透亮偏暖、反光提一档；寒潮基色转冷灰、
     反光与对比降一档，入夜亮窗暖光占比更高（与 facadePlan 同口径）。 */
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
      glass: dark > 0.5 ? '#2F4E6E' : wet ? '#5E8FB4' : wx === 'heat' ? '#9CC2DE' : wx === 'cold' ? '#7E9FB8' : '#8FB4D6',
      stone: dark > 0.5 ? '#5A4A3E' : wet ? '#A98A6E' : wx === 'heat' ? '#D3AC8E' : wx === 'cold' ? '#B99B84' : '#C9A189',
      coating: dark > 0.5 ? '#3A4656' : wx === 'snow' ? '#E4DFD2' : wet ? '#B8AE9C' : wx === 'heat' ? '#DCCFB9' : wx === 'cold' ? '#C6BFAE' : '#D3C8B8'
    };
    var reflectBase = { glass: 0.68, stone: 0.3, coating: 0.18 }[material];
    var reflectAdj = wx === 'heat' ? 0.05 : wx === 'cold' ? -0.12 : 0;
    return { material: material, kind: kind, height: height,
      tone: tones[material], tones: tones,
      reflect: r3(clamp(reflectBase + wet * 0.14 - dark * 0.34 - (wx === 'fog' ? 0.18 : 0) + reflectAdj * (1 - dark * 0.5), 0.03, 0.92)),
      contrast: r3(clamp(1 - (wx === 'fog' ? 0.42 : wx === 'storm' ? 0.22 : wx === 'cold' ? 0.08 : 0), 0.5, 1)),
      litRatio: r3(clamp(dark * (0.16 + prosperity * 0.52), 0, 0.85)),
      litWarmShare: wx === 'cold' ? 0.78 : wx === 'heat' ? 0.48 : 0.55,
      litTone: wx === 'cold' ? '#FFC978' : '#FFD98A',
      podiumTone: dark > 0.5 ? '#4A3E30' : '#9A7E62',
      podiumOpacity: r3(clamp(0.55 + scale * 0.4, 0, 0.95)),
      podiumWidthScale: r3(clamp(0.7 + scale * 0.5, 0.7, 1.2)) };
  }
  /* ================= v2.99 地图地标扩围：深沪京杭 =================
     此前只有广州四处地标有真体量（广州塔/西塔/东塔/中信广场，画面在
     twin-repo/landmarks.js，集成组持有，本文件不画图）。本批把地标
     编排扩到深圳、上海、北京、杭州各两处：平安金融中心、京基100、
     东方明珠、上海中心、中国尊、央视总部、杭州奥体中心、雷峰塔。
     坐标为公开通行经纬度（WGS-84，与 geobase 城市中心同口径，取
     四位小数近似落点）；广州四处坐标与高度口径照旧一字不动，晴天
     广州画面零变化。高度为真实高度，图上高度与周边高楼同口径放大
     1.05 倍（与 b3-landmark 图层及既有地标体量同一倍率）。
     每处给出轮廓放样剖面（profile：[高度占比, 宽度占比] 逐段收分，
     集成组按既有 loft 做法逐段放样）、立面窗格（与 facadePlan 同
     口径）、脚下接触阴影与入夜亮灯（亮窗率随街区繁荣度，节日染
     庆典色）。切到哪座城只出哪座城的地标；没收录的城市不出地标，
     不拿广州地标冒充。预算不放宽：每城至多 4 处（广州既有数即
     上限），地标窗格计入既有 windowInstances 硬上限之内只占两成
     且封顶 1800，细节预算越低窗格与放样段数只降不升。纯视觉
     编排，不改任何经营数值，五动态口径不动，离线图不接高德，
     不贴实景图，图例照旧。
     v3.00 再扩围成都、武汉、西安、南京各两处（天府熊猫塔/
     新世纪环球中心、黄鹤楼/武汉长江大桥桥头堡、大雁塔/西安
     钟楼、紫峰大厦/南京长江大桥桥头堡），口径与预算上限一字
     不放宽；冠部光带与航空障碍灯改为显式字段随编排给出，
     白天强度为 0，既有城市晴天画面零变化。
     v3.02 再扩围重庆、天津、苏州、长沙各两处（来福士广场/
     长江索道塔、天津之眼/津塔、东方之门/虎丘塔、长沙IFS
     国金中心/橘子洲头毛泽东青年艺术雕塑），口径与预算上限
     照旧；同批加地标名牌开关（默认关，晴天广州画面零变化，
     打开才在地标旁挂名牌，名牌只读派生、不落存档）。
     v3.03 再扩围郑州、青岛、厦门、昆明各两处（中原福塔/
     二七纪念塔、五月的风/青岛电视塔、厦门双子塔/鼓浪屿
     日光岩、金马碧鸡坊/西山龙门），口径与预算上限照旧，
     名牌开关兼容新城；日光岩与西山龙门高度口径特殊，
     如实标注不编造（见表内注释）。 */
  var LANDMARK_CITIES = {
    '广州': [
      { id: 'gz-canton-tower', name: '广州塔', lngLat: [113.3240, 23.1089], heightM: 604, footprintM: 50, form: 'hyperboloid-tower', tone: '#D6DEE6', litTone: '#F2C14E',
        profile: [[0, 1], [0.36, 0.7], [0.64, 0.45], [0.85, 0.62], [1, 0.08]] },
      { id: 'gz-ifc', name: '广州国际金融中心（西塔）', lngLat: [113.3256, 23.1189], heightM: 440, footprintM: 68, form: 'tri-lobe-tower', tone: '#9DBFD9', litTone: '#FFD98A',
        profile: [[0, 1], [0.5, 0.93], [1, 0.83]] },
      { id: 'gz-ctf', name: '广州周大福金融中心（东塔）', lngLat: [113.3307, 23.1185], heightM: 530, footprintM: 62, form: 'chamfer-tower', tone: '#ADC4D6', litTone: '#FFD98A',
        profile: [[0, 1], [0.57, 0.89], [0.94, 0.8], [1, 0.72]] },
      { id: 'gz-citic-plaza', name: '中信广场', lngLat: [113.3252, 23.1419], heightM: 391, footprintM: 46, form: 'stepped-tower', tone: '#AFA393', litTone: '#FFD98A',
        profile: [[0, 1], [0.84, 1], [0.92, 0.83], [1, 0.63]] }
    ],
    '深圳': [
      { id: 'sz-pingan', name: '平安金融中心', lngLat: [114.0504, 22.5364], heightM: 599, footprintM: 56, form: 'taper-spire', tone: '#8FB4D6', litTone: '#FFD98A',
        profile: [[0, 1], [0.55, 0.82], [0.85, 0.58], [1, 0.16]] },
      { id: 'sz-kk100', name: '京基100', lngLat: [114.1019, 22.5467], heightM: 442, footprintM: 46, form: 'slim-spire', tone: '#A9C6DE', litTone: '#FFD98A',
        profile: [[0, 1], [0.7, 0.8], [0.92, 0.55], [1, 0.12]] }
    ],
    '上海': [
      { id: 'sh-oriental-pearl', name: '东方明珠', lngLat: [121.4947, 31.2417], heightM: 468, footprintM: 50, form: 'sphere-tower', tone: '#D98CA6', litTone: '#F49AC1',
        profile: [[0, 0.85], [0.15, 0.5], [0.24, 1], [0.38, 0.42], [0.56, 0.78], [0.72, 0.3], [1, 0.05]] },
      { id: 'sh-shanghai-tower', name: '上海中心', lngLat: [121.5010, 31.2355], heightM: 632, footprintM: 84, form: 'twist-tower', tone: '#93B8D4', litTone: '#BFE3FF',
        profile: [[0, 1], [0.5, 0.86], [0.85, 0.68], [1, 0.55]] }
    ],
    '北京': [
      { id: 'bj-china-zun', name: '中国尊', lngLat: [116.4603, 39.9114], heightM: 528, footprintM: 78, form: 'zun-tower', tone: '#A8BCD0', litTone: '#FFD98A',
        profile: [[0, 1], [0.45, 0.72], [0.8, 0.8], [1, 0.92]] },
      { id: 'bj-cctv', name: '央视总部', lngLat: [116.4581, 39.9135], heightM: 234, footprintM: 90, form: 'loop-tower', tone: '#9AA3AB', litTone: '#FFE9AD', leanDeg: 6,
        profile: [[0, 1], [0.7, 0.92], [1, 1]] }
    ],
    '杭州': [
      { id: 'hz-olympic-stadium', name: '杭州奥体中心', lngLat: [120.2242, 30.2316], heightM: 59, footprintM: 300, form: 'lotus-bowl', tone: '#C8CDD2', litTone: '#BFE3FF',
        profile: [[0, 0.82], [0.6, 1], [1, 0.94]] },
      { id: 'hz-leifeng-pagoda', name: '雷峰塔', lngLat: [120.1450, 30.2339], heightM: 72, footprintM: 48, form: 'pagoda', tone: '#B07A4F', litTone: '#FFC978',
        profile: [[0, 1], [0.2, 0.88], [0.4, 0.76], [0.6, 0.64], [0.8, 0.52], [1, 0.2]] }
    ],
    /* v3.00 再扩围四城（坐标/高度为公开通行数值，WGS-84 四位小数）：
       成都天府熊猫塔 339 米（上塔楼在 204–218 米，剖面在六成高处
       鼓出塔楼）、新世纪环球中心 100 米（主体长 500 米宽 400 米，
       aspect 长宽比 1.25，footprintM 取宽边 400）；武汉黄鹤楼
       51.4 米（五层、底层各宽 30 米）、武汉长江大桥桥头堡 35 米
       （落点取大桥公开坐标近似）；西安大雁塔 64.1 米（连塔座，
       塔身底层边长 25 米）、西安钟楼 36 米（基座每边 35.5 米，
       footprintM 取整 36）；南京紫峰大厦 450 米（尖顶高，屋顶
       381 米约在八成半高处收分）、南京长江大桥桥头堡 70.4 米
       （大堡塔楼地面至顶尖，落点取大桥公开坐标近似）。 */
    '成都': [
      { id: 'cd-panda-tower', name: '天府熊猫塔', lngLat: [104.0922, 30.6646], heightM: 339, footprintM: 40, form: 'tv-tower-pod', tone: '#C9D2D8', litTone: '#BFE3FF',
        profile: [[0, 1], [0.08, 0.55], [0.55, 0.32], [0.6, 0.72], [0.65, 0.72], [0.7, 0.28], [0.85, 0.12], [1, 0.03]] },
      { id: 'cd-global-center', name: '新世纪环球中心', lngLat: [104.0608, 30.5711], heightM: 100, footprintM: 400, aspect: 1.25, form: 'wave-roof-block', tone: '#A9C2D4', litTone: '#FFD98A',
        profile: [[0, 1], [0.7, 1], [0.9, 0.96], [1, 0.88]] }
    ],
    '武汉': [
      { id: 'wh-yellow-crane-tower', name: '黄鹤楼', lngLat: [114.2969, 30.5469], heightM: 51.4, footprintM: 30, form: 'tiered-pavilion', tone: '#C98A3D', litTone: '#FFC978',
        profile: [[0, 1], [0.2, 0.85], [0.4, 0.72], [0.6, 0.6], [0.8, 0.48], [0.92, 0.36], [1, 0.08]] },
      { id: 'wh-yangtze-bridgehead', name: '武汉长江大桥桥头堡', lngLat: [114.2884, 30.5496], heightM: 35, footprintM: 32, form: 'bridgehead-pavilion', tone: '#B8A88F', litTone: '#FFE9AD',
        profile: [[0, 1], [0.55, 0.9], [0.8, 0.78], [0.92, 0.95], [1, 0.25]] }
    ],
    '西安': [
      { id: 'xa-giant-wild-goose-pagoda', name: '大雁塔', lngLat: [108.9593, 34.2198], heightM: 64.1, footprintM: 25, form: 'square-pagoda', tone: '#A98A6E', litTone: '#FFC978',
        profile: [[0, 1], [0.15, 0.92], [0.35, 0.8], [0.55, 0.68], [0.75, 0.56], [0.9, 0.44], [1, 0.12]] },
      { id: 'xa-bell-tower', name: '西安钟楼', lngLat: [108.9424, 34.2610], heightM: 36, footprintM: 36, form: 'bell-tower', tone: '#7E8B74', litTone: '#FFC978',
        profile: [[0, 1], [0.24, 1], [0.3, 0.78], [0.55, 0.72], [0.62, 0.85], [0.82, 0.6], [1, 0.1]] }
    ],
    '南京': [
      { id: 'nj-zifeng-tower', name: '紫峰大厦', lngLat: [118.7781, 32.0625], heightM: 450, footprintM: 60, form: 'tri-spire', tone: '#9FB6C9', litTone: '#BFE3FF',
        profile: [[0, 1], [0.5, 0.82], [0.75, 0.62], [0.85, 0.45], [1, 0.05]] },
      { id: 'nj-yangtze-bridgehead', name: '南京长江大桥桥头堡', lngLat: [118.7397, 32.1153], heightM: 70.4, footprintM: 44, form: 'bridgehead-towers', tone: '#C4B393', litTone: '#FFE9AD',
        profile: [[0, 1], [0.6, 0.88], [0.85, 0.76], [0.93, 0.82], [1, 0.3]] }
    ],
    /* v3.02 再扩围四城（坐标/高度为公开通行数值，WGS-84 四位小数，
       2026-12-15 联网核对维基百科等公开条目）：
       重庆来福士广场最高塔 354.5 米（T3N/T4N，250 米高处横向
       空中连廊约在七成高处，剖面在该处鼓出）；长江索道塔取北站
       落点，塔身高度公开资料查不到、明说暂缺不编造——heightM
       暂按两岸高差 47 米取示意体量，heightKnown 为假，名牌上
       只写暂缺与高差，不把 47 米说成塔高。
       天津之眼总高 120 米、轮体直径 110 米（footprintM 取轮径，
       剖面按圆轮收放）；津塔（天津环球金融中心）336.9 米。
       苏州东方之门 301.8 米（双塔顶部合拢成门，剖面顶部回宽）；
       虎丘塔（云岩寺塔）47.7 米、塔身倾斜约 3.5 度（leanDeg），
       古塔不装航空障碍灯。苏州尚不在城市中心表里，地标编排先
       收录，切到苏州即出本城两处。
       长沙IFS国金中心主楼 452.1 米；橘子洲头毛泽东青年艺术
       雕塑高 32 米、长 83 米宽 41 米（footprintM 取宽边 41、
       aspect 长宽比约 2.02，示意体量，不做人像细节）。 */
    '重庆': [
      { id: 'cq-raffles-city', name: '来福士广场', lngLat: [106.5838, 29.5682], heightM: 354.5, footprintM: 96, aspect: 1.8, form: 'sail-towers-skybridge', tone: '#A9C2D4', litTone: '#FFD98A',
        profile: [[0, 1], [0.55, 0.88], [0.7, 0.96], [0.76, 0.9], [0.92, 0.72], [1, 0.35]] },
      { id: 'cq-yangtze-cableway-tower', name: '长江索道塔', lngLat: [106.5792, 29.5606], heightM: 47, heightKnown: false, heightNote: '高度暂缺，两岸高差约47米', footprintM: 36, form: 'cableway-station-tower', tone: '#C9BBA0', litTone: '#FFC978',
        profile: [[0, 1], [0.6, 0.82], [0.85, 0.95], [1, 0.55]] }
    ],
    '天津': [
      { id: 'tj-tianjin-eye', name: '天津之眼', lngLat: [117.1805, 39.1534], heightM: 120, footprintM: 110, form: 'ferris-wheel', tone: '#D8DEE4', litTone: '#BFE3FF',
        profile: [[0, 0.35], [0.25, 0.82], [0.5, 1], [0.75, 0.82], [0.92, 0.5], [1, 0.18]] },
      { id: 'tj-jin-tower', name: '津塔', lngLat: [117.1964, 39.1289], heightM: 336.9, footprintM: 58, form: 'folded-glass-tower', tone: '#8FB4D6', litTone: '#FFD98A',
        profile: [[0, 1], [0.5, 0.85], [0.85, 0.62], [1, 0.3]] }
    ],
    '苏州': [
      { id: 'sz-gate-to-the-east', name: '东方之门', lngLat: [120.6747, 31.3189], heightM: 301.8, footprintM: 100, aspect: 1.4, form: 'arch-gate-tower', tone: '#9FB6C9', litTone: '#BFE3FF',
        profile: [[0, 1], [0.6, 0.92], [0.82, 0.8], [0.93, 0.88], [1, 0.7]] },
      { id: 'sz-huqiu-pagoda', name: '虎丘塔', lngLat: [120.5764, 31.3381], heightM: 47.7, footprintM: 16, leanDeg: 3.5, form: 'leaning-pagoda', tone: '#A98A6E', litTone: '#FFC978',
        profile: [[0, 1], [0.18, 0.9], [0.36, 0.8], [0.54, 0.7], [0.72, 0.6], [0.88, 0.5], [1, 0.15]] }
    ],
    '长沙': [
      { id: 'cs-ifs-tower', name: '长沙IFS国金中心', lngLat: [112.9734, 28.1954], heightM: 452.1, footprintM: 64, form: 'taper-tower', tone: '#A8BCD0', litTone: '#FFD98A',
        profile: [[0, 1], [0.55, 0.85], [0.88, 0.66], [1, 0.45]] },
      { id: 'cs-orange-isle-statue', name: '橘子洲头毛泽东青年艺术雕塑', lngLat: [112.9547, 28.1710], heightM: 32, footprintM: 41, aspect: 2.02, form: 'bust-monument', tone: '#B07A5A', litTone: '#FFC978',
        profile: [[0, 1], [0.35, 0.85], [0.65, 0.95], [0.88, 0.8], [1, 0.55]] }
    ],
    /* v3.03 再扩围四城（坐标/高度为公开通行数值，WGS-84 四位小数，
       2026-12-15 联网核对维基百科等公开条目）：
       郑州中原福塔总高 388 米（塔主体 268 米、桅杆 120 米，
       塔楼在 255–268 米约六成半高处，剖面在该处鼓出）；
       二七纪念塔高 63 米共 14 层（基座 3 层约占两成，塔身
       仿古飞檐逐层收分、塔顶钟楼，东西相连双塔 aspect 1.4）。
       青岛五月的风高 30 米、直径 27 米（footprintM 取直径，
       红色螺旋火焰剖面中段最宽）；青岛电视塔塔高 232 米
       （太平山海拔 116 米是山高、不计入塔高，钢桁架塔身
       中上段观光层鼓出）。青岛尚不在城市中心表里，地标编排
       先收录，切到青岛即出本城两处。
       厦门双子塔（世茂海峡大厦）双塔构架顶均 300 米（屋面
       249.9 米约在八成三高处收分，双塔并排 aspect 1.6）；
       鼓浪屿日光岩岩顶海拔 92.68 米为鼓浪屿最高点、巨石
       本身高 40 多米——heightM 按海拔取示意体量（岛屿贴海
       面，岩顶离海面即约此高），heightKnown 为假，名牌上
       只写海拔，不把 92.68 米说成石高；不足百米不装航空
       障碍灯。厦门尚不在城市中心表里，编排先收录。
       昆明金马碧鸡坊双坊各高 12 米、宽 18 米（footprintM
       取坊宽、双坊并排 aspect 2.2，牌坊剖面檐口回宽）；
       西山龙门是崖壁石窟（龙门门坊高 2.83 米、石窟崖壁段
       长约 66.5 米），没有单体建筑高度——heightM 暂按崖壁
       段长 66.5 米取示意体量，heightKnown 为假，名牌上只写
       暂缺与段长，不把 66.5 米说成建筑高。
     v3.04 再扩围大连、沈阳、哈尔滨、福州各两处（大连裕景
     中心/大连广播电视塔、辽宁广播电视塔/市府恒隆广场、
     龙塔/圣索菲亚教堂、福州世茂国际中心/白塔），口径与
     预算上限照旧，名牌开关兼容新城；同批加地标「看过」
     标记（只记当次打开游戏期间、不落存档、不改经营数值）。
     星海广场华表已于 2016 年拆除，不收录冒充现存地标。 */
    '郑州': [
      { id: 'zz-zhongyuan-tower', name: '中原福塔', lngLat: [113.7228, 34.7247], heightM: 388, footprintM: 72, form: 'steel-lattice-tower-pod', tone: '#C9D2D8', litTone: '#F2C14E',
        profile: [[0, 1], [0.3, 0.62], [0.6, 0.42], [0.66, 0.58], [0.7, 0.5], [0.78, 0.18], [1, 0.03]] },
      { id: 'zz-erqi-tower', name: '二七纪念塔', lngLat: [113.6604, 34.7533], heightM: 63, footprintM: 26, aspect: 1.4, form: 'twin-pentagon-memorial-tower', tone: '#8A9A8B', litTone: '#F2C14E',
        profile: [[0, 1], [0.21, 0.95], [0.26, 0.78], [0.55, 0.7], [0.8, 0.62], [0.9, 0.55], [0.96, 0.3], [1, 0.08]] }
    ],
    '青岛': [
      { id: 'qd-wind-of-may', name: '五月的风', lngLat: [120.3853, 36.0615], heightM: 30, footprintM: 27, form: 'spiral-flame-sculpture', tone: '#C0392B', litTone: '#FF6B4A',
        profile: [[0, 0.55], [0.25, 1], [0.55, 0.82], [0.8, 0.5], [1, 0.12]] },
      { id: 'qd-tv-tower', name: '青岛电视塔', lngLat: [120.3502, 36.0690], heightM: 232, footprintM: 36, form: 'lattice-tv-tower', tone: '#B8C4CC', litTone: '#BFE3FF',
        profile: [[0, 1], [0.45, 0.45], [0.62, 0.62], [0.72, 0.4], [0.88, 0.22], [1, 0.05]] }
    ],
    '厦门': [
      { id: 'xm-shimao-twin-towers', name: '厦门双子塔', lngLat: [118.0887, 24.4356], heightM: 300, footprintM: 90, aspect: 1.6, form: 'twin-sail-towers', tone: '#8FB4D6', litTone: '#BFE3FF',
        profile: [[0, 1], [0.5, 0.88], [0.83, 0.7], [0.9, 0.55], [1, 0.3]] },
      { id: 'xm-sunlight-rock', name: '鼓浪屿日光岩', lngLat: [118.0657, 24.4440], heightM: 92.68, heightKnown: false, heightNote: '岩顶海拔92.68米', footprintM: 80, form: 'granite-summit-rock', tone: '#9A8F7D', litTone: '#FFC978',
        profile: [[0, 1], [0.4, 0.85], [0.7, 0.62], [0.92, 0.4], [1, 0.28]] }
    ],
    '昆明': [
      { id: 'km-jinma-biji-archways', name: '金马碧鸡坊', lngLat: [102.7083, 25.0363], heightM: 12, footprintM: 18, aspect: 2.2, form: 'twin-paifang-archways', tone: '#A85B3A', litTone: '#FFC978',
        profile: [[0, 1], [0.55, 0.92], [0.8, 0.98], [1, 0.85]] },
      { id: 'km-xishan-longmen', name: '西山龙门', lngLat: [102.6390, 24.9522], heightM: 66.5, heightKnown: false, heightNote: '高度暂缺，石窟崖壁段长约66.5米', footprintM: 48, form: 'cliff-grotto-pavilion', tone: '#8E9A7E', litTone: '#FFC978',
        profile: [[0, 1], [0.35, 0.9], [0.65, 0.78], [0.88, 0.62], [1, 0.4]] }
    ],
    /* v3.04 再扩围四城（坐标/高度为公开通行数值，WGS-84 四位小数，
       2026-12-15 联网核对维基百科、CTBUH 等公开条目）：
       大连裕景中心建筑高 383.2 米（另有 383.45 米口径、天线尖
       388 米，取建筑高不取尖顶）；大连广播电视塔高 190.5 米，
       立在绿山上，山高不计入塔高，塔楼在近塔顶处鼓出。大连
       尚不在城市中心表里，地标编排先收录。
       沈阳辽宁广播电视塔（彩电塔）高 305.5 米，六层塔楼在
       187–215.3 米（约六成至七成高处，剖面在该处鼓出）、最大
       直径 43.9 米（footprintM 取整 44）；市府恒隆广场取已建成
       的 1 号楼 350.6 米（384 米是停工的 2 号楼，不冒充已建成）。
       哈尔滨龙塔（黑龙江广播电视塔）高 336 米，观光层在
       181–206 米（约五成半高处鼓出）；圣索菲亚教堂通高
       53.35 米（至十字架顶），占地 721 平方米（footprintM 取
       约 27），洋葱头穹顶剖面中上段鼓出，不装航空障碍灯。
       福州世茂国际中心高 273 米；白塔（报恩定光多宝塔）七层
       八角、高 41 米（明嘉靖重建现存塔身），白灰外墙，古塔
       不装航空障碍灯。 */
    '大连': [
      { id: 'dl-eton-place', name: '大连裕景中心', lngLat: [121.6244, 38.9175], heightM: 383.2, footprintM: 60, form: 'stepped-spire-tower', tone: '#9FB6C9', litTone: '#FFD98A',
        profile: [[0, 1], [0.5, 0.86], [0.82, 0.68], [0.94, 0.5], [1, 0.22]] },
      { id: 'dl-tv-tower', name: '大连广播电视塔', lngLat: [121.6275, 38.9051], heightM: 190.5, footprintM: 36, form: 'lattice-sightseeing-tower', tone: '#B8C4CC', litTone: '#BFE3FF',
        profile: [[0, 1], [0.45, 0.45], [0.85, 0.38], [0.92, 0.75], [0.97, 0.58], [1, 0.1]] }
    ],
    '沈阳': [
      { id: 'sy-liaoning-tv-tower', name: '辽宁广播电视塔', lngLat: [123.4279, 41.7804], heightM: 305.5, footprintM: 44, form: 'concrete-tv-tower-pod', tone: '#C9D2D8', litTone: '#F2C14E',
        profile: [[0, 1], [0.45, 0.42], [0.61, 0.72], [0.7, 0.72], [0.76, 0.3], [1, 0.05]] },
      { id: 'sy-forum66', name: '市府恒隆广场', lngLat: [123.4275, 41.7994], heightM: 350.6, footprintM: 64, form: 'fin-tower', tone: '#A8BCD0', litTone: '#FFD98A',
        profile: [[0, 1], [0.55, 0.88], [0.88, 0.7], [1, 0.52]] }
    ],
    '哈尔滨': [
      { id: 'heb-dragon-tower', name: '龙塔', lngLat: [126.6744, 45.7458], heightM: 336, footprintM: 44, form: 'steel-lattice-dragon-tower', tone: '#B8C4CC', litTone: '#F2C14E',
        profile: [[0, 1], [0.4, 0.48], [0.54, 0.7], [0.61, 0.7], [0.68, 0.32], [1, 0.04]] },
      { id: 'heb-saint-sophia', name: '圣索菲亚教堂', lngLat: [126.6213, 45.7682], heightM: 53.35, footprintM: 27, aspect: 1.2, form: 'onion-dome-cathedral', tone: '#9C4A38', litTone: '#FFC978',
        profile: [[0, 1], [0.35, 0.9], [0.55, 0.62], [0.68, 0.78], [0.82, 0.45], [1, 0.06]] }
    ],
    '福州': [
      { id: 'fz-shimao-center', name: '福州世茂国际中心', lngLat: [119.3064, 26.0687], heightM: 273, footprintM: 56, form: 'curved-sail-tower', tone: '#8FB4D6', litTone: '#BFE3FF',
        profile: [[0, 1], [0.5, 0.88], [0.85, 0.66], [1, 0.38]] },
      { id: 'fz-white-pagoda', name: '白塔', lngLat: [119.3008, 26.0808], heightM: 41, footprintM: 14, form: 'octagonal-pagoda', tone: '#E4DFD2', litTone: '#FFC978',
        profile: [[0, 1], [0.18, 0.9], [0.36, 0.8], [0.54, 0.7], [0.72, 0.6], [0.88, 0.48], [1, 0.14]] }
    ]
  };
  var LANDMARK_MAX_SITES = 4;       /* 每城地标上限：广州既有 4 处即封顶，不放宽 */
  var LANDMARK_HEIGHT_SCALE = 1.05; /* 与周边高楼及既有地标同一高度倍率 */
  var LANDMARK_WINDOW_CAP = 1800;   /* 计入既有 windowInstances 硬上限之内 */
  function landmarkPlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = wxKey(o);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100);
    var fest = festFlagOf(o.festival);
    /* 城市清洗：没给/给坏了按默认广州画面；给了没收录的城市就
       如实返回空地标，绝不把别城地标摆过去。带「市」后缀照认。 */
    var rawCity = typeof o.city === 'string' ? o.city.trim().replace(/市$/, '') : '';
    var city = rawCity || '广州';
    var table = own(LANDMARK_CITIES, city) || null;
    var rows = table ? table.slice(0, LANDMARK_MAX_SITES) : [];
    var windowCap = Math.min(LANDMARK_WINDOW_CAP,
      Math.floor(DETAIL_CAPS.windowInstances * scale * 0.2));
    var perSite = rows.length ? Math.floor(windowCap / rows.length) : 0;
    var segments = clamp(Math.round(48 * scale), 16, 48);
    var windowTotal = 0;
    var sites = rows.map(function (s) {
      var facade = facadePlan({ id: s.id, kind: 'landmark', height: s.heightM,
        dark: dark, weather: wx, prosperity: prosperity, detailScale: scale });
      var material = facadeMaterialPlan({ kind: 'landmark', height: s.heightM,
        dark: dark, weather: wx, prosperity: prosperity, detailScale: scale });
      var floors = Math.max(1, Math.round(s.heightM / 3.1));
      var windowRows = Math.max(1, Math.round(floors * scale));
      var windowInstances = Math.min(perSite,
        Math.round(windowRows * facade.colsPer10m * s.footprintM / 10));
      windowTotal += windowInstances;
      /* v3.00 冠部光带与航空障碍灯显式编排：光带贴塔顶一圈、入夜
         随繁荣度亮起（白天强度为 0，晴天画面零变化），节日染庆典
         色；障碍灯只给百米以上的高塔（古塔古楼不装），入夜红光
         闪烁。集成组按这两个字段画，不再自己猜高度门槛。 */
      var crownGlow = r3(clamp(dark * (0.45 + prosperity / 100 * 0.45) * (fest ? 1.15 : 1), 0, 1));
      var litTone = fest && dark > 0.3 ? '#E8452C' : s.litTone;
      var aviation = s.heightM >= 100;
      return { id: s.id, name: s.name, city: city,
        lngLat: [s.lngLat[0], s.lngLat[1]],
        heightM: s.heightM, heightKnown: s.heightKnown !== false,
        heightNote: s.heightNote || null,
        displayHeightM: Math.round(s.heightM * LANDMARK_HEIGHT_SCALE),
        heightScale: LANDMARK_HEIGHT_SCALE, footprintM: s.footprintM,
        aspect: s.aspect || 1,
        form: s.form, leanDeg: s.leanDeg || 0,
        profile: s.profile.map(function (p) { return [p[0], p[1]]; }),
        loftSegments: segments,
        tone: dark > 0.5 ? material.tone : s.tone,
        facade: { glass: facade.glass, floors: floors, windowRows: windowRows,
          colsPer10m: facade.colsPer10m, mullionSpacingM: facade.mullionSpacingM,
          reflect: facade.reflect, material: material.material,
          contrast: material.contrast, windowInstances: windowInstances },
        contactShadow: { radiusM: Math.round(s.footprintM * 0.75),
          opacity: r3(clamp(0.32 * (1 - dark * 0.6), 0, 0.32)), tone: '#1E2A38' },
        night: { litRatio: facade.litRatio, litWarmShare: facade.litWarmShare,
          litTone: litTone, crownGlow: crownGlow,
          crownBand: { heightRatio: 0.985,
            thicknessM: Math.max(2, Math.round(s.heightM * 0.012 * 10) / 10),
            opacity: crownGlow, tone: litTone },
          aviationLight: { present: aviation, tone: '#FF3B30',
            opacity: aviation ? r3(dark) : 0, blinkMs: 1600 } } };
    });
    return { city: city, known: !!table, sites: sites,
      labels: landmarkLabelsOf(sites),
      budget: { maxSites: LANDMARK_MAX_SITES, siteCount: sites.length,
        windowCap: windowCap, windowInstances: windowTotal,
        windowHardCap: LANDMARK_WINDOW_CAP, loftSegments: segments },
      note: '地标为示意体量，位置与高度按真实地标取近似' };
  }
  /* v3.02 地标名牌开关（地图侧交互一项）：现有地标画面没有点选
     接线，故做名牌开关——默认关（晴天广州画面零变化），打开后
     每处地标旁挂一块小名牌，写地标名与高度。开关只记在当次
     打开游戏期间，不落存档；名牌内容只读派生自地标编排，
     高度查不到的地标如实写暂缺。集成组按 labels.visible 与
     labels.items 在地图上挂名牌，面板按钮走 dynBindPanel。 */
  var landmarkLabelsOn = false;
  function landmarkLabelMode() { return landmarkLabelsOn ? 'on' : 'off'; }
  function landmarkLabelSet(mode) {
    landmarkLabelsOn = mode === 'on' || mode === true;
    return landmarkLabelMode();
  }
  function landmarkHeightText(s) {
    if (s.heightKnown === false) return s.heightNote || '高度暂缺';
    return '高' + s.heightM + '米';
  }
  function landmarkLabelsOf(sites) {
    return { visible: landmarkLabelsOn,
      items: sites.map(function (s) {
        return { id: s.id, name: s.name, heightText: landmarkHeightText(s),
          text: s.name + ' · ' + landmarkHeightText(s),
          lngLat: [s.lngLat[0], s.lngLat[1]], anchorHeightM: s.displayHeightM };
      }) };
  }
  function landmarkLabelPlan(o) {
    var plan = landmarkPlan(o);
    return { city: plan.city, known: plan.known,
      visible: plan.labels.visible, items: plan.labels.items,
      note: plan.note };
  }
  /* v3.04 地标「看过」标记（本版 UI 交互一项）：面板上每处地标
     旁可点「标记看过」，看过几处一目了然，切城各算各的。只记
     在当次打开游戏期间，不落存档、不改任何经营数值；id 必须
     是已收录地标，认不出的 id 不记。 */
  var landmarkSeenIds = {};
  function landmarkKnownId(id) {
    if (typeof id !== 'string' || !id) return false;
    for (var c in LANDMARK_CITIES) {
      if (!Object.prototype.hasOwnProperty.call(LANDMARK_CITIES, c)) continue;
      var rows = LANDMARK_CITIES[c];
      for (var i = 0; i < rows.length; i++) if (rows[i].id === id) return true;
    }
    return false;
  }
  function landmarkSeenToggle(id) {
    if (!landmarkKnownId(id)) return null;
    if (landmarkSeenIds[id]) delete landmarkSeenIds[id];
    else landmarkSeenIds[id] = true;
    return { id: id, seen: !!landmarkSeenIds[id] };
  }
  function landmarkSeenPlan(o) {
    var plan = landmarkPlan(o);
    var items = plan.sites.map(function (s) {
      return { id: s.id, name: s.name, seen: !!landmarkSeenIds[s.id] };
    });
    return { city: plan.city, known: plan.known, total: items.length,
      seen: items.filter(function (it) { return it.seen; }).length,
      items: items };
  }
  function landmarkSeenClear() { landmarkSeenIds = {}; }
  function landmarkLabelHTML(o) {
    var plan = landmarkLabelPlan(o);
    var html = '<div class="dyn-sec"><h4>城里的地标</h4>';
    if (!plan.known || !plan.items.length) {
      return html + '<p>' + esc(plan.city) + '的地标还没收录，地图上先不摆别城的地标。</p></div>';
    }
    html += '<p>' + plan.items.map(function (it) { return esc(it.text); }).join('；') + '。</p>';
    var seenPlan = landmarkSeenPlan(o);
    html += '<p>' + esc(plan.city) + '的地标看过 ' + seenPlan.seen + '/' + seenPlan.total + ' 处' +
      (seenPlan.seen === seenPlan.total ? '，都看过了。' : '。') + '</p>';
    html += '<p>' + seenPlan.items.map(function (it) {
      return '<button data-dyn-lm-seen="' + esc(it.id) + '">' +
        (it.seen ? esc(it.name) + '看过了 ✓' : '标记看过' + esc(it.name)) + '</button>';
    }).join(' ') + '</p>';
    html += '<p><button data-dyn-lm-label="' + (plan.visible ? 'off' : 'on') + '">' +
      (plan.visible ? '收起地标名牌' : '在地图上挂地标名牌') + '</button></p>';
    return html + '</div>';
  }
  /* ================= v3.15 地图昼夜过渡质感 =================
     此前昼夜是跳档的：atmospherePlan 的 dark 只有 0 / 0.45 / 1 三档，
     晨昏暖色也是开关式，地图在 17:30、19:00 整点会整片跳色，影子
     没有方向、路灯与亮窗一齐蹦出来。本批按真实太阳位置把一整天
     做成连续过渡：城市纬度与日子定太阳赤纬，经度修正地方时，
     算出太阳高度角与方位角、日出日落；天空/地平线/远景雾三色随
     高度角在夜、暮色、日出、晨光、正午之间平滑插值；建筑影子
     随太阳走（清晨影子朝西拉长、正午缩在脚下、黄昏朝东拉长），
     路灯、亮窗、招牌辉光在日落前后陆续爬坡而不是一齐亮。
     锚点与既有画面对齐：正午晴天 dark=0、lightMul=1、天空三色
     与 atmospherePlan 正午值一字不差；深夜 dark=1、lightMul=0.45、
     三色与既有夜色一致——默认画面零变化，只是中间过程变顺。
     纯视觉编排：不新增实例（影子与渐变都喂既有图层），细节预算
     只降不升（影子柔边随 detailScale 缩），不改经营数值与五动态
     口径，不落存档，离线图不接高德，不贴实景图。
     集成组接线：mapRenderPlan.daylight 喂 setSky 三色与建筑影子
     方向/长度，streetlight/litRamp/signRamp 分别喂路灯层、亮窗
     与招牌辉光的爬坡；面板时段预览走 daylightPreviewPlan。 */
  var DAYLIGHT_LNG = { '广州': 113.26, '深圳': 114.06, '上海': 121.47, '北京': 116.4, '杭州': 120.15, '成都': 104.06 };
  function smooth01(x) { x = clamp(x, 0, 1); return x * x * (3 - 2 * x); }
  function mixTone(a, b, f) {
    f = clamp(f, 0, 1);
    var out = '#';
    for (var i = 1; i < 7; i += 2) {
      var va = parseInt(a.slice(i, i + 2), 16), vb = parseInt(b.slice(i, i + 2), 16);
      var v = Math.round(va + (vb - va) * f).toString(16);
      out += (v.length < 2 ? '0' : '') + v;
    }
    return out.toUpperCase();
  }
  /* 天空三色关键帧（按太阳高度角）：夜与正午两端锚定既有色值，
     中间是暮色蓝、日出橙金、晨光浅蓝，向 inZOI 的明快柔光靠。 */
  var DAYLIGHT_STOPS = [
    { elev: -12, sky: '#0B1626', horizon: '#16283E', fog: '#132238' },
    { elev: -6, sky: '#1E3050', horizon: '#5E5268', fog: '#2A3648' },
    { elev: -2, sky: '#3E5A8E', horizon: '#B98A76', fog: '#6E6E7E' },
    { elev: 1, sky: '#6488BC', horizon: '#F2B880', fog: '#C9A68E' },
    { elev: 7, sky: '#7FB2DE', horizon: '#F0D3A8', fog: '#EBC9A0' },
    { elev: 18, sky: '#68AEE4', horizon: '#E2E4D8', fog: '#D8E2E4' },
    { elev: 45, sky: '#5FA8E6', horizon: '#D9E8F2', fog: '#D3E2EC' }
  ];
  function daylightTones(elev) {
    var s = DAYLIGHT_STOPS;
    if (elev <= s[0].elev) return { sky: s[0].sky, horizon: s[0].horizon, fog: s[0].fog };
    for (var i = 1; i < s.length; i++) {
      if (elev <= s[i].elev) {
        var f = clamp((elev - s[i - 1].elev) / (s[i].elev - s[i - 1].elev), 0, 1);
        return { sky: mixTone(s[i - 1].sky, s[i].sky, f),
          horizon: mixTone(s[i - 1].horizon, s[i].horizon, f),
          fog: mixTone(s[i - 1].fog, s[i].fog, f) };
      }
    }
    var last = s[s.length - 1];
    return { sky: last.sky, horizon: last.horizon, fog: last.fog };
  }
  function fmtClock(h) {
    h = ((h % 24) + 24) % 24;
    var hh = Math.floor(h), mm = Math.floor((h - hh) * 60);
    return hh + ':' + (mm < 10 ? '0' : '') + mm;
  }
  function daylightPlan(o) {
    o = o || {};
    var hour = ((num(o.hour, 12) % 24) + 24) % 24;
    var day = wxDay(o.day, nowDay());
    var wx = own(WX_NAME, o.weather) ? o.weather : 'sun';
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var cityKey = wxCityKey(o.city);
    var lat = (o.lat != null && isFinite(Number(o.lat)) && Math.abs(Number(o.lat)) <= 66)
      ? Number(o.lat) : (cityKey ? own(WX_CITY, cityKey).lat : WX_CITY['广州'].lat);
    var lng = (o.lng != null && isFinite(Number(o.lng)) && Math.abs(Number(o.lng)) <= 180)
      ? Number(o.lng) : (cityKey ? DAYLIGHT_LNG[cityKey] : DAYLIGHT_LNG['广州']);
    var dt = dateOfDay(day);
    var doy = Math.round((Date.UTC(dt.getUTCFullYear(), dt.getUTCMonth(), dt.getUTCDate()) -
      Date.UTC(dt.getUTCFullYear(), 0, 0)) / 864e5);
    var rad = Math.PI / 180;
    var decl = -23.44 * Math.cos(2 * Math.PI * (doy + 10) / 365);
    /* 钟表时转地方太阳时：东八区中央经线 120°E 以西太阳更晚到 */
    var solarHour = hour - (120 - lng) * 4 / 60;
    var H = 15 * (solarHour - 12) * rad, phi = lat * rad, dec = decl * rad;
    var sinElev = clamp(Math.sin(phi) * Math.sin(dec) + Math.cos(phi) * Math.cos(dec) * Math.cos(H), -1, 1);
    var elev = Math.asin(sinElev) / rad;
    var azim = (Math.atan2(Math.sin(H), Math.cos(H) * Math.sin(phi) - Math.tan(dec) * Math.cos(phi)) / rad + 180 + 360) % 360;
    var cosH0 = clamp(-Math.tan(phi) * Math.tan(dec), -1, 1);
    var halfDay = Math.acos(cosH0) / rad / 15;
    var clockShift = (120 - lng) * 4 / 60;
    var sunrise = 12 - halfDay + clockShift, sunset = 12 + halfDay + clockShift;
    var dark = smooth01((10 - elev) / 18);
    var clear = { sun: 1, cloud: 0.72, rain: 0.42, storm: 0.28, snow: 0.5, fog: 0.3, heat: 1, cold: 0.8 }[wx];
    var tones = daylightTones(elev);
    /* 阴雨雾雪把天空往灰里收：正午暴雨不再是晴空蓝，夜里照旧 */
    var grey = { sun: 0, cloud: 0.3, rain: 0.55, storm: 0.7, snow: 0.45, fog: 0.75, heat: 0, cold: 0.18 }[wx] * (1 - dark);
    if (grey > 0) {
      tones = { sky: mixTone(tones.sky, '#8FA3B4', grey),
        horizon: mixTone(tones.horizon, '#B4BCC0', grey * 0.8),
        fog: mixTone(tones.fog, '#A8B4BC', grey * 0.6) };
    }
    var wxLight = { sun: 1, cloud: 0.92, rain: 0.78, storm: 0.62, snow: 0.88, fog: 0.8, heat: 1.08, cold: 0.9 }[wx];
    var lampBoost = wx === 'fog' ? 0.3 : wx === 'storm' ? 0.22 : wx === 'rain' ? 0.14 : wx === 'snow' ? 0.1 : 0;
    var phase = elev < -8 ? '深夜' : elev < 0 ? (solarHour < 12 ? '黎明' : '入夜')
      : elev < 8 ? (solarHour < 12 ? '清晨' : '黄昏')
      : solarHour < 10.5 ? '上午' : solarHour <= 14 ? '正午' : '午后';
    return { hour: +hour.toFixed(3), day: day, weather: wx,
      city: cityKey || '广州', lat: +lat.toFixed(2), lng: +lng.toFixed(2),
      phase: phase,
      sunElevationDeg: +elev.toFixed(2), sunAzimuthDeg: +azim.toFixed(1),
      sunriseHour: +sunrise.toFixed(3), sunsetHour: +sunset.toFixed(3),
      sunriseText: fmtClock(sunrise), sunsetText: fmtClock(sunset),
      dark: r3(dark),
      lightMul: r3(clamp((0.45 + 0.55 * smooth01((elev + 4) / 18)) * wxLight, 0.25, 1.1)),
      golden: r3(clamp(1 - Math.abs(elev - 5) / 10, 0, 1) * clear),
      skyTone: tones.sky, horizonTone: tones.horizon, fogTone: tones.fog,
      shadow: { lengthRatio: elev > 0.5 ? r3(clamp(1 / Math.tan(elev * rad), 0.18, 6)) : 0,
        directionDeg: Math.round((azim + 180) % 360),
        opacity: r3(clamp(0.42 * clear * smooth01(elev / 14), 0, 0.42)),
        blurPx: r3(clamp(6 * scale, 0.6, 6)) },
      streetlight: r3(clamp(smooth01((7 - elev) / 10) + lampBoost * (1 - smooth01((7 - elev) / 10)), 0, 1)),
      litRamp: r3(smooth01((5 - elev) / 10)),
      signRamp: r3(clamp(smooth01((6 - elev) / 10) + lampBoost * 0.5, 0, 1)),
      budget: { newInstances: 0, gradientStops: 3, shadowBlurCapPx: 6 } };
  }
  /* 时段预览（本版 UI 交互一项）：面板上点清晨/正午/黄昏/夜里，
     地图先按那个时段的光影看一眼城里的样子（日出日落按当前城市
     与日子算，清晨取日出后约二十分钟、黄昏取日落前约二十分钟）；
     点「跟随现在」回到店里的时间。只记当次打开游戏期间，不落
     存档、不改经营数值，默认跟随现在、画面零变化。 */
  var DAYLIGHT_PRESETS = { dawn: '清晨', noon: '正午', dusk: '黄昏', night: '夜里' };
  var daylightPreviewPreset = null;
  function daylightPreviewSet(preset) {
    daylightPreviewPreset = own(DAYLIGHT_PRESETS, preset) ? preset : null;
    return daylightPreviewPreset;
  }
  function daylightPreviewMode() { return daylightPreviewPreset || 'live'; }
  function daylightPreviewPlan(o) {
    if (!daylightPreviewPreset) return null;
    o = o || {};
    var base = daylightPlan(Object.assign({}, o, { hour: 12 }));
    var hour = daylightPreviewPreset === 'dawn' ? base.sunriseHour + 0.35
      : daylightPreviewPreset === 'dusk' ? base.sunsetHour - 0.35
      : daylightPreviewPreset === 'night' ? 21.5 : 12.2;
    var plan = daylightPlan(Object.assign({}, o, { hour: hour }));
    plan.preset = daylightPreviewPreset;
    plan.presetLabel = DAYLIGHT_PRESETS[daylightPreviewPreset];
    return plan;
  }
  var DAYLIGHT_PHASE_TEXT = {
    '深夜': '街上安静下来，只有招牌和路灯还亮着。',
    '黎明': '天边刚泛白，街区还没醒透。',
    '清晨': '太阳刚升起来，影子拉得长长的。',
    '上午': '阳光正好，街上的人渐渐多起来。',
    '正午': '日头当空，影子缩在楼脚下。',
    '午后': '日头西斜，影子慢慢往东伸。',
    '黄昏': '影子拉长，招牌和路灯陆续亮起来。',
    '入夜': '天色暗下来，城里的灯火接上了。'
  };
  function daylightHTML(o) {
    o = o || {};
    var live = daylightPlan(o);
    var preview = daylightPreviewPlan(o);
    var shown = preview || live;
    var mode = daylightPreviewMode();
    var btn = function (key, label) {
      return '<button data-dyn-daylight="' + key + '" aria-pressed="' + (mode === key) + '"' +
        (mode === key ? ' disabled' : '') + '>' + label + '</button>';
    };
    return '<div class="dyn-sec"><h4>一天的光影</h4><p>' +
      (preview ? '正看着' + esc(preview.presetLabel) + '的' + esc(shown.city) + '：'
        : '地图跟着店里的时间走，现在是' + esc(live.phase) + '的' + esc(live.city) + '：') +
      esc(DAYLIGHT_PHASE_TEXT[shown.phase] || '') +
      '今天日出约 ' + shown.sunriseText + '、日落约 ' + shown.sunsetText + '。</p><p>' +
      btn('live', '跟随现在') + ' ' + btn('dawn', '清晨') + ' ' + btn('noon', '正午') + ' ' +
      btn('dusk', '黄昏') + ' ' + btn('night', '夜里') + '</p></div>';
  }
  /* ================= v3.20 地图街区质感再靠一档 =================
     向照片级 3D 鸟瞰参考图（高楼群+宽阔大道+江面大桥+远景雾气）
     与 inZOI 明快柔光再靠一档，本批做实三项，纯视觉编排、无随机、
     无副作用、不落存档，五动态与经营数值一字不动，昼夜连续过渡
     （v3.15）照旧只读它的 dark/golden/太阳高度：
       ① 街区立面层次：玻璃幕墙每隔几层一条反光带（晨昏吃暖金）、
          裙楼一圈招牌带（颜色亮度与街区繁荣度、节日同源）、屋顶
          绿化（低层多、高层少，随季节，株数算进既有树冠预算内）。
       ② 街道细节：主干道中央绿化带与行道树间距、路口斑马线条数
          与停止线、商业街路灯密度（越红火的街灯越密，入夜随路灯
          爬坡亮起，不是一齐蹦出来）。
       ③ 大气透视与楼脚柔影：近中远三档向雾色收饱和、抬明度，
          楼脚一圈柔和接触影（太阳越低影子越往外摊、越淡）。
     画面仍在 twin-repo/cityreal.js 既有图层落地（本文件不画图）：
     反光带/招牌带贴 b3-* 立面与 b3-sign，屋顶绿化喂 tree-canopy
     既有实例池，绿化带/行道树喂 trees 与绿地，斑马线喂标线层，
     路灯喂既有路灯层，大气透视喂 skyline 远景档与雾效。预算只
     降不升：不新增实例池，反光带每栋≤8 条、斑马线≤10 条、路灯
     总量封顶且随 detailScale 缩，屋顶绿化株数计入 canopyBlobs
     硬上限之内（至多占一成二）。示意体量图例照旧，不贴实景图。 */
  function blockScenePlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var golden = clamp(num(o.golden, 0), 0, 1) * (1 - dark);
    var wx = wxKey(o);
    var height = clamp(num(o.height, 18), 3, 320);
    var kind = o.kind || 'resi';
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100);
    var fest = festFlagOf(o.festival);
    var material = facadeMaterialPlan({ kind: kind, height: height, dark: dark,
      weather: wx, prosperity: prosperity, detailScale: scale });
    var sign = signPlan({ dark: dark, weather: wx, prosperity: prosperity, festival: fest });
    var green = greenPlan({ season: o.season, dark: dark, weather: wx,
      prosperity: prosperity, detailScale: scale });
    var floors = Math.max(1, Math.round(height / 3.1));
    /* ① 幕墙反光带：玻璃面每 6 层一条、石材每 9 层一条收边带，
       涂料面不做（住宅靠阳台窗格本身分层）；条数封顶 8，拉远
       （detailScale 低）先减条数。晨昏反光带染暖金，正午是天光
       蓝白，入夜沉下去只留一点深蓝。 */
    var bandEvery = material.material === 'glass' ? 6 : material.material === 'stone' ? 9 : 0;
    var bandCount = bandEvery ? clamp(Math.round(floors / bandEvery * (0.5 + 0.5 * scale)), 0, 8) : 0;
    var bandRatios = [];
    for (var i = 0; i < bandCount; i++) bandRatios.push(r3((i + 1) / (bandCount + 1)));
    var bandBaseTone = dark > 0.5 ? '#2E4A63' : material.material === 'glass' ? '#D8EAF6' : '#E4D8C4';
    /* ② 裙楼招牌带：临街的楼（商业/酒店/15 米以上）脚下一圈招牌，
       颜色从街区招牌色板按楼散列取一色，节日换庆典色；带高随
       繁荣度（红火的街招牌做得大），亮度辉光与 signPlan 同源。 */
    var podiumPresent = kind === 'commercial' || kind === 'retail' || kind === 'hotel' || height >= 15;
    var palette = sign.palette;
    var signTone = palette[Math.floor(hash01(o.id, 'podium-sign') * palette.length) % palette.length];
    /* ③ 屋顶绿化：低层与裙楼屋面种得多，超高层只留一小片；占比
       按楼散列分档，季节与绿化同口径。株数上限算进既有树冠
       预算（canopyBlobs 硬上限的一成二以内），不另开实例池。 */
    var seasonMul = { '春': 1.05, '夏': 1, '秋': 0.88, '冬': 0.74 }[green.season];
    var greenShare = clamp((height >= 90 ? 0.1 : height >= 35 ? 0.24 : 0.42) *
      (0.45 + hash01(o.id, 'roof-green') * 0.75) * seasonMul, 0, 0.5);
    return { kind: kind, height: height, material: material.material,
      reflectBand: { present: bandCount > 0, count: bandCount, ratios: bandRatios,
        everyFloors: bandEvery, thicknessM: material.material === 'glass' ? 0.9 : 0.6,
        tone: mixTone(bandBaseTone, '#F2C98A', golden * 0.75),
        opacity: r3(clamp(material.reflect * 0.55 * (1 - dark * 0.65) + golden * 0.2, 0, 0.62)) },
      podiumSign: { present: podiumPresent,
        bandHeightM: r3(clamp(1.1 + prosperity / 100 * 1.3, 1.1, 2.4)),
        tone: signTone, letterTone: dark > 0.5 ? '#FFF3D6' : '#FFFFFF',
        brightness: sign.brightness, glow: sign.glow,
        opacity: r3(clamp(0.55 + scale * 0.4, 0, 0.95)) },
      roofGreen: { share: r3(greenShare),
        tone: green.canopyTones[1], lawnTone: green.lawnTone,
        blobsCap: Math.floor(DETAIL_CAPS.canopyBlobs * 0.12 * scale),
        countsWithin: 'canopyBlobs' },
      budget: { newInstances: 0, bandStripesCap: 8,
        roofGreenBlobsCap: Math.floor(DETAIL_CAPS.canopyBlobs * 0.12 * scale) } };
  }
  /* ② 街道细节：主干道中央绿化带+双侧行道树，支路只行道树；
     树距随繁荣度（红火的街种得密、养护得好），季节与绿化同
     口径。斑马线只在拉近时出条纹（与 roadDetailPlan 同一缩放
     门槛），条数封顶 10。路灯密度随繁荣度，亮度跟 v3.15 路灯
     爬坡（streetlight）走，黄昏陆续亮；总量封顶随预算缩。 */
  function streetScenePlan(o) {
    o = o || {};
    var kind = o.kind || 'major';
    var major = kind === 'major' || kind === 'highway';
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = wxKey(o);
    var zoom = clamp(num(o.zoom, 14), 10, 18);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var prosperity = clamp(num(o.prosperity, 50), 0, 100);
    var fest = festFlagOf(o.festival);
    var road = roadDetailPlan({ kind: kind, dark: dark, weather: wx, zoom: zoom });
    var green = greenPlan({ season: o.season, dark: dark, weather: wx,
      prosperity: prosperity, detailScale: scale });
    var lampRamp = o.streetlight != null ? clamp(num(o.streetlight, 0), 0, 1) : dark;
    var near = clamp((zoom - 12.8) / 2.2, 0, 1);
    var stripes = road.crosswalk ? clamp(Math.round(4 + near * 6), 4, 10) : 0;
    return { kind: kind,
      median: { present: major, widthM: major ? 3.2 : 0,
        tone: green.lawnTone, canopyTone: green.canopyTones[0],
        treeSpacingM: r3(clamp(13 - prosperity / 100 * 4, 9, 13)) },
      sidewalkTrees: { spacingM: r3(clamp((major ? 11 : 13) - prosperity / 100 * 3, 8, 13)),
        canopyTones: green.canopyTones, pitTone: dark > 0.5 ? '#2E3742' : '#B9B2A2',
        density: green.canopyDensity },
      crosswalk: { present: stripes > 0, stripes: stripes, stripeWidthM: 0.45,
        opacity: road.markingOpacity, tone: road.markingTone,
        stopLine: stripes > 0 },
      lamps: { per100m: major ? clamp(Math.round(6 + prosperity / 100 * 8), 6, 14)
          : clamp(Math.round(4 + prosperity / 100 * 5), 4, 9),
        sides: major ? 2 : 1,
        glow: r3(clamp(lampRamp * (0.45 + prosperity / 100 * 0.55) * (fest ? 1.1 : 1), 0, 1)),
        tone: fest && dark > 0.3 ? '#FFC978' : '#FFD98A',
        haloRadiusM: r3(clamp(5 + prosperity / 100 * 4, 5, 9)),
        totalCap: Math.floor(320 * scale) },
      cornerRadiusM: major ? 9 : 5,
      budget: { newInstances: 0, crosswalkStripesCap: 10, lampCap: Math.floor(320 * scale) } };
  }
  /* ③ 大气透视与楼脚柔影：离得越远的楼群越向雾色靠、饱和越低
     （参考图远景江岸楼群就是这样淡下去的），雨雾天收得更狠，
     晴天只留薄薄一层；楼脚接触影白天托住楼体、太阳越低摊得
     越开越淡，入夜交给灯火、影子收掉。只给三档系数与渐变
     停靠点，不新增实例，柔边随 detailScale 缩。 */
  function aerialTonePlan(o) {
    o = o || {};
    var dark = clamp(num(o.dark, 0), 0, 1);
    var wx = wxKey(o);
    var scale = clamp(num(o.detailScale, 0.82), 0.1, 1);
    var fogBase = { sun: 0.32, cloud: 0.45, rain: 0.62, storm: 0.72, snow: 0.58, fog: 0.92, heat: 0.2, cold: 0.56 }[wx];
    var elev = o.sunElevationDeg != null && isFinite(Number(o.sunElevationDeg))
      ? clamp(Number(o.sunElevationDeg), -18, 90) : (dark > 0.5 ? -10 : 45);
    var haze = clamp(fogBase * (1 - dark * 0.3), 0.08, 0.92);
    var band = function (f) {
      return { mixToFog: r3(clamp(haze * f, 0, 0.85)),
        saturationMul: r3(clamp(1 - haze * f * 0.55, 0.45, 1)),
        lift: r3(clamp(haze * f * 0.4, 0, 0.4)) };
    };
    return { weather: wx, haze: r3(haze),
      fogTone: typeof o.fogTone === 'string' && /^#[0-9A-Fa-f]{6}$/.test(o.fogTone)
        ? o.fogTone.toUpperCase() : atmospherePlan({ dark: dark, weather: wx }).fogTone,
      bands: { near: band(0.12), mid: band(0.45), far: band(1) },
      horizonHaze: { opacity: r3(clamp(0.18 + haze * 0.5, 0.18, 0.68)), gradientStops: 4 },
      contactShade: { tone: '#22303E',
        opacity: r3(clamp((0.1 + 0.24 * smooth01(elev / 22)) * (1 - dark * 0.75), 0, 0.34)),
        radiusScale: r3(clamp(1.2 - smooth01(elev / 30) * 0.14, 1.06, 1.2)),
        blurPx: r3(clamp(8 * scale, 0.8, 8)) },
      budget: { newInstances: 0, gradientStops: 4, blurCapPx: 8 } };
  }
  /* 地图上看什么（本版 UI 交互一项）：招牌与灯火、街区绿化、
     路面标线三样可各自收起/挂回，想清净看街景或只看路网都行。
     默认全开、画面与从前一字不差；只记当次打开游戏期间，不落
     存档、不改经营数值。开关状态不只靠颜色：按钮上写明「开 ✓/
     关」并带 aria-pressed，触控高度 44px；切换是即时显隐，
     减少动态时不做过渡（transitionMs 为 0）。 */
  var MAP_LAYER_DEFS = [
    { key: 'signs', label: '招牌与灯火' },
    { key: 'green', label: '街区绿化' },
    { key: 'roads', label: '路面标线' }
  ];
  var mapLayerState = { signs: true, green: true, roads: true };
  function mapLayerToggle(key) {
    if (!own(mapLayerState, key) && !MAP_LAYER_DEFS.some(function (d) { return d.key === key; })) return null;
    mapLayerState[key] = !mapLayerState[key];
    return { key: key, on: mapLayerState[key] };
  }
  function mapLayerPlan(o) {
    o = o || {};
    var items = MAP_LAYER_DEFS.map(function (d) {
      return { key: d.key, label: d.label, on: !!mapLayerState[d.key],
        text: d.label + ' · ' + (mapLayerState[d.key] ? '开 ✓' : '关') };
    });
    return { layers: { signs: !!mapLayerState.signs, green: !!mapLayerState.green,
        roads: !!mapLayerState.roads },
      items: items,
      allOn: items.every(function (it) { return it.on; }),
      transitionMs: o.reducedMotion ? 0 : 180 };
  }
  function mapLayerHTML(o) {
    var plan = mapLayerPlan(o);
    var off = plan.items.filter(function (it) { return !it.on; })
      .map(function (it) { return it.label; });
    return '<div class="dyn-sec"><h4>地图上看什么</h4><p>' +
      (plan.allOn ? '招牌灯火、街区绿化和路面标线都挂在地图上，想清净些看街景可以先收起一样。'
        : '已经收起' + esc(off.join('、')) + '，点回来就重新挂上。') + '</p><p>' +
      '<span style="display:flex;flex-wrap:wrap;gap:8px">' +
      plan.items.map(function (it) {
        return '<button data-dyn-layer="' + it.key + '" aria-pressed="' + it.on +
          '" style="min-height:44px;white-space:normal;line-height:1.35;padding:6px 12px">' + esc(it.text) + '</button>';
      }).join('') + '</span></p></div>';
  }

  /* 总编排：一处取齐四项，输入全是游戏世界已有口径（时段/天气/繁荣度/
     缩放/门店数），集成组每帧或每档变化时读一次即可，不新增请求。
     v2.95 追加 bridge/waterfront/facadeMaterial 三项，原有键值不变。 */
  function mapRenderPlan(o) {
    o = o || {};
    /* v2.97 C6 调用方没给门店数/繁荣度时读真实门店面貌定预算
       与定色，不拿默认值（8 店/50 分）冒充；给了就以给的为准。 */
    var realStores = openStores();
    var storesIn = o.stores != null ? o.stores : (gameRef() ? realStores.length : 8);
    var budget = detailBudget(Object.assign({}, o, { stores: storesIn }));
    var atmo = atmospherePlan(o);
    var dark = atmo.dark;
    var prosperity;
    if (o.prosperity != null) prosperity = clamp(num(o.prosperity, 50), 0, 100);
    else if (realStores.length) {
      var revAvg = realStores.reduce(function (a, s) { return a + Math.max(0, num(s.revenue, 0)); }, 0) / realStores.length;
      prosperity = streetProsperity({ own: realStores.length, rivals: 0,
        flow: clamp(revAvg / 6000, 0.2, 2.2), vacant: 0.12 }).score;
    } else prosperity = 50;
    var festRaw = o.festival !== undefined ? o.festival : festivalOf(Math.round(num(o.day, nowDay())));
    var fest = (festFlagOf(festRaw) && festRaw !== true) ? festRaw : null;
    var festFlag = festFlagOf(festRaw);
    /* v2.98 天气一路喂到立面/标线/绿化/招牌：高温寒潮两档在总编排
       里真生效（此前这四项没接天气），晴天数值与从前一致。 */
    var daylight = daylightPlan({ hour: o.hour, day: o.day, city: o.city, lat: o.lat, lng: o.lng,
      weather: atmo.weather, detailScale: budget.detailScale });
    return { budget: budget, atmosphere: atmo,
      facade: { office: facadePlan({ id: 'office', kind: 'office', height: 110, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }),
        resi: facadePlan({ id: 'resi', kind: 'resi', height: 54, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }),
        low: facadePlan({ id: 'low', kind: 'resi', height: 15, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }) },
      roof: { high: roofPlan({ id: 'high', height: 110, dark: dark, detailScale: budget.detailScale }),
        mid: roofPlan({ id: 'mid', height: 45, dark: dark, detailScale: budget.detailScale }) },
      road: { major: roadDetailPlan({ kind: 'major', dark: dark, weather: atmo.weather, zoom: budget.zoom }),
        minor: roadDetailPlan({ kind: 'minor', dark: dark, weather: atmo.weather, zoom: budget.zoom }) },
      river: riverPlan({ dark: dark, weather: atmo.weather, spanM: o.spanM, detailScale: budget.detailScale }),
      green: greenPlan({ season: o.season, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }),
      sign: signPlan({ dark: dark, weather: atmo.weather, prosperity: prosperity, festival: festFlag }),
      bridge: bridgePlan({ dark: dark, weather: atmo.weather, spanM: o.spanM, prosperity: prosperity, festival: festFlag, detailScale: budget.detailScale }),
      waterfront: waterfrontPlan({ dark: dark, weather: atmo.weather, prosperity: prosperity, festival: festFlag, detailScale: budget.detailScale }),
      facadeMaterial: { glass: facadeMaterialPlan({ kind: 'office', height: 110, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }),
        stone: facadeMaterialPlan({ kind: 'hotel', height: 54, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }),
        coating: facadeMaterialPlan({ kind: 'resi', height: 18, dark: dark, weather: atmo.weather, prosperity: prosperity, detailScale: budget.detailScale }) },
      weatherVisual: wxVisualPlan({ weather: atmo.weather, dark: dark, detailScale: budget.detailScale }),
      /* v2.99 地标扩围：按当前城市出本城地标，没给城市按广州
         既有画面；原有键值一字不变。 */
      landmarks: landmarkPlan({ city: o.city, dark: dark, weather: atmo.weather,
        prosperity: prosperity, festival: festFlag, detailScale: budget.detailScale }),
      /* v3.15 昼夜连续过渡：太阳位置/天空三色/影子/灯光爬坡，
         正午晴天与深夜锚定既有画面，原有键值一字不变。 */
      daylight: daylight,
      /* v3.20 街区质感：立面反光带/裙楼招牌带/屋顶绿化、街道
         绿化带与斑马线与路灯密度、大气透视与楼脚柔影，只读
         daylight 的 dark/golden/太阳高度与路灯爬坡，不新增
         实例池，原有键值一字不变。layers 是面板「地图上看
         什么」三样开关，默认全开。 */
      blockScene: { office: blockScenePlan({ id: 'office', kind: 'office', height: 110, dark: dark, golden: daylight.golden, weather: atmo.weather, season: o.season, prosperity: prosperity, festival: festFlag, detailScale: budget.detailScale }),
        resi: blockScenePlan({ id: 'resi', kind: 'resi', height: 54, dark: dark, golden: daylight.golden, weather: atmo.weather, season: o.season, prosperity: prosperity, festival: festFlag, detailScale: budget.detailScale }),
        low: blockScenePlan({ id: 'low', kind: 'resi', height: 15, dark: dark, golden: daylight.golden, weather: atmo.weather, season: o.season, prosperity: prosperity, festival: festFlag, detailScale: budget.detailScale }) },
      streetScene: { major: streetScenePlan({ kind: 'major', dark: dark, weather: atmo.weather, zoom: budget.zoom, season: o.season, prosperity: prosperity, festival: festFlag, streetlight: daylight.streetlight, detailScale: budget.detailScale }),
        minor: streetScenePlan({ kind: 'minor', dark: dark, weather: atmo.weather, zoom: budget.zoom, season: o.season, prosperity: prosperity, festival: festFlag, streetlight: daylight.streetlight, detailScale: budget.detailScale }) },
      aerial: aerialTonePlan({ dark: dark, weather: atmo.weather,
        sunElevationDeg: daylight.sunElevationDeg, fogTone: daylight.fogTone,
        detailScale: budget.detailScale }),
      layers: mapLayerPlan(o),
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
    wxOpsFactors: wxOpsFactors, WX_OPS: WX_OPS, wxOutlook: wxOutlook,
    wxImpactText: wxImpactText, wxCityLoss: wxCityLoss, wxCityKey: wxCityKey,
    wxStoreFactor: wxStoreFactor, wxStoreParts: wxStoreParts, wxTakeoutFactor: wxTakeoutFactor,
    wxNewsTick: wxNewsTick, wxCardHTML: wxCardHTML, wxStoreLine: wxStoreLine,
    wxVisualPlan: wxVisualPlan,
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
    bridgePlan: bridgePlan, waterfrontPlan: waterfrontPlan, facadeMaterialPlan: facadeMaterialPlan,
    landmarkPlan: landmarkPlan,
    landmarkLabelPlan: landmarkLabelPlan, landmarkLabelHTML: landmarkLabelHTML,
    landmarkLabelSet: landmarkLabelSet, landmarkLabelMode: landmarkLabelMode,
    landmarkSeenToggle: landmarkSeenToggle, landmarkSeenPlan: landmarkSeenPlan,
    landmarkSeenClear: landmarkSeenClear,
    daylightPlan: daylightPlan, daylightHTML: daylightHTML,
    daylightPreviewSet: daylightPreviewSet, daylightPreviewMode: daylightPreviewMode,
    daylightPreviewPlan: daylightPreviewPlan,
    blockScenePlan: blockScenePlan, streetScenePlan: streetScenePlan,
    aerialTonePlan: aerialTonePlan,
    mapLayerPlan: mapLayerPlan, mapLayerToggle: mapLayerToggle,
    mapLayerHTML: mapLayerHTML };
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
