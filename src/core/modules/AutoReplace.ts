// @ts-nocheck
import lists from '../lists';
import dom from '../dom';
import key from '../key';

export default class AutoReplace {
  constructor(context) {
    this.context = context;
    this.options = context.options.replace || {};

    this.keys = [key.code.ENTER, key.code.SPACE, key.code.PERIOD, key.code.COMMA, key.code.SEMICOLON, key.code.SLASH];
    this.previousKeydownCode = null;
    this.lastWord = null;

    this.events = {
      'summernote.keyup': (we, event) => {
        if (!event.defaultPrevented) {
          this.handleKeyup(event);
        }
      },
      'summernote.keydown': (we, event) => {
        this.handleKeydown(event);
      },
    };
  }

  shouldInitialize() {
    return !!this.options.match;
  }

  initialize() {
    this.lastWord = null;
  }

  destroy() {
    this.lastWord = null;
  }

  replace() {
    if (!this.lastWord) {
      return;
    }

    const keyword = this.lastWord.toString();
    this.options.match(keyword, (match) => {
      if (match) {
        let node = null;

        if (typeof match === 'string') {
          node = dom.createText(match);
        } else if (match instanceof Node) {
          node = match;
        }

        if (!node) {
          return;
        }
        this.lastWord.insertNode(node);
        this.lastWord = null;
        this.context.invoke('editor.focus');
      }
    });
  }

  handleKeydown(event) {
    if (this.previousKeydownCode && lists.contains(this.keys, this.previousKeydownCode)) {
      this.previousKeydownCode = event.keyCode;
      return;
    }

    if (lists.contains(this.keys, event.keyCode)) {
      const wordRange = this.context.invoke('editor.createRange').getWordRange();
      this.lastWord = wordRange;
    }
    this.previousKeydownCode = event.keyCode;
  }

  handleKeyup(event) {
    if (lists.contains(this.keys, event.keyCode)) {
      this.replace();
    }
  }
}
