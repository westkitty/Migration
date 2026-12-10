import test from 'node:test';
import assert from 'node:assert/strict';
import { applyKeyboardAxis, isGuideActive } from '../js/input.js';

test('keyboard steering uses additive held-axis input and clamps pitch', () => {
  const keys = { ArrowLeft: true };
  assert.equal(applyKeyboardAxis(0, keys, 'ArrowLeft', 'ArrowRight', 1, 0.5, -Infinity, Infinity), 0.5);
  keys.ArrowRight = true;
  assert.equal(applyKeyboardAxis(0.4, keys, 'ArrowLeft', 'ArrowRight', 1, 0.5, -Infinity, Infinity), 0.4);
  assert.equal(applyKeyboardAxis(1.2, { ArrowUp: true }, 'ArrowUp', 'ArrowDown', 1, 1, -1.25, 1.25), 1.25);
  assert.equal(applyKeyboardAxis(-1.2, { ArrowDown: true }, 'ArrowUp', 'ArrowDown', 1, 1, -1.25, 1.25), -1.25);
});

test('keyboard and pointer guide holds compose and release independently', () => {
  const keys = { KeyG: true };
  const sources = new Set(['mouse', 'button']);
  assert.equal(isGuideActive(keys, sources), true);
  keys.KeyG = false;
  sources.delete('mouse');
  assert.equal(isGuideActive(keys, sources), true);
  sources.delete('button');
  assert.equal(isGuideActive(keys, sources), false);
});
