import type { AssessmentResult, TaskSolution } from '../assessment';
import { quantityInfo } from '../tasks';
import type { Measurement, QuantityRef, TaskCategory } from '../tasks';

export function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (char) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char]!);
}
const number = new Intl.NumberFormat('de-CH', { useGrouping: false, maximumFractionDigits: 2 });
export function formatValue(value: number): string { return number.format(value); }
/** Escapes all text first; only the application's compact index notation becomes markup. */
export function notationMarkup(value: string): string {
  return escapeHtml(value)
    .replace(/\b([URIP])_(ges|\d+(?:,\d+)*)\b/g, '<i>$1</i><sub>$2</sub>')
    .replace(/\b([RG])(\d+)\b/g, '$1<sub>$2</sub>');
}
export function quantityLabel(ref: QuantityRef, category: TaskCategory): string {
  const index = (id: string): string => id.replace(/^R(?=\d)/, '');
  if (ref.groupIds) return `${quantityInfo[ref.quantity].symbol}_${ref.groupIds.map(index).join(',')}`;
  if (ref.componentId) return ref.quantity === 'resistance' ? ref.componentId : `${quantityInfo[ref.quantity].symbol}_${index(ref.componentId)}`;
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
export interface PresentedStep { readonly explanation: string; readonly rule: string; readonly substitution: string; readonly result: string }
/** Formats stored operands/results only; never solves a circuit or computes a reference. */
export function presentSolution(solution: TaskSolution, category: TaskCategory): readonly PresentedStep[] {
  if (solution.format === 'choice') return [];
  return solution.steps.map((step) => {
    const labels = step.inputs.map((input) => quantityLabel(input, category));
    const values = step.inputs.map(measurementText);
    const out = quantityLabel(step.output, category);
    let expression: string;
    let substitution: string;
    let explanation = '';
    switch (step.relation) {
      case 'ohms-law-voltage': case 'power':
        expression = `${labels[0]} · ${labels[1]}`; substitution = `${values[0]} · ${values[1]}`; break;
      case 'ohms-law-current': case 'ohms-law-resistance': case 'power-voltage': case 'power-current':
        expression = `${labels[0]} / ${labels[1]}`; substitution = `${values[0]} / ${values[1]}`; break;
      case 'series-resistance':
        explanation = 'Die Widerstände in Serie werden addiert.';
        expression = labels.join(' + '); substitution = values.join(' + '); break;
      case 'parallel-resistance':
        explanation = 'Für zwei parallele Widerstände gilt die Produkt-Summen-Beziehung.';
        expression = `(${labels[0]} · ${labels[1]}) / (${labels[0]} + ${labels[1]})`;
        substitution = `(${values[0]} · ${values[1]}) / (${values[0]} + ${values[1]})`; break;
      case 'equal-parallel-resistance':
        explanation = 'Bei gleichen parallelen Widerständen wird der Einzelwiderstand durch die Anzahl geteilt.';
        expression = `${labels[0]} / ${step.inputs.length} (gleiche Widerstände)`;
        substitution = `${values[0]} / ${step.inputs.length}`; break;
      case 'series-current':
        explanation = 'Durch die Bauteile dieses Serienpfads fliesst derselbe Strom.';
        expression = labels[0]; substitution = values[0]; break;
      case 'parallel-voltage':
        explanation = 'Zwischen denselben beiden Knoten liegt dieselbe Spannung an.';
        expression = labels[0]; substitution = values[0]; break;
      case 'voltage-difference':
        explanation = 'Die Quellenspannung teilt sich auf die beiden Teile der Serieschaltung auf.';
        expression = `${labels[0]} − ${labels[1]}`; substitution = `${values[0]} − ${values[1]}`; break;
    }
    if (step.output.groupIds) explanation = `Die Teilgruppe besteht aus ${step.output.groupIds.join(' und ')}. ${explanation}`;
    return { explanation, rule: `${out} = ${expression}`, substitution: `${out} = ${substitution}`, result: `${out} = ${measurementText(step.output)}` };
  });
}
