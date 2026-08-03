import { describe, it, expect, beforeEach, afterEach } from 'vitest';
import { defaultOptions } from '../../src/defaults';
import { EditorContext } from '../../src/core/EditorContext';
import type { LayoutInfo } from '../../src/types';
import { deepMerge } from '../../src/utils/deepMerge';

function mountLayout(): { root: HTMLElement; layout: LayoutInfo; events: string[] } {
  const root = document.createElement('div');
  document.body.appendChild(root);

  const note = document.createElement('div');
  const editor = document.createElement('div');
  editor.className = 'note-editor';
  const editingArea = document.createElement('div');
  const editable = document.createElement('div');
  editable.className = 'note-editable';
  editable.innerHTML = '<p>Hello <strong>world</strong></p>';
  editable.setAttribute('contenteditable', 'true');
  const codable = document.createElement('textarea');
  codable.className = 'note-codable';

  const statusbar = document.createElement('div');
  statusbar.className = 'note-statusbar';

  editingArea.appendChild(editable);
  editingArea.appendChild(codable);
  editor.appendChild(editingArea);
  editor.appendChild(statusbar);
  root.appendChild(note);
  root.appendChild(editor);

  const layout: LayoutInfo = {
    note,
    editor,
    toolbar: null,
    editingArea,
    editable,
    codable,
    statusbar,
  };

  return { root, layout, events: [] };
}

describe('markdown module', () => {
  let root: HTMLElement;
  let context: EditorContext;
  let events: string[];

  beforeEach(() => {
    const mounted = mountLayout();
    root = mounted.root;
    events = mounted.events;
    mounted.layout.note.innerHTML = '<p>Hello <strong>world</strong></p>';
    mounted.layout.editable.innerHTML = '<p>Hello <strong>world</strong></p>';
    const options = deepMerge(defaultOptions as unknown as Record<string, unknown>, {}) as typeof defaultOptions;
    context = new EditorContext(mounted.layout.note, mounted.layout, options, (event) => {
      events.push(event);
    });
    context.initialize();
  });

  afterEach(() => {
    context.destroy();
    root.remove();
  });

  it('activates and deactivates markdown mode', () => {
    expect(context.invoke('markdown.isActivated')).toBe(false);
    context.invoke('markdown.activate');
    expect(context.invoke('markdown.isActivated')).toBe(true);
    expect(context.layoutInfo.editor.classList.contains('markdown')).toBe(true);
    const source = context.invoke('markdown.sync') as string;
    expect(source).toMatch(/Hello/);
    expect(source).toMatch(/\*\*world\*\*/);

    context.invoke('markdown.deactivate');
    expect(context.invoke('markdown.isActivated')).toBe(false);
    expect(context.layoutInfo.editor.classList.contains('markdown')).toBe(false);
    expect(context.layoutInfo.editable.innerHTML).toMatch(/Hello/);
  });

  it('is mutually exclusive with codeview', () => {
    context.invoke('markdown.activate');
    expect(context.invoke('markdown.isActivated')).toBe(true);

    context.invoke('codeview.activate');
    expect(context.invoke('codeview.isActivated')).toBe(true);
    expect(context.invoke('markdown.isActivated')).toBe(false);
    expect(context.layoutInfo.editor.classList.contains('markdown')).toBe(false);
    expect(context.layoutInfo.editor.classList.contains('codeview')).toBe(true);

    context.invoke('markdown.activate');
    expect(context.invoke('markdown.isActivated')).toBe(true);
    expect(context.invoke('codeview.isActivated')).toBe(false);
  });

  it('applyLive updates editable HTML from markdown source', () => {
    context.invoke('markdown.activate');
    context.invoke('markdown.sync', '**hi**');
    const html = context.invoke('markdown.applyLive') as string;
    expect(html).toMatch(/<(strong|b)>hi<\/(strong|b)>/);
    expect(context.layoutInfo.editable.innerHTML).toMatch(/<(strong|b)>hi<\/(strong|b)>/);
    expect(events).toContain('change');
  });
});
