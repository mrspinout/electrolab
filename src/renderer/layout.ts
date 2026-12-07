import type { Circuit, Resistor, VoltageSource } from '../engine';

export interface Point { readonly x: number; readonly y: number }
export interface Terminal extends Point { readonly nodeId: string }
export interface ComponentPlacement {
  readonly componentId: string;
  /** Resistor: from/to. Source: positive/negative, including reversed polarity. */
  readonly from: Terminal;
  readonly to: Terminal;
}
export interface Wire { readonly nodeId: string; readonly points: readonly Point[] }
export interface CircuitLayout {
  readonly width: number;
  readonly height: number;
  readonly topology: 'single' | 'series' | 'parallel' | 'series-parallel' | 'parallel-series';
  readonly components: readonly ComponentPlacement[];
  readonly wires: readonly Wire[];
  readonly junctions: readonly Terminal[];
}
export interface LayoutOptions { readonly rowGap?: number; readonly branchSpan?: number }
export type LayoutResult =
  | { readonly ok: true; readonly layout: CircuitLayout }
  | { readonly ok: false; readonly error: { readonly code: 'INVALID_LAYOUT_OPTIONS' | 'INVALID_CIRCUIT' | 'UNSUPPORTED_LAYOUT'; readonly message: string } };

function connects(resistor: Resistor, first: string, second: string): boolean {
  return (resistor.fromNodeId === first && resistor.toNodeId === second) ||
    (resistor.fromNodeId === second && resistor.toNodeId === first);
}
function other(resistor: Resistor, node: string): string {
  return resistor.fromNodeId === node ? resistor.toNodeId : resistor.fromNodeId;
}
function chain(resistors: readonly Resistor[], start: string, end: string): Resistor[] | undefined {
  const remaining = new Set(resistors);
  const ordered: Resistor[] = [];
  let current = start;
  while (remaining.size > 0 && current !== end) {
    const candidates = [...remaining].filter((r) => r.fromNodeId === current || r.toNodeId === current);
    if (candidates.length !== 1) return undefined;
    const resistor = candidates[0];
    remaining.delete(resistor);
    ordered.push(resistor);
    current = other(resistor, current);
  }
  return remaining.size === 0 && current === end ? ordered : undefined;
}

export function layoutCircuit(circuit: Circuit, options: LayoutOptions = {}): LayoutResult {
  const gap = options.rowGap ?? 110;
  const span = options.branchSpan ?? 300;
  const fail = (code: 'INVALID_LAYOUT_OPTIONS' | 'INVALID_CIRCUIT' | 'UNSUPPORTED_LAYOUT', message: string): LayoutResult => ({ ok: false, error: { code, message } });
  if (!Number.isFinite(gap) || gap < 100 || gap > 300 || !Number.isFinite(span) || span < 280 || span > 700) {
    return fail('INVALID_LAYOUT_OPTIONS', 'Row gap must be 100–300 and branch span 280–700 SVG units.');
  }
  const sources = circuit.components.filter((c): c is VoltageSource => c.kind === 'voltageSource');
  const resistors = circuit.components.filter((c): c is Resistor => c.kind === 'resistor')
    .sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  const nodes = new Set(circuit.nodes);
  const ids = new Set(circuit.components.map((c) => c.id));
  if (sources.length !== 1 || nodes.size !== circuit.nodes.length || ids.size !== circuit.components.length ||
      circuit.nodes.some((node) => node.trim() === '') || circuit.components.some((c) => c.id.trim() === '')) {
    return fail('INVALID_CIRCUIT', 'A drawing needs unique IDs, declared nodes and exactly one source.');
  }
  const source = sources[0];
  const usedNodes = new Set<string>();
  for (const component of circuit.components) {
    const [from, to, value] = component.kind === 'resistor'
      ? [component.fromNodeId, component.toNodeId, component.resistanceOhm] as const
      : [component.positiveNodeId, component.negativeNodeId, component.voltageV] as const;
    if (!nodes.has(from) || !nodes.has(to) || from === to || !Number.isFinite(value) || value <= 0) {
      return fail('INVALID_CIRCUIT', 'Drawing parameters and component terminals must be valid.');
    }
    usedNodes.add(from); usedNodes.add(to);
  }
  if (usedNodes.size !== nodes.size) return fail('INVALID_CIRCUIT', 'Unused declared nodes cannot be drawn.');
  if (resistors.length < 1 || resistors.length > 4) return fail('UNSUPPORTED_LAYOUT', 'Templates support one to four resistors.');

  const components: ComponentPlacement[] = [];
  const wires: Wire[] = [];
  const junctions: Terminal[] = [];
  const point = (x: number, y: number): Point => ({ x, y });
  const wire = (nodeId: string, ...points: Point[]): void => { wires.push({ nodeId, points }); };
  const dot = (nodeId: string, x: number, y: number): void => { junctions.push({ nodeId, x, y }); };
  const place = (component: Resistor | VoltageSource, firstNode: string, first: Point, secondNode: string, second: Point): void => {
    const forward = (component.kind === 'resistor' ? component.fromNodeId : component.positiveNodeId) === firstNode;
    components.push({ componentId: component.id,
      from: { ...(forward ? first : second), nodeId: forward ? firstNode : secondNode },
      to: { ...(forward ? second : first), nodeId: forward ? secondNode : firstNode },
    });
  };
  const finish = (topology: CircuitLayout['topology'], width: number, height: number): LayoutResult => ({
    ok: true, layout: { topology, width, height, components, wires, junctions },
  });
  const p = source.positiveNodeId;
  const n = source.negativeNodeId;
  const top = 70;
  const sourceX = 80;

  const ordered = chain(resistors, p, n);
  if (ordered) {
    const bottom = top + gap * ordered.length;
    const resistorX = sourceX + span;
    place(source, p, point(sourceX, top), n, point(sourceX, bottom));
    wire(p, point(sourceX, top), point(resistorX, top));
    wire(n, point(sourceX, bottom), point(resistorX, bottom));
    let node = p;
    ordered.forEach((resistor, index) => {
      const next = other(resistor, node);
      place(resistor, node, point(resistorX, top + index * gap), next, point(resistorX, top + (index + 1) * gap));
      node = next;
    });
    return finish(ordered.length === 1 ? 'single' : 'series', resistorX + 180, bottom + 70);
  }

  if (resistors.every((r) => connects(r, p, n))) {
    const left = 210;
    const right = left + span;
    const firstRow = 130;
    const lastRow = firstRow + gap * (resistors.length - 1);
    const bottom = lastRow + 70;
    place(source, p, point(sourceX, top), n, point(sourceX, bottom));
    wire(p, point(sourceX, top), point(left, top), point(left, lastRow));
    wire(n, point(sourceX, bottom), point(right, bottom), point(right, firstRow));
    resistors.forEach((resistor, index) => {
      const y = firstRow + gap * index;
      place(resistor, p, point(left, y), n, point(right, y));
      if (index < resistors.length - 1) dot(p, left, y);
      if (index > 0) dot(n, right, y);
    });
    return finish('parallel', right + 80, bottom + 65);
  }

  if (resistors.length === 3) {
    // Try both source polarities: the serial feeder may also be at the minus pole.
    for (const [upper, lower] of [[p, n], [n, p]]) {
      const feeder = resistors.find((r) => {
        if (r.fromNodeId !== upper && r.toNodeId !== upper) return false;
        const middle = other(r, upper);
        return middle !== lower && resistors.filter((item) => item !== r).every((item) => connects(item, middle, lower));
      });
      if (!feeder) continue;
      const middle = other(feeder, upper);
      const branches = resistors.filter((r) => r !== feeder);
      const left = 300;
      const right = left + span * 2 / 3;
      const branchTop = top + gap;
      const bottom = branchTop + gap * 2;
      place(source, upper, point(sourceX, top), lower, point(sourceX, bottom));
      place(feeder, upper, point(200, top), middle, point(right, top));
      wire(upper, point(sourceX, top), point(200, top));
      wire(middle, point(right, top), point(right, branchTop), point(left, branchTop));
      wire(lower, point(sourceX, bottom), point(right, bottom));
      place(branches[0], middle, point(left, branchTop), lower, point(left, bottom));
      place(branches[1], middle, point(right, branchTop), lower, point(right, bottom));
      dot(middle, right, branchTop); dot(lower, left, bottom);
      return finish('series-parallel', right + 180, bottom + 70);
    }

    const direct = resistors.find((r) => connects(r, p, n));
    const serial = direct ? chain(resistors.filter((r) => r !== direct), p, n) : undefined;
    if (direct && serial?.length === 2) {
      const middle = other(serial[0], p);
      const left = 210;
      const right = left + span;
      const center = (left + right) / 2;
      const firstRow = 140;
      const secondRow = firstRow + 2 * gap;
      const bottom = secondRow + 70;
      place(source, p, point(sourceX, top), n, point(sourceX, bottom));
      wire(p, point(sourceX, top), point(left, top), point(left, secondRow));
      wire(n, point(sourceX, bottom), point(right, bottom), point(right, firstRow));
      place(direct, p, point(left, firstRow), n, point(right, firstRow));
      place(serial[0], p, point(left, secondRow), middle, point(center, secondRow));
      place(serial[1], middle, point(center, secondRow), n, point(right, secondRow));
      dot(p, left, firstRow); dot(n, right, secondRow);
      return finish('parallel-series', right + 80, bottom + 70);
    }
  }
  return fail('UNSUPPORTED_LAYOUT', 'This network does not match a supported drawing template.');
}
