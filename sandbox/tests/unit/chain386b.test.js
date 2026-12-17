/* twin v3.86 · 加盟店口碑怎么传到账上（chain386b.js）：
 * 巡店口碑→整改警告→牌子口碑招商→加盟商信心→月报
 * 数→月结权利金供货欠款现金，关系链加盟商-督导-街
 * 坊-想加盟的人，只读现账暂缺明说（不调加盟入口补种
 * 子清洗）；亲手督导陪改整改项或街坊试吃回访（两步
 * 确认、只走公司现金 misc 科目一处出口挂加盟店编号
 * 留单号凭证、同店隔三十天、拒绝零副作用、只记台账
 * 快照不改巡店分整改月结不替缴欠款、未受影响加盟店
 * 不动）；一个月回看对照。只看不落键、读档清洗防假
 * 记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。天河加盟店月报数
 * ¥200,000、巡店均分 58、警告 2 级、2 项整改（1 项
 * 逾期）、欠款 ¥35,000，上次月结权利金 ¥10,000、
 * 供货款 ¥60,000、实收 ¥35,000、欠缴 ¥35,000，加
 * 盟商满意度 52；海珠店月报数 ¥150,000、均分 82、
 * 无欠款。牌子口碑综合 70 分。陪改底钱 ¥1,800 +
 * 跑动 ¥2,000 = ¥3,800，试吃 ¥3,000 + ¥3,200 =
 * ¥6,200。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain386b.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.franchise = {
    enabled: true,
    partners: [
      { id: 'FRP1', satisfaction: 52, renewIntent: 40, contractEndDay: 1000 },
      { id: 'FRP2', satisfaction: 70, renewIntent: 65, contractEndDay: 1200 }
    ],
    stores: [
      { id: 'FRS1', partnerId: 'FRP1', name: '行无疆·天河加盟店',
        city: '广州', zone: '天河', brandName: '行无疆',
        partnerName: '陈国强', state: '营业中', disposition: '罚款整改',
        lastRev: 200000, estRev: 200000,
        inspectAvg: 58, inspectCount: 3, lastInspectDay: 200,
        warnLevel: 2, rectifyDue: 210, arrears: 35000,
        rectifyTasks: [
          { state: '已逾期', label: '出品标准' },
          { state: '待整改', label: '卫生' },
          { state: '已完成', label: '台账记录' }
        ],
        inspectHistory: [{ day: 200, score: 55, dimensions: [
          { label: '食品安全', pct: 80 }, { label: '出品标准', pct: 48 },
          { label: '服务', pct: 65 }, { label: '卫生', pct: 60 },
          { label: '台账记录', pct: 90 } ] }] },
      { id: 'FRS2', partnerId: 'FRP2', name: '行无疆·海珠加盟店',
        city: '广州', zone: '海珠', brandName: '行无疆',
        partnerName: '刘建军', state: '营业中', disposition: '合格',
        lastRev: 150000, estRev: 150000,
        inspectAvg: 82, inspectCount: 2, lastInspectDay: 205,
        warnLevel: 0, rectifyDue: 0, arrears: 0,
        rectifyTasks: [], inspectHistory: [] },
      { id: 'FRS3', partnerId: 'FRP2', name: '行无疆·旧加盟店',
        city: '广州', zone: '老城', brandName: '行无疆',
        partnerName: '刘建军', state: '停业整顿', disposition: '停业整顿',
        lastRev: 100000, inspectAvg: 45, inspectCount: 4,
        lastInspectDay: 190, warnLevel: 3, arrears: 0,
        rectifyTasks: [], inspectHistory: [] }
    ],
    settlements: { '202611': { day: 190, total: 86750, rows: [
      { storeId: 'FRS1', rev: 200000, royalty: 10000, supply: 60000,
        paid: 35000, arrears: 35000 },
      { storeId: 'FRS2', rev: 150000, royalty: 6750, supply: 45000,
        paid: 51750, arrears: 0 }
    ] } }
  };
  GAME.sel = GAME.sel || {};
  GAME.sel.brandRep = function (seg) {
    return { office: 72, student: 68, family: 75, tourist: 65 }[seg];
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  franchise: GAME.state.franchise || null,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain386b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：巡店整改品牌信心月报月结现金，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `chain386bView('FRS1')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.rows[0].name).toBe('行无疆·天河加盟店'); // 口碑最要紧排最前
  const sel = v.sel;
  expect(sel).toMatchObject({ id: 'FRS1', monthlyRev: 200000,
    inspectAvg: 58, inspectCount: 3, warnLevel: 2,
    openTaskCount: 2, overdueTaskCount: 1, arrears: 35000,
    satisfaction: 52, renewIntent: 40 });
  expect(sel.worstDim).toEqual({ label: '出品标准', pct: 48 });
  expect(sel.settle).toMatchObject({ rev: 200000, royalty: 10000,
    supply: 60000, paid: 35000, arrears: 35000 });
  expect(v.brand).toMatchObject({ avg: 70, min: 65, minLabel: '游客' });
  expect(v.group).toMatchObject({ openCount: 2,
    monthlyRevYuan: 350000, arrearsYuan: 35000,
    inspectedCount: 2, inspectedAvg: 70, warnedCount: 1,
    appealFactor: 0.97 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['inspect', 'rectify', 'brand', 'partner', 'monthly', 'settle', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('巡店均分 58 分');
  expect(chainText).toContain('最弱的是出品标准');
  expect(chainText).toContain('2 项整改还没改完');
  expect(chainText).toContain('摘牌警告挂到 2 级');
  expect(chainText).toContain('先记欠款不进现金');
  expect(chainText).toContain('综合约 70 分');
  expect(chainText).toContain('想加盟的人先观望');
  expect(chainText).toContain('加盟商陈国强满意度约 52 分');
  expect(chainText).toContain('一个月报数约 ¥200,000');
  expect(chainText).toContain('权利金 ¥10,000、供货款 ¥60,000，实收 ¥35,000');
  expect(chainText).toContain('督导陪改整改项眼下要花 ¥3,800');
  expect(chainText).toContain('街坊试吃回访花 ¥6,200');
  expect(chainText).toContain('总部督导巡店打分');
  expect(chainText).toContain('想加盟的人在旁边看着');
  expect(v.steps.accompany).toMatchObject({ baseYuan: 1800,
    subYuan: 2000, totalYuan: 3800, can: true });
  expect(v.steps.tasting).toMatchObject({ baseYuan: 3000,
    subYuan: 3200, totalYuan: 6200, can: true });
  const html = ev(g, 'chain386bCardHTML()');
  expect(html).toContain('▲ 哪家加盟店口碑最要紧');
  expect(html).toContain('¥ 督导陪改整改项');
  expect(html).toContain('¥ 街坊试吃回访');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '工作台', '指挥中心', '模型口径']) {
    expect(html).not.toContain(bad);
  }
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替加盟账落键清洗
});

test('现账暂缺明说：加盟账与口碑读不到不编，未巡店不陪改，停业店婉拒', () => {
  const g = fresh();
  ev(g, `GAME.state.franchise = null; GAME.sel.brandRep = undefined;`);
  const v = J(g, `chain386bView()`);
  expect(v.known).toBe(false);
  expect(v.sel).toBeNull();
  expect(v.text).toContain('加盟店的账还没对上');
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  const r = J(g, `chain386bHelp('FRS1', 'accompany', true)`);
  expect(r.ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 还没巡过店：陪改不凭空花钱，试吃照常可办；停业整顿店婉拒
  const g2 = fresh();
  ev(g2, `GAME.state.franchise.stores[1].inspectCount = 0;
    GAME.state.franchise.stores[1].inspectAvg = 0;`);
  const v2 = J(g2, `chain386bView('FRS2')`);
  expect(v2.sel.inspectAvg).toBeNull();
  expect(v2.chain[0].text).toContain('还没巡过店，巡店分暂缺');
  expect(v2.steps.accompany.can).toBe(false);
  expect(v2.steps.accompany.why).toContain('先巡店看清再陪改');
  expect(v2.steps.tasting.can).toBe(true);
  const before2 = snap(g2);
  const r2 = J(g2, `chain386bHelp('FRS2', 'accompany', true)`);
  expect(r2.ok).toBe(false);
  const r3 = J(g2, `chain386bHelp('FRS3', 'tasting', true)`);
  expect(r3.ok).toBe(false);
  expect(r3.msg).toContain('没在营业');
  expect(snap(g2)).toEqual(before2);
  expect(hasKey(g2)).toBe(false);
});

test('亲手干预：两步确认、真扣现金记凭证、不改现账、别店不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `chain386bView('FRS2').sel`);
  const ask = J(g, `chain386bHelp('FRS1', 'accompany')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(3800);
  expect(ask.msg).toContain('不改巡店分与整改任务');
  expect(ask.msg).toContain('不替加盟商缴欠款');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `chain386bHelp('FRS1', '督导陪改整改项', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^JM-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'accompany', monthlyRevBefore: 200000,
    inspectAvgBefore: 58, warnBefore: 2, arrearsBefore: 35000,
    satisfactionBefore: 52, brandAvgBefore: 70,
    baseYuan: 1800, subYuan: 2000, totalYuan: 3800 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3800);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-3800 * 100);
  expect(String(hit.bizRef.id)).toBe('FRS1'); // 挂加盟店编号
  expect(hit.bizRef.type).toBe('chain386b');
  expect(J(g, 'GAME.state.franchise')).toEqual(before.franchise);
  const otherAfter = J(g, `chain386bView('FRS2').sel`);
  expect(otherAfter).toEqual(otherBefore); // 未受影响加盟店不动
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `chain386bHelp('FRS1', 'tasting', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别店不受这家冷却影响：海珠店试吃照月报数算费
  const taste = J(g, `chain386bAct('tasting', 'FRS2', true)`);
  expect(taste.ok).toBe(true);
  expect(taste.docNo).toMatch(/-002$/);
  expect(taste).toMatchObject({ monthlyRevBefore: 150000,
    inspectAvgBefore: 82, warnBefore: 0, arrearsBefore: 0,
    satisfactionBefore: 70, brandAvgBefore: 70,
    baseYuan: 3000, subYuan: 2400, totalYuan: 5400 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, `chain386bView('FRS1')`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 9200 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('巡店均分办时58 分、眼下58 分');
  expect(hist.text).toContain('欠款办时¥35,000、眼下¥35,000');
});

test('现金不够与假店拒绝零副作用；读档清洗假记录挤不掉真记录', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 1000;');
  const poor = snap(g);
  const r1 = J(g, `chain386bHelp('FRS1', 'accompany', true)`);
  expect(r1.ok).toBe(false);
  expect(r1.msg).toContain('还差');
  const r2 = J(g, `chain386bHelp('FRS999', 'accompany', true)`);
  expect(r2.ok).toBe(false);
  expect(snap(g)).toEqual(poor);
  expect(hasKey(g)).toBe(false);

  ev(g, 'GAME.state.money.cash = 500000;');
  const real = J(g, `chain386bHelp('FRS1', 'accompany', true)`);
  expect(real.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain386b');
  // 塞假记录：同单号换店换种类、警告越界、花费对不上、未来日子、假上回日子
  saved.entries.push(
    { kind: 'tasting', storeId: 'FRS2', storeName: '假店',
      monthlyRevBefore: 200000, inspectAvgBefore: 82, warnBefore: 0,
      arrearsBefore: 0, satisfactionBefore: 70, brandAvgBefore: 70,
      baseYuan: 3000, subYuan: 3200, totalYuan: 6200,
      day: 214, docNo: real.docNo },
    { kind: 'accompany', storeId: 'FRS1', storeName: '行无疆·天河加盟店',
      monthlyRevBefore: 200000, inspectAvgBefore: 58, warnBefore: 9,
      arrearsBefore: 35000, satisfactionBefore: 52, brandAvgBefore: 70,
      baseYuan: 1800, subYuan: 2000, totalYuan: 3800,
      day: 214, docNo: 'JM-20261203-777' },
    { kind: 'accompany', storeId: 'FRS1', storeName: '行无疆·天河加盟店',
      monthlyRevBefore: 200000, inspectAvgBefore: 58, warnBefore: 2,
      arrearsBefore: 35000, satisfactionBefore: 52, brandAvgBefore: 70,
      baseYuan: 1800, subYuan: 9999, totalYuan: 11799,
      day: 214, docNo: 'JM-20261203-778' },
    { kind: 'accompany', storeId: 'FRS1', storeName: '行无疆·天河加盟店',
      monthlyRevBefore: 200000, inspectAvgBefore: 58, warnBefore: 2,
      arrearsBefore: 35000, satisfactionBefore: 52, brandAvgBefore: 70,
      baseYuan: 1800, subYuan: 2000, totalYuan: 3800,
      day: 999, docNo: 'JM-20261203-779' });
  saved.stores = { FRS1: { storeId: 'FRS1', lastDay: 214, count: 99 },
    FRS2: { storeId: 'FRS2', lastDay: 214, count: 5 } };
  ev(g, `chain386bRestore(${JSON.stringify(saved)})`);
  const v = J(g, `chain386bView('FRS1')`);
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe(real.docNo);
  expect(v.sel.helpCount).toBe(1);
  // 假上回日子堵不了海珠店真干预
  const taste = J(g, `chain386bAct('tasting', 'FRS2', true)`);
  expect(taste.ok).toBe(true);
  // 旧档传 undefined 清残留
  ev(g, 'chain386bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
});
