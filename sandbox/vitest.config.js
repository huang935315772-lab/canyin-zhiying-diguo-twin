import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['tests/unit/**/*.test.js'],
    environment: 'node',
    testTimeout: 30000,
    // 测试文件串行跑：本机是共享 1.5 核 VM，8 worker 并行时 sim-perf 的墙钟预算
    // 会被邻进程抢占膨胀 2–3 倍（68 店中位数 72ms → 196–237ms），测到的不是引擎本身；
    // 套件小（8 个文件），串行只多几秒。
    fileParallelism: false,
  },
});
