/* v1.8 探针 3c：场景表扬后 #sheetToast 有无错误提示（关闭场景后读缓冲刷新） */
import { chromium } from 'playwright';
import fs from 'node:fs';
const URL = 'http://127.0.0.1:8898/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
function rec(name, ok, detail = '') {
  results.push({ name, ok, detail: String(detail).slice(0, 400) });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + String(detail).slice(0, 250) : ''));
}
async function clickBodyBtn(page, text, scope = '#sheetBody') {
  return await page.evaluate(({ text, scope }) => {
    const root = document.querySelector(scope) || document;
    const b = [...root.querySelectorAll('button')].find(x => x.offsetParent !== null && x.textContent.trim().includes(text));
    if (!b) return false;
    b.click();
    return true;
  }, { text, scope });
}
async function dismissImm(page) {
  for (let i = 0; i < 4; i++) {
    const r = await page.evaluate(() => {
      const host = document.querySelector('#immHost');
      if (!host || !host.innerText.trim()) return 'none';
      const btns = [...host.querySelectorAll('button')].filter(b => b.offsetParent !== null);
      const pick = btns.find(b => b.textContent.trim() === '知道了')
        || btns.find(b => b.textContent.includes('先晾着'))
        || btns.find(b => b.textContent.trim() === '稍后再说')
        || btns.find(b => /关闭|离开/.test(b.textContent));
      if (pick) { pick.click(); return 'clicked'; }
      return 'open';
    });
    if (r === 'none') return;
    if (r === 'clicked') { await sleep(1000); continue; }
    return;
  }
}
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => console.log('pageerror:', e.message.slice(0, 150)));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(() => { try { if (typeof SIM !== 'undefined') SIM.speed = 0; } catch (e) {} try { speed = 0; } catch (e) {} });
  await dismissImm(page);
  await page.evaluate(() => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(4); });
  await sleep(2000);
  await clickBodyBtn(page, '推门进店');
  await sleep(2000);
  const before = await page.evaluate(() => {
    const txt = (document.querySelector('#immSceneHost') || {}).innerText || '';
    const m = txt.match(/满意度\s*(\d+)/);
    return { sat: m ? +m[1] : null };
  });
  await clickBodyBtn(page, '表扬店长', '#immSceneHost');
  await sleep(1200);
  const toastOpen = await page.evaluate(() => { const el = document.querySelector('#sheetToast'); return el ? { text: el.textContent, on: el.classList.contains('on') } : null; });
  // 关场景，缓冲 toast 1 秒后刷新
  await page.evaluate(() => { const x = document.querySelector('[data-imm-scene-close]'); if (x) x.click(); });
  await sleep(1800);
  const toastAfter = await page.evaluate(() => { const el = document.querySelector('#sheetToast'); return el ? { text: el.textContent, on: el.classList.contains('on') } : null; });
  const after = await page.evaluate(() => {
    const st = immState();
    return { praiseLog: st.praiseLog || {} };
  });
  console.log('[p3c] 表扬前满意度：', JSON.stringify(before), '场景内 toast：', JSON.stringify(toastOpen), '关场景后 toast：', JSON.stringify(toastAfter));
  const bad = (toastOpen && toastOpen.text.includes('7 天内已经表扬过')) || (toastAfter && toastAfter.text.includes('7 天内已经表扬过'));
  rec('(P3c) 场景表扬成功后不弹出「7 天内已表扬」错误提示', !bad, '场景内=' + JSON.stringify(toastOpen) + ' 关闭后=' + JSON.stringify(toastAfter));
} catch (e) {
  console.log('  ❌ 探针3c异常：' + (e && e.message || e));
  results.push({ name: '探针3c异常', ok: false, detail: String(e && e.message || e).slice(0, 200) });
} finally {
  await browser.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`\n[p3c] 汇总：${passed}/${results.length} 通过`);
fs.writeFileSync('/home/hatch/workspace/v18-shots/v18-probe3c-results.json', JSON.stringify({ results }, null, 2));
if (results.some(r => !r.ok)) process.exit(1);
