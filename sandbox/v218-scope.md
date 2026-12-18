# twin v2.18 定案规格：经营分析缺口补提 + #stCount + mountTable 超时 + 原型解析失败

- 版本：v2.18（线上现为 v2.17，`twin.html` md5 `d06efd4938cd0750e1d6e4c9b4bc0f1c`，与任务书一致）
- 日期：2026-12-12
- 性质：系统组侦察定案，只出设计稿，不写生产代码
- 事实源：`~/workspace/game-dev/sandbox/`；拼版走 `twin-repo/scripts/build-twin.mjs`（读 twin 仓库内 `sandbox/` 镜像，改完先同步镜像再拼版）
- 不动：封存手游仓库 `canyin-zhiying-diguo`（V23）；仓库根 `index.html`；成都公交 OSM 现状；底图纯离线全国图，不接高德；RUN-13 不在本批；68 店快进预算不放宽；玩家公司未上市（`st.ipo` 恒 null）
- 界面文案禁令：架构术语、系统实现解说、功能清单式副标题一律不得进游戏界面；本稿出现的界面文案只有两处既有文案（`共 N 家门店`、`名单暂时打不开，稍后再进来看`），均为游戏世界里的事，无新增文案

## 0. 总览：四项定案

| # | 项 | 根因（一句话） | 定案修法 | 主改文件 |
|---|---|---|---|---|
| 1 | 经营分析 `secMonthPL is not defined`（手机端 4 条 pageerror，mobile-verify 90/93） | `secMonthPL` / `secPLDisplay` / `secWan` 只在 `twin.html` 内联手写区，从未进 sandbox，且 `build-mobile.py` 的提取清单 `FN_NAMES` 没有这三个名字，v2.16 重提时未带入 | 补提闭包三函数：临时脚本法（`/tmp` 复制 `build-mobile.py`，源指 `twin-repo/twin.html`）重提，`FN_NAMES` 追加三名；**禁止直接跑原型原脚本** | `twin.html` 不动（定义已在）；`/tmp` 临时脚本；`twin-repo/mobile-sections.js`（生成物）→ 字节同步 `prototype/mobile-sections.js` |
| 2 | 门店表 8 行时右上角仍显示「共 0 家门店」 | `mountTable` 的 `onReady` 在 `new Tabulator(...)` 返回的同一同步节拍里调 `applyStoreFilter`，此时行尚未 active，`getDataCount('active')` 读到 0 并盖掉了 `:2441` 正确的 `list.length` 文案，此后无人再更新 | `onReady` 改包一层：订阅 Tabulator 6 的 `dataFiltered` 事件再调 `applyStoreFilter`；`applyStoreFilter` 内加守卫：无过滤条件且计数为 0 时不覆写已有文案 | `twin.html` `:2434-2456` 手工区（集成组改）→ 重提 `mobile-sections.js` 两份 |
| 3 | 桌面端首次进页签偶有 5 秒超时占位 | Tabulator 懒加载实测约 2.8–5.4 秒（CHANGELOG v2.17 已知问题，桌面端；手机端直引 vendor 不受影响），与 `mountTable` 的 5 秒超时贴身竞跑 | **调超时：5000 → 10000**（函数内 `var`，只改值不改行数）；**否决首挂自动重试** | `sandbox/hq.js:117` + `twin.html:2292` 手工同步 + 重提 `mobile-sections.js` |
| 4 | 原型 8896 无法跑 mobile-verify：`mobile-sections.js` 整文件解析失败 | 原型 `mobile-sections.js:412` `const _assetPromises` / `:446` `let _tableSeq` 与先加载的硬链接 `sandbox/hq.js`（`:81` / `:115`）重复声明，同一全局作用域内 `SyntaxError` | **不硬修原型旧文件**：twin-repo 重提后，把新 `mobile-sections.js` 字节拷贝同步到原型（两份 sandbox 模块已验证同源）；原型旧文件 v1.6 世代，不再用 `build-mobile.py` 原脚本重提 | `twin-repo/mobile-sections.js` → `prototype/mobile-sections.js`（拷贝） |

---

## 1. 经营分析缺口：`secMonthPL` / `secPLDisplay` / `secWan` 补提

### 1.1 核实结果（总协调员的前提全部属实，另有两处补正）

- `twin.html:2583` `function secMonthPL()`、`:2593` `function secPLDisplay(pl)`、`:2603` `function secWan(u)`，定义三处俱在；调用在 `twin.html:2612-2613`（`secAnalysis` 内）。
- `twin-repo/mobile-sections.js:919` `secAnalysis`（与 `twin.html` 的 `secAnalysis` 经函数级比对**逐字相同**），`:927` 调 `secMonthPL()`、`:928` 调 `secPLDisplay(_pl)`，另有 6 处调 `secWan(...)`——**三个定义全缺**。三函数在 `mobile-sections.js` 内 0 定义（`grep -n "function secMonthPL|function secPLDisplay|function secWan"` 无命中）。
- sandbox 内 `grep -rn "secMonthPL|secPLDisplay"`（排除 `node_modules`）**无命中**：定义从未进 sandbox 事实源。**补正一**：sandbox 里存在同口径的另一套名字——`suite.js:131` `suiteMonthPL()`、`:143` `suitePLDisplay(pl)`、`:155` `secAnalysis`（调 `suiteMonthPL` / `suitePLDisplay` / `suiteWan`）。逐行比对：`twin.html` 的 `secMonthPL` / `secPLDisplay` 与 `suite.js` 的 `suiteMonthPL` / `suitePLDisplay` 函数体逐字对应，仅函数名不同（`sec*` vs `suite*`）；`twin.html:2582` 注释自述「sandbox/suite.js suiteMonthPL/suitePLDisplay 同口径移植」。即：**定义在 twin.html 是 `suite*` 的改名移植，sandbox 事实源里只有 `suite*`，没有 `sec*`**。CHANGELOG v2.17 的说法「自 v1.8 起在 twin.html，v2.16 重提 mobile-sections.js 时未带入」属实，漏说的是「未带入」的原因在提取清单（见 1.3）。
- **补正二**：`secPLDisplay` 在 `twin.html` 有 2 处命中（`:2593` 定义、`:2613` 调用），`mobile-sections.js` 有 1 处（`:928` 调用）——与任务书一致；但缺口是**三个**函数不是两个：`secAnalysis` 先调 `secMonthPL` 抛错，修好它会接着在 `secPLDisplay` 抛错，再接着在 `secWan` 抛错。只补一个名字不够，必须整闭包补提。

### 1.2 完整依赖闭包（补提清单，缺一不可）

| 函数 | 位置 | 依赖 | 依赖是否已在手机端就位 |
|---|---|---|---|
| `secMonthPL()` | `twin.html:2583-2592` | `finMonthPL`（`sandbox/hq.js:382`）、`gameDate`（`sandbox/store.js:41`）、`SIM._taxYm`（`sandbox/sim.js`）、`gDay` | 是：`mobile.html` 先加载 `sandbox/store.js`、`:958 hq.js`、`:970 sim.js`，再加载 `mobile-sections.js:1003` |
| `secPLDisplay(pl)` | `twin.html:2593-2602` | `finPLDisplay`（`sandbox/hq.js:403`） | 是：同上，`hq.js` 先加载 |
| `secWan(u)` | `twin.html:2603` | 无（纯算术） | — |
| （调用方，已在） | `mobile-sections.js:919` `secAnalysis` | `setTabs` / `fmtDate` / `gDay` / `mountChart` / `BIZ` / `AXD` / `GAME_CASH` / `fmt` / `cityMarketTab` | 是：`cityMarketTab` 在 `sandbox/citypanel-render.js:211`（`mobile.html:973` 先加载）；其余来自 sheet 提取段或 sandbox |

结论：**补提清单 = 仅上述三函数**。`finMonthPL` / `finPLDisplay` / `gameDate` / `cityMarketTab` / `SIM._taxYm` 均已随 sandbox 模块加载，无需补提。不要把 `secAnalysis` 本体重提一遍之外的东西带进来（它与 twin.html 已逐字相同，见 §5.3 的 hunk 认领）。

### 1.3 修法：走 v2.15 临时脚本法，`FN_NAMES` 追加三名

1. 复制 `~/workspace/game-dev/ui-framework/prototype/build-mobile.py` 到 `/tmp/build-mobile-twinrepo.py`（原脚本不动，不污染原型）。
2. 改三处路径变量（v2.15 §2.3 定案）：源 `TWIN` = `~/workspace/twin-repo/twin.html`，输出 `OUT_SECTIONS` = `~/workspace/twin-repo/mobile-sections.js`、`OUT_HTML` = `~/workspace/twin-repo/mobile.html`。
3. **本批新增**：`FN_NAMES`（脚本 `:153-154`）追加 `'secMonthPL', 'secPLDisplay', 'secWan'`。追加位置不限（提取循环按名逐个 `extract_js_function`，顺序不影响行为；建议放在 `'secAnalysis'` 之后，保持调用方与依赖相邻可读）。
4. **禁止直接跑原型原脚本**：`build-mobile.py` 头部硬编码读 `prototype/twin.html`，该文件现为 **v1.6**，`grep -c secMonthPL` = 0——追加名字后直接跑会在 `extract_js_function` 抛 `function secMonthPL not found`，且即使不追加也会把 `mobile-sections.js` 倒退回 v1.6（v2.15 已明令禁止）。
5. **未记录的去重步骤（本次必须写进操作记录，见 §5.2）**：`twin.html` 的 sheet 提取段（`let sheetTable = null` `:2254` 起至 `/* ================= 门店管理 ================= */`）内含 `const _assetPromises = {};`（`:2256`）与 `let _tableSeq = 0;`（`git show 24cbce3:twin.html` 证实 v2.15 时已在 `:2290`），但 v2.15 / v2.16 两次重提的产物里都没有这两行声明（函数体照常引用这两个名字，靠先加载的 `sandbox/hq.js:81/:115` 提供）。可见 v2.15 / v2.16 的 `/tmp` 临时脚本里有**删两行顶层声明**的改动，但 v215-scope §2.3 没有写下来，且 `/tmp/build-mobile-twinrepo.py` 已不存在。本批重建临时脚本时必须显式做这一步（从 sheet 段文本中删除 `const _assetPromises = {};` 与 `let _tableSeq = 0;` 两行，或等价处理），否则重提产物会把重复声明带回 twin-repo，手机端 `mobile.html`（`hq.js:958` 在前、`mobile-sections.js:1003` 在后）将重演 §4 的解析失败。做完后用 §5.4 的组合解析校验把关。
6. **顺手修生成头注释**：`twin-repo/mobile-sections.js:3` 仍写「来源：ui-framework/prototype/twin.html」，自 v2.15 起已不属实。临时脚本头注释模板里把源路径改成 `twin-repo/twin.html`（只改注释模板，不改提取逻辑）。
7. `build-twin.mjs` 不用动：它没有 `suite.js` / `mobile-sections.js` / `sec*` 的 BLOCKS 条目（`twin.html:2583-2604` 的 `sec*` 定义区是集成组手写区，不在自动同步内）；本次 `twin.html` 本身不需要任何改动。

### 1.4 风险

- 低。提取是逐字函数提取（`extract_js_function` 带 JS 感知括号扫描），三函数不含反引号（`check_no_backtick` 可过）；三函数体在 twin.html 与 `suite*` 对照一致，无隐藏依赖（§1.2 已穷举）。
- 唯一风险是 §1.3 第 5 步的去重若漏做，会把 twin-repo 手机端也拖入解析失败——用 §5.4 的 `node --check` 组合校验拦截（重提后必跑，不过不合入）。

### 1.5 验收标准

- `grep -n "function secMonthPL|function secPLDisplay|function secWan" twin-repo/mobile-sections.js` 各 1 命中，且三函数体与 `twin.html:2583-2604` 逐字相同。
- `grep -n "const _assetPromises|let _tableSeq" twin-repo/mobile-sections.js` 0 命中（去重未漏）。
- `cat twin-repo/sandbox/hq.js twin-repo/mobile-sections.js | node --check` 通过（组合解析，见 §5.4）。
- mobile-verify（`tests/e2e/mobile-verify.mjs`，见 §5.4 端口说明）：经营分析 3 项（损益总览 / 成本中心 / 城市市场）全过，**零 pageerror**（v2.17 的 4 条 `secMonthPL is not defined` 消失）；其余 90 项不回归。

---

## 2. #stCount：门店表 8 行时右上角仍显示「共 0 家门店」

### 2.1 根因（已核实，与 CHANGELOG v2.17 已知问题一致）

调用链（`twin.html` 与 `twin-repo/mobile-sections.js` 的 `secStores` 经函数级比对**逐字相同**，行号分别为 `twin.html:2434-2456` / `mobile-sections.js:730-~800`）：

1. `:2441`（`mobile-sections.js:778`）先写正确文案：`$('#stCount').textContent = '共 ' + list.length + ' 家门店'`（8 家）。
2. `:2456` 调 `mountTable('#storeTbl', {...}, applyStoreFilter)`，把 `applyStoreFilter` 当 `onReady` 传进去。
3. `mountTable`（`sandbox/hq.js:116-150` / `twin.html:2291` / `mobile-sections.js:625`）：`ensureTabulator().then(() => { ...; sheetTable = new Tabulator(el, config); if (onReady) onReady(sheetTable, seq); })`——`onReady` 在 `new Tabulator(...)` 返回的**同一同步节拍**里立即执行。
4. 此时 Tabulator 6.7.1（两仓库 `vendor/tabulator.min.js` 同款）尚未完成建表：`data` 选项的行要走异步建表流程才进入 `rowManager.activeRows`；`getDataCount('active')` 即 `rowManager.getDataCount('active')`（minified 源码可查），此时读到 0。
5. `applyStoreFilter` `:2438`（`mobile-sections.js:775`）把文案覆写为「共 0 家门店」，随后**没有任何代码再更新它**（无事件订阅、无轮询），行本身渲染正常——于是出现「表 8 行、计数 0」。

不是数据问题（`list` 8 家正确），不是过滤问题（无过滤条件时也错），是**读计数的时机早于行 active**，且无后续纠正。

### 2.2 定案修法：`dataFiltered` 事件订阅 + 无过滤时不覆写（两个改动缺一不可）

改点只在 `secStores` 内，`twin.html` 手工区由集成组改，`sandbox/suite.js:81` 的 `secStores` 是**归档快照**（其 `secAnalysis` 注释自述「suite.js 是归档快照」，且它用的是同步 `new Tabulator`、无 `stCount`），**不动**。

**改动 A——`onReady` 改包一层（`twin.html:2456`，`mobile-sections.js` 对应行经重提同步）：**

```js
// 改前
}, applyStoreFilter);
// 改后
}, function (t) { t.on('dataFiltered', applyStoreFilter); applyStoreFilter(); });
```

- 依据：Tabulator 6.7.1 的 `dataFiltered` 是过滤完成后的外部事件（vendored 源码含 `subscribedExternal("dataFiltered")` + 派发，见核实记录），在过滤 pass 完成、行已 active 之后触发，此时 `getDataCount('active')` 一定新鲜。订阅一次后，每次用户在 `#stQ` / `#stCity` / `#stStatus` 输入触发 `applyStoreFilter` → `setFilter` → `dataFiltered` → 计数重写，全程自动纠正，不只修首屏。
- 不新增任何顶层或函数外绑定（v2.16 去重铁律：新增绑定一律函数内 `var`——此处根本不新增绑定，只用 Tabulator 自带事件系统）。

**改动 B——`applyStoreFilter` 内加守卫（`twin.html:2434-2439`）：**

```js
const applyStoreFilter = () => {
  if (!sheetTable) return;
  const q = $('#stQ').value.trim(), city = $('#stCity').value, st = $('#stStatus').value;
  sheetTable.setFilter(d => (!q || d.name.includes(q) || (d.mgr && d.mgr.includes(q))) && (!city || d.city === city) && (!st || (d.status || '营业中') === st));
  var _n = sheetTable.getDataCount('active');
  // 表还没建好时计数为 0：无过滤条件不覆写（保留 list.length 的初始值），等 dataFiltered 来纠正；
  // 有过滤条件时 0 是真实空结果，照写。
  if (_n === 0 && !q && !city && !st) return;
  $('#stCount').textContent = '共 ' + _n + ' 家门店';
};
```

- 依据：`onReady` 同步节拍里 `setFilter` 可以先调（Tabulator 接受建表前的过滤设置），只有计数读数是 stale 的。守卫只挡「无过滤的 0」，不挡「有过滤的真 0」（用户搜不到东西时仍应显示「共 0 家门店」）。`_n` 是函数内 `var`，合规。
- 两改动分工：A 是纠正机制（行 active 后必重写一次），B 是去闪烁（A 生效前的那个同步节拍里不把正确的 8 闪成 0）。只做 A 会闪一下 0；只做 B 则首屏靠运气（若 `dataFiltered` 不触发就一直是初始值——初始值碰巧正确，但过滤后的计数仍可能 stale）。两者都要。

**否决的备选：**

| 备选 | 否决理由 |
|---|---|
| `tableBuilt` 事件订阅 | `tableBuilt` 只在建表结束触发一次，不覆盖「`onReady` 里 `setFilter` 的过滤 pass 何时完成」；且后续每次敲过滤条件时 `setFilter` 的读数 stale 问题仍在，`tableBuilt` 不会再触发。`dataFiltered` 是唯一跟「计数所数的那个集合」同节拍的事件 |
| 防抖轮询守卫（定时读计数直到非 0） | 定时器 churn、仍有竞态窗口、要新增状态量；Tabulator 已有原生事件，不应再造轮子 |
| `getDataCount()` 不带 `'active'` 参数 | 同一时序问题，`rowManager` 里行一样还没进来 |
| 计数恒用 `list.length` | 破坏过滤语义：过滤后计数须是过滤后的行数，不是总数 |
| `setTimeout(..., 0)` 延后读数 | 把同步竞态换成 macrotask 竞态，Tabulator 建表时长不固定，仍可能读到 0 |

### 2.3 涉及文件与同步路径

- `twin.html:2434-2456`（`secStores`，手工区，集成组顺序编辑——同文件编辑不可并行，v1.9 教训）。
- 重提 `twin-repo/mobile-sections.js`（§1.3 的临时脚本法一次带出，本项不单独走一次提取）。
- 字节同步到 `prototype/mobile-sections.js`（§4.2）。
- `sandbox/hq.js` 不动（`mountTable` 本身无错，错在调用方读数时机）；`check-hq-talent.mjs` 不用改（`hq.js` 无改动）。

### 2.4 风险

- 低。`dataFiltered` 在 vendored Tabulator 6.7.1 中是正式外部事件；`applyStoreFilter` 是幂等的（同条件 `setFilter` + 计数重写），事件多触发一次无害。`onReady` 包一层后签名不变（仍收 `(sheetTable, seq)`，包函数只用第 1 参）。
- 注意：`dataFiltered` 回调里调 `applyStoreFilter` 会再次 `setFilter`——同条件重设过滤不会死循环（Tabulator 的过滤事件只在过滤 pass 完成时派发，重设同条件不形成递归触发；且 `applyStoreFilter` 内无计数以外的写操作）。验收时以实测为准（§2.5）。

### 2.5 验收标准

- 新鲜开局进门店管理：表 8 行，右上角即显示「共 8 家门店」，全程不闪「共 0 家门店」（人工 + 截图确认）。
- 过滤：在 `#stQ` 输入一个不存在的店名 → 「共 0 家门店」；清空 → 回到「共 8 家门店」；选城市过滤 → 计数等于该市行数（与表行数逐行核对）。
- mobile-verify 门店管理项全过，零 pageerror；桌面 `twin.html` 同款复核（`tests/e2e/twin-smoke.mjs` 不回归）。

---

## 3. mountTable 5 秒超时竞态

### 3.1 现状（已核实）

- `mountTable` 在 `sandbox/hq.js:116`（`var _LOAD_TIMEOUT_MS = 5000;` 在 `:117`，函数内 `var`）、`twin.html:2291`（`:2292` 同值，手工同步）、`twin-repo/mobile-sections.js:625`（`:626` 同值，重提产物）、原型 `mobile-sections.js:447`（旧版，无超时、无 `onFail`，见 §4）。
- CHANGELOG v2.17 已知问题（逐字）：「桌面端首次进页签偶有 5 秒超时占位——Tabulator 懒加载约 2.8–5.4 秒，与 `mountTable` 的 5 秒超时贴身竞跑，超时先到则表建不出来，重进页签即恢复（v2.16 既有，桌面端；手机端直引 vendor 不受影响）」。2.8–5.4 秒是 v2.17 的实测记载，本稿未独立复测（桌面懒加载走 `loadJsOnce('vendor/tabulator.min.js')`，耗时随环境抖动）。
- 失败路径已闭环（v2.16）：超时 → `_fail` 写失败占位「名单暂时打不开，稍后再进来看」+ 清 `_assetPromises` 失败缓存 + 调 `onFail`；重进页签重新 `mountTable` 即重试成功。

### 3.2 定案：调超时 5000 → 10000，否决首挂自动重试

**选 A（调超时），值 10000ms。依据：**

1. 实测最大值 5.4 秒，10 秒约 2 倍余量；懒加载是每会话一次性成本（`loadJsOnce` 缓存，后续挂载立即 resolve），10 秒上限只在首挂弱网时付出，不影响常态体验（常态仍是 2.8–5.4 秒建表，占位文案「正在打开部门名单…」已存在）。
2. 改动面最小：只改一个函数内 `var` 的值，**行数不变**——`check-hq-talent.mjs` 跳过区行号不用动（v2.16 §7.3 的 `N` 为 0），`build-twin.mjs` BLOCKS 不涉及（`hq.js` 不在 BLOCKS 内，走手工同步 + 防漂移校验）。
3. 10 秒后仍失败即属真正加载失败（断网 / vendor 缺失），此时失败占位 + 重进重试（v2.16 已建）才是正确语义；无限放宽超时只会把「坏了」伪装成「慢」。

**否决 B（首挂失败自动重试一次）。理由：**

1. 收益为零的等待：重试仍要再等一次 2.8–5.4 秒懒加载，总等待 ~8–10 秒，与 A 的上限相同，但用户中途会先看到失败占位再看到表（闪烁一次，占位文案「名单暂时打不开」是按「失败」写的，闪出来再收回是误导）。
2. 状态机变复杂：需新增 per-call 重试旗（函数内 `var` 可放，但要与 `seq` 竞态守卫、`_done`、`_timer` 三者交互：重试时旧 timer 已清、新 timer 要重建、迟到 resolve 不得串表），回归面大于收益；v2.16 的 T7/T8 用例（超时后成功挂载不串表、旧挂载失败不覆盖新表）都要重写。
3. 根因不在「没重试」：重进页签已经能重试（`_assetPromises` 已清理），缺的只是「一次加载的等待上限盖住实测耗时」。A 直接修根因。

### 3.3 涉及文件

| 文件 | 改动 |
|---|---|
| `sandbox/hq.js:117`（事实源） | `var _LOAD_TIMEOUT_MS = 5000;` → `var _LOAD_TIMEOUT_MS = 10000;` |
| `twin-repo/sandbox/hq.js:117`（镜像） | 同步同值（改完 sandbox 先同步镜像再拼版，AGENTS.md v2.8 教训） |
| `twin.html:2292`（手工区） | 同步同值（`hq.js` 不在 `build-twin.mjs` BLOCKS 内，集成组手工改；同文件编辑顺序执行） |
| `twin-repo/mobile-sections.js:626` | 随 §1.3 重提自动带出（sheet 段含 `mountTable`），不手改 |
| `prototype/mobile-sections.js` | 随 §4.2 字节同步带出 |
| `tests/unit/v216-depttbl.test.js`（T9 边界用例） | 边界值 4999/5000ms → 9999/10000ms（v2.16 T9 用 fake timer 断言精确到 1ms，改值必改测试）；其余 T5–T8 逻辑不变 |

### 3.4 风险

- 低。只改阈值常量；`_fail` / `onFail` / `seq` 守卫 / 缓存清理逻辑一字不动。残留风险：极端弱网下首挂仍可能超 10 秒失败——此时行为与 v2.16 一致（失败占位 + 重进重试），不是新故障。
- 注意：`mountChart` 不走 `mountTable`，无超时，不受影响。

### 3.5 验收标准

- 单元：`v216-depttbl` T9 新边界（9999ms 仍加载占位、10000ms 变失败占位）通过；T5–T8 全过；Vitest 全绿。
- 冒烟：桌面 `twin.html` 首次进总部总览 / 人才管理，弱网节流下表正常建成、不出失败占位；`check-hq-talent.mjs` 7 段全绿；`build-twin.mjs --check` 同步。

---

## 4. 原型 8896 无法跑 mobile-verify：`mobile-sections.js` 重复声明致整文件解析失败

### 4.1 根因（已复现，不是推测）

- 加载顺序（`prototype/mobile.html`）：`:941` `<script src="sandbox/hq.js">` → … → `:986` `<script src="mobile-sections.js">`。两文件同为顶层 classic script，共享同一全局作用域。
- `prototype/sandbox/hq.js` 与 `~/workspace/game-dev/sandbox/hq.js` 是**同一 inode 586636 的硬链接**（同一文件），内含 `const _assetPromises = {};`（`:81`）与 `let _tableSeq = 0;`（`:115`）。
- `prototype/mobile-sections.js`（v1.6 时代提取物，md5 `f4a1d6749052032c8cd507a4655cb588`，与 v215-scope 记载一致，2026-12-05 后未动过）内含同名顶层声明：`:412` `const _assetPromises = {};`、`:446` `let _tableSeq = 0;`，另有旧版 `mountTable`（`:447`，无超时、无 `onFail`）。
- 复现（本稿实测）：`node --check prototype/mobile-sections.js` **单独通过**（文件自身无语法错）；`cat sandbox/hq.js prototype/mobile-sections.js | node --check` 失败：`SyntaxError: Identifier '_assetPromises' has already been declared`（组合行 `:1563` = 原型文件 `:412`）。浏览器里等价：`hq.js` 先解析成功，`mobile-sections.js` 解析即抛错，**整个文件不执行**——`secStores` / `secAnalysis` / `secHQ` 等全部未定义，mobile-verify 在导航第一步即失败。
- 8896 端口说明：`test-all.sh` 用 `rangeserver.mjs` 把 `ui-framework/prototype` 起在 **8896**（8897 是 pmtiles）；`tests/e2e/mobile-verify.mjs` 默认 `URL = http://127.0.0.1:8896/mobile.html`（可用 `MOBILE_URL` 覆盖；头注释称测原型用 8898）。即：test-all.sh 起好的 8896 默认就是原型，mobile-verify 默认地址撞上原型坏文件，故「原型 8896 无法跑」。
- 对照：`twin-repo/mobile-sections.js`（md5 `91c9a00d46a6a81a95405fe62bb07125`，196,840 字节）**没有**这两行声明（函数体照常用 `_assetPromises` / `_tableSeq`，靠先加载的 `sandbox/hq.js:81/:115` 提供），`node --check` 单独通过，`cat twin-repo/sandbox/hq.js twin-repo/mobile-sections.js | node --check` **通过**。故 twin-repo 的手机端不受此问题影响（它的故障只是 §1 的缺口，不是解析失败）。

### 4.2 定案修法：字节拷贝同步，不硬修原型旧文件

**做：twin-repo 重提完成后，把 `twin-repo/mobile-sections.js` 原样拷贝到 `prototype/mobile-sections.js`（覆盖 v1.6 旧文件）。**

- 可行性已验证：① 原型 `sandbox/` 是 `game-dev/sandbox` 的硬链接镜像（`hq.js` 同 inode；`diff -rq` 两目录仅差原型独有的 `*-DESIGN.md` 文档，JS 事实源无差异）；`twin-repo/sandbox/hq.js` 与事实源字节相同（`diff -q` 通过）、`suite.js` 亦相同——即两份 `mobile-sections.js` 面对的 sandbox 模块是同一套，新文件在原型里依赖的函数（`finMonthPL`、`cityMarketTab` 等）全部就位；② 两份 `mobile.html` 的 script 数量同为 53，加载顺序同为 sandbox 模块在前、`mobile-sections.js` 在后（原型 `:941 hq.js` → `:986 mobile-sections.js`；twin-repo `:958 hq.js` → `:1003 mobile-sections.js`）。
- 拷贝后原型文件即无顶层重复声明（§4.1 对照已证），mobile-verify 可跑。

**不做（否决）：**

| 备选 | 否决理由 |
|---|---|
| 直接跑原型 `build-mobile.py` 重提 | 它硬编码读 v1.6 `prototype/twin.html`（`secMonthPL` 0 命中），跑了会把文件倒退回 v1.6 世代，且新提的 sheet 段会**重新带入**两行重复声明（§1.3 第 5 步），修完等于没修 |
| 手改原型旧文件，删 `:412` / `:446` 两行声明 | 删声明后文件内 `loadCssOnce` / `mountTable` 等仍引用这两个名字，靠 `hq.js` 提供——语义上可行，但原型文件是「生成物」（头注释写明勿手改），手改会在下次生成时被覆盖，且旧文件其余内容全是 v1.6 快照（旧版 `mountTable` 无超时、旧版 `secHQ` 等），只删两行是裱糊，v2.16/v2.17 的累积改动仍缺 |
| 从原型 `mobile.html` 里去掉 `sandbox/hq.js` | `hq.js` 是事实源（`secHQ` / `deptWorkbench` / `finMonthPL` 等），去不掉；且 `mobile-sections.js` 头注释明确写着它覆盖 sandbox 旧版、「后加载者胜」，去掉 `hq.js` 等于去掉被覆盖的底座 |
| 给两行声明加 `typeof` 守卫 / 改名 | 顶层 `const`/`let` 重复声明是解析期错误，运行时守卫够不着；改名则文件内几十处引用全要改，等于重写生成逻辑 |

### 4.3 风险评估（诚实写明）

- **主风险：原型 `mobile.html` 的 body 壳是 v1.6 世代。** 新 `mobile-sections.js` 的提取段来自 v2.17 `twin.html`；若其中某段 JS 触及 v1.6 之后新增的 DOM id（body 壳由 `build-mobile.py` 从源 twin.html 的 `<div id="twin">` 段提取，原型 `mobile.html` 的壳仍是 v1.6 的），对应调用会在运行时失败——**不是解析失败**（文件能解析、能执行），是功能点失败。缓解：拷贝后立即在原型上跑 mobile-verify 全量（§4.4），逐项 triage；凡根因为「缺 v1.6 之后新增的 DOM id」，定性为 mobile.html 壳缺口，修法是把 `/tmp` 临时脚本的 `OUT_HTML` 指向原型再生成一次 `mobile.html`（与 `mobile-sections.js` 同源同次），**不动** `mobile-sections.js` 手工改。
- **次风险：跨端存档基线。** mobile-verify 的 `TWIN_URL` 取 `mobile.html` 同源的 `twin.html`；8896 服原型时它是 **v1.6** `twin.html`，跨端读写用例可能因电脑端版本过旧而失败——这是原型 `twin.html` 滞后（v1.9 教训：它是冒烟基线，覆盖它须父级另定，v215-scope §2.3 B 否决理由同款）带来的既有限制，不是本批修法引入的。验收时把「跨端用例」与「手机端本体用例」分开计分（见 §4.4）。
- 若拷贝后 mobile-verify 在原型上出现**解析期以外**的大面积失败、且逐项 triage 指向 body 壳代差过大，则回退方案是：原型 `mobile-sections.js` 恢复 v1.6 旧文件，mobile-verify 只跑 twin-repo（8896 改服 twin-repo，或 `MOBILE_URL` 指过去），原型手机端验证留待后续（`prototype/twin.html` 刷新时再议）。**不要**为救原型去手改新文件——手改生成物是 v2.14 吃过的亏（§5.1）。

### 4.4 验收标准

- `cat prototype/sandbox/hq.js prototype/mobile-sections.js | node --check` 通过；拷贝前后 md5 记录在案（旧 `f4a1d674…` → 新值与 twin-repo 一致 `91c9a00d…` 或重提后的新 md5）。
- 8896（原型）跑 `tests/e2e/mobile-verify.mjs`：解析失败消失，手机端本体用例（导航 / 门店 / 经营分析 / 总部 / 供应链 / 人才 / 营销 / 发展 / 设置）按 v2.17 twin-repo 的 90/93 基线计分——经营分析 3 项须由 0 变过（§1.5），其余不低于基线；跨端存档用例若因电脑端 v1.6 基线失败，单独列出、不计入手机端本体得分。
- `node --check` 单独 + 组合双过（§5.4）。

---

## 5. 重提路径总纲（四项共用一次提取）

### 5.1 原则

- `mobile-sections.js` 是**生成物，不是事实源**：手改它会在下次生成时被覆盖；v2.14 的 sandbox 修复因未重提至今未进手机端（v215-scope §2.1）。本批四项里凡落到 `mobile-sections.js` 的改动（§1 补提、§2 计数、§3 超时、§4 拷贝）**全部走重提 + 拷贝，不手改该文件**。唯一的既往手改例外是 v2.17 的版本号字串（`mobile-sections.js:1804` 硬编码 `v2.17`，单点验证通过）——那是绕过重提的权宜之计，本批重提后版本号随 `twin.html` 设置页自动升到 v2.18，不再手改。
- `twin.html` 的 `sec*` 定义区（`:2583-2604`）与 `secStores`（`:2434-2456`）是集成组手写区，不在 `build-twin.mjs` BLOCKS 内（脚本共 109 行，BLOCKS 无 `suite.js` / `mobile-sections.js` 条目）；`hq.js` / `talent.js` 同样不在 BLOCKS 内，走手工同步 + `node scripts/check-hq-talent.mjs` 防漂移校验。**改完 sandbox 先同步 twin-repo/sandbox 镜像再拼版**（AGENTS.md v2.8 教训：`build-twin.mjs` 读镜像，改完不同步会静默报「已是最新」）。

### 5.2 操作顺序（开发组按此执行，顺序不可乱）

1. `sandbox/hq.js:117` 超时 5000 → 10000（§3）；同步 `twin-repo/sandbox/hq.js` 镜像。
2. `twin.html:2292` 超时手工同步同值（集成组，顺序编辑）；跑 `node scripts/check-hq-talent.mjs` 全绿（行数不变，脚本不用改）。
3. `twin.html:2434-2456` `secStores` 两改动（§2.2 A + B，集成组，顺序编辑）。
4. 重建 `/tmp/build-mobile-twinrepo.py`（复制原型脚本；改 `TWIN` / `OUT_SECTIONS` / `OUT_HTML` 三处路径变量指 twin-repo；`FN_NAMES` 追加 `secMonthPL` / `secPLDisplay` / `secWan`；**删 sheet 段内 `const _assetPromises = {};` 与 `let _tableSeq = 0;` 两行**；头注释模板源路径改 `twin-repo/twin.html`）。**本次须把这份临时脚本的完整改动点写进开发记录**——v2.15 / v2.16 的版本已丢失，去重步骤无据可查是本次侦察发现的流程缺口。
5. 跑临时脚本，输出 `twin-repo/mobile-sections.js` + `twin-repo/mobile.html`，记字节数与 md5。
6. `diff` 旧 `mobile-sections.js` 与新文件，**逐 hunk 认领**（v2.15 §2.4 规则）：预期 hunk 清单见 §5.3；凡「说不清」的 hunk = 停下复核，不得合入。
7. 字节拷贝新 `mobile-sections.js` → `prototype/mobile-sections.js`（§4.2）；原型 `mobile.html` 本批不动（除非 §4.3 主风险触发）。
8. 版本字串升 v2.18（事实源 `save.js` 常量 + `twin.html` 设置页 + `TWIN_GAME_VERSION` + 保存 toast，四处一致；`mobile-sections.js:1804` 的版本字串随重提自动带出，不再手改）；CHANGELOG 顶部加 `## v2.18 - 2026-12-12`，四项各记根因与修法，已知问题删 §1/§2/§3 三条（§4 不是已知问题，是流程项，记入验证说明）。

### 5.3 重提 diff 预期 hunk 清单（认领用，多一个少一个都要说明）

| hunk | 来源 |
|---|---|
| 新增 `secMonthPL` / `secPLDisplay` / `secWan` 三函数（§1） | 本批 §1 |
| `mountTable` 内 `_LOAD_TIMEOUT_MS` 5000 → 10000（§3） | 本批 §3 |
| `mountTable` `.then` 守卫统一：`!document.body.contains(el)` → `!(document.body && document.body.contains(el))` | **v2.17 漂移**：`twin.html:2291` 起已统一，`mobile-sections.js:625` 起仍是旧写法（v2.17 未重提，只手改了版本号）——本次重提自动带入，不算本批改动，要单独注明 |
| `secStores` 的 `onReady` 包一层 + `applyStoreFilter` 守卫（§2） | 本批 §2 |
| 设置页版本字串 `v2.17` → `v2.18`（`:1804` 附近） | 本批版本升版 |
| 头注释源路径 `prototype/twin.html` → `twin-repo/twin.html` | 本批 §1.3 第 6 步 |
| 其余 hunk | 须逐条对应到 v2.16 重提以来 `twin.html` 的已知改动（v2.17 的 `.then` 守卫统一、员工档案真实渲染、人才 KPI 文案、条件二次启动等）；对应不上的 = 停下复核 |

### 5.4 校验门（缺一不可）

- `node --check`：新 `twin-repo/mobile-sections.js` 单独 + `cat twin-repo/sandbox/hq.js twin-repo/mobile-sections.js | node --check` 组合，双过；原型拷贝后同款双过（`prototype/sandbox/hq.js` 是硬链接，等价）。
- `grep -n "const _assetPromises|let _tableSeq" twin-repo/mobile-sections.js prototype/mobile-sections.js` 均为 0 命中。
- `grep -n "function secMonthPL|function secPLDisplay|function secWan" twin-repo/mobile-sections.js prototype/mobile-sections.js` 各 1 命中。
- `node scripts/check-hq-talent.mjs` 7 段全绿；`node scripts/build-twin.mjs --check` 同步。
- Vitest 全绿（含 T9 新边界）；`test-all.sh` 冒烟 15/15（跑原型 `twin.html`，与手机端无关项不回归）。
- mobile-verify 两处跑：twin-repo（8896 改服 twin-repo，或 `MOBILE_URL` 指向 twin-repo 服务端口）与原型（8896 默认，test-all.sh 起好的服务），分别计分（§4.4）。

---

## 6. 不动项与文案禁令（重申）

- 成都公交 OSM 现状（30 条线，稀）不动；底图纯离线全国图，不接高德；RUN-13 不在本批；68 店快进预算不放宽；玩家公司未上市。
- 本批不引入任何新界面文案；沿用的两处既有文案「共 N 家门店」「名单暂时打不开，稍后再进来看」均为游戏世界里的事，符合禁令。`secMonthPL` 等函数名、注释里的「总账」「口径」只出现在代码与设计稿里，不进界面。
- `sandbox/suite.js`（归档快照）不动；`canyin-zhiying-diguo`（V23 封存）不动；仓库根 `index.html` 不动。

---

## 7. 验收总表

| 检查 | 通过标准 |
|---|---|
| §1 补提 | 三函数在两份 `mobile-sections.js` 各 1 定义，与 `twin.html:2583-2604` 逐字同；去重 0 命中；组合 `node --check` 双过 |
| §1 经营分析 | mobile-verify 经营分析 3 项全过，零 pageerror |
| §2 计数 | 新鲜开局门店表 8 行、右上角「共 8 家门店」不闪 0；过滤计数与表行数一致 |
| §3 超时 | T9 新边界通过；弱网首挂建表成功，无失败占位 |
| §4 原型 | 8896 原型 mobile-verify 可跑（解析失败消失）；本体用例不低于 v2.17 twin-repo 基线 90/93，经营分析 3 项由 0 变过 |
| 回归 | Vitest 全绿；`check-hq-talent` 7 段全绿；`build-twin.mjs --check` 同步；test-all.sh 冒烟 15/15；四方版本字串全为 v2.18 |

---

## 附录：核实命令记录（本稿事实的来源，可复跑）

- `grep -rn "function secMonthPL|function secPLDisplay" game-dev/sandbox`（排除 node_modules）→ 无命中；`twin.html:2583/:2593/:2603` 三定义俱在；`mobile-sections.js` 三定义 0 命中、调用 `:927/:928` + `secWan` 6 处。
- 函数级比对（Python 括号扫描提取）：`secStores` / `secAnalysis` 在 `twin.html` 与 `twin-repo/mobile-sections.js` 间逐字相同；`secMonthPL` / `secPLDisplay` / `secWan` 在后者中缺失；`mountTable` 仅 `.then` 守卫一行不同（v2.17 未同步）。
- `grep -c secMonthPL prototype/twin.html` = 0（v1.6 无此函数）；`build-mobile.py:153` `FN_NAMES` 无三名。
- `cat sandbox/hq.js prototype/mobile-sections.js | node --check` → `SyntaxError: Identifier '_assetPromises' has already been declared`（组合行 1563 = 原型文件 :412）；同款组合对 twin-repo 文件通过；两文件单独 `node --check` 均通过。
- 硬链接：`prototype/sandbox/hq.js` 与 `game-dev/sandbox/hq.js` 同 inode 586636；`twin-repo/sandbox/hq.js` 另 inode 565855，`diff -q` 内容相同；`suite.js` 两仓库相同。
- `git show 24cbce3:twin.html`（v2.15）：`const _assetPromises` 已在 `:2256`、`let _tableSeq` 在 `:2290`；同 commit 的 `mobile-sections.js` 无这两行声明——去重步骤存在但未记入文档，`/tmp/build-mobile-twinrepo.py` 已不存在。
- Tabulator 6.7.1（两仓库 vendor 同款）：`getDataCount(e){return this.rowManager.getDataCount(e)}`；事件名出现次数：`tableBuilt` 8、`dataLoaded` 3、`dataFiltered` 2（含 `subscribedExternal("dataFiltered")` 派发）。
- md5：`twin.html d06efd4938cd0750e1d6e4c9b4bc0f1c`（与线上 v2.17 一致）；`twin-repo/mobile-sections.js 91c9a00d46a6a81a95405fe62bb07125`；`prototype/mobile-sections.js f4a1d6749052032c8cd507a4655cb588`（与 v215-scope 记载的 v1.6 文件一致）。
- CHANGELOG v2.17（`twin-repo/CHANGELOG.md:8-10`）：4 条 `secMonthPL is not defined` pageerror、mobile-verify 90/93、#stCount 根因、5 秒超时 2.8–5.4 秒（桌面端）均有逐字记载，本稿根因与之一致。
