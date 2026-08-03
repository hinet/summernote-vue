import type { InjectionKey, Ref } from 'vue';
import type EditorContext from '../core/EditorContext';
import type { SummernoteOptions } from '../types';

export interface DialogState {
  link: boolean;
  image: boolean;
  video: boolean;
  help: boolean;
}

export interface PopoverState {
  link: boolean;
  image: boolean;
  table: boolean;
  air: boolean;
  hint: boolean;
  x: number;
  y: number;
  target: HTMLElement | null;
}

export interface EditorUiState {
  codeview: boolean;
  markdown: boolean;
  fullscreen: boolean;
  currentStyle: Record<string, unknown>;
  dialogs: DialogState;
  popovers: PopoverState;
}

export const EditorContextKey: InjectionKey<EditorContext> = Symbol('summernote-editor-context');
export const EditorOptionsKey: InjectionKey<Ref<SummernoteOptions>> = Symbol('summernote-options');
export const EditorUiKey: InjectionKey<EditorUiState> = Symbol('summernote-ui');
