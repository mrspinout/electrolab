import { expect } from 'vitest';
import { analyzeCircuit } from '../../src/engine';
import type { Circuit, CircuitSolution } from '../../src/engine';

export function solution(circuit: Circuit): CircuitSolution {
  const result = analyzeCircuit(circuit);
  expect(result.ok, result.ok ? undefined : result.error.message).toBe(true);
  if (!result.ok) throw new Error(result.error.message);
  return result.value;
}

/** Use a physical scale explicitly for cancellation residuals such as Kirchhoff sums. */
export function close(actual: number, expected: number, scale = Math.abs(expected)): void {
  expect(Number.isFinite(actual)).toBe(true);
  expect(Number.isFinite(expected)).toBe(true);
  expect(Number.isFinite(scale) && scale >= 0).toBe(true);
  if (scale === 0) expect(actual === expected).toBe(true);
  else expect(Math.abs(actual / scale - expected / scale)).toBeLessThanOrEqual(1e-11);
}

export function compare(actual: CircuitSolution, expected: CircuitSolution): void {
  expect(actual.referenceNodeId).toBe(expected.referenceNodeId);
  close(actual.equivalentResistanceOhm, expected.equivalentResistanceOhm);
  close(actual.totalCurrentA, expected.totalCurrentA);
  close(actual.totalPowerW, expected.totalPowerW);
  expect(Object.keys(actual.nodeVoltagesV).sort()).toEqual(Object.keys(expected.nodeVoltagesV).sort());
  expect(Object.keys(actual.components).sort()).toEqual(Object.keys(expected.components).sort());
  for (const [node, value] of Object.entries(expected.nodeVoltagesV)) close(actual.nodeVoltagesV[node], value);
  for (const [id, point] of Object.entries(expected.components)) {
    close(actual.components[id].voltageV, point.voltageV);
    close(actual.components[id].currentA, point.currentA);
    close(actual.components[id].powerW, point.powerW);
  }
}
