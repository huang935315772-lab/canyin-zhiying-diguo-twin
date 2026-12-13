# 菜品研发系统 · 拼接说明（DISH-SPLICE）

> 模块：`sandbox/dish/dishes.js`（新文件，本轮已交付，不改任何现有文件）。
> 依据：`sandbox/DISH-DESIGN.md` 第一期范围。本说明列协调员拼接时要动的全部现有文件；
> dishes.js 本身已自带：懒种子（menuTop 5 道迁入 + 研发组落位 + 影子库存）、
> 日推进订阅（`GAME.on('time')` 按 day 去重）、`GAME.sel.dish*` / `GAME.mut.dishes.*`
> 注册、五步管线、销量归属、配方成本差额、限量/售罄、全部渲染函数——这些不用再接一遍。

## ① 插入锚点

1. **构建拼接**：把 `dish/dishes.js` 加入 twin 构建的模块清单（`scripts/build-twin.mjs`
   的 sandbox 模块列表），位置在 `delivery.js` 之后、`save.js` 之前任意处均可（模块内
   跨模块引用全走 typeof 守卫，加载顺序不敏感）；**连同文件顶部参数区一起拼**
   （按 game-dev/AGENTS.md 的拼接教训，只拼函数会丢 `DISH_*` 常量）。
2. **store.js 占位（可选但推荐）**：`GAME.state` 里 `delivery: null,` 一行后加一行
   `dishes: null,`（稿 §2.2 的占位写法）。不加也能跑——`dishState()` 懒种子会直接把域
   挂到 `GAME.state.dishes` 上；加占位只是与配送域保持一致、方便排查。

## ② 需协调员改的现有文件清单

### A. proj.js —— 注册「菜品研发」项目类型与任务模板（稿 §3②，一期唯一必须改的注册项）
dishes.js 的立项会先查 `PROJ_TEMPLATES['菜品研发']`：有，则用 `mkTasks` 建真项目并把
项目 id 记进 `dish.projectId`；没有，则自动走降级路径（管线状态在 dishes 域内推进、
`rd.localTasks` 四步同名），不阻塞、不报错。拼接时补上：

```js
/* PROJ_TYPES 数组里加一行 */
{ type: '菜品研发', dept: '运营管理中心', budget: 31000, unit: '' },
/* PROJ_TEMPLATES 里加一个键（任务名/负责部门/天数/起始偏移，形状与现有模板一致） */
'菜品研发': [
  ['配方调试', '运营管理中心', 4, 0], ['成本核算', '财务管理中心', 2, 3],
  ['食安送审', '质量安全中心', 2, 5], ['试卖准备', '运营管理中心', 2, 7],
],
```

- 注意 `projSeq` 是 proj.js 内的 `let`，dishes.js 读不到时用 `list.length + 101` 兜底 id；
  若拼接后发现项目 id 冲突，把 dishes.js `dishTryProjCreate` 里的 id 生成换成
  `++projSeq`（同作用域拼接后可读）。
- 研发日进度**只在 dishes 域推**（稿 §8.4 二选一已定死）：proj 侧任务 `pr` 不由 dishes 写，
  工作台项目详情里该项目的进度条会停在初始值；如要同步显示，拼接方可在
  `dishDayTick` 后把 `rd.localTasks[].pr` 抄到对应 proj 任务（按任务名对齐），不要反过来推 dishes。

### B. sim.js —— 菜单系数注入口（稿 §8.1，与营销系数并列）
`SIM.trafficFactor(day, health)`（sim.js:162）里 `mkt` 之后并列乘菜单系数。菜单系数是
**按店算**的，trafficFactor 没有 store 参数——落点放在 `SIM.expectedTraffic`（sim.js:167），
照竞争系数的同款改法，并**把菜单版本号加进缓存键**（稿 §8.1 明令，不许靠改健康值绕）：

```js
SIM.expectedTraffic = function (store, day, f) {
  f = f || SIM.flowState(store);
  const health = (typeof store.health === 'number') ? store.health : 80;
  const seats = store.seats || 40;
  const menuF = (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishMenuFactor === 'function')
    ? dishMenuFactor(store, day) : 1;
  const menuVer = (typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishState === 'function')
    ? dishState().menuVer : 0;
  if (f._expDay === day && f._expHealth === health && f._expSeats === seats && f._expMenuF === menuF && f._expMenuVer === menuVer) return f._expTraffic;
  const v = Math.max(0, Math.round(seats * 4.5 * SIM.trafficFactor(day, health) * menuF));
  f._expDay = day; f._expHealth = health; f._expSeats = seats; f._expMenuF = menuF; f._expMenuVer = menuVer; f._expTraffic = v;
  return v;
};
```

- 一期口径：`dishMenuFactor` 只含**售罄损失**一项（0.92–1.12 钳制；无售罄时恒 1，
  存量数字不变）。爆款拉动与新品新鲜感要等二期把 dishes.js 参数区
  `DISH_PHASE2_TRAFFIC` 置 `true` 后才全量生效（稿 §10：一期爆款只记录不拉客流）。
- 守卫只认 `DISH_READY` 布尔旗（同 DELIV_READY 教训：函数声明会提升、var 不会）。

### C. sim.js —— 配方成本差额并账（稿 §8.3，与 delivTakeFoodCost 并列，只动一次）
`SIM.settleDay` 的 foodC 一行（sim.js:892）末尾再加一项（整数分）：

```js
const foodC = Math.round(revC * 38 / 100)
  + Math.round(((typeof DELIV_READY !== 'undefined' && DELIV_READY) ? delivTakeFoodCost(store.id) : 0) * 100)
  + ((typeof DISH_READY !== 'undefined' && DISH_READY && typeof dishTakeFoodDeltaC === 'function') ? dishTakeFoodDeltaC(store.id) : 0);
```

- `dishTakeFoodDeltaC(storeId)` 返回**整数分**（实际配方成本 − 该店当日菜品销量按 38%
  计提额；可正可负），一次取清，与配送差额同款。基线 38% 不动、既有对账式不变；
  验收时加一项「含菜品差额的日对账」。
- 时序注意：`dishDayTick` 在 time 事件（日界）里按「刚结束那天」的真实结账数归属并
  累计差额；若某店 settleDay 先于当日归属执行，差额会顺延到次日结算并账——金额不丢、
  不重复（取清语义），但验收对账要按「差额所属日 = 归属日」对，不要按结算日硬对。

### D. save.js —— restore 行（稿 §2.2）
保存侧**不用改**：`buildSavePayload` 整体克隆 `GAME.state`，`dishes` 域自动进
`twin_save_v1`，格式仍为 1。恢复侧在 `twinSaveRestorePayload` 的 ②b 配送域恢复块
（save.js:415 附近）之后加一段同款：

```js
if (g && g.dishes) {
  try { GAME.state.dishes = _saveClone(g.dishes); if (typeof dishRestore === 'function') dishRestore(); } catch (e) {}
}
```

- 老存档没有 `dishes` 域 → 什么都不做，首次访问 `dishState()` 时懒种子新建；
  有但缺新字段 → `dishState()` 内已按缺省补齐（menuVer / stock / ledger / borrowLog /
  topicsSeen / _foodDelta / _soldout / log）。

### E. BIZ.menuTop 改派生展示（稿 §2.1 / §12 风险项）
种子迁移后 `BIZ.menuTop` 不再是数据源。引用点逐个改派生来源，漏改会出现双份分叉：
- suite.js:108 门店详情「菜单 TOP5（本店）」卡：整卡换成守卫调用
  `dishStoreMenuHTML(store)`（卡名改「本店菜单 · 今日销量前五」，稿 §9），失败回退旧静态表；
- 其余读 `BIZ.menuTop` 处（grep `menuTop` 全仓）：改为
  `GAME.sel.dishMenuList()` 取销量前 5 后自行组 `[名称, soldToday, '¥'+price]` 三元组，
  形状与旧 menuTop 一致，下游不用改。

### F. 运营管理中心工作台 —— 新增「菜品研发」模块入口（稿 §9，唯一常设入口）
ops 工作台模块列表（hq.js / twin.html 中 ops 的 mods 定义处）加一项
`{ t: '菜品研发', sp: 'dishes' }`，渲染分支守卫调用：

```js
if (typeof dishPanelHTML === 'function') { B.innerHTML = dishPanelHTML(); return; }
```

不新增左栏项、不新增总部中心。模块内含研发组名单、选题池、在研进度、菜品库全量；
试卖报告单独用 `dishTrialReportHTML(dishId)` 挂在项目详情/试卖裁决处。

### G. 供应链页 —— 库存行加「在售菜占用」列 + 加急入口（稿 §9 / §5）
- 库存监控表每行加一列：守卫调用 `GAME.sel.dishStockUse(食材名)` →
  `{ dishes: [{name, perDay}], daysLeft }`，文案如「招牌麻辣烫在吃 · 还够 3.2 天」；
- 缺货预警行加「加急采购」按钮，点击走 `GAME.mut.dishes.urgentBuy(食材名, 数量)`
  （价格 +20%，已走 `GAME.mut.money.spend` 并在 dishes.ledger 留痕）。

### H. EMP workload 写回（稿 §1 代价③，dishes 只记账不直改）
dishes 域 `borrowLog` 记了每位借调成员 `workload: 15`（自 `sinceDay` 起）。
life.js 侧拼接时在 workload 读取处叠加：员工 id 命中 dishes.team 且借调未结束时
`+15`。结束借调（一期没有解散动作，研发组常设）前不要把这个 15 写回 EMP 本体，
否则存档里会与 borrowLog 双算。

### I. 库存行写回口径（稿 §5 / §12 风险项）
dishes 的影子库存 `st.stock` 是数值账，**不回写** `BIZ.inv` 的字符串展示行；
既有一键补货仍改原行（到货后影子库存不会自动感知）。拼接方二选一并在测试里固定：
① 补货动作后调用 `dishShadowInit(dishState())` 按现行库存行重播影子库存（简单，
但会把当日已消耗抹平，只适合在日界调用）；② 给补货动作加一个
`dishStockAdd(invName, qty)` 增量入口。一期推荐 ②。
【2026-12-04 更新】域内实现已由系统组在 dishes.js 补好：全局函数
`dishStockAdd(invName, qty)`（影子库存条目缺失时先按现行库存行重播再加，
qty 非法返回 null，否则返回加后库存量），并已挂 `DISHES.stockAdd` 与
`GAME.mut.dishes.stockAdd`。拼接方只剩一件事：在既有补货动作到货后调用
`dishStockAdd(食材名, 到货量)`（或走 GAME.mut 版），不要再另写一份。

## ③ 冒烟方法（拼接后在游戏控制台逐条跑）

```js
dishState()                                   // 域种子：library 5 道（原 menuTop 名/价/销量）、menu 5、team 8 人（组长+4 组员+qa/str/scm 各 1）
dishState().team.map(t => t.role)             // ['组长','组员','组员','组员','组员','食安评审','数据支持','采购支持']
GAME.mut.dishes.startResearch({ name: '酸汤鱼片', cat: '热菜', mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }, { inv: '青菜（时令）', qty: 0.2 }], price: 48, difficulty: 2 })
// 记下返回菜的 id 与 rd.cycleDays；用快进推进 cycleDays 天后：
dishById(id).quality                          // 已定格（组长/组员能力决定，公式见 dishes.js 参数区）；rd.result 应为 '可试卖'
GAME.mut.dishes.startTrial(id, { storeIds: [1, 2], days: 3, trialPrice: 42 })
// 快进 3 天（门店要有真实流量）后：
GAME.sel.dishTrialReport(id)                  // { avgSold, ratingAvg, verdict }，trials[id].status 应为 '待裁决'
GAME.mut.dishes.trialDecide(id, 'launch')     // menu 变 6 道、stage '新品'、menuVer +1
dishMenuFactor(GAME.sel.storeById(1), gDay)   // 无售罄时 = 1；把某主料影子库存扣到 0 再看应 < 1
dishPanelHTML().length                        // > 500；打开运营中心工作台「菜品研发」应看到同样的名单与菜品库
```

看什么：① 快进 15 天，现金变化里能对上研发结清（预算×85%）一笔、台账
`dishState().ledger` 有对应条目；② 任意一天各店归属销量之和 = 该店当日结账数
（未触发限量封顶时）；③ 库存页「在售菜占用」天数随销量下降，主料扣空后菜单卡
出现「今日售罄」、次日客流略降（售罄损失进了 expectedTraffic）；
④ 关掉 dishes.js 拼接重跑，数字回到拼接前（系数恒 1 / 差额恒 0 路径）。

## 已知口径（拼接 / 测试时注意）

- **归属的时点**：`dishDayTick` 用 time 事件触发时门店的 `todayPaid / todayCust /
  todayRev`——这三个值属于「刚结束那天」。若 SIM 在发 time 事件前已把 flow 清零，
  归属会读到 0 而跳过（不编数）。拼接验收时先确认 SIM 日界顺序：settleDay 结算
  （todayCust 落数）→ time 事件 → 次日清零，这个顺序下口径成立。
- **种子菜 soldToday**：种子首日 soldToday = menuTop 日均销量；第一次日推进归属后
  被真实归属覆盖。没有详细档案的门店（68 家里只有 8 家有 list）不参与归属，
  全网销量口径 = 8 家详细店之和，与现有 SIM 口径一致，不另编。
- **试卖基准 baseAvg**：用最近一天归属后的 menu 菜 soldToday 折算到试卖店数，
  是近似口径（稿 §3③ 的「同店在售菜平均销量」严格版需要按店归属历史，
  `dishAttributeStoreDay` 已能按店算，测试期可换成按店版，接口不变）。
- **研发花费**：完成日按预算 85% 一次结清（试制/评审/试卖补贴的合并口径）；
  现金不足时 `ledger` 记 `paid: false`，菜照常出成品——验收时注意这条宽松口径，
  要收紧就改 `dishFinishResearch` 里 `_dishSpend` 的处理。
- **proj 降级路径**：A 项未拼接前 `dish.projectId = null`、`rd.localTasks` 自推进；
  拼接 A 后新立项自动走真项目，老存档里已立项的菜保持降级记录，不迁移。
- **影子库存与补货**：见 ②I，一期推荐增量入口方案；影子库存扣到 0 后菜品售罄，
  不会负数，但既有库存行的「可用天数」展示不会跟着变（两个口径并存到二期收口）。

## 二期未做清单（稿 §10，只留守卫，拼接时不要接）

- 爆款客流拉动全量：`DISH_PHASE2_TRAFFIC = false` 时 `dishMenuFactor` 不含爆款/新鲜感项；
- 【v2.2 已落地】被模仿：`dishImitationScan` 在 `_dishDayStep` 第 6 步跑，爆款满 12 天
  记 `rivalHits` + `imitatedDay`，满 10 天转衰退的通道自动生效；写入点目前在菜品域，
  竞争系统日后接管时只须把本函数的写入段搬走，字段形状不变（`rivalHits` 条目含
  `dishId` 去重键与 `rivalId`）；
- 【v2.2 已落地】跟学对手：`dishFollowRival` 已实现（预算 70% / 周期 60% / 品质上限 −8 /
  无新品期 / 情报滞后 2 天 / 一道对手菜只学一次），折扣参数在 dishes.js 参数区
  （`DISH_FOLLOW_*`、`DISH_FOLLOW_INTEL_LAG_DAYS`）；
- 新品上市推广活动（营销中心立项）、门店反馈选题来源（life.js 区域经理链）未接；
- 三期：季节限定菜、按城市地方菜单、研发组扩编培训、招牌菜认证，均未做。

## v2.2 操作入口（2026-12-11，代码开发组交付）

> 范围：菜品研发全流程在游戏里能动手走完（立项 → 试菜 → 试卖反馈 → 定价 → 上架/下架），
> 外加「对手在卖」跟学入口；被模仿与跟学按稿 §6 接线；顾客 Agent 试卖加成（v1.9 已有）
> 只接线、不另造。共享文件（store.js / hq.js / appr.js / wb.js / 导航 / 总装）一律未动，
> 集成组按本节顺序执行。

### J. 新文件 dish/dish-ui.js（操作入口界面层，只读 dishes 域 + 调 mut）
- `dishWorkbenchHTML()`：整板 HTML（想个新菜 / 选题池 / 对手在卖 / 在研与试卖 / 菜品库 / 研发组六块）；
- `dishWorkbenchHome(el, d, mod)`：hq.js 工作台模块入口（与 `bankFinanceHome` 同款签名），
  写 innerHTML + 绑定；
- `dishWorkbenchBind(el, d, mod)`：事件委托（`[data-dish-act]`），动作成功后调 `renderMod(el, d, mod)`
  重渲染（`renderMod` 不在场时回退到 innerHTML 重写 + 重新绑定）；
- `dishUIAction(action, p)`：纯逻辑分发（立项/试卖/裁决/回炉/整改/改价/上架/下架/跟学），
  先校验输入再调 `GAME.mut.dishes.*`，失败返回 `{ok:false, reason}`（写给玩家看的一句话）；
- `dishUIGoWorkbench()`：门店菜单卡「去研发新菜」按钮的目标，
  `openSheet('hq','总部管理') + curDept=deptById('ops') + renderSection('hq','总部总览')`，
  全部 typeof 守卫。
- 文案已自查：不含「状态机/权重/系数/归属/管线/模型口径/指挥中心/工作台皮肤/Agent/模拟/效用/客层/系统」。

### K. dishes.js v2.2 改动点（菜品域内，均有测试覆盖）
1. **跟学** `dishFollowRival(hitId)` 由守卫改成实现：rivalHits 记录 → 按同品类种子配方
   `dishStartResearch({source:'跟学'})` → 预算 ×70%、周期 ×60%（下限 6 天）、`topicBonus` 清零、
   `followHitId` 记在 `rd` 上、`copiedByUs=true`、真项目预算同步改折扣后；品质上限 −8 与
   上架即「稳定」沿用既有分流（`dishFinishResearch` / `dishLaunch` 按 `source` 判断）。
   情报滞后 2 天（`DISH_FOLLOW_INTEL_LAG_DAYS`）：`day - sinceDay < 2` 时返回 null。
2. **被模仿** `dishImitationScan(st, day)` + `_dishDayStep` 第 6 步调用：stage 爆款、
   `hotDay` 满 12 天（`DISH_IMITATE_DAYS`）、`imitatedDay` 为空 → 对手名取竞争域品牌
   （`rivalState().brands`，无竞争域时按菜名哈希取四家之一）→ `rivalHits` 记一条
   （含 `dishId` 去重键与 `rivalId`）+ `imitatedDay=day` + 域内 log 与 feed。
   注意 `_dishDayStep` 按「刚结束的那一天」（endDay）跑：tick 到第 227 天时第 226 天结束，
   `226−214=12` 满线，`imitatedDay` 记 226（测试已按此口径写）。
3. **整改收紧** `dishRectify`：已在「整改中」时重复点返回 false（此前会把 2 天倒计时重拨）。
4. **门店菜单卡** `dishStoreMenuHTML` 末尾加「去研发新菜」按钮
   （`onclick="if(typeof dishUIGoWorkbench==='function')dishUIGoWorkbench()"`，
   dish-ui.js 未拼入时不做任何事）。twin.html 2190 行已调 `dishStoreMenuHTML(s)`，
   同步 dishes.js 后按钮自动出现，不用改 twin.html。
5. 参数区新增 `DISH_IMITATE_DAYS = 12`、`DISH_FOLLOW_INTEL_LAG_DAYS = 2`；
   `DISHES` 命名空间新增 `imitationScan`。

### L. 集成组执行顺序（同一文件不可并行编辑，顺序执行）
1. **build-twin.mjs**：模块清单里，在 `dish/dishes.js` 那条之后加一条：
   `{ file: 'sandbox/dish/dish-ui.js', start: '/* ================= 菜品研发 · 操作入口（sandbox/dish/dish-ui.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= SIM V2 阶段 2 · 顾客 Agent（sandbox/customer/cust2.js 拼入，务必与源文件同步改） ================= */' }`
   ⚠️ 必须同步把 `dishes.js` 那条的 `end` 改成上面 dish-ui.js 的 `start`
   （AGENTS.md 教训：前一区块的 end 就是后一区块的 start，不改会被 build 抹掉）。
2. **twin.html 约 3177 行**（运营中心工作台 `mod.sp === 'dishes'` 分支），整段换成：
   ```js
   if (mod.sp === 'dishes') {
     if (typeof dishWorkbenchHome === 'function') { dishWorkbenchHome(el, d, mod); return; }
     if (typeof dishPanelHTML === 'function') { el.innerHTML = dishPanelHTML(); return; }
     el.innerHTML = '<h4>菜品研发</h4><div style="font-size:12px;color:var(--mut);font-weight:700">研发组还没组起来，稍后再看。</div>';
     return;
   }
   ```
   （第二行保留作回退：dish-ui.js 未拼入时仍显示旧版只读面板。）
3. **不用改 twin.html 的地方**：门店详情菜单卡（已调 `dishStoreMenuHTML`，按钮在 dishes.js 里）、
   主界面左栏「总部管理」→ 总部总览 → 运营管理中心工作台 → 菜品研发模块（既有路径）。
4. 冒烟（拼版后在游戏控制台逐条跑，DISH-SPLICE §3 原清单照旧，另加）：
   ```js
   dishWorkbenchHome(document.querySelector('#sheetBody'), null, null) // 应渲染六块、无报错（d/mod 为空时走 innerHTML 回退重渲染）
   dishUIAction('start-research', { name: '酸汤鱼片', cat: '热菜', mainInv: '冻品虾仁', recipe: [{ inv: '冻品虾仁', qty: 0.3 }], price: 48 }) // 返回 {ok:true, id}
   // 打开运营中心工作台「菜品研发」：应看到立项表单与「立项做这道菜」按钮；点开门店详情菜单卡应看到「去研发新菜」按钮，点后跳到运营中心工作台
   ```

### M. 测试（tests/unit/dish-entry.test.js，新文件，16 项）
- 跟学：预算 70% / 周期 60% / 只学一次 / 项目预算同步 / 情报滞后 2 天 / 品质上限 88 / 上架即稳定；
- 被模仿：12 天线（11 天不记）、重复扫描不重复记、日推进全链（被仿 → 满 10 天转衰退）；
- `dishUIAction`：立项校验、全流程走通、回炉/整改/提前结束状态闸；
- 面板 HTML：六块与表单字段、裁决三按钮、跟学按钮滞后门、文案禁令、门店卡按钮、
  `dishWorkbenchHome`（含老存档懒种子）、假 DOM 点击立项落库；
- 顾客 Agent 活线：入口开的试卖 → `_cust2HasTrial` 为真、学生/游客效用 +0.40、上班族 +0.15、
  选店概率学生/游客 > 0.5 且学生 > 上班族（`createCustWorld` 活世界）；
- 存档往返：跟学菜 + 被模仿记录 JSON 往返等价，恢复后跟学菜仍能试卖（format 仍为 1）。
- 回归：`dish-invariants.test.js` 44 项、`competition-invariants` / `save` / `twinsave` 81 项、
  `sim2-stage2` / `sim2-stage3`（顾客 Agent 与员工 Agent 套件）全过（见交付汇报）。

## v2.27 黑金试吃 / 试卖分层（菜品侧，2026-12-13）

> 与 MEMBER-SPLICE.md v2.27 节同批。只改 dishes.js，未碰
> twin.html、未拼版、未改 dish-ui.js。

- 归属三池：普通客只分菜单菜、金卡分菜单+专享/分层菜、黑金
  还能点试吃菜；封顶余量按池回收不串池。无试吃菜时走 v2.26
  两池原路径，专享菜数字逐份不变（v226 测试全过）。
- 试吃按试吃价、分层试卖按正式价落账（销量/评分/库存/配方
  成本差额同路），记录累进 member 域 `dishTastings`；上市首周
  boost 乘进 `dishWeight`；`_dishDayStep` 结完账后回调
  `membTastingSettleDue` 出反馈/分层到期全员上市。
- `dishLaunch(id, {viaMember:true})`：已走完试吃/分层上市路的
  菜不再卡试卖裁决（食安否决/研发失败仍拦）；外部直接上架/
  下架回调 `membNewDishOnDishAction` 同步收口记录。
- 新增 `dishTastingRework(id)`（反馈后回炉）、`dishTastingHTML()`
  + `dishNewDishClick(el)`（菜品面板新卡按钮，inline onclick，
  同 dishStoreOpClick 范式）；菜品库/门店菜单/在研列表加
  「黑金试吃中 / 金卡黑金先尝 / 等你拍板上市」标记。
