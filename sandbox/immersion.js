/* ================= 沉浸感 15 项 · 逻辑层（twin v1.6） =================
 * 设计稿：sandbox/IMMERSION-DESIGN.md（§0–§6 为准）。
 * 范围：只做沉浸感 15 项（晨报、员工请示、审批签字仪式、进店视察轻版、
 * 对手出招新闻、危机急报、老板声望、员工找老板、配送异常、供应商谈价、
 * 顾客投诉信、执行付款仪式、发薪日仪式、对手与媒体来信、周例会）。
 * 15 项除常驻显示（声望）与玩家主动触发（视察、周例会入口）外，全部走
 * 同一「当面递事」队列（immEnqueue 唯一入口）。
 * 存档：format 恒为 1；新增域 GAME.state.immersion 随 buildSavePayload()
 * 整体克隆进 twin_save_v1，旧档缺域时 immEnsure() 懒种子补齐，不造历史。
 * 资金口径：所有扣钱只走 GAME.mut.money.spend；口碑只走 CUST.addImpulse；
 * 发薪只走 SIM.disbursePayroll；经营贷只走 GAME.mut.money.borrowOp385；
 * 审批只走 apprAct/execAppr；危机只走 crisisAct；配送只走
 * delivAnomalyHandle/delivReassignOrder；投诉补券只走 custHandleComplaint。
 * UI 渲染（弹框/晨报面板/签字页/视察页/周例会页）由界面组在 immersion-ui.js
 * 实现；本文件只给逻辑 + 调用入口（IMMERSION API，见文件末尾清单）。
 * 界面文案红线：本文件里所有进界面的字符串只写游戏世界里的事，不写
 * 系统实现解说；头像只用 portraits.js 的 211 张（存档只落 pid）。
 * 本文件不依赖 DOM，可在 node:vm 测试沙箱里直接加载；所有外部函数
 * 调用前都做 typeof 守卫，未加载的模块只降级、不抛错。 */
var IMMERSION_READY = false;

/* ---------- 常量 ---------- */
var IMM_PRIORITY = {
  crisisUrgent: 100, payroll: 90, delivery: 80, talkLeave: 75, crisis: 70,
  meeting: 65, rival: 60, supplier: 55, complaint: 50, pay: 48,
  askCash: 45, summit: 42, ask: 40, letter: 30, morning: 10,
};
/* 待办类别（v2.64）：老板翻待办时按类别看，只影响摆出来
 * 哪几件，不进存档、不落键、不动现金，队列本身一字不动。
 * 战略类就是季度追踪提醒（kind summit）；其余既有事项按
 * 事情落在哪儿分组；没见过的事项归「其他」，只在真有这类
 * 待办时才摆这一类。空态只写游戏世界里的话。 */
var IMM_TODO_CATEGORIES = [
  { id: 'all', label: '全部', kinds: null,
    empty: '眼下没有等着你拿主意的事，有新情况会有人来找你。' },
  { id: 'strategy', label: '战略', kinds: ['summit'],
    empty: '眼下没有战略上的事等着你，季度追踪到日子了，秘书会把这一季的账送到你桌上。' },
  { id: 'urgent', label: '急事', kinds: ['crisis', 'delivery'],
    empty: '眼下没有火烧眉毛的事，店里还算太平。' },
  { id: 'money', label: '钱的事', kinds: ['pay', 'payroll'],
    empty: '眼下没有等着你签字的钱，账房还没把单子送上来。' },
  { id: 'store', label: '店里事', kinds: ['complaint', 'supplier', 'rival', 'letter'],
    empty: '眼下没有店里的事等着你，顾客、供货和对手那边都还安静。' },
  { id: 'people', label: '自己人', kinds: ['talk', 'ask', 'meeting', 'morning'],
    empty: '眼下自己人没事找你，晨报和例会到点会有人来请。' },
  { id: 'other', label: '其他', kinds: [],
    empty: '眼下没有这一类的事等着你。' },
];
var IMM_PRESTIGE_WEIGHTS = { rep: 0.35, val: 0.30, stores: 0.20, cash: 0.15 };
var IMM_PRESTIGE_TITLES = [
  [90, '传奇董事长'], [80, '餐饮大亨'], [60, '城中名号'], [40, '稳健经营者'], [0, '新锐掌舵人'],
];
var IMM_SUPPLIER_CATS = ['肉类', '蔬菜', '水产', '粮油', '冻品', '调味'];
var IMM_SUPPLIER_SEED = { '肉类': 100, '蔬菜': 100, '水产': 100, '粮油': 100, '冻品': 100, '调味': 100 };
var IMM_SUPPLIER_NAMES = {
  '肉类': '白云肉联', '蔬菜': '江南果菜', '水产': '南沙水产', '粮油': '穗粮油脂', '冻品': '粤冷冻品', '调味': '老广调味',
};
var IMM_PROMO_BURN_PER_DAY = 4500;   /* 促销烧钱中值 ¥/日（RIVAL_PROMO_BURN 中值） */
var IMM_PROMO_BURN_DAYS = 10;        /* 促销时长（取中值） */
var IMM_TALK_BONUS = 2000;           /* 邀功奖金 */
var IMM_COUPON_DEFAULT = 20;         /* 投诉信补券默认 ¥20 */
var IMM_REFUND_FALLBACK = 33;
/* 门店深化（v2.42）：单店诊断整改 / 店长授权 / 神秘顾客。状态挂
 * immersion.storeOps 随存档走；没拍板整改、没给授权、没派暗访时，
 * 日界不产生任何新数字（开局与 v2.41 一致）。 */
var IMM_FIX_CATALOG = {
  traffic: { name: '商圈引流，招牌和门口一起焕新', cost: 30000, days: 5 },
  ticket:  { name: '菜单搭售培训，把招牌菜卖出组合价', cost: 18000, days: 4 },
  food:    { name: '后厨损耗盘点，边角料和备货量重排', cost: 15000, days: 4 },
  labor:   { name: '排班重排，闲时少排、忙时补满', cost: 12000, days: 3 },
  rent:    { name: '跟房东谈续租，争取免租期', cost: 20000, days: 6 },
  health:  { name: '全店大扫除加服务再培训', cost: 16000, days: 3 },
};
var IMM_AUTH_LEVELS = [
  { level: 0, name: '收紧', priceBand: '定价听总部的', promoBudget: 0, schedule: '排班报总部批' },
  { level: 1, name: '标准', priceBand: '小幅调价自己定', promoBudget: 15000, schedule: '排班自己排，报备即可' },
  { level: 2, name: '放手', priceBand: '定价自己拍板', promoBudget: 40000, schedule: '排班用工自己定' },
];
var IMM_MYSTERY_COST = 3000, IMM_MYSTERY_COOLDOWN = 14;        /* 无订单引用时的退款额（客单价） */
var IMM_DIRECTORS = {                /* 周例会总监 pid 表（DEPTS 总监，按设计稿 §3 #15） */
  ops: 8, scm: 51, mkt: 78, fin: 98, hr: 111, exp: 129, qa: 140, dlv: 189,
};
/* 台词模板（IMM_LINES）：15 项全部台词集中于此，界面组校对文案红线的唯一位置。
 * 只写游戏世界里的话；不写数字公式、不写系统怎么算的。 */
var IMM_LINES = {
  morning: {
    greet: '早安，董事长。',
    noSettle: '昨日还没有结算数字。',
    noUrgent: '今日暂无急事。',
    noRival: '对手今天没新动作。',
    cashOk: '够用到月底。', cashTight: '勉强够用，要留神。', cashShort: '不够，先想办法。',
  },
  ask: {
    badReview: '董事长，{store}这道菜这两天差评压不住了，食客都在说等太久，要不要先把它下架冷静几天？',
    leaveRisk: '{name}最近心思不在活上了，我怕她真走，您看要不要我先去谈一次？',
    lowStock: '{supplier}那批货明早到不了，后厨周五的菜单要缺一道主菜，是换备选还是先限量？',
    cash: '账上现金只够撑一周，下周发薪和几笔待付款撞在一起，您看先缓哪一笔？',
    budget: '{dept}这个月预算已经用了九成，剩下半个月的巡店和培训，您看是追加还是先收一收？',
  },
  talk: {
    leave: '董事长，我最近一直在想，是不是该换个地方看看了。',
    top: '这个月我带的组业绩全公司第一，您看能不能给我个说法？',
    transfer: '干了五年了，我想换个岗位试试，一直待在一个地方有点熬不动了。',
  },
  crisis: {
    omen: '刚收到风声，{store}那边有点苗头，趁还没闹大，先去看一眼稳妥些。',
    case: '{store}的「{name}」开始传开了，还剩 {days} 天，再拖就不好收场了。',
  },
  rival: {
    open: '{brand}杀入{zone}，离我们{store}不到一公里。',
    promo: '{brand}全场打折，午市已经开始排队了。',
    mimic: '{brand}上了跟我们招牌菜很像的新菜，定价还低两块。',
  },
  delivery: '老板，{order}这单骑手到店迟到了，顾客已经等了 {mins} 分钟，餐还在路上。',
  supplier: {
    up: '最近{cat}价涨得厉害，这批货我得提价，不然真供不起了。',
    late: '上个月有两批货迟到了，您看这价能不能再让一让？',
  },
  complaint: {
    slow: '老板亲启：等了 {mins} 分钟才上菜，想要一个说法和一张券。',
    hygiene: '老板亲启：菜里吃出了不干净的东西，想要退款和整改。',
    attitude: '老板亲启：店里那位服务员说话冲，想要一句道歉。',
  },
  letter: {
    rival: '听说你们{store}最近生意不错，我们在{zone}的新店下个月开业，到时候见。',
    press: '想约您聊聊行无疆这半年的打法，读者很关心你们怎么看待现在的竞争。',
  },
  pay: '老板，这笔 {amount} 可以付了。',
  payroll: '本月发薪单据递上来了，请您过目签字。',
  meeting: '周例会开始，议程上的几件事请董事长拍板。',
  visit: {
    good: '今天午市翻台不错，后厨配合也顺，客人都挺满意的。',
    slow: '今天午市翻台不错，就是后厨两个人请假，出餐慢了些。',
    bad: '今天店里差评多了两条，出餐也比平时慢，老板您看要不要重点盯一下。',
  },
  pressLine: {
    lowRep: '食客议论：最近几家店的出品不太稳。',
    newStore: '新店开业，街坊排队尝鲜。',
    high: '本地餐饮头条：行无疆越做越大，同行都在看它下一步。',
    mid: '本地餐饮头条：行无疆稳扎稳打，广州同行都在看它下一步。',
    low: '本地餐饮头条：行无疆还在起步，街坊们都在观望。',
  },
};

/* ---------- 小工具（全部内部，无副作用承诺外的写操作） ---------- */
/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _immDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _immClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _immHash(s) { s = String(s == null ? '' : s); var h = 7; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }
function _immRng(seed) { var a = seed >>> 0; return function () { a |= 0; a = a + 0x6D2B79F5 | 0; var t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
function _immDay() { try { return (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.time.day : (typeof gDay !== 'undefined' ? gDay : 214); } catch (e) { return 214; } }
function _immMin() { try { return (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.time.min : (typeof gMin !== 'undefined' ? gMin : 630); } catch (e) { return 630; } }
function _immAbs() { return _immDay() * 1440 + _immMin(); }
function _immWeekday(day) { try { if (typeof SIM !== 'undefined' && typeof SIM.weekdayOf === 'function') return SIM.weekdayOf(day); if (typeof gameWeekday === 'function') return gameWeekday(day); } catch (e) {} return 0; }
function _immWeekNo(day) { return Math.floor((day - 1) / 7); }
function _immSpend(amount, why) {
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') return GAME.mut.money.spend(amount, why); } catch (e) {}
  return false;
}
function _immFeed(dept, actor, text, kind) {
  try { if (typeof feedAdd === 'function') { feedAdd(dept, actor, text, kind || '经营'); return; } } catch (e) {}
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.say === 'function') SIM.say(dept, actor, text, kind || '经营'); } catch (e) {}
}
function _immLog(kind, text, ref) {
  try { if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') EVLOG.record({ kind: 'immersion.' + kind, day: _immDay(), text: text || '', ref: ref || '' }); } catch (e) {}
}
function _immEmps() {
  try { if (typeof GAME !== 'undefined' && GAME.state && Array.isArray(GAME.state.employees.list)) return GAME.state.employees.list; } catch (e) {}
  try { if (typeof EMP !== 'undefined' && Array.isArray(EMP)) return EMP; } catch (e) {}
  return [];
}
function _immEmpById(id) { var l = _immEmps(); for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i]; return null; }
function _immEmpByName(name) { var l = _immEmps(); for (var i = 0; i < l.length; i++) if (l[i] && l[i].name === name) return l[i]; return null; }
function _immStores() {
  try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeList === 'function') return GAME.sel.storeList() || []; } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME.state) return GAME.state.stores.list || []; } catch (e) {}
  return [];
}
function _immStoreById(id) { var l = _immStores(); for (var i = 0; i < l.length; i++) if (l[i] && String(l[i].id) === String(id)) return l[i]; return null; }
function _immDepts() {
  try { if (typeof GAME !== 'undefined' && GAME.state && Array.isArray(GAME.state.depts.list)) return GAME.state.depts.list; } catch (e) {}
  try { if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) return DEPTS; } catch (e) {}
  return [];
}
function _immDeptById(id) { var l = _immDepts(); for (var i = 0; i < l.length; i++) if (l[i] && l[i].id === id) return l[i]; return null; }
function _immDeptLeadName(d) {
  if (!d || !d.lead) return '';
  try { if (typeof leadName === 'function') return leadName(d); } catch (e) {}
  var parts = String(d.lead).split('·').map(function (s) { return s.trim(); });
  return parts.length > 1 ? parts[1] : parts[0];
}
function _immPidOf(person) {
  try { if (typeof portraitPid === 'function') return portraitPid(person) || 0; } catch (e) {}
  return 0;
}
function _immBandOf(emp) {
  /* 薪档 [下限, 上限]（月薪，元）；DEPT_POS 未加载时回退 ¥7–9k */
  try {
    if (typeof DEPT_POS !== 'undefined' && DEPT_POS && emp) {
      var pos = (DEPT_POS[emp.dept] || []).find(function (p) { return p[0] === emp.slot; }) || (DEPT_POS[emp.dept] || [])[0];
      if (pos && pos[3]) {
        var m = String(pos[3]).replace(/¥|k/g, '').split('–');
        return [+(m[0] || 7) * 1000, +(m[1] || 9) * 1000];
      }
    }
  } catch (e) {}
  return [7000, 9000];
}
function _immCash() { try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.cash === 'function') return GAME.sel.cash(); } catch (e) {} try { if (typeof GAME_CASH === 'number') return GAME_CASH; } catch (e) {} return 0; }
function _immPayrollTotal() {
  try { if (typeof SIM !== 'undefined' && typeof SIM.calcPayrollSummary === 'function') return SIM.calcPayrollSummary().totalCost || 0; } catch (e) {}
  var n = 0, l = _immEmps(); for (var i = 0; i < l.length; i++) n += (l[i].salary || 0);
  return n;
}
function _immOp385Daily() { try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.op385DailyInterest === 'function') return GAME.sel.op385DailyInterest(); } catch (e) {} return 0; }
function _immApprovedPendingSum() {
  var n = 0;
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.approvals.list : null;
    if (Array.isArray(list)) for (var i = 0; i < list.length; i++) if (list[i] && list[i].status === '已批准' && !list[i].execDone) n += (list[i].amount || 0);
  } catch (e) {}
  return n;
}
function _immMemAdd(e, text, kind) { try { if (typeof memAdd === 'function') { memAdd(e, text, kind || '工作'); return; } } catch (e) {} if (e && Array.isArray(e.memory)) { e.memory.unshift({ day: _immDay(), text: text, kind: kind || '工作' }); if (e.memory.length > 8) e.memory.length = 8; } }
function _immImpulse(storeId, seg, delta, lagDays, kind) {
  try {
    if (typeof CUST !== 'undefined' && CUST && typeof CUST.addImpulse === 'function') return CUST.addImpulse(storeId, seg, delta, lagDays, kind);
    if (typeof custAddImpulse === 'function') return custAddImpulse(storeId, seg, delta, lagDays, kind);
  } catch (e) {}
  return 0;
}
function _immAddTask(task) {
  try { if (typeof SIM !== 'undefined' && SIM.data && typeof SIM.data.addTask === 'function') return SIM.data.addTask(task); } catch (e) {}
  try { if (typeof XTASK !== 'undefined' && Array.isArray(XTASK)) { XTASK.unshift(task); return true; } } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && Array.isArray(GAME.state.cross.task)) { GAME.state.cross.task.unshift(task); return true; } } catch (e) {}
  return false;
}

/* ---------- 状态：懒种子（旧档缺域补齐，不造历史） ---------- */
function immState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.immersion : null; } catch (e) { st = null; }
  if (!st || typeof st !== 'object' || Array.isArray(st)) { /* v2.81 整域损坏（字符串/数字/布尔/数组）同样重建种子，不抛错不毒档自续 */
    st = {
      queue: [], current: null, doneLog: [], lastMorningDay: -1,
      prestige: { value: 60, title: '稳健经营者', pressLine: '', day: -1 },
      supplier: {
        index: {}, hist: {}, lock: {}, strain: {}, alt: {}, noTalkUntil: {},
        onTime: { total: 100, on: 92 }, day: -1,
      },
      talkLog: {}, topPerfLog: {}, praiseOnlyLog: {}, praiseLog: {}, scoldLog: {},
      rectifyLog: {}, budgetHold: {}, rivalRapport: {}, pressDeclined: 0,
      pressCooldownUntil: 0, pressLastDay: -999, repHistory: [], complaintLetterDay: {},
      payrollCeremony: true, payrollSignedDay: -1, payrollSlipPreview: null,
      promoBurn: {}, promoActive: {}, meetingLog: { lastWeek: -1, lastDay: -1, queuedWeek: -1, extraWeek: -1 },
      toastBuffer: [], seq: 0, delisted: {}, mgrs: {},
      storeOps: { diag: {}, fixes: [], auth: {}, incidents: [], mystery: {}, reports: [], lastTickDay: -1, seq: 0 }, // v2.42
    };
    for (var c = 0; c < IMM_SUPPLIER_CATS.length; c++) { st.supplier.index[IMM_SUPPLIER_CATS[c]] = IMM_SUPPLIER_SEED[IMM_SUPPLIER_CATS[c]]; st.supplier.hist[IMM_SUPPLIER_CATS[c]] = []; }
    try { if (typeof GAME !== 'undefined' && GAME && GAME.state) GAME.state.immersion = st; } catch (e) {}
  }
  /* 旧档缺字段逐项补齐（只补形状，不补历史数字） */
  if (!Array.isArray(st.queue)) st.queue = [];
  if (!Array.isArray(st.doneLog)) st.doneLog = [];
  if (typeof st.lastMorningDay !== 'number') st.lastMorningDay = -1;
  if (!st.prestige) st.prestige = { value: 60, title: '稳健经营者', pressLine: '', day: -1 };
  if (!st.supplier) st.supplier = { index: {}, hist: {}, lock: {}, strain: {}, alt: {}, noTalkUntil: {}, onTime: { total: 100, on: 92 }, day: -1 };
  if (!st.supplier.index) st.supplier.index = {};
  if (!st.supplier.hist) st.supplier.hist = {};
  if (!st.supplier.lock) st.supplier.lock = {};
  if (!st.supplier.strain) st.supplier.strain = {};
  if (!st.supplier.alt) st.supplier.alt = {};
  if (!st.supplier.noTalkUntil) st.supplier.noTalkUntil = {};
  if (!st.supplier.onTime) st.supplier.onTime = { total: 100, on: 92 };
  if (typeof st.supplier.day !== 'number') st.supplier.day = -1;
  for (var k = 0; k < IMM_SUPPLIER_CATS.length; k++) {
    if (typeof st.supplier.index[IMM_SUPPLIER_CATS[k]] !== 'number') st.supplier.index[IMM_SUPPLIER_CATS[k]] = IMM_SUPPLIER_SEED[IMM_SUPPLIER_CATS[k]];
    if (!Array.isArray(st.supplier.hist[IMM_SUPPLIER_CATS[k]])) st.supplier.hist[IMM_SUPPLIER_CATS[k]] = [];
  }
  var maps = ['talkLog', 'topPerfLog', 'praiseOnlyLog', 'praiseLog', 'scoldLog', 'rectifyLog', 'budgetHold', 'rivalRapport', 'complaintLetterDay', 'promoBurn', 'promoActive', 'delisted', 'mgrs'];
  for (var m = 0; m < maps.length; m++) if (!st[maps[m]] || typeof st[maps[m]] !== 'object') st[maps[m]] = {};
  if (!st.meetingLog) st.meetingLog = { lastWeek: -1, lastDay: -1, queuedWeek: -1, extraWeek: -1 };
  if (!Array.isArray(st.toastBuffer)) st.toastBuffer = [];
  if (!Array.isArray(st.repHistory)) st.repHistory = [];
  if (typeof st.seq !== 'number') st.seq = 0;
  if (typeof st.payrollCeremony !== 'boolean') st.payrollCeremony = true;
  if (typeof st.payrollSignedDay !== 'number') st.payrollSignedDay = -1;
  if (typeof st.pressDeclined !== 'number') st.pressDeclined = 0;
  if (typeof st.pressCooldownUntil !== 'number') st.pressCooldownUntil = 0;
  if (typeof st.pressLastDay !== 'number') st.pressLastDay = -999;
  if (!st.storeOps || typeof st.storeOps !== 'object') st.storeOps = { diag: {}, fixes: [], auth: {}, incidents: [], mystery: {}, reports: [], lastTickDay: -1, seq: 0 };
  var so = st.storeOps;
  ['diag', 'auth', 'mystery'].forEach(function (k) { if (!so[k] || typeof so[k] !== 'object') so[k] = {}; });
  ['fixes', 'incidents', 'reports'].forEach(function (k) { if (!Array.isArray(so[k])) so[k] = []; });
  if (typeof so.lastTickDay !== 'number') so.lastTickDay = -1;
  if (typeof so.seq !== 'number') so.seq = 0;
  return st;
}
function immEnsure() { return immState(); }

/* ---------- 队列核心 ---------- */
function _immPriorityOf(item) {
  if (item.kind === 'crisis') {
    var left = (typeof item.dueDay === 'number') ? item.dueDay - _immDay() : 99;
    return left <= 1 ? IMM_PRIORITY.crisisUrgent : IMM_PRIORITY.crisis;
  }
  if (item.kind === 'talk' && item.payload && item.payload.sub === 'leave') return IMM_PRIORITY.talkLeave;
  if (item.kind === 'ask' && item.payload && item.payload.sub === 'cash') return IMM_PRIORITY.askCash;
  return IMM_PRIORITY[item.kind] || 40;
}
function _immValidate(item) {
  /* 校验 payload 引用的源对象仍存在（危机已结案、投诉已处理、订单已签收则丢弃） */
  try {
    var p = item.payload || {};
    if (item.kind === 'crisis') {
      if (typeof crisisState === 'function') {
        var cs = crisisState();
        var ok = false;
        if (p.caseId && Array.isArray(cs.active)) ok = cs.active.some(function (x) { return x.id === p.caseId && x.state === '进行中'; });
        if (!ok && p.omenId && Array.isArray(cs.omens)) ok = cs.omens.some(function (x) { return x.id === p.omenId && !x.resolved; });
        return ok;
      }
      return true;
    }
    if (item.kind === 'complaint') {
      if (typeof custState === 'function') {
        var c = custState().complaints.filter(function (x) { return x.id === p.complaintId; })[0];
        return !!c && !c.handled;
      }
      return true;
    }
    if (item.kind === 'delivery') {
      if (typeof delivState === 'function') {
        var o = delivState().orders.filter(function (x) { return x.id === p.orderId; })[0];
        return !!o && !!o.anomaly && ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0;
      }
      return true;
    }
    if (item.kind === 'pay') {
      if (Array.isArray(p.apprIds)) {
        var list = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.approvals.list : null;
        if (Array.isArray(list)) return p.apprIds.some(function (id) { var a = list.filter(function (x) { return x.id === id; })[0]; return a && a.status === '已批准' && !a.execDone; });
      }
      return true;
    }
    if (item.kind === 'rival') {
      if (typeof rivalState === 'function') {
        var rs = rivalState();
        if (p.rivalStoreId && Array.isArray(rs.stores)) return rs.stores.some(function (x) { return x.id === p.rivalStoreId; });
      }
      return true;
    }
    if (item.kind === 'talk' || (item.kind === 'ask' && item.payload && item.payload.sub === 'leave')) {
      if (p.empId) return !!_immEmpById(p.empId);
      return true;
    }
  } catch (e) { return true; }
  return true;
}
function immEnqueue(item) {
  if (!item || typeof item !== 'object' || !item.kind) return null;
  var st = immState();
  var day = _immDay();
  item.payload = item.payload || {};
  item.sourceKey = item.sourceKey || (item.kind + '|' + day + '|' + (st.seq + 1));
  /* ① 同源去重：同 sourceKey 未处理事项已存在则不重复入队，只更新 payload */
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (q.sourceKey === item.sourceKey && ['queued', 'showing', 'snoozed'].indexOf(q.status) >= 0) {
      q.payload = item.payload;
      if (item.body) q.body = item.body;
      return q;
    }
  }
  /* ② 校验源对象仍存在 */
  if (!_immValidate(item)) return null;
  st.seq++;
  var it = {
    id: 'IMM-' + day + '-' + st.seq, kind: item.kind,
    title: item.title || '', speaker: item.speaker || { name: '', pid: 0, role: '', from: '' },
    body: item.body || '', options: item.options || [], payload: item.payload,
    priority: _immPriorityOf(item), createdDay: day, dueDay: (typeof item.dueDay === 'number') ? item.dueDay : null,
    snoozedUntil: 0, status: 'queued', sourceKey: item.sourceKey,
    canSnooze: (typeof item.canSnooze === 'boolean') ? item.canSnooze : ['crisis', 'payroll'].indexOf(item.kind) < 0,
  };
  st.queue.push(it);
  _immLog('enqueue', it.kind + ' 入队：' + it.title, it.id);
  return it;
}
function _immRequeueSnoozed(st) {
  var now = _immAbs();
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (q.status === 'snoozed' && q.snoozedUntil <= now) { q.status = 'queued'; q.snoozedUntil = 0; }
  }
}
/* #9：源对象已不在的事项直接结案丢弃（不返回 ok:false 晾住玩家）。
 * 配送单已签收/清理记 expired，其余（危机已结案、投诉已处理等）记 resolved。 */
function _immDiscardStale(item) {
  var st = immState();
  var result = item.kind === 'delivery' ? 'expired' : 'resolved';
  item.status = 'done';
  if (st.current === item.id) st.current = null;
  st.doneLog.unshift({ id: item.id, kind: item.kind, title: item.title, day: _immDay(), result: result, sourceKey: item.sourceKey });
  if (st.doneLog.length > 100) st.doneLog.length = 100;
  _immLog('stale', item.kind + ' 源对象已不在，自动结案：' + item.title + '（' + result + '）', item.id);
}
function immShowNext() {
  var st = immState();
  immExpireSweep(_immDay()); /* 每次出队前先跑一遍过期结算，当天即自愈 */
  _immRequeueSnoozed(st);
  for (;;) {
    var cur = null;
    for (var i = 0; i < st.queue.length; i++) if (st.queue[i].status === 'showing') cur = st.queue[i];
    if (cur) {
      if (_immValidate(cur)) return cur;
      _immDiscardStale(cur);
      continue;
    }
    var best = null;
    for (var j = 0; j < st.queue.length; j++) {
      var q = st.queue[j];
      if (q.status !== 'queued') continue;
      if (!best || q.priority > best.priority || (q.priority === best.priority && (q.createdDay < best.createdDay || (q.createdDay === best.createdDay && q.id < best.id)))) best = q;
    }
    if (!best) return null;
    if (!_immValidate(best)) { _immDiscardStale(best); continue; }
    best.status = 'showing';
    st.current = best.id;
    return best;
  }
}
function immDequeue() { return immShowNext(); }
function immGetCurrent() {
  var st = immState();
  if (!st.current) return null;
  for (var i = 0; i < st.queue.length; i++) if (st.queue[i].id === st.current && st.queue[i].status === 'showing') return st.queue[i];
  return null;
}
function immQueueList() {
  var st = immState();
  _immRequeueSnoozed(st);
  var out = st.queue.filter(function (q) { return ['queued', 'showing', 'snoozed'].indexOf(q.status) >= 0; });
  out.sort(function (a, b) { return (b.priority - a.priority) || (a.createdDay - b.createdDay) || (a.id < b.id ? -1 : 1); });
  return out;
}
/* ---------- 待办按类别看（v2.64，只读现算） ----------
 * 传了事项清单就只看清单、不碰状态；没传才读眼下队列
 * （与打开待办读的是同一份）。筛选不改顺序、不改事项、
 * 不落键，选了哪一类只记在界面手里，不进存档。 */
function _immTodoCatDef(categoryId) {
  for (var i = 0; i < IMM_TODO_CATEGORIES.length; i++) {
    if (IMM_TODO_CATEGORIES[i].id === categoryId) return IMM_TODO_CATEGORIES[i];
  }
  return IMM_TODO_CATEGORIES[0]; /* 不认识的类别按全部看，不白屏 */
}
function immTodoCategoryOf(kind) {
  for (var i = 1; i < IMM_TODO_CATEGORIES.length; i++) {
    var c = IMM_TODO_CATEGORIES[i];
    if (c.kinds && c.kinds.indexOf(kind) >= 0) return c.id;
  }
  return 'other';
}
function immTodoFilter(categoryId, items) {
  var list = Array.isArray(items) ? items : immQueueList();
  var def = _immTodoCatDef(categoryId);
  if (def.id === 'all') return list.slice();
  return list.filter(function (q) {
    return q && immTodoCategoryOf(q.kind) === def.id;
  });
}
function immTodoCategories(items) {
  var list = Array.isArray(items) ? items : immQueueList();
  var counts = { all: list.length };
  list.forEach(function (q) {
    var id = immTodoCategoryOf(q && q.kind);
    counts[id] = (counts[id] || 0) + 1;
  });
  return IMM_TODO_CATEGORIES.filter(function (c) {
    return c.id !== 'other' || counts.other > 0;
  }).map(function (c) {
    return { id: c.id, label: c.label, count: counts[c.id] || 0,
      kinds: c.kinds ? c.kinds.slice() : null, empty: c.empty };
  });
}
function immTodoEmptyText(categoryId) {
  return _immTodoCatDef(categoryId).empty;
}
function immCloseCurrent(result) {
  var st = immState();
  var cur = immGetCurrent();
  if (!cur) return immShowNext();
  cur.status = 'done';
  st.doneLog.unshift({ id: cur.id, kind: cur.kind, title: cur.title, day: _immDay(), result: result || 'done', sourceKey: cur.sourceKey });
  if (st.doneLog.length > 100) st.doneLog.length = 100;
  st.current = null;
  _immLog('close', cur.kind + ' 已处理：' + cur.title + '（' + (result || 'done') + '）', cur.id);
  return immShowNext();
}
function immSnooze(id) {
  var st = immState();
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (q.id !== id) continue;
    if (!q.canSnooze) return { ok: false, reason: '这件事不能稍后，得现在定' };
    if (q.status !== 'showing' && q.status !== 'queued') return { ok: false, reason: '这件事已经处理过了' };
    q.status = 'snoozed';
    q.snoozedUntil = _immAbs() + 240; /* 当天游戏内 4 小时后或下次日界重新排队 */
    if (st.current === id) st.current = null;
    if (q.kind === 'morning') st.lastMorningDay = _immDay(); /* 晨报稍后后当天不再弹 */
    _immLog('snooze', q.kind + ' 稍后再说：' + q.title, q.id);
    return { ok: true };
  }
  return { ok: false, reason: '找不到这件事' };
}
function immExpireSweep(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  var expired = [];
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (['queued', 'snoozed', 'showing'].indexOf(q.status) < 0) continue;
    var due = (typeof q.dueDay === 'number') ? q.dueDay : q.createdDay + 7;
    if (q.kind === 'morning') due = q.createdDay; /* 晨报只当天有效 */
    if (day <= due) continue;
    q.status = 'expired';
    if (st.current === q.id) st.current = null;
    /* 按各条写明的过期后果结算（危机/投诉按原系统自然升级，此处只记账；员工找老板按 §3 #8 扣满意度） */
    var note = '过期未处理';
    if (q.kind === 'talk' && q.payload) {
      var e = q.payload.empId ? _immEmpById(q.payload.empId) : null;
      if (e) {
        var pen = q.payload.sub === 'leave' ? -5 : -3;
        e.satisfaction = _immClamp((e.satisfaction || 70) + pen, 15, 98);
        note = '三天没回应，' + e.name + '的满意度降了 ' + (-pen) + ' 分';
        _immFeed('人力资源中心', e.name, '等了三天没等到老板一句话，心里凉了半截', '人事');
      }
    }
    if (q.kind === 'payroll') {
      /* 次日仍未发：撤下待发单据，走 disbursePayroll 现有欠薪逻辑 */
      _immPayrollDropPreview();
      try { if (typeof SIM !== 'undefined' && typeof SIM.disbursePayroll === 'function') SIM.disbursePayroll(); } catch (err) {}
      note = '发薪单据过期未签，已按欠薪流程走';
    }
    st.doneLog.unshift({ id: q.id, kind: q.kind, title: q.title, day: day, result: 'expired', sourceKey: q.sourceKey });
    if (st.doneLog.length > 100) st.doneLog.length = 100;
    _immFeed('CEO 办公室', '林静姝', '「' + q.title + '」过期了：' + note, '经营');
    _immLog('expire', q.kind + ' 过期：' + q.title + '（' + note + '）', q.id);
    expired.push(q.id);
  }
  return expired;
}
function immRestore() {
  var st = immState();
  var fixed = 0;
  for (var i = 0; i < st.queue.length; i++) if (st.queue[i].status === 'showing') { st.queue[i].status = 'queued'; fixed++; }
  st.current = null;
  var expired = immExpireSweep(_immDay());
  immPrestige(true);
  _immLog('restore', '读档恢复：' + fixed + ' 件进行中事项改回排队，' + expired.length + ' 件过期结算', '');
  return { fixed: fixed, expired: expired.length };
}

/* ---------- toast 缓冲（§1.2：弹窗期间 toast 不盖弹窗） ----------
 * v2.82 同名清理：界面层 immersion-ui.js 拼在后面，其 immToastGuard(msg) /
 * immFlushToastBuffer() 桥接 ImmUI 缓冲，是 toastMsg 实际调用的活版本；
 * 本文件逻辑层这对同名函数长期被覆盖、从未在拼版里生效。改名保留逻辑层
 * 缓冲（immToastBuffer 入队 + 下方吐出），避免再与界面层同名互相覆盖。 */
function immLogicToastGuard() { return !!immGetCurrent(); }
function immToastBuffer(text) {
  var st = immState();
  st.toastBuffer.push(String(text || ''));
  if (st.toastBuffer.length > 5) {
    var dropped = st.toastBuffer.length - 5;
    st.toastBuffer.splice(0, dropped);
    st.toastBuffer.push('另有 ' + dropped + ' 条消息');
  }
  return st.toastBuffer.length;
}
function immLogicFlushToastBuffer() {
  var st = immState();
  var out = st.toastBuffer.slice();
  st.toastBuffer = [];
  for (var i = 0; i < out.length; i++) {
    try { if (typeof toastMsg === 'function') toastMsg(out[i]); } catch (e) {}
  }
  return out.length;
}

/* ---------- #7 / §2 老板声望与头衔 ---------- */
function immPrestige(force) {
  var st = immState();
  var day = _immDay();
  if (!force && st.prestige && st.prestige.day === day) return st.prestige;
  /* 品牌口碑：8 家详细店加权口碑均值（无数据取 60） */
  var rep = 60, n = 0, sum = 0;
  try {
    var stores = _immStores();
    for (var i = 0; i < stores.length; i++) {
      if (typeof custWeightedRep === 'function') { sum += custWeightedRep(stores[i]); n++; }
    }
    if (n > 0) rep = _immClamp(Math.round(sum / n), 0, 100);
  } catch (e) {}
  /* 估值档：只读 valLatestSummary 中值 midC（分）；无报告 40，不自造 */
  var valTier = 40;
  try {
    if (typeof valLatestSummary === 'function') {
      var s = valLatestSummary();
      if (s && typeof s.midC === 'number') {
        if (s.midC < 5000000000) valTier = 30;
        else if (s.midC < 200000000000) valTier = 55;
        else if (s.midC < 1000000000000) valTier = 75;
        else valTier = 90;
      }
    }
  } catch (e) {}
  /* 门店档 */
  var storeCount = 0;
  try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.storeCount === 'function') storeCount = GAME.sel.storeCount(); } catch (e) {}
  var storeTier = storeCount < 20 ? 30 : storeCount < 70 ? 55 : storeCount < 150 ? 75 : 90;
  /* 现金健康档：现金对比下月刚性支出（发薪 + 经营贷日息×30） */
  var rigid = _immPayrollTotal() + _immOp385Daily() * 30;
  var cash = _immCash();
  var cashTier = rigid <= 0 ? 90 : cash < rigid ? 20 : cash < rigid * 3 ? 60 : 90;
  var value = _immClamp(Math.round(
    IMM_PRESTIGE_WEIGHTS.rep * rep + IMM_PRESTIGE_WEIGHTS.val * valTier +
    IMM_PRESTIGE_WEIGHTS.stores * storeTier + IMM_PRESTIGE_WEIGHTS.cash * cashTier), 0, 100);
  var title = '新锐掌舵人';
  for (var t = 0; t < IMM_PRESTIGE_TITLES.length; t++) if (value >= IMM_PRESTIGE_TITLES[t][0]) { title = IMM_PRESTIGE_TITLES[t][1]; break; }
  /* 媒体评价一句：口碑 <45 优先差评向；7 天内有新店开业优先开业句；否则按声望档 */
  var pressLine = '';
  var newStore = false;
  try {
    var sl = _immStores();
    for (var j = 0; j < sl.length; j++) { var od = sl[j].openDay || sl[j]._openDay || sl[j].openedDay; if (typeof od === 'number' && day - od >= 0 && day - od <= 7) { newStore = true; break; } }
  } catch (e) {}
  if (rep < 45) pressLine = IMM_LINES.pressLine.lowRep;
  else if (newStore) pressLine = IMM_LINES.pressLine.newStore;
  else if (value >= 80) pressLine = IMM_LINES.pressLine.high;
  else if (value >= 60) pressLine = IMM_LINES.pressLine.mid;
  else pressLine = IMM_LINES.pressLine.low;
  st.prestige = { value: value, title: title, pressLine: pressLine, day: day, rep: rep, valTier: valTier, storeTier: storeTier, cashTier: cashTier };
  return st.prestige;
}

/* ---------- #1 秘书晨报 ---------- */
function immMorningBrief(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  if (st.lastMorningDay === day) return null;
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (q.kind === 'morning' && q.createdDay === day && ['queued', 'showing', 'snoozed'].indexOf(q.status) >= 0) return q;
  }
  var lines = { greet: IMM_LINES.morning.greet };
  /* ① 昨日营收 */
  try {
    if (typeof SIM !== 'undefined' && SIM.lastSettle) {
      var ls = SIM.lastSettle;
      lines.settle = { rev: ls.rev || 0, profit: ls.profit || 0, topStore: ls.topStore || '', warnCount: ls.warnCount || 0 };
    } else lines.settle = null;
  } catch (e) { lines.settle = null; }
  /* ② 今日最急 3 件（取自队列最高优先级） */
  var urg = immQueueList().filter(function (x) { return x.kind !== 'morning'; }).slice(0, 3).map(function (x) { return x.title; });
  lines.urgent = urg;
  /* ③ 天气与竞品 */
  var wf = 1.0;
  try { if (typeof SIM !== 'undefined' && typeof SIM.weatherFactor === 'function') wf = SIM.weatherFactor(day); } catch (e) {}
  lines.weather = wf >= 1 ? '晴' : wf >= 0.92 ? '多云' : wf >= 0.85 ? '有雨' : '大雨';
  lines.weatherFactor = wf;
  lines.rivalText = IMM_LINES.morning.noRival;
  try {
    if (typeof rivalActiveActions === 'function') {
      var acts = rivalActiveActions();
      if (acts && acts.length) lines.rivalText = acts[0].text || (acts[0].brandName + '有新动作');
    }
  } catch (e) {}
  /* ④ 待审批 */
  var apprCount = 0, apprMax = null;
  try {
    if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.pendingApprCount === 'function') apprCount = GAME.sel.pendingApprCount();
    var list = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.approvals.list : null;
    if (Array.isArray(list)) list.forEach(function (a) { if (a && a.status === '待审批' && (!apprMax || (a.amount || 0) > (apprMax.amount || 0))) apprMax = { title: a.title, amount: a.amount || 0, id: a.id }; });
  } catch (e) {}
  lines.apprCount = apprCount; lines.apprMax = apprMax;
  /* ⑤ 现金够不够（对比本月剩余刚性支出） */
  var dayInMonth = ((day - 1) % 30) + 1;
  var restDays = Math.max(1, 30 - dayInMonth + 1);
  var rigidLeft = _immPayrollTotal() * (restDays / 30) + _immOp385Daily() * restDays;
  var cash = _immCash();
  lines.cash = cash; lines.rigidLeft = Math.round(rigidLeft);
  lines.cashVerdict = cash >= rigidLeft ? IMM_LINES.morning.cashOk : cash >= rigidLeft * 0.6 ? IMM_LINES.morning.cashTight : IMM_LINES.morning.cashShort;
  var pr = immPrestige(true);
  lines.prestige = { value: pr.value, title: pr.title, pressLine: pr.pressLine };
  return immEnqueue({
    kind: 'morning', title: '早安，董事长', sourceKey: 'morning-' + day,
    speaker: { name: '林静姝', pid: 1, role: '董事会秘书', from: 'CEO 办公室' },
    body: IMM_LINES.morning.greet, payload: { lines: lines },
    options: [
      { id: 'ok', label: '知道了', hint: '晨报只汇报，不花钱' },
      { id: 'urgent', label: '去处理最急的一件', hint: '直接打开队首事项' },
    ],
  });
}

/* ---------- #2 员工主动请示弹窗 ---------- */
function _immAskBadReviewItems(day) {
  var out = [];
  try {
    if (typeof custState !== 'function') return out;
    var cs = custState();
    var byStore = {};
    for (var i = 0; i < cs.complaints.length; i++) {
      var c = cs.complaints[i];
      if (c.handled || (day - (c.day || 0)) > 3) continue;
      byStore[c.storeId] = (byStore[c.storeId] || 0) + 1;
    }
    for (var sid in byStore) {
      if (byStore[sid] >= 3) out.push({ storeId: isNaN(+sid) ? sid : +sid, count: byStore[sid] });
    }
  } catch (e) {}
  return out;
}
function _immStoreMgrPid(storeId) {
  var list = _immStores();
  for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(storeId)) return 204 + i;
  return 204;
}
/* #4 店长记录：8 名店长不在 203 人总部花名册里，只在 portraits.js
 *（pid 204–211，第四列即门店名）与门店 mgr 字段里。店→店长按店名落点
 * 配（与 suite.js mgrForStore 同口径，不靠数组顺序轮配）；满意度/心情/
 * 压力落点在 immersion 状态的 mgrs[storeId] 里，随存档走（format 仍为 1）。 */
function _immMgrPidForStore(s) {
  if (!s) return 0;
  try {
    if (typeof PORTRAIT_DATA !== 'undefined' && Array.isArray(PORTRAIT_DATA)) {
      for (var i = 0; i < PORTRAIT_DATA.length; i++) {
        var r = PORTRAIT_DATA[i];
        if (r && r[2] === '店长' && r[3] === s.name) return r[0];
      }
    }
  } catch (e) {}
  var pid = _immStoreMgrPid(s.id);
  try { if (typeof PORTRAIT_BY_PID !== 'undefined' && PORTRAIT_BY_PID[pid]) return pid; } catch (e) {}
  return 0; /* 序号超出店长册 pid 204–211：没有对应的店长 */
}
function _immMgrNameForStore(s) {
  if (s && s.mgr) return s.mgr;
  var pid = _immMgrPidForStore(s);
  try { if (pid && typeof portraitName === 'function') { var n = portraitName(pid); if (n) return n; } } catch (e) {}
  return '';
}
function _immMgrRecord(storeId) {
  var s = _immStoreById(storeId);
  if (!s) return null;
  var st = immState();
  var key = String(storeId);
  var rec = st.mgrs[key];
  var pid = _immMgrPidForStore(s);
  var name = _immMgrNameForStore(s);
  if (!rec) {
    if (!name && !pid) return null;
    rec = { pid: pid || 0, name: name, storeId: s.id, storeName: s.name, satisfaction: 70, mood: 70, stress: 40 };
    st.mgrs[key] = rec;
  } else {
    if (pid && !rec.pid) rec.pid = pid;
    if (name && rec.name !== name) rec.name = name;
    if (s.name && rec.storeName !== s.name) rec.storeName = s.name;
    if (typeof rec.satisfaction !== 'number') rec.satisfaction = 70;
    if (typeof rec.mood !== 'number') rec.mood = 70;
    if (typeof rec.stress !== 'number') rec.stress = 40;
  }
  return rec;
}
function immMgrRecord(storeId) { return _immMgrRecord(storeId); }
function _immPoInTransitFor(rowName) {
  try {
    var orders = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.orders === 'function') ? GAME.sel.orders() : [];
    for (var i = 0; i < orders.length; i++) {
      var o = orders[i];
      if (!o || (o[4] !== '已发货' && o[4] !== '待审批')) continue;
      var hay = String(o[1] || '') + String(o[2] || '');
      if (hay && rowName && (hay.indexOf(rowName.slice(0, 2)) >= 0 || rowName.indexOf((o[2] || '').slice(0, 2)) >= 0)) return true;
    }
  } catch (e) {}
  return false;
}
function _immBudgetExecRate(d) {
  var held = 0;
  try { held = (typeof GAME !== 'undefined' && GAME.state && GAME.state.approvals.held) ? (GAME.state.approvals.held[d.id] || 0) : 0; } catch (e) {}
  return (d.used || 0) + held / ((d.budget || 1) * 10000) * 100;
}
function immAskScan(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  var made = [];
  /* ① 差评发酵：同一门店 3 日内未处理投诉 ≥3 条 → 店长请示 */
  var bads = _immAskBadReviewItems(day);
  for (var b = 0; b < bads.length; b++) {
    var s = _immStoreById(bads[b].storeId);
    var sname = s ? s.name : '门店';
    var dishId = null, dishName = '';
    try {
      if (typeof dishState === 'function') {
        var ds = dishState();
        if (ds && Array.isArray(ds.menu) && ds.menu.length) {
          dishId = ds.menu[0];
          if (typeof dishById === 'function') { var dd = dishById(dishId); dishName = dd ? dd.name : ''; }
        }
      }
    } catch (e) {}
    var it1 = immEnqueue({
      kind: 'ask', title: sname + '差评压不住了', sourceKey: 'ask-badreview-' + bads[b].storeId + '-' + day,
      speaker: { name: '', pid: _immStoreMgrPid(bads[b].storeId), role: '店长', from: sname },
      body: IMM_LINES.ask.badReview.replace('{store}', sname),
      payload: { sub: 'badreview', storeId: bads[b].storeId, storeName: sname, count: bads[b].count, dishId: dishId, dishName: dishName },
      options: [
        { id: 'takedown', label: '先下架这道菜', hint: dishName ? '「' + dishName + '」从菜单下架' : '把出事的菜先下架' },
        { id: 'watch', label: '先不管，盯着', hint: '两天后仍未处理会继续升级' },
      ],
    });
    if (it1) made.push(it1.id);
  }
  /* ② 离职风险：computeIntent ≥ 75 → HR 总监请示 */
  try {
    if (typeof computeIntent === 'function') {
      var emps = _immEmps();
      for (var e = 0; e < emps.length; e++) {
        var emp = emps[e];
        if (!emp) continue;
        var intent = computeIntent(emp);
        if (intent < 75) continue;
        var key = 'ask-leave-' + emp.id;
        var talked = st.talkLog['leave-talk-' + emp.id] || 0;
        if (talked >= 2) continue; /* 谈心后 7 天内若仍 ≥75 只再入队一次（本轮最多谈两次） */
        var it2 = immEnqueue({
          kind: 'ask', title: emp.name + '可能要走', sourceKey: key + '-' + day,
          speaker: { name: '林小梅', pid: 111, role: 'HR 总监', from: '人力资源中心' },
          body: IMM_LINES.ask.leaveRisk.replace('{name}', emp.name),
          payload: { sub: 'leave', empId: emp.id, empName: emp.name, intent: intent },
          options: [
            { id: 'talk', label: '你先去谈，留人要紧', hint: '满意度 +6，压力 -5' },
            { id: 'wait', label: '先放一放', hint: '仍可能按正常流程离职' },
          ],
        });
        if (it2) made.push(it2.id);
      }
    }
  } catch (e) {}
  /* ③ 供应商断供：库存任一食材可用 <2 天且当日无在途采购单 → 采购经理请示 */
  try {
    var strain = st.supplier.strain || {};
    var low = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.lowStock === 'function') ? GAME.sel.lowStock() : [];
    for (var l = 0; l < low.length; l++) {
      var row = low[l];
      var rname = row[0] || '';
      /* 压价失败后的 7 天：断供阈值从 <2 收紧为 <3（更容易触发） */
      var strained = false;
      for (var cat in strain) if (strain[cat] && strain[cat].untilDay >= day && (rname.indexOf(cat.slice(0, 1)) >= 0 || String(row[2] || '').indexOf(cat) >= 0)) strained = true;
      if (_immPoInTransitFor(rname)) continue;
      var it3 = immEnqueue({
        kind: 'ask', title: rname + '快断供了', sourceKey: 'ask-supply-' + rname + '-' + day,
        speaker: { name: '贾春梅', pid: 53, role: '采购经理', from: '供应链中心' },
        body: IMM_LINES.ask.lowStock.replace('{supplier}', '白云肉联'),
        payload: { sub: 'supply', itemName: rname, daysLeft: row[3] || 0, strained: strained },
        options: [
          { id: 'alt', label: '换备选供应商，先保住菜单', hint: '发起一笔备选采购审批' },
          { id: 'limit', label: '先限量供应', hint: '该店健康 -1' },
        ],
      });
      if (it3) made.push(it3.id);
    }
  } catch (e) {}
  /* ④ 现金告急：现金 < 下 7 天刚性支出 → 财务总监请示 */
  try {
    var rigid7 = _immPayrollTotal() / 30 * 7 + _immOp385Daily() * 7 + _immApprovedPendingSum();
    if (_immCash() < rigid7) {
      var it4 = immEnqueue({
        kind: 'ask', title: '账上现金只够撑一周', sourceKey: 'ask-cash-' + day,
        speaker: { name: '郑会计', pid: 98, role: '财务总监', from: '财务管理中心' },
        body: IMM_LINES.ask.cash,
        payload: { sub: 'cash', cash: _immCash(), rigid7: Math.round(rigid7) },
        options: [
          { id: 'loan', label: '去谈一笔经营贷', hint: '去财务管理中心，银行贷款在「银行与融资」里谈，年利率 3.85%' },
          { id: 'delay', label: '先缓一缓待付款', hint: '打开待执行审批清单自选缓付' },
        ],
      });
      if (it4) made.push(it4.id);
    }
  } catch (e) {}
  /* ⑤ 预算超 90%：任一部门预算执行率 ≥90% → 该部门总监请示 */
  try {
    var depts = _immDepts();
    for (var d = 0; d < depts.length; d++) {
      var dep = depts[d];
      var rate = _immBudgetExecRate(dep);
      if (rate < 90) continue;
      var lead = _immDeptLeadName(dep);
      var it5 = immEnqueue({
        kind: 'ask', title: dep.name + '预算用了九成', sourceKey: 'ask-budget-' + dep.id + '-' + day,
        speaker: { name: lead, pid: _immPidOf(lead), role: '部门总监', from: dep.name },
        body: IMM_LINES.ask.budget.replace('{dept}', dep.name),
        payload: { sub: 'budget', deptId: dep.id, deptName: dep.name, rate: Math.round(rate), budget: dep.budget || 0 },
        options: [
          { id: 'add', label: '追加 10% 预算', hint: '发起一笔预算调整审批，不直接改数' },
          { id: 'hold', label: '先收一收', hint: '该部门接下来一周不再新发费用申请' },
        ],
      });
      if (it5) made.push(it5.id);
    }
  } catch (e) {}
  return made;
}

/* ---------- #3 审批签字仪式 ---------- */
function immSignData(id) {
  var a = null;
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.approvals.list : null;
    if (Array.isArray(list)) a = list.filter(function (x) { return x.id === id; })[0] || null;
  } catch (e) {}
  if (!a) return null;
  var cur = null;
  try { if (typeof curLevel === 'function') cur = curLevel(a); } catch (e) {}
  return {
    id: a.id, no: a.no, type: a.type, dept: a.dept, applicant: a.applicant,
    applicantPid: _immPidOf(a.applicant), amount: a.amount, title: a.title, detail: a.detail,
    status: a.status, levels: a.levels || [], current: cur, execLabel: a.execLabel || '', money: !!a.money,
  };
}
function immSignAct(id, action, opinion) {
  /* action: approve | reject | return；驳回/退回理由必填（与 renderAppr 校验一致） */
  if (action === 'reject' || action === 'return') {
    if (!opinion || !String(opinion).trim()) return { ok: false, reason: '驳回要写一句话理由' };
  }
  if (typeof apprAct !== 'function') return { ok: false, reason: '审批单现在递不上去，稍后再试' };
  var before = null;
  try { var d0 = immSignData(id); before = d0 ? d0.status : null; } catch (e) {}
  apprAct(id, action, opinion || (action === 'approve' ? '同意' : ''));
  var after = null;
  try { var d1 = immSignData(id); after = d1 ? d1.status : null; } catch (e) {}
  _immLog('sign', '签字' + (action === 'approve' ? '批准' : action === 'reject' ? '驳回' : '退回修改') + '：' + id + '（' + before + ' → ' + after + '）', String(id));
  return { ok: true, action: action, before: before, after: after };
}
function immSignAppr(id, action, opinion) {
  /* 审批卡片按钮入口（appr.js renderAppr 改走这里）：
   * 界面组注册了 immRenderSign 时打开签字仪式弹窗；未注册时直接执行，
   * 行为与旧按钮完全一致（批/驳/退回 + 驳回空理由拦下）。 */
  var data = immSignData(id);
  if (!data) return { ok: false, reason: '找不到这张单子' };
  var st = immState();
  st.pendingSign = { id: id, action: action || 'approve', opinion: opinion || '', day: _immDay() };
  try {
    if (typeof immRenderSign === 'function') { immRenderSign(data, action || 'approve'); return { ok: true, opened: true, data: data }; }
  } catch (e) {}
  return immSignAct(id, action || 'approve', opinion || '');
}

/* ---------- #4 进店视察（轻版） ---------- */
function immStoreVisit(storeId) {
  var s = _immStoreById(storeId);
  if (!s) return null;
  var st = immState();
  var day = _immDay();
  var mgrPid = _immMgrPidForStore(s);
  var mgrName = _immMgrNameForStore(s);
  var mgrRec = _immMgrRecord(storeId); /* 店长满意度/心情/压力以这份记录为准 */
  var cookAvg = null;
  try { if (typeof _custCookAvgMin === 'function') cookAvg = _custCookAvgMin(storeId, day); } catch (e) {}
  var health = s.health || 80;
  var badToday = 0;
  try {
    if (typeof custState === 'function') {
      var cs = custState();
      for (var i = 0; i < cs.complaints.length; i++) if (cs.complaints[i].storeId === storeId && cs.complaints[i].day === day) badToday++;
    }
  } catch (e) {}
  var line = IMM_LINES.visit.good;
  if (health < 70 || badToday >= 2) line = IMM_LINES.visit.bad;
  else if (cookAvg != null && cookAvg >= 16) line = IMM_LINES.visit.slow;
  var cookLabel = cookAvg == null ? '暂无数据' : cookAvg < 16 ? '顺畅' : cookAvg <= 25 ? '偏慢' : '告急';
  var praise = st.praiseLog[storeId];
  var canPraise = !(praise && day - praise.day < 7);
  /* 阶段 5：今日客流按店拆分读顾客日统计适配层 CUST2UI.storeToday（结算真相，
   * 含外卖）；CUST2 未就绪 / 无日统计时回退 SIM.flowState（堂食 + 自提口径，
   * 不含外卖）。无 flowState 时为 null，界面显示「—」，不编数。 */
  var flow = null;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') flow = SIM.flowState(s); } catch (e) {}
  var _ct = null;
  try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.storeToday === 'function') _ct = CUST2UI.storeToday(s); } catch (e) {}
  var _useCt = !!(_ct && _ct.hasDayStats);
  return {
    storeId: storeId, storeName: s.name, health: health, mgrName: mgrName, mgrPid: mgrPid,
    mgrSatisfaction: mgrRec ? mgrRec.satisfaction : null, mgrMood: mgrRec ? mgrRec.mood : null, mgrStress: mgrRec ? mgrRec.stress : null,
    line: line, cookAvg: cookAvg, cookLabel: cookLabel, badToday: badToday,
    todayOrders: _useCt ? _ct.paid : (flow ? (flow.todayPaid || 0) : null),
    todayRev: _useCt ? _ct.rev : (flow ? (flow.todayRev || 0) : null),
    todayArrived: _useCt ? _ct.arrived : (flow ? (flow.todayArrived || 0) : null),
    canPraise: canPraise, praiseCooldownDays: canPraise ? 0 : 7 - (day - praise.day),
  };
}

/* ---------- #4 进店视察 · 重版（v1.8）：推门进店全景 + 后厨状态模拟 ---------- *
 * 在轻版之上补，不拆轻版：汇报句、三按钮后果、7 天表扬冷却、整改结算全部复用
 * 轻版函数。场景里所有数字都读真实数（flowState / _custCookAvgMin / 门店字段），
 * 没有对应真实数的项不显示、不编数。 */
function immStoreScene(storeId) {
  var base = immStoreVisit(storeId);
  if (!base) return null;
  var s = _immStoreById(storeId);
  var flow = null;
  try { if (typeof SIM !== 'undefined' && SIM && typeof SIM.flowState === 'function') flow = SIM.flowState(s); } catch (e) {}
  var f = flow || {};
  var toCook = f.toCook || 0, cooking = f.cooking || 0, ready = f.ready || 0;
  var queue = f.queue || 0, seated = f.seated || 0, lost = f.lost || 0;
  var kitchenNote, hallNote;
  if (!flow) kitchenNote = '后厨这会儿看不到实时动静';
  else if (toCook > cooking && toCook > 0) kitchenNote = '等着下锅的单比灶上做的还多，后厨正在赶';
  else if (cooking > 0 && toCook === 0) kitchenNote = '灶上正做着，单子跟得上';
  else if (cooking === 0 && toCook === 0 && (f.todayPaid || 0) > 0) kitchenNote = '这会儿后厨刚喘口气，单子都出了';
  else kitchenNote = '后厨还没开火';
  if (!flow) hallNote = '前厅这会儿看不到实时动静';
  else if (queue >= 5) hallNote = '门口排起了队，得想办法翻台快一点';
  else if (lost > 0) hallNote = '今天已经有 ' + lost + ' 位客人等不及先走了';
  else if (seated > 0) hallNote = '前厅坐得满满当当，气氛不错';
  else hallNote = '前厅这会儿没什么人';
  var covName = null, covKm = null;
  try {
    if (typeof kitchenCoverage === 'function') {
      var cov = kitchenCoverage(storeId);
      if (cov && cov.kitchen) {
        covName = cov.kitchen.name || null;
        covKm = (typeof cov.distKm === 'number') ? Math.round(cov.distKm * 10) / 10 : null;
      }
    }
  } catch (e) {}
  return {
    storeId: storeId, storeName: s.name, city: s.city || '', zone: s.zone || '',
    status: s.status || '营业中', cert: s.cert || '', seats: s.seats || 40, staff: s.staff || 12,
    rating: (typeof s.rating === 'number') ? s.rating : null,
    health: base.health, mgrName: base.mgrName, mgrPid: base.mgrPid,
    mgrSatisfaction: base.mgrSatisfaction, mgrMood: base.mgrMood, mgrStress: base.mgrStress,
    line: base.line, cookAvg: base.cookAvg, cookLabel: base.cookLabel, badToday: base.badToday,
    canPraise: base.canPraise, praiseCooldownDays: base.praiseCooldownDays,
    todayOrders: base.todayOrders, todayRev: base.todayRev, todayArrived: base.todayArrived,
    /* 阶段 5：今日外卖单读渠道拆分 byChannel.deliv（结算真相）；无拆分时为 null，
     * 界面写「—」不编数（immersion-ui.js 的 num() 遇 null 即写「—」）。 */
    todayDeliv: (function () { try { if (typeof CUST2UI !== 'undefined' && CUST2UI && typeof CUST2UI.storeToday === 'function') { var _t = CUST2UI.storeToday(s); if (_t && _t.byChannel) return _t.byChannel.deliv; } } catch (e) {} return null; })(),
    hall: { queue: queue, seated: seated, served: f.served || 0, paying: f.paying || 0, lost: lost, arrived: f.todayArrived || 0, note: hallNote },
    kitchen: { toCook: toCook, cooking: cooking, ready: ready, note: kitchenNote, covName: covName, covKm: covKm },
  };
}
function immVisitPraise(storeId) {
  var s = _immStoreById(storeId);
  if (!s) return { ok: false, reason: '找不到这家店' };
  var st = immState();
  var day = _immDay();
  var praise = st.praiseLog[storeId];
  if (praise && day - praise.day < 7) return { ok: false, reason: '这家店 7 天内已经表扬过一次了' };
  /* #4：店长不在 203 人花名册，满意度/心情落点在 immersion.mgrs 记录里；
   * 既无店长记录、总部花名册里也找不到同名员工时，不再静默返回 ok:true。 */
  var rec = _immMgrRecord(storeId);
  var mgr = _immEmpByName(s.mgr || (rec ? rec.name : ''));
  if (!rec && !mgr) return { ok: false, reason: '找不到这家店的店长' };
  if (rec) {
    rec.satisfaction = _immClamp((rec.satisfaction || 70) + 5, 15, 98);
    rec.mood = _immClamp((rec.mood || 70) + 5, 10, 98);
  }
  if (mgr) {
    mgr.satisfaction = _immClamp((mgr.satisfaction || 70) + 5, 15, 98);
    mgr.mood = _immClamp((mgr.mood || 70) + 5, 10, 98);
    _immMemAdd(mgr, '老板来店里表扬了大家', '表扬');
  }
  var mgrName = rec ? rec.name : mgr.name;
  s.health = _immClamp((s.health || 80) + 1, 0, 100);
  st.praiseLog[storeId] = { day: day };
  _immFeed('运营管理中心', mgrName, '老板来店里转了一圈，当面表扬了大家，店里士气高了不少', '经营');
  _immLog('visit-praise', s.name + ' 表扬店长：健康 +1，店长满意度 +5、心情 +5', String(storeId));
  return { ok: true, health: s.health, satisfaction: rec ? rec.satisfaction : mgr.satisfaction, mood: rec ? rec.mood : mgr.mood };
}
function immVisitScold(storeId) {
  var s = _immStoreById(storeId);
  if (!s) return { ok: false, reason: '找不到这家店' };
  var st = immState();
  var day = _immDay();
  /* #4：同表扬，落点在 immersion.mgrs 记录里；找不到店长时返回 ok:false */
  var rec = _immMgrRecord(storeId);
  var mgr = _immEmpByName(s.mgr || (rec ? rec.name : ''));
  if (!rec && !mgr) return { ok: false, reason: '找不到这家店的店长' };
  if (rec) {
    rec.satisfaction = _immClamp((rec.satisfaction || 70) - 4, 15, 98);
    rec.stress = _immClamp((rec.stress || 40) + 6, 5, 98);
  }
  if (mgr) {
    mgr.satisfaction = _immClamp((mgr.satisfaction || 70) - 4, 15, 98);
    mgr.stress = _immClamp((mgr.stress || 40) + 6, 5, 98);
    _immMemAdd(mgr, '老板来店里训了一顿话', '批评');
  }
  var mgrName = rec ? rec.name : mgr.name;
  var log = st.scoldLog[storeId] || { day: day, count: 0, month: -1 };
  var monthKey = Math.floor((day - 1) / 30);
  if (log.month !== monthKey) { log.month = monthKey; log.count = 0; }
  log.day = day; log.count++;
  st.scoldLog[storeId] = log;
  _immFeed('运营管理中心', mgrName, '老板来店里训话了，接下来一周这家店的经营诊断会盯得更紧', '经营');
  _immLog('visit-scold', s.name + ' 训话：店长满意度 -4、压力 +6（本月第 ' + log.count + ' 次）', String(storeId));
  return { ok: true, monthCount: log.count, satisfaction: rec ? rec.satisfaction : mgr.satisfaction, stress: rec ? rec.stress : mgr.stress };
}
function immStoreScolded(storeId, day) {
  /* _opsRule 守卫读它：被训过的店 7 天内诊断派单线从健康 75 放宽到 80 */
  var st = immState();
  var log = st.scoldLog[storeId];
  if (!log) return false;
  if (typeof day !== 'number') day = _immDay();
  return day - log.day <= 7;
}
function immVisitRectify(storeId) {
  var s = _immStoreById(storeId);
  if (!s) return { ok: false, reason: '找不到这家店' };
  var st = immState();
  var day = _immDay();
  var name = '进店视察整改：' + s.name;
  var ok = _immAddTask({ name: name, dept: '质量安全中心', owner: '孙丽', due: day + 3, pr: 0 });
  s.health = _immClamp((s.health || 80) - 1, 0, 100);
  st.rectifyLog[storeId] = { day: day, taskName: name, settled: false };
  _immFeed('质量安全中心', '孙丽', '老板下令整改 ' + s.name + '，整改任务已下发，三天后验收', '经营');
  _immLog('visit-rectify', s.name + ' 下令整改：当日健康 -1，任务完成后 +3', String(storeId));
  return { ok: ok, health: s.health };
}
function immRectifySettle(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  var tasks = [];
  try { if (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && Array.isArray(GAME.state.cross.task)) tasks = GAME.state.cross.task; } catch (e) {}
  try { if (!tasks.length && typeof XTASK !== 'undefined' && Array.isArray(XTASK)) tasks = XTASK; } catch (e) {}
  var settled = 0;
  for (var sid in st.rectifyLog) {
    var r = st.rectifyLog[sid];
    if (!r || r.settled) continue;
    var done = tasks.some(function (t) { return t && t.name === r.taskName && (t.pr || 0) >= 100; });
    if (!done) continue;
    var s = _immStoreById(sid);
    if (s) s.health = _immClamp((s.health || 80) + 3, 0, 100);
    r.settled = true;
    settled++;
    _immFeed('质量安全中心', '孙丽', (s ? s.name : '门店') + '整改验收通过，健康 +3', '经营');
    _immLog('visit-rectify-done', (s ? s.name : sid) + ' 整改完成：健康 +3', String(sid));
  }
  return settled;
}

/* ---------- #5 对手出招新闻推送 ---------- */
function immRivalFlash(ev) {
  if (!ev || !ev.brandId) return null;
  var kind = ev.kind === 'promo' ? 'promo' : 'open';
  var st = immState();
  var day = _immDay();
  var body = kind === 'promo'
    ? IMM_LINES.rival.promo.replace('{brand}', ev.brandName || '对手')
    : IMM_LINES.rival.open.replace('{brand}', ev.brandName || '对手').replace('{zone}', ev.zone || '珠江新城').replace('{store}', ev.anchorStoreName || '广州 1 店');
  var options;
  if (kind === 'promo') {
    options = [
      { id: 'follow', label: '跟降一档', hint: '客流稳住大半，但毛利会薄一些' },
      { id: 'promo', label: '不跟降，做促销', hint: '每天烧 ¥4,500，连烧 10 天' },
      { id: 'ignore', label: '不理会', hint: '客流会掉一些' },
    ];
  } else {
    options = [
      { id: 'see', label: '去看看怎么应对', hint: '打开竞争页' },
      { id: 'ignore', label: '先不管', hint: '对手按自己的节奏推进' },
    ];
  }
  return immEnqueue({
    kind: 'rival', title: '本地餐饮头条：' + (ev.brandName || '对手') + (kind === 'promo' ? '降价了' : '要开新店'),
    sourceKey: 'rival-' + ev.brandId + '-' + (ev.storeId || ev.anchorStoreId || '') + '-' + kind + '-' + day,
    speaker: { name: '孙悦', pid: 78, role: '品牌总监', from: '品牌营销中心' },
    body: body,
    payload: { kind: kind, brandId: ev.brandId, brandName: ev.brandName || '', rivalStoreId: ev.storeId || null, storeId: ev.anchorStoreId || null, anchorStoreName: ev.anchorStoreName || '' },
    options: options,
  });
}
function _immPriceTiers() {
  try { if (typeof RIVAL_PRICE_TIERS !== 'undefined' && Array.isArray(RIVAL_PRICE_TIERS)) return RIVAL_PRICE_TIERS; } catch (e) {}
  return [0.85, 0.9, 1.0, 1.1];
}
function immPromoActiveFor(storeId, day) {
  var st = immState();
  if (typeof day !== 'number') day = _immDay();
  var p = st.promoActive[storeId];
  return !!(p && day <= p.untilDay);
}
function _immRivalFollowPrice(storeId) {
  var s = _immStoreById(storeId);
  if (!s) return { ok: false, reason: '找不到这家店' };
  if (typeof rivalSetPriceFactor !== 'function' || typeof rivalGetPriceFactor !== 'function') return { ok: false, reason: '对手那边的动静眼下摸不清，稍后再试' };
  var cur = rivalGetPriceFactor(s);
  var tiers = _immPriceTiers().slice().sort(function (a, b) { return a - b; });
  var target = null;
  for (var i = 0; i < tiers.length; i++) if (tiers[i] <= cur * 0.95 + 0.001) target = tiers[i];
  if (target == null || target >= cur) return { ok: false, reason: '已经是最低一档了' };
  var ok = rivalSetPriceFactor(s, target);
  if (!ok) return { ok: false, reason: '调价失败' };
  _immFeed('品牌营销中心', '孙悦', s.name + '跟降一档，客流稳住了大半，毛利会薄一些', '经营');
  _immLog('rival-follow', s.name + ' 跟降一档：价档 ' + cur + ' → ' + target, String(storeId));
  return { ok: true, from: cur, to: target };
}
function _immRivalPromoBurn(storeId) {
  var st = immState();
  var day = _immDay();
  if (!_immSpend(IMM_PROMO_BURN_PER_DAY, '应对促销：首日烧钱')) return { ok: false, reason: '现金不够，先想办法' };
  st.promoBurn[storeId] = { untilDay: day + IMM_PROMO_BURN_DAYS - 1, perDay: IMM_PROMO_BURN_PER_DAY, lastBurnDay: day };
  st.promoActive[storeId] = { untilDay: day + IMM_PROMO_BURN_DAYS - 1 };
  _immFeed('品牌营销中心', '孙悦', '促销已经顶上去烧钱了，每天 ¥4,500，连烧 10 天', '经营');
  _immLog('rival-promo', '促销烧钱启动：' + storeId + '，¥4,500/日 ×10 天', String(storeId));
  return { ok: true };
}
function immPromoBurnTick(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  var spent = 0, stopped = 0;
  for (var sid in st.promoBurn) {
    var b = st.promoBurn[sid];
    if (!b) continue;
    if (day > b.untilDay) { delete st.promoBurn[sid]; delete st.promoActive[sid]; continue; }
    if (day <= b.lastBurnDay) continue;
    if (_immSpend(b.perDay, '应对促销：每日烧钱')) { b.lastBurnDay = day; spent += b.perDay; }
    else {
      delete st.promoBurn[sid]; delete st.promoActive[sid]; stopped++;
      _immFeed('品牌营销中心', '孙悦', '现金不够，促销先停了', '经营');
      _immLog('rival-promo-stop', '促销烧钱现金不足停促：' + sid, String(sid));
    }
  }
  return { spent: spent, stopped: stopped };
}

/* ---------- #6 危机总监急报 ---------- */
function immCrisisAlert(refId) {
  var c = null, omen = null;
  try {
    if (typeof crisisState === 'function') {
      var cs = crisisState();
      if (Array.isArray(cs.active)) c = cs.active.filter(function (x) { return x.id === refId; })[0] || null;
      if (!c && Array.isArray(cs.omens)) omen = cs.omens.filter(function (x) { return x.id === refId; })[0] || null;
    }
  } catch (e) {}
  if (!c && !omen) return null;
  var day = _immDay();
  var target = c || omen;
  var store = _immStoreById(target.storeId);
  var sname = store ? store.name : '门店';
  var speaker;
  if (target.kind === '食安' || target.kind === '卫生') speaker = { name: '周敏', pid: 140, role: '品控总监', from: '质量安全中心' };
  else if (target.kind === '劳资') speaker = { name: '林小梅', pid: 111, role: 'HR 总监', from: '人力资源中心' };
  else if (target.kind === '投诉发酵' || target.kind === '舆情') speaker = { name: '何晓彤', pid: 172, role: '客服总监', from: '客户服务中心' };
  /* v2.5 修复 · 监管案发言人改走法务合规中心（吴律师，法务总监，pid 149），
   * 不再默认落到品牌总监孙悦。 */
  else if (target.kind === '监管') speaker = { name: '吴律师', pid: 149, role: '法务总监', from: '法务合规中心' };
  else speaker = { name: '孙悦', pid: 78, role: '品牌总监', from: '品牌营销中心' };
  var options, body, dueDay;
  if (omen) {
    dueDay = omen.deadlineDay;
    body = IMM_LINES.crisis.omen.replace('{store}', sname);
    options = [
      { id: 'prevent', label: '先去店里查一遍', hint: '派人到店核查，把苗头按下去' },
      { id: 'clear', label: '先把积压的投诉清了', hint: '把这家店没回的投诉先处理掉' },
      { id: 'watch', label: '先盯着', hint: '苗头还在，过期会自己升级' },
    ];
  } else {
    dueDay = c.deadlineDay;
    var left = Math.max(0, dueDay - day);
    body = IMM_LINES.crisis.case.replace('{store}', sname).replace('{name}', c.sub || c.kind).replace('{days}', String(left));
    /* v2.5 修复 · 按案子类型分流选项：监管案与批次污染案没有「涉事顾客」，
     * 赔付不在达标线里，旧的「先赔付安抚」处方是错的。其余类型一字不动。
     * 监管 L2 =（声明/律师函/私了/应诉）+ 监管沟通；批次 L2 = 封存，或声明 + 第三方检测。 */
    if (c.kind === '监管') {
      options = [
        { id: 'regulatorComm', label: '跟主管部门沟通并报备整改', hint: '跟主管部门沟通，报备整改，不花钱' },
        { id: 'statement', label: '只发声明，先看看', hint: '不花钱，但还得跟主管部门沟通并报备整改' },
        { id: 'investigate', label: '先内部查清楚', hint: '内部调查 ¥20,000，查完还得再处置' },
      ];
    } else if (c.kind === '食安' && c.sub === '批次污染') {
      options = [
        { id: 'batchSeal', label: '把有问题的那批货封存起来', hint: '封存涉事批次，相关菜品先停售，不花钱' },
        { id: 'statement', label: '只发声明，先看看', hint: '不花钱，但还得把那批货封存起来，或做个第三方检测' },
        { id: 'investigate', label: '先内部查清楚', hint: '内部调查 ¥20,000，查完还得再处置' },
      ];
    } else {
      options = [
        { id: 'settle', label: '先赔付安抚，再发声明', hint: '安抚 ¥1,000/人，最多 5 人，声明不花钱' },
        { id: 'statement', label: '只发声明，先看看', hint: '不花钱，但还差赔付，压不回去' },
        { id: 'investigate', label: '先内部查清楚', hint: '内部调查 ¥20,000，查完还得再处置' },
      ];
    }
  }
  return immEnqueue({
    kind: 'crisis', title: (omen ? '苗头：' : '急报：') + sname + '的「' + (target.sub || target.kind) + '」',
    sourceKey: 'crisis-' + target.id, speaker: speaker, body: body,
    payload: { caseId: c ? c.id : null, omenId: omen ? omen.id : null, kind: target.kind, sub: target.sub || null, storeId: target.storeId, storeName: sname },
    dueDay: dueDay, canSnooze: (dueDay - day) > 1, options: options,
  });
}

/* ---------- #8 员工主动找老板 ---------- */
function immTalkScan(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  var made = [];
  var emps = _immEmps();
  /* ① 离职风险求谈：computeIntent ≥ 70（比离职线 75 早 5 分） */
  try {
    if (typeof computeIntent === 'function') {
      for (var i = 0; i < emps.length; i++) {
        var e = emps[i];
        if (!e) continue;
        var intent = computeIntent(e);
        if (intent < 70) continue;
        var key = 'talk-' + e.id;
        var last = st.talkLog[key] || -999;
        if (day - last < 30) continue; /* 每人每 30 天最多找一次 */
        var it1 = immEnqueue({
          kind: 'talk', title: e.name + '想跟您聊聊', sourceKey: 'talk-leave-' + e.id + '-' + day,
          speaker: { name: e.name, pid: _immPidOf(e), role: e.slot || e.pos || '', from: (function () { var d = _immDeptById(e.dept); return d ? d.name : ''; })() },
          body: IMM_LINES.talk.leave,
          payload: { sub: 'leave', empId: e.id, empName: e.name, intent: intent },
          dueDay: day + 3, canSnooze: false,
          options: [
            { id: 'raise', label: '留下来，我给你加薪', hint: '按薪档上浮一档，下个月发薪就按新数' },
            { id: 'letgo', label: '好聚好散', hint: '不挽留，按正常流程走' },
          ],
        });
        if (it1) { st.talkLog[key] = day; made.push(it1.id); }
      }
    }
  } catch (e) {}
  /* ② 优秀员工邀功：perf 全公司第一且 ≥85，连续 2 天 */
  try {
    var sorted = emps.filter(function (x) { return x && typeof x.perf === 'number'; }).sort(function (a, b) { return b.perf - a.perf; });
    if (sorted.length && sorted[0].perf >= 85) {
      var top = sorted[0];
      var log = st.topPerfLog[top.id] || { days: 0, lastDay: -999 };
      if (log.lastDay === day - 1) log.days++;
      else if (log.lastDay !== day) log.days = 1;
      log.lastDay = day;
      st.topPerfLog[top.id] = log;
      if (log.days >= 2) {
        var key2 = 'talk-top-' + top.id;
        var last2 = st.talkLog[key2] || -999;
        if (day - last2 >= 30) {
          var it2 = immEnqueue({
            kind: 'talk', title: top.name + '想跟您聊聊', sourceKey: 'talk-top-' + top.id + '-' + day,
            speaker: { name: top.name, pid: _immPidOf(top), role: top.slot || top.pos || '', from: (function () { var d = _immDeptById(top.dept); return d ? d.name : ''; })() },
            body: IMM_LINES.talk.top,
            payload: { sub: 'top', empId: top.id, empName: top.name, perf: top.perf },
            dueDay: day + 3, canSnooze: true,
            options: [
              { id: 'bonus', label: '发一笔奖金', hint: '奖金 ¥2,000' },
              { id: 'praise', label: '口头表扬', hint: '不花钱；光口头表扬多了会让人寒心' },
            ],
          });
          if (it2) { st.talkLog[key2] = day; made.push(it2.id); }
        }
      }
    }
  } catch (e) {}
  /* ③ 老员工求调岗：司龄 ≥5 年且满意度 <55 */
  try {
    for (var j = 0; j < emps.length; j++) {
      var e2 = emps[j];
      if (!e2 || (e2.yrs || 0) < 5 || (e2.satisfaction || 70) >= 55) continue;
      var key3 = 'talk-transfer-' + e2.id;
      var last3 = st.talkLog[key3] || -999;
      if (day - last3 < 30) continue;
      var it3 = immEnqueue({
        kind: 'talk', title: e2.name + '想换个岗位', sourceKey: 'talk-transfer-' + e2.id + '-' + day,
        speaker: { name: e2.name, pid: _immPidOf(e2), role: e2.slot || e2.pos || '', from: (function () { var d = _immDeptById(e2.dept); return d ? d.name : ''; })() },
        body: IMM_LINES.talk.transfer,
        payload: { sub: 'transfer', empId: e2.id, empName: e2.name, yrs: e2.yrs },
        dueDay: day + 3, canSnooze: true,
        options: [
          { id: 'transfer', label: '同意，换个岗位', hint: '调到有空缺的部门' },
          { id: 'wait', label: '先缓一缓', hint: '满意度 -3，30 天后可再来一次' },
        ],
      });
      if (it3) { st.talkLog[key3] = day; made.push(it3.id); }
    }
  } catch (e) {}
  return made;
}

/* ---------- #9 配送异常「人」递到面前 ---------- */
function immDeliveryAlert(orderId) {
  var o = null;
  try {
    if (typeof delivState === 'function') o = delivState().orders.filter(function (x) { return x.id === orderId; })[0] || null;
  } catch (e) {}
  if (!o || !o.anomaly) return null;
  var type = o.anomaly.type;
  if (['rider_late', 'cook_delay', 'timeout'].indexOf(type) < 0) return null;
  if (o.anomaly.immNotified) return null;
  var s = _immStoreById(o.storeId);
  var waitMin = (typeof o.waitMin === 'number') ? o.waitMin : 25;
  o.anomaly.immNotified = true; /* 一单只推一次 */
  return immEnqueue({
    kind: 'delivery', title: '配送出状况了：' + o.id, sourceKey: 'delivery-' + o.id,
    speaker: { name: '杨阳', pid: 191, role: '调度主管', from: '配送管理中心' },
    body: IMM_LINES.delivery.replace('{order}', o.id).replace('{mins}', String(waitMin)),
    payload: { orderId: o.id, type: type, storeId: o.storeId, storeName: s ? s.name : '', amount: o.amount || 0, waitMin: waitMin },
    dueDay: _immDay(), /* #9：配送异常当天过期，当天即结算，不等次日 */
    options: [
      { id: 'reassign', label: '改派另一位骑手', hint: '旧骑手减负，新骑手重算路程' },
      { id: 'compensate', label: '先补偿顾客 ¥10 券', hint: '签收时从现金扣 ¥10' },
      { id: 'wait', label: '先晾着，等等看', hint: '异常按原有流程自然发展' },
    ],
  });
}

/* ---------- #10 供应商亲自来谈价 ---------- */
function immPriceFor(cat) {
  var st = immState();
  var day = _immDay();
  var lock = st.supplier.lock[cat];
  if (lock && day <= lock.untilDay) return lock.idx / 100;
  var idx = st.supplier.index[cat];
  return (typeof idx === 'number') ? idx / 100 : 1;
}
function immSupplierIndex(cat) {
  var st = immState();
  return st.supplier.index[cat];
}
function immSupplierRecordDelivery(cat, onTime) {
  var st = immState();
  var ot = st.supplier.onTime;
  ot.total++;
  if (onTime) ot.on++;
  var rate = ot.total ? ot.on / ot.total * 100 : 100;
  if (rate < 85) immSupplierTalk(cat || '肉类');
  return Math.round(rate * 10) / 10;
}
function immSupplierTalk(cat) {
  if (!cat || IMM_SUPPLIER_CATS.indexOf(cat) < 0) return null;
  var st = immState();
  var day = _immDay();
  if (st.supplier.noTalkUntil[cat] && day <= st.supplier.noTalkUntil[cat]) return null;
  if (st.supplier.strain[cat] && day <= st.supplier.strain[cat].untilDay) return null; /* 压价失败后 7 天内无谈价入口 */
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (q.kind === 'supplier' && q.payload && q.payload.cat === cat && ['queued', 'showing', 'snoozed'].indexOf(q.status) >= 0) return q;
  }
  var name = IMM_SUPPLIER_NAMES[cat];
  var ot = st.supplier.onTime;
  var rate = ot.total ? ot.on / ot.total * 100 : 92;
  var body = rate < 85
    ? IMM_LINES.supplier.late
    : IMM_LINES.supplier.up.replace('{cat}', cat);
  return immEnqueue({
    kind: 'supplier', title: name + '的李老板亲自来了', sourceKey: 'supplier-' + cat + '-' + day,
    speaker: { name: name + '的李老板', pid: 0, role: '供应商', from: name },
    body: body,
    payload: { cat: cat, supplierName: name, idx: st.supplier.index[cat], onTimeRate: Math.round(rate) },
    options: [
      { id: 'accept', label: '接受新价', hint: '按这个指数锁定 30 天' },
      { id: 'press', label: '再压 3%', hint: '谈成降 3% 锁 30 天；谈崩 7 天没得谈，断供也更敏感' },
      { id: 'alt', label: '走人，换备选', hint: '贵 2%，但准时率回到 95%，30 天内不再谈价' },
    ],
  });
}
function _immSupplierMaybeTalk(cat, day) {
  var st = immState();
  var hist = st.supplier.hist[cat] || [];
  if (hist.length < 2) return null;
  var today = hist[hist.length - 1];
  var prev = hist[hist.length - 2];
  var idx = today.idx, prevIdx = prev.idx || 100;
  var dayMove = Math.abs(idx - prevIdx) / prevIdx;
  var weekMove = 0;
  for (var i = hist.length - 1; i >= 0; i--) {
    if (today.day - hist[i].day >= 7) { weekMove = Math.abs(idx - hist[i].idx) / (hist[i].idx || 100); break; }
  }
  if (dayMove >= 0.08 || weekMove >= 0.15) return immSupplierTalk(cat);
  return null;
}
function immSupplierScan(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  if (st.supplier.day === day) return [];
  st.supplier.day = day;
  var talked = [];
  for (var i = 0; i < IMM_SUPPLIER_CATS.length; i++) {
    var cat = IMM_SUPPLIER_CATS[i];
    var rng = _immRng(day * 131 + _immHash(cat));
    var r1 = rng(), r2 = rng();
    var delta;
    if (r2 < 0.06) delta = (r2 < 0.03 ? -1 : 1) * (6 + Math.floor(rng() * 4)); /* 偶发大幅波动（±6–9%），否则触发源永远不响 */
    else delta = Math.round((r1 - 0.5) * 4); /* 日常游走 ±2% */
    var prev = st.supplier.index[cat];
    var next = _immClamp(prev + delta, 85, 115);
    st.supplier.index[cat] = next;
    st.supplier.hist[cat].push({ day: day, idx: next });
    if (st.supplier.hist[cat].length > 30) st.supplier.hist[cat].splice(0, st.supplier.hist[cat].length - 30); /* v2.81 超长一次截断 */
    var t = _immSupplierMaybeTalk(cat, day);
    if (t) talked.push(cat);
  }
  return talked;
}

/* ---------- #11 顾客投诉信 ---------- */
function _immComplaintIsMajor(c) {
  if (!c) return false;
  var k = String(c.kind || '');
  if (k.indexOf('1星') >= 0 || k.indexOf('卫生') >= 0 || k.indexOf('食安') >= 0 || k.indexOf('异物') >= 0 || k.indexOf('重大') >= 0) return true;
  try {
    if (typeof _custCookAvgMin === 'function') {
      var avg = _custCookAvgMin(c.storeId, c.day);
      if (avg != null && avg >= 25) return true;
    }
  } catch (e) {}
  return false;
}
function immComplaintLetter(complaintId) {
  var c = null;
  try {
    if (typeof custState === 'function') c = custState().complaints.filter(function (x) { return x.id === complaintId; })[0] || null;
  } catch (e) {}
  if (!c || c.handled) return null;
  if (!_immComplaintIsMajor(c)) return null; /* 普通差评只进投诉列表，不弹信 */
  var st = immState();
  var day = _immDay();
  if (st.complaintLetterDay[c.storeId] === day) return null; /* 每店每天最多 1 封 */
  var s = _immStoreById(c.storeId);
  var sname = s ? s.name : '门店';
  var cookAvg = null;
  try { if (typeof _custCookAvgMin === 'function') cookAvg = _custCookAvgMin(c.storeId, c.day); } catch (e) {}
  var k = String(c.kind || '');
  var body = IMM_LINES.complaint.slow.replace('{mins}', String(cookAvg != null ? Math.round(cookAvg) : 25));
  if (k.indexOf('卫生') >= 0 || k.indexOf('食安') >= 0 || k.indexOf('异物') >= 0) body = IMM_LINES.complaint.hygiene;
  else if (k.indexOf('态度') >= 0) body = IMM_LINES.complaint.attitude;
  var orderAmount = null;
  try {
    if (typeof delivState === 'function' && c.ref) {
      var o = delivState().orders.filter(function (x) { return x.id === c.ref; })[0];
      if (o) orderAmount = o.amount || null;
    }
  } catch (e) {}
  var deliverer = (day % 2 === 0) ? { name: '宋洋', pid: 185 } : { name: '黄慧敏', pid: 186 };
  st.complaintLetterDay[c.storeId] = day;
  return immEnqueue({
    kind: 'complaint', title: '顾客来信：' + sname, sourceKey: 'complaint-' + c.id,
    speaker: { name: deliverer.name, pid: deliverer.pid, role: '客诉处理专员', from: '客户服务中心' },
    body: body + '（一位等了 ' + (cookAvg != null ? Math.round(cookAvg) : 25) + ' 分钟的客人）',
    payload: { complaintId: c.id, storeId: c.storeId, storeName: sname, seg: c.seg, kind: c.kind, orderAmount: orderAmount, cookAvg: cookAvg },
    dueDay: day + 3,
    options: [
      { id: 'coupon', label: '致歉补券 ¥20', hint: '扣 ¥20，可在信里改 ¥15/¥20/¥30' },
      { id: 'refund', label: '退款', hint: '退该单实额' + (orderAmount ? ' ¥' + orderAmount : '（无订单按 ¥33）') },
      { id: 'wait', label: '先晾着', hint: '3 天未处理会继续升级' },
    ],
  });
}

/* ---------- #12 执行付款仪式 ---------- */
function immPayRequest() {
  var approved = [];
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.approvals.list : null;
    if (Array.isArray(list)) approved = list.filter(function (a) { return a && a.status === '已批准' && !a.execDone; });
  } catch (e) {}
  if (!approved.length) return null;
  var total = approved.reduce(function (n, a) { return n + (a.amount || 0); }, 0);
  return immEnqueue({
    kind: 'pay', title: '有 ' + approved.length + ' 笔款等着付（共 ¥' + total.toLocaleString() + '）',
    sourceKey: 'pay-' + _immDay(),
    speaker: { name: '郑会计', pid: 98, role: '财务总监', from: '财务管理中心' },
    body: IMM_LINES.pay.replace('{amount}', '¥' + total.toLocaleString()),
    payload: { apprIds: approved.map(function (a) { return a.id; }), total: total },
    options: [
      { id: 'payAll', label: '全部付款', hint: '逐笔付款，现金不够就停在当笔' },
      { id: 'later', label: '先不付', hint: '单子留在待执行清单，晚点再付' },
    ],
  });
}
function immPayEnqueueIfBig(a) {
  /* ¥50,000 以上大单即时请款（apprAct 批准后调） */
  if (!a || a.status !== '已批准' || (a.amount || 0) < 50000) return null;
  return immEnqueue({
    kind: 'pay', title: '大额请款：' + (a.title || a.no),
    sourceKey: 'pay-big-' + a.id,
    speaker: { name: '郑会计', pid: 98, role: '财务总监', from: '财务管理中心' },
    body: IMM_LINES.pay.replace('{amount}', '¥' + (a.amount || 0).toLocaleString()),
    payload: { apprIds: [a.id], total: a.amount || 0 },
    options: [
      { id: 'payAll', label: '付款', hint: '付 ¥' + (a.amount || 0).toLocaleString() },
      { id: 'later', label: '先不付', hint: '单子留在待执行清单' },
    ],
  });
}
function immPayOne(apprId) {
  if (typeof execAppr !== 'function') return { ok: false, reason: '审批单现在递不上去，稍后再试' };
  var before = _immCash();
  var _ex = execAppr(apprId);
  /* v2.65：退居二线时大事不代行划款，把原因原样带回，不误报现金不够 */
  if (_ex && !_ex.ok && _ex.needFounderConfirm)
    return { ok: false, needFounderConfirm: true, reason: _ex.reason };
  var a = null;
  try { var list = GAME.state.approvals.list; a = list.filter(function (x) { return x.id === apprId; })[0] || null; } catch (e) {}
  if (a && (a.status === '已付款' || a.status === '已执行') && a.execDone) {
    _immLog('pay-one', '执行付款：' + (a.title || apprId) + ' ¥' + (a.amount || 0), String(apprId));
    return { ok: true, paid: a.amount || 0, cashBefore: before, cashAfter: _immCash() };
  }
  return { ok: false, reason: '现金不够，剩下的先留着' };
}
function immPayAll() {
  var approved = [];
  try {
    var list = (typeof GAME !== 'undefined' && GAME.state) ? GAME.state.approvals.list : null;
    if (Array.isArray(list)) approved = list.filter(function (a) { return a && a.status === '已批准' && !a.execDone; });
  } catch (e) {}
  var paid = [], stopped = null;
  for (var i = 0; i < approved.length; i++) {
    var r = immPayOne(approved[i].id);
    if (r.ok) paid.push(approved[i].id);
    else { stopped = approved[i].id; break; }
  }
  return { ok: true, paid: paid, stopped: stopped };
}

/* ---------- #13 发薪日仪式 ---------- */
function _immPayrollYm(day) {
  try { if (typeof SIM !== 'undefined' && typeof SIM._taxYm === 'function') return SIM._taxYm(day).ym; } catch (e) {}
  return 'D' + day;
}
function _immPayrollDropPreview() {
  var st = immState();
  var prev = st.payrollSlipPreview;
  st.payrollSlipPreview = null;
  if (!prev) return false;
  try {
    if (typeof SIM !== 'undefined' && SIM.payroll && Array.isArray(SIM.payroll.slips)) {
      var idx = -1;
      for (var i = 0; i < SIM.payroll.slips.length; i++) if (SIM.payroll.slips[i].ym === prev.ym && SIM.payroll.slips[i].status === '待发') { idx = i; break; }
      if (idx >= 0) { SIM.payroll.slips.splice(idx, 1); return true; }
    }
  } catch (e) {}
  return false;
}
function immPayrollHold(day) {
  /* 日界/9:00 发薪事件守卫：仪式开启时只生成单据、不扣款，入队请签字；
   * 返回 true 表示已拦截（调用方不要再调 disbursePayroll），false 表示放行旧流程。 */
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  if (!st.payrollCeremony) return false;
  if (st.payrollSignedDay === day) return false;
  var ym = _immPayrollYm(day);
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (q.kind === 'payroll' && q.payload && q.payload.ym === ym && ['queued', 'showing', 'snoozed'].indexOf(q.status) >= 0) return true;
  }
  var sum = null, storeTotalC = 0;
  try { if (typeof SIM !== 'undefined' && typeof SIM.calcPayrollSummary === 'function') sum = SIM.calcPayrollSummary(); } catch (e) {}
  if (!sum) sum = { count: _immEmps().length, gross: 0, netPay: 0, corpExtra: 0, totalCost: _immPayrollTotal() };
  try {
    if (typeof SIM !== 'undefined' && SIM.payroll && SIM.payroll.storeAccruedC) {
      for (var k in SIM.payroll.storeAccruedC) storeTotalC += SIM.payroll.storeAccruedC[k] || 0;
    }
  } catch (e) {}
  var totalCostC = sum.totalCost * 100 + storeTotalC;
  /* 生成单据（status='待发'，不扣款）：签字时撤下本单再调 disbursePayroll，避免一月两单 */
  try {
    if (typeof SIM !== 'undefined' && SIM.payroll && Array.isArray(SIM.payroll.slips)) {
      var exists = SIM.payroll.slips.some(function (s) { return s.ym === ym; });
      if (!exists) SIM.payroll.slips.unshift({ id: 'PAY-' + ym, ym: ym, day: day, status: '待发', hq: sum, entries: [], stores: [], netPayC: sum.netPay * 100, totalCostC: totalCostC });
    }
  } catch (e) {}
  st.payrollSlipPreview = { ym: ym, day: day, totalCost: Math.round(totalCostC / 100), netPay: sum.netPay || 0, count: sum.count || 0 };
  var cash = _immCash();
  immEnqueue({
    kind: 'payroll', title: '本月发薪单据请签字', sourceKey: 'payroll-' + ym,
    speaker: { name: '郑会计', pid: 98, role: '财务总监', from: '财务管理中心' },
    body: IMM_LINES.payroll,
    payload: { ym: ym, totalCost: Math.round(totalCostC / 100), netPay: sum.netPay || 0, count: sum.count || 0, cash: cash, enough: cash * 100 >= totalCostC },
    dueDay: day + 1, canSnooze: false,
    options: [
      { id: 'sign', label: '签字确认，发放', hint: '发 ¥' + Math.round(totalCostC / 100).toLocaleString() + '，创始人月薪另走资本账户' },
      { id: 'later', label: '先不发', hint: '单据留在待发，今天 17:00 再提醒一次' },
    ],
  });
  _immLog('payroll-hold', '发薪日仪式：单据 PAY-' + ym + ' 已生成待签字，未扣款', ym);
  return true;
}
function immPayrollCeremony() {
  var st = immState();
  if (st.payrollSlipPreview) return st.payrollSlipPreview;
  var day = _immDay();
  var sum = null;
  try { if (typeof SIM !== 'undefined' && typeof SIM.calcPayrollSummary === 'function') sum = SIM.calcPayrollSummary(); } catch (e) {}
  if (!sum) return null;
  return { ym: _immPayrollYm(day), day: day, totalCost: sum.totalCost || 0, netPay: sum.netPay || 0, count: sum.count || 0, cash: _immCash(), enough: _immCash() >= (sum.totalCost || 0) };
}
function immPayrollSign() {
  var st = immState();
  _immPayrollDropPreview();
  if (typeof SIM === 'undefined' || typeof SIM.disbursePayroll !== 'function') return { ok: false, reason: '工资现在发不出去，稍后再试' };
  var r = SIM.disbursePayroll();
  if (r && r.ok) st.payrollSignedDay = _immDay();
  _immLog('payroll-sign', '发薪签字：' + (r && r.ok ? '已发放' : '未发（' + ((r && r.reason) || '') + '）'), '');
  return r || { ok: false, reason: '发薪失败' };
}
function immPayrollRemind() {
  var st = immState();
  for (var i = 0; i < st.queue.length; i++) {
    var q = st.queue[i];
    if (q.kind === 'payroll' && ['queued', 'showing', 'snoozed'].indexOf(q.status) >= 0) {
      _immFeed('财务管理中心', '郑会计', '发薪单据还在等您签字，签了字才能发下去', '财务');
      return true;
    }
  }
  return false;
}

/* ---------- #14 对手与媒体来信 ---------- */
function immRivalPromoChanceFactor(brandId) {
  /* 回信缓和：该品牌好感 ≥10 时，下次促销概率 ×0.8（好感每天自然回落 1 点） */
  var st = immState();
  var r = st.rivalRapport[brandId] || 0;
  return r >= 10 ? 0.8 : 1;
}
function immLetter(kind, refId) {
  var st = immState();
  var day = _immDay();
  if (kind === 'rival') {
    var brandId = refId;
    if (!brandId) return null;
    /* 同一对手动作 7 天内快讯与来信不双弹：快讯还在队里、或 3 天内未处理，不升级为信 */
    for (var i = 0; i < st.queue.length; i++) {
      var q = st.queue[i];
      if (q.kind === 'rival' && q.payload && q.payload.brandId === brandId && ['queued', 'showing', 'snoozed'].indexOf(q.status) >= 0) return null;
    }
    for (var j = 0; j < st.doneLog.length; j++) {
      var d = st.doneLog[j];
      if (d.kind === 'rival' && d.sourceKey && d.sourceKey.indexOf('rival-' + brandId) === 0) {
        if (d.result === 'done' && day - d.day < 7) return null;
        if (d.result === 'expired' && day - d.day < 3) return null;
      }
      if (d.kind === 'letter' && d.sourceKey === 'letter-rival-' + brandId && day - d.day < 7) return null;
    }
    var brandName = brandId;
    try {
      if (typeof rivalBrand === 'function') { var b = rivalBrand(brandId); if (b) brandName = b.name; }
    } catch (e) {}
    return immEnqueue({
      kind: 'letter', title: brandName + '来信了', sourceKey: 'letter-rival-' + brandId + '-' + day,
      speaker: { name: brandName, pid: 0, role: '对手品牌负责人', from: brandName },
      body: IMM_LINES.letter.rival.replace('{store}', '广州 1 店').replace('{zone}', '珠江新城'),
      payload: { sub: 'rival', brandId: brandId, brandName: brandName },
      options: [
        { id: 'reply', label: '回信，约个饭', hint: '关系 +10，对方下次促销的可能小一些' },
        { id: 'ignore', label: '不回', hint: '什么都不发生' },
      ],
    });
  }
  if (kind === 'press') {
    if (day < st.pressCooldownUntil) return null;
    if (day - st.pressLastDay < 7) return null;
    st.pressLastDay = day;
    return immEnqueue({
      kind: 'letter', title: '本地餐饮头条想约采访', sourceKey: 'press-' + Math.floor(day / 7),
      speaker: { name: '本地餐饮头条记者', pid: 0, role: '媒体记者', from: '本地餐饮头条' },
      body: IMM_LINES.letter.press,
      payload: { sub: 'press' },
      options: [
        { id: 'accept', label: '接受采访', hint: '口碑回补一些，声望也会涨一点' },
        { id: 'decline', label: '拒绝采访', hint: '口碑不变；连拒 3 次后 30 天不再来约' },
      ],
    });
  }
  return null;
}
function immPressScan(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  var rep = 60;
  try {
    if (typeof custBrandRep === 'function' && typeof CUST_SEGS !== 'undefined') {
      var sum = 0;
      for (var i = 0; i < CUST_SEGS.length; i++) sum += custBrandRep(CUST_SEGS[i]);
      rep = Math.round(sum / CUST_SEGS.length * 10) / 10;
    }
  } catch (e) {}
  var last = st.repHistory.length ? st.repHistory[st.repHistory.length - 1] : null;
  if (!last || last.day !== day) {
    st.repHistory.push({ day: day, rep: rep });
    if (st.repHistory.length > 30) st.repHistory.splice(0, st.repHistory.length - 30); /* v2.81 超长一次截断 */
  }
  var old = null;
  for (var j = st.repHistory.length - 1; j >= 0; j--) if (day - st.repHistory[j].day >= 7) { old = st.repHistory[j]; break; }
  if (old && Math.abs(rep - old.rep) >= 8) return immLetter('press');
  /* 新店开业 7 天内，媒体也会来约 */
  try {
    var sl = _immStores();
    for (var k = 0; k < sl.length; k++) {
      var od = sl[k].openDay || sl[k]._openDay || sl[k].openedDay;
      if (typeof od === 'number' && day - od >= 0 && day - od <= 7) return immLetter('press');
    }
  } catch (e) {}
  return null;
}

/* ---------- #15 周例会 ---------- */
function immWeeklyMeetingDue(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  var weekNo = _immWeekNo(day);
  var wd = _immWeekday(day);
  if (wd === 1 && st.meetingLog.queuedWeek !== weekNo && st.meetingLog.lastWeek !== weekNo) return 'weekly';
  if (wd === 4 && st.meetingLog.extraWeek !== weekNo) {
    var extra = false;
    try {
      if (typeof crisisState === 'function') {
        var cs = crisisState();
        if (Array.isArray(cs.active) && cs.active.some(function (x) { return x.state === '进行中'; })) extra = true;
      }
    } catch (e) {}
    if (!extra) {
      var rigid7 = _immPayrollTotal() / 30 * 7 + _immOp385Daily() * 7 + _immApprovedPendingSum();
      if (_immCash() < rigid7) extra = true;
    }
    if (!extra) {
      try {
        var sl = _immStores();
        for (var i = 0; i < sl.length; i++) { var od = sl[i].openDay || sl[i]._openDay || sl[i].openedDay; if (typeof od === 'number' && day - od >= 0 && day - od <= 7) { extra = true; break; } }
      } catch (e) {}
    }
    if (extra) return 'extra';
  }
  return null;
}
function _immDefaultOption(item) {
  if (!item) return null;
  var p = item.payload || {};
  switch (item.kind) {
    /* v2.5 修复 · 危机默认拍板选项跟事项实际选项走：监管/批次案没有 settle，
     * 默认取首选项（跟主管部门沟通 / 封存批次），不再对无 settle 的事项拍板失败。 */
    case 'crisis': {
      var _ids = (item.options || []).map(function (o) { return o && o.id; });
      if (_ids.indexOf('settle') >= 0) return 'settle';
      return _ids[0] || null;
    }
    case 'complaint': return 'coupon';
    case 'delivery': return 'reassign';
    case 'supplier': return 'accept';
    case 'pay': return 'payAll';
    case 'payroll': return 'sign';
    case 'talk': return p.sub === 'leave' ? 'raise' : p.sub === 'top' ? 'bonus' : 'transfer';
    case 'ask': return item.options && item.options.length ? item.options[0].id : null;
    case 'rival': return p.kind === 'promo' ? 'follow' : 'see';
    case 'letter': return p.sub === 'rival' ? 'reply' : 'accept';
    default: return null;
  }
}
function immWeeklyMeeting() {
  var st = immState();
  var day = _immDay();
  var weekNo = _immWeekNo(day);
  var due = immWeeklyMeetingDue(day);
  if (!due && st.meetingLog.queuedWeek === weekNo) {
    for (var i = 0; i < st.queue.length; i++) if (st.queue[i].kind === 'meeting' && ['queued', 'showing', 'snoozed'].indexOf(st.queue[i].status) >= 0) return st.queue[i];
    return null;
  }
  if (!due) return null;
  var agenda = immQueueList()
    .filter(function (x) { return x.kind !== 'morning' && x.kind !== 'meeting'; })
    .slice(0, 5)
    .map(function (x) {
      var dept = '';
      if (x.payload) dept = x.payload.deptName || x.payload.dept || '';
      if (!dept && x.speaker) dept = x.speaker.from || '';
      return {
        itemId: x.id, kind: x.kind, title: x.title, dept: dept,
        speakerName: x.speaker ? x.speaker.name : '', speakerPid: x.speaker ? (x.speaker.pid || 0) : 0,
        defaultOption: _immDefaultOption(x), decided: false, result: null,
      };
    });
  var item = immEnqueue({
    kind: 'meeting', title: '周例会 · 第 ' + (weekNo + 1) + ' 周' + (due === 'extra' ? '（加开）' : ''),
    sourceKey: 'meeting-' + due + '-' + weekNo,
    speaker: { name: '林静姝', pid: 1, role: '董事会秘书', from: 'CEO 办公室' },
    body: IMM_LINES.meeting,
    payload: { weekNo: weekNo, extra: due === 'extra', agenda: agenda, directors: IMM_DIRECTORS },
    options: [
      { id: 'close-minutes', label: '散会，纪要进任务督办', hint: '每项拍板结果写成一条督办任务' },
      { id: 'close-no-minutes', label: '今天先散会，纪要不记', hint: '不生成任务、不记会议' },
    ],
  });
  if (item) {
    if (due === 'extra') st.meetingLog.extraWeek = weekNo;
    else st.meetingLog.queuedWeek = weekNo;
  }
  return item;
}
function immMeetingDecide(meetingId, agendaIdx) {
  var st = immState();
  var meet = null;
  for (var i = 0; i < st.queue.length; i++) if (st.queue[i].id === meetingId && st.queue[i].kind === 'meeting') meet = st.queue[i];
  if (!meet || !meet.payload || !Array.isArray(meet.payload.agenda)) return { ok: false, reason: '找不到这场例会' };
  var ag = meet.payload.agenda[agendaIdx];
  if (!ag || ag.decided) return { ok: false, reason: '这项议程已经拍过板了' };
  var target = null;
  for (var j = 0; j < st.queue.length; j++) if (st.queue[j].id === ag.itemId) target = st.queue[j];
  if (!target) { ag.decided = true; ag.result = { ok: false, reason: '原事项已经不在队列里了' }; return ag.result; }
  var opt = ag.defaultOption;
  if (!opt) return { ok: false, reason: '这项议程没有默认拍板选项' };
  var r = _immExecute(target, opt, {});
  ag.decided = true;
  ag.result = r;
  if (r && r.ok) {
    target.status = 'done';
    st.doneLog.unshift({ id: target.id, kind: target.kind, title: target.title, day: _immDay(), result: 'meeting', sourceKey: target.sourceKey });
    if (st.doneLog.length > 100) st.doneLog.length = 100;
    if (st.current === target.id) st.current = null;
  }
  _immLog('meeting-decide', '周例会议程拍板：' + ag.title + '（' + opt + '）', meet.id);
  return r || { ok: false, reason: '拍板失败' };
}
function immMeetingClose(meetingId, withMinutes) {
  var st = immState();
  var meet = null;
  for (var i = 0; i < st.queue.length; i++) if (st.queue[i].id === meetingId && st.queue[i].kind === 'meeting') meet = st.queue[i];
  if (!meet) return { ok: false, reason: '找不到这场例会' };
  var day = _immDay();
  var weekNo = (meet.payload && typeof meet.payload.weekNo === 'number') ? meet.payload.weekNo : _immWeekNo(day);
  var decided = (meet.payload && Array.isArray(meet.payload.agenda)) ? meet.payload.agenda.filter(function (a) { return a.decided && a.result && a.result.ok; }) : [];
  if (withMinutes) {
    for (var i = 0; i < decided.length; i++) {
      var ag = decided[i];
      _immAddTask({ name: '周例会纪要：' + ag.title, dept: ag.dept || '运营管理中心', owner: ag.speakerName || '', due: day + 3, pr: 0 });
    }
    try {
      var rec = { name: '周例会 · 第 ' + (weekNo + 1) + ' 周', when: _immDateTxt(day), depts: decided.map(function (a) { return a.dept; }).filter(Boolean).join(' + ') || '总部', host: '董事长', st: '已归档', res: decided.length };
      if (typeof GAME !== 'undefined' && GAME.state && GAME.state.cross && Array.isArray(GAME.state.cross.meet)) GAME.state.cross.meet.unshift(rec);
      else if (typeof XMEET !== 'undefined' && Array.isArray(XMEET)) XMEET.unshift(rec);
    } catch (e) {}
  }
  st.meetingLog.lastWeek = weekNo;
  st.meetingLog.lastDay = day;
  meet.status = 'showing';
  st.current = meet.id;
  var next = immCloseCurrent(withMinutes ? 'minutes' : 'no-minutes');
  _immLog('meeting-close', '周例会散会：' + (withMinutes ? decided.length + ' 项纪要进督办' : '纪要不记'), meet.id);
  return { ok: true, minutes: !!withMinutes, decided: decided.length, next: next ? next.id : null };
}

/* ---------- 选项执行（每个选项必须有真实数值后果） ---------- */
function immDelistDish(storeId, dishId) {
  var st = immState();
  var s = _immStoreById(storeId);
  var sname = s ? s.name : '门店';
  var dishName = '';
  var retired = false;
  try {
    if (dishId && typeof dishById === 'function') { var d = dishById(dishId); dishName = d ? d.name : ''; }
    if (dishId && typeof dishRetire === 'function') retired = dishRetire(dishId);
  } catch (e) {}
  if (retired) {
    if (!st.delisted[storeId]) st.delisted[storeId] = [];
    st.delisted[storeId].push(dishId);
    if (s) { if (!Array.isArray(s._immDelisted)) s._immDelisted = []; s._immDelisted.push(dishId); }
    _immFeed('运营管理中心', sname, '「' + (dishName || '出事的菜') + '」已从' + sname + '菜单下架，先冷静几天', '经营');
    _immLog('ask-takedown', sname + ' 下架「' + dishName + '」（菜单数据层摘牌）', String(storeId));
    return { ok: true, dishId: dishId, dishName: dishName };
  }
  /* 菜品域未加载时的备选：降价行口碑冲击（仍是真实数值后果，不只写文案） */
  _immImpulse(storeId, null, null, null, 'priceDown');
  _immFeed('运营管理中心', sname, '「' + (dishName || '出事的菜') + '」先降价稳住客人，等菜品组回来再下架', '经营');
  _immLog('ask-takedown-fallback', sname + ' 菜品域未在场，下架改走降价口碑行', String(storeId));
  return { ok: true, fallback: true, dishName: dishName };
}
function _immExecute(item, optionId, opts) {
  opts = opts || {};
  var p = item.payload || {};
  var day = _immDay();
  var st = immState();
  switch (item.kind) {
    case 'morning': {
      st.lastMorningDay = day;
      return { ok: true, note: optionId === 'urgent' ? '去处理最急的一件' : '晨报已看完' };
    }
    case 'ask': {
      if (p.sub === 'badreview') {
        if (optionId === 'takedown') return immDelistDish(p.storeId, p.dishId);
        return { ok: true, note: '先盯着，两天后仍未处理会继续升级' };
      }
      if (p.sub === 'leave') {
        if (optionId === 'talk') {
          var e = _immEmpById(p.empId);
          if (!e) return { ok: false, reason: '找不到这位员工' };
          e.satisfaction = _immClamp((e.satisfaction || 70) + 6, 15, 98);
          e.stress = _immClamp((e.stress || 40) - 5, 5, 98);
          _immMemAdd(e, '老板安排 HR 谈心', '关怀');
          st.talkLog['leave-talk-' + e.id] = (st.talkLog['leave-talk-' + e.id] || 0) + 1;
          _immFeed('人力资源中心', '林小梅', '已经跟 ' + e.name + ' 谈过了，她说再想想', '人事');
          _immLog('ask-talk', e.name + ' 留人谈心：满意度 +6、压力 -5', String(e.id));
          return { ok: true };
        }
        return { ok: true, note: '先放一放' };
      }
      if (p.sub === 'supply') {
        if (optionId === 'alt') {
          var amount = 5000;
          try {
            var inv = (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.invItems === 'function') ? GAME.sel.invItems() : [];
            var row = null;
            for (var ri = 0; ri < inv.length; ri++) if (inv[ri] && inv[ri][0] === p.itemName) row = inv[ri];
            var dailyUse = 0;
            if (row) { var m = String(row[2] || '0').match(/[\d,]+/); dailyUse = m ? +m[0].replace(/,/g, '') : 0; }
            var price = 12;
            try { if (typeof SIM !== 'undefined' && SIM._SCM_PRICE) { for (var pi = 0; pi < SIM._SCM_PRICE.length; pi++) if (p.itemName.indexOf(SIM._SCM_PRICE[pi][0]) >= 0) { price = SIM._SCM_PRICE[pi][1]; break; } } } catch (e2) {}
            amount = Math.max(1000, Math.round(dailyUse * 15 * price));
          } catch (e3) {}
          var appr = null;
          try {
            if (typeof newAppr === 'function') appr = newAppr('采购申请', '供应链中心', '贾春梅', amount, '备选采购：' + p.itemName + '（断供保供）', p.itemName + ' 库存告急，备选供应商下单保供');
            else if (typeof SIM !== 'undefined' && SIM.data && typeof SIM.data.appr === 'function') appr = SIM.data.appr('采购申请', '供应链中心', '贾春梅', amount, '备选采购：' + p.itemName + '（断供保供）', p.itemName + ' 库存告急，备选供应商下单保供');
          } catch (e4) {}
          if (!appr) return { ok: false, reason: '采购申请发不出去' };
          _immLog('ask-supply-alt', '备选采购审批已发起：' + p.itemName + ' ¥' + amount, String(appr.id));
          return { ok: true, apprId: appr.id, amount: amount };
        }
        var s0 = _immStores()[0];
        if (s0) s0.health = _immClamp((s0.health || 80) - 1, 0, 100);
        _immFeed('供应链中心', '贾春梅', p.itemName + '先限量供应，' + (s0 ? s0.name : '门店') + '健康 -1', '经营');
        _immLog('ask-supply-limit', p.itemName + ' 限量供应', '');
        return { ok: true };
      }
      if (p.sub === 'cash') {
        if (optionId === 'loan') return { ok: true, goto: 'bank-loan', note: '去财务管理中心，银行贷款在「银行与融资」里谈，经营贷年利率 3.85%' };
        return { ok: true, goto: 'appr-exec', note: '打开待执行审批清单，自选缓付' };
      }
      if (p.sub === 'budget') {
        if (optionId === 'add') {
          var amt = Math.round((p.budget || 0) * 10000 * 0.1);
          var ba = null;
          try {
            if (typeof newAppr === 'function') ba = newAppr('预算申请', p.deptName, _immDeptLeadName(_immDeptById(p.deptId)) || '财务总监', amt, '预算追加：' + p.deptName + '（+10%）', p.deptName + '本月预算执行率 ' + (p.rate || 90) + '%，追加 10%');
          } catch (e5) {}
          if (!ba) return { ok: false, reason: '预算调整单发不出去' };
          _immLog('ask-budget-add', '预算追加审批已发起：' + p.deptName + ' ¥' + amt, String(ba.id));
          return { ok: true, apprId: ba.id, amount: amt };
        }
        st.budgetHold[p.deptId] = { untilDay: day + 7 };
        _immFeed('财务管理中心', '郑会计', p.deptName + '接下来一周先收一收，不再新发费用申请', '财务');
        _immLog('ask-budget-hold', p.deptName + ' 预算收紧 7 天', p.deptId);
        return { ok: true };
      }
      return { ok: false, reason: '没有这个选项' };
    }
    case 'talk': {
      var te = _immEmpById(p.empId);
      if (!te) return { ok: false, reason: '找不到这位员工' };
      if (p.sub === 'leave') {
        if (optionId === 'raise') {
          var band = _immBandOf(te);
          var target = Math.ceil(Math.min(Math.max(te.salary * 1.1, te.salary + 500), Math.max(band[1] * 1.1, te.salary + 100)) / 100) * 100;
          var oldSal = te.salary || 0;
          te.salary = target;
          te.satisfaction = _immClamp((te.satisfaction || 70) + 10, 15, 98);
          te.stress = _immClamp((te.stress || 40) - 8, 5, 98);
          _immMemAdd(te, '老板亲自谈心并加薪留人', '关怀');
          _immFeed('人力资源中心', '林小梅', te.name + '留下来了，月薪调到 ¥' + target.toLocaleString() + '，下月发薪按新标准算', '人事');
          _immLog('talk-raise', te.name + ' 加薪留人：¥' + oldSal + ' → ¥' + target, String(te.id));
          return { ok: true, oldSalary: oldSal, salary: target };
        }
        return { ok: true, note: '好聚好散' };
      }
      if (p.sub === 'top') {
        if (optionId === 'bonus') {
          if (!_immSpend(IMM_TALK_BONUS, '优秀员工奖金：' + te.name)) return { ok: false, reason: '现金不够，先想办法' };
          te.satisfaction = _immClamp((te.satisfaction || 70) + 8, 15, 98);
          te.mood = _immClamp((te.mood || 70) + 6, 10, 98);
          _immMemAdd(te, '老板当面发奖金', '表扬');
          _immLog('talk-bonus', te.name + ' 邀功奖金 ¥2,000', String(te.id));
          return { ok: true };
        }
        var cnt = (st.praiseOnlyLog[te.id] || 0) + 1;
        st.praiseOnlyLog[te.id] = cnt;
        if (cnt >= 3) {
          te.satisfaction = _immClamp((te.satisfaction || 70) - 5, 15, 98);
          _immFeed('人力资源中心', '林小梅', te.name + '听了三次口头表扬，一句奖金没有，嘴上不说，心里凉了', '人事');
          _immLog('talk-praise-only', te.name + ' 第三次只口头表扬：满意度 -5', String(te.id));
          return { ok: true, note: '光口头表扬，满意度 -5' };
        }
        te.satisfaction = _immClamp((te.satisfaction || 70) + 3, 15, 98);
        te.mood = _immClamp((te.mood || 70) + 4, 10, 98);
        return { ok: true };
      }
      if (p.sub === 'transfer') {
        if (optionId === 'transfer') {
          var depts = _immDepts();
          var dest = null;
          for (var di = 0; di < depts.length; di++) {
            var d = depts[di];
            if (!d || d.id === te.dept) continue;
            var staffed = 0;
            try { if (typeof GAME !== 'undefined' && GAME.sel && typeof GAME.sel.staffedByDept === 'function') staffed = GAME.sel.staffedByDept(d.id); else staffed = _immEmps().filter(function (x) { return x.dept === d.id; }).length; } catch (e6) {}
            if (staffed < (d.hc || 0)) { dest = d; break; }
          }
          if (!dest) return { ok: false, reason: '暂无空缺部门' };
          var oldDept = te.dept;
          var moved = false;
          try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.employees && typeof GAME.mut.employees.transfer === 'function') moved = GAME.mut.employees.transfer(te, dest.id); } catch (e7) {}
          if (!moved) { te.dept = dest.id; moved = true; }
          _immMemAdd(te, '老板同意调岗到' + dest.name, '调动');
          _immFeed('人力资源中心', '林小梅', te.name + '已调到' + dest.name, '人事');
          _immLog('talk-transfer', te.name + ' 调岗：' + oldDept + ' → ' + dest.id, String(te.id));
          return { ok: true, dept: dest.id, deptName: dest.name };
        }
        te.satisfaction = _immClamp((te.satisfaction || 70) - 3, 15, 98);
        return { ok: true, note: '先缓一缓，满意度 -3' };
      }
      return { ok: false, reason: '没有这个选项' };
    }
    case 'crisis': {
      if (typeof crisisAct !== 'function') return { ok: false, reason: '这件事眼下没人接得住，稍后再试' };
      var target = p.caseId || p.omenId;
      if (!target) return { ok: false, reason: '找不到这条危机' };
      if (optionId === 'watch') return { ok: true, note: '先盯着，过期会自己升级' };
      if (optionId === 'prevent') {
        var rp = crisisAct(target, 'qaInspect');
        return rp && rp.ok ? { ok: true, cost: rp.cost || 0 } : { ok: false, reason: (rp && rp.reason) || '处置失败' };
      }
      if (optionId === 'clear') {
        var rc = crisisAct(target, 'backlogClear');
        return rc && rc.ok ? { ok: true, cost: rc.cost || 0 } : { ok: false, reason: (rc && rc.reason) || '处置失败' };
      }
      if (optionId === 'settle') {
        var r1 = crisisAct(target, 'compensate');
        if (!r1 || !r1.ok) return { ok: false, reason: (r1 && r1.reason) || '赔付失败' };
        var r2 = crisisAct(target, 'statement');
        if (!r2 || !r2.ok) return { ok: true, cost: r1.cost || 0, note: '赔付已做，声明没发出去' };
        return { ok: true, cost: (r1.cost || 0) + (r2.cost || 0) };
      }
      /* v2.5 修复 · 监管/批次新选项的执行口：直接调危机处置动作。 */
      if (optionId === 'regulatorComm') {
        var rr = crisisAct(target, 'regulatorComm');
        return rr && rr.ok ? { ok: true, cost: rr.cost || 0, note: '跟主管部门沟通过了，还得再发个声明才压得住' } : { ok: false, reason: (rr && rr.reason) || '沟通失败' };
      }
      if (optionId === 'batchSeal') {
        var rb = crisisAct(target, 'batchSeal');
        return rb && rb.ok ? { ok: true, cost: rb.cost || 0, note: '那批货已经封存了，再发个声明就压得住了' } : { ok: false, reason: (rb && rb.reason) || '封存失败' };
      }
      if (optionId === 'statement') {
        var rs = crisisAct(target, 'statement');
        if (!rs || !rs.ok) return { ok: false, reason: (rs && rs.reason) || '声明失败' };
        /* v2.5 修复 · 声明后的提示按案子类型走达标口径，不再对监管/批次案提赔付。 */
        var _sn = '声明已发，但还差赔付，压不回去';
        if (p.kind === '监管') _sn = '声明已发，还得跟主管部门沟通并报备整改';
        else if (p.kind === '食安' && p.sub === '批次污染') _sn = '声明已发，还得把那批货封存起来，或做个第三方检测';
        return { ok: true, cost: rs.cost || 0, note: _sn };
      }
      if (optionId === 'investigate') {
        var ri = crisisAct(target, 'investigation');
        /* v2.5 修复 · 调查后的提示同上：监管/批次案不提赔付。 */
        var _in = '查清楚了，还得再选赔付或声明';
        if (p.kind === '监管') _in = '查清楚了，还得再发声明、跟主管部门沟通';
        else if (p.kind === '食安' && p.sub === '批次污染') _in = '查清楚了，还得把那批货封存起来，再发个声明';
        if (ri && ri.ok) return { ok: true, cost: ri.cost || 0, note: _in };
        var rv = crisisAct(target, 'verify');
        return rv && rv.ok ? { ok: true, cost: rv.cost || 0, note: '核查了一遍，还得再选赔付或声明' } : { ok: false, reason: ((ri && ri.reason) || (rv && rv.reason) || '调查失败') };
      }
      return { ok: false, reason: '没有这个选项' };
    }
    case 'summit': {
      /* 战略峰会季度追踪待办（v2.63）：去 CEO 经营总览对账，
       * 追踪本身仍由老板在峰会卡上亲手办，这里只带路。 */
      if (optionId === 'see') return { ok: true, goto: 'summit', note: '去 CEO 经营总览的集团战略峰会卡上，对这一季的账' };
      return { ok: true, note: '先放一放，季度追踪的日子还摆在峰会卡上' };
    }
    case 'rival': {
      if (optionId === 'follow') return _immRivalFollowPrice(p.storeId);
      if (optionId === 'promo') return _immRivalPromoBurn(p.storeId);
      if (optionId === 'see') return { ok: true, goto: 'rivalry' };
      return { ok: true, note: '先不管' };
    }
    case 'delivery': {
      var o = null;
      try { if (typeof delivState === 'function') o = delivState().orders.filter(function (x) { return x.id === p.orderId; })[0] || null; } catch (e) {}
      if (!o) return { ok: true, stale: true, note: '这单已经送完了，不用再处理' };
      if (optionId === 'reassign') {
        if (typeof delivReassignOrder !== 'function') return { ok: false, reason: '配送那边眼下派不了单，稍后再试' };
        var r = delivReassignOrder(p.orderId);
        if (!r) return { ok: false, reason: '现在没有空闲骑手' };
        _immFeed('配送管理中心', '杨阳', p.orderId + ' 已改派另一位骑手', '经营');
        _immLog('delivery-reassign', p.orderId + ' 改派骑手', p.orderId);
        return { ok: true, rider: r.id };
      }
      if (optionId === 'compensate') {
        o.cost = o.cost || {};
        o.cost.compensation = (o.cost.compensation || 0) + 10;
        if (o.anomaly) o.anomaly.handled = '已补偿顾客 ¥10';
        _immFeed('配送管理中心', '杨阳', p.orderId + ' 已补偿顾客 ¥10 券，签收时结算', '经营');
        _immLog('delivery-compensate', p.orderId + ' 补偿 ¥10', p.orderId);
        return { ok: true };
      }
      return { ok: true, note: '先晾着，等等看' };
    }
    case 'supplier': {
      var cat = p.cat;
      var idx = st.supplier.index[cat];
      if (optionId === 'accept') {
        st.supplier.lock[cat] = { idx: idx, untilDay: day + 30 };
        _immFeed('供应链中心', '贾春梅', cat + '按新价锁定 30 天，往后采购单都按这个价结算', '经营');
        _immLog('supplier-accept', cat + ' 接受新价，指数 ' + idx + ' 锁 30 天', cat);
        return { ok: true, idx: idx };
      }
      if (optionId === 'press') {
        var win = ((day * 7 + _immHash(cat)) % 10) < 6; /* 成功率 60%，确定性随机 */
        if (win) {
          var ni = Math.max(85, idx - 3);
          st.supplier.index[cat] = ni;
          st.supplier.lock[cat] = { idx: ni, untilDay: day + 30 };
          _immFeed('供应链中心', '贾春梅', cat + '压下来 3%，指数 ' + ni + '，锁定 30 天', '经营');
          _immLog('supplier-press-win', cat + ' 压价成功：' + idx + ' → ' + ni, cat);
          return { ok: true, idx: ni };
        }
        st.supplier.strain[cat] = { untilDay: day + 7 };
        _immFeed('供应链中心', '贾春梅', cat + '那家谈崩了，对方拂袖而去，7 天内没得谈，断供也更敏感了', '经营');
        _immLog('supplier-press-fail', cat + ' 压价失败：7 天无谈价入口，断供阈值收紧', cat);
        return { ok: true, failed: true };
      }
      if (optionId === 'alt') {
        st.supplier.alt[cat] = true;
        st.supplier.index[cat] = Math.min(115, idx + 2);
        st.supplier.onTime = { total: 100, on: 95 };
        st.supplier.noTalkUntil[cat] = day + 30;
        _immFeed('供应链中心', '贾春梅', cat + '换了备选供应商，贵 2%，但准时率回到 95%', '经营');
        _immLog('supplier-alt', cat + ' 换备选：指数 +2%，准时率重置 95%', cat);
        return { ok: true, idx: st.supplier.index[cat] };
      }
      return { ok: false, reason: '没有这个选项' };
    }
    case 'complaint': {
      if (optionId === 'coupon') {
        if (typeof custHandleComplaint !== 'function') return { ok: false, reason: '客服那边眼下接不了这单，稍后再试' };
        var amt = _immClamp(Math.round(opts.amt || IMM_COUPON_DEFAULT), 15, 30);
        var okc = custHandleComplaint(p.complaintId, 'coupon', amt);
        if (!okc) return { ok: false, reason: '现金不够，先想办法' };
        _immLog('complaint-coupon', '投诉信补券 ¥' + amt + '：' + p.complaintId, p.complaintId);
        return { ok: true, amount: amt };
      }
      if (optionId === 'refund') {
        var refund = p.orderAmount || IMM_REFUND_FALLBACK;
        if (!_immSpend(refund, '客诉退款：' + (p.storeName || ''))) return { ok: false, reason: '现金不够，先想办法' };
        if (typeof custHandleComplaint === 'function') custHandleComplaint(p.complaintId, 'reply');
        _immLog('complaint-refund', '投诉信退款 ¥' + refund + '：' + p.complaintId, p.complaintId);
        return { ok: true, amount: refund };
      }
      return { ok: true, note: '先晾着，3 天后会继续升级' };
    }
    case 'pay': {
      if (optionId === 'payAll') return immPayAll();
      return { ok: true, note: '先不付' };
    }
    case 'payroll': {
      if (optionId === 'sign') return immPayrollSign();
      return { ok: true, note: '先不发' };
    }
    case 'letter': {
      if (p.sub === 'rival') {
        if (optionId === 'reply') {
          st.rivalRapport[p.brandId] = Math.min(100, (st.rivalRapport[p.brandId] || 0) + 10);
          _immFeed('品牌营销中心', '孙悦', '给' + (p.brandName || '对手') + '回了信，约了个饭，对方态度缓和了不少', '经营');
          _immLog('letter-reply', '回信对手 ' + p.brandName + '：关系 +10', p.brandId);
          return { ok: true };
        }
        return { ok: true, note: '不回' };
      }
      if (optionId === 'accept') {
        var n = 0;
        try {
          var replied = (typeof CUST_IMPACT !== 'undefined' && CUST_IMPACT.replied) ? CUST_IMPACT.replied : null;
          var lags = (typeof CUST_SEG_LAG !== 'undefined') ? CUST_SEG_LAG : { office: 2, student: 1, family: 3, tourist: 2 };
          var stores = _immStores();
          var segs = (typeof CUST_SEGS !== 'undefined') ? CUST_SEGS : ['office', 'student', 'family', 'tourist'];
          for (var si = 0; si < stores.length; si++) {
            for (var gi = 0; gi < segs.length; gi++) {
              var sg = segs[gi];
              var dv = replied ? replied[sg] * 0.5 : 0.5;
              n += _immImpulse(stores[si].id, sg, dv, lags[sg], 'replied');
            }
          }
        } catch (e) {}
        _immFeed('品牌营销中心', '孙悦', '接受了本地餐饮头条的采访，聊了行无疆这半年的打法', '经营');
        _immLog('letter-press-accept', '接受媒体采访：口碑回补 ' + n + ' 条（replied 行一半）', '');
        return { ok: true, impulses: n };
      }
      st.pressDeclined++;
      if (st.pressDeclined >= 3) { st.pressCooldownUntil = day + 30; st.pressDeclined = 0; }
      return { ok: true, note: '拒绝采访' };
    }
    default:
      return { ok: false, reason: '没有这个选项' };
  }
}
function immChoose(id, optionId, opts) {
  var st = immState();
  var item = null;
  for (var i = 0; i < st.queue.length; i++) if (st.queue[i].id === id) item = st.queue[i];
  if (!item) return { ok: false, reason: '找不到这件事' };
  if (['done', 'expired'].indexOf(item.status) >= 0) return { ok: false, reason: '这件事已经处理过了' };
  if (item.status === 'snoozed') { item.status = 'showing'; st.current = item.id; }
  /* 从待办清单直接点的事项：先置为当前，执行后才能正确结案进 doneLog */
  if (item.status === 'queued') { item.status = 'showing'; st.current = item.id; }
  /* #9：展示与选择时按入队同口径复核源对象；已不在则直接结案丢弃，
   * 返回 ok:true（带 stale 标记）让弹窗关掉，不要拿 ok:false 晾住玩家。 */
  if (!_immValidate(item)) {
    _immDiscardStale(item);
    var nx = immShowNext();
    return { ok: true, stale: true, discarded: true, next: nx ? { id: nx.id, kind: nx.kind, title: nx.title } : null };
  }
  if (item.kind === 'meeting') {
    if (optionId === 'close-minutes') return immMeetingClose(id, true);
    if (optionId === 'close-no-minutes') return immMeetingClose(id, false);
    return { ok: false, reason: '周例会先逐项拍板，再散会' };
  }
  /* 发薪「先不发」：不结案，单据留在待发，今天 17:00 再提醒一次 */
  if (item.kind === 'payroll' && optionId === 'later') {
    item.status = 'snoozed';
    item.snoozedUntil = _immDay() * 1440 + 1020;
    if (st.current === item.id) st.current = null;
    _immLog('payroll-later', '发薪单据先不发，17:00 再提醒', item.id);
    return { ok: true, deferred: true };
  }
  var opt = null;
  for (var j = 0; j < item.options.length; j++) if (item.options[j].id === optionId) opt = item.options[j];
  if (!opt) return { ok: false, reason: '没有这个选项' };
  var r = _immExecute(item, optionId, opts || {});
  if (r && r.stale) { /* 执行瞬间源对象刚消失：同样直接结案丢弃，不报失败 */
    _immDiscardStale(item);
    var nx2 = immShowNext();
    r.next = nx2 ? { id: nx2.id, kind: nx2.kind, title: nx2.title } : null;
    return r;
  }
  if (!r || !r.ok) return r || { ok: false, reason: '执行失败' };
  var next = immCloseCurrent(optionId);
  r.next = next ? { id: next.id, kind: next.kind, title: next.title } : null;
  return r;
}


/* ---------- 门店深化（v2.42）：单店诊断整改 / 店长授权 / 神秘顾客 ----------
 * 单店损益读昨日结算逐店实数（SIM.lastSettle.perStore，与财务页单店
 * 损益表同一份账，hq.js 只读引用不改）；没有结算时读门店当下营收与
 * 面积/人数按结算同口径估房租人工，界面写明是估算、不编精确数。
 * 整改花真钱、到期真改善（健康/评分/人数/免租到账）；授权影响门店
 * 日常与越权风险；暗访真扣费、出报告、进店长考核。 */
function _immStoreOps() { return immState().storeOps; }
function _immEarn(amount, why) {
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') return GAME.mut.money.earn(amount, why); } catch (e) {}
  return false;
}
function _immStorePL(s) {
  var ps = null;
  try {
    if (typeof SIM !== 'undefined' && SIM && SIM.lastSettle && Array.isArray(SIM.lastSettle.perStore)) {
      ps = SIM.lastSettle.perStore.filter(function (x) { return String(x.storeId) === String(s.id) || x.store === s.name; })[0] || null;
    }
  } catch (e) {}
  var rentPer = 120, laborPer = 150;
  try { if (typeof SIM !== 'undefined' && SIM) { rentPer = SIM.RENT_PER_SQM || rentPer; laborPer = SIM.LABOR_PER_DAY || laborPer; } } catch (e) {}
  var rev = ps ? ps.rev : (s.revenue || 0);
  var traffic = ps ? (ps.traffic || 0) : (s.todayCust || 0);
  var food = ps ? ps.food : Math.round(rev * 0.38);
  var rent = ps ? ps.rent : Math.round((s.area || 200) * rentPer / 30);
  var labor = ps ? ps.labor : (s.staff || 10) * laborPer;
  return { rev: Math.round(rev), traffic: traffic, food: Math.round(food), rent: Math.round(rent), labor: Math.round(labor),
    profit: Math.round(rev - food - rent - labor), settled: !!ps,
    ticket: traffic > 0 ? Math.round(rev / traffic * 10) / 10 : null };
}
function immStoreDiag(storeId) {
  var s = _immStoreById(storeId); if (!s) return null;
  var pl = _immStorePL(s), day = _immDay();
  var causes = [];
  function add(kind, sev, text) { causes.push({ kind: kind, severity: sev, text: text, fix: IMM_FIX_CATALOG[kind] }); }
  var seats = s.seats || 40;
  if (pl.traffic > 0 && pl.traffic / seats < 2.2) add('traffic', Math.round((2.2 - pl.traffic / seats) * 30), '客人来得少：昨天 ' + pl.traffic + ' 单，' + seats + ' 个座位没坐满几轮');
  if (pl.ticket != null && pl.ticket < 28) add('ticket', Math.round((28 - pl.ticket) * 4), '客人花得少：每单约 ¥' + pl.ticket + '，招牌菜没卖出组合价');
  if (pl.rev > 0 && pl.food / pl.rev > 0.42) add('food', Math.round((pl.food / pl.rev - 0.42) * 300), '食材吃掉的钱偏多：占营收 ' + Math.round(pl.food / pl.rev * 100) + '%，后厨损耗要盘一盘');
  if (pl.rev > 0 && pl.labor / pl.rev > 0.30) add('labor', Math.round((pl.labor / pl.rev - 0.30) * 300), '人工偏重：占营收 ' + Math.round(pl.labor / pl.rev * 100) + '%，闲时排的人多了');
  if (pl.rev > 0 && pl.rent / pl.rev > 0.22) add('rent', Math.round((pl.rent / pl.rev - 0.22) * 300), '房租压得重：占营收 ' + Math.round(pl.rent / pl.rev * 100) + '%，该跟房东谈一谈了');
  if ((s.health || 80) < 75) add('health', 75 - (s.health || 80), '店里状态不稳：健康分 ' + (s.health || 80) + '，卫生和服务都得再盯紧');
  if (!causes.length && pl.profit < 0) add('traffic', 10, '账面上是亏的，先把客人引进来，营收上去账才转得过来');
  causes.sort(function (a, b) { return b.severity - a.severity; });
  var so = _immStoreOps();
  var active = so.fixes.filter(function (f) { return String(f.storeId) === String(storeId) && f.state === '整改中'; });
  var diag = { storeId: s.id, storeName: s.name, day: day, pl: pl, health: s.health || 80,
    verdict: pl.profit < 0 ? '这家店眼下是亏的' : pl.profit < pl.rev * 0.05 ? '这家店勉强打平，赚得薄' : '这家店是赚钱的',
    causes: causes, activeFixes: active,
    auth: immMgrAuthData(storeId), lastMystery: (so.reports.filter(function (r) { return String(r.storeId) === String(storeId); })[0] || null) };
  so.diag[String(storeId)] = { day: day, profit: pl.profit, rev: pl.rev, topCause: causes.length ? causes[0].kind : '' };
  return diag;
}
/* 拍板整改：真扣钱，days 天后在日界结算改善；同一家店同一项同时只做一轮。 */
function immStoreFixStart(storeId, kind) {
  var s = _immStoreById(storeId); if (!s) return { ok: false, reason: '找不到这家店' };
  var def = IMM_FIX_CATALOG[kind]; if (!def) return { ok: false, reason: '没有这一项整改' };
  var so = _immStoreOps(), day = _immDay();
  if (so.fixes.some(function (f) { return String(f.storeId) === String(storeId) && f.kind === kind && f.state === '整改中'; }))
    return { ok: false, reason: '这一项正在整改，还没到验收的日子' };
  if (!_immSpend(def.cost, s.name + '整改：' + def.name)) return { ok: false, reason: '现金不够，先想办法', cost: def.cost };
  so.seq++;
  var fix = { id: 'fix' + so.seq, storeId: s.id, storeName: s.name, kind: kind, name: def.name, cost: def.cost,
    startDay: day, dueDay: day + def.days, state: '整改中', before: { health: s.health || 80, profit: _immStorePL(s).profit } };
  so.fixes.push(fix);
  _immFeed('运营管理中心', _immMgrNameForStore(s) || '店长', s.name + '开始整改：' + def.name + '，' + def.days + ' 天后验收', '经营');
  _immLog('store-fix-start', s.name + '整改「' + def.name + '」花 ¥' + def.cost, String(storeId));
  return { ok: true, fix: fix, cost: def.cost, dueDay: fix.dueDay };
}
function _immStoreFixSettle(fix, day) {
  var s = _immStoreById(fix.storeId); if (!s) { fix.state = '已验收'; return fix; }
  var note = '';
  if (fix.kind === 'traffic') { s.health = _immClamp((s.health || 80) + 4, 0, 100); if (typeof s.rating === 'number') s.rating = Math.min(5, Math.round((s.rating + 0.1) * 10) / 10); _immImpulse(s.id, null, 1.5, 2, 'store-fix'); note = '门口亮堂了，进店的人眼看着多了'; }
  else if (fix.kind === 'ticket') { s.health = _immClamp((s.health || 80) + 2, 0, 100); if (typeof s.rating === 'number') s.rating = Math.min(5, Math.round((s.rating + 0.1) * 10) / 10); note = '店员学会了搭售招牌菜，每单多卖一点'; }
  else if (fix.kind === 'food') { s.health = _immClamp((s.health || 80) + 3, 0, 100); note = '后厨损耗盘清了，备货不再拍脑袋'; }
  else if (fix.kind === 'labor') { if ((s.staff || 10) > 8) s.staff = (s.staff || 10) - 1; s.health = _immClamp((s.health || 80) + 1, 0, 100); note = '排班重排好了，闲时少一个人，忙时照样顶得住'; }
  else if (fix.kind === 'rent') {
    var win = ((_immHash(fix.id + s.name) + day) % 10) < 7;
    if (win) { var rebate = Math.round(_immStorePL(s).rent * 7); _immEarn(rebate, s.name + '房东给了免租期'); fix.rebate = rebate; note = '房东松了口，给了一周免租，¥' + rebate.toLocaleString() + ' 已经落账'; }
    else note = '房东没松口，免租没谈下来，钱花在了请人吃饭和做方案上';
  }
  else { s.health = _immClamp((s.health || 80) + 5, 0, 100); note = '全店大扫除加再培训，店里看着利索多了'; }
  fix.state = '已验收'; fix.doneDay = day; fix.note = note;
  fix.after = { health: s.health || 80, profit: _immStorePL(s).profit };
  _immFeed('运营管理中心', _immMgrNameForStore(s) || '店长', s.name + '整改验收：' + note, '经营');
  _immLog('store-fix-done', s.name + '整改验收：' + note, String(fix.storeId));
  return fix;
}
/* —— 店长授权：档位真影响日常表现与越权风险 —— */
function immMgrAuthData(storeId) {
  var so = _immStoreOps(), a = so.auth[String(storeId)];
  var level = a ? a.level : 1;
  var def = IMM_AUTH_LEVELS[level] || IMM_AUTH_LEVELS[1];
  return { storeId: storeId, level: level, name: def.name, priceBand: def.priceBand, promoBudget: def.promoBudget,
    schedule: def.schedule, setDay: a ? a.setDay : null, incidents: a ? (a.incidentCount || 0) : 0,
    pending: so.incidents.filter(function (x) { return String(x.storeId) === String(storeId) && x.state === '待处置'; }) };
}
function immMgrAuthSet(storeId, level) {
  var s = _immStoreById(storeId); if (!s) return { ok: false, reason: '找不到这家店' };
  level = Math.max(0, Math.min(2, Math.round(level || 0)));
  var so = _immStoreOps(), day = _immDay(), prev = so.auth[String(storeId)];
  so.auth[String(storeId)] = { level: level, setDay: day, incidentCount: prev ? (prev.incidentCount || 0) : 0, goodDays: prev ? (prev.goodDays || 0) : 0 };
  var rec = _immMgrRecord(storeId);
  if (rec) {
    if (level === 2) { rec.satisfaction = _immClamp((rec.satisfaction || 70) + 4, 15, 98); rec.stress = _immClamp((rec.stress || 40) - 3, 5, 98); }
    if (level === 0) { rec.satisfaction = _immClamp((rec.satisfaction || 70) - 4, 15, 98); rec.stress = _immClamp((rec.stress || 40) + 4, 5, 98); }
  }
  var def = IMM_AUTH_LEVELS[level];
  _immFeed('运营管理中心', _immMgrNameForStore(s) || '店长', s.name + '店长授权调到「' + def.name + '」：' + def.priceBand + '，每月活动钱 ¥' + def.promoBudget.toLocaleString(), '经营');
  _immLog('mgr-auth', s.name + '店长授权 → ' + def.name, String(storeId));
  return { ok: true, auth: immMgrAuthData(storeId) };
}
function immAuthIncidentAct(incidentId, mode) {
  var so = _immStoreOps();
  var inc = so.incidents.filter(function (x) { return x.id === incidentId; })[0];
  if (!inc || inc.state !== '待处置') return { ok: false, reason: '这件事已经处置过了' };
  var s = _immStoreById(inc.storeId), rec = s ? _immMgrRecord(inc.storeId) : null, day = _immDay();
  var text = '';
  if (mode === 'fine') {
    var back = Math.round((inc.amount || 0) * 0.5);
    if (back > 0) _immEarn(back, (s ? s.name : '门店') + '店长越权追回');
    if (rec) { rec.satisfaction = _immClamp((rec.satisfaction || 70) - 6, 15, 98); rec.stress = _immClamp((rec.stress || 40) + 5, 5, 98); }
    text = '罚了店长，追回 ¥' + back.toLocaleString() + '，店里都知道规矩不是摆设了';
    inc.state = '已处罚'; inc.recovered = back;
  } else if (mode === 'forgive') {
    if (rec) rec.satisfaction = _immClamp((rec.satisfaction || 70) + 3, 15, 98);
    text = '这次不追究，店长松了口气，往后胆子怕是更大了';
    inc.state = '不追究';
  } else {
    if (rec) { rec.satisfaction = _immClamp((rec.satisfaction || 70) - 4, 15, 98); rec.stress = _immClamp((rec.stress || 40) + 5, 5, 98); }
    var a = so.auth[String(inc.storeId)];
    if (a && a.level > 1) a.level = 1;
    text = '当面训诫了一顿，授权先收回一档，店长点头记下了';
    inc.state = '已训诫';
  }
  inc.doneDay = day;
  _immFeed('运营管理中心', s ? (_immMgrNameForStore(s) || '店长') : '店长', (s ? s.name : '门店') + '越权的事处置了：' + text, '经营');
  _immLog('mgr-auth-incident', (s ? s.name : '') + '越权处置：' + text, String(inc.storeId));
  return { ok: true, incident: inc, text: text };
}
/* —— 神秘顾客暗访：真扣费、出报告、进店长考核 —— */
function immMysterySend(storeId) {
  var s = _immStoreById(storeId); if (!s) return { ok: false, reason: '找不到这家店' };
  var so = _immStoreOps(), day = _immDay(), last = so.mystery[String(storeId)];
  if (last && day - last.day < IMM_MYSTERY_COOLDOWN) return { ok: false, reason: '这家店刚暗访过，' + (IMM_MYSTERY_COOLDOWN - (day - last.day)) + ' 天后再派人去' };
  if (!_immSpend(IMM_MYSTERY_COST, s.name + '神秘顾客暗访')) return { ok: false, reason: '现金不够，先想办法', cost: IMM_MYSTERY_COST };
  var badToday = 0;
  try { if (typeof custState === 'function') custState().complaints.forEach(function (c) { if (String(c.storeId) === String(storeId) && day - c.day <= 3) badToday++; }); } catch (e) {}
  function score(base, salt) { return Math.round(_immClamp(base + ((_immHash(s.name + salt + day) % 17) - 8), 30, 98)); }
  var health = s.health || 80, ratingScore = (typeof s.rating === 'number' ? s.rating * 20 : health);
  var service = score((health + ratingScore) / 2 - badToday * 3, 'service');
  var hygiene = score(health, 'hygiene');
  var dish = score(ratingScore, 'dish');
  var total = Math.round((service + hygiene + dish) / 3);
  var findings = [];
  if (service < 70) findings.push('进门没人招呼，等了好一会儿才有人来点单');
  if (hygiene < 70) findings.push('桌面和洗手间收拾得不勤，看着有点脏');
  if (dish < 70) findings.push('招牌菜出品不稳，味道和上次来不一样');
  if (!findings.length) findings.push('进门有人招呼，出品稳，店里收拾得利索');
  so.seq++;
  var report = { id: 'mys' + so.seq, storeId: s.id, storeName: s.name, day: day, cost: IMM_MYSTERY_COST,
    service: service, hygiene: hygiene, dish: dish, total: total,
    grade: total >= 85 ? '优秀' : total >= 70 ? '合格' : total >= 55 ? '待改进' : '不合格', findings: findings };
  so.reports.unshift(report); if (so.reports.length > 40) so.reports.length = 40;
  so.mystery[String(storeId)] = { day: day, total: total };
  var rec = _immMgrRecord(storeId);
  if (rec) {
    rec.assessScore = total; rec.assessDay = day;
    if (total >= 85) { rec.satisfaction = _immClamp((rec.satisfaction || 70) + 3, 15, 98); s.health = _immClamp(health + 1, 0, 100); }
    else if (total < 55) { rec.satisfaction = _immClamp((rec.satisfaction || 70) - 5, 15, 98); rec.stress = _immClamp((rec.stress || 40) + 6, 5, 98); s.health = _immClamp(health - 1, 0, 100); }
    else if (total < 70) { rec.stress = _immClamp((rec.stress || 40) + 3, 5, 98); }
  }
  if (total < 60) _immAddTask({ name: '暗访整改：' + s.name, dept: '质量安全中心', owner: '孙丽', due: day + 3, pr: 0 });
  _immFeed('质量安全中心', '孙丽', s.name + '神秘顾客报告回来了：' + report.grade + '（' + total + ' 分），' + findings[0], '经营');
  _immLog('mystery', s.name + '暗访 ' + total + ' 分（服务 ' + service + ' / 卫生 ' + hygiene + ' / 出品 ' + dish + '）', String(storeId));
  return { ok: true, report: report, cost: IMM_MYSTERY_COST };
}
function immMysteryReports(storeId) {
  return _immStoreOps().reports.filter(function (r) { return storeId == null || String(r.storeId) === String(storeId); });
}
/* 日界推进：整改验收 + 授权门店日常（没设授权/没整改的店一律不动）。 */
function immStoreOpsTick(day) {
  if (typeof day !== 'number') day = _immDay();
  var so = _immStoreOps();
  if (so.lastTickDay >= day) return { fixes: 0, incidents: 0 };
  so.lastTickDay = day;
  var doneFixes = 0, newIncidents = 0;
  so.fixes.forEach(function (f) { if (f.state === '整改中' && day >= f.dueDay) { _immStoreFixSettle(f, day); doneFixes++; } });
  Object.keys(so.auth).forEach(function (sid) {
    var a = so.auth[sid], s = _immStoreById(sid);
    if (!s || !a || a.level <= 0) return;
    var rec = _immMgrRecord(sid);
    var roll = _immRng(_immHash(sid + '|' + day + '|auth'))();
    var incidentP = a.level === 2 ? 0.16 : 0.05;
    if (rec && (rec.stress || 40) > 75) incidentP += 0.06;
    if (roll < incidentP) {
      var kinds = [
        { kind: '超额促销', amount: 6000 + (_immHash(sid + day) % 5) * 2000, text: '店长没报备就把活动做大了，券发超了额度' },
        { kind: '私自降价', amount: 4000 + (_immHash(sid + day) % 4) * 1500, text: '店长私自把招牌菜降了价，客人是多了，账薄了' },
        { kind: '排班过松', amount: 3000 + (_immHash(sid + day) % 3) * 1000, text: '店长排班排得太松，闲时店里站了一排人' },
      ];
      var k = kinds[_immHash(sid + 'k' + day) % kinds.length];
      if (_immSpend(k.amount, s.name + '店长越权：' + k.kind)) {
        so.seq++;
        so.incidents.unshift({ id: 'inc' + so.seq, storeId: s.id, storeName: s.name, day: day, kind: k.kind, amount: k.amount, text: k.text, state: '待处置' });
        if (so.incidents.length > 40) so.incidents.length = 40;
        a.incidentCount = (a.incidentCount || 0) + 1; newIncidents++;
        _immFeed('运营管理中心', _immMgrNameForStore(s) || '店长', s.name + '出了越权的事：' + k.text + '，多花了 ¥' + k.amount.toLocaleString() + '，等董事长处置', '经营');
        _immLog('mgr-auth-incident-new', s.name + '越权「' + k.kind + '」¥' + k.amount, String(sid));
      }
      return;
    }
    /* 放手/标准授权的日常好处：店长自己拿主意，店里状态慢慢往上走；
     * 放手档还会自己花活动钱引流（真扣，额度内）。 */
    a.goodDays = (a.goodDays || 0) + 1;
    if ((s.health || 80) < 92 && roll < 0.55) s.health = _immClamp((s.health || 80) + 1, 0, 100);
    if (a.level === 2 && roll >= 0.55 && roll < 0.8 && _immSpend(800, s.name + '店长自主活动')) _immImpulse(s.id, null, 0.8, 2, 'mgr-auth-promo');
  });
  return { fixes: doneFixes, incidents: newIncidents };
}

/* ---------- 日界总入口（sim.js _onDayBoundary 调） ---------- */
function immDayBoundary(day) {
  if (typeof day !== 'number') day = _immDay();
  var st = immState();
  immExpireSweep(day);
  immSupplierScan(day);
  immAskScan(day);
  immTalkScan(day);
  immPressScan(day);
  immMorningBrief(day);
  immPromoBurnTick(day);
  immRectifySettle(day);
  immStoreOpsTick(day); // v2.42 整改验收 + 店长授权日常
  immPrestige(true);
  /* 对手好感每天自然回落 1 点（回信缓和一阵子，不是永久的） */
  for (var b in st.rivalRapport) if (st.rivalRapport[b] > 0) st.rivalRapport[b]--;
  immWeeklyMeeting();
  return immQueueList().length;
}
function immTick(day, min) {
  var st = immState();
  _immRequeueSnoozed(st);
  return immShowNext();
}
function immBudgetHoldActive(deptId, day) {
  var st = immState();
  var h = st.budgetHold[deptId];
  if (!h) return false;
  if (typeof day !== 'number') day = _immDay();
  return day <= h.untilDay;
}

/* ================= IMMERSION API（给界面组 immersion-ui.js 的调用入口） =================
 * immGetCurrent()            当前正弹的事项（无则 null）
 * immQueueList()             待办清单（按优先级排好）
 * immTodoCategories(items?)  待办类别与每类几件（战略类含 kind summit，只读现算）
 * immTodoFilter(cat, items?) 按类别挑待办（只影响展示，不进存档、不落键）
 * immTodoCategoryOf(kind) / immTodoEmptyText(cat) 事项归哪类 / 该类空态说法
 * immChoose(id, optionId, opts) 选一个选项并执行真实后果，返回 {ok, next}
 * immSnooze(id)              稍后再说（4 小时后重新排队）
 * immShowNext() / immDequeue() 弹下一件
 * immPrestige()              声望 {value, title, pressLine}
 * immMorningBrief(day)       晨报入队（返回事项；payload.lines 是五行读数）
 * immSignData(id) / immSignAct(id, action, opinion) / immSignAppr(id, action, opinion)
 * immStoreVisit(storeId)     视察汇报数据；immVisitPraise/Scold/Rectify(storeId) 三拍板
 * immMgrRecord(storeId)      店长记录（GAME.state.immersion.mgrs[storeId]，满意度/心情/压力）
 * immPayrollCeremony()       发薪单据预览；immPayrollSign() 签字发放
 * immPayRequest()            请款汇总入队；immPayOne(id) / immPayAll() 逐笔/全部付款
 * immWeeklyMeeting()         周例会入队；immMeetingDecide(id, idx) 逐项拍板；immMeetingClose(id, withMinutes) 散会
 * immPriceFor(cat)           供应商品类结算价系数（采购单创建处读它）
 * immLogicToastGuard() / immToastBuffer(text) / immLogicFlushToastBuffer()  逻辑层 toast 缓冲（界面层活入口为 immToastGuard(msg) / immFlushToastBuffer()）
 * immRestore()               读档恢复；immDayBoundary(day) 日界总入口
 * immStoreDiag(storeId)      单店诊断（昨日结算逐店账 + 亏损原因 + 整改项）
 * immStoreFixStart(storeId, kind) 拍板整改（真扣钱，到期验收真改善）
 * immMgrAuthData/Set(storeId, level) 店长授权档位；immAuthIncidentAct(id, mode) 处置越权
 * immMysterySend(storeId)    神秘顾客暗访（真扣费出报告）；immMysteryReports(storeId)
 */
IMMERSION_READY = true;
