# SPLICE-MAP-NATIONAL · 纯离线全国地图集成说明（交集成组）

> 状态：模块与原型层已完成并自测通过（2026-12-05），**未碰 twin-repo、未碰 prototype/twin.html**。拼装时序由制作人协调（可并入 v1.4 收尾或紧随其后单独发地图版）。台账：team-prep/PROGRESS-MAP.md；分项记录：team-prep/map/W1-TILES.md、W2-GEOBASE.md、W3-ENGINE.md、CHINA-TILE-INFO.md。

## 拼装清单（4 件）

1. **cityreal.js**（原型层文件，非拼接块）：`ui-framework/prototype/cityreal.js` 已是完成版（1458 行）。发布同步时整文件覆盖 twin-repo/cityreal.js 即可，twin.html 无需改动（boot 仍走 loadJs('cityreal.js')；托管模式下全国源地址自动拼为 `__MAP_BASE__ + 'maps/china.pmtiles'`，本地模式走 TILE_BASE 的 `/china/{z}/{x}/{y}.mvt`，8897 现有 serve 目录即 assets/maps、已含 china 文件）。
2. **china.pmtiles**（新资产）：`ui-framework/prototype/assets/maps/china.pmtiles`（68.9 MB）同步到 twin-repo/assets/maps/。单文件 <100 MB，GitHub 可直推。
3. **geobase.js**（新 sandbox 模块）：需在 build-twin.mjs 新增一个 BLOCK 把 `sandbox/geobase.js` 拼入 twin.html，位置须在 expand.js 所在块**之前**、且在 twin.html 内联脚本执行顺序上早于任何读 GEOBASE 的代码（expand 块与 boot 都在其后即可；cityreal 是 boot 时动态加载，天然在其后）。标记文案照其他块惯例：`/* ================= 地理校准表（sandbox/geobase.js 拼入，务必与源文件同步改） ================= */`。注意：geobase 不在场时 expand/cityreal 都有与校准表逐字一致的字面量兜底，不拼也不会错值，但拼了才是单一事实源，务必拼。
4. **手机端**：mobile.html 由 PC 版重提（build-mobile），cityreal.js 为共用文件、geobase 块随 twin 同步后按既有流程带过去；重提后跑一遍 mobile-verify 抽查地图打开与缩放。

## 拼后必跑

- `node scripts/build-twin.mjs --check`（在 ui-framework/prototype 下）确认同步。
- `sandbox/map-national-verify.mjs`：独立测试页版断言（图钉 8/8 与 MOCK 一致、双源在位、署名含 OpenStreetMap、pageerror 0）。拼入 twin 后请再对 twin.html 本体冒烟一次（开广州市、缩到全国档、点一座未进入城市标记、点一座已进入城市标记切城）。
- Vitest：tests/unit/geobase.test.js 已在套件内（与 expand/coords 共 25/25 已过），全套回归勿回退。

## 已知事项（集成时知悉，不阻塞）

- 全国底图 **maxzoom 8**（z9 单文件 193 MB 超 GitHub 硬限，实测降档）：引擎 natmap 源 maxzoom 已按 8 写死，图层靠 overzoom 衔接到 11.4；城市范围外 z>11.4 无底图（该档位只应出现在已进入城市内，城市瓦片覆盖）。若日后想补 z9–z11 全国细节，只能按区域拆多文件，另行立项。
- 验证三轮中有 1 轮出现 1 次间歇 pageerror（`reading 'coords'`，指向既有 pointAlong/道路采集竞态，不在本次新增代码路径内；最终轮为 0）。verify 脚本已带 stack 采集，复现时按 stack 定位，建议集成组顺手观察 twin 冒烟是否复现。
- 扩张存量店坐标不迁移：geobase 新口径只影响拼版后新开的扩张店（cityCoord 中心点变了），已落档门店坐标保持原值，存档格式仍为 1、无需迁移脚本。
- china.js 省级 SVG 示意图保留不动（城市总览面板与 L3 兜底仍用它）。
