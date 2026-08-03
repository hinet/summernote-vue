// @ts-nocheck
import env from '../env';
import key from '../key';
import func from '../func';
import lists from '../lists';
import dom from '../dom';
import range from '../range';
import { readFileAsDataURL, createImage } from '../async';
import History from '../editing/History';
import Style from '../editing/Style';
import Typing from '../editing/Typing';
import Table from '../editing/Table';
import Bullet from '../editing/Bullet';

const MAILTO_PATTERN = /^[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/;
const TEL_PATTERN = /^(\+?\d{1,3}[\s-]?)?(\d{1,4})[\s-]?(\d{1,4})[\s-]?(\d{1,4})$/;
const URL_SCHEME_PATTERN = /^([A-Za-z][A-Za-z0-9+-.]*\:|#|\/)/;

/**
 * @class Editor
 */
export default class Editor {
  constructor(context) {
    this.context = context;

    this.note = context.layoutInfo.note;
    this.editor = context.layoutInfo.editor;
    this.editable = context.layoutInfo.editable;
    this.options = context.options;
    this.lang = this.options.langInfo;

    this.lastRange = null;
    this.snapshot = null;
    this._target = null;
    this._bogusSpan = null;
    this._eventAbort = null;

    this.style = new Style();
    this.table = new Table();
    this.typing = new Typing(context);
    this.bullet = new Bullet();
    this.history = new History(context);

    this.context.memo('help.escape', this.lang.help.escape);
    this.context.memo('help.undo', this.lang.help.undo);
    this.context.memo('help.redo', this.lang.help.redo);
    this.context.memo('help.tab', this.lang.help.tab);
    this.context.memo('help.untab', this.lang.help.untab);
    this.context.memo('help.insertParagraph', this.lang.help.insertParagraph);
    this.context.memo('help.insertOrderedList', this.lang.help.insertOrderedList);
    this.context.memo('help.insertUnorderedList', this.lang.help.insertUnorderedList);
    this.context.memo('help.indent', this.lang.help.indent);
    this.context.memo('help.outdent', this.lang.help.outdent);
    this.context.memo('help.formatPara', this.lang.help.formatPara);
    this.context.memo('help.insertHorizontalRule', this.lang.help.insertHorizontalRule);
    this.context.memo('help.fontName', this.lang.help.fontName);

    const commands = [
      'bold', 'italic', 'underline', 'strikethrough', 'superscript', 'subscript',
      'justifyLeft', 'justifyCenter', 'justifyRight', 'justifyFull',
      'formatBlock', 'removeFormat', 'backColor',
    ];

    for (let idx = 0, len = commands.length; idx < len; idx++) {
      this[commands[idx]] = ((sCmd) => {
        return (value) => {
          this.beforeCommand();
          document.execCommand(sCmd, false, value);
          this.afterCommand(true);
        };
      })(commands[idx]);
      this.context.memo('help.' + commands[idx], this.lang.help[commands[idx]]);
    }

    this.fontName = this.wrapCommand((value) => {
      return this.fontStyling('font-family', env.validFontName(value));
    });

    this.fontSize = this.wrapCommand((value) => {
      const unit = this.currentStyle()['font-size-unit'];
      return this.fontStyling('font-size', value + unit);
    });

    this.fontSizeUnit = this.wrapCommand((value) => {
      const size = this.currentStyle()['font-size'];
      return this.fontStyling('font-size', size + value);
    });

    for (let idx = 1; idx <= 6; idx++) {
      this['formatH' + idx] = ((idx) => {
        return () => {
          this.formatBlock('H' + idx);
        };
      })(idx);
      this.context.memo('help.formatH' + idx, this.lang.help['formatH' + idx]);
    }

    this.insertParagraph = this.wrapCommand(() => {
      this.typing.insertParagraph(this.editable);
    });

    this.insertOrderedList = this.wrapCommand(() => {
      this.bullet.insertOrderedList(this.editable);
    });

    this.insertUnorderedList = this.wrapCommand(() => {
      this.bullet.insertUnorderedList(this.editable);
    });

    this.indent = this.wrapCommand(() => {
      this.bullet.indent(this.editable);
    });

    this.outdent = this.wrapCommand(() => {
      this.bullet.outdent(this.editable);
    });

    this.insertNode = this.wrapCommand((node) => {
      if (this.isLimited((node.textContent || '').length)) {
        return;
      }
      const rng = this.getLastRange();
      rng.insertNode(node);
      this.setLastRange(range.createFromNodeAfter(node).select());
    });

    this.insertText = this.wrapCommand((text) => {
      if (this.isLimited(text.length)) {
        return;
      }
      const rng = this.getLastRange();
      const textNode = rng.insertNode(dom.createText(text));
      this.setLastRange(range.create(textNode, dom.nodeLength(textNode)).select());
    });

    this.pasteHTML = this.wrapCommand((markup) => {
      if (this.isLimited(markup.length)) {
        return;
      }
      markup = this.context.invoke('codeview.purify', markup);
      const contents = this.getLastRange().pasteHTML(markup);
      this.setLastRange(range.createFromNodeAfter(lists.last(contents)).select());
    });

    this.formatBlock = this.wrapCommand((tagName, target) => {
      const onApplyCustomStyle = this.options.callbacks.onApplyCustomStyle;
      if (onApplyCustomStyle) {
        onApplyCustomStyle.call(this, target, this.context, this.onFormatBlock);
      } else {
        this.onFormatBlock(tagName, target);
      }
    });

    this.insertHorizontalRule = this.wrapCommand(() => {
      const hrNode = this.getLastRange().insertNode(dom.create('HR'));
      if (hrNode.nextSibling) {
        this.setLastRange(range.create(hrNode.nextSibling, 0).normalize().select());
      }
    });

    this.lineHeight = this.wrapCommand((value) => {
      this.style.stylePara(this.getLastRange(), {
        lineHeight: value,
      });
    });

    this.createLink = this.wrapCommand((linkInfo) => {
      let rel = [];
      let linkUrl = linkInfo.url;
      const linkText = linkInfo.text;
      const isNewWindow = linkInfo.isNewWindow;
      const addNoReferrer = this.options.linkAddNoReferrer;
      const addNoOpener = this.options.linkAddNoOpener;
      let rng = linkInfo.range || this.getLastRange();
      const additionalTextLength = linkText.length - rng.toString().length;
      if (additionalTextLength > 0 && this.isLimited(additionalTextLength)) {
        return;
      }
      const isTextChanged = rng.toString() !== linkText;

      if (typeof linkUrl === 'string') {
        linkUrl = linkUrl.trim();
      }

      if (this.options.onCreateLink) {
        linkUrl = this.options.onCreateLink(linkUrl);
      } else {
        linkUrl = this.checkLinkUrl(linkUrl);
      }

      let anchors = [];
      if (isTextChanged) {
        rng = rng.deleteContents();
        const anchor = document.createElement('a');
        anchor.textContent = linkText;
        rng.insertNode(anchor);
        anchors.push(anchor);
      } else {
        anchors = this.style.styleNodes(rng, {
          nodeName: 'A',
          expandClosestSibling: true,
          onlyPartialContains: true,
        });
      }

      anchors.forEach((anchor) => {
        anchor.setAttribute('href', linkUrl);
        if (isNewWindow) {
          anchor.setAttribute('target', '_blank');
          if (addNoReferrer) {
            rel.push('noreferrer');
          }
          if (addNoOpener) {
            rel.push('noopener');
          }
          if (rel.length) {
            anchor.setAttribute('rel', rel.join(' '));
          }
        } else {
          anchor.removeAttribute('target');
        }
      });

      this.setLastRange(
        this.createRangeFromList(anchors).select()
      );
    });

    this.color = this.wrapCommand((colorInfo) => {
      const foreColor = colorInfo.foreColor;
      const backColor = colorInfo.backColor;

      if (foreColor) { document.execCommand('foreColor', false, foreColor); }
      if (backColor) { document.execCommand('backColor', false, backColor); }
    });

    this.foreColor = this.wrapCommand((colorInfo) => {
      document.execCommand('foreColor', false, colorInfo);
    });

    this.insertTable = this.wrapCommand((dim) => {
      const dimension = String(dim || '1x1').split('x');
      const cols = parseInt(dimension[0], 10) || 1;
      const rows = parseInt(dimension[1], 10) || 1;

      const rng = this.getLastRange().deleteContents();
      rng.insertNode(this.table.createTable(cols, rows, this.options));
    });

    this.removeMedia = this.wrapCommand(() => {
      const restored = this.restoreTarget();
      let target = restored;
      const parent = restored && restored.parentElement;
      const figure = parent && parent.closest('figure');
      if (figure) {
        figure.remove();
        target = figure;
      } else if (restored && restored.parentElement) {
        target = restored.parentElement.removeChild(restored);
      }

      this.setLastRange(range.createFromSelection(target).select());
      this.context.triggerEvent('media.delete', target, this.editable);
    });

    this.floatMe = this.wrapCommand((value) => {
      const target = this.restoreTarget();
      if (!target) {
        return;
      }
      target.classList.toggle('note-float-left', value === 'left');
      target.classList.toggle('note-float-right', value === 'right');
      target.style.float = (value === 'none' ? '' : value);
    });

    this.resize = this.wrapCommand((value) => {
      const target = this.restoreTarget();
      if (!target) {
        return;
      }
      value = parseFloat(value);
      if (value === 0) {
        target.style.width = '';
      } else {
        target.style.width = value * 100 + '%';
        target.style.height = '';
      }
    });
  }

  initialize() {
    this._eventAbort = new AbortController();
    const { signal } = this._eventAbort;

    const bind = (el, type, handler) => {
      el.addEventListener(type, handler, { signal });
    };

    bind(this.editable, 'keydown', (event) => {
      if (event.keyCode === key.code.ENTER) {
        this.context.triggerEvent('enter', event);
      }
      this.context.triggerEvent('keydown', event);

      this.snapshot = this.history.makeSnapshot();
      this.hasKeyShortCut = false;
      if (!event.defaultPrevented) {
        if (this.options.shortcuts) {
          this.hasKeyShortCut = this.handleKeyMap(event);
        } else {
          this.preventDefaultEditableShortCuts(event);
        }
      }
      if (this.isLimited(1, event)) {
        const lastRange = this.getLastRange();
        if (lastRange.eo - lastRange.so === 0) {
          return false;
        }
      }
      this.setLastRange();

      if (this.options.recordEveryKeystroke) {
        if (this.hasKeyShortCut === false) {
          this.history.recordUndo();
        }
      }
    });

    bind(this.editable, 'keyup', (event) => {
      this.setLastRange();
      this.context.triggerEvent('keyup', event);
    });

    bind(this.editable, 'focus', (event) => {
      this.setLastRange();
      this.context.triggerEvent('focus', event);
    });

    bind(this.editable, 'blur', (event) => {
      this.context.triggerEvent('blur', event);
    });

    bind(this.editable, 'mousedown', (event) => {
      this.context.triggerEvent('mousedown', event);
    });

    bind(this.editable, 'mouseup', (event) => {
      this.setLastRange();
      this.history.recordUndo();
      this.context.triggerEvent('mouseup', event);
    });

    bind(this.editable, 'scroll', (event) => {
      this.context.triggerEvent('scroll', event);
    });

    bind(this.editable, 'paste', (event) => {
      this.setLastRange();
      this.context.triggerEvent('paste', event);
    });

    bind(this.editable, 'copy', (event) => {
      this.context.triggerEvent('copy', event);
    });

    bind(this.editable, 'input', () => {
      if (this.isLimited(0) && this.snapshot) {
        this.history.applySnapshot(this.snapshot);
      }
    });

    this.editable.setAttribute('spellcheck', String(this.options.spellCheck));
    this.editable.setAttribute('autocorrect', String(this.options.spellCheck));

    if (this.options.disableGrammar) {
      this.editable.setAttribute('data-gramm', 'false');
    }

    this.editable.innerHTML = dom.html(this.note) || dom.emptyPara;

    const onChange = func.debounce(() => {
      this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
    }, 10);

    env.inputEventName.split(' ').forEach((eventName) => {
      bind(this.editable, eventName, onChange);
    });

    bind(this.editable, 'focusin', (event) => {
      this.context.triggerEvent('focusin', event);
    });

    bind(this.editable, 'focusout', (event) => {
      this.context.triggerEvent('focusout', event);
    });

    if (this.options.airMode) {
      if (this.options.overrideContextMenu) {
        bind(this.editor, 'contextmenu', (event) => {
          this.context.triggerEvent('contextmenu', event);
          event.preventDefault();
          return false;
        });
      }
    } else {
      if (this.options.width) {
        this.editor.style.width = typeof this.options.width === 'number'
          ? this.options.width + 'px'
          : this.options.width;
      }
      if (this.options.height) {
        this.editable.style.height = typeof this.options.height === 'number'
          ? this.options.height + 'px'
          : this.options.height;
      }
      if (this.options.maxHeight) {
        this.editable.style.maxHeight = typeof this.options.maxHeight === 'number'
          ? this.options.maxHeight + 'px'
          : this.options.maxHeight;
      }
      if (this.options.minHeight) {
        this.editable.style.minHeight = typeof this.options.minHeight === 'number'
          ? this.options.minHeight + 'px'
          : this.options.minHeight;
      }
    }

    this.history.recordUndo();
    this.setLastRange();
  }

  destroy() {
    if (this._eventAbort) {
      this._eventAbort.abort();
      this._eventAbort = null;
    }
  }

  handleKeyMap(event) {
    const keyMap = this.options.keyMap[env.isMac ? 'mac' : 'pc'];
    const keys = [];

    if (event.metaKey) { keys.push('CMD'); }
    if (event.ctrlKey && !event.altKey) { keys.push('CTRL'); }
    if (event.shiftKey) { keys.push('SHIFT'); }

    const keyName = key.nameFromCode[event.keyCode];
    if (keyName) {
      keys.push(keyName);
    }

    const eventName = keyMap[keys.join('+')];

    if (keyName === 'TAB' && !this.options.tabDisable) {
      this.afterCommand();
    } else if (eventName) {
      if (this.context.invoke(eventName) !== false) {
        event.preventDefault();
        return true;
      }
    } else if (key.isEdit(event.keyCode)) {
      if (key.isRemove(event.keyCode)) {
        this.context.invoke('removed');
      }
      this.afterCommand();
    }
    return false;
  }

  preventDefaultEditableShortCuts(event) {
    if ((event.ctrlKey || event.metaKey) &&
      lists.contains([66, 73, 85], event.keyCode)) {
      event.preventDefault();
    }
  }

  isLimited(pad, event) {
    pad = pad || 0;

    if (typeof event !== 'undefined') {
      if (key.isMove(event.keyCode) ||
          key.isNavigation(event.keyCode) ||
          (event.ctrlKey || event.metaKey) ||
          lists.contains([key.code.BACKSPACE, key.code.DELETE], event.keyCode)) {
        return false;
      }
    }

    if (this.options.maxTextLength > 0) {
      if (((this.editable.textContent || '').length + pad) > this.options.maxTextLength) {
        return true;
      }
    }
    return false;
  }

  checkLinkUrl(linkUrl) {
    if (MAILTO_PATTERN.test(linkUrl)) {
      return 'mailto:' + linkUrl;
    } else if (TEL_PATTERN.test(linkUrl)) {
      return 'tel:' + linkUrl;
    } else if (!URL_SCHEME_PATTERN.test(linkUrl)) {
      return 'http://' + linkUrl;
    }
    return linkUrl;
  }

  createRange() {
    this.focus();
    this.setLastRange();
    return this.getLastRange();
  }

  createRangeFromList(lst) {
    const startRange = range.createFromNodeBefore(lists.head(lst));
    const startPoint = startRange.getStartPoint();
    const endRange = range.createFromNodeAfter(lists.last(lst));
    const endPoint = endRange.getEndPoint();

    return range.create(
      startPoint.node,
      startPoint.offset,
      endPoint.node,
      endPoint.offset
    );
  }

  setLastRange(rng) {
    if (rng) {
      this.lastRange = rng;
    } else {
      this.lastRange = range.create(this.editable);

      const sc = this.lastRange.sc;
      const node = sc && sc.nodeType === 3 ? sc.parentElement : sc;
      if (!node || !node.closest || !node.closest('.note-editable')) {
        this.lastRange = range.createFromBodyElement(this.editable);
      }
    }
  }

  getLastRange() {
    if (!this.lastRange) {
      this.setLastRange();
    }
    return this.lastRange;
  }

  saveRange(thenCollapse) {
    if (thenCollapse) {
      this.getLastRange().collapse().select();
    }
  }

  restoreRange() {
    if (this.lastRange) {
      this.lastRange.select();
      this.focus();
    }
  }

  saveTarget(node) {
    this._target = node;
  }

  clearTarget() {
    this._target = null;
  }

  restoreTarget() {
    return this._target;
  }

  currentStyle() {
    let rng = range.create();
    if (rng) {
      rng = rng.normalize();
    }
    return rng ? this.style.current(rng) : this.style.fromNode(this.editable);
  }

  styleFromNode(node) {
    return this.style.fromNode(node);
  }

  undo() {
    this.context.triggerEvent('before.command', this.editable.innerHTML);
    this.history.undo();
    this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
  }

  commit() {
    this.context.triggerEvent('before.command', this.editable.innerHTML);
    this.history.commit();
    this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
  }

  redo() {
    this.context.triggerEvent('before.command', this.editable.innerHTML);
    this.history.redo();
    this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
  }

  beforeCommand() {
    this.context.triggerEvent('before.command', this.editable.innerHTML);

    document.execCommand('styleWithCSS', false, this.options.styleWithCSS);

    this.focus();
  }

  afterCommand(isPreventTrigger) {
    this.normalizeContent();
    this.history.recordUndo();
    if (!isPreventTrigger) {
      this.context.triggerEvent('change', this.editable.innerHTML, this.editable);
    }
  }

  tab() {
    const rng = this.getLastRange();
    if (rng.isCollapsed() && rng.isOnCell()) {
      this.table.tab(rng);
    } else {
      if (this.options.tabSize === 0) {
        return false;
      }

      if (!this.isLimited(this.options.tabSize)) {
        this.beforeCommand();
        this.typing.insertTab(rng, this.options.tabSize);
        this.afterCommand();
      }
    }
  }

  untab() {
    const rng = this.getLastRange();
    if (rng.isCollapsed() && rng.isOnCell()) {
      this.table.tab(rng, true);
    } else {
      if (this.options.tabSize === 0) {
        return false;
      }
    }
  }

  wrapCommand(fn) {
    return function() {
      this.beforeCommand();
      fn.apply(this, arguments);
      this.afterCommand();
    };
  }

  removed(rng, node, tagName) {
    rng = range.create();
    if (rng.isCollapsed() && rng.isOnCell()) {
      node = rng.ec;
      if ((tagName = node.tagName) &&
        (node.childElementCount === 1) &&
        (node.childNodes[0].tagName === 'BR')) {

        if (tagName === 'P') {
          node.remove();
        } else if (['TH', 'TD'].indexOf(tagName) >= 0) {
          node.firstChild.remove();
        }
      }
    }
  }

  insertImage(src, param) {
    return createImage(src).then((img) => {
      this.beforeCommand();

      if (typeof param === 'function') {
        param(img);
      } else {
        if (typeof param === 'string') {
          img.setAttribute('data-filename', param);
        }
        const maxWidth = this.editable.clientWidth;
        const imgWidth = img.naturalWidth || img.width;
        img.style.width = Math.min(maxWidth, imgWidth) + 'px';
      }

      img.style.display = '';
      this.getLastRange().insertNode(img);
      this.setLastRange(range.createFromNodeAfter(img).select());
      this.afterCommand();
    }).catch((e) => {
      this.context.triggerEvent('image.upload.error', e);
    });
  }

  insertImagesAsDataURL(files) {
    files.forEach((file) => {
      const filename = file.name;
      if (this.options.maximumImageFileSize && this.options.maximumImageFileSize < file.size) {
        this.context.triggerEvent('image.upload.error', this.lang.image.maximumFileSizeError);
      } else {
        readFileAsDataURL(file).then((dataURL) => {
          return this.insertImage(dataURL, filename);
        }).catch(() => {
          this.context.triggerEvent('image.upload.error');
        });
      }
    });
  }

  insertImagesOrCallback(files) {
    const callbacks = this.options.callbacks;
    if (callbacks.onImageUpload) {
      this.context.triggerEvent('image.upload', files);
    } else {
      this.insertImagesAsDataURL(files);
    }
  }

  getSelectedText() {
    let rng = this.getLastRange();

    if (rng.isOnAnchor()) {
      rng = range.createFromNode(dom.ancestor(rng.sc, dom.isAnchor));
    }

    return rng.toString();
  }

  onFormatBlock(tagName, target) {
    document.execCommand('FormatBlock', false, env.isMSIE ? '<' + tagName + '>' : tagName);

    if (target) {
      let el = target;
      if (el.tagName.toUpperCase() !== tagName.toUpperCase()) {
        el = el.querySelector(tagName);
      }

      if (el) {
        const currentRange = this.createRange();
        const nodes = [currentRange.sc, currentRange.ec];
        let parent = null;
        nodes.forEach((n) => {
          const node = n && n.nodeType === 3 ? n.parentElement : n;
          const found = node && node.closest ? node.closest(tagName) : null;
          if (found) {
            parent = found;
          }
        });

        if (parent) {
          parent.className = '';
          const className = el.className || '';
          if (className) {
            parent.className = className;
          }
        }
      }
    }
  }

  formatPara() {
    this.formatBlock('P');
  }

  fontStyling(target, value) {
    const rng = this.getLastRange();
    const statusOutput = this.editor.querySelector('.note-status-output');

    if (rng !== '') {
      const spans = this.style.styleNodes(rng);
      if (statusOutput) {
        statusOutput.innerHTML = '';
      }
      spans.forEach((span) => {
        span.style.setProperty(target, value);
      });

      if (rng.isCollapsed()) {
        const firstSpan = lists.head(spans);
        if (firstSpan && !dom.nodeLength(firstSpan)) {
          firstSpan.innerHTML = dom.ZERO_WIDTH_NBSP_CHAR;
          range.createFromNode(firstSpan.firstChild).select();
          this.setLastRange();
          this._bogusSpan = firstSpan;
        }
      } else {
        rng.select();
      }
    } else {
      const noteStatusOutput = Date.now();
      if (statusOutput) {
        statusOutput.innerHTML = '<div id="note-status-output-' + noteStatusOutput + '" class="alert alert-info">' + this.lang.output.noSelection + '</div>';
        setTimeout(function() {
          const el = document.getElementById('note-status-output-' + noteStatusOutput);
          if (el) {
            el.remove();
          }
        }, 5000);
      }
    }
  }

  unlink() {
    let rng = this.getLastRange();
    if (rng.isOnAnchor()) {
      const anchor = dom.ancestor(rng.sc, dom.isAnchor);
      rng = range.createFromNode(anchor);
      rng.select();
      this.setLastRange();

      this.beforeCommand();
      document.execCommand('unlink');
      this.afterCommand();
    }
  }

  getLinkInfo() {
    if (!this.hasFocus()) {
      this.focus();
    }

    const rng = this.getLastRange().expand(dom.isAnchor);
    const anchor = lists.head(rng.nodes(dom.isAnchor));
    const linkInfo = {
      range: rng,
      text: rng.toString(),
      url: anchor ? anchor.getAttribute('href') : '',
    };

    if (anchor) {
      linkInfo.isNewWindow = anchor.getAttribute('target') === '_blank';
    }

    return linkInfo;
  }

  addRow(position) {
    const rng = this.getLastRange();
    if (rng.isCollapsed() && rng.isOnCell()) {
      this.beforeCommand();
      this.table.addRow(rng, position);
      this.afterCommand();
    }
  }

  addCol(position) {
    const rng = this.getLastRange();
    if (rng.isCollapsed() && rng.isOnCell()) {
      this.beforeCommand();
      this.table.addCol(rng, position);
      this.afterCommand();
    }
  }

  deleteRow() {
    const rng = this.getLastRange();
    if (rng.isCollapsed() && rng.isOnCell()) {
      this.beforeCommand();
      this.table.deleteRow(rng);
      this.afterCommand();
    }
  }

  deleteCol() {
    const rng = this.getLastRange();
    if (rng.isCollapsed() && rng.isOnCell()) {
      this.beforeCommand();
      this.table.deleteCol(rng);
      this.afterCommand();
    }
  }

  deleteTable() {
    const rng = this.getLastRange();
    if (rng.isCollapsed() && rng.isOnCell()) {
      this.beforeCommand();
      this.table.deleteTable(rng);
      this.afterCommand();
    }
  }

  resizeTo(pos, target, bKeepRatio) {
    let imageSize;
    if (bKeepRatio) {
      const newRatio = pos.y / pos.x;
      const ratio = target.dataset.ratio ? parseFloat(target.dataset.ratio) : (target.offsetHeight / target.offsetWidth);
      imageSize = {
        width: ratio > newRatio ? pos.x : pos.y / ratio,
        height: ratio > newRatio ? pos.x * ratio : pos.y,
      };
    } else {
      imageSize = {
        width: pos.x,
        height: pos.y,
      };
    }

    target.style.width = imageSize.width + 'px';
    target.style.height = imageSize.height + 'px';
  }

  hasFocus() {
    return document.activeElement === this.editable || this.editable.contains(document.activeElement);
  }

  focus() {
    if (!this.hasFocus()) {
      this.editable.focus();
    }
  }

  isEmpty() {
    return dom.isEmpty(this.editable) || dom.emptyPara === this.editable.innerHTML;
  }

  empty() {
    this.context.invoke('code', dom.emptyPara);
  }

  normalizeContent() {
    this.editable.normalize();
  }
}
