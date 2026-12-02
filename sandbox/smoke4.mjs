// bitECS 0.4 API: world + entity + component + query
import { createWorld, addEntity, addComponent, query } from 'bitecs';
const world = createWorld();
const Position = { x: [], y: [] };
const eid = addEntity(world);
addComponent(world, eid, Position);
Position.x[eid] = 3; Position.y[eid] = 4;
console.log('bitECS OK · queried entities =', query(world, [Position]).length, '· pos =', Position.x[eid], Position.y[eid]);

// XState: tiny order state machine
import { createMachine, createActor } from 'xstate';
const m = createMachine({ id: 'order', initial: 'placed', states: { placed: { on: { COOK: 'cooking' } }, cooking: { on: { SERVE: 'served' } }, served: { type: 'final' } } });
const actor = createActor(m).start();
actor.send({ type: 'COOK' }); actor.send({ type: 'SERVE' });
console.log('XState OK · final state =', actor.getSnapshot().value);

// RxJS: reactive stream
import { of, map, filter, reduce } from 'rxjs';
let sum = 0;
of(1, 2, 3, 4, 5).pipe(filter(x => x % 2 === 1), map(x => x * 10), reduce((a, b) => a + b, 0)).subscribe(v => sum = v);
console.log('RxJS OK · odd×10 sum =', sum);

// fast-check: property-based test
import fc from 'fast-check';
fc.assert(fc.property(fc.integer(), fc.integer(), (a, b) => a + b === b + a), { numRuns: 50 });
console.log('fast-check OK · commutativity property held (50 runs)');

import { createRequire } from 'module';
const req = createRequire(import.meta.url);
for (const p of ['bitecs', 'xstate', 'rxjs', 'fast-check']) { try { console.log(p, req(p + '/package.json').version); } catch { console.log(p, 'installed'); } }
