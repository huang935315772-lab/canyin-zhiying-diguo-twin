/* ================= 多品牌 · 做新牌子、档口试点、首店筹备（sandbox/brands/brands.js） =================
 * v2.20 完整闭环：
 *   · GAME.state.brands 域懒种子：只建主品牌 main 一条（stage='mature'、
 *     source='main'），不回溯历史账；新牌子汇总量一律现算，不另存一份。
 *   · 门店 / dishes 的 brandId 缺省兼容读口：sel 侧缺省 'main'，不迁移存档。
 *   · 业态候选池四行（茶饮 / 烘焙 / 粉面小馆 / 预制菜零售）+ 每业态候选名
 *     6–8 名 + 商标查重 mut.brands.renameCheck。
 *   · 立项向导 + 审批 / 项目挂靠：审批执行已扣的钱经 approveSeed
 *     {fromApproval:true} 入品牌账，不双扣；驳回经 approvalRejected 落状态。
 *   · 品牌账真账：budget.funded（已从集团现金划入）+ ledger 流水；
 *     allocate 真扣现金入账，spend 先花品牌账、差额才补扣现金。
 *   · 档口试点真实日账：brandDayTick 按已结束日期逐日补记、按 sample.day
 *     幂等；单量读档口所在店当日 paid/paidBySeg，成本率与食安投诉都读
 *     真实状态确定性算出，每日食材钱从品牌账 spent 扣。
 *   · 裁决三分支：通过等玩家晋级；不达线再观察 7 天（最多 2 次）/
 *     换一家店再试（限 1 次）/ 牌子先收着。晋级首店筹备金 ¥180,000、
 *     筹备 14 天真扣现金入品牌账，到期转待选址开业（不假装已开店）。
 *   · v2.22 选址开业做实：待选址时给 3 个可选点位（档口所在城市的
 *     扩张商圈、业态面积基准、月租 = 面积 × ¥120 与日结算同口径），
 *     开业把 ¥180,000 筹备金真花掉记品牌账流水（装修 ¥86,000 +
 *     设备首批 ¥30,000 + 押金 2 个月租 + 余下首批物料/培训/开业
 *     活动），新店经 GAME.mut.stores.add 真实并入经营系统。
 *   · v2.23 复制开店做实：首店开满 30 天且各店健康/评分达线后可
 *     再开一家（2 个同城新商圈 + 1 个异城点位，筹备金复用首店
 *     ¥180,000 四笔构成，品牌账先出、差额现金补），之后每家间隔
 *     21 天、单牌最多 10 家，开到 5 家进 scale；等负责人（watch）
 *     时拦截新开店（首店是已批已筹备的执行，不拦；复制是新投入
 *     决策，要负责人到任再定）。
 *   · v2.24 收购品牌复制开店：接纳的牌子（无 firstStore）接同一
 *     复制链路——接手满 30 天（与首店观察同口径）后可再开，之后
 *     间隔 21 天，健康/评分平均线、3 点位、¥180,000 四笔构成与
 *     自有新牌子一致；接手门店按 storeIds 归属并补 brandId，
 *     keyPeople 是接手店长姓名不是花名册 id，不冒充负责人，
 *     集团负责人没定之前拦截新投入（与 watch 同口径）。
 *   · v2.24 复制店关差店回炉：各店达标（健康≥70、评分≥4.0、
 *     不亏损）率现算可见；连续不达标 14 天（或健康<55/评分<3.6
 *     的重症店）可关店回炉（违约金 2 个月租 + 员工安置
 *     ¥4,800/人 − 设备回收，员工一半转同牌子其他店、其余协商
 *     解除，门店真实退出）或整改再战（¥40,000/第二次 ¥60,000、
 *     14 天，健康 +12~18（负责人得力多回一点）、评分 +0.2~0.4，最多 2 次）。
 *   · 负责人任命校验在职与一人一牌，headHistory 记去向；候选人
 *     brandHeadCandidates 从真实花名册选运营/战略/品牌相关在职者。
 *   · 并购接纳 mut.brands.acceptHandover(h)（组长定案①）。
 * 红线：钱只走 GAME.mut.money.*；不新增总部部门；界面文案只写游戏世界的事。
 * 就绪旗 BRANDS_READY：函数声明会提升、var 初始化不会，守卫只认它。
 * 参数区位置：本文件头注释之后即 BRAND_PARAMS 参数区，可调数值集中于此。
 */
var BRANDS_READY = false;

/* ================= 参数区（§13，可调数值集中于此，函数内不散写） ================= */
var BRAND_PARAMS = {
  maxBrands: 5,               // 存续品牌数硬上限（含主品牌）
  pilotDays: 21,              // 档口试点先看多少天
  pilotOrderRatio: 0.08,      // 达标线：档口日均单量 ≥ 档口所在店当日单量 8%
  pilotRetries: 1,            // 不达线可换一家店再试的次数
  pilotWatchDays: 7,          // 不达线再观察多少天
  pilotWatchMax: 2,           // 再观察最多几回，之后只能换店再试或收牌子
  pilotRatioMin: 0.03,        // 档口单量占店里单量的下限（钳制）
  pilotRatioMax: 0.16,        // 档口单量占店里单量的上限（钳制）
  stageCaps: { pilot: 60000 }, // 档口试点批钱上限 ¥60,000
  freezeRatio: 1.10,          // 花的钱超批的上限一成，钱先停住等评审
  firstStoreBudget: 180000,   // 独立首店筹备金（定案 ¥180,000）
  firstStoreDays: 14,         // 首店筹备期（定案 14 天）
  firstStoreFitOut: 86000,    // 首店装修（expand 单店投资口径：装修 ¥86,000）
  firstStoreEquipment: 30000, // 首店设备首批（expand 单店投资口径：设备 ¥30,000）
  firstStoreDepositMonths: 2, // 首店押金 = 月租 × 2 个月（finance 租赁押金口径）
  rentPerSqm: 120,            // 月租 = 面积 × ¥120/㎡（sim 日租金 / finance 同口径）
  firstStoreSiteCount: 3,     // 待选址时给玩家看的可选点位数
  /* 首店面积基准：茶饮/烘焙/粉面小馆取 expand 业态面积基准（粉面 120），
   * 预制菜零售是小店面零售，取 80㎡（烘焙/粉面面积区间下限同值） */
  firstStoreAreaBase: { '茶饮': 60, '烘焙': 120, '粉面小馆': 120, '预制菜零售': 80 },
  /* 复制开店（v2.23）：首店开满 30 天、各店平均健康 ≥70 且评分 ≥4.0
   * 才准再开一家（设计稿首店观察 90 天的游戏内折算：试点 21 天 +
   * 筹备 14 天已先行验证，30 天够看首店站没站稳，又不让玩家干等）；
   * 之后每家间隔 21 天（与试点同节奏，防连开刷店）；一个牌子最多
   * 10 家（负责人盯得过来的上限）；开到 5 家进 scale（与收购接纳
   * ≥5 店定 scale 同口径）。筹备金与四笔构成复用首店口径。 */
  copyFirstWaitDays: 30,      // 首店开业后等多少天才能开第二家
  copyIntervalDays: 21,       // 之后每再开一家至少间隔多少天
  copyMinHealth: 70,          // 已开各店平均健康下限
  copyMinRating: 4.0,         // 已开各店平均评分下限
  copyMaxStores: 10,          // 一个新牌子最多开多少家
  copyScaleStores: 5,         // 开到几家算店面不少（scale）
  copySiteCount: 3,           // 再开一家时给玩家看的可选点位数
  copyBudget: 180000,         // 再开一家的筹备金（复用首店口径）
  acqCopyWaitDays: 30,        // 收购接手后等多少天才能再开一家（与首店观察同口径：先看接手的店在集团手里站不站得稳）
  /* 关差店回炉（v2.24）：达标线复用复制门槛健康 70 / 评分 4.0，另加不亏损；
   * 连续不达标 14 天算长期（两周够看清不是一时波动），健康<55 或评分<3.6
   * 是重症不用等。关店违约金 2 个月租（收购关店口径 2–3 个月，主动关店
   * 提前谈取下限，押金不退）；员工安置 ¥4,800/人（收购遣散月工资基数，
   * 复制店工龄无记录取 1 个月）；设备回收以设备首批 ¥30,000 的四成
   * ¥12,000 为基数按店龄折（每年少四分之一、下限三成）。 */
  closeBadDays: 14,           // 连续不达标多少天算长期差店
  closeSevereHealth: 55,      // 健康低于此数不用等满天数
  closeSevereRating: 3.6,     // 评分低于此数不用等满天数
  closePenaltyMonths: 2,      // 关店租约违约金 = 月租 × 2 个月
  closeSeverWage: 4800,       // 员工安置金基数（元/人）
  closeRecoveryBase: 12000,   // 设备回收基数（设备首批 ¥30,000 × 四成）
  /* 整改再战：¥40,000 约为装修 ¥86,000 的一半（局部翻新+换店长培训+拉客），
   * 第二次 ¥60,000（问题更深、花的更多），最多 2 次，之后只能关或留着；
   * 整改 14 天与首店筹备同节奏，改善幅度写进确认框让老板自己掂量。 */
  rectifyCost: 40000,         // 第一次整改花多少
  rectifyCost2: 60000,        // 第二次整改花多少
  rectifyDays: 14,            // 整改多少天见分晓
  rectifyMax: 2,              // 一家店最多整改几回
  tmMinDays: 30,              // 商标申请到批下来的天数下限（30–60 天）
  tmMaxDays: 60,              // 商标申请到批下来的天数上限
  menuSlots: { pilot: 4, store: 8, main: 12 }, // 菜单位预留
  mainBrandId: 'main',
  mainBrandName: '行无疆',
};
/* 能做的新牌子四种：哪类客人更买账、客单多少、食材成本率大概多少 */
var BRAND_KIND_POOL = [
  { kind: '茶饮', segMod: { '学生': 10, '上班族': 5 }, ticket: [15, 25], cost: [30, 35],
    synergy: '下午茶时段跟正餐错开，店里的人流能顺带带过来', conflict: '下午会跟正餐抢同一批学生，出杯和出餐还抢人手' },
  { kind: '烘焙', segMod: { '家庭': 10 }, ticket: [25, 45], cost: [32, 38],
    synergy: '早上能补上行无疆没开张的时段，中央厨房的半成品正好用得上', conflict: '放不久，卖不掉就得扔，报损容易高' },
  { kind: '粉面小馆', segMod: { '上班族': 8, '学生': 5 }, ticket: [18, 30], cost: [30, 36],
    synergy: '出餐快，开起来轻便，跟自家粉面的手艺相通', conflict: '同一个商圈里有自家粉面店的话，会直接抢客' },
  { kind: '预制菜零售', segMod: { '家庭': 12, '上班族': 3 }, ticket: [40, 80], cost: [45, 55],
    synergy: '中央厨房做好的菜直接在档口卖，不用另外开店', conflict: '靠渠道不靠堂食，名气传得慢；冷链一断就是食安风险' },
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
var BRAND_STAGE_NAMES = { pilot: '档口试点', first: '独立首店', replicate: '刚接手', scale: '店面不少', mature: '当家品牌', watch: '等负责人', closed: '已停牌', shelved: '牌子先收着' };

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
  for (var i = 0; i < list.length; i++) if (list[i] && String(list[i].id) === String(id)) return list[i]; /* 下拉框给的是字符串 id */
  return null;
}
function brandStoreById(id) {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.sel.storeById) return GAME.sel.storeById(id); } catch (e) {}
  try {
    var list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    for (var i = 0; i < list.length; i++) if (String(list[i].id) === String(id)) return list[i];
  } catch (e) {}
  return null;
}
function brandCash() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && GAME.sel.cash) return GAME.sel.cash(); } catch (e) {}
  try { return GAME.state.money.cash; } catch (e) { return 0; }
}
function brandEmpList() {
  var list = null;
  try { list = (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.employees) ? GAME.state.employees.list : null; } catch (e) {}
  if (!list || !list.length) { try { list = (typeof EMP !== 'undefined') ? EMP : null; } catch (e) { list = null; } }
  return Array.isArray(list) ? list : [];
}
function brandDeptName(emp) {
  if (!emp) return '';
  try {
    if (typeof DEPTS !== 'undefined' && DEPTS) {
      for (var i = 0; i < DEPTS.length; i++) if (DEPTS[i].id === emp.dept) return DEPTS[i].name;
    }
  } catch (e) {}
  return emp.deptName || emp.dept || '';
}
/* 品牌账一览：批了多少、到账多少、花了多少、还能花多少 */
function brandBudgetView(b) {
  if (!b) return null;
  var bg = b.budget || {};
  var funded = (typeof bg.funded === 'number') ? bg.funded : 0;
  var spent = (typeof bg.spent === 'number') ? bg.spent : 0;
  return {
    approved: bg.approved || 0, funded: funded, spent: spent,
    available: Math.max(0, funded - spent), stageCap: bg.stageCap || 0,
    ledger: Array.isArray(bg.ledger) ? bg.ledger : [],
  };
}
function brandLedgerPush(b, entry) {
  if (!b.budget) b.budget = { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] };
  if (!Array.isArray(b.budget.ledger)) b.budget.ledger = [];
  entry.day = (typeof entry.day === 'number') ? entry.day : brandDay();
  entry.availableAfter = Math.max(0, (b.budget.funded || 0) - (b.budget.spent || 0));
  b.budget.ledger.push(entry);
  if (b.budget.ledger.length > 1000) b.budget.ledger.splice(0, b.budget.ledger.length - 1000);
  return entry;
}
/* 花的钱超批的上限一成：钱先停住，等评审。返回这次是不是刚停住 */
function brandFreezeCheck(b) {
  if (b && !b.frozen && b.budget && b.budget.stageCap > 0 && b.budget.spent > b.budget.stageCap * BRAND_PARAMS.freezeRatio) {
    b.frozen = true;
    b.reviewMark = '花的钱比批的上限多出一成，钱先停住，等大家坐下来评审';
    brandFeed('「' + b.name + '」花的钱超了批的上限，钱先停住，等评审结论。');
    return true;
  }
  return false;
}
/* 确定性小波动：同一个牌子同一天永远同一个数，不掷骰子 */
function brandHash01(str) {
  var h = 2166136261;
  var s = String(str || '');
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return ((h >>> 0) % 10000) / 10000;
}
function brandClamp(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }

/* ================= 状态：GAME.state.brands 懒种子（§2.1 / §12） ================= */
function brandMainSeed(day) {
  return {
    id: 'main', name: brandMainName(), kind: null,
    source: 'main', stage: 'mature', headEmpId: null, bornDay: day,
    pilot: null, pilotRetries: 0, canPromote: false, awaitingVerdict: false,
    budget: { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] }, frozen: false, reviewMark: '',
    headHistory: [], headSinceDay: null, firstStore: null, copyStores: [],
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
  if (typeof b.bornDay !== 'number') b.bornDay = (b.source === 'acquired') ? day - BRAND_PARAMS.acqCopyWaitDays : day; /* 旧档收购牌子没记接手日：按已接手满观察期算，不为缺字段干等 */
  if (b.pilot === undefined) b.pilot = null;
  if (typeof b.pilotRetries !== 'number') b.pilotRetries = 0;
  if (typeof b.canPromote !== 'boolean') b.canPromote = false;
  if (typeof b.awaitingVerdict !== 'boolean') b.awaitingVerdict = false;
  if (!b.budget) b.budget = { approved: 0, funded: 0, spent: 0, stageCap: 0, ledger: [] };
  if (typeof b.budget.approved !== 'number') b.budget.approved = 0;
  if (typeof b.budget.spent !== 'number') b.budget.spent = 0;
  if (typeof b.budget.stageCap !== 'number') b.budget.stageCap = 0;
  if (!Array.isArray(b.budget.ledger)) b.budget.ledger = [];
  if (typeof b.budget.funded !== 'number') {
    /* 旧档没有品牌账：早先批的钱算已经到账，花掉的算已经花掉，
     * 还能花的就是批了没花完的那部分，不重复扣集团现金。 */
    b.budget.funded = Math.max(b.budget.approved, b.budget.spent);
    if (b.budget.funded > 0 && !b.budget.ledger.length) {
      b.budget.ledger.push({ day: day, type: '旧账结转', amount: b.budget.funded, why: '早先批的钱结转到这个牌子的账上', availableAfter: Math.max(0, b.budget.funded - b.budget.spent) });
    }
  }
  if (!Array.isArray(b.headHistory)) b.headHistory = [];
  if (b.headSinceDay === undefined) b.headSinceDay = null;
  if (b.firstStore === undefined) b.firstStore = null;
  if (b.firstStore && typeof b.firstStore === 'object') {
    /* 旧档停在待选址开业：缺的字段补齐，选址入口照常能用，不丢档 */
    if (!b.firstStore.status) b.firstStore.status = '待选址开业';
    if (typeof b.firstStore.budget !== 'number') b.firstStore.budget = BRAND_PARAMS.firstStoreBudget;
    if (b.firstStore.hostStoreId === undefined) b.firstStore.hostStoreId = (b.pilot ? b.pilot.hostStoreId : (b.pilotHostStoreId || null));
    if (typeof b.firstStore.startDay !== 'number') b.firstStore.startDay = day;
    if (typeof b.firstStore.readyDay !== 'number') b.firstStore.readyDay = b.firstStore.startDay;
    /* 旧档首店已开业但没记开业日：按已经开满复制等待期算，
     * 加载后能接着走复制，不让玩家为缺字段再干等 30 天 */
    if (b.firstStore.status === '已开业' && typeof b.firstStore.openDay !== 'number') {
      b.firstStore.openDay = day - BRAND_PARAMS.copyFirstWaitDays;
    }
  }
  if (!Array.isArray(b.copyStores)) b.copyStores = [];
  if (!b.storeWatch || typeof b.storeWatch !== 'object' || Array.isArray(b.storeWatch)) b.storeWatch = {};
  if (!Array.isArray(b.closedStores)) b.closedStores = [];
  if (b.pilot && typeof b.pilot === 'object') {
    if (!Array.isArray(b.pilot.samples)) b.pilot.samples = [];
    if (typeof b.pilot.watchCount !== 'number') b.pilot.watchCount = 0;
    if (b.pilot.watchUntil === undefined) b.pilot.watchUntil = null;
    if (b.pilot.verdict === undefined) b.pilot.verdict = null;
  }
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
/* 同名牌子去重（v2.25）：同一块招牌只留一个牌子。收购同名标的再
 * 留牌时合并进已有牌子（门店并集、账目相加），不再出两个同名牌子；
 * 旧档里已经存在的同名牌子在加载时按同一口径合并，门店归属改指
 * 留下的那个。主品牌行无疆不参与合并。 */
function brandNormName(n) { return String(n || '').trim().replace(/\s+/g, '').replace(/（\d+\s*家店）$/, ''); }
function brandMergeInto(keep, dup) {
  (dup.storeIds || []).forEach(function (sid) {
    if (!keep.storeIds.some(function (x) { return String(x) === String(sid); })) keep.storeIds.push(sid);
  });
  try {
    ((GAME.state.stores && GAME.state.stores.list) || []).forEach(function (x) {
      if (x && x.brandId === dup.id) x.brandId = keep.id;
    });
  } catch (e) {}
  if (dup.budget) {
    keep.budget.approved = (keep.budget.approved || 0) + (dup.budget.approved || 0);
    keep.budget.funded = (keep.budget.funded || 0) + (dup.budget.funded || 0);
    keep.budget.spent = (keep.budget.spent || 0) + (dup.budget.spent || 0);
    keep.budget.ledger = (keep.budget.ledger || []).concat(dup.budget.ledger || []);
  }
  keep.copyStores = (keep.copyStores || []).concat(dup.copyStores || []);
  keep.closedStores = (keep.closedStores || []).concat(dup.closedStores || []);
  keep.headHistory = (keep.headHistory || []).concat(dup.headHistory || []);
  if (!keep.headEmpId && dup.headEmpId) { keep.headEmpId = dup.headEmpId; keep.headSinceDay = dup.headSinceDay; }
  if (typeof dup.bornDay === 'number' && (typeof keep.bornDay !== 'number' || dup.bornDay < keep.bornDay)) keep.bornDay = dup.bornDay;
  var dead = function (b) { return b.stage === 'closed' || b.stage === 'shelved'; };
  if (dead(keep) && !dead(dup)) { keep.stage = dup.stage; }
  if (dup.handover) {
    if (!keep.handover) keep.handover = dup.handover;
    else {
      keep.handover.storeCount = (keep.handover.storeCount || 0) + (dup.handover.storeCount || 0);
      (dup.handover.keyPeople || []).forEach(function (k) {
        keep.handover.keyPeople = keep.handover.keyPeople || [];
        if (keep.handover.keyPeople.indexOf(k) < 0) keep.handover.keyPeople.push(k);
      });
      if (dup.handover.reviewNote) keep.handover.reviewNote = keep.handover.reviewNote ? keep.handover.reviewNote + '；' + dup.handover.reviewNote : dup.handover.reviewNote;
      keep.handover.storeIds = keep.storeIds.slice();
    }
  }
  return keep;
}
function brandDedupList(st) {
  var seen = {}, out = [], merged = 0;
  st.list.forEach(function (b) {
    if (!b || b.id === 'main') { if (b) out.push(b); return; }
    var key = brandNormName(b.name);
    if (key && seen[key]) { brandMergeInto(seen[key], b); merged++; }
    else { if (key) seen[key] = b; out.push(b); }
  });
  if (merged) st.list = out;
  return merged;
}
function brandState() {
  var st = null;
  try { st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.brands : null; } catch (e) { st = null; }
  var day = brandDay();
  if (!st) {
    /* 懒种子：只建主品牌一条，不回溯历史账、不凭空造新牌子 */
    st = { list: [brandMainSeed(day)], seq: 1, _day: -1 };
    try { GAME.state.brands = st; } catch (e) {}
  }
  if (!Array.isArray(st.list)) st.list = [];
  if (typeof st.seq !== 'number') st.seq = st.list.length;
  if (typeof st._day !== 'number') st._day = -1;
  var hasMain = false;
  st.list.forEach(function (b) { brandNormalize(b, day); if (b.id === 'main') hasMain = true; });
  if (!hasMain) st.list.unshift(brandMainSeed(day));
  brandDedupList(st); /* 旧档同名牌子加载即合并（v2.25），之后不再新增同名 */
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
  var b = null;
  try { b = brandById(brandId); } catch (e) {}
  var ids = (b && Array.isArray(b.storeIds)) ? b.storeIds : [];
  return list.filter(function (s) {
    if (brandStoreBrandId(s) === brandId) return true;
    /* 收购接手的店翻牌时没打 brandId，按接纳清单 storeIds 归属（v2.24） */
    return ids.some(function (id) { return String(id) === String(s.id); });
  });
}
function brandStoreCount(brandId) {
  var b = brandById(brandId);
  var live = brandStores(brandId).length;
  if (live > 0) return live;
  /* 门店还没加载进来时按接纳清单计（§10.1）；关掉的店已从清单移除，不虚报 */
  if (b && Array.isArray(b.storeIds) && b.storeIds.length) return b.storeIds.length;
  return 0;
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
  gate.lines.push('单量：档口单量占店里单量的 ' + (gate.orderRatio * 100).toFixed(1) + '%（要到 ' + (gate.orderNeed * 100).toFixed(0) + '%）' + (okOrder ? ' · 达线' : ' · 还差一点'));
  gate.lines.push('食材成本率：' + gate.costRate + '%' + (gate.costMax != null ? '（' + brand.kind + '最高 ' + gate.costMax + '%）' : '') + (okCost ? ' · 达线' : ' · 超了'));
  gate.lines.push('食安投诉：' + gate.complaints + ' 起' + (okSafe ? ' · 干净' : ' · 有投诉，过不了评审'));
  if (!gate.ready) gate.lines.push('已经记了 ' + gate.days + ' 天账，还差 ' + (BRAND_PARAMS.pilotDays - gate.days) + ' 天才满 ' + BRAND_PARAMS.pilotDays + ' 天');
  return gate;
}
function brandStageGate(brandId) {
  var b = brandById(brandId);
  if (!b) return null;
  if (b.stage === 'pilot' || (b.pilot && !b.pilot.verdict)) return brandPilotGate(b);
  if ((b.stage === 'first' || b.stage === 'replicate' || b.stage === 'scale') && ((b.firstStore && (b.firstStore.status === '已开业' || b.firstStore.status === '已关店')) || b.source === 'acquired')) {
    var cg = brandCopyGate(brandId);
    return { ready: true, pass: cg.ok, lines: cg.lines };
  }
  var line = b.stage === 'mature' ? '行无疆照常经营'
    : b.stage === 'first' ? ((b.firstStore && b.firstStore.status === '待选址开业') ? '首店筹备好了，接下来选址开业' : '独立首店正在筹备')
    : b.stage === 'shelved' ? '牌子先收着，商标留着'
    : b.stage === 'closed' ? '这个牌子已经停了'
    : b.stage === 'watch' ? '等新负责人到任'
    : '照常经营';
  return { ready: true, pass: !!b.canPromote, lines: [line] };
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
      '做新牌子「' + b.name + '」（' + b.kind + '）',
      '先在自家门店里开档口试 ' + BRAND_PARAMS.pilotDays + ' 天，批 ' + brandMoney(amount) + '，试好了再谈开店。');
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
    var p = { id: pid, name: '做新牌子 · ' + b.name, type: '品牌活动', dept: '战略数据中心', pm: tasks[0].owner || '', members: tasks.map(function (t) { return t.owner; }).filter(Boolean), budget: b.budget.approved || BRAND_PARAMS.stageCaps.pilot, start: day, due: day + off, status: '进行中', tasks: tasks, expenses: [], changes: [], summary: '', brandId: b.id };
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
  if (!row) return { ok: false, reason: '这个业态现在还做不了，先从茶饮、烘焙、粉面小馆、预制菜零售里挑。' };
  var pool = BRAND_NAME_POOL[opts.kind] || [];
  if (pool.indexOf(opts.name) < 0) return { ok: false, reason: '名字要从能选的里面挑，「' + (opts.name || '') + '」不在' + opts.kind + '能选的名字里。' };
  var chk = brandRenameCheck(opts.name);
  if (!chk.ok) return { ok: false, reason: chk.reason, hit: chk.hit };
  if (brandActiveCount() >= BRAND_PARAMS.maxBrands) return { ok: false, reason: '集团同时在管的牌子已经满 ' + BRAND_PARAMS.maxBrands + ' 个了，再开新的，战略数据中心的人手盯不过来。' };
  if (opts.headEmpId != null && opts.headEmpId !== '') {
    var hc = brandHeadCheck(null, opts.headEmpId);
    if (!hc.ok) return { ok: false, reason: hc.reason };
  }
  var day = brandDay();
  st.seq++;
  var cap = BRAND_PARAMS.stageCaps.pilot;
  var want = Math.round(+opts.budget || cap);
  var b = brandNormalize({
    id: 'b' + st.seq, name: opts.name, kind: opts.kind, source: 'incubated', stage: 'pilot',
    headEmpId: opts.headEmpId || null, headSinceDay: opts.headEmpId ? day : null, bornDay: day, pilot: null,
    budget: { approved: 0, funded: 0, spent: 0, stageCap: cap, ledger: [] }, approvalStatus: '待审批',
    tmStatus: 'pending', tmApplyDay: day, tmDueDays: brandTmDueDays(opts.name),
    pilotHostStoreId: opts.hostStoreId || null,
  }, day);
  b._wantBudget = Math.min(want, cap);
  st.list.push(b);
  brandCreateAppr(b, b._wantBudget);
  brandBump();
  brandFeed('集团决定做个新牌子「' + b.name + '」（' + b.kind + '），先在自家店里开档口试试水。');
  return { ok: true, brand: b, apprId: b.apprId };
}
/* approveSeed(brandId, opts)：立项批下来 → 钱进这个牌子的账 + 建项目。
 * opts.fromApproval=true 表示审批执行时集团现金已经扣过，这里只入账不双扣；
 * 否则在这里真扣现金。幂等：批过、钱到过账就不再动。失败零副作用。 */
function brandApproveSeed(brandId, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.approvalStatus === '已驳回') return { ok: false, reason: '「' + b.name + '」的立项已经被驳回了，钱批不下来。' };
  if (b.approvalStatus === '已批准' && (b.budget.approved > 0 || b.budget.funded > 0)) {
    return { ok: true, brand: b, already: true, projId: b.projId };
  }
  var amount = Math.round(+opts.amount || 0) || b._wantBudget || b.budget.stageCap || BRAND_PARAMS.stageCaps.pilot;
  var r = brandAllocateBudget(brandId, amount, 'pilot', { fromApproval: !!opts.fromApproval, why: '「' + b.name + '」立项批下来的钱' });
  if (!r.ok) return r;
  b.approvalStatus = '已批准';
  if (!b.projId) brandCreateProj(b);
  brandBump();
  brandFeed('「' + b.name + '」立项批下来了，' + brandMoney(amount) + '到了这个牌子的账上，可以开档口了。');
  return { ok: true, brand: b, projId: b.projId, funded: b.budget.funded, approved: b.budget.approved };
}
/* approvalRejected(brandId)：立项被驳回时落状态（审批中心驳回后调用） */
function brandApprovalRejected(brandId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.approvalStatus !== '待审批') return { ok: true, brand: b, changed: false };
  b.approvalStatus = '已驳回';
  brandBump();
  brandFeed('「' + b.name + '」的立项被驳回了，这个牌子先放着。');
  return { ok: true, brand: b, changed: true };
}

/* ================= 负责人 ================= */
/* 任命预检（不改任何状态）：人在花名册里、没离职、没在带别的牌子 */
function brandHeadCheck(brandId, empId) {
  var e = brandEmpById(empId);
  if (!e) return { ok: false, reason: '花名册里没找到这个人，先把人定下来再任命。' };
  if (e.status === '离职') return { ok: false, reason: e.name + '已经离职了，带不了这个牌子。' };
  var list = brandState().list;
  for (var i = 0; i < list.length; i++) {
    var o = list[i];
    if (o.id === 'main' || o.id === brandId) continue;
    if (o.stage === 'closed' || o.stage === 'shelved') continue;
    if (o.headEmpId != null && String(o.headEmpId) === String(empId)) {
      return { ok: false, reason: e.name + '已经在带「' + o.name + '」了，一个人带不了两个牌子。', conflictBrand: o };
    }
  }
  return { ok: true, head: e };
}
function brandSetHead(brandId, empId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '行无疆由集团直管，不设负责人。' };
  if (b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '「' + b.name + '」已经收起来了，不用再定负责人。' };
  var chk = brandHeadCheck(brandId, empId);
  if (!chk.ok) return chk;
  var e = chk.head;
  if (b.headEmpId != null && String(b.headEmpId) === String(empId)) {
    if (b.stage === 'watch' && b._watchFrom) { b.stage = b._watchFrom; b._watchFrom = null; brandBump(); }
    return { ok: true, brand: b, head: e, already: true };
  }
  var day = brandDay();
  if (b.headEmpId != null) {
    var old = brandEmpById(b.headEmpId);
    b.headHistory.push({
      empId: b.headEmpId, name: old ? old.name : (typeof b.headEmpId === 'string' ? b.headEmpId : ''), startDay: b.headSinceDay || null, endDay: day,
      note: '回到原部门/原岗位',
    });
  }
  b.headEmpId = e.id;
  b.headSinceDay = day;
  if (b.stage === 'watch' && b._watchFrom) { b.stage = b._watchFrom; b._watchFrom = null; }
  brandBump();
  brandFeed('「' + b.name + '」的负责人定了：' + e.name + '。');
  return { ok: true, brand: b, head: e };
}
function brandHeadActive(b) {
  if (!b || !b.headEmpId) return false;
  var e = brandEmpById(b.headEmpId);
  return !!e && e.status !== '离职';
}
/* 负责人候选人：花名册里运营/战略/品牌相关、还在职、没在带别的牌子的人，
 * 按能力与绩效排。forBrandId 给了的话，这个牌子现任负责人也留在名单里。 */
function brandHeadCandidates(limit, forBrandId) {
  var n = (typeof limit === 'number' && limit > 0) ? Math.round(limit) : 12;
  var busy = {};
  brandState().list.forEach(function (o) {
    if (o.id === 'main' || o.id === forBrandId) return;
    if (o.stage === 'closed' || o.stage === 'shelved') return;
    if (o.headEmpId != null) busy[String(o.headEmpId)] = true;
  });
  return brandEmpList().filter(function (e) {
    if (!e || e.status === '离职') return false;
    if (busy[String(e.id)]) return false;
    var deptOk = (e.dept === 'ops' || e.dept === 'str' || e.dept === 'mkt');
    var posOk = /运营|战略|品牌|市场/.test(String(e.pos || '') + String(e.slot || ''));
    return deptOk || posOk;
  }).sort(function (a, b2) {
    var sa = (a.ability || 0) * 0.6 + (a.perf || 0) * 0.4;
    var sb = (b2.ability || 0) * 0.6 + (b2.perf || 0) * 0.4;
    if (sb !== sa) return sb - sa;
    return (a.id || 0) - (b2.id || 0);
  }).slice(0, n);
}

/* ================= 档口试点 ================= */
function brandStartPilot(brandId, hostStoreId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.approvalStatus !== '已批准') return { ok: false, reason: '立项还没批下来，先走完审批再开档口。' };
  if (!b.headEmpId) return { ok: false, reason: '先定负责人，才能开档口。' };
  if (!brandHeadActive(b)) return { ok: false, reason: '负责人不在任，先把负责人定下来。' };
  var host = brandStoreById(hostStoreId || b.pilotHostStoreId);
  if (!host) return { ok: false, reason: '档口要开在自家一家店里，先选哪家店。' };
  var day = brandDay();
  b.pilot = { hostStoreId: host.id, startDay: day, endDay: day + BRAND_PARAMS.pilotDays - 1, verdict: null, samples: [], watchCount: 0, watchUntil: null };
  b.pilotHostStoreId = host.id;
  b.stage = 'pilot'; b.awaitingVerdict = false; b.canPromote = false;
  /* 档口记录挂在借档口的店上；换店再试时把旧店那条撤掉 */
  try {
    var stores = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || [];
    stores.forEach(function (s) {
      if (Array.isArray(s.pilotBrands)) s.pilotBrands = s.pilotBrands.filter(function (x) { return x.brandId !== b.id; });
    });
    if (!Array.isArray(host.pilotBrands)) host.pilotBrands = [];
    host.pilotBrands.push({ brandId: b.id, brandName: b.name, kind: b.kind, sinceDay: day });
  } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」在' + (host.name || '自家门店') + '开出档口，试 ' + BRAND_PARAMS.pilotDays + ' 天看看。');
  return { ok: true, brand: b, pilot: b.pilot };
}
/* pilotRecord(brandId, sample)：记一天档口账。
 * sample.day 给了就按那天记、同一天重复记是覆盖（幂等）；
 * 没给 day 沿用旧口径直接追加一天，兼容老调用。 */
function brandPilotRecord(brandId, sample) {
  var b = brandById(brandId);
  if (!b || !b.pilot) return { ok: false, reason: '档口还没开。' };
  sample = sample || {};
  var row = brandKindRow(b.kind);
  var ticketMid = row ? (row.ticket[0] + row.ticket[1]) / 2 : 0;
  var orders = Math.max(0, Math.round(+sample.orders || 0));
  var costRate = +(+sample.costRate || 0).toFixed(1);
  var revenue = (typeof sample.revenue === 'number') ? Math.round(sample.revenue) : Math.round(orders * ticketMid);
  var rec = {
    day: (typeof sample.day === 'number') ? sample.day : brandDay(),
    orders: orders,
    hostOrders: Math.max(0, Math.round(+sample.hostOrders || 0)),
    costRate: costRate,
    foodComplaints: Math.max(0, Math.round(+sample.foodComplaints || 0)),
    revenue: revenue,
    cost: (typeof sample.cost === 'number') ? Math.round(sample.cost) : Math.round(revenue * costRate / 100),
    source: sample.source || '手动记账',
  };
  if (typeof sample.ratio === 'number') rec.ratio = sample.ratio;
  if (typeof sample.paidCost === 'number') rec.paidCost = sample.paidCost;
  if (typeof sample.shortfall === 'number') rec.shortfall = sample.shortfall;
  if (typeof sample.day === 'number') {
    var found = -1;
    for (var i = 0; i < b.pilot.samples.length; i++) if (b.pilot.samples[i].day === rec.day) { found = i; break; }
    if (found >= 0) b.pilot.samples[found] = rec; else b.pilot.samples.push(rec);
    b.pilot.samples.sort(function (x, y) { return x.day - y.day; });
  } else {
    b.pilot.samples.push(rec);
  }
  brandBump();
  return { ok: true, sample: rec, gate: brandPilotGate(b) };
}
/* 算某一天的档口账（纯计算，不改状态）：
 * 店里单量优先读那天真实 paid，客层构成读 paidBySeg；没有那天的数据时
 * 按借档口的店的营收与客单中位推算，账上标清来路。
 * 档口单量由客层对不对路、店的健康与评分、负责人的能力绩效、
 * 品牌账还能花多少共同决定，比例钳在 3%–16%，不写死达标。 */
function brandPilotDaySample(b, day) {
  var row = brandKindRow(b.kind);
  var ticketMid = row ? (row.ticket[0] + row.ticket[1]) / 2 : 20;
  var host = brandStoreById(b.pilot.hostStoreId);
  var hostId = b.pilot.hostStoreId;
  var ds = null;
  try {
    var all = GAME && GAME.state && GAME.state.sim2 && GAME.state.sim2.cust && GAME.state.sim2.cust.dayStats;
    if (all && all[day]) ds = all[day][hostId] || null;
  } catch (e) {}
  var hostOrders, source, paidBySeg = null;
  if (ds && typeof ds.paid === 'number') {
    hostOrders = Math.max(0, Math.round(ds.paid));
    source = '借档口的店当日单量';
    if (ds.paidBySeg && typeof ds.paidBySeg === 'object') paidBySeg = ds.paidBySeg;
  } else {
    hostOrders = Math.max(0, Math.round(((host && host.revenue) || 0) / ticketMid));
    source = '按借档口的店营收推算';
  }
  var segMap = { office: '上班族', student: '学生', family: '家庭', tourist: '游客' };
  var segWeighted = 0;
  if (row) {
    if (paidBySeg && hostOrders > 0) {
      var segSum = 0;
      for (var k in segMap) segSum += (paidBySeg[k] || 0) * (row.segMod[segMap[k]] || 0);
      segWeighted = segSum / hostOrders;
    } else {
      /* 没有分层单量时用这家店平时的客层构成估 */
      var mix = null;
      try { mix = GAME && GAME.state && GAME.state.customers && GAME.state.customers.mix && GAME.state.customers.mix[hostId]; } catch (e) {}
      if (mix) {
        for (var k2 in segMap) segWeighted += (mix[k2] || 0) * (row.segMod[segMap[k2]] || 0);
      }
    }
  }
  var health = (host && typeof host.health === 'number') ? host.health : 80;
  var rating = (host && typeof host.rating === 'number') ? host.rating : 4.2;
  var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
  var ability = head && typeof head.ability === 'number' ? head.ability : 65;
  var perf = head && typeof head.perf === 'number' ? head.perf : 65;
  var available = brandBudgetView(b).available;
  var wave = (brandHash01(b.id + '|' + day + '|orders') - 0.5) * 0.012;
  var ratio = 0.045
    + segWeighted * 0.0022
    + (health - 80) * 0.0006
    + (rating - 4.2) * 0.008
    + (ability - 70) * 0.00035
    + (perf - 70) * 0.0002
    + (available > 0 ? Math.min(0.008, available / BRAND_PARAMS.stageCaps.pilot * 0.008) : -0.015)
    + wave;
  ratio = brandClamp(ratio, BRAND_PARAMS.pilotRatioMin, BRAND_PARAMS.pilotRatioMax);
  var orders = hostOrders > 0 ? Math.max(1, Math.round(hostOrders * ratio)) : 0;
  /* 食材成本率：业态区间打底，店不健康、负责人弱就往上走，带确定性日波动 */
  var costLo = row ? row.cost[0] : 30, costHi = row ? row.cost[1] : 38;
  var costWave = (brandHash01(b.id + '|' + day + '|cost') - 0.5) * 2.4;
  var costRate = (costLo + costHi) / 2 + (80 - health) * 0.06 + (70 - ability) * 0.03 + costWave;
  costRate = +brandClamp(costRate, costLo - 1, costHi + 2.5).toFixed(1);
  /* 食安投诉：那天这家店真实记下的食安类投诉 */
  var complaints = 0;
  try {
    var list = (GAME && GAME.state && GAME.state.customers && GAME.state.customers.complaints) || [];
    for (var i = 0; i < list.length; i++) {
      var c = list[i];
      if (c && String(c.storeId) === String(hostId) && c.day === day && /食安|异物|变质|卫生|食物中毒|过期|发霉|虫/.test(String(c.kind || ''))) complaints++;
    }
  } catch (e) {}
  var revenue = Math.round(orders * ticketMid);
  return {
    day: day, orders: orders, hostOrders: hostOrders, costRate: costRate,
    foodComplaints: complaints, revenue: revenue,
    cost: Math.round(revenue * costRate / 100), source: source,
    ratio: +ratio.toFixed(4),
  };
}
/* 把已经结束、还没记账的试点日子逐日补上（快进多天也一笔不落，
 * 重复推进不重记）。每日食材钱从品牌账里出，不重复扣集团现金；
 * 账上不够就只记到能付的数，差额标在那天的账上。 */
function brandPilotBackfill(b, today) {
  if (!b.pilot || b.pilot.verdict) return 0;
  if (b.stage !== 'pilot' && b.stage !== 'watch') return 0;
  var last = Math.min(today - 1, b.pilot.endDay);
  var have = {};
  b.pilot.samples.forEach(function (s) { have[s.day] = true; });
  var added = 0;
  for (var d = b.pilot.startDay; d <= last; d++) {
    if (have[d]) continue;
    var sample = brandPilotDaySample(b, d);
    var available = brandBudgetView(b).available;
    var paidCost = b.frozen ? 0 : Math.min(sample.cost, available);
    sample.paidCost = paidCost;
    sample.shortfall = sample.cost - paidCost;
    if (paidCost > 0) {
      b.budget.spent += paidCost;
      brandLedgerPush(b, { day: d, type: '档口日账', amount: paidCost, why: '「' + b.name + '」档口那天的食材钱' });
      brandFreezeCheck(b);
    }
    if (sample.shortfall > 0) {
      var prev = b.pilot.samples.length ? b.pilot.samples[b.pilot.samples.length - 1] : null;
      if (!prev || !(prev.shortfall > 0)) {
        brandFeed('「' + b.name + '」档口的食材钱不够了，账上只够付一部分，先想想是再批钱还是停一停。');
      }
    }
    b.pilot.samples.push(sample);
    have[d] = true;
    added++;
  }
  if (added) b.pilot.samples.sort(function (x, y) { return x.day - y.day; });
  return added;
}
/* pilotVerdict(brandId, failAction?, opts)：到期评审。
 * 三条线都达线 → 通过，等玩家批钱筹备首店；
 * 不达线 → 'watch' 再观察 7 天（最多 2 次）/ 'retry' 换一家店再试
 * （限 1 次，需 retryHostStoreId）/ 'shelved' 牌子先收着。
 * 没到期、已经评过，都不让重复裁决，失败不改任何状态。 */
function brandPilotVerdict(brandId, failAction, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || !b.pilot) return { ok: false, reason: '档口还没开，评不了。' };
  if (b.pilot.verdict) return { ok: false, already: true, reason: '「' + b.name + '」这一轮已经评过了，不用再评一回。', gate: brandPilotGate(b) };
  var day = brandDay();
  if (b.pilot.watchUntil && day <= b.pilot.watchUntil) {
    return { ok: false, reason: '「' + b.name + '」还在多看的这几天里，到第 ' + (b.pilot.watchUntil + 1) + ' 天再评。', gate: brandPilotGate(b) };
  }
  var gate = brandPilotGate(b);
  if (!gate.ready) return { ok: false, reason: '档口还没试满 ' + BRAND_PARAMS.pilotDays + ' 天，先让它多跑几天。', gate: gate };
  if (gate.pass) {
    b.pilot.verdict = '通过'; b.canPromote = true; b.awaitingVerdict = false;
    brandBump();
    brandFeed('「' + b.name + '」档口评审通过：单量、成本、食安都达线，可以批钱筹备独立首店了。');
    return { ok: true, pass: true, brand: b, gate: gate };
  }
  var action = failAction || 'shelved';
  if (action === 'watch') {
    if ((b.pilot.watchCount || 0) >= BRAND_PARAMS.pilotWatchMax) {
      return { ok: false, reason: '「' + b.name + '」已经多看了 ' + BRAND_PARAMS.pilotWatchMax + ' 回了，这回要么换一家店再试，要么先收起来。', gate: gate };
    }
    b.pilot.watchCount = (b.pilot.watchCount || 0) + 1;
    b.pilot.endDay += BRAND_PARAMS.pilotWatchDays;
    b.pilot.watchUntil = b.pilot.endDay;
    b.pilot.verdict = null;
    b.awaitingVerdict = false;
    brandBump();
    brandFeed('「' + b.name + '」还没达线，再多看 ' + BRAND_PARAMS.pilotWatchDays + ' 天，档口照常开。');
    return { ok: true, pass: false, watch: true, watchCount: b.pilot.watchCount, watchUntil: b.pilot.watchUntil, brand: b, gate: gate };
  }
  if (action === 'retry') {
    if (b.pilotRetries >= BRAND_PARAMS.pilotRetries) {
      return { ok: false, reason: '「' + b.name + '」已经换过一家店再试了，这回要么再多看几天，要么先收起来。', gate: gate };
    }
    var hostId = opts.retryHostStoreId || opts.hostStoreId || b.pilot.hostStoreId;
    var host = brandStoreById(hostId);
    if (!host) return { ok: false, reason: '先选换到哪家店再试。', gate: gate };
    if (!brandHeadActive(b)) return { ok: false, reason: '负责人不在任，先把负责人定下来再换店。', gate: gate };
    b.pilotRetries++;
    b.awaitingVerdict = false;
    var r = brandStartPilot(brandId, host.id);
    if (!r.ok) { b.pilotRetries--; return { ok: false, reason: r.reason, gate: gate }; }
    brandFeed('「' + b.name + '」档口没达线，换到' + (host.name || '另一家店') + '再试一回。');
    return { ok: true, pass: false, retried: true, brand: b, gate: gate };
  }
  if (action === 'shelved') {
    b.pilot.verdict = '不达线';
    b.stage = 'shelved'; b.tmStatus = 'shelved'; b.awaitingVerdict = false; b.canPromote = false;
    brandBump();
    brandFeed('「' + b.name + '」档口评审没过，牌子先收起来，商标留着以后再说。');
    return { ok: true, pass: false, shelved: true, brand: b, gate: gate };
  }
  return { ok: false, reason: '没达线的话，要么再多看几天，要么换一家店再试，要么先收起来。', gate: gate };
}
/* promoteStage(brandId, 'first', opts)：评审通过后批首店筹备金。
 * 定案 ¥180,000、筹备 14 天：真扣集团现金进品牌账，写 firstStore，
 * 项目里加「首店筹备」任务；店还没开，不新增门店。重复批不重复扣。 */
function brandPromoteStage(brandId, toStage, opts) {
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (toStage !== 'first') return { ok: false, reason: '先把首店开稳，后面的事以后再说。' };
  if (b.stage === 'first' && b.firstStore) return { ok: true, brand: b, firstStore: b.firstStore, already: true };
  if (!b.canPromote) return { ok: false, reason: '档口还没评审通过，不能跳过这一步直接开店。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再批首店的钱。' };
  var amount = BRAND_PARAMS.firstStoreBudget;
  if (brandCash() < amount) return { ok: false, reason: '集团账上现金不够，首店筹备金要 ' + brandMoney(amount) + '，账上只有 ' + brandMoney(brandCash()) + '。' };
  var paid = false;
  try { paid = GAME.mut.money.spend(amount, '「' + b.name + '」首店筹备金'); } catch (e) { paid = false; }
  if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' };
  var day = brandDay();
  b.budget.approved += amount;
  b.budget.funded += amount;
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved);
  brandLedgerPush(b, { type: '首店筹备金', amount: amount, stage: 'first', why: '批给「' + b.name + '」筹备独立首店' });
  b.stage = 'first'; b.canPromote = false; b.awaitingVerdict = false;
  b.firstStore = {
    status: '筹备中', startDay: day, readyDay: day + BRAND_PARAMS.firstStoreDays,
    budget: amount, hostStoreId: b.pilot ? b.pilot.hostStoreId : (b.pilotHostStoreId || null),
  };
  /* 项目里把首店筹备这件事记上（能接上项目就接，接不上也不挡批钱） */
  try {
    if (!b.projId) brandCreateProj(b);
    if (typeof seedProj === 'function') seedProj();
    if (typeof XPROJ2 !== 'undefined' && Array.isArray(XPROJ2) && b.projId) {
      var proj = null;
      for (var i = 0; i < XPROJ2.length; i++) if (String(XPROJ2[i].id) === String(b.projId)) { proj = XPROJ2[i]; break; }
      if (proj) {
        if (!Array.isArray(proj.tasks)) proj.tasks = [];
        var has = proj.tasks.some(function (t) { return t.name === '首店筹备' && t.start === day; });
        if (!has) {
          var owner = '';
          try { if (typeof deptByName === 'function' && typeof leadName === 'function') owner = leadName(deptByName('拓展建设中心')); } catch (e) {}
          proj.tasks.push({ name: '首店筹备', dept: '拓展建设中心', owner: owner, start: day, end: b.firstStore.readyDay, pr: 0, brandId: b.id });
        }
        proj.due = Math.max(proj.due || 0, b.firstStore.readyDay);
        proj.budget = Math.max(proj.budget || 0, b.budget.approved);
        proj.status = '进行中';
      }
    }
  } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」开始筹备独立首店，批了 ' + brandMoney(amount) + '，' + BRAND_PARAMS.firstStoreDays + ' 天后能定下来在哪儿开。');
  return { ok: true, brand: b, firstStore: b.firstStore, funded: b.budget.funded, approved: b.budget.approved };
}

/* ================= 首店选址开业（v2.22） =================
 * 点位口径全部接既有系统，不另编一套：
 *   · 商圈取 expand 的 PLAN_CITIES（档口所在城市的扩张商圈表）；
 *   · 面积取业态基准 ±10㎡（expand KIND_AREA_BASE 同值）；
 *   · 月租 = 面积 × ¥120/㎡，与 sim 日租金（area×120/30）和 finance
 *     月租口径一致，选址时看到的月租就是开业后真交的月租；
 *   · 预计客流按 sim 客流式子估（座位 × 4.5 × 健康系数），评分
 *     72–91 与既有候选铺位评分同区间，好点位开业状态也更好；
 *   · 开业总花销正好 ¥180,000 筹备金：装修 ¥86,000 + 设备首批
 *     ¥30,000（expand 单店投资口径）+ 押金 2 个月租（finance 租赁
 *     押金口径）+ 余下首批物料/招聘培训/开业活动。首月租不预付，
 *     开业后按月照常交（日结算已按天计租，预付会重复交）。
 * 点位按品牌 id 确定性生成：同一牌子每次打开看到同一组点位，
 * 旧档停在待选址开业加载后也能接着选。 */
var BRAND_SITE_CITIES_FALLBACK = { '广州': ['科学城', '番禺大学城', '白云嘉禾', '海珠客村', '荔湾上下九', '天河员村', '黄埔大沙地', '越秀东山口', '海珠江南西', '番禺市桥', '白云同和', '增城新塘'], '深圳': ['海岸城', '福田中心', '南山科技园', '宝安中心', '龙岗大运', '罗湖东门'], '上海': ['陆家嘴', '静安寺', '五角场', '徐家汇', '虹桥', '闵行'], '北京': ['三里屯', '中关村', '望京', '西单', '朝阳大悦城', '通州'], '杭州': ['湖滨', '滨江', '西湖', '下沙'], '成都': ['太古里', '春熙路', '高新', '金牛'] };
var BRAND_SITE_CENTER_FALLBACK = { '广州': [23.133, 113.330], '深圳': [22.543, 114.057], '上海': [31.230, 121.472], '北京': [39.904, 116.407], '杭州': [30.274, 120.155], '成都': [30.660, 104.066] };
var BRAND_MGR_POOL = ['赵明轩', '何丽娜', '马俊杰', '朱晓燕', '胡文斌', '郭雪梅', '林志鹏', '罗美玲'];
function brandSiteCities() {
  try { if (typeof PLAN_CITIES !== 'undefined' && PLAN_CITIES && PLAN_CITIES['广州']) return PLAN_CITIES; } catch (e) {}
  return BRAND_SITE_CITIES_FALLBACK;
}
function brandFirstStoreCity(b) {
  var hostId = (b.firstStore && b.firstStore.hostStoreId) || (b.pilot && b.pilot.hostStoreId) || b.pilotHostStoreId || null;
  var host = hostId != null ? brandStoreById(hostId) : null;
  var cities = brandSiteCities();
  if (host && host.city && cities[host.city]) return host.city;
  return '广州';
}
/* 首店店长：从既有店长名单里挑还没在带店的人，都在带店时按牌子轮一位 */
function brandFirstStoreMgr(b) {
  var busy = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.mgr) busy[s.mgr] = true;
    });
  } catch (e) {}
  for (var i = 0; i < BRAND_MGR_POOL.length; i++) if (!busy[BRAND_MGR_POOL[i]]) return BRAND_MGR_POOL[i];
  return BRAND_MGR_POOL[Math.floor(brandHash01(b.id + '|mgr') * BRAND_MGR_POOL.length) % BRAND_MGR_POOL.length];
}
function brandFirstStoreSites(brandId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main' || !b.firstStore) return [];
  if (b.firstStore.status !== '待选址开业' && b.firstStore.status !== '筹备中') return [];
  var city = brandFirstStoreCity(b);
  var zones = (brandSiteCities()[city] || []).slice();
  var occupied = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.city === city && s.zone) occupied[s.zone] = true;
    });
  } catch (e) {}
  zones.sort(function (x, y) {
    return brandHash01(b.id + '|' + city + '|' + x) - brandHash01(b.id + '|' + city + '|' + y);
  });
  var picked = zones.filter(function (z) { return !occupied[z]; }).slice(0, BRAND_PARAMS.firstStoreSiteCount);
  if (picked.length < BRAND_PARAMS.firstStoreSiteCount) {
    zones.forEach(function (z) {
      if (picked.length < BRAND_PARAMS.firstStoreSiteCount && picked.indexOf(z) < 0) picked.push(z);
    });
  }
  var areaBase = BRAND_PARAMS.firstStoreAreaBase[b.kind] || 120;
  var mgr = brandFirstStoreMgr(b);
  var sites = picked.map(function (zone) {
    var h1 = brandHash01(b.id + '|' + city + '|' + zone + '|area');
    var h2 = brandHash01(b.id + '|' + city + '|' + zone + '|score');
    var area = areaBase + (Math.floor(h1 * 3) - 1) * 10;
    var score = 72 + Math.floor(h2 * 20); /* 72–91，与既有候选铺位评分同区间 */
    var health = 82 + Math.round((score - 72) * 10 / 19);
    var seats = brandClamp(Math.round(area * 0.45), 24, 90);
    var staff = brandClamp(Math.round(area / 10), 8, 14);
    var rentMonthly = area * BRAND_PARAMS.rentPerSqm;
    var deposit = rentMonthly * BRAND_PARAMS.firstStoreDepositMonths;
    var prep = BRAND_PARAMS.firstStoreBudget - BRAND_PARAMS.firstStoreFitOut - BRAND_PARAMS.firstStoreEquipment - deposit;
    return {
      siteId: city + '|' + zone, city: city, zone: zone, area: area, seats: seats,
      staff: staff, mgr: mgr, score: score, health: health,
      rentMonthly: rentMonthly, deposit: deposit,
      fitOut: BRAND_PARAMS.firstStoreFitOut, equipment: BRAND_PARAMS.firstStoreEquipment,
      prep: prep, totalCost: BRAND_PARAMS.firstStoreBudget,
      expectedFlow: Math.round(seats * 4.5 * (0.6 + health / 100 * 0.6)),
    };
  });
  sites.sort(function (x, y) { return y.score - x.score; });
  return sites;
}
function brandDateText(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  return '第 ' + day + ' 天';
}
function brandOpenDateText() {
  try { if (GAME && GAME.sel && GAME.sel.dateStr) return GAME.sel.dateStr(); } catch (e) {}
  try { if (typeof gameDateStr === 'function') return gameDateStr(); } catch (e) {}
  return brandDateText(brandDay());
}
function brandSiteCoord(city, seed) {
  try { if (typeof cityCoord === 'function') return cityCoord(city, seed); } catch (e) {}
  var c = BRAND_SITE_CENTER_FALLBACK[city] || BRAND_SITE_CENTER_FALLBACK['广州'];
  var jLa = (((seed * 37) % 81) - 40) / 1000, jLn = (((seed * 53) % 81) - 40) / 1000;
  return [+(c[0] + jLa).toFixed(4), +(c[1] + jLn).toFixed(4)];
}
/* openFirstStore(brandId, siteId)：待选址开业 → 选定点位真开业。
 * 钱：总花销 ¥180,000 先花品牌账、差额才补集团现金（与 spendBudget
 * 同口径），补不起一分不动；流水逐笔记品牌账。店：经
 * GAME.mut.stores.add 并入（总数/广州数/按城数由它统一维护），
 * 员工个体与口碑种子开业当天就补上。重复点不重复开店、不重复扣钱。 */
function brandOpenFirstStore(brandId, siteId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.firstStore && b.firstStore.status === '已开业') {
    var opened = b.firstStore.storeId != null ? brandStoreById(b.firstStore.storeId) : null;
    return { ok: true, brand: b, firstStore: b.firstStore, store: opened, already: true };
  }
  if (!b.firstStore) return { ok: false, reason: '「' + b.name + '」还没批首店筹备金，先把筹备这一步走完。' };
  if (b.firstStore.status === '筹备中') {
    return { ok: false, reason: '「' + b.name + '」首店还在筹备，到第 ' + b.firstStore.readyDay + ' 天才能定下来在哪儿开。' };
  }
  if (b.firstStore.status !== '待选址开业') return { ok: false, reason: '「' + b.name + '」首店现在还不能选址开业。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再开首店。' };
  var sites = brandFirstStoreSites(brandId);
  var site = null;
  for (var i = 0; i < sites.length; i++) if (sites[i].siteId === siteId) { site = sites[i]; break; }
  if (!site && (siteId == null || siteId === '')) site = sites[0] || null;
  if (!site) return { ok: false, reason: '这个点位现在选不了，重新挑一个能选的点位。' };
  var total = site.totalCost;
  var available = brandBudgetView(b).available;
  var fromBrandAccount = Math.min(total, available);
  var fromCash = total - fromBrandAccount;
  if (fromCash > 0 && brandCash() < fromCash) {
    return { ok: false, reason: '开首店要花 ' + brandMoney(total) + '，这个牌子的账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。先缓一缓，等账上有钱再开。' };
  }
  /* 先把新店对象备齐再动钱：任何一步不过，钱和店都不动 */
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  var maxId = 0;
  list.forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; });
  var storeId = maxId + 1;
  var storeName = b.name + '·' + site.zone + '店';
  if (list.some(function (s) { return s && s.name === storeName; })) storeName = b.name + '·' + site.zone + '2店';
  var coord = brandSiteCoord(site.city, storeId);
  var ticket = 33;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.AVG_TICKET) ticket = SIM.AVG_TICKET; } catch (e) {}
  var revenue = Math.round(site.expectedFlow * ticket);
  var day = brandDay();
  var store = {
    id: storeId, name: storeName, city: site.city, zone: site.zone, kind: b.kind,
    brandId: b.id, revenue: revenue, profit: Math.round(revenue * 0.1), rating: 4.3,
    staff: site.staff, status: '营业中', lat: coord[0], lng: coord[1],
    mgr: site.mgr, area: site.area, seats: site.seats, open: brandOpenDateText(),
    lease: '2030 年后', health: site.health, cert: '齐全',
    rentMonthly: site.rentMonthly, siteScore: site.score, openDay: day,
  };
  if (fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(fromCash, '「' + b.name + '」首店开业补款'); } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' };
  }
  /* 逐笔记品牌账：装修 / 设备 / 押金 / 首批物料培训活动，合计 ¥180,000 */
  var lines = [
    { type: '首店装修', amount: site.fitOut, why: '「' + b.name + '」首店装修（' + site.city + '·' + site.zone + '）' },
    { type: '首店设备', amount: site.equipment, why: '「' + b.name + '」首店设备首批' },
    { type: '首店押金', amount: site.deposit, why: '「' + b.name + '」首店押金（月租 ' + brandMoney(site.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）' },
    { type: '首店开业准备', amount: site.prep, why: '「' + b.name + '」首店首批物料、招聘培训与开业活动' },
  ];
  var brandLeft = fromBrandAccount;
  lines.forEach(function (ln) {
    var fb = Math.min(ln.amount, brandLeft);
    brandLeft -= fb;
    b.budget.spent += ln.amount;
    brandLedgerPush(b, { type: ln.type, amount: ln.amount, fromBrandAccount: fb, fromCash: ln.amount - fb, why: ln.why });
  });
  var frozenNow = brandFreezeCheck(b);
  /* 新店真实并入：总数/广州数/按城数走 mut.stores 统一维护 */
  var added = null;
  try { if (GAME && GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) { added = null; }
  if (!added) {
    try {
      GAME.state.stores.list.push(store);
      GAME.state.stores.total++;
      if (store.city === '广州') GAME.state.stores.gz++;
      else if (GAME.state.stores.byCity) GAME.state.stores.byCity[store.city] = (GAME.state.stores.byCity[store.city] || 0) + 1;
      added = store;
    } catch (e) { added = store; }
  }
  if (b.storeIds.indexOf(store.id) < 0) b.storeIds.push(store.id);
  b.firstStore = {
    status: '已开业', startDay: b.firstStore.startDay, readyDay: b.firstStore.readyDay,
    budget: b.firstStore.budget, hostStoreId: b.firstStore.hostStoreId,
    storeId: store.id, siteId: site.siteId, city: site.city, zone: site.zone,
    area: site.area, seats: site.seats, staff: site.staff, mgr: site.mgr,
    rentMonthly: site.rentMonthly, deposit: site.deposit, score: site.score,
    expectedFlow: site.expectedFlow, totalCost: total,
    fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    openDay: day, openDate: store.open,
  };
  b.stage = 'first'; b.canPromote = false; b.awaitingVerdict = false;
  /* 档口搬进自己的店：借档口的店上那条档口记录撤掉 */
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && Array.isArray(s.pilotBrands)) s.pilotBrands = s.pilotBrands.filter(function (x) { return x.brandId !== b.id; });
    });
  } catch (e) {}
  /* 项目里首店筹备/选址两件事办完，进度记满 */
  try {
    if (typeof XPROJ2 !== 'undefined' && Array.isArray(XPROJ2) && b.projId) {
      for (var pi = 0; pi < XPROJ2.length; pi++) {
        if (String(XPROJ2[pi].id) === String(b.projId)) {
          (XPROJ2[pi].tasks || []).forEach(function (t) {
            if (t.name === '首店筹备' || t.name === '首店选址') t.pr = 100;
          });
          break;
        }
      }
    }
  } catch (e) {}
  /* 开业当天就补上这家店的员工个体与口碑，营收照常跑到这家店 */
  try { if (typeof emp3EnsureStore === 'function') emp3EnsureStore(store); } catch (e) {}
  try { if (typeof custSeedNewStores === 'function') custSeedNewStores(); } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」首店在' + site.city + '·' + site.zone + '开业了，店长' + site.mgr + '带 ' + site.staff + ' 个人，从今天起照常接客。');
  return {
    ok: true, brand: b, firstStore: b.firstStore, store: store, site: site,
    totalCost: total, fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    available: brandBudgetView(b).available, frozen: frozenNow,
  };
}

/* ================= 复制开店（v2.23） =================
 * 首店站稳后照首店的样子再开：点位口径（商圈表 / 业态面积 /
 * 月租面积×¥120 / 评分 72–91）与筹备金四笔构成全部复用首店，
 * 不另编一套。2 个点位在首店所在城市的新商圈、1 个在集团已有
 * 门店的另一座城市（设计稿复制要跨商圈，异城点位让玩家自己选
 * 要不要迈出去）。钱先花品牌账、差额现金补，补的现金同步记
 * 批额到账，批额上限抬到盖住这笔已拍板的开店钱，不误触发停钱。
 * 等负责人（watch）时拦截：首店开业是钱已批、筹备已完的执行，
 * 不拦；再开一家是新投入决策，负责人不在任不拍板。 */
function brandCopyRecords(b) { return (b && Array.isArray(b.copyStores)) ? b.copyStores : []; }
function brandCopyLastOpenDay(b) {
  var last = null;
  if (b.firstStore && typeof b.firstStore.openDay === 'number') last = b.firstStore.openDay;
  brandCopyRecords(b).forEach(function (r) {
    if (r && typeof r.openDay === 'number' && (last == null || r.openDay > last)) last = r.openDay;
  });
  brandStores(b.id).forEach(function (s) {
    if (s && typeof s.openDay === 'number' && (last == null || s.openDay > last)) last = s.openDay;
  });
  return last;
}
/* copyGate(brandId)：能不能再开一家、差什么，都给数。纯读不改状态。 */
function brandCopyGate(brandId) {
  var b = brandById(brandId);
  var gate = { ok: false, storeCount: 0, daysLeft: 0, waitDays: 0, health: null, rating: null, shortfall: 0, lines: [] };
  if (!b || b.id === 'main') { gate.lines.push('没找到这个牌子。'); return gate; }
  var stores = brandStores(b.id);
  gate.storeCount = stores.length;
  gate.acquired = b.source === 'acquired';
  if (b.stage === 'closed' || b.stage === 'shelved') { gate.lines.push('这个牌子已经收起来了，不再开店。'); return gate; }
  /* 自有新牌子要首店开过（首店后来关了也不抹掉已经站稳过的事实）；
   * 收购接纳的牌子没有首店，接手的店还在经营就是根基（v2.24） */
  var baseOk = gate.acquired ? stores.length >= 1
    : (b.firstStore && (b.firstStore.status === '已开业' || b.firstStore.status === '已关店') && stores.length >= 1);
  if (!baseOk) {
    gate.lines.push(gate.acquired ? '接手的店都不在经营了，先把现有的店带好再谈开新店。' : '首店还没开起来，先把首店开稳再谈第二家。');
    return gate;
  }
  var blocked = false;
  if (b.stage === 'watch' || !brandHeadActive(b)) {
    blocked = true;
    gate.lines.push('负责人还没到任，再开一家是大事，等负责人定下来再拍板。');
  }
  if (b.frozen) {
    blocked = true;
    gate.lines.push('这个牌子的钱先停住了，等评审结论再开新店。');
  }
  /* 等待口径（v2.24 定案）：自有牌子首店满 30 天开第二家、之后隔 21 天；
   * 收购牌子接手满 30 天开接手后第一家（接手的店在原老板手里开多久
   * 不算，要看在集团手里站不站得稳），之后同样隔 21 天。 */
  var copies = brandCopyRecords(b);
  var firstUnderUs = copies.length === 0;
  var isSecond = !gate.acquired && stores.length < 2;
  var anchor, waitLabel;
  if (gate.acquired && firstUnderUs) {
    gate.waitDays = BRAND_PARAMS.acqCopyWaitDays;
    anchor = (typeof b.bornDay === 'number') ? b.bornDay : null;
    waitLabel = 'acq';
  } else if (isSecond) {
    gate.waitDays = BRAND_PARAMS.copyFirstWaitDays;
    anchor = brandCopyLastOpenDay(b);
    waitLabel = 'first';
  } else {
    gate.waitDays = BRAND_PARAMS.copyIntervalDays;
    anchor = null;
    copies.forEach(function (r) { if (r && typeof r.openDay === 'number' && (anchor == null || r.openDay > anchor)) anchor = r.openDay; });
    if (anchor == null) anchor = brandCopyLastOpenDay(b);
    waitLabel = 'interval';
  }
  var elapsed = (anchor == null) ? gate.waitDays : brandDay() - anchor;
  gate.daysLeft = Math.max(0, gate.waitDays - elapsed);
  if (gate.daysLeft > 0) {
    blocked = true;
    gate.lines.push(waitLabel === 'acq'
      ? '这个牌子接手了 ' + Math.max(0, elapsed) + ' 天，还差 ' + gate.daysLeft + ' 天，满 ' + gate.waitDays + ' 天看清接手的店站不站得稳，再开新店。'
      : waitLabel === 'first'
        ? '首店开了 ' + Math.max(0, elapsed) + ' 天，还差 ' + gate.daysLeft + ' 天，满 ' + gate.waitDays + ' 天站稳了再开第二家。'
        : '上一家刚开 ' + Math.max(0, elapsed) + ' 天，再等 ' + gate.daysLeft + ' 天，隔满 ' + gate.waitDays + ' 天再开下一家。');
  }
  var hs = 0, rs = 0;
  stores.forEach(function (s) {
    hs += (typeof s.health === 'number') ? s.health : 80;
    rs += (typeof s.rating === 'number') ? s.rating : 4.2;
  });
  gate.health = Math.round(hs / stores.length);
  gate.rating = +(rs / stores.length).toFixed(1);
  if (gate.health < BRAND_PARAMS.copyMinHealth || gate.rating < BRAND_PARAMS.copyMinRating) {
    blocked = true;
    gate.lines.push('已开的 ' + stores.length + ' 家店平均健康 ' + gate.health + '、评分 ' + gate.rating
      + '，健康到 ' + BRAND_PARAMS.copyMinHealth + '、评分到 ' + BRAND_PARAMS.copyMinRating.toFixed(1) + ' 再开新店，先把现有的店带好。');
  }
  if (stores.length >= BRAND_PARAMS.copyMaxStores) {
    blocked = true;
    gate.lines.push('这个牌子已经开了 ' + stores.length + ' 家，负责人盯不过来，先不开新的了。');
  }
  var available = brandBudgetView(b).available;
  var canPay = available + brandCash();
  gate.shortfall = Math.max(0, BRAND_PARAMS.copyBudget - canPay);
  if (gate.shortfall > 0) {
    blocked = true;
    gate.lines.push('再开一家要 ' + brandMoney(BRAND_PARAMS.copyBudget) + '，这个牌子的账上还能花 ' + brandMoney(available)
      + '、集团现金 ' + brandMoney(brandCash()) + '，还差 ' + brandMoney(gate.shortfall) + '，等账上有钱再开。');
  }
  gate.ok = !blocked;
  if (gate.ok) {
    gate.lines.push('已开的 ' + stores.length + ' 家店站稳了（平均健康 ' + gate.health + '、评分 ' + gate.rating + '），可以再开一家。');
  }
  return gate;
}
function brandCopyMgr(b, seq) {
  var busy = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.mgr) busy[s.mgr] = true;
    });
  } catch (e) {}
  for (var i = 0; i < BRAND_MGR_POOL.length; i++) if (!busy[BRAND_MGR_POOL[i]]) return BRAND_MGR_POOL[i];
  return BRAND_MGR_POOL[Math.floor(brandHash01(b.id + '|mgr|' + seq) * BRAND_MGR_POOL.length) % BRAND_MGR_POOL.length];
}
function brandCopyHomeCity(b, stores) {
  /* 自有牌子以首店城市为家；收购牌子以接手门店最多的城市为家（v2.24） */
  if (b.firstStore && b.firstStore.city && brandSiteCities()[b.firstStore.city]) return b.firstStore.city;
  var count = {}, best = null;
  (stores || []).forEach(function (s) {
    if (s.city && brandSiteCities()[s.city]) { count[s.city] = (count[s.city] || 0) + 1; if (!best || count[s.city] > count[best]) best = s.city; }
  });
  return best || brandFirstStoreCity(b);
}
function brandCopySites(brandId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return [];
  var stores0 = brandStores(b.id);
  var baseOk = b.source === 'acquired' ? stores0.length >= 1
    : (b.firstStore && (b.firstStore.status === '已开业' || b.firstStore.status === '已关店') && stores0.length >= 1);
  if (!baseOk) return [];
  var stores = stores0;
  var seq = stores.length + 1; /* 这是第几家，点位随之换一组，同一轮每次看同一组 */
  var homeCity = brandCopyHomeCity(b, stores);
  var cities = brandSiteCities();
  var otherCities = Object.keys(cities).filter(function (c) { return c !== homeCity; });
  otherCities.sort(function (x, y) {
    return brandHash01(b.id + '|copycity|' + seq + '|' + x) - brandHash01(b.id + '|copycity|' + seq + '|' + y);
  });
  var awayCity = otherCities[0] || homeCity;
  var brandZones = {};
  stores.forEach(function (s) { if (s.city && s.zone) brandZones[s.city + '|' + s.zone] = true; });
  var occupied = {};
  try {
    ((GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []).forEach(function (s) {
      if (s && s.city && s.zone) occupied[s.city + '|' + s.zone] = true;
    });
  } catch (e) {}
  function pickZones(city, n) {
    var zones = (cities[city] || []).slice();
    zones.sort(function (x, y) {
      return brandHash01(b.id + '|copy|' + seq + '|' + city + '|' + x) - brandHash01(b.id + '|copy|' + seq + '|' + city + '|' + y);
    });
    var picked = zones.filter(function (z) { return !brandZones[city + '|' + z] && !occupied[city + '|' + z]; }).slice(0, n);
    if (picked.length < n) {
      zones.forEach(function (z) {
        if (picked.length < n && !brandZones[city + '|' + z] && picked.indexOf(z) < 0) picked.push(z);
      });
    }
    return picked.map(function (z) { return { city: city, zone: z }; });
  }
  var spots = pickZones(homeCity, 2).concat(pickZones(awayCity, 1));
  if (spots.length < BRAND_PARAMS.copySiteCount) {
    pickZones(homeCity, BRAND_PARAMS.copySiteCount).forEach(function (s) {
      if (spots.length < BRAND_PARAMS.copySiteCount && !spots.some(function (x) { return x.city === s.city && x.zone === s.zone; })) spots.push(s);
    });
  }
  var areaBase = BRAND_PARAMS.firstStoreAreaBase[b.kind] || 120;
  var mgr = brandCopyMgr(b, seq);
  var sites = spots.slice(0, BRAND_PARAMS.copySiteCount).map(function (spot) {
    var h1 = brandHash01(b.id + '|copy|' + seq + '|' + spot.city + '|' + spot.zone + '|area');
    var h2 = brandHash01(b.id + '|copy|' + seq + '|' + spot.city + '|' + spot.zone + '|score');
    var area = areaBase + (Math.floor(h1 * 3) - 1) * 10;
    var score = 72 + Math.floor(h2 * 20);
    var health = 82 + Math.round((score - 72) * 10 / 19);
    var seats = brandClamp(Math.round(area * 0.45), 24, 90);
    var staff = brandClamp(Math.round(area / 10), 8, 14);
    var rentMonthly = area * BRAND_PARAMS.rentPerSqm;
    var deposit = rentMonthly * BRAND_PARAMS.firstStoreDepositMonths;
    var prep = BRAND_PARAMS.copyBudget - BRAND_PARAMS.firstStoreFitOut - BRAND_PARAMS.firstStoreEquipment - deposit;
    return {
      siteId: spot.city + '|' + spot.zone, city: spot.city, zone: spot.zone, area: area, seats: seats,
      staff: staff, mgr: mgr, score: score, health: health,
      rentMonthly: rentMonthly, deposit: deposit,
      fitOut: BRAND_PARAMS.firstStoreFitOut, equipment: BRAND_PARAMS.firstStoreEquipment,
      prep: prep, totalCost: BRAND_PARAMS.copyBudget, seq: seq,
      expectedFlow: Math.round(seats * 4.5 * (0.6 + health / 100 * 0.6)),
    };
  });
  sites.sort(function (x, y) { return y.score - x.score; });
  return sites;
}
/* openCopyStore(brandId, siteId)：选定点位再开一家，真花钱真并入。
 * 同一个点位重复点返回 already 不重复开不重复扣；门槛没到、
 * 假点位、钱不够、等负责人、钱停住，全部拒绝且零副作用。 */
function brandOpenCopyStore(brandId, siteId) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (siteId) {
    var doneRec = null;
    brandCopyRecords(b).forEach(function (r) { if (r && r.siteId === siteId) doneRec = r; });
    if (doneRec) {
      return { ok: true, brand: b, copyStore: doneRec, store: brandStoreById(doneRec.storeId), already: true };
    }
  }
  var gate = brandCopyGate(brandId);
  if (!gate.ok) return { ok: false, reason: gate.lines.join(''), gate: gate };
  var sites = brandCopySites(brandId);
  var site = null;
  for (var i = 0; i < sites.length; i++) if (sites[i].siteId === siteId) { site = sites[i]; break; }
  if (!site && (siteId == null || siteId === '')) site = sites[0] || null;
  if (!site) return { ok: false, reason: '这个点位现在选不了，重新挑一个能选的点位。', gate: gate };
  var total = site.totalCost;
  var available = brandBudgetView(b).available;
  var fromBrandAccount = Math.min(total, available);
  var fromCash = total - fromBrandAccount;
  if (fromCash > 0 && brandCash() < fromCash) {
    return { ok: false, reason: '再开一家要花 ' + brandMoney(total) + '，这个牌子的账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。先缓一缓，等账上有钱再开。', gate: gate };
  }
  var list = [];
  try { list = (GAME && GAME.state && GAME.state.stores && GAME.state.stores.list) || []; } catch (e) { list = []; }
  var maxId = 0;
  list.forEach(function (s) { if (s && typeof s.id === 'number' && s.id > maxId) maxId = s.id; });
  var storeId = maxId + 1;
  var storeName = b.name + '·' + site.zone + '店';
  var nameSeq = 2;
  while (list.some(function (s) { return s && s.name === storeName; })) {
    storeName = b.name + '·' + site.zone + nameSeq + '店';
    nameSeq++;
  }
  var coord = brandSiteCoord(site.city, storeId);
  var ticket = 33;
  try { if (typeof SIM !== 'undefined' && SIM && SIM.AVG_TICKET) ticket = SIM.AVG_TICKET; } catch (e) {}
  var revenue = Math.round(site.expectedFlow * ticket);
  var day = brandDay();
  var store = {
    id: storeId, name: storeName, city: site.city, zone: site.zone, kind: b.kind,
    brandId: b.id, revenue: revenue, profit: Math.round(revenue * 0.1), rating: 4.3,
    staff: site.staff, status: '营业中', lat: coord[0], lng: coord[1],
    mgr: site.mgr, area: site.area, seats: site.seats, open: brandOpenDateText(),
    lease: '2030 年后', health: site.health, cert: '齐全',
    rentMonthly: site.rentMonthly, siteScore: site.score, openDay: day,
  };
  if (fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(fromCash, '「' + b.name + '」再开一家补款'); } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。', gate: gate };
    /* 现金补的这部分记批额到账，品牌账的账面跟真花的钱对得上 */
    b.budget.approved += fromCash;
    b.budget.funded += fromCash;
    brandLedgerPush(b, { type: '再开一家补款到账', amount: fromCash, fromCash: fromCash, why: '集团现金补给「' + b.name + '」再开一家' });
  }
  var lines = [
    { type: '再开一家装修', amount: site.fitOut, why: '「' + b.name + '」第 ' + site.seq + ' 家店装修（' + site.city + '·' + site.zone + '）' },
    { type: '再开一家设备', amount: site.equipment, why: '「' + b.name + '」第 ' + site.seq + ' 家店设备首批' },
    { type: '再开一家押金', amount: site.deposit, why: '「' + b.name + '」第 ' + site.seq + ' 家店押金（月租 ' + brandMoney(site.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）' },
    { type: '再开一家开业准备', amount: site.prep, why: '「' + b.name + '」第 ' + site.seq + ' 家店首批物料、招聘培训与开业活动' },
  ];
  var brandLeft = fromBrandAccount;
  lines.forEach(function (ln) {
    var fb = Math.min(ln.amount, brandLeft);
    brandLeft -= fb;
    b.budget.spent += ln.amount;
    brandLedgerPush(b, { type: ln.type, amount: ln.amount, fromBrandAccount: fb, fromCash: ln.amount - fb, why: ln.why });
  });
  /* 这笔开店钱是老板拍板花的，批额上限抬到盖住它，不误触发停钱 */
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  var frozenNow = brandFreezeCheck(b);
  var added = null;
  try { if (GAME && GAME.mut && GAME.mut.stores && GAME.mut.stores.add) added = GAME.mut.stores.add(store); } catch (e) { added = null; }
  if (!added) {
    try {
      GAME.state.stores.list.push(store);
      GAME.state.stores.total++;
      if (store.city === '广州') GAME.state.stores.gz++;
      else if (GAME.state.stores.byCity) GAME.state.stores.byCity[store.city] = (GAME.state.stores.byCity[store.city] || 0) + 1;
      added = store;
    } catch (e) { added = store; }
  }
  if (b.storeIds.indexOf(store.id) < 0) b.storeIds.push(store.id);
  if (!Array.isArray(b.copyStores)) b.copyStores = [];
  var rec = {
    seq: site.seq, storeId: store.id, siteId: site.siteId, city: site.city, zone: site.zone,
    area: site.area, seats: site.seats, staff: site.staff, mgr: site.mgr,
    rentMonthly: site.rentMonthly, deposit: site.deposit, score: site.score,
    expectedFlow: site.expectedFlow, totalCost: total,
    fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    openDay: day, openDate: store.open,
  };
  b.copyStores.push(rec);
  var count = brandStores(b.id).length;
  b.stage = count >= BRAND_PARAMS.copyScaleStores ? 'scale' : 'replicate';
  b.canPromote = false; b.awaitingVerdict = false;
  try { if (typeof emp3EnsureStore === 'function') emp3EnsureStore(store); } catch (e) {}
  try { if (typeof custSeedNewStores === 'function') custSeedNewStores(); } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」第 ' + site.seq + ' 家店在' + site.city + '·' + site.zone + '开业了，店长' + site.mgr + '带 ' + site.staff + ' 个人，这个牌子现在 ' + count + ' 家店。');
  return {
    ok: true, brand: b, copyStore: rec, store: store, site: site, storeCount: count,
    totalCost: total, fromBrandAccount: fromBrandAccount, fromCash: fromCash,
    available: brandBudgetView(b).available, frozen: frozenNow,
  };
}


/* ================= 复制店达标 / 关差店回炉 / 整改再战（v2.24） =================
 * 达标口径与复制门槛同线：健康 ≥70、评分 ≥4.0，另加不亏损
 * （profit 有数时看 profit，没数时看日营收为正）。达标率现算，
 * 不另存一份。连续不达标天数记在品牌 storeWatch（随存档走），
 * 日推进逐日累计、达标了清零；快进多天按当下状态补齐天数。 */
function brandStoreOk(store) {
  if (!store) return false;
  var health = (typeof store.health === 'number') ? store.health : 80;
  var rating = (typeof store.rating === 'number') ? store.rating : 4.2;
  var moneyOk = (typeof store.profit === 'number') ? store.profit >= 0 : (store.revenue || 0) > 0;
  return health >= BRAND_PARAMS.copyMinHealth && rating >= BRAND_PARAMS.copyMinRating && moneyOk;
}
function brandStoreSevere(store) {
  var health = (store && typeof store.health === 'number') ? store.health : 80;
  var rating = (store && typeof store.rating === 'number') ? store.rating : 4.2;
  return health < BRAND_PARAMS.closeSevereHealth || rating < BRAND_PARAMS.closeSevereRating;
}
function brandWatchOf(b, storeId) {
  if (!b.storeWatch || typeof b.storeWatch !== 'object') b.storeWatch = {};
  return b.storeWatch[String(storeId)] || null;
}
function brandStoreReport(brandId) {
  var b = brandById(brandId);
  var rep = { brandId: brandId, total: 0, okCount: 0, rate: null, stores: [], lines: [] };
  if (!b || b.id === 'main') return rep;
  var stores = brandStores(b.id);
  rep.total = stores.length;
  stores.forEach(function (st) {
    var ok = brandStoreOk(st);
    if (ok) rep.okCount++;
    var w = brandWatchOf(b, st.id);
    var badDays = ok ? 0 : (w && typeof w.badDays === 'number' && w.badDays > 0 ? w.badDays : 1);
    var severe = !ok && brandStoreSevere(st);
    var rectifying = !!(w && w.rectify && typeof w.rectify.dueDay === 'number');
    rep.stores.push({
      storeId: st.id, name: st.name, city: st.city, zone: st.zone,
      health: (typeof st.health === 'number') ? st.health : 80,
      rating: (typeof st.rating === 'number') ? st.rating : 4.2,
      revenue: st.revenue || 0, profit: (typeof st.profit === 'number') ? st.profit : null,
      staff: st.staff || 0, ok: ok, badDays: badDays, severe: severe,
      rectifying: rectifying, rectifyDueDay: rectifying ? w.rectify.dueDay : null,
      rectifyCount: (w && w.rectifyCount) || 0,
      longBad: !ok && (badDays >= BRAND_PARAMS.closeBadDays || severe),
    });
  });
  rep.rate = rep.total ? Math.round(rep.okCount / rep.total * 100) : null;
  if (rep.total) rep.lines.push('已开的 ' + rep.total + ' 家店里达标 ' + rep.okCount + ' 家（' + rep.rate + '%，健康到 ' + BRAND_PARAMS.copyMinHealth + '、评分到 ' + BRAND_PARAMS.copyMinRating.toFixed(1) + '、不亏损算达标）。');
  rep.stores.forEach(function (r) {
    if (r.ok) return;
    rep.lines.push(r.name + '没达标：健康 ' + r.health + '、评分 ' + r.rating + (r.profit != null && r.profit < 0 ? '、还在亏损' : '')
      + (r.rectifying ? '，正在整改，到第 ' + r.rectifyDueDay + ' 天见分晓。'
        : r.severe ? '，已经很差了，不用再等。'
        : r.longBad ? '，已经连续 ' + r.badDays + ' 天没达标。'
        : '，连续 ' + r.badDays + ' 天没达标，满 ' + BRAND_PARAMS.closeBadDays + ' 天还这样就能关店回炉。'));
  });
  return rep;
}
/* 日推进：整改到期落改善、连续不达标天数累计。同一天重复推进不重记。 */
function brandStoreDayTick(b, day) {
  if (!b || b.id === 'main' || b.stage === 'closed' || b.stage === 'shelved') return;
  if (!b.storeWatch || typeof b.storeWatch !== 'object') b.storeWatch = {};
  brandStores(b.id).forEach(function (st) {
    var key = String(st.id);
    var w = b.storeWatch[key];
    if (!w) { w = { badDays: 0, lastDay: null, rectify: null, rectifyCount: 0 }; b.storeWatch[key] = w; }
    if (w.rectify && day >= w.rectify.dueDay) {
      var gainH = w.rectify.gainHealth, gainR = w.rectify.gainRating;
      var newHealth = brandClamp(Math.round(((typeof st.health === 'number') ? st.health : 80) + gainH), 0, 95);
      try {
        if (GAME && GAME.mut && GAME.mut.stores && GAME.mut.stores.setHealth) GAME.mut.stores.setHealth(st.id, newHealth);
        else st.health = newHealth;
      } catch (e) { st.health = newHealth; }
      st.rating = Math.min(4.8, +(((typeof st.rating === 'number') ? st.rating : 4.2) + gainR).toFixed(1));
      var doneSeq = w.rectify.seq;
      w.rectify = null;
      brandFeed('「' + b.name + '」' + st.name + '整改完了：健康回到 ' + st.health + '、评分 ' + st.rating + (brandStoreOk(st) ? '，达标了，接着好好开。' : '，还是没达标，老板得再拿主意。'));
      w.lastRectifyDoneDay = day; w.lastRectifySeq = doneSeq;
    }
    if (w.lastDay == null) {
      w.badDays = brandStoreOk(st) ? 0 : 1;
      w.lastDay = day;
    } else if (day > w.lastDay) {
      if (brandStoreOk(st)) w.badDays = 0;
      else w.badDays = (w.badDays || 0) + (day - w.lastDay);
      w.lastDay = day;
    }
  });
}
function brandStoreRentMonthly(store) {
  if (store && typeof store.rentMonthly === 'number' && store.rentMonthly > 0) return store.rentMonthly;
  if (store && typeof store.area === 'number' && store.area > 0) return store.area * BRAND_PARAMS.rentPerSqm;
  return 120 * BRAND_PARAMS.rentPerSqm;
}
/* 关店预检（纯读）：能不能关、要花多少、员工去哪，都给数。 */
function brandClosePreview(brandId, storeId) {
  var b = brandById(brandId);
  var pv = { ok: false, reasons: [] };
  if (!b || b.id === 'main') { pv.reasons.push('没找到这个牌子。'); return pv; }
  var stores = brandStores(b.id);
  var store = null;
  stores.forEach(function (x) { if (String(x.id) === String(storeId)) store = x; });
  if (!store) { pv.reasons.push('这家店不在这个牌子名下，关不了。'); return pv; }
  pv.store = store; pv.storeCount = stores.length;
  var row = null;
  brandStoreReport(brandId).stores.forEach(function (r) { if (String(r.storeId) === String(storeId)) row = r; });
  pv.row = row;
  if (b.stage === 'closed' || b.stage === 'shelved') pv.reasons.push('这个牌子已经收起来了。');
  if (b.stage === 'watch' || !brandHeadActive(b)) pv.reasons.push('负责人还没到任，关店是大事，等负责人定下来再拍板。');
  if (b.frozen) pv.reasons.push('这个牌子的钱先停住了，等评审结论再关店。');
  if (stores.length < 2) pv.reasons.push('这是这个牌子唯一一家店，关了牌子就没店了；真不行先整改再战。');
  if (row && row.ok) pv.reasons.push(store.name + '现在是达标的，关达标的店不划算。');
  if (row && !row.ok && !row.longBad) pv.reasons.push(store.name + '连续 ' + row.badDays + ' 天没达标，还没满 ' + BRAND_PARAMS.closeBadDays + ' 天，先整改或再看几天。');
  if (row && row.rectifying) pv.reasons.push(store.name + '正在整改，到第 ' + row.rectifyDueDay + ' 天见分晓，先等结果。');
  var rent = brandStoreRentMonthly(store);
  pv.rentMonthly = rent;
  pv.penalty = rent * BRAND_PARAMS.closePenaltyMonths;
  pv.staff = store.staff || 0;
  pv.severance = pv.staff * BRAND_PARAMS.closeSeverWage;
  var ageDays = (typeof store.openDay === 'number') ? Math.max(0, brandDay() - store.openDay)
    : (typeof b.bornDay === 'number' ? Math.max(0, brandDay() - b.bornDay) : 365);
  var factor = Math.max(0.3, 1 - Math.floor(ageDays / 365) * 0.25);
  pv.recovery = Math.round(BRAND_PARAMS.closeRecoveryBase * factor / 100) * 100;
  pv.gross = pv.penalty + pv.severance;
  pv.netCost = pv.gross - pv.recovery;
  pv.transferred = Math.ceil(pv.staff / 2);
  pv.released = pv.staff - pv.transferred;
  var available = brandBudgetView(b).available;
  pv.available = available;
  pv.fromBrandAccount = Math.min(pv.gross, available);
  pv.fromCash = pv.gross - pv.fromBrandAccount;
  pv.shortfall = Math.max(0, pv.fromCash - brandCash());
  if (pv.shortfall > 0) pv.reasons.push('关这家店要先付 ' + brandMoney(pv.gross) + '，这个牌子的账上还能花 ' + brandMoney(available) + '、集团现金 ' + brandMoney(brandCash()) + '，还差 ' + brandMoney(pv.shortfall) + '，等账上有钱再关。');
  pv.ok = pv.reasons.length === 0;
  return pv;
}
/* closeStore(brandId, storeId)：关差店回炉。预检不过零副作用；
 * 钱品牌账先出、差额现金补并记批额到账，设备回收进品牌账；
 * 员工一半转同牌子其他店、其余协商解除；门店真实退出经营。 */
function brandCloseStore(brandId, storeId) {
  var pv = brandClosePreview(brandId, storeId);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), preview: pv };
  var b = brandById(brandId);
  var store = pv.store;
  var day = brandDay();
  if (pv.fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(pv.fromCash, '「' + b.name + '」关店处置补款'); } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。', preview: pv };
    b.budget.approved += pv.fromCash;
    b.budget.funded += pv.fromCash;
    brandLedgerPush(b, { type: '关店补款到账', amount: pv.fromCash, fromCash: pv.fromCash, why: '集团现金补给「' + b.name + '」关店处置' });
  }
  var brandLeft = pv.fromBrandAccount;
  [{ type: '关店违约金', amount: pv.penalty, why: store.name + '提前解约违约金（月租 ' + brandMoney(pv.rentMonthly) + ' × ' + BRAND_PARAMS.closePenaltyMonths + ' 个月，押金不退）' },
   { type: '关店员工安置', amount: pv.severance, why: store.name + pv.staff + ' 名员工安置（' + pv.transferred + ' 人转同牌子其他店、' + pv.released + ' 人协商解除）' }].forEach(function (ln) {
    var fb = Math.min(ln.amount, brandLeft);
    brandLeft -= fb;
    b.budget.spent += ln.amount;
    brandLedgerPush(b, { type: ln.type, amount: ln.amount, fromBrandAccount: fb, fromCash: ln.amount - fb, why: ln.why });
  });
  b.budget.spent -= pv.recovery;
  brandLedgerPush(b, { type: '关店设备回收', amount: -pv.recovery, why: store.name + '设备回收进这个牌子的账' });
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  brandFreezeCheck(b);
  /* 员工去向：岗位个体一半转同牌子其他店，其余协商解除 */
  var others = brandStores(b.id).filter(function (x) { return String(x.id) !== String(store.id); });
  var transferred = 0, released = 0;
  try {
    var emp3 = GAME && GAME.state && GAME.state.sim2 && GAME.state.sim2.emp3;
    var staffList = (emp3 && emp3.staff && Array.isArray(emp3.staff[store.id])) ? emp3.staff[store.id] : null;
    if (staffList && others.length) {
      staffList.forEach(function (e, i) {
        if (i % 2 === 0) {
          var dest = others[transferred % others.length];
          if (!Array.isArray(emp3.staff[dest.id])) emp3.staff[dest.id] = [];
          emp3.staff[dest.id].push(e);
          dest.staff = (dest.staff || 0) + 1;
          transferred++;
        } else released++;
      });
      delete emp3.staff[store.id];
    }
  } catch (e) {}
  if (!transferred && !released) {
    transferred = pv.transferred; released = pv.released;
    if (others.length) others[0].staff = (others[0].staff || 0) + transferred;
  }
  try {
    var emps = brandEmpList();
    var seen = 0;
    emps.forEach(function (e) {
      if (e && e.storeId != null && String(e.storeId) === String(store.id)) {
        seen++;
        if (seen % 2 === 1 && others.length) e.storeId = others[0].id;
        else e.status = '离职';
      }
    });
  } catch (e) {}
  /* 门店真实退出：名单、总数、广州数、按城数一起减 */
  try {
    var list = GAME.state.stores.list;
    for (var i = list.length - 1; i >= 0; i--) if (String(list[i].id) === String(store.id)) list.splice(i, 1);
    GAME.state.stores.total = Math.max(0, (GAME.state.stores.total || 0) - 1);
    if (store.city === '广州') GAME.state.stores.gz = Math.max(0, (GAME.state.stores.gz || 0) - 1);
    else if (GAME.state.stores.byCity && GAME.state.stores.byCity[store.city]) GAME.state.stores.byCity[store.city]--;
  } catch (e) {}
  b.storeIds = (b.storeIds || []).filter(function (id) { return String(id) !== String(store.id); });
  brandCopyRecords(b).forEach(function (r) {
    if (r && String(r.storeId) === String(store.id)) { r.closedDay = day; r.closeNetCost = pv.netCost; }
  });
  if (b.firstStore && String(b.firstStore.storeId) === String(store.id)) {
    b.firstStore.status = '已关店'; b.firstStore.closedDay = day;
  }
  if (b.storeWatch) delete b.storeWatch[String(store.id)];
  if (!Array.isArray(b.closedStores)) b.closedStores = [];
  var rec = {
    storeId: store.id, name: store.name, city: store.city, zone: store.zone, closedDay: day,
    penalty: pv.penalty, severance: pv.severance, recovery: pv.recovery, netCost: pv.netCost,
    fromBrandAccount: pv.fromBrandAccount, fromCash: pv.fromCash,
    transferred: transferred, released: released,
  };
  b.closedStores.push(rec);
  var count = brandStores(b.id).length;
  if (count === 0) { b.stage = 'shelved'; b.tmStatus = 'shelved'; }
  else if (count >= BRAND_PARAMS.copyScaleStores) b.stage = 'scale';
  else if (count >= 2) b.stage = 'replicate';
  else b.stage = (b.source === 'acquired') ? 'replicate' : (b.firstStore && b.firstStore.status === '已开业' ? 'first' : 'replicate');
  try {
    var cust = GAME && GAME.state && GAME.state.customers;
    if (cust) { if (cust.mix) delete cust.mix[store.id]; if (cust.rep) delete cust.rep[store.id]; }
  } catch (e) {}
  /* 关店孤儿清理（v2.24 集成巡检）：外卖店面还挂着「营业中」会继续算曝光、
   * 配送自营骑手只跑本店会无店可跑、在途单没人做。店面下线、骑手转同
   * 牌子其他店（没有就进全市池）、配送范围撤下、在途单全额退款取消
   * （借配送取消的 refused 口径：退款+台账+释放骑手一次到位）。
   * 中央厨房路线每日按在营门店重生成，自愈，不在此处理。 */
  try {
    var plats = GAME && GAME.state && GAME.state.platforms;
    if (plats && Array.isArray(plats.storefronts)) plats.storefronts.forEach(function (f) {
      if (f && String(f.storeId) === String(store.id) && f.status === '营业中') { f.status = '已关店'; f.closedDay = day; }
    });
  } catch (e) {}
  try {
    var deliv = GAME && GAME.state && GAME.state.delivery;
    if (deliv) {
      if (Array.isArray(deliv.orders) && typeof delivCancelOrder === 'function') {
        deliv.orders.filter(function (o) {
          return o && String(o.storeId) === String(store.id)
            && ['placed', 'accepted', 'cooking', 'ready', 'dispatched', 'picked', 'delivering'].indexOf(o.state) >= 0;
        }).forEach(function (o) { try { delivCancelOrder(o.id, 'refused'); } catch (e) {} });
      }
      if (Array.isArray(deliv.riders)) deliv.riders.forEach(function (r) {
        if (r && r.provider === 'self' && String(r.storeId) === String(store.id)) r.storeId = others.length ? others[0].id : null;
      });
      if (Array.isArray(deliv.zones)) deliv.zones = deliv.zones.filter(function (z) { return !z || String(z.storeId) !== String(store.id); });
      if (deliv._foodByStore) delete deliv._foodByStore[store.id];
    }
  } catch (e) {}
  brandBump();
  brandFeed('「' + b.name + '」' + store.name + '关店回炉了：赔了违约金 ' + brandMoney(pv.penalty) + '、员工安置 ' + brandMoney(pv.severance)
    + '，设备回收 ' + brandMoney(pv.recovery) + '，' + transferred + ' 名员工转到同牌子其他店、' + released + ' 名协商解除。这个牌子现在 ' + count + ' 家店。');
  return { ok: true, brand: b, closed: rec, storeCount: count, netCost: pv.netCost, preview: pv };
}
/* 整改预检（纯读）：不达标就能整改（不用等满关店天数），达标店不花这钱。 */
function brandRectifyPreview(brandId, storeId) {
  var b = brandById(brandId);
  var pv = { ok: false, reasons: [], days: BRAND_PARAMS.rectifyDays };
  if (!b || b.id === 'main') { pv.reasons.push('没找到这个牌子。'); return pv; }
  var store = null;
  brandStores(b.id).forEach(function (x) { if (String(x.id) === String(storeId)) store = x; });
  if (!store) { pv.reasons.push('这家店不在这个牌子名下，整改不了。'); return pv; }
  pv.store = store;
  var row = null;
  brandStoreReport(brandId).stores.forEach(function (r) { if (String(r.storeId) === String(storeId)) row = r; });
  pv.row = row;
  if (b.stage === 'closed' || b.stage === 'shelved') pv.reasons.push('这个牌子已经收起来了。');
  if (b.stage === 'watch' || !brandHeadActive(b)) pv.reasons.push('负责人还没到任，整改是大事，等负责人定下来再拍板。');
  if (b.frozen) pv.reasons.push('这个牌子的钱先停住了，等评审结论再整改。');
  if (row && row.ok) pv.reasons.push(store.name + '现在是达标的，不用花整改的钱。');
  if (row && row.rectifying) pv.reasons.push(store.name + '正在整改，到第 ' + row.rectifyDueDay + ' 天见分晓。');
  var count = row ? row.rectifyCount : 0;
  pv.seq = count + 1;
  if (count >= BRAND_PARAMS.rectifyMax) pv.reasons.push(store.name + '已经整改过 ' + count + ' 回了，再花钱也不见得好，要么关店回炉，要么留着慢慢带。');
  pv.cost = count >= 1 ? BRAND_PARAMS.rectifyCost2 : BRAND_PARAMS.rectifyCost;
  var available = brandBudgetView(b).available;
  pv.available = available;
  pv.fromBrandAccount = Math.min(pv.cost, available);
  pv.fromCash = pv.cost - pv.fromBrandAccount;
  pv.shortfall = Math.max(0, pv.fromCash - brandCash());
  if (pv.shortfall > 0) pv.reasons.push('整改要花 ' + brandMoney(pv.cost) + '，这个牌子的账上还能花 ' + brandMoney(available) + '、集团现金 ' + brandMoney(brandCash()) + '，还差 ' + brandMoney(pv.shortfall) + '。');
  pv.ok = pv.reasons.length === 0;
  return pv;
}
/* rectifyStore(brandId, storeId)：真花钱、整改期 14 天、到期改善
 * 落点确定性算出（同一家店同一轮永远同一个数），负责人能力强
 * 的多回一点。预检不过零副作用，整改中重复点拒绝。 */
function brandRectifyStore(brandId, storeId) {
  var pv = brandRectifyPreview(brandId, storeId);
  if (!pv.ok) return { ok: false, reason: pv.reasons.join(''), preview: pv };
  var b = brandById(brandId);
  var store = pv.store;
  var day = brandDay();
  if (pv.fromCash > 0) {
    var paid = false;
    try { paid = GAME.mut.money.spend(pv.fromCash, '「' + b.name + '」整改补款'); } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。', preview: pv };
    b.budget.approved += pv.fromCash;
    b.budget.funded += pv.fromCash;
    brandLedgerPush(b, { type: '整改补款到账', amount: pv.fromCash, fromCash: pv.fromCash, why: '集团现金补给「' + b.name + '」整改' });
  }
  b.budget.spent += pv.cost;
  brandLedgerPush(b, { type: '整改再战', amount: pv.cost, fromBrandAccount: pv.fromBrandAccount, fromCash: pv.fromCash, why: store.name + '第 ' + pv.seq + ' 回整改：局部翻新、培训、拉客' });
  b.budget.stageCap = Math.max(b.budget.stageCap || 0, b.budget.approved, b.budget.spent);
  brandFreezeCheck(b);
  if (!b.storeWatch || typeof b.storeWatch !== 'object') b.storeWatch = {};
  var key = String(store.id);
  var w = b.storeWatch[key] || { badDays: pv.row ? pv.row.badDays : 1, lastDay: day, rectify: null, rectifyCount: 0 };
  var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
  var ability = (head && typeof head.ability === 'number') ? head.ability : 65;
  var gainHealth = 12 + Math.floor(brandHash01(b.id + '|' + store.id + '|rectify|' + pv.seq) * 7) + (ability >= 75 ? 3 : 0);
  var gainRating = +(0.2 + brandHash01(b.id + '|' + store.id + '|rectifyR|' + pv.seq) * 0.2).toFixed(1);
  w.rectify = { startDay: day, dueDay: day + BRAND_PARAMS.rectifyDays, cost: pv.cost, seq: pv.seq, gainHealth: gainHealth, gainRating: gainRating };
  w.rectifyCount = pv.seq;
  if (w.lastDay == null) w.lastDay = day;
  b.storeWatch[key] = w;
  brandBump();
  brandFeed('「' + b.name + '」' + store.name + '开始整改，花了 ' + brandMoney(pv.cost) + '，' + BRAND_PARAMS.rectifyDays + ' 天后见分晓。');
  return { ok: true, brand: b, store: store, cost: pv.cost, seq: pv.seq, dueDay: w.rectify.dueDay, fromBrandAccount: pv.fromBrandAccount, fromCash: pv.fromCash, preview: pv };
}

/* ================= 批钱与花钱（品牌账真账） ================= */
/* allocateBudget(brandId, amount, stage, opts)：批一笔钱到这个牌子的账上。
 * 默认真扣集团现金；opts.fromApproval=true 时审批执行已经扣过现金，
 * 这里只入账不双扣。预检不过一分不动。 */
function brandAllocateBudget(brandId, amount, stage, opts) {
  if (stage && typeof stage === 'object') { opts = stage; stage = null; }
  opts = opts || {};
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再批。' };
  if (b.stage === 'closed' || b.stage === 'shelved') return { ok: false, reason: '「' + b.name + '」已经收起来了，不再批钱。' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '批的金额不对，先填个正数。' };
  var stg = stage || b.stage;
  if (stg === 'watch') stg = b._watchFrom || 'pilot';
  if ((b.stage === 'pilot' || (b.stage === 'watch' && (!b._watchFrom || b._watchFrom === 'pilot'))) && stg !== 'pilot') {
    return { ok: false, reason: '「' + b.name + '」还在档口试点，首店的钱要等评审通过再批。' };
  }
  var cap = BRAND_PARAMS.stageCaps[stg];
  var newCap;
  if (typeof cap === 'number') {
    if (b.budget.approved + amount > cap) {
      return { ok: false, reason: '档口试点最多批 ' + brandMoney(cap) + '，已经批了 ' + brandMoney(b.budget.approved) + '，再批就超了。' };
    }
    newCap = Math.max(b.budget.stageCap || 0, cap);
  } else {
    newCap = Math.max(b.budget.stageCap || 0, b.budget.approved + amount);
  }
  if (!opts.fromApproval) {
    if (brandCash() < amount) return { ok: false, reason: '集团账上现金不够，要批 ' + brandMoney(amount) + '，账上只有 ' + brandMoney(brandCash()) + '。' };
    var paid = false;
    try { paid = GAME.mut.money.spend(amount, opts.why || ('批给「' + b.name + '」的钱')); } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' };
  }
  b.budget.approved += amount;
  b.budget.funded += amount;
  b.budget.stageCap = newCap;
  brandLedgerPush(b, { type: '批钱到账', amount: amount, stage: stg, fromApproval: !!opts.fromApproval, why: opts.why || ('批给「' + b.name + '」的钱') });
  brandBump();
  var view = brandBudgetView(b);
  return { ok: true, brand: b, approved: view.approved, funded: view.funded, available: view.available, stageCap: view.stageCap, fromCash: opts.fromApproval ? 0 : amount };
}
/* spendBudget(brandId, amount, why)：花这个牌子的钱。
 * 先花品牌账上已经到账的，不重复扣集团现金；账上不够的差额
 * 才从集团现金补付。现金不够补差额时一分不动。
 * 花的钱超批的上限一成，钱先停住等评审。 */
function brandSpendBudget(brandId, amount, why) {
  var b = brandById(brandId);
  if (!b || b.id === 'main') return { ok: false, reason: '没找到这个牌子。' };
  if (b.frozen) return { ok: false, reason: '「' + b.name + '」的钱先停住了，等评审结论再花。' };
  amount = Math.round(+amount || 0);
  if (amount <= 0) return { ok: false, reason: '金额不对，先填个正数。' };
  var available = brandBudgetView(b).available;
  var fromBrandAccount = Math.min(amount, available);
  var fromCash = amount - fromBrandAccount;
  if (fromCash > 0) {
    if (brandCash() < fromCash) {
      return { ok: false, reason: '这个牌子账上还能花 ' + brandMoney(available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。' };
    }
    var paid = false;
    try { paid = GAME.mut.money.spend(fromCash, why || ('「' + b.name + '」的花费')); } catch (e) { paid = false; }
    if (!paid) return { ok: false, reason: '集团账上现金不够，这笔钱付不出去。' };
  }
  b.budget.spent += amount;
  brandLedgerPush(b, { type: '花费', amount: amount, fromBrandAccount: fromBrandAccount, fromCash: fromCash, why: why || ('「' + b.name + '」的花费') });
  var frozenNow = brandFreezeCheck(b);
  brandBump();
  return { ok: true, brand: b, spent: b.budget.spent, available: brandBudgetView(b).available, fromBrandAccount: fromBrandAccount, fromCash: fromCash, frozen: frozenNow };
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
  if (brandNormName(h.name) === brandNormName(brandMainName())) return { ok: false, reason: '这个招牌跟自家行无疆重名，接进来会把账和店都搅乱，换牌或关店处置吧。' };
  var st = brandState();
  var day = brandDay();
  /* 同名牌子已经在集团手里：新买的店合并进已有牌子，不再立第二个
   * 同名牌子，也不占新的牌子名额（满员时照样能合并）。停牌/收着的
   * 同名牌子借这次接手重新开张，接手观察期从今天算。 */
  var existing = null;
  st.list.forEach(function (b) { if (b && b.id !== 'main' && brandNormName(b.name) === brandNormName(h.name)) existing = b; });
  if (existing) {
    var addCount = (typeof h.storeCount === 'number') ? h.storeCount : (Array.isArray(h.storeIds) ? h.storeIds.length : 0);
    (Array.isArray(h.storeIds) ? h.storeIds : []).forEach(function (sid) {
      if (!existing.storeIds.some(function (x) { return String(x) === String(sid); })) existing.storeIds.push(sid);
      var s0 = brandStoreById(sid);
      if (s0 && !s0.brandId) s0.brandId = existing.id;
    });
    if (!existing.handover) existing.handover = { storeCount: 0, keyPeople: [], reviewNote: null, storeIds: [] };
    existing.handover.storeCount = (existing.handover.storeCount || 0) + addCount;
    existing.handover.storeIds = existing.storeIds.slice();
    (Array.isArray(h.keyPeople) ? h.keyPeople : []).forEach(function (k) {
      existing.handover.keyPeople = existing.handover.keyPeople || [];
      if (existing.handover.keyPeople.indexOf(k) < 0) existing.handover.keyPeople.push(k);
    });
    if (h.reviewNote) existing.handover.reviewNote = existing.handover.reviewNote ? existing.handover.reviewNote + '；' + h.reviewNote : h.reviewNote;
    if (existing.stage === 'closed' || existing.stage === 'shelved') { existing.stage = 'replicate'; existing.bornDay = day; }
    else if (existing.stage === 'replicate' && existing.storeIds.length + addCount >= 5 && brandPLPositive(h.recentPL)) existing.stage = 'scale';
    brandBump();
    brandFeed('又买下「' + existing.name + '」的 ' + addCount + ' 家店，并进原有牌子一起管，名下共 ' + Math.max(existing.storeIds.length, existing.handover.storeCount) + ' 家。');
    return { ok: true, brand: existing, merged: true };
  }
  if (brandActiveCount() >= BRAND_PARAMS.maxBrands) return { ok: false, reason: '集团同时在管的牌子已经满 ' + BRAND_PARAMS.maxBrands + ' 个了，这个牌子先接不进来。' };
  var id = (typeof h.brandId === 'string' && h.brandId && !brandById(h.brandId)) ? h.brandId : null;
  if (!id) { st.seq++; id = 'b' + st.seq; }
  var storeCount = (typeof h.storeCount === 'number') ? h.storeCount : (Array.isArray(h.storeIds) ? h.storeIds.length : 0);
  var stage = (storeCount >= 5 && brandPLPositive(h.recentPL)) ? 'scale' : 'replicate';
  var b = brandNormalize({
    id: id, name: h.name, kind: h.kind, source: 'acquired', stage: stage,
    headEmpId: (Array.isArray(h.keyPeople) && h.keyPeople.length) ? h.keyPeople[0] : null,
    headSinceDay: null, /* keyPeople 是接手店长姓名、不是花名册 id：不算集团负责人到任，定负责人后才有任期（v2.24） */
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
  /* 接手的店补上品牌归属（翻牌时没打 brandId 的），之后健康/评分/达标都按这个牌子算 */
  b.storeIds.forEach(function (sid) {
    var s = brandStoreById(sid);
    if (s && !s.brandId) s.brandId = b.id;
  });
  brandBump();
  brandFeed('收购来的「' + b.name + '」正式归集团管，名下 ' + storeCount + ' 家店，照集团的规矩一起管。');
  return { ok: true, brand: b };
}

/* ================= 日推进：订阅 GAME 'time' =================
 * 每项都按状态本身幂等：试点日账按 sample.day 去重、商标只转一次、
 * 首店只在筹备中转待选址。同一天重复推进、一次快进很多天都不重记。 */
function brandDayTick(day) {
  var st = brandState();
  if (typeof day !== 'number') day = brandDay();
  st._day = day;
  st.list.forEach(function (b) {
    if (b.id === 'main') return;
    /* 商标：申请满 30–60 天批下来 */
    if (b.tmStatus === 'pending' && b.tmDueDays > 0 && day - (b.tmApplyDay || day) >= b.tmDueDays) {
      b.tmStatus = 'registered';
      brandFeed('「' + b.name + '」的商标批下来了。');
    }
    /* 档口日账：已经结束的日子逐日补记 */
    brandPilotBackfill(b, day);
    /* 各店达标天数与整改到期（v2.24） */
    brandStoreDayTick(b, day);
    /* 试满了还没评 → 等评审 */
    if ((b.stage === 'pilot' || b.stage === 'watch') && b.pilot && !b.pilot.verdict && day > b.pilot.endDay) b.awaitingVerdict = true;
    /* 首店筹备到期 → 待选址开业（不自动开店） */
    if (b.firstStore && b.firstStore.status === '筹备中' && day >= b.firstStore.readyDay) {
      b.firstStore.status = '待选址开业';
      brandFeed('「' + b.name + '」首店筹备得差不多了，接下来选址开业。');
    }
    /* 负责人离任（被移出花名册 / 状态离职）→ 等新负责人到任 */
    if (b.headEmpId && b.headSinceDay != null && b.stage !== 'watch' && b.stage !== 'shelved' && b.stage !== 'closed' && !brandHeadActive(b)) {
      b._watchFrom = b.stage; b.stage = 'watch';
      brandFeed('「' + b.name + '」的负责人离任了，牌子先停一停，等新负责人到任。');
    }
  });
  brandBump();
  return st;
}

/* ================= 注册 GAME.sel / GAME.mut ================= */
function brandsInstall() {
  try {
    if (typeof GAME === 'undefined' || !GAME) return false;
    if (GAME.sel) {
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
      GAME.sel.brandBudget = function (brandId) { var b = brandById(brandId); return b ? brandBudgetView(b) : null; };
      GAME.sel.brandHeadCandidates = brandHeadCandidates;
      GAME.sel.brandFirstStoreSites = brandFirstStoreSites;
      GAME.sel.brandCopySites = brandCopySites;
      GAME.sel.brandCopyGate = brandCopyGate;
      GAME.sel.brandStoreReport = brandStoreReport;
      GAME.sel.brandClosePreview = brandClosePreview;
      GAME.sel.brandRectifyPreview = brandRectifyPreview;
    }
    if (GAME.mut) {
      if (!GAME.mut.brands) GAME.mut.brands = {};
      GAME.mut.brands.propose = brandPropose;
      GAME.mut.brands.approveSeed = brandApproveSeed;
      GAME.mut.brands.approvalRejected = brandApprovalRejected;
      GAME.mut.brands.renameCheck = brandRenameCheck;
      GAME.mut.brands.setHead = brandSetHead;
      GAME.mut.brands.headCandidates = brandHeadCandidates;
      GAME.mut.brands.startPilot = brandStartPilot;
      GAME.mut.brands.pilotRecord = brandPilotRecord;
      GAME.mut.brands.pilotVerdict = brandPilotVerdict;
      GAME.mut.brands.promoteStage = brandPromoteStage;
      GAME.mut.brands.firstStoreSites = brandFirstStoreSites;
      GAME.mut.brands.openFirstStore = brandOpenFirstStore;
      GAME.mut.brands.copySites = brandCopySites;
      GAME.mut.brands.copyGate = brandCopyGate;
      GAME.mut.brands.openCopyStore = brandOpenCopyStore;
      GAME.mut.brands.storeReport = brandStoreReport;
      GAME.mut.brands.closePreview = brandClosePreview;
      GAME.mut.brands.closeStore = brandCloseStore;
      GAME.mut.brands.rectifyPreview = brandRectifyPreview;
      GAME.mut.brands.rectifyStore = brandRectifyStore;
      GAME.mut.brands.allocateBudget = brandAllocateBudget;
      GAME.mut.brands.spendBudget = brandSpendBudget;
      GAME.mut.brands.acceptHandover = brandAcceptHandover;
      GAME.mut.brands.dayTick = brandDayTick;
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

/* ================= 界面：集团的品牌 + 品牌近况 + 做一个新牌子 =================
 * 文案只写牌子叫什么、档口在哪家店、试得怎么样、钱批了多少花了多少。 */
var brandsWizard = { kind: '茶饮', name: '', hostStoreId: null, headEmpId: null, msg: '' };
var brandsCardMsg = {}; /* 每张近况卡最近一句话，办完事重画后还留着 */
function brandsStageLabel(b) {
  /* 收购接手的牌子叫刚接手，自家开出第二家的叫多开几家 */
  if (b.stage === 'replicate' && b.source !== 'acquired') return '多开几家';
  return BRAND_STAGE_NAMES[b.stage] || b.stage;
}
function brandsToast(msg) { try { if (typeof toastMsg === 'function') toastMsg(msg); } catch (e) {} }
function brandsConfirm(text) {
  try { if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(text); } catch (e) {}
  try { if (typeof confirm === 'function') return confirm(text); } catch (e) {}
  return true;
}
function brandsStoreOptions(selectedId) {
  var stores = [];
  try { stores = (GAME.state.stores && GAME.state.stores.list) || []; } catch (e) {}
  return stores.map(function (s) {
    return '<option value="' + s.id + '"' + (String(selectedId) === String(s.id) ? ' selected' : '') + '>' + (s.name || ('门店 ' + s.id)) + '</option>';
  }).join('');
}
function brandsHeadOptions(b) {
  var cands = brandHeadCandidates(20, b ? b.id : null);
  var cur = b && b.headEmpId ? brandEmpById(b.headEmpId) : null;
  if (cur && !cands.some(function (e) { return String(e.id) === String(cur.id); })) cands.unshift(cur);
  if (!cands.length) return '<option value="">花名册里暂时没合适的人</option>';
  return cands.map(function (e) {
    var dept = brandDeptName(e);
    return '<option value="' + e.id + '"' + (b && String(b.headEmpId) === String(e.id) ? ' selected' : '') + '>' + e.name + ' · ' + (e.pos || '') + (dept ? ' · ' + dept : '') + '</option>';
  }).join('');
}
function brandsMatrixHTML() {
  var st = brandState();
  var rows = st.list.map(function (b) {
    var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
    var gate = ((b.stage === 'pilot' || b.stage === 'watch') && b.pilot) ? brandPilotGate(b) : null;
    var status = brandsStageLabel(b)
      + (b.approvalStatus === '待审批' ? ' · 等审批批' : '')
      + (b.approvalStatus === '已驳回' ? ' · 立项被驳回' : '')
      + (b.awaitingVerdict ? ' · 等评审' : '')
      + (b.frozen ? ' · 钱停住了' : '');
    var host = b.pilot ? brandStoreById(b.pilot.hostStoreId) : null;
    var storeCell = brandStoreCount(b.id) > 0 ? brandStoreCount(b.id) + ' 家'
      : host ? ('档口在' + (host.name || '自家门店')) : '还没开店';
    var moneyCell = b.budget.approved > 0 ? (brandMoney(b.budget.spent) + ' / ' + brandMoney(b.budget.approved)) : '还没批钱';
    return '<tr' + (b.awaitingVerdict || b.frozen ? ' style="color:#FF9D9D"' : '') + '><td>' + b.name + '</td><td>' + (b.kind || '—') + '</td><td>' + status + '</td>' +
      '<td class="r">' + storeCell + '</td>' +
      '<td>' + (b.id === 'main' ? '集团直管' : (head ? head.name : '还没定')) + '</td>' +
      '<td>' + (b.id === 'main' ? '—' : (b.tmStatus === 'registered' ? '商标批下来了' : b.tmStatus === 'shelved' ? '商标留着' : '商标申请中')) + '</td>' +
      '<td class="r">' + moneyCell + '</td>' +
      '<td style="font-size:12px">' + (gate ? gate.lines.join('<br>') : (b.reviewMark || '')) + '</td></tr>';
  }).join('');
  var onlyMain = st.list.length <= 1;
  return '<h4>集团的品牌</h4>' +
    (onlyMain ? '<div style="font-size:12.5px;color:var(--mut);font-weight:700;margin-bottom:8px">集团现在只有行无疆一个牌子，想做新牌子，从下面开始。</div>' : '') +
    '<table class="pl"><tr><th>品牌</th><th>做什么</th><th>现在到哪一步了</th><th class="r">门店</th><th>谁负责</th><th>商标</th><th class="r">花了多少 / 批了多少</th><th>近况</th></tr>' + rows + '</table>' +
    '<div style="font-size:12px;color:var(--mut);font-weight:700;margin-top:6px">集团同时能管的牌子最多 ' + BRAND_PARAMS.maxBrands + ' 个（含行无疆），战略数据中心的人手就这么多。</div>';
}
/* 每个新牌子一张近况卡：到哪一步了、谁负责、档口在哪、钱还剩多少，
 * 该办的事就在卡上办（开档口 / 再批一笔钱 / 定负责人 / 评审 / 筹备首店）。 */
function brandsCardHTML(b) {
  var day = brandDay();
  var head = b.headEmpId ? brandEmpById(b.headEmpId) : null;
  var view = brandBudgetView(b);
  var host = b.pilot ? brandStoreById(b.pilot.hostStoreId) : null;
  var gate = b.pilot ? brandPilotGate(b) : null;
  var lines = [];
  lines.push('谁负责：' + (head ? (head.name + (head.pos ? ' · ' + head.pos : ''))
    : (b.source === 'acquired' && typeof b.headEmpId === 'string' && b.headEmpId)
      ? (b.headEmpId + '是接手时的店长，集团负责人还没定')
      : '还没定'));
  var firstOpened = !!(b.firstStore && b.firstStore.status === '已开业');
  if (!firstOpened) lines.push(host ? ('档口在' + (host.name || '自家门店')) : '档口还没开');
  if (b.pilot) {
    lines.push('档口已经记了 ' + gate.days + ' 天账' + (b.pilot.watchUntil && day <= b.pilot.watchUntil
      ? '，多看的这几天到第 ' + b.pilot.watchUntil + ' 天'
      : (gate.ready ? '' : '，还差 ' + Math.max(0, BRAND_PARAMS.pilotDays - gate.days) + ' 天试满')));
    gate.lines.forEach(function (l) { lines.push(l); });
    var shortDays = b.pilot.samples.filter(function (s) { return s.shortfall > 0; }).length;
    if (shortDays) lines.push('有 ' + shortDays + ' 天食材钱没付够，账上钱紧。');
  }
  lines.push('钱：批了 ' + brandMoney(view.approved) + '，到账 ' + brandMoney(view.funded) + '，花了 ' + brandMoney(view.spent) + '，还能花 ' + brandMoney(view.available));
  if (b.firstStore) {
    if (b.firstStore.status === '已开业') {
      var fs = b.firstStore;
      lines.push('首店在' + fs.city + '·' + fs.zone + '，' + brandDateText(fs.openDay) + '开业，' + fs.area + '㎡ / ' + fs.seats + ' 个座位，月租 ' + brandMoney(fs.rentMonthly) + '，店长' + fs.mgr + '带 ' + fs.staff + ' 个人。');
    } else if (b.firstStore.status === '待选址开业') {
      lines.push('首店筹备好了，接下来选址开业。筹备金 ' + brandMoney(b.firstStore.budget) + ' 已经在这个牌子的账上，开业时花在这家店上。');
      brandFirstStoreSites(b.id).forEach(function (s) {
        lines.push('能选的点位：' + s.city + '·' + s.zone + '，' + s.area + '㎡，月租 ' + brandMoney(s.rentMonthly) + '，评分 ' + s.score + '，预计一天约 ' + s.expectedFlow + ' 位客人，店里 ' + s.staff + ' 个人。');
      });
    } else {
      lines.push('首店筹备中，批了 ' + brandMoney(b.firstStore.budget) + '，到第 ' + b.firstStore.readyDay + ' 天能定下来在哪儿开。');
    }
  } else if (b.stage === 'first') {
    lines.push('独立首店正在筹备。');
  }
  var isAcquired = b.source === 'acquired';
  var copyGate = (firstOpened || isAcquired) ? brandCopyGate(b.id) : null;
  if (isAcquired && b.handover) {
    lines.push('收购接手的牌子，接手时 ' + (b.handover.storeCount || 0) + ' 家店' + (b.handover.positioning ? '，' + b.handover.positioning : '') + '。');
  }
  if (firstOpened || isAcquired) {
    brandCopyRecords(b).forEach(function (r) {
      lines.push('第 ' + r.seq + ' 家店在' + r.city + '·' + r.zone + '，' + brandDateText(r.openDay) + '开业，' + r.area + '㎡ / ' + r.seats + ' 个座位，月租 ' + brandMoney(r.rentMonthly) + '，店长' + r.mgr + '带 ' + r.staff + ' 个人。');
    });
    lines.push('这个牌子现在 ' + copyGate.storeCount + ' 家店。');
    var report = brandStoreReport(b.id);
    report.lines.forEach(function (l) { lines.push(l); });
    (b.closedStores || []).forEach(function (r) {
      lines.push(r.name + '已经关店回炉，净花了 ' + brandMoney(r.netCost) + '，' + r.transferred + ' 名员工转到同牌子其他店、' + r.released + ' 名协商解除。');
    });
    copyGate.lines.forEach(function (l) { lines.push(l); });
    if (copyGate.ok) {
      brandCopySites(b.id).forEach(function (s) {
        lines.push('能选的点位：' + s.city + '·' + s.zone + '，' + s.area + '㎡，月租 ' + brandMoney(s.rentMonthly) + '，评分 ' + s.score + '，预计一天约 ' + s.expectedFlow + ' 位客人，店里 ' + s.staff + ' 个人。');
      });
    }
  }
  if (b.frozen) lines.push(b.reviewMark || '花的钱超了批的上限，钱先停住了，等评审。');
  var controls = '';
  var dead = (b.stage === 'shelved' || b.stage === 'closed');
  if (b.approvalStatus === '待审批') {
    controls += '<div style="font-size:12.5px;font-weight:800;color:#F5C86B">立项已经报上去了，去审批中心批。批下来执行付款后，钱就到这个牌子的账上。</div>';
  } else if (b.approvalStatus === '已驳回') {
    controls += '<div style="font-size:12.5px;font-weight:800;color:#FF9D9D">立项被驳回了，这个牌子先放着。</div>';
  } else if (dead) {
    controls += '<div style="font-size:12.5px;font-weight:800;color:var(--mut)">' + (b.stage === 'closed' ? '这个牌子已经停了。' : '牌子先收着，商标留着，以后想做再说。') + '</div>';
  } else {
    var btn = function (act, label, red) {
      return '<button class="actBtn' + (red ? ' red' : '') + '" data-brand-act="' + act + '" data-brand-id="' + b.id + '">' + label + '</button>';
    };
    if (!b.pilot && b.stage === 'pilot') {
      controls += '<span style="font-size:12.5px;font-weight:800">档口开在哪家店</span><select data-brand-host="' + b.id + '">' + brandsStoreOptions(b.pilotHostStoreId) + '</select>' + btn('start', '开档口');
    }
    var readyVerdict = b.pilot && !b.pilot.verdict && gate && gate.ready && !(b.pilot.watchUntil && day <= b.pilot.watchUntil);
    if (readyVerdict && gate.pass) {
      controls += btn('verdict-pass', '开独立首店');
    } else if (readyVerdict && !gate.pass) {
      if ((b.pilot.watchCount || 0) < BRAND_PARAMS.pilotWatchMax) controls += btn('verdict-watch', '再观察' + BRAND_PARAMS.pilotWatchDays + '天');
      if (b.pilotRetries < BRAND_PARAMS.pilotRetries) {
        controls += '<select data-brand-host="' + b.id + '">' + brandsStoreOptions(b.pilot.hostStoreId) + '</select>' + btn('verdict-retry', '换一家店再试');
      }
      controls += btn('verdict-shelve', '牌子先收着', true);
    }
    if (b.canPromote) {
      controls += btn('promote', '批 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + ' 筹备首店');
    }
    if (b.firstStore && b.firstStore.status === '待选址开业') {
      var siteOpts = brandFirstStoreSites(b.id).map(function (s) {
        return '<option value="' + s.siteId + '">' + s.city + '·' + s.zone + ' · ' + s.area + '㎡ · 月租 ' + brandMoney(s.rentMonthly) + ' · 评分 ' + s.score + '</option>';
      }).join('');
      controls += '<span style="font-size:12.5px;font-weight:800">首店开在哪儿</span><select data-brand-site="' + b.id + '">' + siteOpts + '</select>' + btn('open-first', '选址开业');
    }
    if (copyGate && copyGate.ok) {
      var copyOpts = brandCopySites(b.id).map(function (s) {
        return '<option value="' + s.siteId + '">' + s.city + '·' + s.zone + ' · ' + s.area + '㎡ · 月租 ' + brandMoney(s.rentMonthly) + ' · 评分 ' + s.score + '</option>';
      }).join('');
      controls += '<span style="font-size:12.5px;font-weight:800">第 ' + (copyGate.storeCount + 1) + ' 家开在哪儿</span>'
        + '<select data-brand-copy-site="' + b.id + '" style="min-height:44px">' + copyOpts + '</select>'
        + '<button class="actBtn" data-brand-act="open-copy" data-brand-id="' + b.id + '" style="min-height:44px;padding:10px 18px">再开一家</button>';
    }
    if (firstOpened || isAcquired) {
      brandStoreReport(b.id).stores.forEach(function (r) {
        if (r.ok || r.rectifying) return;
        var rp = brandRectifyPreview(b.id, r.storeId);
        if (rp.ok) controls += '<button class="actBtn" data-brand-act="rectify-store" data-brand-id="' + b.id + '" data-brand-store="' + r.storeId + '" style="min-height:44px;padding:10px 18px">整改' + r.name + '</button>';
        var cp = brandClosePreview(b.id, r.storeId);
        if (cp.ok) controls += '<button class="actBtn red" data-brand-act="close-store" data-brand-id="' + b.id + '" data-brand-store="' + r.storeId + '" style="min-height:44px;padding:10px 18px">关店回炉' + r.name + '</button>';
      });
    }
    if (!b.frozen) {
      var remainCap = (b.stage === 'pilot' || (b.stage === 'watch' && (!b._watchFrom || b._watchFrom === 'pilot'))) ? Math.max(0, BRAND_PARAMS.stageCaps.pilot - view.approved) : 50000;
      controls += '<input type="number" min="1" step="1000" value="' + (remainCap > 0 ? remainCap : 10000) + '" data-brand-amount="' + b.id + '" style="width:110px">' + btn('allocate', '再批一笔钱');
      if (remainCap <= 0) controls += '<span style="font-size:12px;color:var(--mut);font-weight:800">档口试点最多批 ' + brandMoney(BRAND_PARAMS.stageCaps.pilot) + '，已经批满了</span>';
    }
    controls += '<select data-brand-head="' + b.id + '">' + brandsHeadOptions(b) + '</select>' + btn('head', head ? '换负责人' : '定负责人');
  }
  var msg = brandsCardMsg[b.id] || '';
  return '<div class="miniCard glass" style="margin-top:10px"><h4>' + b.name + ' · ' + (b.kind || '') + ' · ' + brandsStageLabel(b)
    + (b.awaitingVerdict ? ' · 等评审' : '') + (b.frozen ? ' · 钱停住了' : '') + '</h4>'
    + '<div style="font-size:12.5px;font-weight:700;line-height:1.8">' + lines.join('<br>') + '</div>'
    + '<div style="display:flex;gap:8px;align-items:center;flex-wrap:wrap;margin-top:8px">' + controls + '</div>'
    + '<div data-brand-msg="' + b.id + '" style="font-size:12.5px;font-weight:800;margin-top:6px">' + msg + '</div></div>';
}
function brandsCardsHTML() {
  var list = brandState().list.filter(function (b) { return b.id !== 'main'; });
  if (!list.length) return '';
  return '<h4 style="margin-top:14px">品牌近况</h4>' + list.map(brandsCardHTML).join('');
}
function brandsWizardHTML() {
  var kinds = BRAND_KIND_POOL.map(function (r) { return '<option' + (brandsWizard.kind === r.kind ? ' selected' : '') + '>' + r.kind + '</option>'; }).join('');
  var names = (BRAND_NAME_POOL[brandsWizard.kind] || []).map(function (n) { return '<option' + (brandsWizard.name === n ? ' selected' : '') + '>' + n + '</option>'; }).join('');
  var hosts = brandsStoreOptions(brandsWizard.hostStoreId);
  var cands = brandHeadCandidates(20);
  var heads = cands.length ? cands.map(function (e) {
    var dept = brandDeptName(e);
    return '<option value="' + e.id + '"' + (String(brandsWizard.headEmpId) === String(e.id) ? ' selected' : '') + '>' + e.name + ' · ' + (e.pos || '') + (dept ? ' · ' + dept : '') + '</option>';
  }).join('') : '<option value="">花名册里暂时没合适的人</option>';
  var row = brandKindRow(brandsWizard.kind);
  return '<h4 style="margin-top:14px">做一个新牌子</h4>' +
    '<div class="formGrid"><div><label>先选做什么</label><select id="bwKind">' + kinds + '</select></div>' +
    '<div><label>挑个名字（选完当场查商标）</label><select id="bwName">' + names + '</select></div>' +
    '<div><label>档口开在哪家店</label><select id="bwHost">' + hosts + '</select></div>' +
    '<div><label>谁来带这个牌子</label><select id="bwHead">' + heads + '</select></div></div>' +
    (row ? '<div style="font-size:12px;color:var(--mut);font-weight:700">' + row.kind + '：客人一单大约花 ' + row.ticket[0] + '–' + row.ticket[1] + ' 元，食材钱大约占 ' + row.cost[0] + '%–' + row.cost[1] + '%。好处：' + row.synergy + '；要小心：' + row.conflict + '。先批最多 ' + brandMoney(BRAND_PARAMS.stageCaps.pilot) + '，在店里开档口试 ' + BRAND_PARAMS.pilotDays + ' 天，试好了再谈开店。</div>' : '') +
    '<div style="display:flex;gap:10px;align-items:center;margin-top:8px"><button class="actBtn" id="bwCheck">查这个名字能不能用</button><button class="actBtn" id="bwGo">提交立项</button><span id="bwMsg" style="font-size:12.5px;font-weight:800">' + (brandsWizard.msg || '') + '</span></div>';
}
function brandsCenterHome(el, B, d) {
  if (!el) return;
  el.innerHTML = brandsMatrixHTML() + brandsCardsHTML() + '<div class="miniCard glass" style="margin-top:10px">' + brandsWizardHTML() + '</div>';
  /* 近况卡上的事：先看能不能办，再把金额和后果说清请老板点头，
   * 办成办不成都有回话，办完重画本页看新账。 */
  try {
    if (typeof el.querySelectorAll === 'function') {
      el.querySelectorAll('[data-brand-act]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          var act = btn.dataset.brandAct, id = btn.dataset.brandId;
          var b = brandById(id);
          if (!b) return;
          function pick(sel) { try { return el.querySelector(sel); } catch (e) { return null; } }
          function say(msg) { brandsCardMsg[id] = msg; brandsToast(msg); }
          function done(r, okMsg) {
            say(r && r.ok ? okMsg : ((r && r.reason) || '没能办成。'));
            brandsCenterHome(el, B, d);
          }
          var view = brandBudgetView(b);
          if (act === 'start') {
            var hostSel = pick('[data-brand-host="' + id + '"]');
            var host = brandStoreById(hostSel ? hostSel.value : b.pilotHostStoreId);
            if (b.approvalStatus !== '已批准') { say('立项还没批下来，先去审批中心批。'); return; }
            if (!b.headEmpId || !brandHeadActive(b)) { say('先定负责人，才能开档口。'); return; }
            if (!host) { say('先选档口开在哪家店。'); return; }
            if (!brandsConfirm('在' + (host.name || '这家店') + '给「' + b.name + '」开档口，试 ' + BRAND_PARAMS.pilotDays + ' 天。档口每天的食材钱从这个牌子的账上出，账上现在还能花 ' + brandMoney(view.available) + '。开吗？')) return;
            done(brandStartPilot(id, host.id), '✔ 「' + b.name + '」档口开起来了，试 ' + BRAND_PARAMS.pilotDays + ' 天。');
          } else if (act === 'allocate') {
            var amtEl = pick('[data-brand-amount="' + id + '"]');
            var amount = Math.round(+((amtEl && amtEl.value) || 0));
            if (b.frozen) { say('这个牌子的钱先停住了，等评审结论再批。'); return; }
            if (amount <= 0) { say('先填要批多少钱。'); return; }
            if ((b.stage === 'pilot' || b.stage === 'watch') && view.approved + amount > BRAND_PARAMS.stageCaps.pilot) {
              say('档口试点最多批 ' + brandMoney(BRAND_PARAMS.stageCaps.pilot) + '，已经批了 ' + brandMoney(view.approved) + '，再批就超了。'); return;
            }
            if (brandCash() < amount) { say('集团账上现金不够，要批 ' + brandMoney(amount) + '，账上只有 ' + brandMoney(brandCash()) + '。'); return; }
            if (!brandsConfirm('从集团现金里再批 ' + brandMoney(amount) + ' 给「' + b.name + '」，钱到账后这个牌子的账上能花 ' + brandMoney(view.available + amount) + '。批吗？')) return;
            done(brandAllocateBudget(id, amount, b.stage), '✔ ' + brandMoney(amount) + ' 已经到「' + b.name + '」的账上。');
          } else if (act === 'head') {
            var headSel2 = pick('[data-brand-head="' + id + '"]');
            var empId = headSel2 ? headSel2.value : null;
            var chk = brandHeadCheck(id, empId);
            if (!chk.ok) { say(chk.reason); return; }
            var old = b.headEmpId ? brandEmpById(b.headEmpId) : null;
            if (old && String(old.id) === String(empId)) { say(chk.head.name + '已经在带这个牌子了。'); return; }
            if (!brandsConfirm('让' + chk.head.name + '来带「' + b.name + '」' + (old ? '，' + old.name + '回到原部门/原岗位' : '') + '。定吗？')) return;
            done(brandSetHead(id, empId), '✔ 「' + b.name + '」的负责人定了：' + chk.head.name + '。');
          } else if (act === 'verdict-pass') {
            var gate1 = brandPilotGate(b);
            if (!gate1.pass) { say('三条线还没都达线，评不了通过。'); return; }
            if (!brandsConfirm('「' + b.name + '」档口三条线都达线了。评通过后，就能批 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + ' 筹备独立首店。定吗？')) return;
            done(brandPilotVerdict(id), '✔ 「' + b.name + '」评审通过，可以批钱筹备首店了。');
          } else if (act === 'verdict-watch') {
            if ((b.pilot.watchCount || 0) >= BRAND_PARAMS.pilotWatchMax) { say('已经多看了 ' + BRAND_PARAMS.pilotWatchMax + ' 回了，这回要么换一家店再试，要么先收起来。'); return; }
            if (!brandsConfirm('「' + b.name + '」还没达线，再多看 ' + BRAND_PARAMS.pilotWatchDays + ' 天，档口照常开，食材钱照常从这个牌子的账上出。已经多看过 ' + (b.pilot.watchCount || 0) + ' 回，最多 ' + BRAND_PARAMS.pilotWatchMax + ' 回。定吗？')) return;
            done(brandPilotVerdict(id, 'watch'), '✔ 「' + b.name + '」再多看 ' + BRAND_PARAMS.pilotWatchDays + ' 天。');
          } else if (act === 'verdict-retry') {
            var hostSel2 = pick('[data-brand-host="' + id + '"]');
            var host2 = brandStoreById(hostSel2 ? hostSel2.value : null);
            if (b.pilotRetries >= BRAND_PARAMS.pilotRetries) { say('已经换过一家店再试了，这回要么再多看几天，要么先收起来。'); return; }
            if (!host2) { say('先选换到哪家店再试。'); return; }
            if (!brandsConfirm('把「' + b.name + '」的档口换到' + (host2.name || '另一家店') + '再试 ' + BRAND_PARAMS.pilotDays + ' 天。之前花的钱不退，这个牌子的账上还能花 ' + brandMoney(view.available) + '。只能换这一回。定吗？')) return;
            done(brandPilotVerdict(id, 'retry', { retryHostStoreId: host2.id }), '✔ 「' + b.name + '」换到' + (host2.name || '另一家店') + '再试一回。');
          } else if (act === 'verdict-shelve') {
            if (!brandsConfirm('把「' + b.name + '」先收起来，档口停掉，商标留着。已经花了的 ' + brandMoney(view.spent) + ' 收不回来。定吗？')) return;
            done(brandPilotVerdict(id, 'shelved'), '「' + b.name + '」先收起来了，商标留着。');
          } else if (act === 'promote') {
            if (!b.canPromote) { say('档口还没评审通过，不能批首店的钱。'); return; }
            if (b.frozen) { say('这个牌子的钱先停住了，等评审结论再批首店的钱。'); return; }
            if (brandCash() < BRAND_PARAMS.firstStoreBudget) { say('集团账上现金不够，首店筹备金要 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + '，账上只有 ' + brandMoney(brandCash()) + '。'); return; }
            if (!brandsConfirm('批 ' + brandMoney(BRAND_PARAMS.firstStoreBudget) + ' 给「' + b.name + '」筹备独立首店，从集团现金里出，筹备 ' + BRAND_PARAMS.firstStoreDays + ' 天。店还没开，选址开业是后面的事。批吗？')) return;
            done(brandPromoteStage(id, 'first'), '✔ 「' + b.name + '」开始筹备首店，' + BRAND_PARAMS.firstStoreDays + ' 天后能定下来在哪儿开。');
          } else if (act === 'open-first') {
            if (!b.firstStore || b.firstStore.status !== '待选址开业') { say('首店还没到选址开业这一步。'); return; }
            if (b.frozen) { say('这个牌子的钱先停住了，等评审结论再开首店。'); return; }
            var siteSel = pick('[data-brand-site="' + id + '"]');
            var sites = brandFirstStoreSites(id);
            var site = null;
            for (var si = 0; si < sites.length; si++) if (sites[si].siteId === (siteSel ? siteSel.value : '')) { site = sites[si]; break; }
            if (!site) site = sites[0] || null;
            if (!site) { say('先挑一个能选的点位。'); return; }
            var fromBrand = Math.min(site.totalCost, view.available);
            var fromCash = site.totalCost - fromBrand;
            if (fromCash > 0 && brandCash() < fromCash) {
              say('开首店要花 ' + brandMoney(site.totalCost) + '，这个牌子的账上还能花 ' + brandMoney(view.available) + '，差的 ' + brandMoney(fromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。');
              return;
            }
            var confirmText = '「' + b.name + '」首店开在' + site.city + '·' + site.zone + '，' + site.area + '㎡ / ' + site.seats + ' 个座位，评分 ' + site.score + '，预计一天约 ' + site.expectedFlow + ' 位客人。'
              + brandDateText(brandDay()) + '开业，店长' + site.mgr + '带 ' + site.staff + ' 个人。'
              + '筹备金 ' + brandMoney(site.totalCost) + ' 这次花掉：装修 ' + brandMoney(site.fitOut) + '、设备首批 ' + brandMoney(site.equipment)
              + '、押金 ' + brandMoney(site.deposit) + '（月租 ' + brandMoney(site.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）'
              + '、首批物料/招聘培训/开业活动 ' + brandMoney(site.prep) + '。'
              + (fromCash > 0
                ? '这个牌子的账上出 ' + brandMoney(fromBrand) + '，差的 ' + brandMoney(fromCash) + ' 从集团现金补。'
                : '钱从这个牌子的账上出，不再动集团现金；开完账上还剩 ' + brandMoney(view.available - site.totalCost) + '。')
              + '月租 ' + brandMoney(site.rentMonthly) + ' 开业后照常交。定吗？';
            if (!brandsConfirm(confirmText)) return;
            var opened = brandOpenFirstStore(id, site.siteId);
            done(opened, opened.ok && opened.store
              ? '✔ 「' + b.name + '」首店在' + opened.store.city + '·' + opened.store.zone + '开业了，店长' + opened.store.mgr + '带 ' + opened.store.staff + ' 个人。'
              : '✔ 「' + b.name + '」首店开业了。');
          } else if (act === 'open-copy') {
            var cg2 = brandCopyGate(id);
            if (!cg2.ok) { say(cg2.lines.join('')); return; }
            var copySel = pick('[data-brand-copy-site="' + id + '"]');
            var copySites = brandCopySites(id);
            var csite = null;
            for (var ci = 0; ci < copySites.length; ci++) if (copySites[ci].siteId === (copySel ? copySel.value : '')) { csite = copySites[ci]; break; }
            if (!csite) csite = copySites[0] || null;
            if (!csite) { say('先挑一个能选的点位。'); return; }
            var cFromBrand = Math.min(csite.totalCost, view.available);
            var cFromCash = csite.totalCost - cFromBrand;
            if (cFromCash > 0 && brandCash() < cFromCash) {
              say('再开一家要花 ' + brandMoney(csite.totalCost) + '，这个牌子的账上还能花 ' + brandMoney(view.available) + '，差的 ' + brandMoney(cFromCash) + ' 要从集团现金补，可集团账上只有 ' + brandMoney(brandCash()) + '。');
              return;
            }
            var copyConfirm = '「' + b.name + '」第 ' + csite.seq + ' 家店开在' + csite.city + '·' + csite.zone + '，' + csite.area + '㎡ / ' + csite.seats + ' 个座位，评分 ' + csite.score + '，预计一天约 ' + csite.expectedFlow + ' 位客人。'
              + brandDateText(brandDay()) + '开业，店长' + csite.mgr + '带 ' + csite.staff + ' 个人。'
              + '一共花 ' + brandMoney(csite.totalCost) + '：装修 ' + brandMoney(csite.fitOut) + '、设备首批 ' + brandMoney(csite.equipment)
              + '、押金 ' + brandMoney(csite.deposit) + '（月租 ' + brandMoney(csite.rentMonthly) + ' × ' + BRAND_PARAMS.firstStoreDepositMonths + ' 个月）'
              + '、首批物料/招聘培训/开业活动 ' + brandMoney(csite.prep) + '。'
              + (cFromCash > 0
                ? '这个牌子的账上出 ' + brandMoney(cFromBrand) + '，差的 ' + brandMoney(cFromCash) + ' 从集团现金补。'
                : '钱从这个牌子的账上出，不再动集团现金；开完账上还剩 ' + brandMoney(view.available - csite.totalCost) + '。')
              + '月租 ' + brandMoney(csite.rentMonthly) + ' 开业后照常交。定吗？';
            if (!brandsConfirm(copyConfirm)) return;
            var copyOpened = brandOpenCopyStore(id, csite.siteId);
            done(copyOpened, copyOpened.ok && copyOpened.store
              ? '✔ 「' + b.name + '」第 ' + csite.seq + ' 家店在' + copyOpened.store.city + '·' + copyOpened.store.zone + '开业了，店长' + copyOpened.store.mgr + '带 ' + copyOpened.store.staff + ' 个人，这个牌子现在 ' + copyOpened.storeCount + ' 家店。'
              : '✔ 「' + b.name + '」新店开业了。');
          } else if (act === 'rectify-store') {
            var rStoreId = btn.dataset.brandStore;
            var rp2 = brandRectifyPreview(id, rStoreId);
            if (!rp2.ok) { say(rp2.reasons.join('')); return; }
            var rectifyConfirm = '整改' + rp2.store.name + '（健康 ' + rp2.row.health + '、评分 ' + rp2.row.rating + '），第 ' + rp2.seq + ' 回，花 ' + brandMoney(rp2.cost)
              + '（这个牌子的账上出 ' + brandMoney(rp2.fromBrandAccount) + (rp2.fromCash > 0 ? '，差的 ' + brandMoney(rp2.fromCash) + ' 从集团现金补' : '') + '）。'
              + '整改 ' + rp2.days + ' 天，店照常开；到期健康大约回 12–18 点、评分回 0.2–0.4，负责人得力还能多回一点。'
              + '整改完还不达标，就得在关店回炉和再整改一回之间拿主意（一家店最多整改 ' + BRAND_PARAMS.rectifyMax + ' 回）。定吗？';
            if (!brandsConfirm(rectifyConfirm)) return;
            var rectified = brandRectifyStore(id, rStoreId);
            done(rectified, rectified.ok ? '✔ ' + rp2.store.name + '开始整改，' + BRAND_PARAMS.rectifyDays + ' 天后见分晓。' : '没能办成。');
          } else if (act === 'close-store') {
            var cStoreId = btn.dataset.brandStore;
            var cp2 = brandClosePreview(id, cStoreId);
            if (!cp2.ok) { say(cp2.reasons.join('')); return; }
            var closeConfirm = '关掉' + cp2.store.name + '回炉（健康 ' + cp2.row.health + '、评分 ' + cp2.row.rating + '，连续 ' + cp2.row.badDays + ' 天没达标）。'
              + '先付 ' + brandMoney(cp2.gross) + '：提前解约违约金 ' + brandMoney(cp2.penalty) + '（月租 ' + brandMoney(cp2.rentMonthly) + ' × ' + BRAND_PARAMS.closePenaltyMonths + ' 个月，押金不退）、员工安置 ' + brandMoney(cp2.severance) + '（' + cp2.staff + ' 人）。'
              + '设备回收 ' + brandMoney(cp2.recovery) + ' 进这个牌子的账，净花 ' + brandMoney(cp2.netCost) + '。'
              + '这个牌子的账上出 ' + brandMoney(cp2.fromBrandAccount) + (cp2.fromCash > 0 ? '，差的 ' + brandMoney(cp2.fromCash) + ' 从集团现金补' : '') + '。'
              + cp2.transferred + ' 名员工转到同牌子其他店、' + cp2.released + ' 名协商解除。这家店关了就不再接客，这个牌子剩 ' + (cp2.storeCount - 1) + ' 家店。定吗？';
            if (!brandsConfirm(closeConfirm)) return;
            var closedR = brandCloseStore(id, cStoreId);
            done(closedR, closedR.ok ? '✔ ' + cp2.store.name + '关店回炉了，这个牌子现在 ' + closedR.storeCount + ' 家店。' : '没能办成。');
          }
        });
      });
    }
  } catch (e) {}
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
      var headId = headSel && headSel.value ? +headSel.value : null;
      var headEmp = headId ? brandEmpById(headId) : null;
      var hostStore = hostSel ? brandStoreById(hostSel.value) : null;
      var r = brandPropose({ kind: kindSel ? kindSel.value : brandsWizard.kind, name: nameSel ? nameSel.value : brandsWizard.name, hostStoreId: hostSel ? (isNaN(+hostSel.value) ? hostSel.value : +hostSel.value) : null, headEmpId: headId, budget: BRAND_PARAMS.stageCaps.pilot });
      if (r.ok) {
        brandsWizard.msg = '「' + r.brand.name + '」已经报上去了，去审批中心批。批下来执行付款后，'
          + (headEmp ? ('就能让' + headEmp.name + '带队') : '先定负责人，再')
          + '在' + (hostStore ? hostStore.name : '选好的店') + '开档口。';
      } else {
        brandsWizard.msg = r.reason;
      }
      brandsCenterHome(el, B, d);
    });
  } catch (e) {}
}

BRANDS_READY = true;
