// Recast Navigation: generate a navmesh from a simple ground plane
import { init, NavMeshGenerator } from 'recast-navigation';
await init();
const gen = new NavMeshGenerator();
const positions = new Float32Array([
  -10, 0, -10,  10, 0, -10,  10, 0, 10,
  -10, 0, -10,  10, 0, 10,  -10, 0, 10
]);
const indices = new Uint32Array([0, 1, 2, 3, 4, 5]);
const result = gen.generate({ positions, indices }, { cs: 0.3, ch: 0.2, walkableSlopeAngle: 45, walkableHeight: 2, walkableClamp: 1, walkableRadius: 1, maxEdgeLen: 12, maxSimplificationError: 1.3, minRegionArea: 8, mergeRegionArea: 20, maxVertsPerPoly: 6, detailSampleDist: 6, detailSampleMaxError: 1 });
console.log('Recast OK · navmesh generated =', !!result.navMesh);
import { createRequire } from 'module';
const req = createRequire(import.meta.url);
console.log('recast-navigation', req('recast-navigation/package.json').version);
console.log('rapier-compat', req('@dimforge/rapier3d-compat/package.json').version);
console.log('playcanvas', req('playcanvas/package.json').version);
