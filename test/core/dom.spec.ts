import { describe, it, expect } from 'vitest';
import dom from '../../src/core/dom';

describe('dom', () => {
  it('isText / isElement / isPara', () => {
    const p = document.createElement('p');
    p.textContent = 'hi';
    expect(dom.isElement(p)).toBe(true);
    expect(dom.isPara(p)).toBe(true);
    expect(dom.isText(p.firstChild)).toBe(true);
  });

  it('create / emptyPara', () => {
    const hr = dom.create('HR');
    expect(hr.nodeName).toBe('HR');
    expect(dom.emptyPara).toContain('<p>');
  });
});
