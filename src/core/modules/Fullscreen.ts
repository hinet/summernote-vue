// @ts-nocheck

export default class Fullscreen {
  constructor(context) {
    this.context = context;
    this.editor = context.layoutInfo.editor;
    this.editable = context.layoutInfo.editable;
    this.codable = context.layoutInfo.codable;
    this.toolbar = context.layoutInfo.toolbar;
    this.scrollbarClassName = 'note-fullscreen-body';
    this._fullscreen = false;
    this._orgHeight = '';
    this._orgMaxHeight = '';
    this._abort = null;

    this.onResize = () => {
      const toolbarHeight = this.toolbar ? this.toolbar.offsetHeight : 0;
      this.resizeTo({ h: window.innerHeight - toolbarHeight });
    };
  }

  shouldInitialize() {
    return true;
  }

  initialize() {
    // no-op; resize wired on toggle
  }

  resizeTo(size) {
    const h = typeof size.h === 'number' ? `${size.h}px` : size.h;
    // Prefer Vue-driven styles via event; keep imperative fallback for tests / non-Vue hosts.
    if (this.editable) this.editable.style.height = h || '';
    if (this.codable) this.codable.style.height = h || '';
    this.context.triggerEvent('fullscreen.resize', h || null);
  }

  toggle() {
    this._fullscreen = !this._fullscreen;
    const isFullscreen = this._fullscreen;

    document.documentElement.classList.toggle(this.scrollbarClassName, isFullscreen);
    document.body.classList.toggle(this.scrollbarClassName, isFullscreen);

    if (isFullscreen) {
      this._orgHeight =
        this.editable.style.height || window.getComputedStyle(this.editable).height;
      this._orgMaxHeight = this.editable.style.maxHeight;
      this.editable.style.maxHeight = '';
      this._abort = new AbortController();
      window.addEventListener('resize', this.onResize, { signal: this._abort.signal });
      this.context.triggerEvent('fullscreen.toggle', true);
      this.onResize();
    } else {
      if (this._abort) {
        this._abort.abort();
        this._abort = null;
      }
      this.context.triggerEvent('fullscreen.toggle', false);
      this.context.triggerEvent('fullscreen.resize', null);
      if (this.editable) {
        this.editable.style.height = this._orgHeight || '';
        this.editable.style.maxHeight = this._orgMaxHeight || '';
      }
      if (this.codable) {
        this.codable.style.height = this._orgHeight || '';
      }
    }

    this.context.invoke('toolbar.updateFullscreen', isFullscreen);
  }

  isFullscreen() {
    return this._fullscreen;
  }

  destroy() {
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
    this._fullscreen = false;
    document.documentElement.classList.remove(this.scrollbarClassName);
    document.body.classList.remove(this.scrollbarClassName);
  }
}
