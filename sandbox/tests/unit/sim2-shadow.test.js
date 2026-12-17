/* SIM V2 影子对账正式用例（工具见 sim2-shadow.js）：
 * 同种子跑 N 天，逐日断言「事件汇总 == lastSettle/报表口径 == 总账 journalDaily」逐分一致。
 * 跑法：npx vitest run tests/unit/sim2-shadow.test.js */
import { describe, it, expect } from 'vitest';
import { ev } from './harness.js';
import { createSim2World, shadowRun, shadowCheckLastSettle } from './sim2-shadow.js';

describe('影子对账（事件汇总 == 报表口径 == 总账）', () => {
  it('种子 42 跑 5 天：逐日对账全过，总账恒等式成立，balanceAt == 现金', () => {
    const g = createSim2World(42);
    const rep = shadowRun(g, 5);
    expect(rep.days.map(d => d.day)).toEqual([214, 215, 216, 217, 218]);
    expect(rep.failures).toEqual([]);
    expect(rep.ok).toBe(true);
    for (const d of rep.days) {
      expect(d.detStores).toBeGreaterThan(0);
      expect(d.aggStores).toBeGreaterThanOrEqual(60);
      expect(d.revC).toBeGreaterThan(0);
    }
  }, 120000);

  it('种子 7 跑 3 天：单日对账接口 shadowCheckLastSettle 独立可用', () => {
    const g = createSim2World(7);
    ev(g, 'SIM.tick(1440)');
    const r = shadowCheckLastSettle(g);
    expect(r.day).toBe(214);
    expect(r.failures).toEqual([]);
    expect(r.ok).toBe(true);
  }, 60000);
});
