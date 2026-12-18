/* ================= 审批引擎 · 申请—多级审批—预算占用—执行/付款 ================= */
const APPR_TYPES = [
  { type: '采购申请', dept: '供应链中心', exec: '执行采购', money: true },
  { type: '付款申请', dept: '运营管理中心', exec: '执行付款', money: true },
  { type: '招聘申请', dept: '人力资源中心', exec: '发布招聘', money: false },
  { type: '薪资调整', dept: '人力资源中心', exec: '调薪生效', money: false },
  { type: '预算申请', dept: '品牌营销中心', exec: '预算划拨', money: true },
  { type: '合同审批', dept: '法务合规中心', exec: '签署合同', money: false },
  { type: '门店选址', dept: '拓展建设中心', exec: '进入装修流程', money: false },
  { type: '门店装修', dept: '拓展建设中心', exec: '验收交付', money: true },
  { type: '新店开业', dept: '运营管理中心', exec: '开业营业', money: false },
  { type: '设备采购', dept: '信息技术中心', exec: '执行采购', money: true },
  { type: '营销活动', dept: '品牌营销中心', exec: '活动上线', money: true },
  { type: '重大投资', dept: '财务管理中心', exec: '资金划拨', money: true },
  { type: '组织调整', dept: '人力资源中心', exec: '执行调整', money: false },
  { type: '配送区域调整', dept: '配送管理中心', exec: '调整生效', money: false },
];
let apprSeq = 0; /* APPR / BUDGET_HELD 已迁入 GAME.state.approvals（store.js 代理） */
function apprCount() { seedAppr(); return APPR.filter(a => a.status === '待审批').length; }
function gameTimeStr() { const hh = String(Math.floor(gMin / 60)).padStart(2, '0'), mm = String(Math.floor(gMin % 60)).padStart(2, '0'); return fmtDate(gDay) + ' ' + hh + ':' + mm; }
function deptByName(name) { return DEPTS.find(d => d.name === name) || DEPTS[0]; }
/* leadName / leadRole 唯一定义在 wb.js 文件头（v2.82 同名清理：此处原有
 * 一字不差的副本，拼版后靠后定义覆盖 wb.js 版；删副本，调用方不变）。 */
function apprLevels(type, amount, deptName) {
  const d = deptByName(deptName);
  let chain;
  if (type === '合同审批') chain = [{ role: '法务总监', name: leadName(DEPTS.find(x => x.id === 'law')), limit: '≤¥100 万' }, { role: 'CEO', name: '创始人', limit: '≤¥500 万' }];
  else if (type === '门店选址' || type === '新店开业') chain = [{ role: '部门总监', name: leadName(d), limit: '部门内' }, { role: '运营总监', name: leadName(DEPTS.find(x => x.id === 'ops')), limit: '≤¥200 万' }, { role: 'CEO', name: '创始人', limit: '≤¥500 万' }];
  else chain = [{ role: '部门总监', name: leadName(d), limit: '部门内' }, { role: '财务总监', name: leadName(DEPTS.find(x => x.id === 'fin')), limit: '≤¥100 万' }, { role: 'CEO', name: '创始人', limit: '≤¥500 万' }];
  if (amount <= 50000) chain = chain.slice(0, 2);
  if (amount > 500000 || type === '重大投资') chain.push({ role: '董事会', name: '董事会', limit: '无上限' });
  return chain.map(c => ({ ...c, status: 'wait', opinion: '', time: '' }));
}
function newAppr(type, dept, applicant, amount, title, detail) {
  const t = APPR_TYPES.find(x => x.type === type) || APPR_TYPES[0];
  /* 金额只认非负有限数（v2.77）：负数/写坏的按无金额
   * 0 算，预算占用不被冲成负数；界面提交处另行明说。 */
  amount = (typeof amount === 'number' && isFinite(amount) && amount > 0)
    ? Math.round(amount) : 0;
  /* 序号接续（v2.77）：apprSeq 落后于已有单号时先抬到
   * 最大 id/单号后缀，新单不与旧单重号。 */
  if (Array.isArray(APPR)) {
    APPR.forEach(x => {
      if (!x) return;
      if (typeof x.id === 'number' && isFinite(x.id) && x.id > apprSeq) apprSeq = Math.floor(x.id);
      const m = /^SP-2026-(\d+)$/.exec(String(x.no || ''));
      if (m && +m[1] - 100 > apprSeq) apprSeq = +m[1] - 100;
    });
  }
  /* money 按金额>0（v4.49）：无金额事项（任命/报告/方案类）
   * 即使类型带付款环节，也不冻结预算、执行不真扣现金、
   * 状态落「已执行」不冒充「已付款」。 */
  const a = { id: ++apprSeq, no: 'SP-2026-' + String(100 + apprSeq), type, dept, applicant, amount, title, detail, status: '待审批', levels: apprLevels(type, amount, dept), execLabel: t.exec, money: t.money && amount > 0, execDone: false, submittedType: type, submittedAmount: amount, history: [{ time: gameTimeStr(), who: applicant + '（' + dept + '）', action: '提交申请', opinion: detail }] };
  a.levels.forEach(l => { if (l.name === applicant) { l.status = 'done'; l.opinion = '申请人回避 · 自动通过'; l.time = gameTimeStr(); } });
  const cur = a.levels.find(l => l.status === 'wait'); if (cur) cur.status = 'current';
  APPR.unshift(a);
  holdBudget(a);
  return a;
}
function curLevel(a) { return a.levels.find(l => l.status === 'current'); }
function holdBudget(a) { if (!a.money || !(a.amount > 0) || !isFinite(a.amount)) return; const d = deptByName(a.dept); BUDGET_HELD[d.id] = (BUDGET_HELD[d.id] || 0) + a.amount; }
function releaseBudget(a) { if (!a.money || !(a.amount > 0) || !isFinite(a.amount)) return; const d = deptByName(a.dept); BUDGET_HELD[d.id] = Math.max(0, (BUDGET_HELD[d.id] || 0) - a.amount); }
/* v2.74 审批单类别防换：提交时是什么类别、多少钱，
 * 之后不许悄悄换掉——把「重大投资」换成日常类别、
 * 或把金额改小，都能绕过大事那道门。类别或金额与
 * 提交时对不上，一律拦下明说，须重新提交一张新单
 * 走审批。旧档单子没留提交记号的照旧认眼下的。 */
function _apprCategoryBlock(a) {
  if (!a) return null;
  if (a.submittedType != null && a.type !== a.submittedType) {
    return { ok: false, blockedBy: ['category'],
      reason: '这张单子提交时是「' + a.submittedType + '」，眼下却成了「' + a.type +
        '」。审批单的类别提交后不能换，换了类别须重新提交一张新单走审批，这张先不办。' };
  }
  if (a.submittedAmount != null &&
      Math.round(a.amount || 0) !== Math.round(a.submittedAmount || 0)) {
    return { ok: false, blockedBy: ['category'],
      reason: '这张单子提交时金额是 ' + fmt(a.submittedAmount) + '，眼下却成了 ' +
        fmt(a.amount) + '。金额改了须重新提交一张新单走审批，这张先不办。' };
  }
  if (a.capitalChannelId && a.type !== '重大投资') {
    return { ok: false, blockedBy: ['category'],
      reason: '这张单子挂着资本事项，类别却不是「重大投资」，对不上。须重新提交一张新单走审批，这张先不办。' };
  }
  return null;
}
function apprAct(id, action, opinion) {
  const a = APPR.find(x => x.id === id); if (!a || a.status !== '待审批') return;
  if (action === 'approve') {
    const _catBlock = _apprCategoryBlock(a);
    if (_catBlock) { toastMsg('⚠ ' + _catBlock.reason); return _catBlock; }
  }
  const cur = curLevel(a); if (!cur) return;
  const t = gameTimeStr();
  if (action === 'approve') {
    cur.status = 'done'; cur.opinion = opinion || '同意'; cur.time = t;
    a.history.push({ time: t, who: cur.role + ' ' + cur.name, action: '批准', opinion: cur.opinion });
    const next = a.levels.find(l => l.status === 'wait');
    if (next) { next.status = 'current'; toastMsg('✔ ' + cur.role + '已批准 · 流转至 ' + next.role + ' ' + next.name + '。'); }
    else { a.status = '已批准'; toastMsg('✔ 审批全部通过 · 已进入待执行环节（批准 ≠ 已付款）。'); firePlanToast('✔', '审批通过：' + a.title, '金额 ' + fmt(a.amount) + ' · 待执行「' + a.execLabel + '」'); }
  } else if (action === 'reject') {
    cur.status = 'done'; cur.opinion = opinion || '不同意'; cur.time = t;
    a.status = '已驳回'; releaseBudget(a);
    // v2.20 多品牌：新牌子立项被驳回，品牌那边同步落「已驳回」
    if (a.brandId) { try { if (typeof brandApprovalRejected === 'function') brandApprovalRejected(a.brandId); } catch (e) {} }
    a.history.push({ time: t, who: cur.role + ' ' + cur.name, action: '驳回', opinion: cur.opinion });
    toastMsg('✘ 已驳回 · 预算占用已释放 ' + (a.amount ? fmt(a.amount) : '—') + '。');
  } else if (action === 'return') {
    a.status = '退回修改';
    a.history.push({ time: t, who: cur.role + ' ' + cur.name, action: '退回修改', opinion: opinion || '请补充材料后重新提交' });
    toastMsg('已退回修改 · 预算占用保留，待申请人重新提交。');
  }
  // v1.6 沉浸感 #12：¥50,000 以上大单批准后即时请款（小额攒到 17:00 汇总）
  if (action === 'approve' && a.status === '已批准') { try { if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPayEnqueueIfBig === 'function') immPayEnqueueIfBig(a); } catch (e) {} }
  refreshApprUI();
}
function resubmitAppr(id) {
  const a = APPR.find(x => x.id === id); if (!a || a.status !== '退回修改') return;
  const _catBlock = _apprCategoryBlock(a);
  if (_catBlock) { toastMsg('⚠ ' + _catBlock.reason); return _catBlock; }
  a.levels.forEach(l => { if (l.opinion !== '申请人回避 · 自动通过') { l.status = 'wait'; l.opinion = ''; l.time = ''; } });
  a.status = '待审批';
  const cur = a.levels.find(l => l.status === 'wait'); if (cur) cur.status = 'current';
  a.history.push({ time: gameTimeStr(), who: a.applicant, action: '修改后重新提交', opinion: '已按意见修改' });
  refreshApprUI();
}
/* v2.65 大事拦截接线：大额投资满 ¥500,000、资本通道的分红/
 * 注资（股权变动）不论金额，都是大事；退居二线时不由接班人
 * 代行，须创始人亲手拍板（判定口 GAME.sel.fdrBackstageMajorGate，
 * 只读）。首次执行整笔拦下、零副作用（不划款、审批单留着待
 * 执行），返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再执行才放行。没退居二线、没到
 * 大事那条线照旧。资本通道单同时并排核对董事会那道门（原先
 * 要等划款时才拦、单子却已标成执行完；现在提前到划款前，
 * 两边都拦时两条原因都写明）。 */
function _apprFounderGate(kind, amountYuan, opts) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = kind;
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: false, boardConsume: false }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + '这件大事' + '先放一放，核对完再办。' };
    }
  }
  if (opts && opts.founderConfirmed) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
    return null;
  }
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (!fn) return null;
  var g = null;
  try { g = fn(_kind, _amt, (opts && opts.probe) ? { probe: true } : undefined); } catch (e) {
    return { ok: false, blockedBy: ['founder'], majorKind: _kind,
      amountYuan: _amt,
      reason: '老板那边还没核对清楚，' + '这件大事' + '先放一放，核对完再办。' };
  }
  if (g && g.founderMustDecide) {
    return { ok: false, needFounderConfirm: true, founderMustDecide: true,
      blockedBy: ['founder'], majorKind: _kind, amountYuan: _amt,
      aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan,
      totalYuan: g.totalYuan,
      reason: (g.reason || '这件大事须你亲手拍板') +
        '。这件大事得等老板亲自拍板：确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
  }
  if (!(opts && opts.probe)) {
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend(_kind, _amt); } catch (e) {}
  }
  return null;
}
function execAppr(id, opts) {
  opts = opts || {};
  const a = APPR.find(x => x.id === id);
  if (!a || a.status !== '已批准' || a.execDone) return { ok: false, reason: '这张单子眼下不能执行' };
  const _blocks = [];
  const _catBlock = _apprCategoryBlock(a);
  if (_catBlock) _blocks.push({ by: 'category', reason: _catBlock.reason });
  /* 这张单子算哪类大事：资本通道看通道种类（分红/注资），
   * 其余「重大投资」单按大额投资看金额线。 */
  let _majorKind = null, _majorAmt = Math.round(a.amount || 0), _chanRec = null;
  if (a.capitalChannelId && typeof capState === 'function') {
    try {
      const _cst = capState();
      (_cst.pendingChannels || []).forEach(function (r) { if (r.id === a.capitalChannelId) _chanRec = r; });
    } catch (e) {}
    if (_chanRec) {
      _majorKind = _chanRec.kind === 'dividend' ? 'dividend'
        : _chanRec.kind === 'inject' ? 'equity' : null;
      _majorAmt = Math.round((_chanRec.amountC || 0) / 100);
      /* 通道提交时是什么事、多少钱，之后换掉同样不认：
       * 把分红换成内部调拨、或把金额改小，都绕得过大事门。 */
      if (a.capitalChannelKind != null && _chanRec.kind !== a.capitalChannelKind) {
        _blocks.push({ by: 'category',
          reason: '这张单子提交时办的是另一件资本事项，眼下却换了样。类别换了须重新提交一张新单走审批，这张先不办。' });
      }
      if (a.capitalChannelAmountYuan != null &&
          _majorAmt !== Math.round(a.capitalChannelAmountYuan || 0)) {
        _blocks.push({ by: 'category',
          reason: '这张单子提交时金额是 ' + fmt(a.capitalChannelAmountYuan) +
            '，眼下却成了 ' + fmt(_majorAmt) + '。金额改了须重新提交一张新单走审批，这张先不办。' });
      }
    } else {
      _blocks.push({ by: 'category',
        reason: '这张单子挂着的资本事项眼下找不到了，先放一放，核对清楚再办。' });
    }
  } else if (a.type === '重大投资') {
    _majorKind = 'invest';
  }
  /* v2.59 新股东异议扩围：大额投资划款之前并排核对（资本通道单
   * 的分红在资本账那边另行核对，这里不重复拦）；任一户提着异议
   * 就先停、一分不动，审批单留着待执行。没到大额线不拦。 */
  if (a.type === '重大投资' && !a.capitalChannelId && typeof capopsHolderMajorGate === 'function') {
    try {
      const _hg = capopsHolderMajorGate('invest', Math.round(a.amount || 0));
      if (_hg && !_hg.allowed && _hg.blockedBy && _hg.blockedBy.indexOf('holderObjection') >= 0) {
        let _hr = _hg.reason || '新股东正提着异议，大额投资先停一停，把提异议那一户维护回来再办。';
        if (_hg.blockedBy.indexOf('board') >= 0 && _hr.indexOf('另外，') >= 0) _hr = _hr.split('另外，')[0];
        _blocks.push({ by: 'holderObjection', reason: _hr });
      }
    } catch (e) {
      /* 核对出错就停下（与分红、收购两处同口径），不悄悄
       * 放行划款；单子留着待执行，核对完再办。 */
      _blocks.push({ by: 'holderObjection',
        reason: '新股东那边还没核对清楚，这笔投资先放一放，核对完再办。' });
    }
  }
  /* 董事会那道门并排核对：资本通道的分红/注资、以及
   * 「重大投资」单的大额投资（单笔满线、或近 30 天同
   * 类加起来满线）都要先表决通过，拦下时单子留着待
   * 执行。投资单通过记录在划款成功后销账，资本通道
   * 的在资本账那边销，不重复。 */
  let _boardGate = null;
  if (_majorKind && typeof governanceMajorGate === 'function') {
    try {
      _boardGate = governanceMajorGate(_majorKind, _majorAmt);
      if (_boardGate && !_boardGate.allowed) _blocks.push({ by: 'board',
        reason: _boardGate.reason || '这件事是重大事项，须先上董事会表决通过才能执行：先提议案，再开董事会表决。' });
    } catch (e) {
      _blocks.push({ by: 'board', reason: '董事会那边还没核对清楚，这件事先放一放，核对完再办。' });
    }
  }
  /* 创始人那道先只核对不记账：划款真成功后才记这一笔，
   * 现金不够没划成、或被别的门拦下，都不往同类累计
   * 的账上记，免得没办成的事也算一笔。 */
  const _fgOpts = {}; Object.keys(opts).forEach(function (k) { _fgOpts[k] = opts[k]; });
  _fgOpts.probe = true;
  const _fg = _majorKind ? _apprFounderGate(_majorKind, _majorAmt, _fgOpts) : null;
  let _dailyPass = false;
  try {
    if (_majorKind && !opts.founderConfirmed &&
        typeof fdr2BackstageMajorGate === 'function') {
      var _dg = fdr2BackstageMajorGate(_majorKind, _majorAmt, { probe: true });
      _dailyPass = !!(_dg && _dg.backstageOn && !_dg.major);
    }
  } catch (e) {}
  if (_fg) _blocks.push({ by: 'founder', reason: _fg.reason });
  if (_blocks.length) {
    const _out = { ok: false, blockedBy: _blocks.map(function (b) { return b.by; }),
      majorKind: _majorKind, amountYuan: _majorAmt,
      reason: _blocks.map(function (b) { return b.reason; }).join('另外，') };
    if (_fg && _fg.needFounderConfirm) {
      _out.needFounderConfirm = true;
      _out.founderMustDecide = true;
    }
    /* 真去办被大事门拦下，改线复盘账上记一次（上面核
     * 对时走的是只看不记，这里补记被拦这一次，不重复）。 */
    if (_fg && _fg.needFounderConfirm && typeof gvNoteMajorLineGateEvent === 'function') {
      try { gvNoteMajorLineGateEvent('blocked', _majorKind, _majorAmt); } catch (e) {}
    }
    toastMsg('⚠ ' + _out.reason);
    return _out;
  }
  // v1.6 沉浸感 #10（组长拍板 1）：采购单按供应商价格指数结算——采购单价读 immPriceFor(cat) 乘基准价；
  // 指数未偏离 100 时系数为 1，结算额与原口径完全一致
  let _immAmt = a.amount;
  try { if ((a.type === '采购申请' || a.type === '设备采购') && typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immPriceFor === 'function') { const _f = immPriceFor(a.type === '采购申请' ? '肉类' : '设备'); if (typeof _f === 'number' && _f > 0 && _f !== 1) _immAmt = Math.round(a.amount * _f); } } catch (e) {}
  /* 资本通道单先划款、划成才落「已付款」（v2.77）：划款
   * 没成明说失败，审批单留「已批准」待执行、预算占用不
   * 释放，条件够了可以原样重试，不标已付作废。董事会
   * 通过记录的销账在资本账划款成功那一刻才发生。 */
  if (a.capitalChannelId) {
    if (typeof capState !== 'function' || typeof capTransfer !== 'function') {
      return { ok: false, reason: '资本账眼下打不开，这笔先不划，单子留着待执行。' };
    }
    var cst = capState(); var crec = null;
    (cst.pendingChannels || []).forEach(function (r) { if (r.id === a.capitalChannelId) crec = r; });
    if (!crec) return { ok: false, reason: '这张单子挂着的资本事项眼下找不到了，先放一放，核对清楚再办。' };
    if (crec.status !== '已执行') {
      crec.status = '已批准';
      var cr = capTransfer(crec.kind, crec.amountC, { channelId: crec.id, approved: true, founderConfirmed: !!opts.founderConfirmed, profitC: (typeof a.capitalProfitC === 'number') ? a.capitalProfitC : undefined });
      if (!cr || !cr.ok) {
        crec.status = '已批准';
        crec.failReason = (cr && cr.reason) || '';
        const _failReason = '这笔没划成：' + ((cr && cr.reason) || '资本账那边没办成') +
          '。审批单还留着待执行，条件够了再执行一次。';
        toastMsg('⚠ ' + _failReason);
        return { ok: false, reason: _failReason, capitalReason: (cr && cr.reason) || '' };
      }
      crec.failReason = '';
    }
  }
  if (a.money && !a.capitalChannelId && !GAME.mut.money.spend(_immAmt, a.title)) { toastMsg('现金不足：可用 ' + fmt(GAME_CASH) + '，需 ' + fmt(_immAmt) + '。请先贷款或缩减。'); return { ok: false, reason: '现金不足' }; }
  /* 划款真成功了：投资单的董事会通过记录一事一议销
   * 掉，这一笔记进近 30 天同类累计（拆小了也躲不过
   * 大事线）。资本通道单不在这里销账/记账，分红注资
   * 不论金额本来就是大事，销账在资本账那边。 */
  if (_majorKind === 'invest' && !a.capitalChannelId) {
    if (_boardGate && _boardGate.required && typeof gvConsumeMajor === 'function') {
      try { gvConsumeMajor('invest', _majorAmt); } catch (e) {}
    }
    try { if (typeof fdr2NoteMajorSpend === 'function') fdr2NoteMajorSpend('invest', _majorAmt); } catch (e) {}
    /* 退居二线时没到线当日常事办成的，改线复盘账记一次 */
    if (_dailyPass && typeof gvNoteMajorLineGateEvent === 'function') {
      try { gvNoteMajorLineGateEvent('passedDaily', 'invest', _majorAmt); } catch (e) {}
    }
  }
  if (typeof seedCross === 'function') seedCross();
  a.execDone = true; a.status = a.money ? '已付款' : '已执行';
  releaseBudget(a);
  if (a.type === '采购申请' || a.type === '设备采购') BIZ.pos.unshift(['PO-2026-' + String(842 + apprSeq), a.type === '采购申请' ? '白云肉联食品' : '粤西厨具设备', a.type === '采购申请' ? '肉类' : '设备', _immAmt, '已下单']);
  if (a.type === '招聘申请') { const n = parseInt((a.detail.match(/(\d+)人/) || [0, 3])[1]); for (let i = 0; i < Math.min(n, 3); i++) BIZ.cand['投递'].unshift(['新候选人 · ' + a.title.slice(0, 6), '待筛选']); }
  if (a.type === '薪资调整') { const d = deptByName(a.dept), x = deptX(d); x.avg = Math.round(x.avg * 1.05); x.monthlySal = +(d.hc * x.avg / 10000).toFixed(1); }
  if (a.type === '预算申请') { const d = deptByName(a.dept); d.budget = +(d.budget + a.amount / 10000).toFixed(1); }
  if (a.type === '合同审批' && typeof XARCH !== 'undefined' && XARCH) XARCH.unshift([a.title, '合同', '法务合规中心', gameDateStr(), '内部']);
  if (a.projectId && typeof findProj === 'function') {
    const pr = findProj(a.projectId);
    if (pr && !pr.live) {
      if (a.changeId) { const ch = pr.changes.find(c => c.id === a.changeId); if (ch && ch.status === '待审批') { ch.status = '已批准'; if (ch.kind === '预算') pr.budget += ch.amount; if (ch.kind === '时间') pr.due += ch.days; } }
      if (a.expenseId) { const ex = pr.expenses.find(e => e.id === a.expenseId); if (ex) ex.status = '已付款'; }
    }
  }
  if (a.expand && typeof deptById === 'function') { const d = deptById(a.expand.deptId); const oc = d.cap || d.hc; d.hc += a.expand.n; d.cap = oc + a.expand.n; d._x = null; if (typeof logFlow === 'function') logFlow('扩编', d.name + '扩编 ' + a.expand.n + ' 人，编制 ' + (d.hc - a.expand.n) + ' → ' + d.hc); }
  if (a.zoneChange && typeof delivApplyZoneChange === 'function') delivApplyZoneChange(a); // 配送区域调整：批准并执行后才改范围
  if (a.orgChange && typeof deptById === 'function') { const d = deptById(a.orgChange.deptId); if (a.orgChange.kind === 'shrink') { const oc = d.cap || d.hc; d.hc = Math.max((typeof deptStaffed === 'function' ? deptStaffed(d.id) : d.hc - 1), d.hc - a.orgChange.n); d.cap = Math.max(d.hc, oc - a.orgChange.n); d._x = null; if (typeof logFlow === 'function') logFlow('缩编', d.name + '缩编 ' + a.orgChange.n + ' 人，编制 → ' + d.hc); } }
  if (a.empId && a.raiseAmt && typeof EMP !== 'undefined' && EMP) { const em = EMP.find(x => x.id === a.empId); if (em) { em.salary += a.raiseAmt; em.risk = '低'; } }
  /* 实付金额落单（RUN-5/任务 3）：沉浸式调价后实付 _immAmt 与审批金额
   * a.amount 可能不同；把实付额记在单上，卡片头与历史记录都读它，
   * 读档/重绘后仍与实际扣款一致。未调价时实付额等于审批金额。 */
  a.execAmount = _immAmt;
  // v2.20 多品牌：新牌子立项执行付款后，钱进这个牌子的账。
  // 现金上面已经扣过，fromApproval 只入账、不双扣。
  if (a.brandId) { try { if (typeof brandApproveSeed === 'function') brandApproveSeed(a.brandId, { fromApproval: true }); } catch (e) {} }
  a.history.push({ time: gameTimeStr(), who: '执行人 ' + a.applicant, action: a.money ? '执行付款 ' + fmt(a.execAmount) : '执行业务', opinion: a.execLabel + '已完成' });
  firePlanToast(a.money ? '💰' : '✔', '已' + (a.money ? '付款' : '执行') + '：' + a.title, a.money ? '已支付 ' + fmt(a.execAmount) + ' · 可用现金 ' + fmt(GAME_CASH) : a.execLabel + '已完成');
  refreshApprUI();
  return { ok: true, id: a.id, execAmount: a.execAmount };
}
/* 标题里写的金额：¥120 万 → 1200000，¥28,600 → 28600，
 * 没写 ¥ 的回 0（无金额事项，不编数）。 */
function apprTitleAmount(title) {
  const m = /¥\s*([\d,]+(?:\.\d+)?)\s*(万)?/.exec(String(title || ''));
  if (!m) return 0;
  const n = parseFloat(m[1].replace(/,/g, '')) * (m[2] ? 10000 : 1);
  return isFinite(n) && n > 0 ? Math.round(n) : 0;
}
function seedAppr() {
  if (APPR) return;
  APPR = [];
  const seeds = [
    ['采购申请', '供应链中心', '王磊', 28600, 'Q4 肉类批量采购', '向白云肉联采购牛肉、猪肉 2.4 吨，锁价 30 天'],
    ['付款申请', '运营管理中心', '陈志强', 45200, '行无疆·天河城店 10 月租金支付', '行无疆·天河城店 10 月租金及物业费，合同约定 5 日前支付'],
    ['招聘申请', '人力资源中心', '张慧', 0, '招聘店长 5 人、厨师 12 人', '配合广州 10 家新店开业计划，需 20 天内到岗 17 人'],
    ['薪资调整', '人力资源中心', '张慧', 0, '运营督导岗薪资上调 5%', '对标市场水平，保留核心督导人员'],
    ['预算申请', '品牌营销中心', '赵思远', 120000, '国庆营销追加预算 ¥12 万', '国庆档投放追加，用于抖音本地推与线下物料'],
    ['合同审批', '法务合规中心', '周文', 8600000, '新总部大楼购置合同终稿', '购置天河区新总部大楼，合同金额 ¥860 万'],
    ['门店选址', '拓展建设中心', '郑强', 38000, '行无疆·科学城新店选址', '科学城商圈 220㎡ 铺位，月租 ¥38,000，选址评分 86'],
    ['门店装修', '拓展建设中心', '郑强', 320000, '行无疆·杭州湖滨店装修', '行无疆·杭州湖滨店全场装修，工期 32 天'],
    ['新店开业', '运营管理中心', '王建国', 0, '深圳海岸城 2 店开业验收', '装修与安全检查已通过，申请 10 月 18 日正式开业'],
    ['设备采购', '信息技术中心', '吴磊', 86000, '门店收银终端 20 台', '新款收银终端 20 台，替换老旧设备'],
    ['营销活动', '品牌营销中心', '赵思远', 86000, '国庆营销活动经费', '国庆档满减与会员活动，预算 ¥8.6 万'],
    ['重大投资', '财务管理中心', '刘芳', 1160000, '广州 10 家新店投资', '广州新建 10 家直营店，总投资 ¥116 万'],
  ];
  seeds.forEach(s => newAppr(s[0], s[1], s[2], s[3], s[4], s[5]));
  const typeByDept = { ceo: '预算申请', ops: '新店开业', scm: '采购申请', mkt: '营销活动', fin: '付款申请', hr: '招聘申请', it: '设备采购', exp: '门店装修', qa: '预算申请', law: '合同审批', aud: '预算申请', str: '重大投资', cs: '预算申请', dlv: '配送区域调整' };
  DEPTS.forEach(d => d.appr.forEach(a => {
    /* 金额照标题里写的 ¥ 数（v4.49，此前标题哈希编造、
     * 与标题对不上）：¥120 万按万单位，¥28,600 照数；
     * 标题没写钱的事项（任命/报告/方案）amount=0，
     * 不冻结预算、不真扣现金。 */
    newAppr(typeByDept[d.id] || '预算申请', d.name, leadName(d), apprTitleAmount(a[0]), a[0], '来自 ' + a[1]);
  }));
  DEPTS.forEach(d => d.appr = []);
}
/* 默认视图「待办」= 待审批 + 已批准未执行：批准后卡片不消失，执行付款按钮一直在默认视图里；
 * 已执行/已付款的单子状态已变，不在待办里，按原规则归档（切「全部状态」可见）。 */
let apprFilter = { type: '', status: '待办', dept: '' };
/* v1.7：发起审批的常驻提示位（#naMsg）。空表单点「提交审批」只弹瞬时 toast 会被当成死按钮，
 * 所以把提示写进常驻 span；renderAppr 重绘时从这里恢复文案。 */
var _naMsgState = { text: '', color: '#7BC98F' };
function refreshApprUI() { if (document.getElementById('apprList')) { const B = $('#sheetBody'); if (B) renderAppr(B); } }
function apprStatusPill(s) { return s === '待审批' ? '<span class="pill mid">待审批</span>' : s === '已批准' ? '<span class="pill">已批准 · 待执行</span>' : s === '已驳回' ? '<span class="pill warn">已驳回</span>' : s === '退回修改' ? '<span class="pill warn">退回修改</span>' : s === '已付款' ? '<span class="pill">已付款</span>' : '<span class="pill">已执行</span>'; }
function renderAppr(B) {
  seedAppr();
  const pend = APPR.filter(a => a.status === '待审批').length;
  const done = APPR.filter(a => ['已批准', '已执行', '已付款'].includes(a.status)).length;
  const rej = APPR.filter(a => a.status === '已驳回').length;
  const held = Object.values(BUDGET_HELD).reduce((n, v) => n + v, 0);
  const heldRows = Object.entries(BUDGET_HELD).filter(([k, v]) => v > 0).map(([k, v]) => { const d = DEPTS.find(x => x.id === k); return [d.name, fmt(v), '月预算 ¥' + d.budget + ' 万']; });
  const _apprStatusHit = s => !apprFilter.status ? true : apprFilter.status === '待办' ? (s === '待审批' || s === '已批准') : s === apprFilter.status;
  const list = APPR.filter(a => (!apprFilter.type || a.type === apprFilter.type) && _apprStatusHit(a.status) && (!apprFilter.dept || a.dept === apprFilter.dept));
  B.innerHTML = '<div class="kpiRow">' + [['待审批', pend + ' 件'], ['已批准 / 已执行', done + ' 件'], ['已驳回', rej + ' 件'], ['预算占用合计', fmt(held)]].map(k => '<div class="kpiS glass"><div class="l">' + k[0] + '</div><div class="v" style="font-size:19px">' + k[1] + '</div></div>').join('') + '</div>' +
    (heldRows.length ? kvCard('预算占用（审批提交即冻结，驳回/执行后释放）', heldRows) : '<div class="miniCard glass" style="margin-bottom:12px"><h4>预算占用</h4><div style="font-size:12px;color:var(--mut);font-weight:700">暂无预算占用 · 提交审批即冻结对应金额，驳回或执行付款后释放。</div></div>') +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>发起审批</h4><div class="formGrid"><div><label>审批类型</label><select id="naType">' + APPR_TYPES.map(t => '<option>' + t.type + '</option>').join('') + '</select></div><div><label>申请部门</label><select id="naDept">' + DEPTS.map(d => '<option>' + d.name + '</option>').join('') + '</select></div><div><label>申请人</label><input id="naWho" placeholder="如：王磊"></div><div><label>申请金额（¥，无金额填 0）</label><input id="naAmt" type="number" value="10000" min="0"></div><div><label>具体事项</label><input id="naTitle" placeholder="如：11 月蔬菜批量采购"></div><div><label>详情说明</label><input id="naDetail" placeholder="如：向江南果菜采购蔬菜 1.8 吨"></div></div><div style="display:flex;gap:10px;align-items:center"><button class="actBtn" id="naGo">提交审批</button><span id="naMsg" style="font-size:12px;font-weight:800;color:' + _naMsgState.color + '">' + _naMsgState.text + '</span><span style="font-size:12px;color:var(--mut);font-weight:700">提交后按金额自动定级：≤¥5 万两级，¥5–50 万三级，>¥50 万或重大投资加董事会；申请人回避本级。</span></div></div>' +
    '<div class="toolRow" style="margin-bottom:10px"><select id="afType"><option value="">全部类型</option>' + APPR_TYPES.map(t => '<option' + (apprFilter.type === t.type ? ' selected' : '') + '>' + t.type + '</option>').join('') + '</select><select id="afStatus"><option value="">全部状态</option><option value="待办"' + (apprFilter.status === '待办' ? ' selected' : '') + '>待办事项</option>' + ['待审批', '已批准', '已驳回', '退回修改', '已执行', '已付款'].map(s => '<option' + (apprFilter.status === s ? ' selected' : '') + '>' + s + '</option>').join('') + '</select><select id="afDept"><option value="">全部部门</option>' + DEPTS.map(d => '<option' + (apprFilter.dept === d.name ? ' selected' : '') + '>' + d.name + '</option>').join('') + '</select><span style="font-size:12px;color:var(--mut);font-weight:700" id="afCount">共 ' + list.length + ' 条</span></div>' +
    '<div id="apprList">' + list.map(a => {
      const cur = curLevel(a);
      return '<div class="miniCard glass" style="margin-bottom:12px"><div style="display:flex;gap:10px;align-items:center;flex-wrap:wrap"><div style="font-size:14px;font-weight:900;color:#FFF3D6">' + a.no + ' · ' + a.type + '</div>' + apprStatusPill(a.status) + '<div style="margin-left:auto;font-size:15px;font-weight:900;color:#FFF3D6">' + (a.amount ? fmt(a.execDone && typeof a.execAmount === 'number' ? a.execAmount : a.amount) : '无金额') + (a.execDone && typeof a.execAmount === 'number' && a.execAmount !== a.amount ? ' <span style="font-size:11px;color:var(--mut)">（审批 ' + fmt(a.amount) + '）</span>' : '') + '</div></div>' +
        '<div style="font-size:13.5px;font-weight:800;color:#EAF2FB;margin-top:6px">' + a.title + '</div>' +
        '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:3px">申请人 ' + portraitImg(a.applicant, 24) + ' ' + a.applicant + ' · ' + a.dept + ' · ' + a.detail + '</div>' +
        '<div class="apprChain">' + a.levels.map(l => '<div class="apprLv ' + l.status + '"><div style="font-weight:800;color:#EAF2FB">' + (l.status === 'done' ? '✓ ' : l.status === 'current' ? '▶ ' : '○ ') + l.role + '</div><div>' + (l.name === '创始人' ? '' : portraitImg(l.name, 28) + ' ') + l.name + ' · 权限 ' + l.limit + '</div>' + (l.opinion ? '<div style="color:#7BC98F">「' + l.opinion + '」</div>' : '') + (l.time ? '<div style="color:var(--mut)">' + l.time + '</div>' : '') + '</div>').join('') + '</div>' +
        (a.status === '待审批' && cur ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><span style="font-size:12px;color:var(--mut);font-weight:700">当前审批人：' + cur.role + ' ' + cur.name + '（您代为审批）</span><input id="op' + a.id + '" placeholder="审批意见（必填驳回/退回理由）" style="flex:1;min-width:180px"><button class="actBtn" data-ok="' + a.id + '">批准</button><button class="actBtn red" data-no="' + a.id + '">驳回</button><button class="actBtn" data-rt="' + a.id + '">退回修改</button></div>' : '') +
        (a.status === '退回修改' ? '<div style="display:flex;gap:8px;align-items:center"><span style="font-size:12px;color:#F5C86B;font-weight:800">已退回修改 · 预算占用保留中</span><button class="actBtn" data-rs="' + a.id + '">修改并重新提交</button></div>' : '') +
        (a.status === '已批准' ? '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:4px"><span style="font-size:12.5px;color:#F5C86B;font-weight:800">⚠ 审批通过 ≠ 资金已支付 · 待执行「' + a.execLabel + '」' + (a.money ? ' ' + fmt(a.amount) : '') + '</span><button class="actBtn" data-ex="' + a.id + '">' + a.execLabel + (a.money ? ' ' + fmt(a.amount) : '') + '</button></div>' : '') +
        '<div style="margin-top:8px"><div style="font-size:11.5px;color:var(--mut);font-weight:800;margin-bottom:3px">审批记录</div>' + a.history.map(h => '<div style="font-size:11.5px;color:var(--mut);font-weight:700;line-height:1.6">' + h.time + ' · ' + h.who + ' · ' + h.action + (h.opinion ? ' · 「' + h.opinion + '」' : '') + '</div>').join('') + '</div></div>';
    }).join('') + '</div>';
  $('#naType').addEventListener('change', e => { const t = APPR_TYPES.find(x => x.type === e.target.value); $('#naDept').value = t.dept === '各业务部门' ? '运营管理中心' : t.dept; });
  $('#naGo').addEventListener('click', () => {
    const type = $('#naType').value, dept = $('#naDept').value, who = $('#naWho').value.trim(), amt = +$('#naAmt').value || 0, title = $('#naTitle').value.trim();
    if (!(amt >= 0) || !isFinite(amt)) {
      _naMsgState = { text: '申请金额不能是负数：无金额的类型填 0，这张单没提交。', color: '#FF9D9D' };
      const mNeg = $('#naMsg'); if (mNeg) { mNeg.textContent = _naMsgState.text; mNeg.style.color = _naMsgState.color; }
      toastMsg('申请金额不能是负数，无金额填 0。');
      renderAppr(B);
      return;
    }
    if (!who || !title) {
      _naMsgState = { text: '请先填申请人与具体事项。', color: '#FF9D9D' };
      const m0 = $('#naMsg'); if (m0) { m0.textContent = _naMsgState.text; m0.style.color = _naMsgState.color; }
      toastMsg('请填写申请人与具体事项。');
      renderAppr(B);
      return;
    }
    const a = newAppr(type, dept, who, amt, title, $('#naDetail').value.trim() || title);
    toastMsg('✔ 审批已提交：' + a.no + ' · ' + a.levels.length + ' 级审批 · ' + (a.money && amt ? '预算已占用 ' + fmt(amt) : '无金额') + '。');
    renderAppr(B);
    _naMsgState = { text: '✔ 已提交 ' + a.no + ' · 待审批 ' + APPR.filter(x => x.status === '待审批').length + ' 件', color: '#7BC98F' };
    const m1 = $('#naMsg'); if (m1) { m1.textContent = _naMsgState.text; m1.style.color = _naMsgState.color; }
  });
  $('#afType').addEventListener('change', e => { apprFilter.type = e.target.value; renderAppr(B); });
  $('#afStatus').addEventListener('change', e => { apprFilter.status = e.target.value; renderAppr(B); });
  $('#afDept').addEventListener('change', e => { apprFilter.dept = e.target.value; renderAppr(B); });
  // v1.6 沉浸感 #3：批/驳/退回走签字仪式入口 immSignAppr（界面组未注册渲染器时直接执行，与旧按钮结果一致）
  B.querySelectorAll('[data-ok]').forEach(b => b.addEventListener('click', () => { const op = ($('#op' + b.dataset.ok) || {}).value || '同意'; if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immSignAppr === 'function') immSignAppr(+b.dataset.ok, 'approve', op); else apprAct(+b.dataset.ok, 'approve', op); }));
  B.querySelectorAll('[data-no]').forEach(b => b.addEventListener('click', () => { const op = ($('#op' + b.dataset.no) || {}).value.trim(); if (!op) { toastMsg('驳回需要填写审批意见。'); return; } if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immSignAppr === 'function') immSignAppr(+b.dataset.no, 'reject', op); else apprAct(+b.dataset.no, 'reject', op); }));
  B.querySelectorAll('[data-rt]').forEach(b => b.addEventListener('click', () => { const op = ($('#op' + b.dataset.rt) || {}).value.trim(); if (!op) { toastMsg('退回修改需要填写审批意见。'); return; } if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immSignAppr === 'function') immSignAppr(+b.dataset.rt, 'return', op); else apprAct(+b.dataset.rt, 'return', op); }));
  B.querySelectorAll('[data-rs]').forEach(b => b.addEventListener('click', () => resubmitAppr(+b.dataset.rs)));
  B.querySelectorAll('[data-ex]').forEach(b => b.addEventListener('click', () => {
    /* v2.65：退居二线时大事先拦下请老板确认，亲手点确认才划款 */
    let r = execAppr(+b.dataset.ex);
    if (r && !r.ok && r.needFounderConfirm) {
      let yes = false;
      try { yes = typeof window !== 'undefined' && window && typeof window.confirm === 'function'
        ? !!window.confirm(r.reason + '\n\n你确认亲手拍板办这件事吗？') : false; } catch (e) {}
      if (yes) r = execAppr(+b.dataset.ex, { founderConfirmed: true });
    }
    refreshApprUI();
  }));
}
