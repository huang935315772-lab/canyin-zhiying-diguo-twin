/* twin v2.54 · C 组品牌出海预备：
 * 调研真扣费真耗时出估算报告、首店筹备分步真扣费（暂停/放弃不退款）、
 * 筹备完成只到待开业（不进门店名单、不产生海外营收）、跨境供应链
 * 搭建+月维护费真扣可停用、现金不够整笔拒绝零副作用、旧档自愈。
 * 加载方式同 v253（createGame + vm 直载）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame(cashYuan = 5000000) {
  const g = createGame(); // 开局第 214 天
  load(g, 'overseas.js');
  ev(g, `GAME.state.money.cash = ${cashYuan};
    GAME.state.stores.list = Array.from({ length: 8 }, (_, i) => ({
      id: i + 1, name: '行无疆·店' + (i + 1), city: '广州', health: 80,
      revenue: 6000, rating: 4.5, staff: 12 }));
    GAME.state.stores.total = 8;`);
  return g;
}
const cash = g => ev(g, 'GAME.state.money.cash');
const setDay = (g, d) => ev(g, `GAME.state.time.day = ${d}; overseasV254Tick(${d});`);
/* 调研一家并等到出报告（第 214 天开始，第 244 天出） */
function researchDone(g, id = 'singapore') {
  const r = J(g, `GAME.mut.overseas.startResearch('${id}')`);
  expect(r.ok).toBe(true);
  setDay(g, 244);
  return r;
}

test('默认开局零变化：只读与渲染不落键、不动现金，tick 零变化', () => {
  const g = newGame();
  const ov = J(g, 'overseasOverview()');
  expect(ov.started).toBe(false);
  expect(ov.markets.map(m => m.name)).toEqual(['新加坡', '曼谷', '吉隆坡', '悉尼']);
  expect(ov.markets.every(m => m.status === 'none' && m.report === null)).toBe(true);
  expect(ov.prep).toBeNull();
  expect(ov.supply).toBeNull();
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('品牌出海预备');
  expect(html).toContain('调研估算');
  expect(html).toContain("GAME.mut.overseas.startResearch('singapore')");
  expect(J(g, 'overseasV254Tick(300)')).toEqual({ ok: true, changed: false });
  expect(ev(g, 'overseasRestore()')).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(5000000);
});

test('调研真扣费、真耗时，到日子出估算报告，重复 tick 不重复出', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.overseas.startResearch('bangkok')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(120000);
  expect(r.doneDay).toBe(244);
  expect(cash(g)).toBe(5000000 - 120000);
  // 调研中重复点不重复扣
  expect(J(g, `GAME.mut.overseas.startResearch('bangkok')`).ok).toBe(false);
  expect(cash(g)).toBe(5000000 - 120000);
  // 没到日子不出报告
  setDay(g, 243);
  let m = J(g, 'overseasOverview()').markets.find(x => x.id === 'bangkok');
  expect(m.status).toBe('doing');
  expect(m.report).toBeNull();
  setDay(g, 244);
  m = J(g, 'overseasOverview()').markets.find(x => x.id === 'bangkok');
  expect(m.status).toBe('done');
  expect(m.report.sizeYi).toBe(310);
  expect(m.report.rentMonth).toBe(46000);
  expect(m.report.competitionLabel).toBe('偏挤');
  expect(m.report.tasteFit).toBe(76);
  expect(ev(g, 'overseasHTML()')).toContain('调研估算');
  const logLen = ev(g, 'GAME.state.overseas.log.length');
  expect(J(g, 'overseasV254Tick(244)').changed).toBe(false);
  expect(ev(g, 'GAME.state.overseas.log.length')).toBe(logLen);
  expect(cash(g)).toBe(5000000 - 120000);
});

test('调研刷新有冷却，冷却过后可再调研刷新估算', () => {
  const g = newGame();
  researchDone(g, 'kualalumpur');
  const early = J(g, `GAME.mut.overseas.startResearch('kualalumpur')`);
  expect(early.ok).toBe(false);
  expect(early.cooldown).toBe(true);
  expect(cash(g)).toBe(5000000 - 120000);
  setDay(g, 334); // 244 + 90
  const again = J(g, `GAME.mut.overseas.startResearch('kualalumpur')`);
  expect(again.ok).toBe(true);
  expect(cash(g)).toBe(5000000 - 240000);
  setDay(g, 364);
  const m = J(g, 'overseasOverview()').markets.find(x => x.id === 'kualalumpur');
  expect(m.status).toBe('done');
  expect(m.report.cycle).toBe(1);
  expect(m.report.sizeYi).toBe(Math.round(240 * 1.03)); // 确定性刷新涨落
});

test('未调研不能筹备，调研中也不能，零副作用', () => {
  const g = newGame();
  const r1 = J(g, `GAME.mut.overseas.startPrep('singapore')`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('还没调研完');
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g)).toBe(5000000);
  ev(g, `GAME.mut.overseas.startResearch('singapore')`);
  const r2 = J(g, `GAME.mut.overseas.startPrep('singapore')`);
  expect(r2.ok).toBe(false);
  expect(J(g, 'overseasOverview()').prep).toBeNull();
  expect(cash(g)).toBe(5000000 - 120000);
});

test('筹备分阶段亲手点开：每步真扣费真耗时，不自动开下一步', () => {
  const g = newGame();
  researchDone(g);
  const start = J(g, `GAME.mut.overseas.startPrep('singapore')`);
  expect(start.ok).toBe(true);
  expect(start.stageId).toBe('site');
  expect(start.cost).toBe(180000);
  expect(start.doneDay).toBe(264); // 244 + 20
  expect(cash(g)).toBe(5000000 - 120000 - 180000);
  // 正在办时不能开下一步
  expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(false);
  setDay(g, 264);
  let prep = J(g, 'overseasOverview()').prep;
  expect(prep.status).toBe('between'); // 停下等老板，不自动扣下一步
  expect(prep.stageIndex).toBe(1);
  expect(prep.spent).toBe(180000);
  expect(cash(g)).toBe(5000000 - 120000 - 180000);
  const next = J(g, 'GAME.mut.overseas.startNextStage()');
  expect(next.ok).toBe(true);
  expect(next.stageId).toBe('license');
  expect(next.cost).toBe(90000);
  expect(next.doneDay).toBe(289); // 264 + 25
  expect(cash(g)).toBe(5000000 - 120000 - 180000 - 90000);
  prep = J(g, 'overseasOverview()').prep;
  expect(prep.stages.map(s => s.state)).toEqual(['done', 'doing', 'waiting', 'waiting']);
});

test('筹备可暂停恢复：剩余天数留着，恢复不再扣钱', () => {
  const g = newGame();
  researchDone(g);
  ev(g, `GAME.mut.overseas.startPrep('singapore')`); // 选址到第 264 天
  setDay(g, 254);
  const pause = J(g, 'GAME.mut.overseas.pausePrep()');
  expect(pause.ok).toBe(true);
  expect(pause.remainingDays).toBe(10);
  setDay(g, 300); // 暂停期间日子照过，这一步不办完
  expect(J(g, 'overseasOverview()').prep.status).toBe('paused');
  const before = cash(g);
  const resume = J(g, 'GAME.mut.overseas.resumePrep()');
  expect(resume.ok).toBe(true);
  expect(resume.doneDay).toBe(310);
  expect(cash(g)).toBe(before);
  setDay(g, 310);
  expect(J(g, 'overseasOverview()').prep.status).toBe('between');
});

test('放弃筹备已花不退，供应链跟着停，之后可重新筹备', () => {
  const g = newGame();
  researchDone(g);
  ev(g, `GAME.mut.overseas.startPrep('singapore')`);
  ev(g, `GAME.mut.overseas.buildSupply('sea')`);
  const before = cash(g);
  const r = J(g, 'GAME.mut.overseas.abandonPrep()');
  expect(r.ok).toBe(true);
  expect(r.spent).toBe(180000);
  expect(r.text).toContain('不退');
  expect(cash(g)).toBe(before); // 一分不退
  const ov = J(g, 'overseasOverview()');
  expect(ov.prep.status).toBe('abandoned');
  expect(ov.supply.status).toBe('stopped');
  setDay(g, 400); // 停了的线路不再扣维护费
  expect(cash(g)).toBe(before);
  // 重新筹备同一市场，第一步重新真扣
  const again = J(g, `GAME.mut.overseas.startPrep('singapore')`);
  expect(again.ok).toBe(true);
  expect(cash(g)).toBe(before - 180000);
  expect(ev(g, 'GAME.state.overseas.prepHistory.length')).toBe(1);
});

test('筹备完成只到待开业：不进门店名单、不产生海外营收', () => {
  const g = newGame();
  researchDone(g);
  ev(g, `GAME.mut.overseas.startPrep('singapore')`);
  // 四步依次亲手点开并等完：20 + 25 + 40 + 30 天
  setDay(g, 264); ev(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 289); ev(g, 'GAME.mut.overseas.startNextStage()');
  setDay(g, 329); ev(g, 'GAME.mut.overseas.startNextStage()');
  const before = cash(g);
  setDay(g, 359);
  const ov = J(g, 'overseasOverview()');
  expect(ov.prep.status).toBe('ready');
  expect(ov.prep.spent).toBe(180000 + 90000 + 450000 + 220000);
  expect(cash(g)).toBe(before); // 完成当下没有进账
  expect(cash(g)).toBe(5000000 - 120000 - 940000);
  // 门店名单原样，没有海外店混进来
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(8);
  expect(ev(g, 'GAME.state.stores.total')).toBe(8);
  expect(ev(g, `GAME.state.stores.list.some(s => /新加坡|海外/.test(s.name))`)).toBe(false);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('筹备完成，待择日开业');
  expect(html).toContain('不在门店名单里');
  // 再往后过日子也不自己开业、不进账
  setDay(g, 500);
  expect(cash(g)).toBe(before);
  expect(J(g, 'overseasOverview()').prep.status).toBe('ready');
  expect(J(g, 'GAME.mut.overseas.startNextStage()').ok).toBe(false);
});

test('供应链搭建真扣、月维护费按 30 天走店里口袋（开业前记线路账），估算不扣账', () => {
  const g = newGame();
  // 没筹备不能搭
  expect(J(g, `GAME.mut.overseas.buildSupply('sea')`).ok).toBe(false);
  expect(ev(g, `'overseas' in GAME.state`)).toBe(false);
  researchDone(g);
  ev(g, `GAME.mut.overseas.startPrep('singapore')`);
  const build = J(g, `GAME.mut.overseas.buildSupply('sea')`);
  expect(build.ok).toBe(true);
  expect(build.buildCost).toBe(260000);
  expect(build.monthlyFee).toBe(18000);
  expect(build.nextChargeDay).toBe(274);
  expect(build.estimate.tariffMonth).toBe(6000); // 30 万货值 × 2% 估算
  expect(build.estimate.freightMonth).toBe(28000);
  expect(cash(g)).toBe(5000000 - 120000 - 180000 - 260000);
  const html = ev(g, 'overseasHTML()');
  expect(html).toContain('关税与运费估算');
  expect(html).toContain('不从账上扣');
  setDay(g, 273);
  expect(cash(g)).toBe(5000000 - 120000 - 180000 - 260000);
  setDay(g, 274); // 第一个月维护费：店还没开业，先记线路账欠着，不扣公司现金
  expect(cash(g)).toBe(5000000 - 120000 - 180000 - 260000);
  expect(J(g, 'overseasOverview()').supply.feeDebtCny).toBe(18000);
  expect(J(g, 'overseasV254Tick(274)').changed).toBe(false); // 幂等不重扣
  setDay(g, 334); // 一次跨两个月逐月记线路账
  expect(cash(g)).toBe(5000000 - 120000 - 180000 - 260000);
  expect(J(g, 'overseasOverview()').supply.feeDebtCny).toBe(18000 * 3);
  expect(J(g, 'overseasOverview()').supply.totalPaid).toBe(260000 + 18000 * 3);
});

test('供应链可停用停扣，恢复先付一个月维护费', () => {
  const g = newGame();
  researchDone(g, 'sydney');
  ev(g, `GAME.mut.overseas.startPrep('sydney')`);
  const build = J(g, `GAME.mut.overseas.buildSupply('air')`);
  expect(build.ok).toBe(true);
  expect(build.estimate.freightMonth).toBe(122000); // 76000 × 1.6 远近估算
  expect(J(g, 'GAME.mut.overseas.stopSupply()').ok).toBe(true);
  const before = cash(g);
  setDay(g, 400);
  expect(cash(g)).toBe(before); // 停用后不扣
  const resume = J(g, 'GAME.mut.overseas.resumeSupply()');
  expect(resume.ok).toBe(true);
  expect(cash(g)).toBe(before); // 恢复先付的一个月走店里口袋/线路账，不扣公司现金
  expect(resume.debtAdded).toBe(32000);
  expect(resume.nextChargeDay).toBe(430);
  setDay(g, 430);
  expect(cash(g)).toBe(before);
  expect(J(g, 'overseasOverview()').supply.feeDebtCny).toBe(32000 * 2);
});

test('现金不够整笔拒绝零副作用：调研/筹备/下一步/搭建（恢复月费走口袋不受现金限）', () => {
  // 调研费不够：连键都不落
  const g1 = newGame(100000);
  const r1 = J(g1, `GAME.mut.overseas.startResearch('singapore')`);
  expect(r1.ok).toBe(false);
  expect(r1.reason).toContain('现金不够');
  expect(ev(g1, `'overseas' in GAME.state`)).toBe(false);
  expect(cash(g1)).toBe(100000);

  // 调研完但第一步钱不够：筹备不留半截
  const g2 = newGame(200000);
  researchDone(g2); // 剩 80000
  const r2 = J(g2, `GAME.mut.overseas.startPrep('singapore')`);
  expect(r2.ok).toBe(false);
  expect(J(g2, 'overseasOverview()').prep).toBeNull();
  expect(cash(g2)).toBe(80000);

  // 下一步钱不够：状态停在 between，钱和进度都不动
  const g3 = newGame(350000);
  researchDone(g3); // 剩 230000
  ev(g3, `GAME.mut.overseas.startPrep('singapore')`); // 剩 50000
  setDay(g3, 264);
  const r3 = J(g3, 'GAME.mut.overseas.startNextStage()'); // 证照要 90000
  expect(r3.ok).toBe(false);
  const prep3 = J(g3, 'overseasOverview()').prep;
  expect(prep3.status).toBe('between');
  expect(prep3.spent).toBe(180000);
  expect(cash(g3)).toBe(50000);

  // 搭建费不够：线路不留半截
  const g4 = newGame(400000);
  researchDone(g4);
  ev(g4, `GAME.mut.overseas.startPrep('singapore')`); // 剩 100000
  const r4 = J(g4, `GAME.mut.overseas.buildSupply('sea')`);
  expect(r4.ok).toBe(false);
  expect(J(g4, 'overseasOverview()').supply).toBeNull();
  expect(cash(g4)).toBe(100000);

  // 恢复维护费走店里口袋/线路账：公司现金不够也恢复得了，欠账明示
  const g5 = newGame();
  researchDone(g5);
  ev(g5, `GAME.mut.overseas.startPrep('singapore')`);
  ev(g5, `GAME.mut.overseas.buildSupply('sea')`);
  ev(g5, 'GAME.mut.overseas.stopSupply()');
  ev(g5, 'GAME.state.money.cash = 1000');
  const r5 = J(g5, 'GAME.mut.overseas.resumeSupply()');
  expect(r5.ok).toBe(true);
  expect(r5.debtAdded).toBe(18000);
  expect(J(g5, 'overseasOverview()').supply.status).toBe('active');
  expect(J(g5, 'overseasOverview()').supply.feeDebtCny).toBe(18000);
  expect(cash(g5)).toBe(1000);
});

test('维护费到期：走店里口袋/线路账记欠账，线路不停、不扣公司现金', () => {
  const g = newGame();
  researchDone(g);
  ev(g, `GAME.mut.overseas.startPrep('singapore')`);
  ev(g, `GAME.mut.overseas.buildSupply('sea')`); // 第 274 天扣维护费
  ev(g, 'GAME.state.money.cash = 5000');
  setDay(g, 274);
  const supply = J(g, 'overseasOverview()').supply;
  expect(supply.status).toBe('active'); // 付不起不再停下
  expect(supply.feeDebtCny).toBe(18000); // 店没开业先记线路账
  expect(cash(g)).toBe(5000);
  expect(ev(g, 'overseasHTML()')).toContain('线路账上还欠着月费 ¥18,000');
  // 停用再恢复：先付的一个月同样记线路账，公司现金不动
  expect(J(g, 'GAME.mut.overseas.stopSupply()').ok).toBe(true);
  expect(J(g, 'GAME.mut.overseas.resumeSupply()').ok).toBe(true);
  expect(cash(g)).toBe(5000);
  expect(J(g, 'overseasOverview()').supply.feeDebtCny).toBe(36000);
});

test('旧档残缺状态 restore 自愈，坏市场坏线路清掉', () => {
  const g = newGame();
  ev(g, `GAME.state.overseas = {
    research: {
      singapore: { status: 'done', startedDay: 214, doneDay: 244 },
      nowhere: { status: 'done' },
      bangkok: 'junk'
    },
    prep: { marketId: 'singapore', status: 'weird', stageIndex: 99, spent: -5 },
    supply: { marketId: 'singapore', mode: 'rocket', status: 'active' },
    log: [{ day: 214, text: '旧记录', cost: 0 }, 'junk', { noText: 1 }]
  };`);
  expect(ev(g, 'overseasRestore()')).toBe(true);
  const ov = J(g, 'overseasOverview()');
  const sg = ov.markets.find(m => m.id === 'singapore');
  expect(sg.status).toBe('done');
  expect(sg.report).not.toBeNull(); // 报告缺失按估算补回
  expect(sg.report.sizeYi).toBe(420);
  expect(ov.markets.find(m => m.id === 'bangkok').status).toBe('none');
  expect(ov.prep.status).toBe('between');
  expect(ov.prep.stageIndex).toBe(4);
  expect(ov.prep.spent).toBe(0);
  expect(ov.supply).toBeNull(); // 坏线路清掉
  expect(ov.log.length).toBe(1);
  expect(cash(g)).toBe(5000000);
});

test('界面文案无禁词，按钮直调 GAME.mut.overseas', () => {
  const g = newGame();
  researchDone(g);
  ev(g, `GAME.mut.overseas.startPrep('singapore')`);
  ev(g, `GAME.mut.overseas.buildSupply('air')`);
  const banned = ['架构', '引擎', '模型口径', '内部模型', '指挥中心', '工作台皮肤',
    '三层架构', 'GOAP', 'Utility', 'LLM', '状态机', '决策引擎', '规则引擎',
    '算法', '权重', '系数', '模拟', '口径', '指标', '看板', '驾驶舱', '中台',
    '数字化', '数据治理', '归因', '对标', '系统', 'Agent', 'AI', 'ESG'];
  const htmls = [ev(g, 'overseasHTML()'), ev(newGame(), 'overseasHTML()')];
  for (const html of htmls) {
    for (const w of banned) expect(html, '禁词：' + w).not.toContain(w);
  }
  const html = htmls[0];
  expect(html).toContain('GAME.mut.overseas.pausePrep()');
  expect(html).toContain('GAME.mut.overseas.abandonPrep()');
  expect(html).toContain('GAME.mut.overseas.stopSupply()');
  expect(html).toContain('已花的');
  expect(html).toContain('不退');
  for (const fn of ['startResearch', 'startPrep', 'startNextStage', 'pausePrep',
    'resumePrep', 'abandonPrep', 'buildSupply', 'stopSupply', 'resumeSupply', 'tick']) {
    expect(ev(g, `typeof GAME.mut.overseas.${fn}`)).toBe('function');
  }
  expect(ev(g, 'typeof GAME.sel.overseasOverview')).toBe('function');
});
