export interface Resistor {
  readonly id: string;
  readonly kind: 'resistor';
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly resistanceOhm: number;
}

export interface VoltageSource {
  readonly id: string;
  readonly kind: 'voltageSource';
  readonly positiveNodeId: string;
  readonly negativeNodeId: string;
  readonly voltageV: number;
}

export type Component = Resistor | VoltageSource;

export interface Circuit {
  readonly nodes: readonly string[];
  readonly components: readonly Component[];
}

/** Passive convention: current enters the terminal used as positive for voltage. */
export interface ComponentResult {
  readonly voltageV: number;
  readonly currentA: number;
  readonly powerW: number;
}

export interface CircuitSolution {
  readonly referenceNodeId: string;
  readonly nodeVoltagesV: Readonly<Record<string, number>>;
  readonly equivalentResistanceOhm: number;
  /** Current delivered at the positive source terminal, unlike its passive current. */
  readonly totalCurrentA: number;
  readonly totalPowerW: number;
  readonly components: Readonly<Record<string, ComponentResult>>;
}

export type InvalidModelCode =
  | 'INVALID_NODE_ID'
  | 'DUPLICATE_NODE_ID'
  | 'INVALID_COMPONENT_ID'
  | 'DUPLICATE_COMPONENT_ID'
  | 'MISSING_NODE'
  | 'INVALID_RESISTANCE'
  | 'INVALID_SOURCE_VOLTAGE'
  | 'MISSING_SOURCE'
  | 'SOURCE_SHORT_CIRCUIT'
  | 'DISCONNECTED_CIRCUIT';

interface ErrorContext {
  readonly message: string;
  readonly componentId?: string;
  readonly nodeId?: string;
}

export type EngineError = ErrorContext & (
  | { readonly category: 'invalid-model'; readonly code: InvalidModelCode }
  | {
    readonly category: 'unsupported-topology';
    readonly code: 'UNSUPPORTED_TOPOLOGY' | 'UNSUPPORTED_SOURCE_COUNT';
  }
  | { readonly category: 'numerical-failure'; readonly code: 'NUMERICAL_RANGE' }
);

export type Result<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly error: EngineError };

export type AnalysisResult = Result<CircuitSolution>;
