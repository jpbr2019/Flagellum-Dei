export const CITY_ENV_SCALE = 1.18;
export const CITY_ENV_ORIGIN = Object.freeze({ x: 48.8, y: 56.5 });

const RELIQUARY_OCCLUSION_PASSAGE = Object.freeze([
  Object.freeze({ x: 76.4, y: 44.2 }),
  Object.freeze({ x: 78, y: 40.5 }),
  Object.freeze({ x: 82, y: 37.8 })
]);
const RELIQUARY_OCCLUSION_HALF_WIDTH = 1.05;

const collisionBox = (id, minX, minY, maxX, maxY) => Object.freeze({ id, minX, minY, maxX, maxY });

// Normalized map percentages transcribed from the owner's 30 numbered collision boxes.
export const CITY_COLLISION_BOXES = Object.freeze([
  collisionBox(1, 32.86, 25.28, 43.07, 38.89),
  collisionBox(2, 55.36, 39.24, 65.68, 53.12),
  collisionBox(3, 68.28, 27.36, 78.54, 41.53),
  collisionBox(4, 52.45, 12.78, 62.81, 26.53),
  collisionBox(5, 65.83, 48.96, 76.30, 62.78),
  collisionBox(6, 78.54, 41.53, 88.65, 55.49),
  collisionBox(7, 89.58, 50.83, 100.00, 64.44),
  collisionBox(8, 82.24, 58.26, 92.40, 71.94),
  collisionBox(9, 72.81, 76.32, 83.12, 90.07),
  collisionBox(10, 62.03, 82.71, 72.40, 96.46),
  collisionBox(11, 46.25, 75.42, 56.56, 87.36),
  collisionBox(12, 60.05, 61.74, 70.52, 75.49),
  collisionBox(13, 45.52, 61.53, 55.73, 75.42),
  collisionBox(14, 34.48, 68.68, 45.10, 82.78),
  collisionBox(15, 26.88, 62.57, 37.03, 76.32),
  collisionBox(16, 36.15, 54.72, 46.61, 68.68),
  collisionBox(17, 24.27, 73.19, 34.58, 87.08),
  collisionBox(18, 17.29, 68.68, 27.45, 82.08),
  collisionBox(19, 10.78, 73.12, 21.04, 86.94),
  collisionBox(20, 32.24, 79.93, 42.45, 93.68),
  collisionBox(21, 24.27, 86.94, 34.58, 98.06),
  collisionBox(22, 38.49, 82.64, 48.70, 99.24),
  collisionBox(23, 15.62, 55.00, 25.94, 68.68),
  collisionBox(24, 29.48, 45.69, 39.84, 59.44),
  collisionBox(25, 14.74, 33.89, 25.21, 47.64),
  collisionBox(26, 1.77, 43.06, 12.14, 56.81),
  collisionBox(27, 78.59, 20.00, 88.96, 33.96),
  collisionBox(28, 67.71, 13.68, 78.02, 27.36),
  collisionBox(29, 72.60, 4.86, 82.97, 18.47),
  collisionBox(30, 85.31, 8.75, 95.62, 22.50)
]);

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

export function isReliquaryBackOccluded(x, y) {
  return isWithinPolyline(x, y, RELIQUARY_OCCLUSION_PASSAGE, RELIQUARY_OCCLUSION_HALF_WIDTH);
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

export function isCityMapPointBlocked(x, y, bounds, boxes = CITY_COLLISION_BOXES) {
  const px = Number(x);
  const py = Number(y);
  if (!isCityMapPointWithinBounds(px, py, bounds)) return true;
  return boxes.some((box) => px >= box.minX && px <= box.maxX && py >= box.minY && py <= box.maxY);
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
