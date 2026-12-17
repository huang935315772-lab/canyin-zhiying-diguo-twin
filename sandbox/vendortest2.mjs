import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--disable-frame-rate-limit', '--disable-gpu-vsync'] });
const p = await b.newPage({ viewport: { width: 1280, height: 800 } });
const errs = [];
p.on('pageerror', e => errs.push('PAGEERROR: ' + e.message.slice(0, 200)));
p.on('console', m => { if (m.type() === 'error') errs.push('CONSOLE: ' + m.text().slice(0, 200)); });
await p.goto('http://127.0.0.1:8896/', { waitUntil: 'load', timeout: 60000 });
await p.waitForTimeout(2000);
async function section(name, fn) {
  try { const r = await p.evaluate(fn); console.log(name + ':', JSON.stringify(r)); }
  catch (e) { console.log(name + ': FAILED ' + String(e).slice(0, 300)); }
}
await section('bitecs04', async () => {
  const m = await import('./vendor/bitecs.js');
  const world = m.createWorld();
  const Pos = { x: new Float32Array(64), y: new Float32Array(64) };
  const eid = m.addEntity(world);
  m.addComponent(world, eid, Pos);
  Pos.x[eid] = 3;
  const has = m.hasComponent(world, eid, Pos);
  const res = m.query(world, [Pos]);
  return { createWorld: typeof m.createWorld, addEntity: typeof m.addEntity, addComponent: typeof m.addComponent, query: typeof m.query, has, queryLen: res.length, smokeX: Pos.x[eid] };
});
await section('reactflowRender', async () => {
  const m = await import('./vendor/reactflow.js');
  const div = document.createElement('div');
  div.style.cssText = 'width:600px;height:400px;position:fixed;left:-9999px;top:0';
  document.body.appendChild(div);
  const root = m.ReactDOMClient.createRoot(div);
  root.render(m.React.createElement(m.ReactFlow, { nodes: [{ id: '1', position: { x: 0, y: 0 }, data: { label: '门店' } }, { id: '2', position: { x: 200, y: 0 }, data: { label: '总部' } }], edges: [{ id: 'e1', source: '1', target: '2' }] }));
  await new Promise(r => setTimeout(r, 900));
  const mounted = !!div.querySelector('.react-flow');
  const nodes = div.querySelectorAll('.react-flow__node').length;
  const edges = div.querySelectorAll('.react-flow__edge').length;
  root.unmount(); div.remove();
  return { mounted, nodes, edges, useNodesState: typeof m.useNodesState, Background: typeof m.Background, MiniMap: typeof m.MiniMap };
});
console.log('errors:', JSON.stringify(errs.slice(0, 8)));
await b.close();
