/* twin v3.79 · 房租到期怎么传到账上（rent379.js）：租约
 * 到期日/现月租→房东续租报价（没开口明说暂缺）→租金
 * 占营收比与到期压力分档→交租往来（房东姓名暂缺不
 * 编）→涨幅传到单店月利润与集团现金→机会成本→房东/
 * 店长/总部行政关系，只读现账；亲手提前续约锁价或请
 * 人谈判压价（两步确认、只走公司现金 rent 科目一处出
 * 口挂店号留单号凭证、同店隔三十天、已在谈不重复办、
 * 拒绝零副作用、只记台账快照不改真实租约、未受影响店
 * 不动）；一个月回看对照。只看不落键、读档清洗防假记
 * 录挤占。 */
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

/* 游戏日 214 = 2026年12月3日。广州1店租约还剩 90 天、
 * 现月租 ¥21,600（180㎡×¥120）、日营收 ¥9,000，租金
 * 占营收约 8.0%，房东已进窗口开价；锁价办事费底钱
 * ¥3,000 + 跑动 ¥2,200 = ¥5,200，请人谈判 ¥2,000 +
 * ¥1,100 = ¥3,100。客村店离到期还早、房东没开价，综
 * 合体店招商部没开口，烘焙店还剩 20 天且欠租迟交过，
 * 深圳店自家铺面，新店租约还没单独记在册。 */
function fresh() {
  const g = createGameWithNewMods();
  load(g, 'ledger.js'); /* 总账在场时 spend 落 journal，与正式拼版一致 */
  load(g, 'storeops/property.js');
  load(g, 'cost354.js');
  load(g, 'rent379.js');
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  function leaseProp(daysLeft, rentPerSqm, extra) {
    var p = { mode: 'lease', rentPerSqm: rentPerSqm,
      depositHeld: rentPerSqm * 360, signedDay: 214 + daysLeft - 1095,
      endDay: 214 + daysLeft, termYears: 3, escPct: 0.03,
      freeDaysLeft: 0, talk: null, mall: null, owned: null,
      relocatingUntil: null, dipUntil: null, arrears: 0,
      lastEscDay: null, expiryWarnedFor: null, mallTalk: null,
      mallRenewalPending: null, selfDev: null, withdrawnDay: null,
      overdueMonths: 0, rentLateCount: 0, talkBrokenCount: 0 };
    if (extra) Object.keys(extra).forEach(function (k) { p[k] = extra[k]; });
    return p;
  }
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·广州1店', city: '广州', zone: '珠江新城',
      kind: '粤菜', status: '营业中', area: 180, seats: 60, staff: 14,
      revenue: 9000, health: 92, rating: 4.6, mgr: '陈小梅',
      lastDay: { revenue: 8600, orders: 240 },
      property: leaseProp(90, 120) },
    { id: 2, name: '行无疆·客村店', city: '广州', zone: '客村',
      kind: '粤菜', status: '营业中', area: 150, seats: 50, staff: 12,
      revenue: 6000, health: 88, rating: 4.4, mgr: '李强',
      lastDay: { revenue: 5900, orders: 170 },
      property: leaseProp(400, 120) },
    { id: 3, name: '行无疆·深圳1店', city: '深圳', zone: '海岸城',
      kind: '茶饮', status: '营业中', area: 100, seats: 40, staff: 8,
      revenue: 5000, health: 85, rating: 4.3, mgr: '王芳',
      property: leaseProp(700, 120, { mode: 'owned' }) },
    { id: 4, name: '行无疆·火锅店', city: '成都', zone: '春熙路',
      kind: '火锅', status: '营业中', area: 200, seats: 80, staff: 16,
      revenue: 14000, health: 90, rating: 4.5, mgr: '赵磊',
      lastDay: { revenue: 13500, orders: 380 },
      property: leaseProp(60, 95, { mode: 'mall',
        mall: { name: '星汇广场', sharePct: 0.10, traffic: 1.22 } }) },
    { id: 5, name: '行无疆·烘焙店', city: '杭州', zone: '湖滨',
      kind: '烘焙', status: '营业中', area: 30, seats: 12, staff: 5,
      revenue: 900, health: 70, rating: 3.9, mgr: '周敏',
      lastDay: { revenue: 850, orders: 40 },
      property: leaseProp(20, 120,
        { arrears: 3600, rentLateCount: 2 }) },
    { id: 6, name: '行无疆·新店', city: '广州', zone: '天河',
      kind: '粤菜', status: '营业中', area: 50, seats: 20, mgr: '' },
    { id: 7, name: '行无疆·旧店', city: '北京', zone: '朝阳',
      kind: '快餐', status: '停业', area: 120, revenue: 0, mgr: '刘洋',
      property: leaseProp(10, 120) }
  ];
  GAME.state.money.journal = [
    { day: 200, acct: 'rent', amountC: -2160000, memo: '门店租金',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rev_store', amountC: 30000000, memo: '门店营收',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'food', amountC: -9000000, memo: '食材',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'labor', amountC: -6000000, memo: '工资',
      bizRef: { type: 'store', id: 1 } },
    { day: 213, acct: 'rent', amountC: -2160000, memo: '门店租金',
      bizRef: { type: 'store', id: 1 } }
  ];`);
  return g;
}
const snap = g => J(g, `({ cash: GAME.state.money.cash,
  journal: GAME.state.money.journal, stores: GAME.state.stores.list,
  cross: GAME.state.cross || null })`);
const hasKey = g => ev(g, '!!(GAME.state.cross && GAME.state.cross.rent379)');
function adv(g, n) { ev(g, `gDay += ${n}; GAME.state.time.day = gDay;`); }

test('链条读现账：到期报价占比压力往来利润机会成本关系，暂缺不编', () => {
  const g = fresh();
  const before = snap(g);
  const v = J(g, 'rent379View(1)');
  expect(v.known).toBe(true);
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.dueCount).toBe(3); // 广州1/火锅/烘焙半年内到期
  expect(v.rows[0].name).toBe('行无疆·烘焙店'); // 到期最紧排最前
  expect(v.rows[0].daysLeft).toBe(20);
  const sel = v.sel;
  expect(sel).toMatchObject({ id: '1', mgr: '陈小梅', mode: 'lease',
    monthlyRent: 21600, daysLeft: 90, pressureName: '三个月内到期',
    dailyRevenue: 9000, ratioPct: 8.0, arrears: 0, onTime: true });
  expect(sel.endTxt).toBe('2027年3月3日');
  expect(sel.quoteKnown).toBe(true);
  expect(sel.quoteRent).toBeGreaterThan(sel.monthlyRent);
  expect(sel.deltaYuan).toBe(sel.quoteRent - sel.monthlyRent);
  expect(sel.quoteRatioPct).toBeGreaterThan(sel.ratioPct);
  expect(sel.rentPaid).toMatchObject({ count: 2, yuan: 43200 });
  expect(sel.profit).toMatchObject({ revYuan: 300000,
    rentPaidYuan: 21600, profitYuan: 128400 });
  expect(v.group.totalRentYuan).toBe(21600 + 18000 + 19000 + 3600 + 6000);
  expect(v.group.quotedDeltaYuan).toBeGreaterThan(0);
  expect(v.chain.map(s => s.key)).toEqual(
    ['lease', 'quote', 'ratio', 'relation', 'money', 'opportunity', 'people']);
  const chainText = v.chain.map(s => s.text).join('');
  expect(chainText).toContain('店长陈小梅');
  expect(chainText).toContain('现月租 ¥21,600');
  expect(chainText).toContain('租金占营收约 8%');
  expect(chainText).toContain('交租往来干净');
  expect(chainText).toContain('房东姓名与联系方式现账没有，暂缺不编');
  expect(chainText).toContain('经营利润 ¥128,400');
  expect(chainText).toContain('提前续约锁价眼下要花 ¥5,200');
  expect(chainText).toContain('总部行政');
  expect(v.steps.lock).toMatchObject({ baseYuan: 3000,
    subYuan: 2200, totalYuan: 5200, can: true });
  expect(v.steps.talk).toMatchObject({ baseYuan: 2000,
    subYuan: 1100, totalYuan: 3100, can: true });
  const html = ev(g, 'rent379CardHTML()');
  expect(html).toContain('▲ 哪家店租约最紧');
  expect(html).toContain('¥ 提前续约锁价');
  expect(html).toContain('¥ 请人谈判压价');
  expect(html).toContain('min-height:44px');
  expect(html).toContain('box-sizing:border-box');
  expect(html).toContain('flex-wrap:wrap');
  expect(html).toContain('overflow-wrap:anywhere');
  expect(html).not.toContain('white-space:nowrap');
  expect(hasKey(g)).toBe(false); // 只看不落键
  expect(snap(g)).toEqual(before); // 开局零变化、不替租约落键
});

test('亲手干预：两步确认、真扣现金记凭证、不改租约、别店不动、一月回看', () => {
  const g = fresh();
  const before = snap(g);
  const otherBefore = J(g, 'rent379View(2).sel');
  const ask = J(g, `rent379Help(1, 'lock')`);
  expect(ask.ok).toBe(false);
  expect(ask.needConfirm).toBe(true);
  expect(ask.totalYuan).toBe(5200);
  expect(ask.msg).toContain('不改租约上的月租与到期日');
  expect(hasKey(g)).toBe(false); // 先问一句不落键、不动账
  expect(snap(g)).toEqual(before);

  const r = J(g, `rent379Help(1, '提前续约锁价', true)`);
  expect(r.ok).toBe(true);
  expect(r.docNo).toMatch(/^RT-\d{8}-001$/);
  expect(r).toMatchObject({ kind: 'lock', rentBefore: 21600,
    ratioBefore: 8.0, profitBefore: 128400, daysLeftBefore: 90,
    baseYuan: 3000, subYuan: 2200, totalYuan: 5200 });
  expect(r.deltaBefore).toBe(r.quoteBefore - r.rentBefore);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 5200);
  const journal = J(g, 'GAME.state.money.journal');
  const hit = journal.find(e => String(e.memo || '').includes(r.docNo));
  expect(hit.acct).toBe('rent'); // 公司现金一处出口
  expect(hit.amountC).toBe(-5200 * 100);
  expect(String(hit.bizRef.id)).toBe('1'); // 挂店号进单店租金花费
  expect(hit.bizRef.type).toBe('rent379');
  expect(J(g, 'GAME.state.stores.list')).toEqual(before.stores); // 不改真实租约
  expect(J(g, 'rent379View(2).sel')).toEqual(otherBefore); // 未受影响店不动
  expect(hasKey(g)).toBe(true);

  // 同一家店三十天内两件都不能再办：整笔不动
  const mid = snap(g);
  const again = J(g, `rent379Help(1, 'talk', true)`);
  expect(again.ok).toBe(false);
  expect(again.msg).toContain('之后再办下一回');
  expect(snap(g)).toEqual(mid);

  // 别的店不受这家冷却影响：烘焙店请人谈判照月租算费
  const talk = J(g, `rent379Act('talk', 5, true)`);
  expect(talk.ok).toBe(true);
  expect(talk.docNo).toMatch(/-002$/);
  expect(talk).toMatchObject({ rentBefore: 3600, totalYuan: 2200 });

  // 满一个月回看：办时与眼下对照、近一月对再往前一月
  adv(g, 30);
  const v = J(g, 'rent379View(1)');
  expect(v.review.recent.count).toBe(0);
  expect(v.review.earlier).toEqual({ count: 2, totalYuan: 7400 });
  const hist = v.history.find(e => e.docNo === r.docNo);
  expect(hist.due).toBe(true);
  expect(hist.text).toContain('已经满一个月');
  expect(hist.text).toContain('现月租办时¥21,600、眼下¥21,600');
  expect(hist.text).toContain('离到期办时90 天、眼下60 天');
  // 隔满三十天广州1店可以再办，单号递增
  const r3 = J(g, `rent379Help(1, 'talk', true)`);
  expect(r3.ok).toBe(true);
  expect(r3.docNo).toMatch(/-003$/);
});

test('拒绝零副作用：假店假种类、未进窗口、招商部没开口、自家铺面、已在谈、现金不够', () => {
  const g = fresh();
  const before = snap(g);
  expect(J(g, `rent379Help(99, 'lock', true)`).reason).toBe('store');
  expect(J(g, `rent379Help(1, 'renew', true)`).reason).toBe('kind');
  const early = J(g, `rent379Help(2, 'lock', true)`);
  expect(early.ok).toBe(false);
  expect(early.msg).toContain('还没进续租窗口');
  const mall = J(g, `rent379Help(4, 'talk', true)`);
  expect(mall.ok).toBe(false);
  expect(mall.msg).toContain('招商部还没开口');
  const owned = J(g, `rent379Help(3, 'lock', true)`);
  expect(owned.ok).toBe(false);
  expect(owned.msg).toContain('自家铺面');
  const closed = J(g, `rent379Help(7, 'lock', true)`);
  expect(closed.ok).toBe(false);
  expect(closed.msg).toContain('没在营业');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);

  // 已经跟房东谈起来：不再另请人，同一场谈判不办两遍
  ev(g, `GAME.state.stores.list[0].property.talk =
    { status: 'talking', askPct: 0.08, counterPct: 0.06, rounds: 1 };`);
  const dup = J(g, `rent379Help(1, 'talk', true)`);
  expect(dup.ok).toBe(false);
  expect(dup.msg).toContain('不办两遍');
  expect(hasKey(g)).toBe(false);
  ev(g, 'GAME.state.stores.list[0].property.talk = null;');

  // 现金不够：明说差多少，整笔不动
  ev(g, 'GAME.state.money.cash = 100;');
  const poor = J(g, `rent379Help(1, 'lock', true)`);
  expect(poor.ok).toBe(false);
  expect(poor.msg).toContain('还差');
  expect(ev(g, 'GAME.state.money.cash')).toBe(100);
  expect(hasKey(g)).toBe(false);
});

test('账不在场明说暂缺：未开价、欠租往来、新店未记册、名单空', () => {
  const g = fresh();
  const v2 = J(g, 'rent379View(2)');
  expect(v2.sel.quoteKnown).toBe(false);
  expect(v2.sel.quoteRent).toBeNull();
  expect(v2.chain[1].value).toBe('暂缺');
  expect(v2.chain[1].text).toContain('还没正式开价');
  expect(v2.missing.join('')).toContain('房东续租报价');

  const v5 = J(g, 'rent379View(5)');
  expect(v5.sel.ratioPct).toBe(13.3);
  expect(v5.chain.map(s => s.text).join('')).toContain('还欠着租金 ¥3,600');
  expect(v5.chain.map(s => s.text).join('')).toContain('迟交过 2 回');

  const v6 = J(g, 'rent379View(6)');
  expect(v6.sel.materialized).toBe(false);
  expect(v6.chain[0].text).toContain('还没单独记在册');
  expect(ev(g, 'GAME.state.stores.list[5].property')).toBeFalsy();
  const r = J(g, `rent379Help(6, 'lock', true)`);
  expect(r.ok).toBe(false);
  expect(hasKey(g)).toBe(false);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);

  ev(g, 'GAME.state.stores.list = [];');
  const v3 = J(g, 'rent379View()');
  expect(v3.known).toBe(false);
  expect(v3.rows).toEqual([]);
  expect(v3.text).toContain('不编到期日');
  expect(ev(g, 'rent379CardHTML()')).toContain('暂缺');
});

test('读档清洗：假记录挤不掉真记录、冷却现算、旧档清残留', () => {
  const g = fresh();
  const r = J(g, `rent379Help(1, 'lock', true)`);
  expect(r.ok).toBe(true);
  ev(g, `
  var saved = JSON.parse(JSON.stringify(GAME.state.cross.rent379));
  saved.entries.unshift({
    id: 'x', docNo: ${JSON.stringify(r.docNo)}, kind: 'talk',
    storeId: '5', storeName: '行无疆·烘焙店',
    rentBefore: 3600, quoteBefore: 3960, quoteBpBefore: 1000,
    deltaBefore: 360, ratioBefore: 13.3, profitBefore: null,
    daysLeftBefore: 20, endDayBefore: GAME.state.time.day + 20,
    baseYuan: 2000, subYuan: 200, totalYuan: 2200,
    day: GAME.state.time.day, basis: '假的', bonus: 999 });
  saved.entries.push({ kind: 'lock', storeId: '1',
    docNo: 'RT-20990101-099', day: 99999, rentBefore: 21600 });
  saved.entries.push({ kind: 'lock', storeId: '__proto__',
    docNo: 'RT-20261203-100', day: GAME.state.time.day,
    rentBefore: 21600 });
  saved.stores = { '2': { storeId: '2',
    lastDay: GAME.state.time.day, count: 99 } };
  saved.seq = 9999999999;
  rent379Restore(saved);`);
  const st = J(g, 'GAME.state.cross.rent379');
  expect(st.entries).toHaveLength(1);
  expect(st.entries[0].docNo).toBe(r.docNo);
  expect(st.entries[0].kind).toBe('lock');
  expect(st.entries[0].storeId).toBe('1');
  expect(st.entries[0].verified).toBe(true);
  expect(st.entries[0].bonus).toBeUndefined();
  expect(st.stores['2']).toBeUndefined(); // 假冷却不算数
  expect(st.stores['1'].count).toBe(1);
  ev(g, 'rent379Restore(undefined);');
  expect(hasKey(g)).toBe(false);
  expect(J(g, 'rent379View()').history).toEqual([]);
});

test('卡片按钮：选店、先问一句、确认干预都走同一入口', () => {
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
  mkBtn('sel|1');
  rent379Bind(root, function () {});
  btns[0].fn();
  btns = [];
  mkBtn('ask|lock|1');
  rent379Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, '_rnt379SelId')).toBe('1');
  expect(ev(g, '_rnt379Confirm')).toBe('lock:1');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000); // 还没确认没动钱
  ev(g, `
  btns = [];
  mkBtn('yes|lock|1');
  rent379Bind(root, function () {});
  btns[0].fn();`);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - 5200);
  expect(hasKey(g)).toBe(true);
  expect(ev(g, '_rnt379Msg')).toContain('提前续约锁价');
});

test('回归：到期过期太久入口先拦，截断保每店最近一笔，假记录不设冷却', () => {
  const g = fresh();
  /* 到期日子过期八百天：入口预检与清洗同规则，整笔不动 */
  ev(g, `GAME.state.stores.list[0].property.endDay = 214 - 800;`);
  const before = snap(g);
  const bad = J(g, `rent379Help(1, 'lock', true)`);
  expect(bad.ok).toBe(false);
  expect(bad.msg).toContain('核对清楚');
  expect(snap(g)).toEqual(before);
  expect(hasKey(g)).toBe(false);
  ev(g, `GAME.state.stores.list[0].property.endDay = 214 + 90;`);
  const r = J(g, `rent379Help(1, 'lock', true)`);
  expect(r.ok).toBe(true);
  const good = J(g, 'GAME.state.cross.rent379.entries[0]');
  const fake = { ...good, storeId: '5',
    docNo: good.docNo.replace('-001', '-002') };
  ev(g, `rent379Restore(${JSON.stringify({
    v: 1, seq: 2, engagedDay: 214, entries: [fake, good] })})`);
  let st = J(g, 'GAME.state.cross.rent379');
  expect(st.entries).toHaveLength(1);
  expect(st.stores['5']).toBeUndefined();
  const clones = [];
  for (let i = 0; i < 70; i++) {
    clones.push({ ...good, storeId: String(100 + i),
      docNo: good.docNo.replace('-001', '-' + String(100 + i)) });
  }
  ev(g, 'GAME.state.money.journalDroppedDay = 214;');
  ev(g, `rent379Restore(${JSON.stringify({
    v: 1, seq: 999, engagedDay: 214, entries: [...clones, good] })})`);
  st = J(g, 'GAME.state.cross.rent379');
  expect(st.entries.length).toBeGreaterThan(60);
  expect(st.stores['1'].lastDay).toBe(214);
});
