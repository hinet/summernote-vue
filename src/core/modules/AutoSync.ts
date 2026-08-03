// @ts-nocheck
import dom from '../dom';

/**
 * textarea auto sync.
 */
export default class AutoSync {
  constructor(context) {
    this.context = context;
    this.note = context.layoutInfo.note;

    this.events = {
      'summernote.change': () => {
        if (dom.isTextarea(this.note)) {
          this.note.value = this.context.invoke('code');
        }
      },
    };
  }

  shouldInitialize() {
    return dom.isTextarea(this.note);
  }

  initialize() {
    // events attached by context
  }

  destroy() {
    // no-op
  }
}
