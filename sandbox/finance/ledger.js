/* ================= 企业估值 · 总账与明细账（sandbox/finance/ledger.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：会计核算层的总账/明细账结构与查询——finHistory 月度快照即本层
 * 的账：group 字段是集团总账行、perStore 是逐店明细账行、cohorts 是按城市/
 * 聚合组汇总的分户账。本文件含 cohorts 分组构建（_valBuildCohorts）与账龄/
 * 基期统计查询（valHistoryStats）；采集与入账在 accounting.js，报表在
 * statements.js。
 *
 * 【与运营账本的关系（口径铁律）】
 * 游戏里只有一本资金账：现有经营系统的 money 账本（GAME.state.money）是资金
 * 事实的唯一权威——现金、债务、每一笔收支以它为准。本文件的会计总账/明细账
 * 不是第二本现金账：它按 VALUATION-DESIGN.md 的月度快照与备考口径，从各经营
 * 系统（money / stores / SIM 结算 / delivery 台账等）只读采集、派生生成，
 * 只服务于财务报表与估值；会计账永不回写运营账本，任何一分钱的出入都不会
 * 因为本层而发生。若两边数字不一致，以 money 账本为准，差异在估值报告的
 * 数据完整性说明中披露。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* cohorts（稿 §2.2 / §5.3 / 拍板题 ⑦）：详细店按城市分组；聚合门店
 * （总店数 − 详细店数）无个体账、亦无城市分布账，单列一个 agg 组，
 * 营收按详细店单店月均 × 组内店数估算并标 estimated —— 城市分布缺口
 * 在报告数据完整性说明中披露，不假装按城市拆开。 */
function _valBuildCohorts(perStore, groupEbitdaC, groupRevC) {
  var cohorts = [];
  var byCity = {};
  (perStore || []).forEach(function (p) {
    var city = p.city || '未登记城市';
    var c = byCity[city] || (byCity[city] = { key: 'city-' + city, city: city, stores: 0, revC: 0, ebitdaC: null, source: 'live' });
    c.stores++; c.revC += p.revC || 0;
  });
  for (var k in byCity) cohorts.push(byCity[k]);
  var total = 0, detailed = 0;
  try { total = (GAME.state.stores && GAME.state.stores.total) || 0; detailed = (GAME.state.stores && GAME.state.stores.list || []).length; } catch (e) {}
  var aggN = Math.max(0, total - detailed);
  if (aggN > 0 && detailed > 0 && groupRevC > 0) {
    cohorts.push({ key: 'agg', city: '聚合门店组', stores: aggN, revC: Math.round(groupRevC / detailed * aggN), ebitdaC: Math.round(groupEbitdaC / detailed * aggN), source: 'estimated' });
  }
  return cohorts;
}

/* 基期统计：真实快照月数与拼凑月数分开（稿 §2.2 / 拍板题 ①）。 */
function valHistoryStats() {
  var st = vstate();
  var live = st.finHistory.filter(function (s) { return s.source === 'live'; });
  var stitched = st.finHistory.filter(function (s) { return s.source === 'stitched'; });
  return { liveMonths: live.length, stitchedMonths: stitched.length, totalMonths: st.finHistory.length, stitchedRetired: live.length >= 12 };
}
