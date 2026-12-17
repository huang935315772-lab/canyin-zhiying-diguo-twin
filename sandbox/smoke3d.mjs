// Rapier physics smoke test
import RAPIER from '@dimforge/rapier3d-compat';
await RAPIER.init();
const world = new RAPIER.World({ x: 0, y: -9.81, z: 0 });
const ball = world.createRigidBody(RAPIER.RigidBodyDesc.dynamic().setTranslation(0, 5, 0));
world.createCollider(RAPIER.ColliderDesc.ball(0.5), ball);
const ground = world.createRigidBody(RAPIER.RigidBodyDesc.fixed());
world.createCollider(RAPIER.ColliderDesc.cuboid(10, 0.1, 10), ground);
for (let i = 0; i < 60; i++) world.step();
console.log('Rapier OK · ball landed y =', ball.translation().y.toFixed(2));

// Yuka AI smoke test
import * as YUKA from 'yuka';
const v = new YUKA.Vector3(1, 2, 3);
const entity = new YUKA.GameEntity();
console.log('Yuka OK · vector len =', v.length().toFixed(2), '· entity id =', typeof entity.uuid);

// three-pathfinding smoke test
import { Pathfinding } from 'three-pathfinding';
console.log('three-pathfinding OK · class =', typeof Pathfinding);

// versions
import { createRequire } from 'module';
const req = createRequire(import.meta.url);
for (const p of ['@dimforge/rapier3d-compat', 'three-pathfinding', 'recast-navigation', 'yuka', 'playcanvas']) {
  try { console.log(p, req(p + '/package.json').version); } catch { console.log(p, '(installed)'); }
}
