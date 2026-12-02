import { chromium } from 'playwright';
const b = await chromium.launch();
const p = await b.newPage({ viewport: { width: 390, height: 844 } });
p.on('pageerror', e => console.log('ERR', e.message.slice(0, 80)));
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3200);
await p.screenshot({ path: '/home/hatch/workspace/game-dev/ui-framework/fw6-num.png' });
await b.close();
