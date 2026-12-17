/* twin v2.47 · 法务合规深化二期：证照年检日历 / 广告合规审查 /
 * 消费者权益保障（保障金、先行赔付、投诉升级）。
 * harness 已按 twin 顺序加载 store→hq→wb→talent→expand→appr→cross→proj；
 * 投诉闭环在 customer/customers.js，单独加载验证不双计。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }
const cash = g => ev(g, 'GAME.state.money.cash');

function fresh(cashAmt = 500000) {
  const g = createGame();
  load(g, 'customer/customers.js');
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 90, rating: 4.4, seats: 80, status: '营业中', cert: '齐全' },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 88, rating: 4.2, seats: 60, status: '营业中', cert: '齐全' }
  ];
  GAME.state.money.cash = ${cashAmt};
  custState();`);
  return g;
}

test('默认零变化：查看不落键不扣钱，种子证照没有一张过期，保障金从零备', () => {
  const g = fresh();
  const before = cash(g);
  const cal = J(g, 'lawLicenseCalendar()');
  expect(cal.total).toBe(6); // 2 家店 × 3 证
  expect(cal.storeCount).toBe(2);
  expect(cal.expired).toEqual([]);
  expect(cal.due90.length).toBeGreaterThan(0);
  const lics = J(g, 'lawLicenses()');
  expect(lics.every(l => l.daysLeft >= 0 && l.status === '有效')).toBe(true);
  expect(lics.map(l => l.typeLabel).sort()).toEqual(
    ['员工健康证', '员工健康证', '消防年检', '消防年检', '食品经营许可证', '食品经营许可证']);
  const ads = J(g, 'lawAds()');
  expect(ads.length).toBe(3);
  expect(ads.every(a => a.status === '待审查')).toBe(true);
  const cu = J(g, 'lawConsumerView()');
  expect(cu.fund).toBe(0);
  expect(cu.target).toBe(6000); // 2 家店 × 3000
  expect(cu.gap).toBe(6000);
  expect(cu.paidOut).toBe(0);
  const ov = J(g, 'lawOverview()');
  expect(ov.licenseTotal).toBe(6);
  expect(ov.licenseExpired).toBe(0);
  expect(ov.consumerFund).toBe(0);
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined(); // 查看/总览不落键
  expect(J(g, 'lawTick()').licenses).toEqual([]);
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined(); // 无状态结算不建键、不罚款
  expect(cash(g)).toBe(before);
  expect(ev(g, 'GAME.state.stores.list[0].cert')).toBe('齐全'); // 查看不动门店证照
});

test('证照年检：提前三个月内可办，真花钱真耗时，到期日真往后推，不重复办', () => {
  const g = fresh();
  // 把一张消防年检挪到 20 天后到期
  ev(g, `lawState(true); var l = GAME.state.cross.law.licenses.find(x => x.id === 'lic-1-fire');
    l.expiryDay = gDay + 20;`);
  const before = cash(g);
  const r = J(g, `lawRenewLicense('lic-1-fire')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1800);
  expect(r.days).toBe(5);
  expect(cash(g)).toBe(before - 1800);
  expect(J(g, `lawRenewLicense('lic-1-fire')`).reason).toBe('active'); // 年检中不重复办
  expect(cash(g)).toBe(before - 1800);
  ev(g, 'gDay += 4;');
  expect(J(g, 'lawTick()').licenses.length).toBe(0); // 没办结不提前续
  ev(g, 'gDay += 1;');
  const done = J(g, 'lawTick()');
  expect(done.licenses.length).toBe(1);
  expect(done.licenses[0].status).toBe('有效');
  expect(done.licenses[0].renewals).toBe(1);
  expect(done.licenses[0].expiryDay).toBe(214 + 20 + 365);
  expect(J(g, 'lawTick()').licenses.length).toBe(0); // 不重复结算
  // 还早的证照不让提前办，也不扣钱
  ev(g, `GAME.state.cross.law.licenses.find(x => x.id === 'lic-2-food').expiryDay = gDay + 300;`);
  const b2 = cash(g);
  expect(J(g, `lawRenewLicense('lic-2-food')`).reason).toBe('early');
  expect(cash(g)).toBe(b2);
});

test('证照过期：罚款真扣、门店证照标过期、补办加收五成，现金不够罚款挂账后补交', () => {
  const g = fresh();
  ev(g, `lawState(true); var l = GAME.state.cross.law.licenses.find(x => x.id === 'lic-2-health');
    l.expiryDay = gDay + 2;`);
  ev(g, 'gDay += 3;');
  const before = cash(g);
  const settled = J(g, 'lawTick()');
  const expired = settled.licenses.find(x => x.id === 'lic-2-health');
  expect(expired.status).toBe('已过期');
  expect(expired.finePaid).toBe(1000); // 健康证过期罚款 1000 真扣
  expect(expired.fineDue).toBe(0);
  expect(cash(g)).toBe(before - 1000);
  expect(ev(g, 'GAME.state.stores.list[1].cert')).toBe('证照已过期');
  expect(J(g, 'lawTick()').licenses.length).toBe(0);
  expect(cash(g)).toBe(before - 1000); // 罚款不重复扣
  expect(J(g, 'lawLicenseCalendar()').expired.length).toBe(1);
  // 过期补办：600 加收五成 = 900，3 天办结，证照恢复齐全口径
  const b2 = cash(g);
  const fix = J(g, `lawRenewLicense('lic-2-health')`);
  expect(fix.ok).toBe(true);
  expect(fix.cost).toBe(900);
  expect(cash(g)).toBe(b2 - 900);
  ev(g, 'gDay += 3; lawTick();');
  const after = J(g, 'lawLicenses()').find(x => x.id === 'lic-2-health');
  expect(after.status).toBe('有效');
  expect(after.daysLeft).toBeGreaterThan(300);
  expect(ev(g, 'GAME.state.stores.list[1].cert')).not.toBe('证照已过期');

  // 现金不够交罚款：挂账不假装交了，有钱后下一次结算补交
  const poor = fresh(100);
  ev(poor, `lawState(true); GAME.state.cross.law.licenses.find(x => x.id === 'lic-1-food').expiryDay = gDay + 1;`);
  ev(poor, 'gDay += 2; lawTick();');
  let lic = J(poor, 'lawLicenses()').find(x => x.id === 'lic-1-food');
  expect(lic.status).toBe('已过期');
  expect(lic.fineDue).toBe(5000);
  expect(lic.finePaid).toBe(0);
  expect(cash(poor)).toBe(100);
  ev(poor, 'GAME.state.money.cash = 10000; lawTick();');
  lic = J(poor, 'lawLicenses()').find(x => x.id === 'lic-1-food');
  expect(lic.fineDue).toBe(0);
  expect(lic.finePaid).toBe(5000);
  expect(cash(poor)).toBe(5000);
});

test('广告审查：违规稿拦截并说清原因，改文案后重审通过才能投放，投放真扣钱', () => {
  const g = fresh();
  // 文案自查是纯判断，不落键不扣钱
  const check = J(g, `lawAdCheckCopy('全城第一好吃，包治失眠，全场免费')`);
  expect(check.ok).toBe(false);
  expect(check.violations.map(v => v.word)).toContain('第一');
  expect(check.violations.map(v => v.word)).toContain('免费');
  expect(J(g, `lawAdCheckCopy('现炖三小时，卖完就收档')`).ok).toBe(true);
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined();

  let before = cash(g);
  const review = J(g, `lawAdReview('ad-seed-dish')`);
  expect(review.ok).toBe(true);
  expect(review.cost).toBe(800);
  expect(cash(g)).toBe(before - 800);
  expect(J(g, `lawAdLaunch('ad-seed-dish')`).ok).toBe(false); // 没审完不能投
  ev(g, 'gDay += 2;');
  const settled = J(g, 'lawTick()');
  const blocked = settled.ads.find(a => a.id === 'ad-seed-dish');
  expect(blocked.status).toBe('已拦截');
  expect(blocked.violations.length).toBeGreaterThanOrEqual(2);
  expect(J(g, `lawAdLaunch('ad-seed-dish')`).ok).toBe(false); // 被拦的不能硬投
  expect(cash(g)).toBe(before - 800);

  before = cash(g);
  const fix = J(g, `lawAdFix('ad-seed-dish')`);
  expect(fix.ok).toBe(true);
  expect(fix.cost).toBe(1200);
  expect(cash(g)).toBe(before - 1200);
  ev(g, 'gDay += 3; lawTick();');
  let ad = J(g, 'lawAds()').find(a => a.id === 'ad-seed-dish');
  expect(ad.status).toBe('待审查'); // 改完还得重新送审
  expect(J(g, `lawAdCheckCopy(${JSON.stringify(ad.copy)})`).ok).toBe(true);
  expect(ad.copy).not.toContain('第一');

  J(g, `lawAdReview('ad-seed-dish')`);
  ev(g, 'gDay += 2; lawTick();');
  ad = J(g, 'lawAds()').find(a => a.id === 'ad-seed-dish');
  expect(ad.status).toBe('审查通过');
  expect(ad.violations).toEqual([]);
  before = cash(g);
  const launch = J(g, `lawAdLaunch('ad-seed-dish')`);
  expect(launch.ok).toBe(true);
  expect(launch.cost).toBe(8000);
  expect(cash(g)).toBe(before - 8000);
  expect(J(g, `lawAdLaunch('ad-seed-dish')`).ok).toBe(false); // 投放中不重复投
  ev(g, 'gDay += 7; lawTick();');
  ad = J(g, 'lawAds()').find(a => a.id === 'ad-seed-dish');
  expect(ad.status).toBe('已投完');
  expect(ad.cost).toBe(800 + 1200 + 800 + 8000);

  // 干净稿一次过审；自交稿同样走审查
  J(g, `lawAdReview('ad-seed-sign')`);
  ev(g, 'gDay += 2; lawTick();');
  expect(J(g, 'lawAds()').find(a => a.id === 'ad-seed-sign').status).toBe('审查通过');
  const created = J(g, `lawAdCreate('冬日新菜海报', '热汤现熬，暖胃管饱')`);
  expect(created.ok).toBe(true);
  expect(created.ad.status).toBe('待审查');
  expect(J(g, `lawAdCreate('', '')`).ok).toBe(false);
});

test('保障金：存入真扣现金，备够前不能抽，超出部分可抽回', () => {
  const g = fresh();
  let before = cash(g);
  const dep = J(g, 'lawConsumerDeposit(10000)');
  expect(dep.ok).toBe(true);
  expect(dep.fund).toBe(10000);
  expect(dep.target).toBe(6000);
  expect(cash(g)).toBe(before - 10000);
  // 只能抽超出备付的 4000
  expect(J(g, 'lawConsumerWithdraw(5000)').reason).toBe('excess');
  before = cash(g);
  const wd = J(g, 'lawConsumerWithdraw(4000)');
  expect(wd.ok).toBe(true);
  expect(wd.fund).toBe(6000);
  expect(cash(g)).toBe(before + 4000);
  expect(J(g, 'lawConsumerWithdraw(1000)').reason).toBe('floor'); // 备付内的不能抽
  expect(J(g, 'lawConsumerDeposit(0)').ok).toBe(false);
  const poor = fresh(100);
  expect(J(poor, 'lawConsumerDeposit(10000)').reason).toBe('cash');
  expect(cash(poor)).toBe(100);
  expect(ev(poor, 'GAME.state.cross.law')).toBeUndefined(); // 存不进不落键
});

test('先行赔付：从保障金出、不够现金补，与客服补偿不双计，回访照常', () => {
  const g = fresh();
  ev(g, `custAddComplaint(1, 'family', '食安投诉', gDay);`); // 很要紧，补偿基数 200
  const cid = ev(g, 'GAME.state.customers.complaints[0].id');
  J(g, 'lawConsumerDeposit(1000)');
  let before = cash(g);
  const pay = J(g, `lawConsumerAdvancePay('${cid}')`);
  expect(pay.ok).toBe(true);
  expect(pay.amount).toBe(2000); // 基数 200 的十倍先行赔付
  expect(pay.fundPart).toBe(1000);
  expect(pay.cashPart).toBe(1000);
  expect(pay.fund).toBe(0);
  expect(cash(g)).toBe(before - 1000);
  const c = J(g, 'GAME.state.customers.complaints[0]');
  expect(c.handled).toBe(true);
  expect(c.compensation).toBe(2000);
  expect(c.followup).toBe('待回访');
  expect(c.followupDue).toBe(214 + 2);
  // 不双计：客服补偿与再次先行赔付都拒绝，现金不动
  before = cash(g);
  expect(J(g, `custComplaintCompensate('${cid}')`).ok).toBe(false);
  expect(J(g, `lawConsumerAdvancePay('${cid}')`).reason).toBe('paid');
  expect(cash(g)).toBe(before);
  // 回访闭环照常走
  expect(J(g, `custComplaintFollowup('${cid}', true)`).ok).toBe(true);
  expect(J(g, 'GAME.state.customers.complaints[0]').followup).toBe('已确认满意');
  const cu = J(g, 'lawConsumerView()');
  expect(cu.paidOut).toBe(2000);
  expect(cu.payouts[0].via).toBe('先行赔付');

  // 保障金和现金都不够：整笔不赔，投诉保持未处理
  const poor = fresh(100);
  ev(poor, `custAddComplaint(1, 'office', '卫生投诉', gDay);`);
  const pcid = ev(poor, 'GAME.state.customers.complaints[0].id');
  const r = J(poor, `lawConsumerAdvancePay('${pcid}')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(ev(poor, 'GAME.state.customers.complaints[0].handled')).toBe(false);
  expect(cash(poor)).toBe(100);
});

test('投诉升级：拖过期限可升级法务盯办，三天内结清赔付，已赔过的只结案不重赔', () => {
  const g = fresh();
  ev(g, `custAddComplaint(2, 'office', '卫生投诉', gDay);`); // 要紧，期限 2 天
  const cid = ev(g, 'GAME.state.customers.complaints[0].id');
  expect(J(g, `lawConsumerEscalate('${cid}')`).reason).toBe('early'); // 没拖过期限不升级
  ev(g, 'gDay += 3;');
  J(g, 'lawConsumerDeposit(10000)');
  let before = cash(g);
  const esc = J(g, `lawConsumerEscalate('${cid}')`);
  expect(esc.ok).toBe(true);
  expect(esc.cost).toBe(600);
  expect(cash(g)).toBe(before - 600);
  expect(J(g, `lawConsumerEscalate('${cid}')`).reason).toBe('dup');
  ev(g, 'gDay += 2;');
  expect(J(g, 'lawTick()').consumer.length).toBe(0); // 没到结清日子
  ev(g, 'gDay += 1;');
  before = cash(g);
  const settled = J(g, 'lawTick()');
  expect(settled.consumer.length).toBe(1);
  expect(settled.consumer[0].status).toBe('已办结');
  expect(settled.consumer[0].settled).toBe(400); // 基数 80 的五倍，从保障金出
  expect(cash(g)).toBe(before); // 保障金够，现金不动
  const c = J(g, 'GAME.state.customers.complaints[0]');
  expect(c.handled).toBe(true);
  expect(c.compensation).toBe(400);
  expect(c.followup).toBe('待回访');
  expect(J(g, 'lawConsumerView()').fund).toBe(10000 - 400);
  expect(J(g, 'lawTick()').consumer.length).toBe(0); // 不重复结清
  expect(J(g, `custComplaintCompensate('${cid}')`).ok).toBe(false); // 不双计

  // 已先行赔付的投诉升级后只结案，不再赔第二遍
  const g2 = fresh();
  ev(g2, `custAddComplaint(1, 'family', '食安投诉', gDay);`);
  const cid2 = ev(g2, 'GAME.state.customers.complaints[0].id');
  J(g2, 'lawConsumerDeposit(10000)');
  J(g2, `lawConsumerAdvancePay('${cid2}')`);
  ev(g2, `GAME.state.customers.complaints[0].followup = '客人仍不满意'; GAME.state.customers.complaints[0].handled = false;`);
  expect(J(g2, `lawConsumerEscalate('${cid2}')`).ok).toBe(true);
  ev(g2, 'gDay += 3;');
  const paidBefore = ev(g2, 'GAME.state.cross.law.consumer.paidOut'); // 直读原值，免得查看时懒结算先结案
  const done = J(g2, 'lawTick()');
  expect(done.consumer[0].status).toBe('已办结');
  expect(J(g2, 'lawConsumerView()').paidOut).toBe(paidBefore); // 没再赔钱
});

test('旧档可读：v2.46 的 law 状态补二期种子，坏记录自愈，新店补证照', () => {
  const g = fresh();
  // 模拟旧档：只有合同/索赔/知识产权，没有二期三键
  ev(g, `lawState(true);
    delete GAME.state.cross.law.licenses;
    delete GAME.state.cross.law.ads;
    delete GAME.state.cross.law.consumer;
    lawRestore();`);
  const st = J(g, 'GAME.state.cross.law');
  expect(st.licenses.length).toBe(6);
  expect(st.ads.length).toBe(3);
  expect(st.consumer.fund).toBe(0);
  expect(st.contracts.length).toBe(6); // 一期台账不动
  expect(cash(g)).toBe(500000); // 补种子不扣钱
  // 坏记录丢掉、数字钳回
  ev(g, `GAME.state.cross.law.licenses = [{ id: 'x', storeId: 1, type: 'food', status: '有效', expiryDay: 'bad' }, { nope: 1 }, null];
    GAME.state.cross.law.ads = [{ id: 'a', status: '审查中' }, { id: 'b', status: '乱写' }];
    GAME.state.cross.law.consumer = { fund: -50, cases: [{ id: 'k', complaintId: 'C1', status: '处理中' }, { nope: 1 }] };
    lawRestore();`);
  const healed = J(g, 'GAME.state.cross.law');
  expect(healed.licenses.some(l => l.id === 'x')).toBe(true);
  expect(healed.licenses.length).toBe(6); // 缺的证照按门店补齐
  expect(healed.ads.length).toBe(1);
  expect(healed.ads[0].dueDay).not.toBeNull();
  expect(healed.consumer.fund).toBe(0);
  expect(healed.consumer.cases.length).toBe(1);
  // 新开一家店：三证自动进日历
  ev(g, `GAME.state.stores.list.push({ id: 3, name: '行无疆·深圳1店', city: '深圳', health: 90, rating: 4.3, seats: 70, status: '营业中', cert: '齐全' });`);
  expect(J(g, 'lawLicenseCalendar()').total).toBe(9);
  expect(J(g, 'lawConsumerView()').target).toBe(9000);
});

test('界面只写法务的事：证照日历、广告审查、保障金都在，无架构词与清单副标题', () => {
  const g = fresh();
  ev(g, `custAddComplaint(1, 'family', '食安投诉', gDay);`);
  const html = ev(g, `var _el = { innerHTML: '', querySelectorAll: () => [], querySelector: () => null };
    renderLawContracts(_el, null, null); _el.innerHTML;`);
  for (const t of ['各店证照日历', '食品经营许可证', '消防年检', '员工健康证', '广告稿审查',
    '消费者保障金', '先行赔付', '升级法务盯办', '吴律师', '行无疆·广州1店', '存入保障金']) {
    expect(html).toContain(t);
  }
  for (const bad of ['模型口径', '内部模型', '状态机', '决策引擎', '规则引擎', '指挥中心',
    '工作台皮肤', '系数', '权重', '管线', '三层架构', 'GOAP', 'Utility AI', 'LLM']) {
    expect(html, bad).not.toContain(bad);
  }
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined(); // 渲染不落键
});
