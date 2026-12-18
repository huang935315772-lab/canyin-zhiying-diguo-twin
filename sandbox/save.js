/* ================= twin 独立存档系统 · 本地存档 v1.0 =================
 * 目标：给独立桌面游戏 twin（一份 localStorage 存档，离线可用）做完整
 * 的本地存档：启动自动读档、每天自动保存、页面隐藏/关闭前保存、手动保存。
 * 与手机游戏完全分开：存档键 twin_save_v1、存档格式版本 1、游戏版本以 TWIN_GAME_VERSION 常量为准；
 * 绝不复用手机游戏的 SAVE_SCHEMA_VERSION=3，也绝不读写 G / G.twin。
 *
 * ---------- 方案（新建 save.js，twinsave.js 的快照函数为其服务） ----------
 * 不直接改 twinsave.js：它是 V24 时代 G.twin 的契约文件，现有测试
 * （twinsave.test.js）与迁移笔记都依赖它；改它有回退 V24 验收的风险。
 * save.js 复用它三处已经过验证的逻辑，不复制第二份：
 *   ① twinSaveSync(shim)：保存前确保种子跑过（seedCross/seedTalent/
 *      enrichEMP/seedAppr/seedProj 全部幂等），并产出企业 7 域快照；
 *   ② twinSaveRestore(G)：恢复企业 7 域（部门增量合并、PLANS 原地替换、
 *      自增序号接续），含 dyn 函数挂回（_twRestorePlanDyn）；
 *   ③ twinSaveCompact(G, aggressive)：配额不足时的裁剪规则（只裁可再生字段）。
 *
 * ---------- 存档格式 ----------
 *   localStorage['twin_save_v1'] = JSON.stringify({
 *     format: 1,                 // TWIN_SAVE_FORMAT：twin 存档格式版本
 *     gameVersion: TWIN_GAME_VERSION,      // TWIN_GAME_VERSION：桌面独立游戏版本
 *     saveId: <字符串>,           // v2.79 这一局的稳定身份：新开局生成、随档
 *                                //   走，同一局后续保存沿用（savedAt 变了
 *                                //   身份不变），新开局换新；旧档没有此字段
 *                                //   照常读，身份退化为 savedAt+槽位拼串，
 *                                //   首次保存把退化身份写回此字段后稳定；
 *                                //   连 savedAt 都没有则身份为空。只读口
 *                                //   twinSaveIdentity() 给 {saveId, savedAt,
 *                                //   slot}，金额草稿记号认它分辨是不是同一局。
 *     savedAt: <ISO 时间>,        // 真实保存时间（new Date().toISOString()）
 *     savedDay: <number>,        // 保存时的游戏天数
 *     game: <GAME.state 全量克隆>,// 11 个域整体序列化，不做白名单：
 *                                //   time / money / stores / employees / depts /
 *                                //   inventory / approvals / projects / cross / eco / plans。
 *                                //   以后新增字段（例如另一条工作流正在 GAME.state.money
 *                                //   里加的 loans 数组）自动进存档，不用改本文件。
 *                                //   JSON 会丢弃函数：PLANS 阶段的 dyn、DEPTS 的
 *                                //   静态配置不在克隆里求全，恢复时另有处理（见下）。
 *     twin: <twinSaveSync 快照>, // 企业 7 域的权威恢复源（见「恢复优先级」）
 *       twin.loans: <经营贷 op385 台账> // 显式附在 twin 快照上（放 tw.plans
 *         附近的概念位置）：GAME.state.money.loans 的逐笔克隆，元素
 *         {id, kind:'op385', principal, balance, rate, takenDay,
 *         lastInterestDay}。twinSaveSync 本身不存资金字段（V24 时现金/
 *         贷款总额以游戏 G 为准），只靠 game 克隆的话，用 twin 快照做
 *         唯一恢复源的读者会丢台账，读档后台账为空 → 利息停计、还款
 *         不再优先抵台账、余额显示 0；故两处都存，恢复时
 *         game.money.loans 优先，缺失时用 twin.loans 补；旧档两者都
 *         没有时台账为空，符合预期。
 *     sim: {                     // SIM 状态（可序列化部分）
 *       day, min, speed, seq, today, lastSettle, logArr, flags, settled,
 *       queue: [ { id, day, min, kind, label, at, payload } ] // 待执行事件
 *     }
 *   })
 *   不进存档的 SIM 运行时派生量（恢复后重建，不丢业务状态）：
 *     flows（各门店实时客流在制品，SIM.bind() 重建）、_rng / _weatherCache /
 *     _dayFactorCache（确定性缓存，下次计算重建）、_custPool / _logPool
 *     （对象池）、_curveNorm 等常量。另：运行时注册的自定义事件处理函数
 *     （SIM.handlers 上后加的 kind）不进存档，恢复后这类事件按 SIM.dispatch
 *     的既有行为记一条「未知事件类型」日志后跳过。
 *
 * ---------- 恢复优先级（读档时） ----------
 *   ① 先把时钟拨到存档天数，再跑一次 twinSaveSync 种子基线：存档里缺失
 *      的域一律用种子值补齐，不崩溃、不丢其他已恢复的域。
 *   ② time / money / stores / inventory：直接用 game 克隆整体覆盖
 *      （含 money.loans 等未来字段，逐键复制）；v2.81 起核心域缺失/
 *      整域损坏回种子值不串上一局，核心标量逐项校验封顶（天数/
 *      分钟/现金/贷款/门店数），各域整域损坏只认普通对象、按无键
 *      懒种子重建，超长数组（SIM 队列/日志、evlog、门店表、总账）
 *      按正常上限截断，清洗动过标 partial + partialReasons 明说。
 *   ③ 企业 7 域（employees / approvals / projects / cross / eco / plans /
 *      depts）：优先用 payload.twin 走 twinSaveRestore（部门增量合并、
 *      PLANS 原地替换 + dyn 挂回、序号接续）；twin 缺失或损坏时，从
 *      game 克隆现场拼一份 twin 形对象再走同一恢复函数；两者都没有
 *      时保留第 ① 步的种子值。
 *   ③b 经营贷台账：game.money.loans 已在第 ② 步整体覆盖；若旧档
 *      game.money 里没有 loans 数组，则用 twin 快照显式带的 tw.loans
 *      补；两者都没有（旧档）时台账为空，符合预期，不凭空造贷款。
 *   ④ game 克隆里企业域的「新键」兜底：恢复后把 game 各企业域里 live
 *      state 没有的顶层键（如以后新增的子对象）补写回去，twin 快照
 *      不知道的新字段也不丢。depts / plans 是 getter 代理的数组，
 *      不走这条（见 twinSaveRestore 的合并逻辑）。
 *   ⑤ SIM：reset 后按快照重建（队列逐条经 _heapPush 重建堆序），再
 *      SIM.bind() 重建 flows 与旗舰店；无 SIM 快照时 reset + bind。
 *   ⑥ 版本号：format 缺失视为旧档，按同样流程尽力恢复并标 partial；
 *      format 大于 1（未来版本）同样尽力恢复已知域并标 partial，不拒绝
 *      整个存档；gameVersion 只是展示用，不参与恢复判定。
 *
 * ---------- 保存时机 ----------
 *   · 启动：twinSaveBoot()——有档恢复，无档/档损坏种子开新局并立即存一份。
 *   · 自动：twinSaveInstallAuto()——订阅 GAME 'time' 事件，天数变化时存
 *     一次（分钟变化不存）；再挂 document 的 pagehide 与 visibilitychange
 *     （切到隐藏时存），不只靠 beforeunload。
 *   · 手动：twinSaveManual()——保存 + toast 提示（toastMsg 不存在时静默）。
 *   · 配额：setItem 报 QuotaExceeded 时先轻压（twinSaveCompactPayload，
 *     false）重试一次，再重压（true）重试一次，仍失败返回 { ok:false,
 *     quota:true }，不抛错、不丢内存里的活状态。
 *
 * ---------- 约束 ----------
 * 纯 var / function，不用 window.* 全局、不用 import；localStorage 经
 * twinSaveStorage() 解析（不存在时返回 null，由调用方传 storage 注入，
 * 测试用内存 storage）；本文件不碰 DOM（除 toastMsg / document 事件
 * 的存在性守卫）；不改 twinsave.js、twin.html、游戏仓库。
 */
var TWIN_SAVE_FORMAT = 1;
var TWIN_GAME_VERSION = 'v4.52';
var TWIN_SAVE_KEY = 'twin_save_v1';
/* 阶段 5 整切备份键：v2.1 首次启动检测到待迁移旧档（无 cutover 标记）时，先把
 * 该档 payload 原文抄进本键，再写 cutover 标记与后续保存；回退后保留，不许删。
 * 不进云同步（与 Tier B sidecar 同款：只同步主档）。 */
var TWIN_SAVE_BAK_KEY = 'twin_save_v1_bak';
var TWIN_SLOT_KEYS = ['twin_slot_1_v1', 'twin_slot_2_v1', 'twin_slot_3_v1'];

var _saveLast = null;      // 最近一次成功保存 / 恢复读到的存档信息
var _saveAutoDay = null;   // 自动保存上次存过的游戏天数
var _saveAutoInstalled = false;
/* v2.79 这一局的稳定身份：{ saveId, savedAt, slot }。saveId 是分辨
 * 「是不是同一局」的记号本身——新开局生成、读档随档走、同一局后续
 * 自动/手动/槽位保存沿用（savedAt 变了身份不变）；旧档无 saveId 时
 * 退化为 'legacy:'+savedAt+'|'+槽位 拼串并冻结（后续保存 savedAt
 * 变了拼串不变，首次保存写回 payload.saveId）；连 savedAt 都没有
 * 时 saveId 为空串，认身份分辨的草稿不接回。slot 能确定才给
 * （主槽 'main'、手动槽 1/2/3），确定不了给空串。 */
var _saveIdentity = null;
var _saveIdSeq = 0;
function _saveMintId() {
  _saveIdSeq += 1;
  return 'g' + Date.now().toString(36) + '-' +
    Math.floor(Math.random() * 1e12).toString(36) + '-' +
    _saveIdSeq.toString(36);
}
function _saveValidId(v) {
  return (typeof v === 'string' && v && v.length <= 128) ? v : '';
}
function _saveValidSavedAt(v) {
  return (typeof v === 'string' && v && v.length <= 64) ? v : '';
}
function _saveNormSlot(slot) {
  if (slot === 'main') return 'main';
  if (slot === 1 || slot === 2 || slot === 3) return slot;
  return '';
}
/* 只读口：眼下这一局的身份副本（改副本不动真身份）；还没定下
 * 身份（没读过档、没开过新局）时三项都给空串。 */
function twinSaveIdentity() {
  if (!_saveIdentity) return { saveId: '', savedAt: '', slot: '' };
  return { saveId: _saveIdentity.saveId, savedAt: _saveIdentity.savedAt,
    slot: _saveIdentity.slot };
}
/* 读档定身份：payload 自带 saveId 就随档走；没有则退化为
 * savedAt+槽位拼串；连 savedAt 都没有身份为空。须在恢复各域
 * 之前定下，恢复途中认身份分辨的草稿才对得上这份档。 */
function _saveSetIdentityFromPayload(payload, slot) {
  var sl = _saveNormSlot(slot);
  var savedAt = _saveValidSavedAt(payload && payload.savedAt);
  var id = _saveValidId(payload && payload.saveId);
  if (!id && savedAt) id = 'legacy:' + savedAt + '|' + sl;
  _saveIdentity = { saveId: id, savedAt: savedAt, slot: sl };
  return _saveIdentity;
}
/* 保存成功后记下：身份沿用 payload 里那份（同一局不变），
 * savedAt 与槽位更新为这次保存的。 */
function _saveNoteSaved(payload, slot) {
  var id = _saveValidId(payload && payload.saveId) ||
    (_saveIdentity ? _saveIdentity.saveId : '');
  _saveIdentity = { saveId: id,
    savedAt: _saveValidSavedAt(payload && payload.savedAt),
    slot: _saveNormSlot(slot) };
}

function _saveClone(v) {
  if (v === undefined || v === null) return v;
  try { return JSON.parse(JSON.stringify(v)); } catch (e) { return undefined; }
}
function _saveIsObj(v) { return v && typeof v === 'object' && !Array.isArray(v); }
function _saveNowISO() {
  try { return new Date().toISOString(); } catch (e) { return ''; }
}
function _saveMaxId(list) {
  var m = 0;
  (list || []).forEach(function (x) {
    if (x && Number.isFinite(x.id) && x.id > m) m = x.id;
  });
  return m;
}

/* ---------------- v2.81 核心清洗封顶（深查 B1/B4/B5/B6） ----------------
 * 恢复入口统一口径：域只认普通对象（字符串/数字/布尔/数组整域损坏
 * 按无键处理、懒种子重建，不把毒档写回）；核心标量逐项校验封顶
 * （天数整数钳 [1,36500]、分钟钳 [0,1439]、现金/贷款有限数封顶
 * ±1e12，字符串数字可转、非法按总账复算或回种子）；核心域缺失/
 * 损坏回种子值不保留上一局；超长数组按正常上限截断（SIM 日志
 * 100 与 sim.js 同口径、资金总账 4000 与 ledger.js 滚动口径一致，
 * 淘汰流水折进 journalDroppedC 保对账恒等）。清洗动过任何一处，
 * 恢复结果标 partial 并在 partialReasons 里明说。存档 format 仍 1，
 * 正常档数值一字不动。 */
var _SAVE_DAY_MAX = 36500;
var _SAVE_MONEY_MAX = 1e12;
var _SAVE_SEQ_MAX = 1e12;
var _SAVE_LOG_CAP = 100;
var _SAVE_QUEUE_CAP = 5000;
var _SAVE_EVLOG_CAP = 20000;
var _SAVE_STORE_CAP = 5000;
var _SAVE_JOURNAL_CAP = 4000;
var _SAVE_BASELINE_SPAN = 370;
/* v2.85 B5 日汇总保留窗：异动/跟进只读最近约 21 天、月报与
 * 年报读最近一年多，留最近 400 天足够；再老的日汇总恢复与
 * 构建两侧同裁，不再线性涨进存档。分口径封顶与现金同界。 */
var _SAVE_JOURNAL_DAILY_KEEP = 400;
var _SAVE_CENTS_MAX = 1e14;
/* v3.21 B 组：域内任意位置的超长数组/长串封顶。已知数组各有
 * 更小的上限（事件日志 20000 是全档最大），超过这个数的只会
 * 是塞进来的毒数据；长串上限留足图片字串的余量。恢复与构建
 * 两侧同裁，毒档不再一轮轮自续进本地档与云端。 */
var _SAVE_DEEP_ARRAY_CAP = 20000;
var _SAVE_DEEP_STRING_CAP = 262144;
/* v3.25 B 组：深裁不再到 16 层停手——毒数据嵌深一层就绕过
 * 上限原样自续。改用总节点预算兜底（正常档远够不着，环形
 * 引用塞进来也不会无限转），单对象键数同数组上限封顶，
 * 几万个键的毒对象恢复后不再整包留着。 */
var _SAVE_DEEP_KEY_CAP = 20000;
var _SAVE_DEEP_NODE_BUDGET = 2000000;
function _saveTrimDeep(root) {
  var trimmed = false;
  var stack = [root];
  var budget = _SAVE_DEEP_NODE_BUDGET;
  /* game.cross.<域>.entries 是各台账自己的账本，恢复时由各域
   * Restore 清洗全量验真、去重、排序后再截到各自上限。深裁若
   * 先按 20000 预截断，前面堆两万多笔假记录就能把排在后面
   * 的真记录挤掉、清洗再也找不回来。故已登记台账豁免预截断
   * （长串、原型键、总节点预算照裁）。豁免只给下面白名单：
   * 每一项都已在恢复清单登记、且其 Restore 确实清洗 entries；
   * 未知 cross 域不豁免，entries 与普通数组同按 20000 封顶，
   * 免得毒档自造一个 cross.*.entries 就绕过深裁自续。新增
   * 台账域时须同步登记恢复清单与本白名单，漏登记只会封顶
   * 不会丢已登记台账。 */
  var _SAVE_ENTRIES_EXEMPT = {
    cannibal379: 1, causal360: 1, causal362: 1, causal363: 1,
    causal364: 1, causal366: 1, causal367: 1, compliance360: 1,
    credit378: 1, delivery376: 1, delivery380: 1, dish376: 1,
    employee362: 1, equip359: 1, fin371: 1, funds363: 1,
    chain383a: 1, chain383b: 1, chain384a: 1, chain384b: 1, chain386a: 1, chain386b: 1, chain387a: 1, chain387b: 1, chain388a: 1, chain388b: 1, chain390a: 1, chain390b: 1, chain391a: 1, chain391b: 1, chain392a: 1, chain392b: 1, chain394a: 1, chain394b: 1, chain395a: 1, chain395b: 1, chain396a: 1, chain396b: 1, chain398a: 1, chain398b: 1, chain399a: 1, chain399b: 1, chain400a: 1, chain400b: 1, chain402a: 1, chain402b: 1, chain403a: 1, chain403b: 1, chain404a: 1, chain404b: 1, chain406a: 1, chain406b: 1, chain407a: 1, chain407b: 1, chain408a: 1, chain408b: 1, chain410a: 1, chain410b: 1, chain411a: 1, chain411b: 1, chain412a: 1, chain412b: 1, chain414a: 1, chain414b: 1, chain415a: 1, chain415b: 1, chain416a: 1, chain416b: 1, chain418a: 1, chain418b: 1, chain419a: 1, chain419b: 1, chain420a: 1, chain420b: 1, chain422a: 1, chain422b: 1, chain423a: 1, chain423b: 1, chain424a: 1, chain424b: 1, supply426: 1, chain426: 1, rival427: 1, chain427: 1, offshore428: 1, chain428: 1, dual430: 1, chain430: 1, kitchen431: 1, chain431: 1, orderbook432: 1, chain432: 1, hq434: 1, chain434: 1, trace435: 1, chain435: 1, batch436: 1, chain436: 1, labor438: 1, chain438: 1, investors439: 1, chain439: 1, meeting440: 1, chain440: 1, stress442: 1, chain442: 1, staff443: 1, chain443: 1, rent444: 1, chain444: 1, offshore446: 1, chain446: 1, meeting447: 1, chain447: 1, choice448: 1, chain448: 1, labor450: 1, chain450: 1, meeting451: 1, chain451: 1, tax452: 1, chain452: 1, openHist419: 1, ingredient380: 1, ingredient382: 1, member382: 1, supplier382: 1, inv358: 1, member375: 1, org370: 1,
    org375: 1, people378: 1, price380: 1, reg364: 1, reg366: 1,
    rent379: 1, res372: 1, store371: 1, supply374: 1, tax363: 1,
    tax367: 1, wealth372: 1
  };
  var exempt = [];
  try {
    var cross = root && root.game && typeof root.game === 'object'
      ? root.game.cross : null;
    if (cross && typeof cross === 'object' && !Array.isArray(cross)) {
      Object.keys(cross).forEach(function (k) {
        if (!Object.prototype.hasOwnProperty.call(_SAVE_ENTRIES_EXEMPT, k)) return;
        var sub = cross[k];
        if (sub && typeof sub === 'object' && !Array.isArray(sub) &&
            Array.isArray(sub.entries)) exempt.push(sub.entries);
      });
    }
  } catch (e) {}
  while (stack.length) {
    if (--budget < 0) { trimmed = true; break; }
    var v = stack.pop();
    if (!v || typeof v !== 'object') continue;
    if (Array.isArray(v)) {
      if (v.length > _SAVE_DEEP_ARRAY_CAP && exempt.indexOf(v) < 0) {
        v.length = _SAVE_DEEP_ARRAY_CAP;
        trimmed = true;
      }
      for (var i = 0; i < v.length; i++) {
        var el = v[i];
        if (typeof el === 'string' && el.length > _SAVE_DEEP_STRING_CAP) {
          v[i] = el.slice(0, _SAVE_DEEP_STRING_CAP);
          trimmed = true;
        } else if (el && typeof el === 'object') stack.push(el);
      }
    } else {
      /* v3.29 B 组：原型键在任意深度剥掉。顶层各域此前只在
       * _saveApplyScalar/_saveOverlayNewKeys 挡一层，嵌套的
       * __proto__/constructor/prototype 原样进活状态并自续进
       * 下一份档，后续逐键合并会换掉对象原型。正常档没有这
       * 三个键，剥掉零变化。 */
      ['__proto__', 'constructor', 'prototype'].forEach(function (bk) {
        if (Object.prototype.hasOwnProperty.call(v, bk)) {
          try { delete v[bk]; trimmed = true; } catch (e) {}
        }
      });
      var keys = Object.keys(v);
      if (keys.length > _SAVE_DEEP_KEY_CAP) {
        for (var x = _SAVE_DEEP_KEY_CAP; x < keys.length; x++) {
          try { delete v[keys[x]]; } catch (e) {}
        }
        keys = keys.slice(0, _SAVE_DEEP_KEY_CAP);
        trimmed = true;
      }
      for (var j = 0; j < keys.length; j++) {
        var val = v[keys[j]];
        if (typeof val === 'string' && val.length > _SAVE_DEEP_STRING_CAP) {
          v[keys[j]] = val.slice(0, _SAVE_DEEP_STRING_CAP);
          trimmed = true;
        } else if (val && typeof val === 'object') stack.push(val);
      }
    }
  }
  return trimmed;
}
/* v2.85 B9 已知顶层键集：核心域 + 企业 7 域 + 恢复清单各域。
 * 恢复清掉 live 未知键、构建不写未知键，新增域漏登记时
 * 至少不串上一局；新增域须同步登记到这里与恢复清单。 */
var _SAVE_KNOWN_KEYS = [
  'time', 'money', 'stores', 'inventory', 'employees', 'depts',
  'approvals', 'projects', 'plans', 'cross', 'eco', 'evlog', 'sim2',
  'delivery', 'credit', 'bank', 'rivals', 'customers', 'dishes',
  'capital', 'founderLife', 'history', 'worldEvents', 'valuation',
  'kitchen', 'crisis', 'acquire', 'franchise', 'platforms', 'member',
  'brands', 'storeops', 'databoard', 'digital', 'annual',
  'governance', 'csr', 'guide', 'pace', 'monthreport', 'region',
  'scfinance', 'overseas', 'capops', 'riskmgmt', 'groupfin',
  'taxfile', 'summit', 'abtest', 'immersion', 'decorTemplates',
  'hqDecor', 'hqDecorTemplates', 'homeDecor', 'homeDecorTemplates',
];
function _saveStripUnknownKeys(obj) {
  if (!obj || typeof obj !== 'object') return 0;
  var removed = 0;
  Object.keys(obj).forEach(function (k) {
    if (_SAVE_KNOWN_KEYS.indexOf(k) < 0) {
      try { delete obj[k]; removed++; } catch (e) {}
    }
  });
  return removed;
}
/* v2.93 C1 摆法模板清洗（恢复与构建共用）：只认数组，最多扫
 * 100 条、留 12 套（与装修页模板上限同数），坏条目（非对象/
 * items 不是数组/家具件数超过旗舰店店堂格数 308）丢弃；家具摆法本身合
 * 不合规矩由装修页打开时再洗，这里只保形状与量。
 * v2.98 模板一并记墙面地面风格：只认装修页那八种（墙面四种、
 * 地面四种，与 storeops/decor3d.js 风格目录同名），认不出的
 * 那一面回开局样子，洗完是开局样子就不另存字段——没记风格的
 * 旧模板与默认风格模板清洗后一模一样，存档不长个。名字截到
 * 24 字，杂字段（含塞进来的原型键）不进存档，返回清洗后数组。 */
var _SAVE_DECOR_TPL_CAP = 12;
var _SAVE_DECOR_WALL_STYLES = ['warmPlaster', 'greenPanel', 'woodSlat', 'brandBrick'];
var _SAVE_DECOR_FLOOR_STYLES = ['oakFloor', 'greyStone', 'checkerTile', 'darkWood'];
var _SAVE_DECOR_SIGN_STYLES = ['brandGlow', 'woodCarved', 'neonTube', 'metal3d'];
function _saveCleanDecorTemplates(v) {
  if (!Array.isArray(v)) return null;
  var out = [];
  for (var i = 0; i < v.length && i < 100 && out.length < _SAVE_DECOR_TPL_CAP; i++) {
    var t = v[i];
    if (!_saveIsObj(t) || !Array.isArray(t.items) || t.items.length > 308) continue;
    var clean = {};
    if (typeof t.name === 'string' && t.name.trim()) clean.name = t.name.trim().slice(0, 24);
    clean.items = t.items;
    if (typeof t.savedDay === 'number' && isFinite(t.savedDay) && t.savedDay > 0) {
      clean.savedDay = Math.min(Math.floor(t.savedDay), 36500);
    }
    var rawStyle = _saveIsObj(t.style) ? t.style : {};
    var wall = _SAVE_DECOR_WALL_STYLES.indexOf(rawStyle.wall) >= 0
      ? rawStyle.wall : _SAVE_DECOR_WALL_STYLES[0];
    var floor = _SAVE_DECOR_FLOOR_STYLES.indexOf(rawStyle.floor) >= 0
      ? rawStyle.floor : _SAVE_DECOR_FLOOR_STYLES[0];
    if (wall !== _SAVE_DECOR_WALL_STYLES[0] || floor !== _SAVE_DECOR_FLOOR_STYLES[0]) {
      clean.style = { wall: wall, floor: floor };
    }
    if (_SAVE_DECOR_SIGN_STYLES.indexOf(t.sign) > 0) clean.sign = t.sign;
    out.push(clean);
  }
  return out;
}
/* 清洗前后是否动过（长度或内容）：构建与恢复据此决定要不要
 * 写回清洗结果/标 partial；比不出来（坏到序列化不了）按动过算。 */
/* v3.06 总部装修清洗（恢复与构建共用）：只保形状与量——摆法
 * items 是数组且件数不超集团总部楼面格数，模板最多 12 套；
 * 家具合不合规矩由总部装修页打开时再洗（hqDecorEnsure）。 */
/* 总部家具字段白名单（v3.09 深查，与房产条目同口径）：杂字段
 * 与超长字符串不进存档，坐标取整、朝向只认四档。 */
function _saveCleanHqItems(items) {
  var out = [];
  for (var i = 0; i < items.length && i < 2000 && out.length < 608; i++) {
    var it = items[i];
    if (!_saveIsObj(it) || typeof it.id !== 'string' ||
        !it.id || it.id.length > 64) continue;
    if (typeof it.x !== 'number' || !isFinite(it.x) ||
        typeof it.z !== 'number' || !isFinite(it.z)) continue;
    var clean = {};
    if ((typeof it.uid === 'string' && it.uid && it.uid.length <= 64) ||
        (typeof it.uid === 'number' && isFinite(it.uid))) {
      clean.uid = it.uid;
    }
    clean.id = it.id;
    clean.x = Math.floor(it.x);
    clean.z = Math.floor(it.z);
    clean.rot = (it.rot === 90 || it.rot === 180 || it.rot === 270) ? it.rot : 0;
    out.push(clean);
  }
  return out;
}
function _saveCleanHqDecor(v) {
  if (!_saveIsObj(v) || !Array.isArray(v.items) || v.items.length > 608) return null;
  var clean = { items: _saveCleanHqItems(v.items) };
  if (typeof v.appliedCost === 'number' && isFinite(v.appliedCost) && v.appliedCost >= 0) {
    clean.appliedCost = Math.min(Math.round(v.appliedCost), 1e9);
  }
  if (_saveIsObj(v.metrics)) {
    var m = {};
    ['cost', 'seats', 'staffNeed', 'coverage', 'meetCap', 'flow',
      'comfort', 'budgetLimit'].forEach(function (k) {
      if (typeof v.metrics[k] === 'number' && isFinite(v.metrics[k])) {
        m[k] = v.metrics[k];
      }
    });
    clean.metrics = m;
  }
  if (typeof v.appliedDay === 'number' && isFinite(v.appliedDay) && v.appliedDay > 0) {
    clean.appliedDay = Math.min(Math.floor(v.appliedDay), 36500);
  }
  return clean;
}
function _saveCleanHqDecorTemplates(v) {
  if (!Array.isArray(v)) return null;
  var out = [];
  for (var i = 0; i < v.length && i < 100 && out.length < 12; i++) {
    var t = v[i];
    if (!_saveIsObj(t) || !Array.isArray(t.items) || t.items.length > 608) continue;
    var clean = {};
    if (typeof t.name === 'string' && t.name.trim()) clean.name = t.name.trim().slice(0, 24);
    clean.items = _saveCleanHqItems(t.items);
    if (typeof t.savedDay === 'number' && isFinite(t.savedDay) && t.savedDay > 0) {
      clean.savedDay = Math.min(Math.floor(t.savedDay), 36500);
    }
    out.push(clean);
  }
  return out;
}
/* v3.08 创始人房产装修清洗（恢复与构建共用）：按资产 id 分开
 * 存，只保形状与量——键认安全资产 id（原型键丢弃），每套房
 * items 是数组且件数不超别墅楼面格数 420，家具字段白名单
 * （uid/id/x/z/rot），已付造价与应用日子封顶；家具摆得合不
 * 合规矩由进屋时再洗（homeDecorEnsure）。模板最多 12 套，
 * 记着是哪档房子。清洗幂等，坏条目丢弃不崩。 */
function _saveCleanHomeItems(items) {
  var out = [];
  for (var i = 0; i < items.length && i < 2000 && out.length < 420; i++) {
    var it = items[i];
    if (!_saveIsObj(it) || typeof it.id !== 'string' ||
        !it.id || it.id.length > 64) continue;
    if (typeof it.x !== 'number' || !isFinite(it.x) ||
        typeof it.z !== 'number' || !isFinite(it.z)) continue;
    var clean = {};
    if ((typeof it.uid === 'string' && it.uid && it.uid.length <= 64) ||
        (typeof it.uid === 'number' && isFinite(it.uid))) {
      clean.uid = it.uid;
    }
    clean.id = it.id;
    clean.x = Math.floor(it.x);
    clean.z = Math.floor(it.z);
    clean.rot = (it.rot === 90 || it.rot === 180 || it.rot === 270) ? it.rot : 0;
    out.push(clean);
  }
  return out;
}
function _saveCleanHomeDecor(v) {
  if (!_saveIsObj(v)) return null;
  var out = {};
  var keys = Object.keys(v);
  for (var i = 0; i < keys.length && i < 200; i++) {
    var k = keys[i];
    if (!k || k.length > 64 || k === '__proto__' ||
        k === 'constructor' || k === 'prototype') continue;
    if (Object.keys(out).length >= 64) break;
    var d = v[k];
    if (!_saveIsObj(d) || !Array.isArray(d.items) || d.items.length > 420) continue;
    var clean = { items: _saveCleanHomeItems(d.items) };
    if (typeof d.paidCost === 'number' && isFinite(d.paidCost) && d.paidCost >= 0) {
      clean.paidCost = Math.min(Math.round(d.paidCost), 5000000);
    }
    if (typeof d.appliedDay === 'number' && isFinite(d.appliedDay) && d.appliedDay > 0) {
      clean.appliedDay = Math.min(Math.floor(d.appliedDay), 36500);
    }
    out[k] = clean;
  }
  return out;
}
var _SAVE_HOME_TIERS = ['apartment', 'seed', 'flat', 'villa'];
function _saveCleanHomeDecorTemplates(v) {
  if (!Array.isArray(v)) return null;
  var out = [];
  for (var i = 0; i < v.length && i < 100 && out.length < 12; i++) {
    var t = v[i];
    if (!_saveIsObj(t) || !Array.isArray(t.items) || t.items.length > 420) continue;
    var clean = {};
    if (typeof t.name === 'string' && t.name.trim()) {
      clean.name = t.name.trim().slice(0, 24);
    }
    if (_SAVE_HOME_TIERS.indexOf(t.tierId) >= 0) clean.tierId = t.tierId;
    clean.items = _saveCleanHomeItems(t.items);
    if (typeof t.savedDay === 'number' && isFinite(t.savedDay) && t.savedDay > 0) {
      clean.savedDay = Math.min(Math.floor(t.savedDay), 36500);
    }
    out.push(clean);
  }
  return out;
}
function _saveDecorTemplatesChanged(before, after) {
  if (!Array.isArray(before) || !Array.isArray(after)) return true;
  if (before.length !== after.length) return true;
  try { return JSON.stringify(before) !== JSON.stringify(after); } catch (e) { return true; }
}
/* 日汇总清洗（恢复与构建共用）：只留保留窗内日子，未来日
 * （串档）与坏条目丢弃，金额分口径封顶；动过返回 true。 */
function _saveCleanJournalDaily(m, today) {
  if (!_saveIsObj(m.journalDaily)) { m.journalDaily = {}; return true; }
  var changed = false;
  var jd = m.journalDaily;
  var dayCap = _saveDay(today) || _SAVE_DAY_MAX;
  var floorDay = dayCap - _SAVE_JOURNAL_DAILY_KEEP;
  Object.keys(jd).forEach(function (k) {
    var d = Number(k);
    if (!isFinite(d) || Math.floor(d) !== d || d < 1 || d > dayCap ||
        d <= floorDay || !_saveIsObj(jd[k])) {
      delete jd[k]; changed = true; return;
    }
    var rec = jd[k];
    ['inC', 'outC'].forEach(function (f) {
      var v = _saveNum(rec[f]);
      var clean = v === null ? 0 : _saveClampNum(Math.round(v), 0, _SAVE_CENTS_MAX);
      if (clean !== rec[f]) { rec[f] = clean; changed = true; }
    });
    if (!_saveIsObj(rec.byAcct)) { rec.byAcct = {}; changed = true; return; }
    var accts = Object.keys(rec.byAcct);
    accts.forEach(function (acct, idx) {
      var ba = rec.byAcct[acct];
      if (idx >= 128 || acct.length > 64 || !_saveIsObj(ba)) {
        delete rec.byAcct[acct]; changed = true; return;
      }
      ['inC', 'outC'].forEach(function (f) {
        var v = _saveNum(ba[f]);
        var clean = v === null ? 0 : _saveClampNum(Math.round(v), 0, _SAVE_CENTS_MAX);
        if (clean !== ba[f]) { ba[f] = clean; changed = true; }
      });
    });
  });
  return changed;
}
function _saveNum(v) {
  if (typeof v === 'number') return isFinite(v) ? v : null;
  if (typeof v === 'string' && v.trim() !== '') {
    var n = Number(v);
    return isFinite(n) ? n : null;
  }
  return null;
}
function _saveClampNum(v, lo, hi) { return Math.max(lo, Math.min(hi, v)); }
function _saveDay(v) {
  var n = _saveNum(v);
  return n === null ? null : _saveClampNum(Math.floor(n), 1, _SAVE_DAY_MAX);
}
function _saveMin(v) {
  var n = _saveNum(v);
  return n === null ? null : _saveClampNum(Math.floor(n), 0, 1439);
}
function _saveSpeed(v) {
  var n = _saveNum(v);
  return (n === 0 || n === 1 || n === 2 || n === 4) ? n : null;
}
function _saveMoney(v) {
  var n = _saveNum(v);
  return n === null ? null : _saveClampNum(n, -_SAVE_MONEY_MAX, _SAVE_MONEY_MAX);
}
/* 核心域种子（与 store.js state 字面量同值；inventory 取 wireBIZ
 * 接线后的开局形状，stores.list 详细档案不在种子里、回空表）。 */
function _saveSeedTime(day) { return { day: day || 214, min: 630, speed: 1 }; }
/* v4.15 现金量级：开局现金 1266.57 万（来源倒算见 store.js 种子注释），
 * 旧种子 26.57 万，期初差额 1240 万。旧档（money 无 cash415 标记）
 * 读档时在 _saveCleanMoney 末尾一次补足：cash 与 openingC 同步同增，
 * 总账恒等不破，补的是历史留存；标记随档存回，再读不重复（防刷）。
 * 现金写坏且总账也复算不出时回新种子并直接置标记，不叠加补足。 */
var _SAVE_CASH415_SEED = 12665700;
var _SAVE_CASH415_DELTA = 12400000;
var _SAVE_CASH415_OLD_OPENING_C = 26570000; /* 旧种子期初（分）：补足后 openingC 抬高，剥标记重读也不再补，防重复刷 */
var _saveCash415AppliedC = 0; /* 本次恢复实际补足（分），供 openingBS 同步 */
function _saveSeedMoney() {
  return { cash: _SAVE_CASH415_SEED, loan: 1800000, loans: [], journal: [],
    journalDaily: {}, openingC: _SAVE_CASH415_SEED * 100, journalDroppedC: 0,
    cash415: 1 };
}
function _saveSeedStores() {
  return { total: 68, gz: 8, list: [],
    byCity: { '深圳': 1, '成都': 0, '上海': 2, '北京': 2, '杭州': 1 } };
}
function _saveSeedInventory() { return { items: [], orders: [], candidates: {} }; }
/* 总账截断：淘汰的最旧流水金额折进 journalDroppedC、最大淘汰日记
 * journalDroppedDay，与 ledger.js 滚动淘汰同一口径，对账恒等不破。 */
function _saveTrimJournal(m) {
  if (!m || !Array.isArray(m.journal) || m.journal.length <= _SAVE_JOURNAL_CAP) return false;
  var drop = m.journal.splice(0, m.journal.length - _SAVE_JOURNAL_CAP);
  var sum = 0, maxDay = _saveNum(m.journalDroppedDay);
  drop.forEach(function (e) {
    if (e && isFinite(e.amountC)) sum += e.amountC;
    if (e && isFinite(e.day) && (maxDay === null || e.day > maxDay)) maxDay = e.day;
  });
  m.journalDroppedC = (_saveNum(m.journalDroppedC) || 0) + sum;
  if (maxDay !== null) m.journalDroppedDay = maxDay;
  return true;
}
/* 现金写坏时按总账复算：openingC + 淘汰累计 + Σ在册流水（分）；
 * openingC 也坏时退到末条流水的 balanceAfterC；都不可用返回 null。 */
function _saveCashFromJournal(m) {
  if (!m || !Array.isArray(m.journal) || !m.journal.length) return null;
  var opening = _saveNum(m.openingC);
  if (opening === null) {
    var last = m.journal[m.journal.length - 1];
    var bal = last ? _saveNum(last.balanceAfterC) : null;
    return bal === null ? null : _saveClampNum(bal / 100, -_SAVE_MONEY_MAX, _SAVE_MONEY_MAX);
  }
  var total = opening + (_saveNum(m.journalDroppedC) || 0);
  for (var i = 0; i < m.journal.length; i++) {
    var amt = m.journal[i] ? _saveNum(m.journal[i].amountC) : null;
    if (amt === null) return null;
    total += amt;
  }
  return _saveClampNum(total / 100, -_SAVE_MONEY_MAX, _SAVE_MONEY_MAX);
}
function _saveCleanTime(t, fallbackDay) {
  var changed = false;
  var day = _saveDay(t.day);
  if (day === null) { day = fallbackDay || 214; changed = true; }
  else if (day !== t.day) changed = true;
  t.day = day;
  var min = _saveMin(t.min);
  if (min === null) { min = 630; changed = true; }
  else if (min !== t.min) changed = true;
  t.min = min;
  var speed = _saveSpeed(t.speed);
  if (speed === null) { speed = 1; changed = true; }
  else if (speed !== t.speed) changed = true;
  t.speed = speed;
  return changed;
}
function _saveCleanMoney(m, today) {
  var changed = false;
  _saveCash415AppliedC = 0;
  var ledgerChanged = false; /* 总账动过才反推期初保恒等，正常档不动锚点 */
  if (!Array.isArray(m.journal)) { m.journal = []; changed = true; ledgerChanged = true; }
  else {
    var kept = [];
    m.journal.forEach(function (e) {
      if (!_saveIsObj(e)) { changed = true; ledgerChanged = true; return; }
      var amt = _saveNum(e.amountC);
      if (amt === null) { changed = true; ledgerChanged = true; return; }
      var cleanAmt = _saveClampNum(Math.round(amt), -_SAVE_CENTS_MAX, _SAVE_CENTS_MAX);
      if (cleanAmt !== e.amountC) { e.amountC = cleanAmt; changed = true; ledgerChanged = true; }
      if (e.balanceAfterC !== undefined) {
        var bal = _saveNum(e.balanceAfterC);
        if (bal === null) { delete e.balanceAfterC; changed = true; }
        else {
          var cleanBal = _saveClampNum(Math.round(bal), -_SAVE_CENTS_MAX, _SAVE_CENTS_MAX);
          if (cleanBal !== e.balanceAfterC) { e.balanceAfterC = cleanBal; changed = true; }
        }
      }
      if (e.day !== undefined) {
        var ed = _saveDay(e.day);
        if (ed === null) { delete e.day; changed = true; }
        else if (ed !== e.day) { e.day = ed; changed = true; }
      }
      if (e.seq !== undefined) {
        var sq = _saveNum(e.seq);
        if (sq === null) { delete e.seq; changed = true; }
        else {
          var cleanSeq = _saveClampNum(Math.floor(sq), 0, _SAVE_SEQ_MAX);
          if (cleanSeq !== e.seq) { e.seq = cleanSeq; changed = true; }
        }
      }
      kept.push(e);
    });
    m.journal = kept;
  }
  if (_saveCleanJournalDaily(m, today)) changed = true;
  var dropped = _saveNum(m.journalDroppedC);
  if (dropped === null) { m.journalDroppedC = 0; changed = true; ledgerChanged = true; }
  else {
    var cleanDropped = _saveClampNum(Math.round(dropped), -_SAVE_CENTS_MAX, _SAVE_CENTS_MAX);
    if (cleanDropped !== m.journalDroppedC) {
      m.journalDroppedC = cleanDropped; changed = true; ledgerChanged = true;
    }
  }
  if (m.journalDroppedDay !== undefined) {
    var dd = _saveDay(m.journalDroppedDay);
    /* v3.85 深查：淘汰日钳到今天为止，塞个未来日子不能让
     * 各台账的流水验真整段失效、假记录全留。 */
    if (dd !== null && _saveNum(today) !== null) {
      dd = Math.min(dd, Math.max(1, Math.floor(today)));
    }
    if (dd === null) { delete m.journalDroppedDay; changed = true; }
    else if (dd !== m.journalDroppedDay) { m.journalDroppedDay = dd; changed = true; }
  }
  if (_saveTrimJournal(m)) { changed = true; ledgerChanged = true; }
  if (m.journalDroppedDay !== undefined && _saveNum(today) !== null &&
      _saveNum(m.journalDroppedDay) !== null &&
      m.journalDroppedDay > Math.max(1, Math.floor(today))) {
    m.journalDroppedDay = Math.max(1, Math.floor(today));
    changed = true;
  }
  m.journalDroppedC = _saveClampNum(Math.round(_saveNum(m.journalDroppedC) || 0),
    -_SAVE_CENTS_MAX, _SAVE_CENTS_MAX);
  var opening = _saveNum(m.openingC);
  if (opening !== null) {
    var cleanOpening = _saveClampNum(Math.round(opening), -_SAVE_CENTS_MAX, _SAVE_CENTS_MAX);
    if (cleanOpening !== m.openingC) {
      m.openingC = cleanOpening; changed = true; ledgerChanged = true;
    }
  }
  var cash = _saveMoney(m.cash);
  if (cash === null) {
    var derived = _saveCashFromJournal(m);
    if (derived !== null) cash = derived;
    else { cash = _SAVE_CASH415_SEED; m.cash415 = 1; }
    changed = true;
  } else if (cash !== m.cash) changed = true;
  m.cash = cash;
  if (!Array.isArray(m.loans)) { m.loans = []; changed = true; }
  else {
    var loans = m.loans.filter(function (e) { return _saveIsObj(e); });
    if (loans.length !== m.loans.length) changed = true;
    if (loans.length > _SAVE_STORE_CAP) { loans = loans.slice(-_SAVE_STORE_CAP); changed = true; }
    loans.forEach(function (ln) {
      /* 只清洗已存在的字段，不给未知形状的台账条目补字段 */
      if (ln.balance !== undefined) {
        var bal = _saveNum(ln.balance);
        if (bal === null || bal < 0 || bal > _SAVE_MONEY_MAX) {
          ln.balance = bal === null ? 0 : _saveClampNum(bal, 0, _SAVE_MONEY_MAX);
          changed = true;
        }
      }
      if (ln.principal !== undefined) {
        var pri = _saveNum(ln.principal);
        if (pri === null || pri < 0 || pri > _SAVE_MONEY_MAX) {
          ln.principal = pri === null ? (_saveNum(ln.balance) || 0)
            : _saveClampNum(pri, 0, _SAVE_MONEY_MAX);
          changed = true;
        }
      }
    });
    m.loans = loans;
  }
  var loan = _saveNum(m.loan);
  if (loan === null) {
    loan = 1800000 + m.loans.reduce(function (n, ln) {
      return n + (ln.kind === 'op385' ? (ln.balance || 0) : 0);
    }, 0);
    changed = true;
  }
  var loanClamped = _saveClampNum(loan, 0, _SAVE_MONEY_MAX);
  if (loanClamped !== m.loan) changed = true;
  m.loan = loanClamped;
  if (opening === null || ledgerChanged) {
    /* 期初写坏或总账清洗动过：按现金反推期初，
     * 保 openingC+淘汰+Σ流水 == 现金分（v2.85 B5） */
    var sum = m.journal.reduce(function (n, e) { return n + (_saveNum(e.amountC) || 0); }, 0);
    var expectOpening = Math.round(m.cash * 100) - m.journalDroppedC - sum;
    var clampedOpening = _saveClampNum(expectOpening, -_SAVE_CENTS_MAX, _SAVE_CENTS_MAX);
    if (clampedOpening !== expectOpening) {
      /* 期初也顶到封顶时改淘汰累计兜住恒等，两头都不越界 */
      m.journalDroppedC = _saveClampNum(
        Math.round(m.cash * 100) - clampedOpening - sum,
        -_SAVE_CENTS_MAX, _SAVE_CENTS_MAX);
    }
    if (m.openingC !== clampedOpening) { m.openingC = clampedOpening; changed = true; }
  }
  /* v4.15 旧档现金补足：无标记才补，cash/openingC 同增保恒等；
   * 顶到封顶时按实际能补的量同步两边，不越界不破恒等。 */
  if (m.cash415 !== 1) {
    var applied = (opening === null || (typeof m.openingC === 'number' && m.openingC > _SAVE_CASH415_OLD_OPENING_C))
      ? 0 : Math.max(0, Math.min(_SAVE_CASH415_DELTA,
      _SAVE_MONEY_MAX - m.cash,
      Math.floor((_SAVE_CENTS_MAX - m.openingC) / 100)));
    if (applied > 0) {
      m.cash += applied;
      m.openingC += applied * 100;
      _saveCash415AppliedC = applied * 100;
    }
    m.cash415 = 1;
    changed = true;
  }
  return changed;
}
function _saveCleanStores(s) {
  var changed = false;
  if (!Array.isArray(s.list)) { s.list = []; changed = true; }
  else {
    var kept = s.list.filter(function (e) { return _saveIsObj(e); });
    if (kept.length !== s.list.length) changed = true;
    if (kept.length > _SAVE_STORE_CAP) { kept = kept.slice(0, _SAVE_STORE_CAP); changed = true; }
    s.list = kept;
  }
  var total = _saveNum(s.total);
  if (total === null) { total = Math.max(68, s.list.length); changed = true; }
  total = _saveClampNum(Math.floor(total), 0, 100000);
  if (total < s.list.length) total = s.list.length;
  if (total !== s.total) changed = true;
  s.total = total;
  var gz = _saveNum(s.gz);
  if (gz === null) { gz = 8; changed = true; }
  gz = _saveClampNum(Math.floor(gz), 0, 100000);
  if (gz > total) gz = total;
  if (gz !== s.gz) changed = true;
  s.gz = gz;
  if (!_saveIsObj(s.byCity)) { s.byCity = {}; changed = true; }
  return changed;
}
function _saveCleanInventory(inv) {
  var changed = false;
  if (!Array.isArray(inv.items)) { inv.items = []; changed = true; }
  else if (inv.items.length > _SAVE_STORE_CAP) {
    inv.items = inv.items.slice(0, _SAVE_STORE_CAP); changed = true;
  }
  if (!Array.isArray(inv.orders)) { inv.orders = []; changed = true; }
  else if (inv.orders.length > _SAVE_STORE_CAP) {
    inv.orders = inv.orders.slice(-_SAVE_STORE_CAP); changed = true;
  }
  if (!_saveIsObj(inv.candidates)) { inv.candidates = {}; changed = true; }
  return changed;
}
/* 补跑基线跨度封顶：域顶层 _day/_tickDay 与今天差超过 370 天
 * （远古或远未来）时对齐今天、不逐日重放，与 capital/bank 的
 * 370 天补跑上限同一口径；负数哨兵（-1/-999 未初始化）不动。 */
function _saveAlignBaselines(day) {
  var changed = false;
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return false;
  Object.keys(GAME.state).forEach(function (k) {
    var v = GAME.state[k];
    if (!_saveIsObj(v)) return;
    ['_day', '_tickDay'].forEach(function (f) {
      var n = v[f];
      if (typeof n === 'number' && isFinite(n) && n >= 0 &&
          (day - n > _SAVE_BASELINE_SPAN || n - day > _SAVE_BASELINE_SPAN)) {
        v[f] = day;
        changed = true;
      }
    });
  });
  return changed;
}
/* payload 里超长数组统一截断（构建写盘与配额压缩共用）：活状态
 * 就算已被写坏，写回档里的也只剩上限内的量，不毒档自续。 */
function _saveTrimPayloadArrays(payload) {
  var applied = [];
  if (!payload || typeof payload !== 'object') return applied;
  var g = _saveIsObj(payload.game) ? payload.game : null;
  if (g) {
    if (Array.isArray(g.evlog) && g.evlog.length > _SAVE_EVLOG_CAP) {
      g.evlog = g.evlog.slice(-_SAVE_EVLOG_CAP); applied.push('evlog');
    }
    if (_saveIsObj(g.stores) && Array.isArray(g.stores.list) &&
        g.stores.list.length > _SAVE_STORE_CAP) {
      g.stores.list = g.stores.list.slice(0, _SAVE_STORE_CAP); applied.push('stores');
    }
    if (_saveIsObj(g.money) && _saveTrimJournal(g.money)) applied.push('journal');
    if (_saveIsObj(g.money) &&
        _saveCleanJournalDaily(g.money, payload.savedDay ||
          (_saveIsObj(g.time) ? g.time.day : null))) {
      applied.push('journal-daily'); /* v2.85 B5 构建侧同裁保留窗 */
    }
    if (_saveStripUnknownKeys(g)) applied.push('unknown-keys'); /* v2.85 B9 */
    if (g.decorTemplates !== undefined) {
      var tplClean = _saveCleanDecorTemplates(g.decorTemplates);
      if (!tplClean) { delete g.decorTemplates; applied.push('decor-templates'); }
      else if (_saveDecorTemplatesChanged(g.decorTemplates, tplClean)) {
        g.decorTemplates = tplClean; applied.push('decor-templates');
      }
    }
    if (g.hqDecor !== undefined) {
      var hqClean = _saveCleanHqDecor(g.hqDecor);
      if (!hqClean) { delete g.hqDecor; applied.push('hq-decor'); }
      else if (JSON.stringify(g.hqDecor) !== JSON.stringify(hqClean)) {
        g.hqDecor = hqClean; applied.push('hq-decor');
      }
    }
    if (g.hqDecorTemplates !== undefined) {
      var hqTplClean = _saveCleanHqDecorTemplates(g.hqDecorTemplates);
      if (!hqTplClean) { delete g.hqDecorTemplates; applied.push('hq-decor-templates'); }
      else if (_saveDecorTemplatesChanged(g.hqDecorTemplates, hqTplClean)) {
        g.hqDecorTemplates = hqTplClean; applied.push('hq-decor-templates');
      }
    }
    if (g.homeDecor !== undefined) {
      var homeClean = _saveCleanHomeDecor(g.homeDecor);
      if (!homeClean) { delete g.homeDecor; applied.push('home-decor'); }
      else if (JSON.stringify(g.homeDecor) !== JSON.stringify(homeClean)) {
        g.homeDecor = homeClean; applied.push('home-decor');
      }
    }
    if (g.homeDecorTemplates !== undefined) {
      var homeTplClean = _saveCleanHomeDecorTemplates(g.homeDecorTemplates);
      if (!homeTplClean) { delete g.homeDecorTemplates; applied.push('home-decor-templates'); }
      else if (_saveDecorTemplatesChanged(g.homeDecorTemplates, homeTplClean)) {
        g.homeDecorTemplates = homeTplClean; applied.push('home-decor-templates');
      }
    }
    if (_saveIsObj(g.inventory)) {
      if (Array.isArray(g.inventory.items) && g.inventory.items.length > _SAVE_STORE_CAP) {
        g.inventory.items = g.inventory.items.slice(0, _SAVE_STORE_CAP);
        applied.push('inventory-items');
      }
      if (Array.isArray(g.inventory.orders) && g.inventory.orders.length > _SAVE_STORE_CAP) {
        g.inventory.orders = g.inventory.orders.slice(-_SAVE_STORE_CAP);
        applied.push('inventory-orders');
      }
    }
  }
  var sim = _saveIsObj(payload.sim) ? payload.sim : null;
  if (sim) {
    if (Array.isArray(sim.logArr) && sim.logArr.length > _SAVE_LOG_CAP) {
      sim.logArr = sim.logArr.slice(0, _SAVE_LOG_CAP); applied.push('sim-log');
    }
    if (Array.isArray(sim.queue) && sim.queue.length > _SAVE_QUEUE_CAP) {
      sim.queue = sim.queue.slice().sort(function (a, b) {
        return ((a && a.at) || 0) - ((b && b.at) || 0);
      }).slice(0, _SAVE_QUEUE_CAP);
      applied.push('sim-queue');
    }
  }
  /* v3.21 B 组：整份档深裁一遍（域内毒数组/长串），与上面
   * 各已知数组的更小上限叠加，不放宽任何一处。 */
  if (_saveTrimDeep(payload)) applied.push('deep-trim');
  return applied;
}

/* localStorage 解析：优先全局 localStorage，其次 window.localStorage；
 * 两者都没有（如 node:vm 测试沙箱）返回 null，调用方须注入 storage。 */
function twinSaveStorage() {
  try { if (typeof localStorage !== 'undefined' && localStorage) return localStorage; } catch (e) {}
  try { if (typeof window !== 'undefined' && window && window.localStorage) return window.localStorage; } catch (e) {}
  return null;
}

/* ---------------- SIM 快照 / 恢复 ---------------- */
/* 只取可序列化字段；flows / 随机数缓存 / 对象池是派生量，恢复时重建。 */
function _saveSimSnapshot() {
  if (typeof SIM === 'undefined' || !SIM) return null;
  var queue = [];
  (SIM.queue || []).forEach(function (e) {
    if (!e || typeof e !== 'object' || typeof e.kind !== 'string') return;
    queue.push({
      id: e.id, day: e.day, min: e.min, kind: e.kind,
      seq: (typeof e.seq === 'number') ? e.seq : null,
      causeSeq: (typeof e.causeSeq === 'number') ? e.causeSeq : null,
      label: e.label || e.kind,
      at: Number.isFinite(e.at) ? e.at : (e.day * 1440 + e.min),
      payload: _saveClone(e.payload || {})
    });
  });
  /* 写盘前先截到正常上限：活状态被写坏时也不把超长队列/日志写回档 */
  queue.sort(function (a, b) { return (a.at || 0) - (b.at || 0); });
  if (queue.length > _SAVE_QUEUE_CAP) queue = queue.slice(0, _SAVE_QUEUE_CAP);
  return {
    day: SIM.day, min: SIM.min, speed: SIM.speed, seq: SIM.seq,
    today: _saveClone(SIM.today || { rev: 0, profit: 0, orders: 0, customers: 0 }),
    lastSettle: (SIM.lastSettle === undefined || SIM.lastSettle === null) ? null : _saveClone(SIM.lastSettle),
    logArr: _saveClone((SIM.logArr || []).slice(0, _SAVE_LOG_CAP)),
    flags: _saveClone(SIM.flags || {}),
    settled: _saveClone(SIM.settled || {}),
    /* 税务与五险一金状态必须进存档（此前缺失：刷新后 pendingReturns/累计额/
     * lastDisburseDay 全丢，税单消失、核发防重失效）。老存档（v1.0）无此二字段，
     * 恢复时缺失即保留默认值，TWIN_SAVE_FORMAT 仍为 1。 */
    tax: (SIM.tax && typeof SIM.tax === 'object') ? _saveClone(SIM.tax) : null,
    benefits: (SIM.benefits && typeof SIM.benefits === 'object') ? _saveClone(SIM.benefits) : null,
    queue: queue
  };
}

/* 税务/五险一金默认（与 sim.js SIM.tax / SIM.benefits 初始值一致）：
 * 旧档没存这两项时重置为默认，不保留上一局的待申报/累计。 */
function _saveDefaultTax() {
  return { taxpayerType: 'general', invoiceRatio: 0.80, smallMicroCit: true,
    surtaxHalf: true, carryoverCredit: 0, lastCalKey: '',
    accruedMonth: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 },
    accruedQuarter: { rev: 0, food: 0, rent: 0, labor: 0, util: 0, days: 0 },
    pendingReturns: [], paidTotal: 0, history: [] };
}
function _saveDefaultBenefits() {
  return { fundRate: 0.08, annuityCorpRate: 0.02, annuityEmpRate: 0.01,
    paidTotal: 0, lastDisburseDay: -1, history: [] };
}
function _saveRestoreSim(snap, gameDay) {
  if (typeof SIM === 'undefined' || !SIM) return { ok: false, reason: 'no SIM' };
  var partial = false;
  if (!snap || typeof snap !== 'object' || Array.isArray(snap)) {
    SIM.tax = _saveDefaultTax();
    SIM.benefits = _saveDefaultBenefits();
    /* 无 sim 快照的旧档：仍走读档路径——sim2 已在上游恢复，reset 不洗
     * emp3 当日统计（v2.0 问题 ①）与 cust2 当日统计（v2.1 同款修复），随后清掉无在途单的僵尸厨师。 */
    try { SIM.reset({ keepEmp3DayStats: true, keepCust2DayStats: true }); SIM.bind(); } catch (e) {}
    try { if (typeof emp3ClearOrphanedOrders === 'function') emp3ClearOrphanedOrders(); } catch (e) {}
    return { ok: false, reason: 'no sim snapshot' };
  }
  /* 读档路径：sim2（含 emp3 / cust2 当日统计）已在上游恢复，SIM.reset() 不得洗它
   * （v2.0 问题 ①：旧实现 reset → emp3ResetRuntime 全清 dayStats/revHist，
   * 读档后即刻 cookN=0；v2.1 同款：cust2 当日统计亦保留）；其余运行时状态（队列/流程/今日累计）仍全清。 */
  try { SIM.reset({ keepEmp3DayStats: true, keepCust2DayStats: true }); } catch (e) {}
  /* v2.81 核心标量封顶：天数/分钟/序号不再只验有限就原样落档
   * （1e9 天会让各域逐日补跑近似挂死）；清洗动过标 partial。 */
  var snapDay = _saveDay(snap.day);
  if (snapDay === null) { if (snap.day !== undefined) partial = true; }
  else {
    if (snapDay !== snap.day) partial = true;
    SIM.day = snapDay;
  }
  var snapMin = _saveMin(snap.min);
  if (snapMin === null) { if (snap.min !== undefined) partial = true; }
  else {
    if (snapMin !== snap.min) partial = true;
    SIM.min = snapMin;
  }
  var snapSpeed = _saveSpeed(snap.speed);
  if (snapSpeed !== null) SIM.speed = snapSpeed;
  else if (snap.speed !== undefined) partial = true;
  var snapSeq = _saveNum(snap.seq);
  if (snapSeq !== null) {
    var seqClamped = _saveClampNum(Math.floor(snapSeq), 0, _SAVE_SEQ_MAX);
    if (seqClamped !== snap.seq) partial = true;
    SIM.seq = seqClamped;
  } else if (snap.seq !== undefined) partial = true;
  if (_saveIsObj(snap.today)) {
    SIM.today = _saveClone(snap.today);
    ['rev', 'profit', 'orders', 'customers', 'deliv'].forEach(function (k) {
      if (SIM.today[k] !== undefined && _saveNum(SIM.today[k]) === null) {
        SIM.today[k] = 0; partial = true;
      }
    });
  }
  SIM.lastSettle = (snap.lastSettle === undefined || snap.lastSettle === null) ? null : _saveClone(snap.lastSettle);
  if (Array.isArray(snap.logArr)) {
    var logKept = snap.logArr.filter(function (e) { return _saveIsObj(e); });
    if (logKept.length !== snap.logArr.length) partial = true;
    if (logKept.length > _SAVE_LOG_CAP) { logKept = logKept.slice(0, _SAVE_LOG_CAP); partial = true; }
    SIM.logArr = _saveClone(logKept);
  } else if (snap.logArr !== undefined) partial = true;
  if (_saveIsObj(snap.flags)) SIM.flags = _saveClone(snap.flags);
  if (_saveIsObj(snap.settled)) {
    SIM.settled = _saveClone(snap.settled);
    var settledKeys = Object.keys(SIM.settled);
    if (settledKeys.length > _SAVE_QUEUE_CAP) {
      settledKeys.slice(0, settledKeys.length - _SAVE_QUEUE_CAP)
        .forEach(function (k) { delete SIM.settled[k]; });
      partial = true;
    }
  }
  /* 税务/五险一金：有快照就整体恢复（pendingReturns、累计额、防重标记都在内）；
   * 老存档无此字段时重置为默认（同会话读另一档不串上一局的税单）。
   * SIM.reset() 不碰 tax/benefits，所以恢复必须显式写回。 */
  SIM.tax = _saveIsObj(snap.tax) ? _saveClone(snap.tax) : _saveDefaultTax();
  SIM.benefits = _saveIsObj(snap.benefits) ? _saveClone(snap.benefits) : _saveDefaultBenefits();
  /* 税单/核发历史超长截断（保留最近），防损坏档把超长表写回 */
  [['tax', 'pendingReturns'], ['tax', 'history'], ['benefits', 'history']]
    .forEach(function (pair) {
      var holder = SIM[pair[0]], arr = holder && holder[pair[1]];
      if (Array.isArray(arr) && arr.length > 1000) {
        holder[pair[1]] = arr.slice(-1000); partial = true;
      }
    });
  SIM.queue = [];
  var queueKept = 0;
  if (Array.isArray(snap.queue)) {
    /* 队列清洗：坏条目丢弃、只留近未来事件（远古事件读档即
     * 逐个重放、远未来事件永不触发还占档），按时序截上限。 */
    var refDay = _saveDay(gameDay);
    if (refDay === null) refDay = snapDay !== null ? snapDay : 214;
    var events = [];
    snap.queue.forEach(function (e) {
      if (!_saveIsObj(e) || typeof e.kind !== 'string' || !e.kind) { partial = true; return; }
      var evDay = _saveDay(e.day);
      if (evDay === null || evDay < refDay - 1 || evDay > refDay + 3650) {
        partial = true; return;
      }
      var evMin = _saveMin(e.min);
      if (evMin === null) { evMin = 0; partial = true; }
      else if (evMin !== e.min) partial = true;
      var evSeq = _saveNum(e.seq), evCause = _saveNum(e.causeSeq);
      events.push({
        id: (typeof e.id === 'number' || typeof e.id === 'string') ? e.id : undefined,
        day: evDay, min: evMin, kind: e.kind.slice(0, 64),
        seq: evSeq === null ? undefined : _saveClampNum(Math.floor(evSeq), 0, _SAVE_SEQ_MAX),
        causeSeq: evCause === null ? undefined : _saveClampNum(Math.floor(evCause), 0, _SAVE_SEQ_MAX),
        payload: _saveIsObj(e.payload) ? _saveClone(e.payload) : {},
        label: (typeof e.label === 'string' && e.label) ? e.label.slice(0, 256) : e.kind,
        at: evDay * 1440 + evMin
      });
    });
    events.sort(function (a, b) { return a.at - b.at; });
    if (events.length > _SAVE_QUEUE_CAP) {
      events = events.slice(0, _SAVE_QUEUE_CAP); partial = true;
    }
    events.forEach(function (ev2) {
      try { SIM._heapPush(ev2); } catch (err) { SIM.queue.push(ev2); }
    });
    queueKept = events.length;
  } else if (snap.queue !== undefined) partial = true;
  try { SIM.bind(); } catch (e) {}
  /* bind() 会按 GAME 时钟重设 day/min；快照与 GAME 天数本应一致，
   * 不一致时以 GAME 天数为准（上游已清洗封顶），分钟仍取快照清洗值。 */
  var finalDay = _saveDay(gameDay);
  if (finalDay !== null) {
    if (snapDay !== null && snapDay !== finalDay) partial = true;
    SIM.day = finalDay;
  } else if (snapDay !== null) SIM.day = snapDay;
  if (snapMin !== null) SIM.min = snapMin;
  /* 僵尸厨师清理（v2.0 问题 ①）：在途订单是纯运行时对象（SIM.flows 从不进
   * 存档），读档后无人完成存档时进行中的单——厨师 state='cooking'、
   * activeOrders>0 永久占位。flows 已被 reset 清空，反查后全部清零回 idle；
   * 若将来有在途单随档恢复，真正在途的厨师会被反查保留。 */
  try { if (typeof emp3ClearOrphanedOrders === 'function') emp3ClearOrphanedOrders(); } catch (e) {}
  return { ok: true, events: queueKept, partial: partial };
}

/* ---------------- 构建存档 ---------------- */
/* 保存前先调 twinSaveSync：① 种子跑过（幂等，缺失才补）；② 产出企业
 * 7 域快照进 payload.twin。game 全量克隆整体序列化，不做白名单。 */
function twinSaveBuildPayload() {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return null;
  var day = GAME.state.time.day;
  var tw = null;
  if (typeof twinSaveSync === 'function') {
    try { tw = twinSaveSync({ day: day }); } catch (e) { tw = null; }
  }
  /* 经营贷台账显式附在 twin 快照上（见文件头）：twinSaveSync 不存资金
   * 字段，game 克隆里虽有 loans，但只读 twin 快照的恢复路径会丢台账。 */
  if (tw && GAME.state.money) {
    try { tw.loans = _saveClone(GAME.state.money.loans || []); } catch (e) { tw.loans = []; }
  }
  var game = null;
  try { game = JSON.parse(JSON.stringify(GAME.state)); } catch (e) { return null; }
  if (!game || typeof game !== 'object') return null;
  var payload = {
    format: TWIN_SAVE_FORMAT,
    gameVersion: TWIN_GAME_VERSION,
    /* v2.79 这一局的身份随档写：已有身份沿用（含旧档退化拼串，
     * 写回后稳定）；还没有身份（没读过档也没开过新局、或旧档连
     * savedAt 都没有）这次保存生成一份，写盘成功后由保存入口记
     * 为眼下身份，往后同一局沿用。 */
    saveId: (_saveIdentity && _saveIdentity.saveId) || _saveMintId(),
    savedAt: _saveNowISO(),
    savedDay: day,
    game: game,
    twin: tw,
    sim: _saveSimSnapshot()
  };
  /* 超长数组写盘前截到上限（只动克隆、不动活状态），毒档不自续 */
  _saveTrimPayloadArrays(payload);
  return payload;
}

function twinSavePayloadBytes(payload) {
  if (!payload) return -1;
  try { return JSON.stringify(payload).length; } catch (e) { return -1; }
}

/* 配额压缩：复用 twinsave.js 的裁剪规则（只裁可再生字段）。
 * twin 副本直接调 twinSaveCompact；game 全量副本用「引用同一数组的
 * twin 形视图」调同一函数，原地裁剪，不复制第二份规则。 */
function twinSaveCompactPayload(payload, aggressive) {
  if (!payload || typeof payload !== 'object') return { ok: false, applied: [], before: -1, after: -1, reason: 'no payload' };
  var before = twinSavePayloadBytes(payload);
  /* 超长数组先截（evlog/门店表/总账/SIM 队列日志），配额压缩才救得回 */
  var applied = _saveTrimPayloadArrays(payload);
  if (typeof twinSaveCompact === 'function') {
    if (payload.twin && typeof payload.twin === 'object') {
      try {
        var c1 = twinSaveCompact({ twin: payload.twin }, aggressive);
        if (c1 && c1.ok) applied = applied.concat(c1.applied);
      } catch (e) {}
    }
    if (payload.game && typeof payload.game === 'object') {
      try {
        var view = {
          employees: payload.game.employees,
          approvals: (payload.game.approvals && payload.game.approvals.list) || [],
          eco: payload.game.eco
        };
        var c2 = twinSaveCompact({ twin: view }, aggressive);
        if (c2 && c2.ok) applied = applied.concat(c2.applied);
      } catch (e) {}
    }
  }
  return { ok: true, applied: applied, before: before, after: twinSavePayloadBytes(payload) };
}

/* ---------------- 写盘 / 读盘 ---------------- */
function _saveWriteOne(storage, json) {
  try {
    storage.setItem(TWIN_SAVE_KEY, json);
    return { ok: true };
  } catch (e) {
    var name = (e && e.name) || '';
    var msg = (e && e.message) || '';
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        e === 22 || e.code === 22 || msg.indexOf('quota') !== -1 || msg.indexOf('Quota') !== -1) {
      return { ok: false, quota: true, reason: 'quota' };
    }
    return { ok: false, quota: false, reason: 'write failed: ' + msg };
  }
}
function _saveWriteKey(storage, key, json) {
  try { storage.setItem(key, json); return { ok: true }; }
  catch (e) {
    var name = (e && e.name) || ''; var msg = (e && e.message) || '';
    if (name === 'QuotaExceededError' || name === 'NS_ERROR_DOM_QUOTA_REACHED' ||
        e === 22 || e.code === 22 || msg.indexOf('quota') !== -1 || msg.indexOf('Quota') !== -1) {
      return { ok: false, quota: true, reason: 'quota' };
    }
    return { ok: false, quota: false, reason: 'write failed: ' + msg };
  }
}

function twinSaveNow(storage) {
  /* v3.11 启动屏「开始经营」待重新开始：关页自动保存不把旧档写回。 */
  try { if (typeof startScreenNewGamePending === 'function' && startScreenNewGamePending()) return { ok: false, reason: 'new game pending' }; } catch (e) {}
  var payload = twinSaveBuildPayload();
  if (!payload) return { ok: false, reason: 'build failed' };
  var st = storage || twinSaveStorage();
  if (!st) return { ok: false, reason: 'no storage' };
  var json = null;
  try { json = JSON.stringify(payload); } catch (e) { return { ok: false, reason: 'stringify failed' }; }
  var r = _saveWriteOne(st, json);
  var compacted = false;
  if (!r.ok && r.quota) {
    twinSaveCompactPayload(payload, false);
    compacted = true;
    try { json = JSON.stringify(payload); } catch (e) { return { ok: false, quota: true, reason: 'stringify failed' }; }
    r = _saveWriteOne(st, json);
  }
  if (!r.ok && r.quota) {
    twinSaveCompactPayload(payload, true);
    try { json = JSON.stringify(payload); } catch (e) { return { ok: false, quota: true, reason: 'stringify failed' }; }
    r = _saveWriteOne(st, json);
  }
  if (!r.ok) return { ok: false, quota: !!r.quota, reason: r.reason || 'write failed', compacted: compacted };
  try { twinEvlogSidecarWrite(st, payload.savedDay); } catch (e) {}
  try { if (typeof twinCloudNoteLocalSaved === 'function') twinCloudNoteLocalSaved('twin-main', st); } catch (e) {}
  _saveNoteSaved(payload, 'main'); /* v2.79 身份沿用，savedAt 更新 */
  _saveLast = { format: payload.format, gameVersion: payload.gameVersion, saveId: payload.saveId, savedAt: payload.savedAt, savedDay: payload.savedDay, bytes: json.length };
  return { ok: true, bytes: json.length, savedAt: payload.savedAt, day: payload.savedDay, format: payload.format, gameVersion: payload.gameVersion, compacted: compacted };
}

function twinSaveParse(raw) {
  if (!raw || typeof raw !== 'string') return { ok: false, reason: 'empty' };
  var p = null;
  try { p = JSON.parse(raw); } catch (e) { return { ok: false, reason: 'bad json' }; }
  if (!_saveIsObj(p)) return { ok: false, reason: 'bad shape' };
  if (!_saveIsObj(p.game) && !_saveIsObj(p.twin)) {
    return { ok: false, reason: 'bad shape: no game/twin' };
  }
  return { ok: true, payload: p };
}

function twinSaveLoad(storage) {
  var st = storage || twinSaveStorage();
  if (!st) return { ok: false, reason: 'no storage' };
  var raw = null;
  try { raw = st.getItem(TWIN_SAVE_KEY); } catch (e) { return { ok: false, reason: 'read failed' }; }
  if (!raw) return { ok: false, reason: 'no save' };
  var r = twinSaveParse(raw);
  if (!r.ok) return r;
  return { ok: true, payload: r.payload, bytes: raw.length };
}

function twinSaveLastInfo() {
  if (!_saveLast) return null;
  return { format: _saveLast.format, gameVersion: _saveLast.gameVersion, saveId: _saveLast.saveId || '', savedAt: _saveLast.savedAt, savedDay: _saveLast.savedDay, bytes: _saveLast.bytes };
}

/* ---------------- 恢复 ---------------- */
/* 从 game 克隆现场拼 twin 形对象（payload.twin 缺失/损坏时的回退）：
 * 每个域缺失时用活状态（第 ① 步已种子过的 GAME.state）补齐，绝不拿
 * 空数组去覆盖种子值。序号取现存最大 id，避免与旧编号撞号。 */
function _saveTwinFromGame(game) {
  var live = (typeof GAME !== 'undefined' && GAME && GAME.state) ? GAME.state : {};
  var g = game || {};
  var emps = _saveIsObj(g.employees) ? g.employees : {};
  var appr = _saveIsObj(g.approvals) ? g.approvals : {};
  var liveEmps = live.employees || {};
  var liveAppr = live.approvals || {};
  var empList = (Array.isArray(emps.list) && emps.list.length) ? emps.list : (liveEmps.list || []);
  var apprList = (Array.isArray(appr.list) && appr.list.length) ? appr.list : (liveAppr.list || []);
  var projList = (g.projects && Array.isArray(g.projects.list) && g.projects.list.length)
    ? g.projects.list : ((live.projects && live.projects.list) || []);
  var cross = _saveIsObj(g.cross) ? g.cross : (live.cross || {});
  var eco = _saveIsObj(g.eco) ? g.eco : (live.eco || { feed: [], plans: [], planSeq: 0, trend: null, lastDay: null, lastPayDay: -1, resignMonth: -1 });
  var plans = Array.isArray(g.plans) ? g.plans : (live.plans || []);
  var deptList = (g.depts && Array.isArray(g.depts.list) && g.depts.list.length)
    ? g.depts.list : ((live.depts && live.depts.list) || []);
  var tw = {
    v: 1,
    seededDay: _saveDay(_saveIsObj(g.time) ? g.time.day : null) || 214,
    employees: { list: empList, flows: Array.isArray(emps.flows) ? emps.flows : (liveEmps.flows || []) },
    approvals: apprList,
    held: _saveIsObj(appr.held) ? appr.held : (liveAppr.held || {}),
    projects: projList,
    cross: {
      proj: Array.isArray(cross.proj) ? cross.proj : [],
      meet: Array.isArray(cross.meet) ? cross.meet : [],
      reg: Array.isArray(cross.reg) ? cross.reg : [],
      arch: Array.isArray(cross.arch) ? cross.arch : [],
      task: Array.isArray(cross.task) ? cross.task : [],
      warn: Array.isArray(cross.warn) ? cross.warn : []
    },
    eco: eco,
    plans: plans,
    loans: (_saveIsObj(g.money) && Array.isArray(g.money.loans)) ? g.money.loans : [],
    depts: deptList.filter(function (d) { return _saveIsObj(d); }).map(function (d) {
      return { id: d.id, hc: d.hc, cap: d.cap || d.hc, budget: d.budget, used: d.used, lead: d.lead };
    }),
    seq: {
      emp: _saveMaxId(empList),
      appr: _saveMaxId(apprList),
      proj: _saveMaxId(projList),
      plan: _saveMaxId(plans)
    }
  };
  return tw;
}

/* 把 src 的全部键逐键写进 target（深拷贝，与存档脱钩）。
 * time / money / stores / inventory 用它整体覆盖：money.loans 等
 * 未来字段自动进来；depts / plans 不走这里（getter 代理数组，
 * 由 twin 恢复函数合并）。 */
var _SAVE_BAD_KEYS = { '__proto__': 1, 'constructor': 1, 'prototype': 1 };
function _saveApplyScalar(target, src) {
  if (!target || !_saveIsObj(src)) return;
  /* 以存档为准：存档里没有的键清掉上一局残留（loans 等），
   * 原型键不写，免得换掉对象的原型。 */
  Object.keys(target).forEach(function (k) {
    if (!Object.prototype.hasOwnProperty.call(src, k)) {
      try { delete target[k]; } catch (e) {}
    }
  });
  Object.keys(src).forEach(function (k) {
    if (_SAVE_BAD_KEYS[k]) return;
    target[k] = _saveClone(src[k]);
  });
}

/* game 克隆里企业域的「新键」兜底：twin 快照不知道的顶层键
 * （以后新增的子对象）补写进活状态，已有键不动。 */
function _saveOverlayNewKeys(liveObj, savedObj) {
  if (!liveObj || !_saveIsObj(savedObj)) return;
  Object.keys(savedObj).forEach(function (k) {
    if (_SAVE_BAD_KEYS[k]) return;
    if (!(k in liveObj)) liveObj[k] = _saveClone(savedObj[k]);
  });
}

/* 企业域子域以存档为准：有键强制覆盖、无键清残留（防串档）。 */
function _saveForceSubkey(liveObj, savedObj, key) {
  if (!liveObj || typeof liveObj !== 'object') return;
  try {
    if (savedObj && savedObj[key]) liveObj[key] = _saveClone(savedObj[key]);
    else delete liveObj[key];
  } catch (e) {}
}
/* opts.slot：这份档从哪个槽读的（主槽 'main'、手动槽 1/2/3），
 * 调用方能确定就传，确定不了不传（身份 slot 给空，旧档退化
 * 拼串也按空槽算）。 */
function twinSaveRestorePayload(payload, opts) {
  if (!_saveIsObj(payload)) return { ok: false, seeded: false, reason: 'no payload' };
  if (!_saveIsObj(payload.game) && !_saveIsObj(payload.twin)) {
    return { ok: false, seeded: false, reason: 'bad shape: no game/twin' };
  }
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return { ok: false, seeded: false, reason: 'no GAME' };
  /* v2.79 身份随档走：恢复各域之前先定下，恢复途中供应链金融
   * 草稿认身份分辨时对的就是这份档，不是上一局的。 */
  _saveSetIdentityFromPayload(payload, opts && opts.slot);
  /* v3.21 B 组：恢复前先深裁毒数组/长串，免得超长数据进活
   * 状态拖慢日推进、再被下一份档原样写回去。 */
  try { _saveTrimDeep(payload); } catch (e) {}
  var g = _saveIsObj(payload.game) ? payload.game : null;
  /* v2.81 天数先清洗封顶再用：time.day 坏了退到 savedDay / sim.day
   * 元数据，再坏回开局第 214 天；1e9 天不再原样落档挂死补跑。 */
  var savedDay = _saveDay(g && _saveIsObj(g.time) ? g.time.day : null);
  if (savedDay === null) savedDay = _saveDay(payload.savedDay);
  if (savedDay === null) {
    savedDay = _saveDay(_saveIsObj(payload.sim) ? payload.sim.day : null);
  }
  if (savedDay === null) savedDay = 214;
  var partial = false;
  var partialReasons = [];
  var notePartial = function (reason) {
    partial = true;
    if (partialReasons.indexOf(reason) < 0) partialReasons.push(reason);
  };
  if (payload.format !== undefined && payload.format !== TWIN_SAVE_FORMAT) notePartial('format');
  if (!g) notePartial('no-game');
  /* 整域损坏预扫：非核心域 present 且非普通对象非 null（null 是
   * 懒种子域的正常形态）即损坏，下面按无键清残留、懒种子重建。 */
  if (g) {
    ['delivery', 'credit', 'bank', 'rivals', 'customers', 'dishes', 'capital',
     'founderLife', 'history', 'worldEvents', 'valuation', 'sim2', 'kitchen',
     'crisis', 'acquire', 'franchise', 'platforms', 'member', 'brands',
     'storeops', 'databoard', 'digital', 'annual', 'governance', 'csr',
     'guide', 'pace', 'monthreport', 'region', 'scfinance', 'overseas',
     'capops', 'riskmgmt', 'groupfin', 'taxfile', 'summit', 'abtest',
     'immersion'].forEach(function (k) {
      if (g[k] !== undefined && g[k] !== null && !_saveIsObj(g[k])) {
        notePartial('domain:' + k);
      }
    });
    if (g.evlog !== undefined && g.evlog !== null && !Array.isArray(g.evlog)) {
      notePartial('domain:evlog');
    }
    if (g.decorTemplates !== undefined && g.decorTemplates !== null &&
        !Array.isArray(g.decorTemplates)) {
      notePartial('domain:decorTemplates');
    }
    if (g.hqDecor !== undefined && g.hqDecor !== null && !_saveIsObj(g.hqDecor)) {
      notePartial('domain:hqDecor');
    }
    if (g.hqDecorTemplates !== undefined && g.hqDecorTemplates !== null &&
        !Array.isArray(g.hqDecorTemplates)) {
      notePartial('domain:hqDecorTemplates');
    }
    if (g.homeDecor !== undefined && g.homeDecor !== null &&
        !_saveIsObj(g.homeDecor)) {
      notePartial('domain:homeDecor');
    }
    if (g.homeDecorTemplates !== undefined && g.homeDecorTemplates !== null &&
        !Array.isArray(g.homeDecorTemplates)) {
      notePartial('domain:homeDecorTemplates');
    }
  }
  /* ① 时钟先拨到存档天数，再种子基线：缺失域用种子值补齐。
   * 活状态 time 本身被写坏时先换回普通对象，种子才落得下去。 */
  if (!_saveIsObj(GAME.state.time)) GAME.state.time = _saveSeedTime(savedDay);
  try { GAME.state.time.day = savedDay; } catch (e) {}
  if (typeof twinSaveSync === 'function') {
    try { twinSaveSync({ day: savedDay }); } catch (e) {}
  }
  /* ② time / money / stores / inventory：整体覆盖（含未来字段）；
   * 核心域缺失/整域损坏时回种子值，绝不保留上一局（防串档），
   * twin-only 档同理；覆盖后逐项清洗封顶核心标量。 */
  var restoreCore = function (key, seed) {
    if (!_saveIsObj(GAME.state[key])) GAME.state[key] = {};
    if (g && _saveIsObj(g[key])) _saveApplyScalar(GAME.state[key], g[key]);
    else {
      _saveApplyScalar(GAME.state[key], seed);
      notePartial('core:' + key + ':seeded');
    }
  };
  restoreCore('time', _saveSeedTime(savedDay));
  if (_saveCleanTime(GAME.state.time, savedDay)) notePartial('core:time:cleaned');
  restoreCore('money', _saveSeedMoney());
  if (_saveCleanMoney(GAME.state.money, savedDay)) notePartial('core:money:cleaned');
  restoreCore('stores', _saveSeedStores());
  if (_saveCleanStores(GAME.state.stores)) notePartial('core:stores:cleaned');
  restoreCore('inventory', _saveSeedInventory());
  if (_saveCleanInventory(GAME.state.inventory)) notePartial('core:inventory:cleaned');
  /* ②a 按城市分店数（v2.4，存档 format 仍为 1）：老档没有 byCity 时按门店表
   * 重建补齐；新档自带 byCity 时也按门店表重建一次——list 是唯一事实源，
   * 快照不得过期。广州数仍走 gz，不动。核心域回种子时同样重建，
   * 快照与空表对齐。 */
  try { if (GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.rebuildByCity === 'function') GAME.mut.stores.rebuildByCity(); } catch (e) {}
  /* ②b 配送域：game 克隆整体恢复（订单 / 台账 / 统计）；骑手实时位置
   * 不存，恢复后由 delivRestore() 重建为待命，进行中的订单重新挂回骑手。
   * 旧档没有 delivery 时清残留、懒种子重建，不凭空造订单。 */
  if (g && _saveIsObj(g.delivery)) {
    try { GAME.state.delivery = _saveClone(g.delivery); if (typeof delivRestore === 'function') delivRestore(); } catch (e) { notePartial('domain:delivery:restore-threw'); try { delete GAME.state.delivery; } catch (e2) {} }
  } else { try { delete GAME.state.delivery; } catch (e) {} }
  /* ②c 企业信用域：game 克隆整体恢复（事实流水 / 纳税等级 / 公共记录）；
   * 恢复后 creditRestore() 对齐巡查基线并给 7 天读档宽限（CREDIT-SPLICE §2.2 确切代码）。
   * 旧档没有 credit 时清残留、懒种子重建，不编造历史。 */
  if (g && _saveIsObj(g.credit)) {
    try { GAME.state.credit = _saveClone(g.credit); if (typeof creditRestore === 'function') creditRestore(); } catch (e) { notePartial('domain:credit:restore-threw'); try { delete GAME.state.credit; } catch (e2) {} }
  } else { try { delete GAME.state.credit; } catch (e) {} }
  /* ②d 银行域：game 克隆整体恢复（存款 / 银行贷款 / LPR / 基本户）；
   * 无专用 restore 函数，bankStateData() 访问时逐字段补齐缺省（BANK-SPLICE §2.1 确切代码）。
   * 旧档没有 bank 时清残留、懒种子重建。 */
  if (g && _saveIsObj(g.bank)) { try { GAME.state.bank = _saveClone(g.bank); } catch (e) {} } else { try { delete GAME.state.bank; } catch (e) {} }
  /* ②e 竞争域：game 克隆整体恢复（品牌 / 对手门店 / 压力缓存 / 大事记）；
   * 恢复后 rivalSyncBIZ() 按品牌名把动态字段回写 BIZ.rivals（COMPETITION-SPLICE §C 确切代码）。
   * 旧档没有 rivals 时清残留、懒种子重建；压力缓存不调也会在下一次日推进时重算。 */
  if (g && _saveIsObj(g.rivals)) {
    try { GAME.state.rivals = _saveClone(g.rivals); if (typeof rivalSyncBIZ === 'function') rivalSyncBIZ(); } catch (e) { notePartial('domain:rivals:restore-threw'); try { delete GAME.state.rivals; } catch (e2) {} }
  } else { try { delete GAME.state.rivals; } catch (e) {} }
  /* ②f 顾客口碑域：game 克隆整体恢复（客层构成 / 口碑 / 投诉 / 会员）；
   * 无 restore 回调，custState() 访问时按缺省补齐缺失字段（CUSTOMER-SPLICE §B 确切代码）。
   * 旧档没有 customers 时清残留、懒种子重建，绝不凭空造历史投诉。 */
  if (g && _saveIsObj(g.customers)) {
    try { GAME.state.customers = _saveClone(g.customers); } catch (e) {}
  } else { try { delete GAME.state.customers; } catch (e) {} }
  /* ②g 菜品域：game 克隆整体恢复（菜品库 / 菜单 / 研发组 / 影子库存 / 台账）；
   * 恢复后 dishRestore() 走 dishState() 补齐缺失字段（DISH-SPLICE §D 确切代码）。
   * 旧档没有 dishes 时清残留、懒种子重建。 */
  if (g && _saveIsObj(g.dishes)) {
    try { GAME.state.dishes = _saveClone(g.dishes); if (typeof dishRestore === 'function') dishRestore(); } catch (e) { notePartial('domain:dishes:restore-threw'); try { delete GAME.state.dishes; } catch (e2) {} }
  } else { try { delete GAME.state.dishes; } catch (e) {} }
  /* ②h 资本市场域：game 克隆整体恢复（双账户/持仓/订单/流水/股权结构）；
   * 恢复后 capRestore() 清行情运行时缓存并按 T+1 口径重对齐可卖股数
   * （CAPITAL-SPLICE §2.1 确切代码）。旧档没有 capital 时清残留、懒种子重建，不凭空造账户流水。 */
  if (g && _saveIsObj(g.capital)) {
    try { GAME.state.capital = _saveClone(g.capital); if (typeof capRestore === 'function') capRestore(); } catch (e) { notePartial('domain:capital:restore-threw'); try { delete GAME.state.capital; } catch (e2) {} }
  } else { try { delete GAME.state.capital; } catch (e) {} }
  /* ②h2 v2.36 创始人财富与企业档案：整体恢复；旧档没有时清掉 live 残留
   * （同会话先动过再读旧档防串档，同 cross.ictrl 路子），保持懒种子。 */
  try { if (g && _saveIsObj(g.founderLife)) GAME.state.founderLife = _saveClone(g.founderLife); else delete GAME.state.founderLife; } catch (e) { notePartial('domain:founderLife:restore-threw'); try { delete GAME.state.founderLife; } catch (e2) {} }
  try { if (g && _saveIsObj(g.history)) GAME.state.history = _saveClone(g.history); else delete GAME.state.history; } catch (e) { notePartial('domain:history:restore-threw'); try { delete GAME.state.history; } catch (e2) {} }
  /* ②h3 v2.37 动态世界事件：整体恢复并对齐基线；旧档没有时清残留防串档。 */
  try { if (g && _saveIsObj(g.worldEvents)) { GAME.state.worldEvents = _saveClone(g.worldEvents); if (typeof wevRestore === 'function') wevRestore(GAME.state.worldEvents); } else delete GAME.state.worldEvents; } catch (e) { notePartial('domain:worldEvents:restore-threw'); try { delete GAME.state.worldEvents; } catch (e2) {} }
  /* ②i 估值域：game 克隆整体恢复（快照/调整/参数版本/报告/可比交易/期初表）；
   * 恢复后 valRestore() 清掉日采集累加器与去重位，避免半月数据跨档接错
   * （VALUATION-SPLICE ②-2 确切代码）。旧档没有 valuation 时清残留、懒种子重建，不凭空造快照。 */
  if (g && _saveIsObj(g.valuation)) {
    try { GAME.state.valuation = _saveClone(g.valuation); if (typeof valRestore === 'function') valRestore(); } catch (e) { notePartial('domain:valuation:restore-threw'); try { delete GAME.state.valuation; } catch (e2) {} }
  } else { try { delete GAME.state.valuation; } catch (e) {} }
  /* v4.15：旧档补足的期初现金同步进冻结的期初资产负债表——
   * 现金/资产/净资产/留存收益同增，股东投入不动（补的是留存），
   * 免得净资产滚动校验拿旧期初对新现金误报差异。只动已冻结的
   * openingBS 数字字段，形状不对就不碰。 */
  if (_saveCash415AppliedC > 0 && _saveIsObj(GAME.state.valuation) &&
      _saveIsObj(GAME.state.valuation.openingBS)) {
    var _ob = GAME.state.valuation.openingBS;
    if (_saveIsObj(_ob.bs)) {
      ['cashC', 'assetsC', 'netAssetsC'].forEach(function (k) {
        if (typeof _ob.bs[k] === 'number' && isFinite(_ob.bs[k])) {
          _ob.bs[k] += _saveCash415AppliedC;
        }
      });
    }
    if (typeof _ob.retainedC === 'number' && isFinite(_ob.retainedC)) {
      _ob.retainedC += _saveCash415AppliedC;
    }
  }
  /* ②j SIM V2 阶段 0：事件日志 Tier A 与 V2 引擎状态随 money 一并恢复
   * （ledger.js 文件头规格 2）；旧档缺失时清残留，sim2Ensure() 首次调用时懒种子接管。 */
  if (g && Array.isArray(g.evlog)) {
    /* 超长 evlog 只留最近上限内（Tier A 本是 30 天滚动），坏条目滤掉 */
    var evKept = g.evlog.filter(function (e) { return _saveIsObj(e); });
    if (evKept.length !== g.evlog.length) notePartial('evlog:cleaned');
    if (evKept.length > _SAVE_EVLOG_CAP) {
      evKept = evKept.slice(-_SAVE_EVLOG_CAP);
      notePartial('evlog:trimmed');
    }
    try { GAME.state.evlog = _saveClone(evKept); } catch (e) {}
  } else { try { delete GAME.state.evlog; } catch (e) {} }
  if (g && g.sim2 && typeof g.sim2 === 'object' && !Array.isArray(g.sim2)) {
    try { GAME.state.sim2 = _saveClone(g.sim2); } catch (e) {}
    /* v2.7 O2：恢复入口清 sim2Ensure 快路径标志——存档可能来自旧版（无 sim2
     * 时活状态的 money 已被上文原地覆盖），下次 sim2Ensure 走完整初始化补齐，
     * 不跳过修复。 */
    try { if (GAME.state.sim2) GAME.state.sim2._ensured = false; } catch (e) {}
  } else { try { delete GAME.state.sim2; } catch (e) {} }
  /* ②k v1.5 七系统 + 会员域：game 克隆整体恢复；各域恢复函数只补齐缺失字段并
   * 把日推进基线对齐到今天，不重放历史。旧档没有这些域时清残留、懒种子重建，不凭空造历史。 */
  if (g && _saveIsObj(g.kitchen)) {
    try { GAME.state.kitchen = _saveClone(g.kitchen); if (typeof kitchenRestore === 'function') kitchenRestore(); } catch (e) { notePartial('domain:kitchen:restore-threw'); try { delete GAME.state.kitchen; } catch (e2) {} }
  } else { try { delete GAME.state.kitchen; } catch (e) {} }
  if (g && _saveIsObj(g.crisis)) {
    try { GAME.state.crisis = _saveClone(g.crisis); if (typeof crisisRestore === 'function') crisisRestore(); } catch (e) { notePartial('domain:crisis:restore-threw'); try { delete GAME.state.crisis; } catch (e2) {} }
  } else { try { delete GAME.state.crisis; } catch (e) {} }
  if (g && _saveIsObj(g.acquire)) {
    try { GAME.state.acquire = _saveClone(g.acquire); if (typeof acqRestore === 'function') acqRestore(); } catch (e) { notePartial('domain:acquire:restore-threw'); try { delete GAME.state.acquire; } catch (e2) {} }
  } else { try { delete GAME.state.acquire; } catch (e) {} }
  if (g && _saveIsObj(g.franchise)) {
    try { GAME.state.franchise = _saveClone(g.franchise); if (typeof franchiseRestore === 'function') franchiseRestore(); } catch (e) { notePartial('domain:franchise:restore-threw'); try { delete GAME.state.franchise; } catch (e2) {} }
  } else { try { delete GAME.state.franchise; } catch (e) {} }
  if (g && _saveIsObj(g.platforms)) {
    try { GAME.state.platforms = _saveClone(g.platforms); if (typeof platformRestore === 'function') platformRestore(); } catch (e) { notePartial('domain:platforms:restore-threw'); try { delete GAME.state.platforms; } catch (e2) {} }
  } else { try { delete GAME.state.platforms; } catch (e) {} }
  if (g && _saveIsObj(g.member)) {
    try { GAME.state.member = _saveClone(g.member); if (typeof memberRestore === 'function') memberRestore(); } catch (e) { notePartial('domain:member:restore-threw'); try { delete GAME.state.member; } catch (e2) {} }
  } else { try { delete GAME.state.member; } catch (e) {} }
  if (g && _saveIsObj(g.brands)) {
    try { GAME.state.brands = _saveClone(g.brands); if (typeof brandRestore === 'function') brandRestore(); } catch (e) { notePartial('domain:brands:restore-threw'); try { delete GAME.state.brands; } catch (e2) {} }
  } else { try { delete GAME.state.brands; } catch (e) {} }
  if (g && _saveIsObj(g.storeops)) {
    try { GAME.state.storeops = _saveClone(g.storeops); if (typeof storeOpsRestore === 'function') storeOpsRestore(); if (typeof propRestore === 'function') propRestore(); } catch (e) { notePartial('domain:storeops:restore-threw'); try { delete GAME.state.storeops; } catch (e2) {} }
  } else { try { delete GAME.state.storeops; } catch (e) {} }
  if (g && _saveIsObj(g.databoard)) {
    try { GAME.state.databoard = _saveClone(g.databoard); if (typeof dbRestore === 'function') dbRestore(); } catch (e) { notePartial('domain:databoard:restore-threw'); try { delete GAME.state.databoard; } catch (e2) {} }
  } else { try { delete GAME.state.databoard; } catch (e) {} }
  /* v2.49 换新设备/账目汇聚/选址报告以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.digital)) {
    try { GAME.state.digital = _saveClone(g.digital); if (typeof digitalRestore === 'function') digitalRestore(); } catch (e) { notePartial('domain:digital:restore-threw'); try { delete GAME.state.digital; } catch (e2) {} }
  } else if (GAME.state && GAME.state.digital) { try { delete GAME.state.digital; } catch (e) {}
  }
  /* v2.50 年度大会/董事会监事会/公司做的好事以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.annual)) {
    try { GAME.state.annual = _saveClone(g.annual); if (typeof annualRestore === 'function') annualRestore(); } catch (e) { notePartial('domain:annual:restore-threw'); try { delete GAME.state.annual; } catch (e2) {} }
  } else if (GAME.state && GAME.state.annual) { try { delete GAME.state.annual; } catch (e) {} }
  if (g && _saveIsObj(g.governance)) {
    try { GAME.state.governance = _saveClone(g.governance); if (typeof governanceRestore === 'function') governanceRestore(); } catch (e) { notePartial('domain:governance:restore-threw'); try { delete GAME.state.governance; } catch (e2) {} }
  } else if (GAME.state && GAME.state.governance) { try { delete GAME.state.governance; } catch (e) {} }
  if (g && _saveIsObj(g.csr)) {
    try { GAME.state.csr = _saveClone(g.csr); if (typeof csrRestore === 'function') csrRestore(); } catch (e) { notePartial('domain:csr:restore-threw'); try { delete GAME.state.csr; } catch (e2) {} }
  } else if (GAME.state && GAME.state.csr) { try { delete GAME.state.csr; } catch (e) {} }
  /* v2.52 新手引导/难度节奏/月度经营分析以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.guide)) {
    try { GAME.state.guide = _saveClone(g.guide); if (typeof guideRestore === 'function') guideRestore(); } catch (e) { notePartial('domain:guide:restore-threw'); try { delete GAME.state.guide; } catch (e2) {} }
  } else if (GAME.state && GAME.state.guide) { try { delete GAME.state.guide; } catch (e) {} }
  if (g && _saveIsObj(g.pace)) {
    try { GAME.state.pace = _saveClone(g.pace); if (typeof paceRestore === 'function') paceRestore(); } catch (e) { notePartial('domain:pace:restore-threw'); try { delete GAME.state.pace; } catch (e2) {} }
  } else if (GAME.state && GAME.state.pace) { try { delete GAME.state.pace; } catch (e) {} }
  if (g && _saveIsObj(g.monthreport)) {
    try { GAME.state.monthreport = _saveClone(g.monthreport); if (typeof monthreportRestore === 'function') monthreportRestore(); } catch (e) { notePartial('domain:monthreport:restore-threw'); try { delete GAME.state.monthreport; } catch (e2) {} }
  } else if (GAME.state && GAME.state.monthreport) { try { delete GAME.state.monthreport; } catch (e) {} }
  /* v2.54 区域总部/供应链金融/品牌出海以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.region)) {
    try { GAME.state.region = _saveClone(g.region); if (typeof regionRestore === 'function') regionRestore(); } catch (e) { notePartial('domain:region:restore-threw'); try { delete GAME.state.region; } catch (e2) {} }
  } else if (GAME.state && GAME.state.region) { try { delete GAME.state.region; } catch (e) {} }
  if (g && _saveIsObj(g.scfinance)) {
    try { GAME.state.scfinance = _saveClone(g.scfinance); if (typeof scfinanceRestore === 'function') scfinanceRestore(); } catch (e) { notePartial('domain:scfinance:restore-threw'); try { delete GAME.state.scfinance; } catch (e2) {} }
  } else if (GAME.state && GAME.state.scfinance) { try { delete GAME.state.scfinance; } catch (e) {} }
  /* v2.69：金额输入草稿不进存档，读档无供应链金融键时也要回预设数，上一局草稿不串过来。 */
  if (!(g && _saveIsObj(g.scfinance))) { try { if (typeof scfResetAmountDraftUI === 'function') scfResetAmountDraftUI(); } catch (e) {} }
  if (g && _saveIsObj(g.overseas)) {
    try { GAME.state.overseas = _saveClone(g.overseas); if (typeof overseasRestore === 'function') overseasRestore(); } catch (e) { notePartial('domain:overseas:restore-threw'); try { delete GAME.state.overseas; } catch (e2) {} }
  } else if (GAME.state && GAME.state.overseas) { try { delete GAME.state.overseas; } catch (e) {} }
  /* v2.55 资本运作/风险管理以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.capops)) {
    try { GAME.state.capops = _saveClone(g.capops); if (typeof capopsRestore === 'function') capopsRestore(); } catch (e) { notePartial('domain:capops:restore-threw'); try { delete GAME.state.capops; } catch (e2) {} }
  } else if (GAME.state && GAME.state.capops) { try { delete GAME.state.capops; } catch (e) {} }
  if (g && _saveIsObj(g.riskmgmt)) {
    try { GAME.state.riskmgmt = _saveClone(g.riskmgmt); if (typeof riskmgmtRestore === 'function') riskmgmtRestore(); } catch (e) { notePartial('domain:riskmgmt:restore-threw'); try { delete GAME.state.riskmgmt; } catch (e2) {} }
  } else if (GAME.state && GAME.state.riskmgmt) { try { delete GAME.state.riskmgmt; } catch (e) {} }
  /* v2.57 集团财务以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.groupfin)) {
    try { GAME.state.groupfin = _saveClone(g.groupfin); if (typeof groupfinRestore === 'function') groupfinRestore(); } catch (e) { notePartial('domain:groupfin:restore-threw'); try { delete GAME.state.groupfin; } catch (e2) {} }
  } else if (GAME.state && GAME.state.groupfin) { try { delete GAME.state.groupfin; } catch (e) {} }
  /* v2.59 税务申报以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.taxfile)) {
    try { GAME.state.taxfile = _saveClone(g.taxfile); if (typeof taxfileRestore === 'function') taxfileRestore(); } catch (e) { notePartial('domain:taxfile:restore-threw'); try { delete GAME.state.taxfile; } catch (e2) {} }
  } else if (GAME.state && GAME.state.taxfile) { try { delete GAME.state.taxfile; } catch (e) {} }
  /* v2.60 集团战略峰会以存档为准，旧档无键清残留防串档。 */
  if (g && _saveIsObj(g.summit)) {
    try { GAME.state.summit = _saveClone(g.summit); if (typeof summitRestore === 'function') summitRestore(); } catch (e) { notePartial('domain:summit:restore-threw'); try { delete GAME.state.summit; } catch (e2) {} }
  } else if (GAME.state && GAME.state.summit) { try { delete GAME.state.summit; } catch (e) {} }
  if (g && _saveIsObj(g.abtest)) {
    try { GAME.state.abtest = _saveClone(g.abtest); if (typeof abRestore === 'function') abRestore(); } catch (e) { notePartial('domain:abtest:restore-threw'); try { delete GAME.state.abtest; } catch (e2) {} }
  } else { try { delete GAME.state.abtest; } catch (e) {} }
  /* ②k-2 v1.6 沉浸感域：game 克隆整体恢复；旧档缺失时清残留、懒种子重建，
   * 读档调 immRestore()（进行中事项改回排队、过期结算一次），format 仍为 1。 */
  if (g && _saveIsObj(g.immersion)) {
    try { GAME.state.immersion = _saveClone(g.immersion); if (typeof immRestore === 'function') immRestore(); } catch (e) { notePartial('domain:immersion:restore-threw'); try { delete GAME.state.immersion; } catch (e2) {} }
  } else { try { delete GAME.state.immersion; } catch (e) {} }
  /* ②k-3 v2.93 C1 摆法模板：此前只登记了已知键、恢复从不读——
   * 新会话读档模板丢失，同会话读旧档上一局模板串档。以存档为
   * 准：有数组清洗后恢复（封顶 12 套），无键/整键写坏清残留
   * 懒重建（装修页打开时自建空表），format 仍为 1。 */
  if (g && Array.isArray(g.decorTemplates)) {
    try {
      var tplKept = _saveCleanDecorTemplates(g.decorTemplates);
      GAME.state.decorTemplates = _saveClone(tplKept);
      if (_saveDecorTemplatesChanged(g.decorTemplates, tplKept)) notePartial('domain:decorTemplates:cleaned');
    } catch (e) { notePartial('domain:decorTemplates:restore-threw'); try { delete GAME.state.decorTemplates; } catch (e2) {} }
  } else { try { delete GAME.state.decorTemplates; } catch (e) {} }
  /* v3.06 总部装修摆法与模板：以存档为准，有则清洗后恢复，
   * 无键/整键写坏清残留（没应用过的总部照开局样子办公，
   * 舒适系数恒 1），format 仍为 1。 */
  if (g && _saveIsObj(g.hqDecor)) {
    try {
      var hqKept = _saveCleanHqDecor(g.hqDecor);
      if (hqKept) {
        GAME.state.hqDecor = _saveClone(hqKept);
        if (JSON.stringify(g.hqDecor) !== JSON.stringify(hqKept)) {
          notePartial('domain:hqDecor:cleaned');
        }
        if (typeof hqDecorEnsure === 'function') hqDecorEnsure();
      } else {
        delete GAME.state.hqDecor;
        notePartial('domain:hqDecor:cleaned');
      }
    } catch (e) { notePartial('domain:hqDecor:restore-threw'); try { delete GAME.state.hqDecor; } catch (e2) {} }
  } else { try { delete GAME.state.hqDecor; } catch (e) {} }
  if (g && Array.isArray(g.hqDecorTemplates)) {
    try {
      var hqTplKept = _saveCleanHqDecorTemplates(g.hqDecorTemplates);
      GAME.state.hqDecorTemplates = _saveClone(hqTplKept);
      if (_saveDecorTemplatesChanged(g.hqDecorTemplates, hqTplKept)) {
        notePartial('domain:hqDecorTemplates:cleaned');
      }
    } catch (e) { notePartial('domain:hqDecorTemplates:restore-threw'); try { delete GAME.state.hqDecorTemplates; } catch (e2) {} }
  } else { try { delete GAME.state.hqDecorTemplates; } catch (e) {} }
  /* v3.08 创始人房产装修摆法与模板：按资产 id 分开存，以存档
   * 为准，有则清洗后恢复，无键/整键写坏清残留（没应用过的
   * 房子照原样住，生活品质分不动），format 仍为 1。 */
  if (g && _saveIsObj(g.homeDecor)) {
    try {
      var homeKept = _saveCleanHomeDecor(g.homeDecor);
      if (homeKept) {
        GAME.state.homeDecor = _saveClone(homeKept);
        if (JSON.stringify(g.homeDecor) !== JSON.stringify(homeKept)) {
          notePartial('domain:homeDecor:cleaned');
        }
        if (typeof homeDecorEnsure === 'function') homeDecorEnsure();
      } else {
        delete GAME.state.homeDecor;
        notePartial('domain:homeDecor:cleaned');
      }
    } catch (e) { notePartial('domain:homeDecor:restore-threw'); try { delete GAME.state.homeDecor; } catch (e2) {} }
  } else { try { delete GAME.state.homeDecor; } catch (e) {} }
  if (g && Array.isArray(g.homeDecorTemplates)) {
    try {
      var homeTplKept = _saveCleanHomeDecorTemplates(g.homeDecorTemplates);
      GAME.state.homeDecorTemplates = _saveClone(homeTplKept);
      if (_saveDecorTemplatesChanged(g.homeDecorTemplates, homeTplKept)) {
        notePartial('domain:homeDecorTemplates:cleaned');
      }
    } catch (e) { notePartial('domain:homeDecorTemplates:restore-threw'); try { delete GAME.state.homeDecorTemplates; } catch (e2) {} }
  } else { try { delete GAME.state.homeDecorTemplates; } catch (e) {} }
  /* ③ 企业 7 域：优先 payload.twin，缺失/损坏时从 game 现场拼 twin 形。 */
  var tw = _saveIsObj(payload.twin) ? payload.twin : null;
  var twinOk = false;
  if (tw && typeof _twTwinValid === 'function') {
    try { twinOk = _twTwinValid(tw); } catch (e) { twinOk = false; }
  } else if (tw) {
    twinOk = true;
  }
  if (!twinOk) {
    tw = _saveTwinFromGame(g);
    notePartial('twin-fallback');
  }
  var r = { ok: true, seeded: false, reason: 'restored from twin snapshot' };
  if (typeof twinSaveRestore === 'function') {
    try {
      r = twinSaveRestore({ day: savedDay, twin: tw });
    } catch (e) {
      r = { ok: false, seeded: false, reason: 'twin restore threw' };
    }
    if (!r.ok) return r;
  } else {
    /* twinsave.js 未加载的兜底：企业域直接经代理写回，PLANS 原地替换，
     * 部门增量合并；dyn 挂回只在 _twRestorePlanDyn 可用时做。 */
    try {
      if (typeof EMP !== 'undefined') EMP = _saveClone(tw.employees.list);
      if (typeof XFLOWS !== 'undefined') XFLOWS = _saveClone(tw.employees.flows || []);
      if (typeof APPR !== 'undefined') APPR = _saveClone(tw.approvals);
      if (typeof BUDGET_HELD !== 'undefined') BUDGET_HELD = _saveClone(tw.held);
      if (typeof XPROJ2 !== 'undefined') XPROJ2 = _saveClone(tw.projects);
      if (typeof XPROJ !== 'undefined') XPROJ = _saveClone(tw.cross.proj);
      if (typeof XMEET !== 'undefined') XMEET = _saveClone(tw.cross.meet);
      if (typeof XREG !== 'undefined') XREG = _saveClone(tw.cross.reg);
      if (typeof XARCH !== 'undefined') XARCH = _saveClone(tw.cross.arch);
      if (typeof XTASK !== 'undefined') XTASK = _saveClone(tw.cross.task);
      if (typeof XWARN !== 'undefined') XWARN = _saveClone(tw.cross.warn);
      if (typeof LIFE !== 'undefined') LIFE = _saveClone(tw.eco);
      if (typeof PLANS !== 'undefined' && Array.isArray(PLANS)) {
        var pls = _saveClone(tw.plans);
        PLANS.length = 0;
        pls.forEach(function (p) { PLANS.push(p); });
        if (typeof _twRestorePlanDyn === 'function') { try { _twRestorePlanDyn(PLANS); } catch (e) {} }
      }
      if (typeof DEPTS !== 'undefined' && Array.isArray(DEPTS)) {
        tw.depts.forEach(function (sd) {
          var d = null;
          for (var i = 0; i < DEPTS.length; i++) { if (DEPTS[i].id === sd.id) { d = DEPTS[i]; break; } }
          if (!d) return;
          if (Number.isFinite(sd.hc)) d.hc = sd.hc;
          if (Number.isFinite(sd.cap)) d.cap = sd.cap;
          if (Number.isFinite(sd.budget)) d.budget = sd.budget;
          if (Number.isFinite(sd.used)) d.used = sd.used;
          if (typeof sd.lead === 'string') d.lead = sd.lead;
          d._x = null;
        });
      }
    } catch (e) {
      return { ok: false, seeded: false, reason: 'direct enterprise restore threw' };
    }
  }
  /* ③b 经营贷台账：game.money.loans 已在第 ② 步整体覆盖；若旧档
   * game.money 里没有 loans 数组，则用 twin 快照显式带的 tw.loans 补；
   * 两者都没有（旧档）时台账为空，符合预期，不凭空造一笔贷款。 */
  var gameLoans = (g && _saveIsObj(g.money) && Array.isArray(g.money.loans)) ? g.money.loans : null;
  if (!gameLoans && Array.isArray(tw.loans)) {
    try { GAME.state.money.loans = _saveClone(tw.loans); } catch (e) {}
  }
  if (!Array.isArray(GAME.state.money.loans)) {
    try { GAME.state.money.loans = []; } catch (e) {}
  }
  /* ④ 新键兜底：game 克隆里 twin 不知道的企业域顶层键补写回去。 */
  if (g) {
    _saveOverlayNewKeys(GAME.state.employees, g.employees);
    _saveOverlayNewKeys(GAME.state.approvals, g.approvals);
    _saveOverlayNewKeys(GAME.state.projects, g.projects);
    _saveOverlayNewKeys(GAME.state.cross, g.cross);
    _saveOverlayNewKeys(GAME.state.eco, g.eco);
  }
  /* 已知子域一律以存档为准（培训/人才深耕/人力/组织/战略组合/
   * 内控/法务/质安/街区天气）：有键覆盖、无键清残留，
   * 同会话先玩一局再读旧档不串档。 */
  _saveForceSubkey(GAME.state.employees, g && g.employees, 'training');
  _saveForceSubkey(GAME.state.employees, g && g.employees, 'talentDeep');
  _saveForceSubkey(GAME.state.employees, g && g.employees, 'hrV249');
  _saveForceSubkey(GAME.state.employees, g && g.employees, 'org');
  _saveForceSubkey(GAME.state.projects, g && g.projects, 'strategy');
  /* v3.25 B 组补接线：内控/法务/质安/街区巡查四格的 Restore
   * 此前漏登记，只强制覆盖不清洗，毒档坏形状原样进活状态。 */
  try { if (typeof ictrlRestore === 'function') ictrlRestore(g && g.cross ? _saveClone(g.cross.ictrl) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'ictrl'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof lawRestore === 'function') lawRestore(g && g.cross ? _saveClone(g.cross.law) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'law'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof qaRestore === 'function') qaRestore(g && g.cross ? _saveClone(g.cross.qa) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'qa'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof opsPatrolRestore === 'function') opsPatrolRestore(g && g.cross ? _saveClone(g.cross.opsPatrol) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'opsPatrol'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v2.48 组织深化状态以存档为准强制覆盖，旧档无键清残留防串档。 */
  try { if (typeof org248Restore === 'function') org248Restore(g && g.cross ? _saveClone(g.cross.org248) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'org248'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.18 卫星厨房台账以存档为准强制覆盖，旧档无键清残留防串档，坏数据读时清洗。 */
  try { if (typeof satKitchenRestore === 'function') satKitchenRestore(g && g.cross ? _saveClone(g.cross.satKitchen) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'satKitchen'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.20 审计与客服台账以存档为准强制覆盖，旧档无键清残留防串档，坏数据读时清洗。 */
  try { if (typeof auditOpsRestore === 'function') auditOpsRestore(g && g.cross ? _saveClone(g.cross.auditops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'auditops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof csOpsRestore === 'function') csOpsRestore(g && g.cross ? _saveClone(g.cross.csops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'csops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.25 B 组补接线：筹开台账（v3.12）与信息技术台账（v3.16）
   * 的 Restore 此前漏登记进恢复清单——同会话读旧档上一局残留
   * 串档（筹开租金/空转费、信息技术单子照旧结算），读带这两格
   * 的档又因 overlay 只补新键而留旧账、毒数据不清洗。 */
  try { if (typeof expPrepRestore === 'function') expPrepRestore(g && g.cross ? _saveClone(g.cross.expPrep) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'expPrep'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof itOpsRestore === 'function') itOpsRestore(g && g.cross ? _saveClone(g.cross.itops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'itops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.22 提成租约/雇主责任险/社群团购台账以存档为准强制覆盖，旧档无键清残留防串档。 */
  try { if (typeof rentOpsRestore === 'function') rentOpsRestore(g && g.cross ? _saveClone(g.cross.rentops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'rentops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof insureOpsRestore === 'function') insureOpsRestore(g && g.cross ? _saveClone(g.cross.insureops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'insureops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof groupbuyOpsRestore === 'function') groupbuyOpsRestore(g && g.cross ? _saveClone(g.cross.groupbuyops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'groupbuyops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.23 临期食材/高峰支援台账以存档为准强制覆盖，旧档无键清残留防串档。 */
  try { if (typeof expiryOpsRestore === 'function') expiryOpsRestore(g && g.cross ? _saveClone(g.cross.expiryops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'expiryops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof peakOpsRestore === 'function') peakOpsRestore(g && g.cross ? _saveClone(g.cross.peakops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'peakops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.24 设备维保/宴会预订台账以存档为准强制覆盖，旧档无键清残留防串档。 */
  try { if (typeof equipOpsRestore === 'function') equipOpsRestore(g && g.cross ? _saveClone(g.cross.equipops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'equipops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof banquetOpsRestore === 'function') banquetOpsRestore(g && g.cross ? _saveClone(g.cross.banquetops) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'banquetops'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.33 B 组补登记：等位安抚台账（v3.25）此前漏登记恢复清单，
   * 同会话读旧档残留串档、读新档旧账不被覆盖、毒档不清洗。 */
  try { if (typeof queueCareRestore === 'function') queueCareRestore(g && g.cross ? _saveClone(g.cross.queuecare325) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'queuecare325'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof popOpsRestore === 'function') popOpsRestore(g && g.cross ? _saveClone(g.cross.popops326) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'popops326'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof patrolRestore === 'function') patrolRestore(g && g.cross ? _saveClone(g.cross.patrol326) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'patrol326'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.27 宏观形势台账以存档为准强制覆盖，旧档无键清残留防串档
   * （旧档第一次接上从平常水平起步、系数恒 1，不跳账）。 */
  try { if (typeof macroOpsRestore === 'function') macroOpsRestore(g && g.cross ? _saveClone(g.cross.macroops327) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'macroops327'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof bankBsRestore === 'function') bankBsRestore(g && g.cross ? _saveClone(g.cross.bankbs328) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'bankbs328'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orgAlignRestore === 'function') orgAlignRestore(g && g.cross ? _saveClone(g.cross.orgalign328) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgalign328'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof storeOrderRestore === 'function') storeOrderRestore(g && g.cross ? _saveClone(g.cross.storeorder328) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'storeorder328'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.30 营销活动账/结伴下馆子/高管团队以存档为准强制覆盖，
   * 旧档无键清残留防串档，坏数据读时清洗。 */
  try { if (typeof mktLedgerRestore === 'function') mktLedgerRestore(g && g.cross ? _saveClone(g.cross.mktledger330) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'mktledger330'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof popSocialRestore === 'function') popSocialRestore(g && g.cross ? _saveClone(g.cross.popsocial330) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'popsocial330'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orgExecRestore === 'function') orgExecRestore(g && g.cross ? _saveClone(g.cross.orgexec330) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgexec330'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.31 三表融资/厨房队列/同业持仓以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof fin3Restore === 'function') fin3Restore(g && g.cross ? _saveClone(g.cross.fin331) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'fin331'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof kitchen331Restore === 'function') kitchen331Restore(g && g.cross ? _saveClone(g.cross.kitchen331) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'kitchen331'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof sectorInvRestore === 'function') sectorInvRestore(g && g.cross ? _saveClone(g.cross.sectorinv331) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'sectorinv331'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.32 周边人流/招客四步/区域三级以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof popFlowRestore === 'function') popFlowRestore(g && g.cross ? _saveClone(g.cross.popflow332) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'popflow332'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof mktFunnelRestore === 'function') mktFunnelRestore(g && g.cross ? _saveClone(g.cross.mktfunnel332) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'mktfunnel332'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orgRegionRestore === 'function') orgRegionRestore(g && g.cross ? _saveClone(g.cross.orgregion332) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgregion332'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.34 盘口挂单/优惠券/逐单备料以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof orderBookRestore === 'function') orderBookRestore(g && g.cross ? _saveClone(g.cross.orderbook334) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orderbook334'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof couponRestore === 'function') couponRestore(g && g.cross ? _saveClone(g.cross.coupon334) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'coupon334'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orderInvRestore === 'function') orderInvRestore(g && g.cross ? _saveClone(g.cross.orderinv334) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orderinv334'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.35 基金机构/街坊册/总部编制以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof fundRestore === 'function') fundRestore(g && g.cross ? _saveClone(g.cross.fund335) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'fund335'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof popNearRestore === 'function') popNearRestore(g && g.cross ? _saveClone(g.cross.popnear335) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'popnear335'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orgStaffRestore === 'function') orgStaffRestore(g && g.cross ? _saveClone(g.cross.orgstaff335) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgstaff335'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.36 举牌收购/会员深化/逐单评价以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof takeoverRestore === 'function') takeoverRestore(g && g.cross ? _saveClone(g.cross.takeover336) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'takeover336'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof memberDeep336Restore === 'function') memberDeep336Restore(g && g.cross ? _saveClone(g.cross.memberdeep336) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'memberdeep336'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orderReview336Restore === 'function') orderReview336Restore(g && g.cross ? _saveClone(g.cross.orderreview336) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orderreview336'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.38 组织管理页/融资融券监管/竞品舆情以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof orgPageRestore === 'function') orgPageRestore(g && g.cross ? _saveClone(g.cross.orgpage338) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgpage338'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof marginRestore === 'function') marginRestore(g && g.cross ? _saveClone(g.cross.margin338) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'margin338'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof rivalSent338Restore === 'function') rivalSent338Restore(g && g.cross ? _saveClone(g.cross.rivalsent338) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'rivalsent338'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.39 组织动态调整/门店设备食安/创始人一屏总览以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof orgDynRestore === 'function') orgDynRestore(g && g.cross ? _saveClone(g.cross.orgdyn339) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgdyn339'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof equipSafe339Restore === 'function') equipSafe339Restore(g && g.cross ? _saveClone(g.cross.equipsafe339) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'equipsafe339'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof founderViewRestore === 'function') founderViewRestore(g && g.cross ? _saveClone(g.cross.founderview339) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'founderview339'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.40 组织玩法闭环/并购整合商誉/区域门店营销预算以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof orgLoopRestore === 'function') orgLoopRestore(g && g.cross ? _saveClone(g.cross.orgloop340) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgloop340'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof maIntegRestore === 'function') maIntegRestore(g && g.cross ? _saveClone(g.cross.mainteg340) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'mainteg340'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof mktRegionRestore === 'function') mktRegionRestore(g && g.cross ? _saveClone(g.cross.mktregion340) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'mktregion340'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.42 门店配送时效/街坊出行路线/集团钱账一屏以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof delivery342Restore === 'function') delivery342Restore(g && g.cross ? _saveClone(g.cross.delivery342) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'delivery342'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof popRoute342Restore === 'function') popRoute342Restore(g && g.cross ? _saveClone(g.cross.poproute342) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'poproute342'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof finLedger342Restore === 'function') finLedger342Restore(g && g.cross ? _saveClone(g.cross.finledger342) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'finledger342'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.43 部门协调与人才梯队/市场研究与增长看法/门店收银结算以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof orgPeopleRestore === 'function') orgPeopleRestore(g && g.cross ? _saveClone(g.cross.orgpeople343) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgpeople343'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof mktExpect343Restore === 'function') mktExpect343Restore(g && g.cross ? _saveClone(g.cross.mktexpect343) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'mktexpect343'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof storeCheckout343Restore === 'function') storeCheckout343Restore(g && g.cross ? _saveClone(g.cross.storecheckout343) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'storecheckout343'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.44 街坊生活圈/门店班组岗位/品牌声量与口碑以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof popLife344Restore === 'function') popLife344Restore(g && g.cross ? _saveClone(g.cross.poplife344) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'poplife344'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof storeCrew344Restore === 'function') storeCrew344Restore(g && g.cross ? _saveClone(g.cross.storecrew344) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'storecrew344'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof brand344Restore === 'function') brand344Restore(g && g.cross ? _saveClone(g.cross.brand344) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'brand344'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.46 地图建筑入口/汇报协作以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof scene3d346Restore === 'function') scene3d346Restore(g && g.cross ? _saveClone(g.cross.scene3d346) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'scene3d346'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orgReportRestore === 'function') orgReportRestore(g && g.cross ? _saveClone(g.cross.orgreport346) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orgreport346'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.47 委托经营分工以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof delegate347Restore === 'function') delegate347Restore(g && g.cross ? _saveClone(g.cross.delegate347) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'delegate347'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.48 名下房产出租买卖以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof property348Restore === 'function') property348Restore(g && g.cross ? _saveClone(g.cross.property348) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'property348'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.50 社交台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof social350Restore === 'function') social350Restore(g && g.cross ? _saveClone(g.cross.social350) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'social350'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.51 公共场所社交台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof social351Restore === 'function') social351Restore(g && g.cross ? _saveClone(g.cross.social351) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'social351'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.52 政府监管案件台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof gov352Restore === 'function') gov352Restore(g && g.cross ? _saveClone(g.cross.gov352) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'gov352'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.54 门店公共事业三表账簿以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof utility354Restore === 'function') utility354Restore(g && g.cross ? _saveClone(g.cross.utility354) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'utility354'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.55 个人月度账单历史以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof personal355Restore === 'function') personal355Restore(g && g.cross ? _saveClone(g.cross.personal355) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'personal355'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.56 门店采购单与恋爱台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof supply356Restore === 'function') supply356Restore(g && g.cross ? _saveClone(g.cross.supply356) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'supply356'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof romance356Restore === 'function') romance356Restore(g && g.cross ? _saveClone(g.cross.romance356) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'romance356'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.58 门店库存损耗台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof inv358Restore === 'function') inv358Restore(g && g.cross ? _saveClone(g.cross.inv358) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'inv358'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.59 设备资产与房车台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof equip359Restore === 'function') equip359Restore(g && g.cross ? _saveClone(g.cross.equip359) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'equip359'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof personal359Restore === 'function') personal359Restore(g && g.cross ? _saveClone(g.cross.personal359) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'personal359'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.60 合规风险台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof compliance360Restore === 'function') compliance360Restore(g && g.cross ? _saveClone(g.cross.compliance360) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'compliance360'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof causal360Restore === 'function') causal360Restore(g && g.cross ? _saveClone(g.cross.causal360) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'causal360'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof employee362Restore === 'function') employee362Restore(g && g.cross ? _saveClone(g.cross.employee362) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'employee362'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof causal362Restore === 'function') causal362Restore(g && g.cross ? _saveClone(g.cross.causal362) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'causal362'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof funds363Restore === 'function') funds363Restore(g && g.cross ? _saveClone(g.cross.funds363) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'funds363'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof tax363Restore === 'function') tax363Restore(g && g.cross ? _saveClone(g.cross.tax363) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'tax363'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof causal363Restore === 'function') causal363Restore(g && g.cross ? _saveClone(g.cross.causal363) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'causal363'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.64 市监/扩张因果/成家台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof reg364Restore === 'function') reg364Restore(g && g.cross ? _saveClone(g.cross.reg364) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'reg364'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof causal364Restore === 'function') causal364Restore(g && g.cross ? _saveClone(g.cross.causal364) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'causal364'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof marry364Restore === 'function') marry364Restore(g && g.cross ? _saveClone(g.cross.marry364) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'marry364'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.66 建设因果/市监巡查台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof causal366Restore === 'function') causal366Restore(g && g.cross ? _saveClone(g.cross.causal366) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'causal366'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof reg366Restore === 'function') reg366Restore(g && g.cross ? _saveClone(g.cross.reg366) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'reg366'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.67 食安因果/申报对账/一起过日子台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof causal367Restore === 'function') causal367Restore(g && g.cross ? _saveClone(g.cross.causal367) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'causal367'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof tax367Restore === 'function') tax367Restore(g && g.cross ? _saveClone(g.cross.tax367) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'tax367'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof family367Restore === 'function') family367Restore(g && g.cross ? _saveClone(g.cross.family367) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'family367'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.69 街坊日子/活动复盘/财富中心台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof residents368Restore === 'function') residents368Restore(g && g.cross ? _saveClone(g.cross.residents368) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'residents368'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof marketing368Restore === 'function') marketing368Restore(g && g.cross ? _saveClone(g.cross.marketing368) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'marketing368'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof wealth368Restore === 'function') wealth368Restore(g && g.cross ? _saveClone(g.cross.wealth368) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'wealth368'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.70 部门办事进度台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof org370Restore === 'function') org370Restore(g && g.cross ? _saveClone(g.cross.org370) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'org370'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.71 钱够不够周转/哪家店最忙不过来台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof fin371Restore === 'function') fin371Restore(g && g.cross ? _saveClone(g.cross.fin371) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'fin371'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof store371Restore === 'function') store371Restore(g && g.cross ? _saveClone(g.cross.store371) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'store371'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.72 街坊口味/个人钱往哪放台账以存档为准强制覆盖，旧档无键清残留。 */
  try { if (typeof res372Restore === 'function') res372Restore(g && g.cross ? _saveClone(g.cross.res372) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'res372'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof wealth372Restore === 'function') wealth372Restore(g && g.cross ? _saveClone(g.cross.wealth372) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'wealth372'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof supply374Restore === 'function') supply374Restore(g && g.cross ? _saveClone(g.cross.supply374) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'supply374'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof member375Restore === 'function') member375Restore(g && g.cross ? _saveClone(g.cross.member375) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'member375'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof org375Restore === 'function') org375Restore(g && g.cross ? _saveClone(g.cross.org375) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'org375'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof delivery376Restore === 'function') delivery376Restore(g && g.cross ? _saveClone(g.cross.delivery376) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'delivery376'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof dish376Restore === 'function') dish376Restore(g && g.cross ? _saveClone(g.cross.dish376) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'dish376'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof people378Restore === 'function') people378Restore(g && g.cross ? _saveClone(g.cross.people378) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'people378'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof credit378Restore === 'function') credit378Restore(g && g.cross ? _saveClone(g.cross.credit378) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'credit378'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof rent379Restore === 'function') rent379Restore(g && g.cross ? _saveClone(g.cross.rent379) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'rent379'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof cannibal379Restore === 'function') cannibal379Restore(g && g.cross ? _saveClone(g.cross.cannibal379) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'cannibal379'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof price380Restore === 'function') price380Restore(g && g.cross ? _saveClone(g.cross.price380) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'price380'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof delivery380Restore === 'function') delivery380Restore(g && g.cross ? _saveClone(g.cross.delivery380) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'delivery380'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof ingredient380Restore === 'function') ingredient380Restore(g && g.cross ? _saveClone(g.cross.ingredient380) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'ingredient380'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof supplier382Restore === 'function') supplier382Restore(g && g.cross ? _saveClone(g.cross.supplier382) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'supplier382'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof member382Restore === 'function') member382Restore(g && g.cross ? _saveClone(g.cross.member382) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'member382'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof ingredient382Restore === 'function') ingredient382Restore(g && g.cross ? _saveClone(g.cross.ingredient382) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'ingredient382'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain383aRestore === 'function') chain383aRestore(g && g.cross ? _saveClone(g.cross.chain383a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain383a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain383bRestore === 'function') chain383bRestore(g && g.cross ? _saveClone(g.cross.chain383b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain383b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  /* v3.85 深查：chain384a/b 此前漏登记恢复清单与深裁豁免白名单，
   * 读档不清洗、两万假记录能挤掉真记录；照 chain383 同法登记。 */
  try { if (typeof chain384aRestore === 'function') chain384aRestore(g && g.cross ? _saveClone(g.cross.chain384a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain384a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain384bRestore === 'function') chain384bRestore(g && g.cross ? _saveClone(g.cross.chain384b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain384b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain386aRestore === 'function') chain386aRestore(g && g.cross ? _saveClone(g.cross.chain386a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain386a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain386bRestore === 'function') chain386bRestore(g && g.cross ? _saveClone(g.cross.chain386b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain386b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain387aRestore === 'function') chain387aRestore(g && g.cross ? _saveClone(g.cross.chain387a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain387a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain387bRestore === 'function') chain387bRestore(g && g.cross ? _saveClone(g.cross.chain387b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain387b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain388aRestore === 'function') chain388aRestore(g && g.cross ? _saveClone(g.cross.chain388a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain388a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain388bRestore === 'function') chain388bRestore(g && g.cross ? _saveClone(g.cross.chain388b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain388b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain390aRestore === 'function') chain390aRestore(g && g.cross ? _saveClone(g.cross.chain390a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain390a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain390bRestore === 'function') chain390bRestore(g && g.cross ? _saveClone(g.cross.chain390b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain390b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain391aRestore === 'function') chain391aRestore(g && g.cross ? _saveClone(g.cross.chain391a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain391a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain391bRestore === 'function') chain391bRestore(g && g.cross ? _saveClone(g.cross.chain391b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain391b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain392aRestore === 'function') chain392aRestore(g && g.cross ? _saveClone(g.cross.chain392a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain392a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain392bRestore === 'function') chain392bRestore(g && g.cross ? _saveClone(g.cross.chain392b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain392b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain394aRestore === 'function') chain394aRestore(g && g.cross ? _saveClone(g.cross.chain394a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain394a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain394bRestore === 'function') chain394bRestore(g && g.cross ? _saveClone(g.cross.chain394b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain394b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain395aRestore === 'function') chain395aRestore(g && g.cross ? _saveClone(g.cross.chain395a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain395a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain395bRestore === 'function') chain395bRestore(g && g.cross ? _saveClone(g.cross.chain395b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain395b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain396aRestore === 'function') chain396aRestore(g && g.cross ? _saveClone(g.cross.chain396a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain396a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain396bRestore === 'function') chain396bRestore(g && g.cross ? _saveClone(g.cross.chain396b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain396b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain398aRestore === 'function') chain398aRestore(g && g.cross ? _saveClone(g.cross.chain398a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain398a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain398bRestore === 'function') chain398bRestore(g && g.cross ? _saveClone(g.cross.chain398b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain398b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain399aRestore === 'function') chain399aRestore(g && g.cross ? _saveClone(g.cross.chain399a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain399a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain399bRestore === 'function') chain399bRestore(g && g.cross ? _saveClone(g.cross.chain399b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain399b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain400aRestore === 'function') chain400aRestore(g && g.cross ? _saveClone(g.cross.chain400a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain400a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain400bRestore === 'function') chain400bRestore(g && g.cross ? _saveClone(g.cross.chain400b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain400b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain402aRestore === 'function') chain402aRestore(g && g.cross ? _saveClone(g.cross.chain402a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain402a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain402bRestore === 'function') chain402bRestore(g && g.cross ? _saveClone(g.cross.chain402b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain402b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain403aRestore === 'function') chain403aRestore(g && g.cross ? _saveClone(g.cross.chain403a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain403a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain403bRestore === 'function') chain403bRestore(g && g.cross ? _saveClone(g.cross.chain403b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain403b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain404aRestore === 'function') chain404aRestore(g && g.cross ? _saveClone(g.cross.chain404a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain404a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain404bRestore === 'function') chain404bRestore(g && g.cross ? _saveClone(g.cross.chain404b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain404b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain406aRestore === 'function') chain406aRestore(g && g.cross ? _saveClone(g.cross.chain406a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain406a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain406bRestore === 'function') chain406bRestore(g && g.cross ? _saveClone(g.cross.chain406b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain406b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain407aRestore === 'function') chain407aRestore(g && g.cross ? _saveClone(g.cross.chain407a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain407a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain407bRestore === 'function') chain407bRestore(g && g.cross ? _saveClone(g.cross.chain407b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain407b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain408aRestore === 'function') chain408aRestore(g && g.cross ? _saveClone(g.cross.chain408a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain408a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain408bRestore === 'function') chain408bRestore(g && g.cross ? _saveClone(g.cross.chain408b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain408b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain410aRestore === 'function') chain410aRestore(g && g.cross ? _saveClone(g.cross.chain410a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain410a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain410bRestore === 'function') chain410bRestore(g && g.cross ? _saveClone(g.cross.chain410b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain410b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain411aRestore === 'function') chain411aRestore(g && g.cross ? _saveClone(g.cross.chain411a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain411a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain411bRestore === 'function') chain411bRestore(g && g.cross ? _saveClone(g.cross.chain411b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain411b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain412aRestore === 'function') chain412aRestore(g && g.cross ? _saveClone(g.cross.chain412a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain412a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain412bRestore === 'function') chain412bRestore(g && g.cross ? _saveClone(g.cross.chain412b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain412b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain414aRestore === 'function') chain414aRestore(g && g.cross ? _saveClone(g.cross.chain414a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain414a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain414bRestore === 'function') chain414bRestore(g && g.cross ? _saveClone(g.cross.chain414b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain414b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain415aRestore === 'function') chain415aRestore(g && g.cross ? _saveClone(g.cross.chain415a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain415a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain415bRestore === 'function') chain415bRestore(g && g.cross ? _saveClone(g.cross.chain415b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain415b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain416aRestore === 'function') chain416aRestore(g && g.cross ? _saveClone(g.cross.chain416a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain416a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain416bRestore === 'function') chain416bRestore(g && g.cross ? _saveClone(g.cross.chain416b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain416b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain418aRestore === 'function') chain418aRestore(g && g.cross ? _saveClone(g.cross.chain418a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain418a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain418bRestore === 'function') chain418bRestore(g && g.cross ? _saveClone(g.cross.chain418b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain418b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain419aRestore === 'function') chain419aRestore(g && g.cross ? _saveClone(g.cross.chain419a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain419a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain419bRestore === 'function') chain419bRestore(g && g.cross ? _saveClone(g.cross.chain419b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain419b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain420aRestore === 'function') chain420aRestore(g && g.cross ? _saveClone(g.cross.chain420a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain420a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain420bRestore === 'function') chain420bRestore(g && g.cross ? _saveClone(g.cross.chain420b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain420b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain422aRestore === 'function') chain422aRestore(g && g.cross ? _saveClone(g.cross.chain422a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain422a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain422bRestore === 'function') chain422bRestore(g && g.cross ? _saveClone(g.cross.chain422b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain422b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain423aRestore === 'function') chain423aRestore(g && g.cross ? _saveClone(g.cross.chain423a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain423a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain423bRestore === 'function') chain423bRestore(g && g.cross ? _saveClone(g.cross.chain423b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain423b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain424aRestore === 'function') chain424aRestore(g && g.cross ? _saveClone(g.cross.chain424a) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain424a'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain424bRestore === 'function') chain424bRestore(g && g.cross ? _saveClone(g.cross.chain424b) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain424b'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof supply426Restore === 'function') supply426Restore(g && g.cross ? _saveClone(g.cross.supply426) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'supply426'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain426Restore === 'function') chain426Restore(g && g.cross ? _saveClone(g.cross.chain426) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain426'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof rival427Restore === 'function') rival427Restore(g && g.cross ? _saveClone(g.cross.rival427) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'rival427'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain427Restore === 'function') chain427Restore(g && g.cross ? _saveClone(g.cross.chain427) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain427'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof offshore428Restore === 'function') offshore428Restore(g && g.cross ? _saveClone(g.cross.offshore428) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'offshore428'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain428Restore === 'function') chain428Restore(g && g.cross ? _saveClone(g.cross.chain428) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain428'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof dual430Restore === 'function') dual430Restore(g && g.cross ? _saveClone(g.cross.dual430) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'dual430'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain430Restore === 'function') chain430Restore(g && g.cross ? _saveClone(g.cross.chain430) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain430'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof kitchen431Restore === 'function') kitchen431Restore(g && g.cross ? _saveClone(g.cross.kitchen431) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'kitchen431'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain431Restore === 'function') chain431Restore(g && g.cross ? _saveClone(g.cross.chain431) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain431'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof orderbook432Restore === 'function') orderbook432Restore(g && g.cross ? _saveClone(g.cross.orderbook432) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'orderbook432'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain432Restore === 'function') chain432Restore(g && g.cross ? _saveClone(g.cross.chain432) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain432'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof hq434Restore === 'function') hq434Restore(g && g.cross ? _saveClone(g.cross.hq434) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'hq434'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain434Restore === 'function') chain434Restore(g && g.cross ? _saveClone(g.cross.chain434) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain434'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof trace435Restore === 'function') trace435Restore(g && g.cross ? _saveClone(g.cross.trace435) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'trace435'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain435Restore === 'function') chain435Restore(g && g.cross ? _saveClone(g.cross.chain435) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain435'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof batch436Restore === 'function') batch436Restore(g && g.cross ? _saveClone(g.cross.batch436) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'batch436'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain436Restore === 'function') chain436Restore(g && g.cross ? _saveClone(g.cross.chain436) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain436'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof labor438Restore === 'function') labor438Restore(g && g.cross ? _saveClone(g.cross.labor438) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'labor438'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain438Restore === 'function') chain438Restore(g && g.cross ? _saveClone(g.cross.chain438) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain438'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof investors439Restore === 'function') investors439Restore(g && g.cross ? _saveClone(g.cross.investors439) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'investors439'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain439Restore === 'function') chain439Restore(g && g.cross ? _saveClone(g.cross.chain439) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain439'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof meeting440Restore === 'function') meeting440Restore(g && g.cross ? _saveClone(g.cross.meeting440) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'meeting440'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain440Restore === 'function') chain440Restore(g && g.cross ? _saveClone(g.cross.chain440) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain440'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof stress442Restore === 'function') stress442Restore(g && g.cross ? _saveClone(g.cross.stress442) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'stress442'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain442Restore === 'function') chain442Restore(g && g.cross ? _saveClone(g.cross.chain442) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain442'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof staff443Restore === 'function') staff443Restore(g && g.cross ? _saveClone(g.cross.staff443) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'staff443'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain443Restore === 'function') chain443Restore(g && g.cross ? _saveClone(g.cross.chain443) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain443'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof rent444Restore === 'function') rent444Restore(g && g.cross ? _saveClone(g.cross.rent444) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'rent444'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain444Restore === 'function') chain444Restore(g && g.cross ? _saveClone(g.cross.chain444) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain444'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof offshore446Restore === 'function') offshore446Restore(g && g.cross ? _saveClone(g.cross.offshore446) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'offshore446'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain446Restore === 'function') chain446Restore(g && g.cross ? _saveClone(g.cross.chain446) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain446'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof meeting447Restore === 'function') meeting447Restore(g && g.cross ? _saveClone(g.cross.meeting447) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'meeting447'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain447Restore === 'function') chain447Restore(g && g.cross ? _saveClone(g.cross.chain447) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain447'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof choice448Restore === 'function') choice448Restore(g && g.cross ? _saveClone(g.cross.choice448) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'choice448'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain448Restore === 'function') chain448Restore(g && g.cross ? _saveClone(g.cross.chain448) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain448'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof labor450Restore === 'function') labor450Restore(g && g.cross ? _saveClone(g.cross.labor450) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'labor450'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain450Restore === 'function') chain450Restore(g && g.cross ? _saveClone(g.cross.chain450) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain450'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof meeting451Restore === 'function') meeting451Restore(g && g.cross ? _saveClone(g.cross.meeting451) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'meeting451'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain451Restore === 'function') chain451Restore(g && g.cross ? _saveClone(g.cross.chain451) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain451'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof tax452Restore === 'function') tax452Restore(g && g.cross ? _saveClone(g.cross.tax452) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'tax452'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { if (typeof chain452Restore === 'function') chain452Restore(g && g.cross ? _saveClone(g.cross.chain452) : undefined); else _saveForceSubkey(GAME.state.cross, g && g.cross, 'chain452'); } catch (e) { notePartial('domain:cross:restore-threw'); }
  try { _saveForceSubkey(GAME.state.cross, g && g.cross, 'openHist419'); var _oh419 = g && g.cross ? _saveClone(g.cross.openHist419) : undefined; if (typeof _oh419 === 'number' && _oh419 > 0) GAME.state.cross.openHist419 = _oh419; } catch (e) { notePartial('domain:cross:restore-threw'); }
  _saveForceSubkey(GAME.state.eco, g && g.eco, 'dyn242');
  /* v3.41 B 组：cross 未登记子键同样以存档为准。上面逐格强制
   * 清单只覆盖已登记台账，未来新台账漏登记时同会话读旧档会
   * 把上一局那一格串进这一局（顶层未知键已有 B9 清理，cross
   * 内层此前漏了）。存档 cross 里没有的子键一律清掉；twin-only
   * 旧档只保留企业六格（proj/meet/reg/arch/task/warn）。 */
  try {
    var _saveCrossKeep = { proj: 1, meet: 1, reg: 1, arch: 1, task: 1, warn: 1 };
    if (g && _saveIsObj(g.cross)) {
      Object.keys(g.cross).forEach(function (k) { _saveCrossKeep[k] = 1; });
    }
    var _saveCrossRemoved = 0;
    Object.keys(GAME.state.cross).forEach(function (k) {
      if (!Object.prototype.hasOwnProperty.call(_saveCrossKeep, k)) {
        try { delete GAME.state.cross[k]; _saveCrossRemoved++; } catch (e) {}
      }
    });
    if (_saveCrossRemoved) notePartial('cross-unknown-keys-cleared');
  } catch (e) {}
  /* ④b 补跑基线跨度封顶：各域 _day/_tickDay 与今天差超 370 天
   * 对齐今天，不让下一次日推进逐日重放远古跨度挂死。 */
  if (_saveAlignBaselines(savedDay)) notePartial('baseline-aligned');
  /* ④c v2.85 B9 未登记顶层键清残留：上一局的界面习惯键/
   * 未来域键不串进这一局，存档里的未知键也不进 live。 */
  if (_saveStripUnknownKeys(GAME.state)) notePartial('unknown-keys-cleared');
  /* ⑤ SIM。 */
  var simR = _saveRestoreSim(payload.sim, savedDay);
  if (simR && simR.partial) notePartial('sim:cleaned');
  return {
    ok: true, seeded: !!r.seeded, partial: partial,
    partialReasons: partialReasons,
    format: payload.format, gameVersion: payload.gameVersion,
    savedDay: savedDay, reason: r.reason || undefined, sim: simR
  };
}


/* ---------------- SIM V2 Tier B 事件 sidecar（键 twin_evlog_v1） ----------------
 * 规格见 sandbox/ledger.js 文件头第 4 条：与主存档分开的独立 localStorage 键，
 * 不进主存档、不上云；TWIN_SAVE_FORMAT 保持 1。写入失败绝不打断保存流程。 */
var TWIN_EVLOG_KEY = 'twin_evlog_v1';
function twinEvlogSidecarWrite(storage, savedDay) {
  try {
    if (!storage || typeof SIM2 === 'undefined' || !SIM2 || !Array.isArray(SIM2.tierB)) return;
    var entries = SIM2.tierB.map(function (e) {
      return [e.seq || 0, e.day || 0, e.min || 0, e.kind || '', e.actor || '', (e.storeId == null ? '' : e.storeId), e.causeSeq || 0];
    });
    var data = { format: 1, savedDay: savedDay, savedAt: Date.now(), entries: entries };
    var json = JSON.stringify(data);
    try { storage.setItem(TWIN_EVLOG_KEY, json); return; } catch (e1) {}
    /* 配额不足：丢弃最旧一半重试一次，再失败则删键放弃本次落盘 */
    data.entries = entries.slice(Math.floor(entries.length / 2));
    try { storage.setItem(TWIN_EVLOG_KEY, JSON.stringify(data)); return; } catch (e2) {}
    try { storage.removeItem(TWIN_EVLOG_KEY); } catch (e3) {}
  } catch (e) {}
}
function twinEvlogSidecarRestore(storage) {
  try {
    if (!storage || typeof EVLOG === 'undefined' || !EVLOG || typeof EVLOG.restoreTierB !== 'function') return;
    var raw = storage.getItem(TWIN_EVLOG_KEY);
    if (!raw) return;
    var data = JSON.parse(raw);
    if (!data || !Array.isArray(data.entries)) return;
    /* 超长 sidecar 只留最近上限内再映射（与 ledger Tier B 上限一致） */
    var entries = data.entries.length > 120000
      ? data.entries.slice(-120000) : data.entries;
    var objs = entries.filter(function (t) { return Array.isArray(t); })
      .map(function (t) {
        return { seq: t[0], day: t[1], min: t[2], kind: t[3], actor: t[4], storeId: t[5] === '' ? null : t[5], causeSeq: t[6] };
      });
    EVLOG.restoreTierB(objs);
  } catch (e) {}
}

/* ---------------- 启动 / 自动保存 / 手动保存 ---------------- */
/* 阶段 5：写整切标记（只写一次）。首次 v2.1 启动时，若 sim2.cutover 为空，
 * 写 { v: '2.1', day }——「这份档已过整切」的标记，不随每次保存改写。 */
function _saveMarkCutover() {
  try {
    if (typeof sim2Ensure === 'function') sim2Ensure();
    if (typeof GAME === 'undefined' || !GAME || !GAME.state) return false;
    var s2 = GAME.state.sim2;
    if (!s2 || typeof s2 !== 'object') return false;
    if (!s2.cutover) { s2.cutover = { v: '2.1', day: GAME.state.time.day }; return true; }
  } catch (e) {}
  return false;
}

/* 启动：有档恢复，无档或档损坏则种子开新局并立即存一份。
 * 返回 { ok, restored, seeded, reason?, savedDay, format, gameVersion }。 */
function twinSaveBoot(storage) {
  /* v3.11 启动屏待重新开始：先删主档清标记，再种子开新局。 */
  try {
    if (typeof startScreenNewGamePending === 'function' && startScreenNewGamePending()) {
      var _st0 = storage || twinSaveStorage();
      if (_st0) _st0.removeItem(TWIN_SAVE_KEY);
      if (typeof startScreenClearNewGamePending === 'function') startScreenClearNewGamePending();
    }
  } catch (e) {}
  var loaded = twinSaveLoad(storage);
  if (loaded.ok) {
    /* 阶段 5 迁移：待迁移旧档（cutover 为空）先把 payload 原文抄进备份键，
     * 再恢复、再写 cutover 标记；备份写入失败不阻塞启动，但返回里记 backup: false。 */
    var st = storage || twinSaveStorage();
    var needsMig = !(loaded.payload.game && loaded.payload.game.sim2 && loaded.payload.game.sim2.cutover);
    var backup = undefined;
    if (needsMig && st) {
      try {
        var raw0 = st.getItem(TWIN_SAVE_KEY);
        if (raw0) { var br = _saveWriteKey(st, TWIN_SAVE_BAK_KEY, raw0); backup = !!br.ok; }
      } catch (e) { backup = false; }
    }
    var r = twinSaveRestorePayload(loaded.payload, { slot: 'main' });
    if (r.ok) {
      try { twinEvlogSidecarRestore(storage || twinSaveStorage()); } catch (e) {}
      _saveMarkCutover();
      _saveLast = {
        format: loaded.payload.format, gameVersion: loaded.payload.gameVersion,
        saveId: _saveIdentity ? _saveIdentity.saveId : '',
        savedAt: loaded.payload.savedAt, savedDay: loaded.payload.savedDay, bytes: loaded.bytes || -1
      };
      try { _saveAutoDay = GAME.state.time.day; } catch (e) {}
      return { ok: true, restored: true, seeded: !!r.seeded, partial: !!r.partial, partialReasons: r.partialReasons || [], savedDay: r.savedDay, format: r.format, gameVersion: r.gameVersion, sim: r.sim, backup: backup };
    }
    return twinSaveBootFresh(storage, 'restore failed: ' + (r.reason || ''));
  }
  return twinSaveBootFresh(storage, loaded.reason || 'no save');
}

/* 启动补跑（新鲜开局）：7:00 开市 → 当前时间，今日数字从真实客流累计起。
 * 须在 cust2 + emp3 就绪后调用——twinsave 块的启动代码在 cust2/emp3 加载前
 * 执行，那时 CUST2_READY/EMP3_READY 尚为 undefined，SIM.tick 会走旧聚合/
 * 旗舰回退，7:00 至今全按旧口径算（v2.0 问题 ② 另记）；故启动代码只记
 * pending（window.__twinCatchUpPending），emp3.js 末尾（两者皆已就绪）调
 * 本函数同步补跑；脚本顺序变动导致启动时两者已就绪的，直接调本函数。
 * 幂等：pending 标志清掉后不再重跑；读档启动不跑。 */
function twinRunBootCatchUp() {
  try { if (typeof window !== 'undefined') window.__twinCatchUpPending = false; } catch (e) {}
  if (typeof SIM === 'undefined' || !SIM) return;
  try {
    if (SIM.min > 420) { var _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); }
  } catch (e) {}
  try { twinSaveNow(); } catch (e) {}
  try { if (typeof refreshBottom === 'function') refreshBottom(); } catch (e) {}
  try { if (typeof renderClock === 'function') renderClock(); } catch (e) {}
}

function twinSaveBootFresh(storage, reason) {
  if (typeof GAME === 'undefined' || !GAME || !GAME.state) return { ok: false, restored: false, seeded: false, reason: 'no GAME' };
  /* v2.79 新开局换新身份：上一局的草稿记号与新身份对不上，
   * 下面的草稿清理由此明说清掉，保存时新身份随档写。 */
  _saveIdentity = { saveId: _saveMintId(), savedAt: '', slot: '' };
  var day = GAME.state.time.day;
  if (typeof twinSaveSync === 'function') {
    try { twinSaveSync({ day: day }); } catch (e) {}
  }
  if (typeof SIM !== 'undefined' && SIM) {
    try { SIM.reset(); SIM.bind(); } catch (e) {}
  }
  /* SIM.reset() 清零 SIM.today；配送当日统计也要同步清，否则启动补跑
   * （twin.html 顶部那次）已记的单会留进 stats，与 SIM.today 对不上
   * （实测 63 vs 113）。force=true：天数没变，delivDayReset 默认会 early-return。只清当日计数，复购率保留。 */
  if (typeof DELIV_READY !== 'undefined' && DELIV_READY) { try { delivDayReset(SIM.day, true); } catch (e) {} }
  /* 阶段 5：新开局同样写整切标记（这份档生来就是 v2.1 之后的档）。 */
  try { _saveMarkCutover(); } catch (e) {}
  /* v2.69：同会话新开局，金额输入草稿回预设数，不串上一局。
   * v2.76：明说新开局，同页留存的未记住草稿也清掉。 */
  try { if (typeof scfResetAmountDraftUI === 'function') scfResetAmountDraftUI({ newGame: true }); } catch (e) {}
  try { _saveAutoDay = GAME.state.time.day; } catch (e) {}
  /* v2.17：手机端 save.js 尾行启动早于 mobile-sections.js 的 wireBIZ，
   * 此时 GAME.state.stores.list 仍是 store.js 初始值 []，新鲜开局会把
   * list=[] 写进档（毒档）；mobile-shell 二次启动再把它恢复回来，盖掉
   * 已接线的 8 家店。写档前若 list 为空而种子尚在，先把种子接上再存；
   * PC 上接线已完成、list 已是 8，此分支恒为 no-op。 */
  try {
    var _sl = GAME.state.stores && GAME.state.stores.list;
    if ((!_sl || !_sl.length) && typeof window !== 'undefined' && window.MOCK && window.MOCK.stores && window.MOCK.stores.length) {
      GAME.state.stores.list = window.MOCK.stores.slice();
    }
  } catch (e) {}
  var w = twinSaveNow(storage);
  return { ok: true, restored: false, seeded: true, reason: reason, savedDay: day, format: TWIN_SAVE_FORMAT, gameVersion: TWIN_GAME_VERSION, saved: w };
}

/* 自动保存：① 订阅 GAME 'time' 事件，天数变化时存一次（分钟变化不存）；
 * ② document 的 pagehide 与 visibilitychange（切隐藏时存），不只靠
 * beforeunload。重复安装只订阅一次 GAME 事件。 */
function twinSaveInstallAuto(storage) {
  var st = storage || twinSaveStorage();
  if (typeof GAME !== 'undefined' && GAME && GAME.on && !_saveAutoInstalled) {
    _saveAutoInstalled = true;
    try { _saveAutoDay = GAME.state.time.day; } catch (e) { _saveAutoDay = null; }
    GAME.on('time', function () {
      var d = null;
      try { d = GAME.state.time.day; } catch (e) { return; }
      if (_saveAutoDay === null) { _saveAutoDay = d; return; }
      if (d !== _saveAutoDay) { _saveAutoDay = d; twinSaveNow(st); }
    });
  }
  if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
    try {
      document.addEventListener('pagehide', function () { twinSaveNow(st); });
      document.addEventListener('visibilitychange', function () {
        var hidden = false;
        try { hidden = document.hidden === true || document.visibilityState === 'hidden'; } catch (e) {}
        if (hidden) twinSaveNow(st);
      });
    } catch (e) {}
  }
  return { ok: true, installed: _saveAutoInstalled };
}

/* ---------------- 手动存档槽（v1.5 新增，键 twin_slot_<n>_v1） ----------------
 * 保存 = 把当前进度原文写进槽；读取 = 读槽原文走 twinSaveRestorePayload 恢复。
 * 与自动/手动保存共用同一构建与恢复函数，槽内 format 仍为 1。 */
function twinSaveSlotKey(n) {
  return (n >= 1 && n <= 3) ? TWIN_SLOT_KEYS[n - 1] : null;
}
function twinSaveSlotSave(n, storage) {
  var key = twinSaveSlotKey(n);
  if (!key) return { ok: false, reason: 'bad slot' };
  var payload = twinSaveBuildPayload();
  if (!payload) return { ok: false, reason: 'build failed' };
  var st = storage || twinSaveStorage();
  if (!st) return { ok: false, reason: 'no storage' };
  var json = null;
  try { json = JSON.stringify(payload); } catch (e) { return { ok: false, reason: 'stringify failed' }; }
  var r = _saveWriteKey(st, key, json);
  if (!r.ok && r.quota) {
    twinSaveCompactPayload(payload, false);
    try { json = JSON.stringify(payload); } catch (e) { return { ok: false, quota: true, reason: 'stringify failed' }; }
    r = _saveWriteKey(st, key, json);
  }
  if (!r.ok) return { ok: false, quota: !!r.quota, reason: r.reason || 'write failed' };
  _saveNoteSaved(payload, n); /* v2.79 同一局存进槽，身份不变、槽位更新 */
  try {
    if (typeof twinCloudNoteLocalSaved === 'function') twinCloudNoteLocalSaved('twin-slot-' + n, st);
  } catch (e) {}
  if (typeof toastMsg === 'function') {
    try { toastMsg('✔ 已保存到存档槽 ' + n + '：' + fmtDate(payload.savedDay)); } catch (e) {}
  }
  return { ok: true, slot: n, bytes: json.length, savedAt: payload.savedAt, day: payload.savedDay };
}
function twinSaveSlotInfo(n, storage) {
  var key = twinSaveSlotKey(n);
  if (!key) return null;
  var st = storage || twinSaveStorage();
  if (!st) return null;
  var raw = null;
  try { raw = st.getItem(key); } catch (e) { return null; }
  if (!raw) return null;
  var pr = twinSaveParse(raw);
  if (!pr.ok) return null;
  return { slot: n, savedAt: pr.payload.savedAt || '', savedDay: pr.payload.savedDay, bytes: raw.length };
}
function twinSaveSlotLoad(n, storage) {
  var key = twinSaveSlotKey(n);
  if (!key) return { ok: false, reason: 'bad slot' };
  var st = storage || twinSaveStorage();
  if (!st) return { ok: false, reason: 'no storage' };
  var raw = null;
  try { raw = st.getItem(key); } catch (e) { return { ok: false, reason: 'read failed' }; }
  if (!raw) return { ok: false, reason: '这个存档槽还是空的' };
  var pr = twinSaveParse(raw);
  if (!pr.ok) return pr;
  var r = twinSaveRestorePayload(pr.payload, { slot: n });
  if (r.ok) {
    try { _saveAutoDay = GAME.state.time.day; } catch (e) {}
    if (typeof toastMsg === 'function') { try { toastMsg('✔ 已读取存档槽 ' + n); } catch (e) {} }
  }
  return r;
}

/* 手动保存：保存 + toast 提示（无 toastMsg 时静默成功）。 */
function twinSaveManual(storage) {
  var r = twinSaveNow(storage);
  if (typeof toastMsg === 'function') {
    try {
      if (r.ok) toastMsg('✔ 进度已保存：' + fmtDate(r.day) + ' · ' + TWIN_GAME_VERSION);
      else toastMsg('保存失败：' + (r.reason || '未知原因'));
    } catch (e) {}
  }
  return r;
}

/* v2.5：以下启动尾行原在 twin.html（16144–16150 行），移入 save.js 末尾；入 BLOCKS 后由拼版保留，勿删。 */

var _boot = twinSaveBoot();
twinSaveInstallAuto();
if (!_boot.restored) { if (typeof twinRunBootCatchUp === 'function' && typeof CUST2_READY !== 'undefined' && CUST2_READY && typeof EMP3_READY !== 'undefined' && EMP3_READY) twinRunBootCatchUp(); else if (typeof twinRunBootCatchUp === 'function') { try { window.__twinCatchUpPending = true; } catch (e) {} } else if (SIM.min > 420) { const _nowMin = SIM.min; SIM.min = 420; SIM.data.setMin(420); SIM.tick(_nowMin - 420); twinSaveNow(); } }
if (typeof refreshBottom === 'function') refreshBottom();
if (typeof renderClock === 'function') renderClock();

