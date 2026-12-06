import type { LearnerAnswer, SolutionStep, Task } from '../tasks';
import { parseNumericInput } from './parse';

export type AssessmentResult =
  | { readonly status: 'correct'; readonly code: 'MATCH' }
  | { readonly status: 'incorrect'; readonly code: 'VALUE_MISMATCH' | 'OPTION_MISMATCH' }
  | { readonly status: 'invalid'; readonly code: 'FORMAT_MISMATCH' | 'EMPTY_INPUT' | 'INVALID_NUMBER' | 'NON_FINITE_NUMBER' | 'UNKNOWN_OPTION' };

export function assessAnswer(task: Task, answer: LearnerAnswer): AssessmentResult {
  if (task.format === 'choice') {
    if (answer.format !== 'choice') return { status: 'invalid', code: 'FORMAT_MISMATCH' };
    if (answer.optionId === null || answer.optionId === '') return { status: 'invalid', code: 'EMPTY_INPUT' };
    if (!task.learner.options.some((option) => option.id === answer.optionId)) return { status: 'invalid', code: 'UNKNOWN_OPTION' };
    return answer.optionId === task.assessment.correctOptionId
      ? { status: 'correct', code: 'MATCH' } : { status: 'incorrect', code: 'OPTION_MISMATCH' };
  }
  if (answer.format !== 'numeric') return { status: 'invalid', code: 'FORMAT_MISMATCH' };
  const parsed = parseNumericInput(answer.text);
  if (!parsed.ok) return { status: 'invalid', code: parsed.code };
  const reference = task.assessment.referenceSI; // Current display units have SI factor 1.
  const slack = 4 * Number.EPSILON * Math.max(1, Math.abs(reference), Math.abs(parsed.value));
  return Math.abs(parsed.value - reference) <= task.assessment.absoluteTolerance + slack
    ? { status: 'correct', code: 'MATCH' } : { status: 'incorrect', code: 'VALUE_MISMATCH' };
}

export type TaskSolution =
  | { readonly format: 'choice'; readonly explanation: string }
  | { readonly format: 'numeric'; readonly steps: readonly SolutionStep[] };

/** Call only when a solution is requested; grading never includes it automatically. */
export function getSolution(task: Task): TaskSolution {
  return task.format === 'choice'
    ? { format: 'choice', explanation: task.assessment.explanation }
    : { format: 'numeric', steps: task.assessment.solution };
}
