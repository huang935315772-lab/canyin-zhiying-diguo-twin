/* ================= 城里的动静 · 动态世界事件（sandbox/world/events.js，v2.37） =================
 * 食材涨价、对手打低价、核心店长想走、城里开大商场、银行收紧贷款、客人口味
 * 变了、老商圈冷清下来——七类事都会在城里发生。不是凭空砸下来：每件事先有
 * 苗头（预警，提前数日看得见），再慢慢发酵，最后落到真账上持续一阵子，
 * 过去之后留一句复盘。玩家在任何阶段都能拍板应对（囤货、涨价、挽留、提前
 * 还贷、跟进新品类、改造门店……），拍板花的是公司现金，后果的轻重和长短
 * 随之真变；不拍板就按最重的那档硬扛。
 *
 * 触发口径：随机与因果结合。每日对每类事做一次确定性哈希抽查（day+kind，
 * 禁 Math.random，账目可复现），抽查门槛随真实经营状态调权重——现金紧、
 * 贷款重时银行更容易收紧；员工绩效低、负荷高时店长更容易想走；某商圈
 * 门店越密，商圈冷清时受的牵连越大。同时最多 3 件事并行，同类事过去之后
 * 有冷却期，开局前 30 天（第 214 天接手起算）不触发，免得一上来就挨打。
 *
 * 影响落账（不做样子货）：
 *   - 食材涨价（v2.74 改走菜品成本，防双计）：发酵起每道菜的食材钱按
 *     wevIngredientCostMul() 真实上浮，dishUnitCost 是唯一消费处，卖一份
 *     多花的钱随配方成本差额进门店结算；原先「每日额外开支真扣现金」
 *     （dailyYuan 那笔）对食材涨价停扣——同一笔涨价钱只能算一处。dailyYuan
 *     只留作应对选项定价的分量（如囤货价），不再是每日扣款。事件结束
 *     系数回 1，菜的成本跟着回落。没卖菜就不多花钱，不再凭空扣一笔。
 *   - 店长动荡：发酵起每日额外开支真扣公司现金，流水写清缘由；
 *     现金不够扣时能扣多少扣多少，差额记在事件的未付账上，复盘时明说。
 *   - 对手低价 / 口味变化 / 商圈冷清 / 新商场：改客流，wevFactors(store)
 *     给出 {traffic, costMul}，sim.js 在 expectedTraffic 里守卫式乘入，
 *     客人真的变少（或变多），营收随之真变，不再另扣一笔免得重复算。
 *   - 银行收紧：wevLoanPenalty() 给出利率上浮、额度折扣与现金储备要求，
 *     供银行域读；储备不够的日子按日收风险管理费，真扣现金。
 *   - 店长真走：没挽留住，事件结束那天人真从员工名册里离开；挽留成功
 *     则月薪真涨。撤店真从门店名单里撤掉一家，转让款真进账。
 *
 * 状态挂 GAME.state.worldEvents {seq, active, history, lastTickDay,
 * cooldowns, ledger}，懒种子：查看（wevOverview / wevFactors /
 * wevLoanPenalty / wevHome）不落键；写入口只有 wevTick / wevSpawn /
 * wevRespond。旧档缺字段、字段坏掉都在写入口逐项兜底自愈。
 * 事件发生、玩家拍板、后果结算都守卫调用 histRecord 记入决策历史。
 * 界面文案只写城里发生的事，不写实现说法；注释不受此限。
 *
 * 入口（集成组挂导航）：wevHome(B) 渲染整页；GAME.sel.wevOverview 只读；
 * GAME.mut.worldEvents.respond(eventId, choiceId) 拍板；
 * wevTick(day) 挂日界；wevRestore(saved) 供读档恢复防串档。
 */
var WEV_READY = false;

/* ================= 参数区（数值集中放置） ================= */
var WEV_PARAMS = {
  startDay: 214,          // 接手经营之日（开局锚点，与 store.js 日历一致）
  protectDays: 30,        // 开局保护期：此前不触发新事件
  maxActive: 3,           // 同时并行的事件上限
  tickMaxDays: 120,       // 单次 wevTick 最多补推进天数（跳天补齐上限）
  historyCap: 120,        // 历史事件保留条数
  ledgerCap: 300,         // 事件流水保留条数
  perStoreRevYuan: 8800,  // 读不到近期营收时，按每店每日营收估事件分量（与门店日营收量级对齐）
  revBaseMinYuan: 20000,
  revBaseMaxYuan: 2000000,
  severityMul: [0.7, 1, 1.45], // 轻 / 中 / 重三档分量
  trafficMin: 0.7, trafficMax: 1.15,
  ingredientCostCap: 1.25, // v2.74 食材涨价落到菜品成本的封顶：再凶也只贵两成半
  chainMaxDepth: 3,       // 连锁最多牵出三层，免得一件事没完没了
  pendingChainCap: 20,
  annualMinDay: 394,      // 接手满约半年后才迎来年度大事（此前数字与旧版一致）
  annualWindowDays: 14,   // 年度大事的苗头窗口
  /* v2.42 年度大事错过补偿排期：窗口里没冒头（别的事占满、跳天越过等）
   * 不再永久错过——生成一张补办单，玩家花真钱二选一：
   *   补办延期：大事迟到发生，持续期只剩四分之三（迟到的机会成本），
   *             苗头期缩短，来得急；
   *   补偿活动：不硬凑大事，花少一点办一场补救/趁势活动，劲头减半、
   *             只持续三周；
   *   放过今年：不花钱，今年就没有这件大事（玩家自己的选择）。
   * 补办单在窗口结束后 75 天内有效；离线跳天回来才发现的，至少再留
   * 30 天拿主意，不因没上线就永久损失。费用按日营收基数定死在补办单上。 */
  annualMakeup: {
    offerDays: 75, graceDays: 30,
    rescheduleCostRevPct: 0.45, rescheduleEffectMul: 0.75, rescheduleWarnDays: 2,
    compensateCostRevPct: 0.3, compensateEffectDays: 21, compensateDevMul: 0.5,
  },
};

/* ================= 七类事件定义 =================
 * baseP 每日抽查基础概率；warn/ferment/effect 三阶段天数；
 * dailyPct 每日真扣现金占日营收基数的比例（0 = 只改客流/只记条件）；
 * traffic 后果期客流倍数（发酵期取一半偏差，预警期不动）；
 * costMulAdd 后果期食材成本上浮（wevFactors.costMul）；
 * choices 应对选项：costDailyMul 成本 = 事件每日分量 × 倍数，
 * costRevPct 成本 = 日营收基数 × 比例，intensity 拍板后后果轻重，
 * traffic 拍板后客流倍数（缺省沿用事件原值），shortenDays 缩短天数。 */
var WEV_KINDS = {
  ingredient: {
    name: '食材价格上涨', baseP: 0.006, cooldownDays: 60,
    warnDays: 3, fermentDays: 3, effectDays: 14,
    dailyPct: 0.015, traffic: 1, costMulAdd: 0.12, histKind: '危机',
    choices: [
      { id: 'stockpile', label: '提前囤货', desc: '趁还没涨透，把耐放的原料先囤一批，后面每道菜多花的食材钱能压到四分之一。', costDailyMul: 8, intensity: 0.25 },
      { id: 'raise-price', label: '菜单涨价转嫁', desc: '招牌菜小涨一档，成本大半转给客人，代价是进店的人会少一点。', costDailyMul: 0, intensity: 0.45, traffic: 0.97 },
      { id: 'endure', label: '硬扛', desc: '不囤货也不涨价，涨多少吃多少，等行情自己回落。', costDailyMul: 0, intensity: 1 },
    ],
  },
  rival: {
    name: '对手推出低价产品', baseP: 0.006, cooldownDays: 55,
    warnDays: 2, fermentDays: 2, effectDays: 12,
    dailyPct: 0, traffic: 0.90, costMulAdd: 0, histKind: '危机',
    choices: [
      { id: 'match-price', label: '跟降促销', desc: '拿一笔钱做限时特价，把被低价勾走的客人拉回来大半。', costRevPct: 0.35, intensity: 1, traffic: 0.985 },
      { id: 'new-dish', label: '推新品反击', desc: '研发一款对手没有的新菜打回去，发酵过后反而能多招客人。', costRevPct: 0.55, intensity: 1, traffic: 1.02 },
      { id: 'endure', label: '硬扛', desc: '不跟价，靠老客撑着，等对手的低价烧完补贴。', costDailyMul: 0, intensity: 1 },
    ],
  },
  manager: {
    name: '核心店长想走', baseP: 0.005, cooldownDays: 70,
    warnDays: 4, fermentDays: 2, effectDays: 10,
    dailyPct: 0.006, traffic: 1, costMulAdd: 0, histKind: '组织',
    choices: [
      { id: 'retain', label: '挽留加薪', desc: '当面谈，月薪涨一截把人留住，店里很快稳下来。', costSalaryMul: 2, intensity: 0.2, shortenDays: 7 },
      { id: 'promote-deputy', label: '放行，提拔副手', desc: '好聚好散，副手顶上来，磨合期短一些、损失小一半。', costSalaryMul: 0.5, intensity: 0.55, shortenDays: 3 },
      { id: 'endure', label: '不管', desc: '爱走走，店里没人主事的日子自己扛。', costDailyMul: 0, intensity: 1 },
    ],
  },
  mall: {
    name: '城市大型商业项目开业', baseP: 0.004, cooldownDays: 90,
    warnDays: 5, fermentDays: 3, effectDays: 16,
    dailyPct: 0, traffic: 0.97, costMulAdd: 0, histKind: '战略',
    choices: [
      { id: 'pop-up', label: '抢先入驻快闪', desc: '在新商场里抢个快闪位，开业的人流直接变成我们的客人，还有额外进账。', costRevPct: 0.8, intensity: 1, traffic: 1.08, dailyGainPct: 0.008 },
      { id: 'co-brand', label: '联名活动', desc: '和商场做一波联名活动，借开业的热闹给门店引流。', costRevPct: 0.3, intensity: 1, traffic: 1.04, dailyGainPct: 0.004 },
      { id: 'watch', label: '观望', desc: '先看看，不掺和，开业的人流多少会被吸走一些。', costDailyMul: 0, intensity: 1 },
    ],
  },
  bank: {
    name: '银行收紧贷款', baseP: 0.005, cooldownDays: 75,
    warnDays: 3, fermentDays: 2, effectDays: 18,
    dailyPct: 0, traffic: 1, costMulAdd: 0, histKind: '融资',
    choices: [
      { id: 'repay-early', label: '提前还一笔贷', desc: '先还掉一部分贷款，银行看到诚意，收紧的劲头能松一半。', costLoanPct: 0.1, intensity: 0.5, shortenDays: 6 },
      { id: 'small-bank', label: '找小银行周转', desc: '付一笔手续费，在小银行备一条周转线，收紧的影响减半。', costRevPct: 0.25, intensity: 0.5 },
      { id: 'endure', label: '硬扛', desc: '不还也不找下家，储备不够的日子按日交风险管理费。', costDailyMul: 0, intensity: 1 },
    ],
  },
  preference: {
    name: '消费者偏好变化', baseP: 0.006, cooldownDays: 60,
    warnDays: 3, fermentDays: 3, effectDays: 15,
    dailyPct: 0, traffic: 0.93, costMulAdd: 0, histKind: '战略',
    choices: [
      { id: 'follow-trend', label: '跟进新品类', desc: '顺着客人的新口味给这类店上新菜，菜单换一茬，这类店的客人反而比从前多。', costRevPct: 0.6, intensity: 1, traffic: 1.01 },
      { id: 'trial', label: '小步试新', desc: '先在这类店上两道试试水，花得少，挽回大半流失的客人。', costRevPct: 0.25, intensity: 1, traffic: 0.98 },
      { id: 'keep-menu', label: '守老菜单', desc: '老菜单不换，客人爱来不来，等这阵风过去。', costDailyMul: 0, intensity: 1 },
    ],
  },
  district: {
    name: '商圈衰退', baseP: 0.005, cooldownDays: 80,
    warnDays: 4, fermentDays: 3, effectDays: 18,
    dailyPct: 0, traffic: 0.84, costMulAdd: 0, histKind: '危机',
    choices: [
      { id: 'renovate', label: '改造升级门店', desc: '把这片商圈的店翻新一遍，街面冷清，咱们的店先亮起来。', costRevPct: 0.9, intensity: 1, traffic: 0.98, shortenDays: 5 },
      { id: 'rent-talk', label: '跟房东谈降租', desc: '拿商圈冷清跟房东谈，租金让一让，日子好过些。', costRevPct: 0.15, intensity: 0.6, traffic: 0.92 },
      { id: 'close-store', label: '撤掉最弱一家', desc: '把这片商圈里最弱的一家店撤了，转让款进账，剩下的店不再受牵连。', costDailyMul: 0, intensity: 0, traffic: 1, shortenDays: 99 },
      { id: 'endure', label: '硬扛', desc: '不撤不改，等商圈自己缓过来。', costDailyMul: 0, intensity: 1 },
    ],
  },
  /* 年度大事（v2.41）：不进日常抽查，每年至多一件，影响面大、持续期长，
   * 波及多个城市且逐城轻重不同。baseP 仅占位，触发走 wevAnnualPlan 闸门。 */
  annualPolicy: {
    name: '餐饮行业新规落地', baseP: 0, cooldownDays: 300, annual: true,
    warnDays: 10, fermentDays: 7, effectDays: 60,
    dailyPct: 0.004, traffic: 0.97, costMulAdd: 0.04, histKind: '战略',
    choices: [
      { id: 'adapt-early', label: '提前按新规整改', desc: '赶在正式执行前把各家店的后厨、证照和用工都理顺，后面两个月的额外开支压到四成。', costRevPct: 1.2, intensity: 0.4, traffic: 0.995 },
      { id: 'hire-advisor', label: '请人逐店梳理', desc: '请熟悉新规的人逐店走一遍，哪里不合规改哪里，花得少些，劲头减三分之一。', costRevPct: 0.5, intensity: 0.65 },
      { id: 'endure', label: '等执行了再说', desc: '先照旧经营，等检查真到了门口再补，代价是整整两个月都得多花钱。', costDailyMul: 0, intensity: 1 },
    ],
  },
  annualIndustry: {
    name: '餐饮行业迎来大年', baseP: 0, cooldownDays: 300, annual: true,
    warnDays: 8, fermentDays: 7, effectDays: 75,
    dailyPct: 0, traffic: 1.05, costMulAdd: 0, histKind: '战略',
    choices: [
      { id: 'seize-year', label: '趁势加大投入', desc: '招牌菜、服务和宣传一起加码，把这一年的热闹变成咱们的客人。', costRevPct: 1.5, intensity: 1, traffic: 1.10, dailyGainPct: 0.006 },
      { id: 'steady-year', label: '稳扎稳打接客', desc: '多备些人手和食材，客人多的时候不掉链子。', costRevPct: 0.4, intensity: 1, traffic: 1.06 },
      { id: 'watch-year', label: '照常经营', desc: '不额外投入，行业热闹多少能分到一点。', costDailyMul: 0, intensity: 1 },
    ],
  },
  annualCity: {
    name: '城市更新大工程开工', baseP: 0, cooldownDays: 300, annual: true,
    warnDays: 12, fermentDays: 8, effectDays: 90,
    dailyPct: 0.003, traffic: 0.94, costMulAdd: 0, histKind: '危机',
    choices: [
      { id: 'reroute', label: '改门面与动线', desc: '把受施工影响的店改出新入口、挂上醒目招牌，客人绕得进来。', costRevPct: 1.4, intensity: 0.45, traffic: 0.985 },
      { id: 'delivery-push', label: '转做外卖补堂食', desc: '堂食受影响的店先把外卖做起来，补上少掉的客人。', costRevPct: 0.6, intensity: 0.7, traffic: 0.97 },
      { id: 'endure', label: '硬扛施工期', desc: '什么都不改，围挡拆掉之前客人少多少算多少。', costDailyMul: 0, intensity: 1 },
    ],
  },
};
var WEV_KIND_ORDER = ['ingredient', 'rival', 'manager', 'mall', 'bank', 'preference', 'district'];
var WEV_ANNUAL_ORDER = ['annualPolicy', 'annualIndustry', 'annualCity'];
/* 连锁反应（v2.41）：一件事过去之后可能牵出下一件。delayDays 为收尾后
 * 隔几天冒头；p 为平常情形下的成事机会，应对得力会压低、重档硬扛会抬高，
 * 重档且没压住劲头（intensity>=1）时必然牵出。reason 写给玩家看由头。 */
var WEV_CHAINS = {
  ingredient: { to: 'rival', delayDays: 5, p: 0.5, reason: '咱们食材成本压不下来，对手趁机把低价招牌挂得更响' },
  rival: { to: 'preference', delayDays: 6, p: 0.45, reason: '低价打了一阵，客人的点单习惯被带偏了口味' },
  manager: { to: 'rival', delayDays: 4, p: 0.5, reason: '店长动荡的消息传出去，对手盯上了咱们的客人' },
  mall: { to: 'district', delayDays: 8, p: 0.45, reason: '新商场把人流吸走，老商圈的街面跟着冷清下来' },
  bank: { to: 'ingredient', delayDays: 6, p: 0.4, reason: '账上现金被银行盯着，囤货的钱一紧，供应商那边又涨了价' },
  preference: { to: 'rival', delayDays: 5, p: 0.45, reason: '客人爱吃的新口味火起来，对手抢先推出了低价同款' },
  district: { to: 'manager', delayDays: 7, p: 0.5, reason: '商圈冷清久了，守店的店长心里也开始动摇' },
  annualPolicy: { to: 'bank', delayDays: 10, p: 0.35, reason: '新规整改要花钱，银行那边也开始重新打量餐饮行业的贷款' },
  annualCity: { to: 'district', delayDays: 10, p: 0.45, reason: '大工程围挡一立，周边商圈的街面跟着冷清' },
  annualIndustry: { to: 'rival', delayDays: 8, p: 0.4, reason: '行业一热，对手也跟着推出低价产品抢客人' },
};
/* 偏好变化细到单品类（v2.38）：品类即门店业态，只牵连同业态的店，
 * 其他业态的店客流不动；全店口径按该业态门店占比摊。 */
var WEV_CATEGORIES = ['烘焙', '茶饮', '烧烤', '快餐', '粉面', '面馆', '米线', '酒馆'];
var WEV_PREF_LEGACY = { '轻食': '快餐', '咖啡': '茶饮', '火锅': '酒馆' }; // 旧档品类归到相近业态
var WEV_INGREDIENTS = ['牛腩', '猪肉', '食用油', '大米', '蔬菜', '鸡肉'];

/* ================= 小工具 ================= */
function _wevNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _wevHash(s) {
  s = String(s == null ? '' : s);
  var h = 2166136261;
  for (var i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); }
  return Math.abs(h | 0);
}
function _wevRoll(s) { return _wevHash(s) / 2147483648; } /* [0,1) 确定性抽查值 */
/* v2.53 难度消费：麻烦事来得勤不勤读 paceEventFactor()（轻松 0.7 / 标准 1 /
 * 挑战 1.4，pace.js 未加载或读不到时恒 1，标准档零变化）。只乘两处「会不会
 * 发生」：七类日常事的每日抽查概率（wevTriggerChance，原有 0.5 封顶照旧）
 * 与连锁反应成事机会（_wevChainPlanFor，原有 [0.05, 0.9] 钳制照旧、重档
 * 硬扛的必然连锁不打折也不加码）。年度大事是确定性排期（wevAnnualPlan +
 * 补办单），不乘系数、一天不挪；保护期、并行上限、同类在场、冷却期等
 * 硬闸门照旧，系数再高也挤不进来。系数本身钳在 [0.5, 2] 防失衡。 */
function _wevPaceFactor() {
  try {
    if (typeof paceEventFactor === 'function') {
      var f = paceEventFactor();
      if (typeof f === 'number' && isFinite(f) && f > 0) return Math.max(0.5, Math.min(2, f));
    }
  } catch (e) {}
  return 1;
}
function _wevDay() {
  try { if (typeof gDay === 'number' && gDay > 0) return Math.round(gDay); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.state && GAME.state.time) return GAME.state.time.day; } catch (e) {}
  return WEV_PARAMS.startDay;
}
function _wevDate(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _wevMoney(yuan) {
  var n = Math.round(+yuan || 0);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('zh-CN');
}
function _wevEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;')
    .replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
function _wevCash() {
  try { return _wevNum(GAME.state.money.cash) || 0; } catch (e) { return 0; }
}
function _wevLoan() {
  try { return _wevNum(GAME.state.money.loan) || 0; } catch (e) { return 0; }
}
function _wevStoreTotal() {
  try {
    var n = _wevNum(GAME.state.stores.total);
    if (n != null && n > 0) return n;
  } catch (e) {}
  return 8;
}
function _wevStoreList() {
  var lists = [];
  try { lists.push(GAME.state.stores.list); } catch (e) {}
  try { if (typeof BIZ !== 'undefined' && BIZ) lists.push(BIZ.storesX); } catch (e) {}
  for (var i = 0; i < lists.length; i++) {
    if (Array.isArray(lists[i]) && lists[i].length) return lists[i];
  }
  return [];
}
function _wevStoreDistrict(s) {
  if (!s || typeof s !== 'object') return null;
  var d = s.district || s.area || s.zone || s.city || null;
  return d ? String(d) : null;
}
function _wevStoreKind(s) {
  if (!s || typeof s !== 'object') return null;
  var k = s.kind || s.category || s.dishCat || s.format || null;
  return k ? String(k) : null;
}
function _wevPrefCategory(raw) {
  var c = raw ? String(raw) : '';
  if (WEV_CATEGORIES.indexOf(c) >= 0) return c;
  return WEV_PREF_LEGACY[c] || null;
}
/* 该业态在门店名单里的占比（全店口径摊客流用）；名单读不到按八种业态均分。 */
function _wevCategoryShare(category) {
  var list = _wevStoreList().filter(function (s) { return s && typeof s === 'object'; });
  var known = list.filter(function (s) { return !!_wevStoreKind(s); });
  if (!known.length) return { share: 1 / WEV_CATEGORIES.length, stores: null };
  var hit = known.filter(function (s) { return _wevStoreKind(s) === category; }).length;
  return { share: Math.max(0, Math.min(1, hit / known.length)), stores: hit };
}
function _wevEmployees() {
  try {
    var l = GAME.state.employees.list;
    if (Array.isArray(l)) return l;
  } catch (e) {}
  return [];
}
/* 日营收基数：先读近 7 天真实营收（SIM.cashHistory），读不到按门店数估。
 * 事件分量在发生那天按当时基数定死、写进事件，往后账目可复现。 */
function _wevRevBase() {
  try {
    if (typeof SIM !== 'undefined' && SIM && Array.isArray(SIM.cashHistory) && SIM.cashHistory.length) {
      var rows = SIM.cashHistory.slice(-7).filter(function (h) { return h && _wevNum(h.rev) > 0; });
      if (rows.length) {
        var sum = 0;
        rows.forEach(function (h) { sum += h.rev; });
        var avg = sum / rows.length;
        if (avg > 0) return Math.round(Math.max(WEV_PARAMS.revBaseMinYuan, Math.min(WEV_PARAMS.revBaseMaxYuan, avg)));
      }
    }
  } catch (e) {}
  try {
    var _list = _wevStoreList();
    var _revs = _list.map(function (s) {
      var r = _wevNum(s && s.lastDay && s.lastDay.revenue) || _wevNum(s && s.revenue);
      return r > 0 && r < 1000000 ? r : 0;
    }).filter(function (r) { return r > 0; });
    if (_revs.length && _wevStoreTotal() > 0) {
      var _avg = _revs.reduce(function (n, r) { return n + r; }, 0) / _revs.length;
      return Math.round(Math.max(WEV_PARAMS.revBaseMinYuan,
        Math.min(WEV_PARAMS.revBaseMaxYuan, _wevStoreTotal() * _avg)));
    }
  } catch (e) {}
  return Math.round(Math.max(WEV_PARAMS.revBaseMinYuan,
    Math.min(WEV_PARAMS.revBaseMaxYuan, _wevStoreTotal() * WEV_PARAMS.perStoreRevYuan)));
}
function _wevEmit() {
  try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {}
  try { if (typeof GAME !== 'undefined' && GAME && GAME.emit) GAME.emit('worldEvents', { type: 'update' }); } catch (e) {}
}
function _wevFeed(text) {
  try { if (typeof feedAdd === 'function') feedAdd('城里消息', text); } catch (e) {}
}
function _wevHist(kind, title, detail, amountYuan) {
  try { if (typeof histRecord === 'function') histRecord(kind, title, detail, amountYuan); } catch (e) {}
}
/* 公司现金真扣：走 GAME.mut.money.spend（总账落账）；现金不够时能扣多少
 * 扣多少，返回 {paid, short}，差额由调用方记未付账，不让现金变负数。 */
function _wevSpend(amountYuan, why) {
  var amt = Math.round(+amountYuan || 0);
  if (amt <= 0) return { paid: 0, short: 0 };
  var pay = Math.min(amt, Math.max(0, Math.floor(_wevCash())));
  var ok = false;
  if (pay > 0) {
    try {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
        ok = !!GAME.mut.money.spend(pay, why);
      }
    } catch (e) { ok = false; }
    if (!ok) { /* 支出通道不在场时直扣现金，账不能丢 */
      try { GAME.state.money.cash -= pay; ok = true; } catch (e) { pay = 0; }
    }
  }
  return { paid: ok ? pay : 0, short: amt - (ok ? pay : 0) };
}
function _wevEarn(amountYuan, why) {
  var amt = Math.round(+amountYuan || 0);
  if (amt <= 0) return 0;
  var ok = false;
  try {
    if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      ok = !!GAME.mut.money.earn(amt, why);
    }
  } catch (e) { ok = false; }
  if (!ok) { try { GAME.state.money.cash += amt; ok = true; } catch (e) {} }
  return ok ? amt : 0;
}

/* ================= 状态：GAME.state.worldEvents 懒种子 =================
 * _wevRawState 只读不建键；_wevState(create) 仅写入口传 true 时落键，
 * 并把旧档 / 坏档缺的字段逐项补齐（查看不改状态）。 */
function _wevRawState() {
  try {
    var st = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state.worldEvents : null;
    return (st && typeof st === 'object' && !Array.isArray(st)) ? st : null;
  } catch (e) { return null; }
}
function _wevHealEvent(ev, day) {
  if (!ev || typeof ev !== 'object' || !WEV_KINDS[ev.kind]) return null;
  var def = WEV_KINDS[ev.kind];
  if (typeof ev.id !== 'string' || !ev.id) ev.id = 'wev-heal-' + _wevHash(ev.kind + '|' + (ev.startDay || day));
  if (_wevNum(ev.startDay) == null) ev.startDay = day;
  ev.startDay = Math.round(ev.startDay);
  if ([1, 2, 3].indexOf(ev.severity) < 0) ev.severity = 2;
  if (_wevNum(ev.warnDays) == null) ev.warnDays = def.warnDays;
  if (_wevNum(ev.fermentDays) == null) ev.fermentDays = def.fermentDays;
  if (_wevNum(ev.effectDays) == null) ev.effectDays = def.effectDays + (ev.severity - 1) * 3;
  if (_wevNum(ev.warnEndDay) == null) ev.warnEndDay = ev.startDay + ev.warnDays - 1;
  if (_wevNum(ev.fermentEndDay) == null) ev.fermentEndDay = ev.warnEndDay + ev.fermentDays;
  if (_wevNum(ev.endDay) == null) ev.endDay = ev.fermentEndDay + ev.effectDays;
  if (_wevNum(ev.revBaseYuan) == null || ev.revBaseYuan <= 0) ev.revBaseYuan = _wevRevBase();
  if (_wevNum(ev.dailyYuan) == null) {
    ev.dailyYuan = Math.round(ev.revBaseYuan * def.dailyPct * WEV_PARAMS.severityMul[ev.severity - 1]);
  }
  if (_wevNum(ev.intensity) == null || ev.intensity < 0) ev.intensity = 1;
  if (_wevNum(ev.trafficBase) == null) ev.trafficBase = def.traffic;
  if (_wevNum(ev.totalCostYuan) == null) ev.totalCostYuan = 0;
  if (_wevNum(ev.totalGainYuan) == null) ev.totalGainYuan = 0;
  if (_wevNum(ev.unpaidYuan) == null) ev.unpaidYuan = 0;
  if (_wevNum(ev.lastSettledDay) == null) ev.lastSettledDay = ev.startDay - 1;
  if (ev.choice !== null && (typeof ev.choice !== 'object' || !ev.choice.id)) ev.choice = null;
  if (ev.kind === 'preference') { /* 旧档品类归业态、占比补齐（v2.38） */
    ev.category = _wevPrefCategory(ev.category) || WEV_CATEGORIES[_wevHash('wev-cat|' + ev.startDay) % WEV_CATEGORIES.length];
    if (_wevNum(ev.categoryShare) == null || ev.categoryShare < 0 || ev.categoryShare > 1) {
      var cs = _wevCategoryShare(ev.category);
      ev.categoryShare = cs.share;
      if (ev.categoryStores == null) ev.categoryStores = cs.stores;
    }
  }
  if (typeof ev.title !== 'string' || !ev.title) ev.title = def.name;
  if (typeof ev.detail !== 'string') ev.detail = '';
  /* v2.41 字段自愈：旧档没有的保持为空，不凭空给旧事件安上波及城市 */
  ev.cities = _wevSanitizeCities(ev.cities);
  if (!ev.causedBy || typeof ev.causedBy !== 'object' || !ev.causedBy.id) ev.causedBy = null;
  if (_wevNum(ev.chainDepth) == null || ev.chainDepth < 0) ev.chainDepth = 0;
  ev.annual = !!def.annual || !!ev.annual;
  if (['reschedule', 'compensate'].indexOf(ev.makeup) < 0) ev.makeup = null;
  if (_wevNum(ev.makeupYear) == null) ev.makeupYear = null;
  return ev;
}
function _wevState(create) {
  var st = _wevRawState();
  if (!st) {
    if (!create) return null;
    st = { seq: 0, active: [], history: [], lastTickDay: null, cooldowns: {}, ledger: [], pendingChains: [], annualYears: {}, annualMakeup: null };
    try { GAME.state.worldEvents = st; } catch (e) { return st; }
    return st;
  }
  if (create) {
    var day = _wevDay();
    if (_wevNum(st.seq) == null || st.seq < 0) st.seq = 0;
    st.seq = Math.round(st.seq);
    if (!Array.isArray(st.active)) st.active = [];
    st.active = st.active.map(function (ev) { return _wevHealEvent(ev, day); })
      .filter(function (ev) { return !!ev; });
    if (!Array.isArray(st.history)) st.history = [];
    st.history = st.history.filter(function (ev) { return ev && typeof ev === 'object'; });
    if (_wevNum(st.lastTickDay) == null) st.lastTickDay = null;
    if (!st.cooldowns || typeof st.cooldowns !== 'object' || Array.isArray(st.cooldowns)) st.cooldowns = {};
    if (!Array.isArray(st.ledger)) st.ledger = [];
    if (!Array.isArray(st.pendingChains)) st.pendingChains = [];
    st.pendingChains = st.pendingChains.filter(function (c) {
      return c && typeof c === 'object' && WEV_KINDS[c.toKind] && _wevNum(c.dueDay) != null;
    });
    if (!st.annualYears || typeof st.annualYears !== 'object' || Array.isArray(st.annualYears)) st.annualYears = {};
    st.annualMakeup = _wevSanitizeMakeup(st.annualMakeup);
  }
  return st;
}
function _wevActiveRaw() {
  var st = _wevRawState();
  if (!st || !Array.isArray(st.active)) return [];
  return st.active.filter(function (ev) { return ev && typeof ev === 'object' && WEV_KINDS[ev.kind]; });
}
/* 阶段：预警（只有苗头）→ 发酵（一半劲头）→ 后果（全劲头）→ 已过去 */
function _wevPhase(ev, day) {
  if (day <= ev.warnEndDay) return '预警';
  if (day <= ev.fermentEndDay) return '发酵';
  if (day <= ev.endDay) return '后果';
  return '已过去';
}
function _wevPhaseFactor(ev, day) {
  var p = _wevPhase(ev, day);
  if (p === '发酵') return 0.5;
  if (p === '后果') return 1;
  return 0;
}
/* 只读口的阶段推算：旧档事件缺阶段字段时按发生日 + 该类事默认天数推，
 * 不写回状态（查看不落键），也不让影响凭空消失。 */
function _wevPhaseFactorRaw(ev, def, day) {
  var start = (_wevNum(ev.startDay) != null) ? Math.round(ev.startDay) : day;
  var warnEnd = (_wevNum(ev.warnEndDay) != null) ? ev.warnEndDay
    : start + ((_wevNum(ev.warnDays) != null) ? ev.warnDays : def.warnDays) - 1;
  var fermentEnd = (_wevNum(ev.fermentEndDay) != null) ? ev.fermentEndDay
    : warnEnd + ((_wevNum(ev.fermentDays) != null) ? ev.fermentDays : def.fermentDays);
  var sev = [1, 2, 3].indexOf(ev.severity) >= 0 ? ev.severity : 2;
  var end = (_wevNum(ev.endDay) != null) ? ev.endDay
    : fermentEnd + ((_wevNum(ev.effectDays) != null) ? ev.effectDays : def.effectDays + (sev - 1) * 3);
  return _wevPhaseFactor({ warnEndDay: warnEnd, fermentEndDay: fermentEnd, endDay: end }, day);
}

/* ================= 因果权重：读真实经营状态 =================
 * 返回该类事今天的触发权重倍数（1 = 平常）。只读，不落键。 */
function _wevWeight(kind) {
  var cash = _wevCash(), loan = _wevLoan(), stores = _wevStoreTotal();
  if (kind === 'bank') {
    /* 现金越紧、贷款越重，银行越容易收紧 */
    var w = 1;
    var _ps = stores ? cash / stores : cash; /* v4.17每店口径 */
    if (_ps < 30000) w += 2.2; else if (_ps < 60000) w += 1.2; else if (_ps < 100000) w += 0.5;
    if (loan > 3000000) w += 1.2; else if (loan > 1500000) w += 0.6;
    if (_ps > 300000) w = Math.max(0.35, w - 0.6);
    return w;
  }
  if (kind === 'manager') {
    /* 员工绩效低、负荷高、离职风险高的人多，店长越容易想走 */
    var list = _wevEmployees().filter(function (e) { return e && typeof e === 'object'; });
    if (!list.length) return 1;
    var perfSum = 0, perfN = 0, loadSum = 0, loadN = 0, riskN = 0;
    list.forEach(function (e) {
      if (_wevNum(e.perf) != null) { perfSum += e.perf; perfN++; }
      if (_wevNum(e.workload) != null) { loadSum += e.workload; loadN++; }
      if (e.risk === '高') riskN++;
    });
    var w2 = 1;
    if (perfN && perfSum / perfN < 65) w2 += 1.4; else if (perfN && perfSum / perfN < 75) w2 += 0.6;
    if (loadN && loadSum / loadN > 105) w2 += 1.0; else if (loadN && loadSum / loadN > 95) w2 += 0.4;
    if (list.length && riskN / list.length > 0.15) w2 += 0.8;
    return w2;
  }
  if (kind === 'district') {
    /* 某商圈门店越密，这片街面冷清的牵连越大，也越容易被盯上 */
    var counts = _wevDistrictCounts();
    var top = 0;
    Object.keys(counts).forEach(function (k) { if (counts[k] > top) top = counts[k]; });
    if (top >= 6) return 1.8;
    if (top >= 3) return 1.35;
    return 1;
  }
  if (kind === 'ingredient') return stores >= 60 ? 1.3 : (stores >= 20 ? 1.1 : 0.8);
  if (kind === 'rival') return stores >= 60 ? 1.25 : 1;
  if (kind === 'mall') return stores >= 40 ? 1.2 : 0.9;
  if (kind === 'preference') return 1.1;
  return 1;
}
function _wevDistrictCounts() {
  var counts = {};
  _wevStoreList().forEach(function (s) {
    var d = _wevStoreDistrict(s);
    if (d) counts[d] = (counts[d] || 0) + 1;
  });
  if (!Object.keys(counts).length) {
    try {
      var byCity = GAME.state.stores.byCity || {};
      Object.keys(byCity).forEach(function (c) {
        if (_wevNum(byCity[c]) > 0) counts[c] = byCity[c];
      });
      var gz = _wevNum(GAME.state.stores.gz);
      if (gz > 0) counts['广州'] = gz;
    } catch (e) {}
  }
  return counts;
}
/* 跨城波及（v2.41）：按门店登记数各城门店，逐城轻重由确定性哈希分三档，
 * 同一件事在不同城市闹的程度不一样；share 为该城门店占全公司的比例。 */
function _wevCityCounts() {
  /* 门店名单只登记了详细门店，各城总数另在 byCity/gz 里，两边取大合并，
   * 免得名单里只有广州就把其他城市的店漏掉。 */
  var counts = {};
  _wevStoreList().forEach(function (s) {
    if (s && s.city) counts[String(s.city)] = (counts[String(s.city)] || 0) + 1;
  });
  try {
    var byCity = GAME.state.stores.byCity || {};
    Object.keys(byCity).forEach(function (c) {
      if (_wevNum(byCity[c]) > 0) counts[c] = Math.max(counts[c] || 0, byCity[c]);
    });
    var gz = _wevNum(GAME.state.stores.gz);
    if (gz > 0) counts['广州'] = Math.max(counts['广州'] || 0, gz);
  } catch (e) {}
  return counts;
}
function _wevSanitizeCities(raw) {
  if (!Array.isArray(raw)) return null;
  var out = [];
  raw.forEach(function (c) {
    if (!c || typeof c !== 'object' || !c.city) return;
    out.push({
      city: String(c.city),
      share: Math.max(0, Math.min(1, _wevNum(c.share) != null ? c.share : 0)),
      weight: Math.max(0, Math.min(2, _wevNum(c.weight) != null ? c.weight : 1)),
      stores: _wevNum(c.stores) != null ? Math.round(c.stores) : null,
    });
  });
  return out.length ? out : null;
}
function _wevDeriveCities(kind, day, opts) {
  opts = opts || {};
  var given = _wevSanitizeCities(opts.cities);
  if (given) return given;
  var counts = _wevCityCounts();
  var total = Math.max(1, _wevStoreTotal());
  var keys = Object.keys(counts).sort(function (a, b) {
    return (counts[b] - counts[a]) || (_wevHash('wev-city|' + day + '|' + a) - _wevHash('wev-city|' + day + '|' + b));
  }).slice(0, 4);
  if (!keys.length) return [{ city: '广州', share: 1, weight: 1, stores: total }];
  var tiers = [0.6, 1, 1.3];
  return keys.map(function (city) {
    return {
      city: city, stores: counts[city],
      share: Math.max(0.01, Math.min(1, counts[city] / total)),
      weight: tiers[_wevHash('wev-cityw|' + kind + '|' + day + '|' + city) % 3],
    };
  });
}
function _wevCityText(cities) {
  if (!cities || !cities.length) return '';
  var sorted = cities.slice().sort(function (a, b) { return b.weight - a.weight; });
  var names = sorted.map(function (c) { return c.city; });
  if (names.length === 1) return '这事主要落在' + names[0] + '一带。';
  return names[0] + '一带闹得最明显，' + names.slice(1).join('、') + '也都受牵连，只是轻重不一样。';
}
/* 该事件对某家店的跨城轻重：店在波及城市里按该城档位，店不在则不受牵连；
 * 不给店（全公司口径）按各城门店占比摊；店没登记城市按波及城市平均档。 */
function _wevCityFactor(ev, store) {
  var cities = _wevSanitizeCities(ev && ev.cities);
  if (!cities) return 1;
  if (store && store.city) {
    var hit = null;
    cities.forEach(function (c) { if (c.city === String(store.city)) hit = c; });
    return hit ? hit.weight : 0;
  }
  if (store) {
    var wsum = 0, ssum = 0;
    cities.forEach(function (c) { wsum += c.weight * Math.max(c.share, 0.01); ssum += Math.max(c.share, 0.01); });
    return ssum > 0 ? wsum / ssum : 1;
  }
  var agg = 0;
  cities.forEach(function (c) { agg += c.share * c.weight; });
  return Math.min(1.5, agg);
}
/* 日期与天数互换（第 1 天 = 2026-05-04，与 store.js 锚点一致） */
function _wevDayOfDate(year, month, date) {
  var base = Date.UTC(2026, 4, 4);
  return Math.round((Date.UTC(year, month - 1, date) - base) / 86400000) + 1;
}
function _wevYearOfDay(day) {
  return new Date(Date.UTC(2026, 4, 4) + (day - 1) * 86400000).getUTCFullYear();
}
/* wevAnnualPlan(year)：今年的年度大事排在哪天、是哪一件（只读，不落键）。
 * 每年至多一件：已经发生过的年份 already=true；接手头半年不排。 */
function wevAnnualPlan(year, refDay) {
  var day = (_wevNum(refDay) != null && refDay > 0) ? Math.round(refDay) : _wevDay();
  year = (_wevNum(year) != null) ? Math.round(year) : _wevYearOfDay(day);
  var kind = WEV_ANNUAL_ORDER[_wevHash('wev-annual|' + year) % WEV_ANNUAL_ORDER.length];
  var month = 6 + (_wevHash('wev-annual-m|' + year) % 5); // 6–10 月冒头
  var date = 5 + (_wevHash('wev-annual-d|' + year) % 20);
  var scheduledDay = _wevDayOfDate(year, month, date);
  var st = _wevRawState();
  var already = !!(st && st.annualYears && st.annualYears[year]);
  var reason = '';
  if (already) reason = year + ' 年的大事已经发生过了，今年不会再有第二件。';
  else if (scheduledDay < WEV_PARAMS.annualMinDay) reason = '刚接手不久，先站稳脚跟，年度大事从下一年起算。';
  else if (day > scheduledDay + WEV_PARAMS.annualWindowDays) reason = year + ' 年的苗头已经过去了，今年的大事没有落到咱们头上。';
  var makeup = st ? _wevSanitizeMakeup(st.annualMakeup) : null;
  return {
    year: year, kind: kind, kindName: WEV_KINDS[kind].name,
    scheduledDay: scheduledDay, scheduledDate: _wevDate(scheduledDay),
    already: already, eligible: !reason, reason: reason,
    makeup: (makeup && makeup.year === year) ? _wevMakeupView(makeup, day) : null,
  };
}
/* ================= v2.42 年度大事错过补偿排期 =================
 * 补办单挂 st.annualMakeup（单槽）：{year, kind, scheduledDay, detectedDay,
 * deadlineDay, status: pending|queued|done|skipped|expired, revBaseYuan,
 * rescheduleCostYuan, compensateCostYuan, choice, paidYuan, eventId}。
 * 旧档没有这一键就是没有错过的大事，查看不落键。 */
function _wevSanitizeMakeup(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  if (!WEV_KINDS[raw.kind] || !WEV_KINDS[raw.kind].annual) return null;
  if (_wevNum(raw.year) == null || _wevNum(raw.scheduledDay) == null) return null;
  var status = ['pending', 'queued', 'done', 'skipped', 'expired'].indexOf(raw.status) >= 0
    ? raw.status : 'pending';
  return {
    year: Math.round(raw.year), kind: raw.kind,
    scheduledDay: Math.round(raw.scheduledDay),
    detectedDay: _wevNum(raw.detectedDay) != null ? Math.round(raw.detectedDay) : Math.round(raw.scheduledDay),
    deadlineDay: _wevNum(raw.deadlineDay) != null ? Math.round(raw.deadlineDay)
      : Math.round(raw.scheduledDay) + WEV_PARAMS.annualWindowDays + WEV_PARAMS.annualMakeup.offerDays,
    status: status,
    revBaseYuan: _wevNum(raw.revBaseYuan) > 0 ? Math.round(raw.revBaseYuan) : _wevRevBase(),
    rescheduleCostYuan: Math.max(0, Math.round(+raw.rescheduleCostYuan || 0)),
    compensateCostYuan: Math.max(0, Math.round(+raw.compensateCostYuan || 0)),
    choice: ['reschedule', 'compensate', 'skip'].indexOf(raw.choice) >= 0 ? raw.choice : null,
    paidYuan: Math.max(0, Math.round(+raw.paidYuan || 0)),
    eventId: raw.eventId ? String(raw.eventId) : null,
  };
}
function _wevMakeupView(m, day) {
  if (!m) return null;
  var def = WEV_KINDS[m.kind];
  var cash = _wevCash();
  var text = '';
  if (m.status === 'pending') {
    text = m.year + ' 年的「' + def.name + '」错过了苗头窗口，还没落到咱们头上。'
      + _wevDate(m.deadlineDay) + ' 前还能补：花 ' + _wevMoney(m.rescheduleCostYuan)
      + ' 补办延期（大事迟到发生，持续期只剩四分之三），或花 ' + _wevMoney(m.compensateCostYuan)
      + ' 办一场补偿活动（劲头减半、持续三周）；也可以放过今年，不花钱，今年就没有这件大事了。';
  } else if (m.status === 'queued') {
    text = '「' + def.name + '」的补办已经付了钱，眼下城里的事太多，等腾出空来就排上，不会白花。';
  } else if (m.status === 'done') {
    text = m.year + ' 年的「' + def.name + '」已经补办排上了。';
  } else if (m.status === 'skipped') {
    text = m.year + ' 年的「' + def.name + '」你决定放过了，今年不再补。';
  } else if (m.status === 'expired') {
    text = m.year + ' 年的「' + def.name + '」补办期限也过了，今年就这么错过了。';
  }
  return {
    year: m.year, kind: m.kind, kindName: def.name, status: m.status,
    scheduledDay: m.scheduledDay, scheduledDate: _wevDate(m.scheduledDay),
    detectedDay: m.detectedDay, deadlineDay: m.deadlineDay, deadlineDate: _wevDate(m.deadlineDay),
    daysLeft: Math.max(0, m.deadlineDay - day + 1),
    choice: m.choice, paidYuan: m.paidYuan, eventId: m.eventId,
    text: text,
    choices: m.status === 'pending' ? [
      { id: 'reschedule', label: '补办延期', costYuan: m.rescheduleCostYuan, affordable: cash >= m.rescheduleCostYuan,
        desc: '花钱把这件大事补排上：迟到发生，持续期只剩四分之三，苗头来得急，提前准备的时间也短了。' },
      { id: 'compensate', label: '办补偿活动', costYuan: m.compensateCostYuan, affordable: cash >= m.compensateCostYuan,
        desc: '不硬凑大事，花少一点办一场补救活动，劲头减半、持续三周，先把这一年的空缺补上一截。' },
      { id: 'skip', label: '放过今年', costYuan: 0, affordable: true,
        desc: '不花钱，今年就没有这件大事了，明年再看。' },
    ] : [],
  };
}
/* wevAnnualMakeup()：当前补办单只读视图，没有错过的大事返回 null，不落键。 */
function wevAnnualMakeup() {
  var st = _wevRawState();
  var m = st ? _wevSanitizeMakeup(st.annualMakeup) : null;
  return m ? _wevMakeupView(m, _wevDay()) : null;
}
/* 错过检测（日界调用）：窗口已过、今年大事没发生、还没生成过补办单，
 * 就生成一张。离线跳天回来才发现的，期限至少再留 graceDays 天。 */
function _wevDetectAnnualMiss(st, day) {
  var existing = _wevSanitizeMakeup(st.annualMakeup);
  if (existing && (existing.status === 'pending' || existing.status === 'queued')) return null;
  var years = [_wevYearOfDay(day) - 1, _wevYearOfDay(day)];
  for (var i = 0; i < years.length; i++) {
    var year = years[i];
    if (existing && existing.year === year) continue; /* 这一年已经补过/放过/过期，不再生成 */
    var plan = wevAnnualPlan(year, day);
    if (plan.scheduledDay < WEV_PARAMS.annualMinDay) continue; /* 接手头半年不排，也不补 */
    if (st.annualYears && st.annualYears[year]) continue;
    if (day <= plan.scheduledDay + WEV_PARAMS.annualWindowDays) continue;
    var revBase = _wevRevBase();
    var m = {
      year: year, kind: plan.kind, scheduledDay: plan.scheduledDay,
      detectedDay: day,
      deadlineDay: Math.max(
        plan.scheduledDay + WEV_PARAMS.annualWindowDays + WEV_PARAMS.annualMakeup.offerDays,
        day + WEV_PARAMS.annualMakeup.graceDays),
      status: 'pending', revBaseYuan: revBase,
      rescheduleCostYuan: Math.round(revBase * WEV_PARAMS.annualMakeup.rescheduleCostRevPct),
      compensateCostYuan: Math.round(revBase * WEV_PARAMS.annualMakeup.compensateCostRevPct),
      choice: null, paidYuan: 0, eventId: null,
    };
    st.annualMakeup = m;
    _wevFeed(year + ' 年的「' + plan.kindName + '」错过了苗头窗口。' + _wevDate(m.deadlineDay)
      + ' 前还能花钱补办延期或办补偿活动，不补就只能等明年。');
    _wevHist('战略', '今年的大事错过了苗头',
      year + ' 年的「' + plan.kindName + '」没在窗口里落到咱们头上，补办单已排好：'
      + _wevDate(m.deadlineDay) + ' 前可花 ' + _wevMoney(m.rescheduleCostYuan) + ' 补办延期，'
      + '或花 ' + _wevMoney(m.compensateCostYuan) + ' 办补偿活动，也可以放过今年。', null);
    return _wevMakeupView(m, day);
  }
  return null;
}
function _wevExpireMakeup(st, day) {
  var m = _wevSanitizeMakeup(st.annualMakeup);
  if (!m || m.status !== 'pending' || day <= m.deadlineDay) return false;
  m.status = 'expired';
  st.annualMakeup = m;
  _wevFeed(m.year + ' 年的「' + WEV_KINDS[m.kind].name + '」补办期限过了，今年就这么错过了，明年再看。');
  return true;
}
/* 把已付钱的补办真正排上：大事迟到发生（持续期打折）或补偿活动（减半三周）。 */
function _wevSpawnMakeupEvent(st, m, day) {
  var def = WEV_KINDS[m.kind];
  var P = WEV_PARAMS.annualMakeup;
  var opts = {
    day: day, force: true, crossCity: true, annualYear: m.year,
    makeup: m.choice, makeupYear: m.year,
  };
  if (m.choice === 'compensate') {
    opts.effectDays = P.compensateEffectDays;
    opts.warnDays = 2;
    opts.fermentDays = 2;
    opts.trafficBase = Math.round((1 + (def.traffic - 1) * P.compensateDevMul) * 1000) / 1000;
    opts.dailyMul = P.compensateDevMul;
    opts.titlePrefix = '补偿活动：';
    opts.detailPrefix = '今年的「' + def.name + '」错过了苗头，咱们花钱办了这场补偿活动先补上一截，劲头比正经大事小一半，持续三周。';
  } else {
    opts.effectDays = Math.max(7, Math.round(def.effectDays * P.rescheduleEffectMul));
    opts.warnDays = P.rescheduleWarnDays;
    opts.fermentDays = Math.max(2, def.fermentDays - 2);
    opts.titlePrefix = '补办：';
    opts.detailPrefix = '今年的「' + def.name + '」错过了苗头窗口，咱们花钱补办延期，它迟到了：持续期只剩四分之三，准备的时间也比别人短。';
  }
  var r = wevSpawn(m.kind, opts);
  if (r.ok) {
    m.status = 'done';
    m.eventId = r.event.id;
    st.annualMakeup = m;
  }
  return r;
}
/* wevAnnualMakeupRespond(choiceId)：对补办单拍板。花钱的先验现金，
 * 不够明确拒绝、零副作用；付了钱但城里事太多排不上就排队等空，
 * 钱不白花、补办不丢。 */
function wevAnnualMakeupRespond(choiceId) {
  var st = _wevState(true);
  var day = _wevDay();
  _wevExpireMakeup(st, day);
  var m = _wevSanitizeMakeup(st.annualMakeup);
  if (!m || m.status !== 'pending') {
    return { ok: false, reason: m && m.status === 'expired'
      ? '补办期限已经过了，今年这件大事就这么错过了'
      : '眼下没有错过的年度大事要补' };
  }
  if (['reschedule', 'compensate', 'skip'].indexOf(choiceId) < 0) {
    return { ok: false, reason: '没有这个补法' };
  }
  if (choiceId === 'skip') {
    m.status = 'skipped'; m.choice = 'skip';
    st.annualMakeup = m;
    _wevFeed(m.year + ' 年的「' + WEV_KINDS[m.kind].name + '」你决定放过了，今年不再补。');
    _wevHist('战略', '放过今年的大事',
      m.year + ' 年的「' + WEV_KINDS[m.kind].name + '」错过苗头后决定不补，省下补办的钱，今年就没有这件大事了。', null);
    _wevEmit();
    return { ok: true, makeup: _wevMakeupView(m, day), costYuan: 0, note: '放过今年，不花钱' };
  }
  var cost = choiceId === 'reschedule' ? m.rescheduleCostYuan : m.compensateCostYuan;
  if (_wevCash() < cost) {
    return { ok: false, reason: '账上现金 ' + _wevMoney(_wevCash()) + '，不够'
      + (choiceId === 'reschedule' ? '补办延期' : '办补偿活动') + '的 ' + _wevMoney(cost)
      + '，补办单还在，' + _wevDate(m.deadlineDay) + ' 前凑够钱还能补' };
  }
  var pay = _wevSpend(cost, (choiceId === 'reschedule' ? '补办延期' : '补偿活动')
    + '：「' + WEV_KINDS[m.kind].name + '」错过苗头后的补排');
  if (pay.paid < cost) {
    if (pay.paid > 0) _wevEarn(pay.paid, '补办没排上，退回刚付的钱');
    return { ok: false, reason: '这笔钱暂时付不出去，补办单还在，稍后再试' };
  }
  m.choice = choiceId;
  m.paidYuan = cost;
  st.annualMakeup = m;
  _wevLedger(st, day, { id: 'annual-makeup-' + m.year, kind: m.kind }, -cost,
    (choiceId === 'reschedule' ? '补办延期' : '补偿活动') + '：「' + WEV_KINDS[m.kind].name + '」');
  var busy = st.active.length >= WEV_PARAMS.maxActive
    || st.active.some(function (x) { return x.kind === m.kind; });
  if (busy) {
    m.status = 'queued';
    st.annualMakeup = m;
    _wevFeed('「' + WEV_KINDS[m.kind].name + '」的补办钱已经付了，眼下城里的事太多，等腾出空来就排上。');
    _wevEmit();
    return { ok: true, makeup: _wevMakeupView(m, day), costYuan: cost, queued: true,
      note: '钱付了，城里事太多先排队，腾出空就补上' };
  }
  var r = _wevSpawnMakeupEvent(st, m, day);
  if (!r.ok) {
    m.status = 'queued';
    st.annualMakeup = m;
    _wevEmit();
    return { ok: true, makeup: _wevMakeupView(m, day), costYuan: cost, queued: true,
      note: '钱付了，先排队，腾出空就补上' };
  }
  _wevHist('战略', (choiceId === 'reschedule' ? '补办今年的大事' : '办补偿活动'),
    m.year + ' 年的「' + WEV_KINDS[m.kind].name + '」错过苗头后花了 ' + _wevMoney(cost)
    + (choiceId === 'reschedule' ? '补办延期，大事迟到发生、持续期只剩四分之三。'
      : '办补偿活动，劲头减半、持续三周。'), -cost);
  _wevEmit();
  return { ok: true, makeup: _wevMakeupView(m, day), event: r.event, costYuan: cost,
    note: choiceId === 'reschedule' ? '补办排上了，大事迟到发生' : '补偿活动办起来了' };
}

/* 连锁展望（只读）：这件事收尾后可能牵出什么、隔几天、成事机会多大。 */
function _wevChainPlanFor(ev) {
  if (!ev || !WEV_CHAINS[ev.kind]) return null;
  if ((_wevNum(ev.chainDepth) || 0) >= WEV_PARAMS.chainMaxDepth) return null;
  var def = WEV_CHAINS[ev.kind];
  var intensity = _wevNum(ev.intensity) != null ? ev.intensity : 1;
  var sev = [1, 2, 3].indexOf(ev.severity) >= 0 ? ev.severity : 2;
  var guaranteed = sev >= 3 && intensity >= 1;
  var p = (def.p + (sev - 2) * 0.15 + (intensity >= 1 ? 0.2 : (intensity <= 0.45 ? -0.3 : 0))) * _wevPaceFactor();
  p = guaranteed ? 1 : Math.max(0.05, Math.min(0.9, p));
  var roll = _wevRoll('wev-chain|' + ev.id + '|' + ev.kind + '|' + def.to);
  return {
    fromId: ev.id, fromTitle: ev.title || WEV_KINDS[ev.kind].name, fromKind: ev.kind,
    toKind: def.to, toName: WEV_KINDS[def.to].name, delayDays: def.delayDays,
    p: Math.round(p * 100) / 100, roll: roll, guaranteed: guaranteed,
    willChain: guaranteed || roll < p, reason: def.reason,
    chainDepth: (_wevNum(ev.chainDepth) || 0) + 1,
  };
}
function wevChainOutlook(eventId) {
  var st = _wevRawState();
  var found = null;
  var pools = [].concat((st && Array.isArray(st.active)) ? st.active : [],
    (st && Array.isArray(st.history)) ? st.history : []);
  pools.forEach(function (ev) { if (ev && ev.id === eventId) found = ev; });
  if (!found) return null;
  var plan = _wevChainPlanFor(found);
  if (!plan) return { eventId: eventId, willChain: false, text: '这件事收尾之后，应该不会再牵出别的事。' };
  plan.eventId = eventId;
  plan.text = plan.guaranteed
    ? '这件事闹得太凶，收尾之后多半还会牵出「' + plan.toName + '」：' + plan.reason + '。'
    : '这件事收尾之后，有可能牵出「' + plan.toName + '」：' + plan.reason + '。应对得力，能把这条线掐断。';
  return plan;
}

/* wevTriggerChance(kind, day)：今天这类事的抽查口径（只读，供界面/测试核对）。
 * 保护期、并行上限、同类在场、冷却期都会把 wouldTrigger 压成 false 并写明缘由。 */
function wevTriggerChance(kind, day) {
  var def = WEV_KINDS[kind];
  day = (_wevNum(day) != null && day > 0) ? Math.round(day) : _wevDay();
  if (!def) return { kind: kind, day: day, ok: false, reason: '没有这类事', wouldTrigger: false };
  var weight = _wevWeight(kind);
  var p = Math.min(0.5, def.baseP * weight * _wevPaceFactor());
  var roll = _wevRoll('wev|' + day + '|' + kind);
  var st = _wevRawState();
  var active = _wevActiveRaw();
  var reason = '';
  if (day < WEV_PARAMS.startDay + WEV_PARAMS.protectDays) reason = '开局头一个月，城里先让你站稳脚跟';
  else if (active.length >= WEV_PARAMS.maxActive) reason = '眼下已经有 ' + active.length + ' 件事在闹，先处理完';
  else if (active.some(function (ev) { return ev.kind === kind; })) reason = '这类事正在发生';
  else if (st && st.cooldowns && _wevNum(st.cooldowns[kind]) != null && day <= st.cooldowns[kind]) {
    reason = '这类事刚过去不久，街面上还没缓过来';
  }
  return {
    kind: kind, day: day, ok: true, baseP: def.baseP, weight: Math.round(weight * 100) / 100,
    p: p, roll: roll, wouldTrigger: !reason && roll < p, reason: reason,
  };
}
/* wevTriggerScan(day)：今天会触发哪几类事（按确定性顺序，只读）。
 * 日界只取第一件发生，免得一天砸三件事。 */
function wevTriggerScan(day) {
  day = (_wevNum(day) != null && day > 0) ? Math.round(day) : _wevDay();
  var kinds = WEV_KIND_ORDER.slice().sort(function (a, b) {
    return _wevHash('wev-order|' + day + '|' + a) - _wevHash('wev-order|' + day + '|' + b);
  });
  var out = [];
  kinds.forEach(function (kind) {
    var c = wevTriggerChance(kind, day);
    if (c.wouldTrigger) out.push(kind);
  });
  return out;
}

/* ================= 事件发生：定目标、定分量、写标题 ================= */
function _wevPickManager(day) {
  var list = _wevEmployees().filter(function (e) { return e && typeof e === 'object' && e.name; });
  if (!list.length) return null;
  var managers = list.filter(function (e) {
    return /店长/.test(String(e.pos || '') + String(e.slot || ''));
  });
  var pool = managers.length ? managers : list.filter(function (e) { return e.level === '经理'; });
  if (!pool.length) pool = list;
  /* 越是绩效低、负荷高的人越可能想走；同分按哈希定人，可复现 */
  var scored = pool.map(function (e) {
    /* v2.38：期望月薪比现月薪高出 8% 以上的人，心里更容易动摇 */
    var payGap = (_wevNum(e.payWant) != null && _wevNum(e.salary) > 0) ? (e.payWant / e.salary - 1) * 100 : 0;
    var score = (100 - (_wevNum(e.perf) != null ? e.perf : 75))
      + Math.max(0, (_wevNum(e.workload) != null ? e.workload : 90) - 90)
      + (e.risk === '高' ? 25 : 0)
      + (payGap > 8 ? Math.min(30, (payGap - 8) * 2) : 0)
      + _wevRoll('wev-mgr|' + day + '|' + e.name) * 10;
    return { e: e, score: score };
  }).sort(function (a, b) { return b.score - a.score; });
  return scored[0].e;
}
function _wevPickDistrict(day) {
  var counts = _wevDistrictCounts();
  var keys = Object.keys(counts);
  if (!keys.length) return { district: '广州', storeCount: _wevStoreTotal(), share: 1 };
  keys.sort(function (a, b) {
    if (counts[b] !== counts[a]) return counts[b] - counts[a];
    return _wevHash('wev-dist|' + day + '|' + a) - _wevHash('wev-dist|' + day + '|' + b);
  });
  var total = _wevStoreTotal();
  return {
    district: keys[0], storeCount: counts[keys[0]],
    share: Math.max(0.05, Math.min(1, counts[keys[0]] / Math.max(1, total))),
  };
}
function _wevBuildEvent(st, kind, day, opts) {
  opts = opts || {};
  var def = WEV_KINDS[kind];
  var severity = [1, 2, 3].indexOf(opts.severity) >= 0 ? opts.severity
    : (function () {
        var r = _wevRoll('wev-sev|' + day + '|' + kind);
        return r < 0.35 ? 1 : (r < 0.8 ? 2 : 3);
      })();
  var revBase = _wevRevBase();
  st.seq++;
  var ev = {
    id: 'wev' + st.seq, kind: kind, severity: severity,
    startDay: day,
    warnDays: _wevNum(opts.warnDays) != null ? Math.max(0, Math.round(opts.warnDays)) : def.warnDays,
    fermentDays: _wevNum(opts.fermentDays) != null ? Math.max(0, Math.round(opts.fermentDays)) : def.fermentDays,
    effectDays: _wevNum(opts.effectDays) != null ? Math.max(1, Math.round(opts.effectDays))
      : def.effectDays + (severity - 1) * 3,
    revBaseYuan: revBase,
    dailyYuan: Math.round(revBase * def.dailyPct * WEV_PARAMS.severityMul[severity - 1]
      * (_wevNum(opts.dailyMul) != null ? opts.dailyMul : 1)),
    intensity: 1,
    trafficBase: _wevNum(opts.trafficBase) != null ? opts.trafficBase : def.traffic,
    choice: null, totalCostYuan: 0, totalGainYuan: 0, unpaidYuan: 0,
    lastSettledDay: day - 1, title: def.name, detail: '',
  };
  ev.warnEndDay = ev.startDay + ev.warnDays - 1;
  ev.fermentEndDay = ev.warnEndDay + ev.fermentDays;
  ev.endDay = ev.fermentEndDay + ev.effectDays;
  if (kind === 'ingredient') {
    ev.item = WEV_INGREDIENTS[_wevHash('wev-item|' + day) % WEV_INGREDIENTS.length];
    ev.title = ev.item + '价格往上窜';
    ev.detail = '供应商那边传来消息，' + ev.item + '的进价这几天一路往上走，'
      + _wevDate(ev.fermentEndDay + 1) + '起每家店的食材开支都要多出一截。';
  } else if (kind === 'rival') {
    ev.title = '对手推出低价产品';
    ev.detail = '街对面的对手挂出低价招牌，套餐价压得很低，不少路过的客人被勾了过去。';
  } else if (kind === 'manager') {
    var mgr = _wevPickManager(day);
    if (mgr) {
      ev.managerName = String(mgr.name);
      ev.managerId = mgr.id != null ? mgr.id : null;
      ev.targetSalaryYuan = _wevNum(mgr.salary) != null ? Math.round(mgr.salary) : 12000;
      ev.storeName = mgr.storeName || mgr.store || null;
      ev.title = ev.managerName + '想走';
      ev.detail = (ev.storeName ? ev.storeName + '的' : '') + '店长' + ev.managerName
        + '私下透了口风，外面有人开高价挖他，店里的人心已经有点浮动。';
    } else {
      ev.targetSalaryYuan = 12000;
      ev.title = '一位核心店长想走';
      ev.detail = '一位核心店长私下透了口风，外面有人开高价挖他，店里的人心已经有点浮动。';
    }
  } else if (kind === 'mall') {
    ev.title = '城里大型商业项目开业';
    ev.detail = '筹备了两年的大型商业项目马上开业，开业头几周人流会往那边涌，'
      + '是去分一杯羹还是看着客人被吸走，得早拿主意。';
  } else if (kind === 'bank') {
    ev.reserveYuan = Math.round(revBase * 2.5 * WEV_PARAMS.severityMul[severity - 1] / 1000) * 1000;
    ev.title = '银行收紧贷款';
    ev.detail = '往来银行的客户经理打来电话：这阵子放款收紧，新贷款利率要上浮、'
      + '额度要打折，账上还得留足 ' + _wevMoney(ev.reserveYuan) + ' 现金储备，留不够按日收风险管理费。';
  } else if (kind === 'preference') {
    ev.category = _wevPrefCategory(opts.category)
      || WEV_CATEGORIES[_wevHash('wev-cat|' + day) % WEV_CATEGORIES.length];
    var catShare = _wevCategoryShare(ev.category);
    ev.categoryShare = catShare.share;
    ev.categoryStores = catShare.stores;
    ev.title = '客人忽然爱吃' + ev.category;
    ev.detail = '这阵子客人点单的口味明显变了，' + ev.category + '到处排队，'
      + '咱们' + ev.category + '店的菜单上这类菜不多，这几家店进店的人眼看着少了；'
      + '其他业态的店倒没受什么影响。';
  } else if (kind === 'district') {
    var pick = _wevPickDistrict(day);
    ev.district = pick.district;
    ev.districtStores = pick.storeCount;
    ev.share = pick.share;
    ev.title = pick.district + '商圈冷清下来';
    ev.detail = pick.district + '一带这阵子街面冷清，空铺子一家接一家，'
      + '咱们在这片有 ' + pick.storeCount + ' 家店，门口的人流明显稀了。';
  } else if (kind === 'annualPolicy') {
    ev.title = '餐饮行业新规今年落地';
    ev.detail = '上面今年给餐饮行业立了新规矩，后厨、证照、用工都要按新标准来，'
      + '各家店都得花钱、花时间整改，拖到检查上门只会更被动。';
  } else if (kind === 'annualIndustry') {
    ev.title = '今年餐饮行业迎来大年';
    ev.detail = '今年出门吃饭的人明显多了，各家餐馆门口都排起队，'
      + '谁接得住这波客人，谁这一年就赚得盆满钵满。';
  } else if (kind === 'annualCity') {
    ev.title = '城市更新大工程今年开工';
    ev.detail = '城里今年要大动土木，老街区改造、道路拓宽一起上，'
      + '围挡一立就是大半年，靠街面人流吃饭的店都得想办法。';
  }
  /* 跨城波及：年度大事必然波及多城；日常事件仅在明确指定时跨城，
   * 免得旧口径的客流数字无故变化。 */
  ev.annual = !!def.annual;
  ev.cities = (def.annual || opts.crossCity || opts.cities)
    ? _wevDeriveCities(kind, day, opts) : null;
  if (ev.cities) ev.detail += _wevCityText(ev.cities);
  ev.causedBy = (opts.causedBy && typeof opts.causedBy === 'object' && opts.causedBy.id)
    ? { id: String(opts.causedBy.id), title: String(opts.causedBy.title || ''), kind: opts.causedBy.kind || null, reason: String(opts.causedBy.reason || '') }
    : null;
  ev.chainDepth = _wevNum(opts.chainDepth) != null ? Math.max(0, Math.round(opts.chainDepth)) : 0;
  ev.makeup = ['reschedule', 'compensate'].indexOf(opts.makeup) >= 0 ? opts.makeup : null;
  ev.makeupYear = _wevNum(opts.makeupYear) != null ? Math.round(opts.makeupYear) : null;
  if (opts.titlePrefix) ev.title = String(opts.titlePrefix) + ev.title;
  if (opts.detailPrefix) ev.detail = String(opts.detailPrefix) + ev.detail;
  if (ev.causedBy) {
    ev.detail += '这事的由头，是前阵子「' + ev.causedBy.title + '」闹出来的'
      + (ev.causedBy.reason ? '：' + ev.causedBy.reason + '。' : '。');
  }
  return ev;
}
/* wevSpawn(kind, opts)：让一件事现在发生（日界抽查命中时内部也走这里）。
 * 默认守并行上限与同类冷却；opts.force 可越过（供测试/集成调试），
 * opts.day / opts.severity 可指定发生日与分量。返回 {ok, event|reason}。 */
function wevSpawn(kind, opts) {
  opts = opts || {};
  if (!WEV_KINDS[kind]) return { ok: false, reason: '没有这类事' };
  var day = (_wevNum(opts.day) != null && opts.day > 0) ? Math.round(opts.day) : _wevDay();
  var st = _wevState(true);
  if (!opts.force) {
    if (st.active.length >= WEV_PARAMS.maxActive) {
      return { ok: false, reason: '眼下已经有 ' + st.active.length + ' 件事在闹，先处理完' };
    }
    if (st.active.some(function (ev) { return ev.kind === kind; })) {
      return { ok: false, reason: '这类事正在发生' };
    }
    if (_wevNum(st.cooldowns[kind]) != null && day <= st.cooldowns[kind]) {
      return { ok: false, reason: '这类事刚过去不久，街面上还没缓过来' };
    }
  }
  var annualYear = _wevNum(opts.annualYear) != null ? Math.round(opts.annualYear) : _wevYearOfDay(day);
  if (WEV_KINDS[kind].annual && !opts.allowRepeat) {
    if (st.annualYears[annualYear]) {
      return { ok: false, reason: annualYear + ' 年的大事已经发生过了，今年不会再有第二件' };
    }
  }
  var ev = _wevBuildEvent(st, kind, day, opts);
  if (ev.annual) st.annualYears[annualYear] = ev.id;
  st.active.push(ev);
  _wevFeed(ev.title + '：' + ev.detail);
  _wevHist(WEV_KINDS[kind].histKind, ev.title, ev.detail + '（' + _wevDate(day) + '先有了苗头）', null);
  _wevEmit();
  return { ok: true, event: _wevView(ev, day) };
}
/* wevSpawnAnnual(opts)：让今年的年度大事现在冒头。日界在苗头窗口内自动调用；
 * opts.force 可越过排期（供测试/集成调试），但每年至多一件的闸门不越，
 * 除非 opts.allowRepeat。年度大事必然跨城波及。 */
function wevSpawnAnnual(opts) {
  opts = opts || {};
  var day = (_wevNum(opts.day) != null && opts.day > 0) ? Math.round(opts.day) : _wevDay();
  var plan = wevAnnualPlan(_wevYearOfDay(day), day);
  if (!opts.force) {
    if (!plan.eligible) return { ok: false, reason: plan.reason, plan: plan };
    if (day < plan.scheduledDay || day > plan.scheduledDay + WEV_PARAMS.annualWindowDays) {
      return { ok: false, reason: '今年的大事预计 ' + plan.scheduledDate + ' 前后冒头，眼下还没到时候', plan: plan };
    }
  }
  var kind = WEV_KINDS[opts.kind] && WEV_KINDS[opts.kind].annual ? opts.kind : plan.kind;
  var r = wevSpawn(kind, {
    day: day, severity: opts.severity, force: !!opts.force,
    crossCity: true, cities: opts.cities, allowRepeat: !!opts.allowRepeat,
  });
  r.plan = plan;
  return r;
}

/* ================= 应对选项：成本与拍板 ================= */
function _wevChoiceDef(ev, choiceId) {
  var def = WEV_KINDS[ev.kind];
  if (!def) return null;
  for (var i = 0; i < def.choices.length; i++) {
    if (def.choices[i].id === choiceId) return def.choices[i];
  }
  return null;
}
/* 选项成本（元）：按事件分量/营收基数/店长月薪/贷款余额现算，界面预览与
 * 拍板扣款用同一口径。撤店不花钱，转让款另算。 */
function _wevChoiceCost(ev, cdef) {
  if (!cdef) return 0;
  var cost = 0;
  if (_wevNum(cdef.costDailyMul) != null) {
    /* 每日分量为 0 的事件（只改客流类）按营收基数的 0.8% 当每日分量 */
    var daily = ev.dailyYuan > 0 ? ev.dailyYuan : Math.round(ev.revBaseYuan * 0.008);
    cost += daily * cdef.costDailyMul;
  }
  if (_wevNum(cdef.costRevPct) != null) cost += ev.revBaseYuan * cdef.costRevPct;
  if (_wevNum(cdef.costSalaryMul) != null) cost += (ev.targetSalaryYuan || 12000) * cdef.costSalaryMul;
  if (_wevNum(cdef.costLoanPct) != null) {
    cost += Math.min(200000, Math.round(_wevLoan() * cdef.costLoanPct / 10000) * 10000);
  }
  return Math.round(cost);
}
function _wevLedger(st, day, ev, amountYuan, note) {
  st.ledger.push({ day: day, eventId: ev.id, kind: ev.kind, amountYuan: Math.round(amountYuan), note: note });
  if (st.ledger.length > WEV_PARAMS.ledgerCap) {
    st.ledger.splice(0, st.ledger.length - WEV_PARAMS.ledgerCap);
  }
}
/* wevRespond(eventId, choiceId)：玩家拍板。花钱的选项现金不够就明确拒绝、
 * 不留半截；拍板后后果轻重（intensity）、客流、持续天数随之真变，
 * 特殊选项落到真状态（店长月薪真涨 / 贷款真还 / 门店真撤）。 */
function wevRespond(eventId, choiceId) {
  var st = _wevState(true);
  var day = _wevDay();
  var ev = null;
  st.active.forEach(function (x) { if (x.id === eventId) ev = x; });
  if (!ev) return { ok: false, reason: '这件事已经过去了' };
  if (ev.choice) return { ok: false, reason: '这件事已经拍过板了：' + ev.choice.label };
  var cdef = _wevChoiceDef(ev, choiceId);
  if (!cdef) return { ok: false, reason: '没有这个应对办法' };
  var cost = _wevChoiceCost(ev, cdef);
  if (cost > 0 && _wevCash() < cost) {
    return { ok: false, reason: '账上现金 ' + _wevMoney(_wevCash()) + '，不够付「' + cdef.label + '」的 ' + _wevMoney(cost) + '，先想别的办法' };
  }
  if (ev.kind === 'bank' && choiceId === 'repay-early' && _wevLoan() <= 0) {
    return { ok: false, reason: '眼下没有贷款要还' };
  }
  var closeTarget = null;
  if (ev.kind === 'district' && choiceId === 'close-store') {
    var inDistrict = _wevStoreList().filter(function (s) {
      return _wevStoreDistrict(s) === ev.district;
    });
    if (!inDistrict.length) {
      return { ok: false, reason: ev.district + '一带的门店名单还没理清，撤店这事暂时办不了' };
    }
    inDistrict.sort(function (a, b) {
      return ((_wevNum(a.health) != null ? a.health : 80) - (_wevNum(b.health) != null ? b.health : 80))
        || ((_wevNum(a.revenue) != null ? a.revenue : 0) - (_wevNum(b.revenue) != null ? b.revenue : 0));
    });
    closeTarget = inDistrict[0];
  }
  /* 先落钱，再改后果；钱落不下去就不拍板 */
  var paid = 0, gained = 0, note = '';
  if (ev.kind === 'bank' && choiceId === 'repay-early' && cost > 0) {
    var repaid = 0;
    try {
      if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.money && typeof GAME.mut.money.repay === 'function') {
        repaid = GAME.mut.money.repay(cost) || 0;
      }
    } catch (e) { repaid = 0; }
    if (!repaid) return { ok: false, reason: '这笔贷款暂时还不进去，先看看账上' };
    paid = repaid;
    note = '提前还贷 ' + _wevMoney(repaid) + '，银行收紧的劲头松了一半';
  } else if (cost > 0) {
    var r = _wevSpend(cost, '应对「' + ev.title + '」：' + cdef.label);
    if (r.paid < cost) return { ok: false, reason: '账上现金不够付「' + cdef.label + '」的 ' + _wevMoney(cost) };
    paid = r.paid;
    note = '花了 ' + _wevMoney(paid) + ' ' + cdef.label;
  }
  if (closeTarget) {
    var salvage = Math.round(ev.revBaseYuan * 0.7);
    var list = null;
    try { list = GAME.state.stores.list; } catch (e) {}
    if (Array.isArray(list)) {
      var idx = list.indexOf(closeTarget);
      if (idx >= 0) list.splice(idx, 1);
      try {
        if (_wevNum(GAME.state.stores.total) > 0) GAME.state.stores.total--;
        if (closeTarget.city === '广州' && _wevNum(GAME.state.stores.gz) > 0) GAME.state.stores.gz--;
      } catch (e) {}
    }
    gained = _wevEarn(salvage, '撤店转让款：' + (closeTarget.name || ev.district + '门店'));
    ev.closedStoreName = closeTarget.name || null;
    note = '撤掉了' + (closeTarget.name || '一家店') + '，转让款 ' + _wevMoney(gained) + ' 进账';
  }
  if (ev.kind === 'manager' && choiceId === 'retain' && ev.managerName) {
    var emp = _wevEmployees().filter(function (e) {
      return e && (ev.managerId != null ? e.id === ev.managerId : e.name === ev.managerName);
    })[0];
    if (emp && _wevNum(emp.salary) != null) {
      emp.salary = Math.round(emp.salary * 1.15 / 100) * 100;
      ev.retainedSalaryYuan = emp.salary;
      note = ev.managerName + '留下了，月薪涨到 ' + _wevMoney(emp.salary);
    }
  }
  ev.choice = { id: cdef.id, label: cdef.label, day: day, costYuan: paid };
  ev.intensity = (_wevNum(cdef.intensity) != null) ? cdef.intensity : 1;
  if (_wevNum(cdef.traffic) != null) ev.trafficBase = cdef.traffic;
  if (_wevNum(cdef.dailyGainPct) != null) ev.dailyGainPct = cdef.dailyGainPct;
  if (_wevNum(cdef.shortenDays) != null && cdef.shortenDays > 0) {
    ev.endDay = Math.max(day + 1, ev.endDay - cdef.shortenDays);
    if (ev.fermentEndDay > ev.endDay) ev.fermentEndDay = ev.endDay;
    if (ev.warnEndDay > ev.endDay) ev.warnEndDay = ev.endDay;
  }
  ev.totalCostYuan += paid;
  ev.totalGainYuan += gained;
  if (paid > 0) _wevLedger(st, day, ev, -paid, '应对「' + ev.title + '」：' + cdef.label);
  if (gained > 0) _wevLedger(st, day, ev, gained, '撤店转让款：' + (ev.closedStoreName || ''));
  _wevHist(WEV_KINDS[ev.kind].histKind, '应对「' + ev.title + '」：' + cdef.label,
    (note || cdef.desc) + '。', paid > 0 ? -paid : (gained > 0 ? gained : null));
  _wevFeed('你拍了板：' + cdef.label + '，应对「' + ev.title + '」。');
  _wevEmit();
  return { ok: true, event: _wevView(ev, day), costYuan: paid, gainYuan: gained, note: note || cdef.desc };
}

/* ================= 对外影响口（只读，不落键） ================= */
/* wevFactors(store)：当前事件对客流与食材成本的合力。
 * store 给了就按店算（商圈冷清只牵连那片商圈的店）；不给就按门店占比摊。
 * 预警期不动，发酵期一半，后果期全劲头；拍板后的轻重已含在里面。 */
function wevFactors(store) {
  var day = _wevDay();
  var traffic = 1, costMul = 1;
  _wevActiveRaw().forEach(function (ev) {
    var def = WEV_KINDS[ev.kind];
    var f = _wevPhaseFactorRaw(ev, def, day);
    if (f <= 0) return;
    var intensity = _wevNum(ev.intensity) != null ? ev.intensity : 1;
    var base = _wevNum(ev.trafficBase) != null ? ev.trafficBase : def.traffic;
    var dev = (base - 1) * f;
    if (ev.kind === 'district') {
      if (store) {
        if (_wevStoreDistrict(store) !== ev.district) dev = 0;
      } else {
        dev = dev * (_wevNum(ev.share) != null ? ev.share : 0.2);
      }
    }
    if (ev.kind === 'preference') { /* 只牵连同业态的店（v2.38） */
      var cat = _wevPrefCategory(ev.category);
      var share = (_wevNum(ev.categoryShare) != null && ev.categoryShare >= 0 && ev.categoryShare <= 1)
        ? ev.categoryShare : _wevCategoryShare(cat).share;
      if (store) {
        var sk = _wevStoreKind(store);
        if (sk) { if (sk !== cat) dev = 0; }
        else dev = dev * share; // 这家店业态没登记，按全店占比摊，不一刀切
      } else {
        dev = dev * share;
      }
    }
    dev = dev * _wevCityFactor(ev, store); /* 跨城波及逐城轻重不同 */
    traffic *= (1 + dev);
    if (def.costMulAdd > 0) costMul *= _wevCostMulOne(ev, def, f, store);
  });
  traffic = Math.max(WEV_PARAMS.trafficMin, Math.min(WEV_PARAMS.trafficMax, traffic));
  costMul = Math.max(1, Math.min(WEV_PARAMS.ingredientCostCap, costMul));
  return { traffic: Math.round(traffic * 1000) / 1000, costMul: Math.round(costMul * 1000) / 1000 };
}
/* 一件事把食材钱抬高多少（v2.74）：涨幅 × 应对后的轻重 × 阶段劲头
 * （发酵一半、后果全额）× 轻重档 × 波及城市轻重。wevFactors 的展示
 * 合力与 wevIngredientCostMul 的真账出口共用这一条公式，不许两套数。 */
function _wevCostMulOne(ev, def, f, store) {
  var intensity = _wevNum(ev.intensity) != null ? ev.intensity : 1;
  var sev = [1, 2, 3].indexOf(ev.severity) >= 0 ? ev.severity : 2;
  return 1 + def.costMulAdd * intensity * f * WEV_PARAMS.severityMul[sev - 1] * _wevCityFactor(ev, store);
}
/* wevIngredientCostMul(store)：食材涨价落到菜品成本的唯一出口（v2.74）。
 * 只认食材涨价这一类事（新规整改那类额外开支仍走每日扣款，不混进菜价
 * 成本，免得一笔钱算两遍）；无事件 / 预警期 / 事件已过去恒为 1，开局
 * 零变化；多件叠加也封顶 ingredientCostCap。只读，不落键。消费处只有
 * dishUnitCost 一处（见 dish/dishes.js），供应商进价 dishInvUnitPrice
 * 不乘它——进货的钱与卖菜的食材钱是两笔账，乘两处就双计了。 */
function wevIngredientCostMul(store, day) {
  /* day 给了就按那一天算：菜品销量归属在次日清晨结算「刚结束那天」，
   * 那时事件可能已经收尾进历史，所以历史里的涨价事件也一并查，
   * 按阶段天数判断那天涨没涨，不让结算错过、也不重复算。 */
  day = (_wevNum(day) != null && day > 0) ? Math.round(day) : _wevDay();
  var mul = 1;
  var st = _wevRawState();
  var pool = _wevActiveRaw().concat(
    (st && Array.isArray(st.history)) ? st.history.filter(function (ev) {
      return ev && typeof ev === 'object' && ev.kind === 'ingredient';
    }) : []);
  var seen = {};
  pool.forEach(function (ev) {
    if (ev.kind !== 'ingredient' || seen[ev.id]) return;
    seen[ev.id] = true;
    var f = _wevPhaseFactorRaw(ev, WEV_KINDS.ingredient, day);
    if (f <= 0) return;
    mul *= _wevCostMulOne(ev, WEV_KINDS.ingredient, f, store);
  });
  mul = Math.max(1, Math.min(WEV_PARAMS.ingredientCostCap, mul));
  return Math.round(mul * 1000) / 1000;
}
/* 眼下食材涨价的说法（只读）：给菜品页 / 事件页明说因果用。
 * 没在涨返回 null，界面就不多这句话。 */
function wevIngredientCostNote() {
  var mul = wevIngredientCostMul();
  if (mul <= 1) return null;
  var pct = Math.round((mul - 1) * 100);
  var item = null;
  _wevActiveRaw().forEach(function (ev) {
    if (ev.kind === 'ingredient' && ev.item && !item) item = ev.item;
  });
  return {
    mul: mul, pct: pct, item: item,
    text: '这阵子' + (item || '食材') + '涨价，每道菜的食材钱跟着贵约 ' + pct
      + '%，卖一份多花一份；行情回落，成本也跟着落回来。',
  };
}
/* wevLoanPenalty()：银行收紧期间新贷款的条件（供银行域读，只读）。
 * 没有收紧事件时 active=false、各项为平常值。 */
function wevLoanPenalty() {
  var day = _wevDay();
  var out = { active: false, rateAddBp: 0, limitMul: 1, reserveYuan: 0, note: '银行那边风平浪静，贷款按平常条件走。' };
  _wevActiveRaw().forEach(function (ev) {
    if (ev.kind !== 'bank') return;
    var f = _wevPhaseFactorRaw(ev, WEV_KINDS.bank, day);
    if (f <= 0) return;
    var intensity = _wevNum(ev.intensity) != null ? ev.intensity : 1;
    var sev = [1, 2, 3].indexOf(ev.severity) >= 0 ? ev.severity : 2;
    out.active = true;
    out.rateAddBp = Math.round((40 + sev * 30) * intensity * f);
    out.limitMul = Math.round((1 - 0.15 * sev * intensity * f) * 100) / 100;
    out.reserveYuan = Math.round((ev.reserveYuan || 0) * intensity);
    out.note = '银行正收紧：新贷款利率上浮约 ' + out.rateAddBp + ' 个基点，额度打 '
      + Math.round(out.limitMul * 10) + ' 折，账上要留足 ' + _wevMoney(out.reserveYuan) + ' 现金储备。';
  });
  return out;
}

/* ================= 每日影响结算与结束复盘 ================= */
function _wevSettleDay(st, ev, day) {
  var out = { costYuan: 0, gainYuan: 0 };
  if (day <= ev.lastSettledDay || day > ev.endDay) return out;
  ev.lastSettledDay = day;
  var f = _wevPhaseFactor(ev, day);
  if (f <= 0) return out;
  var def = WEV_KINDS[ev.kind];
  /* 客流类影响记一笔估算（客人变少/变多折算的营收），复盘时明说；
   * 真金白银已经走客流进营收，这里不再扣钱，免得同一笔算两遍。 */
  var dev = (ev.trafficBase - 1) * f;
  if (ev.kind === 'district') dev = dev * (_wevNum(ev.share) != null ? ev.share : 0.2);
  if (ev.kind === 'preference') dev = dev * ((_wevNum(ev.categoryShare) != null) ? ev.categoryShare : _wevCategoryShare(_wevPrefCategory(ev.category)).share);
  dev = dev * _wevCityFactor(ev, null);
  if (dev !== 0) ev.estTrafficYuan = Math.round((ev.estTrafficYuan || 0) + ev.revBaseYuan * dev);
  var amount = 0, note = '';
  if (ev.kind === 'ingredient') {
    /* v2.74 防双计：食材涨价的钱改走菜品成本（wevIngredientCostMul →
     * dishUnitCost → 配方成本差额进门店结算），这里不再每日扣一笔。
     * 只记一笔估算供复盘说法（按日营收基数 × 平常食材钱占比三成八
     * × 今日涨幅估），估算不落现金、不进 totalCostYuan。 */
    var mulToday = _wevCostMulOne(ev, def, f, null);
    ev.estIngredientYuan = Math.round((ev.estIngredientYuan || 0)
      + ev.revBaseYuan * 0.38 * (mulToday - 1));
  } else if (def.dailyPct > 0 && ev.dailyYuan > 0) {
    amount = Math.round(ev.dailyYuan * ev.intensity * f);
    note = '店长动荡，今日门店效率损失';
  } else if (ev.kind === 'bank') {
    var reserve = Math.round((ev.reserveYuan || 0) * ev.intensity);
    var shortfall = Math.max(0, reserve - _wevCash());
    amount = Math.min(Math.round(ev.revBaseYuan * 0.01), Math.round(shortfall * 0.001 * f));
    note = '现金储备离银行要求的 ' + _wevMoney(reserve) + ' 还差 ' + _wevMoney(shortfall) + '，今日风险管理费';
  }
  if (amount > 0) {
    var r = _wevSpend(amount, '「' + ev.title + '」：' + note);
    ev.totalCostYuan += r.paid;
    ev.unpaidYuan += r.short;
    out.costYuan = r.paid;
    _wevLedger(st, day, ev, -r.paid,
      note + (r.short > 0 ? '（现金不够，还有 ' + _wevMoney(r.short) + ' 没付上，记在未付账上）' : ''));
  }
  if (_wevNum(ev.dailyGainPct) > 0) {
    var gain = Math.round(ev.revBaseYuan * ev.dailyGainPct * f);
    var got = _wevEarn(gain, '「' + ev.title + '」：新商场人流带来的额外进账');
    ev.totalGainYuan += got;
    out.gainYuan = got;
    if (got > 0) _wevLedger(st, day, ev, got, '新商场人流带来的额外进账');
  }
  return out;
}
function _wevFinalize(st, ev, day) {
  var def = WEV_KINDS[ev.kind];
  var extra = '';
  if (ev.kind === 'manager' && ev.managerName && (!ev.choice || ev.choice.id !== 'retain')) {
    var list = _wevEmployees();
    var emp = list.filter(function (e) {
      return e && (ev.managerId != null ? e.id === ev.managerId : e.name === ev.managerName);
    })[0];
    if (emp) {
      var left = false;
      try {
        if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.employees
          && typeof GAME.mut.employees.leave === 'function') {
          GAME.mut.employees.leave(emp);
          left = list.indexOf(emp) < 0;
        }
      } catch (e) {}
      if (!left) {
        var idx = list.indexOf(emp);
        if (idx >= 0) list.splice(idx, 1);
      }
      extra = ev.managerName + '正式离职，' + (ev.choice && ev.choice.id === 'promote-deputy'
        ? '副手已经顶了上来。' : '店里得赶紧找人顶上。');
    }
  }
  var parts = [];
  parts.push(ev.choice ? '你当时拍板「' + ev.choice.label + '」' : '你一直没拍板，硬扛到底');
  if (ev.totalCostYuan > 0) parts.push('前后共花了 ' + _wevMoney(ev.totalCostYuan));
  if (ev.kind === 'ingredient' && ev.estIngredientYuan > 0) {
    parts.push('涨价那阵子每道菜的食材钱都跟着贵，估算一共多花约 '
      + _wevMoney(ev.estIngredientYuan) + '，都算在卖出的菜的成本里了');
  }
  if (ev.totalGainYuan > 0) parts.push('进账 ' + _wevMoney(ev.totalGainYuan));
  if (ev.unpaidYuan > 0) parts.push('还有 ' + _wevMoney(ev.unpaidYuan) + ' 没付上，记在未付账上');
  if (ev.estTrafficYuan) {
    parts.push('客人' + (ev.estTrafficYuan < 0 ? '少来' : '多来') + '折算营收约 '
      + _wevMoney(Math.abs(ev.estTrafficYuan)));
  }
  if (!parts.length || (parts.length === 1 && !ev.totalCostYuan && !ev.estTrafficYuan)) {
    parts.push('没掀起多大浪');
  }
  ev.endedDay = ev.endDay;
  ev.review = '「' + ev.title + '」过去了。' + parts.join('，') + '。' + extra;
  st.active = st.active.filter(function (x) { return x.id !== ev.id; });
  st.history.push(ev);
  if (st.history.length > WEV_PARAMS.historyCap) {
    st.history.splice(0, st.history.length - WEV_PARAMS.historyCap);
  }
  st.cooldowns[ev.kind] = ev.endDay + def.cooldownDays;
  /* 连锁反应：收尾时按由头排下一件，隔几天冒头；排队写进状态，读档不丢。
   * 下一件真发生时带上 causedBy，玩家能看到来龙去脉。 */
  var plan = _wevChainPlanFor(ev);
  ev.chainPlan = plan ? {
    toKind: plan.toKind, toName: plan.toName, willChain: plan.willChain,
    dueDay: plan.willChain ? ev.endDay + plan.delayDays : null, reason: plan.reason,
  } : null;
  if (plan && plan.willChain) {
    if (!Array.isArray(st.pendingChains)) st.pendingChains = [];
    var dupChain = st.pendingChains.some(function (c) { return c.fromId === ev.id; });
    if (!dupChain) {
      st.pendingChains.push({
        fromId: ev.id, fromTitle: ev.title, fromKind: ev.kind,
        toKind: plan.toKind, toName: plan.toName, reason: plan.reason,
        dueDay: ev.endDay + plan.delayDays, chainDepth: plan.chainDepth,
      });
      if (st.pendingChains.length > WEV_PARAMS.pendingChainCap) {
        st.pendingChains.splice(0, st.pendingChains.length - WEV_PARAMS.pendingChainCap);
      }
    }
    ev.review += '这事还没完：' + plan.reason + '，接下来恐怕还会牵出「' + plan.toName + '」。';
  }
  _wevFeed(ev.review);
  /* 应对复盘进决策历史：拍了什么板、花了多少、客人多少、由头是什么，一并记下 */
  var reviewDetail = '应对复盘：' + ev.review
    + (ev.causedBy ? '这件事的由头是前阵子「' + ev.causedBy.title + '」。' : '')
    + (ev.cities ? _wevCityText(ev.cities) : '');
  /* 决策历史的金额：食材涨价多花的钱走菜品成本、不进 totalCostYuan，
   * 这里按估算一并记负，免得复盘看起来像没花钱（正文已写明是估算）。 */
  _wevHist(def.histKind, '「' + ev.title + '」告一段落', reviewDetail,
    (ev.totalGainYuan - ev.totalCostYuan
      - (ev.kind === 'ingredient' ? (ev.estIngredientYuan || 0) : 0)) || null);
  ev.reviewRecorded = true;
  return ev;
}
/* wevTick(day)：日界推进。逐日补齐（跳天最多补 tickMaxDays 天）：
 * 先结算每件在闹的事当天的真影响、把到期的事收尾复盘，再抽查今天
 * 有没有新事发生。同日重复 tick 不重复扣钱、不重复触发。 */
function wevTick(day) {
  day = (_wevNum(day) != null && day > 0) ? Math.round(day) : _wevDay();
  var st = _wevState(true);
  var result = {
    day: day, skipped: false, fromDay: day, truncated: false,
    spawned: [], ended: [], costYuan: 0, gainYuan: 0, chains: [], annual: null,
    annualMakeup: null, annualMakeupOffer: null, annualMakeupExpired: false,
  };
  if (st.lastTickDay != null && day <= st.lastTickDay) {
    result.skipped = true;
    return result;
  }
  var from = st.lastTickDay == null ? day : st.lastTickDay + 1;
  if (day - from + 1 > WEV_PARAMS.tickMaxDays) {
    from = day - WEV_PARAMS.tickMaxDays + 1;
    result.truncated = true;
  }
  result.fromDay = from;
  for (var d = from; d <= day; d++) {
    var snapshot = st.active.slice();
    for (var i = 0; i < snapshot.length; i++) {
      var ev = snapshot[i];
      if (st.active.indexOf(ev) < 0) continue;
      if (ev.endDay < d) {
        /* 跳天越过了结束日：把没结算的影响天数补齐再复盘（天数有界） */
        for (var md = Math.max(ev.lastSettledDay + 1, ev.startDay); md <= ev.endDay; md++) {
          var ms = _wevSettleDay(st, ev, md);
          result.costYuan += ms.costYuan;
          result.gainYuan += ms.gainYuan;
        }
        result.ended.push(_wevFinalize(st, ev, d).id);
      } else {
        var s = _wevSettleDay(st, ev, d);
        result.costYuan += s.costYuan;
        result.gainYuan += s.gainYuan;
      }
    }
    /* 已付钱的年度大事补办排队中：腾出空先把它排上，不让钱白花 */
    var makeupSpawned = false;
    var queuedMakeup = _wevSanitizeMakeup(st.annualMakeup);
    if (queuedMakeup && queuedMakeup.status === 'queued'
        && st.active.length < WEV_PARAMS.maxActive
        && !st.active.some(function (x) { return x.kind === queuedMakeup.kind; })) {
      var mr = _wevSpawnMakeupEvent(st, queuedMakeup, d);
      if (mr.ok) {
        result.spawned.push(mr.event.id);
        result.annualMakeup = mr.event.id;
        makeupSpawned = true;
      }
    }
    /* 连锁反应到日子先冒头（带由头）；同类还在闹/冷却没过/并行已满就顺延，
     * 不硬挤、不丢线。这一天牵出了新事，就不再随机抽查，免得一天砸两件。 */
    var chainSpawned = makeupSpawned;
    if (Array.isArray(st.pendingChains) && st.pendingChains.length) {
      var due = st.pendingChains.filter(function (c) { return c.dueDay <= d; });
      for (var ci = 0; ci < due.length && !chainSpawned; ci++) {
        var chain = due[ci];
        var blocked = st.active.length >= WEV_PARAMS.maxActive
          || st.active.some(function (x) { return x.kind === chain.toKind; })
          || (_wevNum(st.cooldowns[chain.toKind]) != null && d <= st.cooldowns[chain.toKind]);
        if (blocked) { chain.dueDay = d + 1; continue; }
        var cr = wevSpawn(chain.toKind, {
          day: d, chainDepth: chain.chainDepth,
          causedBy: { id: chain.fromId, title: chain.fromTitle, kind: chain.fromKind, reason: chain.reason },
        });
        if (cr.ok) {
          st.pendingChains = st.pendingChains.filter(function (c) { return c !== chain; });
          result.spawned.push(cr.event.id);
          result.chains.push(cr.event.id);
          chainSpawned = true;
        } else chain.dueDay = d + 1;
      }
    }
    var spawnedToday = chainSpawned;
    if (!spawnedToday) {
      var hits = wevTriggerScan(d);
      if (hits.length) {
        var spawned = wevSpawn(hits[0], { day: d });
        if (spawned.ok) { result.spawned.push(spawned.event.id); spawnedToday = true; }
      }
    }
    /* 年度大事：苗头窗口内自动冒头，每年至多一件。当天已有新事就顺延到
     * 窗口内的下一天，不抢日常事件的头条。 */
    if (!spawnedToday && d >= WEV_PARAMS.annualMinDay) {
      var aplan = wevAnnualPlan(_wevYearOfDay(d), d);
      if (aplan.eligible && d >= aplan.scheduledDay
        && d <= aplan.scheduledDay + WEV_PARAMS.annualWindowDays
        && st.active.length < WEV_PARAMS.maxActive) {
        var ar = wevSpawnAnnual({ day: d });
        if (ar.ok) {
          result.spawned.push(ar.event.id);
          result.annual = ar.event.id;
        }
      }
    }
  }
  /* 年度大事错过补偿排期：补办单过期先处理，再检测有没有新错过的大事；
   * 跳天越过窗口回来才发现的，期限至少再留 30 天，不因离线永久损失。 */
  result.annualMakeupExpired = _wevExpireMakeup(st, day);
  result.annualMakeupOffer = _wevDetectAnnualMiss(st, day);
  st.lastTickDay = day;
  _wevEmit();
  return result;
}

/* ================= 只读视图 ================= */
function _wevImpactText(ev, day) {
  var phase = _wevPhase(ev, day);
  var f = _wevPhaseFactor(ev, day);
  if (phase === '已过去') return ev.review || '这件事已经过去了。';
  var when = phase === '预警'
    ? '眼下只是苗头，' + _wevDate(ev.warnEndDay + 1) + '起开始发酵，现在拍板还来得及。'
    : (phase === '发酵' ? '已经开始发酵，影响先来一半。' : '影响正在全劲头上。');
  var what = '';
  if (ev.kind === 'ingredient') {
    if (f <= 0) {
      what = (ev.item || '食材') + '有涨价的苗头，还没涨到菜上；真涨起来，每道菜的食材钱会跟着贵。';
    } else {
      var pctNow = Math.round((_wevCostMulOne(ev, WEV_KINDS.ingredient, f, null) - 1) * 100);
      what = '这阵子' + (ev.item || '食材') + '涨价，每道菜的食材钱跟着贵约 ' + pctNow
        + '%，卖一份多花一份，账都算在菜的成本里；行情回落，成本也跟着落回来。';
    }
  } else if (ev.kind === 'manager') {
    what = '店里人心浮动，每天效率损失约 ' + _wevMoney(Math.round(ev.dailyYuan * ev.intensity)) + '。';
  } else if (ev.kind === 'bank') {
    what = '新贷款利率上浮、额度打折，账上要留足 ' + _wevMoney(Math.round((ev.reserveYuan || 0) * ev.intensity))
      + ' 现金储备，留不够按日收风险管理费。';
  } else {
    var pct = Math.round(Math.abs(ev.trafficBase - 1) * 100);
    if (pct === 0) what = '客人来去暂时没什么变化。';
    else if (ev.kind === 'preference') {
      var catName = _wevPrefCategory(ev.category) || '这类';
      what = catName + '店进店的客人' + (ev.trafficBase < 1 ? '少了约 ' : '多了约 ') + pct
        + '%，其他业态的店不受影响。';
    } else what = (ev.kind === 'district' ? (ev.district || '这片商圈') + '一带的店' : '各家店')
      + '进店的客人' + (ev.trafficBase < 1 ? '少了约 ' : '多了约 ') + pct + '%。';
    if (_wevNum(ev.dailyGainPct) > 0) {
      what += '另外每天还有约 ' + _wevMoney(Math.round(ev.revBaseYuan * ev.dailyGainPct)) + ' 的额外进账。';
    }
  }
  return when + what + (f > 0 && ev.endDay >= day ? '预计 ' + _wevDate(ev.endDay) + ' 前后过去。' : '');
}
function _wevView(ev, day) {
  var def = WEV_KINDS[ev.kind] || {};
  var view = {
    id: ev.id, kind: ev.kind, kindName: def.name || ev.kind,
    title: ev.title || def.name || '', detail: ev.detail || '',
    severity: ev.severity || 2,
    phase: _wevPhase(ev, day),
    startDay: ev.startDay, warnEndDay: ev.warnEndDay,
    fermentEndDay: ev.fermentEndDay, endDay: ev.endDay,
    daysLeft: Math.max(0, (ev.endDay || day) - day + 1),
    impactText: _wevImpactText(ev, day),
    choice: ev.choice || null,
    dailyYuan: ev.dailyYuan || 0,
    estIngredientYuan: ev.estIngredientYuan || 0,
    totalCostYuan: ev.totalCostYuan || 0,
    totalGainYuan: ev.totalGainYuan || 0,
    unpaidYuan: ev.unpaidYuan || 0,
    district: ev.district || null, category: ev.category || null,
    categoryShare: (_wevNum(ev.categoryShare) != null) ? ev.categoryShare : null,
    categoryStores: (ev.categoryStores != null) ? ev.categoryStores : null,
    managerName: ev.managerName || null, storeName: ev.storeName || null,
    reserveYuan: ev.reserveYuan || 0,
    endedDay: ev.endedDay || null, review: ev.review || null,
    annual: !!ev.annual,
    effectDays: ev.effectDays || null, trafficBase: (_wevNum(ev.trafficBase) != null) ? ev.trafficBase : null,
    makeup: ev.makeup || null, makeupYear: ev.makeupYear || null,
    cities: _wevSanitizeCities(ev.cities),
    cityText: _wevCityText(_wevSanitizeCities(ev.cities)),
    causedBy: ev.causedBy || null,
    chainDepth: _wevNum(ev.chainDepth) || 0,
    chainText: ev.causedBy
      ? '来龙去脉：这事是前阵子「' + ev.causedBy.title + '」牵出来的'
        + (ev.causedBy.reason ? '——' + ev.causedBy.reason + '。' : '。')
      : '',
    chainOutlook: (function () {
      var p = _wevChainPlanFor(ev);
      if (!p || _wevPhase(ev, day) === '已过去') return '';
      return p.guaranteed
        ? '这件事闹得太凶，收尾之后多半还会牵出「' + p.toName + '」，早做打算。'
        : '这件事收尾之后有可能牵出「' + p.toName + '」，应对得力能把这条线掐断。';
    })(),
    choices: [],
  };
  if (view.phase !== '已过去' && !ev.choice && def.choices) {
    view.choices = def.choices.map(function (c) {
      var cost = _wevChoiceCost(ev, c);
      return {
        id: c.id, label: c.label, desc: c.desc, costYuan: cost,
        affordable: cost <= _wevCash(),
      };
    });
  }
  return view;
}
/* wevOverview()：整页只读视图，查看不落键。 */
function wevOverview() {
  var day = _wevDay();
  var st = _wevRawState();
  var active = _wevActiveRaw().map(function (ev) { return _wevView(_wevHealView(ev, day), day); })
    .sort(function (a, b) { return a.startDay - b.startDay; });
  var history = (st && Array.isArray(st.history) ? st.history : [])
    .filter(function (ev) { return ev && typeof ev === 'object' && WEV_KINDS[ev.kind]; })
    .slice(-20).reverse()
    .map(function (ev) { return _wevView(_wevHealView(ev, day), day); });
  var ledger = (st && Array.isArray(st.ledger) ? st.ledger : []).slice(-20).reverse();
  var pendingChains = (st && Array.isArray(st.pendingChains) ? st.pendingChains : [])
    .filter(function (c) { return c && WEV_KINDS[c.toKind]; })
    .map(function (c) {
      return {
        fromId: c.fromId, fromTitle: c.fromTitle, toKind: c.toKind,
        toName: c.toName || WEV_KINDS[c.toKind].name, reason: c.reason || '',
        dueDay: c.dueDay, dueDate: _wevDate(c.dueDay),
        text: '「' + c.fromTitle + '」的余波还没散：' + (c.reason || '')
          + '，预计 ' + _wevDate(c.dueDay) + ' 前后还会牵出「' + (c.toName || WEV_KINDS[c.toKind].name) + '」。',
      };
    });
  return {
    day: day, active: active, activeCount: active.length, history: history,
    factors: wevFactors(), loanPenalty: wevLoanPenalty(), ledger: ledger,
    pendingChains: pendingChains, annualPlan: wevAnnualPlan(_wevYearOfDay(day), day),
    annualMakeup: wevAnnualMakeup(),
  };
}
/* 只读视图用的浅补齐：复制一份补默认字段，不写回状态（查看不落键/不改档） */
function _wevHealView(ev, day) {
  var copy = {};
  Object.keys(ev).forEach(function (k) { copy[k] = ev[k]; });
  return _wevHealEvent(copy, day) || copy;
}

/* ================= 界面：城里的动静 ================= */
var _wevBox = null;
function _wevToast(msg) {
  try { if (typeof toastMsg === 'function' && msg) toastMsg(msg); } catch (e) {}
}
function _wevConfirm(text) {
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') {
      return !!window.confirm(text);
    }
    if (typeof confirm === 'function') return !!confirm(text);
  } catch (e) {}
  return true;
}
function wevRespondUI(eventId, choiceId) {
  var ov = wevOverview();
  var ev = null;
  ov.active.forEach(function (x) { if (x.id === eventId) ev = x; });
  var choice = ev ? ev.choices.filter(function (c) { return c.id === choiceId; })[0] : null;
  if (choice && choice.costYuan >= 50000
    && !_wevConfirm('「' + choice.label + '」要花 ' + _wevMoney(choice.costYuan) + ' 公司现金，拍板之后不能反悔，确定吗？')) {
    return false;
  }
  var r = null;
  try {
    r = (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.worldEvents)
      ? GAME.mut.worldEvents.respond(eventId, choiceId) : wevRespond(eventId, choiceId);
  } catch (e) { r = { ok: false, reason: '这事暂时办不了' }; }
  _wevToast(r && r.ok ? (r.note || '已经拍板') : ((r && r.reason) || '这事暂时办不了'));
  if (_wevBox) wevHome(_wevBox);
  return !!(r && r.ok);
}
function wevAnnualMakeupUI(choiceId) {
  var mk = wevAnnualMakeup();
  var choice = mk ? mk.choices.filter(function (c) { return c.id === choiceId; })[0] : null;
  if (choice && choice.costYuan >= 50000
    && !_wevConfirm('「' + choice.label + '」要花 ' + _wevMoney(choice.costYuan) + ' 公司现金，拍板之后不能反悔，确定吗？')) {
    return false;
  }
  var r = null;
  try {
    r = (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.worldEvents && GAME.mut.worldEvents.annualMakeupRespond)
      ? GAME.mut.worldEvents.annualMakeupRespond(choiceId) : wevAnnualMakeupRespond(choiceId);
  } catch (e) { r = { ok: false, reason: '这事暂时办不了' }; }
  _wevToast(r && r.ok ? (r.note || '已经拍板') : ((r && r.reason) || '这事暂时办不了'));
  if (_wevBox) wevHome(_wevBox);
  return !!(r && r.ok);
}
function wevHome(B) {
  if (!B) return false;
  _wevBox = B;
  try {
    if (typeof $ === 'function') {
      var sub = $('#sheetSub');
      if (sub) sub.textContent = '街面上每天都有新消息';
    }
  } catch (e) {}
  var ov = wevOverview();
  var h = '';
  var f = ov.factors;
  if (ov.activeCount && (f.traffic !== 1 || f.costMul !== 1 || ov.loanPenalty.active)) {
    var bits = [];
    if (f.traffic < 1) bits.push('进店的客人比平常少约 ' + Math.round((1 - f.traffic) * 100) + '%');
    if (f.traffic > 1) bits.push('进店的客人比平常多约 ' + Math.round((f.traffic - 1) * 100) + '%');
    var ingNote = wevIngredientCostNote();
    if (ingNote) bits.push(ingNote.text);
    if (ov.loanPenalty.active) bits.push(ov.loanPenalty.note);
    if (bits.length) {
      h += '<div class="alertStrip"><span class="alertChip">眼下城里的动静：'
        + _wevEsc(bits.join('；')) + '</span></div>';
    }
  }
  if (!ov.active.length) {
    h += '<div class="miniCard glass"><h4>这阵子城里风平浪静</h4>'
      + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + '街面上的客人照常来，供应商、银行和对手那边都没什么动静。'
      + '真有事发生，会先在这里冒出苗头，你有几天时间提前拿主意，不用等火烧到门口。</div></div>';
  }
  ov.active.forEach(function (ev) {
    h += '<div class="miniCard glass"><h4>' + _wevEsc(ev.title)
      + (ev.annual ? ' <span class="pill">今年的大事</span>' : '')
      + ' <span class="pill">' + _wevEsc(ev.phase) + '</span>'
      + ' <span class="pill">还剩约 ' + ev.daysLeft + ' 天</span></h4>'
      + '<div style="font-size:12.5px;line-height:1.7">' + _wevEsc(ev.detail) + '</div>'
      + (ev.chainText ? '<div style="font-size:12.5px;line-height:1.7;margin-top:4px">' + _wevEsc(ev.chainText) + '</div>' : '')
      + (ev.cityText ? '<div style="font-size:12.5px;line-height:1.7;margin-top:4px">' + _wevEsc(ev.cityText) + '</div>' : '')
      + '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7;margin-top:4px">'
      + _wevEsc(ev.impactText) + '</div>'
      + (ev.chainOutlook ? '<div style="font-size:12.5px;color:var(--mut);line-height:1.7;margin-top:4px">' + _wevEsc(ev.chainOutlook) + '</div>' : '');
    if (ev.totalCostYuan > 0 || ev.totalGainYuan > 0 || ev.unpaidYuan > 0) {
      h += '<div style="font-size:12px;color:var(--mut);margin-top:4px">'
        + (ev.totalCostYuan > 0 ? '已经花了 ' + _wevMoney(ev.totalCostYuan) + '　' : '')
        + (ev.totalGainYuan > 0 ? '已经进账 ' + _wevMoney(ev.totalGainYuan) + '　' : '')
        + (ev.unpaidYuan > 0 ? '还有 ' + _wevMoney(ev.unpaidYuan) + ' 没付上' : '')
        + '</div>';
    }
    if (ev.choice) {
      h += '<div style="margin-top:8px;font-size:12.5px;font-weight:700">你已经拍板：'
        + _wevEsc(ev.choice.label)
        + (ev.choice.costYuan > 0 ? '（花了 ' + _wevMoney(ev.choice.costYuan) + '）' : '')
        + '</div>';
    } else {
      h += '<div style="margin-top:8px;display:flex;flex-direction:column;gap:6px">';
      ev.choices.forEach(function (c) {
        h += '<div><button class="actBtn' + (c.costYuan > 0 ? ' blue' : '') + '" '
          + 'onclick="wevRespondUI(\'' + _wevEsc(ev.id) + '\',\'' + _wevEsc(c.id) + '\')">'
          + _wevEsc(c.label)
          + (c.costYuan > 0 ? ' · ' + _wevMoney(c.costYuan) : ' · 不花钱')
          + '</button> <span style="font-size:12px;color:var(--mut)">' + _wevEsc(c.desc)
          + (c.affordable ? '' : '（账上现金暂时不够）') + '</span></div>';
      });
      h += '</div>';
    }
    h += '</div>';
  });
  if (ov.pendingChains && ov.pendingChains.length) {
    h += '<div class="miniCard glass"><h4>余波还没散</h4>';
    ov.pendingChains.forEach(function (c) {
      h += '<div style="font-size:12.5px;line-height:1.7;margin-bottom:6px">' + _wevEsc(c.text) + '</div>';
    });
    h += '</div>';
  }
  if (ov.annualMakeup && (ov.annualMakeup.status === 'pending' || ov.annualMakeup.status === 'queued')) {
    var mk = ov.annualMakeup;
    h += '<div class="miniCard glass"><h4>今年的大事错过了苗头 <span class="pill">还能补</span></h4>'
      + '<div style="font-size:12.5px;line-height:1.7">' + _wevEsc(mk.text) + '</div>';
    if (mk.status === 'pending') {
      h += '<div style="margin-top:8px;display:flex;flex-direction:column;gap:6px">';
      mk.choices.forEach(function (c) {
        h += '<div><button class="actBtn' + (c.costYuan > 0 ? ' blue' : '') + '" '
          + 'onclick="wevAnnualMakeupUI(\'' + _wevEsc(c.id) + '\')">'
          + _wevEsc(c.label)
          + (c.costYuan > 0 ? ' · ' + _wevMoney(c.costYuan) : ' · 不花钱')
          + '</button> <span style="font-size:12px;color:var(--mut)">' + _wevEsc(c.desc)
          + (c.affordable ? '' : '（账上现金暂时不够）') + '</span></div>';
      });
      h += '</div>';
    }
    h += '</div>';
  }
  h += '<div class="miniCard glass"><h4>过去的事</h4>';
  if (!ov.history.length) {
    h += '<div style="font-size:12.5px;color:var(--mut);font-weight:700;line-height:1.7">'
      + '还没有什么大事过去。等城里真闹过一轮，这里会记下每件事是怎么收场的、花了多少钱。</div>';
  } else {
    ov.history.forEach(function (ev) {
      h += '<div style="font-size:12.5px;line-height:1.7;margin-bottom:6px"><b>'
        + _wevEsc(ev.title) + '</b> <span style="color:var(--mut)">'
        + _wevEsc(_wevDate(ev.endedDay || ev.endDay)) + ' 过去</span><br>'
        + (ev.chainText ? _wevEsc(ev.chainText) + '<br>' : '')
        + _wevEsc(ev.review || '') + '</div>';
    });
  }
  h += '</div>';
  B.innerHTML = h;
  return true;
}

/* ================= 读档恢复（集成组在 save 恢复时调用，防串档） =================
 * saved 为空（旧档没有这一域）就删掉 live 残留，回到风平浪静；
 * 有存档就以存档为准整域覆盖并补齐缺字段。 */
function wevRestore(saved) {
  try {
    if (!saved || typeof saved !== 'object' || Array.isArray(saved)) {
      if (typeof GAME !== 'undefined' && GAME && GAME.state) delete GAME.state.worldEvents;
      return null;
    }
    GAME.state.worldEvents = JSON.parse(JSON.stringify(saved));
  } catch (e) { return null; }
  return _wevState(true);
}

/* ================= 注册读写口（守卫式） ================= */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.mut && !GAME.mut.worldEvents) {
      GAME.mut.worldEvents = { respond: wevRespond, spawn: wevSpawn, tick: wevTick, spawnAnnual: wevSpawnAnnual, annualMakeupRespond: wevAnnualMakeupRespond };
    }
    if (GAME.sel) {
      if (!GAME.sel.wevOverview) GAME.sel.wevOverview = wevOverview;
      if (!GAME.sel.wevAnnualPlan) GAME.sel.wevAnnualPlan = wevAnnualPlan;
      if (!GAME.sel.wevChainOutlook) GAME.sel.wevChainOutlook = wevChainOutlook;
      if (!GAME.sel.wevAnnualMakeup) GAME.sel.wevAnnualMakeup = wevAnnualMakeup;
    }
  }
} catch (e) {}

WEV_READY = true;
