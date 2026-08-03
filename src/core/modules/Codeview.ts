// @ts-nocheck
import dom from '../dom';
import key from '../key';

export default class Codeview {
  constructor(context) {
    this.context = context;
    this.editor = context.layoutInfo.editor;
    this.editable = context.layoutInfo.editable;
    this.codable = context.layoutInfo.codable;
    this.options = context.options;
    this._abort = null;
  }

  shouldInitialize() {
    return true;
  }

  sync(html) {
    if (!this.isActivated()) {
      return;
    }
    if (html) {
      if (dom.isTextarea(this.codable)) {
        this.codable.value = html;
      } else {
        this.codable.textContent = html;
      }
    }
  }

  initialize() {
    this._abort = new AbortController();
    if (!this.codable) return;
    this.codable.addEventListener('keyup', (event) => {
      if (event.keyCode === key.code.ESCAPE) {
        this.deactivate();
      }
    }, { signal: this._abort.signal });
  }

  isActivated() {
    return !!(this.editor && this.editor.classList.contains('codeview'));
  }

  toggle() {
    if (this.isActivated()) {
      this.deactivate();
    } else {
      this.activate();
    }
    this.context.triggerEvent('codeview.toggled');
  }

  purify(value) {
    if (this.options.codeviewFilter) {
      value = value.replace(this.options.codeviewFilterRegex, '');
      if (this.options.codeviewIframeFilter) {
        const whitelist = this.options.codeviewIframeWhitelistSrc.concat(
          this.options.codeviewIframeWhitelistSrcBase
        );
        value = value.replace(/(<iframe.*?>.*?(?:<\/iframe>)?)/gi, (tag) => {
          if (/<.+src(?==?('|"|\s)?)[\s\S]+src(?=('|"|\s)?)[^>]*?>/i.test(tag)) {
            return '';
          }
          for (const src of whitelist) {
            if ((new RegExp('src="(https?:)?\\/\\/' + src.replace(/[-\/\\^$*+?.()|[\]{}]/g, '\\$&') + '\\/(.+)"')).test(tag)) {
              return tag;
            }
          }
          return '';
        });
      }
    }
    return value;
  }

  activate() {
    if (this.context.invoke('markdown.isActivated')) {
      this.context.invoke('markdown.deactivate');
    }
    this.codable = this.context.layoutInfo.codable || this.codable;
    if (!this.codable) return;
    const html = dom.html(this.editable, this.options.prettifyHtml);
    if (dom.isTextarea(this.codable)) {
      this.codable.value = html;
    } else {
      this.codable.textContent = html;
    }
    this.codable.style.height = this.editable.offsetHeight + 'px';
    this.editor.classList.add('codeview');
    this.codable.focus();
  }

  deactivate() {
    this.codable = this.context.layoutInfo.codable || this.codable;
    if (!this.codable) {
      this.editor.classList.remove('codeview');
      return;
    }
    const value = this.purify(dom.value(this.codable, this.options.prettifyHtml) || dom.emptyPara);
    const isChange = this.editable.innerHTML !== value;

    this.editable.innerHTML = value;
    if (this.options.height) {
      this.editable.style.height = this.codable.offsetHeight + 'px';
    } else {
      this.editable.style.height = 'auto';
    }
    this.editor.classList.remove('codeview');

    if (isChange) {
      this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
    }
    this.editable.focus();
  }

  destroy() {
    if (this.isActivated()) {
      this.deactivate();
    }
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
  }
}
