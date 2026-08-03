// @ts-nocheck

export default class Dropzone {
  constructor(context) {
    this.context = context;
    this.editor = context.layoutInfo.editor;
    this.editable = context.layoutInfo.editable;
    this.options = context.options;
    this.lang = this.options.langInfo;
    this.visible = false;
    this._abort = null;
    this.dropzone = null;
  }

  shouldInitialize() {
    return true;
  }

  initialize() {
    this.dropzone = document.createElement('div');
    this.dropzone.className = 'note-dropzone';
    const message = document.createElement('div');
    message.className = 'note-dropzone-message';
    message.textContent = this.lang.image.dragImageHere;
    this.dropzone.appendChild(message);
    this.editor.prepend(this.dropzone);

    this._abort = new AbortController();
    const { signal } = this._abort;

    const show = () => {
      if (this.context.invoke('codeview.isActivated') || this.context.invoke('markdown.isActivated')) {
        return;
      }
      if (this.editor.clientWidth > 0 && this.editor.clientHeight > 0) {
        this.visible = true;
        this.editor.classList.add('dragover');
        this.dropzone.style.width = this.editor.clientWidth + 'px';
        this.dropzone.style.height = this.editor.clientHeight + 'px';
      }
    };

    const hide = () => {
      this.visible = false;
      this.editor.classList.remove('dragover');
    };

    document.addEventListener('dragenter', show, { signal });
    document.addEventListener('dragleave', (e) => {
      if (e.target === document || e.target === document.body) {
        hide();
      }
    }, { signal });
    document.addEventListener('drop', (e) => {
      e.preventDefault();
      hide();
      const files = e.dataTransfer && e.dataTransfer.files;
      if (files && files.length) {
        this.editable.focus();
        this.context.invoke('editor.insertImagesOrCallback', files);
      }
    }, { signal });
    this.dropzone.addEventListener('dragover', (e) => e.preventDefault(), { signal });
  }

  destroy() {
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
    if (this.dropzone) {
      this.dropzone.remove();
      this.dropzone = null;
    }
    this.visible = false;
  }
}
