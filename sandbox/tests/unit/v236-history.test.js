/* twin v2.36 · 决策历史与企业历史档案（记录层）。
 * harness 已按 twin 顺序加载 store→hq→wb→talent→expand→appr→cross→proj→life，
 * 本文件再增量加载 history/history.js。开局锚点：第 214 天 = 2026-12-03，
 * 第 243 天 = 2027-01-01。 */
import { test, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev, put } from './harness.js';

const HISTORY_JS = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..', 'history', 'history.js');

function fresh() {
  const g = createGame();
  ev(g, fs.readFileSync(HISTORY_JS, 'utf8'));
  return g;
}
function J(g, code) { return JSON.parse(ev(g, `JSON.stringify(${code})`)); }

test('查看不落键：无记录时种子大事记可见，档案字段齐全', () => {
  const g = fresh();
  const list = J(g, 'histDecisions()');
  expect(list.length).toBe(3);
  expect(list[0].title).toContain('68 家门店'); // 倒序：接手家底在最前
  expect(list[0].detail).toContain('203 名员工');
  expect(list.map(d => d.title)).toContain('行无疆餐饮管理有限公司创立');
  expect(list.map(d => d.title)).toContain('第一家门店开业');
  expect(ev(g, 'GAME.state.history')).toBeUndefined();

  const arc = J(g, 'histArchive()');
  expect(arc.foundedDay).toBe(1);
  expect(arc.foundedDate).toBe('2026年5月4日');
  expect(arc.firstStore).toBe('行无疆·广州1店');
  expect(arc.years).toEqual([]); // 没有的年份不编造
  expect(arc.storeEvents.map(d => d.title)).toEqual(['第一家门店开业']);
  expect(arc.milestones.length).toBe(3);
  expect(arc.execHistory.length).toBe(14); // 14 个中心在任负责人，只读构造
  expect(arc.execHistory.every(e => e.fromDay === null && e.toDay === null)).toBe(true);
  expect(ev(g, 'GAME.state.history')).toBeUndefined(); // 查看/渲染不落键
});

test('histRecord 落键、去重、kind 兜底与 500 条上限', () => {
  const g = fresh();
  const rec = J(g, 'histRecord("扩张", "广州新开 10 家店", "天河、海珠各开 5 家", 3200000)');
  expect(rec.day).toBe(214);
  expect(rec.kind).toBe('扩张');
  expect(rec.amountYuan).toBe(3200000);
  expect(rec.cashThenYuan).toBe(12665700); // 记录时快照当时家底
  expect(rec.storesThen).toBe(68);
  expect(ev(g, 'GAME.state.history.decisions.length')).toBe(1);

  const dup = J(g, 'histRecord("扩张", "广州新开 10 家店", "重复调用", 1)');
  expect(dup.id).toBe(rec.id); // 同日同 kind 同 title 返回已有
  expect(ev(g, 'GAME.state.history.decisions.length')).toBe(1);

  const odd = J(g, 'histRecord("没这个类", "杂事一桩")');
  expect(odd.kind).toBe('其他');
  expect(odd.amountYuan).toBeNull();
  expect(J(g, 'histRecord("投资", "")')).toBeNull(); // 没标题不记

  ev(g, 'for (var i = 0; i < 505; i++) histRecord("其他", "第" + i + "件事");');
  expect(ev(g, 'GAME.state.history.decisions.length')).toBe(500);
  expect(ev(g, 'GAME.state.history.decisions[0].title')).toBe('第5件事'); // 2 + 505 = 507 条，最旧 7 条被挤掉
});

test('histDecisions 倒序与 outcome 当时/如今对比', () => {
  const g = fresh();
  ev(g, 'GAME.state.money.cash = 100000;');
  J(g, 'histRecord("融资", "借入经营贷", "周转用", 500000)');
  ev(g, 'gDay += 30; GAME.state.money.cash = 250000; GAME.state.stores.total = 75;');
  J(g, 'histRecord("扩张", "深圳新开 7 家店")');

  const list = J(g, 'histDecisions()');
  expect(list.length).toBe(2);
  expect(list[0].title).toBe('深圳新开 7 家店'); // 最近在前
  expect(list[1].outcome).toBe('当时现金¥100,000、68家店；如今现金¥250,000、75家店');
  expect(list[1].date).toBe('2026年12月3日');
  expect(J(g, 'histDecisions(1)').length).toBe(1);
});

test('histTick 月快照：首次留家底、每月 1 日留一份、同日不重复', () => {
  const g = fresh();
  ev(g, 'seedTalent();');
  const first = J(g, 'histTick()');
  expect(first.monthly.day).toBe(214);
  expect(first.monthly.cashYuan).toBe(12665700);
  expect(first.monthly.stores).toBe(68);
  expect(first.monthly.staff).toBe(203);
  expect(first.monthly.valuationYuan).toBeNull(); // 估值读不到记 null，不编数

  expect(J(g, 'histTick()').skipped).toBe(true); // 同日重复 tick 不重复快照
  ev(g, 'gDay = 220;');
  expect(J(g, 'histTick()').monthly).toBeNull(); // 不是每月 1 日不留
  expect(ev(g, 'GAME.state.history.monthly.length')).toBe(1);

  ev(g, 'gDay = 243;'); // 2027-01-01
  const jan = J(g, 'histTick()');
  expect(jan.monthly.day).toBe(243);
  expect(ev(g, 'GAME.state.history.monthly.length')).toBe(2);
});

test('跨年汇总不编数：无账记 null，有每日营业汇总才汇总', () => {
  const g = fresh();
  ev(g, 'seedTalent(); histTick(); gDay = 243;');
  const r = J(g, 'histTick()');
  expect(r.yearly.length).toBe(1);
  expect(r.yearly[0].year).toBe(2026);
  expect(r.yearly[0].revYuan).toBeNull();
  expect(r.yearly[0].profitYuan).toBeNull();
  expect(r.yearly[0].note).toContain('暂缺');
  expect(r.yearly[0].storesEnd).toBe(68); // 年末数取当年最后一份快照
  expect(r.yearly[0].staffEnd).toBe(203);
  expect(J(g, 'histArchive()').years.length).toBe(1);
  ev(g, 'gDay = 244;');
  expect(J(g, 'histTick()').yearly).toEqual([]); // 不重复汇总

  const g2 = fresh();
  put(g2, 'SIM', { cashHistory: [
    { day: 220, rev: 10000, profit: 2000 },
    { day: 221, rev: 12000, profit: 3000 },
    { day: 243, rev: 99999, profit: 9999 }, // 次年的不算进上年
  ] });
  ev(g2, 'histTick(); gDay = 243;');
  const y = J(g2, 'histTick()').yearly[0];
  expect(y.revYuan).toBe(22000);
  expect(y.profitYuan).toBe(5000);
});

test('高管任命闭合上一任，空缺只闭合不开启', () => {
  const g = fresh();
  const a = J(g, 'histExecChange("运营总监", "王建国")');
  expect(a.fromDay).toBe(214);
  expect(a.toDay).toBeNull();
  expect(J(g, 'histExecChange("运营总监", "王建国")').fromDay).toBe(214); // 重复任命不重复记

  ev(g, 'gDay += 10;');
  const b = J(g, 'histExecChange("运营总监", "李秀英")');
  expect(b.fromDay).toBe(224);
  const arc = J(g, 'histArchive()');
  const wang = arc.execHistory.find(e => e.name === '王建国');
  const li = arc.execHistory.find(e => e.name === '李秀英');
  expect(wang.toDay).toBe(224); // 上一任闭合
  expect(li.toDay).toBeNull();
  expect(arc.milestones.some(d => d.kind === '组织' && d.detail.includes('李秀英出任运营总监'))).toBe(true);

  ev(g, 'gDay += 5; histExecChange("运营总监", "");');
  expect(J(g, 'histArchive()').execHistory.find(e => e.name === '李秀英').toDay).toBe(229);
});

test('histTick 记录员工人数变化与高管换人', () => {
  const g = fresh();
  ev(g, 'seedTalent(); histTick();');
  expect(ev(g, 'GAME.state.history.execs.length')).toBe(14); // 首次 tick 记在任底账
  expect(ev(g, 'GAME.state.history.execs.every(e => e.fromDay === null)')).toBe(true);

  ev(g, `GAME.state.employees.list.pop();
    var lead = GAME.state.employees.list.find(e => e.level === '总监' && e.dept === 'ops');
    lead.name = '新人甲';
    gDay += 1;`);
  const r = J(g, 'histTick()');
  expect(r.staffChange).toEqual({ day: 215, from: 203, to: 202 });
  expect(r.execChanges.length).toBe(1);
  expect(r.execChanges[0].name).toBe('新人甲');
  const arc = J(g, 'histArchive()');
  expect(arc.staffLog).toEqual([{ day: 215, from: 203, to: 202 }]);
  expect(arc.execHistory.find(e => e.name === '王建国').toDay).toBe(215);
  expect(arc.milestones.some(d => d.kind === '组织' && d.detail.includes('新人甲'))).toBe(true);

  ev(g, 'gDay += 1;');
  const quiet = J(g, 'histTick()'); // 没变化的日子不刷记录
  expect(quiet.staffChange).toBeNull();
  expect(quiet.execChanges).toEqual([]);
});

test('档案合并种子与决策，注册读写口，文案只写公司的事', () => {
  const g = fresh();
  J(g, 'histRecord("扩张", "成都首店开业", "进军西南", 800000)');
  ev(g, 'gDay += 3;');
  J(g, 'histRecord("关店", "关掉一家亏损店", "连续亏损半年")');
  const arc = J(g, 'histArchive()');
  expect(arc.storeEvents.map(d => d.title)).toEqual(['关掉一家亏损店', '成都首店开业', '第一家门店开业']);
  expect(arc.milestones.length).toBe(5); // 种子 3 + 决策 2，倒序合并
  expect(arc.milestones[0].title).toBe('关掉一家亏损店');

  expect(ev(g, 'GAME.mut.history.record === histRecord')).toBe(true);
  expect(ev(g, 'GAME.mut.history.execChange === histExecChange')).toBe(true);
  expect(ev(g, 'GAME.sel.histDecisions === histDecisions')).toBe(true);
  expect(ev(g, 'GAME.sel.histArchive === histArchive')).toBe(true);

  const text = JSON.stringify(arc) + JSON.stringify(J(g, 'histDecisions()'));
  for (const bad of ['模型口径', '内部模型', '状态机', '决策引擎', '规则引擎', '指挥中心', '工作台皮肤', '系数', '权重', '管线', '快照']) {
    expect(text, bad).not.toContain(bad);
  }
});

test('读档恢复以存档为准，旧档无此域删残留回种子视图', () => {
  const g = fresh();
  J(g, 'histRecord("收购", "收购一家本地小连锁", "", 2000000)');
  const saved = J(g, 'GAME.state.history');
  J(g, 'histRecord("出售", "卖掉一家店")');
  ev(g, `histRestore(${JSON.stringify(saved)});`);
  expect(J(g, 'histDecisions()').map(d => d.title)).toEqual(['收购一家本地小连锁']);

  ev(g, 'histRestore(undefined);');
  expect(ev(g, 'GAME.state.history')).toBeUndefined();
  expect(J(g, 'histDecisions()').length).toBe(3); // 回到种子大事记
});
