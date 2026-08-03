// @ts-nocheck

export default class Placeholder {
  constructor(context) {
    this.context = context;
    this.editingArea = context.layoutInfo.editingArea;
    this.note = context.layoutInfo.note;
    this.options = context.options;
    this.placeholder = null;

    if (this.options.inheritPlaceholder === true) {
      this.options.placeholder = this.note.getAttribute('placeholder') || this.options.placeholder;
    }

    this.events = {
      'summernote.init summernote.change': () => {
        this.update();
      },
      'summernote.codeview.toggled summernote.markdown.toggled': () => {
        this.update();
      },
    };
  }

  shouldInitialize() {
    return !!this.options.placeholder;
  }

  initialize() {
    this.placeholder = document.createElement('div');
    this.placeholder.className = 'note-placeholder';
    this.placeholder.textContent = this.options.placeholder;
    this.placeholder.addEventListener('click', () => {
      this.context.invoke('focus');
    });
    this.editingArea.prepend(this.placeholder);
    this.update();
  }

  destroy() {
    if (this.placeholder) {
      this.placeholder.remove();
      this.placeholder = null;
    }
  }

  update() {
    if (!this.placeholder) {
      return;
    }
    const isShow =
      !this.context.invoke('codeview.isActivated') &&
      !this.context.invoke('markdown.isActivated') &&
      this.context.invoke('editor.isEmpty');
    this.placeholder.style.display = isShow ? '' : 'none';
  }
}
