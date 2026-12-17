/* ================= 企业估值 · 正常化财务调整（sandbox/finance/adjustments.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：正常化调整台账（稿 §3）——调整的登记、审核（含黑名单驳回）、
 * 已审合计与正常化 EBITDA 计算。调整只影响估值口径，不动一分钱。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* ================= 正常化调整台账（稿 §3） =================
 * 一条调整 = 一个可审计对象；必须经审核（status 已审）才进估值口径，
 * 批准只影响估值口径、不动一分钱。黑名单品类（日常经营费用等）在
 * 审核驳回路径里单列（稿 §3.2 黑名单）。 */
var VAL_ADJ_CATEGORIES = { nonRecurring: '一次性损益', nonOperating: '非经常性费用', relatedParty: '关联方交易', founderPay: '管理层薪酬', impairment: '资产减值', closureLoss: '门店关闭损失', lease: '租赁口径', preOpening: '开店前期费用', capex: '资本性支出', maintCapex: '维护性资本开支' };
var VAL_ADJ_BLACKLIST = ['日常食材', '日常人工', '日常租金', '常态营销', '例行维修'];
function valAddAdjustment(adj) {
  var st = vstate();
  if (!adj || !adj.item) return null;
  st._adjSeq = (st._adjSeq || 0) + 1;
  var rec = {
    id: 'ADJ-' + st._adjSeq, period: adj.period || _valYmOf(_valNowDay()), item: String(adj.item),
    category: adj.category || 'nonRecurring',
    origAmtC: Math.round(adj.origAmtC || 0), adjAmtC: Math.round(adj.adjAmtC || 0),
    direction: adj.direction === 'deduct' ? 'deduct' : 'addBack',
    reason: adj.reason || '', evidenceRef: adj.evidenceRef || null,
    proposedBy: adj.proposedBy || '财务管理中心', reviewer: adj.reviewer || '审计风控中心',
    status: '待审', paramVer: valEnsureParamSet().ver,
  };
  st.adjustments.push(rec);
  return rec;
}
function valReviewAdjustment(id, approve, note) {
  var st = vstate();
  for (var i = 0; i < st.adjustments.length; i++) {
    var a = st.adjustments[i];
    if (a.id !== id) continue;
    /* 黑名单按品类驳回：事项名含任一黑名单词即驳回（防「日常食材采购」
     * 这类加后缀的写法绕过精确匹配）。 */
    if (approve && VAL_ADJ_BLACKLIST.some(function (b) { return a.item.indexOf(b) >= 0; })) { a.status = '驳回'; a.reviewNote = '属日常经营费用，不作正常化加回'; return a; }
    a.status = approve ? '已审' : '驳回';
    if (note) a.reviewNote = note;
    return a;
  }
  return null;
}
/* 某期间已审调整合计（分）：addBack 加回、deduct 扣减。 */
function valApprovedAdjC(period) {
  var st = vstate();
  var add = 0, ded = 0, list = [];
  st.adjustments.forEach(function (a) {
    if (a.status !== '已审') return;
    if (period && a.period !== period) return;
    if (a.direction === 'deduct') ded += a.adjAmtC; else add += a.adjAmtC;
    list.push(a);
  });
  return { addBackC: add, deductC: ded, netC: add - ded, list: list };
}
/* 正常化 EBITDA（稿 §3 / §7.3 本企业口径）：账面 EBITDA + 已审加回 −
 * 已审扣减。输入为一组快照（基期），返回合计与所用调整清单。 */
function valNormalizedEbitda(snaps) {
  var bookC = 0;
  (snaps || []).forEach(function (s) { bookC += (s.group && s.group.ebitdaC) || 0; });
  var adj = valApprovedAdjC(null);
  var inPeriod = adj.list.filter(function (a) { return (snaps || []).some(function (s) { return s.ym === a.period; }); });
  var netC = 0;
  inPeriod.forEach(function (a) { netC += (a.direction === 'deduct' ? -a.adjAmtC : a.adjAmtC); });
  return { bookC: bookC, adjNetC: netC, normalizedC: bookC + netC, adjustments: inPeriod };
}
