/* twin v3.36 A组 · 证券举牌收购第一步（takeover-ops.js）：
 * 持股比例读真实账（总股本按标的池/开局市值除参考价，
 * 分子是同业投资账双账户持股加大宗与要约的股，两本账
 * 相加不重复）；5%/10%/15%/20%/30% 披露阶梯摆明；大宗
 * 增持溢价明示、真扣集团现金、冷却与 30% 上限、拒绝零
 * 副作用；30% 起发要约，溢价定接受多少、按对方基本面
 * 定死不掷骰，只为接受的股付钱；控股协同只摆预估不进
 * 账、每年至多按对方营收 0.3% 算；股价涨不给集团加现金；
 * 懒种子只看不落键，takeoverRestore 强制覆盖清洗坏数据。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');
const SYM = '002512.SZ'; // 城配快运：市值最小一档，举牌走得完
function fresh(cashAmt = 3000000000) {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'sector-invest-ops.js');
  load(g, 'takeover-ops.js');
  ev(g, `capState();
    GAME.state.capital.accounts.founder.sec.availC = 100000000;
    GAME.state.capital.accounts.corp.sec.availC = 50000000;
    GAME.state.money.cash = ${cashAmt};
    capUiAcct = 'corp';`);
  put(g, 'confirm', () => true);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  tk: (GAME.state.cross && GAME.state.cross.takeover336) || null,
  sinv: (GAME.state.cross && GAME.state.cross.sectorinv331) || null })`);
const row = (g, sym = SYM) => J(g, `takeoverView().rows.find(r => r.sym === ${JSON.stringify(sym)})`);
const block = (g, sym = SYM, points = 5, opts = {}) =>
  J(g, `takeoverBlockBuy(${JSON.stringify(sym)}, ${JSON.stringify(points)}, ${JSON.stringify(opts)})`);
const offer = (g, sym = SYM, target = 51, premium = 40, opts = {}) =>
  J(g, `takeoverOffer(${JSON.stringify(sym)}, ${JSON.stringify(target)}, ${JSON.stringify(premium)}, ${JSON.stringify(opts)})`);
/* 大宗增持六笔各 5 个百分点走到 30%（每笔冷却三天） */
function to30(g, sym = SYM) {
  let day = 214;
  for (let i = 0; i < 6; i++) {
    setDay(g, day);
    const r = block(g, sym, 5);
    expect(r.ok).toBe(true);
    day += 3;
  }
  setDay(g, day);
  return row(g, sym);
}

test('开局零变化只看不落键：二十八家持股为零、阶梯摆明、一分不动', () => {
  const g = fresh(265700); // 开局现金原样
  const before = snap(g);
  const v = J(g, 'takeoverView()');
  expect(v.engaged).toBe(false);
  expect(v.rows.length).toBe(28);
  expect(v.holdings).toEqual([]);
  expect(v.controlledCount).toBe(0);
  expect(v.blockValue).toBe(0);
  for (const r of v.rows) {
    expect(r.stakePct).toBe(0);
    expect(r.totalShares).toBeGreaterThan(0);
    expect(r.ladder.map(l => l.pct)).toEqual([5, 10, 15, 20, 30]);
    expect(r.ladder[0].label).toContain('首次举牌披露');
    expect(r.ladder[4].label).toContain('要约');
    expect(r.nextThreshold.pct).toBe(5);
    expect(r.nextThreshold.needQty).toBeGreaterThan(0);
    expect(r.nextThreshold.estCost).toBeGreaterThan(0);
    expect(r.canOffer).toBe(false);
  }
  expect(J(g, 'takeoverSummary()').blockValue).toBe(0);
  expect(J(g, 'takeoverKpis()').length).toBe(4);
  const html = ev(g, 'takeoverCardHTML()');
  expect(html).toContain('举牌收购');
  expect(html).toContain('举牌披露阶梯');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.takeover336')).toBeUndefined();
});

test('总股本读真实账：标的池公司用标的池股本，其余开局市值除参考价且不漂移', () => {
  const g = fresh();
  const yue = row(g, '603901.SH'); // 粤陈记在标的池，股本 4.2 亿
  expect(yue.totalShares).toBe(420000000);
  const bank = row(g, '601101.SH');
  expect(bank.totalShares).toBe(9800000000);
  const a = row(g);
  expect(a.totalShares).toBe(Math.round(a.capYi * 10000000000 / a.priceC));
  setDay(g, 400); // 市值与参考价都走了，股本定死不漂
  expect(row(g).totalShares).toBe(a.totalShares);
  expect(row(g, '603901.SH').totalShares).toBe(420000000);
});

test('大宗增持真扣集团现金真进账：溢价费用明示、跨 5% 披露、证券账户不动', () => {
  const g = fresh();
  const q = J(g, `takeoverQuoteBlock("${SYM}", 5)`);
  expect(q.ok).toBe(true);
  expect(q.can).toBe(true);
  expect(q.premiumPct).toBeGreaterThanOrEqual(5);
  expect(q.premiumPct).toBeLessThanOrEqual(15);
  expect(q.premiumPriceC).toBe(Math.round(q.priceC * (1 + q.premiumPct / 100)));
  expect(q.amount).toBe(Math.round(q.qty * q.premiumPriceC / 100));
  expect(q.fee).toBe(Math.round(q.amount * 0.001));
  expect(q.total).toBe(q.amount + q.fee);
  expect(q.crossedThresholds).toEqual([5]);
  expect(snap(g).tk).toBeNull(); // 报价只看不落键
  const cash0 = cash(g);
  const sec0 = J(g, 'GAME.state.capital.accounts.corp.sec.availC');
  const r = block(g);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.total); // 真扣集团现金，分毫不差
  expect(J(g, 'GAME.state.capital.accounts.corp.sec.availC')).toBe(sec0);
  expect(r.msg).toContain('溢价');
  expect(r.msg).toContain('披露举牌');
  const after = row(g);
  expect(after.blockQty).toBe(q.qty);
  expect(after.blockCost).toBe(q.total); // 成本含溢价与费用
  expect(after.stakePct).toBeCloseTo(5, 1);
  expect(after.disclosedPcts).toEqual([5]);
  expect(after.ladder[0].disclosedTxt).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(after.nextThreshold.pct).toBe(10);
  expect(J(g, 'takeoverSummary()').blockCost).toBe(q.total);
});

test('持股比例与同业持仓账对账：双账户小额持股计入、卖掉自动变少、不双计', () => {
  const g = fresh();
  // 集团与创始人各在同业投资账买一笔（真扣各自证券账户）
  expect(J(g, `sectorInvBuy("${SYM}", 10000, { acct: 'corp' })`).ok).toBe(true);
  expect(J(g, `sectorInvBuy("${SYM}", 20000, { acct: 'founder' })`).ok).toBe(true);
  let r = row(g);
  expect(r.sectorCorpQty).toBe(10000);
  expect(r.sectorFounderQty).toBe(20000);
  expect(r.sectorQty).toBe(30000);
  expect(r.totalQty).toBe(30000);
  expect(r.stakePct).toBeCloseTo(30000 / r.totalShares * 100, 4);
  // 大宗增持后两本账相加：汇总各算各的，不重复
  const cash0 = cash(g);
  expect(block(g, SYM, 1).ok).toBe(true);
  r = row(g);
  expect(r.totalQty).toBe(r.sectorQty + r.blockQty);
  const sinvCorp = J(g, 'sectorInvSummary("corp")');
  const tk = J(g, 'takeoverSummary()');
  expect(tk.blockValue).toBe(Math.round(r.blockQty * r.priceC / 100));
  expect(sinvCorp.posValueC).toBe(10000 * r.priceC); // 只含它那几手
  expect(cash(g)).toBeLessThan(cash0);
  // 次日卖掉集团小额持股，持股比例自动变少，大宗股不动
  setDay(g, 215);
  expect(J(g, `sectorInvSell("${SYM}", 10000, { acct: 'corp' })`).ok).toBe(true);
  const after = row(g);
  expect(after.sectorQty).toBe(20000);
  expect(after.blockQty).toBe(r.blockQty);
  expect(after.totalQty).toBe(r.totalQty - 10000);
});

test('披露阶梯一档档走：10/15/20/30 逐档披露，大宗到 30% 封顶走要约', () => {
  const g = fresh();
  const r = to30(g);
  expect(r.stakePct).toBeGreaterThanOrEqual(30);
  expect(r.stakePct).toBeLessThan(30.1);
  expect(r.disclosedPcts).toEqual([5, 10, 15, 20, 30]);
  expect(r.nextThreshold).toBeNull();
  expect(r.canOffer).toBe(true);
  expect(r.controlled).toBe(false);
  // 已到 30%，大宗增持拒绝零副作用
  const before = snap(g);
  const over = block(g, SYM, 1);
  expect(over.ok).toBe(false);
  expect(over.reason).toBe('cap');
  expect(over.msg).toContain('要约');
  expect(snap(g)).toEqual(before);
});

test('越过 30% 的一笔只增持到 30%：不多买不多扣钱', () => {
  const g = fresh();
  setDay(g, 214);
  for (let i = 0; i < 5; i++) { // 先到 25%
    expect(block(g, SYM, 5).ok).toBe(true);
    setDay(g, 214 + (i + 1) * 3);
  }
  expect(block(g, SYM, 3).ok).toBe(true); // 到 28%
  setDay(g, 214 + 18);
  const q = J(g, `takeoverQuoteBlock("${SYM}", 5)`); // 想增 5 个点会越过 30%
  expect(q.trimmedTo30).toBe(true);
  expect(q.stakeAfterPct).toBeGreaterThanOrEqual(30);
  expect(q.stakeAfterPct).toBeLessThan(30.1);
  const cash0 = cash(g);
  const r = block(g, SYM, 5);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.total);
  expect(row(g).canOffer).toBe(true);
});

test('冷却与拒绝零副作用：披露期/百分点不对/没这家/现金不够都不动钱不落键', () => {
  const g = fresh();
  expect(block(g, SYM, 1).ok).toBe(true);
  const before = snap(g);
  const again = block(g, SYM, 1);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(again.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(before);
  setDay(g, 216); // 还差一天
  expect(block(g, SYM, 1).reason).toBe('cooldown');
  setDay(g, 217); // 冷却满三天
  expect(block(g, SYM, 1).ok).toBe(true);

  const poor = fresh(265700); // 开局现金买不起大宗
  const poorBefore = snap(poor);
  for (const [sym, pts] of [[SYM, 0], [SYM, 5.1], [SYM, 'abc'], ['999999.SH', 1], ['__proto__', 1]]) {
    expect(block(poor, sym, pts).ok).toBe(false);
  }
  const noCash = block(poor, SYM, 5);
  expect(noCash.ok).toBe(false);
  expect(noCash.reason).toBe('cash');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.takeover336')).toBeUndefined();
  expect(ev(poor, '({}).polluted')).toBeUndefined();
});

test('没到 30% 发不了要约：拒绝零副作用，报价摆明还差多少', () => {
  const g = fresh();
  const before = snap(g);
  const q = J(g, `takeoverQuoteOffer("${SYM}", 51, 25)`);
  expect(q.ok).toBe(true);
  expect(q.can).toBe(false);
  expect(q.reason).toBe('trigger');
  const r = offer(g, SYM, 51, 25);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('trigger');
  expect(r.msg).toContain('30%');
  for (const [target, premium] of [[30, 25], [76, 25], [51, 9], [51, 41], ['x', 25]]) {
    expect(offer(g, SYM, target, premium).ok).toBe(false);
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.takeover336')).toBeUndefined();
});

test('要约溢价给够全额接受控股：真扣钱、只为接受的股付钱、协同只摆预估', () => {
  const g = fresh(10000000000);
  to30(g);
  const q = J(g, `takeoverQuoteOffer("${SYM}", 51, 40)`);
  expect(q.can).toBe(true);
  expect(q.fullAccept).toBe(true);
  expect(q.acceptedQty).toBe(q.desiredQty);
  expect(q.premiumPriceC).toBe(Math.round(q.priceC * 1.4));
  const cash0 = cash(g);
  const r = offer(g, SYM, 51, 40);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q.total);
  expect(r.controlled).toBe(true);
  expect(r.stakeAfterPct).toBeGreaterThanOrEqual(51);
  expect(r.msg).toContain('全额接受');
  expect(r.msg).toContain('过半控股');
  expect(r.msg).toContain('还没进集团账'); // 协同只摆预估
  const after = row(g);
  expect(after.controlled).toBe(true);
  expect(after.controlledDay).toBeGreaterThan(0);
  expect(after.synergy).not.toBeNull();
  expect(after.synergy.appliedToLedger).toBe(false);
  expect(after.synergy.estAnnual).toBeLessThanOrEqual(after.synergy.capAnnual);
  expect(J(g, 'takeoverSummary()').synergyAppliedToLedger).toBe(false);
  expect(J(g, 'takeoverSummary()').controlledCount).toBe(1);
});

test('要约溢价不够只接受一部分：接受比例按基本面定死、重复报价一模一样', () => {
  const g = fresh(10000000000);
  to30(g);
  const q1 = J(g, `takeoverQuoteOffer("${SYM}", 51, 15)`);
  const q2 = J(g, `takeoverQuoteOffer("${SYM}", 51, 15)`);
  expect(q2).toEqual(q1); // 确定性，不掷骰子
  expect(q1.requiredPremiumPct).toBeGreaterThan(15);
  expect(q1.fullAccept).toBe(false);
  expect(q1.acceptancePct).toBeGreaterThan(0);
  expect(q1.acceptancePct).toBeLessThan(100);
  // 接受比例 = (溢价/心里价位)^2（取整手后近似）
  const expectRatio = Math.pow(15 / q1.requiredPremiumPct, 2) * 100;
  expect(Math.abs(q1.acceptancePct - expectRatio)).toBeLessThan(0.5);
  const cash0 = cash(g);
  const r = offer(g, SYM, 51, 15);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - q1.total); // 没接受的那截一分没花
  expect(r.stakeAfterPct).toBeLessThan(51);
  expect(r.controlled).toBe(false);
  expect(r.msg).toContain('只接受了');
  // 六十天内再发要约拒绝零副作用
  const before = snap(g);
  const again = offer(g, SYM, 60, 40);
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(snap(g)).toEqual(before);
  setDay(g, 214 + 18 + 60);
  expect(offer(g, SYM, 51, 40).ok).toBe(true); // 冷却过了可再发
  expect(row(g).controlled).toBe(true);
});

test('好公司要价高：增速利润率越好，大宗溢价与要约心里价位越高', () => {
  const g = fresh();
  const rows = J(g, 'takeoverView().rows');
  const strong = rows.find(r => r.sym === '300211.SZ'); // 餐云科技 增速24%
  const weak = rows.find(r => r.sym === '000901.SZ'); // 南城地产 增速0%
  expect(strong.blockPremiumPct).toBeGreaterThan(weak.blockPremiumPct);
  expect(strong.offerRequiredPremiumPct).toBeGreaterThan(weak.offerRequiredPremiumPct);
  for (const r of rows) {
    expect(r.blockPremiumPct).toBeGreaterThanOrEqual(5);
    expect(r.blockPremiumPct).toBeLessThanOrEqual(15);
    expect(r.offerRequiredPremiumPct).toBeGreaterThanOrEqual(12);
    expect(r.offerRequiredPremiumPct).toBeLessThanOrEqual(30);
  }
});

test('股价涨不给集团加现金：浮盈只动账面，看卡看报价一分不动', () => {
  const g = fresh();
  expect(block(g, SYM, 5).ok).toBe(true);
  const cash0 = cash(g);
  setDay(g, 500);
  const r = row(g);
  expect(r.blockValue).toBe(Math.round(r.blockQty * r.priceC / 100));
  expect(r.blockFloatPnl).toBe(r.blockValue - r.blockCost);
  ev(g, `takeoverCardHTML(); takeoverQuoteBlock("${SYM}", 1);
    takeoverQuoteOffer("${SYM}", 51, 25); takeoverSummary(); takeoverKpis();`);
  expect(cash(g)).toBe(cash0);
});

test('大额增持过大事门：没确认一分不动，确认后照常增持', () => {
  const g = fresh();
  ev(g, `governanceMajorExecuteGate = function (kind, amount, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' };
  };`);
  const before = snap(g);
  const blocked = block(g, SYM, 5);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toBe('gate');
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const q = J(g, `takeoverQuoteBlock("${SYM}", 5)`);
  const r = block(g, SYM, 5, { founderConfirmed: true });
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(before.cash - q.total);
});

test('控股协同预估有上限：餐饮同业控股预估至多按对方营收 0.3% 算、不进账', () => {
  const g = fresh(50000000000);
  to30(g, '603901.SH'); // 粤陈记：餐饮、营收 46 亿、与主业最亲
  const r = offer(g, '603901.SH', 51, 40);
  expect(r.ok).toBe(true);
  expect(r.controlled).toBe(true);
  const after = row(g, '603901.SH');
  expect(after.synergy.capAnnual).toBe(Math.round(after.revYi * 100000000 * 0.003));
  expect(after.synergy.rawAnnual).toBeGreaterThan(after.synergy.capAnnual);
  expect(after.synergy.capped).toBe(true);
  expect(after.synergy.estAnnual).toBe(after.synergy.capAnnual); // 封顶生效
  expect(after.synergy.appliedToLedger).toBe(false);
  const cash0 = cash(g);
  setDay(g, 600);
  ev(g, 'takeoverCardHTML(); takeoverView();');
  expect(cash(g)).toBe(cash0); // 预估不产生现金
});

test('坏档清洗与旧档兼容：原型键/无成本股/超上限股/假披露都收回界内', () => {
  const g = fresh();
  ev(g, `takeoverRestore(JSON.parse('{"v":9,"__proto__":{"polluted":1},' +
    '"companies":{' +
    '"${SYM}":{"blockQty":1e12,"blockCost":1e15,"disclosed":{"5":214,"99":214,"10":99999},' +
    '"lastBlockDay":99999,"offerCount":1e9,' +
    '"lastOffer":{"day":214,"targetPct":999,"premiumPct":999,"acceptedQty":100,"total":1000,"stakeAfterPct":999}},' +
    '"603901.SH":{"blockQty":1000000,"blockCost":0},' +
    '"__proto__":{"blockQty":1,"blockCost":1},"999999.SH":{"blockQty":1,"blockCost":1}},' +
    '"stats":{"blockSpent":1e15},"log":"坏","evil":1}'));`);
  const st = J(g, 'GAME.state.cross.takeover336');
  const r = row(g);
  expect(st.companies[SYM].blockQty).toBeLessThanOrEqual(Math.floor(r.totalShares * 0.75));
  expect(r.stakePct).toBeLessThanOrEqual(75);
  expect(st.companies[SYM].disclosed['99']).toBeUndefined();
  expect(st.companies[SYM].disclosed['10']).toBeLessThanOrEqual(214);
  expect(st.companies[SYM].lastBlockDay).toBeLessThanOrEqual(214);
  expect(st.companies[SYM].lastOffer.targetPct).toBeLessThanOrEqual(75);
  expect(st.companies[SYM].lastOffer.premiumPct).toBeLessThanOrEqual(40);
  expect(st.companies['603901.SH']).toBeUndefined(); // 无成本股收回
  expect(st.companies['999999.SH']).toBeUndefined();
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'takeoverRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.takeover336')).toBeUndefined();
  expect(ev(g, 'takeoverCardHTML()')).toContain('举牌收购');
});

test('takeoverRestore 强制覆盖：上一局持股不串档，存档为准', () => {
  const g = fresh();
  expect(block(g, SYM, 5).ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.takeover336');
  setDay(g, 220);
  expect(block(g, '603901.SH', 5).ok).toBe(true);
  expect(J(g, 'takeoverView()').blockHoldingsCount).toBe(2);
  put(g, 'savedTk336', saved);
  ev(g, 'takeoverRestore(savedTk336)');
  const v = J(g, 'takeoverView()');
  expect(v.blockHoldingsCount).toBe(1);
  expect(v.holdings[0].sym).toBe(SYM);
  ev(g, 'takeoverRestore(null)');
  expect(ev(g, 'GAME.state.cross.takeover336')).toBeUndefined();
  expect(J(g, 'takeoverView()').holdings).toEqual([]);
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

test('卡面真办事：改公司预览摆清溢价，点大宗增持真扣钱、点要约被门槛拦下', () => {
  const g = fresh();
  const html = ev(g, 'takeoverCardHTML()');
  expect(html).toContain('data-tk-field="sym"');
  expect(html).toContain('data-tk-field="points"');
  expect(html).toContain('data-tk-block-preview="1"');
  expect(html).toContain('data-tk-offer-preview="1"');
  expect(html).toContain('data-tk-block="1"');
  expect(html).toContain('data-tk-offer="1"');
  const symSel = fakeEl({ 'data-tk-field': 'sym' }, SYM);
  const points = fakeEl({ 'data-tk-field': 'points' }, '5');
  const target = fakeEl({ 'data-tk-field': 'target' }, '51');
  const premium = fakeEl({ 'data-tk-field': 'premium' }, '25');
  const blockPreview = fakeEl({ 'data-tk-block-preview': '1' });
  const offerPreview = fakeEl({ 'data-tk-offer-preview': '1' });
  const blockBtn = fakeEl({ 'data-tk-block': '1' });
  const offerBtn = fakeEl({ 'data-tk-offer': '1' });
  const root = fakeRoot({
    '[data-tk-field]': [symSel, points, target, premium],
    '[data-tk-block-preview]': [blockPreview],
    '[data-tk-offer-preview]': [offerPreview],
    '[data-tk-block]': [blockBtn],
    '[data-tk-offer]': [offerBtn],
  });
  let redraws = 0;
  put(g, 'fakeRoot336', root);
  put(g, 'fakeRedraw336', () => { redraws++; });
  ev(g, 'takeoverBind(fakeRoot336, fakeRedraw336)');
  symSel.fire('change');
  expect(blockPreview.innerHTML).toContain('城配快运');
  expect(blockPreview.innerHTML).toContain('溢价');
  expect(blockPreview.innerHTML).toContain('披露');
  expect(offerPreview.innerHTML).toContain('30%');
  const cash0 = cash(g);
  const q = J(g, `takeoverQuoteBlock("${SYM}", 5)`);
  blockBtn.click();
  expect(cash(g)).toBe(cash0 - q.total);
  expect(row(g).disclosedPcts).toEqual([5]);
  expect(redraws).toBe(1);
  offerBtn.click(); // 还没到 30%，发不了要约
  expect(cash(g)).toBe(cash0 - q.total);
  expect(redraws).toBe(2);
});

test('文案只写游戏世界的事：阶梯与要约齐全、按钮够大、日期写年月日', () => {
  const g = fresh(10000000000);
  to30(g);
  expect(offer(g, SYM, 51, 40).ok).toBe(true);
  const html = ev(g, 'takeoverCardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', '系数', '封顶', '漏斗', 'AI', 'ROI', '信号函数', '出口', '双计']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['举牌收购', '举牌披露阶梯', '首次举牌披露', '大宗增持',
    '要约收购', '溢价', '持股', '总股本', '控股', '协同预估', '还没进集团账',
    '浮动盈亏', '不会给集团加一分现金', '集团持股']) {
    expect(html).toContain(word);
  }
  for (const pct of ['5%', '10%', '15%', '20%', '30%']) {
    expect(html).toContain(pct);
  }
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
