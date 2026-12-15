/* ================= 菜品研发 · 操作入口（sandbox/dish/dish-ui.js，v2.2 界面组） =================
 * 依据：sandbox/DISH-DESIGN.md §3 管线五步 / §9 界面落点；dish/DISH-SPLICE.md §F。
 * 只做界面 + 动作分发：读 dishes 域、拼 HTML、把按钮动作转给 GAME.mut.dishes.*；
 * 不算经营数、不直接写 dishes 域（写操作只走 mut）。跨模块一律 typeof 守卫，
 * dishes.js 未拼入时本文件静默无动作、不报错。
 *
 * 入口落点（v2.2 三处，见 DISH-SPLICE.md v2.2 节）：
 *   ① 运营管理中心工作台「菜品研发」模块：hq.js 分支调 dishWorkbenchHome(el, d, mod)
 *      （原 dishPanelHTML 只展示，本文件让它能动手）；
 *   ② 门店详情「本店菜单」卡：dishes.js 的 dishStoreMenuHTML 里已加「去研发新菜」
 *      按钮，点一下经 dishUIGoWorkbench() 直达运营中心工作台；
 *   ③ 主界面左栏「总部管理」→ 总部总览 → 运营管理中心工作台 → 菜品研发模块（既有路径）。
 * 全流程（立项 → 试菜 → 试卖反馈 → 定价 → 上架/下架）都在本面板走完，另加
 * 「对手在卖」（跟学）与「研发组」两块。
 *
 * 文案红线：只写店里的话（在研 / 试卖中 / 刚上架 / 卖爆了 / 卖不动了 / 今日售罄），
 * 「状态机 / 权重 / 系数 / 归属 / 管线 / 模型口径 / 指挥中心 / 工作台皮肤」等
 * 系统词一律不进界面；副标题不写功能清单；空态写世界内的事。
 * 样式：复用 twin 现有卡片（miniCard glass / kvR / pill / actBtn / bar2），不新增 CSS。
 * 拼入方式见文件末尾 DISHUI_SPLICE（集成组执行，本文件不改 twin.html）。
 *
 * 就绪旗：函数声明会提升、var 初始化不会——守卫只认 DISHUI_READY
 * （同 DELIV_READY / DISH_READY 教训），本文件全部执行完才置 true。
 */
var DISHUI_READY = false;

/* ---- 模块内状态（只记界面层自己的事，不进存档） ---- */
var _duiTopic = null; // 选题池里被选中的方向 {label, marks, bonus, cat, mainInv}，立项时带进 topicBonus

/* ================= 小工具 ================= */
function _duiEsc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
function _duiDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time && typeof GAME.state.time.day === 'number') return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _duiDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + ((Math.floor(day) || 214) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _duiStores() {
  var list = [];
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) list = GAME.state.stores.list || []; } catch (e) {}
  if (!list.length) { try { if (typeof BIZ !== 'undefined' && Array.isArray(BIZ.storesX)) list = BIZ.storesX; } catch (e) {} }
  return list.filter(function (s) { return s && (s.status == null || s.status === '营业中'); });
}
function _duiInvNames() {
  var names = [];
  try { if (typeof dishInvRows === 'function') dishInvRows().forEach(function (r) { if (r && r[0]) names.push(r[0]); }); } catch (e) {}
  if (!names.length) names = ['五花肉（冷鲜）', '鸡蛋', '食用油（大豆）', '面粉（高筋）', '大米（东北）', '青菜（时令）', '辣椒（干）', '花椒', '鸡精/调味包', '冻品虾仁'];
  return names;
}
function _duiTeamMembers() {
  var out = [];
  try {
    if (typeof DISH_READY === 'undefined' || !DISH_READY || typeof dishState !== 'function') return out;
    var st = dishState();
    (st.team || []).forEach(function (t) {
      if (t.role !== '组长' && t.role !== '组员') return;
      var e = null;
      try { if (typeof _dishEmpById === 'function') e = _dishEmpById(t.empId); } catch (e2) {}
      out.push({ empId: t.empId, role: t.role, name: e ? e.name : '（已离职）', ability: e ? (e.ability || 0) : 0 });
    });
  } catch (e) {}
  return out;
}
function _duiLeaderAbility(st, leaderId) {
  var leader = null, sum = 0, n = 0;
  try {
    (st.team || []).forEach(function (t) {
      var e = null;
      try { if (typeof _dishEmpById === 'function') e = _dishEmpById(t.empId); } catch (e2) {}
      if (!e) return;
      if (String(t.empId) === String(leaderId)) leader = e; // v2.2 回归：select 回传的字符串 id 与数字 empId 须同口径比
      if (t.role === '组员') { sum += e.ability || 0; n++; }
    });
  } catch (e) {}
  return { leaderAbility: leader ? (leader.ability || 0) : 60, memberAvg: n ? sum / n : 60 };
}
/* 立项预览文案（只读推算，不写状态）：按当前表单值估品质分与每份食材钱 */
function _duiPreviewText(form) {
  form = form || {};
  var st = null;
  try { st = (typeof dishState === 'function') ? dishState() : null; } catch (e) {}
  if (!st) return '';
  var leaderId = form.leaderId || (function () { var m = _duiTeamMembers(); return m.length ? m[0].empId : null; })();
  var ab = _duiLeaderAbility(st, leaderId);
  var bonus = (_duiTopic && typeof _duiTopic.bonus === 'number') ? _duiTopic.bonus : 0;
  var q = 0;
  try { if (typeof dishQualityFormula === 'function') q = dishQualityFormula(ab.leaderAbility, ab.memberAvg, bonus, form.budgetTier || 'standard', 0); } catch (e) {}
  var recipe = [];
  if (form.mainInv) recipe.push({ inv: form.mainInv, qty: 0.25 });
  if (form.auxInv) recipe.push({ inv: form.auxInv, qty: 0.15 });
  var cost = 0;
  try { if (typeof dishUnitCost === 'function' && recipe.length) cost = dishUnitCost({ recipe: recipe }, _duiDay()); } catch (e) {}
  var price = Math.round(+form.price || 0);
  var parts = [];
  if (q > 0) parts.push('按现在这几个人手，估摸着能做到约 ' + q + ' 分（55 分以上才能拿去店里试卖）');
  if (recipe.length && price > 0) parts.push('每份食材钱约 ¥' + cost + '，目标售价 ¥' + price + '，食材占售价约 ' + Math.round(cost / price * 100) + '%');
  if (_duiTopic) parts.push('方向：「' + _duiTopic.label + '」');
  return parts.join(' · ');
}

/* ================= 动作分发（纯逻辑，无 DOM，可单测） =================
 * 每个动作先校验玩家输入，再调 GAME.mut.dishes.*；失败返回 {ok:false, reason}
 * （reason 是写给玩家看的一句话），成功返回 {ok:true, ...}。 */
/* v3.10：亲手花研发钱的动作被大事门/试点规矩拦下时，把拦下
 * 的原话带回界面；须老板亲手拍板的，附上可原样重试的一份，
 * 界面确认后再带 founderConfirmed 重办，没确认一分不动。 */
function dishUIAction(action, p) {
  p = p || {};
  var gated = ['start-research', 'start-trial', 'trial-decide', 'rework', 'deep-tasting',
    'recipe-main-up', 'recipe-main-down', 'substitute-apply'].indexOf(action) >= 0;
  var seq0 = 0;
  try { var b0 = (typeof dishRdLastBlock === 'function') ? dishRdLastBlock() : null; seq0 = b0 ? b0.seq : 0; } catch (e) {}
  var res = _dishUIActionInner(action, p);
  if (gated && res && !res.ok) {
    var blk = null;
    try { blk = (typeof dishRdLastBlock === 'function') ? dishRdLastBlock() : null; } catch (e) {}
    if (blk && blk.seq > seq0 && blk.reason) {
      res.reason = blk.reason;
      if (blk.needFounderConfirm) res.needFounderConfirm = true;
    }
    if (res.needFounderConfirm && !res.retry) {
      var params = {};
      Object.keys(p).forEach(function (k) { params[k] = p[k]; });
      res.retry = { action: action, params: params };
    }
  }
  return res;
}
function _dishUIActionInner(action, p) {
  p = p || {};
  try {
    /* 黑金试吃与上市拍板（v2.28）：账与闸门都在会员那边，这里只
     * 转交并把结果原话带回界面；没定型/没黑金会员/排满了等拒绝
     * 原因直接显示，不吞。 */
    if (action === 'tasting-start' || action === 'tasting-decide') {
      var mm = (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.member) ? GAME.mut.member : null;
      var r = null;
      if (action === 'tasting-start') {
        var opts = {};
        if (p.days != null) opts.days = p.days;
        if (p.discount != null) opts.discount = p.discount;
        if (mm && typeof mm.tastingStart === 'function') r = mm.tastingStart(p.id, opts);
        else if (typeof membTastingStart === 'function') r = membTastingStart(p.id, opts);
        else return { ok: false, reason: '会员那边还没就绪，黑金试吃先开不了' };
      } else {
        if (!p.decision) return { ok: false, reason: '先定这道菜怎么上市' };
        if (mm && typeof mm.newDishDecide === 'function') r = mm.newDishDecide(p.id, p.decision);
        else if (typeof membNewDishDecide === 'function') r = membNewDishDecide(p.id, p.decision);
        else return { ok: false, reason: '会员那边还没就绪，先定不了上市' };
      }
      if (!r) return { ok: false, reason: '这一步现在做不了' };
      return r.ok ? { ok: true, note: r.note || '' } : { ok: false, reason: r.reason || '这一步现在做不了' };
    }
    if (typeof GAME === 'undefined' || !GAME || !GAME.mut || !GAME.mut.dishes) return { ok: false, reason: '研发组还没就绪，稍后再试' };
    var m = GAME.mut.dishes;
    if (action === 'start-research') {
      var name = String(p.name || '').trim();
      if (!name) return { ok: false, reason: '先给新菜起个名字' };
      if (name.length > 12) return { ok: false, reason: '菜名别超过 12 个字' };
      var price = Math.round(+p.price || 0);
      if (!(price > 0)) return { ok: false, reason: '先定个目标售价' };
      var recipe = (Array.isArray(p.recipe) && p.recipe.length) ? p.recipe : (p.mainInv ? [{ inv: p.mainInv, qty: 0.25 }] : null);
      if (!recipe) return { ok: false, reason: '先选一道主料' };
      var startOpts = { name: name, cat: p.cat, mainInv: p.mainInv, recipe: recipe, price: price, difficulty: p.difficulty, budgetTier: p.budgetTier, leaderId: p.leaderId, topic: p.topic || null, founderConfirmed: !!p.founderConfirmed };
      var d = (p.deep && typeof m.deepStartResearch === 'function') ? m.deepStartResearch(startOpts) : m.startResearch(startOpts);
      return d ? { ok: true, id: d.id, note: p.deep ? '立项了：先小试打样、算清食材钱，请客人试吃打分，过线再进试点店。' : '' }
        : { ok: false, reason: p.deep ? '立项没成功，研发组可能还没组起来或者钱不够付立项费' : '立项没成功，研发组可能还没组起来' };
    }
    if (action === 'start-trial') {
      var ids = (Array.isArray(p.storeIds) ? p.storeIds : []).slice(0, 3);
      if (!ids.length) return { ok: false, reason: '先挑一家店试卖' };
      var t = m.startTrial(p.id, { storeIds: ids, days: p.days, trialPrice: p.trialPrice, acceptUnstable: !!p.acceptUnstable, founderConfirmed: !!p.founderConfirmed });
      return t ? { ok: true } : { ok: false, reason: '这道菜现在还不能试卖' };
    }
    if (action === 'stop-trial') return { ok: !!m.stopTrial(p.id), reason: '' };
    if (action === 'trial-decide') {
      var ok = m.trialDecide(p.id, p.decision, { trialPrice: p.trialPrice });
      return ok ? { ok: true } : { ok: false, reason: '这一步现在做不了' };
    }
    if (action === 'rework') return { ok: !!m.rework(p.id, { founderConfirmed: !!p.founderConfirmed }), reason: '' };
    if (action === 'rectify') return { ok: !!m.rectify(p.id), reason: '' };
    if (action === 'set-price') {
      var pr = Math.round(+p.price || 0);
      if (!(pr > 0)) return { ok: false, reason: '售价得是个正数' };
      return { ok: !!m.setPrice(p.id, pr), reason: '' };
    }
    if (action === 'launch') {
      var d2 = m.launch(p.id, { price: p.price });
      return d2 ? { ok: true } : { ok: false, reason: '菜单位子满了或者这个品类满了，先下架一道' };
    }
    if (action === 'retire') return { ok: !!m.retire(p.id), reason: '' };
    if (action === 'follow-rival') {
      var d3 = m.followRival(p.hitId);
      return d3 ? { ok: true, id: d3.id } : { ok: false, reason: '这道菜现在还学不了（可能刚听说，还没打听清楚）' };
    }
    /* v2.32 菜品组合工程：套餐 / 价格带调价 / 四季菜单，账与闸门
     * 都在 dishes.js，这里只转交并把结果原话带回界面。 */
    if (action === 'combo-create') {
      var ids = Array.isArray(p.dishIds) ? p.dishIds : [];
      if (ids.length < 2) return { ok: false, reason: '先挑 2–4 道菜搭套餐' };
      var cr = m.comboCreate({ name: p.name, dishIds: ids, price: p.price });
      return cr.ok ? { ok: true, id: cr.combo.id, note: '套餐「' + cr.combo.name + '」摆上菜单了，¥' + cr.combo.price + ' 一份。' } : { ok: false, reason: cr.reason };
    }
    if (action === 'combo-price') {
      var cp = m.comboSetPrice(p.id, p.price);
      return cp.ok ? { ok: true, note: '套餐价改成 ¥' + cp.combo.price + ' 了。' } : { ok: false, reason: cp.reason };
    }
    if (action === 'combo-toggle') {
      var ct = m.comboToggle(p.id);
      return ct.ok ? { ok: true, note: ct.combo.active ? '套餐恢复开卖了。' : '套餐先停卖了。' } : { ok: false, reason: ct.reason };
    }
    if (action === 'combo-remove') {
      var cm = m.comboRemove(p.id);
      return cm.ok ? { ok: true, note: '套餐「' + cm.combo.name + '」撤下来了。' } : { ok: false, reason: cm.reason };
    }
    if (action === 'band-price') {
      var bp = Math.round(+p.price || 0);
      if (!(bp > 0)) return { ok: false, reason: '售价得是个正数' };
      return m.setPrice(p.id, bp) ? { ok: true, note: '价格调好了，这个价位有人点了。' } : { ok: false, reason: '这道菜现在改不了价' };
    }
    if (action === 'season-tag') {
      var sg = m.setSeasonTag(p.id, p.tag || '');
      return sg.ok ? { ok: true, note: '记下了。' } : { ok: false, reason: sg.reason };
    }
    if (action === 'season-save') {
      var ss = m.seasonMenuSave(p.season);
      return ss.ok ? { ok: true, note: '现在的菜单存好了，换季时一键就能换回来。' } : { ok: false, reason: ss.reason };
    }
    if (action === 'season-rotate') {
      var sr = m.seasonRotate({});
      return sr.ok ? { ok: true, note: '菜单换成这一季的了。' } : { ok: false, reason: sr.reason };
    }
    /* v2.39 研发深化：菜单方案 / 全流程试吃 / 改配方 / 食材钱守线 /
     * 客人反馈 / 滞销清仓，账与闸门都在 dishes.js，这里只转交。 */
    if (action === 'plan-preset') {
      var pp = m.setMenuPlan({ preset: p.preset });
      return pp.ok ? { ok: true, note: '菜单往后按「' + pp.plan.name + '」摆，贴合 ' + pp.view.fit + ' 分。' } : { ok: false, reason: pp.reason };
    }
    if (action === 'plan-custom') {
      var pc = m.setMenuPlan({ catMix: p.catMix, bandMix: p.bandMix, heroShare: p.heroShare });
      return pc.ok ? { ok: true, note: '菜单摆法记下了，贴合 ' + pc.view.fit + ' 分。' } : { ok: false, reason: pc.reason };
    }
    if (action === 'plan-apply') {
      var pa = m.applyPlanAction(p.idx);
      return pa.ok ? { ok: true, note: pa.note || '办好了。' } : { ok: false, reason: pa.reason };
    }
    if (action === 'deep-tasting') {
      var dt = m.deepTasting(p.id, { founderConfirmed: !!p.founderConfirmed });
      return dt.ok ? { ok: true, note: '请 ' + dt.servings + ' 位客人试吃，花了 ¥' + dt.fee.toLocaleString() + '，明天出反馈。' } : { ok: false, reason: dt.reason };
    }
    if (action === 'deep-abandon') {
      var da = m.deepAbandon(p.id);
      return da.ok ? { ok: true, note: '放弃了，已花的 ¥' + da.spent.toLocaleString() + ' 沉没。' } : { ok: false, reason: da.reason };
    }
    if (action === 'recipe-main-up' || action === 'recipe-main-down') {
      var ra = m.recipeAdjust(p.id, { mainScale: action === 'recipe-main-up' ? 1.2 : 0.8, founderConfirmed: !!p.founderConfirmed });
      return ra.ok ? { ok: true, note: '新配方试做中，明天生效，每份食材钱 ¥' + ra.costAfter + '。' } : { ok: false, reason: ra.reason };
    }
    if (action === 'substitute-apply') {
      var sa = m.substituteApply(p.id, p.fromInv, p.toInv, { founderConfirmed: !!p.founderConfirmed });
      return sa.ok ? { ok: true, note: sa.note || '换好了，明天起按新配方卖。' } : { ok: false, reason: sa.reason };
    }
    if (action === 'cost-target') {
      var ct2 = m.setCostTarget(p.rate);
      return ct2.ok ? { ok: true, note: '线定好了：食材钱别超过售价的 ' + Math.round(ct2.target * 100) + '%。' } : { ok: false, reason: ct2.reason };
    }
    if (action === 'feedback-apply') {
      var fa = m.feedbackApply(p.id);
      return fa.ok ? { ok: true, note: fa.note } : { ok: false, reason: fa.reason };
    }
    if (action === 'elim-start') {
      var es = m.eliminateStart(p.id, {});
      return es.ok ? { ok: true, note: '七折清仓到 ' + _duiDateTxt(es.endDay) + '，之后下架腾位子。' } : { ok: false, reason: es.reason };
    }
    if (action === 'elim-cancel') {
      var ec = m.eliminateCancel(p.id);
      return ec.ok ? { ok: true, note: '先不清仓了，恢复原价。' } : { ok: false, reason: ec.reason };
    }
    if (action === 'elim-now') {
      var en = m.eliminateNow(p.id, {});
      return en.ok ? { ok: true, note: '下架了，菜单位子腾出来了。' } : { ok: false, reason: en.reason };
    }
    /* v3.10 评审复核与淘汰评审拍板 */
    if (action === 'rd-recheck' || action === 'rd-price-fix') {
      var rc = m.rdRecheck(p.id, action === 'rd-price-fix' ? { price: p.price } : {});
      return rc.ok ? { ok: true, note: rc.note } : { ok: false, reason: rc.reason };
    }
    if (action === 'elim-review') {
      var er = m.elimReviewDecide(p.id, p.decision, {});
      return er.ok ? { ok: true, note: er.note } : { ok: false, reason: er.reason };
    }
    return { ok: false, reason: '不认识的操作' };
  } catch (e) { return { ok: false, reason: '出了点问题，稍后再试' }; }
}

/* ================= 渲染：立项表单 ================= */
function _duiResearchFormHTML() {
  var st = null;
  try { st = (typeof dishState === 'function') ? dishState() : null; } catch (e) {}
  if (!st) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">研发组还没组起来，稍后再看。</div>';
  var invs = _duiInvNames();
  var members = _duiTeamMembers();
  var cats = (typeof DISH_CATS !== 'undefined' && DISH_CATS.length) ? DISH_CATS : ['招牌', '主食', '热菜', '小吃', '饮品', '甜品'];
  var tiers = (typeof DISH_BUDGET_TIERS !== 'undefined') ? DISH_BUDGET_TIERS : { frugal: { label: '省着花' }, standard: { label: '按标准' }, ample: { label: '给足预算' } };
  var budgetMin = (typeof DISH_BUDGET_MIN === 'number') ? DISH_BUDGET_MIN : 18000;
  var budgetMax = (typeof DISH_BUDGET_MAX === 'number') ? DISH_BUDGET_MAX : 45000;
  var cycleMin = (typeof DISH_CYCLE_MIN === 'number') ? DISH_CYCLE_MIN : 6;
  var cycleMax = (typeof DISH_CYCLE_MAX === 'number') ? DISH_CYCLE_MAX : 12;
  var leaderOpts = members.map(function (mm) {
    return '<option value="' + mm.empId + '"' + (mm.role === '组长' ? ' selected' : '') + '>' + _duiEsc(mm.name) + '（' + mm.role + ' · 能力 ' + mm.ability + ' 分）</option>';
  }).join('');
  var preview = _duiPreviewText({ leaderId: members.length ? members[0].empId : null, budgetTier: 'standard', mainInv: invs[0], price: 32 });
  return '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<input data-dui-field="name" placeholder="新菜名字，比如：酸汤鱼片" style="flex:1;min-width:160px;padding:7px 9px;font-size:13px" maxlength="12">' +
    '<select data-dui-field="cat" style="padding:7px 6px;font-size:13px">' + cats.map(function (c) { return '<option value="' + c + '"' + (c === '热菜' ? ' selected' : '') + '>' + c + '</option>'; }).join('') + '</select>' +
    '<select data-dui-field="mainInv" style="padding:7px 6px;font-size:13px">' + invs.map(function (n, i) { return '<option value="' + _duiEsc(n) + '"' + (i === 0 ? ' selected' : '') + '>' + _duiEsc(n) + '（主料）</option>'; }).join('') + '</select>' +
    '<select data-dui-field="auxInv" style="padding:7px 6px;font-size:13px"><option value="">不加辅料</option>' + invs.map(function (n) { return '<option value="' + _duiEsc(n) + '">' + _duiEsc(n) + '（辅料）</option>'; }).join('') + '</select>' +
    '<label style="font-size:12.5px;font-weight:700">目标售价 ¥<input data-dui-field="price" type="number" value="32" min="1" style="width:64px;padding:7px 6px;font-size:13px"></label>' +
    '<select data-dui-field="difficulty" style="padding:7px 6px;font-size:13px"><option value="1">好做</option><option value="2" selected>一般难度</option><option value="3">难做</option></select>' +
    '<select data-dui-field="budgetTier" style="padding:7px 6px;font-size:13px">' + Object.keys(tiers).map(function (k) { return '<option value="' + k + '"' + (k === 'standard' ? ' selected' : '') + '>' + tiers[k].label + '</option>'; }).join('') + '</select>' +
    '<select data-dui-field="leaderId" style="padding:7px 6px;font-size:13px">' + leaderOpts + '</select>' +
    '<button class="actBtn" data-dish-act="start-research">立项做这道菜</button>' +
    '<button class="actBtn" data-dish-act="start-research-deep">立项走全程</button></div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:4px">走全程的菜先小试打样、算清食材钱，请客人试吃打分，过线才进 1–2 家试点店，卖得好再全店上市。</div>' +
    '<div id="duiPreview" style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">' + _duiEsc(preview) + '</div>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:4px">做一道新菜要花 ¥' + budgetMin.toLocaleString() + '–¥' + budgetMax.toLocaleString() + '，' + cycleMin + '–' + cycleMax + ' 天出成品；花掉的钱走项目账，口味做砸了就沉没了。</div>';
}

/* ================= 渲染：选题池 ================= */
function _duiTopicsHTML() {
  var topics = [];
  try { if (typeof dishBuildTopics === 'function') topics = dishBuildTopics() || []; } catch (e) {}
  if (!topics.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这阵子没有特别火的品类，可以自己定个方向立项。</div>';
  return topics.map(function (t, i) {
    return '<div class="kvR"><span>' + _duiEsc(t.label) + '</span><b>' + (t.marks || []).join(' · ') + ' <button class="actBtn" data-dish-act="use-topic" data-topic-idx="' + i + '">按这个方向做</button></b></div>';
  }).join('');
}

/* ================= 渲染：对手在卖（跟学入口） ================= */
function _duiRivalHitsHTML() {
  var st = null;
  try { st = (typeof dishState === 'function') ? dishState() : null; } catch (e) {}
  if (!st) return '';
  var day = _duiDay();
  var hits = (st.rivalHits || []).slice().reverse();
  if (!hits.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">最近没听说对手上了什么新菜。</div>';
  var lag = (typeof DISH_FOLLOW_INTEL_LAG_DAYS === 'number') ? DISH_FOLLOW_INTEL_LAG_DAYS : 2;
  return hits.map(function (h) {
    var ago = (typeof h.sinceDay === 'number') ? Math.max(0, day - h.sinceDay) : 0;
    var hot = (h.heat || 0) >= 8 ? '对方卖得挺火' : '对方也在卖';
    var btn;
    if (h.copiedByUs) btn = '<span style="font-size:12px;color:var(--mut);font-weight:700">已经学过了</span>';
    else if (ago < lag) btn = '<span style="font-size:12px;color:var(--mut);font-weight:700">刚听说，还没打听清楚，过两天再看</span>';
    else btn = '<button class="actBtn" data-dish-act="follow-rival" data-hit-id="' + _duiEsc(h.id || h.dishName) + '">学这道菜</button>';
    return '<div class="kvR"><span>「' + _duiEsc(h.rivalName || '对手') + '」的「' + _duiEsc(h.dishName) + '」（' + _duiEsc(h.cat || '') + '）· 上了 ' + ago + ' 天 · ' + hot + '</span><b>' + btn + '</b></div>';
  }).join('') +
  '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">学来的菜省了选题的功夫，花的钱和时间都比自研少，但做出来的味道上限低一截，上架也没有刚上架那阵的新鲜劲。</div>';
}

/* ================= 渲染：在研与试卖 ================= */
function _duiTrialFormHTML(dish) {
  var stores = _duiStores();
  if (!stores.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">没有能试卖的店。</div>';
  var boxes = stores.slice(0, 8).map(function (s, i) {
    return '<label style="font-size:12.5px;font-weight:700;margin-right:10px;white-space:nowrap"><input type="checkbox" data-dui-trial-store value="' + s.id + '"' + (i === 0 ? ' checked' : '') + '> ' + _duiEsc(s.name) + '</label>';
  }).join('');
  var accept = (dish.rd && dish.rd.result === '口味不稳') ? ' data-accept-unstable="1"' : '';
  var isFlow = !!(dish.rd && dish.rd.flow);
  return '<div style="margin-top:8px;padding:8px;background:rgba(10,20,36,.35);border-radius:8px">' +
    '<div style="font-size:12.5px;font-weight:800;margin-bottom:6px">' +
    (isFlow ? '挑 1–2 家试点店试卖，卖得好再全店推广' : '挑 1–3 家店试卖') +
    (accept ? '（这道菜口味还不稳，试卖的分数可能会难看）' : '') + '</div>' +
    '<div style="margin-bottom:6px">' + boxes + '</div>' +
    '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
    '<label style="font-size:12.5px;font-weight:700">卖几天 <select data-dui-trial-days style="padding:6px;font-size:13px"><option value="3">3 天</option><option value="4" selected>4 天</option><option value="5">5 天</option></select></label>' +
    '<label style="font-size:12.5px;font-weight:700">试卖价 ¥<input data-dui-trial-price type="number" value="' + dish.price + '" min="1" style="width:64px;padding:6px;font-size:13px"></label>' +
    '<button class="actBtn" data-dish-act="start-trial" data-dish-id="' + dish.id + '"' + accept + '>开始试卖</button></div></div>';
}
/* 黑金试吃入口（v2.28）：定型待上市的在研菜在这里就能开启试吃
 * 或先给金卡黑金卖一周；试吃中显示卖了多少，反馈出来在这里
 * 拍板上市。能不能开、开几天、试吃价多少都由会员那边说了算，
 * 这里只摆按钮与现状。 */
function _duiTastingView() {
  var view = null;
  try { if (typeof membTastingView === 'function') view = membTastingView(); } catch (e) {}
  if (!view) {
    try {
      if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.memberDishTastings === 'function')
        view = GAME.sel.memberDishTastings();
    } catch (e) {}
  }
  return view;
}
function _duiTastingBlockHTML(dish, view) {
  if (!view) return '';
  var id = String(dish.id);
  function findRow(rows) {
    var found = null;
    (rows || []).forEach(function (r) { if (String(r.dishId) === id) found = r; });
    return found;
  }
  function btn(decision, label) {
    return '<button class="actBtn" data-dish-act="tasting-decide" data-decision="' + decision +
      '" data-dish-id="' + _duiEsc(dish.id) + '" style="min-height:44px">' + label + '</button>';
  }
  var active = findRow(view.active);
  if (active) {
    return '<div style="font-size:12.5px;font-weight:700;margin:6px 0">正在给黑金会员试吃：只有黑金会员能点，试吃价 ¥' +
      active.tastePrice + '，还剩 ' + active.daysLeft + ' 天；已卖出 ' + active.sold +
      ' 份、进账 ¥' + (active.rev || 0).toLocaleString() + '。试吃完出反馈，再定怎么上市。</div>';
  }
  var fb = findRow(view.feedback);
  if (fb) {
    var f = fb.feedback || {};
    return '<div style="font-size:12.5px;font-weight:700;margin:6px 0">黑金会员试吃反馈：' +
      _duiEsc(f.gradeLabel || '') + '，约 ' + Math.round((f.praise || 0) * 100) +
      '% 说好、约 ' + Math.round((f.repurchase || 0) * 100) + '% 想再来吃。定一下这道菜怎么上市：</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      btn('direct', '直接全员上市') + btn('presale', '先给金卡黑金卖一周') +
      btn('discount', '降一成价上市') + btn('exclusive', '放进专享位') +
      btn('rework', '回炉改配方') + btn('drop', '先不上') + '</div>';
  }
  var pre = findRow(view.presale);
  if (pre) {
    var ps = pre.presale || {};
    return '<div style="font-size:12.5px;font-weight:700;margin:6px 0">正在先给金卡和黑金会员卖，还剩 ' +
      (ps.daysLeft || 0) + ' 天，卖满一周自动全员开卖；已卖出 ' + (ps.sold || 0) +
      ' 份、进账 ¥' + (ps.rev || 0).toLocaleString() + '。</div>';
  }
  var cand = findRow(view.candidates);
  if (cand) {
    return '<div style="font-size:12.5px;font-weight:700;margin:6px 0">这道菜定型了，也可以先让黑金会员尝尝再上市（不占菜单位子）：</div>' +
      '<div style="display:flex;gap:8px;flex-wrap:wrap">' +
      '<button class="actBtn" data-dish-act="tasting-start" data-dish-id="' + _duiEsc(dish.id) +
      '" style="min-height:44px">开启黑金试吃（5 天 · 8 折）</button>' +
      btn('presale', '先给金卡黑金卖一周') + '</div>';
  }
  return '';
}
/* v2.39 全流程在研菜的这一段：走到哪一步、成本算出来没有、
 * 请客人试吃、客人反馈与照着改、中途放弃。 */
function _duiDeepBlockHTML(d) {
  var rd = d.rd || {};
  var flow = rd.flow;
  var out = '';
  if (flow) {
    var phaseLabel = (typeof DISH_RD2_PHASE_LABEL !== 'undefined' && DISH_RD2_PHASE_LABEL[flow.phase]) || flow.phase || '在研';
    out += '<div style="font-size:12.5px;font-weight:700;margin:6px 0">这道菜走到「' + _duiEsc(phaseLabel) + '」这一步了';
    if (flow.costCheck) out += '；成本算过：每份食材钱 ¥' + flow.costCheck.unitCost + '，占售价 ' + Math.round(flow.costCheck.costRate * 100) + '%' +
      (flow.costCheck.level === '超标' ? '，超了老板定的线' : '，守得住');
    out += '。</div>';
    /* v3.10 在研项目卡：评审三项分、食材钱与线、试点分店账、下一步 */
    var proj = null;
    try {
      if (typeof dishRdProjectsView === 'function')
        proj = dishRdProjectsView().projects.filter(function (x) { return x.dishId === d.id; })[0] || null;
    } catch (e) {}
    if (proj) {
      if (proj.review) {
        out += '<div style="font-size:12.5px;font-weight:700;margin:6px 0">内部试吃评审（' + _duiEsc(proj.review.dayText) +
          '）：口味 ' + proj.review.taste + ' 分 · 出品稳定 ' + proj.review.stability +
          ' 分 · 食材钱 ' + proj.review.costScore + ' 分，总分 ' + proj.review.total + '，' +
          (proj.review.pass ? '过线了。' : '没过线（' + _duiEsc(proj.review.fails.join('、')) + '）。') + '</div>';
      }
      out += '<div style="font-size:12.5px;font-weight:700;margin:6px 0">每份食材钱 ¥' + proj.unitCost +
        '，占售价 ' + Math.round(proj.costRate * 100) + '%，老板定的线 ' + Math.round(proj.redline * 100) + '%' +
        (proj.costRate > proj.redline ? '，超线了：卖到 ¥' + proj.suggestedPrice + ' 或改配方，复核过线才能进试点店。' : '，守得住。') + '</div>';
      if (proj.pilot && proj.pilot.byStore && proj.pilot.byStore.length) {
        out += proj.pilot.byStore.map(function (b) {
          return '<div style="font-size:12.5px;font-weight:700;margin:4px 0">试点店「' + _duiEsc(b.storeName) +
            '」：已卖 ' + b.sold + ' 份、进账 ¥' + b.revenue.toLocaleString() +
            (b.ratingAvg ? '，客人打 ' + b.ratingAvg + ' 分' : '') +
            (b.repDelta < 0 ? '，差评把这家店口碑拉低了 ' + Math.abs(b.repDelta) + ' 分' : '') + '。</div>';
        }).join('');
      }
      if (proj.next) out += '<div style="font-size:12.5px;font-weight:800;margin:6px 0">下一步：' + _duiEsc(proj.next.label) + '</div>';
      var rdBtns = '';
      if (proj.next && proj.next.key === 'price-fix') {
        rdBtns += '<button class="actBtn" data-dish-act="rd-price-fix" data-price="' + proj.suggestedPrice +
          '" data-dish-id="' + d.id + '" style="min-height:44px">按 ¥' + proj.suggestedPrice + ' 定价并复核</button>' +
          '<button class="actBtn" data-dish-act="rd-recheck" data-dish-id="' + d.id + '" style="min-height:44px">不调价，重新复核</button>';
      } else if (proj.review && !proj.review.pass && proj.next && proj.next.key === 'rework') {
        rdBtns += '<button class="actBtn" data-dish-act="rework" data-dish-id="' + d.id + '" style="min-height:44px">回炉改配方</button>';
      }
      if (rdBtns) out += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0">' + rdBtns + '</div>';
    }
  }
  var fbHtml = '';
  try { if (typeof dishFeedbackHTML === 'function') fbHtml = dishFeedbackHTML(d.id); } catch (e) {}
  out += fbHtml;
  var btns = '';
  if (d.stage === '研发中' && (rd.result === '可试卖' || rd.result === '口味不稳') && !(flow && flow.tastingDone)) {
    btns += '<button class="actBtn" data-dish-act="deep-tasting" data-dish-id="' + d.id + '" style="min-height:44px">请客人试吃</button>';
  }
  if (fbHtml && fbHtml.indexOf('已经照着改过了') < 0) {
    btns += '<button class="actBtn" data-dish-act="feedback-apply" data-dish-id="' + d.id + '" style="min-height:44px">照客人说的改</button>';
  }
  if (d.stage === '研发中' || d.stage === '试卖中') {
    btns += '<button class="actBtn" data-dish-act="deep-abandon" data-dish-id="' + d.id + '" style="min-height:44px">放弃这道菜</button>';
  }
  if (btns) out += '<div style="display:flex;gap:8px;flex-wrap:wrap;margin:6px 0">' + btns + '</div>';
  return out;
}
function _duiPipelineHTML() {
  var st = null;
  try { st = (typeof dishState === 'function') ? dishState() : null; } catch (e) {}
  if (!st) return '';
  var day = _duiDay();
  var doing = st.library.filter(function (d) {
    return d.stage === '研发中' || d.stage === '试卖中' || (d.rd && d.rd.result === '试卖待裁决');
  });
  if (!doing.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">研发组手头没有在研的菜，去选题池挑一道。</div>';
  var tasteView = _duiTastingView();
  return doing.map(function (d) {
    var rd = d.rd || {};
    var pr = rd.cycleDays ? Math.round((1 - (rd.daysLeft || 0) / rd.cycleDays) * 100) : 100;
    if (d.stage === '试卖中') pr = 100;
    var head = '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap"><b>' + _duiEsc(d.name) + '</b>' +
      '<span class="pill' + (d.stage === '试卖中' ? ' mid' : '') + '">' + _duiEsc(d.stage === '研发中' ? (rd.result || '在研') : d.stage) + '</span>' +
      (d.quality > 0 ? '<span style="font-size:12px;font-weight:700">做到 ' + d.quality + ' 分</span>' : '') +
      '<span style="font-size:12px;color:var(--mut);font-weight:700;margin-left:auto">预算 ¥' + (rd.budget || 0).toLocaleString() + ' · 已花 ¥' + (rd.spent || 0).toLocaleString() + '</span></div>';
    var bar = '<div style="margin:6px 0"><span style="display:inline-block;width:120px"><span class="bar2"><i style="width:' + pr + '%"></i></span></span> ' + pr + '%</div>';
    var body = '';
    if (d.stage === '研发中' && rd.result === '口味不稳') {
      body = '<div style="font-size:12.5px;font-weight:700;margin:4px 0">做出来了但口味不稳，可以回炉再做 3 天，也可以带病拿去店里试卖。</div>' +
        '<div style="display:flex;gap:8px;flex-wrap:wrap"><button class="actBtn" data-dish-act="rework" data-dish-id="' + d.id + '">回炉再研</button></div>' +
        _duiTrialFormHTML(d);
    } else if (d.stage === '研发中' && rd.result === '可试卖') {
      body = '<div style="font-size:12.5px;font-weight:700;margin:4px 0">成品出来了，挑几家店试卖几天，看客人买不买账。</div>' + _duiTrialFormHTML(d);
    } else if (d.stage === '研发中' && rd.qaVerdict === '否决') {
      body = '<div style="font-size:12.5px;font-weight:700;margin:4px 0">食品安全没过审：' + _duiEsc(rd.qaNote || '') + '整改完才能重审。</div>' +
        '<button class="actBtn" data-dish-act="rectify" data-dish-id="' + d.id + '">整改后重审</button>';
    } else if (d.stage === '研发中' && rd.result === '试卖待裁决') {
      var rep = null;
      try { if (typeof dishTrialReport === 'function') rep = dishTrialReport(d.id); } catch (e) {}
      var repHtml = '';
      try { if (typeof dishTrialReportHTML === 'function') repHtml = dishTrialReportHTML(d.id); } catch (e) {}
      body = repHtml ||
        '<div style="font-size:12.5px;font-weight:700;margin:4px 0">试卖结束：日均卖 ' + (rep ? rep.avgSold : 0) + ' 份 · 平均打分 ' + (rep ? rep.ratingAvg : 0) + ' 分 · ' + (rep ? rep.verdict : '') + '</div>';
      body += '<div style="display:flex;gap:8px;flex-wrap:wrap;align-items:center;margin-top:8px">' +
        '<button class="actBtn" data-dish-act="trial-decide" data-decision="launch" data-dish-id="' + d.id + '">上架开卖</button>' +
        '<label style="font-size:12.5px;font-weight:700">降到 ¥<input data-dui-extend-price type="number" value="' + Math.max(1, d.price - 4) + '" min="1" style="width:56px;padding:6px;font-size:13px"></label>' +
        '<button class="actBtn" data-dish-act="trial-decide" data-decision="extend" data-dish-id="' + d.id + '">降价再试 2 天</button>' +
        '<button class="actBtn" data-dish-act="trial-decide" data-decision="drop" data-dish-id="' + d.id + '">放弃</button></div>';
    } else if (d.stage === '试卖中') {
      var tr = st.trials[d.id];
      var elapsed = tr ? (tr.days || []).length : 0;
      var sold = tr ? (tr.days || []).reduce(function (s, x) { return s + (x.sold || 0); }, 0) : 0;
      body = '<div style="font-size:12.5px;font-weight:700;margin:4px 0">正在 ' + (tr ? tr.storeIds.length : 0) + ' 家店试卖，卖了 ' + elapsed + ' 天（共 ' + (tr ? tr.daysPlanned : 0) + ' 天），已卖 ' + sold + ' 份。</div>' +
        '<button class="actBtn" data-dish-act="stop-trial" data-dish-id="' + d.id + '">提前结束试卖</button>';
    } else if (d.stage === '研发中') {
      body = '<div style="font-size:12.5px;font-weight:700;margin:4px 0">还剩 ' + (rd.daysLeft || 0) + ' 天出成品。</div>';
    }
    body += _duiDeepBlockHTML(d);
    body += _duiTastingBlockHTML(d, tasteView);
    return '<div data-dui-dish="' + d.id + '" style="padding:10px 0;border-top:1px solid rgba(125,195,255,.14)">' + head + bar + body + '</div>';
  }).join('');
}

/* ================= 渲染：菜品库（可动手：改价 / 下架 / 重新上架） ================= */
/* ================= v3.21 菜品来路看板（真账版） =================
 * 点一道菜，看清它从哪来：配方每味料用多少、占食材钱
 * 几成、最近到货批次是谁送的、验没验过、保质期到哪天、
 * 摆上菜单卖多少钱、今天卖了几份。只读现账：配方读菜品
 * 库、单价读当日行情、批次读后厨台账；没有批次记录就
 * 明说还没记上，不编供应商、不编产地。选哪道菜只记在
 * 界面里，不进存档、不改价、不动库存。 */
var _duiTraceDishId = null;
function _duiTracePeekState() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.dishes &&
        Array.isArray(GAME.state.dishes.library)) return GAME.state.dishes;
  } catch (e) {}
  return null;
}
function _duiTraceBatches() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.kitchen &&
        Array.isArray(GAME.state.kitchen.batches)) return GAME.state.kitchen.batches;
  } catch (e) {}
  return [];
}
function dishTraceView(dishId) {
  var st = _duiTracePeekState();
  var view = { dish: null, rows: [], batches: [], suppliers: [], costTotal: 0,
    costRate: 0, menuIds: [], pick: [] };
  if (!st || !st.library.length) return view;
  view.menuIds = Array.isArray(st.menu) ? st.menu.slice() : [];
  var want = dishId != null ? dishId : _duiTraceDishId;
  var dish = null;
  st.library.forEach(function (d) { if (d && String(d.id) === String(want)) dish = d; });
  if (!dish) st.library.forEach(function (d) {
    if (!dish && d && view.menuIds.indexOf(d.id) >= 0) dish = d;
  });
  if (!dish) dish = st.library[0];
  view.dish = dish;
  view.pick = st.library.filter(function (d) {
    return d && (view.menuIds.indexOf(d.id) >= 0 || String(d.id) === String(dish.id));
  }).slice(0, 8).map(function (d) { return { id: d.id, name: d.name }; });
  var day = _duiDay();
  var invs = {}, pres = {};
  (dish.recipe || []).forEach(function (r) {
    if (!r || !r.inv) return;
    invs[r.inv] = true;
    if (r.pre) pres[r.pre] = true;
    var price = 0;
    try { if (typeof dishInvUnitPrice === 'function') price = +dishInvUnitPrice(r.inv, day) || 0; } catch (e) {}
    var cost = Math.round((+r.qty || 0) * price * 100) / 100;
    view.costTotal += cost;
    view.rows.push({ inv: r.inv, qty: +r.qty || 0, pre: r.pre || null,
      unitPrice: price, cost: cost, share: 0 });
  });
  view.costTotal = Math.round(view.costTotal * 100) / 100;
  view.rows.forEach(function (r) {
    r.share = view.costTotal > 0 ? Math.round(r.cost / view.costTotal * 100) : 0;
  });
  view.rows.sort(function (a, b) { return b.cost - a.cost; });
  view.costRate = dish.price > 0 ? Math.round(view.costTotal / dish.price * 100) : 0;
  var storeNames = {};
  _duiStores().forEach(function (s) { if (s && s.id != null) storeNames[s.id] = s.name; });
  view.batches = _duiTraceBatches().filter(function (b) {
    if (!b || typeof b !== 'object') return false;
    if (b.kind === 'PROC') return !!(b.sku && pres[b.sku]);
    return !!(b.ingredient && invs[b.ingredient]);
  }).sort(function (a, b) { return (+b.day || 0) - (+a.day || 0); }).slice(0, 6)
    .map(function (b) {
      var stores = [];
      (Array.isArray(b.deliveries) ? b.deliveries : []).forEach(function (d) {
        var nm = d && storeNames[d.storeId];
        if (nm && stores.indexOf(nm) < 0) stores.push(nm);
      });
      if (!stores.length && b.storeId != null && storeNames[b.storeId]) stores.push(storeNames[b.storeId]);
      return { id: String(b.id || ''), kind: b.kind === 'PROC' ? 'PROC' : 'LOT',
        ingredient: b.ingredient || null, sku: b.sku || null,
        supplier: b.supplier || null, qa: b.qa || null, status: b.status || null,
        day: +b.day || 0, expiresDay: +b.expiresDay || 0,
        leftQty: Math.max(0, +b.leftQty || 0), stores: stores };
    });
  view.batches.forEach(function (b) {
    if (b.supplier && view.suppliers.indexOf(b.supplier) < 0) view.suppliers.push(b.supplier);
  });
  return view;
}
function dishTraceHTML() {
  var view = dishTraceView();
  if (!view.dish) {
    return '<div class="trace321-note">菜品库还是空的。先想一道新菜、试卖上架，这里就能顺着配方看它每味料从哪来。</div>';
  }
  var d = view.dish;
  var h = '<div class="trace321-pick" role="group" aria-label="选一道菜看它的来路">';
  view.pick.forEach(function (p) {
    var on = String(p.id) === String(d.id);
    h += '<button class="actBtn' + (on ? '' : ' blue') + '" data-dish-act="trace" data-dish-id="' +
      _duiEsc(p.id) + '" aria-pressed="' + (on ? 'true' : 'false') + '">' +
      (on ? '● ' : '○ ') + _duiEsc(p.name) + '</button>';
  });
  h += '</div>';
  var fromTxt = view.suppliers.length ? view.suppliers.join('、')
    : '还没记上到货批次';
  var prepTxt = view.rows.some(function (r) { return r.pre; })
    ? '中央厨房先备成半成品，再送到各店' : '各店后厨现备现炒';
  h += '<div class="trace321-chain trace321-scroll">' +
    '<div class="trace321-node"><b>货从哪来</b><span>' + _duiEsc(fromTxt) + '</span></div>' +
    '<div class="trace321-arrow" aria-hidden="true">›</div>' +
    '<div class="trace321-node"><b>后厨怎么备</b><span>' + prepTxt + '</span></div>' +
    '<div class="trace321-arrow" aria-hidden="true">›</div>' +
    '<div class="trace321-node"><b>摆上菜单</b><span>「' + _duiEsc(d.name) + '」卖 ¥' +
      (+d.price || 0) + '，今天卖出 ' + (+d.soldToday || 0) + ' 份' +
      (d.ratingCnt ? '，客人打 ' + d.rating + ' 分' : '') + '</span></div></div>';
  if (!view.rows.length) {
    h += '<div class="trace321-note">这道菜还没写配方，先把主料辅料定下来，来路才看得清。</div>';
  } else {
    view.rows.forEach(function (r) {
      h += '<div class="trace321-row"><span class="trace321-name">' + _duiEsc(r.inv) +
        ' · 每份用 ' + r.qty + (r.pre ? ' · 中央厨房备好送来' : '') + '</span>' +
        '<span class="trace321-bar" aria-hidden="true"><i style="width:' +
        Math.max(2, Math.min(100, r.share)) + '%"></i></span>' +
        '<span class="trace321-amt">¥' + r.cost.toFixed(2) + ' · 占 ' + r.share + '%</span></div>';
    });
    h += '<div class="trace321-note">每份食材钱约 ¥' + view.costTotal.toFixed(2) +
      '，占售价约 ' + view.costRate + '%。条越长，这味料在食材钱里占得越重，涨价时先盯它。</div>';
  }
  if (!view.batches.length) {
    h += '<div class="trace321-note">这道菜的料还没记上到货批次，先按门店直采的账走；货一到店、批次记上，这里就会写清是谁送的、验没验过。</div>';
  } else {
    h += '<div style="margin-top:8px">';
    view.batches.forEach(function (b) {
      h += '<div class="trace321-row"><span class="trace321-name">' +
        _duiEsc(b.ingredient || '半成品') + ' · ' +
        _duiEsc(b.supplier || (b.kind === 'PROC' ? '中央厨房' : '门店直采')) +
        (b.stores.length ? ' → ' + _duiEsc(b.stores.join('、')) : '') + '</span>' +
        '<span class="trace321-amt">' + _duiEsc(b.qa || '待检') +
        (b.status && b.status !== '正常' ? ' · ' + _duiEsc(b.status) : '') +
        ' · 还剩 ' + b.leftQty + ' 份' +
        (b.expiresDay ? ' · 保质期到 ' + _duiDateTxt(b.expiresDay) : '') + '</span></div>';
    });
    h += '</div><div class="trace321-note">批次号在后厨台账里逐笔可查；哪批验不过、哪批快到期，先停用那一批，别整道菜一起停。</div>';
  }
  return h;
}

function _duiLibraryHTML() {
  var st = null;
  try { st = (typeof dishState === 'function') ? dishState() : null; } catch (e) {}
  if (!st || !st.library.length) return '<div style="font-size:12.5px;color:var(--mut);font-weight:700">菜品库是空的。</div>';
  var slots = (typeof DISH_MENU_SLOTS === 'number') ? DISH_MENU_SLOTS : 12;
  var thin = (typeof DISH_COSTRATE_THIN === 'number') ? DISH_COSTRATE_THIN : 0.50;
  var stageLabel = (typeof DISH_STAGE_LABEL !== 'undefined') ? DISH_STAGE_LABEL : {};
  var rows = st.library.map(function (d) {
    var onMenu = st.menu.indexOf(d.id) >= 0;
    var cost = 0;
    try { if (typeof dishUnitCost === 'function') cost = dishUnitCost(d, _duiDay()); } catch (e) {}
    var act = '';
    if (onMenu) act = '<button class="actBtn" data-dish-act="retire" data-dish-id="' + d.id + '">下架</button>';
    else if (d.stage === '已下架' && d.onDay != null) act = '<button class="actBtn" data-dish-act="launch" data-dish-id="' + d.id + '">重新上架</button>';
    else act = '<span style="font-size:12px;color:var(--mut);font-weight:700">—</span>';
    /* v2.39 改配方：主料多放/少放两成，试做一天后生效 */
    if (d.stage !== '试卖中' && !d.recipePending) {
      act += ' <button class="actBtn" data-dish-act="recipe-main-up" data-dish-id="' + d.id + '">主料多放两成</button>' +
        ' <button class="actBtn" data-dish-act="recipe-main-down" data-dish-id="' + d.id + '">主料少放两成</button>';
    } else if (d.recipePending) {
      act += ' <span style="font-size:12px;color:var(--mut);font-weight:700">新配方试做中</span>';
    }
    act += ' <button class="actBtn blue" data-dish-act="trace" data-dish-id="' + d.id + '">看这道菜的来路</button>';
    return '<tr><td>' + _duiEsc(d.name) + (d.source === '跟学' ? ' <span class="pill mid">学来的</span>' : '') +
      (d.limited ? ' <span class="pill mid">限量</span>' : '') + (st._soldout && st._soldout[d.id] ? ' <span class="pill warn">今日售罄</span>' : '') + '</td>' +
      '<td>' + d.cat + '</td>' +
      '<td class="r"><input data-dui-price type="number" value="' + d.price + '" min="1" style="width:56px;padding:4px 6px;font-size:12.5px"> <button class="actBtn" data-dish-act="set-price" data-dish-id="' + d.id + '">改价</button></td>' +
      '<td class="r">' + (d.soldToday || 0) + ' 份</td>' +
      '<td class="r">' + (d.ratingCnt ? d.rating + ' 分' : '—') + '</td>' +
      '<td class="r"' + (d.costRate > thin ? ' style="color:#FF9D9D;font-weight:900"' : '') + '>¥' + cost + (d.costRate > thin ? ' · 毛利过薄' : '') + '</td>' +
      '<td><span class="pill' + (d.stage === '爆款' ? '' : d.stage === '衰退' ? ' warn' : d.stage === '新品' || d.stage === '试卖中' ? ' mid' : '') + '">' + (stageLabel[d.stage] || d.stage) + '</span></td>' +
      '<td class="r">' + act + '</td></tr>';
  }).join('');
  return '<table class="pl"><tr><th>菜品</th><th>品类</th><th class="r">售价</th><th class="r">今日卖出</th><th class="r">顾客打分</th><th class="r">每份食材钱</th><th>卖得怎么样</th><th class="r"></th></tr>' + rows + '</table>' +
    '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:6px">全网菜单一共 ' + slots + ' 个位子，现在占了 ' + st.menu.length + ' 个；7 天内改价超过 2 次，客人会觉得价格不稳，打分会往下掉一点。</div>';
}

/* ================= 渲染：工作台整板 ================= */
function dishWorkbenchHTML() {
  var teamHtml = '';
  try { if (typeof dishTeamHTML === 'function') teamHtml = dishTeamHTML(); } catch (e) {}
  return '<div id="duiMsg" style="font-size:12.5px;font-weight:800;color:#F5C86B;margin-bottom:8px"></div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>想个新菜</h4>' + _duiResearchFormHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>选题池</h4>' + _duiTopicsHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>对手在卖</h4>' + _duiRivalHitsHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>在研与试卖</h4>' + _duiPipelineHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>菜单搭配</h4>' + (typeof dishMatrixHTML === 'function' ? dishMatrixHTML() : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>价位摆得匀不匀</h4>' + (typeof dishPriceBandsHTML === 'function' ? dishPriceBandsHTML(true) : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>套餐</h4>' + (typeof dishComboHTML === 'function' ? dishComboHTML(true) : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>四季菜单</h4>' + (typeof dishSeasonHTML === 'function' ? dishSeasonHTML(true) : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>菜单想摆成什么样</h4>' + (typeof dishPlanHTML === 'function' ? dishPlanHTML(true) : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>食材钱守不守得住</h4>' + (typeof dishCostHTML === 'function' ? dishCostHTML(true) : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>卖不动的菜</h4>' + (typeof dishSlowHTML === 'function' ? dishSlowHTML(true) : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>上市后卖得怎么样</h4>' + (typeof dishRdTrackHTML === 'function' ? dishRdTrackHTML(true) : '') + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>这道菜的来路</h4>' + dishTraceHTML() + '</div>' +
    '<div class="miniCard glass" style="margin-bottom:12px"><h4>菜品库</h4>' + _duiLibraryHTML() + '</div>' +
    '<div class="miniCard glass"><h4>研发组</h4>' + teamHtml + '</div>';
}

/* ================= 绑定：按钮动作 + 表单联动 ================= */
function _duiRefreshPreview(el) {
  try {
    var pv = el.querySelector ? el.querySelector('#duiPreview') : null;
    if (!pv) return;
    var form = _duiReadForm(el);
    pv.textContent = _duiPreviewText(form);
  } catch (e) {}
}
function _duiReadForm(el) {
  var out = {};
  try {
    var get = function (sel) { var n = el.querySelector ? el.querySelector(sel) : null; return n ? n.value : ''; };
    out.name = get('[data-dui-field="name"]');
    out.cat = get('[data-dui-field="cat"]');
    out.mainInv = get('[data-dui-field="mainInv"]');
    out.auxInv = get('[data-dui-field="auxInv"]');
    out.price = +get('[data-dui-field="price"]') || 0;
    out.difficulty = +get('[data-dui-field="difficulty"]') || 2;
    out.budgetTier = get('[data-dui-field="budgetTier"]') || 'standard';
    out.leaderId = get('[data-dui-field="leaderId"]') || null;
  } catch (e) {}
  return out;
}
function _duiSetField(el, field, value) {
  try {
    var n = el.querySelector ? el.querySelector('[data-dui-field="' + field + '"]') : null;
    if (n) n.value = value;
  } catch (e) {}
}
function dishWorkbenchBind(el, d, mod) {
  if (!el || typeof el.addEventListener !== 'function') return false;
  function rerender() {
    try {
      if (typeof renderMod === 'function' && d && mod) { renderMod(el, d, mod); return; }
    } catch (e) {}
    try { el.innerHTML = dishWorkbenchHTML(); dishWorkbenchBind(el, d, mod); } catch (e2) {}
  }
  function msg(text) {
    try {
      var m = el.querySelector ? el.querySelector('#duiMsg') : null;
      if (m) m.textContent = text || '';
    } catch (e) {}
  }
  el.addEventListener('click', function (ev) {
    var t = null;
    try { t = (ev && ev.target && typeof ev.target.closest === 'function') ? ev.target.closest('[data-dish-act]') : null; } catch (e) {}
    if (!t) return;
    var act = t.getAttribute('data-dish-act');
    var id = t.getAttribute('data-dish-id');
    var res = null;
    try {
      if (act === 'use-topic') {
        var topics = [];
        try { if (typeof dishBuildTopics === 'function') topics = dishBuildTopics() || []; } catch (e) {}
        var topic = topics[+t.getAttribute('data-topic-idx')] || null;
        if (topic) {
          _duiTopic = { label: topic.label, marks: topic.marks || [], bonus: topic.bonus || 0, cat: topic.cat, mainInv: topic.mainInv || null };
          if (topic.cat) _duiSetField(el, 'cat', topic.cat);
          if (topic.mainInv) _duiSetField(el, 'mainInv', topic.mainInv);
          _duiRefreshPreview(el);
          msg('已按「' + topic.label + '」这个方向填好，起个菜名就能立项。');
          try { var nm = el.querySelector ? el.querySelector('[data-dui-field="name"]') : null; if (nm && nm.focus) nm.focus(); } catch (e) {}
        }
        return;
      }
      if (act === 'trace') {
        _duiTraceDishId = id;
        rerender();
        msg('来路摆在上面了：货从哪来、后厨怎么备、摆上菜单卖得怎么样，一眼看清。');
        return;
      }
      if (act === 'start-research' || act === 'start-research-deep') {
        var form = _duiReadForm(el);
        var recipe = [];
        if (form.mainInv) recipe.push({ inv: form.mainInv, qty: 0.25 });
        if (form.auxInv) recipe.push({ inv: form.auxInv, qty: 0.15 });
        res = dishUIAction('start-research', {
          name: form.name, cat: form.cat, mainInv: form.mainInv, recipe: recipe,
          price: form.price, difficulty: form.difficulty, budgetTier: form.budgetTier,
          leaderId: form.leaderId, topic: _duiTopic, deep: act === 'start-research-deep',
        });
        if (res.ok) _duiTopic = null;
      } else if (act === 'start-trial') {
        var box = (typeof t.closest === 'function') ? t.closest('[data-dui-dish]') : null;
        var storeIds = [];
        try {
          var cbs = box && box.querySelectorAll ? box.querySelectorAll('[data-dui-trial-store]') : [];
          for (var i = 0; i < cbs.length; i++) if (cbs[i].checked) storeIds.push(isNaN(+cbs[i].value) ? cbs[i].value : +cbs[i].value);
        } catch (e) {}
        var days = 4, tp = 0;
        try { var ds = box && box.querySelector ? box.querySelector('[data-dui-trial-days]') : null; if (ds) days = +ds.value || 4; } catch (e) {}
        try { var tpEl = box && box.querySelector ? box.querySelector('[data-dui-trial-price]') : null; if (tpEl) tp = +tpEl.value || 0; } catch (e) {}
        res = dishUIAction('start-trial', { id: id, storeIds: storeIds, days: days, trialPrice: tp, acceptUnstable: t.getAttribute('data-accept-unstable') === '1' });
      } else if (act === 'stop-trial') {
        res = dishUIAction('stop-trial', { id: id });
      } else if (act === 'trial-decide') {
        var dec = t.getAttribute('data-decision');
        var ep = 0;
        if (dec === 'extend') {
          try { var epEl = (t.parentNode && t.parentNode.querySelector) ? t.parentNode.querySelector('[data-dui-extend-price]') : null; if (epEl) ep = +epEl.value || 0; } catch (e) {}
        }
        res = dishUIAction('trial-decide', { id: id, decision: dec, trialPrice: ep });
      } else if (act === 'rework') {
        res = dishUIAction('rework', { id: id });
      } else if (act === 'rectify') {
        res = dishUIAction('rectify', { id: id });
      } else if (act === 'set-price') {
        var row = (typeof t.closest === 'function') ? t.closest('tr') : null;
        var pv = 0;
        try { var pEl = row && row.querySelector ? row.querySelector('[data-dui-price]') : null; if (pEl) pv = +pEl.value || 0; } catch (e) {}
        res = dishUIAction('set-price', { id: id, price: pv });
      } else if (act === 'launch') {
        res = dishUIAction('launch', { id: id });
      } else if (act === 'retire') {
        res = dishUIAction('retire', { id: id });
      } else if (act === 'follow-rival') {
        res = dishUIAction('follow-rival', { hitId: t.getAttribute('data-hit-id') });
      } else if (act === 'combo-create') {
        var cids = [];
        try {
          var cbs2 = el.querySelectorAll ? el.querySelectorAll('[data-dui-combo-dish]') : [];
          for (var ci = 0; ci < cbs2.length; ci++) if (cbs2[ci].checked) cids.push(cbs2[ci].value);
        } catch (e) {}
        var cname = '', cprice = 0;
        try { var cn = el.querySelector ? el.querySelector('[data-dui-combo-name]') : null; if (cn) cname = cn.value; } catch (e) {}
        try { var cpr = el.querySelector ? el.querySelector('[data-dui-combo-new-price]') : null; if (cpr) cprice = +cpr.value || 0; } catch (e) {}
        res = dishUIAction('combo-create', { name: cname, dishIds: cids, price: cprice });
      } else if (act === 'combo-price') {
        var cbox = (typeof t.closest === 'function') ? t.closest('[data-dui-combo]') : null;
        var cpv = 0;
        try { var cpEl = cbox && cbox.querySelector ? cbox.querySelector('[data-dui-combo-price]') : null; if (cpEl) cpv = +cpEl.value || 0; } catch (e) {}
        res = dishUIAction('combo-price', { id: t.getAttribute('data-combo-id'), price: cpv });
      } else if (act === 'combo-toggle' || act === 'combo-remove') {
        res = dishUIAction(act, { id: t.getAttribute('data-combo-id') });
      } else if (act === 'band-price') {
        res = dishUIAction('band-price', { id: id, price: +t.getAttribute('data-price') || 0 });
      } else if (act === 'season-tag') {
        var stag = '';
        try {
          var srow = (typeof t.closest === 'function') ? t.closest('.kvR') : null;
          var sEl = srow && srow.querySelector ? srow.querySelector('[data-dui-season-tag]') : null;
          if (sEl) stag = sEl.value;
        } catch (e) {}
        res = dishUIAction('season-tag', { id: id, tag: stag });
      } else if (act === 'season-save') {
        res = dishUIAction('season-save', { season: t.getAttribute('data-season') });
      } else if (act === 'season-rotate') {
        res = dishUIAction('season-rotate', {});
      } else if (act === 'plan-preset') {
        res = dishUIAction('plan-preset', { preset: t.getAttribute('data-plan-preset') });
      } else if (act === 'plan-custom') {
        var catMix = {}, bandMix = {}, heroShare = 20;
        try {
          var cIn = el.querySelectorAll ? el.querySelectorAll('[data-dui-plan-cat]') : [];
          for (var pi = 0; pi < cIn.length; pi++) catMix[cIn[pi].getAttribute('data-dui-plan-cat')] = +cIn[pi].value || 0;
          var bIn = el.querySelectorAll ? el.querySelectorAll('[data-dui-plan-band]') : [];
          for (var pj = 0; pj < bIn.length; pj++) bandMix[bIn[pj].getAttribute('data-dui-plan-band')] = +bIn[pj].value || 0;
          var hIn = el.querySelector ? el.querySelector('[data-dui-plan-hero]') : null;
          if (hIn) heroShare = +hIn.value || 0;
        } catch (e) {}
        res = dishUIAction('plan-custom', { catMix: catMix, bandMix: bandMix, heroShare: heroShare });
      } else if (act === 'plan-apply') {
        res = dishUIAction('plan-apply', { idx: +t.getAttribute('data-plan-idx') || 0 });
      } else if (act === 'cost-target') {
        var rate = 0;
        try { var rEl = el.querySelector ? el.querySelector('[data-dui-cost-target]') : null; if (rEl) rate = +rEl.value || 0; } catch (e) {}
        res = dishUIAction('cost-target', { rate: rate });
      } else if (act === 'substitute-apply') {
        res = dishUIAction('substitute-apply', { id: id, fromInv: t.getAttribute('data-from-inv'), toInv: t.getAttribute('data-to-inv') });
      } else if (act === 'deep-tasting' || act === 'deep-abandon' || act === 'feedback-apply' ||
                 act === 'recipe-main-up' || act === 'recipe-main-down' ||
                 act === 'elim-start' || act === 'elim-cancel' || act === 'elim-now' ||
                 act === 'rd-recheck') {
        res = dishUIAction(act, { id: id });
      } else if (act === 'rd-price-fix') {
        res = dishUIAction(act, { id: id, price: +t.getAttribute('data-price') || 0 });
      } else if (act === 'elim-review') {
        res = dishUIAction(act, { id: id, decision: t.getAttribute('data-decision') });
      } else if (act === 'tasting-start' || act === 'tasting-decide') {
        /* 先把要发生的事说清楚再动手（同菜品页试吃入口口径）；
         * 预检不过直接把原因摆在界面上，不弹确认。 */
        var dec = t.getAttribute('data-decision');
        var pre = null, confirmText = '';
        try {
          if (act === 'tasting-start' && typeof membTastingPreview === 'function') {
            pre = membTastingPreview(id, {});
            confirmText = pre.ok && typeof membTastingConfirmText === 'function' ? membTastingConfirmText(id, {}) : '';
          } else if (act === 'tasting-decide' && typeof membNewDishDecidePreview === 'function') {
            pre = membNewDishDecidePreview(id, dec);
            confirmText = pre.ok && typeof membNewDishDecideConfirmText === 'function' ? membNewDishDecideConfirmText(id, dec) : '';
          }
        } catch (e) { pre = null; }
        if (pre && !pre.ok) {
          res = { ok: false, reason: pre.reason || '这一步现在做不了' };
        } else {
          var sure = true;
          try {
            if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure = !!window.confirm(confirmText);
            else if (typeof confirm === 'function') sure = !!confirm(confirmText);
          } catch (e) { sure = true; }
          res = sure
            ? dishUIAction(act, { id: id, decision: dec })
            : { ok: false, reason: '先不动它' };
        }
      } else {
        return;
      }
    } catch (e) { res = { ok: false, reason: '出了点问题，稍后再试' }; }
    if (!res) return;
    /* v3.10 大事门：须老板亲手拍板的，先把原话摆出来确认，
     * 确认了带 founderConfirmed 原样重办；不确认一分不动。 */
    if (!res.ok && res.needFounderConfirm && res.retry) {
      var sure2 = false;
      try {
        if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') sure2 = !!window.confirm(res.reason);
        else if (typeof confirm === 'function') sure2 = !!confirm(res.reason);
      } catch (e) { sure2 = false; }
      if (sure2) {
        var retryParams = {};
        Object.keys(res.retry.params || {}).forEach(function (k) { retryParams[k] = res.retry.params[k]; });
        retryParams.founderConfirmed = true;
        res = dishUIAction(res.retry.action, retryParams);
      } else {
        res = { ok: false, reason: '先不动它，没确认之前一分钱没花。' };
      }
    }
    if (res.ok) { rerender(); if (res.note) msg(res.note); }
    else if (res.reason) msg(res.reason);
  });
  /* 表单联动：改主料 / 售价 / 预算档 / 组长时刷新预估文案 */
  el.addEventListener('change', function () { _duiRefreshPreview(el); });
  return true;
}
/* hq.js 工作台模块入口（与 bankFinanceHome / creditCenterHome 同款签名） */
function dishWorkbenchHome(el, d, mod) {
  if (!el) return false;
  try { el.innerHTML = dishWorkbenchHTML(); } catch (e) { return false; }
  dishWorkbenchBind(el, d, mod);
  return true;
}

/* ================= 导航：从门店菜单卡直达运营中心菜品研发 =================
 * v2.14：经 openWorkbenchMod('ops','dishes') 直达（v2.13 深链）；旧路径
 * openSheet + curDept=ops + renderSection('hq','总部总览') 会被 secHQ:130 清零，
 * v2.15：回落改直调 deptWorkbench(…, 0, 'dishes')，不再经 renderSection，
 * 只在 openWorkbenchMod 不存在或调用抛错时作回落。全部 typeof 守卫。 */
function dishUIGoWorkbench() {
  try {
    if (typeof openWorkbenchMod === 'function') { try { return openWorkbenchMod('ops', 'dishes'); } catch (e) {} }
    if (typeof openSheet === 'function') openSheet('hq', '总部管理');
    if (typeof deptById === 'function') { try { curDept = deptById('ops'); } catch (e) {} }
    if (typeof deptById === 'function' && typeof deptWorkbench === 'function' && typeof $ === 'function') { try { var _dB = deptById('ops'); if (_dB) { curDept = _dB; deptWorkbench($('#sheetBody'), _dB, 0, 'dishes'); } } catch (e) {} }
    return true;
  } catch (e) { return false; }
}

/* ================= 全局命名空间 ================= */
var DISHUI = {
  action: dishUIAction,
  workbenchHTML: dishWorkbenchHTML,
  workbenchHome: dishWorkbenchHome,
  workbenchBind: dishWorkbenchBind,
  goWorkbench: dishUIGoWorkbench,
  previewText: _duiPreviewText,
  researchFormHTML: _duiResearchFormHTML,
  topicsHTML: _duiTopicsHTML,
  rivalHitsHTML: _duiRivalHitsHTML,
  pipelineHTML: _duiPipelineHTML,
  tastingBlockHTML: _duiTastingBlockHTML,
  libraryHTML: _duiLibraryHTML,
  traceView: dishTraceView,
  traceHTML: dishTraceHTML,
};
DISHUI_READY = true; // 本文件全部执行完（常量与函数都已赋值），守卫从此放行

/* ================= 拼入点（集成组照此执行，不改本文件） =================
 * DISHUI_SPLICE = {
 *   build: 'build-twin.mjs 模块清单里，在 dish/dishes.js 那条之后加一条：
 *     { file: "sandbox/dish/dish-ui.js",
 *       start: "/* ================= 菜品研发 · 操作入口（sandbox/dish/dish-ui.js 拼入，务必与源文件同步改） ================= *\/",
 *       end: "/* ================= SIM V2 阶段 2 · 顾客 Agent（sandbox/customer/cust2.js 拼入，务必与源文件同步改） ================= *\/" }，
 *     注意 AGENTS.md 教训：前一区块（dishes.js）的 end 标记就是后一区块的 start
 *     标记——加新区块时必须把 dishes.js 那条的 end 改成 dish-ui.js 的 start，
 *     否则 build 会把新标记当旧块内容抹掉。dishes.js 区块的 start 保持不变。',
 *   hq: 'twin.html 里运营中心工作台 mod.sp === "dishes" 的分支（现约 3177 行）：
 *     if (typeof dishWorkbenchHome === "function") { dishWorkbenchHome(el, d, mod); return; }
 *     if (typeof dishPanelHTML === "function") { el.innerHTML = dishPanelHTML(); return; }
 *     （后一行保留作回退：dish-ui.js 未拼入时仍显示旧版只读面板。）',
 *   storeCard: '不用改 twin.html：门店详情「本店菜单」卡已在 sandbox 侧调
 *     dishStoreMenuHTML(s)（twin.html 约 2190 行），dishes.js v2.2 已在该函数
 *     末尾加了「去研发新菜」按钮（onclick 调 dishUIGoWorkbench，typeof 守卫）；
 *     同步 sandbox/dish/dishes.js 到 twin 仓库镜像后按钮自动出现。',
 *   nav: '主界面左栏「总部管理」→ 总部总览 → 运营管理中心工作台 → 菜品研发模块
 *     是既有路径，不用新加导航项；门店菜单卡的按钮是第二条直达路。',
 * };
 */
