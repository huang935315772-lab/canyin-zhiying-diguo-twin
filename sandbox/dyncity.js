/* ================= 动态城市 · v2.35（sandbox/dyncity.js 拼入，务必与源文件同步改） =================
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

  var api = { hourCurve: hourCurve, pedLevel: pedLevel, riderDemand: riderDemand, riderSpeedFactor: riderSpeedFactor, streetProsperity: streetProsperity, envFactors: envFactors };
  root.DynCity = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
