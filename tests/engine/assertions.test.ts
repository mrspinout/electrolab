import { expect, test } from 'vitest';
import { close } from './assertions';

test('a zero result must not pass as a tiny non-zero reference', () => {
  expect(() => close(0, 1e-155)).toThrow();
  expect(() => close(1e-155, 0)).toThrow();
});

test('relative comparison remains meaningful for tiny powers', () => {
  close(1e-300 * (1 + 1e-12), 1e-300);
  expect(() => close(1e-300 * 1.01, 1e-300)).toThrow();
});

test('cancellation residuals need the physical scale of their summands', () => {
  close(1e-162, 0, 1e-150);
  expect(() => close(1e-152, 0, 1e-150)).toThrow();
});
