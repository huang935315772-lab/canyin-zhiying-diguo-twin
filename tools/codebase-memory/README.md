# codebase-memory-mcp（2026-12-19 用户定装）
代码知识图谱工具，索引仓库供 AI 查调用链/影响范围，省 token。
- 二进制：bin/codebase-memory-mcp（v0.13.0，MIT，纯本地）
- 用法：./bin/codebase-memory-mcp cli <tool> '<json>'，如 index_repository / search_graph / trace_path
- 索引游戏 sandbox 时因协调员正在改文件被中止，待版本间隙重试索引
