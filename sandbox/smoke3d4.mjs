import { init } from 'recast-navigation';
import { generateSoloNavMesh } from 'recast-navigation/generators';
await init();
// subdivided 10x10 grid plane, upward winding
const pos = [], idx = [], N = 10, S = 20;
for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) pos.push(-S/2 + i * S/N, 0, -S/2 + j * S/N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
  const a = j * (N+1) + i, b = a + 1, c = a + N + 1, d = c + 1;
  idx.push(a, c, b, b, c, d);
}
const res = generateSoloNavMesh(new Float32Array(pos), new Uint32Array(idx), { cs: 0.3, ch: 0.2 });
console.log('success =', res.success, '· navMesh =', !!res.navMesh, '· error =', res.error || 'none');
if (res.navMesh) {
  const { NavMeshQuery } = await import('recast-navigation');
  const q = new NavMeshQuery({ navMesh: res.navMesh });
  const r = q.findPath({ start: { x: -8, y: 0, z: -8 }, end: { x: 8, y: 0, z: 8 } });
  console.log('findPath ok · points =', r.path ? r.path.length : 0);
}
