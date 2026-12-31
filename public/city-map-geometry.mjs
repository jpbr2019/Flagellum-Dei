export const CITY_ENV_SCALE = 1.18;
export const CITY_ENV_ORIGIN = Object.freeze({ x: 48.8, y: 56.5 });

export const RELIQUARY_BACK_PASSAGE_HALF_WIDTH = 2.05;
export const RELIQUARY_BACK_PASSAGE = Object.freeze([
  Object.freeze({ x: 66, y: 55 }),
  Object.freeze({ x: 70.5, y: 50.5 }),
  Object.freeze({ x: 74.5, y: 46.5 }),
  Object.freeze({ x: 78, y: 40.5 }),
  Object.freeze({ x: 82, y: 37.8 }),
  Object.freeze({ x: 85.8, y: 34.8 })
]);
const RELIQUARY_OCCLUSION_PASSAGE = Object.freeze([
  Object.freeze({ x: 76.4, y: 44.2 }),
  Object.freeze({ x: 78, y: 40.5 }),
  Object.freeze({ x: 82, y: 37.8 })
]);
const RELIQUARY_OCCLUSION_HALF_WIDTH = 1.05;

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

export function isReliquaryBackPassagePoint(x, y) {
  return isWithinPolyline(x, y, RELIQUARY_BACK_PASSAGE, RELIQUARY_BACK_PASSAGE_HALF_WIDTH);
}

export function isReliquaryBackOccluded(x, y) {
  return isWithinPolyline(x, y, RELIQUARY_OCCLUSION_PASSAGE, RELIQUARY_OCCLUSION_HALF_WIDTH);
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

export function resolveCityWalkStep(x, y, dx, dy, distance, canReach) {
  const px = Number(x);
  const py = Number(y);
  const rawDx = Number(dx);
  const rawDy = Number(dy);
  const stepDistance = Number(distance);
  const magnitude = Math.hypot(rawDx, rawDy);
  if (!Number.isFinite(px) || !Number.isFinite(py) || !Number.isFinite(stepDistance)
    || !magnitude || stepDistance <= 0 || typeof canReach !== 'function') return null;

  const ux = rawDx / magnitude;
  const uy = rawDy / magnitude;
  const tryStep = (stepX, stepY) => {
    const nextX = px + stepX;
    const nextY = py + stepY;
    return canReach(nextX, nextY) ? { x: nextX, y: nextY } : null;
  };

  const direct = tryStep(ux * stepDistance, uy * stepDistance);
  if (direct) return direct;

  // Keep the previous axis-slide behavior before searching for a tangent around a corner.
  const horizontal = tryStep(ux * stepDistance, 0);
  if (horizontal) return horizontal;
  const vertical = tryStep(0, uy * stepDistance);
  if (vertical) return vertical;

  for (let degrees = 10; degrees <= 90; degrees += 10) {
    const radians = (degrees * Math.PI) / 180;
    const cos = Math.cos(radians);
    const sin = Math.sin(radians);
    for (const sign of [1, -1]) {
      const rotatedX = ux * cos - sign * uy * sin;
      const rotatedY = sign * ux * sin + uy * cos;
      const tangent = tryStep(rotatedX * stepDistance, rotatedY * stepDistance);
      if (tangent) return tangent;
    }
  }
  return null;
}

export function cityMapLogicalPoint(x, y) {
  const px = Number(x);
  const py = Number(y);
  return {
    x: CITY_ENV_ORIGIN.x + (px - CITY_ENV_ORIGIN.x) / CITY_ENV_SCALE,
    y: CITY_ENV_ORIGIN.y + (py - CITY_ENV_ORIGIN.y) / CITY_ENV_SCALE
  };
}
