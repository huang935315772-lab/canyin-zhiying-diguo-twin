/* v1.8 探针 3：(P1) 图钉→门店卡→单店详情链；(P2) 场景整改单次效果；
 * (P3) 场景表扬单次效果与 toast */
import { chromium } from 'playwright';
import fs from 'node:fs';
const SHOTS = '/home/hatch/workspace/v18-shots';
const URL = 'http://127.0.0.1:8898/twin.html';
const sleep = ms => new Promise(r => setTimeout(r, ms));
const results = [];
const pageErrors = [];
let shotN = 30;
function rec(name, ok, detail = '') {
  results.push({ name, ok, detail: String(detail).slice(0, 500) });
  console.log((ok ? '  ✅ ' : '  ❌ ') + name + (detail ? ' — ' + String(detail).slice(0, 280) : ''));
}
async function shot(page, tag) {
  shotN++;
  await page.screenshot({ path: `${SHOTS}/${String(shotN).padStart(2, '0')}-${tag}.png`, timeout: 60000 }).catch(() => {});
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
function sceneNums(txt) {
  const m = txt.match(/满意度\s*(\d+)\s*·\s*心情\s*(\d+)\s*·\s*压力\s*(\d+)/);
  const h = txt.match(/健康分\s*(\d+)/);
  return { sat: m ? +m[1] : null, mood: m ? +m[2] : null, stress: m ? +m[3] : null, health: h ? +h[1] : null };
}

const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 150)));
page.on('dialog', d => d.dismiss().catch(() => {}));
try {
  await page.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await page.waitForTimeout(12000);
  await page.evaluate(() => { try { if (typeof SIM !== 'undefined') SIM.speed = 0; } catch (e) {} try { speed = 0; } catch (e) {} });
  await dismissImm(page);

  // ---- P1: 图钉 → 门店卡 → 单店详情 ----
  await page.evaluate(() => document.querySelector('#rail button[data-k="map"]').click());
  await sleep(3000);
  const pin = await page.evaluate(() => {
    const mk = [...document.querySelectorAll('.maplibregl-marker')].find(e => e.offsetParent !== null && e.className.includes('cr-pin'));
    if (!mk) return { found: false };
    mk.click();
    return { found: true, title: mk.getAttribute('title') || '' };
  });
  await sleep(2000);
  const card = await page.evaluate(() => {
    const sh = document.querySelector('#crSheet');
    return { on: !!(sh && sh.classList.contains('on')), text: sh ? sh.innerText.slice(0, 200).replace(/\s+/g, ' ') : '', hasGoDetail: !!document.querySelector('#crGoDetail') };
  });
  console.log('[p3] 图钉：', JSON.stringify(pin), '门店卡：', JSON.stringify(card));
  rec('(P1) 点地图图钉打开门店卡 #crSheet', pin.found && card.on && card.hasGoDetail, card.text.slice(0, 120));
  await shot(page, 'pin-card');
  const goDetail = await page.evaluate(() => { const b = document.querySelector('#crGoDetail'); if (!b) return false; b.click(); return true; });
  await sleep(2000);
  const detail = await page.evaluate(() => ({
    title: (document.querySelector('#sheetTitle') || {}).textContent || '',
    hasReport: (document.querySelector('#sheetBody') || {}).innerText.includes('店长汇报'),
  }));
  console.log('[p3] 单店详情：', JSON.stringify({ goDetail, ...detail }));
  rec('(P1) 门店卡点「单店详情」进详情页（见店长汇报）', goDetail && detail.hasReport, detail.title);

  // ---- P2: 场景整改（1 号店）----
  await clickBodyBtn(page, '推门进店');
  await sleep(2000);
  const before2 = await page.evaluate(() => {
    const txt = (document.querySelector('#immSceneHost') || {}).innerText || '';
    const tasks = (() => { try { const t = (GAME.state.cross && GAME.state.cross.task) || []; return t.filter(x => x && x.name && x.name.indexOf('进店视察整改') === 0).length; } catch (e) { return -1; } })();
    const m = txt.match(/满意度\s*(\d+)\s*·\s*心情\s*(\d+)\s*·\s*压力\s*(\d+)/);
    const h = txt.match(/健康分\s*(\d+)/);
    return { sat: m ? +m[1] : null, mood: m ? +m[2] : null, stress: m ? +m[3] : null, health: h ? +h[1] : null, rectTasks: tasks };
  });
  await clickBodyBtn(page, '下令整改', '#immSceneHost');
  await sleep(2000);
  const after2 = await page.evaluate(() => {
    const txt = (document.querySelector('#immSceneHost') || {}).innerText || '';
    const tasks = (() => { try { const t = (GAME.state.cross && GAME.state.cross.task) || []; return t.filter(x => x && x.name && x.name.indexOf('进店视察整改') === 0).map(x => x.name); } catch (e) { return []; } })();
    const m = txt.match(/满意度\s*(\d+)\s*·\s*心情\s*(\d+)\s*·\s*压力\s*(\d+)/);
    const h = txt.match(/健康分\s*(\d+)/);
    const log = (() => { try { const st = immState(); return st.rectifyLog || {}; } catch (e) { return {}; } })();
    return { sat: m ? +m[1] : null, health: h ? +h[1] : null, rectTasks: tasks, log };
  });
  console.log('[p3] 整改前：', JSON.stringify(before2), '整改后：', JSON.stringify(after2));
  rec('(P2) 场景点一次「下令整改」只产生 1 个整改任务', after2.rectTasks.length - before2.rectTasks === 1, `任务 ${before2.rectTasks} → ${after2.rectTasks.length} 个：${JSON.stringify(after2.rectTasks)}`);
  rec('(P2) 整改健康只 -1', before2.health != null && after2.health === before2.health - 1, `健康 ${before2.health} → ${after2.health}`);
  await shot(page, 'scene-rectify');
  await page.evaluate(() => { const x = document.querySelector('[data-imm-scene-close]'); if (x) x.click(); });
  await sleep(800);

  // ---- P3: 场景表扬（2 号店，避免与 1 号店互相干扰）----
  await page.evaluate(() => { if (typeof window.twinOpenStoreDetail === 'function') window.twinOpenStoreDetail(2); });
  await sleep(2000);
  await clickBodyBtn(page, '推门进店');
  await sleep(2000);
  const before3 = await page.evaluate(() => {
    const txt = (document.querySelector('#immSceneHost') || {}).innerText || '';
    return sceneNums(txt);
  });
  await clickBodyBtn(page, '表扬店长', '#immSceneHost');
  await sleep(500);
  const toastFast = await page.evaluate(() => [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean));
  await sleep(1500);
  const after3 = await page.evaluate(() => {
    const txt = (document.querySelector('#immSceneHost') || {}).innerText || '';
    const toasts = [...document.querySelectorAll('.toast, [class*=toast]')].map(e => e.textContent.trim()).filter(Boolean);
    return { ...sceneNums(txt), toasts };
  });
  console.log('[p3] 表扬前：', JSON.stringify(before3), '表扬后：', JSON.stringify(after3), '即时toast：', JSON.stringify(toastFast));
  const dSat = (after3.sat != null && before3.sat != null) ? after3.sat - before3.sat : null;
  const dMood = (after3.mood != null && before3.mood != null) ? after3.mood - before3.mood : null;
  rec('(P3) 场景点一次「表扬」满意度只 +5（心情只 +5）', dSat === 5 && dMood === 5, `满意度 ${before3.sat}→${after3.sat}（+${dSat}），心情 ${before3.mood}→${after3.mood}（+${dMood}）`);
  const spurious = [...toastFast, ...after3.toasts].some(t => t.includes('7 天内已经表扬过'));
  rec('(P3) 表扬后不出现错误的「7 天内已表扬」提示', !spurious, 'toast=' + JSON.stringify([...toastFast, ...after3.toasts]));
  await shot(page, 'scene-praise');
} catch (e) {
  console.log('  ❌ 探针3异常：' + (e && e.message || e));
  results.push({ name: '探针3异常', ok: false, detail: String(e && e.message || e).slice(0, 200) });
} finally {
  await browser.close();
}
const passed = results.filter(r => r.ok).length;
console.log(`\n[p3] 汇总：${passed}/${results.length} 通过；pageerror：${pageErrors.length ? pageErrors.join(' | ') : '零'}`);
fs.writeFileSync('/home/hatch/workspace/v18-shots/v18-probe3-results.json', JSON.stringify({ results, pageErrors }, null, 2));
if (results.some(r => !r.ok)) process.exit(1);
