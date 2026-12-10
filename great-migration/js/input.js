// Pure input helpers shared by the player controller and regression tests.
export function applyKeyboardAxis(value, keys, positive, negative, rate, dt, min, max) {
  const input = (keys[positive] ? 1 : 0) - (keys[negative] ? 1 : 0);
  return Math.max(min, Math.min(max, value + input * rate * dt));
}

export function isGuideActive(keys, guideSources) {
  return !!keys.KeyG || guideSources.size > 0;
}
