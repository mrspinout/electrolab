import type { Resistor, Result, VoltageSource } from './types';
import { hasReliableMagnitude, numericalFailure } from './numerics';

interface BlockBase {
  readonly fromNodeId: string;
  readonly toNodeId: string;
  readonly equivalentResistanceOhm: number;
}

/** Internal only: terminal orientation is retained at every reduction step. */
export type ReductionBlock = BlockBase & (
  | { readonly kind: 'resistor'; readonly componentId: string }
  | {
    readonly kind: 'series';
    readonly junctionNodeId: string;
    /** First child touches fromNodeId; second child touches toNodeId. */
    readonly children: readonly [ReductionBlock, ReductionBlock];
  }
  | { readonly kind: 'parallel'; readonly children: readonly [ReductionBlock, ReductionBlock] }
);

function otherEnd(block: ReductionBlock, nodeId: string): string {
  return block.fromNodeId === nodeId ? block.toNodeId : block.fromNodeId;
}

function unsupported(): Result<never> {
  return {
    ok: false,
    error: {
      category: 'unsupported-topology', code: 'UNSUPPORTED_TOPOLOGY',
      message: 'The entire resistor network must be reducible by series and parallel combinations between the source terminals.',
    },
  };
}

export function reduceNetwork(
  resistors: readonly Resistor[], source: VoltageSource,
): Result<ReductionBlock> {
  let blocks: ReductionBlock[] = [...resistors]
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    .map((resistor) => ({
      kind: 'resistor', componentId: resistor.id,
      fromNodeId: resistor.fromNodeId, toNodeId: resistor.toNodeId,
      equivalentResistanceOhm: resistor.resistanceOhm,
    }));

  // A bypassed resistor is physically possible, but is not a two-terminal SP leaf.
  if (blocks.length === 0 || blocks.some((block) => block.fromNodeId === block.toNodeId)) {
    return unsupported();
  }
  if (blocks.some((block) => !hasReliableMagnitude(block.equivalentResistanceOhm))) {
    return numericalFailure();
  }

  while (blocks.length > 1) {
    const pairs = new Map<string, Map<string, ReductionBlock>>();
    const incident = new Map<string, ReductionBlock[]>();
    let replacement: ReductionBlock | undefined;
    let removed: readonly [ReductionBlock, ReductionBlock] | undefined;

    for (const block of blocks) {
      const [from, to] = [block.fromNodeId, block.toNodeId].sort() as [string, string];
      let ends = pairs.get(from);
      if (!ends) { ends = new Map(); pairs.set(from, ends); }
      const parallel = ends.get(to);
      if (parallel) {
        const small = Math.min(parallel.equivalentResistanceOhm, block.equivalentResistanceOhm);
        const large = Math.max(parallel.equivalentResistanceOhm, block.equivalentResistanceOhm);
        // Avoid overflowing R1*R2 or 1/R when an equivalent is still representable.
        replacement = {
          kind: 'parallel', fromNodeId: from, toNodeId: to,
          equivalentResistanceOhm: small / (1 + small / large),
          children: [parallel, block],
        };
        removed = [parallel, block];
        break;
      }
      ends.set(to, block);
      for (const node of [block.fromNodeId, block.toNodeId]) {
        const edges = incident.get(node) ?? [];
        edges.push(block);
        incident.set(node, edges);
      }
    }

    if (!replacement) {
      for (const [node, edges] of incident) {
        if (node === source.positiveNodeId || node === source.negativeNodeId || edges.length !== 2) continue;
        const [first, second] = edges as [ReductionBlock, ReductionBlock];
        const firstEnd = otherEnd(first, node);
        const secondEnd = otherEnd(second, node);
        // Parallel edges have already been reduced; never turn a loop into a series path.
        if (firstEnd === secondEnd) continue;
        const forward = firstEnd < secondEnd;
        replacement = {
          kind: 'series', fromNodeId: forward ? firstEnd : secondEnd,
          toNodeId: forward ? secondEnd : firstEnd, junctionNodeId: node,
          equivalentResistanceOhm: first.equivalentResistanceOhm + second.equivalentResistanceOhm,
          children: forward ? [first, second] : [second, first],
        };
        removed = [first, second];
        break;
      }
    }

    if (!replacement || !removed) return unsupported();
    if (!hasReliableMagnitude(replacement.equivalentResistanceOhm)) {
      return numericalFailure();
    }
    blocks = blocks.filter((block) => block !== removed[0] && block !== removed[1]);
    blocks.push(replacement);
  }

  const root = blocks[0]!;
  const terminals = new Set([root.fromNodeId, root.toNodeId]);
  if (!terminals.has(source.positiveNodeId) || !terminals.has(source.negativeNodeId)) return unsupported();
  return { ok: true, value: root };
}
