# 地图配送网络 · 拼接说明（给集成工人）

## 结论先行

- **本模块没有拼进 twin.html，也没有直接写过 twin.html**（grep `DeliveryMap|dmRider|dmRoute|dmCityInfo|dmDeliveryState` 在 twin.html 里是 0 处）。
- 拼 twin.html 只跑一个脚本：`python3 splice-delivery-map.py`（本目录）。脚本做完内存编辑、断言计数后一次写盘，中途失败不写盘。
- 拼完必跑：`cd sandbox && ./test-all.sh && node tests/e2e/delivery-map.mjs`。
- **不要推 twin 仓库**（推送由集成工人统一做）。

## 拼接脚本做的事（共 4 步，见 splice-delivery-map.py）

1. **CSS**：`#dmCtl`（顶栏城市按钮 + 配送开关 + 城市菜单）样式，接在 `#rotateHint button` 规则后。
2. **源码**：`sandbox/delivery-map.js` 全文（含顶部常量 `DM_CITIES / DM_OSRM_TABLE / DM_ROAD_FACTOR` 等，必须一起拼，只拼函数会报 ReferenceError），插在 `/* ---- map boot` 之前。
3. **sel**：不加。`GAME.sel.deliv*` 已在 store.js 与 twin.html 里，本模块只直读 `GAME.state.delivery`，不走 sel。
4. **接线**：`bootMap` 里广州开图后 `DeliveryMap.attach(); DeliveryMap.bindCityreal(); DeliveryMap.mountControls(document.getElementById('top'));`；2 秒刷新间隔追加 `DeliveryMap.refresh()`。

## 前置状态（2026-12-03 08:09 之后，twin.html 已被第 ② 步改过）

- 第 ② 步已把 `delivery.js` 全文拼进 twin.html（`function deliveryTick` 约 3970 行、`DELIV_PROVIDERS` 等均在），并加了 `GAME.sel.deliv* / GAME.mut.delivery.*` 与导航 `['delivery', 'truck', '配送', '']`。
- twin.html 当前 544,204 字节、最后改动 08:09:45——与 `sandbox/delivery.js` 的改动时间 08:09:41 只差 4 秒，是第 ② 步拼接留下的，不是本模块。
- 基础工人报的 “+76KB 非他改动”与本模块无关：本模块的 33,333 字节从未进过 twin.html；+76KB 的构成需集成工人用 git diff 核对（twin 仓库侧），就地只能确认 twin.html 里已有 delivery.js 全文 + store.js 配送域 + 配送导航与配送界面。

## 已知交叉问题（集成工人一并处理，不属本模块）

- `twin-smoke.mjs` 的导航表还是旧 9 项，第 ② 步加了第 6 位「配送」导航后，按序号点的冒烟从「营销活动」起全部错位一格（9/14 通过）。修法：冒烟导航表里补 `['delivery', '配送']` 一项。
- `test-all.sh` 全量跑时 `sim-perf.test.js` 的墙钟预算偶发超标（483ms vs 100ms）；单跑 7/7 通过，是机器争用抖动，vitest.config 注释里已有说明。
- 切城后 twin 外壳的「天河商圈」卡片（`#tradeCard`）与右侧「城市总览」仍显示广州数据：那是外壳的广州专属卡片，不随切城变，不属本模块；切城只换地图、门店与配送数据。

## 拼后验证（本模块已验证过的内容，拼后重跑一遍）

- 单元：`npx vitest run tests/unit/delivery-map.test.js`（17 项：距离表、区域判定、图层开关、城市表、骑手插值；fast-check 随机起终点）。
- 浏览器：`node tests/e2e/delivery-map.mjs`（26 项，零 pageerror；截图 `ui-framework/desktop-shots/93-delivery-map-{riders,routes,zones,shenzhen,shanghai}.png`）。
- 注意：e2e 脚本已做幂等——`DeliveryMap` 已在页内时跳过注入与挂载，只做断言与截图；拼前拼后都能跑。
- 文案：新增界面文字（`广州 ▾ / 配送` + 城市菜单）已逐行读过，无架构术语与功能清单式副标题；e2e 里有禁词断言。

## 文件产出清单（本模块，第 ③ 步地图部分）

| 文件 | 说明 |
|---|---|
| `sandbox/delivery-map.js`（33,326 字节） | 地图配送图层：骑手标记、配送路线、配送区域、交通可视化、城市切换；OSRM 烘焙表 21 对在内 |
| `sandbox/tests/unit/delivery-map.test.js` | 单元 + fast-check，17 项 |
| `sandbox/tests/e2e/delivery-map.mjs` | Playwright 验证，26 项 + 5 张截图 |
| `sandbox/splice-delivery-map.py` | 拼接脚本（未运行） |
| `sandbox/SPLICE-DELIVERY-MAP.md` | 本说明 |
| `ui-framework/desktop-shots/93-delivery-map-{riders,routes,zones,shenzhen,shanghai}.png` | 浏览器截图为证 |
| `tools/osrm-gz/` | 烘焙工具与记录：`guangdong-latest.osm.pbf`（176MB）、extract/contract 日志、`bake-table.mjs`、`validate-table.mjs`、`baked-table.txt` |
