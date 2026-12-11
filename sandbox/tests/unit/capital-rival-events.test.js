/* 资本市场对手大动作事件（v2.10）· capital-rival-events.test.js
 * 依据：COMPETITION-DESIGN.md（大事记 st.log：{ day, brandId, kind, text }，
 * 上限 120 裁最旧）/ CAPITAL-DESIGN.md §6.1（冲击幅度表）/ §8.2（风险事件表）。
 * 口径定案（任务书 §二）：
 * - 只读已持久化进存档的 rivals 大事记 st.log（day 已盖戳的事实），不读 rivals
 *   当前态；st.log 为空（老存档补齐）或 rivals 域缺失时容忍、不报错。
 * - 滞后一日：每轮只消费 day 在 (水位, 当日) 区间内的条目，不依赖 rivals 与
 *   capital 的订阅顺序；消费后水位 st._evtRivalDay 前移（随 capital 域存档走），
 *   不重不漏；老档水位初值为 capDay() − 1，不回放历史大事记。
 * - 冲击只写该品牌自己的对手股（CAP_POOL p.rival === brandId），写次一交易日、
 *   经 _capAddShock 累加；随机数与行业事件同款分片流（sym + '|evt-rival|' + 消费日）。
 * - 四类给冲击：open-announce rivalOpen [0.02, 0.05]、open rivalOpenDone [0.01, 0.03]、
 *   promo-start rivalPromo [−0.06, −0.03]、stance（含「手头紧」）rivalStance [−0.05, −0.02]。
 * - promo-end 只发新闻、不给冲击；新闻一律直接转发 log.text 原文、传对手股代码；
 *   stance 不含「手头紧」（转回进攻）与 backlash 等其余 kind 不消费。
 * - 冷却 5 个交易日，按品牌 + kind 计，只拦冲击、不拦新闻；冷却以条目 day 计。
 * - 信贷阈值共享常量：CAP_PARAMS.event.creditQuotaTight (−0.2) 与
 *   creditTightShare (0.5)，capEvalRegime 与事件口 ② 两处同读，比较符不变。
 */
import { test, expect, beforeEach } from 'vitest';
import { createGameWithNewMods } from './newmods-harness.js';
import { ev } from './harness.js';

let g;
beforeEach(() => {
  g = createGameWithNewMods();
  ev(g, 'capState()'); // 首触即在开局第 214 天种子（与实机一致）
  ev(g, 'rivalState()'); // 种子 rivals 域（大事记 log 空）
});

function advanceTo(day) {
  ev(g, `GAME.state.time.day = ${day}`);
  ev(g, 'capTick()');
}
function pushLog(entries) {
  entries.forEach((e) => ev(g, `rivalState().log.push(${JSON.stringify(e)})`));
}
function finShockOf(sym) {
  return ev(g, `JSON.parse(JSON.stringify(capState().inst['${sym}'].finShock || null))`);
}
function newsHas(text, day) {
  return ev(g, `capState().marketNews.some(function(n){
    return n.text.indexOf('${text}') >= 0${day == null ? '' : ` && n.day === ${day}`};
  })`);
}
function newsCount(text) {
  return ev(g, `capState().marketNews.filter(function(n){ return n.text.indexOf('${text}') >= 0; }).length`);
}
function expectedShock(bandKey, sym, day) {
  return ev(g, `(function(){ var b = CAP_PARAMS.shockBands.${bandKey}; return b[0] + _capRng(capSeed() + _capHash('${sym}' + '|evt-rival|' + ${day}))() * (b[1] - b[0]); })()`);
}

/* ================= 四类事件各触发一次 ================= */

test('对手开店公示：open-announce 冲击 ∈ rivalOpen [0.02, 0.05]，次一交易日、新闻转发原文并传对手股代码', () => {
  pushLog([{ day: 215, brandId: 'yuechen', kind: 'open-announce', text: '粤陈记要在天河商圈开新店，离行无疆·广州1店约 800 米' }]);
  advanceTo(218); // 215 周五的公示，滞后一日、周一消费
  const shock = finShockOf('603901.SH');
  expect(shock).not.toBe(null);
  expect(shock.day).toBe(ev(g, 'capNextTradingDay(218)'));
  expect(shock.ret).toBeGreaterThanOrEqual(0.02);
  expect(shock.ret).toBeLessThanOrEqual(0.05);
  expect(shock.ret).toBe(expectedShock('rivalOpen', '603901.SH', 218));
  expect(newsHas('要在天河商圈开新店', 218)).toBe(true);
  expect(ev(g, `capState().marketNews.some(function(n){ return n.text.indexOf('要在天河商圈开新店') >= 0 && n.sym === '603901.SH'; })`)).toBe(true);
  /* 只动该品牌自己的股：其余三只对手股无冲击 */
  for (const sym of ['002902.SZ', '603902.SH', '002903.SZ']) expect(finShockOf(sym)).toBe(null);
});

test('对手新店开业：open 冲击 ∈ rivalOpenDone [0.01, 0.03]', () => {
  pushLog([{ day: 215, brandId: 'weixiansheng', kind: 'open', text: '味先生·客村新店开业了' }]);
  advanceTo(218);
  const shock = finShockOf('002902.SZ');
  expect(shock).not.toBe(null);
  expect(shock.day).toBe(ev(g, 'capNextTradingDay(218)'));
  expect(shock.ret).toBeGreaterThanOrEqual(0.01);
  expect(shock.ret).toBeLessThanOrEqual(0.03);
  expect(shock.ret).toBe(expectedShock('rivalOpenDone', '002902.SZ', 218));
  expect(newsHas('客村新店开业了', 218)).toBe(true);
  expect(finShockOf('603901.SH')).toBe(null);
});

test('对手大促开始：promo-start 冲击 ∈ rivalPromo [−0.06, −0.03]，只动该品牌自己的股', () => {
  pushLog([{ day: 215, brandId: 'laoguang', kind: 'promo-start', text: '老广记·北京路店开始做「新店开业限时活动」，一连 5 天' }]);
  advanceTo(218);
  const shock = finShockOf('603902.SH');
  expect(shock).not.toBe(null);
  expect(shock.day).toBe(ev(g, 'capNextTradingDay(218)'));
  expect(shock.ret).toBeGreaterThanOrEqual(-0.06);
  expect(shock.ret).toBeLessThanOrEqual(-0.03);
  expect(shock.ret).toBe(expectedShock('rivalPromo', '603902.SH', 218));
  expect(newsHas('开始做「新店开业限时活动」', 218)).toBe(true);
  expect(finShockOf('603901.SH')).toBe(null);
  expect(finShockOf('002902.SZ')).toBe(null);
});

test('对手转守势：stance 含「手头紧」冲击 ∈ rivalStance [−0.05, −0.02]；不含「手头紧」的不消费', () => {
  pushLog([
    { day: 215, brandId: 'diandou', kind: 'stance', text: '点都德式茶楼最近手头紧，动作收了不少' },
    { day: 215, brandId: 'yuechen', kind: 'stance', text: '粤陈记手头缓过来了，又开始有动作' },
  ]);
  advanceTo(218);
  const shock = finShockOf('002903.SZ');
  expect(shock).not.toBe(null);
  expect(shock.day).toBe(ev(g, 'capNextTradingDay(218)'));
  expect(shock.ret).toBeGreaterThanOrEqual(-0.05);
  expect(shock.ret).toBeLessThanOrEqual(-0.02);
  expect(shock.ret).toBe(expectedShock('rivalStance', '002903.SZ', 218));
  expect(newsHas('手头紧')).toBe(true);
  expect(newsHas('手头缓过来了')).toBe(false); // 转回进攻的 stance：资本市场不消费
  expect(finShockOf('603901.SH')).toBe(null);
});

/* ================= promo-end 与冷却 ================= */

test('promo-end 只发新闻、不给冲击、不进冷却表', () => {
  pushLog([{ day: 215, brandId: 'laoguang', kind: 'promo-end', text: '老广记·北京路店的「新店开业限时活动」到期结束' }]);
  advanceTo(218);
  expect(newsHas('到期结束', 218)).toBe(true);
  expect(finShockOf('603902.SH')).toBe(null);
  expect(ev(g, `JSON.stringify(capState()._evtLast.rival || {})`)).toBe('{}');
});

test('冷却：同品牌同 kind 5 日内不重复给冲击（新闻仍转发），满 5 日再触发；不同 kind/品牌不受限', () => {
  const r = JSON.parse(ev(g, `(function(){
    var st = capState();
    var rv = rivalState();
    rv.log.push(
      { day: 215, brandId: 'yuechen', kind: 'promo-start', text: '粤陈记·天河新店开始做「新店开业限时活动」，一连 5 天' },
      { day: 218, brandId: 'yuechen', kind: 'promo-start', text: '粤陈记·珠江新城店开始做「新店开业限时活动」，一连 5 天' },
      { day: 218, brandId: 'weixiansheng', kind: 'promo-start', text: '味先生·客村店开始做「工作日双人餐 6.8 折」，一连 3 天' }
    );
    st._evtRivalDay = 214;
    st._evtLast.rival = {};
    function shockOf(sym) { var s = st.inst[sym].finShock; return s ? JSON.parse(JSON.stringify(s)) : null; }
    function countNews(t) { return st.marketNews.filter(function(n){ return n.text.indexOf(t) >= 0; }).length; }
    capEventDaily(st, 219); // 消费 215/218 两条粤陈记 + 218 味先生
    var a = { yc: shockOf('603901.SH'), wx: shockOf('002902.SZ'), ycNews: countNews('粤陈记'), wxNews: countNews('味先生') };
    rv.log.push({ day: 221, brandId: 'yuechen', kind: 'promo-start', text: '粤陈记·体育西店开始做「新店开业限时活动」，一连 5 天' });
    capEventDaily(st, 222); // 221 距 215 已 6 天 ≥ 5 天冷却，再触发
    var b = { yc: shockOf('603901.SH'), ycNews: countNews('粤陈记') };
    return JSON.stringify({ a: a, b: b, wm: st._evtRivalDay });
  })()`));
  /* 215 触发、218 同品牌同 kind 被冷却拦下：冲击仍是 215 那条（目标日 220），新闻两条都转发 */
  expect(r.a.yc).not.toBe(null);
  expect(r.a.yc.day).toBe(ev(g, 'capNextTradingDay(219)'));
  expect(r.a.yc.ret).toBe(expectedShock('rivalPromo', '603901.SH', 219));
  expect(r.a.ycNews).toBe(2);
  /* 不同品牌不受限：味先生 218 正常触发 */
  expect(r.a.wx).not.toBe(null);
  expect(r.a.wx.day).toBe(ev(g, 'capNextTradingDay(219)'));
  expect(r.a.wx.ret).toBe(expectedShock('rivalPromo', '002902.SZ', 219));
  expect(r.a.wxNews).toBe(1);
  /* 满 5 日再触发：目标日改为 223，数值为 222 消费日分片流 */
  expect(r.b.yc.day).toBe(ev(g, 'capNextTradingDay(222)'));
  expect(r.b.yc.ret).toBe(expectedShock('rivalPromo', '603901.SH', 222));
  expect(r.b.ycNews).toBe(3);
  expect(r.wm).toBe(221);
});

/* ================= 消费水位与确定性 ================= */

test('消费水位：滞后一日、每条只消费一次，推进多日不重不漏', () => {
  pushLog([
    { day: 215, brandId: 'yuechen', kind: 'open-announce', text: '粤陈记要在天河商圈开新店，离行无疆·广州1店约 800 米' },
    { day: 216, brandId: 'weixiansheng', kind: 'open', text: '味先生·客村新店开业了' },
    { day: 218, brandId: 'laoguang', kind: 'promo-start', text: '老广记·北京路店开始做「新店开业限时活动」，一连 5 天' },
  ]);
  advanceTo(215);
  expect(newsCount('粤陈记')).toBe(0); // 滞后一日：当日条目当日不消费
  expect(ev(g, 'capState()._evtRivalDay')).toBe(213);
  advanceTo(218); // 消费 215 + 216（216 是周六休市，顺延到周一消费）
  expect(newsCount('粤陈记')).toBe(1);
  expect(newsCount('味先生')).toBe(1);
  expect(newsCount('老广记')).toBe(0);
  expect(ev(g, 'capState()._evtRivalDay')).toBe(216);
  advanceTo(219); // 消费 218
  expect(newsCount('老广记')).toBe(1);
  expect(ev(g, 'capState()._evtRivalDay')).toBe(218);
  advanceTo(225); // 无新条目：不再转发，水位不动
  expect(newsCount('粤陈记')).toBe(1);
  expect(newsCount('味先生')).toBe(1);
  expect(newsCount('老广记')).toBe(1);
  expect(ev(g, 'capState()._evtRivalDay')).toBe(218);
});

test('确定性：快进与逐日同一天，冲击、新闻、水位、冷却表逐位一致', () => {
  const entries = [
    { day: 215, brandId: 'yuechen', kind: 'open-announce', text: '粤陈记要在天河商圈开新店，离行无疆·广州1店约 800 米' },
    { day: 215, brandId: 'yuechen', kind: 'promo-start', text: '粤陈记·天河新店开始做「新店开业限时活动」，一连 5 天' },
    { day: 216, brandId: 'weixiansheng', kind: 'open', text: '味先生·客村新店开业了' },
    { day: 218, brandId: 'yuechen', kind: 'promo-start', text: '粤陈记·珠江新城店开始做「新店开业限时活动」，一连 5 天' },
    { day: 219, brandId: 'laoguang', kind: 'stance', text: '老广记最近手头紧，动作收了不少' },
  ];
  pushLog(entries);
  for (let d = 215; d <= 222; d++) advanceTo(d); // 逐日
  const gB = createGameWithNewMods();
  ev(gB, 'capState()');
  ev(gB, 'rivalState()');
  entries.forEach((e) => ev(gB, `rivalState().log.push(${JSON.stringify(e)})`));
  ev(gB, 'GAME.state.time.day = 222');
  ev(gB, 'capTick()'); // 快进
  const snapOf = (gg) => ev(gg, `(function(){
    var st = capState();
    var shocks = {};
    Object.keys(st.inst).forEach(function(s){ if (st.inst[s].finShock) shocks[s] = st.inst[s].finShock; });
    return JSON.stringify({
      shocks: shocks,
      news: st.marketNews.map(function(n){ return n.text + '|' + n.sym; }),
      wm: st._evtRivalDay,
      rival: st._evtLast.rival || {},
    });
  })()`);
  expect(snapOf(gB)).toBe(snapOf(g));
});

/* ================= 老存档容忍 ================= */

test('老存档容忍：rivals.log 为空、rivals 域缺失、_evtRivalDay 缺失时不报错、不写冲击', () => {
  ev(g, `GAME.state.rivals.log = [];`);
  advanceTo(218);
  expect(finShockOf('603901.SH')).toBe(null);
  ev(g, `delete GAME.state.rivals;`); // rivals 域整个缺失
  advanceTo(219);
  expect(finShockOf('603901.SH')).toBe(null);
  ev(g, `delete capState()._evtRivalDay;`); // capital 域老档缺水位字段
  ev(g, `capState();`); // 触发补齐
  expect(ev(g, 'capState()._evtRivalDay')).toBe(218); // capDay() − 1（当前 219），不回放历史
  advanceTo(220);
  expect(finShockOf('603901.SH')).toBe(null);
});

/* ================= 信贷阈值共享常量 ================= */

test('信贷阈值共享常量：改 CAP_PARAMS.event.creditQuotaTight / creditTightShare 后，capEvalRegime 与 capEventDaily 两处同变', () => {
  const r = JSON.parse(ev(g, `(function(){
    var st = capState();
    var evp = CAP_PARAMS.event;
    var q0 = evp.creditQuotaTight, s0 = evp.creditTightShare;
    GAME.state.bank = { bankState: { b1: { quota: -0.5 }, b2: { quota: -0.5 }, b3: { quota: 0.5 } } };
    function stress() { capEvalRegime(st, 220); return st.regime.stress; }
    function creditNews() { return st.marketNews.filter(function(n){ return n.text.indexOf('信贷') >= 0; }).length; }
    var base = stress(); // 2/3 收紧：银行项命中
    evp.creditQuotaTight = -0.9; // 同样 −0.5 的 quota 不再算收紧
    var afterQuota = stress();
    evp.creditQuotaTight = q0;
    evp.creditTightShare = 0.9; // 2/3 = 0.667 不再跨过占比
    var afterShare = stress();
    evp.creditTightShare = s0;
    var restored = stress();
    function fireNews() { // 事件口 ②：同一组银行态，翻转新闻随阈值同变
      st._evtPrevCreditTight = false; st._evtLast.credit = 0;
      var before = creditNews();
      capEventDaily(st, 220);
      return creditNews() - before;
    }
    var newsBase = fireNews(); // 默认阈值：翻转，发新闻
    evp.creditQuotaTight = -0.9;
    var newsQuota = fireNews(); // 不再收紧：无翻转，无新闻
    evp.creditQuotaTight = q0;
    evp.creditTightShare = 0.9;
    var newsShare = fireNews(); // 占比未跨过：无翻转，无新闻
    evp.creditTightShare = s0;
    var newsRestored = fireNews();
    return JSON.stringify({ q0: q0, s0: s0, base: base, afterQuota: afterQuota, afterShare: afterShare, restored: restored, newsBase: newsBase, newsQuota: newsQuota, newsShare: newsShare, newsRestored: newsRestored, qEnd: evp.creditQuotaTight, sEnd: evp.creditTightShare });
  })()`));
  expect(r.q0).toBe(-0.2); // 常量初值与旧字面量一致
  expect(r.s0).toBe(0.5);
  expect(r.afterQuota).toBe(r.base - 1); // 改 quota 阈值：危机判据银行项消失
  expect(r.afterShare).toBe(r.base - 1); // 改占比阈值：同上
  expect(r.restored).toBe(r.base);
  expect(r.newsBase).toBe(1); // 事件口 ② 与危机判据同变
  expect(r.newsQuota).toBe(0);
  expect(r.newsShare).toBe(0);
  expect(r.newsRestored).toBe(1);
  expect(r.qEnd).toBe(-0.2); // 常量用完恢复，不污染后续用例
  expect(r.sEnd).toBe(0.5);
});
