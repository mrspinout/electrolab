import { expect, test } from 'vitest';
import { analyzeCircuit } from '../../src/engine';
import { getTaskView, sameQuantity } from '../../src/tasks';
import type { Measurement, NumericTask, Quantity, TaskView } from '../../src/tasks';
import { circuitCases, makeCircuit } from '../../src/generator/templates';
import { entryVariants } from '../../src/generator/generate';
import { assessAnswer, getSolution } from '../../src/assessment';
import { close } from '../engine/assertions';
import { allTasks } from './helpers';

function visible(input: Measurement, view: Extract<TaskView, { format: 'numeric' }>): boolean {
  if (view.givens.some((given) => sameQuantity(input, given) && given.value === input.value)) return true;
  if (!view.circuit) return false;
  return view.circuit.components.some((component) => component.kind === 'voltageSource'
    ? input.quantity === 'voltage' && !input.componentId && component.voltageV === input.value
    : input.quantity === 'resistance' && input.componentId === component.id && component.resistanceOhm === input.value);
}

function calculateStep(task: NumericTask): number {
  const { relation, inputs } = task.assessment.solution[0];
  const [a, b] = inputs.map((input) => input.value);
  switch (relation) {
    case 'ohms-law-voltage': case 'power': return a * b;
    case 'ohms-law-current': case 'ohms-law-resistance': case 'power-voltage': case 'power-current': return a / b;
    case 'series-resistance': return inputs.reduce((sum, input) => sum + input.value, 0);
    case 'parallel-resistance':
      // The prescribed two-resistor formula has only integer/half intermediates.
      expect(a * b).toBeLessThanOrEqual(100);
      expect(Number.isInteger(a * b * 2)).toBe(true);
      expect(Number.isInteger((a + b) * 2)).toBe(true);
      return a * b / (a + b);
    case 'equal-parallel-resistance':
      expect(inputs.every((input) => input.value === a)).toBe(true);
      return a / inputs.length;
    case 'series-current': case 'parallel-voltage': return a;
    case 'voltage-difference': return a - b;
  }
}

test('inventory has unique semantic IDs and all planned categories', () => {
  expect(new Set(allTasks.map((task) => task.learner.id)).size).toBe(allTasks.length);
  expect(allTasks.map((task) => task.learner.id)).toEqual(entryVariants.map((variant) => variant.id));
  expect(new Set(allTasks.map((task) => task.learner.category))).toEqual(new Set(['knowledge', 'basic-calculation', 'circuit-calculation']));
  expect(allTasks.filter((task) => task.learner.category === 'knowledge')).toHaveLength(24);
  expect(allTasks.filter((task) => task.learner.category === 'basic-calculation')).toHaveLength(24);
  expect(allTasks.filter((task) => task.learner.category === 'circuit-calculation')).toHaveLength(180);
});

test.each(allTasks)('entry task is coherent and reveals no reference: $learner.id', (task) => {
  const view = getTaskView(task);
  expect(view).not.toHaveProperty('assessment');
  expect(view).not.toHaveProperty('referenceSI');
  expect(view).not.toHaveProperty('solution');
  expect(view).not.toHaveProperty('provenance');
  expect(view.prompt).not.toMatch(/(?:^|\s)\d+(?:[.,]\d+)?(?:\s|$)|=/); // Component labels such as R1 are allowed.
  if (task.format !== 'numeric' || view.format !== 'numeric') return;
  expect(view.givens.some((given) => sameQuantity(given, view.target))).toBe(false);
  expect(task.assessment.solution).toHaveLength(1);
  const step = task.assessment.solution[0];
  expect(step.inputs.every((input) => visible(input, view))).toBe(true);
  for (const fact of [...view.givens, ...step.inputs, step.output]) {
    expect(fact.value).toBeGreaterThan(0);
    expect(fact.value).toBeLessThanOrEqual(100);
    expect(Number.isInteger(fact.value * 2)).toBe(true);
    expect(fact.unit).toBe(({ voltage: 'V', current: 'A', resistance: 'Ω', power: 'W' } as const)[fact.quantity]);
  }
  close(calculateStep(task), task.assessment.referenceSI);
  close(step.output.value, task.assessment.referenceSI);

  const { circuit, target } = task.assessment.provenance;
  const engine = analyzeCircuit(circuit);
  expect(engine.ok).toBe(true);
  if (!engine.ok) throw new Error(engine.error.message);
  const actual = engine.value;
  const point = target.componentId ? actual.components[target.componentId] : undefined;
  const reference = point ? target.quantity === 'voltage' ? point.voltageV : target.quantity === 'current' ? point.currentA : point.powerW
    : target.quantity === 'voltage' ? actual.components.V1.voltageV : target.quantity === 'current' ? actual.totalCurrentA
      : target.quantity === 'resistance' ? actual.equivalentResistanceOhm : actual.totalPowerW;
  expect(task.assessment.referenceSI).toBe(reference);
  if (view.category === 'basic-calculation') {
    expect(view).not.toHaveProperty('circuit');
    expect(view.givens).toHaveLength(2);
  } else {
    expect(view.circuit).toEqual(circuit);
    const resistors = circuit.components.filter((component) => component.kind === 'resistor');
    // A parameter or an across-source voltage would be a trivial visible target.
    expect(target.quantity === 'voltage' && !target.componentId).toBe(false);
    expect(target.quantity === 'resistance' && !!target.componentId).toBe(false);
    if (target.quantity === 'resistance') expect(resistors.length).toBeGreaterThan(1);
    if (target.quantity === 'voltage' && target.componentId) {
      const resistor = resistors.find((component) => component.id === target.componentId)!;
      expect(new Set([resistor.fromNodeId, resistor.toNodeId])).not.toEqual(new Set(['p', '0']));
    }
  }
});

test('covers all basic formula rearrangements and circuit total/part targets', () => {
  const numeric = allTasks.filter((task): task is NumericTask => task.format === 'numeric');
  expect(new Set(numeric.filter((task) => task.learner.category === 'basic-calculation').map((task) => task.assessment.solution[0].relation)))
    .toEqual(new Set(['ohms-law-voltage', 'ohms-law-current', 'ohms-law-resistance', 'power', 'power-voltage', 'power-current']));
  for (const data of circuitCases) {
    const tasks = numeric.filter((task) => task.learner.category === 'circuit-calculation' && task.learner.id.includes(`/${data.id}/`));
    const totals = new Set(tasks.filter((task) => !task.learner.target.componentId).map((task) => task.learner.target.quantity));
    expect(totals).toEqual(new Set(data.topology === 'single' ? ['current', 'power'] : ['resistance', 'current', 'power']));
    if (data.topology === 'single') continue;
    data.resistancesOhm.forEach((_, index) => {
      const targets = new Set(tasks.filter((task) => task.learner.target.componentId === `R${index + 1}`).map((task) => task.learner.target.quantity));
      const voltageVisible = data.topology === 'parallel' || (data.topology === 'parallel-series' && index === 0);
      expect(targets).toEqual(new Set<Quantity>(voltageVisible ? ['current', 'power'] : ['voltage', 'current', 'power']));
    });
  }
});

// Hand-derived totals for all number sets, independent of the generator's lookup.
const totals: Readonly<Record<string, readonly [number, number, number]>> = {
  'b-a': [6, 2, 24], 'b-b': [4, 2, 16], 'b-c': [3, 2, 12], 'b-d': [3, 4, 48],
  's2-a': [6, 2, 24], 's2-b': [4, 2, 16], 's3-a': [6, 2, 24], 's3-b': [8, 1, 8],
  's4-a': [12, 1, 12], 's4-b': [8, 1, 8], 'p2-a': [2, 6, 72], 'p2-b': [2, 4, 32],
  'p3-a': [2, 3, 18], 'p3-b': [4, 3, 36], 'p4-a': [2, 4, 32], 'p4-b': [1, 4, 16],
  'sp-a': [4, 3, 36], 'sp-b': [2, 3, 18], 'ps-a': [3, 4, 48], 'ps-b': [2, 4, 32],
};

test.each(circuitCases)('all displayed and physical values in $id are simple', (data) => {
  const analyzed = analyzeCircuit(makeCircuit(data));
  if (!analyzed.ok) throw new Error(analyzed.error.message);
  const [r, i, p] = totals[data.id];
  close(analyzed.value.equivalentResistanceOhm, r);
  close(analyzed.value.totalCurrentA, i);
  close(analyzed.value.totalPowerW, p);
  for (const point of Object.values(analyzed.value.components)) {
    for (const value of [point.voltageV, point.currentA, point.powerW]) {
      expect(Math.abs(value)).toBeLessThanOrEqual(100);
      close(value * 2, Math.round(value * 2));
    }
  }
});

test('the general model permits genuine multi-step calculations with no supplied helper', () => {
  const original = allTasks.find((task): task is NumericTask => task.format === 'numeric' && task.learner.id.endsWith('s2-a/total-i'))!;
  const originalStep = original.assessment.solution[0];
  const task: NumericTask = {
    ...original, learner: { ...original.learner, givens: [] },
    assessment: { ...original.assessment, solution: [
      { relation: 'series-resistance', inputs: [
        { quantity: 'resistance', componentId: 'R1', value: 2, unit: 'Ω' },
        { quantity: 'resistance', componentId: 'R2', value: 4, unit: 'Ω' },
      ], output: { quantity: 'resistance', value: 6, unit: 'Ω' } },
      originalStep,
    ] },
  };
  expect(task.learner.givens).toHaveLength(0);
  expect(task.assessment.solution).toHaveLength(2);
  expect(task.assessment.referenceSI).toBe(2);
  expect(getSolution(task)).toEqual({ format: 'numeric', steps: task.assessment.solution });
  expect(assessAnswer(task, { format: 'numeric', text: '2' }).status).toBe('correct');
});
