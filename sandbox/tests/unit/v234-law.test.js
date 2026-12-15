/* twin v2.34 · 法务深水区：合同全生命周期 / 违约索赔 / 知识产权。
 * harness 已按 twin 顺序加载 store→hq→wb→talent→expand→appr→cross→proj。 */
import { test, expect } from 'vitest';
import { createGame, ev } from './harness.js';

function fresh(cash = 500000) {
  const g = createGame();
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.money.cash = ${cash};`);
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
function cash(g) { return ev(g, 'GAME.state.money.cash'); }

test('查看不落键：种子台账、到期清单与总览数字都由台账算出', () => {
  const g = fresh();
  const ov = J(g, 'lawOverview()');
  expect(ov.activeCount).toBe(6);
  expect(ov.activeAmount).toBe(1736000);
  expect(ov.expiring30.map(c => c.id)).toEqual(['seed-cleaning', 'seed-lease-gz']);
  expect(ov.expiring60.length).toBe(3);
  expect(ov.expiring90.length).toBe(4);
  expect(ov.inSuitAmount).toBe(0);
  expect(ov.trademarkDaysLeft).toBe(75);
  const contracts = J(g, 'lawContracts()');
  expect(contracts.map(c => c.type).sort()).toEqual(['cleaning', 'franchise', 'lease', 'lease', 'outsource', 'supplier']);
  expect(contracts.find(c => c.id === 'seed-supplier-dawang').counterparty).toBe('大旺冻品');
  expect(J(g, 'lawIPView()').cases[0].status).toBe('已发现');
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined(); // 查看/渲染不落键，免得挡掉读档
  expect(J(g, 'lawTick()').claims).toEqual([]);
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined(); // 无状态时结算也不建键
});

test('起草→审查→签署全流程真扣费，签署生成合同审批单关联', () => {
  const g = fresh();
  const created = J(g, 'lawCreateContract("supplier", 1)');
  expect(created.ok).toBe(true);
  expect(created.contract.amount).toBe(360000);
  expect(created.contract.status).toBe('草稿');
  const id = created.contract.id;
  expect(J(g, `lawSignContract("${id}")`).ok).toBe(false); // 没审完不能签

  const before = cash(g);
  const review = J(g, `lawStartReview("${id}")`);
  expect(review.ok).toBe(true);
  expect(review.cost).toBe(1500); // 36 万 × 0.4% = 1440，钳到下限 1500
  expect(review.days).toBe(3);
  expect(cash(g)).toBe(before - 1500);
  expect(J(g, `lawStartReview("${id}")`).ok).toBe(false); // 审查中不重复送审、不重复扣钱
  expect(cash(g)).toBe(before - 1500);
  expect(J(g, `lawSignContract("${id}")`).ok).toBe(false); // 审查中不能用印

  ev(g, `gDay += 2;`);
  expect(J(g, 'lawTick()').reviewed.length).toBe(0); // 没到期不审完
  ev(g, 'gDay += 1;');
  expect(J(g, 'lawTick()').reviewed.length).toBe(1);
  expect(J(g, 'lawTick()').reviewed.length).toBe(0); // 重复结算不重复推进

  const signed = J(g, `lawSignContract("${id}")`);
  expect(signed.ok).toBe(true);
  expect(signed.contract.status).toBe('履约中');
  expect(signed.contract.endDay - signed.contract.startDay).toBe(365);
  expect(signed.apprNo).toBeTruthy();
  expect(ev(g, `APPR.some(a => a.lawContractId === "${id}" && a.type === "合同审批")`)).toBe(true);
  expect(J(g, 'lawOverview()').apprPendingContracts).toBeGreaterThanOrEqual(1);
});

test('现金不足拒绝且不落键、不动台账', () => {
  const poor = fresh(100);
  const r = J(poor, 'lawCheckBreach("seed-supplier-dawang")');
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(cash(poor)).toBe(100);
  expect(ev(poor, 'GAME.state.cross.law')).toBeUndefined();
  expect(J(poor, 'lawRenewTrademark()').reason).toBe('cash');
  expect(J(poor, 'lawTerminateContract("seed-outsource-delivery")').reason).toBe('cash');
  expect(cash(poor)).toBe(100);
  expect(ev(poor, 'GAME.state.cross.law')).toBeUndefined();
  expect(J(poor, 'lawContracts()').find(c => c.id === 'seed-outsource-delivery').status).toBe('履约中');
});

test('续签、变更、提前终止违约金、延期与逾期付款都是真账', () => {
  const g = fresh();
  let before = cash(g);
  const renew = J(g, 'lawRenewContract("seed-cleaning")');
  expect(renew.ok).toBe(true);
  expect(renew.cost).toBe(1000);
  expect(renew.contract.daysLeft).toBe(20 + 365);
  expect(cash(g)).toBe(before - 1000);

  before = cash(g);
  const amend = J(g, 'lawAmendContract("seed-lease-gz", "amount-up")');
  expect(amend.ok).toBe(true);
  expect(amend.cost).toBe(1400); // 48 万 × 0.3% = 1440，取整到百
  expect(amend.contract.amount).toBe(528000);
  expect(cash(g)).toBe(before - 1400);
  const extend = J(g, 'lawAmendContract("seed-lease-gz", "extend")');
  expect(extend.contract.daysLeft).toBe(25 + 180);

  before = cash(g);
  const term = J(g, 'lawTerminateContract("seed-outsource-delivery")');
  expect(term.ok).toBe(true);
  expect(term.penalty).toBe(18000); // 还剩 140 天，违约金为合同额一成
  expect(term.contract.status).toBe('已终止');
  expect(cash(g)).toBe(before - 18000);
  expect(J(g, 'lawTerminateContract("seed-outsource-delivery")').ok).toBe(false);

  before = cash(g);
  const defer = J(g, 'lawDeferPayment("seed-cleaning")');
  expect(defer.ok).toBe(true);
  expect(defer.cost).toBe(240); // 当期款 8000 × 3% 滞纳金
  expect(cash(g)).toBe(before - 240);

  // 逾期付款：拖过付款日 5 天，滞纳金按天加收
  const g2 = fresh();
  J(g2, 'lawCreateContract("cleaning", 0)'); // 先落键锚定种子合同，再推进天数
  ev(g2, 'gDay += 20;');
  const view = J(g2, 'lawContracts()').find(c => c.id === 'seed-cleaning');
  expect(view.overdueDays).toBe(5);
  expect(view.lateFee).toBe(40);
  const b2 = cash(g2);
  const pay = J(g2, 'lawPayInstallment("seed-cleaning")');
  expect(pay.ok).toBe(true);
  expect(pay.cost).toBe(8040);
  expect(cash(g2)).toBe(b2 - 8040);
});

test('对方违约索赔：核查查实、发函、协商赔付真入账且不重复结算', () => {
  const g = fresh();
  // 风险低的合同查不出违约，核查费沉没
  let before = cash(g);
  const clean = J(g, 'lawCheckBreach("seed-lease-bj")');
  expect(clean.ok).toBe(true);
  expect(clean.breached).toBe(false);
  expect(cash(g)).toBe(before - 800);
  expect(J(g, 'lawCheckBreach("seed-lease-bj")').reason).toBe('cooldown'); // 30 天内不重复查

  before = cash(g);
  const found = J(g, 'lawCheckBreach("seed-supplier-dawang")');
  expect(found.ok).toBe(true);
  expect(found.breached).toBe(true);
  expect(found.claim.amount).toBe(64800); // 36 万 × 18%
  expect(found.claim.evidence).toBe(78);
  expect(cash(g)).toBe(before - 800);
  expect(J(g, 'lawCheckBreach("seed-supplier-dawang")').reason).toBe('dup'); // 已有索赔在走
  const claimId = found.claim.id;

  before = cash(g);
  expect(J(g, `lawNegotiateClaim("${claimId}")`).ok).toBe(false); // 没发函不能先协商
  const letter = J(g, `lawSendClaimLetter("${claimId}")`);
  expect(letter.cost).toBe(2000);
  expect(cash(g)).toBe(before - 2000);

  const nego = J(g, `lawNegotiateClaim("${claimId}")`);
  expect(nego.ok).toBe(true);
  expect(nego.days).toBe(7);
  ev(g, 'gDay += 7;');
  before = cash(g);
  const settled = J(g, 'lawTick()');
  expect(settled.claims.length).toBe(1);
  expect(settled.claims[0].outcome).toBe('协商赔付');
  expect(settled.claims[0].recovered).toBe(38880); // 索赔额六成和解
  expect(cash(g)).toBe(before + 38880); // 赔付真入账
  expect(J(g, 'lawTick()').claims.length).toBe(0); // 不重复入账
  expect(cash(g)).toBe(before + 38880);
  expect(J(g, 'lawOverview()').recoveredTotal).toBe(38880);
});

test('协商未果走仲裁胜诉入账；在诉金额随仲裁状态走', () => {
  const g = fresh();
  const id = J(g, 'lawCreateContract("supplier", 1)').contract.id;
  J(g, `lawStartReview("${id}")`);
  ev(g, 'gDay += 3; lawTick();');
  J(g, `lawSignContract("${id}")`);
  const found = J(g, `lawCheckBreach("${id}")`);
  expect(found.breached).toBe(true);
  expect(found.claim.evidence).toBe(74); // 证据扎实但没硬到协商必成
  const claimId = found.claim.id;
  J(g, `lawSendClaimLetter("${claimId}")`);
  J(g, `lawNegotiateClaim("${claimId}")`);
  ev(g, 'gDay += 7;');
  const nego = J(g, 'lawTick()');
  expect(nego.claims[0].status).toBe('协商未果');

  const before = cash(g);
  const arb = J(g, `lawStartArbitration("${claimId}")`);
  expect(arb.ok).toBe(true);
  expect(arb.cost).toBe(3900); // 64800 × 6% 取整到百
  expect(arb.days).toBe(17);
  expect(cash(g)).toBe(before - 3900);
  expect(J(g, 'lawOverview()').inSuitAmount).toBe(64800);

  ev(g, `gDay += ${arb.days};`);
  const settled = J(g, 'lawTick()');
  expect(settled.claims[0].outcome).toBe('仲裁胜诉');
  expect(settled.claims[0].recovered).toBe(58320); // 索赔额九成
  expect(cash(g)).toBe(before - 3900 + 58320);
  expect(J(g, 'lawTick()').claims.length).toBe(0);
  expect(cash(g)).toBe(before - 3900 + 58320);
  expect(J(g, 'lawOverview()').inSuitAmount).toBe(0);
});

test('商标续展与新申请：花钱耗时，到期日真往后推', () => {
  const g = fresh();
  const before = cash(g);
  const renew = J(g, 'lawRenewTrademark()');
  expect(renew.ok).toBe(true);
  expect(renew.cost).toBe(6000);
  expect(renew.days).toBe(30);
  expect(cash(g)).toBe(before - 6000);
  expect(J(g, 'lawRenewTrademark()').ok).toBe(false); // 续展中不重复办

  const app = J(g, 'lawApplyIP("trademark")');
  expect(app.ok).toBe(true);
  expect(app.cost).toBe(4500);
  const patent = J(g, 'lawApplyIP("patent")');
  expect(patent.cost).toBe(12000);
  expect(cash(g)).toBe(before - 6000 - 4500 - 12000);

  ev(g, 'gDay += 30;');
  const settled = J(g, 'lawTick()');
  expect(settled.trademark.status).toBe('已注册');
  expect(settled.trademark.renewals).toBe(1);
  expect(J(g, 'lawIPView()').trademark.daysLeft).toBe(75 - 30 + 3650);
  expect(J(g, 'lawTick()').trademark).toBeNull(); // 不重复续

  ev(g, 'gDay += 60;');
  J(g, 'lawTick()');
  const ip = J(g, 'lawIPView()');
  expect(ip.applications.find(a => a.kind === 'trademark').status).toBe('已注册');
  expect(ip.applications.find(a => a.kind === 'patent').status).toBe('已授权');
});

test('侵权维权：取证后投诉摘招牌赔付；直接起诉胜诉入账', () => {
  const g = fresh();
  let before = cash(g);
  const evd = J(g, 'lawCollectEvidence("ip-seed-1")');
  expect(evd.ok).toBe(true);
  expect(evd.cost).toBe(3000);
  expect(cash(g)).toBe(before - 3000);
  ev(g, 'gDay += 5;');
  const got = J(g, 'lawTick()');
  expect(got.ipCases[0].status).toBe('待投诉');
  expect(got.ipCases[0].evidence).toBe(80);

  before = cash(g);
  const complain = J(g, 'lawComplainInfringement("ip-seed-1")');
  expect(complain.cost).toBe(1500);
  expect(cash(g)).toBe(before - 1500);
  ev(g, 'gDay += 10;');
  before = cash(g);
  const settled = J(g, 'lawTick()');
  expect(settled.ipCases[0].outcome).toBe('投诉成立，招牌下架');
  expect(settled.ipCases[0].recovered).toBe(24000); // 索赔 6 万的四成
  expect(cash(g)).toBe(before + 24000);
  expect(J(g, 'lawTick()').ipCases.length).toBe(0);

  // 不取证直接起诉：证据 68 够胜诉，赔九成
  const g2 = fresh();
  const b2 = cash(g2);
  const sue = J(g2, 'lawSueInfringement("ip-seed-1")');
  expect(sue.ok).toBe(true);
  expect(sue.cost).toBe(4800); // 6 万 × 8%
  expect(sue.days).toBe(21);
  expect(cash(g2)).toBe(b2 - 4800);
  expect(J(g2, 'lawOverview()').inSuitAmount).toBe(60000);
  ev(g2, 'gDay += 21;');
  const won = J(g2, 'lawTick()');
  expect(won.ipCases[0].outcome).toBe('诉讼胜诉，招牌下架');
  expect(won.ipCases[0].recovered).toBe(54000);
  expect(cash(g2)).toBe(b2 - 4800 + 54000);
  expect(J(g2, 'lawTick()').ipCases.length).toBe(0);
});

test('合同到期结算与坏档自愈；界面只写法务的事', () => {
  const g = fresh();
  J(g, 'lawCreateContract("cleaning", 0)'); // 老板动手后才有状态可结算
  ev(g, 'gDay += 26;');
  const settled = J(g, 'lawTick()');
  expect(settled.expired.map(c => c.id).sort()).toEqual(['seed-cleaning', 'seed-lease-gz']);
  expect(J(g, 'lawTick()').expired.length).toBe(0);
  expect(J(g, 'lawOverview()').expiredCount).toBe(2);
  // 到期合同还能续签活过来
  expect(J(g, 'lawRenewContract("seed-cleaning")').contract.status).toBe('履约中');

  ev(g, `GAME.state.cross.law = { seq: "bad",
    contracts: [{ id: "x1", type: "supplier", status: "履约中", amount: -5, risk: 999 }, { id: "bad" }, null],
    claims: [{ id: "c1", contractId: "x1", status: "仲裁中", amount: 10000, evidence: 80 }, { nope: 1 }],
    ip: { trademark: { name: "行无疆", expiryDay: "bad", status: "续展中" }, applications: [{ id: "a1", kind: "patent", status: "申请中" }, { id: "a2", kind: "junk" }], cases: [{ id: "k1", status: "诉讼中", amount: 5000, evidence: 70 }] },
    log: "bad" }; lawRestore();`);
  const st = J(g, 'GAME.state.cross.law');
  expect(st.seq).toBe(0);
  expect(st.contracts.length).toBe(1);
  expect(st.contracts[0].amount).toBe(0);
  expect(st.contracts[0].risk).toBe(100);
  expect(st.claims.length).toBe(1);
  expect(st.claims[0].dueDay).not.toBeNull(); // 仲裁中没到期日：补成今天，下次结算落地
  expect(st.ip.applications.length).toBe(1);
  expect(st.ip.cases.length).toBe(1);
  expect(st.log).toEqual([]);

  // 旧档没有 law：以存档为准删掉 live 残留，回到种子视图
  ev(g, 'lawRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined();
  expect(J(g, 'lawOverview()').activeCount).toBe(6);

  const html = ev(g, `var _el = { innerHTML: '', querySelectorAll: () => [] };
    renderLawContracts(_el, null, null); _el.innerHTML;`);
  for (const t of ['合同与法务', '合同台账', '大旺冻品', '违约索赔', '行无疆', '吴律师', '核查对方履约', '续展商标']) {
    expect(html).toContain(t);
  }
  for (const bad of ['模型口径', '内部模型', '状态机', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', '系数', '权重', '管线']) {
    expect(html, bad).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined(); // 渲染不落键
});
