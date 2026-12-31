export const CITY_ENV_SCALE = 1.18;
export const CITY_ENV_ORIGIN = Object.freeze({ x: 48.8, y: 56.5 });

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
