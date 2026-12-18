// smoke-v13-ab.mjs — 阶段2冒烟尾项探针 + 加测 A/B（带单步超时）
import { chromium } from 'playwright';
const URL = 'http://127.0.0.1:8896/twin.html';
const errs = [];
const browser = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
async function load(label) {
  const p = await browser.newPage({ viewport: { width: 1440, height: 900 } });
  p.on('pageerror', e => { errs.push(`[${label}] ` + e.message.slice(0, 200)); console.log('PAGEERROR[' + label + ']:', e.message.slice(0, 200)); });
  await p.goto(URL, { waitUntil: 'load', timeout: 90000 });
  await p.waitForTimeout(14000);
  return p;
}
async function E(page, code, ms = 60000) {
  const evalP = page.evaluate((c) => {
    try { const v = eval(c); let s; try { s = JSON.stringify(v); } catch (e) { s = undefined; } return { err: null, str: s === undefined ? String(v) : s }; }
    catch (e) { return { err: e.message, str: null }; }
  }, code);
  const r = await Promise.race([evalP, new Promise(res => setTimeout(() => res({ err: 'EVAL TIMEOUT', str: null }), ms))]);
  let val = null; try { val = JSON.parse(r.str); } catch (e) { val = r.str; }
  return { err: r.err, val };
}
function show(tag, r) { console.log(tag, r.err ? 'ERR: ' + r.err : JSON.stringify(r.val).slice(0, 800)); }

// P1 借款发生流水全局搜索
const p = await load('P');
show('P1-FLOW', await E(p, `(()=>{GAME.mut.money.borrowOp385(50000); GAME.mut.time.advanceDays(1); const gj=JSON.stringify(GAME.state); const sj=(typeof SIM!=='undefined'&&SIM.flows)?JSON.stringify(SIM.flows):''; const cj=JSON.stringify(creditState()); return {inGameState:gj.includes('借款发生'), inSIMflows:sj.includes('借款发生'), inCredit:cj.includes('借款发生'), simFlowsTail:sj.slice(-300), moneyLoans:JSON.stringify(GAME.state.money.loans).slice(0,200)};})()`));
// P2 promo 隔离系数: endPromo 前后 trafficFactor
show('P2-PROMO-ISO', await E(p, `(()=>{const s=GAME.sel.storeById(3); const f0=RIVALS.trafficFactor(s); const pf0=rivalPressureFactor(s, GAME.state.time.day); let endR=null; try{ endR=RIVALS.endPromo ? JSON.stringify(RIVALS.endPromo('weixiansheng')).slice(0,120) : 'no endPromo'; }catch(e){ endR='THREW '+e.message; } const f1=RIVALS.trafficFactor(s); const pf1=rivalPressureFactor(s, GAME.state.time.day); return {f0, pf0, endR, f1, pf1, promoFactor: f1? +(f0/f1).toFixed(4):null};})()`));
// P3 capSettleTrade 幂等 (tid)
show('P3-SETTLE', await E(p, `(()=>{capBankSecTransfer('in',20000000); const o=capPlaceOrder('founder','601101.SH','buy',1000,{type:'market'}); const pr=capProcessOrders(); const t=(capState().trades||[]).slice(-1)[0]; if(!t) return {noTrade:true, o:JSON.stringify(o).slice(0,150)}; const s0=JSON.stringify(t); const r1=capSettleTrade(t.tid); const r2=capSettleTrade(t.tid); const t2=(capState().trades||[]).find(x=>x.tid===t.tid); return {tid:t.tid, status0:t.status, r1:JSON.stringify(r1).slice(0,120), r2:JSON.stringify(r2).slice(0,120), statusAfter:t2&&t2.status, unchanged:JSON.stringify(t2)===s0};})()`));
// P4 finHistory: SIM.tick 逐日跨月末 (day 214 +27d advance -> 241, then SIM.tick 1440 x3 -> 244 跨 12/31)
show('P4-FINHIST-SIM', await E(p, `(()=>{GAME.mut.time.advanceDays(27); const d0=GAME.state.time.day; const h0=(vstate().finHistory||[]).length; for(let i=0;i<3;i++) SIM.tick(1440); const h=vstate().finHistory||[]; return {d0, dayAfter:GAME.state.time.day, h0, h1:h.length, last:h.length?JSON.stringify(h[h.length-1]).slice(0,200):null};})()`, 180000));
await p.close();

// 加测 A: dish ffDays(3) vs 逐日 3 天
const dishSnap = `(()=>{const s=dishState(); const arr=(s.library||[]); const d=arr.find(x=>x.name==='AB测试菜'); return d?{day:GAME.state.time.day, stage:d.stage, daysLeft:d.rd&&d.rd.daysLeft, cycleDays:d.rd&&d.rd.cycleDays, spent:d.rd&&d.rd.spent, quality:d.quality}:null;})()`;
const startCode = `(()=>{const r=GAME.mut.dishes.startResearch({name:'AB测试菜',cat:'热菜',mainInv:'冻品虾仁',recipe:[{inv:'冻品虾仁',qty:0.3}],price:40,difficulty:2}); return {id:r&&r.id};})()`;
const pa = await load('A-ff');
show('A-START-FF', await E(pa, startCode));
show('A-BEFORE-FF', await E(pa, dishSnap));
show('A-FFDAYS', await E(pa, `(()=>{ffDays(3); return {day:GAME.state.time.day};})()`));
await pa.waitForTimeout(1000);
show('A-AFTER-FF', await E(pa, dishSnap));
await pa.close();
const pb = await load('A-daily');
show('A-START-DY', await E(pb, startCode));
show('A-BEFORE-DY', await E(pb, dishSnap));
show('A-DAILY', await E(pb, `(()=>{for(let i=0;i<3;i++) GAME.mut.time.advanceDays(1); return {day:GAME.state.time.day};})()`, 120000));
await pb.waitForTimeout(1000);
show('A-AFTER-DY', await E(pb, dishSnap));
await pb.close();

// 加测 B: credit ffDays(5) vs 逐日 5 天
const credSnap = `(()=>{const s=creditState(); const f=GAME.sel.creditBankFeed(); return {day:GAME.state.time.day, tier:GAME.sel.creditTier(), taxGrade:s.taxGrade&&s.taxGrade.grade, inq30:f.inquiries30d, inqLen:(s.inquiries||[]).length, loanNotes:Object.keys(s.loanNotes||{}), ledgerLen:(s.ledger||[]).length, tierRaw:JSON.stringify(s.tier).slice(0,120)};})()`;
const pc = await load('B-ff');
show('B-BEFORE-FF', await E(pc, credSnap));
show('B-FFDAYS', await E(pc, `(()=>{ffDays(5); return {day:GAME.state.time.day};})()`));
await pc.waitForTimeout(1000);
show('B-AFTER-FF', await E(pc, credSnap));
await pc.close();
const pd = await load('B-daily');
show('B-BEFORE-DY', await E(pd, credSnap));
show('B-DAILY', await E(pd, `(()=>{for(let i=0;i<5;i++) GAME.mut.time.advanceDays(1); return {day:GAME.state.time.day};})()`, 180000));
await pd.waitForTimeout(1000);
show('B-AFTER-DY', await E(pd, credSnap));
await pd.close();
console.log('AB pageerrors total:', errs.length, JSON.stringify(errs.slice(0, 5)));
await browser.close();
