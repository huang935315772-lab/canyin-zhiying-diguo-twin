/* 定点探查 2：晨报 ack 点击为什么没反应（DOM 点击对照 + 直接调 ImmUI.pick） */
import { chromium } from 'playwright';
const TWIN = 'http://127.0.0.1:8896/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } });
const page = await ctx.newPage();
page.on('pageerror', e => console.log('  [pageerror] ' + e.message.slice(0, 200)));
try {
  await page.goto(TWIN, { waitUntil: 'load', timeout: 90000 });
  await page.waitForFunction(() => { const el = document.querySelector('#stCash'); return el && el.textContent.includes('¥'); }, null, { timeout: 90000 });
  await page.waitForTimeout(8000);
  await page.evaluate(() => document.querySelector('.spd button[data-spd="0"]').click());
  await sleep(300);
  await page.evaluate(() => {
    const st = GAME.state.immersion;
    st.queue = []; st.current = null; st.doneLog = []; st.lastMorningDay = -1;
    immMorningBrief(GAME.state.time.day);
    immRenderItem(immShowNext());
    return true;
  });
  await sleep(500);
  const dom = await page.evaluate(() => {
    const btns = [...document.querySelectorAll('.imm-opt[data-imm-opt="ack"]')];
    const b = btns[0];
    const r = b ? b.getBoundingClientRect() : null;
    const hit = r ? document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2) : null;
    return {
      overlays: document.querySelectorAll('.imm-overlay').length,
      ackBtns: btns.length,
      rect: r ? { x: Math.round(r.x), y: Math.round(r.y), w: Math.round(r.width), h: Math.round(r.height) } : null,
      hitIsButton: !!hit && (hit === b || b.contains(hit)),
      hitDesc: hit ? (hit.tagName + '.' + (hit.className || '').toString().slice(0, 40)) : 'none',
      hostChildren: (document.getElementById('immHost') || {}).childElementCount,
    };
  });
  console.log('  DOM 状态：' + JSON.stringify(dom));
  /* ① DOM 点击对照 */
  await page.evaluate(() => document.querySelector('.imm-opt[data-imm-opt="ack"]').click());
  await sleep(800);
  const afterDom = await page.evaluate(() => ({
    overlay: !!document.querySelector('.imm-overlay'),
    lastMorningDay: GAME.state.immersion.lastMorningDay,
    doneLog: GAME.state.immersion.doneLog.length,
    qLen: immQueueList().length,
  }));
  console.log('  DOM 点击后：' + JSON.stringify(afterDom));
  if (afterDom.overlay) {
    /* ② 直接调 ImmUI.pick */
    const r = await page.evaluate(() => {
      const it = immGetCurrent();
      if (!it) return 'no current';
      ImmUI.pick(it.id, 'ack', null, null);
      return 'picked';
    });
    await sleep(800);
    const afterPick = await page.evaluate(() => ({
      overlay: !!document.querySelector('.imm-overlay'),
      lastMorningDay: GAME.state.immersion.lastMorningDay,
      doneLog: GAME.state.immersion.doneLog.length,
    }));
    console.log('  直接 ImmUI.pick（' + r + '）后：' + JSON.stringify(afterPick));
    if (afterPick.overlay) {
      /* ③ 直接调 immChoose */
      const r2 = await page.evaluate(() => {
        const it = immGetCurrent();
        if (!it) return 'no current';
        return immChoose(it.id, 'ack');
      });
      await sleep(800);
      const afterChoose = await page.evaluate(() => ({
        overlay: !!document.querySelector('.imm-overlay'),
        lastMorningDay: GAME.state.immersion.lastMorningDay,
        doneLog: GAME.state.immersion.doneLog.length,
      }));
      console.log('  直接 immChoose（' + JSON.stringify(r2) + '）后：' + JSON.stringify(afterChoose));
    }
  }
} catch (e) {
  console.log('  ❌ 探查异常：' + (e.message || e).slice(0, 300));
} finally {
  await browser.close().catch(() => {});
}
