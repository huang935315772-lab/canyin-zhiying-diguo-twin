/* twin v3.23 · 临期食材合规去化与报损（expiry-ops.js）：
 * 批次读总部共享池真实库存派生（现有量 − 日耗×保质天数，不造
 * 平行库存账），老板亲手三选一：特价去化（真扣折价成本、来客
 * 只经既有入口一处封顶传导）/ 员工餐试吃（小额成本、满意度
 * 小幅）/ 合规报损销毁（真扣报损额只进食材损耗一处）；过期
 * 批次只能报损；开局零变化、单一出口防双计、封顶、冷却防刷、
 * 拒绝零副作用、坏档清洗、旧档兼容。 */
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
function fresh(cashAmt = 900000) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  load(g, 'expiry-ops.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', area: 200, health: 90, rating: 4.6,
      revenue: 8000, revTotal: 1000000, status: '营业中' },
    { id: 2, name: '行无疆·客村店', city: '广州', area: 250, health: 80, rating: 4.2,
      revenue: 4000, revTotal: 500000, status: '营业中' }
  ];
  GAME.state.inventory.items = [
    ['五花肉（冷鲜）', '1,240 斤', '186 斤', 6.7, '正常'],
    ['鸡蛋', '3,860 枚', '920 枚', 4.2, '正常'],
    ['青菜（时令）', '390 斤', '260 斤', 1.5, '告急'],
    ['冻品虾仁', '160 斤', '34 斤', 4.7, '正常']
  ];
  GAME.state.money.cash = ${cashAmt};
  GAME.state.money.journal = [];`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n};`); }
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    inv: GAME.state.inventory.items,
    expiryops: (GAME.state.cross && GAME.state.cross.expiryops) || null })`);
}
const porkId = g => J(g, 'expiryOpsView()').batches[0].id;

test('开局零变化：看临期卡不落键不动账不动货，批次按真实库存手算一致', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'expiryOpsView()');
  expect(v.engaged).toBe(false);
  // 只有五花肉临期：现有 1,240 斤 − 日耗 186×保质 3 天 = 682 斤，
  // 货值 682×¥17.5 = ¥11,935；鸡蛋/青菜/虾仁保质期内都卖得完
  expect(v.batches.length).toBe(1);
  const b = v.batches[0];
  expect(b.inv).toBe('五花肉（冷鲜）');
  expect(b.qty).toBe(682);
  expect(b.value).toBe(11935);
  expect(b.expired).toBe(false);
  expect(b.deadlineTxt).toBe(ev(g, `fmtDate(${b.deadlineDay})`));
  const q = J(g, `expiryOpsQuote('${b.id}', 'special')`);
  expect(q.cost).toBe(5371); // 折价成本：11,935×45% = 5,370.75 取整
  expect(q.bonus).toBe(0.04); // 来客增量封顶 4%
  expect(q.hostStoreName).toBe('行无疆·广州1店'); // 营收最高的营业门店接特价菜
  expect(J(g, `expiryOpsQuote('${b.id}', 'staff')`).cost).toBe(1532); // 11,935×12%+100
  expect(J(g, `expiryOpsQuote('${b.id}', 'scrap')`).cost).toBe(11935);
  const html = ev(g, 'expiryOpsHTML()');
  expect(html).toContain('临期食材');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('data-exo="special|');
  expect(J(g, 'expiryOpsTick()')).toEqual({ expiredWarned: 0, specialsActive: 0 });
  expect(ev(g, 'expiryOpsTrafficBonus(1)')).toBe(0);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.expiryops')).toBeUndefined();
});

test('特价去化：真扣折价成本、仓里真扣货、来客增量单一出口封顶且只在卖的那两天', () => {
  const g = fresh();
  const id = porkId(g);
  const cash0 = cash(g);
  const r = J(g, `expiryOpsDispose('${id}', 'special', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(5371);
  expect(cash(g)).toBe(cash0 - 5371); // 只扣折价成本一笔，不另记营收
  // 仓里 1,240 − 682 = 558 斤，可供天数 558/186 = 3.0 天
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('558 斤');
  expect(ev(g, 'GAME.state.inventory.items[0][3]')).toBe(3);
  const today = ev(g, 'gDay');
  expect(ev(g, `expiryOpsTrafficBonus(1, ${today})`)).toBe(0.04);
  expect(ev(g, `expiryOpsTrafficBonus(1, ${today + 1})`)).toBe(0.04);
  expect(ev(g, `expiryOpsTrafficBonus(1, ${today + 2})`)).toBe(0); // 卖完就没了
  expect(ev(g, `expiryOpsTrafficBonus(2, ${today})`)).toBe(0); // 只在卖特价菜那家店
  expect(ev(g, 'expiryOpsTrafficBonus(null)')).toBe(0);
  // 同一批已处置，本周期不再摆，重复处置拒绝零副作用
  expect(J(g, 'expiryOpsView()').batches.length).toBe(0);
  const before = snap(g);
  expect(J(g, `expiryOpsDispose('${id}', 'scrap', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  const v = J(g, 'expiryOpsView()');
  expect(v.stats.special).toBe(1);
  expect(v.stats.valueSaved).toBe(11935);
  expect(v.log[0].text).toContain('当日特价菜');
});

test('员工餐/试吃：小额成本真扣、满意度小幅往上、隔天冷却防刷心气', () => {
  const g = fresh();
  ev(g, `GAME.state.sim2 = { emp3: { staff: { 1: [
    { role: 'manager', satisfaction: 80 },
    { role: 'crew', satisfaction: 70 },
    { role: 'crew', satisfaction: 97 }
  ] } } };`);
  // 再压一批青菜临期：900 − 260×2 = 380 斤，货值 380×¥4.5 = ¥1,710
  ev(g, "GAME.state.inventory.items[2] = ['青菜（时令）', '900 斤', '260 斤', 3.5, '正常'];");
  const v = J(g, 'expiryOpsView()');
  expect(v.batches.length).toBe(2);
  const veg = v.batches.find(b => b.inv === '青菜（时令）');
  expect(veg.qty).toBe(380);
  expect(veg.value).toBe(1710);
  const cash0 = cash(g);
  const r = J(g, `expiryOpsDispose('${veg.id}', 'staff', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(305); // 1,710×12% + 100 = 305.2 取整
  expect(cash(g)).toBe(cash0 - 305);
  expect(ev(g, 'GAME.state.inventory.items[2][1]')).toBe('520 斤');
  // 店员满意度 +1 封顶 98，店长不在此重复算
  expect(J(g, 'GAME.state.sim2.emp3.staff[1].map(e => e.satisfaction)')).toEqual([80, 71, 98]);
  // 同店员工餐冷却内，另一批也不能再办，拒绝零副作用
  const before = snap(g);
  const again = J(g, `expiryOpsDispose('${porkId(g)}', 'staff', {})`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('刚吃过员工餐');
  expect(snap(g)).toEqual(before);
  // 鸡蛋压仓一批（保质 14 天、周期长，不会先过期）：20,000 − 920×14 枚临期
  ev(g, "GAME.state.inventory.items[1] = ['鸡蛋', '20,000 枚', '920 枚', 21.7, '正常'];");
  adv(g, 2); // 员工餐冷却过后可以再办
  const egg = J(g, 'expiryOpsView()').batches.find(b => b.inv === '鸡蛋');
  expect(J(g, `expiryOpsQuote('${egg.id}', 'staff')`).can).toBe(true);
});

test('合规报损销毁：整批货值真扣一笔、仓里清掉、只进食材损耗统计', () => {
  const g = fresh();
  const cash0 = cash(g);
  const r = J(g, `expiryOpsDispose('${porkId(g)}', 'scrap', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(11935);
  expect(cash(g)).toBe(cash0 - 11935);
  expect(ev(g, 'GAME.state.inventory.items[0][1]')).toBe('558 斤');
  const v = J(g, 'expiryOpsView()');
  expect(v.stats.scrap).toBe(1);
  expect(v.stats.valueScrapped).toBe(11935);
  expect(v.stats.valueSaved).toBe(0);
  expect(v.log[0].text).toContain('封存、称重、拍照、清运');
  expect(ev(g, 'expiryOpsTrafficBonus(1)')).toBe(0); // 报损不招客
});

test('过期批次只能报损：特价与员工餐封死拒绝零副作用，报损照常办', () => {
  const g = fresh();
  // 先处置一批青菜开始管这摊事（期限从此算，不追溯）
  ev(g, "GAME.state.inventory.items[2] = ['青菜（时令）', '900 斤', '260 斤', 3.5, '正常'];");
  const veg = J(g, 'expiryOpsView()').batches.find(b => b.inv === '青菜（时令）');
  expect(J(g, `expiryOpsDispose('${veg.id}', 'scrap', {})`).ok).toBe(true);
  const pork = J(g, 'expiryOpsView()').batches.find(b => b.inv === '五花肉（冷鲜）');
  adv(g, pork.deadlineDay - ev(g, 'gDay') + 1); // 过了五花肉处置期限
  const v = J(g, 'expiryOpsView()');
  const expired = v.batches.find(b => b.inv === '五花肉（冷鲜）');
  expect(expired.id).toBe(pork.id); // 还是最老那批，不换新批冒充
  expect(expired.expired).toBe(true);
  expect(v.expiredCount).toBe(1);
  // 日界提醒一次，重复调不重复提醒
  expect(J(g, 'expiryOpsTick()').expiredWarned).toBe(1);
  expect(J(g, 'expiryOpsTick()').expiredWarned).toBe(0);
  const html = ev(g, 'expiryOpsHTML()');
  expect(html).toContain('✕ 已过期 · 只能报损');
  expect(html).toContain('disabled');
  const before = snap(g);
  for (const mode of ['special', 'staff']) {
    const r = J(g, `expiryOpsDispose('${expired.id}', '${mode}', {})`);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('expired');
    expect(r.msg).toContain('只能合规报损销毁');
  }
  expect(snap(g)).toEqual(before); // 一分不动、货一斤不少
  const cash0 = cash(g);
  const r = J(g, `expiryOpsDispose('${expired.id}', 'scrap', {})`);
  expect(r.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - 11935);
  expect(J(g, 'expiryOpsView()').expiredCount).toBe(0);
});

test('封顶：单批货值封顶 ¥30,000，超出的留到下一批，不一次清仓', () => {
  const g = fresh();
  // 虾仁压仓：5,000 − 34×90 = 1,940 斤临期，货值远超封顶
  ev(g, "GAME.state.inventory.items[3] = ['冻品虾仁', '5,000 斤', '34 斤', 147.1, '正常'];");
  const b = J(g, 'expiryOpsView()').batches.find(x => x.inv === '冻品虾仁');
  expect(b.capped).toBe(true);
  expect(b.value).toBeLessThanOrEqual(30000);
  expect(b.qty).toBeCloseTo(1153.8, 1); // 30,000/26 向下取到 0.1 斤
  const r = J(g, `expiryOpsDispose('${b.id}', 'scrap', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(b.value);
  // 仓里还剩 5,000 − 1,153.8 = 3,846.2 斤，本周期不再摆、下一批再办
  expect(ev(g, 'GAME.state.inventory.items[3][1]')).toBe('3,846.2 斤');
  expect(J(g, 'expiryOpsView()').batches.find(x => x.inv === '冻品虾仁')).toBeUndefined();
});

test('特价冷却防刷：同店三天内不能连上特价菜，拒绝零副作用', () => {
  const g = fresh();
  ev(g, "GAME.state.inventory.items[2] = ['青菜（时令）', '900 斤', '260 斤', 3.5, '正常'];");
  const veg = J(g, 'expiryOpsView()').batches.find(b => b.inv === '青菜（时令）');
  expect(J(g, `expiryOpsDispose('${veg.id}', 'special', {})`).ok).toBe(true);
  const before = snap(g);
  const again = J(g, `expiryOpsDispose('${porkId(g)}', 'special', {})`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('刚办过特价去化');
  expect(snap(g)).toEqual(before);
  ev(g, "GAME.state.inventory.items[1] = ['鸡蛋', '20,000 枚', '920 枚', 21.7, '正常'];");
  adv(g, 3); // 特价冷却过后可以再上（鸡蛋批次周期长、未过期）
  const egg = J(g, 'expiryOpsView()').batches.find(b => b.inv === '鸡蛋');
  expect(J(g, `expiryOpsQuote('${egg.id}', 'special')`).can).toBe(true);
});

test('现金不够与大额门被拦：一分不动、不落键、货一斤不少；创始人确认后放行真扣', () => {
  const g = fresh(1000);
  const before = snap(g);
  const r = J(g, `expiryOpsDispose('${porkId(g)}', 'scrap', {})`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.expiryops')).toBeUndefined();

  const g2 = fresh();
  ev(g2, `governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed ? null
      : { needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
  };`);
  const before2 = snap(g2);
  const blocked = J(g2, `expiryOpsDispose('${porkId(g2)}', 'scrap', {})`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(snap(g2)).toEqual(before2);
  const ok = J(g2, `expiryOpsDispose('${porkId(g2)}', 'scrap', { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(cash(g2)).toBe(900000 - 11935);
});

test('没有营业门店：特价与员工餐办不了，报损照常；坏批次与坏处置法拒绝零副作用', () => {
  const g = fresh();
  ev(g, "GAME.state.stores.list.forEach(s => { s.status = '已关店'; });");
  const id = porkId(g);
  const before = snap(g);
  expect(J(g, `expiryOpsDispose('${id}', 'special', {})`).ok).toBe(false);
  expect(J(g, `expiryOpsDispose('${id}', 'staff', {})`).ok).toBe(false);
  expect(J(g, "expiryOpsDispose('__proto__', 'scrap', {})").ok).toBe(false);
  expect(J(g, `expiryOpsDispose('${id}', '偷偷用掉', {})`).ok).toBe(false);
  expect(J(g, "expiryOpsDispose('五花肉（冷鲜）@999', 'scrap', {})").ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(J(g, `expiryOpsDispose('${id}', 'scrap', {})`).ok).toBe(true);
});

test('坏档清洗与旧档兼容：原型键/天文数/假批次/假特价收回界内', () => {
  const g = fresh();
  ev(g, `expiryOpsRestore(JSON.parse('{"v":9,"seq":1e9,"engagedDay":214,"handled":{' +
    '"__proto__":{"mode":"scrap"},' +
    '"五花肉（冷鲜）@71":{"mode":"scrap","day":214,"qty":1e12,"value":1e12,"cost":1e12},' +
    '"假食材@1":{"mode":"scrap"},"鸡蛋@2":{"mode":"偷偷用掉"}},' +
    '"specials":[{"storeId":"__proto__","bonus":9},{"storeId":"1","inv":"五花肉（冷鲜）","fromDay":214,"untilDay":999999,"bonus":9}],' +
    '"lastSpecial":{"__proto__":1,"1":214},"stats":{"valueScrapped":1e12},"log":"坏"}'));`);
  const st = J(g, 'GAME.state.cross.expiryops');
  expect(Object.keys(st.handled)).toEqual(['五花肉（冷鲜）@71']);
  expect(st.handled['五花肉（冷鲜）@71'].value).toBe(30000); // 天文数钳回单批封顶
  expect(st.specials.length).toBe(1);
  expect(st.specials[0].bonus).toBe(0.04); // 来客增量钳回单批上限
  expect(st.specials[0].untilDay).toBeLessThanOrEqual(221);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  ev(g, 'expiryOpsRestore(undefined)'); // 旧档没有这一格
  expect(ev(g, 'GAME.state.cross.expiryops')).toBeUndefined();
  expect(J(g, 'expiryOpsView()').engaged).toBe(false);
  expect(ev(g, 'expiryOpsHTML()')).toContain('临期食材');
});

test('文案只写游戏世界的事：临期卡摆清斤数货值期限，不出现实现说法与裸天数', () => {
  const g = fresh();
  const id = porkId(g);
  expect(J(g, `expiryOpsDispose('${id}', 'special', {})`).ok).toBe(true);
  ev(g, "GAME.state.inventory.items[2] = ['青菜（时令）', '900 斤', '260 斤', 3.5, '正常'];");
  const html = ev(g, 'expiryOpsHTML()');
  for (const bad of ['引擎', '模型', '状态机', 'LLM', '中台', '工作台皮肤', '模型口径', 'AI']) {
    expect(html).not.toContain(bad);
  }
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toContain('青菜（时令）');
  expect(html).toContain('货值 ¥1,710');
  expect(html).toContain('当日特价菜');
  expect(html).toContain('aria-pressed="false"');
  expect(html).toContain('data-exo=');
});
