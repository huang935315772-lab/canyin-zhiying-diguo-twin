/* ================= 合理性清假数（sandbox/fix438.js）v4.38 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销多数行/质量安全/运营管理/拓展建设/法务合规/
 * CEO 办公室/战略数据/财务管理，v4.30 已清信息技
 * 术/审计风控/客户服务，v4.31 已清配送管理，v4.32
 * 已清财务两张报表行，v4.33 已清预算/城市分布/证照
 * 范围等，v4.34 已清品牌营销会员总数/储值余额，
 * v4.35 已清部门档案三行写死店数，v4.36 已清部门
 * 工作台「工作报告」三行，这回避开已清的，只补部
 * 门工作台「组织架构」漏下的一摊。hq.js:30 人力资
 * 源「绩效与梯队」三行写死的 31% / 9 人 82% / 91%
 * 核过：deptCaliberLive 已现算绩效优秀率与店长继任
 * 梯队、培训完成率明说暂缺，不重复清）：
 *   wb.js 的 wbOrg 岗位节点与岗位清单两处在岗数读的
 *   是 DEPT_POS 写死的开局数 p[2]（运营督导永远 7
 *   人、门店运营专员永远 20 人），人招进来、调走都
 *   不动，还跟同页脚注现算的在岗、以及「人员编制」
 *   「岗位管理」两页照花名册现数的在岗对不上（grep
 *   核过：wbOrg 没走 posStaffed，也没被 fix430–
 *   fix436 碰过）。改照花名册现数 posStaffed 现算，
 *   与编制明细同一口径。
 * 花名册不在场（EMP 不是名单）、现数读不到或读数不
 * 是数时明说暂缺，不留写死的开局在岗、不编数；名
 * 册空着是真没人，摆 0。只改卡面话，不动一笔经营
 * 数值、不落存档键、不改原岗位表（返回新表）；认不
 * 出的行原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读花名册现数的现
 *     成读数，守卫读取，在前也不报错、只是明说暂
 *     缺）；拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbOrg 开头先过一遍
 *       const posLive = (typeof fix438OrgPosLive === 'function'
 *         ? fix438OrgPosLive(d, x.pos) : x.pos);
 *     岗位节点那行 x.pos.slice(1) 改 posLive.slice(1)，
 *     岗位清单那行 x.pos.map(...) 改 posLive.map(...)，
 *     其余摆法不动；清单缺口列原先 p[1] - p[2]，在岗
 *     暂缺时改摆暂缺：
 *       (typeof p[2] === 'number'
 *         ? (p[1] - p[2] ? '<b style="color:#F5C86B">' +
 *             (p[1] - p[2]) + ' 人</b>' : '—')
 *         : '暂缺')
 * 函数名查重：fix438 / _f438 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
/* 岗位在岗照花名册现算：名册不在场、现数读不到或
 * 读数不是数回 null 明说暂缺，不拿开局数冒充。 */
function _f438Staffed(deptId, posName) {
  try {
    if (typeof EMP === 'undefined' || !Array.isArray(EMP)) return null;
    if (typeof posStaffed !== 'function') return null;
    var v = posStaffed(deptId, posName);
    return (typeof v === 'number' && isFinite(v) && v >= 0)
      ? Math.round(v) : null;
  } catch (e) { return null; }
}
/* 岗位表在岗一列照花名册现算，其余列原样；
 * 返回新表，不改原岗位表。 */
function fix438OrgPosLive(d, pos) {
  if (!d || typeof d !== 'object' || !Array.isArray(pos)) return pos;
  return pos.map(function (row) {
    if (!Array.isArray(row)) return row;
    var out = row.slice();
    var live = _f438Staffed(d.id, row[0]);
    out[2] = live == null ? '暂缺' : live;
    return out;
  });
}
/* ================= 合理性清假数结束 v4.38 ================= */
