const test = require('node:test');
const assert = require('node:assert/strict');

const geometry = import('../public/city-map-geometry.mjs');

const CITY_MAP_BOUNDS = { minX: 13, maxX: 87, minY: 34, maxY: 92 };
const CITY_WALK_RADIUS = 0.75;
const FULL_MAP_BOUNDS = { minX: 0, maxX: 100, minY: 0, maxY: 100 };

function isWalkerFootprintBlocked(isCityMapFootprintBlocked, x, y) {
  return isCityMapFootprintBlocked(x, y, CITY_WALK_RADIUS, CITY_MAP_BOUNDS);
}

function assertWalkableSegment(isCityMapFootprintBlocked, start, end, label) {
  const distance = Math.hypot(end.x - start.x, end.y - start.y);
  const steps = Math.max(1, Math.ceil(distance / 0.5));
  for (let step = 0; step <= steps; step += 1) {
    const ratio = step / steps;
    const x = start.x + (end.x - start.x) * ratio;
    const y = start.y + (end.y - start.y) * ratio;
    assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, x, y), false,
      `${label} should remain clear at (${x.toFixed(2)}, ${y.toFixed(2)})`);
  }
}

function isPointInsidePolygon(x, y, polygon) {
  let inside = false;
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i, i += 1) {
    const a = polygon[i];
    const b = polygon[j];
    const intersects = ((a.y > y) !== (b.y > y))
      && (x < ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x);
    if (intersects) inside = !inside;
  }
  return inside;
}

function projectPointToPolyline(x, y, points) {
  let traversed = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  let nearestProgress = 0;
  for (let index = 1; index < points.length; index += 1) {
    const start = points[index - 1];
    const end = points[index];
    const dx = end.x - start.x;
    const dy = end.y - start.y;
    const length = Math.hypot(dx, dy);
    const t = length === 0
      ? 0
      : Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / (length * length)));
    const distance = Math.hypot(x - (start.x + t * dx), y - (start.y + t * dy));
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestProgress = traversed + (t * length);
    }
    traversed += length;
  }
  return { distance: nearestDistance, progress: nearestProgress };
}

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

test('the eight closed user-marked polygons block their interiors and boundaries', async () => {
  const { CITY_COLLISION_POLYGONS, isCityMapPointBlocked } = await geometry;
  const ids = ['cathedral', 'forge', 'cathedral-stair-wedge', 'reliquary', 'market', 'house', 'west-tent', 'south-tent'];
  const interiorSamples = [
    [55, 30],
    [20, 52],
    [57, 47.7],
    [85, 56],
    [40, 67],
    [65, 80],
    [20, 75],
    [33, 86]
  ];

  assert.equal(CITY_COLLISION_POLYGONS.length, ids.length);
  assert.deepEqual(CITY_COLLISION_POLYGONS.map(({ id }) => id), ids);
  for (let index = 0; index < CITY_COLLISION_POLYGONS.length; index += 1) {
    const polygon = CITY_COLLISION_POLYGONS[index];
    assert.ok(polygon.points.length >= 3, `${polygon.id} must be a closed polygon`);
    assert.equal(isCityMapPointBlocked(...interiorSamples[index], FULL_MAP_BOUNDS), true,
      `${polygon.id} should block a point in its interior`);
    const [vertex] = polygon.points;
    assert.equal(isCityMapPointBlocked(vertex.x, vertex.y, FULL_MAP_BOUNDS), true,
      `${polygon.id} should block its boundary`);
  }
});

test('separate roof and obelisk surfaces block their upper footprint without changing marked polygons', async () => {
  const { CITY_COLLISION_POLYGONS, CITY_SURFACE_COLLISION_POLYGONS, isCityMapPointBlocked } = await geometry;
  assert.deepEqual(CITY_COLLISION_POLYGONS.map(({ id }) => id), [
    'cathedral', 'forge', 'cathedral-stair-wedge', 'reliquary', 'market', 'house', 'west-tent', 'south-tent'
  ]);
  assert.deepEqual(CITY_SURFACE_COLLISION_POLYGONS.map(({ id }) => id), [
    'forge-roof-surface', 'forge-chimney-surface', 'obelisk-surface', 'reliquary-roof-surface', 'house-roof-surface'
  ]);

  for (const [label, x, y] of [
    ['Forja', 20, 40],
    ['chaminé da Forja', 13, 35],
    ['obelisco', 77.8, 49],
    ['telhado do Relicário', 89, 44],
    ['telhado da casa', 68, 64.5]
  ]) {
    assert.equal(isCityMapPointBlocked(x, y, FULL_MAP_BOUNDS), true, `${label} surface should block walking`);
  }
  assert.equal(isCityMapPointBlocked(79.5, 46.5, FULL_MAP_BOUNDS), true,
    'the obelisk roof outside the narrow backstreet must remain blocked');
});

test('the complete circular footprint blocks diagonal roof contact and respects map bounds', async () => {
  const { isCityMapFootprintBlocked, isCityMapPointBlocked } = await geometry;
  const radius = CITY_WALK_RADIUS;
  const diagonalCorner = { x: 20.4, y: 34.76 };
  const oldCardinalSamples = [
    [diagonalCorner.x, diagonalCorner.y],
    [diagonalCorner.x + radius, diagonalCorner.y],
    [diagonalCorner.x - radius, diagonalCorner.y],
    [diagonalCorner.x, diagonalCorner.y + radius],
    [diagonalCorner.x, diagonalCorner.y - radius]
  ];

  assert.ok(oldCardinalSamples.every(([x, y]) => !isCityMapPointBlocked(x, y, CITY_MAP_BOUNDS)),
    'the regression point must be clear under the former cardinal-only stencil');
  assert.equal(isCityMapFootprintBlocked(diagonalCorner.x, diagonalCorner.y, radius, CITY_MAP_BOUNDS), true,
    'the circle must not graze the Forge roof at a diagonal');
  assert.equal(isCityMapFootprintBlocked(13, 70, radius, CITY_MAP_BOUNDS), true,
    'the full footprint must remain inside the left edge');
  assert.equal(isCityMapFootprintBlocked(13.75, 70, radius, CITY_MAP_BOUNDS), false,
    'the footprint should still use the open lane right up to the safe edge');
});

test('every walkable roof or obelisk sample is covered by its matching foreground mask', async () => {
  const {
    CITY_HOUSE_MARKED_PASSAGE,
    CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH,
    CITY_SURFACE_COLLISION_POLYGONS,
    isCityMapPointBlocked,
    isHouseBackOccluded,
    isReliquaryBackOccluded
  } = await geometry;
  const markedOcclusionStart = projectPointToPolyline(64.8, 59.2, CITY_HOUSE_MARKED_PASSAGE).progress;
  const markedOcclusionEnd = projectPointToPolyline(72.4, 65.3, CITY_HOUSE_MARKED_PASSAGE).progress;
  const oldBackstreet = [
    { x: 48.8, y: 60 }, { x: 52.5, y: 62.5 }, { x: 58, y: 64.5 },
    { x: 63, y: 61.5 }, { x: 66, y: 55 }
  ];
  const occlusionBySurface = {
    'house-roof-surface': isHouseBackOccluded,
    'obelisk-surface': isReliquaryBackOccluded,
    'reliquary-roof-surface': isReliquaryBackOccluded
  };
  const sampledWalkable = Object.fromEntries(
    CITY_SURFACE_COLLISION_POLYGONS.map(({ id }) => [id, 0])
  );

  for (const surface of CITY_SURFACE_COLLISION_POLYGONS) {
    for (let y = 34; y <= 92; y += 0.25) {
      for (let x = 13; x <= 87; x += 0.25) {
        if (!isPointInsidePolygon(x, y, surface.points)) continue;
        if (isCityMapPointBlocked(x, y, CITY_MAP_BOUNDS)) continue;
        sampledWalkable[surface.id] += 1;
        const occludes = occlusionBySurface[surface.id];
        if (surface.id === 'house-roof-surface') {
          const passageProjection = projectPointToPolyline(x, y, CITY_HOUSE_MARKED_PASSAGE);
          const insideMarkedPassage = passageProjection.distance <= CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH;
          const betweenYellowBoundaries = passageProjection.progress >= markedOcclusionStart
            && passageProjection.progress <= markedOcclusionEnd;
          const insideOldBackstreet = projectPointToPolyline(x, y, oldBackstreet).distance <= 1.8;
          if (insideMarkedPassage && !betweenYellowBoundaries && !insideOldBackstreet) {
            assert.equal(occludes(x, y), false,
              `the house mask must stay off outside the yellow crossings at (${x.toFixed(2)}, ${y.toFixed(2)})`);
            continue;
          }
        }
        assert.equal(typeof occludes, 'function',
          `${surface.id} must not gain a walking exception without a matching mask`);
        assert.equal(occludes(x, y), true,
          `walkable sample on ${surface.id} at (${x.toFixed(2)}, ${y.toFixed(2)}) must be occluded`);
      }
    }
  }

  assert.ok(sampledWalkable['house-roof-surface'] > 0,
    'the rear house street should remain open through the roof overlap');
  assert.ok(sampledWalkable['obelisk-surface'] > 0,
    'the rear Reliquary street should remain open through the Obelisk overlap');
  assert.ok(sampledWalkable['reliquary-roof-surface'] > 0,
    'the rear Reliquary street should remain open through the roof overlap');
  assert.equal(sampledWalkable['forge-roof-surface'], 0, 'the Forge roof must stay blocked');
  assert.equal(sampledWalkable['forge-chimney-surface'], 0, 'the Forge chimney must stay blocked');
});

test('polygon collisions preserve exterior map bounds and open plaza space', async () => {
  const { isCityMapPointBlocked } = await geometry;
  assert.equal(isCityMapPointBlocked(50, 60, CITY_MAP_BOUNDS), false, 'open plaza should remain walkable');
  assert.equal(isCityMapPointBlocked(36, 55.5, CITY_MAP_BOUNDS), false, 'the Forge-side route node should remain open');
  assert.equal(isCityMapPointBlocked(50.5, 67.5, CITY_MAP_BOUNDS), false, 'the Market-side lane should remain open');
  assert.equal(isCityMapPointBlocked(13, 70, CITY_MAP_BOUNDS), false, 'minimum x bound should remain walkable on open ground');
  assert.equal(isCityMapPointBlocked(87, 92, CITY_MAP_BOUNDS), false, 'maximum map corner should stay walkable');
  assert.equal(isCityMapPointBlocked(12.99, 60, CITY_MAP_BOUNDS), true, 'movement should stay inside the left bound');
  assert.equal(isCityMapPointBlocked(87.01, 60, CITY_MAP_BOUNDS), true, 'movement should stay inside the right bound');
  assert.equal(isCityMapPointBlocked(50, 33.99, CITY_MAP_BOUNDS), true, 'movement should stay inside the top bound');
  assert.equal(isCityMapPointBlocked(50, 92.01, CITY_MAP_BOUNDS), true, 'movement should stay inside the bottom bound');
  assert.equal(isCityMapPointBlocked(Number.NaN, 60, CITY_MAP_BOUNDS), true, 'invalid coordinates should be rejected');
});

test('city graph nodes and segments keep access around buildings and behind the Reliquary', async () => {
  const { CITY_HOUSE_MARKED_PASSAGE, isCityMapFootprintBlocked } = await geometry;
  const nodes = {
    plaza_c: { x: 50, y: 53 },
    plaza_n: { x: 43, y: 52 },
    altar_front: { x: 45, y: 51 },
    plaza_nw: { x: 35, y: 50 },
    plaza_sw: { x: 36, y: 55.5 },
    forge_front: { x: 33, y: 57 },
    west_lane: { x: 24.5, y: 64.5 },
    west_gap: { x: 30, y: 72.5 },
    mkt_alley: { x: 32.5, y: 76 },
    market_front: { x: 39, y: 77 },
    mkt_mid_lane: { x: 47.8, y: 72.5 },
    plaza_center_s: { x: 48.8, y: 60 },
    market_east_lane: { x: 50.5, y: 67.5 },
    mkt_se: { x: 47.5, y: 79 },
    south_road: { x: 51, y: 86 },
    inn_front: { x: 54, y: 88.5 },
    plaza_ne: { x: 62, y: 50 },
    plaza_mid_e: { x: 66, y: 55 },
    house_back_west: { x: 52.5, y: 62.5 },
    house_back_mid: { x: 58, y: 64.5 },
    house_back_east: { x: 63, y: 61.5 },
    reliquary_back_approach: { x: 70.5, y: 50.5 },
    reliquary_back_west: { x: 74.5, y: 46.5 },
    reliquary_back_mid: { x: 78, y: 40.5 },
    reliquary_back_north: { x: 82, y: 37.8 },
    reliquary_back_exit: { x: 85.8, y: 34.8 },
    reliquary_front: { x: 74, y: 66 },
    reliquary_front_bend_w: { x: 65, y: 56.25 },
    reliquary_front_bend_e: { x: 73, y: 63.75 },
    east_lane: { x: 78, y: 74 },
    east_road: { x: 82, y: 75 },
    ...Object.fromEntries(CITY_HOUSE_MARKED_PASSAGE.map((point, index) => [
      `house_marked_passage_${index + 1}`,
      point
    ]))
  };
  const edges = [
    ['plaza_c', 'plaza_n'], ['plaza_n', 'altar_front'], ['plaza_n', 'plaza_nw'],
    ['plaza_nw', 'plaza_sw'], ['plaza_sw', 'forge_front'], ['forge_front', 'west_lane'],
    ['west_lane', 'west_gap'], ['west_gap', 'mkt_alley'], ['mkt_alley', 'market_front'],
    ['market_front', 'mkt_mid_lane'], ['mkt_mid_lane', 'mkt_se'], ['mkt_se', 'south_road'],
    ['south_road', 'inn_front'], ['plaza_c', 'plaza_center_s'],
    ['plaza_center_s', 'market_east_lane'], ['market_east_lane', 'mkt_mid_lane'],
    ['plaza_c', 'plaza_ne'], ['plaza_ne', 'plaza_mid_e'],
    ['plaza_center_s', 'house_back_west'], ['house_back_west', 'house_back_mid'],
    ['house_back_mid', 'house_back_east'], ['house_back_east', 'plaza_mid_e'],
    ['house_back_east', 'house_marked_passage_3'],
    ...CITY_HOUSE_MARKED_PASSAGE.slice(1).map((_, index) => [
      `house_marked_passage_${index + 1}`,
      `house_marked_passage_${index + 2}`
    ]),
    [`house_marked_passage_${CITY_HOUSE_MARKED_PASSAGE.length}`, 'east_lane'],
    ['plaza_mid_e', 'reliquary_back_approach'],
    ['reliquary_back_approach', 'reliquary_back_west'],
    ['reliquary_back_west', 'reliquary_back_mid'],
    ['reliquary_back_mid', 'reliquary_back_north'],
    ['reliquary_back_north', 'reliquary_back_exit'],
    ['plaza_mid_e', 'reliquary_front_bend_w'],
    ['reliquary_front_bend_w', 'reliquary_front_bend_e'],
    ['reliquary_front_bend_e', 'reliquary_front'],
    ['reliquary_front', 'east_lane'], ['east_lane', 'east_road']
  ];

  for (const [id, node] of Object.entries(nodes)) {
    assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, node.x, node.y), false,
      `${id} should have enough clearance for the walker`);
  }
  for (const [fromId, toId] of edges) {
    assertWalkableSegment(isCityMapFootprintBlocked, nodes[fromId], nodes[toId], `${fromId} → ${toId}`);
  }
  assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, 72.57, 64.04), false,
    'the newly marked diagonal street must remain walkable across the roof surface');
});

test('the house backstreet stays physically open while its roof occludes only the back passage', async () => {
  const {
    getHouseBackOcclusionMode,
    isCityMapPointBlocked,
    isCityMapFootprintBlocked,
    isHouseBackOccluded
  } = await geometry;
  const route = [
    { x: 48.8, y: 60 },
    { x: 52.5, y: 62.5 },
    { x: 58, y: 64.5 },
    { x: 63, y: 61.5 },
    { x: 66, y: 55 }
  ];

  for (const point of route) {
    assert.equal(isCityMapPointBlocked(point.x, point.y, CITY_MAP_BOUNDS), false,
      `house backstreet point (${point.x}, ${point.y}) must remain walkable`);
  }
  for (let index = 1; index < route.length; index += 1) {
    assertWalkableSegment(isCityMapFootprintBlocked, route[index - 1], route[index], 'street behind the house');
  }

  assert.equal(isHouseBackOccluded(58, 64.5), true, 'the walker should be covered behind the house roof');
  assert.equal(getHouseBackOcclusionMode(58, 64.5), 'full', 'the old house route keeps its original foreground');
  assert.equal(isHouseBackOccluded(63, 61.5), true);
  assert.equal(isHouseBackOccluded(64.194, 58.913), true,
    'the original backstreet remains occluded where it crosses the new corridor');
  assert.equal(getHouseBackOcclusionMode(64.194, 58.913), 'full',
    'the original backstreet keeps its foreground before the yellow roof-only window');
  assert.equal(isHouseBackOccluded(48.8, 60), false, 'the plaza approach should remain visible');
  assert.equal(isHouseBackOccluded(66, 55), false, 'the plaza exit should remain visible');
  assert.equal(isHouseBackOccluded(58, 61), false, 'the street approach should remain visible');
  assert.equal(isCityMapPointBlocked(65, 80, CITY_MAP_BOUNDS), true, 'the house wall collision must remain intact');
});

test('the owner-marked house street stays narrow and switches roof occlusion at the yellow boundaries', async () => {
  const {
    CITY_HOUSE_MARKED_PASSAGE,
    CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH,
    getHouseBackOcclusionMode,
    isCityMapFootprintBlocked,
    isCityMapPointBlocked,
    isHouseBackOccluded
  } = await geometry;
  assert.equal(CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH, 2.25);

  for (const point of CITY_HOUSE_MARKED_PASSAGE) {
    assert.equal(isCityMapPointBlocked(point.x, point.y, CITY_MAP_BOUNDS), false,
      `marked passage point (${point.x}, ${point.y}) should be walkable`);
    assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, point.x, point.y), false,
      `the full walker footprint should clear (${point.x}, ${point.y})`);
  }
  for (let index = 1; index < CITY_HOUSE_MARKED_PASSAGE.length; index += 1) {
    assertWalkableSegment(
      isCityMapFootprintBlocked,
      CITY_HOUSE_MARKED_PASSAGE[index - 1],
      CITY_HOUSE_MARKED_PASSAGE[index],
      'the red-marked diagonal street'
    );
  }

  assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, 72.57, 64.04), false,
    'the route through the marked roof area must clear the full character radius');
  assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, 69.53, 64.89), true,
    'the full character radius must not spill outside the marked corridor');
  assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, 62.8, 67.8), true,
    'the house polygon remains blocking beside the marked route');
  assert.equal(isWalkerFootprintBlocked(isCityMapFootprintBlocked, 65, 70), true,
    'the house interior remains blocking beside the marked route');

  assert.equal(isHouseBackOccluded(60.9, 57.9), false,
    'the house foreground must stay behind the character before the yellow crossing and old backstreet');
  assert.equal(getHouseBackOcclusionMode(60.9, 57.9), null);
  assert.equal(isHouseBackOccluded(64.8, 59.2), true,
    'the old backstreet keeps its occlusion where it overlaps the new passage');
  assert.equal(getHouseBackOcclusionMode(64.8, 59.2), 'tiles',
    'the marked yellow window uses the roof-tile-only layer even at the backstreet junction');
  for (let x = 64.8; x <= 66.7; x += 0.05) {
    const y = 59.2 + (x - 64.8) * (1.1 / 1.9);
    assert.equal(isHouseBackOccluded(x, y), true,
      `the joining roof mask must stay continuous at (${x.toFixed(2)}, ${y.toFixed(2)})`);
  }
  assert.equal(isHouseBackOccluded(66.7, 60.3), true,
    'the roof foreground must cover the character just after the first yellow crossing');
  assert.equal(getHouseBackOcclusionMode(66.7, 60.3), 'tiles');
  assert.equal(isHouseBackOccluded(70.6, 63.2), true,
    'the roof foreground must remain over the character between the yellow boundaries');
  assert.equal(getHouseBackOcclusionMode(70.6, 63.2), 'tiles');
  assert.equal(isHouseBackOccluded(72.3, 65.3), true,
    'the character remains covered through the second crossing');
  assert.equal(getHouseBackOcclusionMode(72.3, 65.3), 'tiles');
  assert.equal(isHouseBackOccluded(74, 67.5), false,
    'the roof foreground must stop after the second yellow crossing');
  assert.equal(getHouseBackOcclusionMode(74, 67.5), null);
});

test('foreground occlusion follows the rear route only where it overlaps the Obelisk or Reliquary', async () => {
  const { isReliquaryBackOccluded } = await geometry;
  assert.equal(isReliquaryBackOccluded(76.5, 44.1), true);
  assert.equal(isReliquaryBackOccluded(78, 40.5), true);
  assert.equal(isReliquaryBackOccluded(80, 39.15), false, 'the mask must stop at the Obelisk edge');
  assert.equal(isReliquaryBackOccluded(82, 37.8), false, 'the route outside the surface must remain visible');
  assert.equal(isReliquaryBackOccluded(85.8, 34.8), false, 'the route exit must remain visible outside the roof');
  assert.equal(isReliquaryBackOccluded(74.5, 46.5), false, 'west approach should remain visible');
  assert.equal(isReliquaryBackOccluded(75.5, 45.2), true, 'the walkable Obelisk overlap must stay behind the foreground mask');
  assert.equal(isReliquaryBackOccluded(78, 43.5), true, 'the walkable Obelisk overlap must stay behind the foreground mask');
  assert.equal(isReliquaryBackOccluded(70.5, 50.5), false);
});
