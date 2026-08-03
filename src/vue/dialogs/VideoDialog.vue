<script setup lang="ts">
import { inject, ref, watch, computed } from 'vue';
import Modal from '../ui/Modal.vue';
import { EditorContextKey, EditorOptionsKey, EditorUiKey } from '../injection';

const ctx = inject(EditorContextKey)!;
const optionsRef = inject(EditorOptionsKey)!;
const ui = inject(EditorUiKey)!;

const lang = computed(() => optionsRef.value.langInfo);
const url = ref('');

const open = computed({
  get: () => ui.dialogs.video,
  set: (v: boolean) => {
    ui.dialogs.video = v;
  },
});

watch(open, (v) => {
  if (v) {
    url.value = '';
    ctx.triggerEvent('dialogShown');
  }
});

function createVideoNode(urlValue: string): HTMLElement | null {
  const ytMatch = urlValue.match(
    /(?:youtu\.be\/|youtube\.com\/(?:watch\?v=|embed\/|shorts\/))([a-zA-Z0-9_-]{11})/,
  );
  const vimeoMatch = urlValue.match(/vimeo\.com\/(\d+)/);
  let src = '';
  if (ytMatch) src = `https://www.youtube.com/embed/${ytMatch[1]}`;
  else if (vimeoMatch) src = `https://player.vimeo.com/video/${vimeoMatch[1]}`;
  else if (/^https?:\/\//i.test(urlValue)) src = urlValue;
  else return null;

  const iframe = document.createElement('iframe');
  iframe.setAttribute('frameborder', '0');
  iframe.setAttribute('src', src);
  iframe.setAttribute('width', '640');
  iframe.setAttribute('height', '360');
  iframe.className = 'note-video-clip';
  iframe.setAttribute('allowfullscreen', '');
  return iframe;
}

function insert() {
  const node = createVideoNode(url.value.trim());
  if (!node) return;
  ctx.invoke('editor.restoreRange');
  ctx.invoke('editor.insertNode', node);
  open.value = false;
}
</script>

<template>
  <Modal v-model="open" :title="lang.video.insert">
    <div class="note-form-group">
      <label class="note-form-label">
        {{ lang.video.url }}
        <small class="text-muted">{{ lang.video.providers }}</small>
      </label>
      <input v-model="url" class="note-video-url note-input" type="text" />
    </div>
    <template #footer="{ close }">
      <button type="button" class="note-btn" @click="close()">{{ lang.shortcut.close }}</button>
      <button
        type="button"
        class="note-btn note-btn-primary note-video-btn"
        :disabled="!url"
        @click="insert"
      >
        {{ lang.video.insert }}
      </button>
    </template>
  </Modal>
</template>
