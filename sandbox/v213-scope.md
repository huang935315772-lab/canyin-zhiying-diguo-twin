# twin v2.13 实施规格 · 工作台深链修复

> 状态：规格（系统组侦察出品，2026-12-11）。开发组按此规格写代码，不许自由发挥。
> 范围只动 `sandbox/hq.js`（`openWorkbenchMod` 一处）、`sandbox/wb.js`（`deptWorkbench`
> 加第 4 可选参数）、`sandbox/save.js`（版本字串 3 处）、测试文件（见 §8）。
> 不写代码、不碰 `twin.html`（集成组按 §9 拼版）、不改任何源码以外的文件。
> 依据：现行源码 `hq.js`、`wb.js`、`suite.js`、`competition/rivals.js`、`dish/dish-ui.js`、
> `save.js`、`twin-repo/twin.html`（v2.12，38,043 行）、`twin-repo/scripts/build-twin.mjs`、
> `twin-repo/scripts/check-hq-talent.mjs`、`twin-repo/vendor/tabulator.min.js`（v6.7.1）、
> `sandbox/tests/unit/harness.js`、`sandbox/tests/unit/hq-workbench-header.test.js`、
> `sandbox/tests/e2e/v211-verify.mjs`、`twin-repo/CHANGELOG.md`（v2.12 已知问题条目）。
> 文中「实测行号」指 2026-12-11 侦察时 `~/workspace/game-dev/sandbox/` 与
> `~/workspace/twin-repo/twin.html` 的实际行号；开发组动手前先复核锚点字符串，
> 行号漂移 1–2 行以锚点为准，超过 5 行停下向系统组确认。

## 0. 现状核实（开发前已确认的事实，规格建立在其上）

### 0.1 同名覆盖：运行时生效的 `deptWorkbench` 只有一个，是 wb.js 版

- `sandbox/hq.js:188` 定义 `deptWorkbench(B, d, modIx)`：`modIx` 是 `d.mods` 下标，
  渲染模块按钮并调 `renderMod`（旧版工作台，无 16 项导航）。
- `sandbox/wb.js:65` 定义 `deptWorkbench(B, d, navIx)`：`navIx` 是 `WBNAV`（16 项导航）
  下标，入口处 `wbMod = 0`（`wb.js:67`），`nav === '部门工作台'` 时走 `wbHome`，
  用 `wbMod` 定位 `d.mods` 里的模块。
- `twin.html`（v2.12）实测：`function deptWorkbench` 出现 **1 次**（twin 2834 行，wb.js 版）；
  `function openWorkbenchMod` 出现 1 次（twin 2757–2769 行，与 `hq.js:176-187` 逐字一致）；
  `function secHQ` 出现 1 次（twin 2710 行）。hq.js 版 `deptWorkbench` **未拼入 twin**。
- 拼版机制（`build-twin.mjs` BLOCKS）：`wb.js` 在 BLOCKS 内（start 为
  `/* ================= 部门工作台（sandbox/wb.js 拼入…） ================= */`，
  end 为财务真实化头注释），走自动同步；`hq.js` / `talent.js` **不在 BLOCKS 内**
  （`build-twin.mjs:103` 注释明写），无自动同步，靠 B3 手工段 + `check-hq-talent.mjs`
  防漂移。加载顺序问题不存在：同名函数在 twin 里根本没有两份，无所谓谁后加载；
  事实是 hq 版缺席、wb 版独占。
- 结论：任何经 `openWorkbenchMod` 传进去的第 3 个参数，都会被当成 `navIx` 读。

### 0.2 调用链时序：`openWorkbenchMod` 实际渲染两次，第二次决定最终落点

`hq.js:176-187` 现行代码（twin 2757–2769 行逐字一致）：

```js
function openWorkbenchMod(deptId, sp) {
  var d = (typeof deptById === 'function') ? deptById(deptId) : null;
  if (!d || !Array.isArray(d.mods)) return false;
  var ix = -1;
  for (var i = 0; i < d.mods.length; i++) if (d.mods[i].sp === sp) { ix = i; break; }
  if (ix < 0) return false;
  curDept = d;
  if (typeof openSheet === 'function') openSheet('hq', d.name);
  var B = (typeof $ === 'function') ? $('#sheetBody') : null;
  if (B) deptWorkbench(B, d, ix);
  return true;
}
```

- 第 1 次渲染在 `openSheet('hq', d.name)` 内：`suite.js:61-66` 的 `openSheet` 先 `closeSheet()`
  （`cleanupBody()` 销毁旧 `sheetTable`），再 `renderSection(k, DEF[k])`，其中 `DEF.hq = '部门总览'`，
  即 `renderSection('hq', '部门总览')` → `secHQ(B, '部门总览')`。`secHQ`（`hq.js:130-135`）：
  `tab` 是 `'部门总览'` 不是 `'总部总览'`，故 `hq.js:131` 的清零行不触发；`curDept` 已是 `d`，
  走 `if (curDept) { setTabs([...], ''); return deptWorkbench(B, curDept, 0); }`——
  即 wb.js 版 `deptWorkbench(B, d, 0)`：`wbNav = 0`（部门工作台）、`wbMod = 0`（首模块）。
  第 1 次渲染恒落在首模块，与目标无关。
- 第 2 次渲染是 `openWorkbenchMod` 自己的 `deptWorkbench(B, d, ix)`，同样调到 wb.js 版，
  `ix` 被当成 `navIx`。最终落点由这一次决定。
- 本批**不优化掉第 1 次渲染**：`openSheet` 拥有弹层开关、`cleanupBody`、标题初值，
  绕开它会另起一套开层逻辑，回归面更大。两次渲染是既有行为，测试只断言最终态。

### 0.3 调用点全站核查：只有两处，都是 `go:` 字符串经 `onclick` 执行

- 全站 grep（`sandbox/` 全部 `*.js` / `*.mjs` / `*.html`，含 `tests/`、`build-out/`；
  另 grep `twin-repo/twin.html`）：`openWorkbenchMod` 的生产代码调用点只有
  `competition/rivals.js:1189-1190` 两处。其余命中全是测试与审计脚本：
  `tests/e2e/v211-verify.mjs:158-160`（直达验收）、`tests/unit/*` 注释提及、
  `copyaudit-*.mjs` / `stage2-fix-verify.mjs` 等审计脚本直接调 `deptWorkbench`
  （不经 `openWorkbenchMod`）。
- 两处调用点不在 JS 里直接写函数调用，而是 `rivalSuggestions()` 返回的 `go:` 字符串
  （`rivals.js:1189`：`go: "openWorkbenchMod('exp','expops')"`；
  `rivals.js:1190`：`go: "openWorkbenchMod('ops','dishes')"`），由
  `rivalIntelHTML`（`rivals.js:1204`）拼成
  `'<button class="actBtn" onclick="' + s.go + '">'` 后在浏览器里执行。
  没有 `eval`、没有 `onclick` 拼接以外的调用形式；`go:` 字符串里也没有其他
  `openWorkbenchMod` 目标（其余 `go:` 是 `openSheet('market',…)` /
  `openSheet('stores',…)` / `openProfile(…)`，与本批无关，不动）。
- `rivals.js` 本身**不动**：调用点写法正确，错的是被调函数对序号的解读。

### 0.4 两个调用点的目标落点（`d.mods` 逐项数过，非推测）

| 部门 | `d.mods`（`hq.js` DEPTS 定义） | 目标 `sp` | `ix`（mods 下标） |
|---|---|---|---|
| `ops` 运营管理中心（`hq.js:4-6`） | 0 门店经营诊断系统 `diag`、1 区域运营、2 营业标准与评级、3 菜品研发 `dishes` | `dishes` | **3** |
| `exp` 拓展建设中心（`hq.js:38-40`） | 0 选址评估与工程督办 `expops`、1 选址与商圈、2 工程建设 | `expops` | **0** |

- `WBNAV`（`wb.js:4`，16 项）：0 部门工作台、1 组织架构、2 招聘配置、**3 部门预算**、
  4 项目管理、5 审批管理、6 培训管理、7 部门档案、8 人员编制、9 岗位管理、
  10 工资预算、11 绩效考核、12 任务管理、13 会议管理、14 工作报告、15 部门设置。
- 现网错误落点（已验证逻辑链）：「去看菜品」`ix = 3` → `wbNav = 3` → **部门预算**页，
  菜品研发模块一次也没渲染过；「去看选址」`ix = 0` → `wbNav = 0` → 部门工作台 +
  `wbMod = 0` → 选址评估模块，**碰巧正确**，但同样是错读序号（只是 0 撞上 0）。
- 目标模块的渲染入口（修复后必须真实走通，不是只改按钮高亮）：
  `dishes` → `renderMod`（`hq.js:690`）→ `dishWorkbenchHome(el, d, mod)`
  （`dish/dish-ui.js:449`）；`expops` → `renderMod`（`hq.js:956`）→ 选址评估表
  （含 v2.11 盯梢标记与「付定金锁点」按钮）。

### 0.5 `check-hq-talent.mjs` 七段与本批的交集（改前先读懂，否则必红）

校验脚本 `twin-repo/scripts/check-hq-talent.mjs`，`test-all.sh` 第 3/4 步接跑，任一段失败 exit 1：

| 段 | 覆盖范围 | 与本批的关系 |
|---|---|---|
| 段 1 helpers | `_assetPromises` → `mountTable` 闭合 | 不动 |
| 段 2 hq-part1 | 总部头注释 → `openWorkbenchMod` 闭合；sandbox 取 `1–77 + 129–187` 拼接，**硬跳过 78–128 行**（`slice(77,128)`，断言跳过区首行含 `弹层基础设施` 且含 `dispVal`） | **本批改 `openWorkbenchMod`（`hq.js:176-187`）即改此段**。锚点是字符串（头注释、`function openWorkbenchMod(deptId, sp) {`、行首 `}` 闭合），行数增减不影响锚点；但**不得动 1–128 行**（见 §5），否则跳过区断言先红 |
| 段 3 hq-fin | 财务真实化头注释 → `renderMod` 闭合 | 不动（本批不改 `renderMod` 任何分支） |
| 段 4 talent-core | 人才头注释 → 人才管理（升级）标记 | 不动 |
| 段 5 secHR | `secHR` 全段 | 不动 |
| 段 6 否定检查（只查 twin.html） | `modIx` 出现 **0 次**；`function deptWorkbench` 出现 **1 次**；dishes 分支含 `dishWorkbenchHome(el, d, mod)`；finreport 分支含 `REPLAYUI.dayListButtonHTML`；secHR 离职风险行含 `data-prof` | **硬红线**：本批任何写进 twin.html 的新代码/注释里不得出现 `modIx` 这个子串（wb.js 是 BLOCKS 自动同步进 twin 的，hq.js 的 `openWorkbenchMod` 经 B3 进 twin）；也不得让 `function deptWorkbench` 变成 2 次（即不得把 hq.js 版拼进 twin） |
| 段 7 镜像检查 | `twin-repo/sandbox/{hq,talent}.js` 与 `~/workspace/game-dev/sandbox/{hq,talent}.js` 的 md5 一致 | 集成组同步镜像后才绿（见 §9） |

- 侦察时基线：`grep -c modIx twin.html` = **0**；`grep -c targetSp` 全站 = **0**
  （§1 定案的新参数名无任何既有冲突）；`twin-repo/sandbox/{hq,wb,talent}.js`
  与事实源 md5 一致（v2.12 刚同步过）。

### 0.6 版本字串与死函数（已核实，见 §4、§5）

- `save.js` 3 处 `v2.12`：`:4` 头注释、`:20` 注释、` :92` `var TWIN_GAME_VERSION = 'v2.12';`。
  `TWIN_SAVE_FORMAT = 1`（`save.js:91`）不动。`suite.js:332` 的 `V23 · 真实地图版`
  是手机游戏设置页，**不动**。
- `twin.html` 共 4 处 `v2.12`：`:13312` 设置页硬编码（不在任何 sandbox 源码里，
  v2.11/v2.12 同款陷阱）、`:15512` / `:15528` / `:15600`（拼入的 `save.js` 块，
  随 build-twin 自动变）。
- `legacyDeptApprCount`（`hq.js:77`）：全站 grep 只有定义、**0 调用**（含 twin.html
  与全部测试、审计脚本）。见 §5 定案。

## 1. 修复方案定案：wb.js `deptWorkbench` 加第 4 可选参数 `targetSp`

### 1.1 方案比较（侵入面与回归风险，定死一种）

| 方案 | 做法 | 侵入面 | 回归风险 | 结论 |
|---|---|---|---|---|
| A. 两步调：先 `deptWorkbench(B,d,0)`，再设 `wbMod` 并重渲 `wbHome` | 只改 `hq.js openWorkbenchMod`；调 `renderWb($('#wbBody'), B, d, deptX(d))` | 1 文件 | 高：`renderWb` / `deptX` 是 wb.js 内部函数，不是稳定入口；先渲首模块再重渲，中间态可被用户看到；harness 单文件测试里 wb.js 缺席时须另加守卫，分支变多 | 否决 |
| **B. 第 4 可选参数 `targetSp`（定案）** | `wb.js deptWorkbench(B, d, navIx, targetSp)`：入口 `wbMod = 0` 之后，若 `targetSp` 是 `d.mods` 里某项的 `sp`，则 `wbMod` 指向它；`openWorkbenchMod` 改调 `deptWorkbench(B, d, 0, sp)` | 2 文件，约 8 行 | 低：旧调用点一律不传第 4 参数，行为逐字不变；解析只在 `wbHome` 渲染前发生，一次渲染定落点；`targetSp` 非法时回落首模块，不抛错 | **采用** |
| C. 直调模块函数 | `dishes` 直调 `dishWorkbenchHome`，`expops` 无独立入口故另写分支 | 每新增一个深链目标就加一个特判 | 高：绕过工作台 chrome（模块按钮激活态、右侧待审批/项目栏）；`expops` 没有独立 home 函数，须现写；不可扩展 | 否决 |
| D. 删 hq 版 `deptWorkbench`、改拼版把它拼进 twin | 动 BLOCKS + 校验脚本 | 全站 | 极高：v2.12 路线 B 已否决重构收编（A），hq 版一旦进 twin 即出现 2 个 `deptWorkbench`，段 6 立红；且 hq 版无 16 项导航，全站工作台退化 | 否决，不重开 |

- 否决 A 的补充依据：`wbHome`（`wb.js:103-122`）渲染时读全局 `wbMod`；
  方案 A 的“先设后渲”在 `deptWorkbench` 入口 `wbMod = 0`（`wb.js:67`）面前无效，
  必须在 `deptWorkbench` 返回**之后**再设再渲——等于把一次跳转拆成“渲错一次 +
  纠正一次”，与 §0.2 的双重渲染叠加成三重渲染。方案 B 把目标带进同一次渲染，
  从根上消除“先错后纠”。
- 参数名定死为 **`targetSp`**，不得用 `modIx` / `modSp` 以外的任何含 `modIx` 子串的名字。
  段 6 对 twin.html 做子串计数（`count('modIx')`），`modIx` 出现在变量名、注释、
  甚至字符串里都会让校验报红。`targetSp` 全站 0 命中，无冲突。
  `openWorkbenchMod` 里现有的局部变量名 `ix` **保留**，不得改名为 `modIx`。

### 1.2 改动 1：`wb.js:65-67`（`deptWorkbench` 入口）

改前（`wb.js:65-67`）：

```js
function deptWorkbench(B, d, navIx) {
  if (typeof navIx === 'number') wbNav = navIx; else wbNav = 0;
  wbMod = 0;
```

改后：

```js
function deptWorkbench(B, d, navIx, targetSp) {
  if (typeof navIx === 'number') wbNav = navIx; else wbNav = 0;
  wbMod = 0;
  /* v2.13 深链：targetSp 是 d.mods 里某项的 sp（如 'dishes'），只在本次调用里
   * 把 wbMod 指过去；不是导航序号，不走 WBNAV。非法/缺失时保持 0（首模块），不抛错。 */
  if (typeof targetSp === 'string' && targetSp && Array.isArray(d.mods)) {
    for (var _ti = 0; _ti < d.mods.length; _ti++) {
      if (d.mods[_ti].sp === targetSp) { wbMod = _ti; break; }
    }
  }
```

- 位置定死：解析块插在 `wbMod = 0;` 之后、`const x = deptX(d);` 之前（`wb.js:68` 行前），
  即 `wbHome` / `renderWb` 执行前。插在别处（例如 `renderWb` 调用后）无效。
- 旧调用点逐一核对（全部不传第 4 参数，行为不变）：
  `hq.js:135`（`secHQ` curDept 分支，`0`）、`hq.js:159`（`#deptTbl` 行点击，`0`）、
  `wb.js:85`（导航按钮，`wbNav`）、`wb.js:116`（待审批批准后，`0`）、
  `wb.js:163`（项目进度更新后，`4`）、`wb.js:170`（审批管理批准后，`5`）、
  `wb.js:236`（负责人任免后，`15`）、`delivery-center.js:294`（`0`）、
  `hq-workbench-header.test.js`（`0` 与 `[0,3,5,15]`）。`navIx` 为 3 时仍是部门预算
  （正常导航），只有经 `openWorkbenchMod` 进来的调用才带 `targetSp`。
- `d.mods` 缺失时（理论上不存在，DEPTS 14 个部门人人有 `mods`）：`Array.isArray` 守卫，
  `wbMod` 保持 0；`wbHome`（`wb.js:104`）已有 `d.mods[wbMod] || d.mods[0]` 兜底，
  双保险，不新增兜底。

### 1.3 改动 2：`hq.js:176-187`（`openWorkbenchMod`，只改最后一调）

改前（`hq.js:185`）：

```js
  if (B) deptWorkbench(B, d, ix);
```

改后：

```js
  if (B) deptWorkbench(B, d, 0, sp);
```

- 其余 11 行**一字不动**：`ix` 循环保留，只做存在性校验（`sp` 不在 `d.mods` 里时
  `ix < 0` 返回 `false`，不渲染、不改 `curDept`——注意 `curDept = d` 在校验之后，
  失败时 `curDept` 不受影响）；`openSheet('hq', d.name)` 保留（见 §0.2，
  第 1 次渲染恒落首模块是既有行为，最终落点由第 2 次调用决定）；
  `return true / false` 口径不变（v211-verify 的 `bad === false / ok === true`
  断言继续有效）。
- 注释处理：`hq.js:174-175` 的函数头注释（“openSheet 只认总览页签，工作台内模块须经
  deptWorkbench 按 sp 定位”）与改后行为一致，保留；可在 `deptWorkbench(B, d, 0, sp);`
  行尾追加一句行注释 `// v2.13：第 3 参恒为 0（部门工作台导航），目标模块走第 4 参 sp`，
  不得在注释里写 `modIx`。
- 本改动落在 `check-hq-talent` 段 2（hq-part1）内：开发组改完 sandbox 后，
  集成组按 §9 做 B3 式定点替换进 twin（twin 2757–2769 行处），再跑校验全绿。
  段 2 的锚点（头注释、函数签名、行首 `}`）不受 1 行改动影响；行数不变（1 行换 1 行），
  段 2 的 `129–187` 行窗不漂移。

### 1.4 不改清单（本节之外的函数一律不动）

- `suite.js` 的 `openSheet` / `renderSection` / `secHQ` 不动；`secHQ:131` 的
  `curDept = null` 不动（见 §3，它是另一根因的领地，本批不碰）。
- `rivals.js` 两处 `go:` 字符串不动；`rivalIntelHTML` 的 `onclick` 拼法不动。
- `hq.js` 版 `deptWorkbench`（`:188` 起）不动、不删、不拼进 twin（v2.12 路线 B 定案维持）。
- `renderMod` 各分支不动（`dishes` `:690`、`expops` `:956`、`diag` `:1057`、
  `ceohub` `:477-630`）；`dishWorkbenchHome`（`dish/dish-ui.js:449`）不动。
- `WBNAV` 16 项顺序、`DEPTS` 的 `mods` 顺序、任何数值口径不动。

## 2. 调用点 → 预期落点对照表与验证

| 调用点（按钮） | 触发来源 | 预期落点（修复后最终态） | 现网错误落点 |
|---|---|---|---|
| 「去看选址」`openWorkbenchMod('exp','expops')`（`rivals.js:1189`） | 竞品情报 → 应对建议（`site` 进行中） | 部门：**拓展建设中心**；导航：`WBNAV[0]` **部门工作台**（`wbNav = 0`）；模块：`mods[0]` **选址评估与工程督办**（`wbMod = 0`）；`#modBody` 内含 `<h4>选址评估与工程督办</h4>` 与候选铺位表 | 同上（碰巧正确，但机制是错的） |
| 「去看菜品」`openWorkbenchMod('ops','dishes')`（`rivals.js:1190`） | 竞品情报 → 应对建议（`dish` 进行中） | 部门：**运营管理中心**；导航：`WBNAV[0]` **部门工作台**（`wbNav = 0`）；模块：`mods[3]` **菜品研发**（`wbMod = 3`）；`#modBody` 内含菜品研发页（`dishWorkbenchHome` 渲染结果，标题 `菜品研发`） | 部门预算（`wbNav = 3`，`wbMod = 0`） |

- 落点三要素缺一不可：部门名（`#sheetTitle`）、导航序号（`wbNav`，恒为 0）、
  模块序号与标题（`wbMod` + `#modBody` 的 `<h4>`）。只看标题会漏掉“导航错位但模块
  标题碰巧对上”的情况；只看 `wbMod` 会漏掉 `openSheet` 第 1 次渲染的干扰。
  单元断言与浏览器实测都按三要素写（见 §8）。
- 边界：`openWorkbenchMod('exp','dishes')`（`dishes` 不在 `exp.mods` 里）、
  `openWorkbenchMod('ops','nope')`、`openWorkbenchMod('nope','expops')` 均返回 `false`，
  且 `curDept` / `wbNav` / `wbMod` 保持调用前的值（不渲染、不跳页）。

## 3. ceohub 部门行点击：根因已定案，不同根，留待后续

### 3.1 结论先行

- **Verdict：不同根，本批不修，留待后续（v2.14 候选）。** v2.12 `CHANGELOG.md`
  已把它记为已知问题（末条），原文定性“根治属深链类问题，留待后续版本”；
  本节的侦察结论与之一致，并补上精确到行号的根因与修法草案，后续版本无需重新侦察。
- “同属深链类”不等于“同根”：任务简报对“同根”的定义是
  “都是 `deptWorkbench` 同名覆盖 / 序号错位类问题”。ceohub 问题的机制是
  **状态清零**（`secHQ` 无条件 `curDept = null`），不涉及同名覆盖，也不涉及序号错位。
  两处落点丢失的表层症状相同（都回到总览），但故障点、故障函数、修复点完全不同，
  合并进同一批会扩大回归面（§3.4 的调用点依赖 `secHQ:131` 的清零语义）。

### 3.2 根因（已逐行证实，非推测）

故障链（`hq.js`）：

1. ceohub 分支（`hq.js:477-630`）的部门行点击处理器（`:625-627`）：
   ```js
   el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
     const target = deptById(tr.dataset.ceoDp);
     if (target) { curDept = target; if (typeof renderSection === 'function') renderSection('hq', '总部总览'); }
   }));
   ```
   意图：`curDept = 目标部门`，再进该部门工作台。
2. `renderSection('hq', '总部总览')`（`suite.js:68`）→ `secHQ(B, '总部总览')`。
3. `secHQ`（`hq.js:130-131`）首行即：
   ```js
   if (tab === '总部总览') curDept = null;
   ```
   **无条件清零**——刚设好的 `curDept` 在此被 wipe。随后 `hq.js:135` 的
   `if (curDept)` 分支走不到，函数直落总部总览渲染：`#sheetTitle = '行无疆总部'`、
   `#sheetSub = '14 大中心'`。与测试组报告的落点逐字吻合。
4. 该行 v2.11 / v2.12 双版本未动，故“双版本比对一致”；点击本身无报错、无白屏，
   只是落点错（与 v2.12 CHANGELOG 已知问题条目一致）。

同根同源的其余三处（同一行 `secHQ:131` 击碎的深链，全站 grep
`renderSection('hq', '总部总览')` 所得，`wb.js:84` 的 `bkHub` 除外——它先
`curDept = null` 再调，与清零语义一致，不受影响）：

| 调用点 | 位置 | 意图 | 现状 |
|---|---|---|---|
| 税务红线「处理」`act` | `hq.js:531`（ceohub flags 内） | 进财务管理中心工作台 | 被 wipe，回总览 |
| ceohub 部门行 `data-ceo-dp` | `hq.js:625-627` | 进对应部门工作台 | 被 wipe，回总览 |
| 「去财务核发 →」`#hrGoFin` | `hq.js:887`（五险一金分支） | 进财务管理中心工作台 | 被 wipe，回总览 |
| `dishUIGoWorkbench` | `dish/dish-ui.js:459-467`（门店菜单卡直达菜品研发） | `openSheet` + `curDept = ops` + 进运营中心工作台 | 被 wipe，回总览 |

### 3.3 `#deptTbl` 行点击处理器：已洗清，不是根因

任务简报要求核查的 `secHQ`（`hq.js:130` 附近）`#deptTbl` 处理器（`:156-160`）：

```js
B.querySelector('#deptTbl').addEventListener('click', e => {
  const rowEl = e.target.closest('.tabulator-row');
  if (!rowEl || !sheetTable) return;
  const rc = sheetTable.getRow(rowEl);
  if (rc) { curDept = rc.getData(); deptWorkbench(B, curDept, 0); }
});
```

逐项核查结论（均有证据）：

- **处理器真实生效**：监听器挂在 `#deptTbl` 容器上（`B.querySelector` 在
  `B.innerHTML` 写入后执行，元素存在）；Tabulator 渲染行在容器内部，事件冒泡可达；
  无其他处理器拦截（`#sheetWrap` 的点击处理器只在 `e.target.id === 'sheetWrap'` 时
  `closeSheet`；`keydown` 只处理 `Escape`；`secHQ` 的 Tabulator 配置里没有 `rowClick`，
  Tabulator 6 默认行点击不 `stopPropagation`）。
- **`sheetTable` 有效**：`mountTable('#deptTbl', …)`（`hq.js:141`）是全站仅有的两处
  `mountTable` 调用之一（另一处是 `talent.js:175` 的 `#empTbl`，只在人才总览打开时跑，
  与总部总览不并发）；`_tableSeq` 守卫（`hq.js:117-127`）不会被其他调用顶掉；
  `document.body.contains(el)` 在渲染时恒真。唯一缺口是**加载时序窗口**：
  Tabulator 是动态加载的（`ensureTabulator` → `vendor/tabulator.min.js`），
  表格建好前点击会因 `!sheetTable` 静默丢弃——这是非确定性的窗口，不是确定性复现，
  解释不了“双版本比对一致”的稳定复现，列为已知局限，不在本批改。
- **`sheetTable.getRow(rowEl)` 语义正确**：已读 `twin-repo/vendor/tabulator.min.js`
  （Tabulator v6.7.1）源码：`Table.getRow(e)` 调 `rowManager.findRow(e)`，
  其中 HTMLElement 分支为 `this.rows.find(t => t.getElement() === e)`；
  处理器传的是 `e.target.closest('.tabulator-row')`，即行元素的根节点，
  `findRow` 能命中，`rc.getData()` 返回该部门对象。随后
  `deptWorkbench(B, curDept, 0)` 调到 wb.js 版，`navIx = 0`（部门工作台）、
  `wbMod = 0`（首模块），落点正确——0 在两套序号系里恰好同义，无错位空间。
- **无冒泡重渲**：`deptWorkbench` 渲染后没有任何定时器或订阅会把 `secHQ` 再跑一遍；
  `mountTable` 的异步回调里有 `!document.body.contains(el)` 守卫，旧 `#deptTbl`
  被 `innerHTML` 替换后回调直接返回，不会把总览渲染回来。
- 因此：测试组报告的“点击总部总览的部门行后落点是总部总览本身”，指的是
  **ceohub「14 大中心执行力透视」表**（F1 验收项“部门行点击跳转”，见 §3.5），
  不是 `#deptTbl`。`#deptTbl` 处理器无错，不列入修复范围；
  v2.13 浏览器实测须补一次 `#deptTbl` 行点击正向验证（见 §8.4），
  以彻底关闭“是否还有第三处”的疑问。

### 3.4 修法草案（非本批执行，供后续版本照单施工）

- **禁用的修法**：直接删 `secHQ:131` 的 `if (tab === '总部总览') curDept = null;`。
  该行是“总部总览”页签的复位语义：用户在某部门工作台里点顶部页签「总部总览」
  （`setTabs` 绑 `renderSection(curSection, b.dataset.t)`，`hq.js:135` 前的分支），
  靠这一行回到总览。删掉它，用户将永远无法经页签回总览（只能点「← 返回总部总览」），
  是修一处坏一处。
- **草案首选**：改 4 处调用点，不改 `secHQ`。把
  `curDept = <目标>; renderSection('hq', '总部总览');`
  换成直接进工作台（`$` 与 `deptWorkbench` 均加 `typeof` 守卫，沿用 ceohub 分支既有写法）：
  ```js
  curDept = target;
  var _B = (typeof $ === 'function') ? $('#sheetBody') : null;
  if (_B && typeof deptWorkbench === 'function') deptWorkbench(_B, target, 0);
  ```
  其中 `target` 分别为：`hq.js:531` 的 `deptById('fin')`、`hq.js:627` 的 `target`、
  `hq.js:887` 的 `deptById('fin')`、`dish/dish-ui.js:463` 前的 `deptById('ops')`。
  直接调 `deptWorkbench` 时页签保持现状：进入 ceohub 时页签已是 4 项总部页签且无激活态
  （`secHQ` 的 `curDept` 分支调 `setTabs([...], '')`），不破坏页签状态；
  `bkHub`（`wb.js:84`）的回总览路径不受影响。
- **备选（不推荐）**：给 `renderSection` / `secHQ` 加第 3 参数透传目标部门，
  `secHQ` 里 `if (tab === '总部总览') curDept = (arg && arg.dept) ? arg.dept : null;`。
  多改一段校验段（`secHQ` 在段 2 内），且 `arg` 要穿过 `setTabs` 的页签点击回调，
  回归面大于草案首选。
- **复现步骤**（后续版本验收用，v2.13 测试组先按此复核现象仍在）：
  1) 打开 twin，进总部管理 → CEO 办公室 → 模块「CEO 经营指挥中枢」；
  2) 下拉到「14 大中心执行力透视（点击进入）」表，点任意一行（如「运营管理中心」）；
  3) 观察：标题仍为「行无疆总部」、副标题「14 大中心」（错）；正确应为标题
     「运营管理中心」、面包屑「行无疆总部 › 运营管理中心」、副标题为该部门使命。
  同款复现另三处：中枢红线预警里税务行点「处理」；人力中心五险一金页点
  「去财务核发 →」；任一门店菜单卡点直达菜品研发。4 处现象一致，修完须 4 处同验。

### 3.5 与校验段的关系（“F1 ceohub”到底指什么）

- 任务简报所说的“校验段 F1 ceohub”实为两处不同编号的交叉引用，澄清如下：
  `check-hq-talent.mjs` 没有 F1，只有段 1–7；**B3 补丁规格的 F1** 才是 ceohub 分支
  （`hq.js:477-630`，154 行，`v212-b3-patch-spec.md` F1）；在校验脚本里，
  ceohub 分支落在**段 3 hq-fin**（财务真实化头注释 → `renderMod` 闭合）内比对。
- 本批对 ceohub **零改动**：不改 `hq.js:477-630` 任何一行，不改 `secHQ`，
  故段 2、段 3 均不受影响；§3.4 草案若在后续版本执行，改的是 `renderMod` 内的
  3 处调用点（`hq.js:531 / 625-627 / 887`，段 3 内）与 `dish-ui.js:459-467`
  （BLOCKS 自动同步块内），届时须同步做 B3 式替换 + 跑校验全绿——与本批 §9 同款流程，
  不得跳步。

## 4. 版本字串清单（`v2.12` → `v2.13`，存档格式仍为 1）

沿用 v2.11 / v2.12 的做法（只改字串，不改任何存档逻辑；旧档可读）：

| # | 文件 | 行号 | 改前 | 改后 |
|---|---|---|---|---|
| 1 | `sandbox/save.js` | `:4`（头注释） | `…游戏版本 v2.12；` | `…游戏版本 v2.13；` |
| 2 | `sandbox/save.js` | `:20`（注释） | `gameVersion: 'v2.12',` | `gameVersion: 'v2.13',` |
| 3 | `sandbox/save.js` | `:92` | `var TWIN_GAME_VERSION = 'v2.12';` | `var TWIN_GAME_VERSION = 'v2.13';` |
| 4 | `sandbox/tests/unit/save.test.js` | `:94`（用例名）、`:97`、`:110`、`:125`、`:138`、`:431` | 6 处 `'v2.12'` / `v2.12` | 6 处改为 `v2.13`（`:249` 的 `'v9.9'` 是负向用例，**不动**） |
| 5 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:526`（用例名）、`:560`、`:582`、`:603`（注释）、`:606`、`:609` | 6 处 `v2.12`（`:526` 句式为“v2.4 导出档读入 v2.12”） | 6 处改为 `v2.13`（`:526` 改为“v2.4 导出档读入 v2.13”；其余为当前版本断言） |
| 6 | `twin-repo/twin.html` | `:13312`（设置页硬编码） | `<b>v2.12</b>` | `<b>v2.13</b>`（**集成组手工改**，不在任何 sandbox 源码里；v2.11/v2.12 同款陷阱，见 §9 第 7 步） |

- 不动：`TWIN_SAVE_FORMAT = 1`（`save.js:91`；另 `:153` / `:233` / `:430` / `:622`
  的格式注释与判断一字不动）；`save.js:830` 的保存 toast 读 `TWIN_GAME_VERSION`
  常量，自动变 `· v2.13`，不用改；`suite.js:332` 的 `V23 · 真实地图版`
  （手机游戏设置页，V23 已封存）；`tests/e2e/v211-verify.mjs:54` 的 `v2.11`
  断言（v2.11 历史验证脚本，归档不动）；`v212-b3-patch-spec.md` 与
  `v211-scope.md` 等历史规格文档里的 `v2.12`（归档记录，不动）。
- 验收门：拼版后 `grep -c 'v2.12' twin.html` 必须为 **0**；
  `grep -c 'v2.13' twin.html` 必须为 **4**（设置页 1 处 + 拼入的 `save.js` 块 3 处：
  twin `:15512` / `:15528` / `:15600` 的对应位置）。`CHANGELOG.md` 里的历史
  `v2.12` 条目不计入此门（那是发布记录文件）。

## 5. `legacyDeptApprCount`（`hq.js:77`）定案：本批不删

- 事实：全站 grep 只有定义、**0 调用**。函数本体 1 行：
  `function legacyDeptApprCount() { return DEPTS.reduce((n, d) => n + d.appr.length, 0); }`
  （`hq.js:77`，在段 2 hq-part1 的 `1–77` 半段内）。现行待审批计数走
  `apprCount()`（`secHQ` 总览）与 `APPR` 过滤（工作台各处），该函数无任何读者。
- **定案：本批不删。** 理由：删 1 行会让 `hq.js` 自 `:78` 起全部行号 −1，
  直接撞上 `check-hq-talent.mjs` 段 2 的硬编码行窗——脚本用
  `sbHq.slice(77,128)` 取跳过区并断言首行含 `弹层基础设施`，删行后该切片首行变成
  旧 `:79`（`sheetTable/sheetCharts…` 注释），段 2 先红；且 `sbSeg` 的拼接
  `slice(s0, 77)` / `slice(128, s1 + 1)` 也要同步改。任务简报要求“只删函数本体，
  不得扩大范围”，而删它必然扩大到校验脚本（至少 7 处数字与文案，见下），
  与约束冲突；该函数零副作用、零读者，留着无运行成本。
- 后续清理清单（v2.14 候选，屆时照单执行，无需重新侦察）：
  ① 删 `hq.js:77` 整行；② `check-hq-talent.mjs`：`slice(77,128)` → `slice(76,127)`、
  `slice(s0, 77)` → `slice(s0, 76)`、`slice(128, s1 + 1)` → `slice(127, s1 + 1)`，
  头注释与提示文案里的 `hq.js:78–128` → `77–127`、`78–79` → `77–78`；
  ③ 集成组按 §9 做 B3 式替换 + 跑校验全绿；④ 全站 grep `legacyDeptApprCount`
  确认 0 命中后再合入。

## 6. 不动项重申

1. **成都公交 OSM 现状**：成都公交线只有 30 条左右、地图上比较稀，是 OSM 数据现状，
   本批不动（v2.11 / v2.12 已知问题原样带过）。
2. **纯离线全国图，不接高德**：`china.pmtiles` 自托管、无密钥、无配额；高德密钥即便
   注册了也不启用。本批不碰任何地图数据源、瓦片与图层开关。
3. **RUN-13 不在本批**：云存档浏览器段在可直连环境的复跑仍待办，与深链无关。
4. **public 记录无自动到期流转**：既定口径，须经修复线流转；本批不加自动流转。
5. **68 店快进预算不放宽**：`sim-perf` lean 150ms 预算不变；墙钟负载窗口抖动属
   共享 VM 抢占的环境问题，不在本批以放宽预算“修掉”。
6. **玩家公司未上市**：`st.ipo` 恒 `null`。本批不碰 IPO 流程、股权结构、注册资本、
   资本事件映射（`capEventDaily` 第④段）与任何股价冲击带。
7. **V23 手机游戏封存不动**：仓库 HEAD 停在 `df896aa`，不发新版、不改动。
8. **hq.js 版 `deptWorkbench` 不删、不拼进 twin**（v2.12 路线 B 定案维持）；
   `WBNAV` / `DEPTS.mods` 顺序、选址立项 ¥116,000、任何数值口径不动；
   存档格式仍为 1（见 §4）。

## 7. 界面文案

- **本批预计无新文案**：修复只改落点，不新增按钮、标题、空态文案。两处深链按钮
  「去看选址」「去看菜品」与两处目标模块标题「选址评估与工程督办」「菜品研发」
  均为既有文案，一字不动。
- 逐条复查清单（供界面组按 `game_ui_copy_audit` 技能复核；以下均为既有文案，
  本批只确认它们在正确落点出现，不改写）：
  1. 「去看选址」——竞品情报应对建议按钮（`rivals.js:1189`），游戏世界内表述，无架构词。
  2. 「去看菜品」——竞品情报应对建议按钮（`rivals.js:1190`），同上。
  3. 「选址评估与工程督办」——拓展建设中心模块标题（`hq.js:40` / `renderMod :956`），同上。
  4. 「菜品研发」——运营管理中心模块标题（`hq.js:5` / `renderMod :690`），同上。
  5. 「部门工作台」——`WBNAV[0]` 导航名（`wb.js:4`），同上。
  6. 工作台页眉：标题 = 部门名、面包屑 = `行无疆总部 › 部门名`、副标题 = 部门使命
     （RUN-6 口径，`wb.js:78-80`），本批落点变化不改变页眉文案本身。
- 禁令重申（用户 2026-12-02 长期规则）：界面文案只写游戏世界里的事，不写架构词
  （三层架构、GOAP、Utility AI、决策引擎、规则引擎、状态机、LLM 等）与功能清单式副标题。
  本批新增的唯一代码注释（`wb.js` 解析块、行尾注释）是**代码注释**，不受界面禁令约束，
  但注释里同样不得出现 `modIx`（段 6 子串计数，见 §1.1）。

## 8. 测试清单

### 8.1 新文件 `sandbox/tests/unit/workbench-deeplink-v213.test.js`

沿用现行 harness（`tests/unit/harness.js`，`LOAD_ORDER` 第 11 行：
`['store.js', 'hq.js', 'wb.js', 'talent.js', 'expand.js', 'appr.js', 'cross.js', 'proj.js', 'life.js']`——
`wb.js` 在 `hq.js` 之后加载，与 twin 一致，`deptWorkbench` 以 wb.js 版为准；
`$` 按 `hq-workbench-header.test.js` 的 `installDollar` 模式桩，`#modBody` 等
选择器返回同一只假元素以便读回渲染结果）。

1. **选址直达**：`openWorkbenchMod('exp','expops')` 返回 `true`；
   `wbNav === 0`（`WBNAV[wbNav] === '部门工作台'`）、`wbMod === 0`；
   `#sheetTitle` 为 `拓展建设中心`；`#modBody` 内含 `选址评估与工程督办`。
2. **菜品直达（本批主断言）**：`openWorkbenchMod('ops','dishes')` 返回 `true`；
   `wbNav === 0`、**`wbMod === 3`**；`#sheetTitle` 为 `运营管理中心`；
   `#modBody` 内含 `菜品研发`。**回归断言**：`wbNav` 不得为 3（部门预算），
   `#sheetTitle` 不得为 `财务管理中心` 以外的任何部门（防串部门）。
3. **非法输入**：`openWorkbenchMod('nope','expops')` / `openWorkbenchMod('ops','nope')` /
   `openWorkbenchMod('exp','dishes')` 均返回 `false`，且调用前后 `curDept` / `wbNav` /
   `wbMod` 不变（先合法调一次记下三值，再非法调，对比）。
4. **旧调用点零回归**：`deptWorkbench(B, fin, 3)`（不传第 4 参）→ `wbNav === 3`
   （部门预算仍可正常进）、`wbMod === 0`；`deptWorkbench(B, fin, 4)` → `wbNav === 4`、
   `wbMod === 0`；`deptWorkbench(B, fin, 15)` → `wbNav === 15`、`wbMod === 0`；
   `deptWorkbench(B, ops, 0)` → `wbNav === 0`、`wbMod === 0`（首模块默认）。
5. **`targetSp` 容错**：`deptWorkbench(B, ops, 0, '不存在的sp')` → `wbMod === 0`，
   不抛错；`deptWorkbench(B, ops, 0, null)` / `(…, '')` / `(…, undefined)` →
   `wbMod === 0`。`deptWorkbench(B, ops, 0, 'diag')` → `wbMod === 0`
   （`diag` 是 `mods[0]`，与默认同值，借此验证解析走的是 `sp` 匹配不是下标直写）。
6. **双重渲染最终态**：在 harness 里桩 `openSheet` 为记录调用的空函数后调
   `openWorkbenchMod('ops','dishes')`，断言 `openSheet` 以 `('hq', '运营管理中心')`
   被调过一次，且最终 `wbMod === 3`（第 1 次渲染的首模块态不得残留）。
7. **版本字串**：`TWIN_GAME_VERSION === 'v2.13'`、`TWIN_SAVE_FORMAT === 1`
   （与 §8.2 的 `save.test.js` 改动互相独立，本文件只断言常量，不重复测保存流程）。

### 8.2 必须同步改的旧测试（不是新断言，是既有断言随版本字串失效）

- `tests/unit/save.test.js`：`:94` 用例名、`:97`、`:110`、`:125`、`:138`、`:431`
  的 `v2.12` → `v2.13`（`:249` 的 `'v9.9'` 不动）。
- `tests/unit/v25-reg-batch.test.js`：`:526` 用例名、`:560`、`:582`、`:603`（注释）、
  `:606`、`:609` 的 `v2.12` → `v2.13`。
- `tests/unit/hq-workbench-header.test.js`：**不动**（调 `deptWorkbench` 均不传第 4 参，
  断言的页眉/面包屑/副标题口径与本批无关；但全量跑时它必须继续通过——若它红了，
  说明 `deptWorkbench` 签名改动破坏了旧调用点，停下排查）。
- `tests/unit/competition-v211.test.js` 与 `capital-rival-events.test.js`：**不动**
  （`rivalSuggestions` 的 `go:` 字符串与资本映射均未改）。

### 8.3 新文件 `sandbox/tests/e2e/v213-verify.mjs`（Playwright，跑 `twin-repo/twin.html`）

以 `tests/e2e/v211-verify.mjs` 的写法为准（`page.evaluate` 直调 + DOM 断言 +
截图；`v211-verify.mjs` 本身是历史文件，**不动**，只抄模式）：

1. 版本：`window.TWIN_GAME_VERSION === 'v2.13'`；设置页「游戏版本」显示 `v2.13`；
   手动保存一次，toast 含 `· v2.13`。
2. 直达（`page.evaluate` 内调，与 v211-verify `:158-167` 同款）：
   `openWorkbenchMod('nope','expops') === false`；
   `openWorkbenchMod('exp','expops') === true` → 等 1500ms 后
   `#sheetTitle` 为 `拓展建设中心` 且 `#sheetBody` 内含 `选址评估与工程督办`；
   `openWorkbenchMod('ops','dishes') === true` → `#sheetTitle` 为 `运营管理中心`
   且 `#sheetBody` 内含 `菜品研发`、且左侧导航激活项为 `部门工作台`（不是部门预算）。
3. 全链路（强制 rivals 状态，复用 v211-verify 的 `poachSim` 式做法）：
   往 `rivalState()` 压入一条进行中 `dish` 动作与一条进行中 `site` 动作，
   `renderSection('market', '竞品情报')`，点「去看菜品」→ 落点同第 2 条；
   再回情报页点「去看选址」→ 落点同第 2 条。两按钮的 `onclick` 走真实点击，
   不是 `evaluate` 直调。
4. `#deptTbl` 正向验证（§3.3 的收尾）：进总部管理 → 总部总览，等
   `.tabulator-row` 出现后点第 2 行（如「运营管理中心」），断言落点为该部门工作台
   （标题 = 部门名、导航 = 部门工作台、首模块渲染），证明 `#deptTbl` 处理器无错。
5. ceohub 已知问题复核（**只记录、不设通过门**）：按 §3.4 复现步骤点 ceohub 部门行，
   断言落点**仍为**总部总览（标题 `行无疆总部`、副标题 `14 大中心`），截图存档，
   记为 `KNOWN-ISSUE ceohub-deeplink`——本批不修，故此处“复现成功”即为预期结果；
   若它忽然落点正确（有人顺手修了），测试须报红并停下（说明有计划外改动进了 twin）。
6. 零 pageerror、零 console error（与 v2.11 / v2.12 同口径；地图图层类 benign 噪音
   按 v211-verify 的既有过滤口径排除，不得放宽）。

### 8.4 全量门（与 v2.12 持平，不得放水）

- Vitest 全量：1075 通过 / 0 失败 / 1 预期失败（既有
  `bank-invariants.test.js:330` 的 `test.fails`）+ 本批新增
  `workbench-deeplink-v213.test.js` 全部通过（新增用例数以实际为准，写入 CHANGELOG）。
- `node scripts/check-hq-talent.mjs` 全绿（7 段；特别看段 2 与段 6）。
- 冒烟 15/15（`tests/e2e/twin-smoke.mjs`，`test-all.sh` 第 4/4 步）。
- `node scripts/build-twin.mjs --check` 0 不同步块（跑在写盘之前）；另
  `grep -c modIx twin.html` = 0（段 6 的独立复核，不依赖校验脚本本身）。
- `sim-perf` 通过（68 店 lean 150ms 预算不放宽；本批无模拟改动，预期无波动，
  若红先查环境抢占再查代码）。

## 9. 集成与发布流程（开发组只做到 sandbox，之后按顺序交棒）

1. **开发组**：改 `sandbox/hq.js`（§1.3，1 行）、`sandbox/wb.js`（§1.2，约 7 行）、
   `sandbox/save.js`（§4，3 处）、测试（§8.1 新文件 + §8.2 两处旧文件）。
   改完先在 sandbox 跑 `npx vitest run tests/unit/workbench-deeplink-v213.test.js
   tests/unit/save.test.js tests/unit/v25-reg-batch.test.js
   tests/unit/hq-workbench-header.test.js`，全绿再交棒。
2. **镜像同步**（集成组）：`cp` 事实源到 twin 仓库镜像——
   `sandbox/hq.js`、`sandbox/wb.js`、`sandbox/save.js`、
   `sandbox/competition/rivals.js`（本批未改，但同步时一并核对 md5）、
   相关测试文件 → `twin-repo/sandbox/`。教训（v1.8）：`build-twin.mjs` 读的是
   **twin 仓库内 `sandbox/` 镜像**，不是 `~/workspace/game-dev/sandbox/`；
   不同步镜像就拼版，构建会静默报“已是最新”。
3. **`build-twin.mjs --check`**（集成组，twin 仓库根目录）：先 `--check`，
   确认 `wb.js` 与 `save.js` 两块待同步；再跑写盘。`hq.js` 不在 BLOCKS 内，
   本步管不到它，是正常的，不得因此把 `hq.js` 塞进 BLOCKS（v2.12 路线 B 定案）。
4. **B3 式定点替换**（集成组）：把 sandbox `hq.js:176-187` 的 `openWorkbenchMod`
   整段精确替换进 twin.html 对应处（v2.12 位置：twin 2757–2769 行，紧贴
   wb.js 块 start 标记之上；以 `function openWorkbenchMod(deptId, sp) {` 与
   行首 `}` 锚点定位，不写死行号）。本批只换这 1 处、1 行实质改动；
   替换前后整文件行数不变（1 行换 1 行）。
5. **设置页硬编码**（集成组，手工）：twin.html `:13312` 的 `<b>v2.12</b>` → `<b>v2.13</b>`。
   这是 v2.11 / v2.12 两度踩中的陷阱（不在任何 sandbox 源码里，build-twin 管不到），
   必须单独列一步，不得 assumed 已随 `save.js` 块变掉（`save.js` 块只覆盖
   twin `:15512` / `:15528` / `:15600` 三处）。
6. **`check-hq-talent.mjs` 全绿**（集成组）：`node scripts/check-hq-talent.mjs`，
   7 段全绿才继续；段 2 红先查 B3 替换是否逐字一致，段 6 红先查 `modIx` 是否
   漏进 twin（见 §1.1），段 7 红先查镜像 md5（回第 2 步）。
7. **`test-all.sh`**（`sandbox/` 下一键）：Vitest 全量 + 防漂移校验 + 冒烟 15/15，
   汇总三项全 0 才继续。注意 `test-all.sh` 的冒烟跑的是
   `ui-framework/prototype/twin.html`（可能滞后数个版本，AGENTS.md 已记教训），
   故冒烟通过后还须另起服务跑 **`twin-repo/twin.html`** 做 §8.3 的浏览器实测，
   不得以原型冒烟代替。
8. **CHANGELOG**（发布组）：`twin-repo/CHANGELOG.md` 顶部加 `## v2.13 - 2026-12-11`
   条目：深链修复（§1–§2）、版本字串、测试数；**已知问题原样带过 4 条**：
   成都公交 OSM 现状、public 记录无自动到期流转、68 店快进墙钟抖动、
   **ceohub 部门行点击落点为总部总览（§3，本批未修，留待后续）**——
   不得把 ceohub 写成已修复，也不得删掉该条。
9. **归档与发布**（发布组，按六步版本流程）：测试通过的 HTML 存
   `versions/v213/index.html`；根目录 `index.html` 更新为正式发布版；
   发 GitHub Release（版本号、发布日期、更新说明、可下载文件）。
   版本号核对四方一致：`save.js` 常量、`twin.html` 设置页、`TWIN_GAME_VERSION`
   运行时值、手动保存 toast——四处皆为 `v2.13`。

## 10. 口径冲突裁决

- **C1 「去看选址」现网碰巧正确，要不要修？** 修。现网正确是 `0 == 0` 的巧合，
  不是正确实现：一旦 `exp.mods` 顺序调整（例如选址评估不再是首模块）或
  `WBNAV` 顺序调整，落点立刻错位。本批的修法（`targetSp`）让两个调用点走同一条
  正确路径，不再依赖序号巧合；§8.1 用例 1 把“碰巧正确”变成“断言正确”。
- **C2 为什么不直接删 `secHQ:131` 顺手修掉 ceohub？** 见 §3.4：该行是「总部总览」
  页签的复位语义，删掉会反向破坏页签回总览；且 ceohub 与本批不同根（§3.1），
  按任务规则留待后续。后续版本按 §3.4 草案改 4 处调用点，不动 `secHQ`。
- **C3 为什么不把 hq.js 版 `deptWorkbench` 删掉、一了百了？** v2.12 路线 B 已裁决：
  hq 版是 sandbox 单文件测试的回落定义（`hq-workbench-header.test.js` 第二个
  describe 只加载 `hq.js`，断言副标题回落分支），删掉会杀掉该测试；且 twin 里
  本来就没有它，删它对现网零影响。维持现状。
- **C4 `openWorkbenchMod` 的 `ix` 循环是不是多余了？** 不是。第 4 参 `targetSp`
  的解析在 wb.js 侧只做“找到就指、找不到回落首模块”，不返回成败；
  `openWorkbenchMod` 的 `ix < 0 → false` 是唯一的存在性校验与失败出口
  （v211-verify 的 `bad === false` 断言依赖它），保留。
- **C5 本批是否引入任何新 `sp` 值或新模块？** 否。`dishes` / `expops` 均为既有
  `sp`；`targetSp` 只读既有 `sp`，不新增、不改名、不改顺序。
