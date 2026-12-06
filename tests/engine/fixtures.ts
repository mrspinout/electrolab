import type { Circuit, CircuitSolution, ComponentResult, Resistor, VoltageSource } from '../../src/engine';

export type ResistorData = readonly [id: string, from: string, to: string, resistance: number];

export function makeCircuit(edges: readonly ResistorData[], voltageV = 12, positiveNodeId = 'p'): Circuit {
  const source: VoltageSource = {
    id: 'V1', kind: 'voltageSource', positiveNodeId, negativeNodeId: '0', voltageV,
  };
  const resistors: Resistor[] = edges.map(([id, fromNodeId, toNodeId, resistanceOhm]) => ({
    id, kind: 'resistor', fromNodeId, toNodeId, resistanceOhm,
  }));
  return {
    nodes: [...new Set(['0', positiveNodeId, ...edges.flatMap(([, from, to]) => [from, to])])],
    components: [source, ...resistors],
  };
}

export interface ReferenceCase {
  readonly name: string;
  readonly circuit: Circuit;
  readonly expected: CircuitSolution;
}

function reference(
  name: string, edges: readonly ResistorData[], voltageV: number,
  resistance: number, current: number, power: number,
  nodes: Readonly<Record<string, number>>,
  /** Hand-derived U, I, P; never calculated with the implementation under test. */
  values: Readonly<Record<string, readonly [number, number, number]>>,
): ReferenceCase {
  const components: Record<string, ComponentResult> = {
    V1: { voltageV, currentA: -current, powerW: -power },
  };
  for (const [id, [voltageV, currentA, powerW]] of Object.entries(values)) {
    components[id] = { voltageV, currentA, powerW };
  }
  return {
    name, circuit: makeCircuit(edges, voltageV),
    expected: {
      referenceNodeId: '0', equivalentResistanceOhm: resistance,
      totalCurrentA: current, totalPowerW: power,
      nodeVoltagesV: { '0': 0, p: voltageV, ...nodes }, components,
    },
  };
}

export const referenceCases: readonly ReferenceCase[] = [
  reference('single resistor from specification', [['R1', 'p', '0', 120]], 12, 120, 0.1, 1.2,
    {}, { R1: [12, 0.1, 1.2] }),
  reference('series from specification', [['R1', 'p', 'm', 120], ['R2', 'm', '0', 240]],
    24, 360, 1 / 15, 1.6, { m: 16 }, { R1: [8, 1 / 15, 8 / 15], R2: [16, 1 / 15, 16 / 15] }),
  reference('parallel from specification', [['R1', 'p', '0', 120], ['R2', 'p', '0', 240]],
    24, 80, 0.3, 7.2, {}, { R1: [24, 0.2, 4.8], R2: [24, 0.1, 2.4] }),
  reference('four resistors in series', [
    ['R1', 'p', 'a', 1], ['R2', 'a', 'b', 2], ['R3', 'b', 'c', 3], ['R4', 'c', '0', 6],
  ], 12, 12, 1, 12, { a: 11, b: 9, c: 6 }, {
    R1: [1, 1, 1], R2: [2, 1, 2], R3: [3, 1, 3], R4: [6, 1, 6],
  }),
  reference('four resistors in parallel', [
    ['R1', 'p', '0', 3], ['R2', 'p', '0', 4], ['R3', 'p', '0', 6], ['R4', 'p', '0', 12],
  ], 12, 1.2, 10, 120, {}, {
    R1: [12, 4, 48], R2: [12, 3, 36], R3: [12, 2, 24], R4: [12, 1, 12],
  }),
  reference('series with parallel pair', [
    ['R1', 'p', 'a', 2], ['R2', 'a', '0', 3], ['R3', 'a', '0', 6],
  ], 12, 4, 3, 36, { a: 6 }, { R1: [6, 3, 18], R2: [6, 2, 12], R3: [6, 1, 6] }),
  reference('parallel with series pair', [
    ['R1', 'p', '0', 6], ['R2', 'p', 'a', 2], ['R3', 'a', '0', 4],
  ], 12, 3, 4, 48, { a: 8 }, { R1: [12, 2, 24], R2: [4, 2, 8], R3: [8, 2, 16] }),
  // (2 + (6 || (2 + 4))) || (3 + (6 || 6)): branch resistances 5 and 6 ohms.
  reference('nested network with two mixed branches', [
    ['R1', 'p', 'a', 2], ['R2', 'a', '0', 6], ['R3', 'a', 'b', 2], ['R4', 'b', '0', 4],
    ['R5', 'p', 'c', 3], ['R6', 'c', '0', 6], ['R7', 'c', '0', 6],
  ], 30, 30 / 11, 11, 330, { a: 18, b: 12, c: 15 }, {
    R1: [12, 6, 72], R2: [18, 3, 54], R3: [6, 3, 18], R4: [12, 3, 36],
    R5: [15, 5, 75], R6: [15, 2.5, 37.5], R7: [15, 2.5, 37.5],
  }),
  // 1 + (2 || (1 + (2 || (1 + 1)))) = 2 ohms.
  reference('alternating nesting through five groups', [
    ['R1', 'p', 'a', 1], ['R2', 'a', '0', 2], ['R3', 'a', 'b', 1],
    ['R4', 'b', '0', 2], ['R5', 'b', 'c', 1], ['R6', 'c', '0', 1],
  ], 8, 2, 4, 32, { a: 4, b: 2, c: 1 }, {
    R1: [4, 4, 16], R2: [4, 2, 8], R3: [2, 2, 4],
    R4: [2, 1, 2], R5: [1, 1, 1], R6: [1, 1, 1],
  }),
  reference('non-integer parameters and unrounded results', [['R1', 'p', '0', 0.4]],
    2.5, 0.4, 6.25, 15.625, {}, { R1: [2.5, 6.25, 15.625] }),
  reference('non-trivial rational mixed network', [
    ['R1', 'p', 'a', 3], ['R2', 'a', '0', 7], ['R3', 'a', '0', 11],
  ], 17, 131 / 18, 306 / 131, 5202 / 131, { a: 1309 / 131 }, {
    R1: [918 / 131, 306 / 131, 280908 / 17161],
    R2: [1309 / 131, 187 / 131, 244783 / 17161],
    R3: [1309 / 131, 119 / 131, 155771 / 17161],
  }),
];
