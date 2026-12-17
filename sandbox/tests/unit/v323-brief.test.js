/* v3.23 界面组 C：老板今日三件事晨间简报卡（morning-brief.js）。
 * 只读现账排三件事：读不到不摆不编数、点件直达现有页面、
 * 要紧程度有文字标签、触控 44px、减少动态直换。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'morning-brief.js'), 'utf8');
const ARCH_WORDS = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;
/* 今日定在第 214 天 = 2026年12月3日（store.js 日历锚点） */
const TODAY = 214;

function baseState() {
  return {
    time: { day: TODAY, min: 540 },
    money: { cash: 265700, loan: 1800000, journalDaily: {} },
    stores: { total: 8, list: [
      { id: 1, name: '行无疆·广州1店', status: '营业中', area: 220 },
      { id: 2, name: '行无疆·上海1店', status: '营业中', area: 260 } ] },
    approvals: { list: [
      { id: 1, status: '待审批', dept: '供应链中心', title: 'Q4 肉类批量采购', amount: 28600 },
      { id: 2, status: '待审批', dept: '拓展建设中心', title: '杭州湖滨店装修', amount: 320000 },
      { id: 3, status: '已批准', dept: '财务管理中心', title: '旧单', amount: 999999 } ], held: {} },
    cross: { law: { licenses: [
      { id: 'lic-1-food', storeId: 1, storeName: '行无疆·广州1店', type: 'food',
        expiryDay: TODAY - 3, status: '已过期' },
      { id: 'lic-2-fire', storeId: 2, storeName: '行无疆·上海1店', type: 'fire',
        expiryDay: TODAY + 200, status: '有效' } ] } },
    scfinance: { notes: [], payTerms: { tier: 'standard', entries: [
      { id: 'pay-1', supName: '白云肉联食品', amount: 45000, penaltyOwed: 120,
        dueDay: TODAY - 2, status: '逾期' },
      { id: 'pay-2', supName: '江南果菜批发', amount: 9200, penaltyOwed: 0,
        dueDay: TODAY + 30, status: '待付' },
      { id: 'pay-3', supName: '已付清的', amount: 5000, penaltyOwed: 0,
        dueDay: TODAY + 1, status: '已付' } ] } },
  };
}
function fakeEl(tag) {
  const el = {
    tagName: (tag || 'div').toUpperCase(), id: '', innerHTML: '', textContent: '',
    children: [], parentNode: null, firstChild: null, _listeners: {},
    appendChild(c) { c.parentNode = el; el.children.push(c); el.firstChild = el.children[0]; return c; },
    insertBefore(c, ref) { c.parentNode = el; el.children.unshift(c); el.firstChild = el.children[0]; return c; },
    removeChild(c) { el.children = el.children.filter(x => x !== c); el.firstChild = el.children[0] || null; return c; },
    addEventListener(t, fn) { el._listeners[t] = fn; },
    querySelector() { return null; }, querySelectorAll() { return []; },
  };
  return el;
}
function load(mut) {
  const head = fakeEl('head');
  const document = {
    head, createElement: t => fakeEl(t),
    getElementById: id => head.children.find(c => c.id === id) || null,
  };
  const ctx = { console, document, setTimeout, clearTimeout };
  ctx.window = ctx;
  ctx.GAME = { state: baseState() };
  ctx.SIM = { lastSettle: { day: TODAY - 1, rev: 186400, profit: 21300,
    warnCount: 1, topStore: '行无疆·广州1店' } };
  ctx.LAW_LICENSE_TYPES = { food: { label: '食品经营许可证' }, fire: { label: '消防年检' } };
  ctx.propLeaseOf = s => ({ mode: 'lease', endDay: TODAY + 20, monthlyRent: 38000 });
  if (mut) mut(ctx);
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'morning-brief.js' });
  return ctx;
}
const view = ctx => JSON.parse(runInContext('JSON.stringify(morningBriefView())', ctx));

test('聚合真账：现金/昨日/待审批件数对得上，三件事按要紧排且只摆三件', () => {
  const v = view(load());
  expect(v.dateTxt).toBe('2026年12月3日');
  expect(v.cash).toBe(265700);
  expect(v.yesterday.rev).toBe(186400);
  expect(v.yesterday.profit).toBe(21300);
  expect(v.apprCount).toBe(2); // 已批准的不算等着批
  expect(v.items.length).toBe(3);
  // 证照已过期 > 应付已逾期 > 租约临近到期；待审批与昨日账被挤到三件外
  expect(v.items.map(i => i.kind)).toEqual(['license', 'payable', 'lease']);
  expect(v.items[0].level).toBe('最要紧');
  expect(v.items[0].title).toContain('行无疆·广州1店');
  expect(v.items[0].title).toContain('食品经营许可证');
  expect(v.items[0].detail).toContain('2026年11月30日'); // 到期日写年月日
  // 应付只算逾期那笔含罚息，30 天后与已付的不进临近合计
  expect(v.items[1].detail).toContain('¥45,120');
  expect(v.items[1].detail).toContain('白云肉联食品');
  expect(v.items[2].detail).toContain('2026年12月23日');
  expect(v.items[2].detail).toContain('共有 2 家店');
});

test('待审批排位认最大一单，票据与货款应付合在一件里算', () => {
  const ctx = load(c => {
    c.GAME.state.cross.law.licenses = [];
    c.propLeaseOf = () => ({ mode: 'owned', endDay: TODAY + 5 }); // 自有铺面不算租约到期
    c.GAME.state.scfinance.notes = [
      { supName: '珠江水产', amount: 100000, penaltyOwed: 0, dueDay: TODAY + 3, status: '未到期' },
      { supName: '已兑付的', amount: 777777, penaltyOwed: 0, dueDay: TODAY + 1, status: '已兑付' } ];
  });
  const v = view(ctx);
  expect(v.items.map(i => i.kind)).toEqual(['payable', 'appr', 'yesterday']);
  expect(v.items[0].detail).toContain('共 2 笔');
  expect(v.items[0].detail).toContain('¥145,120'); // 45120 + 100000，已兑付不算
  expect(v.items[1].title).toContain('2 件');
  expect(v.items[1].detail).toContain('杭州湖滨店装修');
  expect(v.items[1].detail).toContain('¥320,000');
});

test('读不到的项整项不摆：无日结无总账无审批列表时不编数', () => {
  const ctx = load(c => {
    c.SIM = { lastSettle: { day: TODAY - 5, rev: 999999, profit: 1 } }; // 不是昨天的日结不冒充昨日
    c.GAME.state.approvals.list = null; // 还没摆出来，不替它播种
    c.GAME.state.cross = {};
    delete c.GAME.state.scfinance;
    delete c.propLeaseOf;
  });
  const v = view(ctx);
  expect(v.yesterday).toBeNull();
  expect(v.apprCount).toBeNull();
  expect(v.items.map(i => i.kind)).toEqual(['cash']); // 只剩读得到的现金一件
  const html = runInContext('morningBriefHTML()', ctx);
  expect(html).toContain('账上现金');
  expect(html).not.toContain('昨日营收');
  expect(html).not.toContain('等着批的单子');
  expect(html).toContain('其余照常经营');
});

test('昨日营收退到总账科目：rev_store + rev_dlv 净额折元', () => {
  const ctx = load(c => {
    c.SIM = { lastSettle: null };
    c.GAME.state.money.journalDaily = { [TODAY - 1]: { inC: 0, outC: 0, byAcct: {
      rev_store: { inC: 15000000, outC: 200000 }, rev_dlv: { inC: 3640000, outC: 0 },
      rent: { inC: 0, outC: 900000 } } } };
  });
  const v = view(ctx);
  expect(v.yesterday.rev).toBe(184400); // (150000-2000+36400)，房租科目不混进营收
  expect(v.yesterday.profit).toBeNull(); // 总账只给营收，不编净利
});

test('只读零变化：看卡、挂卡都不动任何账，空账体面空态', () => {
  const ctx = load();
  const before = JSON.stringify(ctx.GAME.state);
  const host = fakeEl('div'); ctx.__host = host;
  expect(runInContext('morningBriefMount(__host)', ctx)).toBe(true);
  runInContext('morningBriefView(); morningBriefHTML()', ctx);
  expect(JSON.stringify(ctx.GAME.state)).toBe(before);
  expect(host.children.length).toBe(1);
  expect(host.children[0].innerHTML).toContain('老板今日三件事');
  // 什么账都没有：不摆数字，话说清
  const empty = load(c => { c.GAME = { state: { time: { day: TODAY } } }; c.SIM = null; });
  const html = runInContext('morningBriefHTML()', empty);
  expect(html).toContain('账目还没摆上桌');
  expect(html).not.toContain('¥');
  expect(runInContext('morningBriefMount(null)', empty)).toBe(false);
});

test('卡面规矩：文字标签与名次、44px、减少动态直换、无实现词无裸天数、转义', () => {
  const ctx = load(c => {
    c.GAME.state.cross.law.licenses[0].storeName = '<script>x</script>店';
  });
  const html = runInContext('morningBriefHTML()', ctx);
  const css = runInContext('MORNING_BRIEF_CSS', ctx);
  for (const s of ['老板今日三件事', '2026年12月3日', '第一件', '第二件', '第三件',
    '最要紧', '去办 ›', 'data-mb-go="license"', 'data-mb-go="payable"',
    'data-mb-go="lease"', 'aria-label="第一件，最要紧：'])
    expect(html).toContain(s);
  expect(html).not.toContain('<script>x</script>');
  expect(html).toContain('&lt;script&gt;');
  expect(html).not.toMatch(ARCH_WORDS);
  expect(html).not.toMatch(/第\s*\d+\s*天/);
  expect(css).toContain('min-height:44px');
  expect(css).toContain('@media (prefers-reduced-motion:reduce)');
  expect(css).toContain('transition:none');
  expect(css).toContain(':focus-visible');
  expect(css).not.toContain('outline:none');
  expect((css.match(/{/g) || []).length).toBe((css.match(/}/g) || []).length);
});

test('点件直达现有页面：审批/法务/拓展/财务/经营分析/门店各走各路', () => {
  const calls = [];
  const ctx = load(c => {
    c.immJumpTo = t => { calls.push(['immJumpTo', t]); return true; };
    c.openSheet = (k, t) => calls.push(['openSheet', k, t]);
    c.renderSection = (k, t) => calls.push(['renderSection', k, t]);
    c.deptById = id => ({ id, name: id });
    c.$ = () => ({});
    c.deptWorkbench = (B, d, ix) => calls.push(['deptWorkbench', d.id, ix]);
  });
  for (const k of ['appr', 'license', 'lease', 'payable', 'yesterday', 'stopped'])
    expect(runInContext(`morningBriefGo('${k}')`, ctx)).toBe(true);
  expect(calls).toContainEqual(['immJumpTo', 'appr']);
  expect(calls).toContainEqual(['immJumpTo', 'finance']);
  expect(calls).toContainEqual(['deptWorkbench', 'law', 0]);
  expect(calls).toContainEqual(['deptWorkbench', 'exp', 0]);
  expect(calls).toContainEqual(['openSheet', 'analysis', '经营分析']);
  expect(calls).toContainEqual(['openSheet', 'stores', '门店总览']);
  expect(runInContext("morningBriefGo('不存在的')", ctx)).toBe(false);
  // 导航不在场也不报错
  const bare = load();
  expect(runInContext("morningBriefGo('license')", bare)).toBe(false);
});

test('挂载点选走真实绑定，样式只装一次；现金盖不住应付时排到前面', () => {
  const calls = [];
  const ctx = load(c => {
    c.GAME.state.money.cash = 10000; // 盖不住逾期应付 45120
    c.immJumpTo = t => { calls.push(t); return true; };
  });
  const v = view(ctx);
  expect(v.items.map(i => i.kind)).toEqual(['license', 'payable', 'cash']);
  expect(v.items[2].title).toContain('盖不住');
  expect(v.items[2].detail).toContain('差 ¥35,120');
  const host = fakeEl('div'); ctx.__host = host;
  runInContext('morningBriefMount(__host); morningBriefMount(__host)', ctx);
  expect(ctx.document.head.children.filter(x => x.id === 'mbStyle').length).toBe(1);
  const btn = { getAttribute: () => 'payable' };
  host._listeners.click({ target: { closest: () => btn } });
  expect(calls).toEqual(['finance']);
  // 平安无事时用昨日账与现金垫底，明说留意不装紧急
  const calm = load(c => {
    c.GAME.state.cross.law.licenses = [];
    c.GAME.state.scfinance = { notes: [], payTerms: { entries: [] } };
    c.GAME.state.approvals.list = [];
    c.propLeaseOf = () => ({ mode: 'lease', endDay: TODAY + 400 });
    c.SIM.lastSettle.warnCount = 0;
  });
  const cv = view(calm);
  expect(cv.items.map(i => i.kind)).toEqual(['yesterday', 'cash']);
  expect(cv.items.every(i => i.level === '留意')).toBe(true);
});
