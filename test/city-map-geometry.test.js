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

test('manual diagonal movement slides around the Mercado corridor without entering its buildings', async () => {
  const { resolveCityWalkStep } = await geometry;
  const obstacles = [
    [[30, 61], [39, 56.75], [46.5, 62], [46.5, 69.5], [38, 74], [30, 68.5]],
    [[10, 72], [21, 66], [28.5, 73.5], [28.5, 81], [19, 88], [10, 84]],
    [[0, 28], [29, 28], [33, 47], [31, 56], [21, 62], [0, 62]]
  ];
  const pointInPolygon = (x, y, polygon) => {
    let inside = false;
    for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
      const [xi, yi] = polygon[i];
      const [xj, yj] = polygon[j];
      if (((yi > y) !== (yj > y)) && x < ((xj - xi) * (y - yi)) / (yj - yi + 1e-12) + xi) inside = !inside;
    }
    return inside;
  };
  const isWalkable = (x, y) => {
    if (x < 13 || x > 87 || y < 34 || y > 92) return false;
    const radiusChecks = [[x, y], [x + 0.75, y], [x - 0.75, y], [x, y + 0.75], [x, y - 0.75]];
    return !radiusChecks.some(([px, py]) => obstacles.some((polygon) => pointInPolygon(px, py, polygon)));
  };
  const canReach = (x, y, nextX, nextY) => {
    const samples = Math.max(2, Math.ceil(Math.hypot(nextX - x, nextY - y) / 0.6));
    for (let i = 0; i <= samples; i += 1) {
      const t = i / samples;
      if (!isWalkable(x + (nextX - x) * t, y + (nextY - y) * t)) return false;
    }
    return true;
  };

  let x = 48.8;
  let y = 56.5;
  const frameDistance = (8 / 1.18) / 60;
  for (let frame = 0; frame < 300; frame += 1) {
    const step = resolveCityWalkStep(x, y, -1, 1, frameDistance,
      (nextX, nextY) => canReach(x, y, nextX, nextY));
    assert.ok(step, `movement stopped at frame ${frame}, position ${x.toFixed(2)},${y.toFixed(2)}`);
    assert.equal(canReach(x, y, step.x, step.y), true);
    x = step.x;
    y = step.y;
  }
  assert.ok(x < 27 && y > 62, `diagonal should reach the marked southwest corridor, got ${x.toFixed(2)},${y.toFixed(2)}`);
  assert.equal(isWalkable(x, y), true);
  assert.equal(resolveCityWalkStep(x, y, -1, 1, frameDistance, () => false), null);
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

test('Reliquary passage is narrow, connected, and keeps its radius margin', async () => {
  const { RELIQUARY_BACK_PASSAGE, RELIQUARY_BACK_PASSAGE_HALF_WIDTH, isReliquaryBackPassagePoint } = await geometry;
  assert.equal(RELIQUARY_BACK_PASSAGE.length, 6);
  assert.ok(RELIQUARY_BACK_PASSAGE_HALF_WIDTH > 0.75);
  for (const point of RELIQUARY_BACK_PASSAGE) {
    assert.equal(isReliquaryBackPassagePoint(point.x, point.y), true, `route point blocked at ${point.x},${point.y}`);
    assert.equal(isReliquaryBackPassagePoint(point.x + 0.75, point.y), true, `radius margin blocked at ${point.x},${point.y}`);
  }
  assert.equal(isReliquaryBackPassagePoint(80.2, 44), false, 'passage should not expand above the Reliquary corridor');
  assert.equal(isReliquaryBackPassagePoint(90, 60), false, 'passage should not open the lower Reliquary frontage');
  assert.equal(isReliquaryBackPassagePoint(80, 30), false, 'passage should not open the upper city boundary');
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
