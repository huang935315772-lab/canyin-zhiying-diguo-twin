# 竞争系统 · 拼接说明（COMPETITION-SPLICE）

> 模块：`sandbox/competition/rivals.js`（新文件，本轮已交付，不改任何现有文件）。
> 依据：`sandbox/COMPETITION-DESIGN.md` 一期范围。本说明列协调员拼接时要动的全部现有文件；
> rivals.js 本身已自带：懒种子、日推进订阅（`GAME.on('time')`）、`GAME.sel.rival*` /
> `GAME.mut.rivals.*` 扩展、BIZ 回写、竞品情报 / 竞争动态渲染函数——这些不用再接一遍。

## ① 插入锚点

1. **构建拼接**：把 `rivals.js` 加入 twin 构建的模块清单（`scripts/build-twin.mjs` 的 sandbox
   模块列表），位置在 `delivery.js` 之后、`save.js` 之前任意处均可（模块内跨模块引用全走
   typeof 守卫，加载顺序不敏感）；**连同文件顶部参数区一起拼**（按 game-dev/AGENTS.md 的
   拼接教训，只拼函数会丢 `RIVAL_*` 常量）。手机端 mobile-sections 同理（如需同步）。
2. **store.js 占位（可选但推荐）**：`GAME.state` 里 `delivery: null,` 一行后加一行
   `rivals: null,`（稿 §9 的占位写法）。不加也能跑——`rivalState()` 懒种子会直接把域挂到
   `GAME.state.rivals` 上；加占位只是与配送域保持一致、方便排查。

## ② 需协调员改的现有文件清单

### A. sim.js —— 竞争系数注入口（稿 §6.1，唯一注入口，最关键）
`SIM.expectedTraffic`（sim.js:167）。建议改法：

```js
SIM.expectedTraffic = function (store, day, f) {
  f = f || SIM.flowState(store);
  const health = (typeof store.health === 'number') ? store.health : 80;
  const seats = store.seats || 40;
  /* 竞争系数：日内恒定（只在日推进时重算），进缓存键，逻辑不变形（稿 §6.1） */
  const comp = (typeof RIVALS !== 'undefined' && typeof RIVALS_READY !== 'undefined' && RIVALS_READY)
    ? RIVALS.trafficFactor(store, day) : 1;
  if (f._expDay === day && f._expHealth === health && f._expSeats === seats && f._expComp === comp) return f._expTraffic;
  const v = Math.max(0, Math.round(seats * 4.5 * SIM.trafficFactor(day, health) * comp));
  f._expDay = day; f._expHealth = health; f._expSeats = seats; f._expComp = comp; f._expTraffic = v;
  return v;
};
```

- `RIVALS.trafficFactor(store, day)` = 竞争压力（`rivalPressureFactor`，下限 **0.72**）×
  自家价格弹性（`rivalPriceTrafficFactor`，缺省 priceFactor=1.0 时恒 1）。缺省路径下
  存量数字不变：无对手店在 2 km 内时压力也是 1。
- 守卫写法要点：只认 `RIVALS_READY` 布尔旗（同 `DELIV_READY` 教训：函数声明会提升、
  var 不会，未就绪时调进来会读到 undefined）。
- **外卖侧（稿 §6.2，一期只备函数、二期启用）**：`delivDemandFactor()`（delivery.js:289）
  的结果在 sim.js:950 / 1000 / 1040 三处消费；二期拼接时在同一守卫下再乘
  `RIVALS.delivFactor(day)`（点都德外卖促销期间 0.92，否则 1）。一期不要乘，避免
  无促销时引入任何变化（函数本身恒返回 1，乘不乘结果相同，但一期保持零改动更稳）。

### B. sim.js —— priceFactor 的 SIM 消费（稿 §5.2，每单收入侧）
客流弹性已包含在 A 的 `trafficFactor` 里；收入侧还需把单店每单收入改成
`AVG_TICKET × rivalGetPriceFactor(store)`（`AVG_TICKET=33` 本身不动）。落点：
- sim.js:1015 `const rev = paidStep * SIM.AVG_TICKET;` → 乘 `rivalGetPriceFactor(store)`
  （该作用域内 store 变量以实际代码为准）；
- sim.js:889 未跑流量估算支路 `revC = traffic * SIM.AVG_TICKET * 100` → 同样乘；
- 顾客对象 `c.ticket = SIM.AVG_TICKET`（sim.js:65-67）一期**不动**（逐客票面涉及
  排队 / 退款多处口径），收入差异只在结算两处体现，对账时注意此口径并在测试里固定。

### C. save.js —— restore 行（稿 §9）
保存侧**不用改**：`buildSavePayload` 整体克隆 `GAME.state`，`rivals` 域自动进
`twin_save_v1`，格式仍为 1。恢复侧在 `twinSaveRestorePayload` 的 ②b 配送域恢复块
（save.js:415 附近）之后加一段同款：

```js
if (g && g.rivals) {
  try { GAME.state.rivals = _saveClone(g.rivals); if (typeof rivalSyncBIZ === 'function') rivalSyncBIZ(); } catch (e) {}
}
```

- 老存档没有 `rivals` 域 → 什么都不做，首次访问 `rivalState()` 时懒种子新建；
  有但缺新字段 → `rivalState()` 内已按缺省补齐（pressure / poach / siteWatch / log /
  settleLog / seq / rngSeed / unlock）。
- 读档后建议再调一次 `rivalRecomputePressure(rivalState(), GAME.state.time.day)`
  （压力缓存按日重算；不调也会在下一次日推进时重算，系数纯函数本身不依赖缓存）。

### D. BIZ.rivals 回写衔接（稿 §2.4，已在模块内实现，只需知晓）
- 回写方式：`rivalSyncBIZ()` 在懒种子时与每次日推进末尾自动执行，按**品牌名对行**、
  整行替换 `BIZ.rivals[i]` 的 `[1] 店数 / [2] 动态 / [3] 威胁等级` 三个动态字段，
  行形状 `[品牌, '广州 N 家', 动态文案, 威胁等级]` 不变。
- 因此 `citystats.js` 的 `cityRivals()` 与 twin.html `secMarket` 的现有读取代码
  **不用改形状**就能读到真数据，前提是 rivals.js 已加载且至少种子过一次
  （打开营销页 / 城市总览前一般已由时间订阅触发；保险起见可在两处渲染前各加一句
  守卫调用 `if (typeof rivalState === 'function') rivalState();`）。

### E. 竞品情报（营销页）改读真实域（稿 §8）
twin.html `secMarket` 的 `tab === '竞品情报'` 分支（现写死四卡 + 三条建议）：
把该分支 `B.innerHTML = ...` 整段换成守卫调用，失败回退旧静态内容：

```js
if (typeof rivalIntelHTML === 'function') { B.innerHTML = rivalIntelHTML(); return; }
/* 否则走原静态内容 */
```

`rivalIntelHTML()` 输出沿用现有 `campGrid / camp / miniCard / kvR / pill` 形状：
四张品牌卡（真店数 / 真威胁）+「对手动态」列表（读大事记，最近 10 条）+
「应对建议」（按进行中动作生成，按钮直达 `openSheet('market','进行中活动')` /
`openSheet('stores','门店总览')` 等现有页签）。

### F. 城市总览「竞争动态」改读真实域（稿 §8）
现有 `cityRivals()`（citystats.js §4）读 BIZ.rivals + EVENTS 流，D 项回写后数据
自动变真，**结构不用动**。如要更直接，可把 citypanel 渲染的数据源换成
`rivalCityData()`（与 `cityRivals()` 同形状：`{rivals:[{name, stores, dynamic, threat}], events:[{ic, tx, sub}]}`，
events 取竞争域今日大事记）；二选一即可，不要两处都改。

### G. priceFactor 调价 UI（稿 §5.2，单店详情）
twin.html `storeDetail`（单店详情）内加四档按钮（0.85 / 0.9 / 1.0 / 1.1），
按钮旁游戏内文案写明每档效果（如「降一档价：来的人多约 6%，每单少收 10%」——
只写店和事，不写实现词）。点击处理：

```js
if (typeof rivalSetPriceFactor === 'function') rivalSetPriceFactor(store, 0.9);
renderSection('stores', '单店详情', store); // 或现有刷新路径
```

当前档位读 `rivalGetPriceFactor(store)`（老存档门店无字段时返回 1.0，不迁移）。

### H. 地图对手标记（二期，本轮不接）
`RIVALS.state().stores` 已含 `lat/lng/state/brandId` 与品牌色
`RIVAL_BRAND_COLORS`；二期地图图层直接读，筹备中画虚线圈。本轮不要接。

## ③ 冒烟方法（拼接后在游戏控制台逐条跑）

```js
rivalState()                                   // 域种子：brands 4 家、stores 4 家、unlock {promo:244, open:251, site:251, poach:258}
BIZ.rivals                                     // 四行已被回写（店数 / 动态 / 威胁为真数据）
rivalPressureFactor(GAME.sel.storeById(1), gDay)  // 广州1店应 < 1（粤陈记旗舰店在 800 米外，同品类单源 0.88）
GAME.mut.rivals.openStore('yuechen', { anchorStoreId: 5 })  // 返回筹备中新店（若被闸门挡下返回 null，先确认目标店 1.5km 内无粤陈记店、品牌不在守势）
GAME.mut.rivals.startPromo('weixiansheng', { days: 7 })     // 返回带 promoUntil 的味先生门店；GAME.sel.rivalActiveActions() 能看到这场活动
rivalSetPriceFactor(GAME.sel.storeById(1), 0.9)             // true；RIVALS.trafficFactor(该店) 随之 ×1.06
rivalIntelHTML().length                        // > 1000 且含「粤陈记」；页面打开营销页「竞品情报」应看到同样的卡与动态列表
```

看什么：① 快进 30+ 天，竞品情报「对手动态」出现开店公示 / 促销起止条目；
② 受压门店（广州1店）日营收较拼接前同条件略降且降幅与系数同量级；
③ 对手 cash 只在 `rivalState().settleLog` / 大事记里增减，玩家现金无账外流动；
④ 关掉 rivals.js 拼接重跑，数字回到拼接前（系数恒 1 路径）。

## 已知口径（拼接 / 测试时注意）

- **促销公式方向（已定案 2026-12-04）**：按稿 §5 方向实现——`0.96 − 0.8×max(0, 价差 − 0.05)`，
  钳制 [0.88, 0.96]（价差 ≤ 一档视为追平回到 0.96，不跟降为 0.88）；稿 §6.1 原印公式符号
  相反、已作废（设计稿 §6.1 已同步修正）。拼接 / 测试按此口径，勿再按原式核对。
- **对手初始资金**：稿 §2.2 只给了 cash 字段、未给数值；参数区暂定
  粤陈记 ¥260 万 / 味先生 ¥150 万 / 老广记 ¥420 万 / 点都德 ¥120 万（rivals.js 参数区
  `RIVAL_BRAND_SEED`），只改参数即可调。
- **随机口径**：SIM 未暴露可调用的种子随机函数，模块自带同风格确定性随机
  （`rivalRand(day, brandId, salt)`，种子 = 域内 `rngSeed`，随存档走）；
  同存档同天数重跑结果一致（自检已验：两独立上下文同序列推进 46 天，cash / 店数 /
  seq / log 全一致）。
- **触发条件近似**：稿 §3.1「近 7 天日均营收排前列」无现成历史序列，一期用门店
  `revenue` 字段排序 + `health ≥ 85` 近似；有 7 日营收历史后替换 `rivalOpenStore` 的
  目标筛选即可，接口不变。
- **威胁等级**：按稿 §2.4 由总压力派生，种子首日与 BIZ 原文案的编辑等级（高/中/中/低）
  可能不完全一致（如点都德与我方茶楼店同品类贴身时派生为「中」），属数据驱动结果，
  阈值在参数区 `RIVAL_THREAT_HIGH / MID`。
- **二 / 三期守卫**：`GAME.mut.rivals.poachStart / poachResolve`（二期挖角）、
  `watchSite / takeSite / lockSite`（三期抢点）只登记形状、恒返回 null/false，不产生效果。
