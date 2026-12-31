const test = require('node:test');
const assert = require('node:assert/strict');

const geometry = import('../public/city-map-geometry.mjs');

test('city map zoom keeps its fixed origin anchored', async () => {
  const { CITY_ENV_ORIGIN, cityMapVisualPoint } = await geometry;
  assert.deepEqual(cityMapVisualPoint(CITY_ENV_ORIGIN.x, CITY_ENV_ORIGIN.y), CITY_ENV_ORIGIN);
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
