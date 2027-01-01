export const CITY_ENV_SCALE = 1.18;
export const CITY_ENV_ORIGIN = Object.freeze({ x: 48.8, y: 56.5 });

const RELIQUARY_BACK_WALK_PASSAGE = Object.freeze([
  Object.freeze({ x: 70.5, y: 50.5 }),
  Object.freeze({ x: 74.5, y: 46.5 }),
  Object.freeze({ x: 76.4, y: 44.2 }),
  Object.freeze({ x: 78, y: 40.5 }),
  Object.freeze({ x: 82, y: 37.8 }),
  Object.freeze({ x: 85.8, y: 34.8 })
]);
const RELIQUARY_BACK_WALK_HALF_WIDTH = 1.8;
const HOUSE_BACK_WALK_PASSAGE = Object.freeze([
  Object.freeze({ x: 48.8, y: 60 }),
  Object.freeze({ x: 52.5, y: 62.5 }),
  Object.freeze({ x: 58, y: 64.5 }),
  Object.freeze({ x: 63, y: 61.5 }),
  Object.freeze({ x: 66, y: 55 })
]);
const HOUSE_BACK_WALK_HALF_WIDTH = 1.8;
// The owner-marked red street, aligned to the source screenshot over the city map.
export const CITY_HOUSE_MARKED_PASSAGE = Object.freeze([
  Object.freeze({ x: 60.9, y: 57.9 }),
  Object.freeze({ x: 62.9, y: 58.3 }),
  Object.freeze({ x: 64.8, y: 59.2 }),
  Object.freeze({ x: 66.7, y: 60.3 }),
  Object.freeze({ x: 68.6, y: 61.5 }),
  Object.freeze({ x: 70.6, y: 63.2 }),
  Object.freeze({ x: 72.3, y: 65.3 }),
  Object.freeze({ x: 74, y: 67.5 }),
  Object.freeze({ x: 75.3, y: 69.3 }),
  Object.freeze({ x: 76.3, y: 70.3 })
]);
export const CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH = 2.25;
// Overlap the existing rear street so the foreground never flickers at their junction.
const HOUSE_MARKED_ROOF_OCCLUSION_START = Object.freeze({ x: 64.8, y: 59.2 });
const HOUSE_MARKED_ROOF_OCCLUSION_END = Object.freeze({ x: 72.4, y: 65.3 });

const collisionPolygon = (id, coordinates) => Object.freeze({
  id,
  points: Object.freeze(coordinates.map(([x, y]) => Object.freeze({ x, y })))
});

// Vertices are normalized to the 1920x1440 marked-map image as map percentages.
export const CITY_COLLISION_POLYGONS = Object.freeze([
  collisionPolygon('cathedral', [
    [48.54, 3.06], [47.03, 10.69], [45.42, 11.11], [44.11, 30.9], [40.36, 31.11],
    [38.12, 34.86], [38.12, 37.71], [42.97, 41.6], [45.94, 37.08], [49.48, 37.92],
    [55.26, 41.53], [51.61, 45.42], [51.56, 47.08], [55.16, 44.51], [58.07, 47.01],
    [62.71, 47.71], [72.29, 37.15], [70.57, 32.5], [70.31, 23.47], [67.45, 20.35],
    [67.55, 13.54], [64.01, 7.22], [62.34, 8.47], [60.83, 4.58], [59.64, 10.35],
    [52.86, 16.04], [52.81, 9.17], [51.61, 9.03], [51.2, 11.53], [49.74, 3.4]
  ]),
  collisionPolygon('forge', [
    [7.92, 50.62], [7.92, 52.08], [21.35, 62.43], [22.81, 62.01], [21.56, 58.61],
    [25.16, 53.75], [29.74, 58.06], [34.84, 54.51], [34.17, 51.88], [21.51, 41.88]
  ]),
  collisionPolygon('cathedral-stair-wedge', [
    [54.22, 46.39], [54.22, 47.01], [56.41, 48.19], [59.32, 48.96],
    [61.3, 48.75], [61.2, 48.12], [57.5, 47.43], [55.52, 45.83]
  ]),
  collisionPolygon('reliquary', [
    [72.76, 55.21], [73.23, 56.94], [76.88, 54.1], [86.88, 59.1], [89.58, 61.74],
    [89.64, 63.96], [97.86, 58.54], [97.34, 56.11], [85.1, 48.4], [80.26, 49.03]
  ]),
  collisionPolygon('market', [
    [48.49, 66.6], [39.79, 60.28], [36.04, 62.64], [35.73, 66.53], [33.23, 67.29],
    [32.97, 69.72], [36.82, 71.04], [38.59, 74.44], [39.95, 74.44], [48.49, 68.06]
  ]),
  collisionPolygon('house', [
    [51.51, 79.65], [51.51, 81.25], [66.09, 90.28], [77.29, 83.75], [77.29, 82.29],
    [69.79, 73.82], [62.81, 67.78], [61.15, 67.78], [57.4, 71.39]
  ]),
  collisionPolygon('west-tent', [
    [20.94, 68.82], [14.11, 73.06], [15.31, 77.92], [18.91, 82.5], [25.47, 79.44], [25.47, 73.33]
  ]),
  collisionPolygon('south-tent', [
    [38.65, 83.89], [35.68, 80.76], [33.28, 83.19], [29.01, 84.51],
    [28.23, 90.35], [30.89, 90.21], [37.81, 86.11]
  ])
]);

// Separate roof/obelisk surfaces close the upper parts omitted by the user's ground-footprint polygons.
// The two backstreet corridors remain walkable underneath these foreground masks.
export const CITY_SURFACE_COLLISION_POLYGONS = Object.freeze([
  collisionPolygon('forge-roof-surface', [
    [6.2, 43.5], [9.3, 40.8], [14.3, 39.2], [18.1, 39.1],
    [22.1, 33.7], [24.8, 32.9], [28.3, 43.5], [23.1, 48],
    [18.1, 46], [14.7, 48.2], [9.3, 46.1]
  ]),
  collisionPolygon('forge-chimney-surface', [
    [10.2, 41], [10.5, 35.5], [11.3, 30.5], [16.1, 30.8],
    [16.9, 38.8], [17.4, 42.6], [14, 44.2]
  ]),
  collisionPolygon('obelisk-surface', [
    [74.9, 55.2], [75.1, 48], [75.3, 41], [76.1, 36],
    [77.6, 30], [78.5, 32.8], [79.3, 41], [80.2, 48.5],
    [80.5, 54.8], [79, 56.6], [76.4, 57]
  ]),
  collisionPolygon('reliquary-roof-surface', [
    [80.3, 49], [80.7, 44.8], [82, 39.5], [83.7, 36.2],
    [86.8, 34.7], [90.1, 37], [93.2, 40.2], [95.2, 44.5],
    [96.1, 48.7], [93.6, 52], [89.7, 52], [85.7, 49.4]
  ]),
  collisionPolygon('house-roof-surface', [
    [51.8, 68.3], [51.9, 64.8], [53.2, 61.2], [56.1, 58.1],
    [59.7, 55.6], [63.1, 56.8], [68.1, 60.2], [72.2, 64.4],
    [74.1, 68.4], [71.2, 72.5], [66.7, 70.2], [62.5, 67.5],
    [58.7, 66.3], [55.3, 68.8]
  ])
]);
const CITY_SURFACE_POLYGONS_BY_ID = Object.freeze(Object.fromEntries(
  CITY_SURFACE_COLLISION_POLYGONS.map((surface) => [surface.id, surface])
));

function pointToSegmentDistance(x, y, a, b) {
  const dx = b.x - a.x;
  const dy = b.y - a.y;
  const lengthSquared = dx * dx + dy * dy;
  const t = lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((x - a.x) * dx + (y - a.y) * dy) / lengthSquared));
  return Math.hypot(x - (a.x + t * dx), y - (a.y + t * dy));
}

function isWithinPolyline(x, y, points, halfWidth) {
  const px = Number(x);
  const py = Number(y);
  if (!Number.isFinite(px) || !Number.isFinite(py)) return false;
  for (let i = 0; i < points.length - 1; i += 1) {
    if (pointToSegmentDistance(px, py, points[i], points[i + 1]) <= halfWidth) return true;
  }
  return false;
}

function nearestPolylineProgress(x, y, points) {
  const px = Number(x);
  const py = Number(y);
  if (!Number.isFinite(px) || !Number.isFinite(py)) return Number.NaN;
  let traversed = 0;
  let nearestDistance = Number.POSITIVE_INFINITY;
  let nearestProgress = 0;
  for (let index = 0; index < points.length - 1; index += 1) {
    const start = points[index];
    const end = points[index + 1];
    const segmentLength = Math.hypot(end.x - start.x, end.y - start.y);
    const progressOnSegment = pointToSegmentProgress(px, py, start, end);
    const distance = pointToSegmentDistance(px, py, start, end);
    if (distance < nearestDistance) {
      nearestDistance = distance;
      nearestProgress = traversed + (progressOnSegment * segmentLength);
    }
    traversed += segmentLength;
  }
  return nearestProgress;
}

function pointToSegmentProgress(x, y, start, end) {
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const lengthSquared = dx * dx + dy * dy;
  return lengthSquared === 0
    ? 0
    : Math.max(0, Math.min(1, ((x - start.x) * dx + (y - start.y) * dy) / lengthSquared));
}

const HOUSE_MARKED_ROOF_OCCLUSION_PROGRESS = Object.freeze({
  start: nearestPolylineProgress(
    HOUSE_MARKED_ROOF_OCCLUSION_START.x,
    HOUSE_MARKED_ROOF_OCCLUSION_START.y,
    CITY_HOUSE_MARKED_PASSAGE
  ),
  end: nearestPolylineProgress(
    HOUSE_MARKED_ROOF_OCCLUSION_END.x,
    HOUSE_MARKED_ROOF_OCCLUSION_END.y,
    CITY_HOUSE_MARKED_PASSAGE
  )
});

export function isReliquaryBackOccluded(x, y) {
  const px = Number(x);
  const py = Number(y);
  return isWithinPolyline(px, py, RELIQUARY_BACK_WALK_PASSAGE, RELIQUARY_BACK_WALK_HALF_WIDTH)
    && (isInsideCitySurface(px, py, 'obelisk-surface')
      || isInsideCitySurface(px, py, 'reliquary-roof-surface'));
}

export function getHouseBackOcclusionMode(x, y) {
  const px = Number(x);
  const py = Number(y);
  const overlapsHouseRoof = isInsideCitySurface(px, py, 'house-roof-surface');
  if (!overlapsHouseRoof) return null;
  const onMarkedPassage = isWithinPolyline(
    px,
    py,
    CITY_HOUSE_MARKED_PASSAGE,
    CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH
  );
  if (onMarkedPassage) {
    const progress = nearestPolylineProgress(px, py, CITY_HOUSE_MARKED_PASSAGE);
    const betweenYellowBoundaries = progress >= HOUSE_MARKED_ROOF_OCCLUSION_PROGRESS.start
      && progress <= HOUSE_MARKED_ROOF_OCCLUSION_PROGRESS.end;
    if (betweenYellowBoundaries) return 'tiles';
  }
  return isWithinPolyline(px, py, HOUSE_BACK_WALK_PASSAGE, HOUSE_BACK_WALK_HALF_WIDTH)
    ? 'full'
    : null;
}

export function isHouseBackOccluded(x, y) {
  return getHouseBackOcclusionMode(x, y) !== null;
}

export function isCityMapPointWithinBounds(x, y, bounds) {
  const px = Number(x);
  const py = Number(y);
  const minX = Number(bounds?.minX);
  const maxX = Number(bounds?.maxX);
  const minY = Number(bounds?.minY);
  const maxY = Number(bounds?.maxY);
  return Number.isFinite(px) && Number.isFinite(py)
    && Number.isFinite(minX) && Number.isFinite(maxX)
    && Number.isFinite(minY) && Number.isFinite(maxY)
    && px >= minX && px <= maxX && py >= minY && py <= maxY;
}

function isPointInPolygon(x, y, points) {
  let inside = false;
  for (let i = 0; i < points.length; i += 1) {
    const a = points[i];
    const b = points[(i + 1) % points.length];
    if (pointToSegmentDistance(x, y, a, b) <= 1e-9) return true;
    if ((a.y > y) !== (b.y > y)) {
      const intersectionX = ((b.x - a.x) * (y - a.y)) / (b.y - a.y) + a.x;
      if (x < intersectionX) inside = !inside;
    }
  }
  return inside;
}

function isInsideCitySurface(x, y, surfaceId) {
  if (!Number.isFinite(Number(x)) || !Number.isFinite(Number(y))) return false;
  const surface = CITY_SURFACE_POLYGONS_BY_ID[surfaceId];
  return Boolean(surface && isPointInPolygon(Number(x), Number(y), surface.points));
}

export function isCityMapPointBlocked(x, y, bounds, polygons = CITY_COLLISION_POLYGONS) {
  const px = Number(x);
  const py = Number(y);
  if (!isCityMapPointWithinBounds(px, py, bounds)) return true;
  if (polygons.some(({ id, points }) => isPointInPolygon(px, py, points)
    && !(id === 'house' && isWithinPolyline(
      px,
      py,
      CITY_HOUSE_MARKED_PASSAGE,
      CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH
    )))) return true;
  const onRoofOrObelisk = CITY_SURFACE_COLLISION_POLYGONS.some(({ points }) => isPointInPolygon(px, py, points));
  if (!onRoofOrObelisk) return false;
  const walkBehindHouse = isInsideCitySurface(px, py, 'house-roof-surface')
    && (isWithinPolyline(px, py, HOUSE_BACK_WALK_PASSAGE, HOUSE_BACK_WALK_HALF_WIDTH)
      || isWithinPolyline(px, py, CITY_HOUSE_MARKED_PASSAGE, CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH));
  const walkBehindReliquary = (isInsideCitySurface(px, py, 'obelisk-surface')
    || isInsideCitySurface(px, py, 'reliquary-roof-surface'))
    && isWithinPolyline(px, py, RELIQUARY_BACK_WALK_PASSAGE, RELIQUARY_BACK_WALK_HALF_WIDTH);
  return !walkBehindHouse && !walkBehindReliquary;
}

function doesCircleIntersectPolygon(x, y, radius, points) {
  if (isPointInPolygon(x, y, points)) return true;
  if (radius <= 0) return false;
  for (let index = 0; index < points.length; index += 1) {
    if (pointToSegmentDistance(x, y, points[index], points[(index + 1) % points.length]) <= radius) return true;
  }
  return false;
}

function isWalkerFootprintInsidePassage(x, y, radius, points, halfWidth) {
  const centerlineClearance = halfWidth - radius;
  return centerlineClearance >= 0 && isWithinPolyline(x, y, points, centerlineClearance);
}

export function isCityMapFootprintBlocked(x, y, radius, bounds, polygons = CITY_COLLISION_POLYGONS) {
  const px = Number(x);
  const py = Number(y);
  const r = Number(radius);
  const minX = Number(bounds?.minX);
  const maxX = Number(bounds?.maxX);
  const minY = Number(bounds?.minY);
  const maxY = Number(bounds?.maxY);
  if (![px, py, r, minX, maxX, minY, maxY].every(Number.isFinite) || r < 0) return true;
  if (px - r < minX || px + r > maxX || py - r < minY || py + r > maxY) return true;
  for (const polygon of polygons) {
    if (!doesCircleIntersectPolygon(px, py, r, polygon.points)) continue;
    const insideMarkedHousePassage = polygon.id === 'house'
      && isWalkerFootprintInsidePassage(
        px,
        py,
        r,
        CITY_HOUSE_MARKED_PASSAGE,
        CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH
      );
    if (!insideMarkedHousePassage) return true;
  }

  for (const surface of CITY_SURFACE_COLLISION_POLYGONS) {
    if (!doesCircleIntersectPolygon(px, py, r, surface.points)) continue;
    const insideHouseBackstreet = surface.id === 'house-roof-surface'
      && isWalkerFootprintInsidePassage(px, py, r, HOUSE_BACK_WALK_PASSAGE, HOUSE_BACK_WALK_HALF_WIDTH);
    const insideMarkedHousePassage = surface.id === 'house-roof-surface'
      && isWalkerFootprintInsidePassage(
        px,
        py,
        r,
        CITY_HOUSE_MARKED_PASSAGE,
        CITY_HOUSE_MARKED_PASSAGE_HALF_WIDTH
      );
    const insideReliquaryBackstreet = ['obelisk-surface', 'reliquary-roof-surface'].includes(surface.id)
      && isWalkerFootprintInsidePassage(px, py, r, RELIQUARY_BACK_WALK_PASSAGE, RELIQUARY_BACK_WALK_HALF_WIDTH);
    if (!insideHouseBackstreet && !insideMarkedHousePassage && !insideReliquaryBackstreet) return true;
  }
  return false;
}

export function cityMapVisualPoint(x, y) {
  const px = Number(x);
  const py = Number(y);
  return {
    x: CITY_ENV_ORIGIN.x + (px - CITY_ENV_ORIGIN.x) * CITY_ENV_SCALE,
    y: CITY_ENV_ORIGIN.y + (py - CITY_ENV_ORIGIN.y) * CITY_ENV_SCALE
  };
}

export function clampJoystickVector(x, y, deadZone = 0.14) {
  const rawX = Number.isFinite(Number(x)) ? Number(x) : 0;
  const rawY = Number.isFinite(Number(y)) ? Number(y) : 0;
  const zone = Math.max(0, Math.min(0.95, Number(deadZone) || 0));
  const magnitude = Math.hypot(rawX, rawY);
  if (!magnitude || magnitude <= zone) return { x: 0, y: 0 };
  const effectiveMagnitude = (Math.min(1, magnitude) - zone) / (1 - zone);
  return { x: (rawX / magnitude) * effectiveMagnitude, y: (rawY / magnitude) * effectiveMagnitude };
}

export function cityMapLogicalPoint(x, y) {
  const px = Number(x);
  const py = Number(y);
  return {
    x: CITY_ENV_ORIGIN.x + (px - CITY_ENV_ORIGIN.x) / CITY_ENV_SCALE,
    y: CITY_ENV_ORIGIN.y + (py - CITY_ENV_ORIGIN.y) / CITY_ENV_SCALE
  };
}
