# 中央厨房与冷链供应链（一期）· 拼接说明（给集成组）

交付文件：`sandbox/kitchen/kitchen.js`（整文件拼入，含顶部 `KITCHEN_PARAMS` 参数区、`KITCHEN_SEMI_SEED` 与建设任务模板常量——只拼函数会报 ReferenceError）、自检 `sandbox/tests/unit/v15-kitchen.selfcheck.mjs`（59 项全过）。
**本轮没有改 twin.html，也没有改任何现有 sandbox 文件。** 下列补丁共 **8 条必改 + 2 条可选**，集成组串行落。

## 结论先行

- kitchen.js 自包含：加载即 `kitchenInstall()` 自注册 `GAME.sel.kitchen*` / `GAME.mut.kitchen.*`，末尾订阅 `GAME.on('time')` 按 `_day` 幂等自跑（快进按天循环），**不改 SIM、不改 store.js 也能跑**。
- 钱只走 `GAME.mut.money.spend`（带业务原因 + `{acct:'capex', bizRef:{type:'kitchen', id}}`）：签约款押三付一、建设款按日摊付、月租、加班次、购车、趟次成本，每笔在本域 `ledger` 留同额业务流水（§10.3 成本对账）。
- 立项走现行审批：`proposeSite` 调宿主 `newAppr('重大投资', '供应链中心', …)`（金额 = 建设预算 + 押三付一，≥¥50 万自动多级），`startBuild` 前 `kitchenSyncApproval` 同步 APPR 状态，未批准开不了工；项目行挂 `GAME.state.projects.list`（结构同 XPROJ2 元素，任务模板五段：厂房签约 / 装修与洁净车间 / 设备进场 / 食安许可验收 / 试生产）。
- 出餐因子唯一注入口在 delivery.js（补丁 3），与 PLATFORM 的对齐见补丁 3 注（四项对齐定案②）。

## 补丁清单

### 补丁 1（必改）store.js —— kitchen 域占位

`GAME.state` 字面量里 `valuation: null,` 块之后加：

```js
    /* 中央厨房域：sandbox/kitchen/kitchen.js 懒种子（kitchens/parks/semis/fleet/
     * routes/ledger/usage；batches/deals/suppliers/market/incidents 为二三期预留）；
     * 存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②k。 */
    kitchen: null,
```

不加也能跑（懒种子直接赋值），加了合占位惯例。`GAME.sel.kitchen*` / `GAME.mut.kitchen.*` 由 kitchen.js 自注册，**store.js 的 sel/mut 不要再加同名定义**。

### 补丁 2（必改）save.js —— 恢复行 ②k

`twinSaveRestorePayload` 里 **②j SIM V2 块之后、③ 企业 7 域之前**加：

```js
  /* ②k 中央厨房域：game 克隆整体恢复（厨房 / 园区 / 半成品目录 / 车队 / 台账流水）；
   * 恢复后 kitchenRestore() 补齐缺失字段并把日推进基线对齐到今天，不重放历史。
   * 旧档没有 kitchen 时保持懒种子值，首次访问只建候选园区与半成品目录，不造历史。 */
  if (g && g.kitchen) {
    try { GAME.state.kitchen = _saveClone(g.kitchen); if (typeof kitchenRestore === 'function') kitchenRestore(); } catch (e) {}
  }
```

保存侧不用改（GAME.state 全量克隆自动带走），`TWIN_SAVE_FORMAT` 保持 1。

### 补丁 3（必改）delivery.js —— 出餐时长乘 prepFactor（四项对齐定案②）

锚点原文（`delivAcceptOrder` 内，全文件仅此一处 `o._cookMin =` 赋值）：

```js
  o._cookMin = 8 + Math.min(10, delivCookingCount(o.storeId) * 2);
```

改为（在该行**之后**追加一行，只乘一次）：

```js
  o._cookMin = 8 + Math.min(10, delivCookingCount(o.storeId) * 2);
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') { try { o._cookMin = Math.max(1, Math.round(o._cookMin * GAME.sel.kitchenPrepFactor(o.storeId))); } catch (e) {} }
```

守卫写法要点：kitchen 未加载 / 无覆盖时 `kitchenPrepFactor` 恒 1，行为与现行完全一致；取整后下限 1 分钟。**PLATFORM 对齐**：履约分「出餐时长 35%」因子直接读 delivery 实测 `_cookMin` 均值，已自动含 prep factor，不再做二次换算（PLATFORM-SPLICE 应互相引用本条）。

### 补丁 4（必改）dish/dishes.js —— 种子配方 pre 标记

`DISH_SEED_RECIPES` 五道种子菜按 KITCHEN-DESIGN §4.1 标 `pre`（semi id 与 kitchen.js `KITCHEN_SEMI_SEED` 一字不差）。改后全文：

```js
var DISH_SEED_RECIPES = {
  '招牌麻辣烫（大份）': { cat: '招牌', quality: 82, recipe: [{ inv: '五花肉（冷鲜）', qty: 0.25, pre: 'semi-mala' }, { inv: '青菜（时令）', qty: 0.3, pre: 'semi-mala' }, { inv: '辣椒（干）', qty: 0.03, pre: 'semi-mala' }, { inv: '花椒', qty: 0.02, pre: 'semi-mala' }, { inv: '鸡精/调味包', qty: 1, pre: 'semi-mala' }] },
  '现炒回锅肉饭': { cat: '主食', quality: 78, recipe: [{ inv: '五花肉（冷鲜）', qty: 0.3, pre: 'semi-huiguo' }, { inv: '大米（东北）', qty: 0.35 }, { inv: '青菜（时令）', qty: 0.15 }, { inv: '辣椒（干）', qty: 0.02 }, { inv: '食用油（大豆）', qty: 0.05 }, { inv: '鸡精/调味包', qty: 1, pre: 'semi-huiguo' }] },
  '手工米线（酸辣）': { cat: '主食', quality: 80, recipe: [{ inv: '面粉（高筋）', qty: 0.3 }, { inv: '鸡蛋', qty: 1 }, { inv: '青菜（时令）', qty: 0.1, pre: 'semi-veg' }, { inv: '辣椒（干）', qty: 0.02 }, { inv: '鸡精/调味包', qty: 1 }] },
  '炭火烤鱼（小份）': { cat: '热菜', quality: 85, recipe: [{ inv: '辣椒（干）', qty: 0.05, pre: 'semi-sauce' }, { inv: '花椒', qty: 0.03, pre: 'semi-sauce' }, { inv: '食用油（大豆）', qty: 0.1, pre: 'semi-sauce' }, { inv: '青菜（时令）', qty: 0.2 }, { inv: '鸡精/调味包', qty: 1, pre: 'semi-sauce' }] },
  '时令小炒拼盘': { cat: '热菜', quality: 72, recipe: [{ inv: '青菜（时令）', qty: 0.4, pre: 'semi-veg' }, { inv: '鸡蛋', qty: 2 }, { inv: '五花肉（冷鲜）', qty: 0.15, pre: 'semi-pork' }, { inv: '食用油（大豆）', qty: 0.05 }] },
};
```

说明：回锅肉饭补回设计稿配方里的鸡精段（原种子缺此段，§4.1 回锅肉调理包 = 五花肉 + 鸡精调味包；qty 1 与麻辣烫同口径）——若集成组不想动种子销量口径，可只标已有段、鸡精段不补，pre 占比会略低，其余不变（请二选一并在台账注明）。新菜研发路径不用改：`dishNewDish` 的 recipe 过滤保留原对象，`pre` 字段天然透传；研发界面加预处理勾选属 DISH 二期，本轮不做。老存档已物化的 library 不受本补丁影响（种子只在空库时跑），老菜切换 pre 由厨房页逐道切换属三期细化，一期以新档种子为准。

### 补丁 5（必改）dish/dishes.js —— 缺货成因字段（一期先落字段，产能成因三期接）

设计稿 §8.2 三路成因 `库存不足 | 厨房产能不足 | 批次封存` 分开记。一期只落「库存不足」真值与字段结构，另两路三期由厨房域写入，**不要在一期编造另两路的触发**。

(a) `dishState()` 种子对象 `_soldout: {},` 一行后加一行，`dishState()` 补齐段 `if (!st._soldout) st._soldout = {};` 后加一行：

```js
      _soldoutCause: {},       // 售罄成因 {dishId: '库存不足'|'厨房产能不足'|'批次封存'}（KITCHEN §8.2，三路分开记）
```
```js
  if (!st._soldoutCause) st._soldoutCause = {};
```

(b) `_dishRefreshLimits` 内锚点：

```js
  var _prevSoldout = Object.keys(st._soldout || {}).sort().join(',');
  st._soldout = {};
```
改为：
```js
  var _prevSoldout = Object.keys(st._soldout || {}).sort().join(',');
  st._soldout = {};
  if (!st._soldoutCause) st._soldoutCause = {};
  st._soldoutCause = {};
```
锚点 `if (left <= 0) { st._soldout[d.id] = true; return; }` 改为：
```js
    if (left <= 0) { st._soldout[d.id] = true; st._soldoutCause[d.id] = '库存不足'; return; }
```

### 补丁 6（必改）hq.js —— 供应链中心入口（mods 一项）

供应链中心（`id:'scm'`）的 `mods` 数组**开头**加一项（放第一位，立项入口只此一处，§12）：

```js
{ t: '中央厨房', sp: 'kitchen' },
```

### 补丁 7（必改）hq.js —— renderMod 分支

`renderMod(el, d, mod)` 里 `credit` 分支之后（或任一 sp 分支同级处）加：

```js
  if (mod.sp === 'kitchen') {
    if (typeof kitchenCenterHome === 'function') { kitchenCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>中央厨房</h4><div style="font-size:12px;color:var(--mut);font-weight:700">厂里的事还没理顺，稍后再看。</div>';
    return;
  }
```

渲染函数：`kitchenCenterHome(el, B, d)`（模块内三页：厂房与园区 / 半成品目录 / 冷链车队，页签状态在模块内 `kitchenTab`）。

### 补丁 8（必改）build-twin 块表 —— 新增 kitchen 块

文件：`ui-framework/prototype/scripts/build-twin.mjs`（twin-repo 内同名文件同步）。`BLOCKS` 数组里在 finance/valuation-report 条目之后、delivery-map 条目之前加一条：

```js
  { file: 'sandbox/kitchen/kitchen.js', start: '/* ================= 七系统 · kitchen/kitchen.js（sandbox/kitchen/kitchen.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */' },
```

同时在 twin.html 的 delivery-map banner 正上方手工插入 start banner + kitchen.js 全文 + （end banner 即原 delivery-map banner，不动）作为新块的初始内容，之后跑 `node scripts/build-twin.mjs --check` 应为 in sync。mobile 重提脚本同理需包含本文件，否则手机端无厨房域。位置理由：kitchen 只依赖 store.js 的 GAME（更早已拼入）与可选宿主（全部守卫），放在七系统块群末尾与 credit/bank 等同款。

## 可选补丁

### 可选 1：delivery.js 下单预估同步

`delivPlaceOrder` 内锚点 `var cookEst = 8 + Math.min(10, delivCookingCount(store.id) * 2); // 制作预估：8 分钟起，排队越长越久` 之后加同补丁 3 的守卫行（作用对象改 `cookEst`），让 ETA 预估与实测口径一致。不加也不影响实测链（接单时才定 `_cookMin`），加了预估更准。

### 可选 2：tests/unit/newmods-harness.js 加载清单

统一测试阶段把 `'kitchen/kitchen.js'` 追加进 `NEWMOD_LOAD_ORDER`（放在 `'dish/dishes.js'` 之后即可；kitchen 对 dishes 全守卫，顺序颠倒也能加载）。本轮自检是独立 `.selfcheck.mjs`，不依赖此项。

## 接口速查（其他系统按此消费，名字一字不差）

| 口 | 签名 | 说明 |
|---|---|---|
| `GAME.sel.kitchenCoverage(storeId)` | → `{kitchenId, kitchen, distKm, mode}` 或 null | FRANCHISE 一期覆盖判定按此读；一店只归最近的投产厨房 |
| `GAME.sel.kitchenPrepFactor(storeId)` | → [0.72, 1] | 无覆盖恒 1；delivery 补丁 3 唯一消费方 |
| `GAME.sel.kitchenCapacityUse(kitchenId, day?)` | → 占用率 | 给 day 读对账日记录，否则现算 |
| `GAME.sel.kitchenPreShare(storeId)` | → [0,1] | 配方 pre 段销量占比（补丁 4 落地后为真值） |
| `GAME.sel.kitchenSemiCostRate(dishId)` | → 成本率或 0 | dishes 定价重算时读；读不到返回 0 不编价 |
| `GAME.sel.kitchenFestStock(nodeKey, seg)` | → 弹性系数 | 对齐定案④；无节点/无该层返 0（MEMBER 侧已登记） |
| `GAME.sel.kitchenFranchiseHeadroom(kitchenId)` | → 份/日 | §8.4 只读口，FRANCHISE 消费 |
| `GAME.sel.kitchenReconcile(kitchenId, day)` | → `{output, sold, waste, diff, ok}` | §10.3 简化对账 |
| `GAME.mut.kitchen.proposeSite(parkId, opts?)` / `startBuild(kitchenId)` / `expandShift(kitchenId)` / `setFleetMode(mode, kitchenId?)` / `reserveFranchise(kitchenId, pct)` | 见 kitchen.js | 全部校验 + 走账 + 事件 |

## 冒烟方法（拼完后浏览器控制台）

```js
kitchenState()                        // kitchens 空、parks 3、semis 6
GAME.mut.money.borrowOp385(6000000)   // 备建设资金（或用现有现金）
var k = GAME.mut.kitchen.proposeSite('panyu')  // 立项，APPR 多一笔「重大投资」
GAME.mut.kitchen.startBuild(k.id)     // 应为 null（未批）
apprAct(k.approvalId, 'approve', '同意') // 逐级点完（或在审批页批）
GAME.mut.kitchen.startBuild(k.id)     // 建设中，现金少 448000（押三付一）
GAME.mut.time.advanceDays(k.buildDays) // 投产
GAME.sel.kitchenCoverage(1)           // 广州店有主供
GAME.sel.kitchenPrepFactor(1)         // <1；上海店恒 1
GAME.mut.time.advanceDays(1)          // 趟次成本落账：kitchenState().ledger 末条 kind='趟次成本'
GAME.sel.kitchenReconcile(k.id, GAME.state.time.day - 1 || k.openDay) // diff=0
```

界面冒烟：总部管理 → 供应链中心 → 「中央厨房」页签：空态、园区卡三张、立项后厨房卡出现；投产后厨房卡有产能条与覆盖店；半成品目录 6 行；冷链车队页可切换模式。

## 已知边界（拼时勿误判为 bug）

- 无 dishes 销量时单店需求按参数兜底 650 份/日、pre 占比兜底 0.5（补丁 4 与真实销量到位后自动走真值）；门店级销量归属在 dishes 侧，本域按菜单总销量在详细店间均分，不另造门店销量。
- 建设款按日摊付：现金断档当天停工顺延（不透支、不造账外钱）；月租现金不足时当期不落账、下日重试（lastRentDay 不推进）。
- 自营购车在切模式时一次走账（默认 2 辆 ×¥26 万），钱不够则不切换、返回 false。
- 二期（行情/谈判/合同/评级，market/deals/suppliers 已预留）、三期（批次台账/召回/闸门，batches/incidents 已预留）本轮未做，`GAME.mut.kitchen` 未注册 signDeal/createBatch 等假动作。

## v2.40 供应商谈判深化（同块拼入，无新增拼接补丁）

`kitchen.js` 内新增：年框协议（量价承诺 / 保证金 / 违约与返利）、竞价采购
（四家报价、评标推荐、定标下单）、战略合作（价格优待随关系演算、账期加天、
联合研发、专供品类）、原料涨价预警（囤货 / 替代料 / 菜单调价联动菜品侧）、
断供索赔与顺延、质量问题（批次不合格自动进账、退货索赔抵应付、留用折价、
整改验收、淘汰换备选）。大额年框、竞标未选低价、专供安排、大额质量索赔
进既有舞弊监控（`kitchenFraudFlags`），立案口不变。状态全在
`GAME.state.kitchen.supply` 新子字段（bids / qualityCases / priceAlerts /
priceHist / jointProjects / eliminated）与供应商新字段，老档懒补齐，
存档格式不变；默认开局到手价 / 账期 / 断供概率与 v2.30 相同。
新入口：`GAME.mut.kitchen.signFramework/endFramework/openBid/awardBid/
cancelBid/upgradePartner/setPartnerCategory/startJointRd/stockpile/
applySubstitute/applyMenuPriceAdvice/claimOutageCompensation/
reportQualityIssue/settleQualityCase/demandRectification/eliminateSupplier`；
读口 `GAME.sel.kitchenPriceRise/kitchenSubstituteOptions/
kitchenMenuPriceAdvice/kitchenOutageRisk`，总览 `kitchenSupplyOverview`
新增 bids / qualityCases / priceAlerts / jointProjects / frameworks。
界面仍在供应链中心「中央厨房 → 供应商合作」页内，无新页签。
测试：`tests/unit/v240-supplier.test.js`（13 项）。
