/* ================= 合理性清假数（sandbox/fix443.js）v4.43 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销多数行/质量安全/运营管理/拓展建设/法务合规/
 * CEO 办公室/战略数据/财务管理，v4.30 已清信息技
 * 术/审计风控/客户服务，v4.31 已清配送管理，v4.32
 * 已清财务两张报表行，v4.33 已清预算/城市分布/证照
 * 范围等，v4.34 已清品牌营销会员总数/储值余额，
 * v4.35 已清部门档案三行写死店数，v4.36 已清部门
 * 工作台「工作报告」三行，v4.38 已清部门工作台
 * 「组织架构」岗位在岗，v4.39 已清部门工作台「任
 * 务管理」四行，v4.40 已清部门工作台「会议管理」
 * 三行，v4.42 已清部门工作台「部门设置」协作三
 * 行，这回避开已清的，只补同页任免名单漏下的一
 * 处）：
 *   wb.js:519 wbSettings 里任免候选第三个是写死的
 *   「张伟（储备干部）」，十四个部门看都是同一个人，
 *   名册里查无此人，点「任免生效」还能把他任免成
 *   总监。真继任账就在 talent.js（succession 照已
 *   指定继任者摆、没指定就照本部门名册能力/经验/
 *   绩效排最前的人，继任风险提示读的都是它），这页
 *   却一笔不读，人指定了、调走了、离职了，这页永远
 *   停在写死的假人（grep 核过：wbSettings 没读
 *   succession，也没被 fix430–fix442 碰过）。改照继
 *   任账现算：储备候选摆本部门真人，只摆姓名，任免
 *   生效后负责人栏不会挂一串括号话。
 * 继任账不在场（succession 没接上或读不出）时照名
 * 册同口径排：本部门、不是总监副手的人里，能力/
 * 经验/绩效照 succession 那套权重排最前；名册也
 * 没人可储备、或排出来的人跟现任/副手重名，就明
 * 说「储备干部暂缺」，不留写死的假人。只改名单里
 * 的候选，不动一笔经营数值、不落存档键、不改原名
 * 单与名册（返回新名单）；认不出的名单原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读继任账的现成读
 *     数，守卫读取，在前也不报错、只是照名册排或
 *     明说暂缺）；拼版清单加本文件一块，并同步
 *     twin 仓库 sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbSettings（wb.js:516）里 cands
 *     那一行
 *       const cands = [leadName(d), x.vp, '张伟（储备干部）'];
 *     改成先过一遍
 *       const cands = (typeof fix443LeadCandsLive === 'function'
 *         ? fix443LeadCandsLive(d,
 *             [leadName(d), x.vp, '张伟（储备干部）'])
 *         : [leadName(d), x.vp, '张伟（储备干部）']);
 *     下拉摆法顺手把「储备干部暂缺」那一项摆成选不
 *     中的（option 加 disabled），免得把「暂缺」任
 *     免成总监；其余摆法不动。
 * 函数名查重：fix443 / _f443 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 写死那位储备干部：认得出才换成继任账现算的人，
 * 认不出的名单原样返回，不替别人改名单。 */
var _F443_OLD_CAND = '张伟（储备干部）';
/* 继任账现算的储备候选姓名；账不在场就照名册同口
 * 径排（本部门、不是总监副手，能力/经验/绩效照
 * succession 的权重）；都没人就返回空，摆暂缺。 */
function _f443ReserveName(d) {
  try {
    if (typeof succession === 'function') {
      var sc = succession(d);
      if (sc && typeof sc.name === 'string' && sc.name) return sc.name;
      if (sc === null) return '';
    }
  } catch (e) {}
  try {
    if (typeof EMP !== 'undefined' && Array.isArray(EMP)) {
      var es = EMP.filter(function (e) {
        return e && e.dept === d.id && typeof e.name === 'string' &&
          e.name && e.level !== '总监' && e.level !== '副总监' &&
          typeof e.ability === 'number' && isFinite(e.ability) &&
          typeof e.yrs === 'number' && isFinite(e.yrs) &&
          typeof e.perf === 'number' && isFinite(e.perf);
      }).sort(function (a, b) {
        return (b.ability * 0.5 + b.yrs * 2 + b.perf * 0.3) -
          (a.ability * 0.5 + a.yrs * 2 + a.perf * 0.3);
      });
      if (es.length) return es[0].name;
    }
  } catch (e) {}
  return '';
}
/* 任免名单里写死的储备干部照继任账现算本部门真人；
 * 返回新名单，不改原名单与名册。 */
function fix443LeadCandsLive(d, cands) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' ||
      !Array.isArray(cands)) return cands;
  if (cands.indexOf(_F443_OLD_CAND) < 0) return cands;
  var kept = cands.filter(function (c) { return c !== _F443_OLD_CAND; });
  var name = _f443ReserveName(d);
  if (!name || kept.indexOf(name) >= 0) name = '储备干部暂缺';
  return cands.map(function (c) {
    return c === _F443_OLD_CAND ? name : c;
  });
}
/* ================= 合理性清假数结束 v4.43 ================= */
