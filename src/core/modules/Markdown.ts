// @ts-nocheck
import dom from '../dom';
import key from '../key';
import { htmlToMarkdown, markdownToHtml } from '../markdown/convert';

export default class Markdown {
  constructor(context) {
    this.context = context;
    this.editor = context.layoutInfo.editor;
    this.editable = context.layoutInfo.editable;
    this.options = context.options;
    this.source = '';
    this._abort = null;
  }

  shouldInitialize() {
    return true;
  }

  initialize() {
    this._abort = new AbortController();
  }

  destroy() {
    if (this.isActivated()) {
      this.deactivate();
    }
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
    this.source = '';
  }

  isActivated() {
    return !!(this.editor && this.editor.classList.contains('markdown'));
  }

  /**
   * Get or set the current Markdown source string.
   */
  sync(md) {
    if (md !== undefined) {
      this.source = md;
    }
    return this.source;
  }

  /**
   * Sync Markdown source from HTML (e.g. external v-model while in markdown mode).
   */
  syncFromHtml(html) {
    this.source = htmlToMarkdown(html || '', this.options.markdown);
    return this.source;
  }

  /**
   * Convert current MD → HTML into editable and emit change (stay in markdown mode).
   */
  applyLive() {
    const raw = markdownToHtml(this.source, this.options.markdown);
    const html = this.context.invoke('codeview.purify', raw) || dom.emptyPara;
    this.editable.innerHTML = html;
    this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
    return html;
  }

  toggle() {
    if (this.isActivated()) {
      this.deactivate();
    } else {
      this.activate();
    }
    this.context.triggerEvent('markdown.toggled');
  }

  activate() {
    if (this.context.invoke('codeview.isActivated')) {
      this.context.invoke('codeview.deactivate');
    }
    const html = dom.html(this.editable, this.options.prettifyHtml);
    this.source = htmlToMarkdown(html, this.options.markdown);
    this.editor.classList.add('markdown');
    this.context.triggerEvent('markdown.activate', this.source);
  }

  deactivate() {
    if (!this.isActivated()) {
      this.editor.classList.remove('markdown');
      return;
    }
    const raw = markdownToHtml(this.source, this.options.markdown);
    const value = this.context.invoke('codeview.purify', raw) || dom.emptyPara;
    const isChange = this.editable.innerHTML !== value;

    this.editable.innerHTML = value;
    this.editor.classList.remove('markdown');

    if (isChange) {
      this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
    }
    this.editable.focus();
    this.context.triggerEvent('markdown.deactivate');
  }

  /**
   * Escape key handler — called from Vue pane keyup.
   */
  onEscape(event) {
    if (event.keyCode === key.code.ESCAPE && this.isActivated()) {
      this.deactivate();
      this.context.triggerEvent('markdown.toggled');
    }
  }
}
