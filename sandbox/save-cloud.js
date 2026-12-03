/* ================= twin 云存档 v1.0 · Supabase 同步层 =================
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
 * twinCloudBoot() 在启动时恢复会话与开关状态（由拼入方在 twin.html 里调一次）。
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
function _cloudParseTime(v) {
  if (!v) return 0;
  var t = Date.parse(v);
  return Number.isFinite(t) ? t : 0;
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
      twinCloudSaveSession();
      return true;
    }
    return false;
  }).catch(function () { return false; });
}
/* 带鉴权的 REST 调用：401 时拿 refresh_token 换一次再重试（与 V20 一致）。 */
function twinCloudAuthFetch(path, opts) {
  var f = _cloudFetchImpl();
  if (!f) return Promise.reject(new Error('当前环境没有 fetch'));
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
  if (!f) return Promise.resolve({ ok: false, reason: '当前环境没有 fetch' });
  var redirect = '';
  try { redirect = location.href.split('#')[0]; } catch (e) { redirect = ''; }
  return f(TWIN_CLOUD_URL + '/auth/v1/otp', {
    method: 'POST', headers: { apikey: TWIN_CLOUD_KEY, 'Content-Type': 'application/json' },
    body: JSON.stringify({ email: email, create_user: true, email_redirect_to: redirect })
  }).then(function (r) {
    if (!r.ok) return r.text().then(function (t) { return { ok: false, reason: '发送失败 ' + r.status + ' ' + String(t || '').slice(0, 120) }; });
    return { ok: true, reason: '登录链接已发送到邮箱，点开邮件里的链接回到本页即完成登录' };
  }).catch(function (e) { return { ok: false, reason: (e && e.message) || '发送失败' }; });
}
function twinCloudSignOut() {
  var f = _cloudFetchImpl();
  _cloudSession = null;
  twinCloudSaveSession();
  _cloudLastPushedDigest = '';
  _cloudPending = null;
  twinCloudStopAuto();
  if (f) {
    try { f(TWIN_CLOUD_URL + '/auth/v1/logout', { method: 'POST', headers: { apikey: TWIN_CLOUD_KEY, Authorization: 'Bearer ' } }).catch(function () {}); } catch (e) {}
  }
  return { ok: true };
}

/* ---------------- 本地存档信息 ---------------- */
function twinCloudLocalRaw(storage) {
  var st = storage || _cloudStorage();
  if (!st) return null;
  try { return st.getItem(typeof TWIN_SAVE_KEY !== 'undefined' ? TWIN_SAVE_KEY : 'twin_save_v1'); } catch (e) { return null; }
}
/* 读本地档：返回 { raw, digest, savedAt, savedDay, cash, stores }，无档返回 null。 */
function twinCloudLocalInfo(storage) {
  var raw = twinCloudLocalRaw(storage);
  if (!raw) return null;
  var p = null;
  try { p = JSON.parse(raw); } catch (e) { return null; }
  if (!p || typeof p !== 'object') return null;
  var cash = null, stores = null;
  try { if (p.game && p.game.money && typeof p.game.money.cash === 'number') cash = p.game.money.cash; } catch (e) {}
  try { if (p.game && p.game.stores && Array.isArray(p.game.stores.list)) stores = p.game.stores.list.length; } catch (e) {}
  return {
    raw: raw, digest: twinCloudDigest(raw),
    savedAt: (typeof p.savedAt === 'string' && p.savedAt) ? p.savedAt : '',
    savedDay: (typeof p.savedDay === 'number') ? p.savedDay : null,
    cash: cash, stores: stores
  };
}

/* ---------------- 云端行 ---------------- */
function twinCloudFetchRow() {
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve({ ok: false, reason: '请先登录' });
  return twinCloudAuthFetch('/rest/v1/game_saves?user_id=eq.' + encodeURIComponent(uid) + '&slot_key=eq.' + TWIN_CLOUD_SLOT + '&select=payload,digest,game_day,updated_at', { method: 'GET' })
    .then(function (r) {
      if (!r.ok) return r.text().then(function (t) { throw new Error('拉取失败 ' + r.status + ' ' + String(t || '').slice(0, 120)); });
      return r.json();
    })
    .then(function (rows) {
      if (!rows || !rows.length) return { ok: true, row: null };
      var row = rows[0] || null;
      if (!row || !row.payload) return { ok: true, row: null };
      return { ok: true, row: row };
    })
    .catch(function (e) { return { ok: false, reason: (e && e.message) || '拉取失败' }; });
}
function twinCloudRowInfo(row) {
  if (!row || !row.payload) return null;
  var pay = row.payload;
  var packed = (typeof pay.packed === 'string') ? pay.packed : null;
  var savedAt = (typeof pay.savedAt === 'string' && pay.savedAt) ? pay.savedAt : (row.updated_at || '');
  return {
    row: row, packed: packed,
    digest: row.digest || (packed ? twinCloudDigest(packed) : ''),
    savedAt: savedAt,
    savedDay: (typeof row.game_day === 'number') ? row.game_day : null,
    updatedAt: row.updated_at || ''
  };
}

/* ---------------- 比较：纯函数，可单测 ----------------
 * 入参 local（twinCloudLocalInfo 的结果或 null）、cloud（twinCloudRowInfo 的结果或 null）。
 * 返回 { decision, localAt, cloudAt }，decision：
 *   'same'（两边一致或都没档）、'upload'（本地新且改过）、
 *   'download'（本地无档、云端有）、'conflict'（云端新，或时间相同但内容不同）。 */
function twinCloudCompare(local, cloud) {
  var localAt = local ? _cloudParseTime(local.savedAt) : 0;
  var cloudAt = cloud ? _cloudParseTime(cloud.savedAt) : 0;
  if (!local && !cloud) return { decision: 'same', localAt: localAt, cloudAt: cloudAt };
  if (!local && cloud) return { decision: 'download', localAt: localAt, cloudAt: cloudAt };
  if (local && !cloud) return { decision: 'upload', localAt: localAt, cloudAt: cloudAt };
  if (local.digest && cloud.digest && local.digest === cloud.digest) return { decision: 'same', localAt: localAt, cloudAt: cloudAt };
  if (cloudAt > localAt) return { decision: 'conflict', localAt: localAt, cloudAt: cloudAt };
  if (localAt > cloudAt) {
    if (local.digest && local.digest === _cloudLastPushedDigest) return { decision: 'same', localAt: localAt, cloudAt: cloudAt };
    return { decision: 'upload', localAt: localAt, cloudAt: cloudAt };
  }
  return { decision: 'conflict', localAt: localAt, cloudAt: cloudAt };
}

/* ---------------- 上传 ---------------- */
function twinCloudPush(opts) {
  opts = opts || {};
  var uid = twinCloudUserId();
  if (!uid) return Promise.resolve({ ok: false, reason: '请先登录' });
  var local = twinCloudLocalInfo(opts.storage);
  if (!local) return Promise.resolve({ ok: false, reason: '本地还没有存档，先开始一局并保存一次' });
  if (opts.silent && local.digest === _cloudLastPushedDigest) return Promise.resolve({ ok: true, action: 'same', skipped: true });
  var payload = { format: 'packed-v1', packed: local.raw, savedAt: local.savedAt || new Date().toISOString(), client: TWIN_CLOUD_CLIENT };
  var body = [{ user_id: uid, slot_key: TWIN_CLOUD_SLOT, payload: payload, digest: local.digest, game_day: local.savedDay, updated_at: payload.savedAt }];
  return twinCloudAuthFetch('/rest/v1/game_saves?on_conflict=user_id,slot_key', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', Prefer: 'resolution=merge-duplicates' },
    body: JSON.stringify(body)
  }).then(function (r) {
    if (!r.ok) return r.text().then(function (t) { throw new Error('上传失败 ' + r.status + ' ' + String(t || '').slice(0, 120)); });
    _cloudLastPushedDigest = local.digest;
    _cloudLastSyncAt = new Date().toISOString();
    _cloudLastResult = 'ok';
    _cloudLastAction = 'upload';
    _cloudPending = null;
    return { ok: true, action: 'upload', savedAt: payload.savedAt, digest: local.digest };
  }).catch(function (e) {
    _cloudLastResult = (e && e.message) || '上传失败';
    return { ok: false, reason: _cloudLastResult };
  });
}

/* ---------------- 应用云端（下载覆盖本地） ----------------
 * 先把本地当前档备份到 twin_cloud_local_backup，再写云端 packed，
 * 然后就地恢复（twinSaveRestorePayload 在场时）并刷新顶栏/时钟；
 * 恢复函数不在场时退回整页刷新（与 V20 一致）。 */
function twinCloudApplyCloud(packed, storage) {
  var st = storage || _cloudStorage();
  if (!st) return { ok: false, reason: '没有本地存储' };
  if (!packed || typeof packed !== 'string') return { ok: false, reason: '云端存档格式异常，已取消恢复' };
  var chk = null;
  try { chk = JSON.parse(packed); } catch (e) { return { ok: false, reason: '云端存档格式异常，已取消恢复' }; }
  if (!chk || typeof chk !== 'object' || chk.format !== 1) return { ok: false, reason: '云端存档格式异常，已取消恢复' };
  try {
    var cur = st.getItem(typeof TWIN_SAVE_KEY !== 'undefined' ? TWIN_SAVE_KEY : 'twin_save_v1');
    if (cur) st.setItem(TWIN_CLOUD_BACKUP_KEY, cur);
    st.setItem(typeof TWIN_SAVE_KEY !== 'undefined' ? TWIN_SAVE_KEY : 'twin_save_v1', packed);
  } catch (e) { return { ok: false, reason: '写入本地失败：' + (e && e.message) }; }
  var restored = 'reload';
  if (typeof twinSaveRestorePayload === 'function') {
    try {
      var r = twinSaveRestorePayload(chk);
      if (r && r.ok) {
        restored = 'in-page';
        try { if (typeof updateTopCounters === 'function') updateTopCounters(); } catch (e) {}
        try { if (typeof refreshBottom === 'function') refreshBottom(); } catch (e) {}
        try { if (typeof renderClock === 'function') renderClock(); } catch (e) {}
      }
    } catch (e) { restored = 'reload'; }
  }
  _cloudLastPushedDigest = twinCloudDigest(packed);
  _cloudLastSyncAt = new Date().toISOString();
  _cloudLastResult = 'ok';
  _cloudLastAction = 'download';
  _cloudPending = null;
  if (restored === 'reload') {
    try { if (typeof location !== 'undefined' && location.reload) location.reload(); } catch (e) {}
  }
  return { ok: true, action: 'download', restored: restored };
}

/* ---------------- 冲突确认 ----------------
 * 用户主动同步时弹确认：确定 = 保留云端，取消 = 保留本地。
 * 文案写明两边各自的时间（以 X 时间的版本为准），绝不静默覆盖。
 * 没有 confirm 的环境（单元测试）默认保留本地——最安全的一侧。 */
function twinCloudAskConflict(local, cloud) {
  var msg = '云端存档比本地新，请选择以哪个版本为准：\n' +
    '云端版本：' + _cloudFmtTime(cloud.savedAt) + '（第 ' + (cloud.savedDay === null ? '?' : cloud.savedDay) + ' 天' + (cloud.stores !== null && cloud.stores !== undefined ? ' · ' + cloud.stores + ' 家店' : '') + '）\n' +
    '本地版本：' + _cloudFmtTime(local.savedAt) + '（第 ' + (local.savedDay === null ? '?' : local.savedDay) + ' 天' + (local.stores !== null && local.stores !== undefined ? ' · ' + local.stores + ' 家店' : '') + '）\n' +
    '确定 = 保留云端版本（本地当前存档会先自动备份）；取消 = 保留本地版本（云端不动）。';
  try {
    if (typeof window !== 'undefined' && window && typeof window.confirm === 'function') return window.confirm(msg) ? 'cloud' : 'local';
  } catch (e) {}
  try {
    if (typeof confirm === 'function') return confirm(msg) ? 'cloud' : 'local';
  } catch (e) {}
  return 'local';
}

/* ---------------- 同步一次 ----------------
 * opts.interactive：true（默认）= 用户主动同步，遇冲突弹确认；
 * false = 自动同步（45 秒定时），遇冲突不弹窗，只暂存待确认。 */
function twinCloudSync(opts) {
  opts = opts || {};
  var interactive = opts.interactive !== false;
  if (!twinCloudIsLoggedIn()) return Promise.resolve({ ok: false, reason: '请先登录' });
  return twinCloudFetchRow().then(function (fr) {
    if (!fr.ok) { _cloudLastResult = fr.reason || '拉取失败'; return { ok: false, reason: _cloudLastResult }; }
    var local = twinCloudLocalInfo(opts.storage);
    var cloud = twinCloudRowInfo(fr.row);
    var cmp = twinCloudCompare(local, cloud);
    if (cmp.decision === 'same') {
      _cloudLastSyncAt = new Date().toISOString();
      _cloudLastResult = 'ok';
      _cloudLastAction = 'same';
      return { ok: true, action: 'same' };
    }
    if (cmp.decision === 'upload') return twinCloudPush(opts);
    if (cmp.decision === 'download') {
      if (!cloud || !cloud.packed) return { ok: false, reason: '云端存档格式异常，已取消恢复' };
      return twinCloudApplyCloud(cloud.packed, opts.storage);
    }
    /* conflict：云端新，或时间相同但内容不同。 */
    _cloudPending = { local: local, cloud: cloud };
    _cloudLastAction = 'conflict';
    if (!interactive) {
      _cloudLastResult = '云端有更新的版本（' + _cloudFmtTime(cloud.savedAt) + '），请在设置页确认以哪个版本为准';
      return { ok: false, conflict: true, action: 'pending', cloudAt: cloud.savedAt, localAt: local ? local.savedAt : '' };
    }
    var choice = twinCloudAskConflict(local, cloud);
    return twinCloudResolveConflict(choice, opts.storage);
  });
}
/* 解决待确认的冲突：'cloud' = 保留云端（备份本地后覆盖），'local' = 保留本地（上传）。 */
function twinCloudResolveConflict(choice, storage) {
  var pending = _cloudPending;
  if (!pending) return Promise.resolve({ ok: false, reason: '没有待确认的冲突' });
  if (choice === 'cloud') {
    if (!pending.cloud || !pending.cloud.packed) return Promise.resolve({ ok: false, reason: '云端存档格式异常，已取消恢复' });
    return Promise.resolve(twinCloudApplyCloud(pending.cloud.packed, storage));
  }
  _cloudPending = null;
  return twinCloudPush({ storage: storage });
}

/* ---------------- 开关与自动同步 ---------------- */
function twinCloudStartAuto() {
  twinCloudStopAuto();
  if (typeof setInterval !== 'function') return { ok: false, reason: 'no timer' };
  _cloudTimer = setInterval(function () {
    if (_cloudEnabled && twinCloudIsLoggedIn()) {
      try { twinCloudSync({ interactive: false }); } catch (e) {}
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
      twinCloudSync({ interactive: true }).then(function () {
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
    slot: TWIN_CLOUD_SLOT
  };
}

/* ---------------- 启动（拼入方在 twin.html 里调一次） ---------------- */
function twinCloudBoot() {
  if (_cloudBooted) return { ok: true, booted: true };
  _cloudBooted = true;
  twinCloudLoadSession();
  twinCloudCaptureRedirectSession();
  _cloudEnabled = twinCloudLoadEnabledFlag();
  if (twinCloudIsLoggedIn() && !twinCloudUserEmail()) twinCloudFetchUser();
  if (_cloudEnabled && twinCloudIsLoggedIn()) {
    twinCloudStartAuto();
    twinCloudSync({ interactive: false });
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
    sub.textContent = '主存档 · Supabase' + (st.enabled ? (st.loggedIn ? ' · 已开启' : ' · 未登录') : ' · 已关闭，仅本地');
  }
  var h = '';
  if (!st.loggedIn) {
    h = '<div style="color:var(--mut);font-size:12px;margin:8px 0 4px">登录后，存档会自动同步到云端，换设备也能接着玩。未登录时与原来一样只存本地。</div>' +
      '<input id="cloudEmail" type="email" placeholder="输入邮箱，接收登录链接" style="width:100%;box-sizing:border-box;padding:8px;border-radius:8px;border:1px solid rgba(255,255,255,.2);background:rgba(0,0,0,.25);color:inherit;margin:6px 0" />' +
      '<button class="actBtn" id="cloudLoginBtn">发送登录链接</button> <span id="cloudMsg" style="color:var(--mut);font-size:12px"></span>';
  } else {
    h = '<div style="font-size:12px;margin:8px 0 4px">已登录：' + st.email + '</div>' +
      '<div style="color:var(--mut);font-size:12px">上次同步：' + (st.lastSyncAt ? _cloudFmtTime(st.lastSyncAt) : '还没有同步过') + (st.lastAction ? ' · ' + st.lastAction : '') + '</div>';
    if (st.pendingConflict) {
      h += '<div style="margin:8px 0;padding:8px;border:1px solid var(--gold);border-radius:8px;font-size:12px">云端有更新的版本（' + _cloudFmtTime(st.pendingCloudAt) + '），本地版本是 ' + _cloudFmtTime(st.pendingLocalAt) + '。请选择以哪个版本为准：' +
        '<div style="margin-top:6px"><button class="actBtn" id="cloudKeepCloudBtn">保留云端版本（' + _cloudFmtTime(st.pendingCloudAt) + '）</button> ' +
        '<button class="actBtn" id="cloudKeepLocalBtn">保留本地版本（' + _cloudFmtTime(st.pendingLocalAt) + '）</button></div></div>';
    }
    h += '<div style="margin-top:8px"><button class="actBtn" id="cloudSyncBtn">立即同步</button> <button class="actBtn" id="cloudOutBtn">退出登录</button> <span id="cloudMsg" style="color:var(--mut);font-size:12px"></span></div>';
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
    api.sendLoginLink = twinCloudSendLoginLink;
    api.signOut = twinCloudSignOut;
    api.resolveConflict = twinCloudResolveConflict;
    api.renderSettings = twinCloudRenderSettings;
    window.TwinCloud = api;
  } catch (e) {}
}
try { if (typeof window !== 'undefined' && window) twinCloudExpose(); } catch (e) {}
