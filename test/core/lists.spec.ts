import { describe, it, expect } from 'vitest';
import lists from '../../src/core/lists';

describe('lists', () => {
  it('head / last / tail', () => {
    expect(lists.head([1, 2, 3])).toBe(1);
    expect(lists.last([1, 2, 3])).toBe(3);
    expect(lists.tail([1, 2, 3])).toEqual([2, 3]);
  });

  it('contains / unique / compact', () => {
    expect(lists.contains([1, 2], 2)).toBe(true);
    expect(lists.unique([1, 1, 2])).toEqual([1, 2]);
    expect(lists.compact([0, 1, null, 2])).toEqual([1, 2]);
  });
});
