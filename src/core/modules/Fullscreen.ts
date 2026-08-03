// @ts-nocheck

export default class Fullscreen {
  constructor(context) {
    this.context = context;
    this.editor = context.layoutInfo.editor;
    this.editable = context.layoutInfo.editable;
    this.codable = context.layoutInfo.codable;
    this.toolbar = context.layoutInfo.toolbar;
    this.scrollbarClassName = 'note-fullscreen-body';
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
    const h = typeof size.h === 'number' ? size.h + 'px' : size.h;
    this.editable.style.height = h;
    if (this.codable) {
      this.codable.style.height = h;
    }
  }

  toggle() {
    this.editor.classList.toggle('fullscreen');
    const isFullscreen = this.isFullscreen();
    document.documentElement.classList.toggle(this.scrollbarClassName, isFullscreen);
    document.body.classList.toggle(this.scrollbarClassName, isFullscreen);

    if (isFullscreen) {
      this._orgHeight = this.editable.style.height;
      this._orgMaxHeight = this.editable.style.maxHeight;
      this.editable.style.maxHeight = '';
      this._abort = new AbortController();
      window.addEventListener('resize', this.onResize, { signal: this._abort.signal });
      this.onResize();
    } else {
      if (this._abort) {
        this._abort.abort();
        this._abort = null;
      }
      this.resizeTo({ h: this._orgHeight });
      this.editable.style.maxHeight = this._orgMaxHeight;
    }

    this.context.invoke('toolbar.updateFullscreen', isFullscreen);
  }

  isFullscreen() {
    return this.editor.classList.contains('fullscreen');
  }

  destroy() {
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
    document.documentElement.classList.remove(this.scrollbarClassName);
    document.body.classList.remove(this.scrollbarClassName);
  }
}
