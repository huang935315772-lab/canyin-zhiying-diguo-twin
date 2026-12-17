/* SIM V2 阶段 2 · 规格参考实现（测试侧，不含业务代码）：
 * 依据 SIMV2-STAGE2-SPEC.md §2 参数表，把效用 / 耐心 / 渠道 / 评价公式
 * 按规格字面写成纯函数，供 cust2-invariants.test.js 与 sim2-stage2.test.js
 * 共用。实现侧（customer/cust2.js）落地后，同一性质断言改走真实 CUST2
 * 入口；本文件的参考实现只用于“规格本身是否自洽”的性质测试与行为对照，
 * 不得当成实现的替身去拼版。
 * 常量名与值逐字取自规格 §2.3 / §2.4；与规格冲突时以规格为准。 */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
export const CUST2_PATH = path.join(SB, 'customer', 'cust2.js');
/** 代码开发组的 cust2.js 是否已落地（文件存在即视为落地，后续用 CUST2_READY 再确认）。 */
export const CUST2_AVAILABLE = fs.existsSync(CUST2_PATH);

export const SEGS = ['office', 'student', 'family', 'tourist'];

/* ---- §2.3 选店效用 ---- */
export const CUST2_TAU = 0.30;
export const CUST2_W_DIST = 0.8;
export const CUST2_W_PRICE = 2.0;
export const CUST2_W_REP = 0.03;
export const CUST2_W_QUEUE = 1.8;
export const SEG_PRICE_SENS = { office: 1.0, student: 1.8, family: 0.7, tourist: 0.4 };
export const RIVAL_PRICE_IDX = { yuechen: 1.15, weixiansheng: 0.85, laoguang: 0.95, diandou: 1.0 };
export const RIVAL_AFFIN = {
  yuechen: { office: 0.10, student: -0.10, family: 0.20, tourist: 0.30 },
  weixiansheng: { office: 0.10, student: 0.40, family: 0, tourist: -0.10 },
  laoguang: { office: 0.15, student: 0, family: 0.25, tourist: 0.10 },
  diandou: { office: 0.25, student: 0.10, family: 0, tourist: 0.15 },
};
export const DISH_TRIAL_BONUS = { office: 0.15, student: 0.40, family: 0.25, tourist: 0.40 };

/**
 * 参考效用（规格 §2.3 字面公式，2026-12-10 口径裁决：口碑项中心化）。
 * cand: { distKm, price, rep(本店分层口碑, 对手店传 null), queueRatio(本店 queue/qcap,
 *   对手店传 0.3 先验), dishTrial(bool), brandAdj(已钳 ±0.3 的品牌项), affin(对手客层亲和, 本店 0) }
 * 口碑项：U_REP = 0.03 × (rep − 65)；rep=65（中位）时为 0，rep=45 时为 −0.6；对手店 rep 为 null，本项为 0。
 */
export function refUtility(cand, seg) {
  const uDist = -CUST2_W_DIST * (cand.distKm || 0);
  const uPrice = -CUST2_W_PRICE * SEG_PRICE_SENS[seg] * ((cand.price || 1) - 1);
  const uRep = (typeof cand.rep === 'number') ? CUST2_W_REP * (cand.rep - 65) : 0;
  const uBrand = cand.brandAdj || 0;
  const uQueue = -CUST2_W_QUEUE * (typeof cand.queueRatio === 'number' ? cand.queueRatio : 0);
  const uDish = cand.dishTrial ? DISH_TRIAL_BONUS[seg] : 0;
  const uAffin = cand.affin || 0;
  return uDist + uPrice + uRep + uBrand + uQueue + uDish + uAffin;
}

/** 参考 logit 选择概率：P(i) = exp(U_i/TAU) / Σ exp(U_j/TAU)，和恒为 1。 */
export function refChooseProbs(cands, seg) {
  const us = cands.map(c => refUtility(c, seg) / CUST2_TAU);
  const m = Math.max(...us);
  const es = us.map(u => Math.exp(u - m));
  const s = es.reduce((a, b) => a + b, 0);
  return es.map(e => e / s);
}

/* ---- §2.4 耐心 / 渠道 / 评价 ---- */
export const CUST2_PATIENCE_MIN = { office: 10, student: 15, family: 18, tourist: 25 };
/** 耐心阈值 = 表值 × (0.8 + 0.4u)，u∈[0,1) 为顾客 RNG 流输出。 */
export function refPatienceMin(seg, u) { return CUST2_PATIENCE_MIN[seg] * (0.8 + 0.4 * u); }
export const CUST2_CHANNEL = {
  office: { dine: 0.45, deliv: 0.45, takeaway: 0.10 },
  student: { dine: 0.55, deliv: 0.30, takeaway: 0.15 },
  family: { dine: 0.80, deliv: 0.15, takeaway: 0.05 },
  tourist: { dine: 0.90, deliv: 0.05, takeaway: 0.05 },
};
export const SEG_HOUR_W = {
  lunchWd: { office: 1.6, student: 1.0, family: 0.7, tourist: 1.0 },
  dinner: { office: 1.0, student: 1.2, family: 1.4, tourist: 1.0 },
  weekend: { office: 0.4, student: 1.1, family: 1.5, tourist: 1.2 },
  night: { office: 0.5, student: 1.3, family: 0.8, tourist: 0.9 },
  other: { office: 1.0, student: 1.0, family: 1.0, tourist: 1.0 },
};
/** 评价星级（规格 §2.4 字面公式），返回值 ∈ {1,1.5,…,5}。 */
export function refReviewStars({ waitMin, priceFactor, seg, noise }) {
  const waitPenalty = Math.max(0, waitMin - 10) * 0.04;
  const pricePenalty = Math.max(0, (priceFactor || 1) - 1) * 1.0;
  const segBias = seg === 'student' ? 0.1 : seg === 'tourist' ? -0.1 : 0;
  const raw = 4.2 - waitPenalty - pricePenalty + segBias + (noise || 0);
  return Math.min(5, Math.max(1, Math.round(raw * 2) / 2));
}

/* ---- 在 vm 世界里探测 CUST2 的公开入口 ---- */
/** 候选纯函数名（规格未定名；实现侧须暴露其中至少一个可测入口，否则单调性无法对真实现断言）。 */
export const CUST2_PROB_CANDIDATES = [
  'CUST2.chooseProb', 'CUST2.utility', 'CUST2.util', 'CUST2.custUtility',
  'cust2Utility', 'cust2ChooseProb', 'CUST2.chooseProbs',
];
export const CUST2_CONST_CANDIDATES = ['CUST2_TAU', 'CUST2_W_DIST', 'CUST2_W_PRICE', 'CUST2_W_REP', 'CUST2_W_QUEUE'];
