import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message.slice(0, 200)));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 200)); });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(3000);
async function section(name, fn) {
  try { const r = await p.evaluate(fn); console.log(name + ':', JSON.stringify(r)); }
  catch (e) { console.log(name + ': FAILED ' + String(e).slice(0, 300)); }
}
await section('echarts', async () => {
  await new Promise((res, rej) => { const s = document.createElement('script'); s.src = './vendor/echarts.min.js'; s.onload = res; s.onerror = () => rej(new Error('load fail')); document.head.appendChild(s); });
  return { typeof: typeof window.echarts, version: window.echarts && window.echarts.version };
});
await section('deck', async () => {
  const m = await import('./vendor/deck.gl.js');
  return { Deck: typeof m.Deck, ScatterplotLayer: typeof m.ScatterplotLayer, GeoJsonLayer: typeof m.GeoJsonLayer, MapboxOverlay: typeof m.MapboxOverlay, TileLayer: typeof m.TileLayer, HeatmapLayer: typeof m.HeatmapLayer, VERSION: m.VERSION };
});
await section('reactflow', async () => {
  const m = await import('./vendor/reactflow.js');
  return { ReactVersion: m.React && m.React.version, createRoot: typeof (m.ReactDOMClient && m.ReactDOMClient.createRoot), ReactFlow: typeof m.ReactFlow, Background: typeof m.Background, Controls: typeof m.Controls, applyNodeChanges: typeof m.applyNodeChanges };
});
await section('langgraph', async () => {
  const m = await import('./vendor/langgraph.js');
  return { StateGraph: typeof m.StateGraph, START: typeof m.START, END: typeof m.END, MemorySaver: typeof m.MemorySaver, Annotation: typeof m.Annotation, Command: typeof m.Command };
});
await section('xstate', async () => {
  const m = await import('./vendor/xstate.js');
  const machine = m.createMachine({ initial: 'idle', states: { idle: { on: { GO: { target: 'busy' } } }, busy: {} } });
  const actor = m.createActor(machine).start();
  actor.send({ type: 'GO' });
  const state = actor.getSnapshot().value;
  actor.stop();
  return { createMachine: typeof m.createMachine, createActor: typeof m.createActor, setup: typeof m.setup, smokeState: state };
});
await section('bitecs', async () => {
  const m = await import('./vendor/bitecs.js');
  const world = m.createWorld();
  const Pos = m.defineComponent({ x: m.Types.f32, y: m.Types.f32 });
  const eid = m.addEntity(world);
  m.addComponent(world, Pos, eid);
  Pos.x[eid] = 3;
  return { createWorld: typeof m.createWorld, defineComponent: typeof m.defineComponent, addEntity: typeof m.addEntity, defineQuery: typeof m.defineQuery, smokeX: Pos.x[eid] };
});
await section('langgraphSmoke', async () => {
  const m = await import('./vendor/langgraph.js');
  const StateAnnotation = m.Annotation.Root({ count: m.Annotation({ reducer: (a, b) => a + b, default: () => 0 }) });
  const g = new m.StateGraph(StateAnnotation).addNode('inc', () => ({ count: 1 })).addEdge(m.START, 'inc').addEdge('inc', m.END).compile();
  const out = await g.invoke({ count: 0 });
  return { ok: true, count: out.count };
});
console.log('errors:', JSON.stringify(errs.slice(0, 8)));
await b.close();
