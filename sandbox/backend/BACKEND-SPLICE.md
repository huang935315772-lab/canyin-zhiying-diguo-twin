# BACKEND-SPLICE · 后端一期宿主补丁规格（交集成组串行落）

> 本组地盘例外：`sandbox/save-cloud.js` 已由系统组独占演进完成（v1.5，1231 行）。
> `save.js` 与其他现有文件一律不直接改，以下补丁由集成组照规格落。
> 红线：主槽 `twin_save_v1` 路径与格式零改动；槽内仍是 format=1 原文；
> 手游 `main` 槽与 schema=3 绝不碰；保存路径零网络依赖。

## 补丁 1 · save.js：手动槽常量与按键写入辅助（文件尾追加 + 一处小改）

锚点（save.js 顶部常量区）：

```js
var TWIN_SAVE_KEY = 'twin_save_v1';
```

其后新增：

```js
var TWIN_SLOT_KEYS = ['twin_slot_1_v1', 'twin_slot_2_v1', 'twin_slot_3_v1'];
```

`_saveWriteOne(storage, json)` 不动；在其后新增按任意键写入的孪生函数
（配额压缩逻辑与主槽共用同一 payload 对象，不复制规则）：

```js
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
```

## 补丁 2 · save.js：手动槽 3 个的保存 / 读取 / 恢复（文件尾追加）

锚点：文件末尾 `twinSaveManual` 函数之后追加整段。要点：槽内写的就是
`twinSaveBuildPayload()` 产出的 format=1 原文，与主槽同一构建函数；
恢复走现行 `twinSaveRestorePayload` 同一函数；主槽零改动。

```js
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
  /* 云同步待办标记（守卫：云模块不在场时静默跳过；只打标记不触发网络） */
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
  var r = twinSaveRestorePayload(pr.payload);
  if (r.ok) {
    try { _saveAutoDay = GAME.state.time.day; } catch (e) {}
    if (typeof toastMsg === 'function') { try { toastMsg('✔ 已读取存档槽 ' + n); } catch (e) {} }
  }
  return r;
}
```

验收：新开局 → `twinSaveSlotSave(1)` → 改动经营 → `twinSaveSlotLoad(1)` 回到保存时状态；
`twinSaveSlotInfo(1..3)` 空槽返回 null；主槽 `twinSaveNow/Load` 行为与改前逐项一致
（既有 save 相关单测全过为准）。

## 补丁 3 · save.js：主槽保存成功后打云同步待办标记（可选，一行守卫）

锚点：`twinSaveNow` 成功分支 `_saveLast = {...}` 之前插入：

```js
  try { if (typeof twinCloudNoteLocalSaved === 'function') twinCloudNoteLocalSaved('twin-main', st); } catch (e) {}
```

说明：只往本地队列键写一条待办标记，零网络；云模块未加载时守卫跳过。
没有这条补丁云同步仍可工作（45 秒定时轮询会发现摘要变化），有则离线队列更及时。
设置槽无本地保存动作，不需要此钩子。

## 补丁 4 · twin.html / mobile.html 设置页：存档槽区（宿主 HTML + 一段接线）

设置页现有云存档区（`#cloudTgl` / `#cloudSetSub` / `#cloudBox`）**不动**：
save-cloud.js 的 `twinCloudRenderSettings()` 已升级为邮箱+密码主表单
（魔法链接次入口由 `TWIN_CLOUD_MAGIC_ENABLED` 开关控制、默认隐藏）、
按槽状态展示、历史版本列表与「回到这个版本」、设备名输入，均在 `#cloudBox` 内渲染。

新增的只有手动槽区，放在云存档区下方，HTML 骨架：

```html
<div id="slotBox">
  <div class="setSub">三个存档位，想留个分支进度时用</div>
  <div id="slotList"></div>
</div>
```

接线函数（拼入设置页脚本区，渲染时调一次，保存/读取后重调）：

```js
function renderSlotBox() {
  var box = document.getElementById('slotList');
  if (!box) return;
  var h = '';
  for (var n = 1; n <= 3; n++) {
    var info = (typeof twinSaveSlotInfo === 'function') ? twinSaveSlotInfo(n) : null;
    h += '<div style="font-size:12px;margin:6px 0">存档位 ' + n + '：' +
      (info ? ('第 ' + info.savedDay + ' 天 · ' + String(info.savedAt || '').slice(0, 10)) : '空的') +
      ' <button class="actBtn" data-slot-save="' + n + '">保存到这里</button>' +
      (info ? ' <button class="actBtn" data-slot-load="' + n + '">读这个档</button>' : '') +
      '</div>';
  }
  box.innerHTML = h;
  box.querySelectorAll('[data-slot-save]').forEach(function (b) {
    b.addEventListener('click', function () { twinSaveSlotSave(+b.getAttribute('data-slot-save')); renderSlotBox(); });
  });
  box.querySelectorAll('[data-slot-load]').forEach(function (b) {
    b.addEventListener('click', function () { twinSaveSlotLoad(+b.getAttribute('data-slot-load')); renderSlotBox(); });
  });
}
```

读取前建议加一句玩家确认（读档会覆盖当前进度，当前进度会先进云端备份环的前提是
下载覆盖场景；本地读槽覆盖前如需保险，可先自动 `twinSaveSlotSave` 到一个空槽——
此为体验增强，非一期必需，集成组可按设置页现有确认风格决定，不阻塞落地）。

## 补丁 5 · mobile.html「我的」页：无需改动（登记备查）

`TwinCloud.status()` 形状不变、只加字段（`slots` / `queue` / `authExpired` /
`device` / `magicLinkVisible`），既有读取代码照常工作。若「我的」页想展示
按槽状态，直接读 `status().slots['twin-slot-1'].lastAction` 等新字段即可，
不属于一期必需。

## 界面文案自查（本组交付面，逐条已查）

- 设置页副标题：原「主存档 · Supabase」已在 save-cloud.js 内改为
  「换台设备也能接着经营 · …」——只写玩家语言，无产品/技术名。
- 登录区：主表单为「邮箱 / 密码 / 登录 / 注册新账号」；提示句为
  「注册时请填真实邮箱，密码忘了只能靠它找回」「登录已过期，请重新登录；
  这台设备上的存档都还在」——无 Supabase / 摘要 / 修订号 / 令牌等技术词。
- 同步状态按槽显示为「主存档 / 存档槽 1..3 / 游戏设置：已同步 / 还没同步上 /
  云端有更新的版本，等你确认」，历史列表按钮为「回到这个版本」，显示
  时间、天数、门店数与「来自<设备名>」——均为玩家语言。
- 冲突弹窗沿用既有文案（云端版本 / 本地版本 + 时间、天数、门店数、二选一），
  新增仅「来自<设备名>」一处玩家可读信息。
- 代码注释与本文档出现的技术词不受界面禁令约束（既定规则）。
