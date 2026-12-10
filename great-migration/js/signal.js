// THE GREAT MIGRATION — pure helpers for call-response propagation.
// The outgoing call travels to the far reach of the visible current; a softer
// return wave then travels back, implying the migration continues past the view.
export const RIVER_SIGNAL_OUT_SPEED = 0.105;
export const RIVER_SIGNAL_RETURN_SPEED = 0.14;
export const RIVER_SIGNAL_TURN_PAUSE = 0.42;

export function riverSignalTurnTime(origin) {
  return Math.max(0, (1 - origin) / RIVER_SIGNAL_OUT_SPEED) + RIVER_SIGNAL_TURN_PAUSE;
}

export function riverSignalEndTime(origin) {
  return riverSignalTurnTime(origin) + Math.max(0, (1 - origin) / RIVER_SIGNAL_RETURN_SPEED);
}

export function riverSignalCenter(origin, age) {
  const outboundTime = Math.max(0, (1 - origin) / RIVER_SIGNAL_OUT_SPEED);
  const turn = outboundTime + RIVER_SIGNAL_TURN_PAUSE;
  if (age < outboundTime) return origin + Math.max(0, age) * RIVER_SIGNAL_OUT_SPEED;
  if (age <= turn) return 1;
  return Math.max(origin, 1 - (age - turn) * RIVER_SIGNAL_RETURN_SPEED);
}

export function riverSignalEnvelope(age, strength, riverGlow, origin = 0.5) {
  if (riverGlow <= 0.15 || age < 0 || age >= riverSignalEndTime(origin) || strength <= 0.01) return 0;
  const returnDamping = age > riverSignalTurnTime(origin) ? 0.72 : 1;
  return strength * Math.exp(-age * 0.19) * returnDamping;
}

export function riverSignalAt(t, center, envelope) {
  if (envelope <= 0) return 0;
  const separation = Math.abs(t - center);
  const band = Math.max(0, 1 - separation * 20);
  return band * band * envelope;
}
