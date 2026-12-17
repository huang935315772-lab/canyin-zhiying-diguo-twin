/* twin v3.15 · 法务合规校准（legal-center.js）：证照台账补营业执照
 * 年报、到期提醒、续办真扣钱等天数、逾期罚款只交一处、停业整顿与
 * 经营异常只经门店健康一处封顶、临期一并续办与商标续展过大额门；
 * 开局零变化、拒绝零副作用、坏档清洗、旧档兼容（格式仍 1）。 */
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
  const g = createGame(); // harness 已加载 store→hq→wb→talent→expand→appr→cross→proj
  load(g, 'legal-center.js');
  ev(g, `GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', health: 90, rating: 4.4, status: '营业中', cert: '齐全' },
    { id: 2, name: '行无疆·客村店', city: '广州', health: 88, rating: 4.2, status: '营业中', cert: '齐全' }
  ];
  GAME.state.money.cash = ${cashAmt};`);
  return g;
}
function snap(g) {
  return J(g, `({ cash: GAME.state.money.cash,
    law: GAME.state.cross.law || null,
    health: GAME.state.stores.list.map(s => s.health),
    cert: GAME.state.stores.list.map(s => s.cert) })`);
}
/* 把某张证改到指定到期日（先落台账再改，模拟日子走到临期/逾期） */
function setExpiry(g, id, offset) {
  ev(g, `{ lawState(true);
    const l = GAME.state.cross.law.licenses.find(x => x.id === '${id}');
    if (!l) { const s = GAME.state.stores.list.find(x => String(x.id) === '${id}'.split('-')[1]);
      GAME.state.cross.law.licenses.push({ id: '${id}', storeId: s.id, storeName: s.name,
        type: '${id}'.split('-')[2], expiryDay: gDay + ${offset}, status: '有效', dueDay: null,
        renewals: 0, finePaid: 0, fineDue: 0, reminded30: false, lastFee: 0 }); }
    else { l.expiryDay = gDay + ${offset}; l.status = '有效'; l.dueDay = null; l.fineDue = 0; } }`);
}

test('开局零变化：看台账不落键不动账，四证齐全全部有效，年报截止 6 月 30 日，商标 2027 年到期', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'legalCenterView()');
  expect(v.total).toBe(8); // 2 家店 × 4 证（食品/消防/健康/年报）
  expect(v.expired).toEqual([]);
  expect(v.licenses.every(l => l.status === '有效' && l.daysLeft >= 0)).toBe(true);
  const biz = v.licenses.filter(l => l.type === 'biz');
  expect(biz.length).toBe(2);
  expect(biz.every(l => l.expiryTxt === '2027年6月30日')).toBe(true);
  expect(biz.every(l => l.daysLeft > 90)).toBe(true); // 开局不催办
  const food = v.licenses.filter(l => l.type === 'food');
  expect(food.every(l => l.fee === 2500 && l.days === 7)).toBe(true); // 五年一续的代办量级
  expect(v.trademark.expiryTxt).toMatch(/^2027年/);
  const html = ev(g, 'legalCenterHTML()');
  expect(html).toContain('各店证照台账');
  expect(J(g, 'legalCenterTick()')).toEqual({ shutdown: [], abnormal: [], cleared: [], healthDelta: 0 });
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined(); // 只看不落键
});

test('到期提醒：一个月内到期进提醒，台账卡写明哪家店哪天到期', () => {
  const g = fresh();
  setExpiry(g, 'lic-1-food', 20);
  const v = J(g, 'legalCenterView()');
  expect(v.due30.map(l => l.id)).toContain('lic-1-food');
  expect(v.due90.map(l => l.id)).toContain('lic-1-food');
  const lic = v.licenses.find(l => l.id === 'lic-1-food');
  expect(lic.renewable).toBe(true);
  const html = ev(g, 'legalCenterHTML()');
  expect(html).toContain('到期提醒与逾期处置');
  expect(html).toContain('行无疆·广州1店的食品经营许可证将在 ' + lic.expiryTxt + ' 到期');
  expect(html).toContain('data-lgc-renew="lic-1-food"');
});

test('续办真扣钱等天数：送办扣代办费，办结后有效期顺延五年，重复续办拒绝', () => {
  const g = fresh();
  setExpiry(g, 'lic-1-food', 10);
  const cash0 = cash(g);
  const r = J(g, `legalRenewLicense('lic-1-food', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(2500);
  expect(cash(g)).toBe(cash0 - 2500);
  let lic = J(g, 'legalCenterView()').licenses.find(l => l.id === 'lic-1-food');
  expect(lic.status).toBe('年检中');
  expect(lic.dueDay).toBe(ev(g, 'gDay') + 7);
  const before = snap(g);
  expect(J(g, `legalRenewLicense('lic-1-food', {})`).ok).toBe(false); // 办理中不重复送
  expect(snap(g)).toEqual(before);
  ev(g, 'gDay += 7');
  J(g, 'legalCenterTick()');
  lic = J(g, 'legalCenterView()').licenses.find(l => l.id === 'lic-1-food');
  expect(lic.status).toBe('有效');
  expect(lic.renewals).toBe(1);
  expect(lic.expiryDay).toBe(ev(g, 'gDay') - 7 + 10 + 1825); // 原到期日顺延五年
  expect(cash(g)).toBe(cash0 - 2500); // 办结不再扣钱
});

test('临期一并续办过大额门：被拦整批零副作用，老板确认后按总价真扣', () => {
  const g = fresh();
  setExpiry(g, 'lic-1-food', 10);
  setExpiry(g, 'lic-2-fire', 15);
  const v = J(g, 'legalCenterView()');
  expect(v.batch.length).toBeGreaterThanOrEqual(2);
  ev(g, `governanceMajorExecuteGate = function (kind, cost, opts) {
    if (!(opts && opts.founderConfirmed)) return { ok: false, needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
    return null;
  };`);
  const before = snap(g);
  const blocked = J(g, 'legalRenewBatch({})');
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(blocked.cost).toBe(v.batchFee);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  const ok = J(g, 'legalRenewBatch({ founderConfirmed: true })');
  expect(ok.ok).toBe(true);
  expect(ok.count).toBe(v.batch.length);
  expect(cash(g)).toBe(cash0 - ok.cost);
  expect(ok.cost).toBe(v.batchFee);
  expect(J(g, 'legalCenterView()').batch).toEqual([]); // 都送办了
});

test('逾期后果：罚款只交一处，食品证过期满两周停业整顿，健康只扣一处封顶，重复结算不重罚', () => {
  const g = fresh();
  setExpiry(g, 'lic-1-food', -20);
  setExpiry(g, 'lic-1-fire', -20); // 同店两张都过期满两周
  const cash0 = cash(g);
  const health0 = ev(g, 'GAME.state.stores.list[0].health');
  const out = J(g, 'legalCenterTick()');
  expect(out.shutdown.sort()).toEqual(['lic-1-fire', 'lic-1-food']);
  expect(cash(g)).toBe(cash0 - 5000 - 3000); // 食品 5000 + 消防 3000，法务日结交一处
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(health0 - 2); // 两张证也只扣封顶 2 分
  expect(ev(g, 'GAME.state.stores.list[0].cert')).toBe('停业整顿中');
  expect(ev(g, 'GAME.state.stores.list[0].rating')).toBe(4.4); // 口碑不重复动
  const before = snap(g);
  J(g, 'legalCenterTick()');
  J(g, 'legalCenterTick()');
  expect(snap(g)).toEqual(before); // 幂等：不重复罚款、不重复扣健康
  const v = J(g, 'legalCenterView()');
  expect(v.shutdown.length).toBe(2);
  expect(v.finePaidTotal).toBe(8000);
});

test('停业整顿解除：过期补办加收五成，办结后整顿标记销掉', () => {
  const g = fresh();
  setExpiry(g, 'lic-1-food', -20);
  J(g, 'legalCenterTick()');
  expect(ev(g, 'GAME.state.stores.list[0].cert')).toBe('停业整顿中');
  const cash0 = cash(g);
  const r = J(g, `legalRenewLicense('lic-1-food', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(3750); // 2500 加收五成
  expect(cash(g)).toBe(cash0 - 3750);
  ev(g, 'gDay += 7');
  const out = J(g, 'legalCenterTick()');
  expect(out.cleared).toContain('lic-1-food');
  expect(ev(g, 'GAME.state.stores.list[0].cert')).not.toBe('停业整顿中');
  const lic = J(g, 'legalCenterView()').licenses.find(l => l.id === 'lic-1-food');
  expect(lic.status).toBe('有效');
});

test('营业执照年报闭环：逾期满一个月列入经营异常，补报办结移出，健康封顶防双计', () => {
  const g = fresh();
  setExpiry(g, 'lic-2-biz', -40);
  setExpiry(g, 'lic-2-food', -20); // 同店停业整顿与经营异常同一天落地
  const health0 = ev(g, 'GAME.state.stores.list[1].health');
  const out = J(g, 'legalCenterTick()');
  expect(out.abnormal).toEqual(['lic-2-biz']);
  expect(out.shutdown).toEqual(['lic-2-food']);
  expect(ev(g, 'GAME.state.stores.list[1].health')).toBe(health0 - 2); // 2+1 也封顶 2 分
  const cash0 = cash(g);
  const r = J(g, `legalRenewLicense('lic-2-biz', {})`);
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(1200); // 年报代办 800 加收五成
  expect(r.days).toBe(5);
  expect(cash(g)).toBe(cash0 - 1200);
  ev(g, 'gDay += 5');
  const out2 = J(g, 'legalCenterTick()');
  expect(out2.cleared).toContain('lic-2-biz');
  const biz = J(g, 'legalCenterView()').licenses.find(l => l.id === 'lic-2-biz');
  expect(biz.status).toBe('有效');
  expect(biz.renewals).toBe(1);
});

test('商标续展做真：2027 年到期那条真扣代理加官费、等一个月办结一续十年，过大额门', () => {
  const g = fresh();
  const tm0 = J(g, 'legalCenterView()').trademark;
  expect(tm0.expiryTxt).toMatch(/^2027年/);
  expect(tm0.renewable).toBe(true);
  ev(g, `governanceMajorExecuteGate = function (kind, cost, opts) {
    if (!(opts && opts.founderConfirmed)) return { ok: false, needFounderConfirm: true, founderMustDecide: true, blockedBy: ['founder'], reason: '这件大事须你亲手拍板' };
    return null;
  };`);
  const before = snap(g);
  expect(J(g, 'legalTrademarkRenew({})').needFounderConfirm).toBe(true);
  expect(snap(g)).toEqual(before);
  const cash0 = cash(g);
  const r = J(g, 'legalTrademarkRenew({ founderConfirmed: true })');
  expect(r.ok).toBe(true);
  expect(r.cost).toBe(6000);
  expect(r.days).toBe(30);
  expect(cash(g)).toBe(cash0 - 6000);
  expect(J(g, 'legalTrademarkRenew({ founderConfirmed: true })').ok).toBe(false); // 续展中不重复
  ev(g, 'gDay += 30');
  J(g, 'legalCenterTick()');
  const tm = J(g, 'legalCenterView()').trademark;
  expect(tm.status).toBe('已注册');
  expect(tm.renewals).toBe(1);
  expect(tm.expiryDay).toBe(tm0.expiryDay + 3650);
});

test('拒绝零副作用：还早的证、现金不够、查无此证都不落键不动账', () => {
  const g = fresh();
  const v = J(g, 'legalCenterView()');
  const far = v.licenses.find(l => l.daysLeft > 90);
  expect(far).toBeTruthy();
  const before = snap(g);
  expect(J(g, `legalRenewLicense('${far.id}', {})`).reason).toBe('early');
  expect(J(g, `legalRenewLicense('__proto__', {})`).ok).toBe(false);
  expect(J(g, `legalRenewLicense('lic-99-food', {})`).ok).toBe(false);
  expect(snap(g)).toEqual(before);
  expect(ev(g, 'GAME.state.cross.law')).toBeUndefined();
  const poor = fresh(100);
  setExpiry(poor, 'lic-1-food', 10);
  const beforePoor = snap(poor);
  const r = J(poor, `legalRenewLicense('lic-1-food', {})`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(snap(poor)).toEqual(beforePoor);
  expect(J(poor, 'legalRenewBatch({})').reason).toBe('cash');
  expect(snap(poor)).toEqual(beforePoor);
});

test('坏档清洗：原型键与天文数收回界内，台账照常打开', () => {
  const g = fresh();
  ev(g, `lawState(true);
    const st = GAME.state.cross.law;
    st.licenses.push({ id: '__proto__', storeId: 1, storeName: 'x', type: 'food', expiryDay: gDay + 10, status: '有效' });
    st.licenses.push({ id: 'lic-1-food', storeId: 1, storeName: '重复', type: 'food', expiryDay: gDay + 10, status: '有效' });
    const l = st.licenses.find(x => x.id === 'lic-1-fire');
    l.fineDue = 1e12; l.finePaid = 1e12;
    st.legal315 = JSON.parse(JSON.stringify({
      incidents: { '__proto__': { polluted: true }, 'lic-1-food': { storeId: 1, type: '乱来', expiryDay: 1e12, stage: '乱来', day: 1e12, health: -999 } },
      causal: { day: 214, byStore: { '__proto__': { polluted: true }, '1': 999 } },
      log: [{ day: 1e12, text: 'x' }, 'bad', null],
      '__proto__': { polluted: true } }));`);
  const v = J(g, 'legalCenterView()');
  expect(ev(g, '({}).polluted')).toBeUndefined();
  expect(v.licenses.filter(l => l.id === 'lic-1-food').length).toBe(1);
  expect(v.licenses.some(l => l.id === '__proto__')).toBe(false);
  const st = J(g, 'GAME.state.cross.law');
  expect(st.licenses.find(l => l.id === 'lic-1-fire').fineDue).toBeLessThanOrEqual(50000);
  expect(st.legal315.causal.byStore['1']).toBeLessThanOrEqual(2);
  expect(st.legal315.incidents['lic-1-food'].health).toBeGreaterThanOrEqual(-2);
  expect(st.legal315.log.length).toBe(1);
});

test('存档兼容：新状态随 cross.law 进档，旧档无年报无这一格照常打开，格式仍 1', () => {
  const g = fresh();
  setExpiry(g, 'lic-1-food', -20);
  J(g, 'legalCenterTick()');
  const saved = ev(g, 'JSON.stringify({ format: 1, game: { cross: { law: GAME.state.cross.law } } })');
  const payload = JSON.parse(saved);
  expect(payload.format).toBe(1);
  expect(payload.game.cross.law.legal315.incidents['lic-1-food'].stage).toBe('停业整顿');
  // 同会话读回存档：整顿记录还在，不重复扣健康
  const health0 = ev(g, 'GAME.state.stores.list[0].health');
  ev(g, `lawRestore(JSON.parse(${JSON.stringify(saved)}).game.cross.law)`);
  J(g, 'legalCenterTick()');
  expect(ev(g, 'GAME.state.stores.list[0].health')).toBe(health0);
  // 旧档：没有年报、没有 legal315
  const old = fresh();
  ev(old, `lawState(true);
    delete GAME.state.cross.law.legal315;
    GAME.state.cross.law.licenses = GAME.state.cross.law.licenses.filter(l => l.type !== 'biz');`);
  const v = J(old, 'legalCenterView()');
  expect(v.licenses.filter(l => l.type === 'biz').length).toBe(2); // 视图先摆出来
  J(old, 'legalCenterTick()');
  const st = J(old, 'GAME.state.cross.law');
  expect(st.licenses.filter(l => l.type === 'biz').length).toBe(2); // 结算时补进台账
  expect(st.licenses.filter(l => l.type === 'biz').every(l => l.status === '有效')).toBe(true);
  expect(st.legal315).toBeTruthy();
});

test('界面：台账卡有各店到期日状态续办按钮与商标行，文案无实现词无裸天数', () => {
  const g = fresh();
  setExpiry(g, 'lic-1-food', 20);
  setExpiry(g, 'lic-2-biz', -40);
  J(g, 'legalCenterTick()');
  const html = ev(g, 'legalCenterHTML()');
  ['各店证照台账', '在册证照', '临期提醒', '已过期', '食品经营许可证', '营业执照年报',
   '消防年检', '员工健康证', '续办', '补办', '临期证照一并续办', '商标', '续展商标',
   '经营异常名录', '每年 6 月 30 日前'].forEach(t => expect(html).toContain(t));
  ['引擎', '模型', '状态机', '工作台', '口径', 'LLM', 'legal315', 'cross.law'].forEach(w => expect(html).not.toContain(w));
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(html).toMatch(/\d{4}年\d{1,2}月\d{1,2}日/);
});
