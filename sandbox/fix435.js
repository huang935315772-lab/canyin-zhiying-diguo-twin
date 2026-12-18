/* ================= 合理性清假数（sandbox/fix435.js）v4.35 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销多数行/质量安全/运营管理/拓展建设/法务合规/
 * CEO 办公室/战略数据/财务管理，v4.30 已清信息技
 * 术/审计风控/客户服务，v4.31 已清配送管理，v4.32
 * 已清财务两张报表行，v4.33 已清预算/城市分布/证照
 * 范围等，v4.34 已清品牌营销会员总数/储值余额，这
 * 回避开已清的，只补部门档案漏下的一摊）：
 *   部门档案「办公设备与资产」表里三行写死开局店
 *   数：运营管理中心「门店运营手册 V3」68 册、质量
 *   安全中心「冷链温度监控」68 店在线、配送管理中
 *   心「配送范围图」68 店（wb.js 的 DEPT_ASSETS，
 *   grep 核过：这三行不在 deptCaliberLive 的现算名
 *   单里，也没被 fix430–fix434 碰过）。店开了关了
 *   这三行都不动，还摆着开局的 68。改照门店总数账
 *   GAME.sel.storeCount() 现算，眼下几家店就摆几
 *   家；手册照一家一册摆，监控与范围图照店数摆。
 * 真账不在场、形状不对或读数不是数时明说暂缺，不留
 * 写死的 68、不编数。只改卡面话，不动一笔经营数
 * 值、不落存档键、不改原资产表（返回新表）；别组
 * 一律原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读门店总数账的现
 *     成读数，守卫读取，在前也不报错、只是明说暂
 *     缺）；拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbProfile 里摆资产表那行
 *       x.assets.map(...)
 *     改成先过一遍
 *       (typeof fix435AssetsLive === 'function'
 *         ? fix435AssetsLive(d, x.assets) : x.assets).map(...)
 *     其余摆法不动。
 * 函数名查重：fix435 / _f435 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
/* 眼下几家店：照门店总数账现算，没账暂缺 */
function _f435StoreCount() {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.sel ||
        typeof GAME.sel.storeCount !== 'function') return null;
    var v = GAME.sel.storeCount();
    return (typeof v === 'number' && isFinite(v) && v >= 0)
      ? Math.round(v) : null;
  } catch (e) { return null; }
}
/* 三行写死 68 的资产行照店数现算，其余行原样；
 * 返回新表，不改原资产表。 */
function fix435AssetsLive(d, assets) {
  if (!d || typeof d !== 'object' || !Array.isArray(assets)) {
    return assets;
  }
  var want = {
    ops: { '门店运营手册 V3': '册' },
    qa: { '冷链温度监控': '店在线' },
    dlv: { '配送范围图': '店' },
  }[d.id];
  if (!want) return assets;
  var n = _f435StoreCount();
  return assets.map(function (row) {
    if (!Array.isArray(row) || !want[row[0]]) return row;
    var out = row.slice();
    out[1] = n == null ? '暂缺'
      : n.toLocaleString('zh-CN') + ' ' + want[row[0]];
    return out;
  });
}
/* ================= 合理性清假数结束 v4.35 ================= */
