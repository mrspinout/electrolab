import type { Circuit, CircuitSolution } from '../engine';
import { quantityInfo } from '../tasks';
import type { Measurement, QuantityRef } from '../tasks';

/** Reads physical results; resistor parameters are givens from the validated model. */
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

export function isEntryValue(value: number): boolean {
  return Number.isFinite(value) && value > 0 && value <= 100 && Math.abs(value * 2 - Math.round(value * 2)) <= 1e-10;
}

export function measurement(ref: QuantityRef, value: number): Measurement {
  // Display noise is removed only after the complete pool and solution have been checked.
  return { ...ref, value: Math.round(value * 2) / 2, unit: quantityInfo[ref.quantity].unit };
}
