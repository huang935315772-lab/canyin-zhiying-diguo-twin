/* 复用 V20 手机游戏的云存档模式（同一项目、同一张 game_saves 表、邮箱魔法链接登录、fetch 直调 REST）；
 * 槽位用 'twin-main'（与手机游戏的 'main' 槽隔离，互不覆盖）；冲突时云端新不静默覆盖，弹确认二选一。 */
/* ================= twin 云存档 v1.5 · Supabase 同步层（后端一期） =================
 * v1.5 演进（BACKEND-DESIGN §8 清单）：密码注册/登录为主通道（魔法链接降为
 * 次入口，显隐由 TWIN_CLOUD_MAGIC_ENABLED 开关控制，SMTP 接通后才开）；
 * 槽位注册表多槽同步（主档 + 手动槽 1..3 + 设置白名单）；两段式拉取
 * （先元数据比对、判定要下载才拉全量）；离线队列 + 退避重试；上传前先
 * 归档历史版本（每槽留 10 版）可回滚；本地备份环 3 份；包装层加 rev /
 * device / stats 三键（旧行缺键按 rev=0 兼容）；存档 format=1 与 packed
 * 本体零改动；本地优先——保存路径零网络依赖、同步异常不冒泡。
 * 目标：把 twin 的本地单槽存档（twin_save_v1，format=1）同步到云端，
 * 换设备登录同一账号后能接着玩；本地存档逻辑（save.js）一个字不改，
 * 云端只做同步，没网、未登录时与原来一样只存本地。
 *
 * ---------- 复用的 V20 模式（原样沿用，不另设计一套） ----------
 * V20 手机游戏的云存档已用同一项目、同一张表跑通并发布
 * （game-repo/backend/schema.sql + cloud-save.js，
 *  以及 versions/v20/index.html 里实际发布的内嵌版本，第 69435 行起）：
 *   · 项目：canyin-zhiying-diguo（东京），https://privqohqybglepkherpw.supabase.co
 *   · 表：public.game_saves（user_id uuid → auth.users，
 *     slot_key text，payload jsonb，digest text，game_day int，
 *     updated_at timestamptz，主键 (user_id, slot_key)）
 *   · RLS：4 条策略，select/insert/update/delete 一律要求 auth.uid() = user_id，
 *     每人只能读写自己的存档；匿名读整表返回空数组（2026-12-03 实测）。
 *   · 归属：邮箱魔法链接登录（/auth/v1/otp，点邮件链接回跳本页），
 *     会话 access_token/refresh_token 存 localStorage，
 *     user_id 从 access_token 的 JWT sub 取；**不用匿名/设备 ID 归属**——
 *     项目已确认匿名登录是关闭的（anonymous_provider_disabled），
 *     V20 也没用匿名，所以 twin 沿用同一办法：未登录不同步。
 *   · 传输：不用 Supabase JS SDK，直接 fetch 调 REST（/rest/v1/game_saves）
 *     与 Auth 接口；401 时拿 refresh_token 换一次再重试。
 *   · 摘要：FNV-1a 哈希 + 长度（与 V20 发布的 digest 完全一致）。
 *   · 节奏：登录后每 45 秒静默推一次（摘要没变就跳过）；覆盖本地前先备份。
 * 本模块与 V20 的两处不同（有意为之）：
 *   ① slot_key 用 'twin-main'，不用 V20 的 'main'：同一张表、同一账号下，
 *      twin 与手机游戏各占一个槽，互不覆盖。手机游戏的主存档仍是 'main'。
 *   ② payload 包一层 { format:'packed-v1', packed:<twin_save_v1 原文>,
 *      savedAt:<本地存档的 savedAt>, client:'twin-v1-cloud' }，
 *      与 V20 的 packed 包装一致；twin 存档本身（format=1）原样放进 packed，
 *      不改格式、不改 twin_save_v1 键。
 *
 * ---------- 同步规则（时间戳后写为准，但云端新时绝不静默覆盖） ----------
 *   · 云端没有行 → 直接上传本地。
 *   · 本地没有档（或摘要相同）→ 不动 / 云端有行且本地无档 → 下载云端。
 *   · 本地 savedAt 比云端新、且自上次同步后改过（摘要与上次推送不同）
 *     → 直接上传。
 *   · 云端 savedAt 比本地新 → 冲突：不静默覆盖。分两种问法——
 *       用户主动同步（点开关、点「立即同步」）时弹确认：
 *       确定 = 保留云端（以云端 X 时间的版本为准，本地先备份），
 *       取消 = 保留本地（以本地 Y 时间的版本为准，云端不动）；
 *       自动同步（45 秒定时）遇到冲突时不弹窗，只记一条待确认状态，
 *       在设置页显示「云端有更新的版本」，等用户自己选。
 *   · 两边时间戳相等但摘要不同 → 同样算冲突，问用户。
 *
 * ---------- 对外接口（手机端「我的」页只认这一个全局对象） ----------
 *   window.TwinCloud = {
 *     enabled,            // 读写：云同步开关（开 = 自动同步，关 = 只本地）
 *     lastSyncAt,         // 只读：上次成功同步的 ISO 时间（无则 null）
 *     status(),           // { enabled, loggedIn, email, lastSyncAt, lastResult,
 *                          //   lastAction, pendingConflict, pendingCloudAt, pendingLocalAt }
 *     syncNow(),          // 主动同步一次（遇冲突会弹确认），返回 Promise
 *     sendLoginLink(email), signOut(), resolveConflict('cloud'|'local')
 *   }
 * PC 端设置页的「云存档自动同步」开关由 twinCloudWireSettings 接线；
 * twinCloudBoot() 在启动时恢复会话与开关状态（启动尾行在本文件末尾，
 * v3.77 入 build-twin BLOCKS 后由拼版保留，勿删）。
 *
 * ---------- 约束（与 save.js 同风格） ----------
 * 纯 var / function，不用 import；localStorage 经 twinSaveStorage() 解析
 * （不存在时返回 null，由调用方传 storage 注入，测试用内存 storage）；
 * fetch 可经 twinCloudSetFetch(fn) 注入桩（单元测试用），默认用全局 fetch；
 * 本文件不改 twin 存档格式、不碰 DOM（除设置页接线函数与 toastMsg 守卫）。
 */
var TWIN_CLOUD_URL = 'https://privqohqybglepkherpw.supabase.co';
var TWIN_CLOUD_KEY = 'sb_publishable_jAAVQA89CIX8DwoIfshrhQ_pV2Jww0c';
var TWIN_CLOUD_SLOT = 'twin-main';
var TWIN_CLOUD_SESS_KEY = 'twin_cloud_session_v1';
var TWIN_CLOUD_BACKUP_KEY = 'twin_cloud_local_backup';
var TWIN_CLOUD_ENABLED_KEY = 'twin_cloud_enabled_v1';
var TWIN_CLOUD_INTERVAL_MS = 45000;
var TWIN_CLOUD_CLIENT = 'twin-v1-cloud';
/* ---- v1.5 参数集中（BACKEND-DESIGN §12） ---- */
var TWIN_CLOUD_QUEUE_KEY = 'twin_cloud_queue_v1';       // 离线队列：只记待办标记，不存存档副本
var TWIN_CLOUD_REV_KEY = 'twin_cloud_rev_v1';           // 各槽 rev 计数（本机维护）
var TWIN_CLOUD_DEVICE_KEY = 'twin_cloud_device_v1';     // 本机设备名（玩家可改）
var TWIN_CLOUD_BACKUP_COUNT = 3;                        // 本地备份环份数
var TWIN_CLOUD_HISTORY_KEEP = 10;                       // 每槽云端历史保留版数
var TWIN_CLOUD_BACKOFF_MS = [30000, 120000, 600000, 1800000]; // 退避 30s→2m→10m→30m 封顶
var TWIN_CLOUD_SETTINGS_MAX = 2048;                     // 设置对象体积上限 2KB
var TWIN_CLOUD_MAGIC_ENABLED = false;                   // 魔法链接/找回入口显隐开关：自定义 SMTP 接通后改 true（§3.2 两步走，先密码后 SMTP）
/* 槽位注册表：同步范围的唯一清单（BACKEND-DESIGN §4.1）。kind: save=存档槽（留历史），settings=设置（不留历史、后写为准）。 */
var TWIN_CLOUD_SLOTS = [
  { slot: 'twin-main',    localKey: 'twin_save_v1',   label: '主存档',   kind: 'save' },
  { slot: 'twin-slot-1',  localKey: 'twin_slot_1_v1', label: '存档槽 1', kind: 'save' },
  { slot: 'twin-slot-2',  localKey: 'twin_slot_2_v1', label: '存档槽 2', kind: 'save' },
  { slot: 'twin-slot-3',  localKey: 'twin_slot_3_v1', label: '存档槽 3', kind: 'save' },
  { slot: 'twin-settings', localKey: null,            label: '游戏设置', kind: 'settings' }
];
/* 设置同步白名单（§4.5）：只有表内偏好可上云；设备级状态（会话/开关/备份/队列）永不入表。 */
var TWIN_CLOUD_SETTINGS_WHITELIST = [
  { key: 'fontScale',   storageKey: 'twin_pref_font_v1' },
  { key: 'panelLayout', storageKey: 'twin_pref_layout_v1' },
  { key: 'mapTheme',    storageKey: 'twin_pref_map_theme_v1' }
];
function twinCloudSlotDef(slot) {
  slot = slot || TWIN_CLOUD_SLOT;
  for (var i = 0; i < TWIN_CLOUD_SLOTS.length; i++) if (TWIN_CLOUD_SLOTS[i].slot === slot) return TWIN_CLOUD_SLOTS[i];
  return TWIN_CLOUD_SLOTS[0];
}

var _cloudSession = null;        // { access_token, refresh_token, user:{email} }
var _cloudEnabled = false;       // 开关状态（localStorage 持久化）
var _cloudLastSyncAt = null;     // 上次成功同步的 ISO 时间
var _cloudLastResult = '';       // 上次同步结果：ok / 失败原因 / ''（未同步过）
var _cloudLastAction = '';       // 上次同步动作：upload / download / same / conflict / pending
var _cloudLastPushedDigest = ''; // 上次成功推送的本地摘要（未改过就不再推）
var _cloudTimer = null;          // 45 秒自动同步定时器
var _cloudPending = null;        // 待确认的冲突 { local, cloudRow }（自动同步遇到时暂存）
var _cloudFetch = null;          // 测试注入的 fetch 桩（null 时用全局 fetch）
var _cloudBooted = false;
var _cloudAuthExpired = false;   // refresh 失败 = 登录过期：同步静默停摆，不清本地档
var _cloudQueue = null;          // 离线队列（懒加载自 TWIN_CLOUD_QUEUE_KEY）：{ slot: {slot,digest,queuedAt,tries,nextAt} }
var _cloudSlotState = {};        // 逐槽状态机：{ slot: {lastPushedDigest,lastSyncAt,lastResult,lastAction,pending,forceUpload} }
function _slotState(slot) {
  slot = slot || TWIN_CLOUD_SLOT;
  if (!_cloudSlotState[slot]) _cloudSlotState[slot] = { lastPushedDigest: '', lastSyncAt: null, lastResult: '', lastAction: '', pending: null, forceUpload: false };
  return _cloudSlotState[slot];
}
/* 主槽状态同步回旧全局量（既有测试与手机端接口读旧字段，保持兼容）。 */
function _slotSyncLegacy(slot) {
  if ((slot || TWIN_CLOUD_SLOT) !== TWIN_CLOUD_SLOT) return;
  var st = _slotState(slot);
  _cloudLastPushedDigest = st.lastPushedDigest;
  _cloudLastSyncAt = st.lastSyncAt;
  _cloudLastResult = st.lastResult;
  _cloudLastAction = st.lastAction;
  _cloudPending = st.pending;
}
function _slotSet(slot, patch) {
  var st = _slotState(slot);
  for (var k in patch) st[k] = patch[k];
  _slotSyncLegacy(slot);
  return st;
}

/* ---------------- 小工具 ---------------- */
function twinCloudSetFetch(fn) { _cloudFetch = (typeof fn === 'function') ? fn : null; }
function _cloudFetchImpl() {
  if (_cloudFetch) return _cloudFetch;
  if (typeof fetch !== 'undefined') return fetch;
  return null;
}
/* FNV-1a 摘要：与 V20 发布的 digest 完全一致（哈希 + 长度）。 */
function twinCloudDigest(str) {
  var h = 2166136261 >>> 0;
  str = String(str || '');
  for (var i = 0; i < str.length; i++) { h ^= str.charCodeAt(i); h = Math.imul(h, 16777619); }
  return (h >>> 0).toString(36) + '-' + str.length.toString(36);
}
function _cloudStorage() {
  if (typeof twinSaveStorage === 'function') { try { var s = twinSaveStorage(); if (s) return s; } catch (e) {} }
  try { if (typeof localStorage !== 'undefined' && localStorage) return localStorage; } catch (e) {}
  try { if (typeof window !== 'undefined' && window && window.localStorage) return window.localStorage; } catch (e) {}
  return null;
}
/* v3.17 B 组：失败原因只透传自家中文提示，外部原文（英文报错/
 * 状态码）一律换成通用说法，不摆到老板面前。 */
function _cloudErrText(e, fallback) {
  var m = (e && e.message) ? String(e.message) : '';
  if (m && m.length <= 60 && /[\u4e00-\u9fff]/.test(m) && !/[A-Za-z]{4,}|\d{3}/.test(m)) return m;
  return fallback;
}
function _cloudParseTime(v) {
  if (!v) return 0;
  var t = Date.parse(v);
  return Number.isFinite(t) ? t : 0;
}
/* 上屏日子写年月日；日期函数不在场时按开局日子现算，不裸报天数。 */
function _cloudDateTxt(day) {
  try { if (typeof fmtDate === 'function') return fmtDate(day); } catch (e) {}
  var dt = new Date(2026, 4, 4 + (Math.floor(day) - 1));
  return dt.getFullYear() + '年' + (dt.getMonth() + 1) + '月' + dt.getDate() + '日';
}
function _cloudFmtTime(iso) {
  if (!iso) return '未知时间';
  try {
    var d = new Date(iso);
    if (isNaN(d.getTime())) return String(iso);
    return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') + ' ' + String(d.getHours()).padStart(2, '0') + ':' + String(d.getMinutes()).padStart(2, '0');
  } catch (e) { return String(iso); }
}

/* ---------------- 会话（与 V20 同款：localStorage 存 token，JWT sub 取 user_id） ---------------- */
function twinCloudSaveSession() {
  var st = _cloudStorage();
  if (!st) return;
  try { if (_cloudSession) st.setItem(TWIN_CLOUD_SESS_KEY, JSON.stringify(_cloudSession)); else st.removeItem(TWIN_CLOUD_SESS_KEY); } catch (e) {}
}
function twinCloudLoadSession() {
  var st = _cloudStorage();
  if (!st) { _cloudSession = null; return null; }
  try {
    var s = st.getItem(TWIN_CLOUD_SESS_KEY);
    _cloudSession = s ? JSON.parse(s) : null;
  } catch (e) { _cloudSession = null; }
  return _cloudSession;
}
function twinCloudJwtSub(token) {
  try {
    var p = String(token).split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
    var o = JSON.parse(decodeURIComponent(escape(atob(p))));
    return o.sub || null;
  } catch (e) { return null; }
}
function twinCloudUserId() {
  return (_cloudSession && _cloudSession.access_token) ? twinCloudJwtSub(_cloudSession.access_token) : null;
}
function twinCloudUserEmail() {
  return (_cloudSession && _cloudSession.user && _cloudSession.user.email) || '';
}
function twinCloudIsLoggedIn() { return !!twinCloudUserId(); }

/* 魔法链接回跳：地址栏 #access_token=… 时收下会话、清掉 hash（与 V20 一致）。 */
function twinCloudCaptureRedirectSession() {
  try {
    if (typeof location === 'undefined' || !location.hash || location.hash.indexOf('access_token=') < 0) return false;
    var q = new URLSearchParams(location.hash.slice(1));
    var at = q.get('access_token'), rt = q.get('refresh_token');
    if (!at) return false;
    _cloudSession = { access_token: at, refresh_token: rt || '', user: {} };
    twinCloudSaveSession();
    twinCloudFetchUser();
    try { history.replaceState(null, '', location.pathname + location.search); } catch (e) {}
    return true;
  } catch (e) { return false; }
}
function twinCloudFetchUser() {
  var f = _cloudFetchImpl();
  if (!f || !_cloudSession) return Promise.resolve(null);
  return f(TWIN_CLOUD_URL + '/auth/v1/user', { headers: { apikey: TWIN_CLOUD_KEY, Authorization: 'Bearer ' + _cloudSession.access_token } })
    .then(function (r) { return r.ok ? r.json() : null; })
    .then(function (u) {
      if (u && u.email) { _cloudSession.user = u; twinCloudSaveSession(); }
      return u;
    })
    .catch(function () { return null; });
}
function twinCloudRefreshSession() {
  var f = _cloudFetchImpl();
  if (!f || !_cloudSession || !_cloudSession.refresh_token) return Promise.resolve(false);
  return f(TWIN_CLOUD_URL + '/auth/v1/token?grant_type=refresh_token', {
    method: 'POST', headers: { apikey: TWIN_CLOUD_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ refresh_token: _cloudSession.refresh_token })
  }).then(function (r) { return r.ok ? r.json() : null; }).then(function (d) {
    if (d && d.access_token) {
      _cloudSession.access_token = d.access_token;
      if (d.refresh_token) _cloudSession.refresh_token = d.refresh_token;
      if (d.user) _cloudSession.user = d.user;
      _cloudAuthExpired = false;
      twinCloudSaveSession();
      return true;
    }
    twinCloudExpireSession();
    return false;
  }).catch(function () { return false; });
}
/* refresh 失败 = 登录过期：清会话（只清会话键）、同步静默停摆；本地存档与备份一概不动。 */
function twinCloudExpireSession() {
  _cloudAuthExpired = true;
  _cloudSession = null;
  twinCloudSaveSession();
  return { ok: false, authExpired: true, reason: '登录已过期，请重新登录' };
}
/* 带鉴权的 REST 调用：401 时拿 refresh_token 换一次再重试（与 V20 一致）。 */
function twinCloudAuthFetch(path, opts) {
  var f = _cloudFetchImpl();
  if (!f) return Promise.reject(new Error('这台机器暂时连不上云存档，稍后再试'));
  opts = opts || {};
  opts.headers = opts.headers || {};
  opts.headers.apikey = TWIN_CLOUD_KEY;
  opts.headers.Authorization = 'Bearer ' + (_cloudSession ? _cloudSession.access_token : '');
  return f(TWIN_CLOUD_URL + path, opts).then(function (r) {
    if (r.status === 401) return twinCloudRefreshSession().then(function (ok) {
      if (!ok) throw new Error('登录已过期，请重新登录');
      opts.headers.Authorization = 'Bearer ' + _cloudSession.access_token;
      return f(TWIN_CLOUD_URL + path, opts);
    });
    return r;
  });
}

/* ---------------- 登录 / 退出 ---------------- */
function twinCloudSendLoginLink(email) {
  var f = _cloudFetchImpl();
  email = String(email || '').trim();
  if (!email || email.indexOf('@') < 0) return Promise.resolve({ ok: false, reason: '请先填写正确的邮箱' });
  if (!f) return Promise.resolve({ ok: false, reason: '这台机器暂时连不上云存档，稍后再试' });
  var redirect = '';
  try { redirect = location.href.split('#')[0]; } catch (e) { redirect = ''; }
  return f(TWIN_CLOUD_URL + '/auth/v1/otp', {
    method: 'POST', headers: { apikey: TWIN_CLOUD_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email, create_user: true, email_redirect_to: redirect })
  }).then(function (r) {
    if (!r.ok) return { ok: false, reason: '登录链接没发出去，稍后再试' };
    return { ok: true, reason: '登录链接已发送到邮箱，点开邮件里的链接回到本页即完成登录' };
  }).catch(function () { return { ok: false, reason: '登录链接没发出去，稍后再试' }; });
}
/* ---- 密码注册/登录（主通道，§3.2）：注册关闭邮箱确认时提交即得 session，全程不依赖邮件 ---- */
function _cloudPasswordAuth(path, email, password) {
  var f = _cloudFetchImpl();
  email = String(email || '').trim();
  password = String(password || '');
  if (!email || email.indexOf('@') < 0) return Promise.resolve({ ok: false, reason: '请先填写正确的邮箱' });
  if (password.length < 6) return Promise.resolve({ ok: false, reason: '密码至少 6 位' });
  if (!f) return Promise.resolve({ ok: false, reason: '这台机器暂时连不上云存档，稍后再试' });
  return f(TWIN_CLOUD_URL + path, {
    method: 'POST', headers: { apikey: TWIN_CLOUD_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email, password: password })
  }).then(function (r) {
    return r.json().catch(function () { return null; }).then(function (d) { return { r: r, d: d }; });
  }).then(function (x) {
    var d = x.d;
    if (x.r.ok && d && d.access_token) {
      _cloudSession = { access_token: d.access_token, refresh_token: d.refresh_token || '', user: d.user || { email: email } };
      _cloudAuthExpired = false;
      twinCloudSaveSession();
      twinCloudFlushQueue(true); /* 登录成功立即冲刷离线队列 */
      if (_cloudEnabled) { try { twinCloudSyncAll({ interactive: false }); } catch (e) {} }
      return { ok: true, reason: '登录成功' };
    }
    if (x.r.ok && d && d.user && !d.access_token) {
      /* 邮箱确认尚未关闭时注册只建号不给 session：如实提示，不假装登录成功 */
      return { ok: false, needConfirm: true, reason: '账号已创建，还需要点邮件里的确认链接后才能登录' };
    }
    /* v3.17 B 组：服务端原文与状态码不摆给老板，常见情形译成人话 */
    var raw = String((d && (d.msg || d.message || d.error_description)) || '');
    var reason = /invalid login credentials/i.test(raw) ? '邮箱或密码不对，再核对一下'
      : /email not confirmed/i.test(raw) ? '这个邮箱还没确认，先点邮件里的确认链接'
      : /already registered|already exists/i.test(raw) ? '这个邮箱已经注册过了，直接登录'
      : /password/i.test(raw) ? '密码不合要求，换一串至少 6 位的再试'
      : /rate limit|too many/i.test(raw) ? '试得太勤了，歇一会儿再来'
      : '这次没登录上，稍后再试';
    return { ok: false, reason: reason };
  }).catch(function () { return { ok: false, reason: '这次没登录上，稍后再试' }; });
}
function twinCloudSignUp(email, password) { return _cloudPasswordAuth('/auth/v1/signup', email, password); }
function twinCloudSignIn(email, password) { return _cloudPasswordAuth('/auth/v1/token?grant_type=password', email, password); }

function twinCloudSignOut() {
  var f = _cloudFetchImpl();
  _cloudSession = null;
  _cloudAuthExpired = false;
  twinCloudSaveSession();
  _cloudLastPushedDigest = '';
  _cloudPending = null;
  _cloudSlotState = {};
  twinCloudStopAuto();
  if (f) {
    try { f(TWIN_CLOUD_URL + '/auth/v1/logout', { method: 'POST', headers: { apikey: TWIN_CLOUD_KEY, Authorization: 'Bearer ' } }).catch(function () {}); } catch (e) {}
  }
  return { ok: true };
}

/* ---------------- rev / 设备名（包装层辅助键，§4.3 / §7.2） ---------------- */
function _cloudReadJsonKey(key, fallback) {
  var st = _cloudStorage();
  if (!st) return fallback;
  try { var v = st.getItem(key); return v ? JSON.parse(v) : fallback; } catch (e) { return fallback; }
}
function _cloudWriteJsonKey(key, val) {
  var st = _cloudStorage();
  if (!st) return;
  try { st.setItem(key, JSON.stringify(val)); } catch (e) {}
}
/* v3.17 B 组：版本计数只认注册表里的槽，坏形状（数组/字符串）
 * 与已下线槽位的老键读时清掉，不再越积越多、也不写不回去。 */
function _cloudRevClean() {
  var raw = _cloudReadJsonKey(TWIN_CLOUD_REV_KEY, {});
  var map = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    TWIN_CLOUD_SLOTS.forEach(function (def) {
      var v = raw[def.slot];
      if (typeof v === 'number' && isFinite(v) && v > 0) map[def.slot] = Math.floor(v);
    });
  }
  return map;
}
function twinCloudGetRev(slot) {
  var map = _cloudRevClean();
  return map[twinCloudSlotDef(slot).slot] || 0;
}
function _cloudBumpRev(slot) {
  slot = twinCloudSlotDef(slot).slot;
  var map = _cloudRevClean();
  map[slot] = (map[slot] || 0) + 1;
  _cloudWriteJsonKey(TWIN_CLOUD_REV_KEY, map);
  return map[slot];
}
function twinCloudDeviceName() {
  var st = _cloudStorage();
  var v = '';
  try { v = st ? (st.getItem(TWIN_CLOUD_DEVICE_KEY) || '') : ''; } catch (e) {}
  if (v) return v;
  try { if (typeof navigator !== 'undefined' && navigator && /Mobile|Android|iPhone|iPad/i.test(navigator.userAgent || '')) return '我的手机'; } catch (e) {}
  return '我的电脑';
}
function twinCloudSetDeviceName(name) {
  name = String(name || '').trim().slice(0, 24);
  if (!name) return { ok: false, reason: '设备名不能为空' };
  var st = _cloudStorage();
  if (!st) return { ok: false, reason: '这台机器暂时存不了东西，先换个浏览器再试' };
  try { st.setItem(TWIN_CLOUD_DEVICE_KEY, name); } catch (e) { return { ok: false, reason: '保存失败' }; }
  return { ok: true, device: name };
}

/* ---------------- 离线队列（§4.4：只记待办标记，上传时读本地当前原文） ---------------- */
function twinCloudQueueLoad() {
  if (_cloudQueue) return _cloudQueue;
  /* v3.17 B 组：队列只认注册表里的槽与像样的条目，已下线槽位
   * 的老键、坏条目、数组形状读时清掉，免得冲刷时拿坏槽去同步。 */
  var raw = _cloudReadJsonKey(TWIN_CLOUD_QUEUE_KEY, {});
  _cloudQueue = {};
  if (raw && typeof raw === 'object' && !Array.isArray(raw)) {
    TWIN_CLOUD_SLOTS.forEach(function (def) {
      var e = raw[def.slot];
      if (!e || typeof e !== 'object' || Array.isArray(e)) return;
      _cloudQueue[def.slot] = {
        slot: def.slot,
        digest: typeof e.digest === 'string' ? e.digest.slice(0, 128) : '',
        queuedAt: typeof e.queuedAt === 'string' ? e.queuedAt.slice(0, 40) : '',
        tries: (typeof e.tries === 'number' && isFinite(e.tries) && e.tries > 0) ? Math.min(999, Math.floor(e.tries)) : 0,
        nextAt: (typeof e.nextAt === 'number' && isFinite(e.nextAt) && e.nextAt > 0) ? e.nextAt : 0,
      };
    });
  }
  return _cloudQueue;
}
function _cloudQueueSave() { _cloudWriteJsonKey(TWIN_CLOUD_QUEUE_KEY, twinCloudQueueLoad()); }
function twinCloudQueueMark(slot, digest) {
  slot = twinCloudSlotDef(slot).slot;
  var q = twinCloudQueueLoad();
  var prev = q[slot];
  q[slot] = { slot: slot, digest: digest || '', queuedAt: (prev && prev.queuedAt) || new Date().toISOString(), tries: (prev && prev.tries) || 0, nextAt: (prev && prev.nextAt) || 0 };
  _cloudQueueSave();
  return q[slot];
}
function twinCloudQueueClear(slot) {
  var q = twinCloudQueueLoad();
  delete q[twinCloudSlotDef(slot).slot];
  _cloudQueueSave();
}
function twinCloudQueueList() {
  var q = twinCloudQueueLoad();
  var out = [];
  for (var k in q) out.push(q[k]);
  return out;
}
function _cloudQueueFail(slot) {
  var q = twinCloudQueueLoad();
  var e = q[slot];
  if (!e) return;
  e.tries = (e.tries || 0) + 1;
  var idx = Math.min(e.tries - 1, TWIN_CLOUD_BACKOFF_MS.length - 1);
  e.nextAt = Date.now() + TWIN_CLOUD_BACKOFF_MS[Math.max(0, idx)];
  _cloudQueueSave();
}
/* 冲刷队列：到退避时间的槽逐个同步；force=true 时无视退避（online/前台/登录成功/手动）。失败对玩家静默。 */
function twinCloudFlushQueue(force) {
  if (!twinCloudIsLoggedIn() || _cloudAuthExpired) return Promise.resolve({ ok: false, reason: '未登录' });
  var now = Date.now();
  var due = twinCloudQueueList().filter(function (e) { return force || !e.nextAt || e.nextAt <= now; });
  var chain = Promise.resolve({ ok: true, flushed: 0 });
  due.forEach(function (e) {
    chain = chain.then(function (acc) {
      return twinCloudSync({ slot: e.slot, interactive: false }).then(function (r) {
        if (r && r.ok) acc.flushed++;
        return acc;
      }).catch(function () { return acc; });
    });
  });
  return chain;
}
/* 本地任一槽保存成功后由宿主/同步层调用：只打待同步标记，不触发网络。 */
function twinCloudNoteLocalSaved(slot, storage) {
  if (!_cloudEnabled) return { ok: true, queued: false };
  var info = twinCloudLocalInfoFor(slot, storage);
  if (info) twinCloudQueueMark(slot, info.digest);
  return { ok: true, queued: !!info };
}

/* ---------------- 设置白名单组装（§4.5） ---------------- */
/* 返回 { raw, truncated }：raw 是设置对象的 JSON 原文（作该槽的“本地档”参与摘要/比较）。 */
function twinCloudBuildSettingsRaw(storage) {
  var st = storage || _cloudStorage();
  var values = {};
  if (st) {
    TWIN_CLOUD_SETTINGS_WHITELIST.forEach(function (w) {
      try { var v = st.getItem(w.storageKey); if (v !== null && v !== undefined) values[w.key] = v; } catch (e) {}
    });
  }
  var obj = { values: values, updatedAt: new Date().toISOString() };
  var raw = JSON.stringify(obj);
  var truncated = false;
  if (raw.length > TWIN_CLOUD_SETTINGS_MAX) {
    /* 超 2KB：截断并记日志，不许撑大（§12） */
    try { console.warn('[twin-cloud] 设置对象超过 2KB，已截断'); } catch (e) {}
    raw = raw.slice(0, TWIN_CLOUD_SETTINGS_MAX);
    truncated = true;
  }
  return { raw: raw, truncated: truncated, values: values };
}
function twinCloudApplySettingsRaw(raw, storage) {
  var st = storage || _cloudStorage();
  if (!st) return { ok: false, reason: '这台机器暂时存不了东西，先换个浏览器再试' };
  var obj = null;
  try { obj = JSON.parse(raw); } catch (e) { return { ok: false, reason: '设置内容异常，已取消' }; }
  if (!obj || typeof obj !== 'object' || !obj.values || typeof obj.values !== 'object') return { ok: false, reason: '设置内容异常，已取消' };
  TWIN_CLOUD_SETTINGS_WHITELIST.forEach(function (w) {
    try {
      if (Object.prototype.hasOwnProperty.call(obj.values, w.key)) st.setItem(w.storageKey, String(obj.values[w.key]));
      else st.removeItem(w.storageKey);
    } catch (e) {}
  });
  return { ok: true };
}

/* ---------------- 本地存档信息 ---------------- */
function twinCloudLocalRaw(storage) {
  var st = storage || _cloudStorage();
  if (!st) return null;
  try { return st.getItem(typeof TWIN_SAVE_KEY !== 'undefined' ? TWIN_SAVE_KEY : 'twin_save_v1'); } catch (e) { return null; }
}
/* 从存档原文解析信息：{ raw, digest, savedAt, savedDay, cash, stores, stats }。 */
function _cloudInfoFromRaw(raw, slot) {
  if (!raw) return null;
  var p = null;
  try { p = JSON.parse(raw); } catch (e) { return null; }
  if (!p || typeof p !== 'object') return null;
  var cash = null, stores = null;
  try { if (p.game && p.game.money && typeof p.game.money.cash === 'number') cash = p.game.money.cash; } catch (e) {}
  try { if (p.game && p.game.stores && typeof p.game.stores.total === 'number') stores = p.game.stores.total; else if (p.game && p.game.stores && Array.isArray(p.game.stores.list)) stores = p.game.stores.list.length; } catch (e) {}
  return {
    raw: raw, digest: twinCloudDigest(raw),
    savedAt: (typeof p.savedAt === 'string' && p.savedAt) ? p.savedAt : '',
    savedDay: (typeof p.savedDay === 'number') ? p.savedDay : null,
    cash: cash, stores: stores,
    rev: twinCloudGetRev(slot),
    stats: { cash: cash, stores: stores, day: (typeof p.savedDay === 'number') ? p.savedDay : null }
  };
}
/* 读本地档（主槽）：返回 { raw, digest, savedAt, savedDay, cash, stores }，无档返回 null。 */
function twinCloudLocalInfo(storage) {
  return _cloudInfoFromRaw(twinCloudLocalRaw(storage), TWIN_CLOUD_SLOT);
}
/* 按槽读本地信息：存档槽读各自本地键；设置槽现采白名单组装。 */
function twinCloudLocalInfoFor(slot, storage) {
  var def = twinCloudSlotDef(slot);
  if (def.kind === 'settings') {
    var built = twinCloudBuildSettingsRaw(storage);
    var parsed = null;
    try { parsed = JSON.parse(built.raw); } catch (e) { return null; }
    var has = parsed && parsed.values && Object.keys(parsed.values).length > 0;
    if (!has) return null;
    return { raw: built.raw, digest: twinCloudDigest(built.raw), savedAt: parsed.updatedAt || '', savedDay: null, cash: null, stores: null, rev: twinCloudGetRev(def.slot), stats: null, truncated: built.truncated };
  }
  var st = storage || _cloudStorage();
  if (!st) return null;
  var raw = null;
  try { raw = st.getItem(def.localKey); } catch (e) { return null; }
  return _cloudInfoFromRaw(raw, def.slot);
}
/* 上传前自检（§6.2）：本地档可解析且 format===1 才许上云，坏档不覆盖好档。设置槽只验可解析。 */
function twinCloudValidateLocalRaw(raw, slot) {
  if (!raw || typeof raw !== 'string') return { ok: false, reason: '本地还没有存档' };
  var p = null;
  try { p = JSON.parse(raw); } catch (e) { return { ok: false, reason: '本地存档已损坏，未上传' }; }
  if (!p || typeof p !== 'object') return { ok: false, reason: '本地存档已损坏，未上传' };
  if (twinCloudSlotDef(slot).kind !== 'settings' && p.format !== 1) return { ok: false, reason: '这份存档眼下认不出，先不上传，免得把云端那份冲掉' };
  return { ok: true };
}

/* ---------------- 云端行 ---------------- */
function twinCloudFetchRow(slot) {
  slot = slot || TWIN_CLOUD_SLOT;
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve({ ok: false, reason: '请先登录' });
  return twinCloudAuthFetch('/rest/v1/game_saves?user_id=eq.' + encodeURIComponent(uid) + '&slot_key=eq.' + encodeURIComponent(slot) + '&select=payload,digest,game_day,updated_at', { method: 'GET' })
    .then(function (r) {
      if (!r.ok) throw new Error('云端存档没取回来，稍后再试');
      return r.json();
    })
    .then(function (rows) {
      if (!rows || !rows.length) return { ok: true, row: null };
      var row = rows[0] || null;
      if (!row || !row.payload) return { ok: true, row: null };
      return { ok: true, row: row };
    })
    .catch(function (e) { return { ok: false, reason: _cloudErrText(e, '拉取失败') }; });
}
function twinCloudRowInfo(row) {
  if (!row || !row.payload) return null;
  var pay = row.payload;
  var packed = (typeof pay.packed === 'string') ? pay.packed : null;
  var savedAt = (typeof pay.savedAt === 'string' && pay.savedAt) ? pay.savedAt : (row.updated_at || '');
  var stats = (pay.stats && typeof pay.stats === 'object') ? pay.stats : null;
  return {
    row: row, packed: packed,
    digest: row.digest || (packed ? twinCloudDigest(packed) : ''),
    savedAt: savedAt,
    savedDay: (typeof row.game_day === 'number') ? row.game_day : (stats && typeof stats.day === 'number' ? stats.day : null),
    cash: stats ? stats.cash : null,
    stores: stats ? stats.stores : null,
    rev: (typeof pay.rev === 'number') ? pay.rev : 0,   /* 旧行缺 rev 按 0 兼容（§7.2） */
    device: (typeof pay.device === 'string') ? pay.device : '',
    updatedAt: row.updated_at || ''
  };
}
/* 两段式第一段（§4.2）：只拉元数据列（digest/updated_at + 包装层 savedAt/rev 的别名投影），不拉 payload 本体。 */
function twinCloudFetchMeta(slot) {
  slot = slot || TWIN_CLOUD_SLOT;
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve({ ok: false, reason: '请先登录' });
  var sel = 'digest,updated_at,game_day,savedAt:payload->>savedAt,rev:payload->>rev,device:payload->>device';
  return twinCloudAuthFetch('/rest/v1/game_saves?user_id=eq.' + encodeURIComponent(uid) + '&slot_key=eq.' + encodeURIComponent(slot) + '&select=' + encodeURIComponent(sel), { method: 'GET' })
    .then(function (r) {
      if (!r.ok) throw new Error('云端存档没取回来，稍后再试');
      return r.json();
    })
    .then(function (rows) {
      if (!rows || !rows.length) return { ok: true, meta: null };
      var m = rows[0];
      /* 桩/旧服务端可能直接回整行：有 payload 时退回整行解析 */
      if (m.payload) { var info = twinCloudRowInfo(m); return { ok: true, meta: info, row: m }; }
      var rev = 0;
      try { rev = m.rev ? parseInt(m.rev, 10) || 0 : 0; } catch (e) {}
      return { ok: true, meta: {
        digest: m.digest || '', savedAt: m.savedAt || m.updated_at || '',
        savedDay: (typeof m.game_day === 'number') ? m.game_day : null,
        rev: rev, device: m.device || '', updatedAt: m.updated_at || '', packed: null, row: null
      } };
    })
    .catch(function (e) { return { ok: false, reason: _cloudErrText(e, '拉取失败') }; });
}
/* ---------------- 云端历史（§6.3 / §7.1） ---------------- */
/* 上传覆盖前归档旧行：先 insert 历史、后 upsert 主行，顺序不可反。历史表未建（404）时不阻断同步，记一笔待控制台执行 SQL。 */
function _cloudArchiveRow(row, slot) {
  if (!row || !row.payload) return Promise.resolve({ ok: true, skipped: true });
  var uid = twinCloudUserId();
  var pay = row.payload || {};
  var body = [{ user_id: uid, slot_key: slot, payload: row.payload, digest: row.digest || '', game_day: (typeof row.game_day === 'number') ? row.game_day : null, saved_at: (typeof pay.savedAt === 'string' && pay.savedAt) ? pay.savedAt : null }];
  return twinCloudAuthFetch('/rest/v1/game_save_history', {
    method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(body)
  }).then(function (r) {
    if (r.ok) return _cloudTrimHistory(slot).then(function () { return { ok: true }; });
    if (r.status === 404) return { ok: true, skipped: true, noTable: true };
    return { ok: false, reason: '旧存档没留住底，这回先不传' };
  }).catch(function (e) { return { ok: false, reason: _cloudErrText(e, '归档失败') }; });
}
/* 每槽只留最近 10 版：查第 11 条起的旧版 id 并删自己名下的行。 */
function _cloudTrimHistory(slot) {
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve();
  return twinCloudAuthFetch('/rest/v1/game_save_history?user_id=eq.' + encodeURIComponent(uid) + '&slot_key=eq.' + encodeURIComponent(slot) + '&select=id&order=archived_at.desc&offset=' + TWIN_CLOUD_HISTORY_KEEP, { method: 'GET' })
    .then(function (r) { return r.ok ? r.json() : []; })
    .then(function (rows) {
      if (!rows || !rows.length) return null;
      var ids = rows.map(function (x) { return x.id; }).filter(function (x) { return x !== null && x !== undefined; });
      if (!ids.length) return null;
      return twinCloudAuthFetch('/rest/v1/game_save_history?id=in.(' + ids.join(',') + ')', { method: 'DELETE' }).then(function () { return null; }).catch(function () { return null; });
    }).catch(function () { return null; });
}
function twinCloudListHistory(slot, storage) {
  slot = slot || TWIN_CLOUD_SLOT;
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve({ ok: false, reason: '请先登录' });
  return twinCloudAuthFetch('/rest/v1/game_save_history?user_id=eq.' + encodeURIComponent(uid) + '&slot_key=eq.' + encodeURIComponent(slot) + '&select=id,payload,digest,game_day,saved_at,archived_at&order=archived_at.desc&limit=' + TWIN_CLOUD_HISTORY_KEEP, { method: 'GET' })
    .then(function (r) {
      if (!r.ok) throw new Error('历史存档没取回来，稍后再试');
      return r.json();
    })
    .then(function (rows) {
      var list = (rows || []).map(function (x) {
        var pay = x.payload || {};
        var stats = (pay.stats && typeof pay.stats === 'object') ? pay.stats : null;
        return { id: x.id, slot: slot, digest: x.digest || '', savedDay: (typeof x.game_day === 'number') ? x.game_day : (stats ? stats.day : null), savedAt: x.saved_at || pay.savedAt || '', archivedAt: x.archived_at || '', device: (typeof pay.device === 'string') ? pay.device : '', stores: stats ? stats.stores : null, cash: stats ? stats.cash : null };
      });
      return { ok: true, list: list };
    })
    .catch(function (e) { return { ok: false, reason: _cloudErrText(e, '拉取历史失败') }; });
}

/* ---------------- 比较：纯函数，可单测 ----------------
 * 入参 local（twinCloudLocalInfo 的结果或 null）、cloud（twinCloudRowInfo 的结果或 null）。
 * 返回 { decision, localAt, cloudAt }，decision：
 *   'same'（两边一致或都没档）、'upload'（本地新且改过）、
 *   'download'（本地无档、云端有）、'conflict'（云端新，或时间相同但内容不同）。 */
function twinCloudCompare(local, cloud, lastPushedDigest) {
  var pushed = (typeof lastPushedDigest === 'string') ? lastPushedDigest : _cloudLastPushedDigest;
  var localAt = local ? _cloudParseTime(local.savedAt) : 0;
  var cloudAt = cloud ? _cloudParseTime(cloud.savedAt) : 0;
  if (!local && !cloud) return { decision: 'same', localAt: localAt, cloudAt: cloudAt };
  if (!local && cloud) return { decision: 'download', localAt: localAt, cloudAt: cloudAt };
  if (local && !cloud) return { decision: 'upload', localAt: localAt, cloudAt: cloudAt };
  if (local.digest && cloud.digest && local.digest === cloud.digest) return { decision: 'same', localAt: localAt, cloudAt: cloudAt };
  if (cloudAt > localAt) return { decision: 'conflict', localAt: localAt, cloudAt: cloudAt };
  /* 时钟不可信：本地时间虽新但 rev 比云端旧（改过系统时间/回拨后又前拨）→ 进冲突，不自动上传（§4.3 增强一）。 */
  if (typeof local.rev === 'number' && typeof cloud.rev === 'number' && local.rev < cloud.rev) return { decision: 'conflict', localAt: localAt, cloudAt: cloudAt, clockSkew: true };
  if (localAt > cloudAt) {
    if (local.digest && local.digest === pushed) return { decision: 'same', localAt: localAt, cloudAt: cloudAt };
    return { decision: 'upload', localAt: localAt, cloudAt: cloudAt };
  }
  return { decision: 'conflict', localAt: localAt, cloudAt: cloudAt };
}

/* ---------------- 上传 ----------------
 * 顺序（§6.3）：自检本地档 → 拉旧行 → 先 insert 历史归档 → 后 upsert 主行。
 * 包装层在现行 { format, packed, savedAt, client } 上加 rev / device / stats（§7.2、§10 排行榜钩子）。 */
function twinCloudPush(opts) {
  opts = opts || {};
  var slot = opts.slot || TWIN_CLOUD_SLOT;
  var def = twinCloudSlotDef(slot);
  var st8 = _slotState(slot);
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve({ ok: false, reason: '请先登录' });
  if (_cloudAuthExpired) return Promise.resolve({ ok: false, authExpired: true, reason: '登录已过期，请重新登录' });
  var local = twinCloudLocalInfoFor(slot, opts.storage);
  if (!local) { _slotSet(slot, { lastResult: '本地还没有存档' }); return Promise.resolve({ ok: false, reason: '本地还没有存档，先开始一局并保存一次' }); }
  var chk = twinCloudValidateLocalRaw(local.raw, slot);
  if (!chk.ok) { _slotSet(slot, { lastResult: chk.reason }); return Promise.resolve({ ok: false, reason: chk.reason }); }
  if (opts.silent && local.digest === st8.lastPushedDigest) return Promise.resolve({ ok: true, action: 'same', skipped: true, slot: slot });
  var rev = _cloudBumpRev(slot);
  var payload = { format: 'packed-v1', packed: local.raw, savedAt: local.savedAt || new Date().toISOString(), client: TWIN_CLOUD_CLIENT, rev: rev, device: twinCloudDeviceName(), stats: local.stats || null };
  var body = [{ user_id: uid, slot_key: slot, payload: payload, digest: local.digest, game_day: local.savedDay, updated_at: payload.savedAt }];
  var doUpsert = function () {
    return twinCloudAuthFetch('/rest/v1/game_saves?on_conflict=user_id,slot_key', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
      body: JSON.stringify(body)
    }).then(function (r) {
      if (!r.ok) throw new Error('存档没传上去，稍后再试');
      _slotSet(slot, { lastPushedDigest: local.digest, lastSyncAt: new Date().toISOString(), lastResult: 'ok', lastAction: 'upload', pending: null });
      twinCloudQueueClear(slot);
      return { ok: true, action: 'upload', slot: slot, savedAt: payload.savedAt, digest: local.digest, rev: rev };
    });
  };
  var chain = (def.kind === 'save')
    ? twinCloudFetchRow(slot).then(function (fr) {
        if (fr.ok && fr.row && fr.row.digest !== local.digest) {
          return _cloudArchiveRow(fr.row, slot).then(function (ar) {
            if (!ar.ok) throw new Error(ar.reason || '归档失败，已取消上传');
            return null;
          });
        }
        return null;
      })
    : Promise.resolve(null);
  return chain.then(doUpsert).catch(function (e) {
    _slotSet(slot, { lastResult: _cloudErrText(e, '上传失败') });
    twinCloudQueueMark(slot, local.digest);
    _cloudQueueFail(slot);
    return { ok: false, slot: slot, reason: _slotState(slot).lastResult };
  });
}

/* ---------------- 本地备份环（3 份，§6.3） ----------------
 * 主槽沿用旧键 twin_cloud_local_backup 作最新一份，另加 _2 / _3；其他槽在各自键后加后缀。 */
function _cloudBackupBaseKey(slot) {
  return (slot === TWIN_CLOUD_SLOT) ? TWIN_CLOUD_BACKUP_KEY : (TWIN_CLOUD_BACKUP_KEY + '_' + slot);
}
function _cloudBackupPush(st, slot, curRaw) {
  if (!curRaw) return;
  var base = _cloudBackupBaseKey(slot);
  try {
    var b2 = st.getItem(base + '_2');
    if (b2) st.setItem(base + '_3', b2);
    var b1 = st.getItem(base);
    if (b1) st.setItem(base + '_2', b1);
    st.setItem(base, curRaw);
  } catch (e) {}
}
function twinCloudBackupList(slot, storage) {
  var st = storage || _cloudStorage();
  if (!st) return [];
  var base = _cloudBackupBaseKey(slot || TWIN_CLOUD_SLOT);
  var out = [];
  [base, base + '_2', base + '_3'].forEach(function (k) {
    try { var v = st.getItem(k); if (v) out.push(v); } catch (e) {}
  });
  return out.slice(0, TWIN_CLOUD_BACKUP_COUNT);
}

/* ---------------- 应用云端（下载覆盖本地） ----------------
 * 校验链（§6.2）：JSON 可解析 → format===1 → digest 重算与云端行一致 → 才备份本地并写入。
 * 主槽写后就地恢复；手动槽只写本地键（读档时由存档页按槽恢复，不打断当前经营）。 */
function twinCloudApplyCloud(packed, storage, opts) {
  opts = opts || {};
  var slot = opts.slot || TWIN_CLOUD_SLOT;
  var def = twinCloudSlotDef(slot);
  var st = storage || _cloudStorage();
  if (!st) return { ok: false, reason: '这台机器暂时存不了东西，先换个浏览器再试' };
  if (!packed || typeof packed !== 'string') return { ok: false, reason: '云端存档格式异常，已取消恢复' };
  if (def.kind === 'settings') {
    var sr = twinCloudApplySettingsRaw(packed, st);
    if (!sr.ok) return sr;
    _slotSet(slot, { lastPushedDigest: twinCloudDigest(packed), lastSyncAt: new Date().toISOString(), lastResult: 'ok', lastAction: 'download', pending: null });
    twinCloudQueueClear(slot);
    return { ok: true, action: 'download', slot: slot, restored: 'settings' };
  }
  var chk = null;
  try { chk = JSON.parse(packed); } catch (e) { return { ok: false, reason: '云端存档格式异常，已取消恢复' }; }
  if (!chk || typeof chk !== 'object' || chk.format !== 1) return { ok: false, reason: '云端存档格式异常，已取消恢复' };
  if (opts.expectedDigest && twinCloudDigest(packed) !== opts.expectedDigest) return { ok: false, reason: '云端存档不完整，已取消恢复' };
  var localKey = def.localKey;
  try {
    var cur = st.getItem(localKey);
    if (cur) _cloudBackupPush(st, slot, cur);
    st.setItem(localKey, packed);
  } catch (e) { return { ok: false, reason: '存档没写进去，稍后再试' }; }
  var restored = 'local-only';
  if (slot === TWIN_CLOUD_SLOT && typeof twinSaveRestorePayload === 'function') {
    restored = 'reload';
    try {
      var r = twinSaveRestorePayload(chk, { slot: 'main' }); /* v2.79 云端主槽身份槽位与本地主槽一致 */
      if (r && r.ok) {
        restored = 'in-page';
        try { if (typeof updateTopCounters === 'function') updateTopCounters(); } catch (e) {}
        try { if (typeof refreshBottom === 'function') refreshBottom(); } catch (e) {}
        try { if (typeof renderClock === 'function') renderClock(); } catch (e) {}
      }
    } catch (e) { restored = 'reload'; }
  }
  _slotSet(slot, { lastPushedDigest: twinCloudDigest(packed), lastSyncAt: new Date().toISOString(), lastResult: 'ok', lastAction: 'download', pending: null });
  twinCloudQueueClear(slot);
  if (restored === 'reload') {
    try { if (typeof location !== 'undefined' && location.reload) location.reload(); } catch (e) {}
  }
  return { ok: true, action: 'download', slot: slot, restored: restored };
}

/* ---------------- 回滚（§6.3） ----------------
 * 选历史版本 → 拉全量 → 走校验链 → 当前云端行先归档、本地先进备份环 → 应用；
 * 应用后标记强制上传，回滚本身也留一条新历史（可再回滚回来）。 */
function twinCloudRollback(historyId, opts) {
  opts = opts || {};
  var slot = opts.slot || TWIN_CLOUD_SLOT;
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve({ ok: false, reason: '请先登录' });
  return twinCloudAuthFetch('/rest/v1/game_save_history?id=eq.' + encodeURIComponent(historyId) + '&select=id,payload,digest,game_day,saved_at,archived_at', { method: 'GET' })
    .then(function (r) {
      if (!r.ok) throw new Error('历史存档没取回来，稍后再试');
      return r.json();
    })
    .then(function (rows) {
      if (!rows || !rows.length || !rows[0].payload || typeof rows[0].payload.packed !== 'string') throw new Error('这个历史版本已不可用');
      var entry = rows[0];
      return twinCloudFetchRow(slot).then(function (fr) {
        var arch = (fr.ok && fr.row) ? _cloudArchiveRow(fr.row, slot) : Promise.resolve({ ok: true });
        return arch.then(function () {
          var applied = twinCloudApplyCloud(entry.payload.packed, opts.storage, { slot: slot, expectedDigest: entry.digest || '' });
          if (!applied.ok) return applied;
          _slotState(slot).forceUpload = true;
          var info = twinCloudLocalInfoFor(slot, opts.storage);
          if (info) twinCloudQueueMark(slot, info.digest);
          return { ok: true, action: 'rollback', slot: slot, historyId: historyId, restored: applied.restored };
        });
      });
    })
    .catch(function (e) { return { ok: false, reason: _cloudErrText(e, '回滚失败') }; });
}

/* ---------------- 冲突确认 ----------------
 * 用户主动同步时弹确认：确定 = 保留云端，取消 = 保留本地。
 * 文案写明两边各自的时间（以 X 时间的版本为准），绝不静默覆盖。
 * 没有 confirm 的环境（单元测试）默认保留本地——最安全的一侧。 */
function twinCloudAskConflict(local, cloud) {
  var msg = '云端存档比本地新，请选择以哪个版本为准：\n' +
    '云端版本：' + _cloudFmtTime(cloud.savedAt) + '（' + (cloud.savedDay === null || cloud.savedDay === undefined ? '日子暂无' : _cloudDateTxt(cloud.savedDay)) + (cloud.stores !== null && cloud.stores !== undefined ? ' · ' + cloud.stores + ' 家店' : '') + (cloud.device ? ' · 来自' + cloud.device : '') + '）\n' +
    '本地版本：' + _cloudFmtTime(local ? local.savedAt : '') + '（' + (!local || local.savedDay === null || local.savedDay === undefined ? '日子暂无' : _cloudDateTxt(local.savedDay)) + (local && local.stores !== null && local.stores !== undefined ? ' · ' + local.stores + ' 家店' : '') + '）\n' +
    '确定 = 保留云端版本（本地当前存档会先自动备份）；取消 = 保留本地版本（云端不动）。';
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(msg) ? 'cloud' : 'local';
  } catch (e) {}
  try {
    if (typeof confirm === 'function') return confirm(msg) ? 'cloud' : 'local';
  } catch (e) {}
  return 'local';
}

/* ---------------- 同步一次（逐槽） ----------------
 * 两段式：先拉元数据比对；只有判定 download / conflict 才拉全量。
 * opts.slot 指定槽（默认主槽）；opts.interactive 同旧义。跨槽不连坐：一槽冲突不挡其他槽（twinCloudSyncAll 逐槽独立跑）。 */
function twinCloudSync(opts) {
  opts = opts || {};
  var slot = opts.slot || TWIN_CLOUD_SLOT;
  var def = twinCloudSlotDef(slot);
  var st8 = _slotState(slot);
  var interactive = opts.interactive !== false;
  if (!twinCloudIsLoggedIn()) return Promise.resolve({ ok: false, reason: '请先登录' });
  if (_cloudAuthExpired) return Promise.resolve({ ok: false, authExpired: true, reason: '登录已过期，请重新登录' });
  if (st8.forceUpload) {
    st8.forceUpload = false;
    return twinCloudPush(opts);
  }
  return twinCloudFetchMeta(slot).then(function (fm) {
    if (!fm.ok) { _slotSet(slot, { lastResult: fm.reason || '拉取失败' }); return { ok: false, slot: slot, reason: _slotState(slot).lastResult }; }
    var local = twinCloudLocalInfoFor(slot, opts.storage);
    var cloud = fm.meta;
    /* 本地已变先入队（待办标记），同步成功后在 push/apply 里清掉 */
    if (local && local.digest !== st8.lastPushedDigest) twinCloudQueueMark(slot, local.digest);
    var cmp = twinCloudCompare(local, cloud, st8.lastPushedDigest);
    if (cmp.decision === 'same') {
      _slotSet(slot, { lastSyncAt: new Date().toISOString(), lastResult: 'ok', lastAction: 'same' });
      twinCloudQueueClear(slot);
      return { ok: true, action: 'same', slot: slot };
    }
    if (cmp.decision === 'upload') return twinCloudPush(opts);
    /* download / conflict 都需要全量 */
    return twinCloudFetchRow(slot).then(function (fr) {
      if (!fr.ok) { _slotSet(slot, { lastResult: fr.reason || '拉取失败' }); return { ok: false, slot: slot, reason: _slotState(slot).lastResult }; }
      var full = twinCloudRowInfo(fr.row);
      if (!full) { _slotSet(slot, { lastResult: '云端存档格式异常' }); return { ok: false, slot: slot, reason: '云端存档格式异常' }; }
      if (cmp.decision === 'download') {
        if (!full.packed) return { ok: false, slot: slot, reason: '云端存档格式异常，已取消恢复' };
        return twinCloudApplyCloud(full.packed, opts.storage, { slot: slot, expectedDigest: full.digest });
      }
      /* conflict */
      if (def.kind === 'settings') {
        /* 设置后写为准（§4.5）：云端新直接采用云端，不弹窗、不留待确认 */
        if (!full.packed) return { ok: false, slot: slot, reason: '云端设置异常，已取消' };
        return twinCloudApplyCloud(full.packed, opts.storage, { slot: slot });
      }
      _slotSet(slot, { pending: { local: local, cloud: full }, lastAction: 'conflict' });
      if (slot === TWIN_CLOUD_SLOT) _cloudPending = _slotState(slot).pending;
      if (!interactive) {
        _slotSet(slot, { lastResult: '云端有更新的版本（' + _cloudFmtTime(full.savedAt) + '），请在设置页确认以哪个版本为准' });
        return { ok: false, conflict: true, action: 'pending', slot: slot, cloudAt: full.savedAt, localAt: local ? local.savedAt : '' };
      }
      var choice = twinCloudAskConflict(local, full);
      return twinCloudResolveConflict(choice, opts.storage, slot);
    });
  }).catch(function (e) {
    /* 同步异常只落状态，绝不冒泡（§5） */
    _slotSet(slot, { lastResult: _cloudErrText(e, '同步失败') });
    return { ok: false, slot: slot, reason: _slotState(slot).lastResult };
  });
}
/* 全槽一轮：逐槽独立，任一槽失败/冲突不阻塞其他槽。 */
function twinCloudSyncAll(opts) {
  opts = opts || {};
  var results = {};
  var chain = Promise.resolve();
  TWIN_CLOUD_SLOTS.forEach(function (def) {
    chain = chain.then(function () {
      return twinCloudSync({ slot: def.slot, interactive: opts.interactive, storage: opts.storage }).then(function (r) { results[def.slot] = r; }).catch(function (e) { results[def.slot] = { ok: false, reason: _cloudErrText(e, '同步失败') }; });
    });
  });
  return chain.then(function () {
    var main = results[TWIN_CLOUD_SLOT] || { ok: true };
    return { ok: TWIN_CLOUD_SLOTS.every(function (d) { return results[d.slot] && (results[d.slot].ok || results[d.slot].conflict); }), slots: results, action: main.action, conflict: !!main.conflict };
  });
}
/* 解决待确认的冲突：'cloud' = 保留云端（备份本地后覆盖），'local' = 保留本地（上传）。 */
function twinCloudResolveConflict(choice, storage, slot) {
  slot = slot || TWIN_CLOUD_SLOT;
  var pending = _slotState(slot).pending || (slot === TWIN_CLOUD_SLOT ? _cloudPending : null);
  if (!pending) return Promise.resolve({ ok: false, reason: '没有待确认的冲突' });
  if (choice === 'cloud') {
    if (!pending.cloud || !pending.cloud.packed) return Promise.resolve({ ok: false, reason: '云端存档格式异常，已取消恢复' });
    return Promise.resolve(twinCloudApplyCloud(pending.cloud.packed, storage, { slot: slot, expectedDigest: pending.cloud.digest }));
  }
  _slotSet(slot, { pending: null });
  if (slot === TWIN_CLOUD_SLOT) _cloudPending = null;
  return twinCloudPush({ storage: storage, slot: slot });
}

/* ---------------- 开关与自动同步 ---------------- */
function twinCloudStartAuto() {
  twinCloudStopAuto();
  if (typeof setInterval !== 'function') return { ok: false, reason: 'no timer' };
  _cloudTimer = setInterval(function () {
    if (_cloudEnabled && twinCloudIsLoggedIn() && !_cloudAuthExpired) {
      try {
        TWIN_CLOUD_SLOTS.forEach(function (def) { twinCloudNoteLocalSaved(def.slot); });
        twinCloudFlushQueue(false);
        twinCloudSync({ interactive: false });
      } catch (e) {}
    }
  }, TWIN_CLOUD_INTERVAL_MS);
  return { ok: true };
}
function twinCloudStopAuto() {
  if (_cloudTimer !== null && typeof clearInterval === 'function') { try { clearInterval(_cloudTimer); } catch (e) {} }
  _cloudTimer = null;
  return { ok: true };
}
function twinCloudSaveEnabledFlag() {
  var st = _cloudStorage();
  if (!st) return;
  try { st.setItem(TWIN_CLOUD_ENABLED_KEY, _cloudEnabled ? '1' : '0'); } catch (e) {}
}
function twinCloudLoadEnabledFlag() {
  var st = _cloudStorage();
  if (!st) return false;
  try { return st.getItem(TWIN_CLOUD_ENABLED_KEY) === '1'; } catch (e) { return false; }
}
/* 开关：开 → 立即同步一次并开始 45 秒自动同步；关 → 只本地（停掉自动同步）。
 * 未登录时开开关返回 { ok:false, needLogin:true }，由设置页弹出登录框。 */
function twinCloudSetEnabled(on) {
  /* 未登录时不允许开：先拦住，不写开关状态、不留“开着但没同步”的假象；
   * 设置页收到 needLogin 后弹出登录框，开关保持关闭。 */
  if (on && !twinCloudIsLoggedIn()) return { ok: false, needLogin: true, reason: '请先登录' };
  _cloudEnabled = !!on;
  twinCloudSaveEnabledFlag();
  if (_cloudEnabled) {
    if (!twinCloudIsLoggedIn()) return { ok: false, needLogin: true, reason: '请先登录' };
    twinCloudStartAuto();
    try {
      twinCloudSyncAll({ interactive: true }).then(function () {
        try { if (typeof document !== 'undefined' && document) twinCloudRenderSettings(); } catch (e) {}
      });
    } catch (e) {}
    return { ok: true, enabled: true };
  }
  twinCloudStopAuto();
  return { ok: true, enabled: false };
}
function twinCloudIsEnabled() { return _cloudEnabled; }

/* ---------------- 状态（手机端「我的」页只认这个形状） ---------------- */
function twinCloudStatus() {
  return {
    enabled: _cloudEnabled,
    loggedIn: twinCloudIsLoggedIn(),
    email: twinCloudUserEmail(),
    lastSyncAt: _cloudLastSyncAt,
    lastResult: _cloudLastResult,
    lastAction: _cloudLastAction,
    pendingConflict: !!_cloudPending,
    pendingCloudAt: (_cloudPending && _cloudPending.cloud) ? _cloudPending.cloud.savedAt : null,
    pendingLocalAt: (_cloudPending && _cloudPending.local) ? _cloudPending.local.savedAt : null,
    slot: TWIN_CLOUD_SLOT,
    /* v1.5 新增（只加不删）：逐槽明细 / 队列 / 登录过期 / 设备名 / 次入口开关 */
    slots: (function () {
      var out = {};
      TWIN_CLOUD_SLOTS.forEach(function (def) {
        var q = twinCloudQueueLoad()[def.slot] || null;
        var ss = _slotState(def.slot);
        out[def.slot] = {
          label: def.label, kind: def.kind,
          lastSyncAt: ss.lastSyncAt, lastResult: ss.lastResult, lastAction: ss.lastAction,
          lastPushedDigest: ss.lastPushedDigest,
          pendingConflict: !!ss.pending,
          pendingCloudAt: (ss.pending && ss.pending.cloud) ? ss.pending.cloud.savedAt : null,
          pendingLocalAt: (ss.pending && ss.pending.local) ? ss.pending.local.savedAt : null,
          queued: !!q, queueTries: q ? (q.tries || 0) : 0
        };
      });
      return out;
    })(),
    queue: twinCloudQueueList(),
    authExpired: _cloudAuthExpired,
    device: twinCloudDeviceName(),
    magicLinkVisible: TWIN_CLOUD_MAGIC_ENABLED
  };
}

/* ---------------- 启动（拼入方在 twin.html 里调一次） ---------------- */
function twinCloudBoot() {
  if (_cloudBooted) return { ok: true, booted: true };
  _cloudBooted = true;
  twinCloudLoadSession();
  twinCloudCaptureRedirectSession();
  twinCloudQueueLoad();
  _cloudEnabled = twinCloudLoadEnabledFlag();
  /* 回到前台 / 恢复联网时冲刷离线队列（失败静默） */
  try {
    if (typeof window !== 'undefined' && window && typeof window.addEventListener === 'function') {
      window.addEventListener('online', function () { try { if (_cloudEnabled) twinCloudFlushQueue(true); } catch (e) {} });
    }
    if (typeof document !== 'undefined' && document && typeof document.addEventListener === 'function') {
      document.addEventListener('visibilitychange', function () {
        var vis = true;
        try { vis = document.visibilityState ? (document.visibilityState === 'visible') : !document.hidden; } catch (e) {}
        if (vis) { try { if (_cloudEnabled) twinCloudFlushQueue(true); } catch (e) {} }
      });
    }
  } catch (e) {}
  if (twinCloudIsLoggedIn() && !twinCloudUserEmail()) twinCloudFetchUser();
  if (_cloudEnabled && twinCloudIsLoggedIn()) {
    twinCloudStartAuto();
    twinCloudSyncAll({ interactive: false });
  }
  if (typeof window !== 'undefined' && window) twinCloudExpose();
  return { ok: true, enabled: _cloudEnabled, loggedIn: twinCloudIsLoggedIn() };
}

/* ---------------- 设置页接线（只改这一处开关） ----------------
 * secSettings 里调一次：给 #cloudTgl 绑真实开关行为，并渲染 #cloudBox
 * （登录框 / 同步状态 / 立即同步 / 退出登录 / 冲突二选一）。
 * 其余开关仍走原来的本地 class 切换，不动。 */
function twinCloudRenderSettings() {
  var box = null;
  try { box = document.getElementById('cloudBox'); } catch (e) {}
  if (!box) return;
  var st = twinCloudStatus();
  var sub = null;
  try { sub = document.getElementById('cloudSetSub'); } catch (e) {}
  var tgl = null;
  try { tgl = document.getElementById('cloudTgl'); } catch (e) {}
  if (tgl) { if (st.enabled) tgl.classList.add('on'); else tgl.classList.remove('on'); }
  if (sub) {
    sub.textContent = '换台设备也能接着经营' + (st.enabled ? (st.loggedIn ? ' · 已开启' : ' · 还没登录') : ' · 已关闭，只存这台设备');
  }
  var h = '';
  var inputStyle = 'width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:inherit;margin:6px 0';
  if (!st.loggedIn) {
    h = '<div style="color:var(--mut);font-size:12px;margin:8px 0 4px">登录后，存档会自动保存到云端，换台设备也能接着经营。没登录时与原来一样，只存这台设备。</div>' +
      (st.authExpired ? '<div style="color:var(--gold);font-size:12px;margin:4px 0">登录已过期，请重新登录；这台设备上的存档都还在。</div>' : '') +
      '<input id="cloudEmail" type="email" placeholder="邮箱" style="' + inputStyle + '" />' +
      '<input id="cloudPassword" type="password" placeholder="密码（至少 6 位）" style="' + inputStyle + '" />' +
      '<button class="actBtn" id="cloudSignInBtn">登录</button> <button class="actBtn" id="cloudSignUpBtn">注册新账号</button> <span id="cloudMsg" style="color:var(--mut);font-size:12px"></span>' +
      '<div style="color:var(--mut);font-size:12px;margin-top:4px">注册时请填真实邮箱，密码忘了只能靠它找回。</div>' +
      (TWIN_CLOUD_MAGIC_ENABLED ? '<div style="margin-top:8px"><button class="actBtn" id="cloudLoginBtn">用邮件链接登录</button></div>' : '');
  } else {
    h = '<div style="font-size:12px;margin:8px 0 4px">已登录：' + st.email + '</div>' +
      '<div style="color:var(--mut);font-size:12px">上次同步：' + (st.lastSyncAt ? _cloudFmtTime(st.lastSyncAt) : '还没有同步过') + (st.lastAction ? ' · ' + st.lastAction : '') + '</div>';
    if (st.pendingConflict) {
      h += '<div style="margin:8px 0;padding:8px;border:1px solid var(--gold);border-radius:8px;font-size:12px">云端有更新的版本（' + _cloudFmtTime(st.pendingCloudAt) + '），本地版本是 ' + _cloudFmtTime(st.pendingLocalAt) + '。请选择以哪个版本为准：' +
        '<div style="margin-top:6px"><button class="actBtn" id="cloudKeepCloudBtn">保留云端版本（' + _cloudFmtTime(st.pendingCloudAt) + '）</button> ' +
        '<button class="actBtn" id="cloudKeepLocalBtn">保留本地版本（' + _cloudFmtTime(st.pendingLocalAt) + '）</button></div></div>';
    }
    if (st.slots) {
      h += '<div style="font-size:12px;margin-top:6px">';
      Object.keys(st.slots).forEach(function (k) {
        var ss = st.slots[k];
        var state = ss.pendingConflict ? '云端有更新的版本，等你确认' : (ss.queued ? '还没同步上' : (ss.lastSyncAt ? '已同步' : '还没同步过'));
        h += '<div style="color:var(--mut)">' + ss.label + '：' + state + (ss.lastSyncAt ? ' · ' + _cloudFmtTime(ss.lastSyncAt) : '') + '</div>';
      });
      h += '</div>';
    }
    h += '<div style="font-size:12px;margin-top:6px;color:var(--mut)">这台设备的名字：<input id="cloudDeviceName" type="text" value="' + String(st.device || '').replace(/"/g, '&quot;') + '" style="padding:4px 8px;border-radius:6px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:inherit" /> <button class="actBtn" id="cloudDeviceBtn">保存名字</button></div>' +
      '<div style="margin-top:8px"><button class="actBtn" id="cloudSyncBtn">立即同步</button> <button class="actBtn" id="cloudHistoryBtn">历史版本</button> <button class="actBtn" id="cloudOutBtn">退出登录</button> <span id="cloudMsg" style="color:var(--mut);font-size:12px"></span></div><div id="cloudHistoryBox"></div>';
  }
  box.innerHTML = h;
  var msg = function (t) { var el = null; try { el = document.getElementById('cloudMsg'); } catch (e) {} if (el) el.textContent = t || ''; };
  var loginBtn = null;
  try { loginBtn = document.getElementById('cloudLoginBtn'); } catch (e) {}
  if (loginBtn) loginBtn.addEventListener('click', function () {
    var em = document.getElementById('cloudEmail');
    msg('正在发送登录链接…');
    twinCloudSendLoginLink(em ? em.value : '').then(function (r) { msg(r.reason || ''); });
  });
  var signInBtn = null;
  try { signInBtn = document.getElementById('cloudSignInBtn'); } catch (e) {}
  if (signInBtn) signInBtn.addEventListener('click', function () {
    var em = document.getElementById('cloudEmail');
    var pw = document.getElementById('cloudPassword');
    msg('正在登录…');
    twinCloudSignIn(em ? em.value : '', pw ? pw.value : '').then(function (r) { msg(r.reason || ''); if (r.ok) twinCloudRenderSettings(); });
  });
  var signUpBtn = null;
  try { signUpBtn = document.getElementById('cloudSignUpBtn'); } catch (e) {}
  if (signUpBtn) signUpBtn.addEventListener('click', function () {
    var em = document.getElementById('cloudEmail');
    var pw = document.getElementById('cloudPassword');
    msg('正在注册…');
    twinCloudSignUp(em ? em.value : '', pw ? pw.value : '').then(function (r) { msg(r.ok ? '注册成功，已登录' : (r.reason || '')); if (r.ok) twinCloudRenderSettings(); });
  });
  var devBtn = null;
  try { devBtn = document.getElementById('cloudDeviceBtn'); } catch (e) {}
  if (devBtn) devBtn.addEventListener('click', function () {
    var dn = document.getElementById('cloudDeviceName');
    var r = twinCloudSetDeviceName(dn ? dn.value : '');
    msg(r.ok ? '已保存' : (r.reason || ''));
  });
  var histBtn = null;
  try { histBtn = document.getElementById('cloudHistoryBtn'); } catch (e) {}
  if (histBtn) histBtn.addEventListener('click', function () {
    var box2 = null;
    try { box2 = document.getElementById('cloudHistoryBox'); } catch (e) {}
    if (!box2) return;
    box2.innerHTML = '<div style="color:var(--mut);font-size:12px;margin-top:6px">正在读取历史版本…</div>';
    twinCloudListHistory(TWIN_CLOUD_SLOT).then(function (r) {
      if (!r.ok) { box2.innerHTML = '<div style="color:var(--mut);font-size:12px;margin-top:6px">' + (r.reason || '读取失败') + '</div>'; return; }
      if (!r.list.length) { box2.innerHTML = '<div style="color:var(--mut);font-size:12px;margin-top:6px">还没有历史版本。</div>'; return; }
      var hh = '<div style="font-size:12px;margin-top:6px">';
      r.list.forEach(function (x) {
        hh += '<div style="margin:4px 0">' + _cloudFmtTime(x.savedAt || x.archivedAt) + ' · ' + (x.savedDay === null || x.savedDay === undefined ? '日子暂无' : _cloudDateTxt(x.savedDay)) + (x.stores !== null && x.stores !== undefined ? ' · ' + x.stores + ' 家店' : '') + (x.device ? ' · 来自' + x.device : '') + ' <button class="actBtn" data-hist="' + x.id + '">回到这个版本</button></div>';
      });
      hh += '</div>';
      box2.innerHTML = hh;
      var btns = box2.querySelectorAll ? box2.querySelectorAll('[data-hist]') : [];
      for (var bi = 0; bi < btns.length; bi++) {
        (function (b) {
          b.addEventListener('click', function () {
            msg('正在回到所选版本…');
            twinCloudRollback(b.getAttribute('data-hist'), {}).then(function (rr) { msg(rr.ok ? '已回到所选版本' : (rr.reason || '失败')); twinCloudRenderSettings(); });
          });
        })(btns[bi]);
      }
    });
  });
  var syncBtn = null;
  try { syncBtn = document.getElementById('cloudSyncBtn'); } catch (e) {}
  if (syncBtn) syncBtn.addEventListener('click', function () {
    msg('正在同步…');
    twinCloudSync({ interactive: true }).then(function (r) {
      if (r.ok) msg(r.action === 'same' ? '已是最新，无需同步' : (r.action === 'upload' ? '已上传云端' : '已从云端恢复'));
      else if (r.conflict) msg('云端有更新的版本，请在上方选择以哪个版本为准');
      else msg(r.reason || '同步失败');
      twinCloudRenderSettings();
    });
  });
  var outBtn = null;
  try { outBtn = document.getElementById('cloudOutBtn'); } catch (e) {}
  if (outBtn) outBtn.addEventListener('click', function () { twinCloudSignOut(); twinCloudRenderSettings(); });
  var keepCloud = null;
  try { keepCloud = document.getElementById('cloudKeepCloudBtn'); } catch (e) {}
  if (keepCloud) keepCloud.addEventListener('click', function () {
    twinCloudResolveConflict('cloud').then(function (r) { msg(r.ok ? '已保留云端版本' : (r.reason || '失败')); twinCloudRenderSettings(); });
  });
  var keepLocal = null;
  try { keepLocal = document.getElementById('cloudKeepLocalBtn'); } catch (e) {}
  if (keepLocal) keepLocal.addEventListener('click', function () {
    twinCloudResolveConflict('local').then(function (r) { msg(r.ok ? '已保留本地版本并上传云端' : (r.reason || '失败')); twinCloudRenderSettings(); });
  });
}
function twinCloudWireSettings(B) {
  var tgl = null;
  try { tgl = B ? B.querySelector('#cloudTgl') : document.getElementById('cloudTgl'); } catch (e) {}
  if (!tgl) return { ok: false, reason: 'no toggle' };
  if (twinCloudIsEnabled()) tgl.classList.add('on'); else tgl.classList.remove('on');
  tgl.addEventListener('click', function () {
    if (twinCloudIsEnabled()) {
      twinCloudSetEnabled(false);
      if (typeof toastMsg === 'function') { try { toastMsg('云存档已关闭，只存本地'); } catch (e) {} }
      twinCloudRenderSettings();
      return;
    }
    var r = twinCloudSetEnabled(true);
    if (r && r.needLogin) {
      if (typeof toastMsg === 'function') { try { toastMsg('请先登录，再开启云存档'); } catch (e) {} }
    } else if (typeof toastMsg === 'function') { try { toastMsg('云存档已开启，正在同步…'); } catch (e) {} }
    twinCloudRenderSettings();
  });
  twinCloudRenderSettings();
  return { ok: true };
}

/* ---------------- 手机端全局接口 ---------------- */
function twinCloudExpose() {
  try {
    if (typeof window === 'undefined' || !window) return;
    var api = {};
    Object.defineProperty(api, 'enabled', {
      get: function () { return twinCloudIsEnabled(); },
      set: function (v) { twinCloudSetEnabled(!!v); },
      enumerable: true, configurable: true
    });
    Object.defineProperty(api, 'lastSyncAt', {
      get: function () { return _cloudLastSyncAt; },
      enumerable: true, configurable: true
    });
    api.status = twinCloudStatus;
    api.syncNow = function () { return twinCloudSync({ interactive: true }); };
    api.syncAll = function () { return twinCloudSyncAll({ interactive: true }); };
    api.sendLoginLink = twinCloudSendLoginLink;
    api.signUp = twinCloudSignUp;
    api.signIn = twinCloudSignIn;
    api.signInWithPassword = twinCloudSignIn;
    api.signOut = twinCloudSignOut;
    api.resolveConflict = twinCloudResolveConflict;
    api.listHistory = twinCloudListHistory;
    api.rollback = twinCloudRollback;
    api.flushQueue = twinCloudFlushQueue;
    api.setDeviceName = twinCloudSetDeviceName;
    api.renderSettings = twinCloudRenderSettings;
    window.TwinCloud = api;
  } catch (e) {}
}
try { if (typeof window !== 'undefined' && window) twinCloudExpose(); } catch (e) {}

/* v3.77：以下启动尾行原在 twin.html，移入 save-cloud.js 末尾；
 * 入 BLOCKS 后由拼版保留，勿删。 */
/* 云存档启动：恢复会话与开关状态（登录回跳后收 access_token；开关开着且已登录时开始自动同步）。 */
twinCloudBoot();
