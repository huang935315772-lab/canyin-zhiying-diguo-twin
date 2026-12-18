/* twin v3.42 C组 · 集团钱账一屏（fin-ledger-ops.js）：
 * 钱在哪（集团现金/银行存款/集团证券账户现金/同业股票市值/
 * 举牌股票/信用账户/基金份额与赎回在途）、欠谁的（银行贷款/
 * 公司债/早年借款/两融欠款）全是现账只读汇总，暂缺明说没算
 * 进净家底，绝不另算一本账；创始人个人账户严格隔离单列、
 * 不并入集团，股价涨不给集团加现金。对账提示摆明账对不上、
 * 公司债付息与到期、贷款临近到期、两融担保比例接近预警、
 * 基金赎回在途。老板亲手发起月度对账：真扣审计费只扣集团
 * 现金、九十天冷却、大额核对门、拒绝零副作用，结论记台账；
 * 后果只经部门办事速度一处小截，与组织各截合并压在正负百
 * 分之五内，没办恒等于既有截、开局恒一。开局零变化只看不
 * 落键、坏档清洗防自报白拿。 */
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
const personalC = g => ev(g, 'GAME.state.capital.accounts.founder.bankC');
function fresh(cashAmt = 2000000) {
  const g = createGame();
  load(g, 'capital/capital.js');
  load(g, 'sector-index-ops.js');
  load(g, 'macro-ops.js');
  load(g, 'sector-invest-ops.js');
  load(g, 'takeover-ops.js');
  load(g, 'fund-ops.js');
  load(g, 'margin-ops.js');
  load(g, 'fin3-ops.js');
  load(g, 'founder-view-ops.js');
  load(g, 'org-align-ops.js');
  load(g, 'org-exec-ops.js');
  load(g, 'org-region-ops.js');
  load(g, 'org-staff-ops.js');
  load(g, 'org-page-ops.js');
  load(g, 'org-dynamic-ops.js');
  load(g, 'org-loop-ops.js');
  load(g, 'fin-ledger-ops.js');
  ev(g, `capState(); seedTalent(); seedAppr(); seedCross();
    GAME.state.capital.accounts.corp.sec.availC = 10000000;
    GAME.state.capital.accounts.corp.sec.frozenC = 0;
    GAME.state.capital.accounts.corp.sec.unsettledC = 0;
    GAME.state.capital.accounts.founder.sec.availC = 0;
    GAME.state.capital.accounts.founder.sec.frozenC = 0;
    GAME.state.capital.accounts.founder.sec.unsettledC = 0;
    GAME.state.money.cash = ${cashAmt};`);
  put(g, 'confirm', () => true);
  return g;
}
/* 摆一副齐整的现账：现金 ¥2,000,000、银行存款 ¥200,000、
 * 集团证券账户现金 ¥100,000，欠银行贷款 ¥300,000 与公司债
 * ¥500,000（付息与到期都还远），债务总额 ¥800,000 对得上。 */
function cleanBooks(g) {
  ev(g, `GAME.state.money.cash = 2000000;
    GAME.state.money.loan = 800000;
    GAME.state.bank = {
      deposits: [{ status: 'active', principal: 200000 }],
      bankLoans: [{ status: 'active', balance: 300000, rate: 0.04, dueDay: 514 }],
      deep: { bonds: [{ status: 'active', balance: 500000, principal: 500000,
        couponRate: 0.04, nextCouponDay: 414, dueDay: 1214 }] },
    };`);
  return g;
}
function setDay(g, day) { ev(g, `GAME.state.time.day = ${day}; gDay = ${day};`); }
const view = g => J(g, 'finLedger342View()');
const rowOf = (rows, key) => rows.find(r => r.key === key);
const snap = g => J(g, `({ cash: GAME.state.money.cash, loan: GAME.state.money.loan,
  bank: GAME.state.bank || null,
  personal: GAME.state.capital ? GAME.state.capital.accounts.founder.bankC : null,
  fl: (GAME.state.cross && GAME.state.cross.finledger342) || null })`);

test('开局零变化只看不落键：银行账暂缺明说，早年借款整笔摆明不藏债', () => {
  const g = fresh(265700);
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(rowOf(v.assetRows, 'cash').amount).toBe(265700);
  expect(rowOf(v.assetRows, 'deposits').amount).toBeNull();
  expect(rowOf(v.assetRows, 'sector').amount).toBe(0);
  expect(rowOf(v.assetRows, 'fund').amount).toBe(0);
  expect(rowOf(v.liabRows, 'bankLoans').amount).toBeNull();
  expect(rowOf(v.liabRows, 'bonds').amount).toBeNull();
  expect(rowOf(v.liabRows, 'residual').amount).toBe(1800000);
  expect(rowOf(v.liabRows, 'marginDebt').amount).toBe(0);
  expect(v.missing).toContain('银行存款');
  expect(v.missing).toContain('银行贷款');
  expect(v.missing).toContain('公司债');
  expect(v.complete).toBe(false);
  expect(v.net).toBe(v.assetsTotal - v.liabTotal);
  expect(v.netTxt).toContain('暂缺、没算进来');
  expect(v.personal.amount).toBe(1500000);
  expect(v.personal.txt).toContain('不并入集团净家底');
  expect(v.isolationTxt).toContain('严格隔离');
  expect(v.isolationTxt).toContain('不会给集团加现金');
  expect(v.watchCount).toBeGreaterThanOrEqual(3);
  expect(v.conclusion).toBe('watch');
  expect(J(g, 'finLedger342Summary()').net).toBe(v.net);
  expect(J(g, 'finLedger342Kpis()').length).toBe(4);
  expect(J(g, 'finLedger342QuoteReconcile()').can).toBe(true);
  expect(ev(g, 'finLedger342Delta()')).toBe(0);
  expect(ev(g, `finLedger342SpeedFactor('ops')`)).toBe(1);
  expect(ev(g, `finLedger342SpeedClaim('ops')`)).toBe(0);
  const html = ev(g, 'finLedger342CardHTML()');
  expect(html).toContain('集团钱账一屏');
  expect(html).toContain('暂缺');
  expect(J(g, 'finLedger342Tick()')).toEqual({ ended: 0 });
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.finledger342')).toBeUndefined();
  /* 看汇总不替别本账落键 */
  for (const k of ['sectorinv331', 'fund335', 'margin338', 'takeover336', 'fin331']) {
    expect(ev(g, `GAME.state.cross.${k}`)).toBeUndefined();
  }
});

test('齐整现账一屏对上：钱在哪欠谁的逐行认原账，汇总只读不改账', () => {
  const g = cleanBooks(fresh());
  const before = snap(g);
  const v = view(g);
  expect(rowOf(v.assetRows, 'cash').amount).toBe(2000000);
  expect(rowOf(v.assetRows, 'deposits').amount).toBe(200000);
  expect(rowOf(v.assetRows, 'deposits').source).toContain('银行那边存着的');
  expect(rowOf(v.assetRows, 'corpSecCash').amount).toBe(100000);
  expect(rowOf(v.liabRows, 'bankLoans').amount).toBe(300000);
  expect(rowOf(v.liabRows, 'bonds').amount).toBe(500000);
  expect(rowOf(v.liabRows, 'residual')).toBeUndefined();
  expect(v.assetsTotal).toBe(2300000);
  expect(v.liabTotal).toBe(800000);
  expect(v.net).toBe(1500000);
  expect(v.complete).toBe(true);
  expect(v.watchCount).toBe(0);
  expect(v.conclusion).toBe('clean');
  expect(v.conclusionTxt).toContain('账目齐整');
  expect(v.netTxt).toContain('门店装修设备');
  ev(g, 'finLedger342CardHTML(); finLedger342Summary(); finLedger342Kpis();');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.finledger342')).toBeUndefined();
});

test('对账提示：账对不上、付息临近、贷款到期、逾期都摆明', () => {
  const g = cleanBooks(fresh());
  ev(g, `GAME.state.money.loan = 100000;
    GAME.state.bank.bankLoans[0].dueDay = 224;
    GAME.state.bank.deep.bonds[0].nextCouponDay = 234;
    GAME.state.bank.deep.bonds[0].dueDay = 239;`);
  const v = view(g);
  const txt = v.alerts.map(a => a.text).join('');
  expect(txt).toContain('账对不上');
  expect(txt).toContain('比债务总额还多 ¥700,000');
  expect(v.liabTotal).toBe(800000); /* 按合同合计摆，不按小了的总额藏债 */
  expect(txt).toContain('付息');
  expect(txt).toContain('还有 20 天');
  expect(txt).toContain('这一期利息约 ¥20,000');
  expect(txt).toContain('到期还本 ¥500,000');
  expect(txt).toContain('一笔银行贷款 ¥300,000');
  expect(v.conclusion).toBe('watch');
  expect(v.watchCount).toBeGreaterThanOrEqual(4);

  const g2 = cleanBooks(fresh());
  ev(g2, `GAME.state.bank.bankLoans[0].status = 'overdue';`);
  const txt2 = view(g2).alerts.map(a => a.text).join('');
  expect(txt2).toContain('已经逾期');
});

test('两融担保比例接近预警与基金赎回在途：只读派生摆明', () => {
  const g = cleanBooks(fresh(10000000));
  const buy = J(g, `marginBuy('002512.SZ', 10000)`);
  expect(buy.ok).toBe(true);
  const ms = J(g, 'marginSummary()');
  expect(ms.debt).toBeGreaterThan(0);
  let v = view(g);
  expect(rowOf(v.liabRows, 'marginDebt').amount).toBe(ms.debt);
  expect(rowOf(v.assetRows, 'marginStock').amount).toBe(ms.posValue + ms.creditCash);
  /* 把欠款抬到担保比例 160%：接近 150% 预警线 */
  ev(g, `GAME.state.cross.margin338.debt = ${Math.round((ms.posValue + ms.creditCash) / 1.6)};`);
  v = view(g);
  expect(v.alerts.map(a => a.text).join('')).toContain('接近 150% 预警线');

  const g2 = cleanBooks(fresh());
  expect(J(g2, `fundSubscribe('fund-consume', 50000)`).ok).toBe(true);
  setDay(g2, 215);
  const shares = J(g2, 'fundView()').holdings[0].shares;
  expect(J(g2, `fundRedeem('fund-consume', ${shares})`).ok).toBe(true);
  let v2 = view(g2);
  expect(rowOf(v2.assetRows, 'fundPending').amount).toBeGreaterThan(0);
  expect(v2.alerts.map(a => a.text).join('')).toContain('赎回在途');
  setDay(g2, 220); /* 过了到账日还没落袋（没跑基金日界） */
  v2 = view(g2);
  expect(v2.alerts.map(a => a.text).join('')).toContain('还没落进集团现金');
});

test('发起月度对账真扣审计费：结论记台账，办事小截生效，冷却拒绝零副作用', () => {
  const g = cleanBooks(fresh());
  const personal0 = personalC(g);
  const r = J(g, 'finLedger342Reconcile()');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(12000);
  expect(r.conclusion).toBe('clean');
  expect(r.msg).toContain('账目齐整');
  expect(r.msg).toContain('真扣集团现金');
  expect(cash(g)).toBe(2000000 - 12000);
  expect(personalC(g)).toBe(personal0);
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.round.conclusion).toBe('clean');
  expect(v.log[0].text).toContain('月度对账');
  expect(ev(g, 'finLedger342Delta()')).toBe(0.0006);
  expect(ev(g, `finLedger342SpeedFactor('ops')`)).toBe(1.0006);
  expect(ev(g, `finLedger342SpeedClaim('ops')`)).toBe(0.0006);
  const before = snap(g);
  const again = J(g, 'finLedger342Reconcile()');
  expect(again.ok).toBe(false);
  expect(again.reason).toBe('cooldown');
  expect(again.msg).toContain('钱一分没动');
  expect(snap(g)).toEqual(before);
  /* 好处到期提醒一次，之后恒等于既有截 */
  setDay(g, 214 + 60);
  expect(J(g, 'finLedger342Tick()')).toEqual({ ended: 1 });
  expect(J(g, 'finLedger342Tick()')).toEqual({ ended: 0 });
  expect(ev(g, 'finLedger342Delta()')).toBe(0);
  expect(ev(g, `finLedger342SpeedFactor('ops')`)).toBe(1);
  /* 九十天后可再对一轮 */
  setDay(g, 214 + 90);
  expect(J(g, 'finLedger342Reconcile()').ok).toBe(true);
  expect(cash(g)).toBe(2000000 - 24000);
});

test('办事合并压在正负百分之五内：既有截已到顶时对账截不再叠加', () => {
  const g = cleanBooks(fresh());
  expect(J(g, 'finLedger342Reconcile()').ok).toBe(true);
  put(g, 'orgLoopSpeedFactor', () => 1.05);
  expect(ev(g, `finLedger342SpeedFactor('ops')`)).toBe(1.05);
  expect(ev(g, `finLedger342SpeedClaim('ops')`)).toBe(0);
  put(g, 'orgLoopSpeedFactor', () => 0.95);
  expect(ev(g, `finLedger342SpeedFactor('ops')`)).toBe(0.9506);
  expect(ev(g, `finLedger342SpeedClaim('ops')`)).toBe(0.0006);
});

test('拒绝零副作用：现金不够、大额门没过都不动钱不落键', () => {
  const poor = cleanBooks(fresh());
  ev(poor, 'GAME.state.money.cash = 5000;');
  const poorBefore = snap(poor);
  const r = J(poor, 'finLedger342Reconcile()');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(r.msg).toContain('个人账户的钱不能拿来付');
  expect(snap(poor)).toEqual(poorBefore);
  expect(ev(poor, 'GAME.state.cross.finledger342')).toBeUndefined();

  const gated = cleanBooks(fresh());
  put(gated, 'governanceMajorExecuteGate',
    () => ({ reason: '这件大事须你亲手拍板', needFounderConfirm: true }));
  const gatedBefore = snap(gated);
  const gr = J(gated, 'finLedger342Reconcile()');
  expect(gr.ok).toBe(false);
  expect(gr.reason).toBe('gate');
  expect(gr.needFounderConfirm).toBe(true);
  expect(snap(gated)).toEqual(gatedBefore);
  expect(ev(gated, 'GAME.state.cross.finledger342')).toBeUndefined();
});

test('坏档清洗防自报白拿：没付审计费的轮次不认，付过的起止收回界内', () => {
  const g = cleanBooks(fresh());
  ev(g, `finLedger342Restore(JSON.parse('{"v":9,"__proto__":{"polluted":1},' +
    '"lastDay":99999,"round":{"startDay":214,"untilDay":99999,"cost":1,"alertCount":0},' +
    '"stats":{"rounds":1e12,"spentTotal":1e15},' +
    '"log":[{"day":99999,"text":"假台账"}],"evil":1}'));`);
  let st = J(g, 'GAME.state.cross.finledger342');
  expect(st.round).toBeNull(); /* 没真付过审计费，不白给办事好处 */
  expect(ev(g, 'finLedger342Delta()')).toBe(0);
  expect(st.lastDay).toBeLessThanOrEqual(214);
  expect(st.stats.spentTotal).toBeLessThanOrEqual(100000000);
  expect(st.log[0].day).toBeLessThanOrEqual(214);
  expect(st.evil).toBeUndefined();
  expect(ev(g, '({}).polluted')).toBeUndefined();
  /* 付过审计费的轮次认，但管的日子与结论收回界内 */
  ev(g, `finLedger342Restore({ lastDay: null,
    round: { startDay: 214, untilDay: 99999, cost: 12000, alertCount: 3, conclusion: 'clean' },
    stats: { rounds: 1, spentTotal: 12000 }, log: [] });`);
  st = J(g, 'GAME.state.cross.finledger342');
  expect(st.round.untilDay).toBe(214 + 59);
  expect(st.round.conclusion).toBe('watch'); /* 结论由要留意处数定，不认自报 */
  expect(st.lastDay).toBe(214); /* 冷却绕不过 */
  expect(ev(g, 'finLedger342Delta()')).toBe(0.0006);
  ev(g, 'finLedger342Restore(undefined)'); /* 旧档没有这一格 */
  expect(ev(g, 'GAME.state.cross.finledger342')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  expect(ev(g, 'finLedger342CardHTML()')).toContain('集团钱账一屏');
});

test('读档强制覆盖：上一局对账不串档，存档为准', () => {
  const g = cleanBooks(fresh());
  expect(J(g, 'finLedger342Reconcile()').ok).toBe(true);
  const saved = J(g, 'GAME.state.cross.finledger342');
  ev(g, 'finLedger342Restore(null)');
  expect(view(g).round).toBeNull();
  put(g, 'savedFl342', saved);
  ev(g, 'finLedger342Restore(savedFl342)');
  expect(view(g).round.conclusion).toBe('clean');
  expect(J(g, 'finLedger342Reconcile()').reason).toBe('cooldown');
});

test('个人账户不并入集团：个人钱再多，集团净家底一分不变', () => {
  const g = cleanBooks(fresh());
  const v0 = view(g);
  ev(g, 'GAME.state.capital.accounts.founder.bankC += 1000000000;'); /* 个人多 ¥10,000,000 */
  const v1 = view(g);
  expect(v1.personal.amount).toBe(v0.personal.amount + 10000000);
  expect(v1.assetsTotal).toBe(v0.assetsTotal);
  expect(v1.net).toBe(v0.net);
  const html = ev(g, 'finLedger342CardHTML()');
  expect(html).toContain('创始人个人账户（不并入集团）');
  expect(html).toContain('严格隔离');
});

test('别本账不在场时暂缺明说不编数：只剩现金与早年借款也能看能对', () => {
  const g = createGame();
  load(g, 'fin-ledger-ops.js');
  put(g, 'confirm', () => true);
  const v = view(g);
  expect(rowOf(v.assetRows, 'cash').amount).toBe(12665700);
  for (const key of ['deposits', 'corpSecCash', 'sector', 'takeover', 'marginStock', 'fund']) {
    expect(rowOf(v.assetRows, key).amount).toBeNull();
  }
  expect(rowOf(v.liabRows, 'marginDebt').amount).toBeNull();
  expect(rowOf(v.liabRows, 'residual').amount).toBe(1800000);
  expect(v.personal.amount).toBeNull();
  expect(v.conclusion).toBe('watch');
  expect(ev(g, `finLedger342SpeedFactor('ops')`)).toBe(1);
  const r = J(g, 'finLedger342Reconcile()');
  expect(r.ok).toBe(true);
  expect(r.conclusion).toBe('watch');
  expect(r.msg).toContain('处要留意');
  expect(cash(g)).toBe(12665700 - 12000);
});

function fakeEl(attrs) {
  return {
    attrs, innerHTML: '', listeners: {},
    getAttribute(k) { return this.attrs[k] == null ? null : this.attrs[k]; },
    addEventListener(evName, fn) { this.listeners[evName] = fn; },
    click() { if (this.listeners.click) this.listeners.click(); },
  };
}

test('卡面真办事：点对账真扣集团现金，冷却中再点只提醒不动钱', () => {
  const g = cleanBooks(fresh());
  const html = ev(g, 'finLedger342CardHTML()');
  expect(html).toContain('data-fl342-reconcile="1"');
  expect(html).toContain('眼下可以办');
  const btn = fakeEl({ 'data-fl342-reconcile': '1' });
  const root = { querySelectorAll: sel => (sel === '[data-fl342-reconcile]' ? [btn] : []) };
  let redraws = 0;
  put(g, 'fakeRoot342', root);
  put(g, 'fakeRedraw342', () => { redraws++; });
  ev(g, 'finLedger342Bind(fakeRoot342, fakeRedraw342)');
  const personal0 = personalC(g);
  btn.click();
  expect(cash(g)).toBe(2000000 - 12000);
  expect(personalC(g)).toBe(personal0);
  expect(view(g).round.conclusion).toBe('clean');
  expect(redraws).toBe(1);
  btn.click();
  expect(cash(g)).toBe(2000000 - 12000);
  expect(redraws).toBe(2);
  /* 挂载一行能摆卡（假容器接住卡片节点） */
  const host = { firstChild: null, child: null,
    appendChild(c) { this.child = c; } };
  put(g, 'fakeHost342', host);
  ev(g, 'finLedger342Mount(fakeHost342)');
  expect(host.child).not.toBeNull();
});

test('文案只写游戏世界的事：隔离与暂缺齐全、按钮够大、金额整笔、日期年月日', () => {
  const g = cleanBooks(fresh());
  expect(J(g, 'finLedger342Reconcile()').ok).toBe(true);
  const html = ev(g, 'finLedger342CardHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤',
    '模型口径', '统一账本', '口径', '系数', '封顶', '漏斗', 'AI', 'ROI',
    '信号函数', '出口', '双计']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\d+天/);
  for (const word of ['集团钱账一屏', '钱在哪', '欠谁的', '净家底',
    '集团现金', '银行存款', '银行那边存着的', '同业股票', '基金份额',
    '银行贷款', '公司债', '两融欠款', '创始人个人账户（不并入集团）',
    '严格隔离', '总市值不是公司现金', '不给集团加现金',
    '对账提示', '账目齐整', '发起月度对账', '审计费', '真扣集团现金']) {
    expect(html).toContain(word);
  }
  expect(html).toMatch(/[▲▼●■○]/);
  expect(html).toContain('min-height:44px');
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).toContain('¥1,988,000'); /* 金额整笔摆明不缩写 */
});
