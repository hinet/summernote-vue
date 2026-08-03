// @ts-nocheck
import dom from '../dom';

export default class Handle {
  constructor(context) {
    this.context = context;
    this.editingArea = context.layoutInfo.editingArea;
    this.options = context.options;
    this.handle = null;

    this.events = {
      'summernote.mousedown': (we, e) => {
        if (this.update(e.target, e)) {
          e.preventDefault();
        }
      },
      'summernote.keyup summernote.scroll summernote.change summernote.dialog.shown': () => {
        this.update();
      },
      'summernote.disable summernote.blur': () => {
        this.hide();
      },
      'summernote.codeview.toggled summernote.markdown.toggled': () => {
        this.update();
      },
    };
  }

  shouldInitialize() {
    return true;
  }

  initialize() {
    this.handle = document.createElement('div');
    this.handle.className = 'note-handle';
    this.handle.innerHTML = [
      '<div class="note-control-selection">',
      '<div class="note-control-selection-bg"></div>',
      '<div class="note-control-holder note-control-nw"></div>',
      '<div class="note-control-holder note-control-ne"></div>',
      '<div class="note-control-holder note-control-sw"></div>',
      '<div class="',
      (this.options.disableResizeImage ? 'note-control-holder' : 'note-control-sizing'),
      ' note-control-se"></div>',
      (this.options.disableResizeImage ? '' : '<div class="note-control-selection-info"></div>'),
      '</div>',
    ].join('');
    this.editingArea.prepend(this.handle);
    this.selection = this.handle.querySelector('.note-control-selection');
    this.hide();
  }

  destroy() {
    if (this.handle) {
      this.handle.remove();
      this.handle = null;
    }
  }

  update(target, event) {
    if (this.context.isDisabled()) {
      return false;
    }

    const isImage = target && dom.isImg(target);
    if (isImage) {
      const areaRect = this.editingArea.getBoundingClientRect();
      const imageRect = target.getBoundingClientRect();

      this.selection.style.display = 'block';
      this.selection.style.left = (imageRect.left - areaRect.left) + 'px';
      this.selection.style.top = (imageRect.top - areaRect.top) + 'px';
      this.selection.style.width = imageRect.width + 'px';
      this.selection.style.height = imageRect.height + 'px';
      this.selection.dataset.target = '1';
      this._target = target;

      const info = this.selection.querySelector('.note-control-selection-info');
      if (info) {
        const origImageObj = new Image();
        origImageObj.src = target.getAttribute('src') || '';
        info.textContent = imageRect.width + 'x' + imageRect.height;
      }

      this.context.invoke('editor.saveTarget', target);
    } else {
      this.hide();
    }

    return isImage;
  }

  hide() {
    this.context.invoke('editor.clearTarget');
    if (this.selection) {
      this.selection.style.display = 'none';
    }
    this._target = null;
  }
}
