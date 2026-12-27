import assert from 'node:assert/strict';
import { test } from 'node:test';
import { contour, smooth } from '../src/contours.ts';
import { COLS, makeIsland, nearestLand, ROWS, walkable } from '../src/island.ts';
import { describe, findRoute, hikingSpeed, readTime } from '../src/route.ts';

const seeds = ['harbour', 'quiet otter', 'salt compass', 'windy reef', '7', 'Ünïcode'];
const isles = seeds.map((s, i) => makeIsland(s, i % 3));

test('the same words give the same island, and other words another', () => {
  const again = makeIsland(' HARBOUR ', 0);
  assert.deepEqual(again.height, isles[0]!.height);
  assert.equal(again.name, isles[0]!.name);
  assert.notDeepEqual(makeIsland('harbor', 0).height, isles[0]!.height);
});

test('the sheet edge is always sea and there is a real island in the middle', () => {
  for (const isle of isles) {
    for (let x = 0; x < COLS; x++) assert.ok(isle.height[x]! <= 0 && isle.height[(ROWS - 1) * COLS + x]! <= 0);
    for (let y = 0; y < ROWS; y++) assert.ok(isle.height[y * COLS]! <= 0 && isle.height[y * COLS + COLS - 1]! <= 0);
    assert.ok(isle.area > 8 && isle.area < 60, `${isle.seed} ${isle.area}`);
  }
});

test('all water runs downhill and reaches the sea', () => {
  for (const isle of isles)
    for (let i = 0; i < isle.height.length; i += 7) {
      let at = i;
      let guard = 0;
      while (isle.height[at]! > 0) {
        const next = isle.drain[at]!;
        assert.ok(isle.height[next]! < isle.height[at]!);
        at = next;
        assert.ok(guard++ < 5000);
      }
    }
});

test('rivers grow on the way down', () => {
  for (const isle of isles) {
    assert.ok(isle.rivers.length > 0);
    for (const line of isle.rivers)
      for (let k = 1; k < line.length; k++) if (isle.height[line[k]!]! > 0) assert.ok(isle.flow[line[k]!]! >= isle.flow[line[k - 1]!]!);
  }
});

test('every sheet has peaks and villages with names of their own', () => {
  for (const isle of isles) {
    const names = isle.places.map((p) => p.name);
    assert.equal(new Set(names).size, names.length);
    assert.ok(isle.places.filter((p) => p.kind === 'peak').length >= 1);
    assert.ok(isle.places.filter((p) => p.kind === 'village').length >= 2, isle.seed);
  }
});

test('a contour round a cone is one closed ring at the right distance', () => {
  const n = 41;
  const cone = Array.from({ length: n * n }, (_, i) => 20 - Math.hypot((i % n) - 20, Math.floor(i / n) - 20));
  const lines = contour(cone, n, n, 10.5);
  assert.equal(lines.length, 1);
  assert.ok(lines[0]!.closed);
  const p = lines[0]!.points;
  for (let i = 0; i < p.length; i += 2) assert.ok(Math.abs(Math.hypot(p[i]! - 20, p[i + 1]! - 20) - 9.5) < 0.15);
});

test('contours on an island are all closed, because the edge is sea', () => {
  for (const isle of isles) for (const level of [0, 50, 200]) assert.ok(contour(isle.height, COLS, ROWS, level).every((l) => l.closed));
});

test('smoothing keeps the ends of a line', () => {
  const s = smooth([0, 0, 5, 5, 10, 0]);
  assert.deepEqual([s[0], s[1], s.at(-2), s.at(-1)], [0, 0, 10, 0]);
});

test('hiking is fastest a little downhill', () => {
  assert.ok(Math.abs(hikingSpeed(-0.05) - 6) < 1e-9);
  assert.ok(hikingSpeed(0) > 4.9 && hikingSpeed(0) < 5.1);
  assert.ok(hikingSpeed(0.3) < 2);
});

test('routes stay on dry land and arrive', () => {
  for (const isle of isles) {
    const [a, b] = isle.places.filter((p) => p.kind === 'village');
    const from = nearestLand(isle, a!.x, a!.y);
    const to = nearestLand(isle, b!.x, b!.y);
    for (const way of ['quick', 'gentle', 'short'] as const) {
      const r = findRoute(isle, from, to, way);
      assert.ok(r, isle.seed);
      assert.equal(r.points[0], from);
      assert.equal(r.points.at(-1), to);
      assert.ok(r.points.every((i) => walkable(isle, i)));
    }
  }
});

test('each way of walking wins at its own game', () => {
  for (const isle of isles) {
    const [a, b] = isle.places.filter((p) => p.kind === 'village');
    const from = nearestLand(isle, a!.x, a!.y);
    const to = nearestLand(isle, b!.x, b!.y);
    const quick = findRoute(isle, from, to, 'quick')!;
    const gentle = findRoute(isle, from, to, 'gentle')!;
    const short = findRoute(isle, from, to, 'short')!;
    assert.ok(quick.minutes <= gentle.minutes + 1e-6 && quick.minutes <= short.minutes + 1e-6);
    assert.ok(short.distance <= quick.distance + 1e-6 && short.distance <= gentle.distance + 1e-6);
    assert.ok(gentle.climb <= quick.climb + 25);
  }
});

test('the estimate speeds the search up without changing the answer', () => {
  const isle = isles[1]!;
  const [a, b] = isle.places.filter((p) => p.kind === 'village');
  const from = nearestLand(isle, a!.x, a!.y);
  const to = nearestLand(isle, b!.x, b!.y);
  const fast = findRoute(isle, from, to, 'quick')!;
  const plain = findRoute(isle, from, to, 'quick', false)!;
  assert.ok(Math.abs(fast.minutes - plain.minutes) < 1e-6);
});

test('a route to where you already stand is nothing, and the sea has no routes', () => {
  const isle = isles[0]!;
  const here = nearestLand(isle, 100, 75);
  assert.equal(findRoute(isle, here, here)!.distance, 0);
  assert.equal(findRoute(isle, 0, here), null);
  assert.equal(describe(isle, [here]).minutes, 0);
});

test('times read the way people say them', () => {
  assert.equal(readTime(2), 'under 5 min');
  assert.equal(readTime(44), '45 min');
  assert.equal(readTime(121), '2 h');
  assert.equal(readTime(158), '2 h 40 min');
});
