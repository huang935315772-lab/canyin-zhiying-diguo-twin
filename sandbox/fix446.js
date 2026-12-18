/* ================= 合理性清假数（sandbox/fix446.js）v4.46 =================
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
 * 行，v4.43 已清同页任免名单写死的储备干部，v4.44
 * 已清部门工作台「岗位管理」职级，v4.45 为全面深
 * 查，这回避开已清的，只补部门工作台「招聘配置」
 * 漏下的一摊）：
 *   wb.js:266 wbHire「在招岗位」表三格是写死话：
 *   缺口照 deptX 头一回算下的旧表摆（wb.js:55，招
 *   满了、新空出来了都要等旧表作废才跟得上），渠
 *   道每个岗位都写「猎头 + 内推」，状态不管有没有
 *   人投、走到哪一步都摆「招聘中」。真账都在：编
 *   制在 DEPT_POS、在岗照名册 posStaffed 现数（人
 *   力资源「招聘与空缺」那页算空缺用的就是这套），
 *   候选人走到投递/面试/录用/入职哪一步记在候选人
 *   账 BIZ.cand 里（发布招聘进的那本账，条目带部
 *   门与岗位），这页却一笔不读（grep 核过：wbHire
 *   没读 BIZ.cand，也没被 fix430–fix444 碰过）。改
 *   照现账现算：缺口是编制减在岗，招满的岗位下
 *   表、新空出来的上表；状态照本部门这个岗位的候
 *   选人走到哪一步摆，还没候选人就直说；渠道没账
 *   记着（候选人账里没有这一格），明说暂缺，不再
 *   每个岗位都挂猎头内推。
 * 名册不在场（EMP 不是名单）、编制表或现数读不到
 * 时缺口明说暂缺、不留旧数，状态照候选人账照摆；
 * 候选人账不在场或形状不对时状态明说暂缺。名册空
 * 着是真没人，缺口照编制摆。只改卡面话，不动一笔
 * 经营数值、不落存档键、不改原表与两本账（返回新
 * 表）；认不出的表（渠道栏不是写死那句）原样返
 * 回，旧表空着也能把新空缺摆上。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js、talent.js 之后（读编制
 *     表、名册现数与候选人账的现成读数，守卫读取，
 *     在前也不报错、只是缺口状态明说暂缺）；拼版清
 *     单加本文件一块，并同步 twin 仓库 sandbox/ 镜
 *     像再拼版；
 *   - wb.js 调用点：wbHire（wb.js:256）开头先过一遍
 *       const hireRows = (typeof fix446HireLive === 'function'
 *         ? fix446HireLive(d, x.openRoles) : x.openRoles);
 *     在招岗位那行（wb.js:266）x.openRoles.map 改
 *     hireRows.map，缺口格照数字摆、暂缺不带「人」，
 *     状态格改摆 r[3]（还没候选人/暂缺走 mid 那档，
 *     其余照旧）：
 *       [r[0], typeof r[1] === 'number' ? r[1] + ' 人' : '暂缺',
 *        r[2], '<span class="pill' +
 *          (r[3] === '还没候选人' || r[3] === '暂缺' ? ' mid' : '') +
 *          '">' + r[3] + '</span>', ...]
 *     招聘计划「本月招聘目标」（wb.js:267）改照
 *     hireRows 的数字缺口加总，一个数字都没有就摆
 *     暂缺，不摆 0 人；推进面试按钮的点击处理
 *     （wb.js:269）取岗位名改 hireRows[...]，免得行
 *     上下表后点错岗位（那句写死的面试时间不在这
 *     回范围）。其余摆法不动。
 * 函数名查重：fix446 / _f446 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 写死那句渠道：认得出才换成现账现算的行，认不出的
 * 表原样返回，不替别人改表。 */
var _F446_OLD_CHANNEL = '猎头 + 内推';
/* 候选人走的四步，照候选人账那四档的先后摆。 */
var _F446_STAGES = ['投递', '面试', '录用', '入职'];
/* 本部门这个岗位的候选人走到哪一步；账不在场或形状
 * 不对明说暂缺，账在、还没人就直说。没带部门岗位的
 * 条目是门店那摊的人，不算进总部岗位。 */
function _f446Status(deptId, posName) {
  try {
    if (typeof BIZ === 'undefined' || !BIZ ||
        !BIZ.cand || typeof BIZ.cand !== 'object' ||
        Array.isArray(BIZ.cand)) return '暂缺';
    var parts = [];
    for (var i = 0; i < _F446_STAGES.length; i++) {
      var list = BIZ.cand[_F446_STAGES[i]];
      if (list == null) continue;
      if (!Array.isArray(list)) return '暂缺';
      var n = list.filter(function (c) {
        return Array.isArray(c) && c[2] === deptId && c[3] === posName;
      }).length;
      if (n > 0) parts.push(_F446_STAGES[i] + ' ' + n + ' 人');
    }
    return parts.length ? parts.join(' · ') : '还没候选人';
  } catch (err) { return '暂缺'; }
}
/* 在招岗位照编制减名册在岗现算；编制表、名册或现数
 * 读不到回 null，缺口明说暂缺，不拿旧表冒充。 */
function _f446LiveRows(d) {
  try {
    if (typeof DEPT_POS === 'undefined' || !DEPT_POS ||
        !Array.isArray(DEPT_POS[d.id])) return null;
    if (typeof EMP === 'undefined' || !Array.isArray(EMP)) return null;
    if (typeof posStaffed !== 'function') return null;
    var out = [];
    DEPT_POS[d.id].forEach(function (p) {
      if (!Array.isArray(p) || typeof p[0] !== 'string' ||
          typeof p[1] !== 'number' || !isFinite(p[1]) || p[1] < 0) return;
      var staffed = posStaffed(d.id, p[0]);
      if (typeof staffed !== 'number' || !isFinite(staffed) ||
          staffed < 0) return;
      var gap = Math.round(p[1]) - Math.round(staffed);
      if (gap > 0) {
        out.push([p[0], gap, '暂缺', _f446Status(d.id, p[0])]);
      }
    });
    return out;
  } catch (err) { return null; }
}
/* 在招岗位三格照现账现算；返回新表，不改原表与两本
 * 账。 */
function fix446HireLive(d, rows) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' ||
      !Array.isArray(rows)) return rows;
  var recognized = rows.some(function (r) {
    return Array.isArray(r) && r[2] === _F446_OLD_CHANNEL;
  });
  if (rows.length && !recognized) return rows;
  var live = _f446LiveRows(d);
  if (live) return live;
  return rows.map(function (r) {
    if (!Array.isArray(r) || r[2] !== _F446_OLD_CHANNEL) return r;
    var out = r.slice();
    out[1] = '暂缺';
    out[2] = '暂缺';
    out[3] = typeof r[0] === 'string' ? _f446Status(d.id, r[0]) : '暂缺';
    return out;
  });
}
/* ================= 合理性清假数结束 v4.46 ================= */
