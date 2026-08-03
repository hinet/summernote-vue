import { marked, type MarkedOptions } from 'marked';
import TurndownService from 'turndown';
import type { MarkdownOptions } from '../../types';

let turndown: TurndownService | null = null;
let turndownOptsKey = '';

function getTurndown(options?: MarkdownOptions): TurndownService {
  const key = JSON.stringify(options?.turndown ?? {});
  if (!turndown || turndownOptsKey !== key) {
    turndown = new TurndownService({
      headingStyle: 'atx',
      codeBlockStyle: 'fenced',
      bulletListMarker: '-',
      ...(options?.turndown || {}),
    });
    turndownOptsKey = key;
  }
  return turndown;
}

export function htmlToMarkdown(html: string, options?: MarkdownOptions): string {
  if (!html || html === '<p><br></p>' || html === '<p></p>') return '';
  return getTurndown(options).turndown(html);
}

export function markdownToHtml(md: string, options?: MarkdownOptions): string {
  if (!md.trim()) return '<p><br></p>';
  const markedOpts: MarkedOptions = {
    gfm: true,
    breaks: false,
    ...(options?.marked || {}),
  };
  const result = marked.parse(md, { ...markedOpts, async: false });
  return typeof result === 'string' ? result : '';
}
