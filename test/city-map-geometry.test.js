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

test('the 30 user-marked rectangles block their centers and all four edges', async () => {
  const { CITY_COLLISION_BOXES, isCityMapPointBlocked } = await geometry;
  const fullMapBounds = { minX: 0, maxX: 100, minY: 0, maxY: 100 };
  assert.equal(CITY_COLLISION_BOXES.length, 30);
  assert.deepEqual(CITY_COLLISION_BOXES.map(({ id }) => id), Array.from({ length: 30 }, (_, index) => index + 1));

  for (const box of CITY_COLLISION_BOXES) {
    const midX = (box.minX + box.maxX) / 2;
    const midY = (box.minY + box.maxY) / 2;
    const points = [
      [midX, midY],
      [box.minX, midY],
      [box.maxX, midY],
      [midX, box.minY],
      [midX, box.maxY]
    ];
    for (const [x, y] of points) {
      assert.equal(isCityMapPointBlocked(x, y, fullMapBounds), true, `box ${box.id} should block ${x},${y}`);
    }
  }
});

test('rectangles leave unmarked map space open and preserve the outer map bounds', async () => {
  const { CITY_COLLISION_BOXES, isCityMapPointBlocked } = await geometry;
  const bounds = { minX: 13, maxX: 87, minY: 34, maxY: 92 };
  assert.equal(isCityMapPointBlocked(50, 60, bounds), false, 'open plaza lane should remain walkable');
  assert.equal(isCityMapPointBlocked(13, 34, bounds), false, 'minimum map corner should stay walkable');
  assert.equal(isCityMapPointBlocked(87, 92, bounds), false, 'maximum map corner should stay walkable');
  assert.equal(isCityMapPointBlocked(12.99, 60, bounds), true, 'movement should stay inside the left bound');
  assert.equal(isCityMapPointBlocked(87.01, 60, bounds), true, 'movement should stay inside the right bound');
  assert.equal(isCityMapPointBlocked(50, 33.99, bounds), true, 'movement should stay inside the top bound');
  assert.equal(isCityMapPointBlocked(50, 92.01, bounds), true, 'movement should stay inside the bottom bound');
  assert.equal(isCityMapPointBlocked(Number.NaN, 60, bounds), true, 'invalid coordinates should be rejected');

  const fullMapBounds = { minX: 0, maxX: 100, minY: 0, maxY: 100 };
  let clearSideSamples = 0;
  for (const box of CITY_COLLISION_BOXES) {
    const midX = (box.minX + box.maxX) / 2;
    const midY = (box.minY + box.maxY) / 2;
    const outside = [
      [box.minX - 0.01, midY],
      [box.maxX + 0.01, midY],
      [midX, box.minY - 0.01],
      [midX, box.maxY + 0.01]
    ];
    for (const [x, y] of outside) {
      const coveredByNeighbor = CITY_COLLISION_BOXES.some((other) => other.id !== box.id
        && x >= other.minX && x <= other.maxX && y >= other.minY && y <= other.maxY);
      const withinFullMap = x >= fullMapBounds.minX && x <= fullMapBounds.maxX
        && y >= fullMapBounds.minY && y <= fullMapBounds.maxY;
      if (withinFullMap && !coveredByNeighbor) {
        assert.equal(isCityMapPointBlocked(x, y, fullMapBounds), false, `space immediately outside box ${box.id} should be open`);
        clearSideSamples += 1;
      }
    }
  }
  assert.ok(clearSideSamples > 0, 'at least some unmarked box edges should be verified as open');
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
