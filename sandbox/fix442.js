/* ================= 合理性清假数（sandbox/fix442.js）v4.42 =================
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
 * 三行，这回避开已清的，只补部门工作台「部门设
 * 置」漏下的一摊）：
 *   wb.js:518 wbSettings 里「部门间协作与工作交接」
 *   三行全是写死的开局话：把排在最前面的三个部门
 *   硬配上「月度数据对接 / 进行中」「联合项目推
 *   进 / 待确认」「制度会签 / 待确认」，哪个部门
 *   看都一样，协作的到底是谁、交接的到底是什么、
 *   办到哪一步，全跟账上对不上。真会议账 XMEET
 *   就在 cross.js（企业会议管理中心读的都是它，
 *   记着会名、参会部门、纪要状态），这页却一笔不
 *   读，会一起开了、纪要归档了，这页永远停在开局
 *   那三行（grep 核过：wbSettings 没读 XMEET，也
 *   没被 fix430–fix440 碰过）。改照会议账现算：只
 *   摆跟本部门一起开过/待开会的协作部门，一起几
 *   场、最近一场叫什么、待召开还是已归档都照账
 *   说；部门全名照部门名单对上，名单不在场就照会
 *   议账上的写法摆、不编全名。
 * 会议账不在场（XMEET 不是名单）时明说暂缺，不留
 * 写死的三行、不编数；账在、眼下没有跟本部门一
 * 起开会的部门就直说没有。只改卡面话，不动一笔
 * 经营数值、不落存档键、不改原表与会议账（返回
 * 新表）；认不出的行原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读会议账的现成读
 *     数，守卫读取，在前也不报错、只是明说暂缺）；
 *     拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbSettings（wb.js:516）里 collab
 *     那一行算出的三行写死表
 *       const collab = others.slice(0, 3).map(...)
 *     改成先过一遍
 *       const collab = (typeof fix442CollabLive === 'function'
 *         ? fix442CollabLive(d, others.slice(0, 3).map(...))
 *         : others.slice(0, 3).map(...));
 *     其余摆法不动（协作部门/交接事项/状态三列照
 *     旧，暂缺与没有那行状态格为「暂缺」/「—」纯
 *     话，不带颜色标记）。
 * 函数名查重：fix442 / _f442 前缀在 sandbox 内无重名
 * （2026-12-19 grep 核过）。 */
/* 会议账里参会部门写的是简称（运营/财务/人力/客服
 * 这类），照部门编号对上全名；对不上的再照全名与
 * 「简称+中心」认，认不出就不算本部门参加。 */
var _F442_SHORT = {
  ceo: ['CEO 办公室'], ops: ['运营'], scm: ['供应链'],
  mkt: ['品牌营销', '营销'], fin: ['财务'],
  hr: ['人力', '人力资源'], it: ['信息技术'],
  exp: ['拓展', '拓展建设'], qa: ['质量安全'],
  law: ['法务', '法务合规'], aud: ['审计', '审计风控'],
  str: ['战略', '战略数据'], cs: ['客服', '客户服务'],
  dlv: ['配送', '配送管理'],
};
function _f442IsDept(dept, tok) {
  if (!dept || typeof dept.name !== 'string' || !tok) return false;
  var shorts = _F442_SHORT[dept.id] || [];
  return tok === dept.name || tok + '中心' === dept.name ||
    shorts.indexOf(tok) >= 0;
}
/* 会议账上的简称照部门名单对上全名；名单不在场或对
 * 不上，就照账上的写法摆，不编全名。 */
function _f442FullName(tok) {
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
      for (var i = 0; i < DEPTS.length; i++) {
        if (_f442IsDept(DEPTS[i], tok)) return DEPTS[i].name;
      }
    }
  } catch (e) {}
  return tok;
}
/* 写死那三行的交接事项：认得出才换成会议账现算的
 * 行，认不出的表原样返回，不替别人改话。 */
var _F442_OLD_MATTERS = ['月度数据对接', '联合项目推进', '制度会签'];
/* 部门间协作三行写死话照会议账现算跟本部门一起开
 * 会的协作部门；返回新表，不改原表与会议账。 */
function fix442CollabLive(d, rows) {
  if (!d || typeof d !== 'object' || typeof d.name !== 'string' ||
      !Array.isArray(rows)) return rows;
  var known = rows.some(function (row) {
    return Array.isArray(row) &&
      _F442_OLD_MATTERS.indexOf(String(row[1] || '')) >= 0;
  });
  if (!known) return rows;
  var book = null;
  try {
    if (typeof XMEET !== 'undefined' && Array.isArray(XMEET)) book = XMEET;
  } catch (e) {}
  if (!book) return [['协作部门', '暂缺', '暂缺']];
  /* 按协作部门并行：一起几场、有没有待召开的、最近
   * 一场（待召开的优先，其次照账上先后）叫什么。 */
  var byDept = [], seen = Object.create(null);
  book.forEach(function (m) {
    if (!m || typeof m !== 'object' ||
        typeof m.name !== 'string' || !m.name ||
        typeof m.depts !== 'string' || !m.depts) return;
    var toks = m.depts.split(/\s*\+\s*/)
      .map(function (t) { return String(t || '').trim(); })
      .filter(Boolean);
    if (!toks.some(function (t) { return _f442IsDept(d, t); })) return;
    toks.forEach(function (tok) {
      if (_f442IsDept(d, tok)) return;
      var full = _f442FullName(tok);
      var r = seen[full];
      if (!r) {
        r = { name: full, count: 0, pending: 0,
          latest: '', latestPending: false, order: byDept.length };
        seen[full] = r;
        byDept.push(r);
      }
      r.count++;
      var pend = m.st === '待召开';
      if (pend) r.pending++;
      if (!r.latest || (pend && !r.latestPending)) {
        r.latest = m.name;
        r.latestPending = pend;
      }
    });
  });
  if (!byDept.length) {
    return [['眼下没有跟本部门一起开会的部门', '—', '—']];
  }
  /* 有待召开的在前，其余照一起开会的场数、账上先后。 */
  byDept.sort(function (a, b) {
    if ((b.pending > 0) !== (a.pending > 0)) {
      return b.pending > 0 ? 1 : -1;
    }
    if (b.count !== a.count) return b.count - a.count;
    return a.order - b.order;
  });
  return byDept.map(function (r) {
    return [r.name,
      r.latest + ' · 一起 ' + r.count + ' 场',
      r.pending > 0
        ? '<span class="pill mid">待召开</span>'
        : '<span style="color:#7BC98F">已归档</span>'];
  });
}
/* ================= 合理性清假数结束 v4.42 ================= */
