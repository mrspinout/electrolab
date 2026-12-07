import { analyzeCircuit } from '../engine';
import type { Circuit, CircuitSolution } from '../engine';
import { sameQuantity } from '../tasks';
import type { Quantity, QuantityRef, Relation, SolutionStep } from '../tasks';
import { makeCircuit } from './templates';
import type { NumberCase } from './templates';
import { measurement, readQuantity } from './quantities';

interface Rule { readonly output: QuantityRef; readonly relation: Relation; readonly inputs: readonly QuantityRef[] }

/** A small dependency plan for the existing templates, not a second numerical solver. */
export function analysisSolution(data: NumberCase, circuit: Circuit, result: CircuitSolution, target: QuantityRef): readonly SolutionStep[] {
  const total = (quantity: Quantity): QuantityRef => ({ quantity });
  const part = (quantity: Quantity, componentId: string): QuantityRef => ({ quantity, componentId });
  const group = (quantity: Quantity): QuantityRef => ({ quantity, groupIds: ['R2', 'R3'] });
  const resistances = data.resistancesOhm.map((_, index) => part('resistance', `R${index + 1}`));
  const rules: Rule[] = [];
  const add = (output: QuantityRef, relation: Relation, ...inputs: QuantityRef[]): void => { rules.push({ output, relation, inputs }); };
  const mixed = data.topology === 'series-parallel' || data.topology === 'parallel-series';
  let groupResistance: number | undefined;
  if (mixed) {
    // The engine also supplies the equivalent resistance of the two-element group.
    // Its currents/voltages below are read from the original operating point.
    const subgroup = analyzeCircuit(makeCircuit({ ...data, topology: data.topology === 'series-parallel' ? 'parallel' : 'series',
      resistancesOhm: data.resistancesOhm.slice(1) }));
    if (!subgroup.ok) throw new Error('A validated exercise subgroup was rejected.');
    groupResistance = subgroup.value.equivalentResistanceOhm;
    add(group('resistance'), data.topology === 'series-parallel' ? 'parallel-resistance' : 'series-resistance', ...resistances.slice(1));
    add(total('resistance'), data.topology === 'series-parallel' ? 'series-resistance' : 'parallel-resistance', resistances[0], group('resistance'));
  } else if (data.topology !== 'single') {
    add(total('resistance'), data.topology === 'series' ? 'series-resistance'
      : resistances.length === 2 ? 'parallel-resistance' : 'equal-parallel-resistance', ...resistances);
  }
  add(total('current'), 'ohms-law-current', total('voltage'), data.topology === 'single' ? resistances[0] : total('resistance'));
  add(total('power'), 'power', total('voltage'), total('current'));

  if (data.topology === 'series-parallel') {
    add(group('voltage'), 'voltage-difference', total('voltage'), part('voltage', 'R1'));
  } else if (data.topology === 'parallel-series') {
    add(group('voltage'), 'parallel-voltage', total('voltage'));
    add(group('current'), 'ohms-law-current', group('voltage'), group('resistance'));
  }
  for (let index = 0; index < resistances.length; index++) {
    const id = `R${index + 1}`;
    const r = part('resistance', id), u = part('voltage', id), i = part('current', id);
    switch (data.topology) {
      case 'single': case 'series':
        add(i, 'series-current', total('current'));
        add(u, 'ohms-law-voltage', r, i); break;
      case 'parallel':
        add(u, 'parallel-voltage', total('voltage'));
        add(i, 'ohms-law-current', u, r); break;
      case 'series-parallel':
        if (index === 0) { add(i, 'series-current', total('current')); add(u, 'ohms-law-voltage', r, i); }
        else { add(u, 'parallel-voltage', group('voltage')); add(i, 'ohms-law-current', u, r); }
        break;
      case 'parallel-series':
        if (index === 0) { add(u, 'parallel-voltage', total('voltage')); add(i, 'ohms-law-current', u, r); }
        else { add(i, 'series-current', group('current')); add(u, 'ohms-law-voltage', r, i); }
        break;
    }
    add(part('power', id), 'power', u, i);
  }
  const read = (ref: QuantityRef): number => {
    if (!ref.groupIds) return readQuantity(circuit, result, ref);
    if (ref.quantity === 'resistance') return groupResistance!;
    return ref.quantity === 'voltage'
      ? data.topology === 'series-parallel' ? result.components.R2.voltageV : readQuantity(circuit, result, total('voltage'))
      : result.components.R2.currentA;
  };
  const known: QuantityRef[] = [total('voltage'), ...resistances];
  const steps: SolutionStep[] = [];
  const visit = (ref: QuantityRef): void => {
    if (known.some((item) => sameQuantity(item, ref))) return;
    const rule = rules.find((item) => sameQuantity(item.output, ref));
    if (!rule) throw new Error('Missing exercise solution dependency.');
    rule.inputs.forEach(visit);
    steps.push({ relation: rule.relation, inputs: rule.inputs.map((input) => measurement(input, read(input))), output: measurement(ref, read(ref)) });
    known.push(ref);
  };
  visit(target);
  return steps;
}
