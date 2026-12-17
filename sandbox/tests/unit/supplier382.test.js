/* twin v3.82 · 供应商账期怎么传到账上（supplier382.js）：
 * 应付/逾期/到期→账期与合作优待→采购价账期价差→现
 * 金周转→信用关系，只读现账；亲手提前对账排付款表或
 * 登门稳账期关系（两步确认、只走公司现金 misc 科目一
 * 处出口挂供应商编号留单号凭证、同家隔三十天、拒绝零
 * 副作用、只记台账快照不付应付不改账期不改关系、未
 * 受影响供应商不动）；一个月回看对照。只看不落键、读
 * 档清洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。白云肉联账期 45 天、合
 * 作优待加 7 天实际 52 天，应付 ¥202,000（逾期
 * ¥82,000 含罚息 ¥2,000、七天内到期 ¥120,000），关
 * 系 75 分；五花肉行情 ¥20、价格指数 1.02，到手价
 * ¥20.51、现款价 ¥19.78，账期价差贵 0.56%。江南果
 * 菜账期 30 天、应付 ¥80,000；珠江水产现款现货、不
 * 欠货款。全公司应付 ¥282,000、三十天内到期
 * ¥232,000，营业店日营收 ¥15,000，应付约 18.8 天营
 * 收。对账排表办事费底钱 ¥1,800 + 跑动 ¥800 =
 * ¥2,600，登门稳关系 ¥1,500 + ¥500 = ¥2,000。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'supplier382.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', status: '营业中', mgr: '陈小梅',
      lastDay: { revenue: 9000, orders: 240 } },
    { id: 2, name: '行无疆·客村店', status: '营业中', mgr: '李强',
      lastDay: { revenue: 6000, orders: 200 } },
    { id: 3, name: '行无疆·旧店', status: '停业', mgr: '刘洋',
      lastDay: { revenue: 3000, orders: 100 } }
  ];
  GAME.state.kitchen = {
    suppliers: [
      { id: 'sup-meat', name: '白云肉联食品', cat: '肉类',
        inv: '五花肉（冷鲜）', priceIdx: 1.02, onTime: 99, tier: '主力',
        alt: '顺德食材供应', termsDays: 45, partnerLevel: 1, rel: 75,
        qualityScore: 95, strikes: 0, status: '在供',
        earlyPay: { rate: 0.02, windowDays: 10 },
        totalOrdered: 900000, totalPaid: 698000 },
      { id: 'sup-veg', name: '江南果菜批发', cat: '蔬菜',
        inv: '青菜（时令）', priceIdx: 0.98, onTime: 97, tier: '主力',
        alt: '江南果菜', termsDays: 30, partnerLevel: 0, rel: 68,
        qualityScore: 93, strikes: 1, status: '在供' },
      { id: 'sup-sea', name: '珠江水产', cat: '水产',
        inv: '冻品虾仁', priceIdx: 1.05, onTime: 96, tier: '合作',
        alt: '南沙水产', termsDays: 0, partnerLevel: 0, rel: 40,
        qualityScore: 92, strikes: 0, status: '在供' }
    ],
    supply: { payables: [
      { id: 'pay1', supId: 'sup-meat', supName: '白云肉联食品',
        amount: 120000, lateFee: 0, createdDay: 175, dueDay: 220,
        state: '待付', note: '五花肉（冷鲜）货款' },
      { id: 'pay2', supId: 'sup-meat', supName: '白云肉联食品',
        amount: 80000, lateFee: 2000, createdDay: 155, dueDay: 200,
        state: '逾期', note: '五花肉（冷鲜）货款' },
      { id: 'pay3', supId: 'sup-veg', supName: '江南果菜批发',
        amount: 50000, lateFee: 0, createdDay: 220, dueDay: 250,
        state: '待付', note: '青菜（时令）货款' },
      { id: 'pay4', supId: 'sup-veg', supName: '江南果菜批发',
        amount: 30000, lateFee: 0, createdDay: 210, dueDay: 240,
        state: '待付', note: '青菜（时令）货款' },
      { id: 'pay5', supId: 'sup-meat', supName: '白云肉联食品',
        amount: 60000, lateFee: 0, createdDay: 100, dueDay: 145,
        state: '已付', note: '五花肉（冷鲜）货款' }
    ] }
  };
  function dishInvUnitPrice(inv, day) {
    return inv === '五花肉（冷鲜）' ? 20 : 0;
  }`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, kitchen: GAME.state.kitchen,
  stores: GAME.state.stores.list, cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.supplier382)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：应付账期采购价现金周转信用关系，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `supplier382View('sup-meat')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.rows[0].name).toBe('白云肉联食品'); // 逾期最重排最前
  const sel = v.sel;
  expect(sel).toMatchObject({ id: 'sup-meat', termsDays: 45,
    partnerLevel: 1, effTermsDays: 52, partnerBonusDays: 7,
    priceDiffBp: 56, priceDiffPct: 0.56,
    spotPrice: 20, spotSrc: '行情', unitPrice: 20.51,
    cashUnitPrice: 19.78, unitDiffYuan: 0.73,
    payableCount: 2, payableYuan: 202000, overdueCount: 1,
    overdueYuan: 82000, due7Yuan: 120000, due30Yuan: 202000,
    lateFeeYuan: 2000, nearestDueInDays: -14, avgDueInDays: -2.1,
    rel: 75, relWord: '关系还行', payableDaysRev: 13.5 });
  expect(v.group).toMatchObject({ supplierCount: 3, payableCount: 4,
    totalPayableYuan: 282000, overdueYuan: 82000, due30Yuan: 232000,
    due7Yuan: 120000, dailyRevYuan: 15000, payableDaysRev: 18.8,
    avgTermsDays: 25, cashTermsCount: 1 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['payable', 'terms', 'price', 'flow', 'credit', 'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('欠白云肉联食品货款 ¥202,000');
  expect(chainText).toContain('逾期 1 笔共 ¥82,000');
  expect(chainText).toContain('合作优待再加 7 天不涨价');
  expect(chainText).toContain('实际 52 天后才付');
  expect(chainText).toContain('到手价 ¥20.51');
  expect(chainText).toContain('现款付清是 ¥19.78');
  expect(chainText).toContain('利息就藏在货价里');
  expect(chainText).toContain('三十天内到期的都付掉还剩 ¥268,000');
  expect(chainText).toContain('应付相当于约 18.8 天营收');
  expect(chainText).toContain('关系分 75');
  expect(chainText).toContain('提前对账排付款表眼下要花 ¥2,600');
  expect(chainText).toContain('总部供应链');
  expect(v.steps.reconcile).toMatchObject({ baseYuan: 1800,
    subYuan: 800, totalYuan: 2600, can: true });
  expect(v.steps.visit).toMatchObject({ baseYuan: 1500,
    subYuan: 500, totalYuan: 2000, can: true });
  const html = ev(g, 'supplier382CardHTML()');
  expect(html).toContain('▲ 哪家欠得最重');
  expect(html).toContain('¥ 提前对账排付款表');
  expect(html).toContain('¥ 登门稳账期关系');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替名册应付落键
});

test('现款现货与不欠货款：链条照摆、干预婉拒零副作用', () => {
  const g = fresh();
  const v = J(g, `supplier382View('sup-sea')`);
  expect(v.sel.termsDays).toBe(0);
  expect(v.sel.effTermsDays).toBe(0);
  expect(v.sel.payableYuan).toBe(0);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('现款现货，一天账期都不给');
  expect(chainText).toContain('眼下不欠珠江水产货款');
  expect(chainText).toContain('关系已经有点僵');
  const before = snap(g);
  const r = J(g, `supplier382Help('sup-sea', 'visit', true)`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('没有应付要对');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
});

test('亲手干预：两步确认、真扣现金记凭证、不付应付不改账期、别家不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `supplier382View('sup-veg').sel`);
  const ask = J(g, `supplier382Help('sup-meat', 'reconcile')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(2600);
  expect(ask.msg).toContain('不付任何一笔应付');
  expect(ask.msg).toContain('不改账期天数');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `supplier382Help('sup-meat', '提前对账排付款表', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^SP-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'reconcile', termsBefore: 45,
    partnerBefore: 1, effTermsBefore: 52, payableBefore: 202000,
    overdueBefore: 82000, due30Before: 202000, priceDiffBpBefore: 56,
    relBefore: 75, nearestDueInBefore: -14,
    baseYuan: 1800, subYuan: 800, totalYuan: 2600 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2600);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-2600 * 100);
  expect(String(hit.bizRef.id)).toBe('sup-meat'); // 挂供应商编号
  expect(hit.bizRef.type).toBe('supplier382');
  expect(J(g, 'GAME.state.kitchen')).toEqual(before.kitchen); // 不付应付、不改账期关系
  // 别家本身一分未动（应付占现金比随公司现金减少而变，是派生读数）
  const otherAfter = J(g, `supplier382View('sup-veg').sel`);
  delete otherBefore.payableShareCashPct;
  delete otherAfter.payableShareCashPct;
  expect(otherAfter).toEqual(otherBefore);
  expect(hasKey(g)).toBe(true);

  // 同一家三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `supplier382Help('sup-meat', 'visit', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别家不受这家冷却影响：江南果菜登门照应付算费
  const visit = J(g, `supplier382Act('visit', 'sup-veg', true)`);
  expect(visit.ok).toBe(true);
  expect(visit.docNo).toMatch(/-002$/);
  expect(visit).toMatchObject({ termsBefore: 30, effTermsBefore: 30,
    payableBefore: 80000, overdueBefore: 0, due30Before: 30000,
    totalYuan: 1700 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, `supplier382View('sup-meat')`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 4300 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('实际账期办时52 天、眼下52 天');
  expect(hist.text).toContain('应付办时¥202,000、眼下¥202,000');
  expect(hist.text).toContain('不都算到这一笔头上');
  // 隔满三十天白云肉联可以再办，单号递增
  const r3 = J(g, `supplier382Help('sup-meat', 'visit', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.docNo).toMatch(/-003$/);
});

test('拒绝零副作用：假供应商假种类、现金不够、大额核对门', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `supplier382Help('sup-nope', 'visit', true)`).reason)
    .toBe('supplier');
  expect(J(g, `supplier382Help('sup-meat', 'pay', true)`).reason)
    .toBe('kind');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `supplier382Help('sup-meat', 'reconcile', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
  ev(g, 'GAME.state.money.cash = 500000;');

  ev(g, `function governanceMajorExecuteGate() {
    return { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; }`);
  const gated = J(g, `supplier382Help('sup-meat', 'reconcile', true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(gated.msg).toContain('一分钱不动');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺：名册应付都缺、只在应付里露面', () => {
  const g = fresh();
  ev(g, 'delete GAME.state.kitchen;');
  const v = J(g, 'supplier382View()');
  expect(v.known).toBe(false);
  expect(v.rows).toEqual([]);
  expect(v.text).toContain('不编天数');
  expect(v.missing.join('')).toContain('供应商名册的账暂缺');
  expect(v.missing.join('')).toContain('货款应付的账暂缺');
  expect(ev(g, 'supplier382CardHTML()')).toContain('暂缺');
  expect(hasKey(g)).toBe(false);
  expect(ev(g, '!!GAME.state.kitchen')).toBe(false); // 只看不替中央厨房落键

  // 名册缺、应付在：欠款照摆，账期关系暂缺，干预办不了
  ev(g, `GAME.state.kitchen = { supply: { payables: [
    { id: 'pay9', supId: 'sup-x', supName: '无名供货家', amount: 40000,
      lateFee: 0, dueDay: 230, state: '待付', note: '货款' } ] } };`);
  const v2 = J(g, `supplier382View('sup-x')`);
  expect(v2.sel.inRoster).toBe(false);
  expect(v2.sel.payableYuan).toBe(40000);
  expect(v2.sel.termsDays).toBeNull();
  expect(v2.chain.map(s => s.text).join('')).toContain('不在名册上');
  const r = J(g, `supplier382Help('sup-x', 'reconcile', true)`);
  expect(r.ok).toBe(false);
  expect(r.msg).toContain('账期暂缺');
  expect(hasKey(g)).toBe(false);
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `supplier382Help('sup-meat', 'reconcile', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.supplier382));
  saved.entries.unshift({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'visit',
    supId: 'sup-veg', supName: '江南果菜批发',
    termsBefore: 30, partnerBefore: 0, effTermsBefore: 30,
    payableBefore: 80000, overdueBefore: 0, due30Before: 30000,
    priceDiffBpBefore: -64, relBefore: 68, nearestDueInBefore: 26,
    baseYuan: 1500, subYuan: 200, totalYuan: 1700,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'visit', supId: 'sup-meat',
    docNo: 'SP-20990101-099', day: 99999, termsBefore: 45 });
  saved.entries.push({ kind: 'visit', supId: '__proto__',
    docNo: 'SP-20261203-100', day: GAME.state.time.day,
    termsBefore: 45 });
  saved.entries.push({ kind: 'visit', supId: 'sup-meat',
    docNo: 'SP-20261203-101', day: GAME.state.time.day,
    termsBefore: 45, partnerBefore: 1, effTermsBefore: 45,
    payableBefore: 202000, overdueBefore: 82000, due30Before: 202000,
    priceDiffBpBefore: 56, relBefore: 75, nearestDueInBefore: -14,
    baseYuan: 1500, subYuan: 500, totalYuan: 2000,
    basis: '实际账期对不上的假记录' });
  saved.suppliers = { 'sup-veg': { supId: 'sup-veg',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  supplier382Restore(saved);`);
  const st = J(g, 'GAME.state.cross.supplier382');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].kind).toBe('reconcile');
  expect(st.entries[0].supId).toBe('sup-meat');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.suppliers['sup-veg']).toBeUndefined(); // 假冷却不算数
  expect(st.suppliers['sup-meat'].count).toBe(1);
  ev(g, 'supplier382Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'supplier382View()').history).toEqual([]);
});

test('卡片按钮：选供应商、先问一句、确认干预都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('sel|sup-meat');
  supplier382Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask|reconcile|sup-meat');
  supplier382Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_sup382SelId')).toBe('sup-meat');
  expect(ev(g, '_sup382Confirm')).toBe('reconcile:sup-meat');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes|reconcile|sup-meat');
  supplier382Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 2600);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_sup382Msg')).toContain('提前对账排付款表');
});

test('回归：截断保每家最近一笔，假记录不设冷却', () => {
  const g = fresh();
  const r = J(g, `supplier382Help('sup-meat', 'reconcile', true)`);
  expect(r.ok).toBe(true);
  const good = J(g, 'GAME.state.cross.supplier382.entries[0]');
  const fake = { ...good, supId: 'sup-veg',
    docNo: good.docNo.replace('-001', '-002') };
  ev(g, `supplier382Restore(${JSON.stringify({
    v: 1, seq: 2, engagedDay: 214, entries: [fake, good] })})`);
  let st = J(g, 'GAME.state.cross.supplier382');
  expect(st.entries).toHaveLength(1);
  expect(st.suppliers['sup-veg']).toBeUndefined();
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, supId: 'sup-' + (100 + i),
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, 'GAME.state.money.journalDroppedDay = 214;');
  ev(g, `supplier382Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  st = J(g, 'GAME.state.cross.supplier382');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.suppliers['sup-meat'].lastDay).toBe(214);
});
