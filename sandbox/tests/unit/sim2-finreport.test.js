/* S4 自检（SIM V2 阶段 4）：finreport 数据层逐分对账。
 * 跑法：cd ~/workspace/game-dev/sandbox && npx vitest run tests/unit/sim2-finreport.test.js
 * 或由测试组拷入 tests/unit/ 后随全套跑。 */
import { describe, it, expect } from 'vitest';
import { createGame, ev, put } from './harness.js';

function setup() {
  const ctx = createGame();
  // SIM 桩：_taxYm 走 store.js 的 gameDate 唯一锚点；cashHistory 给 2026-10 的真实日汇总
  put(ctx, 'SIM', null);
  ev(ctx, `
    SIM = {
      day: 214,
      today: { rev: 0 },
      lastSettle: null,
      _taxYm: function (day) { var dt = gameDate(day); var m = dt.getMonth() + 1; return { y: dt.getFullYear(), m: m, q: Math.ceil(m / 3), ym: dt.getFullYear() + '-' + String(m).padStart(2, '0') }; },
      cashHistory: [
        { day: 152, rev: 80000, profit: 6000, cash: 200000 },
        { day: 153, rev: 82000, profit: 6500, cash: 206500 },
      ],
    };
    // 总账：期初 265700 元 = 26570000 分
    GAME.state.money.openingC = 26570000;
    GAME.state.money.journal = [];
    GAME.state.money.journalDaily = {
      // 2026-11（day 182..211）：给一点账目，验证仍被 live 快照优先覆盖
      190: { inC: 900000, outC: 500000, byAcct: { rev_store: 900000, food: -300000, labor: -200000 } },
      // 2026-12（day 212..）：当月无快照，靠 journalDaily 拼月
      212: { inC: 1000000, outC: 620000, byAcct: { rev_store: 950000, rev_dlv: 50000, food: -350000, labor: -180000, rent: -60000, util: -30000 } },
      213: { inC: 1100000, outC: 700000, byAcct: { rev_store: 1100000, food: -380000, labor: -180000, rent: -60000, util: -30000, tax: -50000 } },
    };
    // finance 月度快照：2026-11 已定格（live）
    GAME.state.valuation = { finHistory: [
      { ym: '2026-11', days: 30, source: 'live', group: { revC: 30000000, foodC: 11000000, rentC: 2500000, laborStoreC: 6000000, laborHqC: 2000000, utilC: 1800000, delivCostC: 400000, taxPaidC: 700000 } },
    ], adjustments: [], paramSets: [], reports: [], compTx: [], openingBS: null };
  `);
  return ctx;
}

describe('finreport 真实数据层（阶段 4 自检）', () => {
  it('当月（无快照）由 journalDaily 逐日拼月，逐分一致', () => {
    const ctx = setup();
    const rows = ev(ctx, `finLedgerMonths(2026, '2026-12')`);
    const dec = rows.find(r => r.ym === '2026-12');
    expect(dec.source).toBe('journal');
    expect(dec.days).toBe(2);
    expect(dec.revC).toBe(950000 + 50000 + 1100000);
    expect(dec.foodC).toBe(350000 + 380000);
    expect(dec.laborC).toBe(360000);
    expect(dec.opsC).toBe(120000 + 60000 + 0);
    expect(dec.taxC).toBe(50000);
    expect(dec.netC).toBe(dec.revC - dec.foodC - dec.laborC - dec.opsC - dec.taxC);
  });
  it('已定格月份优先读 finance 快照（覆盖同月 journal）', () => {
    const ctx = setup();
    const rows = ev(ctx, `finLedgerMonths(2026, '2026-12')`);
    const nov = rows.find(r => r.ym === '2026-11');
    expect(nov.source).toBe('snapshot');
    expect(nov.revC).toBe(30000000);
    expect(nov.laborC).toBe(6000000 + 2000000);
    expect(nov.netC).toBe(30000000 - 11000000 - 8000000 - (2500000 + 1800000 + 400000) - 700000);
  });
  it('上线前月份由 cashHistory 回填：只有营收/净利，明细为 null 且标估算', () => {
    const ctx = setup();
    const rows = ev(ctx, `finLedgerMonths(2026, '2026-12')`);
    const oct = rows.find(r => r.ym === '2026-10');
    expect(oct).toBeTruthy();
    expect(oct.source).toBe('estimate');
    expect(oct.revC).toBe((80000 + 82000) * 100);
    expect(oct.netC).toBe((6000 + 6500) * 100);
    expect(oct.foodC).toBeNull();
    // 无任何账目的月份不出现在表里（不编数）
    expect(rows.find(r => r.ym === '2026-01')).toBeUndefined();
  });
  it('累计营收 == 总账营收科目逐分合计', () => {
    const ctx = setup();
    expect(ev(ctx, `finTotalRevC()`)).toBe(900000 + 950000 + 50000 + 1100000);
  });
  it('日级序列现金连续：末日现金 == 期初 + Σ(inC-outC)', () => {
    const ctx = setup();
    const s = ev(ctx, `finLedgerDailySeries(30)`);
    const j = s.filter(r => r.source === 'journal');
    expect(j.length).toBe(3);
    const last = j[j.length - 1];
    expect(last.day).toBe(213);
    expect(last.cashC).toBe(26570000 + (900000 - 500000) + (1000000 - 620000) + (1100000 - 700000));
    const d212 = j.find(r => r.day === 212);
    expect(d212.revC).toBe(1000000);
    expect(d212.profitC).toBe(1000000 - (350000 + 180000 + 60000 + 30000));
  });
});
