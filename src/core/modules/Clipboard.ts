// @ts-nocheck

export default class Clipboard {
  constructor(context) {
    this.context = context;
    this.options = context.options;
    this.editable = context.layoutInfo.editable;
    this._abort = null;
  }

  shouldInitialize() {
    return true;
  }

  initialize() {
    this._abort = new AbortController();
    this.editable.addEventListener('paste', this.pasteByEvent.bind(this), {
      signal: this._abort.signal,
    });
  }

  destroy() {
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
  }

  pasteByEvent(event) {
    if (this.context.isDisabled()) {
      return;
    }

    const clipboardData = event.clipboardData;

    if (clipboardData && clipboardData.items && clipboardData.items.length) {
      const clipboardFiles = clipboardData.files;
      const clipboardText = clipboardData.getData('Text');

      if (clipboardFiles.length > 0 && this.options.allowClipboardImagePasting) {
        this.context.invoke('editor.insertImagesOrCallback', clipboardFiles);
        event.preventDefault();
      }

      if (clipboardText.length > 0 && this.context.invoke('editor.isLimited', clipboardText.length)) {
        event.preventDefault();
      }
    } else if (window.clipboardData) {
      const text = window.clipboardData.getData('text');
      if (this.context.invoke('editor.isLimited', text.length)) {
        event.preventDefault();
      }
    }

    setTimeout(() => {
      this.context.invoke('editor.afterCommand');
    }, 10);
  }
}
