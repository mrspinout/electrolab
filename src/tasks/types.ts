import type { Circuit } from '../engine';

export type TaskCategory = 'knowledge' | 'basic-calculation' | 'circuit-calculation';
export type Quantity = 'voltage' | 'current' | 'resistance' | 'power';
export type Topology = 'single' | 'series' | 'parallel' | 'series-parallel' | 'parallel-series';
export type Unit = 'V' | 'A' | 'Ω' | 'W';
export type PracticeProfile = 'entry' | 'analysis';

export interface QuantityRef {
  readonly quantity: Quantity;
  /** Without componentId or groupIds: overall circuit, or basic-calculation context. */
  readonly componentId?: string;
  /** Composite group of resistors, used only for intermediate solution quantities. */
  readonly groupIds?: readonly string[];
}

export interface Measurement extends QuantityRef {
  /** Value in the stated display unit; all current units are SI units. */
  readonly value: number;
  readonly unit: Unit;
}

export interface Target extends QuantityRef {
  readonly unit: Unit;
}

interface Content {
  readonly id: string;
  readonly category: TaskCategory;
  readonly prompt: string;
}

export interface ChoiceContent extends Content {
  readonly options: readonly { readonly id: string; readonly text: string }[];
}

export interface NumericContent extends Content {
  readonly profile?: PracticeProfile;
  readonly givens: readonly Measurement[];
  readonly target: Target;
  /** Present only when every model parameter is a given, never for hidden basic values. */
  readonly circuit?: Circuit;
  readonly topology?: Topology;
}

export type Relation =
  | 'ohms-law-voltage' | 'ohms-law-current' | 'ohms-law-resistance'
  | 'power' | 'power-voltage' | 'power-current'
  | 'series-resistance' | 'parallel-resistance' | 'equal-parallel-resistance'
  | 'series-current' | 'parallel-voltage' | 'voltage-difference';

export interface SolutionStep {
  readonly relation: Relation;
  /** Inputs are given quantities or outputs of earlier solution steps. */
  readonly inputs: readonly Measurement[];
  readonly output: Measurement;
}

export interface ChoiceTask {
  readonly format: 'choice';
  readonly learner: ChoiceContent;
  readonly assessment: {
    readonly correctOptionId: string;
    readonly explanation: string;
  };
}

export interface NumericTask {
  readonly format: 'numeric';
  readonly learner: NumericContent;
  readonly assessment: {
    readonly referenceSI: number;
    readonly absoluteTolerance: number;
    /** An arbitrary list, not a promise that all required helpers are already given. */
    readonly solution: readonly SolutionStep[];
    readonly provenance: { readonly circuit: Circuit; readonly target: QuantityRef };
  };
}

export type Task = ChoiceTask | NumericTask;
export type TaskView =
  | (ChoiceContent & { readonly format: 'choice' })
  | (NumericContent & { readonly format: 'numeric' });

export type LearnerAnswer =
  | { readonly format: 'choice'; readonly optionId: string | null }
  | { readonly format: 'numeric'; readonly text: string };

export const quantityInfo = {
  voltage: { name: 'Spannung', symbol: 'U', unitName: 'Volt', unit: 'V' },
  current: { name: 'Stromstärke', symbol: 'I', unitName: 'Ampere', unit: 'A' },
  resistance: { name: 'Widerstand', symbol: 'R', unitName: 'Ohm', unit: 'Ω' },
  power: { name: 'elektrische Leistung', symbol: 'P', unitName: 'Watt', unit: 'W' },
} as const;

export function sameQuantity(first: QuantityRef, second: QuantityRef): boolean {
  const firstGroup = first.groupIds ?? [], secondGroup = second.groupIds ?? [];
  return first.quantity === second.quantity && first.componentId === second.componentId &&
    firstGroup.length === secondGroup.length && firstGroup.every((id, index) => id === secondGroup[index]);
}
