/* twin v2.57 · 集团财务深化：
 * 子公司登记（海外店 / 区域总部，登记费与月管理费真扣、欠账
 * 明示、可撤销、读不到暂无不能登记）、合并报表（母公司真实
 * 月账与现金 + 子公司真实数逐项列示来源）、内部往来抵消
 * （已进出母公司现金的钱逐笔抵消、不双计、抵消前后对平）、
 * 默认开局零变化、Restore 防串档。海外与区域数据手工注入
 * GAME.state.overseas / region 样本，只读窥视不惊动对方。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');

/* 开局第 214 天，现金 ¥500万；母公司当月账目固定样本：
 * 营收 ¥1,234,567、净利润 ¥234,567（finMonthPL 守卫式读取）。 */
function newGame(cashYuan = 5000000) {
  const g = createGame();
  load(g, 'groupfin.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.money.loan = 1800000;
    finMonthPL = function () {
      return { ym: '2026-12', revC: 123456700, netC: 23456700, partial: false };
    };`);
  return g;
}
/* 海外样本：新加坡店累计营收 200万、成本 170万、净额 30万，
 * 其中 26万已进母公司现金，4万是母公司还欠它的（未结清）。 */
function injectOverseas(g) {
  ev(g, `GAME.state.overseas = {
    stores: [{ id: 'ov-store-1', storeNo: 1, marketId: 'singapore', status: 'open',
      openedDay: 150, debtCny: 0, receivableCny: 40000,
      totals: { days: 64, revenueCny: 2000000, costCny: 1700000,
        netCny: 300000, cashDeltaCny: 260000 } }],
    store: null, log: [], lastTickDay: 214, seq: 3 };`);
}
/* 区域样本：粤港澳大湾区总部运作中，协同累计省 19.2万，
 * 运营费已付 8万，没欠账。 */
function injectRegion(g) {
  ev(g, `GAME.state.region = {
    clusters: { gba: { active: true, synergy: true, sinceDay: 160,
      closedDay: null, nextBillDay: 250, arrears: 0,
      feesPaid: 80000, savingsGot: 192000 } },
    log: [], lastDay: 214, lastTickDay: 214, seq: 2 };`);
}

test('零变化：没登记不落键，只读/渲染/日界/Restore 不动现金不编生意', () => {
  const g = newGame();
  const ov = J(g, 'groupfinOverview()');
  expect(ov.started).toBe(false);
  expect(ov.candidates).toEqual([]);
  expect(ov.candidateNotes.join('')).toContain('海外业务暂无');
  expect(ov.candidateNotes.join('')).toContain('区域总部暂无');
  expect(ov.subs).toEqual([]);
  expect(ov.consolidated.cashYuan).toBe(5000000);
  expect(ov.consolidated.monthNetYuan).toBe(234567);
  expect(ov.consolidated.standaloneTotalYuan).toBe(0);
  expect(ev(g, 'groupfinHTML()')).toContain('还没有登记过子公司');
  expect(J(g, 'groupfinV257Tick(400)').changed).toBe(false);
  expect(ev(g, 'groupfinRestore()')).toBe(false);
  const bad = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(bad.ok).toBe(false);
  expect(bad.reason).toContain('暂无');
  expect(ev(g, 'GAME.state.groupfin')).toBeUndefined();
  expect(ev(g, 'GAME.state.overseas')).toBeUndefined(); // 窥视不替对方落键
  expect(ev(g, 'GAME.state.region')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
});

test('登记：海外店与区域总部登记费真扣，重复登记拒绝，现金不够整笔拒绝不落键', () => {
  const g = newGame();
  injectOverseas(g); injectRegion(g);
  const ov0 = J(g, 'groupfinOverview()');
  expect(ov0.candidates.map(c => c.sourceId)).toEqual(['overseas:ov-store-1', 'region:gba']);
  expect(ov0.candidates.every(c => c.eligible)).toBe(true);
  expect(ev(g, 'GAME.state.groupfin')).toBeUndefined(); // 只看不落键

  const r1 = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(r1.ok).toBe(true);
  expect(r1.setupFeeYuan).toBe(100000);
  expect(r1.nextBillDay).toBe(244);
  expect(cash(g)).toBe(4900000);
  const dup = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(dup.ok).toBe(false);
  expect(cash(g)).toBe(4900000); // 不重复扣
  const r2 = J(g, `GAME.mut.groupfin.register('region:gba')`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(4800000);
  expect(J(g, 'groupfinOverview()').activeSubCount).toBe(2);

  const poor = newGame(50000);
  injectOverseas(poor);
  const no = J(poor, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(no.ok).toBe(false);
  expect(no.reason).toContain('现金不够');
  expect(cash(poor)).toBe(50000);
  expect(ev(poor, 'GAME.state.groupfin')).toBeUndefined();
});

test('关了的海外店、撤销的区域总部不能登记，明示暂无', () => {
  const g = newGame();
  ev(g, `GAME.state.overseas = { stores: [{ id: 'ov-store-1', storeNo: 1,
      marketId: 'bangkok', status: 'closed', totals: { netCny: 1, cashDeltaCny: 1 } }] };
    GAME.state.region = { clusters: { yrd: { active: false, synergy: false,
      arrears: 0, feesPaid: 0, savingsGot: 0 } } };`);
  const ov = J(g, 'groupfinOverview()');
  expect(ov.candidates).toEqual([]);
  expect(ov.candidateNotes.join('')).toContain('暂无可登记的门店');
  expect(ov.candidateNotes.join('')).toContain('暂无可登记的');
  expect(J(g, `GAME.mut.groupfin.register('region:yrd')`).ok).toBe(false);
  expect(ev(g, 'GAME.state.groupfin')).toBeUndefined();
  expect(cash(g)).toBe(5000000);
});

test('合并报表与抵消对平：逐项列来源、已进现金的钱不双计、本月净利不叠加子公司', () => {
  const g = newGame();
  injectOverseas(g); injectRegion(g);
  const ovBefore = ev(g, 'JSON.stringify(GAME.state.overseas)');
  const rgBefore = ev(g, 'JSON.stringify(GAME.state.region)');
  J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  const ov = J(g, 'groupfinOverview()');
  // 窥视与登记都不改海外/区域的账
  expect(ev(g, 'JSON.stringify(GAME.state.overseas)')).toBe(ovBefore);
  expect(ev(g, 'JSON.stringify(GAME.state.region)')).toBe(rgBefore);
  // 母公司真实账
  expect(ov.parent).toMatchObject({ cashYuan: 4800000, loanYuan: 1800000,
    monthRevYuan: 1234567, monthNetYuan: 234567, monthYm: '2026-12' });
  const ovSub = ov.subs.find(s => s.kind === 'overseas');
  const rgSub = ov.subs.find(s => s.kind === 'region');
  expect(ovSub.lines).toContainEqual({ label: '累计净额', amountYuan: 300000,
    source: '这家海外店自己的经营账，折人民币' });
  expect(rgSub.lines[0]).toMatchObject({ label: '协同累计省下的钱', amountYuan: 192000 });
  // 累计贡献 = 已进出母公司现金 + 尚未结清，逐家对平
  expect(ovSub).toMatchObject({ standaloneYuan: 200000, settledYuan: 160000, unsettledYuan: 40000 });
  expect(rgSub).toMatchObject({ standaloneYuan: 12000, settledYuan: 12000, unsettledYuan: 0 });
  const con = ov.consolidated;
  expect(con).toMatchObject({ complete: true, standaloneTotalYuan: 212000,
    settledTotalYuan: 172000, unsettledTotalYuan: 40000,
    contributionBalanced: true, eliminationTotalYuan: -172000,
    cashYuan: 4800000, monthNetYuan: 234567 }); // 本月净利不叠加累计贡献
  // 抵消逐笔：海外净额进现金、区域协同与运营费、两笔登记费
  expect(con.eliminations.map(e => e.amountYuan)).toEqual([-260000, 100000, -112000, 100000]);
  expect(con.eliminations[0].basis).toContain('已经真进真出母公司现金');
  expect(con.eliminations[2].basis).toContain('协同省下的');
  expect(con.eliminations[1].basis).toContain('只扣一次');
  // 现金对平：母公司现金 + 已进出数 + 抵消数 = 合并现金
  expect(con.cashReconciliation).toMatchObject({ parentCashYuan: 4800000,
    settledYuan: 172000, eliminationYuan: -172000,
    consolidatedCashYuan: 4800000, balanced: true });
  // 只读现算不动现金、不落新键
  J(g, 'groupfinOverview()'); ev(g, 'groupfinHTML()');
  expect(cash(g)).toBe(4800000);
});

test('管理费：满 30 天真扣、幂等不重复扣；现金不够记欠账，宽裕后日界自动补付', () => {
  const g = newGame();
  injectOverseas(g); injectRegion(g);
  J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  J(g, `GAME.mut.groupfin.register('region:gba')`);
  ev(g, 'GAME.state.time.day = 243;');
  expect(J(g, 'groupfinV257Tick(243)').chargedYuan || 0).toBe(0);
  expect(cash(g)).toBe(4800000);
  ev(g, 'GAME.state.time.day = 244;');
  const t = J(g, 'groupfinV257Tick(244)');
  expect(t).toMatchObject({ changed: true, chargedYuan: 24000 });
  expect(cash(g)).toBe(4776000);
  expect(J(g, 'groupfinV257Tick(244)').changed).toBe(false); // 幂等
  expect(cash(g)).toBe(4776000);
  let ov = J(g, 'groupfinOverview()');
  expect(ov.consolidated).toMatchObject({ standaloneTotalYuan: 188000,
    settledTotalYuan: 148000, unsettledTotalYuan: 40000, contributionBalanced: true });

  // 下一期现金不够：记欠账明示，现金一分不动
  ev(g, 'GAME.state.money.cash = 5000; GAME.state.time.day = 274;');
  const t2 = J(g, 'groupfinV257Tick(274)');
  expect(t2).toMatchObject({ arrearsAddedYuan: 24000, chargedYuan: 0 });
  expect(cash(g)).toBe(5000);
  ov = J(g, 'groupfinOverview()');
  expect(ov.arrearsTotalYuan).toBe(24000);
  expect(ov.subs.every(s => s.arrearsYuan === 12000)).toBe(true);
  expect(ev(g, 'groupfinHTML()')).toContain('还欠着管理费 ¥12,000');
  // 欠账进合并账：贡献扣欠账，未结清含欠账，仍对平
  expect(ov.consolidated).toMatchObject({ standaloneTotalYuan: 164000,
    settledTotalYuan: 148000, unsettledTotalYuan: 16000, contributionBalanced: true });
  // 现金宽裕后下一天自动补付
  ev(g, 'GAME.state.money.cash = 105000; GAME.state.time.day = 275;');
  const t3 = J(g, 'groupfinV257Tick(275)');
  expect(t3).toMatchObject({ arrearsPaidYuan: 24000 });
  expect(cash(g)).toBe(81000);
  expect(J(g, 'groupfinOverview()').arrearsTotalYuan).toBe(0);
});

test('撤销与重新登记：撤销停扣费、欠账挡重新登记、补清后可再登记且累计不抹', () => {
  const g = newGame();
  injectOverseas(g);
  const r = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  ev(g, 'GAME.state.money.cash = 1000; GAME.state.time.day = 244;');
  J(g, 'groupfinV257Tick(244)'); // 管理费欠账 12,000
  const rv = J(g, `GAME.mut.groupfin.revoke('${r.sub.id}')`);
  expect(rv).toMatchObject({ ok: true, arrearsYuan: 12000 });
  // 撤销后不再扣费（跳过两期也只重试旧欠账，现金不够仍欠着）
  ev(g, 'GAME.state.time.day = 304;');
  const t = J(g, 'groupfinV257Tick(304)');
  expect(t.chargedYuan || 0).toBe(0);
  expect(t.arrearsAddedYuan || 0).toBe(0);
  expect(J(g, 'groupfinOverview()').arrearsTotalYuan).toBe(12000);
  // 欠账没补清不能重新登记；补清（现金不够先拒绝）后可以
  ev(g, 'GAME.state.money.cash = 5000000;');
  const blocked = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.reason).toContain('补清了再重新登记');
  const pay = J(g, `GAME.mut.groupfin.payArrears('${r.sub.id}')`);
  expect(pay).toMatchObject({ ok: true, paidYuan: 12000 });
  expect(cash(g)).toBe(4988000);
  const again = J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  expect(again.ok).toBe(true);
  expect(cash(g)).toBe(4888000); // 再付一次登记费
  const sub = J(g, 'groupfinOverview()').subs[0];
  expect(sub).toMatchObject({ active: true, registerCount: 2,
    setupFeesPaidYuan: 200000, mgmtFeesPaidYuan: 12000, arrearsYuan: 0 });
  // 撤销后合并范围不再含它
  J(g, `GAME.mut.groupfin.revoke('${r.sub.id}')`);
  const ov = J(g, 'groupfinOverview()');
  expect(ov.activeSubCount).toBe(0);
  expect(ov.consolidated.standaloneTotalYuan).toBe(0);
  expect(ov.consolidated.eliminations).toEqual([]);
});

test('暂无口径：母公司月账读不到标暂无；子公司原账消失标暂无且合并明示不全', () => {
  const g = newGame();
  injectOverseas(g);
  J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  ev(g, 'finMonthPL = function () { return null; };');
  let ov = J(g, 'groupfinOverview()');
  expect(ov.parent.monthRevYuan).toBeNull();
  expect(ov.consolidated.monthNetYuan).toBeNull(); // 不拿子公司累计数顶替
  expect(ov.consolidated.monthNote).toContain('暂无');
  expect(ev(g, 'groupfinHTML()')).toContain('本月账目暂无');
  // 海外账消失：这一家标暂无，合并数不拿零冒充
  ev(g, 'delete GAME.state.overseas;');
  ov = J(g, 'groupfinOverview()');
  expect(ov.subs[0].sourceAvailable).toBe(false);
  expect(ov.subs[0].standaloneYuan).toBeNull();
  expect(ov.consolidated.complete).toBe(false);
  expect(ov.consolidated.standaloneTotalYuan).toBeNull();
  expect(ov.consolidated.cashYuan).toBe(4900000); // 现金仍是真数
  expect(ev(g, 'groupfinHTML()')).toContain('合并数还不全');
});

test('Restore 自愈残档且防串档：坏记录清掉、重复登记只留一本，换档不重放', () => {
  const g = newGame();
  ev(g, `GAME.state.groupfin = { subs: [
      { id: 'sub-1', sourceId: 'region:gba', kind: 'region', name: '粤港澳大湾区子公司',
        active: true, registeredDay: 214, arrearsYuan: -5 },
      { id: 'sub-2', sourceId: 'region:gba', kind: 'region', name: '重复的一本', active: true },
      { id: 'sub-3', sourceId: 'x:1', kind: '别的', name: '坏记录', active: true },
      null ],
    log: [{ text: '旧记录' }, { nope: 1 }], seq: 'x' };`);
  expect(ev(g, 'groupfinRestore()')).toBe(true);
  const ov = J(g, 'groupfinOverview()');
  expect(ov.subs.length).toBe(1);
  expect(ov.subs[0]).toMatchObject({ name: '粤港澳大湾区子公司', arrearsYuan: 0,
    setupFeesPaidYuan: 0, registerCount: 1 });
  expect(ov.log.length).toBe(1);
  // 换一份新档（清掉登记账）：Restore 不落键、不把旧登记带回来
  ev(g, 'delete GAME.state.groupfin;');
  injectRegion(g);
  expect(ev(g, 'groupfinRestore()')).toBe(false);
  expect(ev(g, 'GAME.state.groupfin')).toBeUndefined();
  const fresh = J(g, 'groupfinOverview()');
  expect(fresh.subs).toEqual([]);
  expect(fresh.candidates[0].registered).toBe(false);
  expect(cash(g)).toBe(5000000);
});

test('界面：名单、合并报表、抵消明细与按钮齐全，无禁词', () => {
  const g = newGame();
  injectOverseas(g); injectRegion(g);
  J(g, `GAME.mut.groupfin.register('overseas:ov-store-1')`);
  const html = ev(g, 'groupfinHTML()');
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  expect(html).toContain('集团账目与子公司');
  expect(html).toContain('行无疆·新加坡子公司');
  expect(html).toContain('粤港澳大湾区子公司');
  expect(html).toContain('合并报表');
  expect(html).toContain('内部往来抵消');
  expect(html).toContain('对平账');
  expect(html).toContain('同一笔钱没有算两遍');
  expect(html).toContain(`GAME.mut.groupfin.register('region:gba')`);
  expect(html).toContain('GAME.mut.groupfin.revoke(');
  expect(ev(g, 'typeof GAME.sel.groupfinOverview')).toBe('function');
  expect(ev(g, 'typeof GAME.mut.groupfin.tick')).toBe('function');
});
