/* ================= 合理性清假数（sandbox/fix448.js）v4.48 =================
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
 * 三格，v4.47 已清同页推进面试写死回话，这回避开
 * 已清的，只补会议管理漏下的一句）：
 *   wb.js:513 wbMeetings「发起新会议」钮的点击回话
 *   是写死话：不管会议账上有没有这场会、参会的是
 *   谁，点下去一律回「✔ 会议已创建：部门专项讨论
 *   会 · 明天 15:00，邀请已发给全体成员」，会议账
 *   XMEET 一笔不动、会没真建、邀请也没发（fix440
 *   清会议管理三行时没碰这句；grep 核过：wbMeetings
 *   这句没读 XMEET，也没被 fix430–fix447 碰过）。
 *   真账都在：本部门参加的会记在会议账 XMEET 里
 *   （条目带参会部门简称与待召开/已归档），企业会
 *   议管理中心那边填会名、时间、参会部门才真发起
 *   一场；这枚钮跟前没有会名时间可填。改照现账现
 *   算回话：本部门待召开几场、已归档几场照账说，
 *   新会还没建明说，要真发起去企业会议管理中心填
 *   会名时间参会部门；不再编明天钟点，也不再假称
 *   已创建、邀请已发。
 * 会议账不在场或形状不对时几场明说暂缺、时间照样
 * 不编；参会部门对不上本部门的会不算进来。只改点
 * 击回话，不动一笔经营数值、不落存档键、不改会议
 * 账（只读现数）。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（只守卫读会议账，
 *     在前也不报错、只是回话明说暂缺）；拼版清单加
 *     本文件一块，并同步 twin 仓库 sandbox/ 镜像再
 *     拼版；
 *   - wb.js 调用点：wbMeetings 发起新会议点击处理
 *     （wb.js:513）那句写死回话整句换掉：
 *       $('#mtBtn').addEventListener('click', () => {
 *         $('#mtMsg').textContent =
 *           (typeof fix448MeetingMsgLive === 'function'
 *             ? fix448MeetingMsgLive(d)
 *             : '会议安排暂缺，先到企业会议管理中心核对。');
 *       });
 *     其余摆法不动。
 * 函数名查重：fix448 / _f448 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 会议账里参会部门写的是简称（运营/财务/人力/客服
 * 这类），照部门编号对上全名；对不上的再照全名与
 * 「简称+中心」认，认不出就不算本部门参加（与
 * fix440 同一口径）。 */
var _F448_SHORT = {
  ceo: ['CEO 办公室'], ops: ['运营'], scm: ['供应链'],
  mkt: ['品牌营销', '营销'], fin: ['财务'],
  hr: ['人力', '人力资源'], it: ['信息技术'],
  exp: ['拓展', '拓展建设'], qa: ['质量安全'],
  law: ['法务', '法务合规'], aud: ['审计', '审计风控'],
  str: ['战略', '战略数据'], cs: ['客服', '客户服务'],
  dlv: ['配送', '配送管理'],
};
function _f448Mine(d, depts) {
  if (typeof depts !== 'string' || !depts) return false;
  var shorts = _F448_SHORT[d.id] || [];
  return depts.split(/\s*\+\s*/).some(function (tok) {
    tok = String(tok || '').trim();
    if (!tok) return false;
    return tok === d.name || tok + '中心' === d.name ||
      shorts.indexOf(tok) >= 0;
  });
}
/* 发起新会议的回话照会议账现算；这枚钮跟前没有会名
 * 时间可填，新会还没建明说，不编钟点不假称邀请。 */
function fix448MeetingMsgLive(d) {
  if (!d || typeof d !== 'object' || typeof d.id !== 'string' ||
      typeof d.name !== 'string' || !d.name) {
    return '会议安排暂缺，先到企业会议管理中心核对。';
  }
  var book = null;
  try {
    if (typeof XMEET !== 'undefined' && Array.isArray(XMEET)) book = XMEET;
  } catch (e) {}
  if (!book) {
    return '本部门会议几场暂缺，新会还没建；先到企业会议' +
      '管理中心核对，填会名、时间、参会部门再发起。';
  }
  var mine = book.filter(function (m) {
    return m && typeof m === 'object' &&
      typeof m.name === 'string' && m.name && _f448Mine(d, m.depts);
  });
  var tail = '新会还没建；要真发起一场，去企业会议管理中心' +
    '填会名、时间、参会部门，邀请那时才发。';
  if (!mine.length) return '眼下没有本部门参加的会，' + tail;
  var pending = mine.filter(function (m) {
    return m.st === '待召开';
  }).length;
  var archived = mine.filter(function (m) {
    return m.st === '已归档';
  }).length;
  return '本部门参加的会待召开 ' + pending + ' 场、已归档 ' +
    archived + ' 场，' + tail;
}
/* ================= 合理性清假数结束 v4.48 ================= */
