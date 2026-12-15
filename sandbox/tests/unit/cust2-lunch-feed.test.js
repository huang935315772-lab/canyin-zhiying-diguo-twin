/* 午市动态阈值验收（SIMV2-STAGE2-SPEC §5.2 / CUST2-UI-SPLICE.md §3）。
 * 阈值 CUST2UI_FEED_LUNCH_LOST = 5（2026-12-10 v2.0 由 20 下调）：
 * 自然经营 5 种子 × 7 天共 105 店日午市流失恒为 0（另 30 店日座位 20/40 对照亦全 0），
 * 座位压到 2 的极端挤压下 15 店日午市流失均值 7.0、最大 10——20 在该分布上恒不可达，
 * 动态永不触发；阈值 5 时自然经营 0/135 店日触发、座位 2 时 13/15 店日触发。
 * 探针：/tmp/probe-v20-lunch-e2.mjs（自然分布）/ /tmp/probe-v20-squeeze.mjs（挤压量级）。
 * 跑法：npx vitest run tests/unit/cust2-lunch-feed.test.js */
import { describe, test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { runInContext } from 'node:vm';
import { createCustWorld } from './sim2-shadow.js';
import { ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function makeWorld(seed) {
  const g = createCustWorld(seed);
  runInContext(fs.readFileSync(path.join(SB, 'customer', 'cust2-ui.js'), 'utf8'), g, { filename: 'cust2-ui.js' });
  return g;
}

describe('午市动态：lunchFeedCheck 阈值 5', () => {
  test('边界：午市流失 5 人不发、6 人发一条（只认 lunchLost，不拿全天流失冒充）', () => {
    const g = makeWorld(42);
    expect(J(g, 'CUST2UI.lunchFeedCheck(214)')).toEqual([]); // 无当日统计 → 不发
    ev(g, `GAME.state.sim2.cust.dayStats[214] = {
      1: { lunchLost: 5, lunch: 50 },
      2: { lunchLost: 6, lunch: 40, lost: 30 },
      3: { lunchLost: 0, lunch: 20 } }`);
    const hits = J(g, 'CUST2UI.lunchFeedCheck(214)');
    expect(hits.length).toBe(1);
    expect(String(hits[0].storeId)).toBe('2');
    expect(hits[0].lostLunch).toBe(6);
    expect(hits[0].storeName).toContain('广州2店');
    expect(hits[0].text).toContain('午市');
  }, 60000);

  test('自然经营 7 天：午市动态一次不触发（阈值 5 下仍无误报）', () => {
    let totalHits = 0;
    for (const seed of [42, 7]) {
      const g = makeWorld(seed);
      for (let d = 0; d < 7; d++) {
        const day = 214 + d;
        ev(g, 'SIM.tick(1440)');
        totalHits += J(g, `CUST2UI.lunchFeedCheck(${day})`).length;
      }
    }
    console.log('[lunch-feed] 自然经营 2 种子 × 7 天午市动态触发', totalHits, '次');
    expect(totalHits).toBe(0);
  }, 120000);

  test('极端挤压（座位 2）5 天：午市动态至少触发 2 天（阈值 20 时 0 天；v2.96 天气咬合后单日流失随天气浮动，窗口放宽到 5 天）', () => {
    const g = makeWorld(42);
    ev(g, `(() => { const st = SIM.data.stores().find(s => s.id === 1); st.seats = 2; return true; })()`);
    let hitDays = 0;
    const losts = [];
    for (let d = 0; d < 5; d++) {
      const day = 214 + d;
      ev(g, 'SIM.tick(1440)');
      const ds = J(g, `(GAME.state.sim2.cust.dayStats[${day}] || {})[1] || {}`);
      losts.push(ds.lunchLost || 0);
      if (J(g, `CUST2UI.lunchFeedCheck(${day})`).length > 0) hitDays++;
    }
    console.log('[lunch-feed] 座位 2 时 5 天午市流失', losts.join('/'), '触发', hitDays, '天');
    expect(hitDays).toBeGreaterThanOrEqual(2);
  }, 120000);
});
