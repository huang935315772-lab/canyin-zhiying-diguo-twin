/* v1.8 探针 3b：场景表扬单次效果（P3 修正版：解析内联在 evaluate 内） */
import { chromium } from 'playwright';
import fs from 'node:fs';
const SHOTS = '/home/hatch/workspace/v18-shots';
const URL = 'http://127.0.0.1:8898/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const pageErrors = [];
function rec(name, ok, detail = '') {
  results.push({ name, ok, detail: String(detail).slice(0, 500) });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + String(detail).slice(0, 280) : ''));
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
const NUMS = `(() => { const txt = (document.querySelector('#immSceneHost') || {}).innerText || '';
  const m = txt.match(/满意度\\s*(\\d+)\\s*·\\s*心情\\s*(\\d+)\\s*·\\s*压力\\s*(\\d+)/);
  const h = txt.match(/健康分\\s*(\\d+)/);
  return { sat: m ? +m[1] : null, mood: m ? +m[2] : null, stress: m ? +m[3] : null, health: h ? +h[1] : null }; })()`;

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(() => { try { if (typeof SIM !== 'undefined') SIM.speed = 0; } catch (e) {} try { speed = 0; } catch (e) {} });
  await dismissImm(page);
  await page.evaluate(() => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(2); });
  await sleep(2000);
  await clickBodyBtn(page, '推门进店');
  await sleep(2000);
  const before = await page.evaluate(NUMS);
  const praiseLogBefore = await page.evaluate(() => { try { const st = immState(); return st.praiseLog ? Object.keys(st.praiseLog).length : 0; } catch (e) { return -1; } });
  await clickBodyBtn(page, '表扬店长', '#immSceneHost');
  await sleep(500);
  const toastFast = await page.evaluate(() => [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean));
  await sleep(1500);
  const after = await page.evaluate(NUMS);
  const toasts = await page.evaluate(() => [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean));
  const feed = await page.evaluate(() => { try { const st = immState(); return (st.doneLog || []).filter(q => q && q.kind === 'visit-praise').length; } catch (e) { return -1; } });
  console.log('[p3b] 表扬前：', JSON.stringify(before), '表扬后：', JSON.stringify(after), '即时toast：', JSON.stringify(toastFast), '后toast：', JSON.stringify(toasts));
  const dSat = (after.sat != null && before.sat != null) ? after.sat - before.sat : null;
  const dMood = (after.mood != null && before.mood != null) ? after.mood - before.mood : null;
  const dHealth = (after.health != null && before.health != null) ? after.health - before.health : null;
  rec('(P3) 场景点一次「表扬」满意度只 +5、心情只 +5、健康只 +1', dSat === 5 && dMood === 5 && dHealth === 1, `满意度 ${before.sat}→${after.sat}（+${dSat}），心情 ${before.mood}→${after.mood}（+${dMood}），健康 ${before.health}→${after.health}（+${dHealth}）`);
  const spurious = [...toastFast, ...toasts].some(t => t.includes('7 天内已经表扬过'));
  rec('(P3) 表扬后不出现错误的「7 天内已表扬」提示', !spurious, 'toast=' + JSON.stringify([...toastFast, ...toasts]));
  await page.screenshot({ path: `${SHOTS}/33-scene-praise.png`, timeout: 60000 }).catch(() => {});
} catch (e) {
  console.log('  ❌ 探针3b异常：' + (e && e.message || e));
  results.push({ name: '探针3b异常', ok: false, detail: String(e && e.message || e).slice(0, 200) });
} finally {
  await browser.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`\n[p3b] 汇总：${passed}/${results.length} 通过；pageerror：${pageErrors.length ? pageErrors.join(' | ') : '零'}`);
fs.writeFileSync('/home/hatch/workspace/v18-shots/v18-probe3b-results.json', JSON.stringify({ results, pageErrors }, null, 2));
if (results.some(r => !r.ok)) process.exit(1);
