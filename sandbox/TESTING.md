# 测试流程（餐饮直营帝国 · twin 原型）

每个游戏模块做完后，都按下面流程测一遍再交付。工具：Playwright（端到端冒烟）+ Vitest（单元测试）+ fast-check（属性测试）。

## 一键跑全部

```bash
cd ~/workspace/game-dev/sandbox
./test-all.sh
```

脚本会依次做三件事，全部通过退出 0，任一失败退出 1：

1. **检查服务**：curl 8896（twin 页面服务）、8897（PMTiles 瓦片服务）；死了就自动用 nohup 重启，日志在 /tmp/twin-8896.log、/tmp/twin-8897.log。
2. **单元测试**：`npx vitest run`，跑 `tests/unit/` 下全部测试。
3. **端到端冒烟**：`node tests/e2e/twin-smoke.mjs`，真实 Chromium 打开 twin.html。

## 单独跑

```bash
npx vitest run                          # 全部单元测试
npx vitest run tests/unit/talent.test.js # 只跑某一个模块
node tests/e2e/twin-smoke.mjs          # 只跑冒烟（需 8896/8897 在跑）
```

## 两套测试测什么

| 套件 | 位置 | 原理 | 覆盖 |
|---|---|---|---|
| 单元 + 属性测试 | `tests/unit/` | 把 `sandbox/*.js` 源码原样加载进 node:vm 沙箱，用桩提供浏览器全局量（gDay、gMin、BIZ、$、document、window 等），直接调函数断言 | deptEffLive、stageFactor、computeIntent、apprLevels、projPr、holdBudget、collabScore 的取值范围与单调性；扩编/加薪/C 类经理升级等真实业务流程 |
| 端到端冒烟 | `tests/e2e/twin-smoke.mjs` | Playwright 真实浏览器打开 twin.html，依次点左侧 9 个导航、打开企业生态页签、进入部门工作台，全程收 pageerror 与 console error | 页面加载零报错、每个面板都渲染出内容、工作台能打开 |

## 出问题怎么定位

- **单元测试失败**：看 Vitest 输出的文件名与行号（`tests/unit/<模块>.test.js:行`），失败的断言就是出问题的函数；用 `tests/unit/harness.js` 的 `createGame()` 在 Node 里单步复现（见 `TEST-RUN.md` 里的例子）。
- **冒烟失败**：看脚本打印的 ❌ 项（哪个导航/页签没渲染），再看 `tests/e2e/last-failure-*.png` 截图；pageerror 的原文会打印在汇总里。
- **地图相关失败**：先确认 8896/8897 在跑（`curl -s -o /dev/null -w '%{http_code}' http://127.0.0.1:8896/twin.html` 应为 200；8897 应为 204）。

## 给新模块加测试

1. **单元测试**：在 `tests/unit/` 新建 `<模块>.test.js`，开头 `const g = createGame()`（beforeEach 里新建，保证互不干扰）；函数断言用 `ev(g, '函数名(参数)')`；取值范围类断言优先用 fast-check 属性测试（见 talent.test.js 里的 `fc.assert(fc.property(...))` 写法）。
2. **冒烟**：新面板/新页签在 `tests/e2e/twin-smoke.mjs` 的导航循环或专段里加一段：点开 → 断言 `#sheetBody` 包含关键文案。
3. **只修测试发现的真实 bug**：修源码时同步改 `sandbox/*.js` 与 `ui-framework/prototype/twin.html`（两者是同一份逻辑的两个副本），改完重跑 `./test-all.sh` 直到全过。
4. 跑完后把结果记进 `tests/TEST-RUN.md`（日期、通过数、修掉的问题）。

## 全面自检已知清单怎么更新（audit-known-list.json）

全面自检（`tests/unit/v271-audit.test.js`）会扫描 sandbox 源码，逐类和
`tests/unit/audit-known-list.json` 对账。清单是已知遗留的**唯一登记处**：
不要再把已知项写回测试断言里，也不要靠改扫描口径、加排除名单让巡检变绿。
每项只有 `key` 与 `why` 两个字段，`items` 按 `key` 排序、不重复。

### 先跑普通巡检，看清红的是什么

```bash
cd ~/workspace/game-dev/sandbox
npx vitest run tests/unit/v271-audit.test.js
```

普通巡检**绝不写文件**。变红分两种，处理完全不同，先逐项分清再动手：

- **「新增未登记」**：源码里新出现的孤儿标记、未注册入口或违规文案。
  **先修源码**——绝大多数新增项是真问题（入口没接上、文案违规、标记没人读），
  修好就不用登记。只有确认它确实是已知遗留（例如动态拼接发出、静态扫描
  认不出的假阳性，或功能未上线前有意不注册的入口），才登记到对应类别。
- **「已消失旧登记」**：登记项在源码里已不存在。先核实是真修好了
  （看扫描统计没塌、grep 确认源码里确实没了），而不是扫描器坏了或
  同一问题改名/搬家藏了起来：改名后仍是遗留的，按新增项重新登记并写
  新 `why`；真修好的，把该项从清单删掉，不要留着充数，也不要为了
  「清单别变短」保留过期项。

### 新增项的 why 必填，且要写得能复核

`why` 为空巡检直接变红，这是故意的：自动生成也好、手工登记也好，
没写清理由就不许过。合格的 `why` 要回答三件事：

1. **为什么容忍它**：它为什么不是 bug（假阳性的成因、未上线的原因等）；
2. **凭什么确认**：核实过什么（哪条动态拼接、哪处 onclick 直调）；
3. **什么时候删**：什么条件满足后本项应被清掉（如「上市接线注册后删本项」）。

「已知问题」「先这样」「待处理」这类话不算理由，人工复核时按未填处理。
不同项不要复制同一句 `why` 批量过关；说不清为什么容忍的，就不要登记，
让巡检保持红并上报，而不是登记吞掉。

### AUDIT_KNOWN_UPDATE=1 何时可用

```bash
AUDIT_KNOWN_UPDATE=1 npx vitest run tests/unit/v271-audit.test.js -t 已知清单对账
```

它只做机械活：按扫描结果重写清单（已消失项自动清掉、存活项保留原
`why`、新增项自动登记但 `why` 留空、排序去重）。可用时机只有一种：
**你已经逐项看过普通巡检的红、逐项决定了修源码还是登记、决定了哪些
旧登记该删**，剩下只是把清单文件重排对齐。以下情况不许用：

- 巡检一红就先跑它「让它变绿」——那是把新问题吞进清单；
- 没读过新增/消失逐项清单，或新增项还没决定修还是登记；
- 放在 CI、test-all 或任何自动流程里常开——它会掩盖回归；
- 跑完不补 `why`、不看 diff 就交付（`why` 为空巡检仍红，本来就过不了）。

### 更新后复跑与人工复核（缺一不可）

1. 给每个新增项补齐 `why`（按上面三件事写）；自动生成清掉的旧登记，
   逐项确认确实是修好了，不是改名藏匿或扫描口径变化误清。
2. `git diff tests/unit/audit-known-list.json` 逐行看：只有预期的类别
   增减、没有无关类别被顺带改动、没有未知类别被自动生成悄悄丢掉、
   每类项数变化和你的决定对得上。
3. 不带环境变量复跑 `npx vitest run tests/unit/v271-audit.test.js`，
   必须全绿（格式校验、逐类对账、与 v270 手写清单交叉核对都在里面）。
   交叉核对红了说明两边漂移：以 `audit-known-list.json` 为准同步
   v270-audit 的手写清单，或确认哪边过期——不要改交叉核对本身绕过去。
4. 再跑受影响模块的测试（修了源码的，跑那个模块的用例），交付前按
   上面流程跑 `./test-all.sh`。
5. 在交付汇报里写清：新增登记了什么、`why` 是什么、删了哪些旧登记、
   用没用自动生成。清单变化要能被下一个人复核，而不是只剩一个绿勾。

新增巡检类别时顺序反过来：先在 `v271-audit.test.js` 的 `CATEGORIES`
里登记扫描口径，再在清单里加同名类别并写「说明」；没有扫描口径的
登记等于没人巡检，校验会直接拦下。

## 版本

- Playwright 1.65.1（Chromium 在 ~/.cache/ms-playwright）
- Vitest 5.1.2
- fast-check 4.11.0

## 镜像规则（sandbox → twin-repo/sandbox）

事实源是 `~/workspace/game-dev/sandbox/`；`~/workspace/twin-repo/sandbox/`
是仓库镜像。`build-twin.mjs` 读的是**仓库镜像**，不是事实源——只改事实源
不镜像，拼版会静默用旧文件（或报「已是最新」），改动等于没进生产。

必镜像（新增或改动后、拼版/发版前，同路径复制并核对 md5 一致）：

1. **生产源码**：`build-twin.mjs` BLOCKS 清单里的每一个 `sandbox/*.js`
   （含子目录），以及清单外但被 twin.html 直接拼入/引用的源码。
   给 BLOCKS 加新区块时，源文件与 twin.html 起始标记、镜像三者同批到位。
2. **单元测试**：`tests/unit/` 全部（含 harness 与清单 json），
   仓库侧须能独立跑同一套 vitest。
3. **e2e verify 必镜像**：`tests/e2e/` 下用作验收的 verify / smoke 脚本
   （如 `twin-smoke.mjs`、各版 `*-verify.mjs`）新增或改动必须镜像；
   只在本地跑过的验收，仓库里没有脚本就等于不可复现、不算验收证据。
4. **设计历史**：`design-history/INDEX.md` 与每版快照目录，
   本地与仓库两边同批补齐（缺一段 INDEX 也算漂移）。

不镜像：截图与失败图（`last-failure-*.png` 等）、日志、audit/bench/
probe/diag 一次性探针、本地设计草稿。历史存量未镜像文件不批量搬运，
只按上面四类在新增/改动时逐个补齐。

核对方法：对必镜像文件逐个 `md5sum` 两边比对（或 `diff -q`），
不一致先同步镜像再拼版；拼版后三方（事实源、镜像、twin.html 区块）
内容一致才算上线。
