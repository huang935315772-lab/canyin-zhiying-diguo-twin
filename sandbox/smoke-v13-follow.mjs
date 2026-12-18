// smoke-v13-follow.mjs — 阶段2冒烟复核探针（主跑存疑项逐个查清）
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
async function E(page, code, ms = 90000) {
  const evalP = page.evaluate((c) => {
    try { const v = eval(c); let s; try { s = JSON.stringify(v); } catch (e) { s = undefined; } return { err: null, str: s === undefined ? String(v) : s }; }
    catch (e) { return { err: e.message, str: null }; }
  }, code);
  const timeoutP = new Promise(res => setTimeout(() => res({ err: 'EVAL TIMEOUT ' + ms + 'ms', str: null }), ms));
  const r = await Promise.race([evalP, timeoutP]);
  let val = null; try { val = JSON.parse(r.str); } catch (e) { val = r.str; }
  return { err: r.err, val };
}
function show(tag, r) { console.log(tag, r.err ? 'ERR: ' + r.err : JSON.stringify(r.val).slice(0, 900)); }

const p = await load('follow');
// F7 first (fresh state, before other mutations): WACC deep-dive
show('F7-WACC', await E(p, `(()=>{const w=valComputeWACC(); return {waccBp:w.waccBp, rfBp:w.rfBp, rfSource:w.rfSource, rfTransition:w.rfTransition, kdBp:w.kdBp, kdNote:w.kdNote, eC:w.eC, eSource:w.eSource, eInvalid:w.eInvalid, missing:w.missing};})()`));
show('F7-REPORT', await E(p, `(()=>{const r=valRunValuation(); return {id:r.id, dcfBase:r.dcfBase&&{ok:r.dcfBase.ok,error:r.dcfBase.error}, synth:r.synth, wacc:r.wacc&&{waccBp:r.wacc.waccBp,missing:r.wacc.missing}, finH:(vstate().finHistory||[]).length, reports:(vstate().reports||[]).length, summary:valLatestSummary()};})()`));
// F1 credit flows ledger
show('F1-FLOWS', await E(p, `(()=>{GAME.mut.money.borrowOp385(50000); GAME.mut.time.advanceDays(1); const m=GAME.state.money; const hits=[]; const scan=(o,path,d)=>{ if(d>4||o==null) return; if(typeof o==='string'){ if(/借款发生/.test(o)) hits.push(path+':'+o.slice(0,60)); return;} if(Array.isArray(o)){ o.slice(-30).forEach((x,i)=>scan(x,path+'['+i+']',d+1)); return;} if(typeof o==='object'){ for(const k of Object.keys(o)) scan(o[k],path+'.'+k,d+1);} }; scan(m,'money',0); const cl=creditState().ledger; return {hits:hits.slice(0,5), moneyKeys:Object.keys(m), creditLedgerTail:JSON.stringify(cl&&cl.slice?cl.slice(-3):cl).slice(0,300)};})()`));
// F2 bank quote ranking
show('F2-QUOTE', await E(p, `(()=>{const ids=['icbc','ccb','abc','boc','bocom','psbc','cmb','cib','spdb','cmbc','pingan','bob','bos','gzcb','gzrcb']; const rows=ids.map(id=>{try{const q=bankQuoteOf(id); return {id, dep:q.depTerm1y, dirType:typeof q.dir, dir:JSON.stringify(q.dir).slice(0,80)};}catch(e){return {id, err:e.message}}}); rows.sort((a,b)=>(b.dep||0)-(a.dep||0)); return {top3:rows.slice(0,3), gzrcbRank:rows.findIndex(r=>r.id==='gzrcb')+1, gzrcb:rows.find(r=>r.id==='gzrcb')};})()`));
// F3 rivals: store list + pressure + promo-affected store
show('F3-STORES', await E(p, `(()=>{return GAME.sel.storeList().map(s=>({id:s.id, name:s.name, city:s.city, pf:rivalPressureFactor(s, GAME.state.time.day), tf:RIVALS.trafficFactor(s)}));})()`));
show('F3-PROMO', await E(p, `(()=>{const acts=GAME.sel.rivalActiveActions(); const affected=GAME.sel.storeList().map(s=>({name:s.name, tf:RIVALS.trafficFactor(s)})).filter(x=>x.tf<1); return {acts, affected};})()`));
// F4 customers impulse via state.rep
show('F4-IMPULSE', await E(p, `(()=>{const b=CUST.state().rep[1].student; GAME.mut.customers.addImpulse(1,'student',-3,1,'badReview'); const mid=CUST.state().rep[1].student; GAME.mut.time.advanceDays(1); const a=CUST.state().rep[1].student; return {before:b, afterAdd:mid, afterDay:a, pending:JSON.stringify(CUST.state().pending||[]).slice(0,200)};})()`));
// F5 dish full flow
const f5a = await E(p, `(()=>{const r=GAME.mut.dishes.startResearch({name:'复核鱼片',cat:'热菜',mainInv:'冻品虾仁',recipe:[{inv:'冻品虾仁',qty:0.3},{inv:'青菜（时令）',qty:0.2}],price:48,difficulty:2}); const d=dishById(r.id); return {id:r.id, rd:d.rd, stage:d.stage, projectId:d.projectId||r.projectId||null};})()`);
show('F5-START', f5a);
const cyc = f5a.val && f5a.val.rd ? f5a.val.rd.cycleDays : null;
const did = f5a.val && f5a.val.id;
if (did && cyc) {
  show('F5-AFTER-RD', await E(p, `(()=>{GAME.mut.time.advanceDays(${cyc}); const d=dishById(${JSON.stringify(did)}); return {stage:d.stage, quality:d.quality, rd:d.rd};})()`));
  show('F5-TRIAL', await E(p, `(()=>{const r=GAME.mut.dishes.startTrial(${JSON.stringify(did)},{storeIds:[1,2],days:3,trialPrice:42}); GAME.mut.time.advanceDays(3); const rep=GAME.sel.dishTrialReport(${JSON.stringify(did)}); const s=dishState(); return {startR:JSON.stringify(r).slice(0,150), rep, trStatus:(s.trials||{})[${JSON.stringify(did)}]&&s.trials[${JSON.stringify(did)}].status};})()`));
  show('F5-LAUNCH', await E(p, `(()=>{const v0=GAME.sel.dishMenuVer(); const r=GAME.mut.dishes.trialDecide(${JSON.stringify(did)},'launch'); return {r:JSON.stringify(r).slice(0,150), menu:dishState().menu.length, v0, v1:GAME.sel.dishMenuVer(), stage:dishById(${JSON.stringify(did)}).stage};})()`));
}
// F6 capital structure + order flow
show('F6-STRUCT', await E(p, `(()=>{const st=capState(); return {acctKeys:Object.keys(st.accounts), founderKeys:Object.keys(st.accounts.founder), corpKeys:Object.keys(st.accounts.corp||{}), topKeys:Object.keys(st), tradesLen:(st.trades||[]).length};})()`));
show('F6-INTERNAL', await E(p, `(()=>{const r=capTransfer('internal',5000000,{dir:'in'}); const st=capState(); return {r, corpSec:st.accounts.corp&&st.accounts.corp.sec, groupSec:st.accounts.group&&st.accounts.group.sec};})()`));
show('F6-ORDER', await E(p, `(()=>{const r0=capBankSecTransfer('in',20000000); const sec0=capState().accounts.founder.sec.availC; const o=capPlaceOrder('founder','601101.SH','buy',1000,{type:'market'}); const pr=capProcessOrders(); const st=capState(); const j=JSON.stringify(st); const idx=j.indexOf('601101'); return {r0:JSON.stringify(r0).slice(0,120), secAvailAfterTransfer:sec0, orderRet:JSON.stringify(o).slice(0,250), procRet:JSON.stringify(pr).slice(0,200), tradesLen:(st.trades||[]).length, tradesTail:JSON.stringify((st.trades||[]).slice(-1)).slice(0,350), ctx601101:idx>=0?j.slice(Math.max(0,idx-120),idx+220):'NOT FOUND'};})()`));
show('F6-T1', await E(p, `(()=>{const st=capState(); const f=st.accounts.founder; GAME.mut.time.advanceDays(1); const st2=capState(); return {posBefore:JSON.stringify(f.pos).slice(0,250), posAfter:JSON.stringify(st2.accounts.founder.pos).slice(0,250)};})()`));
// F7b finHistory via advance 35 (cross month end from 214 -> 249)
show('F7-FINHIST', await E(p, `(()=>{const h0=(vstate().finHistory||[]).length; GAME.mut.time.advanceDays(35); const h=vstate().finHistory||[]; return {h0, h1:h.length, day:GAME.state.time.day, last:h.length?JSON.stringify(h[h.length-1]).slice(0,200):null};})()`, 180000));
console.log('follow pageerrors total:', errs.length);
await browser.close();
