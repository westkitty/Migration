// THE GREAT MIGRATION — conservative device-aware quality selection.
// Explicit URL overrides are intentionally honored for manual testing/support.
export function resolveQuality(requested, device, tiers) {
  if (requested && Object.hasOwn(tiers, requested)) return tiers[requested];
  const lowCoreCount = Number.isFinite(device.cores) && device.cores > 0 && device.cores <= 4;
  const lowMemory = Number.isFinite(device.memory) && device.memory > 0 && device.memory <= 4;
  return device.mobile || lowCoreCount || lowMemory ? tiers.med : tiers.high;
}

export function resolveMotionScale(reducedMotion) {
  return reducedMotion ? 0.35 : 1;
}

export function createAdaptiveResolution(maxRatio) {
  const max = Math.max(0, maxRatio);
  return {
    max,
    min: Math.min(max, 1),
    current: max,
    lowSamples: 0,
    headroomSamples: 0,
  };
}

export function sampleAdaptiveResolution(state, fps) {
  if (!Number.isFinite(fps)) {
    state.lowSamples = 0;
    state.headroomSamples = 0;
    return state.current;
  }
  if (fps < 26) {
    state.headroomSamples = 0;
    if (++state.lowSamples >= 3) {
      state.current = Math.max(state.min, Math.round((state.current - 0.25) * 100) / 100);
      state.lowSamples = 0;
    }
  } else if (fps > 48) {
    state.lowSamples = 0;
    if (++state.headroomSamples >= 10) {
      state.current = Math.min(state.max, Math.round((state.current + 0.25) * 100) / 100);
      state.headroomSamples = 0;
    }
  } else {
    state.lowSamples = 0;
    state.headroomSamples = 0;
  }
  return state.current;
}
