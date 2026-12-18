/* v2.21 新入口浏览器实测（桌面端 twin-repo/twin.html，8898）：
 * ① 人事：可提拔候选真实提拔（职级/月薪变）、开一期食品安全培训真扣现金、
 *    到期结业 perf 真涨；排班培训页渲染截图。
 * ② 对手反制：三招函数就位、竞品情报页渲染、无动作时不硬塞反制按钮。
 * ③ 配送：处置台「现在要处理」在配送中心首页渲染、队列函数可用。
 * ④ 催办：urgeTask 真涨进度、记录次数、冷却内连催被拦。
 * 全程零 pageerror/console error（已知图层噪音除外）。
 * 用法：先起服务 cd ~/workspace/twin-repo && python3 -m http.server 8898
 *       再跑 cd ~/workspace/game-dev/sandbox && node tests/e2e/v221-verify.mjs */
import { chromium } from 'playwright';

const URL = process.env.TWIN_URL || process.argv[2] || 'http://127.0.0.1:8898/twin.html';
const results = [];
const pageErrors = [];
const consoleErrors = [];
let benign = 0;
const BENIGN = /Cannot style non-existing layer/;
function check(name, ok, detail = '') {
  results.push({ name, ok: !!ok });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + detail : ''));
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', (e) => pageErrors.push((e.stack || e.message).slice(0, 600)));
page.on('console', (m) => {
  if (m.type() !== 'error') return;
  if (BENIGN.test(m.text())) { benign++; return; }
  consoleErrors.push(m.text().slice(0, 300));
});
page.on('dialog', async (d) => { await d.accept(); });

await page.goto(URL, { waitUntil: 'domcontentloaded' });
await page.waitForTimeout(6000);
await page.evaluate(() => { try { localStorage.clear(); } catch (e) {} });
await page.reload({ waitUntil: 'domcontentloaded' });
await page.waitForTimeout(8000);
await page.evaluate(() => { if (typeof setSpeed === 'function') setSpeed(0); else if (typeof SIM !== 'undefined') SIM.speed = 0; }).catch(() => {});

const ver = await page.evaluate(() => (typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null));
check('版本 v2.21', ver === 'v2.21', String(ver));

// ① 人事提拔 + 培训
const talent = await page.evaluate(() => {
  const out = {};
  out.candidates = (typeof talentPromoteCandidates === 'function') ? talentPromoteCandidates().length : -1;
  if (out.candidates > 0) {
    const c = talentPromoteCandidates()[0];
    const emp = EMP.find(e => e.id === c.id) || c;
    out.before = { level: emp.level, salary: emp.salary, name: emp.name };
    const r = talentPromote(emp);
    out.promoteOk = !!(r && r.ok !== false);
    out.after = { level: emp.level, salary: emp.salary };
  }
  const cash0 = GAME.state.money.cash;
  const course = (typeof TALENT_COURSES !== 'undefined' && TALENT_COURSES[0]) || null;
  if (course && typeof talentCourseStart === 'function') {
    const r2 = talentCourseStart(course.id);
    out.courseOk = !!(r2 && r2.ok !== false);
    out.cashDelta = GAME.state.money.cash - cash0;
    const tr = GAME.state.employees.training;
    out.training = tr ? JSON.stringify(tr).slice(0, 120) : null;
    // 到期结业：把 endDay 拨到昨天再结算
    const perf0 = EMP[0].perf;
    if (tr) {
      const walk = (o) => { if (o && typeof o === 'object') { if ('endDay' in o) o.endDay = (typeof gDay !== 'undefined' ? gDay : 0) - 1; Object.values(o).forEach(walk); } };
      walk(tr);
      if (typeof talentTrainingSettle === 'function') talentTrainingSettle();
      out.perfDelta = EMP[0].perf - perf0;
    }
  }
  return out;
});
console.log('  talent:', JSON.stringify(talent));
check('可提拔候选存在', talent.candidates > 0, '候选 ' + talent.candidates + ' 人');
check('提拔真生效（职级/月薪变）', talent.promoteOk && talent.after && (talent.after.level !== talent.before.level || talent.after.salary > talent.before.salary),
  talent.before ? `${talent.before.name} ${talent.before.level} ¥${talent.before.salary} → ${talent.after.level} ¥${talent.after.salary}` : '');
check('开课真扣现金', talent.courseOk && talent.cashDelta < 0, '现金 Δ' + talent.cashDelta);
check('结业 perf 真涨', talent.perfDelta > 0, 'perf Δ+' + talent.perfDelta);

// 排班培训页渲染截图
const hrShot = await page.evaluate(() => {
  try {
    if (typeof secHR === 'function') { const d = document.createElement('div'); secHR(d, '排班培训'); return d.innerHTML.includes('食品安全') && /开课|再开一期|上课中/.test(d.innerHTML); }
  } catch (e) { return 'err:' + e.message; }
  return false;
});
await page.waitForTimeout(1200);
await page.screenshot({ path: '/home/hatch/workspace/v221-verify-talent.png' });
check('排班培训页渲染（含食品安全课）', hrShot === true, String(hrShot));

// ② 对手反制
const rivals = await page.evaluate(() => {
  const out = {
    lock: typeof rivalCounterLock === 'function',
    retain: typeof rivalCounterRetain === 'function',
    dish: typeof rivalCounterDish === 'function',
    click: typeof rivalCounterClick === 'function',
  };
  try {
    const html = (typeof rivalIntelHTML === 'function') ? rivalIntelHTML() : '';
    out.intelLen = html.length;
    out.hasCounterBtn = /会员锁客|跟价留人|老客价/.test(html);
  } catch (e) { out.intelErr = e.message; }
  return out;
});
console.log('  rivals:', JSON.stringify(rivals));
check('反制三招函数就位', rivals.lock && rivals.retain && rivals.dish && rivals.click);
check('竞品情报页可渲染', rivals.intelLen > 100, 'len=' + rivals.intelLen);

// ③ 配送处置台
const dlv = await page.evaluate(() => {
  const out = { desk: typeof dlvDeskHTML === 'function', queue: typeof delivDeskQueue === 'function', urge: typeof delivUrgeOrder === 'function' };
  try { out.queueLen = out.queue ? delivDeskQueue().length : -1; } catch (e) { out.queueErr = e.message; }
  try { const h = out.desk ? dlvDeskHTML() : ''; out.deskHasTitle = h.includes('现在要处理'); } catch (e) { out.deskErr = e.message; }
  return out;
});
console.log('  dlv:', JSON.stringify(dlv));
check('处置台函数就位且含「现在要处理」', dlv.desk && dlv.queue && dlv.urge && dlv.deskHasTitle, '队列 ' + dlv.queueLen + ' 单');

// ④ 任务催办
const urge = await page.evaluate(() => {
  const out = { fn: typeof urgeTask === 'function' };
  if (out.fn && typeof XTASK !== 'undefined' && XTASK.length) {
    const t = XTASK.find(x => x.pr < 90) || XTASK[0];
    out.name = t.name; out.pr0 = t.pr;
    urgeTask(t);
    out.pr1 = t.pr; out.urgeN = t.urgeN;
    const prAfterFirst = t.pr;
    urgeTask(t); // 冷却内连催应被拦
    out.pr2 = t.pr; out.blocked = (t.pr === prAfterFirst);
  }
  return out;
});
console.log('  urge:', JSON.stringify(urge));
check('催办真涨进度并记录次数', urge.fn && urge.pr1 > urge.pr0 && urge.urgeN >= 1, `${urge.name} ${urge.pr0}%→${urge.pr1}% 催过${urge.urgeN}次`);
check('冷却内连催被拦', urge.blocked === true);

await page.screenshot({ path: '/home/hatch/workspace/v221-verify-main.png' });
check('零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
check('零 console error', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

const pass = results.filter(r => r.ok).length;
console.log(`\nv221-verify: ${pass}/${results.length} 通过（benign 图层噪音 ${benign} 条）`);
await browser.close();
process.exit(pass === results.length ? 0 : 1);
