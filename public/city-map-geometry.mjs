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

export function cityMapLogicalPoint(x, y) {
  const px = Number(x);
  const py = Number(y);
  return {
    x: CITY_ENV_ORIGIN.x + (px - CITY_ENV_ORIGIN.x) / CITY_ENV_SCALE,
    y: CITY_ENV_ORIGIN.y + (py - CITY_ENV_ORIGIN.y) / CITY_ENV_SCALE
  };
}
