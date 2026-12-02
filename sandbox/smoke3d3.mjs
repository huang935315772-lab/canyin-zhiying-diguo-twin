import { init } from 'recast-navigation';
import { generateSoloNavMesh } from 'recast-navigation/generators';
await init();
const positions = new Float32Array([
  -10, 0, -10,  10, 0, -10,  10, 0, 10,
  -10, 0, -10,  10, 0, 10,  -10, 0, 10
]);
const indices = new Uint32Array([0, 2, 1, 3, 5, 4]);
const { success, navMesh } = generateSoloNavMesh({ positions, indices }, { cs: 0.3, ch: 0.2 });
console.log('Recast OK · solo navmesh success =', success, '· navMesh =', !!navMesh);
import { createRequire } from 'module';
const req = createRequire(import.meta.url);

console.log('rapier-compat', req('@dimforge/rapier3d-compat/package.json').version);
console.log('playcanvas', req('playcanvas/package.json').version);
