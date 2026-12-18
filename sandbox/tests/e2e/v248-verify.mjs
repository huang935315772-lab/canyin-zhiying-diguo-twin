import { chromium } from 'playwright';
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit','--disable-gpu-vsync'] });
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
const errs = [], cerrs = [];
page.on('pageerror', e => errs.push(e.message.slice(0,200)));
page.on('console', m => { if (m.type()==='error' && !/Cannot style non-existing layer/.test(m.text())) cerrs.push(m.text().slice(0,200)); });
await page.goto('http://127.0.0.1:8898/twin.html', { waitUntil: 'load', timeout: 90000 });
await page.waitForTimeout(6000);
const r = await page.evaluate(() => ({
  ver: typeof TWIN_GAME_VERSION !== 'undefined' ? TWIN_GAME_VERSION : null,
  title: document.title,
  entries: {
    strategyRevise: typeof strategyRollingRevise, portfolio: typeof strategySetPortfolio,
    exitAssess: typeof strategyExitAssess, orgTick: typeof org248Tick, ssc: typeof sscSetup,
    div: typeof divStartPilot, health: typeof healthDiagnose, audit: typeof (GAME.mut.kitchen||{}).auditSupplier,
    star: typeof kitchenStoreStarFactor, trace: typeof (GAME.mut.kitchen||{}).investTrace,
    shutdownPlan: typeof brandShutdownFranchisePlan, leadBrand: typeof franchiseSetLeadBrand,
    aggLic: typeof aggLicenseInspect
  }
}));
console.log(JSON.stringify(r, null, 1));
await page.screenshot({ path: '/home/hatch/workspace/v248-live-main.png', timeout: 60000 });
console.log('pageerrors', errs.length, errs); console.log('consoleerrors', cerrs.length, cerrs);
await browser.close();
