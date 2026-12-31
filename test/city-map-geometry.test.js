const test = require('node:test');
const assert = require('node:assert/strict');

const geometry = import('../public/city-map-geometry.mjs');

test('city map zoom keeps its fixed origin anchored', async () => {
  const { CITY_ENV_ORIGIN, cityMapVisualPoint } = await geometry;
  assert.deepEqual(cityMapVisualPoint(CITY_ENV_ORIGIN.x, CITY_ENV_ORIGIN.y), CITY_ENV_ORIGIN);
});

test('virtual joystick applies a dead zone, proportional speed, and a unit magnitude cap', async () => {
  const { clampJoystickVector } = await geometry;
  assert.deepEqual(clampJoystickVector(0.08, 0.04), { x: 0, y: 0 });

  const half = clampJoystickVector(0.57, 0);
  assert.ok(Math.abs(half.x - 0.5) < 1e-10);
  assert.equal(half.y, 0);

  const diagonal = clampJoystickVector(1, 1);
  assert.ok(Math.abs(Math.hypot(diagonal.x, diagonal.y) - 1) < 1e-10);
  assert.ok(Math.abs(diagonal.x - diagonal.y) < 1e-10);
});

test('visual and logical map coordinates round-trip across the walkable city', async () => {
  const { cityMapLogicalPoint, cityMapVisualPoint } = await geometry;
  const points = [
    [8, 14],
    [48.8, 56.5],
    [65, 84],
    [82, 75]
  ];

  for (const [x, y] of points) {
    const visual = cityMapVisualPoint(x, y);
    const logical = cityMapLogicalPoint(visual.x, visual.y);
    assert.ok(Math.abs(logical.x - x) < 1e-10, `x did not round-trip for ${x},${y}`);
    assert.ok(Math.abs(logical.y - y) < 1e-10, `y did not round-trip for ${x},${y}`);
  }
});
