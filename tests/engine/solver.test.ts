import { describe, expect, test } from 'vitest';
import { analyzeCircuitInternal } from '../../src/engine/solve';
import { makeCircuit, referenceCases } from './fixtures';
import type { ResistorData } from './fixtures';
import { close, compare, solution } from './assertions';

describe('independently derived circuit references', () => {
  test.each(referenceCases)('$name', ({ circuit, expected }) => {
    compare(solution(circuit), expected);
  });
});

describe('orientations inside mixed networks', () => {
  for (const fixture of referenceCases.filter(({ name }) => name === 'series with parallel pair' || name === 'parallel with series pair')) {
    // All eight orientation combinations, including opposite parallel directions.
    test.each(Array.from({ length: 8 }, (_, mask) => mask))(`${fixture.name}, reversal mask %i`, (mask) => {
      let resistorIndex = 0;
      const expected = structuredClone(fixture.expected);
      const components = fixture.circuit.components.map((component) => {
        if (component.kind !== 'resistor') return component;
        const reverse = (mask & (1 << resistorIndex++)) !== 0;
        if (!reverse) return component;
        const point = expected.components[component.id];
        (expected.components as Record<string, typeof point>)[component.id] = {
          voltageV: -point.voltageV, currentA: -point.currentA, powerW: point.powerW,
        };
        return { ...component, fromNodeId: component.toNodeId, toNodeId: component.fromNodeId };
      });
      compare(solution({ ...fixture.circuit, components }), expected);
    });
  }
});

test.each(referenceCases.filter(({ name }) => name.includes('nest')))('reversed connections across nested groups: $name', ({ circuit, expected }) => {
  for (const reverseAll of [false, true]) {
    const reversedExpected = structuredClone(expected);
    let index = 0;
    const components = circuit.components.map((component) => {
      if (component.kind !== 'resistor' || (!reverseAll && index++ % 2 === 0)) return component;
      const point = reversedExpected.components[component.id];
      (reversedExpected.components as Record<string, typeof point>)[component.id] = {
        voltageV: -point.voltageV, currentA: -point.currentA, powerW: point.powerW,
      };
      return { ...component, fromNodeId: component.toNodeId, toNodeId: component.fromNodeId };
    });
    compare(solution({ ...circuit, components }), reversedExpected);
  }
});

test('uses the actual negative source terminal as ground regardless of node names', () => {
  const circuit = makeCircuit([['R1', 'p', '0', 6]]);
  const result = solution({ ...circuit, components: circuit.components.map((component) => component.kind === 'voltageSource'
    ? { ...component, positiveNodeId: '0', negativeNodeId: 'p' } : component) });
  expect(result.referenceNodeId).toBe('p');
  expect(result.nodeVoltagesV.p).toBe(0);
  expect(result.nodeVoltagesV['0']).toBe(12);
  expect(result.components.R1).toEqual({ voltageV: -12, currentA: -2, powerW: 24 });
  expect(result.components.V1).toEqual({ voltageV: 12, currentA: -2, powerW: -24 });
});

test('retains all group resistances and operating points internally', () => {
  for (const fixture of referenceCases) {
    const result = analyzeCircuitInternal(fixture.circuit);
    expect(result.ok).toBe(true);
    if (!result.ok) throw new Error(result.error.message);
    const { reductionTree, operatingPoints } = result.value;
    const pending = [reductionTree];
    let leaves = 0;
    while (pending.length) {
      const block = pending.pop()!;
      const point = operatingPoints.get(block)!;
      expect(point).toBeDefined();
      close(point.voltageV / point.currentA, block.equivalentResistanceOhm);
      if (block.kind === 'resistor') { leaves++; continue; }
      const [first, second] = block.children;
      const firstPoint = operatingPoints.get(first)!;
      const secondPoint = operatingPoints.get(second)!;
      close(point.powerW, firstPoint.powerW + secondPoint.powerW);
      if (block.kind === 'series') {
        close(block.equivalentResistanceOhm, first.equivalentResistanceOhm + second.equivalentResistanceOhm);
        close(Math.abs(point.currentA), Math.abs(firstPoint.currentA));
        close(Math.abs(point.currentA), Math.abs(secondPoint.currentA));
      } else {
        close(1 / block.equivalentResistanceOhm, 1 / first.equivalentResistanceOhm + 1 / second.equivalentResistanceOhm);
        close(Math.abs(point.voltageV), Math.abs(firstPoint.voltageV));
        close(Math.abs(point.voltageV), Math.abs(secondPoint.voltageV));
      }
      pending.push(first, second);
    }
    expect(leaves).toBe(fixture.circuit.components.length - 1);
    expect(operatingPoints.size).toBe(2 * leaves - 1);
  }
});

test('supports 1,001 resistors and 500 alternating nested levels without a count limit', () => {
  // Each level is 2 || (1 + previous). Starting at 1 ohm, every level remains 1 ohm.
  const edges: ResistorData[] = [['base', 'p0', '0', 1]];
  for (let level = 1; level <= 500; level++) {
    edges.push([`series${level}`, `p${level}`, `p${level - 1}`, 1]);
    edges.push([`parallel${level}`, `p${level}`, '0', 2]);
  }
  const result = solution(makeCircuit(edges, 1, 'p500'));
  expect(result.equivalentResistanceOhm).toBe(1);
  expect(result.totalCurrentA).toBe(1);
  expect(result.components.base.voltageV).toBe(2 ** -500);
  expect(result.components.base.powerW).toBe(2 ** -1000);
});

test('avoids avoidable overflow and reciprocal overflow in parallel reduction', () => {
  for (const resistance of [1e200, 1e-300]) {
    const voltage = resistance === 1e200 ? 1e100 : 1e-150;
    const result = solution(makeCircuit([
      ['R1', 'p', '0', resistance], ['R2', 'p', '0', resistance],
    ], voltage));
    expect(result.equivalentResistanceOhm).toBe(resistance / 2);
    close(result.totalPowerW, 2);
  }
});
