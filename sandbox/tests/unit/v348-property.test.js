/* twin v3.48 · 名下房产出租与买卖（property-ops348.js）：
 * 类型补齐商业地产整栋/写字楼整层/公寓楼/独立商铺/商
 * 业综合体份额加原有住宅（读 founderLife.assets 原账，
 * 不另造房子账）；逐层定用途、招租等日子签约、每月收
 * 租只进房东一处现金账、续租窗口、涨太狠退租；集团物
 * 业费逐月真扣欠费变差维修付清，个人物业费随家里开销
 * 不重复扣；出售挂牌/急售八二折，个人房产交回 fdrSell
 * 原路；抵押走 bankApplyLoan 银行授信账防一房两押；集
 * 团个人互转按估值公平价真付款加关联审查备案。开局零
 * 变化只看不落键、拒绝零副作用、property348 懒种子读
 * 档强制覆盖防串档、坏数据清洗原型键防护。 */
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
const personalYuan = g => ev(g, 'GAME.state.capital.accounts.founder.bankC') / 100;
function fresh(groupAmt = 30000000, personalAmt = 20000000) {
  const g = createGame();
  load(g, 'property-ops348.js');
  ev(g, `GAME.state.money.cash = ${groupAmt};
  GAME.state.capital = { accounts: { founder: { bankC: ${personalAmt} * 100 }, corp: {} } };
  GAME.state.founderLife = { seq: 10, ledger: [], related: [], relatedWarnings: [],
    assets: [
      { id: 'seed-home', catalogId: null, kind: 'house', name: '自住房', buyDay: 1,
        buyPriceC: 420000000, valueC: 420000000, monthCostC: 120000, status: '持有',
        sellDays: 60, rentC: 0, mortgageDebtId: null, listDay: null, sellDueDay: null, sellPriceC: null },
      { id: 'seed-shop', catalogId: 'house-shop', kind: 'house', name: '临街商铺', buyDay: 50,
        buyPriceC: 198000000, valueC: 198000000, monthCostC: 150000, status: '持有',
        sellDays: 75, rentC: 0, mortgageDebtId: null, listDay: null, sellDueDay: null, sellPriceC: null },
      { id: 'seed-car', catalogId: null, kind: 'car', name: '家用车', buyDay: 1,
        buyPriceC: 38000000, valueC: 38000000, monthCostC: 350000, status: '持有', sellDays: 14 }
    ] };`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const view = g => J(g, 'property348View()');
const snap = g => J(g, `({ group: GAME.state.money.cash,
  personalC: GAME.state.capital.accounts.founder.bankC,
  prop348: (GAME.state.cross && GAME.state.cross.property348) || null,
  flAssets: GAME.state.founderLife.assets.length })`);

test('开局零变化只看不落键：原账住宅与商铺摆出、五类新房产可买、一分不动', () => {
  const g = fresh();
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.catalog.map(c => c.label)).toEqual(
    ['商业地产整栋', '写字楼整层', '公寓楼', '独立商铺', '商业综合体份额']);
  expect(v.props.map(p => p.name)).toEqual(['自住房', '临街商铺']); // 车不算房产
  const home = v.props[0];
  expect(home.typeLabel).toBe('住宅');
  expect(home.ownerLabel).toBe('老板个人名下');
  expect(home.valueYuan).toBe(4200000);
  expect(home.band.label).toBe('▲ 黄·空置待租');
  expect(home.floors[0].marketRentYuan).toBe(10500); // 420万×3%÷12
  expect(v.totals).toEqual({ groupValueYuan: 0, personalValueYuan: 6180000,
    rentInYuan: 0, groupUpkeepYuan: 0, vacantFloors: 2, propTotal: 2 });
  expect(J(g, 'property348Kpis()').length).toBe(4);
  expect(ev(g, 'property348GroupAssetYuan()')).toBe(0);
  const html = ev(g, 'property348CardHTML()');
  expect(html).toContain('名下房产 · 出租与买卖');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.property348')).toBeUndefined();
  expect(J(g, 'property348Tick()').changed).toBe(0); // 没建状态逐日落账也不落键
  expect(ev(g, 'GAME.state.cross.property348')).toBeUndefined();
});

test('界面：类型楼层租客齐全、按钮够大、文案只写游戏世界', () => {
  const g = fresh();
  J(g, `property348Buy('commercial', 'group', {})`);
  const html = ev(g, 'property348CardHTML()');
  for (const s of ['再买一处', '手里的房产', '商业地产整栋·1号', '集团名下',
    '第1层（零售）', '第6层（办公）', '招租', '续租一年', '涨租 5%',
    '定这一层用途', '维修付清欠费', '挂牌出售', '急售八二折',
    '向银行抵押贷款', '按估值转到老板个人名下',
    'property348-card', 'data-property348-buy', 'data-property348-lease']) {
    expect(html).toContain(s);
  }
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(10);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '懒种子', '残差', '指纹', '封顶', '架构']) {
    expect(html).not.toContain(bad);
  }
});

test('集团买商铺招租收租：真扣集团现金、等日子签约、租金只进集团一处', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  expect(buy.ok).toBe(true);
  expect(groupCash(g)).toBe(30000000 - 1980000);
  expect(personalYuan(g)).toBe(20000000); // 个人一分不动
  const lease = J(g, `property348LeaseOut('${buy.id}', 0, {})`);
  expect(lease.ok).toBe(true);
  expect(lease.askYuan).toBe(8300); // 198万×5%÷12 取整
  expect(lease.readyDateTxt).toBe('2026年12月10日'); // 按行情要价等七天
  adv(g, 6);
  expect(J(g, 'property348Tick()').changed).toBe(0); // 还没到签约日子
  adv(g, 1);
  const tick = J(g, 'property348Tick()');
  expect(tick.changed).toBe(1);
  expect(groupCash(g)).toBe(30000000 - 1980000 + 8300); // 首月租金进集团
  expect(personalYuan(g)).toBe(20000000);
  const p = view(g).props.find(x => x.id === buy.id);
  expect(p.band.label).toBe('● 绿·全租出去了');
  expect(p.floors[0].tenant.name).toBeTruthy();
  expect(p.rentInYuan).toBe(8300);
  adv(g, 30); // 次月收租 + 集团物业费 1500 同日落账
  J(g, 'property348Tick()');
  expect(groupCash(g)).toBe(30000000 - 1980000 + 8300 * 2 - 1500);
  J(g, 'property348Tick()'); // 同日再落账不重收
  expect(groupCash(g)).toBe(30000000 - 1980000 + 8300 * 2 - 1500);
  expect(view(g).stats.rentCollectedYuan).toBe(16600);
  expect(view(g).stats.upkeepPaidYuan).toBe(1500);
});

test('个人买公寓楼：登记进名下原账、租金进个人、物业费不重复扣', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('apartment', 'personal', {})`);
  expect(buy.ok).toBe(true);
  expect(personalYuan(g)).toBe(20000000 - 9600000);
  expect(groupCash(g)).toBe(30000000);
  const fl = J(g, 'GAME.state.founderLife.assets');
  const mine = fl.find(a => a.name === buy.name);
  expect(mine.kind).toBe('house');
  expect(mine.valueC).toBe(960000000);
  expect(mine.monthCostC).toBe(1400000);
  const lease = J(g, `property348LeaseOut('${buy.id}', 0, {})`);
  expect(lease.askYuan).toBe(3000); // 960万×3%÷8层÷12
  adv(g, 7);
  J(g, 'property348Tick()');
  expect(personalYuan(g)).toBe(20000000 - 9600000 + 3000);
  adv(g, 30);
  J(g, 'property348Tick()');
  // 次月租金 +3000；每月物业 14000 随家里开销走，这里不重扣
  expect(personalYuan(g)).toBe(20000000 - 9600000 + 6000);
  expect(groupCash(g)).toBe(30000000);
  const ledger = J(g, 'GAME.state.founderLife.ledger');
  expect(ledger.filter(x => x.kind === 'rent').length).toBe(2);
  expect(ledger.filter(x => x.kind === 'buy').length).toBe(1);
});

test('要价太高招租等得久、离谱要价拒绝、原账商铺也能招租', () => {
  const g = fresh();
  const high = J(g, `property348LeaseOut('fl:seed-shop', 0, { rentYuan: 11000 })`);
  expect(high.ok).toBe(true); // 行情 8300，要价高三成多等九十天
  expect(high.readyDay - ev(g, 'GAME.state.time.day')).toBe(90);
  const after = snap(g);
  for (const code of [`property348LeaseOut('fl:seed-shop', 0, {})`,
    `property348LeaseOut('fl:seed-home', 0, { rentYuan: 999999 })`,
    `property348LeaseOut('fl:seed-home', 3, {})`,
    `property348LeaseOut('不存在', 0, {})`,
    `property348LeaseOut('__proto__', 0, {})`,
    `property348LeaseOut('fl:seed-home', 0, { termMonths: 3 })`]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.msg).toContain('钱一分没动');
  }
  expect(snap(g)).toEqual(after); // 拒绝零副作用
  adv(g, 90);
  J(g, 'property348Tick()');
  expect(personalYuan(g)).toBe(20000000 + 11000); // 原账商铺租金进个人
  expect(groupCash(g)).toBe(30000000);
});

test('楼层用途规划：空层真扣改造钱、有人住拒绝、综合体份额改不了', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('commercial', 'group', {})`);
  const plan = J(g, `property348PlanFloor('${buy.id}', 0, 'food', {})`);
  expect(plan.ok).toBe(true);
  expect(plan.costYuan).toBe(30000);
  expect(groupCash(g)).toBe(30000000 - 18000000 - 30000);
  const p = view(g).props.find(x => x.id === buy.id);
  expect(p.floors[0].useLabel).toBe('餐饮');
  expect(p.floors[0].marketRentYuan).toBe(13800); // 1800万×5.5%÷6÷12
  const after = snap(g);
  expect(J(g, `property348PlanFloor('${buy.id}', 0, 'food', {})`).reason).toBe('state');
  expect(J(g, `property348PlanFloor('${buy.id}', 0, 'home', {})`).reason).toBe('none'); // 整栋不能住人
  expect(snap(g)).toEqual(after);
  J(g, `property348LeaseOut('${buy.id}', 1, {})`);
  adv(g, 7);
  J(g, 'property348Tick()');
  expect(J(g, `property348PlanFloor('${buy.id}', 1, 'office', {})`).reason).toBe('state'); // 有租客
  const complex = J(g, `property348Buy('complex', 'group', {})`);
  expect(complex.ok).toBe(true);
  expect(J(g, `property348PlanFloor('${complex.id}', 0, 'food', {})`).msg).toContain('改不了');
});

test('续租与涨租：窗口外拒绝、涨五成租客退租、涨5%同意且半年只谈一次', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  J(g, `property348LeaseOut('${buy.id}', 0, { termMonths: 6 })`);
  adv(g, 7);
  J(g, 'property348Tick()');
  expect(J(g, `property348Renew('${buy.id}', 0, {})`).reason).toBe('state'); // 还没进九十天窗口
  const raise = J(g, `property348RaiseRent('${buy.id}', 0, 5, {})`);
  expect(raise.ok).toBe(true);
  expect(raise.left).toBe(false);
  expect(raise.rentYuan).toBe(8720); // 8300×1.05 取整到十元
  expect(J(g, `property348RaiseRent('${buy.id}', 0, 5, {})`).reason).toBe('state'); // 半年内只谈一次
  adv(g, 100); // 进续租窗口（租约共 180 天）
  const renew = J(g, `property348Renew('${buy.id}', 0, { termMonths: 12 })`);
  expect(renew.ok).toBe(true);
  adv(g, 81); // 过了涨租间隔
  const harsh = J(g, `property348RaiseRent('${buy.id}', 0, 20, {})`);
  expect(harsh.ok).toBe(true);
  expect(harsh.left).toBe(true); // 涨太狠退租
  const p = view(g).props.find(x => x.id === buy.id);
  expect(p.floors[0].tenant).toBeNull();
  expect(p.band.label).toBe('▲ 黄·空置待租');
  expect(view(g).log[0].text).toContain('退租搬走了');
});

test('租约到期没续租客搬走、空置集团房产物业费照扣', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('office', 'group', {})`);
  J(g, `property348LeaseOut('${buy.id}', 0, { termMonths: 6 })`);
  adv(g, 7);
  J(g, 'property348Tick()');
  const rent = view(g).props.find(x => x.id === buy.id).rentInYuan;
  expect(rent).toBe(21800); // 580万×4.5%÷12 取整
  adv(g, 181);
  J(g, 'property348Tick()');
  const p = view(g).props.find(x => x.id === buy.id);
  expect(p.floors[0].tenant).toBeNull();
  expect(view(g).log.some(x => x.text.includes('租约到期搬走了'))).toBe(true);
  const cashBefore = groupCash(g);
  adv(g, 30);
  J(g, 'property348Tick()');
  expect(groupCash(g)).toBe(cashBefore - 9500); // 空置持有成本照扣
});

test('集团物业费欠费：现金不够记欠费状况变差、维修付清恢复', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  ev(g, 'GAME.state.money.cash = 100;');
  adv(g, 30);
  J(g, 'property348Tick()');
  let p = view(g).props.find(x => x.id === buy.id);
  expect(p.arrearsYuan).toBe(1500);
  expect(p.condition).toBe(90);
  expect(p.band.label).toBe('■ 红·欠物业费');
  expect(J(g, `property348Sell('${buy.id}', { urgent: true })`).reason).toBe('state'); // 欠费不能卖
  ev(g, 'GAME.state.money.cash = 100000;');
  const repair = J(g, `property348Repair('${buy.id}', {})`);
  expect(repair.ok).toBe(true);
  expect(repair.costYuan).toBe(5500); // 欠费1500 + 维修4000
  expect(groupCash(g)).toBe(100000 - 5500);
  p = view(g).props.find(x => x.id === buy.id);
  expect(p.arrearsYuan).toBe(0);
  expect(p.condition).toBe(100);
  expect(J(g, `property348Repair('${buy.id}', {})`).reason).toBe('state'); // 好好的不用修
});

test('集团房产出售：挂牌等日子成交、急售八二折、撤牌', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  const list = J(g, `property348Sell('${buy.id}', {})`);
  expect(list.ok).toBe(true);
  expect(list.priceYuan).toBeGreaterThanOrEqual(Math.round(1980000 * 0.94));
  expect(list.priceYuan).toBeLessThanOrEqual(1980000);
  expect(J(g, `property348Sell('${buy.id}', {})`).reason).toBe('state'); // 已挂牌
  expect(J(g, `property348LeaseOut('${buy.id}', 0, {})`).reason).toBe('state'); // 挂牌中不招租
  const cashBefore = groupCash(g);
  adv(g, 75);
  J(g, 'property348Tick()');
  expect(groupCash(g)).toBe(cashBefore + list.priceYuan - 3000); // v3.49 挂牌期间两期物业费照扣
  expect(view(g).props.find(x => x.id === buy.id)).toBeUndefined(); // 卖掉不再摆
  const buy2 = J(g, `property348Buy('shop', 'group', {})`);
  const urgent = J(g, `property348Sell('${buy2.id}', { urgent: true })`);
  expect(urgent.proceedsYuan).toBe(Math.round(1980000 * 0.82));
  const buy3 = J(g, `property348Buy('shop', 'group', {})`);
  J(g, `property348Sell('${buy3.id}', {})`);
  expect(J(g, `property348CancelSell('${buy3.id}')`).ok).toBe(true);
  expect(view(g).props.find(x => x.id === buy3.id).status).toBe('持有');
  expect(view(g).stats.sales).toBe(2);
});

test('个人房产出售交回原路：fdrSell 在场才卖、不在场明说暂缺拒绝', () => {
  const g = fresh();
  const before = snap(g);
  const no = J(g, `property348Sell('fl:seed-home', { urgent: true })`);
  expect(no.ok).toBe(false);
  expect(no.msg).toContain('创始人房产页');
  expect(snap(g)).toEqual(before);
  ev(g, `window.__sold = null;
    fdrSell = function (assetId, opts) {
      window.__sold = { assetId: assetId, urgent: !!opts.urgent };
      GAME.state.founderLife.assets.forEach(function (a) {
        if (a.id === assetId) a.status = '已售';
      });
      GAME.state.capital.accounts.founder.bankC += 344400000;
      return { ok: true, proceedsYuan: 3444000, note: '急售成交，到手 ¥3,444,000' };
    };`);
  const r = J(g, `property348Sell('fl:seed-home', { urgent: true })`);
  expect(r.ok).toBe(true);
  expect(r.proceedsYuan).toBe(3444000);
  expect(J(g, 'window.__sold')).toEqual({ assetId: 'seed-home', urgent: true });
  expect(personalYuan(g)).toBe(20000000 + 3444000); // 钱走原路进个人，不经这里再记一遍
  expect(groupCash(g)).toBe(30000000);
  expect(view(g).props.find(p => p.name === '自住房')).toBeUndefined();
});

test('抵押走银行授信账：申请递交银行、防一房两押、押着不能卖不能转', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('office', 'group', {})`);
  const before = snap(g);
  const noBank = J(g, `property348Mortgage('${buy.id}', { bankId: 'gzcb' })`);
  expect(noBank.ok).toBe(false);
  expect(noBank.msg).toContain('银行那边还没对上');
  expect(snap(g)).toEqual(before);
  ev(g, `GAME.state.bank = { mainBankId: 'gzcb', applications: [], bankLoans: [] };
    window.__loanArgs = null;
    bankApplyLoan = function (bankId, kind, amount, rateType, termDays, opts) {
      window.__loanArgs = { bankId: bankId, kind: kind, amount: amount, opts: opts };
      var app = { id: 'app-1', bankId: bankId, kind: kind, amount: amount,
        collateral: { type: opts.collateralType, value: opts.collateralValue }, status: '审批中' };
      GAME.state.bank.applications.push(app);
      return { ok: true, application: app, approveDays: 1 };
    };`);
  expect(J(g, `property348Mortgage('${buy.id}', { amountYuan: 4000000 })`).reason).toBe('none'); // 超六成
  const r = J(g, `property348Mortgage('${buy.id}', {})`);
  expect(r.ok).toBe(true);
  expect(r.amountYuan).toBe(Math.floor(Math.floor(5800000 * 0.6) * 0.8));
  const args = J(g, 'window.__loanArgs');
  expect(args.kind).toBe('mortgage');
  expect(args.bankId).toBe('gzcb');
  expect(args.opts.collateralValue).toBe(5800000);
  expect(args.opts.collateralType).toBe('property348:' + buy.id);
  expect(groupCash(g)).toBe(30000000 - 5800000); // 申请阶段不进钱，放款走银行账
  adv(g, 10);
  expect(J(g, `property348Mortgage('${buy.id}', {})`).reason).toBe('state'); // 一房两押
  expect(J(g, `property348Sell('${buy.id}', { urgent: true })`).reason).toBe('state');
  expect(J(g, `property348Transfer('${buy.id}', 'personal', {})`).reason).toBe('state');
  expect(J(g, `property348Mortgage('fl:seed-home', {})`).msg).toContain('先把房子转到集团名下');
});

test('公私互转：按估值公平价真付款、关联审查备案十四天了结、付不起不白拿', () => {
  const g = fresh();
  const r = J(g, `property348Transfer('fl:seed-home', 'group', {})`);
  expect(r.ok).toBe(true);
  expect(r.priceYuan).toBe(4200000);
  expect(groupCash(g)).toBe(30000000 - 4200000);
  expect(personalYuan(g)).toBe(20000000 + 4200000);
  const p = view(g).props.find(x => x.name === '自住房');
  expect(p.owner).toBe('group');
  expect(ev(g, 'property348GroupAssetYuan()')).toBe(4200000);
  const warns = J(g, 'GAME.state.founderLife.relatedWarnings');
  expect(warns.length).toBe(1);
  expect(warns[0].status).toBe('审查中');
  expect(warns[0].amountYuan).toBe(4200000);
  adv(g, 14);
  J(g, 'property348Tick()');
  expect(J(g, 'GAME.state.founderLife.relatedWarnings')[0].status).toBe('已处理');
  expect(view(g).log[0].text).toContain('关联审查核对无误');
  // 转回个人：个人真付钱，登记回名下原账
  const back = J(g, `property348Transfer('${p.id}', 'personal', {})`);
  expect(back.ok).toBe(true);
  expect(personalYuan(g)).toBe(20000000);
  expect(groupCash(g)).toBe(30000000);
  expect(view(g).props.find(x => x.name === '自住房').owner).toBe('personal');
  // 付不起不白拿
  const g2 = fresh(1000000, 20000000);
  const poor = J(g2, `property348Transfer('fl:seed-home', 'group', {})`);
  expect(poor.ok).toBe(false);
  expect(poor.reason).toBe('cash');
  expect(groupCash(g2)).toBe(1000000);
  expect(personalYuan(g2)).toBe(20000000);
  expect(ev(g2, 'GAME.state.cross.property348')).toBeUndefined();
});

test('拒绝零副作用与大额核对门：假类型钱不够不落键、集团大额被拦个人不过门', () => {
  const g = fresh(1000000, 1000000);
  const before = snap(g);
  for (const code of [`property348Buy('城堡', 'group', {})`,
    `property348Buy('shop', '隔壁', {})`,
    `property348Buy('shop', 'group', {})`,
    `property348Buy('shop', 'personal', {})`,
    `property348Buy('__proto__', 'group', {})`]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.msg).toContain('钱一分没动');
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.property348')).toBeUndefined();
  const g2 = fresh();
  put(g2, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before2 = snap(g2);
  const gate = J(g2, `property348Buy('shop', 'group', {})`);
  expect(gate.ok).toBe(false);
  expect(gate.reason).toBe('gate');
  expect(gate.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  expect(J(g2, `property348Buy('shop', 'personal', {})`).ok).toBe(true); // 老板自己的钱不过集团门
  expect(J(g2, `property348Buy('shop', 'group', { founderConfirmed: true })`).ok).toBe(true);
});

test('账缺明说暂缺：个人账不在场不编数、集团照常', () => {
  const g = createGame();
  load(g, 'property-ops348.js');
  ev(g, 'GAME.state.money.cash = 30000000;');
  const v = view(g);
  expect(v.props).toEqual([]);
  expect(v.missing.join('')).toContain('还没对上');
  expect(v.personalCashYuan).toBeNull();
  expect(J(g, `property348Buy('shop', 'personal', {})`).ok).toBe(false);
  expect(J(g, `property348Buy('shop', 'group', {})`).ok).toBe(true);
  expect(ev(g, 'property348CardHTML()')).toContain('○ 老板名下房产的账还没对上');
});

test('坏档清洗与读档强制覆盖：原型键假类型未来日子清掉、防串档', () => {
  const g = fresh();
  const buy = J(g, `property348Buy('shop', 'group', {})`);
  J(g, `property348LeaseOut('${buy.id}', 0, {})`);
  const today = ev(g, 'GAME.state.time.day');
  ev(g, `property348Restore(JSON.parse('{"v":9,"__proto__":{"x":1},"seq":5,' +
    '"props":{"假房":{"type":"城堡","owner":"group","buyDay":${today},"valueYuan":100,' +
    '"floors":[{"use":"retail"}]},' +
    '"pr348-9":{"type":"shop","owner":"group","name":"真商铺","buyDay":${today},' +
    '"valueYuan":1980000,"monthCostYuan":1500,"status":"持有","condition":999,"arrearsYuan":-5,' +
    '"floors":[{"use":"retail","tenant":{"name":"坏租客","rentYuan":99999999,' +
    '"startDay":${today + 5},"endDay":${today + 100},"nextRentDay":${today + 35}}}]},' +
    '"pr348-10":{"type":"shop","owner":"personal","buyDay":${today},"floors":[{"use":"retail"}]}},' +
    '"stats":{"buys":1e9},"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.property348');
  expect(st.v).toBe(1);
  expect(Object.keys(st.props)).toEqual(['pr348-9']); // 假类型/个人无原账全清
  expect(st.props['pr348-9'].condition).toBe(100);
  expect(st.props['pr348-9'].arrearsYuan).toBe(0);
  expect(st.props['pr348-9'].floors[0].tenant).toBeNull(); // 未来签约的假租客清掉
  expect(st.stats.buys).toBeLessThanOrEqual(1e12);
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined();
  expect(view(g).totals.rentInYuan).toBe(0); // 坏档刷不出租金
  // 旧档没有这一格：残留删掉
  ev(g, 'property348Restore(undefined);');
  expect(ev(g, 'GAME.state.cross.property348')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  ev(g, 'property348Restore("坏档");');
  expect(ev(g, 'GAME.state.cross.property348')).toBeUndefined();
  expect(ev(g, 'property348Restore()')).toBeNull();
  // 正常存档读回：招租还在
  const g2 = fresh();
  const buy2 = J(g2, `property348Buy('shop', 'group', {})`);
  J(g2, `property348LeaseOut('${buy2.id}', 0, {})`);
  const saved = J(g2, 'GAME.state.cross.property348');
  ev(g, `property348Restore(${JSON.stringify(saved)});`);
  const p = view(g).props.find(x => x.id === buy2.id);
  expect(p.floors[0].listing.askYuan).toBe(8300);
});
