/* twin v3.88 · 水电账单怎么传到账上（chain388b.js）：
 * 计量用量→五项金额哪头占大→占营收几成比上一张→到
 * 期待付压现金→查漏错峰机会成本，关系链供电水气公
 * 司-店长后厨-总部财务-客人，只读现账暂缺明说（不调
 * 三表账簿入口清洗、不拿预估冒充账单）；亲手查表查漏
 * 一轮或错峰用能排班（两步确认、只走公司现金 misc
 * 科目一处出口挂门店编号留单号凭证、同店隔三十天、
 * 拒绝零副作用、只记台账快照不改账单额用量到期日不
 * 替付账单、未受影响账单不动）；一个月回看对照。只
 * 看不落键、读档清洗防假记录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。天河店三十天账单
 * ¥18,000（电 ¥9,600/水 ¥3,480/气 ¥3,440/污水
 * ¥756/垃圾 ¥724），上一张 ¥15,000，贵了 ¥3,000；
 * 一天营收 ¥9,000，约占营收 6.7%，2026年12月18日
 * 到期。客村店账单 ¥9,000，2026年12月9日到期，约
 * 占营收 6%。查漏底钱 ¥900 + 跑动 ¥400 = ¥1,300，
 * 错峰 ¥700 + ¥300 = ¥1,000（天河单）；客村单错峰
 * ¥700 + ¥100 = ¥800。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'chain388b.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 'S1', name: '行无疆·天河店', city: '广州', status: '营业中',
      seats: 120, revenue: 9000, health: 80 },
    { id: 'S2', name: '行无疆·客村店', city: '广州', status: '营业中',
      seats: 80, revenue: 5000, health: 75 },
    { id: 'S3', name: '行无疆·旧店', city: '北京', status: '停业',
      seats: 60, revenue: 0, health: 50 }
  ];
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.utility354 = {
    v: 1, seq: 4, engagedDay: 150, stores: {}, log: [],
    stats: { issued: 4, paid: 2, supplemented: 0, refunded: 0 },
    bills: [
      { id: 'util354-2', storeId: 'S1', storeName: '行无疆·天河店',
        city: '广州', periodStartDay: 185, periodEndDay: 214, days: 30,
        issuedDay: 214, dueDay: 229, status: 'unpaid',
        totalYuan: 18000, accruedYuan: 0, diffYuan: 18000,
        settledYuan: 0, paidDay: 0, voucherNo: 'UT354-202612-0002',
        lines: [
          { kind: 'elec', name: '电费', unit: '度', usage: 8000,
            amountYuan: 9600, supplier: '广州供电公司' },
          { kind: 'water', name: '水费', unit: '吨', usage: 600,
            amountYuan: 3480, supplier: '广州自来水公司' },
          { kind: 'gas', name: '燃气费', unit: '立方米', usage: 800,
            amountYuan: 3440, supplier: '广州燃气公司' },
          { kind: 'sewage', name: '污水处理费', unit: '吨', usage: 540,
            amountYuan: 756, supplier: '广州水务集团' },
          { kind: 'garbage', name: '垃圾处理费', unit: '公斤', usage: 1448,
            amountYuan: 724, supplier: '广州环卫集团' }
        ] },
      { id: 'util354-3', storeId: 'S2', storeName: '行无疆·客村店',
        city: '广州', periodStartDay: 185, periodEndDay: 214, days: 30,
        issuedDay: 214, dueDay: 220, status: 'unpaid',
        totalYuan: 9000, accruedYuan: 0, diffYuan: 9000,
        settledYuan: 0, paidDay: 0, voucherNo: 'UT354-202612-0003',
        lines: [
          { kind: 'elec', name: '电费', unit: '度', usage: 4000,
            amountYuan: 4800, supplier: '广州供电公司' },
          { kind: 'water', name: '水费', unit: '吨', usage: 300,
            amountYuan: 1740, supplier: '广州自来水公司' },
          { kind: 'gas', name: '燃气费', unit: '立方米', usage: 400,
            amountYuan: 1720, supplier: '广州燃气公司' },
          { kind: 'sewage', name: '污水处理费', unit: '吨', usage: 270,
            amountYuan: 378, supplier: '广州水务集团' },
          { kind: 'garbage', name: '垃圾处理费', unit: '公斤', usage: 724,
            amountYuan: 362, supplier: '广州环卫集团' }
        ] },
      { id: 'util354-1', storeId: 'S1', storeName: '行无疆·天河店',
        city: '广州', periodStartDay: 155, periodEndDay: 184, days: 30,
        issuedDay: 184, dueDay: 199, status: 'paid',
        totalYuan: 15000, accruedYuan: 0, diffYuan: 15000,
        settledYuan: 15000, paidDay: 190, voucherNo: 'UT354-202611-0001',
        lines: [
          { kind: 'elec', name: '电费', unit: '度', usage: 7000,
            amountYuan: 8400, supplier: '广州供电公司' },
          { kind: 'water', name: '水费', unit: '吨', usage: 500,
            amountYuan: 2900, supplier: '广州自来水公司' },
          { kind: 'gas', name: '燃气费', unit: '立方米', usage: 700,
            amountYuan: 3010, supplier: '广州燃气公司' }
        ] },
      { id: 'util354-4', storeId: 'S3', storeName: '行无疆·旧店',
        city: '北京', periodStartDay: 171, periodEndDay: 200, days: 30,
        issuedDay: 200, dueDay: 215, status: 'paid',
        totalYuan: 3000, accruedYuan: 0, diffYuan: 3000,
        settledYuan: 3000, paidDay: 210, voucherNo: 'UT354-202611-0004',
        lines: [
          { kind: 'elec', name: '电费', unit: '度', usage: 2000,
            amountYuan: 2400, supplier: '北京供电公司' }
        ] }
    ]
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal,
  utility354: (GAME.state.cross && GAME.state.cross.utility354) || null,
  stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.chain388b)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：用量五项占营收到期待付现金，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `chain388bView('util354-2')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.rows[0].id).toBe('util354-3'); // 最近到期的排最前
  const sel = v.sel;
  expect(sel).toMatchObject({ id: 'util354-2', storeName: '行无疆·天河店',
    total: 18000, diffYuan: 18000, prevTotal: 15000, days: 30,
    dueDay: 229, status: 'unpaid', revSharePct: 6.7 });
  expect(sel.lines.elec).toMatchObject({ usage: 8000, amountYuan: 9600 });
  expect(v.group).toMatchObject({ billCount: 4, unpaidCount: 2,
    unpaidYuan: 27000, overdueCount: 0, paidCount: 2 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['bill', 'lines', 'share', 'pay', 'save', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('一共 ¥18,000');
  expect(chainText).toContain('2026年12月18日到期');
  expect(chainText).toContain('上一张账单 ¥15,000');
  expect(chainText).toContain('贵了 ¥3,000');
  expect(chainText).toContain('电费用了约 8,000 度、¥9,600');
  expect(chainText).toContain('最占大头的是电费');
  expect(chainText).toContain('约占营收 6.7%');
  expect(chainText).toContain('待付 ¥18,000');
  expect(chainText).toContain('付账走三表账簿原来那条路');
  expect(chainText).toContain('查表查漏一轮眼下要花 ¥1,300');
  expect(chainText).toContain('错峰用能排班花 ¥1,000');
  expect(chainText).toContain('供电自来水燃气公司按表计量出账');
  expect(chainText).toContain('总部财务盯到期日');
  expect(v.steps.leak).toMatchObject({ baseYuan: 900,
    subYuan: 400, totalYuan: 1300, can: true });
  expect(v.steps.shift).toMatchObject({ baseYuan: 700,
    subYuan: 300, totalYuan: 1000, can: true });
  const html = ev(g, 'chain388bCardHTML()');
  expect(html).toContain('▲ 哪张账单最近到期');
  expect(html).toContain('¥ 查表查漏一轮');
  expect(html).toContain('¥ 错峰用能排班');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '工作台', '指挥中心', '模型口径']) {
    expect(html).not.toContain(bad);
  }
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替三表账簿落键清洗
});

test('现账暂缺明说：账簿读不到不编，营收暂缺不冒充，付清单婉拒，逾期摆明', () => {
  const g = fresh();
  ev(g, `GAME.state.cross.utility354 = null;`);
  const v = J(g, `chain388bView()`);
  expect(v.known).toBe(false);
  expect(v.sel).toBeNull();
  expect(v.text).toContain('三表账簿还没对上');
  expect(v.missing.join('')).toContain('暂缺');
  const before = snap(g);
  const r = J(g, `chain388bHelp('util354-2', 'leak', true)`);
  expect(r.ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 日营收没登记：占营收暂缺；账单逾期摆明；付清的账单婉拒
  const g2 = fresh();
  ev(g2, `delete GAME.state.stores.list[1].revenue;
    GAME.state.cross.utility354.bills[1].dueDay = 210;`);
  const v2 = J(g2, `chain388bView('util354-3')`);
  expect(v2.sel.revSharePct).toBeNull();
  expect(v2.sel.overdueDays).toBe(4);
  expect(v2.sel.statusTxt).toContain('逾期 4 天没付');
  expect(v2.chain[2].text).toContain('一天营收暂缺');
  expect(v2.missing.join('')).toContain('一天营收');
  expect(v2.group.overdueCount).toBe(1);
  expect(v2.steps.shift.can).toBe(true);
  const before2 = snap(g2);
  const r2 = J(g2, `chain388bHelp('util354-1', 'leak', true)`);
  expect(r2.ok).toBe(false);
  expect(r2.msg).toContain('已经付清了');
  expect(snap(g2)).toEqual(before2);
  expect(hasKey(g2)).toBe(false);
});

test('亲手干预：两步确认、真扣现金记凭证、不改现账、别单不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `chain388bView('util354-3').sel`);
  const ask = J(g, `chain388bHelp('util354-2', 'leak')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(1300);
  expect(ask.msg).toContain('不改账单额与用量');
  expect(ask.msg).toContain('不替付账单');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `chain388bHelp('util354-2', '查表查漏一轮', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^SD-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'leak', billId: 'util354-2', storeId: 'S1',
    totalBefore: 18000, elecBefore: 9600, waterBefore: 3480,
    gasBefore: 3440, dueDayBefore: 229,
    baseYuan: 900, subYuan: 400, totalYuan: 1300 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 1300);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-1300 * 100);
  expect(String(hit.bizRef.id)).toBe('S1'); // 挂门店编号
  expect(hit.bizRef.type).toBe('chain388b');
  expect(J(g, 'GAME.state.cross.utility354')).toEqual(before.utility354);
  const otherAfter = J(g, `chain388bView('util354-3').sel`);
  expect(otherAfter).toEqual(otherBefore); // 未受影响账单不动
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `chain388bHelp('util354-2', 'shift', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别店不受这家冷却影响：客村单错峰照账单额算费
  const shift = J(g, `chain388bAct('shift', 'util354-3', true)`);
  expect(shift.ok).toBe(true);
  expect(shift.docNo).toMatch(/-002$/);
  expect(shift).toMatchObject({ totalBefore: 9000, elecBefore: 4800,
    waterBefore: 1740, gasBefore: 1720, dueDayBefore: 220,
    baseYuan: 700, subYuan: 100, totalYuan: 800 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, `chain388bView('util354-2')`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 2100 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('账单额办时¥18,000、眼下¥18,000');
  expect(hist.text).toContain('电费办时¥9,600、眼下¥9,600');
});

test('现金不够与假单拒绝零副作用；读档清洗假记录挤不掉真记录', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 500;');
  const poor = snap(g);
  const r1 = J(g, `chain388bHelp('util354-2', 'leak', true)`);
  expect(r1.ok).toBe(false);
  expect(r1.msg).toContain('还差');
  const r2 = J(g, `chain388bHelp('util354-999', 'leak', true)`);
  expect(r2.ok).toBe(false);
  expect(snap(g)).toEqual(poor);
  expect(hasKey(g)).toBe(false);

  ev(g, 'GAME.state.money.cash = 500000;');
  const real = J(g, `chain388bHelp('util354-2', 'leak', true)`);
  expect(real.ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.chain388b');
  // 塞假记录：同单号换店换种类、花费对不上、未来日子、假上回日子
  saved.entries.push(
    { kind: 'shift', storeId: 'S2', storeName: '行无疆·客村店',
      billId: 'util354-3', totalBefore: 18000,
      elecBefore: 4800, waterBefore: 1740, gasBefore: 1720,
      dueDayBefore: 220, baseYuan: 700, subYuan: 300, totalYuan: 1000,
      day: 214, docNo: real.docNo },
    { kind: 'leak', storeId: 'S1', storeName: '行无疆·天河店',
      billId: 'util354-2', totalBefore: 18000,
      elecBefore: 9600, waterBefore: 3480, gasBefore: 3440,
      dueDayBefore: 229, baseYuan: 900, subYuan: 9999, totalYuan: 10899,
      day: 214, docNo: 'SD-20261203-777' },
    { kind: 'leak', storeId: 'S1', storeName: '行无疆·天河店',
      billId: 'util354-2', totalBefore: 18000,
      elecBefore: 9600, waterBefore: 3480, gasBefore: 3440,
      dueDayBefore: 229, baseYuan: 900, subYuan: 400, totalYuan: 1300,
      day: 999, docNo: 'SD-20261203-778' });
  saved.stores = { S1: { storeId: 'S1', lastDay: 214, count: 99 },
    S2: { storeId: 'S2', lastDay: 214, count: 5 } };
  ev(g, `chain388bRestore(${JSON.stringify(saved)})`);
  const v = J(g, `chain388bView('util354-2')`);
  expect(v.history).toHaveLength(1);
  expect(v.history[0].docNo).toBe(real.docNo);
  expect(v.sel.helpCount).toBe(1);
  // 假上回日子堵不了客村店真干预
  const shift = J(g, `chain388bAct('shift', 'util354-3', true)`);
  expect(shift.ok).toBe(true);
  // 旧档传 undefined 清残留
  ev(g, 'chain388bRestore(undefined)');
  expect(hasKey(g)).toBe(false);
});
