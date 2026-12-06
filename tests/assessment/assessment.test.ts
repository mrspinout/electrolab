import { expect, test } from 'vitest';
import { assessAnswer, getSolution, parseNumericInput } from '../../src/assessment';
import type { NumericTask } from '../../src/tasks';
import { allTasks } from '../generator/helpers';

test.each([
  ['2', 2], [' 2 ', 2], ['2.5', 2.5], ['2,5', 2.5], ['+2', 2], ['-2', -2],
  ['.5', 0.5], [',5', 0.5], ['-0', -0], ['0', 0], ['1,000', 1],
] as const)('parses decimal input %s', (text, value) => {
  expect(parseNumericInput(text)).toEqual({ ok: true, value });
});

test.each(['', ' ', '\t\n'])('empty input %j is invalid', (text) => {
  expect(parseNumericInput(text)).toEqual({ ok: false, code: 'EMPTY_INPUT' });
});

test.each(['1e3', 'NaN', 'Infinity', '2 Ω', '2 A', '1+1', '1/2', '2abc', '1 000', "1'000", '1.000,00', '1,000.00', '2.', '2,', '--2', '0x10'])('rejects malformed input %s completely', (text) => {
  expect(parseNumericInput(text)).toEqual({ ok: false, code: 'INVALID_NUMBER' });
});

test('rejects non-finite decimal input', () => {
  expect(parseNumericInput('9'.repeat(400))).toEqual({ ok: false, code: 'NON_FINITE_NUMBER' });
});

test.each(allTasks)('grades the expected answer and keeps explanations on request: $learner.id', (task) => {
  if (task.format === 'choice') {
    expect(assessAnswer(task, { format: 'choice', optionId: task.assessment.correctOptionId })).toEqual({ status: 'correct', code: 'MATCH' });
    const wrong = task.learner.options.find((option) => option.id !== task.assessment.correctOptionId)!;
    expect(assessAnswer(task, { format: 'choice', optionId: wrong.id })).toEqual({ status: 'incorrect', code: 'OPTION_MISMATCH' });
    expect(getSolution(task)).toEqual({ format: 'choice', explanation: task.assessment.explanation });
  } else {
    const answer = task.assessment.solution[0].output.value.toString();
    expect(assessAnswer(task, { format: 'numeric', text: answer })).toEqual({ status: 'correct', code: 'MATCH' });
    expect(assessAnswer(task, { format: 'numeric', text: answer.replace('.', ',') })).toEqual({ status: 'correct', code: 'MATCH' });
    expect(assessAnswer(task, { format: 'numeric', text: '-1' })).toEqual({ status: 'incorrect', code: 'VALUE_MISMATCH' });
    expect(getSolution(task)).toEqual({ format: 'numeric', steps: task.assessment.solution });
  }
});

const numeric = allTasks.find((task): task is NumericTask => task.format === 'numeric')!;
const choice = allTasks.find((task) => task.format === 'choice')!;

test('distinguishes wrong format, missing choice and unknown choice from a wrong answer', () => {
  expect(assessAnswer(numeric, { format: 'choice', optionId: 'x' })).toEqual({ status: 'invalid', code: 'FORMAT_MISMATCH' });
  expect(assessAnswer(choice, { format: 'numeric', text: '2' })).toEqual({ status: 'invalid', code: 'FORMAT_MISMATCH' });
  expect(assessAnswer(choice, { format: 'choice', optionId: null })).toEqual({ status: 'invalid', code: 'EMPTY_INPUT' });
  expect(assessAnswer(choice, { format: 'choice', optionId: 'unknown' })).toEqual({ status: 'invalid', code: 'UNKNOWN_OPTION' });
  expect(assessAnswer(numeric, { format: 'numeric', text: '' })).toEqual({ status: 'invalid', code: 'EMPTY_INPUT' });
  expect(assessAnswer(numeric, { format: 'numeric', text: '2 V' })).toEqual({ status: 'invalid', code: 'INVALID_NUMBER' });
});

test('absolute tolerance includes both boundaries but excludes values just outside', () => {
  const reference = numeric.assessment.referenceSI;
  for (const sign of [-1, 1]) {
    for (const distance of [0.005, 0.001, 0]) {
      expect(assessAnswer(numeric, { format: 'numeric', text: String(reference + sign * distance) }).status).toBe('correct');
    }
    expect(assessAnswer(numeric, { format: 'numeric', text: String(reference + sign * 0.00500001) }).status).toBe('incorrect');
  }
});

test('unrounded reference is used and a decimal answer is never pre-rounded', () => {
  const task: NumericTask = { ...numeric, assessment: { ...numeric.assessment, referenceSI: 1.23456 } };
  expect(assessAnswer(task, { format: 'numeric', text: '1,23' }).status).toBe('correct');
  expect(assessAnswer(task, { format: 'numeric', text: '1.23456' }).status).toBe('correct');
  expect(assessAnswer(task, { format: 'numeric', text: '1.24' }).status).toBe('incorrect');
});
