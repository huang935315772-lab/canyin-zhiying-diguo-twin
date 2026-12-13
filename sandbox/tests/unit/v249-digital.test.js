/* twin v2.49 · 数字化深化（sandbox/digital.js）。
 * 门店换新设备（逐店/整批真扣、工期、单一出口封顶、维护费、折旧）/
 * 账目汇聚四档（分级看清、整理费）/ 选址参谋（真扣、报告留档、暂无
 * 如实标、只给建议不自动开店）：默认开局零变化、只读不落键、旧档自愈。
 * 加载方式同 v247-data.test.js（createGame + vm 直载模块）；
 * 选址要读 PLAN_CITIES（expand.js 已在 harness 里）与商圈客流
 * （citystats.js 另载），账目细看借 databoard.js。 */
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
  load(g, 'citystats.js');
  load(g, 'databoard.js');
  load(g, 'digital.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粉面', area: 120, seats: 60, health: 88, revenue: 9000, profit: 900, rating: 4.6, mgr: '马俊杰', staff: 12 },
    { id: 2, name: '行无疆·广州2店', city: '广州', kind: '粉面', area: 240, seats: 100, health: 72, revenue: 7000, profit: 500, rating: 4.3, mgr: '罗美玲', staff: 18 },
    { id: 3, name: '行无疆·广州3店', city: '广州', kind: '快餐', area: 60, seats: 30, health: 55, revenue: 3000, profit: -200, rating: 3.9, mgr: '胡文斌', staff: 8 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', kind: '粉面', area: 120, seats: 55, health: 86, revenue: 6000, profit: 400, rating: 4.4, mgr: '朱晓燕', staff: 12 }
  ]; GAME.state.money.cash = 2000000;`);
  return g;
}
function journal(g, fromDay, days, revYuan, foodYuan, laborYuan) {
  ev(g, `for (var d = ${fromDay}; d < ${fromDay + days}; d++) {
    GAME.state.money.journalDaily[d] = { inC: ${revYuan * 100}, outC: ${(foodYuan + laborYuan) * 100}, byAcct: {
      rev_store: { inC: ${revYuan * 100}, outC: 0 },
      food: { inC: 0, outC: ${foodYuan * 100} },
      labor: { inC: 0, outC: ${laborYuan * 100} } } };
  }`);
}

test('开局零变化：只读与渲染都不落键、不动现金，tick 空转', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.state.money.cash');
  const ov = J(g, 'GAME.sel.digitalOverview()');
  expect(ov.started).toBe(false);
  expect(ov.equipBuilt).toBe(0);
  expect(ov.platform.level).toBe(0);
  expect(ov.platform.label).toBe('各店自己记账');
  expect(ov.dailyCost).toBe(0);
  expect(J(g, 'GAME.sel.digitalStoreEffect(1)')).toEqual(
    { storeId: 1, laborSavePct: 0, speedPct: 0, errorCutPct: 0, active: [], suspended: false });
  expect(J(g, 'digitalV249Tick(215)').changed).toBe(false);
  const html = ev(g, 'digitalHTML()');
  expect(html).toContain('门店换新设备');
  expect(html).toContain('选址参谋');
  expect(ev(g, 'GAME.state.digital')).toBeUndefined(); // 读不落键
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash0);
});

test('逐店装设备：真扣、工期、建成才有效果、重复装拦下', () => {
  const g = newGame();
  // 广州1店 120㎡ 基准价 ¥28,000；广州2店 240㎡ 封顶 1.8 倍 ¥50,400；广州3店 60㎡ 0.7 倍 ¥19,600
  expect(ev(g, `dgEquipCost(GAME.state.stores.list[0], 'kiosk')`)).toBe(28000);
  expect(ev(g, `dgEquipCost(GAME.state.stores.list[1], 'kiosk')`)).toBe(50400);
  expect(ev(g, `dgEquipCost(GAME.state.stores.list[2], 'kiosk')`)).toBe(19600);
  const r = J(g, `GAME.mut.digital.startEquip(1, 'kiosk')`);
  expect(r).toEqual({ ok: true, storeId: 1, equipId: 'kiosk', cost: 28000, doneDay: 221 }); // 第 214 天 + 7 天工期
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 28000);
  // 在装期间没效果、不能重复装
  expect(J(g, 'digitalStoreEffect(1)').laborSavePct).toBe(0);
  expect(J(g, `GAME.mut.digital.startEquip(1, 'kiosk')`).ok).toBe(false);
  expect(J(g, `GAME.mut.digital.startEquip(999, 'kiosk')`).ok).toBe(false);
  expect(J(g, `GAME.mut.digital.startEquip(1, '不存在')`).ok).toBe(false);
  // 工期未到 tick 不完工；到第 221 天完工，效果从单一出口读
  expect(J(g, 'digitalV249Tick(220)').events).toEqual([]);
  const t = J(g, 'digitalV249Tick(221)');
  expect(t.events.join('')).toContain('行无疆·广州1店的自助点餐机装好了');
  const eff = J(g, 'digitalStoreEffect(1)');
  expect(eff).toEqual({ storeId: 1, laborSavePct: 6, speedPct: 8, errorCutPct: 20, active: ['kiosk'], suspended: false });
  expect(J(g, `GAME.mut.digital.startEquip(1, 'kiosk')`).reason).toContain('已经装好');
  // 同一天重复 tick 不重复扣维护费
  const cash1 = ev(g, 'GAME.state.money.cash');
  expect(J(g, 'digitalV249Tick(221)').changed).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1);
});

test('三样全装效果封顶，维护费按日真扣，折旧只记账面不动现金', () => {
  const g = newGame();
  ev(g, `GAME.mut.digital.startEquip(1, 'kiosk');
         GAME.mut.digital.startEquip(1, 'kitchen');
         GAME.mut.digital.startEquip(1, 'schedule');`);
  // 造价 28000+65000+18000=111000 真扣
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 111000);
  J(g, 'digitalV249Tick(228)'); // 214+14，后厨也装好
  const eff = J(g, 'digitalStoreEffect(1)');
  // 原始叠加 6+5+8=19 / 8+18+4=30 / 20+30+10=60，封顶 18 / 25 / 60
  expect(eff.laborSavePct).toBe(18);
  expect(eff.speedPct).toBe(25);
  expect(eff.errorCutPct).toBe(60);
  expect(eff.active).toEqual(['kiosk', 'kitchen', 'schedule']);
  // 维护费：点餐机建成第 221 天、排班第 219 天、后厨第 228 天；
  // tick 到 228 共扣 45×7 + 35×9 + 110×0 = 315+315 = ¥630
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 111000 - 630);
  // 再过 10 天：维护 (45+110+35)×10=¥1,900；折旧只进账面
  const t = J(g, 'digitalV249Tick(238)');
  expect(t.due).toBe(1900);
  expect(t.paid).toBe(1900);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 111000 - 630 - 1900);
  const info = J(g, 'dgStoreEquip(1)');
  const kiosk = info.items.find(i => i.equipId === 'kiosk');
  // 点餐机用了 17 天（221→238），折旧 28000/(5×365)×17 ≈ ¥261，账面 ≈ ¥27,739
  expect(kiosk.accumDep).toBe(261);
  expect(kiosk.bookValue).toBe(28000 - 261);
  expect(kiosk.maintPerDay).toBe(45);
});

test('整批装：总价先算清，钱不够整批不动，已装的跳过', () => {
  const g = newGame();
  ev(g, `GAME.mut.digital.startEquip(1, 'schedule');`); // 广州1店先装排班 ¥18,000
  const r = J(g, `GAME.mut.digital.startEquipBatch('schedule')`);
  // 其余三家：广州2店 18000×1.8=32400，广州3店 18000×0.7=12600，深圳1店 18000，共 ¥63,000
  expect(r.ok).toBe(true);
  expect(r.count).toBe(3);
  expect(r.total).toBe(63000);
  expect(r.skipped).toEqual([{ storeId: 1, name: '行无疆·广州1店', why: '正在装' }]);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 18000 - 63000);
  // 钱不够：整批不动、一分不扣
  const g2 = newGame();
  ev(g2, 'GAME.state.money.cash = 50000;');
  const r2 = J(g2, `GAME.mut.digital.startEquipBatch('kitchen')`);
  expect(r2.ok).toBe(false);
  expect(r2.total).toBe(65000 + 117000 + 45500 + 65000); // 四家后厨造价
  expect(ev(g2, 'GAME.state.money.cash')).toBe(50000);
  expect(ev(g2, 'GAME.state.digital')).toBeUndefined();
  // 逐店钱不够同样不动
  expect(J(g2, `GAME.mut.digital.startEquip(2, 'kitchen')`).ok).toBe(false);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(50000);
});

test('维护费付不齐记欠费、设备停出力，补交后恢复', () => {
  const g = newGame();
  ev(g, `GAME.mut.digital.startEquip(1, 'kiosk');`);
  J(g, 'digitalV249Tick(221)'); // 装好
  ev(g, 'GAME.state.money.cash = 100;');
  const t = J(g, 'digitalV249Tick(231)'); // 10 天维护 ¥450，只付得起 ¥100
  expect(t.due).toBe(450);
  expect(t.paid).toBe(100);
  expect(t.arrears).toBe(350);
  expect(ev(g, 'GAME.state.money.cash')).toBe(0);
  const eff = J(g, 'digitalStoreEffect(1)');
  expect(eff.suspended).toBe(true);
  expect(eff.laborSavePct).toBe(0);
  expect(ev(g, 'digitalHTML()')).toContain('欠着 ¥350 维护费');
  // 没钱补交不动；有钱补清后恢复
  expect(J(g, 'GAME.mut.digital.payArrears()').ok).toBe(false);
  ev(g, 'GAME.state.money.cash = 10000;');
  expect(J(g, 'GAME.mut.digital.payArrears()')).toEqual({ ok: true, paid: 350, arrears: 0 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(10000 - 350);
  expect(J(g, 'digitalStoreEffect(1)').laborSavePct).toBe(6);
  expect(J(g, 'GAME.mut.digital.payArrears()').ok).toBe(false); // 没欠费了
});

test('账目汇聚四档：逐档真扣、工期、整理费，档位越高看得越细', () => {
  const g = newGame();
  journal(g, 200, 7, 20000, 7600, 6000);
  journal(g, 207, 1, 12000, 10000, 6000); // 最近一天营收跌、食材涨
  // 0 档只看总数
  let an = J(g, 'GAME.sel.digitalAnalysis()');
  expect(an.level).toBe(0);
  expect(an.totals.text).toContain('进了 ¥12,000');
  expect(an.accounts).toEqual([]);
  expect(an.note).toContain('只看得到总数');
  // 升 1 档 ¥120,000、14 天
  const up1 = J(g, 'GAME.mut.digital.upgradePlatform()');
  expect(up1).toEqual({ ok: true, toLevel: 1, cost: 120000, doneDay: 228 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 120000);
  expect(J(g, 'GAME.mut.digital.upgradePlatform()').ok).toBe(false); // 在路上不能再升
  expect(J(g, 'dgPlatform()').level).toBe(0); // 落定前还是旧档
  J(g, 'digitalV249Tick(228)');
  expect(J(g, 'dgPlatform()').label).toBe('总部每日汇总');
  an = J(g, 'dgAnalysis()');
  const rev = an.accounts.find(a => a.acct === 'rev_store');
  expect(rev.deltaPct).toBe(-40);
  expect(rev.text).toContain('跌了约 40%');
  const food = an.accounts.find(a => a.acct === 'food');
  expect(food.deltaPct).toBe(32);
  expect(an.accounts.find(a => a.acct === 'rent').text).toContain('暂无记录'); // 没记的科目不编数
  expect(an.stores).toEqual([]); // 1 档还不逐店
  // 整理费每天 ¥200：228→238 扣 ¥2,000
  const t = J(g, 'digitalV249Tick(238)');
  expect(t.due).toBe(2000);
  // 升 2 档 ¥300,000、21 天 → 逐店点名
  expect(J(g, 'GAME.mut.digital.upgradePlatform()').cost).toBe(300000);
  J(g, 'digitalV249Tick(259)');
  an = J(g, 'dgAnalysis()');
  expect(an.level).toBe(2);
  // 广州3店营收 3000，只有同城中间那家（7000）的 43%
  expect(an.stores.map(s => s.text).join('；')).toContain('行无疆·广州3店今日营收 ¥3,000');
  expect(an.stores.map(s => s.text).join('；')).toContain('43%');
  // 升 3 档 ¥650,000、30 天 → 带依据（借 databoard 异动说明）
  expect(J(g, 'GAME.mut.digital.upgradePlatform()').cost).toBe(650000);
  J(g, 'digitalV249Tick(289)');
  an = J(g, 'dgAnalysis()');
  expect(an.level).toBe(3);
  expect(an.reasons.join('；')).toContain('跌了约 40%');
  expect(an.reasons.join('；')).toContain('食材占营收');
  expect(J(g, 'GAME.mut.digital.upgradePlatform()').reason).toContain('最细一档');
  // 现金全程对账：整理费按档位分段（落定前旧档、落定后新档）
  // 2000000-120000-200×10(228-238)-300000-200×21(238-259 仍是 1 档)
  //   -650000-450×30(259-289 仍是 2 档)
  expect(ev(g, 'GAME.state.money.cash')).toBe(
    2000000 - 120000 - 200 * 10 - 300000 - 200 * 21 - 650000 - 450 * 30);
});

test('账目没记时如实标暂无，完整度现算不编数', () => {
  const g = newGame();
  const an = J(g, 'dgAnalysis()');
  expect(an.totals).toBeNull();
  expect(an.note).toContain('还没记下任何一天');
  expect(an.completeness.text).toContain('4 家店里 4 家报了今日营收');
  expect(an.completeness.journalDays).toBe(0);
  ev(g, 'GAME.state.stores.list = [];');
  expect(J(g, 'dgDataCompleteness()').text).toContain('还没有门店档案');
});

test('选址参谋：真扣、读真实商圈数给分、报告留档、只给建议', () => {
  const g = newGame();
  const plansBefore = ev(g, 'typeof PLANS !== "undefined" ? PLANS.length : -1');
  const r = J(g, `GAME.mut.digital.assessSite('广州', '天河员村', '粉面')`);
  expect(r.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(2000000 - 8000);
  const rep = r.report;
  // 天河商圈：客流 12.8 万、同行 214 家（citystats 真实基数）
  expect(rep.flow).toBe(128000);
  expect(rep.comp).toBe(214);
  expect(rep.rentMonthly).toBe(120 * 120); // 120㎡ × ¥120/㎡
  expect(rep.partial).toBe(false);
  // 分数手算：客流 100×35 + 同行 (100-214×0.35=25)×25 + 租金
  // (自家广州均营收 (9000+7000+3000)/3≈6333，月租占 14400/190000≈7.6%，
  //  110-0.0758×400≈80)×20 + 自家 3 家店 55×20 → (3500+625+1600+1100)/100=68
  expect(rep.score).toBe(68);
  expect(rep.grade).toBe('可以谈');
  expect(rep.parts.find(p => p.key === 'flow').text).toContain('12.8 万人');
  expect(rep.risks.join('')).toContain('同行太多');
  expect(rep.advice).toContain('去扩张那边自己立项');
  // 报告留档、不自动开店
  expect(J(g, 'GAME.sel.digitalSiteReports()').length).toBe(1);
  expect(ev(g, 'PLANS.length')).toBe(plansBefore);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(4);
  // 与扩张衔接只递信息
  const ho = J(g, `GAME.mut.digital.siteHandoff('${rep.id}')`);
  expect(ho.ok).toBe(true);
  expect(ho.city).toBe('广州');
  expect(ho.area).toBe('天河员村');
  expect(ho.note).toContain('去扩张那边立项');
  expect(ev(g, 'PLANS.length')).toBe(plansBefore);
  expect(J(g, `GAME.mut.digital.siteHandoff('没有')`).ok).toBe(false);
});

test('选址参谋：查不到的商圈标暂无、分数只算查得到的；位置与现金先验', () => {
  const g = newGame();
  // 深圳海岸城：客流/同行暂无（citystats 留空，不编数）
  const r = J(g, `GAME.mut.digital.assessSite('深圳', '海岸城')`);
  expect(r.ok).toBe(true);
  expect(r.report.flow).toBeNull();
  expect(r.report.comp).toBeNull();
  expect(r.report.partial).toBe(true);
  expect(r.report.parts.find(p => p.key === 'flow').text).toContain('暂无');
  expect(r.report.parts.find(p => p.key === 'comp').score).toBeNull();
  // 只算租金与自家店：自家深圳均营收 6000，月租占 14400/180000=8%，
  // 租金分 110-32=78；自家 1 家店 75 分 → (78×20+75×20)/40=77（76.5 四舍五入）
  expect(r.report.score).toBe(77);
  expect(r.report.risks.join('')).toContain('暂无');
  // 位置不对不扣钱
  const cash1 = ev(g, 'GAME.state.money.cash');
  expect(J(g, `GAME.mut.digital.assessSite('广州', '不存在的商圈')`).ok).toBe(false);
  expect(J(g, `GAME.mut.digital.assessSite('火星', '某地')`).ok).toBe(false);
  expect(J(g, `GAME.mut.digital.assessSite('', '')`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(cash1);
  // 现金不够不扣、不留报告
  ev(g, 'GAME.state.money.cash = 100;');
  expect(J(g, `GAME.mut.digital.assessSite('广州', '海珠客村')`).ok).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(J(g, 'dgSiteReports()').length).toBe(1);
});

test('持久化：状态整体克隆往返保得住，旧档无键/残缺字段自愈', () => {
  const g = newGame();
  ev(g, `GAME.mut.digital.startEquip(1, 'kiosk');
         GAME.mut.digital.upgradePlatform();
         GAME.mut.digital.assessSite('广州', '海珠客村');`);
  const saved = J(g, 'GAME.state.digital'); // 模拟存档整体克隆
  expect(saved.equip['1'].kiosk.state).toBe('building');
  expect(saved.platform.buildingTo).toBe(1);
  expect(saved.siteReports.length).toBe(1);
  // 读档到新局（save.js 白名单一行 + digitalRestore 的等效动作）
  const g2 = newGame();
  ev(g2, `GAME.state.digital = ${JSON.stringify(saved)}; digitalRestore();`);
  expect(J(g2, 'dgPlatform()').building.toLevel).toBe(1);
  expect(J(g2, 'dgSiteReports()')[0].area).toBe('海珠客村');
  expect(J(g2, 'dgStoreEquip(1)').items[0].state).toBe('building');
  // 旧档没有这个键：照常读、开局样子
  const g3 = newGame();
  expect(ev(g3, 'digitalRestore()')).toBe(false);
  expect(J(g3, 'dgOverview()').started).toBe(false);
  // 残缺字段：不存在的店/设备清掉，档位钳回合法范围，坏报告清掉
  ev(g3, `GAME.state.digital = { equip: { '999': { kiosk: { state: 'done', cost: 100, builtDay: 200 } },
      '1': { '已下线': { state: 'done', cost: 100 }, kiosk: { state: 'done', cost: 28000, builtDay: 210, accumDep: -5 } } },
    platform: { level: 99, buildingTo: 1, doneDay: null }, siteReports: [{ city: '广州' }, null],
    arrears: -3, lastDay: '坏了' }; digitalRestore();`);
  const d = J(g3, 'GAME.state.digital');
  expect(Object.keys(d.equip)).toEqual(['1']);
  expect(Object.keys(d.equip['1'])).toEqual(['kiosk']);
  expect(d.equip['1'].kiosk.accumDep).toBe(0);
  expect(d.platform.level).toBe(3);
  expect(d.platform.buildingTo).toBeNull();
  expect(d.siteReports).toEqual([]);
  expect(d.arrears).toBe(0);
  ev(g3, `GAME.state.digital = '坏了'; digitalRestore();`);
  expect(ev(g3, 'GAME.state.digital')).toBeUndefined();
});

test('界面：入口齐全，文案只写游戏世界的事、无禁用词', () => {
  const g = newGame();
  journal(g, 200, 7, 20000, 7600, 6000);
  journal(g, 207, 1, 12000, 10000, 6000);
  ev(g, `GAME.mut.digital.startEquip(1, 'kiosk');
         GAME.mut.digital.assessSite('广州', '天河员村');`);
  J(g, 'digitalV249Tick(221)');
  const html = ev(g, 'digitalHTML()');
  for (const s of ['门店换新设备', '自助点餐机', '智能后厨', '智能排班', '所有店一起装',
    '全公司账目汇到一处', '各店自己记账', '走到「总部每日汇总」',
    '选址参谋', '请参谋去看看', '拿这份报告去扩张立项', '天河员村',
    'data-dg-equip="2:kiosk"', 'data-dg-batch="kitchen"', 'data-dg-platform="1"',
    'data-dg-site="1"', 'data-dg-handoff="site-1"', 'id="dgSiteCity"', 'min-height:44px',
    '少用人手约 6%', '账面还值']) {
    expect(html, '缺入口：' + s).toContain(s);
  }
  for (const w of ['AI', '数据中台', '中台', '数字化', '算法', '模型', '状态机', '决策引擎',
    '指挥中心', '工作台皮肤', '权重', '系数', '模拟', 'Agent', '归因', '对标', '指标',
    '看板', '口径', '数据治理', '驾驶舱', '系统']) {
    expect(html, '禁词：' + w).not.toContain(w);
  }
});
