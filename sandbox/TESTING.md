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

## 版本

- Playwright 1.65.1（Chromium 在 ~/.cache/ms-playwright）
- Vitest 5.1.2
- fast-check 4.11.0
