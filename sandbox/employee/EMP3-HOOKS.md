# EMP3 接线钩子（SIM V2 阶段 3 · twin v2.0）

> 状态：**已落钩子**（2026-12-11，性能组完工后统一落）。
> 依据：`SIMV2-STAGE3-SPEC.md` §1.2 / §2.3 / §2.5 / §4 / §7.2。
> 行号基准：落钩子时的最新文件（性能组改动已在内：`sim.js` 1908 行，
> `delivery.js` 826 行，`customer/cust2.js` 908 行；`disbursePayroll`
> 欠薪快路径与 cust2 幂等键前移、效用按客层缓存均未动）。
>
> 约定（全部钩子共用）：
> - 每个接线点都用 `typeof EMP3_READY !== 'undefined' && EMP3_READY &&
>   typeof emp3Xxx === 'function'` 守卫包住，`try/catch` 兜底；emp3 未加载时
>   行为与落钩子前一字不差（`cookMin` 回退 8、deptTick 回退全量扫描）。
> - 模拟内禁 `Math.random` / `Date.now()`；钩子只调 emp3.js 的确定性函数。
> - 顾客对象是对象池复用：新增字段必须进 `_custNew` 的字面量（两处分支），
>   不在推进循环里运行时加属性（SPEC §10 坑 ⑨）。
> - 逐单事件零新增（SPEC §0 裁决 1）：接单/制作信息写进已有 `cust.order` /
>   `cust.pay` 的 `payload`，不新增事件种。
> - `SIM._evB` 返回的事件对象与 Tier B 缓冲是同一引用（`ledger.js`
>   `recordTierB` 直接 `buf.push(entry)`，不克隆），故下单时存住 `cust.order`
>   事件引用、派单时原地扩 `payload` 是安全的；`EVLOG.record`（Tier A）会
>   克隆 payload，Tier A 事件不走这条路。

## A. `sim.js`（1908 行）

### H1 — 顾客对象池：补 emp3 字段（`SIM._custNew`，:70–81）

原代码（复用分支）：
```js
    c.state = 'queued'; c.t = 0; c.delivery = false; c.ticket = SIM.AVG_TICKET;
    c.seg = 'office'; c.channel = 'dine'; c.storeId = null; c.rivalId = null;
    c.patienceMin = 10; c.waitMin = 0; c.arriveMin = 0; c.causeSeq = 0; c.cookMin = 8; c.dishId = null; c.seq = 0;
```
改后（复用分支，逐字段重置）：
```js
    c.state = 'queued'; c.t = 0; c.delivery = false; c.ticket = SIM.AVG_TICKET;
    c.seg = 'office'; c.channel = 'dine'; c.storeId = null; c.rivalId = null;
    c.patienceMin = 10; c.waitMin = 0; c.arriveMin = 0; c.causeSeq = 0; c.cookMin = 8; c.dishId = null; c.seq = 0;
    c._emp3OrderAbs = null; c._emp3ChefId = null; c._emp3CookMin = null; c._emp3AssignAbs = null;
    c._emp3QueueWaitMin = 0; c._emp3Reassigned = false; c._emp3ServerId = null; c._emp3FulfilMin = null;
    c._emp3ServeMin = null; c._orderEv = null;
```
原代码（新建分支）：
```js
  return { id: 0, state: 'queued', t: 0, delivery: false, ticket: SIM.AVG_TICKET, seg: 'office', channel: 'dine', storeId: null, rivalId: null, patienceMin: 10, waitMin: 0, arriveMin: 0, causeSeq: 0, cookMin: 8, dishId: null, seq: 0 };
```
改后（新建分支，字面量末尾追加）：
```js
  return { id: 0, state: 'queued', t: 0, delivery: false, ticket: SIM.AVG_TICKET, seg: 'office', channel: 'dine', storeId: null, rivalId: null, patienceMin: 10, waitMin: 0, arriveMin: 0, causeSeq: 0, cookMin: 8, dishId: null, seq: 0, _emp3OrderAbs: null, _emp3ChefId: null, _emp3CookMin: null, _emp3AssignAbs: null, _emp3QueueWaitMin: 0, _emp3Reassigned: false, _emp3ServerId: null, _emp3FulfilMin: null, _emp3ServeMin: null, _orderEv: null };
```
说明：`c.cookMin = 8` 保留（未就绪回退值与旧字段）；`_emp3OrderAbs` 初值取
`null`（不用 0）——`emp3AssignCook` 用 `typeof === 'number'` 判是否已下单，
0 会被误当成已下单的绝对分钟。`_orderEv` 存 `cust.order` 事件引用（H6/H7 设、
H8 消费后置空）。

### H2 — `SIM.setSeed`（:55–63）：清 emp3 RNG 流

原代码：
```js
  /* 阶段 2：顾客专用流按切片重取种子，重置即清切片缓存（cust2ResetRng） */
  if (typeof cust2ResetRng === 'function') { try { cust2ResetRng(); } catch (e) {} }
  return SIM.seed;
```
改后（在 `return` 前追加）：
```js
  /* 阶段 2：顾客专用流按切片重取种子，重置即清切片缓存（cust2ResetRng） */
  if (typeof cust2ResetRng === 'function') { try { cust2ResetRng(); } catch (e) {} }
  /* 阶段 3：员工流按 (SIM.seed, storeId, seq) 重派生，无持久流状态要清（emp3ResetRng 为空实现，留调用点，SPEC §2.6） */
  if (typeof emp3ResetRng === 'function') { try { emp3ResetRng(); } catch (e) {} }
  return SIM.seed;
```

### H3 — `SIM.reset`（:1413–1427）：清 emp3 运行时缓冲

原代码：
```js
  if (typeof cust2ResetRuntime === 'function') { try { cust2ResetRuntime(); } catch (e) {} }
};
```
改后：
```js
  if (typeof cust2ResetRuntime === 'function') { try { cust2ResetRuntime(); } catch (e) {} }
  /* 阶段 3：清 sim2.emp3 进行中计划与升级队列（引用不重新赋值，SPEC §7.2 A） */
  if (typeof emp3ResetRuntime === 'function') { try { emp3ResetRuntime(); } catch (e) {} }
};
```

### H4 — `lose()`（`_custTick` 内，:1555–1560）：等待流失记入 emp3

原代码：
```js
  const lose = (c, reason) => {
    if (typeof _cust2NoteLost === 'function') { try { _cust2NoteLost(day, store.id, c.seg, reason, hour); } catch (e) {} }
    f.lost++;
```
改后（`_cust2NoteLost` 行后插一行）：
```js
  const lose = (c, reason) => {
    if (typeof _cust2NoteLost === 'function') { try { _cust2NoteLost(day, store.id, c.seg, reason, hour); } catch (e) {} }
    /* 阶段 3：lostByWait（emp3NoteLost 内只计 queue_full / wait_timeout，SPEC §2.1） */
    if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3NoteLost === 'function') { try { emp3NoteLost(store.id, reason); } catch (e) {} }
    f.lost++;
```

### H5 — 队满分支（`_custTick` 到店，:1573–1574）：同上

原代码：
```js
          if (typeof _cust2NoteLost === 'function') { try { _cust2NoteLost(day, store.id, d.seg, 'queue_full', hour); } catch (e) {} }
```
改后（该行后插一行）：
```js
          if (typeof _cust2NoteLost === 'function') { try { _cust2NoteLost(day, store.id, d.seg, 'queue_full', hour); } catch (e) {} }
          if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3NoteLost === 'function') { try { emp3NoteLost(store.id, 'queue_full'); } catch (e) {} }
```

### H6 — 外卖/自提到店下单（`_custTick`，:1592）：存订单事件引用 + 记下单时刻

原代码：
```js
          if (typeof SIM._evB === 'function') { try { const oev = SIM._evB('cust.order', store.id, { seg: c.seg, channel: c.channel }, c.causeSeq); if (oev) c.seq = oev.seq; } catch (e) {} }
```
改后：
```js
          if (typeof SIM._evB === 'function') { try { const oev = SIM._evB('cust.order', store.id, { seg: c.seg, channel: c.channel }, c.causeSeq); if (oev) { c.seq = oev.seq; c._orderEv = oev; } } catch (e) {} }
          /* 阶段 3：queueWaitMin 起点 = 下单时刻（外卖/自提下单即到店，SPEC §2.3） */
          c._emp3OrderAbs = day * 1440 + SIM.min;
```

### H7 — 堂食坐下点单（`_custTick`，:1638）：同上

原代码：
```js
          if (ready && typeof SIM._evB === 'function') { try { const oev = SIM._evB('cust.order', store.id, { seg: c.seg, channel: c.channel }, c.seq); if (oev) c.seq = oev.seq; } catch (e) {} }
```
改后：
```js
          if (ready && typeof SIM._evB === 'function') { try { const oev = SIM._evB('cust.order', store.id, { seg: c.seg, channel: c.channel }, c.seq); if (oev) { c.seq = oev.seq; c._orderEv = oev; } } catch (e) {} }
          /* 阶段 3：queueWaitMin 起点 = 下单时刻（堂食：坐下点单 3 分钟后，SPEC §2.3） */
          c._emp3OrderAbs = day * 1440 + SIM.min;
```
注：`_emp3OrderAbs` 赋值不包 `EMP3_READY` 守卫——字段在池字面量里已声明，
一次写操作相对旁边的 `_evB` 可忽略；未就绪时没人读它。`_orderEv` 为空
（`ready` 为假、cust2 未加载）时 H8 的扩字段守卫跳过。

### H8 — `ordered → cooking` 派单（`_custTick`，:1643）：调 `emp3AssignCook`

原代码：
```js
      } else if (c.state === 'ordered') {
        if (cnt.cooking < capCook) { move(c, 'cooking'); continue; }
        c.t += rem; rem = 0;
```
改后：
```js
      } else if (c.state === 'ordered') {
        if (cnt.cooking < capCook) {
          /* 阶段 3：派单（EMP3_READY 时调 emp3AssignCook；无厨师可用时留在 ordered，
           * 不凭空进 cooking；未就绪时回退旧行为 cookMin=8，SPEC §2.3） */
          if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3AssignCook === 'function') {
            let _as = null;
            try { _as = emp3AssignCook(store, c); } catch (e) { _as = null; }
            if (!_as) { c.t += rem; rem = 0; }
            else {
              /* 接单信息写进已有 cust.order 事件的 payload（SPEC §2.5，不新增事件种） */
              if (c._orderEv && c._orderEv.payload) {
                c._orderEv.payload.chefId = _as.chefId;
                c._orderEv.payload.cookMin = _as.cookMin;
                c._orderEv.payload.fatigueAtAssign = _as.fatigueAtAssign;
                if (_as.reassigned) c._orderEv.payload.reassigned = true;
              }
              c._orderEv = null;
              move(c, 'cooking'); continue;
            }
          } else { move(c, 'cooking'); continue; }
        }
        c.t += rem; rem = 0;
```
注：`emp3AssignCook` 内部已把 `_emp3ChefId/_emp3CookMin/_emp3AssignAbs/
_emp3QueueWaitMin/_emp3Reassigned` 写进订单对象并给厨师 `activeOrders += 1`。

### H9 — `cooking → ready`（`_custTick`，:1646–1648）：制作时长取派单算定值 + 厨师归队

原代码：
```js
      } else if (c.state === 'cooking') {
        const need = 8 - c.t;
        if (rem >= need) { rem -= need; move(c, 'ready'); continue; }
        c.t += rem; rem = 0;
```
改后：
```js
      } else if (c.state === 'cooking') {
        /* 阶段 3：制作时长取派单时算定的 c._emp3CookMin，未派单（旧存档/未就绪）回退 8 */
        const need = (c._emp3CookMin || 8) - c.t;
        if (rem >= need) {
          rem -= need;
          /* 阶段 3：制作完成：厨师归队 / 疲劳结算 / 慢单信号 / 轮休（emp3CookDone 内） */
          if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3CookDone === 'function') { try { emp3CookDone(store, c); } catch (e) {} }
          move(c, 'ready'); continue;
        }
        c.t += rem; rem = 0;
```

### H10 — `ready` 上菜（`_custTick`，:1650–1657）：服务员派单 + serveMin

原代码：
```js
      } else if (c.state === 'ready') {
        const need = 1 - c.t;
        if (rem >= need) {
          rem -= need;
          if (c.delivery) { if (cnt.delivering < riders) { move(c, 'delivering'); continue; } c.t = 1; rem = 0; }
          else if (c.channel === 'takeaway') { move(c, 'takeaway'); continue; }
          else { move(c, 'eating'); continue; }
        }
        c.t += rem; rem = 0;
```
改后：
```js
      } else if (c.state === 'ready') {
        /* 阶段 3：堂食上菜走服务员（serveMin = 1 + fatigue/100）；无空闲服务员时
         * 在 ready 等待（不累 c.t，上菜时长从服务员接手起算）；外卖/自提不走服务员。 */
        let serveMin = 1;
        if (typeof EMP3_READY !== 'undefined' && EMP3_READY && !c.delivery && c.channel !== 'takeaway' && typeof emp3ServeStart === 'function') {
          if (typeof c._emp3ServeMin !== 'number') {
            try { const _sm = emp3ServeStart(store, c); if (typeof _sm === 'number') c._emp3ServeMin = _sm; } catch (e) {}
          }
          if (typeof c._emp3ServeMin !== 'number') { rem = 0; } // 等服务员：本切片不推进，c.t 不累
          else serveMin = c._emp3ServeMin;
        }
        if (rem > 0) {
          const need = serveMin - c.t;
          if (rem >= need) {
            rem -= need;
            if (typeof EMP3_READY !== 'undefined' && EMP3_READY && c._emp3ServerId != null && typeof emp3ServeDone === 'function') { try { emp3ServeDone(store, c); } catch (e) {} }
            if (c.delivery) { if (cnt.delivering < riders) { move(c, 'delivering'); continue; } c.t = 1; rem = 0; }
            else if (c.channel === 'takeaway') { move(c, 'takeaway'); continue; }
            else { move(c, 'eating'); continue; }
          }
          c.t += rem; rem = 0;
        }
```
注：`serveDone` 只在 `_emp3ServerId != null` 时调（即只对真正派过服务员的
堂食单）；外卖 `ready → delivering` 仍 1 分钟、无服务员；自提同理。
等服务员期间 `rem = 0` 且 `c.t` 不累——上菜时长从服务员接手起算。

### H11 — 结账（`_custTick` `paying → left`，:1671–1702）：收银记账 + `cust.pay` 扩字段

（a）收银记账（`f.paid++` 后插一行，:1678 附近）：
原代码：
```js
          move(c, 'left');
          f.paid++;
          if (ready) {
```
改后：
```js
          move(c, 'left');
          f.paid++;
          /* 阶段 3：收银记账（payMin 恒 1 分钟，不阻塞；疲劳 +0.3，SPEC §2.3） */
          if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3PayDone === 'function') { try { emp3PayDone(store, c); } catch (e) {} }
          if (ready) {
```
（b）`cust.pay` 扩字段（两处，外卖分支 :1685 与非外卖分支 :1691，同款改法）：
原代码（两处相同结构）：
```js
              if (typeof SIM._evB === 'function') { try { const pev = SIM._evB('cust.pay', store.id, { seg: c.seg, channel: c.channel, amountC: ticketC }, c.seq); if (pev) { paySeq = pev.seq; c.seq = pev.seq; } } catch (e) {} }
```
改后（两处同改）：
```js
              if (typeof SIM._evB === 'function') { try { const pev = SIM._evB('cust.pay', store.id, { seg: c.seg, channel: c.channel, amountC: ticketC }, c.seq); if (pev) { paySeq = pev.seq; c.seq = pev.seq; /* 阶段 3：结账事件扩字段（SPEC §2.5，不新增事件种） */ if (typeof c._emp3FulfilMin === 'number') { pev.payload.fulfilMin = c._emp3FulfilMin; pev.payload.cookMin = c._emp3CookMin; pev.payload.chefId = c._emp3ChefId; } } } catch (e) {} }
```
注：`typeof c._emp3FulfilMin === 'number'` 自守卫——只有 `emp3CookDone`
跑过的单才有该字段，未就绪/旧存档不扩字段。

### H12 — 切片末轮休恢复（`_custTick` 末尾，`_emitPay` 汇总块后，:1706–1713）

原代码：
```js
  if (ready && (payN + delivN) > 0) {
    SIM._emitPay(store, payN + delivN, payC + delivC);
    if (delivC > 0) {
      const _dd = SIM._delivSettledC[day] || (SIM._delivSettledC[day] = {});
      _dd[store.id] = (_dd[store.id] || 0) + delivC;
    }
  }
```
改后（该块后追加）：
```js
  if (ready && (payN + delivN) > 0) {
    SIM._emitPay(store, payN + delivN, payC + delivC);
    if (delivC > 0) {
      const _dd = SIM._delivSettledC[day] || (SIM._delivSettledC[day] = {});
      _dd[store.id] = (_dd[store.id] || 0) + delivC;
    }
  }
  /* 阶段 3：轮休恢复（每切片一次；resting −1.2/分钟，idle 不恢复，SPEC §2.3） */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3RestTick === 'function') { try { emp3RestTick(store, minutes); } catch (e) {} }
```
注：`minutes` 是本切片长度（通常 5，跨午夜尾巴 < 5 也按实长恢复）。

### H13 — `_onHourBoundary`（:1167–1168）：店长节拍

原代码：
```js
SIM._onHourBoundary = function (hour) {
  SIM.empTick(hour);
```
改后：
```js
SIM._onHourBoundary = function (hour) {
  SIM.empTick(hour);
  /* 阶段 3：店长节拍（每小时一步；00:00 步由 _onDayBoundary 补调，_advance 跨午夜时不走本函数） */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3MgrTickAll === 'function') { try { emp3MgrTickAll(hour); } catch (e) {} }
```

### H14 — `_onDayBoundary`（:1038–1166）：00:00 店长步 + deptTick 事件驱动 + emp3DayClose

（a）00:00 店长步（函数体第一条语句）：
原代码：
```js
SIM._onDayBoundary = function (day) {
  // 1) 结算刚结束的一天（只汇总昨日事件；聚合店先生成昨日批次事件）
```
改后：
```js
SIM._onDayBoundary = function (day) {
  /* 阶段 3：店长节拍 00:00 步（_advance 跨午夜时不调 _onHourBoundary，此处补调，保证每天 24 步） */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3MgrTickAll === 'function') { try { emp3MgrTickAll(0); } catch (e) {} }
  // 1) 结算刚结束的一天（只汇总昨日事件；聚合店先生成昨日批次事件）
```
（b）deptTick 调用点（:1108）：
原代码：
```js
  SIM._consumeByEvents(day - 1, settled);
  SIM.deptTick();
```
改后：
```js
  SIM._consumeByEvents(day - 1, settled);
  /* 阶段 3：总部协同改走事件驱动（SPEC §4；deptTick 保留为薄别名供老测试直调） */
  SIM._deptTickFromEvents(day);
```
（c）emp3DayClose（:1155 `cust2DayClose` 块之前）：
原代码：
```js
  /* 阶段 2：顾客日汇总（每店每天 1 条 cust.daySummary 进 Tier A），放在日界末尾、
   * daySettle 事件之前：汇总读 dayStats[day-1]，此时当日全部流量已跑完。 */
  if (typeof CUST2_READY !== 'undefined' && CUST2_READY && typeof cust2DayClose === 'function') { try { cust2DayClose(day - 1); } catch (e) {} }
```
改后（该块前追加）：
```js
  /* 阶段 3：员工日汇总（每店每天 1 条 emp.daySummary 进 Tier A）+ revHist 回填
   * （读 SIM.lastSettle.perStore，settleDay 之后才有新值）+ 过夜疲劳 −40；
   * 只清 day-8 及更早的 dayStats，day-1 留给 custDayTick（已在 setDay 的 time 事件里跑完）。 */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3DayClose === 'function') { try { emp3DayClose(day - 1); } catch (e) {} }
  /* 阶段 2：顾客日汇总（每店每天 1 条 cust.daySummary 进 Tier A），放在日界末尾、
   * daySettle 事件之前：汇总读 dayStats[day-1]，此时当日全部流量已跑完。 */
  if (typeof CUST2_READY !== 'undefined' && CUST2_READY && typeof cust2DayClose === 'function') { try { cust2DayClose(day - 1); } catch (e) {} }
```

### H15 — 健康写入收敛（`_evolveStoreQuality` :1026/:1029 与 `dispatch.inspection` :1314）

先在 `_evolveStoreQuality` 之前（:1018）加收敛口小助手：
```js
/* 健康写入收敛口（阶段 3，SPEC §4.1）：优先走 GAME.mut.stores.setHealth（穿越事件
 * 的 choke 点）；store.js 未加载的世界回退直写。 */
function _simSetHealth(store, h) {
  try {
    if (typeof GAME !== 'undefined' && GAME && GAME.mut && GAME.mut.stores && typeof GAME.mut.stores.setHealth === 'function') {
      if (GAME.mut.stores.setHealth(store.id, h)) return;
    }
  } catch (e) {}
  store.health = h;
}
```
（a）:1026 原代码 `      s.health = Math.max(40, (s.health || 85) - 1);`
改后 `      _simSetHealth(s, Math.max(40, (s.health || 85) - 1));`
（b）:1029 原代码 `      s.health = Math.min(100, (s.health || 85) + 1);`
改后 `      _simSetHealth(s, Math.min(100, (s.health || 85) + 1));`
（c）:1314（`dispatch.inspection`）原代码：
```js
    const s = SIM.data.stores().find(x => x.name === e.payload.store);
    if (!s) return;
    s.health = Math.max(40, (s.health || 80) - 2);
```
改后：
```js
    const s = SIM.data.stores().find(x => x.name === e.payload.store);
    if (!s) return;
    _simSetHealth(s, Math.max(40, (s.health || 80) - 2));
```
注：下行紧接着读 `s.health` 写任务名——`setHealth` 内部已写 `s.health = h`，
读到的是新值，与旧行为一致。`settleDay` 里没有健康直写（勘察时 :1314
已移到 `dispatch.inspection`，核对过）。

### H16 — `SIM._deptTickFromEvents` 调度器 + 六条规则迁移（:1795–1908，SPEC §4）

原代码：
```js
SIM.deptTick = function () {
  SIM._opsRule(); SIM._scmRule(); SIM._finRule(); SIM._hrRule(); SIM._qaRule(); SIM._projRule();
};
```
改后：调度器（建 `ev`、调六条规则）+ `deptTick` 薄别名：
```js
/* ================= 总部协同：事件驱动（阶段 3，SPEC §4） =================
 * 驱动源：当日 store.health.drop 穿越事件（Tier A）+ 日汇总 fin.daySummary
 * （Tier A，日界 1 条）。六条规则的阈值、去重窗口、生成口径一字不动，变的是
 * 驱动方式与留痕：每条规则生成任务/审批/排期时，另发一个 Tier A 追踪事件
 * （hq.task.created / hq.appr.created / hq.inspection.scheduled /
 * hq.milestone.reminded，payload 含规则名与触发信号值）。
 * fin.daySummary 的幂等由 emp3BuildFinDaySummary 内守卫（同日只发一次事件，
 * 但每次调用都返回按当前状态重算的新快照——规则读数与现行扫描一致，别名
 * SIM.deptTick() 重跑时不重发日汇总，也不因快照陈旧漏掉新信号）。 */
SIM._deptTickFromEvents = function (day) {
  day = (typeof day === 'number') ? day : SIM.day;
  var summary = null;
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3BuildFinDaySummary === 'function') {
    try { summary = emp3BuildFinDaySummary(day); } catch (e) { summary = null; }
  }
  /* 当日 store.health.drop 事件（Tier A）：日界运行时，穿越事件的 day 是
   * 结束日（day-1，日内写入）或当日（day，日界内 _evolveStoreQuality /
   * inspection 写入，SIM.day 此时已是新日）；evlog 按时间递增倒扫，
   * 遇到 day < day-1 的事件即停。 */
  var healthDrops = [];
  try {
    var _evlog = (typeof GAME !== 'undefined' && GAME && GAME.state && Array.isArray(GAME.state.evlog)) ? GAME.state.evlog : null;
    if (_evlog) {
      for (var _i = _evlog.length - 1; _i >= 0; _i--) {
        var _e = _evlog[_i];
        if (!_e) continue;
        if (typeof _e.day === 'number' && _e.day < day - 1) break;
        if (_e.kind === 'store.health.drop' && (_e.day === day - 1 || _e.day === day)) healthDrops.unshift(_e);
      }
    }
  } catch (e2) {}
  var ev = { day: day, healthDrops: healthDrops, summary: summary };
  SIM._opsRule(ev); SIM._scmRule(ev); SIM._finRule(ev); SIM._hrRule(ev); SIM._qaRule(ev); SIM._projRule(ev);
  return ev;
};
/* 薄别名：老测试直接调 SIM.deptTick() 的仍过；新调度只走 _deptTickFromEvents。 */
SIM.deptTick = function () {
  return SIM._deptTickFromEvents(SIM.day);
};
```
注：穿越事件收 `day-1`（日内写入）与 `day`（日界内 `_evolveStoreQuality` /
`inspection` 写入，`SIM.day` 此时已是新日）两个日期；同一店同一线一日
最多一条（`emp3NoteHealth` 回滞重整，见 emp3.js）。

六条规则改为签名 `(ev)`：先按 `ev.summary / ev.healthDrops` 拼候选集，
`ev.summary` 缺失（emp3 未加载）时回退现行全量扫描；候选集拼好后，
判断、去重、生成代码一字不动，只在生成后多发一个 Tier A 追踪事件。
（`_hrRule` 例外：生成物是 `SIM.say` 动态消息，本身即留痕，SPEC §4.2
列出的四种追踪事件没有对应 `say` 的种，故不另发——见末尾「裁决记录」。）

`_opsRule(ev)`（原 :1819–1833）：
```js
SIM._opsRule = function (ev) {
  /* 阶段 3：信号源 = 当日 store.health.drop（75 线）到达，或日汇总快照 health < 75；
   * ev.summary 缺失时回退现行全量扫描，判断与去重一字不动。 */
  var cands = [];
  if (ev && ev.summary && ev.summary.health) {
    var stores = SIM.data.stores();
    var byId = {};
    for (var i = 0; i < stores.length; i++) { if (stores[i]) byId[stores[i].id] = stores[i]; }
    var seen = {};
    var h = ev.summary.health;
    for (var id in h) {
      var st = byId[id];
      if (!st) continue;
      cands.push({ store: st, health: h[id] });
      seen[id] = true;
    }
    var drops = (ev && ev.healthDrops) || [];
    for (var j = 0; j < drops.length; j++) {
      var d = drops[j];
      if (!d || !d.payload || d.payload.line !== 75) continue;
      if (seen[d.storeId]) continue; // 快照里已低于 75 的店不重复候选
      var st2 = byId[d.storeId];
      if (!st2) continue;
      cands.push({ store: st2, health: d.payload.health }); // 跌破后又回升的店：用穿越时健康值判断
      seen[d.storeId] = true;
    }
  } else {
    var stores0 = SIM.data.stores();
    for (var k = 0; k < stores0.length; k++) cands.push({ store: stores0[k], health: stores0[k].health || 80 });
  }
  for (var n = 0; n < cands.length; n++) {
    var s = cands[n].store;
    var health = (typeof cands[n].health === 'number') ? cands[n].health : (s.health || 80);
    // v1.6 沉浸感 #4：被老板训过的店 7 天内诊断派单线从健康 75 放宽到 80（盯得更紧）
    let _immHealthLine = 75;
    if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immStoreScolded === 'function') { try { if (immStoreScolded(s.id, SIM.day)) _immHealthLine = 80; } catch (e) {} }
    if (health >= _immHealthLine) continue;
    if (!SIM._dirty('ops:' + s.id, health || 0, 7)) continue;
    if (!SIM._flag('ops:' + s.id, 7)) continue;
    const hasTask = (typeof XTASK !== 'undefined' && XTASK) ? XTASK.some(t => t.pr < 100 && (t.name || '').indexOf(s.name) >= 0) : false;
    if (hasTask) continue;
    SIM.data.addTask({ name: '门店经营诊断：' + s.name + '（健康 ' + (health || 0) + ' 分）', dept: '运营管理中心', owner: s.mgr || '赵明轩', due: SIM.day + 3, pr: 0 });
    SIM.say('运营管理中心', '运营总监', s.name + ' 健康 ' + (health || 0) + ' 分，已自动建立经营诊断任务', '经营');
    try { SIM._ev('hq.task.created', s.id, { rule: 'ops', task: '门店经营诊断：' + s.name, health: health }); } catch (e) {}
  }
};
```

`_qaRule(ev)`（原 :1885–1894）：与 `_opsRule` 同构，线为 70，生成为排期：
```js
SIM._qaRule = function (ev) {
  var cands = [];
  if (ev && ev.summary && ev.summary.health) {
    var stores = SIM.data.stores();
    var byId = {};
    for (var i = 0; i < stores.length; i++) { if (stores[i]) byId[stores[i].id] = stores[i]; }
    var seen = {};
    var h = ev.summary.health;
    for (var id in h) {
      var st = byId[id];
      if (!st) continue;
      cands.push({ store: st, health: h[id] });
      seen[id] = true;
    }
    var drops = (ev && ev.healthDrops) || [];
    for (var j = 0; j < drops.length; j++) {
      var d = drops[j];
      if (!d || !d.payload || d.payload.line !== 70) continue;
      if (seen[d.storeId]) continue;
      var st2 = byId[d.storeId];
      if (!st2) continue;
      cands.push({ store: st2, health: d.payload.health });
      seen[d.storeId] = true;
    }
  } else {
    var stores0 = SIM.data.stores();
    for (var k = 0; k < stores0.length; k++) cands.push({ store: stores0[k], health: stores0[k].health || 80 });
  }
  for (var n = 0; n < cands.length; n++) {
    var s = cands[n].store;
    var health = (typeof cands[n].health === 'number') ? cands[n].health : (s.health || 80);
    if (health >= 70) continue;
    if (!SIM._dirty('qa:' + s.id, health || 0, 7)) continue;
    if (!SIM._flag('qa:' + s.id, 7)) continue;
    SIM.schedule({ day: SIM.day + 1, min: 9 * 60, kind: 'inspection', payload: { store: s.name }, label: '飞行检查：' + s.name });
    SIM.log('质检', s.name + ' 健康 ' + (health || 0) + ' 分，已安排明日 9:00 飞行检查');
    try { SIM._ev('hq.inspection.scheduled', s.id, { rule: 'qa', store: s.name, health: health }); } catch (e) {}
  }
};
```

`_scmRule(ev)`（原 :1835–1852）：触发天数读日汇总快照，日用量仍读现行库存行
（生成输入，非触发信号；快照本身不含用量串，见裁决记录）：
```js
SIM._scmRule = function (ev) {
  const PRICE = SIM._SCM_PRICE, inv = SIM.data.inv();
  var invDays = (ev && ev.summary && ev.summary.invDays) ? ev.summary.invDays : null;
  for (let i = 0; i < inv.length; i++) {
    const row = inv[i];
    const name = row[0] || ('原料' + i);
    const days = invDays ? (+invDays[name] || 0) : (+row[3] || 0);
    if (days >= 5) continue;
    if (!SIM._dirty('scm:' + name, days, 7)) continue;
    if (!SIM._flag('scm:' + name, 7)) continue;
    const hasAppr = (typeof APPR !== 'undefined' && APPR) ? APPR.some(a => a.status === '待审批' && a.type === '采购申请' && (a.title || '').indexOf(name) >= 0) : false;
    if (hasAppr) continue;
    const useM = String(row[2] || '0').match(/[\d,]+/);
    const dailyUse = useM ? +useM[0].replace(/,/g, '') : 0;
    let price = 12;
    for (let j = 0; j < PRICE.length; j++) { if (name.indexOf(PRICE[j][0]) >= 0) { price = PRICE[j][1]; break; } }
    const amount = Math.max(1000, Math.round(dailyUse * 15 * price));
    SIM.data.appr('采购申请', '供应链中心', '赵天宇', amount, '补货采购：' + name + '（可用 ' + days + ' 天）', name + ' 库存可用天数仅 ' + days + ' 天，按 15 天用量补货');
    SIM.log('采购', '供应链中心已为 ' + name + ' 发起采购申请 ¥' + amount.toLocaleString() + '（可用 ' + days + ' 天）');
    try { SIM._ev('hq.appr.created', null, { rule: 'scm', name: name, days: days, amount: amount }); } catch (e) {}
  }
};
```

`_finRule(ev)`（原 :1854–1867）：执行率读日汇总快照：
```js
SIM._finRule = function (ev) {
  const depts = SIM.data.depts();
  var budgetExec = (ev && ev.summary && ev.summary.budgetExec) ? ev.summary.budgetExec : null;
  for (let i = 0; i < depts.length; i++) {
    const d = depts[i];
    // v1.6 沉浸感 #2：玩家选了「先收一收」的部门，接下来一周不再新发费用申请
    if (typeof IMMERSION_READY !== 'undefined' && IMMERSION_READY && typeof immBudgetHoldActive === 'function') { try { if (immBudgetHoldActive(d.id, SIM.day)) continue; } catch (e) {} }
    const held = (typeof BUDGET_HELD !== 'undefined' && BUDGET_HELD) ? (BUDGET_HELD[d.id] || 0) : 0;
    const exec = budgetExec ? (+budgetExec[d.id] || 0) : (d.used || 0) + held / ((d.budget || 1) * 10000) * 100;
    if (exec <= 85) continue;
    if (!SIM._dirty('fin:' + d.id, Math.round(exec), 7)) continue;
    if (!SIM._flag('fin:' + d.id, 7)) continue;
    SIM.data.addTask({ name: '提交费用预测：' + d.name + '（预算执行率 ' + Math.round(exec) + '%）', dept: '财务管理中心', owner: '郑会计', due: SIM.day + 2, pr: 0 });
    SIM.say('财务管理中心', '财务总监', d.name + ' 本月预算执行率 ' + Math.round(exec) + '%，已要求提交费用预测', '财务');
    try { SIM._ev('hq.task.created', null, { rule: 'fin', dept: d.name, exec: Math.round(exec) }); } catch (e) {}
  }
};
```
注：快照里的 `exec` 与现行表达式同式同优先级（`emp3BuildFinDaySummary`
内逐字抄的），`Math.round(exec)` 后 `_dirty` 信号值与现行一致。

`_hrRule(ev)`（原 :1869–1883）：人选读日汇总快照（已按 `potential 高 +
perf >= 85 + 非总监` 过滤，与现行过滤同序）：
```js
SIM._hrRule = function (ev) {
  let emps = SIM.data.emps();
  if ((!emps || !emps.length) && typeof seedTalent === 'function') { seedTalent(); emps = SIM.data.emps(); }
  const depts = SIM.data.depts();
  let picked = 0;
  var list = null, useSnapshot = !!(ev && ev.summary && Array.isArray(ev.summary.promotable));
  if (useSnapshot) {
    list = ev.summary.promotable.map(function (p) { return { id: p.id, name: p.name, dept: p.dept, perf: p.perf, pos: p.pos || '' }; });
  } else {
    list = emps;
  }
  for (let i = 0; i < list.length && picked < 2; i++) {
    const e = list[i];
    if (!useSnapshot) {
      if (e.potential !== '高' || e.perf < 85 || e.level === '总监') continue; /* RUN-8：提名门槛 88→85（花名册最高分 87，88 从不触发） */
    }
    picked++;
    if (!SIM._dirty('hr:' + e.id, e.perf, 30)) continue;
    if (SIM._seenFeed(e.name + ' 的晋升考察', 5)) continue;
    if (!SIM._flag('hr:' + e.id, 30)) continue;
    const d = depts.find(x => x.id === e.dept);
    SIM.say('人力资源中心', '林小梅', '提交了 ' + e.name + '（' + (d ? d.name : '') + ' · ' + e.pos + '）的晋升考察建议', '人事');
  }
};
```
注：快照人选含 `pos`（`emp3BuildFinDaySummary` 内 `pos: em.pos || ''`），
`say` 文案与现行一字不差；回退分支（无快照）走现行全量 `emps`。

`_projRule(ev)`（原 :1896–1905）：到期项目读日汇总快照：
```js
SIM._projRule = function (ev) {
  let rows = [];
  if (ev && ev.summary && Array.isArray(ev.summary.dueProjects)) {
    rows = ev.summary.dueProjects.map(function (p) { return { name: p.name, dept: p.dept, lead: p.lead, due: p.due, pr: p.pr || 0, st: '' }; });
  } else {
    if (typeof projAll === 'function') { try { rows = projAll(); } catch (e) { rows = []; } }
    else if (typeof XPROJ !== 'undefined' && XPROJ) rows = XPROJ;
  }
  for (let i = 0; i < rows.length; i++) {
    const p = rows[i];
    if (!ev || !ev.summary || !Array.isArray(ev.summary.dueProjects)) {
      if (!p || p.st === '已完成' || typeof p.due !== 'number' || p.due - SIM.day > 2 || p.due - SIM.day < 0) continue;
    }
    if (!SIM._flag('ms:' + p.name, 7)) continue;
    SIM.schedule({ day: p.due, min: 9 * 60, kind: 'milestone', payload: { name: p.name, dept: p.dept, lead: p.lead, due: p.due, pr: p.pr || 0 }, label: '里程碑：' + p.name });
    try { SIM._ev('hq.milestone.reminded', null, { rule: 'proj', name: p.name, due: p.due }); } catch (e) {}
  }
};
```

## B. `delivery.js`（826 行）

### D1 — 订单字面量：补 emp3 字段（`delivPlaceOrder`，:360–368）

原代码：
```js
    rating: null, anomaly: null,
    _t: 0, _cookMin: cookEst, _waitMin: 0, _riderWait: 0, _timeoutFlag: false, _escalated: 0,
```
改后：
```js
    rating: null, anomaly: null,
    _t: 0, _cookMin: cookEst, _waitMin: 0, _riderWait: 0, _timeoutFlag: false, _escalated: 0,
    _emp3Cook: false, _emp3OrderAbs: null, _emp3ChefId: null, _emp3CookMin: null, _emp3AssignAbs: null, _emp3QueueWaitMin: 0, _emp3Reassigned: false,
```

### D2 — 制作预估改读同一口径（`delivPlaceOrder`，:348–349，SPEC §7.2 B）

原代码：
```js
  var cookEst = 8 + Math.min(10, delivCookingCount(store.id) * 2); // 制作预估：8 分钟起，排队越长越久
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') { try { cookEst = Math.max(1, Math.round(cookEst * GAME.sel.kitchenPrepFactor(store.id))); } catch (e) {} }
```
改后：
```js
  /* 制作预估（SPEC §7.2 B）：有 emp3 时按当班厨师平均 cookMin 估（kitchenPrepFactor
   * 已含在内，不再重乘）；无 emp3 时回退旧公式 8 + min(10, 在制×2) 再乘因子。 */
  var cookEst, _emp3Est = false;
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3State === 'function' && typeof emp3CookMinFor === 'function' && typeof emp3KitchenPrepF === 'function') {
    try {
      var _e3s = emp3State();
      var _chefs = (_e3s && _e3s.staff) ? _e3s.staff[store.id] : null;
      if (_chefs && _chefs.length) {
        var _cs = 0, _cn = 0;
        for (var _ci = 0; _ci < _chefs.length; _ci++) {
          if (_chefs[_ci].role === 'chef' && _chefs[_ci].state !== 'resting') { _cs += emp3CookMinFor(_chefs[_ci], emp3KitchenPrepF(store.id)); _cn++; }
        }
        if (_cn > 0) { cookEst = Math.round(_cs / _cn * 10) / 10; _emp3Est = true; }
      }
    } catch (e) {}
  }
  if (!_emp3Est) {
    cookEst = 8 + Math.min(10, delivCookingCount(store.id) * 2); // 制作预估：8 分钟起，排队越长越久
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') { try { cookEst = Math.max(1, Math.round(cookEst * GAME.sel.kitchenPrepFactor(store.id))); } catch (e) {} }
  }
```
注：只改预估展示（`etaMin`），不改订单逻辑；`emp3State()` 懒种子只建空域，
不生成员工（生成仍由 `emp3Ensure()` 做）。

### D3 — 接单守卫（`delivAcceptOrder`，:379–387）：先派厨师，已派则跳过本地重算

原代码：
```js
  if (delivCookingCount(o.storeId) >= delivKitchenCap(store)) return false; // 厨房满了，继续排队
  o.state = 'accepted';
  o.timeline.accepted = delivNowAbs();
  o._cookMin = 8 + Math.min(10, delivCookingCount(o.storeId) * 2);
  if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') { try { o._cookMin = Math.max(1, Math.round(o._cookMin * GAME.sel.kitchenPrepFactor(o.storeId))); } catch (e) {} }
  o._t = o._cookMin;
  o.state = 'cooking';
  return true;
```
改后：
```js
  if (delivCookingCount(o.storeId) >= delivKitchenCap(store)) return false; // 厨房满了，继续排队
  /* 阶段 3：先派厨师（厨师池与堂食共用；无厨师可用时继续排队，不改订单状态）。
   * 派单成功则 o._cookMin 已由厨师公式算定（含 kitchenPrepFactor 一次），跳过本地重算。 */
  if (typeof EMP3_READY !== 'undefined' && EMP3_READY && typeof emp3AssignDelivCook === 'function') {
    if (typeof o._emp3OrderAbs !== 'number') o._emp3OrderAbs = o.timeline.placed;
    var _emp3a = null;
    try { _emp3a = emp3AssignDelivCook(o); } catch (e) { _emp3a = null; }
    if (!_emp3a) return false;
  }
  o.state = 'accepted';
  o.timeline.accepted = delivNowAbs();
  if (!o._emp3Cook) {
    o._cookMin = 8 + Math.min(10, delivCookingCount(o.storeId) * 2);
    if (typeof GAME !== 'undefined' && GAME && GAME.sel && typeof GAME.sel.kitchenPrepFactor === 'function') { try { o._cookMin = Math.max(1, Math.round(o._cookMin * GAME.sel.kitchenPrepFactor(o.storeId))); } catch (e) {} }
  }
  o._t = o._cookMin;
  o.state = 'cooking';
  return true;
```
注：`delivCookingCount >= delivKitchenCap` 的关口仍在前（只计配送单）；
emp3 派单是第二道关（厨师池与堂食共用，堂食占满时配送单也排队）。

### D4 — 出餐完成（`_delivStep` cooking→ready，:760–765）：厨师归队

原代码：
```js
    o.state = 'ready';
    o.timeline.cooked = nowAbs;
    if ((o._cookMin || 0) >= 15) _delivAnomaly(o, 'cook_delay'); // 出餐慢：真实拖后，后续环节跟着晚
```
改后（`o.timeline.cooked = nowAbs;` 后插一行）：
```js
    o.state = 'ready';
    o.timeline.cooked = nowAbs;
    /* 阶段 3：厨师归队 / 疲劳结算（emp3 派过单的才调；fulfilMin 以配送时间线 cooked−placed 为准） */
    if (typeof EMP3_READY !== 'undefined' && EMP3_READY && o._emp3Cook === true && typeof emp3DelivCookDone === 'function') { try { emp3DelivCookDone(o); } catch (e) {} }
    if ((o._cookMin || 0) >= 15) _delivAnomaly(o, 'cook_delay'); // 出餐慢：真实拖后，后续环节跟着晚
```
注：`_cookMin >= 15` 的三处线（:484/:621/:765）一字不动；emp3 算出的
`_cookMin`（上限 15.3，见 SPEC §2.3）仍可能触发该线。

## C. `customer/cust2.js`（908 行）——无改动

核对（2026-12-11，性能组改动后复查）：
- 全文件无 `cookMin`（`grep -n "cookMin" customer/cust2.js` 为空）——
  SPEC 附录称 `cust2.js` 有同款 `cookMin = 8` 是勘察旧值；点单/结账事件
  只由 `sim.js` `_custTick` 发，`cust2.js` 不用改。
- 性能组改动（幂等键前移、效用按客层缓存）与 emp3 无交集，不动。

## D. `employee/emp3.js`——本次两处小改（落钩子时补）

1. `fin.daySummary` 发事件幂等（H16 配套）：`_emp3Blank` 与 `emp3State`
   懒种子补 `_finSummaryDay: -1`；`emp3ResetRuntime` 清零；
   `emp3BuildFinDaySummary` 末尾改为同日只发一次事件，但每次调用都返回
   按当前状态重算的新快照：
```js
  var _e3s = emp3State();
  if (!_e3s || _e3s._finSummaryDay !== day) {
    _emp3EvA('fin.daySummary', null, payload, 0, day, 0);
    if (_e3s) _e3s._finSummaryDay = day;
  }
  return payload;
```
   （原为无条件 `_emp3EvA(...)`。老存档读入时懒种子补字段，不丢档。）
2. `promotable` 快照补 `pos`：`payload.promotable.push({ id, name, dept,
   perf, pos: em.pos || '' })`——`_hrRule` 快照分支的 `say` 文案与现行
   一字不差（原快照无 `pos`，文案会丢岗位名）。

## E. 附录：本次未落的钩子（范围外，待主 agent 确认）

以下健康直写点不在本次授权文件范围（`sim.js` / `delivery.js` /
`cust2.js`）内，只登记、不改：
- `hq.js:969`：`s.health = Math.min(100, (s.health || 85) + 3);`（装修完成）
- `immersion.js:975`：`s.health = _immClamp((s.health || 80) + 1, 0, 100);`
- `immersion.js:1024`：`s.health = _immClamp((s.health || 80) - 1, 0, 100);`
- `immersion.js:1043`：`s.health = _immClamp((s.health || 80) + 3, 0, 100);`
- `immersion.js:1900`：`s0.health = _immClamp((s0.health || 80) - 1, 0, 100);`
- `delivery.js:632`：已是回退分支（:631 优先调 `setHealth`），不动。
- `ledger.js` `sim2Ensure()` 未按 SPEC §1.2 补 `sim2.emp3` 子域——沿用
  阶段 2 成例（`sim2Ensure` 不填 `cust` 域，`cust2Ensure()` 懒种子）：
  `emp3State()` 首次调用时懒种子补齐，行为等价；见最终汇报的偏差说明。

## F. 裁决记录（落钩子时定的口径）

1. `_hrRule` 不另发 Tier A 追踪事件：SPEC §4.2 列出的四种追踪事件
   （`hq.task.created` / `hq.appr.created` / `hq.inspection.scheduled` /
   `hq.milestone.reminded`）对应四种生成物（任务/审批/检查排期/里程碑排期），
   `_hrRule` 的生成物是 `SIM.say` 动态消息（`LIFE.feed` 即留痕），无对应种；
   给晋升考察贴 `hq.task.created` 会谎报「建了任务」。其余五条规则按种发。
2. `_scmRule` 的日用量仍读现行库存行：`fin.daySummary` 的 `invDays`
   只含可用天数（SPEC §4.1 表格），金额公式要的日用量串（`row[2]`）不在
   快照里；用量是生成输入、不是触发信号，触发天数仍读快照。
3. `_hrRule` 快照人选含 `pos`（emp3.js D 节第 2 条）：快照分支的 `say`
   文案与现行一字不差；回退分支（无快照）走现行全量 `emps`。
4. `_deptTickFromEvents` 倒扫 evlog 时遇 `day < day-1` 即停（evlog 按时间递增）；
   时钟被拨回的测试世界可能漏收，验收脚本只单调推进时钟，不受影响。
5. `_custTick` 的 `serveMin`：等服务员期间 `c.t` 不累——上菜时长从服务员
   接手起算，不含等服务员的时间（SPEC §2.3「无空闲服务员时订单在 ready 等待」）。
6. 配送单的 `fulfilMin` 以配送时间线（`cooked − placed`）为准
   （`emp3DelivCookDone` 内算），不以 `_emp3OrderAbs` 的派单等待为准；
   `_emp3OrderAbs` 在 D3 里仍写（派单记录完整）。

## G. 核对清单（落钩子后）

- [ ] `node --check sim.js delivery.js customer/cust2.js` 通过。
- [ ] `grep -n "Math.random\|Date.now" sim.js delivery.js` 落钩子新增行里为 0。
- [ ] `grep -n "emp3" sim.js delivery.js` 逐条与本文 A/B 对得上；`cust2.js` 无 emp3 引用。
- [ ] 同种子确定性对照（`/tmp/emp3-determinism-control.mjs`，种子 42/7）落钩子前后各跑一次，均 PASS。
- [ ] `npx vitest run tests/unit/sim2-stage3.test.js tests/unit/emp3-invariants.test.js` 通过（含此前被 `HOOKS_APPLIED` 门控的套件）。
- [ ] `./test-all.sh` 全量通过。
