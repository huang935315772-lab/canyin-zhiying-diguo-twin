import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [], cerrs = [];
page.on('pageerror', e => errs.push(e.message.slice(0,200)));
page.on('console', m => { if (m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(12000);
const out = await page.evaluate(() => {
  const has = (expr) => { try { return eval('typeof (' + expr + ')') !== 'undefined'; } catch(e) { return false; } };
  let saveToast = '';
  try { saveToast = String(eval('twinSaveNow()') || ''); } catch(e) { saveToast = 'ERR ' + e.message; }
  return {
    title: document.title,
    version: eval('TWIN_GAME_VERSION'),
    entries: {
      holdAdvisorMeeting: has('GAME.mut.founder.holdAdvisorMeeting'),
      resolveAlert: has('GAME.mut.founder.resolveSuccessorAppointmentAlert'),
      backstageMajorGate: has('GAME.sel.fdrBackstageMajorGate'),
      overseasStanding: has('GAME.sel.overseasStoreStanding'),
      overseasGuestFactor: has('GAME.sel.overseasStoreGuestFactor'),
      overseasReview: has('GAME.sel.overseasStoreReputationReview'),
      todoCategories: has('immTodoCategories'),
      todoFilter: has('immTodoFilter'),
      firstYear: has('summitResolutionFirstYear'),
    },
    saveToast,
  };
});
console.log(JSON.stringify(out, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v264-live-main.png', timeout: 90000, animations: 'disabled' });
console.log('pageerrors', errs.length, errs);
console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
if (errs.length || cerrs.length || out.version !== 'v2.64' || Object.values(out.entries).some(v=>!v)) process.exit(1);
