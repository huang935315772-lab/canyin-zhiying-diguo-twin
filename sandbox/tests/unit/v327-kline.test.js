/* v3.27 C组：上市公司行情终端（kline-terminal-ui.js）。
 * 均线/周月聚合/五档盘口纯函数、真账组装、未上市不画假 K 线、
 * 深色终端一屏要素、canvas 红涨绿跌、周期切换重绘、文案无实现词。 */
import { test, expect } from 'vitest';
import { createContext, runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const SRC = fs.readFileSync(path.join(SB, 'kline-terminal-ui.js'), 'utf8');
const ARCH_WORDS = /LOD|模拟层|状态机|决策引擎|规则引擎|模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子/;

function load(extra) {
  const ctx = { console, window: { devicePixelRatio: 1 } };
  Object.assign(ctx, extra || {});
  ctx.window = Object.assign(ctx.window, {});
  createContext(ctx);
  runInContext(SRC, ctx, { filename: 'kline-terminal-ui.js' });
  return ctx;
}
const ev = (ctx, code) => runInContext(code, ctx);

/* 80 根日行情：收盘逐日 +0.10 元，量逐日递增 */
function dayBars(n) {
  const out = [];
  for (let i = 0; i < (n || 80); i++) {
    const c = 7000 + i * 10;
    out.push({ d: i + 1, o: c - 20, h: c + 50, l: c - 60, c,
      v: 3000000 + i * 10000, amtC: (3000000 + i * 10000) * c, prevCloseC: c - 10 });
  }
  return out;
}
function listedInput(period) {
  const bars = dayBars(80), last = bars[bars.length - 1];
  return {
    period: period || 'day',
    status: { listed: true, stage: '已上市', code: '603999.SH', name: '行无疆' },
    quote: {
      listed: true, code: '603999.SH', name: '行无疆', day: last.d,
      priceC: last.c, prevCloseC: last.prevCloseC,
      changeC: last.c - last.prevCloseC, changePct: 0.13,
      openC: last.o, highC: last.h, lowC: last.l, avgC: last.c - 5,
      volume: last.v, amountC: last.amtC, turnoverPct: 1.12,
      limitUpC: Math.round(last.prevCloseC * 1.1),
      limitDownC: Math.round(last.prevCloseC * 0.9),
      sharesTotal: 791000000, sharesFloat: 408000000,
      marketCapC: last.c * 791000000, floatMarketCapC: last.c * 408000000,
      epsC: 240, peTTM: 32.67, pb: null, roePct: null,
      tradingState: '交易中', halted: false,
      indices: [
        { name: '上证指数', val: 3892.19, chgPct: 0.83 },
        { name: '深证成指', val: 12683.25, chgPct: 0.90 },
        { name: '创业板指', val: 2884.77, chgPct: 1.00 },
      ],
      missing: ['市净率/每股净资产（净资产账目暂缺）'],
    },
    dayBars: bars,
    fenshi: [
      { d: last.d, min: 570, priceC: last.o, avgC: last.o, v: 100000 },
      { d: last.d, min: 900, priceC: last.c, avgC: last.c - 5, v: 200000 },
    ],
    fiveDay: [
      { d: last.d - 1, min: 570, priceC: last.c - 30, avgC: last.c - 30, v: 100000 },
      { d: last.d, min: 900, priceC: last.c, avgC: last.c - 5, v: 200000 },
    ],
    disclosures: [
      { day: last.d, kind: '公司公告', title: '行无疆：关于拟回购公司股份的公告' },
      { day: last.d - 9, kind: '定期报告', title: '行无疆2026年第三季度报告' },
    ],
  };
}
function fakeCtx2d() {
  const calls = { fillRect: 0, stroke: 0, fillText: [], colors: new Set() };
  const ctx = {
    calls, fillStyle: '', strokeStyle: '', font: '', textAlign: '', lineWidth: 1,
    setTransform() {}, fillRect() { calls.fillRect++; calls.colors.add(ctx.fillStyle); },
    beginPath() {}, moveTo() {}, lineTo() {},
    stroke() { calls.stroke++; calls.colors.add(ctx.strokeStyle); },
    fillText(t) { calls.fillText.push(String(t)); },
    setLineDash() {},
  };
  return ctx;
}
function fakeCanvas() {
  const c2d = fakeCtx2d();
  return { clientWidth: 760, clientHeight: 460, width: 0, height: 0,
    style: {}, handlers: {}, _c2d: c2d,
    getContext: () => c2d,
    addEventListener(t, fn) { this.handlers[t] = fn; },
    getBoundingClientRect: () => ({ left: 0 }) };
}

test('就绪旗与均线：不足周期为 null，数值精确', () => {
  const ctx = load();
  expect(ev(ctx, 'KLINE_TERMINAL_READY')).toBe(true);
  expect(ev(ctx, 'klineMA([10,20,30,40,50,60], 5)'))
    .toEqual([null, null, null, null, 30, 40]);
  expect(ev(ctx, 'klineMA([], 5)')).toEqual([]);
  expect(ev(ctx, 'klineMA([100], 60)')).toEqual([null]);
});

test('周K/月K 真聚合：开首高低极值收末、量额相加', () => {
  const ctx = load();
  ctx.__bars = [
    /* 2026-01-05 周一 ~ 01-09 周五，01-12 下周一 */
    { d: 1, o: 100, h: 120, l: 90, c: 110, v: 1000, amtC: 110000, prevCloseC: 99 },
    { d: 2, o: 110, h: 130, l: 105, c: 125, v: 2000, amtC: 250000, prevCloseC: 110 },
    { d: 3, o: 125, h: 128, l: 100, c: 102, v: 3000, amtC: 306000, prevCloseC: 125 },
    { d: 4, o: 102, h: 140, l: 101, c: 138, v: 4000, amtC: 552000, prevCloseC: 102 },
    { d: 5, o: 138, h: 139, l: 95, c: 96, v: 5000, amtC: 480000, prevCloseC: 138 },
    { d: 6, o: 96, h: 108, l: 94, c: 107, v: 6000, amtC: 642000, prevCloseC: 96 },
    /* 2 月一根 */
    { d: 7, o: 107, h: 115, l: 106, c: 114, v: 7000, amtC: 798000, prevCloseC: 107 },
  ];
  ctx.__dateOf = d => [null,
    new Date(2026, 0, 5), new Date(2026, 0, 6), new Date(2026, 0, 7),
    new Date(2026, 0, 8), new Date(2026, 0, 9), new Date(2026, 0, 12),
    new Date(2026, 1, 2)][d];
  const week = ev(ctx, 'klineAggregateBars(__bars, "week", __dateOf)');
  expect(week).toHaveLength(3);
  expect(week[0]).toMatchObject({ o: 100, h: 140, l: 90, c: 96, v: 15000,
    amtC: 1698000, days: 5, firstDay: 1, d: 5, prevCloseC: 99 });
  expect(week[1]).toMatchObject({ o: 96, c: 107, v: 6000, days: 1 });
  const month = ev(ctx, 'klineAggregateBars(__bars, "month", __dateOf)');
  expect(month).toHaveLength(2);
  expect(month[0]).toMatchObject({ o: 100, h: 140, l: 90, c: 107, v: 21000, days: 6 });
  expect(month[1]).toMatchObject({ c: 114, days: 1 });
  /* 日K 原样（排序后），不聚合 */
  expect(ev(ctx, 'klineAggregateBars(__bars.slice().reverse(), "day", __dateOf).map(b=>b.d)'))
    .toEqual([1, 2, 3, 4, 5, 6, 7]);
});

test('五档盘口：价位逐档外扩、量由成交量推算且确定、封板与停牌明说', () => {
  const ctx = load();
  const book = ev(ctx, `klineOrderBook({priceC:7842, volume:3120000, day:214,
    limitUpC:8477, limitDownC:6935})`);
  expect(book.asks.map(a => a.priceC)).toEqual([7843, 7844, 7845, 7846, 7847]);
  expect(book.bids.map(b => b.priceC)).toEqual([7842, 7841, 7840, 7839, 7838]);
  expect(book.asks.every(a => a.lots >= 1)).toBe(true);
  expect(book.note).toContain('推算');
  const again = ev(ctx, `klineOrderBook({priceC:7842, volume:3120000, day:214,
    limitUpC:8477, limitDownC:6935})`);
  expect(again).toEqual(book);
  /* 量随成交量走：成交量翻倍，挂单量大致翻倍 */
  const big = ev(ctx, `klineOrderBook({priceC:7842, volume:6240000, day:214,
    limitUpC:8477, limitDownC:6935})`);
  expect(big.bids[0].lots).toBeGreaterThan(book.bids[0].lots * 1.8);
  /* 涨停封板：卖盘空、买盘在 */
  const sealed = ev(ctx, `klineOrderBook({priceC:8477, volume:1000000, day:214,
    limitUpC:8477, limitDownC:6935})`);
  expect(sealed.asks).toEqual([]);
  expect(sealed.bids).toHaveLength(5);
  expect(sealed.note).toContain('涨停封板');
  /* 停牌 / 无成交 / 无价：不推算 */
  expect(ev(ctx, 'klineOrderBook({priceC:7842, volume:100, halted:true}).note')).toContain('停牌');
  expect(ev(ctx, 'klineOrderBook({priceC:7842, volume:0}).asks')).toEqual([]);
  expect(ev(ctx, 'klineOrderBook({}).note')).toContain('暂缺');
});

test('组装一屏：周期序列、MA 与量均线等长、涨跌天数读日行情', () => {
  const ctx = load();
  ctx.__in = listedInput('day');
  const m = ev(ctx, 'klineTerminalModel(__in)');
  expect(m.listed).toBe(true);
  expect(m.series).toHaveLength(80);
  expect(m.ma[5]).toHaveLength(80);
  expect(m.ma[60][58]).toBeNull();
  expect(m.ma[60][79]).not.toBeNull();
  expect(m.volMa[10]).toHaveLength(80);
  expect(m.breadth).toEqual({ days: 20, up: 20, down: 0, flat: 0 });
  expect(m.book.asks).toHaveLength(5);
  expect(m.indices).toHaveLength(3);

  ctx.__inW = listedInput('week');
  const mw = ev(ctx, 'klineTerminalModel(__inW)');
  expect(mw.series.length).toBeLessThan(80);
  expect(mw.series.reduce((s, b) => s + b.v, 0))
    .toBe(dayBars(80).reduce((s, b) => s + b.v, 0));

  ctx.__inF = listedInput('fenshi');
  const mf = ev(ctx, 'klineTerminalModel(__inF)');
  expect(mf.seriesKind).toBe('line');
  expect(mf.series).toHaveLength(2);
  ctx.__in5 = listedInput('5day');
  expect(ev(ctx, 'klineTerminalModel(__in5).series')).toHaveLength(2);
  /* 坏周期回落日K */
  ctx.__inBad = listedInput('year');
  expect(ev(ctx, 'klineTerminalModel(__inBad).period')).toBe('day');
});

test('现读真账入口：不注入时调 capListed* 四个入口', () => {
  const input = listedInput('day');
  const calls = [];
  const ctx = load({
    capListedStatus: () => { calls.push('status'); return input.status; },
    capListedQuote: () => { calls.push('quote'); return input.quote; },
    capListedBars: p => { calls.push('bars:' + p); return input.dayBars; },
    capListedDisclosures: () => { calls.push('disc'); return input.disclosures; },
  });
  const m = ev(ctx, 'klineTerminalModel()');
  expect(m.listed).toBe(true);
  expect(m.quote.priceC).toBe(input.quote.priceC);
  expect(calls).toEqual(expect.arrayContaining(['status', 'quote', 'bars:day', 'disc']));
});

test('未上市：筹备状态、无 K 线无假价', () => {
  const ctx = load();
  ctx.__in = { status: { listed: false, stage: '问询',
    gaps: ['回复审核问询并通过审核', '确定发行价'],
    note: '上市筹备在「问询」阶段' } };
  const m = ev(ctx, 'klineTerminalModel(__in)');
  expect(m.listed).toBe(false);
  const html = ev(ctx, 'klineTerminalHtml(klineTerminalModel(__in))');
  expect(html).toContain('还没有上市');
  expect(html).toContain('问询');
  expect(html).toContain('回复审核问询并通过审核');
  expect(html).not.toContain('<canvas');
  expect(html).not.toContain('卖五');
  expect(html).not.toMatch(ARCH_WORDS);
  /* 入口缺席也不崩、不假装 */
  const bare = load();
  expect(ev(bare, 'klineTerminalModel().listed')).toBe(false);
});

test('终端一屏要素：指数条/左导航/周期/盘口/三栏/暂缺明说', () => {
  const ctx = load();
  ctx.__in = listedInput('day');
  const html = ev(ctx, 'klineTerminalHtml(klineTerminalModel(__in))');
  for (const t of ['上证指数', '深证成指', '创业板指', '自选', '行情', '交易', '资金',
    '资讯', '研究', '设置', '分时', '5日', '日K', '周K', '月K', '前复权',
    'MA5:', 'MA10:', 'MA20:', 'MA60:', '卖五', '卖一', '买一', '买五',
    '今开', '昨收', '最高', '最低', '成交量', '成交额', '换手率', '市盈率',
    '市场概况', '公司概况', '最新资讯', '总市值', '流通市值', '总股本', '流通股',
    '每股收益', '净资产收益率', '拟回购公司股份', '推算', '红涨绿跌']) {
    expect(html, t).toContain(t);
  }
  expect(html).toContain('603999.SH');
  expect(html).toContain('77.90'); /* 最新价读注入真账（7000+79*10 分） */
  expect(html).not.toContain('市净率</span><b>0.00'); /* 缺数不读成 0 */
  expect(html).toContain('暂缺'); /* 市净率/净资产收益率缺数明说 */
  expect(html).toContain('全市场涨跌家数暂缺');
  expect(html).not.toMatch(ARCH_WORDS);
  /* 市盈率缺数（净利润未转正）写暂缺，不填数 */
  ctx.__in2 = listedInput('day');
  ctx.__in2.quote.peTTM = null;
  const html2 = ev(ctx, 'klineTerminalHtml(klineTerminalModel(__in2))');
  expect(html2).toContain('市盈率');
  expect(html2).not.toContain('32.67');
});

test('canvas 画蜡烛与量柱：红绿双色、价标与量标、悬停十字线', () => {
  const ctx = load();
  ctx.__in = listedInput('day');
  ctx.__canvas = fakeCanvas();
  expect(ev(ctx, 'klineDrawTerminal(__canvas, klineTerminalModel(__in))')).toBe(true);
  const calls = ctx.__canvas._c2d.calls;
  expect(calls.fillRect).toBeGreaterThan(160); /* 80 蜡烛 + 80 量柱 + 底 */
  expect(calls.colors.has('#f0433a')).toBe(true);
  expect(calls.stroke).toBeGreaterThanOrEqual(6); /* 网格 + 4 MA + 量均线 */
  expect(calls.fillText.some(t => t.startsWith('VOL'))).toBe(true);
  /* 跌的蜡烛用绿色 */
  ctx.__inDown = listedInput('day');
  ctx.__inDown.dayBars = ctx.__inDown.dayBars.map(b => ({ ...b, o: b.c + 30 }));
  ctx.__canvas2 = fakeCanvas();
  ev(ctx, 'klineDrawTerminal(__canvas2, klineTerminalModel(__inDown))');
  expect(ctx.__canvas2._c2d.calls.colors.has('#2ebd85')).toBe(true);
  /* 分时线 + 悬停不崩 */
  ctx.__inF = listedInput('fenshi');
  ctx.__canvas3 = fakeCanvas();
  expect(ev(ctx, 'klineDrawTerminal(__canvas3, klineTerminalModel(__inF), 1)')).toBe(true);
  /* 空序列明说暂缺、不崩 */
  ctx.__inE = listedInput('fenshi');
  ctx.__inE.fenshi = [];
  ctx.__canvas4 = fakeCanvas();
  expect(ev(ctx, 'klineDrawTerminal(__canvas4, klineTerminalModel(__inE))')).toBe(true);
  expect(ctx.__canvas4._c2d.calls.fillText.join('')).toContain('暂缺');
});

test('集成入口：整屏渲染、周期按钮切换重绘、悬停读数', () => {
  const ctx = load();
  const canvas = fakeCanvas();
  const readout = { textContent: '' };
  const buttons = ['fenshi', '5day', 'day', 'week', 'month'].map(p => ({
    dataset: { kltperiod: p }, handlers: {},
    addEventListener(t, fn) { this.handlers[t] = fn; },
  }));
  const body = { innerHTML: '',
    querySelector: sel => sel === '#kltCanvas' ? canvas : readout,
    querySelectorAll: () => buttons };
  ctx.__body = body;
  ctx.__opts = listedInput('day');
  expect(ev(ctx, 'capRenderKlineTerminal(__body, __opts)')).toBe(true);
  expect(body.innerHTML).toContain('kltCanvas');
  expect(canvas.handlers.pointermove).toBeTypeOf('function');
  canvas.handlers.pointermove({ clientX: 400 });
  expect(readout.textContent).toContain('开 ');
  expect(readout.textContent).toContain('MA60');
  /* 切到周K：整屏重绘，按钮高亮跟随 */
  buttons.find(b => b.dataset.kltperiod === 'week').handlers.click();
  expect(body.innerHTML).toContain('data-kltperiod="week" aria-pressed="true"');
  /* 未上市整屏筹备，不绑画布 */
  ctx.__opts2 = { status: { listed: false, stage: '未启动', gaps: [] } };
  expect(ev(ctx, 'capRenderKlineTerminal(__body, __opts2)')).toBe(true);
  expect(body.innerHTML).toContain('还没有上市');
  expect(ev(ctx, 'capRenderKlineTerminal(null)')).toBe(false);
});
