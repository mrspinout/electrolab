import { expect, test } from 'vitest';
import { generateTask, seededRandom } from '../../src/generator';
import type { GenerationRequest } from '../../src/generator';
import { entryVariants } from '../../src/generator/generate';
import type { Task, Topology } from '../../src/tasks';

function sequence(seed: number, request: GenerationRequest, count = 100): Task[] {
  const random = seededRandom(seed);
  const tasks: Task[] = [];
  for (let index = 0; index < count; index++) {
    const result = generateTask({ ...request, previousTaskId: tasks.at(-1)?.learner.id }, random);
    if (!result.ok) throw new Error(result.error.message);
    tasks.push(result.task);
  }
  return tasks;
}

test('same seed, filters and call order reproduce the complete task sequence', () => {
  const request = { profile: 'entry' } as const;
  expect(sequence(42, request)).toEqual(sequence(42, request));
  expect(sequence(42, request).map((task) => task.learner.id)).not.toEqual(sequence(43, request).map((task) => task.learner.id));
});

test('the documented API example generates a hidden-resistance basic task', () => {
  const result = generateTask({ profile: 'entry', category: 'basic-calculation', quantity: 'resistance' }, seededRandom(42));
  if (!result.ok || result.task.format !== 'numeric') throw new Error('Expected a numeric task.');
  expect(result.task.learner.id).toBe('entry-v1/basic/b-c/ohm-r');
  expect(result.task.assessment.referenceSI).toBe(3);
  expect(result.task.learner.givens).toEqual([
    { quantity: 'voltage', value: 6, unit: 'V' }, { quantity: 'current', value: 2, unit: 'A' },
  ]);
});

const topologies: readonly (readonly [Topology, number])[] = [
  ['single', 1], ['series', 2], ['series', 3], ['series', 4], ['parallel', 2], ['parallel', 3], ['parallel', 4],
  ['series-parallel', 3], ['parallel-series', 3],
];
test.each(topologies)('100 tasks for %s with %i resistors vary without immediate repeats', (topology, resistorCount) => {
  const tasks = sequence(123, { profile: 'entry', category: 'circuit-calculation', topology, resistorCount });
  expect(new Set(tasks.map((task) => task.learner.id)).size).toBeGreaterThan(1);
  tasks.forEach((task, index) => {
    expect(task.format).toBe('numeric');
    if (task.format !== 'numeric') return;
    expect(task.learner.topology).toBe(topology);
    expect(task.learner.circuit!.components.filter((component) => component.kind === 'resistor')).toHaveLength(resistorCount);
    expect(task.learner.id).not.toBe(tasks[index - 1]?.learner.id);
  });
});

test('quantity and format filters are respected', () => {
  for (const quantity of ['voltage', 'current', 'resistance', 'power'] as const) {
    const tasks = sequence(99, { profile: 'entry', category: 'basic-calculation', quantity, format: 'numeric' }, 20);
    expect(tasks.every((task) => task.format === 'numeric' && task.learner.target.quantity === quantity)).toBe(true);
  }
});

test('an empty candidate set fails without drawing or retrying', () => {
  const result = generateTask({ profile: 'entry', category: 'knowledge', topology: 'series' }, () => { throw new Error('Must not draw.'); });
  expect(result).toMatchObject({ ok: false, error: { code: 'NO_MATCHING_TASK' } });
});

test.each([NaN, Infinity, -0.1, 1])('invalid random value %s is rejected', (value) => {
  expect(generateTask({ profile: 'entry' }, () => value)).toMatchObject({ ok: false, error: { code: 'INVALID_RANDOM_SOURCE' } });
});

test('invalid shuffle randomness is rejected too', () => {
  let count = 0;
  expect(generateTask({ profile: 'entry', category: 'knowledge' }, () => count++ === 0 ? 0 : NaN))
    .toMatchObject({ ok: false, error: { code: 'INVALID_RANDOM_SOURCE' } });
});

test('every choice question can put the correct answer at each position', () => {
  entryVariants.forEach((variant, index) => {
    if (variant.format !== 'choice') return;
    const positions = new Set<number>();
    for (let seed = 0; seed < 64; seed++) {
      const random = seededRandom(seed);
      let first = true;
      const result = generateTask({ profile: 'entry' }, () => {
        if (first) { first = false; return (index + 0.5) / entryVariants.length; }
        return random();
      });
      if (!result.ok || result.task.format !== 'choice') throw new Error('Expected a choice task.');
      const { learner, assessment } = result.task;
      positions.add(learner.options.findIndex((option) => option.id === assessment.correctOptionId));
      expect(assessment.correctOptionId).toBe(variant.entry.correctOptionId);
    }
    expect(positions.size, variant.id).toBe(variant.entry.options.length);
  });
});

test('seeded source produces valid draws and validates its seed', () => {
  const random = seededRandom(-123);
  for (let index = 0; index < 100; index++) {
    const value = random();
    expect(value).toBeGreaterThanOrEqual(0);
    expect(value).toBeLessThan(1);
  }
  expect(() => seededRandom(NaN)).toThrow(RangeError);
});
