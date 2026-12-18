/* ================= 合理性清假数（sandbox/fix447.js）v4.47 =================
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
 * 查，v4.46 已清部门工作台「招聘配置」在招岗位表
 * 三格，这回避开已清的，只补同页漏下的一句）：
 *   wb.js:270 wbHire「推进面试」钮的点击回话是写
 *   死话：不管今天星期几、这个岗位有没有候选人、
 *   人走到哪一步，点下去一律回「已安排 ×× 候选人
 *   面试，本周三 14:00」，候选人账一笔不动、面试
 *   也没真排上（fix446 清在招岗位表时明说这句不在
 *   那回范围；grep 核过：wbHire 这句没读 BIZ.cand，
 *   也没被 fix430–fix446 碰过）。真账都在：候选人
 *   走到投递/面试/录用/入职哪一步记在候选人账
 *   BIZ.cand 里（条目带部门与岗位），只是账里没有
 *   面试排期这一格。改照现账现算回话：刚投递的说
 *   还没进面试、已在面试这一步的照账说几人、已走
 *   到录用入职的说不用再排、还没候选人的直说排不
 *   了；面试时间没账记着，明说还没排定，不再编星
 *   期与钟点，也不再假称已安排。
 * 候选人账不在场或形状不对时走到哪一步明说暂缺、
 * 时间照样不编；没带部门岗位的条目是门店那摊的
 * 人，不算进总部岗位。只改点击回话，不动一笔经
 * 营数值、不落存档键、不改候选人账（只读现数）。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（只守卫读候选人
 *     账，在前也不报错、只是回话明说暂缺）；拼版清
 *     单加本文件一块，并同步 twin 仓库 sandbox/ 镜
 *     像再拼版；
 *   - wb.js 调用点：wbHire 推进面试点击处理
 *     （wb.js:270）那句写死回话整句换掉：
 *       el.querySelectorAll('[data-hire]').forEach(b =>
 *         b.addEventListener('click', () => {
 *           $('#hireMsg').textContent =
 *             (typeof fix447HireMsgLive === 'function'
 *               ? fix447HireMsgLive(d, hireRows[+b.dataset.hire])
 *               : '面试安排暂缺，先到候选人看板核对。');
 *         }));
 *     hireRows 就是 v4.46 已接好的那张在招岗位表，
 *     本函数只取行首岗位名。其余摆法不动。
 * 函数名查重：fix447 / _f447 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 候选人走的四步，照候选人账那四档的先后数。 */
var _F447_STAGES = ['投递', '面试', '录用', '入职'];
/* 本部门这个岗位每一步各几人；账不在场或形状不对
 * 回 null，回话明说暂缺，不拿写死时间冒充。 */
function _f447Counts(deptId, posName) {
  try {
    if (typeof BIZ === 'undefined' || !BIZ ||
        !BIZ.cand || typeof BIZ.cand !== 'object' ||
        Array.isArray(BIZ.cand)) return null;
    var counts = {};
    for (var i = 0; i < _F447_STAGES.length; i++) {
      var list = BIZ.cand[_F447_STAGES[i]];
      if (list == null) { counts[_F447_STAGES[i]] = 0; continue; }
      if (!Array.isArray(list)) return null;
      counts[_F447_STAGES[i]] = list.filter(function (c) {
        return Array.isArray(c) && c[2] === deptId && c[3] === posName;
      }).length;
    }
    return counts;
  } catch (err) { return null; }
}
/* 推进面试的回话照候选人账现算；面试时间账里没有
 * 这一格，明说还没排定。 */
function fix447HireMsgLive(d, row) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' ||
      !Array.isArray(row) || typeof row[0] !== 'string' || !row[0]) {
    return '面试安排暂缺，先到候选人看板核对。';
  }
  var pos = row[0];
  var n = _f447Counts(d.id, pos);
  if (!n) {
    return pos + '候选人走到哪一步暂缺，面试时间还没排定，' +
      '先到候选人看板核对。';
  }
  if (n['面试'] > 0) {
    return pos + '已有 ' + n['面试'] + ' 人在面试这一步' +
      (n['投递'] > 0 ? '，还有 ' + n['投递'] + ' 人刚投递' : '') +
      '，面试时间还没排定；到候选人看板推进录用。';
  }
  if (n['投递'] > 0) {
    return pos + '有 ' + n['投递'] + ' 人刚投递，还没进面试，' +
      '面试时间还没排定；先到候选人看板筛选。';
  }
  if (n['录用'] > 0 || n['入职'] > 0) {
    var parts = [];
    if (n['录用'] > 0) parts.push('录用 ' + n['录用'] + ' 人');
    if (n['入职'] > 0) parts.push('入职 ' + n['入职'] + ' 人');
    return pos + '候选人已走到' + parts.join(' · ') +
      '，不用再排面试。';
  }
  return pos + '还没候选人，排不了面试；先发布招聘，等有人投递。';
}
/* ================= 合理性清假数结束 v4.47 ================= */
