/* twin v3.39 · 创始人一屏总览（founder-view-ops.js）：
 * 个人持股数量/市值/控股比例只读现账，未上市明说筹备不假
 * 上市；前十大股东与机构持仓变化、增减持解禁日历读不到明
 * 说暂缺；个人账户与集团账户严格隔离摆明，总市值不是公司
 * 现金、股价涨不给集团加现金。老板亲手设定增减持意向提醒
 * 或分红再投资计划：真扣小额咨询费只扣个人账户、三十天冷
 * 却、拒绝零副作用、计划不直接产生现金；开局零变化只看不
 * 落键、坏档清洗、到点只提醒不动钱不动股。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const groupCash = g => ev(g, 'GAME.state.money.cash');
const personalC = g => ev(g, 'GAME.state.capital.accounts.founder.bankC');
function fresh(groupCashAmt = 265700) {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'capital/listed.js');
  load(g, 'founder-view-ops.js');
  ev(g, `capState(); GAME.state.money.cash = ${groupCashAmt};`);
  put(g, 'confirm', () => true);
  return g;
}
/* 摆一副已挂牌的现账：总股本一亿股、创始人控股 58.5%、
 * 发行价与最近股价每股 ¥20、两家机构在前十大里。 */
function listed(g, listDay = 100) {
  ev(g, `var st = capState();
    st.equityStruct.founderPct = 58.5;
    st.equityStruct.platformPct = 9;
    st.equityStruct.investorPct = 7.5;
    st.equityStruct.publicPct = 25;
    var barDay = 214;
    while (!capIsTradingDay(barDay)) barDay--;
    st.listed = { listed: true, code: '603901.SH', name: '行无疆',
      listDay: ${listDay}, issuePriceC: 1800,
      sharesTotal: 100000000, sharesFloat: 25000000,
      bars: [{ d: barDay, o: 1950, h: 2050, l: 1900, c: 2000,
        prevCloseC: 1900, v: 1000000, amtC: 2000000000, turnover: 0.04 }],
      institutions: [
        { name: '华南成长基金', shares0: 3000000 },
        { name: '岭南价值精选', shares0: 2000000 }],
      pledge: { shares: 1000000, loanC: 0, day: 0, hist: [] },
      costLots: [{ day: ${listDay}, source: '创始出资',
        shares: 58500000, costC: 5850000000 }],
      reductions: [], divHist: [], disclosures: [] };
    st.ipo = { stage: '已上市' };`);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ groupCash: GAME.state.money.cash,
  capital: GAME.state.capital || null,
  fv: (GAME.state.cross && GAME.state.cross.founderview339) || null })`);
const view = g => J(g, 'founderViewView()');

test('开局零变化只看不落键：未上市明说筹备，股数市值暂缺不假上市', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.listed).toBe(false);
  expect(v.stage).toBe('未启动');
  expect(v.stageTxt).toContain('还没启动上市筹备');
  expect(v.stageTxt).toContain('不假装已经上市');
  expect(v.founderPct).toBe(78);
  expect(v.controlTxt).toContain('控股 78%');
  expect(v.founderShares).toBeNull();
  expect(v.marketValueYuan).toBeNull();
  expect(v.priceC).toBeNull();
  expect(v.topHolders).toEqual([]);
  expect(v.holdersTxt).toContain('暂缺');
  expect(v.calendar).toEqual([]);
  expect(v.calendarTxt).toContain('暂缺');
  expect(v.personalBankYuan).toBe(1500000);
  expect(v.groupCashYuan).toBe(265700);
  expect(v.isolationTxt).toContain('严格隔离');
  expect(v.isolationTxt).toContain('总市值不是公司现金');
  expect(v.isolationTxt).toContain('不会给集团加现金');
  expect(J(g, 'founderViewSummary()').hasStakePlan).toBe(false);
  expect(J(g, 'founderViewKpis()').length).toBe(4);
  const html = ev(g, 'founderViewCardHTML()');
  expect(html).toContain('创始人一屏总览');
  expect(html).toContain('还没挂牌');
  expect(html).toContain('两个账户分开摆');
  expect(J(g, 'founderViewTick()').reminders).toBe(0);
  expect(J(g, `founderViewQuotePlan('dividend', { reinvestPct: 50 })`).can).toBe(true);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.founderview339')).toBeUndefined();
});

test('筹备中明说阶段：定价完成也不算上市，股数市值照样暂缺', () => {
  const g = fresh();
  ev(g, `capState().ipo = { stage: '定价完成',
    pricing: { priceC: 2000, newShares: 25000000 } };`);
  const v = view(g);
  expect(v.listed).toBe(false);
  expect(v.stage).toBe('定价完成');
  expect(v.stageTxt).toContain('上市筹备在「定价完成」阶段');
  expect(v.founderShares).toBeNull();
  expect(v.marketValueYuan).toBeNull();
});

test('已上市一屏现账：持股数量市值控股比例、前十大与机构增减、解禁日历', () => {
  const g = listed(fresh(10000000));
  view(g); // 股东名册现账先摆一遍，之后只看不再改账
  const before = snap(g);
  const v = view(g);
  expect(v.listed).toBe(true);
  expect(v.code).toBe('603901.SH');
  expect(v.founderPct).toBe(58.5);
  expect(v.founderShares).toBe(58500000);
  expect(v.priceC).toBe(2000);
  expect(v.changePct).toBeCloseTo(5.26, 1);
  expect(v.marketValueYuan).toBe(58500000 * 20);
  expect(v.marketCapYuan).toBe(100000000 * 20);
  expect(v.costYuan).toBe(58500000);
  expect(v.floatPnlYuan).toBe(58500000 * 20 - 58500000);
  expect(v.locked).toBe(true);
  expect(v.restrictedShares).toBe(58500000);
  expect(v.pledgeShares).toBe(1000000);
  expect(v.sellableShares).toBe(0);
  expect(v.unlockTxt).toContain('限售中');
  expect(v.topHolders.length).toBeGreaterThanOrEqual(5);
  expect(v.topHolders[0].name).toContain('创始人');
  expect(v.topHolders[0].pct).toBe(58.5);
  const inst = v.topHolders.filter(r => r.kind === '机构股东');
  expect(inst.length).toBe(2);
  expect(v.holdersChangeKnown).toBe(true);
  expect(v.holdersTxt).toContain('近九十天');
  expect(v.calendar.some(r => r.kind === '解禁'
    && r.title.includes('创始人限售股解禁'))).toBe(true);
  expect(v.calendar.every(r => /\d{4}年\d{1,2}月\d{1,2}日/.test(r.dateTxt))).toBe(true);
  ev(g, 'founderViewCardHTML(); founderViewSummary(); founderViewKpis();');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.founderview339')).toBeUndefined();
});

test('设定分红再投资计划：咨询费真扣个人账户，集团现金一分不动', () => {
  const g = fresh();
  const personal0 = personalC(g);
  const group0 = groupCash(g);
  const ledger0 = ev(g, 'GAME.state.capital.ledger.length');
  const r = J(g, `founderViewSetPlan('dividend', { reinvestPct: 50 })`);
  expect(r.ok).toBe(true);
  expect(r.feeYuan).toBe(3000);
  expect(personalC(g)).toBe(personal0 - 300000);
  expect(groupCash(g)).toBe(group0);
  expect(ev(g, 'GAME.state.capital.ledger.length')).toBe(ledger0 + 1);
  const last = J(g, 'GAME.state.capital.ledger[GAME.state.capital.ledger.length - 1]');
  expect(last.kind).toBe('持股咨询费');
  expect(last.deltaC).toBe(-300000);
  const v = view(g);
  expect(v.plans.dividend.reinvestPct).toBe(50);
  expect(v.planTxt.dividend).toContain('留 50%');
  expect(v.planTxt.dividend).toContain('不直接产生现金');
  expect(r.msg).toContain('真扣个人账户');
  expect(r.msg).toContain('集团现金一分没动');
});

test('分红到账只提醒不自动买：留多少摆明，两个账户都不动', () => {
  const g = fresh();
  expect(J(g, `founderViewSetPlan('dividend', { reinvestPct: 50 })`).ok).toBe(true);
  ev(g, `GAME.state.capital.accounts.founder.divTaxHist.push(
    { day: 214, grossC: 10000000, taxC: 2000000, kind: '公司分红' });`);
  const personal0 = personalC(g);
  const group0 = groupCash(g);
  const t = J(g, 'founderViewTick()');
  expect(t.reminders).toBe(1);
  expect(t.msgs[0]).toContain('税后 ¥80,000');
  expect(t.msgs[0]).toContain('留 50%');
  expect(t.msgs[0]).toContain('没有自动买入');
  expect(personalC(g)).toBe(personal0);
  expect(groupCash(g)).toBe(group0);
  expect(J(g, 'founderViewTick()').reminders).toBe(0); // 不重复提醒
});

test('增减持意向提醒：解禁临近与控股比例到线各提醒一次，不动钱不动股', () => {
  const g = listed(fresh(10000000), 125);
  setDay(g, 1200); // 解禁日 125+1095=1220，还有 20 天
  const r = J(g, `founderViewSetPlan('stake',
    { direction: 'decrease', thresholdPct: 60, leadDays: 30 })`);
  expect(r.ok).toBe(true);
  const personal0 = personalC(g);
  const group0 = groupCash(g);
  const t = J(g, 'founderViewTick()');
  expect(t.reminders).toBe(2);
  expect(t.msgs.join('')).toContain('解禁');
  expect(t.msgs.join('')).toContain('还有 20 天');
  expect(t.msgs.join('')).toContain('控股比例眼下 58.5%');
  expect(t.msgs.join('')).toContain('不动钱不动股');
  expect(personalC(g)).toBe(personal0);
  expect(groupCash(g)).toBe(group0);
  expect(view(g).founderShares).toBe(58500000);
  expect(J(g, 'founderViewTick()').reminders).toBe(0);
});

test('冷却与重复设定拒绝零副作用：三十天后才能改，撤销不绕冷却', () => {
  const g = fresh();
  expect(J(g, `founderViewSetPlan('dividend', { reinvestPct: 50 })`).ok).toBe(true);
  const before = snap(g);
  const same = J(g, `founderViewSetPlan('dividend', { reinvestPct: 50 })`);
  expect(same.ok).toBe(false);
  expect(same.reason).toBe('same');
  const cool = J(g, `founderViewSetPlan('dividend', { reinvestPct: 80 })`);
  expect(cool.ok).toBe(false);
  expect(cool.reason).toBe('cooldown');
  expect(cool.msg).toContain('只能改一次');
  expect(snap(g)).toEqual(before);
  // 另一种计划不受这一种的冷却影响
  expect(J(g, `founderViewSetPlan('stake', { direction: 'watch', leadDays: 30 })`).ok)
    .toBe(true);
  // 撤销不收费，但冷却照旧
  const personal0 = personalC(g);
  expect(J(g, `founderViewCancelPlan('dividend')`).ok).toBe(true);
  expect(personalC(g)).toBe(personal0);
  expect(J(g, `founderViewSetPlan('dividend', { reinvestPct: 80 })`).reason)
    .toBe('cooldown');
  setDay(g, 214 + 30);
  expect(J(g, `founderViewSetPlan('dividend', { reinvestPct: 80 })`).ok).toBe(true);
  expect(view(g).plans.dividend.reinvestPct).toBe(80);
});

test('拒绝零副作用：种类/比例/天数不对、个人账户钱不够都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [
    `founderViewSetPlan('evil', {})`,
    `founderViewSetPlan('dividend', { reinvestPct: 0 })`,
    `founderViewSetPlan('dividend', { reinvestPct: 101 })`,
    `founderViewSetPlan('dividend', { reinvestPct: 'abc' })`,
    `founderViewSetPlan('dividend', {})`,
    `founderViewSetPlan('stake', { direction: 'evil' })`,
    `founderViewSetPlan('stake', { direction: 'watch', thresholdPct: 100 })`,
    `founderViewSetPlan('stake', { direction: 'watch', leadDays: 0 })`,
    `founderViewSetPlan('stake', { direction: 'watch', leadDays: 999 })`,
    `founderViewCancelPlan('dividend')`,
  ]) {
    expect(J(g, code).ok).toBe(false);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.founderview339')).toBeUndefined();

  const poor = fresh();
  ev(poor, 'GAME.state.capital.accounts.founder.bankC = 100000;'); // 个人账户只剩 ¥1,000
  const poorBefore = snap(poor);
  const r = J(poor, `founderViewSetPlan('dividend', { reinvestPct: 50 })`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(r.msg).toContain('集团现金是公司的钱');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.founderview339')).toBeUndefined();
});

test('股价涨不给集团加现金：市值涨只是账面，看卡设定计划都不碰集团现金', () => {
  const g = listed(fresh(10000000));
  const group0 = groupCash(g);
  const v0 = view(g);
  ev(g, `GAME.state.capital.listed.bars[0].c = 2200;
    GAME.state.capital.listed.bars[0].h = 2250;`);
  const v1 = view(g);
  expect(v1.marketValueYuan).toBeGreaterThan(v0.marketValueYuan);
  expect(groupCash(g)).toBe(group0);
  expect(J(g, `founderViewSetPlan('stake', { direction: 'watch', leadDays: 30 })`).ok)
    .toBe(true);
  expect(groupCash(g)).toBe(group0);
  expect(view(g).isolationTxt).toContain('只有发行股份、出售持股');
});

test('坏档清洗与旧档兼容：假计划/天文数字/原型键都收回界内', () => {
  const g = fresh();
  ev(g, `founderViewRestore(JSON.parse('{"v":9,"__proto__":{"polluted":1},' +
    '"engagedDay":99999,"lastTickDay":99999,' +
    '"plans":{"stake":{"direction":"evil","setDay":214},' +
    '"dividend":{"reinvestPct":500,"setDay":214,"feeYuan":1e12,"divSeen":-5}},' +
    '"lastSetDay":{"stake":99999,"dividend":"x"},' +
    '"fired":{"__proto__":1},"stats":{"sets":1e12,"feesYuan":1e15},' +
    '"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.founderview339');
  expect(st.plans.stake).toBeNull();
  expect(st.plans.dividend).toBeNull(); // 比例越界的计划整份收回
  expect(st.lastSetDay.stake).toBeLessThanOrEqual(214);
  expect(st.lastTickDay).toBeLessThanOrEqual(214);
  expect(st.stats.feesYuan).toBeLessThanOrEqual(1000000000);
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'founderViewRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.founderview339')).toBeUndefined();
  expect(ev(g, 'founderViewCardHTML()')).toContain('创始人一屏总览');
});

test('founderViewRestore 强制覆盖：上一局计划不串档，存档为准', () => {
  const g = fresh();
  expect(J(g, `founderViewSetPlan('dividend', { reinvestPct: 50 })`).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.founderview339');
  expect(J(g, `founderViewSetPlan('stake', { direction: 'increase', leadDays: 60 })`).ok)
    .toBe(true);
  expect(view(g).plans.stake).not.toBeNull();
  put(g, 'savedFv339', saved);
  ev(g, 'founderViewRestore(savedFv339)');
  const v = view(g);
  expect(v.plans.dividend.reinvestPct).toBe(50);
  expect(v.plans.stake).toBeNull();
  ev(g, 'founderViewRestore(null)');
  expect(ev(g, 'GAME.state.cross.founderview339')).toBeUndefined();
  expect(view(g).plans.dividend).toBeNull();
});

/* 假卡面：字段与按钮按选择器摆好，点按走真正的绑定逻辑 */
function fakeEl(attrs, value) {
  return {
    attrs, value: value == null ? '' : value, innerHTML: '', listeners: {},
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    addEventListener(evName, fn) { this.listeners[evName] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
    fire(evName) { if (this.listeners[evName]) this.listeners[evName](); },
  };
}
function fakeRoot(map) {
  return { querySelectorAll(sel) { return map[sel] || []; } };
}

test('卡面真办事：改比例预览摆清咨询费，点设定真扣个人账户', () => {
  const g = fresh();
  const html = ev(g, 'founderViewCardHTML()');
  for (const attr of ['data-fv-field="direction"', 'data-fv-field="thresholdPct"',
    'data-fv-field="leadDays"', 'data-fv-field="reinvestPct"',
    'data-fv-stake-preview="1"', 'data-fv-dividend-preview="1"',
    'data-fv-set-stake="1"', 'data-fv-set-dividend="1"']) {
    expect(html).toContain(attr);
  }
  const direction = fakeEl({ 'data-fv-field': 'direction' }, 'decrease');
  const threshold = fakeEl({ 'data-fv-field': 'thresholdPct' }, '60');
  const lead = fakeEl({ 'data-fv-field': 'leadDays' }, '30');
  const reinvest = fakeEl({ 'data-fv-field': 'reinvestPct' }, '50');
  const stakePreview = fakeEl({ 'data-fv-stake-preview': '1' });
  const divPreview = fakeEl({ 'data-fv-dividend-preview': '1' });
  const setStake = fakeEl({ 'data-fv-set-stake': '1' });
  const setDiv = fakeEl({ 'data-fv-set-dividend': '1' });
  const root = fakeRoot({
    '[data-fv-field]': [direction, threshold, lead, reinvest],
    '[data-fv-stake-preview]': [stakePreview],
    '[data-fv-dividend-preview]': [divPreview],
    '[data-fv-set-stake]': [setStake],
    '[data-fv-set-dividend]': [setDiv],
    '[data-fv-cancel-stake]': [],
    '[data-fv-cancel-dividend]': [],
  });
  let redraws = 0;
  put(g, 'fakeRoot339', root);
  put(g, 'fakeRedraw339', () => { redraws++; });
  ev(g, 'founderViewBind(fakeRoot339, fakeRedraw339)');
  reinvest.fire('change');
  expect(divPreview.innerHTML).toContain('留 50%');
  expect(divPreview.innerHTML).toContain('咨询费只扣个人账户');
  expect(stakePreview.innerHTML).toContain('控股比例越过 60%');
  const personal0 = personalC(g);
  const group0 = groupCash(g);
  setDiv.click();
  expect(personalC(g)).toBe(personal0 - 300000);
  expect(groupCash(g)).toBe(group0);
  expect(view(g).plans.dividend.reinvestPct).toBe(50);
  expect(redraws).toBe(1);
  setStake.click();
  expect(personalC(g)).toBe(personal0 - 600000);
  expect(view(g).plans.stake.direction).toBe('decrease');
  expect(redraws).toBe(2);
});

test('文案只写游戏世界的事：隔离与暂缺齐全、按钮够大、日期写年月日', () => {
  const g = listed(fresh(10000000));
  expect(J(g, `founderViewSetPlan('dividend', { reinvestPct: 50 })`).ok).toBe(true);
  const html = ev(g, 'founderViewCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤',
    '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI', '信号函数', '出口', '双计']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['创始人一屏总览', '个人持股', '持股市值', '控股比例',
    '前十大股东', '机构', '增减持与解禁日历', '解禁', '个人账户', '集团账户',
    '严格隔离', '总市值不是公司现金', '不会给集团加现金',
    '增减持意向提醒', '分红再投资计划', '咨询费', '只扣个人账户']) {
    expect(html).toContain(word);
  }
  expect(html).toMatch(/[▲▼]/);
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
