import { generateTask } from '../generator';
import type { RandomSource } from '../generator';
import { assessAnswer } from '../assessment';
import type { AssessmentResult } from '../assessment';
import type { LearnerAnswer, PracticeProfile, Task, TaskCategory, Topology } from '../tasks';

export const profileChoices = [
  { id: 'entry', label: 'Grundlagen festigen', detail: 'Benötigte Hilfsgrössen sind gegeben. Wenden Sie eine Grundbeziehung an.' },
  { id: 'analysis', label: 'Schaltungen analysieren', detail: 'Bestimmen Sie die benötigten Zwischengrössen selbstständig.' },
] as const;

export const topologyChoices = [
  { id: 'single-1', label: 'Einzelwiderstand', topology: 'single', resistorCount: 1 },
  { id: 'series-2', label: 'Serie · 2 Widerstände', topology: 'series', resistorCount: 2 },
  { id: 'series-3', label: 'Serie · 3 Widerstände', topology: 'series', resistorCount: 3 },
  { id: 'series-4', label: 'Serie · 4 Widerstände', topology: 'series', resistorCount: 4 },
  { id: 'parallel-2', label: 'Parallel · 2 Widerstände', topology: 'parallel', resistorCount: 2 },
  { id: 'parallel-3', label: 'Parallel · 3 Widerstände', topology: 'parallel', resistorCount: 3 },
  { id: 'parallel-4', label: 'Parallel · 4 Widerstände', topology: 'parallel', resistorCount: 4 },
  { id: 'series-parallel-3', label: 'Gemischt · Serie mit Parallelgruppe', topology: 'series-parallel', resistorCount: 3 },
  { id: 'parallel-series-3', label: 'Gemischt · Parallel mit Seriengruppe', topology: 'parallel-series', resistorCount: 3 },
] as const satisfies readonly { id: string; label: string; topology: Topology; resistorCount: number }[];
export type TopologyChoice = 'random' | typeof topologyChoices[number]['id'];

export interface PracticeState {
  readonly category: TaskCategory;
  readonly topology: TopologyChoice;
  readonly profile: PracticeProfile;
  readonly task: Task | null;
  readonly answer: LearnerAnswer | null;
  readonly feedback: AssessmentResult | null;
  readonly solutionVisible: boolean;
  readonly error: string | null;
}
export function initialState(): PracticeState {
  return { category: 'knowledge', topology: 'random', profile: 'entry', task: null, answer: null, feedback: null, solutionVisible: false, error: null };
}
export function nextTask(state: PracticeState, random: RandomSource): PracticeState {
  const reset: PracticeState = { ...state, task: null, answer: null, feedback: null, solutionVisible: false, error: null };
  let choice: typeof topologyChoices[number] | undefined;
  if (state.category === 'circuit-calculation') {
    if (state.topology === 'random') {
      const draw = random();
      if (!Number.isFinite(draw) || draw < 0 || draw >= 1) return { ...reset, error: 'Die Aufgabe konnte nicht erstellt werden. Versuchen Sie es erneut.' };
      choice = topologyChoices[Math.floor(draw * topologyChoices.length)];
    } else choice = topologyChoices.find((item) => item.id === state.topology);
  }
  const result = generateTask({
    profile: state.category === 'circuit-calculation' ? state.profile : 'entry', category: state.category, previousTaskId: state.task?.learner.id,
    ...(choice ? { topology: choice.topology, resistorCount: choice.resistorCount } : {}),
  }, random);
  if (!result.ok) return { ...reset, error: 'Die Aufgabe konnte nicht erstellt werden. Versuchen Sie es erneut.' };
  return { ...reset, task: result.task,
    answer: result.task.format === 'numeric' ? { format: 'numeric', text: '' } : { format: 'choice', optionId: null } };
}
export function chooseCategory(state: PracticeState, category: TaskCategory, random: RandomSource): PracticeState {
  return nextTask({ ...state, category }, random);
}
export function chooseTopology(state: PracticeState, topology: TopologyChoice, random: RandomSource): PracticeState {
  return nextTask({ ...state, topology }, random);
}
export function chooseProfile(state: PracticeState, profile: PracticeProfile, random: RandomSource): PracticeState {
  return nextTask({ ...state, profile }, random);
}
export function changeAnswer(state: PracticeState, answer: LearnerAnswer): PracticeState {
  return { ...state, answer, feedback: null };
}
export function checkAnswer(state: PracticeState): PracticeState {
  return state.task && state.answer ? { ...state, feedback: assessAnswer(state.task, state.answer) } : state;
}
export function toggleSolution(state: PracticeState): PracticeState {
  return state.task ? { ...state, solutionVisible: !state.solutionVisible } : state;
}
