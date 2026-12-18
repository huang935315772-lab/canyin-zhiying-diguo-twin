/* ================= 合理性清假数（sandbox/fix431.js）v4.31 =================
 * 覆盖一组总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销/质量安全/运营管理/拓展建设/法务合规/CEO 办
 * 公室/战略数据/财务管理，v4.30 已清信息技术/审计
 * 风控/客户服务，这回避开已清的）：
 *   配送管理中心（dlv）：页眉四格「今日配送/准时率/
 *   在途订单/外卖回头指数」在总部卡上一直是静态
 *   「—」，跑多久都不动（配送那摊自己的页眉读数没
 *   接进总部这条路，另一条路接了也摆在旧格子上没摆
 *   出来）。改照配送账 delivCenterAgg() 现算：今日送
 *   了几单、在途几单；准时率今日还没单时明说「今日
 *   还没单」、不摆没单也满分的假数；外卖回头指数照
 *   配送账上记着的现数摆并标清开局 41、不是实测复
 *   购率，账上没记时明说暂缺。
 * 真账不在场、形状不对或读数不是数时明说暂缺，不留
 * 旧话、不编数。只改卡面话，不动一笔经营数值、不落
 * 存档键；别组一律不碰。
 * 集成（集成组）：
 *   - 拼版位置：排在 hq.js、delivery-center.js 之后
 *     （读配送账的现成读数，守卫读取，在前也不报错、
 *     只是明说暂缺）；拼版清单加本文件一块，并同步
 *     twin 仓库 sandbox/ 镜像再拼版；
 *   - hq.js 调用点：deptWorkbench 里 fix430DeptLive(d)
 *     之后紧跟一行
 *       if (typeof fix431DeptLive === 'function') fix431DeptLive(d);
 *     wb.js 的 deptWorkbench 同样在 fix430DeptLive(d)
 *     之后加同一行（那边原有 dlvKpis 一行把新格子换
 *     到没摆出来的那份上、且没单摆满分准时率，本行
 *     就地改摆出来的格子，那行可一并删掉免得两份对
 *     不上）。
 * 函数名查重：fix431 / _f431 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
function _f431Num(v) {
  return (typeof v === 'number' && isFinite(v) && v >= 0)
    ? Math.round(v) : null;
}
function _f431Pct(v) {
  return (typeof v === 'number' && isFinite(v) && v >= 0 && v <= 100)
    ? Math.round(v * 10) / 10 : null;
}
function _f431Agg() {
  try {
    if (typeof delivCenterAgg !== 'function') return null;
    var v = delivCenterAgg();
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
  } catch (e) { return null; }
}
/* 外卖回头指数照配送账上记着的现数：账上没记就暂缺。
 * 它开局就是 41、靠差评好评推着走，不是实测复购率。 */
function _f431Repurchase() {
  try {
    if (typeof dlvCenterState !== 'function') return null;
    var st = dlvCenterState();
    if (!st || typeof st !== 'object' || !st.stats ||
        typeof st.stats !== 'object') return null;
    return _f431Pct(st.stats.repurchase);
  } catch (e) { return null; }
}
/* 配送管理：照配送账现算，没账暂缺 */
function _f431DlvValue(label) {
  var v = _f431Agg();
  if (!v) return '暂缺';
  if (label === '今日配送') {
    var today = _f431Num(v.todayDeliv);
    return today == null ? '暂缺' : today + ' 单';
  }
  if (label === '在途订单') {
    var active = _f431Num(v.active);
    return active == null ? '暂缺' : active + ' 单';
  }
  if (label === '准时率') {
    var done = _f431Num(v.todayDeliv);
    if (done == null) return '暂缺';
    if (!done) return '今日还没单';
    var rate = _f431Pct(v.onTimeRate);
    return rate == null ? '暂缺' : rate + '%';
  }
  if (label === '外卖回头指数' || label === '复购率') {
    var rep = _f431Repurchase();
    return rep == null ? '暂缺'
      : rep + '（开局 41 · 不是实测）';
  }
  return null;
}
/* 照 deptCaliberLive 同路数：逐行覆盖卡面话，返回原
 * 部门对象；只认 dlv 一组，别组原样返回。 */
function fix431DeptLive(d) {
  if (!d || typeof d !== 'object') return d;
  if (d.id !== 'dlv') return d;
  var fix = function (label, value) {
    var out = null;
    try { out = _f431DlvValue(label); } catch (e) { out = '暂缺'; }
    return out == null ? value : out;
  };
  (d.kpis || []).forEach(function (k) {
    if (k) k[1] = fix(k[0], k[1]);
  });
  (d.mods || []).forEach(function (m) {
    ((m && m.rows) || []).forEach(function (r) {
      if (r) r[1] = fix(r[0], r[1]);
    });
  });
  return d;
}
/* ================= 合理性清假数结束 v4.31 ================= */
