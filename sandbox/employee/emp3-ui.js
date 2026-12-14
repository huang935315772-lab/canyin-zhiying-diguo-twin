/* ================= 员工到店 · 界面层（sandbox/employee/emp3-ui.js，v2.0 界面组） =================
 * 依据：sandbox/SIMV2-STAGE3-SPEC.md §5（玩家可见面清单）、§2.1/§2.4/§2.5（数据模型）。
 * 只做界面：读数、格式化、拼 HTML 字符串，不算经营数、不写任何状态、不碰模拟。
 * 数据来源（按优先顺序，只读）：
 *   ① GAME.state.sim2.emp3.staff[storeId]（岗位个体：id / role / name（岗位牌号）/
 *      skill / fatigue / state / activeOrders / dishesDone / seq；§2.1 形状）；
 *   ② GAME.state.sim2.emp3.dayStats[day][storeId]（当日累计：cookSumMin/cookN、
 *      fulfilSumMin/fulfilN、slowOrders、restShifts、avgFatigue、lostByWait；§2.1 形状，
 *      另兼容 cookAvgMin / fulfilAvgMin 两个直接均值字段——见 EMP3-UI-SPLICE.md 遗留①）；
 *   ③ GAME.state.sim2.emp3.plans（店长计划：进行中计划的当前步骤文字；§2.4 形状）；
 *   ④ GAME.state.sim2.emp3.escalations（店长升级队列，供总部动态检查用；§2.1 形状）；
 *   ⑤ GAME.state.sim2.emp3.agg[storeId]（聚合店班次汇总，只有班次人数与平均疲劳，
 *      没有逐人状态；§2.7）。
 * 诚实口径（不许现编）：
 *   - 岗位个体没到之前（emp3 未就绪、某店无 staff 行），后厨卡整块不展示，门店
 *     详情页与旧版一字不差；绝不拿 store.staff 一个数字去估「几位厨师在做菜」。
 *   - 日统计没到之前，平均做菜时长、平均等出餐时长、超过 16 分钟的单数一律不展示，
 *     只展示 staff 里的实时状态（谁在做菜、谁在休息）。
 *   - 平均值只认日统计里的累计和（cookSumMin/cookN、fulfilSumMin/fulfilN）或直接
 *     均值字段；两个来源都没有就不展示，不拿别处数字冒充。
 *   - 「平均一道菜做多久」与「客人平均等了多久」是两个量：前者是动手做一道菜的
 *     时长（cookMin 均值），后者是从下单到能上菜的总时长（fulfilMin 均值，含等
 *     厨师空闲）。若日统计只给了一个均值字段（cookAvgMin，按 §3.4 它就是
 *     fulfilMin 均值），只展示「从下单到上菜平均多久」这一行，不把同一个数
 *     拆成两行冒充两个量。
 *   - 聚合店只有班次汇总：只写「今天班次共几人」一句汇总话，不许写「某位厨师」。
 *   - 店长在忙什么只写进行中计划的当前步骤文字；没有进行中计划时写当天刚忙完
 *     的上一步，再没有就写一句空态话（见下）。目标名、效用值一律不写。
 * 文案红线：界面只写游戏世界里的事（后厨几个人在做菜、谁在休息、今天一道菜
 *   平均做多久、店长现在在忙什么）；「技能分」「疲劳值」「派单分数」「效用」
 *   「阈值」「目标名」「Agent」「Tier」「事件」「模拟」「系数」一律不进界面。
 *   岗位只写岗位牌号（厨师 03 / 服务员 02 / 收银 01 / 店长），不编个人姓名；
 *   累了只写一句「手有点慢了」，不写疲劳数值；手快慢只写状态，不写技能分数。
 * 样式：复用 twin 现有卡片（miniCard glass / kvR），深蓝 + 金配色随整站走，
 *   不新增 CSS；本模块不新增任何按钮（只读卡片），不涉及 44px 按钮口径。
 * 拼入方式见文件末尾 EMP3_UI_SPLICE（集成组执行，本文件不改 twin.html）。
 * 代码风格：var + 全局函数声明，跨模块一律 typeof 守卫（与 cust2-ui.js 同款）。
 */

var EMP3_UI_READY = false; /* 就绪旗：var 不提升，守卫只认它 */

/* 岗位顺序：店长先行，其次厨师、服务员、收银（与 §2.2 生成配比的展示顺序一致） */
var EMP3UI_ROLE_ORDER = ['manager', 'chef', 'server', 'cashier'];
var EMP3UI_ROLE_LABEL = { manager: '店长', chef: '厨师', server: '服务员', cashier: '收银' };
/* 状态词（只写状态，不写数值）：state 取值见 §2.1（idle / cooking / serving /
 * cashiering / resting） */
var EMP3UI_STATE_LABEL = { idle: '在等单', cooking: '在做菜', serving: '在上菜', cashiering: '在收银', resting: '在休息' };
/* 出餐慢线：超过 16 分钟的单才计数（与 CUST_IMPACT_SLOW_COOK_MIN 同值，展示用） */
var EMP3UI_SLOW_MIN = 16;
/* 「手有点慢了」的措辞线：只用于挑一句措辞，不展示数值；与 emp3.js 的
 * EMP3_REST_AT（70）同值——模拟组改轮休阈值时本处须同步核对（见 EMP3-UI-SPLICE.md 遗留②） */
var EMP3UI_TIRED_FATIGUE = 70;

/* ================= 小工具 ================= */
function _e3uEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _e3uNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _e3uDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _e3uDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time && typeof GAME.state.time.day === 'number') return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function _e3uStoreList() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.stores) return GAME.state.stores.list || []; } catch (e) {}
  try { if (typeof BIZ !== 'undefined' && BIZ && Array.isArray(BIZ.storesX)) return BIZ.storesX; } catch (e) {}
  return [];
}
function _e3uStoreById(id) {
  var l = _e3uStoreList();
  for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i];
  return null;
}
/* 员工域（阶段 3）：GAME.state.sim2.emp3，没有返回 null */
function _e3uEmp3() {
  try {
    if (typeof GAME === 'undefined' || !GAME || !GAME.state || !GAME.state.sim2) return null;
    return GAME.state.sim2.emp3 || null;
  } catch (e) { return null; }
}
function _e3uRowById(obj, id) {
  if (!obj || id == null) return null;
  if (obj[id]) return obj[id];
  if (obj[String(id)]) return obj[String(id)];
  return null;
}
/* 某店岗位个体：sim2.emp3.staff[storeId]，没有返回 null（不是 []——缺失与空店要分清） */
function _e3uStaff(storeId) {
  var e3 = _e3uEmp3();
  if (!e3 || !e3.staff) return null;
  var row = _e3uRowById(e3.staff, storeId);
  return (Array.isArray(row) && row.length) ? row : null;
}
/* 某店当日统计：sim2.emp3.dayStats[day][storeId]，没有返回 null */
function _e3uStoreDay(storeId, day) {
  var e3 = _e3uEmp3();
  if (!e3 || !e3.dayStats) return null;
  var ds = e3.dayStats[day == null ? _e3uDay() : day];
  if (!ds) ds = e3.dayStats[String(day == null ? _e3uDay() : day)];
  if (!ds) return null;
  return _e3uRowById(ds, storeId);
}
/* 店长计划：sim2.emp3.plans，没有返回 [] */
function _e3uPlans() {
  var e3 = _e3uEmp3();
  if (!e3 || !Array.isArray(e3.plans)) return [];
  return e3.plans;
}
/* 升级队列：sim2.emp3.escalations，没有返回 [] */
function _e3uEscalations() {
  var e3 = _e3uEmp3();
  if (!e3 || !Array.isArray(e3.escalations)) return [];
  return e3.escalations;
}
/* 聚合店班次汇总：sim2.emp3.agg[storeId]，没有返回 null */
function _e3uAgg(storeId) {
  var e3 = _e3uEmp3();
  if (!e3 || !e3.agg) return null;
  return _e3uRowById(e3.agg, storeId);
}
/* 步骤文字：steps 条目可能是字符串，也可能是 {text}/{stepText}/{step} 对象 */
function _e3uStepText(step) {
  if (step == null) return '';
  if (typeof step === 'string') return step;
  if (typeof step === 'object') return step.text || step.stepText || step.step || '';
  return '';
}
/* 岗位牌号：只用数据里的 name（「厨师 03」「店长」）；没有 name 时用岗位 + 序号拼一个
 * 牌号，不编人名 */
function _e3uBadge(e) {
  if (!e) return '';
  if (e.name) return String(e.name);
  var label = EMP3UI_ROLE_LABEL[e.role] || '店员';
  return label + ' ' + String(e.seq == null ? '' : ('0' + (e.seq + 1)).slice(-2));
}
/* 一位员工的状态词：只写状态，不写技能分与疲劳值 */
function _e3uStateWord(e) {
  if (!e) return '';
  if (e.role === 'manager' && e.state === 'idle') return '在店里';
  return EMP3UI_STATE_LABEL[e.state] || '在店里';
}
/* 平均值（1 位小数）：优先累计和相除，其次直接均值字段；都缺返回 null（不瞎编） */
function _e3uAvg(ds, sumKey, nKey, avgKey) {
  if (!ds) return null;
  var sum = _e3uNum(ds[sumKey]), n = _e3uNum(ds[nKey]);
  if (sum != null && n != null && n > 0) return Math.round(sum / n * 10) / 10;
  var avg = _e3uNum(ds[avgKey]);
  return avg != null ? Math.round(avg * 10) / 10 : null;
}

/* ================= 适配层：读数（只读，不写状态） ================= */
/* 单店今日后厨全貌：实时状态只认 staff；平均数只认日统计；缺失的项保持 null */
function emp3StoreKitchen(store) {
  var day = _e3uDay();
  var staff = store ? _e3uStaff(store.id) : null;
  var ds = store ? _e3uStoreDay(store.id, day) : null;
  var agg = (!staff && store) ? _e3uAgg(store.id) : null;
  var out = {
    day: day, hasStaff: !!staff, hasDayStats: !!ds, isAgg: !!agg,
    chefsCooking: 0, chefsResting: 0, chefsTotal: 0, serversTotal: 0, cashiersTotal: 0,
    people: [], cookAvgMin: null, fulfilAvgMin: null, slowOrders: null, restShifts: null,
    mgrPlan: null, mgrStep: '', mgrPrevStep: '',
  };
  if (agg && !staff) {
    out.aggStaff = _e3uNum(agg.staff);
    out.aggAvgFatigue = _e3uNum(agg.avgFatigue);
    return out;
  }
  if (!staff) return out;
  /* 岗位个体按店长、厨师、服务员、收银排，组内按 seq */
  var sorted = staff.slice().sort(function (a, b) {
    var ra = EMP3UI_ROLE_ORDER.indexOf(a.role); if (ra < 0) ra = 99;
    var rb = EMP3UI_ROLE_ORDER.indexOf(b.role); if (rb < 0) rb = 99;
    if (ra !== rb) return ra - rb;
    return (a.seq || 0) - (b.seq || 0);
  });
  for (var i = 0; i < sorted.length; i++) {
    var e = sorted[i];
    if (!e) continue;
    if (e.role === 'chef') {
      out.chefsTotal++;
      if (e.state === 'cooking') out.chefsCooking++;
      if (e.state === 'resting') out.chefsResting++;
    } else if (e.role === 'server') out.serversTotal++;
    else if (e.role === 'cashier') out.cashiersTotal++;
    out.people.push(e);
  }
  if (ds) {
    /* 做菜均值与等出餐均值是两个量，分开读；cookAvgMin 按 §3.4 本身就是 fulfilMin
     * 均值，只把它当等出餐均值用，不把它同时当做菜均值 */
    out.cookAvgMin = _e3uAvg(ds, 'cookSumMin', 'cookN', null);
    out.fulfilAvgMin = _e3uAvg(ds, 'fulfilSumMin', 'fulfilN', 'fulfilAvgMin');
    if (out.fulfilAvgMin == null) out.fulfilAvgMin = _e3uAvg(ds, null, null, 'cookAvgMin');
    out.slowOrders = _e3uNum(ds.slowOrders);
    out.restShifts = _e3uNum(ds.restShifts);
  }
  /* 店长在忙什么：本店进行中计划的当前步骤；没有进行中计划时看今天刚忙完的上一步 */
  var plans = _e3uPlans();
  var active = null, doneToday = null;
  for (var j = 0; j < plans.length; j++) {
    var p = plans[j];
    if (!p || p.storeId !== store.id) continue;
    if (p.status === '进行中') { active = p; break; }
    if (p.status === '已完成' && p.created === day) doneToday = p;
  }
  if (active) {
    out.mgrPlan = active;
    out.mgrStep = _e3uStepText(active.steps ? active.steps[active.ix || 0] : '');
    if ((active.ix || 0) > 0) out.mgrPrevStep = _e3uStepText(active.steps[active.ix - 1]);
  } else if (doneToday) {
    var steps = doneToday.steps || [];
    out.mgrPlan = doneToday;
    out.mgrPrevStep = _e3uStepText(steps[steps.length - 1]);
  }
  return out;
}
/* 一位员工的行话：牌号 + 状态词 + 今天做了几单；做菜做到累了多一句「手有点慢了」
 *（只写措辞，不写疲劳数值与技能分数） */
function emp3PersonLine(e) {
  if (!e) return '';
  var line = _e3uEsc(_e3uBadge(e)) + ' · ' + _e3uStateWord(e);
  var done = _e3uNum(e.dishesDone);
  if (done != null && done > 0) line += ' · 今天做了 ' + done + ' 单';
  var fatigue = _e3uNum(e.fatigue);
  if (e.role === 'chef' && e.state === 'cooking' && fatigue != null && fatigue >= EMP3UI_TIRED_FATIGUE) {
    line += '，手有点慢了';
  }
  if (e.role === 'chef' && e.state === 'resting' && done != null && done > 0) {
    line += '，歇一会儿再上';
  }
  /* 新人上手期（v2.76）：到岗头 7 天明说还在上手，手脚比熟手慢些 */
  var hireDay = _e3uNum(e.hireDay);
  if (hireDay != null) {
    var age = _e3uDay() - hireDay;
    if (age >= 0 && age < 7) line += ' · 刚到岗第 ' + (age + 1) + ' 天，还在上手';
  }
  return line;
}
/* 一条 emp.act 步骤的游戏世界措辞（纯函数，只取步骤文字）：供门店详情店长行用；
 * 按规格 §5.2，步骤本身不进总部动态（防刷屏），本函数不发动态 */
function emp3ActText(plan, ix) {
  if (!plan || !plan.steps) return '';
  var i = (typeof ix === 'number') ? ix : (plan.ix || 0);
  return _e3uStepText(plan.steps[i]);
}
/* 店长升级的一句话（纯函数）：「XX 店店长请区域经理来店里看看」（规格 §5.2 原句） */
function emp3EscalateText(storeName) {
  return (storeName || '这家店') + '店长请区域经理来店里看看';
}

/* 总部动态检查（供模拟组在整点处调用，见 EMP3-UI-SPLICE.md §3）：扫描当日
 * sim2.emp3.escalations，返回 [{storeId, storeName, dept, actor, text, kind}]；
 * 同一家店同一天只返回一次（模块内 seen 去重，不写游戏状态）；没有升级返回 [] */
var _e3uSeenEscalate = {};
function emp3EscalationFeedCheck(day) {
  day = (typeof day === 'number') ? day : _e3uDay();
  var out = [];
  var list = _e3uEscalations();
  for (var k in _e3uSeenEscalate) {
    var kd = parseInt(String(k).split(':')[0], 10);
    if (!isNaN(kd) && kd < day - 7) delete _e3uSeenEscalate[k];
  }
  for (var i = 0; i < list.length; i++) {
    var esc = list[i];
    if (!esc || esc.day !== day) continue;
    var key = day + ':' + esc.storeId;
    if (_e3uSeenEscalate[key]) continue;
    _e3uSeenEscalate[key] = 1;
    var s = _e3uStoreById(esc.storeId);
    var name = (s && s.name) || ('门店' + esc.storeId);
    out.push({ storeId: esc.storeId, storeName: name, dept: '运营管理中心', actor: name, text: '店长请区域经理来店里看看', kind: '经营' });
  }
  return out;
}

/* ================= 渲染：门店详情页 · 今天后厨卡（规格 §5.1） =================
 * 集成组在 twin.html storeDetail 里插入（见文末 EMP3_UI_SPLICE）；
 * emp3 未就绪、某店无岗位个体时返回 ''（卡片不出，页面与旧版一字不差）；
 * 没开业 / 停业整顿的店不展示后厨行，只写「这家店今天没开门」。 */
function emp3StoreKitchenHTML(store) {
  if (!store) return '';
  var closed = (store.status || '营业中') !== '营业中';
  var head = '<div class="miniCard glass" style="margin-bottom:12px"><h4>今天后厨</h4>';
  if (closed) {
    return head + '<div style="font-size:12.5px;color:var(--mut);font-weight:700">这家店今天没开门。</div></div>';
  }
  var t = emp3StoreKitchen(store);
  if (!t.hasStaff && !t.isAgg) return '';
  var h = head;
  var od = store.openDay || store._openDay || store.openedDay;
  var firstDay = (typeof od === 'number' && od === t.day);
  if (firstDay) h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;padding:2px 0 6px">开业第一天，后厨还在磨合。</div>';
  /* 聚合店：只有班次汇总，没有逐人状态，只写一句汇总话 */
  if (t.isAgg) {
    var aggLine = '今天班次正常';
    if (t.aggStaff != null) aggLine = '今天班次共 ' + t.aggStaff + ' 人';
    if (t.aggAvgFatigue != null && t.aggAvgFatigue >= EMP3UI_TIRED_FATIGUE) aggLine += '，大家今天都挺累的';
    h += '<div class="kvR"><span>班次</span><b>' + aggLine + '</b></div>';
    return h + '</div>';
  }
  /* 后厨现在：几位厨师在做菜、几位在休息 */
  var kitchenLine = t.chefsCooking + ' 位厨师在做菜';
  if (t.chefsResting > 0) kitchenLine += '，' + t.chefsResting + ' 位在休息';
  else if (t.chefsTotal > t.chefsCooking) kitchenLine += '，其余的在等单';
  h += '<div class="kvR"><span>后厨现在</span><b>' + kitchenLine + '</b></div>';
  /* 今天平均：做一道菜多久、从下单到上菜多久（只有日统计在才展示） */
  if (t.cookAvgMin != null) h += '<div class="kvR"><span>今天一道菜平均做多久</span><b>' + t.cookAvgMin + ' 分钟</b></div>';
  if (t.fulfilAvgMin != null && t.fulfilAvgMin !== t.cookAvgMin) h += '<div class="kvR"><span>从下单到上菜平均多久</span><b>' + t.fulfilAvgMin + ' 分钟</b></div>';
  else if (t.fulfilAvgMin != null && t.cookAvgMin == null) h += '<div class="kvR"><span>从下单到上菜平均多久</span><b>' + t.fulfilAvgMin + ' 分钟</b></div>';
  /* 超过 16 分钟的单有几单（只有日统计在才展示） */
  if (t.slowOrders != null) {
    h += '<div class="kvR"><span>出餐超过 16 分钟的单</span><b>' + (t.slowOrders > 0 ? ('今天有 ' + t.slowOrders + ' 单') : '今天一单都没有') + '</b></div>';
  }
  /* 岗位行：每位厨师 / 服务员 / 收银的牌号与当前状态（不展示技能分、疲劳值） */
  if (t.people.length) {
    var rows = t.people.map(function (e) { return emp3PersonLine(e); }).filter(function (x) { return !!x; });
    if (rows.length) {
      h += '<div style="font-size:12.5px;color:#DCE9F7;font-weight:700;line-height:1.9;padding-top:4px">' + rows.join('<br>') + '</div>';
    }
  }
  /* 店长行：店长现在在忙什么（只写当前步骤文字，不写目标名、效用值） */
  var mgrLine = '';
  if (t.mgrStep) {
    mgrLine = '店长现在在忙：' + _e3uEsc(t.mgrStep);
    if (t.mgrPrevStep) mgrLine += '；刚才忙完：' + _e3uEsc(t.mgrPrevStep);
  } else if (t.mgrPrevStep) {
    mgrLine = '店长今天刚忙完：' + _e3uEsc(t.mgrPrevStep);
  } else {
    mgrLine = '店长在店里转着，看哪儿需要搭把手。';
  }
  h += '<div class="kvR" style="margin-top:6px"><span>店长在忙什么</span><b>' + mgrLine + '</b></div>';
  /* 缺人招聘（v2.76）：有人走后位置空着，发布招聘补人；人齐且没
   * 在招时整段不出，开局页面与旧版一字不差。 */
  h += emp3RecruitHTML(store);
  return h + '</div>';
}

/* ================= 缺人招聘（v2.76）：单店详情后厨卡内 =================
 * 只读总览拼界面，按钮走 GAME.mut.recruit 的真实动作（集成组在
 * 插入后厨卡后调 EMP3UI.recruitBind(B, s, 重渲染回调)）。
 * 文案只写游戏世界里的事：缺几个人、发布费多少、等几天、候选人
 * 手艺与期望月薪、录用要付多少、新人头几天还在上手。 */
function _e3uRecruitOverview(storeId) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.recruitOverview === 'function')
      return GAME.sel.recruitOverview(storeId);
  } catch (e) {}
  try { if (typeof emp3RecruitOverview === 'function') return emp3RecruitOverview(storeId); } catch (e2) {}
  return null;
}
function _e3uMoney(n) { return '¥' + Math.round(n || 0).toLocaleString(); }
function emp3RecruitHTML(store) {
  if (!store) return '';
  var o = _e3uRecruitOverview(store.id);
  if (!o || (!o.gap && !o.posting)) return '';
  var note = 'font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.8';
  var h = '<div style="border-top:1px solid var(--line);margin-top:8px;padding-top:8px">' +
    '<div style="font-size:13px;font-weight:900;color:#F5C66B">店里缺人</div>';
  if (o.gap) {
    var roles = o.vacancies.map(function (v) { return v.roleName; }).join('、');
    h += '<div style="' + note + '">现在在岗 ' + o.onDuty + ' 人，满员 ' + o.staffN +
      ' 人，缺 ' + o.gap + ' 人（' + _e3uEsc(roles) + '）。人手不够，忙时出餐和招呼客人都吃紧，' +
      '在岗的人顶班也更累。位置不会自己来人，要发布招聘补。</div>';
    if (o.overtimeNote) {
      h += '<div style="' + note + '">' + _e3uEsc(o.overtimeNote) + '</div>';
    }
  }
  var p = o.posting;
  if (!p && o.gap) {
    h += '<div style="display:flex;gap:8px;margin-top:8px;flex-wrap:wrap;align-items:center">' +
      '<button class="actBtn" data-recruit-act="publish" data-recruit-store="' + _e3uEsc(store.id) +
      '">发布招聘（发布费 ' + _e3uMoney(o.feeYuan) + '）</button>' +
      '<span style="' + note + '">发布后约 ' + o.waitDays + ' 天候选人到店，到时再挑人录用。</span></div>';
  } else if (p && p.status === 'waiting') {
    h += '<div style="' + note + '">招聘已发布（发布费 ' + _e3uMoney(p.feeYuan) +
      ' 已付），候选人约 ' + _e3uDateTxt(p.arriveDay) + ' 到店，到时回这家店挑人。</div>';
  } else if (p && p.status === 'arrived') {
    h += '<div style="' + note + '">候选人到店了。录用要付入职培训费（约期望月薪一半），' +
      '新人到岗头 ' + o.rampDays + ' 天还在上手，手脚比熟手慢些，之后就跟上来了。' +
      '不录用的点放弃，发布费不退；等满 7 天没定下来，人就去别家了。</div>';
    p.candidates.forEach(function (c) {
      h += '<div class="kvR"><span>' + _e3uEsc(c.name) + '（应聘' + _e3uEsc(c.roleName) + '）</span><b>手艺 ' +
        c.skill + ' 分 · 干过 ' + c.expYears + ' 年 · 期望月薪 ' + _e3uMoney(c.salaryYuan) + '</b></div>' +
        '<div style="display:flex;gap:8px;margin:4px 0 8px;flex-wrap:wrap">' +
        '<button class="actBtn" data-recruit-act="hire" data-recruit-store="' + _e3uEsc(store.id) +
        '" data-recruit-id="' + _e3uEsc(c.id) + '">录用' + _e3uEsc(c.name) +
        '（入职培训费 ' + _e3uMoney(c.trainFeeYuan) + '）</button>' +
        '<button class="actBtn" data-recruit-act="abandon" data-recruit-store="' + _e3uEsc(store.id) +
        '" data-recruit-id="' + _e3uEsc(c.id) + '">不录用</button></div>';
    });
  }
  if (o.log && o.log.length) {
    h += o.log.slice(-2).map(function (n) {
      return '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.7">' +
        _e3uEsc(n.text) + '</div>';
    }).join('');
  }
  return h + '</div>';
}
function emp3RecruitBind(B, store, after) {
  if (!B || !B.querySelectorAll) return;
  var mut = null;
  try { mut = GAME.mut.recruit; } catch (e) {}
  if (!mut) return;
  function done(r, okText) {
    try {
      if (typeof toastMsg === 'function')
        toastMsg(r && r.ok ? okText : ((r && r.reason) || '没办成。'));
    } catch (e) {}
    if (typeof after === 'function') after();
  }
  B.querySelectorAll('[data-recruit-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.getAttribute('data-recruit-act');
      var sid = b.getAttribute('data-recruit-store');
      var storeId = (store && String(store.id) === String(sid)) ? store.id : sid;
      var id = b.getAttribute('data-recruit-id');
      if (act === 'publish') {
        var r1 = mut.publish(storeId);
        done(r1, r1 && r1.ok ? '✔ 招聘发布了，候选人约 ' + _e3uDateTxt(r1.arriveDay) + ' 到店。' : '没办成。');
      } else if (act === 'hire') {
        var r2 = mut.hire(storeId, id);
        done(r2, r2 && r2.ok ? '✔ ' + r2.emp.name + ' 录用了，今天到岗，头 ' + r2.rampDays + ' 天还在上手。' : '没办成。');
      } else if (act === 'abandon') {
        done(mut.abandon(storeId, id), '✔ 这位不录用了。');
      }
    });
  });
}

/* ================= 对外对象 ================= */
var EMP3UI = {
  storeKitchen: emp3StoreKitchen, personLine: emp3PersonLine, actText: emp3ActText,
  escalateText: emp3EscalateText, escalationFeedCheck: emp3EscalationFeedCheck,
  storeKitchenHTML: emp3StoreKitchenHTML,
  recruitHTML: emp3RecruitHTML, recruitBind: emp3RecruitBind,
};
EMP3_UI_READY = true;

/* ================= 拼入点（集成组照此执行，不改本文件） =================
 * EMP3_UI_SPLICE = {
 *   js: 'sandbox/employee/emp3-ui.js 拼在 employee/emp3.js 之后、sim.js 之前
 *     （本文件只读 sim2.emp3，不依赖 EMP3 本体的函数，只读它的状态形状；
 *     但为防 emp3.js 未拼入时卡片恒为空，拼入顺序仍定在 emp3.js 之后）。
 *     build-twin.mjs 加一条（注意 AGENTS.md 2026-12-10 教训：前一区块的 end
 *     标记就是后一区块的 start 标记，改 end 时须同步改前一区块）：
 *     { file: "sandbox/employee/emp3-ui.js",
 *       start: "/* ================= 员工到店 · 界面层（sandbox/employee/emp3-ui.js 拼入，务必与源文件同步改） ================= *\/",
 *       end: "/* ================= 七系统 · acquire/acquire.js（sandbox/acquire/acquire.js 拼入，务必与源文件同步改） ================= *\/" }，
 *     具体落在哪两个区块之间，由集成组按 EMP3-SPLICE.md 的拼入顺序定（emp3-ui.js
 *     紧跟 emp3.js 之后）；若 emp3.js 区块尚未建，先把本文件拼在 cust2.js 区块
 *     之后，emp3.js 落地后再挪到它后面——顺序只影响卡片亮起时机，不影响页面。
 *     拼入时连同文件顶部常量块一起带上（AGENTS.md 拼接规矩）。',
 *   storeDetail: 'twin.html storeDetail() 里，在 CUST2UI.storeFlowHTML 插入块之后加：
 *     if (typeof EMP3UI !== "undefined" && EMP3UI.storeKitchenHTML) { try {
 *       var _e3Html = EMP3UI.storeKitchenHTML(s);
 *       if (_e3Html) { var _e3d = document.createElement("div"); _e3d.innerHTML = _e3Html;
 *         var _g2 = B.querySelector(".grid2");
 *         if (_g2) B.insertBefore(_e3d, _g2); else B.appendChild(_e3d); } } catch (e) {} }
 *     卡片落在「今天店里的客人」卡之后、「近 14 天营收 / 菜单」两栏之前；
 *     emp3 未就绪时 storeKitchenHTML 返回 ""，页面与旧版一字不差。
 *     v2.76 缺人招聘区在后厨卡内（有人走、缺口未补时才出）：插入后
 *     另调 EMP3UI.recruitBind(B, s, () => storeDetail(B, s)) 绑按钮，
 *     动作走 GAME.mut.recruit（emp3.js 守卫注册）。',
 *   feed: '总部动态不在界面层发：模拟组在整点处（建议 18:00，见 EMP3-UI-SPLICE.md
 *     §3）调 EMP3UI.escalationFeedCheck(SIM.day)，对返回的每家店用现有
 *     SIM.data.feed 通道发一条（dept "运营管理中心"、actor 店名、
 *     text "店长请区域经理来店里看看"、kind "经营"）；返回 [] 时不发。
 *     区域经理计划完成沿用 life.js advancePlans 现有的两条 feedAdd，不另发；
 *     店长每小时的步骤、厨师轮休、慢单都不发动态（规格 §5.2）。',
 * };
 * 遗留（界面组已按规格写死、须模拟组 / 集成组确认）：
 *   ① 日统计均值字段：规格 §2.1 的 dayStats 形状只列了 cookSumMin/cookN 与
 *      fulfilSumMin/fulfilN，本模块优先用累计和相除；同时兼容 cookAvgMin /
 *      fulfilAvgMin 两个直接均值字段（按 §3.4，cookAvgMin 本身就是 fulfilMin
 *      均值，只当等出餐均值用）。若模拟组只给累计和、只给直接均值、或两个都给，
 *      本卡都能正确展示；两个都没有就不展示平均数。
 *   ② 「手有点慢了」的措辞线 70 与 emp3.js 的 EMP3_REST_AT 同值：本模块只用它
 *      挑一句措辞，不展示数值；模拟组改轮休阈值时须同步核对本处。
 *   ③ 「今天店里最忙的时候是哪一步」：日统计里没有忙时标记，本卡用「店长现在
 *      在忙的步骤 + 刚才忙完的上一步」呈现；模拟组若在 dayStats 里补忙时步骤
 *      字段，本卡可直接读来展示。
 *   ④ GAME.sel.emp3* 四个薄代理（规格 §1.2，store.js：emp3Count / emp3AvgFatigue /
 *      emp3CookAvgMin / emp3QueueWait）：本模块直接读 sim2.emp3 状态（与代理同源），
 *      未依赖这四个代理；代理落地后数值一致，无须改界面。
 *   ⑤ 店长计划的存放：店长计划在 sim2.emp3.plans、区域经理计划在 LIFE.plans，
 *      本卡只读前者；区域经理计划的步骤不进门店详情页（规格 §5.3：事件链本身
 *      不上界面，只展示完成时的结论——结论已由 life.js 的 feedAdd 发总部动态）。
 */

/* ================= 人才深化界面（v2.45）：管培生 / 内部竞聘 / 员工持股 =================
 * 接进现有员工/人才页面：集成组在人力资源中心页签里插入
 * EMP3UI.talentDeepHTML() 并调 EMP3UI.talentDeepBind(B, 重渲染回调)。
 * 只读总览拼卡片，按钮走 GAME.mut.talentDeep 的真实动作；文案只写
 * 谁、多少钱、几天、什么影响。没有数据时写空态话，不编数字。 */
function _e3uTdOverview() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.talentDeepOverview === 'function')
      return GAME.sel.talentDeepOverview();
  } catch (e) {}
  try { if (typeof talentDeepOverview === 'function') return talentDeepOverview(); } catch (e2) {}
  return null;
}
function _e3uTdMoney(n) { return '¥' + Math.round(n || 0).toLocaleString(); }
function _e3uTdDeptOptions() {
  var out = [];
  try {
    if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS))
      out = DEPTS.map(function (d) { return '<option value="' + _e3uEsc(d.id) + '">' + _e3uEsc(d.name) + '</option>'; });
  } catch (e) {}
  return out.join('');
}
function emp3TalentDeepHTML() {
  var o = _e3uTdOverview();
  if (!o) return '';
  var P = o.params || {};
  var tp = P.trainee || {}, vp = P.vacancy || {};
  var h = '';
  /* ---- 管培生 ---- */
  h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>管培生</h4>';
  if (!o.trainees.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.8">还没有管培生。招进来先去门店轮岗，再回总部轮岗，三段走完结业考核定级定岗，优秀的进晋升快车道。每人先付招聘与入职培训费 ' +
      _e3uTdMoney((tp.recruitYuan || 5000) + (tp.onboardYuan || 3000)) + '，轮岗期间每月培养费 ' + _e3uTdMoney(tp.monthlyTrainYuan || 1500) + '，月薪从现金的发薪里走。</div>';
  } else {
    h += '<div class="kvR"><span>在轮岗 / 已结业定岗 / 已流失</span><b>' + o.traineeActive + ' 人 / ' +
      o.traineeGraduated + ' 人 / ' + o.traineeLeft + ' 人' +
      (o.retentionRate != null ? ' · 留存率 ' + o.retentionRate + '%' : '') + '</b></div>';
    o.trainees.slice(-8).forEach(function (rec) {
      var rot = rec.rotations && rec.rotations[Math.min(rec.rotationIx, rec.rotations.length - 1)];
      var line = rec.status === '轮岗中'
        ? '正在' + (rot ? rot.label : '轮岗') + '，这一段到 ' + (rot ? _e3uDateTxt(rot.endDay) : '')
        : rec.status === '已结业定岗'
          ? '结业' + rec.grade + '，已定岗' + (rec.fastTrack ? '，在晋升快车道上' : '')
          : rec.status;
      h += '<div class="kvR"><span>' + _e3uEsc(rec.name) + '</span><b>' + _e3uEsc(line) +
        ' · 已花培养费 ' + _e3uTdMoney(rec.spentYuan) + '</b></div>';
    });
  }
  h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;align-items:center">' +
    '<select id="tdTraineeDept" style="background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px;font:inherit;font-size:12.5px">' + _e3uTdDeptOptions() + '</select>' +
    '<button class="actBtn" data-td-act="recruit3">招 3 名管培生（' + _e3uTdMoney(3 * ((tp.recruitYuan || 5000) + (tp.onboardYuan || 3000))) + '）</button>' +
    '<button class="actBtn" data-td-act="recruit5">招 5 名管培生（' + _e3uTdMoney(5 * ((tp.recruitYuan || 5000) + (tp.onboardYuan || 3000))) + '）</button></div></div>';
  /* ---- 内部竞聘 ---- */
  h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>内部竞聘</h4>';
  if (!o.vacancies.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.8">岗位空出来时，先让内部员工报名竞聘：按能力、绩效、资历和培训经历评分，胜出者调岗涨薪，原岗位空出来再补。从外面招人要付猎头费和培训费，内部上岗只花评审交接费 ' +
      _e3uTdMoney(vp.internalCostYuan || 2000) + '，省下的钱明算账。</div>';
  } else {
    o.vacancies.slice(0, 6).forEach(function (vac) {
      var line = vac.status;
      if (vac.status === '报名中') line = vac.applicants.length + ' 人已报名，报名到 ' + _e3uDateTxt(vac.deadlineDay);
      else if (vac.winnerName) line = vac.winnerName + ' 已上岗' +
        (vac.savedYuan != null && vac.savedYuan > 0 ? '，比外招省 ' + _e3uTdMoney(vac.savedYuan) : '');
      h += '<div class="kvR"><span>' + _e3uEsc(vac.deptName) + ' · ' + _e3uEsc(vac.pos) + '（' + _e3uEsc(vac.level) +
        '，月薪 ' + _e3uTdMoney(vac.salaryYuan) + '）</span><b>' + _e3uEsc(line) +
        ' · 外招约 ' + _e3uTdMoney(vac.externalCostYuan) + '</b></div>';
      vac.applicants.slice(0, 5).forEach(function (a) {
        h += '<div class="kvR"><span style="padding-left:14px">' + _e3uEsc(a.name) + '（' + _e3uEsc(a.fromDeptName) +
          ' · ' + _e3uEsc(a.fromPos) + '）</span><b>竞聘评分 ' + a.score + ' 分' +
          (a.result ? ' · ' + _e3uEsc(a.result) + (a.comforted ? '，已安抚' : '') : '') + '</b></div>';
      });
      var btns = '';
      if (vac.status === '报名中' || vac.status === '待评审')
        btns += '<button class="actBtn" data-td-act="closeVac" data-td-id="' + _e3uEsc(vac.id) + '">现在评审定人</button>';
      if (vac.applicants.some(function (a) { return a.result === '落选' && !a.comforted; }))
        btns += '<button class="actBtn" data-td-act="comfort" data-td-id="' + _e3uEsc(vac.id) + '">安抚落选者</button>';
      if (vac.status === '报名中' || vac.status === '无人报名')
        btns += '<button class="actBtn" data-td-act="external" data-td-id="' + _e3uEsc(vac.id) + '">改走外部招聘（' + _e3uTdMoney(vac.externalCostYuan) + '）</button>';
      if (btns) h += '<div style="display:flex;gap:8px;margin:4px 0 8px;flex-wrap:wrap">' + btns + '</div>';
    });
  }
  h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;align-items:center">' +
    '<select id="tdVacDept" style="background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px;font:inherit;font-size:12.5px">' + _e3uTdDeptOptions() + '</select>' +
    '<input id="tdVacPos" placeholder="岗位名称，如 运营主管" style="background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px 10px;font:inherit;font-size:12.5px">' +
    '<input id="tdVacSalary" type="number" placeholder="月薪" style="width:110px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px 10px;font:inherit;font-size:12.5px">' +
    '<button class="actBtn" data-td-act="postVac">发布内部竞聘</button></div></div>';
  /* ---- 股权激励与员工持股 ---- */
  h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>员工持股</h4>';
  if (!o.esop.reachable || !o.esop.grants.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.8">还没有员工拿到期权。先设立期权池、把期权授予核心员工，归属到期、行权、分红和离职回购都会在这里办。</div>';
  } else {
    h += '<div class="kvR"><span>期权池 / 员工已行权持股</span><b>' + o.esop.poolPct + '% / ' + o.esop.employeePct + '%' +
      (o.esop.refPriceC != null ? ' · 公司每股估值约 ' + _e3uTdMoney(o.esop.refPriceC / 100) : '') + '</b></div>';
    o.esop.grants.forEach(function (g) {
      h += '<div class="kvR"><span>' + _e3uEsc(g.empName) + '（' + _e3uEsc(g.pos || '') + '）</span><b>' +
        '授予 ' + g.shares.toLocaleString() + ' 股 · 已归属 ' + g.vestedShares.toLocaleString() +
        ' 股 · 可行权 ' + g.exercisableShares.toLocaleString() + ' 股 · 手里持有 ' + g.sharesHeld.toLocaleString() + ' 股</b></div>';
      if (g.investedYuan || g.divNetYuan || g.buybackYuan) {
        h += '<div class="kvR"><span style="padding-left:14px">他自己的账</span><b>行权掏了 ' + _e3uTdMoney(g.investedYuan) +
          ' · 分红到账 ' + _e3uTdMoney(g.divNetYuan) + ' · 回购拿回 ' + _e3uTdMoney(g.buybackYuan) + '</b></div>';
      }
      if (g.adviceText) h += '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.7;padding-left:14px">' + _e3uEsc(g.adviceText) + '</div>';
      var btns2 = '';
      if (g.exercisableShares > 0)
        btns2 += '<button class="actBtn" data-td-act="exercise" data-td-id="' + _e3uEsc(g.id) + '">让他行权</button>';
      if (g.sharesHeld > 0 && !g.inRoster)
        btns2 += '<button class="actBtn" data-td-act="buyback" data-td-id="' + _e3uEsc(g.id) + '">离职回购结算</button>';
      if (btns2) h += '<div style="display:flex;gap:8px;margin:4px 0 8px;flex-wrap:wrap">' + btns2 + '</div>';
    });
    h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;align-items:center">' +
      '<input id="tdDivPool" type="number" placeholder="公司分红总额" style="width:160px;background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px 10px;font:inherit;font-size:12.5px">' +
      '<button class="actBtn" data-td-act="dividend">按持股分红到员工</button>' +
      '<span style="font-size:12px;color:var(--mut);font-weight:700">员工按已行权比例拿自己那份，代扣个税后到账。分红是大事：立了董事会先表决，退居二线要你亲手拍板；已记进公司应付的那份发放时账上会明说来历与去向。</span></div>';
  }
  h += '</div>';
  if (o.notices && o.notices.length) {
    h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>最近的人事消息</h4>' +
      o.notices.slice(0, 5).map(function (n) {
        return '<div class="kvR"><span>' + _e3uEsc(n.kind) + '</span><b>' + _e3uEsc(n.text) + '</b></div>';
      }).join('') + '</div>';
  }
  return h;
}
function emp3TalentDeepBind(B, after) {
  if (!B || !B.querySelectorAll) return;
  var mut = null;
  try { mut = GAME.mut.talentDeep; } catch (e) {}
  if (!mut) return;
  function val(id) {
    var el = B.querySelector ? B.querySelector('#' + id) : null;
    return el ? el.value : '';
  }
  function done(r, okText) {
    try {
      if (typeof toastMsg === 'function')
        toastMsg(r && r.ok ? okText : ((r && r.reason) || '没办成。'));
    } catch (e) {}
    if (typeof after === 'function') after();
  }
  B.querySelectorAll('[data-td-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.getAttribute('data-td-act'), id = b.getAttribute('data-td-id');
      if (act === 'recruit3' || act === 'recruit5') {
        var n = act === 'recruit3' ? 3 : 5;
        done(mut.recruitTrainees(n, { deptId: val('tdTraineeDept') || 'ops' }),
          '✔ ' + n + ' 名管培生已入职，先去门店轮岗。');
      } else if (act === 'postVac') {
        done(mut.postVacancy({
          deptId: val('tdVacDept') || 'ops', pos: val('tdVacPos'),
          salaryYuan: +val('tdVacSalary') || 0,
        }), '✔ 内部竞聘已发布，员工可以报名了。');
      } else if (act === 'closeVac') {
        var r1 = mut.closeVacancy(id);
        done(r1, r1 && r1.winner ? '✔ ' + r1.winner.name + ' 竞聘胜出，已上岗。' : '✔ 评审完了。');
      } else if (act === 'comfort') {
        done(mut.comfortLosers(id), '✔ 落选者都谈过话了，还给了培训名额。');
      } else if (act === 'external') {
        var r2 = mut.externalHire(id);
        done(r2, r2 && r2.emp ? '✔ ' + r2.emp.name + ' 已入职，进入试用期。' : '✔ 人招进来了。');
      } else if (act === 'exercise') {
        var r3 = mut.esopExercise(id);
        done(r3, r3 && r3.ok ? '✔ 已行权 ' + r3.shares.toLocaleString() + ' 股，行权款进了公司现金。' : '没办成。');
      } else if (act === 'buyback') {
        var r4 = mut.esopBuyback(id);
        done(r4, r4 && r4.ok ? '✔ 回购结算完成，付了 ' + _e3uTdMoney(r4.amountYuan) + '。' : '没办成。');
      } else if (act === 'dividend') {
        var pool5 = +val('tdDivPool') || 0;
        /* 同日同总额只发一次（防连点重复发放）；亲手确认
         * 重试带同一把钥匙，被拦那次没记账、照常能发。 */
        var day5 = 0;
        try { day5 = GAME.state.time.day || 0; } catch (e5) {}
        var key5 = 'esopdiv-ui-' + pool5 + '-' + day5;
        var r5 = mut.esopDividend(pool5, { key: key5 });
        if (r5 && !r5.ok && r5.needFounderConfirm &&
            typeof confirm === 'function' &&
            confirm(r5.reason + '\n\n你确认亲手拍板发这笔持股分红吗？')) {
          r5 = mut.esopDividend(pool5, { key: key5, founderConfirmed: true });
        }
        done(r5, r5 && r5.ok
          ? '✔ 持股分红已发到员工手里，共 ' + _e3uTdMoney(r5.netYuan) + '（税后）。' +
            (r5.gateNote ? r5.gateNote : '')
          : '没办成。');
      }
    });
  });
}
try {
  if (typeof EMP3UI !== 'undefined' && EMP3UI) {
    EMP3UI.talentDeepHTML = emp3TalentDeepHTML;
    EMP3UI.talentDeepBind = emp3TalentDeepBind;
  }
} catch (e) {}

/* ================= 人力深化二期界面（v2.49）：薪酬带宽 / 绩效校准会 / 关键人才保留 =================
 * 接进现有员工/人才页面：集成组在人力资源中心页签里、talentDeepHTML
 * 之后插入 EMP3UI.hrV249HTML() 并调 EMP3UI.hrV249Bind(B, 重渲染回调)。
 * 只读总览拼卡片，按钮走 GAME.mut.hrV249 的真实动作；文案只写谁、
 * 多少钱、几天、什么影响。没有数据时写空态话，不编数字。 */
function _e3uHrOverview() {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.hrV249Overview === 'function')
      return GAME.sel.hrV249Overview();
  } catch (e) {}
  try { if (typeof hrV249Overview === 'function') return hrV249Overview(); } catch (e2) {}
  return null;
}
function emp3HrV249HTML() {
  var o = _e3uHrOverview();
  if (!o) return '';
  var h = '';
  var inp = 'background:rgba(18,40,68,.6);border:1px solid var(--line);border-radius:7px;color:#EAF2FB;padding:8px 10px;font:inherit;font-size:12.5px';
  var note = 'font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.8';
  /* ---- 薪酬带宽 ---- */
  var b = o.bands, t = b.totals;
  h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>薪酬带宽</h4>';
  if (!t.n) {
    h += '<div style="' + note + '">名册里还没有人，带宽先放着。</div>';
  } else {
    h += '<div style="' + note + '">' + (b.adopted
      ? '带宽已经定下。下面是每个人月薪落在哪儿：低于下限的容易被同行开价带走，超过上限的要么冻结、要么往回收。'
      : '下面是建议的带宽，还没定下。先看清谁的月薪低于下限、谁超过上限，觉得合适再采用，采用之前一分钱不动。') + '</div>';
    h += '<div class="kvR"><span>低于下限 / 带宽内 / 超过上限</span><b>' + t.below + ' 人 / ' + t.inBand + ' 人 / ' + t.above + ' 人</b></div>';
    h += '<div class="kvR"><span>低于下限的人补到下限</span><b>每月多花 ' + _e3uTdMoney(t.monthlyToMinYuan) + '</b></div>';
    h += '<div class="kvR"><span>按绩效建议调（绩效好的往中位靠）</span><b>每月多花 ' + _e3uTdMoney(t.monthlyToSuggestedYuan) + '</b></div>';
    if (t.above) h += '<div class="kvR"><span>超过上限的部分</span><b>每月多付 ' + _e3uTdMoney(t.aboveExcessMonthlyYuan) + '</b></div>';
    b.rows.forEach(function (r) {
      h += '<div class="kvR"><span>' + _e3uEsc(r.level) + '（' + r.n + ' 人）</span><b>下限 ' + _e3uTdMoney(r.band.min) +
        ' · 中位 ' + _e3uTdMoney(r.band.mid) + ' · 上限 ' + _e3uTdMoney(r.band.max) +
        ' — 低 ' + r.below + ' / 内 ' + r.inBand + ' / 超 ' + r.above + '</b></div>';
      r.belowList.slice(0, 3).forEach(function (x) {
        h += '<div class="kvR"><span style="padding-left:14px">' + _e3uEsc(x.name) + '（' + _e3uEsc(x.deptName) + ' · ' + _e3uEsc(x.pos) + '，绩效 ' + x.perf + ' 分）</span><b>月薪 ' +
          _e3uTdMoney(x.salary) + '，建议调到 ' + _e3uTdMoney(x.suggestedSalary) + '</b></div>';
      });
      r.aboveList.slice(0, 2).forEach(function (x) {
        h += '<div class="kvR"><span style="padding-left:14px">' + _e3uEsc(x.name) + '（' + _e3uEsc(x.deptName) + ' · ' + _e3uEsc(x.pos) + '，绩效 ' + x.perf + ' 分）</span><b>月薪 ' +
          _e3uTdMoney(x.salary) + '，超出上限 ' + _e3uTdMoney(x.excessYuan) + '</b></div>';
      });
    });
    if (o.adjustments.length) {
      var adj = o.adjustments[0];
      h += '<div class="kvR"><span>最近一次调薪（' + _e3uDateTxt(adj.day) + '）</span><b>' + adj.people + ' 人，每月' +
        (adj.monthlyDeltaYuan >= 0 ? '多花 ' : '少花 ') + _e3uTdMoney(Math.abs(adj.monthlyDeltaYuan)) + '</b></div>';
    }
    h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;align-items:center">';
    if (!b.adopted) h += '<button class="actBtn" data-hr-act="adoptBands">采用这套带宽</button>';
    else {
      h += '<input id="hrBudget" type="number" placeholder="每月最多多花（元）" style="width:190px;' + inp + '">' +
        '<button class="actBtn" data-hr-act="adjustSuggested">按建议批量调薪</button>' +
        '<button class="actBtn" data-hr-act="adjustMin">只补到下限</button>' +
        '<label style="font-size:12.5px;color:var(--mut);font-weight:700"><input id="hrTrim" type="checkbox"> 超上限的往回收</label>';
    }
    h += '</div><div style="' + note + '">调薪当月差额先从现金付，往后发薪按新月薪走；每月多花的钱超过你填的预算，整批拦下。</div>';
    h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;align-items:center">' +
      '<span style="font-size:12.5px;color:var(--mut);font-weight:700">自己定一个职级的带宽</span>' +
      '<select id="hrBandLevel" style="' + inp + '">' +
      b.rows.map(function (r) { return '<option value="' + _e3uEsc(r.level) + '">' + _e3uEsc(r.level) + '</option>'; }).join('') + '</select>' +
      '<input id="hrBandMin" type="number" placeholder="下限（元）" style="width:120px;' + inp + '">' +
      '<input id="hrBandMid" type="number" placeholder="中位（元）" style="width:120px;' + inp + '">' +
      '<input id="hrBandMax" type="number" placeholder="上限（元）" style="width:120px;' + inp + '">' +
      '<button class="actBtn" data-hr-act="setBand">定下这个职级的带宽</button></div>' +
      '<div style="' + note + '">下限要低于中位、中位要低于上限，下限至少 ¥3,000。定下之后，谁落在带宽外立刻重算，调薪仍要你另外点头。</div>';
  }
  h += '</div>';
  /* ---- 绩效校准会 ---- */
  var c = o.calibration;
  h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>绩效校准会</h4>';
  if (c.last) {
    h += '<div style="' + note + '">' + _e3uEsc(c.last.minutes) + '</div>';
    c.last.deptRows.slice(0, 6).forEach(function (r) {
      h += '<div class="kvR"><span>' + _e3uEsc(r.deptName) + '（' + r.n + ' 人）</span><b>平均 ' + r.avgBefore + ' 分校为 ' + r.avgAfter +
        ' 分 · A ' + r.distAfter.A + ' / B ' + r.distAfter.B + ' / C ' + r.distAfter.C + ' / D ' + r.distAfter.D + ' / E ' + r.distAfter.E + '</b></div>';
    });
    if (c.last.eligible.length)
      h += '<div class="kvR"><span>够格晋升考察</span><b>' + c.last.eligible.map(function (x) { return _e3uEsc(x.name); }).join('、') + '</b></div>';
  } else {
    h += '<div style="' + note + '">还没开过校准会。各部门打分有宽有严，坐到一起拉平，分数当场改到每个人头上，奖金和晋升考察都按校准后的分数算。</div>';
  }
  if (c.canHold) {
    h += '<div style="display:flex;gap:8px;margin-top:9px;flex-wrap:wrap;align-items:center">' +
      '<input id="hrBonusPool" type="number" placeholder="奖金池（元，可不填）" style="width:190px;' + inp + '">' +
      '<label style="font-size:12.5px;color:var(--mut);font-weight:700"><input id="hrForced" type="checkbox"> 强制分布排档</label>' +
      '<button class="actBtn" data-hr-act="calibrate">召开校准会（费用 ' + _e3uTdMoney(c.costEstimateYuan) + '）</button></div>' +
      '<div style="' + note + '">' + c.participants + ' 人参评，负责人半天耗在会上。A 档奖金半个月薪、B 档四分之一个月薪，从奖金池里发，池子不够等比缩。</div>';
  } else {
    h += '<div style="' + note + '">下一场校准会 ' + _e3uDateTxt(c.nextEligibleDay) + ' 才能开（一季度一次）。</div>';
  }
  h += '</div>';
  /* ---- 关键人才保留 ---- */
  h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>关键人才保留</h4>';
  o.poachPending.forEach(function (p) {
    h += '<div style="font-size:13px;font-weight:800;line-height:1.8;color:#F5C66B">同行开出月薪 ' + _e3uTdMoney(p.offerSalaryYuan) +
      ' 挖 ' + _e3uEsc(p.empName) + '（' + _e3uEsc(p.deptName) + ' · ' + _e3uEsc(p.pos) + '，现月薪 ' + _e3uTdMoney(p.salaryYuan) +
      '），' + _e3uDateTxt(p.deadlineDay) + ' 前要给个说法' + (p.hasPlan ? '。他有保留包在身，逾期不理也不会走，但心里会有疙瘩。' : '，逾期不理人就走了。') + '</div>' +
      '<div style="display:flex;gap:8px;margin:4px 0 8px;flex-wrap:wrap">' +
      '<button class="actBtn" data-hr-act="poachMatch" data-hr-id="' + _e3uEsc(p.id) + '">月薪跟涨到 ' + _e3uTdMoney(p.offerSalaryYuan) + '</button>' +
      '<button class="actBtn" data-hr-act="poachBonus" data-hr-id="' + _e3uEsc(p.id) + '">发安抚奖金 ' + _e3uTdMoney(p.salaryYuan) + '</button>' +
      '<button class="actBtn" data-hr-act="poachTalk" data-hr-id="' + _e3uEsc(p.id) + '">亲自面谈挽留</button>' +
      '<button class="actBtn" data-hr-act="poachLetGo" data-hr-id="' + _e3uEsc(p.id) + '">放人走</button></div>';
  });
  if (!o.keyTalent.length) {
    h += '<div style="' + note + '">眼下没有特别要留的人。</div>';
  } else {
    h += '<div style="' + note + '">这些人走了最伤：绩效高、岗位只有他一个人会、或者部门里没人能接他的班。保留包是分期兑现的留任奖金加按月付的竞业补偿，再给一次培训名额，待满才拿全，提前走要退一半已兑现的。</div>';
    o.keyTalent.slice(0, 6).forEach(function (k) {
      h += '<div class="kvR"><span>' + _e3uEsc(k.name) + '（' + _e3uEsc(k.deptName) + ' · ' + _e3uEsc(k.pos) + ' · ' + _e3uEsc(k.level) +
        '，月薪 ' + _e3uTdMoney(k.salary) + '）</span><b>离职风险约 ' + k.leaveRiskPct + '%' +
        (k.hasPlan ? ' · 保留包生效中' : '') + '</b></div>';
      if (k.reasons.length || k.leaveReasons.length)
        h += '<div style="font-size:12px;color:var(--mut);font-weight:700;line-height:1.7;padding-left:14px">' +
          _e3uEsc(k.reasons.concat(k.leaveReasons).join('；')) + '</div>';
      if (!k.hasPlan)
        h += '<div style="display:flex;gap:8px;margin:4px 0 8px;flex-wrap:wrap">' +
          '<button class="actBtn" data-hr-act="retain" data-hr-id="' + k.empId + '">给他签 12 个月保留包（留任奖金 ' +
          _e3uTdMoney(k.salary * 2) + ' 分三期）</button></div>';
    });
  }
  o.retention.filter(function (p) { return p.status === '生效中' || p.status === '已暂停核对'; }).forEach(function (p) {
    var next = p.tranches.filter(function (tr) { return !tr.paid; })[0];
    h += '<div class="kvR"><span>' + _e3uEsc(p.empName) + ' 的保留包（到 ' + _e3uDateTxt(p.endDay) + '）</span><b>已兑现 ' +
      _e3uTdMoney(p.paidBonusYuan + p.nonCompetePaidYuan) + ' / 共 ' + _e3uTdMoney(p.committedYuan) +
      (next ? ' · 下一期 ' + _e3uDateTxt(next.dueDay) + ' 付 ' + _e3uTdMoney(next.yuan) + (next.overdue ? '（已逾期）' : '') : '') +
      (p.status === '已暂停核对' ? ' · 暂停付款核对中' : '') + '</b></div>';
  });
  h += '</div>';
  if (o.notices && o.notices.length) {
    h += '<div class="miniCard glass" style="margin-bottom:12px"><h4>最近的人事消息</h4>' +
      o.notices.slice(0, 5).map(function (n) {
        return '<div class="kvR"><span>' + _e3uEsc(n.kind) + '</span><b>' + _e3uEsc(n.text) + '</b></div>';
      }).join('') + '</div>';
  }
  return h;
}
function emp3HrV249Bind(B, after) {
  if (!B || !B.querySelectorAll) return;
  var mut = null;
  try { mut = GAME.mut.hrV249; } catch (e) {}
  if (!mut) return;
  function val(id) {
    var el = B.querySelector ? B.querySelector('#' + id) : null;
    return el ? el.value : '';
  }
  function checked(id) {
    var el = B.querySelector ? B.querySelector('#' + id) : null;
    return !!(el && el.checked);
  }
  function done(r, okText) {
    try {
      if (typeof toastMsg === 'function')
        toastMsg(r && r.ok ? okText : ((r && r.reason) || '没办成。'));
    } catch (e) {}
    if (typeof after === 'function') after();
  }
  B.querySelectorAll('[data-hr-act]').forEach(function (b) {
    b.addEventListener('click', function () {
      var act = b.getAttribute('data-hr-act'), id = b.getAttribute('data-hr-id');
      if (act === 'setBand') {
        var rB = mut.setBand(val('hrBandLevel'), +val('hrBandMin') || 0, +val('hrBandMid') || 0, +val('hrBandMax') || 0);
        done(rB, rB && rB.ok ? '✔ ' + rB.level + '的带宽定下了：下限 ' + _e3uTdMoney(rB.band.min) + '、中位 ' + _e3uTdMoney(rB.band.mid) + '、上限 ' + _e3uTdMoney(rB.band.max) + '。' : '没办成。');
      } else if (act === 'adoptBands') {
        var r0 = mut.adoptBands();
        done(r0, r0 && r0.ok ? '✔ 带宽定下了，' + r0.analysis.totals.below + ' 人月薪低于下限。' : '没办成。');
      } else if (act === 'adjustSuggested' || act === 'adjustMin') {
        var budget = +val('hrBudget') || 0;
        var r1 = mut.applyBandAdjust({
          scope: act === 'adjustMin' ? 'min' : 'suggested',
          budgetMonthlyYuan: budget > 0 ? budget : undefined,
          includeAbove: checked('hrTrim') ? 'trim' : 'freeze',
        });
        done(r1, r1 && r1.ok ? '✔ 调薪完成：' + r1.raised + ' 人涨薪，每月多花 ' + _e3uTdMoney(Math.max(0, r1.monthlyDeltaYuan)) + '。' : '没办成。');
      } else if (act === 'calibrate') {
        var r2 = mut.holdCalibration({
          forced: checked('hrForced'),
          bonusPoolYuan: +val('hrBonusPool') || 0,
        });
        done(r2, r2 && r2.ok ? '✔ 校准会开完了，' + r2.calibration.changedCount + ' 人分数有变化。' : '没办成。');
      } else if (act === 'retain') {
        var r3 = mut.createRetention(+id, { months: 12 });
        done(r3, r3 && r3.ok ? '✔ 保留包签了，离职风险从约 ' + r3.plan.leaveRiskBeforePct + '% 降到约 ' + r3.plan.leaveRiskAfterPct + '%。' : '没办成。');
      } else if (act === 'poachMatch' || act === 'poachBonus' || act === 'poachTalk' || act === 'poachLetGo') {
        var action = act === 'poachMatch' ? 'match' : act === 'poachBonus' ? 'bonus' : act === 'poachTalk' ? 'talk' : 'letGo';
        var r4 = mut.respondPoach(id, action);
        done(r4, r4 && r4.ok ? (r4.kept ? '✔ 人留下了。' : '人走了，岗位空出来了。') : '没办成。');
      }
    });
  });
}
try {
  if (typeof EMP3UI !== 'undefined' && EMP3UI) {
    EMP3UI.hrV249HTML = emp3HrV249HTML;
    EMP3UI.hrV249Bind = emp3HrV249Bind;
  }
} catch (e) {}
