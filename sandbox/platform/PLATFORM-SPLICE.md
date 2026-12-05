# 外卖平台运营 · 拼接说明（PLATFORM-SPLICE）

> 模块：`sandbox/platform/platforms.js`（新文件，本轮已交付，不改任何现有文件）。
> 依据：`PLATFORM-DESIGN.md` 一期范围 + v1.5 四项对齐定案②（出餐因子）与③（独家价格条款）。
> 本说明共 **7 组补丁**，集成组串行落；platforms.js 本身自带懒种子、`GAME.on('time')`
> 日推进订阅、`GAME.sel.plat*` / `GAME.mut.platforms.*` 自注册、配送管理中心
> 「平台运营」渲染（`platCenterHome`）与单店平台店块（`platStorefrontHTML/Data`）。
> 对齐定案③登记：独家价格条款只约束自有渠道**公开促销**，会员折扣价 / 会员专享价
> 属会员权益价、不受锁定；常量注记已落 platforms.js 的 `PLAT_EXCLUSIVE_PRICE_NOTE`，
> 一期不实现独家，MEMBER 侧对应注记在其模块内。

## 补丁 1 · store.js 占位（可选但建议）

锚点（`GAME.state` 内配送域注释块之后、`credit: null,` 之前）：

```js
    delivery: null,
```

其后插入：

```js
    /* 外卖平台域：sandbox/platform/platforms.js 懒种子（channels/contracts/storefronts/
     * orders/settlements/events）；存档整体克隆 GAME.state 时自动进 twin_save_v1，恢复见 save.js ②k。 */
    platforms: null,
```

不加也能跑（懒种子直接赋值 `GAME.state.platforms`）。`GAME.sel.plat*` /
`GAME.mut.platforms.*` 由 platforms.js 加载时自注册，store.js 不要再加同名定义。

## 补丁 2 · save.js 恢复行（必须）

锚点：`twinSaveRestorePayload` 的 ②i 估值域恢复块之后、②j 之前：

```js
  if (g && g.valuation) {
    try { GAME.state.valuation = _saveClone(g.valuation); if (typeof valRestore === 'function') valRestore(); } catch (e) {}
  }
```

其后插入 ②k：

```js
  /* ②k 外卖平台域：game 克隆整体恢复（合同 / 线上店 / 逐单账目 / 结算批次）；
   * 恢复后 platformRestore() 补齐字段并把 _day 对齐今天，未结批次保留原到期日，
   * 下一次日推进照常结算，不丢账、不重结。旧档没有 platforms 时保持懒种子值，
   * 首次访问按未入驻种子新建（PLATFORM-SPLICE 补丁 2 确切代码）。 */
  if (g && g.platforms) {
    try { GAME.state.platforms = _saveClone(g.platforms); if (typeof platformRestore === 'function') platformRestore(); } catch (e) {}
  }
```

保存侧不用改：全量克隆自动带走，`TWIN_SAVE_FORMAT` 保持 1。

## 补丁 3 · delivery.js `delivDemandFactor()` 注入口分项（必须，§9 唯一注入口）

锚点原文（delivery.js 现行全文）：

```js
function delivDemandFactor() {
  var st = delivState();
  var rep = (st.stats && typeof st.stats.repurchase === 'number') ? st.stats.repurchase : 41;
  return _delivClamp(rep / 41, 0.5, 1.2);
}
```

整段替换为（分项记账、合并乘；分项明细挂 `DELIV_FACTOR_PARTS` 供台账与测试读）：

```js
var DELIV_FACTOR_PARTS = { repurchase: 1, platExposure: 1, rivalPlatPromo: 1 };
function delivDemandFactor() {
  var st = delivState();
  var rep = (st.stats && typeof st.stats.repurchase === 'number') ? st.stats.repurchase : 41;
  var base = _delivClamp(rep / 41, 0.5, 1.2);
  var plat = 1, rival = 1;
  try {
    if (typeof PLATFORM_READY !== 'undefined' && PLATFORM_READY && typeof GAME !== 'undefined' && GAME.sel) {
      if (typeof GAME.sel.platExposureFactor === 'function') plat = GAME.sel.platExposureFactor();
      if (typeof GAME.sel.platRivalPromoFactor === 'function') rival = GAME.sel.platRivalPromoFactor();
    }
  } catch (e) { plat = 1; rival = 1; }
  DELIV_FACTOR_PARTS = { repurchase: base, platExposure: plat, rivalPlatPromo: rival };
  return base * plat * rival;
}
```

**对手 0.92 的现行落点与迁移改法（防双乘，最关键）**：

- 现行落点：COMPETITION 稿 §6.2 的 0.92 目前只以函数形式存在于
  `sandbox/competition/rivals.js` 的 `rivalDelivFactor(day)`（点都德外卖促销期返回
  `RIVAL_DELIV_PROMO_FACTOR = 0.92`，否则 1）；grep 全仓确认它**尚无任何消费方**
  （delivery.js / sim.js 都还没乘它，COMPETITION-SPLICE §A 的旧计划是二期在
  sim.js 三处消费点直乘——该计划自本补丁起作废）。
- 迁移改法：0.92 的唯一消费路径改为本补丁——`delivDemandFactor()` 内部经
  `GAME.sel.platRivalPromoFactor()`（platforms.js，其实现只转调 `rivalDelivFactor`）
  记为 `rivalPlatPromo` 分项，与 `platExposure` 分项分开记、合并乘一次。
- 防双乘红线：sim.js 现有三处消费点（`SIM._flowAll` 的 `delivF`、
  `SIM._flowStep` 的 `_delivF`、旗舰逐客的 `c.delivery` 概率）继续只调
  `delivDemandFactor()`，**不得**再在任何一处另乘 `rivalDelivFactor()` 或 0.92；
  rivals.js 的 `rivalDelivFactor` 函数本身保留不改（它是分项的唯一数据源）。
- 关域回归：platforms.js 未拼入时守卫使 plat = rival = 1，结果与现行逐字一致；
  已拼入但未签约时 `platExposureFactor` 恒 1（自检已验跑 7 天基线一致）。

## 补丁 4 · sim.js 渠道分流生成点（必须，§9 分流）

锚点原文（`SIM._flowStep` 配送分流处）：

```js
  if (_hasDeliv) { delivFromFlow(store, d); f.served += (m - d); }
```

替换为：

```js
  if (_hasDeliv) {
    if (typeof PLATFORM_READY !== 'undefined' && PLATFORM_READY && typeof platFromFlow === 'function') platFromFlow(store, d);
    else delivFromFlow(store, d);
    f.served += (m - d);
  }
```

- `platFromFlow(store, d)`（platforms.js）：先按 `platSplitCounts` 切分——自有部分
  仍走 `delivFromFlow` 原链，平台部分按各平台曝光份额落平台单；未签约时切分结果
  全为自有，与现行行为等价。外卖总量口径（`m * 0.3 * _delivF`）一字不改。
- 旗舰店逐客路径（`delivSignFromFlow`）一期不切分：旗舰店是逐客明细口径，
  平台分流只走聚合分流点；二期若要旗舰店也分流，再在此处按同一 `platSplitCounts`
  接，不要另起公式。

## 补丁 5 · delivery.js `_delivSettle` 自有骑手平台单防双结（必须，§7 / §8.1）

背景：自有骑手承接的平台单回落 delivery 订单池（订单带 `channel='platform'`），
其菜品收入已在平台域确认应收、现金走平台 T+N 结算；delivery 签收若再按自有单
口径 `earn(amount + fee)` 即双结现金。

锚点原文（`_delivSettle` 现金块内）：

```js
      GAME.mut.money.earn(order.amount + order.fee, '配送签收：' + order.id);
```

替换为：

```js
      if (order.channel === 'platform') { /* 平台单：现金走平台结算批次，这里不结 */ }
      else GAME.mut.money.earn(order.amount + order.fee, '配送签收：' + order.id);
```

其余不动：平台单的食材成本仍由本函数累计进 `_foodByStore`（平台域对自有骑手单
不重复累计，防双算③）；`SIM.today` 计数、评分、健康与复购链照常走一次；
第三方费 / 补贴对自有骑手恒 0，赔偿支出照常。平台骑手单不进 delivery，无此问题。

## 补丁 6 · 配送管理中心入口挂靠（必须，§12）

6a. hq.js 配送管理中心（第 14 中心）`mods` 数组末尾加一项：

```js
{ t: '平台运营', sp: 'dlvplatform' }
```

6b. delivery-center.js `dlvModRender` 在 `analysis` 分支后加一支
（`sp='dlvplatform'` 时 key 为 `'platform'`）：

```js
  if (key === 'platform') {
    if (typeof platCenterHome === 'function') { platCenterHome(body, B, d); return; }
    body.innerHTML = '<h4>平台运营</h4><div style="font-size:12px;color:var(--mut);font-weight:700">尚未入驻任何平台，可先从谈判桌看看条件。</div>';
    return;
  }
```

6c. delivery-center.js `DLV_CENTER_MODS` 末尾同步加一项（hq 的 mods 缺省时兜底用）：

```js
  ['platform', '平台运营'],
```

6d. 单店平台店块：delivery-center.js `delivStoreBench(host, store)` 渲染的配送块
末尾追加（守卫调用，失败不渲染）：

```js
  try { if (typeof platStorefrontHTML === 'function') host.insertAdjacentHTML('beforeend', '<div class="miniCard glass" style="margin-top:10px"><h4>本店的线上店</h4>' + platStorefrontHTML(store.id) + '</div>'); } catch (e) {}
```

（若集成时 `delivStoreBench` 的宿主变量名不同，按其现行签名对位，内容不变。）

## 补丁 7 · build-twin 块条目（必须）

`ui-framework/prototype/scripts/build-twin.mjs` 的 `BLOCKS` 数组末尾加一条
（放在七系统块之后、geobase 块之前或数组末尾均可；start/end 标记照既有块风格，
首拼时需在 twin.html 对应位置先放入 start 标记行 + platforms.js 全文 + end 标记行）：

```js
  { file: 'sandbox/platform/platforms.js', start: '/* ================= 七系统 · platform/platforms.js（sandbox/platform/platforms.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 地理校准表（sandbox/geobase.js 拼入，务必与源文件同步改） ================= */' },
```

注意 end 标记须与所选插入位置的下一块 start 标记逐字一致；若放在数组末尾，
end 改用其实际后继块的 start 标记。拼入时连同文件头注释与 `PLAT_PARAMS` 参数区
全文一起拼（只拼函数会丢常量，见 game-dev/AGENTS.md 拼接教训）。手机端
mobile 构建同理登记一块（形态适配归集成组）。

## 冒烟方法（拼完后在游戏控制台逐条跑）

```js
PLATFORM_READY                                   // true
platformState().channels                         // 两家均为「未入驻」
GAME.sel.platExposureFactor()                    // 1（未签约恒 1）
GAME.mut.platforms.signContract('meituan', {})   // 返回合同：B/A 档随体量，12 个月非独家
GAME.mut.platforms.generateOrders(GAME.sel.storeList()[0].id, 'meituan', 5, { amount: 100 })
platformState().settlements                      // 出现一个待结批次，金额 == Σ逐单 netReceivable
GAME.mut.time.advanceDays(7)                     // 美团 T+7：批次变「已结」，现金增量 == 批次金额
delivDemandFactor()                              // 复购基线 × platExposure × rivalPlatPromo（DELIV_FACTOR_PARTS 可查分项）
```

界面冒烟：总部 → 配送管理中心 →「平台运营」：两家平台卡、待结金额、渠道占比在位，
未入驻空态只写「尚未入驻任何平台，可先从谈判桌看看条件」；单店详情配送块下方
出现「本店的线上店」。

## 已知边界（拼时勿误判为 bug）

- 金额口径：平台域金额为元（整数记账，与 `money.*` 现行口径一致）；逐单净应收
  取整到元，批次金额恒等于逐单净应收之和，结算现金增量逐元（即逐分换算后）相等，
  自检 `v15-platform.selfcheck.mjs` 已验。
- 履约分出餐因子只读 delivery 实测 `_cookMin`（已含厨房 prep factor，对齐定案②），
  platforms.js 内没有任何 prep factor 二次换算；KITCHEN 补丁落在 delivery.js
  `_cookMin` 计算行，与本模块互不重叠。
- 二期预留：满减 / 竞价 / 双价 / 套餐 / 惩罚梯度的写操作入口已在
  `GAME.mut.platforms` 挂名（`setCampaign / endCampaign / placeBid / setDualPrice`
  一期返回 null、不落账）；三期预留：`renegotiate / terminate` 同理，合同的
  `renewHintDay / renewHinted / settleDaysAdj` 字段已落。
- 平台骑手单的准时率一期按平台单样本记入线上店 `_hist`（默认准时，样本可由
  生成参数覆盖）；SIM V2 若把平台单事件化，履约分公式与注入口不变（稿 §17）。
