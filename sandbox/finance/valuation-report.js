/* ================= 企业估值 · 估值报告（sandbox/finance/valuation-report.js） =================
 * 本文件由原 sandbox/valuation.js 拆分而来（结构调整，行为不变）。
 * 本文件职责：估值报告生成结果的呈现——报告 HTML（valReportHTML）、报告
 * 渲染（valRenderReport）与财务管理中心「企业估值」模块页
 * （valRenderReportPage）。全部数字读 valuation.js 的 valRunValuation
 * 计算结果，本文件不做任何估值计算。
 * 加载顺序（十文件，见 finance/VALUATION-SPLICE.md）：accounting → ledger → statements → adjustments → forecast → wacc → dcf → multiples → valuation → valuation-report。
 * 参数区位置：本文件不另设参数——全模块唯一参数源 VAL_PARAMS 在 accounting.js 顶部参数区，改数值只改那里。
 */

/* ================= 估值报告页（稿 §11.2） =================
 * 入口：财务管理中心新增模块「企业估值」（sp:'valuation'，挂接见
 * VALUATION-SPLICE.md），渲染函数 valRenderReportPage(el, d, mod)。
 * 页面全部数字读 valRunValuation 的真实计算结果；样本不足 / 不出值的
 * 法如实显示原因，不编造数字。文案只写估值业务本身（稿 §11.2 文案条）。 */
function valKpiRow(cards) {
  return '<div class="kpiRow">' + cards.map(function (x) { return '<div class="kpiS glass"><div class="l">' + x[0] + '</div><div class="v">' + x[1] + '</div><div class="d">' + x[2] + '</div></div>'; }).join('') + '</div>';
}
function _valTable(head, rows) {
  return '<div style="overflow-x:auto"><table class="tbl"><thead><tr>' + head.map(function (h) { return '<th>' + h + '</th>'; }).join('') + '</tr></thead><tbody>' +
    rows.map(function (r) { return '<tr>' + r.map(function (c) { return '<td>' + c + '</td>'; }).join('') + '</tr>'; }).join('') + '</tbody></table></div>';
}
function _valMatrixTable(m, rowHead, colHead, fmtCell) {
  if (!m) return '<div style="font-size:12px;color:var(--mut);font-weight:700">本期不出此表</div>';
  var head = [rowHead + ' ＼ ' + colHead].concat(m.cols.map(function (c) { return c; }));
  var rows = m.rows.map(function (row, i) {
    return [m.rowsLabel[i]].concat(row.map(function (c) { return fmtCell(c); }));
  });
  return _valTable(head, rows);
}
function _valPctTxt(pct) {
  if (pct == null || !isFinite(pct)) return '暂无';
  return pct.toFixed(4).replace(/0+$/, '').replace(/\.$/, '') + '%';
}
/* 股权拆分逐股东单列：转股进来的新股东、员工持股计划二期都
 * 有自己一行（名称/份额/占比/每份价/所值金额），余项只剩
 * 归属不到具体股东的部分并明说，合计与股权价值对平。报告
 * 生成时留了基准日持股记录（rep.holderSnapshot）的，拆分按
 * 基准日持股算、之后持股变动不改这张表，界面明示基准日；
 * 旧报告没留这份记录的，按眼下登记的持股算并如实标注；
 * 持股账读不到标暂无，不拿旧拆分冒充。 */
function valAttachHolderSnapshot(rep) {
  if (!rep || rep.holderSnapshot) return rep ? (rep.holderSnapshot || null) : null;
  if (typeof capopsEquitySnapshot !== 'function') return null;
  var snap = null;
  try { snap = capopsEquitySnapshot(); } catch (e) { snap = null; }
  if (!snap) return null;
  snap.dateLabel = rep.dateLabel || null;
  rep.holderSnapshot = snap;
  return snap;
}
function _valEquitySplitHTML(br, rep) {
  if (typeof capopsEquitySplit !== 'function') {
    return br.split ? _valTable(['股东', '股权价值'], [['创始人', _valMoneyC(br.split.founderC)], ['员工持股平台', _valMoneyC(br.split.platformC)], ['早期投资人', _valMoneyC(br.split.investorC)]]) : '';
  }
  var split = null;
  try { split = capopsEquitySplit(br.equityC, rep ? rep.holderSnapshot : undefined); } catch (e) { split = null; }
  if (!split || !split.available) {
    return '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:4px">股权拆分暂无：' +
      _valEsc(split && split.note ? split.note : '持股账眼下读不到，各股东所值金额先标暂无，不编数。') + '</div>';
  }
  var rows = split.rows.filter(function (r) { return r.shares > 0; }).map(function (r) {
    return [_valEsc(r.label) + (r.isNewHolder ? '（新股东）' : ''),
      r.shares.toLocaleString('en-US') + ' 份', _valPctTxt(r.pct),
      r.perShareC == null ? '—' : _valMoneyC(r.perShareC), _valMoneyC(r.valueC)];
  });
  if (split.remainderShares > 0 || split.remainderC !== 0) {
    rows.push(['尚未归属到具体股东的部分（余项）',
      split.remainderShares.toLocaleString('en-US') + ' 份', _valPctTxt(split.remainderPct),
      split.perShareC == null ? '—' : _valMoneyC(split.perShareC), _valMoneyC(split.remainderC)]);
  }
  rows.push(['<b>合计</b>', '<b>' + split.totalShares.toLocaleString('en-US') + ' 份</b>',
    '<b>100%</b>', '', '<b>' + _valMoneyC(split.totalC) + '</b>']);
  return _valTable(['股东', '份额', '占比', '每份价', '股权价值'], rows) +
    '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:4px">' +
    _valEsc(split.note || '') +
    '新股东单列，合计与股权价值对平。库存股是公司自己持有的份额，不占股权价值，每份价按扣除库存股后的份额折算。</div>';
}
function valReportHTML(rep) {
  if (!rep) return '<h4>企业估值</h4><div style="font-size:12.5px;color:var(--mut);font-weight:700">尚未估值。完成一次估值后，这里会生成完整的估值报告。</div>';
  var s = rep.synth || {};
  var br = rep.bridge;
  var w = rep.wacc || {};
  var h = '';
  h += '<h4>企业估值报告</h4>';
  h += '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-bottom:10px">估值基准日 ' + _valEsc(rep.dateLabel) + ' · ' + _valEsc(rep.periodLabel) + '</div>';
  h += valKpiRow([
    ['企业价值（中枢）', s.midC != null ? _valMoneyC(s.midC) : '—', s.lowC != null ? ('区间 ' + _valMoneyC(s.lowC) + ' – ' + _valMoneyC(s.highC)) : '本期不出值'],
    ['股权价值', br ? _valMoneyC(br.equityC) : '—', br ? (br.splitNote || '按股权结构拆分见报告正文') : (rep.negativeNetAssets ? '账面净资产为负，见下方资产基础法补充提示' : '按股权结构拆分见报告正文')],
    ['净债务', br ? _valMoneyC(br.netDebtC) : '—', '有息债务减现金'],
    ['加权平均资本成本', w.waccBp != null ? _valPctBp(w.waccBp) : '—', '无风险利率 ' + _valPctBp(w.rfBp) + ' · 债务成本 ' + (w.kdBp != null ? _valPctBp(w.kdBp) : '—')],
  ]);
  if (s.lowConfidence) h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin:6px 0">历史数据尚不充足，这份报告的把握不大，请结合后续月份的报告一并看。</div>';
  if (s.note) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin:6px 0">' + _valEsc(s.note) + '</div>';
  /* 三法结果 */
  var dcf = rep.dcfBase || {};
  var comp = rep.comps || {};
  var ctx = rep.compTx || {};
  h += '<h4 style="margin-top:14px">估值结果</h4>';
  h += _valTable(['方法', '结果', '说明'], [
    ['收益法（现金流折现）', dcf.ok ? _valMoneyC(dcf.evPerpC) : '不出值', dcf.ok ? ('按永续增长法算；按退出倍数法算 ' + (dcf.evExitC != null ? _valMoneyC(dcf.evExitC) : '—')) : _valEsc(dcf.message || '参数不全')],
    ['市场法（可比公司）', comp.ok ? _valMoneyC(comp.evFromEbitdaC) : '不出值', comp.ok ? ('倍数 ' + (comp.pickedMultBp / 100).toFixed(1) + ' 倍 · 样本 ' + comp.multStats.n + ' 家') : _valEsc(comp.note || comp.reason || '样本不足')],
    ['市场法（可比交易）', ctx.ok ? '已统计倍数' : '不出值', _valEsc(ctx.note || '')],
  ]);
  if (rep.negEbitda) h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin:6px 0">本期经营利润为负，可比公司倍数不适用于本企业，收益法结果请结合现金流情况审慎看待。</div>';
  /* 资产基础法补充提示（稿 §13 负净资产场景）：收益法不出值时，报告
   * 仍以备考净资产给一个账面口径的提示，并把局限性摆在显眼处。 */
  if (rep.negativeNetAssets && rep.assetBase) {
    h += '<div style="background:rgba(245,200,107,.12);border:1px solid rgba(245,200,107,.55);border-radius:9px;padding:10px 12px;margin:8px 0"><div style="font-size:13px;font-weight:900;color:#FFD98A">资产基础法补充提示 · 备考净资产 ' + _valMoneyC(rep.assetBase.netAssetsC) + '</div><div style="font-size:12.5px;line-height:1.7;color:#EAF2FB;font-weight:700;margin-top:4px">' + _valEsc(rep.assetBase.note) + '。这只是按账面净资产算的提示，不是交易价；收益法本期不出值，是因为净资产为负、资本结构权重不成立。</div></div>';
  }
  if (comp.evFromRevC != null) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">营收倍数交叉参考：' + _valMoneyC(comp.evFromRevC) + '</div>';
  /* 三情景 */
  h += '<h4 style="margin-top:14px">三种经营情景</h4>';
  h += _valTable(['情景', '企业价值', '资本成本', '永续增长率'], ['pess', 'base', 'opt'].map(function (k) {
    var r = rep.scenarios[k];
    return [r.scenario.name, r.dcf.ok ? _valMoneyC(r.dcf.evPerpC) : '不出值', r.waccBp != null ? _valPctBp(r.waccBp) : '—', _valPctBp(r.scenario.gBp)];
  }));
  /* DCF 明细（基准情景逐年） */
  if (dcf.ok && dcf.pvRows) {
    h += '<h4 style="margin-top:14px">基准情景现金流</h4>';
    h += _valTable(['年度', '自由现金流', '折现值'], dcf.pvRows.map(function (r) { return ['第 ' + r.year + ' 年', _valMoneyC(r.fcffC), _valMoneyC(r.pvC)]; }).concat([['终值（永续增长）', _valMoneyC(dcf.tvPerpC), _valMoneyC(dcf.pvTvPerpC)]]));
  }
  /* 可比样本 */
  if (comp.samples && comp.samples.length) {
    h += '<h4 style="margin-top:14px">可比公司</h4>';
    h += _valTable(['公司', '营收', '经营利润', '企业价值', '价值 / 经营利润'], comp.samples.map(function (c) {
      return [_valEsc(c.name || c.code || '同行公司'), _valMoneyC(c.revC), c.ebitdaC != null ? _valMoneyC(c.ebitdaC) : '—', _valMoneyC(c.evC), c.evEbitdaBp != null ? (c.evEbitdaBp / 100).toFixed(1) + ' 倍' : '—'];
    }));
    if (comp.pickNote) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:4px">' + _valEsc(comp.pickNote) + '</div>';
    if (comp.removedOutliers && comp.removedOutliers.length) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700">倍数明显偏离同行的样本已剔除：' + comp.removedOutliers.map(_valEsc).join('、') + '</div>';
  }
  /* 股权桥 */
  if (br) {
    h += '<h4 style="margin-top:14px">从企业价值到股权价值</h4>';
    h += _valTable(['项目', '金额'], [
      ['企业价值', _valMoneyC(br.evC)], ['加：现金', _valMoneyC(br.cashC)], ['减：有息债务', _valMoneyC(br.debtC)],
      ['加：非经营性资产', _valMoneyC(br.nonOpC)], ['减：少数股东权益', _valMoneyC(br.minorityC)], ['减：优先索偿', _valMoneyC(br.prefC)],
      ['股权价值', '<b>' + _valMoneyC(br.equityC) + '</b>'],
    ]);
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:4px">' + _valEsc(br.leaseNote) + (br.splitNote ? '；' + _valEsc(br.splitNote) : '') + '</div>';
    h += _valEquitySplitHTML(br, rep);
  }
  /* 敏感性矩阵 */
  if (rep.sens) {
    h += '<h4 style="margin-top:14px">敏感性：资本成本与永续增长率</h4>';
    var m1 = { cols: rep.sens.waccG.gStepsBp.map(function (g) { return '增长 ' + _valPctBp(g); }), rowsLabel: rep.sens.waccG.waccStepsBp.map(function (w2) { return '资本成本 ' + _valPctBp(w2); }), rows: rep.sens.waccG.rows };
    h += _valMatrixTable(m1, '资本成本', '增长率', function (c) { return c == null ? '—' : _valMoneyC(c); });
    h += '<h4 style="margin-top:14px">敏感性：资本成本与退出倍数</h4>';
    if (rep.sens.waccMult) {
      var m2 = { cols: rep.sens.waccMult.multStepsBp.map(function (m) { return (m / 100).toFixed(1) + ' 倍'; }), rowsLabel: rep.sens.waccMult.waccStepsBp.map(function (w2) { return '资本成本 ' + _valPctBp(w2); }), rows: rep.sens.waccMult.rows };
      h += _valMatrixTable(m2, '资本成本', '退出倍数', function (c) { return c == null ? '—' : _valMoneyC(c); });
    } else {
      h += '<div style="font-size:12px;color:var(--mut);font-weight:700">可比公司样本不足，本期没有退出倍数，此表不出。</div>';
    }
  }
  /* 备考资产负债要点 */
  if (rep.bs) {
    h += '<h4 style="margin-top:14px">备考资产负债（' + _valEsc(rep.bs.note) + '）</h4>';
    h += _valTable(['项目', '金额', '数据状态'], [
      ['现金', _valMoneyC(rep.bs.cashC), rep.bs.cashState], ['门店装修及设备净值', _valMoneyC(rep.bs.storeNetC), rep.bs.storeNetState],
      ['租赁押金', _valMoneyC(rep.bs.depositC), rep.bs.depositState], ['存货', rep.bs.invC == null ? '—' : _valMoneyC(rep.bs.invC), rep.bs.invState],
      ['资产合计', _valMoneyC(rep.bs.assetsC), ''], ['有息债务', _valMoneyC(rep.bs.debtC), rep.bs.debtState],
      ['应付账款', rep.bs.apApproxC == null ? '—' : _valMoneyC(rep.bs.apApproxC), rep.bs.apState], ['应付税费', _valMoneyC(rep.bs.taxPayableC), rep.bs.taxPayableState],
      ['净资产', _valMoneyC(rep.bs.netAssetsC), ''],
    ]);
    if (rep.openingNote) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-top:4px">期初拆分：' + _valEsc(rep.openingNote) + '</div>';
    if (rep.rollCheck && rep.rollCheck.over) h += '<div style="font-size:12.5px;color:#F5C86B;font-weight:800;margin-top:4px">净资产滚动核对差异 ' + _valPctBp(rep.rollCheck.diffBp) + '，主要来自公司早年账目按月估算的差额。</div>';
  }
  /* 正常化调整清单 */
  h += '<h4 style="margin-top:14px">本期采用的调整</h4>';
  if (rep.adjustments && rep.adjustments.length) {
    h += _valTable(['期间', '事项', '类别', '金额', '方向'], rep.adjustments.map(function (a) {
      return [a.period, _valEsc(a.item), _valEsc(VAL_ADJ_CATEGORIES[a.category] || a.category), _valMoneyC(a.adjAmtC), a.direction === 'deduct' ? '扣减' : '加回'];
    }));
  } else {
    h += '<div style="font-size:12px;color:var(--mut);font-weight:700">本期没有经审核的调整，报告利润与账面利润一致。</div>';
  }
  /* 核心假设 / 数据完整性 / 局限 */
  h += '<h4 style="margin-top:14px">核心假设</h4><div style="font-size:12.5px;line-height:1.7">' + rep.assumptions.map(function (a) { return '· ' + _valEsc(a); }).join('<br>') + '</div>';
  h += '<h4 style="margin-top:14px">数据完整性</h4>';
  h += _valTable(['项目', '状态', '说明'], (rep.integrity || []).map(function (r) { return [_valEsc(r[0]), _valEsc(r[1]), _valEsc(r[2])]; }));
  h += '<h4 style="margin-top:14px">估值局限</h4><div style="font-size:12.5px;line-height:1.7">' + (rep.limitations || []).map(function (a) { return '· ' + _valEsc(a); }).join('<br>') + '</div>';
  /* 风险提示（CRISIS-DESIGN §7.3，未上市咬合）：进行中与近 180 天重大危机清单；
   * 只读危机状态（GAME.sel.crisisMajorRecent），不改估值计算；危机域未加载时不出此段。 */
  var _valCrisisRisks = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.crisisMajorRecent === 'function') _valCrisisRisks = GAME.sel.crisisMajorRecent(180); } catch (e) { _valCrisisRisks = null; }
  if (_valCrisisRisks && _valCrisisRisks.length) {
    h += '<h4 style="margin-top:14px">风险提示</h4><div style="font-size:12.5px;line-height:1.7">' + _valCrisisRisks.map(function (r) { return '· ' + _valEsc(r.text); }).join('<br>') + '</div>';
  }
  h += '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:12px">报告编号 ' + _valEsc(rep.id) + ' · 本报告依据公司账目与同行公开数据编制</div>';
  return h;
}
function valRenderReport(el, report) {
  if (!el) return null;
  var rep = report || null;
  if (!rep) { var st = vstate(); rep = st.reports.length ? st.reports[st.reports.length - 1] : null; if (rep && rep.summaryOnly) rep = null; }
  el.innerHTML = '<div class="miniCard glass">' + valReportHTML(rep) + '</div>';
  return rep;
}
/* 财务管理中心「企业估值」模块页：报告 + 生成按钮 + 历史报告列表。 */
function valRenderReportPage(el, d, mod) {
  if (!el) return null;
  var st = vstate();
  var latest = st.reports.length ? st.reports[st.reports.length - 1] : null;
  if (latest && latest.summaryOnly) latest = null;
  var hist = st.reports.slice().reverse().slice(0, 8).map(function (r) {
    return '<div class="kvR"><span>' + _valEsc(r.id) + ' · ' + _valEsc(r.dateLabel || r.ym || '') + '<br><small style="color:var(--mut)">' + (r.summaryOnly ? '早期报告（仅摘要）' : (r.synth && r.synth.midC != null ? '企业价值中枢 ' + _valMoneyC(r.synth.midC) : '本期未出值')) + '</small></span>' + (r.summaryOnly ? '' : '<button class="actBtn blue" data-valrecheck="' + _valEsc(r.id) + '">复算</button>') + '</div>';
  }).join('');
  el.innerHTML = '<div style="display:flex;gap:8px;margin-bottom:10px;flex-wrap:wrap;align-items:center">' +
    '<button class="actBtn" data-valrun="1">生成本期估值报告</button>' +
    '<span style="font-size:12px;color:var(--mut);font-weight:700">' + (latest ? ('最近一份：' + _valEsc(latest.dateLabel || '')) : '尚未估值') + '</span></div>' +
    '<div id="valRepBody"></div>' +
    (hist ? '<div class="miniCard glass" style="margin-top:12px"><h4>历次报告</h4>' + hist + '<div id="valRecheckMsg" style="font-size:12.5px;font-weight:800;margin-top:6px"></div></div>' : '');
  var body = null;
  try { body = el.querySelector('#valRepBody'); } catch (e) {}
  if (body) valRenderReport(body, latest);
  else el.innerHTML += valReportHTML(latest);
  try {
    el.querySelectorAll('[data-valrun]').forEach(function (b) { b.addEventListener('click', function () { var rep = valRunValuation({ trigger: '手动' }); valAttachHolderSnapshot(rep); valRenderReportPage(el, d, mod); return rep; }); });
    el.querySelectorAll('[data-valrecheck]').forEach(function (b) { b.addEventListener('click', function () { var r = valRecomputeReport(b.dataset.valrecheck); var msg = el.querySelector('#valRecheckMsg'); if (msg) { msg.textContent = r.ok ? (r.consistent ? '复算一致：结果与报告原文逐分相符。' : '复算有差异：经营数据在报告生成后已有变化。') : ('无法复算：' + (r.reason || '')); msg.style.color = r.ok && r.consistent ? '#7BC98F' : '#F5C86B'; } }); });
  } catch (e) {}
  return latest;
}
