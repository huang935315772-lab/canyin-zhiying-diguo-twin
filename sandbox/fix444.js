/* ================= 合理性清假数（sandbox/fix444.js）v4.44 =================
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
 * 行，v4.43 已清同页任免名单写死的储备干部，这回
 * 避开已清的，只补部门工作台「岗位管理」漏下的一
 * 处）：
 *   wb.js:344 wbPositions 里职级一栏是照行序编的
 *   「P6 · 管理层、P5 · 执行层……」，排第几行就是
 *   几级，十四个部门全一个样；名册里每人真职级
 *   （初级到总监，晋升考核升的就是它）一笔不读，
 *   人升了职、调了岗，这页永远停在行序编的假级，
 *   岗位上还没人到岗也照样摆个 P 级（grep 核过：
 *   wbPositions 没读 EMP 的 level，也没被
 *   fix430–fix443 碰过）。改照名册现算：本部门这
 *   个岗位上在岗的人真职级有哪几档，照初级到总监
 *   的梯子排好摆出来；还没人到岗、或名册里查不到
 *   这个岗位的人，就明说暂缺，不摆编的 P 级。
 * 名册不在场（EMP 没接上或不是名单）时同样明说暂
 * 缺。只改职级一栏，不动一笔经营数值、不落存档
 * 键、不改原行与名册（返回新行）；认不出的行（职
 * 级栏不是照行序编的 P 级）原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读名册的现成读
 *     数，守卫读取，在前也不报错、只是职级明说暂
 *     缺）；拼版清单加本文件一块，并同步 twin 仓
 *     库 sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbPositions（wb.js:343）里
 *     plCard 的行那一截
 *       x.pos.map((p, i) => [p[0], p[1] + ' 人', ...,
 *         'P' + (6 - Math.min(5, i)) + ' · ' +
 *         (i === 0 ? '管理层' : '执行层'), p[3]])
 *     改成先过一遍
 *       (typeof fix444PosLevelLive === 'function'
 *         ? fix444PosLevelLive(d, x.pos.map((p, i) => [...]))
 *         : x.pos.map((p, i) => [...]))
 *     其余摆法不动。
 * 函数名查重：fix444 / _f444 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 照行序编的假职级：认得出才换成名册现算的真职级，
 * 认不出的行原样返回，不替别人改行。 */
var _F444_OLD_LEVEL = /^P[1-6] · (管理层|执行层)$/;
/* 职级梯子照晋升考核那条路排：初级一路到总监，副
 * 总监与办公室副主任同档。 */
var _F444_LADDER = ['初级', '中级', '高级', '资深', '主管',
  '经理', '副总监', '办公室副主任', '总监'];
/* 本部门这个岗位在岗的人真职级有哪几档；名册不在
 * 场、没人到岗或职级认不出就返回空，摆暂缺。岗位
 * 对人照名册的 slot（编制岗位）认，副手 pos 写的是
 * 副总监名头、slot 才是编制岗位；老档没 slot 就照
 * pos 认。 */
function _f444LevelsOf(deptId, posName) {
  var found = [];
  try {
    if (typeof EMP === 'undefined' || !Array.isArray(EMP)) return found;
    EMP.forEach(function (e) {
      if (!e || e.dept !== deptId) return;
      var slot = typeof e.slot === 'string' && e.slot ? e.slot : e.pos;
      if (slot !== posName) return;
      if (typeof e.level !== 'string' ||
          _F444_LADDER.indexOf(e.level) < 0) return;
      if (found.indexOf(e.level) < 0) found.push(e.level);
    });
  } catch (err) { return []; }
  return found.sort(function (a, b) {
    return _F444_LADDER.indexOf(a) - _F444_LADDER.indexOf(b);
  });
}
/* 岗位管理行里照行序编的职级照名册现算真职级；返
 * 回新行，不改原行与名册。 */
function fix444PosLevelLive(d, rows) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' ||
      !Array.isArray(rows)) return rows;
  return rows.map(function (r) {
    if (!Array.isArray(r) || typeof r[0] !== 'string' ||
        typeof r[3] !== 'string' || !_F444_OLD_LEVEL.test(r[3])) {
      return r;
    }
    var levels = _f444LevelsOf(d.id, r[0]);
    var out = r.slice();
    out[3] = levels.length ? levels.join('、') : '暂缺';
    return out;
  });
}
/* ================= 合理性清假数结束 v4.44 ================= */
