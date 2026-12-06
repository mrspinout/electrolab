export type ParseResult =
  | { readonly ok: true; readonly value: number }
  | { readonly ok: false; readonly code: 'EMPTY_INPUT' | 'INVALID_NUMBER' | 'NON_FINITE_NUMBER' };

export function parseNumericInput(text: string): ParseResult {
  const trimmed = text.trim();
  if (trimmed === '') return { ok: false, code: 'EMPTY_INPUT' };
  // Full-string parsing: no grouping, units, expressions, exponent or partial parse.
  if (!/^[+-]?(?:\d+(?:[.,]\d+)?|[.,]\d+)$/.test(trimmed)) return { ok: false, code: 'INVALID_NUMBER' };
  const value = Number(trimmed.replace(',', '.'));
  return Number.isFinite(value) ? { ok: true, value } : { ok: false, code: 'NON_FINITE_NUMBER' };
}
