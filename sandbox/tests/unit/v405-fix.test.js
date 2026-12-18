/* twin v4.05 全面深查修复回归：版本正则通用、六链
 * 两步确认串与创始人确认不自动、退款正数认账、分母
 * 堂食营收流水、六链跨链去重两两补齐、物件总册后
 * 续批次样本补齐同味同号、最后一张与回到刚才看的
 * 卡回写共用当前卡、副标题一句游戏事实与样子细致
 * 程度说法、无有事卡钮真禁用、设计文档历史与截图
 * 脚本镜像齐全。 */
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

const CHAINS = ['402a', '402b', '403a', '403b', '404a', '404b'];
/* 每条链自己的花费摘要与金额（元），六条同账各认各的 */
const OWN = {
  '402a': ['打包耗材', 1100], '402b': ['团餐预订', 1200],
  '403a': ['停车券', 1300], '403b': ['招牌灯箱维护', 1400],
  '404a': ['儿童餐赠品', 1500], '404b': ['保洁外包', 1600],
};
function chainGame(cid, extraJournal) {
  const g = createGameWithNewMods();
  load(g, 'ledger.js');
  load(g, `chain${cid}.js`);
  const journal = Object.values(OWN).map(([memo, yuan]) => ({
    day: 212, acct: 'misc', amountC: -yuan * 100,
    memo: `${memo} 行无疆·天河店`, bizRef: { type: 'store', id: 1 },
  }));
  journal.push({ day: 212, acct: 'rev_store', amountC: 20000000,
    memo: '门店营收 行无疆·天河店', bizRef: { type: 'store', id: 1 } });
  (extraJournal || []).forEach(e => journal.push(e));
  ev(g, `
  GAME.state.money.cash = 500000;
  GAME.state.time.day = 214; GAME.state.time.min = 12 * 60 + 30;
  GAME.state.stores.list = [
    { id: 1, name: '行无疆·天河店', city: '广州', zone: '天河',
      kind: '正餐', mgr: '陈店长', status: '营业中', seats: 64,
      staff: 20, rating: 4.3, health: 82, revenue: 8000,
      lastDay: { revenue: 8600, orders: 240, netProfit: 1200 } } ];
  GAME.state.money.journal = ${JSON.stringify(journal)};`);
  return g;
}

test('版本正则通用：v389 测试不再写死 v3', () => {
  const src = read('tests/unit/v389-fix.test.js');
  expect(src).toContain(String.raw`'v\d+\.\d+'`);
  expect(src).not.toContain(String.raw`'v3\.\d+'`);
});

test('六链去重两两补齐：同账六笔各认各的，分母堂食营收流水', () => {
  for (const cid of CHAINS) {
    const g = chainGame(cid);
    const v = J(g, `chain${cid}View(1)`);
    expect(v.sel.deductYuan, cid).toBe(OWN[cid][1]);
    expect(v.sel.deductCount, cid).toBe(1);
    expect(v.sel.monthRevYuan, cid).toBe(200000);
    const html = ev(g, `chain${cid}CardHTML()`);
    expect(html, cid).toContain('堂食营收流水');
    expect(html, cid).not.toContain('全店营收');
    /* 副标题一句游戏事实，不再功能清单式枚举 */
    expect(html, cid).not.toContain('作对照、每单到手多少');
    expect(html, cid).not.toContain('门店毛利还剩多少、传到集团现金多少');
    expect(html, cid).not.toContain('总部运营把');
    const src = read(`chain${cid}.js`);
    expect(src, cid).not.toContain('全店营收');
    expect(src, cid).toContain('堂食营收流水');
  }
});

test('退款正数认账：退回来的钱单列并冲减花费，不当营收', () => {
  const g = chainGame('402a', [
    { day: 213, acct: 'misc', amountC: 300000,
      memo: '打包耗材退回', bizRef: { type: 'store', id: 1 } },
  ]);
  const v = J(g, 'chain402aView(1)');
  expect(v.sel.refundYuan).toBe(3000);
  expect(v.sel.refundCount).toBe(1);
  expect(v.sel.deductYuan).toBeNull(); // v4.25净额口径：退款3000冲减花费1100后为负，照暂缺摆，退回单列3000
  expect(v.sel.monthRevYuan).toBe(200000);
  for (const cid of CHAINS) {
    const src = read(`chain${cid}.js`);
    expect(src, cid).toContain('var isRefund = amtC > 0 &&');
    expect(src, cid).toContain('rec.refundYuan += _amt425;');
  }
});

test('两步确认串：没先问就确认当没确认，问完照数确认才办', () => {
  const g = chainGame('402a');
  const direct = J(g, `chain402aHelp(1, 'prep', true)`);
  expect(direct.ok).toBe(false);
  expect(direct.needConfirm).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const yes = J(g, `chain402aHelp(1, 'prep', true)`);
  expect(yes.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - yes.totalYuan);
  /* 换一家/换一件的确认串对不上，同样先问 */
  const g2 = chainGame('403a');
  J(g2, `chain403aHelp(1, 'prep')`);
  const wrong = J(g2, `chain403aHelp(1, 'care', true)`);
  expect(wrong.ok).toBe(false);
  expect(wrong.needConfirm).toBe(true);
  expect(ev(g2, 'GAME.state.money.cash')).toBe(500000);
});

test('Act 不自动创始人确认：arg 显式带了才算', () => {
  const g = chainGame('402a');
  ev(g, `var governanceMajorExecuteGate = function (kind, fee, opts) {
    return opts && opts.founderConfirmed === true ? null
      : { needFounderConfirm: true, reason: '这件大事须你亲手拍板' }; };`);
  const ask = J(g, `chain402aAct('prep', 1)`);
  expect(ask.needConfirm).toBe(true);
  const gated = J(g, `chain402aAct('prep', 1, true)`);
  expect(gated.ok).toBe(false);
  expect(gated.reason).toBe('gate');
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000);
  const yes = J(g,
    `chain402aAct('prep', { storeId: 1, founderConfirmed: true }, true)`);
  expect(yes.ok).toBe(true);
  expect(ev(g, 'GAME.state.money.cash')).toBe(500000 - yes.totalYuan);
  for (const cid of CHAINS) {
    const src = read(`chain${cid}.js`);
    expect(src, cid).not.toContain(
      '{ founderConfirmed: confirmed === true }');
    expect(src, cid).toContain('arg.founderConfirmed === true');
  }
});

test('物件总册后续批次样本补齐，样子细致程度说法', () => {
  expect(read('asset402.js')).toContain(
    "typeof ASSET403_SAMPLE !== 'undefined'");
  expect(read('asset402.js')).toContain(
    "typeof ASSET404_SAMPLE !== 'undefined'");
  expect(read('asset403.js')).toContain(
    "typeof ASSET404_SAMPLE !== 'undefined'");
  for (const cid of ['403', '404']) {
    const src = read(`asset${cid}.js`);
    expect(src, cid).not.toContain('精度档');
    expect(src, cid).toContain('样子细致程度');
    expect(src, cid).not.toContain('不擅自改档');
  }
});

/* ---- ui404 回写与 ui402/403/404 真禁用：假 DOM ---- */
function fakeEl(tag) {
  const el = { tagName: (tag || 'div').toUpperCase(), id: '',
    className: '', textContent: '', children: [], style: {},
    attrs: {}, listeners: {}, parentNode: null, dataset: {},
    offsetHeight: 0, offsetWidth: 0, offsetTop: 0, scrollTop: 0,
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
    setAttribute(k, v) { el.attrs[k] = v; },
    getAttribute(k) { return k in el.attrs ? el.attrs[k] : null; },
    removeAttribute(k) { delete el.attrs[k]; },
    addEventListener(t, fn) {
      (el.listeners[t] = el.listeners[t] || []).push(fn);
    },
    fire(t, ev) {
      (el.listeners[t] || []).slice().forEach(fn => fn(ev || {}));
    },
    click() { el.fire('click'); },
    focus() { el.focused = true; },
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
function loadUi404() {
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
    querySelectorAll: () => [] };
  const ctx = { console, document, setTimeout, setInterval: () => 0 };
  createContext(ctx);
  runInContext(read('ui404.js'), ctx, { filename: 'ui404.js' });
  return { ctx, sheetBody, bar, inner };
}

test('ui404 回写：最后一张与回到刚才看的卡同步当前卡', () => {
  const { ctx, sheetBody, inner } = loadUi404();
  const c1 = uiCard('moneyBox', '钱账一屏', '账目清爽');
  const c2 = uiCard('opsBox', '门店急事', '有待处理');
  const c3 = uiCard('equipBox', '冷柜故障', '冷柜故障待修');
  [c1, c2, c3].forEach(c => sheetBody.appendChild(c));
  const lastBtn = fakeEl('button'); lastBtn.id = 'ui398LastBtn';
  const backBtn = fakeEl('button'); backBtn.id = 'ui392BackBtn';
  inner.appendChild(lastBtn); inner.appendChild(backBtn);
  ctx._ui403Current = null; ctx._ui402Current = null;
  ctx.ui403Current = () => null; ctx.ui402Current = () => null;
  ctx._ui403PaintBtn = () => {}; ctx._ui402PaintBtn = () => {};
  runInContext('ui404Mount()', ctx);
  /* 点本摊最后一张：跳到的冷柜故障成共用当前卡 */
  lastBtn.click();
  expect(runInContext('ui404Current()', ctx).id).toBe('equipBox');
  expect(ctx._ui403Current.id).toBe('equipBox');
  expect(ctx._ui402Current.id).toBe('equipBox');
  /* 点回到刚才看的卡：照它记着的那张同步 */
  ctx._ui392FindLast = () => ({ card: c1, id: 'moneyBox',
    title: '钱账一屏', away: false });
  backBtn.click();
  expect(runInContext('ui404Current()', ctx).id).toBe('moneyBox');
  expect(ctx._ui403Current.id).toBe('moneyBox');
  /* 刚才看的卡没摆出来时那钮没跳，当前卡不动 */
  ctx._ui392FindLast = () => ({ card: c2, id: 'opsBox',
    title: '门店急事', away: true });
  backBtn.click();
  expect(runInContext('ui404Current()', ctx).id).toBe('moneyBox');
});

test('无有事卡钮真禁用：disabled 属性跟着有事没事走', () => {
  for (const cid of ['402', '403', '404']) {
    const src = read(`ui${cid}.js`);
    expect(src, cid).toContain('btn.disabled = !hit;');
    expect(src, cid).toContain("btn.setAttribute('disabled', '');");
    expect(src, cid).toContain("btn.removeAttribute('disabled')");
  }
  const { ctx, sheetBody, inner } = loadUi404();
  sheetBody.appendChild(uiCard('moneyBox', '钱账一屏', '账目清爽'));
  runInContext('ui404Mount()', ctx);
  const btn = inner.querySelectorAll('#ui404LastBusyBtn')[0];
  expect(btn.attrs['aria-disabled']).toBe('true');
  expect(btn.disabled).toBe(true);
  expect(btn.attrs.disabled).toBe('');
  sheetBody.appendChild(uiCard('opsBox', '门店急事', '有待处理'));
  runInContext('_ui404Sync()', ctx);
  expect(btn.attrs['aria-disabled']).toBe('false');
  expect(btn.disabled).toBe(false);
  expect('disabled' in btn.attrs).toBe(false);
});

test('设计文档历史与截图脚本镜像齐全，INDEX 降序', () => {
  const dh = path.join(SB, '..', 'design-history');
  for (const v of ['v402', 'v403', 'v404']) {
    expect(fs.existsSync(path.join(dh, v)), v).toBe(true);
  }
  expect(fs.existsSync(path.join(dh, 'V390-DESIGN.md'))).toBe(false);
  const idx = fs.readFileSync(path.join(dh, 'INDEX.md'), 'utf8');
  const vers = [...idx.matchAll(/^## v(\d+)\.(\d+)/gm)]
    .map(m => +m[1] * 100 + +m[2]);
  expect(vers[0]).toBeGreaterThanOrEqual(429);
  expect(vers).toContain(427);
  expect(vers).toContain(428);
  expect(vers).toEqual([...vers].sort((a, b) => b - a));
  const repo = path.join(SB, '..', '..', 'twin-repo');
  for (const f of ['v402-main-shot.mjs', 'v403-main-shot.mjs']) {
    expect(fs.existsSync(path.join(repo, 'sandbox', f)), f).toBe(true);
  }
  expect(fs.readFileSync(path.join(repo, 'design-history', 'INDEX.md'),
    'utf8')).toBe(idx);
});
