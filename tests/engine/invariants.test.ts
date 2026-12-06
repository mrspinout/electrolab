import { expect, test } from 'vitest';
import type { Circuit } from '../../src/engine';
import { referenceCases } from './fixtures';
import { close, compare, solution } from './assertions';

test.each(referenceCases)('Ohm, Kirchhoff and power balance: $name', ({ circuit }) => {
  const result = solution(circuit);
  const currentSums = new Map(circuit.nodes.map((node) => [node, { residual: 0, scale: 0 }]));
  let loadPower = 0;
  for (const component of circuit.components) {
    const point = result.components[component.id];
    const [from, to] = component.kind === 'resistor'
      ? [component.fromNodeId, component.toNodeId]
      : [component.positiveNodeId, component.negativeNodeId];
    close(point.voltageV, result.nodeVoltagesV[from] - result.nodeVoltagesV[to]);
    close(point.powerW, point.voltageV * point.currentA);
    for (const [node, outward] of [[from, point.currentA], [to, -point.currentA]] as const) {
      const sum = currentSums.get(node)!;
      sum.residual += outward;
      sum.scale += Math.abs(outward);
    }
    if (component.kind === 'resistor') {
      close(point.voltageV, point.currentA * component.resistanceOhm);
      expect(point.powerW).toBeGreaterThan(0);
      loadPower += point.powerW;
    }
  }
  for (const { residual, scale } of currentSums.values()) close(residual, 0, scale);
  close(loadPower, result.totalPowerW);
  close(loadPower + result.components.V1.powerW, 0, loadPower);
});

test.each(referenceCases)('voltage and resistance scaling: $name', ({ circuit }) => {
  const base = solution(circuit);
  const voltageScaled = solution({ ...circuit, components: circuit.components.map((component) =>
    component.kind === 'voltageSource' ? { ...component, voltageV: 2 * component.voltageV } : component) });
  const resistanceScaled = solution({ ...circuit, components: circuit.components.map((component) =>
    component.kind === 'resistor' ? { ...component, resistanceOhm: 3 * component.resistanceOhm } : component) });
  close(voltageScaled.equivalentResistanceOhm, base.equivalentResistanceOhm);
  close(resistanceScaled.equivalentResistanceOhm, 3 * base.equivalentResistanceOhm);
  for (const component of circuit.components) {
    const original = base.components[component.id];
    const changedVoltage = voltageScaled.components[component.id];
    const changedResistance = resistanceScaled.components[component.id];
    close(changedVoltage.voltageV, 2 * original.voltageV);
    close(changedVoltage.currentA, 2 * original.currentA);
    close(changedVoltage.powerW, 4 * original.powerW);
    close(changedResistance.voltageV, original.voltageV);
    close(changedResistance.currentA, original.currentA / 3);
    close(changedResistance.powerW, original.powerW / 3);
  }
});

test.each(referenceCases)('independent of input order and names: $name', ({ circuit }) => {
  const base = solution(circuit);
  compare(solution({ nodes: [...circuit.nodes].reverse(), components: [...circuit.components].reverse() }), base);
  for (const reverse of [true, false]) {
    // Reverse and cyclically rotate sorted IDs: neither mapping preserves order.
    const rename = (ids: readonly string[], prefix: string): Map<string, string> =>
      new Map([...ids].sort().map((id, index) => [id,
        `${prefix}${String(reverse ? ids.length - index - 1 : (index + 1) % ids.length).padStart(4, '0')}`]));
    const nodes = rename(circuit.nodes, 'node:');
    const ids = rename(circuit.components.map((component) => component.id), 'part:');
    const renamed: Circuit = {
      nodes: circuit.nodes.map((node) => nodes.get(node)!),
      components: circuit.components.map((component) => component.kind === 'resistor' ? {
        ...component, id: ids.get(component.id)!,
        fromNodeId: nodes.get(component.fromNodeId)!, toNodeId: nodes.get(component.toNodeId)!,
      } : {
        ...component, id: ids.get(component.id)!,
        positiveNodeId: nodes.get(component.positiveNodeId)!, negativeNodeId: nodes.get(component.negativeNodeId)!,
      }),
    };
    compare(solution(renamed), {
      ...base,
      referenceNodeId: nodes.get(base.referenceNodeId)!,
      nodeVoltagesV: Object.fromEntries(Object.entries(base.nodeVoltagesV).map(([id, value]) => [nodes.get(id)!, value])),
      components: Object.fromEntries(Object.entries(base.components).map(([id, point]) => [ids.get(id)!, point])),
    });
  }
});

test('analysis is repeatable and does not mutate frozen input data', () => {
  const input = structuredClone(referenceCases[8].circuit);
  for (const component of input.components) Object.freeze(component);
  Object.freeze(input.nodes);
  Object.freeze(input.components);
  Object.freeze(input);
  const before = structuredClone(input);
  const first = solution(input);
  compare(solution(input), first);
  expect(input).toEqual(before);
});

test('series and parallel equivalent resistances obey their physical bounds', () => {
  for (const name of ['four resistors in series', 'four resistors in parallel']) {
    const circuit = referenceCases.find((fixture) => fixture.name === name)!.circuit;
    const resistances = circuit.components.flatMap((component) => component.kind === 'resistor' ? [component.resistanceOhm] : []);
    const result = solution(circuit);
    if (name.includes('series')) expect(result.equivalentResistanceOhm).toBeGreaterThan(Math.max(...resistances));
    else expect(result.equivalentResistanceOhm).toBeLessThan(Math.min(...resistances));
  }
});
