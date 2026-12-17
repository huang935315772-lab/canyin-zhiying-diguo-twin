# EMP3-SPLICE.md — SIM V2 阶段 3（员工 Agent）拼版说明

> 给集成组。只写“怎么拼”，不写业务口径（口径在 `SIMV2-STAGE3-SPEC.md` 与
> `employee/emp3.js` 顶部注释）。本文件只动 twin 仓库；封存的手游仓库（V23）绝不动。

## 0. 前置：先同步镜像，再拼版

`build-twin.mjs` 读的是 **twin 仓库内的 `sandbox/` 镜像**，不是
`~/workspace/game-dev/sandbox/`。改完工作区 sandbox 后须先同步镜像再拼版，
否则构建静默报“已是最新”（2026-12-08 v1.8 教训）。

```bash
# 阶段 3 改动的文件（工作区 → twin 仓库镜像）
cp ~/workspace/game-dev/sandbox/employee/emp3.js            ~/workspace/twin-repo/sandbox/employee/emp3.js
cp ~/workspace/game-dev/sandbox/sim.js                      ~/workspace/twin-repo/sandbox/sim.js
cp ~/workspace/game-dev/sandbox/delivery.js                 ~/workspace/twin-repo/sandbox/delivery.js
cp ~/workspace/game-dev/sandbox/life.js                     ~/workspace/twin-repo/sandbox/life.js
cp ~/workspace/game-dev/sandbox/store.js                    ~/workspace/twin-repo/sandbox/store.js
cp ~/workspace/game-dev/sandbox/customer/customers.js       ~/workspace/twin-repo/sandbox/customer/customers.js
cp ~/workspace/game-dev/sandbox/customer/cust2.js           ~/workspace/twin-repo/sandbox/customer/cust2.js
# 测试与文档同步（拼版不读，但保持镜像一致）
cp ~/workspace/game-dev/sandbox/tests/unit/sim2-shadow.js   ~/workspace/twin-repo/sandbox/tests/unit/sim2-shadow.js
cp ~/workspace/game-dev/sandbox/tests/unit/sim2-stage3.test.js      ~/workspace/twin-repo/sandbox/tests/unit/sim2-stage3.test.js
cp ~/workspace/game-dev/sandbox/tests/unit/emp3-invariants.test.js  ~/workspace/twin-repo/sandbox/tests/unit/emp3-invariants.test.js
cp ~/workspace/game-dev/sandbox/employee/EMP3-HOOKS.md     ~/workspace/twin-repo/sandbox/employee/EMP3-HOOKS.md
cp ~/workspace/game-dev/sandbox/employee/EMP3-SPLICE.md    ~/workspace/twin-repo/sandbox/employee/EMP3-SPLICE.md
```

同步后核对（应无差异）：

```bash
for f in employee/emp3.js sim.js delivery.js life.js store.js customer/customers.js customer/cust2.js; do
  diff -q ~/workspace/game-dev/sandbox/$f ~/workspace/twin-repo/sandbox/$f
done
```

## 1. 拼接顺序（SPEC §1.2）

```
store.js → ledger.js → customers.js → rivals.js → dishes.js → delivery.js
  → cust2.js → emp3.js → sim.js → life.js
```

- `emp3.js` 在 `cust2.js` 之后、`sim.js` 之前：它只在**运行时**读
  `EMP3_READY` / `SIM` / `GAME`，不依赖加载时序，但按此顺序拼可读性最好；
  `sim.js` 的钩子在运行时才调 `emp3*` 函数，`emp3.js` 未加载时全部回退旧行为。
- `emp3.js` 顶部常量区（`EMP3_*` 参数表）是函数的一部分，**必须连同文件一起拼**，
  漏拼即 ReferenceError（2026-12-02 教训：只拼函数会导致 deptX 类报错，且页面
  其他部分仍能加载、错误不易察觉）。
- `emp3.js` 内无界面文案（不写 UI），界面组另有 `employee/emp3-ui.js` 与
  `EMP3-UI-SPLICE.md`，不在本文件范围。

## 2. build-twin.mjs：加新区块（两处，顺序执行，不可并行改同一文件）

新区块标记（与既有标记同款格式）：

```
/* ================= SIM V2 阶段 3 · 员工 Agent（sandbox/employee/emp3.js 拼入，务必与源文件同步改） ================= */
```

### 第 1 步：改 cust2.js 区块的 end

`scripts/build-twin.mjs` 里 cust2.js 那一行，把 `end` 从 acquire 标记改成 emp3 标记：

```js
// 改前
{ file: 'sandbox/customer/cust2.js', start: '/* ================= SIM V2 阶段 2 · 顾客 Agent（sandbox/customer/cust2.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · acquire/acquire.js（sandbox/acquire/acquire.js 拼入，务必与源文件同步改） ================= */' },
// 改后
{ file: 'sandbox/customer/cust2.js', start: '/* ================= SIM V2 阶段 2 · 顾客 Agent（sandbox/customer/cust2.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= SIM V2 阶段 3 · 员工 Agent（sandbox/employee/emp3.js 拼入，务必与源文件同步改） ================= */' },
```

### 第 2 步：在 cust2.js 区块后插入 emp3.js 区块

```js
{ file: 'sandbox/employee/emp3.js', start: '/* ================= SIM V2 阶段 3 · 员工 Agent（sandbox/employee/emp3.js 拼入，务必与源文件同步改） ================= */', end: '/* ================= 七系统 · acquire/acquire.js（sandbox/acquire/acquire.js 拼入，务必与源文件同步改） ================= */' },
```

> 2026-12-10 v1.9 教训：前一区块的 end 标记就是后一区块的 start 标记，
> 加新区块必须同步改前一区块的 end，否则 build 会把新标记当旧块内容抹掉。
> 同文件编辑顺序执行，不可并行（并行编辑会互相覆盖丢失）。

## 3. twin.html：插入 emp3 区块标记行（1 行，集成组手动做）

`build-twin.mjs` 只替换**已存在**的起止标记之间的内容，不会自己造标记。
须先在 `twin.html` 里、acquire 区块起始标记行的**上一行**插入 emp3 标记行：

```
/* ================= SIM V2 阶段 3 · 员工 Agent（sandbox/employee/emp3.js 拼入，务必与源文件同步改） ================= */
```

位置锚点（v1.9 的 twin.html）：cust2.js 区块起始标记在约 21419 行，
acquire 区块起始标记在约 22309 行；emp3 标记行插在 acquire 标记行的上一行。
插完后跑构建，构建会把 `sandbox/employee/emp3.js` 的全部内容（含顶部常量区）
填进两个标记之间。

## 4. 构建与校验

```bash
cd ~/workspace/twin-repo
node scripts/build-twin.mjs --check   # 应报 [ok] twin.html is in sync；若报 [skip] marker not found，先做 §3
node scripts/build-twin.mjs           # 应报 [synced] updated N block(s) in twin.html
node scripts/build-twin.mjs --check   # 再跑一次，应报 [ok]
```

冒烟（拼版后必做，浏览器里实际调一次相关函数验证，不能只看构建成功）：

```js
// 在 twin.html 打开后的控制台逐条执行
typeof EMP3_READY           // true
typeof emp3Ensure           // 'function'
EMP3.cookMinFor({skill:70, fatigue:0}, 1)   // 7
GAME.sel.emp3Count          // 30（3 家详细店 × 10 人；全量世界为 68 店对应人数）
GAME.sel.emp3AvgFatigue     // 0–100 之间的数
GAME.sel.emp3CookAvgMin     // 3–18 之间的数（无当日数据时为 null）
```

## 5. 不在自动同步里的文件（手动同步，沿用既有约定）

`build-twin.mjs` 顶部的注释已说明：`store.js` / `delivery.js` / `save-cloud.js`
因首尾注释行与 twin.html 略有差异，未纳入自动同步——本次改动的
`store.js`（`GAME.sel` 加 4 个 emp3 薄代理、`setHealth` 记 `oldH` 并调
`emp3NoteHealth`）与 `delivery.js`（D1–D4，见 `EMP3-HOOKS.md`）须按既有
手动方式同步进 twin.html。`life.js` 同样不在 BLOCKS 里（本次改动：
`decideAndAct` 计划加 `storeId/goalKind/goalScore/_lastSeq` 并发
`emp.plan.created`、`advancePlans` A/B/C 步骤表与效果一字不动、每步发
`emp.act`、`lifeDayTick` §5 升级优先否则 `emp3PickRegionalTarget`），
也按既有手动方式同步。`sim.js` 与 `customer/customers.js` 在 BLOCKS 里，
走自动同步。`customer/cust2.js` 本次**无改动**（性能组改动已在镜像里，
同步时不要覆盖）。

## 6. 就绪旗与回退

- `EMP3_READY`：`emp3.js` 加载后置 `true`；`sim.js` / `delivery.js` /
  `life.js` / `customers.js` 的全部钩子都以 `typeof EMP3_READY !== 'undefined'
  && EMP3_READY`（或等价守卫）自守卫——`emp3.js` 未加载时全部回退旧行为，
  不抛错。
- 存档格式仍为 1（`TWIN_SAVE_FORMAT = 1`）；老存档（v1.9）读入时
  `emp3State()` 懒种子补齐 `sim2.emp3`（30 人/店），不丢档。

## 7. 已知未拼项（不在本次范围）

- `hq.js:969` 与 `immersion.js:975/1024/1043/1900` 的健康直写未改（范围外，
  见 `EMP3-HOOKS.md` §E）：这些写点不经过 `GAME.mut.stores.setHealth`，
  故不发 `store.health.drop` 穿越事件；慢性低健康由 `fin.daySummary` 快照兜底。
- 界面：`employee/emp3-ui.js` 与 `EMP3-UI-SPLICE.md` 由界面组另行拼版。
