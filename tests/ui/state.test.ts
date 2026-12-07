import { expect, test } from 'vitest';
import { seededRandom } from '../../src/generator';
import { changeAnswer, checkAnswer, chooseCategory, chooseTopology, chooseProfile, initialState, nextTask, toggleSolution, topologyChoices } from '../../src/ui/state';
import type { PracticeState } from '../../src/ui/state';
import { renderCircuitSvg } from '../../src/renderer';

function answered(state: PracticeState): PracticeState {
  if (!state.task) throw new Error('Expected a task.');
  return changeAnswer(state, state.task.format === 'choice'
    ? { format: 'choice', optionId: state.task.assessment.correctOptionId }
    : { format: 'numeric', text: state.task.assessment.referenceSI.toString() });
}

test('choice flow supports invalid, wrong, correct, retry and explicit solution requests', () => {
  let state = nextTask(initialState(), seededRandom(42));
  expect(state.task?.format).toBe('choice');
  expect(checkAnswer(state).feedback?.status).toBe('invalid');
  if (state.task?.format !== 'choice') throw new Error('Expected a choice task.');
  const correctOptionId = state.task.assessment.correctOptionId;
  const wrong = state.task.learner.options.find((option) => option.id !== correctOptionId)!;
  state = checkAnswer(changeAnswer(state, { format: 'choice', optionId: wrong.id }));
  expect(state.feedback?.status).toBe('incorrect');
  expect(state.solutionVisible).toBe(false);
  state = answered(state);
  expect(state.feedback).toBeNull();
  expect(checkAnswer(state).feedback?.status).toBe('correct');
  expect(toggleSolution(state).solutionVisible).toBe(true);
  expect(toggleSolution(toggleSolution(state)).solutionVisible).toBe(false);
});

test('numeric flow uses the existing assessor and preserves solution visibility during retries', () => {
  let state = chooseCategory(initialState(), 'basic-calculation', seededRandom(9));
  expect(state.answer).toEqual({ format: 'numeric', text: '' });
  expect(checkAnswer(state).feedback?.status).toBe('invalid');
  state = checkAnswer(changeAnswer(state, { format: 'numeric', text: '-1' }));
  expect(state.feedback?.status).toBe('incorrect');
  state = toggleSolution(state);
  state = answered(state);
  expect(state.feedback).toBeNull();
  expect(state.solutionVisible).toBe(true);
  expect(checkAnswer(state).feedback?.status).toBe('correct');
});

test('new task and category/topology changes clear all previous answer state', () => {
  const random = seededRandom(123);
  const dirty = toggleSolution(checkAnswer(answered(nextTask(initialState(), random))));
  for (const state of [nextTask(dirty, random), chooseCategory(dirty, 'basic-calculation', random), chooseTopology({ ...dirty, category: 'circuit-calculation' }, 'series-4', random)]) {
    expect(state.feedback).toBeNull(); expect(state.solutionVisible).toBe(false); expect(state.error).toBeNull();
    expect(state.answer).toEqual(state.task?.format === 'numeric' ? { format: 'numeric', text: '' } : { format: 'choice', optionId: null });
    expect(state.task?.learner.id).not.toBe(dirty.task?.learner.id);
  }
});

test.each(topologyChoices)('selection $id integrates generator and renderer', (choice) => {
  const state = chooseTopology({ ...initialState(), category: 'circuit-calculation' }, choice.id, seededRandom(12));
  expect(state.error).toBeNull();
  if (state.task?.format !== 'numeric' || !state.task.learner.circuit) throw new Error('Expected a circuit task.');
  expect(state.task.learner.topology).toBe(choice.topology);
  expect(state.task.learner.circuit.components.length).toBe(choice.resistorCount + 1);
  expect(renderCircuitSvg(state.task.learner.circuit).ok).toBe(true);
});

test.each(topologyChoices)('analysis selection $id resets state and integrates all modules', (choice) => {
  const random = seededRandom(12);
  const dirty = toggleSolution(checkAnswer(answered(chooseTopology({ ...initialState(), category: 'circuit-calculation' }, choice.id, random))));
  const state = chooseProfile(dirty, 'analysis', random);
  expect(state.profile).toBe('analysis'); expect(state.topology).toBe(choice.id);
  expect(state.feedback).toBeNull(); expect(state.solutionVisible).toBe(false);
  expect(state.answer).toEqual({ format: 'numeric', text: '' });
  if (state.task?.format !== 'numeric' || !state.task.learner.circuit) throw new Error('Expected circuit.');
  expect(state.task.learner.givens).toEqual([]);
  expect(state.task.learner.profile).toBe('analysis');
  expect(renderCircuitSvg(state.task.learner.circuit).ok).toBe(true);
  expect(checkAnswer(answered(state)).feedback?.status).toBe('correct');
  const basic = chooseCategory(state, 'basic-calculation', random);
  expect(basic.task?.learner.category).toBe('basic-calculation');
  expect(chooseCategory(basic, 'circuit-calculation', random).profile).toBe('analysis');
});

test('random selection can reach every topology/count combination', () => {
  const seen = new Set<string>();
  const random = seededRandom(987);
  let state: PracticeState = { ...initialState(), category: 'circuit-calculation' };
  for (let index = 0; index < 200; index++) {
    const previousId = state.task?.learner.id;
    state = nextTask(state, random);
    if (state.task?.format !== 'numeric' || !state.task.learner.circuit) throw new Error('Expected a circuit task.');
    seen.add(`${state.task.learner.topology}-${state.task.learner.circuit.components.length - 1}`);
    expect(state.task.learner.id).not.toBe(previousId);
  }
  expect(seen).toEqual(new Set(topologyChoices.map((choice) => `${choice.topology}-${choice.resistorCount}`)));
});

test('generation failures clear obsolete state and can recover with another task', () => {
  const dirty = toggleSolution(answered(nextTask(initialState(), seededRandom(1))));
  for (const category of ['knowledge', 'circuit-calculation'] as const) {
    const state = nextTask({ ...dirty, category }, () => NaN);
    expect(state.task).toBeNull(); expect(state.answer).toBeNull(); expect(state.feedback).toBeNull(); expect(state.solutionVisible).toBe(false);
    expect(state.error).toContain('erneut');
    expect(nextTask(state, seededRandom(2)).error).toBeNull();
  }
  expect(checkAnswer(initialState())).toEqual(initialState());
  expect(toggleSolution(initialState())).toEqual(initialState());
});
