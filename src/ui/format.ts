import type { AssessmentResult, TaskSolution } from '../assessment';
import { quantityInfo } from '../tasks';
import type { Measurement, QuantityRef, TaskCategory } from '../tasks';

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
}
const number = new Intl.NumberFormat('de-CH', { useGrouping: false, maximumFractionDigits: 2 });
export function formatValue(value: number): string { return number.format(value); }
export function quantityLabel(ref: QuantityRef, category: TaskCategory): string {
  if (ref.componentId) return ref.quantity === 'resistance' ? ref.componentId : `${quantityInfo[ref.quantity].symbol}(${ref.componentId})`;
  return `${quantityInfo[ref.quantity].symbol}${category === 'circuit-calculation' && ref.quantity !== 'voltage' ? '_ges' : ''}`;
}
export function measurementText(measurement: Measurement): string { return `${formatValue(measurement.value)} ${measurement.unit}`; }

export function feedbackText(result: AssessmentResult, format: 'numeric' | 'choice'): { title: string; detail: string } {
  if (result.status === 'correct') return { title: 'Richtig.', detail: 'Ihre Antwort stimmt.' };
  if (result.status === 'incorrect') return { title: 'Noch nicht richtig.', detail: `Überprüfen Sie Ihre ${format === 'numeric' ? 'Rechnung' : 'Auswahl'} und versuchen Sie es erneut.` };
  if (result.code === 'EMPTY_INPUT') return { title: 'Eine Angabe fehlt.', detail: format === 'numeric' ? 'Geben Sie einen Zahlenwert ein.' : 'Wählen Sie eine Antwort aus.' };
  if (result.code === 'NON_FINITE_NUMBER') return { title: 'Eingabe prüfen.', detail: 'Geben Sie einen endlichen Zahlenwert ein.' };
  return { title: 'Eingabe prüfen.', detail: format === 'numeric'
    ? 'Geben Sie nur eine Dezimalzahl ein, ohne Einheit oder Rechenausdruck.' : 'Wählen Sie eine der angegebenen Antworten aus.' };
}
export interface PresentedStep { readonly rule: string; readonly substitution: string; readonly result: string }
/** Formats stored operands/results only; never solves a circuit or computes a reference. */
export function presentSolution(solution: TaskSolution, category: TaskCategory): readonly PresentedStep[] {
  if (solution.format === 'choice') return [];
  return solution.steps.map((step) => {
    const labels = step.inputs.map((input) => quantityLabel(input, category));
    const values = step.inputs.map(measurementText);
    const out = quantityLabel(step.output, category);
    let expression: string;
    let substitution: string;
    switch (step.relation) {
      case 'ohms-law-voltage': case 'power':
        expression = `${labels[0]} · ${labels[1]}`; substitution = `${values[0]} · ${values[1]}`; break;
      case 'ohms-law-current': case 'ohms-law-resistance': case 'power-voltage': case 'power-current':
        expression = `${labels[0]} / ${labels[1]}`; substitution = `${values[0]} / ${values[1]}`; break;
      case 'series-resistance': expression = labels.join(' + '); substitution = values.join(' + '); break;
      case 'parallel-resistance':
        expression = `(${labels[0]} · ${labels[1]}) / (${labels[0]} + ${labels[1]})`;
        substitution = `(${values[0]} · ${values[1]}) / (${values[0]} + ${values[1]})`; break;
      case 'equal-parallel-resistance':
        expression = `${labels[0]} / ${step.inputs.length} (gleiche Widerstände)`;
        substitution = `${values[0]} / ${step.inputs.length}`; break;
    }
    return { rule: `${out} = ${expression}`, substitution: `${out} = ${substitution}`, result: `${out} = ${measurementText(step.output)}` };
  });
}
