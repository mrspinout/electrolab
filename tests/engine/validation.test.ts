import { describe, expect, test } from 'vitest';
import { analyzeCircuit } from '../../src/engine';
import type { Circuit, EngineError } from '../../src/engine';
import { makeCircuit } from './fixtures';
import { solution } from './assertions';

const valid = makeCircuit([['R1', 'p', '0', 6]]);

function failure(circuit: Circuit, category: EngineError['category'], code: EngineError['code']): EngineError {
  const result = analyzeCircuit(circuit);
  expect(result.ok).toBe(false);
  if (result.ok) throw new Error('Expected a failure.');
  expect(result.error.category).toBe(category);
  expect(result.error.code).toBe(code);
  expect(result.error.message.length).toBeGreaterThan(0);
  return result.error;
}

describe('invalid models and parameters', () => {
  test.each([0, -1, NaN, Infinity, -Infinity])('rejects resistance %s', (resistance) => {
    const error = failure(makeCircuit([['R1', 'p', '0', resistance]]), 'invalid-model', 'INVALID_RESISTANCE');
    expect(error.componentId).toBe('R1');
  });

  test.each([0, -1, NaN, Infinity, -Infinity])('rejects source voltage %s', (voltage) => {
    failure(makeCircuit([['R1', 'p', '0', 6]], voltage), 'invalid-model', 'INVALID_SOURCE_VOLTAGE');
  });

  test('rejects duplicate node IDs', () => {
    failure({ ...valid, nodes: [...valid.nodes, 'p'] }, 'invalid-model', 'DUPLICATE_NODE_ID');
  });

  test.each(['', '   '])('rejects empty node ID %j', (node) => {
    failure({ ...valid, nodes: [...valid.nodes, node] }, 'invalid-model', 'INVALID_NODE_ID');
  });

  test('rejects duplicate component IDs across component types', () => {
    failure({ ...valid, components: valid.components.map((component) => ({ ...component, id: 'same' })) },
      'invalid-model', 'DUPLICATE_COMPONENT_ID');
  });

  test('rejects an empty component ID', () => {
    failure(makeCircuit([['', 'p', '0', 6]]), 'invalid-model', 'INVALID_COMPONENT_ID');
  });

  test('rejects missing terminal nodes with context', () => {
    const error = failure({ ...valid, nodes: ['0'] }, 'invalid-model', 'MISSING_NODE');
    expect(error.nodeId).toBe('p');
    expect(error.componentId).toBe('V1');
  });

  test('requires a source', () => {
    failure({ ...valid, components: valid.components.filter((component) => component.kind !== 'voltageSource') },
      'invalid-model', 'MISSING_SOURCE');
    failure({ nodes: [], components: [] }, 'invalid-model', 'MISSING_SOURCE');
  });

  test('rejects a shorted ideal voltage source as inconsistent', () => {
    failure({ ...valid, components: valid.components.map((component) => component.kind === 'voltageSource'
      ? { ...component, positiveNodeId: '0' } : component) }, 'invalid-model', 'SOURCE_SHORT_CIRCUIT');
  });

  test('rejects disconnected components and unused declared nodes', () => {
    failure(makeCircuit([['R1', 'p', '0', 6], ['R2', 'x', 'y', 3]]), 'invalid-model', 'DISCONNECTED_CIRCUIT');
    failure({ ...valid, nodes: [...valid.nodes, 'unused'] }, 'invalid-model', 'DISCONNECTED_CIRCUIT');
  });
});

describe('valid configurations outside the supported topology class', () => {
  test('does not label a bridge network physically invalid', () => {
    for (const resistance of [100, 173]) {
      failure(makeCircuit([
        ['R1', 'p', 'a', 100], ['R2', 'a', '0', 100],
        ['R3', 'p', 'b', 100], ['R4', 'b', '0', 100], ['bridge', 'a', 'b', resistance],
      ]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
    }
    failure(makeCircuit([
      ['R1', 'p', 'a', 100], ['R2', 'a', '0', 200],
      ['R3', 'p', 'b', 300], ['R4', 'b', '0', 400], ['bridge', 'a', 'b', 500],
    ]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
  });

  test('rejects a network that becomes irreducible only after some reductions', () => {
    failure(makeCircuit([
      ['R1', 'p', 'a', 100], ['R2', 'a', '0', 200], ['R3', 'p', 'b', 300],
      ['R4', 'b', '0', 400], ['bridge1', 'a', 'c', 250], ['bridge2', 'c', 'b', 250],
    ]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
  });

  test('rejects open loads, dangling branches and bypassed resistors without silently discarding them', () => {
    failure(makeCircuit([]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
    failure(makeCircuit([['R1', 'p', 'a', 6]]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
    failure(makeCircuit([['R1', 'p', '0', 6], ['R2', 'p', 'a', 3]]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
    failure(makeCircuit([['R1', 'p', '0', 6], ['R2', 'p', 'p', 3]]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
    // A resistor loop attached at one node must not be mistaken for a powered series group.
    failure(makeCircuit([
      ['R1', 'p', '0', 6], ['R2', 'p', 'a', 3], ['R3', 'a', 'b', 3], ['R4', 'b', 'p', 3],
    ]), 'unsupported-topology', 'UNSUPPORTED_TOPOLOGY');
  });

  test('classifies two consistent series sources as unsupported', () => {
    failure({
      nodes: ['0', 'm', 'p'],
      components: [
        { id: 'V1', kind: 'voltageSource', positiveNodeId: 'p', negativeNodeId: 'm', voltageV: 6 },
        { id: 'V2', kind: 'voltageSource', positiveNodeId: 'm', negativeNodeId: '0', voltageV: 6 },
        { id: 'R1', kind: 'resistor', fromNodeId: 'p', toNodeId: '0', resistanceOhm: 6 },
      ],
    }, 'unsupported-topology', 'UNSUPPORTED_SOURCE_COUNT');
  });
});

describe('numerical range failures', () => {
  test('reports equivalent resistance overflow', () => {
    failure(makeCircuit([['R1', 'p', 'a', 1e308], ['R2', 'a', '0', 1e308]]),
      'numerical-failure', 'NUMERICAL_RANGE');
  });

  test.each([
    [1, 1e308], [1e200, 1e-200], [1, 1e-200],
  ])('reports current or power overflow/underflow for R=%s and U=%s', (resistance, voltage) => {
    failure(makeCircuit([['R1', 'p', '0', resistance]], voltage), 'numerical-failure', 'NUMERICAL_RANGE');
  });

  test('reports equivalent resistance underflow', () => {
    failure(makeCircuit([['R1', 'p', '0', Number.MIN_VALUE], ['R2', 'p', '0', Number.MIN_VALUE]], 1),
      'numerical-failure', 'NUMERICAL_RANGE');
  });
});

test('IDs that match object properties do not interfere with results', () => {
  const result = solution(makeCircuit([
    ['__proto__', 'p', 'constructor', 2], ['toString', 'constructor', '0', 4],
  ]));
  expect(Object.hasOwn(result.components, '__proto__')).toBe(true);
  expect(result.components.__proto__.voltageV).toBe(4);
  expect(result.nodeVoltagesV.constructor).toBe(8);
});
