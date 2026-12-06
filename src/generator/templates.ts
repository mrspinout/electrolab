import type { Circuit, Resistor } from '../engine';
import type { QuantityRef, Relation, Topology } from '../tasks';

export interface NumberCase {
  readonly id: string;
  readonly topology: Topology;
  readonly voltageV: number;
  readonly resistancesOhm: readonly number[];
}

export const basicCases: readonly NumberCase[] = [
  { id: 'b-a', topology: 'single', voltageV: 12, resistancesOhm: [6] },
  { id: 'b-b', topology: 'single', voltageV: 8, resistancesOhm: [4] },
  { id: 'b-c', topology: 'single', voltageV: 6, resistancesOhm: [3] },
  { id: 'b-d', topology: 'single', voltageV: 12, resistancesOhm: [3] },
];

export const circuitCases: readonly NumberCase[] = [
  ...basicCases,
  { id: 's2-a', topology: 'series', voltageV: 12, resistancesOhm: [2, 4] },
  { id: 's2-b', topology: 'series', voltageV: 8, resistancesOhm: [1, 3] },
  { id: 's3-a', topology: 'series', voltageV: 12, resistancesOhm: [1, 2, 3] },
  { id: 's3-b', topology: 'series', voltageV: 8, resistancesOhm: [2, 2, 4] },
  { id: 's4-a', topology: 'series', voltageV: 12, resistancesOhm: [1, 2, 3, 6] },
  { id: 's4-b', topology: 'series', voltageV: 8, resistancesOhm: [1, 1, 2, 4] },
  { id: 'p2-a', topology: 'parallel', voltageV: 12, resistancesOhm: [3, 6] },
  { id: 'p2-b', topology: 'parallel', voltageV: 8, resistancesOhm: [4, 4] },
  { id: 'p3-a', topology: 'parallel', voltageV: 6, resistancesOhm: [6, 6, 6] },
  { id: 'p3-b', topology: 'parallel', voltageV: 12, resistancesOhm: [12, 12, 12] },
  { id: 'p4-a', topology: 'parallel', voltageV: 8, resistancesOhm: [8, 8, 8, 8] },
  { id: 'p4-b', topology: 'parallel', voltageV: 4, resistancesOhm: [4, 4, 4, 4] },
  { id: 'sp-a', topology: 'series-parallel', voltageV: 12, resistancesOhm: [2, 3, 6] },
  { id: 'sp-b', topology: 'series-parallel', voltageV: 6, resistancesOhm: [1, 2, 2] },
  { id: 'ps-a', topology: 'parallel-series', voltageV: 12, resistancesOhm: [6, 2, 4] },
  { id: 'ps-b', topology: 'parallel-series', voltageV: 8, resistancesOhm: [4, 1, 3] },
];

export function makeCircuit(data: NumberCase): Circuit {
  const resistors: Resistor[] = data.resistancesOhm.map((resistanceOhm, index, values) => {
    let from = 'p';
    let to = '0';
    if (data.topology === 'series') {
      from = index === 0 ? 'p' : `n${index}`;
      to = index === values.length - 1 ? '0' : `n${index + 1}`;
    } else if (data.topology === 'series-parallel') {
      from = index === 0 ? 'p' : 'n1';
      to = index === 0 ? 'n1' : '0';
    } else if (data.topology === 'parallel-series') {
      from = index === 2 ? 'n1' : 'p';
      to = index === 1 ? 'n1' : '0';
    }
    return { id: `R${index + 1}`, kind: 'resistor', fromNodeId: from, toNodeId: to, resistanceOhm };
  });
  return {
    nodes: [...new Set(['0', 'p', ...resistors.flatMap((r) => [r.fromNodeId, r.toNodeId])])],
    components: [
      { id: 'V1', kind: 'voltageSource', positiveNodeId: 'p', negativeNodeId: '0', voltageV: data.voltageV },
      ...resistors,
    ],
  };
}

export interface CalculationPlan {
  readonly id: string;
  readonly target: QuantityRef;
  readonly relation: Relation;
  readonly inputs: readonly QuantityRef[];
}

export const basicPlans: readonly CalculationPlan[] = [
  { id: 'ohm-u', target: { quantity: 'voltage' }, relation: 'ohms-law-voltage', inputs: [{ quantity: 'resistance' }, { quantity: 'current' }] },
  { id: 'ohm-i', target: { quantity: 'current' }, relation: 'ohms-law-current', inputs: [{ quantity: 'voltage' }, { quantity: 'resistance' }] },
  { id: 'ohm-r', target: { quantity: 'resistance' }, relation: 'ohms-law-resistance', inputs: [{ quantity: 'voltage' }, { quantity: 'current' }] },
  { id: 'power-p', target: { quantity: 'power' }, relation: 'power', inputs: [{ quantity: 'voltage' }, { quantity: 'current' }] },
  { id: 'power-u', target: { quantity: 'voltage' }, relation: 'power-voltage', inputs: [{ quantity: 'power' }, { quantity: 'current' }] },
  { id: 'power-i', target: { quantity: 'current' }, relation: 'power-current', inputs: [{ quantity: 'power' }, { quantity: 'voltage' }] },
];

export function circuitPlans(data: NumberCase): readonly CalculationPlan[] {
  if (data.topology === 'single') return basicPlans.filter((plan) => plan.id === 'ohm-i' || plan.id === 'power-p');
  const resistanceInputs = data.resistancesOhm.map((_, index) => ({ quantity: 'resistance' as const, componentId: `R${index + 1}` }));
  const plans: CalculationPlan[] = [
    { id: 'total-i', target: { quantity: 'current' }, relation: 'ohms-law-current', inputs: [{ quantity: 'voltage' }, { quantity: 'resistance' }] },
    { id: 'total-p', target: { quantity: 'power' }, relation: 'power', inputs: [{ quantity: 'voltage' }, { quantity: 'current' }] },
    {
      id: 'total-r', target: { quantity: 'resistance' },
      relation: data.topology === 'series' ? 'series-resistance' : data.topology === 'parallel'
        ? data.resistancesOhm.length === 2 ? 'parallel-resistance' : 'equal-parallel-resistance'
        : 'ohms-law-resistance',
      inputs: data.topology === 'series' || data.topology === 'parallel' ? resistanceInputs : [{ quantity: 'voltage' }, { quantity: 'current' }],
    },
  ];
  for (const [index] of data.resistancesOhm.entries()) {
    const componentId = `R${index + 1}`;
    const ref = (quantity: QuantityRef['quantity']): QuantityRef => ({ quantity, componentId });
    // Across-source voltages are already visible and must never be asked again.
    if (data.topology !== 'parallel' && !(data.topology === 'parallel-series' && index === 0)) {
      plans.push({ id: `u-${componentId}`, target: ref('voltage'), relation: 'ohms-law-voltage', inputs: [ref('resistance'), ref('current')] });
    }
    plans.push(
      { id: `i-${componentId}`, target: ref('current'), relation: 'ohms-law-current', inputs: [ref('voltage'), ref('resistance')] },
      { id: `p-${componentId}`, target: ref('power'), relation: 'power', inputs: [ref('voltage'), ref('current')] },
    );
  }
  return plans;
}
