/* ================= PC 启动界面（sandbox/startscreen.js 拼入，务必与源文件同步改） =================
 * 打开游戏先落在一屏城市夜景上：江面灯火、楼群窗光、街边门店招牌，
 * v3.12 重设计：有纵深的江岸餐饮街——远景雾化楼群与地标塔、中景
 * 写字楼冷暖窗光、近景门店玻璃幕墙里吊灯食客、门口排队、湿润步道
 * 与江面灯火倒影；标题菜单靠左成列，右侧留给旗舰店灯火。玩家选
 * 「继续经营」或「开始经营」再进总部。背景全部
 * 程序化绘制（确定性种子、同一台机器每次打开都是同一座城），不贴
 * 任何外部图片。深蓝夜色配金色灯火，与游戏内的深蓝金色调一致。
 *
 * ---------- 接线（集成组） ----------
 * 1. 拼版位置：本区块放在 save.js 区块之前。本文件加载那一刻会先
 *    把主存档原文与「待重新开始」标记抄下来——save.js 启动时无档/
 *    坏档会种子开新局并立刻写一份新档，若等启动完再读，就分不清
 *    「第一次来」和「坏档被顶掉」，继续经营那一行也会报假数。
 * 2. 显示时机：本文件自带自动显示（页面就绪后弹一次，玩家勾了
 *    「以后直接进入」则不弹）。集成组也可以在启动与首屏画完后
 *    主动调 startScreenShow() 提前盖住（重复调用不会叠第二层）；
 *    若要完全手动，先定义全局 startScreenManualOnly = true 再拼入
 *    本区块，自动显示即关闭。
 * 3. 继续经营：游戏在启动屏底下已经读档/开局完毕，点继续只是淡出
 *    这一屏。如需回调，定义全局 startScreenHooks = { onContinue: fn,
 *    onNewGame: fn }，或给 startScreenShow({ onContinue, onNewGame })。
 * 4. 开始经营（已有存档时先二次确认）：优先走 onNewGame 钩子，由
 *    集成组做真正的清档重开；钩子返回 false 或抛错则停留在启动屏
 *    并明说，不会把玩家晾在半路。没接钩子时走默认路：记下「待重新
 *    开始」标记、删主存档、刷新页面——但 save.js 的关页自动保存会
 *    在刷新瞬间把旧档写回去，所以默认路必须配下面第 5 条的守卫，
 *    否则刷新回来还是旧局（本屏会明说没生效、记录还在，不丢档）。
 * 5. 默认路守卫（集成组在 save.js 两处各加一行判断即可）：
 *    · 自动保存入口（twinSaveNow 或关页保存处）：startScreenNewGamePending()
 *      为真时跳过这次保存；
 *    · 启动读档之前（twinSaveBoot 开头）：标记为真时先删主存档键、
 *      调 startScreenClearNewGamePending() 清标记，再照常启动种子
 *      开新局。本屏发现「来时有标记、显示时已被清掉」会直接放行
 *      进新局，不再拦一次。
 * 6. 设置里恢复启动屏：调 startScreenResetPref()（清掉「以后直接
 *    进入」的记住选择，下次打开重新显示）；只想改开关用
 *    startScreenPrefSetSkip(storage, true/false)。偏好存在独立键
 *    twin_startscreen_pref_v1，不进游戏存档，换档/清档都不受影响。
 * 7. 版本号读全局 TWIN_GAME_VERSION（save.js 定义），本文件不写死
 *    版本字串；读不到就不显示，不编数。
 * 8. 首帧遮罩（v3.12）：本文件一执行就先盖一层品牌遮罩（同步盖，
 *    不等页面就绪），游戏画面不会先露一帧；遮罩上是开门亮灯的
 *    仪式文案轮换，不报假进度。正式启动屏 append 后同帧摘遮罩，
 *    无缝衔接；勾了直接进入/新局已开好则摘遮罩直接放行。集成组
 *    也可提前调 startScreenCoverShow() / startScreenCoverHide()。
 *    遮罩有兜底自摘（30 秒还没等到启动屏就让路，绝不把人关在门外）。
 * 9. 昼夜与城市（v3.12）：有存档按存档里的经营时刻定清晨/白天/
 *    黄昏/夜里光影，没存档按玩家本地时间；主场城市（门店最多的
 *    城市）决定天际线种子与旗舰店招牌，同一份存档永远同一座城。
 *    存档一瞥只读真账：主场城市、等批的申请、最近一件大事，
 *    读不到就不写那一行。进入时画面缓缓推近淡出，点按或按键
 *    可立即跳过；减少动态时直接进。
 * 10. 质感再提一档：玻璃幕墙天光倒影与框格受光边、室内吊灯
 *    光锥与顶棚灯带、江面雾带、标题金箔细纹、账本纸纹缝线，
 *    四档一致受益；右下「街景」小牌可预览四档光影（只换眼前
 *    街景，经营时刻与账目不动），减少动态时直接换。仍是程序化
 *    插画、未到照片级，不贴任何外部实景图。新增静态层次由
 *    颗粒与动画封顶下调抵掉，性能封顶只降不升。
 *
 * ---------- 约束 ----------
 * 纯 var / function 全局，新增全局一律 startScreen / _startScreen
 * 前缀（已查重名）。无 document 的环境（单测）所有入口不抛错：
 * 显示返回 { ok:false, reason:'no-document' }，存档解析/日期换算/
 * 偏好读写/夜景布局都是纯函数可测。动画尊重「减少动态」设置，
 * 帧率与元素数封顶，离开这一屏即停动画、摘监听、移除覆盖层。
 * 界面文案只写游戏世界的事；指具体日子一律换算年月日（第 1 天 =
 * 2026-05-04，与 store.js 日历锚点一致），不出现裸天数。
 */
var startScreenPrefKey = 'twin_startscreen_pref_v1';
var startScreenNewGameKey = 'twin_startscreen_newgame_v1';
var startScreenSeed = 20261215;

var _startScreenState = null;      // 显示中：{ el, raf, onKey, onResize, opts, info, confirming, leaving }
var _startScreenCover = null;      // 首帧遮罩：{ el, timer, failsafe, lineIdx, info }
var _startScreenBootRaw = null;    // 本文件加载时抄下的主存档原文（undefined=没抄到）
var _startScreenBootPending = false; // 加载时「待重新开始」标记在不在

/* ---------------- 基础小工具（纯函数） ---------------- */
function startScreenEscapeHtml(s) {
  return String(s == null ? '' : s)
    .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
}
/* 确定性随机：同一种子永远同一串数，夜景每次打开都一样 */
function startScreenRng(seed) {
  var a = (typeof seed === 'number' && isFinite(seed) ? Math.floor(seed) : startScreenSeed) >>> 0;
  if (!a) a = 1;
  return function () {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    var t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
/* 游戏天数 → 年月日（锚点：第 1 天 = 2026-05-04，与 store.js 一致）。
 * 用 UTC 算，免得时区把日子挪一天；坏天数返回空串，不编日期。 */
function startScreenDateText(day) {
  var d = Number(day);
  if (!isFinite(d)) return '';
  d = Math.floor(d);
  if (d < 1 || d > 36500) return '';
  var dt = new Date(Date.UTC(2026, 4, 4) + (d - 1) * 86400000);
  return dt.getUTCFullYear() + '年' + (dt.getUTCMonth() + 1) + '月' + dt.getUTCDate() + '日';
}
/* 真实保存时刻（ISO）→ 「2026年12月15日 16:20」；读不懂返回空串 */
function startScreenSavedAtText(iso) {
  if (typeof iso !== 'string' || !iso || iso.length > 64) return '';
  var dt = new Date(iso);
  if (!isFinite(dt.getTime())) return '';
  var hh = String(dt.getHours()).padStart(2, '0');
  var mm = String(dt.getMinutes()).padStart(2, '0');
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日 ' + hh + ':' + mm;
}
function startScreenMoneyText(n) {
  var v = Number(n);
  if (!isFinite(v)) return '';
  var neg = v < 0;
  var s = String(Math.round(Math.abs(v)));
  var out = '';
  while (s.length > 3) { out = ',' + s.slice(-3) + out; s = s.slice(0, -3); }
  return (neg ? '-¥' : '¥') + s + out;
}
function startScreenVersionText() {
  try {
    if (typeof TWIN_GAME_VERSION === 'string' && TWIN_GAME_VERSION && TWIN_GAME_VERSION.length <= 32) {
      return TWIN_GAME_VERSION;
    }
  } catch (e) {}
  return '';
}
function _startScreenSaveKey() {
  try {
    if (typeof TWIN_SAVE_KEY === 'string' && TWIN_SAVE_KEY) return TWIN_SAVE_KEY;
  } catch (e) {}
  return 'twin_save_v1';
}
function startScreenStorage(storage) {
  if (storage && typeof storage.getItem === 'function') return storage;
  try { if (typeof localStorage !== 'undefined' && localStorage) return localStorage; } catch (e) {}
  try { if (typeof window !== 'undefined' && window && window.localStorage) return window.localStorage; } catch (e) {}
  return null;
}

/* 存档里带出来的字串上屏前清洗：压空白、封长、含实现词或裸天数的
 * 直接不用（宁可少写一行，不把不该上屏的话摆到玩家面前） */
function _startScreenCleanText(s, maxLen) {
  if (typeof s !== 'string') return '';
  var t = s.replace(/\s+/g, ' ').trim();
  if (!t) return '';
  if (/状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/.test(t)) return '';
  var cap = Math.max(4, Math.min(80, Math.floor(Number(maxLen) || 40)));
  return t.length > cap ? t.slice(0, cap) + '…' : t;
}

/* ---------------- 存档信息解析（纯函数，坏档不抛错） ----------------
 * 输入主存档原文，输出三种局面：
 *   none   —— 还没有经营记录（第一次来）
 *   ok     —— 有一份能读的记录，带经营到的日子/门店数/账上现金/
 *             上次保存时刻，都是存档里的真数，缺哪项哪项留空
 *   broken —— 有记录但读不出来，明说，不装作没事 */
function startScreenParseSave(raw) {
  if (raw == null || raw === '') return { state: 'none' };
  if (typeof raw !== 'string') return { state: 'broken' };
  var payload = null;
  try { payload = JSON.parse(raw); } catch (e) { return { state: 'broken' }; }
  if (!payload || typeof payload !== 'object' || Array.isArray(payload)) return { state: 'broken' };
  var game = payload.game;
  if (!game || typeof game !== 'object' || Array.isArray(game)) return { state: 'broken' };
  var day = Number(payload.savedDay);
  if (!isFinite(day) && game.time && typeof game.time === 'object') day = Number(game.time.day);
  var dateText = startScreenDateText(day);
  if (!dateText) return { state: 'broken' };
  var stores = null;
  var st = (game.stores && typeof game.stores === 'object') ? game.stores : null;
  if (st && Array.isArray(st.list) && st.list.length) {
    stores = Math.min(st.list.length, 100000);
  } else if (st) {
    var sum = 0, seen = false;
    if (isFinite(Number(st.gz))) { sum += Number(st.gz); seen = true; }
    if (st.byCity && typeof st.byCity === 'object') {
      for (var city in st.byCity) {
        if (Object.prototype.hasOwnProperty.call(st.byCity, city) && isFinite(Number(st.byCity[city]))) {
          sum += Number(st.byCity[city]); seen = true;
        }
      }
    }
    if (seen && sum > 0) stores = Math.min(Math.round(sum), 100000);
  }
  var cash = null;
  if (game.money && typeof game.money === 'object' && isFinite(Number(game.money.cash))) {
    cash = Math.max(-1e15, Math.min(1e15, Number(game.money.cash)));
  }
  var gv = (typeof payload.gameVersion === 'string' && payload.gameVersion.length <= 32)
    ? payload.gameVersion : '';
  /* 经营时刻（定昼夜光影）；读不到留 null，显示时退到本地时间 */
  var minutes = null;
  if (game.time && typeof game.time === 'object' && isFinite(Number(game.time.min))) {
    var mn = Math.floor(Number(game.time.min));
    if (mn >= 0 && mn < 1440) minutes = mn;
  }
  /* 主场城市与布点城市数：门店名单逐家数，名单缺失退城市汇总 */
  var cityCounts = {}, citySeen = [];
  function countCity(name, n) {
    var c = _startScreenCleanText(name, 12);
    if (!c || !(n > 0)) return;
    if (!cityCounts[c]) { cityCounts[c] = 0; citySeen.push(c); }
    cityCounts[c] += n;
  }
  if (st && Array.isArray(st.list) && st.list.length) {
    for (var li = 0; li < st.list.length && li < 100000; li++) {
      var one = st.list[li];
      if (one && typeof one === 'object') countCity(one.city, 1);
    }
  }
  if (!citySeen.length && st) {
    if (isFinite(Number(st.gz))) countCity('广州', Math.round(Number(st.gz)));
    if (st.byCity && typeof st.byCity === 'object') {
      for (var bc in st.byCity) {
        if (Object.prototype.hasOwnProperty.call(st.byCity, bc) && isFinite(Number(st.byCity[bc]))) {
          countCity(bc, Math.round(Number(st.byCity[bc])));
        }
      }
    }
  }
  var city = '', cityCount = 0;
  for (var ci = 0; ci < citySeen.length; ci++) {
    cityCount++;
    if (!city || cityCounts[citySeen[ci]] > cityCounts[city]) city = citySeen[ci];
  }
  /* 待办一瞥：等批的申请（名单读得到才报数，读不到留 null 不编）；
   * 申请名单缺失时退到当面递事的队列，同样只报真数 */
  var pendingAppr = null, pendingTitle = '';
  var apprList = (game.approvals && typeof game.approvals === 'object' &&
    Array.isArray(game.approvals.list)) ? game.approvals.list : null;
  if (apprList) {
    pendingAppr = 0;
    for (var ai = 0; ai < apprList.length && ai < 100000; ai++) {
      var ap = apprList[ai];
      if (ap && typeof ap === 'object' && ap.status === '待审批') {
        pendingAppr++;
        if (!pendingTitle) pendingTitle = _startScreenCleanText(ap.title, 36);
      }
    }
  }
  var todoCount = null, todoTitle = '';
  if (pendingAppr == null && game.immersion && typeof game.immersion === 'object' &&
      Array.isArray(game.immersion.queue)) {
    todoCount = 0;
    for (var qi = 0; qi < game.immersion.queue.length && qi < 100000; qi++) {
      var q = game.immersion.queue[qi];
      if (q && typeof q === 'object' && (q.status === 'queued' || q.status === 'showing')) {
        todoCount++;
        if (!todoTitle) todoTitle = _startScreenCleanText(q.title, 36);
      }
    }
  }
  /* 最近大事：企业动态最新一条的人话，缺了退已办事项的标题；
   * 两处都没有就留空，不拿内部代号凑数 */
  var recentText = '';
  var feed = (game.eco && typeof game.eco === 'object' && Array.isArray(game.eco.feed))
    ? game.eco.feed : null;
  if (feed) {
    for (var fi = 0; fi < feed.length && fi < 50 && !recentText; fi++) {
      var fe = feed[fi];
      if (fe && typeof fe === 'object') recentText = _startScreenCleanText(fe.text, 48);
    }
  }
  if (!recentText && game.immersion && typeof game.immersion === 'object' &&
      Array.isArray(game.immersion.doneLog)) {
    for (var di = 0; di < game.immersion.doneLog.length && di < 50 && !recentText; di++) {
      var de = game.immersion.doneLog[di];
      if (de && typeof de === 'object') recentText = _startScreenCleanText(de.title, 48);
    }
  }
  return {
    state: 'ok',
    day: Math.floor(day),
    dateText: dateText,
    minutes: minutes,
    stores: stores,
    cash: cash,
    cashText: cash == null ? '' : startScreenMoneyText(cash),
    city: city,
    cityCount: cityCount,
    pendingAppr: pendingAppr,
    pendingTitle: pendingTitle,
    todoCount: todoCount,
    todoTitle: todoTitle,
    recentText: recentText,
    savedAtText: startScreenSavedAtText(payload.savedAt),
    gameVersion: gv
  };
}
/* 继续经营按钮底下那一行真数；缺项就不写那一项，不凑数 */
function startScreenInfoLine(info) {
  if (!info || info.state !== 'ok') return '';
  var parts = ['经营至 ' + info.dateText];
  if (info.stores != null) parts.push(info.stores + ' 家门店');
  if (info.cashText) parts.push('账上现金 ' + info.cashText);
  return parts.join(' · ');
}
/* 存档一瞥：主场城市 / 待办 / 最近大事，只写读得到的真账 */
function startScreenGlanceLines(info) {
  var lines = [];
  if (!info || info.state !== 'ok') return lines;
  if (info.city) {
    lines.push(info.cityCount > 1
      ? '主场在' + info.city + '，' + info.cityCount + ' 座城市都有店'
      : '主场在' + info.city);
  }
  if (info.pendingAppr != null) {
    if (info.pendingAppr > 0) {
      lines.push('桌上还有 ' + info.pendingAppr + ' 份申请等你批' +
        (info.pendingTitle ? '：' + info.pendingTitle : ''));
    } else {
      lines.push('桌上没有等你批的申请');
    }
  } else if (info.todoCount != null && info.todoCount > 0) {
    lines.push('还有 ' + info.todoCount + ' 件事等你过目' +
      (info.todoTitle ? '：' + info.todoTitle : ''));
  }
  if (info.recentText) lines.push('最近：' + info.recentText);
  return lines.slice(0, 3);
}

/* ---------------- 昼夜时刻（纯函数） ----------------
 * 有存档按经营时刻，没存档按玩家本地时间。四个时段的光影与
 * 开场白各不相同；坏时刻一律退到夜里（原来的样子）。 */
function startScreenPhaseFor(minutes) {
  var m = Number(minutes);
  if (!isFinite(m)) return 'night';
  m = ((Math.floor(m) % 1440) + 1440) % 1440;
  if (m >= 300 && m < 480) return 'dawn';    // 05:00–08:00
  if (m >= 480 && m < 1020) return 'day';    // 08:00–17:00
  if (m >= 1020 && m < 1170) return 'dusk';  // 17:00–19:30
  return 'night';
}
var _startScreenPhaseText = {
  dawn: { word: '清晨', line: '天刚亮，蒸笼已经上汽了。<br>这一城的早饭，交给你了。' },
  day: { word: '白天', line: '日头正好，街上人来人往。<br>午市的桌子，一张张摆起来。' },
  dusk: { word: '黄昏', line: '晚霞落在江面上，招牌一盏盏亮起来。<br>晚市开场，今晚也交给你了。' },
  night: { word: '夜里', line: '华灯初上，江风里都是饭菜香。<br>这一城的胃口，今晚也交给你了。' }
};
function startScreenMoment(info, now) {
  var minutes = null, source = 'local';
  if (info && info.state === 'ok' && info.minutes != null && isFinite(Number(info.minutes))) {
    minutes = Math.floor(Number(info.minutes));
    source = 'save';
  } else {
    var dt = (now instanceof Date && isFinite(now.getTime())) ? now : new Date();
    minutes = dt.getHours() * 60 + dt.getMinutes();
  }
  var phase = startScreenPhaseFor(minutes);
  var hh = String(Math.floor(minutes / 60)).padStart(2, '0');
  var mm = String(minutes % 60).padStart(2, '0');
  return {
    phase: phase, minutes: minutes, source: source,
    word: _startScreenPhaseText[phase].word,
    line: _startScreenPhaseText[phase].line,
    clockText: hh + ':' + mm
  };
}
/* 时段预览：只换眼前这条街的光影看看，经营时刻与账目一分不动。
 * 顺序固定清晨→白天→黄昏→夜里；认不出的时段一律不换。 */
var startScreenPhaseOrder = ['dawn', 'day', 'dusk', 'night'];
function startScreenPhasePreviewPlan(current, requested) {
  var cur = _startScreenPalettes[current] ? current : 'night';
  if (!_startScreenPalettes[requested]) {
    return { phase: cur, changed: false, valid: false };
  }
  return { phase: requested, changed: requested !== cur, valid: true };
}
function startScreenPhaseDockHTML(moment) {
  var cur = (moment && _startScreenPalettes[moment.phase]) ? moment.phase : 'night';
  var h = '<div class="ss-phase-dock" role="group" aria-label="看看不同时段的街景">' +
    '<span class="ss-phase-label" aria-hidden="true">街景</span>';
  for (var i = 0; i < startScreenPhaseOrder.length; i++) {
    var ph = startScreenPhaseOrder[i];
    h += '<button type="button" class="ss-phase-btn" data-ss-phase="' + ph +
      '" aria-pressed="' + (ph === cur ? 'true' : 'false') + '">' +
      _startScreenPhaseText[ph].word + '</button>';
  }
  return h + '</div>';
}
/* 主场城市 → 天际线种子偏移：同城同景，换城换一座天际线 */
function startScreenCitySeed(city) {
  var s = (typeof city === 'string') ? city : '';
  var h = 0;
  for (var i = 0; i < s.length; i++) h = (Math.imul(h, 31) + s.charCodeAt(i)) | 0;
  return h >>> 0;
}
/* 首帧遮罩的仪式文案：开门、亮灯、摆账本——不报假进度 */
function startScreenLoadingLines(info) {
  if (info && info.state === 'ok') {
    return ['正在打开总部大门', '各家门店陆续亮起灯', '账本和申请都摆上了桌', '今天的客人快到了'];
  }
  if (info && info.state === 'broken') {
    return ['正在把上次的记录找回来', '先把灯打开，慢慢看'];
  }
  return ['正在为第一家店亮灯', '招牌刚刚挂好', '后厨的灶火点起来了'];
}
function startScreenLoadingLineAt(info, idx) {
  var lines = startScreenLoadingLines(info);
  var i = Math.floor(Number(idx));
  if (!isFinite(i) || i < 0) i = 0;
  return lines[i % lines.length];
}

/* 入口局面：主按钮是谁、开始经营要不要二次确认 */
function startScreenEntryPlan(info) {
  var state = (info && info.state) || 'none';
  if (state === 'ok') return { primary: 'continue', showContinue: true, confirmNew: true };
  if (state === 'broken') return { primary: 'start', showContinue: false, confirmNew: true };
  return { primary: 'start', showContinue: false, confirmNew: false };
}

/* ---------------- 偏好：以后直接进入（独立键，不进存档） ---------------- */
function startScreenPrefGet(storage) {
  var st = startScreenStorage(storage);
  if (!st) return { skip: false };
  try {
    var raw = st.getItem(startScreenPrefKey);
    if (!raw) return { skip: false };
    var p = JSON.parse(raw);
    return { skip: !!(p && p.skip === true) };
  } catch (e) { return { skip: false }; }
}
function startScreenPrefSetSkip(storage, skip) {
  var st = startScreenStorage(storage);
  if (!st) return { ok: false, reason: 'no-storage' };
  try {
    st.setItem(startScreenPrefKey, JSON.stringify({ skip: !!skip }));
    return { ok: true, skip: !!skip };
  } catch (e) { return { ok: false, reason: 'write-failed' }; }
}
/* 设置里的恢复钩子：清掉记住的选择，下次打开重新显示这一屏 */
function startScreenResetPref(storage) {
  var st = startScreenStorage(storage);
  if (!st) return { ok: false, reason: 'no-storage' };
  try { st.removeItem(startScreenPrefKey); return { ok: true }; }
  catch (e) { return { ok: false, reason: 'write-failed' }; }
}
function startScreenShouldShow(storage) {
  return !startScreenPrefGet(storage).skip;
}

/* ---------------- 待重新开始标记（默认清档路的守卫口） ---------------- */
function startScreenNewGamePending(storage) {
  var st = startScreenStorage(storage);
  if (!st) return false;
  try { return st.getItem(startScreenNewGameKey) === '1'; } catch (e) { return false; }
}
function startScreenClearNewGamePending(storage) {
  var st = startScreenStorage(storage);
  if (!st) return { ok: false, reason: 'no-storage' };
  try { st.removeItem(startScreenNewGameKey); return { ok: true }; }
  catch (e) { return { ok: false, reason: 'write-failed' }; }
}
/* 默认重新开始：记标记、删主存档、刷新。须配文件头第 5 条守卫，
 * 否则关页自动保存会把旧档写回（刷新回来本屏会明说，不丢档）。 */
function startScreenDefaultNewGame(storage) {
  var st = startScreenStorage(storage);
  if (!st) return { ok: false, reason: 'no-storage' };
  try {
    st.setItem(startScreenNewGameKey, '1');
    st.removeItem(_startScreenSaveKey());
  } catch (e) { return { ok: false, reason: 'write-failed' }; }
  var reloading = false;
  try {
    if (typeof location !== 'undefined' && location && typeof location.reload === 'function') {
      location.reload(); reloading = true;
    }
  } catch (e) {}
  return { ok: true, reloading: reloading };
}

/* 加载那一刻先抄存档原文与待办标记（见文件头接线第 1 条）。
 * 抄不到（无存储）记 undefined，显示时再现读。 */
(function _startScreenCaptureBoot() {
  try {
    var st = startScreenStorage(null);
    if (!st) { _startScreenBootRaw = undefined; return; }
    _startScreenBootPending = startScreenNewGamePending(st);
    var raw = null;
    try { raw = st.getItem(_startScreenSaveKey()); } catch (e) { raw = undefined; }
    _startScreenBootRaw = raw;
  } catch (e) { _startScreenBootRaw = undefined; }
})();


/* ---------------- 夜景布局（纯函数，确定性，元素数封顶） ----------------
 * 给画布宽高，算出星、远近两层楼群与窗光、江面、街边招牌的位置。
 * 同一种子同尺寸永远同一座城；窗光总数封顶，动画只挑一小撮闪烁。 */
/* 四个时段的配色（v3.12 重设计）：同一座江岸餐饮街，四种光。
 * 夜里深蓝金、清晨粉金、白天明快高饱和（云族裔方向）、黄昏紫橙。
 * 布局与元素数不随时段变，只换光影；令牌：江夜深蓝 / 墨绿 / 黄铜金 /
 * 暖白 / 灯火琥珀，珊瑚与青瓷只作小面积霓虹点缀。 */
var _startScreenPalettes = {
  night: {
    sky: ['#030a1f', '#0a1f45', '#1c3a66', '#46506e'], starAlpha: 1, orb: 'moon',
    orbColor: '#f8ecd2', orbGlow: 'rgba(255,240,200,.34)', orbShade: 'rgba(205,185,145,.55)',
    haze: 'rgba(150,180,225,.15)', cloud: 'rgba(38,58,102,.5)',
    bodyFar: '#1a2f57', bodyNear: '#0c1e3e', winWarm: '#f0bc6e', winCool: '#a9cdf0',
    winWarmNear: '#ffd98c', winCoolNear: '#c4e0f7', winAlpha: 1,
    shopBody: '#12264c', signBoard: '#0a2e2a',
    glassTop: '#f9dc9e', glassMid: '#e09a44', glassBot: '#5e2f16',
    ink: '#060f22', pavementTop: '#22345c', pavementBot: '#0a1730',
    river: ['#18345f', '#0d2148', '#050f28'], shoreGlow: 'rgba(245,200,107,.20)',
    lamp: '#ffd9a0', lampGlow: 0.95, tower: '#1e3766', towerLight: '#ffb85c', tree: '#0d2b26'
  },
  dawn: {
    sky: ['#6f9fd0', '#d9b8c4', '#f9d9a8', '#ffe9c4'], starAlpha: 0.16, orb: 'sun',
    orbColor: '#fff3d6', orbGlow: 'rgba(255,214,150,.5)', orbShade: 'rgba(240,190,130,.35)',
    haze: 'rgba(255,225,195,.22)', cloud: 'rgba(255,240,230,.55)',
    bodyFar: '#7286ab', bodyNear: '#4c628c', winWarm: '#ffd98c', winCool: '#d7e9f7',
    winWarmNear: '#ffe3a8', winCoolNear: '#e6f2fb', winAlpha: 0.55,
    shopBody: '#46587c', signBoard: '#173f35',
    glassTop: '#fff0c8', glassMid: '#f2bc72', glassBot: '#96602e',
    ink: '#2c3550', pavementTop: '#9a8b96', pavementBot: '#5d5a74',
    river: ['#8fb4cf', '#6489ad', '#40648a'], shoreGlow: 'rgba(255,205,140,.22)',
    lamp: '#ffe0ae', lampGlow: 0.45, tower: '#5f779f', towerLight: '#ffb85c', tree: '#2e5245'
  },
  day: {
    sky: ['#35a5ec', '#74c8f7', '#c4ecfc', '#eefaff'], starAlpha: 0, orb: 'sun',
    orbColor: '#fffbe8', orbGlow: 'rgba(255,244,190,.55)', orbShade: 'rgba(250,225,160,.3)',
    haze: 'rgba(255,255,255,.20)', cloud: 'rgba(255,255,255,.88)',
    bodyFar: '#9db8d6', bodyNear: '#6d90b8', winWarm: '#ffe9b8', winCool: '#eef8ff',
    winWarmNear: '#fff0c4', winCoolNear: '#f4fbff', winAlpha: 0.32,
    shopBody: '#5d7ea6', signBoard: '#173f35',
    glassTop: '#fdf0cd', glassMid: '#eab26a', glassBot: '#9a6530',
    ink: '#33506e', pavementTop: '#c2ccd2', pavementBot: '#8fa3ae',
    river: ['#7cc8ef', '#4a9fd8', '#2f74ab'], shoreGlow: 'rgba(255,240,200,.16)',
    lamp: '#fff0c4', lampGlow: 0.12, tower: '#8fb0d2', towerLight: '#ffd98c', tree: '#3d7a52'
  },
  dusk: {
    sky: ['#232257', '#6e3f72', '#c65f63', '#f59a5c'], starAlpha: 0.35, orb: 'sun',
    orbColor: '#ffd9a0', orbGlow: 'rgba(255,170,100,.55)', orbShade: 'rgba(240,150,90,.4)',
    haze: 'rgba(245,170,130,.18)', cloud: 'rgba(90,55,95,.5)',
    bodyFar: '#453d74', bodyNear: '#2d2858', winWarm: '#ffcf87', winCool: '#b9c9f2',
    winWarmNear: '#ffd98c', winCoolNear: '#c9dcf7', winAlpha: 0.85,
    shopBody: '#2c2758', signBoard: '#0f2e2a',
    glassTop: '#f9dc9e', glassMid: '#e09a44', glassBot: '#5e2f16',
    ink: '#171233', pavementTop: '#4a3d63', pavementBot: '#2a2145',
    river: ['#7a5588', '#4c3a6e', '#28204a'], shoreGlow: 'rgba(255,180,110,.24)',
    lamp: '#ffd9a0', lampGlow: 0.85, tower: '#3c3468', towerLight: '#ffb85c', tree: '#17352e'
  }
};
function startScreenPalette(phase) {
  return _startScreenPalettes[phase] || _startScreenPalettes.night;
}
/* 颜色小工具：十六进制调明暗 / 加透明，给渐变与雾化用（纯函数） */
function _startScreenHexRgb(hex) {
  var s = String(hex || '').replace('#', '');
  if (s.length === 3) s = s[0] + s[0] + s[1] + s[1] + s[2] + s[2];
  var n = parseInt(s, 16);
  if (!isFinite(n)) return [10, 20, 40];
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
}
function _startScreenShade(hex, f) {
  var c = _startScreenHexRgb(hex), out = [];
  for (var i = 0; i < 3; i++) {
    var v = f >= 0 ? c[i] + (255 - c[i]) * Math.min(1, f) : c[i] * (1 + Math.max(-1, f));
    out.push(Math.max(0, Math.min(255, Math.round(v))));
  }
  return 'rgb(' + out[0] + ',' + out[1] + ',' + out[2] + ')';
}
function _startScreenAlpha(hex, a) {
  var c = _startScreenHexRgb(hex);
  return 'rgba(' + c[0] + ',' + c[1] + ',' + c[2] + ',' +
    Math.max(0, Math.min(1, Number(a) || 0)).toFixed(3) + ')';
}
/* 场景布局（纯函数，确定性，元素数封顶）：有纵深的江岸餐饮街。
 * 远景雾化楼群与地标塔 → 中景写字楼冷暖窗光 → 近景一排门店，
 * 右侧旗舰店两层玻璃幕墙是整屏的视觉锚点，右缘小炒馆裁切出
 * 前景；江岸步道湿润反光，江面灯火倒影。同一种子同尺寸永远
 * 同一座城；时段只换配色，布局不漂移。 */
function startScreenScenePlan(seed, w, h, opts) {
  var o = (typeof opts === 'string') ? { phase: opts } : (opts || {});
  var phase = _startScreenPalettes[o.phase] ? o.phase : 'night';
  var city = _startScreenCleanText(o.city, 12);
  var W = Math.max(320, Math.min(3840, Math.round(Number(w) || 1280)));
  var H = Math.max(240, Math.min(2160, Math.round(Number(h) || 720)));
  var rnd = startScreenRng(seed);
  var horizon = Math.round(H * 0.815);         // 江面从这里往下
  var shore = Math.round(H * 0.685);           // 楼群脚下、江岸线
  var walkTop = Math.round(H * 0.695);         // 江岸步道上沿
  var stars = [];
  var starN = Math.min(160, Math.round(W / 9));
  for (var i = 0; i < starN; i++) {
    stars.push({ x: rnd() * W, y: Math.pow(rnd(), 1.6) * H * 0.46,
      r: 0.5 + rnd() * 1.5, phase: rnd() * 6.283, spark: rnd() > 0.94 });
  }
  var clouds = [];
  for (i = 0; i < 9; i++) {
    clouds.push({ x: rnd() * W, y: H * (0.04 + rnd() * 0.30),
      w: W * (0.16 + rnd() * 0.26), h: H * (0.022 + rnd() * 0.03), a: 0.35 + rnd() * 0.5 });
  }
  function row(baseY, minH, maxH, minW, maxW, winChance, cap, cellW, cellH) {
    var list = [], x = -30 - rnd() * 40, wins = 0;
    while (x < W + 30 && list.length < cap) {
      var bw = minW + rnd() * (maxW - minW);
      var bh = minH + rnd() * (maxH - minH);
      var roofRoll = rnd();
      var b = { x: x, y: baseY - bh, w: bw, h: bh, windows: [],
        roof: roofRoll < 0.48 ? 'flat' : roofRoll < 0.70 ? 'setback'
          : roofRoll < 0.80 ? 'slope' : roofRoll < 0.90 ? 'spire' : 'antenna',
        tint: rnd(), beacon: rnd() > 0.86, strip: rnd() > 0.78,
        phase: rnd() * 6.283 };
      var cols = Math.max(1, Math.floor((bw - 8) / cellW));
      var rows = Math.max(1, Math.floor((bh - 12) / cellH));
      for (var c = 0; c < cols; c++) {
        for (var r = 0; r < rows; r++) {
          if (rnd() < winChance && wins < 820) {
            b.windows.push({
              x: x + 5 + c * cellW, y: b.y + 8 + r * cellH,
              w: cellW * 0.52, h: cellH * 0.52,
              warm: rnd() < 0.72, phase: rnd() * 6.283, tw: rnd()
            });
            wins++;
          }
        }
      }
      list.push(b);
      x += bw + 3 + rnd() * 14;
    }
    return list;
  }
  var far = row(shore, H * 0.20, H * 0.52, 30, 68, 0.24, 48, 12, 16);
  var near = row(shore + Math.round(H * 0.02), H * 0.13, H * 0.40, 48, 112, 0.32, 32, 15, 20);
  var winTotal = 0;
  far.concat(near).forEach(function (b) { winTotal += b.windows.length; });
  /* 地标塔：收分塔身加一圈圈灯带，天际线的锚点（在门店与旗舰之间） */
  var tower = { x: W * 0.568, w: Math.max(28, W * 0.033),
    top: H * 0.085, base: shore + H * 0.01 };
  /* 近景门店：左侧三家小店沿街排开，右侧旗舰店两层玻璃幕墙，
   * 右缘小炒馆裁切入画作前景。招牌、雨棚、店内食客都在绘制层。 */
  var shopDefs = [
    { name: '行无疆', color: '#f5c86b', awning: '#175c4a', fx: 0.290, fw: 0.100, ftop: 0.545, fbase: 0.722, kind: 'shop' },
    { name: '茶餐厅', color: '#ffd9a0', awning: '#8a3b34', fx: 0.398, fw: 0.092, ftop: 0.570, fbase: 0.732, kind: 'shop' },
    { name: '夜宵大排档', color: '#ff9d7a', awning: '#274b73', fx: 0.498, fw: 0.100, ftop: 0.540, fbase: 0.740, kind: 'shop' },
    { name: city ? '行无疆 · ' + city + '旗舰店' : '行无疆 · 旗舰店', color: '#f5c86b',
      awning: '#175c4a', fx: 0.612, fw: 0.315, ftop: 0.285, fbase: 0.785, kind: 'flagship' },
    { name: '小炒馆', color: '#a8e6cf', awning: '#5c2e4a', fx: 0.935, fw: 0.115, ftop: 0.460, fbase: 0.815, kind: 'foreground' }
  ];
  var shops = shopDefs.map(function (d) {
    var jitter = (rnd() - 0.5) * H * 0.006;
    return {
      x: d.fx * W, w: d.fw * W, y: d.ftop * H + jitter,
      h: (d.fbase - d.ftop) * H, base: d.fbase * H + jitter,
      name: d.name, color: d.color, awning: d.awning, kind: d.kind,
      phase: rnd() * 6.283, seed: Math.floor(rnd() * 1e9)
    };
  });
  var lamps = [0.272, 0.602, 0.918].map(function (fx) {
    return { x: fx * W, base: H * 0.798, h: H * 0.165, phase: rnd() * 6.283 };
  });
  var trees = [
    { x: W * 0.262, base: H * 0.745, h: H * 0.165 },
    { x: W * 0.598, base: H * 0.762, h: H * 0.185 },
    { x: W * 0.95, base: H * 0.79, h: H * 0.185 }
  ].map(function (t) { t.seed = Math.floor(rnd() * 1e9); return t; });
  /* 旗舰店门口排队的人：高矮衣色各异，站在绳栏后 */
  var queue = [];
  var coatColors = ['#31456b', '#5c3a3a', '#2e5245', '#6b5a34', '#3d3d5c', '#71452e', '#274b5c'];
  for (i = 0; i < 7; i++) {
    queue.push({ x: W * (0.668 + i * 0.0215) + (rnd() - 0.5) * 8,
      h: H * (0.074 + rnd() * 0.014), coat: coatColors[i % coatColors.length],
      phone: i === 2 || i === 5, phase: rnd() * 6.283 });
  }
  var boat = { x: W * 0.33, y: H * 0.866, w: W * 0.175, phase: rnd() * 6.283 };
  var bokeh = [];
  for (i = 0; i < 14; i++) {
    var edge = rnd();
    bokeh.push({
      x: edge < 0.5 ? rnd() * W * 0.16 : W * (0.86 + rnd() * 0.14),
      y: H * (0.55 + rnd() * 0.45), r: 14 + rnd() * 46,
      warm: rnd() < 0.8, a: 0.05 + rnd() * 0.10
    });
  }
  /* 日月位置随时段走：清晨东边低悬、白天高悬、黄昏西边落下、夜里月亮 */
  var orbPos = {
    dawn: { x: W * 0.30, y: H * 0.40 }, day: { x: W * 0.88, y: H * 0.13 },
    dusk: { x: W * 0.235, y: H * 0.445 }, night: { x: W * 0.858, y: H * 0.112 }
  }[phase];
  return {
    w: W, h: H, horizon: horizon, shore: shore, walkTop: walkTop,
    phase: phase, city: city,
    palette: startScreenPalette(phase),
    moon: { x: orbPos.x, y: orbPos.y, r: Math.max(20, H * 0.036) },
    stars: stars, clouds: clouds, far: far, near: near, tower: tower,
    shops: shops, lamps: lamps, trees: trees, queue: queue,
    boat: boat, bokeh: bokeh,
    windowTotal: winTotal
  };
}

/* ---------------- 覆盖层文案与样式 ---------------- */
function startScreenCSS() {
  var serif = '"Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC","SimSun",serif';
  var sans = '"PingFang SC","Microsoft YaHei","Noto Sans CJK SC",system-ui,sans-serif';
  return [
    /* 令牌：江夜深蓝 #06142e / 墨绿 #175c4a / 黄铜金 #c9a45c /
       金箔 #f2cf8b / 暖白 #f6ecd8 / 灯火琥珀 #ffb85c / 朱红印 #b03a2e。
       构图不对称：标题与菜单靠左成列，右侧留给旗舰店的灯火；
       大胆只花在旗舰店玻璃幕墙与金箔大字上，其余克制。 */
    '#twin-start-screen{position:fixed;inset:0;width:100vw;height:100vh;height:100dvh;z-index:99990;overflow:hidden;background:#0a1626;',
    'background:#050d24;color:#f6ecd8;font-family:' + sans + ';',
    'opacity:1;transition:opacity .62s ease}',
    '#twin-start-screen.ss-leaving{opacity:0;pointer-events:none}',
    '#twin-start-screen [hidden]{display:none!important}',
    '#twin-start-screen canvas.ss-night{position:absolute;inset:0;width:100%;height:100%;display:block;',
    'animation:ss-canvas-in 2.8s cubic-bezier(.22,.61,.21,1) both;transition:transform .62s ease}',
    '@keyframes ss-canvas-in{from{transform:scale(1.05)}to{transform:scale(1)}}',
    '#twin-start-screen .ss-veil{position:absolute;inset:0;pointer-events:none;',
    'background:linear-gradient(90deg,rgba(3,8,24,.74) 0%,rgba(3,8,24,.42) 30%,rgba(3,8,24,0) 52%),',
    'linear-gradient(180deg,rgba(3,8,24,.42) 0%,rgba(3,8,24,0) 24%,rgba(3,8,24,0) 66%,rgba(3,8,24,.58) 100%),',
    'radial-gradient(ellipse 105% 88% at 58% 44%,rgba(3,8,24,0) 55%,rgba(2,6,18,.5) 100%)}',
    /* 左缘竖排题字，像店门口的竖匾 */
    '#twin-start-screen .ss-eyebrow{position:absolute;left:40px;top:15vh;margin:0;',
    'writing-mode:vertical-rl;font-family:' + serif + ';font-size:15px;letter-spacing:.52em;',
    'color:#d8b978;text-shadow:0 2px 14px rgba(3,8,24,.9)}',
    '#twin-start-screen .ss-eyebrow::after{content:"";display:block;width:1px;height:74px;',
    'margin:20px auto 0;background:linear-gradient(180deg,rgba(201,164,92,.85),transparent)}',
    '#twin-start-screen .ss-main{position:absolute;inset:0;display:flex;flex-direction:column;',
    'align-items:flex-start;justify-content:flex-start;text-align:left;',
    'padding:7.2vh 24px 70px 118px;box-sizing:border-box;',
    'transition:opacity .4s ease,transform .62s ease}',
    '#twin-start-screen .ss-brandrow{display:flex;align-items:flex-end;gap:20px}',
    '#twin-start-screen .ss-brand{margin:0;font-family:' + serif + ';font-weight:900;',
    'font-size:min(104px,10.5vw);line-height:1.04;letter-spacing:.1em;',
    'background:linear-gradient(178deg,#fff8e2 4%,#f6d894 38%,#e3ac4e 68%,#a8742a 100%);',
    '-webkit-background-clip:text;background-clip:text;color:transparent;',
    'filter:drop-shadow(0 3px 0 rgba(90,55,8,.55)) drop-shadow(0 14px 34px rgba(245,200,107,.30))}',
    '#twin-start-screen .ss-seal{display:inline-flex;align-items:center;justify-content:center;',
    'width:42px;height:42px;margin-bottom:13px;border-radius:7px;transform:rotate(-4deg);',
    'background:linear-gradient(150deg,#c24534,#9c2f22);color:#fdf3e3;',
    'font-family:' + serif + ';font-size:27px;font-weight:700;line-height:1;',
    'box-shadow:inset 0 0 0 2px rgba(253,243,227,.55),inset 0 0 0 5px rgba(156,47,34,.9),',
    '0 8px 22px rgba(0,0,0,.45)}',
    '#twin-start-screen .ss-company{margin:12px 0 0 4px;font-size:16.5px;letter-spacing:.46em;',
    'color:#efe3c8;text-shadow:0 2px 14px rgba(3,8,24,.92)}',
    '#twin-start-screen .ss-rule{width:348px;max-width:60vw;height:1px;margin:16px 0 14px 4px;',
    'background:linear-gradient(90deg,#c9a45c,rgba(201,164,92,.35) 62%,transparent)}',
    '#twin-start-screen .ss-moment{margin:0 0 10px 4px;display:inline-block;padding:5px 14px 5px 12px;',
    'border:1px solid rgba(201,164,92,.5);border-radius:3px;background:rgba(6,16,40,.55);',
    'backdrop-filter:blur(3px);font-family:' + serif + ';font-size:14.5px;letter-spacing:.14em;',
    'color:#ecd9ac;text-shadow:0 1px 8px rgba(3,8,24,.8)}',
    '#twin-start-screen .ss-line{margin:0 0 0 4px;font-family:' + serif + ';font-size:16px;',
    'line-height:1.82;letter-spacing:.06em;color:#e9dfc9;',
    'text-shadow:0 2px 16px rgba(3,8,24,.95),0 0 5px rgba(3,8,24,.9)}',
    '#twin-start-screen .ss-actions{margin-top:19px;display:flex;flex-direction:column;',
    'align-items:stretch;gap:10px;width:424px;max-width:88vw}',
    /* 主菜单：左对齐的门牌式按钮，悬停时向右探出半步、灯光亮起 */
    '#twin-start-screen button.ss-btn{cursor:pointer;text-align:left;padding:11px 22px 10px 26px;',
    'border-radius:4px;font-family:inherit;position:relative;',
    'transition:transform .18s ease,box-shadow .18s ease,background .18s ease,filter .18s ease}',
    '#twin-start-screen button.ss-btn .ss-btn-label{display:block;font-family:' + serif + ';',
    'font-size:20px;font-weight:700;letter-spacing:.34em;line-height:1.35}',
    '#twin-start-screen button.ss-btn .ss-btn-sub{display:block;margin-top:3px;font-size:12.5px;',
    'letter-spacing:.14em;line-height:1.5}',
    '#twin-start-screen button.ss-primary{border:1px solid #e9c67c;color:#2c1d05;',
    'background:linear-gradient(180deg,#f4d488 0%,#e8b85c 55%,#cf983c 100%);',
    'box-shadow:inset 0 0 0 1px rgba(255,248,226,.65),inset 3px 0 0 #8a5f14,',
    '0 14px 38px rgba(232,184,92,.34)}',
    '#twin-start-screen button.ss-primary .ss-btn-sub{color:rgba(60,40,8,.78)}',
    '#twin-start-screen button.ss-primary:hover{transform:translateX(5px);filter:brightness(1.06);',
    'box-shadow:inset 0 0 0 1px rgba(255,248,226,.8),inset 3px 0 0 #8a5f14,',
    '0 18px 46px rgba(232,184,92,.48)}',
    '#twin-start-screen button.ss-ghost{border:1px solid rgba(201,164,92,.5);color:#f0e4c9;',
    'background:rgba(7,20,40,.58);backdrop-filter:blur(5px);',
    'box-shadow:inset 3px 0 0 rgba(201,164,92,.65)}',
    '#twin-start-screen button.ss-ghost .ss-btn-sub{color:#a9b6d4}',
    '#twin-start-screen button.ss-ghost:hover{transform:translateX(5px);',
    'background:rgba(18,40,78,.72);box-shadow:inset 3px 0 0 #e8b85c,0 12px 32px rgba(3,8,24,.5)}',
    '#twin-start-screen button.ss-btn:active{transform:translateX(2px)}',
    '#twin-start-screen button.ss-btn:focus-visible{outline:2px solid #ffe1a1;outline-offset:3px}',
    /* 存档账本：墨绿账页、横线、朱红小印 */
    '#twin-start-screen .ss-ledger{position:relative;padding:11px 18px 9px 20px;border-radius:4px;',
    'border:1px solid rgba(201,164,92,.42);border-left:3px solid #1d6a54;',
    'background:linear-gradient(165deg,rgba(10,34,30,.78),rgba(7,18,38,.82));',
    'backdrop-filter:blur(5px);box-shadow:0 16px 40px rgba(3,8,24,.45)}',
    '#twin-start-screen .ss-ledger::before{content:"";position:absolute;inset:0;border-radius:4px;',
    'pointer-events:none;background:repeating-linear-gradient(180deg,transparent 0 27px,',
    'rgba(201,164,92,.09) 27px 28px)}',
    '#twin-start-screen .ss-ledger-head{display:flex;align-items:center;gap:10px;margin:0 0 7px;',
    'font-family:' + serif + ';font-size:13.5px;letter-spacing:.4em;color:#d8b978}',
    '#twin-start-screen .ss-ledger-head .ss-seal-mini{display:inline-flex;align-items:center;',
    'justify-content:center;width:19px;height:19px;border-radius:3px;transform:rotate(-4deg);',
    'background:linear-gradient(150deg,#c24534,#9c2f22);color:#fdf3e3;font-size:11px;',
    'letter-spacing:0;box-shadow:inset 0 0 0 1px rgba(253,243,227,.5)}',
    '#twin-start-screen .ss-saveinfo{position:relative;margin:0;font-family:' + serif + ';',
    'font-size:14px;line-height:1.75;color:#f3e9d2;letter-spacing:.02em}',
    '#twin-start-screen .ss-saveinfo b{color:#f5c86b;font-weight:700}',
    '#twin-start-screen .ss-saveinfo .ss-savedat{font-size:12.5px;color:#9fb0d2;letter-spacing:.06em}',
    '#twin-start-screen .ss-glance{position:relative;margin:8px 0 2px;padding-top:8px;',
    'border-top:1px dashed rgba(201,164,92,.35);font-size:13px;line-height:1.72;color:#b9c6e2}',
    '#twin-start-screen .ss-glance span{display:block}',
    '#twin-start-screen .ss-notice{margin:0;font-size:14px;line-height:1.85;color:#ffd9a0;',
    'padding:11px 16px;border:1px dashed rgba(201,164,92,.55);border-radius:4px;',
    'background:rgba(6,16,40,.66);backdrop-filter:blur(4px)}',
    '#twin-start-screen .ss-confirm{padding:20px 24px;border-radius:4px;',
    'border:1px solid rgba(201,164,92,.5);border-left:3px solid #b03a2e;',
    'background:linear-gradient(165deg,rgba(16,24,48,.88),rgba(7,18,38,.9));',
    'backdrop-filter:blur(6px);box-shadow:0 20px 50px rgba(3,8,24,.55)}',
    '#twin-start-screen .ss-confirm p{margin:0 0 18px;font-family:' + serif + ';',
    'font-size:15.5px;line-height:1.95;color:#f3e9d2}',
    '#twin-start-screen .ss-confirm .ss-row{display:flex;gap:12px;flex-wrap:wrap}',
    '#twin-start-screen .ss-confirm button.ss-btn{padding:11px 22px}',
    '#twin-start-screen .ss-confirm button.ss-btn .ss-btn-label{font-size:16.5px;letter-spacing:.22em}',
    '#twin-start-screen .ss-skip{margin:15px 0 0 4px;display:flex;align-items:center;gap:9px;',
    'font-size:13.5px;color:#93a3c9;cursor:pointer;user-select:none;',
    'text-shadow:0 1px 10px rgba(3,8,24,.9)}',
    '#twin-start-screen .ss-skip input{width:16px;height:16px;accent-color:#e9bd63;cursor:pointer}',
    '#twin-start-screen .ss-foot{position:absolute;left:0;right:0;bottom:0;display:flex;',
    'justify-content:space-between;align-items:flex-end;padding:20px 30px;box-sizing:border-box;',
    'font-size:12.5px;letter-spacing:.12em;color:#8496bd;pointer-events:none;',
    'text-shadow:0 1px 10px rgba(3,8,24,.9);transition:opacity .3s ease}',
    '#twin-start-screen .ss-foot .ss-ver{font-family:' + serif + ';letter-spacing:.22em;color:#c9a45c}',
    /* 白天/清晨：亮空下字色压深、金箔转古铜，仍读得清 */
    '#twin-start-screen[data-phase="day"] .ss-veil,#twin-start-screen[data-phase="dawn"] .ss-veil{',
    'background:linear-gradient(90deg,rgba(240,248,255,.55) 0%,rgba(240,248,255,.22) 32%,rgba(240,248,255,0) 54%),',
    'linear-gradient(180deg,rgba(255,255,255,.18) 0%,rgba(255,255,255,0) 26%,rgba(20,40,80,0) 68%,rgba(16,36,72,.42) 100%)}',
    '#twin-start-screen[data-phase="day"] .ss-brand,#twin-start-screen[data-phase="dawn"] .ss-brand{',
    'background:linear-gradient(178deg,#8a5f14 6%,#c9963c 48%,#7c5210 100%);',
    '-webkit-background-clip:text;background-clip:text;',
    'filter:drop-shadow(0 2px 0 rgba(255,255,255,.45)) drop-shadow(0 10px 26px rgba(120,85,20,.35))}',
    '#twin-start-screen[data-phase="day"] .ss-company,#twin-start-screen[data-phase="dawn"] .ss-company{color:#1d3a66;text-shadow:0 1px 10px rgba(255,255,255,.7)}',
    '#twin-start-screen[data-phase="day"] .ss-line,#twin-start-screen[data-phase="dawn"] .ss-line{color:#24406e;text-shadow:0 1px 12px rgba(255,255,255,.75)}',
    '#twin-start-screen[data-phase="day"] .ss-eyebrow,#twin-start-screen[data-phase="dawn"] .ss-eyebrow{color:#8a5f14;text-shadow:0 1px 10px rgba(255,255,255,.7)}',
    '#twin-start-screen[data-phase="day"] .ss-moment,#twin-start-screen[data-phase="dawn"] .ss-moment{color:#6e4c0e;background:rgba(255,252,240,.62);border-color:rgba(138,95,20,.55);text-shadow:none}',
    '#twin-start-screen[data-phase="day"] .ss-skip,#twin-start-screen[data-phase="dawn"] .ss-skip{color:#33507e;text-shadow:0 1px 10px rgba(255,255,255,.7)}',
    '#twin-start-screen[data-phase="day"] .ss-foot,#twin-start-screen[data-phase="dawn"] .ss-foot{color:#33507e;text-shadow:0 1px 10px rgba(255,255,255,.65)}',
    '#twin-start-screen[data-phase="day"] .ss-foot .ss-ver,#twin-start-screen[data-phase="dawn"] .ss-foot .ss-ver{color:#8a5f14}',
    /* 入场：一个编排时刻——画面缓推、标题落定、菜单依次亮起 */
    '@keyframes ss-rise{from{opacity:0;transform:translateY(18px)}to{opacity:1;transform:none}}',
    '#twin-start-screen .ss-main>*{animation:ss-rise .85s cubic-bezier(.22,.61,.21,1) both}',
    '#twin-start-screen .ss-main>*:nth-child(1){animation-delay:.10s}',
    '#twin-start-screen .ss-main>*:nth-child(2){animation-delay:.22s}',
    '#twin-start-screen .ss-main>*:nth-child(3){animation-delay:.34s}',
    '#twin-start-screen .ss-main>*:nth-child(4){animation-delay:.46s}',
    '#twin-start-screen .ss-main>*:nth-child(5){animation-delay:.58s}',
    '#twin-start-screen .ss-main>*:nth-child(6){animation-delay:.72s}',
    '#twin-start-screen .ss-main>*:nth-child(7){animation-delay:.86s}',
    '#twin-start-screen .ss-main>*:nth-child(8){animation-delay:1s}',
    /* 进入转场：画面缓缓推近旗舰店、字幕退场，点按可跳过 */
    '#twin-start-screen.ss-leaving canvas.ss-night{animation:none;transform:scale(1.08)}',
    '#twin-start-screen.ss-leaving .ss-main{opacity:0;transform:translateY(-16px)}',
    '#twin-start-screen.ss-leaving .ss-eyebrow{opacity:0}',
    '#twin-start-screen.ss-leaving .ss-foot{opacity:0}',
    '#twin-start-screen .ss-eyebrow{transition:opacity .3s ease}',
    '@media (max-width:900px){#twin-start-screen .ss-eyebrow{display:none}',
    '#twin-start-screen .ss-main{padding:8vh 20px 76px 30px}',
    '#twin-start-screen .ss-brand{font-size:min(78px,16vw)}',
    '#twin-start-screen .ss-seal{width:36px;height:36px;font-size:21px;margin-bottom:10px}}',
    '@media (max-height:720px){#twin-start-screen .ss-main{padding-top:5.5vh}',
    '#twin-start-screen .ss-brand{font-size:min(84px,10vw)}',
    '#twin-start-screen .ss-actions{margin-top:18px;gap:9px}',
    '#twin-start-screen .ss-line{font-size:15.5px;line-height:1.8}}',
    /* 首帧遮罩：金箔大字加朱红印，灯一盏盏亮起来 */
    '#twin-start-cover{position:fixed;inset:0;z-index:99995;display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;text-align:center;overflow:hidden;',
    'font-family:' + sans + ';color:#f6ecd8}',
    '#twin-start-cover .ss-cover-halo{position:absolute;left:50%;top:44%;width:110vmin;height:110vmin;',
    'transform:translate(-50%,-50%);pointer-events:none;',
    'background:radial-gradient(circle,rgba(255,205,120,.22) 0%,rgba(255,205,120,.07) 38%,rgba(255,205,120,0) 68%)}',
    '#twin-start-cover .ss-cover-brandrow{position:relative;display:flex;align-items:flex-end;gap:16px}',
    '#twin-start-cover .ss-cover-brand{margin:0;font-family:' + serif + ';font-weight:900;',
    'font-size:min(84px,12vw);letter-spacing:.12em;line-height:1.05;',
    'background:linear-gradient(178deg,#fff8e2 4%,#f6d894 40%,#e3ac4e 70%,#a8742a 100%);',
    '-webkit-background-clip:text;background-clip:text;color:transparent;',
    'filter:drop-shadow(0 12px 30px rgba(245,200,107,.32))}',
    '#twin-start-cover .ss-cover-seal{display:inline-flex;align-items:center;justify-content:center;',
    'width:38px;height:38px;margin-bottom:12px;border-radius:6px;transform:rotate(-4deg);',
    'background:linear-gradient(150deg,#c24534,#9c2f22);color:#fdf3e3;',
    'font-family:' + serif + ';font-size:22px;font-weight:700;',
    'box-shadow:inset 0 0 0 2px rgba(253,243,227,.55),0 8px 22px rgba(0,0,0,.4)}',
    '#twin-start-cover .ss-cover-company{position:relative;margin:16px 0 0;font-size:14.5px;',
    'letter-spacing:.46em;text-indent:.46em;color:#efe3c8;text-shadow:0 2px 14px rgba(3,8,24,.8)}',
    '#twin-start-cover .ss-cover-line{position:relative;margin:40px 0 0;font-family:' + serif + ';',
    'font-size:16px;letter-spacing:.26em;text-indent:.26em;color:#e9dfc9;',
    'text-shadow:0 2px 14px rgba(3,8,24,.85)}',
    '#twin-start-cover[data-phase="day"] .ss-cover-line,#twin-start-cover[data-phase="dawn"] .ss-cover-line{color:#24406e;text-shadow:0 1px 10px rgba(255,255,255,.65)}',
    '#twin-start-cover[data-phase="day"] .ss-cover-company,#twin-start-cover[data-phase="dawn"] .ss-cover-company{color:#1d3a66;text-shadow:0 1px 10px rgba(255,255,255,.65)}',
    '#twin-start-cover[data-phase="day"] .ss-cover-brand,#twin-start-cover[data-phase="dawn"] .ss-cover-brand{',
    'background:linear-gradient(178deg,#8a5f14 6%,#c9963c 48%,#7c5210 100%);',
    '-webkit-background-clip:text;background-clip:text}',
    '@keyframes ss-lantern{0%,100%{opacity:.22;transform:scale(.82)}50%{opacity:1;transform:scale(1)}}',
    '#twin-start-cover .ss-cover-dots{position:relative;margin-top:20px;display:flex;gap:14px}',
    '#twin-start-cover .ss-cover-dots i{width:8px;height:8px;border-radius:50%;background:#f5c86b;',
    'box-shadow:0 0 14px rgba(245,200,107,.9);animation:ss-lantern 1.5s ease-in-out infinite}',
    '#twin-start-cover .ss-cover-dots i:nth-child(2){animation-delay:.25s}',
    '#twin-start-cover .ss-cover-dots i:nth-child(3){animation-delay:.5s}',
    /* v3.13 提质感：字距与行长收住，长账目不断行乱跑，
       焦点双圈、禁用明说、勾选行整行好点，数字等宽对齐 */
    '#twin-start-screen ::selection{background:rgba(232,184,92,.42);color:#fff8e2}',
    '#twin-start-screen .ss-line{max-width:32em;text-wrap:pretty}',
    '#twin-start-screen .ss-company{white-space:nowrap}',
    '#twin-start-screen .ss-moment{max-width:88vw;overflow:hidden;text-overflow:ellipsis;white-space:nowrap;vertical-align:top}',
    '#twin-start-screen button.ss-btn{min-height:64px;box-sizing:border-box}',
    '#twin-start-screen button.ss-btn .ss-btn-label,#twin-start-screen button.ss-btn .ss-btn-sub{overflow-wrap:break-word}',
    '#twin-start-screen button.ss-btn:disabled{opacity:.5;cursor:not-allowed;transform:none;filter:saturate(.6)}',
    '#twin-start-screen button.ss-btn:focus-visible{outline:2px solid #ffe1a1;outline-offset:3px;box-shadow:0 0 0 6px rgba(232,184,92,.30),0 16px 42px rgba(3,8,24,.5)}',
    '#twin-start-screen .ss-ledger{font-variant-numeric:tabular-nums}',
    '#twin-start-screen .ss-saveinfo,#twin-start-screen .ss-glance{overflow-wrap:break-word}',
    '#twin-start-screen .ss-notice{text-wrap:pretty;overflow-wrap:break-word}',
    '#twin-start-screen .ss-confirm p{text-wrap:pretty;overflow-wrap:break-word}',
    '#twin-start-screen .ss-skip{min-height:38px;padding:6px 10px 6px 4px;margin-left:-2px;border-radius:4px;box-sizing:border-box}',
    '#twin-start-screen .ss-skip:hover{color:#e9dfc9}',
    '#twin-start-screen .ss-skip:focus-within{outline:2px solid #ffe1a1;outline-offset:2px}',
    '#twin-start-screen .ss-skip input{flex:none}',
    '#twin-start-screen .ss-foot{font-variant-numeric:tabular-nums}',
    '#twin-start-screen .ss-foot .ss-ver{white-space:nowrap}',
    '#twin-start-cover .ss-cover-line{max-width:88vw;text-wrap:balance;line-height:1.7}',
    '#twin-start-cover .ss-cover-company{white-space:nowrap}',
    /* v3.17 提质感：账本金脊与横线、按钮顶边柔光、题下刻度，
       昼夜两档都读得清；只动样子，不动入口与文案 */
    '#twin-start-screen .ss-ledger{box-shadow:inset 3px 0 0 rgba(232,184,92,.72),inset 0 1px 0 rgba(255,244,214,.20),0 18px 44px rgba(3,8,24,.48)}',
    '#twin-start-screen .ss-ledger-head{letter-spacing:.14em}',
    '#twin-start-screen button.ss-btn{box-shadow:inset 0 1px 0 rgba(255,244,214,.22),0 16px 42px rgba(3,8,24,.46)}',
    '#twin-start-screen button.ss-btn .ss-btn-sub{line-height:1.6;text-wrap:pretty}',
    '#twin-start-screen .ss-line{line-height:1.85}',
    '#twin-start-screen .ss-moment{font-variant-numeric:tabular-nums}',
    '#twin-start-screen .ss-notice{line-height:1.75}',
    '#twin-start-screen .ss-foot{color:#a9b6d4;line-height:1.7}',
    '#twin-start-cover .ss-cover-line{text-wrap:balance}',
    '@media (hover:none){#twin-start-screen button.ss-primary:hover,#twin-start-screen button.ss-ghost:hover{transform:none}}',
    /* 本版提质感：标题金箔细纹缓缓走光、账本纸纹与缝线边、
       街景时段小牌（选中靠实心点+粗字+下划金线，不只靠颜色） */
    '@keyframes ss-foil{from{background-position:0% 0,0 0}to{background-position:100% 0,0 0}}',
    '#twin-start-screen .ss-brand{background-image:repeating-linear-gradient(115deg,rgba(255,255,255,.20) 0 2px,rgba(255,255,255,0) 2px 7px),linear-gradient(178deg,#fff8e2 4%,#f6d894 38%,#e3ac4e 68%,#a8742a 100%);background-size:220% 100%,100% 100%;animation:ss-foil 9s ease-in-out infinite alternate}',
    '#twin-start-screen[data-phase="day"] .ss-brand,#twin-start-screen[data-phase="dawn"] .ss-brand{background-image:repeating-linear-gradient(115deg,rgba(255,246,220,.35) 0 2px,rgba(255,246,220,0) 2px 7px),linear-gradient(178deg,#8a5f14 6%,#c9963c 48%,#7c5210 100%);background-size:220% 100%,100% 100%}',
    '#twin-start-cover .ss-cover-brand{background-image:repeating-linear-gradient(115deg,rgba(255,255,255,.18) 0 2px,rgba(255,255,255,0) 2px 7px),linear-gradient(178deg,#fff8e2 4%,#f6d894 40%,#e3ac4e 70%,#a8742a 100%);background-size:220% 100%,100% 100%;animation:ss-foil 9s ease-in-out infinite alternate}',
    '#twin-start-screen .ss-ledger{background-image:repeating-linear-gradient(93deg,rgba(246,236,216,.035) 0 1px,rgba(246,236,216,0) 1px 5px),linear-gradient(165deg,rgba(10,34,30,.80),rgba(7,18,38,.84))}',
    '#twin-start-screen .ss-ledger::after{content:"";position:absolute;inset:5px;border-radius:3px;pointer-events:none;border:1px dashed rgba(201,164,92,.22)}',
    '#twin-start-screen canvas.ss-night{transition:transform .62s ease,opacity .28s ease}',
    '#twin-start-screen canvas.ss-night.ss-phase-fading{opacity:.45}',
    '#twin-start-screen .ss-phase-dock{position:absolute;right:30px;bottom:58px;display:flex;align-items:center;gap:6px;padding:6px;border-radius:6px;border:1px solid rgba(201,164,92,.45);background:rgba(6,16,40,.58);backdrop-filter:blur(6px);box-shadow:0 14px 36px rgba(3,8,24,.45);transition:opacity .3s ease}',
    '#twin-start-screen .ss-phase-label{font-family:' + serif + ';font-size:13px;letter-spacing:.3em;text-indent:.3em;color:#d8b978;padding:0 4px 0 8px}',
    '#twin-start-screen button.ss-phase-btn{cursor:pointer;min-height:44px;min-width:62px;padding:0 12px;border-radius:4px;border:1px solid transparent;background:transparent;color:#e9dfc9;font-family:inherit;font-size:14px;letter-spacing:.14em;transition:transform .18s ease,background .18s ease,border-color .18s ease}',
    '#twin-start-screen button.ss-phase-btn::before{content:"○ ";font-size:11px;vertical-align:2px}',
    '#twin-start-screen button.ss-phase-btn:hover{transform:translateY(-1px);background:rgba(232,184,92,.14)}',
    '#twin-start-screen button.ss-phase-btn[aria-pressed="true"]{font-weight:700;color:#fff3d0;border-color:rgba(233,198,124,.85);background:rgba(232,184,92,.20);box-shadow:inset 0 -3px 0 #e8b85c}',
    '#twin-start-screen button.ss-phase-btn[aria-pressed="true"]::before{content:"● "}',
    '#twin-start-screen button.ss-phase-btn:focus-visible{outline:2px solid #ffe1a1;outline-offset:2px}',
    '#twin-start-screen[data-phase="day"] .ss-phase-dock,#twin-start-screen[data-phase="dawn"] .ss-phase-dock{background:rgba(255,252,240,.66);border-color:rgba(138,95,20,.5)}',
    '#twin-start-screen[data-phase="day"] .ss-phase-label,#twin-start-screen[data-phase="dawn"] .ss-phase-label{color:#8a5f14}',
    '#twin-start-screen[data-phase="day"] button.ss-phase-btn,#twin-start-screen[data-phase="dawn"] button.ss-phase-btn{color:#24406e}',
    '#twin-start-screen[data-phase="day"] button.ss-phase-btn[aria-pressed="true"],#twin-start-screen[data-phase="dawn"] button.ss-phase-btn[aria-pressed="true"]{color:#5c3f08;background:rgba(201,150,60,.22);border-color:rgba(138,95,20,.8);box-shadow:inset 0 -3px 0 #a8742a}',
    '#twin-start-screen.ss-leaving .ss-phase-dock{opacity:0;pointer-events:none}',
    '@media (max-width:900px){#twin-start-screen .ss-phase-dock{right:16px;bottom:52px}#twin-start-screen button.ss-phase-btn{min-width:54px;padding:0 8px}}',
    '@media (hover:none){#twin-start-screen button.ss-phase-btn:hover{transform:none}}',
    /* v3.21 提质感：晨光金脊、菜单底线刻度、账本缝线再亮半档，
       选中靠粗字加金线加实心点，不只靠颜色；只动样子 */
    '#twin-start-screen .ss-ledger{box-shadow:inset 4px 0 0 rgba(239,194,107,.80),inset 0 1px 0 rgba(255,246,220,.24),0 20px 48px rgba(3,8,24,.52)}',
    '#twin-start-screen button.ss-btn{box-shadow:inset 4px 0 0 rgba(239,194,107,.55),inset 0 1px 0 rgba(255,246,220,.24),0 16px 44px rgba(3,8,24,.48)}',
    '#twin-start-screen button.ss-primary{box-shadow:inset 4px 0 0 #8a5f14,inset 0 -2px 0 rgba(138,95,20,.55),0 16px 42px rgba(239,194,107,.38)}',
    '#twin-start-screen .ss-rule{background:linear-gradient(90deg,#efc26b,#35d0a5 58%,transparent)}',
    '#twin-start-screen .ss-foot{color:#b7c8e4}',
    '#twin-start-screen button.ss-phase-btn[aria-pressed="true"]{box-shadow:inset 0 -3px 0 #efc26b,inset 4px 0 0 rgba(239,194,107,.75)}',
    /* v3.25 提质感：铜牌浮雕、账本数字等宽、菜单够得着；
       选中靠粗字加金线加浮雕，不只靠颜色；只动样子 */
    '#twin-start-screen button.ss-btn{min-height:64px;touch-action:manipulation;box-shadow:inset 4px 0 0 rgba(217,164,91,.62),inset 0 1px 0 rgba(255,233,188,.42),inset 0 -2px 0 rgba(90,55,8,.55),0 16px 44px rgba(3,8,24,.48)}',
    '#twin-start-screen .ss-ledger{box-shadow:inset 4px 0 0 rgba(217,164,91,.82),inset 0 1px 0 rgba(255,233,188,.30),0 20px 48px rgba(3,8,24,.52);font-variant-numeric:tabular-nums}',
    '#twin-start-screen .ss-saveinfo b{white-space:nowrap;font-variant-numeric:tabular-nums}',
    '#twin-start-screen .ss-skip{min-height:44px;touch-action:manipulation}',
    '#twin-start-screen .ss-skip input{width:20px;height:20px}',
    '@media (prefers-reduced-motion:reduce){#twin-start-screen{transition:none}',
    '#twin-start-screen .ss-brand,#twin-start-cover .ss-cover-brand{animation:none}',
    '#twin-start-screen canvas.ss-night{transition:none}',
    '#twin-start-screen button.ss-phase-btn{transition:none}',
    '#twin-start-screen button.ss-btn{transition:none}',
    '#twin-start-screen .ss-main>*{animation:none}',
    '#twin-start-screen canvas.ss-night{animation:none;transition:none}',
    '#twin-start-screen .ss-main{transition:none}',
    '#twin-start-cover .ss-cover-dots i{animation:none;opacity:.85}}'
  ].join('');
}
/* 覆盖层内层 HTML（纯字符串，可测文案）；info 决定入口局面，
 * moment 决定昼夜开场白（不给就按存档时刻/本地时间现算） */
function startScreenHTML(info, version, moment) {
  var plan = startScreenEntryPlan(info);
  var ver = (typeof version === 'string' && version) ? version : startScreenVersionText();
  var mo = (moment && moment.line && moment.word) ? moment : startScreenMoment(info);
  var h = '';
  h += '<canvas class="ss-night" data-ss="canvas" aria-hidden="true"></canvas>';
  h += '<div class="ss-veil" aria-hidden="true"></div>';
  h += '<p class="ss-eyebrow" aria-hidden="true">一座城的饭桌，由你来摆</p>';
  h += '<div class="ss-main">';
  h += '<div class="ss-brandrow"><h1 class="ss-brand">行无疆</h1>' +
    '<span class="ss-seal" aria-hidden="true">疆</span></div>';
  h += '<p class="ss-company">行无疆餐饮管理有限公司</p>';
  h += '<div class="ss-rule" aria-hidden="true"></div>';
  if (info && info.state === 'ok') {
    h += '<p class="ss-moment">' +
      startScreenEscapeHtml((info.city ? info.city + ' · ' : '') +
        info.dateText + ' ' + mo.clockText + ' · ' + mo.word) + '</p>';
  }
  h += '<p class="ss-line">' + mo.line + '</p>';
  h += '<div class="ss-actions" data-ss="actions">';
  if (info && info.state === 'broken') {
    h += '<p class="ss-notice" data-ss="broken">上次的经营记录读不出来了，可能是保存时出了岔子。' +
      '重新开始的话，会从头开一家新的。</p>';
  } else if (info && info.state === 'none') {
    h += '<p class="ss-notice" data-ss="fresh">' +
      ((mo.phase === 'dusk' || mo.phase === 'night')
        ? '第一家店的灯还没亮起来——今晚，就从这里开始。'
        : '第一家店的招牌还没挂起来——今天，就从这里开始。') + '</p>';
  }
  h += '<p class="ss-notice" data-ss="notice" role="status" aria-live="polite" hidden></p>';
  if (plan.showContinue) {
    h += '<button type="button" class="ss-btn ss-primary" data-ss="continue">' +
      '<span class="ss-btn-label">继续经营</span>' +
      '<span class="ss-btn-sub">推门进去，接着今晚的生意</span></button>';
    h += '<div class="ss-ledger"><p class="ss-ledger-head">经营账本' +
      '<span class="ss-seal-mini" aria-hidden="true">账</span></p>';
    h += '<p class="ss-saveinfo"><b>' + startScreenEscapeHtml(startScreenInfoLine(info)) + '</b>';
    if (info.savedAtText) {
      h += '<br><span class="ss-savedat">上次保存于 ' +
        startScreenEscapeHtml(info.savedAtText) + '</span>';
    }
    h += '</p>';
    var glance = startScreenGlanceLines(info);
    if (glance.length) {
      h += '<p class="ss-glance" data-ss="glance">';
      for (var gi = 0; gi < glance.length; gi++) {
        h += '<span>' + startScreenEscapeHtml(glance[gi]) + '</span>';
      }
      h += '</p>';
    }
    h += '</div>';
    h += '<button type="button" class="ss-btn ss-ghost" data-ss="start">' +
      '<span class="ss-btn-label">开始经营</span>' +
      '<span class="ss-btn-sub">换个开局，从第一家店再来</span></button>';
  } else {
    h += '<button type="button" class="ss-btn ss-primary" data-ss="start">' +
      '<span class="ss-btn-label">开始经营</span>' +
      '<span class="ss-btn-sub">从第一家店开始，摆下这一城的饭桌</span></button>';
  }
  h += '</div>';
  h += '<div class="ss-actions" data-ss="confirm" hidden>';
  h += '<div class="ss-confirm"><p data-ss="confirm-text">' +
    (info && info.state === 'broken'
      ? '读不出来的那份记录会被新的开局覆盖，之后再也找不回来。想好了再点。'
      : '重新开始后，现在这份经营记录会被覆盖：门店、账目、人手都从头来过，找不回来。') +
    '</p><div class="ss-row">' +
    '<button type="button" class="ss-btn ss-primary" data-ss="confirm-yes">' +
    '<span class="ss-btn-label">确认重新开始</span></button>' +
    '<button type="button" class="ss-btn ss-ghost" data-ss="confirm-no">' +
    '<span class="ss-btn-label">' +
    (plan.showContinue ? '先不，回去继续' : '先不') + '</span></button>' +
    '</div></div></div>';
  h += '<label class="ss-skip"><input type="checkbox" data-ss="skip">以后直接进入，不再显示这一屏</label>';
  h += '</div>';
  h += startScreenPhaseDockHTML(mo);
  h += '<div class="ss-foot"><span>回车进入 · Esc 进入</span>' +
    '<span class="ss-ver">' + startScreenEscapeHtml(ver) + '</span></div>';
  return h;
}

/* ---------------- 夜景绘制 ---------------- */
function _startScreenReducedMotion() {
  try {
    if (typeof matchMedia === 'function') {
      return !!matchMedia('(prefers-reduced-motion: reduce)').matches;
    }
  } catch (e) {}
  return false;
}
/* 绘制小工具：单测的假画布只有最基础的方法，缺的补空转，
 * 真浏览器里全是原生方法，不受影响。 */
function _startScreenGuardCtx(ctx) {
  var names = ['save', 'restore', 'translate', 'rotate', 'scale', 'moveTo',
    'lineTo', 'quadraticCurveTo', 'bezierCurveTo', 'closePath', 'stroke',
    'rect', 'clip', 'ellipse', 'setLineDash'];
  for (var i = 0; i < names.length; i++) {
    if (typeof ctx[names[i]] !== 'function') {
      (function (n) { ctx[n] = function () {}; })(names[i]);
    }
  }
  if (typeof ctx.measureText !== 'function') {
    ctx.measureText = function (t) { return { width: String(t || '').length * 10 }; };
  }
  return ctx;
}
function _ssRoundPath(ctx, x, y, w, h, r) {
  r = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + w - r, y); ctx.quadraticCurveTo(x + w, y, x + w, y + r);
  ctx.lineTo(x + w, y + h - r); ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
  ctx.lineTo(x + r, y + h); ctx.quadraticCurveTo(x, y + h, x, y + h - r);
  ctx.lineTo(x, y + r); ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}
function _ssGlow(ctx, x, y, r, hex, a) {
  if (!(r > 0) || !(a > 0)) return;
  var g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, _startScreenAlpha(hex, a));
  g.addColorStop(0.45, _startScreenAlpha(hex, a * 0.38));
  g.addColorStop(1, _startScreenAlpha(hex, 0));
  ctx.fillStyle = g;
  ctx.fillRect(x - r, y - r, r * 2, r * 2);
}
function _ssPoly(ctx, pts, fill) {
  ctx.beginPath();
  ctx.moveTo(pts[0][0], pts[0][1]);
  for (var i = 1; i < pts.length; i++) ctx.lineTo(pts[i][0], pts[i][1]);
  ctx.closePath();
  if (fill) { ctx.fillStyle = fill; ctx.fill(); }
}
/* 站着的人（排队/门口）：头、肩背、衣摆、双腿，剪影即可 */
function _ssPerson(ctx, x, baseY, h, coat, phone) {
  var headR = h * 0.085, shoulderY = baseY - h * 0.80, hipY = baseY - h * 0.42;
  ctx.fillStyle = coat;
  ctx.beginPath(); ctx.arc(x, baseY - h + headR, headR, 0, 6.283); ctx.fill();
  _ssPoly(ctx, [[x - h * 0.13, hipY], [x - h * 0.105, shoulderY],
    [x + h * 0.105, shoulderY], [x + h * 0.13, hipY]], coat);
  ctx.strokeStyle = coat; ctx.lineWidth = Math.max(2, h * 0.055); ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(x - h * 0.05, hipY); ctx.lineTo(x - h * 0.065, baseY);
  ctx.moveTo(x + h * 0.05, hipY); ctx.lineTo(x + h * 0.075, baseY);
  ctx.stroke();
  if (phone) {
    ctx.fillStyle = 'rgba(190,220,255,.95)';
    ctx.fillRect(x + h * 0.10, shoulderY + h * 0.10, h * 0.045, h * 0.07);
    _ssGlow(ctx, x + h * 0.12, shoulderY + h * 0.13, h * 0.16, '#b9d9f2', 0.35);
  }
}
/* 坐着的食客：头与肩的剪影，配一张桌子就是一桌人 */
function _ssDiner(ctx, x, y, s, ink) {
  ctx.fillStyle = ink;
  ctx.beginPath(); ctx.arc(x, y - s * 0.40, s * 0.20, 0, 6.283); ctx.fill();
  ctx.beginPath();
  ctx.arc(x, y + s * 0.38, s * 0.50, Math.PI * 1.06, Math.PI * 1.94);
  ctx.closePath(); ctx.fill();
  ctx.fillRect(x - s * 0.09, y - s * 0.30, s * 0.18, s * 0.24);
}
function _ssTableSet(ctx, x, y, s, ink, rnd) {
  /* 桌：椭圆桌面加桌腿，桌上碗碟一点暖光；两侧食客与椅背 */
  ctx.fillStyle = ink;
  ctx.fillRect(x - s * 1.06, y + s * 0.10, s * 0.14, s * 0.62);
  ctx.fillRect(x + s * 0.92, y + s * 0.10, s * 0.14, s * 0.62);
  ctx.fillRect(x - s * 0.05, y, s * 0.10, s * 0.72);
  ctx.beginPath(); ctx.ellipse(x, y, s * 0.56, s * 0.16, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(255,244,214,.9)';
  ctx.beginPath(); ctx.ellipse(x, y - s * 0.03, s * 0.34, s * 0.08, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(120,60,30,.85)';
  ctx.beginPath(); ctx.arc(x - s * 0.16, y - s * 0.06, s * 0.07, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(x + s * 0.18, y - s * 0.05, s * 0.06, 0, 6.283); ctx.fill();
  _ssDiner(ctx, x - s * 0.74, y + s * 0.08, s * 1.02, ink);
  if (rnd() > 0.18) _ssDiner(ctx, x + s * 0.74, y + s * 0.08, s * 1.02, ink);
}
/* 吊灯：线、灯罩、灯泡与一团暖光 */
function _ssPendant(ctx, x, topY, drop, s, pal) {
  ctx.strokeStyle = 'rgba(40,26,14,.75)'; ctx.lineWidth = Math.max(1, s * 0.05);
  ctx.beginPath(); ctx.moveTo(x, topY); ctx.lineTo(x, topY + drop); ctx.stroke();
  var shadeY = topY + drop;
  _ssPoly(ctx, [[x - s * 0.42, shadeY + s * 0.34], [x - s * 0.16, shadeY],
    [x + s * 0.16, shadeY], [x + s * 0.42, shadeY + s * 0.34]], '#2c2118');
  ctx.fillStyle = '#fff3d0';
  ctx.beginPath(); ctx.arc(x, shadeY + s * 0.40, s * 0.13, 0, 6.283); ctx.fill();
  _ssGlow(ctx, x, shadeY + s * 0.44, s * 1.7, '#ffbe6e', 0.34 * pal.lampGlow + 0.10);
  /* 灯下光锥：暖光一层层落到桌面，室内不再一片平黄 */
  var cone = ctx.createLinearGradient(0, shadeY, 0, shadeY + s * 2.6);
  cone.addColorStop(0, _startScreenAlpha('#ffcf87', 0.20 * pal.lampGlow + 0.05));
  cone.addColorStop(1, _startScreenAlpha('#ffcf87', 0));
  _ssPoly(ctx, [[x - s * 0.30, shadeY + s * 0.36], [x + s * 0.30, shadeY + s * 0.36],
    [x + s * 1.05, shadeY + s * 2.6], [x - s * 1.05, shadeY + s * 2.6]], cone);
}
function _ssLantern(ctx, x, y, r, pal, color) {
  _ssGlow(ctx, x, y, r * 3.4, color || '#ff9d5c', 0.30 * pal.lampGlow);
  var g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.35, r * 0.1, x, y, r * 1.15);
  g.addColorStop(0, '#ffd9a0'); g.addColorStop(0.55, color || '#d94f30');
  g.addColorStop(1, '#8a2a1a');
  ctx.fillStyle = g;
  ctx.beginPath(); ctx.ellipse(x, y, r * 0.86, r, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = 'rgba(90,30,16,.5)'; ctx.lineWidth = 1;
  for (var i = -2; i <= 2; i++) {
    ctx.beginPath();
    ctx.ellipse(x, y, Math.max(1, r * 0.86 * Math.cos(i * 0.42)), r, 0, 0, 6.283);
    ctx.stroke();
  }
  ctx.fillStyle = '#c9a45c';
  ctx.fillRect(x - r * 0.3, y - r - 3, r * 0.6, 4);
  ctx.fillRect(x - r * 0.3, y + r - 1, r * 0.6, 4);
  ctx.strokeStyle = '#c24534'; ctx.lineWidth = 1.6;
  ctx.beginPath(); ctx.moveTo(x, y + r + 3); ctx.lineTo(x, y + r * 1.55); ctx.stroke();
}
function _ssTree(ctx, tree, pal) {
  var rnd = startScreenRng(tree.seed);
  var x = tree.x, base = tree.base, h = tree.h;
  ctx.fillStyle = _startScreenShade(pal.tree, -0.35);
  _ssPoly(ctx, [[x - h * 0.035, base], [x - h * 0.016, base - h * 0.52],
    [x + h * 0.016, base - h * 0.52], [x + h * 0.04, base]], ctx.fillStyle);
  ctx.strokeStyle = _startScreenShade(pal.tree, -0.35);
  ctx.lineWidth = Math.max(2, h * 0.02); ctx.lineCap = 'round';
  for (var b = 0; b < 4; b++) {
    ctx.beginPath();
    ctx.moveTo(x, base - h * (0.42 + b * 0.07));
    ctx.quadraticCurveTo(x + (b % 2 ? 1 : -1) * h * 0.14, base - h * (0.58 + b * 0.06),
      x + (b % 2 ? 1 : -1) * h * (0.20 + rnd() * 0.08), base - h * (0.68 + b * 0.05));
    ctx.stroke();
  }
  for (var i = 0; i < 38; i++) {
    var a = rnd() * 6.283, rr = Math.pow(rnd(), 0.6);
    var cx = x + Math.cos(a) * rr * h * 0.27;
    var cy = base - h * 0.78 + Math.sin(a) * rr * h * 0.24;
    var cr = h * (0.055 + rnd() * 0.075);
    ctx.fillStyle = _startScreenShade(pal.tree, (rnd() - 0.55) * 0.5);
    ctx.globalAlpha = 0.88;
    ctx.beginPath(); ctx.arc(cx, cy, cr, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  /* 树冠边缘沾一点灯火 */
  for (i = 0; i < 22; i++) {
    var la = rnd() * 6.283, lr = 0.72 + rnd() * 0.3;
    ctx.fillStyle = '#ffcf87';
    ctx.globalAlpha = 0.10 + rnd() * 0.22 * pal.lampGlow;
    ctx.beginPath();
    ctx.arc(x + Math.cos(la) * lr * h * 0.30, base - h * 0.78 + Math.sin(la) * lr * h * 0.24,
      1.4 + rnd() * 2.2, 0, 6.283);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  /* 花坛 */
  ctx.fillStyle = _startScreenShade(pal.pavementBot, 0.22);
  ctx.beginPath(); ctx.ellipse(x, base + 3, h * 0.20, h * 0.035, 0, 0, 6.283); ctx.fill();
}
function _ssLamp(ctx, lamp, pal) {
  var x = lamp.x, base = lamp.base, top = base - lamp.h;
  _ssGlow(ctx, x, top + 8, lamp.h * 0.52, '#ffbe6e', 0.30 * pal.lampGlow);
  ctx.strokeStyle = _startScreenShade(pal.ink, 0.18);
  ctx.lineWidth = 3.4; ctx.lineCap = 'round';
  ctx.beginPath(); ctx.moveTo(x, base); ctx.lineTo(x, top + 16); ctx.stroke();
  ctx.lineWidth = 2.2;
  ctx.beginPath();
  ctx.moveTo(x, top + 22);
  ctx.quadraticCurveTo(x, top, x + 16, top);
  ctx.stroke();
  _ssLantern(ctx, x + 19, top + 13, 9.5, pal, '#e8a04c');
  ctx.fillStyle = _startScreenShade(pal.ink, 0.3);
  ctx.beginPath(); ctx.ellipse(x, base + 2, 13, 3.6, 0, 0, 6.283); ctx.fill();
}
/* 楼群一层：渐变立面、屋顶形制、未亮窗格打底、冷暖窗光 */
function _ssBuildingRow(ctx, list, pal, layer) {
  var body = layer === 'far' ? pal.bodyFar : pal.bodyNear;
  var winWarm = layer === 'far' ? pal.winWarm : pal.winWarmNear;
  var winCool = layer === 'far' ? pal.winCool : pal.winCoolNear;
  var cellW = layer === 'far' ? 12 : 15, cellH = layer === 'far' ? 16 : 20;
  for (var k = 0; k < list.length; k++) {
    var b = list[k];
    var g = ctx.createLinearGradient(b.x, b.y, b.x + b.w, b.y + b.h);
    g.addColorStop(0, _startScreenShade(body, 0.10 + b.tint * 0.14));
    g.addColorStop(0.55, _startScreenShade(body, (b.tint - 0.5) * 0.16));
    g.addColorStop(1, _startScreenShade(body, -0.24));
    ctx.fillStyle = g;
    ctx.fillRect(b.x, b.y, b.w, b.h);
    /* 右侧受光边与楼层横线，立面不平 */
    ctx.fillStyle = 'rgba(255,235,200,.10)';
    ctx.fillRect(b.x + b.w - 2, b.y, 2, b.h);
    ctx.fillStyle = 'rgba(0,0,0,.13)';
    for (var fx2 = b.x + cellW * 2; fx2 < b.x + b.w - 4; fx2 += cellW * 2) {
      ctx.fillRect(fx2, b.y + 3, 1, b.h - 6);
    }
    ctx.fillStyle = 'rgba(0,0,0,.16)';
    for (var fy = b.y + cellH * 2.5; fy < b.y + b.h - 6; fy += cellH * 2.5) {
      ctx.fillRect(b.x + 2, fy, b.w - 4, 1);
    }
    /* 屋顶形制 */
    ctx.fillStyle = _startScreenShade(body, -0.10);
    if (b.roof === 'setback') {
      ctx.fillRect(b.x + b.w * 0.18, b.y - b.h * 0.07, b.w * 0.64, b.h * 0.07);
      ctx.fillRect(b.x + b.w * 0.34, b.y - b.h * 0.115, b.w * 0.32, b.h * 0.045);
    } else if (b.roof === 'slope') {
      _ssPoly(ctx, [[b.x - 2, b.y + 2], [b.x + b.w / 2, b.y - Math.min(26, b.w * 0.3)],
        [b.x + b.w + 2, b.y + 2]], _startScreenShade(body, -0.16));
    } else if (b.roof === 'spire') {
      _ssPoly(ctx, [[b.x + b.w * 0.32, b.y], [b.x + b.w / 2, b.y - b.h * 0.16],
        [b.x + b.w * 0.68, b.y]], _startScreenShade(body, 0.06));
    } else if (b.roof === 'antenna') {
      ctx.strokeStyle = _startScreenShade(body, 0.25); ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(b.x + b.w / 2, b.y); ctx.lineTo(b.x + b.w / 2, b.y - b.h * 0.13);
      ctx.stroke();
    } else {
      ctx.fillRect(b.x - 1.5, b.y - 3, b.w + 3, 4);
      ctx.fillRect(b.x + b.w * 0.16, b.y - 9, b.w * 0.2, 6);
      ctx.fillRect(b.x + b.w * 0.62, b.y - 7, b.w * 0.14, 4);
    }
    if (b.beacon) {
      var bx = b.x + b.w / 2, by = b.y - (b.roof === 'antenna' ? b.h * 0.13 : 8);
      _ssGlow(ctx, bx, by, 13, '#ff5a4a', 0.5 * pal.lampGlow);
      ctx.fillStyle = '#ff6a55';
      ctx.beginPath(); ctx.arc(bx, by, 2.1, 0, 6.283); ctx.fill();
      b._beaconX = bx; b._beaconY = by;
    }
    /* 未亮的窗格：淡淡的玻璃格，楼才有体积 */
    var cols = Math.max(1, Math.floor((b.w - 8) / cellW));
    var rows = Math.max(1, Math.floor((b.h - 12) / cellH));
    ctx.fillStyle = layer === 'far' ? 'rgba(190,215,245,.07)' : 'rgba(190,215,245,.10)';
    for (var c = 0; c < cols; c++) {
      for (var r = 0; r < rows; r++) {
        ctx.fillRect(b.x + 5 + c * cellW, b.y + 8 + r * cellH, cellW * 0.52, cellH * 0.52);
      }
    }
    /* 竖向灯带（部分楼） */
    if (b.strip && layer === 'near') {
      var sg = ctx.createLinearGradient(0, b.y, 0, b.y + b.h);
      sg.addColorStop(0, _startScreenAlpha('#ffcf87', 0.55 * pal.lampGlow));
      sg.addColorStop(1, _startScreenAlpha('#ffcf87', 0.05));
      ctx.fillStyle = sg;
      ctx.fillRect(b.x + b.w - 7, b.y + 6, 3, b.h - 12);
    }
    /* 亮着的窗：冷暖混杂，明暗不一，亮窗带一点光晕 */
    for (var j = 0; j < b.windows.length; j++) {
      var win = b.windows[j];
      if (win.tw > 0.86) {
        ctx.fillStyle = _startScreenAlpha(win.warm ? '#ffbe6e' : '#a9cdf0',
          0.20 * pal.winAlpha);
        ctx.fillRect(win.x - 3, win.y - 3, win.w + 6, win.h + 6);
      }
      ctx.fillStyle = win.warm ? winWarm : winCool;
      ctx.globalAlpha = pal.winAlpha * (0.30 + 0.68 * win.tw);
      ctx.fillRect(win.x, win.y, win.w, win.h);
      ctx.globalAlpha = pal.winAlpha * 0.5;
      ctx.fillStyle = '#fff8e8';
      ctx.fillRect(win.x, win.y, win.w, Math.max(1, win.h * 0.24));
      ctx.globalAlpha = 1;
    }
  }
}
/* 地标塔：收分塔身、一圈圈灯带、塔尖信标 */
function _ssTower(ctx, tower, pal) {
  var cx = tower.x, top = tower.top, base = tower.base, w = tower.w;
  _ssGlow(ctx, cx, top + (base - top) * 0.4, w * 3.4, '#ffbe6e', 0.13 * pal.lampGlow);
  var g = ctx.createLinearGradient(cx - w / 2, 0, cx + w / 2, 0);
  g.addColorStop(0, _startScreenShade(pal.tower, -0.28));
  g.addColorStop(0.5, _startScreenShade(pal.tower, 0.22));
  g.addColorStop(1, _startScreenShade(pal.tower, -0.34));
  var waistY = top + (base - top) * 0.58;
  function towerPath() {
    ctx.beginPath();
    ctx.moveTo(cx - w * 0.27, top + 26);
    ctx.quadraticCurveTo(cx - w * 0.16, waistY, cx - w * 0.50, base);
    ctx.lineTo(cx + w * 0.50, base);
    ctx.quadraticCurveTo(cx + w * 0.16, waistY, cx + w * 0.27, top + 26);
    ctx.closePath();
  }
  towerPath(); ctx.fillStyle = g; ctx.fill();
  ctx.save();
  towerPath(); ctx.clip();
  var bands = 19;
  for (var i = 0; i <= bands; i++) {
    var t = i / bands, y = top + 30 + t * (base - top - 34);
    var half = w * (t < 0.58 ? 0.27 - 0.11 * Math.sin((t / 0.58) * 1.35) : 0.17 + 0.33 * Math.pow((t - 0.58) / 0.42, 1.6));
    ctx.strokeStyle = _startScreenAlpha(pal.towerLight,
      (0.16 + 0.42 * Math.abs(Math.sin(t * 9.4))) * (0.35 + 0.65 * pal.lampGlow));
    ctx.lineWidth = 1.4;
    ctx.beginPath(); ctx.ellipse(cx, y, half, half * 0.30, 0, 0, 6.283); ctx.stroke();
    ctx.strokeStyle = 'rgba(220,235,255,.14)';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(cx - half, y); ctx.lineTo(cx + half * 0.8, y + (base - top) / bands);
    ctx.stroke();
  }
  ctx.restore();
  /* 塔顶观景舱与塔尖 */
  ctx.fillStyle = _startScreenShade(pal.tower, 0.3);
  ctx.beginPath(); ctx.ellipse(cx, top + 24, w * 0.32, 8, 0, 0, 6.283); ctx.fill();
  ctx.fillStyle = _startScreenAlpha('#ffd98c', 0.85 * pal.lampGlow + 0.15);
  ctx.beginPath(); ctx.ellipse(cx, top + 22, w * 0.30, 5.5, 0, 0, 6.283); ctx.fill();
  ctx.strokeStyle = _startScreenShade(pal.tower, 0.35); ctx.lineWidth = 2.4;
  ctx.beginPath(); ctx.moveTo(cx, top + 18); ctx.lineTo(cx, top - 30); ctx.stroke();
  _ssGlow(ctx, cx, top - 32, 16, '#ff5a4a', 0.55 * pal.lampGlow);
  ctx.fillStyle = '#ff6a55';
  ctx.beginPath(); ctx.arc(cx, top - 32, 2.6, 0, 6.283); ctx.fill();
}
/* 店内一景：暖光、后墙格栅、吊灯、一桌桌食客。clip 在玻璃内调用 */
function _ssInterior(ctx, x, y, w, h, pal, seed, opts) {
  var o = opts || {};
  var rnd = startScreenRng(seed);
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, pal.glassTop); g.addColorStop(0.52, pal.glassMid);
  g.addColorStop(1, pal.glassBot);
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  /* 顶部暗带与后墙深色格：室内有进深，不是一片平黄 */
  var tg = ctx.createLinearGradient(0, y, 0, y + h * 0.34);
  tg.addColorStop(0, 'rgba(62,32,14,.42)'); tg.addColorStop(1, 'rgba(62,32,14,0)');
  ctx.fillStyle = tg; ctx.fillRect(x, y, w, h * 0.34);
  /* 顶棚暗槽灯带与两侧进深：近处亮、边角沉下去 */
  ctx.fillStyle = _startScreenAlpha('#ffe9bb', 0.34 * pal.lampGlow + 0.10);
  ctx.fillRect(x + 4, y + Math.max(3, h * 0.035), w - 8, Math.max(1.6, h * 0.014));
  _ssGlow(ctx, x + w / 2, y + h * 0.05, w * 0.42, '#ffcf87', 0.10 * pal.lampGlow + 0.03);
  var sideL = ctx.createLinearGradient(x, 0, x + w * 0.16, 0);
  sideL.addColorStop(0, 'rgba(52,26,10,.34)'); sideL.addColorStop(1, 'rgba(52,26,10,0)');
  ctx.fillStyle = sideL; ctx.fillRect(x, y, w * 0.16, h);
  var sideR = ctx.createLinearGradient(x + w, 0, x + w * 0.84, 0);
  sideR.addColorStop(0, 'rgba(52,26,10,.34)'); sideR.addColorStop(1, 'rgba(52,26,10,0)');
  ctx.fillStyle = sideR; ctx.fillRect(x + w * 0.84, y, w * 0.16, h);
  ctx.fillStyle = 'rgba(84,44,18,.26)';
  var panels = Math.max(3, Math.floor(w / 92));
  for (var pi = 0; pi < panels; pi += 2) {
    ctx.fillRect(x + (w / panels) * pi + 3, y + h * 0.06, w / panels - 6, h * 0.60);
  }
  /* 后墙：木格栅与挂画，暖光里有层次 */
  ctx.fillStyle = 'rgba(90,48,20,.20)';
  var slats = Math.max(4, Math.floor(w / 26));
  for (var i = 0; i <= slats; i++) ctx.fillRect(x + (w / slats) * i - 1, y, 2.4, h * 0.72);
  ctx.fillStyle = 'rgba(255,248,230,.34)';
  for (i = 0; i < Math.max(1, Math.floor(w / 150)); i++) {
    var px = x + w * (0.14 + i * 0.3) + rnd() * 18;
    var pw = Math.min(46, w * 0.13);
    ctx.fillStyle = 'rgba(255,248,230,.40)';
    ctx.fillRect(px, y + h * 0.14, pw, h * 0.30);
    ctx.strokeStyle = 'rgba(90,48,20,.55)'; ctx.lineWidth = 2;
    ctx.strokeRect(px, y + h * 0.14, pw, h * 0.30);
    ctx.strokeStyle = 'rgba(70,44,24,.6)'; ctx.lineWidth = 1.6;
    ctx.beginPath();
    ctx.moveTo(px + pw * 0.14, y + h * 0.36);
    ctx.quadraticCurveTo(px + pw * 0.42, y + h * 0.20, px + pw * 0.62, y + h * 0.32);
    ctx.quadraticCurveTo(px + pw * 0.78, y + h * 0.40, px + pw * 0.88, y + h * 0.30);
    ctx.stroke();
    ctx.fillStyle = 'rgba(176,58,46,.75)';
    ctx.fillRect(px + pw * 0.76, y + h * 0.17, 5, 5);
  }
  /* 地面反光带 */
  var fg = ctx.createLinearGradient(0, y + h * 0.78, 0, y + h);
  fg.addColorStop(0, 'rgba(70,36,14,0)'); fg.addColorStop(1, 'rgba(60,30,12,.5)');
  ctx.fillStyle = fg; ctx.fillRect(x, y + h * 0.78, w, h * 0.22);
  var ink = pal.lampGlow > 0.5 ? '#26180f' : '#4c3624';
  /* 柜台与酒架（旗舰店下层） */
  if (o.counter) {
    var cw = w * 0.30, cx0 = x + 8;
    ctx.fillStyle = 'rgba(60,32,14,.88)';
    ctx.fillRect(cx0, y + h * 0.58, cw, h * 0.42);
    ctx.fillStyle = 'rgba(255,226,170,.8)';
    ctx.fillRect(cx0, y + h * 0.58, cw, 3);
    for (var shelf = 0; shelf < 2; shelf++) {
      var sy = y + h * (0.20 + shelf * 0.17);
      ctx.fillStyle = 'rgba(70,38,16,.8)';
      ctx.fillRect(cx0 + 4, sy + h * 0.10, cw - 8, 3);
      for (var bt = 0; bt < Math.floor(cw / 13); bt++) {
        ctx.fillStyle = ['rgba(46,90,66,.9)', 'rgba(120,52,36,.9)',
          'rgba(160,110,40,.9)', 'rgba(52,70,110,.9)'][bt % 4];
        var bh = h * (0.07 + rnd() * 0.035);
        ctx.fillRect(cx0 + 7 + bt * 13, sy + h * 0.10 - bh, 6.5, bh);
      }
    }
    /* 柜台后的人 */
    _ssDiner(ctx, cx0 + cw * 0.55, y + h * 0.62, h * 0.26, ink);
  }
  /* 楼梯（旗舰店上层右侧） */
  if (o.stairs) {
    ctx.strokeStyle = 'rgba(60,32,14,.85)'; ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(x + w * 0.80, y + h);
    ctx.lineTo(x + w * 0.985, y + h * 0.30);
    ctx.stroke();
    ctx.lineWidth = 2;
    for (i = 0; i < 7; i++) {
      var t = i / 7;
      ctx.beginPath();
      ctx.moveTo(x + w * (0.80 + 0.185 * t), y + h * (1 - 0.70 * t));
      ctx.lineTo(x + w * (0.80 + 0.185 * t), y + h * (0.86 - 0.70 * t));
      ctx.stroke();
    }
  }
  /* 吊灯一排 */
  var pendants = Math.max(2, Math.round(w / 118));
  for (i = 0; i < pendants; i++) {
    _ssPendant(ctx, x + w * ((i + 0.5) / pendants), y, h * (0.10 + rnd() * 0.05),
      Math.min(30, h * 0.20), pal);
  }
  /* 服务员端着托盘穿行（旗舰店下层） */
  if (o.counter) {
    var wx2 = x + w * 0.60, wBase = y + h * 0.97, wH = h * 0.52;
    _ssPerson(ctx, wx2, wBase, wH, ink, false);
    ctx.fillStyle = ink;
    ctx.fillRect(wx2 + wH * 0.10, wBase - wH * 0.78, wH * 0.30, 3);
    ctx.fillStyle = 'rgba(255,244,214,.9)';
    ctx.beginPath();
    ctx.ellipse(wx2 + wH * 0.25, wBase - wH * 0.80, wH * 0.09, wH * 0.035, 0, 0, 6.283);
    ctx.fill();
  }
  /* 角落绿植剪影 */
  ctx.fillStyle = 'rgba(24,52,38,.85)';
  for (var pl = 0; pl < 2; pl++) {
    var plx = pl ? x + w - 16 : x + 16;
    for (var lf = 0; lf < 6; lf++) {
      ctx.beginPath();
      ctx.ellipse(plx + Math.sin(lf * 2.4) * 9, y + h * 0.86 - lf * h * 0.045,
        5.5, h * 0.055, Math.sin(lf * 2.4) * 0.7, 0, 6.283);
      ctx.fill();
    }
  }
  /* 桌与食客 */
  var tables = Math.max(2, Math.round(w / 118));
  var tx0 = o.counter ? x + w * 0.40 : x + w * 0.10;
  var tx1 = o.stairs ? x + w * 0.74 : x + w * 0.92;
  for (i = 0; i < tables; i++) {
    var tx = tables === 1 ? (tx0 + tx1) / 2
      : tx0 + (tx1 - tx0) * (i / (tables - 1)) + (rnd() - 0.5) * 10;
    var ts = Math.min(46, h * 0.33) * (0.9 + rnd() * 0.25);
    _ssGlow(ctx, tx, y + h * 0.78, ts * 1.9, '#ffbe6e', 0.20 * pal.lampGlow + 0.05);
    _ssTableSet(ctx, tx, y + h * (0.80 + rnd() * 0.05), ts, ink, rnd);
  }
  /* 热气：蒸笼与火锅上淡淡的白雾 */
  for (i = 0; i < 3; i++) {
    var vx = x + w * (0.25 + rnd() * 0.55), vy = y + h * 0.66;
    _ssGlow(ctx, vx, vy, h * 0.20, '#ffffff', 0.10);
    _ssGlow(ctx, vx + 8, vy - h * 0.14, h * 0.15, '#ffffff', 0.08);
  }
}
/* 玻璃面：斜向反光、竖向光泽、青铜框格 */
function _ssGlassFinish(ctx, x, y, w, h, pal) {
  ctx.save();
  ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  var rg = ctx.createLinearGradient(x, y, x + w, y + h);
  rg.addColorStop(0, 'rgba(255,255,255,.20)');
  rg.addColorStop(0.28, 'rgba(255,255,255,.03)');
  rg.addColorStop(0.52, 'rgba(190,225,255,.13)');
  rg.addColorStop(0.74, 'rgba(255,255,255,.02)');
  rg.addColorStop(1, 'rgba(255,240,210,.10)');
  ctx.fillStyle = rg; ctx.fillRect(x, y, w, h);
  _ssPoly(ctx, [[x + w * 0.16, y + h], [x + w * 0.44, y],
    [x + w * 0.56, y], [x + w * 0.30, y + h]], 'rgba(255,255,255,.10)');
  _ssPoly(ctx, [[x + w * 0.62, y + h], [x + w * 0.84, y],
    [x + w * 0.90, y], [x + w * 0.70, y + h]], 'rgba(255,255,255,.07)');
  /* 天光倒影压在玻璃上沿、室内暖光从下沿溢出，四档都成立 */
  var skyRef = ctx.createLinearGradient(0, y, 0, y + h * 0.40);
  skyRef.addColorStop(0, _startScreenAlpha(pal.sky[2], 0.26));
  skyRef.addColorStop(1, _startScreenAlpha(pal.sky[2], 0));
  ctx.fillStyle = skyRef; ctx.fillRect(x, y, w, h * 0.40);
  var warmSpill = ctx.createLinearGradient(0, y + h * 0.72, 0, y + h);
  warmSpill.addColorStop(0, _startScreenAlpha('#ffbe6e', 0));
  warmSpill.addColorStop(1, _startScreenAlpha('#ffbe6e', 0.16 * pal.lampGlow + 0.04));
  ctx.fillStyle = warmSpill; ctx.fillRect(x, y + h * 0.72, w, h * 0.28);
  ctx.restore();
  ctx.strokeStyle = 'rgba(38,28,18,.92)'; ctx.lineWidth = 3;
  ctx.strokeRect(x + 1.5, y + 1.5, w - 3, h - 3);
  ctx.lineWidth = 2;
  var mullions = Math.max(2, Math.round(w / 86));
  for (var i = 1; i < mullions; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w / mullions) * i, y);
    ctx.lineTo(x + (w / mullions) * i, y + h);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.5); ctx.lineTo(x + w, y + h * 0.5); ctx.stroke();
  /* 框格受光边：铜框挨着玻璃的那一线亮起来 */
  ctx.strokeStyle = 'rgba(255,240,210,.30)'; ctx.lineWidth = 1;
  for (i = 1; i < mullions; i++) {
    ctx.beginPath();
    ctx.moveTo(x + (w / mullions) * i + 1.6, y + 2);
    ctx.lineTo(x + (w / mullions) * i + 1.6, y + h - 2);
    ctx.stroke();
  }
  ctx.beginPath(); ctx.moveTo(x + 2, y + 3.4); ctx.lineTo(x + w - 2, y + 3.4); ctx.stroke();
}
/* 招牌：墨绿牌面、黄铜双线、霓虹字光、两侧灯笼 */
function _ssSign(ctx, shop, x, y, w, h, pal) {
  var g = ctx.createLinearGradient(0, y, 0, y + h);
  g.addColorStop(0, _startScreenShade(pal.signBoard, 0.22));
  g.addColorStop(1, _startScreenShade(pal.signBoard, -0.22));
  ctx.fillStyle = g; ctx.fillRect(x, y, w, h);
  ctx.strokeStyle = _startScreenAlpha('#c9a45c', 0.9); ctx.lineWidth = 1.6;
  ctx.strokeRect(x + 3.5, y + 3.5, w - 7, h - 7);
  ctx.strokeStyle = _startScreenAlpha('#c9a45c', 0.38); ctx.lineWidth = 1;
  ctx.strokeRect(x + 7.5, y + 7.5, w - 15, h - 15);
  _ssGlow(ctx, x + w / 2, y + h / 2, w * 0.52, shop.color, 0.16 * pal.lampGlow);
  var fs = Math.max(14, Math.min(h * 0.52, (w - 34) / Math.max(3, shop.name.length) * 1.42));
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  ctx.font = '700 ' + fs + 'px "Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC","SimSun",serif';
  try { ctx.shadowColor = shop.color; ctx.shadowBlur = 16 * pal.lampGlow; } catch (e) {}
  ctx.fillStyle = shop.color;
  ctx.fillText(shop.name, x + w / 2, y + h / 2 + 1);
  ctx.fillText(shop.name, x + w / 2, y + h / 2 + 1);
  try { ctx.shadowBlur = 0; } catch (e) {}
  ctx.fillStyle = 'rgba(255,250,235,.92)';
  ctx.globalAlpha = 0.55;
  ctx.fillText(shop.name, x + w / 2, y + h / 2);
  ctx.globalAlpha = 1;
  shop._sign = { x: x + w / 2, y: y + h / 2, fs: fs };
  if (w > 130) {
    _ssLantern(ctx, x + 16, y + h + 13, Math.min(11, h * 0.30), pal);
    _ssLantern(ctx, x + w - 16, y + h + 13, Math.min(11, h * 0.30), pal);
  }
}
/* 条纹雨棚：斜面、条纹、波浪边 */
function _ssAwning(ctx, x, y, w, depth, color, pal) {
  var drop = depth * 0.82;
  ctx.save();
  ctx.beginPath();
  ctx.moveTo(x, y); ctx.lineTo(x + w, y);
  ctx.lineTo(x + w + depth * 0.34, y + drop); ctx.lineTo(x - depth * 0.34, y + drop);
  ctx.closePath(); ctx.clip();
  var stripes = Math.max(6, Math.round(w / 22));
  for (var i = 0; i < stripes; i++) {
    ctx.fillStyle = i % 2 ? _startScreenShade(color, 0.06) : '#f3e6cc';
    ctx.globalAlpha = i % 2 ? 1 : 0.92;
    ctx.fillRect(x - depth * 0.4 + ((w + depth * 0.8) / stripes) * i, y - 2,
      (w + depth * 0.8) / stripes + 1, drop + 6);
  }
  ctx.globalAlpha = 1;
  var sh = ctx.createLinearGradient(0, y, 0, y + drop);
  sh.addColorStop(0, 'rgba(0,0,0,.30)'); sh.addColorStop(0.5, 'rgba(0,0,0,0)');
  sh.addColorStop(1, 'rgba(0,0,0,.34)');
  ctx.fillStyle = sh;
  ctx.fillRect(x - depth, y, w + depth * 2, drop + 4);
  ctx.restore();
  /* 波浪下摆 */
  var scallops = Math.max(6, Math.round(w / 22));
  for (i = 0; i < scallops; i++) {
    var sx = x - depth * 0.34 + ((w + depth * 0.68) / scallops) * (i + 0.5);
    ctx.fillStyle = i % 2 ? _startScreenShade(color, -0.08) : '#e9dcc0';
    ctx.beginPath();
    ctx.arc(sx, y + drop, (w + depth * 0.68) / scallops / 2, 0, Math.PI);
    ctx.closePath(); ctx.fill();
  }
}
/* 一家门店（小店与前景店）：侧墙、牌面、雨棚、玻璃、店内、门口 */
function _ssShop(ctx, shop, plan) {
  var pal = plan.palette, x = shop.x, y = shop.y, w = shop.w, base = shop.base;
  var h = base - y, side = Math.min(16, w * 0.09);
  /* 侧墙与屋面，店身有厚度 */
  _ssPoly(ctx, [[x - side, y + 12], [x, y + 4], [x, base], [x - side, base - 6]],
    _startScreenShade(pal.shopBody, -0.30));
  _ssPoly(ctx, [[x - side, y + 12], [x, y + 4], [x + w, y + 4], [x + w - side, y + 12]],
    _startScreenShade(pal.shopBody, 0.16));
  var g = ctx.createLinearGradient(x, y, x + w, base);
  g.addColorStop(0, _startScreenShade(pal.shopBody, 0.14));
  g.addColorStop(1, _startScreenShade(pal.shopBody, -0.20));
  ctx.fillStyle = g; ctx.fillRect(x, y + 4, w, h - 4);
  var signH = Math.max(30, h * 0.20);
  _ssSign(ctx, shop, x + 5, y + 9, w - 10, signH, pal);
  var glassY = y + 9 + signH + h * 0.10, glassH = base - glassY - 8;
  _ssAwning(ctx, x + 4, glassY - h * 0.075, w - 8, h * 0.14, shop.awning, pal);
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 7, glassY, w - 14, glassH); ctx.clip();
  _ssInterior(ctx, x + 7, glassY, w - 14, glassH, pal, shop.seed, {});
  ctx.restore();
  _ssGlassFinish(ctx, x + 7, glassY, w - 14, glassH, pal);
  /* 门口地垫与光溢 */
  ctx.fillStyle = 'rgba(255,205,130,.16)';
  _ssPoly(ctx, [[x + w * 0.36, base], [x + w * 0.64, base],
    [x + w * 0.74, base + 17], [x + w * 0.26, base + 17]], 'rgba(255,205,130,.14)');
  /* 盆栽 */
  ctx.fillStyle = _startScreenShade(pal.tree, 0.1);
  ctx.beginPath(); ctx.arc(x + 13, base - 12, 11, 0, 6.283); ctx.fill();
  ctx.beginPath(); ctx.arc(x + w - 13, base - 12, 11, 0, 6.283); ctx.fill();
  ctx.fillStyle = '#5c4630';
  ctx.fillRect(x + 6, base - 8, 14, 8);
  ctx.fillRect(x + w - 20, base - 8, 14, 8);
}
/* 旗舰店：两层玻璃幕墙、铜色雨檐、灯笼串、柜台酒架、楼梯 */
function _ssFlagship(ctx, shop, plan) {
  var pal = plan.palette, x = shop.x, y = shop.y, w = shop.w, base = shop.base;
  var h = base - y, side = Math.min(34, w * 0.07);
  /* 左侧墙（玻璃侧面）与屋面 */
  var sg = ctx.createLinearGradient(x - side, y, x, base);
  sg.addColorStop(0, _startScreenShade(pal.glassMid, -0.52));
  sg.addColorStop(1, _startScreenShade(pal.glassBot, -0.42));
  _ssPoly(ctx, [[x - side, y + 30], [x, y + 14], [x, base], [x - side, base - 14]], sg);
  ctx.strokeStyle = 'rgba(38,28,18,.8)'; ctx.lineWidth = 2;
  for (var i = 1; i < 3; i++) {
    var t = i / 3;
    ctx.beginPath();
    ctx.moveTo(x - side + side * t, y + 30 - 16 * t);
    ctx.lineTo(x - side + side * t, base - 14 + 14 * t);
    ctx.stroke();
  }
  ctx.fillStyle = _startScreenAlpha('#ffd98c', 0.5 * pal.lampGlow + 0.12);
  ctx.fillRect(x - side + 5, y + h * 0.34, side - 10, h * 0.16);
  ctx.fillRect(x - side + 5, y + h * 0.62, side - 10, h * 0.16);
  _ssPoly(ctx, [[x - side, y + 30], [x, y + 14], [x + w, y + 14], [x + w - side, y + 30]],
    _startScreenShade(pal.shopBody, 0.20));
  /* 屋顶设备与蒸汽口 */
  ctx.fillStyle = _startScreenShade(pal.shopBody, -0.05);
  ctx.fillRect(x + w * 0.62, y + 2, w * 0.10, 13);
  ctx.fillRect(x + w * 0.78, y + 5, w * 0.07, 10);
  shop._ventX = x + w * 0.67; shop._ventY = y + 2;
  /* 主体立面 */
  var g = ctx.createLinearGradient(x, y, x + w, base);
  g.addColorStop(0, _startScreenShade(pal.shopBody, 0.18));
  g.addColorStop(0.5, _startScreenShade(pal.shopBody, 0.02));
  g.addColorStop(1, _startScreenShade(pal.shopBody, -0.22));
  ctx.fillStyle = g; ctx.fillRect(x, y + 14, w, h - 14);
  /* 檐口铜线 */
  ctx.fillStyle = _startScreenAlpha('#c9a45c', 0.85);
  ctx.fillRect(x, y + 14, w, 2.5);
  var signH = Math.max(44, h * 0.115);
  _ssSign(ctx, shop, x + 14, y + 26, w - 28, signH, pal);
  /* 上层玻璃 */
  var upY = y + 26 + signH + 12, upH = h * 0.30;
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 14, upY, w - 28, upH); ctx.clip();
  _ssInterior(ctx, x + 14, upY, w - 28, upH, pal, shop.seed + 3, { stairs: true });
  ctx.restore();
  _ssGlassFinish(ctx, x + 14, upY, w - 28, upH, pal);
  /* 层间铜带与灯笼串 */
  var bandY = upY + upH + 8;
  ctx.fillStyle = _startScreenShade(pal.signBoard, 0.05);
  ctx.fillRect(x + 8, bandY, w - 16, 15);
  ctx.fillStyle = _startScreenAlpha('#c9a45c', 0.8);
  ctx.fillRect(x + 8, bandY, w - 16, 1.8);
  ctx.fillRect(x + 8, bandY + 13, w - 16, 1.8);
  var lanternN = 7;
  for (i = 0; i < lanternN; i++) {
    var lx = x + w * ((i + 0.5) / lanternN);
    ctx.strokeStyle = 'rgba(30,22,14,.8)'; ctx.lineWidth = 1.2;
    ctx.beginPath(); ctx.moveTo(lx, bandY + 15); ctx.lineTo(lx, bandY + 24); ctx.stroke();
    _ssLantern(ctx, lx, bandY + 36, 10.5, pal, i % 2 ? '#d94f30' : '#e8a04c');
  }
  /* 下层玻璃：柜台、酒架、桌席；正门在右侧三分之一 */
  var lowY = bandY + 52, lowH = base - lowY - 6;
  var doorX = x + w * 0.70, doorW = w * 0.13;
  ctx.save();
  ctx.beginPath(); ctx.rect(x + 14, lowY, w - 28, lowH); ctx.clip();
  _ssInterior(ctx, x + 14, lowY, w - 28, lowH, pal, shop.seed + 7, { counter: true });
  ctx.restore();
  _ssGlassFinish(ctx, x + 14, lowY, w - 28, lowH, pal);
  /* 正门：双开玻璃门、铜把手、门前光毯 */
  ctx.fillStyle = 'rgba(255,232,190,.28)';
  ctx.fillRect(doorX, lowY + 4, doorW, lowH - 4);
  ctx.strokeStyle = 'rgba(38,28,18,.95)'; ctx.lineWidth = 3;
  ctx.strokeRect(doorX + 1.5, lowY + 4, doorW - 3, lowH - 6);
  ctx.beginPath();
  ctx.moveTo(doorX + doorW / 2, lowY + 4); ctx.lineTo(doorX + doorW / 2, base - 6);
  ctx.stroke();
  ctx.strokeStyle = '#e8c476'; ctx.lineWidth = 3; ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(doorX + doorW / 2 - 7, lowY + lowH * 0.42);
  ctx.lineTo(doorX + doorW / 2 - 7, lowY + lowH * 0.62);
  ctx.moveTo(doorX + doorW / 2 + 7, lowY + lowH * 0.42);
  ctx.lineTo(doorX + doorW / 2 + 7, lowY + lowH * 0.62);
  ctx.stroke();
  _ssGlow(ctx, doorX + doorW / 2, base - 4, doorW * 1.15, '#ffbe6e', 0.30 * pal.lampGlow);
  _ssPoly(ctx, [[doorX - 6, base], [doorX + doorW + 6, base],
    [doorX + doorW + 44, base + 30], [doorX - 44, base + 30]],
    'rgba(255,205,130,.17)');
  /* 迎宾台与菜单灯箱 */
  ctx.fillStyle = _startScreenShade(pal.signBoard, 0.12);
  ctx.fillRect(doorX - 52, base - 34, 34, 34);
  ctx.fillStyle = _startScreenAlpha('#f5c86b', 0.9);
  ctx.fillRect(doorX - 52, base - 34, 34, 3);
  ctx.fillStyle = 'rgba(255,240,205,.72)';
  ctx.fillRect(doorX + doorW + 16, base - 52, 22, 52);
  ctx.strokeStyle = 'rgba(60,40,16,.8)'; ctx.lineWidth = 2;
  ctx.strokeRect(doorX + doorW + 16, base - 52, 22, 52);
  ctx.fillStyle = 'rgba(90,60,30,.75)';
  for (i = 0; i < 5; i++) ctx.fillRect(doorX + doorW + 20, base - 43 + i * 9, 14, 2.2);
  _ssGlow(ctx, doorX + doorW + 29, base - 29, 42, '#ffdfae', 0.22 * pal.lampGlow);
  shop._doorX = doorX + doorW / 2;
}
/* 静态整景：天空 → 楼群 → 门店街 → 步道 → 江面 → 前景。
 * 全部程序化绘制，无外部素材；细节密度封顶，一次画好贴图复用。 */
function _startScreenPaintStatic(ctx, plan) {
  _startScreenGuardCtx(ctx);
  var W = plan.w, H = plan.h, i, j;
  var pal = plan.palette || startScreenPalette(plan.phase);
  var rnd = startScreenRng(startScreenSeed + 7);
  /* 天空：四段渐变，地平线处留一抹城市光 */
  var sky = ctx.createLinearGradient(0, 0, 0, plan.shore + H * 0.04);
  sky.addColorStop(0, pal.sky[0]); sky.addColorStop(0.45, pal.sky[1]);
  sky.addColorStop(0.78, pal.sky[2]); sky.addColorStop(1, pal.sky[3]);
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, plan.shore + H * 0.04);
  _ssGlow(ctx, W * 0.62, plan.shore, W * 0.55, '#ffb85c', 0.10 * pal.lampGlow + 0.03);
  /* 星 */
  if (pal.starAlpha > 0) {
    for (i = 0; i < plan.stars.length; i++) {
      var s = plan.stars[i];
      ctx.fillStyle = 'rgba(224,236,255,.9)';
      ctx.globalAlpha = pal.starAlpha * (0.22 + 0.62 * Math.abs(Math.sin(s.phase)));
      ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
      if (s.spark) {
        ctx.globalAlpha *= 0.55;
        ctx.fillRect(s.x - s.r * 4, s.y - 0.5, s.r * 8, 1);
        ctx.fillRect(s.x - 0.5, s.y - s.r * 4, 1, s.r * 8);
      }
    }
    ctx.globalAlpha = 1;
  }
  /* 云：层叠的柔边椭圆，沾一点地平线的光 */
  for (i = 0; i < plan.clouds.length; i++) {
    var cl = plan.clouds[i];
    for (j = 0; j < 5; j++) {
      var cx = cl.x + (j - 2) * cl.w * 0.16, cy = cl.y + Math.sin(j * 1.7) * cl.h * 0.4;
      var cg = ctx.createRadialGradient(cx, cy, 0, cx, cy, cl.w * 0.30);
      cg.addColorStop(0, pal.cloud);
      cg.addColorStop(1, 'rgba(255,255,255,0)');
      ctx.globalAlpha = cl.a * 0.5;
      ctx.fillStyle = cg;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, cl.h / (cl.w * 0.30));
      ctx.beginPath(); ctx.arc(0, 0, cl.w * 0.30, 0, 6.283); ctx.fill();
      ctx.restore();
    }
  }
  ctx.globalAlpha = 1;
  /* 日月与光晕 */
  var orb = plan.moon;
  _ssGlow(ctx, orb.x, orb.y, orb.r * 5.2, '#ffe9bb', 0.30);
  _ssGlow(ctx, orb.x, orb.y, orb.r * 2.1, '#fff3d0', 0.34);
  ctx.strokeStyle = 'rgba(255,240,205,.20)'; ctx.lineWidth = 1.4;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r * 1.55, 0, 6.283); ctx.stroke();
  var og = ctx.createRadialGradient(orb.x - orb.r * 0.35, orb.y - orb.r * 0.35,
    orb.r * 0.1, orb.x, orb.y, orb.r * 1.05);
  og.addColorStop(0, '#fffdf4'); og.addColorStop(0.75, pal.orbColor);
  og.addColorStop(1, pal.orbShade);
  ctx.fillStyle = og;
  ctx.beginPath(); ctx.arc(orb.x, orb.y, orb.r, 0, 6.283); ctx.fill();
  if (pal.orb === 'moon') {
    ctx.fillStyle = 'rgba(190,170,135,.4)';
    var craters = [[-0.32, 0.16, 0.20], [0.24, -0.30, 0.14], [0.38, 0.34, 0.11],
      [-0.08, -0.48, 0.09], [0.05, 0.52, 0.08]];
    for (i = 0; i < craters.length; i++) {
      ctx.beginPath();
      ctx.arc(orb.x + craters[i][0] * orb.r, orb.y + craters[i][1] * orb.r,
        craters[i][2] * orb.r, 0, 6.283);
      ctx.fill();
    }
    ctx.fillStyle = 'rgba(120,140,190,.16)';
    ctx.beginPath(); ctx.arc(orb.x + orb.r * 0.42, orb.y, orb.r * 0.92, 0, 6.283); ctx.fill();
  }
  /* 远景楼群 + 地标塔，雾带压一层大气透视 */
  _ssBuildingRow(ctx, plan.far, pal, 'far');
  _ssTower(ctx, plan.tower, pal);
  var haze = ctx.createLinearGradient(0, plan.shore - H * 0.30, 0, plan.shore + 6);
  haze.addColorStop(0, 'rgba(255,255,255,0)');
  haze.addColorStop(1, pal.haze);
  ctx.fillStyle = haze;
  ctx.fillRect(0, plan.shore - H * 0.30, W, H * 0.30 + 6);
  /* 中景楼群 */
  _ssBuildingRow(ctx, plan.near, pal, 'near');
  var haze2 = ctx.createLinearGradient(0, plan.shore - H * 0.10, 0, plan.walkTop + 14);
  haze2.addColorStop(0, 'rgba(255,255,255,0)');
  haze2.addColorStop(1, pal.haze);
  ctx.fillStyle = haze2;
  ctx.fillRect(0, plan.shore - H * 0.10, W, H * 0.10 + plan.walkTop - plan.shore + 14);
  /* 江岸步道：湿润石板，近处反光 */
  var pave = ctx.createLinearGradient(0, plan.walkTop, 0, plan.horizon);
  pave.addColorStop(0, pal.pavementTop); pave.addColorStop(1, pal.pavementBot);
  ctx.fillStyle = pave;
  ctx.fillRect(0, plan.walkTop, W, plan.horizon - plan.walkTop);
  ctx.strokeStyle = pal.lampGlow > 0.4 ? 'rgba(0,0,0,.22)' : 'rgba(52,76,102,.20)'; ctx.lineWidth = 1;
  var slabY = plan.walkTop + 8, slabGap = 9;
  while (slabY < plan.horizon - 4) {
    ctx.beginPath(); ctx.moveTo(0, slabY); ctx.lineTo(W, slabY); ctx.stroke();
    slabY += slabGap; slabGap *= 1.34;
  }
  ctx.strokeStyle = 'rgba(0,0,0,.13)';
  for (i = 0; i <= 16; i++) {
    var sx = (W / 16) * i;
    ctx.beginPath();
    ctx.moveTo(sx, plan.walkTop);
    ctx.lineTo(sx + (sx - W / 2) * 0.10, plan.horizon);
    ctx.stroke();
  }
  /* 店面与灯光在湿路面上的倒影（先铺，门店随后压上沿） */
  for (i = 0; i < plan.shops.length; i++) {
    var sh = plan.shops[i];
    var rg2 = ctx.createLinearGradient(0, sh.base, 0, plan.horizon);
    rg2.addColorStop(0, _startScreenAlpha(sh.color, 0.30 * pal.lampGlow + 0.04));
    rg2.addColorStop(1, _startScreenAlpha(sh.color, 0));
    ctx.fillStyle = rg2;
    ctx.fillRect(sh.x + sh.w * 0.08, sh.base - 2, sh.w * 0.84, plan.horizon - sh.base + 2);
    for (j = 0; j < 24; j++) {
      var ry = sh.base + 4 + rnd() * Math.max(6, plan.horizon - sh.base - 8);
      ctx.fillStyle = _startScreenAlpha(j % 3 ? sh.color : '#ffe9bb',
        (0.14 + rnd() * 0.22) * pal.lampGlow);
      ctx.fillRect(sh.x + rnd() * sh.w, ry, 12 + rnd() * 42, 1.7);
    }
  }
  for (i = 0; i < plan.lamps.length; i++) {
    var lp = plan.lamps[i];
    var lg = ctx.createLinearGradient(0, lp.base, 0, plan.horizon);
    lg.addColorStop(0, _startScreenAlpha('#ffbe6e', 0.26 * pal.lampGlow));
    lg.addColorStop(1, _startScreenAlpha('#ffbe6e', 0));
    ctx.fillStyle = lg;
    ctx.fillRect(lp.x + 8, lp.base, 22, plan.horizon - lp.base);
  }
  /* 水洼亮斑 */
  for (i = 0; i < 12; i++) {
    var px2 = rnd() * W, py2 = plan.walkTop + H * 0.05 + rnd() * (plan.horizon - plan.walkTop - H * 0.06);
    ctx.fillStyle = _startScreenAlpha('#cfe4ff', 0.05 + rnd() * 0.07);
    ctx.beginPath();
    ctx.ellipse(px2, py2, 26 + rnd() * 70, 3.5 + rnd() * 5, 0, 0, 6.283);
    ctx.fill();
  }
  /* 门店街：小店 → 旗舰 → 前景店 */
  for (i = 0; i < plan.shops.length; i++) {
    if (plan.shops[i].kind === 'flagship') _ssFlagship(ctx, plan.shops[i], plan);
    else _ssShop(ctx, plan.shops[i], plan);
  }
  /* 树、街灯、排队的人与绳栏 */
  for (i = 0; i < plan.trees.length; i++) _ssTree(ctx, plan.trees[i], pal);
  for (i = 0; i < plan.lamps.length; i++) _ssLamp(ctx, plan.lamps[i], pal);
  var queueBase = H * 0.802;
  ctx.strokeStyle = 'rgba(150,60,50,.9)'; ctx.lineWidth = 2.4; ctx.lineCap = 'round';
  for (i = 0; i < plan.queue.length - 1; i++) {
    var q1 = plan.queue[i], q2 = plan.queue[i + 1];
    ctx.beginPath();
    ctx.moveTo(q1.x + 12, queueBase - H * 0.038);
    ctx.quadraticCurveTo((q1.x + q2.x) / 2 + 12, queueBase - H * 0.026,
      q2.x + 12, queueBase - H * 0.038);
    ctx.stroke();
  }
  for (i = 0; i < plan.queue.length; i++) {
    var q = plan.queue[i];
    ctx.fillStyle = 'rgba(20,16,12,.9)';
    ctx.fillRect(q.x + 10.5, queueBase - H * 0.042, 3, H * 0.042);
    ctx.fillStyle = '#e8c476';
    ctx.beginPath(); ctx.arc(q.x + 12, queueBase - H * 0.044, 3.2, 0, 6.283); ctx.fill();
    _ssPerson(ctx, q.x, queueBase, q.h, _startScreenShade(q.coat, pal.orb === 'moon' ? -0.34 : -0.08), q.phone);
    ctx.fillStyle = 'rgba(0,0,0,.30)';
    ctx.beginPath(); ctx.ellipse(q.x, queueBase + 3, q.h * 0.24, 3.4, 0, 0, 6.283); ctx.fill();
  }
  /* 江边栏杆与系缆桩灯 */
  var railY = plan.horizon - 7;
  ctx.strokeStyle = _startScreenShade(pal.ink, 0.34); ctx.lineWidth = 2.6;
  ctx.beginPath(); ctx.moveTo(0, railY - 17); ctx.lineTo(W, railY - 17); ctx.stroke();
  ctx.lineWidth = 1.8;
  ctx.beginPath(); ctx.moveTo(0, railY - 8); ctx.lineTo(W, railY - 8); ctx.stroke();
  for (i = 0; i <= 20; i++) {
    var rx = (W / 20) * i;
    ctx.fillStyle = _startScreenShade(pal.ink, 0.28);
    ctx.fillRect(rx - 1.6, railY - 19, 3.2, 19);
    if (i % 4 === 2) {
      _ssGlow(ctx, rx, railY - 23, 26, '#ffbe6e', 0.34 * pal.lampGlow);
      ctx.fillStyle = _startScreenAlpha('#ffd98c', 0.35 + 0.65 * pal.lampGlow);
      ctx.beginPath(); ctx.arc(rx, railY - 23, 3.4, 0, 6.283); ctx.fill();
    }
  }
  /* 江面 */
  var river = ctx.createLinearGradient(0, plan.horizon, 0, H);
  river.addColorStop(0, pal.river[0]); river.addColorStop(0.38, pal.river[1]);
  river.addColorStop(1, pal.river[2]);
  ctx.fillStyle = river; ctx.fillRect(0, plan.horizon, W, H - plan.horizon);
  ctx.fillStyle = _startScreenAlpha('#ffe9bb', 0.20 * pal.lampGlow + 0.04);
  ctx.fillRect(0, plan.horizon, W, 1.6);
  /* 灯火倒影柱：招牌、塔、月、街灯在水里拉成碎金 */
  var sources = plan.shops.map(function (s2) {
    return { x: s2.x + s2.w / 2, w: s2.w * 0.85, color: s2.color,
      a: s2.kind === 'flagship' ? 0.58 : 0.40 };
  });
  sources.push({ x: plan.tower.x, w: plan.tower.w * 1.8, color: pal.towerLight, a: 0.32 });
  sources.push({ x: orb.x, w: orb.r * 2.8, color: '#ffe9bb', a: 0.46 });
  plan.lamps.forEach(function (l2) {
    sources.push({ x: l2.x + 19, w: 26, color: '#ffbe6e', a: 0.26 });
  });
  for (i = 0; i < sources.length; i++) {
    var src = sources[i];
    for (j = 0; j < 68; j++) {
      var t = Math.pow(rnd(), 1.35);
      var wy = plan.horizon + 4 + t * (H - plan.horizon - 10);
      var spread = src.w * (0.32 + t * 0.85);
      var wx = src.x + (rnd() - 0.5) * spread;
      ctx.fillStyle = _startScreenAlpha(src.color,
        src.a * (1 - t * 0.78) * (0.35 + rnd() * 0.65) * (0.30 + 0.70 * pal.lampGlow));
      ctx.fillRect(wx, wy, (9 + rnd() * 44) * (0.5 + t), 1.9);
    }
  }
  /* 江面细波 */
  for (j = 0; j < 180; j++) {
    var fy = plan.horizon + 5 + rnd() * (H - plan.horizon - 12);
    ctx.fillStyle = _startScreenAlpha(rnd() < 0.6 ? '#b9d9f2' : '#ffe9bb',
      0.04 + rnd() * 0.09);
    ctx.fillRect(rnd() * W, fy, 9 + rnd() * 34, 1.3);
  }
  /* 游船：船舱灯火、灯笼串、水中倒影 */
  var boat = plan.boat, bw2 = boat.w, by = boat.y;
  for (j = 0; j < 26; j++) {
    var bt2 = rnd();
    ctx.fillStyle = _startScreenAlpha('#ffbe6e', 0.20 * (1 - bt2) * pal.lampGlow);
    ctx.fillRect(boat.x + rnd() * bw2, by + 16 + bt2 * (H - by - 22),
      10 + rnd() * 30, 1.6);
  }
  _ssPoly(ctx, [[boat.x, by], [boat.x + bw2, by],
    [boat.x + bw2 * 0.92, by + 15], [boat.x + bw2 * 0.08, by + 15]],
    _startScreenShade(pal.ink, 0.10));
  ctx.fillStyle = _startScreenAlpha('#c9a45c', 0.75);
  ctx.fillRect(boat.x, by - 2, bw2, 2.4);
  var cabinY = by - H * 0.058;
  ctx.fillStyle = _startScreenShade(pal.shopBody, -0.12);
  ctx.fillRect(boat.x + bw2 * 0.16, cabinY, bw2 * 0.62, H * 0.058);
  _ssPoly(ctx, [[boat.x + bw2 * 0.12, cabinY], [boat.x + bw2 * 0.47, cabinY - 13],
    [boat.x + bw2 * 0.82, cabinY]], _startScreenShade(pal.signBoard, -0.1));
  for (j = 0; j < 6; j++) {
    ctx.fillStyle = _startScreenAlpha('#ffd98c', 0.55 + 0.45 * pal.lampGlow);
    ctx.fillRect(boat.x + bw2 * (0.20 + j * 0.095), cabinY + 8, bw2 * 0.062, H * 0.058 - 16);
    ctx.fillStyle = 'rgba(40,28,16,.85)';
    ctx.fillRect(boat.x + bw2 * (0.20 + j * 0.095) + bw2 * 0.028, cabinY + 8, 2, H * 0.058 - 16);
    _ssDiner(ctx, boat.x + bw2 * (0.215 + j * 0.095), cabinY + H * 0.058 - 6,
      H * 0.026, 'rgba(38,24,14,.85)');
  }
  ctx.strokeStyle = 'rgba(255,205,130,.55)'; ctx.lineWidth = 1.2;
  ctx.beginPath();
  ctx.moveTo(boat.x + bw2 * 0.04, by - H * 0.055);
  ctx.quadraticCurveTo(boat.x + bw2 * 0.5, by - H * 0.028, boat.x + bw2 * 0.96, by - H * 0.055);
  ctx.stroke();
  for (j = 0; j <= 8; j++) {
    var lt = j / 8;
    var lx2 = boat.x + bw2 * (0.04 + 0.92 * lt);
    var ly2 = by - H * 0.055 + Math.sin(lt * Math.PI) * H * 0.020 + 7;
    _ssLantern(ctx, lx2, ly2, 6.5, pal, j % 2 ? '#d94f30' : '#e8a04c');
  }
  /* 江面薄雾 */
  var fog = ctx.createLinearGradient(0, plan.horizon - 4, 0, plan.horizon + H * 0.07);
  fog.addColorStop(0, pal.haze); fog.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.fillStyle = fog;
  ctx.fillRect(0, plan.horizon - 4, W, H * 0.07 + 4);
  /* 江面雾带：三条横雾错开飘，远近一下拉开（静态层，封顶三条） */
  for (i = 0; i < 3; i++) {
    var mistY = plan.horizon + H * (0.028 + i * 0.045);
    var mist = ctx.createLinearGradient(0, mistY - H * 0.016, 0, mistY + H * 0.016);
    mist.addColorStop(0, 'rgba(255,255,255,0)');
    mist.addColorStop(0.5, pal.haze);
    mist.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = mist;
    ctx.fillRect(W * (0.04 + i * 0.10), mistY - H * 0.016,
      W * (0.72 - i * 0.08), H * 0.032);
  }
  /* 前景：左上枝叶、右上大灯笼、边缘光斑，压出纵深 */
  ctx.strokeStyle = _startScreenShade(pal.tree, -0.42);
  ctx.lineCap = 'round';
  var branch = [[-10, -6, W * 0.10, H * 0.045, 9], [-8, H * 0.05, W * 0.075, H * 0.10, 6],
    [W * 0.05, -8, W * 0.15, H * 0.03, 5]];
  for (i = 0; i < branch.length; i++) {
    ctx.lineWidth = branch[i][4];
    ctx.beginPath();
    ctx.moveTo(branch[i][0], branch[i][1]);
    ctx.quadraticCurveTo(branch[i][2] * 0.5, branch[i][3] * 0.4, branch[i][2], branch[i][3]);
    ctx.stroke();
  }
  for (i = 0; i < 30; i++) {
    var bx2 = Math.pow(rnd(), 1.6) * W * 0.13, byy = Math.pow(rnd(), 1.7) * H * 0.11;
    ctx.fillStyle = _startScreenShade(pal.tree, -0.35 - rnd() * 0.3);
    ctx.globalAlpha = 0.16 + 0.46 * pal.lampGlow;
    ctx.beginPath(); ctx.arc(bx2, byy, 7 + rnd() * 16, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  ctx.strokeStyle = 'rgba(30,22,14,.9)'; ctx.lineWidth = 2;
  ctx.beginPath(); ctx.moveTo(W * 0.985, -4); ctx.lineTo(W * 0.985, H * 0.045); ctx.stroke();
  _ssLantern(ctx, W * 0.985, H * 0.045 + 34, 36, pal);
  for (i = 0; i < plan.bokeh.length; i++) {
    var bk = plan.bokeh[i];
    _ssGlow(ctx, bk.x, bk.y, bk.r, bk.warm ? '#ffbe6e' : '#a9cdf0',
      bk.a * (0.35 + 0.65 * pal.lampGlow));
  }
  /* 暗角与细颗粒，收住画面 */
  var vg = ctx.createRadialGradient(W * 0.56, H * 0.44, Math.min(W, H) * 0.42,
    W * 0.56, H * 0.44, Math.max(W, H) * 0.78);
  vg.addColorStop(0, 'rgba(2,6,18,0)');
  vg.addColorStop(1, pal.orb === 'moon' ? 'rgba(2,6,18,.46)' : 'rgba(10,26,52,.30)');
  ctx.fillStyle = vg; ctx.fillRect(0, 0, W, H);
  for (i = 0; i < 850; i++) {   // 颗粒减量，抵掉新增静态层次，封顶只降不升
    ctx.fillStyle = rnd() < 0.5 ? 'rgba(255,255,255,.05)' : 'rgba(0,0,0,.06)';
    ctx.fillRect(rnd() * W, rnd() * H, 1.3, 1.3);
  }
}
/* 动画帧：静态整景打底，只动封顶的一小撮——窗光闪烁、江面碎光、
 * 后厨蒸汽、塔尖信标、一块霓虹招牌偶尔闪一下。 */
function _startScreenPaintFrame(st, t) {
  var ctx = st.ctx, plan = st.plan;
  if (!ctx || !plan) return;
  _startScreenGuardCtx(ctx);
  var pal = plan.palette || startScreenPalette(plan.phase);
  if (st.staticCanvas) ctx.drawImage(st.staticCanvas, 0, 0, plan.w, plan.h);
  else _startScreenPaintStatic(ctx, plan);
  var drawn = 0;
  var rows = [plan.far, plan.near];
  for (var r = 0; r < rows.length && drawn < 96; r++) {
    for (var i = 0; i < rows[r].length && drawn < 96; i++) {
      var wins = rows[r][i].windows;
      for (var j = 0; j < wins.length && drawn < 96; j++) {
        var win = wins[j];
        if (win.tw < 0.74) continue;
        var a = pal.winAlpha * (0.22 + 0.68 * Math.abs(Math.sin(t / 1500 + win.phase)));
        ctx.fillStyle = win.warm ? pal.winWarmNear : pal.winCoolNear;
        ctx.globalAlpha = a;
        ctx.fillRect(win.x, win.y, win.w, win.h);
        drawn++;
      }
    }
  }
  ctx.globalAlpha = 1;
  /* 江面碎光缓缓漂移 */
  var rnd = startScreenRng(startScreenSeed + 11);
  for (var k = 0; k < 44; k++) {
    var baseX = rnd() * plan.w;
    var y = plan.horizon + 6 + rnd() * (plan.h - plan.horizon - 14);
    var drift = Math.sin(t / 2600 + k * 1.7) * 16;
    ctx.fillStyle = k % 3 ? '#f5c86b' : '#b9d9f2';
    ctx.globalAlpha = (0.04 + 0.11 * Math.abs(Math.sin(t / 900 + k))) *
      (0.35 + 0.65 * pal.lampGlow);
    ctx.fillRect(baseX + drift, y, 12 + rnd() * 30, 1.5);
  }
  ctx.globalAlpha = 1;
  /* 后厨蒸汽：从旗舰店与夜宵店屋顶袅袅升起 */
  var vents = [];
  for (i = 0; i < plan.shops.length; i++) {
    var shop = plan.shops[i];
    if (shop.kind === 'flagship' && shop._ventX) {
      vents.push({ x: shop._ventX, y: shop._ventY });
    }
    if (shop.name === '夜宵大排档') vents.push({ x: shop.x + shop.w * 0.7, y: shop.y });
  }
  for (var v = 0; v < vents.length; v++) {
    for (var p = 0; p < 7; p++) {
      var life = ((t / 4200) + p / 7 + v * 0.37) % 1;
      var vx = vents[v].x + Math.sin(life * 9 + p * 2.1) * 9 + life * 26;
      var vy = vents[v].y - life * plan.h * 0.11;
      _ssGlow(ctx, vx, vy, 9 + life * 30, '#ffffff', 0.13 * (1 - life));
    }
  }
  /* 信标呼吸 */
  var beaconA = 0.25 + 0.75 * Math.pow(Math.abs(Math.sin(t / 1100)), 3);
  _ssGlow(ctx, plan.tower.x, plan.tower.top - 32, 20, '#ff5a4a',
    0.5 * beaconA * pal.lampGlow);
  /* 夜宵招牌偶尔闪一下，像真霓虹 */
  for (i = 0; i < plan.shops.length; i++) {
    var ns = plan.shops[i];
    if (ns.name === '夜宵大排档' && ns._sign && pal.lampGlow > 0.3) {
      var flick = Math.sin(t / 90) > 0.93 || Math.sin(t / 1730) > 0.985;
      if (flick) {
        ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
        ctx.font = '700 ' + ns._sign.fs +
          'px "Songti SC","STSong","Noto Serif SC","Noto Serif CJK SC","SimSun",serif';
        ctx.fillStyle = 'rgba(10,20,40,.55)';
        ctx.fillText(ns.name, ns._sign.x, ns._sign.y + 1);
      }
    }
  }
}
function _startScreenSetupCanvas(st) {
  var canvas = st.canvas;
  if (!canvas || typeof canvas.getContext !== 'function') return;
  var ctx = null;
  try { ctx = canvas.getContext('2d'); } catch (e) { ctx = null; }
  if (!ctx) return;
  st.ctx = ctx;
  var vw = 1280, vh = 720;
  try {
    if (typeof window !== 'undefined' && window) {
      vw = window.innerWidth || vw; vh = window.innerHeight || vh;
    }
  } catch (e) {}
  var dpr = 1;
  try {
    if (typeof window !== 'undefined' && window && window.devicePixelRatio) {
      dpr = Math.max(1, Math.min(1.5, window.devicePixelRatio));   // 清晰度封顶，护性能
    }
  } catch (e) {}
  var city = (st.info && st.info.state === 'ok') ? st.info.city : '';
  st.plan = startScreenScenePlan(startScreenSeed + startScreenCitySeed(city), vw, vh,
    { phase: st.previewPhase || (st.moment ? st.moment.phase : 'night'), city: city });
  canvas.width = Math.round(st.plan.w * dpr);
  canvas.height = Math.round(st.plan.h * dpr);
  if (typeof ctx.setTransform === 'function') ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  /* 静态层预先画好，动画帧只贴图加碎光 */
  st.staticCanvas = null;
  try {
    if (typeof document !== 'undefined' && document && typeof document.createElement === 'function') {
      var off = document.createElement('canvas');
      off.width = canvas.width; off.height = canvas.height;
      var octx = (typeof off.getContext === 'function') ? off.getContext('2d') : null;
      if (octx) {
        if (typeof octx.setTransform === 'function') octx.setTransform(dpr, 0, 0, dpr, 0, 0);
        _startScreenPaintStatic(octx, st.plan);
        st.staticCanvas = off;
      }
    }
  } catch (e) { st.staticCanvas = null; }
  _startScreenPaintFrame(st, 0);
  if (st.reduced || typeof requestAnimationFrame !== 'function') return;  // 减少动态：静止一帧
  var last = 0;
  var step = function (t) {
    if (!_startScreenState || _startScreenState !== st || st.leaving) return;
    if (!last || t - last >= 33) {           // 约 30 帧封顶
      last = t;
      var hidden = false;
      try { hidden = typeof document !== 'undefined' && document && document.hidden === true; } catch (e) {}
      if (!hidden) _startScreenPaintFrame(st, t);
    }
    st.raf = requestAnimationFrame(step);
  };
  st.raf = requestAnimationFrame(step);
}

/* ---------------- 首帧遮罩 ----------------
 * 本文件一执行就同步盖住画面（不等页面就绪），游戏首帧不露脸。
 * 品牌 + 开门亮灯的仪式文案轮换，不报假进度；正式启动屏一
 * append 就同帧摘掉，无缝衔接。兜底自摘，绝不把人关在门外。 */
function startScreenCoverBg(phase) {
  var pal = startScreenPalette(phase);
  return 'linear-gradient(180deg,' + pal.sky[0] + ' 0%,' + pal.sky[1] + ' 55%,' + pal.sky[2] + ' 100%)';
}
function startScreenCoverHTML(info) {
  return '<div class="ss-cover-halo" aria-hidden="true"></div>' +
    '<div class="ss-cover-brandrow"><h1 class="ss-cover-brand">行无疆</h1>' +
    '<span class="ss-cover-seal" aria-hidden="true">疆</span></div>' +
    '<p class="ss-cover-company">行无疆餐饮管理有限公司</p>' +
    '<p class="ss-cover-line" data-ss-cover="line">' +
    startScreenEscapeHtml(startScreenLoadingLineAt(info, 0)) + '</p>' +
    '<div class="ss-cover-dots" aria-hidden="true"><i></i><i></i><i></i></div>';
}
function startScreenCoverIsShowing() { return !!_startScreenCover; }
function startScreenCoverHide() {
  var cover = _startScreenCover;
  if (!cover) return { ok: true, hidden: false };
  _startScreenCover = null;
  if (cover.timer != null && typeof clearTimeout === 'function') {
    try { clearTimeout(cover.timer); } catch (e) {}
  }
  if (cover.failsafe != null && typeof clearTimeout === 'function') {
    try { clearTimeout(cover.failsafe); } catch (e) {}
  }
  try {
    if (cover.el && cover.el.parentNode && typeof cover.el.parentNode.removeChild === 'function') {
      cover.el.parentNode.removeChild(cover.el);
    } else if (cover.el && typeof cover.el.remove === 'function') cover.el.remove();
  } catch (e) {}
  return { ok: true, hidden: true };
}
function startScreenCoverShow(opts) {
  opts = opts || {};
  if (_startScreenCover) return { ok: true, shown: true, reason: 'already-showing' };
  if (_startScreenState) return { ok: true, shown: false, reason: 'screen-showing' };
  if (typeof document === 'undefined' || !document ||
      typeof document.createElement !== 'function' ||
      !(document.documentElement || document.body)) {
    return { ok: false, shown: false, reason: 'no-document' };
  }
  var info = opts.info || null;
  if (!info) {
    var raw = (_startScreenBootRaw !== undefined) ? _startScreenBootRaw : null;
    if (raw === null && _startScreenBootRaw === undefined) {
      try {
        var st0 = startScreenStorage(opts.storage);
        if (st0) raw = st0.getItem(_startScreenSaveKey());
      } catch (e) { raw = null; }
    }
    info = startScreenParseSave(raw);
  }
  var moment = opts.moment || startScreenMoment(info);
  var el = document.createElement('div');
  el.id = 'twin-start-cover';
  try {
    el.setAttribute('role', 'status');
    el.setAttribute('aria-label', '行无疆');
    el.setAttribute('data-phase', moment.phase);
  } catch (e) {}
  try {
    /* 关键样式内联：样式表还没生效的那一帧也已经是不透明的 */
    el.style.cssText = 'position:fixed;inset:0;z-index:99995;background:' +
      startScreenCoverBg(moment.phase);
  } catch (e) {}
  el.innerHTML = startScreenCoverHTML(info);
  try {
    var styleEl = document.createElement('style');
    styleEl.textContent = startScreenCSS();
    if (typeof el.appendChild === 'function') el.appendChild(styleEl);
  } catch (e) {}
  var host = document.documentElement || document.body;
  host.appendChild(el);
  var cover = { el: el, info: info, moment: moment, lineIdx: 0, timer: null, failsafe: null };
  _startScreenCover = cover;
  var reduced = _startScreenReducedMotion();
  if (!reduced && typeof setTimeout === 'function') {
    var tick = function () {
      if (_startScreenCover !== cover) return;
      cover.lineIdx++;
      try {
        var lineEl = el.querySelector('[data-ss-cover="line"]');
        if (lineEl) lineEl.textContent = startScreenLoadingLineAt(info, cover.lineIdx);
      } catch (e) {}
      cover.timer = setTimeout(tick, 1150);
      try { if (cover.timer && typeof cover.timer.unref === 'function') cover.timer.unref(); } catch (e) {}
    };
    cover.timer = setTimeout(tick, 1150);
    try { if (cover.timer && typeof cover.timer.unref === 'function') cover.timer.unref(); } catch (e) {}
  }
  if (typeof setTimeout === 'function') {
    cover.failsafe = setTimeout(function () {
      if (!_startScreenState) startScreenCoverHide();
    }, 30000);
    try { if (cover.failsafe && typeof cover.failsafe.unref === 'function') cover.failsafe.unref(); } catch (e) {}
  }
  return { ok: true, shown: true, info: info, moment: moment };
}
/* 自动盖遮罩：与自动显示同一套开关——手动模式、勾过直接进入、
 * 新局已开好放行时都不盖，免得闪一下又摘掉 */
function _startScreenAutoCover() {
  try {
    if (typeof startScreenManualOnly !== 'undefined' && startScreenManualOnly) return;
    if (typeof document === 'undefined' || !document) return;
    var storage = startScreenStorage(null);
    if (_startScreenBootPending && !startScreenNewGamePending(storage)) return;
    if (!startScreenShouldShow(storage)) return;
    startScreenCoverShow({ storage: storage });
  } catch (e) {}
}

/* ---------------- 显示 / 进入 ---------------- */
function startScreenIsShowing() { return !!_startScreenState; }
function _startScreenHooks(opts) {
  var hooks = {};
  try {
    if (typeof startScreenHooks !== 'undefined' && startScreenHooks) hooks = startScreenHooks;
  } catch (e) {}
  return {
    onContinue: (opts && opts.onContinue) || hooks.onContinue || null,
    onNewGame: (opts && opts.onNewGame) || hooks.onNewGame || null
  };
}
function _startScreenNotice(st, text) {
  try {
    var n = st.el.querySelector('[data-ss="notice"]');
    if (n) { n.textContent = text; n.hidden = !text; }
  } catch (e) {}
}
function _startScreenApplySkip(st) {
  try {
    var box = st.el.querySelector('[data-ss="skip"]');
    if (box && box.checked) startScreenPrefSetSkip(st.storage, true);
  } catch (e) {}
}
function _startScreenTeardown(st) {
  if (st.phaseTimer != null && typeof clearTimeout === 'function') {
    try { clearTimeout(st.phaseTimer); } catch (e) {}
    st.phaseTimer = null;
  }
  if (st.leaveTimer != null && typeof clearTimeout === 'function') {
    try { clearTimeout(st.leaveTimer); } catch (e) {}
    st.leaveTimer = null;
  }
  if (st.raf != null && typeof cancelAnimationFrame === 'function') {
    try { cancelAnimationFrame(st.raf); } catch (e) {}
  }
  st.raf = null; st.ctx = null; st.staticCanvas = null; st.plan = null;
  try {
    if (typeof document !== 'undefined' && document && st.onKey &&
        typeof document.removeEventListener === 'function') {
      document.removeEventListener('keydown', st.onKey, true);
    }
  } catch (e) {}
  try {
    if (typeof window !== 'undefined' && window && st.onResize &&
        typeof window.removeEventListener === 'function') {
      window.removeEventListener('resize', st.onResize);
    }
  } catch (e) {}
  try {
    if (st.el && st.el.parentNode && typeof st.el.parentNode.removeChild === 'function') {
      st.el.parentNode.removeChild(st.el);
    } else if (st.el && typeof st.el.remove === 'function') st.el.remove();
  } catch (e) {}
  try {
    if (typeof document !== 'undefined' && document && document.body && document.body.style) {
      document.body.style.overflow = st.prevOverflow || '';
    }
  } catch (e) {}
  if (_startScreenState === st) _startScreenState = null;
}
/* 推镜淡出进入：画面缓缓推近城市、字幕退场，底下已就绪的总部/
 * 地图随之显出来；转场中点按或按键立即跳过。减少动态时直接进。 */
function _startScreenFinishLeave(st) {
  if (st.leaveTimer != null && typeof clearTimeout === 'function') {
    try { clearTimeout(st.leaveTimer); } catch (e) {}
    st.leaveTimer = null;
  }
  _startScreenTeardown(st);
}
function startScreenDismiss() {
  var st = _startScreenState;
  if (!st) return { ok: true, dismissed: false };
  if (st.leaving) { _startScreenFinishLeave(st); return { ok: true, dismissed: true, skipped: true }; }
  st.leaving = true;
  _startScreenApplySkip(st);
  if (st.raf != null && typeof cancelAnimationFrame === 'function') {
    try { cancelAnimationFrame(st.raf); } catch (e) {}
    st.raf = null;
  }
  try { if (st.el.classList) st.el.classList.add('ss-leaving'); } catch (e) {}
  if (st.reduced || typeof setTimeout !== 'function') {
    _startScreenTeardown(st);
  } else {
    /* 转场可跳过：点一下或按任意键立刻进，不让人等 */
    try {
      if (st.el && typeof st.el.addEventListener === 'function') {
        st.el.addEventListener('click', function () { _startScreenFinishLeave(st); });
      }
    } catch (e) {}
    st.leaveTimer = setTimeout(function () { _startScreenFinishLeave(st); }, 640);
  }
  return { ok: true, dismissed: true };
}
function _startScreenEnterContinue(st) {
  var hooks = _startScreenHooks(st.opts);
  startScreenDismiss();
  if (typeof hooks.onContinue === 'function') {
    try { hooks.onContinue(st.info); } catch (e) {}
  }
}
function _startScreenEnterNew(st) {
  var hooks = _startScreenHooks(st.opts);
  _startScreenApplySkip(st);
  var result = null;
  try {
    result = (typeof hooks.onNewGame === 'function')
      ? hooks.onNewGame(st.info)
      : startScreenDefaultNewGame(st.storage);
  } catch (e) { result = { ok: false }; }
  if (result === false || (result && result.ok === false)) {
    _startScreenSetConfirm(st, false);
    _startScreenNotice(st, '重新开始没能办成，你的经营记录还好好地在。稍后再试，或先继续经营。');
    return;
  }
  /* 钩子接管（多半是清档刷新）或默认路已刷新：这一屏淡出让路 */
  startScreenDismiss();
}
function _startScreenSetConfirm(st, open) {
  st.confirming = !!open;
  try {
    var actions = st.el.querySelector('[data-ss="actions"]');
    var confirm = st.el.querySelector('[data-ss="confirm"]');
    if (actions) actions.hidden = !!open;
    if (confirm) confirm.hidden = !open;
    var focusSel = open ? '[data-ss="confirm-no"]'
      : (startScreenEntryPlan(st.info).primary === 'continue' ? '[data-ss="continue"]' : '[data-ss="start"]');
    var btn = st.el.querySelector(focusSel);
    if (btn && typeof btn.focus === 'function') btn.focus();
  } catch (e) {}
}
/* 换个时段看看街景：只重画眼前光影，经营时刻、账目、存档全不动。
 * 先轻轻淡下去再换景；减少动态时直接换，不让人等。 */
function _startScreenPreviewPhase(st, requested) {
  if (!st || st.leaving || st.confirming) return { ok: false, reason: 'busy' };
  var plan = startScreenPhasePreviewPlan(st.previewPhase || st.moment.phase, requested);
  if (!plan.valid || !plan.changed) return { ok: true, phase: plan.phase, changed: false };
  st.previewPhase = plan.phase;
  try {
    for (var i = 0; i < startScreenPhaseOrder.length; i++) {
      var ph = startScreenPhaseOrder[i];
      var btn = st.el.querySelector('[data-ss-phase="' + ph + '"]');
      if (btn && typeof btn.setAttribute === 'function') {
        btn.setAttribute('aria-pressed', ph === plan.phase ? 'true' : 'false');
      }
    }
  } catch (e) {}
  var repaint = function () {
    st.phaseTimer = null;
    if (_startScreenState !== st || st.leaving) return;
    try { st.el.setAttribute('data-phase', plan.phase); } catch (e) {}
    if (st.raf != null && typeof cancelAnimationFrame === 'function') {
      try { cancelAnimationFrame(st.raf); } catch (e) {}
      st.raf = null;
    }
    _startScreenSetupCanvas(st);
    try {
      if (st.canvas && st.canvas.classList) st.canvas.classList.remove('ss-phase-fading');
    } catch (e) {}
  };
  if (st.phaseTimer != null && typeof clearTimeout === 'function') {
    try { clearTimeout(st.phaseTimer); } catch (e) {}
    st.phaseTimer = null;
  }
  if (st.reduced || typeof setTimeout !== 'function') { repaint(); }
  else {
    try {
      if (st.canvas && st.canvas.classList) st.canvas.classList.add('ss-phase-fading');
    } catch (e) {}
    st.phaseTimer = setTimeout(repaint, 170);
  }
  return { ok: true, phase: plan.phase, changed: true };
}
function startScreenShow(opts) {
  opts = opts || {};
  if (_startScreenState) return { ok: true, shown: true, reason: 'already-showing', info: _startScreenState.info };
  var storage = startScreenStorage(opts.storage);
  /* 来时带着「待重新开始」、现在标记已被启动流程清掉：新局已经开好，
   * 直接放行，不再拦一次（手动强开 force 时不走这条） */
  if (!opts.force && _startScreenBootPending && !startScreenNewGamePending(storage)) {
    _startScreenBootPending = false;
    startScreenCoverHide();
    return { ok: true, shown: false, reason: 'new-game-entered' };
  }
  if (!opts.force && !startScreenShouldShow(storage)) {
    startScreenCoverHide();
    return { ok: true, shown: false, reason: 'pref-skip' };
  }
  if (typeof document === 'undefined' || !document || !document.body ||
      typeof document.createElement !== 'function') {
    return { ok: false, shown: false, reason: 'no-document' };
  }
  var raw;
  if (typeof opts.saveRaw === 'string' || opts.saveRaw === null) raw = opts.saveRaw;
  else if (_startScreenBootRaw !== undefined) raw = _startScreenBootRaw;
  else {
    raw = null;
    try { if (storage) raw = storage.getItem(_startScreenSaveKey()); } catch (e) { raw = null; }
  }
  var info = startScreenParseSave(raw);
  var moment = opts.moment || startScreenMoment(info, opts.now);
  var el = document.createElement('div');
  el.id = 'twin-start-screen';
  try {
    el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '行无疆'); el.setAttribute('data-phase', moment.phase);
  } catch (e) {}
  var styleEl = null;
  try {
    styleEl = document.createElement('style');
    styleEl.textContent = startScreenCSS();
  } catch (e) { styleEl = null; }
  el.innerHTML = startScreenHTML(info, opts.version, moment);
  if (styleEl && typeof el.appendChild === 'function') {
    try { el.appendChild(styleEl); } catch (e) {}
  }
  var st = {
    el: el, opts: opts, storage: storage, info: info, moment: moment,
    canvas: null, ctx: null, plan: null, staticCanvas: null, raf: null,
    confirming: false, leaving: false, reduced: _startScreenReducedMotion(),
    previewPhase: moment.phase, phaseTimer: null,
    onKey: null, onResize: null, prevOverflow: ''
  };
  _startScreenState = st;
  try {
    if (document.body.style) {
      st.prevOverflow = document.body.style.overflow || '';
      document.body.style.overflow = 'hidden';
    }
  } catch (e) {}
  document.body.appendChild(el);
  startScreenCoverHide();   // 启动屏已盖上，同帧摘遮罩，不露游戏画面
  try { st.canvas = el.querySelector('[data-ss="canvas"]'); } catch (e) { st.canvas = null; }
  _startScreenSetupCanvas(st);
  /* 上次重新开始没生效（守卫没接上）：明说，记录还在 */
  if (_startScreenBootPending && startScreenNewGamePending(storage)) {
    startScreenClearNewGamePending(storage);
    _startScreenBootPending = false;
    _startScreenNotice(st, '上次重新开始没有生效，你的经营记录还在。想重开的话，再点一次开始经营。');
  }
  function bind(sel, fn) {
    try {
      var node = el.querySelector(sel);
      if (node && typeof node.addEventListener === 'function') node.addEventListener('click', fn);
      return node;
    } catch (e) { return null; }
  }
  var plan = startScreenEntryPlan(info);
  bind('[data-ss="continue"]', function () { _startScreenEnterContinue(st); });
  bind('[data-ss="start"]', function () {
    if (plan.confirmNew) _startScreenSetConfirm(st, true);
    else _startScreenEnterNew(st);
  });
  bind('[data-ss="confirm-yes"]', function () { _startScreenEnterNew(st); });
  bind('[data-ss="confirm-no"]', function () { _startScreenSetConfirm(st, false); });
  startScreenPhaseOrder.forEach(function (ph) {
    bind('[data-ss-phase="' + ph + '"]', function () { _startScreenPreviewPhase(st, ph); });
  });
  try {
    var skipBox = el.querySelector('[data-ss="skip"]');
    if (skipBox && typeof skipBox.addEventListener === 'function') {
      skipBox.addEventListener('change', function () {
        startScreenPrefSetSkip(storage, !!skipBox.checked);
      });
    }
  } catch (e) {}
  st.onKey = function (ev) {
    if (!ev) return;
    if (st.leaving) { _startScreenFinishLeave(st); return; }   // 转场中按键跳过
    var key = ev.key || '';
    if (key === 'Escape') {
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      if (st.confirming) _startScreenSetConfirm(st, false);   // 先退回，不误进
      else if (plan.primary === 'continue') _startScreenEnterContinue(st);
      else if (!plan.confirmNew) _startScreenEnterNew(st);
      else _startScreenSetConfirm(st, true);                  // 坏档：Esc 也不直接覆盖
    } else if (key === 'Enter') {
      if (st.confirming) return;                              // 确认覆盖必须亲手点
      var tag = '';
      try { tag = (ev.target && ev.target.tagName) || ''; } catch (e) {}
      if (tag === 'BUTTON' || tag === 'INPUT') return;        // 焦点在按钮上时交给按钮自己
      if (typeof ev.preventDefault === 'function') ev.preventDefault();
      if (plan.primary === 'continue') _startScreenEnterContinue(st);
      else if (!plan.confirmNew) _startScreenEnterNew(st);
      else _startScreenSetConfirm(st, true);
    }
  };
  try {
    if (typeof document.addEventListener === 'function') {
      document.addEventListener('keydown', st.onKey, true);
    }
  } catch (e) {}
  var resizeTimer = null;
  st.onResize = function () {
    if (resizeTimer != null && typeof clearTimeout === 'function') clearTimeout(resizeTimer);
    var rebuild = function () {
      if (_startScreenState !== st || st.leaving) return;
      if (st.raf != null && typeof cancelAnimationFrame === 'function') {
        try { cancelAnimationFrame(st.raf); } catch (e) {}
        st.raf = null;
      }
      _startScreenSetupCanvas(st);
    };
    if (typeof setTimeout === 'function') resizeTimer = setTimeout(rebuild, 160);
    else rebuild();
  };
  try {
    if (typeof window !== 'undefined' && window && typeof window.addEventListener === 'function') {
      window.addEventListener('resize', st.onResize);
    }
  } catch (e) {}
  try {
    var primaryBtn = el.querySelector(plan.primary === 'continue' ? '[data-ss="continue"]' : '[data-ss="start"]');
    if (primaryBtn && typeof primaryBtn.focus === 'function') primaryBtn.focus();
  } catch (e) {}
  return { ok: true, shown: true, info: info, moment: moment };
}

/* 首帧遮罩在本文件执行当下就盖上（同步、不等页面就绪）：浏览器
 * 还没来得及画游戏画面，遮罩已经在最上层。随后自动显示接手，
 * 启动屏 append 后同帧摘遮罩。 */
_startScreenAutoCover();

/* 自动显示：页面就绪后弹一次（版本号与读档都已就绪）；玩家勾过
 * 「以后直接进入」则不弹。集成组定义 startScreenManualOnly 可关。 */
(function _startScreenAutoShow() {
  try {
    if (typeof startScreenManualOnly !== 'undefined' && startScreenManualOnly) return;
    if (typeof document === 'undefined' || !document) return;
    if (document.readyState === 'complete') {
      startScreenShow();
    } else if (typeof document.addEventListener === 'function') {
      var once = function () {
        try { document.removeEventListener('DOMContentLoaded', once); } catch (e) {}
        startScreenShow();
      };
      document.addEventListener('DOMContentLoaded', once);
    }
  } catch (e) {}
})();
/* ================= /PC 启动界面 ================= */
