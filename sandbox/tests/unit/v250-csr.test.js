/* twin v2.50 · 社会责任（sandbox/csr.js，公司出钱，与创始人个人慈善分开）。
 * 透明厨房（逐店/整批真扣、工期、维护费、单一出口封顶）/ 员工关怀
 * 基金（注资、按月计提、补助真发、钱不够打折明示）/ 社区共建 /
 * 绿色门店认证（审核费、按真实数据评级、暂无如实标、到期复审）：
 * 默认开局零变化、只读不落键、旧档自愈、tick 幂等。
 * 加载方式同 v249-digital.test.js（createGame + vm 直载模块）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));

function newGame() {
  const g = createGame();
  load(g, 'csr.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', area: 120, seats: 60, health: 88, revenue: 9000, rating: 4.6, staff: 12, foodStar: 5, wastePct: 4 },
    { id: 2, name: '行无疆·广州2店', city: '广州', kind: '粉面', area: 240, seats: 100, health: 72, revenue: 7000, rating: 4.3, staff: 18 },
    { id: 3, name: '行无疆·广州3店', city: '广州', kind: '快餐', area: 60, seats: 30, health: 55, revenue: 3000, rating: 3.9, staff: 8 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', kind: '粉面', area: 120, seats: 55, health: 86, revenue: 6000, rating: 4.4, staff: 12 }
  ]; GAME.state.money.cash = 2000000;
  GAME.state.employees.list = Array.from({ length: 120 }, (_, i) => ({ name: '员工' + (i + 1) }));`);
  return g;
}

test('开局零变化：只读与渲染都不落键、不动现金，tick 空转', () => {
  const g = newGame();
  const ov = J(g, 'GAME.sel.csrOverview()');
  expect(ov.started).toBe(false);
  expect(ov.kitchenBuilt).toBe(0);
  expect(ov.fund.balance).toBe(0);
  expect(ov.fund.employeeCount).toBe(120);
  expect(ov.communityActive).toBe(0);
  expect(ov.certifiedStores).toBe(0);
  expect(J(g, 'GAME.sel.csrStoreEffect(1)')).toEqual(
    { storeId: 1, trustPct: 0, guestPct: 0, active: [], suspended: false });
  expect(J(g, 'csrV250Tick(215)').changed).toBe(false);
  const html = ev(g, 'csrHTML()');
  expect(html).toContain('食品安全透明厨房');
  expect(html).toContain('员工关怀基金');
  expect(html).toContain('花的都是公司的钱');
  expect(ev(g, 'GAME.state.csr')).toBeUndefined(); // 读不落键
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000);
});

test('逐店透明厨房：真扣、工期、建成才有效果、重复做拦下', () => {
  const g = newGame();
  // 广州1店 120㎡ 基准价 ¥18,000；广州2店 240㎡ 封顶 1.8 倍 ¥32,400；广州3店 60㎡ 0.7 倍 ¥12,600
  expect(ev(g, `csrKitchenCost(GAME.state.stores.list[0], 'glass')`)).toBe(18000);
  expect(ev(g, `csrKitchenCost(GAME.state.stores.list[1], 'glass')`)).toBe(32400);
  expect(ev(g, `csrKitchenCost(GAME.state.stores.list[2], 'glass')`)).toBe(12600);
  const r = J(g, `GAME.mut.csr.startKitchen(1, 'glass')`);
  expect(r).toEqual({ ok: true, storeId: 1, itemId: 'glass', cost: 18000, doneDay: 224 }); // 第 214 天 + 10 天工期
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 18000);
  expect(J(g, 'csrStoreEffect(1)').trustPct).toBe(0); // 在做期间没效果
  expect(J(g, `GAME.mut.csr.startKitchen(1, 'glass')`).ok).toBe(false);
  expect(J(g, `GAME.mut.csr.startKitchen(999, 'glass')`).ok).toBe(false);
  expect(J(g, `GAME.mut.csr.startKitchen(1, '不存在')`).ok).toBe(false);
  expect(J(g, 'csrV250Tick(223)').events).toEqual([]);
  const t = J(g, 'csrV250Tick(224)');
  expect(t.events.join('')).toContain('行无疆·广州1店的明厨亮灶玻璃隔断做好了');
  expect(J(g, 'csrStoreEffect(1)')).toEqual(
    { storeId: 1, trustPct: 3, guestPct: 1, active: ['kitchen-glass'], suspended: false });
  expect(J(g, `GAME.mut.csr.startKitchen(1, 'glass')`).reason).toContain('已经做好');
  // 同一天重复 tick 不重复扣维护费
  const cash1 = ev(g, 'GAME.state.money.cash');
  expect(J(g, 'csrV250Tick(224)').changed).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1);
});

test('三样全做加社区加挂牌，效果单一出口封顶；维护费按日真扣', () => {
  const g = newGame();
  ev(g, `GAME.mut.csr.startKitchen(1, 'glass');
         GAME.mut.csr.startKitchen(1, 'screen');
         GAME.mut.csr.startKitchen(1, 'open');
         GAME.mut.csr.startCommunity(1, 'elder', 30000);
         GAME.mut.csr.startCommunity(1, 'activity', 30000);
         GAME.mut.csr.applyCert(1);`);
  // 厨房 18000+12000+22000=52000，社区 60000，审核费 6000
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 52000 - 60000 - 6000);
  J(g, 'csrV250Tick(228)'); // 214+14，认证出结果；厨房最迟 226 天做好
  const cert = J(g, 'csrStoreCert(1)');
  expect(cert.state).toBe('certified');
  // 三样透明厨房都做好了：(2200+1840+1500+1500+680)/85=91 分 → 五星
  expect(cert.stars).toBe(5);
  const eff = J(g, 'csrStoreEffect(1)');
  // 原始叠加：放心 3+2+2(厨房)+2+1(社区)+1(五星)=11 封顶 10；
  // 来客 1+1+1+1+2+3(五星)=9 封顶 6
  expect(eff.trustPct).toBe(10);
  expect(eff.guestPct).toBe(6);
  // 维护费：玻璃建成 224、直播屏 221、出餐口 226；tick 到 228 共扣
  // 20×4 + 35×7 + 15×2 = 80+245+30 = ¥355
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 52000 - 60000 - 6000 - 355);
  const t = J(g, 'csrV250Tick(238)'); // 再过 10 天维护 (20+35+15)×10=¥700
  expect(t.due).toBe(700);
  expect(t.paid).toBe(700);
});

test('整批改造：总价先算清，钱不够整批不动，已做的跳过', () => {
  const g = newGame();
  ev(g, `GAME.mut.csr.startKitchen(1, 'screen');`); // 广州1店先做直播屏 ¥12,000
  const r = J(g, `GAME.mut.csr.startKitchenBatch('screen')`);
  // 其余三家：广州2店 12000×1.8=21600，广州3店 12000×0.7=8400，深圳1店 12000，共 ¥42,000
  expect(r.ok).toBe(true);
  expect(r.count).toBe(3);
  expect(r.total).toBe(42000);
  expect(r.skipped).toEqual([{ storeId: 1, name: '行无疆·广州1店', why: '正在做' }]);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 12000 - 42000);
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 50000;');
  const r2 = J(g2, `GAME.mut.csr.startKitchenBatch('open')`);
  expect(r2.ok).toBe(false);
  expect(r2.total).toBe(22000 + 39600 + 15400 + 22000); // 四家出餐口造价
  expect(ev(g2, 'GAME.state.money.cash')).toBe(50000);
  expect(ev(g2, 'GAME.state.csr')).toBeUndefined(); // 拒绝零副作用、不落键
  ev(g2, 'GAME.state.money.cash = 30000;'); // 广州2店出餐口 ¥39,600，逐店也做不起
  expect(J(g2, `GAME.mut.csr.startKitchen(2, 'open')`).ok).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(30000);
});

test('维护费付不齐记欠费、好处停掉，补交后恢复', () => {
  const g = newGame();
  ev(g, `GAME.mut.csr.startKitchen(1, 'glass');`);
  J(g, 'csrV250Tick(224)'); // 做好
  ev(g, 'GAME.state.money.cash = 50;');
  const t = J(g, 'csrV250Tick(234)'); // 10 天维护 ¥200，只付得起 ¥50
  expect(t.due).toBe(200);
  expect(t.paid).toBe(50);
  expect(t.arrears).toBe(150);
  const eff = J(g, 'csrStoreEffect(1)');
  expect(eff.suspended).toBe(true);
  expect(eff.trustPct).toBe(0);
  expect(ev(g, 'csrHTML()')).toContain('欠着 ¥150 透明厨房维护费');
  expect(J(g, 'GAME.mut.csr.payArrears()').ok).toBe(false); // 没钱补交不动
  ev(g, 'GAME.state.money.cash = 10000;');
  expect(J(g, 'GAME.mut.csr.payArrears()')).toEqual({ ok: true, paid: 150, arrears: 0 });
  expect(J(g, 'csrStoreEffect(1)').trustPct).toBe(3);
  expect(J(g, 'GAME.mut.csr.payArrears()').ok).toBe(false);
});

test('关怀基金：注资真扣、按月计提、补助按真实人数真发且不重复扣公司', () => {
  const g = newGame(); // 120 名员工
  const inj = J(g, 'GAME.mut.csr.fundInject(100000)');
  expect(inj).toEqual({ ok: true, amount: 100000, balance: 100000, nextCycleDay: 244 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 100000);
  const set = J(g, 'GAME.mut.csr.fundSetMonthly(50)');
  expect(set.monthlyAccrual).toBe(6000); // 50 × 120 人
  expect(J(g, 'GAME.mut.csr.fundSetMonthly(999)').ok).toBe(false);
  expect(J(g, 'GAME.mut.csr.fundInject(0)').ok).toBe(false);
  const t = J(g, 'csrV250Tick(244)'); // 一个月到：先计提 ¥6,000，再发补助
  // 120 人 → 2 例（每 50 人 1 例）；第 1 个月应发 ¥15,000 + ¥20,000
  expect(t.fundDue).toBe(35000);
  expect(t.fundPaid).toBe(35000);
  expect(t.fundBalance).toBe(100000 + 6000 - 35000);
  // 公司现金只扣注资与计提，发补助花基金的钱、不重复扣
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 100000 - 6000);
  const fund = J(g, 'GAME.sel.csrFund()');
  expect(fund.totalIn).toBe(100000);
  expect(fund.totalAccrued).toBe(6000);
  expect(fund.totalOut).toBe(35000);
  expect(fund.grants.length).toBe(2);
  expect(fund.grants.every(x => x.name && !x.discounted)).toBe(true);
  expect(fund.lastNote).toContain('发了补助');
  // 同一天重复 tick 不重复计提、不重复发
  expect(J(g, 'csrV250Tick(244)').changed).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 100000 - 6000);
  // 第二个月：计提再扣 ¥6,000，补助应发 ¥20,000 + ¥10,000
  const t2 = J(g, 'csrV250Tick(274)');
  expect(t2.fundDue).toBe(30000);
  expect(t2.fundBalance).toBe(71000 + 6000 - 30000);
});

test('关怀基金：注资不足时补助打折明示，账目对得上', () => {
  const g = newGame();
  ev(g, 'GAME.mut.csr.fundInject(10000);'); // 只注 ¥10,000，不计提
  const t = J(g, 'csrV250Tick(244)');
  expect(t.fundDue).toBe(35000); // 应发 ¥15,000 + ¥20,000
  expect(t.fundPaid).toBeLessThan(35000);
  expect(t.fundPaid).toBeLessThanOrEqual(10000);
  const fund = J(g, 'csrFund()');
  expect(fund.balance).toBe(10000 - t.fundPaid);
  expect(fund.totalOut).toBe(t.fundPaid);
  expect(fund.grants.every(x => x.discounted && x.paid < x.due)).toBe(true);
  expect(fund.lastNote).toContain('打了折');
  expect(ev(g, 'csrHTML()')).toContain('基金钱不够，打了折');
  // 现金不够注资：拒绝且零副作用
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 100;');
  expect(J(g2, 'GAME.mut.csr.fundInject(50000)').ok).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(100);
  expect(ev(g2, 'GAME.state.csr')).toBeUndefined();
});

test('社区共建：选项目定预算真扣、持续期按日折算、到期结束、重复拦下', () => {
  const g = newGame();
  const r = J(g, `GAME.mut.csr.startCommunity(1, 'elder', 30000)`);
  expect(r.ok).toBe(true);
  expect(r.days).toBe(100); // 30000 ÷ 每天 300
  expect(r.endDay).toBe(314);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 30000);
  expect(J(g, 'csrStoreEffect(1)')).toEqual(
    { storeId: 1, trustPct: 2, guestPct: 1, active: ['community-elder'], suspended: false });
  expect(J(g, `GAME.mut.csr.startCommunity(1, 'elder', 30000)`).reason).toContain('还在做');
  expect(J(g, `GAME.mut.csr.startCommunity(1, 'sanitation', 1000)`).ok).toBe(false); // 预算太少
  expect(J(g, `GAME.mut.csr.startCommunity(1, '不存在', 30000)`).ok).toBe(false);
  expect(J(g, 'csrCommunityActive(1)')[0].daysLeft).toBe(100);
  const t = J(g, 'csrV250Tick(314)'); // 到期
  expect(t.events.join('')).toContain('长者食堂助餐做完了');
  expect(J(g, 'csrCommunityActive(1)')).toEqual([]);
  expect(J(g, 'csrStoreEffect(1)').trustPct).toBe(0);
  // 现金不够：拒绝零副作用
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 100;');
  expect(J(g2, `GAME.mut.csr.startCommunity(1, 'elder', 30000)`).ok).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(100);
  expect(ev(g2, 'GAME.state.csr')).toBeUndefined();
});

test('绿色门店：审核费真扣、按真实数据评级、读不到标暂无、挂牌进单一出口', () => {
  const g = newGame();
  ev(g, `GAME.mut.csr.startKitchen(1, 'glass');`);
  J(g, 'csrV250Tick(224)'); // 透明厨房做好 1 样
  const crit = J(g, 'csrCertCriteria(1)');
  // 健康 88×25 + 评分 92×20 + 透明厨房 33×15 + 食安 100×15 + 浪费 68×10，
  // 节能设备暂无不算：(2200+1840+495+1500+680)/85 = 79 分 → 四星
  expect(crit.score).toBe(79);
  expect(crit.stars).toBe(4);
  expect(crit.partial).toBe(true);
  expect(crit.parts.find(p => p.key === 'energy').text).toContain('暂无');
  expect(crit.parts.find(p => p.key === 'foodStar').text).toContain('食安 5 星');
  const cash0 = ev(g, 'GAME.state.money.cash');
  const r = J(g, 'GAME.mut.csr.applyCert(1)');
  expect(r).toEqual({ ok: true, storeId: 1, fee: 6000, renew: false, doneDay: 238 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 6000);
  expect(J(g, 'GAME.mut.csr.applyCert(1)').reason).toContain('正在审核');
  expect(J(g, 'csrStoreCert(1)').state).toBe('reviewing');
  const t = J(g, 'csrV250Tick(238)');
  expect(t.events.join('')).toContain('挂牌绿色4星');
  const cert = J(g, 'csrStoreCert(1)');
  expect(cert.state).toBe('certified');
  expect(cert.expireDay).toBe(238 + 365);
  const eff = J(g, 'csrStoreEffect(1)');
  expect(eff.active).toContain('green-4');
  expect(eff.trustPct).toBe(3 + 1); // 玻璃隔断 3 + 四星 1
  expect(eff.guestPct).toBe(1 + 2);
  expect(J(g, 'GAME.mut.csr.applyCert(1)').reason).toContain('到期前一个月再复审');
});

test('绿色门店：没通过不挂牌、到期摘牌、复审费更低', () => {
  const g = newGame();
  // 广州3店健康 55、评分 3.9、没做透明厨房，其余暂无：
  // (55×25 + 78×20 + 0×15)/60 = 49 分 → 没通过
  const crit = J(g, 'csrCertCriteria(3)');
  expect(crit.score).toBe(49);
  expect(crit.stars).toBe(0);
  ev(g, 'GAME.mut.csr.applyCert(3);');
  const t = J(g, 'csrV250Tick(228)');
  expect(t.events.join('')).toContain('没通过绿色门店认证');
  expect(J(g, 'csrStoreCert(3)').state).toBe('failed');
  expect(J(g, 'csrStoreEffect(3)').active).toEqual([]);
  // 广州1店挂牌后到期摘牌，复审 ¥4,000
  ev(g, 'GAME.mut.csr.applyCert(1);');
  J(g, 'csrV250Tick(242)'); // 228+14 出结果（无透明厨房：(2200+1840+0+1500+680)/85=73 分三星）
  expect(J(g, 'csrStoreCert(1)').stars).toBe(3);
  const expire = J(g, 'csrStoreCert(1)').expireDay;
  const t2 = J(g, `csrV250Tick(${expire})`);
  expect(t2.events.join('')).toContain('认证到期了');
  expect(J(g, 'csrStoreCert(1)').state).toBe('expired');
  expect(J(g, 'csrStoreEffect(1)').active).toEqual([]);
  const cash0 = ev(g, 'GAME.state.money.cash');
  const renew = J(g, 'GAME.mut.csr.applyCert(1)');
  expect(renew).toEqual({ ok: true, storeId: 1, fee: 4000, renew: true, doneDay: expire + 14 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0 - 4000);
  // 现金不够申请：拒绝零副作用
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 100;');
  expect(J(g2, 'GAME.mut.csr.applyCert(1)').ok).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(100);
  expect(ev(g2, 'GAME.state.csr')).toBeUndefined();
});

test('持久化：状态整体克隆往返保得住，旧档无键/残缺字段自愈', () => {
  const g = newGame();
  ev(g, `GAME.mut.csr.startKitchen(1, 'glass');
         GAME.mut.csr.fundInject(50000);
         GAME.mut.csr.startCommunity(1, 'elder', 30000);
         GAME.mut.csr.applyCert(1);`);
  const saved = J(g, 'GAME.state.csr');
  expect(saved.kitchen['1'].glass.state).toBe('building');
  expect(saved.fund.balance).toBe(50000);
  expect(saved.community.length).toBe(1);
  expect(saved.certs['1'].state).toBe('reviewing');
  const g2 = newGame();
  ev(g2, `GAME.state.csr = ${JSON.stringify(saved)}; csrRestore();`);
  expect(J(g2, 'csrFund()').balance).toBe(50000);
  expect(J(g2, 'csrCommunityActive(1)').length).toBe(1);
  expect(J(g2, 'csrStoreCert(1)').state).toBe('reviewing');
  // 旧档没有这个键：照常读、开局样子
  const g3 = newGame();
  expect(ev(g3, 'csrRestore()')).toBe(false);
  expect(J(g3, 'csrOverview()').started).toBe(false);
  // 残缺字段：不存在的店/项目清掉，坏数钳回合法范围
  ev(g3, `GAME.state.csr = { kitchen: { '999': { glass: { state: 'done', cost: 100, builtDay: 200 } },
      '1': { '已下线': { state: 'done', cost: 100 }, glass: { state: 'done', cost: 18000 } } },
    fund: { balance: -5, monthlyPerHead: 9999, grants: [{ due: 100 }, null], startedDay: '坏了' },
    community: [{ storeId: 999, projectId: 'elder', budget: 30000, endDay: 300 },
                { storeId: 1, projectId: 'elder', budget: 30000, endDay: 300, state: '乱写' }],
    certs: { '999': { state: 'certified', stars: 5, expireDay: 500 },
             '1': { state: 'certified', stars: 2, expireDay: 500 },
             '2': { state: 'reviewing' } },
    arrears: -3, lastDay: '坏了' }; csrRestore();`);
  const d = J(g3, 'GAME.state.csr');
  expect(Object.keys(d.kitchen)).toEqual(['1']);
  expect(Object.keys(d.kitchen['1'])).toEqual(['glass']);
  expect(d.fund.balance).toBe(0);
  expect(d.fund.monthlyPerHead).toBe(200);
  expect(d.fund.grants).toEqual([]);
  expect(d.fund.startedDay).toBeNull();
  expect(d.community.length).toBe(1);
  expect(d.community[0].state).toBe('done');
  expect(d.certs).toEqual({});
  expect(d.arrears).toBe(0);
  ev(g3, `GAME.state.csr = '坏了'; csrRestore();`);
  expect(ev(g3, 'GAME.state.csr')).toBeUndefined();
});

test('界面：入口齐全，明示公司出钱，文案只写游戏世界的事、无禁用词', () => {
  const g = newGame();
  ev(g, `GAME.mut.csr.startKitchen(1, 'glass');
         GAME.mut.csr.fundInject(100000);
         GAME.mut.csr.fundSetMonthly(50);
         GAME.mut.csr.startCommunity(1, 'elder', 30000);
         GAME.mut.csr.applyCert(1);`);
  J(g, 'csrV250Tick(244)');
  const html = ev(g, 'csrHTML()');
  for (const s of ['公司做的好事', '花的都是公司的钱', '和老板以个人名义做的慈善分开算',
    '食品安全透明厨房', '明厨亮灶玻璃隔断', '后厨直播屏', '开放式出餐口', '所有店一起做',
    '员工关怀基金', '公司注资', '每月每人计提', '社区共建', '长者食堂助餐', '环卫工人爱心餐',
    '绿色门店认证', '申请绿色门店认证', '食安 5 星', '节能设备暂无记录',
    'data-csr-kitchen="2:glass"', 'data-csr-kitchen-batch="screen"',
    'data-csr-fund-inject="100000"', 'data-csr-fund-monthly="50"',
    'data-csr-community="2:elder:30000"', 'data-csr-cert="2"', 'min-height:44px']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  for (const w of ['ESG', 'AI', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因', '对标', '指标',
    '看板', '口径', '数据治理', '驾驶舱', '系统', '社会责任']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
});
