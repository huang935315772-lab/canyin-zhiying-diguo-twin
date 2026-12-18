/* ================= 合理性清假数（sandbox/fix434.js）v4.34 =================
 * 覆盖一组总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销多数行/质量安全/运营管理/拓展建设/法务合规/
 * CEO 办公室/战略数据/财务管理，v4.30 已清信息技
 * 术/审计风控/客户服务，v4.31 已清配送管理，v4.32
 * 已清财务两张报表行，v4.33 已清预算/城市分布/证照
 * 范围等，这回避开已清的，只补品牌营销漏下的一摊）：
 *   品牌营销中心（mkt）「会员总数」页眉格与「会员
 *   运营」里的「储值余额」行。这两格没进 deptCaliber-
 *   Live 的现算名单，靠 deptWorkbench 里一段旧拼接读
 *   会员账：账在时数是对的，可读不到时储值行留着写
 *   死的「¥386 万」冒充现数，读到空值还会摆成 ¥0，
 *   会员数也不带单位（grep 核过：这两格不在 fix430/
 *   fix431/fix432 的名单里）。改照会员账现算：会员总
 *   数读 GAME.sel.memberTotal()，储值余额读
 *   GAME.sel.storedLiability()（欠会员的钱，照余额摆）。
 * 真账不在场、形状不对或读数不是数时明说暂缺，不留
 * 写死的旧数、不编数。只改卡面话，不动一笔经营数
 * 值、不落存档键；别组一律不碰。
 * 集成（集成组）：
 *   - 拼版位置：排在 hq.js 之后（读会员账的现成读
 *     数，守卫读取，在前也不报错、只是明说暂缺）；
 *     拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - hq.js 调用点：deptWorkbench 里 fix432DeptLive(d)
 *     之后紧跟一行
 *       if (typeof fix434DeptLive === 'function') fix434DeptLive(d);
 *     wb.js 的 deptWorkbench 同样在 fix432DeptLive(d)
 *     之后加同一行。两处原有那段读 memberTotal/
 *     storedLiability 的旧拼接（hq.js、wb.js 里
 *     d.id === 'mkt' 那一小段）一并删掉：它排在本行
 *     之后，会把暂缺盖回 ¥0、把人数的单位抹掉，留着
 *     两份对不上。
 * 函数名查重：fix434 / _f434 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
function _f434SelNum(name) {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel ||
        typeof GAME.sel[name] !== 'function') return null;
    var v = GAME.sel[name]();
    return (typeof v === 'number' && isFinite(v) && v >= 0) ? v : null;
  } catch (e) { return null; }
}
/* 会员总数：照会员账现算，没账暂缺 */
function _f434MemberTxt() {
  var n = _f434SelNum('memberTotal');
  if (n == null) return '暂缺';
  return Math.round(n).toLocaleString('zh-CN') + ' 人';
}
/* 储值余额：照会员账上欠会员的余额摆，没账暂缺 */
function _f434StoredTxt() {
  var yuan = _f434SelNum('storedLiability');
  if (yuan == null) return '暂缺';
  return '¥' + Math.round(yuan).toLocaleString('zh-CN');
}
/* 照 deptCaliberLive 同路数：逐行覆盖卡面话，返回原
 * 部门对象；只认 mkt 一组，别组原样返回。 */
function fix434DeptLive(d) {
  if (!d || typeof d !== 'object') return d;
  if (d.id !== 'mkt') return d;
  var fix = function (label, value) {
    var out = null;
    try {
      if (label === '会员总数') out = _f434MemberTxt();
      else if (label === '储值余额') out = _f434StoredTxt();
    } catch (e) { out = '暂缺'; }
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
/* ================= 合理性清假数结束 v4.34 ================= */
