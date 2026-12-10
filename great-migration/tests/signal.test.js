import test from 'node:test';
import assert from 'node:assert/strict';
import {
  riverSignalAt, riverSignalCenter, riverSignalEndTime,
  riverSignalEnvelope, riverSignalTurnTime,
} from '../js/signal.js';

test('a call signal exists only while the luminous river can carry it', () => {
  assert.equal(riverSignalEnvelope(0, 1, 0.15), 0);
  assert.equal(riverSignalEnvelope(-0.1, 1, 1), 0);
  assert.equal(riverSignalEnvelope(0, 0.01, 1), 0);
  assert.equal(riverSignalEnvelope(0, 1, 1), 1);
  assert.equal(riverSignalEnvelope(riverSignalEndTime(0.5), 1, 1, 0.5), 0);
});

test('the outgoing wave reaches the far edge, then returns toward its origin', () => {
  const origin = 0.25;
  const turn = riverSignalTurnTime(origin);
  const end = riverSignalEndTime(origin);
  assert.ok(riverSignalCenter(origin, turn - 0.6) < 1);
  assert.equal(riverSignalCenter(origin, turn - 0.2), 1);
  assert.equal(riverSignalCenter(origin, turn), 1);
  assert.ok(riverSignalCenter(origin, turn + 1) < 1);
  assert.ok(riverSignalCenter(origin, turn + 1) > origin);
  assert.ok(Math.abs(riverSignalCenter(origin, end) - origin) < 1e-9);
});

test('the response has a soft spatial band and does not wrap at the visible route edge', () => {
  const peak = riverSignalAt(0.5, 0.5, 0.8);
  const near = riverSignalAt(0.51, 0.5, 0.8);
  const far = riverSignalAt(0.57, 0.5, 0.8);
  assert.equal(peak, 0.8);
  assert.ok(peak > near && near > far && far === 0);
  assert.equal(riverSignalAt(0.999, 0.001, 1), 0);
});

test('the returning answer is softer than the outgoing call', () => {
  const origin = 0.4;
  const turn = riverSignalTurnTime(origin);
  const outgoing = riverSignalEnvelope(turn - 0.1, 1, 1, origin);
  const returning = riverSignalEnvelope(turn + 0.1, 1, 1, origin);
  assert.ok(returning > 0 && returning < outgoing);
});
