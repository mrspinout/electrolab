import type { Result } from './types';

// Subnormal values can have arbitrarily poor relative precision. Reject them
// conservatively, even when an individual calculation could still be accurate.
const MIN_NORMAL = 2 ** -1022;
const RELATIVE_TOLERANCE = 1e-10;

export function hasReliableMagnitude(value: number): boolean {
  return Number.isFinite(value) && Math.abs(value) >= MIN_NORMAL;
}

/** No absolute floor: a tiny voltage/current must not compare equal to zero. */
export function areRelativelyClose(first: number, second: number): boolean {
  if (!Number.isFinite(first) || !Number.isFinite(second)) return false;
  const scale = Math.max(Math.abs(first), Math.abs(second));
  return scale === 0 || Math.abs(first / scale - second / scale) <= RELATIVE_TOLERANCE;
}

export function numericalFailure(): Result<never> {
  return {
    ok: false,
    error: {
      category: 'numerical-failure', code: 'NUMERICAL_RANGE',
      message: 'Electrical values are outside the reliable floating-point range or fail numerical consistency checks.',
    },
  };
}
