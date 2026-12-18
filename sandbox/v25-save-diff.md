# v2.5 先行核查报告：sandbox/save.js 纳入 build-twin.mjs BLOCKS

- 核查日期：2026-12-11
- 核查范围：只读核查，未改任何文件，未运行 build
- 基线：线上 v2.4；`~/workspace/twin-repo/twin.html`（36074 行）；源文件 `~/workspace/game-dev/sandbox/save.js`（831 行）；镜像 `~/workspace/twin-repo/sandbox/save.js`
- 核查方法：抽取 twin.html 第 15320–16150 行（831 行，起止标记行本身除外）与 save.js 全文逐行 `diff`；`grep -c` 验标记唯一性；`md5sum` 验标记行字节一致；通读 `scripts/build-twin.mjs` 的 BLOCKS 与替换逻辑。

---

## 1. 精确 diff：twin.html 存档区块 vs sandbox/save.js

抽取区间：twin.html 15319 行（start 标记）→ 16151 行（云存档标记），内容行 15320–16150 共 831 行，与 save.js 831 行逐行比对。`diff` 输出 7 个 hunk，其中 1 个是提取方式造成的假象（见 D0），**实质差异 6 处**。

### D0（假象，非差异）
- `1d0`：save.js 第 1 行（start 标记行）在抽取区间外，未参与比对。
- 已用 md5 验证：save.js:1 与 twin.html:15319 **字节完全一致**（`c4998de781b4edd3b75ca98359012656`）。
- 注意：该标记行**没有闭合 `*/`**，它是头注释的开启行，注释闭合于 save.js:90（` */`）。两边结构相同，无问题。

### D1——头注释版本号：twin 更新
- save.js:4：` * 与手机游戏完全分开：存档键 twin_save_v1、存档格式版本 1、游戏版本 v1.1；`
- twin.html:15322：`游戏版本 v2.1`
- 方向：twin.html 更新（v1.1 → v2.1）。

### D2——注释内示例 gameVersion：twin 更新
- save.js:20：` *     gameVersion: 'v1.1',       // TWIN_GAME_VERSION：桌面独立游戏版本`
- twin.html:15338：`gameVersion: 'v2.4'`
- 方向：twin.html 更新（v1.1 → v2.4）。

### D3——`TWIN_GAME_VERSION` 定义值：twin 更新（核心）
- save.js:92：`var TWIN_GAME_VERSION = 'v1.8';`
- twin.html:15410：`var TWIN_GAME_VERSION = 'v2.4';`
- 方向：twin.html 更新（v1.8 → v2.4）。**sandbox 滞后两个大版本。**

### D4——②a 按城市分店数补齐块：sandbox 独有，twin.html 缺失（反向漂移）
- save.js:444–449（位于 `twinSaveRestorePayload` 内，② 与 ②b 之间）：
  ```js
  /* ②a 按城市分店数（v2.4，存档 format 仍为 1）：老档没有 byCity 时按门店表
   * 重建补齐；新档自带 byCity 时也按门店表重建一次——list 是唯一事实源，
   * 快照不得过期。广州数仍走 gz，不动。 */
  if (g && g.stores) {
    try { if (GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.rebuildByCity === 'function') GAME.mut.stores.rebuildByCity(); } catch (e) {}
  }
  ```
- twin.html 对应位置（15760–15762 行）：② 块结束后**直接就是 ②b**，无 ②a。`rebuildByCity` 函数本身在 twin.html 存在（store.js 区块，1169 行定义），缺的只是读档恢复时的这一次调用。
- 方向：**sandbox 更新**。v2.4 期间这段修复只写进了 sandbox/save.js，因 save.js 未入 BLOCKS，从未拼入 twin.html。v2.4 上线说明里的「老存档 byCity 补齐」在 twin.html 里实际未落地——首次 build 会把它补进去（见 §5 B3）。

### D5——手动保存 toast 版本字面：twin 更新，但 twin 自身也不一致
- save.js:826：`if (r.ok) toastMsg('✔ 进度已保存：' + fmtDate(r.day) + ' · v1.8');`
- twin.html:16138：`' · v2.1'`
- 方向：twin.html 更新（v1.8 → v2.1）。但注意：**twin.html 内部三处版本字串互不一致**——头注释 v2.1（D1）、代码定义 v2.4（D3）、toast v2.1（D5）。v2.5 拼版时应统一。

### D6——twin.html 独有启动尾行：仅 twin 有，save.js 无（影响最大，见 §5 B1）
- twin.html:16144–16150（save.js 内容结束后、云存档标记之前），共 7 行：
  ```
  16144  （空行）
  16145  var _boot = twinSaveBoot();
  16146  twinSaveInstallAuto();
  16147  if (!_boot.restored) { if (typeof twinRunBootCatchUp === 'function' && ... ) twinRunBootCatchUp(); else if ... { window.__twinCatchUpPending = true; } ... else if (SIM.min > 420) { ... SIM.tick(_nowMin - 420); twinSaveNow(); } }
  16148  if (typeof refreshBottom === 'function') refreshBottom();
  16149  if (typeof renderClock === 'function') renderClock();
  16150  （空行）
  ```
- 核查：`var _boot = twinSaveBoot` 全仓仅此 1 处；`twinSaveInstallAuto();` 全 twin.html 仅此 1 处调用。save.js 第 831 行以 `twinSaveManual` 的 `}` 收尾，无任何启动调用。
- 含义：存档模块的**启动执行代码只存在于 twin.html**，不在源文件里。

### 差异汇总
| # | 位置 | 内容 | 较新一边 |
|---|------|------|----------|
| D1 | save.js:4 / twin:15322 | 头注释游戏版本 v1.1 → v2.1 | twin |
| D2 | save.js:20 / twin:15338 | 注释示例 gameVersion 'v1.1' → 'v2.4' | twin |
| D3 | save.js:92 / twin:15410 | `TWIN_GAME_VERSION` 'v1.8' → 'v2.4' | twin |
| D4 | save.js:444–449 / twin 缺失 | ②a byCity 补齐块（v2.4） | sandbox |
| D5 | save.js:826 / twin:16138 | toast 字面 '· v1.8' → '· v2.1' | twin（但 twin 内部不一致） |
| D6 | twin:16144–16150 / save.js 无 | 启动尾行（`_boot`/`twinSaveInstallAuto`/补跑/`refreshBottom`/`renderClock`） | twin 独有 |

除版本字串外确有其他漂移：D4（sandbox 多一段 v2.4 修复代码）、D6（twin 多一段启动代码）。无其他差异。

---

## 2. BLOCKS 新条目：精确写法与插入位置

### 建议条目（逐字核对，可直接用）
```js
  { file: 'sandbox/save.js', start: '/* ================= twin 独立存档系统 · 本地存档 v1.0 =================', end: '/* ================= twin 云存档 v1.0 · Supabase 同步（sandbox/save-cloud.js 拼入，务必与源文件同步改） ================= */' },
```

### 标记验证
- **start 标记**：取 save.js 首行，与 twin.html:15319 **逐字一致**（md5 相同，见 D0）。在 twin.html 中出现 **1 次**；在 save.js 中为第 1 行。
  - 注意 start 标记**无尾随 ` */`**（与 BLOCKS 其余条目不同），照原样抄写，**不得补 ` */`**，否则 `indexOf` 找不到。
- **end 标记**：取云存档章节首行，与 twin.html:16151 **逐字一致**（md5 `3c68b5dde4e64eb6a98343911fa3e6ca`，已含换行验证）。在 twin.html 中出现 **1 次**。
  - 附带：`save-cloud.js` 源文件首行是另一标记（`twin 云存档 v1.5 · Supabase 同步层（后端一期）`），与 twin.html:16151 不同——这是 build-twin.mjs 头注释已注明的已知情况（「save-cloud.js 因首尾注释行与 twin.html 略有差异」），不影响本条目；save-cloud.js 目前不在 BLOCKS 中。
- **插入位置**：`scripts/build-twin.mjs` 的 BLOCKS 数组中，**citystats 条目之后、delivery-map 条目之前**（按 twin.html 内实际顺序：citystats 区块 14042–14782 行 → 本地存档章节 14782–16151 行 → 其后章节）。

### v1.9 教训复核：前一区块 citystats 的 end 标记不冲突
- citystats 条目：`end: '/* ================= twin 本地存档 v1.0'`（前缀，无闭合）。
- 全仓 grep：该前缀在 twin.html 中**仅出现 1 次**，即 14782 行，整行是：
  `/* ================= twin 本地存档 v1.0：twinsave.js 快照/恢复 + save.js 存档系统 ================= */`
- 15319 行是 `/* ================= twin 独立存档系统 · 本地存档 v1.0 =================`——「twin」与「本地存档」之间多了「独立存档系统 · 」，**citystats 的 end 前缀匹配不到 15319 行**。
- 结论：citystats 的 end 指向 14782 行，新 save.js 区块的 start 指向 15319 行，**不同行、不冲突**；14782–15319 行之间是 twinsave.js 快照/恢复段，不属于任一块，两块顺序衔接、无重叠。复核通过。
  - 补记（`~/workspace/game-dev/AGENTS.md` v1.9 教训原文对照）：「前一区块的 end 标记就是后一区块的 start 标记，必须同步改前一区块的 end，否则 build 会把新标记当旧块内容抹掉」——本例不触发该情形，因为 citystats 的 end（14782）与新 save.js 的 start（15319）是**不同字符串、不同行**，且 save.js 区块整体位于 citystats 的 end 标记之后，不会被 citystats 的替换区间吞掉；因此**无需改动 citystats 条目**。另按同一文件规则，正式拼版时对 `build-twin.mjs` 的编辑须顺序执行、不可并行。

---

## 3. `TWIN_GAME_VERSION` 定义唯一性与 strip-start-marker 逻辑

- **定义唯一性（grep 全仓）**：
  - `var TWIN_GAME_VERSION` 在 twin.html 仅 1 处：15410 行（`'v2.4'`）。
  - 在 `game-dev/sandbox/save.js` 仅 1 处：92 行（`'v1.8'`）；在 `twin-repo/sandbox/save.js` 同样仅 1 处：92 行。
  - 其余出现均为引用/注释（twin.html:15338 注释示例、15552 与 16042 的 `gameVersion: TWIN_GAME_VERSION` 引用）。结论：**各只有一处定义，符合要求**。
- **strip-start-marker 逻辑适用**：build-twin.mjs 对每块执行 `srcRaw.startsWith(b.start)`，成立时去掉标记行及随后一个换行。
  - save.js 原文确实以 start 标记开头（第 1 行），条件成立；去掉后插入内容以 ` * 目标：给独立桌面游戏 twin…` 开头，与 twin.html 现状（15320 行起）一致。
  - 替换区间为 `start 标记末尾 → end 标记开头`，即 twin.html:15320–16150 行；比对时两侧均 `.trim()`，首尾空行差异不影响同步判定。
  - **但注意**：该逻辑会把区间内全部内容（含 D6 的 7 行启动尾行）替换为 save.js 内容——见 §5 B1，未解决前不可直接跑 build。

---

## 4. twin 仓库内 sandbox/ 镜像同步现状

- `twin-repo/sandbox/save.js` **存在**。
- `diff game-dev/sandbox/save.js twin-repo/sandbox/save.js`：**无任何输出，字节完全一致**（两份都是第 92 行 `'v1.8'`、都含 ②a 块、都不含 D6 启动尾行）。
- 结论：**镜像已同步，无需为 save.js 单独同步镜像**。正式拼版时直接以任一副本为准即可；§1 的全部差异结论对两份 save.js 同样成立。

---

## 5. 阻止项与正式拼版前置动作

### B1——必须先定：D6 启动尾行的去留（不解决则 build 会删启动代码）
- 现状：`twinSaveBoot()` / `twinSaveInstallAuto()` / 开市补跑 / `refreshBottom()` / `renderClock()` 五行启动代码只在 twin.html:16145–16149，不在 save.js。
- 风险：按 §2 条目加完就跑 build，替换区间覆盖 16144–16150，这五行会被**静默删除**——存档启动读档、自动保存安装、开市补跑全部失效，且 `--check` 只会报「已同步」，测冒烟时首屏仍能跑（函数定义都在），极易漏检。
- 推荐解法（拼版前做）：把这五行（含上下文空行）**移入 sandbox/save.js 末尾**（`twinSaveManual` 之后），再入 BLOCKS、再跑 build。这样 build 后 twin.html 该位置内容不变，行为零回归。备选解法是另找 end 标记截断在 16143 行之前，但 `}` 无唯一性，不可行。
- 在 B1 落定前，**§2 条目文本虽正确，也不得直接加完跑 build**。

### B2——必须先做：sandbox 版本字串先对齐，否则 build 会回退版本号
- build 是单向覆盖（sandbox → twin.html）。当前 sandbox 为 v1.8/v1.1，twin.html 为 v2.4/v2.1；直接跑 build 会把 `TWIN_GAME_VERSION` 从 v2.4 打回 v1.8、toast 从 v2.1 打回 v1.8。
- 前置动作：拼版前先把 sandbox/save.js 四处版本字串统一改到 **v2.5 目标值**（D1 第 4 行、D2 第 20 行、D3 第 92 行、D5 第 826 行），并顺带统一 twin.html 内部的不一致（头注释与 toast 的 v2.1 应与代码定义一致）。

### B3——非阻止、但须在 v2.5 测试中验证：D4 的 ②a 块首次入 twin
- 首次 build 会给 twin.html 的 `twinSaveRestorePayload` 补上 ②a 的 `rebuildByCity()` 调用（v2.4 本意要修、实际未落地的「老存档 byCity 补齐」）。
- 该调用有 `try/catch` 兜底且只在 `g.stores` 存在时执行，风险低；但属于行为变更，v2.5 测试须覆盖「读老档（无 byCity）→ byCity 按门店表重建」一例。

### 结论
- **BLOCKS 条目文本：可直接用**（§2，逐字验过，标记各唯一、插入位置明确、citystats 复核通过、strip 逻辑适用、镜像已同步）。
- **但存在阻止项**：B1（启动尾行去留未定）与 B2（版本号须先对齐到 v2.5）未解决前，**不得加条目后直接跑 build**。两项都是拼版前的一次性动作，解决后即无阻止项。
