# 加盟体系 · 拼接说明（FRANCHISE-SPLICE）

> 模块：`sandbox/franchise/franchise.js`（新文件，本轮已交付，不改任何现有文件）。
> 依据：`sandbox/FRANCHISE-DESIGN.md` 一期范围（§17 一期行）。
> 本说明共 **7 条补丁**，集成组统一串行落。franchise.js 本身已自带：懒种子、
> 日推进订阅（`GAME.on('time')`，月结在 dayTick 内按月份变化触发）、
> `GAME.sel.franchise*` / `GAME.mut.franchise.*` 自注册、战略数据中心「加盟事业」
> 渲染函数 `franchiseCenterHome(el, B, d)`——这些不用再接一遍。
> 注意：twin.html 是多源拼接文件，下列改动要同步进 twin.html 对应副本（或走
> `ui-framework/prototype/scripts/build-twin.mjs` 重拼），只改 sandbox 源文件不生效。

## 补丁 1 · build-twin 块条目（必须）

`ui-framework/prototype/scripts/build-twin.mjs` 的块表在 finance 末块之后新增一块
（连同文件顶部参数区一起拼，只拼函数会丢 `FR_PARAMS`，按 game-dev/AGENTS.md 拼接教训）：

```js
{ file: 'sandbox/franchise/franchise.js', start: '/* ================= v1.5 · franchise/franchise.js（sandbox/franchise/franchise.js 拼入，务必与源文件同步改） ================= */', end: '/* === 下一块起点标记（集成组按实际相邻块填写） === */' },
```

- 加载顺序不敏感（模块内跨模块引用全走 typeof 守卫）；建议排在
  `customer/customers.js`、`competition/rivals.js` 之后、`save.js` 之前。
- 手机端 mobile 重提同理带上本文件（PC↔手机共用核心口径）。

## 补丁 2 · store.js 占位（必须，一行）

`GAME.state` 里估值域注释块之后（`valuation: null,` 一行后）加：

```js
    /* 加盟域：sandbox/franchise/franchise.js 懒种子（quota/candidates/partners/
     * stores/ledger/disputes/deposits）；存档整体克隆时自动进 twin_save_v1，
     * 恢复见 save.js ②k。 */
    franchise: null,
```

不加也能跑（`franchiseState()` 会直接把域挂到 `GAME.state.franchise`），加占位与
配送/信用等域保持一致、方便排查。

## 补丁 3 · save.js 恢复行 ②k（必须）

保存侧**不用改**：`buildSavePayload` 整体克隆 `GAME.state`，`franchise` 域自动进
`twin_save_v1`，`TWIN_SAVE_FORMAT` 保持 1。恢复侧在 `twinSaveRestorePayload` 的
②j SIM V2 恢复块之后、③ 企业 7 域之前加一段同款：

```js
  /* ②k 加盟域：game 克隆整体恢复（期次/候选/合同/加盟店/流水索引/保证金专户）；
   * 恢复后 franchiseRestore() 补齐缺字段并跑门槛复核：信用/口碑不达标只暂停
   * 招商、不动存量店（FRANCHISE-DESIGN §15）。旧档没有 franchise 时保持懒种子
   * 值（enabled:false 空壳），绝不凭空造加盟店。 */
  if (g && g.franchise) {
    try { GAME.state.franchise = _saveClone(g.franchise); if (typeof franchiseRestore === 'function') franchiseRestore(); } catch (e) {}
  }
```

## 补丁 4 · sim.js `SIM.expectedTraffic` 注入口（必须，最关键，§10）

锚点：sim.js `SIM.expectedTraffic = function (store, day, f) {` 内的三系数子缓存块。
现状原文（节录）：

```js
  if (f._expFDay !== day || f._expFVer !== _fver || f._expFMenuVer !== _menuVerNow) {
    /* 竞争系数：日内恒定（只在日推进时重算），纯函数调用 */
    f._expCompV = (typeof RIVALS !== 'undefined' && typeof RIVALS_READY !== 'undefined' && RIVALS_READY)
      ? RIVALS.trafficFactor(store, day) : 1;
```

改为（竞争压力先取**未钳制**连乘积，与 franchisePressure 连乘后共享同一下限 0.72；
价格弹性不参与下限合并、仍在合并之后单独乘）：

```js
  if (f._expFDay !== day || f._expFVer !== _fver || f._expFMenuVer !== _menuVerNow) {
    /* 竞争压力（未钳制连乘积）：由 rivalPressureParts 逐来源现算，
     * 与加盟分流 franchisePressure 连乘后共享下限 0.72（FRANCHISE §10），
     * 不再各享一个下限叠到 0.52。RIVALS 未就绪时 raw=1、行为与旧版一致。 */
    var _rivalRaw = 1;
    if (typeof RIVALS !== 'undefined' && typeof RIVALS_READY !== 'undefined' && RIVALS_READY
        && typeof rivalPressureParts === 'function') {
      var _parts = rivalPressureParts(store, day);
      for (var _pi = 0; _pi < _parts.length; _pi++) _rivalRaw *= _parts[_pi].factor;
    }
    var _priceF = (typeof RIVALS !== 'undefined' && typeof RIVALS_READY !== 'undefined' && RIVALS_READY)
      ? RIVALS.priceTrafficFactor(store) : 1;
    f._expCompV = (typeof FRANCHISE !== 'undefined' && typeof FRANCHISE_READY !== 'undefined' && FRANCHISE_READY)
      ? franchiseCombinedFactor(store, _rivalRaw) * _priceF
      : Math.max(0.72, _rivalRaw) * _priceF;
    f._expFDay = day; f._expFVer = _fver; f._expFMenuVer = _menuVerNow;
  }
```

要点：
- 后续 `const comp = f._expCompV, repF = ..., menuF = ...` 与
  `v = seats * 4.5 * SIM.trafficFactor(...) * comp * repF * menuF` 一行**不动**。
- `franchiseCombinedFactor(store, rivalRaw)` = `max(0.72, rivalRaw × franchisePressure(store))`
  （模块已实现，`GAME.sel.franchiseCombinedFactor` 同一函数）。
- franchisePressure 本身**不带下限**：同商圈单家 0.94、督导期（首 90 天）0.92 连乘。
- 未开放加盟时 franchisePressure 恒 1，合并结果与现行 rival 口径一致（存量零漂移）。
- **双压对账验法**（§17 一期验收②）：构造同商圈 1 家督导期加盟店（franchisePressure=0.92）
  + 对手压力 raw=0.75 的直营店，跑 7 日：期望客流系数应为 0.72（连乘 0.69 被共享下限钳住），
  与该店营收差对照纯 rival 口径（0.75）在 ±3% 容差外可分辨；再验 raw=0.95 时系数 0.874 不钳。
  模块级数值已在 `v15-franchise.selfcheck.mjs` §6 验过，集成后在 sim 层复跑一遍。

## 补丁 5 · 地图第三标记（必须，§14）

数据口已在模块内：`GAME.sel.franchiseMapMarkers()` 返回
`[{ id, kind:'franchise', name, city, zone, partnerName, openDay, lastScore, state, shape:'diamond', stroke:'#C9A227', fill:'#2E6FB7' }]`。

落点：地图门店标记渲染处（与直营金色圆点、对手品牌色圆点同一渲染循环旁路新增一层，
集成组按 twin.html 现行标记实现对位；sandbox 侧锚点在地图标记构建函数——把
franchise 标记并入同一 markers 数组，`kind` 区分）：

```js
  /* 加盟店第三标记：菱形、金边蓝心（FRANCHISE §14）；停业整顿中的店置灰（state!=='营业中' 时 fill 改 #666） */
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.franchiseMapMarkers === 'function') {
    GAME.sel.franchiseMapMarkers().forEach(function (m) { markers.push(m); });
  }
```

- 点开小卡字段：店名、加盟商（partnerName）、开业日（openDay→fmtDate）、最近巡店分（lastScore，null 显示「还没巡过店」）。
- 标记坐标：加盟店 zone 对应商圈坐标沿用门店图钉的商圈锚点口径（cityreal/geobase 校准表），模块不自带坐标。

## 补丁 6 · 总部三中心入口挂靠（必须，hq.js）

照 credit 入口先例（hq.js `renderMod` 的 sp 分支 + 对应中心 `mods` 数组各加一项）：

1. **战略数据中心**（`id:'str'`）mods 末尾加 `{ t: '加盟事业', sp: 'franchise' }`，renderMod 加一支：

```js
  if (mod.sp === 'franchise') {
    if (typeof franchiseCenterHome === 'function') { franchiseCenterHome(el, null, d); return; }
    el.innerHTML = '<h4>加盟事业</h4><div style="font-size:12px;color:var(--mut);font-weight:700">加盟这摊事还没就绪，稍后再看。</div>';
    return;
  }
```

2. **质量安全中心**（`id:'qa'` 口径以 hq.js 现行 id 为准）mods 加 `{ t: '加盟店巡店', sp: 'franchiseInspect' }`，
   renderMod 加一支：渲染数据读 `franchiseState().stores`（店名/最近巡店分/均分/处置），
   处置按钮调 `GAME.mut.franchise.inspect(storeId)`；一期只有整改/罚款两档，
   停业整顿按钮不出现（二期随否决权接入）。
3. **法务合规中心**（`id:'law'`）mods 加 `{ t: '特许合同与备案', sp: 'franchiseLegal' }`，
   renderMod 加一支：备案状态读 `franchiseState().filed/filedDay`，合同台账读
   `partners`（合同号/加盟商/签约日/合同期），保证金台账读 `deposits` 专户余额，
   纠纷清单读 `disputes`（一期恒空，空态文案写「眼下没有加盟纠纷」）。

## 补丁 7 · appr 立项审批链说明（登记，不改 appr.js）

一期立项**不新增审批类型**：`franchiseOpen()` 先 `seedAppr()`（守卫），再走现行
`newAppr('重大投资', '战略数据中心', '战略部', 0, '开放加盟立项', …)`——
`apprLevels('重大投资', …)` 自动给出 部门总监 → 财务总监 → CEO → 董事会 链
（重大投资加董事会一档），金额 0 不占预算（`holdBudget` 对 0 金额自然跳过）。
模块在 dayTick 内 `frPollApproval` 轮询该单状态：已批准/已执行/已付款 → 当日
`enabled=true` 并起算 15 天备案期；已驳回 → 立项作废可重提。
§3「法务合规复核备案材料」映射为备案期内的法务动作（备案完成由 dayTick 按
openDay+15 自动落 `filed=true`），不另设审批单。若集成期要把三级链显性化，
可选在 appr.js `APPR_TYPES` 加 `{ type: '开放加盟', dept: '战略数据中心', exec: '开放招商', money: false }`
并把 franchise.js 的 `newAppr('重大投资', …)` 改为 `newAppr('开放加盟', …)`——
二选一，默认走现行链不改 appr.js。

---

## 集成期联调清单（已知衔接）

- **KITCHEN 覆盖真口**：一期门槛读 `GAME.sel.kitchenCoverage(x)`——模块按
  「先按城市名直查、再逐家该城直营店按 storeId 查，任一命中即覆盖」双路适配
  KITCHEN 稿 §2.3 的逐店签名（`kitchenCoverage(storeId)` 返回主供厨房或 null）；
  KITCHEN 上线后联调确认城市名直查一路的返回值口径，无厨房时必须返回 null/假值。
  另 KITCHEN 稿 §8.4 的加盟预留只读口在该稿写作 `GAME.sel.franchiseHeadroom`（厨房侧），
  与本模块 `GAME.sel.franchise*` 前缀同名不同物，集成时勿混。
- **finance 快照三行**（加盟费/特许权使用费/供货收入）：一期未落，属三期口径（§12.3/§17）；
  月结金额已全走 money 总账（why 分别为「加盟费收入」「特许权使用费收入」「供货收入」），
  快照层后续按 why/acct 归集即可，不需要本模块改账。
- **供货款批次级汇总**：一期按聚合口径估算（estRev × `FR_PARAMS.supplyRatio`），
  ledger 索引 ref 已标明「聚合口径估算（批次汇总随后）」；KITCHEN 三期批次台账就绪后替换此口。
