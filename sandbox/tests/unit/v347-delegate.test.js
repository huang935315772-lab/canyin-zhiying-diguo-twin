/* twin v3.47 · 委托经营分工管店（delegate-ops.js）：门店
 * 分亲自管（重点店至多五家）/委托店长/委托区域经理与
 * 总部团队（默认档）三档；店长能力风格读门店现账对总
 * 部名册、区域经理在岗读区域事业部账、总部办事快慢
 * 读既有那一截，账缺明说暂缺不编人；定档真扣交接
 * 费、同一家店十四天只改一次、一键其余店委托区域，
 * 拒绝零副作用不落键；后果只经 delegate347Factor 一
 * 处补差额，与打包台等七截合算守多百分之二、与宏观
 * 合算至多多一成，自身截亲自管至多多零点八个百分
 * 点、委托店长地板负零点三个百分点、委托区域地板为
 * 零，没定过档恒一开局零变化；delegate347 懒种子、
 * 读档强制覆盖防串档、坏数据清洗（假店/非法档/未来
 * 日子/超上限截断）。 */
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
function fresh(cashAmt = 500000, withRegion = true) {
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj→life
  if (withRegion) load(g, 'org-region-ops.js'); // 区域经理在岗读它
  load(g, 'delegate-ops.js');
  ev(g, 'seedTalent(); seedAppr(); seedCross();');
  /* 八家店：广州/上海/北京/深圳/杭州/成都/广州2/北京2。
   * 店长：强（90分激进）、中（70分稳健）、弱（45分）、
   * 不在名册、空着各有样本。区域经理名册三人，华南/
   * 华东/华北有人带，西南（成都）待任命。 */
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', kind: '粤菜', status: '营业中', mgr: '强店长', revenue: 9000 },
    { id: 2, name: '行无疆·上海1店', city: '上海', kind: '粤菜', status: '营业中', mgr: '中店长', revenue: 8000 },
    { id: 3, name: '行无疆·北京1店', city: '北京', kind: '粤菜', status: '营业中', mgr: '弱店长', revenue: 7000 },
    { id: 4, name: '行无疆·深圳1店', city: '深圳', kind: '茶饮', status: '营业中', mgr: '册外店长', revenue: 6000 },
    { id: 5, name: '行无疆·杭州1店', city: '杭州', kind: '烘焙', status: '营业中', mgr: '', revenue: 5000 },
    { id: 6, name: '行无疆·成都1店', city: '成都', kind: '火锅', status: '营业中', mgr: '中店长', revenue: 8500 },
    { id: 7, name: '行无疆·广州2店', city: '广州', kind: '粤菜', status: '营业中', mgr: '强店长', revenue: 7500 },
    { id: 8, name: '行无疆·北京2店', city: '北京', kind: '粤菜', status: '营业中', mgr: '中店长', revenue: 6500 }
  ];
  EMP.push(
    { id: 9001, name: '强店长', dept: 'ops', slot: '店长', ability: 90, perf: 92, style: 'aggressive', status: '在职' },
    { id: 9002, name: '中店长', dept: 'ops', slot: '店长', ability: 70, perf: 72, style: 'steady', status: '在职' },
    { id: 9003, name: '弱店长', dept: 'ops', slot: '店长', ability: 45, perf: 50, status: '在职' }
  );
  GAME.state.money.cash = ${cashAmt};`);
  return g;
}
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  delegate347: (GAME.state.cross && GAME.state.cross.delegate347) || null })`);
const view = g => J(g, 'delegate347View()');

test('开局零变化只看不落键：八家先按默认档摆、来客恒一、一分不动', () => {
  const g = fresh(265700);
  const before = snap(g);
  const v = view(g);
  expect(v.engaged).toBe(false);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.storeTotal).toBe(8);
  expect(v.counts).toEqual({ self: 0, manager: 0, region: 8, unset: 8 });
  expect(v.selfNames).toEqual([]);
  const gz = v.rows.find(r => r.storeId === 1);
  expect(gz.engaged).toBe(false);
  expect(gz.band.label).toBe('○ 还没分工');
  expect(gz.manager.ability).toBe(90); // 店长读数读现账对名册
  expect(gz.manager.styleLabel).toBe('激进');
  expect(gz.region.onDuty).toBe(true); // 华南区域经理在岗
  expect(gz.delta).toBe(0); // 没亲手定档恒零
  const cd = v.rows.find(r => r.storeId === 6);
  expect(cd.region.onDuty).toBe(false); // 西南待任命，明说
  expect(cd.region.note).toContain('还没有区域经理');
  for (const id of [1, 2, 3, 4, 5, 6, 7, 8]) {
    expect(ev(g, `delegate347Factor(${id})`)).toBe(1);
    expect(ev(g, `delegate347Delta(${id})`)).toBe(0);
  }
  expect(J(g, 'delegate347Kpis()').length).toBe(4);
  const html = ev(g, 'delegate347CardHTML()');
  expect(html).toContain('委托经营 · 分工管店');
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.delegate347')).toBeUndefined();
});

test('界面：三档家数与预计影响齐全、按钮够大、文案只写游戏世界', () => {
  const g = fresh();
  J(g, `delegate347Set(1, 'self')`);
  const html = ev(g, 'delegate347CardHTML()');
  for (const s of ['三档怎么分', '每家店谁管', '亲手定档',
    '亲自管 1/5 家重点店', '行无疆·广州1店', '约多 0.8% 的客人',
    '委托店长 0 家', '委托区域经理与总部团队 7 家',
    '还没亲手分工，经营照旧', '定这一档 · 交接花 ¥1,500',
    '其余店一键委托区域经理与总部团队 · 每家 ¥800',
    'delegate347-card', 'delegate347-btn',
    'data-delegate347-set', 'data-delegate347-bulk']) {
    expect(html).toContain(s);
  }
  expect((html.match(/min-height:44px/g) || []).length).toBeGreaterThanOrEqual(4);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  for (const bad of ['模型', '系数', '引擎', '状态机', 'LLM', '口径', '工作台皮肤',
    '单一出口', '差额认领', '懒种子', '残差', '指纹', '封顶', '架构']) {
    expect(html).not.toContain(bad);
  }
});

test('定亲自管：真扣交接费多零点八个百分点、重复与间隔内拒绝、十四天后可改', () => {
  const g = fresh();
  const r = J(g, `delegate347Set(1, 'self')`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1500);
  expect(r.delta).toBe(0.008);
  expect(cash(g)).toBe(500000 - 1500);
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.008);
  expect(ev(g, 'delegate347Factor(2)')).toBe(1); // 别家照旧
  const v = view(g);
  expect(v.engaged).toBe(true);
  expect(v.counts.self).toBe(1);
  expect(v.selfNames).toEqual(['行无疆·广州1店']);
  expect(v.log[0].text).toContain('亲自管');
  expect(v.log[0].text).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  const after = snap(g);
  const rSame = J(g, `delegate347Set(1, 'self')`);
  expect(rSame.ok).toBe(false);
  expect(rSame.reason).toBe('state');
  const rCool = J(g, `delegate347Set(1, 'manager')`);
  expect(rCool.ok).toBe(false);
  expect(rCool.reason).toBe('cooldown');
  expect(rCool.msg).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
  expect(snap(g)).toEqual(after); // 拒绝零副作用
  adv(g, 13);
  expect(J(g, `delegate347Set(1, 'manager')`).reason).toBe('cooldown');
  adv(g, 1); // 满十四天
  const r2 = J(g, `delegate347Set(1, 'manager')`);
  expect(r2.ok).toBe(true);
  expect(cash(g)).toBe(500000 - 3000);
  expect(ev(g, 'delegate347Delta(1)')).toBe(0.006); // 强店长接手
});

test('重点店上限五家：第六家拒绝零副作用，委托出去一家后可再挑', () => {
  const g = fresh();
  for (const id of [1, 2, 3, 4, 5]) {
    expect(J(g, `delegate347Set(${id}, 'self')`).ok).toBe(true);
  }
  expect(view(g).counts.self).toBe(5);
  const after = snap(g);
  const r = J(g, `delegate347Set(6, 'self')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cap');
  expect(r.msg).toContain('盯不过来');
  expect(snap(g)).toEqual(after);
  adv(g, 14);
  expect(J(g, `delegate347Set(5, 'region')`).ok).toBe(true); // 杭州店委托出去
  expect(J(g, `delegate347Set(6, 'self')`).ok).toBe(true);
  expect(view(g).counts.self).toBe(5);
});

test('委托店长按本事正负：强多、弱少不拖垮、本事暂缺恒零、店长空着拒绝', () => {
  const g = fresh();
  expect(J(g, `delegate347Set(1, 'manager')`).delta).toBe(0.006); // 90分激进，压到上限
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.006);
  expect(J(g, `delegate347Set(2, 'manager')`).delta).toBe(0.0025); // 70分稳健
  const weak = J(g, `delegate347Set(3, 'manager')`);
  expect(weak.delta).toBe(-0.002); // 45分少一截，地板负零点三个百分点
  expect(ev(g, 'delegate347Factor(3)')).toBe(0.998);
  const row3 = view(g).rows.find(r => r.storeId === 3);
  expect(row3.band.label).toBe('▲ 黄·店长弱');
  expect(row3.note).toContain('约少 0.2% 的客人');
  const off = J(g, `delegate347Set(4, 'manager')`); // 店长不在名册
  expect(off.ok).toBe(true);
  expect(off.delta).toBe(0); // 本事暂缺不编、恒零
  expect(view(g).rows.find(r => r.storeId === 4).note).toContain('本事还看不清');
  const after = snap(g);
  const vacant = J(g, `delegate347Set(5, 'manager')`); // 店长空着
  expect(vacant.ok).toBe(false);
  expect(vacant.reason).toBe('state');
  expect(vacant.msg).toContain('店长还空着');
  expect(snap(g)).toEqual(after);
});

test('委托区域与总部：区域经理在岗平稳多、没人带不挨罚、总部办事快慢跟着沾光', () => {
  const g = fresh();
  expect(J(g, `delegate347Set(1, 'region')`).delta).toBe(0.003); // 华南在岗、总部如常
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.003);
  const cd = J(g, `delegate347Set(6, 'region')`); // 西南没人带
  expect(cd.delta).toBe(0); // 地板为零，委托不挨罚
  expect(ev(g, 'delegate347Factor(6)')).toBe(1);
  expect(view(g).rows.find(r => r.storeId === 6).band.label).toBe('■ 红·没人带');
  ev(g, 'orgReportSpeedFactor = () => 1.03;'); // 总部办事利索
  expect(ev(g, 'delegate347Delta(1)')).toBe(0.004); // 压到这一档上限
  expect(ev(g, 'delegate347Delta(6)')).toBe(0.001); // 没人带也沾总部的光
  ev(g, 'orgReportSpeedFactor = () => 0.97;'); // 总部办事有点拖
  expect(ev(g, 'delegate347Delta(1)')).toBe(0.002);
  expect(ev(g, 'delegate347Delta(6)')).toBe(0); // 仍不挨罚
});

test('一键其余店委托区域：重点店不动、真扣批量交接费、再点拒绝', () => {
  const g = fresh();
  J(g, `delegate347Set(1, 'self')`);
  J(g, `delegate347Set(2, 'manager')`);
  const r = J(g, 'delegate347BulkRegion({})');
  expect(r.ok).toBe(true);
  expect(r.changed).toBe(6); // 其余六家没分工的转过去
  expect(r.keptSelf).toBe(1);
  expect(r.skippedCooldown).toBe(1); // 上海店刚定店长档，还在间隔里先跳过
  expect(r.cost).toBe(4800); // 每家八百
  expect(cash(g)).toBe(500000 - 1500 - 1500 - 4800);
  const v = view(g);
  expect(v.counts).toEqual({ self: 1, manager: 1, region: 6, unset: 0 });
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.008);
  expect(ev(g, 'delegate347Factor(2)')).toBe(1.0025); // 上海店还是委托店长
  expect(v.log[0].text).toContain('一键委托区域经理与总部团队');
  expect(v.log[0].text).toContain('跳过');
  const after = snap(g);
  const r2 = J(g, 'delegate347BulkRegion({})');
  expect(r2.ok).toBe(false);
  expect(r2.reason).toBe('state');
  expect(snap(g)).toEqual(after);
  adv(g, 14); // 间隔过了再一键，上海店也转过去
  const r3 = J(g, 'delegate347BulkRegion({})');
  expect(r3.ok).toBe(true);
  expect(r3.changed).toBe(1);
  expect(view(g).counts).toEqual({ self: 1, manager: 0, region: 7, unset: 0 });
  expect(ev(g, 'delegate347Factor(2)')).toBe(1.003); // 上海华东区域经理在岗
});

test('拒绝零副作用：假店、档位没选对、现金不够、大额门被拦都不动钱不落键', () => {
  const g = fresh();
  const before = snap(g);
  for (const code of [`delegate347Set(999, 'self')`,
    `delegate347Set('__proto__', 'self')`,
    `delegate347Set(1, '随便管')`,
    `delegate347Set(1)`,
    `delegate347Set(null, 'self')`]) {
    const r = J(g, code);
    expect(r.ok).toBe(false);
    expect(r.reason).toBe('none');
    expect(r.msg).toContain('钱一分没动');
  }
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.delegate347')).toBeUndefined();
  const g2 = fresh(1000);
  expect(J(g2, `delegate347Set(1, 'self')`).reason).toBe('cash');
  expect(J(g2, 'delegate347BulkRegion({})').reason).toBe('cash');
  expect(cash(g2)).toBe(1000);
  expect(ev(g2, 'GAME.state.cross.delegate347')).toBeUndefined();
  const g3 = fresh();
  put(g3, 'governanceMajorExecuteGate', (kind, fee, opts) =>
    (opts && opts.founderConfirmed) ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' });
  const before3 = snap(g3);
  const rg = J(g3, `delegate347Set(1, 'self')`);
  expect(rg.ok).toBe(false);
  expect(rg.reason).toBe('gate');
  expect(rg.needFounderConfirm).toBe(true);
  expect(snap(g3)).toEqual(before3);
  expect(J(g3, `delegate347Set(1, 'self', { founderConfirmed: true })`).ok).toBe(true);
  expect(cash(g3)).toBe(500000 - 1500);
});

test('合算只补差额：七截已多百分之二不再叠、宏观合算至多多一成', () => {
  const g = fresh();
  J(g, `delegate347Set(1, 'self')`);
  ev(g, 'storeCrew344TrafficFactor = () => 1.02;'); // 班组那截已顶满
  expect(ev(g, 'delegate347Factor(1)')).toBe(1); // 不重复算同一批客人
  ev(g, 'storeCrew344TrafficFactor = () => 1.015;');
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.0049); // 只补到合起来多百分之二
  ev(g, 'storeCrew344TrafficFactor = () => 1; macroDemandFactor = () => 1.095;');
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.0045); // 与宏观合起来至多多一成
  ev(g, 'macroDemandFactor = () => 1;');
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.008);
  // 没定过档的店不读那七个出口：出口抛错也恒一
  ev(g, 'storeCrew344TrafficFactor = () => { throw new Error("x"); };');
  expect(ev(g, 'delegate347Factor(2)')).toBe(1);
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.008); // 抛错的那截跳过不崩
});

test('坏档清洗与读档强制覆盖：假店非法档未来日子清掉、亲自管截断、防串档', () => {
  const g = fresh();
  J(g, `delegate347Set(1, 'self')`);
  const today = ev(g, 'GAME.state.time.day');
  ev(g, `delegate347Restore(JSON.parse('{"v":9,"__proto__":{"x":1},"lastBulkDay":99999,' +
    '"tiers":{"999":{"tier":"self","day":${today},"cost":1500},' +
    '"1":{"tier":"随便管","day":${today},"cost":1500},' +
    '"2":{"tier":"self","day":${today + 5},"cost":1500},' +
    '"3":{"tier":"manager","day":${today},"cost":0},' +
    '"4":{"tier":"region","day":${today},"cost":800}},' +
    '"stats":{"sets":1e9,"spentTotal":1e12},"log":"x","陌生字段":1}'));`);
  const st = J(g, 'GAME.state.cross.delegate347');
  expect(st.v).toBe(1);
  expect(st.lastBulkDay).toBeNull(); // 未来日子清掉
  expect(Object.keys(st.tiers)).toEqual(['4']); // 假店/非法档/未来/零成本全清
  expect(st.stats.sets).toBeLessThanOrEqual(100000);
  expect(st.log).toEqual([]);
  expect(st['陌生字段']).toBeUndefined();
  expect(ev(g, '({}).x')).toBeUndefined();
  expect(ev(g, 'delegate347Factor(1)')).toBe(1); // 坏档刷不出好处
  // 亲自管七家截断到五家，先定的先留
  const tiers = {};
  for (const id of [1, 2, 3, 4, 5, 6, 7]) {
    tiers[id] = { tier: 'self', day: today - 20 + id, cost: 1500 };
  }
  ev(g, `delegate347Restore({ tiers: ${JSON.stringify(tiers)} });`);
  const st2 = J(g, 'GAME.state.cross.delegate347');
  expect(Object.keys(st2.tiers).sort()).toEqual(['1', '2', '3', '4', '5']);
  expect(view(g).counts.self).toBe(5);
  // 旧档没有这一格：残留删掉，回到没分过工
  ev(g, 'delegate347Restore(undefined);');
  expect(ev(g, 'GAME.state.cross.delegate347')).toBeUndefined();
  expect(view(g).engaged).toBe(false);
  ev(g, 'delegate347Restore("坏档");');
  expect(ev(g, 'GAME.state.cross.delegate347')).toBeUndefined();
  expect(ev(g, 'delegate347Restore()')).toBeNull();
  // 正常存档读回：档位都在
  const g2 = fresh();
  J(g2, `delegate347Set(1, 'self')`);
  J(g2, `delegate347Set(2, 'manager')`);
  const saved = J(g2, 'GAME.state.cross.delegate347');
  ev(g, `delegate347Restore(${JSON.stringify(saved)});`);
  expect(view(g).counts.self).toBe(1);
  expect(view(g).counts.manager).toBe(1);
  expect(ev(g, 'delegate347Factor(1)')).toBe(1.008);
});

test('账缺明说暂缺：区域账与名册不在场不编人、定档照常真扣', () => {
  const g = fresh(500000, false); // 不加载区域事业部账
  ev(g, 'EMP = null;'); // 名册也不在场
  const v = view(g);
  const gz = v.rows.find(r => r.storeId === 1);
  expect(gz.manager.ability).toBeNull();
  expect(gz.manager.note).toContain('本事还看不清');
  expect(gz.region.onDuty).toBeNull();
  expect(gz.region.note).toContain('还看不清');
  expect(ev(g, 'delegate347CardHTML()')).toContain('还看不清');
  const r = J(g, `delegate347Set(1, 'manager')`);
  expect(r.ok).toBe(true);
  expect(r.delta).toBe(0); // 本事读不到恒零不编
  const r2 = J(g, `delegate347Set(2, 'region')`);
  expect(r2.ok).toBe(true);
  expect(r2.delta).toBe(0); // 区域在不在岗读不到，不编好处也不挨罚
  expect(cash(g)).toBe(500000 - 3000);
});

test('台账与统计：定档与一键花销记清、卡上带年月日与分工话', () => {
  const g = fresh();
  J(g, `delegate347Set(1, 'self')`);
  J(g, 'delegate347BulkRegion({})');
  const v = view(g);
  expect(v.stats).toEqual({ sets: 8, bulks: 1, spentTotal: 1500 + 5600 });
  expect(v.log.length).toBe(2);
  expect(v.log[0].text).toContain('¥5,600');
  expect(v.log[1].text).toContain('¥1,500');
  const html = ev(g, 'delegate347CardHTML()');
  expect(html).toContain('亲自管 1/5 家重点店');
  expect(html).toContain('委托区域经理与总部团队 7 家');
  expect(html).toMatch(/老板\d{4}年\d{1,2}月\d{1,2}日把/);
  const before = snap(g);
  ev(g, 'delegate347CardHTML()');
  expect(snap(g)).toEqual(before); // 只看卡不改账
});
