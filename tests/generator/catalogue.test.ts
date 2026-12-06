import { expect, test } from 'vitest';
import { knowledgeCatalogue } from '../../src/generator/catalogue';

// Independent factual reference, kept separate from production quantity metadata.
const facts = {
  voltage: { name: 'Spannung', symbol: 'U', unit: 'Volt', unitSymbol: 'V' },
  current: { name: 'Stromstärke', symbol: 'I', unit: 'Ampere', unitSymbol: 'A' },
  resistance: { name: 'Widerstand', symbol: 'R', unit: 'Ohm', unitSymbol: 'Ω' },
  power: { name: 'elektrische Leistung', symbol: 'P', unit: 'Watt', unitSymbol: 'W' },
} as const;
const formulas: Readonly<Record<string, string>> = {
  'ohm-u': 'U = R · I', 'ohm-i': 'I = U / R', 'ohm-r': 'R = U / I',
  'power-p': 'P = U · I', 'power-u': 'U = P / I', 'power-i': 'I = P / U',
};

test.each(knowledgeCatalogue)('unambiguous and factually correct knowledge entry: $id', (entry) => {
  expect(entry.options).toHaveLength(4);
  expect(new Set(entry.options.map((option) => option.id)).size).toBe(entry.options.length);
  expect(new Set(entry.options.map((option) => option.text)).size).toBe(entry.options.length);
  const correct = entry.options.filter((option) => option.id === entry.correctOptionId);
  expect(correct).toHaveLength(1);
  expect(entry.explanation.length).toBeGreaterThan(10);
  if (entry.topic === 'formula') {
    expect(correct[0].text).toBe(formulas[entry.id]);
    expect(entry.prompt).not.toContain('=');
  } else if (entry.topic === 'law') {
    expect(correct[0].text).toBe(entry.id === 'series-current'
      ? 'Durch alle Widerstände fliesst derselbe Strom.' : 'An allen Widerständen liegt die Quellenspannung an.');
  } else {
    const field = ({ 'quantity-name': 'name', 'formula-symbol': 'symbol', 'unit-name': 'unit', 'unit-symbol': 'unitSymbol' } as const)[entry.topic];
    expect(correct[0].text).toBe(facts[entry.quantity!][field]);
    expect(new Set(entry.options.map((option) => option.text))).toEqual(new Set(Object.values(facts).map((fact) => fact[field])));
  }
});

test('all four concepts are covered separately for all four physical quantities', () => {
  for (const quantity of Object.keys(facts)) {
    expect(new Set(knowledgeCatalogue.filter((entry) => entry.quantity === quantity).map((entry) => entry.topic)))
      .toEqual(new Set(quantity === 'voltage' || quantity === 'current'
        ? ['quantity-name', 'formula-symbol', 'unit-name', 'unit-symbol', 'formula', 'law']
        : ['quantity-name', 'formula-symbol', 'unit-name', 'unit-symbol', 'formula']));
  }
});
