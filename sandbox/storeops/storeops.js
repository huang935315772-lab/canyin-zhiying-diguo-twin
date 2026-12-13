/* ================= 门店装修升级 + 换店长 · v2.20（sandbox/storeops/storeops.js） =================
 * 老板在单店详情里能真办的两件事：
 *   · 装修升级：按面积报价、真扣现金、关门施工 10/14 天，到复业日自动完工，
 *     店面变大、座位变多、健康与评分往上走，熟客口碑跟着好一点；
 *   · 换店长：从运营管理中心与各部门的在职骨干里挑人接店，真扣交接费，
 *     新旧店长交接 7 天（照常营业，头几天难免生疏），交接完店里稳下来。
 * 状态挂门店对象本身（store.reno / store.mgrHistory / store.mgrHandover，
 * 随门店表进档）；办理台账在 GAME.state.storeops（懒种子 {seq, log, _day}），
 * 旧档没有这些字段也能读，storeOpsRestore 补字段、对齐日推进基线，不洗状态。
 * 钱只走 GAME.mut.money.spend；预检不过一分钱不动、店里什么都不改，
 * 连点也不会重复扣。日推进订阅 GAME 'time'，storeOpsDayTick 幂等：
 * 完工/交接完成都靠状态翻转只办一次，跳天、读档后补跑都不会重复结算。
 * 客流口径 storeOpsTrafficFactor 供经营结算乘入：装修中 0、交接期 0.96、
 * 完工后 30 天 1.06、其余 1。
 * 界面文案只写店里世界的事（谁接店、关门几天、花多少钱），不写实现口径。
 * 就绪旗 STOREOPS_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 STOREOPS_PARAMS 参数区，定案数值集中于此。
 */
var STOREOPS_READY = false;

/* ================= 参数区（v2.20 定案，函数内不散写） ================= */
var STOREOPS_PARAMS = {
  /* 装修报价：基础 ¥58,000 + 超出 160㎡ 部分每平 ¥180，向上取整到 ¥1,000，
   * 钳制 ¥68,000–¥128,000。例：180㎡→¥68,000（下限）、260㎡→¥76,000、
   * 360㎡→¥94,000、超大店封顶 ¥128,000。 */
  renoBaseCost: 58000, renoFreeArea: 160, renoPerSqm: 180,
  renoCostMin: 68000, renoCostMax: 128000, renoCostRound: 1000,
  renoDays: 10, renoDaysLarge: 14, renoLargeArea: 260, // 面积 >260㎡ 施工 14 天，其余 10 天
  renoCooldownDays: 90,                                // 距上次完工满 90 天才能再装
  renoAreaGain: 12, renoAreaCap: 360,                  // 完工面积 +12㎡（上限 360）
  renoSeatsGain: 8, renoSeatsCap: 120,                 // 完工座位 +8（上限 120）
  renoHealthGain: 14, renoHealthFloor: 88,             // 完工健康 +14 且不低于 88（上限 100）
  renoRatingGain: 0.2,                                // 完工评分 +0.2（上限 5）
  renoBoostDays: 30, renoBoostFactor: 1.06,            // 完工后 30 天客流 ×1.06
  /* 换店长：交接费 ¥6,000 真扣现金；交接 7 天照常营业，头几天健康 −3
   * （下限 40）、评分 −0.1（下限 2.5）、客流 ×0.96；交接完健康 +5
   * （上限 100）、评分 +0.1（上限 5）。新店长到任负荷至少 90（上限 115）。 */
  mgrChangeFee: 6000, handoverDays: 7,
  handoverHealthDelta: -3, handoverHealthFloor: 40,
  handoverRatingDelta: -0.1, handoverRatingFloor: 2.5,
  handoverRecoverHealth: 5, handoverRecoverRating: 0.1,
  handoverTrafficFactor: 0.96,
  mgrWorkloadMin: 90, mgrWorkloadCap: 115,
  /* 候选人：运营管理中心（dept='ops'）的区域经理/运营督导/店长教练/
   * 门店运营专员优先入围；其他部门能力与绩效都 ≥70 的骨干也可接店。
   * 排序 = 岗位权重 + 能力 + 绩效。 */
  candAbilityMin: 70, candPerfMin: 70,
  candPosWeight: { '区域经理': 30, '运营督导': 24, '店长教练': 22, '门店运营专员': 14 },
  candOpsOtherWeight: 8,
  logCap: 120, mgrHistoryCap: 20,
  /* ===== v2.38 门店自主经营与自由装修（设计店面）=====
   * 老板自己定：定位/风格/平面配比/家具/厨房设备/动线，报价按面积与档位
   * 真扣现金，停业或半停业施工，完工后座位、来客、每桌花费与客群构成
   * 跟着新样子走。没设计过的店一切照旧（来客与客单系数恒 1、客群不挪）。
   * 与装修升级互斥施工、共用 90 天冷却（renoCooldownDays）：店面刚动过工，
   * 熟客先看够新样子。完工同样进 30 天新店面招客（renoBoostFactor）。 */
  designBaseCost: 42000, designPerSqm: 160,
  designCostMin: 38000, designCostMax: 260000, designCostRound: 1000,
  designDaysBase: 8, designDaysLarge: 11,        // 面积 >260㎡ 11 天，其余 8 天（再加风格工期）
  designHalfDaysMul: 1.5,                        // 半停业施工工期 ×1.5（向上取整）
  designHalfTraffic: 0.55,                       // 半停业期间来客打五五折
  designHealthGain: 10, designHealthFloor: 85,   // 完工健康 +10 且不低于 85（上限 100）
  designSeatsMin: 20, designSeatsMax: 160,
  designTrafficMin: 0.85, designTrafficMax: 1.25,
  designTicketMin: 0.85, designTicketMax: 1.45,
  /* 平面配比基准（堂食/厨房/包间/外卖档口 %）：照基准摆，来客与客单不动；
   * 偏离基准才有得有失。各项可选范围见 designLayoutRange。 */
  designLayoutBase: { dine: 55, kitchen: 25, room: 10, take: 10 },
  designLayoutRange: { dine: [30, 70], kitchen: [15, 40], room: [0, 30], take: [0, 25] },
  designLayoutCostPerPt: 260,                    // 配比每偏离基准 1 个百分点，隔墙水电约 ¥260
  /* 定位：traffic=来客、ticket=每桌花费、mix=客群构成挪动（百分点，
   * office 上班族/student 学生/family 家庭/tourist 游客）。 */
  designPositions: {
    fast:    { name: '快餐快取', desc: '出餐快、翻台快，上班族和学生顺路就来', traffic: 1.08, ticket: 0.90, mix: { office: 6, student: 4, family: -4, tourist: -2 } },
    casual:  { name: '正餐家常', desc: '一家人坐下来好好吃顿饭', traffic: 1.00, ticket: 1.00, mix: { office: 2, student: -2, family: 4, tourist: 0 } },
    premium: { name: '高端精致', desc: '讲究摆盘和服务，请客谈事有面子', traffic: 0.94, ticket: 1.35, mix: { office: 5, student: -6, family: -2, tourist: 3 } },
    trendy:  { name: '网红打卡', desc: '好看好拍，年轻人排队也要来', traffic: 1.10, ticket: 1.12, mix: { office: -4, student: 7, family: -5, tourist: 6 } },
    family:  { name: '亲子家庭', desc: '儿童座椅和游乐角，带娃吃饭不费劲', traffic: 1.04, ticket: 1.05, mix: { office: -4, student: -3, family: 10, tourist: -1 } },
  },
  /* 装修风格档：costMul 乘基础报价，days 额外工期，rating 完工评分增减。 */
  designStyles: {
    simple: { name: '简约清爽', costMul: 0.80, days: 0, traffic: 1.00, ticket: 1.00, rating: 0 },
    warm:   { name: '温馨木质', costMul: 1.00, days: 1, traffic: 1.02, ticket: 1.00, rating: 0.1 },
    brand:  { name: '品牌主题', costMul: 1.25, days: 2, traffic: 1.04, ticket: 1.02, rating: 0.1 },
    luxury: { name: '轻奢精装', costMul: 1.60, days: 4, traffic: 1.05, ticket: 1.05, rating: 0.2 },
  },
  /* 家具摆放：density 座位疏密（乘堂食配比折算的座位），cost 平价加项。 */
  designFurniture: {
    sparse:   { name: '宽松舒适', desc: '桌距拉开，坐得舒坦', density: 0.85, cost: 6000, traffic: 0.98, ticket: 1.04, rating: 0.1 },
    standard: { name: '标准桌椅', desc: '照寻常店面摆', density: 1.00, cost: 0, traffic: 1.00, ticket: 1.00, rating: 0 },
    dense:    { name: '紧凑多座', desc: '小桌拼满，高峰多坐几桌', density: 1.18, cost: 4000, traffic: 1.03, ticket: 0.97, rating: -0.1 },
    booth:    { name: '卡座分区', desc: '一格一格坐，聊天不吵', density: 0.95, cost: 12000, traffic: 1.02, ticket: 1.06, rating: 0.1 },
    bar:      { name: '吧台长桌', desc: '一人食不占桌，上班族最爱', density: 1.05, cost: 9000, traffic: 1.03, ticket: 0.99, rating: 0 },
  },
  /* 厨房设备档位：cost 平价加项，出餐快慢进到来客里。 */
  designKitchenGear: {
    basic:    { name: '基础灶台', cost: 0, traffic: 1.00, ticket: 1.00 },
    standard: { name: '商用标准', cost: 18000, traffic: 1.01, ticket: 1.00 },
    pro:      { name: '专业明档', cost: 42000, traffic: 1.03, ticket: 1.02 },
    smart:    { name: '智能厨房', cost: 78000, traffic: 1.04, ticket: 1.02 },
  },
  /* 员工动线：传菜、收银、打包各走各的道，高峰不打架。 */
  designFlows: {
    current:   { name: '照旧动线', cost: 0, traffic: 1.00 },
    optimized: { name: '优化动线', desc: '传菜口与收银台分开', cost: 8000, traffic: 1.03 },
    dual:      { name: '双通道动线', desc: '堂食与外卖各一条道', cost: 20000, traffic: 1.05 },
  },
  designDefault: { position: 'casual', style: 'warm', furniture: 'standard', kitchenGear: 'basic', flow: 'current', mode: 'full',
    layout: { dine: 55, kitchen: 25, room: 10, take: 10 } },
};

/* ================= 工具 ================= */
function _soClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _soNum(v, dft) { return (typeof v === 'number' && isFinite(v)) ? v : dft; }
function _soR2(v) { return Math.round(v * 100) / 100; }
function storeOpsDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _soMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function _soDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '第 ' + day + ' 天';
}
function _soEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _soCash() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash() || 0; } catch (e) {}
  try { return (GAME.state.money && GAME.state.money.cash) || 0; } catch (e) {}
  return 0;
}
function _soStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { return (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  return [];
}
function _soStoreById(id) {
  if (id == null) return null;
  var list = _soStoreList();
  for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(id)) return list[i];
  return null;
}
function _soResolveStore(storeOrId) {
  if (storeOrId && typeof storeOrId === 'object') return storeOrId;
  return _soStoreById(storeOrId);
}
function _soStatus(store) { return (store && store.status) || '营业中'; }
function _soRenoing(store) {
  return !!(store && ((store.reno && store.reno.status === '施工中') || store.status === '装修中'));
}
function _soFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('运营管理中心', '门店', text, '经营'); } catch (e) {}
}
function _soEmit(type, store) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('storeops', { type: type, storeId: store && store.id }); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('stores', { type: type, storeId: store && store.id }); } catch (e) {}
}

/* ================= 状态：台账懒种子 + 旧档补字段 ================= */
function _soPeekState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? (GAME.state.storeops || null) : null; } catch (e) { return null; }
}
function storeOpsState() {
  var st = _soPeekState();
  if (!st) {
    st = { seq: 0, log: [], _day: storeOpsDay() };
    try { GAME.state.storeops = st; } catch (e) {}
  }
  if (typeof st.seq !== 'number') st.seq = 0;
  if (!Array.isArray(st.log)) st.log = [];
  if (typeof st._day !== 'number') st._day = storeOpsDay();
  return st;
}
function _soLog(kind, store, note) {
  var st = storeOpsState();
  st.seq++;
  st.log.push({ id: st.seq, day: storeOpsDay(), kind: kind, storeId: store ? store.id : null, note: note });
  while (st.log.length > STOREOPS_PARAMS.logCap) st.log.shift();
}
/* 读档恢复后调用：补齐台账与每家店的装修/店长字段，日推进基线对齐今天。
 * 只补缺、不洗已有状态：施工中的店仍是施工中，交接中的仍在交接，
 * 到期结算由 storeOpsDayTick 按日期补办（状态翻转保证只办一次）。 */
function storeOpsRestore() {
  var st = storeOpsState();
  st._day = storeOpsDay();
  var list = _soStoreList();
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s) continue;
    if (s.reno === undefined) s.reno = null;
    if (!Array.isArray(s.mgrHistory)) s.mgrHistory = [];
    if (s.mgrHandover === undefined) s.mgrHandover = null;
    if (s.design === undefined) s.design = null;              // v2.38：没设计过就是 null，照旧经营
    if (s.designProject === undefined) s.designProject = null;
    if (s.design) s.design = _soDesignClean(s.design);        // 坏字段自愈，不洗已完工的样子
    if (s.designProject && s.designProject.mode === 'full') s.status = '装修中'; // 停业施工牌子跟着挂
    if (s.reno && s.reno.status === '施工中') s.status = '装修中'; // 施工是实情，牌子跟着挂
    if (s.design) _soDesignRefreshMix(s);                     // 客群构成按新定位重算（旧档种子可能是旧样子）
  }
  return st;
}

/* ================= 装修升级 ================= */
function _soRenoCost(area) {
  var P = STOREOPS_PARAMS;
  var raw = P.renoBaseCost + Math.max(0, _soNum(area, 0) - P.renoFreeArea) * P.renoPerSqm;
  var rounded = Math.ceil(raw / P.renoCostRound) * P.renoCostRound;
  return _soClamp(rounded, P.renoCostMin, P.renoCostMax);
}
function _soRenoDays(area) {
  return _soNum(area, 0) > STOREOPS_PARAMS.renoLargeArea ? STOREOPS_PARAMS.renoDaysLarge : STOREOPS_PARAMS.renoDays;
}
/* 装修预检（纯读，不动钱不动店）：报价/工期/复业日/完工后样子一次算清，
 * 界面按钮、确认框与真办理共用同一份 plan。办不了时 ok=false 并说清原因。 */
function storeRenoPlan(storeOrId) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  var day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day };
  var area = _soNum(store.area, 0), seats = _soNum(store.seats, 0);
  var health = _soNum(store.health, 0), rating = _soNum(store.rating, 0);
  var cost = _soRenoCost(area), days = _soRenoDays(area);
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    area: area, cost: cost, days: days,
    startDay: day, endDay: day + days - 1, reopenDay: day + days,
    areaBefore: area, areaAfter: Math.min(P.renoAreaCap, area + P.renoAreaGain),
    seatsBefore: seats, seatsAfter: Math.min(P.renoSeatsCap, seats + P.renoSeatsGain),
    healthBefore: health, healthAfter: Math.min(100, Math.max(health + P.renoHealthGain, P.renoHealthFloor)),
    ratingBefore: rating, ratingAfter: Math.min(5, _soR2(rating + P.renoRatingGain)),
    level: (_soNum(store.level, 0) || 0) + 1,
    cash: _soCash(), cashAfter: _soCash() - cost,
    lastDoneDay: (store.reno && typeof store.reno.lastDoneDay === 'number') ? store.reno.lastDoneDay : null,
    cooldownLeft: 0,
  };
  if (_soRenoing(store)) {
    var left = (store.reno && typeof store.reno.reopenDay === 'number') ? Math.max(0, store.reno.reopenDay - day) : 0;
    plan.ok = false; plan.remainDays = left;
    plan.reason = '这家店正在装修，还剩 ' + left + ' 天' +
      (store.reno && store.reno.reopenDay ? '，' + _soDate(store.reno.reopenDay) + '重新开业' : '') + '，先等工地收尾。';
    return plan;
  }
  if (store.designProject) { // v2.38：设计店面施工中（半停业也算），不叠第二摊工
    var dleft = (typeof store.designProject.reopenDay === 'number') ? Math.max(0, store.designProject.reopenDay - day) : 0;
    plan.ok = false; plan.remainDays = dleft;
    plan.reason = '这家店正按新样子施工，还剩 ' + dleft + ' 天，' +
      _soDate(store.designProject.reopenDay) + '完工，先等这一摊收尾再谈装修升级。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再谈装修升级。';
    return plan;
  }
  if (plan.lastDoneDay != null && day - plan.lastDoneDay < P.renoCooldownDays) {
    plan.cooldownLeft = P.renoCooldownDays - (day - plan.lastDoneDay);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(plan.lastDoneDay) + '刚装修完重新开业，熟客还没看够新样子，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.renoCooldownDays + ' 天）再装下一轮。';
    return plan;
  }
  if (plan.cash < cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，这次装修要 ' + _soMoney(cost) +
      '，还差 ' + _soMoney(cost - plan.cash) + '，等现金宽裕些再动工。';
    return plan;
  }
  return plan;
}
/* 开工：预检通过才真扣现金、挂施工牌。重复点击在预检就被拦下，不会重复扣。 */
function storeRenoStart(storeOrId) {
  var plan = storeRenoPlan(storeOrId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _soResolveStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '装修升级');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，这次装修要 ' + _soMoney(plan.cost) + '，没能动工。', plan: plan };
  }
  store.reno = {
    status: '施工中', startDay: plan.startDay, endDay: plan.endDay, reopenDay: plan.reopenDay,
    cost: plan.cost, areaBefore: plan.areaBefore, seatsBefore: plan.seatsBefore,
    healthBefore: plan.healthBefore, ratingBefore: plan.ratingBefore, level: plan.level,
    lastDoneDay: plan.lastDoneDay,
  };
  store.status = '装修中';
  var note = (store.name || '门店') + '关门装修升级，花了 ' + _soMoney(plan.cost) + '，施工 ' + plan.days +
    ' 天，' + _soDate(plan.reopenDay) + '重新开业。';
  _soLog('renoStart', store, note);
  _soFeed(note);
  _soEmit('renoStart', store);
  return { ok: true, plan: plan, reno: store.reno, note: note };
}
/* 施工中不许把牌子翻回营业：集成组在恢复营业按钮处先问这一句。 */
function storeOpsCanToggle(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store) return false;
  return !_soRenoing(store) && !store.designProject;
}

/* ================= v2.38 设计店面：定位/风格/配比/家具/设备/动线 =================
 * 状态挂门店对象（store.design 已完工的样子 / store.designProject 施工中
 * 的一摊工，随门店表进档）；旧档没有这两个字段就是没设计过，照旧经营。
 * 效果出口三处，全部现算不另记账：来客 storeDesignTrafficFactor（乘进
 * storeOpsTrafficFactor 与顾客需求基数）、每桌花费 storeDesignTicketFactor
 * （sim 结账处乘）、客群构成 storeDesignMixAdj（customers 构成里加百分点）。
 * 完工口碑走现成 custAddImpulse：'reno' 行 + 定位最招的那几层客人。 */
function _soDesignPick(table, key, dft) {
  return (key && table[key]) ? key : dft;
}
/* 把一份设计选择洗干净：不认识的档位回落默认，配比钳到可选范围并归一到
 * 100（差额补进堂食）。纯函数，不动店。 */
function _soDesignClean(sel) {
  var P = STOREOPS_PARAMS, D = P.designDefault;
  sel = (sel && typeof sel === 'object') ? sel : {};
  var layIn = (sel.layout && typeof sel.layout === 'object') ? sel.layout : {};
  var layout = {};
  var keys = ['dine', 'kitchen', 'room', 'take'];
  for (var i = 0; i < keys.length; i++) {
    var k = keys[i], r = P.designLayoutRange[k];
    var v = (typeof layIn[k] === 'number' && isFinite(layIn[k])) ? Math.round(layIn[k]) : D.layout[k];
    layout[k] = _soClamp(v, r[0], r[1]);
  }
  var sum = layout.dine + layout.kitchen + layout.room + layout.take;
  layout.dine = _soClamp(layout.dine + (100 - sum), P.designLayoutRange.dine[0], P.designLayoutRange.dine[1]);
  sum = layout.dine + layout.kitchen + layout.room + layout.take;
  if (sum !== 100) layout.kitchen = _soClamp(layout.kitchen + (100 - sum), P.designLayoutRange.kitchen[0], P.designLayoutRange.kitchen[1]);
  var out = {
    position: _soDesignPick(P.designPositions, sel.position, D.position),
    style: _soDesignPick(P.designStyles, sel.style, D.style),
    furniture: _soDesignPick(P.designFurniture, sel.furniture, D.furniture),
    kitchenGear: _soDesignPick(P.designKitchenGear, sel.kitchenGear, D.kitchenGear),
    flow: _soDesignPick(P.designFlows, sel.flow, D.flow),
    layout: layout,
  };
  if (typeof sel.doneDay === 'number') out.doneDay = sel.doneDay;
  if (typeof sel.cost === 'number') out.cost = sel.cost;
  return out;
}
function _soDesignLayoutSum(sel) {
  var l = (sel && sel.layout) || {};
  return ['dine', 'kitchen', 'room', 'take'].reduce(function (n, k) {
    return n + ((typeof l[k] === 'number' && isFinite(l[k])) ? l[k] : 0);
  }, 0);
}
/* 一份设计的来客/客单/座位/客群账（纯算）：配比偏离基准有得有失——
 * 厨房大出餐快、包间多每桌花费高但堂食座位少、外卖档口大顺路客多。 */
function _soDesignEffects(store, design) {
  var P = STOREOPS_PARAMS;
  var pos = P.designPositions[design.position], sty = P.designStyles[design.style];
  var fur = P.designFurniture[design.furniture], gear = P.designKitchenGear[design.kitchenGear];
  var flow = P.designFlows[design.flow], lay = design.layout, base = P.designLayoutBase;
  var layTraffic = 1
    + _soClamp((lay.kitchen - base.kitchen) * 0.002, -0.03, 0.03)
    + _soClamp((lay.take - base.take) * 0.003, -0.03, 0.045)
    - Math.max(0, lay.room - base.room) * 0.001;
  var layTicket = 1 + Math.max(0, lay.room - base.room) * 0.006
    - Math.max(0, lay.take - base.take) * 0.001;
  var traffic = _soClamp(pos.traffic * sty.traffic * fur.traffic * gear.traffic * flow.traffic * layTraffic,
    P.designTrafficMin, P.designTrafficMax);
  var ticket = _soClamp(pos.ticket * sty.ticket * fur.ticket * gear.ticket * layTicket,
    P.designTicketMin, P.designTicketMax);
  var seatsBefore = _soNum(store && store.seats, 0);
  var seatsAfter = _soClamp(Math.round(seatsBefore * (lay.dine / base.dine) * fur.density),
    P.designSeatsMin, P.designSeatsMax);
  return {
    traffic: Math.round(traffic * 10000) / 10000,
    ticket: Math.round(ticket * 10000) / 10000,
    seatsBefore: seatsBefore, seatsAfter: seatsAfter,
    mix: { office: pos.mix.office || 0, student: pos.mix.student || 0, family: pos.mix.family || 0, tourist: pos.mix.tourist || 0 },
  };
}
/* 已完工设计的来客系数：没设计过恒 1（开局数字与旧版一致）。施工中的
 * 停业/半停业不在这里算，由 storeOpsTrafficFactor 与需求基数统一处理。 */
function storeDesignTrafficFactor(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store || !store.design) return 1;
  return _soDesignEffects(store, _soDesignClean(store.design)).traffic;
}
function storeDesignTicketFactor(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store || !store.design) return 1;
  return _soDesignEffects(store, _soDesignClean(store.design)).ticket;
}
/* 定位挪动的客群构成（百分点）：没设计过返回 null，构成照旧。 */
function storeDesignMixAdj(storeOrId) {
  var store = _soResolveStore(storeOrId);
  if (!store || !store.design) return null;
  var pos = STOREOPS_PARAMS.designPositions[_soDesignClean(store.design).position];
  return pos ? pos.mix : null;
}
/* 客群构成种子按新定位重算：构成表里存的是种子值，定位一变就得跟着变，
 * 否则客人构成还停在旧样子。customers 未加载时跳过（构成现算时会带上）。 */
function _soDesignRefreshMix(store) {
  try {
    if (typeof custMixOf !== 'function') return;
    var cs = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.customers : null;
    if (cs && cs.mix && store && store.id != null && cs.mix[store.id]) cs.mix[store.id] = custMixOf(store);
  } catch (e) {}
}
function _soDesignCostDays(store, design, mode) {
  var P = STOREOPS_PARAMS;
  var area = _soNum(store && store.area, 0);
  var lay = design.layout, base = P.designLayoutBase;
  var dev = Math.abs(lay.dine - base.dine) + Math.abs(lay.kitchen - base.kitchen) +
    Math.abs(lay.room - base.room) + Math.abs(lay.take - base.take);
  var raw = (P.designBaseCost + area * P.designPerSqm) * P.designStyles[design.style].costMul
    + P.designFurniture[design.furniture].cost + P.designKitchenGear[design.kitchenGear].cost
    + P.designFlows[design.flow].cost + dev * P.designLayoutCostPerPt;
  var cost = _soClamp(Math.ceil(raw / P.designCostRound) * P.designCostRound, P.designCostMin, P.designCostMax);
  var days = (area > P.renoLargeArea ? P.designDaysLarge : P.designDaysBase) + P.designStyles[design.style].days;
  if (mode === 'half') days = Math.ceil(days * P.designHalfDaysMul);
  return { cost: cost, days: days, layoutDev: dev };
}
/* 设计预检（纯读）：选择、报价、工期、完工后座位/来客/每桌花费/客群
 * 一次算清，界面与真办理共用。配比四项必须凑满 100%，不凑满说清差多少。 */
function storeDesignPlan(storeOrId, sel) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  var day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day };
  var mode = (sel && sel.mode === 'half') ? 'half' : 'full';
  var design = _soDesignClean(sel);
  var fx = _soDesignEffects(store, design);
  var cd = _soDesignCostDays(store, design, mode);
  var health = _soNum(store.health, 0), rating = _soNum(store.rating, 0);
  var ratingDelta = P.designStyles[design.style].rating + P.designFurniture[design.furniture].rating;
  var lastDoneDay = null;
  if (store.reno && typeof store.reno.lastDoneDay === 'number') lastDoneDay = store.reno.lastDoneDay;
  if (store.design && typeof store.design.doneDay === 'number') {
    lastDoneDay = (lastDoneDay == null) ? store.design.doneDay : Math.max(lastDoneDay, store.design.doneDay);
  }
  var plan = {
    ok: true, reason: '', storeId: store.id, storeName: store.name || '', day: day,
    design: design, mode: mode, cost: cd.cost, days: cd.days,
    startDay: day, endDay: day + cd.days - 1, reopenDay: day + cd.days,
    seatsBefore: fx.seatsBefore, seatsAfter: fx.seatsAfter,
    traffic: fx.traffic, ticket: fx.ticket, mix: fx.mix,
    /* v2.39 一套摆法：家具摆放定下后一桌坐多久，与客人那一趟同一张表 */
    mealMin: (typeof custJourneyFurnitureMealMin === 'function') ? custJourneyFurnitureMealMin(design.furniture) : null,
    healthBefore: health, healthAfter: Math.min(100, Math.max(health + P.designHealthGain, P.designHealthFloor)),
    ratingBefore: rating, ratingAfter: _soClamp(_soR2(rating + ratingDelta), 0, 5),
    cash: _soCash(), cashAfter: _soCash() - cd.cost,
    lastDoneDay: lastDoneDay, cooldownLeft: 0,
    current: store.design ? _soDesignClean(store.design) : null,
  };
  if (sel && sel.layout && _soDesignLayoutSum(sel) !== 100) {
    plan.ok = false;
    plan.reason = '堂食、厨房、包间、外卖档口四处加起来要正好占满整个店面（100%），现在是 ' +
      _soDesignLayoutSum(sel) + '%，调整一下再开工。';
    return plan;
  }
  if (store.designProject) {
    var left = Math.max(0, store.designProject.reopenDay - day);
    plan.ok = false; plan.remainDays = left;
    plan.reason = '这家店正按新样子施工，还剩 ' + left + ' 天，' + _soDate(store.designProject.reopenDay) +
      '完工，先等这一摊收尾。';
    return plan;
  }
  if (_soRenoing(store)) {
    plan.ok = false;
    plan.reason = '这家店正在装修升级，先等工地收尾、重新开业，再设计新样子。';
    return plan;
  }
  if (_soStatus(store) !== '营业中') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店恢复营业、稳下来，再设计新样子。';
    return plan;
  }
  if (lastDoneDay != null && day - lastDoneDay < P.renoCooldownDays) {
    plan.cooldownLeft = P.renoCooldownDays - (day - lastDoneDay);
    plan.ok = false;
    plan.reason = '这家店' + _soDate(lastDoneDay) + '刚动完工重新开业，熟客还没看够新样子，再过 ' +
      plan.cooldownLeft + ' 天（满 ' + P.renoCooldownDays + ' 天）再改下一轮。';
    return plan;
  }
  if (plan.cash < cd.cost) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，这次设计施工要 ' + _soMoney(cd.cost) +
      '，还差 ' + _soMoney(cd.cost - plan.cash) + '，等现金宽裕些再动工。';
    return plan;
  }
  return plan;
}
/* 开工：预检通过才真扣现金、挂施工。停业施工关门（客人进不来），
 * 半停业施工照常开门、来客打五五折、工期拉长。重复点预检就拦下。 */
function storeDesignStart(storeOrId, sel) {
  var plan = storeDesignPlan(storeOrId, sel);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _soResolveStore(storeOrId);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(plan.cost, (store.name || '门店') + '设计施工');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，这次设计施工要 ' + _soMoney(plan.cost) + '，没能动工。', plan: plan };
  }
  store.designProject = {
    design: plan.design, mode: plan.mode, status: '施工中',
    startDay: plan.startDay, endDay: plan.endDay, reopenDay: plan.reopenDay,
    cost: plan.cost, seatsBefore: plan.seatsBefore,
  };
  if (plan.mode === 'full') store.status = '装修中';
  var posName = STOREOPS_PARAMS.designPositions[plan.design.position].name;
  var note = (store.name || '门店') + '按「' + posName + '」的新样子动工了，花了 ' + _soMoney(plan.cost) +
    '，施工 ' + plan.days + ' 天，' + _soDate(plan.reopenDay) + '完工' +
    (plan.mode === 'half' ? '；施工期间照常开门，只是半边店面围着，来客少一截。' : '；施工期间关门停业，没有进账。');
  _soLog('designStart', store, note);
  _soFeed(note);
  _soEmit('designStart', store);
  return { ok: true, plan: plan, project: store.designProject, note: note };
}
function _soCompleteDesign(store, day) {
  var P = STOREOPS_PARAMS;
  var proj = store.designProject;
  var design = _soDesignClean(proj.design);
  var fx = _soDesignEffects(store, design);
  design.doneDay = proj.reopenDay;   // 复业日就是完工日，补跑不改日子
  design.cost = proj.cost;
  store.design = design;
  store.designProject = null;
  store.seats = fx.seatsAfter;
  store.health = Math.min(100, Math.max(_soNum(store.health, 0) + P.designHealthGain, P.designHealthFloor));
  var ratingDelta = P.designStyles[design.style].rating + P.designFurniture[design.furniture].rating;
  store.rating = _soClamp(_soR2(_soNum(store.rating, 0) + ratingDelta), 0, 5);
  store.cert = '齐全';
  store.status = '营业中';
  /* 与装修升级共用冷却与新店面招客：完工日子记进 reno 台账（保留旧字段）。 */
  if (!store.reno || typeof store.reno !== 'object') store.reno = {};
  store.reno.status = '已完工';
  store.reno.doneDay = proj.reopenDay;
  store.reno.lastDoneDay = proj.reopenDay;
  store.reno.cost = proj.cost;
  store.reno.kind = 'design';
  _soDesignRefreshMix(store);
  var posName = P.designPositions[design.position].name;
  var note = '按新样子完工重新开业了：「' + posName + '」，' + store.seats + ' 个座位，客人进门就看得出不一样。';
  _soLog('designDone', store, (store.name || '门店') + note);
  _soFeed((store.name || '门店') + note);
  /* 熟客口碑走现成影响表：新店面一行 + 定位最招的那几层客人多一份好感、
   * 不对路的那几层少一份（百分点折算，钳在 ±3）。 */
  try {
    var impulse = (typeof custAddImpulse === 'function') ? custAddImpulse
      : (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
         typeof GAME.mut.customers.addImpulse === 'function') ? GAME.mut.customers.addImpulse : null;
    if (impulse) {
      impulse(store.id, null, null, null, 'reno');
      var segs = ['office', 'student', 'family', 'tourist'];
      for (var i = 0; i < segs.length; i++) {
        var d = _soClamp((fx.mix[segs[i]] || 0) * 0.3, -3, 3);
        if (d) impulse(store.id, segs[i], Math.round(d * 100) / 100, null, 'design');
      }
    }
  } catch (e) {}
  _soEmit('designDone', store);
}

/* ================= 换店长：候选人 ================= */
function _soEmpList() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees &&
        Array.isArray(GAME.state.employees.list)) return GAME.state.employees.list;
  } catch (e) {}
  try { if (typeof EMP !== 'undefined' && Array.isArray(EMP)) return EMP; } catch (e) {}
  return null; // 花名册还没备好：返回空，不编人
}
function _soEmpPos(e) { return (e && (e.pos || e.slot)) || ''; }
function _soEmpSlotPos(e) { return (e && (e.slot || e.pos)) || ''; }
function _soBrandHeadIds() {
  var ids = {};
  try {
    var brands = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.brands : null;
    var list = brands && Array.isArray(brands.list) ? brands.list : [];
    for (var i = 0; i < list.length; i++) {
      if (list[i] && list[i].headEmpId != null) ids[String(list[i].headEmpId)] = true;
    }
  } catch (e) {}
  return ids;
}
function _soCandScore(e) {
  var P = STOREOPS_PARAMS;
  var w = P.candPosWeight[_soEmpPos(e)];
  if (typeof w !== 'number') w = P.candPosWeight[_soEmpSlotPos(e)];
  if (typeof w !== 'number') w = (e.dept === 'ops') ? P.candOpsOtherWeight : 0;
  return w + _soNum(e.ability, 0) + _soNum(e.perf, 0);
}
function _soCandEligible(e) {
  var P = STOREOPS_PARAMS;
  if (!e || e.id == null || !e.name) return false;
  if (e.status && e.status !== '在职') return false; // 离职/试用期不接店
  var opsPos = e.dept === 'ops' &&
    (typeof P.candPosWeight[_soEmpPos(e)] === 'number' || typeof P.candPosWeight[_soEmpSlotPos(e)] === 'number');
  var strong = _soNum(e.ability, 0) >= P.candAbilityMin && _soNum(e.perf, 0) >= P.candPerfMin;
  return opsPos || strong;
}
/* 能接这家店的人：运营管理中心的区域经理/运营督导/店长教练/门店运营专员
 * 优先，其他部门能力与绩效都 ≥70 的骨干也在列。现任其他店店长、品牌
 * 负责人、这家店现任店长不入围。花名册未备好时返回空数组（带 note 说明）。 */
function storeMgrCandidates(storeId, limit) {
  var store = _soResolveStore(storeId);
  var emps = _soEmpList();
  var out = [];
  if (!emps) { out.note = '花名册还没备好，暂时挑不出能接店的人。'; return out; }
  var mgrNames = {};
  var stores = _soStoreList();
  for (var i = 0; i < stores.length; i++) {
    if (stores[i] && stores[i].mgr) mgrNames[stores[i].mgr] = true;
  }
  var headIds = _soBrandHeadIds();
  for (var j = 0; j < emps.length; j++) {
    var e = emps[j];
    if (!_soCandEligible(e)) continue;
    if (mgrNames[e.name]) continue;                       // 现任店长（含这家店现任）
    if (headIds[String(e.id)]) continue;                  // 品牌负责人
    if (store && store.mgrEmpId != null && String(store.mgrEmpId) === String(e.id)) continue;
    out.push({
      id: e.id, name: e.name, pos: _soEmpPos(e), dept: e.dept || '',
      ability: _soNum(e.ability, 0), perf: _soNum(e.perf, 0),
      salary: _soNum(e.salary, 0), workload: _soNum(e.workload, 0),
      _score: _soCandScore(e),
    });
  }
  out.sort(function (a, b) {
    return (b._score - a._score) || (b.ability - a.ability) || (b.perf - a.perf) ||
      String(a.name).localeCompare(String(b.name));
  });
  var n = (typeof limit === 'number' && limit > 0) ? Math.floor(limit) : 12;
  out = out.slice(0, n);
  for (var k = 0; k < out.length; k++) delete out[k]._score;
  if (!out.length) out.note = '暂时没有能接店的人。先在人力那边培养几个储备店长，再来换。';
  return out;
}
function _soEmpById(id) {
  var emps = _soEmpList();
  if (!emps || id == null) return null;
  for (var i = 0; i < emps.length; i++) if (emps[i] && String(emps[i].id) === String(id)) return emps[i];
  return null;
}
function _soEmpByName(name) {
  var emps = _soEmpList();
  if (!emps || !name) return null;
  for (var i = 0; i < emps.length; i++) if (emps[i] && emps[i].name === name) return emps[i];
  return null;
}
/* 原店长去向（预检与办理共用同一句话）：花名册里有本人就回运营管理中心
 * 当运营督导；固定店长册姓名不在花名册的，回中心待命/支援新店筹备。 */
function _soOldMgrFate(store) {
  var from = (store && store.mgr) || '';
  if (!from) return { from: '', emp: null, fate: '这家店眼下没有店长，新人直接接手。' };
  var emp = null;
  if (store.mgrEmpId != null) { var byId = _soEmpById(store.mgrEmpId); if (byId && byId.name === from) emp = byId; }
  if (!emp) emp = _soEmpByName(from);
  if (emp) return { from: from, emp: emp, fate: from + '回运营管理中心当运营督导，巡店带新人。' };
  return { from: from, emp: null, fate: from + '回运营管理中心待命/支援新店筹备。' };
}

/* ================= 换店长：预检与办理 ================= */
function storeMgrChangePlan(storeId, empId) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeId);
  var day = storeOpsDay();
  if (!store) return { ok: false, reason: '没找到这家店，先刷新门店列表再看。', day: day, fee: P.mgrChangeFee };
  var fate = _soOldMgrFate(store);
  var plan = {
    ok: true, reason: '', warning: '', storeId: store.id, storeName: store.name || '', day: day,
    from: fate.from, fate: fate.fate, fee: P.mgrChangeFee, handoverDays: P.handoverDays,
    startDay: day, endDay: day + P.handoverDays - 1, recoverDay: day + P.handoverDays,
    cash: _soCash(), cashAfter: _soCash() - P.mgrChangeFee,
    healthBefore: _soNum(store.health, 0),
    healthAfter: Math.max(P.handoverHealthFloor, _soNum(store.health, 0) + P.handoverHealthDelta),
    ratingBefore: _soNum(store.rating, 0),
    ratingAfter: Math.max(P.handoverRatingFloor, _soR2(_soNum(store.rating, 0) + P.handoverRatingDelta)),
    to: null,
  };
  if (_soStatus(store) === '停业整顿') {
    plan.warning = '这家店正停业整顿，换店长可以办，新人正好接手整改；整顿没结束前店里还是不开门。';
  }
  if (_soRenoing(store)) {
    plan.ok = false;
    plan.reason = '这家店正在装修，工地里交接不清账目和钥匙，等重新开业后再换店长。';
    return plan;
  }
  if (_soStatus(store) !== '营业中' && _soStatus(store) !== '停业整顿') {
    plan.ok = false;
    plan.reason = '这家店眼下是「' + _soStatus(store) + '」，先把店稳下来再换店长。';
    return plan;
  }
  var emps = _soEmpList();
  if (!emps) { plan.ok = false; plan.reason = '花名册还没备好，暂时挑不出能接店的人。'; return plan; }
  if (empId == null || empId === '') {
    plan.ok = false; plan.reason = '先挑一位接店的人，再办交接。'; return plan;
  }
  var emp = _soEmpById(empId);
  if (!emp) { plan.ok = false; plan.reason = '花名册里没找到这位接店的人，重新挑一位。'; return plan; }
  plan.to = {
    id: emp.id, name: emp.name, pos: _soEmpPos(emp), dept: emp.dept || '',
    ability: _soNum(emp.ability, 0), perf: _soNum(emp.perf, 0),
    salary: _soNum(emp.salary, 0), workload: _soNum(emp.workload, 0),
  };
  if (emp.name === fate.from || (store.mgrEmpId != null && String(store.mgrEmpId) === String(emp.id))) {
    plan.ok = false;
    plan.reason = emp.name + '就是这家店现任店长，不用再交接一遍。';
    return plan;
  }
  if (emp.status && emp.status !== '在职') {
    plan.ok = false;
    plan.reason = emp.name + '眼下是「' + emp.status + '」，接不了店，换一位在职的骨干。';
    return plan;
  }
  var stores = _soStoreList();
  for (var i = 0; i < stores.length; i++) {
    var s = stores[i];
    if (!s || String(s.id) === String(store.id)) continue;
    if (s.mgr === emp.name || (s.mgrEmpId != null && String(s.mgrEmpId) === String(emp.id))) {
      plan.ok = false;
      plan.reason = emp.name + '正管着' + (s.name || '另一家店') + '，一家店一个店长，先从没管店的人里挑。';
      return plan;
    }
  }
  if (_soBrandHeadIds()[String(emp.id)]) {
    plan.ok = false;
    plan.reason = emp.name + '正负责一个品牌，抽不开身接店，换一位。';
    return plan;
  }
  if (!_soCandEligible(emp)) {
    plan.ok = false;
    plan.reason = emp.name + '还没到能接店的时候（要运营管理中心的骨干，或能力与绩效都到 ' +
      P.candAbilityMin + ' 以上），先培养一阵再说。';
    return plan;
  }
  if (plan.cash < P.mgrChangeFee) {
    plan.ok = false;
    plan.reason = '账上现金只有 ' + _soMoney(plan.cash) + '，交接费要 ' + _soMoney(P.mgrChangeFee) +
      '，还差 ' + _soMoney(P.mgrChangeFee - plan.cash) + '，等现金宽裕些再换。';
    return plan;
  }
  return plan;
}
/* 办理：预检通过才真扣交接费、换牌子、记交接。重复办同一个人预检就拦下。 */
function storeMgrChange(storeId, empId, opts) {
  var P = STOREOPS_PARAMS;
  var plan = storeMgrChangePlan(storeId, empId);
  if (!plan.ok) return { ok: false, reason: plan.reason, plan: plan };
  var store = _soResolveStore(storeId);
  var emp = _soEmpById(empId);
  var fate = _soOldMgrFate(store);
  var spent = false;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      spent = GAME.mut.money.spend(P.mgrChangeFee, (store.name || '门店') + '店长交接');
    }
  } catch (e) { spent = false; }
  if (!spent) {
    return { ok: false, reason: '账上现金只有 ' + _soMoney(_soCash()) + '，交接费要 ' + _soMoney(P.mgrChangeFee) + '，没能办成。', plan: plan };
  }
  var day = plan.day;
  /* 原店长去向落到人头上（花名册里有本人时）；不在册的只记去向，不编人。 */
  if (fate.emp) {
    fate.emp.storeId = null;
    fate.emp.storeName = null;
    fate.emp.pos = '运营督导';
    fate.emp.dept = 'ops';
    if (fate.emp.slot !== undefined) fate.emp.slot = '运营督导';
  }
  /* 新店长到任：保留原部门，岗位换成店长，负荷至少拉到 90。 */
  emp.storeId = store.id;
  emp.storeName = store.name || '';
  emp.pos = '店长';
  if (emp.slot !== undefined) emp.slot = '店长';
  emp.workload = Math.min(P.mgrWorkloadCap, Math.max(_soNum(emp.workload, 0), P.mgrWorkloadMin));
  if (!Array.isArray(store.mgrHistory)) store.mgrHistory = [];
  store.mgrHistory.push({
    day: day, from: fate.from, to: emp.name,
    fromEmpId: fate.emp ? fate.emp.id : null, toEmpId: emp.id,
    fee: P.mgrChangeFee, fate: fate.fate,
  });
  while (store.mgrHistory.length > P.mgrHistoryCap) store.mgrHistory.shift();
  store.mgr = emp.name;
  store.mgrEmpId = emp.id;
  store.mgrSinceDay = day;
  store.mgrHandover = {
    from: fate.from, to: emp.name, startDay: day, endDay: plan.endDay,
    healthDelta: P.handoverHealthDelta, status: '交接中',
  };
  store.health = plan.healthAfter;
  store.rating = plan.ratingAfter;
  var note = fate.from
    ? (emp.name + '开始和' + fate.from + '交接了，' + P.handoverDays + '天后正式接' + (store.name || '这家店') + '。')
    : (emp.name + '接手' + (store.name || '这家店') + '了，先用 ' + P.handoverDays + ' 天把账目、钥匙和熟客摸清。');
  _soLog('mgrChange', store, note + fate.fate);
  _soFeed(note);
  _soEmit('mgrChange', store);
  return { ok: true, plan: plan, handover: store.mgrHandover, note: note };
}

/* ================= 客流口径 + 日推进 ================= */
/* 经营结算乘入的客流系数：装修中客人进不来（0）；店长交接期头几天
 * 生疏（×0.96）；装修完工后 30 天新店面招客（×1.06）；其余 1。
 * 交接与完工招客叠在一起时两个系数相乘。 */
function storeOpsTrafficFactor(storeOrId, day) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  if (!store) return 1;
  var d = (typeof day === 'number') ? day : storeOpsDay();
  if (_soRenoing(store)) return 0;
  var f = 1;
  /* v2.38 设计店面：半停业施工来客打五五折；已完工的新样子按定位/配比/
   * 家具/设备/动线招客（没设计过恒 1）。施工中旧样子先不算，完工才生效。 */
  if (store.designProject) f *= (store.designProject.mode === 'half' ? P.designHalfTraffic : 0);
  else f *= storeDesignTrafficFactor(store);
  /* v2.40 物业：综合体带客流、搬迁关门、搬完头一个月熟客找不着门；
   * 没碰过物业的店恒 1（property.js 未拼入时同样恒 1）。 */
  try {
    if (typeof PROPERTY_READY !== 'undefined' && PROPERTY_READY && typeof propTrafficFactor === 'function') {
      var _propF = propTrafficFactor(store, d);
      if (typeof _propF === 'number' && isFinite(_propF) && _propF >= 0) f *= _propF;
    }
  } catch (e) {}
  var ho = store.mgrHandover;
  if (ho && ho.status === '交接中' && d >= ho.startDay && d <= ho.endDay) f *= P.handoverTrafficFactor;
  var reno = store.reno;
  if (reno && reno.status === '已完工' && typeof reno.doneDay === 'number' &&
      d >= reno.doneDay && d < reno.doneDay + P.renoBoostDays) f *= P.renoBoostFactor;
  return _soR2(f * 10000) / 10000;
}
function _soCompleteReno(store, day) {
  var P = STOREOPS_PARAMS;
  var reno = store.reno;
  store.area = Math.min(P.renoAreaCap, _soNum(store.area, 0) + P.renoAreaGain);
  store.seats = Math.min(P.renoSeatsCap, _soNum(store.seats, 0) + P.renoSeatsGain);
  store.health = Math.min(100, Math.max(_soNum(store.health, 0) + P.renoHealthGain, P.renoHealthFloor));
  store.rating = Math.min(5, _soR2(_soNum(store.rating, 0) + P.renoRatingGain));
  store.cert = '齐全';
  store.level = reno.level || ((_soNum(store.level, 0) || 0) + 1);
  store.status = '营业中';
  reno.status = '已完工';
  reno.doneDay = reno.reopenDay;      // 复业日就是完工日，补跑不改日子
  reno.lastDoneDay = reno.reopenDay;
  var note = '装修完重新开业了：店面 ' + store.area + '㎡，' + store.seats + ' 个座位，看着亮堂多了。';
  _soLog('renoDone', store, (store.name || '门店') + note);
  _soFeed((store.name || '门店') + note);
  /* 熟客口碑：装修升级完成在口碑影响表里有现成一行（customers.js 的
   * custAddImpulse 'reno' 行：上班族+1/学生+2/家庭+4/游客+3），守卫调用。 */
  try {
    if (typeof custAddImpulse === 'function') custAddImpulse(store.id, null, null, null, 'reno');
    else if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.customers &&
             typeof GAME.mut.customers.addImpulse === 'function') {
      GAME.mut.customers.addImpulse(store.id, null, null, null, 'reno');
    }
  } catch (e) {}
  _soEmit('renoDone', store);
}
function _soCompleteHandover(store, day) {
  var P = STOREOPS_PARAMS;
  var ho = store.mgrHandover;
  store.health = Math.min(100, _soNum(store.health, 0) + P.handoverRecoverHealth);
  store.rating = Math.min(5, _soR2(_soNum(store.rating, 0) + P.handoverRecoverRating));
  ho.status = '已交接';
  ho.doneDay = day;
  var note = ho.to + '正式接手' + (store.name || '这家店') + '了。';
  _soLog('handoverDone', store, note);
  _soFeed(note);
  _soEmit('handoverDone', store);
}
/* 日推进：到复业日的店自动完工开业，交接满 7 天的店稳下来。
 * 幂等靠状态翻转（施工中→已完工、交接中→已交接只办一次），
 * 同一天重复调用、跳天、读档后补跑都不会重复结算；_day 只记水位。 */
function storeOpsDayTick(day) {
  var d = (typeof day === 'number') ? Math.floor(day) : storeOpsDay();
  var st = storeOpsState();
  var done = { reno: [], handover: [], design: [] };
  var list = _soStoreList();
  for (var i = 0; i < list.length; i++) {
    var s = list[i];
    if (!s) continue;
    if (s.designProject && typeof s.designProject.reopenDay === 'number' && d >= s.designProject.reopenDay) {
      _soCompleteDesign(s, d);
      done.design.push(s.id);
    }
    if (s.reno && s.reno.status === '施工中' && typeof s.reno.reopenDay === 'number' && d >= s.reno.reopenDay) {
      _soCompleteReno(s, d);
      done.reno.push(s.id);
    }
    if (s.mgrHandover && s.mgrHandover.status === '交接中' &&
        typeof s.mgrHandover.endDay === 'number' && d > s.mgrHandover.endDay) {
      _soCompleteHandover(s, d);
      done.handover.push(s.id);
    }
  }
  if (d > st._day) st._day = d;
  return { ok: true, day: d, renoDone: done.reno, handoverDone: done.handover, designDone: done.design };
}

/* ================= 单店详情卡：装修 + 设计店面 + 换店长 ================= */
var _storeOpsMsg = null; // {storeId, ok, text}：办完重画后回话不丢
/* 设计选择的一句话样子（界面与确认框共用，只说店里的事）。 */
function _soDesignSummary(design) {
  var P = STOREOPS_PARAMS, d = _soDesignClean(design), lay = d.layout;
  return '「' + P.designPositions[d.position].name + '」· ' + P.designStyles[d.style].name +
    ' · 堂食 ' + lay.dine + '%、厨房 ' + lay.kitchen + '%、包间 ' + lay.room + '%、外卖档口 ' + lay.take + '%' +
    ' · ' + P.designFurniture[d.furniture].name + ' · ' + P.designKitchenGear[d.kitchenGear].name +
    ' · ' + P.designFlows[d.flow].name;
}
function _soDesignPctText(f) {
  var pct = Math.round((f - 1) * 100);
  if (pct > 0) return '约多 ' + pct + '%';
  if (pct < 0) return '约少 ' + (-pct) + '%';
  return '和现在差不多';
}
function _soDesignOptions(table, cur) {
  return Object.keys(table).map(function (k) {
    return '<option value="' + k + '"' + (k === cur ? ' selected' : '') + '>' +
      _soEsc(table[k].name) + (table[k].desc ? ' · ' + _soEsc(table[k].desc) : '') + '</option>';
  }).join('');
}
/* 设计店面一节：定位/风格/配比/家具/设备/动线/施工方式，报价随选择变。 */
function _soDesignHTML(store, day) {
  var P = STOREOPS_PARAMS;
  var html = '<div style="margin-top:14px;font-size:13px;font-weight:800">设计这家店</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (store.designProject) {
    var proj = store.designProject;
    var left = Math.max(0, proj.reopenDay - day);
    html += '<b>正按新样子施工 · 还剩 ' + left + ' 天</b>，' + _soDate(proj.reopenDay) + '完工。' +
      (proj.mode === 'half' ? '半边店面围着施工，照常开门，来客少一截。' : '关门停业，客人进不来。') +
      '<br>新样子：' + _soEsc(_soDesignSummary(proj.design)) + '。这次花了 ' + _soMoney(proj.cost || 0) + '。';
    html += '</div><div style="margin-top:8px"><button id="sdDesignBtn" class="actBtn" disabled ' +
      'style="min-height:44px;opacity:.6">施工中 · 还剩 ' + left + ' 天</button></div>';
    return html;
  }
  var cur = store.design ? _soDesignClean(store.design) : null;
  if (cur) {
    html += '现在的样子：' + _soEsc(_soDesignSummary(cur)) +
      (cur.doneDay ? '（' + _soDate(cur.doneDay) + '完工）' : '') + '。想换个样子，重新选一遍再开工。<br>';
  } else {
    html += '这家店还没专门设计过。定个定位、摆个样子，客人是谁、每桌花多少，都会跟着变。<br>';
  }
  var sel = cur || P.designDefault;
  var plan = storeDesignPlan(store, sel);
  var lay = sel.layout;
  function row(label, inner) {
    return '<div style="margin-top:6px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<span style="min-width:64px">' + label + '</span>' + inner + '</div>';
  }
  function pick(id, table, val) {
    return '<select id="' + id + '" style="min-height:44px;max-width:100%">' + _soDesignOptions(table, val) + '</select>';
  }
  function pct(id, label, val, range) {
    return '<label>' + label + ' <input id="' + id + '" type="number" min="' + range[0] + '" max="' + range[1] +
      '" step="1" value="' + val + '" style="width:58px;min-height:44px">%</label>';
  }
  html += row('定位', pick('sdDesignPosition', P.designPositions, sel.position));
  html += row('装修风格', pick('sdDesignStyle', P.designStyles, sel.style));
  html += row('店面配比', pct('sdDesignDine', '堂食', lay.dine, P.designLayoutRange.dine) +
    pct('sdDesignKitchen', '厨房', lay.kitchen, P.designLayoutRange.kitchen) +
    pct('sdDesignRoom', '包间', lay.room, P.designLayoutRange.room) +
    pct('sdDesignTake', '外卖档口', lay.take, P.designLayoutRange.take) +
    '<span>四处加起来正好 100%</span>');
  html += row('家具摆放', pick('sdDesignFurniture', P.designFurniture, sel.furniture));
  html += row('厨房设备', pick('sdDesignGear', P.designKitchenGear, sel.kitchenGear));
  html += row('员工动线', pick('sdDesignFlow', P.designFlows, sel.flow));
  html += row('施工方式', '<select id="sdDesignMode" style="min-height:44px;max-width:100%">' +
    '<option value="full">关门停业施工 · 快</option>' +
    '<option value="half">半停业施工 · 照常开门、工期长些</option></select>');
  html += '</div>';
  html += '<div id="sdDesignQuote" style="margin-top:8px;font-size:12.5px;line-height:1.8">' +
    _soEsc(_soDesignQuoteText(store, plan)) + '</div>';
  html += '<div style="margin-top:8px"><button id="sdDesignBtn" class="actBtn" style="min-height:44px">' +
    '按这个样子开工 · ' + _soMoney(plan.cost) + ' · 施工 ' + plan.days + ' 天</button></div>';
  return html;
}
function _soDesignQuoteText(store, plan) {
  if (!plan.ok && plan.cooldownLeft > 0) return plan.reason;
  var ticketNow = 33;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.AVG_TICKET > 0) ticketNow = SIM.AVG_TICKET; } catch (e) {}
  var text = '完工后 ' + plan.seatsAfter + ' 个座位（现在 ' + plan.seatsBefore + ' 个），来客' +
    _soDesignPctText(plan.traffic) + '，每桌花费' + _soDesignPctText(plan.ticket) +
    '（寻常一桌约 ' + _soMoney(ticketNow) + '，新样子约 ' + _soMoney(Math.round(ticketNow * plan.ticket)) + '）' +
    (plan.mealMin ? '，桌椅这样摆，一桌大概坐 ' + plan.mealMin + ' 分钟' : '') + '。' +
    (plan.mode === 'half' ? '半停业施工 ' + plan.days + ' 天，期间照常开门、来客少一截。'
      : '关门施工 ' + plan.days + ' 天，期间没有进账。') +
    _soDate(plan.reopenDay) + '完工重新开业。';
  if (!plan.ok) text += plan.reason;
  return text;
}
function _soSetMsg(store, ok, text) {
  _storeOpsMsg = { storeId: store ? store.id : null, ok: !!ok, text: text || '' };
}
function storeOpsDetailHTML(storeOrId) {
  var P = STOREOPS_PARAMS;
  var store = _soResolveStore(storeOrId);
  if (!store) return '';
  var day = storeOpsDay();
  var plan = storeRenoPlan(store);
  var reno = store.reno;
  var ho = store.mgrHandover;
  var name = _soEsc(store.name || '这家店');
  var html = '<div class="miniCard glass" style="margin-bottom:12px;padding:14px 16px">';
  html += '<div style="font-size:15px;font-weight:900">装修升级 · 换店长</div>';

  /* --- 装修 --- */
  html += '<div style="margin-top:10px;font-size:12.5px;line-height:1.8">';
  if (_soRenoing(store)) {
    var left = (reno && typeof reno.reopenDay === 'number') ? Math.max(0, reno.reopenDay - day) : 0;
    html += '<b>装修中 · 还剩 ' + left + ' 天</b>' +
      (reno && reno.reopenDay ? '，' + _soDate(reno.reopenDay) + '重新开业' : '') +
      '。工地围起来了，客人进不来，这几天没有进账。';
    if (reno) {
      html += '<br>这次花了 ' + _soMoney(reno.cost || 0) + '，完工后店面 ' +
        Math.min(P.renoAreaCap, _soNum(reno.areaBefore, 0) + P.renoAreaGain) + '㎡、' +
        Math.min(P.renoSeatsCap, _soNum(reno.seatsBefore, 0) + P.renoSeatsGain) + ' 个座位，评价会更好。';
    }
    html += '</div><div style="margin-top:8px"><button id="sdRenoBtn" class="actBtn" disabled ' +
      'style="min-height:44px;opacity:.6">装修中 · 还剩 ' + left + ' 天</button></div>';
  } else {
    if (reno && reno.status === '已完工' && typeof reno.doneDay === 'number') {
      html += '上次装修' + _soDate(reno.doneDay) + '完工重新开业，店面 ' + _soNum(store.area, 0) +
        '㎡、' + _soNum(store.seats, 0) + ' 个座位。';
      if (!plan.ok && plan.cooldownLeft > 0) html += '再过 ' + plan.cooldownLeft + ' 天能装下一轮。';
      html += '<br>';
    }
    html += '现在店面 ' + plan.areaBefore + '㎡、' + plan.seatsBefore + ' 个座位，健康 ' + plan.healthBefore +
      ' 分、评分 ' + plan.ratingBefore + '。装修一轮要关门停业 ' + plan.days + ' 天，完工后面积 +' +
      P.renoAreaGain + '㎡、座位 +' + P.renoSeatsGain + '，评价更好。';
    html += '</div><div style="margin-top:8px"><button id="sdRenoBtn" class="actBtn" ' +
      'style="min-height:44px">停业装修，花 ' + _soMoney(plan.cost) + ' · 停业 ' + plan.days + ' 天</button></div>';
  }

  /* --- v2.38 设计店面 --- */
  html += _soDesignHTML(store, day);

  /* --- 换店长 --- */
  html += '<div style="margin-top:14px;font-size:13px;font-weight:800">谁来接' + name + '？</div>';
  html += '<div style="margin-top:4px;font-size:12.5px;line-height:1.8">';
  if (ho && ho.status === '交接中') {
    var hoLeft = Math.max(0, ho.endDay - day + 1);
    html += '店长交接中：' + _soEsc(ho.from || '原店长') + '带' + _soEsc(ho.to || '') +
      '熟悉店里，还剩 ' + hoLeft + ' 天。店里照常营业，头几天难免生疏。';
  } else {
    html += '现任店长' + (store.mgr ? '是' + _soEsc(store.mgr) : '还没定') +
      '。换人要交接 ' + P.handoverDays + ' 天，交接费 ' + _soMoney(P.mgrChangeFee) + '，店里照常营业。';
    if (_soStatus(store) === '停业整顿') html += '这家店正停业整顿，新人正好接手整改。';
  }
  html += '</div>';
  var cands = storeMgrCandidates(store.id, 12);
  if (cands.length) {
    html += '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<select id="sdMgrSelect" style="min-height:44px;max-width:100%">' +
      cands.map(function (c) {
        return '<option value="' + _soEsc(c.id) + '">' + _soEsc(c.name) + ' · ' + _soEsc(c.pos) +
          ' · 能力 ' + c.ability + ' · 绩效 ' + c.perf + '</option>';
      }).join('') +
      '</select>' +
      '<button id="sdMgrBtn" class="actBtn" style="min-height:44px">换店长 · 交接费 ' + _soMoney(P.mgrChangeFee) + '</button></div>';
  } else {
    html += '<div style="margin-top:8px;font-size:12.5px">暂时没有能接店的人。先在人力那边培养几个储备店长，再来换。</div>' +
      '<div style="margin-top:8px;display:flex;gap:8px;flex-wrap:wrap;align-items:center">' +
      '<select id="sdMgrSelect" disabled style="min-height:44px"><option value="">没有能接店的人</option></select>' +
      '<button id="sdMgrBtn" class="actBtn" style="min-height:44px">换店长 · 交接费 ' + _soMoney(P.mgrChangeFee) + '</button></div>';
  }

  /* v2.40 铺子与租金：续租谈判/签约/搬迁/买物业/进综合体（property.js 未拼入时不出现） */
  try {
    if (typeof PROPERTY_READY !== 'undefined' && PROPERTY_READY && typeof propDetailHTML === 'function') {
      html += '</div>' + propDetailHTML(store) + '<div class="miniCard glass" style="margin-bottom:12px;padding:14px 16px">';
    }
  } catch (e) {}

  var msg = (_storeOpsMsg && String(_storeOpsMsg.storeId) === String(store.id)) ? _storeOpsMsg : null;
  html += '<div id="sdOpsMsg" style="margin-top:10px;font-size:12.5px;font-weight:700;line-height:1.7;' +
    (msg ? ('color:' + (msg.ok ? '#7BC98F' : '#FF9D9D')) : '') + '">' +
    (msg ? _soEsc(msg.text) : '') + '</div>';
  html += '</div>';
  return html;
}
function _soFind(root, sel) {
  if (!root) return null;
  try { if (typeof root.querySelector === 'function') return root.querySelector(sel); } catch (e) {}
  try {
    if (typeof root.getElementById === 'function' && sel.charAt(0) === '#') return root.getElementById(sel.slice(1));
  } catch (e) {}
  return null;
}
function _soConfirm(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return !!window.confirm(text);
  } catch (e) {}
  try { if (typeof confirm === 'function') return !!confirm(text); } catch (e) {}
  return true;
}
function storeOpsBindDetail(root, storeOrId, rerender) {
  var store = _soResolveStore(storeOrId);
  if (!root || !store) return;
  function say(ok, text) {
    _soSetMsg(store, ok, text);
    var el = _soFind(root, '#sdOpsMsg');
    if (el) {
      el.textContent = text;
      if (el.style) el.style.color = ok ? '#7BC98F' : '#FF9D9D';
    }
  }
  function refresh() {
    if (typeof rerender === 'function') { try { rerender(); } catch (e) {} }
    /* 重画后把回话再写回新卡片（详情 HTML 本身也带 session 回话，双保险） */
    if (_storeOpsMsg) {
      var el = _soFind(root, '#sdOpsMsg');
      if (el && !el.textContent) {
        el.textContent = _storeOpsMsg.text;
        if (el.style) el.style.color = _storeOpsMsg.ok ? '#7BC98F' : '#FF9D9D';
      }
    }
  }
  var renoBtn = _soFind(root, '#sdRenoBtn');
  if (renoBtn && typeof renoBtn.addEventListener === 'function') {
    renoBtn.addEventListener('click', function () {
      var plan = storeRenoPlan(store);
      if (!plan.ok) { say(false, plan.reason); return; }
      var P = STOREOPS_PARAMS;
      var sure = _soConfirm(
        '给' + (store.name || '这家店') + '装修升级？\n' +
        '现在店面 ' + plan.areaBefore + '㎡、' + plan.seatsBefore + ' 个座位，这次报价 ' + _soMoney(plan.cost) +
        '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' + _soMoney(plan.cashAfter) + '）。\n' +
        '施工 ' + plan.days + ' 天，关门停业、没有进账，' + _soDate(plan.reopenDay) + '重新开业。\n' +
        '完工后面积 +' + P.renoAreaGain + '㎡（到 ' + plan.areaAfter + '㎡）、座位 +' + P.renoSeatsGain +
        '（到 ' + plan.seatsAfter + ' 个），健康 ' + plan.healthBefore + ' → ' + plan.healthAfter +
        ' 分、评分 ' + plan.ratingBefore + ' → ' + plan.ratingAfter + '，评价更好，证照也一并补齐。');
      if (!sure) return;
      var r = storeRenoStart(store.id);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, (store.name || '这家店') + '关门装修了，花了 ' + _soMoney(plan.cost) + '，还剩 ' + plan.days +
        ' 天，' + _soDate(plan.reopenDay) + '重新开业。工地围起来了，客人进不来。');
      refresh();
    });
  }
  /* v2.38 设计店面：选择一变报价跟着变，开工前确认写清花费/工期/新样子 */
  function readDesignSel() {
    function val(id) { var el = _soFind(root, id); return el ? el.value : ''; }
    function num(id) { var v = parseFloat(val(id)); return isFinite(v) ? v : 0; }
    return {
      position: val('#sdDesignPosition'), style: val('#sdDesignStyle'),
      furniture: val('#sdDesignFurniture'), kitchenGear: val('#sdDesignGear'),
      flow: val('#sdDesignFlow'), mode: val('#sdDesignMode') === 'half' ? 'half' : 'full',
      layout: {
        dine: num('#sdDesignDine'), kitchen: num('#sdDesignKitchen'),
        room: num('#sdDesignRoom'), take: num('#sdDesignTake'),
      },
    };
  }
  function refreshDesignQuote() {
    var q = _soFind(root, '#sdDesignQuote');
    var btn = _soFind(root, '#sdDesignBtn');
    if (!q && !btn) return;
    var plan = storeDesignPlan(store, readDesignSel());
    if (q) q.textContent = _soDesignQuoteText(store, plan);
    if (btn && !store.designProject) {
      btn.textContent = '按这个样子开工 · ' + _soMoney(plan.cost) + ' · 施工 ' + plan.days + ' 天';
    }
  }
  ['#sdDesignPosition', '#sdDesignStyle', '#sdDesignFurniture', '#sdDesignGear', '#sdDesignFlow',
   '#sdDesignMode', '#sdDesignDine', '#sdDesignKitchen', '#sdDesignRoom', '#sdDesignTake'].forEach(function (id) {
    var el = _soFind(root, id);
    if (el && typeof el.addEventListener === 'function') {
      el.addEventListener('change', refreshDesignQuote);
      el.addEventListener('input', refreshDesignQuote);
    }
  });
  var designBtn = _soFind(root, '#sdDesignBtn');
  if (designBtn && typeof designBtn.addEventListener === 'function' && !store.designProject) {
    designBtn.addEventListener('click', function () {
      var sel = readDesignSel();
      var plan = storeDesignPlan(store, sel);
      if (!plan.ok) { say(false, plan.reason); return; }
      var sure = _soConfirm(
        '把' + (store.name || '这家店') + '设计成新样子？\n' +
        _soDesignSummary(plan.design) + '。\n' +
        '这次报价 ' + _soMoney(plan.cost) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。\n' +
        (plan.mode === 'half'
          ? '半停业施工 ' + plan.days + ' 天，照常开门，只是半边店面围着，来客少一截，'
          : '关门停业施工 ' + plan.days + ' 天，没有进账，') +
        _soDate(plan.reopenDay) + '完工重新开业。\n' +
        '完工后 ' + plan.seatsAfter + ' 个座位（现在 ' + plan.seatsBefore + ' 个），来客' +
        _soDesignPctText(plan.traffic) + '，每桌花费' + _soDesignPctText(plan.ticket) + '。');
      if (!sure) return;
      var r = storeDesignStart(store.id, sel);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  }
  var mgrBtn = _soFind(root, '#sdMgrBtn');
  if (mgrBtn && typeof mgrBtn.addEventListener === 'function') {
    mgrBtn.addEventListener('click', function () {
      var sel = _soFind(root, '#sdMgrSelect');
      var empId = sel ? sel.value : '';
      var plan = storeMgrChangePlan(store.id, empId === '' ? null : empId);
      if (!plan.ok) { say(false, plan.reason); return; }
      var P = STOREOPS_PARAMS;
      var sure = _soConfirm(
        '让' + plan.to.name + '接' + (store.name || '这家店') + '？\n' +
        '新人' + plan.to.name + '（' + plan.to.pos + '，能力 ' + plan.to.ability + '、绩效 ' + plan.to.perf +
        '）来接店，现任' + (plan.from || '店长空缺') + '把账目、钥匙和熟客一样样交代清楚，交接 ' +
        P.handoverDays + ' 天，店里照常营业。\n' +
        plan.fate + '\n' +
        '交接费 ' + _soMoney(P.mgrChangeFee) + '（账上现金 ' + _soMoney(plan.cash) + '，付完还剩 ' +
        _soMoney(plan.cashAfter) + '）。头几天生疏，健康 ' + plan.healthBefore + ' → ' + plan.healthAfter +
        ' 分、评分 ' + plan.ratingBefore + ' → ' + plan.ratingAfter + '，交接完慢慢稳回来。' +
        (plan.warning ? ('\n' + plan.warning) : ''));
      if (!sure) return;
      var r = storeMgrChange(store.id, empId);
      if (!r.ok) { say(false, r.reason); return; }
      say(true, r.note);
      refresh();
    });
  }
}

/* ================= 注册：GAME.mut.storeops / GAME.sel.storeOpsState ================= */
try {
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.mut) {
    GAME.sel.storeOpsState = function () { return storeOpsState(); };
    GAME.mut.storeops = {
      renoPlan: storeRenoPlan,
      startReno: storeRenoStart,
      designPlan: storeDesignPlan,
      startDesign: storeDesignStart,
      designTrafficFactor: storeDesignTrafficFactor,
      designTicketFactor: storeDesignTicketFactor,
      designMixAdj: storeDesignMixAdj,
      mgrCandidates: storeMgrCandidates,
      mgrChangePlan: storeMgrChangePlan,
      changeMgr: storeMgrChange,
      dayTick: storeOpsDayTick,
      trafficFactor: storeOpsTrafficFactor,
      restore: storeOpsRestore,
      canToggle: storeOpsCanToggle,
      detailHTML: storeOpsDetailHTML,
      bindDetail: storeOpsBindDetail,
    };
  }
} catch (e) {}
/* 日推进订阅：time 事件在推进天数/分钟时都会发，storeOpsDayTick 幂等自跑。 */
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function (p) {
      try { storeOpsDayTick(p && typeof p.day === 'number' ? p.day : storeOpsDay()); } catch (e) {}
    });
  }
} catch (e) {}
STOREOPS_READY = true;
