/* twin v4.09 全面深查修复回归：六链本链词优先与跨链
 * 让行、消防维保限定、退款退货正负口径与营收排除、
 * 两步确认串绑金额日子当时样子、名单徽标与清标记
 * 计数范围、展开名单滚到眼前、焦点救援下一张、跳
 * 卡失败不记看过、看过读屏名与长卡名全名、物件总
 * 册后续批次样本补齐与复核层册外赛道/空赛道/无编
 * 号坏编号计入对不上。 */
import { test, expect } from 'vitest';
import { runInContext, createContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { ev } from './tests/unit/harness.js';
import { createGameWithNewMods } from './tests/unit/newmods-harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const read = f => fs.readFileSync(path.join(SB, f), 'utf8');
const load = (g, f) => runInContext(read(f), g, { filename: f });
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

const CHAINS = ['406a', '406b', '407a', '407b', '408a', '408b'];
const OWN = {
  '406a': '保温箱', '406b': '绿植', '407a': '消防',
  '407b': '工服', '408a': '油烟', '408b': '餐具',
};
const entry = (memo, yuan, acct) => ({
  day: 212, acct: acct || 'misc', amountC: Math.round(yuan * 100),
  memo, bizRef: { type: 'store', id: 1 },
});
function chainGame(cids, journal) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  (Array.isArray(cids) ? cids : [cids]).forEach(cid => load(g, `chain${cid}.js`));
  const rows = (journal || []).concat([
    entry('门店营收 行无疆·天河店', 200000, 'rev_store'),
  ]);
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } } ];
  GAME.state.money.journal = ${JSON.stringify(rows)};`);
  return g;
}
const sel = (g, cid) => J(g, `chain${cid}View(1)`).sel;

test('本链词优先：摘要顺带写别条链的词不整笔丢弃，六链各认各的', () => {
  const memo = '保温箱绿植消防工服油烟餐具一并办';
  const g = chainGame(CHAINS, [entry(memo, -1234)]);
  for (const cid of CHAINS) {
    expect(sel(g, cid).deductYuan, cid).toBe(1234);
    expect(sel(g, cid).deductCount, cid).toBe(1);
  }
});

test('408a 餐具碗碟破损更换不进油烟账，408b 油烟净化器烟道清洗不进餐具账', () => {
  const g1 = chainGame(['408a', '408b'], [
    entry('餐具补购', -100), entry('碗碟补购', -200),
    entry('破损更换', -400),
  ]);
  expect(sel(g1, '408a').deductYuan).toBeNull();
  expect(sel(g1, '408b').deductYuan).toBe(700);
  const g2 = chainGame(['408a', '408b'], [
    entry('油烟清洗', -100), entry('净化器滤芯', -200),
    entry('烟道清洗费', -400),
  ]);
  expect(sel(g2, '408b').deductYuan).toBeNull();
  expect(sel(g2, '408a').deductYuan).toBe(700);
  expect(read('chain408a.js')).toContain(
    'var isOil = /(油烟|净化器|烟道清洗)/.test(memo);');
});

test('407a 裸维保不进消防：净化维保让行，消防维保灭火器维保照认', () => {
  const g = chainGame(['407a', '408a'], [
    entry('净化维保', -900),
    entry('油烟净化维保', -800),
    entry('消防维保', -100), entry('灭火器维保', -200),
    entry('消防检修', -400), entry('灭火器更换', -800),
  ]);
  expect(sel(g, '407a').deductYuan).toBe(1500);
  expect(sel(g, '408a').deductYuan).toBe(800);
  const only = chainGame('407a', [entry('净化维保', -900)]);
  expect(sel(only, '407a').deductYuan).toBeNull();
  expect(read('chain407a.js')).toContain(
    'var isFire = /(消防|灭火器|消防维保|灭火器维保)/.test(memo);');
});

test('餐具洗消消毒让餐具洗消那条，餐具洗涤让工服洗涤那条，408b 不双计', () => {
  const g = chainGame(['408b', '399b'], [
    entry('餐具洗消', -300), entry('餐具消毒', -200),
  ]);
  expect(sel(g, '408b').deductYuan).toBeNull();
  expect(sel(g, '399b').deductYuan).toBe(500);
  const g2 = chainGame(['408b', '407b'], [
    entry('餐具洗涤', -260), entry('碗碟洗涤', -140),
  ]);
  expect(sel(g2, '408b').deductYuan).toBeNull();
  expect(sel(g2, '407b').deductYuan).toBe(400);
});

test('退款退货口径：正额单列不进营收，负额不进花费也不计退款，406b 补退货', () => {
  for (const cid of CHAINS) {
    const own = OWN[cid];
    const g = chainGame(cid, [
      entry(`${own}花费`, -1000),
      entry(`${own}退款冲正`, -500),
      entry(`${own}退货冲正`, -200),
      entry(`${own}退货`, 300, 'rev_store'),
      entry('门店退款', 40000, 'rev_store'),
      entry('食材退款', -700, 'food'),
    ]);
    const s = sel(g, cid);
    expect(s.deductYuan, cid).toBe(1000);
    expect(s.refundYuan, cid).toBe(300);
    expect(s.refundCount, cid).toBe(1);
    expect(s.monthRevYuan, cid).toBe(200000);
    expect(s.foodYuan, cid).toBeNull();
  }
});

test('确认串绑金额日子当时样子：旧串拒绝重确认，整串对上才办，界面传串', () => {
  for (const cid of CHAINS) {
    const g = chainGame(cid, [entry(`${OWN[cid]}花费`, -2000)]);
    const direct = J(g, `chain${cid}Help(1, 'prep', 'prep:1:1:214:paying')`);
    expect(direct.needConfirm, cid).toBe(true);
    expect(ev(g, 'GAME.state.money.cash'), cid).toBe(500000);
    const ask = J(g, `chain${cid}Help(1, 'prep')`);
    expect(ask.needConfirm, cid).toBe(true);
    expect(ask.confirmed, cid).toMatch(
      new RegExp(`^prep:1:${ask.totalYuan}:214:(heavy|paying|calm):\\{.*\\}:500000$`));
    expect(ask.confirmKey, cid).toBe(ask.confirmed);
    const old = J(g,
      `chain${cid}Help(1, 'prep', ${JSON.stringify(`prep:1:${ask.totalYuan}`)})`);
    expect(old.ok, cid).toBe(false);
    expect(old.needConfirm, cid).toBe(true);
    expect(old.msg, cid).toContain('对不上了');
    expect(ev(g, 'GAME.state.money.cash'), cid).toBe(500000);
    const yes = J(g,
      `chain${cid}Help(1, 'prep', ${JSON.stringify(old.confirmed)})`);
    expect(yes.ok, cid).toBe(true);
    expect(ev(g, 'GAME.state.money.cash'), cid)
      .toBe(500000 - yes.totalYuan);
    const src = read(`chain${cid}.js`);
    expect(src, cid).toContain(
      `chain${cid}Help(decode(parts[2]), parts[1], _ch${cid}Confirm,`);
    expect(src, cid).toContain("typeof confirmed === 'string'");
  }
});

test('确认串隔日或样子变了拒绝：重确认照新串才办，钱不先动', () => {
  const g = chainGame('406a', [entry('保温箱花费', -2000)]);
  const ask = J(g, `chain406aHelp(1, 'prep')`);
  ev(g, 'GAME.state.time.day = 215;');
  const stale = J(g,
    `chain406aHelp(1, 'prep', ${JSON.stringify(ask.confirmed)})`);
  expect(stale.ok).toBe(false);
  expect(stale.needConfirm).toBe(true);
  expect(stale.confirmed).toContain(':215:');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const yes = J(g,
    `chain406aHelp(1, 'prep', ${JSON.stringify(stale.confirmed)})`);
  expect(yes.ok).toBe(true);

  const g2 = chainGame('408a', [entry('油烟花费', -2000)]);
  const ask2 = J(g2, `chain408aHelp(1, 'prep')`);
  expect(ask2.confirmed).toContain(':paying');
  ev(g2, `GAME.state.money.journal.push(
    { day: 213, acct: 'misc', amountC: -900000,
      memo: '油烟清洗', bizRef: { type: 'store', id: 1 } });`);
  const drift = J(g2,
    `chain408aHelp(1, 'prep', ${JSON.stringify(ask2.confirmed)})`);
  expect(drift.ok).toBe(false);
  expect(drift.needConfirm).toBe(true);
  expect(drift.confirmed).toContain(':heavy');
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
  const yes2 = J(g2,
    `chain408aAct('prep', 1, ${JSON.stringify(drift.confirmed)})`);
  expect(yes2.ok).toBe(true);
});

/* ---- ui406/407/408：假 DOM ---- */
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    offsetHeight: 10, offsetWidth: 10, offsetTop: 0, scrollTop: 0,
    appendChild(c) { c.parentNode = el; el.children.push(c); return c; },
    insertBefore(c, ref) {
      const i = ref ? el.children.indexOf(ref) : -1;
      if (c.parentNode) {
        const j = c.parentNode.children.indexOf(c);
        if (j >= 0) c.parentNode.children.splice(j, 1);
      }
      if (i >= 0) el.children.splice(i, 0, c); else el.children.push(c);
      c.parentNode = el; return c;
    },
    removeChild(c) {
      const j = el.children.indexOf(c);
      if (j >= 0) el.children.splice(j, 1);
      c.parentNode = null; return c;
    },
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    click() { el.fire('click', { target: el }); },
    focus(opts) { el.focused = true; el.focusOpts = opts; },
    scrollIntoView(opts) { el.scrolled = opts || true; },
    querySelectorAll(sel) {
      const out = [];
      const walk = node => {
        for (const c of node.children) {
          if (sel[0] === '#' ? c.id === sel.slice(1)
              : String(c.tagName).toLowerCase() === sel.toLowerCase()) {
            out.push(c);
          }
          walk(c);
        }
      };
      walk(el); return out;
    },
    querySelector(sel) { return el.querySelectorAll(sel)[0] || null; },
  };
  Object.defineProperty(el, 'nextSibling', {
    get: () => {
      if (!el.parentNode) return null;
      const sibs = el.parentNode.children;
      return sibs[sibs.indexOf(el) + 1] || null;
    } });
  return el;
}
function uiCard(id, title, body) {
  const c = fakeEl('div'); c.id = id;
  const inner = fakeEl('div'); inner.className = 'miniCard';
  const h = fakeEl('h4'); h.textContent = title; inner.appendChild(h);
  const b = fakeEl('div'); b.textContent = body || '正文';
  inner.appendChild(b); c.appendChild(inner);
  c.textContent = title + (body || '正文');
  return c;
}
function loadUi() {
  const head = fakeEl('head');
  const sheetBody = fakeEl('div'); sheetBody.id = 'sheetBody';
  const bar = fakeEl('div'); bar.id = 'hqsplit370Bar';
  const inner = fakeEl('div'); inner.textContent = '分组';
  bar.appendChild(inner); sheetBody.appendChild(bar);
  const find = id => (sheetBody.id === id ? sheetBody : null) ||
    sheetBody.querySelectorAll('#' + id)[0] ||
    head.children.find(c => c.id === id) || null;
  const document = { head, createElement: t => fakeEl(t),
    getElementById: find, activeElement: null,
    querySelectorAll: sel => sheetBody.querySelectorAll(sel) };
  const ctx = { console, document, setInterval: () => 0,
    setTimeout: fn => { fn(); return 0; },
    matchMedia: () => ({ matches: false }), _hqsplit370Known: {} };
  createContext(ctx);
  for (const f of ['ui406.js', 'ui407.js', 'ui408.js']) {
    runInContext(read(f), ctx, { filename: f });
  }
  const mount = () => {
    runInContext('ui406Mount()', ctx);
    runInContext('ui407Mount()', ctx);
    runInContext('ui408Mount()', ctx);
  };
  return { ctx, sheetBody, inner, mount,
    badge: () => inner.querySelectorAll('#ui406BusyBadgeBtn')[0],
    list: () => inner.querySelectorAll('#ui406BusyList')[0],
    row: () => inner.querySelectorAll('#ui407SeenRow')[0],
    unseenBtn: () => inner.querySelectorAll('#ui407UnseenBtn')[0],
    clearBtn: () => inner.querySelectorAll('#ui408ClearBtn')[0] };
}

test('计数标范围：徽标眼前有事、清标记本回看过含其他摊，看过读屏名与长卡名全名', () => {
  const u = loadUi();
  const long = '这是一张名字特别长特别长摆不下要截短的卡';
  const busy1 = uiCard('opsBox', long, '有 2 件待处理');
  const busy2 = uiCard('supplyBox', '供货告急', '牛肉缺货，赶紧补');
  const calm = uiCard('lifeBox', '街坊来信', '照常过日子');
  [busy1, busy2, calm].forEach(c => u.sheetBody.appendChild(c));
  u.mount();
  expect(u.badge().textContent).toBe('眼前有事 2 张 · 点开看哪几张');
  expect(u.badge().attrs['aria-label']).toContain('眼前有事 2 张');
  u.badge().click();
  /* 展开名单把条内名单滚到眼前 */
  expect(u.list().scrolled).toEqual({ block: 'nearest', behavior: 'smooth' });
  const chips = u.list().children;
  expect(chips[0].textContent).toContain('…');
  expect(chips[0].attrs.title).toBe(long);
  expect(chips[0].attrs['aria-label']).toContain(long);
  expect(chips[0].attrs['aria-label']).toContain('眼前有事的第 1 张，共 2 张');
  expect(chips[0].attrs['aria-label']).not.toContain('已看过');
  chips[0].click();
  expect(chips[0].attrs['aria-label']).toContain('已看过');
  expect(chips[0].attrs.title).toBe(long);
  expect(u.clearBtn().textContent)
    .toBe('清掉看过标记，重看一遍 · 本回看过 1 张（含其他摊）');
  expect(u.clearBtn().attrs['aria-label'])
    .toContain('本回看过 1 张（含其他摊）');
  expect(u.badge().textContent).toBe('眼前有事 2 张 · 收起名单');
});

test('焦点救援找被隐藏卡下一张可见卡且不滚页，最后一张落回切换钮', () => {
  const u = loadUi();
  ['opsBox', 'supplyBox', 'equipBox'].forEach((id, i) => {
    u.sheetBody.appendChild(uiCard(id, '急事卡' + (i + 1), '有待处理'));
  });
  u.mount();
  u.badge().click();
  u.unseenBtn().click();
  const chips = u.list().children;
  chips[1].focus();
  chips[1].click();
  expect(chips[1].style.display).toBe('none');
  expect(chips[0].focused).toBeUndefined();
  expect(chips[2].focused).toBe(true);
  expect(chips[2].focusOpts).toEqual({ preventScroll: true });
  chips[2].click();
  expect(chips[2].style.display).toBe('none');
  expect(u.unseenBtn().focused).toBe(true);
  expect(u.unseenBtn().focusOpts).toEqual({ preventScroll: true });
});

test('跳卡失败不记看过：卡被收走后点旧卡名钮，标记与计数不动', () => {
  const u = loadUi();
  const busy1 = uiCard('opsBox', '门店急事', '有 2 件待处理');
  const busy2 = uiCard('supplyBox', '供货告急', '牛肉缺货，赶紧补');
  [busy1, busy2].forEach(c => u.sheetBody.appendChild(c));
  u.mount();
  u.badge().click();
  const chip = u.list().children[0];
  busy1.style.display = 'none'; /* 这张被收走了，名单还没重摆 */
  chip.click();
  expect(runInContext('ui408Marks()', u.ctx)).toBe(0);
  expect(runInContext('JSON.stringify(_ui407Seen)', u.ctx)).toBe('{}');
  const counts = JSON.parse(runInContext(
    'JSON.stringify(ui407Counts())', u.ctx));
  expect(counts.seen).toBe(0);
  expect(u.clearBtn().textContent).toBe('还没看过哪张，不用清');
});

test('物件总册后续批次样本补齐至408，406/407/408 补404，前十六批不误标', () => {
  const want = {
    '402': ['406', '407', '408'], '403': ['406', '407', '408'],
    '404': ['406', '407', '408'], '406': ['404', '407', '408'],
    '407': ['404', '408'], '408': ['404'],
  };
  for (const [cid, adds] of Object.entries(want)) {
    const src = read(`asset${cid}.js`);
    const block = src.match(/var otherSamples = \[([\s\S]*?)\n  \];/)[1];
    for (const a of adds) {
      expect(block, `${cid}->${a}`).toContain(
        `typeof ASSET${a}_SAMPLE !== 'undefined'`);
    }
    expect(block, cid).not.toContain(`ASSET${cid}_SAMPLE`);
  }
  expect(read('asset408.js')).not.toContain('前十七批');
  expect(read('asset408.js')).toContain('前十六批抽样几味还没对上，十七批合计');
  expect(read('tests/unit/asset408.test.js')).not.toContain('前十七批');
});

function assetAudit(cid, entries) {
  const ctx = { console };
  createContext(ctx);
  runInContext(read(`asset${cid}.js`), ctx, { filename: `asset${cid}.js` });
  ctx.GAME = { state: { time: { day: 215 },
    inventory: { items: [] }, dishes: { menu: [], library: [] } } };
  ctx.asset384Books = () => [{ key: 'food', entries }];
  return ctx[`asset${cid}ReuseAudit`]();
}

test('复核层：赛道册外或没写赛道的抽样件计入对不上，不报都对得上', () => {
  for (const cid of ['406', '407', '408']) {
    const a = assetAudit(cid, [
      { id: 'xw-fod-veg-kelp-001', name: '海带丝', tierName: '近看细致',
        catName: '蔬菜菌菇', unit: '味', sample: true, batch: 7,
        desc: '抽样登记的一味。', tracks: ['火锅'] },
      { id: 'xw-fod-veg-orphan-001', name: '册外赛道的一味',
        tierName: '近看细致', catName: '蔬菜菌菇', unit: '味',
        sample: true, batch: 7, desc: '抽样登记的一味。',
        tracks: ['册上没有的赛道'] },
      { id: 'xw-fod-veg-notrack-001', name: '没写赛道的一味',
        tierName: '近看细致', catName: '蔬菜菌菇', unit: '味',
        sample: true, batch: 7, desc: '抽样登记的一味。', tracks: [] },
    ]);
    const names = a.cellTrackIssues.flatMap(r => r.badTrackNames);
    expect(names, cid).toContain('册外赛道的一味');
    expect(names, cid).toContain('没写赛道的一味');
    expect(a.cellTrackIssueCount, cid).toBeGreaterThanOrEqual(2);
    expect(a.text, cid).not.toContain('格内赛道清单都对得上');
    expect(a.text, cid).toContain('格有赛道清单对不上的');
  }
});

test('408 序号层：无编号坏编号计入对不上，不报无缺号', () => {
  const a = assetAudit('408', [
    { id: 'xw-fod-veg-kelp-001', name: '海带丝', tierName: '近看细致',
      catName: '蔬菜菌菇', unit: '味', sample: true, batch: 7,
      desc: '抽样登记的一味。', tracks: ['火锅'] },
    { name: '没编号的一味', tierName: '近看细致', unit: '味',
      sample: true, batch: 7, desc: '抽样登记的一味。', tracks: ['火锅'] },
    { id: '坏编号', name: '编号对不上的一味', tierName: '近看细致',
      unit: '味', sample: true, batch: 7,
      desc: '抽样登记的一味。', tracks: ['火锅'] },
  ]);
  const issue = a.cellSeqGapIssues.find(
    r => r.batch === 7 && r.track === '火锅');
  expect(issue).toBeTruthy();
  expect(issue.badIdNames).toContain('没编号的一味');
  expect(issue.badIdNames).toContain('编号对不上的一味');
  expect(issue.gaps).toEqual([]);
  expect(a.cellSeqBadIdTotal).toBeGreaterThanOrEqual(2);
  expect(a.text).not.toContain('序号从001起无缺号');
  expect(a.text).toContain('编号暂缺或对不上的');
});
