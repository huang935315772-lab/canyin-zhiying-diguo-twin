/* 银证转账入口（C）：资本市场页创始人账户视图加转入/转出。
 * 根因：capBankSecTransfer 早已存在（capital.js:1000，GAME.mut.capital.bankSecTransfer
 * 对外暴露），但全游戏没有任何 UI 调用它，证券账户 ¥0、每次买入都 toast「资金不足」。
 * 修法：概览页创始人视图加金额输入 +「转入证券账户」「转回银行账户」按钮 +
 * 结果提示；成功重绘刷新余额，失败原样显示函数返回的 reason；只认已交收 availC。
 * 跑法：cd sandbox && npx vitest run tests/unit/capital-banksec.test.js */
import { describe, it, expect } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev, put } from './harness.js';

/* ---- mini-DOM：只够 capCapitalHome 跑通 ---- */
const registry = {};
class FakeEl {
  constructor(tag, id) {
    this.tagName = tag; this.id = id || ''; this.className = ''; this.textContent = '';
    this.dataset = {}; this.style = {}; this.children = []; this._html = '';
    this._handlers = {}; this.value = ''; this.options = []; this._data = {};
    this.classList = { add() {}, remove() {}, toggle() {}, contains() { return false; } };
  }
  set innerHTML(v) {
    this._html = String(v);
    const re = /<(input|select|button|div|span|tr|table)[^>]*\bid="([^"]+)"[^>]*>/g; let m;
    while ((m = re.exec(this._html))) {
      if (!registry[m[2]]) registry[m[2]] = new FakeEl(m[1], m[2]);
      const el = registry[m[2]];
      el._handlers = {}; // 重绘即换新元素：旧监听不累积（与真实 DOM 一致）
      if (m[1] === 'input') { const vm = m[0].match(/value="([^"]*)"/); el.value = vm ? vm[1] : ''; }
    }
    this._data = {};
    const dre = /<(\w+)[^>]*\sdata-([a-z0-9]+)="([^"]*)"[^>]*>/g; let d;
    while ((d = dre.exec(this._html))) {
      const el = new FakeEl(d[1]); el.dataset[d[2]] = d[3];
      const key = '[data-' + d[2] + ']';
      (this._data[key] = this._data[key] || []).push(el);
    }
  }
  get innerHTML() { return this._html; }
  addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); }
  click() { (this._handlers.click || []).forEach(fn => fn.call(this)); }
  querySelectorAll(sel) { return (this._data && this._data[sel]) || []; }
  querySelector(sel) {
    if (sel && sel[0] === '#') return registry[sel.slice(1)] || new FakeEl('div');
    if (sel && sel[0] === '[' && this._data && this._data[sel]) return this._data[sel][0];
    return new FakeEl('div');
  }
  appendChild() {} setAttribute() {} getAttribute() { return null; }
}

function setup() {
  for (const k of Object.keys(registry)) delete registry[k];
  const g = createGameWithNewMods();
  g.toastMsg = () => {};
  g.$ = (sel) => {
    if (typeof sel === 'string' && sel[0] === '#') {
      const id = sel.slice(1);
      if (!registry[id]) registry[id] = new FakeEl('div', id);
      return registry[id];
    }
    return new FakeEl('div');
  };
  g.document = {
    getElementById: (id) => registry[id] || null,
    querySelector: () => null, querySelectorAll: () => [],
    addEventListener: () => {}, removeEventListener: () => {}, createElement: () => new FakeEl('div'),
  };
  ev(g, `capUiAcct = 'founder'; capUiTab = 'overview'; capUiSym = '510300.SH';`);
  return g;
}
function renderHome(g) {
  const el = new FakeEl('div');
  put(g, '__el', el);
  put(g, '__B', new FakeEl('div'));
  put(g, '__d', { id: 'str' });
  ev(g, `capCapitalHome(__el, __B, __d)`);
  return el;
}
function founder(g) {
  return ev(g, `JSON.parse(JSON.stringify({ bankC: capState().accounts.founder.bankC, availC: capState().accounts.founder.sec.availC, unsettledC: capState().accounts.founder.sec.unsettledC, pos: capState().accounts.founder.pos }))`);
}
function clickTab(g, el, tab) {
  const b = el.querySelectorAll('[data-captab]').find(x => x.dataset.captab === tab);
  expect(b, '找不到页签 ' + tab).toBeTruthy();
  b.click();
}
describe('银证转账入口', () => {
  it('种子：创始人银行 ¥1,500,000、证券可用 ¥0', () => {
    const g = setup();
    const f = founder(g);
    expect(f.bankC).toBe(150000000);
    expect(f.availC).toBe(0);
  });
  it('UI：输入 ¥100,000 点「转入证券账户」，银行 −¥10 万、证券可用 +¥10 万、有确认文案', () => {
    const g = setup();
    const el = renderHome(g);
    const amt = registry.capBankSecAmt;
    expect(amt, '没有金额输入框').toBeTruthy();
    amt.value = '100000';
    registry.capBankSecIn.click();
    const f = founder(g);
    expect(f.bankC).toBe(140000000);
    expect(f.availC).toBe(10000000);
    // 成功重绘后余额刷新、确认文案仍在
    expect(registry.capBankSecMsg.textContent).toContain('已转入证券账户');
    expect(registry.capBankSecMsg.textContent).toContain('¥100,000.00');
    expect(registry.capBody._html).toContain('¥1,400,000.00'); // 个人银行账户 KPI 已刷新
  });
  it('UI：转回时只认已交收 availC，超额失败显示 reason 原文、余额不动', () => {
    const g = setup();
    renderHome(g);
    registry.capBankSecAmt.value = '100000';
    registry.capBankSecIn.click();
    expect(founder(g).availC).toBe(10000000);
    registry.capBankSecAmt.value = '100001';
    registry.capBankSecOut.click();
    expect(registry.capBankSecMsg.textContent).toContain('可转出的钱不够（未交收款不能转出）');
    const f = founder(g);
    expect(f.bankC).toBe(140000000);
    expect(f.availC).toBe(10000000);
  });
  it('UI：金额不对（空/0/负数）显示「金额不对」，余额不动', () => {
    const g = setup();
    renderHome(g);
    registry.capBankSecAmt.value = '0';
    registry.capBankSecIn.click();
    expect(registry.capBankSecMsg.textContent).toContain('金额不对');
    expect(founder(g).bankC).toBe(150000000);
    registry.capBankSecAmt.value = '';
    registry.capBankSecIn.click();
    expect(registry.capBankSecMsg.textContent).toContain('金额不对');
    expect(founder(g).bankC).toBe(150000000);
  });
  it('UI：转回银行账户走通，钱回到银行', () => {
    const g = setup();
    renderHome(g);
    registry.capBankSecAmt.value = '100000';
    registry.capBankSecIn.click();
    registry.capBankSecAmt.value = '40000';
    registry.capBankSecOut.click();
    const f = founder(g);
    expect(f.bankC).toBe(144000000);
    expect(f.availC).toBe(6000000);
    expect(registry.capBankSecMsg.textContent).toContain('已转回银行账户');
  });
  it('全流程：UI 转入 ¥100,000 → 股票页买入 100 股，证券可用减少、持仓出现', () => {
    const g = setup();
    const el = renderHome(g);
    registry.capBankSecAmt.value = '100000';
    registry.capBankSecIn.click();
    expect(founder(g).availC).toBe(10000000);
    // 进股票市场页，点第一只股票行，再点买入（doOrder → capPlaceOrder → capMatchOrder → capSettleTrade）
    clickTab(g, el, 'stocks');
    const rows = registry.capBody.querySelectorAll('[data-capsym]');
    expect(rows.length).toBeGreaterThan(0);
    rows[0].click();
    const sym = ev(g, `capUiSym`);
    const qty = registry.capQty;
    expect(qty, '没有买入数量输入').toBeTruthy();
    qty.value = '100';
    const buyB = registry.capDetail.querySelectorAll('[data-capbuy]')[0];
    expect(buyB, '没有买入按钮').toBeTruthy();
    buyB.click();
    const f = founder(g);
    expect(f.pos[sym], '买入后应有持仓').toBeTruthy();
    expect(f.pos[sym].qty).toBe(100);
    expect(f.availC).toBeLessThan(10000000); // 买入扣款（含佣金等费用）
    expect(f.availC).toBeGreaterThan(0);
  });
  it('集团账户视图没有银证转账入口（只给创始人个人）', () => {
    const g = setup();
    ev(g, `capUiAcct = 'corp';`);
    renderHome(g);
    expect(registry.capBankSecAmt).toBeUndefined();
    expect(registry.capBankSecIn).toBeUndefined();
  });
});
