import { analyzeCircuit } from '../engine';
import type { Circuit, CircuitSolution, EngineError } from '../engine';
import { quantityInfo } from '../tasks';
import type { Measurement, NumericTask, Quantity, QuantityRef, Task, TaskCategory, Topology } from '../tasks';
import { knowledgeCatalogue } from './catalogue';
import type { KnowledgeEntry } from './catalogue';
import { basicCases, basicPlans, circuitCases, circuitPlans, makeCircuit } from './templates';
import type { CalculationPlan, NumberCase } from './templates';
import type { RandomSource } from './random';

export interface GenerationRequest {
  readonly profile: 'entry';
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

/** Reads physical results; component resistances are givens from the validated model. */
export function readQuantity(circuit: Circuit, result: CircuitSolution, ref: QuantityRef): number {
  if (ref.componentId) {
    if (ref.quantity === 'resistance') {
      const component = circuit.components.find((item) => item.id === ref.componentId);
      if (!component || component.kind !== 'resistor') throw new Error('Invalid internal component reference.');
      return component.resistanceOhm;
    }
    const point = result.components[ref.componentId];
    return ref.quantity === 'voltage' ? point.voltageV : ref.quantity === 'current' ? point.currentA : point.powerW;
  }
  switch (ref.quantity) {
    case 'voltage': return result.components.V1.voltageV;
    case 'current': return result.totalCurrentA;
    case 'resistance': return result.equivalentResistanceOhm;
    case 'power': return result.totalPowerW;
  }
}

function isEntryValue(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= 100 && Math.abs(value * 2 - Math.round(value * 2)) <= 1e-10;
}

function measurement(ref: QuantityRef, value: number): Measurement {
  // Presentation only: remove numerical noise from prevalidated whole/half values.
  return { ...ref, value: Math.round(value * 2) / 2, unit: quantityInfo[ref.quantity].unit };
}

function buildNumeric(variant: Extract<Variant, { format: 'numeric' }>): GenerationResult {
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
  const givens = basic ? inputs : inputs.filter((input) => !(
    (input.quantity === 'voltage' && !input.componentId) || (input.quantity === 'resistance' && input.componentId)
  ));
  const component = variant.plan.target.componentId;
  const words = {
    voltage: 'die Spannung', current: 'die Stromstärke', resistance: 'den Widerstand', power: 'die elektrische Leistung',
  };
  const totalWords = {
    voltage: 'die Quellenspannung', current: 'den Gesamtstrom', resistance: 'den Gesamtwiderstand', power: 'die gesamte aufgenommene Lastleistung',
  };
  const prompt = `Berechnen Sie ${basic || component ? words[variant.plan.target.quantity] : totalWords[variant.plan.target.quantity]}${component ? ` für den Widerstand ${component}` : ''}.`;
  const task: NumericTask = {
    format: 'numeric',
    learner: {
      id: variant.id, category: variant.category, prompt, givens,
      target: { ...variant.plan.target, unit: quantityInfo[variant.plan.target.quantity].unit },
      ...(!basic ? { circuit, topology: variant.data.topology } : {}),
    },
    assessment: {
      referenceSI, absoluteTolerance: 0.005,
      solution: [{ relation: variant.plan.relation, inputs, output: measurement(variant.plan.target, referenceSI) }],
      provenance: { circuit, target: { ...variant.plan.target } },
    },
  };
  return { ok: true, task };
}

function validDraw(value: number): boolean {
  return Number.isFinite(value) && value >= 0 && value < 1;
}

export function generateTask(request: GenerationRequest, random: RandomSource): GenerationResult {
  let candidates = entryVariants.filter((variant) => {
    if (request.profile !== 'entry' || (request.category && variant.category !== request.category) ||
        (request.format && variant.format !== request.format)) return false;
    if (variant.format === 'choice') return !request.topology && request.resistorCount === undefined &&
      (!request.quantity || request.quantity === variant.entry.quantity);
    return (!request.topology || variant.data.topology === request.topology) &&
      (request.resistorCount === undefined || variant.data.resistancesOhm.length === request.resistorCount) &&
      (!request.quantity || variant.plan.target.quantity === request.quantity);
  });
  if (candidates.length > 1) candidates = candidates.filter((variant) => variant.id !== request.previousTaskId);
  if (candidates.length === 0) return { ok: false, error: { code: 'NO_MATCHING_TASK', message: 'No entry task matches these filters.' } };
  const draw = random();
  if (!validDraw(draw)) return { ok: false, error: { code: 'INVALID_RANDOM_SOURCE', message: 'Random values must be finite and in [0, 1).' } };
  const variant = candidates[Math.floor(draw * candidates.length)];
  if (variant.format === 'numeric') return buildNumeric(variant);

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
