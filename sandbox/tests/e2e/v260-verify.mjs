import { chromium } from 'playwright';
const BENIGN = /Cannot style non-existing layer "(winlights|mallglow|cars-glow)"/;
const pageErrors = [], consoleErrors = [];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
page.on('pageerror', e => pageErrors.push(e.message.slice(0, 200)));
page.on('console', m => { if (m.type() === 'error' && !BENIGN.test(m.text())) consoleErrors.push(m.text().slice(0, 200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'domcontentloaded', timeout: 90000, animations: 'disabled' });
await page.waitForTimeout(6000);
const probe = await page.evaluate(() => {
  const out = {};
  out.title = document.title;
  try { out.version = TWIN_GAME_VERSION; } catch (e) { out.version = 'ERR ' + e.message; }
  const fns = ['summitHoldReview','summitSetPlan','summitBrandAudit','summitHTML','summitV260Tick','fdr2SuccessionHTML'];
  out.fns = {}; for (const f of fns) out.fns[f] = typeof window[f];
  try { out.mutSummit = Object.keys(GAME.mut.summit); } catch (e) { out.mutSummit = 'ERR'; }
  try { out.mutFounderSucc = ['startSuccessionPlan','enrollSuccessor','charterReview','rebalance'].map(k => k + ':' + typeof GAME.mut.founder[k]); } catch (e) { out.mutFounderSucc = 'ERR'; }
  try { out.summitKeyBefore = !!(GAME.state && GAME.state.summit); } catch (e) {}
  try { out.summitHTMLLen = summitHTML().length; } catch (e) { out.summitHTMLLen = 'ERR ' + e.message; }
  try { out.succHTMLLen = fdr2SuccessionHTML().length; } catch (e) { out.succHTMLLen = 'ERR ' + e.message; }
  try { out.saveToast = twinSaveNow ? 'fn' : 'no'; const r = twinSaveNow(); out.saveResult = JSON.stringify(r).slice(0, 200); } catch (e) { out.saveResult = 'ERR ' + e.message; }
  return out;
});
console.log(JSON.stringify(probe, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v260-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageErrors:', JSON.stringify(pageErrors));
console.log('consoleErrors:', JSON.stringify(consoleErrors));
await browser.close();
