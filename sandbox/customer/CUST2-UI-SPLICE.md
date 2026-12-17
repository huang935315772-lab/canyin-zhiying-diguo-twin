# 顾客到店界面 · 拼接说明（twin v1.9，界面组）

> 状态：界面组交付（2026-12-10）。依据 `SIMV2-STAGE2-SPEC.md` §5。
> 本文件只写拼入步骤与遗留确认项，不写业务逻辑。

## 1. 本批改了哪些 sandbox 文件

| 文件 | 改动 | 是否进 build-twin.mjs 清单 |
|---|---|---|
| `sandbox/customer/cust2-ui.js`（新） | 适配层 + 三处渲染：门店详情「今天店里的客人」卡、口碑页「今天谁来了」行、商圈卡「今天去了谁家」行；另有午市动态检查 `cust2LunchFeedCheck` 与口碑行提醒 `cust2StoreQueueNote` | 否——须集成组加一条（见 §2） |
| `sandbox/immersion-ui.js` | 「推门进店」前厅页签：补四类客人构成、流失原因拆分、客人平均等候（`CUST2UI` typeof 守卫） | 是（已有） |
| `sandbox/customer/customers.js` | 只动 `custMatrixHTML()` 一个界面函数：矩阵下方插「今天谁来了」行、流失超 12% 的店行下加提醒句（`CUST2UI` typeof 守卫）；逻辑一字不动 | 是（已有） |
| `sandbox/citypanel-render.js` | `cpDistrictRowsHTML` 与 `cityMarketBlocksHTML` 的商圈表：每行下方插「今天去了谁家」行（`CUST2UI` typeof 守卫） | 否——twin.html 里的 citypanel 区块是手工同步的（见 §3） |

以上四处全部用 `typeof CUST2UI` 守卫：`cust2-ui.js` 未拼入、或日统计未到之前，
界面与旧版一字不差，不白屏、不报错。

## 2. 集成组执行：新文件拼入

1. 在 `twin.html` 里 `customers.js` 区块之前插入 `cust2-ui.js` 区块，区块头：
   `/* ================= 顾客到店 · 界面层（sandbox/customer/cust2-ui.js 拼入，务必与源文件同步改） ================= */`
   （拼入时连同文件顶部常量块一起带上，与 AGENTS.md 拼接规矩一致。）
2. `scripts/build-twin.mjs` 的 `BLOCKS` 加一条：
   ```js
   { file: 'sandbox/customer/cust2-ui.js',
     start: '/* ================= 顾客到店 · 界面层（sandbox/customer/cust2-ui.js 拼入，务必与源文件同步改） ================= */',
     end: '/* ================= 七系统 · customer/customers.js（sandbox/customer/customers.js 拼入，务必与源文件同步改） ================= */' },
   ```
3. `twin.html` `storeDetail()` 里，在 `CRISIS.storeBarHTML` 插入块之后加：
   ```js
   if (typeof CUST2UI !== 'undefined' && CUST2UI.storeFlowHTML) { try {
     var _c2Html = CUST2UI.storeFlowHTML(s);
     if (_c2Html) { var _c2d = document.createElement('div'); _c2d.innerHTML = _c2Html;
       var _g2 = B.querySelector('.grid2');
       if (_g2) B.insertBefore(_c2d, _g2); else B.appendChild(_c2d); } } catch (e) {} }
   ```
   卡片落在店头信息区与「近 14 天营收 / 菜单」两栏之间。店里已有「最新评价」两条
   原话，本卡只补今日平均分，不重复贴评价。
4. 口碑评价页签不用改 `twin.html`：`custMatrixHTML()` 已内含插入。
5. `citypanel-render.js`：`twin.html` 里的同名区块是手工同步的（不在
   `build-twin.mjs` 清单里，且 twin 版用了 `mountChart`、多了 `EVENTS` 段），
   移植时只搬 `zoneLineHTML` 调用的几行，不要整文件覆盖。
6. 拼完在浏览器里实际打开验证：单店详情卡、口碑页「今天谁来了」行、城市总览
   商圈行、「推门进店」前厅页签，四处各看一次（不只跑 Vitest）。

## 3. 模拟组执行：午市动态挂接（不在界面层发）

午市结束（13:00）或日界处调 `CUST2UI.lunchFeedCheck(day)`，对返回的每家店用现有
`feedAdd` 发一条 `item.text`（已是完整文案「XX店午市门口排起了长队，不少客人
等不及走了」）；返回 `[]` 时不发。对手新店开业当日已有 `rivalEvent` 的 🆚 事件，
不重复发。

## 4. 遗留确认项（界面组已按规格写死，须模拟组确认）

| # | 事项 | 现状 |
|---|---|---|
| ① | 午市 / 晚市到店：规格 §5.1 要展示，§2.1 的 `dayStats` 形状里没有时段字段 | 本模块只读 `ds.lunch` / `ds.dinner`（或 `ds.arrivedBySlot.lunch/dinner`），没有就不展示。模拟组若在日统计里补时段计数（`_custTick` 里两行累加），本行自动亮起 |
| ② | 商圈对手合计：本模块取各店日统计 `rivalBySeg` 之和 | 前提是 `rivalBySeg` 在日统计里按需求只记一次（锚点店归属）；若模拟组把它记成别的口径（例如每店都记一份），本行会多算，须复核。品牌级人数本批不展示（规格 §5.4） |
| ③ | 午市动态触发：须日统计记午市流失（`ds.lunchLost` / `ds.lostLunch` / `ds.lostBySlot.lunch`） | 字段未落地前 `lunchFeedCheck` 恒返回 `[]`，动态不发、也不拿全天流失冒充 |
| ④ | `GAME.sel.cust2Today/cust2SegMix/cust2Queue/cust2LostToday` 四个薄代理（规格 §1.2，store.js） | 本模块直接读 `dayStats` + `flowState`（与代理同源），未依赖这四个代理；代理落地后数值一致，无须改界面 |

## 5. 不展示的东西（规格 §5.4，界面组已遵守）

- 不展示逐客个体（没有「某位客人排了 20 分钟队」这种明细）。
- 不展示效用、权重、耐心阈值、客层分布参数、需求基数、Tier A/B、seq、原因码
  （界面写「等太久走了 / 排满了没进来」，不写 `queue_full` / `wait_timeout`）。
- 不展示「对手承接」的品牌级精确人数（只写「去了附近对手店」，不写「去了粤陈记 X 人」）。
- 不展示批次 / 聚合口径（不把聚合店包装成逐客明细）。

## 6. 文案审计

见界面组回执：新增 / 改动文案共 17 处，逐条读过，无架构术语、无功能清单式副标题、
无系统实现解说；「客层」「Agent」「效用」「Tier」「事件」「模拟」「系数」等词
只出现在代码注释里，不进界面。
