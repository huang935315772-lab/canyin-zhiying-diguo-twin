# 企业估值引擎 · 拼接说明（给协调员/集成工人）

依据：`sandbox/VALUATION-DESIGN.md`（稿 §11.2 / §14.1）。估值模块现按用户定的
目录结构落在 `sandbox/finance/` 十个文件（原平铺 `sandbox/valuation.js` 已拆分
迁入，行为不变），本说明随模块迁入 `sandbox/finance/VALUATION-SPLICE.md`。
**没有改 twin.html、没有改任何现有 sandbox 文件**（拆分时仅删除了平铺的
`sandbox/valuation.js` 本体，其内容已全部迁入 finance/）。
下面 ①②③ 是需要协调员动手的全部事项，逐项可执行。

---

## ① 插入锚点（finance/ 十文件拼入 twin.html）

- 文件：`sandbox/finance/` 十个文件**按下列顺序全文**拼入（含 `accounting.js`
  顶部的 `VAL_PARAMS`、`VAL_SCENARIOS` 等常量块——只拼函数会报
  ReferenceError，见 game-dev/AGENTS.md 的拼接教训）。加载顺序（参数区
  `VAL_PARAMS` 在最先加载的 `accounting.js` 顶部，`VAL_READY` 由第 9 个文件
  `valuation.js` 末尾置 true）：
  1. `finance/accounting.js`（会计核算：参数区/适配器/快照采集）
  2. `finance/ledger.js`（总账与明细账）
  3. `finance/statements.js`（三大财务报表）
  4. `finance/adjustments.js`（正常化财务调整）
  5. `finance/forecast.js`（财务预测）
  6. `finance/wacc.js`（资本成本）
  7. `finance/dcf.js`（DCF 估值）
  8. `finance/multiples.js`（可比公司估值，含可比交易库）
  9. `finance/valuation.js`（综合估值：桥/合成/执行/注册与就绪）
  10. `finance/valuation-report.js`（估值报告）
- 位置：拼在 **store.js 之后、游戏 boot/首帧渲染之前**即可。模块对其他模块全是
  `typeof` 守卫读取，顺序不敏感；唯一的加载期动作是 `finance/valuation.js` 文件末尾向 `GAME.on('time', …)`
  注册快照采集器，所以必须在 store.js（GAME 定义）之后。建议锚点：紧跟
  `delivery-center.js` 拼入段之后（与既有财务/配送模块同区）。
- 若走 `scripts/build-twin.mjs` 组装：把 finance/ 十个文件按上列顺序加进其模块清单，位置同上
  （store.js 之后、boot 之前），不要手工改 twin.html 成品。
- 拼完在浏览器控制台确认：`VAL_READY === true` 且 `typeof valRunValuation === 'function'`。

## ② 需协调员改的现有文件清单

### 1) `sandbox/store.js`（及 twin.html 内的 store.js 拼入段）——声明数据域

在 `state` 字面量里 `delivery: null,` 一行后加一行：

```js
    /* 估值域：sandbox/finance/accounting.js 懒种子（finHistory/adjustments/paramSets/
     * reports/compTx/openingBS）；存档整体克隆 GAME.state 时自动进 twin_save_v1，
     * 恢复见 save.js ②c。 */
    valuation: null,
```

不加也能跑（模块的 `vstate()` 会懒种子补上），加上是为了与 delivery 域同规格、
让数据域在 store.js 里可查。

### 2) `sandbox/save.js`（及 twin.html 内的拼入段）——restore 行（**必改，否则读档丢估值域**）

`GAME.state` 是整仓克隆保存的，valuation 会自动进存档；但 `twinSaveRestorePayload`
恢复时只显式恢复了部分域（time/money/stores/inventory、②b delivery、③ 企业 7 域、
④ 新键兜底只覆盖 employees/approvals/projects/cross/eco）——**valuation 不在其中，
不加下面这段，读档后 finHistory/reports 会被活状态的空域盖掉**。在 ②b 配送域恢复块
（`if (g && g.delivery) { … }`）之后加 ②c：

```js
  /* ②c 估值域：game 克隆整体恢复（快照/调整/参数版本/报告/可比交易/期初表）；
   * 恢复后 valRestore() 清掉日采集累加器与去重位，避免半月数据跨档接错。
   * 旧档没有 valuation 时保持懒种子值，不凭空造快照。 */
  if (g && g.valuation) {
    try { GAME.state.valuation = _saveClone(g.valuation); if (typeof valRestore === 'function') valRestore(); } catch (e) {}
  }
```

### 3) 报告页入口挂接——财务管理中心加「企业估值」模块

挂现有页签体系：总部 → 财务管理中心（dept `fin`）的工作台模块列表（`mods`），
新增一个 `sp:'valuation'` 模块，点入后由 `renderMod` 分发到本模块的
`valRenderReportPage(el, d, mod)`。不新增总部部门（稿 §11.2）。

a) `sandbox/hq.js` 的 DEPTS 里 `fin` 中心 `mods` 数组末尾（`{ t: '薪酬与五险一金核发', sp: 'payroll' }` 之后）加：

```js
{ t: '企业估值', sp: 'valuation' }
```

（twin.html 里有同一份 DEPTS 字面量，走 build 流程时同步；手工拼时两处都要改。）

b) `sandbox/hq.js` 的 `renderMod(el, d, mod)` 函数里，在
`if (mod.sp === 'finreport') {` 这一支**之前**加一支：

```js
  if (mod.sp === 'valuation') {
    if (typeof valRenderReportPage === 'function') { valRenderReportPage(el, d, mod); return; }
    el.innerHTML = '<h4>企业估值</h4><div style="font-size:12px;color:var(--mut);font-weight:700">估值报告尚未就绪，稍后再看。</div>';
    return;
  }
```

（twin.html 内的 renderMod 拼入段同样处理。）

### 4) 战略数据中心「企业估值 ¥4.2 亿」写死行——改读报告（**建议改法，本模块未动手**）

现状：`sandbox/hq.js` 战略数据中心（dept `str`）的「市场与预测」模块 rows 里有
写死一行 `['企业估值', '¥4.2 亿 · +18%', '']`（twin.html 同位置同文）。稿 §11.2 定：
一期接入时这行退役，改读最新报告中枢值，无报告显示「尚未估值」。

建议改法（rows 是静态字面量、渲染时不求值，所以在渲染处做一次替换，不要改字面量结构）：
在 `renderMod` 的无 sp 通用分支（`mod.rows.map(...)` 拼 HTML 之前）加：

```js
    if (d.id === 'str') {
      mod.rows.forEach(function (r) {
        if (r[0] === '企业估值') {
          var vs = (typeof valLatestSummary === 'function') ? valLatestSummary() : null;
          r[1] = vs ? (fmt(vs.midC / 100) + ' · ' + (vs.dateLabel || '')) : '尚未估值';
        }
      });
    }
```

注：`valLatestSummary()` 返回 `{ reportId, day, dateLabel, midC, lowC, highC, equityC }`
（金额为分，故 `midC / 100` 后再走 `fmt`）；返回 null = 还没有任何出值报告。
若协调员更倾向于改字面量为占位文案再替换也可以，但不要再写任何新的写死金额。

### 5) （可选）测试沙箱

`tests/unit/harness.js` 的 `LOAD_ORDER` 可追加 finance/ 十个文件（放在 `store.js`
之后、按 ① 的顺序）供后续估值测试用；本轮未加测试文件，不加也不影响现有测试。

---

## ③ 冒烟方法

拼完后（浏览器打开 twin.html，或 node:vm 沙箱加载 store.js + finance/ 十个文件（按 ① 顺序））：

1. 控制台跑 `valRunValuation()` —— 应返回报告对象，重点看：
   - `report.dcfBase.ok === true`（收益法出值；若为 false，看 `dcfBase.error`：
     `WACC_NOT_GT_G` 是守卫生效、不是崩溃）；
   - `report.synth.midC` 有数（企业价值中枢，分）；
   - `report.bridge.equityC === report.bridge.evC + report.bridge.cashC - report.bridge.debtC`（桥恒等）；
   - `report.comps.ok`：资本同行财报未接入时应为 `false` 且 `note` 说明样本不足——这是预期状态，不是故障；
   - `report.compTx.reason === '暂无可比交易'`（一期预期）。
2. 控制台跑 `valLatestSummary()` —— 返回最新报告中枢（战略数据中心那行改读的就是它）。
3. 控制台跑 `valRecomputeReport('VAL-1')`（id 以实际报告为准）—— 应返回
   `{ ok: true, consistent: true }`。
4. 界面：总部 → 财务管理中心 → 「企业估值」页签 —— 应看到报告页（KPI 行、三法
   结果表、三情景、两张敏感性矩阵、调整清单、数据完整性、估值局限），点
   「生成本期估值报告」可再生成一份；全程零 pageerror。
5. 快照采集：正常推进游戏日跨过一个月末后，控制台看 `vstate().finHistory` 应多一条
   `source:'live'` 的快照（采集口径：日界滞后一日读 `SIM.lastSettle`，见 valuation.js
   §2.2 长注释）；存档→读档后 finHistory 不丢月、不重月。
6. 回归：`cd ~/workspace/game-dev/sandbox && ./test-all.sh` 不破（本模块未改任何现有文件，
   理论上零影响；若 store.js/save.js 按 ② 改了，重点复跑存档往返相关用例）。

---

## 附：本模块的降级与披露口径（集成时勿误判为故障）

- bank 域未落地：无风险利率走参数表过渡值 2.60%，报告核心假设里会明写
  「无风险利率暂按 2.60% 计」；bank 域落地后自动切换并停止披露过渡口径。
  利率锚字段已于 2026-12-04 对齐：bank 域真实字段是 `GAME.state.bank.lpr.y5`
  （小数利率，如 0.035），`valMacroAdapter` 读它并换算 bp；此前文档/代码里
  的 `bank.macro.lpr5yBp` 路径在 bank 域不存在，勿再引用。β 同理为参数口径并披露。
- capital 域未落地：可比公司法样本为空 → 不出值（稿 §7.4）；股权价值不拆分、
  期初净资产按参数比例（股东投入 60%）拆分并披露为初始化约定。
- 存货无单价、应付账款无可靠金额字段：备考表这两行标「缺失」、不计入资产/负债，
  报告数据完整性里有披露——不要为了让表「平」而补数。
- 聚合 60 店无城市分布账：快照 cohorts 按详细店城市分组 + 单列一个聚合组，
  报告局限里有披露（拍板题 ⑦ 的城市分组在有账可查的范围内落实）。
- 报告归档时模块会往档案中心（`GAME.state.cross.arch`）追加一行
  `['企业估值报告（基准日）', '估值报告', '财务管理中心', ym, '内部']`，
  行格式与现有 XARCH 行一致（稿 §11.2）；若集成侧不希望自动登记，删
  `finance/valuation.js` 中 `valRunValuation` 末尾标有「档案中心登记一行」的那段即可，
  不影响任何计算。
