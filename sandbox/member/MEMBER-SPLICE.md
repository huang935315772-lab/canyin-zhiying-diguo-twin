# 会员与私域 · 拼接说明（给集成组）

## 结论先行

- **本轮没有改 twin.html，也没有改任何现有 sandbox 文件**（只新增 `member/member.js`、本说明、自检 `tests/unit/v15-member.selfcheck.mjs`，自检 46/46 全过）。
- 拼接 = 把 `sandbox/member/member.js` **全文**（含顶部 `MEMB_PARAMS` 参数区与等级/客层常量表，只拼函数会报 ReferenceError）拼进 twin.html，再按下文改 5 个现有文件共 **7 处补丁**。
- 模块自带就绪旗 `MEMBER_READY`、`GAME.sel.member* / stored* / points*` 与 `GAME.mut.member.*` 自注册、`GAME.on('time')` 日界订阅，拼入即生效；`GAME.state.member` 懒种子在首次访问时从 `customers.members` 接管迁移。
- 会员价口径（对齐定案③）：会员折扣价 / 会员专享价属**会员权益价**，不是自有渠道公开促销，不受平台独家价格条款锁定——已在 member.js 文件头注释标明，PLATFORM 侧常量注记与本条互相登记。

## 补丁清单（共 7 条）

| # | 文件 | 内容 |
|---|---|---|
| 1 | store.js | `member: null` 域占位 |
| 2 | save.js | ②k 会员域恢复行（member 域为准回填 customers.members） |
| 3 | customer/customers.js | 宽容垫数据来源换 `sel.memberShare`（公式一字不改） |
| 4 | finance/accounting.js | 月度快照加三行只读数（储值负债 / 积分负债 / 会员让利 + 估算余额行） |
| 5 | store.js | money.spend 存管冻结拦截 |
| 6 | hq.js | 营销中心「会员运营」页签挂靠 `memberCenterHome`（两处：mods 项 + renderMod 分支） |
| 7 | scripts/build-twin.mjs | member.js 块条目（customers 块之后、dish 块之前） |

---

## 1. store.js 占位（补丁 1）

在顾客口碑域占位块之后（`customers: null,` 一行之后）加：

```js
    /* 会员与私域域：sandbox/member/member.js 懒种子（cells/points/stored/tiers/
     * concession/log）；接管 customers.members 为唯一来源，存档整体克隆时自动
     * 进 twin_save_v1，恢复见 save.js ②k。 */
    member: null,
```

不加也能跑（member.js 懒种子会直接给 `GAME.state.member` 赋值），加了符合现有域占位惯例。`GAME.sel.member*` / `GAME.mut.member.*` 由 member.js 加载时自注册（`memberInstall()`），**store.js 的 sel/mut 不要再加同名定义**；例外只有补丁 5 的 money 拦截读 `sel.storedEscrowFrozen`（运行时读，注册时机不敏感）。

## 2. save.js 恢复行（补丁 2，必须）

在 `twinSaveRestorePayload` 的 **②j（SIM V2 事件日志）块之后**加 ②k（与 ②b–②j 同款守卫）：

```js
  /* ②k 会员与私域域：game 克隆整体恢复（等级批次 / 积分台账 / 储值三段账）；
   * 恢复后由 memberRestore() 给 30 天读档宽限（不触发降级年检），并以
   * member 域为准回填 customers.members 展示（接管后 members 不再是数据源）。
   * 旧档没有 member 时保持懒种子值，首次访问从 customers.members 迁种子。 */
  if (g && g.member) {
    try { GAME.state.member = _saveClone(g.member); if (typeof memberRestore === 'function') memberRestore(); } catch (e) {}
  }
```

- 域名：`member`；恢复函数名：`memberRestore`。
- 保存侧不用改：`twinSaveBuildPayload` 是 GAME.state 全量克隆，member 域自动进档，`TWIN_SAVE_FORMAT` 保持 1、`twin_save_v1` 键不变。
- 注意恢复顺序：②k 须在 ②f（customers 域恢复）**之后**执行——memberRestore 的回填要盖在已恢复的 customers.members 之上。现行编号顺序（②f 在前、②k 在后）天然满足，不要调换。

## 3. customers.js 宽容垫数据来源（补丁 3，必须）

文件：`sandbox/customer/customers.js`，函数 `_custPad`。**公式一字不改**（含 `CUST_MEMBER_PAD_K = 0.5` 常量定义与注释，一律不动），只把 `share` 的数据来源换成 member 域派生：

原文：

```js
function _custPad(st, seg, delta) {
  if (delta >= 0) return delta;
  var share = (st.members && st.members.bySeg && typeof st.members.bySeg[seg] === 'number') ? st.members.bySeg[seg] : 0;
  return delta * (1 - share * CUST_MEMBER_PAD_K);
}
```

改后：

```js
function _custPad(st, seg, delta) {
  if (delta >= 0) return delta;
  /* 会员占比数据源已由 member 域接管（MEMBER 稿 §2.1 / §8.1）：优先读
   * GAME.sel.memberShare；member.js 未加载时回退接管前的 members.bySeg，
   * 开局种子同值，宽容垫数值接管前后不变。公式一字不改。 */
  var share = null;
  try { if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.memberShare === 'function') share = GAME.sel.memberShare(null, seg); } catch (e) { share = null; }
  if (typeof share !== 'number') share = (st.members && st.members.bySeg && typeof st.members.bySeg[seg] === 'number') ? st.members.bySeg[seg] : 0;
  return delta * (1 - share * CUST_MEMBER_PAD_K);
}
```

验收：接管前后 `_custPad(st, 'office', -10)` 均为 **-7.9**（自检已验）。

附带说明（不改代码）：customers.js 内 CRM 展示行（`st.members.total / stored`）与种子常量 `CUST_MEMBER_TOTAL / CUST_MEMBER_STORED / CUST_MEMBER_BY_SEG` 保留不动——member 域接管后由 `membSyncCustomers()` 在每次台账变动时回填 `customers.members` 展示形状，展示自动跟随真账；种子常量只在 member 域不存在时作迁入兜底同值。

## 4. finance 快照三行（补丁 4，必须）

文件：`sandbox/finance/accounting.js`，函数 `valFinalizeMonth()`。快照只读 member 台账期末余额，不重算、不改原始账目（finance 只读铁律）。在 `snap` 对象字面量里 `citLossCarryC: acc.citLossCarryC || 0,` 一行之后加四行（member.js 未加载时全为 null，报表按「缺失」披露）：

```js
    /* 会员三行（MEMBER 稿 §5.4，只读 member 台账期末数）：
     * 储值负债 / 积分负债 / 当月会员让利，另附接管前估算余额剩余一行。
     * memberConcessionMonth 在定格时点读到的是刚结束月份的让利累计
     * （跨月后首笔让利记账时才清零），与 snap.ym 同月。 */
    storedLiabC: (function () { try { return (GAME.sel && typeof GAME.sel.storedLiability === 'function') ? Math.round(GAME.sel.storedLiability() * 100) : null; } catch (e) { return null; } })(),
    pointsLiabC: (function () { try { return (GAME.sel && typeof GAME.sel.pointsLiability === 'function') ? Math.round(GAME.sel.pointsLiability() * 100) : null; } catch (e) { return null; } })(),
    memberConcessionC: (function () { try { return (GAME.sel && typeof GAME.sel.memberConcessionMonth === 'function') ? Math.round(GAME.sel.memberConcessionMonth() * 100) : null; } catch (e) { return null; } })(),
    storedSeedEstimatedC: (function () { try { var m = (GAME.sel && typeof GAME.sel.memberState === 'function') ? GAME.sel.memberState() : null; return (m && m.stored) ? Math.round((m.stored.seedEstimated || 0) * 100) : null; } catch (e) { return null; } })(),
```

报表 / 估值披露侧读这四行即可（估值披露段本身是三期范围，本轮只落数据行）。

## 5. money 存管冻结拦截（补丁 5，必须）

文件：`sandbox/store.js`，`GAME.mut.money.spend`。储值余额的 30% 是存管冻结（member.js `sel.storedEscrowFrozen()`），经营支出不得把现金花到冻结线以下；会员退卡退款本身是储值出账，放行。在 spend 的余额校验行之后插入：

原文锚点：

```js
      spend: function (amount, why, opts) {
        amount = Math.round(+amount || 0);
        if (amount <= 0) return false;
        if (state.money.cash < amount) return false;
```

插入（接在 `if (state.money.cash < amount) return false;` 之后、原 `var o = moneyOpts(why, opts);` 之前）：

```js
        /* 储值存管冻结拦截（MEMBER 稿 §5.3）：现金不得被经营支出花到
         * 储值存管冻结额以下；会员退卡退款（储值本身的出账）与带
         * escrowExempt 的合规出账放行。member.js 未加载时 frozen = 0，
         * 行为与现行一致。动用尝试被拦即视为挪用信号，记一条 feed。 */
        var frozen = 0;
        try { if (sel && typeof sel.storedEscrowFrozen === 'function') frozen = sel.storedEscrowFrozen() || 0; } catch (e) { frozen = 0; }
        var exempt = (typeof why === 'string' && why.indexOf('会员退卡退款') >= 0) || !!(opts && opts.escrowExempt);
        if (frozen > 0 && !exempt && state.money.cash - amount < frozen) {
          try { if (typeof feedAdd === 'function') feedAdd('会员储值', '有一笔支出要用会员储值的存管钱，已拦下'); } catch (e) {}
          try { if (GAME.mut && GAME.mut.credit && typeof GAME.mut.credit.record === 'function') GAME.mut.credit.record('公共', '预付资金风险', 'member', { level: '提示', note: '经营支出试图动用储值存管冻结额，已拦截' }); } catch (e) {}
          return false;
        }
```

注：`sel` 在 store.js 闭包内即 GAME.sel 本体，member.js 注册的 `storedEscrowFrozen` 拼入后可直接读到。member.js 自身的退款出账走 `GAME.mut.money.spend(…, '会员退卡退款')`，命中放行口径，不会被自拦。

## 6. 营销中心 CRM 入口挂靠（补丁 6，必须，两处）

归属：品牌营销中心（MEMBER 稿 §12 定案），深化现有「会员运营」页签，不新增中心、不新增页签体系。

### 6a. hq.js mods 项

品牌营销中心（`id:'mkt'`）的 `mods` 数组里，把现有「会员运营」项：

```js
{ t: '会员运营', rows: [['复购率（30 天）', '41%', ''], ['储值余额', '¥386 万', ''], ['流失预警会员', '2,140 人', 'mid']] }
```

改为带 `sp`（rows 保留作降级展示）：

```js
{ t: '会员运营', sp: 'member', rows: [['复购率（30 天）', '41%', ''], ['储值余额', '¥386 万', ''], ['流失预警会员', '2,140 人', 'mid']] }
```

### 6b. hq.js renderMod 分支

在 `renderMod` 里 `if (mod.sp === 'abtest') {` 分支**之前**加一支：

```js
  if (mod.sp === 'member') {
    if (typeof memberCenterHome === 'function') { memberCenterHome(el, d, mod); return; }
    el.innerHTML = '<h4>会员运营</h4><div style="font-size:12px;color:var(--mut);font-weight:700">会员账本还没就绪，稍后再看。</div>';
    return;
  }
```

- 渲染函数：`memberCenterHome(el, B, d)`（模块内：等级分布 / 储值与存管冻结 / 覆盖倍数 / 积分三本账 / 会员让利同屏，数据全读 member 域派生）。
- 顶栏 KPI「会员总数 124,380」与 mods 静态 rows 里的「储值余额 ¥386 万」是 hq.js 静态文案，接管后数值由 member 台账演化，静态文案与真账会逐渐脱节——集成期如要改读 `GAME.sel.memberTotal()` / `sel.storedLiability()` 现算，请在 hq.js KPI 组装处另行处理，本模块不代改。

## 7. build-twin 块条目（补丁 7）

文件：`ui-framework/prototype/scripts/build-twin.mjs` 的块表。member.js 排在 customers.js 之后（接管读其种子）、dish 块之前：

1. 把 customers 条目的 `end` 改为 member 的 start banner：

```js
  { file: 'sandbox/customer/customers.js', start: '/* ================= 七系统 · customer/customers.js（sandbox/customer/customers.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · member/member.js（sandbox/member/member.js 拼入，务必与源文件同步改） ================= */' },
```

2. 在其后新增一条：

```js
  { file: 'sandbox/member/member.js', start: '/* ================= 七系统 · member/member.js（sandbox/member/member.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · dish/dishes.js（sandbox/dish/dishes.js 拼入，务必与源文件同步改） ================= */' },
```

（dish 条目原 start banner 与上表 end 一致，不用改。）mobile 重提同理：member 块随 build-mobile 的同一块表带入，手机端入口同样是营销中心「会员运营」页签。

---

## 对齐登记（组长台账「四项对齐」）

- **第 3 条（平台独家 ↔ 会员价）**：以 MEMBER 口径为准绳——独家「自有渠道价格条款」约束对象 = 自有渠道公开促销；会员折扣价 / 会员专享价属**会员权益价**，不算公开促销、不受独家条款锁定。已落 member.js 文件头注释；PLATFORM 一期不做独家（三期），其 SPLICE 应与本条互相登记。
- **第 4 条（会员节日备货弹性 → 厨房参数表）**：**已由 KITCHEN 侧承接**——KITCHEN 参数区 `FEST_STOCK` 表（春节 家庭 +35% 提前 14 天 / 国庆 游客·家庭 +30% / 劳动节 游客 +25% / 中秋 家庭 +25% / 端午 家庭 +15% / 开学季 学生 +20% / 品牌日 5/4 全层 +30% 提前 21 天）与只读口 `GAME.sel.kitchenFestStock(nodeKey, seg)`。MEMBER 一期不做日历（二期），`member.calendar` 只建空结构预留，本侧不再重复落数。

## 已知口径注记（集成期留意，不是缺陷）

- **money 口整数元取整**：宿主 `GAME.mut.money.spend/earn` 对金额 `Math.round` 到整数元；member 台账内部按分（两位小数）记账。充值档位与退款本金在真实玩法里均为整元，现金式对账（现金中来自储值的净额 = 充值本金 − 退款本金）在整元动作下逐分成立；若日后出现角分级储值动作，现金侧会有 ≤¥0.5 的取整差，以 member 台账为准并在 finance 披露注明。
- **红线②的分母**：近 12 月营收在一期没有现成实账来源，member 域 `rev12mYuan` 初始为 null、此条不拦；集成期请在 finance 月度快照定格后回填 `GAME.mut.member.setRev12m(近12月营收)`，回填后即生效（自检以 setRev12m 注入验证拦截）。
- **覆盖倍数种子现实**：开局现金 ¥265,700 对储值 ¥3,860,000，覆盖倍数约 0.07 < 0.8——按稿 §5.5③，接管后新充值本就处于暂停状态，直到现金回上来或储值被消费掉；这是设计内的真实约束（CRM 页有明示），不是 bug。自检剧本以注资构造可充值前提。

## 拼完必做冒烟

1. 打开 twin.html 零 pageerror；营销中心 →「会员运营」页签打开，四块同屏（等级 / 储值 / 积分 / 让利），数字与种子一致（124,380 人 / 储值 ¥386 万 / 覆盖倍数示警）。
2. 控制台 `GAME.mut.member.storedCharge(500, 60)` 在现金充足时返回 ok、现金 +500、储值余额 +560；现金不足覆盖时返回 `code:'coverage'`。
3. `membReconcile()` 返回 `ok:true`。
4. 存档 → 读档后会员台账不丢，`GAME.state.customers.members` 以 member 域回填。

## v2.27 黑金新品优先试吃 + 试卖分层（2026-12-13，代码开发组交付）

> 范围：只改 `member/member.js`、`dish/dishes.js` 与两份 SPLICE 说明，
> 未碰 twin.html、未拼版。拼版时两文件全文同步即可，无新补丁点：
> 入口在会员运营页新卡「黑金新品优先试吃」与菜品页
> `dishPanelHTML()` 新卡「黑金试吃与新菜上市」（dish-ui.js 的
> 在研与试卖按钮未动，试吃/上市拍板走会员页与菜品面板新卡）。

- 新状态全挂已持久化对象：`GAME.state.member.dishTastings`
  （records 按 dishId 记试吃/反馈/分层试卖/上市首周账），旧档无
  此字段懒补齐 = 没试吃过；存档格式仍为 1，无 save.js 改动。
- 新接口（自注册）：`GAME.sel.memberDishTastings`、
  `GAME.mut.member.tastingPreview/tastingStart`、
  `GAME.mut.member.newDishDecidePreview/newDishDecide`
  （direct/presale/discount/rework/exclusive/drop）。
- 口径：试吃只从黑金客流分（45% × 黑金占比）、分层试卖只从金卡
  黑金客流分一周；反馈热烈上市首周 ×1.25 + 口碑、平平 ×0.8
  （降价上市 ×0.9、回炉改配方再试吃）；数值全在 MEMB_PARAMS
  `tasting* / presale* / launchBoost*`，dishes.js 只留同值兜底。
- 拼完冒烟：会员运营页见试吃卡；定型新菜开启试吃后门店菜单标
  「黑金试吃中」；试吃结完账出反馈；拍板上市后首周销量与口碑
  落账；`membReconcile()` 仍 ok。测试
  `tests/unit/v227-memberdish.test.js` 7 项。
