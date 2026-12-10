import test from 'node:test';
import assert from 'node:assert/strict';
import { routeFlankOffset } from '../js/terrain-layout.js';

test('terrain stays laterally offset when the route rotates through the world axes', () => {
  const cases = [
    { tangent: { x: 1, y: 0, z: 0 }, right: { x: 0, y: 0, z: 1 } },
    { tangent: { x: 0, y: 0.2, z: 0.98 }, right: { x: -1, y: 0, z: 0 } },
    { tangent: { x: 0.6, y: 0.4, z: 0.8 }, right: { x: -0.8, y: 0, z: 0.6 } },
  ];
  const distance = 2400;
  for (const { tangent, right } of cases) {
    const offset = routeFlankOffset(right, tangent, distance, -1, 0.22);
    const lateral = offset.x * right.x + offset.z * right.z;
    assert.ok(Math.abs(lateral + distance) < 1e-6, `expected ${-distance}, got ${lateral}`);
  }
});

test('staggering scenery along the route cannot cancel its lateral clearance', () => {
  const tangent = { x: 1, y: 0, z: 0 };
  const right = { x: 0, y: 0, z: 1 };
  for (const along of [-0.22, 0, 0.22]) {
    for (const side of [-1, 1]) {
      const offset = routeFlankOffset(right, tangent, 2100, side, along);
      const lateral = offset.x * right.x + offset.z * right.z;
      assert.equal(lateral, side * 2100);
    }
  }
});
