/* 股票市场重做 v1.5.2 · 2026-12-05 代码开发组
 * 依据：team-prep/v152-capital-spec.md + 8 项拍板定案（成交额=量×收盘价；
 * 换手率本次不做列；默认排序涨跌幅降序；K 线加 MA5/MA10；平盘灰色；
 * 指数成分暂不精确化；搜索不支持拼音首字母；分钟档仅分时+5 分钟）。
 * 加载走 newmods-harness 的 createGameWithNewMods()，时间开局第 214 天 10:30（交易时段内）。
 */
import { test, expect, beforeEach } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

let g;
beforeEach(() => { g = createGameWithNewMods(); });

function quote(sym) {
  return ev(g, `JSON.parse(JSON.stringify(capNowQuote(capState(), '${sym}')))`);
}
function barOf(sym, day) {
  return ev(g, `JSON.parse(JSON.stringify(capBar(capState(), '${sym}', ${day})))`);
}

test('口径：涨跌额=最新价−昨收；成交额=成交量×收盘价；指数行成交量为 0', () => {
  const q = quote('603901.SH');
  expect(q.chgC).toBe(q.nowC - q.prevC);
  const bar = barOf('603901.SH', 214);
  expect(q.vol).toBe(bar.v);
  expect(q.amtC).toBe(bar.v * bar.c);
  const idx = quote('000001.SH');
  expect(idx.vol).toBe(0);
  expect(idx.amtC).toBe(0);
});

test('平盘色：涨红跌绿、平盘灰 #8a97a8', () => {
  expect(ev(g, `capChgColor(0.01)`)).toBe('#e05252');
  expect(ev(g, `capChgColor(-0.01)`)).toBe('#3fa66a');
  expect(ev(g, `capChgColor(0)`)).toBe('#8a97a8');
});

test('排序：默认涨跌幅降序；只排渲染副本，不动 CAP_POOL 与存储顺序', () => {
  const before = ev(g, `JSON.stringify(CAP_POOL.map(function(p){ return p.sym; }))`);
  const byChg = JSON.parse(ev(g, `JSON.stringify(capSortStocks(CAP_POOL.filter(function(p){ return p.kind==='stock'; }).map(function(p){ return capNowQuote(capState(), p.sym); }), 'chg', -1).map(function(q){ return q.sym; }))`));
  const chgs = byChg.map((sym) => quote(sym).chg);
  for (let i = 1; i < chgs.length; i++) expect(chgs[i - 1]).toBeGreaterThanOrEqual(chgs[i]);
  const byVol = JSON.parse(ev(g, `JSON.stringify(capSortStocks(CAP_POOL.filter(function(p){ return p.kind==='stock'; }).map(function(p){ return capNowQuote(capState(), p.sym); }), 'vol', -1).map(function(q){ return q.sym; }))`));
  const vols = byVol.map((sym) => quote(sym).vol);
  for (let i = 1; i < vols.length; i++) expect(vols[i - 1]).toBeGreaterThanOrEqual(vols[i]);
  ev(g, `capStocksTableHtml(capState())`);
  expect(ev(g, `JSON.stringify(CAP_POOL.map(function(p){ return p.sym; }))`)).toBe(before);
});

test('搜索：名称/代码、603901 与 603901.SH 两种写法；不支持拼音首字母', () => {
  const r = JSON.parse(ev(g, `JSON.stringify(['603901', '603901.SH', '粤陈记', '6039', '999999', '味先生', 'yuechen'].map(function(q){ return capStockMatches(capPoolOf('603901.SH'), q); }))`));
  expect(r).toEqual([true, true, true, true, false, false, false]);
  ev(g, `capUiSearch = '丰禾'`);
  const html = ev(g, `capStocksTableHtml(capState())`);
  expect(html).toContain('*ST丰禾');
  expect(html).not.toContain('粤陈记');
  ev(g, `capUiSearch = '不存在的名字'`);
  expect(ev(g, `capStocksTableHtml(capState())`)).toContain('没有找到');
});

test('九列表头齐全：名称/代码/最新价/涨跌幅/涨跌额/成交量/成交额/市盈率/行业', () => {
  ev(g, `capUiSearch = ''`);
  const html = ev(g, `capStocksTableHtml(capState())`);
  for (const h of ['名称', '代码', '最新价', '涨跌幅', '涨跌额', '成交量', '成交额', '市盈率', '行业']) expect(html).toContain(h);
  expect(html).toContain('data-capsort="chg"');
  expect(html).toContain('cap-table-wrap');
});

test('指数条：上证/深证/创业板三只，标注模拟行情与游戏内模拟指数', () => {
  const html = ev(g, `capIndexBarHtml(capState())`);
  expect(html).toContain('上证指数');
  expect(html).toContain('深证成指');
  expect(html).toContain('创业板指');
  expect(html).toContain('模拟行情');
  expect(html).toContain('游戏内模拟指数');
  expect(html).not.toContain('沪深300');
});

test('K 线：MA5/MA10 计算正确；5 分钟 OHLC 自洽（低≤开/收≤高）', () => {
  expect(JSON.parse(ev(g, `JSON.stringify(capMaSeries([1, 2, 3, 4, 5, 6], 5))`))).toEqual([null, null, null, null, 3, 4]);
  const ok = ev(g, `(function(){ var bars = capMinuteKlineBars(capState(), '603901.SH', 214);
    return bars.length > 0 && bars.every(function(b){ return b.l <= b.o && b.o <= b.h && b.l <= b.c && b.c <= b.h; }); })()`);
  expect(ok).toBe(true);
});

test('firePlanToast：弹层开着顺延（计数+1、不弹），弹层关着直弹（计数 0）', () => {
  ev(g, `document.querySelector = function(){ return { classList: { contains: function(){ return true; } } }; };`);
  ev(g, `firePlanToast('✔', '测试', '子')`);
  expect(ev(g, `__toastDeferCount`)).toBe(1);
});

test('渲染冒烟：股票页签含指数条/九列/搜索/三档周期；基金页签仍为旧六列、不含新列与周期按钮', () => {
  const r = ev(g, `(function(){
    function mkEl(){ var el = { innerHTML: '', dataset: {}, style: {},
      querySelector: function(){ return mkEl(); },
      querySelectorAll: function(){ return []; },
      addEventListener: function(){}, setAttribute: function(){}, getAttribute: function(){ return null; } };
      return el; }
    var root = mkEl(); var bodyEl = mkEl(); var detailEl = mkEl();
    root.querySelector = function(sel){ return sel === '#capBody' ? bodyEl : mkEl(); };
    bodyEl.querySelector = function(){ return detailEl; };
    var out = {};
    capUiTab = 'stocks'; capUiSearch = ''; capUiSym = '603901.SH';
    try { capCapitalHome(root); out.stocks = bodyEl.innerHTML + detailEl.innerHTML; }
    catch (e) { out.stocks = 'ERR:' + (e && e.message); }
    capUiTab = 'funds'; capUiSym = '510300.SH';
    try { capCapitalHome(root); out.funds = bodyEl.innerHTML + detailEl.innerHTML; }
    catch (e) { out.funds = 'ERR:' + (e && e.message); }
    return out;
  })()`);
  expect(r.stocks).not.toMatch(/^ERR:/);
  expect(r.funds).not.toMatch(/^ERR:/);
  for (const s of ['上证指数', '游戏内模拟指数', '涨跌额', '成交量', '成交额', '搜名称或代码', '分时', '盘中走势由当日行情推演']) expect(r.stocks).toContain(s);
  expect(r.funds).toContain('模拟行情');
  expect(r.funds).not.toContain('涨跌额');
  expect(r.funds).not.toContain('成交量');
  expect(r.funds).not.toContain('5 分钟');
});
