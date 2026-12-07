import { analyzeCircuit } from '../engine';
import type { EngineError } from '../engine';
import { quantityInfo } from '../tasks';
import type { NumericTask, PracticeProfile, Quantity, Task, TaskCategory, Topology } from '../tasks';
import { knowledgeCatalogue } from './catalogue';
import type { KnowledgeEntry } from './catalogue';
import { basicCases, basicPlans, circuitCases, circuitPlans, makeCircuit } from './templates';
import type { CalculationPlan, NumberCase } from './templates';
import type { RandomSource } from './random';
import { isEntryValue, measurement, readQuantity } from './quantities';
import { analysisSolution } from './analysis-solution';

export interface GenerationRequest {
  readonly profile: PracticeProfile;
  /** Omitted filters mean a random selection among matching categories/variants. */
  readonly category?: TaskCategory;
  readonly format?: Task['format'];
  readonly topology?: Topology;
  readonly resistorCount?: number;
  readonly quantity?: Quantity;
  readonly previousTaskId?: string;
}

export interface GenerationError {
  readonly code: 'NO_MATCHING_TASK' | 'INVALID_RANDOM_SOURCE' | 'ENGINE_REJECTED_CASE' | 'UNSUITABLE_ENTRY_VALUES';
  readonly message: string;
  readonly engineError?: EngineError;
}

export type GenerationResult =
  | { readonly ok: true; readonly task: Task }
  | { readonly ok: false; readonly error: GenerationError };

type Variant =
  | { readonly format: 'choice'; readonly id: string; readonly category: 'knowledge'; readonly entry: KnowledgeEntry }
  | {
    readonly format: 'numeric'; readonly id: string;
    readonly category: 'basic-calculation' | 'circuit-calculation';
    readonly data: NumberCase; readonly plan: CalculationPlan;
  };

// Internal inventory also allows exhaustive tests, rather than relying on samples.
export const entryVariants: readonly Variant[] = [
  ...knowledgeCatalogue.map((entry): Variant => ({ format: 'choice', id: `entry-v1/knowledge/${entry.id}`, category: 'knowledge', entry })),
  ...basicCases.flatMap((data) => basicPlans.map((plan): Variant => ({
    format: 'numeric', id: `entry-v1/basic/${data.id}/${plan.id}`, category: 'basic-calculation', data, plan,
  }))),
  ...circuitCases.flatMap((data) => circuitPlans(data).map((plan): Variant => ({
    format: 'numeric', id: `entry-v1/circuit/${data.id}/${plan.id}`, category: 'circuit-calculation', data, plan,
  }))),
];

export const analysisVariants = entryVariants.filter((variant) => variant.category === 'circuit-calculation')
  .map((variant) => ({ ...variant, id: variant.id.replace('entry-v1', 'analysis-v1') }));

function buildNumeric(variant: Extract<Variant, { format: 'numeric' }>, profile: PracticeProfile): GenerationResult {
  const circuit = makeCircuit(variant.data);
  const analyzed = analyzeCircuit(circuit);
  if (!analyzed.ok) return { ok: false, error: {
    code: 'ENGINE_REJECTED_CASE', message: 'The engine rejected a configured exercise case.', engineError: analyzed.error,
  } };
  const inputs = variant.plan.inputs.map((ref) => measurement(ref, readQuantity(circuit, analyzed.value, ref)));
  const referenceSI = readQuantity(circuit, analyzed.value, variant.plan.target);
  // Audit all physical values too: no awkward hidden intermediate values in the pool.
  const values = [referenceSI, analyzed.value.equivalentResistanceOhm, analyzed.value.totalCurrentA,
    analyzed.value.totalPowerW, variant.data.voltageV, ...variant.data.resistancesOhm,
    ...Object.values(analyzed.value.components).flatMap((point) => [Math.abs(point.voltageV), Math.abs(point.currentA), Math.abs(point.powerW)])];
  if (!values.every(isEntryValue)) return { ok: false, error: {
    code: 'UNSUITABLE_ENTRY_VALUES', message: 'A configured case does not meet the entry number profile.',
  } };
  const basic = variant.category === 'basic-calculation';
  const givens = profile === 'analysis' ? [] : basic ? inputs : inputs.filter((input) => !(
    (input.quantity === 'voltage' && !input.componentId) || (input.quantity === 'resistance' && input.componentId)
  ));
  const component = variant.plan.target.componentId;
  const words = {
    voltage: 'die Spannung', current: 'den Strom', resistance: 'den Widerstand', power: 'die elektrische Leistungsaufnahme',
  };
  const totalWords = {
    voltage: 'die Quellenspannung', current: 'den Gesamtstrom der Schaltung', resistance: 'den Gesamtwiderstand der Schaltung', power: 'die gesamte elektrische Leistungsaufnahme der Schaltung',
  };
  const quantity = variant.plan.target.quantity;
  const suffix = component ? quantity === 'voltage' ? ` an Widerstand ${component}`
    : quantity === 'current' ? ` durch den Widerstand ${component}` : ` am Widerstand ${component}` : '';
  const prompt = `Berechnen Sie ${basic || component ? words[quantity] : totalWords[quantity]}${suffix}.`;
  const solution = profile === 'analysis' ? analysisSolution(variant.data, circuit, analyzed.value, variant.plan.target)
    : [{ relation: variant.plan.relation, inputs, output: measurement(variant.plan.target, referenceSI) }];
  if (!solution.every((step) => [...step.inputs, step.output].every((item) => isEntryValue(item.value)))) {
    return { ok: false, error: { code: 'UNSUITABLE_ENTRY_VALUES', message: 'A solution does not meet the mental-arithmetic number profile.' } };
  }
  const task: NumericTask = {
    format: 'numeric',
    learner: {
      id: variant.id, category: variant.category, prompt, givens,
      target: { ...variant.plan.target, unit: quantityInfo[variant.plan.target.quantity].unit },
      ...(!basic ? { circuit, topology: variant.data.topology, profile } : {}),
    },
    assessment: {
      referenceSI, absoluteTolerance: 0.005,
      solution,
      provenance: { circuit, target: { ...variant.plan.target } },
    },
  };
  return { ok: true, task };
}

function validDraw(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value < 1;
}

export function generateTask(request: GenerationRequest, random: RandomSource): GenerationResult {
  const inventory = request.profile === 'entry' ? entryVariants : request.profile === 'analysis' ? analysisVariants : [];
  let candidates = inventory.filter((variant) => {
    if ((request.category && variant.category !== request.category) ||
        (request.format && variant.format !== request.format)) return false;
    if (variant.format === 'choice') return !request.topology && request.resistorCount === undefined &&
      (!request.quantity || request.quantity === variant.entry.quantity);
    return (!request.topology || variant.data.topology === request.topology) &&
      (request.resistorCount === undefined || variant.data.resistancesOhm.length === request.resistorCount) &&
      (!request.quantity || variant.plan.target.quantity === request.quantity);
  });
  if (candidates.length > 1) candidates = candidates.filter((variant) => variant.id !== request.previousTaskId);
  if (candidates.length === 0) return { ok: false, error: { code: 'NO_MATCHING_TASK', message: 'No task matches this profile and these filters.' } };
  const draw = random();
  if (!validDraw(draw)) return { ok: false, error: { code: 'INVALID_RANDOM_SOURCE', message: 'Random values must be finite and in [0, 1).' } };
  const variant = candidates[Math.floor(draw * candidates.length)];
  if (variant.format === 'numeric') return buildNumeric(variant, request.profile);

  const options = variant.entry.options.map((option) => ({ ...option }));
  for (let index = options.length - 1; index > 0; index--) {
    const next = random();
    if (!validDraw(next)) return { ok: false, error: { code: 'INVALID_RANDOM_SOURCE', message: 'Random values must be finite and in [0, 1).' } };
    const selected = Math.floor(next * (index + 1));
    [options[index], options[selected]] = [options[selected], options[index]];
  }
  return { ok: true, task: {
    format: 'choice', learner: { id: variant.id, category: 'knowledge', prompt: variant.entry.prompt, options },
    assessment: { correctOptionId: variant.entry.correctOptionId, explanation: variant.entry.explanation },
  } };
}
