import func from './func';
import lists from './lists';
import dom from './dom';
import type { LayoutInfo, ModuleFactory, ModuleInstance, SummernoteOptions } from '../types';
import { deepMerge } from '../utils/deepMerge';
import { pluginRegistry } from './plugins';

export type EventEmitter = (event: string, ...args: unknown[]) => void;

export class EditorContext {
  memos: Record<string, unknown> = {};
  modules: Record<string, ModuleInstance> = {};
  layoutInfo: LayoutInfo;
  options: SummernoteOptions;
  note: HTMLElement;
  private emit: EventEmitter;
  private initialized = false;

  constructor(
    note: HTMLElement,
    layoutInfo: LayoutInfo,
    options: SummernoteOptions,
    emit: EventEmitter,
  ) {
    this.note = note;
    this.layoutInfo = layoutInfo;
    this.options = deepMerge({} as SummernoteOptions, options);
    this.emit = emit;
  }

  initialize(): this {
    this._initialize();
    this.initialized = true;
    return this;
  }

  destroy(): void {
    this._destroy();
    this.initialized = false;
  }

  reset(): void {
    const disabled = this.isDisabled();
    this.code(dom.emptyPara);
    this._destroy();
    this._initialize();
    if (disabled) this.disable();
  }

  private _initialize(): void {
    this.options.id = func.uniqueId(String(Date.now()));
    this.options.container = this.options.container || this.layoutInfo.editor;

    const buttons = { ...(this.options.buttons || {}) };
    Object.keys(buttons).forEach((key) => {
      this.memo('button.' + key, buttons[key]);
    });

    const modules: Record<string, ModuleFactory> = {
      ...(this.options.modules || {}),
      ...pluginRegistry,
    };

    Object.keys(modules).forEach((key) => {
      this.module(key, modules[key], true);
    });

    Object.keys(this.modules).forEach((key) => {
      this.initializeModule(key);
    });
  }

  private _destroy(): void {
    Object.keys(this.modules)
      .reverse()
      .forEach((key) => this.removeModule(key));
    Object.keys(this.memos).forEach((key) => this.removeMemo(key));
    this.triggerEvent('destroy', this);
  }

  code(html?: string): string | void {
    const isCodeview = !!this.invoke('codeview.isActivated');
    const isMarkdown = !!this.invoke('markdown.isActivated');
    const editable = this.layoutInfo.editable;
    const codable = this.layoutInfo.codable;

    if (html === undefined) {
      if (isCodeview) {
        this.invoke('codeview.sync');
        return codable ? codable.value : editable.innerHTML;
      }
      return editable.innerHTML;
    }

    if (isCodeview) {
      this.invoke('codeview.sync', html);
    } else if (isMarkdown) {
      this.invoke('markdown.syncFromHtml', html);
      editable.innerHTML = html;
    } else {
      editable.innerHTML = html;
    }

    if (this.note instanceof HTMLTextAreaElement || this.note instanceof HTMLInputElement) {
      (this.note as HTMLTextAreaElement).value = html;
    }

    this.triggerEvent('change', html, editable);
  }

  isDisabled(): boolean {
    return this.layoutInfo.editable.getAttribute('contenteditable') === 'false';
  }

  enable(): void {
    this.layoutInfo.editable.setAttribute('contenteditable', 'true');
    this.invoke('toolbar.activate', true);
    this.triggerEvent('disable', false);
    this.options.editing = true;
  }

  disable(): void {
    if (this.invoke('codeview.isActivated')) {
      this.invoke('codeview.deactivate');
    }
    if (this.invoke('markdown.isActivated')) {
      this.invoke('markdown.deactivate');
    }
    this.layoutInfo.editable.setAttribute('contenteditable', 'false');
    this.options.editing = false;
    this.invoke('toolbar.deactivate', true);
    this.triggerEvent('disable', true);
  }

  triggerEvent(namespace: string, ...args: unknown[]): void {
    const callbackName = func.namespaceToCamel(namespace, 'on') as keyof SummernoteOptions['callbacks'];
    const callback = this.options.callbacks?.[callbackName as keyof typeof this.options.callbacks];
    if (typeof callback === 'function') {
      (callback as (...a: unknown[]) => void).apply(this.note, args);
    }
    this.emit(namespace, ...args);
  }

  initializeModule(key: string): void {
    const module = this.modules[key];
    if (!module) return;
    if (!module.shouldInitialize) {
      module.shouldInitialize = func.ok;
    }
    if (!module.shouldInitialize.call(module)) return;
    module.initialize?.call(module);
    if (module.events) {
      dom.attachEvents(this.note, module.events);
    }
  }

  module(key: string, ModuleClass?: ModuleFactory, withoutInitialize?: boolean): ModuleInstance | void {
    if (arguments.length === 1) {
      return this.modules[key];
    }
    if (!ModuleClass) return;
    this.modules[key] = new ModuleClass(this);
    if (!withoutInitialize) {
      this.initializeModule(key);
    }
  }

  removeModule(key: string): void {
    const module = this.modules[key];
    if (!module) return;
    const shouldInit = module.shouldInitialize
      ? module.shouldInitialize.call(module)
      : true;
    if (shouldInit) {
      if (module.events) {
        dom.detachEvents(this.note, module.events);
      }
      module.destroy?.call(module);
    }
    delete this.modules[key];
  }

  memo(key: string, obj?: unknown): unknown {
    if (arguments.length === 1) return this.memos[key];
    this.memos[key] = obj;
  }

  removeMemo(key: string): void {
    const memo = this.memos[key] as { destroy?: () => void } | undefined;
    memo?.destroy?.();
    delete this.memos[key];
  }

  createInvokeHandlerAndUpdateState(namespace: string, value?: unknown) {
    return (event: Event) => {
      this.createInvokeHandler(namespace, value)(event);
      this.invoke('buttons.updateCurrentStyle');
    };
  }

  createInvokeHandler(namespace: string, value?: unknown) {
    return (event: Event) => {
      event.preventDefault();
      const target = event.target as HTMLElement;
      const el = target.closest('[data-value]') as HTMLElement | null;
      const dataValue = el?.dataset?.value;
      this.invoke(namespace, value ?? dataValue, el || target);
    };
  }

  invoke(namespace: string, ...args: unknown[]): unknown {
    const splits = namespace.split('.');
    const hasSeparator = splits.length > 1;
    const moduleName = hasSeparator ? lists.head(splits) : undefined;
    const methodName = hasSeparator ? lists.last(splits) : lists.head(splits);

    const module = this.modules[moduleName || 'editor'] as ModuleInstance & Record<string, unknown>;
    const self = this as unknown as Record<string, unknown>;

    if (!moduleName && typeof self[methodName] === 'function') {
      return (self[methodName] as (...a: unknown[]) => unknown).apply(this, args);
    }

    if (module && typeof module[methodName] === 'function') {
      const shouldInit = module.shouldInitialize
        ? module.shouldInitialize.call(module)
        : true;
      if (shouldInit) {
        return (module[methodName] as (...a: unknown[]) => unknown).apply(module, args);
      }
    }
  }

  get isInitialized(): boolean {
    return this.initialized;
  }
}

export default EditorContext;
