import { reduceNetwork } from './reduce';
import { areRelativelyClose, hasReliableMagnitude, numericalFailure } from './numerics';
import type { ReductionBlock } from './reduce';
import { validateCircuit } from './validate';
import type { AnalysisResult, Circuit, CircuitSolution, ComponentResult, Result } from './types';

export interface InternalAnalysis {
  readonly solution: CircuitSolution;
  readonly reductionTree: ReductionBlock;
  /** Every original resistor and every reduced group retains its unrounded values. */
  readonly operatingPoints: ReadonlyMap<ReductionBlock, ComponentResult>;
}

interface PendingBlock {
  readonly block: ReductionBlock;
  readonly fromPotentialV: number;
  readonly toPotentialV: number;
  readonly voltageV: number;
  readonly currentA: number;
}

/** Check the returned electrical quantities, not just the reduction formulas. */
function isConsistent(circuit: Circuit, solution: CircuitSolution): boolean {
  const flows = new Map(circuit.nodes.map((node) => [node, { incoming: 0, outgoing: 0 }]));
  for (const [node, potential] of Object.entries(solution.nodeVoltagesV)) {
    if (node === solution.referenceNodeId) {
      if (potential !== 0) return false;
    } else if (!hasReliableMagnitude(potential) || potential <= 0) return false;
  }

  let loadPower = 0;
  for (const component of circuit.components) {
    const point = solution.components[component.id];
    const [from, to] = component.kind === 'resistor'
      ? [component.fromNodeId, component.toNodeId]
      : [component.positiveNodeId, component.negativeNodeId];
    const potentialDrop = solution.nodeVoltagesV[from] - solution.nodeVoltagesV[to];
    if (!areRelativelyClose(point.voltageV, potentialDrop)) return false;
    if (component.kind === 'resistor') {
      if (!areRelativelyClose(point.voltageV, point.currentA * component.resistanceOhm)) return false;
      loadPower += point.powerW;
    }
    // Separate positive sums avoid testing a cancellation residual against zero.
    for (const [node, outwardCurrent] of [[from, point.currentA], [to, -point.currentA]] as const) {
      const flow = flows.get(node)!;
      if (outwardCurrent > 0) flow.outgoing += outwardCurrent;
      else flow.incoming -= outwardCurrent;
    }
  }
  return areRelativelyClose(loadPower, solution.totalPowerW) &&
    [...flows.values()].every(({ incoming, outgoing }) => areRelativelyClose(incoming, outgoing));
}

/** Internal entry point; the public index intentionally does not export the tree. */
export function analyzeCircuitInternal(circuit: Circuit): Result<InternalAnalysis> {
  const validated = validateCircuit(circuit);
  if (!validated.ok) return validated;
  const { source, resistors } = validated.value;
  if (!hasReliableMagnitude(source.voltageV)) return numericalFailure();
  const reduced = reduceNetwork(resistors, source);
  if (!reduced.ok) return reduced;
  const root = reduced.value;
  const totalCurrentA = source.voltageV / root.equivalentResistanceOhm;
  const totalPowerW = source.voltageV * totalCurrentA;
  if (![totalCurrentA, totalPowerW].every(hasReliableMagnitude)) {
    return numericalFailure();
  }

  const rootForward = root.fromNodeId === source.positiveNodeId;
  const pending: PendingBlock[] = [{
    block: root,
    fromPotentialV: rootForward ? source.voltageV : 0,
    toPotentialV: rootForward ? 0 : source.voltageV,
    voltageV: rootForward ? source.voltageV : -source.voltageV,
    currentA: rootForward ? totalCurrentA : -totalCurrentA,
  }];
  const nodeVoltages = new Map<string, number>([
    [source.negativeNodeId, 0], [source.positiveNodeId, source.voltageV],
  ]);
  const components = new Map<string, ComponentResult>();
  const operatingPoints = new Map<ReductionBlock, ComponentResult>();

  // An explicit stack supports deep nesting without depending on the JS call stack.
  while (pending.length > 0) {
    const { block, voltageV, currentA, fromPotentialV, toPotentialV } = pending.pop()!;
    const powerW = voltageV * currentA;
    if (![voltageV, currentA, powerW].every(hasReliableMagnitude) ||
        !Number.isFinite(fromPotentialV) || !Number.isFinite(toPotentialV)) {
      return numericalFailure();
    }
    const point = { voltageV, currentA, powerW };
    operatingPoints.set(block, point);
    nodeVoltages.set(block.fromNodeId, fromPotentialV);
    nodeVoltages.set(block.toNodeId, toPotentialV);

    if (block.kind === 'resistor') {
      components.set(block.componentId, point);
      continue;
    }
    if (block.kind === 'parallel') {
      for (const child of block.children) {
        const forward = child.fromNodeId === block.fromNodeId;
        const childVoltage = forward ? voltageV : -voltageV;
        pending.push({
          block: child,
          fromPotentialV: forward ? fromPotentialV : toPotentialV,
          toPotentialV: forward ? toPotentialV : fromPotentialV,
          voltageV: childVoltage,
          currentA: childVoltage / child.equivalentResistanceOhm,
        });
      }
      continue;
    }

    const [first, second] = block.children;
    const firstDrop = currentA * first.equivalentResistanceOhm;
    const secondDrop = currentA * second.equivalentResistanceOhm;
    // Anchor the junction at the endpoint closer to ground to reduce cancellation.
    const junctionPotential = Math.abs(fromPotentialV) <= Math.abs(toPotentialV)
      ? fromPotentialV - firstDrop : toPotentialV + secondDrop;
    const firstForward = first.fromNodeId === block.fromNodeId;
    const secondForward = second.fromNodeId === block.junctionNodeId;
    pending.push({
      block: first,
      fromPotentialV: firstForward ? fromPotentialV : junctionPotential,
      toPotentialV: firstForward ? junctionPotential : fromPotentialV,
      voltageV: firstForward ? firstDrop : -firstDrop,
      // Keep the common series current; U/R would amplify a rounded voltage drop.
      currentA: firstForward ? currentA : -currentA,
    }, {
      block: second,
      fromPotentialV: secondForward ? junctionPotential : toPotentialV,
      toPotentialV: secondForward ? toPotentialV : junctionPotential,
      voltageV: secondForward ? secondDrop : -secondDrop,
      currentA: secondForward ? currentA : -currentA,
    });
  }

  components.set(source.id, {
    voltageV: source.voltageV, currentA: -totalCurrentA, powerW: -totalPowerW,
  });
  const solution: CircuitSolution = {
    referenceNodeId: source.negativeNodeId,
    nodeVoltagesV: Object.fromEntries(nodeVoltages),
    equivalentResistanceOhm: root.equivalentResistanceOhm,
    totalCurrentA, totalPowerW,
    components: Object.fromEntries(components),
  };
  if (!isConsistent(circuit, solution)) return numericalFailure();
  return {
    ok: true,
    value: {
      solution,
      reductionTree: root, operatingPoints,
    },
  };
}

export function analyzeCircuit(circuit: Circuit): AnalysisResult {
  const result = analyzeCircuitInternal(circuit);
  return result.ok ? { ok: true, value: result.value.solution } : result;
}
