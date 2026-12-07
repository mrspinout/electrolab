import { expect, test } from 'vitest';
import type { Circuit } from '../../src/engine';
import { layoutCircuit, renderCircuitSvg } from '../../src/renderer';
import type { CircuitLayout, Point } from '../../src/renderer';
import { circuitCases, makeCircuit } from '../../src/generator/templates';
import { allTasks } from '../generator/helpers';

type Segment = { nodeId: string; from: Point; to: Point };
const key = (point: Point): string => `${point.x},${point.y}`;
function onSegment(point: Point, segment: Segment): boolean {
  return segment.from.x === segment.to.x
    ? point.x === segment.from.x && point.y >= Math.min(segment.from.y, segment.to.y) && point.y <= Math.max(segment.from.y, segment.to.y)
    : point.y === segment.from.y && point.x >= Math.min(segment.from.x, segment.to.x) && point.x <= Math.max(segment.from.x, segment.to.x);
}
function crossing(first: Segment, second: Segment): boolean {
  if (onSegment(first.from, second) || onSegment(first.to, second) || onSegment(second.from, first) || onSegment(second.to, first)) return true;
  if ((first.from.x === first.to.x) === (second.from.x === second.to.x)) return false;
  const vertical = first.from.x === first.to.x ? first : second;
  const horizontal = vertical === first ? second : first;
  const point = { x: vertical.from.x, y: horizontal.from.y };
  return onSegment(point, vertical) && onSegment(point, horizontal);
}

/** Independently reconstruct the conductor geometry, excluding component bodies. */
function verifyGeometry(circuit: Circuit, layout: CircuitLayout): void {
  expect(layout.components).toHaveLength(circuit.components.length);
  expect(new Set(layout.components.map((item) => item.componentId)).size).toBe(circuit.components.length);
  const segments: Segment[] = [];
  const terminals = layout.components.flatMap((item) => [item.from, item.to]);
  for (const placement of layout.components) {
    const component = circuit.components.find((item) => item.id === placement.componentId)!;
    expect(placement.from.nodeId).toBe(component.kind === 'resistor' ? component.fromNodeId : component.positiveNodeId);
    expect(placement.to.nodeId).toBe(component.kind === 'resistor' ? component.toNodeId : component.negativeNodeId);
    expect(placement.from.x === placement.to.x || placement.from.y === placement.to.y).toBe(true);
    const x = (placement.from.x + placement.to.x) / 2;
    const y = (placement.from.y + placement.to.y) / 2;
    const length = Math.hypot(placement.to.x - placement.from.x, placement.to.y - placement.from.y);
    const dx = (placement.to.x - placement.from.x) / length;
    const dy = (placement.to.y - placement.from.y) / length;
    const half = component.kind === 'resistor' ? 26 : 27;
    segments.push(
      { nodeId: placement.from.nodeId, from: placement.from, to: { x: x - dx * half, y: y - dy * half } },
      { nodeId: placement.to.nodeId, from: placement.to, to: { x: x + dx * half, y: y + dy * half } },
    );
  }
  for (const wire of layout.wires) {
    for (let index = 1; index < wire.points.length; index++) segments.push({ nodeId: wire.nodeId, from: wire.points[index - 1], to: wire.points[index] });
  }
  for (const segment of segments) {
    expect(segment.from.x === segment.to.x || segment.from.y === segment.to.y).toBe(true);
    for (const port of terminals) if (onSegment(port, segment)) expect(port.nodeId).toBe(segment.nodeId);
  }
  for (let i = 0; i < segments.length; i++) {
    for (let j = i + 1; j < segments.length; j++) {
      if (segments[i].nodeId !== segments[j].nodeId) expect(crossing(segments[i], segments[j]), 'No accidental wire connection').toBe(false);
    }
  }
  const points = [...terminals, ...segments.flatMap((segment) => [segment.from, segment.to])];
  const parent = new Map(points.map((point) => [key(point), key(point)]));
  const find = (item: string): string => {
    let root = item;
    while (parent.get(root) !== root) root = parent.get(root)!;
    return root;
  };
  for (const segment of segments) {
    const attached = points.filter((point) => onSegment(point, segment));
    for (const point of attached) parent.set(find(key(point)), find(key(segment.from)));
  }
  for (const node of circuit.nodes) {
    const ports = terminals.filter((port) => port.nodeId === node);
    expect(ports.length).toBeGreaterThan(0);
    expect(new Set(ports.map((port) => find(key(port)))).size, `All terminals of ${node} are visibly connected`).toBe(1);
  }
  for (const point of points) {
    expect(point.x).toBeGreaterThanOrEqual(0); expect(point.y).toBeGreaterThanOrEqual(0);
    expect(point.x).toBeLessThanOrEqual(layout.width); expect(point.y).toBeLessThanOrEqual(layout.height);
  }
}

function verifyPolarity(svg: string, layout: CircuitLayout, sourceId: string): void {
  const placement = layout.components.find((component) => component.componentId === sourceId)!;
  const sourceGroup = svg.split(`data-component-id="${sourceId}"`)[1].split('</g>')[0];
  const signs = [...sourceGroup.matchAll(/<text x="([^"]+)" y="([^"]+)"[^>]*class="polarity">([^<]+)<\/text>/g)];
  expect(signs).toHaveLength(2);
  for (const sign of signs) {
    const target = sign[3] === '+' ? placement.from : placement.to;
    const opposite = target === placement.from ? placement.to : placement.from;
    const distance = (point: Point): number => Math.hypot(Number(sign[1]) - point.x, Number(sign[2]) - point.y);
    expect(distance(target)).toBeLessThan(distance(opposite));
  }
}

test.each(circuitCases)('correct connectivity and readable SVG structure for $id', (data) => {
  const circuit = makeCircuit(data);
  const result = renderCircuitSvg(circuit);
  expect(result.ok).toBe(true);
  if (!result.ok) throw new Error(result.error.message);
  expect(result.layout.topology).toBe(data.topology);
  verifyGeometry(circuit, result.layout);
  expect(result.svg).toContain('role="img"');
  expect(result.svg).toContain('<title'); expect(result.svg).toContain('<desc');
  expect(result.svg.match(/data-component-id=/g)).toHaveLength(circuit.components.length);
  expect(result.svg.match(/<rect /g)).toHaveLength(data.resistancesOhm.length + 1);
  expect(result.svg).toContain('class="voltage-source"');
  expect(result.svg).toContain('stroke-dasharray="4 4"');
  expect(result.svg).toContain('>G<tspan baseline-shift="sub" font-size="14">1</tspan>');
  expect(result.svg).toContain('data-component-id="V1"');
  expect(result.svg).toContain('G1:');
  expect(result.svg).not.toContain('>V1<');
  verifyPolarity(result.svg, result.layout, 'V1');
  if (data.topology === 'parallel' || data.topology === 'parallel-series') {
    expect(result.layout.wires).toHaveLength(2);
    for (const wire of result.layout.wires) {
      expect(wire.points).toHaveLength(2);
      expect(wire.points[0].y).toBe(wire.points[1].y);
    }
    for (const placement of result.layout.components) expect(placement.from.x).toBe(placement.to.x);
  }
  for (const path of result.svg.matchAll(/<path[^>]+>/g)) expect(path[0]).toContain('fill="none"');
  expect(result.svg).not.toMatch(/referenceSI|powerW|currentA|<script|foreignObject/);
});

test.each(circuitCases)('connectivity survives reversed terminals, source polarity and non-order-preserving IDs: $id', (data) => {
  const original = makeCircuit(data);
  const nodeIds = new Map([...original.nodes].sort().map((node, index, array) => [node, `node-${array.length - index}`]));
  const circuit: Circuit = {
    nodes: [...original.nodes].reverse().map((node) => nodeIds.get(node)!),
    components: [...original.components].reverse().map((component, index) => component.kind === 'resistor' ? {
      ...component, id: `device-${index}`, fromNodeId: nodeIds.get(component.toNodeId)!, toNodeId: nodeIds.get(component.fromNodeId)!,
    } : { ...component, id: 'supply', positiveNodeId: nodeIds.get(component.negativeNodeId)!, negativeNodeId: nodeIds.get(component.positiveNodeId)! }),
  };
  const result = renderCircuitSvg(circuit);
  if (!result.ok) throw new Error(result.error.message);
  verifyGeometry(circuit, result.layout);
  verifyPolarity(result.svg, result.layout, 'supply');
});

test.each(circuitCases)('parametrized spacing preserves geometry: $id', (data) => {
  const circuit = makeCircuit(data);
  const result = layoutCircuit(circuit, { rowGap: 145, branchSpan: 390 });
  if (!result.ok) throw new Error(result.error.message);
  verifyGeometry(circuit, result.layout);
});

test.each(allTasks.filter((task) => task.format === 'numeric' && task.learner.circuit))('renderer receives no numerical reference for $learner.id', (task) => {
  if (task.format !== 'numeric' || !task.learner.circuit) throw new Error('Expected a circuit task.');
  const rendered = renderCircuitSvg(task.learner.circuit);
  expect(rendered.ok).toBe(true);
  if (!rendered.ok) return;
  // The SVG only labels model parameters. Target and helper results are not passed in.
  const values = [...rendered.svg.matchAll(/class="device-value">([^<]+)</g)].map((match) => match[1]);
  expect(values).toHaveLength(task.learner.circuit.components.length);
  expect(values.every((value) => value.endsWith(' Ω') || value.endsWith(' V'))).toBe(true);
});

test('invalid models, unsupported layouts and unsafe spacing are explicit errors', () => {
  const valid = makeCircuit(circuitCases[0]);
  expect(layoutCircuit(valid, { rowGap: 0 })).toMatchObject({ ok: false, error: { code: 'INVALID_LAYOUT_OPTIONS' } });
  expect(layoutCircuit(valid, { branchSpan: Infinity })).toMatchObject({ ok: false, error: { code: 'INVALID_LAYOUT_OPTIONS' } });
  expect(layoutCircuit({ ...valid, nodes: ['0'] })).toMatchObject({ ok: false, error: { code: 'INVALID_CIRCUIT' } });
  expect(layoutCircuit({ ...valid, components: valid.components.map((component) => component.kind === 'resistor' ? { ...component, resistanceOhm: 0 } : component) }))
    .toMatchObject({ ok: false, error: { code: 'INVALID_CIRCUIT' } });
  expect(layoutCircuit({ nodes: ['p', '0', 'a'], components: [valid.components[0], { id: 'R1', kind: 'resistor', fromNodeId: 'p', toNodeId: 'a', resistanceOhm: 2 }] }))
    .toMatchObject({ ok: false, error: { code: 'UNSUPPORTED_LAYOUT' } });
});

test('labels and attribute IDs are escaped without mutating the model', () => {
  const circuit: Circuit = { nodes: ['p', '0'], components: [
    { id: 'V<&"', kind: 'voltageSource', positiveNodeId: 'p', negativeNodeId: '0', voltageV: 12 },
    { id: 'R<script>', kind: 'resistor', fromNodeId: 'p', toNodeId: '0', resistanceOhm: 6 },
  ] };
  const before = structuredClone(circuit);
  const result = renderCircuitSvg(circuit, { idPrefix: 'test"' });
  if (!result.ok) throw new Error(result.error.message);
  expect(result.svg).toContain('R&lt;script&gt;');
  expect(result.svg).toContain('V&lt;&amp;&quot;');
  expect(result.svg).not.toContain('<script>');
  expect(circuit).toEqual(before);
});

test('small given values remain visible without display rounding to zero', () => {
  const result = renderCircuitSvg({ nodes: ['p', '0'], components: [
    { id: 'V1', kind: 'voltageSource', positiveNodeId: 'p', negativeNodeId: '0', voltageV: 0.0001 },
    { id: 'R1', kind: 'resistor', fromNodeId: 'p', toNodeId: '0', resistanceOhm: 0.0002 },
  ] });
  if (!result.ok) throw new Error(result.error.message);
  expect(result.svg).toContain('0.0001 V');
  expect(result.svg).toContain('0.0002 Ω');
});
