/* ================= PC 启动界面（sandbox/startscreen.js 拼入，务必与源文件同步改） =================
 * 打开游戏先落在一屏城市夜景上：江面灯火、楼群窗光、街边门店招牌，
 * 品牌大字居中，玩家选「继续经营」或「开始经营」再进总部。背景全部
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
  return {
    state: 'ok',
    day: Math.floor(day),
    dateText: dateText,
    stores: stores,
    cash: cash,
    cashText: cash == null ? '' : startScreenMoneyText(cash),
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
function startScreenScenePlan(seed, w, h) {
  var W = Math.max(320, Math.min(3840, Math.round(Number(w) || 1280)));
  var H = Math.max(240, Math.min(2160, Math.round(Number(h) || 720)));
  var rnd = startScreenRng(seed);
  var horizon = Math.round(H * 0.70);          // 江面从这里往下
  var shore = Math.round(H * 0.64);            // 楼群脚下、江岸线
  var stars = [];
  var starN = Math.min(160, Math.round(W / 9));
  for (var i = 0; i < starN; i++) {
    stars.push({ x: rnd() * W, y: rnd() * H * 0.42, r: 0.6 + rnd() * 1.3, phase: rnd() * 6.283 });
  }
  function row(baseY, minH, maxH, minW, maxW, winChance, cap) {
    var list = [], x = -20 - rnd() * 30, wins = 0;
    while (x < W + 20 && list.length < cap) {
      var bw = minW + rnd() * (maxW - minW);
      var bh = minH + rnd() * (maxH - minH);
      var b = { x: x, y: baseY - bh, w: bw, h: bh, windows: [] };
      var cols = Math.max(1, Math.floor(bw / 15));
      var rows = Math.max(1, Math.floor(bh / 19));
      for (var c = 0; c < cols; c++) {
        for (var r = 0; r < rows; r++) {
          if (rnd() < winChance && wins < 900) {
            b.windows.push({
              x: x + 5 + c * 15, y: b.y + 7 + r * 19,
              warm: rnd() < 0.78, phase: rnd() * 6.283, tw: rnd()
            });
            wins++;
          }
        }
      }
      list.push(b);
      x += bw + 2 + rnd() * 10;
    }
    return list;
  }
  var far = row(shore, H * 0.16, H * 0.44, 34, 74, 0.30, 46);
  var near = row(shore + Math.round(H * 0.015), H * 0.10, H * 0.34, 46, 104, 0.42, 34);
  var winTotal = 0;
  far.concat(near).forEach(function (b) { winTotal += b.windows.length; });
  /* 街边一排门店：招牌亮着，店里透着暖光 */
  var signNames = ['行无疆', '茶餐厅', '夜宵大排档', '烘焙坊', '行无疆 · 旗舰店', '小炒馆'];
  var signColors = ['#f5c86b', '#ffd9a0', '#ff9d7a', '#ffe3b3', '#f5c86b', '#a8e6cf'];
  var shops = [];
  var shopW = W / signNames.length;
  for (var s = 0; s < signNames.length; s++) {
    shops.push({
      x: s * shopW + 6, w: shopW - 12,
      y: shore - Math.round(H * 0.085), h: Math.round(H * 0.085),
      name: signNames[s], color: signColors[s], phase: rnd() * 6.283
    });
  }
  return {
    w: W, h: H, horizon: horizon, shore: shore,
    moon: { x: W * 0.82, y: H * 0.15, r: Math.max(20, H * 0.038) },
    stars: stars, far: far, near: near, shops: shops,
    windowTotal: winTotal
  };
}

/* ---------------- 覆盖层文案与样式 ---------------- */
function startScreenCSS() {
  return [
    '#twin-start-screen{position:fixed;inset:0;z-index:99990;overflow:hidden;',
    'background:#050d24;color:#f3e9d2;font-family:"PingFang SC","Microsoft YaHei",system-ui,sans-serif;',
    'opacity:1;transition:opacity .48s ease}',
    '#twin-start-screen.ss-leaving{opacity:0;pointer-events:none}',
    '#twin-start-screen [hidden]{display:none!important}',
    '#twin-start-screen canvas.ss-night{position:absolute;inset:0;width:100%;height:100%;display:block}',
    '#twin-start-screen .ss-veil{position:absolute;inset:0;pointer-events:none;',
    'background:radial-gradient(ellipse 90% 70% at 50% 42%,rgba(5,13,36,0) 40%,rgba(3,8,24,.55) 100%),',
    'linear-gradient(180deg,rgba(3,8,24,.35) 0%,rgba(3,8,24,0) 26%,rgba(3,8,24,0) 62%,rgba(3,8,24,.62) 100%)}',
    '#twin-start-screen .ss-main{position:absolute;inset:0;display:flex;flex-direction:column;',
    'align-items:center;justify-content:center;text-align:center;padding:32px 24px 84px;box-sizing:border-box}',
    '#twin-start-screen .ss-eyebrow{font-size:14px;letter-spacing:.55em;text-indent:.55em;color:#c9a45c;margin:0 0 14px}',
    '#twin-start-screen .ss-brand{margin:0;font-size:min(104px,13vw);line-height:1.05;font-weight:800;',
    'letter-spacing:.14em;text-indent:.14em;',
    'background:linear-gradient(180deg,#fff6dd 8%,#f5c86b 52%,#c98f2e 96%);',
    '-webkit-background-clip:text;background-clip:text;color:transparent;',
    'filter:drop-shadow(0 6px 26px rgba(245,200,107,.28))}',
    '#twin-start-screen .ss-company{margin:14px 0 0;font-size:17px;letter-spacing:.42em;text-indent:.42em;color:#e8dcc0}',
    '#twin-start-screen .ss-rule{width:210px;height:1px;margin:24px 0 18px;',
    'background:linear-gradient(90deg,transparent,#c9a45c,transparent)}',
    '#twin-start-screen .ss-line{margin:0;font-size:16px;line-height:1.9;color:#cfd8ee}',
    '#twin-start-screen .ss-actions{margin-top:26px;display:flex;flex-direction:column;align-items:center;gap:13px}',
    '#twin-start-screen button.ss-btn{cursor:pointer;width:348px;max-width:86vw;padding:15px 22px;',
    'border-radius:12px;font-size:18px;letter-spacing:.3em;text-indent:.3em;font-family:inherit;',
    'transition:transform .16s ease,box-shadow .16s ease,background .16s ease}',
    '#twin-start-screen button.ss-primary{border:1px solid #e9bd63;color:#2a1c05;font-weight:700;',
    'background:linear-gradient(180deg,#ffe1a1,#f0b84e);box-shadow:0 10px 34px rgba(240,184,78,.35)}',
    '#twin-start-screen button.ss-primary:hover{transform:translateY(-1px);box-shadow:0 14px 40px rgba(240,184,78,.45)}',
    '#twin-start-screen button.ss-ghost{border:1px solid rgba(201,164,92,.55);color:#e8dcc0;',
    'background:rgba(8,22,51,.55);backdrop-filter:blur(4px)}',
    '#twin-start-screen button.ss-ghost:hover{background:rgba(16,36,76,.72)}',
    '#twin-start-screen button.ss-btn:focus-visible{outline:2px solid #ffe1a1;outline-offset:3px}',
    '#twin-start-screen .ss-saveinfo{margin:0;font-size:13.5px;line-height:1.8;color:#c6d2f0;',
    'background:rgba(6,16,40,.62);padding:5px 18px;border-radius:999px;backdrop-filter:blur(3px)}',
    '#twin-start-screen .ss-company,#twin-start-screen .ss-line,#twin-start-screen .ss-eyebrow{',
    'text-shadow:0 2px 14px rgba(3,8,24,.9),0 0 4px rgba(3,8,24,.9)}',
    '#twin-start-screen .ss-saveinfo b{color:#f5c86b;font-weight:600}',
    '#twin-start-screen .ss-notice{margin:0;max-width:520px;font-size:14px;line-height:1.8;color:#ffd9a0;',
    'background:rgba(6,16,40,.62);padding:5px 18px;border-radius:999px;backdrop-filter:blur(3px);',
    'text-shadow:0 2px 14px rgba(3,8,24,.9)}',
    '#twin-start-screen .ss-confirm{max-width:520px;padding:20px 26px;border-radius:14px;',
    'border:1px solid rgba(201,164,92,.5);background:rgba(6,16,40,.82);backdrop-filter:blur(6px)}',
    '#twin-start-screen .ss-confirm p{margin:0 0 18px;font-size:15.5px;line-height:1.9;color:#f3e9d2}',
    '#twin-start-screen .ss-confirm .ss-row{display:flex;gap:14px;justify-content:center;flex-wrap:wrap}',
    '#twin-start-screen .ss-confirm button.ss-btn{width:auto;padding:12px 26px;font-size:16px}',
    '#twin-start-screen .ss-skip{margin-top:26px;display:flex;align-items:center;gap:9px;',
    'font-size:13.5px;color:#93a3c9;cursor:pointer;user-select:none}',
    '#twin-start-screen .ss-skip input{width:16px;height:16px;accent-color:#e9bd63;cursor:pointer}',
    '#twin-start-screen .ss-foot{position:absolute;left:0;right:0;bottom:0;display:flex;',
    'justify-content:space-between;align-items:flex-end;padding:20px 28px;box-sizing:border-box;',
    'font-size:12.5px;color:#7e8fb8;pointer-events:none}',
    '#twin-start-screen .ss-foot .ss-ver{letter-spacing:.18em;color:#c9a45c}',
    '@media (prefers-reduced-motion:reduce){#twin-start-screen{transition:none}',
    '#twin-start-screen button.ss-btn{transition:none}}'
  ].join('');
}
/* 覆盖层内层 HTML（纯字符串，可测文案）；info 决定入口局面 */
function startScreenHTML(info, version) {
  var plan = startScreenEntryPlan(info);
  var ver = (typeof version === 'string' && version) ? version : startScreenVersionText();
  var h = '';
  h += '<canvas class="ss-night" data-ss="canvas" aria-hidden="true"></canvas>';
  h += '<div class="ss-veil" aria-hidden="true"></div>';
  h += '<div class="ss-main">';
  h += '<p class="ss-eyebrow">一座城的饭桌，由你来摆</p>';
  h += '<h1 class="ss-brand">行无疆</h1>';
  h += '<p class="ss-company">行无疆餐饮管理有限公司</p>';
  h += '<div class="ss-rule" aria-hidden="true"></div>';
  h += '<p class="ss-line">华灯初上，江风里都是饭菜香。<br>这一城的胃口，今晚也交给你了。</p>';
  h += '<div class="ss-actions" data-ss="actions">';
  if (info && info.state === 'broken') {
    h += '<p class="ss-notice" data-ss="broken">上次的经营记录读不出来了，可能是保存时出了岔子。' +
      '重新开始的话，会从头开一家新的。</p>';
  } else if (info && info.state === 'none') {
    h += '<p class="ss-notice" data-ss="fresh">第一家店的灯还没亮起来——今晚，就从这里开始。</p>';
  }
  h += '<p class="ss-notice" data-ss="notice" hidden></p>';
  if (plan.showContinue) {
    h += '<button type="button" class="ss-btn ss-primary" data-ss="continue">继续经营</button>';
    h += '<p class="ss-saveinfo"><b>' + startScreenEscapeHtml(startScreenInfoLine(info)) + '</b>';
    if (info.savedAtText) h += '<br>上次保存于 ' + startScreenEscapeHtml(info.savedAtText);
    h += '</p>';
    h += '<button type="button" class="ss-btn ss-ghost" data-ss="start">开始经营</button>';
  } else {
    h += '<button type="button" class="ss-btn ss-primary" data-ss="start">开始经营</button>';
  }
  h += '</div>';
  h += '<div class="ss-actions" data-ss="confirm" hidden>';
  h += '<div class="ss-confirm"><p data-ss="confirm-text">' +
    (info && info.state === 'broken'
      ? '读不出来的那份记录会被新的开局覆盖，之后再也找不回来。想好了再点。'
      : '重新开始后，现在这份经营记录会被覆盖：门店、账目、人手都从头来过，找不回来。') +
    '</p><div class="ss-row">' +
    '<button type="button" class="ss-btn ss-primary" data-ss="confirm-yes">确认重新开始</button>' +
    '<button type="button" class="ss-btn ss-ghost" data-ss="confirm-no">' +
    (plan.showContinue ? '先不，回去继续' : '先不') + '</button>' +
    '</div></div></div>';
  h += '<label class="ss-skip"><input type="checkbox" data-ss="skip">以后直接进入，不再显示这一屏</label>';
  h += '</div>';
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
function _startScreenPaintStatic(ctx, plan) {
  var W = plan.w, H = plan.h, i, j, b, win;
  var sky = ctx.createLinearGradient(0, 0, 0, plan.horizon);
  sky.addColorStop(0, '#040b21'); sky.addColorStop(0.55, '#0a1e42'); sky.addColorStop(1, '#17315e');
  ctx.fillStyle = sky; ctx.fillRect(0, 0, W, plan.horizon + 1);
  /* 星 */
  ctx.fillStyle = 'rgba(220,232,255,.8)';
  for (i = 0; i < plan.stars.length; i++) {
    var s = plan.stars[i];
    ctx.globalAlpha = 0.25 + 0.55 * Math.abs(Math.sin(s.phase));
    ctx.beginPath(); ctx.arc(s.x, s.y, s.r, 0, 6.283); ctx.fill();
  }
  ctx.globalAlpha = 1;
  /* 月亮与光晕 */
  var glow = ctx.createRadialGradient(plan.moon.x, plan.moon.y, plan.moon.r * 0.4,
    plan.moon.x, plan.moon.y, plan.moon.r * 4.2);
  glow.addColorStop(0, 'rgba(255,240,200,.34)'); glow.addColorStop(1, 'rgba(255,240,200,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(plan.moon.x - plan.moon.r * 4.2, plan.moon.y - plan.moon.r * 4.2,
    plan.moon.r * 8.4, plan.moon.r * 8.4);
  ctx.fillStyle = '#f7ead0';
  ctx.beginPath(); ctx.arc(plan.moon.x, plan.moon.y, plan.moon.r, 0, 6.283); ctx.fill();
  ctx.fillStyle = 'rgba(210,190,150,.5)';
  ctx.beginPath(); ctx.arc(plan.moon.x - plan.moon.r * 0.3, plan.moon.y + plan.moon.r * 0.18,
    plan.moon.r * 0.2, 0, 6.283); ctx.fill();
  /* 远近两层楼群 */
  function paintRow(list, body, winWarm, winCool) {
    for (var k = 0; k < list.length; k++) {
      b = list[k];
      ctx.fillStyle = body; ctx.fillRect(b.x, b.y, b.w, b.h);
      for (j = 0; j < b.windows.length; j++) {
        win = b.windows[j];
        ctx.fillStyle = win.warm ? winWarm : winCool;
        ctx.globalAlpha = 0.35 + 0.6 * win.tw;
        ctx.fillRect(win.x, win.y, 6, 8);
      }
      ctx.globalAlpha = 1;
    }
  }
  paintRow(plan.far, '#0d2148', '#e8b96a', '#9fc4e8');
  paintRow(plan.near, '#071630', '#ffd98c', '#b9d9f2');
  /* 江岸暖光带 */
  var shoreGlow = ctx.createLinearGradient(0, plan.shore - 26, 0, plan.horizon + 8);
  shoreGlow.addColorStop(0, 'rgba(245,200,107,0)');
  shoreGlow.addColorStop(1, 'rgba(245,200,107,.20)');
  ctx.fillStyle = shoreGlow; ctx.fillRect(0, plan.shore - 26, W, plan.horizon - plan.shore + 34);
  /* 街边门店：店身、透光橱窗、招牌 */
  for (i = 0; i < plan.shops.length; i++) {
    var shop = plan.shops[i];
    ctx.fillStyle = '#0a1c3d'; ctx.fillRect(shop.x, shop.y, shop.w, shop.h);
    ctx.fillStyle = 'rgba(255,214,140,.88)';
    ctx.fillRect(shop.x + 8, shop.y + shop.h * 0.42, shop.w - 16, shop.h * 0.5);
    ctx.fillStyle = 'rgba(10,28,61,.85)';
    var mullions = Math.max(2, Math.floor(shop.w / 46));
    for (j = 1; j < mullions; j++) {
      ctx.fillRect(shop.x + 8 + (shop.w - 16) * j / mullions - 1.5, shop.y + shop.h * 0.42, 3, shop.h * 0.5);
    }
    ctx.fillStyle = '#081633';
    ctx.fillRect(shop.x + 4, shop.y + 4, shop.w - 8, shop.h * 0.34);
    ctx.strokeStyle = shop.color; ctx.globalAlpha = 0.75; ctx.lineWidth = 1;
    ctx.strokeRect(shop.x + 4.5, shop.y + 4.5, shop.w - 9, shop.h * 0.34 - 1);
    ctx.globalAlpha = 1;
    ctx.fillStyle = shop.color;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    var fs = Math.max(13, Math.min(30, shop.h * 0.24, (shop.w - 20) / Math.max(3, shop.name.length) * 1.55));
    ctx.font = '700 ' + fs + 'px "PingFang SC","Microsoft YaHei",sans-serif';
    ctx.fillText(shop.name, shop.x + shop.w / 2, shop.y + 4 + shop.h * 0.17);
  }
  /* 江面 */
  var river = ctx.createLinearGradient(0, plan.horizon, 0, H);
  river.addColorStop(0, '#10294f'); river.addColorStop(0.35, '#0a1e42'); river.addColorStop(1, '#040b21');
  ctx.fillStyle = river; ctx.fillRect(0, plan.horizon, W, H - plan.horizon);
  /* 灯火倒影：招牌与窗光在水里拉成碎金 */
  var rnd = startScreenRng(startScreenSeed + 7);
  for (i = 0; i < plan.shops.length; i++) {
    var sh = plan.shops[i];
    ctx.fillStyle = sh.color;
    for (j = 0; j < 26; j++) {
      var ry = plan.horizon + 4 + rnd() * (H - plan.horizon - 10);
      var spread = (ry - plan.horizon) / Math.max(1, H - plan.horizon);
      var rx = sh.x + sh.w * (0.5 + (rnd() - 0.5) * (0.5 + spread));
      ctx.globalAlpha = 0.16 * (1 - spread * 0.75) * (0.4 + rnd() * 0.6);
      ctx.fillRect(rx, ry, 8 + rnd() * 30 * (0.4 + spread), 1.6);
    }
  }
  ctx.fillStyle = '#f7ead0';
  for (j = 0; j < 30; j++) {
    var my = plan.horizon + 4 + rnd() * (H - plan.horizon - 10);
    var mSpread = (my - plan.horizon) / Math.max(1, H - plan.horizon);
    ctx.globalAlpha = 0.20 * (1 - mSpread * 0.7) * (0.4 + rnd() * 0.6);
    ctx.fillRect(plan.moon.x + (rnd() - 0.5) * (26 + mSpread * 90), my, 10 + rnd() * 34, 1.6);
  }
  ctx.globalAlpha = 1;
}
/* 动画帧：静态夜景打底，只动一小撮窗光闪烁与江面碎光（封顶） */
function _startScreenPaintFrame(st, t) {
  var ctx = st.ctx, plan = st.plan;
  if (!ctx || !plan) return;
  if (st.staticCanvas) ctx.drawImage(st.staticCanvas, 0, 0, plan.w, plan.h);
  else _startScreenPaintStatic(ctx, plan);
  var drawn = 0;
  var rows = [plan.far, plan.near];
  for (var r = 0; r < rows.length && drawn < 120; r++) {
    for (var i = 0; i < rows[r].length && drawn < 120; i++) {
      var wins = rows[r][i].windows;
      for (var j = 0; j < wins.length && drawn < 120; j++) {
        var win = wins[j];
        if (win.tw < 0.72) continue;              // 只挑一小撮会闪的窗
        var a = 0.25 + 0.65 * Math.abs(Math.sin(t / 1400 + win.phase));
        ctx.fillStyle = win.warm ? '#ffd98c' : '#b9d9f2';
        ctx.globalAlpha = a;
        ctx.fillRect(win.x, win.y, 6, 8);
        drawn++;
      }
    }
  }
  /* 江面碎光缓缓漂移 */
  var rnd = startScreenRng(startScreenSeed + 11);
  for (var k = 0; k < 46; k++) {
    var baseX = rnd() * plan.w;
    var y = plan.horizon + 6 + rnd() * (plan.h - plan.horizon - 14);
    var drift = Math.sin(t / 2600 + k * 1.7) * 14;
    ctx.fillStyle = k % 3 ? '#f5c86b' : '#b9d9f2';
    ctx.globalAlpha = 0.05 + 0.10 * Math.abs(Math.sin(t / 900 + k));
    ctx.fillRect(baseX + drift, y, 12 + rnd() * 26, 1.5);
  }
  ctx.globalAlpha = 1;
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
  st.plan = startScreenScenePlan(startScreenSeed, vw, vh);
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
/* 淡出进入：停动画、摘监听、移除覆盖层；减少动态时直接进 */
function startScreenDismiss() {
  var st = _startScreenState;
  if (!st || st.leaving) return { ok: true, dismissed: false };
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
    setTimeout(function () { _startScreenTeardown(st); }, 500);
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
function startScreenShow(opts) {
  opts = opts || {};
  if (_startScreenState) return { ok: true, shown: true, reason: 'already-showing', info: _startScreenState.info };
  var storage = startScreenStorage(opts.storage);
  /* 来时带着「待重新开始」、现在标记已被启动流程清掉：新局已经开好，
   * 直接放行，不再拦一次（手动强开 force 时不走这条） */
  if (!opts.force && _startScreenBootPending && !startScreenNewGamePending(storage)) {
    _startScreenBootPending = false;
    return { ok: true, shown: false, reason: 'new-game-entered' };
  }
  if (!opts.force && !startScreenShouldShow(storage)) {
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
  var el = document.createElement('div');
  el.id = 'twin-start-screen';
  try { el.setAttribute('role', 'dialog'); el.setAttribute('aria-modal', 'true'); el.setAttribute('aria-label', '行无疆'); } catch (e) {}
  var styleEl = null;
  try {
    styleEl = document.createElement('style');
    styleEl.textContent = startScreenCSS();
  } catch (e) { styleEl = null; }
  el.innerHTML = startScreenHTML(info, opts.version);
  if (styleEl && typeof el.appendChild === 'function') {
    try { el.appendChild(styleEl); } catch (e) {}
  }
  var st = {
    el: el, opts: opts, storage: storage, info: info,
    canvas: null, ctx: null, plan: null, staticCanvas: null, raf: null,
    confirming: false, leaving: false, reduced: _startScreenReducedMotion(),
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
  try {
    var skipBox = el.querySelector('[data-ss="skip"]');
    if (skipBox && typeof skipBox.addEventListener === 'function') {
      skipBox.addEventListener('change', function () {
        startScreenPrefSetSkip(storage, !!skipBox.checked);
      });
    }
  } catch (e) {}
  st.onKey = function (ev) {
    if (!ev || st.leaving) return;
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
  return { ok: true, shown: true, info: info };
}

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
