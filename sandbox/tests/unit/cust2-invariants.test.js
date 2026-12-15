/* SIM V2 阶段 2 · 参数与纯函数不变式（SIMV2-STAGE2-SPEC.md §2 / §6 D7 / §10 坑清单）。
 * 跑法：npx vitest run tests/unit/cust2-invariants.test.js
 * 分两层：
 *  (1) 规格参考层（常跑）：对 tests/unit/cust2-spec-ref.js 的规格字面公式做
 *      fast-check 性质断言——规格本身的单调性 / 归一 / 边界必须先自洽；
 *  (2) 真实现层（cust2.js 落地后激活）：核对实现侧顶层常量与规格值一致、
 *      源码 grep 自查（禁 Math.random / 禁 expectedTraffic 当需求人数 /
 *      逐客事件禁走 SIM._ev），以及 DISH_PHASE2_TRAFFIC 保持 false。
 * 实现文件不动；本文件只读 customer/cust2.js（若存在）。 */
import { test, expect, describe } from 'vitest';
import fc from 'fast-check';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createCustWorld, cust2Ready, cust2Available } from './sim2-shadow.js';
import {
  CUST2_AVAILABLE, CUST2_PATH, SEGS,
  CUST2_TAU, CUST2_W_DIST, CUST2_W_PRICE, CUST2_W_REP, CUST2_W_QUEUE,
  SEG_PRICE_SENS, RIVAL_PRICE_IDX, RIVAL_AFFIN, DISH_TRIAL_BONUS,
  CUST2_PATIENCE_MIN, CUST2_CHANNEL, SEG_HOUR_W,
  refUtility, refChooseProbs, refPatienceMin, refReviewStars,
} from './cust2-spec-ref.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');

/* 任意候选集生成器：2–5 家候选店，每家带规格量纲内的字段。 */
const candArb = fc.record({
  distKm: fc.double({ min: 0, max: 3, noNaN: true }),
  price: fc.constantFrom(0.85, 0.9, 1.0, 1.1, 1.15),
  rep: fc.integer({ min: 30, max: 92 }),
  queueRatio: fc.double({ min: 0, max: 1.5, noNaN: true }),
  dishTrial: fc.boolean(),
  brandAdj: fc.double({ min: -0.3, max: 0.3, noNaN: true }),
  affin: fc.double({ min: -0.4, max: 0.4, noNaN: true }),
});
const candsArb = fc.array(candArb, { minLength: 2, maxLength: 5 });
const segArb = fc.constantFrom(...SEGS);

/* ================= (1) 规格参考层：单调性（§2.3 硬约束，D7） ================= */
describe('效用单调性（规格参考实现，fast-check）', () => {
  test('价格升 → 被选概率不升（任意候选集 / 客层）', () => {
    fc.assert(fc.property(candsArb, segArb, fc.integer({ min: 0, max: 4 }), (cands, seg, i) => {
      const idx = i % cands.length;
      const base = refChooseProbs(cands, seg)[idx];
      const raised = cands.map((c, j) => (j === idx ? { ...c, price: Math.min(1.3, c.price + 0.1) } : c));
      const after = refChooseProbs(raised, seg)[idx];
      return after <= base + 1e-12;
    }), { numRuns: 200 });
  });

  test('排队长 → 被选概率不升（任意候选集 / 客层）', () => {
    fc.assert(fc.property(candsArb, segArb, fc.integer({ min: 0, max: 4 }), (cands, seg, i) => {
      const idx = i % cands.length;
      const base = refChooseProbs(cands, seg)[idx];
      const longer = cands.map((c, j) => (j === idx ? { ...c, queueRatio: c.queueRatio + 0.5 } : c));
      const after = refChooseProbs(longer, seg)[idx];
      return after <= base + 1e-12;
    }), { numRuns: 200 });
  });

  test('口碑升 → 被选概率不降（任意候选集 / 客层）', () => {
    fc.assert(fc.property(candsArb, segArb, fc.integer({ min: 0, max: 4 }), (cands, seg, i) => {
      const idx = i % cands.length;
      const base = refChooseProbs(cands, seg)[idx];
      const better = cands.map((c, j) => (j === idx ? { ...c, rep: Math.min(100, c.rep + 10) } : c));
      const after = refChooseProbs(better, seg)[idx];
      return after >= base - 1e-12;
    }), { numRuns: 200 });
  });

  test('距离远 → 被选概率不升（任意候选集 / 客层）', () => {
    fc.assert(fc.property(candsArb, segArb, fc.integer({ min: 0, max: 4 }), (cands, seg, i) => {
      const idx = i % cands.length;
      const base = refChooseProbs(cands, seg)[idx];
      const farther = cands.map((c, j) => (j === idx ? { ...c, distKm: c.distKm + 0.5 } : c));
      const after = refChooseProbs(farther, seg)[idx];
      return after <= base + 1e-12;
    }), { numRuns: 200 });
  });

  test('任意候选集下概率和恒为 1（D7）', () => {
    fc.assert(fc.property(candsArb, segArb, (cands, seg) => {
      const ps = refChooseProbs(cands, seg);
      return Math.abs(ps.reduce((a, b) => a + b, 0) - 1) < 1e-9 && ps.every(p => p >= 0 && p <= 1);
    }), { numRuns: 200 });
  });

  test('温度 TAU=0.30：效用差 0.3 ≈ 选择比 e 倍；差 1.0 时强店权重约 96%（不许一家吸走全部）', () => {
    const two = [{ distKm: 0, price: 1, rep: 65, queueRatio: 0, dishTrial: false, brandAdj: 0, affin: 0 }];
    const strong = { ...two[0], rep: 75 }; // 效用差 0.03×10 = 0.3
    const [pS, pW] = refChooseProbs([strong, two[0]], 'office');
    expect(pS / pW).toBeCloseTo(Math.E, 9);
    const muchStronger = { ...two[0], rep: 65 + 100 / 3 }; // 效用差 ≈ 1.0
    const [p2] = refChooseProbs([muchStronger, two[0]], 'office');
    expect(p2).toBeGreaterThan(0.9);
    expect(p2).toBeLessThan(0.99); // 弱店仍有尾巴
  });

  test('口碑项中心化（2026-12-10 裁决）：U_REP = 0.03×(rep−65)，对手店为 0', () => {
    const base = { distKm: 0, price: 1, rep: 65, queueRatio: 0, dishTrial: false, brandAdj: 0, affin: 0 };
    expect(refUtility(base, 'office')).toBeCloseTo(0, 9); // 中位 65 时口碑项为 0
    expect(refUtility({ ...base, rep: 45 }, 'office')).toBeCloseTo(-0.6, 9); // 夹具店 rep=45 时为 −0.6
    expect(refUtility({ ...base, rep: null }, 'office')).toBeCloseTo(0, 9); // 对手店无 rep，本项为 0（中位先验）
    expect(refUtility({ ...base, rep: 85 }, 'office')).toBeCloseTo(0.6, 9);
    // 中心化只平移绝对值，不改变口碑差：rep 65 vs 45 的效用 gap 仍为 0.6，TAU 标定不受影响
    expect(refUtility(base, 'office') - refUtility({ ...base, rep: 45 }, 'office')).toBeCloseTo(0.6, 9);
  });

  test('价格敏感分层：同等涨价下学生扣分 > 上班族 > 游客（1.8 / 1.0 / 0.4）', () => {
    const base = { distKm: 0.5, price: 1.0, rep: 65, queueRatio: 0, dishTrial: false, brandAdj: 0, affin: 0 };
    const up = { ...base, price: 1.15 };
    const dStudent = refUtility(base, 'student') - refUtility(up, 'student');
    const dOffice = refUtility(base, 'office') - refUtility(up, 'office');
    const dTourist = refUtility(base, 'tourist') - refUtility(up, 'tourist');
    expect(dStudent).toBeCloseTo(2.0 * 1.8 * 0.15, 9);
    expect(dOffice).toBeCloseTo(2.0 * 1.0 * 0.15, 9);
    expect(dTourist).toBeCloseTo(2.0 * 0.4 * 0.15, 9);
    expect(dStudent).toBeGreaterThan(dOffice);
    expect(dOffice).toBeGreaterThan(dTourist);
  });

  test('排队惩罚量级：排满（ratio 1.0）扣 1.8，约等于口碑差 60 分（W_QUEUE=1.8 / W_REP=0.03）', () => {
    const base = { distKm: 0, price: 1, rep: 65, queueRatio: 0, dishTrial: false, brandAdj: 0, affin: 0 };
    expect(refUtility(base, 'office') - refUtility({ ...base, queueRatio: 1 }, 'office')).toBeCloseTo(1.8, 9);
    expect(refUtility({ ...base, rep: 125 }, 'office') - refUtility(base, 'office')).toBeCloseTo(1.8, 9);
  });
});

/* ================= (1) 耐心 / 渠道 / 评价 / 时段权重 ================= */
describe('耐心 / 渠道 / 评价（规格参考实现）', () => {
  test('耐心基数：上班族 10 / 学生 15 / 家庭 18 / 游客 25 分钟，个体抖动 ±20%', () => {
    expect(CUST2_PATIENCE_MIN).toEqual({ office: 10, student: 15, family: 18, tourist: 25 });
    for (const s of SEGS) {
      expect(refPatienceMin(s, 0)).toBeCloseTo(CUST2_PATIENCE_MIN[s] * 0.8, 9);
      expect(refPatienceMin(s, 1)).toBeCloseTo(CUST2_PATIENCE_MIN[s] * 1.2, 9);
      expect(refPatienceMin(s, 0.5)).toBe(CUST2_PATIENCE_MIN[s]);
    }
    // 上班族耐心（10）与口碑域出餐慢线（16 分钟）拉开：排队等 10 分钟就走，不必等到出餐慢
    expect(CUST2_PATIENCE_MIN.office).toBeLessThan(16);
  });

  test('渠道占比每层和为 1；上班族外卖占比最高、游客基本不点外卖', () => {
    for (const s of SEGS) {
      const c = CUST2_CHANNEL[s];
      expect(c.dine + c.deliv + c.takeaway).toBeCloseTo(1, 12);
    }
    expect(CUST2_CHANNEL.office.deliv).toBe(0.45);
    expect(CUST2_CHANNEL.tourist.deliv).toBe(0.05);
    expect(CUST2_CHANNEL.family.dine).toBe(0.80);
    // 全店外卖占比落在 0.25–0.35 区间（按全市平均构成 32/18/32/18 加权）
    const avg = { office: 0.32, student: 0.18, family: 0.32, tourist: 0.18 };
    const delivAvg = SEGS.reduce((n, s) => n + avg[s] * CUST2_CHANNEL[s].deliv, 0);
    expect(delivAvg).toBeGreaterThanOrEqual(0.25);
    expect(delivAvg).toBeLessThanOrEqual(0.35);
  });

  test('时段客层权重：午市上班族 1.6、周末上班族 0.4 / 家庭 1.5（CUSTOMER §5.2 已定口径）', () => {
    expect(SEG_HOUR_W.lunchWd.office).toBe(1.6);
    expect(SEG_HOUR_W.weekend.office).toBe(0.4);
    expect(SEG_HOUR_W.weekend.family).toBe(1.5);
    expect(SEG_HOUR_W.other.office).toBe(1.0);
  });

  test('评价星级：等候惩罚只在 10 分钟后起算、涨价扣星、档位 0.5、钳 1–5（fast-check）', () => {
    fc.assert(fc.property(
      fc.integer({ min: 0, max: 60 }), fc.constantFrom(0.85, 1.0, 1.1, 1.15), segArb,
      fc.double({ min: -0.3, max: 0.3, noNaN: true }),
      (waitMin, priceFactor, seg, noise) => {
        const s = refReviewStars({ waitMin, priceFactor, seg, noise });
        return s >= 1 && s <= 5 && Math.abs(s * 2 - Math.round(s * 2)) < 1e-9;
      }), { numRuns: 200 });
    // 等 10 分钟以内不扣等候分；等 20 分钟扣 0.4 星但 3.8 按 0.5 档取整为 4.0；等 30 分钟扣 0.8 星 → 3.5
    expect(refReviewStars({ waitMin: 10, priceFactor: 1, seg: 'office', noise: 0 })).toBe(4.0);
    expect(refReviewStars({ waitMin: 20, priceFactor: 1, seg: 'office', noise: 0 })).toBe(4.0);
    expect(refReviewStars({ waitMin: 30, priceFactor: 1, seg: 'office', noise: 0 })).toBe(3.5);
    expect(refReviewStars({ waitMin: 0, priceFactor: 1.15, seg: 'office', noise: 0 })).toBe(4.0);
  });

  test('对手亲和与价格档：粤陈记 1.15 / 味先生 0.85 / 老广记 0.95 / 点都德 1.0；味先生抢学生（+0.40）', () => {
    expect(RIVAL_PRICE_IDX).toEqual({ yuechen: 1.15, weixiansheng: 0.85, laoguang: 0.95, diandou: 1.0 });
    expect(RIVAL_AFFIN.weixiansheng.student).toBe(0.40);
    expect(RIVAL_AFFIN.yuechen.tourist).toBe(0.30);
    expect(SEG_PRICE_SENS).toEqual({ office: 1.0, student: 1.8, family: 0.7, tourist: 0.4 });
    expect(DISH_TRIAL_BONUS).toEqual({ office: 0.15, student: 0.40, family: 0.25, tourist: 0.40 });
    expect(CUST2_TAU).toBe(0.30);
    expect(CUST2_W_DIST).toBe(0.8);
    expect(CUST2_W_PRICE).toBe(2.0);
    expect(CUST2_W_REP).toBe(0.03);
    expect(CUST2_W_QUEUE).toBe(1.8);
  });
});

/* ================= (2) 真实现层：常量 / 源码自查 / 开关（落地后激活） ================= */
describe.skipIf(!CUST2_AVAILABLE)('实现侧常量与源码自查（cust2.js 已落地）', () => {
  test('顶层常量与规格值一致（CUST2_* 一个地方改数）', () => {
    const g = createCustWorld(42);
    expect(cust2Ready(g)).toBe(true);
    expect(ev(g, 'CUST2_TAU')).toBe(0.30);
    expect(ev(g, 'CUST2_W_DIST')).toBe(0.8);
    expect(ev(g, 'CUST2_W_PRICE')).toBe(2.0);
    expect(ev(g, 'CUST2_W_REP')).toBe(0.03);
    expect(ev(g, 'CUST2_W_QUEUE')).toBe(1.8);
    expect(ev(g, 'typeof CUST2_READY')).toBe('boolean');
    expect(ev(g, 'CUST2_READY')).toBe(true);
  });

  test('源码自查 §10：无 Math.random、无 Date.now()、不复用 expectedTraffic 当需求人数', () => {
    const src = fs.readFileSync(CUST2_PATH, 'utf8');
    expect(src).not.toMatch(/Math\.random\s*\(/);
    expect(src).not.toMatch(/Date\.now\s*\(/);
    // 需求基数须走 custDemandBase；expectedTraffic 只许出现在注释与对照说明里
    const codeLines = src.split('\n').filter(l => !l.trim().startsWith('//') && !l.trim().startsWith('*'));
    const expRefs = codeLines.filter(l => l.includes('expectedTraffic'));
    expect(expRefs.length).toBe(0);
    expect(src).toMatch(/custDemandBase/);
    expect(src).toMatch(/CUST2_READY/);
  });

  test('源码自查 §10-①：逐客事件禁走 SIM._ev()（除 cust.daySummary 一处 Tier A 外）', () => {
    const src = fs.readFileSync(CUST2_PATH, 'utf8');
    const hits = src.split('\n')
      .map((l, i) => ({ l, i: i + 1 }))
      .filter(({ l }) => l.includes('SIM._ev(') && !l.trim().startsWith('//') && !l.trim().startsWith('*'));
    // 唯一允许的是 cust.daySummary 的 Tier A 写入
    expect(hits.every(({ l }) => l.includes('daySummary'))).toBe(true);
    expect(hits.length).toBeLessThanOrEqual(1);
    expect(src).toMatch(/_evB|recordTierB/); // 须有 Tier B 专写通道
  });

  test('DISH_PHASE2_TRAFFIC 保持 false（§3.3：爆款拉动是总量项，本批只做分布）', () => {
    const g = createCustWorld(42);
    expect(ev(g, 'DISH_PHASE2_TRAFFIC')).toBe(false);
  });
});

describe('菜品二期开关（常跑，与 cust2 落地无关）', () => {
  test('DISH_PHASE2_TRAFFIC 保持 false', () => {
    const g = createCustWorld(42);
    expect(ev(g, 'typeof DISH_PHASE2_TRAFFIC')).toBe('boolean');
    expect(ev(g, 'DISH_PHASE2_TRAFFIC')).toBe(false);
  });
});
