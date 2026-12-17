# 危机事件与公关战 · 拼接说明（CRISIS-SPLICE）

> 模块：`sandbox/crisis/crisis.js`（新文件，本轮已交付，不改任何现有文件）。
> 依据：`sandbox/CRISIS-DESIGN.md` 一期范围（§15 一期行）。
> 本模块已自带：crisis 域懒种子、日推进订阅（`GAME.on('time')` 按 `_day`
> 幂等自跑）、`GAME.sel.crisis*` / `GAME.mut.crisis.*` 注册、XRISK 条目
> 守卫直推（`crisisPushWarn` → XWARN）、四中心待处置渲染
> （`CRISIS.workbenchHTML / bindWorkbench`）、门店危机状态条
> （`CRISIS.storeBar / storeBarHTML`）、`crisisRestore()`。
> 集成组只需按下面 7 条补丁落宿主接线，逐条给锚点原文与插入代码。

## 补丁总览（共 11 条；P1–P7 为 v1.5 一期，已在 sandbox 落地；P8–P11 为 v2.2 入口线新增）

| # | 文件 | 内容 |
|---|---|---|
| P1 | store.js | `GAME.state` 加 `crisis: null` 占位 |
| P2 | save.js | `twinSaveRestorePayload` 加 ②k 危机域恢复行（调 `crisisRestore()`） |
| P3 | cross.js | XRISK 汇总计入危机条目 + crossRisk 列表的危机条目「处理」按钮改直达、不误删 |
| P4 | wb.js | 四中心（+质量安全/运营/人力）工作台顶部挂「待处置」条 |
| P5 | 门店详情渲染处 | 涉事店危机状态条 |
| P6 | sim.js | 停业整顿期间门店客流归零（读 `store.crisisClosedUntil`） |
| P7 | twin-repo/scripts/build-twin.mjs + twin.html | build-twin 块表新增 crisis 块 |
| P8 | cross.js | XRISK 危机条目点击直达处置详情（在风险面板内切详情，返回回列表） |
| P9 | twin.html 顶栏 | 危机醒目横条（最紧急一条 +「去处理」直达详情） |
| P10 | 门店详情渲染处 | 危机状态条加「去处理」按钮（v2.2：storeBarHTML 已带按钮，宿主只需绑定） |
| P11 | wb.js | 审计风控中心常驻「最近的风险与处置记录」总览（平时入口） |

---

## P1 · store.js 占位

锚点（`valuation: null,` 所在块尾，估值域注释之后、`};` 之前）：

```js
    /* 估值域：sandbox/finance/accounting.js 懒种子（finHistory/adjustments/paramSets/
     * reports/compTx/openingBS）；存档整体克隆 GAME.state 时自动进 twin_save_v1，
     * 恢复见 save.js ②i。 */
    valuation: null,
```

其后插入：

```js
    /* 危机域：sandbox/crisis/crisis.js 懒种子（active/omens/log/ counters）；
     * 存档整体克隆时自动进档，恢复见 save.js ②k。 */
    crisis: null,
```

不加也能跑（`crisisState()` 懒种子会直接挂 `GAME.state.crisis`），加占位
与各域保持一致、方便排查。

## P2 · save.js 恢复行（进行中危机按剩余天数恢复）

保存侧**不用改**：`buildSavePayload` 整体克隆 `GAME.state`，crisis 域
自动进 `twin_save_v1`，`TWIN_SAVE_FORMAT` 保持 1。
恢复侧在 `twinSaveRestorePayload` 的 ②i 估值域恢复块之后、②j 之前插入：

锚点原文：

```js
  if (g && g.valuation) {
    try { GAME.state.valuation = _saveClone(g.valuation); if (typeof valRestore === 'function') valRestore(); } catch (e) {}
  }
```

其后插入（编号顺延为 ②k，②j 的 SIM V2 块不动）：

```js
  /* ②k 危机域：game 克隆整体恢复（进行中危机/苗头池/大事记）；
   * 恢复后 crisisRestore() 给 7 天读档宽限（只出苗头），进行中危机的
   * 窗口按剩余天数恢复——截止日已过的只顺延到次日，不在恢复当天判到期
   * （CRISIS-SPLICE P2 确切代码）。旧档没有 crisis 时保持懒种子值，不凭空造危机。 */
  if (g && g.crisis) {
    try { GAME.state.crisis = _saveClone(g.crisis); if (typeof crisisRestore === 'function') crisisRestore(); } catch (e) {}
  }
```

## P3 · cross.js XRISK 挂载（苗头的唯一挂载点，稿 §4）

模块运行时已守卫直推：`crisisRaiseOmen` 会先 `seedCross()` 再把条目
push 进 `XWARN`（条目形状与现行 XWARN 完全同形，另加
`crisisOmenId / crisisCaseId / storeId` 三个直达字段），`crossRisk(B)`
的现行列表渲染会自动带出这些条目。本补丁只修两处现行行为：

**(a) 风险等级汇总计入危机**——锚点原文（`XRISK()` 尾行）：

```js
  return cats.map(c => ({ ...c, lv: Math.max(c.base, ...XWARN.filter(w => w.cat === c.cat).map(w => w.lv), 0) }));
```

不用改：危机条目已在 XWARN 里，`lv` 自动计入。本行仅作核对项，**勿重复加**。

**(b) 「处理」按钮不得把危机条目当普通预警删掉**——锚点原文
（`crossRisk(B)` 尾行）：

```js
  B.querySelectorAll('[data-wx]').forEach(b => b.addEventListener('click', () => { const w = XWARN[+b.dataset.wx]; XWARN.splice(+b.dataset.wx, 1); toastMsg('✔ 「' + w.name + '」已处理并归档，' + w.cat + '风险等级已下调。'); crossRisk(B); }));
```

替换为：

```js
  B.querySelectorAll('[data-wx]').forEach(b => b.addEventListener('click', () => { const w = XWARN[+b.dataset.wx]; if (w && (w.crisisOmenId || w.crisisCaseId)) { toastMsg('这条要在相关中心的工作台里处理：品牌营销 / 法务合规 / 客户服务 / 审计风控，或在门店详情里跟进。'); return; } XWARN.splice(+b.dataset.wx, 1); toastMsg('✔ 「' + w.name + '」已处理并归档，' + w.cat + '风险等级已下调。'); crossRisk(B); }));
```

苗头消解/成案后模块会把对应 XWARN 条目标 `resolved = true`；如需在
列表里区分，集成时可给 `w.resolved` 的条目加「已消解」pill（可选，不阻塞）。

## P4 · 四中心工作台待处置条目挂靠（稿 §6 / §12）

锚点：`wb.js` 的 `wbHome(el, B, d)` 尾行：

```js
  renderMod($('#modBody'), d, mod);
```

在该行**之前**插入（部门 id → 危机中心键映射：品牌营销 mkt→brand、
法务合规 law→legal、客户服务 cs→service、审计风控 aud→audit、
质量安全 qa→qa、运营 ops→ops、人力 hr→hr；预防动作分别落在 qa/ops/hr、
投诉清零落在 cs，未列部门不挂）：

```js
  var _crisisCenterByDept = { mkt: 'brand', law: 'legal', cs: 'service', aud: 'audit', qa: 'qa', ops: 'ops', hr: 'hr' };
  if (_crisisCenterByDept[d.id] && typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    var _cc = document.createElement('div');
    _cc.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>待处置</h4><div id="crisisBench"></div></div>';
    el.insertBefore(_cc, el.firstChild);
    var _bench = _cc.querySelector('#crisisBench');
    var _drawBench = function () { _bench.innerHTML = CRISIS.workbenchHTML(_crisisCenterByDept[d.id]); CRISIS.bindWorkbench(_bench, _drawBench); };
    _drawBench();
  }
```

说明：`CRISIS.workbenchHTML(center)` 只在该中心有可用动作时给条目
（苗头期只在 qa/ops/hr/cs 出现预防条）；按钮点击走
`GAME.mut.crisis.act`，扣款/达标/止升全在模块内结算，宿主不另算。
文案已按稿 §12 自查：只写哪家店出了什么事、还剩几天、动作多少钱。

## P5 · 门店详情危机状态条（稿 §12）

在门店详情的渲染函数里（健康/口碑同列处）插入一行守卫调用：

```js
  if (typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    /* 危机状态条：涉事中 / 有苗头 / 需留意三态，无事时返回空串 */
    html += CRISIS.storeBarHTML(store.id);
  }
```

纯数据口：`GAME.sel.crisisStoreBar(storeId)` →
`{ active, omen, text, closedUntil?, caseId?/omenId? }`，门店列表的
风险标记可读 `GAME.sel.crisisStoreRisk(storeId).level`（'高'/'中'/'低'）。

## P6 · sim.js 停业整顿客流归零（稿 §9 既有通道，不新增系数）

危机处置的停业整顿/封店只在门店对象上写 `store.crisisClosedUntil`
（绝对游戏日）。在 `SIM.expectedTraffic` 计算结果返回前加一道守卫：

```js
  /* 停业整顿/封店期间客流为零（门店既有停业口径）：crisisClosedUntil 由
   * sandbox/crisis/crisis.js 的停业整顿/封店动作写，未加载危机模块时字段不存在、恒不触发 */
  if (store && typeof store.crisisClosedUntil === 'number' && day <= store.crisisClosedUntil) return 0;
```

放在函数入口处（读 `f`/缓存之前）即可；`settleDay` 共用
`expectedTraffic` 时自动同口径。复业后如需落「停业整顿后复业」的
口碑行，由宿主在复业动作处调
`GAME.mut.customers.addImpulse(storeId, null, null, null, 'reopen')`
（值与 CUSTOMER §4.4 既有行同值，危机模块不重复落账，防双算）。

## P7 · build-twin 块条目

`twin-repo/scripts/build-twin.mjs` 的块表在估值报告块之后新增一条；
同时在 twin.html 的估值报告块之后、地图配送网络块之前，先手工放入
一对空块界（含起始注释行，内容由 build 同步）：

块表新增条目：

```js
  { file: 'sandbox/crisis/crisis.js', start: '/* ================= 七系统 · crisis/crisis.js（sandbox/crisis/crisis.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 地图配送网络（sandbox/delivery-map.js 拼入，务必与源文件同步改） ================= */' },
```

并把原估值报告块条目的 `end` 改为 crisis 块的起始注释行：

```js
  { file: 'sandbox/finance/valuation-report.js', start: '/* ================= 七系统 · finance/valuation-report.js（sandbox/finance/valuation-report.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · crisis/crisis.js（sandbox/crisis/crisis.js 拼入，务必与源文件同步改） ================= */' },
```

拼接时**连同文件顶部参数区一起带上**（`CRISIS_PARAMS / CRISIS_ACTIONS`
全在文件头，只拼函数会丢常量——game-dev/AGENTS.md 拼接教训）。
手机端 build-mobile 同理加同一块（模块对触控无特殊要求，工作台条目
复用 P4 的挂法）。

---

## P8 · cross.js XRISK 危机条目点击直达处置详情（v2.2 入口线）

P3(b) 的处理是 toast 提示玩家去相关中心，**不直达**。本补丁把同一锚点
（`crossRisk(B)` 尾行 `data-wx` 处理器，P3(b) 替换后版本）再升级一版：
危机条目点击后在风险面板内直接切到处置详情（`CRISIS.detailHTML`），
详情内动作按钮走 `crisisAct`，返回按钮回到风险列表；非危机条目行为不变；
CRISIS 未加载时回退到 P3(b) 的 toast。

锚点原文（P3(b) 替换后）：

```js
  B.querySelectorAll('[data-wx]').forEach(b => b.addEventListener('click', () => { const w = XWARN[+b.dataset.wx]; if (w && (w.crisisOmenId || w.crisisCaseId)) { toastMsg('这条要在相关中心的工作台里处理：品牌营销 / 法务合规 / 客户服务 / 审计风控，或在门店详情里跟进。'); return; } XWARN.splice(+b.dataset.wx, 1); toastMsg('✔ 「' + w.name + '」已处理并归档，' + w.cat + '风险等级已下调。'); crossRisk(B); }));
```

替换为：

```js
  B.querySelectorAll('[data-wx]').forEach(b => b.addEventListener('click', () => { const w = XWARN[+b.dataset.wx]; if (w && (w.crisisOmenId || w.crisisCaseId)) { if (typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) { const _id = w.crisisCaseId || w.crisisOmenId; B.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>危机处置</h4><div id="crisisDetail"></div></div>'; const _d = B.querySelector('#crisisDetail'); const _draw = () => { _d.innerHTML = CRISIS.detailHTML(_id); CRISIS.bindDetail(_d, _draw, () => crossRisk(B)); }; _draw(); } else { toastMsg('这条要在相关中心的工作台里处理：品牌营销 / 法务合规 / 客户服务 / 审计风控，或在门店详情里跟进。'); } return; } XWARN.splice(+b.dataset.wx, 1); toastMsg('✔ 「' + w.name + '」已处理并归档，' + w.cat + '风险等级已下调。'); crossRisk(B); }));
```

## P9 · twin.html 顶栏醒目横条（v2.2 入口线）

`sandbox/` 内没有顶栏渲染代码（hq.js / wb.js / store.js 均无顶栏函数），
顶栏在 twin.html 内。集成组在顶栏提醒区（事件流上方或顶栏右侧状态区，
按 twin.html 现状定锚点）插入一个容器并挂下面这段；无危机时
`CRISIS.topAlertHTML()` 返回空串，横条自动不出现，不占地方：

```js
  /* 危机醒目横条（v2.2 P9）：最紧急的一条危机/苗头 +「去处理」直达详情。
   * 随顶栏重绘调用 _drawAlert() 刷新；点击「去处理」后横条位置切为详情，
   * 返回按钮回到横条（bindDetail 的 onBack 缺省即 rerender）。 */
  if (typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    var _ca = document.createElement('div');
    _ca.id = 'crisisTopAlert';
    var _drawAlert = function () { if (_ca.querySelector('[data-crisis-back]')) return; _ca.innerHTML = CRISIS.topAlertHTML(); CRISIS.bindDetail(_ca, _drawAlert); };
    _drawAlert();
    /* 挂到顶栏提醒区：把 _ca append 到顶栏内容器（锚点由集成组按 twin.html 现状定） */
    document.querySelector('#topAlertSlot').appendChild(_ca);
  }
```

注意：`#topAlertSlot` 是占位写法，twin.html 里没有这个 id——集成组按
顶栏实际结构改成真正的挂载点（顶栏内容器或其提醒区），只改最后一行，
其余不动。

注意（v2.3 修复）：`GAME 'time'` 每游戏分钟都触发，`_drawAlert` 若无条件重绘，
会在 1 秒内把点开的详情冲回横条——`[data-crisis-back]` 守卫让详情打开期间跳过
定时重绘，点「返回」时 onBack 调 `_drawAlert` 恢复横条。

## P10 · 门店详情危机状态条加「去处理」按钮（v2.2 入口线）

v2.2 的 `CRISIS.storeBarHTML(storeId)` 已在状态条末尾带上「去处理」按钮
（`data-crisis-detail`，有进行中危机/苗头时才出现），宿主只需在门店
详情渲染处插入状态条并绑一次 `crisisBindDetail`：

锚点（sandbox 参照：`suite.js` 的 `storeDetail(B, s)`，`B.innerHTML = ...`
赋值行之后、`B.querySelectorAll('[data-a]')` 行之前；**suite.js 是归档
快照，线上 twin.html 的 storeDetail 由集成组按同一位置移植——店头
信息卡与近 14 天营收 grid2 之间**）：

```js
  if (typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    /* 危机状态条：涉事中 / 有苗头 / 需留意三态，无事时返回空串；条内「去处理」直达详情 */
    var _bar = CRISIS.storeBarHTML(s.id);
    if (_bar) { var _g = B.querySelector('.grid2'); if (_g) _g.insertAdjacentHTML('beforebegin', _bar); else B.insertAdjacentHTML('beforeend', _bar); }
    CRISIS.bindDetail(B, function () { renderSection('stores', '单店详情', s); });
  }
```

`bindDetail` 的 rerender 在这里是重绘整页门店详情（详情内做完一个动作后
刷新）；返回按钮同样回到整页（onBack 缺省即 rerender）。

## P11 · 审计风控中心常驻总览（v2.2 平时入口）

把下面这段插在 P4 插入块**之前**（两段都用 `el.insertBefore(..., el.firstChild)`，
代码顺序上总览先插、待处置后插，最终待处置在上、总览在下）：

```js
  /* v2.2 P11 平时入口：审计风控中心常驻「最近的风险与处置记录」总览
   * （进行中 / 苗头 / 最近结案；无事时给最近大事记与风险店提示，不留白） */
  if (d.id === 'aud' && typeof CRISIS !== 'undefined' && typeof CRISIS_READY !== 'undefined' && CRISIS_READY) {
    var _co = document.createElement('div');
    _co.innerHTML = '<div class="miniCard glass" style="margin-bottom:12px"><h4>最近的风险与处置记录</h4><div id="crisisOverview"></div></div>';
    el.insertBefore(_co, el.firstChild);
    var _ov = _co.querySelector('#crisisOverview');
    var _drawOv = function () { _ov.innerHTML = CRISIS.overviewHTML(); CRISIS.bindDetail(_ov, _drawOv); };
    _drawOv();
  }
```

总览内的「去处理 / 看看结果」按钮走同一 `crisisBindDetail`，在总览容器
内切详情、返回回总览。

---

## 冒烟方法

拼接后打开 twin，控制台依次执行：

```js
CRISIS_READY                                  // → true
GAME.sel.crisisOmenCount()                    // → 0（新档）
GAME.mut.stores.setHealth(GAME.sel.storeList()[0].id, 40)
GAME.mut.time.advanceDays(1)                  // 苗头亮起（保护期外）/ 保护期内同样只亮苗头
GAME.sel.crisisXriskEntries()                 // 苗头条目（形状同 XWARN）
GAME.mut.crisis.raiseOmen('劳资', { storeId: GAME.sel.storeList()[0].id, sub: '欠薪传闻' })
CRISIS.workbenchHTML('service')               // 客服中心待处置条目 HTML
```

或不拼接、单独跑自检（已随模块交付，全过）：
`node sandbox/tests/unit/v15-crisis.selfcheck.mjs`（34 项）。

v2.2 入口线冒烟（控制台依次执行，须先按 P8–P11 挂好宿主接线才有界面；
模块自带渲染函数不依赖挂接）：

```js
var _om = GAME.mut.crisis.raiseOmen('食安', { storeId: 1, sub: '后厨卫生被拍' })
CRISIS.detailHTML(_om.id)                     // → 苗头全貌：还剩几天 + 预防动作按钮
CRISIS.topAlert()                             // → { kind: 'omen', urgent: false, ... }
CRISIS.overviewHTML()                         // → 苗头卡片 +「去处理」按钮
var _cx = GAME.mut.crisis.openCase(_om.id)    // → L2（须在 244 天之后，否则保护期拦住成案）
GAME.mut.crisis.act(_cx.id, 'investigation')  // → 立项调查
GAME.mut.time.advanceDays(2)                  // → 结论出（log 有「查清楚了」）
GAME.mut.crisis.act(_cx.id, 'holdAccountable')// → 追责成功，该店 30 天同类信号减半
CRISIS.detailHTML(_cx.id)                     // → 已做清单 +「还差」+ 追责按钮已消失（只追一次）
GAME.sel.crisisOutcome(_cx.id)                // → 进行中也能看（花到现在的钱与冲击）；结案后定格 { fine, spent, impulse{四层}, worstSeg }
```

Vitest：`npx vitest run tests/unit/v22-crisis-entry.test.js`（10 项，追责线 /
详情入口 / 顶栏提示 / 结案小结分层对账 / 总览 / 老档兼容）。

## 已知遗留（集成/二期知晓，不阻塞一期拼接）

1. **QA 巡检不合格倍率未接数据源**：现行 QA 没有可守卫读取的「某店近
   30 天巡检不合格」读口，模块留 `GAME.sel.qaRecentFail(storeId)` 守卫
   口，未提供时恒 false（倍率 ×2 不生效）；数据源出现后宿主提供该
   sel 即可，不用改危机模块。
2. **过期批次倍率同理**：留 `GAME.sel.kitchenExpiredCount(storeId)`
   守卫口（KITCHEN 模块提供后自动生效 ×3）；批次引用只经
   `omen/case.sourceRef` 存批次 id，模块不自造批次。
3. **劳资信号口径**：门店员工未建个体档案，`computeIntent` 占比按
   全员（总部花名册）现算、苗头锚风险最高的一家店；门店员工个体化
   （SIM V2 阶段 3）落地后改按店现算，只动 `crisisLaborRatio`。
4. **声明与事实矛盾的反噬**（稿 §6.1：声明与审计结论打架热度 +20）
   一期未结算，动作表已留 statement/investigation 两项，二期在
   调查结论产出点补判定。v2.2 追责线已让调查产出结论（`findingReady`），
   判定点已具备，只差一条规则：结论为真有问题时、此前已发声明的反噬
   结算，仍待二期。
5. **credit.record 落账、股价冲击、抹黑反制**：二期范围，一期只留
   接口位（`counterClaim` 桩恒 false；罚款只走 money；处罚公示不落
   信用账），集成时勿在一期验收里要求这三项有数。

## v2.2 入口线已落地（本轮，不改共享文件）

- 追责线：调查 2 天出结论（`finding` 种子预定，与 `testResult` 同机制），
  结论出后解锁 `holdAccountable`（按结论定做法：撤换店长 / 追责供应商 /
  追究客服责任 / 补发追责等），只追一次；追责后该店同类信号 30 天权重
  减半（`store.crisisPreventUntil/Kind`），红线事实（health<50 必亮、
  投诉攒够必亮）不受影响。达标线未动（一期验收口径不变）。
- 统一处置详情入口：`CRISIS.detailHTML(targetId)`（苗头/进行中/已结案
  三态全貌：还剩几天、已做清单、还差什么、已花多少钱、结案小结），
  `CRISIS.bindDetail` 绑定；工作台「待处置」条（P4 容器内切详情）、
  门店状态条（P10）、XRISK 条目（P8）、顶栏横条（P9）均可一点直达。
- 平时入口：`CRISIS.overviewHTML()`（审计风控工作台常驻，P11），无事
  时给最近大事记与风险店提示。
- 结案小结：`GAME.sel.crisisOutcome(caseId)` / `CRISIS.outcomeHTML`，
  罚款 + 处置花费 + 分客层口碑冲击（宽容垫后实际落账值，与 customers
  pending 逐条对账，`impulseActualBy` 记录，老档回退读矩阵原值）。
- 存档：`TWIN_SAVE_FORMAT` 仍为 1；v2.1 老档 case 缺追责字段时
  `crisisState()` 按缺省补齐（结论按 id 种子现算，调查已立项的按
  `levelDay` 补立项日），`crisisRestore()` 宽限照旧。
- 测试：`tests/unit/v22-crisis-entry.test.js`（10 项，全过）；v15 深测
  8 项与自检 34 项回归全过。
