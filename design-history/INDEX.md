# 设计文档历史索引

用户 2026-12-16 定：每一版设计文档保留做历史记录。规则见 README.md。
归档自 v3.46 起；v3.46 之前版本的设计文档以当前源文件与 sandbox 清单登记，未逐版回溯快照（早期文档仍在源处，未丢失）。

## v3.46（2026-12-16 上线）
上线内容：地图建筑入口、门店临街外观层、汇报协作与跨中心晨会。测试 5229 项全过。
快照目录：`v346/`（6 份，与源文件 md5 一致）

| 文档 | 诞生 | 说明 |
|---|---|---|
| VIRTUAL-POPULATION-DESIGN.md | 2026-12-16（居民模拟长文定，v3.26 起落地） | 虚拟居民社会模拟：身份/职业/收入/偏好/社交/出行/消费，分层 LOD |
| ECONOMIC-FINANCIAL-ENGINE-DESIGN.md | 2026-12-16（金融长文定，v3.27 起落地） | 城市经济与金融引擎、完整虚拟证券市场、运行架构、工具章 |
| ORG-ARCHITECTURE-DESIGN.md | 2026-12-16（组织长文定，v3.28 起落地） | 集团组织架构+企业组织模拟引擎八模块 |
| STORE-OPERATIONS-ENGINE-DESIGN.md | 2026-12-16（门店长文定，v3.28 起落地） | 门店经营模拟引擎十二子系统、离散事件 |
| MARKETING-ENGINE-DESIGN.md | 2026-12-16（营销长文定，v3.30 起落地） | 企业营销模拟引擎十中心、居民分型反应、增量归因 |
| LOCAL-3D-SCENES-DESIGN.md | 2026-12-16（局部 3D 方案定，v3.46 起落地） | 局部高质量 3D+城市地图、交互细则、委托经营、模块化资产实例化 |

## sandbox 早期设计稿清单（v346 登记，未复制）
源在 `~/workspace/game-dev/sandbox/`，共 23 份，文件日期 2026-12-02 至 2026-12-11（诞生版本待核，以文件时间为准）：
ACQUIRE / AMAP / BACKEND / BANK / BRANDS / CAPITAL / COMPETITION / CREDIT / CRISIS / CUSTOMER / DELIVERY / DISH / FRANCHISE / IMMERSION / KITCHEN / MEMBER / PLATFORM / SIM / SIMV2 / VALUATION（均为 *-DESIGN.md），及 SIMV2-STAGE2/3/5-SPEC.md。
后续某版改动其中某份时，按规则快照进当版目录。

## v3.47（2026-12-16 上线）
上线内容：总部大堂前台电梯厅、董事长办公室、会议室独立空间（楼层切换），委托经营第一步（亲自管重点店/委托店长/委托区域经理与总部团队）。测试 5250 项全过。
快照目录：`v347/`（LOCAL-3D-SCENES-DESIGN.md，与源文件 md5 一致；其余设计文档本版无变动）

## 后续版本登记
（每版上线在此追加：版本、日期、上线内容、快照文档清单；无变动注明）
