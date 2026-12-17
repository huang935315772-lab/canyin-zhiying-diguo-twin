# twin v2.16 定案规格：#deptTbl 加载中点击有反馈 + 公共记录公示期满自动流转 + 版本字串升版

> 系统组（侦察）出具。开发组按此规格施工，不自行改口径。
> 基线：v2.15 已上线（commit `24cbce3`，线上 md5 `fcaee140510176683bb43639abf86281`）。
> 事实源唯一来源：`~/workspace/game-dev/sandbox/`；镜像 `~/workspace/twin-repo/sandbox/`。
> 本文档行号无特别说明均为 **v2.15 基线实测行号**（2026-12-12 本轮实测，非沿用旧文档的旧号）。
> 只做侦察与规格，不改任何源码。
> 不改数值口径与存档格式：`TWIN_SAVE_FORMAT` 仍为 1；`CREDIT_PARAMS` 全表不动；`st.ipo` 恒 null（本批无影响）；成都公交、底图、RUN-13 不在本批。

---

## 0. 结论先行（给开发组的定案）

| # | 项 | 定案（一句话） | 主改文件 |
|---|---|---|---|
| 1 | #deptTbl 加载中点击 | **不做坐标缓冲重放**（见 §1.4 否决理由）；组合修法 = 加载占位（可见状态）+ 加载中点击即时 toast 反馈 + `mountTable` 5 秒超时/失败占位与失败清理；`talent.js` `#empTbl` **不修缓冲**，只加同款加载占位 | `hq.js`、`talent.js` + 新测试文件 |
| 2 | 公共记录公示期满流转 | 新增 `creditExpirePublic(st, day)`：到期日当天（`day >= publicUntil`）执行；**已履行 → `已履行`**（撤下公示，写 1 笔 ledger）；**未履行 → status 不变**，但梯度与公示读数到期自动剔除，公共记录页另设「公示期满 · 待履行」区；`修复审核中` 不动；诉讼 tier 判定不动 | `credit/credit.js` + 新测试文件 + 2 处既有测试改写 |
| 3 | 版本字串 | `save.js` 3 处 + `save.test.js` 6 处 + `v25-reg-batch.test.js` 6 处 + `workbench-deeplink-v213.test.js` 2 处 → `v2.16`；`twin.html` 设置页 `<b>v2.15</b>`（`:13335`，锚点定位）手工改；`CHANGELOG.md` 顶部加 `## v2.16 - 2026-12-12`，删 2 条已知问题 | 见 §6 |
| 4 | 集成 | `credit.js` / `save.js` 走 `build-twin.mjs` BLOCKS 自动同步；`hq.js` / `talent.js` 不在 BLOCKS 内，twin 散落段手工同步 + `check-hq-talent.mjs` 全绿（**校验脚本须同步改跳过区行号**，见 §7.3）；`mobile-sections.js` 是否本批重提由父级定 | 见 §7 |

---

## 1. #deptTbl 加载中点击（hq.js / talent.js）

### 1.1 实测：现状代码与行号勘误

| 位置 | 代码（实测） | 行号 |
|---|---|---|
| `mountTable` 定义 | `function mountTable(sel, config, onReady) {`，`const seq = ++_tableSeq;`，`ensureTabulator().then(() => { if (seq !== _tableSeq \|\| !document.body.contains(el)) return; … sheetTable = new Tabulator(el, config); if (onReady) onReady(sheetTable); }).catch(() => {});` | `hq.js:115-126` |
| `secHQ` 定义 / 清零行 | `function secHQ(B, tab) {` / `if (tab === '总部总览') curDept = null;` | `hq.js:128` / `:130` |
| 总览 innerHTML | `B.innerHTML = '…<div id="deptTbl"></div>';`（空 div，无占位、无高度） | `hq.js:138-139` |
| 总览 `mountTable` 调用 | `mountTable('#deptTbl', { data: DEPTS, layout: 'fitColumns', height: 428, columns: […14 行…] });`（无 `onReady`、无失败回调） | `hq.js:140-153` |
| 行点击处理器 | `B.querySelector('#deptTbl').addEventListener('click', e => { const rowEl = e.target.closest('.tabulator-row'); if (!rowEl \|\| !sheetTable) return; const rc = sheetTable.getRow(rowEl); if (rc) { curDept = rc.getData(); deptWorkbench(B, curDept, 0); } });` | `hq.js:154-159` |
| `ensureTabulator` | `if (typeof Tabulator !== 'undefined') return Promise.resolve(); return Promise.all([loadCssOnce('vendor/tabulator.min.css'), loadJsOnce('vendor/tabulator.min.js')]);`（`loadCssOnce` 失败也 resolve，`loadJsOnce` 失败 reject） | `hq.js:99-102` |
| `sheetTable` 声明 | `let sheetTable = null, sheetCharts = [], …` | `suite.js:47` |

**行号勘误（任务书前提修正，开发组按此理解故障）：** 任务书称「`mountTable` 后立即绑 click 处理器，加载完成前的点击被静默丢弃」。逐行核实后，`:156` 的 `if (!rowEl || !sheetTable) return;` 在加载完成前**几乎不可达**：`#deptTbl` 在 `:139` 是空 div、高度为 0（Tabulator CSS 随 JS 一起后加载），没有可点击面积，用户点不到它；真正故障是**加载完成前总览里是一片空白，无任何可见状态、无反馈**，用户对着空白点按分不清「还没出来」还是「坏了」。本版修的就是这个，不虚构一次「被丢弃的有效点击」。`:156` 分支本身保留（见 §1.5）。

**另核实：** `suite.js:88`（`#storeTbl`）、`:238`（`#supTbl`）、`:266`（`#empTbl` 旧版）三处是同步 `new Tabulator(...)`，不走 `mountTable`，构造时即假定 Tabulator 已加载，无异步窗口，**不在本批改动范围**。

### 1.2 定案总纲

组合修法（三件套，缺一不可），**不做点击缓冲/重放**：

1. **加载占位**：`secHQ` 总览分支 `:139` 的 `#deptTbl` 内预置加载文案（§1.5），表未建好前用户看得见「正在打开」，且占位给了 `#deptTbl` 可点击面积。
2. **加载中点击即时反馈**：`sheetTable` 为空时的点击当场 toast（§1.5 文案定死），不静默、不猜测用户想点哪一行。
3. **超时/失败兜底**：`mountTable` 加 5 秒超时；超时或加载失败时写失败占位、清失败的 `_assetPromises` 缓存以便重进重试、调 `onFail`（§1.5）。

### 1.3 否决：坐标缓冲重放（不做，理由定死）

任务书三选一中的「点击缓冲（加载后重放）」**否决**，四条理由，开发组不得自行改回：

1. **加载前没有行对象可调**：`#deptTbl` 加载前是空 div，行不存在；「行对象直调」无对象可调。
2. **坐标重放会系统性开错部门**：占位只有约 50px 高（`padding:18px` 上下 + 一行字），加载前用户只能点到这 50px 条带；建表后同一坐标落在表头 + 第 1 行（CEO 办公室）区域。重放等于「用户随便一点就打开 CEO 办公室」，误开比无反馈更坏。
3. **坐标不稳定**：点击与建表之间用户可能滚动页面，`elementFromPoint(x, y)` 的落点随滚动漂移；校验滚动量、做防抖、限时等补丁只会把简单问题复杂化。
4. **收益为零**：Tabulator 本地 vendor 加载通常 < 1 秒；用户看到占位 + toast 后再点一次即达目标行。重放省一次点击，代价是误开风险与一整套缓冲状态机。

**未来选项（本版不做）：** 若父级坚持「加载前点一下也要打开对应部门」，唯一诚实做法是同步渲染一份纯 HTML 部门列表、建表后再升级为 Tabulator（双渲染），须另立版本做，不在本版偷换。

### 1.4 判定条件（定死）

| 条件 | 行为 |
|---|---|
| `sheetTable` 已建好，且点击落在 `.tabulator-row` 上 | 现行行为不变：`curDept = rc.getData(); deptWorkbench(B, curDept, 0);`（`:158`） |
| `sheetTable` 已建好，点击落在表头/空隙（`closest('.tabulator-row')` 为空） | 静默 return（现行 `:156` 语义不变；表头点击是 Tabulator 排序，**不得** toast） |
| `sheetTable` 为空（加载中），且本次挂载未失败 | toast `稍等一下，正在打开`（9 字），不打开任何部门，不记缓冲 |
| `sheetTable` 为空，且本次挂载已失败/超时 | toast `部门名单打不开，稍后再试`（12 字），不打开任何部门 |
| `mountTable` 的 `ensureTabulator()` 在 5000ms 内未决议 | 按失败处理（§1.5 超时分支） |
| `mountTable` 的 `ensureTabulator()` reject | 按失败处理（§1.5 catch 分支，与超时同一失败体） |
| 超时/失败回调触发时 `seq !== _tableSeq`（已有更新的挂载在途） | 静默 return：旧挂载的失败不得覆盖新表、不得写失败占位、不得调 `onFail` |
| 超时/失败回调触发时 `el` 已不在 `document` 内（用户已切走） | 静默 return，不写占位、不 toast |

### 1.5 实施清单（逐项定死）

**（a）`mountTable`（`hq.js:116-126`，helpers 块，`check-hq-talent.mjs` 段 1 比对区内）：**

- 签名改为 `function mountTable(sel, config, onReady, onFail) {`（第 4 参可选；现有 2 处调用点见下）。
- 函数内首行加局部量 `var _LOAD_TIMEOUT_MS = 5000;`——**必须是函数内 `var`，禁止新增顶层 `let`/`const`**（`mobile-sections.js` 去重陷阱：v2.15 已踩过顶层 `const _assetPromises` / `let _tableSeq` 重复声明致手机端解析失败；本版任何新增绑定一律函数内 `var`）。
- `.then` 内 `new Tabulator(el, config)` 之前加 1 行 `el.innerHTML = '';`（清掉加载占位/失败占位，不依赖 Tabulator 内部是否清空）。
- `onReady` 调用改为 `onReady(sheetTable, seq);`（第 2 参为本次挂载的 `seq`；现有调用方传 1 参函数时多余实参被忽略，兼容）。
- 新增超时 timer：`var _done = false;` + `var _timer = setTimeout(…, _LOAD_TIMEOUT_MS);`。timer 回调与 `.then` / `.catch` 三方互斥（首个执行的置 `_done = true` 并 `clearTimeout(_timer)`，其余直接 return）。
- 超时与 catch 共用同一失败体（写在函数内局部函数 `var _fail = function () { … };`，两处只调 `_fail()`，不得复制两份）：
  1. `if (_done || seq !== _tableSeq || !document.body.contains(el)) return;`
  2. `_done = true; clearTimeout(_timer);`
  3. 清失败缓存：`try { delete _assetPromises['vendor/tabulator.min.js']; } catch (e) {}` 与 `delete _assetPromises['vendor/tabulator.min.css'];`（键名与 `:101` 逐字一致；`loadJsOnce` 缓存的是 rejected promise，不删则重进总览仍立即失败；`loadCssOnce` 失败缓存的是已 resolve 的 promise，删了重加一个 link 元素，无害）。
  4. 写失败占位：`el.innerHTML = '<div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">名单暂时打不开，稍后再进来看</div>';`（通用文案，`#empTbl` 共用，不得写「部门名单」）。
  5. `if (onFail) onFail(el, seq);`
- `seq` 竞态守卫 `:121` 原样保留（`if (seq !== _tableSeq || !document.body.contains(el)) return;`），超时/失败体另加同样的守卫（§1.4 表格行 7–8）。**缓冲不得串到新表**：本版无缓冲变量，串表问题不存在；`onReady(sheetTable, seq)` 的第 2 参是给调用方核对用的，不做跨调用共享状态。

**（b）`secHQ` 总览分支（`hq.js:138-159`，段 2 比对区内）：**

- `:139` innerHTML 改为：`'…<div id="deptTbl"><div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">正在打开部门名单…</div></div>'`（只改 `#deptTbl` 这一段，其余 miniCard 不动）。
- 总览分支顶部（`:137` 附近，`setTabs` 之后）加 1 行：`var _deptTblFailed = false;`（函数内 `var`，每次重进总览即重置；`onFail` 闭包与 click 处理器闭包共享它）。
- `:140` 的 `mountTable` 调用追加第 4 参：`, function (el, seq) { _deptTblFailed = true; }`（只置旗，不写占位——占位已由 `mountTable` 失败体写；不传 `onReady`）。
- `:154-159` 处理器改写为：
  ```js
  B.querySelector('#deptTbl').addEventListener('click', e => {
    if (!sheetTable) {
      if (typeof toastMsg === 'function') toastMsg(_deptTblFailed ? '部门名单打不开，稍后再试' : '稍等一下，正在打开');
      return;
    }
    const rowEl = e.target.closest('.tabulator-row');
    if (!rowEl) return;
    const rc = sheetTable.getRow(rowEl);
    if (rc) { curDept = rc.getData(); deptWorkbench(B, curDept, 0); }
  });
  ```
  文案核对：`稍等一下，正在打开` = 9 字；`部门名单打不开，稍后再试` = 12 字（含标点）。两句均为游戏世界里的说法（部门名单、打开），无架构术语。`toastMsg` 不存在时静默（`typeof` 守卫，单文件测试环境）。
- `secHQ:130` 清零行、`:131-134` 页签分支、`deptWorkbench` 调用一律不动。

**（c）`talent.js` `#empTbl`（定案：不修缓冲/重放，只加加载占位）：**

- 实测同款问题存在：`talent.js:191-200` 处理器 `if (rowEl && sheetTable && typeof openProfile === 'function') { … }`，加载完成前 `rowEl` 与 `sheetTable` 双空 → 静默无操作；`talent.js:175` 的 `mountTable('#empTbl', …)` 与 `hq.js` 共用同一异步窗口。
- **不修缓冲/重放，四条理由：**
  1. 主入口不是行点击：姓名 `[data-prof]` span 与 `[data-ea]` 加薪/调岗/离职按钮只在 Tabulator 渲染后才存在于 DOM，加载前无可点目标；行点击只是姓名点击的兜底，两者都调 `openProfile`（`:194-198`）。
  2. 分页歧义：`#empTbl` 开 `pagination: true, paginationSize: 15`（`:175`），同一坐标在不同页对应不同员工，坐标重放会开错人；`#deptTbl` 无分页、14 行固定，无此风险（即便如此本版也否决了坐标重放，见 §1.3）。
  3. 高频重挂载：`build()`（`:172-188`）在每次搜索输入/部门切换时调 `mountTable`，`_tableSeq` 每次递增；缓冲须逐字绑定 `seq`，搜索框每敲一字就作废一次，收益为零。
  4. 入口可替代性不同：`#empTbl` 行点击的唯一后果是开档案（姓名点击可替代）；`#deptTbl` 行点击是进部门工作台的唯一入口（总部总览无其他入口）。
- **只做 1 处**：`talent.js:171` 的 `<div id="empTbl"></div>` 改为含占位：`<div id="empTbl"><div style="padding:18px 12px;color:var(--mut);font-size:12.5px;font-weight:700">正在打开员工名单…</div></div>`。`build()` 内**不**重写占位（搜索重建时保留旧表直至新表就绪，现行行为不变）；`#empTbl` 的 `mountTable` 调用不传 `onFail`（无 pending 可清）、处理器 `:191-207` 一字不动；`mountTable` 级的超时/失败占位（§1.5(a) 第 4 项）对 `#empTbl` 自动生效。
- 若后续 `#empTbl` 去掉分页或搜索加防抖，再议缓冲；本版不留口子。

### 1.6 文案清单（本节全部定死，游戏世界里的说法）

| 位置 | 文案（逐字） | 说明 |
|---|---|---|
| `#deptTbl` 加载占位 | `正在打开部门名单…` | `secHQ :139` 内联 |
| `#empTbl` 加载占位 | `正在打开员工名单…` | `talent.js:171` 内联 |
| `mountTable` 失败占位（两表共用） | `名单暂时打不开，稍后再进来看` | `mountTable` 失败体内联 |
| 加载中点击 toast | `稍等一下，正在打开`（9 字） | `secHQ` 处理器 |
| 加载失败后点击 toast | `部门名单打不开，稍后再试`（12 字） | `secHQ` 处理器 |
| 加载成功 | 无 toast（14 行出现即是反馈） | — |
| 建表后表头/空隙点击 | 无 toast（现行语义） | — |

---

## 2. 公共记录公示期满自动流转（credit/credit.js）

### 2.1 实测：现状代码、设计口径与已知问题原文

| 位置 | 内容（实测） |
|---|---|
| 公示期表 | `CREDIT_PARAMS.publicityDays = { '轻微': 30, '一般': 90, '严重': 180 }`（`credit.js:44`）；`publicUntil = day + pubDays`（`:360`，再犯同类翻倍已在创建时算进 `publicUntil`，流转时只读该字段、不重算） |
| 记录 status 枚举（实际写入点） | `creditAddPublic` 置 `status: '公示中'`（`:360`）；`creditApplyRepair` 置 `status: '修复审核中'`（`:395`）；`creditProcessRepairs` 置 `status: '已修复'` + `repairDay = day`（`:404`）。`status === '已履行'` 在全仓库**无任何写入点**（仅作修复门禁的旧口径读取，见下行）；`fulfilled` 标记只由危机结案口写（`crisis.js:998`，`fulfilled: !!c.finePaid`） |
| 修复门禁 | `creditApplyRepair(publicId)`（`:385-398`）：`if (!rec \|\| (rec.status !== '已履行' && !rec.fulfilled)) return null;` + `if (creditDay() < rec.publicUntil) return null;`（`:389-390`）；审核 10 天（`CREDIT_PARAMS.repairReviewDays = 10`，`:403`） |
| 梯度计数 | `creditComputeTier`（`:442-490`）：`pubActive`（`:482`）= `status` 为 `公示中`/`修复审核中` 且过 `creditPublicCounts` 宽限过滤的记录；`lawsuit`（`:483`）= `kind === '司法诉讼' && status !== '已修复'`；1 档条件含 `pubActive.length === 1`（`:486`），2 档含 `pubActive.length >= 2`（`:487`）；`creditRecomputeTier`（`:491-515`）：2/3 档解除进 30/60 天观察期（`:498-505`） |
| 公示读数 | `creditPublicActive()`（`:520-523`）：只按 status 过滤（`公示中`/`修复审核中`），**不看 `publicUntil`**；`creditBankFeed().publicActive`（`:592`）与 `creditReport().publicInfo.active`（`:639`）都调它；`crisis.js:486-487` 的 `crisisCreditPublicKinds()` 也调它 |
| 日历 | `creditCalendar`（`:688`）：`publicUntil` 在 `[fromDay, toDay]` 含端点区间内即列为 `公示到期`；`creditTabCalendar`（`:973`）：`left <= 0` 显示 `已到期` |
| 剩余天数 | `creditTabPublic`（`:959`）：`还剩 Math.max(0, p.publicUntil - day) 天`；`creditTabRepairs`（`:981`）：可修复条件 `(p.status === '已履行' \|\| p.fulfilled) && day >= p.publicUntil` |
| 日界 | `creditDaily(day)`（`:799-825`）：`creditDailyLoans` → `creditDailyTax` → `creditProcessRepairs`（`:805`）→ **`:806-809` 注释块「公示期满流转：无自动到期流转（已知问题，留待后续版本）」** → 查询清理 → 年度评定 → `creditRecomputeTier`（`:823`）；`_tickDay` 去重（`:801`） |
| 时间源与快进 | `GAME.mut.time.advanceDays(n)`（`store.js:419-425`）：`day += n` 后**只发一次** `'time'` 事件；`credit.js:860` 订阅 `'time'` 后只调一次 `creditDaily(落点日)`。逐日推进与一次跳日在事件层面不等价，流转写法必须与之无关（见 §2.4） |
| 设计稿口径 | `CREDIT-DESIGN.md §5.2`：公示期轻微 30 / 一般 90 / 严重 180 天；`§7` 1 档解除「不良事实过保留期/公示期满且无新增 → 自动回 0」；`§8` 公共记录修复前置 = 义务已履行 + 最短公示期已满，审核 7–15 天（实现取 10 天）；`§12` 日界条目已写「公示期与保留期到期流转、梯度重算」——本版是把 §12 已承诺、代码未实现的一句落到实处 |

### 2.2 定案总纲（到期后 status 改为什么）

**边界语义先定死（全文件统一）：到期日 = `publicUntil` 当天。判定式一律 `day >= publicUntil`。** 与 `:390` 修复门禁（`day < publicUntil` 拒）、`:959` 剩余（`day == publicUntil` 当天为 0 天）、`:688` 日历含端点（`publicUntil` 当天列为公示到期）、`:981` 可修复条件（`day >= publicUntil`）四处**全部一致**。公示可见天数 = `publicUntil - 创建日 = pubDays` 天（创建日起，第 `publicUntil` 天的日界执行流转，精确到天、不精确到分钟）。

到期时按履行状态分两路（**不引入第 5 种 status**，枚举仍为 `公示中` / `已履行` / `修复审核中` / `已修复`）：

| 到期时状态 | 流转结果 | ledger | 修复线 |
|---|---|---|---|
| **A. 已履行**：`status === '公示中'` 且 `fulfilled === true`（危机结案已缴罚款是当前唯一活口径；`status` 已是 `已履行` 的旧记录不在此列） | `status := '已履行'`（撤下公示），当日执行 | 写 1 笔（§2.3） | 不变：仍走 `creditApplyRepair`（门禁两项均已满足）→ 审核 10 天 → `已修复` |
| **B. 未履行**：`status === '公示中'` 且无 `fulfilled`（税务处罚记录是当前唯一活口径，见 §2.5 联动） | **`status 保持 `公示中`**（不写 `已履行` 假状态，否则未缴清的记录可直接申请修复、洗白）；但梯度与公示读数到期自动剔除（§2.3 读数层），公共记录页另设「公示期满 · 待履行」区展示（§2.6） | 不写（无状态变化可记） | 不变：仍不可申请修复（门禁 `fulfilled` 项不满足）；履行后由 §2.5 联动或下一次结案置 `fulfilled`，下一日界自动转 A 路 |

**`修复审核中` 的记录到期时怎么办：** 不动。`creditApplyRepair` 只在 `day >= publicUntil` 时才把记录置为 `修复审核中`（`:390` 门禁），即进入审核的记录必然已到期；流转函数跳过一切 `status !== '公示中'` 的记录，审核流程由 `creditProcessRepairs`（`:399-406`，10 天后转 `已修复`）全权负责。审核期内梯度照常计入（`v25-reg-batch.test.js:484` 用例锁定：修复审核中时 tier 仍为 2 档）。

### 2.3 实施清单（credit.js，逐项定死）

**（a）新增 `creditExpirePublic(st, day)`**——位置：`function creditDaily(day)`（`:799`）之前紧邻；签名与返回值定死：

```js
function creditExpirePublic(st, day) {
  st = st || creditState();
  day = day || creditDay();
  var flipped = 0, pending = 0;
  st.public.forEach(function (p) {
    if (!p || p.status !== '公示中') return;
    if (typeof p.publicUntil !== 'number') return;
    if (day < p.publicUntil) return;
    if (p.fulfilled) {
      p.status = '已履行';
      flipped++;
      creditRecord('公共', '公示期满', p.id, { day: day, level: '良好', note: '公示期满，撤下公示' });
    } else {
      pending++;
    }
  });
  return { flipped: flipped, pending: pending };
}
```

- 遍历全部 `st.public`，条件只看 `day >= p.publicUntil`，**不得**写成只处理 `publicUntil === day`（快进 90 天时中间日不补跑，见 §2.4）。
- `typeof p.publicUntil !== 'number'` 的记录跳过不处理（理论上的旧记录才缺该字段，`creditAddPublic` 恒置它；缺失即视为永不过期，与 §2.3(d) 读数层口径一致）。
- 幂等：翻转以 `status` 变化为条件，同一记录只翻转一次、只写 1 笔 ledger；快进多日仍只写 1 笔。
- ledger 定死：`cat = '公共'`，`kind = '公示期满'`（新 kind，与既有 `信用修复` / 各处罚 kind 名无碰撞），`ref = p.id`，`day = 执行日`（即 `creditDaily(day)` 的 `day` 参数；**快进落点日，不回填 `publicUntil`**），`level = '良好'`（与 `信用修复` 同级），`note = '公示期满，撤下公示'`。B 路不写。
- `_noTier` / `_neverTier` 宽限标记的记录同样参与流转（宽限只拦梯度判定，不拦公示可见性；`creditPublicCounts` 过滤不动）。
- `creditRecord` 内调 `GAME._bump` / `emit('credit')`，在 `creditDaily` 内调用无问题。

**（b）`creditDaily(day)`（`:799-825`）调用点与顺序（定死）：**

- 删除 `:806-809` 的「无自动到期流转」注释块，改为 1 行调用 + 1 行注释：
  ```js
  creditProcessRepairs(st, day);
  /* 公示期满流转（v2.16）：到期日当天执行，见 creditExpirePublic；已履行 → 已履行（撤下公示），未履行 → 保持公示中但梯度与公示读数到期剔除。 */
  creditExpirePublic(st, day);
  ```
- 全日界顺序定死：`creditDailyLoans` → `creditDailyTax`（含 §2.5 联动）→ `creditProcessRepairs` → `creditExpirePublic` → 查询清理 → 年度评定 → `creditRecomputeTier`。顺序不可调换的理由：税务联动（§2.5）须在流转前把 `fulfilled` 置上，同一日界内缴清+到期可一次翻转；`creditRecomputeTier` 须在流转后，缓存 tier 才能反映当日流转。

**（c）`creditRestore()` 调用点：** 在 `creditRestore()` 末尾的 `creditRecomputeTier(st, day);` 之前（锚点定位，不写死行号）加 1 行 `creditExpirePublic(st, day);`。理由：旧档读入时可能已含过期记录（创建日 + 公示期 < 读档日），读档后第一次 `creditDaily` 之前，读数层（§2.3(d)）已正确，但 status 翻转与 ledger 须在读档当场补上，不得等到下一日界。`creditRestore` 的 7 天读档宽限（`graceUntil`）只拦梯度判定，不拦流转。

**（d）读数层三处（是否自动跟随的答案：两处自动跟随，一处须另调）：**

| 读数点 | 改法（定死） | 结果 |
|---|---|---|
| `creditPublicActive()`（`:520-523`） | 改为时间感知：`var day = creditDay(); return st.public.filter(function (p) { if (p.status === '修复审核中') return true; return p.status === '公示中' && (typeof p.publicUntil !== 'number' \|\| p.publicUntil > day); });`（`publicUntil` 缺失视为永不过期，与 §2.3(a) 守卫同口径） | 到期当日即剔除。`creditBankFeed().publicActive`（`:592`）、`creditReport().publicInfo.active`（`:639`）、信用报告页 `:917` 行表、总览 KPI `:885`「公示中的记录」、以及 `crisis.js:486` 的 `crisisCreditPublicKinds()`（过期处罚种类不再触发危机联动检查）**全部自动跟随**，不另调 |
| `creditComputeTier` 的 `pubActive`（`:482`） | 改为：`var pubActive = st.public.filter(function (p) { return (p.status === '修复审核中' \|\| (p.status === '公示中' && p.publicUntil > day)) && creditPublicCounts(p, day); });`（`day` 为 `creditComputeTier(st, day)` 已有参数） | tier 自动跟随；`creditTier()` 读缓存 `st.tier`，缓存由 `creditDaily` 末尾与 `creditRestore` 的 `creditRecomputeTier` 刷新，无需另调。`creditPublicCounts` 本身（`:436-441`，宽限过滤）**不动** |
| `creditTier()`（`:518`） | 不动（只读缓存） | — |

**（e）明确不动的判定点（开发组不得「顺手」改）：**

- `:483` 诉讼判定 `p.kind === '司法诉讼' && p.status !== '已修复'`**不过滤到期**：诉讼未履行本身就是未结清的司法义务，公示期满不等于判决已履行；过期诉讼记录仍按 `:487` 计 2 档（有意行为，见 §8 风险 2）。一期无司法记录活生产方（§5.3 链在三期），此条只影响直接 `addPublic('司法诉讼', …)` 的测试与未来接线。
- `:688` 日历范围过滤不动（到期当天仍列为 `公示到期`，之后自然不出）。
- `:390` 修复门禁、`:981` 可修复条件不动（A 路翻转后两项均已满足；B 路仍被 `fulfilled` 项拦住）。
- `CREDIT_PARAMS.publicityDays`（30/90/180）、`repairReviewDays`（10）、`repairRepeatWindowDays`（90）全部不动；`publicUntil` 已含再犯翻倍，流转不重算。

### 2.4 快进与逐日一致（定死）

- `GAME.mut.time.advanceDays(n)` 只发一次 `'time'` 事件（`store.js:419-425`），`creditDaily` 在落点日只跑一次（`_tickDay` 去重 `:801`）。因此 `creditExpirePublic` 必须是**遍历式**（§2.3(a) 的 `forEach` + `day >= publicUntil`），不得依赖逐日调用、不得只处理 `publicUntil === day`。
- 一致性判据（测试强制）：同一初态分别走「逐日推进 90 天」（每天调 `creditDaily`）与「一次 `advanceDays(90)`」，在落点日比较三者必须**逐项相等**：全部 `st.public` 的 `status`、`ledger` 中 `kind === '公示期满'` 的笔数与 `day`、`GAME.sel.creditTier()`。`creditProcessRepairs`（`day - applyDay >= 10` 一次性完成）与本流转同口径，不另处理。
- 本流转不依赖调用方逐日调用；与 `SIM.tick` / `advanceDays` 的事件粒度无关。

### 2.5 税务处罚的履行联动（新增 1 处，定死）

现状缺口：税务处罚公共记录由 `creditDailyTax` 在催告期满时创建（`creditAddPublic('税务处罚', …)`，无 `fulfilled`），而缴清欠税只写 ledger（`:794-796` 的 `欠税缴清`），两者无联动——税务处罚记录永无 A 路可走，永久困在 B 路。

定案：在 `creditDailyTax` 的缴清分支（`:794-796`，`if (openArr) { creditRecord('纳税', '欠税缴清', openArr.ref, …); }` 块内，`creditRecord` 之后追加）：

```js
if (h.period) {
  st.public.forEach(function (p) {
    if (p && p.kind === '税务处罚' && p.status === '公示中' && !p.fulfilled && (p.title || '').indexOf(h.period) >= 0) p.fulfilled = true;
  });
}
```

- 只置 `fulfilled = true`，不改 `status`（status 翻转由同日稍后的 `creditExpirePublic` 按 `day >= publicUntil` 执行；未到期则保持公示中直至期满，`fulfilled` 已记、期满自动翻转）。
- 匹配条件定死：`kind === '税务处罚'` 且标题含 `h.period`（公共记录标题由创建时 `r.period + ' ' + title + '欠税逾期未缴'` 生成，同一期间字符串）；`h.period` 为空字符串时不联动（不猜）。
- 边界（写明，不另开入口）：联动只覆盖经 `SIM.tax.history` 新增条目触发的缴纳路径（`creditDailyTax :780-797`）；若玩家经其他路径缴清（无 history 条目），不联动，本版不另开入口。

### 2.6 界面改动（credit.js 界面段，全部定死）

**（a）`creditTabPublic(body, el, B, d)`（`:953-967`）：**

- 剩余列规则改为三分支（原 `:959` 的 `还剩 Math.max(0, …)` 只留作 else 分支）：
  ```js
  (p.status === '修复审核中' ? '审核中' : (day >= p.publicUntil ? '已到期' : '还剩 ' + (p.publicUntil - day) + ' 天'))
  ```
  注：公示中主表（`creditPublicActive()`，已按 §2.3(d) 过滤）里「已到期」分支正常不可达（在期公示中必有 `publicUntil > day`），保留作防御。
- 主表（公示中）与已履行/已修复表之间插入第三区，结构与主表同列（日期/类别/事项/程度/状态/公示剩余）：
  ```js
  var expired = st.public.filter(function (p) { return p.status === '公示中' && !p.fulfilled && day >= p.publicUntil; });
  ```
  行：与主表同字段，剩余列逐字写 `已到期`；空态行逐字写 `<tr><td colspan="6">没有公示期满未履行的记录</td></tr>`；区标题逐字写 `公示期满 · 待履行`（`<h4 style="margin-top:12px">公示期满 · 待履行</h4>`，与「已履行与已修复」区同款式）。
- 已履行/已修复区（`:956` 过滤）不动；`creditTabRepairs`（`:978-1014`）不动；`creditTabCalendar`（`:968-977`）不动。

**（b）文案核对（游戏世界里的说法，无架构术语）：** 新增界面文案共 4 句——`公示期满 · 待履行`、`已到期`、`审核中`、`没有公示期满未履行的记录`。`CREDIT-DESIGN.md §11` 的文案红线与 `game_ui_copy_audit` 仍须在交付前逐条复查（含副标题、空态文案）。

**（c）`CREDIT-DESIGN.md` 文档同步（1 处，开发组施工时改）：** `§8` 第 1 条「记录 status 转「已修复」：从公示区撤下、转入报告历史区」之后追加一句：「（v2.16：已履行记录在公示期满当日即撤下公示，修复审核通过后转入报告历史区；未履行记录期满后仍留公示区直至履行，但梯度与银行读数不再计入。）」`§5.2` / `§7` / `§12` 的原句已与新行为一致，不动。

---

## 3. 版本字串升版 v2.16（`v2.15` → `v2.16`，存档格式仍为 1）

### 3.1 全部须改处（逐行定死）

| # | 文件 | 位置（v2.15 基线实测） | 改前 → 改后 |
|---|---|---|---|
| 1 | `sandbox/save.js` | `:4` 头注释 | `游戏版本 v2.15；` → `游戏版本 v2.16；` |
| 2 | `sandbox/save.js` | `:20` 注释 | `gameVersion: 'v2.15',` → `gameVersion: 'v2.16',` |
| 3 | `sandbox/save.js` | `:92` | `var TWIN_GAME_VERSION = 'v2.15';` → `var TWIN_GAME_VERSION = 'v2.16';` |
| 4 | `sandbox/tests/unit/save.test.js` | `:94` 用例名 | `游戏 v2.15` → `游戏 v2.16` |
| 5 | `sandbox/tests/unit/save.test.js` | `:97` | `toBe('v2.15')` → `toBe('v2.16')`（`TWIN_GAME_VERSION`） |
| 6 | `sandbox/tests/unit/save.test.js` | `:110` | `__r.gameVersion` `toBe('v2.15')` → `toBe('v2.16')` |
| 7 | `sandbox/tests/unit/save.test.js` | `:125` | `p.gameVersion` `toBe('v2.15')` → `toBe('v2.16')` |
| 8 | `sandbox/tests/unit/save.test.js` | `:138` | `twinSaveLastInfo().gameVersion` `toBe('v2.15')` → `toBe('v2.16')` |
| 9 | `sandbox/tests/unit/save.test.js` | `:431` | `__w.gameVersion` `toBe('v2.15')` → `toBe('v2.16')` |
| 10 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:526` 用例名 | `读入 v2.15` → `读入 v2.16`（语义：v2.4 导出档读入 v2.16；fixture 内 `raw.gameVersion = 'v2.4'`（`:563`）是老档口径，**不动**） |
| 11 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:560` | `raw.gameVersion` `toBe('v2.15')` → `toBe('v2.16')` |
| 12 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:582` | `TWIN_GAME_VERSION` `toBe('v2.15')` → `toBe('v2.16')` |
| 13 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:603` 注释 | `版本显示 v2.15、手动保存 toast 为「· v2.15」` → `v2.16` / `「· v2.16」` |
| 14 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:606` | `__w2.gameVersion` `toBe('v2.15')` → `toBe('v2.16')` |
| 15 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:609` | `savedNow.gameVersion` `toBe('v2.15')` → `toBe('v2.16')` |
| 16 | `sandbox/tests/unit/workbench-deeplink-v213.test.js` | `:136` it 名 | `TWIN_GAME_VERSION 为 v2.15` → `为 v2.16` |
| 17 | `sandbox/tests/unit/workbench-deeplink-v213.test.js` | `:141` | `toBe('v2.15')` → `toBe('v2.16')` |
| 18 | `twin-repo/twin.html` | `:13335` 设置页硬编码（v215-scope 写的是 `:13333`，已漂移 2 行，**以锚点 `<span>游戏版本</span><b>v2.15</b>` 定位，不写死行号**；`grep` 全 twin.html 应唯一命中 1 处） | `<b>v2.15</b>` → `<b>v2.16</b>`（集成组手工改，不在任何 sandbox 源码里；v2.11–v2.15 五度踩中的陷阱） |
| 19 | `twin-repo/CHANGELOG.md` | 顶部 | 加 `## v2.16 - 2026-12-12` 条目（内容见 §3.3）；已知问题删除 2 条（见 §3.3），其余原样带过 |

**`v25-reg-batch.test.js:612` 不动**（断言跟 `TWIN_GAME_VERSION` 常量走，不写死版本号）。**`twin.html` 内 save.js 拼入块**（`:15535` / `:15551` / `:15623` 附近的头注释、gameVersion 注释、常量）由 `build-twin.mjs` 自动同步，**不手工改**。

### 3.2 不动清单（开发组不得「顺手」改）

- `TWIN_SAVE_FORMAT = 1`（`save.js:91`）；`save.js:830` 保存 toast 读 `TWIN_GAME_VERSION` 常量，自动变 `· v2.16`，不用改。
- `workbench-deeplink-v215.test.js:1` / `:106` 的「v2.15 工作台深链」（该文件的版本身份）；`dish-ui.js:459`、`immersion-ui.js:1088`、`hq.js:183` 的 `v2.15：` 历史注释；各历史规格文档（`v215-scope.md` 等）里的 `v2.15`；`tests/e2e/v215-verify.mjs`（历史验证脚本，归档不动，本版新建 `v216-verify.mjs`，见 §5.4）。
- `suite.js:332` 的 `V23 · 真实地图版`（手机游戏设置页，V23 已封存）；`ui-framework/prototype/twin.html` 的 `v1.6`（冒烟基线）。
- `twin-repo/versions/` 下的 `v215` 等已归档目录不动；归档目标为新建 `versions/v216/index.html`（发布组，六步流程）。

### 3.3 CHANGELOG 条目（发布组按此写）

- 顶部加 `## v2.16 - 2026-12-12`，条目至少含：① `#deptTbl` 加载占位 + 点击反馈 + 5 秒超时兜底（`hq.js` / `talent.js` 占位）；② 公共记录公示期满自动流转（已履行 → 已履行撤下公示、写 `公示期满` 流水；未履行 → 保持公示中但梯度与公示读数剔除，另设「公示期满 · 待履行」区；税务处罚缴清联动）；③ 版本字串 v2.15→v2.16，格式仍为 1，旧档可读；④ 测试（新文件与用例数按 §5 实测填写）。
- 删除 2 条已知问题（v2.15 条目原文逐字）：「**public 记录无自动到期流转，须经修复线流转**——留待后续版本。」与「**#deptTbl 加载前点击静默丢弃**——总部总览部门总表 Tabulator 异步建表完成前的点击窗口内，行点击无响应（已知局限，本批不动）。」；并在 v2.16 条目末加「本版关闭的 v2.15 已知问题：」行，列出上述 2 条。
- 其余已知问题原样带过：成都公交 OSM 现状、68 店快进墙钟负载窗口抖动风险。

### 3.4 验收门（沿用 v215-scope §6 的修正版门，不再用字面 grep 清零）

**活版本字串**（设置页 `<b>`、常量 `TWIN_GAME_VERSION`、`save.js` 两处注释）必须全为 `v2.16`，共 4 处；另核对四方一致：`save.js` 常量、twin 设置页、`TWIN_GAME_VERSION` 运行时值、手动保存 toast——四处皆为 `v2.16`。其余 `v2.15` / `v2.16` 出现只允许在说明/历史注释里，逐处列出：`dish-ui.js:459` 的 `v2.15：`、`hq.js:183` 的 `v2.15：`、`immersion-ui.js:1088` 的 `v2.15：`（三处 `v2.15` 历史注释保留），以及本版新增的 `v2.16` 说明注释（`creditDaily` 流转调用处、`mountTable` 超时处——只允许这两处新增 `v2.16` 注释，不得在别处另起）。

---

## 4. 改动总览（文件 × 函数）

| 文件 | 改动 |
|---|---|
| `sandbox/hq.js` | `mountTable`（`:116-126`）：签名 + 第 4 参 `onFail`、函数内 `_LOAD_TIMEOUT_MS = 5000`、`.then` 内 `el.innerHTML = ''`、`onReady(sheetTable, seq)`、超时 timer + 共用失败体（清 `_assetPromises`、写失败占位、调 `onFail`）；`secHQ`（`:138-159`）：`:139` 加载占位、总览分支内 `var _deptTblFailed = false;`、`:140` 追加 `onFail`、`:154-159` 处理器改写 |
| `sandbox/talent.js` | `secHR` 员工档案分支（`:171`）：`#empTbl` 加载占位 1 处；其余不动 |
| `sandbox/credit/credit.js` | 新增 `creditExpirePublic(st, day)`（`creditDaily` 之前）；`creditDaily`（`:799`）：删 `:806-809` 注释块、调 `creditExpirePublic`（顺序定死）；`creditRestore()`：调 `creditExpirePublic`（`creditRecomputeTier` 之前）；`creditDailyTax` 缴清分支（`:794-796` 后）：税务处罚 `fulfilled` 联动；`creditPublicActive()`（`:520-523`）时间过滤；`creditComputeTier :482` 时间过滤；`creditTabPublic`（`:953-967`）：剩余列三分支 + 「公示期满 · 待履行」区；`CREDIT-DESIGN.md §8` 文档同步 1 句 |
| `sandbox/save.js` | `:4` / `:20` / `:92` → `v2.16`（3 处） |
| `sandbox/tests/unit/save.test.js` 等 | 见 §5.3、§6 |
| `twin-repo/twin.html`（集成组） | 设置页 `:13335` 手工改；`hq.js` / `talent.js` 散落段手工同步；其余 BLOCKS 自动同步 |
| `twin-repo/CHANGELOG.md`（发布组） | 见 §3.3 |

---

## 5. 测试（新文件与用例清单，用例名 + 断言点）

测试命令与基线：`cd ~/workspace/game-dev/sandbox && npx vitest run`（全量须过；基线 v2.15：1100 通过 / 0 失败 / 1 预期失败——`bank-invariants.test.js:330` 的 `test.fails`，既有）；冒烟 `node tests/e2e/twin-smoke.mjs` 15/15；`./test-all.sh` 全绿（含 `check-hq-talent.mjs`）。

### 5.1 新文件 `tests/unit/v216-depttbl.test.js`（hq.js / talent.js，Vitest + vm 沙箱）

桩法（按 `workbench-deeplink-v215.test.js` 模式）：`createGame()` + `runInContext(hq.js)`；`$` / `setTabs` / `deptWorkbench` / `apprCount` / `toastMsg`（录入 `__toasts` 数组）用 `put()` 桩；`Tabulator` 用可控桩——构造时记录 `(el, config)`、清空 `el.innerHTML`、生成与 `config.data` 等长的 `.tabulator-row` 子元素并支持 `getRow(rowEl)`；`ensureTabulator` 用可控 deferred promise（测试手动 resolve / reject / 永不决议）；FakeEl 须支持 `innerHTML`、`querySelector`、`addEventListener`、`click()` 事件派发、`closest()`。`harness.js` 的 `LOAD_ORDER` 没有 `suite.js`（v215-scope §1.3 已证实），`openSheet` / `renderSection` 不进沙箱，不得依赖。

| 用例 | 断言点 |
|---|---|
| T1 加载占位可见 | 调真实 `secHQ(B, '总部总览')`（`curDept = null` 前置）后，`#deptTbl` 内含 `正在打开部门名单…`；`sheetTable` 仍为空 |
| T2 加载中点击 toast，不开工作台 | T1 状态下点 `#deptTbl` 占位 → `__toasts` 恰为 1 条 `稍等一下，正在打开`；`deptWorkbench` 未被调用；`curDept` 仍为 null |
| T3 建表后行点击落点 | resolve `ensureTabulator` → 14 行出现、占位消失 → 点第 3 行 → `curDept.id === 'scm'` 且 `deptWorkbench` 以 `(B, DEPTS[2], 0)` 被调用 1 次；无 toast |
| T4 建表后表头点击静默 | 建表后点表头区域（无 `.tabulator-row` 祖先）→ 无 toast、`deptWorkbench` 未调用 |
| T5 超时兜底 | `ensureTabulator` 永不决议 → 推进 fake timer 5000ms → `#deptTbl` 内含 `名单暂时打不开，稍后再进来看`；再点 → toast `部门名单打不开，稍后再试`；`onFail` 被调用 1 次 |
| T6 加载 reject 兜底 | reject `ensureTabulator` → 同 T5 的失败占位 + toast；`_assetPromises['vendor/tabulator.min.js']` 与 `['vendor/tabulator.min.css']` 均已被 delete（重进可重试） |
| T7 超时后成功挂载不串表 | 先触发 T5 超时（seq=1 失败），再调一次 `mountTable`（seq=2）并 resolve → 第 2 张表正常建成、失败占位被 `el.innerHTML = ''` 清掉；seq=1 的迟到 resolve（如有）不得覆盖 seq=2 的表（`sheetTable` 仍为第 2 张） |
| T8 旧挂载失败不覆盖新表 | 连续两次 `mountTable`（seq=1、2），只 reject seq=1 的 promise → 无失败占位、无 `onFail`（seq 守卫）；seq=2 resolve 后表正常 |
| T9 超时值与签名 | `mountTable.length === 4`；fake timer 4999ms 时仍为加载占位、5000ms 时变为失败占位（边界值精确到 1ms 用 fake timer 断言） |
| T10 empTbl 占位与不修缓冲 | 调真实 `secHR(B, '员工档案')` → `#empTbl` 内含 `正在打开员工名单…`；加载中点 `#empTbl` → 无 toast（占位本身即反馈）；建表后点姓名 `[data-prof]` → `openProfile(id)` 被调用（行点击兜底路径不变） |
| T11 回归：复位语义不变 | 建表后点页签「总部总览」（调 `secHQ(B, '总部总览')`）→ `curDept === null`、表重建、占位先出现再出 14 行（v214 R1 同款） |

### 5.2 新文件 `tests/unit/v216-credit-expiry.test.js`（credit.js，Vitest + fast-check 1 条）

桩法（按 `credit-invariants.test.js` 模式）：`fresh()`（`createGameWithNewMods()` + `creditState()`）、`setDay(g, d)`（直接写 `GAME.state.time.day`，**不**发 `'time'` 事件）、`tick(g, d)`（`setDay` + `creditDaily(d)`）、`adv(g, n)`（`GAME.mut.time.advanceDays(n)`，发事件、走订阅）、`snap(g)`（`JSON.stringify(GAME.state.credit)` 解析）。注意 `setDay` 不触发流转、`tick`/`adv` 触发——到期边界用例须按此区分。

| 用例 | 断言点 |
|---|---|
| C1 到期当天翻转（A 路） | day 300 建轻微 `fulfilled: true` 记录（`publicUntil = 330`）；`tick(329)` → 仍 `公示中`、`creditPublicActive()` 长度 1、tier 1；`tick(330)` → `status === '已履行'`、`creditPublicActive()` 长度 0、tier 0；ledger 恰有 1 笔 `kind === '公示期满'`（`day === 330`、`level === '良好'`、`note === '公示期满，撤下公示'`） |
| C2 到期前一天不翻转 | C1 的 `tick(329)` 断言已覆盖；另断言 `creditExpirePublic` 返回 `{ flipped: 0, pending: 0 }`（day 329）与 `{ flipped: 1, pending: 0 }`（day 330） |
| C3 未履行到期不改 status，但读数剔除（B 路） | day 300 建一般未履行记录（`publicUntil = 390`）；`tick(390)` → `status` 仍 `公示中`、`creditPublicActive()` 长度 0、`creditBankFeed().publicActive === 0`、tier 0；ledger 无 `公示期满` 笔；公共记录页数据源 `expired` 过滤命中该记录（见 C10） |
| C4 两条未履行到期：tier 经观察期回落 | day 300 建 2 条轻微未履行记录；`tick(300)` tier 2；`tick(330)` → tier 1（原 2 档 → 30 天观察期，`_observeUntil === 360`）；`tick(360)` → tier 0；`creditPublicActive()` 在 330 已为 0 |
| C5 修复审核中到期不动 | 已履行记录 day 330 申请修复（`creditApplyRepair` 成功 → `修复审核中`）；`tick(335)` → 仍 `修复审核中`、`creditPublicActive()` 长度 1、tier 1（审核期计入，v25:484 同款）；`tick(340)` → `已修复`、`creditPublicActive()` 长度 0 |
| C6 快进逐日一致 | 同一初态（1 条 A 路轻微 + 1 条 B 路一般 + 1 条 `fulfilled` 严重）分两局：甲逐日 `tick` 到 480，乙一次 `adv(180)` 到 480；比较 `st.public` 全部 `status`、`公示期满` ledger 笔数与 `day`、`creditTier()` 三者逐项相等 |
| C7 旧档 catch-up | 手工造过期记录（`status: '公示中'`、`fulfilled: true`、`publicUntil: 330`）后 `setDay(400)` 再调 `creditRestore()` → 当场 `已履行` 且 ledger 有 `公示期满`（`day === 400`，不回填 330）；`creditTier()` 当场正确 |
| C8 税务处罚缴清联动 | 造欠税账单（`SIM.tax.pendingReturns` 桩，`dueDay` 在前）→ `tick` 至催告期满 +1 天 → 税务处罚公共记录已建（未履行）；经 `SIM.tax.history` 补一条同 `period` 缴纳 → `tick` 当日 → 该记录 `fulfilled === true`；再 `tick(publicUntil)` → `已履行`；对照：`period` 不匹配的另一条税务处罚记录 `fulfilled` 仍为空 |
| C9 诉讼记录过期 tier 不变 | day 300 建 `司法诉讼` 一般记录（`publicUntil = 390`）；`tick(390)` → `creditPublicActive()` 长度 0，但 `creditTier() === 2`（`:483` 不过滤到期，有意行为）；`tick` 至修复（手工置 `已修复`）后 tier 回 0（经观察期） |
| C10 公共记录页三区 | 用 `creditTabPublic` 的三组过滤式直接断言（不走 DOM）：A 路翻转后进 `done` 区、B 路到期后进 `expired` 区且剩余列为 `已到期`、在期记录进 `act` 区且剩余列为 `还剩 N 天`、`修复审核中`剩余列为 `审核中` |
| C11 日历与门禁一致 | `creditCalendar(330, 330)` 含 `publicUntil === 330` 的 `公示到期` 项；`creditCalendar(331, 360)` 不含；`creditApplyRepair` 在 329 拒（`null`）、在 330 成功（`fulfilled` 记录） |
| C12 属性测试（fast-check） | 随机生成 1–5 条公共记录（等级 ∈ 轻微/一般/严重、`fulfilled` ∈ 真/假、创建日 ∈ [300, 320]），推进到 `max(publicUntil) + 1`：断言 ① 所有 `fulfilled` 记录 `status === '已履行'`；② 所有未履行记录 `status === '公示中'`；③ `公示期满` ledger 笔数 === `fulfilled` 记录数；④ `creditPublicActive()` 长度 === 0（无修复审核中时） |

### 5.3 既有测试文件改写（必须改，不是新增）

| 文件 | 改动（逐项） |
|---|---|
| `tests/unit/v25-reg-batch.test.js:470-489`（R7 用例内「公示期满不自动流转」段） | **整段改写为新行为**：`:470-471` 注释改为「公示期满自动流转（v2.16）：两条均已履行（`fulfilled`），到期日翻转撤下公示」；`adv(g, 90)` 到 363 后断言改为 `pubActive(g)` 长度 0、`tierOf(g)` 为 1（原 2 档 → 30 天观察期，`_observeUntil === 393`）；`:479` 的 `status` 断言由 `公示中` 改为 `已履行`；`:477-478` 的 `fulfilled` 断言不动；`:480-488` 的修复线断言不动（`applyRepair` 仍成功——`已履行` + 已到期；10 天后 `已修复`；`:489` tier 1 不动）；`:490-496` 的观察期满与再犯翻倍断言不动 |
| `tests/unit/credit-invariants.test.js:82`（`recomputeFeed` 的 `publicActive`）与 `:111`（`recomputeTier` 的 `pub`） | 独立复算 oracle 同步新口径（§12 对账有效性的前提）：`:82` 改为 `s.public.filter(function (p) { return p.status === '修复审核中' \|\| (p.status === '公示中' && p.publicUntil > day); }).length`；`:111` 改为同款过滤；`:112` 诉讼行**不动**。当前 B1 fixture 无公共记录（值仍为 0），改 oracle 是防未来 fixture 假红 |
| `tests/unit/save.test.js`、`:v25-reg-batch.test.js`、`:workbench-deeplink-v213.test.js` | 版本字串按 §3.1 表格改（共 14 处断言/用例名） |

### 5.4 新文件 `tests/e2e/v216-verify.mjs`（Playwright，跑 `twin-repo/twin.html`，8899 端口）

骨架抄 `tests/e2e/v215-verify.mjs`（`chromium.launch`、`check(name, ok, detail)`、`shot`、全新临时 profile、`localStorage` 从空开始、零 pageerror / 零 console error 门——除已知 cityreal 图层噪音 `winlights|mallglow|cars-glow`）；截图目录 `~/workspace/game-dev/v216-verify`；**只在集成拼版之后跑**（版本门拼版前必败是预期行为）；`v215-verify.mjs` 不动。

| 检查 | 方法与断言 |
|---|---|
| B-V 版本四要素 | `TWIN_GAME_VERSION === 'v2.16'`；设置页 `游戏版本` 行 `v2.16`；手动保存 toast 含 `· v2.16`（v215 B11 同款） |
| B-D1 总部总览加载中点击 | `page.route('**/vendor/tabulator.min.js', route => setTimeout(() => route.continue(), 1500))` 延迟 → 进总部 → 断言占位文案 `正在打开部门名单…` 可见 → 点占位 → toast 含 `稍等一下，正在打开` → 放行后 14 行出现、占位消失、标题仍为 `行无疆总部`（未跳工作台）→ 点运营行 → 标题 `运营管理中心` |
| B-D2 加载失败与重试 | `page.route('**/vendor/tabulator.min.js', route => route.abort())` → 进总部 → 8 秒内占位变为 `名单暂时打不开，稍后再进来看` → 点之 → toast `部门名单打不开，稍后再试` → 取消 abort 后重进总部 → 14 行正常出现（重试成功） |
| B-D3 员工档案占位 | 同款延迟 → 人才总览 → 员工档案 → 断言 `正在打开员工名单…`，放行后 15 行/页出现，点姓名开档案 |
| B-C1 公示到期前 | `page.evaluate` 内调 `GAME.mut.credit.addPublic('食安处罚', '浏览器实测记录', { level: '轻微', fulfilled: true })`（需先确认当日 `day`，记下 `publicUntil`）→ 财务中心 → 企业信用 → 公共记录：主表有该条、`还剩 30 天`、tier 灯为关注；修复事项页无可申请 |
| B-C2 到期后已履行 | `GAME.mut.time.advanceDays(publicUntil - day)` → 公共记录页：主表无该条、已履行区有该条、「公示期满 · 待履行」区空、tier 灯回正常；修复事项页出现该条申请按钮 → 申请 → 再推 10 天 → `已修复` |
| B-C3 到期后未履行 | 另建一般未履行记录 → 推至 `publicUntil` → 主表无该条、「公示期满 · 待履行」区有该条且剩余列 `已到期`、修复事项页仍无可申请 |
| B-C4 边界当天 | B-C2 的推进分两步：先到 `publicUntil - 1`（主表仍有该条），再推 1 天（翻转已执行）；不得晚一天 |
| B-C5 回归 | `twin-smoke.mjs` 15/15 仍过；工作台内重入刷新仍留在工作台（v215 B1′/B2′ 同款复位回归至少抽 1 项） |

---

## 6. （见 §3：版本字串全部须改处与验收门）

---

## 7. 集成与校验（集成组按顺序执行）

1. **事实源改完先同步镜像**（`build-twin.mjs` 读 twin 仓库内 `sandbox/` 镜像，不是 `~/workspace/game-dev/sandbox/`；改完不先同步会静默报「已是最新」——v1.8 教训）：
   ```sh
   cp ~/workspace/game-dev/sandbox/hq.js ~/workspace/game-dev/sandbox/talent.js ~/workspace/game-dev/sandbox/save.js ~/workspace/twin-repo/sandbox/
   cp ~/workspace/game-dev/sandbox/credit/credit.js ~/workspace/twin-repo/sandbox/credit/credit.js
   cp ~/workspace/game-dev/sandbox/tests/unit/v216-depttbl.test.js ~/workspace/game-dev/sandbox/tests/unit/v216-credit-expiry.test.js ~/workspace/game-dev/sandbox/tests/e2e/v216-verify.mjs ~/workspace/twin-repo/sandbox/tests/ 2>/dev/null
   ```
   （测试镜像路径按 twin-repo 现有 `sandbox/tests/` 结构放；改写的 3 个既有测试文件同款同步。）
2. **`node scripts/build-twin.mjs --check`**（twin 仓库根目录）：须同步的块为 `credit.js` 与 `save.js`（BLOCKS 内）；`--check` 通过后再跑不带 `--check` 的拼版。`hq.js` / `talent.js` 不在 BLOCKS 内，**不经过此脚本**。
3. **twin.html 散落段手工同步**（`hq.js` / `talent.js`，逐字）：helpers 段（锚点 `const _assetPromises = {};`，含改写后的 `mountTable`）、`secHQ` 段（锚点 `function secHQ(B, tab) {`，含占位 + 处理器 + `onFail`）、`secHR` 段（锚点 `function secHR(B, tab) {`，含 `#empTbl` 占位）；设置页 `:13335` 按 §3.1 第 18 行手工改。**同文件编辑不可并行**（v1.9 教训：并行编辑互相覆盖丢失），须顺序执行。
4. **`node scripts/check-hq-talent.mjs` 全绿（7 段）**。本版**必触动**该脚本，须同步改脚本（v2.14 删除 1 行死函数时同款改了 9 行）：
   - 段 1（helpers，锚点定位 `function mountTable` 闭合行）：不受行数增长影响，不改。
   - 段 2（hq-part1）：跳过区 `hq.js:77–127`（51 行）改为 `77–(127+N)`，其中 `N` = `mountTable` 新增的净行数（开发组实施后按实测填写，公式为 `127+N`；对应改动：`sbHq.slice(76, 127)` → `slice(76, 127+N)`，`sbHq.slice(127, s1 + 1)` → `slice(127+N, s1 + 1)`，compare 标签 `128–` → `(128+N)–`，「共跳过 51 行」→「共跳过 (51+N) 行」）。跳过区首行断言（`弹层基础设施`注释 + `dispVal`）仍成立。
   - 段 5（secHR）：`talent.js:171` 为同行内联改动，行数不变，不改脚本；若实施时改成多行，段 5 的 `fnClose` 为锚点定位，仍不改脚本（只需确认比对通过）。
   - 段 6 否定检查：新增注释不得含 `modIx` 子串；不得新增 `function deptWorkbench` 定义。
   - 段 7 镜像 md5：`hq.js` / `talent.js` 镜像与事实源一致（第 1 步已同步）。
5. **测试**：`cd ~/workspace/game-dev/sandbox && ./test-all.sh`（Vitest 全量 + `check-hq-talent.mjs` + 冒烟 15/15）；`node tests/e2e/v216-verify.mjs`（8899，§5.4）。
6. **`mobile-sections.js`（父级定，不擅自改）：** 该文件含 `secHQ` 的逐字副本（`deptTbl` / `mountTable` 调用点，实测 6 处命中），本版 `secHQ` 改动后即过期。默认随 twin 重新提取（v2.15 §2 的临时脚本法：改源为 `twin-repo/twin.html` 再提；**禁止直接跑 `build-mobile.py`**，它硬编码读 v1.6 的 `prototype/twin.html`，跑了会倒退）；重提后做 v2.15 同款去重检查（新增绑定一律函数内 `var`，不得新增顶层 `let`/`const`）并跑手机端冒烟 11/11。若父级定本批不重提，手机端总部总览保留 v2.15 行为（无占位、无反馈，功能不坏），须写进发布报告。
7. **发布**（发布组，按六步版本流程）：完整测试 → 版本归档 `versions/v216/index.html` → 根目录 `index.html` 更新为正式发布版（twin 仓库流程第 4 步自 v2.14 起为「`twin.html` 即正式版，根 `index.html` 不动」——按 v2.15 实测结论执行，不复述手机仓库流程）→ 更新日志（`CHANGELOG.md`，§3.3）→ 发布 GitHub Release（含版本号、发布日期、更新说明、可下载文件）。

---

## 8. 规格外风险（请父级复核，不属于开发组施工范围）

1. **任务书前提勘误（§1.1）：** 加载前点击在现行代码里几乎不可达（空 div 高度为 0），本版修的是「无状态、无反馈」，不是「找回一次被丢弃的有效点击」。若父级坚持「加载前点一下也要打开对应部门」，须另立版本做同步渲染 + 升级 Tabulator 的双渲染方案。
2. **诉讼记录过期后 tier 仍为 2 档（§2.3(e)）：** 有意行为（判决未履行 ≠ 公示结束），但玩家视角可能视为「过期了还没掉档」。建议发布说明里写明，或由父级复核是否改为过期即剔除。
3. **税务处罚联动只覆盖 `SIM.tax.history` 路径（§2.5）：** 若税务缴纳存在其他不写 history 的路径，该路径缴清后公共记录永久困在 B 路。须父级确认税务缴纳是否只有这一条路径；如有，须另立版本补联动。
4. **`advanceDays` 单次 emit 是既有行为：** 快进 90 天时中间日的 `creditProcessRepairs` / 年度评定等同样只跑落点日一次，本版 expiry 与之同口径（§2.4 一致性判据只要求落点日终态一致）。若将来有「逐日必跑」的流转需求，须先修 `advanceDays` 的事件粒度，不在本版动。
5. **`mobile-sections.js` 是否本批重提待父级定（§7.6）：** 不定则手机端总部总览保留 v2.15 行为。
6. **`check-hq-talent.mjs` 须同步改行号（§7.4）：** `N` 值须开发组实施后按实测填写（公式 `127+N` 已定死，非口径待定）。
7. **失败重试无按钮：** 失败占位文案未给重试按钮（有意：避免在占位里加交互引出新状态机）；用户点页签重进即重试（`_assetPromises` 已清理）。若父级想要占位内「点一下重试」，须另加状态，不在本版做。
8. **旧档 catch-up 的 ledger 日期：** v2.16 读入含已过期记录的旧档时，`creditRestore` 当场翻转并写 `公示期满` 流水，`day` 为读档日而非 `publicUntil`（不回填）；对账时注意这不是回填，是执行日口径。
9. **B1 复算 oracle 须同步改（§5.3）：** 当前 B1 fixture 无公共记录，改 oracle 是防未来 fixture 假红；若开发组漏改，未来含过期记录的 fixture 会在 `feed.publicActive` 上假红。
