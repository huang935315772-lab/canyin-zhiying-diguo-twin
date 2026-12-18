/* ================= 合理性清假数（sandbox/fix450.js）v4.50 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.48 已清供应链/品牌
 * 营销/质量安全/运营管理/拓展建设/法务合规/CEO 办
 * 公室/战略数据/财务管理/信息技术/审计风控/客户服
 * 务/配送管理/预算/城市分布/证照/会员/储值/部门档
 * 案三行店数/工作报告/组织架构岗位在岗/任务管理/会
 * 议管理/部门设置协作与任免名单/岗位管理职级/招聘
 * 配置在招岗位表与推进面试回话/会议发起回话，这回
 * 避开已清的，只补部门工作台还写死的两摊）：
 *   ① wb.js DEPT_VP 写死 14 个部门的副职姓名（陈
 *      晓/李秀英/王磊……），deptX 把它摆进页眉、组
 *      织架构与部门档案。人调走了、升上去了、离职
 *      了，这行都不动，还摆着开局那个人。真名册在
 *      EMP 里：本部门 level 是副总监（CEO 办公室是
 *      办公室副主任）的在职员工就是现任副职。改照
 *      名册现算：有人摆真名（不止一位就都摆出来），
 *      没人或名册不在场明说暂缺，不留写死姓名、不
 *      编人。已离职的不算现任。
 *   ② wb.js DEPT_ASSETS 资产表除 fix435 已清的三行
 *      店数（运营手册册数/冷链监控店数/配送范围图
 *      店数，照门店总数现算，本文件不重复碰）外，
 *      其余行数量也都是写死的：战略分析终端 4 台、
 *      巡店车辆 3 辆、中央仓库 2,400㎡、品牌素材库
 *      12,400 项、服务器 23 台、客服坐席 18 席……
 *      账上没有这些设备的台账，买了卖了这行都不
 *      动。改明说数量暂缺：纯数量格整格换「数量暂
 *      缺」（面积格换「面积暂缺」），带说明的格保
 *      留说明、数量那截换暂缺（如「视频会议系统
 *      （数量暂缺）」）；没写数量的格（如「金蝶云 ·
 *      已上线」「WMS v2」）原样保留。fix435 那三行
 *      原样返回，集成时排在 fix435 之后串起来用，
 *      店数照旧现算、不被本文件盖成暂缺。
 * 只改卡面话，不动一笔经营数值、不落存档键、不改原
 * 资产表与名册（资产表返回新表）；部门对不上、形状
 * 不对时副职明说暂缺、资产表原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 与 fix435.js 之后（守卫
 *     读取 EMP 名册，在前也不报错、只是副职明说暂
 *     缺）；拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - wb.js 调用点一（副职）：deptX 里
 *       vp: DEPT_VP[d.id] || '',
 *     改成
 *       vp: (typeof fix450VpLive === 'function'
 *         ? fix450VpLive(d) : (DEPT_VP[d.id] || '')),
 *     页眉（wb.js:98）、组织架构（wb.js:260）、部
 *     门档案（wb.js:347）三处摆 x.vp 的地方不用再
 *     改；portraitImg(x.vp) 拿到「暂缺」时照无头像
 *     处理即可。注意 deptX 有 d._x 缓存，人事变动
 *     后既有清缓存的路子照旧，本文件不另加缓存；
 *   - wb.js 调用点二（资产表）：wbProfile 摆资产表
 *     那行（wb.js:348）现已串了 fix435，再串一层：
 *       (typeof fix450AssetsLive === 'function'
 *         ? fix450AssetsLive(d,
 *             (typeof fix435AssetsLive === 'function'
 *               ? fix435AssetsLive(d, x.assets)
 *               : x.assets))
 *         : (typeof fix435AssetsLive === 'function'
 *             ? fix435AssetsLive(d, x.assets)
 *             : x.assets)).map(...)
 *     其余摆法不动。wb.js:851/1755/2116 三处直接读
 *     DEPT_VP.ops 派活给运营副职的，不在本文件范围
 *     （那是办事派给谁，不是卡面摆谁），集成组另行
 *     评估要不要一并改照名册。
 * 函数名查重：fix450 / _f450 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 本部门现任副职照 EMP 名册现算：level 对上本部门副
 * 职头衔（副总监，CEO 办公室是办公室副主任）的在职
 * 员工；头衔对不上时退而认另一副职头衔。没人或名册
 * 不在场明说暂缺。 */
function fix450VpLive(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' || !d.id) {
    return '暂缺';
  }
  var book = null;
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) book = EMP;
  } catch (e) {}
  if (!book) return '暂缺';
  var title = '副总监';
  try {
    if (typeof vpTitle === 'function') title = vpTitle(d) || title;
    else if (d.id === 'ceo') title = '办公室副主任';
  } catch (e) { if (d.id === 'ceo') title = '办公室副主任'; }
  var mine = book.filter(function (e) {
    return e && typeof e === 'object' && e.dept === d.id &&
      typeof e.name === 'string' && e.name.trim() &&
      e.status !== '离职';
  });
  var hit = mine.filter(function (e) { return e.level === title; });
  if (!hit.length) {
    hit = mine.filter(function (e) {
      return e.level === '副总监' || e.level === '办公室副主任';
    });
  }
  if (!hit.length) return '暂缺';
  var names = [];
  hit.forEach(function (e) {
    var n = e.name.trim().slice(0, 24);
    if (names.indexOf(n) < 0) names.push(n);
  });
  return names.join('、');
}
/* fix435 已照店数现算的三行，本文件原样放过不重复碰 */
var _F450_SKIP = {
  ops: { '门店运营手册 V3': 1 },
  qa: { '冷链温度监控': 1 },
  dlv: { '配送范围图': 1 },
};
/* 一格数量话改暂缺：纯数量整格换，带说明的保留说明。
 * 没写数量的格返回 null 表示原样保留。 */
function _f450QtyTxt(cell) {
  if (typeof cell !== 'string') return null;
  var s = cell.trim();
  if (!s || s.indexOf('暂缺') >= 0) return null;
  var m = /^([\d,]+(?:\.\d+)?)\s*(台|间|册|辆|项|套|组|席|个|域|店|人|㎡)?\s*(?:·\s*(.+))?$/
    .exec(s);
  if (!m) return null;
  var what = m[2] === '㎡' ? '面积暂缺' : '数量暂缺';
  var rest = m[3] ? m[3].trim() : '';
  return rest ? rest + '（' + what + '）' : what;
}
/* 资产表里写死的数量明说暂缺，其余原样；返回新表，
 * 不改原资产表。 */
function fix450AssetsLive(d, assets) {
  if (!d || typeof d !== 'object' || !Array.isArray(assets)) {
    return assets;
  }
  var skip = _F450_SKIP[d.id] || {};
  return assets.map(function (row) {
    if (!Array.isArray(row) || skip[row[0]]) return row;
    var txt = _f450QtyTxt(row[1]);
    if (txt == null) return row;
    var out = row.slice();
    out[1] = txt;
    return out;
  });
}
/* ================= 合理性清假数结束 v4.50 ================= */
