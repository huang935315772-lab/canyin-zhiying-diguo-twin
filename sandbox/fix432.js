/* ================= 合理性清假数（sandbox/fix432.js）v4.32 =================
 * 覆盖一组总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销/质量安全/运营管理/拓展建设/法务合规/CEO 办
 * 公室/战略数据/财务管理页眉与多数行，v4.30 已清信
 * 息技术/审计风控/客户服务，v4.31 已清配送管理，这
 * 回避开已清的，只补财务管理中心漏下的一摊）：
 *   财务管理中心（fin）「三大报表与资金」里两行：
 *   利润表（本月）与现金流量表一直是同一句指针话
 *   「实时值见「月度 / 年度经营总表」」，跑多久都不
 *   动、卡面上一个数都没有（grep 核过：这两行不在
 *   deptCaliberLive 的现算名单里，也没被 fix430/
 *   fix431 碰过）。改照现账现算：利润表读本月损益账
 *   finMonthPL() 的营收与净利（估算的月份照旧标
 *   「估算」，不洗白）；现金流量表读逐日总账
 *   journalDaily 本月进账、出账合计与有账天数。
 * 真账不在场、形状不对或读数不是数时明说暂缺，不留
 * 指针话、不编数。只改卡面话，不动一笔经营数值、不
 * 落存档键；别组一律不碰。
 * 集成（集成组）：
 *   - 拼版位置：排在 hq.js 之后（读财务账的现成读
 *     数，守卫读取，在前也不报错、只是明说暂缺）；
 *     拼版清单加本文件一块，并同步 twin 仓库
 *     sandbox/ 镜像再拼版；
 *   - hq.js 调用点：deptWorkbench 里 fix431DeptLive(d)
 *     之后紧跟一行
 *       if (typeof fix432DeptLive === 'function') fix432DeptLive(d);
 *     wb.js 的 deptWorkbench 同样在 fix431DeptLive(d)
 *     之后加同一行。
 * 函数名查重：fix432 / _f432 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
function _f432Cents(v) {
  return (typeof v === 'number' && isFinite(v)) ? v : null;
}
function _f432Yuan(cents) {
  var yuan = Math.round(cents / 100);
  var sign = yuan < 0 ? '-' : '';
  return sign + '¥' + Math.abs(yuan).toLocaleString('zh-CN');
}
function _f432DayYm() {
  var day = null;
  try {
    if (typeof gDay !== 'undefined' && isFinite(gDay)) day = gDay;
  } catch (e) {}
  if (day == null) {
    try {
      var t = (typeof GAME !== 'undefined' && GAME && GAME.state)
        ? GAME.state.time : null;
      if (t && isFinite(t.day)) day = t.day;
    } catch (e) {}
  }
  if (day == null) day = 214;
  try {
    if (typeof finYmOfDay !== 'function') return null;
    var ym = finYmOfDay(day);
    return (typeof ym === 'string' && /^\d{4}-\d{2}$/.test(ym))
      ? ym : null;
  } catch (e) { return null; }
}
/* 利润表（本月）：照本月损益账现算，没账暂缺 */
function _f432ProfitTxt() {
  var ym = _f432DayYm();
  if (!ym) return '暂缺';
  var pl = null;
  try {
    if (typeof finMonthPL !== 'function') return '暂缺';
    pl = finMonthPL(+ym.slice(0, 4), ym);
  } catch (e) { return '暂缺'; }
  if (!pl || typeof pl !== 'object' || Array.isArray(pl)) return '暂缺';
  var revC = _f432Cents(pl.revC), netC = _f432Cents(pl.netC);
  if (revC == null || netC == null || revC < 0) return '暂缺';
  return '营收 ' + _f432Yuan(revC) + ' · 净利 ' + _f432Yuan(netC) +
    (pl.source === 'estimate' ? '（估算）' : '');
}
/* 现金流量表：照逐日总账本月进出账现算，没账暂缺 */
function _f432CashTxt() {
  var ym = _f432DayYm();
  if (!ym) return '暂缺';
  var jd = null;
  try {
    var ms = (typeof finMoneyState === 'function')
      ? finMoneyState() : null;
    if (!ms && typeof GAME !== 'undefined' && GAME && GAME.state) {
      ms = GAME.state.money;
    }
    jd = (ms && ms.journalDaily && typeof ms.journalDaily === 'object'
      && !Array.isArray(ms.journalDaily)) ? ms.journalDaily : null;
  } catch (e) { return '暂缺'; }
  if (!jd) return '暂缺';
  var days = 0, inC = 0, outC = 0, bad = false;
  Object.keys(jd).forEach(function (dk) {
    if (bad) return;
    var day = +dk;
    if (!isFinite(day)) return;
    var recYm = null;
    try { recYm = finYmOfDay(day); } catch (e) { bad = true; return; }
    if (recYm !== ym) return;
    var rec = jd[dk];
    if (!rec || typeof rec !== 'object') { bad = true; return; }
    var i = _f432Cents(rec.inC), o = _f432Cents(rec.outC);
    if (i == null || o == null || i < 0 || o < 0) { bad = true; return; }
    days++; inC += i; outC += o;
  });
  if (bad || !days) return '暂缺';
  return '本月进账 ' + _f432Yuan(inC) + ' · 出账 ' + _f432Yuan(outC) +
    '（' + days + ' 天账）';
}
/* 照 deptCaliberLive 同路数：逐行覆盖卡面话，返回原
 * 部门对象；只认 fin 一组，别组原样返回。 */
function fix432DeptLive(d) {
  if (!d || typeof d !== 'object') return d;
  if (d.id !== 'fin') return d;
  var fix = function (label, value) {
    var out = null;
    try {
      if (label === '利润表（本月）') out = _f432ProfitTxt();
      else if (label === '现金流量表') out = _f432CashTxt();
    } catch (e) { out = '暂缺'; }
    return out == null ? value : out;
  };
  (d.kpis || []).forEach(function (k) {
    if (k) k[1] = fix(k[0], k[1]);
  });
  (d.mods || []).forEach(function (m) {
    ((m && m.rows) || []).forEach(function (r) {
      if (r) r[1] = fix(r[0], r[1]);
    });
  });
  return d;
}
/* ================= 合理性清假数结束 v4.32 ================= */
