import type { Task, TaskView } from './types';

/** Explicit projection: references, provenance and solutions are never spread into the view. */
export function getTaskView(task: Task): TaskView {
  return task.format === 'choice'
    ? { ...task.learner, format: 'choice' }
    : { ...task.learner, format: 'numeric' };
}

export { quantityInfo, sameQuantity } from './types';
export type {
  ChoiceContent, ChoiceTask, LearnerAnswer, Measurement, NumericContent, NumericTask,
  Quantity, QuantityRef, Relation, SolutionStep, Target, Task, TaskCategory, TaskView, Topology, Unit, PracticeProfile,
} from './types';
