/* ================= 多品牌孵化 · 品牌矩阵与试点（一期）（sandbox/brands/brands.js） =================
 * 依据 BRANDS-DESIGN.md 一期范围（§14 一期行）实现：
 *   · GAME.state.brands 域懒种子：只建主品牌 main 一条（stage='mature'、
 *     source='main'），不回溯历史账；副品牌汇总量一律现算，不另存一份。
 *   · 门店 / dishes 的 brandId 缺省兼容读口：sel 侧缺省 'main'（宿主加字段
 *     补丁规格见 BRANDS-SPLICE.md），不迁移存档。
 *   · 业态候选池一期四行（茶饮 / 烘焙 / 粉面小馆 / 预制菜零售，§3.1）+
 *     每业态候选名池 6–8 名 + 商标查重 mut.brands.renameCheck（§3.2）。
 *   · 立项向导数据流 + 审批 / 项目挂靠（宿主补丁规格见 SPLICE）。
 *   · 品牌负责人任命 mut.brands.setHead（读 EMP；不在任 → stage 转 watch）。
 *   · 试点阶段：宿主店档口记录、21 天观察、三条达标线、评审两分支
 *     （过 → 可申请晋级 first；不达线 → shelved 或换宿主重试 1 次）。
 *   · 孵化预算分段拨付：阶段封顶（试点 ¥60,000），超段 110% 自动冻结 +
 *     评审标记；拨付 / 花费一律走 GAME.mut.money。
 *   · 品牌数硬上限 5（含主品牌）；brandDayTick 订阅 GAME 'time' 按 _day 幂等
 *     （商标 pending→registered 周期、试点观察时钟、负责人不在任判定）。
 *   · 并购接纳 mut.brands.acceptHandover(h)（组长定案① / 稿 §10.1）：一期只
 *     实现接纳函数 + 自检，收购留牌的执行在 ACQUIRE 二期。
 * 二期（首店 / 复制 / P&L 品牌维 / halo / 口碑传导）三期（砍品牌 / 估值 /
 * 火锅夜宵入池）本轮不做；subRef / ipoRef 恒 null 字段预留。
 * 红线：钱只走 GAME.mut.money.*；不新增总部部门；界面文案只写游戏世界的事。
 * 就绪旗 BRANDS_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 BRAND_PARAMS 参数区，可调数值集中于此。
 */
var BRANDS_READY = false;

/* ================= 参数区（§13，可调数值集中于此，函数内不散写） ================= */
var BRAND_PARAMS = {
  maxBrands: 5,               // 存续品牌数硬上限（含主品牌，§9.3 / §13）
  pilotDays: 21,              // 试点观察期（天，§13）
  pilotOrderRatio: 0.08,      // 试点达标线：日均单量 ≥ 宿主店当日单量 8%（§13）
  pilotRetries: 1,            // 试点不达线可换宿主店重试次数（§4.1）
  stageCaps: { pilot: 60000 }, // 阶段预算封顶（§13：试点 ¥60,000；其余阶段一期未定段封顶，拨付额即段上限）
  freezeRatio: 1.10,          // 任一阶段花费超段上限 110% 自动冻结拨付 + 评审标记（§4.3）
  tmMinDays: 30,              // 商标 pending → registered 周期下限（§13：30–60 天）
  tmMaxDays: 60,              // 商标 pending → registered 周期上限（§13）
  menuSlots: { pilot: 4, store: 8, main: 12 }, // 副品牌菜单位（§13，二期用，一期仅档案预留）
  mainBrandId: 'main',
  mainBrandName: '行无疆',
};
/* 业态候选池一期四行（§3.1）：客层修正叠加 zone 基准、客单带（元）、食材成本率带（%） */
var BRAND_KIND_POOL = [
  { kind: '茶饮', segMod: { '学生': 10, '上班族': 5 }, ticket: [15, 25], cost: [30, 35],
    synergy: '店中店最易落地，下午茶时段与正餐错峰，还能共用门店客流', conflict: '抢同一批学生的下午消费，出杯动线与出餐动线争人手' },
  { kind: '烘焙', segMod: { '家庭': 10 }, ticket: [25, 45], cost: [32, 38],
    synergy: '早餐时段补上主品牌的空档，中央厨房的半成品正对口', conflict: '保质期短、报损率高，拖累库存周转' },
  { kind: '粉面小馆', segMod: { '上班族': 8, '学生': 5 }, ticket: [18, 30], cost: [30, 36],
    synergy: '出餐快、模型轻，复制速度最快，与主品牌粉面工艺相通', conflict: '与主品牌同业态门店在同一个商圈会直接分流' },
  { kind: '预制菜零售', segMod: { '家庭': 12, '上班族': 3 }, ticket: [40, 80], cost: [45, 55],
    synergy: '中央厨房产能的天然出口，门店档口就能卖，不必独立开店', conflict: '不吃堂食吃渠道，口碑传播慢；冷链断链就是食安风险' },
];
/* 候选名池（§3.2）：每业态 6–8 名，按业态气质拟，玩家从池中选名、不自由打字 */
var BRAND_NAME_POOL = {
  '茶饮': ['青禾茶饮', '半山茶事', '汀州茶铺', '云汀茶饮', '拾光茶站', '岚山茶集', '禾下茶坊'],
  '烘焙': ['麦田初醒', '晨光麦坊', '谷雨烘焙', '麦香里', '南风麦田', '初炉烘焙', '禾麦工坊'],
  '粉面小馆': ['一碗人间', '巷口粉面', '三鲜粉面', '南巷小面', '一筷粉面', '街坊面馆', '小满面馆'],
  '预制菜零售': ['灶下鲜', '一日三餐铺', '鲜禾到家', '禾鲜集', '半日鲜铺', '邻里鲜食', '厨房里'],
};
/* 商标查重比对池兜底（§3.2）：rivals 域未就绪时用四家对手的既定名 */
var BRAND_RIVAL_NAMES_FALLBACK = ['粤陈记', '味先生', '老广记', '点都德式茶楼'];
/* 读音近似字组（§3.2）：同组字互换视为读音近似（如 陈/臣/辰/晨） */
var BRAND_SOUND_GROUPS = ['陈臣辰晨', '记纪继', '家加嘉', '味未卫', '广光', '德得', '都读', '茶察', '鲜先', '麦脉', '禾和河', '山汕', '州洲', '云芸', '光广', '田甜', '香乡', '里理', '坊方', '铺浦', '集吉'];
var BRAND_STAGE_NAMES = { pilot: '试点', first: '独立首店', replicate: '小批量复制', scale: '规模化', mature: '当家品牌', watch: '评审观察', closed: '已停牌', shelved: '商标闲置' };

/* ================= 工具 ================= */
function brandDay() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  try { if (typeof gDay === 'number') return gDay; } catch (e) {}
  return 214;
}
function brandMoney(n) {
  try { if (typeof fmt === 'function') return fmt(n); } catch (e) {}
  return '¥' + Math.round(n || 0).toLocaleString();
}
function brandMainName() {
  try { if (typeof BRAND !== 'undefined' && BRAND) return BRAND; } catch (e) {}
  return BRAND_PARAMS.mainBrandName;
}
function brandBump() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('brands', {}); } catch (e) {}
}
function brandFeed(text) {
  try { if (typeof feedAdd === 'function') { feedAdd(text); return; } } catch (e) {}
  try { if (typeof EVLOG !== 'undefined' && EVLOG && typeof EVLOG.record === 'function') EVLOG.record({ day: brandDay(), kind: 'brand', text: text }); } catch (e) {}
}
function brandEmpById(id) {
  var list = null;
  try { list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees) ? GAME.state.employees.list : null; } catch (e) {}
  if (!list) { try { list = (typeof EMP !== 'undefined') ? EMP : null; } catch (e) { list = null; } }
  if (!list) return null;
  for (var i = 0; i < list.length; i++) if (list[i] && list[i].id === id) return list[i];
  return null;
}
function brandStoreById(id) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.sel.storeById) return GAME.sel.storeById(id); } catch (e) {}
  return null;
}

/* ================= 状态：GAME.state.brands 懒种子（§2.1 / §12） ================= */
function brandMainSeed(day) {
  return {
    id: 'main', name: brandMainName(), kind: null,
    source: 'main', stage: 'mature', headEmpId: null, bornDay: day,
    pilot: null, pilotRetries: 0, canPromote: false, awaitingVerdict: false,
    budget: { approved: 0, spent: 0, stageCap: 0 }, frozen: false, reviewMark: '',
    subsidy: { totalIn: 0, months: 0 }, cashWatch: 0, repSeed: 0,
    tmStatus: 'registered', tmApplyDay: day, tmDueDays: 0,
    approvalStatus: '已批准', apprId: null, projId: null,
    storeIds: [], handover: null, subRef: null, ipoRef: null,
  };
}
function brandNormalize(b, day) {
  if (!b) return b;
  if (b.kind === undefined) b.kind = null;
  if (!b.source) b.source = (b.id === 'main') ? 'main' : 'incubated';
  if (!b.stage) b.stage = (b.id === 'main') ? 'mature' : 'pilot';
  if (b.headEmpId === undefined) b.headEmpId = null;
  if (typeof b.bornDay !== 'number') b.bornDay = day;
  if (b.pilot === undefined) b.pilot = null;
  if (typeof b.pilotRetries !== 'number') b.pilotRetries = 0;
  if (typeof b.canPromote !== 'boolean') b.canPromote = false;
  if (typeof b.awaitingVerdict !== 'boolean') b.awaitingVerdict = false;
  if (!b.budget) b.budget = { approved: 0, spent: 0, stageCap: 0 };
  if (typeof b.budget.approved !== 'number') b.budget.approved = 0;
  if (typeof b.budget.spent !== 'number') b.budget.spent = 0;
  if (typeof b.budget.stageCap !== 'number') b.budget.stageCap = 0;
  if (typeof b.frozen !== 'boolean') b.frozen = false;
  if (!b.reviewMark) b.reviewMark = '';
  if (!b.subsidy) b.subsidy = { totalIn: 0, months: 0 };
  if (typeof b.cashWatch !== 'number') b.cashWatch = 0;
  if (typeof b.repSeed !== 'number') b.repSeed = 0;
  if (!b.tmStatus) b.tmStatus = (b.id === 'main') ? 'registered' : 'pending';
  if (typeof b.tmApplyDay !== 'number') b.tmApplyDay = day;
  if (typeof b.tmDueDays !== 'number') b.tmDueDays = 0;
  if (!b.approvalStatus) b.approvalStatus = '';
  if (b.apprId === undefined) b.apprId = null;
  if (b.projId === undefined) b.projId = null;
  if (!Array.isArray(b.storeIds)) b.storeIds = [];
  if (b.handover === undefined) b.handover = null;
  if (b.subRef === undefined) b.subRef = null;
  if (b.ipoRef === undefined) b.ipoRef = null;
  return b;
}
function brandState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.brands : null; } catch (e) { st = null; }
  var day = brandDay();
  if (!st) {
    /* 懒种子：只建主品牌一条，不回溯历史账、不凭空造副品牌（§2.2 / §12） */
    st = { list: [brandMainSeed(day)], seq: 1, _day: -1 };
    try { GAME.state.brands = st; } catch (e) {}
  }
  if (!Array.isArray(st.list)) st.list = [];
  if (typeof st.seq !== 'number') st.seq = st.list.length;
  if (typeof st._day !== 'number') st._day = -1;
  var hasMain = false;
  st.list.forEach(function (b) { brandNormalize(b, day); if (b.id === 'main') hasMain = true; });
  if (!hasMain) st.list.unshift(brandMainSeed(day));
  return st;
}
/* 存档恢复后调用（save.js 恢复行，规格见 BRANDS-SPLICE）：补齐字段、日推进基线对齐今天 */
function brandRestore() {
  var st = brandState();
  st._day = brandDay();
  return st;
}
function brandById(id) {
  var st = brandState();
  for (var i = 0; i < st.list.length; i++) if (st.list[i].id === id) return st.list[i];
  return null;
}
function brandActiveCount() {
  return brandState().list.filter(function (b) { return b.stage !== 'closed' && b.stage !== 'shelved'; }).length;
}
function brandKindRow(kind) {
  for (var i = 0; i < BRAND_KIND_POOL.length; i++) if (BRAND_KIND_POOL[i].kind === kind) return BRAND_KIND_POOL[i];
  return null;
}

/* ================= 派生读口（GAME.sel.brand*） ================= */
/* 门店 brandId 缺省兼容读口：老门店无 brandId 字段时按 'main' 读，不迁移存档（§12） */
function brandStoreBrandId(store) {
  if (!store) return BRAND_PARAMS.mainBrandId;
  return store.brandId || BRAND_PARAMS.mainBrandId;
}
function brandDishBrandId(dish) {
  if (!dish) return BRAND_PARAMS.mainBrandId;
  return dish.brandId || BRAND_PARAMS.mainBrandId;
}
function brandStores(brandId) {
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  return list.filter(function (s) { return brandStoreBrandId(s) === brandId; });
}
function brandStoreCount(brandId) {
  var b = brandById(brandId);
  if (b && Array.isArray(b.storeIds) && b.storeIds.length) {
    /* 收购接纳的门店清单在集成期回写门店 brandId 之前，先按接纳清单计（§10.1） */
    var live = brandStores(brandId).length;
    return Math.max(live, b.storeIds.length);
  }
  return brandStores(brandId).length;
}
/* 试点达标判定明细（§4.1 阶段一）：哪项达线、哪项差多少，都给数 */
function brandPilotGate(brand) {
  var row = brand ? brandKindRow(brand.kind) : null;
  var p = brand ? brand.pilot : null;
  var gate = { ready: false, days: 0, orderRatio: 0, orderNeed: BRAND_PARAMS.pilotOrderRatio, costRate: null, costMax: row ? row.cost[1] : null, complaints: 0, pass: false, lines: [] };
  if (!p || !p.samples || !p.samples.length) { gate.lines.push('试点还没开始记账'); return gate; }
  var so = 0, sh = 0, sc = 0;
  p.samples.forEach(function (s) { so += s.orders || 0; sh += s.hostOrders || 0; sc += s.costRate || 0; gate.complaints += s.foodComplaints || 0; });
  gate.days = p.samples.length;
  gate.orderRatio = sh > 0 ? so / sh : 0;
  gate.costRate = +(sc / p.samples.length).toFixed(1);
  gate.ready = gate.days >= BRAND_PARAMS.pilotDays;
  var okOrder = gate.orderRatio >= gate.orderNeed;
  var okCost = gate.costMax == null || gate.costRate <= gate.costMax;
  var okSafe = gate.complaints === 0;
  gate.pass = gate.ready && okOrder && okCost && okSafe;
  gate.lines.push('单量：档口日均单量是宿主店的 ' + (gate.orderRatio * 100).toFixed(1) + '%（要到 ' + (gate.orderNeed * 100).toFixed(0) + '%）' + (okOrder ? ' · 达线' : ' · 还差一点'));
  gate.lines.push('食材成本率：' + gate.costRate + '%' + (gate.costMax != null ? '（' + brand.kind + '最高 ' + gate.costMax + '%）' : '') + (okCost ? ' · 达线' : ' · 超了'));
  gate.lines.push('食安投诉：' + gate.complaints + ' 起' + (okSafe ? ' · 干净' : ' · 有投诉，过不了评审'));
  if (!gate.ready) gate.lines.push('观察期：已记 ' + gate.days + ' 天，还差 ' + (BRAND_PARAMS.pilotDays - gate.days) + ' 天才满 ' + BRAND_PARAMS.pilotDays + ' 天');
  return gate;
}
function brandStageGate(brandId) {
  var b = brandById(brandId);
  if (!b) return null;
  if (b.stage === 'pilot' || (b.pilot && !b.pilot.verdict)) return brandPilotGate(b);
  return { ready: true, pass: !!b.canPromote, lines: [b.stage === 'mature' ? '当家品牌，照常经营' : '这一阶段的评审二期再细化'] };
}

/* ================= 商标查重（§3.2） ================= */
function brandSoundNorm(s) {
  var out = '';
  String(s || '').split('').forEach(function (ch) {
    var rep = ch;
    for (var i = 0; i < BRAND_SOUND_GROUPS.length; i++) { if (BRAND_SOUND_GROUPS[i].indexOf(ch) >= 0) { rep = BRAND_SOUND_GROUPS[i][0]; break; } }
    out += rep;
  });
  return out;
}
function brandCommonSubstr(a, b) {
  var best = '';
  for (var i = 0; i < a.length; i++) for (var j = i + 2; j <= a.length; j++) {
    var sub = a.slice(i, j);
    if (sub.length > best.length && b.indexOf(sub) >= 0) best = sub;
  }
  return best;
}
/* 业态通名（茶饮 / 粉面 / 面馆等）家家都带，不算品牌核心字，查重时剔除，
 * 否则同业态候选名彼此都会误撞（实测「云汀茶饮」对「青禾茶饮」只共享「茶饮」） */
var BRAND_GENERIC_WORDS = ['茶饮', '烘焙', '粉面', '小馆', '面馆', '零售', '餐饮', '美食', '小吃', '火锅', '烧烤', '茶楼', '快餐', '粤菜'];
function brandCommonCore(a, b) {
  var best = '';
  for (var i = 0; i < a.length; i++) for (var j = i + 2; j <= a.length; j++) {
    var sub = a.slice(i, j);
    if (sub.length > best.length && b.indexOf(sub) >= 0 && BRAND_GENERIC_WORDS.indexOf(sub) < 0) best = sub;
  }
  return best;
}
function brandTmPool(excludeId) {
  var pool = [{ name: brandMainName(), why: '集团当家品牌' }];
  try {
    var rv = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.rivals : null;
    var names = [];
    if (rv && Array.isArray(rv.brands)) rv.brands.forEach(function (x) { if (x && x.name) names.push(x.name); });
    if (rv && Array.isArray(rv.list)) rv.list.forEach(function (x) { if (x && x.name) names.push(x.name); });
    if (!names.length) names = BRAND_RIVAL_NAMES_FALLBACK.slice();
    names.forEach(function (n) { pool.push({ name: n, why: '街上同行' }); });
  } catch (e) { BRAND_RIVAL_NAMES_FALLBACK.forEach(function (n) { pool.push({ name: n, why: '街上同行' }); }); }
  brandState().list.forEach(function (b) {
    if (b.id === 'main' || b.id === excludeId) return;
    pool.push({ name: b.name, why: b.stage === 'shelved' || b.stage === 'closed' ? '集团闲置商标' : '集团已有品牌' });
  });
  return pool;
}
/* renameCheck(name, brandId?)：完全重名驳回；共享 2 字核心字或读音近似驳回并给
 * 世界内原因；通过时若给了 brandId，落名并置 tmStatus='pending' 起商标周期。 */
function brandRenameCheck(name, brandId) {
  name = String(name == null ? '' : name).replace(/[\s·・]/g, '');
  if (!name) return { ok: false, name: name, reason: '先挑个名字再来报。' };
  var pool = brandTmPool(brandId || null);
  for (var i = 0; i < pool.length; i++) {
    var pn = String(pool[i].name || '').replace(/[\s·・]/g, '');
    if (!pn) continue;
    if (pn === name) return { ok: false, name: name, hit: pool[i].name, reason: '「' + name + '」跟' + pool[i].why + '「' + pool[i].name + '」一模一样，顾客分不清，换个名字再试。' };
    var shared = brandCommonCore(name, pn);
    if (shared.length >= 2) return { ok: false, name: name, hit: pool[i].name, reason: '「' + name + '」与「' + pool[i].name + '」太像了，都带着「' + shared + '」，容易让顾客认错，换个名字再试。' };
    var sn = brandSoundNorm(name), sp = brandSoundNorm(pn);
    if (sn === sp || brandCommonCore(sn, sp).length >= 2) return { ok: false, name: name, hit: pool[i].name, reason: '「' + name + '」念起来跟「' + pool[i].name + '」差不多，顾客听着容易混，换个名字再试。' };
  }
  var res = { ok: true, name: name, reason: '这个名字街上没人用，集团里也没撞上，可以报商标。' };
  if (brandId) {
    var b = brandById(brandId);
    if (b && b.id !== 'main') {
      b.name = name; b.tmStatus = 'pending'; b.tmApplyDay = brandDay();
      b.tmDueDays = brandTmDueDays(name);
      brandBump();
    }
  }
  return res;
}
function brandTmDueDays(name) {
  var h = 0;
  String(name || '').split('').forEach(function (ch) { h = (h * 31 + ch.charCodeAt(0)) % 997; });
  return BRAND_PARAMS.tmMinDays + (h % (BRAND_PARAMS.tmMaxDays - BRAND_PARAMS.tmMinDays + 1));
}

/* ================= 立项（§3.3）：向导数据流 + 审批 / 项目挂靠 ================= */
function brandCreateAppr(b, amount) {
  try {
    if (typeof newAppr !== 'function') return null;
    if (typeof seedAppr === 'function') seedAppr();
    var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
    var a = newAppr('重大投资', '战略数据中心', head ? head.name : '战略数据中心', amount,
      '孵化新品牌「' + b.name + '」（' + b.kind + '）',
      '先在自家门店里开档口试 ' + BRAND_PARAMS.pilotDays + ' 天，试点预算 ' + brandMoney(amount) + '，试好了再谈开店。');
    if (a) { a.brandId = b.id; b.apprId = a.id; }
    return a;
  } catch (e) { return null; }
}
function brandCreateProj(b) {
  try {
    if (typeof seedProj === 'function') seedProj();
    if (typeof XPROJ2 === 'undefined' || !Array.isArray(XPROJ2)) return null;
    var day = brandDay();
    var taskDefs = [
      ['试点筹备', '战略数据中心', 5], ['试点运营', '运营管理中心', BRAND_PARAMS.pilotDays],
      ['试点评审', '战略数据中心', 3], ['首店选址', '拓展建设中心', 7],
    ];
    var off = 0;
    var tasks = taskDefs.map(function (t) {
      var owner = '';
      try { if (typeof deptByName === 'function' && typeof leadName === 'function') owner = leadName(deptByName(t[1])); } catch (e) {}
      var tk = { name: t[0], dept: t[1], owner: owner, start: day + off, end: day + off + t[2], pr: 0 };
      off += t[2];
      return tk;
    });
    var pid = null;
    try { if (typeof projSeq === 'number') pid = ++projSeq; } catch (e) {}
    if (pid == null) pid = day * 100 + brandState().seq;
    var p = { id: pid, name: '品牌孵化 · ' + b.name, type: '品牌活动', dept: '战略数据中心', pm: tasks[0].owner || '', members: tasks.map(function (t) { return t.owner; }).filter(Boolean), budget: b.budget.approved || BRAND_PARAMS.stageCaps.pilot, start: day, due: day + off, status: '进行中', tasks: tasks, expenses: [], changes: [], summary: '', brandId: b.id };
    XPROJ2.unshift(p);
    b.projId = p.id;
    return p;
  } catch (e) { return null; }
}
/* propose(opts)：{ kind, name, hostStoreId, headEmpId, budget }
 * 校验顺序：业态在池 → 名字在该业态候选池 → 商标查重 → 品牌数上限。 */
function brandPropose(opts) {
  opts = opts || {};
  var st = brandState();
  var row = brandKindRow(opts.kind);
  if (!row) return { ok: false, reason: '这个业态这一期还没开放，先从茶饮、烘焙、粉面小馆、预制菜零售里挑。' };
  var pool = BRAND_NAME_POOL[opts.kind] || [];
  if (pool.indexOf(opts.name) < 0) return { ok: false, reason: '名字要从候选里挑，「' + (opts.name || '') + '」不在' + opts.kind + '的候选名单里。' };
  var chk = brandRenameCheck(opts.name);
  if (!chk.ok) return { ok: false, reason: chk.reason, hit: chk.hit };
  if (brandActiveCount() >= BRAND_PARAMS.maxBrands) return { ok: false, reason: '集团同时在管的品牌已经满 ' + BRAND_PARAMS.maxBrands + ' 个了，再开新的，战略数据中心的人手盯不过来。' };
  var day = brandDay();
  st.seq++;
  var cap = BRAND_PARAMS.stageCaps.pilot;
  var want = Math.round(+opts.budget || cap);
  var b = brandNormalize({
    id: 'b' + st.seq, name: opts.name, kind: opts.kind, source: 'incubated', stage: 'pilot',
    headEmpId: opts.headEmpId || null, bornDay: day, pilot: null,
    budget: { approved: 0, spent: 0, stageCap: cap }, approvalStatus: '待审批',
    tmStatus: 'pending', tmApplyDay: day, tmDueDays: brandTmDueDays(opts.name),
    pilotHostStoreId: opts.hostStoreId || null,
  }, day);
  b._wantBudget = Math.min(want, cap);
  st.list.push(b);
  brandCreateAppr(b, b._wantBudget);
  brandBump();
  brandFeed('集团立项孵化新品牌「' + b.name + '」（' + b.kind + '），先在自家店里开档口试试水。');
  return { ok: true, brand: b, apprId: b.apprId };
}
/* approveSeed(brandId)：审批通过 → 试点段预算拨付 + 建「品牌孵化」项目 */
function brandApproveSeed(brandId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个品牌。' };
  if (b.approvalStatus === '已批准') return { ok: true, brand: b, already: true };
  b.approvalStatus = '已批准';
  brandAllocateBudget(brandId, b._wantBudget || b.budget.stageCap || BRAND_PARAMS.stageCaps.pilot, 'pilot');
  if (!b.projId) brandCreateProj(b);
  brandBump();
  return { ok: true, brand: b, projId: b.projId };
}

/* ================= 负责人（§3.4） ================= */
function brandSetHead(brandId, empId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '行无疆由集团直管，不设品牌负责人。' };
  var e = brandEmpById(empId);
  if (!e) return { ok: false, reason: '花名册里没找到这个人，先把人定下来再任命。' };
  b.headEmpId = empId;
  if (b.stage === 'watch' && b._watchFrom) { b.stage = b._watchFrom; b._watchFrom = null; }
  brandBump();
  brandFeed('「' + b.name + '」的品牌负责人定了：' + e.name + '。');
  return { ok: true, brand: b, head: e };
}
function brandHeadActive(b) {
  if (!b || !b.headEmpId) return false;
  var e = brandEmpById(b.headEmpId);
  return !!e && e.status !== '离职';
}

/* ================= 试点（§4.1 阶段一） ================= */
function brandStartPilot(brandId, hostStoreId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个品牌。' };
  if (b.approvalStatus !== '已批准') return { ok: false, reason: '立项还没批下来，先走完审批再开档口。' };
  if (!b.headEmpId) return { ok: false, reason: '先任命品牌负责人，才能进试点。' };
  if (!brandHeadActive(b)) return { ok: false, reason: '品牌负责人不在任，先把负责人定下来。' };
  var host = brandStoreById(hostStoreId || b.pilotHostStoreId);
  if (!host) return { ok: false, reason: '试点要挂在一家自家门店里，先选宿主店。' };
  var day = brandDay();
  b.pilot = { hostStoreId: host.id, startDay: day, endDay: day + BRAND_PARAMS.pilotDays - 1, verdict: null, samples: [] };
  b.stage = 'pilot'; b.awaitingVerdict = false; b.canPromote = false;
  /* 宿主店档口记录：挂在门店记录上，集成期门店详情可读 */
  try {
    if (!Array.isArray(host.pilotBrands)) host.pilotBrands = [];
    if (!host.pilotBrands.some(function (x) { return x.brandId === b.id; })) host.pilotBrands.push({ brandId: b.id, brandName: b.name, kind: b.kind, sinceDay: day });
  } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」在' + (host.name || '宿主店') + '开出档口，试 ' + BRAND_PARAMS.pilotDays + ' 天看看。');
  return { ok: true, brand: b, pilot: b.pilot };
}
/* pilotRecord(brandId, {orders, hostOrders, costRate, foodComplaints})：记一天试点账 */
function brandPilotRecord(brandId, sample) {
  var b = brandById(brandId);
  if (!b || !b.pilot) return { ok: false, reason: '试点还没开始。' };
  sample = sample || {};
  b.pilot.samples.push({
    day: brandDay(), orders: Math.max(0, Math.round(+sample.orders || 0)),
    hostOrders: Math.max(0, Math.round(+sample.hostOrders || 0)),
    costRate: +(+sample.costRate || 0).toFixed(1), foodComplaints: Math.max(0, Math.round(+sample.foodComplaints || 0)),
  });
  brandBump();
  return { ok: true, gate: brandPilotGate(b) };
}
/* pilotVerdict(brandId, failAction?)：评审两分支（§4.1）
 * 过 → verdict='通过'、canPromote=true，可申请晋级 first；
 * 不达线 → failAction='shelved' 转闲置；'retry' 换宿主重试（限 1 次，需 retryHostStoreId）。 */
function brandPilotVerdict(brandId, failAction, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || !b.pilot) return { ok: false, reason: '试点还没开始，评不了。' };
  var gate = brandPilotGate(b);
  if (!gate.ready) return { ok: false, reason: '观察期还没满 ' + BRAND_PARAMS.pilotDays + ' 天，先让档口多跑几天。', gate: gate };
  if (gate.pass) {
    b.pilot.verdict = '通过'; b.canPromote = true; b.awaitingVerdict = false;
    brandBump();
    brandFeed('「' + b.name + '」试点评审通过：单量、成本、食安都达线，可以申请开独立首店了。');
    return { ok: true, pass: true, brand: b, gate: gate };
  }
  b.pilot.verdict = '不达线';
  if (failAction === 'retry' && b.pilotRetries < BRAND_PARAMS.pilotRetries) {
    b.pilotRetries++;
    var hostId = opts.retryHostStoreId || opts.hostStoreId || b.pilot.hostStoreId;
    b.pilot = null; b.awaitingVerdict = false;
    brandBump();
    var r = brandStartPilot(brandId, hostId);
    if (r.ok) brandFeed('「' + b.name + '」试点没达线，换个宿主店再试一回。');
    return { ok: true, pass: false, retried: r.ok, brand: b, gate: gate };
  }
  /* 默认收：商标闲置，沉没的只有试点钱（§3.3） */
  b.stage = 'shelved'; b.tmStatus = 'shelved'; b.awaitingVerdict = false; b.canPromote = false;
  brandBump();
  brandFeed('「' + b.name + '」试点评审没过，牌子先收起来，商标留着以后再说。');
  return { ok: true, pass: false, shelved: true, brand: b, gate: gate };
}
function brandPromoteStage(brandId, toStage) {
  var b = brandById(brandId);
  if (!b) return { ok: false, reason: '没找到这个品牌。' };
  if (toStage === 'first') {
    if (!b.canPromote) return { ok: false, reason: '试点还没评审通过，不能跳过单店验证直接开店。' };
    b.stage = 'first'; b.canPromote = false;
    brandBump();
    return { ok: true, brand: b };
  }
  return { ok: false, reason: '这一期只走到试点评审，往后的阶段二期再开。' };
}

/* ================= 预算分段拨付（§4.3） ================= */
function brandAllocateBudget(brandId, amount, stage) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个品牌。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的拨付已经冻结，先过评审再说。' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '拨付金额不对。' };
  var stg = stage || b.stage;
  var cap = BRAND_PARAMS.stageCaps[stg];
  var newCap = (typeof cap === 'number') ? cap : Math.max(b.budget.stageCap || 0, b.budget.approved + amount);
  if (b.budget.approved + amount > newCap) return { ok: false, reason: '这一段的预算封顶是 ' + brandMoney(newCap) + '，再批就超段了。' };
  b.budget.approved += amount;
  b.budget.stageCap = newCap;
  brandBump();
  return { ok: true, brand: b, approved: b.budget.approved, stageCap: b.budget.stageCap };
}
/* spendBudget：花费走 GAME.mut.money.spend；超段 110% 自动冻结 + 评审标记 */
function brandSpendBudget(brandId, amount, why) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个品牌。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的拨付已经冻结，先过评审再说。' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '金额不对。' };
  var paid = false;
  try { paid = GAME.mut.money.spend(amount, why || ('品牌孵化 · ' + b.name)); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' };
  b.budget.spent += amount;
  var frozenNow = false;
  if (b.budget.stageCap > 0 && b.budget.spent > b.budget.stageCap * BRAND_PARAMS.freezeRatio) {
    b.frozen = true; b.reviewMark = '花费已超这一段上限的一成，拨付冻结，等评审';
    frozenNow = true;
    brandFeed('「' + b.name + '」的花费超了这一段的上限，拨付先冻结，等评审结论。');
  }
  brandBump();
  return { ok: true, brand: b, spent: b.budget.spent, frozen: frozenNow };
}

/* ================= 并购接纳（组长定案① / §10.1，一期只接纳） ================= */
function brandPLPositive(v) {
  if (typeof v === 'number') return v > 0;
  if (typeof v === 'boolean') return v;
  if (typeof v === 'string') return /盈|赢|正|profit/i.test(v) && !/亏|负|loss/i.test(v);
  if (v && typeof v === 'object') { var n = (v.net != null ? v.net : v.profit); return typeof n === 'number' ? n > 0 : false; }
  return false;
}
/* acceptHandover(h)：h = {brandId, name, kind, positioning, priceIdx, quality,
 * segAffinity, storeIds, storeCount, recentPL, keyPeople, menuKeep, reviewNote, earnoutRef} */
function brandAcceptHandover(h) {
  if (!h || !h.name || !h.kind) return { ok: false, reason: '交接材料不全：品牌名和原业态缺一不可。' };
  var st = brandState();
  if (brandActiveCount() >= BRAND_PARAMS.maxBrands) return { ok: false, reason: '集团同时在管的品牌已经满 ' + BRAND_PARAMS.maxBrands + ' 个了，这个牌子先接不进来。' };
  var day = brandDay();
  var id = (typeof h.brandId === 'string' && h.brandId && !brandById(h.brandId)) ? h.brandId : null;
  if (!id) { st.seq++; id = 'b' + st.seq; }
  var storeCount = (typeof h.storeCount === 'number') ? h.storeCount : (Array.isArray(h.storeIds) ? h.storeIds.length : 0);
  var stage = (storeCount >= 5 && brandPLPositive(h.recentPL)) ? 'scale' : 'replicate';
  var b = brandNormalize({
    id: id, name: h.name, kind: h.kind, source: 'acquired', stage: stage,
    headEmpId: (Array.isArray(h.keyPeople) && h.keyPeople.length) ? h.keyPeople[0] : null,
    bornDay: day, pilot: null, approvalStatus: '已批准', tmStatus: 'registered', tmApplyDay: day, tmDueDays: 0,
    storeIds: Array.isArray(h.storeIds) ? h.storeIds.slice() : [],
    handover: {
      positioning: (h.positioning !== undefined ? h.positioning : null),
      priceIdx: (h.priceIdx !== undefined ? h.priceIdx : null),
      quality: (h.quality !== undefined ? h.quality : null),
      segAffinity: (h.segAffinity !== undefined ? h.segAffinity : null),
      storeIds: Array.isArray(h.storeIds) ? h.storeIds.slice() : [],
      storeCount: storeCount,
      recentPL: (h.recentPL !== undefined ? h.recentPL : null),
      keyPeople: Array.isArray(h.keyPeople) ? h.keyPeople.slice() : [],
      menuKeep: (h.menuKeep !== undefined ? h.menuKeep : null),
      reviewNote: (h.reviewNote !== undefined ? h.reviewNote : null),
      earnoutRef: (h.earnoutRef !== undefined ? h.earnoutRef : null),
      srcBrandId: (h.brandId !== undefined ? h.brandId : null),
    },
  }, day);
  st.list.push(b);
  brandBump();
  brandFeed('收购来的「' + b.name + '」正式进集团品牌矩阵，名下 ' + storeCount + ' 家店，照集团的规矩一起管。');
  return { ok: true, brand: b };
}

/* ================= 日推进（§10.2）：订阅 GAME 'time'，_day 幂等 ================= */
function brandDayTick(day) {
  var st = brandState();
  if (typeof day !== 'number') day = brandDay();
  if (st._day === day) return st;
  st._day = day;
  st.list.forEach(function (b) {
    if (b.id === 'main') return;
    /* 商标周期：pending 满 tmDueDays（30–60 天）转 registered */
    if (b.tmStatus === 'pending' && b.tmDueDays > 0 && day - (b.tmApplyDay || day) >= b.tmDueDays) {
      b.tmStatus = 'registered';
      brandFeed('「' + b.name + '」的商标批下来了，正式注册成功。');
    }
    /* 试点观察时钟：观察期满未评审 → 待评审标记（矩阵行亮灯） */
    if (b.stage === 'pilot' && b.pilot && !b.pilot.verdict && day > b.pilot.endDay) b.awaitingVerdict = true;
    /* 负责人不在任（离职被移出花名册 / 状态离职）→ 阶段转 watch 等新负责人（§3.4） */
    if (b.headEmpId && b.stage !== 'watch' && b.stage !== 'shelved' && b.stage !== 'closed' && !brandHeadActive(b)) {
      b._watchFrom = b.stage; b.stage = 'watch';
      brandFeed('「' + b.name + '」的负责人离任了，品牌先停在评审观察，等新负责人到任。');
    }
  });
  brandBump();
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function brandsInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel && !GAME.sel.brandList) {
      GAME.sel.brandList = function () { return brandState().list; };
      GAME.sel.brandById = brandById;
      GAME.sel.brandStores = brandStores;
      GAME.sel.brandStoreCount = brandStoreCount;
      GAME.sel.brandStoreBrandId = brandStoreBrandId;
      GAME.sel.brandDishBrandId = brandDishBrandId;
      GAME.sel.brandStageGate = brandStageGate;
      GAME.sel.brandActiveCount = brandActiveCount;
      GAME.sel.brandKindPool = function () { return BRAND_KIND_POOL; };
      GAME.sel.brandNamePool = function (kind) { return (BRAND_NAME_POOL[kind] || []).slice(); };
    }
    if (GAME.mut && !GAME.mut.brands) {
      GAME.mut.brands = {
        propose: brandPropose,
        approveSeed: brandApproveSeed,
        renameCheck: brandRenameCheck,
        setHead: brandSetHead,
        startPilot: brandStartPilot,
        pilotRecord: brandPilotRecord,
        pilotVerdict: brandPilotVerdict,
        promoteStage: brandPromoteStage,
        allocateBudget: brandAllocateBudget,
        spendBudget: brandSpendBudget,
        acceptHandover: brandAcceptHandover,
      };
    }
    return true;
  } catch (e) { return false; }
}
brandsInstall();
try {
  if (typeof GAME !== 'undefined' && GAME && typeof GAME.on === 'function') {
    GAME.on('time', function () { try { brandDayTick(brandDay()); } catch (e) {} });
  }
} catch (e) {}

/* ================= 界面：战略数据中心「品牌矩阵」+ 立项向导（§11） =================
 * 文案只写品牌叫什么、开了几家店、试点过没过、商标批没批；空态写世界内的话。 */
var brandsWizard = { kind: '茶饮', name: '', hostStoreId: null, headEmpId: null, msg: '' };
function brandsStageLabel(b) { return BRAND_STAGE_NAMES[b.stage] || b.stage; }
function brandsMatrixHTML() {
  var st = brandState();
  var rows = st.list.map(function (b) {
    var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
    var gate = (b.stage === 'pilot' && b.pilot) ? brandPilotGate(b) : null;
    var status = brandsStageLabel(b) + (b.awaitingVerdict ? ' · 等评审' : '') + (b.frozen ? ' · 拨付冻结' : '');
    return '<tr' + (b.awaitingVerdict || b.frozen ? ' style="color:#FF9D9D"' : '') + '><td>' + b.name + '</td><td>' + (b.kind || '当家正餐') + '</td><td>' + status + '</td>' +
      '<td class="r">' + brandStoreCount(b.id) + ' 家</td>' +
      '<td>' + (b.id === 'main' ? '集团直管' : (head ? head.name : '还没定')) + '</td>' +
      '<td>' + (b.id === 'main' ? '—' : (b.tmStatus === 'registered' ? '商标已注册' : b.tmStatus === 'shelved' ? '商标闲置' : '商标申请中')) + '</td>' +
      '<td class="r">' + (b.id === 'main' ? '—' : brandMoney(b.budget.spent) + ' / ' + brandMoney(b.budget.approved)) + '</td>' +
      '<td style="font-size:12px">' + (gate ? gate.lines.join('<br>') : (b.reviewMark || '')) + '</td></tr>';
  }).join('');
  var onlyMain = st.list.length <= 1;
  return '<h4>品牌矩阵</h4>' +
    (onlyMain ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:8px">集团目前只有行无疆一个品牌，去孵化第一个副品牌。</div>' : '') +
    '<table class="pl"><tr><th>品牌</th><th>业态</th><th>走到哪一步</th><th class="r">门店</th><th>负责人</th><th>商标</th><th class="r">孵化花费 / 已批</th><th>近况</th></tr>' + rows + '</table>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">集团同时在管的品牌最多 ' + BRAND_PARAMS.maxBrands + ' 个（含行无疆），战略数据中心的人手就这么多。</div>';
}
function brandsWizardHTML() {
  var kinds = BRAND_KIND_POOL.map(function (r) { return '<option' + (brandsWizard.kind === r.kind ? ' selected' : '') + '>' + r.kind + '</option>'; }).join('');
  var names = (BRAND_NAME_POOL[brandsWizard.kind] || []).map(function (n) { return '<option' + (brandsWizard.name === n ? ' selected' : '') + '>' + n + '</option>'; }).join('');
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  var hosts = stores.map(function (s) { return '<option value="' + s.id + '"' + (String(brandsWizard.hostStoreId) === String(s.id) ? ' selected' : '') + '>' + (s.name || ('门店 ' + s.id)) + '</option>'; }).join('');
  var emps = [];
  try { emps = (GAME.state.employees && GAME.state.employees.list) || []; } catch (e) {}
  var heads = emps.slice(0, 80).map(function (e) { return '<option value="' + e.id + '"' + (String(brandsWizard.headEmpId) === String(e.id) ? ' selected' : '') + '>' + e.name + ' · ' + (e.pos || '') + '</option>'; }).join('');
  var row = brandKindRow(brandsWizard.kind);
  return '<h4 style="margin-top:14px">孵化新品牌</h4>' +
    '<div class="formGrid"><div><label>先选业态</label><select id="bwKind">' + kinds + '</select></div>' +
    '<div><label>挑个名字（选完当场查商标）</label><select id="bwName">' + names + '</select></div>' +
    '<div><label>试点挂在哪家店</label><select id="bwHost">' + hosts + '</select></div>' +
    '<div><label>品牌负责人</label><select id="bwHead">' + heads + '</select></div></div>' +
    (row ? '<div style="font-size:12px;color:var(--mut);font-weight:700">' + row.kind + '：客单大约 ' + row.ticket[0] + '–' + row.ticket[1] + ' 元，食材成本率 ' + row.cost[0] + '%–' + row.cost[1] + '%。好处：' + row.synergy + '；要小心：' + row.conflict + '。试点预算封顶 ' + brandMoney(BRAND_PARAMS.stageCaps.pilot) + '，先在店里开档口试 ' + BRAND_PARAMS.pilotDays + ' 天。</div>' : '') +
    '<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><button class="actBtn" id="bwCheck">查这个名字能不能用</button><button class="actBtn" id="bwGo">提交立项</button><span id="bwMsg" style="font-size:12.5px;font-weight:800">' + (brandsWizard.msg || '') + '</span></div>';
}
function brandsCenterHome(el, B, d) {
  if (!el) return;
  el.innerHTML = brandsMatrixHTML() + '<div class="miniCard glass" style="margin-top:10px">' + brandsWizardHTML() + '</div>';
  try {
    var kindSel = el.querySelector('#bwKind'), nameSel = el.querySelector('#bwName'), hostSel = el.querySelector('#bwHost'), headSel = el.querySelector('#bwHead');
    if (kindSel) kindSel.addEventListener('change', function () { brandsWizard.kind = kindSel.value; brandsWizard.name = ''; brandsCenterHome(el, B, d); });
    var checkBtn = el.querySelector('#bwCheck');
    if (checkBtn) checkBtn.addEventListener('click', function () {
      var r = brandRenameCheck(nameSel ? nameSel.value : brandsWizard.name);
      brandsWizard.msg = r.reason;
      var m = el.querySelector('#bwMsg'); if (m) m.textContent = r.reason;
    });
    var goBtn = el.querySelector('#bwGo');
    if (goBtn) goBtn.addEventListener('click', function () {
      var r = brandPropose({ kind: kindSel ? kindSel.value : brandsWizard.kind, name: nameSel ? nameSel.value : brandsWizard.name, hostStoreId: hostSel ? (isNaN(+hostSel.value) ? hostSel.value : +hostSel.value) : null, headEmpId: headSel ? +headSel.value : null, budget: BRAND_PARAMS.stageCaps.pilot });
      brandsWizard.msg = r.ok ? ('「' + r.brand.name + '」的立项已经提交，等审批通过后任命负责人、开档口试点。') : r.reason;
      brandsCenterHome(el, B, d);
    });
  } catch (e) {}
}

BRANDS_READY = true;
