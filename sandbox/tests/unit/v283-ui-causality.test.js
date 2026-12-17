/* twin v2.83 界面组 D：账表疏密切换（immersion-ui.js）+
 * 积分白攒伤感情（member/member.js）。
 * UI：左导航「疏密」钮点一下账表行距收紧、再点恢复舒展；
 * 只挂/摘页面记号，不改字不改数、不绑按键、不落存档键，
 * 减少动态时无过渡，样式与小钮只装一次。
 * 因果：没提醒过就整批作废的积分够 5 万分时，攒分的人心里
 * 不痛快，口碑只走 addImpulse 一口落一笔（封顶、一个月最
 * 多一回）；提醒过没回来的、延期过的、零头作废、宽限期内
 * 都不伤；开局无批次零变化；作废账本身逐位照旧。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const UI_SRC = fs.readFileSync(path.join(SB, 'immersion-ui.js'), 'utf8');
const UI_BLOCK = UI_SRC.slice(UI_SRC.indexOf('/* ---------- v2.83 界面手感'),
  UI_SRC.indexOf('/* ---------- v2.82 界面手感'));
const MEMB_SRC = fs.readFileSync(path.join(SB, 'member', 'member.js'), 'utf8');
const CUST_SRC = fs.readFileSync(path.join(SB, 'customer', 'customers.js'), 'utf8');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

/* ---------- UI 装载（同 v282-ui 的假页面，精简） ---------- */
function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', title: '',
    textContent: '', innerHTML: '', style: {}, children: [], parentNode: null,
    dataset: {}, attrs: {}, _cls: new Set(), _listeners: {},
    appendChild(c) {
      if (c.parentNode) c.parentNode.removeChild(c);
      c.parentNode = el; el.children.push(c); return c;
    },
    removeChild(c) { el.children = el.children.filter(x => x !== c); c.parentNode = null; return c; },
    remove() { if (el.parentNode) el.parentNode.removeChild(el); },
    click() { el.fire('click', { target: el }); },
    querySelector() { return null; },
    querySelectorAll() { return []; },
    addEventListener(type, fn) { (el._listeners[type] = el._listeners[type] || []).push(fn); },
    removeEventListener() {},
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return el.attrs[k] != null ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    fire(type, e) { (el._listeners[type] || []).forEach(f => f(e || { target: el })); },
  };
  Object.defineProperty(el, 'className', {
    get() { return [...el._cls].join(' '); },
    set(v) { el._cls = new Set(String(v || '').split(/\s+/).filter(Boolean)); },
  });
  el.classList = {
    add(...cs) { cs.forEach(c => el._cls.add(c)); },
    remove(...cs) { cs.forEach(c => el._cls.delete(c)); },
    contains(c) { return el._cls.has(c); },
    toggle() {},
  };
  return el;
}
function loadUi() {
  const head = fakeEl('head'), body = fakeEl('body'), rail = fakeEl('nav');
  rail.id = 'rail';
  body.appendChild(rail);
  const walk = (root, out) => {
    (root.children || []).forEach(c => { out.push(c); walk(c, out); });
    return out;
  };
  const handlers = [];
  const document = {
    readyState: 'complete', head, body, documentElement: fakeEl('html'),
    createElement: t => fakeEl(t),
    getElementById: id => walk(body, []).concat(head.children).find(c => c.id === id) || null,
    querySelector: () => null,
    querySelectorAll: () => [],
    addEventListener(type, fn, capture) { handlers.push({ type, fn, capture }); },
    removeEventListener() {},
  };
  class FakeMO { observe() {} disconnect() {} }
  const ctx = {
    console, document, MutationObserver: FakeMO,
    setTimeout, clearTimeout, setInterval: () => 0, clearInterval: () => {},
    matchMedia: q => ({ matches: false, media: q }),
  };
  ctx.window = ctx;
  createContext(ctx);
  runInContext(UI_SRC, ctx, { filename: 'immersion-ui.js' });
  return { ctx, head, body, rail, handlers, document };
}
const evUi = (g, code) => runInContext(code, g.ctx);

test('UI 样式与小钮只装一次：紧凑行距、减少动态静止、不绑按键不落存档键', () => {
  const g = loadUi();
  const styles = g.head.children.filter(c => c.id === 'uiDensityStyle');
  expect(styles.length).toBe(1);
  const css = styles[0].textContent;
  expect(css).toContain('body.ui-density-compact table.pl th,body.ui-density-compact table.pl td{padding-top:2px;padding-bottom:2px');
  expect(css).toContain('@media (prefers-reduced-motion:reduce){table.pl th,table.pl td{transition:none}}');
  expect(css).not.toContain('animation');
  expect(evUi(g, 'uiInstallDensity()')).toBe(false);
  expect(g.head.children.filter(c => c.id === 'uiDensityStyle').length).toBe(1);
  const chips = g.rail.children.filter(c => c.id === 'uiDensityChip');
  expect(chips.length).toBe(1);
  expect(chips[0].innerHTML).toContain('疏密');
  expect(chips[0].title).toContain('一屏多看几行');
  expect(chips[0].getAttribute('aria-pressed')).toBe('false');
  // 本块不绑按键、不碰存档与经营状态
  expect(UI_BLOCK).not.toContain('keydown');
  expect(UI_BLOCK).not.toContain('localStorage');
  expect(UI_BLOCK).not.toContain('GAME');
  expect(UI_BLOCK).not.toMatch(ARCH_WORDS);
  expect(UI_SRC.indexOf('v2.83 界面手感')).toBeLessThan(UI_SRC.indexOf('v2.82 界面手感'));
  expect(UI_SRC.match(/function uiDensityToggle/g).length).toBe(1);
});

test('UI 点一下收紧、再点恢复：只挂记号，表里的字与数一个不动', () => {
  const g = loadUi();
  const table = fakeEl('table'); table.className = 'pl';
  const tr = fakeEl('tr');
  const td = fakeEl('td'); td.textContent = '¥9,000';
  tr.appendChild(td); table.appendChild(tr); g.body.appendChild(table);
  const chip = g.rail.children.find(c => c.id === 'uiDensityChip');
  expect(evUi(g, 'uiDensityState()')).toBe('roomy');
  expect(g.body.classList.contains('ui-density-compact')).toBe(false);
  chip.click();
  expect(evUi(g, 'uiDensityState()')).toBe('compact');
  expect(g.body.classList.contains('ui-density-compact')).toBe(true);
  expect(chip.innerHTML).toContain('紧凑');
  expect(chip.classList.contains('ui-density-on')).toBe(true);
  expect(chip.getAttribute('aria-pressed')).toBe('true');
  expect(td.textContent).toBe('¥9,000');
  chip.click();
  expect(evUi(g, 'uiDensityState()')).toBe('roomy');
  expect(g.body.classList.contains('ui-density-compact')).toBe(false);
  expect(chip.innerHTML).toContain('疏密');
  expect(chip.getAttribute('aria-pressed')).toBe('false');
  // force 同档重复调用不动样子
  expect(evUi(g, 'uiDensityToggle(true)')).toBe('density-compact');
  expect(evUi(g, 'uiDensityToggle(true)')).toBe('density-compact');
  expect(evUi(g, 'uiDensityToggle(false)')).toBe('density-roomy');
  expect(td.textContent).toBe('¥9,000');
});

/* ---------- 会员装载（同 v279-member） ---------- */
function newGame() {
  const g = createGame();
  runInContext(CUST_SRC, g, { filename: 'customers.js' });
  ev(g, 'custState()');
  runInContext(MEMB_SRC, g, { filename: 'member.js' });
  ev(g, `memberState();
    GAME.state.stores.list = [
      { id: 1, name: '行无疆·广州1店', city: '广州', health: 88, revenue: 9000, seats: 80 },
      { id: 2, name: '行无疆·深圳1店', city: '深圳', health: 87, revenue: 8000, seats: 70 }
    ];
    GAME.mut.money.earn(10000000, '积分白攒深测注资');
    GAME.state.impLog = [];
    GAME.mut.customers.addImpulse = function (s, seg, d, lag, k) { GAME.state.impLog.push({ s: s, seg: seg, d: d, lag: lag, k: k }); };`);
  return g;
}
/* 过宽限期（接管 30 天只演化不惩罚），再造一批 daysLeft 天后作废的分 */
function seedDue(g, points, daysLeft, extra) {
  ev(g, `(function () {
    var st = memberState();
    st.graceUntil = membDay() - 1;
    var lot = { day: membDay() - (MEMB_PARAMS.pointsExpireDays - ${daysLeft}), points: ${points}, left: ${points} };
    ${extra || ''}
    st.pointsLots.push(lot);
    st.points.issued += ${points};
    membPointsSyncLiability(st);
  })()`);
}
const imp = g => J(g, 'GAME.state.impLog');

test('因果：没提醒过整批作废够一笔，口碑落一笔且封顶，作废账照旧', () => {
  const g = newGame();
  const cash0 = ev(g, 'GAME.sel.cash()');
  seedDue(g, 1800000, 0); // 约 3,000 人攒着，缩放封顶
  expect(ev(g, 'membPointsExpire()')).toBe(1800000);
  const log = imp(g);
  expect(log.length).toBe(8); // 2 家店 × 4 客层，只走这一口
  expect(log.every(x => x.d < 0 && x.k === 'campaign')).toBe(true);
  const fam = log.filter(x => x.seg === 'family');
  expect(fam.map(x => x.d)).toEqual([-0.8, -0.8]); // 封顶不超
  const st = J(g, `(function () { var s = memberState(); return {
    expired: s.points.expired, liability: s.points.liabilityYuan,
    hurtRuns: s.pointsDue.totals.expireHurtRuns, hurtPoints: s.pointsDue.totals.expireHurtPoints,
    note: (s.log.filter(function (x) { return x.kind === '积分白攒了'; })[0] || {}).note || '' }; })()`);
  expect(st.expired).toBe(1800000);
  expect(st.hurtRuns).toBe(1);
  expect(st.hurtPoints).toBe(1800000);
  expect(st.note).toContain('心里不痛快');
  expect(st.note).toContain('提醒一句');
  expect(st.note).not.toMatch(ARCH_WORDS);
  expect(ev(g, 'GAME.sel.cash()')).toBe(cash0); // 不另扣钱、不另补营收
  // 同批再结一次：分已作废，不重复伤
  expect(ev(g, 'membPointsExpire()')).toBe(0);
  expect(imp(g).length).toBe(8);
});

test('因果：人数少按比例轻伤，零头作废不伤', () => {
  const g = newGame();
  seedDue(g, 60000, 0); // 约 100 人，缩放 100/3000
  ev(g, 'membPointsExpire()');
  const fam = imp(g).filter(x => x.seg === 'family');
  expect(fam.length).toBe(2);
  expect(fam[0].d).toBeCloseTo(-0.03, 2); // -0.8 × 100/3000 ≈ -0.027，四舍五入到分
  const g2 = newGame();
  seedDue(g2, 49999, 0); // 不足 5 万分，零头没人惦记
  expect(ev(g2, 'membPointsExpire()')).toBe(49999);
  expect(imp(g2).length).toBe(0);
  expect(ev(g2, 'memberState().pointsDue.totals.expireHurtRuns')).toBe(0);
});

test('因果防双计：提醒过没回来的、延期过的都不伤', () => {
  const g = newGame();
  seedDue(g, 900000, 0, 'lot.dueRemindedDay = membDay() - 20;');
  expect(ev(g, 'membPointsExpire()')).toBe(900000); // 分照样作废
  expect(imp(g).length).toBe(0); // 人家知道，是自己没来
  const g2 = newGame();
  seedDue(g2, 900000, 30); // 30 天后作废，先延期
  const r = J(g2, "membPointsDueRun('extend')");
  expect(r.ok).toBe(true);
  const impAfterExtend = imp(g2).length;
  expect(impAfterExtend).toBeGreaterThan(0); // 延期讨喜照旧
  ev(g2, 'GAME.state.time.day += 40; memberDayTick(membDay());');
  expect(ev(g2, 'memberState().points.expired')).toBe(0); // 延过的不作废
  expect(imp(g2).filter(x => x.d < 0).length).toBe(0);
});

test('因果：一个月最多伤一回，宽限期内不伤，开局零变化', () => {
  const g = newGame();
  // 开局无批次：推进与查看都不落口碑、不落伤账
  ev(g, 'memberDayTick(membDay()); membPointsDueView();');
  expect(imp(g).length).toBe(0);
  expect(ev(g, 'memberState().pointsDue.totals.expireHurtRuns')).toBe(0);
  seedDue(g, 600000, 0);
  ev(g, 'membPointsExpire()');
  expect(imp(g).length).toBe(8);
  seedDue(g, 600000, 0); // 同月第二批
  ev(g, 'GAME.state.time.day += 10; membPointsExpire();');
  expect(imp(g).length).toBe(8); // 冷却内不连伤
  seedDue(g, 600000, 0);
  ev(g, 'GAME.state.time.day += 25; membPointsExpire();'); // 距上回 35 天
  expect(imp(g).length).toBe(16);
  const g2 = newGame(); // 宽限期内（不 seedDue 的 grace 调整）
  ev(g2, `(function () { var st = memberState();
    st.pointsLots.push({ day: membDay() - MEMB_PARAMS.pointsExpireDays, points: 900000, left: 900000 });
    st.points.issued += 900000; membPointsSyncLiability(st); })()`);
  expect(ev(g2, 'membPointsExpire()')).toBe(900000);
  expect(imp(g2).length).toBe(0); // 只演化不惩罚
});

test('因果：旧档无伤账字段可读，界面明说不管它的后果', () => {
  const g = newGame();
  ev(g, `delete memberState().pointsDue.lastExpireHurtDay;
    delete memberState().pointsDue.totals.expireHurtRuns;`);
  seedDue(g, 600000, 0);
  expect(ev(g, 'membPointsExpire()')).toBe(600000);
  expect(imp(g).length).toBe(8);
  expect(ev(g, 'memberState().pointsDue.totals.expireHurtRuns')).toBe(1);
  // 台面文案：快作废卡明说白攒伤感情、提醒或延期可避开
  expect(MEMB_SRC).toContain('会员白攒了两年、心里不痛快，接下来一阵子来得会少些；提醒或延期就能避开');
  expect(MEMB_SRC.match(/function membPointsExpireHurt/g).length).toBe(1);
});
