import type {
  Circuit, EngineError, InvalidModelCode, Resistor, Result, VoltageSource,
} from './types';

export interface ValidatedCircuit {
  readonly source: VoltageSource;
  readonly resistors: readonly Resistor[];
}

function invalid(
  code: InvalidModelCode,
  message: string,
  context: { componentId?: string; nodeId?: string } = {},
): { ok: false; error: EngineError } {
  return { ok: false, error: { category: 'invalid-model', code, message, ...context } };
}

export function validateCircuit(circuit: Circuit): Result<ValidatedCircuit> {
  const nodes = new Set<string>();
  for (const nodeId of circuit.nodes) {
    if (typeof nodeId !== 'string' || nodeId.trim().length === 0) {
      return invalid('INVALID_NODE_ID', 'Node IDs must be non-empty strings.');
    }
    if (nodes.has(nodeId)) {
      return invalid('DUPLICATE_NODE_ID', 'Node IDs must be unique.', { nodeId });
    }
    nodes.add(nodeId);
  }

  const componentIds = new Set<string>();
  const resistors: Resistor[] = [];
  const sources: VoltageSource[] = [];
  const neighbours = new Map<string, Set<string>>();
  for (const nodeId of nodes) neighbours.set(nodeId, new Set());

  for (const component of circuit.components) {
    const componentId = component.id;
    if (typeof componentId !== 'string' || componentId.trim().length === 0) {
      return invalid('INVALID_COMPONENT_ID', 'Component IDs must be non-empty strings.');
    }
    if (componentIds.has(componentId)) {
      return invalid('DUPLICATE_COMPONENT_ID', 'Component IDs must be unique.', { componentId });
    }
    componentIds.add(componentId);

    const [from, to] = component.kind === 'resistor'
      ? [component.fromNodeId, component.toNodeId]
      : [component.positiveNodeId, component.negativeNodeId];
    for (const nodeId of [from, to]) {
      if (!nodes.has(nodeId)) {
        return invalid('MISSING_NODE', 'Every terminal must refer to a declared node.', { componentId, nodeId });
      }
    }

    if (component.kind === 'resistor') {
      if (!Number.isFinite(component.resistanceOhm) || component.resistanceOhm <= 0) {
        return invalid('INVALID_RESISTANCE', 'Resistance must be finite and greater than zero.', { componentId });
      }
      resistors.push(component);
    } else {
      if (!Number.isFinite(component.voltageV) || component.voltageV <= 0) {
        return invalid('INVALID_SOURCE_VOLTAGE', 'Source voltage must be finite and greater than zero.', { componentId });
      }
      if (from === to) {
        return invalid('SOURCE_SHORT_CIRCUIT', 'An ideal voltage source cannot connect both terminals to the same node.', { componentId, nodeId: from });
      }
      sources.push(component);
    }
    neighbours.get(from)!.add(to);
    neighbours.get(to)!.add(from);
  }

  if (sources.length === 0) {
    return invalid('MISSING_SOURCE', 'The circuit must contain a voltage source.');
  }
  if (sources.length > 1) {
    return {
      ok: false,
      error: {
        category: 'unsupported-topology', code: 'UNSUPPORTED_SOURCE_COUNT',
        message: 'Only circuits with exactly one voltage source are supported.',
      },
    };
  }
  const source = sources[0]!;
  const visited = new Set<string>();
  const pending = [source.negativeNodeId];
  while (pending.length > 0) {
    const node = pending.pop()!;
    if (visited.has(node)) continue;
    visited.add(node);
    for (const neighbour of neighbours.get(node)!) pending.push(neighbour);
  }
  for (const nodeId of nodes) {
    if (!visited.has(nodeId)) {
      return invalid('DISCONNECTED_CIRCUIT', 'All declared nodes and components must belong to the source circuit.', { nodeId });
    }
  }

  return { ok: true, value: { source, resistors } };
}
