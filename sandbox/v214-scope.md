# twin v2.14 定案规格：ceohub 深链修复 + legacyDeptApprCount 清理

> 系统组（侦察）出具。开发组按此规格施工，不自行改口径。
> 基线：v2.13 已上线（`TWIN_GAME_VERSION v2.13`，线上 md5 `fc0b636b737aeccfbb44534cdd6d7267`）。
> 事实源唯一来源：`~/workspace/game-dev/sandbox/`；镜像 `~/workspace/twin-repo/sandbox/` 已核对
> md5 一致（hq.js `8d53b037858aa2947437eda7ff432969`、wb.js `2572cb1209c3cff6cebc0ca428788a20`、
> dish-ui.js `7f6282cbf1ffb4a12accdd940cee563d`）。校验脚本 `~/workspace/twin-repo/scripts/check-hq-talent.mjs`（213 行）。
> 本文档行号无特别说明均为 **v2.13 基线实测行号**；§5 删行后行号 −1，见 §5.5 移位表。
> 只做侦察与规格，不改任何源码。

---

## 0. 结论先行（给开发组的定案）

1. **修法不变**：改调用点，不动 `secHQ:131`（禁用删除，见 §2）。
2. **调用点不是 4 处，是 6 处**。任务简报与 `v213-scope.md §3.2` 的「4 处」清单漏了 2 处
   （见 §1.6 与差异 D1）：第 5 处 `immersion-ui.js:1082`（沉浸晨报/待办跳 `finance` /
   `bank-loan`）、第 6 处 `twin.html:1868`（twin 壳 `refreshTodos`「报税」项，无 sandbox
   事实源，twin 壳内手工改）。6 处同验，缺一不可。
3. **接线分两路，不是一路**（见 §4）：
   - 有目标模块 sp 的 3 处（税务 `tax`、核发 `payroll`、菜品 `dishes`）→ 复用 v2.13 的
     `openWorkbenchMod(deptId, sp)`，不另写直调；
   - 无目标模块 sp 的 3 处（ceohub 部门行、沉浸 `finance`、壳待办「报税」无 sp 概念但走
     `tax`——见 §1.6 注）→ 直接调 `deptWorkbench(B, d, 0)`（v213 §3.4 草案写法）。
     其中第 6 处有明确 sp（`tax`），故走 `openWorkbenchMod('fin','tax')`；无 sp 的实为 2 处。
4. **`v213-scope.md §5` 的「v2.14 清理清单」存在，但不全**（见 §5.4 与差异 D2）。
   完整清单 = `check-hq-talent.mjs` 内 **9 行**逐项改 + `twin.html:2709` 删 1 行 + 镜像同步。
   v213 清单漏了：`80–81→79–80`、`82–128→81–127`、`128 行空行→127 行`、`1–77→1–76`、
   `129–187→128–186`、compare 标签、`下标 77–127→76–126`、fail 文案 `hq.js:78→77`、
   以及 `twin.html:2709` 的删除（§9 的 B3 只覆盖 `openWorkbenchMod`，不覆盖此行）。
5. **施工顺序**：先做 §1 的 6 处调用点修复（用 v2.13 行号），再做 §5 的删行与校验脚本同步，
   最后做 §7 版本字串。删行在前会使全部行号移位、增加对不上号的风险。

---

## 1. 调用点逐一核实（6 处）

### 1.0 故障链（6 处共用，逐行证实）

1. 某处先 `curDept = <目标部门>`，再调 `renderSection('hq', '总部总览')`。
2. `renderSection`（`suite.js:68`）→ `secHQ(B, '总部总览')`。
3. `secHQ`（`hq.js:130-131`）首行即 `if (tab === '总部总览') curDept = null;`——**无条件清零**，
   刚设好的 `curDept` 被 wipe；随后 `hq.js:135` 的 `if (curDept)` 分支走不到，直落总部总览渲染
   （`#sheetTitle = '行无疆总部'`、`#sheetSub = '14 大中心'`）。
4. 更正（v2.15 勘误）：`openSheet('hq', …)` 在 sandbox 里**不**触发清零（`suite.js:64` 的 `DEF['hq']='部门总览'`），
   但在已发布的 `twin.html` 里**会**触发清零——`twin.html:2359` 的 `DEF['hq']='总部总览'`，
   `openSheet` 经 `renderSection('hq','总部总览')` 走到 `secHQ`（`twin.html:2711`，sandbox `:130`）即无条件清零。
   因此凡在 `openSheet('hq', …)` 之前设置的 `curDept`，在 twin 里都会被 wipe；v2.14 的 S2/S3/S4/S5/S6
   在 twin 里的 `curDept` 均为 null（可见落点正确只因随后直调 `deptWorkbench` 重渲染）。
   原文「`openSheet` 本身不触发清零」只在 sandbox harness 里成立，不适用于已发布 twin。
   另「`secHQ:131`」是 v2.13 编号，现行号为 sandbox `:130` / twin `:2711`；以下各节提到的 `secHQ:131`
   一律理解为「清零行」。

### 1.1 S1 — ceohub「14 大中心执行力透视」部门行（主修复点）

- **位置**：`sandbox/hq.js:625-627`，在 `renderMod` 的 `mod.sp === 'ceohub'` 分支内
  （分支起 `hq.js:477`，行渲染在 `:578`，`data-ceo-dp` 属性行）。
- **旧代码**（逐字）：
  ```js
  el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
    const target = deptById(tr.dataset.ceoDp);
    if (target) { curDept = target; if (typeof renderSection === 'function') renderSection('hq', '总部总览'); }
  }));
  ```
- **现状**：被 wipe，回总部总览。v2.13 CHANGELOG 已知问题首条即此条。
- **新代码**（无目标 sp，直调 `deptWorkbench`，沿用 v213 §3.4 草案写法，`$` 与
  `deptWorkbench` 均加 `typeof` 守卫；`curDept` 仍要先设，见 §2.3）：
  ```js
  el.querySelectorAll('[data-ceo-dp]').forEach(tr => tr.addEventListener('click', () => {
    const target = deptById(tr.dataset.ceoDp);
    if (target) {
      curDept = target;
      var _B = (typeof $ === 'function') ? $('#sheetBody') : null;
      if (_B && typeof deptWorkbench === 'function') deptWorkbench(_B, target, 0);
    }
  }));
  ```
- **落点**：`wbNav = 0`（`WBNAV[0]` 部门工作台）、`wbMod = 0`（该部门 `mods[0]` 首模块）；
  页签保持现状（进入 ceohub 时页签已是 4 项总部页签且无激活态，`secHQ:135` 调
  `setTabs([...], '')`，直调不碰页签）。

### 1.2 S2 — ceohub「跨中心红线预警」税务行「处理」

- **位置**：`sandbox/hq.js:531`，在 ceohub 分支的 flags 构造内（`hq.js:477-630`）。
- **旧代码**（逐字，单行）：
  ```js
  flags.push({ lv: rt.status === '逾期' ? '高' : '中', tx: rt.period + ' ' + rt.title + '（' + rt.status + ' · ' + _fmtC(rt.taxDue) + '）', dept: '财务管理中心', act: () => { curDept = deptById('fin'); if (typeof renderSection === 'function') renderSection('hq', '总部总览'); } });
  ```
  触发：`hq.js:619` 的 `data-ceo-fl` 按钮 → `fl.act()`。`rt` 为
  `SIM.tax.pendingReturns[0]`（有待申报期次时才生成此 flag，无待申报期次时此调用点不存在）。
- **现状**：被 wipe，回总部总览（意图是进财务管理中心工作台）。
- **新代码**（有明确目标模块 `tax`，走 `openWorkbenchMod`；`fin.mods` 中 `tax` 为下标 3，
  见 §4.2）：
  ```js
  flags.push({ lv: rt.status === '逾期' ? '高' : '中', tx: rt.period + ' ' + rt.title + '（' + rt.status + ' · ' + _fmtC(rt.taxDue) + '）', dept: '财务管理中心', act: () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'tax'); } });
  ```
- **落点**：财务管理中心，`wbNav = 0`、`wbMod = 3`（`税务筹划与申报`）。

### 1.3 S3 — 人力中心「去财务核发 →」`#hrGoFin`

- **位置**：`sandbox/hq.js:887`，在 `renderMod` 的 `mod.sp === 'benefits'` 分支内
  （分支起约 `:874`；按钮渲染在 `:878`，文案「去财务核发 →」）。
- **旧代码**（逐字）：
  ```js
  $('#hrGoFin').addEventListener('click', () => { curDept = deptById('fin'); renderSection('hq', '总部总览'); });
  ```
- **现状**：被 wipe，回总部总览（意图是进财务管理中心工作台的核发模块）。
- **新代码**（目标模块 `payroll`，`fin.mods` 中下标 4，见 §4.2）：
  ```js
  $('#hrGoFin').addEventListener('click', () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'payroll'); });
  ```
- **落点**：财务管理中心，`wbNav = 0`、`wbMod = 4`（`薪酬与五险一金核发`，分支 `hq.js:890`，
  标题含「薪酬与五险一金核发 · 本月用工总支出」）。

### 1.4 S4 — 门店菜单卡直达菜品研发 `dishUIGoWorkbench`

- **位置**：`sandbox/dish/dish-ui.js:459-467`（函数本体；注释块 `:456-458` 须同步改，
  见下）。行号与任务简报一致，无偏差。
- **旧代码**（逐字）：
  ```js
  function dishUIGoWorkbench() {
    try {
      if (typeof openSheet === 'function') openSheet('hq', '总部管理');
      if (typeof deptById === 'function') { try { curDept = deptById('ops'); } catch (e) {} }
      if (typeof renderSection === 'function') renderSection('hq', '总部总览');
      return true;
    } catch (e) { return false; }
  }
  ```
  旧注释（`:456-458`）写的是错误路径本身，须同步改写，否则注释与代码脱节：
  ```js
  /* ================= 导航：从门店菜单卡直达运营中心菜品研发 =================
   * 路径与 twin.html 现有跳转同款：openSheet('hq','总部管理') + curDept=ops +
   * renderSection('hq','总部总览')。全部 typeof 守卫，拼入前点按钮不做任何事。 */
  ```
- **现状**：被 wipe，回总部总览（意图是运营管理中心工作台的菜品研发模块）。
  触发入口：门店详情「本店菜单」卡「去研发新菜」按钮（`twin.html:24309` 的 onclick，
  `dish-ui.js` 拼入点注释 `:487` 附近亦有记载）。
- **新代码**（目标模块 `dishes`，`ops.mods` 中下标 3，见 §4.2；保留外层 try/catch 与
  「无 `openWorkbenchMod` 时回落旧守卫路径、仍返回 `true`」的兼容分支，原因见 §6.3）：
  ```js
  function dishUIGoWorkbench() {
    try {
      if (typeof openWorkbenchMod === 'function') return openWorkbenchMod('ops', 'dishes');
      if (typeof openSheet === 'function') openSheet('hq', '总部管理');
      if (typeof deptById === 'function') { try { curDept = deptById('ops'); } catch (e) {} }
      if (typeof renderSection === 'function') renderSection('hq', '总部总览');
      return true;
    } catch (e) { return false; }
  }
  ```
  新注释（`:456-458` 替换为）：
  ```js
  /* ================= 导航：从门店菜单卡直达运营中心菜品研发 =================
   * v2.14：经 openWorkbenchMod('ops','dishes') 直达（v2.13 深链）；旧路径
   * openSheet + curDept=ops + renderSection('hq','总部总览') 会被 secHQ:131 清零，
   * 只在 openWorkbenchMod 不存在时作回落。全部 typeof 守卫。 */
  ```
  注意：新注释不得出现 `modIx` 子串（`check-hq-talent.mjs` 段 6 子串计数，见 §8）。
- **落点**：运营管理中心，`wbNav = 0`、`wbMod = 3`（`菜品研发`，`dishWorkbenchHome` 渲染）。

### 1.5 S5 — 沉浸跳转 `immJumpTo('finance' / 'bank-loan')`（任务简报漏列，实测第 5 处）

- **位置**：`sandbox/immersion-ui.js:1055-1090`；故障行 `:1082`，辅助 `open` 闭包 `:1069-1077`。
- **旧代码**（逐字）：
  ```js
  var open = function (k, title, tab, deptId) {
    try {
      if (typeof openSheet === 'function') openSheet(k, title);
      if (deptId && typeof deptById === 'function') { try { curDept = deptById(deptId); } catch (e) {} }
      if (tab && typeof renderSection === 'function') renderSection(k, tab);
    } catch (e) {}
  };
  …
  if (target === 'finance' || target === 'bank-loan') { open('hq', '总部管理', '总部总览', 'fin'); return true; }
  ```
- **现状**：被 wipe，回总部总览。`open` 先 `openSheet`（此时 `curDept` 仍 null，进总览），
  再设 `curDept = fin`，再 `renderSection('hq','总部总览')`（`:131` 清零）。v213 的全站 grep
  用的是 `renderSection('hq', '总部总览')` 字面量，此处是变量 `renderSection(k, tab)`，
  故漏网。另两条同函数分支不受影响：`'appr'/'appr-exec'` → 具名页签「审批中心」
  （`:133` 本就清零后进审批中心，正确）；`'rival'/'rivalry'` → `analysis`，与本故障无关。
- **新代码**（`finance` / `bank-loan` 的意图只是「进财务管理中心工作台首页」，无目标模块
  sp，故不走 `openWorkbenchMod`，走 §1.1 同款直调；只改这一行，`open` 闭包与另两分支不动）：
  ```js
  if (target === 'finance' || target === 'bank-loan') {
    try {
      var _fd = (typeof deptById === 'function') ? deptById('fin') : null;
      if (_fd) {
        curDept = _fd;
        if (typeof openSheet === 'function') openSheet('hq', '总部管理');
        var _fB = (typeof $ === 'function') ? $('#sheetBody') : null;
        if (_fB && typeof deptWorkbench === 'function') deptWorkbench(_fB, _fd, 0);
      }
    } catch (e) {}
    return true;
  }
  ```
  注：`openSheet` 在此仅用于开弹层；更正（v2.15 勘误）：原文「`DEF['hq']='部门总览'`，不触发 `:131` 清零」
  只在 sandbox 里成立——已发布 twin 的 `DEF['hq']='总部总览'`（`twin.html:2359`），`openSheet('hq', …)`
  经 `secHQ`（twin `:2711` / sandbox `:130`）会清零 `curDept`，S5 在 twin 里同样被 wipe，v2.15 已在 `:1087` 后补置一次。
  且 `curDept` 已先设，`secHQ:135` 会先渲染一次工作台首页，随后直调再渲染一次同内容，
  两次渲染结果一致，无闪烁外的可观测差异，与 v2.13 `openWorkbenchMod` 的双渲染同款）。
- **落点**：财务管理中心，`wbNav = 0`、`wbMod = 0`（首模块「三级财务核算」）。
- **触发面**：沉浸晨报 / 待办事项中 `goto: 'finance'` / `'bank-loan'` 的卡片
  （`immJumpTo` 经 `ImmUI.jump` 与队列泵调用，`twin.html:6554/6595`）。

### 1.6 S6 — twin 壳待办「报税」项（任务简报漏列，实测第 6 处；无 sandbox 事实源）

- **位置**：`~/workspace/twin-repo/twin.html:1868`，在壳函数 `refreshTodos()` 内
  （函数起 `:1848`，`twin command center shell` 区块，`/* ================= twin command center shell ================= */`
  之后，无 sandbox 事实源、不在 `build-twin.mjs` BLOCKS 内）。
- **旧代码**（逐字，单行）：
  ```js
  items.push({ ic: r0.status === '逾期' ? '⚠️' : '🧾', tx: r0.period + ' ' + r0.title + '（' + r0.freq + ' · ' + r0.status + '）', tg: '报税', act: () => { openSheet('hq', '总部管理'); curDept = deptById('fin'); renderSection('hq', '总部总览'); } });
  ```
  其中 `r0 = SIM.tax.pendingReturns[0]`（有待申报期次时才生成此项）。触发：顶栏待办列表点此项。
- **现状**：被 wipe，回总部总览（意图是进财务管理中心工作台的税务模块；与 S2 同一税务意图，
  不同入口）。
- **新代码**（twin 壳内手工改，有明确 sp `tax`，走 `openWorkbenchMod`；`openWorkbenchMod`
  在 twin 全局可用，`twin.html:2757`）：
  ```js
  items.push({ ic: r0.status === '逾期' ? '⚠️' : '🧾', tx: r0.period + ' ' + r0.title + '（' + r0.freq + ' · ' + r0.status + '）', tg: '报税', act: () => { if (typeof openWorkbenchMod === 'function') openWorkbenchMod('fin', 'tax'); } });
  ```
- **落点**：财务管理中心，`wbNav = 0`、`wbMod = 3`（`税务筹划与申报`）。
- **下游同步警告**：`~/workspace/twin-repo/mobile-sections.js:234` 有此行的逐字副本
  （`mobile.html:935` 注明该文件是「twin 提取段」），另 `:821` / `:1161` 还有 S2 / S3
  的逐字副本——那是 twin 内容被提取进该文件后留下的旧快照，**不是事实源**。
  本批只改 `twin.html:1868`；`mobile-sections.js` 是否随 twin 重新提取/同步，
  须由父级定（它 feeding `twin-repo/mobile.html`，不得当作源码悄悄改）。
  同理 `mobile-sections.js:821/1161` 的 S2/S3 副本随 twin 修复后即过期，也走同一决策，
  不在本批擅自改。

### 1.7 已洗清：不是故障点的同类代码（不动）

| 位置 | 代码 | 结论 |
|---|---|---|
| `hq.js:156-160` `#deptTbl` 行点击 | `curDept = rc.getData(); deptWorkbench(B, curDept, 0);` | 直接调 `deptWorkbench`，不经过 `secHQ:131`，落点正确（v213 §3.3 已证实；Tabulator 异步建表前的点击窗口为已知局限，不在本批改）。浏览器实测须补一次正向验证（见 §6.5）。 |
| `wb.js:91` 与 `hq.js:207` 的 `#bkHub`「← 返回总部总览」 | 先 `curDept = null` 再 `renderSection('hq','总部总览')` | 与 `:131` 清零语义一致，正确；其中 `hq.js:207` 属 hq 版 `deptWorkbench`（twin 不拼入，见 §4.3），twin 里生效的是 `wb.js:91`。 |
| `hq.js:159`（同上 `#deptTbl` 内） | — | 同上。 |
| `hq.js:132-134` 具名页签 | `组织架构` / `审批中心` / `跨部门系统` 各自先 `curDept = null` | 正确，复位语义的一部分（见 §2）。 |
| `cross.js:83`、`proj.js:210` | `renderSection('hq', '审批中心')` | 具名页签，正确，与本故障无关。 |
| `hq.js:182` `openWorkbenchMod` 内 `curDept = d` | 后接 `openSheet`（twin 里 `DEF['hq']='总部总览'`，经 `secHQ` 清零）+ 直调 `deptWorkbench` | **更正（v2.15 勘误）：「正确，v2.13 已验证」只在 sandbox harness 里成立；在 twin 里 `curDept` 为 null（落点正确不等于状态正确），v2.15 已在 `:182` 后补置一次 `curDept = d`。** |

---

## 2. secHQ:131 清零语义核实（不动该行）

### 2.1 实测位置

- sandbox：`hq.js:130-135`（`function secHQ(B, tab) {` 起 `:130`）：
  ```js
  function secHQ(B, tab) {
    $('#sheetTitle').textContent = '行无疆总部'; $('#sheetSub').textContent = '14 大中心'; $('#sheetCrumb').textContent = '';
    if (tab === '总部总览') curDept = null;
    if (tab === '组织架构') { curDept = null; setTabs([...], tab); return hqOrg(B); }
    if (tab === '审批中心') { curDept = null; setTabs([...], tab); return hqApprovals(B); }
    if (tab === '跨部门系统') { curDept = null; setTabs([...], tab); return renderCrossHub(B); }
    if (curDept) { setTabs([...], ''); return deptWorkbench(B, curDept, 0); }
  ```
- twin：`twin.html:2710-2716`，逐字一致（`secHQ` 起 `:2710`，清零行 `:2711`）。

### 2.2 「总部总览」页签复位确实依赖它

- 页签点击路径：`setTabs`（`suite.js:56-60`）给每个页签按钮绑
  `renderSection(curSection, b.dataset.t)`。用户在某部门工作台里点顶部页签「总部总览」时，
  `curDept` 当时仍指向该部门（`deptWorkbench` 不清 `curDept`；只有 `bkHub` 与具名页签分支清），
  全靠 `secHQ:131` 把它清掉，否则 `:135` 的 `if (curDept)` 分支会把用户弹回工作台，
  **永远无法经页签回总览**（只能点「← 返回总部总览」按钮）。删该行 = 修一处坏一处，**禁用**。
- `bkHub` 虽然自己先 `curDept = null`（`:131` 对它冗余），但页签路径没有这层保护，
  故 `:131` 不可删、不可改条件、不可加例外。

### 2.3 6 处改直调后不破坏复位语义

- 6 处新代码都不碰 `secHQ`，且都**保留 `curDept = <目标>` 的赋值**（S2/S3/S4/S6 经
  `openWorkbenchMod` 内部赋值，S1/S5 显式赋值）。因此修复后状态机与原来一致：
  工作台内 `curDept` 为当前部门 → 点页签「总部总览」→ `:131` 清零 → 渲染总览。
- 直调 `deptWorkbench` 时页签保持现状（进入 ceohub 时页签已是 4 项总部页签且无激活态），
  不破坏页签状态；`bkHub` 回总览路径不受影响。
- v213 §3.4 的备选方案（给 `renderSection` / `secHQ` 加第 3 参数透传目标部门）**不采用**：
  `secHQ` 在校验段 2 内，`arg` 要穿过 `setTabs` 的页签点击回调，回归面大于本批首选。

### 2.4 回归验证点（浏览器实测必做，见 §6.5）

- R1：任一工作台内点顶部页签「总部总览」→ 标题「行无疆总部」、副标题「14 大中心」、
  面包屑为空、出现部门总表 `#deptTbl`（14 行），且 `curDept` 已清（随后点页签「组织架构」
  正常进组织架构，不弹回工作台）。
- R2：任一工作台内点「← 返回总部总览」→ 同 R1 落点。
- R3：总部总览内点页签「审批中心」→ 进审批中心（`curDept` 为 null，无串部门）。

---

## 3. 调用点 → 预期落点对照表

| # | 调用点 | 触发来源 | 修复方式 | 预期落点（部门 / 导航 / 模块） | 现网错误落点 |
|---|---|---|---|---|---|
| S1 | ceohub 部门行 `data-ceo-dp`（`hq.js:625-627`） | CEO 经营指挥中枢 → 14 大中心执行力透视表 | 直调 `deptWorkbench(B, target, 0)` | 目标部门 / `wbNav=0` 部门工作台 / `wbMod=0` 首模块 | 总部总览 |
| S2 | 税务红线「处理」`act`（`hq.js:531`） | 同上 → 跨中心红线预警税务行 | `openWorkbenchMod('fin','tax')` | 财务管理中心 / `wbNav=0` / `wbMod=3` 税务筹划与申报 | 总部总览 |
| S3 | 「去财务核发 →」`#hrGoFin`（`hq.js:887`） | 人力中心 → 五险一金与企业年金页 | `openWorkbenchMod('fin','payroll')` | 财务管理中心 / `wbNav=0` / `wbMod=4` 薪酬与五险一金核发 | 总部总览 |
| S4 | `dishUIGoWorkbench`（`dish-ui.js:459-467`） | 门店详情「本店菜单」卡「去研发新菜」 | `openWorkbenchMod('ops','dishes')` | 运营管理中心 / `wbNav=0` / `wbMod=3` 菜品研发 | 总部总览 |
| S5 | `immJumpTo('finance'/'bank-loan')`（`immersion-ui.js:1082`） | 沉浸晨报/待办跳财务 | 直调 `deptWorkbench(B, fin, 0)` | 财务管理中心 / `wbNav=0` / `wbMod=0` 三级财务核算 | 总部总览 |
| S6 | 壳待办「报税」`act`（`twin.html:1868`） | 顶栏待办列表报税项 | `openWorkbenchMod('fin','tax')`（壳内手工改） | 财务管理中心 / `wbNav=0` / `wbMod=3` 税务筹划与申报 | 总部总览 |

落点三要素缺一不可：部门名（`#sheetTitle`）、导航序号（`wbNav` 恒为 0）、模块序号与标题
（`wbMod` + `#modBody` 的 `<h4>`）。只看标题会漏掉“导航错位但模块标题碰巧对上”的情况；
只看 `wbMod` 会漏掉 `openSheet` 第 1 次渲染的干扰（v213 §2 同款要求）。

---

## 4. deptWorkbench 第 4 参数 targetSp 接线核实

### 4.1 v2.13 接线现状（实测，可复用）

- twin 里 `deptWorkbench` 只有 1 个定义：wb.js 版，`twin.html:2834`
  （`function deptWorkbench(B, d, navIx, targetSp)`；段 6 断言 `function deptWorkbench`
  出现 1 次、`modIx` 出现 0 次，仍须保持）。
- wb.js 版解析块（`sandbox/wb.js:65-77`，实测）：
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
- `openWorkbenchMod`（`sandbox/hq.js:176-187`；twin `:2757-2769`，行号与 v213 §9 一致，无漂移）：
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
    if (B) deptWorkbench(B, d, 0, sp); // v2.13：第 3 参恒为 0（部门工作台导航），目标模块走第 4 参 sp
    return true;
  }
  ```
  其中 `openSheet('hq', d.name)` 会先经 `secHQ:135` 渲染一次工作台首页（`wbMod=0`），
  随后直调 `deptWorkbench(B, d, 0, sp)` 再渲染一次目标模块——双渲染、后者胜出，
  是 v2.13 已接受的机制，本批沿用，不另做优化。

### 4.2 sp → wbMod 对照（实测 `DEPTS` 定义，`hq.js:8-25`）

| 部门 | mods 顺序（下标） | 本批用到的 sp |
|---|---|---|
| `ops` 运营管理中心（`hq.js:9`） | 0 `diag` 门店经营诊断系统、1 区域运营（无 sp）、2 营业标准与评级（无 sp）、**3 `dishes` 菜品研发** | `dishes` → `wbMod=3`（S4；与 v213「去看菜品」一致） |
| `fin` 财务管理中心（`hq.js:25`） | 0 三级财务核算（无 sp）、1 三大报表与资金（无 sp）、2 `finreport`、**3 `tax` 税务筹划与申报**、**4 `payroll` 薪酬与五险一金核发**、5 `bankfin`、6 `credit`、7 `valuation` | `tax` → `wbMod=3`（S2、S6）、`payroll` → `wbMod=4`（S3） |
| `exp` 拓展建设中心 | 0 `expops` 选址评估与工程督办 | 本批不用（v2.13 已通，回归不断言） |

### 4.3 两个 `deptWorkbench` 并存的说明（开发组必读）

- `hq.js:188-214` 还有一个 hq 版 `deptWorkbench(B, d, modIx)`（第 3 参是模块序号，
  无第 4 参）。v2.12 路线 B 定案：**不删、不拼进 twin**。twin 里生效的是 wb.js 版；
  sandbox 单文件测试里它是回落定义（`hq-workbench-header.test.js` 第二个 describe
  只加载 `hq.js`，断言副标题回落分支，删掉会杀掉该测试）。
- 本批直调 `deptWorkbench(B, d, 0)` 在两版语义下结果一致：wb 版 → `navIx=0`（部门工作台）、
  `wbMod=0`（首模块）；hq 版 → `modIx=0`（首模块）。无歧义。
- 但 sp 路径（S2/S3/S4/S6）**只在 wb.js 版下正确**：hq 版忽略第 4 参，会落首模块。
  因此 §6 的单元测试必须沿用 v213 harness 的 `LOAD_ORDER`
  （`tests/unit/harness.js:11`：`['store.js', 'hq.js', 'wb.js', 'talent.js', 'expand.js',
  'appr.js', 'cross.js', 'proj.js', 'life.js']`——`wb.js` 在 `hq.js` 之后加载，与 twin 一致，
  `deptWorkbench` 以 wb.js 版为准）。hq.js-only 的测试环境不得用来断言 sp 落点。

### 4.4 为什么不扩展 `openWorkbenchMod` 接受无 sp（裁决）

- S1/S5 无目标模块，若把 `openWorkbenchMod` 改成「sp 缺省时进首页」，等于改动一个
  v2.13 已测试定型的函数契约（`openWorkbenchMod('ops','nope')` 返回 `false` 且状态不变
  的断言在 `workbench-deeplink-v213.test.js` 里），且要重测两条竞品直达路径。
  本批不做：无 sp 的 2 处走 §1.1/§1.5 的直调写法，有 sp 的 4 处走 `openWorkbenchMod`。

---

## 5. legacyDeptApprCount 清理（完整清单）

### 5.1 事实核实

- 定义：`sandbox/hq.js:77`（1 行）：
  ```js
  function legacyDeptApprCount() { return DEPTS.reduce((n, d) => n + d.appr.length, 0); }
  ```
  在段 2 hq-part1 的 `1–77` 半段内。
- **0 调用仍成立**：全站 grep（`~/workspace/game-dev/sandbox/` + `~/workspace/twin-repo/sandbox/` +
  `twin.html`，排除历史归档）只有定义处 3 命中：`sandbox/hq.js:77`、`twin-repo/sandbox/hq.js:77`、
  `twin-repo/twin.html:2709`；`tests/` 下 0 命中；无任何调用者。
  现行待审批计数走 `apprCount()`（`secHQ` 总览）与 `APPR` 过滤（工作台各处）。
- v2.13 不删的理由仍然成立：删 1 行会让 `hq.js` 自 `:78` 起全部行号 −1，撞上校验脚本段 2
  的硬编码行窗（`sbHq.slice(77, 128)` 首行断言先红）——但 v2.14 的任务就是连校验脚本一起改掉，
  故本批删。

### 5.2 删行后段 2 的变化（推演 + 实测锚点）

删 `hq.js:77` 整行后：旧 `:78`（弹层基础设施注释）→ 新 `:77`；旧 `:79` → 新 `:78`；
旧 `:80-81`（dispVal 守卫）→ 新 `:79-80`；旧 `:82-128`（helpers 块）→ 新 `:81-127`
（其中旧 `:128` 空行 → 新 `:127` 空行）；旧 `:129`（`secHQ` 起）→ 新 `:128`；
旧 `:187`（`openWorkbenchMod` 闭合）→ 新 `:186`。跳过区仍为 **51 行**（行数不变，
只是整体前移 1 行）；`sbSeg` 拼接由 `1–77 + 129–187` 变为 `1–76 + 128–186`。

### 5.3 校验脚本须同步改的全部内容（逐行对照，9 行）

`~/workspace/twin-repo/scripts/check-hq-talent.mjs` 现行行号 → 改后：

| # | 脚本行号 | 旧（逐字关键部分） | 新 |
|---|---|---|---|
| 1 | `:10`（头注释） | `段 2 跳过 hq.js:78–128：78–79 是弹层基础设施注释、80–81 是 dispVal 守卫（仅 sandbox 单文件测试用，twin 里不存在），` | `段 2 跳过 hq.js:77–127：77–78 是弹层基础设施注释、79–80 是 dispVal 守卫（仅 sandbox 单文件测试用，twin 里不存在），` |
| 2 | `:11`（头注释） | `82–128 是 helpers 块（已由段 1 单独比对；其中 128 行为空行），故 hq-part1 取 1–77 + 129–187 拼接。` | `81–127 是 helpers 块（已由段 1 单独比对；其中 127 行为空行），故 hq-part1 取 1–76 + 128–186 拼接。` |
| 3 | `:91`（段 2 注释） | `sandbox 取 1–77 + 129–187 拼接` | `sandbox 取 1–76 + 128–186 拼接` |
| 4 | `:102`（跳过区注释） | `跳过区 = hq.js 78–128 行（下标 77–127）：78–79 弹层基础设施注释 + 80–81 dispVal 守卫 + 82–128 helpers 块（段 1 已比）。` | `跳过区 = hq.js 77–127 行（下标 76–126）：77–78 弹层基础设施注释 + 79–80 dispVal 守卫 + 81–127 helpers 块（段 1 已比）。` |
| 5 | `:103`（代码） | `const skipped = sbHq.slice(77, 128);` | `const skipped = sbHq.slice(76, 127);` |
| 6 | `:104`（fail 文案） | `跳过区内容与预期不符（hq.js:78 预期为弹层基础设施注释、80–81 为 dispVal 守卫），首行实际：` | `跳过区内容与预期不符（hq.js:77 预期为弹层基础设施注释、79–80 为 dispVal 守卫），首行实际：` |
| 7 | `:105`（pass 文案） | `hq.js:78–79 弹层基础设施注释 + 80–81 dispVal 守卫（仅 sandbox 单文件测试用，twin 无此行）+ 82–128 helpers（段 1 已比），共跳过 51 行` | `hq.js:77–78 弹层基础设施注释 + 79–80 dispVal 守卫（仅 sandbox 单文件测试用，twin 无此行）+ 81–127 helpers（段 1 已比），共跳过 51 行` |
| 8 | `:106`（代码） | `const sbSeg = [...sbHq.slice(s0, 77), ...sbHq.slice(128, s1 + 1)];` | `const sbSeg = [...sbHq.slice(s0, 76), ...sbHq.slice(127, s1 + 1)];` |
| 9 | `:107`（compare 标签） | `` `hq.js ${ln(s0)}–77 + 129–${ln(s1)}` `` | `` `hq.js ${ln(s0)}–76 + 128–${ln(s1)}` `` |

- 段 2 首行断言的**预期值**（删行后）：`skipped[0]`（即新 `hq.js:77`）须含 `弹层基础设施`；
  `skipped.join('\n')` 须含 `dispVal`；pass 文案为第 7 行新文案；compare 标签为
  ``hq.js 1–76 + 128–186``（`s0=1`、`s1=186` 时）。
- 其余段不受影响：段 1（锚点定位）、段 3（锚点定位，`renderMod` 内容随 §1 改动但行号不写死）、
  段 4–7（锚点/md5；段 7 要求镜像 md5 一致，见 §5.4 第 3 项）。

### 5.4 删行清单（照单执行，含 v213 清单漏项）

1. 删 `sandbox/hq.js:77` 整行（只删这一行，不动上下行；删后 `DEPTS.forEach(d => d.icon = d.id);`
   与 `let curDept = null;` 直接相邻，原样）。
2. 按 §5.3 的 9 行表改 `check-hq-talent.mjs`（**不得只改其中几行**；凡含 `77/78/79/80/81/
   82/128/129/187` 的段 2 相关数字与文案都在表内，改完 grep `78–128|1–77|129–187|slice(77`
   在该脚本内应为 0 命中）。
3. 镜像同步：`cp sandbox/hq.js → twin-repo/sandbox/hq.js`（删后 md5 须一致，段 7 检查）。
4. **twin.html 删 1 行**：删 `twin.html:2709` 的
   `function legacyDeptApprCount() { return DEPTS.reduce((n, d) => n + d.appr.length, 0); }`
   整行（该行在段 2 的 `1–77` 半段内，`secHQ` 起的上一行；删后 twin 行数 −1）。
   注意：v213 清单第 ③ 项写的「按 §9 做 B3 式替换」**不覆盖此行**——§9 的 B3 只换
   `openWorkbenchMod`（`hq.js:176-187`）；此行须单独列一步手工删除，以锚点定位，不写死行号。
5. 全站 grep `legacyDeptApprCount`：`sandbox/`、`twin-repo/sandbox/`、`twin.html` 须为 0 命中
   后再合入。
6. **不动**：`twin-repo/versions/v*/index.html` 各归档版本里的同名行（历史归档，永不动）；
   `CHANGELOG.md` 里 v2.13 条目的「legacyDeptApprCount 是死函数」已知问题行（历史记录，
   不改；v2.14 条目另写已清理）。

### 5.5 删行后的行号移位表（供开发组与测试组对号）

| 内容 | v2.13 行号 | 删行后行号 |
|---|---|---|
| `secHQ` 起 / `:131` 清零行 | `hq.js:130` / `:131` | `:129` / `:130` |
| `openWorkbenchMod` | `hq.js:176-187` | `:175-186` |
| S2 税务红线 `act` | `hq.js:531` | `:530` |
| S1 ceohub 部门行处理器 | `hq.js:625-627` | `:624-626` |
| S3 `#hrGoFin` 处理器 | `hq.js:887` | `:886` |
| `renderMod` 的 `tax` / `payroll` 分支 | `hq.js:909` / `:890` | `:908` / `:889` |
| `dish-ui.js`、`immersion-ui.js` 各处 | 不变 | 不变（不在 hq.js 内） |
| `twin.html` 的 `secHQ` / `openWorkbenchMod` / `deptWorkbench`(wb) | `:2710` / `:2757` / `:2834` | 各 −1（仅因 `:2709` 删行；S1–S3 的 twin 行号另随 B3 替换内容行数变化，以锚点为准） |

---

## 6. 测试清单

### 6.1 新文件 `sandbox/tests/unit/workbench-deeplink-v214.test.js`

沿用 v213 harness（`tests/unit/harness.js`，`LOAD_ORDER` 见 §4.3；`$` 按
`hq-workbench-header.test.js` 的 `installDollar` 模式桩，`#modBody` 等选择器返回同一只假元素）：

1. **S1 ceohub 部门行**：模拟 `data-ceo-dp` 点击（或直接复现处理器逻辑
   `curDept = deptById('ops'); deptWorkbench($('#sheetBody'), target, 0)`）→
   `#sheetTitle` 为 `运营管理中心`、`wbNav === 0`、`wbMod === 0`、`#sheetCrumb` 为
   `行无疆总部 › 运营管理中心`；再点 `fin` 行 → 标题为 `财务管理中心`。
   回归断言：调用后 `curDept` 仍为目标部门（直调不经过 `secHQ:131`，故不被清零）。
2. **S2 税务红线**：`openWorkbenchMod('fin','tax')` 返回 `true`；`wbNav === 0`、
   `wbMod === 3`；`#sheetTitle` 为 `财务管理中心`；`#modBody` 内含 `税务筹划与申报`。
3. **S3 去财务核发**：`openWorkbenchMod('fin','payroll')` 返回 `true`；`wbNav === 0`、
   `wbMod === 4`；`#modBody` 内含 `薪酬与五险一金核发`。
4. **S4 菜品研发**：`dishUIGoWorkbench()` 返回 `true`（须加载 `dish-ui.js`；
   断言与 v213 用例 2 同款：`wbNav === 0`、`wbMod === 3`、`#sheetTitle` 为
   `运营管理中心`、`#modBody` 内含 `菜品研发`）。
5. **S5 沉浸财务跳**：加载 `immersion-ui.js` 后 `immJumpTo('finance')` 与
   `immJumpTo('bank-loan')` 均返回 `true`，落点财务管理中心 `wbNav === 0`、`wbMod === 0`；
   对照：`immJumpTo('appr')` 仍进审批中心（不受影响）。
6. **复位回归**：在工作台状态下调 `secHQ(B, '总部总览')`（`curDept` 先设为某部门）→
   `curDept === null`，且渲染出总部总览（标题「行无疆总部」）；随后 `secHQ(B, '审批中心')`
   正常进审批中心。
7. **非法输入零回归**（沿用 v213 用例 3）：`openWorkbenchMod('nope','tax')` /
   `openWorkbenchMod('fin','nope')` / `openWorkbenchMod('ops','tax')` 均返回 `false`，
   且调用前后 `curDept` / `wbNav` / `wbMod` 不变。
8. **旧调用点零回归**（沿用 v213 用例 4–5）：`deptWorkbench(B, fin, 3)` → `wbNav === 3`、
   `wbMod === 0`；`deptWorkbench(B, ops, 0, '不存在的sp')` → `wbMod === 0` 不抛错；
   `openWorkbenchMod('exp','expops')` / `openWorkbenchMod('ops','dishes')` 仍为 v213 断言值。

### 6.2 旧文件

- `workbench-deeplink-v213.test.js` 全绿（7 用例，不得改断言）。
- `hq-workbench-header.test.js` 全绿（hq 版 `deptWorkbench` 回落定义仍在，不得因 §5 删行而动它）。
- `save.test.js`、`v25-reg-batch.test.js`：版本字串改 v2.14 后全绿（见 §7）。

### 6.3 已知测试交互（开发组必读）

- `dish-entry.test.js:304-307` 现断言：`dishUIGoWorkbench()` 在**无 `openSheet` /
  `deptById` 的沙箱**里返回 `true`。§1.4 的新代码保留了「`openWorkbenchMod` 不存在时
  回落旧守卫路径、仍返回 `true`」的分支，正是为了保住这条断言；改完先跑该文件，
  若红，查测试环境的加载清单（是否加载了 `hq.js`），不得反过来把新代码的回落分支删掉。
- S5 的 `immJumpTo` 测试须确认现有 `immersion.test.js` / `immersion-scene.test.js`
  里有无对 `immJumpTo('finance')` 落点的旧断言；有则同步更新，无则新增（§6.1 用例 5）。
- S6（壳 `refreshTodos`）无 sandbox 事实源、无单元测试覆盖，只走 §6.5 浏览器实测。

### 6.4 校验与冒烟

- `node scripts/check-hq-talent.mjs` 7 段全绿（段 2 红先查 §5.3 的 9 行是否改全、
  再查 `twin.html:2709` 是否已删；段 6 红先查新注释/新代码里是否漏进 `modIx` 子串；
  段 7 红先查镜像 md5）。
- `test-all.sh`：Vitest 全量 + 防漂移校验 + 冒烟 15/15 全 0 才继续。
  注意冒烟跑的是 `ui-framework/prototype/twin.html`（可能滞后数个版本），
  冒烟通过后还须另起服务跑 **`twin-repo/twin.html`** 做 §6.5 的浏览器实测，不得以原型冒烟代替。

### 6.5 浏览器实测清单（`twin-repo/twin.html`，零 pageerror、零 console error）

| # | 操作 | 应显示（标题 / 副标题 / 内容标志） |
|---|---|---|
| B1 | 总部管理 → CEO 办公室 → 模块「CEO 经营指挥中枢」→ 下拉到「14 大中心执行力透视（点击进入）」表，点「运营管理中心」行 | 标题 `运营管理中心`；面包屑 `行无疆总部 › 运营管理中心`；副标题为该部门使命（`让每一家直营门店都稳定盈利、高效运转。`）；左侧导航首项 `部门工作台` 高亮；内容区为首模块「门店经营诊断系统」 |
| B2 | 同 B1，点「财务管理中心」行 | 标题 `财务管理中心`；面包屑 `行无疆总部 › 财务管理中心`；副标题 `守住现金流底线，让每一分钱都有账可查。`；内容区为首模块「三级财务核算」 |
| B3 | ceohub「跨中心红线预警」里税务行点「处理」（需有待申报期次；无则用 S6 或 B5 的税务路径代验，并在报告里注明） | 标题 `财务管理中心`；模块切换到 `税务筹划与申报`（`#modBody` 内 `<h4>` 含 `税务筹划与按期申报`，待申报期次表可见） |
| B4 | 人力资源中心 → 模块「五险一金与企业年金」→ 点「去财务核发 →」 | 标题 `财务管理中心`；模块 `薪酬与五险一金核发`（`<h4>` 含 `薪酬与五险一金核发 · 本月用工总支出`，有「提前核发本月薪酬」按钮） |
| B5 | 任一门店 → 「本店菜单」卡 → 点「去研发新菜」 | 标题 `运营管理中心`；模块 `菜品研发`（菜品研发页，有「想个新菜」表单）；**回归断言**：不得落在「部门预算」 |
| B6 | 沉浸晨报/待办里 `finance` 跳转（或控制台调 `immJumpTo('finance')`） | 标题 `财务管理中心`；模块首项「三级财务核算」 |
| B7 | 顶栏待办列表 → 报税项（需有待申报期次；无则控制台复核 `refreshTodos` 的 `act` 已换 `openWorkbenchMod`，并在报告里注明） | 标题 `财务管理中心`；模块 `税务筹划与申报`（同 B3 标志） |
| B8 | **复位回归 R1**：任一工作台内点顶部页签「总部总览」 | 标题 `行无疆总部`；副标题 `14 大中心`；面包屑为空；出现 14 行部门总表 `#deptTbl`（含「工作台 →」操作列） |
| B9 | **复位回归 R2**：任一工作台内点「← 返回总部总览」 | 同 B8 落点 |
| B10 | **正向对照**：总部总览表 `#deptTbl` 点任意部门行 | 直接进该部门工作台（标题为部门名），与 B1/B2 落点一致 |
| B11 | 版本三要素 | `TWIN_GAME_VERSION v2.14`、设置页 `v2.14`、手动保存 toast `· v2.14` |
| B12 | 竞品回归 | 竞品情报「去看菜品」仍落菜品研发（`wbNav=0` / `wbMod=3`）、「去看选址」仍落选址评估 |

---

## 7. 版本字串与集成发布流程

### 7.1 版本字串清单（`v2.13` → `v2.14`，存档格式仍为 1）

| # | 文件 | 行号（v2.13 实测） | 改前 | 改后 |
|---|---|---|---|---|
| 1 | `sandbox/save.js` | `:4`（头注释） | `…游戏版本 v2.13；` | `…游戏版本 v2.14；` |
| 2 | `sandbox/save.js` | `:20`（注释） | `gameVersion: 'v2.13',` | `gameVersion: 'v2.14',` |
| 3 | `sandbox/save.js` | `:92` | `var TWIN_GAME_VERSION = 'v2.13';` | `var TWIN_GAME_VERSION = 'v2.14';` |
| 4 | `sandbox/tests/unit/save.test.js` | `:94`（用例名）、`:97`、`:110`、`:125`、`:138`、`:431` | 6 处 `'v2.13'` / `v2.13` | 6 处改为 `v2.14` |
| 5 | `sandbox/tests/unit/v25-reg-batch.test.js` | `:526`（用例名）、`:560`、`:582`、`:603`（注释）、`:606`、`:609` | 6 处 `v2.13` | 6 处改为 `v2.14`（`:526` 改为“v2.4 导出档读入 v2.14”） |
| 6 | `twin-repo/twin.html` | `:13319`（设置页硬编码；v213 规格写的是 `:13312`，已漂移 7 行，**以锚点 `<b>v2.13</b>` 定位，不写死行号**） | `<b>v2.13</b>` | `<b>v2.14</b>`（集成组手工改，不在任何 sandbox 源码里；v2.11/v2.12/v2.13 三度踩中的陷阱，见 §7.2 第 5 步） |

- 不动：`TWIN_SAVE_FORMAT = 1`（`save.js:91`）；`save.js:830` 的保存 toast 读
  `TWIN_GAME_VERSION` 常量，自动变 `· v2.14`，不用改；`suite.js:332` 的 `V23 · 真实地图版`
  （手机游戏设置页，V23 已封存）；`tests/e2e/v211-verify.mjs:54` 的 `v2.11`（历史验证脚本，
  归档不动）；各历史规格文档里的 `v2.13`（归档记录，不动）。
- 验收门：拼版后 `grep -c 'v2.13' twin.html` 必须为 **0**（`CHANGELOG.md` 里的历史
  `v2.13` 条目不计入此门）；`grep -c 'v2.14' twin.html` 必须与 §7.1 的 4 处版本字串
  + 规格强制的代码注释数一致（v2.13 同款口径：4 处版本字串 + 2 处 `v2.13` 代码注释，
  注释删了会与 sandbox 脱节使 `--check` 报不同步，故保留——v2.14 的新注释里若写版本号，
  同理保留并计入）。

### 7.2 集成与发布流程（开发组只做到 sandbox，之后按顺序交棒）

1. **开发组**：改 `sandbox/hq.js`（§1.1–§1.3，3 处 + §5.1 删 1 行）、
   `sandbox/dish/dish-ui.js`（§1.4，函数 + 注释）、`sandbox/immersion-ui.js`（§1.5，1 行）、
   `sandbox/save.js`（§7.1，3 处）、测试（§6.1 新文件 + §6.2 两处旧文件）。
   改完先在 sandbox 跑 `npx vitest run tests/unit/workbench-deeplink-v214.test.js
   tests/unit/workbench-deeplink-v213.test.js tests/unit/dish-entry.test.js
   tests/unit/hq-workbench-header.test.js tests/unit/save.test.js
   tests/unit/v25-reg-batch.test.js`，全绿再交棒。
2. **镜像同步**（集成组）：`cp` 事实源到 twin 仓库镜像——`sandbox/hq.js`、
   `sandbox/dish/dish-ui.js`、`sandbox/immersion-ui.js`、`sandbox/save.js`、
   相关测试文件 → `twin-repo/sandbox/`。教训（v1.8）：`build-twin.mjs` 读的是
   **twin 仓库内 `sandbox/` 镜像**，不是 `~/workspace/game-dev/sandbox/`；
   不同步镜像就拼版，构建会静默报“已是最新”。
3. **`build-twin.mjs --check`**（集成组，twin 仓库根目录）：先 `--check`，确认
   `dish-ui.js`、`immersion-ui.js`、`save.js` 三块待同步；再跑写盘。
   `hq.js` 不在 BLOCKS 内，本步管不到它，是正常的，不得因此把 `hq.js` 塞进 BLOCKS
   （v2.12 路线 B 定案）。
4. **hq.js 段手工替换**（集成组，锚点定位，不写死行号）：把 sandbox `hq.js` 的改动段
   精确替换进 twin.html 对应处——段 2 半段（删 `legacyDeptApprCount` 1 行，
   `twin.html:2709`）与段 3 `hq-fin` 段内 3 处调用点（S1/S2/S3）。
   替换前后除删行外整文件行数不变（S1–S3 均为等行或行数明确的改写，须在报告里写清行数变化）。
5. **twin 壳手工改**（集成组，2 处，均不在任何 sandbox 源码与 BLOCKS 内）：
   `twin.html:1868` 的 S6 待办「报税」`act`（§1.6）与 `:13319` 的设置页 `<b>v2.13</b>`。
6. **`check-hq-talent.mjs` 全绿**（集成组）：`node scripts/check-hq-talent.mjs`，
   7 段全绿才继续；段 2 红先查 §5.3 的 9 行是否改全、再查 `twin.html:2709` 是否已删；
   段 6 红先查 `modIx` 是否漏进 twin；段 7 红先查镜像 md5（回第 2 步）。
7. **`test-all.sh`**（`sandbox/` 下一键）：Vitest 全量 + 防漂移校验 + 冒烟 15/15，
   汇总三项全 0 才继续；冒烟通过后另起服务跑 **`twin-repo/twin.html`** 做 §6.5 的浏览器实测。
8. **CHANGELOG**（发布组）：`twin-repo/CHANGELOG.md` 顶部加 `## v2.14 - 2026-12-11` 条目：
   深链修复（S1–S6）、死函数清理、版本字串、测试数；**已知问题删除 2 条**——
   「CEO 指挥中枢部门行点击落点为总部总览」与「legacyDeptApprCount 是死函数」
   （本版已修/已清）；其余已知问题原样带过：成都公交 OSM 现状、public 记录无自动到期流转、
   68 店快进墙钟抖动。不得把 S5/S6 写成 v2.13 已修（它们是本版新发现的漏网点），
   也不得删掉其余 3 条。
9. **归档与发布**（发布组，按六步版本流程）：测试通过的 HTML 存
   `versions/v214/index.html`；根目录 `index.html` 更新为正式发布版；
   发 GitHub Release（版本号、发布日期、更新说明、可下载文件）。
   版本号核对四方一致：`save.js` 常量、`twin.html` 设置页、`TWIN_GAME_VERSION`
   运行时值、手动保存 toast——四处皆为 `v2.14`。

---

## 8. 界面文案

- **本批预计无新文案**：修复只改落点，不新增按钮、标题、空态文案。以下均为既有文案，
  本批只确认它们在正确落点出现，不改写：
  1. 「处理」——ceohub 红线预警税务行按钮（`hq.js:531` 附近，`data-ceo-fl`）。
  2. 「去财务核发 →」——人力中心五险一金页按钮（`hq.js:878`）。
  3. 「去研发新菜」——门店菜单卡按钮（`twin.html:24309`）。
  4. 「税务筹划与申报」——财务管理中心模块标题（`hq.js:25` / `renderMod :909`）。
  5. 「薪酬与五险一金核发」——财务管理中心模块标题（`hq.js:25` / `renderMod :890`）。
  6. 「菜品研发」——运营管理中心模块标题（`hq.js:9` / `dishWorkbenchHome`）。
  7. 「报税」——壳待办列表项标签（`twin.html:1868`）。
  8. 工作台页眉：标题 = 部门名、面包屑 = `行无疆总部 › 部门名`、副标题 = 部门使命
     （RUN-6 口径，`wb.js:78-80`），本批落点变化不改变页眉文案本身。
- 禁令重申（用户 2026-12-02 长期规则）：界面文案只写游戏世界里的事，不写架构词
  （三层架构、GOAP、Utility AI、决策引擎、规则引擎、状态机、LLM 等）与功能清单式副标题。
  本批新增的唯一代码注释（`dish-ui.js:456-458`）是**代码注释**，不受界面禁令约束，
  但注释里同样不得出现 `modIx`（段 6 子串计数）。
- 逐条复查清单（供界面组按 `game_ui_copy_audit` 技能复核）：B1–B7 每个落点的标题/副标题/
  面包屑逐条看一遍，不得只 grep 关键词（2026-12-03 教训：只 grep 会漏副标题清单类违规）。

---

## 9. 不动项确认

1. **成都公交 OSM 现状**：成都公交线只有 30 条左右、地图上比较稀，是 OSM 数据现状，
   本批不动（v2.11 / v2.12 / v2.13 已知问题原样带过）。
2. **纯离线全国图，不接高德**：`china.pmtiles` 自托管、无密钥、无配额；高德密钥即便
   注册了也不启用。本批不碰任何地图数据源、瓦片与图层开关。
3. **RUN-13 不在本批**：云存档浏览器段在可直连环境的复跑仍待办，与深链无关。
4. **public 记录无自动到期流转**：既定口径，须经修复线流转；本批不加自动流转。
5. **68 店快进预算不放宽**：`sim-perf` lean 150ms 预算不变；墙钟负载窗口抖动属
   共享 VM 抢占的环境问题，不在本批以放宽预算“修掉”。
6. **玩家公司未上市**：`st.ipo` 恒 `null`（`capital/capital.js:184` 注释
   `ipo: null, // 四期（稿 §10），一期恒 null`）。本批不碰 IPO 流程、股权结构、注册资本、
   资本事件映射与任何股价冲击带。
7. **V23 手机游戏封存不动**：游戏仓库 HEAD 停在 `df896aa`，不发新版、不改动。
   （另见 §1.6：`twin-repo/mobile-sections.js` 是 twin 提取段，其同步须父级另定，
   不在本批擅自改。）
8. **`hq.js` 版 `deptWorkbench` 不删、不拼进 twin**（v2.12 路线 B 定案维持）；
   `WBNAV` / `DEPTS.mods` 顺序、选址立项 ¥116,000、任何数值口径不动；
   存档格式仍为 1。

---

## 10. 与草案不符的发现（汇总，须父级知晓）

| # | 草案说法 | 实测结果 | 影响 |
|---|---|---|---|
| D1 | 修复 4 处调用点 | **实测 6 处**。漏：S5 `immersion-ui.js:1082`（变量 `renderSection(k, tab)`，字面量 grep 漏网）；S6 `twin.html:1868`（twin 壳代码，无 sandbox 事实源，sandbox 内 grep 漏网）。`v213-scope.md §3.2` 的 4 处表同样漏了这两处。 | 本批按 6 处施工、6 处同验；S6 另涉 `mobile-sections.js` 同步决策（§1.6）。 |
| D2 | 「v2.14 清理清单已精确列出（含校验脚本 7 处数字/文案改动），无需重新侦察」 | 清单**存在**（`v213-scope.md §5`），但**不全**：只列了 3 处代码 `slice` 与 2 个文案方向，漏了 §5.3 表中的第 1、2、4、6、9 行相关改动（`80–81`、`82–128`、空行 `128`、`1–77` / `129–187`、compare 标签、下标、`fail` 文案 `hq.js:78`），且未提 `twin.html:2709` 的删除（B3 不覆盖）。完整清单见 §5.3–§5.4（校验脚本 9 行 + twin 删 1 行 + 镜像同步）。 | 开发组须按 §5.3 的 9 行表施工，不得按 v213 清单照抄；否则段 2 必红。 |
| D3 | `dish-ui.js:459-467` | **一致**。函数本体 `459–467`，注释块 `456–458`（须同步改，见 §1.4）。 | 无。 |
| D4 | `hq.js:531` / `hq.js:887` / ceohub 行处理器 | **一致**：`:531` 税务红线、` :887` `#hrGoFin`、`:625-627` ceohub 行。`secHQ:131` 位置一致（`hq.js:131`，twin `:2711`）。 | 无。 |
| D5 | `twin.html` 设置页版本字串 `:13312`（v213 §4/§9） | **已漂移**：现为 `:13319`。`openWorkbenchMod` 仍在 `:2757`，无漂移。 | 设置页改动以锚点 `<b>v2.13</b>` 定位，不写死行号（见 §7.1 第 6 行）。 |
| D6 | `openWorkbenchMod` 可供本批 4 处直调复用 | **部分成立**：有 sp 的 4 处（S2/S3/S4/S6）可复用；无 sp 的 2 处（S1/S5）不可复用（`openWorkbenchMod` 遇非法/缺失 sp 返回 `false`，不渲染），须走 §1.1/§1.5 的直调 `deptWorkbench(B, d, 0)`。不扩展 `openWorkbenchMod` 签名（见 §4.4 裁决）。 | 按 §3 对照表分两路施工。 |
| D7 | —（草案未提） | `dish-entry.test.js:307` 断言 `dishUIGoWorkbench()` 在无 `openSheet` / `deptById` 的沙箱里返回 `true`；§1.4 的新代码保留回落分支保住该断言，开发组改完须先跑该文件（见 §6.3）。 | 测试交互，非代码问题。 |
| D8 | —（草案未提） | `mobile-sections.js:821/1161` 还有 S2/S3 的逐字副本（twin 提取段旧快照）；随 twin 修复后即过期，同步决策见 §1.6。 | 须父级定是否重新提取，不得擅自改。 |

---

## 附录：核实方法（供复核）

- 调用点全量 grep：`rg -n "renderSection\('hq', '总部总览'\)" sandbox/ twin.html`（得 S1/S2/S3/S6
  与两处 `bkHub`）；`rg -n "renderSection\(k, tab\)" sandbox/immersion-ui.js`（得 S5，
  字面量 grep 漏网的原因）；`rg -n "curDept = " sandbox/ --glob '*.js'`（穷尽赋值点，
  逐一排查，余下皆为 `bkHub` / 具名页签 / `openWorkbenchMod` / `#deptTbl`，见 §1.7）。
- `secHQ:131` 依赖：`rg -n "function setTabs|renderSection\(curSection" sandbox/suite.js`
  （页签点击路径）；`openSheet` 的 `DEF['hq']='部门总览'` 在 `suite.js:61-66`。
- `legacyDeptApprCount`：`rg -n "legacyDeptApprCount" sandbox/ twin-repo/sandbox/ twin.html`
  （3 命中，皆为定义；`tests/` 0 命中）；归档 `versions/v*/index.html` 内的同名行是历史版本，
  不计入、不改动。
- `targetSp`：`rg -n "function deptWorkbench|function openWorkbenchMod" twin.html`
  （`deptWorkbench` 1 处 `:2834`、`openWorkbenchMod` 1 处 `:2757`）；`wb.js:65-77` 解析块；
  `DEPTS` 的 `mods` 顺序在 `hq.js:9`（ops）与 `:25`（fin）。
- `st.ipo`：`rg -n "ipo:" sandbox/capital/capital.js`（`:184`，`ipo: null`，一期恒 null）。
