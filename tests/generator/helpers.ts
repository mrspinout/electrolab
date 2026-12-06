import { generateTask } from '../../src/generator';
import { entryVariants } from '../../src/generator/generate';
import type { Task } from '../../src/tasks';

export function taskAt(index: number): Task {
  const result = generateTask({ profile: 'entry' }, () => (index + 0.5) / entryVariants.length);
  if (!result.ok) throw new Error(`${entryVariants[index].id}: ${result.error.message}`);
  return result.task;
}

export const allTasks = entryVariants.map((_, index) => taskAt(index));
