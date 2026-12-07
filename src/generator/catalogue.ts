import { quantityInfo } from '../tasks';
import type { ChoiceContent, Quantity } from '../tasks';

export interface KnowledgeEntry {
  readonly id: string;
  readonly topic: 'quantity-name' | 'formula-symbol' | 'unit-name' | 'unit-symbol' | 'formula' | 'law';
  readonly quantity?: Quantity;
  readonly prompt: string;
  readonly options: ChoiceContent['options'];
  readonly correctOptionId: string;
  readonly explanation: string;
}

const quantities = Object.keys(quantityInfo) as Quantity[];
const facts: KnowledgeEntry[] = quantities.flatMap((quantity) => {
  const info = quantityInfo[quantity];
  return [
    {
      id: `${quantity}-name`, topic: 'quantity-name' as const, quantity,
      prompt: `Welche physikalische Grösse wird mit dem Formelzeichen ${info.symbol} bezeichnet?`,
      options: quantities.map((id) => ({ id, text: quantityInfo[id].name })),
      correctOptionId: quantity,
      explanation: `${info.symbol} ist das Formelzeichen für ${info.name}.`,
    },
    {
      id: `${quantity}-symbol`, topic: 'formula-symbol' as const, quantity,
      prompt: `Welches Formelzeichen bezeichnet die physikalische Grösse «${info.name}»?`,
      options: quantities.map((id) => ({ id, text: quantityInfo[id].symbol })),
      correctOptionId: quantity,
      explanation: `Die Grösse «${info.name}» wird mit ${info.symbol} bezeichnet.`,
    },
    {
      id: `${quantity}-unit-name`, topic: 'unit-name' as const, quantity,
      prompt: `Wie heisst die SI-Einheit der physikalischen Grösse «${info.name}»?`,
      options: quantities.map((id) => ({ id, text: quantityInfo[id].unitName })),
      correctOptionId: quantity,
      explanation: `${info.unitName} ist die SI-Einheit für ${info.name}.`,
    },
    {
      id: `${quantity}-unit-symbol`, topic: 'unit-symbol' as const, quantity,
      prompt: `Welches Einheitenzeichen gehört zur Einheit «${info.unitName}»?`,
      options: quantities.map((id) => ({ id, text: quantityInfo[id].unit })),
      correctOptionId: quantity,
      explanation: `Das Einheitenzeichen für ${info.unitName} ist ${info.unit}.`,
    },
  ];
});

const formulaData: readonly (readonly [string, Quantity, string, readonly string[]])[] = [
  ['ohm-u', 'voltage', 'Welche Formel des ohmschen Gesetzes ist nach der Spannung aufgelöst?', ['U = R · I', 'U = R / I', 'U = I / R', 'U = R + I']],
  ['ohm-i', 'current', 'Welche Formel des ohmschen Gesetzes ist nach der Stromstärke aufgelöst?', ['I = U / R', 'I = U · R', 'I = R / U', 'I = U + R']],
  ['ohm-r', 'resistance', 'Welche Formel des ohmschen Gesetzes ist nach dem Widerstand aufgelöst?', ['R = U / I', 'R = U · I', 'R = I / U', 'R = U + I']],
  ['power-p', 'power', 'Welche Formel berechnet die elektrische Leistung aus Spannung und Stromstärke?', ['P = U · I', 'P = U / I', 'P = I / U', 'P = U + I']],
  ['power-u', 'voltage', 'Welche Formel berechnet die Spannung aus elektrischer Leistung und Stromstärke?', ['U = P / I', 'U = P · I', 'U = I / P', 'U = P + I']],
  ['power-i', 'current', 'Welche Formel berechnet die Stromstärke aus elektrischer Leistung und Spannung?', ['I = P / U', 'I = P · U', 'I = U / P', 'I = P + U']],
];

const formulas: KnowledgeEntry[] = formulaData.map(([id, quantity, prompt, options]) => ({
  id, topic: 'formula', quantity, prompt,
  // Formula text is also a stable semantic key; no globally correct option ID.
  options: options.map((text) => ({ id: text, text })),
  correctOptionId: options[0], explanation: `Die gesuchte Beziehung lautet ${options[0]}.`,
}));

export const knowledgeCatalogue: readonly KnowledgeEntry[] = [
  ...facts, ...formulas,
  {
    id: 'series-current', topic: 'law', quantity: 'current',
    prompt: 'Was gilt für den Strom durch die Widerstände einer reinen Serieschaltung mit mindestens zwei Widerständen?',
    options: [
      { id: 'same', text: 'Durch alle Widerstände fliesst derselbe Strom.' },
      { id: 'split', text: 'Der Strom teilt sich an jedem Widerstand auf.' },
      { id: 'voltage', text: 'An allen Widerständen liegt unabhängig von ihren Werten dieselbe Spannung an.' },
      { id: 'sum', text: 'Der Gesamtstrom ist die Summe der Ströme durch die einzelnen Widerstände.' },
    ],
    correctOptionId: 'same', explanation: 'Die Serieschaltung hat einen gemeinsamen Strompfad. Durch alle Widerstände fliesst derselbe Strom.',
  },
  {
    id: 'parallel-voltage', topic: 'law', quantity: 'voltage',
    prompt: 'Was gilt für die Spannung an den Widerständen einer reinen Parallelschaltung an einer idealen Spannungsquelle?',
    options: [
      { id: 'same', text: 'An allen Widerständen liegt die Quellenspannung an.' },
      { id: 'sum', text: 'Die Spannungen an den Widerständen addieren sich zur Quellenspannung.' },
      { id: 'smallest', text: 'Nur am kleinsten Widerstand liegt die volle Quellenspannung an.' },
      { id: 'larger', text: 'An einem grösseren Widerstand liegt immer eine grössere Spannung an.' },
    ],
    correctOptionId: 'same', explanation: 'Die parallelen Widerstände sind mit denselben zwei Knoten verbunden. An ihnen liegt dieselbe Spannung an.',
  },
];
