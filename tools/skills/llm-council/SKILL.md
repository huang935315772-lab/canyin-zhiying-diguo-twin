---
name: llm-council
description: LLM Council 智囊团审议团。重要设计/决策前召集多模型三阶段审议：独立意见、匿名互评排名、主席综合裁决。审议脚本走 Gemini 免费档四视角，顾问团共七家按分工出方案、写代码与审查，不绑卡。
---

# LLM Council 智囊团审议团

仿 Karpathy llm-council 三阶段审议模式。顾问团 2026-12-18 定版七家（Gemini/DeepSeek/LongCat/千问/智谱/Kimi/蚂蚁百灵），GPT/Groq/腾讯混元不接。治理制度见 ~/workspace/game-dev/design-history/MULTI-MODEL-GOVERNANCE.md：单一事实来源、模块修改权限、独立测试、统一验收，架构不因模型建议反复推翻，审议不投票、以运行结果与测试数据为准。

## 用法

审议脚本只跑 Gemini 四视角加主席，走已接好的 Gemini 免费档：

```bash
python3 ~/workspace/custom-skills/llm-council/bin/council.py "议题" --context "背景（脱敏最小化，不发整库业务数据）"
```

其余顾问按下面分工用各自 helper 单独调用，结论与审议结果一并综合。

## 审议成员（脚本内）

- 经营派 gemini-3.5-flash：真实餐饮经营逻辑、现金流、成本、可落地
- 玩法派 gemini-3.6-flash：玩法、沉浸、玩家动作与后果
- 风控派 gemini-2.5-flash：漏洞、双计、刷分、数值失衡
- 体验派 gemini-3.1-flash-lite：玩家体验、界面清晰
- 主席 gemini-3.5-flash：综合裁决

## 顾问团分工（2026-12-18 用户定）

- Gemini：多视角审议，即上面的审议脚本。
- DeepSeek：与 Gemini 一块做顾问并写日常模块/测试/链条卡（custom.deepseek，helper ~/workspace/custom-connectors/custom.deepseek/bin/deepseek.py ask deepseek-flash / deepseek-v4-pro）。账号需充值，当前余额不足，充值前不调用。
- LongCat：做顾问并写一部分代码，看图改 UI/前端/长任务（helper ~/workspace/custom-connectors/custom.longcat/bin/longcat.py，LongCat-2.5，已实测可用）。
- 千问：复杂代码/跨系统因果链/仓库审计/架构重构（helper ~/workspace/custom-connectors/custom.qwen/bin/qwen.py ask qwen4-max，贵只啃硬骨头）。
- 智谱：GLM-5.4 强模型交叉审查/千问替补，经百炼调用（qwen.py ask glm-5.4，实测可用）。
- Kimi：K3.1 Pro 最硬长程代码与复杂 3D 场景，经百炼调用（qwen.py ask kimi-k3.1-pro，实测可用，输出贵慎用）；与百灵在建模上互为审查/替补。
- 蚂蚁百灵：Ling-3.2-flash 专管 3D 建模（Blender 脚本/参考图转三维/资产原型），蚂蚁直连（custom.ant-ling，helper ~/workspace/custom-connectors/custom.ant-ling/bin/antling.py，实测可用；百炼未开通），渲染验收归建模组。

## 规则

- 审议与顾问结论不完全采纳，结合游戏实际调整，汇报简述采纳/否决。
- 各家写的代码都须过游戏测试与深查，开发方不许自宣布成功，集成与验收归小小与集成/测试组。
- 调用前脱敏最小化，不发业务整库数据。
- 模型高峰 503 时脚本自动重试；成员不足如实报告，不编造审议结果。
- 游戏每版设计前可用审议团替代单 Gemini 顾问；重要决策（新系统方向、数值口径）优先召集。
- 余额规则（2026-12-18 用户定）：模型没余额先不要调用以免欠费；报余额不足立即停用该模型、如实标注、不重试，充值确认后才恢复。

## 参考

- ~/workspace/game-dev/design-history/MULTI-MODEL-GOVERNANCE.md：多模型治理制度全文，分配外部模型工作前用 muse.read 打开。
- ~/workspace/custom-connectors/custom.qwen/CONNECTOR.md：千问/智谱/Kimi 的百炼调用方法与报错处理。
- ~/workspace/custom-connectors/custom.ant-ling/CONNECTOR.md：蚂蚁百灵直连调用方法与报错处理。
- ~/workspace/custom-connectors/custom.deepseek/CONNECTOR.md 与 ~/workspace/custom-connectors/custom.longcat/CONNECTOR.md：DeepSeek、LongCat 的调用方法与余额状态。
