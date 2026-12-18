/* 验证立项失败根因：EMP id 类型 vs select 传回的 string leaderId。 */
import { chromium } from 'playwright';

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('[pageerror]', e.message.slice(0, 200)));
try {
  await page.goto('http://127.0.0.1:8899/twin.html', { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(10000);
  const r = await page.evaluate(() => {
    const out = {};
    const st = dishState();
    out.teamLeader = st.team.filter(t => t.role === '组长').map(t => ({ empId: t.empId, type: typeof t.empId }));
    const emps = GAME.state.employees.list.slice(0, 3).map(e => ({ id: e.id, type: typeof e.id }));
    out.empSample = emps;
    const leaderId = out.teamLeader.length ? out.teamLeader[0].empId : null;
    out.leaderByOrigType = leaderId != null ? !!_dishEmpById(leaderId) : null;
    out.leaderByString = leaderId != null ? !!_dishEmpById(String(leaderId)) : null;
    out.leaderByNumber = leaderId != null ? !!_dishEmpById(Number(leaderId)) : null;
    // 模拟 UI 路径：传 string leaderId
    out.uiPathString = dishUIAction('start-research', { name: '验证菜A', cat: '热菜', mainInv: '五花肉（冷鲜）', price: 48, leaderId: String(leaderId) });
    out.uiPathNumber = dishUIAction('start-research', { name: '验证菜B', cat: '热菜', mainInv: '五花肉（冷鲜）', price: 48, leaderId: Number(leaderId) });
    out.uiPathNone = dishUIAction('start-research', { name: '验证菜C', cat: '热菜', mainInv: '五花肉（冷鲜）', price: 48 });
    out.libLen = dishState().library.length;
    return out;
  });
  console.log(JSON.stringify(r, null, 2));
} finally {
  await browser.close();
}
