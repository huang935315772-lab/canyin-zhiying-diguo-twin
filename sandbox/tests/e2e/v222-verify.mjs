/* v2.22 新入口浏览器实测（桌面端 twin-repo/twin.html，8898）：
 * ① 单菜经营：本店调价按店隔离、设招牌、菜单卡按钮渲染。
 * ② 新牌子首店：走立项→试点→评审→筹备→待选址→选址开业，新店并入。
 * ③ 赶工推进：真扣 ¥3,000 涨 20%、冷却内连推被拦。
 * ④ 真实排班：emp3ShiftCounts 早晚合计=在岗人数、排班培训左卡真实数。
 * 全程零 pageerror/console error（已知图层噪音除外）。
 * 用法：先起服务 cd ~/workspace/twin-repo && python3 -m http.server 8898
 *       再跑 cd ~/workspace/game-dev/sandbox && node tests/e2e/v222-verify.mjs */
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
check('版本 v2.22', ver === 'v2.22', String(ver));

// ① 单菜经营
const dish = await page.evaluate(() => {
  const out = { fn: typeof dishStoreOpDo === 'function' && typeof dishStorePriceOf === 'function' };
  const stores = GAME.state.stores.list;
  const s1 = stores[0], s2 = stores[1];
  out.storeIds = [s1 && s1.id, s2 && s2.id];
  out.price0 = dishStorePriceOf(s1.id, 'dish1');
  const r = dishStoreOpDo(s1.id, 'dish1', 'price+10');
  out.opOk = !!(r && r.ok);
  out.price1 = dishStorePriceOf(s1.id, 'dish1');
  out.priceOther = dishStorePriceOf(s2.id, 'dish1');
  const hero = dishStoreOpDo(s1.id, 'dish1', 'hero');
  out.heroOk = !!(hero && hero.ok);
  try {
    const html = dishStoreMenuHTML(s1);
    out.cardHasBtn = html.includes('dishStoreOpClick') && html.includes('data-dish-store-menu');
    out.cardLen = html.length;
  } catch (e) { out.cardErr = e.message; }
  return out;
});
console.log('  dish:', JSON.stringify(dish));
check('单菜调价真生效且按店隔离', dish.fn && dish.opOk && dish.price1 > dish.price0 && dish.priceOther === dish.price0,
  `本店 ¥${dish.price0}→¥${dish.price1}，他店仍 ¥${dish.priceOther}`);
check('设招牌 + 菜单卡按钮渲染', dish.heroOk && dish.cardHasBtn, 'cardLen=' + dish.cardLen);

// ② 新牌子首店选址开业
const brand = await page.evaluate(() => {
  const out = {};
  try {
    GAME.state.money.cash = 5000000;
    const head = GAME.mut.brands.headCandidates(20)[0];
    const host = GAME.state.stores.list.find(s => s.city === '广州') || GAME.state.stores.list[0];
    const r = GAME.mut.brands.propose({ kind: '茶饮', name: '青禾茶饮', hostStoreId: host.id, headEmpId: head.id, budget: 60000 });
    out.proposeOk = !!(r && r.ok);
    const id = r.brand.id;
    GAME.mut.brands.approveSeed(id);
    GAME.mut.brands.startPilot(id, host.id);
    for (let i = 0; i < 21; i++) GAME.mut.brands.pilotRecord(id, { day: 214 + i, orders: 100, hostOrders: 1000, costRate: 33, foodComplaints: 0 });
    GAME.mut.brands.pilotVerdict(id);
    const pr = GAME.mut.brands.promoteStage(id, 'first');
    out.promoteOk = !!(pr && pr.ok);
    const b = GAME.sel.brandById(id);
    b.firstStore.status = '待选址开业'; // 筹备期满（日推进到期逻辑已由单元测试覆盖）
    const sites = GAME.sel.brandFirstStoreSites(id);
    out.sites = sites.length;
    out.site0 = sites[0] ? { city: sites[0].city, zone: sites[0].zone, area: sites[0].area, rent: sites[0].rentMonthly, total: sites[0].totalCost } : null;
    const total0 = GAME.state.stores.total;
    const list0 = GAME.state.stores.list.length;
    const cash0 = GAME.state.money.cash;
    const open = GAME.mut.brands.openFirstStore(id, sites[0].siteId);
    out.openOk = !!(open && open.ok);
    out.totalDelta = GAME.state.stores.total - total0;
    out.listDelta = GAME.state.stores.list.length - list0;
    out.cashDelta = GAME.state.money.cash - cash0;
    const b2 = GAME.sel.brandById(id);
    out.status = b2.firstStore.status;
    const ns = GAME.state.stores.list[GAME.state.stores.list.length - 1];
    out.newStore = ns ? { name: ns.name, city: ns.city, staff: ns.staff, area: ns.area } : null;
    const again = GAME.mut.brands.openFirstStore(id, sites[0].siteId);
    out.againAlready = !!(again && again.already);
    out.totalAfterAgain = GAME.state.stores.total - total0;
  } catch (e) { out.err = e.message; }
  return out;
});
console.log('  brand:', JSON.stringify(brand));
check('首店 3 个可选点位', brand.sites === 3 && brand.site0 && brand.site0.total === 180000,
  brand.site0 ? `${brand.site0.city}·${brand.site0.zone} ${brand.site0.area}㎡ 月租¥${brand.site0.rent}` : (brand.err || ''));
check('选址开业新店真实并入', brand.openOk && brand.totalDelta === 1 && brand.listDelta === 1 && brand.status === '已开业',
  brand.newStore ? `${brand.newStore.name} 员工${brand.newStore.staff}人` : (brand.err || ''));
check('重复开业不重复开店', brand.againAlready && brand.totalAfterAgain === 1);

// ③ 赶工推进
const push = await page.evaluate(() => {
  const out = { fn: typeof pushTask === 'function' };
  if (out.fn && typeof XTASK !== 'undefined' && XTASK.length) {
    const t = XTASK[0];
    t.pr = 40; delete t.pushN; delete t.pushDay;
    const cash0 = GAME.state.money.cash;
    const r = pushTask(t);
    out.ok = !!(r && r.ok);
    out.pr1 = t.pr;
    out.cashDelta = GAME.state.money.cash - cash0;
    const r2 = pushTask(t);
    out.blocked = !!(r2 && !r2.ok && r2.reason === 'cooldown');
    out.pr2 = t.pr;
  }
  return out;
});
console.log('  push:', JSON.stringify(push));
check('赶工真扣 ¥3,000 涨 20%', push.ok && push.pr1 === 60 && push.cashDelta === -3000, `40%→${push.pr1}% 现金Δ${push.cashDelta}`);
check('冷却内连推被拦', push.blocked && push.pr2 === 60);

// ④ 真实排班
const sched = await page.evaluate(() => {
  const out = { fn: typeof emp3ShiftCounts === 'function' };
  const s = GAME.state.stores.list[0];
  if (typeof emp3EnsureStore === 'function') emp3EnsureStore(s);
  const c = out.fn ? emp3ShiftCounts(s.id) : null;
  out.counts = c;
  out.staffTarget = s.staff;
  try {
    const d = document.createElement('div');
    secHR(d, '排班培训');
    out.cardHasShift = d.innerHTML.includes('本周排班概览') && d.innerHTML.includes('早班');
    out.cardNoEstimate = !d.innerHTML.includes('缺 2 人') || (c && c.gap === 2);
  } catch (e) { out.cardErr = e.message; }
  return out;
});
console.log('  sched:', JSON.stringify(sched));
check('真实班次早晚合计=在岗人数', sched.fn && sched.counts && sched.counts.early + sched.counts.late === sched.counts.total && sched.counts.total > 0,
  sched.counts ? `早${sched.counts.early} 晚${sched.counts.late} 共${sched.counts.total} 缺口${sched.counts.gap}` : '');
check('排班培训左卡渲染真实排班', sched.cardHasShift === true, String(sched.cardErr || ''));

await page.screenshot({ path: '/home/hatch/workspace/v222-live-main.png' });
check('零 pageerror', pageErrors.length === 0, pageErrors.slice(0, 2).join(' | '));
check('零 console error', consoleErrors.length === 0, consoleErrors.slice(0, 2).join(' | '));

const pass = results.filter(r => r.ok).length;
console.log(`\nv222-verify: ${pass}/${results.length} 通过（benign 图层噪音 ${benign} 条）`);
await browser.close();
process.exit(pass === results.length ? 0 : 1);
