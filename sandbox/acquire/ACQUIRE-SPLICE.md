# 收购并购（一期）· 拼接说明（给集成组）

交付文件：`sandbox/acquire/acquire.js`（941 行）+ `sandbox/tests/unit/v15-acquire.selfcheck.mjs`（149 行，46/46 全过）。本轮未改 twin.html、未改任何现有 sandbox 文件。依据 `sandbox/ACQUIRE-DESIGN.md` §16 一期范围与组长定案①（交接字段对齐）。

## 结论先行

- acquire.js 自包含：顶部 `ACQ_PARAMS` + 成因/问题池/商圈表 + `ACQ_HANDOVER_FIELDS` 常量 + 全部函数必须**整文件拼接**（只拼函数会因缺参数区报 ReferenceError）。
- 模块加载即自洽：文件末尾 `acqInstall()` 自行把 `GAME.sel.acq*` / `GAME.mut.acquire.*` 挂上（store.js 未预置 acquire 键也能跑），自订 `GAME.on('time', …)` 日推进（内部按 `_day` 幂等逐日补齐，不改 SIM）。
- 钱的通道：公司账户现金进出只走 `GAME.mut.money.spend/earn`（即 capital.js `_capCompanySpendYuan` 的同一落点——capital 的 `GAME.mut.capital.*` 只有分红/薪酬/注资/证券内转四条通道，没有通用对外支付 kind，见 §6 登记）；创始人个人账户在本模块无任何入口，自检断言全程分文未动。钱不够时 `acqCompanyPayC` 预检 + mut 拒绝，返回世界内原因，不直改现金。
- compTx 回写：直接向 `GAME.state.valuation.compTx` **只追加**（优先经 finance 的 `vstate()` 拿域），字段同时带 finance 读口（`priceC/revC/ebitdaC/evEbitdaBp/evRevBp/type:'control'/marketState/sourceEventId`）与设计稿 §9 中文字段名对照（`typeLabel:'控制权'`、`targetDesc`），联调时以 finance 的 `valRunCompTx` 能读为准。

## 1. build-twin 块条目（补丁 1）

| # | 内容 | 锚点 |
|---|---|---|
| 1 | `sandbox/acquire/acquire.js` 全文 | 拼入 twin.html 时放在 **customers.js 之后、capital.js 之前后均可**（对 customers/capital/finance 全走 typeof 守卫，缺席降级）；必须在任何会触发 `GAME` time 事件的代码之前加载完毕（模块在加载末尾才订阅 time）。建议顺序：`… → customer/customers.js → acquire/acquire.js → capital/capital.js → finance/* → save.js`。build-mobile 重提清单同理需包含本文件 |
| 2 | 测试沙箱 | `tests/unit/newmods-harness.js` 的 `NEWMOD_LOAD_ORDER` 由集成组追加 `'acquire/acquire.js'`（放在 `'customer/customers.js'` 之后）；本轮自检是独立 `.mjs` 自行加载，未动 harness |

## 2. store.js —— 占位（补丁 2，可选但建议落）

- 现状：不加也能跑（模块对 `GAME.state.acquire` 为 undefined/null 都能懒种子，存档写出是整体克隆、自动带走）。
- 改法：在 `state` 字面量里 `valuation: null,` 之后加一行（与 credit/bank 同款注释）：

```js
    /* 收购并购域：sandbox/acquire/acquire.js 懒种子（market/deals/bids/holdings/
     * inbound/watch）；存档整体克隆时自动进 twin_save_v1，恢复见 save.js ②k。 */
    acquire: null,
```

## 3. save.js —— 恢复行（补丁 3，必需）

- 现状：`twinSaveRestorePayload` 只逐域恢复白名单，顶层新键 `acquire` 不在名单内——不加恢复行，读档后并购域会回到懒种子（进行中交易丢失）。
- 改法：在 save.js ②j（`g.sim2` 恢复块）之后、`/* ③ 企业 7 域` 之前加：

```js
  /* ②k 收购并购域：game 克隆整体恢复（转让市场/交易/已收购资产/关注）；
   * 恢复后 acqRestore() 把日推进基线对齐到今天，不重放历史刷新与尽调到期。
   * 旧档没有 acquire 时保持懒种子值，不凭空造交易。 */
  if (g && g.acquire) {
    try { GAME.state.acquire = _saveClone(g.acquire); if (typeof acqRestore === 'function') acqRestore(); } catch (e) {}
  }
```

- `TWIN_SAVE_FORMAT` 保持 1、`twin_save_v1` 键不变。

## 4. proj.js —— 尽职调查项目类型（补丁 4，必需）

- 背景：基础版尽调走项目系统立项。acquire.js 的 `acqCreateDDProject` 已按 proj.js 项目对象同形落项目（宿主未拼本补丁时也能跑），拼上后项目中心的类型筛选/模板才认它。
- 改法 A：`PROJ_TYPES` 数组末尾（`{ type: '菜品研发', … }` 之后）加一行：

```js
  { type: '尽职调查', dept: '财务管理中心', budget: 80000, unit: '' },
```

- 改法 B：`PROJ_TEMPLATES` 里加一个键（任务与 acquire.js 内置四方会签一致）：

```js
  '尽职调查': [
    ['租约与证照核查', '法务合规中心', 5, 0], ['账目核对', '财务管理中心', 5, 0],
    ['后厨与食安检查', '质量安全中心', 4, 0], ['员工与欠薪核查', '人力资源中心', 5, 0],
  ],
```

- 注意：尽调费 ≥¥5 万档按现行规则应自动挂付款审批——一期框架里费用由 acquire 在立项时经公司账户直付、项目 expenses 记「已付款」；集成期若要走 proj.js 的费用审批流，只改 `acqCreateDDProject` 一处（把 expenses 状态与审批单 id 对上），不要在 proj.js 侧另记一笔（防双扣）。

## 5. hq.js —— 战略数据中心入口（补丁 5，必需，两处）

- 改法 A：`hq.js` 中 `id:'str'`（战略数据中心）部门的 `mods` 数组，在 `{ t: '经营情景模拟', sp: 'sim' }` 之后加一项（不新增部门、不补 DEPT_* 常量）：

```js
{ t: '并购与转让市场', sp: 'acquire' }
```

- 改法 B：`renderMod` 里在 `if (mod.sp === 'valuation') { … }` 分支之后加一支（同 credit/valuation 款式）：

```js
  if (mod.sp === 'acquire') {
    if (typeof acqMarketHome === 'function') { acqMarketHome(el, null, d); return; }
    el.innerHTML = '<h4>并购与转让市场</h4><div style="font-size:12px;color:var(--mut);font-weight:700">近期没有合适的转让标的，过些日子再来看看。</div>';
    return;
  }
```

- 渲染函数 `acqMarketHome(el, B, d)` 内含三页签（转让市场 / 我方交易 / 已收购的店），页内按钮已接 mut（关注/尽调/报价/确认/签约/换牌/关店/放弃），集成组只需给容器。

## 6. 只读口确认（补丁 6 = 零改动确认）

| 对方域 | 本模块怎么用 | 对方要改吗 |
|---|---|---|
| rivals（competition） | 一期不读不写：独立池自生成；对手单店/品牌接洽是三期，`deals.targetKind` 已预留 `'rival-store'/'rival-brand'` | 不改 |
| finance/valuation | 只追加 `compTx`（经 `vstate()` 守卫）；自家估值三法合成不读不改；市场环境标记守卫读 `GAME.sel.capRegime().state`，缺席记「震荡」 | 不改 |
| capital | 只读创始人账户做红线自检（测试侧）；付款走其公司现金落点 `GAME.mut.money`（见结论）。**登记建议**：若集成期给 capital 新增通用对外支付 kind（如 `'acquirePay'`），本模块只改 `acqCompanyPayC` 一处即可切换，业务代码不动 | 不改（建议项，非必需） |
| customers | 换牌初值：守卫读 `custState()` 直写新店 `mix/rep` 初值（§8.2 映射公式的落点），并守卫读 `GAME.sel.segMix` 算同商圈构成；此后变化只走 `GAME.mut.customers.addImpulse` 与日推进，本模块不直改老店口碑 | 不改 |
| bank / credit | 一期不用（并购贷、信用落账在二期）；`terms.installments/earnout` 字段已预留 | 不改 |
| expand | 只读常量口径：翻牌装修锚 `PER_STORE` 装修部分 ¥86,000、关店净值锚 ¥116,000，已复制进 `ACQ_PARAMS` 并注明出处（模块自包含，不运行时读 expand 全局量） | 不改 |

## 7. 交接字段规范登记（组长定案①，BRANDS 对齐用）

规范交接对象常量在 acquire.js 内导出：`ACQ_HANDOVER_FIELDS`（§8.1 字段 + `kind` + `storeCount` + `recentPL`），形状如下。一期不实现留牌（`chooseIntegMode(dealId,'keep')` 返回二期预留桩），但换牌/关店交割时都会由 `acqBuildHandover` 按此形状生成对象存进 `holdings[].brandHandover`，BRANDS 集成期可直接拿真实样本对 `acceptHandover(h)` 联调：

| 字段 | 类型 | 说明 |
|---|---|---|
| brandId | string | 独立标的为 market id；对手品牌为 rivals 品牌 id |
| name | string | 品牌/标的名称 |
| positioning | string | 原定位一句话（世界内文字） |
| priceIdx | number | 价格指数（独立标的按口碑推估） |
| quality | number | 出品质量分（推估口碑 repEst） |
| segAffinity | {office,student,family,tourist} | 四客层亲和向量，合计 1 |
| storeIds | string[]/number[] | 交割门店 id 清单（换牌为新店 id；关店为空） |
| storeCount | number | 门店数（BRANDS §10.1 定级用） |
| recentPL | -1/0/1 | 近 3 月盈亏符号（按标的年 EBITDA 符号折算） |
| keyPeople | string[] | 原店长清单，首位约定为品牌负责人 |
| menuKeep | array | 保留菜品 id（一期为空，二期留牌时填） |
| reviewNote | string | 尽调与对赌摘要 |
| earnoutRef | null | 对赌条款引用（二期） |

## 8. 冒烟方法（拼好后在浏览器控制台）

```js
ACQUIRE_READY                       // true
GAME.sel.acqMarketList().length     // 4–7
var t = acqState().market.find(x => x.reason === 'lease-expiry');
GAME.mut.acquire.startDD(t.id)      // {ok:true}，项目中心多一条「尽职调查」项目
GAME.mut.time.advanceDays(7)        // 尽调出结论，租约问题必在 ddFindings 里
var d = acqOpenDealFor(t.id);
GAME.mut.acquire.makeOffer(t.id, t.askC - d.ddKnownFixC)
GAME.mut.acquire.acceptDeal(d.id); GAME.mut.acquire.signDeal(d.id)
GAME.mut.acquire.chooseIntegMode(d.id, 'rebrand')   // 新店并入，客层口碑按钳制带落初值
GAME.sel.acqReconcile(d.id)         // {ok:true, diffC:0}
vstate().compTx.slice(-1)           // 新增一条 control 记录
acqMarketHome(document.querySelector('#内容容器'))  // 三页签可切换操作
```

预期零 pageerror；界面文案已按 game_ui_copy_audit 自查（标题/副标题/空态只写世界内的事，标的数字同屏带「转让方自报」/「基于公开信息估算 · 置信低/中」）。

## 9. 本轮未做（二/三期，字段已预留）

- 二期：多轮谈判状态机（`counterOffer` 桩）、竞价截胡（`bids` 只追加报价/还价两类记录）、完整版尽调（`ddTier` 只用 `'basic'`）、分期（`terms.installments=null`）/对赌（`terms.earnout=null`、`payInstallment/settleEarnout` 桩）、并购贷、留牌（`chooseIntegMode 'keep'` 桩、交接字段已备）、店长留任判定。
- 三期：对手单店/品牌整体接洽与品牌消亡连锁、反收购（`inbound` 数组与 `respondInbound` 桩、`acqInboundThreat` 读口已通）、整合协同爬坡全量（`holdings.synergy` 一期只按时间进度给读数）。
- 已知简化：尽调费一期经公司账户直付（审批流挂接见 §4 注）；标的推估账面（trueRevC 等）存在 market 对象内、公开层函数已隔离不外漏，集成期如要更严可把真实值挪进 deal 侧私有结构；交易税费只按 1% 在 deal.taxReserveC 记字段，未实际划款（设计稿 §18 口径）。

## 10. v2.27 增补：完整版尽调 + 对手品牌整体收购（给集成组）

- 仍是整文件拼接 `acquire/acquire.js`，无新文件、无新拼接块；存档格式仍为 1。
  新状态全挂已持久化对象：完整版报告/法务单号/出价上限挂 `acquire.deals[]`，
  品牌标的快照挂 `deals[].brandSnapshot`，整合计划与报告挂 `acquire.holdings[]`，
  品牌谈崩冷却挂 `acquire.brandCoolUntil`，对手退出标记挂 `rivals.brands[]`
  （`exited/exitedDay/storesGZ=0/cash=0`）。旧档缺字段由 `acqState()` 按缺省补齐。
- 新入口：`GAME.mut.acquire.startDD(targetId, 'basic'|'full')`（targetId 可为
  市场标的 id / 交易 id / `rival:品牌id`）、`approveDD/rejectDD(dealId)`、
  `demandRemediation(dealId, 'remediate'|'discount')`、`startBrandDeal(brandId)`；
  `GAME.sel.acqBrandTargets()`、`GAME.sel.acqDDQuote(targetId, tier)`。
  收购界面新增「整体收购」页签，转让市场与我方交易页有档位选择与法务批/驳按钮，
  集成组无需改 hq.js 入口。
- 法务链复用 appr 现行「合同审批」（法务合规中心）：下单审批与报告复核各一张单，
  审批中心可见可批；收购界面「我方交易」也有批/驳按钮（法务核 1 天后可批）。
  可选增强（非必需）：法务工作台待审清单目前只列加盟细查，如要把完整版尽调
  待审单也列进去，需 hq/法务侧读 `acqState().deals` 中
  `ddState='法务审批中'|'待法务复核'` 的交易并调 `approveDD/rejectDD`。
- 品牌整体交割后对手品牌保留一行历史（`dynamic='已并入行无疆'`、广州 0 家），
  竞争压力已重算；`rivals` 日推进会把其 stance 按现金重算为「守势」，
  现金为 0 且无实体店，不会再发起开店/促销/挖角/融资/上新。
  留牌交接 `brandId` 用 rivals 品牌 id（如 `diandou`），独立标的仍用 market id。
- 冒烟：`GAME.sel.acqBrandTargets()` 应列 4 个品牌；现金充足且过开局保护期后
  `GAME.mut.acquire.startBrandDeal('diandou')` → `startDD(dealId,'full')` →
  次日 `approveDD` → 报告到期次日再 `approveDD` 后置信为「高」。
