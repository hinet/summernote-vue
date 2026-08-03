// @ts-nocheck

const EDITABLE_PADDING = 24;

export default class Statusbar {
  constructor(context) {
    this.context = context;
    this.statusbar = context.layoutInfo.statusbar;
    this.editable = context.layoutInfo.editable;
    this.codable = context.layoutInfo.codable;
    this.options = context.options;
    this._abort = null;
  }

  shouldInitialize() {
    return !(this.options.airMode || this.options.disableResizeEditor);
  }

  initialize() {
    if (!this.shouldInitialize()) {
      this.destroy();
      return;
    }

    this._abort = new AbortController();
    const { signal } = this._abort;

    const onStart = (event) => {
      event.preventDefault();
      event.stopPropagation();

      const editableTop = this.editable.getBoundingClientRect().top;
      const editableCodeTop = this.codable
        ? this.codable.getBoundingClientRect().top
        : editableTop;

      const onMove = (moveEvent) => {
        const originalEvent = moveEvent.type === 'mousemove'
          ? moveEvent
          : moveEvent.touches[0];
        let height = originalEvent.clientY - (editableTop + EDITABLE_PADDING);
        let heightCode = originalEvent.clientY - (editableCodeTop + EDITABLE_PADDING);

        if (this.options.minheight > 0) {
          height = Math.max(height, this.options.minheight);
          heightCode = Math.max(heightCode, this.options.minheight);
        }
        if (this.options.maxHeight > 0) {
          height = Math.min(height, this.options.maxHeight);
          heightCode = Math.min(heightCode, this.options.maxHeight);
        }

        this.editable.style.height = height + 'px';
        if (this.codable) {
          this.codable.style.height = heightCode + 'px';
        }
      };

      const onEnd = () => {
        document.removeEventListener('mousemove', onMove);
        document.removeEventListener('touchmove', onMove);
        document.removeEventListener('mouseup', onEnd);
        document.removeEventListener('touchend', onEnd);
      };

      document.addEventListener('mousemove', onMove);
      document.addEventListener('touchmove', onMove, { passive: false });
      document.addEventListener('mouseup', onEnd, { once: true });
      document.addEventListener('touchend', onEnd, { once: true });
    };

    this.statusbar.addEventListener('mousedown', onStart, { signal });
    this.statusbar.addEventListener('touchstart', onStart, { signal, passive: false });
  }

  destroy() {
    if (this._abort) {
      this._abort.abort();
      this._abort = null;
    }
    if (this.statusbar) {
      this.statusbar.classList.add('locked');
    }
  }
}
