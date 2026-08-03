<script setup lang="ts">
import { ref, watch, inject, onBeforeUnmount, nextTick } from 'vue';
import { EditorContextKey, EditorOptionsKey, EditorUiKey } from '../injection';
import { markdownToHtml } from '../../core/markdown/convert';

const props = defineProps<{
  style?: Record<string, string>;
}>();

const emit = defineEmits<{
  changeMarkdown: [markdown: string];
}>();

const ctx = inject(EditorContextKey)!;
const optionsRef = inject(EditorOptionsKey)!;
const ui = inject(EditorUiKey)!;

const sourceEl = ref<HTMLTextAreaElement | null>(null);
const previewEl = ref<HTMLElement | null>(null);
const source = ref('');
const previewHtml = ref('');
let debounceTimer: ReturnType<typeof setTimeout> | null = null;
let syncingScroll = false;

function renderPreview(md: string) {
  const raw = markdownToHtml(md, optionsRef.value.markdown);
  previewHtml.value = (ctx.invoke('codeview.purify', raw) as string) || '';
}

function flushLive() {
  ctx.invoke('markdown.applyLive');
  emit('changeMarkdown', source.value);
}

function scheduleLive() {
  if (debounceTimer) clearTimeout(debounceTimer);
  debounceTimer = setTimeout(() => {
    debounceTimer = null;
    renderPreview(source.value);
    flushLive();
  }, 150);
}

function scrollRatio(el: HTMLElement): number {
  const max = el.scrollHeight - el.clientHeight;
  if (max <= 0) return 0;
  return el.scrollTop / max;
}

function applyScrollRatio(el: HTMLElement, ratio: number) {
  const max = el.scrollHeight - el.clientHeight;
  el.scrollTop = max > 0 ? ratio * max : 0;
}

function syncScroll(from: 'source' | 'preview') {
  if (syncingScroll || !sourceEl.value || !previewEl.value) return;
  syncingScroll = true;
  const ratio = scrollRatio(from === 'source' ? sourceEl.value : previewEl.value);
  applyScrollRatio(from === 'source' ? previewEl.value : sourceEl.value, ratio);
  requestAnimationFrame(() => {
    syncingScroll = false;
  });
}

function onSourceScroll() {
  syncScroll('source');
}

function onPreviewScroll() {
  syncScroll('preview');
}

function onInput(e: Event) {
  source.value = (e.target as HTMLTextAreaElement).value;
  ctx.invoke('markdown.sync', source.value);
  renderPreview(source.value);
  scheduleLive();
}

function onKeyup(e: KeyboardEvent) {
  ctx.invoke('markdown.onEscape', e);
}

watch(
  () => ui.markdown,
  async (on) => {
    if (on) {
      source.value = (ctx.invoke('markdown.sync') as string) || '';
      renderPreview(source.value);
      await nextTick();
      if (sourceEl.value && previewEl.value) {
        applyScrollRatio(previewEl.value, scrollRatio(sourceEl.value));
      }
    }
  },
  { immediate: true },
);

onBeforeUnmount(() => {
  if (debounceTimer) clearTimeout(debounceTimer);
});
</script>

<template>
  <div class="note-markdown-pane" :style="props.style">
    <textarea
      ref="sourceEl"
      class="note-markdown-source"
      aria-label="Markdown"
      aria-multiline="true"
      :value="source"
      @input="onInput"
      @keyup="onKeyup"
      @scroll="onSourceScroll"
    />
    <div
      ref="previewEl"
      class="note-markdown-preview"
      aria-label="Markdown preview"
      v-html="previewHtml"
      @scroll="onPreviewScroll"
    />
  </div>
</template>
