# 顾客口碑与分层系统 · 拼接说明（CUSTOMER-SPLICE）

> 模块：`sandbox/customer/customers.js`（新文件，本轮已交付，不改任何现有文件）。
> 依据：`sandbox/CUSTOMER-DESIGN.md` 一期范围（稿文件在 §6.5 中段截断，§7 之后不在盘上，
> 二期清单按稿内已标「二期」的条目整理）。本说明列协调员拼接时要动的全部现有文件；
> customers.js 本身已自带：懒种子、日推进订阅（`GAME.on('time')` 按 day 去重）、
> `GAME.sel.segMix / storeRep / brandRep / repFactor` 与 `GAME.mut.customers.*` 扩展、
> 配送差评旁路汇入、评价生成、口碑矩阵 / 投诉处理渲染函数——这些不用再接一遍。

## ① 插入锚点

1. **构建拼接**：把 `customer/customers.js` 加入 twin 构建的模块清单
   （`scripts/build-twin.mjs` 的 sandbox 模块列表），位置在 `delivery.js` 之后、
   `save.js` 之前任意处均可（模块内跨模块引用全走 typeof 守卫，加载顺序不敏感）；
   **连同文件顶部参数区一起拼**（按 game-dev/AGENTS.md 的拼接教训，只拼函数会丢
   `CUST_*` 常量）。手机端 mobile-sections 同理（如需同步）。
2. **store.js 占位（可选但推荐）**：`GAME.state` 里 `delivery: null,` 一行后加一行
   `customers: null,`（稿 §3.1 的占位写法）。不加也能跑——`custState()` 懒种子会直接
   把域挂到 `GAME.state.customers` 上；加占位只是与配送域保持一致、方便排查。

## ② 需协调员改的现有文件清单

### A. sim.js —— 口碑需求系数注入口（稿 §5.1，唯一注入口，最关键）
`SIM.expectedTraffic`（sim.js:167）。与竞争系数**同一次拼接统一乘入**（协调员定）：
在现有 `trafficFactor(day, health)` 之外再乘 `repFactor`，并把当日加权口碑整数值
带进缓存键（rep 一天一变、日内不变）。建议改法：

```js
SIM.expectedTraffic = function (store, day, f) {
  f = f || SIM.flowState(store);
  const health = (typeof store.health === 'number') ? store.health : 80;
  const seats = store.seats || 40;
  /* 口碑系数：纯函数、无副作用；未加载 customers 时恒为 1，旧测试沙箱行为不变 */
  const repF = (typeof CUST !== 'undefined' && typeof CUST_READY !== 'undefined' && CUST_READY)
    ? CUST.repFactor(store) : 1;
  const repKey = Math.round(repF * 1000);
  if (f._expDay === day && f._expHealth === health && f._expSeats === seats && f._expRep === repKey) return f._expTraffic;
  const v = Math.max(0, Math.round(seats * 4.5 * SIM.trafficFactor(day, health) * repF));
  f._expDay = day; f._expHealth = health; f._expSeats = seats; f._expRep = repKey; f._expTraffic = v;
  return v;
};
```

- 守卫要点：只认 `CUST_READY` 布尔旗（同 `DELIV_READY` 教训：函数声明会提升、var
  不会，未就绪时调进来会读到 undefined）。
- 若同批拼接竞争系数（COMPETITION-SPLICE §A），两个系数并排乘、`_expComp` 与
  `_expRep` 两个缓存键并存即可，互不影响。
- 对账（稿 §5.1）：实时流量与午夜 `settleDay` 估算共用 `expectedTraffic`，自动同
  口径；抽一天手算 Σ（各店 expectedTraffic × 曲线）应与 `SIM.today.customers`
  在抖动容差内相等。

### B. save.js —— restore 行（稿 §3.1）
保存侧**不用改**：`buildSavePayload` 整体克隆 `GAME.state`，`customers` 域自动进
`twin_save_v1`，`TWIN_SAVE_FORMAT` 保持 1。恢复侧在 `twinSaveRestorePayload` 的
②b 配送域恢复块（save.js:414 附近）之后加一段同款：

```js
if (g && g.customers) {
  try { GAME.state.customers = _saveClone(g.customers); } catch (e) {}
}
```

- 老存档没有 `customers` 域 → 什么都不做，首次访问 `custState()` 时懒种子新建，
  **绝不凭空造历史投诉**；有但缺新字段 → `custState()` 内已按缺省补齐
  （mix / rep / pending / complaints / members / stats / priceFx / freshFx）。
- 无需 restore 后回调：口碑矩阵按状态现算，`_day` 与当前天不一致时下一次
  time 事件会补跑日推进。

### C. 口碑评价页签挂接（suite.js，稿 §3.2 / §5.4 / §6.4）
现有渲染在 suite.js:223 的 reviews 渲染函数（`renderSection('market','口碑评价')`
路径）。建议改法（二选一，推荐前者）：
- 在该页签内容顶部插入 `CUST.matrixHTML()`（品牌四层印象 + 每店四层口碑与
  常客构成 + 待跟进投诉数），评价卡列表下方插入 `CUST.complaintsHTML()`
  （配送差评 / 卫生投诉流水，带「回复并跟进」「致歉补券 ¥20」按钮），
  渲染后调 `CUST.bindComplaints(B)` 绑定按钮（B 为页签容器，与现有
  `B.querySelectorAll('[data-rev]')` 同一容器）。
- 现有评价卡的「回复并跟进」按钮（suite.js:224）保持原行为（生成整改任务）；
  若评价由本模块生成（§5.4 写进 `BIZ.reviews` 头部），其回复效果已由 complaints
  侧的回补通道承担，不要再叠加数值效果，避免双算。
- 守卫：`typeof CUST !== 'undefined' && CUST_READY` 时才插入，未加载时页签与现状一致。

### D. 营销表单 / CRM 页签改动建议（只建议，本轮不动手）
- **CRM 页签**（稿 §6.5）：会员总数 / 储值改读 `GAME.state.customers.members`
  （种子 124,380 人 / ¥386 万，与现展示同源），并按 `members.bySeg` 展示四层
  会员占比；储值活动、生日关怀等运营动作二期再接（一期只有宽容垫已生效：
  负向冲击按该层会员占比打折，参数 `CUST_MEMBER_PAD_K`）。
- **营销活动表单**（稿 §6.1，**二期**）：加「目标客层」选择后调
  `GAME.mut.customers.applyCampaign(seg, storeIds, budget)`——一期该函数为守卫
  桩（恒返回 false），二期再实现需求加成与余温。
- **门店调价动作**：门店详情的调价落点处调 `CUST.notePriceChange(storeId, 'up'|'down')`
  （触发 §4.4 涨价 / 降价行冲击 + 7 天价格信号）；**装修升级完成**时调
  `CUST.addImpulse(storeId, null, null, null, 'reno')`，**停业整顿复业**时调
  `...'reopen'`，**上新 / 爆款推广**时调 `CUST.noteNewDish(storeId)`（二期由菜品
  域自动调）。这四处都是现有动作的落点加一行调用，不改动作本身。

### E. 已知未接信号（协调员知晓即可，不阻塞拼接）
- **QA 巡检通过 +4**（稿 §4.2 卫生信号正向项）：现有 QA 巡检没有可守卫读取的
  「某店某日巡检通过」数据源，一期未接；参数 `CUST_QA_PASS_FAMILY` 已备，
  接上时在日推进的目标值计算里给家庭层加即可。
- **排队流失率**：日推进时读 `SIM.flowState(store)` 的 `lost / todayArrived`，
  若拼接后发现日界时序下该值已被 SIM 清零，信号自动缺省（不报错），
  后续可在 SIM 日界回调里把当日 lost 快照转交 `CUST.addImpulse(..., 'queue')`。
- **brandRep 聚合店口径**：全网平均口碑取明细店加权均值、聚合店权重按明细店
  平均客流 × 聚合店数（模块内暂定），稿 §4.3 只定了原则未给权重公式。

## ③ 冒烟方法

拼接后打开 twin，控制台依次执行（或不拼接、单独在测试沙箱加载
store.js + customer/customers.js 后执行）：

```js
CUST_READY                                   // → true
CUST.state()                                 // 懒种子：GAME.state.customers 生成
Object.values(CUST.state().mix[1]).reduce((a,b)=>a+b,0)   // → 1（构成合计 100%）
CUST.state().rep[1]                          // 四层口碑初值，与该店 rating 排序一致
CUST.repFactor(GAME.sel.storeList()[0])      // → 0.78–1.15 之间（开局约 0.99–1.01）
GAME.mut.customers.addImpulse(1, 'student', -3, 1, 'badReview')
GAME.mut.time.advanceDays(1)                 // 学生层口碑应下降（时滞 1 天当天摊完）
CUST.matrixHTML()                            // 口碑矩阵 HTML（品牌印象 + 每店四层）
var c = CUST.addComplaint(1, 'family', '卫生投诉'); CUST.handleComplaint(c.id, 'coupon')
                                             // → 现金 −¥20，complaints[0].handled=true，
                                             //   pending 里多一条 family +2 的 replied 回补
```

预期：无 pageerror；`GAME.state.customers.stats.todayBySeg` 每日刷新；
配送出现 ≤2 星签收单后，次日 `complaints` 里多一条「配送差评」且对应客层
口碑被 pending 压低（复购率数字不因本模块变化）。
