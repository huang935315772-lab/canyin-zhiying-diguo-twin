/* 探针：投诉信「先晾着」按钮是否真能被鼠标点到（排除 Playwright page.click 的稳定性误报）。
 * 用坐标鼠标点按（page.mouse.click，不过 actionability 检查）+ elementFromPoint 诊断。
 * 用法：cd ~/workspace/game-dev/sandbox && node tests/e2e/v16-probe-complaint-wait.mjs */
import { chromium } from 'playwright';
const TWIN = 'http://127.0.0.1:8896/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
const errs = [];
page.on('pageerror', e => errs.push(e.message.slice(0, 200)));
try {
  console.log('[probe-complaint-wait] 加载 ' + TWIN);
  await page.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(9000);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await page.waitForTimeout(300);
  await page.evaluate(() => {
    const st = GAME.state.immersion;
    st.queue = []; st.current = null; st.doneLog = [];
    st.lastMorningDay = GAME.state.time.day;
    return true;
  });
  const cash0 = await page.evaluate(() => GAME_CASH);
  const comp = await page.evaluate(() => {
    const day = GAME.state.time.day;
    const id = 'C-PROBE-' + day;
    const cs = custState();
    cs.complaints.push({ id: id, storeId: 1, day: day, kind: '1星差评', seg: 'office', handled: false, ref: null });
    const it = immComplaintLetter(id);
    const shown = immShowNext();
    immRenderItem(shown);
    return { id, itemId: it && it.id, title: it && it.title, shownKind: shown && shown.kind };
  });
  console.log('  投诉信入队：' + JSON.stringify(comp));
  await page.waitForTimeout(800);
  const diag = await page.evaluate(() => {
    const b = document.querySelector('.imm-opt[data-imm-opt="wait"]');
    if (!b) return { exists: false };
    const r = b.getBoundingClientRect();
    const cx = r.x + r.width / 2, cy = r.y + r.height / 2;
    const hit = document.elementFromPoint(cx, cy);
    const cs = getComputedStyle(b);
    return {
      exists: true, label: b.textContent.trim().slice(0, 12), rect: { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) },
      inViewport: r.top >= 0 && r.bottom <= window.innerHeight,
      hitIsButtonOrChild: !!hit && (hit === b || b.contains(hit)),
      hitTag: hit ? (hit.tagName + '.' + (hit.className || '').toString().slice(0, 30)) : 'none',
      pointerEvents: cs.pointerEvents, visibility: cs.visibility, disabled: b.disabled,
    };
  });
  console.log('  按钮诊断：' + JSON.stringify(diag));
  if (diag.exists) {
    const box = await page.locator('.imm-opt[data-imm-opt="wait"]').boundingBox();
    /* 真实鼠标点按：坐标点，不走 page.click 的稳定性检查 */
    await page.mouse.click(box.x + box.width / 2, box.y + box.height / 2);
    await sleep(1000);
    const after = await page.evaluate(id => ({
      overlay: !!document.querySelector('.imm-overlay'),
      dl: GAME.state.immersion.doneLog[0] || null,
      cash: GAME_CASH,
      handled: (custState().complaints.filter(x => x.id === id)[0] || {}).handled,
    }), comp.id);
    console.log('  坐标鼠标点按后：' + JSON.stringify(after));
    console.log('  现金变化：' + cash0 + ' → ' + after.cash);
    console.log('  结论：' + (!after.overlay && after.dl && after.dl.result === 'wait' && after.cash === cash0 && after.handled === false
      ? '「先晾着」真实鼠标可点、可结案，doneLog 记 wait，现金不变、投诉仍未处理 ✅'
      : '❌ 未达到预期'));
  }
  if (errs.length) console.log('  pageerror：' + errs.join(' | '));
} catch (e) {
  console.log('  ❌ 探针异常：' + (e.message || e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
}
