/* ================= 合理性清假数（sandbox/fix440.js）v4.40 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销多数行/质量安全/运营管理/拓展建设/法务合规/
 * CEO 办公室/战略数据/财务管理，v4.30 已清信息技
 * 术/审计风控/客户服务，v4.31 已清配送管理，v4.32
 * 已清财务两张报表行，v4.33 已清预算/城市分布/证照
 * 范围等，v4.34 已清品牌营销会员总数/储值余额，
 * v4.35 已清部门档案三行写死店数，v4.36 已清部门
 * 工作台「工作报告」三行，v4.38 已清部门工作台
 * 「组织架构」岗位在岗，v4.39 已清部门工作台「任
 * 务管理」四行，这回避开已清的，只补部门工作台
 * 「会议管理」漏下的一摊）：
 *   wb.js:499 wbMeetings 三行全是写死的开局话：「部
 *   门周例会 / 每周一 10:00 / 全体编制人数 / 已归
 *   档」「月度经营复盘 / 每月 5 日 / 管理层 / 待召
 *   开」「跨部门协调会 / 本周三 14:00 / 相关部门 /
 *   待召开」，哪个部门看都一样，全体人数还拿编制
 *   冒充参会人数。真会议账 XMEET 就在 cross.js（企
 *   业会议管理中心读的都是它，记着会名、时间、参
 *   会部门、主持人、纪要状态、决议项数），这页却
 *   一笔不读，会开了、纪要归档了、决议下发了，这
 *   页永远停在开局那三行（grep 核过：wbMeetings 没
 *   读 XMEET，也没被 fix430–fix439 碰过）。改照会议
 *   账现算：只摆本部门参加的会（参会部门写的是
 *   「运营 + 财务」这类简称，照部门对上全名），待
 *   召开的在前、已归档的在后，时间、参会部门、主
 *   持人、纪要与决议项数都照账说。
 * 会议账不在场（XMEET 不是名单）时明说暂缺，不留
 * 写死的三行、不编数；账在、眼下没有本部门参加的
 * 会就直说没有。时间或主持读不到的那一格明说暂
 * 缺，会本身照摆。只改卡面话，不动一笔经营数值、
 * 不落存档键、不改原表与会议账（返回新表）；认不
 * 出的行原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读会议账的现成读
 *     数，守卫读取，在前也不报错、只是明说暂缺）；
 *     拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbMeetings（wb.js:499）里 plCard
 *     第三个参数那张写死的三行表
 *       [['部门周例会', ...], ['月度经营复盘', ...],
 *        ['跨部门协调会', ...]]
 *     改成先过一遍
 *       (typeof fix440MeetingsLive === 'function'
 *         ? fix440MeetingsLive(d, [[...原三行...]])
 *         : [[...原三行...]])
 *     其余摆法不动（会议/时间/参与/纪要四列照旧，
 *     暂缺与没有那行第四格为「暂缺」/「—」纯话，
 *     不带颜色标记）。
 * 函数名查重：fix440 / _f440 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
/* 会议账里参会部门写的是简称（运营/财务/人力/客服
 * 这类），照部门编号对上全名；对不上的再照全名与
 * 「简称+中心」认，认不出就不算本部门参加。 */
var _F440_SHORT = {
  ceo: ['CEO 办公室'], ops: ['运营'], scm: ['供应链'],
  mkt: ['品牌营销', '营销'], fin: ['财务'],
  hr: ['人力', '人力资源'], it: ['信息技术'],
  exp: ['拓展', '拓展建设'], qa: ['质量安全'],
  law: ['法务', '法务合规'], aud: ['审计', '审计风控'],
  str: ['战略', '战略数据'], cs: ['客服', '客户服务'],
  dlv: ['配送', '配送管理'],
};
function _f440Mine(d, depts) {
  if (typeof depts !== 'string' || !depts) return false;
  var shorts = _F440_SHORT[d.id] || [];
  return depts.split(/\s*\+\s*/).some(function (tok) {
    tok = String(tok || '').trim();
    if (!tok) return false;
    return tok === d.name || tok + '中心' === d.name ||
      shorts.indexOf(tok) >= 0;
  });
}
/* 写死那三行的会名：认得出才换成会议账现算的行，
 * 认不出的表原样返回，不替别人改话。 */
var _F440_OLD_NAMES = ['部门周例会', '月度经营复盘', '跨部门协调会'];
/* 会议管理三行写死话照会议账现算本部门参加的会；
 * 返回新表，不改原表与会议账。 */
function fix440MeetingsLive(d, rows) {
  if (!d || typeof d !== 'object' || typeof d.name !== 'string' ||
      !Array.isArray(rows)) return rows;
  var known = rows.some(function (row) {
    return Array.isArray(row) &&
      _F440_OLD_NAMES.indexOf(String(row[0] || '')) >= 0;
  });
  if (!known) return rows;
  var book = null;
  try {
    if (typeof XMEET !== 'undefined' && Array.isArray(XMEET)) book = XMEET;
  } catch (e) {}
  if (!book) return [['本部门会议', '暂缺', '暂缺', '暂缺', '']];
  var mine = book.filter(function (m) {
    return m && typeof m === 'object' &&
      typeof m.name === 'string' && m.name && _f440Mine(d, m.depts);
  });
  if (!mine.length) return [['眼下没有本部门参加的会', '—', '—', '—', '']];
  /* 待召开的在前、已归档的在后，同档照账上先后。 */
  mine = mine.slice().sort(function (a, b) {
    var da = a.st === '已归档' ? 1 : 0, db = b.st === '已归档' ? 1 : 0;
    return da - db;
  });
  return mine.map(function (m) {
    var when = (typeof m.when === 'string' && m.when) ? m.when : '暂缺';
    var host = (typeof m.host === 'string' && m.host) ? m.host : '暂缺';
    var res = (typeof m.res === 'number' && isFinite(m.res) && m.res > 0)
      ? Math.floor(m.res) : 0;
    var minutes;
    if (m.st === '已归档') {
      minutes = '<span style="color:#7BC98F">已归档' +
        (res ? ' · 决议 ' + res + ' 项' : '') + '</span>';
    } else if (m.st === '待召开') {
      minutes = '<span class="pill mid">待召开</span>';
    } else {
      minutes = (typeof m.st === 'string' && m.st) ? m.st : '暂缺';
    }
    return [m.name, when, m.depts + ' · 主持 ' + host, minutes, ''];
  });
}
/* ================= 合理性清假数结束 v4.40 ================= */
