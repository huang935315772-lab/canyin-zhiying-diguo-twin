/* ================= 信息技术中心 · 门店系统运维校准（sandbox/it-ops.js）v3.16 =================
 * 原来的运行监控是写死的假数（可用性 99.95%、天河城店打印机离线），
 * 点一下免费修好、刷新就没。本文件按真实餐饮公司的信息技术活儿
 * 补三条闭环，全部玩家亲手开启、真扣钱、真等天数：
 *   ① 门店系统巡检与隐患整改：陈工带人逐店看收银机、打印机和店里
 *      网络，按店收费、要跑几天；巡完按各店当下样子记隐患（店况
 *      差的店设备线路更容易出毛病），隐患逐店或整批花钱整改、
 *      等工期，整改完销项。隐患查出来拖过两周不修，收银结账
 *      天天卡顿，只经门店健康一处传导，每店每天最多掉 1 分；
 *   ② 备份恢复演练：把账目和会员资料的备份真恢复一遍验能不能用，
 *      花钱等三天，演练一次管一个季度，到期提醒，拖过一个月
 *      账目安稳分往下掉（只从 itOpsEffect 一处读，封顶）；
 *   ③ 离职账号回收清查：人走了账号还留着是真风险。待回收数读
 *      人员变动记录里上次清查之后真离职的人数，清查花钱等五天，
 *      办完这些账号一并关掉；没有待回收的就不花这笔钱。
 * 状态挂 GAME.state.cross.itops（随全量克隆进存档，格式仍为 1），
 * 懒种子：只看不落键、开局零变化；旧档没有这一格照常打开。
 * 文案只写游戏世界里的事（哪家店、什么设备、哪天办完）。
 * 集成（集成组）：本文件排在 cross.js 之后拼入；信息技术页挂
 * itOpsMount(el, d) 一行；日界调 itOpsTick(day) 一行（不调也不
 * 丢账，打开信息技术页会懒结算）；读档后调 itOpsRestore(存档里的
 * cross.itops，旧档传 undefined)。 */
var ITO_PARAMS = {
  inspectPerStore: 600,   // 巡检每店（元）：工程师上门看收银/打印/网络
  inspectStoresPerDay: 4, // 一天跑四家店
  fixPerHazard: 4500,     // 隐患整改每项（元）：换件、重拉线路
  fixDays: 3,             // 整改工期（天）
  hazardGraceDays: 14,    // 隐患查出后两周内整改不伤店况
  healthDragPerDay: 1,    // 逾期隐患每店每天健康最多掉 1 分（单一出口封顶）
  drillCost: 16000,       // 备份恢复演练一次（元）
  drillDays: 3,
  drillValidDays: 90,     // 演练一次管一个季度
  drillGraceDays: 30,     // 过期一个月内补演练不扣安稳分
  acctCost: 8000,         // 离职账号清查一次（元）
  acctDays: 5,
  acctCap: 50,            // 一次清查最多关的账号数
  jobCap: 40, logCap: 40,
};
var itoMsg = '';
function _itoNum(v, lo, hi, dft) {
  var n = +v;
  if (!isFinite(n)) return dft;
  return Math.max(lo, Math.min(hi, n));
}
function _itoBadId(id) {
  return id == null || id === '' || id === '__proto__' || id === 'constructor' || id === 'prototype';
}
function _itoDay() {
  try { return Math.floor(GAME.state.time.day); } catch (e) {}
  try { return (typeof gDay !== 'undefined' && isFinite(+gDay)) ? Math.floor(+gDay) : 214; } catch (e) { return 214; }
}
function _itoDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '';
}
function _itoMoney(n) {
  return '¥' + Math.round(n || 0).toLocaleString('zh-CN');
}
function _itoEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _itoCash() {
  try { return (typeof GAME !== 'undefined' && GAME.state && GAME.state.money) ? (+GAME.state.money.cash || 0) : null; } catch (e) { return null; }
}
function _itoStores() {
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state && GAME.state.stores) ? GAME.state.stores.list : null;
    return Array.isArray(list) ? list.filter(function (s) { return s && !_itoBadId(s.id); }) : [];
  } catch (e) { return []; }
}
function _itoStoreName(s) { return (s && s.name) ? String(s.name) : '未命名门店'; }
function _itoHasState() {
  try { return !!(typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && GAME.state.cross.itops && typeof GAME.state.cross.itops === 'object' && !Array.isArray(GAME.state.cross.itops)); } catch (e) { return false; }
}
function _itoBlank() {
  return { v: 1, seq: 0, jobs: [], hazards: {}, drill: { lastDay: null }, acct: { lastCleanDay: null, cleanedTotal: 0, cleanDayCount: 0 },
    causal: { day: 0, byStore: {} }, log: [] };
}
/* 坏档清洗：原型键、天文数、重复单子收回界内。create=false 时
 * 只清洗已有状态、不给旧档添新格（只看不落键）。 */
function _itoClean(st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return null;
  st.v = 1;
  st.seq = Math.round(_itoNum(st.seq, 0, 1000000, 0));
  var seen = {}, jobs = [];
  (Array.isArray(st.jobs) ? st.jobs : []).forEach(function (j) {
    if (!j || typeof j !== 'object' || Array.isArray(j) || _itoBadId(j.id) || seen[j.id]) return;
    if (['inspect', 'fix', 'drill', 'acct'].indexOf(j.kind) < 0) return;
    seen[j.id] = 1;
    jobs.push({
      id: String(j.id), kind: j.kind,
      storeIds: (Array.isArray(j.storeIds) ? j.storeIds : []).filter(function (x) { return !_itoBadId(x); }).slice(0, 200),
      hazardCount: Math.round(_itoNum(j.hazardCount, 0, 600, 0)),
      acctCount: Math.round(_itoNum(j.acctCount, 0, ITO_PARAMS.acctCap, 0)),
      startDay: Math.round(_itoNum(j.startDay, 0, 100000, 0)),
      dueDay: Math.round(_itoNum(j.dueDay, 0, 100000, 0)),
      cost: Math.round(_itoNum(j.cost, 0, 10000000, 0)),
    });
  });
  st.jobs = jobs.slice(0, ITO_PARAMS.jobCap);
  var hazards = {};
  var rawHz = (st.hazards && typeof st.hazards === 'object' && !Array.isArray(st.hazards)) ? st.hazards : {};
  Object.keys(rawHz).slice(0, 200).forEach(function (k) {
    if (_itoBadId(k) || !/^-?\d+$/.test(String(k))) return;
    var v = rawHz[k];
    if (!v || typeof v !== 'object' || Array.isArray(v)) return;
    var count = Math.round(_itoNum(v.count, 0, 3, 0));
    if (!count) return;
    var foundDay = Math.round(_itoNum(v.foundDay, 0, 100000, 0));
    hazards[k] = { count: count, foundDay: foundDay,
      lastDragDay: Math.round(_itoNum(v.lastDragDay, 0, 100000, foundDay + ITO_PARAMS.hazardGraceDays)) };
  });
  st.hazards = hazards;
  var drill = (st.drill && typeof st.drill === 'object' && !Array.isArray(st.drill)) ? st.drill : {};
  st.drill = { lastDay: drill.lastDay == null ? null : Math.round(_itoNum(drill.lastDay, 0, 100000, 0)) };
  var acct = (st.acct && typeof st.acct === 'object' && !Array.isArray(st.acct)) ? st.acct : {};
  st.acct = {
    lastCleanDay: acct.lastCleanDay == null ? null : Math.round(_itoNum(acct.lastCleanDay, 0, 100000, 0)),
    cleanedTotal: Math.round(_itoNum(acct.cleanedTotal, 0, 100000, 0)),
    cleanDayCount: Math.round(_itoNum(acct.cleanDayCount, 0, 1000, 0)),
  };
  var causal = { day: 0, byStore: {} };
  if (st.causal && typeof st.causal === 'object' && !Array.isArray(st.causal)) {
    causal.day = Math.round(_itoNum(st.causal.day, 0, 100000, 0));
    var bs = (st.causal.byStore && typeof st.causal.byStore === 'object' && !Array.isArray(st.causal.byStore)) ? st.causal.byStore : {};
    Object.keys(bs).forEach(function (k) {
      if (_itoBadId(k) || !/^-?\d+$/.test(String(k))) return;
      causal.byStore[k] = Math.round(_itoNum(bs[k], -ITO_PARAMS.healthDragPerDay, 0, 0));
    });
  }
  st.causal = causal;
  st.log = (Array.isArray(st.log) ? st.log : []).filter(function (x) { return x && typeof x === 'object' && x.text; })
    .slice(0, ITO_PARAMS.logCap).map(function (x) { return { day: Math.round(_itoNum(x.day, 0, 100000, 0)), text: String(x.text).slice(0, 160) }; });
  return st;
}
function _itoPeek() {
  if (!_itoHasState()) return null;
  try { return _itoClean(GAME.state.cross.itops); } catch (e) { return null; }
}
function _itoEnsure() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (!_itoHasState()) GAME.state.cross.itops = _itoBlank();
  return _itoClean(GAME.state.cross.itops);
}
/* 读档后以存档为准：传存档里的 itops，旧档传 undefined 删掉残留。 */
function itOpsRestore(saved) {
  if (arguments.length === 0) return _itoPeek();
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  if (!GAME.state.cross || typeof GAME.state.cross !== 'object' || Array.isArray(GAME.state.cross)) {
    GAME.state.cross = { proj: null, meet: null, reg: null, arch: null, task: null, warn: null };
  }
  if (saved && typeof saved === 'object' && !Array.isArray(saved)) {
    GAME.state.cross.itops = _itoClean(JSON.parse(JSON.stringify(saved)));
  } else {
    delete GAME.state.cross.itops;
  }
  return _itoPeek();
}
function _itoLog(st, today, text) {
  st.log.unshift({ day: today, text: text });
  if (st.log.length > ITO_PARAMS.logCap) st.log.length = ITO_PARAMS.logCap;
  try { if (typeof feedAdd === 'function') feedAdd('信息技术中心', '陈工', text, '运维'); } catch (e) {}
}
function _itoSpend(amount, why) {
  try {
    return !!(typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money &&
      typeof GAME.mut.money.spend === 'function' &&
      GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'itops', id: '' }, memo: why }));
  } catch (e) { return false; }
}
/* 大额聚合门：与其它部门同一道门。被拦返回结果，没拦返回 null。 */
function _itoGate(fee, opts, what) {
  if (typeof governanceMajorExecuteGate !== 'function') return null;
  var gate = null;
  try { gate = governanceMajorExecuteGate('invest', fee, opts, { boardCheck: true, boardConsume: true }); }
  catch (e) {
    return { ok: false, reason: 'gate', cost: fee, msg: '老板那边还没核对清楚，' + what + '先放一放，核对完再办，钱一分没动。' };
  }
  if (!gate) return null;
  return {
    ok: false, reason: 'gate', cost: fee,
    needFounderConfirm: !!gate.needFounderConfirm,
    founderMustDecide: !!gate.founderMustDecide,
    blockedBy: gate.blockedBy || [],
    msg: (gate.reason || '这件大事须你亲手拍板') + '。' + what + '要花 ' + _itoMoney(fee) + '，没确认之前一分钱不动。',
  };
}
function _itoGateRollback(opts) {
  try { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); } catch (e) {}
}
function _itoOpts(opts) {
  return (opts && typeof opts === 'object' && !Array.isArray(opts)) ? opts : {};
}
/* 待回收账号：上次清查之后真离职的人（读人员变动记录，不编数）。 */
function _itoPendingAccounts(st) {
  var since = (st && st.acct && st.acct.lastCleanDay != null) ? st.acct.lastCleanDay : -1;
  var flows = [];
  try { flows = (typeof GAME !== 'undefined' && GAME.state && GAME.state.employees && Array.isArray(GAME.state.employees.flows)) ? GAME.state.employees.flows : []; } catch (e) { flows = []; }
  var n = 0, sameDay = 0;
  flows.forEach(function (f) {
    if (!f || f.kind !== '离职' || typeof f.day !== 'number') return;
    if (f.day > since) n++;
    else if (f.day === since) sameDay++;
  });
  /* 清查办结当天之后又离职的也要算：同日已关掉的数记在 cleanDayCount */
  n += Math.max(0, sameDay - ((st && st.acct && st.acct.cleanDayCount) || 0));
  return Math.min(n, ITO_PARAMS.acctCap);
}
function _itoJobOf(st, kind) {
  if (!st) return null;
  for (var i = 0; i < st.jobs.length; i++) if (st.jobs[i].kind === kind) return st.jobs[i];
  return null;
}
function _itoFixingStoreIds(st) {
  var out = {};
  if (!st) return out;
  st.jobs.forEach(function (j) {
    if (j.kind !== 'fix') return;
    j.storeIds.forEach(function (id) { out[String(id)] = 1; });
  });
  return out;
}
/* 一屏读数（只读）：巡检/隐患/演练/账号的当下样子。不落键、不扣钱。 */
function itOpsView() {
  var today = _itoDay();
  var st = _itoPeek();
  var stores = _itoStores();
  var fixing = _itoFixingStoreIds(st);
  var hazardRows = [];
  if (st) {
    Object.keys(st.hazards).forEach(function (k) {
      var hz = st.hazards[k];
      var store = null;
      stores.forEach(function (s) { if (String(s.id) === k) store = s; });
      hazardRows.push({
        storeId: store ? store.id : k,
        storeName: store ? _itoStoreName(store) : '已不在册的门店',
        count: hz.count, foundDay: hz.foundDay, foundTxt: _itoDate(hz.foundDay),
        ageDays: Math.max(0, today - hz.foundDay),
        overdue: today - hz.foundDay > ITO_PARAMS.hazardGraceDays,
        fixing: !!fixing[k],
        fixCost: hz.count * ITO_PARAMS.fixPerHazard,
      });
    });
    hazardRows.sort(function (a, b) { return b.ageDays - a.ageDays; });
  }
  var openHazards = hazardRows.filter(function (r) { return !r.fixing; });
  var drillLast = st ? st.drill.lastDay : null;
  var drillDue = drillLast == null ? null : drillLast + ITO_PARAMS.drillValidDays;
  return {
    today: today, dateTxt: _itoDate(today),
    engaged: !!st,
    storeCount: stores.length,
    inspectCost: stores.length * ITO_PARAMS.inspectPerStore,
    inspectDays: Math.max(1, Math.ceil(stores.length / ITO_PARAMS.inspectStoresPerDay)),
    inspecting: _itoJobOf(st, 'inspect'),
    hazards: hazardRows,
    hazardTotal: hazardRows.reduce(function (n, r) { return n + r.count; }, 0),
    overdueHazards: hazardRows.filter(function (r) { return r.overdue && !r.fixing; }),
    batchFixCost: openHazards.reduce(function (n, r) { return n + r.fixCost; }, 0),
    batchFixCount: openHazards.reduce(function (n, r) { return n + r.count; }, 0),
    drill: {
      lastDay: drillLast, lastTxt: drillLast == null ? '' : _itoDate(drillLast),
      dueDay: drillDue, dueTxt: drillDue == null ? '' : _itoDate(drillDue),
      valid: drillDue != null && today <= drillDue,
      overdueDays: drillDue == null ? null : Math.max(0, today - drillDue),
      running: _itoJobOf(st, 'drill'),
      cost: ITO_PARAMS.drillCost, days: ITO_PARAMS.drillDays,
    },
    acct: {
      pending: _itoPendingAccounts(st),
      lastCleanDay: st ? st.acct.lastCleanDay : null,
      lastCleanTxt: (st && st.acct.lastCleanDay != null) ? _itoDate(st.acct.lastCleanDay) : '',
      cleanedTotal: st ? st.acct.cleanedTotal : 0,
      running: _itoJobOf(st, 'acct'),
      cost: ITO_PARAMS.acctCost, days: ITO_PARAMS.acctDays,
    },
    log: st ? st.log.slice(0, 6) : [],
  };
}
/* 因果单一出口：账目安稳分与逾期隐患只从这里读，封顶。
 * 没动过信息技术这摊事时 engaged=false、分数为 null，不扰动任何人。 */
function itOpsEffect() {
  var v = itOpsView();
  if (!v.engaged) {
    return { engaged: false, securityScore: null, hazardTotal: 0, overdueStores: [], drillValid: false, pendingAccounts: v.acct.pending };
  }
  var score = 100;
  score -= Math.min(30, v.hazardTotal * 4);
  score -= Math.min(20, v.overdueHazards.length * 6);
  if (v.drill.lastDay == null) score -= 10;
  else if (v.drill.overdueDays > ITO_PARAMS.drillGraceDays) score -= Math.min(25, 10 + Math.floor((v.drill.overdueDays - ITO_PARAMS.drillGraceDays) / 10));
  score -= Math.min(20, v.acct.pending * 2);
  return {
    engaged: true,
    securityScore: Math.max(20, Math.min(100, score)),
    hazardTotal: v.hazardTotal,
    overdueStores: v.overdueHazards.map(function (r) { return r.storeId; }),
    drillValid: v.drill.valid,
    pendingAccounts: v.acct.pending,
  };
}
/* 巡检完成时按各店当下样子记隐患：店况越差，设备线路毛病越多。
 * 复巡不刷新已查出隐患的起算日，免得拖着拖着把逾期洗掉。 */
function _itoRecordHazards(st, storeIds, today) {
  var found = 0;
  var fixing = _itoFixingStoreIds(st);
  storeIds.forEach(function (id) {
    if (fixing[String(id)]) return; /* 整改中的隐患不被复巡改写或销掉 */
    var store = null;
    _itoStores().forEach(function (s) { if (String(s.id) === String(id)) store = s; });
    if (!store) return;
    var health = (typeof store.health === 'number') ? store.health : 90;
    var rating = (typeof store.rating === 'number') ? store.rating : 4.5;
    var count = 0;
    if (health < 70) count = 2;
    else if (health < 80 || rating < 4.0) count = 1;
    var key = String(store.id);
    if (!count) { delete st.hazards[key]; return; }
    var old = st.hazards[key];
    var foundDay = old ? Math.min(old.foundDay, today) : today;
    st.hazards[key] = { count: count, foundDay: foundDay,
      lastDragDay: old ? old.lastDragDay : foundDay + ITO_PARAMS.hazardGraceDays };
    found += count;
  });
  return found;
}
/* 日界/懒结算：到期的巡检、整改、演练、清查逐项办结；
 * 逾期隐患只经门店健康一处传导，每店每天封顶，重复调用不重复扣。 */
function itOpsTick(day) {
  var out = { done: [], hazardsFound: 0, healthDelta: 0 };
  if (!_itoHasState()) return out;
  var today = (day == null) ? _itoDay() : Math.round(_itoNum(day, 0, 100000, _itoDay()));
  var st = _itoEnsure();
  if (!st) return out;
  var remain = [];
  st.jobs.forEach(function (j) {
    if (j.dueDay > today) { remain.push(j); return; }
    /* 办结日按到期日算：跳天懒结算不白送有效期、不吞期间新离职的人 */
    var doneDay = Math.min(j.dueDay, today);
    if (j.kind === 'inspect') {
      var found = _itoRecordHazards(st, j.storeIds, doneDay);
      out.hazardsFound += found;
      _itoLog(st, doneDay, '门店系统巡检跑完了 ' + j.storeIds.length + ' 家店，' +
        (found ? '查出 ' + found + ' 项隐患（收银机、打印机、店里网络），两周内整改不伤店况，拖久了结账天天卡。'
               : '各店收银打印和网络都稳当，没查出隐患。'));
    } else if (j.kind === 'fix') {
      j.storeIds.forEach(function (id) { delete st.hazards[String(id)]; });
      _itoLog(st, doneDay, '隐患整改办结了 ' + j.hazardCount + ' 项，涉及门店的收银结账恢复顺畅，陈工把单子销了。');
    } else if (j.kind === 'drill') {
      st.drill.lastDay = doneDay;
      _itoLog(st, doneDay, '备份恢复演练做完了：账目和会员资料真恢复了一遍，能用。这一趟管到 ' + _itoDate(doneDay + ITO_PARAMS.drillValidDays) + '，到期前再演练一次。');
    } else if (j.kind === 'acct') {
      /* 清查只关开工时登记的那批：锚点记开工日，之后离职的重新计数 */
      st.acct.lastCleanDay = j.startDay;
      st.acct.cleanedTotal += j.acctCount;
      st.acct.cleanDayCount = 0;
      try {
        (GAME.state.employees.flows || []).forEach(function (f) {
          if (f && f.kind === '离职' && f.day === j.startDay) st.acct.cleanDayCount++;
        });
      } catch (e) {}
      _itoLog(st, doneDay, '离职账号清查办结：' + j.acctCount + ' 个离职同事的账号一并关掉了，人走了，门也锁上了。');
    }
    out.done.push(j.id);
  });
  st.jobs = remain;
  /* 逾期隐患传导：单一出口、每店每天封顶、健康不跌破 40 */
  var fixing = _itoFixingStoreIds(st);
  Object.keys(st.hazards).forEach(function (k) {
    var hz = st.hazards[k];
    if (fixing[k]) { hz.lastDragDay = Math.max(hz.lastDragDay || 0, today); return; }
    /* 拖欠天数一次补齐：跳天懒结算与逐日推进掉的健康一致，每天封顶 1 分 */
    var dragFrom = Math.max(hz.foundDay + ITO_PARAMS.hazardGraceDays,
      hz.lastDragDay || (hz.foundDay + ITO_PARAMS.hazardGraceDays));
    var owed = today - dragFrom;
    if (owed <= 0) return;
    var store = null;
    _itoStores().forEach(function (s) { if (String(s.id) === k) store = s; });
    if (!store || typeof store.health !== 'number') return;
    hz.lastDragDay = today;
    var next = Math.max(40, store.health - owed * ITO_PARAMS.healthDragPerDay);
    var real = next - store.health;
    if (!real) return;
    try {
      if (GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.setHealth === 'function') GAME.mut.stores.setHealth(store.id, next);
      else store.health = next;
    } catch (e) { store.health = next; }
    if (st.causal.day !== today) st.causal = { day: today, byStore: {} };
    st.causal.byStore[k] = -ITO_PARAMS.healthDragPerDay;
    out.healthDelta += real;
    _itoLog(st, today, _itoStoreName(store) + '的系统隐患拖过两周还没整改，收银结账天天卡顿，店况掉了一截，赶紧派人去修。');
  });
  return out;
}
/* 通用开工：先校验、看现金、过大额门，全过了才落键真扣钱。
 * 拒绝时不落键、一分不动。 */
function _itoStart(kind, fee, days, extra, opts, what, startMsg) {
  var cash = _itoCash();
  if (cash != null && cash < fee) {
    return { ok: false, reason: 'cash', cost: fee, cash: cash, msg: '账上现金只有 ' + _itoMoney(cash) + '，' + what + '要 ' + _itoMoney(fee) + '，先把现金腾出来再办，一分没动。' };
  }
  var blocked = _itoGate(fee, opts, what);
  if (blocked) return blocked;
  if (!_itoSpend(fee, what)) {
    _itoGateRollback(opts);
    return { ok: false, reason: 'cash', cost: fee, msg: what + '没办成，钱一分没动，稍后再办。' };
  }
  var st = _itoEnsure();
  var today = _itoDay();
  var job = {
    id: 'ito-' + (++st.seq), kind: kind,
    storeIds: extra.storeIds || [], hazardCount: extra.hazardCount || 0, acctCount: extra.acctCount || 0,
    startDay: today, dueDay: today + days, cost: fee,
  };
  st.jobs.push(job);
  _itoLog(st, today, startMsg);
  return { ok: true, id: job.id, cost: fee, days: days, dueDay: job.dueDay, dueTxt: _itoDate(job.dueDay), msg: '✔ ' + startMsg };
}
function itOpsInspect(opts) {
  opts = _itoOpts(opts);
  itOpsTick();
  var v = itOpsView();
  if (!v.storeCount) return { ok: false, reason: 'none', msg: '眼下还没有详细门店，巡检无从跑起。' };
  if (v.inspecting) return { ok: false, reason: 'active', msg: '巡检正在路上，' + _itoDate(v.inspecting.dueDay) + ' 跑完，先等这一轮结果。' };
  var ids = _itoStores().map(function (s) { return s.id; });
  return _itoStart('inspect', v.inspectCost, v.inspectDays, { storeIds: ids }, opts,
    '给 ' + v.storeCount + ' 家店做系统巡检',
    '陈工带人出发巡检 ' + v.storeCount + ' 家店的收银、打印和网络，花了 ' + _itoMoney(v.inspectCost) + '，' + _itoDate(v.today + v.inspectDays) + ' 跑完出结果。');
}
function itOpsFixStore(storeId, opts) {
  opts = _itoOpts(opts);
  if (_itoBadId(storeId)) return { ok: false, reason: 'none', msg: '没找到这家店的隐患，先看巡检结果再办。' };
  itOpsTick();
  var v = itOpsView();
  var row = null;
  v.hazards.forEach(function (r) { if (String(r.storeId) === String(storeId)) row = r; });
  if (!row) return { ok: false, reason: 'none', msg: '这家店眼下没有待整改的隐患，不用花这笔钱。' };
  if (row.fixing) return { ok: false, reason: 'active', msg: row.storeName + '的隐患正在整改，办结了陈工会销项。' };
  return _itoStart('fix', row.fixCost, ITO_PARAMS.fixDays, { storeIds: [row.storeId], hazardCount: row.count }, opts,
    '整改' + row.storeName + '的 ' + row.count + ' 项系统隐患',
    row.storeName + '的 ' + row.count + ' 项隐患已派人整改，花了 ' + _itoMoney(row.fixCost) + '，' + _itoDate(v.today + ITO_PARAMS.fixDays) + ' 前修好销项。');
}
function itOpsFixBatch(opts) {
  opts = _itoOpts(opts);
  itOpsTick();
  var v = itOpsView();
  var open = v.hazards.filter(function (r) { return !r.fixing; });
  if (!open.length) return { ok: false, reason: 'none', msg: '眼下没有待整改的隐患，各店收银结账都顺畅，不用花这笔钱。' };
  return _itoStart('fix', v.batchFixCost, ITO_PARAMS.fixDays,
    { storeIds: open.map(function (r) { return r.storeId; }), hazardCount: v.batchFixCount }, opts,
    '把 ' + open.length + ' 家店的 ' + v.batchFixCount + ' 项系统隐患一并整改',
    open.length + ' 家店共 ' + v.batchFixCount + ' 项隐患已一并派人整改，花了 ' + _itoMoney(v.batchFixCost) + '，' + _itoDate(v.today + ITO_PARAMS.fixDays) + ' 前修好销项。');
}
function itOpsDrill(opts) {
  opts = _itoOpts(opts);
  itOpsTick();
  var v = itOpsView();
  if (v.drill.running) return { ok: false, reason: 'active', msg: '备份恢复演练正在做，' + _itoDate(v.drill.running.dueDay) + ' 出结果，先等这一轮。' };
  return _itoStart('drill', ITO_PARAMS.drillCost, ITO_PARAMS.drillDays, {}, opts,
    '做一次备份恢复演练',
    '备份恢复演练开工了：把账目和会员资料的备份真恢复一遍验能不能用，花了 ' + _itoMoney(ITO_PARAMS.drillCost) + '，' + _itoDate(v.today + ITO_PARAMS.drillDays) + ' 出结果。');
}
function itOpsAcctClean(opts) {
  opts = _itoOpts(opts);
  itOpsTick();
  var v = itOpsView();
  if (v.acct.running) return { ok: false, reason: 'active', msg: '离职账号清查正在办，' + _itoDate(v.acct.running.dueDay) + ' 办结，先等这一轮。' };
  if (!v.acct.pending) return { ok: false, reason: 'none', msg: '上次清查之后没有人离职，账号都关干净了，不用花这笔钱。' };
  return _itoStart('acct', ITO_PARAMS.acctCost, ITO_PARAMS.acctDays, { acctCount: v.acct.pending }, opts,
    '清查回收 ' + v.acct.pending + ' 个离职账号',
    '离职账号清查开工了：' + v.acct.pending + ' 个离职同事的账号逐个核对关闭，花了 ' + _itoMoney(ITO_PARAMS.acctCost) + '，' + _itoDate(v.today + ITO_PARAMS.acctDays) + ' 办结。');
}
/* 信息技术运维卡：巡检隐患、演练到期、待回收账号摆在眼前。
 * 打开时先懒结算，与日界同一套账；没动过这摊事时只看不落键。 */
function itOpsHTML() {
  itOpsTick();
  var v = itOpsView();
  var eff = itOpsEffect();
  var msg = itoMsg;
  itoMsg = '';
  var kpi = function (label, val, sub) {
    return '<div style="flex:1;min-width:120px"><div style="font-size:11.5px;color:var(--mut);font-weight:700">' + label + '</div>' +
      '<div style="font-size:17px;font-weight:800">' + val + '</div>' +
      '<div style="font-size:11px;color:var(--mut);font-weight:700">' + sub + '</div></div>';
  };
  var hazardRows = v.hazards.map(function (r) {
    var state = r.fixing ? '正在整改，等修好销项'
      : (r.overdue ? '<b style="color:#FF9D9D">' + r.foundTxt + ' 查出，已拖 ' + r.ageDays + ' 天，结账天天卡</b>'
                   : r.foundTxt + ' 查出，两周内整改不伤店况');
    var btn = r.fixing
      ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等销项</span>'
      : '<button class="actBtn" data-ito-fix="' + _itoEsc(r.storeId) + '">整改 · ' + _itoMoney(r.fixCost) + '</button>';
    return '<div class="kvR"><span>' + _itoEsc(r.storeName) + ' · ' + r.count + ' 项隐患<br><small style="color:var(--mut)">' + state + '</small></span><span>' + btn + '</span></div>';
  }).join('');
  var drillState = v.drill.running ? '演练正在做，' + _itoDate(v.drill.running.dueDay) + ' 出结果'
    : (v.drill.lastDay == null ? '还没真恢复验过，备份能不能用没人敢打包票'
      : (v.drill.valid ? '上次演练 ' + v.drill.lastTxt + '，管到 ' + v.drill.dueTxt
                       : '<b style="color:#F5C86B">演练已过期 ' + v.drill.overdueDays + ' 天（管到 ' + v.drill.dueTxt + '），拖过一个月账目安稳分往下掉</b>'));
  var acctState = v.acct.running ? '清查正在办，' + _itoDate(v.acct.running.dueDay) + ' 办结'
    : (v.acct.pending ? '有 ' + v.acct.pending + ' 个离职同事的账号还没关，人走了门还开着'
                      : '离职账号都关干净了' + (v.acct.cleanedTotal ? '（累计关掉 ' + v.acct.cleanedTotal + ' 个）' : ''));
  return '<div class="miniCard glass" id="itoCard" style="margin-bottom:12px"><h4>门店系统运维 · 巡检隐患与账目安稳</h4>' +
    '<div style="display:flex;gap:12px;flex-wrap:wrap;margin:6px 0">' +
    kpi('在册门店', v.storeCount + ' 家', v.dateTxt) +
    kpi('待整改隐患', v.hazardTotal + ' 项', v.overdueHazards.length ? v.overdueHazards.length + ' 家店已拖过两周' : '查出来两周内修不伤店况') +
    kpi('账目安稳分', eff.engaged ? eff.securityScore + ' 分' : '还没摸过底', eff.engaged ? '隐患、演练、账号三样一起看' : '先跑一轮巡检再说') +
    kpi('待回收账号', v.acct.pending + ' 个', v.acct.lastCleanTxt ? '上次清查 ' + v.acct.lastCleanTxt : '还没清查过') +
    '</div>' +
    '<div class="cpNote" style="margin:6px 0">陈工带人逐店看收银机、打印机和店里网络，店况差的店更容易查出毛病；隐患整改要花钱也要等几天，拖过两周结账天天卡、店况往下掉。备份要真恢复一遍才算数，演练一次管一个季度；人离职了账号要关掉，留着就是给外人留门。</div>' +
    '<div class="toolRow">' +
    (v.inspecting
      ? '<span class="cnt">巡检正在路上，' + _itoDate(v.inspecting.dueDay) + ' 跑完</span>'
      : '<button class="actBtn" data-ito-inspect="1">全门店系统巡检 · ' + v.storeCount + ' 家 · ' + _itoMoney(v.inspectCost) + '</button>') +
    (v.batchFixCount ? '<button class="actBtn" data-ito-batch="1">隐患一并整改 · ' + v.batchFixCount + ' 项 · ' + _itoMoney(v.batchFixCost) + '</button>' : '') +
    '<span class="cnt itoMsg">' + _itoEsc(msg) + '</span></div>' +
    (hazardRows || '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:8px">' +
      (v.engaged ? '眼下没有待整改的隐患，各店收银结账都顺畅。' : '还没巡检过，各店收银打印和网络到底稳不稳，跑一轮才知道。') + '</div>') +
    '<div class="kvR"><span>备份恢复演练<br><small style="color:var(--mut)">' + drillState + '</small></span><span>' +
    (v.drill.running ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等结果</span>'
                     : '<button class="actBtn" data-ito-drill="1">做演练 · ' + _itoMoney(v.drill.cost) + '</button>') + '</span></div>' +
    '<div class="kvR"><span>离职账号回收清查<br><small style="color:var(--mut)">' + acctState + '</small></span><span>' +
    (v.acct.running ? '<span style="color:var(--mut);font-size:11.5px;font-weight:700">等办结</span>'
      : (v.acct.pending ? '<button class="actBtn" data-ito-acct="1">清查回收 · ' + _itoMoney(v.acct.cost) + '</button>'
                        : '<span style="color:var(--mut);font-size:11.5px;font-weight:700">不用花钱</span>')) + '</span></div>' +
    (v.log.length ? '<div style="font-size:11.5px;color:var(--mut);font-weight:700;margin-top:8px">' +
      v.log.slice(0, 3).map(function (x) { return _itoEsc(_itoDate(x.day) + ' · ' + x.text); }).join('<br>') + '</div>' : '') +
    '</div>';
}
function _itoConfirm(text) {
  try { return typeof confirm === 'function' ? !!confirm(text) : false; } catch (e) { return false; }
}
function itOpsBind(root, rerender) {
  if (!root || !root.querySelectorAll) return;
  var done = function (m) {
    itoMsg = m || '';
    if (typeof rerender === 'function') rerender();
  };
  var run = function (fn, confirmText) {
    var r = fn({});
    if (r && r.needFounderConfirm && _itoConfirm(r.msg + '\n' + confirmText)) r = fn({ founderConfirmed: true });
    done(r && r.msg);
  };
  root.querySelectorAll('[data-ito-inspect]').forEach(function (b) {
    b.addEventListener('click', function () { run(function (opts) { return itOpsInspect(opts); }, '确认要跑巡检吗？'); });
  });
  root.querySelectorAll('[data-ito-fix]').forEach(function (b) {
    b.addEventListener('click', function () {
      var id = b.dataset.itoFix;
      run(function (opts) { return itOpsFixStore(id, opts); }, '确认要整改吗？');
    });
  });
  root.querySelectorAll('[data-ito-batch]').forEach(function (b) {
    b.addEventListener('click', function () { run(function (opts) { return itOpsFixBatch(opts); }, '确认要一并整改吗？'); });
  });
  root.querySelectorAll('[data-ito-drill]').forEach(function (b) {
    b.addEventListener('click', function () { run(function (opts) { return itOpsDrill(opts); }, '确认要做演练吗？'); });
  });
  root.querySelectorAll('[data-ito-acct]').forEach(function (b) {
    b.addEventListener('click', function () { run(function (opts) { return itOpsAcctClean(opts); }, '确认要清查回收吗？'); });
  });
}
/* 信息技术页挂载：把运维卡摆到信息技术中心眼前，按钮点完重画。 */
function itOpsMount(el, d) {
  if (!el || !d || d.id !== 'it' || typeof document === 'undefined' || !document.createElement) return;
  var card = document.createElement('div');
  card.innerHTML = '<div id="itoBox"></div>';
  el.insertBefore(card, el.firstChild);
  var box = card.querySelector('#itoBox');
  var draw = function () {
    box.innerHTML = itOpsHTML();
    itOpsBind(box, draw);
  };
  draw();
}
