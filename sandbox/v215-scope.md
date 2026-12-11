# twin v2.15 定案规格：curDept null 修复 + mobile-sections.js 重提 + 用例 1 真实渲染 + S5 文案 + CEO 标题收紧

> 系统组（侦察）出具。开发组按此规格施工，不自行改口径。
> 基线：v2.14 已上线（`TWIN_GAME_VERSION v2.14`，线上 md5 `e8c8f6256690660e382324c781cd4193`）。
> 事实源唯一来源：`~/workspace/game-dev/sandbox/`；镜像 `~/workspace/twin-repo/sandbox/`。
> 本文档行号无特别说明均为 **v2.14 基线实测行号**（本轮实测，非沿用 v214-scope 的旧号；
> v214-scope 里多处行号已随 v2.14 的删行/扩行移位，见各节「实测行号」）。
> 只做侦察与规格，不改任何源码。

---

## 0. 结论先行（给开发组的定案）

| # | 项 | 定案（一句话） | 主改文件 |
|---|---|---|---|
| 1 | curDept null | **修法 B**：`openWorkbenchMod` 内 `openSheet` 之后再置一次 `curDept = d`（`hq.js:182` 后加 1 行）；S5（`immersion-ui.js:1087` 后）与 dish 回落（`dish-ui.js:463-465`）各按同款 pattern 单独修；**不改 `secHQ` 清零行、不改两处 DEF** | `hq.js`、`immersion-ui.js`、`dish/dish-ui.js` + 新测试文件 |
| 2 | mobile-sections.js | **重提，但不许直接跑 `build-mobile.py`**（它硬编码读 v1.6 的 prototype/twin.html，跑了会倒退）；改指源文件为 `twin-repo/twin.html` 再提，输出到 `twin-repo/mobile-sections.js` + `mobile.html`；4 处旧快照（S1/S2/S3/S6）随之刷新 | `twin-repo/mobile-sections.js`、`twin-repo/mobile.html`（生成物） |
| 3 | 用例 1 真实渲染 | v214 测试用例 1 的内联 eval 改为**真实渲染 ceohub**：调 shipped `renderMod`，用解析 `<tr data-ceo-dp>` 的 FakeEl 捕获真实点击处理器并触发；新文件 `tests/unit/workbench-deeplink-v215.test.js`，v214 文件不动 | 新测试文件 |
| 4 | S5 文案 | hint / note 的「去银行贷款页」改成指向真实落点（财务管理中心工作台首页，「银行与融资」在里面再点一次）；落点本身不变（`wbMod=0` 三级财务核算） | `immersion.js:791`、`:1939` |
| 5 | CEO 标题 | `mods[0].t` 由「CEO 经营指挥中枢」改为「CEO 经营总览」；同步改两处代码注释；无存档/测试硬依赖 | `hq.js:5`、`:477` 注释 |
| 6 | 版本字串 | `save.js` 3 处 + `save.test.js` 6 处 + `v25-reg-batch.test.js` 6 处 + `workbench-deeplink-v213.test.js` 2 处（本轮新发现）→ `v2.15`；`twin.html` 设置页 `<b>v2.14</b>`（`:13333`，锚点定位）手工改 | 见 §6 |
| 7 | 风险 | `check-hq-talent.mjs` **会被触动**：段 2（`openWorkbenchMod` 与 CEO 标题都在比对区内）、段 3（ceohub 注释）、段 6（新注释禁 `modIx`）；集成后必须全绿 | 见 §7 |

---

## 1. curDept null（v2.13 既有行为，v2.14 未修掉）

### 1.1 实测：两处 DEF 不一致（根因）

| 位置 | 代码 | 行号（实测） |
|---|---|---|
| `twin.html` 壳 `openSheet` | `const DEF = { stores: '门店总览', analysis: '损益总览', hq: '总部总览', supply: '库存监控', delivery: '今日订单', hr: '人才总览', market: '进行中活动', develop: '全国版图', city: '广州市场', settings: '' };` | `twin.html:2359`（函数起 `:2356`） |
| `sandbox/suite.js` `openSheet` | `const DEF = { stores: '门店总览', analysis: '损益总览', hq: '部门总览', supply: '库存监控', hr: '员工花名册', market: '进行中活动', develop: '全国版图', settings: '' };` | `suite.js:64`（函数起 `:61`，`renderSection(k, DEF[k] \|\| '')` 在 `:65`） |

- 两处 DEF 其余键也不一致（`hr`：twin「人才总览」vs suite「员工花名册」；twin 多 `delivery` / `city` 两键）。DEF 漂移是壳演进的旧账，本批只修 `curDept`，不对齐整表。
- `mobile-sections.js:489` 的 DEF 与 twin 一致（`hq: '总部总览'`），故手机端同病（见 §2）。

### 1.2 实测：清零逻辑的确切条件

- sandbox：`function secHQ(B, tab) {` 在 `hq.js:128`；清零行 `hq.js:130`：`if (tab === '总部总览') curDept = null;`；随后 `:131-133` 为具名页签（各先 `curDept = null`），`:134` 为 `if (curDept) { …; return deptWorkbench(B, curDept, 0); }`。
- twin：`function secHQ(B, tab) {` 在 `twin.html:2709`；清零行 `twin.html:2711`（与上行逐字一致）。
- **行号勘误**：v214-scope 通篇写的「`secHQ:131`」是 **v2.13 编号**（删 `hq.js:77` 之前清零行确为 `:131`）；v2.14 现行编号为 sandbox `:130`、twin `:2711`。v214-scope §2.1「`secHQ` 起 `:130`」亦差一行（实测起 `:128`，v2.13 时为 `:129`）。本规格以下均用现行号；旧文档提到的 `secHQ:131` 一律理解为「清零行」，不再逐字引用。
- 清零是**无条件**的：只要 `tab === '总部总览'`，无论 `curDept` 是谁设的、为何设的，一律清零。这是「总部总览」页签复位语义的支柱（v214-scope §2.2 的结论仍然成立），**禁用删除、禁用改条件、禁用加例外**。

### 1.3 实测：完整调用链（twin 已发布版）

`openWorkbenchMod`（sandbox `hq.js:175-186`；twin `twin.html:2756-2769`，逐字对应）：

```js
curDept = d;                                          // hq.js:181 / twin:2762
if (typeof openSheet === 'function') openSheet('hq', d.name);  // hq.js:182 / twin:2763
var B = (typeof $ === 'function') ? $('#sheetBody') : null;
if (B) deptWorkbench(B, d, 0, sp);                    // hq.js:184 / twin:2766
```

twin 里的执行序列：

1. `curDept = d`（目标部门已设）。
2. `openSheet('hq', d.name)` → `renderSection('hq', DEF['hq'])`，twin 的 `DEF['hq'] = '总部总览'` → `secHQ(B, '总部总览')` → **`twin.html:2711` 清零**，随后 `curDept` 为 null，直落总部总览渲染（`#sheetTitle = '行无疆总部'`）。
3. 直调 `deptWorkbench(B, d, 0, sp)` 再渲染一次目标模块——**可见落点正确**（`wbNav` / `wbMod` / 标题 / 面包屑全对），但 `curDept` 保持 `null` 返回。

sandbox 里同一函数**不触发**此 bug：`suite.js:64` 的 `DEF['hq'] = '部门总览'` ≠ `'总部总览'`，`secHQ:130` 不命中，`:134` 的 `if (curDept)` 分支直接进工作台首页。更关键的是**单元 harness 根本加载不了这条链**：`tests/unit/harness.js:11` 的 `LOAD_ORDER` 没有 `suite.js`，`openSheet` 在沙箱里是 `undefined`（`typeof` 守卫跳过），`renderSection` 是空桩 `() => {}`——所以 v213/v214 的单元测试全绿，而已发布 twin 照样带病。这是该 bug 连过两版未被发现的直接原因。

### 1.4 受影响 / 不受影响清单（twin 已发布版，逐一核实）

| 调用点 | 位置 | 是否受影响 | 原因 |
|---|---|---|---|
| S2 税务红线「处理」`openWorkbenchMod('fin','tax')` | `hq.js:530` | **是** | 经 `openWorkbenchMod`，链见 §1.3 |
| S3 「去财务核发 →」`openWorkbenchMod('fin','payroll')` | `hq.js:890` | **是** | 同上 |
| S4 `dishUIGoWorkbench()` → `openWorkbenchMod('ops','dishes')` | `dish/dish-ui.js:462` | **是** | 同上 |
| S6 壳待办「报税」`openWorkbenchMod('fin','tax')` | `twin.html:1868` | **是** | 同上（壳内手工改点，仍走同一函数） |
| 竞品情报「去看选址」「去看菜品」`go: "openWorkbenchMod('exp','expops')" / "openWorkbenchMod('ops','dishes')"` | `competition/rivals.js:1189-1190`（twin `:20959-20960`） | **是** | 同上；6 处生产调用点共用一个函数，一修全修 |
| S5 `immJumpTo('finance'/'bank-loan')` | `immersion-ui.js:1082-1093`（twin 内同款分支，以 `target === 'finance'` 为锚点） | **是** | 见 §1.6：`curDept = _fd` 在 `openSheet` **之前**，同样被 wipe；不走 `openWorkbenchMod`，须单独修 |
| S1 ceohub 部门行处理器 | `hq.js:624-631` | 否 | `curDept = target` 后直调 `deptWorkbench`，中间无 `openSheet` / `renderSection` |
| `#deptTbl` 行点击 | `hq.js:156-158` | 否 | 直调 `deptWorkbench`，不经过 `secHQ` |
| `#bkHub`「← 返回总部总览」 | `wb.js:91`、`hq.js:206` | 否（正确） | 先 `curDept = null` 再 `renderSection`，与清零语义一致 |
| 具名页签「组织架构 / 审批中心 / 跨部门系统」 | `hq.js:131-133` | 否（正确） | 各自先 `curDept = null`，是复位语义的一部分 |
| `cross.js:83`、`proj.js:210` 的 `renderSection('hq','审批中心')` | — | 否 | 具名页签，与本故障无关 |

**`curDept = null` 的实际危害**（不只是「状态不对」）：工作台渲染出来了，但应用认为「没有打开的部门」。此后任何经 `secHQ` `:134` 的 `if (curDept)` 分支重渲染的路径（例如某处调 `renderSection('hq', <非具名页签>)` 刷新）都会因 `curDept` 为 null 而跌回总部总览，把用户踢出工作台；且 v214 测试用例 2/3/5 断言的 `curDept === 'fin'` 在 harness 里成立、在真机上不成立（见 §1.3 末段）。复位回归不受影响：工作台内点页签「总部总览」时 `secHQ:130` 照常清零（已是 null 亦然），R1–R3（v214-scope §2.4）保持通过。

### 1.5 定案修法：二选一裁决（选 B）

**方案 A（否决）：对齐两处 DEF，把 `twin.html:2359` 的 `hq: '总部总览'` 改成 `'部门总览'`。**

- 否决理由有三：① 改的是 twin 壳内手工代码，不在 sandbox 事实源里，改完即制造第三个 DEF 变体（sandbox / twin / mobile-sections），后续仍须人肉同步；② 改变 `openSheet('hq', …)` 的全局默认语义——此后任何在 `curDept` 已设时调 `openSheet('hq', …)` 的调用点都会改落工作台而非总部总览（`secHQ:134` 分支），影响面须逐一排查全部 `openSheet('hq', …)` 调用点（壳待办、沉浸 `open` 闭包、dish 回落等），回归面大于修法本身；③ `'部门总览'` 在 twin 的 `setTabs` 页签体系里根本不存在，是 sandbox 旧快照的残留标签，用它当默认 tab 名属于以旧错盖新错。

**方案 B（定案）：`openWorkbenchMod` 内 `openSheet` 之后再置一次 `curDept`。**

- 改动（sandbox `hq.js:182` 之后加 1 行，注释同步说明原因；twin 段手工同步、镜像同步）：
  ```js
  curDept = d;
  if (typeof openSheet === 'function') openSheet('hq', d.name);
  curDept = d; // v2.15：twin 的 DEF['hq']='总部总览'，openSheet 经 secHQ 清零 curDept，须在此补置一次；sandbox DEF 为'部门总览'时此行无害
  var B = (typeof $ === 'function') ? $('#sheetBody') : null;
  if (B) deptWorkbench(B, d, 0, sp); // v2.13：第 3 参恒为 0（部门工作台导航），目标模块走第 4 参 sp
  ```
- 采纳依据：改动面最小（1 行，1 个函数，sandbox 事实源内）；6 处生产调用点一次全修；`secHQ` 清零行、两处 DEF、`openSheet` 语义、页签复位（R1–R3）全部不动；harness 里 `openSheet` 为 undefined 时第二行赋值无害，v213/v214 旧测试零改动；双渲染机制（先总览后工作台，v2.13 已接受）不变，只是第一次渲染后状态被补回。
- 备选写法（等价，不采用）：把 `curDept = d` 的首次赋值移到 `openSheet` 之后、只留一次赋值。效果相同，但 v2.14 的测试与注释都按「先设后调」写，删首次赋值会多改注释与阅读习惯；保留两次赋值、注释写清原因，更易复核。

### 1.6 S5 须单独修（不走 `openWorkbenchMod`）

- 现状（`immersion-ui.js:1082-1093`，v2.14 写法）：
  ```js
  if (target === 'finance' || target === 'bank-loan') {
    try {
      var _fd = (typeof deptById === 'function') ? deptById('fin') : null;
      if (_fd) {
        curDept = _fd;                                          // :1086，先设
        if (typeof openSheet === 'function') openSheet('hq', '总部管理');  // :1087，twin 里清零
        var _fB = (typeof $ === 'function') ? $('#sheetBody') : null;
        if (_fB && typeof deptWorkbench === 'function') deptWorkbench(_fB, _fd, 0);
      }
    } catch (e) {}
    return true;
  }
  ```
- 修法（同款 pattern，`:1087` 之后加 1 行 `curDept = _fd;`，附 v2.15 注释；`open` 闭包与 `'appr'` / `'rival'` 两分支不动）。
- 不走 `openWorkbenchMod` 的理由：S5 意图是「财务管理中心工作台首页」，无目标模块 sp；`fin.mods[0]`（三级财务核算）**没有 sp**（`hq.js:25`），`openWorkbenchMod` 遇缺失 sp 返回 `false` 不渲染；给 `mods[0]` 补 sp 再走深链是更大的数据改动，沿用 v214-scope §4.4「不扩展 `openWorkbenchMod` 签名」的裁决。

### 1.7 dish 回落分支须同步修（`dish-ui.js:463-465`）

- 现状（`dish/dish-ui.js:460-468`）：主路径 `:462` 走 `openWorkbenchMod`（随 §1.5 一起修好）；回落分支（`openWorkbenchMod` 不存在时）仍是旧三段式：
  ```js
  if (typeof openSheet === 'function') openSheet('hq', '总部管理');
  if (typeof deptById === 'function') { try { curDept = deptById('ops'); } catch (e) {} }
  if (typeof renderSection === 'function') renderSection('hq', '总部总览');
  ```
  此分支在 twin 里双错：`renderSection('hq','总部总览')` 既清零 `curDept`，又把视图渲染成总部总览（与直调 `deptWorkbench` 的主路径不一致）。
- 修法：把 `:465` 的 `renderSection` 一行换成直调（`typeof` 守卫全套保留）：
  ```js
  if (typeof deptById === 'function' && typeof deptWorkbench === 'function' && typeof $ === 'function') { try { var _dB = deptById('ops'); if (_dB) { curDept = _dB; deptWorkbench($('#sheetBody'), _dB, 0, 'dishes'); } } catch (e) {} }
  ```
  （`'dishes'` sp 直传：回落分支的意图本就是菜品研发模块；`deptWorkbench` 的第 4 参非法时回落首模块，不抛错。）
- 护栏：`dish-entry.test.js` 约 `:304-307`（测试名「门店菜单卡：带「去研发新菜」按钮…」）断言 `dishUIGoWorkbench()` 在**无 `openSheet` / `deptById` 的沙箱**里返回 `true`——新回落分支在该环境下因 `deptById` 为 undefined 被守卫跳过，仍返回 `true`，不断言。改完先跑该文件。
- 注释同步：`dish-ui.js:456-459` 的注释块须同步改写（说明 v2.15 回落改直调）；注释里**不得出现 `modIx` 子串**（`check-hq-talent.mjs` 段 6 计数，见 §7）。

### 1.8 v214-scope 勘误（§1.0.4 相关表述与实情不符）

以下三处表述均建立在「`openSheet` 调的是 `suite.js:61-66`、其 `DEF['hq']='部门总览'`」的前提上，**对 sandbox 成立、对已发布 twin 不成立**：

| 位置 | 原表述 | 问题 |
|---|---|---|
| v214-scope §1.0 步骤 4（`:45-50`） | 「`openSheet('hq', …)` 本身**不**触发清零——`openSheet`（`suite.js:61-66`）调的是 `renderSection(k, DEF[k])`，而 `DEF['hq'] = '部门总览'`……故 `secHQ:131` 不命中」 | twin 的 `DEF['hq']` 是 `'总部总览'`（`twin.html:2359`），`openSheet('hq', …)` 在 twin 里**会**触发清零 |
| v214-scope §1.5 注（`:196-197`） | 「`openSheet` 在此仅用于开弹层（`DEF['hq']='部门总览'`，不触发 `:131` 清零……）」 | 同上；S5 在 twin 里同样被 wipe |
| v214-scope §1.7 表行「`hq.js:182` `openWorkbenchMod` 内 `curDept = d`」 | 「后接 `openSheet`（`部门总览`）+ 直调 `deptWorkbench`｜正确，v2.13 已验证」 | 「正确」只在 sandbox harness 里成立；在 twin 里 `curDept` 为 null（落点正确不等于状态正确） |

**更正句（全文引用，开发组与测试组按此句理解；v215-scope 的后续章节均以此为准）：**

> 更正：`openSheet('hq', …)` 在 sandbox 里不触发清零（`suite.js:64` 的 `DEF['hq']='部门总览'`），但在已发布的 `twin.html` 里会触发清零——`twin.html:2359` 的 `DEF['hq']='总部总览'`，`openSheet` 经 `renderSection('hq','总部总览')` 走到 `secHQ`（`twin.html:2711`）即无条件清零。因此凡在 `openSheet('hq', …)` 之前设置的 `curDept`，在 twin 里都会被 wipe；v2.14 的 S2/S3/S4/S5/S6 在 twin 里的 `curDept` 均为 null（可见落点正确只因随后直调 `deptWorkbench` 重渲染）。

### 1.9 验证方法

- **单元（新文件 `tests/unit/workbench-deeplink-v215.test.js`，见 §3 的 harness 说明）**：装一个 twin 忠实的 `openSheet` 桩——`put(g, 'openSheet', (k) => { if (k === 'hq') ev(g, 'secHQ(__B, "总部总览")'); })`（`setTabs` / `mountTable` 按 v214 用例 6 的模式桩空），再断言：
  1. `openWorkbenchMod('fin','tax')` 返回 `true` 且随后 `curDept === 'fin'`（**修前必红**：桩经真实 `secHQ` 清零；这是本 bug 的第一条回归测试）；
  2. `immJumpTo('finance')` 与 `immJumpTo('bank-loan')` 返回 `true` 且随后 `curDept === 'fin'`（修前必红）；
  3. `openWorkbenchMod('ops','dishes')` / `openWorkbenchMod('exp','expops')` 同样断言 `curDept`（覆盖 S4 与竞品路径）；
  4. 复位回归：随后 `secHQ(__B, '总部总览')` → `curDept === null` 且标题「行无疆总部」（v214 用例 6 同款，`secHQ` 清零语义未动）。
- **浏览器（`twin-repo/twin.html`，新脚本 `tests/e2e/v215-verify.mjs`，Playwright；v213-verify.mjs 不复用，见 §7）**：B1′ ceohub 行点运营管理中心 → 页内求值 `curDept.id === 'ops'`；B3′ 税务行「处理」→ `curDept.id === 'fin'` 且 `wbMod === 3`；B6′ `immJumpTo('finance')` → `curDept.id === 'fin'` 且 `wbMod === 0`；B7′ 壳待办「报税」→ `curDept.id === 'fin'`；B12′ 竞品「去看菜品 / 去看选址」→ `curDept` 分别为 `ops` / `exp`；R1′ 工作台内点页签「总部总览」→ `curDept === null` + 14 行 `#deptTbl`。零 pageerror、零 console error。
- **旧文件全绿**：`workbench-deeplink-v213.test.js`、`workbench-deeplink-v214.test.js`、`dish-entry.test.js`、`hq-workbench-header.test.js`、`save.test.js`、`v25-reg-batch.test.js`、`immersion.test.js`、`immersion-scene.test.js`。

---

## 2. mobile-sections.js 逐字副本（重提）

### 2.1 它是什么

- **唯一一份**：`~/workspace/twin-repo/mobile-sections.js`（174,689 字节，md5 `33a0824a3bd06424065d07f948ddc7a3`）。游戏 `sandbox/` 里**没有**此文件；`~/workspace/twin-repo/sandbox/` 里也没有（只有 `hq.js`、`wb.js`、`suite.js` 等事实源镜像）。
- **来源与用途**（文件头注释 `:1-26`）：从 `twin.html` 机械提取的 twin 页签与壳逻辑（`setTabs` / `openSheet` / `renderSection` / `secHQ` / `renderMod` 等），由 `build-mobile.py` 生成，「逐字原样，不改写业务逻辑」「勿手改」。供 `twin-repo/mobile.html:986` 加载，加载顺序在 sandbox 模块**之后**，故其中的 `secHQ` / `hqApprovals` / `renderMod` / `renderProjDetail` **覆盖** sandbox 里的旧版（「后加载者胜」，`mobile.html:935` 注释亦注明它是「twin 提取段」）。
- **不是事实源**：它是生成物。手改它会在下次生成时被覆盖；v2.14 的 sandbox 修复（S1/S2/S3）因未重提，至今未进入手机端。

### 2.2 四处旧快照（实测行号；v214-scope §1.6 只列了其中三处，漏了 S1）

| 快照 | `mobile-sections.js` 行号 | 内容（旧代码） | 对应 v2.14 修复 |
|---|---|---|---|
| S6 壳待办「报税」 | `:234` | `act: () => { openSheet('hq', '总部管理'); curDept = deptById('fin'); renderSection('hq', '总部总览'); }` | `twin.html:1868` 已改 `openWorkbenchMod('fin','tax')` |
| S2 税务红线「处理」 | `:821` | `act: () => { curDept = deptById('fin'); renderSection('hq', '总部总览'); }` | `hq.js:530` 已改 `openWorkbenchMod('fin','tax')` |
| S1 ceohub 部门行 | `:913-915` | `el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => { const target = deptById(tr.dataset.ceoDp); if (target) { curDept = target; renderSection('hq', '总部总览'); } }));` | `hq.js:624-631` 已改直调 `deptWorkbench` |
| S3 「去财务核发 →」 | `:1161` | `$('#hrGoFin').addEventListener('click', () => { curDept = deptById('fin'); renderSection('hq', '总部总览'); });` | `hq.js:890` 已改 `openWorkbenchMod('fin','payroll')` |

- 此外该文件的 `DEF`（`:489`，`hq: '总部总览'`）与 `secHQ` 清零行（`:725`）与 twin 一致，故手机端同样存在 §1 的 `curDept` null 故障——且因 `renderMod` / `secHQ` 是覆盖 sandbox 的版本，**即使 sandbox 修好了，不重提手机端就还是旧 bug**。
- 另注意：该文件**没有** CEO 标题的副本（`CEO 经营指挥中枢` 0 命中）——`DEPTS` 定义来自 sandbox `hq.js`，`renderMod` 只渲染 `mod.t`，故 §5 的改名不需要它同步也能生效；但重提后仍须 grep 确认 0 命中（即标题只来自 `hq.js`）。

### 2.3 重新提取的具体步骤（定案）

**陷阱（先读）：`build-mobile.py` 不能直接跑。**`~/workspace/game-dev/ui-framework/prototype/build-mobile.py` 头部硬编码：

```python
ROOT = Path(__file__).resolve().parent          # ui-framework/prototype/
TWIN = ROOT / 'twin.html'                       # prototype/twin.html —— v1.6！
OUT_SECTIONS = ROOT / 'mobile-sections.js'
OUT_HTML = ROOT / 'mobile.html'
```

- `prototype/twin.html` 现为 **v1.6**（设置页 `:10941` `<b>v1.6</b>`、常量 `:12977`），`prototype/mobile-sections.js`（md5 `f4a1d674…`）是 v1.6 时代提取的旧物，与 twin-repo 的一份（md5 `33a0824a…`）**不是同一代**。直接跑脚本会把 `mobile-sections.js` 倒退回 v1.6，**禁止**。
- 正确做法（二选一，**推荐 A**）：
  - **A（定案）**：复制一份脚本到临时目录（或改其 `TWIN` / `OUT_*` 三处路径变量），令源文件 = `~/workspace/twin-repo/twin.html`（v2.15 拼版后），输出 = `~/workspace/twin-repo/mobile-sections.js` 与 `~/workspace/twin-repo/mobile.html`；原脚本文件不动，不污染 prototype。
  - B（备选，不推荐）：先把 `twin-repo/twin.html` 同步回 `prototype/twin.html` 再跑原脚本、再把产物拷回 twin-repo。否决理由：`prototype/twin.html` 是 `test-all.sh` 冒烟（`tests/e2e/twin-smoke.mjs`，15 项）的靶子，覆盖它会改变冒烟基线，须父级另定。
- **跑前检查**（脚本内断言，v2.14 的 twin 已实测全部存在，各 1 命中）：`/* ---- clock state ---- */`、`<div id="twin">`、`<script src="data.js"></script>`、`let sheetTable = null`、`/* ================= 门店管理 ================= */`、`let CAMPS = [`、`function secStores`、`function renderMod`；CSS 含 `≤960px 横屏`规则与 `#sheetWrap` / `#cityPanel` / `.mFab`；提取段不得含反引号（`check_no_backtick`，含反引号的段会抛错——本批改动不引入反引号即可）。
- **命令**（在 twin 仓库根目录外、临时脚本路径下执行，示意）：
  ```bash
  cp ~/workspace/game-dev/ui-framework/prototype/build-mobile.py /tmp/build-mobile-twinrepo.py
  # 编辑 /tmp/build-mobile-twinrepo.py：TWIN=/home/hatch/workspace/twin-repo/twin.html，
  # OUT_SECTIONS=/home/hatch/workspace/twin-repo/mobile-sections.js，
  # OUT_HTML=/home/hatch/workspace/twin-repo/mobile.html
  python3 /tmp/build-mobile-twinrepo.py   # 应输出 mobile-sections.js / mobile.html 的字节数
  ```

### 2.4 如何验证无行为变化

1. **diff 分 hunks 认领**：`diff` 旧 `mobile-sections.js` 与新文件，每一处 hunk 必须能对应到一处已知的 twin 改动——本批预期只有 4 处旧快照（§2.2）+ 自上次提取以来 twin 的其他累积改动（如有，须逐条列出、逐条说明来源版本，不得有「说不清」的 hunk；说不清的 hunk = 停下复核，不得合入）。
2. **逐字性**：抽查 `secHQ` / `renderMod` / `openSheet` 三段与 `twin.html` 对应段逐字一致（除脚本头注释的生成说明外）。
3. **手机端冒烟**：起服务跑 `twin-repo/mobile.html`（横屏）：加载零 pageerror；总部管理 → CEO 办公室 → 透视表点行落目标部门工作台（S1 新逻辑）；红线预警税务行「处理」落 `税务筹划与申报`（S2）；人力中心「去财务核发 →」落核发模块（S3）；顶栏待办「报税」落税务模块（S6）。四项落点与 PC 端 §1.9 一致。
4. **不重提的后果（须父级明确记录）**：若 v2.15 不重提，手机端继续保留 v2.13 版 S1/S2/S3/S6 旧快照与 `curDept` null 故障，与 PC 端行为分叉；本规格不替父级做这个决定，只要求决定写进发布报告。

---

## 3. 用例 1（S1）真实渲染

### 3.1 现状：内联 eval 复现，不是 shipped 处理器

`tests/unit/workbench-deeplink-v214.test.js` 用例 1（约 `:70-84`）：

```js
it('1. S1 ceohub 部门行：直调 deptWorkbench，落到目标部门首模块，curDept 不被清零', () => {
  const { g, reg } = freshGame();
  /* 复现 hq.js ceohub 部门行处理器新逻辑（curDept 先设 + 直调，不经 renderSection） */
  ev(g, `var _t1 = deptById('ops'); curDept = _t1; var _B1 = (typeof $ === 'function') ? $('#sheetBody') : null; if (_B1 && typeof deptWorkbench === 'function') deptWorkbench(_B1, _t1, 0);`);
  …
});
```

- **为什么不等价**：测试把处理器逻辑**抄了一份**放进 `ev()` 字符串里，测的是这份抄件，不是 `hq.js:624-631` 的 shipped 处理器。`hq.js` 里的处理器改坏了（例如改回 `renderSection`、改错目标、漏设 `curDept`），这份抄件照样全绿；反之抄件本身写错也会误报。`renderMod` 的 ceohub 分支（`hq.js:477` 起）从未被执行，`querySelectorAll('[data-ceo-dp]')` 的绑定、`tr.dataset.ceoDp` 的取值也从未被覆盖。
- 对照：同文件的用例 2/3 直接调 shipped `openWorkbenchMod`（真函数），用例 4 加载 shipped `dish-ui.js` 后调 `dishUIGoWorkbench()`，用例 5 加载 shipped `immersion-ui.js` 后调 `immJumpTo()`——只有用例 1 是抄件。

### 3.2 harness 是否支持真实渲染：支持（vm 内，不需要 jsdom）

- `tests/unit/harness.js` 的 `LOAD_ORDER`（`:11`）已加载 `hq.js`（含 `renderMod`，`hq.js:451`）与 `wb.js`（含 `deptWorkbench`）；`renderMod(el, d, mod)` 签名即 `(容器, 部门对象, 模块对象)`。
- **先例**：`tests/unit/finreport-range.test.js:10-99` 已有 mini-DOM 模式——`FakeEl` 类：`innerHTML` 的 setter 用正则把渲染出的 HTML 里的 `id` / `button[data-…]` / `tr[data-…]` 解析成子元素登记表，`querySelectorAll(sel)` 按选择器返回解析出的行/按钮，`click()` 触发捕获到的处理器。ceohub 用同一模式，只需把解析规则换成 `<tr data-ceo-dp="…">`。
- **ceohub 分支的依赖（`hq.js:477-632` 已逐项核实）**：`seedAppr` / `seedCross` / `SIM` / `EMP` / `APPR` / `PLANS` / `XTASK` / `LIFE` / `fmtDate` 全部 `typeof` 守卫（分支头注释 `:477-478` 亦注明「全局量全部 typeof 守卫，沙箱里缺失时用 fallback」）；`fmt` 由 harness 提供；`leadName` 在 `wb.js:2`（与 `appr.js:22` 同款，后加载者为准）；`deptById` 在 `hq.js:76`；`deptEffLive` 在 `talent.js:79`。**唯一未守卫的调用是 `:577` 的 `portraitImg(_lead(r.dp), 24)`**（`portraitImg` 定义在 `portraits.js:38`，不在 `LOAD_ORDER` 里）——v214 测试的 `freshGame()` 已有先例：`put(g, 'portraitImg', () => '')`，新测试沿用此桩即可。
- **不需要 jsdom / happy-dom**：`package.json` 里没有这两项（devDependencies 只有 vitest 等），vitest 环境为 node；真 DOM 点击留在浏览器验证（§3.4）。

### 3.3 改成真实渲染的具体写法（定案）

新文件 `tests/unit/workbench-deeplink-v215.test.js`（v214 文件不动，见 §3.5），用例 1 写成：

```js
/* mini-DOM（沿用 finreport-range.test.js 模式）：innerHTML setter 解析 <tr data-ceo-dp="…"> 成行对象 */
class CeoRowEl {
  constructor(dpId) { this.dataset = { ceoDp: dpId }; this._handlers = {}; }
  addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); }
  click() { (this._handlers.click || []).forEach(fn => fn.call(this)); }
}
class CeoHubEl {
  constructor() { this._html = ''; this._rows = []; }
  set innerHTML(v) {
    this._html = String(v);
    this._rows = [];
    const re = /<tr[^>]*data-ceo-dp="([^"]+)"[^>]*>/g; let m;
    while ((m = re.exec(this._html))) this._rows.push(new CeoRowEl(m[1]));
  }
  get innerHTML() { return this._html; }
  querySelectorAll(sel) { return sel === '[data-ceo-dp]' ? this._rows : []; }
  querySelector() { return null; }
  addEventListener() {}
}

// 用例 1（取代 v214 用例 1 的抄件）：
const { g, reg } = freshGame();            // 含 portraitImg 桩 + seedTalent()，见 v214 文件
const el = new CeoHubEl();
put(g, '__el', el);
put(g, '__d', ev(g, `DEPTS.find(x => x.id === 'ceo')`));
put(g, '__mod', ev(g, `DEPTS.find(x => x.id === 'ceo').mods[0]`));  // 用 DEPTS 数据，不硬编码标题（§5 改名后仍成立）
ev(g, `renderMod(__el, __d, __mod)`);       // 真实渲染 shipped ceohub 分支
const rows = el._rows;
expect(rows.length).toBe(14);               // 14 大中心各一行
const opsRow = rows.find(r => r.dataset.ceoDp === 'ops');
opsRow.click();                              // 触发 shipped 处理器（hq.js:624-631）
expect(stateOf(g)).toEqual({ curDept: 'ops', wbNav: 0, wbMod: 0 });
expect(titleOf(reg)).toBe('运营管理中心');
expect(crumbOf(reg)).toBe('行无疆总部 › 运营管理中心');
const finRow = rows.find(r => r.dataset.ceoDp === 'fin');
finRow.click();
expect(stateOf(g)).toEqual({ curDept: 'fin', wbNav: 0, wbMod: 0 });
expect(titleOf(reg)).toBe('财务管理中心');
```

- 要点：① 渲染入口是 shipped `renderMod`，`d` / `mod` 取自 shipped `DEPTS`；② 触发方式是解析出的行对象的真实 `click()`，处理器是 `renderMod` 内 `addEventListener` 绑上去的那个，不是测试手写的抄件；③ 断言落点三要素（部门标题 + `wbNav` + `wbMod`）与 v214 用例 1 相同，另加 `rows.length === 14`（透视表行数）与 `crumbOf`；④ `el.querySelectorAll` 对非 `[data-ceo-dp]` 选择器返回 `[]`（ceohub 分支还会绑 `data-ceo-fl` / `data-ceo-sup` / `data-ceo-ok` 等，本用例不需要它们）；⑤ `$` 沿用 v214 文件的 `installDollar`（`#sheetBody` 等选择器返回同一只假元素，才能读回标题/面包屑）。
- 另须确认：`renderMod` 内 `$('#ceoDirSend')` 等 `$` 调用在 v214 的 `installDollar` 下返回假元素（`addEventListener` 为空函数），不抛错；`seedAppr()` / `seedCross()` 在 harness 里存在（`appr.js` / `cross.js` 已加载）且对 `BIZ.storesX` 单店种子态可跑（ceohub 分支 `stores` 取自 harness 的 `BIZ.storesX`，1 家店，`totalStores` 回落 68）。

### 3.4 浏览器补充（真 DOM 点击）

vm 内的 FakeEl 仍不是真 DOM：行对象是正则解析的，不是浏览器解析 `innerHTML` 生成的。真 DOM 点击保留给浏览器验证——新脚本 `tests/e2e/v215-verify.mjs`（Playwright，见 §7）：总部管理 → CEO 办公室 → 模块「CEO 经营总览」（改名后，见 §5）→ 透视表点「运营管理中心」行与「财务管理中心」行，断言标题/面包屑/首模块（v214-scope §6.5 的 B1/B2 同款，标题文案按 §5 更新）。

### 3.5 文件归属

- 新建 `tests/unit/workbench-deeplink-v215.test.js`（本批 §1.9 的 `curDept` 回归测试与本节用例 1 都放这里）；**不动** `workbench-deeplink-v214.test.js`（它是 v2.14 的记录；其用例 1 的抄件写法保留原样，不回头改旧文件——与 v213 文件在 v2.14 时不动的先例一致）。
- 新文件头注释须写明：用例 1 取代 v214 用例 1 的抄件写法；`secHQ:131` 的旧称现为 `:130`（见 §1.2）。

---

## 4. S5 选项文案（沉浸现金告急请示）

### 4.1 位置（实测）

| 字段 | 文件与行号 | 原文 | 上下文 |
|---|---|---|---|
| `hint` | `sandbox/immersion.js:791` | `'去银行贷款页，年利率 3.85%'` | 选项 `{ id: 'loan', label: '去谈一笔经营贷', hint: … }`；所属请示：`immEnqueue({ kind: 'ask', title: '账上现金只够撑一周', speaker: { name: '郑会计', role: '财务总监', from: '财务管理中心' }, payload: { sub: 'cash', … } })`，触发条件：现金 < 下 7 天刚性支出（`immersion.js:785-795`，刚性支出 = 日均薪酬/30×7 + 日息×7 + 待执行审批额） |
| `note` | `sandbox/immersion.js:1939` | `'去银行贷款页，经营贷年利率 3.85%'` | `immChoose` 的 `p.sub === 'cash'` 分支：`if (optionId === 'loan') return { ok: true, goto: 'bank-loan', note: … }`；另一选项 `delay` 对应 `goto: 'appr-exec'`，note「打开待执行审批清单，自选缓付」 |

### 4.2 落点确认

- `goto: 'bank-loan'` → `immJumpTo('bank-loan')`（`immersion-ui.js:1082`，与 `'finance'` 同分支，见 §1.6）→ 财务管理中心工作台首页，`wbNav = 0`、`wbMod = 0`，首模块是 `fin.mods[0]` **「三级财务核算」**（`hq.js:25`，无 sp）。
- **「银行与融资」是 `fin.mods[5]`**（`sp: 'bankfin'`，`hq.js:25`），**需在工作台里再点一次**才能到达；贷款办理（`bankFinanceHome`）在该模块内。
- 因此原文「去银行贷款页」**与实际落点不符**：点选项后看到的是三级财务核算，不是银行贷款页。玩家按字面期待会以为点错了地方。

### 4.3 定案改法

- 改 `immersion.js:791` 的 `hint` 与 `:1939` 的 `note`，落点与跳转逻辑（`goto: 'bank-loan'`）**不动**：
  - `hint` 改为：`'去财务管理中心，银行贷款在「银行与融资」里谈，年利率 3.85%'`
  - `note` 改为：`'去财务管理中心，银行贷款在「银行与融资」里谈，经营贷年利率 3.85%'`
- 备选（若父级认为 hint 过长）：hint `'去财务管理中心谈经营贷，年利率 3.85%'`、note 同上完整版。hint 是选项旁的小字，宜短；note 是选择后的回执，可稍长。无论选哪句，必须同时满足：① 落点写实（财务管理中心）；② 指明再点一次（「银行与融资」）；③ 保留利率 3.85%（玩家决策信息）。
- 文案禁令复核：两句均为游戏世界里的话（部门名、模块名、利率），无架构词、无功能清单式副标题，合规；按 `game_ui_copy_audit` 技能逐条复核后合入。
- 测试影响：`tests/unit/immersion.test.js:211` 只断言 `r.goto === 'bank-loan'`（不涉 note 文本），全仓 grep「去银行贷款页」在 `tests/` 下 0 命中（已核实）——改文案无测试要同步。浏览器验证：现金告急请示选「去谈一笔经营贷」→ 落财务管理中心首模块「三级财务核算」，hint/note 显示新文案。

---

## 5. CEO 办公室 `mods[0]` 标题

### 5.1 定义位置（实测）

| 位置 | 行号 | 内容 |
|---|---|---|
| `sandbox/hq.js:5` | `:5` | `mods: [{ t: 'CEO 经营指挥中枢', sp: 'ceohub' }, { t: '战略目标追踪', … }, { t: '决议与督办', … }]`（`ceo` 部门定义内，`DEPTS[0]`） |
| `twin.html` | `:2637` | 同款 `DEPTS` 行（拼版产物，段手工同步） |
| 代码注释 | `hq.js:477`、twin `:3279` | `// v1.2.1 补：与原型 twin.html 的同名分支等效（CEO 经营指挥中枢）。全局量全部 typeof 守卫，…` |

- 改动：`hq.js:5` 的 `t: 'CEO 经营指挥中枢'` → `t: 'CEO 经营总览'`；`hq.js:477` 注释括号内同步改；twin `:2637` 与 `:3279` 段手工同步；镜像同步。`sp: 'ceohub'` 不动（分支定位键）。
- 另注：「指挥中心」是用户 2026-12-03 点名的禁词（与「模型口径」「内部模型」「工作台皮肤」等同列清理），本次改名同时清掉这处残留。

### 5.2 影响面（已逐项核实）

| 面 | 结论 |
|---|---|
| 其他代码引用 | 全仓 grep「CEO 经营指挥中枢」：除上表 4 处外无其他生产代码引用；`renderMod` 的 ceohub 分支按 `mod.sp === 'ceohub'` 定位，不按标题；工作台模块导航渲染 `mod.t`，自动取新标题 |
| 测试断言 | `tests/unit/` 下 0 命中。`tests/e2e/v212-smoke.mjs:69/99/104/120` 与 `tests/e2e/v212-accept.mjs:63/66` 有该字符串断言，但两者均为 **v212 时代归档脚本**，`test-all.sh` 只跑 `tests/e2e/twin-smoke.mjs`（该文件对此标题 0 命中，已核实）——**不改、不跑**；浏览器验证脚本按新标题写（见 §3.4） |
| 存档依赖 | 无。`twinsave.js:66` 注释明确：`mods` / `proj` / `appr` 种子文案不存档；存档只存 `GAME.state` 与版本字串。改标题不改存档格式（仍为 1），老档读入无影响 |
| 手机端 | `mobile-sections.js` 内该标题 0 命中（`DEPTS` 来自 sandbox `hq.js`，提取段只覆盖函数）——改名不经重提即生效；重提后仍须 grep 确认 0 命中 |
| 防漂移校验 | `check-hq-talent.mjs` 段 2 比对 `hq.js:1-186`（标题在 `:5`，在区内）、段 3 比对 `renderMod`（注释在 `:477`，在区内）——twin 与 sandbox 必须同步改，否则段 2/段 3 红（见 §7） |
| 界面文案 | 模块导航标题由「CEO 经营指挥中枢」变「CEO 经营总览」；其余文案（副标题「让每一家直营门店都稳定盈利…」等）不动；浏览器 B1 的模块名断言同步更新 |

---

## 6. 版本字串（`v2.14` → `v2.15`，存档格式仍为 1）

| # | 文件 | 行号（v2.14 实测） | 改前 | 改后 |
|---|---|---|---|---|
| 1 | `sandbox/save.js` | `:4`（头注释） | `…存档格式版本 1、游戏版本 v2.14；` | `…游戏版本 v2.15；` |
| 2 | `sandbox/save.js` | `:20`（注释） | `gameVersion: 'v2.14',` | `gameVersion: 'v2.15',` |
| 3 | `sandbox/save.js` | `:92` | `var TWIN_GAME_VERSION = 'v2.14';` | `var TWIN_GAME_VERSION = 'v2.15';` |
| 4 | `sandbox/tests/unit/save.test.js` | `:94`（用例名）、`:97`、`:110`、`:125`、`:138`、`:431` | 6 处 `'v2.14'` / `v2.14` | 6 处改为 `v2.15` |
| 5 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:526`（用例名）、`:560`、`:582`、`:603`（注释）、`:606`、`:609` | 6 处 `v2.14` | 6 处改为 `v2.15`（`:526` 改为“v2.4 导出档读入 v2.15”） |
| 6 | `sandbox/tests/unit/workbench-deeplink-v213.test.js` | `:136`（用例名「版本字串：TWIN_GAME_VERSION 为 v2.14…」）、`:141`（`expect(…).toBe('v2.14')`） | 2 处 `v2.14` | 2 处改为 `v2.15`（**本轮新发现**：该文件的版本用例在 v2.14 时被改过一次，跟当前版本走，不是不动的历史记录） |
| 7 | `twin-repo/twin.html` | `:13333`（设置页硬编码；v214-scope 写的是 `:13319`，已漂移 14 行，**以锚点 `<b>v2.14</b>` 定位，不写死行号**） | `<b>v2.14</b>` | `<b>v2.15</b>`（集成组手工改，不在任何 sandbox 源码里；v2.11–v2.14 四度踩中的陷阱） |

- **不动**：`TWIN_SAVE_FORMAT = 1`（`save.js:91`）；`save.js:830` 的保存 toast 读 `TWIN_GAME_VERSION` 常量，自动变 `· v2.15`，不用改；`suite.js:332` 的 `V23 · 真实地图版`（手机游戏设置页，V23 已封存）；`tests/e2e/v211-verify.mjs:54` 的 `v2.11`（历史验证脚本，归档不动）；`workbench-deeplink-v214.test.js:1/63` 的「v2.14 工作台深链」（该文件的版本身份，不动）；`dish-ui.js:457` 的「v2.14：经 openWorkbenchMod…」注释（历史记录，不动）；各历史规格文档里的 `v2.14`（归档记录，不动）；`prototype/twin.html` 的 `v1.6`（冒烟基线，另定）。
- **验收门（修正 v214-scope §7.1 的不精确表述）**：v214-scope 要求「拼版后 `grep -c 'v2.13' twin.html` 必须为 0」，但实测 v2.14 的 twin 里 `'v2.13'` 仍有 **3 处**（`:2765`、`:2836`、`:24850`，全是「v2.13 深链」历史注释），该门从未字面成立。v2.15 的门改写为：**活版本字串**（设置页 `<b>`、常量 `TWIN_GAME_VERSION`、save.js 两处注释）必须全为 `v2.15`，共 4 处；历史注释里的 `v2.13` / `v2.14` 保留，不计入。另核对四方一致：`save.js` 常量、twin 设置页、`TWIN_GAME_VERSION` 运行时值、手动保存 toast——四处皆为 `v2.15`。
- twin.html 现状参考：`grep -c 'v2.14' twin.html` = 5（`:13333` 设置页、`:15533` / `:15549` save.js 注释、`:15621` 常量、`:24850` dish 历史注释）；v2.15 拼版后预期：前 4 处变 `v2.15`，`:24850` 保持 `v2.14`。

---

## 7. 风险清单

### 7.1 五项改动各自的回归面

| 改动 | 单元测试（sandbox，`npx vitest run <文件>`） | 防漂移 / 构建 | 浏览器验收（`twin-repo/twin.html`，新脚本 `tests/e2e/v215-verify.mjs`） |
|---|---|---|---|
| ① `openWorkbenchMod` +1 行（`hq.js:182` 后） | `workbench-deeplink-v213.test.js`（7 用例）、`workbench-deeplink-v214.test.js`（9 用例）、`workbench-deeplink-v215.test.js`（新，§1.9 用例 1–4）、`hq-workbench-header.test.js`（hq 版 `deptWorkbench` 回落定义仍在） | `check-hq-talent.mjs` **段 2**（`openWorkbenchMod` 在 `hq.js:175-186`，在段 2 比对区 `1–76 + 128–186` 内；twin 段须同步改，否则段 2 红）；段 6 `modIx` 计数（新注释禁 `modIx` 子串）；`build-twin.mjs --check`（`hq.js` 不在 BLOCKS 内，须段手工替换 + 镜像同步，见 §8） | B1′/B2′（S1 不受影响，正向复核）、B3′（S2，`curDept==='fin'`）、B4′（S3）、B5′（S4）、B7′（S6）、B12′（竞品两路）、R1′–R3′（复位回归） |
| ①-b S5 +1 行（`immersion-ui.js:1087` 后） | `workbench-deeplink-v215.test.js`（§1.9 用例 2）、`immersion.test.js`、`immersion-scene.test.js`（`immJumpTo` 落点旧断言复核：v214-scope §6.3 提示过须确认有无旧断言，本轮核实 `immersion.test.js:211` 只断言 `goto === 'bank-loan'`，与本改动无关） | `build-twin.mjs --check`（`immersion-ui.js` 在 BLOCKS 内，正常同步）；`check-hq-talent` 不覆盖此文件 | B6′（`immJumpTo('finance')` / `('bank-loan')` → `curDept==='fin'` 且 `wbMod===0`） |
| ①-c dish 回落改直调（`dish-ui.js:463-465`） | `dish-entry.test.js`（约 `:304-307` 回落断言，改完先跑）、`workbench-deeplink-v213/v214.test.js` | `build-twin.mjs --check`（`dish-ui.js` 在 BLOCKS 内）；`check-hq-talent` 段 6（新注释禁 `modIx`） | B5′（门店菜单卡「去研发新菜」→ 菜品研发，不得落「部门预算」） |
| ② mobile-sections.js 重提 | **无**（sandbox 单元测试不加载此文件；这是生成物，不是源码） | 不适用（不走 `build-twin.mjs`；走 §2.3 的提取流程） | 手机端冒烟（`twin-repo/mobile.html` 横屏，§2.4 第 3 条四项落点）；另须确认 `mobile.html` 加载零 pageerror |
| ③ 用例 1 真实渲染（新测试文件） | 只动测试：`workbench-deeplink-v215.test.js` 新用例 1；`workbench-deeplink-v214.test.js` **不动**（其用例 1 抄件保留为 v2.14 记录） | 无（测试文件不在校验脚本比对区内） | B1/B2（真 DOM 点击，§3.4） |
| ④ S5 文案（`immersion.js:791` / `:1939`） | `immersion.test.js`（`:211` 只断言 `goto`，无文案断言；改完跑全量确认无其他文案断言） | `build-twin.mjs --check`（`immersion.js` 是否在 BLOCKS 内由集成组确认；不在则段手工同步） | 现金告急请示选「去谈一笔经营贷」→ 落三级财务核算，hint/note 显示新文案 |
| ⑤ CEO 标题（`hq.js:5` + `:477` 注释） | `tests/unit/` 下 0 命中，无单元测试要改；`workbench-deeplink-v214.test.js` 用例 1 的 `DEPTS[0].mods[0]` 取数据方式不受标题影响（新 v215 用例亦然，见 §3.3） | `check-hq-talent.mjs` **段 2**（标题在 `:5`）与**段 3**（注释在 `:477`，`renderMod` 区内）——twin 须同步改，否则两段红 | B1（模块名断言由「CEO 经营指挥中枢」改为「CEO 经营总览」）；其余 B 项标题断言不变 |

### 7.2 `check-hq-talent.mjs` 是否会被触动：**会，三段**

脚本：`~/workspace/twin-repo/scripts/check-hq-talent.mjs`（213 行，v2.14 刚改过段 2 的 9 行，现行跳过区为 `hq.js:77–127`、拼接 `1–76 + 128–186`）。

- **段 2 `hq-part1`**：比对 twin 段首→`openWorkbenchMod` 闭合 vs sandbox `hq.js` 拼接段。本批两处改动都在区内：CEO 标题（`:5`）与 `openWorkbenchMod` +1 行（`:182` 后）。**twin 段必须同步改**（锚点定位：`openWorkbenchMod` 闭合行取锚点后第一个行首 `}`），否则段 2 首处差异即红。注意 +1 行会使 `openWorkbenchMod` 闭合行后移 1 行（`hq.js:186` → `:187`），段 2 的 `s1` 是锚点定位的，不受影响；但 v214-scope §5.5 的移位表在本批后失效，开发组不得再按旧表对号。
- **段 3 `hq-fin`**：比对 `renderMod` 全段。CEO 标题注释（`:477`）在区内，twin 须同步改；S1 处理器（`:624-631`）亦在区内，但本批无代码改动，段 3 除注释外应逐字一致。
- **段 6 否定检查**：`modIx` 在 twin 里必须仍为 0 次、`function deptWorkbench` 仍为 1 次——本批新增的全部代码注释（`hq.js`、`immersion-ui.js`、`dish-ui.js`）里**不得出现 `modIx` 子串**（v2.14 同款禁令）。
- **段 7 镜像检查**：`hq.js` 镜像 md5 须一致（`cp sandbox/hq.js → twin-repo/sandbox/hq.js`）；`immersion-ui.js` / `dish-ui.js` / `immersion.js` 不在段 7 内，由 `build-twin.mjs --check` 覆盖。
- **段 1 / 段 4 / 段 5**：不受影响（helpers、talent-core、secHR 均不在本批改动区内；`talent.js` 不动）。
- 运行：`node scripts/check-hq-talent.mjs`（twin 仓库根目录），7 段全绿才继续；段 2 红先查 twin 段是否同步、段 6 红先查新注释是否漏进 `modIx`、段 7 红先查镜像 md5。

### 7.3 其他风险与不动项

- **`tests/e2e/v213-verify.mjs` 是过期门**：其 ceohub 检查（`:243-276`）断言「点透视表行后落点仍为总部总览（复现成功即预期）」，v2.14 修掉该 bug 后此断言已与现行行为相反；**不得把它当 v2.15 的验收门跑**。v2.15 须新建 `tests/e2e/v215-verify.mjs`（Playwright，覆盖 §1.9 / §3.4 / §5 的 B 项）；仓库内**没有** `v214-verify.mjs`，v2.14 的浏览器验收是按 v214-scope §6.5 手工逐项做的。
- **冒烟靶子滞后**：`test-all.sh` 第 4 步跑 `tests/e2e/twin-smoke.mjs`，靶子是 `ui-framework/prototype/twin.html`（v1.6，见 §2.3）——冒烟通过后仍须另起服务跑 **`twin-repo/twin.html`** 做 §1.9 / §3.4 的浏览器实测，不得以原型冒烟代替（v214-scope §6.4 同款警告）。
- **不动**：`secHQ` 清零行（sandbox `:130` / twin `:2711`）；两处 DEF；`openWorkbenchMod` 签名（不扩展无 sp 模式）；`hq.js` 版 `deptWorkbench`（不删、不拼进 twin，v2.12 路线 B）；`WBNAV` / `DEPTS.mods` 顺序、选址立项 ¥116,000、任何数值口径；存档格式 1；`V23` 手机游戏封存；成都公交 OSM 现状、public 记录无自动到期流转、68 店快进墙钟抖动（已知问题原样带过）；`versions/v*/index.html` 各归档版本。

---

## 8. 施工顺序与验收门（开发组照单执行）

1. **开发组（sandbox 事实源）**：① `hq.js:182` 后 +1 行（`curDept = d;` + 注释）；② `immersion-ui.js:1087` 后 +1 行（`curDept = _fd;` + 注释）；③ `dish-ui.js:463-465` 回落改直调 + `:456-459` 注释同步；④ `hq.js:5` 标题 + `:477` 注释；⑤ `immersion.js:791` / `:1939` 文案；⑥ `save.js` 3 处；⑦ 新测试 `tests/unit/workbench-deeplink-v215.test.js`（§1.9 用例 1–4 + §3.3 用例 1）；⑧ 版本字串测试 3 文件（`save.test.js`、`v25-reg-batch.test.js`、`workbench-deeplink-v213.test.js:136/141`）。
   跑：`npx vitest run tests/unit/workbench-deeplink-v215.test.js tests/unit/workbench-deeplink-v214.test.js tests/unit/workbench-deeplink-v213.test.js tests/unit/dish-entry.test.js tests/unit/hq-workbench-header.test.js tests/unit/save.test.js tests/unit/v25-reg-batch.test.js tests/unit/immersion.test.js tests/unit/immersion-scene.test.js`，全绿再交棒。
2. **镜像同步**（集成组）：`cp` 事实源到 twin 仓库镜像——`hq.js`、`immersion-ui.js`、`dish/dish-ui.js`、`immersion.js`、`save.js`、相关测试文件 → `twin-repo/sandbox/`。教训（v1.8）：`build-twin.mjs` 读的是 twin 仓库内镜像，不同步就拼版会静默报“已是最新”。
3. **`build-twin.mjs --check`**（twin 仓库根目录）：先 `--check`，确认 `dish-ui.js`、`immersion-ui.js`、`immersion.js`、`save.js` 待同步；再跑写盘。`hq.js` 不在 BLOCKS 内，本步管不到，是正常的。
4. **hq.js 段手工替换**（集成组，锚点定位）：twin 内 `openWorkbenchMod` 段（`twin.html:2756-2769`）+1 行；`DEPTS` ceo 行（`:2637`）标题；`hq.js` 注释行（`:3279`）同步。替换后 twin 行数 +1（`openWorkbenchMod` 段），须在报告里写清。
5. **twin 壳手工改**（集成组，1 处）：设置页 `<b>v2.14</b>`（`twin.html:13333`，锚点定位）→ `<b>v2.15</b>`。S6 本批无壳改动（已在 v2.14 改完）。
6. **`check-hq-talent.mjs` 全绿**（集成组）：7 段全绿才继续（见 §7.2）。
7. **`test-all.sh`**（`sandbox/` 下一键）：Vitest 全量 + 防漂移校验 + 冒烟 15/15，三项全 0 才继续；冒烟通过后另起服务跑 **`twin-repo/twin.html`** 做浏览器实测。
8. **mobile-sections.js 重提**（见 §2.3–2.4，父级定是否本批做；若做，在 twin 拼版定稿后执行，产物 diff 逐 hunk 认领 + 手机端冒烟）。
9. **浏览器实测**（新脚本 `tests/e2e/v215-verify.mjs`，零 pageerror、零 console error）：B1′/B2′（ceohub 行，`curDept` 断言）、B3′（税务，`curDept==='fin'` + `wbMod===3`）、B4′（核发，`wbMod===4`）、B5′（菜品研发，`wbMod===3`，不得落部门预算）、B6′（沉浸 finance/bank-loan，`curDept==='fin'` + `wbMod===0` + 新文案）、B7′（壳待办报税，`wbMod===3`）、B12′（竞品两路）、R1′–R3′（复位回归）、B11（版本四要素皆为 `v2.15`）。
10. **CHANGELOG 与发布**（发布组，按六步版本流程）：`twin-repo/CHANGELOG.md` 顶部加 `## v2.15 - 2026-12-11` 条目；已知问题删除 1 条——「深链落地后 `curDept` 为 null」（本版已修）；其余已知问题原样带过。归档 `versions/v215/index.html`；根目录 `index.html` 更新为正式发布版；发 GitHub Release。

---

## 附录：核实方法（供复核）

- DEF 不一致：`grep -n "hq: '" ~/workspace/twin-repo/twin.html`（`:2359`）vs `grep -n "hq: '" sandbox/suite.js`（`:64`）；`grep -n "hq: '" ~/workspace/twin-repo/mobile-sections.js`（`:489`）。
- 清零行：`grep -n "if (tab === '总部总览') curDept" sandbox/hq.js`（`:130`）、`twin.html`（`:2711`）、`mobile-sections.js`（`:725`）。
- `openWorkbenchMod` 调用点全量：`rg -n "openWorkbenchMod\(" sandbox/ twin.html`（生产调用 6 处：S2/S3/S4/S6 + rivals 2 条；定义 1 处）。
- `curDept` 赋值点全量：`rg -n "curDept = " sandbox/ --glob '*.js'`（排除 `node_modules`；逐一排查，余下皆为 bkHub / 具名页签 / `openWorkbenchMod` / `#deptTbl` / S1 / S5，见 §1.4）。
- mobile 旧快照：`grep -n "renderSection('hq', '总部总览')" ~/workspace/twin-repo/mobile-sections.js`（得 `:234` / `:821` / `:915` / `:1161` 四处）。
- CEO 标题：`rg -n "CEO 经营指挥中枢" sandbox/ twin.html tests/`（生产代码 4 处 + v212 归档脚本 6 处；`tests/unit/` 0 命中；`twin-smoke.mjs` 0 命中）。
- 版本字串：`grep -rn "v2\.14" sandbox/save.js sandbox/tests/unit/save.test.js sandbox/tests/unit/v25-reg-batch.test.js sandbox/tests/unit/workbench-deeplink-v213.test.js`（本批 13 处）；`grep -c "v2\.14" twin.html`（现为 5，见 §6）。
- S5 文案：`grep -n "去银行贷款页" sandbox/immersion.js`（`:791` hint、`:1939` note）；`grep -rn "去银行贷款页" sandbox/tests/`（0 命中）。
