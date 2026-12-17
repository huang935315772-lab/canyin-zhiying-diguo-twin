/* v2.45 遗留收尾：大会议程可选、区域代理城市可选、转让议价多轮。桩注入同 v244。 */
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

test('默认零变化：光看界面、光选议程和城市都不动钱，默认议程与城市照旧', () => {
  const g = newGame();
  const { pid } = opened(g);
  const cash0 = ev(g, 'GAME_CASH');
  const h = html(g);
  for (const t of ['已选这个议程', '选「新品品鉴」这个议程', '选「续约答疑」这个议程', '选「招商说明」这个议程',
    '已选 · 议程「经营分享」', '办年度加盟商大会（议程「经营分享」）',
    '已选 · 广州', '在广州设独占区域代理', '成都还设不了代理', '还没在成都开店']) expect(h).toContain(t);
  // 选议程、选城市只是记下选择，不筹备、不设代理、不动钱
  ev(g, `frHandleAct('confAgenda', '新品品鉴')`);
  ev(g, `frHandleAct('agentCity', '广州')`);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'franchiseState().conferences')).toEqual([]);
  expect(ev(g, 'franchiseState().agents')).toEqual([]);
  expect(html(g)).toContain('已选 · 议程「新品品鉴」');
  const p = ev(g, `franchiseState().partners.find(x => x.id === '${pid}')`);
  expect(p.satisfaction).toBe(60); expect(p.renewIntent).toBe(50);
});

test('议程选择真生效：选续约答疑筹备小型座谈会，续约意愿按议程偏重涨；非法议程零扣费', () => {
  const g = newGame();
  const { pid } = opened(g);
  // 四种议程都可选、偏重写明
  const opts = ev(g, 'GAME.sel.franchiseConferenceAgendaOptions()');
  expect(opts.map(o => o.agenda)).toEqual(['经营分享', '新品品鉴', '续约答疑', '招商说明']);
  expect(opts.every(o => o.available)).toBe(true);
  expect(opts.find(o => o.agenda === '续约答疑').note).toContain('续约意愿再多涨 5 分');
  expect(opts.find(o => o.agenda === '招商说明').note).toContain('多认识 3 位');
  // 非法议程拒绝、零扣费、不留筹备记录
  const cash0 = ev(g, 'GAME_CASH');
  const bad = ev(g, `GAME.mut.franchise.planConference({ scale: 'small', agenda: '抽奖晚会' })`);
  expect(bad.ok).toBe(false); expect(bad.reason).toContain('议程只能选');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'franchiseState().conferences')).toEqual([]);
  // 界面上选续约答疑，再点小型座谈会：筹备的议程就是选的那个
  ev(g, `frHandleAct('confAgenda', '续约答疑')`);
  ev(g, `frHandleAct('confSmall', '')`);
  const conf = ev(g, 'franchiseState().conferences[0]');
  expect(conf.agenda).toBe('续约答疑'); expect(conf.state).toBe('筹备中');
  // 筹备中选不了议程，缘由写明
  const opts2 = ev(g, 'GAME.sel.franchiseConferenceAgendaOptions()');
  expect(opts2.every(o => !o.available)).toBe(true);
  expect(opts2[0].reason).toContain('议程定了「续约答疑」');
  expect(html(g)).toContain('眼下还选不了议程');
  adv(g, 14); // 小型座谈会筹备期满召开
  const held = ev(g, 'franchiseState().conferences[0]');
  expect(held.state).toBe('已召开');
  expect(held.satGain).toBe(4);   // 小型 4 + 续约答疑不加满意
  expect(held.renewGain).toBe(10); // 小型 5 + 续约答疑 5
  expect(held.leads).toBe(2);
  const p = ev(g, `franchiseState().partners.find(x => x.id === '${pid}')`);
  expect(p.satisfaction).toBe(64); expect(p.renewIntent).toBe(60);
  // 刚开完，下一届议程也选不了，缘由是一年一届
  const opts3 = ev(g, 'GAME.sel.franchiseConferenceAgendaOptions()');
  expect(opts3[0].available).toBe(false); expect(opts3[0].reason).toContain('一年一届');
}, 30000);

test('议程选不了的缘由：还没加盟商时四种议程都选不了', () => {
  const g = newGame();
  ready(g); // 已开放备案，但还没签到加盟商
  const opts = ev(g, 'GAME.sel.franchiseConferenceAgendaOptions()');
  expect(opts.every(o => !o.available)).toBe(true);
  expect(opts[0].reason).toContain('还没有加盟商');
  expect(html(g)).toContain('还没有加盟商，大会开给谁听');
}, 30000);

test('区域代理城市选择：限已开店且有供货的城市，代理费按城市档，独占冲突拦下零收费', () => {
  const g = newGame();
  ready(g); // 已备案
  // 直营已经开到上海、杭州（成都还没开店），供货眼下只跟上广州
  ev(g, `GAME.sel.storeList().push({ id: 901, name: '行无疆·上海1店', city: '上海' }, { id: 902, name: '行无疆·杭州1店', city: '杭州' })`);
  const opts = ev(g, 'GAME.sel.franchiseAgentCityOptions()');
  const byCity = Object.fromEntries(opts.map(o => [o.city, o]));
  expect(byCity['广州'].available).toBe(true); expect(byCity['广州'].fee).toBe(500000); // 一线档
  expect(byCity['成都'].available).toBe(false); expect(byCity['成都'].reason).toContain('还没在成都开店');
  expect(byCity['上海'].available).toBe(false); expect(byCity['上海'].reason).toContain('中央厨房供货');
  expect(byCity['杭州'].available).toBe(false); expect(byCity['杭州'].fee).toBe(350000); // 二线档先标价
  // 没开店/没供货的城市硬设代理：拒绝零收费
  const cash0 = ev(g, 'GAME_CASH');
  expect(ev(g, `GAME.mut.franchise.appointAgent({ city: '成都', exclusive: true })`).ok).toBe(false);
  expect(ev(g, `GAME.mut.franchise.appointAgent({ city: '武汉', exclusive: true })`).ok).toBe(false);
  expect(ev(g, `GAME.mut.franchise.appointAgent({ city: '上海', exclusive: true })`).ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, 'franchiseState().agents')).toEqual([]);
  // 杭州中央厨房供货跟上后，杭州变成可选，界面选杭州再设代理
  ev(g, `__covered.push('杭州')`);
  const opts2 = ev(g, 'GAME.sel.franchiseAgentCityOptions()');
  expect(opts2.find(o => o.city === '杭州').available).toBe(true);
  ev(g, `frHandleAct('agentCity', '杭州')`);
  expect(html(g)).toContain('已选 · 杭州');
  expect(html(g)).toContain('在杭州设独占区域代理');
  ev(g, `frHandleAct('agentAppoint', '')`);
  const agent = ev(g, 'franchiseState().agents[0]');
  expect(agent.city).toBe('杭州'); expect(agent.fee).toBe(350000); // 二线档代理费真到账
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 350000);
  // 独占冲突：杭州再设一个被拦，零收费；清单里杭州也变选不了并写明缘由
  const clash = ev(g, `GAME.mut.franchise.appointAgent({ city: '杭州', exclusive: false })`);
  expect(clash.ok).toBe(false); expect(clash.reason).toContain('独占');
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 350000);
  const opts3 = ev(g, 'GAME.sel.franchiseAgentCityOptions()');
  const hz = opts3.find(o => o.city === '杭州');
  expect(hz.available).toBe(false); expect(hz.reason).toContain('已经有区域代理');
  expect(html(g)).toContain('杭州还设不了代理');
  // 杭州代理带来的人记杭州、不串广州商圈，签约开店走通
  const rec = ev(g, `GAME.mut.franchise.agentRecruit('${agent.id}')`);
  expect(rec.ok).toBe(true);
  expect(rec.candidates[0].city).toBe('杭州'); expect(rec.candidates[0].zone).toBe('');
  const r = signAndOpen(g, rec.candidates[0].id);
  expect(ev(g, `franchiseState().stores.find(s => s.id === '${r.sid}').city`)).toBe('杭州');
  expect(ev(g, `franchiseState().partners.find(x => x.id === '${r.pid}').agentId`)).toBe(agent.id);
}, 30000);

test('转让议价多轮成交：出价还价逐轮记录，谈成只收一次撮合费与欠款结清', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  ev(g, `GAME.mut.franchise.penalize('${sid}', 20000, '违规罚款')`); // 卖家欠款，成交时结清
  const list = ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`);
  expect(list.ok).toBe(true);
  const ask = list.transfer.askPrice;
  const cash0 = ev(g, 'GAME_CASH');
  // 还没请买家就出价：拒绝
  expect(ev(g, `GAME.mut.franchise.transferOffer('${list.transfer.id}', { price: ${Math.round(ask * 0.8)} })`).ok).toBe(false);
  const start = ev(g, `GAME.mut.franchise.startTransferNegotiation('${list.transfer.id}', { buyerName: '议价买家阿强', funds: 3000000 })`);
  expect(start.ok).toBe(true); expect(start.negotiation.state).toBe('议价中');
  expect(ev(g, `GAME.mut.franchise.startTransferNegotiation('${list.transfer.id}', {})`).ok).toBe(false); // 谈着不能再请一位
  expect(ev(g, `GAME.mut.franchise.buyTransfer('${list.transfer.id}', { funds: 3000000 })`).ok).toBe(false); // 谈着不能绕过议价直接接手
  expect(html(g)).toContain('议价买家阿强正在跟卖家谈价');
  expect(html(g)).toContain('买家出价');
  // 第一轮出八成：低于卖家底线，卖家还价，钱不动
  const offer1 = Math.round(ask * 0.8 / 1000) * 1000;
  const r1 = ev(g, `GAME.mut.franchise.transferOffer('${list.transfer.id}', { price: ${offer1} })`);
  expect(r1.ok).toBe(true); expect(r1.counter).toBeGreaterThan(offer1); expect(r1.counter).toBeLessThanOrEqual(ask);
  expect(r1.round).toBe(1); expect(r1.roundsLeft).toBe(3);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  // 出价不涨不算一轮
  expect(ev(g, `GAME.mut.franchise.transferOffer('${list.transfer.id}', { price: ${offer1} })`).ok).toBe(false);
  expect(ev(g, `franchiseState().transfers[0].negotiation.round`)).toBe(1);
  // 第二轮出九成：要么够底线成交，要么卖家再还价；两种都接着走完
  const offer2 = Math.round(ask * 0.9 / 1000) * 1000;
  const r2 = ev(g, `GAME.mut.franchise.transferOffer('${list.transfer.id}', { price: ${offer2} })`);
  expect(r2.ok).toBe(true);
  let deal = r2.price ? r2 : null;
  if (!deal) {
    expect(r2.counter).toBeGreaterThan(offer2);
    expect(ev(g, 'GAME_CASH')).toBe(cash0); // 还在谈，钱还没动
    expect(html(g)).toContain('第 2 轮，买家出价');
    deal = ev(g, `GAME.mut.franchise.acceptTransferCounter('${list.transfer.id}')`);
    expect(deal.ok).toBe(true);
    expect(deal.price).toBe(r2.counter);
  }
  // 成交真账：公司只进欠款结清 + 撮合费，转让价归卖家不进公司账
  expect(deal.arrearsSettled).toBe(20000);
  expect(deal.serviceFee).toBe(Math.max(10000, Math.round(deal.price * 0.03)));
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + 20000 + deal.serviceFee);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '转让撮合费').length`)).toBe(1);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '转让欠款结清').length`)).toBe(1);
  const tr = ev(g, 'franchiseState().transfers[0]');
  expect(tr.state).toBe('已成交'); expect(tr.dealPrice).toBe(deal.price);
  expect(tr.negotiation.state).toBe('已成交');
  expect(tr.negotiation.history.length).toBeGreaterThanOrEqual(2);
  expect(tr.note).toContain('议价');
  const store = ev(g, `franchiseState().stores.find(s => s.id === '${sid}')`);
  expect(store.partnerName).toBe('议价买家阿强'); expect(store.arrears).toBe(0); expect(store.state).toBe('营业中');
  expect(ev(g, `franchiseState().partners.find(x => x.id === '${pid}').state`)).toBe('已转让');
  // 成交后重复接受还价/出价都不再收钱
  const cash1 = ev(g, 'GAME_CASH');
  expect(ev(g, `GAME.mut.franchise.acceptTransferCounter('${list.transfer.id}')`).ok).toBe(false);
  expect(ev(g, `GAME.mut.franchise.transferOffer('${list.transfer.id}', { price: ${ask} })`).ok).toBe(false);
  expect(ev(g, 'GAME_CASH')).toBe(cash1);
  expect(html(g)).toContain('已成交');
}, 30000);

test('转让议价破裂：低价谈崩与谈满轮数都离场不收费，挂牌还在可换买家', () => {
  const g = newGame();
  const { pid, sid } = opened(g);
  const list = ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`);
  const ask = list.transfer.askPrice;
  const cash0 = ev(g, 'GAME_CASH');
  // 出价不到估值一半：卖家不谈，买家离场
  ev(g, `GAME.mut.franchise.startTransferNegotiation('${list.transfer.id}', { buyerName: '压价买家', funds: 3000000 })`);
  const low = ev(g, `GAME.mut.franchise.transferOffer('${list.transfer.id}', { price: ${Math.round(ask * 0.4)} })`);
  expect(low.ok).toBe(true); expect(low.broken).toBe(true);
  expect(low.negotiation.state).toBe('已破裂');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  let tr = ev(g, 'franchiseState().transfers[0]');
  expect(tr.state).toBe('挂牌中'); // 挂牌还在
  expect(ev(g, `franchiseState().stores.find(s => s.id === '${sid}').partnerId`)).toBe(pid); // 店还是卖家的
  expect(html(g)).toContain('上一场没谈拢');
  expect(html(g)).toContain('请下一位买家来看店议价');
  // 换一位买家，慢慢加价谈满四轮还没够底线：谈崩离场，照样不收费
  ev(g, `GAME.mut.franchise.startTransferNegotiation('${list.transfer.id}', { buyerName: '磨价买家', funds: 3000000 })`);
  let last = null;
  for (const k of [0.55, 0.6, 0.65, 0.7]) {
    last = ev(g, `GAME.mut.franchise.transferOffer('${list.transfer.id}', { price: ${Math.round(ask * k / 1000) * 1000} })`);
    expect(last.ok).toBe(true);
  }
  expect(last.broken).toBe(true);
  expect(last.negotiation.round).toBe(4);
  expect(last.negotiation.history.length).toBe(4);
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '转让撮合费').length`)).toBe(0);
  tr = ev(g, 'franchiseState().transfers[0]');
  expect(tr.state).toBe('挂牌中');
  // 谈崩后按挂牌价直接接手照常走原账
  const buy = ev(g, `GAME.mut.franchise.buyTransfer('${list.transfer.id}', { buyerName: '爽快买家', funds: 3000000 })`);
  expect(buy.ok).toBe(true); expect(buy.price).toBe(ask);
  expect(ev(g, 'GAME_CASH')).toBe(cash0 + buy.serviceFee);
}, 30000);

test('议价中撤牌与挂牌到期：谈着的买家离场，不收费；旧档挂牌无议价记录可读可谈', () => {
  const g = newGame();
  const { sid } = opened(g);
  const list = ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`);
  // 模拟旧档：删掉议价字段，状态补齐、界面不崩、照样能请买家谈
  ev(g, `(function(){ var tr = franchiseState().transfers[0]; delete tr.negotiation; delete tr.negotiationCount; })()`);
  expect(ev(g, 'franchiseState().transfers[0].negotiation')).toBeNull();
  expect(html(g)).toContain('请买家来看店议价');
  const cash0 = ev(g, 'GAME_CASH');
  ev(g, `GAME.mut.franchise.startTransferNegotiation('${list.transfer.id}', { buyerName: '谈到一半的买家', funds: 3000000 })`);
  const cancel = ev(g, `GAME.mut.franchise.cancelTransfer('${list.transfer.id}')`);
  expect(cancel.ok).toBe(true);
  expect(cancel.transfer.negotiation.state).toBe('已破裂');
  expect(ev(g, 'GAME_CASH')).toBe(cash0);
  // 重新挂牌请买家谈，挂满 90 天到期下架，议价一并了结
  const list2 = ev(g, `GAME.mut.franchise.listTransfer('${sid}', {})`);
  ev(g, `GAME.mut.franchise.startTransferNegotiation('${list2.transfer.id}', { buyerName: '慢慢谈的买家', funds: 3000000 })`);
  adv(g, 91); // 期间月结照常进账，只查议价/下架没收撮合费
  const tr2 = ev(g, `franchiseState().transfers.find(x => x.id === '${list2.transfer.id}')`);
  expect(tr2.state).toBe('已下架');
  expect(tr2.negotiation.state).toBe('已破裂');
  expect(ev(g, `franchiseState().ledger.filter(e => e.kind === '转让撮合费').length`)).toBe(0);
  adv(g, 3); // 日推进幂等不崩、不重复了结
  expect(ev(g, `franchiseState().transfers.find(x => x.id === '${list2.transfer.id}').state`)).toBe('已下架');
}, 30000);
