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

test('city bounds remain active while former building footprints stay walkable', async () => {
  const { isCityMapPointWithinBounds } = await geometry;
  const bounds = { minX: 13, maxX: 87, minY: 34, maxY: 92 };
  const formerObstaclePoints = [
    [55, 36], // Cathedral
    [25, 40], // Forge
    [80, 45], // Reliquary
    [39, 63], // Mercado
    [18, 77], // west market stall
    [34, 87], // south market stall
    [60, 72], // Inn
    [52, 64]  // plaza lamp
  ];

  for (const [x, y] of formerObstaclePoints) {
    assert.equal(isCityMapPointWithinBounds(x, y, bounds), true, `former obstacle at ${x},${y} should be walkable during markup`);
  }

  assert.equal(isCityMapPointWithinBounds(13, 34, bounds), true, 'minimum map corner should stay in bounds');
  assert.equal(isCityMapPointWithinBounds(87, 92, bounds), true, 'maximum map corner should stay in bounds');
  assert.equal(isCityMapPointWithinBounds(12.99, 60, bounds), false, 'movement should stay inside left bound');
  assert.equal(isCityMapPointWithinBounds(87.01, 60, bounds), false, 'movement should stay inside right bound');
  assert.equal(isCityMapPointWithinBounds(50, 33.99, bounds), false, 'movement should stay inside top bound');
  assert.equal(isCityMapPointWithinBounds(50, 92.01, bounds), false, 'movement should stay inside bottom bound');
  assert.equal(isCityMapPointWithinBounds(Number.NaN, 60, bounds), false, 'invalid coordinates should be rejected');
});

test('foreground occlusion follows the narrow Reliquary footprint, not its approach or sides', async () => {
  const { isReliquaryBackOccluded } = await geometry;
  assert.equal(isReliquaryBackOccluded(76.5, 44.1), true);
  assert.equal(isReliquaryBackOccluded(78, 40.5), true);
  assert.equal(isReliquaryBackOccluded(80, 39.15), true);
  assert.equal(isReliquaryBackOccluded(82, 37.8), true);
  assert.equal(isReliquaryBackOccluded(74.5, 46.5), false, 'west approach should remain visible');
  assert.equal(isReliquaryBackOccluded(75.5, 45.2), false, 'side approach should remain visible');
  assert.equal(isReliquaryBackOccluded(78, 43.5), false, 'adjacent frontage should remain visible');
  assert.equal(isReliquaryBackOccluded(70.5, 50.5), false);
  assert.equal(isReliquaryBackOccluded(85.8, 34.8), false);
});
