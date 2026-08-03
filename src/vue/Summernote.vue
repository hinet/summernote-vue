<script setup lang="ts">
import {
  ref,
  reactive,
  computed,
  watch,
  onMounted,
  onBeforeUnmount,
  provide,
  nextTick,
} from 'vue';
import type { DeepPartial, LayoutInfo, SummernoteOptions, LangInfo } from '../types';
import { defaultOptions } from '../defaults';
import { deepMerge } from '../utils/deepMerge';
import { EditorContext } from '../core/EditorContext';
import dom from '../core/dom';
import env from '../core/env';
import { enUS } from '../i18n/en-US';
import { zhCN } from '../i18n/zh-CN';
import { EditorContextKey, EditorOptionsKey, EditorUiKey, type EditorUiState } from './injection';
import Toolbar from './components/Toolbar.vue';
import LinkDialog from './dialogs/LinkDialog.vue';
import ImageDialog from './dialogs/ImageDialog.vue';
import VideoDialog from './dialogs/VideoDialog.vue';
import HelpDialog from './dialogs/HelpDialog.vue';
import EditorPopovers from './popovers/EditorPopovers.vue';
import ImageHandle from './components/ImageHandle.vue';
import MarkdownPane from './components/MarkdownPane.vue';

const props = withDefaults(
  defineProps<{
    modelValue?: string;
    options?: DeepPartial<SummernoteOptions>;
    lang?: string;
    disabled?: boolean;
    placeholder?: string;
  }>(),
  {
    modelValue: '',
    lang: 'en-US',
    disabled: false,
  },
);

const emit = defineEmits<{
  'update:modelValue': [value: string];
  init: [layout: LayoutInfo];
  change: [html: string, editable: HTMLElement];
  focus: [event: FocusEvent];
  blur: [event: FocusEvent];
  enter: [event: KeyboardEvent];
  keydown: [event: KeyboardEvent];
  keyup: [event: KeyboardEvent];
  mousedown: [event: MouseEvent];
  mouseup: [event: MouseEvent];
  paste: [event: ClipboardEvent];
  scroll: [event: Event];
  imageUpload: [files: File[]];
  imageUploadError: [error: unknown];
  imageLinkInsert: [url: string];
  changeCodeview: [code: string];
  changeMarkdown: [markdown: string];
  dialogShown: [];
  disable: [disabled: boolean];
  destroy: [];
}>();

const langPacks: Record<string, LangInfo> = {
  'en-US': enUS,
  'zh-CN': zhCN,
};

const ready = ref(false);
const noteEl = ref<HTMLElement | null>(null);
const editorEl = ref<HTMLElement | null>(null);
const toolbarEl = ref<HTMLElement | null>(null);
const editingAreaEl = ref<HTMLElement | null>(null);
const editableEl = ref<HTMLElement | null>(null);
const codableEl = ref<HTMLTextAreaElement | null>(null);
const statusbarEl = ref<HTMLElement | null>(null);
const dropzoneVisible = ref(false);

let context: EditorContext | null = null;
let syncingFromProp = false;

const mergedOptions = computed(() => {
  const langInfo = langPacks[props.lang] || langPacks['en-US'];
  const base = deepMerge(
    defaultOptions as unknown as Record<string, unknown>,
    {
      lang: props.lang,
      langInfo,
      placeholder: props.placeholder ?? defaultOptions.placeholder,
    } as unknown as Record<string, unknown>,
    (props.options || {}) as Record<string, unknown>,
  ) as unknown as SummernoteOptions;

  if (base.tooltip === 'auto') {
    (base as { tooltip: boolean }).tooltip = !env.isSupportTouch;
  }
  return base;
});

const optionsRef = ref(mergedOptions.value);
watch(mergedOptions, (v) => {
  optionsRef.value = v;
  if (context) context.options = v;
});

const ui = reactive<EditorUiState>({
  codeview: false,
  markdown: false,
  fullscreen: false,
  currentStyle: {},
  dialogs: { link: false, image: false, video: false, help: false },
  popovers: {
    link: false,
    image: false,
    table: false,
    air: false,
    hint: false,
    x: 0,
    y: 0,
    target: null,
  },
});

/** Height applied while fullscreen — must be Vue-driven so it is not overwritten by options.height. */
const fullscreenHeight = ref<string | null>(null);

const contextApi = new Proxy({} as EditorContext, {
  get(_t, prop) {
    if (!context) return undefined;
    const val = Reflect.get(context as object, prop, context);
    return typeof val === 'function' ? (val as Function).bind(context) : val;
  },
});

provide(EditorContextKey, contextApi);
provide(EditorOptionsKey, optionsRef);
provide(EditorUiKey, ui);

const editorStyle = computed(() => {
  const style: Record<string, string> = {};
  if (mergedOptions.value.width) {
    style.width =
      typeof mergedOptions.value.width === 'number'
        ? `${mergedOptions.value.width}px`
        : String(mergedOptions.value.width);
  }
  return style;
});

const editableStyle = computed(() => {
  const style: Record<string, string> = {};
  if (ui.fullscreen && fullscreenHeight.value) {
    style.height = fullscreenHeight.value;
    style.maxHeight = 'none';
    return style;
  }
  if (mergedOptions.value.height) {
    style.height =
      typeof mergedOptions.value.height === 'number'
        ? `${mergedOptions.value.height}px`
        : String(mergedOptions.value.height);
  }
  return style;
});

function emitBridge(event: string, ...args: unknown[]) {
  if (event === 'change' && typeof args[0] === 'string') {
    if (!syncingFromProp) {
      emit('update:modelValue', args[0]);
      emit('change', args[0], args[1] as HTMLElement);
    }
    return;
  }

  if (event === 'image' || event === 'image.upload') {
    emit('imageUpload', args[0] as File[]);
    return;
  }

  if (event === 'image.upload.error') {
    emit('imageUploadError', args[0]);
    return;
  }

  if (event === 'image.link.insert') {
    emit('imageLinkInsert', args[0] as string);
    return;
  }

  const direct = [
    'init',
    'focus',
    'blur',
    'enter',
    'keydown',
    'keyup',
    'mousedown',
    'mouseup',
    'paste',
    'scroll',
    'changeCodeview',
    'changeMarkdown',
    'dialogShown',
    'disable',
    'destroy',
  ];
  if (direct.includes(event)) {
    // @ts-expect-error dynamic
    emit(event, ...args);
  }

  if (event.includes('codeview')) {
    ui.codeview = !!context?.invoke('codeview.isActivated');
    if (ui.codeview) ui.markdown = false;
  }

  if (event.includes('markdown')) {
    ui.markdown = !!context?.invoke('markdown.isActivated');
    if (ui.markdown) ui.codeview = false;
  }

  if (event === 'fullscreen.toggle') {
    ui.fullscreen = !!args[0];
    if (!ui.fullscreen) fullscreenHeight.value = null;
    return;
  }
  if (event === 'fullscreen.resize') {
    fullscreenHeight.value = typeof args[0] === 'string' ? args[0] : null;
    return;
  }
  if (event.includes('fullscreen')) {
    ui.fullscreen = !!context?.invoke('fullscreen.isFullscreen');
    if (!ui.fullscreen) fullscreenHeight.value = null;
  }
}

function hidePopovers() {
  ui.popovers.link = false;
  ui.popovers.image = false;
  ui.popovers.table = false;
  ui.popovers.air = false;
}

function onEditableMouseUp(e: MouseEvent) {
  if (!context || !editableEl.value || !editorEl.value) return;
  const target = e.target as HTMLElement;
  const editorRect = editorEl.value.getBoundingClientRect();
  hidePopovers();

  const anchor = target.closest('a') as HTMLElement | null;
  if (anchor && !mergedOptions.value.airMode && editableEl.value.contains(anchor)) {
    const rect = anchor.getBoundingClientRect();
    ui.popovers.link = true;
    ui.popovers.x = rect.left - editorRect.left;
    ui.popovers.y = rect.bottom - editorRect.top + 5;
    ui.popovers.target = anchor;
    return;
  }

  const cell = target.closest('td,th') as HTMLElement | null;
  if (cell && editableEl.value.contains(cell)) {
    const rect = cell.getBoundingClientRect();
    ui.popovers.table = true;
    ui.popovers.x = rect.left - editorRect.left;
    ui.popovers.y = rect.top - editorRect.top - 40;
    ui.popovers.target = cell;
    return;
  }

  if (mergedOptions.value.airMode) {
    const sel = window.getSelection();
    if (sel && !sel.isCollapsed && editableEl.value.contains(sel.anchorNode)) {
      const r = sel.getRangeAt(0).getBoundingClientRect();
      ui.popovers.air = true;
      ui.popovers.x = r.left - editorRect.left;
      ui.popovers.y = r.top - editorRect.top - 40;
    }
  }
}

function onDrop(e: DragEvent) {
  e.preventDefault();
  dropzoneVisible.value = false;
  const files = Array.from(e.dataTransfer?.files || []);
  if (files.length) context?.invoke('editor.insertImagesOrCallback', files);
}

function onCodeableInput(e: Event) {
  const value = (e.target as HTMLTextAreaElement).value;
  emit('update:modelValue', value);
  emit('changeCodeview', value);
}

function onChangeMarkdown(md: string) {
  emit('changeMarkdown', md);
}

watch(
  () => props.modelValue,
  (val) => {
    if (!context || !editableEl.value || ui.codeview || ui.markdown) return;
    const current = context.code() as string;
    if (val !== current) {
      syncingFromProp = true;
      context.code(val || dom.emptyPara);
      syncingFromProp = false;
    }
  },
);

watch(
  () => props.disabled,
  (v) => {
    if (!context) return;
    if (v) context.disable();
    else context.enable();
  },
);

onMounted(async () => {
  await nextTick();
  if (!noteEl.value || !editorEl.value || !editableEl.value) return;

  const layoutInfo: LayoutInfo = {
    note: noteEl.value,
    editor: editorEl.value,
    toolbar: toolbarEl.value,
    editingArea: editingAreaEl.value,
    editable: editableEl.value,
    codable: codableEl.value,
    statusbar: statusbarEl.value,
  };

  // Editor.initialize copies HTML from note → editable
  noteEl.value.innerHTML = props.modelValue || dom.emptyPara;
  editableEl.value.innerHTML = props.modelValue || dom.emptyPara;

  context = new EditorContext(noteEl.value, layoutInfo, mergedOptions.value, emitBridge);
  context.initialize();
  ready.value = true;

  await nextTick();

  if (props.disabled) context.disable();
  if (mergedOptions.value.focus) context.invoke('editor.focus');

  editableEl.value.addEventListener('mouseup', onEditableMouseUp);
  context.triggerEvent('init', layoutInfo);
});

onBeforeUnmount(() => {
  editableEl.value?.removeEventListener('mouseup', onEditableMouseUp);
  context?.destroy();
  context = null;
  ready.value = false;
});

defineExpose({
  invoke: (namespace: string, ...args: unknown[]) => context?.invoke(namespace, ...args),
  code: (html?: string) => context?.code(html),
  focus: () => context?.invoke('editor.focus'),
  reset: () => context?.reset(),
  enable: () => context?.enable(),
  disable: () => context?.disable(),
  destroy: () => context?.destroy(),
  getContext: () => context,
});
</script>

<template>
  <div class="note-editor-host">
    <div ref="noteEl" class="note-editor-note" hidden />

    <div
      ref="editorEl"
      class="note-editor"
      :class="[
        optionsRef.airMode ? 'note-airframe' : 'note-frame',
        {
          fullscreen: ui.fullscreen,
          codeview: ui.codeview,
          markdown: ui.markdown,
          dragover: dropzoneVisible,
        },
      ]"
      :style="editorStyle"
      @dragenter.prevent="dropzoneVisible = true"
      @dragover.prevent
      @dragleave="dropzoneVisible = false"
      @drop="onDrop"
    >
      <div
        v-if="!optionsRef.airMode && optionsRef.toolbarPosition === 'top'"
        ref="toolbarEl"
        class="note-toolbar"
        role="toolbar"
        @mousedown.prevent
      >
        <Toolbar v-if="ready" />
      </div>

      <div ref="editingAreaEl" class="note-editing-area">
        <div
          v-if="optionsRef.placeholder && !modelValue"
          class="note-placeholder"
        >
          {{ optionsRef.placeholder }}
        </div>
        <textarea
          v-show="ui.codeview"
          ref="codableEl"
          class="note-codable"
          aria-multiline="true"
          :value="modelValue"
          :style="editableStyle"
          @input="onCodeableInput"
        />
        <MarkdownPane
          v-if="ready"
          v-show="ui.markdown"
          :style="editableStyle"
          @change-markdown="onChangeMarkdown"
        />
        <div
          v-show="!ui.codeview && !ui.markdown"
          ref="editableEl"
          class="note-editable"
          contenteditable="true"
          role="textbox"
          aria-multiline="true"
          :style="editableStyle"
          :spellcheck="optionsRef.spellCheck"
        />
        <ImageHandle v-if="ready" />
        <EditorPopovers v-if="ready" />
      </div>

      <div
        v-if="!optionsRef.airMode && optionsRef.toolbarPosition === 'bottom'"
        ref="toolbarEl"
        class="note-toolbar"
        role="toolbar"
        @mousedown.prevent
      >
        <Toolbar v-if="ready" />
      </div>

      <output
        v-if="!optionsRef.airMode"
        class="note-status-output"
        role="status"
        aria-live="polite"
      />
      <div
        v-if="!optionsRef.airMode"
        ref="statusbarEl"
        class="note-statusbar"
        role="status"
        :class="{ locked: optionsRef.disableResizeEditor }"
      >
        <div class="note-resizebar" aria-label="Resize">
          <div class="note-icon-bar" />
          <div class="note-icon-bar" />
          <div class="note-icon-bar" />
        </div>
      </div>

      <div class="note-dropzone">
        <div class="note-dropzone-message">
          {{ optionsRef.langInfo.image.dragImageHere }}
        </div>
      </div>
    </div>

    <template v-if="ready">
      <LinkDialog />
      <ImageDialog />
      <VideoDialog />
      <HelpDialog />
    </template>
  </div>
</template>
