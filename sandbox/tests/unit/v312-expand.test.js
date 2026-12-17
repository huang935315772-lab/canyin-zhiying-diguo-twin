/* twin v3.12 A 组（拓展建设中心按真实连锁餐饮新店筹开校准）：
 * 一家店一个筹开项目：选址评估读商圈客流/同行/租金/外卖覆
 * 盖/自家距离真数打分（查不到不算分），租约谈免租期/押金/
 * 租期/递增、签约押二付一，装修按进度付首付/中期/尾款且
 * 中期款卡进度，证照（营业执照/食品经营许可/消防）跟装修
 * 进度并行办，免租与预付用完没开业空转租金按天真扣，开业
 * 真进门店名册，开业后满 30/60/90 天拿日营业额对预期复盘；
 * 花钱真扣公司现金进大事聚合口径，被拦零副作用；开局只看
 * 页面零变化，坏数据清洗。加载顺序同 twin（harness）。 */
import { test, expect } from 'vitest';
import { runInContext } from 'node:vm';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createGame, ev } from './harness.js';

const SB = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..', '..');
const J = (g, code) => JSON.parse(ev(g, `JSON.stringify(${code})`));
const cash = g => ev(g, 'GAME.state.money.cash');
const ARCH = /状态机|决策引擎|规则引擎|模型口径|内部模型|工作台皮肤|指挥中心|LLM|GOAP|模块|接口|数据库|缓存|渲染|组件|引擎|算法|系数|因子|第\s*\d+\s*天/;

function fresh(cashAmt = 2000000) {
  const g = createGame();
  ev(g, 'seedTalent()');
  ev(g, `GAME.state.money.cash = ${cashAmt}`);
  return g;
}
const advance = (g, days) => ev(g, `GAME.state.time.day += ${days}`);
const proj = (g, id) => J(g, 'expPrepInfo()').projects.find(p => p.id === id);

test('开局零变化：只看筹开页不落账不扣钱，评分读真数、缺项明说暂无', () => {
  const g = fresh();
  const cash0 = cash(g);
  const info = J(g, 'expPrepInfo()');
  expect(info.projects).toEqual([]);
  expect(info.dateText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  const html = ev(g, 'expPrepHTML()');
  for (const t of ['新店筹开', '评估这个铺位并立项', '空转租金按天扣', '还没有在筹开的店']) {
    expect(html).toContain(t);
  }
  expect(html).not.toMatch(ARCH);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.cross.expPrep')).toBeUndefined();
  // 没加载商圈数时客流/同行不算分，只算租金与距离，partial 明说
  const evl = J(g, `expPrepScore('广州', '科学城', '快餐')`);
  expect(evl.ok).toBe(true);
  expect(evl.partial).toBe(true);
  expect(evl.parts.map(p => p.label)).toEqual(['租金压力', '与自家店距离']);
  expect(evl.risks.join('')).toContain('暂无');
  expect(J(g, `expPrepScore('东京', '科学城', '快餐')`).ok).toBe(false);
  expect(J(g, `expPrepScore('广州', '不存在的商圈', '快餐')`).ok).toBe(false);
  expect(cash(g)).toBe(cash0);
  expect(ev(g, 'GAME.state.cross.expPrep')).toBeUndefined();
});

test('评分读商圈客流同行与外卖覆盖真账，位置越好租约越松', () => {
  const g = fresh();
  runInContext(fs.readFileSync(path.join(SB, 'citystats.js'), 'utf8'), g, { filename: 'citystats.js' });
  // 平台店面账：广州自家店里 2 家上了外卖
  ev(g, `GAME.state.platforms = { storefronts: GAME.state.stores.list
    .filter(s => s.city === '广州').slice(0, 2)
    .map(s => ({ storeId: s.id, status: '营业中' })) };`);
  const evl = J(g, `expPrepScore('广州', '科学城', '快餐')`);
  expect(evl.flow).toBe(31000);
  expect(evl.comp).toBe(28);
  const labels = evl.parts.map(p => p.label);
  expect(labels).toContain('商圈客流');
  expect(labels).toContain('同行多少');
  expect(labels).toContain('外卖覆盖');
  expect(evl.parts.find(p => p.label === '外卖覆盖').basis).toContain('上了外卖');
  expect(evl.score).toBeGreaterThan(0);
  expect(evl.score).toBeLessThanOrEqual(100);
  // 租约条款随分数：高分免租长、押金少、递增低
  const good = J(g, '_expPrepLeaseTerms(85, 5)');
  const bad = J(g, '_expPrepLeaseTerms(55, 5)');
  expect(good.freeDays).toBeGreaterThan(bad.freeDays);
  expect(good.depositMonths).toBeLessThan(bad.depositMonths);
  expect(good.escalatePct).toBeLessThan(bad.escalatePct);
});

test('筹开全流程：评估→签约押二付一→工程款卡进度→证照并行→开业→爬坡复盘', () => {
  const g = fresh();
  const cash0 = cash(g);
  const started = J(g, `expPrepStart('广州', '科学城', '快餐')`);
  expect(started.ok).toBe(true);
  const id = started.project.id;
  expect(started.project.stage).toBe('选址评估');
  expect(cash(g)).toBe(cash0); // 立项评估不花钱
  // 同一铺位重复立项拒绝
  expect(J(g, `expPrepStart('广州', '科学城', '快餐')`).ok).toBe(false);
  let view = proj(g, id);
  expect(view.leasePreview.signPay).toBe(view.rentMonthly * (view.leasePreview.depositMonths + 1));
  expect(view.nextStep.act).toBe('sign');

  const signed = J(g, `expPrepSign('${id}')`);
  expect(signed.ok).toBe(true);
  expect(signed.cost).toBe(view.leasePreview.signPay);
  expect(cash(g)).toBe(cash0 - signed.cost);
  view = proj(g, id);
  expect(view.stage).toBe('装修工程');
  expect(view.lease.rentStartText).toMatch(/^\d{4}年\d{1,2}月\d{1,2}日$/);
  expect(view.countdownText).toContain('离计划开业还有');
  // 没付首付不能办食品证、不能付中期款、不能开业
  expect(J(g, `expPrepCertApply('${id}', 'food')`).ok).toBe(false);
  expect(J(g, `expPrepBuildPay('${id}', 1)`).ok).toBe(false);
  expect(J(g, `expPrepOpen('${id}')`).ok).toBe(false);

  const b0 = J(g, `expPrepBuildPay('${id}', 0)`);
  expect(b0.ok).toBe(true);
  expect(b0.cost).toBe(Math.round(view.build.budget * 0.3));
  // 营业执照签约后就能办，3 天办妥
  const lic = J(g, `expPrepCertApply('${id}', 'license')`);
  expect(lic.ok).toBe(true);
  expect(proj(g, id).certs[0].status).toBe('办理中');
  advance(g, 3);
  expect(proj(g, id).certs[0].status).toBe('已办妥');
  // 中期款没付，进度卡在半程，日子照烧
  advance(g, 30);
  view = proj(g, id);
  expect(view.build.progress).toBe(50);
  expect(view.nextStep.act).toBe('build1');
  expect(J(g, `expPrepCertApply('${id}', 'food')`).reason).toContain('60%');
  const b1 = J(g, `expPrepBuildPay('${id}', 1)`);
  expect(b1.ok).toBe(true);
  // 进度放开：已过 60% 可办食品证，过 80% 可办消防
  view = proj(g, id);
  expect(view.build.progress).toBeGreaterThanOrEqual(60);
  expect(J(g, `expPrepCertApply('${id}', 'food')`).ok).toBe(true);
  advance(g, 12);
  view = proj(g, id);
  expect(view.build.progress).toBe(100);
  expect(J(g, `expPrepCertApply('${id}', 'fire')`).ok).toBe(true);
  const b2 = J(g, `expPrepBuildPay('${id}', 2)`);
  expect(b2.ok).toBe(true);
  expect(proj(g, id).stage).toBe('开业筹备');
  // 证照没齐开不了门；设备先进场
  expect(J(g, `expPrepOpen('${id}')`).reason).toContain('证照不齐');
  expect(J(g, `expPrepEquip('${id}')`).cost).toBe(30000);
  advance(g, 8); // 消防 7 天、食品证早已办妥
  view = proj(g, id);
  expect(view.certs.every(c => c.status === '已办妥')).toBe(true);
  expect(view.nextStep.act).toBe('open');

  const storesBefore = ev(g, 'GAME.state.stores.list.length');
  const totalBefore = ev(g, 'GAME_STORES');
  const opened = J(g, `expPrepOpen('${id}')`);
  expect(opened.ok).toBe(true);
  expect(opened.store.status).toBe('营业中');
  expect(opened.store.cert).toBe('齐全');
  expect(opened.store.rentMonthly).toBe(view.rentMonthly);
  expect(ev(g, 'GAME.state.stores.list.length')).toBe(storesBefore + 1);
  expect(ev(g, 'GAME_STORES')).toBe(totalBefore + 1);
  view = proj(g, id);
  expect(view.stage).toBe('爬坡跟踪');
  expect(view.targetRevenue).toBe(opened.targetRevenue);
  // 筹开花的钱与现金减少对得上，一分不差（没拖到空转）
  expect(cash0 - cash(g)).toBe(view.spent);
  expect(view.idle.due).toBe(0);

  // 爬坡复盘：没到日子做不了；满 30 天拿当下日营业额对预期
  expect(J(g, `expPrepReview('${id}')`).ok).toBe(false);
  advance(g, 30);
  ev(g, `GAME.state.stores.list.find(s => s.id === ${opened.store.id}).revenue = ${Math.round(opened.targetRevenue * 0.8)}`);
  const r30 = J(g, `expPrepReview('${id}')`);
  expect(r30.ok).toBe(true);
  expect(r30.review.milestone).toBe(30);
  expect(r30.review.attainment).toBe(80);
  expect(r30.review.verdict).toContain('爬坡');
  advance(g, 30);
  ev(g, `GAME.state.stores.list.find(s => s.id === ${opened.store.id}).revenue = ${opened.targetRevenue}`);
  expect(J(g, `expPrepReview('${id}')`).review.attainment).toBe(100);
  advance(g, 30);
  const r90 = J(g, `expPrepReview('${id}')`);
  expect(r90.review.milestone).toBe(90);
  expect(proj(g, id).stage).toBe('已复盘');
  const html = ev(g, 'expPrepHTML()');
  expect(html).toContain('开业满 90 天复盘');
  expect(html).not.toMatch(ARCH);
});

test('拖过免租期空转租金按天真扣、重复打开不重复扣，放下铺位付违约金押金不退', () => {
  const g = fresh();
  const id = J(g, `expPrepStart('深圳', '海岸城', '茶饮')`).project.id;
  expect(J(g, `expPrepSign('${id}')`).ok).toBe(true);
  expect(J(g, `expPrepBuildPay('${id}', 0)`).ok).toBe(true);
  const view0 = proj(g, id);
  const daily = Math.round(view0.rentMonthly / 30);
  // 拖到预付租金用完再过 10 天：中期款一直没付，进度卡半程
  const prepaidThrough = ev(g, `expPrepState(false).projects[0].lease.prepaidThroughDay`);
  advance(g, prepaidThrough - 214 + 10);
  const cashBefore = cash(g);
  const view = proj(g, id); // 打开页面懒结算
  expect(view.build.progress).toBe(50);
  expect(view.countdownText).toContain('已经比计划晚了');
  expect(cashBefore - cash(g)).toBe(10 * daily);
  expect(view.idle.due).toBe(0); // 已按天扣清
  const cashAfter = cash(g);
  proj(g, id); J(g, 'expPrepInfo()');
  expect(cash(g)).toBe(cashAfter); // 不重复扣
  advance(g, 3);
  proj(g, id);
  expect(cashAfter - cash(g)).toBe(3 * daily);
  // 放下铺位：违约金月租两倍，押金不退（现金只再扣违约金）
  const cashBeforeAbandon = cash(g);
  const ab = J(g, `expPrepAbandon('${id}')`);
  expect(ab.ok).toBe(true);
  expect(ab.cost).toBe(view0.rentMonthly * 2);
  expect(cashBeforeAbandon - cash(g)).toBe(ab.cost);
  expect(proj(g, id).stage).toBe('已放弃');
  advance(g, 30);
  proj(g, id);
  expect(cash(g)).toBe(cashBeforeAbandon - ab.cost); // 放弃后不再空转扣租
});

test('大事聚合门与现金不足：被拦整笔不动不落账，确认后原样办成', () => {
  const g = fresh();
  const id = J(g, `expPrepStart('广州', '科学城', '快餐')`).project.id;
  ev(g, `globalThis.__gateSum = 9600; globalThis.__rollbacks = 0; globalThis.__commits = 0;
    globalThis.governanceMajorExecuteGate = function (kind, amt, opts) {
      if (__gateSum + amt >= 10000 && !(opts && opts.founderConfirmed)) {
        return { ok: false, needFounderConfirm: true, founderMustDecide: true,
          aggregated: true, windowSumYuan: __gateSum, totalYuan: __gateSum + amt,
          amountYuan: amt, reason: '近来同类投入加起来满了要你亲手拍板的那条线。确认要办，请再确认一次；没确认之前一分钱不动、什么都不改。' };
      }
      __gateSum += amt;
      return null;
    };
    globalThis.governanceMajorGateCommit = function () { __commits++; };
    globalThis.governanceMajorGateRollback = function () { __rollbacks++; };`);
  const cash0 = cash(g);
  const blocked = J(g, `expPrepSign('${id}')`);
  expect(blocked.ok).toBe(false);
  expect(blocked.needFounderConfirm).toBe(true);
  expect(cash(g)).toBe(cash0);
  expect(proj(g, id).stage).toBe('选址评估');
  expect(proj(g, id).lease).toBeNull();
  const ok = J(g, `expPrepSign('${id}', { founderConfirmed: true })`);
  expect(ok.ok).toBe(true);
  expect(cash(g)).toBe(cash0 - ok.cost);
  expect(ev(g, '__commits')).toBeGreaterThanOrEqual(1);

  const poor = fresh(1000);
  const pid = J(poor, `expPrepStart('广州', '科学城', '快餐')`).project.id;
  const r = J(poor, `expPrepSign('${pid}')`);
  expect(r.ok).toBe(false);
  expect(r.reason).toBe('cash');
  expect(cash(poor)).toBe(1000);
  expect(proj(poor, pid).lease).toBeNull();
  // 没签约放下铺位不花钱
  expect(J(poor, `expPrepAbandon('${pid}')`).cost).toBe(0);
  expect(cash(poor)).toBe(1000);
});

test('坏数据清洗与存档往返：原型键不进账，坏项目丢弃，数钳回范围', () => {
  const g = fresh();
  const id = J(g, `expPrepStart('广州', '科学城', '快餐')`).project.id;
  J(g, `expPrepSign('${id}')`);
  const snap = ev(g, 'JSON.stringify(GAME.state.cross.expPrep)');
  ev(g, `delete GAME.state.cross.expPrep;
    expPrepRestore(JSON.parse(${JSON.stringify(snap)}));`);
  expect(proj(g, id).stage).toBe('装修工程');
  expect(proj(g, id).lease).toBeTruthy();
  ev(g, `expPrepRestore(JSON.parse('{"__proto__":{"polluted":1},"seq":"坏",'
    + '"projects":[{"id":"p1","city":"广州","area":"科学城","kind":"快餐",'
    + '"stage":"装修工程","score":999,"areaSqm":99999,"rentMonthly":-5,'
    + '"certs":{"food":{"appliedDay":214},"乱写":{"appliedDay":214}},'
    + '"reviews":[{"milestone":30,"attainment":999},{"milestone":45}]},'
    + '{"id":"p2","city":"东京","area":"科学城","kind":"快餐","stage":"选址评估"},'
    + '{"id":"p3","city":"广州","area":"科学城","kind":"快餐","stage":"乱写"}]}'));`);
  expect(ev(g, '({}).polluted')).toBeUndefined();
  const st = J(g, 'expPrepState(false)');
  expect(st.projects.map(p => p.id)).toEqual(['p1']);
  expect(st.projects[0].score).toBe(100);
  expect(st.projects[0].areaSqm).toBe(600);
  expect(Object.keys(st.projects[0].certs)).toEqual(['food']);
  expect(st.projects[0].reviews).toHaveLength(1);
  expect(st.projects[0].reviews[0].attainment).toBe(300);
  // 旧档没有台账：恢复后只看页面仍不落账
  ev(g, 'expPrepRestore(undefined);');
  expect(ev(g, 'GAME.state.cross.expPrep')).toBeUndefined();
  expect(J(g, 'expPrepInfo()').projects).toEqual([]);
  expect(ev(g, 'GAME.state.cross.expPrep')).toBeUndefined();
});
