# 餐饮直营帝国 · 桌面端数字孪生指挥中心（v1.0）

这是「餐饮直营帝国」的桌面端独立游戏（Tycoon UI / twin）：以真实城市地图为底的 3D 数字孪生 + 实时经营指挥中心。v1.0 为独立产品、独立编号，与手机游戏分开。

- 手机游戏仓库：https://github.com/huang935315772-lab/canyin-zhiying-diguo（单文件游戏，V23 为当前发布版，与本仓库无关）
- 本仓库是桌面端独立游戏：`twin.html` 为当前主界面；`desktop.html` 为早期 v3 备份；`sandbox/` 为各系统模块源码与测试。

## 目录结构

```
twin.html                  # 主界面：数字孪生指挥中心（v1.0 入口）
index.html                 # 手机端 Tycoon UI 原型（旧版）
desktop.html               # 桌面框架 v3 备份
desktop-v3-backup.html     # 同上备份
data.js / cityreal.js      # 门店数据、真实地图引擎
china.js / city2d.js / city3d.js / live3d.js / hq3d.js / deskscene.js
assets/                    # 地图数据（assets/maps/ 35 城 PMTiles，约 117MB）、
                           # 3D 模型、场景视频、图片
vendor/                    # 第三方库本地 bundle（MapLibre、ECharts 等）
DESIGN.md                  # Tycoon UI 设计文档（手机端框架）
DESKTOP-DESIGN.md          # 桌面端设计文档（当前 twin 状态，v5）
sandbox/                   # 模块源码（store/hq/wb/expand/cross/appr/proj/talent/life/sim）
                           # + 测试（Vitest + fast-check + Playwright）
```

游戏内容：顶栏（品牌/现金/门店/时钟倍速）、左栏 9 个入口（城市地图/门店管理/经营分析/总部管理/供应链/人才管理/营销活动/城市发展/系统设置）、总部 13 大中心与部门工作台、扩张计划 8 站流程、8 大跨部门系统、审批引擎、项目管理、人才与员工生态、中央数据仓 GAME、实时模拟引擎 SIM、昼夜自动切换、本地存档（`twin_save_v1`，格式版本 1）、固定 3.85% 公司经营贷。品牌：行无疆，公司：行无疆餐饮管理有限公司。开局：68 家店、广州 8 家详细店、188 名总部员工、起始现金 ¥265,700、第 214 天。

## 本地运行

地图瓦片需支持 HTTP Range 请求，不能直接双击打开。需起两个本地服务（端口 8896/8897）：

```bash
# 1) 页面服务：从仓库根目录起 rangeserver，服务 twin.html
node sandbox/rangeserver.mjs . 8896

# 2) 瓦片服务：pmtiles serve 出 assets/maps
pmtiles serve --port=8897 --cors='*' assets/maps
```

`pmtiles` 二进制不在仓库内（本机在 `~/workspace/game-dev/tools/pmtiles-bin/pmtiles`，由 go-pmtiles 提供）。两个服务都起来后打开 http://127.0.0.1:8896/twin.html。

## 测试

```bash
cd sandbox
npm install   # 首次：装 Playwright / Vitest / fast-check（node_modules 不进仓库）
./test-all.sh # 一键：检查 8896/8897 → Vitest 单元测试 → Playwright 冒烟
```

注意：`test-all.sh` 的自动启动服务部分按原 game-dev 目录结构写（`$ROOT/ui-framework/prototype` 与 `$ROOT/tools/pmtiles-bin/pmtiles`）。在本仓库里请先按上面命令手动启动 8896/8897，服务已在跑时脚本会跳过自动启动，直接跑单元测试与冒烟。详细流程见 `sandbox/TESTING.md`。

## 状态

- 已公开，GitHub Pages 已开通，在线游玩：https://huang935315772-lab.github.io/canyin-zhiying-diguo-twin/twin.html（首次加载需下载约 68MB 广州地图数据，等 60 秒以上地图才出现）。
- v1.0：本地存档 + 固定 3.85% 公司经营贷已上线；云存档是否接 Supabase 待定。
