import type { Circuit } from '../engine';
import { layoutCircuit } from './layout';
import type { CircuitLayout, LayoutOptions } from './layout';

export interface SvgOptions extends LayoutOptions { readonly idPrefix?: string }
export type SvgResult =
  | { readonly ok: true; readonly svg: string; readonly layout: CircuitLayout }
  | Exclude<ReturnType<typeof layoutCircuit>, { ok: true }>;

function escape(value: string | number): string {
  return String(value).replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[char]!);
}
// Given parameters must not silently become zero or change through display rounding.
const parameterText = (value: number): string => String(value);

/** Receives only a fully given circuit, never an engine solution or assessment. */
export function renderCircuitSvg(circuit: Circuit, options: SvgOptions = {}): SvgResult {
  const result = layoutCircuit(circuit, options);
  if (!result.ok) return result;
  const { layout } = result;
  const prefix = (options.idPrefix ?? 'electrolab-circuit').replace(/[^a-zA-Z0-9_-]/g, '-') || 'electrolab-circuit';
  const lines: string[] = [];
  const line = (x1: number, y1: number, x2: number, y2: number): string => `<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}"/>`;
  const text = (x: number, y: number, content: string, anchor = 'start', className = ''): string =>
    `<text x="${x}" y="${y}" text-anchor="${anchor}" class="${className}">${escape(content)}</text>`;
  for (const wire of layout.wires) {
    const route = wire.points.map((point, index) => `${index ? 'L' : 'M'} ${point.x} ${point.y}`).join(' ');
    lines.push(`<path data-node-id="${escape(wire.nodeId)}" d="${route}" fill="none"/>`);
  }
  for (const placement of layout.components) {
    const component = circuit.components.find((item) => item.id === placement.componentId)!;
    const { from, to } = placement;
    const x = (from.x + to.x) / 2;
    const y = (from.y + to.y) / 2;
    const length = Math.hypot(to.x - from.x, to.y - from.y);
    const dx = (to.x - from.x) / length;
    const dy = (to.y - from.y) / length;
    const half = component.kind === 'resistor' ? 26 : 27;
    const horizontal = from.y === to.y;
    const unit = component.kind === 'resistor' ? 'Ω' : 'V';
    const value = component.kind === 'resistor' ? component.resistanceOhm : component.voltageV;
    lines.push(`<g data-component-id="${escape(component.id)}" data-from-node="${escape(from.nodeId)}" data-to-node="${escape(to.nodeId)}">`);
    lines.push(line(from.x, from.y, x - dx * half, y - dy * half));
    lines.push(line(x + dx * half, y + dy * half, to.x, to.y));
    if (component.kind === 'resistor') {
      lines.push(`<rect x="${x - (horizontal ? half : 12)}" y="${y - (horizontal ? 12 : half)}" width="${horizontal ? half * 2 : 24}" height="${horizontal ? 24 : half * 2}" fill="white"/>`);
    } else {
      lines.push(`<circle cx="${x}" cy="${y}" r="27" fill="white"/>`);
      lines.push(text(x - dx * 11, y - dy * 11 + 6, '+', 'middle', 'polarity'));
      lines.push(text(x + dx * 11, y + dy * 11 + 6, '−', 'middle', 'polarity'));
    }
    if (horizontal && component.kind === 'resistor') {
      lines.push(text(x, y - 26, component.id, 'middle', 'device-label'));
      lines.push(text(x, y + 42, `${parameterText(value)} ${unit}`, 'middle', 'device-value'));
    } else {
      lines.push(text(x + 40, y - 6, component.id, 'start', 'device-label'));
      lines.push(text(x + 40, y + 21, `${parameterText(value)} ${unit}`, 'start', 'device-value'));
    }
    lines.push('</g>');
  }
  for (const dot of layout.junctions) lines.push(`<circle class="junction" data-node-id="${escape(dot.nodeId)}" cx="${dot.x}" cy="${dot.y}" r="4" fill="currentColor"/>`);
  const description = circuit.components.map((component) => component.kind === 'resistor'
    ? `${component.id}: ${parameterText(component.resistanceOhm)} Ω zwischen ${component.fromNodeId} und ${component.toNodeId}.`
    : `${component.id}: ${parameterText(component.voltageV)} V, Pluspol ${component.positiveNodeId}, Minuspol ${component.negativeNodeId}.`).join(' ');
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" class="circuit-svg" viewBox="0 0 ${layout.width} ${layout.height}" role="img" aria-labelledby="${prefix}-title ${prefix}-desc" focusable="false">
<title id="${prefix}-title">Gleichstrom-Widerstandsschaltung</title>
<desc id="${prefix}-desc">${escape(description)}</desc>
<style>.circuit-svg{color:#203b42;font-family:system-ui,sans-serif}.circuit-svg path,.circuit-svg line,.circuit-svg rect,.circuit-svg circle{stroke:currentColor;stroke-width:2.5;stroke-linecap:square;stroke-linejoin:miter}.circuit-svg .junction{stroke:none}.circuit-svg text{fill:currentColor;stroke:none;font-size:20px}.circuit-svg .device-label{font-weight:650}.circuit-svg .device-value{font-size:19px}.circuit-svg .polarity{font-size:19px}</style>
${lines.join('\n')}</svg>`;
  return { ok: true, svg, layout };
}
