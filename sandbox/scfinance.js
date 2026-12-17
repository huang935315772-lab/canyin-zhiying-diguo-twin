/* ================= 供应链金融深化（sandbox/scfinance.js）v2.54 =================
 * 老板亲手开的三件事，默认开局零变化，玩家第一次动手才落键
 * （GAME.state.scfinance），只读与渲染不落键、不动现金：
 *
 *  1) 供应商票据：向供应商开承兑票据延期付款。选供应商与金额，
 *     期限 90 / 180 天；开票当场不付现金（这正是延期付款的意思），
 *     到期日整笔从公司现金里兑付。好处二选一，本文件选「关系」：
 *     开票后该供应商关系 +2（上限 100），采购价不动、不另算折扣，
 *     免得同一份好处算两遍。供应商拿到票后可以自己去贴现提前拿钱，
 *     那是供应商与银行之间的事，与公司无关，界面只展示一个参考数
 *     （按年化 3.5% 估的贴现后到手），公司现金一分不动。到期现金
 *     不够整笔兑付的，票据记逾期：逾期罚息按票面万分之五按日计，
 *     现金够付罚息就先把罚息真扣掉，够付整笔（票面+未付罚息）就
 *     整笔了结；现金实在不够的，罚息先记在票据上欠着，不编数、
 *     不假装付了。供应商名单守卫读供应链那边的名册
 *     （GAME.state.kitchen.suppliers），读不到就拒绝开票并明说。
 *     未到期票据合计不得超过开票时公司现金的一倍半，免得票开得
 *     比家底还大、到期注定兑付不了。
 *
 *  2) 加盟商贷款担保：替加盟店向银行担保一笔贷款（贷款本身是加盟
 *     商与银行的事，公司只出担保）。担保费年化 1.5%，按季收：
 *     每满 90 天收一季（担保额 × 1.5% ÷ 4），真进公司现金。
 *     担保期 360 天。担保总额封顶：所有在保担保合计不得超过签约时
 *     公司现金的一半，超了整笔拒绝、零副作用。加盟商会不会违约
 *     按它自己的经营情况定：欠款越重、巡检分越低，风险越高；
 *     每季核一次——欠款已经压到担保额三成以上的，认定撑不住、
 *     违约；其余按风险高低与这笔担保的固定签号比对，同一笔担保
 *     在同一季查多少次结果都一样，不随手气变。违约时公司代偿：
 *     整笔担保额从公司现金真扣付给银行（现金不够时记代偿待付、
 *     每天重试并明说，不假装付了），随后向加盟商追偿，分 6 期、
 *     每 30 天收回一期，真进公司现金。加盟店名单守卫读加盟那边
 *     （GAME.state.franchise.stores），读不到标暂无、拒绝签约。
 *
 *  3) 员工持股信托：设立费 ¥50,000 真扣。设立时按在职员工名单
 *     给每人记 100 份信托份额；每月（每满 30 天）从公司现金计提
 *     一笔（老板设立时定，¥5,000–¥200,000）真扣进信托池，现金
 *     不够当月就不计提并明说，不欠账。信托池的钱与公司现金分开
 *     记：进了池就不再算公司现金，池内余额单独展示。信托持有
 *     公司份额（设立时定，最高 5%）：公司真分红后，信托那份
 *     自动跟随进池，再按份额分到员工手里（池里只留凑不整的
 *     零头），不用老板再填分红总额；手填补记入口保留，手填的
 *     数与一笔还没自动发的真实分红对上时，那笔就记为已发、
 *     不再自动发第二遍。自动跟随只认资本账里公司一侧那条
 *     「公司分红总额」记录（GAME.state.capital.ledger 里
 *     acct='company'、kind='分红'、deltaC 为负的总额，lid 序号
 *     做已处理水位）：创始人、家族、股票分红的到账记录都不算，
 *     免得同一笔分红算几遍；设立之前的分红不回头补发，旧档
 *     信托第一次对齐时把已有记录全部算作已处理（可能已手填
 *     发过），只跟随此后的新分红。现金不够付信托那份时先
 *     记着、明说，往后日子现金宽裕了自动补发，不跳过也不
 *     重复。这份份额与期权池、员工行权持股是三笔不同的账，
 *     信托只拿自己那份，不重复拿员工行权持股那份分红；手填
 *     分红来源守卫读资本那边（GAME.state.capital.equityStruct），
 *     读不到就不发分红、只展示池内余额并明说，绝不编一个
 *     分红数。员工离职（不在在职
 *     名单里了）份额回池，记为池内未分配份额，不再参与分配；
 *     在职名单读不到时不乱清人。
 *
 * 现金进出全走公司总账（GAME.mut.money.spend / earn），整笔办、
 * 办不动整笔拒绝、零副作用。日界推进走 scfinanceV254Tick(day)，
 * 幂等；没这个键时直接返回、零变化。旧档残缺字段由
 * scfinanceRestore() 自愈。界面文案只写游戏世界里的事。
 * 加载位置建议：store.js 之后即可，其余全守卫。
 *
 * v2.68 票面 / 担保金额自选：界面上填多少就办多少（另有快捷
 * 档位），填的时候先把这笔将来要出的钱、到没到大事那条线、
 * 退居二线时要不要老板亲手拍板、到期日子 / 每季担保费摆在
 * 眼前；填的不是数字、是零或负数、超过上限的，当场明说拒绝、
 * 什么都不动。满大事线仍走 v2.67 那道拦截：先拦下请老板确认，
 * 亲手确认才再办，办成后确认留档。没填过时仍是原来的
 * ¥100,000 票 / ¥200,000 担保，存档样子不变、旧档照常读。
 *
 * v2.69 金额草稿跨页签保留 + 敞口预览进确认弹窗：填的金额记在
 * 这一页的内存里（票据、担保各记各的，填错也原样留着并明说
 * 问题），切页签、重摆界面都不丢；不进存档、不落键，读档或
 * 新开局回到 ¥100,000 / ¥200,000。满大事线退居二线被拦下请
 * 老板亲手确认时，确认的话里带上这笔的面额 / 担保额、敞口、
 * 到期日子 / 每季担保费，并说清这是或有承诺、将来可能真出钱；
 * 没退居、没到线照旧，确认后仍走原来的放行与留档，不双记。
 *
 * v2.70 金额草稿刷新保留选项：界面上多一个「记住我填的
 * 数」，默认不勾、不勾行为与 v2.69 完全一致（草稿只在
 * 同一次游玩内存里、刷新读档回 ¥100,000 / ¥200,000、
 * 不落键）。勾上后两份草稿随票据担保那本账一起保存
 * （scfinance.amountDraft，填错也原样留着），往后改数
 * 同步更新，刷新或读档恢复勾选与两个数；取消勾选当场
 * 清掉已存的草稿（这一局框里的数先留着），若这本账只
 * 为记住草稿而落键则整键清掉回到没动过的样子。新开局
 * 回预设数且不勾。存档格式仍为 1，旧档没有这一项照常
 * 读、默认不勾。
 *
 * v2.71 金额草稿记住状态明示：勾选框旁当场写清眼下是
 * 已记住还是未记住、刷新或读档后这两个数会怎么样，勾
 * 选切换时这句话随之变（不靠重摆整张卡）。只是把已有
 * 行为说清，记住/忘掉的规矩与 v2.70 一字不变，默认不
 * 勾、开局数值与存档样子照旧。
 *
 * v2.73 设置页草稿可改：设置页「票据与担保金额」卡（suite.js）
 * 直接可改票面/担保金额与勾选「记住我填的数」，与本页同一
 * 份草稿双向一致（两边框、预览、勾选、状态话互跟）；非法
 * 输入逐样明说、原样留着、零副作用，记住口径与 v2.70 一
 * 致，改数不开票、不担保。设置页框 id 为 suiteScf* 前缀，
 * 勾选传 fromSettings 以设置页框里的数为准。
 *
 * v2.76 金额草稿同页刷新保留：没勾「记住我填的数」时，
 * 填的两个数也留在这一次打开的这一页里（sessionStorage，
 * 不进存档、不落键），刷新后还是这两个数，填错也原样
 * 留着、预览继续明说问题；关掉这一页再打开就回到预设
 * 数。勾上记住的口径与 v2.70 一字不变（随账保存、关掉
 * 再打开也在，读档以记下的那份为准）；取消勾选后框里
 * 的数转回这一页里留着，刷新还在、关掉再打开回预设数。
 * 同一页里读另一份存档或新开局，上一局没勾选的草稿清
 * 掉回预设数（或读那份档记下的数），不串档；新开局入
 * 口可传 { newGame: true } 明说清掉。这一页留不住数时
 * （浏览器不让留）状态话明说刷新回预设数，不假装留得住。
 *
 * v2.78 金额草稿绑定存档记号：没勾选留进这一页的草稿
 * 带上填数时眼下这局的记号（第几天、账上现金、欠款、
 * 门店数，都是存档里现成的数，不新增存档格式）。刷新
 * 后读档第一声先对记号：对得上才是接着玩同一局，草稿
 * 接回来；对不上（刷新后先读了另一份存档、或记号缺
 * 失损坏）就不接回，回到预设数并在状态话里明说上一局
 * 填的数没带过来，不串档。经营中天数现金变了，草稿记
 * 号随日界与看总览跟上眼下这局，刷新续玩仍接得回。勾
 * 选「记住我填的数」的口径与 v2.70 一字不变。
 *
 * v2.79 金额草稿记号认存档身份：v2.78 的四数记号（天
 * 数、现金、欠款、门店数）两份存档四数恰好相同时分不
 * 清，经营漂移后没看总览没过日界就刷新还会回预设。现
 * 改认 save.js 给每局的稳定身份（twinSaveIdentity 只读
 * 口）：填数时草稿带上眼下这局的身份，刷新读档先对身
 * 份，对得上接回、对不上回预设并明说没带过来；身份不
 * 随天数现金漂移，经营中不必再靠日界/看总览跟记号
 * （跟记号的调用保留为无害兼容）。旧档无身份字段时
 * save.js 退化为保存时刻+槽位拼串，仍比四数可靠；连
 * 保存时刻都没有则身份为空、草稿不接回并明说。没有
 * 存档层的页面（认不到身份口）才退回 v2.78 四数记号。
 * 勾选「记住我填的数」的口径与 v2.70 一字不变。
 *
 * 日常货款账期：门店日常进货的货款由老板定一档——现结
 * （当天付清，享折扣）、30 天标准（开局默认）、60 天长
 * 账期（现金晚出，但供应商关系与供货优先都要让一让）。
 * 这本账与承兑票据分开：票据是整笔大额货款开票延期
 * （90/180 天），日常货款逐笔挂账、到期逐笔真扣；同一
 * 笔货款只能进一本账——已开票的、已在中央厨房挂了应
 * 付走三单审核的，不许再记到这里来（凭货款单号拦重
 * 复）。现结折扣只在一处算（scfPayTermsQuote），折后
 * 的净额就是这笔食材货款真正要付的钱，单笔与近 30 天
 * 合计都封顶，不在别处再乘一遍。改档有冷却，改了只管
 * 往后的新货款，已挂账的到期日子不变。没定过档就是标
 * 准档，只看卡、看总览都不落键、不动现金。
 */

/* ---- 数值集中于此 ---- */
var SCF_PARAMS = {
  noteTerms: [90, 180],        // 票据期限（天）
  noteMinYuan: 10000,          // 单张票据最小面额
  noteMaxYuan: 2000000,        // 单张票据最大面额
  noteCapCashRatio: 1.5,       // 未到期票据合计 ≤ 现金 × 1.5
  noteRelBoost: 2,             // 开票后供应商关系提升（采购价不动）
  noteDiscountRate: 0.035,     // 供应商贴现参考年化（只展示，与公司无关）
  overdueDailyRate: 0.0005,    // 逾期罚息：票面万分之五 / 天
  guaranteeFeeRate: 0.015,     // 担保费年化 1.5%，按季收
  guaranteeTermDays: 360,      // 担保期（天）
  guaranteeMinYuan: 50000,
  guaranteeMaxYuan: 3000000,
  guaranteeCapCashRatio: 0.5,  // 在保担保合计 ≤ 现金 × 0.5
  recoveryInstallments: 6,     // 代偿后分 6 期追偿，每 30 天一期
  majorLineFallbackYuan: 500000, // 大事那条线（老板那边读不到时用这个数摆预览）
  noteAmountTiers: [100000, 300000, 500000, 1000000],      // 开票快捷档位
  guaranteeAmountTiers: [200000, 500000, 1000000, 2000000], // 担保快捷档位
  trustSetupFeeYuan: 50000,    // 信托设立费
  trustMonthlyMinYuan: 5000,
  trustMonthlyMaxYuan: 200000,
  trustShareMaxPct: 5,         // 信托持有份额上限（%）
  trustUnitsEach: 100,         // 设立时每名员工记的份额
  payTermCashDays: 0,          // 日常货款现结：当天付清
  payTermStandardDays: 30,     // 日常货款标准账期（开局默认）
  payTermLongDays: 60,         // 日常货款长账期
  payTermCashDiscountRate: 0.02, // 现结折扣 2%，只经 scfPayTermsQuote 一处算
  payTermDiscountCapPerYuan: 20000,  // 现结折扣单笔封顶
  payTermDiscountCap30Yuan: 100000,  // 现结折扣近 30 天合计封顶
  payTermCooldownDays: 30,     // 改账期冷却（首次定档不受限）
  payTermLongRelCost: 2,       // 改到长账期时各供应商关系让一让
  payTermLongSupplyFactor: 0.97, // 长账期供货优先打折（排在现结/标准客户后面）
  payTermOverdueRelCost: 2,    // 日常货款逾期时该供应商关系受损
  payTermMinYuan: 100,         // 单笔日常货款最小
  payTermMaxYuan: 5000000,     // 单笔日常货款最大
  logCap: 60
};

/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _scfDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _scfState() {
  try { return (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : null; } catch (e) { return null; }
}
function _scfDay() { var st = _scfState(); return (st && st.time && typeof st.time.day === 'number') ? st.time.day : 0; }
function _scfNum(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
function _scfMoney(yuan) {
  if (yuan == null) return '暂无';
  var n = Math.round(yuan);
  return (n < 0 ? '-¥' : '¥') + Math.abs(n).toLocaleString('en-US');
}
function _scfEsc(s) {
  return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');
}
/* 拼进按钮 onclick 单引号里的名字：引号与反斜杠先躲开。 */
function _scfJsStr(s) {
  return _scfEsc(String(s == null ? '' : s).replace(/\\/g, '\\\\').replace(/'/g, "\\'"));
}
/* 界面上正填着的金额草稿（v2.68 自选、v2.69 跨页签保留、
 * v2.70 可选记住、v2.76 没勾选也同页刷新保留）：票据与
 * 担保各记各的，填错也原样留着（预览继续明说问题，不悄
 * 悄改数）；切页签、重摆界面都按草稿摆回。没填过就是原
 * 来的预设数，开局样子照旧。没勾「记住我填的数」时，两
 * 个数留在这一次打开的这一页里（sessionStorage，不进存
 * 档、不落键）：刷新后还是这两个数，关掉这一页再打开回
 * 到预设数；同一页里读另一份存档或新开局则清掉回预设
 * 数，不串档（见 scfinanceRestore / scfResetAmountDraftUI
 * 的分辨口径）。勾上后草稿随 scfinance.amountDraft 一起
 * 保存、改数同步更新、刷新读档恢复，口径与 v2.70 一字不
 * 变；取消勾选清掉已存草稿，框里的数转回这一页里留着。 */
var _SCF_DRAFT_DEFAULTS = { noteAmount: '100000', guaranteeAmount: '200000' };
var _scfUiDraft = { noteAmount: _SCF_DRAFT_DEFAULTS.noteAmount,
  guaranteeAmount: _SCF_DRAFT_DEFAULTS.guaranteeAmount };
var _scfUiDraftRemember = false; /* 默认不勾，零变化 */
/* 这一页留草稿的记号与分辨口径（v2.76）：每打开一次页面
 * 换一个记号，草稿写进这一页时带上当时的记号。刷新后是
 * 新记号、旧草稿还在，读档/重置的第一声就把旧草稿接回
 * 来；同一页里已经填过数或接过草稿（_scfDraftBound），
 * 再读档/重置就是换了一局，清掉旧草稿不串档。 */
var _SCF_SESSION_DRAFT_KEY = 'xingwujiang.scfAmountDraft.session.v1';
var _scfPageToken = 'p' + Date.now().toString(36) + '-' +
  Math.floor(Math.random() * 1e9).toString(36);
var _scfDraftBound = false;
var _scfSessionOk = null; /* 这一页留不留得住数，探一次记下 */
/* v2.78 刷新后读的档与填数时不是同一局、草稿没接回时
 * 记下，状态话明说；老板再填数或勾选记住就清掉。 */
var _scfDraftDropped = false;
/* 眼下这局的记号（v2.79）：认 save.js 给每局的稳定身份
 * （twinSaveIdentity 只读口的 saveId，代码里的叫法，不
 * 上界面）。身份新开局生成、随档走、保存时刻变了也不
 * 变，天数现金经营漂移更不影响——填数时带上它，刷新
 * 读档对得上就是接着玩同一局；旧档退化身份（保存时
 * 刻+槽位拼串）同样走这个口。身份为空（旧档连保存时
 * 刻都没有）返回空串，草稿不接回、状态话明说，宁可
 * 不接也不猜。没有存档层的页面认不到这个口，才退回
 * v2.78 四数记号（天数、现金、欠款、门店数）。 */
function _scfDraftSaveMark() {
  if (typeof twinSaveIdentity === 'function') {
    try {
      var id = twinSaveIdentity();
      var sid = (id && typeof id.saveId === 'string') ? id.saveId : '';
      return (sid && sid.length <= 128) ? sid : '';
    } catch (e) { return ''; }
  }
  return _scfDraftLegacyMark();
}
/* v2.78 四数记号，仅作无存档层时的退回：天数或现金读不
 * 到就没记号（返回空），宁可不接草稿也不猜。 */
function _scfDraftLegacyMark() {
  var st = _scfState();
  if (!st) return '';
  var day = (st.time && typeof st.time === 'object') ? _scfNum(st.time.day) : null;
  var cash = (st.money && typeof st.money === 'object') ? _scfNum(st.money.cash) : null;
  if (day == null || cash == null) return '';
  var loan = (st.money && typeof st.money === 'object') ? _scfNum(st.money.loan) : null;
  var stores = (st.stores && typeof st.stores === 'object') ? _scfNum(st.stores.total) : null;
  return Math.round(day) + '|' + Math.round(cash) + '|' +
    (loan == null ? '' : Math.round(loan)) + '|' +
    (stores == null ? '' : Math.round(stores));
}
function _scfSessionStorage() {
  try {
    if (typeof sessionStorage !== 'undefined' && sessionStorage) {
      return sessionStorage;
    }
  } catch (e) {}
  try {
    if (typeof window !== 'undefined' && window &&
        window.sessionStorage) return window.sessionStorage;
  } catch (e) {}
  return null;
}
function _scfSessionAvailable() {
  if (_scfSessionOk != null) return _scfSessionOk;
  var st = _scfSessionStorage();
  if (!st) { _scfSessionOk = false; return false; }
  try {
    st.setItem(_SCF_SESSION_DRAFT_KEY + '.probe', '1');
    st.removeItem(_SCF_SESSION_DRAFT_KEY + '.probe');
    _scfSessionOk = true;
  } catch (e) { _scfSessionOk = false; }
  return _scfSessionOk;
}
/* 读这一页留着的草稿：只认自己写的那一份样子（两个数是
 * 短字符串，填错的原样也算）；残缺或对不上的整份清掉按
 * 没留处理，不猜老板填的是什么。存档记号（mark，v2.78）
 * 缺失先留着交给接回那步明说不接，样子坏了（不是短字
 * 符串）整份清掉。 */
function _scfSessionDraftRead() {
  var st = _scfSessionStorage();
  if (!st) return null;
  var raw = null;
  try { raw = st.getItem(_SCF_SESSION_DRAFT_KEY); } catch (e) {
    _scfSessionOk = false; return null;
  }
  if (raw == null) return null;
  var d = null;
  try { d = JSON.parse(raw); } catch (e) { d = null; }
  var okVal = function (v) {
    return typeof v === 'string' && v.length <= 256;
  };
  if (!d || typeof d !== 'object' || Array.isArray(d) || d.v !== 1 ||
      !okVal(d.noteAmount) || !okVal(d.guaranteeAmount) ||
      typeof d.page !== 'string' || !d.page ||
      (d.mark != null && (typeof d.mark !== 'string' || d.mark.length > 128))) {
    _scfSessionDraftClear();
    return null;
  }
  return d;
}
/* 没勾选时把眼下两个数留进这一页（改数时调；勾着记住时
 * 不写这一份，记下的那份才是准的）。留不住就记下留不住，
 * 状态话照实说刷新回预设数。 */
function _scfSessionDraftWrite() {
  if (_scfUiDraftRemember) return false;
  var st = _scfSessionStorage();
  if (!st) { _scfSessionOk = false; return false; }
  try {
    st.setItem(_SCF_SESSION_DRAFT_KEY, JSON.stringify({ v: 1,
      page: _scfPageToken,
      mark: _scfDraftSaveMark(),
      noteAmount: String(_scfUiDraft.noteAmount).slice(0, 256),
      guaranteeAmount: String(_scfUiDraft.guaranteeAmount).slice(0, 256) }));
    _scfSessionOk = true;
    return true;
  } catch (e) { _scfSessionOk = false; return false; }
}
function _scfSessionDraftClear() {
  var st = _scfSessionStorage();
  if (!st) return false;
  try { st.removeItem(_SCF_SESSION_DRAFT_KEY); return true; }
  catch (e) { return false; }
}
/* 刷新后把这一页留着的草稿接回来（没勾选、填错原样）。
 * 先对存档身份记号（v2.79）：与眼下这局对得上才是刷新
 * 后接着玩同一局（天数现金漂移了也认）；对不上、缺失
 * 或眼下这局身份为空，就是读了另一份存档（或分不
 * 清），草稿整份清掉不接回、记下没带过来让状态话明
 * 说，返回假，调用方回预设数。 */
function _scfSessionDraftAdopt() {
  var d = _scfSessionDraftRead();
  if (!d) return false;
  var mark = _scfDraftSaveMark();
  if (!mark || d.mark !== mark) {
    _scfSessionDraftClear();
    _scfDraftDropped = true;
    return false;
  }
  _scfDraftDropped = false;
  _scfUiDraftRemember = false;
  _scfUiDraft.noteAmount = d.noteAmount;
  _scfUiDraft.guaranteeAmount = d.guaranteeAmount;
  _scfDraftBound = true;
  _scfUiApplyDraft();
  return true;
}
/* 草稿记号跟上眼下这局（v2.78 引入，v2.79 降为无害兼
 * 容）：身份记号不随经营漂移，日界与看总览再跟一次写
 * 回的还是同一串；只在填数时身份还没定下（记号为空）、
 * 之后保存定下身份时，这一跟才把草稿记号补成眼下的。
 * 这一页已经填过/接过草稿、没勾记住、还留着草稿时才
 * 跟；刷新后还没读档的第一声不跟（草稿还没归到眼下
 * 这局，跟了就分不清是不是另一份档）。不动存档现金。 */
function _scfSessionDraftRebind() {
  if (!_scfDraftBound || _scfUiDraftRemember) return false;
  if (!_scfSessionDraftRead()) return false;
  return _scfSessionDraftWrite();
}
/* 眼下两份草稿（只读副本，改副本不动真草稿）。 */
function scfAmountDraftUI() {
  return { noteAmount: _scfUiDraft.noteAmount,
    guaranteeAmount: _scfUiDraft.guaranteeAmount };
}
/* 眼下勾没勾「记住我填的数」。 */
function scfAmountDraftRememberUI() { return !!_scfUiDraftRemember; }
/* 勾选框旁那句状态话（v2.71，v2.76 随同页刷新保留改
 * 口径）：只说眼下这一刻记没记住、刷新或读档后这两个数
 * 会怎么样、怎么改主意。两种说法互斥，界面摆哪句就说
 * 明眼下是哪种，不用老板自己猜勾没勾。预设数读草稿默
 * 认值，改预设时这句话跟着走。这一页留不住数时照实说
 * 刷新回预设数，不假装留得住。 */
function scfAmountDraftRememberStatusText() {
  if (_scfUiDraftRemember) {
    return '眼下已记住：刷新或读档后，票面金额和担保金额还是你填的这两个数；取消勾选就忘掉记下的数。';
  }
  /* v2.78 读的档与填数时不是同一局：先明说上一局填的
   * 数没带过来、已回预设数，再说眼下未记住的规矩。 */
  var dropped = _scfDraftDropped
    ? '读的这份存档和刚才填数时不是同一局，上一局填的两个数没带过来，已回到 ' +
      _scfMoney(+_SCF_DRAFT_DEFAULTS.noteAmount) + ' 和 ' +
      _scfMoney(+_SCF_DRAFT_DEFAULTS.guaranteeAmount) + '。'
    : '';
  if (_scfSessionAvailable()) {
    return dropped + '眼下未记住：这两个数只在这一页开着的时候留着，刷新后还是这两个数；' +
      '关掉这一页再打开、读另一份存档或新开局，就回到 ' +
      _scfMoney(+_SCF_DRAFT_DEFAULTS.noteAmount) + ' 和 ' +
      _scfMoney(+_SCF_DRAFT_DEFAULTS.guaranteeAmount) +
      '。勾上就记住，关掉再打开也还在。';
  }
  return dropped + '眼下未记住：这两个数只在这一页开着的时候留着，刷新、' +
    '关掉再打开、读另一份存档或新开局，就回到 ' +
    _scfMoney(+_SCF_DRAFT_DEFAULTS.noteAmount) + ' 和 ' +
    _scfMoney(+_SCF_DRAFT_DEFAULTS.guaranteeAmount) + '；勾上就记住。';
}
/* 把眼下草稿与勾选摆回界面上正摆着的输入框、预览与勾选框
 * （不在界面上就什么都不动）。 */
function _scfUiApplyDraft() {
  _scfUiSetInput('scfNoteAmount', _scfUiDraft.noteAmount);
  _scfUiSetInput('scfGuaranteeAmount', _scfUiDraft.guaranteeAmount);
  /* v2.73 设置页那张卡与本页共用同一份草稿：两边的框、预览、
   * 勾选与状态话一并摆齐，改一处另一处跟上。 */
  _scfUiSetInput('suiteScfNoteAmount', _scfUiDraft.noteAmount);
  _scfUiSetInput('suiteScfGuaranteeAmount', _scfUiDraft.guaranteeAmount);
  _scfUiSetPreview('scfNotePreview', scfNoteAmountPreview(_scfUiDraft.noteAmount).text);
  _scfUiSetPreview('scfGuaranteePreview', scfGuaranteeAmountPreview(_scfUiDraft.guaranteeAmount).text);
  _scfUiSetPreview('suiteScfNotePreview', scfNoteAmountPreview(_scfUiDraft.noteAmount).text);
  _scfUiSetPreview('suiteScfGuaranteePreview', scfGuaranteeAmountPreview(_scfUiDraft.guaranteeAmount).text);
  try {
    if (typeof document !== 'undefined' && document && document.getElementById) {
      var el = document.getElementById('scfRememberAmountDraft');
      if (el) el.checked = !!_scfUiDraftRemember;
      var el2 = document.getElementById('suiteScfRememberAmountDraft');
      if (el2) el2.checked = !!_scfUiDraftRemember;
      /* 状态话与勾选同进退：切换当场变，不等整张卡重摆 */
      var st = document.getElementById('scfRememberAmountDraftStatus');
      if (st) st.textContent = scfAmountDraftRememberStatusText();
      var st2 = document.getElementById('suiteScfRememberAmountDraftStatus');
      if (st2) st2.textContent = scfAmountDraftRememberStatusText();
    }
  } catch (e) {}
}
/* 已存草稿自愈：只认勾选为真、两个数是短字符串（数字也
 * 收，摆回时转成字符串）的那一份；残缺的整份清掉、按没
 * 勾处理，不猜老板填的是什么。 */
function _scfHealAmountDraft(s) {
  var d = s ? s.amountDraft : null;
  var okVal = function (v) {
    return (typeof v === 'string' && v.length <= 64) ||
      (typeof v === 'number' && isFinite(v));
  };
  if (!d || typeof d !== 'object' || Array.isArray(d) ||
      d.remember !== true || !okVal(d.noteAmount) ||
      !okVal(d.guaranteeAmount)) {
    if (s) delete s.amountDraft;
    return null;
  }
  s.amountDraft = { remember: true,
    noteAmount: String(d.noteAmount),
    guaranteeAmount: String(d.guaranteeAmount) };
  return s.amountDraft;
}
/* 勾着时把眼下草稿写进已存的那一份（改数时调；没勾就
 * 什么都不动、不落键，与 v2.69 一样）。不触发重摆界面，
 * 免得正填着数被打断；关页面/刷新前保存照常带上它。 */
function _scfPersistAmountDraft() {
  if (!_scfUiDraftRemember) return false;
  var s = _scfEnsure();
  if (!s) return false;
  s.amountDraft = { remember: true,
    noteAmount: String(_scfUiDraft.noteAmount).slice(0, 64),
    guaranteeAmount: String(_scfUiDraft.guaranteeAmount).slice(0, 64) };
  return true;
}
/* 清掉已存草稿；这本账若只为记住草稿才落的键（没开过
 * 票、没签过担保、没设信托、没记录），整键清掉，回到没
 * 动过的样子。已办的事一概不动。 */
function _scfClearSavedAmountDraft() {
  var st = _scfState();
  var s = _scfPeek();
  if (!st || !s) return false;
  delete s.amountDraft;
  if (!(s.notes && s.notes.length) &&
      !(s.guarantees && s.guarantees.length) && !s.trust && !s.payTerms &&
      !(s.log && s.log.length) && !s.seq) {
    try { delete st.scfinance; } catch (e) { st.scfinance = undefined; }
  }
  return true;
}
/* 勾/取消「记住我填的数」（界面勾选框与 mut 入口）。
 * 勾上：先把两个框里眼下的数记进草稿，再随账保存，往后
 * 改数同步更新、刷新读档恢复，这一页里留的那份清掉免得
 * 两份对不上。取消：清掉已存草稿，框里的数转回这一页里
 * 留着（v2.76：刷新还在，关掉这一页再打开回预设数）。
 * 不动现金、不动已办的票据担保。 */
/* 两页框里可能有还没触发联动的数，勾「记住」前先记进草稿。
 * 先把四个框眼下的数都读下来再依次记：记一页会把另一页的
 * 框也摆齐，不先读下来就会把另一页还没记的数冲掉。在哪一
 * 页勾的就以哪一页框里的数为准（后记），另一页随后跟上。 */
function _scfSyncAmountDraftInputsUI(fromSettings) {
  var note = _scfUiReadInput('scfNoteAmount');
  var guarantee = _scfUiReadInput('scfGuaranteeAmount');
  var sNote = _scfUiReadInput('suiteScfNoteAmount');
  var sGuarantee = _scfUiReadInput('suiteScfGuaranteeAmount');
  var order = fromSettings
    ? [[note, guarantee], [sNote, sGuarantee]]
    : [[sNote, sGuarantee], [note, guarantee]];
  order.forEach(function (pair) {
    if (pair[0] != null) scfNoteAmountUI(pair[0]);
    if (pair[1] != null) scfGuaranteeAmountUI(pair[1]);
  });
}
function scfSetAmountDraftRememberUI(checked, fromSettings) {
  _scfDraftBound = true; /* 这一页的草稿已归到眼下这局 */
  _scfDraftDropped = false; /* 老板已按眼下这局重新拿主意 */
  if (checked) {
    _scfSyncAmountDraftInputsUI(fromSettings);
    _scfUiDraftRemember = true;
    _scfPersistAmountDraft();
    _scfSessionDraftClear(); /* 记下的那份为准，这一页那份清掉 */
  } else {
    _scfUiDraftRemember = false;
    _scfClearSavedAmountDraft();
    _scfSessionDraftWrite(); /* 转回这一页里留着，刷新还在 */
  }
  _scfUiApplyDraft();
  _scfBump();
  return { remember: !!_scfUiDraftRemember,
    noteAmount: _scfUiDraft.noteAmount,
    guaranteeAmount: _scfUiDraft.guaranteeAmount };
}
/* 草稿回到预设数且不勾：新开局时调，存档里没有票据担保
 * 这本账时读档也走这里。界面上正摆着输入框就一并摆回预
 * 设数、对应预览与没勾的勾选框；清掉已存草稿（新一局不
 * 继承上一局记下的数），不动现金、不动已办的票据担保。
 * v2.76 分辨口径：刷新后这一页还没填过数、没接过草稿
 * 时的第一声重置，是刷新后接着玩同一局（存档里没这本
 * 账时读档走的就是这里），把这一页留着的没勾选草稿接
 * 回来，刷新不丢数；同一页里已经填过/接过草稿再重置，
 * 就是新开局，清掉这一页留的草稿回预设数，不串档。新
 * 开局入口明说 { newGame: true }（或 clearSessionDraft）
 * 时不论哪种都清掉，集成组新开局请传这个标记。 */
function scfResetAmountDraftUI(opts) {
  var forceClear = !!(opts && (opts.newGame === true ||
    opts.clearSessionDraft === true));
  var wasBound = _scfDraftBound;
  if (forceClear) _scfDraftDropped = false; /* 明说新开局，不提上一局 */
  if (!forceClear && !_scfDraftBound &&
      _scfSessionDraftRead()) {
    _scfClearSavedAmountDraft();
    /* v2.78 记号对不上 adopt 已记下没带过来，下面回预设
     * 数时保留那句明说；对得上直接接回。 */
    if (_scfSessionDraftAdopt()) return scfAmountDraftUI();
  }
  if (wasBound) _scfDraftDropped = false;
  _scfDraftBound = true;
  _scfUiDraftRemember = false;
  _scfUiDraft.noteAmount = _SCF_DRAFT_DEFAULTS.noteAmount;
  _scfUiDraft.guaranteeAmount = _SCF_DRAFT_DEFAULTS.guaranteeAmount;
  _scfSessionDraftClear();
  _scfClearSavedAmountDraft();
  _scfUiApplyDraft();
  return scfAmountDraftUI();
}
function _scfCash() { var st = _scfState(); return st && st.money ? _scfNum(st.money.cash) : null; }
function _scfSpend(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.spend === 'function') {
      return !!GAME.mut.money.spend(amount, why, { acct: 'misc', bizRef: { type: 'scfinance' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _scfEarn(amount, why) {
  amount = Math.round(+amount || 0);
  if (amount <= 0) return true;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.money && typeof GAME.mut.money.earn === 'function') {
      return !!GAME.mut.money.earn(amount, why, { acct: 'misc', bizRef: { type: 'scfinance' }, memo: why });
    }
  } catch (e) {}
  return false;
}
function _scfBump() { try { if (typeof GAME !== 'undefined' && GAME && GAME._bump) GAME._bump(); } catch (e) {} }
function _scfFeed(title, body) {
  try { if (typeof feedAdd === 'function') feedAdd('财务管理中心', '资金岗', title + '：' + body, '经营'); } catch (e) {}
}
/* 固定签号：同一串字永远算出同一个数，违约核对不随手气变。 */
function _scfHash(s) {
  var h = 2166136261, str = String(s);
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = (h * 16777619) >>> 0; }
  return h >>> 0;
}

/* 只读现有状态（不落键）；动手时才 _scfEnsure 落键。 */
function _scfPeek() {
  var st = _scfState();
  return (st && st.scfinance && typeof st.scfinance === 'object' && !Array.isArray(st.scfinance)) ? st.scfinance : null;
}
function _scfEnsure() {
  var st = _scfState();
  if (!st) return null;
  if (!st.scfinance || typeof st.scfinance !== 'object' || Array.isArray(st.scfinance)) {
    st.scfinance = { notes: [], guarantees: [], trust: null, log: [],
      lastDay: _scfDay(), lastTickDay: _scfDay(), seq: 0 };
  }
  _scfHeal(st.scfinance);
  return st.scfinance;
}
function _scfHealNote(n) {
  if (!n || typeof n !== 'object') return null;
  if (_scfNum(n.amount) == null || n.amount <= 0) return null;
  n.amount = Math.round(n.amount);
  if (typeof n.id !== 'string' || !n.id) n.id = 'note-x';
  if (typeof n.supName !== 'string') n.supName = '供应商';
  if (_scfNum(n.issueDay) == null) n.issueDay = _scfDay();
  if (_scfNum(n.termDays) == null) n.termDays = 90;
  if (_scfNum(n.dueDay) == null) n.dueDay = n.issueDay + n.termDays;
  if (['未到期', '已兑付', '逾期'].indexOf(n.status) < 0) n.status = '未到期';
  if (_scfNum(n.penaltyOwed) == null || n.penaltyOwed < 0) n.penaltyOwed = 0;
  if (_scfNum(n.penaltyPaid) == null || n.penaltyPaid < 0) n.penaltyPaid = 0;
  if (_scfNum(n.paidDay) == null) n.paidDay = null;
  return n;
}
function _scfHealGuarantee(g) {
  if (!g || typeof g !== 'object') return null;
  if (_scfNum(g.amount) == null || g.amount <= 0) return null;
  g.amount = Math.round(g.amount);
  if (typeof g.id !== 'string' || !g.id) g.id = 'guarantee-x';
  if (typeof g.storeName !== 'string') g.storeName = '加盟店';
  if (_scfNum(g.startDay) == null) g.startDay = _scfDay();
  if (_scfNum(g.endDay) == null) g.endDay = g.startDay + SCF_PARAMS.guaranteeTermDays;
  if (['担保中', '代偿待付', '已代偿追偿中', '到期解除', '已了结'].indexOf(g.status) < 0) g.status = '担保中';
  if (_scfNum(g.feePaid) == null || g.feePaid < 0) g.feePaid = 0;
  if (_scfNum(g.nextFeeDay) == null) g.nextFeeDay = g.startDay + 90;
  if (_scfNum(g.riskPct) == null) g.riskPct = 4;
  if (_scfNum(g.compensated) == null || g.compensated < 0) g.compensated = 0;
  if (_scfNum(g.recovered) == null || g.recovered < 0) g.recovered = 0;
  if (_scfNum(g.recoveryLeft) == null || g.recoveryLeft < 0) g.recoveryLeft = 0;
  if (_scfNum(g.nextRecoveryDay) == null) g.nextRecoveryDay = null;
  if (_scfNum(g.defaultDay) == null) g.defaultDay = null;
  return g;
}
function _scfHealTrust(t) {
  if (!t || typeof t !== 'object' || Array.isArray(t)) return null;
  if (_scfNum(t.setupDay) == null) t.setupDay = _scfDay();
  if (_scfNum(t.monthlyYuan) == null || t.monthlyYuan <= 0) t.monthlyYuan = 30000;
  t.monthlyYuan = Math.round(t.monthlyYuan);
  if (_scfNum(t.sharePct) == null || t.sharePct < 0) t.sharePct = 0;
  if (t.sharePct > SCF_PARAMS.trustShareMaxPct) t.sharePct = SCF_PARAMS.trustShareMaxPct;
  ['poolYuan', 'totalAccrued', 'totalDividendIn', 'totalPaidOut', 'unallocatedUnits', 'leftCount'].forEach(function (k) {
    if (_scfNum(t[k]) == null || t[k] < 0) t[k] = 0;
    t[k] = Math.round(t[k]);
  });
  if (_scfNum(t.lastAccrualDay) == null) t.lastAccrualDay = t.setupDay;
  if (!Array.isArray(t.members)) t.members = [];
  t.members = t.members.filter(function (m) { return m && typeof m === 'object' && typeof m.name === 'string' && m.name; });
  t.members.forEach(function (m) {
    if (_scfNum(m.units) == null || m.units < 0) m.units = 0;
    if (_scfNum(m.paidTotal) == null || m.paidTotal < 0) m.paidTotal = 0;
    m.units = Math.round(m.units); m.paidTotal = Math.round(m.paidTotal);
  });
  /* v2.55 分红自动跟随的水位自愈：旧档信托没有水位时先记下基准日
   * （今天），对齐时把基准日及以前的分红记录全部算作已处理——设立
   * 以来可能已手填发过，绝不回头再发一遍；只跟随此后的新分红。 */
  if (!Array.isArray(t.divDoneSeqs)) t.divDoneSeqs = [];
  t.divDoneSeqs = t.divDoneSeqs.filter(function (x) { return _scfNum(x) != null && x > 0; })
    .map(function (x) { return Math.round(x); }).slice(-100);
  if (_scfNum(t.lastDividendSeq) == null) {
    t.lastDividendSeq = null;
    if (_scfNum(t.divBaselineDay) == null) t.divBaselineDay = _scfDay();
  } else {
    t.lastDividendSeq = Math.round(t.lastDividendSeq);
    if (_scfNum(t.divBaselineDay) == null) t.divBaselineDay = null;
  }
  if (_scfNum(t.divPendingLogSeq) == null) t.divPendingLogSeq = null;
  return t;
}
function _scfHeal(s) {
  if (!Array.isArray(s.notes)) s.notes = [];
  s.notes = s.notes.map(_scfHealNote).filter(Boolean);
  if (!Array.isArray(s.guarantees)) s.guarantees = [];
  s.guarantees = s.guarantees.map(_scfHealGuarantee).filter(Boolean);
  s.trust = _scfHealTrust(s.trust);
  if (!Array.isArray(s.log)) s.log = [];
  s.log = s.log.filter(function (e) { return e && typeof e === 'object' && typeof e.text === 'string'; });
  if (s.log.length > SCF_PARAMS.logCap) s.log = s.log.slice(s.log.length - SCF_PARAMS.logCap);
  if (_scfNum(s.lastDay) == null) s.lastDay = _scfDay();
  if (_scfNum(s.lastTickDay) == null) s.lastTickDay = _scfDay();
  if (_scfNum(s.seq) == null) s.seq = 0;
  /* 序号接续（v2.77）：seq 落后于已有票据/担保/日志号时
   * 抬到最大后缀，新开的票不与旧票重号。 */
  var maxSeq = 0;
  var scanSeq = function (id) {
    var m = /^(?:note-|guarantee-|pay-|scf)(\d+)$/.exec(String(id || ''));
    if (m) maxSeq = Math.max(maxSeq, +m[1]);
  };
  s.notes.forEach(function (n) { scanSeq(n && n.id); });
  s.guarantees.forEach(function (g) { scanSeq(g && g.id); });
  if (s.payTerms && Array.isArray(s.payTerms.entries)) {
    s.payTerms.entries.forEach(function (e) { scanSeq(e && e.id); });
  }
  s.log.forEach(function (e) { scanSeq(e && e.id); });
  if (s.seq < maxSeq) s.seq = maxSeq;
  _scfHealPayTerms(s); /* 日常货款账期残缺就清洗；没这项不落键、默认标准档 */
  _scfHealAmountDraft(s); /* v2.70 记下的草稿残缺就清掉按没勾 */
  return s;
}
function scfinanceRestore() {
  /* 读档：勾了「记住我填的数」且存档里记下了草稿，就恢复
   * 勾选与两个数（填错也原样恢复，预览继续明说问题），
   * 这一页留的那份清掉，记下的那份为准（v2.70 口径不
   * 变）。没记下草稿时分两种（v2.76，v2.78 加记号分辨）：
   * 刷新后这一页还没填过数、没接过草稿的第一声读档，先
   * 对草稿带的那局记号与这份存档对不对得上：对得上是刷
   * 新后接着玩同一局，把这一页留着的没勾选草稿接回来
   * （填错原样），刷新不丢数；对不上是刷新后先读了另一
   * 份存档，草稿不接回、回预设数并明说没带过来。同一页
   * 里已经填过/接过草稿再读档，是读了
   * 另一份存档，清掉这一页留的草稿回预设数且不勾，上一
   * 局填的不串过来。旧档没这一项/残缺的照没记下处理。
   * 存档里没有这一域时走重置同一套分辨（仍不落键）。 */
  var s = _scfPeek();
  if (!s) { scfResetAmountDraftUI(); return false; } /* 没这个键就不落键，开局样子照旧 */
  _scfHeal(s); /* 先自愈，预览读到的都是摆正的数 */
  var saved = s.amountDraft || null;
  if (saved && saved.remember === true) {
    _scfDraftBound = true;
    _scfDraftDropped = false; /* 以这份档记下的数为准 */
    _scfUiDraftRemember = true;
    _scfUiDraft.noteAmount = saved.noteAmount;
    _scfUiDraft.guaranteeAmount = saved.guaranteeAmount;
    _scfSessionDraftClear();
    _scfUiApplyDraft();
  } else if (!_scfDraftBound && _scfSessionDraftAdopt()) {
    /* 刷新后接着玩同一局：这一页留的草稿已接回来 */
  } else {
    /* 读了另一份存档（或这一页没留草稿）：回预设数且不
     * 勾，清掉这一页留的那份，不动这本账本身 */
    _scfDraftBound = true;
    _scfUiDraftRemember = false;
    _scfUiDraft.noteAmount = _SCF_DRAFT_DEFAULTS.noteAmount;
    _scfUiDraft.guaranteeAmount = _SCF_DRAFT_DEFAULTS.guaranteeAmount;
    _scfSessionDraftClear();
    _scfUiApplyDraft();
  }
  return true;
}
function _scfLog(s, day, text, amount) {
  s.seq += 1;
  s.log.push({ id: 'scf' + s.seq, day: day, text: text, amount: Math.round(+amount || 0) });
  if (s.log.length > SCF_PARAMS.logCap) s.log.splice(0, s.log.length - SCF_PARAMS.logCap);
}

/* ---- 守卫读取三方名单：读不到返回 null，调用方拒绝并明说 ---- */
function _scfSuppliers() {
  var st = _scfState();
  var list = (st && st.kitchen && Array.isArray(st.kitchen.suppliers)) ? st.kitchen.suppliers : null;
  if ((!list || !list.length) && typeof kitchenState === 'function') {
    try { var ks = kitchenState(); if (ks && Array.isArray(ks.suppliers)) list = ks.suppliers; } catch (e) {}
  }
  if (!list || !list.length) return null;
  return list.filter(function (x) { return x && typeof x === 'object' && x.name; });
}
function _scfFranchiseStores() {
  var st = _scfState();
  var list = (st && st.franchise && Array.isArray(st.franchise.stores)) ? st.franchise.stores : null;
  if (!list) return null;
  return list.filter(function (x) { return x && typeof x === 'object' && x.name; });
}
function _scfEmployees() {
  var st = _scfState();
  var list = (st && st.employees && Array.isArray(st.employees.list)) ? st.employees.list : null;
  if (!list || !list.length) return null;
  var names = list.map(function (e) { return e && e.name ? String(e.name) : null; }).filter(Boolean);
  return names.length ? names : null;
}
/* 分红来源：资本那边的持股账。读不到返回 null——不编分红数。 */
function _scfEquityStruct() {
  var st = _scfState();
  var eq = (st && st.capital && st.capital.equityStruct && typeof st.capital.equityStruct === 'object')
    ? st.capital.equityStruct : null;
  return eq;
}
/* 公司真实分红记录（v2.55 自动跟随的唯一口径）：资本账流水里公司
 * 一侧那条总额——acct='company'、kind='分红'、deltaC 为负（分），
 * 总额 = -deltaC/100 元，lid 的序号用来防同一笔发两遍。创始人 /
 * 家族到账、股票分红到账都不是这条，一律不算，免得双计。分红账
 * 读不到返回 null（不编数、不误发）；读得到但没有分红返回 []。 */
function _scfDividendRecords() {
  var st = _scfState();
  var cap = (st && st.capital && typeof st.capital === 'object') ? st.capital : null;
  if (!cap || !Array.isArray(cap.ledger)) return null;
  var out = [], seen = {};
  cap.ledger.forEach(function (e) {
    if (!e || typeof e !== 'object' || e.acct !== 'company' || e.kind !== '分红') return;
    var m = /^L(\d+)$/.exec(String(e.lid || ''));
    if (!m) return; /* 没有序号就防不了重复，这条不自动发 */
    var seq = +m[1];
    if (seen[seq]) return;
    var deltaC = _scfNum(e.deltaC);
    var day = _scfNum(e.day);
    if (deltaC == null || deltaC >= 0 || day == null) return;
    var totalYuan = Math.floor(-deltaC / 100);
    if (totalYuan <= 0) return;
    seen[seq] = true;
    out.push({ seq: seq, day: Math.round(day), totalYuan: totalYuan });
  });
  out.sort(function (a, b) { return a.seq - b.seq; });
  return out;
}
/* 把信托的分红水位与分红账对齐：水位还没定（设立时分红账读不到、
 * 或旧档信托）时，基准日及以前的记录全部算作已处理，只跟随此后
 * 的新分红。返回分红记录名单，读不到返回 null。 */
function _scfTrustDividendBaseline(t) {
  var recs = _scfDividendRecords();
  if (!recs) return null;
  if (_scfNum(t.lastDividendSeq) == null) {
    var baseDay = _scfNum(t.divBaselineDay) != null ? t.divBaselineDay : _scfDay();
    var wm = 0;
    recs.forEach(function (r) { if (r.day <= baseDay && r.seq > wm) wm = r.seq; });
    t.lastDividendSeq = wm;
    t.divBaselineDay = null;
    t.divDoneSeqs = (t.divDoneSeqs || []).filter(function (x) { return x > wm; });
  }
  return recs;
}

/* ================= 1) 供应商票据 ================= */
function _scfNotesOutstanding(s) {
  return s.notes.reduce(function (sum, n) { return sum + (n.status === '已兑付' ? 0 : n.amount); }, 0);
}
/* 供应商持票贴现的参考到手（只展示，公司现金不动）。 */
function _scfDiscountPreview(amount, termDays) {
  return Math.round(amount * (1 - SCF_PARAMS.noteDiscountRate * termDays / 365));
}
function scfIssueNote(supplierId, amountYuan, termDays, opts) {
  opts = opts || {};
  var suppliers = _scfSuppliers();
  if (!suppliers || !suppliers.length) {
    return { ok: false, reason: '供应商名单眼下读不到，这张票先不开。等供应链那边的名册摆出来再开。' };
  }
  var sup = null;
  for (var i = 0; i < suppliers.length; i++) {
    if (String(suppliers[i].id) === String(supplierId) || suppliers[i].name === supplierId) { sup = suppliers[i]; break; }
  }
  if (!sup) return { ok: false, reason: '名册里没有这家供应商，这张票先不开。' };
  var parsedNote = _scfParseAmount(amountYuan, SCF_PARAMS.noteMinYuan,
    SCF_PARAMS.noteMaxYuan, '票面金额');
  if (!parsedNote.ok) return parsedNote;
  var amount = parsedNote.amount;
  var term = Math.round(+termDays || 0);
  if (SCF_PARAMS.noteTerms.indexOf(term) < 0) return { ok: false, reason: '票据期限只能选 90 天或 180 天。' };
  var cash = _scfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，这张票先不开。' };
  var peek = _scfPeek();
  var outstanding = peek ? _scfNotesOutstanding(peek) : 0;
  var cap = Math.floor(cash * SCF_PARAMS.noteCapCashRatio);
  if (outstanding + amount > cap) {
    return { ok: false, reason: '未到期的票已经有 ' + _scfMoney(outstanding) + '，再开这张就超过眼下现金能兜住的上限 ' +
      _scfMoney(cap) + ' 了，这张先不开。' };
  }
  /* v2.67 或有承诺：开票当下不付钱，但到期要整笔兑付，敞口按
   * 票据面额算；满 ¥500,000 退居二线时须老板亲手拍板。 */
  var _fgNote = _scfFounderGate('acceptance', amount, opts, '开这张承兑票据');
  if (_fgNote) return _scfContingentConfirm(_fgNote, 'acceptance', amount, term);
  var s = _scfEnsure();
  if (!s) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '眼下还开不了票。' }; }
  var day = _scfDay();
  s.seq += 1;
  var note = { id: 'note-' + s.seq, supId: sup.id != null ? sup.id : sup.name, supName: String(sup.name),
    amount: amount, issueDay: day, termDays: term, dueDay: day + term,
    status: '未到期', penaltyOwed: 0, penaltyPaid: 0, paidDay: null };
  s.notes.push(note);
  /* 好处走关系：+2，采购价不动。 */
  if (_scfNum(sup.rel) != null) sup.rel = Math.min(100, sup.rel + SCF_PARAMS.noteRelBoost);
  s.lastDay = day;
  _scfLog(s, day, '向' + note.supName + '开了一张 ' + _scfMoney(amount) + ' 的承兑票据，' + term +
    ' 天后到期（' + _scfDateTxt(note.dueDay) + '）从账上兑付；这笔货款先延期，' + note.supName + '那边的关系也热络了些。', 0);
  _scfBump();
  if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.founder && typeof GAME.mut.founder.recordMajorConfirm === 'function') GAME.mut.founder.recordMajorConfirm('acceptance', amount, '向' + note.supName + '开承兑票据', { alreadyCounted: true }); } catch (e) {}
  return { ok: true, note: note, amountYuan: amount, exposureYuan: amount,
    discountPreviewYuan: _scfDiscountPreview(amount, term),
    text: '票开出去了：' + note.supName + ' ' + _scfMoney(amount) + '，' + _scfDateTxt(note.dueDay) + '到期兑付。供应商要是等不及，可以自己拿票去贴现提前拿钱（大约到手 ' +
      _scfMoney(_scfDiscountPreview(amount, term)) + '），那是它和银行的事，不动公司的钱。' };
}
/* 到期 / 逾期处理（日界里逐日调）：够整笔就整笔了结，
 * 不够整笔但够罚息就先真扣罚息，都不够就记欠着明说。 */
function _scfSettleNote(s, n, day) {
  if (n.status === '已兑付' || day < n.dueDay) return false;
  if (day > n.dueDay) {
    var penaltyToday = Math.max(1, Math.round(n.amount * SCF_PARAMS.overdueDailyRate));
    n.penaltyOwed += penaltyToday;
    if (n.status !== '逾期') n.status = '逾期';
  }
  var total = n.amount + n.penaltyOwed;
  var cash = _scfCash();
  if (cash != null && cash >= total && _scfSpend(total, '承兑票据到期兑付 · ' + n.supName)) {
    var wasOverdue = n.status === '逾期';
    var pen = n.penaltyOwed;
    n.status = '已兑付'; n.paidDay = day; n.penaltyPaid += pen; n.penaltyOwed = 0;
    _scfLog(s, day, n.supName + '的票据 ' + _scfMoney(n.amount) + ' 已兑付' +
      (wasOverdue ? '（逾期了些日子，罚息 ' + _scfMoney(pen) + ' 一并付清）' : '，到期准时付清') + '。', -total);
    if (wasOverdue) _scfFeed('票据逾期已了结', n.supName + '的票据连罚息一共 ' + _scfMoney(total) + ' 已付清。');
    return true;
  }
  if (n.status !== '逾期') {
    n.status = '逾期';
    _scfLog(s, day, n.supName + '的票据 ' + _scfMoney(n.amount) + ' 到期了，可账上现金不够整笔兑付，先记逾期。' +
      '逾期罚息按票面万分之五按日计，现金宽裕了马上了结。', 0);
    _scfFeed('票据到期没兑付上', n.supName + '的 ' + _scfMoney(n.amount) + ' 票据到期，现金不够，已记逾期并按日计罚息。');
    return true;
  }
  if (n.penaltyOwed > 0 && cash != null && cash >= n.penaltyOwed &&
      _scfSpend(n.penaltyOwed, '承兑票据逾期罚息 · ' + n.supName)) {
    var paidPen = n.penaltyOwed;
    n.penaltyPaid += paidPen; n.penaltyOwed = 0;
    _scfLog(s, day, n.supName + '的逾期票据先把罚息 ' + _scfMoney(paidPen) + ' 付了，票面 ' +
      _scfMoney(n.amount) + ' 还欠着，等现金宽裕整笔了结。', -paidPen);
    return true;
  }
  return day > n.dueDay; /* 罚息又欠了一天，也算有变化 */
}

/* ================= 2) 加盟商贷款担保 ================= */
/* 违约风险（%）：欠款越重、巡检分越低，风险越高。 */
function _scfGuaranteeRisk(store) {
  var risk = 4;
  var arrears = _scfNum(store.arrears) || 0;
  var estRev = _scfNum(store.estRev) || _scfNum(store.lastRev) || 0;
  if (arrears > 0) risk += 6;
  if (estRev > 0 && arrears > estRev) risk += 8;
  var avg = _scfNum(store.inspectAvg);
  if (avg != null && store.inspectCount > 0 && avg < 70) risk += 6;
  if (store.state && store.state !== '营业中') risk += 8;
  return Math.max(2, Math.min(30, risk));
}
function _scfGuaranteesActive(s) {
  return s.guarantees.reduce(function (sum, g) {
    return sum + ((g.status === '担保中' || g.status === '代偿待付') ? g.amount : 0);
  }, 0);
}
function scfSignGuarantee(storeId, amountYuan, opts) {
  opts = opts || {};
  var stores = _scfFranchiseStores();
  if (!stores) return { ok: false, reason: '加盟店名单眼下读不到（暂无），担保先不签。' };
  var store = null;
  for (var i = 0; i < stores.length; i++) {
    if (String(stores[i].id) === String(storeId) || stores[i].name === storeId) { store = stores[i]; break; }
  }
  if (!store) return { ok: false, reason: '加盟名单里没有这家店，担保先不签。' };
  if (store.state && store.state !== '营业中') {
    return { ok: false, reason: store.name + '眼下不在营业，银行不会批这笔贷款，担保先不签。' };
  }
  var parsedGuarantee = _scfParseAmount(amountYuan, SCF_PARAMS.guaranteeMinYuan,
    SCF_PARAMS.guaranteeMaxYuan, '担保金额');
  if (!parsedGuarantee.ok) return parsedGuarantee;
  var amount = parsedGuarantee.amount;
  var arrears = _scfNum(store.arrears) || 0;
  if (arrears > amount) {
    return { ok: false, reason: store.name + '还欠着 ' + _scfMoney(arrears) + ' 没结清，比这笔担保还多，先把欠款处理了再谈担保。' };
  }
  var cash = _scfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，担保先不签。' };
  var peek = _scfPeek();
  var active = peek ? _scfGuaranteesActive(peek) : 0;
  var cap = Math.floor(cash * SCF_PARAMS.guaranteeCapCashRatio);
  if (active + amount > cap) {
    return { ok: false, reason: '在保担保已经有 ' + _scfMoney(active) + '，再签这笔就超过上限 ' + _scfMoney(cap) +
      '（眼下现金的一半）了。真出事要代偿，家底得兜得住，这笔先不签。' };
  }
  /* v2.67 或有承诺：担保当下只收担保费，但加盟店还不上公司要
   * 整笔代偿，敞口按担保额算；满 ¥500,000 退居二线时须老板
   * 亲手拍板。 */
  var _fgGuarantee = _scfFounderGate('guarantee', amount, opts, '替这家加盟店担保这笔贷款');
  if (_fgGuarantee) return _scfContingentConfirm(_fgGuarantee, 'guarantee', amount);
  var s = _scfEnsure();
  if (!s) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '眼下还签不了担保。' }; }
  var day = _scfDay();
  s.seq += 1;
  var g = { id: 'guarantee-' + s.seq, storeId: store.id != null ? store.id : store.name,
    storeName: String(store.name), amount: amount, startDay: day,
    endDay: day + SCF_PARAMS.guaranteeTermDays, status: '担保中',
    feePaid: 0, nextFeeDay: day + 90, riskPct: _scfGuaranteeRisk(store),
    compensated: 0, recovered: 0, recoveryLeft: 0, nextRecoveryDay: null, defaultDay: null };
  s.guarantees.push(g);
  s.lastDay = day;
  var feeQ = Math.round(amount * SCF_PARAMS.guaranteeFeeRate / 4);
  _scfLog(s, day, '替' + g.storeName + '担保了一笔 ' + _scfMoney(amount) + ' 的贷款，担保期到' + _scfDateTxt(g.endDay) + '。担保费年化 1.5%，每季收 ' + _scfMoney(feeQ) + '；它要是还不上，公司要整笔代偿再向它追偿。', 0);
  _scfBump();
  if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
  try { if (typeof GAME !== 'undefined' && GAME.mut && GAME.mut.founder && typeof GAME.mut.founder.recordMajorConfirm === 'function') GAME.mut.founder.recordMajorConfirm('guarantee', amount, '替' + g.storeName + '担保贷款', { alreadyCounted: true }); } catch (e) {}
  return { ok: true, guarantee: g, amountYuan: amount, exposureYuan: amount,
    feePerQuarterYuan: feeQ,
    text: '担保签了：' + g.storeName + ' ' + _scfMoney(amount) + '，每季担保费 ' + _scfMoney(feeQ) +
      ' 进账，担保到' + _scfDateTxt(g.endDay) + '。' };
}
/* 每季核违约：欠款压到担保额三成以上认定撑不住；
 * 其余按签约时定的风险与固定签号比对，结果不随手气变。 */
function _scfGuaranteeWillDefault(g, store, quarterDay) {
  if (store) {
    var arrears = _scfNum(store.arrears) || 0;
    if (arrears >= g.amount * 0.3) return true;
    if (store.state && store.state !== '营业中' && store.state !== '停业整顿') return true;
  }
  return (_scfHash(g.id + '@' + quarterDay) % 100) < g.riskPct;
}
function _scfGuaranteeDefault(s, g, day) {
  g.defaultDay = day;
  var cash = _scfCash();
  if (cash != null && cash >= g.amount && _scfSpend(g.amount, '加盟商贷款担保代偿 · ' + g.storeName)) {
    g.status = '已代偿追偿中';
    g.compensated = g.amount;
    g.recoveryLeft = g.amount;
    g.nextRecoveryDay = day + 30;
    _scfLog(s, day, g.storeName + '的贷款还不上了，公司按担保整笔代偿 ' + _scfMoney(g.amount) +
      ' 给银行。接下来分 ' + SCF_PARAMS.recoveryInstallments + ' 期向它追偿，每 30 天收回一期。', -g.amount);
    _scfFeed('担保代偿', g.storeName + '违约，公司已代偿 ' + _scfMoney(g.amount) + '，开始分期追偿。');
  } else {
    g.status = '代偿待付';
    _scfLog(s, day, g.storeName + '的贷款还不上了，要代偿 ' + _scfMoney(g.amount) +
      '，可账上现金不够整笔付，先记代偿待付，每天重试。现金宽裕了马上付，拖着对公司信誉不好。', 0);
    _scfFeed('担保代偿待付', g.storeName + '违约要代偿 ' + _scfMoney(g.amount) + '，现金不够，先记待付。');
  }
  return true;
}
function _scfGuaranteeDay(s, g, day) {
  var changed = false;
  if (g.status === '代偿待付') {
    var cash = _scfCash();
    if (cash != null && cash >= g.amount && _scfSpend(g.amount, '加盟商贷款担保代偿 · ' + g.storeName)) {
      g.status = '已代偿追偿中';
      g.compensated = g.amount;
      g.recoveryLeft = g.amount;
      g.nextRecoveryDay = day + 30;
      _scfLog(s, day, g.storeName + '的代偿款 ' + _scfMoney(g.amount) + ' 付清了，接下来分期向它追偿。', -g.amount);
      changed = true;
    }
    return changed;
  }
  if (g.status === '已代偿追偿中') {
    if (g.nextRecoveryDay != null && day >= g.nextRecoveryDay && g.recoveryLeft > 0) {
      var per = Math.ceil(g.amount / SCF_PARAMS.recoveryInstallments);
      var due = Math.min(per, g.recoveryLeft);
      if (_scfEarn(due, '担保代偿追偿回款 · ' + g.storeName)) {
        g.recovered += due;
        g.recoveryLeft -= due;
        g.nextRecoveryDay = day + 30;
        if (g.recoveryLeft <= 0) {
          g.status = '已了结';
          _scfLog(s, day, g.storeName + '最后一期追偿款 ' + _scfMoney(due) + ' 收回来了，这笔代偿全数追回，了结。', due);
        } else {
          _scfLog(s, day, '向' + g.storeName + '追回一期代偿款 ' + _scfMoney(due) + '，还剩 ' +
            _scfMoney(g.recoveryLeft) + ' 分期收。', due);
        }
        changed = true;
      }
    }
    return changed;
  }
  if (g.status !== '担保中') return false;
  if (day >= g.nextFeeDay && day <= g.endDay) {
    var fee = Math.round(g.amount * SCF_PARAMS.guaranteeFeeRate / 4);
    if (_scfEarn(fee, '加盟商贷款担保费 · ' + g.storeName)) {
      g.feePaid += fee;
      _scfLog(s, day, g.storeName + '这一季的担保费 ' + _scfMoney(fee) + ' 进账了。', fee);
      changed = true;
    }
    /* 先收这一季的费，再核它这一季撑不撑得住 */
    var stores = _scfFranchiseStores();
    var store = null;
    if (stores) for (var i = 0; i < stores.length; i++) {
      if (String(stores[i].id) === String(g.storeId) || stores[i].name === g.storeName) { store = stores[i]; break; }
    }
    var quarterDay = g.nextFeeDay;
    g.nextFeeDay += 90;
    if (_scfGuaranteeWillDefault(g, store, quarterDay)) {
      _scfGuaranteeDefault(s, g, day);
      return true;
    }
    if (day >= g.endDay) {
      g.status = '到期解除';
      _scfLog(s, day, '替' + g.storeName + '担保的 ' + _scfMoney(g.amount) + ' 到期了，它按时还清，担保解除。一共收了担保费 ' +
        _scfMoney(g.feePaid) + '。', 0);
      changed = true;
    }
  }
  return changed;
}

/* ================= 3) 员工持股信托 ================= */
function scfSetupTrust(opts) {
  opts = opts || {};
  var peek = _scfPeek();
  if (peek && peek.trust) return { ok: false, reason: '员工持股信托已经设立了，不用再设一遍。' };
  var names = _scfEmployees();
  if (!names) return { ok: false, reason: '在职员工名单眼下读不到（暂无），信托先不设立——份额要记到具体的人头上。' };
  var monthly = Math.round(+opts.monthlyYuan || 30000);
  if (monthly < SCF_PARAMS.trustMonthlyMinYuan || monthly > SCF_PARAMS.trustMonthlyMaxYuan) {
    return { ok: false, reason: '每月计提要在 ' + _scfMoney(SCF_PARAMS.trustMonthlyMinYuan) + ' 到 ' +
      _scfMoney(SCF_PARAMS.trustMonthlyMaxYuan) + ' 之间。' };
  }
  var sharePct = +opts.sharePct;
  if (!isFinite(sharePct)) sharePct = 2;
  if (sharePct <= 0 || sharePct > SCF_PARAMS.trustShareMaxPct) {
    return { ok: false, reason: '信托持有的份额要在 0 到 ' + SCF_PARAMS.trustShareMaxPct + '% 之间。' };
  }
  var cash = _scfCash();
  if (cash == null || cash < SCF_PARAMS.trustSetupFeeYuan) {
    return { ok: false, reason: '设立费要 ' + _scfMoney(SCF_PARAMS.trustSetupFeeYuan) + '，账上现金不够，信托先不设立，一分没动。' };
  }
  if (!_scfSpend(SCF_PARAMS.trustSetupFeeYuan, '员工持股信托设立费')) {
    return { ok: false, reason: '设立费没付出去，信托先不设立。' };
  }
  var s = _scfEnsure();
  if (!s) return { ok: false, reason: '眼下还设立不了信托。' };
  var day = _scfDay();
  /* 分红水位对齐到设立这一刻：设立之前的分红不回头补发；设立时
   * 分红账读不到就记基准日为设立前一天，往后读得到时只跟随设立
   * 当天起的新分红。 */
  var divRecs = _scfDividendRecords();
  s.trust = { setupDay: day, monthlyYuan: monthly, sharePct: sharePct,
    poolYuan: 0, totalAccrued: 0, totalDividendIn: 0, totalPaidOut: 0,
    lastAccrualDay: day, unallocatedUnits: 0, leftCount: 0,
    lastDividendSeq: divRecs ? (divRecs.length ? divRecs[divRecs.length - 1].seq : 0) : null,
    divBaselineDay: divRecs ? null : day - 1,
    divDoneSeqs: [], divPendingLogSeq: null,
    members: names.map(function (n) { return { name: n, units: SCF_PARAMS.trustUnitsEach, paidTotal: 0 }; }) };
  s.lastDay = day;
  _scfLog(s, day, '员工持股信托设立了，设立费 ' + _scfMoney(SCF_PARAMS.trustSetupFeeYuan) + ' 已付。' +
    names.length + ' 名员工每人记 ' + SCF_PARAMS.trustUnitsEach + ' 份，往后每月计提 ' + _scfMoney(monthly) +
    ' 进信托池，信托持有公司 ' + sharePct + '% 份额。往后公司一分红，信托那份自动按这份比例进池再分到员工手里，不用再填数。', -SCF_PARAMS.trustSetupFeeYuan);
  _scfBump();
  return { ok: true, trust: s.trust,
    text: '信托设立了：' + names.length + ' 名员工每人 ' + SCF_PARAMS.trustUnitsEach + ' 份，每月计提 ' +
      _scfMoney(monthly) + ' 进池，持有公司 ' + sharePct + '% 份额。池里的钱与公司现金分开记。' };
}
/* 信托那份分红真扣进池、再按份额分到员工（手填与自动跟随共用
 * 这一笔账，只拿信托自己的份额，不碰期权池/行权持股那份）。
 * 调用方先核好份额与现金；份额没记在员工头上时（只自动跟随会
 * 这样）整份先留池里，不丢也不硬分。 */
function _scfTrustPayDividend(s, total, day, auto, recDay, matched) {
  var t = s.trust;
  var trustShare = Math.round(total * t.sharePct / 100);
  if (trustShare <= 0) return { ok: false, tooSmall: true };
  var cash = _scfCash();
  if (cash == null || cash < trustShare) return { ok: false, cashShort: true, trustShareYuan: trustShare };
  if (!_scfSpend(trustShare, '员工持股信托分红进池')) return { ok: false, cashShort: true, trustShareYuan: trustShare };
  var unitsTotal = t.members.reduce(function (sum, m) { return sum + m.units; }, 0);
  t.poolYuan += trustShare;
  t.totalDividendIn += trustShare;
  var paid = 0;
  if (unitsTotal > 0) {
    t.members.forEach(function (m) {
      var share = Math.floor(trustShare * m.units / unitsTotal);
      if (share > 0) { m.paidTotal += share; paid += share; }
    });
  }
  t.poolYuan -= paid;
  t.totalPaidOut += paid;
  s.lastDay = Math.max(s.lastDay, day);
  var head = auto
    ? '公司' + _scfDateTxt(recDay) + '分红 ' + _scfMoney(total) + '，信托那份自动跟随：按 ' + t.sharePct + '% 份额拿到 '
    : '公司这次分红 ' + _scfMoney(total) + '，信托按 ' + t.sharePct + '% 份额拿到 ';
  _scfLog(s, day, head + _scfMoney(trustShare) + ' 进池' +
    (unitsTotal > 0
      ? '，已按份额分到 ' + t.members.length + ' 名员工手里共 ' + _scfMoney(paid) +
        (trustShare - paid > 0 ? '，零头 ' + _scfMoney(trustShare - paid) + ' 留在池里' : '')
      : '，眼下份额没记在任何员工头上，整份先留在池里') +
    '。这份与员工行权持股那份分红是两笔账，没有重复拿。' +
    (auto
      ? '这笔不用再另议：公司分红定下那回已经定过，信托只是按 ' + t.sharePct +
        '% 份额领自己那份 ' + _scfMoney(trustShare) + '，进池后分到员工手里，不静默划走。'
      : '') +
    (matched ? '这笔已与公司分红记录对上，不会再自动发一遍。' : ''), -trustShare);
  return { ok: true, trustShareYuan: trustShare, paidOutYuan: paid, poolYuan: t.poolYuan };
}
/* 手填补记入口（保留兼容）：老板把这次分红总额填进来，信托拿
 * 自己那份。分红来源读不到就拒绝，只展示池内余额，不编数。
 * 手填数与一笔还没自动发的真实分红记录对上时，那笔记为已发，
 * 日界不会再自动发第二遍。 */
/* v2.66 大事拦截扩围、v2.67 或有承诺（开票面额、担保额）：
 * 分红与承诺敞口满 ¥500,000 是大额投资；退居二线时
 * 不由接班人代行，须创始人亲手拍板（判定口
 * GAME.sel.fdrBackstageMajorGate，只读）。首次整笔拦下、零副作用，
 * 返回 needFounderConfirm；玩家亲手点确认后带
 * { founderConfirmed: true } 再办才放行。没退居二线、没到那条线、
 * 判定口未拼入，一律照旧。 */
function _scfFounderGate(kind, amountYuan, opts, what) {
  /* v2.74 大事门补全：董事会表决、退居二线亲手拍板、
   * 近 30 天同类事加起来满线，三样在执行前一并核对
   * （governanceMajorExecuteGate）；被拦一分不动、不
   * 记账，放行才记这一笔。董事会那份不在场时退回只
   * 核创始人那道，口径照旧。 */
  var _kind = kind;
  var _amt = Math.round(amountYuan || 0);
  if (typeof governanceMajorExecuteGate === 'function') {
    try { return governanceMajorExecuteGate(_kind, _amt, opts, { boardCheck: true, boardConsume: true }); }
    catch (e) {
      return { ok: false, blockedBy: ['founder'], majorKind: _kind,
        amountYuan: _amt,
        reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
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
      reason: '老板那边还没核对清楚，' + (what || '这件大事') + '先放一放，核对完再办。' };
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
/* v2.69 敞口预览进确认弹窗：满大事线退居二线被拦下、请老板
 * 亲手确认时，把这笔的面额 / 担保额、敞口、到期日子 / 每季
 * 担保费摆进确认的话里，并说清这是或有承诺、将来可能真出钱，
 * 让老板拍板前看清。只丰富被拦下那一次的确认文案（reason 与
 * confirmText 同文，界面弹窗读 confirmText）；没退居、没到线
 * 不走这里，行为照旧；确认后仍走原来的放行与留档，不双记。 */
function _scfContingentConfirm(blocked, kind, amount, termDays) {
  if (!blocked) return blocked;
  if (!blocked.needFounderConfirm) { blocked.exposureYuan = amount; return blocked; }
  var day = _scfDay();
  var preview;
  if (kind === 'acceptance') {
    var term = Math.round(+termDays || 0);
    preview = { kind: kind, amountYuan: amount, exposureYuan: amount,
      termDays: term, dueDay: day + term,
      text: '拍板前先看清这笔：票面 ' + _scfMoney(amount) + '，敞口 ' + _scfMoney(amount) +
        '，' + term + ' 天后到期（' + _scfDateTxt((day + term)) + '）要整笔兑付。' +
        '这是一笔或有承诺：眼下不付钱，将来可能真要从账上出钱。' };
  } else {
    var feeQ = Math.round(amount * SCF_PARAMS.guaranteeFeeRate / 4);
    var endDay = day + SCF_PARAMS.guaranteeTermDays;
    preview = { kind: kind, amountYuan: amount, exposureYuan: amount,
      feePerQuarterYuan: feeQ, endDay: endDay,
      text: '拍板前先看清这笔：担保额 ' + _scfMoney(amount) + '，敞口 ' + _scfMoney(amount) +
        '，每季担保费 ' + _scfMoney(feeQ) + ' 进账，担保到' + _scfDateTxt(endDay) + '；' +
        '它要是还不上，公司要整笔代偿。' +
        '这是一笔或有承诺：眼下不付钱，将来可能真要从账上出钱。' };
  }
  blocked.exposureYuan = amount;
  blocked.exposurePreview = preview;
  blocked.confirmText = blocked.reason + '\n' + preview.text;
  blocked.reason = blocked.confirmText;
  return blocked;
}
/* ---- v2.68 金额自选：填多少办多少，填错当场明说、零副作用 ---- */
/* 把界面上填的（或调用方传的）金额读成整数元：不是数字、是零
 * 或负数、太小、超过上限，逐样明说为什么不办。数字串可以带
 * 千分位逗号与 ¥，其余花样一律按不是数字算，不猜。 */
function _scfParseAmount(raw, minYuan, maxYuan, label) {
  var noun = label || '金额';
  var num = null;
  if (typeof raw === 'number') num = raw;
  else if (typeof raw === 'string') {
    var t = raw.trim().replace(/,/g, '').replace(/^¥/, '').trim();
    if (/^-?\d+(\.\d+)?([eE][+-]?\d+)?$/.test(t)) num = +t;
  }
  if (num == null || !isFinite(num)) {
    return { ok: false, invalidAmount: true,
      reason: '你填的不是数字，' + noun + '要填数字（' + _scfMoney(minYuan) + ' 到 ' +
        _scfMoney(maxYuan) + '），这笔先不办，什么都没动。' };
  }
  var amount = Math.round(num);
  if (amount <= 0) {
    return { ok: false, invalidAmount: true,
      reason: noun + '不能是 ¥0 或负数，要在 ' + _scfMoney(minYuan) + ' 到 ' +
        _scfMoney(maxYuan) + ' 之间，这笔先不办，什么都没动。' };
  }
  if (amount < minYuan) {
    return { ok: false, invalidAmount: true,
      reason: noun + '太小了，至少 ' + _scfMoney(minYuan) + '，你填的 ' + _scfMoney(amount) +
        ' 这笔先不办，什么都没动。' };
  }
  if (amount > maxYuan) {
    return { ok: false, invalidAmount: true,
      reason: noun + '最高 ' + _scfMoney(maxYuan) + '，你填的 ' + _scfMoney(amount) +
        ' 超过了上限，这笔先不办，什么都没动。' };
  }
  return { ok: true, amount: amount };
}
/* 大事那条线与眼下退没退居二线（只读问老板那边；问不到就按
 * ¥500,000 那条线摆，退没退居标不知道、只说退居后怎么办）。
 * 这只是填金额时先看一眼，走 probe 核对：不算真拦下、不往
 * 董事会改线复盘账上记数，真去办被拦才记。 */
function _scfMajorLineInfo(kind, amountYuan) {
  var fn = null;
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.sel &&
        typeof GAME.sel.fdrBackstageMajorGate === 'function') fn = GAME.sel.fdrBackstageMajorGate;
  } catch (e) {}
  if (!fn && typeof fdr2BackstageMajorGate === 'function') fn = fdr2BackstageMajorGate;
  if (fn) {
    try {
      var g = fn(kind, Math.round(amountYuan || 0), { probe: true });
      if (g && _scfNum(g.investLineYuan) != null) {
        return { lineYuan: Math.round(g.investLineYuan), backstageOn: !!g.backstageOn,
          founderMustDecide: !!g.founderMustDecide,
          aggregated: !!g.aggregated, windowSumYuan: g.windowSumYuan || 0,
          totalYuan: g.totalYuan || 0 };
      }
    } catch (e) {}
  }
  return { lineYuan: SCF_PARAMS.majorLineFallbackYuan, backstageOn: null,
    founderMustDecide: null };
}
function _scfMajorPreviewText(info, amount) {
  if (amount < info.lineYuan && info.aggregated && info.founderMustDecide) {
    return '这笔单看没到 ' + _scfMoney(info.lineYuan) + ' 那条大事线，可这阵子同类承诺已经许了 ' +
      _scfMoney(info.windowSumYuan) + '，加上这一笔近 30 天同类事加起来已满线（共 ' +
      _scfMoney(info.totalYuan) + '），你退居二线了，这笔须你亲手拍板，确认之前什么都不签。';
  }
  if (amount < info.lineYuan) {
    return '没到 ' + _scfMoney(info.lineYuan) + ' 那条大事线，退居二线后也是日常事，不用你亲手拍板。';
  }
  if (info.backstageOn === true) {
    return '已满 ' + _scfMoney(info.lineYuan) + ' 那条大事线，你退居二线了，这笔须你亲手拍板，确认之前一分钱不动、什么都不改。';
  }
  if (info.backstageOn === false) {
    return '已满 ' + _scfMoney(info.lineYuan) + ' 那条大事线，你还在亲政，照旧过你的手；退居二线后这笔须你亲手拍板。';
  }
  return '已满 ' + _scfMoney(info.lineYuan) + ' 那条大事线，退居二线后这笔须你亲手拍板。';
}
/* 填金额时先看一眼（只读，不落键、不动现金）：这笔将来要出
 * 多少钱、到没到大事线、退居二线时要不要亲手拍板，票据看
 * 到期日子、担保看每季担保费与担保到期日子；眼下家底兜不
 * 兜得住也一并说清。填错了就把拒绝的话摆出来。 */
function scfAmountPreview(kind, rawAmount, termDays) {
  var isNote = kind === 'note' || kind === 'acceptance';
  var isGuarantee = kind === 'guarantee';
  if (!isNote && !isGuarantee) {
    return { ok: false, reason: '先说清是开票还是担保，才知道这笔钱将来怎么出。',
      text: '先说清是开票还是担保，才知道这笔钱将来怎么出。' };
  }
  var gateKind = isNote ? 'acceptance' : 'guarantee';
  var parsed = isNote
    ? _scfParseAmount(rawAmount, SCF_PARAMS.noteMinYuan, SCF_PARAMS.noteMaxYuan, '票面金额')
    : _scfParseAmount(rawAmount, SCF_PARAMS.guaranteeMinYuan, SCF_PARAMS.guaranteeMaxYuan, '担保金额');
  if (!parsed.ok) {
    var info0 = _scfMajorLineInfo(gateKind, 0);
    return { ok: false, kind: gateKind, invalidAmount: true, amountYuan: null,
      exposureYuan: null, majorLineYuan: info0.lineYuan, reachesMajorLine: false,
      backstageOn: info0.backstageOn, needFounderConfirm: false,
      reason: parsed.reason, text: parsed.reason };
  }
  var amount = parsed.amount;
  var day = _scfDay();
  var info = _scfMajorLineInfo(gateKind, amount);
  var cash = _scfCash();
  var peek = _scfPeek();
  var out = { ok: true, kind: gateKind, amountYuan: amount, exposureYuan: amount,
    majorLineYuan: info.lineYuan, reachesMajorLine: amount >= info.lineYuan,
    backstageOn: info.backstageOn,
    needFounderConfirm: info.founderMustDecide === true };
  if (isNote) {
    var term = termDays == null ? null : Math.round(+termDays || 0);
    if (term != null && SCF_PARAMS.noteTerms.indexOf(term) < 0) {
      return { ok: false, kind: gateKind, amountYuan: amount, exposureYuan: amount,
        majorLineYuan: info.lineYuan, reachesMajorLine: out.reachesMajorLine,
        backstageOn: info.backstageOn, needFounderConfirm: out.needFounderConfirm,
        reason: '票据期限只能选 90 天或 180 天。', text: '票据期限只能选 90 天或 180 天。' };
    }
    out.termDays = term;
    out.dueDay = day + (term || 90);
    out.dueDay90 = day + 90;
    out.dueDay180 = day + 180;
    out.notesOutstandingYuan = peek ? _scfNotesOutstanding(peek) : 0;
    out.capYuan = cash != null ? Math.floor(cash * SCF_PARAMS.noteCapCashRatio) : null;
    out.withinCap = out.capYuan == null ? null :
      out.notesOutstandingYuan + amount <= out.capYuan;
    out.text = '这张票面额 ' + _scfMoney(amount) + '，到期要整笔兑付 ' + _scfMoney(amount) +
      '：开 90 天到' + _scfDateTxt(out.dueDay90) + '到期，开 180 天到' + _scfDateTxt(out.dueDay180) + '到期。' +
      _scfMajorPreviewText(info, amount) +
      (out.withinCap === false
        ? '眼下未到期的票加上这张有 ' + _scfMoney(out.notesOutstandingYuan + amount) +
          '，超过现金能兜住的上限 ' + _scfMoney(out.capYuan) + '，这张眼下开不了。'
        : '');
  } else {
    out.feePerQuarterYuan = Math.round(amount * SCF_PARAMS.guaranteeFeeRate / 4);
    out.feeTotalYuan = out.feePerQuarterYuan * 4;
    out.endDay = day + SCF_PARAMS.guaranteeTermDays;
    out.guaranteesActiveYuan = peek ? _scfGuaranteesActive(peek) : 0;
    out.capYuan = cash != null ? Math.floor(cash * SCF_PARAMS.guaranteeCapCashRatio) : null;
    out.withinCap = out.capYuan == null ? null :
      out.guaranteesActiveYuan + amount <= out.capYuan;
    out.text = '这笔担保 ' + _scfMoney(amount) + '，它要是还不上，公司要整笔代偿 ' +
      _scfMoney(amount) + '。担保费每季 ' + _scfMoney(out.feePerQuarterYuan) +
      ' 进账，担保到' + _scfDateTxt(out.endDay) + '。' +
      _scfMajorPreviewText(info, amount) +
      (out.withinCap === false
        ? '眼下在保担保加上这笔有 ' + _scfMoney(out.guaranteesActiveYuan + amount) +
          '，超过上限 ' + _scfMoney(out.capYuan) + '（眼下现金的一半），这笔眼下签不了。'
        : '');
  }
  return out;
}
function scfNoteAmountPreview(rawAmount, termDays) {
  return scfAmountPreview('note', rawAmount, termDays);
}
function scfGuaranteeAmountPreview(rawAmount) {
  return scfAmountPreview('guarantee', rawAmount);
}
/* 界面联动：填金额 / 点快捷档位就把预览换成新填的数。只动
 * 这一页上摆着的话，不落键、不动现金。 */
function _scfUiSetPreview(id, text) {
  try {
    if (typeof document !== 'undefined' && document && document.getElementById) {
      var el = document.getElementById(id);
      if (el) el.textContent = text;
    }
  } catch (e) {}
}
function _scfUiSetInput(id, value) {
  try {
    if (typeof document !== 'undefined' && document && document.getElementById) {
      var el = document.getElementById(id);
      /* 正填着的框不重写，免得光标被打断；填错也原样留着 */
      if (el && String(el.value == null ? '' : el.value) !== String(value)) {
        el.value = String(value);
      }
    }
  } catch (e) {}
}
/* 改数只改草稿（勾了记住随账保存，没勾留进这一页刷新还
 * 在），不开票、不担保、不动现金；填错逐样明说、原样留
 * 着。票据担保页与设置页两个框与两处预览一并跟上。 */
function scfNoteAmountUI(rawAmount) {
  _scfDraftBound = true; /* 这一页的草稿已归到眼下这局 */
  _scfDraftDropped = false; /* 已按眼下这局重新填数 */
  _scfUiDraft.noteAmount = String(rawAmount == null ? '' : rawAmount);
  _scfPersistAmountDraft(); /* 勾了记住才同步保存 */
  _scfSessionDraftWrite(); /* 没勾留进这一页，勾着时不写 */
  var p = scfNoteAmountPreview(rawAmount);
  _scfUiSetPreview('scfNotePreview', p.text);
  _scfUiSetPreview('suiteScfNotePreview', p.text);
  _scfUiSetInput('scfNoteAmount', _scfUiDraft.noteAmount);
  _scfUiSetInput('suiteScfNoteAmount', _scfUiDraft.noteAmount);
  return p;
}
function scfGuaranteeAmountUI(rawAmount) {
  _scfDraftBound = true; /* 这一页的草稿已归到眼下这局 */
  _scfDraftDropped = false; /* 已按眼下这局重新填数 */
  _scfUiDraft.guaranteeAmount = String(rawAmount == null ? '' : rawAmount);
  _scfPersistAmountDraft(); /* 勾了记住才同步保存 */
  _scfSessionDraftWrite(); /* 没勾留进这一页，勾着时不写 */
  var p = scfGuaranteeAmountPreview(rawAmount);
  _scfUiSetPreview('scfGuaranteePreview', p.text);
  _scfUiSetPreview('suiteScfGuaranteePreview', p.text);
  _scfUiSetInput('scfGuaranteeAmount', _scfUiDraft.guaranteeAmount);
  _scfUiSetInput('suiteScfGuaranteeAmount', _scfUiDraft.guaranteeAmount);
  return p;
}
function scfSetNoteAmountUI(amountYuan) {
  var p = scfNoteAmountUI(amountYuan);
  _scfUiSetInput('scfNoteAmount', amountYuan);
  return p;
}
function scfSetGuaranteeAmountUI(amountYuan) {
  var p = scfGuaranteeAmountUI(amountYuan);
  _scfUiSetInput('scfGuaranteeAmount', amountYuan);
  return p;
}
/* 点开票 / 担保按钮前先把输入框眼下的数记进草稿（v2.69）：
 * 万一填数时没触发联动，确认取消、填错被拒、重摆界面后，
 * 框里还是老板刚填的那个数，不退回旧草稿。框不在界面上时
 * 什么都不动，草稿原样留着。 */
function _scfUiReadInput(id) {
  try {
    if (typeof document !== 'undefined' && document && document.getElementById) {
      var el = document.getElementById(id);
      if (el && el.value != null) return String(el.value);
    }
  } catch (e) {}
  return null;
}
function scfSyncNoteAmountDraftUI() {
  var v = _scfUiReadInput('scfNoteAmount');
  if (v != null) scfNoteAmountUI(v);
  return _scfUiDraft.noteAmount;
}
function scfSyncGuaranteeAmountDraftUI() {
  var v = _scfUiReadInput('scfGuaranteeAmount');
  if (v != null) scfGuaranteeAmountUI(v);
  return _scfUiDraft.guaranteeAmount;
}
/* 界面按钮入口：开大额票据、签大额担保先拦下请老板确认，
 * 亲手点确认才带 founderConfirmed 再办（v2.67 或有承诺，
 * 敞口按面额/担保额算；v2.68 金额读界面上填的数；v2.69 点
 * 按钮先把框里的数记进草稿，确认文案带敞口预览要点）。办不
 * 成（填错金额、家底兜不住等）把原因当场摆给老板看。
 * baseCall 是不带收尾括号的调用串，syncFn 是记草稿的函数名。 */
function _scfGateOnclick(baseCall, what, syncFn) {
  return '(function(){' + (syncFn ? syncFn + '();' : '') + 'var r=' + baseCall + ');' +
    "if(r&&!r.ok&&r.needFounderConfirm&&typeof confirm==='function'&&" +
    "confirm((r.confirmText||r.reason)+'\\n\\n你确认亲手拍板" + what + "吗？'))" +
    'r=' + baseCall + ',{founderConfirmed:true});' +
    "if(r&&!r.ok&&!r.needFounderConfirm&&r.reason&&typeof alert==='function')alert(r.reason);" +
    'return r;})()';
}
/* 界面按钮入口：分红先拦下请老板确认，亲手点确认才发 */
function scfTrustDividendUI(totalDividendYuan) {
  var r = scfTrustDividend(totalDividendYuan);
  if (r && !r.ok && r.needFounderConfirm && typeof confirm === 'function' &&
      confirm(r.reason + '\n\n你确认亲手拍板发这笔分红吗？'))
    r = scfTrustDividend(totalDividendYuan, { founderConfirmed: true });
  return r;
}
function scfTrustDividend(totalDividendYuan, opts) {
  opts = opts || {};
  var peek = _scfPeek();
  if (!peek || !peek.trust) return { ok: false, reason: '员工持股信托还没设立，没有份额可分红。' };
  var eq = _scfEquityStruct();
  if (!eq) {
    return { ok: false, poolYuan: peek.trust.poolYuan,
      reason: '公司持股与分红的账眼下读不到（暂无），这回分红先不发，免得编数。信托池里眼下有 ' +
        _scfMoney(peek.trust.poolYuan) + '，先原样留着。' };
  }
  var total = Math.round(+totalDividendYuan || 0);
  if (total <= 0) return { ok: false, reason: '先把这次公司分红的总额填上，信托才知道自己那份是多少。' };
  var t = peek.trust;
  var trustShare = Math.round(total * t.sharePct / 100);
  if (trustShare <= 0) return { ok: false, reason: '信托份额太小，这次分红分到信托头上凑不满一元。' };
  var cash = _scfCash();
  if (cash == null || cash < trustShare) {
    return { ok: false, reason: '信托这份分红要 ' + _scfMoney(trustShare) + '，账上现金不够，整笔先不发，一分没动。' };
  }
  var unitsTotal = t.members.reduce(function (sum, m) { return sum + m.units; }, 0);
  if (unitsTotal <= 0) return { ok: false, reason: '信托份额眼下没记在任何员工头上，分红先不发。' };
  var _fgDiv = _scfFounderGate('dividend', total, opts, '这笔分红');
  if (_fgDiv) return _fgDiv;
  var s = _scfEnsure();
  t = s.trust;
  /* 先与真实分红记录对账：对上还没自动发的那笔，付完就记为已发 */
  var recs = _scfTrustDividendBaseline(t);
  var matched = null;
  if (recs) {
    for (var i = 0; i < recs.length; i++) {
      var r = recs[i];
      if (r.seq > t.lastDividendSeq && t.divDoneSeqs.indexOf(r.seq) < 0 && r.totalYuan === total) { matched = r; break; }
    }
  }
  var res = _scfTrustPayDividend(s, total, _scfDay(), false, null, !!matched);
  if (!res.ok) { if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts); return { ok: false, reason: '分红的钱没划出去，先不发。' }; }
  if (matched) {
    t.divDoneSeqs.push(matched.seq);
    /* 水位顺着已发的记录往前推，后面的新分红照常自动跟随 */
    if (recs) {
      for (var j = 0; j < recs.length; j++) {
        var r2 = recs[j];
        if (r2.seq <= t.lastDividendSeq) continue;
        if (t.divDoneSeqs.indexOf(r2.seq) < 0) break;
        t.lastDividendSeq = r2.seq;
      }
      t.divDoneSeqs = t.divDoneSeqs.filter(function (x) { return x > t.lastDividendSeq; });
    }
  } else if (_scfNum(t.lastDividendSeq) == null) {
    /* 分红账眼下读不到、没法对账：基准日推到今天，免得往后账读
     * 得到时把这笔再自动发一遍；此后的新分红照常跟随。 */
    t.divBaselineDay = Math.max(_scfNum(t.divBaselineDay) || 0, _scfDay());
  }
  _scfBump();
  if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
  return { ok: true, trustShareYuan: res.trustShareYuan, paidOutYuan: res.paidOutYuan, poolYuan: res.poolYuan,
    matchedDividendDay: matched ? matched.day : null,
    text: '信托分红到账 ' + _scfMoney(res.trustShareYuan) + ' 进池，已分到员工手里 ' + _scfMoney(res.paidOutYuan) +
      '，池里还留着 ' + _scfMoney(res.poolYuan) + '。' +
      (matched ? '这笔已与公司' + _scfDateTxt(matched.day) + '的分红记录对上，不会再自动发一遍。' : '') };
}
/* 自动跟随（日界里调）：分红账里水位之后、日子已到的新分红，
 * 按记录先后一笔笔真扣真分，处理完一笔水位推一格，同一笔绝不
 * 发两遍。现金不够付信托那份的先记着明说（只说一次），水位不
 * 越过它，往后日子现金宽裕了自动补发；凑不满一元的记明跳过。
 * 分红账读不到就不动、不编数。 */
function _scfTrustAutoDividends(s, day) {
  var t = s.trust;
  if (!t) return false;
  var recs = _scfTrustDividendBaseline(t);
  if (!recs) return false;
  var changed = false;
  for (var i = 0; i < recs.length; i++) {
    var r = recs[i];
    if (r.seq <= t.lastDividendSeq) continue;
    if (r.day > day) break; /* 还没到这笔分红的日子，按先后等着 */
    if (t.divDoneSeqs.indexOf(r.seq) >= 0) {
      t.lastDividendSeq = r.seq;
      t.divDoneSeqs = t.divDoneSeqs.filter(function (x) { return x > r.seq; });
      changed = true;
      continue;
    }
    var trustShare = Math.round(r.totalYuan * t.sharePct / 100);
    if (trustShare <= 0) {
      t.lastDividendSeq = r.seq;
      _scfLog(s, day, '公司' + _scfDateTxt(r.day) + '分红 ' + _scfMoney(r.totalYuan) +
        '，信托份额太小，分到信托头上凑不满一元，这笔就不发了。', 0);
      changed = true;
      continue;
    }
    var res = _scfTrustPayDividend(s, r.totalYuan, day, true, r.day, false);
    if (!res.ok) {
      if (t.divPendingLogSeq !== r.seq) {
        t.divPendingLogSeq = r.seq;
        _scfLog(s, day, '公司' + _scfDateTxt(r.day) + '分红 ' + _scfMoney(r.totalYuan) + '，信托那份要 ' +
          _scfMoney(trustShare) + '，可账上现金不够，先记着。现金宽裕了自动补发进池，不会漏也不会重复。', 0);
        _scfFeed('信托分红待补发', '公司分红信托那份 ' + _scfMoney(trustShare) + ' 现金不够先记着，宽裕了自动补发。');
        changed = true;
      }
      break; /* 水位不越过没付的这笔，后面的排队等 */
    }
    t.lastDividendSeq = r.seq;
    t.divPendingLogSeq = null;
    changed = true;
  }
  return changed;
}
function scfTrustMemberLeave(name) {
  var peek = _scfPeek();
  if (!peek || !peek.trust) return { ok: false, reason: '员工持股信托还没设立。' };
  if (!peek.trust.members.some(function (m) { return m.name === name; })) {
    return { ok: false, reason: '信托名单里没有这个人。' };
  }
  /* v2.81 补办口硬校验：还在职的人不能被移出信托——这颗钮只补办
   * 已经离职、份额还挂着没回池的那笔（日界本会自动清）。在职
   * 名单读不到时一律先不办、明说，不乱清人（与日界同一口径）。 */
  var names281 = _scfEmployees();
  if (!names281) {
    return { ok: false, reason: '在职名单眼下对不上，先不办' + name + '的离职回池，免得把还在职的人份额误清掉。' };
  }
  if (names281.indexOf(name) >= 0) {
    return { ok: false, reason: name + '还在职，不能把他的信托份额清回池里。等他真离职了，份额再回池。' };
  }
  var s = _scfEnsure();
  var t = s.trust;
  for (var i = 0; i < t.members.length; i++) {
    if (t.members[i].name === name) {
      var m = t.members.splice(i, 1)[0];
      t.unallocatedUnits += m.units;
      t.leftCount += 1;
      s.lastDay = _scfDay();
      _scfLog(s, _scfDay(), m.name + '离职了，他在信托里的 ' + m.units + ' 份回到池里，记为未分配份额，往后分红不再算他那份。', 0);
      _scfBump();
      return { ok: true, returnedUnits: m.units, text: m.name + '的 ' + m.units + ' 份已回池。' };
    }
  }
  return { ok: false, reason: '信托名单里没有这个人。' };
}
function _scfTrustDay(s, day) {
  var t = s.trust;
  if (!t) return false;
  var changed = false;
  /* 离职回池：在职名单读得到才核，读不到不乱清人 */
  var names = _scfEmployees();
  if (names) {
    var gone = t.members.filter(function (m) { return names.indexOf(m.name) < 0; });
    gone.forEach(function (m) {
      t.members.splice(t.members.indexOf(m), 1);
      t.unallocatedUnits += m.units;
      t.leftCount += 1;
      _scfLog(s, day, m.name + '不在在职名单里了，他在信托里的 ' + m.units + ' 份回到池里，记为未分配份额。', 0);
      changed = true;
    });
  }
  /* 公司真分红自动跟随：新分红记录到日子就按信托份额进池分配 */
  if (_scfTrustAutoDividends(s, day)) changed = true;
  /* 每月计提：满 30 天一笔，现金不够当月不提并明说，不欠账 */
  while (day - t.lastAccrualDay >= 30) {
    t.lastAccrualDay += 30;
    var cash = _scfCash();
    if (cash != null && cash >= t.monthlyYuan && _scfSpend(t.monthlyYuan, '员工持股信托每月计提')) {
      t.poolYuan += t.monthlyYuan;
      t.totalAccrued += t.monthlyYuan;
      _scfLog(s, day, '信托每月计提 ' + _scfMoney(t.monthlyYuan) + ' 已进池，池里眼下 ' + _scfMoney(t.poolYuan) +
        '（与公司现金分开记）。', -t.monthlyYuan);
    } else {
      _scfLog(s, day, '信托这个月的计提 ' + _scfMoney(t.monthlyYuan) + ' 没提：账上现金不够，当月就不提了，不欠账，池里还是 ' +
        _scfMoney(t.poolYuan) + '。', 0);
    }
    changed = true;
  }
  return changed;
}

/* ================= 4) 日常货款账期 =================
 * 老板定一档，往后日常进货的货款按这一档走：
 *  现结（cash）：当天付清，享 2% 折扣（单笔封顶
 *    ¥20,000、近 30 天合计封顶 ¥100,000）。折扣只在
 *    scfPayTermsQuote 一处算，折后净额就是这笔食材货款
 *    真正要付的钱，别处不许再乘一遍。
 *  标准（standard，开局默认）：30 天后付，无折扣无代价。
 *    没定过档就是这一档，只看不落键、零变化。
 *  长账期（long）：60 天后付，现金晚出一个月；代价明
 *    说——改过去时各供应商关系 -2，挂着长账期期间供货
 *    优先打折（scfPayTermsSupplyFactor 为 0.97，排在现
 *    结与标准账期的客户后面，紧俏货先紧着人家）。
 * 与承兑票据严格分开：票据 90/180 天整笔延期，日常货款
 * 逐笔挂账到期逐笔付；同一笔货款凭单号只进一本账，已
 * 开票的、已在中央厨房挂应付走三单审核的，再记到这里
 * 一律拒绝，免得同一笔付两遍。到期现金不够记逾期：罚
 * 息按欠款万分之五按日计（与票据同一口径、两本账分开
 * 算），该供应商关系 -2 并明说；现金够付罚息先付罚息，
 * 够整笔就连罚息整笔了结，不够就欠着明说、不假装付了。
 * 改档冷却 30 天（首次定档不受限），改了只管往后的新
 * 货款，已挂账的到期日子不变。挂账后未付合计是大额承
 * 诺的敞口：记一笔或改到长账期时，敞口过大额聚合门
 * （_scfFounderGate，kind 为 contingent，沿用既有门函
 * 数），被拦整笔拒绝、零副作用。 */
var _SCF_PAY_TIERS = {
  cash: { label: '现结', days: SCF_PARAMS.payTermCashDays },
  standard: { label: '30 天标准', days: SCF_PARAMS.payTermStandardDays },
  long: { label: '60 天长账期', days: SCF_PARAMS.payTermLongDays }
};
function _scfPayTierOk(tier) {
  return tier === 'cash' || tier === 'standard' || tier === 'long';
}
/* 清洗一份账期账（纯函数，不动原对象）：档位不对回标准
 * 档，坏行剔除，折扣封顶重算、净额以货款减折扣为准，
 * 单号重复只认头一笔。单号写成 __proto__ 之类也只当普
 * 通字符串比对（去重表无原型），不许顺着原型链写东西。 */
function _scfPayTermsClean(raw) {
  if (!raw || typeof raw !== 'object' || Array.isArray(raw)) return null;
  var today = _scfDay();
  var tier = _scfPayTierOk(raw.tier) ? raw.tier : 'standard';
  var lastChangeDay = _scfNum(raw.lastChangeDay);
  lastChangeDay = (lastChangeDay != null && lastChangeDay > 0)
    ? Math.min(Math.floor(lastChangeDay), today) : 0;
  var seen = Object.create(null);
  var entries = [];
  (Array.isArray(raw.entries) ? raw.entries : []).forEach(function (e) {
    if (!e || typeof e !== 'object' || Array.isArray(e)) return;
    var gross = _scfNum(e.grossYuan);
    if (gross == null || gross <= 0) return;
    gross = Math.min(Math.round(gross), SCF_PARAMS.payTermMaxYuan);
    var discount = _scfNum(e.discountYuan);
    discount = discount == null ? 0 : Math.round(discount);
    discount = Math.max(0, Math.min(discount, gross,
      SCF_PARAMS.payTermDiscountCapPerYuan));
    var ref = typeof e.ref === 'string' ? e.ref.slice(0, 64) : '';
    var id = typeof e.id === 'string' && e.id ? e.id.slice(0, 64) : '';
    if ((ref && seen[ref]) || (id && seen[id])) return; /* 同一笔只认头一笔 */
    if (ref) seen[ref] = true;
    if (id) seen[id] = true;
    var eTier = _scfPayTierOk(e.tier) ? e.tier : tier;
    var bookedDay = _scfNum(e.bookedDay);
    bookedDay = bookedDay != null && bookedDay > 0
      ? Math.floor(bookedDay) : today;
    var dueDay = _scfNum(e.dueDay);
    dueDay = dueDay != null ? Math.floor(dueDay)
      : bookedDay + _SCF_PAY_TIERS[eTier].days;
    if (dueDay < bookedDay) dueDay = bookedDay + _SCF_PAY_TIERS[eTier].days;
    if (dueDay > bookedDay + 90) dueDay = bookedDay + 90;
    var paidDay = _scfNum(e.paidDay);
    paidDay = paidDay != null && paidDay > 0 ? Math.floor(paidDay) : null;
    var status = ['待付', '已付', '逾期'].indexOf(e.status) >= 0
      ? e.status : (paidDay != null ? '已付' : '待付');
    if (status === '已付' && paidDay == null) paidDay = dueDay;
    if (status !== '已付') paidDay = null;
    var penaltyOwed = _scfNum(e.penaltyOwed);
    var penaltyPaid = _scfNum(e.penaltyPaid);
    entries.push({
      id: id || 'pay-x', ref: ref,
      supId: e.supId != null ? String(e.supId).slice(0, 64) : '',
      supName: typeof e.supName === 'string' && e.supName
        ? e.supName.slice(0, 64) : '供应商',
      grossYuan: gross, discountYuan: discount,
      amount: gross - discount, tier: eTier,
      bookedDay: bookedDay, dueDay: dueDay, status: status,
      penaltyOwed: penaltyOwed != null && penaltyOwed > 0
        ? Math.round(penaltyOwed) : 0,
      penaltyPaid: penaltyPaid != null && penaltyPaid > 0
        ? Math.round(penaltyPaid) : 0,
      penaltyThroughDay: (function () {
        var pt = _scfNum(e.penaltyThroughDay);
        return pt != null && pt >= dueDay ? Math.floor(pt) : dueDay;
      })(),
      paidDay: paidDay,
      relHit: e.relHit === true
    });
  });
  /* 账别越攒越大：未付的一笔不丢，已付的只留最近的 */
  if (entries.length > 300) {
    var unpaid = entries.filter(function (e) { return e.status !== '已付'; });
    var paid = entries.filter(function (e) { return e.status === '已付'; });
    entries = unpaid.concat(paid.slice(-Math.max(0, 300 - unpaid.length)));
    entries.sort(function (a, b) { return a.bookedDay - b.bookedDay; });
  }
  /* 现结折扣额度按日记一本小账：台账截断丢掉旧已付行时，
   * 近 30 天已享折扣不跟着消失，封顶洗不掉。 */
  var discountByDay = Object.create(null);
  entries.forEach(function (e) {
    if (e.discountYuan > 0) {
      discountByDay[e.bookedDay] = (discountByDay[e.bookedDay] || 0)
        + e.discountYuan;
    }
  });
  (Array.isArray(raw.discountDays) ? raw.discountDays : []).forEach(function (d) {
    if (!d || typeof d !== 'object') return;
    var dd = _scfNum(d.day), amt = _scfNum(d.amountYuan);
    if (dd == null || dd <= 0 || amt == null || amt <= 0) return;
    dd = Math.floor(dd);
    discountByDay[dd] = Math.max(discountByDay[dd] || 0,
      Math.min(Math.round(amt), SCF_PARAMS.payTermDiscountCap30Yuan));
  });
  var discountDays = Object.keys(discountByDay).map(function (k) {
    return { day: +k, amountYuan: discountByDay[k] };
  }).filter(function (d) { return d.day > today - 90; })
    .sort(function (a, b) { return a.day - b.day; }).slice(-90);
  return { tier: tier, lastChangeDay: lastChangeDay, entries: entries,
    discountDays: discountDays };
}
/* 动手时才清洗落账；没这项就不新建（默认标准档零变化），
 * 样子坏透的整项清掉回默认，不猜老板定的是哪一档。 */
function _scfHealPayTerms(s) {
  if (!s || s.payTerms == null) return null;
  var clean = _scfPayTermsClean(s.payTerms);
  if (!clean) { delete s.payTerms; return null; }
  s.payTerms = clean;
  return clean;
}
/* 只读眼下的账期账（清洗副本，不落键、不动原账）。 */
function _scfPayTermsPeek() {
  var s = _scfPeek();
  if (!s || s.payTerms == null) return null;
  return _scfPayTermsClean(s.payTerms);
}
function _scfPayTermsTier() {
  var pt = _scfPayTermsPeek();
  return pt ? pt.tier : 'standard';
}
function _scfPayTermsOutstanding(pt) {
  if (!pt) return 0;
  return pt.entries.reduce(function (sum, e) {
    return sum + (e.status === '已付' ? 0 : e.amount + e.penaltyOwed);
  }, 0);
}
/* 近 30 天已享的现结折扣（封顶额度就剩这么多可用）。 */
function _scfPayTermsDiscountUsed30(pt, day) {
  if (!pt) return 0;
  if (Array.isArray(pt.discountDays) && pt.discountDays.length) {
    return pt.discountDays.reduce(function (sum, d) {
      return sum + (d.day > day - 30 && d.day <= day ? d.amountYuan : 0);
    }, 0);
  }
  return pt.entries.reduce(function (sum, e) {
    return sum + (e.bookedDay > day - 30 && e.bookedDay <= day
      ? e.discountYuan : 0);
  }, 0);
}
/* 供货优先：长账期排在后面（0.97），现结与标准照常（1）。
 * 只读现算、不落键，供到货满足那边取用。 */
function scfPayTermsSupplyFactor() {
  return _scfPayTermsTier() === 'long'
    ? SCF_PARAMS.payTermLongSupplyFactor : 1;
}
/* 现结折扣的唯一算法：给一笔货款报价——哪一档、哪天付、
 * 折多少、净付多少。折后净额就是这笔食材货款真正要付
 * 的钱；食材成本那边要认折扣就认这里的 discountYuan /
 * netYuan，不要再乘一遍。只读，不落键、不动现金。 */
function scfPayTermsQuote(grossYuan, tierOverride) {
  var tier = tierOverride == null ? _scfPayTermsTier() : tierOverride;
  if (!_scfPayTierOk(tier)) {
    return { ok: false, reason: '账期只有现结、30 天标准、60 天长账期三档，先说清定哪一档。' };
  }
  var parsed = _scfParseAmount(grossYuan, SCF_PARAMS.payTermMinYuan,
    SCF_PARAMS.payTermMaxYuan, '货款金额');
  if (!parsed.ok) return parsed;
  var gross = parsed.amount;
  var day = _scfDay();
  var discount = 0;
  if (tier === 'cash') {
    var room = Math.max(0, SCF_PARAMS.payTermDiscountCap30Yuan -
      _scfPayTermsDiscountUsed30(_scfPayTermsPeek(), day));
    discount = Math.min(Math.round(gross * SCF_PARAMS.payTermCashDiscountRate),
      SCF_PARAMS.payTermDiscountCapPerYuan, room);
  }
  var net = gross - discount;
  var dueDay = day + _SCF_PAY_TIERS[tier].days;
  return { ok: true, tier: tier, tierLabel: _SCF_PAY_TIERS[tier].label,
    days: _SCF_PAY_TIERS[tier].days, grossYuan: gross,
    discountYuan: discount, netYuan: net,
    factor: gross > 0 ? net / gross : 1,
    supplyFactor: tier === 'long' ? SCF_PARAMS.payTermLongSupplyFactor : 1,
    dueDay: dueDay, dueText: _scfDateTxt(dueDay),
    text: tier === 'cash'
      ? '现结：货款 ' + _scfMoney(gross) + ' 今天付清，折扣 ' +
        _scfMoney(discount) + '，实付 ' + _scfMoney(net) + '。'
      : _SCF_PAY_TIERS[tier].label + '：货款 ' + _scfMoney(gross) + ' 到' +
        _scfDateTxt(dueDay) + '付清' +
        (tier === 'long' ? '；账期拉长，供应商那边供货会排在现结客户后面。' : '。') };
}
/* 食材成本认折扣的入口与报价是同一处算法（别名指同一
 * 个函数），免得两处各算一遍、同一份折扣算两回。 */
var scfPayTermsFoodCostQuote = scfPayTermsQuote;
/* 眼下这一档折算到食材货款上的成数（现结 0.98、其余 1，
 * 封顶就在这 2% 里）。只作摆给老板看的成数；真记账认
 * scfPayTermsQuote 的净额，不要拿成数再乘一遍。 */
function scfPayTermsFoodCostFactor() {
  return _scfPayTermsTier() === 'cash'
    ? 1 - SCF_PARAMS.payTermCashDiscountRate : 1;
}
/* 老板定档。定回眼下这一档什么都不动（没定过档时定标
 * 准档也不落键，开局样子照旧）；改档冷却 30 天；改到长
 * 账期时未付敞口过大额聚合门，并当场明说关系与供货优
 * 先的代价。被拒整笔零副作用。 */
function scfPayTermsSetTier(tier, opts) {
  opts = opts || {};
  if (!_scfPayTierOk(tier)) {
    return { ok: false, reason: '账期只有现结、30 天标准、60 天长账期三档，先说清定哪一档。' };
  }
  var pt = _scfPayTermsPeek();
  var current = pt ? pt.tier : 'standard';
  var day = _scfDay();
  if (tier === current) {
    return { ok: true, tier: tier, previousTier: current, unchanged: true,
      text: '日常货款眼下就是' + _SCF_PAY_TIERS[tier].label + '，不用改。' };
  }
  if (pt && pt.lastChangeDay > 0 &&
      day < pt.lastChangeDay + SCF_PARAMS.payTermCooldownDays) {
    var until = pt.lastChangeDay + SCF_PARAMS.payTermCooldownDays;
    return { ok: false, cooldownUntilDay: until,
      reason: '账期刚改过没多久，供应商那边排款供货都按新档排好了。' +
        _scfDateTxt(until) + '以后再改，这次先不动。' };
  }
  var suppliers = tier === 'long' ? _scfSuppliers() : null;
  var exposure = _scfPayTermsOutstanding(pt);
  if (tier === 'long' && exposure > 0) {
    var _fgTier = _scfFounderGate('contingent', exposure, opts,
      '把日常货款改到 60 天长账期');
    if (_fgTier) return _fgTier;
  }
  var s = _scfEnsure();
  if (!s) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts);
    return { ok: false, reason: '眼下还定不了账期。' };
  }
  if (!s.payTerms) s.payTerms = { tier: 'standard', lastChangeDay: 0, entries: [] };
  s.payTerms.tier = tier;
  s.payTerms.lastChangeDay = day;
  var relNote = '';
  if (tier === 'long' && suppliers) {
    suppliers.forEach(function (sup) {
      if (_scfNum(sup.rel) != null) {
        sup.rel = Math.max(0, sup.rel - SCF_PARAMS.payTermLongRelCost);
      }
    });
    relNote = '各供应商关系都让了 ' + SCF_PARAMS.payTermLongRelCost +
      ' 分，往后供货排在现结与标准账期的客户后面，紧俏货先紧着人家。';
  } else if (tier === 'long') {
    relNote = '供应商名单眼下读不到，关系这笔没法当场记；供货排在现结客户后面这条照样算数。';
  }
  s.lastDay = Math.max(s.lastDay, day);
  var text = '日常货款账期定为' + _SCF_PAY_TIERS[tier].label + '：往后的新货款' +
    (tier === 'cash'
      ? '当天付清，享 2% 折扣（单笔封顶 ' +
        _scfMoney(SCF_PARAMS.payTermDiscountCapPerYuan) + '、近 30 天合计封顶 ' +
        _scfMoney(SCF_PARAMS.payTermDiscountCap30Yuan) + '）。'
      : tier === 'long'
        ? '60 天后才付，现金晚出一个月。' + relNote
        : '30 天后付清，不享折扣也不欠人情。') +
    '已经挂账的货款到期日子不变。';
  _scfLog(s, day, text, 0);
  _scfBump();
  if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
  return { ok: true, tier: tier, previousTier: current,
    cooldownUntilDay: day + SCF_PARAMS.payTermCooldownDays,
    supplyFactor: scfPayTermsSupplyFactor(), text: text };
}
/* 记一笔日常货款：按眼下这一档挂账（现结当天真扣付清）。
 * opts.ref 是这笔货款的单号——同一单号只记一笔；单号与
 * 已开的承兑票据、中央厨房已挂的应付撞上的一律拒绝，
 * 同一笔货款只进一本账。挂账后未付合计过大额聚合门。 */
function scfPayTermsRecord(supplierId, grossYuan, opts) {
  opts = opts || {};
  var suppliers = _scfSuppliers();
  if (!suppliers || !suppliers.length) {
    return { ok: false, reason: '供应商名单眼下读不到，这笔货款先不记。等供应链那边的名册摆出来再记。' };
  }
  var sup = null;
  for (var i = 0; i < suppliers.length; i++) {
    if (String(suppliers[i].id) === String(supplierId) ||
        suppliers[i].name === supplierId) { sup = suppliers[i]; break; }
  }
  if (!sup) return { ok: false, reason: '名册里没有这家供应商，这笔货款先不记。' };
  var quote = scfPayTermsQuote(grossYuan);
  if (!quote.ok) return quote;
  var ref = typeof opts.ref === 'string' ? opts.ref.slice(0, 64) : '';
  var pt = _scfPayTermsPeek();
  if (ref && pt && pt.entries.some(function (e) { return e.ref === ref || e.id === ref; })) {
    return { ok: false, reason: '这笔货款（单号 ' + ref + '）已经记在这本账上了，不重复记、也不重复付。' };
  }
  if (ref) {
    var peekS = _scfPeek();
    if (peekS && peekS.notes.some(function (n) { return n.id === ref; })) {
      return { ok: false, reason: '这笔货款已经开了承兑票据延期付，就不再记进日常货款账了，免得同一笔付两遍。' };
    }
    var st = _scfState();
    var supplyPayables = (st && st.supply && Array.isArray(st.supply.payables))
      ? st.supply.payables : null;
    if (supplyPayables && supplyPayables.some(function (p) {
      return p && p.id === ref;
    })) {
      return { ok: false, reason: '这笔货款已经在中央厨房挂了应付、走财务三单审核，就不再记进日常货款账了，免得同一笔付两遍。' };
    }
  }
  var day = _scfDay();
  var cash = _scfCash();
  if (cash == null) return { ok: false, reason: '账上现金读不到，这笔货款先不记。' };
  if (quote.tier === 'cash' && cash < quote.netYuan) {
    return { ok: false, reason: '现结要今天付清 ' + _scfMoney(quote.netYuan) +
      '，账上现金不够，这笔先不记、一分没动。现金宽裕了再现结，或先改到标准账期。' };
  }
  if (!_scfState()) {
    return { ok: false, reason: '眼下还记不了这笔货款。' };
  }
  var exposure = _scfPayTermsOutstanding(pt) +
    (quote.tier === 'cash' ? 0 : quote.netYuan);
  if (quote.tier === 'cash') {
    /* 现结大额真金白银当场出去，同样过大额聚合门，不绕门 */
    var _fgCash = _scfFounderGate('contingent', quote.netYuan, opts,
      '现结付清这笔日常货款');
    if (_fgCash) return _fgCash;
  } else if (exposure > 0) {
    var _fgRec = _scfFounderGate('contingent', exposure, opts,
      '把这笔日常货款挂账延期付');
    if (_fgRec) return _fgRec;
  }
  if (quote.tier === 'cash' &&
      !_scfSpend(quote.netYuan, '日常货款现结 · ' + sup.name)) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts);
    return { ok: false, reason: '现结的钱没付出去，这笔先不记。' };
  }
  var s = _scfEnsure();
  if (!s) {
    if (typeof governanceMajorGateRollback === 'function') governanceMajorGateRollback(opts);
    return { ok: false, reason: '眼下还记不了这笔货款。' };
  }
  if (!s.payTerms) s.payTerms = { tier: quote.tier, lastChangeDay: 0, entries: [] };
  s.seq += 1;
  var entry = { id: 'pay-' + s.seq, ref: ref,
    supId: sup.id != null ? String(sup.id) : String(sup.name),
    supName: String(sup.name), grossYuan: quote.grossYuan,
    discountYuan: quote.discountYuan, amount: quote.netYuan,
    tier: quote.tier, bookedDay: day, dueDay: quote.dueDay,
    status: quote.tier === 'cash' ? '已付' : '待付',
    penaltyOwed: 0, penaltyPaid: 0, penaltyThroughDay: quote.dueDay,
    paidDay: quote.tier === 'cash' ? day : null, relHit: false };
  s.payTerms.entries.push(entry);
  if (quote.discountYuan > 0) {
    if (!Array.isArray(s.payTerms.discountDays)) s.payTerms.discountDays = [];
    var _dd = null;
    s.payTerms.discountDays.forEach(function (d) { if (d.day === day) _dd = d; });
    if (_dd) _dd.amountYuan += quote.discountYuan;
    else s.payTerms.discountDays.push({ day: day, amountYuan: quote.discountYuan });
  }
  s.lastDay = Math.max(s.lastDay, day);
  var text = quote.tier === 'cash'
    ? sup.name + '这笔日常货款 ' + _scfMoney(quote.grossYuan) + ' 现结付清，折扣 ' +
      _scfMoney(quote.discountYuan) + '，实付 ' + _scfMoney(quote.netYuan) + '。'
    : sup.name + '这笔日常货款 ' + _scfMoney(quote.netYuan) + ' 挂账，' +
      _SCF_PAY_TIERS[quote.tier].label + '，' + _scfDateTxt(quote.dueDay) + '到期付清。';
  _scfLog(s, day, text, quote.tier === 'cash' ? -quote.netYuan : 0);
  _scfBump();
  if (typeof governanceMajorGateCommit === 'function') governanceMajorGateCommit(opts);
  return { ok: true, entry: entry, tier: quote.tier,
    grossYuan: quote.grossYuan, discountYuan: quote.discountYuan,
    netYuan: quote.netYuan, dueDay: quote.dueDay,
    paidNowYuan: quote.tier === 'cash' ? quote.netYuan : 0,
    outstandingYuan: _scfPayTermsOutstanding(s.payTerms), text: text };
}
/* 到期逐笔真扣（日界里逐日调）：够整笔连罚息了结；到期
 * 现金不够记逾期、关系受损明说，罚息按日计、够付罚息
 * 先付罚息。票据那本账在别处算，这里只管日常货款。 */
function _scfPayTermsDay(s, day) {
  var pt = s.payTerms;
  if (!pt || !pt.entries.length) return false;
  var changed = false;
  pt.entries.forEach(function (e) {
    if (e.status === '已付' || day < e.dueDay) return;
    if (day > e.dueDay) {
      /* 罚息按逾期天数计：跳过到期日快进过来也一分不少，
       * 逐日推进与跳天结果一致（penaltyThroughDay 防重复计）。 */
      var through = Math.max(e.dueDay, e.penaltyThroughDay || e.dueDay);
      if (day > through) {
        e.penaltyOwed += (day - through) * Math.max(1,
          Math.round(e.amount * SCF_PARAMS.overdueDailyRate));
        e.penaltyThroughDay = day;
      }
      if (e.status !== '逾期') e.status = '逾期';
      changed = true;
    }
    var total = e.amount + e.penaltyOwed;
    var cash = _scfCash();
    if (cash != null && cash >= total &&
        _scfSpend(total, '日常货款到期付清 · ' + e.supName)) {
      var wasOverdue = e.status === '逾期';
      var pen = e.penaltyOwed;
      e.status = '已付'; e.paidDay = day;
      e.penaltyPaid += pen; e.penaltyOwed = 0;
      _scfLog(s, day, e.supName + '的日常货款 ' + _scfMoney(e.amount) + ' 已付清' +
        (wasOverdue ? '（逾期了些日子，罚息 ' + _scfMoney(pen) + ' 一并付清）'
          : '，到期准时付清') + '。', -total);
      if (wasOverdue) _scfFeed('日常货款逾期已了结',
        e.supName + '的货款连罚息一共 ' + _scfMoney(total) + ' 已付清。');
      changed = true;
      return;
    }
    if (!e.relHit) {
      e.status = '逾期';
      {
        e.relHit = true;
        var suppliers = _scfSuppliers();
        if (suppliers) suppliers.forEach(function (sup) {
          if ((String(sup.id) === e.supId || sup.name === e.supName) &&
              _scfNum(sup.rel) != null) {
            sup.rel = Math.max(0, sup.rel - SCF_PARAMS.payTermOverdueRelCost);
          }
        });
      }
      _scfLog(s, day, e.supName + '的日常货款 ' + _scfMoney(e.amount) +
        ' 到期了，可账上现金不够整笔付清，先记逾期。罚息按欠款万分之五按日计，' +
        e.supName + '那边关系也受了损（-' + SCF_PARAMS.payTermOverdueRelCost +
        ' 分），往后供货更排在后面。现金宽裕了马上了结。', 0);
      _scfFeed('日常货款到期没付上', e.supName + '的 ' + _scfMoney(e.amount) +
        ' 货款到期，现金不够，已记逾期并按日计罚息，关系也受了损。');
      changed = true;
      return;
    }
    if (e.penaltyOwed > 0 && cash != null && cash >= e.penaltyOwed &&
        _scfSpend(e.penaltyOwed, '日常货款逾期罚息 · ' + e.supName)) {
      var paidPen = e.penaltyOwed;
      e.penaltyPaid += paidPen; e.penaltyOwed = 0;
      _scfLog(s, day, e.supName + '的逾期货款先把罚息 ' + _scfMoney(paidPen) +
        ' 付了，货款 ' + _scfMoney(e.amount) + ' 还欠着，等现金宽裕整笔了结。',
        -paidPen);
      changed = true;
    }
  });
  return changed;
}
/* 只读总览数据（不落键）：眼下哪一档、未付多少、未来
 * 14 天哪天要付多少。没定过档按标准档摆，账是空的。 */
function scfPayTermsInfo() {
  var pt = _scfPayTermsPeek();
  var tier = pt ? pt.tier : 'standard';
  var day = _scfDay();
  var entries = pt ? pt.entries : [];
  var next14 = [];
  for (var i = 0; i < 14; i++) {
    var d = day + i;
    var due = entries.filter(function (e) {
      return e.status !== '已付' && e.dueDay === d;
    });
    next14.push({ day: d, dateText: _scfDateTxt(d),
      amountYuan: due.reduce(function (sum, e) {
        return sum + e.amount + e.penaltyOwed;
      }, 0),
      count: due.length });
  }
  var overdue = entries.filter(function (e) { return e.status === '逾期'; });
  var cooldownUntil = pt && pt.lastChangeDay > 0
    ? pt.lastChangeDay + SCF_PARAMS.payTermCooldownDays : 0;
  return {
    tier: tier, tierLabel: _SCF_PAY_TIERS[tier].label,
    days: _SCF_PAY_TIERS[tier].days,
    started: !!pt,
    discountRate: SCF_PARAMS.payTermCashDiscountRate,
    foodCostFactor: scfPayTermsFoodCostFactor(),
    supplyFactor: scfPayTermsSupplyFactor(),
    outstandingYuan: _scfPayTermsOutstanding(pt),
    overdueYuan: overdue.reduce(function (sum, e) {
      return sum + e.amount + e.penaltyOwed;
    }, 0),
    overdueCount: overdue.length,
    discountUsed30Yuan: _scfPayTermsDiscountUsed30(pt, day),
    discountRoom30Yuan: Math.max(0,
      SCF_PARAMS.payTermDiscountCap30Yuan -
      _scfPayTermsDiscountUsed30(pt, day)),
    canChange: day >= cooldownUntil,
    cooldownUntilDay: cooldownUntil > day ? cooldownUntil : null,
    cooldownUntilText: cooldownUntil > day ? _scfDateTxt(cooldownUntil) : '',
    entries: entries.map(function (e) {
      return { id: e.id, ref: e.ref, supName: e.supName,
        grossYuan: e.grossYuan, discountYuan: e.discountYuan,
        amountYuan: e.amount, tier: e.tier, bookedDay: e.bookedDay,
        dueDay: e.dueDay, dueText: _scfDateTxt(e.dueDay),
        status: e.status, penaltyOwedYuan: e.penaltyOwed,
        penaltyPaidYuan: e.penaltyPaid, paidDay: e.paidDay };
    }),
    next14Days: next14
  };
}

/* ================= 日界推进（幂等） ================= */
function scfinanceV254Tick(day) {
  _scfSessionDraftRebind(); /* v2.79 身份记号不漂移，跟一次无害兼容 */
  var s = _scfPeek();
  if (!s) return { ok: true, changed: false }; /* 没动过就零变化 */
  _scfHeal(s);
  var target = _scfNum(day) != null ? Math.floor(day) : _scfDay();
  /* v3.41 B 组：补跑封顶（与 pace/overseas 同口径）——目标日
   * 不越存档上限 36500，补跑窗至多 370 天，毒档负天文基线
   * 不逐日磨到挂死。 */
  target = Math.min(36500, target);
  if (target - s.lastTickDay > 370) s.lastTickDay = target - 370;
  if (target <= s.lastTickDay) return { ok: true, changed: false };
  var changed = false;
  while (s.lastTickDay < target) {
    var d = s.lastTickDay + 1;
    s.notes.forEach(function (n) { if (_scfSettleNote(s, n, d)) changed = true; });
    if (_scfPayTermsDay(s, d)) changed = true; /* 日常货款到期逐笔付，与票据分开算 */
    s.guarantees.forEach(function (g) { if (_scfGuaranteeDay(s, g, d)) changed = true; });
    if (_scfTrustDay(s, d)) changed = true;
    s.lastTickDay = d;
  }
  s.lastDay = Math.max(s.lastDay, target);
  if (changed) _scfBump();
  return { ok: true, changed: changed };
}

/* ================= 只读总览（不落键） ================= */
function scfinanceOverview() {
  _scfSessionDraftRebind(); /* v2.79 身份记号不漂移，跟一次无害兼容（不动存档现金） */
  var s = _scfPeek();
  var suppliers = _scfSuppliers();
  var stores = _scfFranchiseStores();
  var eq = _scfEquityStruct();
  var divRecs = _scfDividendRecords();
  var cash = _scfCash();
  var ov = {
    started: !!s,
    cashYuan: cash,
    suppliers: suppliers ? suppliers.map(function (x) {
      return { id: x.id != null ? x.id : x.name, name: String(x.name), rel: _scfNum(x.rel) };
    }) : null,
    franchiseStores: stores ? stores.map(function (x) {
      return { id: x.id != null ? x.id : x.name, name: String(x.name),
        state: x.state || null, arrearsYuan: _scfNum(x.arrears) || 0 };
    }) : null,
    notes: [], notesOutstandingYuan: 0,
    guarantees: [], guaranteesActiveYuan: 0,
    guaranteeCapYuan: cash != null ? Math.floor(cash * SCF_PARAMS.guaranteeCapCashRatio) : null,
    /* v2.68 界面上正填的金额与预览（只读现算，不落键）；
     * v2.69 草稿跨页签保留，v2.70 勾了「记住我填的数」才
     * 随账保存、刷新读档恢复；v2.76 没勾也留进这一页，
     * 刷新还在、关掉再打开回预设数，读另一份档/新开局清 */
    noteAmountDraft: _scfUiDraft.noteAmount,
    guaranteeAmountDraft: _scfUiDraft.guaranteeAmount,
    amountDraftRemember: !!_scfUiDraftRemember,
    /* v2.76 没勾选时这一页留不留得住草稿（只读现算） */
    amountDraftSessionKept: !_scfUiDraftRemember &&
      _scfSessionAvailable(),
    /* v2.78 读的档不是填数时那一局、草稿没带过来（状态话明说） */
    amountDraftDropped: !!_scfDraftDropped && !_scfUiDraftRemember,
    /* v2.71 眼下记没记住的那句话（只读现算，不落键） */
    amountDraftStatusText: scfAmountDraftRememberStatusText(),
    noteAmountPreview: scfNoteAmountPreview(_scfUiDraft.noteAmount),
    guaranteeAmountPreview: scfGuaranteeAmountPreview(_scfUiDraft.guaranteeAmount),
    trust: null,
    /* 日常货款账期（只读现算，没定过档按标准档摆，不落键） */
    payTerms: scfPayTermsInfo(),
    dividendSourceReadable: !!eq,
    dividendRecordsReadable: !!divRecs,
    log: []
  };
  if (s) {
    ov.notes = s.notes.map(function (n) {
      return { id: n.id, supName: n.supName, amountYuan: n.amount, issueDay: n.issueDay,
        dueDay: n.dueDay, termDays: n.termDays, status: n.status,
        penaltyOwedYuan: n.penaltyOwed, penaltyPaidYuan: n.penaltyPaid,
        discountPreviewYuan: _scfDiscountPreview(n.amount, n.termDays) };
    });
    ov.notesOutstandingYuan = _scfNotesOutstanding(s);
    ov.guarantees = s.guarantees.map(function (g) {
      return { id: g.id, storeName: g.storeName, amountYuan: g.amount, startDay: g.startDay,
        endDay: g.endDay, status: g.status, feePaidYuan: g.feePaid, riskPct: g.riskPct,
        compensatedYuan: g.compensated, recoveredYuan: g.recovered, recoveryLeftYuan: g.recoveryLeft };
    });
    ov.guaranteesActiveYuan = _scfGuaranteesActive(s);
    if (s.trust) {
      var emp281 = _scfEmployees(); /* v2.81 在职名单只读一次 */
      ov.trust = { setupDay: s.trust.setupDay, monthlyYuan: s.trust.monthlyYuan,
        sharePct: s.trust.sharePct, poolYuan: s.trust.poolYuan,
        totalAccruedYuan: s.trust.totalAccrued, totalDividendInYuan: s.trust.totalDividendIn,
        totalPaidOutYuan: s.trust.totalPaidOut, memberCount: s.trust.members.length,
        members: s.trust.members.map(function (m) {
          return { name: m.name, units: m.units, paidTotalYuan: m.paidTotal,
            /* v2.81 只读现算、不落键：还在不在职（名单读不到为 null） */
            employed: emp281 ? emp281.indexOf(m.name) >= 0 : null };
        }),
        unallocatedUnits: s.trust.unallocatedUnits, leftCount: s.trust.leftCount,
        autoDividendNote: '公司一分红，信托按 ' + s.trust.sharePct +
          '% 份额自动领自己那份进池再分到员工手里：分红定下那回已经定过，' +
          '发放这一步不再另议，但每一笔的金额与去向都记在往来记录里',
        pendingDividendCount: null, pendingDividendTotalYuan: null };
      /* 还没自动发到信托的分红（只读现算，不落键）：分红账读不到
       * 或水位还没对齐时标暂无，不编数。 */
      if (divRecs && _scfNum(s.trust.lastDividendSeq) != null) {
        var pend = divRecs.filter(function (r) {
          return r.seq > s.trust.lastDividendSeq &&
            r.day <= Math.max(_scfDay(), s.lastTickDay || 0) &&
            (s.trust.divDoneSeqs || []).indexOf(r.seq) < 0;
        });
        ov.trust.pendingDividendCount = pend.length;
        ov.trust.pendingDividendTotalYuan = pend.reduce(function (sum, r) { return sum + r.totalYuan; }, 0);
      }
    }
    ov.log = s.log.slice();
  }
  return ov;
}

/* ================= 界面 ================= */
function scfinanceHTML() {
  var ov = scfinanceOverview();
  var h = '<div class="scfinance-card">';
  h += '<h3>票据、担保与员工持股信托</h3>';
  h += '<p>货款可以开票延期付，加盟店借钱可以替它担保收担保费，员工可以经信托持有公司份额。三件事都由你亲手开，不开就什么都不动。</p>';
  h += '<p><label><input id="scfRememberAmountDraft" type="checkbox"' +
    (ov.amountDraftRemember ? ' checked' : '') +
    ' onchange="scfSetAmountDraftRememberUI(this.checked)">记住我填的数</label> ' +
    '<span id="scfRememberAmountDraftStatus">' +
    _scfEsc(ov.amountDraftStatusText) + '</span></p>';

  /* 日常货款账期卡：分段定档 + 未来 14 天到期日子摆成一条，
   * 哪天要出多少钱一眼看清，免得货款到期和别的支出撞在一起。 */
  var pt = ov.payTerms;
  h += '<h4>日常货款账期</h4>';
  h += '<p>门店日常进货的货款按你定的这一档付：现结当天付清、享 2% 折扣（单笔封顶 ' +
    _scfMoney(SCF_PARAMS.payTermDiscountCapPerYuan) + '、近 30 天合计封顶 ' +
    _scfMoney(SCF_PARAMS.payTermDiscountCap30Yuan) + '）；30 天标准是开局默认，不享折扣也不欠人情；' +
    '60 天长账期现金晚出一个月，但各供应商关系要让 ' + SCF_PARAMS.payTermLongRelCost +
    ' 分，供货排在现结客户后面，紧俏货先紧着人家。改档后 ' + SCF_PARAMS.payTermCooldownDays +
    ' 天内不能再改，已挂账的到期日子不变。日常货款与下面的承兑票据是两本账：' +
    '票据是整笔大额延期，日常货款逐笔到期逐笔付，同一笔货款只进一本账。</p>';
  h += '<div role="group" aria-label="日常货款账期" style="display:flex;gap:6px;flex-wrap:wrap">';
  [['cash', '现结 · 当天付清享折扣'], ['standard', '30 天标准'],
   ['long', '60 天长账期']].forEach(function (pair) {
    var on = pt.tier === pair[0];
    h += '<button aria-pressed="' + (on ? 'true' : 'false') + '"' +
      (on ? ' style="font-weight:800"' : '') +
      ' onclick="' + _scfGateOnclick(
        "GAME.mut.scfinance.setPayTermsTier('" + pair[0] + "'",
        '把日常货款改到这一档', null) + '">' + pair[1] +
      (on ? '（眼下这一档）' : '') + '</button>';
  });
  h += '</div>';
  if (!pt.canChange) {
    h += '<p>账期刚改过，' + _scfEsc(pt.cooldownUntilText) + '以后才能再改。</p>';
  }
  h += '<p>还没付的日常货款共 ' + _scfMoney(pt.outstandingYuan) +
    (pt.overdueCount
      ? '，其中逾期 ' + pt.overdueCount + ' 笔共 ' + _scfMoney(pt.overdueYuan) +
        '，罚息按欠款万分之五按日计，供应商关系已经受了损'
      : '') +
    (pt.tier === 'cash'
      ? '；近 30 天现结折扣已享 ' + _scfMoney(pt.discountUsed30Yuan) +
        '，还剩 ' + _scfMoney(pt.discountRoom30Yuan) + ' 的折扣额度'
      : '') + '。</p>';
  h += '<div aria-label="未来十四天日常货款到期" style="display:flex;gap:4px;flex-wrap:wrap">';
  pt.next14Days.forEach(function (d) {
    h += '<div style="border:1px solid var(--line,#ccc);border-radius:6px;padding:4px 6px;min-width:64px;text-align:center">' +
      '<div style="font-size:11px">' +
      _scfEsc(d.dateText.replace(/^\d+年/, '')) + '</div>' +
      '<div style="font-size:12px;font-weight:800">' +
      (d.amountYuan > 0 ? _scfMoney(d.amountYuan) : '—') + '</div>' +
      (d.count ? '<div style="font-size:11px">' + d.count + ' 笔到期</div>' : '') +
      '</div>';
  });
  h += '</div>';
  if (!ov.suppliers || !ov.suppliers.length) {
    h += '<p>供应商名单眼下暂无，日常货款先记不了。</p>';
  } else {
    h += '<p><label>这笔日常货款（元）<input id="scfPayTermsAmount" type="number" min="' +
      SCF_PARAMS.payTermMinYuan + '" max="' + SCF_PARAMS.payTermMaxYuan +
      '" step="1000" value="50000"></label></p>';
    ov.suppliers.slice(0, 6).forEach(function (sup) {
      h += '<div>' + _scfEsc(sup.name) + ' ' +
        '<button onclick="' + _scfGateOnclick(
          "GAME.mut.scfinance.recordDailyPayable('" + _scfJsStr(sup.id) +
          "',document.getElementById('scfPayTermsAmount').value",
          '把这笔日常货款挂账延期付', null) + '">记一笔日常货款</button></div>';
    });
    h += '<p>已经开过承兑票据的、已经在中央厨房挂账走三单审核的货款，不要再记到这里，免得同一笔付两遍。</p>';
  }
  var ptOpen = pt.entries.filter(function (e) { return e.status !== '已付'; });
  if (ptOpen.length) {
    h += '<ul>';
    ptOpen.slice(0, 8).forEach(function (e) {
      h += '<li>' + _scfEsc(e.supName) + ' ' + _scfMoney(e.amountYuan) + '，' +
        _scfEsc(e.dueText) + '到期，' + _scfEsc(e.status) +
        (e.status === '逾期' ? '，未付罚息 ' + _scfMoney(e.penaltyOwedYuan) : '') +
        '</li>';
    });
    h += '</ul>';
  } else {
    h += '<p>眼下没有还没付的日常货款。</p>';
  }

  h += '<h4>供应商票据</h4>';
  h += '<p>向供应商开承兑票据，这笔货款就延期到票面日子再付（90 天或 180 天），到期整笔从账上兑付。开票后供应商那边关系热络些，采购价照旧。供应商等不及可以自己拿票去贴现提前拿钱，那是它和银行的事，不动公司的钱。到期现金不够，票据记逾期，罚息按票面万分之五按日计。</p>';
  if (!ov.suppliers || !ov.suppliers.length) {
    h += '<p>供应商名单眼下暂无，票先开不了。</p>';
  } else {
    h += '<p><label>票面金额（元）<input id="scfNoteAmount" type="number" min="' +
      SCF_PARAMS.noteMinYuan + '" max="' + SCF_PARAMS.noteMaxYuan + '" step="10000" value="' +
      _scfEsc(_scfUiDraft.noteAmount) + '" oninput="scfNoteAmountUI(this.value)" onchange="scfNoteAmountUI(this.value)"></label> ' +
      SCF_PARAMS.noteAmountTiers.map(function (tier) {
        return '<button onclick="scfSetNoteAmountUI(' + tier + ')">' + _scfMoney(tier) + '</button>';
      }).join(' ') + '</p>';
    h += '<p id="scfNotePreview">' + _scfEsc(ov.noteAmountPreview.text) + '</p>';
    ov.suppliers.slice(0, 6).forEach(function (sup) {
      h += '<div>' + _scfEsc(sup.name) + ' ' +
        '<button onclick="' + _scfGateOnclick("GAME.mut.scfinance.issueNote('" + _scfJsStr(sup.id) +
          "',document.getElementById('scfNoteAmount').value,90", '开这张承兑票据', 'scfSyncNoteAmountDraftUI') + '">按填的金额开票 · 90 天</button> ' +
        '<button onclick="' + _scfGateOnclick("GAME.mut.scfinance.issueNote('" + _scfJsStr(sup.id) +
          "',document.getElementById('scfNoteAmount').value,180", '开这张承兑票据', 'scfSyncNoteAmountDraftUI') + '">按填的金额开票 · 180 天</button></div>';
    });
  }
  if (ov.notes.length) {
    h += '<ul>';
    ov.notes.slice(-8).reverse().forEach(function (n) {
      h += '<li>' + _scfEsc(n.supName) + ' ' + _scfMoney(n.amountYuan) + '，' + _scfDateTxt(n.dueDay) + '到期，' +
        _scfEsc(n.status) +
        (n.status === '逾期' ? '，未付罚息 ' + _scfMoney(n.penaltyOwedYuan) : '') +
        (n.status !== '已兑付' ? '；供应商若拿去贴现，大约到手 ' + _scfMoney(n.discountPreviewYuan) : '') + '</li>';
    });
    h += '</ul>';
  } else {
    h += '<p>还没有开过票。</p>';
  }

  h += '<h4>加盟商贷款担保</h4>';
  h += '<p>替加盟店担保贷款，担保费年化 1.5%，每季进账；它要是还不上，公司整笔代偿，再分期向它追偿。在保担保合计不超过眼下现金的一半，家底得兜得住。</p>';
  if (!ov.franchiseStores) {
    h += '<p>加盟店名单眼下暂无，担保先签不了。</p>';
  } else if (!ov.franchiseStores.length) {
    h += '<p>眼下还没有加盟店，没有可担保的对象。</p>';
  } else {
    h += '<p><label>担保金额（元）<input id="scfGuaranteeAmount" type="number" min="' +
      SCF_PARAMS.guaranteeMinYuan + '" max="' + SCF_PARAMS.guaranteeMaxYuan + '" step="10000" value="' +
      _scfEsc(_scfUiDraft.guaranteeAmount) + '" oninput="scfGuaranteeAmountUI(this.value)" onchange="scfGuaranteeAmountUI(this.value)"></label> ' +
      SCF_PARAMS.guaranteeAmountTiers.map(function (tier) {
        return '<button onclick="scfSetGuaranteeAmountUI(' + tier + ')">' + _scfMoney(tier) + '</button>';
      }).join(' ') + '</p>';
    h += '<p id="scfGuaranteePreview">' + _scfEsc(ov.guaranteeAmountPreview.text) + '</p>';
    ov.franchiseStores.slice(0, 6).forEach(function (st) {
      h += '<div>' + _scfEsc(st.name) + (st.arrearsYuan > 0 ? '（还欠 ' + _scfMoney(st.arrearsYuan) + '）' : '') + ' ' +
        '<button onclick="' + _scfGateOnclick("GAME.mut.scfinance.signGuarantee('" + _scfJsStr(st.id) +
          "',document.getElementById('scfGuaranteeAmount').value", '替这家加盟店担保这笔贷款', 'scfSyncGuaranteeAmountDraftUI') + '">按填的金额担保</button></div>';
    });
  }
  if (ov.guarantees.length) {
    h += '<ul>';
    ov.guarantees.slice(-8).reverse().forEach(function (g) {
      h += '<li>' + _scfEsc(g.storeName) + ' 担保 ' + _scfMoney(g.amountYuan) + '，到' + _scfDateTxt(g.endDay) + '，' +
        _scfEsc(g.status) + '，已收担保费 ' + _scfMoney(g.feePaidYuan) +
        (g.recoveryLeftYuan > 0 ? '，追偿还剩 ' + _scfMoney(g.recoveryLeftYuan) : '') + '</li>';
    });
    h += '</ul>';
  }

  h += '<h4>员工持股信托</h4>';
  if (!ov.trust) {
    h += '<p>设立费 ' + _scfMoney(SCF_PARAMS.trustSetupFeeYuan) + '。设立后每名员工记 ' + SCF_PARAMS.trustUnitsEach +
      ' 份，每月从账上计提一笔进信托池，信托持有公司 2% 份额。往后公司一分红，信托那份自动按这份比例进池再分到员工手里，不用再填数。池里的钱与公司现金分开记，员工离职份额回池。</p>';
    h += '<p><button onclick="GAME.mut.scfinance.setupTrust({monthlyYuan:30000,sharePct:2})">设立员工持股信托</button></p>';
  } else {
    var t = ov.trust;
    h += '<p>信托持有公司 ' + t.sharePct + '% 份额，每月计提 ' + _scfMoney(t.monthlyYuan) + ' 进池。池里眼下 ' +
      _scfMoney(t.poolYuan) + '（与公司现金分开记），' + t.memberCount + ' 名员工持有份额' +
      (t.unallocatedUnits > 0 ? '，池内未分配份额 ' + t.unallocatedUnits + ' 份' : '') +
      '，已分到员工手里共 ' + _scfMoney(t.totalPaidOutYuan) + '。' +
      _scfEsc(t.autoDividendNote || '公司一分红，信托那份自动进池分配，不用再填数') +
      (t.pendingDividendCount > 0
        ? '；眼下还有 ' + t.pendingDividendCount + ' 笔分红（共 ' + _scfMoney(t.pendingDividendTotalYuan) +
          '）信托那份还没发到，现金宽裕了自动补发'
        : '') + '。</p>';
    /* v2.81 信托成员名单摆上卡：姓名/份额/已分到手。在职的只显示；
     * 已经离职、份额还没回池的才有补办钮——这不是踢人钮。份额回池
     * 后记为未分配，往后分红只分给还在职的人，每人那份随之变厚，
     * 未分配的那截留池里不发。 */
    if (t.members && t.members.length) {
      /* 待补办的排前面摆；名单封顶 12 行，免得整卡被名单占满 */
      var shownTrust = t.members.filter(function (m) { return m.employed === false; })
        .concat(t.members.filter(function (m) { return m.employed !== false; }))
        .slice(0, 12);
      h += '<ul>';
      shownTrust.forEach(function (m) {
        h += '<li>' + _scfEsc(m.name) + ' 持有 ' + m.units + ' 份，已分到手 ' +
          _scfMoney(m.paidTotalYuan);
        if (m.employed === false) {
          h += '。已离职，份额待回池：每天自动办，也可以现在补办；' +
            '回池后往后分红只分给还在职的人。 ' +
            '<button onclick="scfTrustMemberLeaveUI(\'' + _scfJsStr(m.name) +
            '\')">办理离职回池</button>';
        } else if (m.employed === null) {
          h += '。在职名单眼下对不上，先不办离职回池。';
        } else {
          h += '，在职持有。';
        }
        h += '</li>';
      });
      h += '</ul>';
      if (t.members.length > shownTrust.length) {
        h += '<p>名单里还有 ' + (t.members.length - shownTrust.length) +
          ' 人没摆出来，要办离职回池的都排在前面了。</p>';
      }
    }
    if (ov.dividendSourceReadable) {
      h += '<p><button onclick="scfTrustDividendUI(1000000)">补记一笔公司分红 ¥1,000,000，信托那份进池分配</button></p>';
    } else if (ov.dividendRecordsReadable) {
      h += '<p>公司分红信托那份照常自动进池；手填补记眼下暂无，先不用填。</p>';
    } else {
      h += '<p>公司持股与分红的账眼下暂无，这回分红先不发，池内余额先原样留着。</p>';
    }
  }

  h += '<h4>往来记录</h4>';
  if (!ov.log.length) {
    h += '<p>还没有记录。开票、担保、信托的每一笔进出都会记在这里。</p>';
  } else {
    h += '<ul>';
    ov.log.slice(-10).reverse().forEach(function (e) {
      h += '<li>' + _scfDateTxt(e.day) + '：' + _scfEsc(e.text) + '</li>';
    });
    h += '</ul>';
  }
  h += '</div>';
  return h;
}

/* v2.81 信托离职回池补办钮的回话：先确认、办完把结果说给老板听，
 * 办不成也明说原因（在职拒绝、名单对不上都在这里露面，不静默）。 */
function scfTrustMemberLeaveUI(name) {
  try {
    if (typeof confirm === 'function' &&
        !confirm('办理' + name + '的离职回池吗？他在信托里的份额回到池里，往后分红不再算他那份。')) {
      return { ok: false, reason: '先不办。' };
    }
  } catch (e) {}
  var r = null;
  try { r = GAME.mut.scfinance.trustMemberLeave(name); } catch (e) { r = null; }
  if (!r) r = { ok: false, reason: '这笔回池眼下办不了，回头再试。' };
  try {
    if (typeof toastMsg === 'function') toastMsg(r.ok ? r.text : r.reason);
  } catch (e) {}
  return r;
}

/* ---------------- sel / mut 薄注册 ---------------- */
try {
  if (typeof GAME !== 'undefined' && GAME) {
    if (GAME.sel && !GAME.sel.scfinanceOverview) GAME.sel.scfinanceOverview = scfinanceOverview;
    if (GAME.sel && !GAME.sel.scfinanceAmountPreview) GAME.sel.scfinanceAmountPreview = scfAmountPreview;
    if (GAME.sel && !GAME.sel.scfinanceAmountDraft) GAME.sel.scfinanceAmountDraft = scfAmountDraftUI;
    if (GAME.sel && !GAME.sel.scfinanceAmountDraftRemember) GAME.sel.scfinanceAmountDraftRemember = scfAmountDraftRememberUI;
    if (GAME.sel && !GAME.sel.scfinancePayTermsInfo) GAME.sel.scfinancePayTermsInfo = scfPayTermsInfo;
    if (GAME.sel && !GAME.sel.scfinancePayTermsQuote) GAME.sel.scfinancePayTermsQuote = scfPayTermsQuote;
    if (GAME.mut && !GAME.mut.scfinance) {
      GAME.mut.scfinance = { issueNote: scfIssueNote, signGuarantee: scfSignGuarantee,
        setupTrust: scfSetupTrust, trustDividend: scfTrustDividend,
        trustMemberLeave: scfTrustMemberLeave, tick: scfinanceV254Tick,
        setPayTermsTier: scfPayTermsSetTier,
        recordDailyPayable: scfPayTermsRecord,
        amountPreview: scfAmountPreview, noteAmountPreview: scfNoteAmountPreview,
        guaranteeAmountPreview: scfGuaranteeAmountPreview,
        setAmountDraftRemember: scfSetAmountDraftRememberUI,
        resetAmountDraft: scfResetAmountDraftUI };
    }
  }
} catch (e) {}

/* 接线说明（集成组）：
 * 1) build-twin.mjs 加区块 sandbox/scfinance.js，store.js 之后即可（全守卫）。
 *    全局名：SCF_PARAMS / scf* 函数（含金额预览 scfAmountPreview、
 *    界面联动 scfNoteAmountUI / scfGuaranteeAmountUI、草稿
 *    scfAmountDraftUI / scfResetAmountDraftUI、记住草稿
 *    scfAmountDraftRememberUI / scfSetAmountDraftRememberUI /
 *    状态话 scfAmountDraftRememberStatusText 等）/
 *    scfinanceV254Tick / scfinanceRestore / scfinanceHTML /
 *    scfinanceOverview。
 * 2) 日界 tick：在日界推进处调 scfinanceV254Tick(day)（幂等；玩家
 *    没动过时零变化）。票据到期兑付与逾期罚息、担保费与违约代偿
 *    追偿、信托每月计提与离职回池都在里面。
 * 3) save.js 恢复段加一行（format 仍为 1）：
 *      if (g && g.scfinance) { try { GAME.state.scfinance = _saveClone(g.scfinance);
 *        if (typeof scfinanceRestore === 'function') scfinanceRestore(); } catch (e) {} }
 *    需持久化的状态键只有 GAME.state.scfinance 一个，save.js
 *    无需改（整状态克隆、无白名单，amountDraft 随 scfinance
 *    一起存）。v2.70 起玩家勾了「记住我填的数」草稿才进
 *    scfinance.amountDraft，scfinanceRestore 恢复勾选与两个
 *    数，口径不变。v2.76 起没勾的草稿留进这一页
 *    （sessionStorage，不进存档）：刷新后第一声读档/重置
 *    把它接回来（存档里没有 scfinance 键时 save.js 调的
 *    scfResetAmountDraftUI() 也走这一套，刷新不丢数）；同
 *    一页里再读另一份档或新开局则清掉回预设数，不串档。
 *    v2.78 起草稿带填数时那局的记号：刷新后第一声先对
 *    记号，对得上才接回，对不上回预设数并明说没带过
 *    来。v2.79 起记号认 save.js 的存档身份只读口
 *    twinSaveIdentity()（每局稳定身份随档走，旧档退化
 *    为保存时刻+槽位），不再认天数/现金/欠款/门店数四
 *    数；存档格式仍为 1，save.js 恢复段无需为此再改。
 *    集成组请把新开局那声改传 scfResetAmountDraftUI(
 *    { newGame: true }) 明说清掉（删档后刷新开新局时才不
 *    会把上一局没勾选的草稿接进新局）；不传时同页新开局
 *    照样清，只有删档刷新那一种分不清。overview 另带
 *    amountDraftSessionKept 明示没勾选时这一页留不留得住。
 * 4) 界面挂载：财务或总览拼 scfinanceHTML()；按钮 onclick 直调
 *    GAME.mut.scfinance.*（issueNote / signGuarantee / setupTrust /
 *    trustDividend / trustMemberLeave），宿主在调用后重渲染本卡片，
 *    失败时把返回的 reason 显示给老板。v2.68 起票面 / 担保金额
 *    由界面输入框自选（另有快捷档位，填时预览这笔将来要出的
 *    钱、到没到大事线、到期日子 / 每季担保费），没填过仍是
 *    ¥100,000 票 / ¥200,000 担保；填错当场明说拒绝、零副作用，
 *    满大事线走确认重试、办成后确认留档。v2.69 起填的金额草稿
 *    在同一次游玩里跨页签保留（内存里，票据 / 担保各记各的，
 *    填错原样留着并明说问题），读档 / 新开局回预设数。v2.70
 *    起卡上多「记住我填的数」勾选（默认不勾、零变化；勾上
 *    草稿随账保存、改数同步、刷新读档恢复，取消勾选清掉已
 *    存草稿），overview 带 amountDraftRemember，mut 带
 *    setAmountDraftRemember。v2.71 起勾选框旁 span
 *    #scfRememberAmountDraftStatus 明示眼下已记住/未记住
 *    及刷新读档后这两个数的去向，勾选切换、读档、新开局
 *    时由 _scfUiApplyDraft 当场换话，不靠宿主重摆整卡；
 *    overview 另带 amountDraftStatusText 同一句话。满大事
 *    线退居二线被拦下时，确认文案带面额 / 担保额、敞口、到期
 *    日子 / 每季担保费与「或有承诺将来可能真出钱」。v2.76 起
 *    没勾选的草稿刷新后还是填的数（状态话明说关掉这一页再
 *    打开、读另一份档或新开局回预设数），勾选口径不变。
 *    信托每月 ¥30,000 持 2%、补记分红 ¥1,000,000 仍是按钮上
 *    的预设数。
 * 5) 守卫读取（只读，不改对方的账，唯开票后供应商 rel +2 是本
 *    文件写明的口径）：供应商名单 GAME.state.kitchen.suppliers
 *    （没有时请 kitchenState() 摆名册）、加盟店
 *    GAME.state.franchise.stores、在职员工
 *    GAME.state.employees.list、分红来源
 *    GAME.state.capital.equityStruct（手填守卫）与
 *    GAME.state.capital.ledger 公司一侧分红总额记录（自动跟随，
 *    水位存在 trust.lastDividendSeq，随 scfinance 一起存档）。
 *    读不到分别拒绝/标暂无、不误发。
 *    与保理的应收是两笔账：票据是公司欠供应商的钱延期付，保理是
 *    公司把别人欠的钱卖给银行，互不占用、互不重复。
 * 6) 日常货款账期（scfPayTerms*，状态在 scfinance.payTerms，
 *    随 scfinance 一起存、存档格式仍为 1、旧档没这项按
 *    30 天标准档读）：日结不用另接——到期逐笔真扣、逾期
 *    罚息与关系受损都在 scfinanceV254Tick(day) 里（票据
 *    之后、担保之前），集成组日界照旧调这一个函数即可。
 *    日常进货挂账处调 GAME.mut.scfinance.recordDailyPayable(
 *    supplierId, grossYuan, { ref: 货款单号 })：现结当天真
 *    扣净额，标准/长账期挂账到期真扣；同一单号、已开票
 *    据的单号、中央厨房 supply.payables 里已有的单号都会
 *    被拒绝——同一笔货款只进一本账，已走三单审核的不要
 *    再记到这里。现结折扣只经 scfPayTermsQuote（别名
 *    scfPayTermsFoodCostQuote，同一函数）一处算，食材成
 *    本认它的 discountYuan/netYuan，不要再乘
 *    scfPayTermsFoodCostFactor。长账期供货优先取
 *    scfPayTermsSupplyFactor()（长账期 0.97、其余 1）接
 *    到货满足那边；没接之前关系 -2 的代价照样生效。老板
 *    定档走 GAME.mut.scfinance.setPayTermsTier('cash'|
 *    'standard'|'long')，卡已拼在 scfinanceHTML() 里。 */
