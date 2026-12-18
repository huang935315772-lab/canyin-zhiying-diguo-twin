/* ================= 合理性清假数（sandbox/fix439.js）v4.39 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销多数行/质量安全/运营管理/拓展建设/法务合规/
 * CEO 办公室/战略数据/财务管理，v4.30 已清信息技
 * 术/审计风控/客户服务，v4.31 已清配送管理，v4.32
 * 已清财务两张报表行，v4.33 已清预算/城市分布/证照
 * 范围等，v4.34 已清品牌营销会员总数/储值余额，
 * v4.35 已清部门档案三行写死店数，v4.36 已清部门
 * 工作台「工作报告」三行，v4.38 已清部门工作台
 * 「组织架构」岗位在岗，这回避开已清的，只补部门
 * 工作台「任务管理」漏下的一摊）：
 *   wb.js:494 wbTasks 四行全是写死的开局话：「完成
 *   Q3 预算执行复盘 / 本周五」「组织部门周例会 /
 *   周一 10:00」「推进本部门重点事项 / 本月」还预
 *   先勾了完成、「更新部门制度文件 / 本月底」，哪
 *   个部门看都一样，负责人也只是把部门负责人与副
 *   职填进去。真任务账 XTASK 就在 cross.js（任务督
 *   办那页、CEO 重点督办读的都是它，记着活名、部
 *   门、责任人、期限日、进度），这页却一笔不读，
 *   活派下去、办完了、逾期了，这页永远停在开局那
 *   四行（grep 核过：wbTasks 没读 XTASK，也没被
 *   fix430–fix438 碰过）。改照任务账现算：只摆派到
 *   本部门的活，未办完的在前、按期限排，逾期/今
 *   天到期/还有几天与做到几成都照账说，办完的勾
 *   上排最后。
 * 任务账不在场（XTASK 不是名单）时明说暂缺，不留
 * 写死的四行、不编数；账在、眼下没派到本部门的活
 * 就直说没有。期限或进度读不到的那一格明说暂缺，
 * 活本身照摆。只改卡面话，不动一笔经营数值、不落
 * 存档键、不改原表与任务账（返回新表）；认不出的
 * 行原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读任务账的现成读
 *     数，守卫读取，在前也不报错、只是明说暂缺）；
 *     拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbTasks（wb.js:494）开头那行
 *       const tasks = [[...四行写死的...]];
 *     改成先过一遍
 *       const tasks = (typeof fix439TasksLive === 'function'
 *         ? fix439TasksLive(d, [[...原四行...]])
 *         : [[...原四行...]]);
 *     其余摆法不动（勾选框照第四格、责任人照第三
 *     格、期限话照第二格，暂缺与没有那行第四格为
 *     false，正好不勾）。
 * 函数名查重：fix439 / _f439 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
/* 今天是游戏里第几天：读日子账，读不到回 null，期限
 * 话明说暂缺，不拿开局那天冒充今天。 */
function _f439Day() {
  try {
    var day = (typeof GAME !== 'undefined' && GAME && GAME.state &&
      GAME.state.time) ? GAME.state.time.day : null;
    if (typeof day === 'number' && isFinite(day) && day >= 1) {
      return Math.floor(day);
    }
  } catch (e) {}
  try {
    if (typeof gDay !== 'undefined' && typeof gDay === 'number' &&
        isFinite(gDay) && gDay >= 1) return Math.floor(gDay);
  } catch (e) {}
  return null;
}
/* 任务账里决议任务的部门写的是简称或简称+中心（运
 * 营/运营中心这类），照部门编号对上全名（简称表照
 * fix440 的 _F440_SHORT）；全名、简称、简称+中心都
 * 认，认不出就不算本部门的活。 */
var _F439_SHORT = {
  ceo: ['CEO 办公室'], ops: ['运营'], scm: ['供应链'],
  mkt: ['品牌营销', '营销'], fin: ['财务'],
  hr: ['人力', '人力资源'], it: ['信息技术'],
  exp: ['拓展', '拓展建设'], qa: ['质量安全'],
  law: ['法务', '法务合规'], aud: ['审计', '审计风控'],
  str: ['战略', '战略数据'], cs: ['客服', '客户服务'],
  dlv: ['配送', '配送管理'],
};
function _f439Mine(d, dept) {
  if (typeof dept !== 'string' || !dept.trim()) return false;
  dept = dept.trim();
  if (dept === d.name || dept + '中心' === d.name) return true;
  var shorts = _F439_SHORT[d.id] || [];
  if (shorts.indexOf(dept) >= 0) return true;
  return dept.slice(-2) === '中心' &&
    shorts.indexOf(dept.slice(0, -2)) >= 0;
}
/* 写死那四行的活名：认得出才换成任务账现算的行，
 * 认不出的表原样返回，不替别人改话。 */
var _F439_OLD_NAMES = ['完成 Q3 预算执行复盘', '组织部门周例会',
  '推进本部门重点事项', '更新部门制度文件'];
/* 任务管理四行写死话照任务账现算本部门的活；
 * 返回新表，不改原表与任务账。 */
function fix439TasksLive(d, tasks) {
  if (!d || typeof d !== 'object' || typeof d.name !== 'string' ||
      !Array.isArray(tasks)) return tasks;
  var known = tasks.some(function (row) {
    return Array.isArray(row) &&
      _F439_OLD_NAMES.indexOf(String(row[0] || '')) >= 0;
  });
  if (!known) return tasks;
  var book = null;
  try {
    if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) book = XTASK;
  } catch (e) {}
  if (!book) return [['本部门任务', '暂缺', '暂缺', false]];
  var mine = book.filter(function (t) {
    return t && typeof t === 'object' && _f439Mine(d, t.dept) &&
      typeof t.name === 'string' && t.name;
  });
  if (!mine.length) return [['眼下没派到本部门的活', '—', '—', false]];
  var today = _f439Day();
  var doneOf = function (t) {
    return typeof t.pr === 'number' && isFinite(t.pr) && t.pr >= 100;
  };
  var dueOf = function (t) {
    return (typeof t.due === 'number' && isFinite(t.due))
      ? Math.floor(t.due) : null;
  };
  /* 未办完的在前、期限近的在前，办完的排最后；
   * 期限读不到的排在有期限的后面。 */
  mine = mine.slice().sort(function (a, b) {
    var da = doneOf(a) ? 1 : 0, db = doneOf(b) ? 1 : 0;
    if (da !== db) return da - db;
    var ua = dueOf(a), ub = dueOf(b);
    if (ua == null && ub == null) return 0;
    if (ua == null) return 1;
    if (ub == null) return -1;
    return ua - ub;
  });
  return mine.map(function (t) {
    var done = doneOf(t);
    var due = dueOf(t);
    var pr = (typeof t.pr === 'number' && isFinite(t.pr))
      ? Math.max(0, Math.min(100, Math.round(t.pr))) : null;
    var when;
    if (done) when = '已办完';
    else if (due == null || today == null || pr == null) when = '暂缺';
    else if (due < today) {
      when = '已逾期 ' + (today - due) + ' 天 · 做到 ' + pr + '%';
    } else if (due === today) when = '今天到期 · 做到 ' + pr + '%';
    else when = '还有 ' + (due - today) + ' 天 · 做到 ' + pr + '%';
    var owner = (typeof t.owner === 'string' && t.owner) ? t.owner : '暂缺';
    return [t.name, when, owner, done];
  });
}
/* ================= 合理性清假数结束 v4.39 ================= */
