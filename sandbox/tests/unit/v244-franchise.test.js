/* v2.44 加盟深化：加盟商大会 / 区域代理 / 加盟店转让市场。桩注入同 v229。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'franchise', 'franchise.js'), 'utf8');
function newGame() {
  const g = createGame();
  runInContext(SRC, g, { filename: 'franchise.js' });
  ev(g, `
    __covered = ['广州'];
    GAME.sel.kitchenCoverage = function (x) {
      var city = (typeof x === 'string') ? x : (x && x.city) || null;
      if (!city && typeof x === 'number') { var s = GAME.sel.storeById(x); city = s && s.city; }
      return (city && __covered.indexOf(city) >= 0) ? { id: 'K-GZ', city: city } : null;
    };
    GAME.sel.brandRep = function (seg) { return { office: 72, student: 68, family: 70, tourist: 66 }[seg] || 70; };
    GAME.sel.creditTaxGrade = function () { return 'B'; };
    GAME.sel.creditTier = function () { return 0; };
    GAME_CASH = 8000000;
  `);
  return g;
}
const adv = (g, n) => { for (let i = 0; i < n; i++) ev(g, 'GAME.mut.time.advanceDays(1)'); };
const html = (g) => ev(g, `(function(){ var el = { innerHTML: '', querySelector: function(){ return null; }, querySelectorAll: function(){ return []; } }; franchiseCenterHome(el, null, null); return el.innerHTML; })()`);
function ready(g) {
  const open = ev(g, `GAME.mut.franchise.openFranchise({})`);
  ev(g, `(function(){ var a = APPR.find(function(x){ return x.id === ${open.approvalId}; }); if (a) a.status = '已批准'; })()`);
  adv(g, 1);
  ev(g, `GAME.mut.franchise.openQuota('广州', 3)`);
  adv(g, 15);
  return ev(g, 'franchiseState().candidates');
}
function signAndOpen(g, candId) {
  ev(g, `(function(){ var c = franchiseState().candidates.find(x => x.id === '${candId}'); c.funds = 3000000; })()`);
  const sign = ev(g, `GAME.mut.franchise.signContract('${candId}')`);
  expect(sign.ok).toBe(true);
  const pid = sign.partner.id;
  ev(g, `GAME.mut.franchise.approveSite('${pid}', 85)`);
  ev(g, `GAME.mut.franchise.acceptFitout('${pid}', true)`);
  ev(g, `GAME.mut.franchise.completeTraining('${pid}', true)`);
  const os = ev(g, `GAME.mut.franchise.openStore('${pid}')`);
  expect(os.ok).toBe(true);
  return { sign, pid, sid: os.store.id };
}
function opened(g) {
  const cands = ready(g);
  return signAndOpen(g, cands[0].id);
}

test('默认开局零变化：没办大会/没设代理/没挂牌，满意度停在寻常、月结不分成', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  const st = ev(g, 'franchiseState()');
  expect(st.conferences).toEqual([]); expect(st.agents).toEqual([]); expect(st.transfers).toEqual([]);
  const p = st.partners.find(x => x.id === pid);
  expect(p.satisfaction).toBe(60); expect(p.renewIntent).toBe(50);
  const settle = ev(g, 'GAME.mut.franchise.settleMonth(209901)');
  expect(settle.rows[0].agentShare).toBe(0);
  const h = html(g);
  for (const t of ['加盟商大会', '办年度加盟商大会', '区域代理', '在广州设独占区域代理', '加盟店转让', '挂牌转让这家店', '加盟商满意度']) expect(h).toContain(t);
});

test('加盟商大会：筹备真扣预算、到日子召开满意/续约真涨、线索进名单并真转化签约', () => {
  const g = newGame();
  const { pid } = opened(g);
  // 预算不够 / 现金不够拒绝零扣费
  expect(ev(g, `GAME.mut.franchise.planConference({ scale: 'medium', budget: 1000 })`).ok).toBe(false);
  const cash0 = ev(g, 'GAME_CASH');
  const plan = ev(g, `GAME.mut.franchise.planConference({ scale: 'medium', agenda: '招商说明' })`);
  expect(plan.ok).toBe(true);
  expect(plan.budget).toBe(80000 + 3500); // 基础 + 1 位加盟商
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - plan.budget);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '加盟商大会').length`)).toBe(1);
  // 筹备中不能再办一届
  expect(ev(g, `GAME.mut.franchise.planConference({ scale: 'small' })`).ok).toBe(false);
  const rev0 = ev(g, 'franchiseState().stores[0].lastRev');
  adv(g, 30); // 筹备期满自动召开
  const conf = ev(g, 'franchiseState().conferences[0]');
  expect(conf.state).toBe('已召开'); expect(conf.attendees).toBe(1);
  expect(conf.satGain).toBe(7); expect(conf.renewGain).toBe(9); // 招商说明议程不加满意/续约
  const p = ev(g, `franchiseState().partners.find(x => x.id === '${pid}')`);
  expect(p.satisfaction).toBe(67); expect(p.renewIntent).toBe(59); expect(p.conferenceCount).toBe(1);
  expect(ev(g, 'franchiseState().stores[0].lastRev')).toBeGreaterThan(rev0); // 满意涨，月报数跟着涨
  // 线索：4 + 招商说明 3 = 7 位进候选名单
  const leads = ev(g, `franchiseState().candidates.filter(c => c.source === '加盟商大会')`);
  expect(leads.length).toBe(7); expect(conf.leads).toBe(7);
  // 线索真转化：签约走原管线，转化数记账
  const r = signAndOpen(g, leads[0].id);
  expect(ev(g, 'franchiseState().conferences[0].leadsConverted')).toBe(1);
  expect(r.pid).toBeTruthy();
  // 年度间隔：刚开完不能马上再办
  const again = ev(g, `GAME.mut.franchise.planConference({ scale: 'small' })`);
  expect(again.ok).toBe(false); expect(again.reason).toContain('一年一届');
  expect(html(g)).toContain('其中已签约 1 位');
}, 30000);

test('大会取消按日子退钱；续约意愿太低续不了，开大会能暖回来', () => {
  const g = newGame();
  const { pid } = opened(g);
  const cash0 = ev(g, 'GAME_CASH');
  const plan = ev(g, `GAME.mut.franchise.planConference({ scale: 'small', agenda: '续约答疑' })`);
  expect(plan.ok).toBe(true);
  const cancel = ev(g, `GAME.mut.franchise.cancelConference('${plan.conference.id}')`);
  expect(cancel.ok).toBe(true);
  expect(cancel.refund).toBe(Math.round(plan.budget * 0.7)); // 还有 14 天，退七成
  expect(ev(g, 'GAME_CASH')).toBe(cash0 - plan.budget + cancel.refund);
  expect(ev(g, `GAME.mut.franchise.cancelConference('${plan.conference.id}')`).ok).toBe(false);
  // 续约意愿压到 20：到期窗口内也续不了
  ev(g, `(function(){ var p = franchiseState().partners.find(x => x.id === '${pid}');
    p.renewIntent = 20; p.contractEndDay = GAME.state.time.day + 100; })()`);
  const renewFail = ev(g, `GAME.mut.franchise.renewContract('${pid}', { years: 3 })`);
  expect(renewFail.ok).toBe(false); expect(renewFail.reason).toContain('不想续');
  // 开一届续约答疑大会：意愿 20 + (5+5) = 30，续约放行真收续约费
  const plan2 = ev(g, `GAME.mut.franchise.planConference({ scale: 'small', agenda: '续约答疑' })`);
  expect(plan2.ok).toBe(true);
  adv(g, 14);
  expect(ev(g, `franchiseState().partners.find(x => x.id === '${pid}').renewIntent`)).toBe(30);
  const cash1 = ev(g, 'GAME_CASH');
  const renew = ev(g, `GAME.mut.franchise.renewContract('${pid}', { years: 3 })`);
  expect(renew.ok).toBe(true);
  expect(ev(g, 'GAME_CASH')).toBe(cash1 + renew.fee + (renew.depositTopup || 0));
}, 30000);

test('区域代理：代理费真到账、独占拦第二个、发展下级店分成真付、月结权利金分成、考核与退出', () => {
  const g = newGame();
  ready(g); // 已备案
  const cash0 = ev(g, 'GAME_CASH');
  const ap = ev(g, `GAME.mut.franchise.appointAgent({ name: '华南代理老周', city: '广州', exclusive: true, shareRate: 0.3 })`);
  expect(ap.ok).toBe(true); expect(ap.fee).toBe(500000);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 500000);
  // 独占：同城再设一个被拦，零收费
  const clash = ev(g, `GAME.mut.franchise.appointAgent({ city: '广州', exclusive: false })`);
  expect(clash.ok).toBe(false); expect(clash.reason).toContain('独占');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 500000);
  expect(ev(g, `GAME.mut.franchise.appointAgent({ city: '深圳', shareRate: 0.9 })`).ok).toBe(false);
  // 代理带来意向人，签约开店：加盟费 20 万分 30% = 6 万当场付
  const rec = ev(g, `GAME.mut.franchise.agentRecruit('${ap.agent.id}')`);
  expect(rec.ok).toBe(true); expect(rec.candidates.length).toBeGreaterThanOrEqual(2);
  expect(rec.candidates[0].source).toBe('区域代理');
  expect(ev(g, `GAME.mut.franchise.agentRecruit('${ap.agent.id}')`).ok).toBe(false); // 间隔内不重复带
  const cash1 = ev(g, 'GAME_CASH');
  const r = signAndOpen(g, rec.candidates[0].id);
  // 现金变化 = 加盟费20万 + 保证金15万 - 代理分成6万
  expect(ev(g, 'GAME_CASH')).toBe(cash1 + 200000 + 150000 - 60000);
  const agent = ev(g, 'franchiseState().agents[0]');
  expect(agent.developed).toBe(1); expect(agent.earnedShare).toBe(60000);
  expect(ev(g, `franchiseState().partners.find(x => x.id === '${r.pid}').agentId`)).toBe(ap.agent.id);
  // 月结：权利金分 30% 给代理，现金净增 = 权利金+供货-分成
  const cash2 = ev(g, 'GAME_CASH');
  const settle = ev(g, 'GAME.mut.franchise.settleMonth(209903)');
  const row = settle.rows[0];
  expect(row.agentShare).toBe(Math.round(row.royalty * 0.3));
  expect(ev(g, 'GAME_CASH')).toBe(cash2 + row.paid - row.agentShare);
  // 考核：发展 1 家，目标至少 1 家，分数与记录落地
  const assess = ev(g, `GAME.mut.franchise.assessAgent('${ap.agent.id}')`);
  expect(assess.ok).toBe(true); expect(assess.developed).toBe(1); expect(assess.score).toBeGreaterThan(0);
  // 公司无故解除：按剩余期限退代理费，退出后月结不再分成、下级店照常营业
  const cash3 = ev(g, 'GAME_CASH');
  const exit = ev(g, `GAME.mut.franchise.exitAgent('${ap.agent.id}', { reason: '公司解除' })`);
  expect(exit.ok).toBe(true); expect(exit.refund).toBeGreaterThan(400000);
  expect(ev(g, 'GAME_CASH')).toBe(cash3 - exit.refund);
  expect(ev(g, `GAME.mut.franchise.exitAgent('${ap.agent.id}', {})`).ok).toBe(false);
  const settle2 = ev(g, 'GAME.mut.franchise.settleMonth(209904)');
  expect(settle2.rows[0].agentShare).toBe(0);
  expect(ev(g, 'franchiseState().stores[0].state')).toBe('营业中');
  // 退出后独占释放，可以再设
  expect(ev(g, `GAME.mut.franchise.appointAgent({ city: '广州', exclusive: true })`).ok).toBe(true);
}, 30000);

test('区域代理考核不合格警告、到期自动退出', () => {
  const g = newGame();
  ready(g);
  const ap = ev(g, `GAME.mut.franchise.appointAgent({ city: '广州', exclusive: true })`);
  adv(g, 200); // 大半年一家没发展
  const assess = ev(g, `GAME.mut.franchise.assessAgent('${ap.agent.id}')`);
  expect(assess.grade).toBe('不合格'); expect(assess.warned).toBe(true); expect(assess.warnCount).toBe(1);
  adv(g, 3 * 365); // 过合作期
  const agent = ev(g, 'franchiseState().agents[0]');
  expect(agent.state).toBe('已到期');
  expect(ev(g, `GAME.mut.franchise.agentRecruit('${ap.agent.id}')`).ok).toBe(false);
}, 30000);

test('加盟店转让：估值挂牌、买家接手门店延续、撮合费与欠款真账、保证金转手', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  const val = ev(g, `GAME.mut.franchise.transferValuation('${sid}')`);
  expect(val.value).toBeGreaterThan(50000);
  expect(ev(g, `GAME.mut.franchise.listTransfer('${sid}', { askPrice: ${val.value * 3} })`).ok).toBe(false);
  // 卖家欠一笔，转让时先结清
  ev(g, `GAME.mut.franchise.penalize('${sid}', 20000, '违规罚款')`);
  const list = ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`);
  expect(list.ok).toBe(true);
  expect(ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`).ok).toBe(false); // 不重复挂
  const depBefore = ev(g, `franchiseState().deposits['${pid}']`);
  const endBefore = ev(g, `franchiseState().partners.find(x => x.id === '${pid}').contractEndDay`);
  const cash0 = ev(g, 'GAME_CASH');
  const buy = ev(g, `GAME.mut.franchise.buyTransfer('${list.transfer.id}', { buyerName: '接手人阿强', funds: 3000000 })`);
  expect(buy.ok).toBe(true);
  expect(buy.arrearsSettled).toBe(20000);
  expect(buy.serviceFee).toBe(Math.max(10000, Math.round(buy.price * 0.03)));
  // 公司现金只增：欠款结清 + 撮合费（转让价归卖家不进公司账）
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 20000 + buy.serviceFee);
  const store = ev(g, `franchiseState().stores.find(s => s.id === '${sid}')`);
  expect(store.state).toBe('营业中'); expect(store.partnerName).toBe('接手人阿强');
  expect(store.arrears).toBe(0); expect(store.partnerId).toBe(buy.partner.id);
  expect(buy.partner.contractEndDay).toBe(endBefore); // 剩余期限承接
  expect(ev(g, `franchiseState().deposits['${buy.partner.id}']`)).toBe(depBefore); // 保证金转手
  expect(ev(g, `franchiseState().deposits['${pid}']`)).toBe(0);
  expect(ev(g, `franchiseState().partners.find(x => x.id === '${pid}').state`)).toBe('已转让');
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '转让撮合费').length`)).toBe(1);
  // 成交后不能再买；新加盟商月结照常
  expect(ev(g, `GAME.mut.franchise.buyTransfer('${list.transfer.id}', {})`).ok).toBe(false);
  const settle = ev(g, 'GAME.mut.franchise.settleMonth(209905)');
  expect(settle.rows[0].paid).toBeGreaterThan(0);
  expect(html(g)).toContain('已成交');
}, 30000);

test('转让失败下架：撤牌与到期下架都不收费、店还是卖家的', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  const cash0 = ev(g, 'GAME_CASH');
  const list = ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`);
  const cancel = ev(g, `GAME.mut.franchise.cancelTransfer('${list.transfer.id}')`);
  expect(cancel.ok).toBe(true); expect(cancel.transfer.state).toBe('已下架');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  // 重新挂牌，挂满 90 天没人接自动下架
  const list2 = ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`);
  expect(list2.ok).toBe(true);
  adv(g, 91);
  const tr = ev(g, `franchiseState().transfers.find(x => x.id === '${list2.transfer.id}')`);
  expect(tr.state).toBe('已下架'); expect(tr.note).toContain('没人接');
  const store = ev(g, `franchiseState().stores.find(s => s.id === '${sid}')`);
  expect(store.partnerId).toBe(pid); expect(store.state).toBe('营业中');
  expect(ev(g, `GAME.mut.franchise.buyTransfer('${list2.transfer.id}', { funds: 3000000 })`).ok).toBe(false);
}, 30000);

test('旧档自愈：删掉 v2.44 字段后状态补齐、存量店不丢、界面不崩', () => {
  const g = newGame();
  const { sid } = opened(g);
  ev(g, `(function(){ var st = franchiseState();
    delete st.conferences; delete st.agents; delete st.transfers;
    st.partners.forEach(p => { delete p.satisfaction; delete p.renewIntent; delete p.agentId; });
    st.candidates.forEach(c => { delete c.source; delete c.agentId; delete c.conferenceId; }); })()`);
  const st = ev(g, 'franchiseState()');
  expect(st.conferences).toEqual([]); expect(st.agents).toEqual([]); expect(st.transfers).toEqual([]);
  expect(st.partners[0].satisfaction).toBe(60); expect(st.partners[0].renewIntent).toBe(50);
  expect(st.stores.find(s => s.id === sid).state).toBe('营业中');
  expect(html(g)).toContain('加盟商大会');
  adv(g, 3); // 日推进不崩
  expect(ev(g, 'franchiseState().stores[0].state')).toBe('营业中');
}, 30000);
