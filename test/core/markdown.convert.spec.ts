import { describe, it, expect } from 'vitest';
import { htmlToMarkdown, markdownToHtml } from '../../src/core/markdown/convert';

describe('markdown convert', () => {
  it('converts paragraphs', () => {
    const md = htmlToMarkdown('<p>Hello world</p>');
    expect(md).toContain('Hello world');
    const html = markdownToHtml('Hello world');
    expect(html).toMatch(/Hello world/);
  });

  it('converts bold', () => {
    const md = htmlToMarkdown('<p><strong>bold</strong></p>');
    expect(md).toMatch(/\*\*bold\*\*/);
    const html = markdownToHtml('**bold**');
    expect(html).toMatch(/<(strong|b)>bold<\/(strong|b)>/);
  });

  it('converts unordered lists', () => {
    const md = htmlToMarkdown('<ul><li>one</li><li>two</li></ul>');
    expect(md).toMatch(/-\s+one/);
    expect(md).toMatch(/-\s+two/);
    const html = markdownToHtml('- one\n- two');
    expect(html).toMatch(/<ul>/);
    expect(html).toMatch(/<li>one<\/li>/);
  });

  it('converts links', () => {
    const md = htmlToMarkdown('<p><a href="https://example.com">ex</a></p>');
    expect(md).toContain('[ex](https://example.com)');
    const html = markdownToHtml('[ex](https://example.com)');
    expect(html).toMatch(/href="https:\/\/example.com"/);
    expect(html).toMatch(/>ex</);
  });

  it('handles empty content', () => {
    expect(htmlToMarkdown('')).toBe('');
    expect(htmlToMarkdown('<p><br></p>')).toBe('');
    expect(markdownToHtml('')).toBe('<p><br></p>');
  });

  it('round-trips simple content', () => {
    const original = '<p>Hello <strong>world</strong></p>';
    const md = htmlToMarkdown(original);
    const back = markdownToHtml(md);
    expect(back).toMatch(/Hello/);
    expect(back).toMatch(/<(strong|b)>world<\/(strong|b)>/);
  });
});
