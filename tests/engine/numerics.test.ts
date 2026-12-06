import { expect, test } from 'vitest';
import { analyzeCircuit } from '../../src/engine';
import type { Circuit } from '../../src/engine';
import { makeCircuit } from './fixtures';
import { close, solution } from './assertions';

function expectNumericalFailure(circuit: Circuit): void {
  expect(analyzeCircuit(circuit)).toMatchObject({
    ok: false,
    error: { category: 'numerical-failure', code: 'NUMERICAL_RANGE' },
  });
}

test('review regression: subnormal parallel equivalent must not break power balance', () => {
  expectNumericalFailure(makeCircuit([
    ['R1', 'p', '0', 2 * Number.MIN_VALUE],
    ['R2', 'p', '0', 3 * Number.MIN_VALUE],
  ], 1e-160));
});

test('review regression: a rounded subnormal series drop must not create a different current', () => {
  expectNumericalFailure(makeCircuit([
    ['R1', 'p', 'a', Number.MIN_VALUE], ['R2', 'a', '0', 1],
  ], 0.75));
});

test('passes the same series current directly, including reversed connections', () => {
  for (const reversed of [false, true]) {
    const result = solution(makeCircuit([
      ['R1', reversed ? 'a' : 'p', reversed ? 'p' : 'a', 3], ['R2', 'a', '0', 4],
    ], 0.1));
    const commonCurrent = 0.1 / 7;
    // Recomputing (I*3)/3 changes this current by one rounding step.
    expect(result.components.R1.currentA).toBe(reversed ? -commonCurrent : commonCurrent);
    expect(result.components.R2.currentA).toBe(commonCurrent);
    expect(result.totalCurrentA).toBe(commonCurrent);
  }
});

test('validates very small normal values without an absolute tolerance floor', () => {
  const result = solution(makeCircuit([
    ['R1', 'p', '0', 1], ['R2', 'p', '0', 2],
  ], 1e-150));
  close(result.totalCurrentA, 1.5e-150);
  close(result.totalPowerW, 1.5e-300);
  close(result.components.R1.currentA, 1e-150);
  close(result.components.R2.currentA, 5e-151);
  close(result.components.R1.powerW, 1e-300);
  close(result.components.R2.powerW, 5e-301);
  close(result.nodeVoltagesV.p, 1e-150);
});

test.each([
  { name: 'branch voltage rounded to zero', voltage: 1, small: 1e-200, large: 1e200 },
  { name: 'non-zero subnormal branch voltage', voltage: 1, small: 1e-200, large: 1e110 },
])('rejects $name while total current and power remain normal', ({ voltage, small, large }) => {
  expectNumericalFailure(makeCircuit([
    ['R1', 'p', 'a', small], ['R2', 'a', '0', large],
  ], voltage));
});

test.each([
  { name: 'subnormal branch current', voltage: 1, main: 1, weak: 1e308 },
  { name: 'non-zero subnormal branch power', voltage: 1e-160, main: 1e-160, weak: 1 },
  { name: 'branch power rounded to zero', voltage: 1e-200, main: 1e-200, weak: 1 },
])('rejects $name while total current and power remain normal', ({ voltage, main, weak }) => {
  expectNumericalFailure(makeCircuit([
    ['R1', 'p', '0', main], ['R2', 'p', '0', weak],
  ], voltage));
});

test('rejects a subnormal equivalent even when all given resistances are normal', () => {
  const minimumNormal = 2 ** -1022;
  expectNumericalFailure(makeCircuit([
    ['R1', 'p', '0', minimumNormal], ['R2', 'p', '0', minimumNormal],
  ], 1e-154));
});

test('rejects a non-zero voltage drop lost in the returned node potentials', () => {
  expectNumericalFailure(makeCircuit([
    ['R1', 'p', 'a', 1e-20], ['R2', 'a', '0', 1],
  ], 1));
});

test('rejects a subnormal source voltage as a numerical rather than model error', () => {
  expectNumericalFailure(makeCircuit([['R1', 'p', '0', 1]], Number.MIN_VALUE));
});

test('keeps normal extreme parallel results consistent', () => {
  // All inputs and outputs are normal. These magnitudes must still satisfy the
  // relative node-current and total-power checks before the API reports success.
  const result = solution(makeCircuit([
    ['R1', 'p', '0', 1e-300], ['R2', 'p', '0', 2e-300],
  ], 1e-150));
  close(result.totalCurrentA, 1.5e150);
  close(result.totalPowerW, 1.5);
  close(result.components.R1.powerW + result.components.R2.powerW, result.totalPowerW);
});
