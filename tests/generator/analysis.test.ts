import { expect, test } from 'vitest';
import { analyzeCircuit } from '../../src/engine';
import { generateTask, seededRandom } from '../../src/generator';
import { analysisVariants, entryVariants } from '../../src/generator/generate';
import { assessAnswer, getSolution } from '../../src/assessment';
import { getTaskView, sameQuantity } from '../../src/tasks';
import type { Measurement, NumericTask, QuantityRef, SolutionStep } from '../../src/tasks';
import { notationMarkup, presentSolution } from '../../src/ui/format';
import { close } from '../engine/assertions';

export const analysisTasks: readonly NumericTask[] = analysisVariants.map((_, index) => {
  const result = generateTask({ profile: 'analysis' }, () => (index + 0.5) / analysisVariants.length);
  if (!result.ok || result.task.format !== 'numeric') throw new Error('Expected an analysis task.');
  return result.task;
});

function evaluate(step: SolutionStep): number {
  const [a, b] = step.inputs.map((input) => input.value);
  switch (step.relation) {
    case 'series-current': case 'parallel-voltage': return a;
    case 'voltage-difference': return a - b;
    case 'ohms-law-voltage': case 'power': return a * b;
    case 'ohms-law-current': case 'ohms-law-resistance': case 'power-current': case 'power-voltage': return a / b;
    case 'series-resistance': return step.inputs.reduce((sum, input) => sum + input.value, 0);
    case 'equal-parallel-resistance':
      expect(step.inputs.every((input) => input.value === a)).toBe(true);
      return a / step.inputs.length;
    case 'parallel-resistance':
      // Check the actual arithmetic too, not just the final equivalent resistance.
      for (const value of [a * b, a + b]) { expect(value).toBeLessThanOrEqual(100); expect(Number.isInteger(value * 2)).toBe(true); }
      return a * b / (a + b);
  }
}

test('analysis reuses all 180 circuit targets and excludes other categories', () => {
  expect(analysisTasks).toHaveLength(180);
  expect(analysisTasks.map((task) => task.learner.id.replace('analysis-v1', 'entry-v1')))
    .toEqual(entryVariants.filter((variant) => variant.category === 'circuit-calculation').map((variant) => variant.id));
  for (const category of ['knowledge', 'basic-calculation'] as const) {
    expect(generateTask({ profile: 'analysis', category }, () => { throw new Error('Must not draw'); }))
      .toMatchObject({ ok: false, error: { code: 'NO_MATCHING_TASK' } });
  }
});

test.each(analysisTasks)('no hidden dependencies, leaked helpers or awkward arithmetic: $learner.id', (task) => {
  const view = getTaskView(task);
  if (view.format !== 'numeric' || !view.circuit) throw new Error('Expected visible model parameters.');
  expect(view.profile).toBe('analysis');
  expect(view.givens).toEqual([]);
  for (const field of ['assessment', 'referenceSI', 'solution', 'provenance']) expect(view).not.toHaveProperty(field);
  const known: Measurement[] = view.circuit.components.map((component) => component.kind === 'resistor'
    ? { quantity: 'resistance', componentId: component.id, value: component.resistanceOhm, unit: 'Ω' }
    : { quantity: 'voltage', value: component.voltageV, unit: 'V' });
  expect(known.some((ref) => sameQuantity(ref, view.target))).toBe(false);
  const engine = analyzeCircuit(view.circuit);
  if (!engine.ok) throw new Error(engine.error.message);
  const steps = getSolution(task);
  if (steps.format !== 'numeric') throw new Error('Expected steps.');
  for (const step of steps.steps) {
    expect(known.some((ref) => sameQuantity(ref, step.output)), 'No duplicate or circular dependency').toBe(false);
    for (const input of step.inputs) {
      const givenOrDerived = known.find((ref) => sameQuantity(ref, input));
      expect(givenOrDerived, 'Every operand is visible or previously derived').toBeDefined();
      close(input.value, givenOrDerived!.value);
    }
    for (const fact of [...step.inputs, step.output]) {
      expect(fact.value).toBeGreaterThan(0); expect(fact.value).toBeLessThanOrEqual(100);
      expect(Number.isInteger(fact.value * 2)).toBe(true);
      expect(fact.unit).toBe(({ resistance: 'Ω', voltage: 'V', current: 'A', power: 'W' } as const)[fact.quantity]);
    }
    close(evaluate(step), step.output.value);
    if (!step.output.groupIds) {
      const ref = step.output;
      const physical = ref.componentId ? engine.value.components[ref.componentId] : undefined;
      const expected = physical ? ref.quantity === 'voltage' ? physical.voltageV : ref.quantity === 'current' ? physical.currentA : physical.powerW
        : ref.quantity === 'resistance' ? engine.value.equivalentResistanceOhm : ref.quantity === 'current' ? engine.value.totalCurrentA : engine.value.totalPowerW;
      close(step.output.value, expected);
    }
    known.push(step.output);
  }
  expect(sameQuantity(steps.steps.at(-1)!.output, view.target)).toBe(true);
  close(steps.steps.at(-1)!.output.value, task.assessment.referenceSI);
  expect(assessAnswer(task, { format: 'numeric', text: String(task.assessment.referenceSI).replace('.', ',') }).status).toBe('correct');
  expect(assessAnswer(task, { format: 'numeric', text: '-1' }).status).toBe('incorrect');
  expect(assessAnswer(task, { format: 'numeric', text: '3 A' }).status).toBe('invalid');
  for (const displayed of presentSolution(steps, view.category)) {
    expect(displayed.rule + displayed.substitution + displayed.result).not.toMatch(/undefined|NaN|[UIP]\(R\d/);
    expect(notationMarkup(displayed.result)).not.toMatch(/_[\d]|_ges/);
  }
});

function find(suffix: string): NumericTask { return analysisTasks.find((task) => task.learner.id.endsWith(suffix))!; }
function resultList(task: NumericTask): readonly (readonly [QuantityRef, number])[] {
  return task.assessment.solution.map((step) => {
    const { value, unit: _, ...ref } = step.output;
    return [ref, value] as const;
  });
}

test('hand-derived full series/parallel-group path to P3 includes voltage division and branch current', () => {
  expect(resultList(find('sp-a/p-R3'))).toEqual([
    [{ quantity: 'resistance', groupIds: ['R2', 'R3'] }, 2],
    [{ quantity: 'resistance' }, 4], [{ quantity: 'current' }, 3],
    [{ quantity: 'current', componentId: 'R1' }, 3], [{ quantity: 'voltage', componentId: 'R1' }, 6],
    [{ quantity: 'voltage', groupIds: ['R2', 'R3'] }, 6],
    [{ quantity: 'voltage', componentId: 'R3' }, 6], [{ quantity: 'current', componentId: 'R3' }, 1],
    [{ quantity: 'power', componentId: 'R3' }, 6],
  ]);
});

test('hand-derived full parallel/series-group path to P3 uses the group current', () => {
  expect(resultList(find('ps-a/p-R3'))).toEqual([
    [{ quantity: 'voltage', groupIds: ['R2', 'R3'] }, 12],
    [{ quantity: 'resistance', groupIds: ['R2', 'R3'] }, 6],
    [{ quantity: 'current', groupIds: ['R2', 'R3'] }, 2],
    [{ quantity: 'current', componentId: 'R3' }, 2], [{ quantity: 'voltage', componentId: 'R3' }, 8],
    [{ quantity: 'power', componentId: 'R3' }, 16],
  ]);
});

test('analysis sequences are reproducible and avoid immediate repeated contents', () => {
  const sequence = (): string[] => {
    const random = seededRandom(37), ids: string[] = [];
    for (let i = 0; i < 200; i++) {
      const result = generateTask({ profile: 'analysis', previousTaskId: ids.at(-1) }, random);
      if (!result.ok) throw new Error(result.error.message);
      expect(result.task.learner.id).not.toBe(ids.at(-1)); ids.push(result.task.learner.id);
    }
    return ids;
  };
  expect(sequence()).toEqual(sequence());
});
