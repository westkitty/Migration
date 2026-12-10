import test from 'node:test';
import assert from 'node:assert/strict';
import {
  createAdaptiveResolution, resolveMotionScale, resolveQuality,
  sampleAdaptiveResolution,
} from '../js/quality.js';

const tiers = { low: { id: 'low' }, med: { id: 'med' }, high: { id: 'high' } };

test('manual quality overrides remain authoritative', () => {
  assert.equal(resolveQuality('low', { mobile: false, cores: 16, memory: 16 }, tiers), tiers.low);
  assert.equal(resolveQuality('med', { mobile: true, cores: 2, memory: 2 }, tiers), tiers.med);
  assert.equal(resolveQuality('unknown', { mobile: false, cores: 8, memory: 8 }, tiers), tiers.high);
});

test('mobile, low-core, and low-memory devices get a lighter default', () => {
  assert.equal(resolveQuality(null, { mobile: true, cores: 8, memory: 8 }, tiers), tiers.med);
  assert.equal(resolveQuality(null, { mobile: false, cores: 4, memory: 8 }, tiers), tiers.med);
  assert.equal(resolveQuality(null, { mobile: false, cores: 8, memory: 4 }, tiers), tiers.med);
  assert.equal(resolveQuality(null, { mobile: false, cores: 8, memory: 8 }, tiers), tiers.high);
});

test('missing and zero device hints do not incorrectly force low quality', () => {
  assert.equal(resolveQuality(null, { mobile: false, cores: undefined, memory: undefined }, tiers), tiers.high);
  assert.equal(resolveQuality(null, { mobile: false, cores: 0, memory: 0 }, tiers), tiers.high);
});

test('reduced-motion setting slows nonessential visual motion without stopping the default', () => {
  assert.equal(resolveMotionScale(false), 1);
  assert.ok(resolveMotionScale(true) > 0 && resolveMotionScale(true) < 0.5);
});

test('adaptive resolution requires sustained low FPS and lowers in bounded steps', () => {
  const state = createAdaptiveResolution(2);
  assert.equal(sampleAdaptiveResolution(state, 20), 2);
  assert.equal(sampleAdaptiveResolution(state, 20), 2);
  assert.equal(sampleAdaptiveResolution(state, 20), 1.75);
  for (let i = 0; i < 30; i++) sampleAdaptiveResolution(state, 18);
  assert.equal(state.current, 1);
  assert.equal(state.min, 1);
});

test('adaptive resolution waits longer to recover, caps at device ratio, and ignores unstable samples', () => {
  const state = createAdaptiveResolution(1.5);
  for (let i = 0; i < 3; i++) sampleAdaptiveResolution(state, 18);
  assert.equal(state.current, 1.25);
  for (let i = 0; i < 9; i++) sampleAdaptiveResolution(state, 60);
  assert.equal(state.current, 1.25);
  sampleAdaptiveResolution(state, 60);
  assert.equal(state.current, 1.5);
  sampleAdaptiveResolution(state, 30);
  for (let i = 0; i < 20; i++) sampleAdaptiveResolution(state, 60);
  assert.equal(state.current, 1.5);
  assert.equal(sampleAdaptiveResolution(state, NaN), 1.5);
});
