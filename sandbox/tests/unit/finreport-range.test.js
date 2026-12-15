/* finreport 区间按钮（7/15/30/60/90 天）回归：点后必须有可见变化。
 * 根因（2026-12-08 复现）：种子态下 journalDaily={} 且 cashHistory 为运行时
 * 数据、读档后为空，finLedgerDailySeries 对所有窗口都返回 []，趋势图永不挂载、
 * 区间文案是同一句静态文本，点 90 天与点 30 天一字不变。
 * 修法（hq.js）：空区间文案写明窗口天数（近 X 天暂无逐日账目）并清掉旧图；
 * 有账目时区间统计随窗口变。跑法：cd sandbox && npx vitest run tests/unit/finreport-range.test.js */
import { describe, it, expect, beforeEach } from 'vitest';
import { createGame, ev, put } from './harness.js';

/* ---- mini-DOM：只够 renderMod(finreport) 跑通 ---- */
const registry = {};
class FakeEl {
  constructor(tag, id) {
    this.tagName = tag; this.id = id || ''; this.className = ''; this.textContent = '';
    this.dataset = {}; this.style = {}; this.children = []; this._html = '';
    this._handlers = {}; this.value = ''; this.options = [];
  }
  set innerHTML(v) {
    this._html = String(v);
    const re = /<(input|select|button|div|span|tr)[^>]*\bid="([^"]+)"[^>]*>/g; let m;
    while ((m = re.exec(this._html))) {
      if (!registry[m[2]]) registry[m[2]] = new FakeEl(m[1], m[2]);
    }
    this._btns = [];
    const bre = /<button[^>]*data-frd="(\d+)"[^>]*>/g; let b;
    while ((b = bre.exec(this._html))) {
      const el = new FakeEl('button'); el.dataset.frd = b[1];
      const cm = b[0].match(/class="([^"]*)"/); el.className = cm ? cm[1] : '';
      this._btns.push(el);
    }
    if (this._btns.length && registry.frDaysBtns) registry.frDaysBtns._btns = this._btns;
    this._rows = [];
    const rre = /<tr[^>]*data-fr-sid="(\d+)"[^>]*>/g; let r;
    while ((r = rre.exec(this._html))) { const el = new FakeEl('tr'); el.dataset.frSid = r[1]; this._rows.push(el); }
  }
  get innerHTML() { return this._html; }
  addEventListener(t, fn) { (this._handlers[t] = this._handlers[t] || []).push(fn); }
  click() { (this._handlers.click || []).forEach(fn => fn.call(this)); }
  querySelectorAll(sel) {
    if (sel === 'button') return this._btns || [];
    if (sel === '[data-fr-sid]') return this._rows || [];
    return [];
  }
  querySelector(sel) {
    if (sel && sel[0] === '#') return registry[sel.slice(1)] || new FakeEl('div');
    return new FakeEl('div');
  }
  appendChild() {} setAttribute() {} getAttribute() { return null; }
}

function setup(withData) {
  for (const k of Object.keys(registry)) delete registry[k];
  const ctx = createGame();
  put(ctx, 'SIM', null);
  ev(ctx, `
    SIM = {
      day: 214, today: { rev: 0 }, lastSettle: null,
      _taxYm: function (day) { var dt = gameDate(day); var m = dt.getMonth() + 1; return { y: dt.getFullYear(), m: m, q: Math.ceil(m / 3), ym: dt.getFullYear() + '-' + String(m).padStart(2, '0') }; },
      cashHistory: [],
    };
  `);
  ctx.$ = (sel) => {
    if (typeof sel === 'string' && sel[0] === '#') {
      const id = sel.slice(1);
      if (!registry[id]) registry[id] = new FakeEl('div', id);
      return registry[id];
    }
    return new FakeEl('div');
  };
  ctx.document = {
    getElementById: (id) => registry[id] || null,
    querySelector: () => new FakeEl('div'), querySelectorAll: () => [],
    addEventListener: () => {}, removeEventListener: () => {}, createElement: () => new FakeEl('div'),
  };
  ctx.mountChartCalls = [];
  ctx.mountChartCleared = 0;
  ctx.mountChart = (sel, opt, cb) => {
    ctx.mountChartCalls.push(sel);
    if (cb) cb({ setOption() {}, isDisposed: () => false, clear() { ctx.mountChartCleared++; } });
  };
  if (withData) {
    // 90 天真实日汇总：营收逐日递增，保证 7 天与 90 天区间均值不同
    ev(ctx, `SIM.cashHistory = []; for (var i=0;i<90;i++) SIM.cashHistory.push({day:124+i, rev:80000+i*100, profit:6000, cash:200000+i*100});`);
    // journalDaily：最近 4 天有总账逐日账目（优先于 cashHistory）
    ev(ctx, `GAME.state.money.journalDaily = {
      210: { inC: 900000, outC: 500000, byAcct: { rev_store: 900000, food: -300000, labor: -200000 } },
      211: { inC: 950000, outC: 520000, byAcct: { rev_store: 950000, food: -310000, labor: -200000 } },
      212: { inC: 1000000, outC: 620000, byAcct: { rev_store: 950000, rev_dlv: 50000, food: -350000, labor: -180000, rent: -60000, util: -30000 } },
      213: { inC: 1100000, outC: 700000, byAcct: { rev_store: 1100000, food: -380000, labor: -180000, rent: -60000, util: -30000, tax: -50000 } },
    };`);
  }
  return ctx;
}
function renderFinreport(ctx) {
  const el = new FakeEl('div');
  put(ctx, '__el', el);
  put(ctx, '__d', { id: 'fin' });
  put(ctx, '__mod', { t: '月度 / 年度经营总表', sp: 'finreport' });
  ev(ctx, `renderMod(__el, __d, __mod)`);
  return el;
}
function dayBtn(frd) {
  return registry.frDaysBtns.querySelectorAll('button').find(b => b.dataset.frd === String(frd));
}

describe('finreport 区间按钮', () => {
  it('数据层：有逐日账目时 7 天与 90 天序列长度不同、区间均值不同', () => {
    const ctx = setup(true);
    const s7 = ev(ctx, `finLedgerDailySeries(7)`);
    const s90 = ev(ctx, `finLedgerDailySeries(90)`);
    expect(s7.length).toBe(7);
    expect(s90.length).toBe(90);
    expect(s7.length).not.toBe(s90.length);
    const avg = s => s.reduce((n, r) => n + r.revC, 0) / s.length;
    expect(avg(s7)).not.toBe(avg(s90)); // 7 天均值 ¥43,529 vs 90 天 ¥80,944（近 4 天走总账账目，日营收 ¥9,000–11,000）
    // 最近 4 天走 journalDaily（优先），更早的走 cashHistory
    expect(s7.filter(r => r.source === 'journal').length).toBe(4);
    expect(s7.filter(r => r.source === 'history').length).toBe(3);
    expect(s90.filter(r => r.source === 'journal').length).toBe(4);
  });
  it('数据层：种子态（无逐日账目）所有窗口都返回空序列——这正是死点击的根因', () => {
    const ctx = setup(false);
    for (const d of [7, 15, 30, 60, 90]) {
      expect(ev(ctx, `finLedgerDailySeries(${d})`).length).toBe(0);
    }
  });
  it('界面层：无账目时点不同窗口，文案写明各自区间、不再一字不变', () => {
    const ctx = setup(false);
    renderFinreport(ctx);
    expect(registry.frRangeMetrics._html).toContain('近 30 天暂无逐日账目');
    dayBtn(90).click();
    expect(registry.frRangeMetrics._html).toContain('近 90 天暂无逐日账目');
    dayBtn(7).click();
    expect(registry.frRangeMetrics._html).toContain('近 7 天暂无逐日账目');
    // 按钮高亮随点击切换
    expect(dayBtn(7).className).toBe('actBtn ');
    expect(dayBtn(90).className).toBe('actBtn blue');
    expect(ctx.mountChartCalls.length).toBe(0); // 无账目不挂图
  });
  it('界面层：有账目时点不同窗口，区间统计数字变化、图已挂载', () => {
    const ctx = setup(true);
    renderFinreport(ctx);
    expect(ctx.mountChartCalls.length).toBe(1);
    const m30 = registry.frRangeMetrics._html;
    expect(m30).toContain('¥76,933'); // 初始窗口 30 天均值（26 天日汇总 + 4 天总账账目）
    dayBtn(7).click();
    expect(registry.frRangeMetrics._html).toContain('¥43,529');
    expect(registry.frRangeMetrics._html).not.toBe(m30);
  });
  it('界面层：有图后切到无账目窗口，旧图被清掉、不留过期图表', () => {
    const ctx = setup(true);
    renderFinreport(ctx);
    expect(ctx.mountChartCalls.length).toBe(1);
    ev(ctx, `SIM.cashHistory = []; GAME.state.money.journalDaily = {};`);
    dayBtn(90).click();
    expect(registry.frRangeMetrics._html).toContain('近 90 天暂无逐日账目');
    expect(ctx.mountChartCleared).toBe(1);
  });
});
