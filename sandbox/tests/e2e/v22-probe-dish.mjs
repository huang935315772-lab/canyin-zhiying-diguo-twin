/* 探查菜品立项失败根因：直接在 twin-repo 页面里读 dishState / team / leader。 */
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 200)));
try {
  await page.goto('http://127.0.0.1:8899/twin.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(10000);
  const r = await page.evaluate(() => {
    const out = {};
    out.hasDishState = typeof dishState === 'function';
    out.hasMut = !!(window.GAME && GAME.mut && GAME.mut.dishes);
    try {
      const st = dishState();
      out.stateIsSame = (window.GAME.state.dishes === st);
      out.keys = Object.keys(window.GAME.state.dishes || {});
      out.libraryLen = st.library.length;
      out.teamLen = st.team.length;
      out.team = st.team.map(t => ({ role: t.role, empId: t.empId, name: t.name }));
      out.employeesLen = (GAME.state.employees && GAME.state.employees.list) ? GAME.state.employees.list.length : 'NO-EMP-LIST';
      out.leaderViaTeam = (typeof _dishTeamEmp === 'function') ? !!_dishTeamEmp(st, '组长') : 'no-fn';
      out.leaderEmp = (typeof _dishEmpById === 'function' && st.team.length) ? !!_dishEmpById(st.team[0].empId) : 'n/a';
      out.empById0 = (typeof _dishEmpById === 'function') ? String(_dishEmpById(st.team.length ? st.team[0].empId : 'x')) : 'no-fn';
    } catch (e) { out.err = e.message.slice(0, 300); }
    return out;
  });
  console.log(JSON.stringify(r, null, 2));
  // 直接调 dishUIAction 看返回
  const r2 = await page.evaluate(() => {
    try {
      const invs = (typeof dishInvRows === 'function') ? dishInvRows().map(x => x[0]) : [];
      const res = dishUIAction('start-research', { name: '酸汤鱼片', cat: '热菜', mainInv: invs[0] || '五花肉（冷鲜）', price: 48 });
      return { res, invs: invs.slice(0, 5), libLen: dishState().library.length };
    } catch (e) { return { err: e.message.slice(0, 300) }; }
  });
  console.log(JSON.stringify(r2, null, 2));
} finally {
  await browser.close();
}
