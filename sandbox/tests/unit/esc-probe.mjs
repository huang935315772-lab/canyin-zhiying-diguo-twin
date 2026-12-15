// v2.1 升级触发线调校探测（规格证据，非业务代码，不进 twin.html 拼版）。
// 用法：node tests/unit/esc-probe.mjs [donor|40]
//   donor：createEmp3World 原样（三店 seats 40/250/250，250 座为测试捐赠者）；
//   40：三店 seats 统一 40（真实店量级，规格 §4 的主依据）。
// 方法：种子 42/7/123 × 14 天，逐小时 tick(60) 后采样 emp3GoalUtilities（三店），
// 统计三目标效用分布与候选阈值下的模拟升级次数（连续 2 小时 ≥T，24 小时冷却）。
// 2026-12-11 实测结果见 sandbox/SIMV2-STAGE5-SPEC.md §4（两表原文照录）。
import { createEmp3World } from './sim2-shadow.js';
import { ev } from './harness.js';

const GOALS = ['keepCook', 'cutLost', 'clearBacklog'];
const mode = process.argv[2] === 'donor' ? 'donor' : '40';
function quant(s, q) { if (!s.length) return null; return s[Math.min(s.length - 1, Math.max(0, Math.floor(q * s.length)))]; }
function countEsc(series, Tg) {
  let n = 0; const streak = { keepCook: 0, cutLost: 0, clearBacklog: 0 };
  const cool = { keepCook: -1, cutLost: -1, clearBacklog: -1 };
  for (const s of series) {
    const absH = s.day * 24 + s.hour;
    for (const g of GOALS) {
      if (s.u[g] >= Tg[g]) streak[g]++; else streak[g] = 0;
      if (streak[g] >= 2 && absH >= cool[g]) { n++; streak[g] = 0; cool[g] = absH + 24; }
    }
  }
  return n;
}
const seeds = [42, 7, 123];
const DAYS = 14;
const all = { keepCook: [], cutLost: [], clearBacklog: [] };
const perStoreSeries = [];
const dayMax = { keepCook: [], cutLost: [], clearBacklog: [] };
const dayTotals = [];
for (const seed of seeds) {
  const g = createEmp3World(seed);
  if (mode === '40') ev(g, 'GAME.state.stores.list.forEach(s => { s.seats = 40; }); cust2Ensure();');
  const nStores = ev(g, 'GAME.state.stores.list.length');
  for (let d = 0; d < DAYS; d++) {
    const dm = { keepCook: 0, cutLost: 0, clearBacklog: 0 };
    for (let h = 0; h < 24; h++) {
      ev(g, 'SIM.tick(60)');
      for (let si = 0; si < nStores; si++) {
        const r = ev(g, `(() => { const s = GAME.state.stores.list[${si}]; const c = emp3GoalUtilities(s); return {u: c.utilities}; })()`);
        if (!r || !r.u) continue;
        const day = ev(g, 'SIM.day');
        for (const gg of GOALS) { all[gg].push(r.u[gg]); if (r.u[gg] > dm[gg]) dm[gg] = r.u[gg]; }
        let srec = perStoreSeries.find(x => x.seed === seed && x.store === si);
        if (!srec) { srec = { seed, store: si, series: [] }; perStoreSeries.push(srec); }
        srec.series.push({ day, hour: h, u: r.u });
      }
    }
    for (const gg of GOALS) dayMax[gg].push(dm[gg]);
    const tot = ev(g, `(() => { const D = SIM.day - 1; const c2 = GAME.state.sim2.cust.dayStats[D] || {}; let arr=0, paid=0, lost=0, riv=0; for (const k in c2) { arr += c2[k].arrived||0; paid += c2[k].paid||0; lost += c2[k].lost||0; const rb = c2[k].rivalBySeg||{}; for (const s in rb) riv += rb[s]||0; } return {day: D, arr, paid, lost, riv}; })()`);
    dayTotals.push(tot);
  }
}
function summ(name, arr) {
  const s = [...arr].sort((a, b) => a - b);
  const ge = t => arr.filter(v => v >= t).length;
  console.log(name + ': n=' + arr.length + ' max=' + (s.length ? s[s.length - 1].toFixed(3) : '—') +
    ' p99=' + quant(s, 0.99) + ' p95=' + quant(s, 0.95) + ' p90=' + quant(s, 0.90) + ' p50=' + quant(s, 0.5) +
    ' mean=' + (arr.reduce((a, b) => a + b, 0) / arr.length).toFixed(3) +
    ' | >=1.0:' + ge(1.0) + ' >=0.8:' + ge(0.8) + ' >=0.7:' + ge(0.7) + ' >=0.6:' + ge(0.6) + ' >=0.5:' + ge(0.5));
}
console.log('mode=' + mode + ' seeds=' + seeds.join(',') + ' days=' + DAYS + ' stores=3');
for (const gg of GOALS) summ('U(' + gg + ')', all[gg]);
for (const gg of GOALS) {
  const s = [...dayMax[gg]].sort((a, b) => a - b);
  console.log('dayMax U(' + gg + '): days=' + s.length + ' max=' + s[s.length - 1].toFixed(3) +
    ' p50=' + quant(s, 0.5).toFixed(3) + ' p90=' + quant(s, 0.9).toFixed(3) +
    ' days>=1.0:' + s.filter(v => v >= 1.0).length + ' days>=0.8:' + s.filter(v => v >= 0.8).length +
    ' days>=0.6:' + s.filter(v => v >= 0.6).length + ' days>=0.5:' + s.filter(v => v >= 0.5).length);
}
const totArr = dayTotals.reduce((a, x) => a + x.arr, 0), totLost = dayTotals.reduce((a, x) => a + x.lost, 0);
console.log('totals: arr=' + totArr + ' lost=' + totLost + ' lostRate=' + (totArr ? (totLost / totArr).toFixed(4) : '—') +
  ' rival/day range=' + Math.min(...dayTotals.map(x => x.riv)) + '–' + Math.max(...dayTotals.map(x => x.riv)));
for (const Tg of [{ keepCook: 1.0, cutLost: 1.0, clearBacklog: 1.0 }, { keepCook: 0.6, cutLost: 0.6, clearBacklog: 0.6 }, { keepCook: 0.55, cutLost: 0.5, clearBacklog: 0.5 }, { keepCook: 0.5, cutLost: 0.5, clearBacklog: 0.5 }]) {
  const counts = perStoreSeries.map(x => countEsc(x.series, Tg));
  const tot = counts.reduce((a, b) => a + b, 0);
  console.log('per-goal ' + JSON.stringify(Tg) + ': [' + counts.join(',') + '] total=' + tot + ' avg/store/7d=' + (tot / perStoreSeries.length / 2).toFixed(2));
}
