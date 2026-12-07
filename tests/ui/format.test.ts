import { expect, test } from 'vitest';
import { getSolution } from '../../src/assessment';
import { escapeHtml, feedbackText, formatValue, measurementText, notationMarkup, presentSolution, quantityLabel } from '../../src/ui/format';
import { allTasks } from '../generator/helpers';

test.each(allTasks)('solution presentation uses stored formulas, operands and result: $learner.id', (task) => {
  const solution = getSolution(task);
  const presented = presentSolution(solution, task.learner.category);
  if (solution.format === 'choice') { expect(presented).toEqual([]); return; }
  expect(presented).toHaveLength(solution.steps.length);
  presented.forEach((step, index) => {
    expect(step.rule).toContain('=');
    expect(step.substitution).not.toMatch(/undefined|NaN/);
    expect(step.result).toBe(`${quantityLabel(solution.steps[index].output, task.learner.category)} = ${measurementText(solution.steps[index].output)}`);
    for (const input of solution.steps[index].inputs) expect(step.substitution).toContain(formatValue(input.value));
  });
});

test('numbers, quantity contexts and untrusted labels are formatted safely', () => {
  expect(formatValue(1.5)).toBe('1.5');
  expect(quantityLabel({ quantity: 'resistance' }, 'circuit-calculation')).toBe('R_ges');
  expect(quantityLabel({ quantity: 'voltage' }, 'basic-calculation')).toBe('U');
  expect(quantityLabel({ quantity: 'current', componentId: 'R2' }, 'circuit-calculation')).toBe('I_2');
  expect(notationMarkup('U_2,3 = U − U_1')).toBe('<i>U</i><sub>2,3</sub> = U − <i>U</i><sub>1</sub>');
  expect(notationMarkup('R_ges und Widerstand R3')).toBe('<i>R</i><sub>ges</sub> und Widerstand R<sub>3</sub>');
  expect(notationMarkup('<script>U_2</script>')).toBe('&lt;script&gt;<i>U</i><sub>2</sub>&lt;/script&gt;');
  expect(escapeHtml('<img src="x" onerror="bad()">')).toBe('&lt;img src=&quot;x&quot; onerror=&quot;bad()&quot;&gt;');
});

test('feedback is factual and distinguishes validity from correctness', () => {
  expect(feedbackText({ status: 'correct', code: 'MATCH' }, 'numeric').title).toBe('Richtig.');
  expect(feedbackText({ status: 'incorrect', code: 'VALUE_MISMATCH' }, 'numeric').detail).toContain('Rechnung');
  expect(feedbackText({ status: 'incorrect', code: 'OPTION_MISMATCH' }, 'choice').detail).toContain('Auswahl');
  expect(feedbackText({ status: 'invalid', code: 'EMPTY_INPUT' }, 'choice').detail).toContain('Wählen');
  expect(feedbackText({ status: 'invalid', code: 'INVALID_NUMBER' }, 'numeric').detail).toContain('ohne Einheit');
});
