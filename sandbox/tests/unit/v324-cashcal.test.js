/* v3.24 界面组 C：未来30天现金日历（cashcal-ui.js）。
 * 只读聚合真账按日排：读不到不摆不编数、金额未定不进合计、
 * 点日筛选只存页面变量、现金够不够只提醒不扣钱。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'cashcal-ui.js'), 'utf8');
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;
/* 今日定在第 214 天 = 2026年12月3日（store.js 日历锚点），30 天后是 2027年1月2日 */
const TODAY = 214;

function baseState() {
  return {
    time: { day: TODAY, min: 540 },
    money: { cash: 100000, loan: 1800000, loans: [
      { id: 'op385-1', kind: 'op385', principal: 500000, balance: 500000, rate: 0.0385,
        takenDay: TODAY - 60, lastInterestDay: TODAY } ] },
    stores: { total: 2, list: [
      { id: 1, name: '行无疆·广州1店', status: '营业中', area: 220 },
      { id: 2, name: '行无疆·上海1店', status: '营业中', area: 260 } ] },
    scfinance: { notes: [
        { supName: '珠江水产', amount: 10000, penaltyOwed: 0, dueDay: TODAY + 5, status: '未到期' },
        { supName: '已兑付的', amount: 777777, penaltyOwed: 0, dueDay: TODAY + 1, status: '已兑付' } ],
      payTerms: { tier: 'standard', entries: [
        { id: 'pay-1', supName: '白云肉联食品', amount: 45000, penaltyOwed: 120,
          dueDay: TODAY - 2, status: '逾期' },
        { id: 'pay-2', supName: '江南果菜批发', amount: 9200, penaltyOwed: 0,
          dueDay: TODAY + 5, status: '待付' },
        { id: 'pay-3', supName: '已付清的', amount: 5000, penaltyOwed: 0,
          dueDay: TODAY + 1, status: '已付' },
        { id: 'pay-4', supName: '窗口外的', amount: 60000, penaltyOwed: 0,
          dueDay: TODAY + 31, status: '待付' } ] } },
    cross: {
      law: {
        licenses: [
          { id: 'lic-1', storeId: 1, storeName: '行无疆·广州1店', type: 'food',
            expiryDay: TODAY + 3, status: '有效' },
          { id: 'lic-2', storeId: 2, storeName: '行无疆·上海1店', type: 'fire',
            expiryDay: TODAY + 4, status: '年检中' },
          { id: 'lic-3', storeId: 2, storeName: '行无疆·上海1店', type: 'health',
            expiryDay: TODAY + 40, status: '有效' } ],
        contracts: [
          { id: 'c1', label: '八家店保洁服务', counterparty: '洁净到家保洁',
            status: '履约中', installment: 8000, nextPayDay: TODAY + 5 },
          { id: 'c2', label: '已终止的', counterparty: '旧乙方',
            status: '已终止', installment: 99999, nextPayDay: TODAY + 2 } ] },
      rentops: { contracts: { '1': { storeId: '1', mode: 'baseShare',
        fixedMonthly: 38000, baseMonthly: 26600, rate: 0.06,
        startDay: TODAY - 80, endDay: TODAY + 280, cycleStartDay: TODAY - 20 } } },
      insureops: { tier: 'basic', nextPremiumDay: TODAY + 7 },
    },
    bank: { bankLoans: [
      { id: 'bl-1', bankId: 'icbc', kind: 'acq', balance: 480000, status: 'active',
        purpose: '收购门店', dueDay: TODAY + 372, schedule: [
          { n: 1, amt: 60000, dueDay: TODAY + 12, status: '待付' },
          { n: 2, amt: 60000, dueDay: TODAY - 78, status: '已付' },
          { n: 3, amt: 60000, dueDay: TODAY + 102, status: '待付' } ] },
      { id: 'bl-2', bankId: 'ccb', kind: 'credit', balance: 50000, status: 'active',
        dueDay: TODAY + 20 },
      { id: 'bl-3', bankId: 'ccb', kind: 'op', balance: 999999, status: 'closed',
        dueDay: TODAY + 3 } ] },
    riskmgmt: { policies: {
      property: { kind: 'property', premiumYuan: 16800, endDay: TODAY + 15, status: '生效中' } } },
  };
}
function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', innerHTML: '', textContent: '',
    children: [], parentNode: null, firstChild: null, _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); el.firstChild = el.children[0]; return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); el.firstChild = el.children[0] || null; return c; },
    addEventListener(t, fn) { el._listeners[t] = fn; },
    querySelector(sel) { return el.children.find(c => '#' + c.id === sel) || null; },
  };
  return el;
}
function load(mut) {
  const head = fakeEl('head');
  const document = {
    head, createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null,
  };
  const ctx = { console, document, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.GAME = { state: baseState() };
  ctx.LAW_LICENSE_TYPES = { food: { label: '食品经营许可证', fee: 2500 },
    fire: { label: '消防年检', fee: 1800 }, health: { label: '员工健康证', fee: 600 } };
  ctx.propLeaseOf = s => (s.id === 1
    ? { mode: 'lease', endDay: TODAY + 10, monthlyRent: 38000 }
    : { mode: 'owned', endDay: TODAY + 6, monthlyRent: 0 });
  ctx.bankById = id => ({ icbc: { name: '工商银行' }, ccb: { name: '建设银行' } }[id] || null);
  ctx.taxfileOverview = () => ({ withholding: { buckets: [
    { label: '2026年11月', dueDay: TODAY + 9, outstandingYuan: 7000, lateFeeYuan: 35 },
    { label: '2026年10月', dueDay: TODAY - 21, outstandingYuan: 0, lateFeeYuan: 0 } ] } });
  if (mut) mut(ctx);
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'cashcal-ui.js' });
  return ctx;
}
const view = (ctx, sel) => JSON.parse(runInContext(
  `JSON.stringify(cashCalView(${sel === undefined ? '' : sel}))`, ctx));

test('聚合手算一致：八类真账逐件对上，窗口外/已付/自有铺面/无到期日经营贷不摆', () => {
  const v = view(load(), null);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.endTxt).toBe('2027年1月2日');
  expect(v.cash).toBe(100000);
  expect(v.items.length).toBe(12);
  // 已知金额：45120+9200+10000+2500+8000+60000+50000+7035
  expect(v.totalKnown).toBe(191855);
  expect(v.knownCount).toBe(8);
  // 金额未定：租约续租、租金对账、雇主责任险、财产险续保，不进合计
  expect(v.unknownCount).toBe(4);
  expect(v.overdueCount).toBe(1);
  expect(v.overdueTotal).toBe(45120); // 45000 + 罚息 120
  expect(v.next7Total).toBe(74820);   // 逾期 + 证照 + 同日三件
  // 排序：逾期最前，其次按到期日，同日金额大的在前
  expect(v.items[0].title).toContain('白云肉联食品');
  expect(v.items[0].overdue).toBe(true);
  expect(v.items[0].displayDay).toBe(TODAY); // 日历条上归今天格
  expect(v.items[0].dueTxt).toBe('2026年12月1日'); // 到期日写真实年月日
  expect(v.items[0].level).toBe('最要紧');
  expect(v.items[0].rank).toBe(1);
  expect(v.items[1].kind).toBe('license');
  expect(v.items[1].amount).toBe(2500);
  expect(v.items.slice(2, 5).map(i => i.amount)).toEqual([10000, 9200, 8000]);
  const byKind = k => v.items.filter(i => i.kind === k);
  expect(byKind('lease')[0].amount).toBeNull();
  expect(byKind('lease')[0].detail).toContain('现月租 ¥38,000');
  expect(byKind('rentcheck')[0].dueDay).toBe(TODAY + 10); // 对账日 = cycleStart + 30
  expect(byKind('rentcheck')[0].detail).toContain('保底 ¥26,600');
  expect(byKind('loan').map(i => i.amount)).toEqual([60000, 50000]);
  expect(byKind('loan')[0].title).toContain('工商银行并购贷款第 1 期还款');
  expect(byKind('tax')[0].amount).toBe(7035); // 待缴 7000 + 滞纳金 35
  expect(byKind('insure').length).toBe(2);
  // 日历条 31 格：今天含逾期 1 件，+5 天 3 件共 27200，+10 天 2 件金额未定
  expect(v.days.length).toBe(31);
  expect(v.days[0]).toMatchObject({ count: 1, total: 45120, isToday: true });
  expect(v.days[5]).toMatchObject({ count: 3, total: 27200 });
  expect(v.days[10]).toMatchObject({ count: 2, total: 0 });
  const titles = v.items.map(i => i.title).join(' ');
  for (const gone of ['已付清的', '窗口外的', '已兑付的', '已终止的', '上海1店租约'])
    expect(titles).not.toContain(gone);
});

test('现金不够提醒：差额与累计吃紧日算对，只提醒不扣钱；够付时说还剩多少', () => {
  const ctx = load();
  const v = view(ctx, null);
  expect(v.enough).toBe(false);
  expect(v.shortfall).toBe(91855);          // 191855 - 100000
  expect(v.tightDay).toBe(TODAY + 12);      // 累计到并购贷那期 141855 超过现金
  expect(v.tightCum).toBe(141855);
  const html = runInContext('cashCalHTML()', ctx);
  expect(html).toContain('盖不住');
  expect(html).toContain('差 ¥91,855');
  expect(html).toContain('累计到2026年12月15日要付 ¥141,855');
  expect(html).toContain('不会替你扣钱');
  expect(ctx.GAME.state.money.cash).toBe(100000); // 看完现金一分没动
  const rich = load(c => { c.GAME.state.money.cash = 300000; });
  const rv = view(rich, null);
  expect(rv.enough).toBe(true);
  expect(rv.shortfall).toBe(0);
  expect(rv.tightDay).toBeNull();
  expect(runInContext('cashCalHTML()', rich)).toContain('付完还剩 ¥108,145');
});

test('点日筛选：只看那天、已选有字样不只靠颜色、再点恢复全部', () => {
  const ctx = load();
  expect(runInContext(`cashCalSelect(${TODAY + 5})`, ctx)).toBe(TODAY + 5);
  const v = view(ctx); // 不传参认页面点选
  expect(v.selDay).toBe(TODAY + 5);
  expect(v.shown.length).toBe(3);
  expect(v.shown.every(i => i.displayDay === TODAY + 5)).toBe(true);
  const html = runInContext('cashCalHTML()', ctx);
  expect(html).toContain('珠江水产');
  expect(html).toContain('江南果菜批发');
  expect(html).toContain('八家店保洁服务');
  expect(html).not.toContain('食品经营许可证'); // 别的日子的事项不摆
  expect(html).toContain('已选');
  expect(html).toContain('aria-pressed="true"');
  expect(html).toContain(`data-ccal-day="${TODAY + 5}"`);
  // 挂载后点同一天恢复全部，点「看全部」也恢复
  const host = fakeEl('div'); ctx.__host = host;
  expect(runInContext('cashCalMount(__host)', ctx)).toBe(true);
  const click = val => host._listeners.click({
    target: { closest: () => ({ getAttribute: () => val }) } });
  click(String(TODAY + 5)); // 再点已选那天
  expect(runInContext('cashCalView().selDay', ctx)).toBeNull();
  expect(host.children[0].innerHTML).toContain('食品经营许可证');
  click(String(TODAY + 3));
  expect(host.children[0].innerHTML).not.toContain('珠江水产');
  click('all');
  expect(host.children[0].innerHTML).toContain('珠江水产');
  // 筛选不落存档：状态里没有多出任何键
  expect(JSON.stringify(ctx.GAME.state)).toBe(JSON.stringify(baseState()));
});

test('开局零变化不落键：看卡挂卡点选都不动账，空账体面空态', () => {
  const ctx = load();
  const before = JSON.stringify(ctx.GAME.state);
  const host = fakeEl('div'); ctx.__host = host;
  expect(runInContext('cashCalMount(__host); cashCalMount(__host)', ctx)).toBe(true);
  runInContext(`cashCalView(); cashCalHTML(); cashCalSelect(${TODAY + 1}); cashCalHTML()`, ctx);
  expect(JSON.stringify(ctx.GAME.state)).toBe(before);
  expect(host.children.length).toBe(1); // 重复挂不叠卡
  expect(ctx.document.head.children.filter(x => x.id === 'ccalStyle').length).toBe(1);
  // 什么账都没有：不摆数字，话说清
  const empty = load(c => {
    c.GAME = { state: { time: { day: TODAY }, money: { cash: 265700 },
      stores: { list: [] } } };
    delete c.propLeaseOf; delete c.taxfileOverview;
  });
  const ev = view(empty, null);
  expect(ev.items).toEqual([]);
  expect(ev.sources).toBe(0);
  const html = runInContext('cashCalHTML()', empty);
  expect(html).toContain('账目还没摆上桌');
  expect(html).not.toContain('¥');
  expect(runInContext('cashCalMount(null)', empty)).toBe(false);
  // 有账但未来30天没到期事项：明说没有，不编
  const calm = load(c => {
    c.GAME.state.scfinance = { notes: [], payTerms: { entries: [] } };
    c.GAME.state.cross = {};
    delete c.GAME.state.bank; delete c.GAME.state.riskmgmt;
    c.propLeaseOf = () => ({ mode: 'lease', endDay: TODAY + 400, monthlyRent: 38000 });
    c.taxfileOverview = () => ({ withholding: { buckets: [] } });
  });
  expect(runInContext('cashCalHTML()', calm)).toContain('未来30天账上没有到期事项压着');
});

test('坏数据不崩：坏条目逐件跳过、好账照摆、名字转义', () => {
  const ctx = load(c => {
    c.GAME.state.scfinance.payTerms.entries = [
      null, '坏的', { dueDay: 'x', amount: 1000 },
      { dueDay: TODAY + 1, amount: NaN },
      { dueDay: TODAY + 1, amount: -500, supName: '负数账' },
      { dueDay: TODAY + 1, amount: 1000, penaltyOwed: 'x',
        supName: '<script>x</script>食品', status: '待付' } ];
    c.GAME.state.scfinance.notes = '不是列表';
    c.GAME.state.cross.law.licenses = '坏的';
    c.GAME.state.cross.law.contracts = [null, { status: '履约中' }];
    c.GAME.state.cross.rentops.contracts = JSON.parse(
      '{"__proto__":{"mode":"baseShare","cycleStartDay":' + TODAY + '},' +
      '"9":{"mode":"pureShare","storeId":"9","cycleStartDay":"x"}}');
    c.GAME.state.cross.insureops = { tier: 'basic', nextPremiumDay: 'x' };
    c.GAME.state.bank.bankLoans = [null,
      { status: 'active', kind: 'op', schedule: '坏的', dueDay: TODAY + 2, balance: 'y' }];
    c.GAME.state.riskmgmt.policies = { property: null,
      public: { kind: 'public', premiumYuan: 9600, endDay: TODAY + 4, status: '生效中' } };
    c.propLeaseOf = () => { throw new Error('物业台账坏了'); };
    c.taxfileOverview = () => { throw new Error('税务总览坏了'); };
  });
  const v = view(ctx, null);
  expect(v.items.length).toBe(2); // 只剩一笔好应付 + 公众责任险续保
  expect(v.totalKnown).toBe(1000);
  expect(v.items[0].title).toContain('<script>x</script>食品');
  const html = runInContext('cashCalHTML()', ctx);
  expect(html).not.toContain('<script>x</script>');
  expect(html).toContain('&lt;script&gt;');
  expect(html).toContain('公众责任险到期续保');
});

test('卡面规矩：文字标签与名次、44px、减少动态直换、无实现词无裸天数', () => {
  const ctx = load();
  const html = runInContext('cashCalHTML()', ctx);
  const css = runInContext('CASH_CAL_CSS', ctx);
  for (const s of ['未来30天现金日历', '2026年12月3日', '2027年1月2日',
    '第1件', '最要紧', '已逾期 2 天', '金额未定', '看全部30天',
    'aria-label="2026年12月3日，今天，1 件到期'])
    expect(html).toContain(s);
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(css).toContain('min-height:44px');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).toContain('transition:none');
  expect(css).toContain(':focus-visible');
  expect(css).not.toContain('outline:none');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});
