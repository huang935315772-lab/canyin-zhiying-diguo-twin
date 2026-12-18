/* ================= 合理性清假数（sandbox/fix436.js）v4.36 =================
 * 覆盖一摊总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销多数行/质量安全/运营管理/拓展建设/法务合规/
 * CEO 办公室/战略数据/财务管理，v4.30 已清信息技
 * 术/审计风控/客户服务，v4.31 已清配送管理，v4.32
 * 已清财务两张报表行，v4.33 已清预算/城市分布/证照
 * 范围等，v4.34 已清品牌营销会员总数/储值余额，
 * v4.35 已清部门档案三行写死店数，这回避开已清的，
 * 只补部门工作台「工作报告」漏下的一摊）：
 *   wb.js 的 wbReports 三行全是写死的开局话：「部门
 *   周报 · 第 30 周 / 已提交 / 上周五」「月度经营报
 *   告 · 8 月 / 已提交 / 本月 5 日」「专项报告 · 预
 *   算执行分析 / 草稿」（grep 核过：这三行不在
 *   deptCaliberLive 的现算名单里，也没被 fix430–
 *   fix435 碰过）。日子一天天过，这页永远停在第 30
 *   周、8 月，还假装两份都已提交。改照今天现算最近
 *   一期该交的：周报每周五交（与汇报协作那摊同一节
 *   奏），摆最近一个周五那期是第几周、哪天应交；月
 *   报每月 5 日交上月的，摆最近一期是几月的、哪天
 *   应交。交没交没有台账记着，状态明说暂缺，不再
 *   冒充已提交；专项报告那份也没台账，状态与日子都
 *   明说暂缺。
 * 今天读不到（日子账不在场、形状不对或不是数）时三
 * 行都明说暂缺，不留写死的第 30 周与 8 月、不编数。
 * 只改卡面话，不动一笔经营数值、不落存档键、不改原
 * 表（返回新表）；认不出的行原样返回。
 * 集成（集成组）：
 *   - 拼版位置：排在 wb.js 之后（读日子账的现成读
 *     数，守卫读取，在前也不报错、只是明说暂缺）；
 *     拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - wb.js 调用点：wbReports 里摆报告表那行
 *       reps.map(...)
 *     改成先过一遍
 *       (typeof fix436ReportsLive === 'function'
 *         ? fix436ReportsLive(d, reps) : reps).map(...)
 *     其余摆法不动（状态列原先只认「已提交」上绿
 *     色，暂缺走灰色那档，正好）。
 * 函数名查重：fix436 / _f436 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
/* 今天是游戏里第几天：读日子账，读不到回 null 明说
 * 暂缺，不拿开局那天冒充今天。 */
function _f436Day() {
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
/* 第 1 天是 2026 年 5 月 4 日，与门店账同一个日子锚点 */
function _f436Cal(day) {
  return new Date(2026, 4, 4 + (Math.floor(day) - 1));
}
function _f436DateTxt(dt) {
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' +
    dt.getDate() + '日';
}
/* 那天是那年第几周：周一为一周之头，元旦所在那周算
 * 第 1 周。 */
function _f436WeekNo(dt) {
  var jan1 = new Date(dt.getFullYear(), 0, 1);
  var doy = Math.floor((new Date(dt.getFullYear(), dt.getMonth(),
    dt.getDate()) - jan1) / 86400000);
  var offset = (jan1.getDay() + 6) % 7;
  return Math.floor((doy + offset) / 7) + 1;
}
/* 三行写死报告照今天现算最近一期，其余行原样；
 * 返回新表，不改原表。 */
function fix436ReportsLive(d, reps) {
  if (!Array.isArray(reps)) return reps;
  var day = _f436Day();
  var weekly = null, monthly = null;
  if (day != null) {
    var today = _f436Cal(day);
    /* 周报每周五交：最近一个周五那期（今天是周五就
     * 是今天这期） */
    var backFri = (today.getDay() + 2) % 7;
    var fri = new Date(today.getFullYear(), today.getMonth(),
      today.getDate() - backFri);
    weekly = ['部门周报 · 第 ' + _f436WeekNo(fri) + ' 周', '暂缺',
      _f436DateTxt(fri) + '应交'];
    /* 月报每月 5 日交上月的：还没到 5 日，最近一期是
     * 上个月 5 日应交的前前月那份 */
    var due = today.getDate() >= 5
      ? new Date(today.getFullYear(), today.getMonth(), 5)
      : new Date(today.getFullYear(), today.getMonth() - 1, 5);
    var repMonth = new Date(due.getFullYear(), due.getMonth() - 1, 1);
    monthly = ['月度经营报告 · ' + (repMonth.getMonth() + 1) + ' 月',
      '暂缺', _f436DateTxt(due) + '应交'];
  }
  return reps.map(function (row) {
    if (!Array.isArray(row)) return row;
    var name = String(row[0] || '');
    if (name.indexOf('部门周报') === 0) {
      return weekly ? weekly.slice() : ['部门周报', '暂缺', '暂缺'];
    }
    if (name.indexOf('月度经营报告') === 0) {
      return monthly ? monthly.slice() : ['月度经营报告', '暂缺', '暂缺'];
    }
    if (name.indexOf('专项报告') === 0) {
      var out = row.slice();
      out[1] = '暂缺';
      out[2] = '暂缺';
      return out;
    }
    return row;
  });
}
/* ================= 合理性清假数结束 v4.36 ================= */
