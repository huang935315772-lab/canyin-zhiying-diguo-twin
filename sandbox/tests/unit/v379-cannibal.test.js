/* twin v3.79 · 新店开业怎么分走老店的客（cannibal379.js）：
 * 近九十天新开/筹开对同城最近老店，距离与同商圈、开业
 * 前后十四天客流营收同口径对照、员工抽调、集团净增拆
 * 解（真增量对内部转移上限，只对照不归因）、新老店长与
 * 区域经理关系、开店机会成本，只读现账、暂缺明说不编、
 * 无新店明说暂无、未受影响城市不动；亲手老店招牌菜推
 * 广或两店错峰活动（两步确认、只走公司现金 misc 科目
 * 一处出口挂店对留单号凭证、同店对隔二十一天、拒绝零
 * 副作用、只记记录不造来客营收好处）；两周回看对照。
 * 只看不落键、读档清洗防假记录挤占。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './harness.js';
import { createGameWithNewMods } from './newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const load = (g, f) => runInContext(fs.readFileSync(path.join(SB, f), 'utf8'), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

/* 游戏日 214 = 2026年12月3日。广州新店 2026年11月13日
 * 开业（20 天前），与同商圈老店广州1店相距不到 1 公里：
 * 老店开业前十四天日均营收 ¥10,000、开业后 ¥8,000，新
 * 店开业后日均 ¥5,000，合计日均净增 ¥3,000，内部转移
 * 最多占 ¥2,000、真增量至少 ¥3,000。深圳也有一对近店，
 * 成都新店离老店十几公里，广州还有一家筹开的店。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'cannibal379.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', seats: 60, staff: 14, revenue: 8200, rating: 4.5,
      mgr: '陈小梅', lat: 23.130, lng: 113.320, openDay: 50 },
    { id: 2, name: '行无疆·广州2店', city: '广州', zone: '番禺', kind: '粤菜',
      status: '营业中', seats: 50, staff: 12, revenue: 6000, rating: 4.4,
      mgr: '李强', lat: 23.020, lng: 113.260, openDay: 60 },
    { id: 10, name: '行无疆·天河新店', city: '广州', zone: '天河', kind: '粤菜',
      status: '营业中', seats: 45, staff: 12, revenue: 5200, rating: 4.3,
      mgr: '赵明轩', lat: 23.135, lng: 113.325, open: '2026-11-13' },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '南山', kind: '茶饮',
      status: '营业中', seats: 40, staff: 11, revenue: 7000, rating: 4.5,
      mgr: '王芳', lat: 22.540, lng: 114.060, openDay: 55 },
    { id: 11, name: '行无疆·南山新店', city: '深圳', zone: '南山', kind: '茶饮',
      status: '营业中', seats: 38, staff: 10, revenue: 4600, rating: 4.2,
      mgr: '何丽娜', lat: 22.545, lng: 114.065, openDay: 200 },
    { id: 4, name: '行无疆·成都1店', city: '成都', zone: '锦江', kind: '火锅',
      status: '营业中', seats: 80, staff: 16, revenue: 11000, rating: 4.6,
      mgr: '赵磊', lat: 30.660, lng: 104.060, openDay: 40 },
    { id: 12, name: '行无疆·郫都新店', city: '成都', zone: '郫都', kind: '火锅',
      status: '营业中', seats: 60, staff: 12, revenue: 5800, rating: 4.3,
      mgr: '马俊杰', lat: 30.800, lng: 104.200, openDay: 205 }
  ];
  GAME.state.money.journal = [];
  for (var d = 180; d <= 193; d++) {
    GAME.state.money.journal.push({ day: d, acct: 'rev_store',
      amountC: 1000000, memo: '门店营收', bizRef: { type: 'store', id: 1 } });
  }
  for (var d2 = 194; d2 <= 207; d2++) {
    GAME.state.money.journal.push({ day: d2, acct: 'rev_store',
      amountC: 800000, memo: '门店营收', bizRef: { type: 'store', id: 1 } });
    GAME.state.money.journal.push({ day: d2, acct: 'rev_store',
      amountC: 500000, memo: '门店营收', bizRef: { type: 'store', id: 10 } });
  }
  GAME.state.sim2 = { cust: { dayStats: {} } };
  for (var d3 = 180; d3 <= 207; d3++) {
    GAME.state.sim2.cust.dayStats[d3] = {
      1: { arrived: d3 < 194 ? 300 : 240 },
      10: { arrived: 180 } };
  }
  GAME.state.sim2.cust.dayStats[214] = {
    1: { arrived: 235 }, 10: { arrived: 175 },
    3: { arrived: 200 }, 11: { arrived: 150 } };
  GAME.state.rivals = { stores: [
    { city: '广州', zone: '天河' }, { city: '广州', zone: '越秀' },
    { city: '深圳', zone: '南山' } ] };
  GAME.state.cross = GAME.state.cross || {};
  GAME.state.cross.expPrep = { v: 1, seq: 1, projects: [
    { id: 'prep-1', city: '广州', area: '越秀', kind: '粤菜',
      stage: '装修工程', createdDay: 205, plannedOpenDay: 230 } ] };
  GAME.state.cross.storecrew344 = { rounds: [
    { id: 'scw344-1', kind: 'borrow', storeId: 10,
      startDay: 196, endDay: 201 } ] };
  orgRegionView = function () {
    return { regions: [
      { id: 'south', name: '华南',
        cities: [{ city: '广州', stores: 3 }, { city: '深圳', stores: 2 }],
        manager: { name: '刘建国', status: '在岗' } },
      { id: 'southwest', name: '西南',
        cities: [{ city: '成都', stores: 2 }],
        manager: { name: '周建军', status: '在岗' } } ] };
  };`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  sim2: GAME.state.sim2, rivals: GAME.state.rivals,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.cannibal379)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：距离客流抽调净增拆解关系机会成本，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, `cannibal379View('10|1')`);
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.pairCount).toBe(4); // 广州/深圳/成都新店 + 广州筹开
  const sel = v.sel;
  expect(sel).toMatchObject({ key: '10|1', city: '广州', sameZone: true,
    openTxt: '2026年11月13日', ageDays: 20,
    mgrNew: '赵明轩', mgrOld: '陈小梅',
    revNewNow: 5200, revOldNow: 8200, arrNewNow: 175, arrOldNow: 235,
    oldChangeDaily: -2000, oldDropDaily: 2000,
    netDaily: 3000, transferCapDaily: 2000, incrementDaily: 3000,
    regionName: '华南', regionMgrName: '刘建国' });
  expect(sel.distKm).toBeGreaterThan(0);
  expect(sel.distKm).toBeLessThan(2);
  expect(sel.oldRevBefore.dailyYuan).toBe(10000);
  expect(sel.oldRevAfter.dailyYuan).toBe(8000);
  expect(sel.newRevAfter.dailyYuan).toBe(5000);
  expect(sel.oldArrBefore.daily).toBe(300);
  expect(sel.oldArrAfter.daily).toBe(240);
  expect(sel.newArrAfter.daily).toBe(180);
  expect(sel.staffMove.known).toBe(true);
  expect(sel.rivals).toEqual({ sameCity: 2, sameZone: 1 });
  expect(v.chain.map(s => s.key)).toEqual(
    ['source', 'flow', 'staff', 'money', 'people', 'tradeoff']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('同一商圈');
  expect(chainText).toContain('只对照');
  expect(chainText).toContain('没记人是从哪家店抽的');
  expect(chainText).toContain('内部转移最多占 ¥2,000');
  expect(chainText).toContain('真增量至少 ¥3,000');
  expect(chainText).toContain('新店店长赵明轩');
  expect(chainText).toContain('老店店长陈小梅');
  expect(chainText).toContain('华南区域经理刘建国');
  expect(chainText).toContain('占住这个商圈');
  expect(v.steps.signature).toMatchObject({ baseYuan: 1800,
    subYuan: 1800, totalYuan: 3600, can: true });
  expect(v.steps.stagger).toMatchObject({ baseYuan: 1400,
    subYuan: 1400, totalYuan: 2800, can: true });
  const html = ev(g, 'cannibal379CardHTML()');
  expect(html).toContain('▲ 哪一对店离得最近');
  expect(html).toContain('¥ 老店差异化招牌菜推广');
  expect(html).toContain('¥ 两店错峰时段活动');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before);
});

test('亲手干预：两步确认、真扣现金记凭证、别对不动、两周回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, `cannibal379View('11|3').sel`);
  const ask = J(g, `cannibal379Help('10|1', 'signature')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(3600);
  expect(ask.msg).toContain('不添来客、不记营收、不改评分');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `cannibal379Help('10|1', '老店差异化招牌菜推广', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^FL-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'signature', pairKey: '10|1',
    newRevBefore: 5200, oldRevBefore: 8200, netDailyBefore: 3000,
    baseYuan: 1800, subYuan: 1800, totalYuan: 3600 });
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3600);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('misc'); // 公司现金一处出口
  expect(hit.amountC).toBe(-3600 * 100);
  expect(String(hit.bizRef.id)).toBe('10|1'); // 挂这一对店
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores);
  expect(J(g, `cannibal379View('11|3').sel`)).toEqual(otherBefore);
  expect(hasKey(g)).toBe(true);

  // 同一对店二十一天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `cannibal379Help('10|1', 'stagger', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别的城市不受这一对冷却影响：深圳那对办错峰活动
  const stagger = J(g, `cannibal379Act('stagger', '11|3', true)`);
  expect(stagger.ok).toBe(true);
  expect(stagger.docNo).toMatch(/-002$/);
  expect(stagger).toMatchObject({ kind: 'stagger', totalYuan: 2800 });

  // 满两周回看：办时与眼下对照、近两周对再往前两周
  adv(g, 14);
  const v = J(g, `cannibal379View('10|1')`);
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 6400 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满两周');
  expect(hist.text).toContain('新店日营收办时¥5,200、眼下¥5,200');
  // 隔满二十一天广州那对可以再办，单号递增
  adv(g, 7);
  const r3 = J(g, `cannibal379Help('10|1', 'stagger', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.docNo).toMatch(/-003$/);
});

test('拒绝零副作用：假店对假种类、筹开未开、离得太远、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `cannibal379Help('99|1', 'signature', true)`).ok).toBe(false);
  expect(J(g, `cannibal379Help('10|1', 'discount', true)`).reason).toBe('kind');
  const prep = J(g, `cannibal379Help('prep-1', 'signature', true)`);
  expect(prep.ok).toBe(false);
  expect(prep.msg).toContain('还没开业');
  const far = J(g, `cannibal379Help('12|4', 'stagger', true)`);
  expect(far.ok).toBe(false);
  expect(far.msg).toContain('不在一个商圈');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `cannibal379Help('10|1', 'signature', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
});

test('无新店明说暂无；账不在场明说暂缺不编', () => {
  const g = fresh();
  ev(g, `
  GAME.state.stores.list = GAME.state.stores.list.filter(
    function (s) { return [10, 11, 12].indexOf(s.id) < 0; });
  delete GAME.state.cross.expPrep;`);
  const v = J(g, 'cannibal379View()');
  expect(v.known).toBe(false);
  expect(v.rows).toEqual([]);
  expect(v.text).toContain('暂无不编');
  expect(v.missing.join('')).toContain('暂无');
  const html = ev(g, 'cannibal379CardHTML()');
  expect(html).toContain('暂无不编');
  expect(J(g, `cannibal379Help('10|1', 'signature', true)`).ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);

  const g2 = fresh();
  ev(g2, `
  GAME.state.money.journal = [];
  GAME.state.sim2 = null;
  GAME.state.rivals = null;
  delete GAME.state.cross.storecrew344;
  orgRegionView = undefined;
  GAME.state.stores.list.forEach(function (s) {
    if (s.id === 10) { delete s.lat; delete s.lng; } });`);
  const v2 = J(g2, `cannibal379View('10|1')`);
  expect(v2.sel.distKm).toBeNull();
  expect(v2.sel.netDaily).toBeNull(); // 不编分流数
  expect(v2.sel.oldArrBefore).toBeNull();
  expect(v2.sel.staffMove.known).toBe(false);
  expect(v2.sel.rivals).toBeNull();
  expect(v2.sel.regionMgrName).toBe('');
  const missing = v2.missing.join('');
  expect(missing).toContain('两店相距多远');
  expect(missing).toContain('老店开业前后营收对照');
  expect(missing).toContain('同城同行多少');
  expect(missing).toContain('区域经理姓名');
  expect(v2.chain.map(s => s.text).join('')).toContain('暂缺');
  expect(hasKey(g2)).toBe(false);
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `cannibal379Help('10|1', 'signature', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.cannibal379));
  saved.entries.unshift({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'stagger',
    pairKey: '11|3', newId: '11', oldId: '3',
    newName: '行无疆·南山新店', oldName: '行无疆·深圳1店', city: '深圳',
    newRevBefore: 4600, oldRevBefore: 7000,
    newArrBefore: 150, oldArrBefore: 200,
    distKmBefore: 0.7, netDailyBefore: 1000,
    baseYuan: 1400, subYuan: 1400, totalYuan: 2800,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'signature', newId: '10', oldId: '1',
    docNo: 'FL-20990101-099', day: 99999,
    baseYuan: 1800, subYuan: 1800, totalYuan: 3600 });
  saved.entries.push({ kind: 'signature', newId: '__proto__', oldId: '1',
    docNo: 'FL-20261203-100', day: GAME.state.time.day,
    baseYuan: 1800, subYuan: 1800, totalYuan: 3600 });
  saved.pairs = { '11|3': { pairKey: '11|3',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  cannibal379Restore(saved);`);
  const st = J(g, 'GAME.state.cross.cannibal379');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].kind).toBe('signature');
  expect(st.entries[0].pairKey).toBe('10|1');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.pairs['11|3']).toBeUndefined(); // 假冷却不算数
  expect(st.pairs['10|1'].count).toBe(1);
  ev(g, 'cannibal379Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'cannibal379View()').history).toEqual([]);
});

test('卡片按钮：选店对、先问一句、确认干预都走同一入口', () => {
  const g = fresh();
  ev(g, `
  var btns = [];
  function mkBtn(act) {
    var b = { act: act, fn: null,
      getAttribute: function () { return act; },
      addEventListener: function (evName, fn) { b.fn = fn; } };
    btns.push(b); return b;
  }
  var root = { innerHTML: '',
    querySelectorAll: function () { return btns; } };
  mkBtn('sel|' + encodeURIComponent('10|1'));
  cannibal379Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask|signature|' + encodeURIComponent('10|1'));
  cannibal379Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_can379SelKey')).toBe('10|1');
  expect(ev(g, '_can379Confirm')).toBe('signature:10|1');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes|signature|' + encodeURIComponent('10|1'));
  cannibal379Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 3600);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_can379Msg')).toContain('老店差异化招牌菜推广');
});

test('回归：换配对绕不过冷却，日均除区间天数，截断保最近一笔', () => {
  const g = fresh();
  /* 开业前十四天只记了七天营收：日均照区间十四天除，
   * 不是照有记录的七天除把日均抬高一倍 */
  ev(g, `GAME.state.money.journal = GAME.state.money.journal.filter(
    function (e) { return !(e.day >= 180 && e.day <= 186); });`);
  const v0 = J(g, `cannibal379View('10|1')`);
  expect(v0.sel.oldRevBefore.recorded).toBe(7);
  expect(v0.sel.oldRevBefore.span).toBe(14);
  expect(v0.sel.oldRevBefore.dailyYuan).toBe(5000);
  const r = J(g, `cannibal379Help('10|1', 'signature', true)`);
  expect(r.ok).toBe(true);
  /* 老店停业、另一家老店挪到同商圈：配对换了，同一家
   * 新店的冷却照样算，换配对绕不过去 */
  ev(g, `var list = GAME.state.stores.list;
    list.forEach(function (s) {
      if (s.id === 1) s.status = '停业';
      if (s.id === 2) { s.zone = '天河'; s.lat = 23.136; s.lng = 113.326; }
    });`);
  const mid = snap(g);
  const again = J(g, `cannibal379Help('10|2', 'stagger', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);
  /* 假记录与截断：流水对不上的不设冷却；七十对旧记录
   * 堆满台账也挤不掉这家新店最近一笔 */
  const good = J(g, 'GAME.state.cross.cannibal379.entries[0]');
  const fake = { ...good, newId: '11', oldId: '3',
    docNo: good.docNo.replace('-001', '-002') };
  ev(g, `cannibal379Restore(${JSON.stringify({
    v: 1, seq: 2, engagedDay: 214, entries: [fake, good] })})`);
  let st = J(g, 'GAME.state.cross.cannibal379');
  expect(st.entries).toHaveLength(1);
  expect(st.news['11']).toBeUndefined();
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, newId: String(100 + i),
      oldId: String(200 + i),
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, 'GAME.state.money.journalDroppedDay = 214;');
  ev(g, `cannibal379Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  st = J(g, 'GAME.state.cross.cannibal379');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.news['10'].lastDay).toBe(214);
});
