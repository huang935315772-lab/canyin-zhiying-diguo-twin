# 代码质量工具（2026-12-19 用户批准安装）

适配《餐饮直营帝国》原生 HTML + CSS + JavaScript 架构（非 TypeScript、非 React）。
规则从宽起步，只查真问题；不全量格式化、不批量修存量报错，深查版逐批消化。

| 工具 | 版本 | 用途 | 怎么跑（在 game-dev/sandbox） |
|---|---|---|---|
| ESLint | 10.17.0 | 查代码质量与潜在错误（未定义变量、重复键、不可达代码等） | `./node_modules/.bin/eslint <文件或目录>`，配置 `eslint.config.mjs` |
| Prettier | 3.10.3 | 统一格式，消除多模型格式差异 | `./node_modules/.bin/prettier --check <文件>`，配置 `.prettierrc.json`；新写代码过一遍，存量不全量重排 |
| Semgrep | 1.190.0 | 查危险代码模式与安全问题 | `PATH=~/workspace/tools/semgrep-pkg/bin:$PATH PYTHONPATH=~/workspace/tools/semgrep-pkg semgrep --config p/javascript --metrics=off <文件或目录>` |
| Knip | 6.57.0 | 查未使用文件、无效导入、重复导出 | `./node_modules/.bin/knip`，配置 `knip.json` |
| dependency-cruiser | 18.9.1 | 查模块依赖、循环依赖、架构边界 | `./node_modules/.bin/depcruise --validate .dependency-cruiser.cjs <目录>` |

## 不装的两个

- **Ajv 不装**：项目已有 Zod 做数据结构验证（门店账簿、合同、员工、库存、财务交易输入的数据契约），功能重叠。
- **JSDoc 不装工具**：它是注释写法规范，写代码时用 `@param`/`@returns` 标注函数输入输出类型，让各模型准确理解接口，不迁移 TypeScript。

## 试跑记录（2026-12-19，装后小范围验证，未修复）

- ESLint 跑 `store.js`：114 条警告、0 错误（多为未使用变量类）。
- Prettier 检查 `store.js`：格式不合规（预期内，存量未重排）。
- dependency-cruiser 跑 `capital/`：3 个模块、0 依赖边（该目录模块靠全局拼接而非 import，循环依赖需在 import 化模块上查）。
- Knip 全项目：约 430 个未使用文件提示（入口只配了测试文件，量级供深查参考，逐个核实再删）。
- Semgrep 跑 `store.js`（p/javascript 68 条规则）：0 发现。
