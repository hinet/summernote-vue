import { describe, it, expect } from 'vitest';
import func from '../../src/core/func';

describe('func', () => {
  it('uniqueId', () => {
    func.resetUniqueId();
    expect(func.uniqueId('n')).toBe('n1');
    expect(func.uniqueId('n')).toBe('n2');
  });

  it('namespaceToCamel', () => {
    expect(func.namespaceToCamel('image.upload', 'on')).toBe('onImageUpload');
  });

  it('invertObject', () => {
    expect(func.invertObject({ a: '1', b: '2' })).toEqual({ '1': 'a', '2': 'b' });
  });
});
