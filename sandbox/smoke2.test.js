import { test, expect } from 'vitest';
import { z } from 'zod';
import { fakerZH_CN as faker } from '@faker-js/faker';
import { distance, point } from '@turf/turf';
test('zod validates', () => { const s = z.object({ n: z.number() }); expect(s.parse({ n: 1 }).n).toBe(1); expect(() => s.parse({ n: 'x' })).toThrow(); });
test('faker zh data', () => { expect(faker.person.fullName().length).toBeGreaterThan(1); });
test('turf distance', () => { const d = distance(point([116.4, 39.9]), point([121.47, 31.23]), { units: 'kilometers' }); expect(d).toBeGreaterThan(1000); });
