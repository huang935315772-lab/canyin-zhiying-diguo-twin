/* ================= 合理性清假数（sandbox/fix430.js）v4.30 =================
 * 覆盖三组总部卡（此前 v4.26–v4.28 已清供应链/品牌
 * 营销/质量安全/运营管理/拓展建设/法务合规/CEO 办
 * 公室/战略数据/财务管理，这回避开已清的）：
 *   ① 信息技术中心（it）：门店系统巡检「见运维卡」、
 *      隐患整改「逐店销项」、备份恢复演练「一季一
 *      次」、离职账号回收「清查办结」，及行数据备份/
 *      离职账号的指针话，都是静态说法，跑多久都不
 *      动。改照运维账 itOpsView() 现算：隐患几项、待
 *      整改几项逾期几店、演练有效到哪天/还没演练
 *      过、待回收账号几个。核心业务系统/门店设备两
 *      行是类目说明、不是数，不动。
 *   ② 审计风控中心（aud）：在审专项「见审计卡」、待
 *      整改问题「逐项销项」、待核查举报「见举报
 *      箱」、内控评价「逐中心打分」，及四摊专项审计/
 *      举报箱/问题清单/内控评价/舞弊线索行，同为静
 *      态指针话。改照审计账 auditOpsView() 现算：在
 *      审哪一摊、待整改几项逾期几项、待核查举报几
 *      件、内控多少分；舞弊线索这本账里没有逐笔线
 *      索，明说暂缺，不留指针话冒充在办。
 *   ③ 客户服务中心（cs）：待处理客诉「见客服卡」、
 *      重大客诉「逐单盯着」、近30天投诉办结「看投
 *      诉账」、高价值会员待回访「金卡黑金」，及门店
 *      服务分/高价值会员挽回/赔偿与补券行，同为静态
 *      指针话。改照客服账 csOpsView() 现算：待处理几
 *      单逾期几单、重大几起、近30天办结率、待回访
 *      几人、服务分与低分店数、近30天赔偿补券花了
 *      多少。
 * 真账不在场、形状不对或读数不是数时明说暂缺，不留
 * 旧话、不编数。只改卡面话，不动一笔经营数值、不落
 * 存档键；别组一律不碰。
 * 集成（集成组）：
 *   - 拼版位置：排在 hq.js、it-ops.js、audit-ops.js、
 *     cs-ops.js 之后（读三本账的现成读数，守卫读取，
 *     在前也不报错、只是明说暂缺）；拼版清单加本文件
 *     一块，并同步 twin 仓库 sandbox/ 镜像再拼版；
 *   - hq.js 调用点：deptWorkbench 里 deptCaliberLive(d)
 *     之后紧跟一行
 *       if (typeof fix430DeptLive === 'function') fix430DeptLive(d);
 *     wb.js 的 deptWorkbench 同样在 deptCaliberLive(d)
 *     之后加同一行（那边客户服务页眉还没有现算覆盖，
 *     这行一并补上）；审计/客服页眉原有 auditOpsKpis/
 *     csOpsKpis 覆盖与本文件同口径，不冲突。
 * 函数名查重：fix430 / _f430 前缀在 sandbox 内无重名
 * （2026-12-18 grep 核过）。 */
function _f430Num(v) {
  return (typeof v === 'number' && isFinite(v) && v >= 0)
    ? Math.round(v) : null;
}
function _f430View(fnName) {
  try {
    var fn = fnName === 'itOpsView'
      ? (typeof itOpsView === 'function' ? itOpsView : null)
      : fnName === 'auditOpsView'
        ? (typeof auditOpsView === 'function' ? auditOpsView : null)
        : (typeof csOpsView === 'function' ? csOpsView : null);
    if (!fn) return null;
    var v = fn();
    return (v && typeof v === 'object' && !Array.isArray(v)) ? v : null;
  } catch (e) { return null; }
}
/* 信息技术：照运维账现算，没账暂缺 */
function _f430ItValue(label) {
  var v = _f430View('itOpsView');
  if (!v) return '暂缺';
  var drill = (v.drill && typeof v.drill === 'object') ? v.drill : null;
  var acct = (v.acct && typeof v.acct === 'object') ? v.acct : null;
  var drillTxt = function () {
    if (!drill) return '暂缺';
    if (drill.running) return '演练中';
    if (drill.lastDay == null) return '还没演练过';
    if (drill.valid) {
      return drill.dueTxt ? '演练有效 · 到' + drill.dueTxt : '演练有效';
    }
    var od = _f430Num(drill.overdueDays);
    return od == null ? '演练已过期' : '演练已过期 ' + od + ' 天';
  };
  var acctTxt = function () {
    if (!acct) return '暂缺';
    if (acct.running) return '清查中';
    var p = _f430Num(acct.pending);
    if (p == null) return '暂缺';
    return p ? p + ' 个待回收' : '暂无待回收';
  };
  if (label === '门店系统巡检') {
    if (v.inspecting) return '巡检中';
    if (!v.engaged) return '还没巡检过';
    var hz = _f430Num(v.hazardTotal);
    if (hz == null) return '暂缺';
    return hz ? '隐患 ' + hz + ' 项' : '暂无隐患记录';
  }
  if (label === '隐患整改') {
    if (!v.engaged) return '暂缺';
    if (!Array.isArray(v.hazards)) return '暂缺';
    var open = 0, overdueStores = 0, bad = false;
    v.hazards.forEach(function (r) {
      if (!r || typeof r !== 'object') { bad = true; return; }
      var c = _f430Num(r.count);
      if (c == null) { bad = true; return; }
      if (!r.fixing) {
        open += c;
        if (r.overdue) overdueStores++;
      }
    });
    if (bad) return '暂缺';
    if (!open) return '暂无待整改';
    return open + ' 项待整改' +
      (overdueStores ? ' · 逾期 ' + overdueStores + ' 店' : '');
  }
  if (label === '备份恢复演练' || label === '数据备份') return drillTxt();
  if (label === '离职账号回收' || label === '离职账号') return acctTxt();
  return null;
}
/* 审计风控：照审计账现算，没账暂缺 */
function _f430AudValue(label) {
  var v = _f430View('auditOpsView');
  if (!v) return '暂缺';
  var findings = Array.isArray(v.findings) ? v.findings : null;
  var reports = Array.isArray(v.reports) ? v.reports : null;
  var overdue = _f430Num(v.overdueFindings);
  var findingsTxt = function () {
    if (!findings || overdue == null) return '暂缺';
    if (!findings.length) return '暂无待整改';
    return findings.length + ' 项' +
      (overdue ? ' · 逾期 ' + overdue + ' 项' : '');
  };
  var scoreTxt = function () {
    var sc = (v.eval && typeof v.eval === 'object')
      ? _f430Num(v.eval.overallScore) : null;
    if (v.eval && v.eval.overallScore == null) return '还没评过';
    return sc == null ? '暂缺' : sc + ' 分';
  };
  if (label === '在审专项') {
    if (!v.auditing) return v.engaged ? '没在审' : '还没立项审计';
    var scopes = Array.isArray(v.scopes) ? v.scopes : [];
    var hit = null;
    scopes.forEach(function (s) {
      if (s && s.id === v.auditing.scope) hit = s;
    });
    return (hit && hit.name) ? String(hit.name) : '审计中';
  }
  if (label === '待整改问题' || label === '问题清单') return findingsTxt();
  if (label === '待核查举报' || label === '举报箱') {
    if (!reports) return '暂缺';
    var pend = reports.filter(function (r) {
      return r && !r.running;
    }).length;
    if (label === '举报箱') return pend ? pend + ' 件待核查' : '暂无待核查';
    return pend + ' 件';
  }
  if (label === '内控评价') return scoreTxt();
  if (label === '舞弊线索') return '暂缺';
  var scopeId = { '采购专项审计': 'purchase', '门店经营审计': 'store',
    '库存盘点审计': 'stock', '工程结算审计': 'project' }[label];
  if (scopeId) {
    var sc2 = Array.isArray(v.scopes) ? v.scopes : [];
    var row = null;
    sc2.forEach(function (s) { if (s && s.id === scopeId) row = s; });
    if (row && row.running) return '审计中';
    if (!findings) return '暂缺';
    var n = findings.filter(function (f) {
      return f && f.scope === scopeId;
    }).length;
    if (n) return '待整改 ' + n + ' 项';
    return v.engaged ? '暂无待整改' : '暂缺';
  }
  return null;
}
/* 客户服务：照客服账现算，没账暂缺 */
function _f430CsValue(label) {
  var v = _f430View('csOpsView');
  if (!v) return '暂缺';
  if (label === '待处理客诉') {
    var open = _f430Num(v.openTotal), od = _f430Num(v.overdueTotal);
    if (open == null || od == null) return '暂缺';
    return open + ' 单' + (od ? ' · 逾期 ' + od + ' 单' : '');
  }
  if (label === '重大客诉') {
    var mj = _f430Num(v.majorOpen);
    if (mj == null) return '暂缺';
    return mj ? mj + ' 起待处理' : '暂无';
  }
  if (label === '近30天投诉办结') {
    if (v.closeRate30 == null) return '近30天没投诉';
    var rate = _f430Num(v.closeRate30);
    return rate == null ? '暂缺' : rate + '%';
  }
  if (label === '高价值会员待回访' || label === '高价值会员挽回') {
    var w = _f430Num(v.memberWaiting);
    if (w == null) return '暂缺';
    if (!w) return label === '高价值会员挽回' ? '暂无待回访' : '暂无';
    return w.toLocaleString('zh-CN') + ' 人' +
      (label === '高价值会员挽回' ? '待回访' : '');
  }
  if (label === '门店服务分') {
    if (v.serviceAvg == null) return '还没抽检过';
    var avg = _f430Num(v.serviceAvg);
    if (avg == null) return '暂缺';
    var low = Array.isArray(v.lowStores) ? v.lowStores.length : null;
    return avg + ' 分' + (low ? ' · 低分 ' + low + ' 店' : '');
  }
  if (label === '赔偿与补券') {
    var comp = _f430Num(v.compMonth);
    if (comp == null) return '暂缺';
    return '近30天 ¥' + comp.toLocaleString('zh-CN');
  }
  return null;
}
/* 照 deptCaliberLive 同路数：逐行覆盖卡面话，返回原
 * 部门对象；只认 it/aud/cs 三组，别组原样返回。 */
function fix430DeptLive(d) {
  if (!d || typeof d !== 'object') return d;
  var pick = d.id === 'it' ? _f430ItValue
    : d.id === 'aud' ? _f430AudValue
    : d.id === 'cs' ? _f430CsValue : null;
  if (!pick) return d;
  var fix = function (label, value) {
    var out = null;
    try { out = pick(label); } catch (e) { out = '暂缺'; }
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
/* ================= 合理性清假数结束 v4.30 ================= */
